/* Chapter 3, mission 3 "GEFEN": THE NEWS (החדשות) — Yoav's living room at sunset, the five friends on and around the couch,
   the TV. Contract: GEFEN_SPEC.md section C.
   A short channel surf (Yoav has the remote: a shopping channel, a melodrama, a nature documentary), then CHANNEL 99's
   evening news with the anchor Shirly Shidur in a studio (a small 3D set rendered to a texture, the art_studio LED wall),
   four funny items (for each the player picks the joke a friend says; the others laugh, groan or throw a pillow; one item
   is mission 2's burglary), BREAKING: the live police chase on Ocean Drive = assets/m3/news.mp4 on the TV under our own
   live graphics (its baked game HUD is covered), the recognition ("זה גפן!": Yoav pauses the live TV, everyone leans in),
   and Yoav's phone call ("גפן, צריך עזרה?") over sirens. Then onDone: the story does the switch to Gefen.
   Everything on the TV is invented (channels, brands, people) except the friends' names and Gefen Elmakayes.

   API
   HNews.load(H)        -> Promise (textures + the clip's metadata; idempotent, never rejects). open() works without it
                           (materials pick their maps up when they land) but the story should await it behind its loading screen.
   HNews.open(H, { members: [{ id, rig }] (yoav / hadar / ido / nehorai / dolev; missing ones are built here),
                   active = 'yoav', skipSurf = false, onDone(result) }) -> true
       Builds the apartment in its own scene and takes over Heist.interior (state 'interior'); lent rigs are moved in and
       handed back on close (where they were, pose idle, props hidden). Uses HReal ('interior' preset, room probe, the sun
       as one shadow light) when it is loaded; it puts back whatever HReal preset was on before.
   HNews.close()        -> result   leave and free everything (also runs by itself if Heist stops or replaces the interior)
   HNews.result()       -> { jokes (landed), picks: [{ item, pick, who, landed }], time (s), done (the call ended) }
   HNews.phase          'surf' | 'news' | 'breaking' | 'call' | 'done' | 'off'
   Test helpers: HNews.dbg.fast (no waits between lines), HNews.dbg.auto (auto-pick the first joke), HNews.advance(),
   HNews.pick(i), HNews.jump(name) ('news' | 'item2' | 'item3' | 'item4' | 'breaking' | 'gefen' | 'call'), HNews.tvShow(name, t)
   (put a program on the TV and stop the script: 'shop' | 'drama' | 'nature' | 'studio' | 'live' | 'cafe' | 'idkit' | 'record' |
   'villa' | 'quote' | 'weather' | 'sting' | 'bsting' | 'static'). */
(function () {
  if (typeof I18N === 'undefined') return;
  Object.assign(I18N.he, {
    nw_title: 'החדשות', nw_sub: 'הסלון של יואב · שקיעה',
    nw_o_watch: 'צופים בחדשות עם החבר׳ה', nw_o_zap: 'זפזפו עם השלט', nw_o_jokes: 'בחרו מי צוחק על מה', nw_o_call: 'יואב מתקשר לגפן',
    nw_n_yoav: 'יואב', nw_n_hadar: 'הדר', nw_n_ido: 'עידו', nw_n_nehorai: 'נהוראי', nw_n_dolev: 'דולב', nw_n_gefen: 'גפן',
    nw_n_anchor: 'שירלי שידור · ערוץ 99', nw_n_rep: 'כתב ערוץ 99 · מהמסוק', nw_n_tv: 'הטלוויזיה', nw_n_all: 'כולם',
    nw_p_zap: 'לזפזפ', nw_p_pick: 'בחרו בדיחה', nw_skip: 'המשך ⏭', nw_laughs: 'צחוקים', nw_help: 'E / רווח — המשך · 1–3 בדיחה · עכבר / גרירה — להסתכל',
    nw_helpT: 'הקישו — המשך · גררו — להסתכל', nw_landed: 'נחת!', nw_flop: 'לא נחת…',
    // the phone
    nw_ph_calling: 'מחייג…', nw_ph_mobile: 'נייד', nw_ph_mute: 'השתק', nw_ph_keys: 'מקלדת', nw_ph_spk: 'רמקול', nw_ph_add: 'הוסף שיחה', nw_ph_video: 'וידאו', nw_ph_contacts: 'אנשי קשר', nw_ph_ended: 'השיחה הסתיימה',
    // the TV: channels
    nw_tv_shop: 'טופ־שופ 24', nw_tv_shop1: 'המחבת שלא נדבק אליה כלום!', nw_tv_shop2: 'רק ₪299.90', nw_tv_shop3: 'התקשרו עכשיו *9924', nw_tv_shop4: 'ועכשיו, במתנה — עוד מחבת!',
    nw_tv_drama: 'אהבה בגשם', nw_tv_drama1: 'ריקרדו… אתה… אח שלי?!', nw_tv_drama2: 'פרק 412',
    nw_tv_nature: 'עולם הטבע', nw_tv_nature1: 'הזכר הדומיננטי מגן על המקום הטוב ביותר במאורה. בכל מחיר.',
    nw_tv_99: 'חדשות 99', nw_tv_ch99: 'ערוץ 99', nw_tv_edition: 'מהדורת הערב', nw_tv_live: 'שידור חי', nw_tv_breaking: 'מבזק', nw_tv_local: 'בארץ', nw_tv_weather: 'מזג אוויר',
    nw_tv_pause: 'השהיה', nw_tv_resume: 'חזרה לשידור חי', nw_tv_viewers: 'צילום: גולשים · 18:31', nw_tv_chopper: 'מסוק ערוץ 99',
    nw_tv_h1: 'שחף חטף פלאפל מתייר בטיילת', nw_tv_s1: 'המשטרה פרסמה קלסתרון · מבקשת עדים',
    nw_tv_h2: 'שיא ארצי: 31 שעות על הספה', nw_tv_s2: 'השיאן: "הסוד הוא לא לקום בשביל השלט"',
    nw_tv_h3: 'פריצה לווילה של סמי קריפטו', nw_tv_s3: '"לקחו רק דברים לא חשובים"',
    nw_tv_h4: 'שקיעה זהובה, כבישים רטובים', nw_tv_s4: 'נהגים — זהירות בשדרה',
    nw_tv_h5: 'מרדף משטרתי באושן דרייב', nw_tv_s5: 'רכב־על שחור נמלט מניידות · שידור חי מהמסוק',
    nw_tv_wanted: 'מבוקש', nw_tv_wanted1: 'שחף, כבן 3', nw_tv_wanted2: 'לבן־אפור, מבט חצוף', nw_tv_wanted3: 'נראה לאחרונה עם פלאפל', nw_tv_idkit: 'קלסתרון · משטרת החוף',
    nw_tv_record: 'שיא ארצי · ישיבה רצופה על ספה', nw_tv_prev: 'השיא הקודם: 26:40:12',
    nw_tv_quote: '"לא לקחו שום דבר חשוב: מזומן, זהב, ארנק קר… והכבוד שלי."', nw_tv_quoteBy: 'סמי קריפטו, משפיען', nw_tv_coin: 'סמיקוין',
    nw_tv_tape: 'משטרה · אין מעבר', nw_tv_sunset: 'שקיעה 18:52', nw_tv_wet: 'כביש רטוב',
    nw_tv_tick: 'מחיר הקוטג׳ עלה שוב · הציבור: "הפעם באמת נצא להפגין"   ●   חתול נתקע על עמוד חשמל ברחוב הים · הכבאים: "הוא שם בכוונה"   ●   סמי קריפטו: "סמיקוין יחזור" · סמיקוין: לא הגיב   ●   הדולפינים של החוף ניצחו 3:2 בדקה ה־94   ●   תחזית: שקיעה זהובה, כבישים רטובים   ●   ',
    nw_tv_city1: 'החוף', nw_tv_city2: 'העיר', nw_tv_city3: 'קי איילנד', nw_tv_osd: 'ערוץ',
    // the surf
    nw_s01: 'שקט, שקט. החדשות מתחילות עוד דקה.', nw_s02: 'קנינו את המחבת הזאת. הכול נדבק אליה. גם אני.',
    nw_s03: 'רגע, תשאיר! אני חייב לדעת אם הוא אח שלה.', nw_s04: 'הוא תמיד אח שלה, נהוראי. תמיד.',
    nw_s05: 'זה יואב והספה.', nw_s06: 'במאורה הזאת, הזכר הדומיננטי מחזיק בשלט.', nw_s07: 'זהו. חדשות. אף אחד לא מדבר.',
    // the anchor (heard through the TV)
    nw_a01: 'ערב טוב, זו מהדורת הערב של ערוץ 99, ואני שירלי שידור.',
    nw_a02: 'נפתח בטיילת: שחף חטף היום פלאפל מידיו של תייר. המשטרה פרסמה קלסתרון ומבקשת מהציבור עזרה.',
    nw_a03: 'ומשהו קליל: תושב העיר שבר את השיא הארצי — שלושים ואחת שעות על הספה מול הטלוויזיה.',
    nw_a04: 'לפריצה הלילה לווילה של משפיען הקריפטו סמי קריפטו. סמי אמר לנו שהפורצים "לא לקחו שום דבר חשוב".',
    nw_a05: 'ומזג האוויר: אחרי הגשם, שקיעה זהובה וכבישים רטובים. נהגים — זהירות.',
    nw_a06: 'רגע, אנחנו קוטעים: מרדף משטרתי עכשיו באושן דרייב. עוברים לשידור חי מהמסוק שלנו.',
    nw_r01: 'רכב־על שחור, הנהג בקפוצ׳ון… עוד ניידת מצטרפת… הוא פשוט לא עוצר!',
    nw_a07: 'ואלה התמונות הראשונות, שצילמו גולשים בשדרה — רגעים לפני המרדף.',
    // jokes: item 1 (the seagull)
    nw_j1a: 'זה לא שחף. זה נהוראי בארבע בבוקר.', nw_j1b: 'קלסתרון לשחף? כל השחפים נראים אותו דבר.', nw_j1c: 'כבוד. עבודה נקייה, בלי עדים.',
    nw_r1a: 'הייתי רעב, בסדר?', nw_r1b: 'עידו… לא.', nw_r1c: 'אל תעודד אותו.',
    // item 2 (the couch record)
    nw_j2a: 'חובבן. אני עשיתי ארבעים. עם הפסקה אחת לשירותים.', nw_j2b: 'שלושים ואחת שעות? זה סוף שבוע רגיל אצל דולב.', nw_j2c: 'אני יכול לנהוג שלושים ואחת שעות.',
    nw_r2a: 'הפסקה אחת?!', nw_r2b: 'שלושים ושתיים. הוא עיגל למטה.', nw_r2c: 'לא קשור, עידו. בכלל לא קשור.',
    // item 3 (Sami Crypto — mission 2)
    nw_w3: '(שריקה תמימה)', nw_y3: 'אף אחד לא אומר כלום. אף. אחד.',
    nw_j3a: 'כבוד? אין לו כבוד מאז הסמיקוין.', nw_j3b: 'ארנק קר… חשבתי שזה מקרר.', nw_j3c: 'וואו. מי עושה דבר כזה? בושה.',
    nw_r3a: 'אמת.', nw_r3b: 'אחי, תעשה טובה.', nw_r3c: 'הדר, את גרועה בזה.',
    // item 4 (weather)
    nw_j4a: '"נהגים, זהירות." זה אליי. אני לוקח את זה אישית.', nw_j4b: 'כבישים רטובים? מושלם לדריפטים.',
    nw_r4a: 'אתה הכי זהיר שיש, עידו. זו הבעיה.', nw_r4b: 'אף אחד פה לא עושה דריפטים.',
    // breaking
    nw_b01: 'אוו, מרדף!', nw_b02: 'תגביר, תגביר!',
    nw_j5a: 'קפוצ׳ון בשלושים מעלות? הבן אדם מבקש שיתפסו אותו.', nw_j5b: 'אוטו של מיליונים, ונוהג כמו עידו.', nw_j5c: 'רגע… זה דווקא דריפט יפה.',
    nw_r5a: 'נתפס תוך שתי דקות. מתערב.', nw_r5b: '…תודה?', nw_r5c: 'עידו, אל תתלהב מעבריינים.',
    nw_g01: 'רגע… הקפוצ׳ון הזה…', nw_g02: 'את האוטו הזה ראיתי…', nw_g03: 'יואב, תעצור! תעצור את זה!',
    nw_g04: 'זה גפן!', nw_g05: 'גפן אלמקייס! בטלוויזיה!', nw_g06: '…והדריפט באמת היה יפה.', nw_g07: 'תביאו לי את הטלפון.',
    // the call
    nw_c01: 'כן?', nw_c02: 'גפן, צריך עזרה?', nw_c03: 'עזרה? אני בסדר גמור, אחי. הכול בשליטה.',
    nw_c04: 'אתה בטלוויזיה!', nw_c05: 'באמת? איך אני נראה?', nw_c06: 'שמן.', nw_c07: 'הקפוצ׳ון עושה לך כתפיים.',
    nw_c08: '…האמת? אולי קצת עזרה. יש פה מסוק שלא עוזב אותי.', nw_c09: 'תקשיב טוב.',
  });
  Object.assign(I18N.en, {
    nw_title: 'THE NEWS', nw_sub: "Yoav's living room · sunset",
    nw_o_watch: 'Watch the news with the crew', nw_o_zap: 'Flip channels with the remote', nw_o_jokes: 'Pick who mocks what', nw_o_call: 'Yoav calls Gefen',
    nw_n_yoav: 'Yoav', nw_n_hadar: 'Hadar', nw_n_ido: 'Ido', nw_n_nehorai: 'Nehorai', nw_n_dolev: 'Dolev', nw_n_gefen: 'Gefen',
    nw_n_anchor: 'Shirly Shidur · CHANNEL 99', nw_n_rep: 'CH 99 reporter · chopper', nw_n_tv: 'The TV', nw_n_all: 'Everyone',
    nw_p_zap: 'Flip the channel', nw_p_pick: 'Pick a joke', nw_skip: 'Next ⏭', nw_laughs: 'Laughs', nw_help: 'E / Space — next · 1–3 joke · mouse / drag — look around',
    nw_helpT: 'Tap — next · drag — look around', nw_landed: 'It landed!', nw_flop: 'It flopped…',
    nw_ph_calling: 'calling…', nw_ph_mobile: 'mobile', nw_ph_mute: 'mute', nw_ph_keys: 'keypad', nw_ph_spk: 'speaker', nw_ph_add: 'add call', nw_ph_video: 'video', nw_ph_contacts: 'contacts', nw_ph_ended: 'Call ended',
    nw_tv_shop: 'TOP-SHOP 24', nw_tv_shop1: 'The pan NOTHING sticks to!', nw_tv_shop2: 'Only ₪299.90', nw_tv_shop3: 'Call now *9924', nw_tv_shop4: 'And now, for FREE — another pan!',
    nw_tv_drama: 'LOVE IN THE RAIN', nw_tv_drama1: 'Ricardo… you are… my BROTHER?!', nw_tv_drama2: 'Episode 412',
    nw_tv_nature: 'WILD WORLD', nw_tv_nature1: 'The dominant male defends the best spot in the burrow. At any cost.',
    nw_tv_99: '99 NEWS', nw_tv_ch99: 'CHANNEL 99', nw_tv_edition: 'THE EVENING EDITION', nw_tv_live: 'LIVE', nw_tv_breaking: 'BREAKING', nw_tv_local: 'LOCAL', nw_tv_weather: 'WEATHER',
    nw_tv_pause: 'PAUSED', nw_tv_resume: 'Back to live', nw_tv_viewers: 'FOOTAGE: VIEWERS · 18:31', nw_tv_chopper: 'CHANNEL 99 CHOPPER',
    nw_tv_h1: 'Seagull snatches tourist’s falafel on the promenade', nw_tv_s1: 'Police release an identikit · witnesses wanted',
    nw_tv_h2: 'National record: 31 hours on the couch', nw_tv_s2: 'The champion: "the trick is not getting up for the remote"',
    nw_tv_h3: 'Burglary at Sami Crypto’s villa', nw_tv_s3: '"They only took unimportant things"',
    nw_tv_h4: 'Golden sunset, wet roads', nw_tv_s4: 'Drivers — take care on the boulevard',
    nw_tv_h5: 'POLICE CHASE ON OCEAN DRIVE', nw_tv_s5: 'Black hypercar flees patrol cars · live from the chopper',
    nw_tv_wanted: 'WANTED', nw_tv_wanted1: 'Seagull, about 3 years old', nw_tv_wanted2: 'White-grey, cheeky stare', nw_tv_wanted3: 'Last seen with a falafel', nw_tv_idkit: 'IDENTIKIT · COAST POLICE',
    nw_tv_record: 'NATIONAL RECORD · CONTINUOUS COUCH SITTING', nw_tv_prev: 'Previous record: 26:40:12',
    nw_tv_quote: '"They took nothing important: cash, gold, a cold wallet… and my dignity."', nw_tv_quoteBy: 'Sami Crypto, influencer', nw_tv_coin: 'SAMICOIN',
    nw_tv_tape: 'POLICE · DO NOT CROSS', nw_tv_sunset: 'Sunset 18:52', nw_tv_wet: 'Wet roads',
    nw_tv_tick: 'Cottage cheese up again · the public: "this time we will really protest"   ●   Cat stuck on a pole on Sea Street · fire dept: "he is doing it on purpose"   ●   Sami Crypto: "Samicoin will be back" · Samicoin: no comment   ●   The Coast Dolphins win 3:2 in the 94th minute   ●   Forecast: golden sunset, wet roads   ●   ',
    nw_tv_city1: 'THE COAST', nw_tv_city2: 'DOWNTOWN', nw_tv_city3: 'KEY ISLAND', nw_tv_osd: 'CH',
    nw_s01: "Quiet, quiet. The news starts in a minute.", nw_s02: 'We bought that pan. Everything sticks to it. Including me.',
    nw_s03: "Wait, leave it! I have to know if he's her brother.", nw_s04: "He's always her brother, Nehorai. Always.",
    nw_s05: "That's Yoav and the couch.", nw_s06: 'In this burrow, the dominant male holds the remote.', nw_s07: "That's it. News. Nobody talks.",
    nw_a01: "Good evening, this is CHANNEL 99's evening edition, I'm Shirly Shidur.",
    nw_a02: "We open on the promenade: a seagull snatched a falafel out of a tourist's hands today. Police released an identikit and ask the public for help.",
    nw_a03: 'Something lighter: a local man broke the national record — thirty-one hours on the couch in front of the TV.',
    nw_a04: 'Last night the villa of crypto influencer Sami Crypto was burgled. Sami told us the burglars "took nothing important".',
    nw_a05: 'And the weather: after the rain, a golden sunset and wet roads. Drivers — take care.',
    nw_a06: "Wait, we interrupt: a police chase right now on Ocean Drive. Let's go live to our chopper.",
    nw_r01: "A black hypercar, the driver in a hoodie… another patrol car joins… he's just not stopping!",
    nw_a07: 'And these are the first images, filmed by viewers on the boulevard — moments before the chase.',
    nw_j1a: "That's not a seagull. That's Nehorai at 4 AM.", nw_j1b: 'An identikit for a seagull? They all look the same.', nw_j1c: 'Respect. Clean job, no witnesses.',
    nw_r1a: 'I was hungry, OK?', nw_r1b: 'Ido… no.', nw_r1c: "Don't encourage him.",
    nw_j2a: 'Amateur. I did forty. With one bathroom break.', nw_j2b: "Thirty-one hours? That's a normal weekend at Dolev's.", nw_j2c: 'I can drive for thirty-one hours.',
    nw_r2a: 'ONE break?!', nw_r2b: 'Thirty-two. He rounded down.', nw_r2c: 'Not related, Ido. Not related at all.',
    nw_w3: '(innocent whistling)', nw_y3: 'Nobody says anything. No. Body.',
    nw_j3a: "Dignity? He hasn't had any since Samicoin.", nw_j3b: 'A cold wallet… I thought it was a fridge.', nw_j3c: 'Wow. Who would do such a thing? Shameful.',
    nw_r3a: 'True.', nw_r3b: 'Bro, please.', nw_r3c: "Hadar, you're terrible at this.",
    nw_j4a: '"Drivers, take care." That\'s about me. I take it personally.', nw_j4b: 'Wet roads? Perfect for drifting.',
    nw_r4a: "You're the most careful driver alive, Ido. That's the problem.", nw_r4b: 'Nobody here drifts.',
    nw_b01: 'Ooh, a chase!', nw_b02: 'Louder, louder!',
    nw_j5a: 'A hoodie in thirty degrees? The man is begging to get caught.', nw_j5b: 'A car worth millions, and he drives like Ido.', nw_j5c: "Wait… that's actually a nice drift.",
    nw_r5a: "Caught in two minutes. I'm betting.", nw_r5b: '…thanks?', nw_r5c: "Ido, don't get excited about criminals.",
    nw_g01: 'Wait… that hoodie…', nw_g02: "I've seen that car…", nw_g03: 'Yoav, pause! Pause it!',
    nw_g04: "IT'S GEFEN!", nw_g05: 'Gefen Elmakayes! On TV!', nw_g06: '…and the drift WAS nice.', nw_g07: 'Give me the phone.',
    nw_c01: 'Yeah?', nw_c02: 'Gefen, need help?', nw_c03: "Help? I'm totally fine, bro. Everything's under control.",
    nw_c04: "You're on TV!", nw_c05: 'Really? How do I look?', nw_c06: 'Fat.', nw_c07: 'The hoodie gives you shoulders.',
    nw_c08: "…actually? Maybe a little help. There's a chopper that won't leave me alone.", nw_c09: 'Listen carefully.',
  });
})();

const HNews = {
  active: false, phase: 'off', H: null, o: null, T: null, scene: null, members: [], run: 0, _last: null, tex: {}, _load: null,
  dbg: { fast: false, auto: false },
  /* ---------------------------------------------------------------- layout (metres; the TV wall is z = -3, the window wall x = -3.6) */
  C: {
    ROOM: { x0: -3.6, x1: 3.6, z0: -3.0, z1: 3.4, h: 2.7 },
    WIN: { z0: -2.55, z1: -0.85, y0: 0.82, y1: 2.36 }, DOOR: { z0: 0.05, z1: 2.05, y1: 2.26 },
    TV: { x: 0, y: 1.27, z: -2.905, w: 1.652, h: 0.93 }, // 75": the screen (the bezel adds ~1 cm)
    SEAT: 0.45, // couch seat surface
    SPOTS: { hadar: [-0.93, 1.16, Math.PI - 0.06, 0.45], yoav: [0.0, 1.13, Math.PI, 0.45], ido: [0.93, 1.16, Math.PI + 0.05, 0.45], dolev: [1.86, 0.02, Math.PI + 0.4, 0.45], nehorai: [-1.62, -0.42, Math.PI - 0.5, 0.36] },
    SUN: [-0.87, 0.16, 0.47], // toward the sun (low over the sea, beyond the window wall, a little to the left looking out): the light rakes toward the TV wall
  },
  FACES: { yoav: ['crew_faces', 0, 3], hadar: ['crew_faces', 1, 3], ido: ['crew_faces', 2, 3], nehorai: ['crew2_faces', 0, 2], dolev: ['crew2_faces', 1, 2], gefen: ['crew3_faces', 0, 1] },
  ACC: { yoav: '#ffd23f', hadar: '#5cf2a8', ido: '#4da3ff', nehorai: '#ff8a5c', dolev: '#b7e36a', gefen: '#ffc94a', anchor: '#ff4d64', rep: '#ff4d64', tv: '#c8d2e6', all: '#ffffff' },
  IDS: ['yoav', 'hadar', 'ido', 'nehorai', 'dolev'],
  T_HELP: null,

  rnd() { return this._R ? this._R() : Math.random(); },
  nameOf(id) { const k = 'nw_n_' + id, s = t(k); return s && s !== k ? s : id; },
  member(id) { return this.members.find(m => m.id === id) || null; },
  hasPose(n) { return !!(window.HModels && HModels.POSES && HModels.POSES.indexOf(n) >= 0); },
  sfxHas(n) { return !!(window.HAudio && HAudio.sfxNames && HAudio.sfxNames.indexOf(n) >= 0); },
  sfx(name, fb, o) { if (!window.HAudio) return false; try { if (this.sfxHas(name)) { HAudio.sfx(name, o); return true; } if (typeof fb === 'function') fb(); else if (fb && this.sfxHas(fb)) HAudio.sfx(fb, o); } catch (e) {} return false; },
  own(x) { this._own.push(x); return x; },
  he() { return typeof LANG === 'undefined' || LANG !== 'en'; },

  /* ======================================================================= assets */
  TEX: { teak: 1, walnut: 1, concrete: 1, marble: 1, leather: 1 },
  load(H) {
    if (this._load) return this._load;
    H = H || window.Heist; const T = (H && H.T) || window.THREE; if (!T) return Promise.resolve(false);
    const L = new T.TextureLoader(), aniso = H && H.renderer ? Math.min(8, H.renderer.capabilities.getMaxAnisotropy()) : 4;
    const one = (key, url, srgb, rep) => new Promise(res => {
      L.load(url, tx => { tx.encoding = srgb ? T.sRGBEncoding : T.LinearEncoding; if (rep) { tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.anisotropy = aniso; } this.tex[key] = tx; if (this.active && this._onTex) this._onTex(key); res(true); }, undefined, () => res(false));
    });
    const jobs = [one('studio', 'assets/m3/art_studio.jpg', true, false), one('sky', 'assets/m3/sky_sunset.jpg', true, false)];
    for (const k in this.TEX) { jobs.push(one('t_' + k, 'assets/m3/tex_' + k + '.jpg', true, true)); jobs.push(one('n_' + k, 'assets/m3/nrm_' + k + '.jpg', false, true)); }
    jobs.push(one('n_stucco', 'assets/m3/nrm_stucco.jpg', false, true));
    const img = (key, url) => new Promise(res => { const im = new Image(); im.onload = () => { this.tex[key] = im; res(true); }; im.onerror = () => res(false); im.src = url; });
    jobs.push(img('i_gefen', 'assets/crew3_faces.jpg'), img('i_sky', 'assets/m3/sky_sunset.jpg'), img('i_studio', 'assets/m3/art_studio.jpg'));
    this._load = Promise.all(jobs).then(r => r.every(Boolean)).catch(() => false);
    return this._load;
  },

  /* ======================================================================= lifecycle */
  open(H, o) {
    if (this.active) this.close();
    if (!H || !H.T || !H.renderer || !window.HModels) return false;
    o = o || {}; this.H = H; this.o = o; this.run++;
    const T = this.T = H.T; this.q = H.q || 'high'; this._own = []; this._R = HX.rng(9917); this._lights = [];
    this.load(H);
    this.S = { time: 0, t: 0, landed: 0, picks: [], done: false, item: 0, lines: 0 };
    this._v = new T.Vector3(); this._v2 = new T.Vector3(); this._v3 = new T.Vector3(); this._m4 = new T.Matrix4(); this._q = new T.Quaternion();
    this.scene = new T.Scene(); this.scene.name = 'hnews';
    this.sunDir = new T.Vector3().fromArray(this.C.SUN).normalize();
    this.buildMaterials(T);
    this.buildRoom(T);
    this.buildView(T);
    this.buildFurniture(T);
    this.buildKitchen(T);
    this.buildProps(T);
    this.buildClock(T);
    this.buildSmoke(T);
    this.buildLights(T);
    this.buildShafts(T);
    this.buildTV(T);
    this.setupMembers(o);
    this.cam = { shot: 'couch', yaw: 0, pitch: 0, sYaw: 0, sPitch: 0, t: 0, cut: true, p: new T.Vector3(), l: new T.Vector3(), fov: 50, cp: new T.Vector3(), cl: new T.Vector3(), cf: 50, blend: 1, drag: null };
    const self = this;
    this._int = { scene: this.scene, update: dt => self.update(dt), camera: (dt, c, m) => self.camera(dt, c, m), touchButtons: () => self.touchButtons(),
      noSticks: () => true, pointerLock: false, exposure: 0.92, grade: 0.12, bloomTh: 1.25 };
    (H.extraScenes || (H.extraScenes = [])).push(this.scene, this.tv.comp, ...this.tv.scenes);
    H.interior = this._int; H.state = 'interior';
    this._camNF = { near: H.camera.near, far: H.camera.far }; // camera() below narrows the planes to the room: the city gets its own back on close
    // lighting pipeline: HReal (interior preset + a probe of this room + the sun as the one shadow light), else our own
    this._hr = null;
    if (window.HReal && HReal.enable) {
      const was = HReal.on ? HReal.preset : null;
      try { HReal.enable(H, 'interior'); this._hr = { was }; } catch (e) { console.error(e); }
    }
    const sm = H.renderer.shadowMap; this._sm = { on: sm.enabled, type: sm.type, auto: sm.autoUpdate };
    this.sunShadow();
    this.active = true; this.phase = 'surf';
    this.ui();
    HHud.prompt(); if (H.setMarker && H.marker) H.setMarker(null);
    if (HHud.setObjective) HHud.setObjective(t('nw_title'), [{ t: t('nw_o_watch'), cur: true }]);
    this._tm = Input.touchMode; if (HHud.help) HHud.help(Input.touchMode ? t('nw_helpT') : t('nw_help'));
    this._wd = setInterval(() => { if (this.active && (!this.H.active || this.H.interior !== this._int)) this.close(); else if (this.active) this.pauseCheck(); }, 250);
    this.audioStart();
    this._probeT = 0.15; // the room probe waits for the first lit frame
    try { if (H.renderer.compile) H.renderer.compile(this.scene, H.camera); } catch (e) {}
    this.startScript(o.skipSurf ? 'news' : 'surf');
    return true;
  },
  stop() { this.close(); },
  close() {
    if (!this.active) return this._last || null;
    const H = this.H, res = this.result();
    this.active = false; this.phase = 'off'; this.run++;
    clearInterval(this._wd); this._wd = null;
    this.audioStop(); this.uiOff();
    if (this.tv && this.tv.video) { try { this.tv.video.pause(); this.tv.video.removeAttribute('src'); this.tv.video.load(); } catch (e) {} }
    if (window.HReal && HReal.on) { try { if (HReal.cine) HReal.cine(); } catch (e) {} }
    if (this._room) { try { this._room.dispose(); } catch (e) {} this._room = null; }
    if (this._shadow) { try { this._shadow.release(); } catch (e) {} this._shadow = null; }
    if (this._hr) { try { if (this._hr.was) HReal.enable(H, this._hr.was); else HReal.disable(); } catch (e) { console.error(e); } this._hr = null; }
    if (H.interior === this._int) { H.interior = null; if (H.state === 'interior') H.state = 'play'; }
    if (this._camNF && H.camera) { H.camera.near = this._camNF.near; H.camera.far = this._camNF.far; H.camera.updateProjectionMatrix(); } this._camNF = null;
    if (H.renderer && this._sm) { const sm = H.renderer.shadowMap; sm.enabled = this._sm.on; sm.type = this._sm.type; sm.autoUpdate = this._sm.auto; sm.needsUpdate = true; }
    if (HHud.ready !== false && HHud.$) { HHud.prompt(); HHud.setObjective('', []); HHud.help(''); if (HHud.$.obj) HHud.$.obj.style.visibility = ''; }
    for (const m of this.members) {
      const rig = m.rig, g = rig.group, p = m.prev;
      if (rig._c2) for (const k in rig._c2) { const pr = rig._c2[k]; if (!pr) continue; pr.visible = false; for (const ch of pr.children.slice()) { if (ch.userData.nwProp) pr.remove(ch); else if (ch.userData.nwHid !== undefined) { ch.visible = ch.userData.nwHid; delete ch.userData.nwHid; } } }
      if (g.parent) g.parent.remove(g);
      g.position.copy(p.pos); g.rotation.set(0, p.rot, 0); g.visible = p.vis;
      if (rig.mesh) rig.mesh.castShadow = !!p.cast;
      rig.base = undefined; rig.seatY = undefined; rig.reach = undefined; rig.lookYaw = undefined;
      try { rig.setPose('idle', 0, 1); } catch (e) {}
      if (!m.mine && p.parent && p.parent !== this.scene) p.parent.add(g);
      else if (m.mine) { try { if (rig.mesh && rig.mesh.skeleton) rig.mesh.skeleton.dispose(); if (rig.dispose && rig.kind !== 'civ') rig.dispose(); } catch (e) {} }
    }
    for (const r of (this.tv && this.tv.rigs) || []) { try { if (r.mesh && r.mesh.skeleton) r.mesh.skeleton.dispose(); } catch (e) {} }
    if (H.extraScenes) for (const sc of [this.scene, this.tv && this.tv.comp].concat(this.tv ? this.tv.scenes : [])) { const i = H.extraScenes.indexOf(sc); if (i >= 0) H.extraScenes.splice(i, 1); }
    for (const l of this._lights) { if (l.shadow && l.shadow.map) { try { l.shadow.map.dispose(); } catch (e) {} } }
    const disp = sc => sc && sc.traverse(o2 => { if (o2.userData.nw && o2.geometry) o2.geometry.dispose(); });
    disp(this.scene); if (this.tv) { disp(this.tv.comp); this.tv.scenes.forEach(disp); }
    for (const r of this._own) { try { r.dispose(); } catch (e) {} }
    this._own = []; this._lights = []; this.pillows = [];
    if (this.$) { this.$.root.remove(); this.$ = null; }
    this.members = []; this.scene = null; this.S = null; this.tv = null; this.gen = null; this.M = null;
    this._last = res;
    return res;
  },
  result() {
    const S = this.S; if (!S) return this._last || null;
    return { jokes: S.landed, picks: S.picks.slice(), time: +S.time.toFixed(1), done: !!S.done };
  },

  /* ======================================================================= procedural textures (canvas) */
  cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; },
  ctex(c, srgb, rep) { const T = this.T, tx = this.own(new T.CanvasTexture(c)); tx.encoding = srgb === false ? T.LinearEncoding : T.sRGBEncoding; if (rep) { tx.wrapS = tx.wrapT = T.RepeatWrapping; } tx.anisotropy = Math.min(8, this.H.renderer.capabilities.getMaxAnisotropy()); return tx; },
  // a normal map from a height field (h: Float32Array w*h, 0..1), tiling
  nrmTex(hf, w, h, k) {
    const c = this.cv(w, h), x = c.getContext('2d'), im = x.createImageData(w, h), d = im.data;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const a = hf[j * w + ((i + 1) % w)] - hf[j * w + ((i - 1 + w) % w)], b = hf[((j + 1) % h) * w + i] - hf[((j - 1 + h) % h) * w + i];
      let nx = -a * k, ny = b * k, nz = 1; const L = Math.hypot(nx, ny, nz); nx /= L; ny /= L; nz /= L;
      const o = (j * w + i) * 4; d[o] = (nx * 0.5 + 0.5) * 255; d[o + 1] = (ny * 0.5 + 0.5) * 255; d[o + 2] = (nz * 0.5 + 0.5) * 255; d[o + 3] = 255;
    }
    x.putImageData(im, 0, 0); return this.ctex(c, false, true);
  },
  noise2(w, h, oct, seed) { // tiling value noise, octaves
    const R = HX.rng(seed || 7), out = new Float32Array(w * h);
    for (let o = 0; o < oct; o++) {
      const g = 4 << o, amp = 1 / (1 << o), G = []; for (let i = 0; i < g * g; i++) G.push(R());
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const fx = i / w * g, fy = j / h * g, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
        const v = (a, b) => G[((b % g) * g) + (a % g)];
        out[j * w + i] += amp * ((v(x0, y0) * (1 - sx) + v(x0 + 1, y0) * sx) * (1 - sy) + (v(x0, y0 + 1) * (1 - sx) + v(x0 + 1, y0 + 1) * sx) * sy);
      }
    }
    let mn = 1e9, mx = -1e9; for (const v of out) { if (v < mn) mn = v; if (v > mx) mx = v; } for (let i = 0; i < out.length; i++) out[i] = (out[i] - mn) / (mx - mn || 1);
    return out;
  },
  makeTextures() {
    const X = {}, R = HX.rng(31);
    // woven upholstery: a fine basket weave + slubs (colour = light grey, tinted per piece by vertex colour)
    { const W = 256, hf = new Float32Array(W * W), n = this.noise2(W, W, 4, 3), c = this.cv(W, W), x = c.getContext('2d'), im = x.createImageData(W, W), d = im.data;
      for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
        const u = i / 4, v = j / 4, cu = Math.floor(u), cvv = Math.floor(v), warp = ((cu + cvv) & 1) ? 1 : 0, fu = u - cu, fv = v - cvv;
        const th = warp ? Math.sin(fv * Math.PI) : Math.sin(fu * Math.PI), slub = n[j * W + i];
        const h = 0.35 + 0.45 * th + 0.2 * slub; hf[j * W + i] = h;
        const g = 196 + 40 * (h - 0.5) + 18 * (slub - 0.5) + (R() - 0.5) * 10, o = (j * W + i) * 4;
        d[o] = g; d[o + 1] = g; d[o + 2] = g; d[o + 3] = 255;
      }
      x.putImageData(im, 0, 0); X.fab = this.ctex(c, true, true); X.fabN = this.nrmTex(hf, W, W, 2.2); }
    // a Berber rug: cream wool pile with a dark brown diamond lattice, a worn middle and a border
    { const W = 512, H = 384, c = this.cv(W, H), x = c.getContext('2d'), n = this.noise2(W, H, 5, 9), hf = new Float32Array(W * H);
      x.fillStyle = '#e9dfcc'; x.fillRect(0, 0, W, H);
      x.strokeStyle = '#3a2a22'; x.lineWidth = 7; x.lineCap = 'round';
      const cw = 64, ch = 56;
      for (let j = -1; j < H / ch + 1; j++) for (let i = -1; i < W / cw + 1; i++) { const cx = i * cw + (j & 1 ? cw / 2 : 0) + 10, cy = j * ch + 26; x.beginPath(); x.moveTo(cx, cy - ch / 2 + 4); x.lineTo(cx + cw / 2 - 4, cy); x.lineTo(cx, cy + ch / 2 - 4); x.lineTo(cx - cw / 2 + 4, cy); x.closePath(); x.stroke(); }
      x.fillStyle = '#3a2a22'; for (let i = 0; i < 40; i++) { x.beginPath(); x.arc(R() * W, R() * H, 2 + R() * 2, 0, 6.3); x.fill(); }
      x.lineWidth = 10; x.strokeRect(12, 12, W - 24, H - 24); x.lineWidth = 3; x.strokeRect(26, 26, W - 52, H - 52);
      const im = x.getImageData(0, 0, W, H), d = im.data;
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const o = (j * W + i) * 4, nn = n[j * W + i], pile = (R() - 0.5) * 26, wear = Math.exp(-((i - W * 0.5) ** 2 / (W * W * 0.06) + (j - H * 0.55) ** 2 / (H * H * 0.08))) * 18;
        for (let k = 0; k < 3; k++) d[o + k] = Math.max(0, Math.min(255, d[o + k] * (0.86 + 0.22 * nn) + pile - wear * (k === 2 ? 1.2 : 0.8)));
        hf[j * W + i] = 0.5 + (R() - 0.5) * 0.7 + nn * 0.3 - (d[o] < 120 ? 0.25 : 0); }
      x.putImageData(im, 0, 0); X.rug = this.ctex(c, true, false); X.rugN = this.nrmTex(hf, W, H, 1.4); }
    // plaster: a soft trowel mottling for the walls (colour multiplier near 1, so the paint colour stays honest)
    { const W = 256, n = this.noise2(W, W, 5, 5), c = this.cv(W, W), x = c.getContext('2d'), im = x.createImageData(W, W), d = im.data;
      for (let i = 0; i < W * W; i++) { const g = 236 + 19 * n[i]; d[i * 4] = g; d[i * 4 + 1] = g; d[i * 4 + 2] = g - 2; d[i * 4 + 3] = 255; }
      x.putImageData(im, 0, 0); X.plaster = this.ctex(c, true, true); }
    // monstera + snake-plant leaves (alpha cut-outs)
    { const c = this.cv(512, 256), x = c.getContext('2d');
      // monstera (left half): a heart-shaped leaf with splits and holes
      x.save(); x.translate(128, 128);
      const lg = x.createLinearGradient(-100, -100, 100, 100); lg.addColorStop(0, '#3f7a3a'); lg.addColorStop(1, '#1f4a22'); x.fillStyle = lg;
      x.beginPath(); x.moveTo(0, 118); x.bezierCurveTo(-130, 70, -120, -90, 0, -110); x.bezierCurveTo(120, -90, 130, 70, 0, 118); x.fill();
      x.globalCompositeOperation = 'destination-out';
      for (let s = -1; s <= 1; s += 2) for (let k = 0; k < 4; k++) { const a = -0.9 + k * 0.55; x.save(); x.rotate(s * (Math.PI / 2 - a)); x.fillRect(38 + k * 6, -5, 120, 10 - k); x.restore(); x.beginPath(); x.ellipse(s * (30 + k * 4), -60 + k * 38, 6, 11, s * 0.4, 0, 6.3); x.fill(); }
      x.globalCompositeOperation = 'source-over'; x.strokeStyle = 'rgba(170,210,140,.55)'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, 116); x.lineTo(0, -100); x.stroke();
      x.restore();
      // snake plant blade (right half): banded
      x.save(); x.translate(384, 0);
      const g2 = x.createLinearGradient(-40, 0, 40, 0); g2.addColorStop(0, '#c8c46a'); g2.addColorStop(0.14, '#2f5a2c'); g2.addColorStop(0.86, '#2f5a2c'); g2.addColorStop(1, '#c8c46a'); x.fillStyle = g2;
      x.beginPath(); x.moveTo(-34, 256); x.quadraticCurveTo(-40, 90, 0, 4); x.quadraticCurveTo(40, 90, 34, 256); x.fill();
      x.globalAlpha = 0.35; x.fillStyle = '#9ab870'; for (let j = 20; j < 256; j += 14) { x.beginPath(); x.ellipse(0, j, 24 * Math.min(1, j / 120), 3, 0, 0, 6.3); x.fill(); }
      x.restore();
      X.leaf = this.ctex(c, true, false); }
    this.X = X;
  },
  /* ======================================================================= materials */
  buildMaterials(T) {
    this.makeTextures();
    const X = this.X, tx = this.tex, env = this.H.env || null, S = o => this.own(new T.MeshStandardMaterial(Object.assign({ vertexColors: true, envMap: env, envMapIntensity: 0.6 }, o)));
    const rep = (k) => tx[k] || null;
    this.M = {
      paint: S({ map: X.plaster, roughness: 0.93, metalness: 0, normalMap: rep('n_stucco'), normalScale: new T.Vector2(0.12, 0.12), envMapIntensity: 0.25 }),
      ceil: S({ roughness: 0.97, metalness: 0, envMapIntensity: 0.2 }),
      floor: S({ map: rep('t_teak'), normalMap: rep('n_teak'), normalScale: new T.Vector2(0.45, 0.45), roughness: 0.42, metalness: 0, envMapIntensity: 0.9 }),
      concrete: S({ map: rep('t_concrete'), normalMap: rep('n_concrete'), normalScale: new T.Vector2(0.7, 0.7), roughness: 0.86, metalness: 0, envMapIntensity: 0.3 }),
      walnut: S({ map: rep('t_walnut'), normalMap: rep('n_walnut'), normalScale: new T.Vector2(0.3, 0.3), roughness: 0.38, metalness: 0, envMapIntensity: 0.8 }),
      marble: S({ map: rep('t_marble'), normalMap: rep('n_marble'), normalScale: new T.Vector2(0.2, 0.2), roughness: 0.14, metalness: 0, envMapIntensity: 1.1 }),
      leather: S({ map: rep('t_leather'), normalMap: rep('n_leather'), roughness: 0.55, metalness: 0, envMapIntensity: 0.5 }),
      fabric: S({ map: X.fab, normalMap: X.fabN, normalScale: new T.Vector2(0.6, 0.6), roughness: 0.96, metalness: 0, envMapIntensity: 0.15 }),
      rug: S({ map: X.rug, normalMap: X.rugN, normalScale: new T.Vector2(0.9, 0.9), roughness: 1, metalness: 0, envMapIntensity: 0.1 }),
      matte: S({ roughness: 0.85, metalness: 0, envMapIntensity: 0.3 }),
      satin: S({ roughness: 0.45, metalness: 0, envMapIntensity: 0.6 }),
      gloss: S({ roughness: 0.16, metalness: 0, envMapIntensity: 1.0 }),
      metal: S({ roughness: 0.32, metalness: 1, envMapIntensity: 1.1 }),
      chrome: S({ roughness: 0.08, metalness: 1, envMapIntensity: 1.3 }),
      blind: S({ roughness: 0.5, metalness: 0.2, envMapIntensity: 0.5, side: T.DoubleSide }),
      glass: S({ roughness: 0.03, metalness: 0, envMapIntensity: 1.4, transparent: true, opacity: 0.22, depthWrite: false }),
      bottle: S({ roughness: 0.06, metalness: 0, envMapIntensity: 1.3, transparent: true, opacity: 0.82 }),
      leaf: S({ map: X.leaf, alphaTest: 0.5, side: T.DoubleSide, roughness: 0.6, metalness: 0, envMapIntensity: 0.4 }),
      atlas: S({ roughness: 0.7, metalness: 0, envMapIntensity: 0.4 }),
      emis: this.own(new T.MeshBasicMaterial({ vertexColors: true, toneMapped: true })),
      sheer: S({ roughness: 0.9, metalness: 0, transparent: true, opacity: 0.5, side: T.DoubleSide, depthWrite: false, envMapIntensity: 0.1, emissive: new T.Color(0x000000) }),
    };
    this.M.atlas.map = this.makeAtlas();
    // late textures (open() before load() finished): plug them in when they land
    this._onTex = key => { const M = this.M; if (!M) return; const map = { t_teak: ['floor', 'map'], n_teak: ['floor', 'normalMap'], t_concrete: ['concrete', 'map'], n_concrete: ['concrete', 'normalMap'], t_walnut: ['walnut', 'map'], n_walnut: ['walnut', 'normalMap'], t_marble: ['marble', 'map'], n_marble: ['marble', 'normalMap'], t_leather: ['leather', 'map'], n_leather: ['leather', 'normalMap'], n_stucco: ['paint', 'normalMap'] }[key];
      if (map) { M[map[0]][map[1]] = this.tex[key]; M[map[0]].needsUpdate = true; } if (key === 'studio' && this.tv) this.tv.onStudioTex(); if (key === 'i_sky' && this._viewTex) this.drawView(); };
  },
  // one atlas for the small printed things (book spines, cans, the pizza, posters, the clock face, labels): 1024 x 1024,
  // regions are [u0, v0, u1, v1] in this.AT
  makeAtlas() {
    const W = 1024, c = this.cv(W, W), x = c.getContext('2d'), R = HX.rng(77), A = this.AT = {}, he = this.he();
    const reg = (k, px, py, pw, ph) => { A[k] = [px / W, 1 - (py + ph) / W, (px + pw) / W, 1 - py / W]; };
    x.fillStyle = '#888'; x.fillRect(0, 0, W, W);
    // book spines: 0..512 x 0..256, 32 spines 16 x 256
    const spine = ['#7a2a24', '#22384f', '#c9b48a', '#2f4a33', '#e3d9c6', '#1b1b1d', '#b5562a', '#5a4a7a', '#d8a440', '#33302c', '#8a8f86', '#a33a52'];
    for (let i = 0; i < 32; i++) { const col = spine[i % spine.length], X0 = i * 16; x.fillStyle = col; x.fillRect(X0, 0, 16, 256);
      x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(X0, 0, 2, 256); x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(X0 + 14, 0, 2, 256);
      x.fillStyle = R() < 0.5 ? 'rgba(230,200,120,.85)' : 'rgba(250,250,245,.8)'; x.fillRect(X0 + 4, 30 + R() * 40, 8, 2); x.fillRect(X0 + 5, 90 + R() * 80, 6, 50 + R() * 50); x.fillRect(X0 + 4, 220, 8, 3); }
    reg('books', 0, 0, 512, 256);
    // a cola can label (invented brand) 512..768 x 0..128
    { const X0 = 512; const g = x.createLinearGradient(X0, 0, X0, 128); g.addColorStop(0, '#d01c2a'); g.addColorStop(1, '#8a0f18'); x.fillStyle = g; x.fillRect(X0, 0, 256, 128);
      x.fillStyle = '#fff'; x.font = '900 46px Rubik, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ZOOMA', X0 + 128, 62); x.fillStyle = 'rgba(255,255,255,.7)'; x.fillRect(X0, 98, 256, 4); reg('can', X0, 0, 256, 128); }
    // a lemon soda can 768..1024 x 0..128
    { const X0 = 768; x.fillStyle = '#e8e24a'; x.fillRect(X0, 0, 256, 128); x.fillStyle = '#2e7d32'; x.font = '900 40px Rubik, sans-serif'; x.textAlign = 'center'; x.fillText('LIMONIT', X0 + 128, 66); reg('can2', X0, 0, 256, 128); }
    // beer label 512..768 x 128..256
    { const X0 = 512, Y0 = 128; x.fillStyle = '#f1e6c8'; x.fillRect(X0, Y0, 256, 128); x.fillStyle = '#1c3c2a'; x.fillRect(X0, Y0 + 18, 256, 92); x.fillStyle = '#e0c068'; x.font = '800 34px Rubik, sans-serif'; x.textAlign = 'center'; x.fillText('GOLDA', X0 + 128, Y0 + 66); x.font = '600 16px Rubik'; x.fillText('LAGER · 4.9%', X0 + 128, Y0 + 94); reg('beer', X0, Y0, 256, 128); }
    // the pizza (three slices gone) 0..256 x 256..512, round, on cardboard
    { const X0 = 0, Y0 = 256, cx = X0 + 128, cy = Y0 + 128; x.fillStyle = '#c9a66b'; x.fillRect(X0, Y0, 256, 256); for (let i = 0; i < 200; i++) { x.fillStyle = `rgba(90,60,30,${R() * 0.15})`; x.fillRect(X0 + R() * 256, Y0 + R() * 256, 3, 1); }
      x.save(); x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, 118, 0.2, 0.2 + Math.PI * 2 * 5 / 8); x.closePath(); x.clip();
      x.fillStyle = '#d99a4a'; x.beginPath(); x.arc(cx, cy, 118, 0, 6.3); x.fill(); x.fillStyle = '#c4401e'; x.beginPath(); x.arc(cx, cy, 104, 0, 6.3); x.fill();
      for (let i = 0; i < 90; i++) { const a = R() * 6.3, r = R() * 100; x.fillStyle = `rgba(250,${215 + R() * 30},${120 + R() * 60},${0.5 + R() * 0.5})`; x.beginPath(); x.ellipse(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 10 + R() * 14, 7 + R() * 9, R() * 3, 0, 6.3); x.fill(); }
      for (let i = 0; i < 16; i++) { const a = R() * 6.3, r = 20 + R() * 78; x.fillStyle = '#1a1612'; x.beginPath(); x.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 6, 0, 6.3); x.fill(); x.fillStyle = '#d99a4a'; x.beginPath(); x.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 2.4, 0, 6.3); x.fill(); }
      x.strokeStyle = 'rgba(120,60,20,.5)'; x.lineWidth = 2; for (let k = 0; k < 8; k++) { const a = 0.2 + k * Math.PI / 4; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * 118, cy + Math.sin(a) * 118); x.stroke(); }
      x.restore(); x.fillStyle = 'rgba(140,70,20,.35)'; for (let i = 0; i < 9; i++) { x.beginPath(); x.arc(cx + 30 + R() * 60, cy - 70 + R() * 40, 3 + R() * 5, 0, 6.3); x.fill(); } reg('pizza', X0, Y0, 256, 256); }
    // the pizza box lid print 256..512 x 256..512
    { const X0 = 256, Y0 = 256; x.fillStyle = '#d2b27a'; x.fillRect(X0, Y0, 256, 256); x.strokeStyle = '#b3261e'; x.lineWidth = 6; x.beginPath(); x.arc(X0 + 128, Y0 + 118, 70, 0, 6.3); x.stroke();
      x.fillStyle = '#b3261e'; x.font = '900 34px Rubik, sans-serif'; x.textAlign = 'center'; x.fillText(he ? 'פיצה' : 'PIZZA', X0 + 128, Y0 + 108); x.font = '800 26px Rubik'; x.fillText(he ? 'של שלומי' : 'SHLOMI', X0 + 128, Y0 + 140); x.font = '600 18px Rubik'; x.fillText('*6060', X0 + 128, Y0 + 222); reg('pizzaLid', X0, Y0, 256, 256); }
    // the clock face 512..768 x 256..512
    { const X0 = 512, Y0 = 256, cx = X0 + 128, cy = Y0 + 128; x.fillStyle = '#f4f1ea'; x.fillRect(X0, Y0, 256, 256); x.fillStyle = '#1b1b1b'; for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; x.save(); x.translate(cx + Math.sin(a) * 104, cy - Math.cos(a) * 104); x.rotate(a); x.fillRect(-3, -10, 6, k % 3 ? 12 : 20); x.restore(); } reg('clock', X0, Y0, 256, 256); }
    // a framed print (a retro sunset over the sea, screen-printed look) 768..1024 x 256..576
    { const X0 = 768, Y0 = 256, w = 256, h = 320; const g = x.createLinearGradient(0, Y0, 0, Y0 + h); g.addColorStop(0, '#f6d7a8'); g.addColorStop(0.55, '#f08a5d'); g.addColorStop(0.56, '#2a5a74'); g.addColorStop(1, '#173446'); x.fillStyle = g; x.fillRect(X0, Y0, w, h);
      x.fillStyle = '#f9e2b0'; x.beginPath(); x.arc(X0 + 128, Y0 + 176, 52, Math.PI, 0); x.fill(); x.fillStyle = 'rgba(249,226,176,.6)'; for (let k = 0; k < 6; k++) x.fillRect(X0 + 128 - 46 + k * 6, Y0 + 186 + k * 14, 92 - k * 12, 4);
      x.fillStyle = '#1d2a2e'; x.font = '800 22px Rubik'; x.textAlign = 'center'; x.fillText('COAST · 1987', X0 + 128, Y0 + 300); reg('print', X0, Y0, w, h); }
    // a gaming poster 0..256 x 512..864 ("KING OF THE COUCH")
    { const X0 = 0, Y0 = 512, w = 256, h = 352; const g = x.createLinearGradient(0, Y0, 0, Y0 + h); g.addColorStop(0, '#1a0f2e'); g.addColorStop(1, '#3a0f3a'); x.fillStyle = g; x.fillRect(X0, Y0, w, h);
      x.strokeStyle = '#ff4fd8'; x.lineWidth = 3; for (let k = 0; k < 8; k++) { x.beginPath(); x.moveTo(X0, Y0 + 230 + k * 14); x.lineTo(X0 + w, Y0 + 230 + k * 14); x.stroke(); }
      x.fillStyle = '#ffd23f'; x.font = '400 54px "Bebas Neue", Impact, sans-serif'; x.textAlign = 'center'; x.fillText('KING', X0 + 128, Y0 + 90); x.fillText('OF THE', X0 + 128, Y0 + 140); x.fillText('COUCH', X0 + 128, Y0 + 190);
      x.font = '700 16px Rubik'; x.fillStyle = '#fff'; x.fillText('THE GAME', X0 + 128, Y0 + 330); reg('poster', X0, Y0, w, h); }
    // fridge photos / magnets / a calendar 256..512 x 512..768
    { const X0 = 256, Y0 = 512; const cols = ['#e04a3a', '#3a8ae0', '#f0c040', '#40b070', '#f0f0f0']; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const px = X0 + i * 64, py = Y0 + j * 64; x.fillStyle = '#f6f3ec'; x.fillRect(px + 2, py + 2, 60, 60);
        const g = x.createLinearGradient(px, py, px + 60, py + 60); g.addColorStop(0, cols[(i + j) % 5]); g.addColorStop(1, cols[(i * 3 + j + 2) % 5]); x.fillStyle = g; x.fillRect(px + 6, py + 6, 52, 40); x.fillStyle = 'rgba(0,0,0,.25)'; x.beginPath(); x.arc(px + 24, py + 30, 9, 0, 6.3); x.arc(px + 42, py + 32, 8, 0, 6.3); x.fill(); }
      reg('photos', X0, Y0, 256, 256); }
    // sunflower-seed bag + a chips bag 512..768 x 512..768
    { const X0 = 512, Y0 = 512; x.fillStyle = '#1f6b3a'; x.fillRect(X0, Y0, 128, 256); x.fillStyle = '#f3d23a'; x.beginPath(); x.arc(X0 + 64, Y0 + 100, 40, 0, 6.3); x.fill(); x.fillStyle = '#5a3a1a'; x.beginPath(); x.arc(X0 + 64, Y0 + 100, 20, 0, 6.3); x.fill(); x.fillStyle = '#fff'; x.font = '800 22px Rubik'; x.textAlign = 'center'; x.fillText(he ? 'גרעינים' : 'SEEDS', X0 + 64, Y0 + 180);
      x.fillStyle = '#e8a020'; x.fillRect(X0 + 128, Y0, 128, 256); x.fillStyle = '#c41e1e'; x.fillRect(X0 + 128, Y0 + 60, 128, 70); x.fillStyle = '#fff'; x.font = '900 26px Rubik'; x.fillText('KRISPO', X0 + 192, Y0 + 104); reg('seeds', X0, Y0, 128, 256); reg('chips', X0 + 128, Y0, 128, 256); }
    // white keys + plain fills used by the merged props (solid patches so vertex colour tints them)
    x.fillStyle = '#ffffff'; x.fillRect(768, 640, 64, 64); reg('white', 776, 648, 48, 48);
    const tx = this.ctex(c, true, false); tx.generateMipmaps = true; return tx;
  },

  /* ======================================================================= geometry builder
     Static pieces accumulate per material key and merge into one mesh each (vertex colour = per-piece tint, linear). */
  boxG(w, h, d, uvs, r, bulge) {
    const T = this.T, N = r ? 8 : 1, g = new T.BoxGeometry(w, h, d, N, N, N);
    if (r) {
      const p = g.attributes.position, n = g.attributes.normal, hw = w / 2, hh = h / 2, hd = d / 2; r = Math.min(r, 0.95 * Math.min(hw, hh, hd));
      const rm = (c, half) => { const a = Math.min(1, Math.abs(c) / half), s = Math.sign(c), k = 1 - r / half; return s * half * (a <= 0.25 ? a / 0.25 * k : k + (a - 0.25) / 0.75 * (1 - k)); };
      for (let i = 0; i < p.count; i++) {
        let x = rm(p.getX(i), hw), y = rm(p.getY(i), hh), z = rm(p.getZ(i), hd);
        const ix = HX.clamp(x, -(hw - r), hw - r), iy = HX.clamp(y, -(hh - r), hh - r), iz = HX.clamp(z, -(hd - r), hd - r);
        let dx = x - ix, dy = y - iy, dz = z - iz; const L = Math.hypot(dx, dy, dz);
        if (L > 1e-7) { dx /= L; dy /= L; dz /= L; x = ix + dx * r; y = iy + dy * r; z = iz + dz * r; n.setXYZ(i, dx, dy, dz); }
        if (bulge) { const u = ix / (hw - r || 1), v = iz / (hd - r || 1), f = Math.max(0, 1 - u * u) * Math.max(0, 1 - v * v); if (y > 0) y += bulge * f * (0.4 + 0.6 * Math.max(0, dy)); else y -= bulge * 0.3 * f; const s2 = 1 + bulge * 0.5 * Math.max(0, 1 - Math.abs(iy / (hh - r || 1))); x *= s2; z *= s2; }
        p.setXYZ(i, x, y, z);
      }
    }
    if (uvs) { const uv = g.attributes.uv, per = (N + 1) * (N + 1), dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let i = 0; i < uv.count; i++) { const f = Math.min(5, Math.floor(i / per)); uv.setXY(i, uv.getX(i) * dims[f][0] * uvs, uv.getY(i) * dims[f][1] * uvs); } }
    return g;
  },
  builder() {
    const T = this.T, acc = {}, self = this, E = new T.Euler(), Q = new T.Quaternion(), P = new T.Vector3(), Sv = new T.Vector3(), cc = new Map();
    const lin = hex => { let c = cc.get(hex); if (!c) { c = new T.Color(hex).convertSRGBToLinear(); cc.set(hex, c); } return c; };
    const B = {
      lin,
      // o: { rx, ry, rz (Euler YXZ), sx, sy, sz, uv (repeats per metre), r (rounding), bulge, seg, open, uvr (atlas rect for planes) }
      put(key, g, x, y, z, col, o) { o = o || {}; E.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'); Q.setFromEuler(E); P.set(x, y, z); Sv.set(o.sx || 1, o.sy || 1, o.sz || 1);
        (acc[key] || (acc[key] = [])).push([g, new T.Matrix4().compose(P, Q, Sv), lin(col === undefined ? 0xffffff : col), o.uvr || null]); return B; },
      box(key, x, y, z, w, h, d, col, o) { o = o || {}; return B.put(key, self.boxG(w, h, d, o.uv || 0, o.r || 0, o.bulge || 0), x, y + h / 2, z, col, o); }, // y = bottom
      bb(key, x0, y0, z0, x1, y1, z1, col, o) { return B.box(key, (x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, col, o); },
      cyl(key, x, y, z, rt, rb, h, col, o) { o = o || {}; return B.put(key, new T.CylinderGeometry(rt, rb, h, o.seg || 16, 1, !!o.open), x, y + (o.center ? 0 : h / 2), z, col, o); },
      sph(key, x, y, z, r, col, o) { o = o || {}; return B.put(key, new T.SphereGeometry(r, o.seg || 12, o.seg2 || 8), x, y, z, col, o); },
      lathe(key, pts, x, y, z, col, o) { o = o || {}; return B.put(key, new T.LatheGeometry(pts.map(q => new T.Vector2(q[0], q[1])), o.seg || 24), x, y, z, col, o); },
      plane(key, x, y, z, w, h, col, o) { return B.put(key, new T.PlaneGeometry(w, h), x, y, z, col, o); },
      tube(key, pts, r, col, o) { o = o || {}; const cv = new T.CatmullRomCurve3(pts.map(q => new T.Vector3(q[0], q[1], q[2]))); return B.put(key, new T.TubeGeometry(cv, o.n || Math.max(8, pts.length * 6), r, o.rs || 6, false), 0, 0, 0, col, o); },
      geo(key, g, x, y, z, col, o) { return B.put(key, g, x, y, z, col, o); },
      build(parent, opts) {
        const out = {};
        for (const key in acc) {
          const list = acc[key], mat = self.M[key]; if (!mat) continue;
          let n = 0; const gs = list.map(it => { const g = it[0].index ? it[0].toNonIndexed() : it[0]; n += g.attributes.position.count; return g; });
          const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = new Float32Array(n * 3), nm = new T.Matrix3(), v = new T.Vector3();
          let o3 = 0, o2 = 0;
          list.forEach((it, i) => {
            const g = gs[i], m = it[1], c = it[2], r = it[3], P2 = g.attributes.position, N2 = g.attributes.normal, U2 = g.attributes.uv; nm.getNormalMatrix(m);
            for (let k = 0; k < P2.count; k++) {
              v.fromBufferAttribute(P2, k).applyMatrix4(m); pos[o3] = v.x; pos[o3 + 1] = v.y; pos[o3 + 2] = v.z;
              if (N2) { v.fromBufferAttribute(N2, k).applyMatrix3(nm).normalize(); nor[o3] = v.x; nor[o3 + 1] = v.y; nor[o3 + 2] = v.z; }
              col[o3] = c.r; col[o3 + 1] = c.g; col[o3 + 2] = c.b;
              let uu = U2 ? U2.getX(k) : 0, vv = U2 ? U2.getY(k) : 0; if (r) { uu = r[0] + (r[2] - r[0]) * uu; vv = r[1] + (r[3] - r[1]) * vv; }
              uv[o2] = uu; uv[o2 + 1] = vv; o3 += 3; o2 += 2;
            }
            if (g !== it[0]) g.dispose(); it[0].dispose();
          });
          const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.BufferAttribute(nor, 3)); geo.setAttribute('uv', new T.BufferAttribute(uv, 2)); geo.setAttribute('color', new T.BufferAttribute(col, 3));
          geo.computeBoundingSphere(); geo.computeBoundingBox();
          const mesh = new T.Mesh(geo, mat); mesh.userData.nw = true; mesh.name = 'nw-' + key; mesh.matrixAutoUpdate = false; mesh.updateMatrix();
          if (opts && opts.noCast && opts.noCast.indexOf(key) >= 0) mesh.userData.rlNoCast = true;
          parent.add(mesh); out[key] = mesh;
        }
        for (const k in acc) delete acc[k];
        return out;
      },
    };
    return B;
  },

  /* ======================================================================= the apartment */
  buildRoom(T) {
    const B = this.builder(), C = this.C, R = C.ROOM, W = C.WIN, D = C.DOOR, H = R.h, WALL = 0xeee7dc, ANTH = 0x34373c, WT = 0.24;
    this.root = new T.Group(); this.root.name = 'nw-room'; this.scene.add(this.root);
    // shell: floor (top y = 0), ceiling, walls (the window wall is the outside wall: thicker, with real reveals)
    B.box('floor', 0, -0.08, (R.z0 + R.z1) / 2, R.x1 - R.x0 + 0.5, 0.08, R.z1 - R.z0 + 0.5, 0xe2d3be, { uv: 0.36 });
    B.bb('ceil', R.x0 - 0.3, H, R.z0 - 0.3, R.x1 + 0.3, H + 0.16, R.z1 + 0.3, 0xf4f1ec);
    B.bb('paint', R.x0 - WT, 0, R.z0 - 0.2, R.x1 + 0.2, H, R.z0, WALL, { uv: 0.5 });                      // TV wall
    B.bb('paint', R.x0 - WT, 0, R.z1, R.x1 + 0.2, H, R.z1 + 0.2, WALL, { uv: 0.5 });                      // back (kitchen) wall
    const HD = { z0: 0.12, z1: 1.04, h: 2.1 };                                                             // the hallway door (right wall)
    B.bb('paint', R.x1, 0, R.z0, R.x1 + 0.2, H, HD.z0, WALL, { uv: 0.5 }); B.bb('paint', R.x1, HD.h, HD.z0, R.x1 + 0.2, H, HD.z1, WALL, { uv: 0.5 }); B.bb('paint', R.x1, 0, HD.z1, R.x1 + 0.2, H, R.z1, WALL, { uv: 0.5 });
    const xo = R.x0 - WT;                                                                                  // left (outside) wall around the window + the balcony door
    B.bb('paint', xo, 0, R.z0, R.x0, H, W.z0, WALL, { uv: 0.5 }); B.bb('paint', xo, 0, W.z0, R.x0, W.y0, W.z1, WALL, { uv: 0.5 }); B.bb('paint', xo, W.y1, W.z0, R.x0, H, W.z1, WALL, { uv: 0.5 });
    B.bb('paint', xo, 0, W.z1, R.x0, H, D.z0, WALL, { uv: 0.5 }); B.bb('paint', xo, D.y1, D.z0, R.x0, H, D.z1, WALL, { uv: 0.5 }); B.bb('paint', xo, 0, D.z1, R.x0, H, R.z1, WALL, { uv: 0.5 });
    this.HD = HD;
    // the concrete feature wall behind the TV, skirting boards, a ceiling cove line
    B.bb('concrete', -1.78, 0, R.z0, 1.78, H, R.z0 + 0.03, 0xf2eee8, { uv: 0.55 });
    const sk = (x0, z0, x1, z1) => B.bb('satin', x0, 0, z0, x1, 0.085, z1, 0xf2efe9);
    sk(-1.78 - 0.01, R.z0, -1.78, R.z0 + 0.045); sk(R.x0, R.z0, -1.78, R.z0 + 0.014); sk(1.78, R.z0, R.x1, R.z0 + 0.014);
    sk(R.x0, R.z0, R.x0 + 0.014, W.z1 + 0.0); sk(R.x0, W.z1, R.x0 + 0.014, D.z0); sk(R.x0, D.z1, R.x0 + 0.014, R.z1);
    sk(R.x1 - 0.014, R.z0, R.x1, HD.z0); sk(R.x1 - 0.014, HD.z1, R.x1, 2.75);
    B.bb('satin', R.x0, H - 0.05, R.z0, R.x1, H, R.z0 + 0.02, 0xf4f1ec); B.bb('satin', R.x0, H - 0.05, R.z0, R.x0 + 0.02, H, R.z1, 0xf4f1ec);
    // ---- the window: anthracite aluminium frame mid-wall, a sliding sash, glass, a marble sill, the venetian blind inside
    const xf = R.x0 - 0.12, fz0 = W.z0, fz1 = W.z1, zm = (fz0 + fz1) / 2;
    B.bb('satin', xf - 0.03, W.y0, fz0, xf + 0.03, W.y0 + 0.05, fz1, ANTH); B.bb('satin', xf - 0.03, W.y1 - 0.05, fz0, xf + 0.03, W.y1, fz1, ANTH);
    B.bb('satin', xf - 0.03, W.y0, fz0, xf + 0.03, W.y1, fz0 + 0.05, ANTH); B.bb('satin', xf - 0.03, W.y0, fz1 - 0.05, xf + 0.03, W.y1, fz1, ANTH);
    B.bb('satin', xf - 0.035, W.y0 + 0.05, zm - 0.03, xf + 0.035, W.y1 - 0.05, zm + 0.03, ANTH);
    B.bb('marble', R.x0 - 0.13, W.y0 - 0.03, fz0 - 0.04, R.x0 + 0.05, W.y0, fz1 + 0.04, 0xffffff);
    B.bb('paint', R.x0 - WT - 0.06, W.y0 - 0.05, fz0 - 0.03, R.x0 - WT + 0.02, W.y0, fz1 + 0.03, 0xd8d0c4); // outside sill
    B.plane('glass', xf + 0.012, (W.y0 + W.y1) / 2, (fz0 + zm) / 2, zm - fz0 - 0.05, W.y1 - W.y0 - 0.1, 0xffffff, { ry: Math.PI / 2 });
    B.plane('glass', xf - 0.012, (W.y0 + W.y1) / 2, (zm + fz1) / 2, fz1 - zm - 0.05, W.y1 - W.y0 - 0.1, 0xffffff, { ry: Math.PI / 2 });
    // venetian blind: 25 mm slats, lowered to 1.1 m (a full strip of sun under it), tilted half open
    const bx = R.x0 + 0.05, bz0 = fz0 + 0.03, bz1 = fz1 - 0.03, bl = bz1 - bz0, by0 = 1.1, by1 = W.y1 - 0.06, pitch = 0.0215, tilt = this.BLIND_TILT;
    B.bb('blind', bx - 0.03, by1, bz0 - 0.01, bx + 0.03, by1 + 0.045, bz1 + 0.01, 0xe9e7e2);                   // head rail
    for (let y = by1 - 0.012; y > by0 + 0.01; y -= pitch) B.box('blind', bx, y, (bz0 + bz1) / 2, 0.025, 0.0018, bl, 0xe6e3dc, { rz: tilt });
    B.bb('blind', bx - 0.016, by0 - 0.012, bz0, bx + 0.016, by0, bz1, 0xe0ddd6);                               // bottom rail
    for (const zz of [bz0 + 0.18, (bz0 + bz1) / 2, bz1 - 0.18]) for (const s of [-1, 1]) B.bb('blind', bx + s * 0.0135 - 0.0008, by0, zz - 0.006, bx + s * 0.0135 + 0.0008, by1, zz + 0.006, 0xd8d4cc);
    B.cyl('matte', bx + 0.03, by0 - 0.42, bz1 - 0.06, 0.0018, 0.0018, by1 - by0 + 0.4, 0xd8d4cc, { seg: 4 });
    B.cyl('satin', bx + 0.03, by0 - 0.47, bz1 - 0.06, 0.008, 0.008, 0.05, 0xe6e3dc, { seg: 8 });
    this.blind = { x: bx, y0: by0, y1: by1, z0: bz0, z1: bz1, pitch, tilt };
    // ---- the balcony door: a fixed pane + a sliding pane pushed open behind it
    const dx = R.x0 - 0.12, dz0 = D.z0, dz1 = D.z1, dzm = dz0 + 1.0;
    B.bb('satin', dx - 0.04, D.y1 - 0.06, dz0, dx + 0.04, D.y1, dz1, ANTH); B.bb('satin', dx - 0.04, 0, dz0, dx + 0.04, 0.03, dz1, 0x55585e);
    B.bb('satin', dx - 0.04, 0, dz0, dx + 0.04, D.y1, dz0 + 0.06, ANTH); B.bb('satin', dx - 0.04, 0, dz1 - 0.06, dx + 0.04, D.y1, dz1, ANTH);
    B.bb('satin', dx + 0.0, 0.03, dzm - 0.03, dx + 0.035, D.y1 - 0.06, dzm + 0.03, ANTH);
    const sp0 = dz0 + 0.1, sp1 = sp0 + 0.98; // the sliding panel, open
    B.bb('satin', dx - 0.04, 0.03, sp0, dx - 0.01, D.y1 - 0.06, sp0 + 0.045, ANTH); B.bb('satin', dx - 0.04, 0.03, sp1 - 0.045, dx - 0.01, D.y1 - 0.06, sp1, ANTH);
    B.bb('satin', dx - 0.04, 0.03, sp0, dx - 0.01, 0.1, sp1, ANTH); B.bb('satin', dx - 0.04, D.y1 - 0.13, sp0, dx - 0.01, D.y1 - 0.06, sp1, ANTH);
    B.bb('chrome', dx - 0.045, 1.0, sp1 - 0.07, dx - 0.04, 1.2, sp1 - 0.05, 0xd0d0d0);
    B.plane('glass', dx + 0.018, D.y1 / 2, (dz0 + dzm) / 2, dzm - dz0 - 0.08, D.y1 - 0.12, 0xffffff, { ry: Math.PI / 2 });
    B.plane('glass', dx - 0.025, D.y1 / 2, (sp0 + sp1) / 2, sp1 - sp0 - 0.08, D.y1 - 0.2, 0xffffff, { ry: Math.PI / 2 });
    this.doorGap = { z0: sp1, z1: dz1 - 0.06 };
    // curtain rod over the door
    B.cyl('metal', R.x0 + 0.09, 2.42, (dz0 + dz1) / 2 + 0.25, 0.011, 0.011, dz1 - dz0 + 0.9, 0x2a2a2a, { rx: Math.PI / 2, center: true, seg: 8 });
    // ---- the balcony outside: tiles, a glass railing on aluminium posts, a chair, a plant, a drying rack
    const bx0 = R.x0 - WT - 1.7, bxi = R.x0 - WT;
    B.bb('matte', bx0, -0.18, -0.8, bxi, 0, 3.2, 0xcfc6b8, { uv: 1.2 });
    B.bb('paint', bx0 - 0.05, H + 0.05, -0.8, bxi, H + 0.25, 3.2, 0xe8e1d6);
    B.bb('paint', bx0, 0, -0.85, bxi, 1.05, -0.8, 0xe8e1d6); B.bb('paint', bx0, 0, 3.2, bxi, 1.05, 3.25, 0xe8e1d6);
    B.bb('metal', bx0 + 0.02, 1.0, -0.8, bx0 + 0.07, 1.05, 3.2, 0x9aa0a6);
    for (let z = -0.78; z <= 3.2; z += 0.995) B.bb('metal', bx0 + 0.025, 0, z, bx0 + 0.065, 1.0, z + 0.04, 0x9aa0a6);
    B.plane('glass', bx0 + 0.045, 0.52, 1.2, 4.0, 0.92, 0xd8e4e8, { ry: Math.PI / 2 });
    // white resin chair + a little side table + a drying rack with two towels
    { const cx = bx0 + 0.75, cz = 2.55; B.box('gloss', cx, 0.4, cz, 0.46, 0.04, 0.44, 0xefefec, { r: 0.015, ry: 0.4 }); B.box('gloss', cx + 0.17, 0.44, cz + 0.1, 0.06, 0.42, 0.42, 0xefefec, { r: 0.02, ry: 0.4, rz: -0.12 });
      for (const [lx, lz] of [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]]) B.cyl('gloss', cx + lx, 0, cz + lz, 0.017, 0.02, 0.4, 0xefefec, { seg: 6 }); }
    { const rx = bx0 + 0.55, rz = 0.5; for (const s of [-1, 1]) B.box('metal', rx, 0, rz + s * 0.45, 0.02, 1.05, 0.02, 0xc8ccd0, { rz: s * 0.0 });
      for (let k = 0; k < 4; k++) B.cyl('metal', rx - 0.27 + k * 0.18, 1.0, rz, 0.005, 0.005, 0.92, 0xc8ccd0, { rx: Math.PI / 2, center: true, seg: 5 });
      B.box('fabric', rx - 0.27, 0.62, rz - 0.05, 0.012, 0.38, 0.52, 0xd65a48, { r: 0.004 }); B.box('fabric', rx + 0.09, 0.55, rz + 0.1, 0.012, 0.45, 0.4, 0x4a7fa8, { r: 0.004 }); }
    { const px = bx0 + 1.2, pz = -0.35; B.cyl('matte', px, 0, pz, 0.24, 0.18, 0.42, 0xb8653e, { seg: 14 }); for (let k = 0; k < 7; k++) { const a = k * 2.4; B.sph('leaf', px + Math.cos(a) * 0.16, 0.6 + (k % 3) * 0.16, pz + Math.sin(a) * 0.16, 0.2, 0x3f6e32, { seg: 7, seg2: 5, uvr: [0.05, 0.1, 0.4, 0.9] }); } }
    // the hallway behind the open door (dim), the door leaf ajar, its frame
    B.bb('paint', R.x1 + 0.2, 0, HD.z0 - 0.7, R.x1 + 1.8, H, HD.z0 - 0.5, 0xd8d0c4); B.bb('paint', R.x1 + 0.2, 0, HD.z1 + 0.5, R.x1 + 1.8, H, HD.z1 + 0.7, 0xd8d0c4);
    B.bb('paint', R.x1 + 1.8, 0, HD.z0 - 0.7, R.x1 + 2.0, H, HD.z1 + 0.7, 0xd8d0c4); B.bb('floor', R.x1 + 0.1, -0.02, HD.z0 - 0.6, R.x1 + 1.85, 0, HD.z1 + 0.6, 0xc8b8a0, { uv: 0.36 });
    B.bb('satin', R.x1 - 0.02, 0, HD.z0 - 0.07, R.x1 + 0.22, HD.h + 0.07, HD.z0, 0xf4f1ec); B.bb('satin', R.x1 - 0.02, 0, HD.z1, R.x1 + 0.22, HD.h + 0.07, HD.z1 + 0.07, 0xf4f1ec); B.bb('satin', R.x1 - 0.02, HD.h, HD.z0, R.x1 + 0.22, HD.h + 0.07, HD.z1, 0xf4f1ec);
    { const hx = R.x1 + 0.2, hz = HD.z0 + 0.02, a = -1.05, L = HD.z1 - HD.z0 - 0.03; B.box('satin', hx + Math.sin(-a) * L / 2, 0, hz + Math.cos(a) * L / 2, 0.04, HD.h - 0.01, L, 0xf4f1ec, { ry: a }); }
    // coat hooks + a jacket in the hallway (seen through the door)
    B.box('fabric', R.x1 + 1.75, 1.05, HD.z0 + 0.45, 0.12, 0.7, 0.42, 0x2c3a52, { r: 0.05, bulge: 0.02 });
    this.static = B.build(this.root, { noCast: ['glass'] });
  },
  BLIND_TILT: 0.62,

  /* the city at sunset outside: a hand-painted plate on a cylinder 38 m out (sky from the sunset panorama, the sea, the
     skyline in aerial perspective, rooftops with solar water heaters, palms); bright, so windows bloom like a real camera */
  buildView(T) {
    const R = 38, segs = 48, a0 = -Math.PI * 0.62, a1 = Math.PI * 0.62, yTop = 24, yBot = -32;
    const g = new T.CylinderGeometry(R, R, yTop - yBot, segs, 1, true, 0, a1 - a0);
    // the cylinder's theta 0 points +z; we want the arc centred on -x (out of the window wall)
    const c = this.cv(2048, 1024); this._viewC = c; this._viewTex = this.ctex(c, true, false); this.drawView();
    const m = this.own(new T.MeshBasicMaterial({ map: this._viewTex, side: T.DoubleSide, color: new T.Color(1.55, 1.5, 1.45), fog: false, depthWrite: false }));
    const mesh = new T.Mesh(g, m); mesh.position.set(-1.0, (yTop + yBot) / 2 + 1.25, 0.2); mesh.rotation.y = -Math.PI / 2 + (a1 - a0) / 2; mesh.renderOrder = -2; mesh.userData.nw = true; mesh.userData.rlSkip = true;
    mesh.scale.x = -1; // seen from inside
    this.scene.add(mesh); this.view = mesh; this._viewArc = a1 - a0;
  },
  drawView() {
    const c = this._viewC, x = c.getContext('2d'), W = c.width, Hh = c.height, img = this.tex.i_sky, R = HX.rng(5), he = this.he();
    const yTop = 24, yBot = -32, row = y => (yTop - (y - 1.25)) / (yTop - yBot) * Hh;  // canvas row for a height (eye level y = 1.25 is the horizon)
    const hor = row(1.25), sunU = 0.5 - 36 / (this._viewArc * 180 / Math.PI || 223), sx = sunU * W;
    // sky
    if (img) { const sc = 1.55, iw = img.width * sc, ih = img.height * sc, ix = sx - 0.5 * img.width * sc, iy = hor - 412 / 720 * img.height * sc; x.drawImage(img, ix, iy, iw, ih); if (ix > 0) x.drawImage(img, ix - iw, iy, iw, ih); if (ix + iw < W) x.drawImage(img, ix + iw, iy, iw, ih); }
    else { const gg = x.createLinearGradient(0, 0, 0, hor); gg.addColorStop(0, '#5a4c7a'); gg.addColorStop(0.6, '#e88a6a'); gg.addColorStop(1, '#ffb070'); x.fillStyle = gg; x.fillRect(0, 0, W, hor + 2); }
    { const gg = x.createLinearGradient(0, 0, 0, hor); gg.addColorStop(0, 'rgba(40,30,80,0.25)'); gg.addColorStop(1, 'rgba(255,170,110,0.0)'); x.fillStyle = gg; x.fillRect(0, 0, W, hor); }
    // the sun glow
    { const rg = x.createRadialGradient(sx, hor - 52, 2, sx, hor - 52, 420); rg.addColorStop(0, 'rgba(255,245,220,1)'); rg.addColorStop(0.03, 'rgba(255,220,160,0.95)'); rg.addColorStop(0.12, 'rgba(255,160,90,0.45)'); rg.addColorStop(1, 'rgba(255,120,80,0)'); x.fillStyle = rg; x.fillRect(0, 0, W, hor + 40); }
    // sea band below the horizon (the photo's sea is already there when loaded); sun glitter path
    if (!img) { const gs = x.createLinearGradient(0, hor, 0, hor + 120); gs.addColorStop(0, '#7a5a78'); gs.addColorStop(1, '#3a3050'); x.fillStyle = gs; x.fillRect(0, hor, W, 200); }
    x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 260; i++) { const yy = hor + 4 + Math.pow(R(), 1.6) * 90, w = (1 + (yy - hor) / 30) * (6 + R() * 18); x.fillStyle = `rgba(255,${170 + R() * 60},${110 + R() * 50},${0.08 + R() * 0.2})`; x.fillRect(sx - w * 2 + (R() - 0.5) * (yy - hor) * 1.2, yy, w, 1.4); } x.globalCompositeOperation = 'source-over';
    // skyline layers: far (hazy, lilac), mid, near rooftops (dark, warm-lit windows), palms
    const layer = (y0, hMin, hMax, wMin, wMax, col, haze, win, gapC, roofs) => {
      let px = -20; while (px < W + 20) {
        const w = wMin + R() * (wMax - wMin), hgt = hMin + Math.pow(R(), 1.7) * (hMax - hMin), d = Math.abs(px + w / 2 - sx);
        if (gapC && d < gapC * (0.6 + R() * 0.5)) { px += w * 0.7; continue; } // keep the sea and the sun open in the middle
        const top = y0 - hgt; x.fillStyle = col; x.fillRect(px, top, w, y0 - top + 600);
        if (roofs) { if (R() < 0.55) { x.fillRect(px + w * 0.2, top - 7, w * 0.16, 7); x.fillRect(px + w * 0.25, top - 12, w * 0.06, 5); } if (R() < 0.35) { x.save(); x.translate(px + w * 0.6, top); x.rotate(-0.35); x.fillRect(-12, -5, 24, 4); x.restore(); x.fillRect(px + w * 0.6 - 2, top - 10, 4, 10); } if (R() < 0.3) x.fillRect(px + w * 0.45, top - 22, 1.5, 22); }
        if (win) for (let yy = top + 6; yy < y0 - 3; yy += 9) for (let xx = px + 4; xx < px + w - 5; xx += 8) { const r = R(); if (r < win) { x.fillStyle = r < win * 0.4 ? 'rgba(255,214,150,0.9)' : 'rgba(255,190,120,0.55)'; x.fillRect(xx, yy, 4, 5); } }
        if (haze) { x.fillStyle = haze; x.fillRect(px, top, w, y0 - top + 600); }
        // a warm rim where the low sun grazes the edge facing it
        x.fillStyle = 'rgba(255,170,110,0.18)'; x.fillRect(px + (px + w / 2 < sx ? w - 2 : 0), top, 2, y0 - top);
        px += w + (R() < 0.2 ? R() * 30 : 0);
      }
    };
    layer(hor + 6, 20, 120, 26, 70, '#6e5a7c', 'rgba(220,150,150,0.38)', 0.02, 260, false);
    layer(hor + 40, 30, 150, 40, 110, '#3c2f48', 'rgba(200,120,120,0.16)', 0.05, 200, true);
    layer(hor + 150, 30, 120, 70, 170, '#221a26', null, 0.09, 0, true);
    // palm silhouettes on the boulevard
    const palm = (px, py, hgt, sc) => { x.strokeStyle = '#140f16'; x.lineWidth = 3 * sc; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + 10 * sc, py - hgt * 0.5, px + 4 * sc, py - hgt); x.stroke(); x.fillStyle = '#140f16';
      for (let k = 0; k < 9; k++) { const a = -Math.PI + k / 8 * Math.PI + (R() - 0.5) * 0.3, L = (26 + R() * 14) * sc; x.save(); x.translate(px + 4 * sc, py - hgt); x.rotate(a); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(L * 0.5, -6 * sc, L, 8 * sc); x.quadraticCurveTo(L * 0.5, 2 * sc, 0, 2 * sc); x.fill(); x.restore(); } };
    for (let i = 0; i < 16; i++) { const px = R() * W; if (Math.abs(px - sx) < 60) continue; palm(px, hor + 130 + R() * 40, 70 + R() * 60, 0.8 + R() * 0.5); }
    // the street far below (a few warm lights) and the bottom dark
    const gb = x.createLinearGradient(0, hor + 150, 0, Hh); gb.addColorStop(0, 'rgba(20,14,22,0)'); gb.addColorStop(0.35, '#18121a'); gb.addColorStop(1, '#0e0b10'); x.fillStyle = gb; x.fillRect(0, hor + 150, W, Hh);
    for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(255,${180 + R() * 50},${110 + R() * 60},${0.4 + R() * 0.5})`; x.fillRect(R() * W, hor + 260 + R() * 160, 2 + R() * 3, 2); }
    if (this._viewTex) this._viewTex.needsUpdate = true;
  },

  /* ---------------------------------------------------------------- furniture: the couch (the KING OF THE COUCH), table, rug, TV unit, shelves, lamps, plants */
  buildFurniture(T) {
    const B = this.builder(), C = this.C, R = C.ROOM, CO = 0x41656a, LEG = 0x2a1c14, A = this.AT;
    // the sectional: main run x -1.5..1.42 (seat z 0.74..1.48), the chaise on the right x 1.42..2.32 (forward to z -0.3)
    const SY = C.SEAT, F = { uv: 2.2 };
    B.bb('fabric', -1.5, 0.1, 0.74, 1.42, 0.3, 1.74, CO, { uv: 2.2, r: 0.03 });
    B.bb('fabric', 1.42, 0.1, -0.3, 2.32, 0.3, 1.74, CO, { uv: 2.2, r: 0.03 });
    B.bb('fabric', -1.5, 0.3, 1.5, 2.32, 0.66, 1.76, CO, { uv: 2.2, r: 0.05 });                       // back frame
    B.bb('fabric', -1.74, 0.1, 0.72, -1.5, 0.62, 1.76, CO, { uv: 2.2, r: 0.08, bulge: 0.01 });         // left arm
    B.bb('fabric', 2.32, 0.1, -0.32, 2.52, 0.56, 1.76, CO, { uv: 2.2, r: 0.08, bulge: 0.01 });         // chaise arm
    for (let k = 0; k < 3; k++) B.box('fabric', -1.02 + k * 0.97, 0.3, 1.11, 0.955, SY - 0.3, 0.76, CO, Object.assign({ r: 0.055, bulge: 0.018 - k * 0.003 }, F));
    B.box('fabric', 1.87, 0.3, 0.71, 0.89, SY - 0.3, 2.0, CO, Object.assign({ r: 0.055, bulge: 0.016 }, F));
    for (let k = 0; k < 4; k++) B.box('fabric', -1.02 + k * 0.965, 0.42, 1.43, 0.93, 0.5, 0.23, CO, Object.assign({ r: 0.08, bulge: 0.03, rx: 0.2 + (k === 1 ? 0.05 : 0) }, F));
    for (const [x, z] of [[-1.68, 0.78], [-1.68, 1.7], [2.46, -0.26], [2.46, 1.7], [0.4, 1.7], [0.4, 0.78], [1.5, -0.26]]) B.cyl('walnut', x, 0, z, 0.025, 0.018, 0.1, LEG, { seg: 8 });
    // a knitted throw over the left arm (a draped sheet with folds)
    { const g = new T.PlaneGeometry(1, 1, 18, 14), p = g.attributes.position, path = [[-1.38, SY + 0.02], [-1.5, 0.58], [-1.6, 0.64], [-1.7, 0.62], [-1.76, 0.48], [-1.78, 0.22]];
      for (let i = 0; i < p.count; i++) { const u = p.getX(i) + 0.5, v = p.getY(i) + 0.5, s = v * (path.length - 1), k = Math.min(path.length - 2, Math.floor(s)), f = s - k, px = path[k][0] + (path[k + 1][0] - path[k][0]) * f, py = path[k][1] + (path[k + 1][1] - path[k][1]) * f;
        const z = 0.9 + u * 0.62 + Math.sin(v * 9) * 0.02 * v, fold = Math.sin(u * 17 + v * 3) * 0.012 + Math.sin(u * 6.3) * 0.02 * v; p.setXYZ(i, px - fold * 0.6, py + fold * 0.4, z); }
      g.computeVertexNormals(); B.geo('fabric', g, 0, 0, 0, 0xd8c7a3, { uvr: [0, 0, 3, 3] }); }
    // coffee table: walnut slab on black steel legs, a magazine shelf under it
    const TB = this.TB = { x: 0.0, z: -0.24, w: 1.24, d: 0.66, h: 0.42 };
    B.box('walnut', TB.x, TB.h - 0.04, TB.z, TB.w, 0.04, TB.d, 0xffffff, { uv: 1.6, r: 0.008 });
    B.box('walnut', TB.x, 0.1, TB.z, TB.w - 0.1, 0.02, TB.d - 0.1, 0xd8c8b8, { uv: 1.6 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box('metal', TB.x + sx * (TB.w / 2 - 0.06), 0, TB.z + sz * (TB.d / 2 - 0.06), 0.03, TB.h - 0.04, 0.03, 0x1b1b1d);
    for (let k = 0; k < 3; k++) B.box('atlas', TB.x - 0.25 + k * 0.03, 0.12 + k * 0.006, TB.z + 0.02, 0.3, 0.006, 0.22, 0xffffff, { ry: 0.2 * k - 0.1, uvr: A.print });
    // rug
    B.box('rug', 0, 0, -0.1, 3.3, 0.012, 2.4, 0xffffff, { ry: 0 });
    // TV unit: walnut credenza, fluted doors, black legs; the TV is in buildTV
    B.bb('walnut', -1.2, 0.14, R.z0 + 0.02, 1.2, 0.56, R.z0 + 0.44, 0xffffff, { uv: 1.4 });
    for (let k = 0; k < 40; k++) B.box('walnut', -1.17 + k * 0.06, 0.17, R.z0 + 0.446, 0.04, 0.36, 0.012, 0xcfc0b0, { r: 0.005 });
    for (const sx of [-1.1, 1.1]) for (const sz of [0.08, 0.38]) B.box('metal', sx, 0, R.z0 + sz, 0.025, 0.14, 0.025, 0x1b1b1d);
    // soundbar, console (+ controller), router with LEDs, a plant, books, a framed photo, the cable bundle
    B.box('matte', 0, 0.56, R.z0 + 0.2, 0.96, 0.065, 0.1, 0x161618, { r: 0.025 });
    B.box('gloss', 0.78, 0.56, R.z0 + 0.22, 0.32, 0.075, 0.26, 0xf2f2f0, { r: 0.02 }); B.box('matte', 0.78, 0.6, R.z0 + 0.22, 0.322, 0.014, 0.262, 0x18181a);
    B.box('gloss', 0.62, 0.56, R.z0 + 0.4, 0.15, 0.04, 0.1, 0x18181a, { r: 0.018, ry: 0.4 });
    B.box('matte', -0.92, 0.56, R.z0 + 0.15, 0.22, 0.04, 0.15, 0xf0f0ee, { r: 0.012 }); for (let k = 0; k < 4; k++) B.cyl('matte', -0.99 + k * 0.045, 0.6, R.z0 + 0.1, 0.004, 0.004, 0.16, 0xf0f0ee, { seg: 5 });
    for (let k = 0; k < 4; k++) B.box('atlas', -0.6 + k * 0.032, 0.56, R.z0 + 0.25, 0.03, 0.24 - k * 0.015, 0.17, 0xffffff, { uvr: [A.books[0] + k * 0.0156 * 3, A.books[1], A.books[0] + (k * 3 + 1) * 0.0156, A.books[3]], rz: 0 });
    B.box('walnut', -0.35, 0.56, R.z0 + 0.3, 0.14, 0.18, 0.02, 0x2a1c14, { rx: -0.2 }); B.plane('atlas', -0.35, 0.655, R.z0 + 0.313, 0.11, 0.14, 0xffffff, { rx: -0.2, uvr: A.photos });
    B.tube('matte', [[0.25, 0.9, R.z0 + 0.05], [0.3, 0.7, R.z0 + 0.04], [0.28, 0.58, R.z0 + 0.06]], 0.008, 0x101012);
    B.tube('matte', [[0.15, 0.9, R.z0 + 0.05], [0.2, 0.72, R.z0 + 0.035], [0.18, 0.58, R.z0 + 0.06]], 0.006, 0x101012);
    // the phone charger: wall socket under the window -> across the floor -> the side table
    B.box('satin', -3.58, 0.28, -0.4, 0.02, 0.08, 0.08, 0xf4f4f2); B.tube('matte', [[-3.57, 0.3, -0.4], [-3.45, 0.012, -0.3], [-2.9, 0.01, 0.2], [-2.4, 0.01, 0.8], [-2.12, 0.15, 1.05], [-2.05, 0.555, 1.12]], 0.0035, 0xf0f0ee, { n: 60 });
    // the bookshelf on the right wall: walnut uprights, 5 shelves of books, a trophy, a speaker, a pothos trailing down
    { const x0 = R.x1 - 0.34, z0 = -2.5, z1 = -1.3; B.bb('walnut', x0, 0, z0, R.x1, 2.0, z0 + 0.03, 0xffffff, { uv: 1.4 }); B.bb('walnut', x0, 0, z1 - 0.03, R.x1, 2.0, z1, 0xffffff, { uv: 1.4 });
      const R2 = HX.rng(11);
      for (let s = 0; s < 6; s++) { const y = 0.05 + s * 0.39; B.bb('walnut', x0, y, z0, R.x1, y + 0.025, z1, 0xffffff, { uv: 1.4 }); if (s === 5) break;
        let z = z0 + 0.05; while (z < z1 - 0.08) { if (R2() < 0.12) { z += 0.12; continue; } const w = 0.022 + R2() * 0.03, h = 0.2 + R2() * 0.12, d = 0.16 + R2() * 0.08, i = Math.floor(R2() * 32), lean = R2() < 0.08 ? 0.2 : 0;
          B.box('atlas', R.x1 - 0.02 - d / 2, y + 0.025, z + w / 2, d, h, w, 0xffffff, { uvr: [A.books[0] + i * 16 / 1024 * 1, A.books[1], A.books[0] + (i + 1) * 16 / 1024, A.books[3]], rx: lean }); z += w + 0.002; } }
      B.lathe('gloss', [[0, 0], [0.04, 0], [0.04, 0.01], [0.015, 0.03], [0.012, 0.09], [0.035, 0.11], [0.05, 0.17], [0, 0.17]], R.x1 - 0.16, 1.24, -1.48, 0xd4a640, { seg: 14 });
      B.box('matte', R.x1 - 0.17, 0.83, -2.35, 0.2, 0.3, 0.18, 0x2a2622, { r: 0.015 }); B.cyl('matte', R.x1 - 0.268, 0.9, -2.35, 0.055, 0.055, 0.005, 0x111111, { rz: Math.PI / 2, seg: 16 });
      B.cyl('matte', R.x1 - 0.17, 1.98, -1.9, 0.09, 0.07, 0.14, 0xf0ede6, { seg: 12 });
      for (let k = 0; k < 18; k++) { const a = k * 1.7, L = 0.15 + (k % 6) * 0.12; B.plane('leaf', R.x1 - 0.24 - Math.cos(a) * 0.05, 2.1 - L * (k % 3 ? 1 : 0.4), -1.9 + Math.sin(a) * 0.13 + (k % 2 ? 0.05 : -0.05), 0.09, 0.09, 0x4f8a3a, { ry: a, rx: -0.4, uvr: [0, 0, 0.5, 1] }); } }
    // wall art: the KING OF THE COUCH poster (TV wall, left), a sunset print (right wall), the clock (TV wall, right)
    B.box('walnut', -2.65, 1.12, R.z0 + 0.01, 0.56, 0.76, 0.025, 0x1b1714); B.plane('atlas', -2.65, 1.5, R.z0 + 0.037, 0.5, 0.69, 0xffffff, { uvr: A.poster });
    B.box('satin', R.x1 - 0.015, 1.16, -0.55, 0.025, 0.72, 0.58, 0xf4f1ec); B.plane('atlas', R.x1 - 0.03, 1.52, -0.55, 0.5, 0.62, 0xffffff, { ry: -Math.PI / 2, uvr: A.print });
    B.cyl('matte', 2.55, 1.93, R.z0 + 0.02, 0.19, 0.19, 0.04, 0x1b1b1b, { rx: Math.PI / 2, center: true, seg: 28 }); B.plane('atlas', 2.55, 1.93, R.z0 + 0.041, 0.35, 0.35, 0xffffff, { uvr: A.clock });
    // split air conditioner over the clock (an Israeli living room has one), with its tiny green LED
    B.box('gloss', 2.45, 2.26, R.z0 + 0.12, 0.98, 0.29, 0.22, 0xf3f2ee, { r: 0.04 }); B.box('matte', 2.45, 2.27, R.z0 + 0.23, 0.9, 0.03, 0.02, 0xd8d6d0, { rx: 0.5 });
    B.box('emis', 2.86, 2.4, R.z0 + 0.232, 0.008, 0.008, 0.003, 0x4dff7a);
    // the AC's condensate pipe running down the wall to the floor (a real detail)
    B.box('satin', 2.9, 0.08, R.z0 + 0.025, 0.035, 2.2, 0.03, 0xf2f0ea);
    // side table left of the couch (the lava lamp stands on it), Nehorai's leather pouf
    B.cyl('walnut', -2.02, 0.53, 1.14, 0.25, 0.25, 0.03, 0xffffff, { seg: 28 }); B.cyl('metal', -2.02, 0, 1.14, 0.012, 0.012, 0.53, 0x1b1b1d, { seg: 8 }); B.cyl('metal', -2.02, 0, 1.14, 0.17, 0.17, 0.012, 0x1b1b1d, { seg: 20 });
    const NP = C.SPOTS.nehorai; B.cyl('leather', NP[0], 0, NP[1], 0.29, 0.3, NP[3] - 0.02, 0xa0846a, { seg: 24 }); B.cyl('leather', NP[0], NP[3] - 0.02, NP[1], 0.27, 0.29, 0.02, 0xa0846a, { seg: 24 });
    // tripod floor lamp behind the side table (lit: a warm drum shade)
    { const lx = -2.3, lz = 1.95; for (let k = 0; k < 3; k++) { const a = k * 2.094 + 0.3; B.cyl('walnut', lx + Math.cos(a) * 0.2, 0, lz + Math.sin(a) * 0.2, 0.012, 0.014, 1.42, 0x6a4a30, { seg: 6, rx: Math.sin(a) * 0.14, rz: -Math.cos(a) * 0.14 }); }
      B.cyl('matte', lx, 1.3, lz, 0.008, 0.008, 0.2, 0x222222, { seg: 6 }); this.LAMP = { x: lx, y: 1.5, z: lz }; }
    // plants: a big monstera by the balcony door, a snake plant beside the TV unit
    { const px = -2.95, pz = 2.7; B.cyl('matte', px, 0, pz, 0.22, 0.17, 0.4, 0xe8e2d6, { seg: 18 }); B.cyl('matte', px, 0.37, pz, 0.2, 0.2, 0.02, 0x3a2a1e, { seg: 18 });
      const R3 = HX.rng(3); for (let k = 0; k < 11; k++) { const a = k * 2.39 + R3() * 0.3, L = 0.55 + R3() * 0.6, tx = px + Math.cos(a) * L * 0.42, tz = pz + Math.sin(a) * L * 0.42, ty = 0.4 + L * 0.9;
        B.tube('satin', [[px, 0.38, pz], [px + Math.cos(a) * 0.08, 0.4 + L * 0.5, pz + Math.sin(a) * 0.08], [tx, ty, tz]], 0.008, 0x4a7a3a, { n: 10, rs: 4 });
        B.plane('leaf', tx + Math.cos(a) * 0.14, ty + 0.03, tz + Math.sin(a) * 0.14, 0.42 + R3() * 0.14, 0.42, 0xffffff, { ry: -a + Math.PI / 2, rx: -1.0 - R3() * 0.4, uvr: [0, 0, 0.5, 1] }); } }
    { const px = 1.55, pz = R.z0 + 0.3; B.cyl('matte', px, 0, pz, 0.15, 0.12, 0.34, 0x2a2826, { seg: 16 }); const R4 = HX.rng(8);
      for (let k = 0; k < 9; k++) { const a = k * 2.1, h = 0.6 + R4() * 0.45; B.plane('leaf', px + Math.cos(a) * 0.05, 0.32 + h / 2, pz + Math.sin(a) * 0.05, 0.1, h, 0xffffff, { ry: a, rz: (R4() - 0.5) * 0.25, uvr: [0.5, 0, 1, 1] }); } }
    // kitchen-side: a bin, shoes by the hallway door (Dolev's flip-flops are on the rug: he is barefoot), a backpack
    B.box('fabric', 3.25, 0, 1.25, 0.28, 0.42, 0.18, 0x22262c, { r: 0.06, bulge: 0.03, ry: 0.3 });
    for (const [x, z, r] of [[3.3, 0.35, 0.2], [3.36, 0.55, -0.1], [3.25, 0.75, 0.4]]) { B.box('gloss', x, 0, z, 0.11, 0.09, 0.28, 0xf0f0ee, { r: 0.04, ry: r }); B.box('matte', x, 0, z, 0.115, 0.025, 0.29, 0x2a2a2a, { r: 0.01, ry: r }); }
    for (const [x, z, r] of [[1.55, 0.05, 0.5], [1.75, -0.05, 0.15]]) { B.box('matte', x, 0.012, z, 0.1, 0.018, 0.27, 0x2a5ab8, { r: 0.008, ry: r }); B.box('matte', x, 0.03, z - Math.cos(r) * 0.05, 0.09, 0.008, 0.012, 0x2a5ab8, { ry: r }); }
    this.furniture = B.build(this.root);
    // throw pillows: separate (they get thrown)
    this.pillows = [];
    const pil = (x, y, z, col, rx, ry, rz) => { const g = this.boxG(0.46, 0.44, 0.15, 2.2, 0.07, 0.05), cc = new T.Color(col).convertSRGBToLinear(), n = g.attributes.position.count, ca = new Float32Array(n * 3); for (let i = 0; i < n; i++) { ca[i * 3] = cc.r; ca[i * 3 + 1] = cc.g; ca[i * 3 + 2] = cc.b; } g.setAttribute('color', new T.BufferAttribute(ca, 3));
      const m = new T.Mesh(g, this.M.fabric); m.position.set(x, y, z); m.rotation.set(rx, ry, rz, 'YXZ'); m.userData.nw = true; this.root.add(m); this.pillows.push({ mesh: m, fly: null, home: [x, y, z] }); return m; };
    pil(-1.33, 0.67, 1.36, 0xc99a34, 0.42, 0.25, -0.12);
    pil(1.3, 0.67, 1.38, 0xb4563a, 0.4, -0.2, 0.1);
    pil(2.12, 0.66, 1.36, 0xe6ddc8, 0.45, -0.5, 0.05);
    pil(-0.55, 0.62, 1.4, 0x2c3e4c, 0.5, 0.1, 0.06);
    // the lava lamp: a dynamic group (blobs rise and fall)
    { const g = new T.Group(), lx = -2.02, lz = 1.14, ly = 0.56; g.position.set(lx, ly, lz); this.root.add(g);
      const base = new T.Mesh(new T.LatheGeometry([[0, 0], [0.075, 0], [0.07, 0.02], [0.045, 0.12], [0.042, 0.125]].map(p => new T.Vector2(p[0], p[1])), 20), this.own(new T.MeshStandardMaterial({ color: new T.Color(0x8a8f96).convertSRGBToLinear(), roughness: 0.25, metalness: 1, envMapIntensity: 1.2 })));
      const glass = new T.Mesh(new T.LatheGeometry([[0.042, 0.125], [0.058, 0.2], [0.05, 0.3], [0.028, 0.37], [0.026, 0.375]].map(p => new T.Vector2(p[0], p[1])), 20), this.own(new T.MeshStandardMaterial({ color: new T.Color(0xff9a50).convertSRGBToLinear(), emissive: new T.Color(0xff5a1a).convertSRGBToLinear(), emissiveIntensity: 0.5, roughness: 0.05, transparent: true, opacity: 0.55, envMapIntensity: 1.2, depthWrite: false })));
      const cap = new T.Mesh(new T.LatheGeometry([[0.026, 0.375], [0.03, 0.375], [0.018, 0.42], [0, 0.42]].map(p => new T.Vector2(p[0], p[1])), 16), base.material);
      g.add(base, glass, cap); base.userData.nw = glass.userData.nw = cap.userData.nw = true; glass.renderOrder = 2;
      const bm = this.own(new T.MeshBasicMaterial({ color: new T.Color(2.6, 0.75, 0.18) })), bg = this.own(new T.SphereGeometry(1, 12, 9)); this.lava = { g, blobs: [] };
      for (let k = 0; k < 5; k++) { const b = new T.Mesh(bg, bm); b.userData.ph = k * 1.37; b.userData.sp = 0.07 + k * 0.017; g.add(b); this.lava.blobs.push(b); } }
    // the sheer curtain at the balcony door: a live cloth (it breathes with the breeze through the open door)
    { const W = 1.25, Hc = 2.38, nx = 22, ny = 16, g = new T.PlaneGeometry(W, Hc, nx, ny), m = new T.Mesh(g, this.M.sheer); const cc = new T.Color(0xf4efe6).convertSRGBToLinear(), n = g.attributes.position.count, ca = new Float32Array(n * 3); for (let i = 0; i < n; i++) { ca[i * 3] = cc.r; ca[i * 3 + 1] = cc.g; ca[i * 3 + 2] = cc.b; } g.setAttribute('color', new T.BufferAttribute(ca, 3));
      m.position.set(R.x0 + 0.08, Hc / 2 + 0.03, this.C.DOOR.z1 + 0.05); m.rotation.y = Math.PI / 2; m.userData.nw = true; m.frustumCulled = false; this.root.add(m);
      this.curtain = { mesh: m, base: Float32Array.from(g.attributes.position.array), W, H: Hc }; }
  },
  /* ---------------------------------------------------------------- the open kitchen behind the couch */
  buildKitchen(T) {
    const B = this.builder(), R = this.C.ROOM, GRN = 0x46564d, BR = 0xc8a060, z1 = R.z1;
    B.bb('satin', 0.92, 0.1, z1 - 0.6, 2.9, 0.88, z1, GRN); B.bb('matte', 0.95, 0, z1 - 0.55, 2.9, 0.1, z1, 0x161616);
    for (let k = 0; k < 4; k++) { const x0 = 0.94 + k * 0.49; B.bb('satin', x0, 0.12, z1 - 0.605, x0 + 0.475, 0.86, z1 - 0.59, GRN); B.box('chrome', x0 + 0.24, 0.78, z1 - 0.62, 0.16, 0.012, 0.014, BR); }
    B.bb('marble', 0.9, 0.88, z1 - 0.62, 2.92, 0.92, z1, 0xffffff, { uv: 0.6 });
    B.bb('marble', 0.9, 0.92, z1 - 0.02, 2.92, 1.48, z1, 0xf4f4f4, { uv: 0.6 });
    B.bb('satin', 0.92, 1.5, z1 - 0.36, 2.9, 2.22, z1, 0xeeebe4); for (let k = 0; k < 4; k++) { const x0 = 0.94 + k * 0.49; B.bb('satin', x0, 1.51, z1 - 0.365, x0 + 0.475, 2.21, z1 - 0.355, 0xf2efe8); B.box('chrome', x0 + 0.24, 1.53, z1 - 0.37, 0.16, 0.012, 0.014, BR); }
    B.bb('emis', 0.95, 1.49, z1 - 0.33, 2.88, 1.495, z1 - 0.3, 0xffd6a0);
    // sink + tap, kettle, toaster, a fruit bowl, a cutting board, olive oil, a dish rack with plates, herbs
    B.bb('metal', 1.6, 0.86, z1 - 0.52, 2.1, 0.921, z1 - 0.12, 0x9aa0a6); B.bb('matte', 1.63, 0.87, z1 - 0.49, 2.07, 0.922, z1 - 0.15, 0x2a2c2e);
    B.tube('chrome', [[1.85, 0.92, z1 - 0.07], [1.85, 1.2, z1 - 0.08], [1.85, 1.24, z1 - 0.2], [1.85, 1.12, z1 - 0.3]], 0.012, 0xd8d8d8, { n: 16 });
    B.lathe('gloss', [[0, 0], [0.085, 0], [0.09, 0.08], [0.07, 0.2], [0.03, 0.22], [0, 0.22]], 1.25, 0.92, z1 - 0.3, 0xf2f2f0, { seg: 18 }); B.box('matte', 1.36, 1.06, z1 - 0.3, 0.02, 0.1, 0.04, 0x1c1c1c);
    B.box('metal', 2.45, 0.92, z1 - 0.28, 0.27, 0.19, 0.16, 0xb8bcc0, { r: 0.03 });
    B.lathe('walnut', [[0, 0], [0.1, 0], [0.15, 0.06], [0.155, 0.075], [0, 0.03]], 2.75, 0.92, z1 - 0.42, 0x8a5a3a, { seg: 20 });
    const R5 = HX.rng(21); for (let k = 0; k < 6; k++) B.sph('gloss', 2.75 + (R5() - 0.5) * 0.14, 1.0 + (k > 3 ? 0.05 : 0), z1 - 0.42 + (R5() - 0.5) * 0.14, 0.04, k < 4 ? 0xf08a1a : 0xd6c83a, { seg: 10, seg2: 7 });
    B.box('walnut', 1.0, 0.92, z1 - 0.12, 0.38, 0.3, 0.02, 0xffffff, { rx: -0.12 });
    B.lathe('bottle', [[0, 0], [0.03, 0], [0.032, 0.18], [0.012, 0.24], [0.012, 0.28], [0, 0.28]], 1.12, 0.92, z1 - 0.15, 0x8aa040, { seg: 12 });
    for (let k = 0; k < 5; k++) B.cyl('gloss', 2.2 + k * 0.035, 0.94, z1 - 0.48, 0.1, 0.1, 0.012, 0xf2f2f0, { rz: Math.PI / 2 - 0.15, center: false, seg: 18 });
    B.box('metal', 2.28, 0.92, z1 - 0.48, 0.24, 0.05, 0.25, 0xc8ccd0);
    for (let k = 0; k < 3; k++) { B.cyl('matte', 1.45 + k * 0.13, 0.92, z1 - 0.1, 0.045, 0.04, 0.1, 0xb8653e, { seg: 10 }); B.sph('leaf', 1.45 + k * 0.13, 1.06, z1 - 0.1, 0.07, 0x4a8a3a, { seg: 6, seg2: 5, uvr: [0.1, 0.2, 0.4, 0.8] }); }
    // the fridge (stainless, magnets + photos), next to the cabinets
    B.bb('metal', 2.94, 0, z1 - 0.68, R.x1 - 0.02, 1.88, z1, 0xc8ccd0, { r: 0.015 }); B.bb('matte', 2.95, 1.18, z1 - 0.685, R.x1 - 0.03, 1.19, z1 - 0.67, 0x3a3c40);
    B.box('chrome', 3.06, 0.6, z1 - 0.71, 0.02, 0.5, 0.025, 0xe0e0e0); B.box('chrome', 3.06, 1.3, z1 - 0.71, 0.02, 0.36, 0.025, 0xe0e0e0);
    const A = this.AT; for (let k = 0; k < 6; k++) { const u0 = A.photos[0] + (k % 4) * (A.photos[2] - A.photos[0]) / 4, v0 = A.photos[1] + Math.floor(k / 4) * (A.photos[3] - A.photos[1]) / 4; B.plane('atlas', 3.18 + (k % 3) * 0.12, 1.42 + Math.floor(k / 3) * 0.15 + (k % 2) * 0.02, z1 - 0.682, 0.1, 0.1, 0xffffff, { ry: Math.PI, rz: (R5() - 0.5) * 0.2, uvr: [u0, v0, u0 + (A.photos[2] - A.photos[0]) / 4, v0 + (A.photos[3] - A.photos[1]) / 4] }); }
    // the island (bar side faces the couch) + two stools + two pendants (one on)
    B.bb('satin', 1.15, 0.0, 2.02, 2.85, 0.9, 2.46, GRN); B.bb('marble', 1.1, 0.9, 1.94, 2.9, 0.94, 2.5, 0xffffff, { uv: 0.6 });
    for (const sx of [1.55, 2.4]) { B.cyl('walnut', sx, 0.64, 1.78, 0.18, 0.17, 0.045, 0x9a6a44, { seg: 22 }); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.78; B.cyl('metal', sx + Math.cos(a) * 0.12, 0, 1.78 + Math.sin(a) * 0.12, 0.01, 0.012, 0.64, 0x1b1b1d, { seg: 6, rx: Math.sin(a) * 0.08, rz: -Math.cos(a) * 0.08 }); } B.cyl('metal', sx, 0.24, 1.78, 0.13, 0.13, 0.012, 0x1b1b1d, { seg: 20, open: true }); }
    for (const px of [1.6, 2.4]) B.cyl('matte', px, 1.82, 2.22, 0.003, 0.003, R.h - 1.82, 0x111111, { seg: 4 });
    // things on the island: a laptop (closed), mail, keys
    B.box('metal', 1.45, 0.94, 2.2, 0.32, 0.016, 0.22, 0x9aa0a6, { r: 0.006, ry: 0.15 }); B.box('atlas', 2.2, 0.94, 2.25, 0.22, 0.004, 0.16, 0xffffff, { ry: -0.3, uvr: A.white });
    this.kitchen = B.build(this.root);
    // pendant globes (dynamic emissive: the right one is on)
    this.pendants = [];
    for (const [px, on] of [[1.6, false], [2.4, true]]) { const m = new T.Mesh(this.own(new T.SphereGeometry(0.12, 20, 14)), this.own(new T.MeshStandardMaterial({ color: new T.Color(0xf4ede0).convertSRGBToLinear(), roughness: 0.3, emissive: new T.Color(on ? 0xffc98a : 0x000000).convertSRGBToLinear(), emissiveIntensity: on ? 2.2 : 0, transparent: true, opacity: 0.92 })));
      m.position.set(px, 1.72, 2.22); m.userData.nw = true; this.root.add(m); this.pendants.push(m); }
  },
  /* ---------------------------------------------------------------- the coffee table spread + the hookah */
  buildProps(T) {
    const B = this.builder(), TB = this.TB, top = TB.h, A = this.AT, R = HX.rng(41);
    // the open pizza box (three slices gone), the lid leaning back
    { const px = TB.x + 0.24, pz = TB.z - 0.02, ry = 0.12; B.box('matte', px, top, pz, 0.36, 0.035, 0.36, 0xc9a66b, { ry }); B.plane('atlas', px, top + 0.037, pz, 0.34, 0.34, 0xffffff, { rx: -Math.PI / 2, rz: ry, uvr: A.pizza });
      B.box('matte', px - Math.sin(ry) * 0.18, top + 0.035, pz - Math.cos(ry) * 0.18 - 0.01, 0.36, 0.005, 0.36, 0xc9a66b, { ry, rx: -1.25 });
      B.plane('atlas', px - Math.sin(ry) * 0.2, top + 0.2, pz - Math.cos(ry) * 0.2 - 0.08, 0.34, 0.34, 0xffffff, { ry: ry + Math.PI, rx: -1.25 + Math.PI / 2 - Math.PI, uvr: A.pizzaLid }); }
    // cans + beer bottles (one knocked over, empty) + a bottle cap
    const can = (x, z, r, tag) => { B.cyl('metal', x, top, z, 0.033, 0.033, 0.122, 0xb8bcc0, { seg: 18, ry: r }); B.cyl('atlas', x, top + 0.012, z, 0.0335, 0.0335, 0.1, 0xffffff, { seg: 18, open: true, ry: r, uvr: A[tag] }); };
    can(TB.x - 0.42, TB.z + 0.18, 0.3, 'can'); can(TB.x - 0.08, TB.z + 0.22, 2.0, 'can2'); can(TB.x + 0.52, TB.z - 0.22, 1.0, 'can');
    const bottle = (x, y, z, o) => { B.lathe('bottle', [[0, 0], [0.031, 0], [0.032, 0.14], [0.026, 0.17], [0.012, 0.205], [0.012, 0.235], [0, 0.235]], x, y, z, 0x5a3008, Object.assign({ seg: 14 }, o)); B.cyl('atlas', x, y + 0.04, z, 0.0322, 0.0322, 0.07, 0xffffff, Object.assign({ seg: 14, open: true, uvr: A.beer }, o)); };
    bottle(TB.x - 0.3, top, TB.z - 0.2); bottle(TB.x - 0.52, top, TB.z - 0.08); bottle(TB.x - 0.15, top + 0.032, TB.z - 0.12, { rz: Math.PI / 2, ry: 0.6 });
    // a bowl of sunflower seeds + the shells everywhere; a bowl of chips
    B.lathe('gloss', [[0, 0], [0.05, 0], [0.09, 0.05], [0.095, 0.055], [0.085, 0.05], [0.045, 0.006], [0, 0.006]], TB.x - 0.25, top, TB.z + 0.05, 0xf0ece4, { seg: 22 });
    for (let k = 0; k < 40; k++) { const a = R() * 6.28, r = R() * 0.07; B.box('matte', TB.x - 0.25 + Math.cos(a) * r, top + 0.03 + R() * 0.02, TB.z + 0.05 + Math.sin(a) * r, 0.006, 0.004, 0.012, R() < 0.5 ? 0x2a2420 : 0x403830, { ry: R() * 3, rx: R() }); }
    for (let k = 0; k < 70; k++) { const x = TB.x - 0.45 + R() * 0.5, z = TB.z - 0.05 + R() * 0.3; B.box('matte', x, top + 0.001, z, 0.006, 0.0025, 0.012, R() < 0.6 ? 0x3a3430 : 0x8a8070, { ry: R() * 3, rz: R() * 0.5 }); }
    for (let k = 0; k < 14; k++) B.box('matte', -0.8 + R() * 1.0, 0.013, -0.75 + R() * 0.6, 0.006, 0.0025, 0.012, 0x3a3430, { ry: R() * 3 });
    B.lathe('gloss', [[0, 0], [0.06, 0], [0.11, 0.06], [0.115, 0.066], [0.105, 0.06], [0.055, 0.006], [0, 0.006]], TB.x + 0.0, top, TB.z - 0.18, 0x2e3e4a, { seg: 22 });
    for (let k = 0; k < 26; k++) { const a = R() * 6.28, r = R() * 0.08; B.box('matte', TB.x + Math.cos(a) * r, top + 0.035 + R() * 0.03, TB.z - 0.18 + Math.sin(a) * r, 0.04, 0.003, 0.03, 0xe8b040, { ry: R() * 3, rx: (R() - 0.5) * 1.2, rz: (R() - 0.5) * 1.2, r: 0.0012 }); }
    B.box('atlas', TB.x + 0.36, top, TB.z + 0.22, 0.16, 0.03, 0.24, 0xffffff, { ry: -0.5, rx: 0.1, uvr: A.chips, r: 0.01 });
    // the AC remote, a phone face down, a lighter, a coaster
    B.box('gloss', TB.x + 0.05, top, TB.z + 0.25, 0.05, 0.016, 0.16, 0xf0f0ee, { r: 0.008, ry: 0.4 });
    B.box('gloss', TB.x - 0.5, top, TB.z + 0.24, 0.075, 0.009, 0.155, 0x1a1c20, { r: 0.008, ry: -0.3 }); B.box('metal', TB.x - 0.5, top + 0.009, TB.z + 0.24, 0.04, 0.003, 0.04, 0x6a6e74, { ry: -0.3 });
    B.box('gloss', TB.x + 0.12, top, TB.z + 0.05, 0.025, 0.07, 0.012, 0xe0301e, { rz: Math.PI / 2, ry: 0.8 });
    // the hookah (mission 2's, now living here): a glass base, the steel stem, the bowl + foil, a tray; the hose is live
    { const hx = -1.18, hz = -0.86; this.HK = { x: hx, z: hz };
      B.lathe('bottle', [[0, 0], [0.09, 0], [0.12, 0.08], [0.11, 0.16], [0.05, 0.25], [0.03, 0.27], [0, 0.27]], hx, 0, hz, 0x2f6a5a, { seg: 20 });
      B.cyl('chrome', hx, 0.27, hz, 0.012, 0.016, 0.42, 0xc8c8c8, { seg: 10 }); B.lathe('chrome', [[0, 0], [0.1, 0], [0.11, 0.012], [0.0, 0.012]], hx, 0.5, hz, 0xc8c8c8, { seg: 20 });
      B.lathe('matte', [[0.015, 0], [0.04, 0.0], [0.05, 0.07], [0.045, 0.075], [0, 0.075]], hx, 0.52, hz, 0x8a3a2a, { seg: 16 }); B.cyl('chrome', hx, 0.595, hz, 0.05, 0.05, 0.004, 0xeeeeee, { seg: 16 });
      B.box('matte', hx + 0.01, 0.6, hz, 0.03, 0.018, 0.026, 0x2a2a2a, { r: 0.006 }); B.box('matte', hx - 0.015, 0.6, hz + 0.012, 0.028, 0.016, 0.024, 0x2a2a2a, { r: 0.006 });
      B.cyl('chrome', hx + 0.03, 0.4, hz, 0.008, 0.008, 0.08, 0xc8c8c8, { rz: -1.1, seg: 8 }); this.HK.port = [hx + 0.1, 0.43, hz]; }
    this.props = B.build(this.root);
    // the hookah hose: a live tube from the port to Nehorai's hand
    { const n = 22, rs = 6, g = new T.BufferGeometry(), pos = new Float32Array((n + 1) * rs * 3), idx = [];
      for (let i = 0; i < n; i++) for (let j = 0; j < rs; j++) { const a = i * rs + j, b = i * rs + (j + 1) % rs, c = (i + 1) * rs + j, d = (i + 1) * rs + (j + 1) % rs; idx.push(a, c, b, b, c, d); }
      g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setIndex(idx);
      const m = new T.Mesh(g, this.own(new T.MeshStandardMaterial({ color: new T.Color(0x2c2440).convertSRGBToLinear(), roughness: 0.5, metalness: 0.1, envMapIntensity: 0.5 }))); m.frustumCulled = false; m.userData.nw = true; this.root.add(m);
      this.hose = { mesh: m, n, rs, P: [], last: 0 }; for (let i = 0; i <= n; i++) this.hose.P.push(new T.Vector3()); }
  },

  /* ======================================================================= light: the low sun through the blinds + the balcony
     door (one shadow-casting light), cool sky fill from the windows, the floor's warm bounce, the TV's flicker, practicals */
  buildLights(T) {
    const sc = this.scene, L = this._lights, col = h => new T.Color(h).convertSRGBToLinear(), q = this.q;
    const sun = this.sun = new T.DirectionalLight(col('#ffb57e'), 3.6); sun.target.position.set(-0.4, 0.7, 0.4); sun.position.copy(sun.target.position).addScaledVector(this.sunDir, 14); sc.add(sun, sun.target); L.push(sun);
    const s = sun.shadow.camera; s.left = -5.2; s.right = 5.2; s.top = 4.2; s.bottom = -4.2; s.near = 2; s.far = 30; s.updateProjectionMatrix();
    this.hemi = new T.HemisphereLight(col('#a7b2d4'), col('#7a5a44'), 0.14); sc.add(this.hemi);
    const sky = this.skyL = new T.SpotLight(col('#aebde6'), 0.55, 11, 1.15, 0.95, 1.4); sky.position.set(-5.4, 2.1, -0.3); sky.target.position.set(0.5, 0.5, 0.2); sc.add(sky, sky.target);
    const bounce = this.bounce = new T.PointLight(col('#ffb48a'), 0.45, 6.5, 2); bounce.position.set(-1.4, 0.3, 0.9); sc.add(bounce);
    this.tvLight = new T.PointLight(col('#8aa0ff'), 0, 6.5, 2); this.tvLight.position.set(0, 1.25, -2.45); sc.add(this.tvLight);
    this.tvCol = new T.Color(0.4, 0.45, 0.6); this.tvLum = 0.3;
    // practicals: the tripod lamp (a warm drum shade), the lava lamp, the kitchen pendant + under-cabinet strip
    const lp = this.LAMP; this.lampL = new T.PointLight(col('#ffc489'), 0.55, 4.2, 2); this.lampL.position.set(lp.x, lp.y - 0.04, lp.z); sc.add(this.lampL);
    { const m = new T.Mesh(new T.CylinderGeometry(0.2, 0.22, 0.3, 28, 1, true), this.own(new T.MeshStandardMaterial({ color: col('#efe4cf'), emissive: col('#ffb870'), emissiveIntensity: 0.9, roughness: 0.9, side: T.DoubleSide, envMapIntensity: 0.1 }))); m.position.set(lp.x, lp.y, lp.z); m.userData.nw = true; m.userData.rlNoCast = true; this.root.add(m); }
    this.lavaL = new T.PointLight(col('#ff6a30'), 0.35, 1.8, 2); this.lavaL.position.set(-2.02, 0.82, 1.14); sc.add(this.lavaL);
    if (q !== 'low') { this.pendL = new T.PointLight(col('#ffcf9a'), 0.5, 3.8, 2); this.pendL.position.set(2.4, 1.6, 2.22); sc.add(this.pendL);
      const uc = new T.PointLight(col('#ffd6a0'), 0.22, 2.2, 2); uc.position.set(1.9, 1.42, 3.12); sc.add(uc); }
  },
  sunShadow() {
    const H = this.H, T = this.T, sm = H.renderer.shadowMap;
    if (window.HReal && HReal.shadowLight && this._hr) { this._shadow = HReal.shadowLight(this.sun, { cam: 5.2, near: 2, far: 30, bias: -0.0004, normalBias: 0.012, radius: this.q === 'high' ? 2.5 : 3, root: this.scene }); if (this._shadow) { const c = this.sun.shadow.camera; c.top = 4.2; c.bottom = -4.2; c.updateProjectionMatrix(); } }
    else if (this.q !== 'low') {
      sm.enabled = true; sm.type = T.PCFSoftShadowMap; sm.autoUpdate = true; this.sun.castShadow = true; const sz = this.q === 'high' ? 2048 : 1024; this.sun.shadow.mapSize.set(sz, sz); this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.012; this.sun.shadow.radius = 2.5;
      this.scene.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && o.material && !o.material.transparent && !o.userData.rlNoCast) { o.castShadow = true; o.receiveShadow = true; } else if (o.isMesh) o.receiveShadow = true; });
    }
    // the ceiling slab is thin and wide, which the shared caster rules treat as 'ground' (receive only): here it has to stop the low sun
    { const ce = this.scene.getObjectByName('nw-ceil'); if (ce && this.sun.castShadow) ce.castShadow = true; }
    // + a shadow-only slab straddling its underside (invisible in the main pass, front faces in the map): at this grazing angle the slab's
    // underside alone leaves a bright seam along the far wall's top; a face 6 cm up gives the depth test real margin
    if (this.sun.castShadow) { const R = this.C.ROOM, T2 = this.T, g = new T2.BoxGeometry(R.x1 - R.x0 + 0.6, 0.12, R.z1 - R.z0 + 0.6), m = this.own(new T2.MeshBasicMaterial({ colorWrite: false, depthWrite: false, shadowSide: T2.FrontSide }));
      const cc = this.ceilCaster = new T2.Mesh(g, m); cc.position.set((R.x0 + R.x1) / 2, R.h, (R.z0 + R.z1) / 2); cc.castShadow = true; cc.receiveShadow = false; cc.userData.nw = true; cc.userData.rlSkip = true; cc.frustumCulled = false; this.scene.add(cc); }
    for (const m of this.members) if (m.rig.mesh) { m.rig.mesh.castShadow = this.q !== 'low'; m.rig.mesh.receiveShadow = true; }
    // no shadow map (low): an unshadowed sun would light the walls straight through, so it becomes a soft warm fill instead
    this.sunK = this.sun.castShadow ? 1 : 0.32; if (!this.sun.castShadow) { this.hemi.intensity = 0.3; this.bounce.intensity = 0.7; }
    // glass panes, the curtain, the view plate: never shadow casters
    this.scene.traverse(o => { if (o.isMesh && o.material && (o.material.transparent || o === this.view)) o.castShadow = false; });
  },

  /* ---------------------------------------------------------------- the haze: volumetric sun shafts (ray-marched against the sun's shadow map,
     so the blind slats, the window frame and the people cut real lines in the light) + dust motes that only glint in the beam */
  buildShafts(T) {
    if (this.q === 'low') { this.shafts = null; this.buildDust(T); return; }
    const H = this.H, hi = this.q === 'high', div = hi ? 2 : 3;
    const rt = (f) => { const r = new T.WebGLRenderTarget(4, 4, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, type: f ? (H.hdrType || T.UnsignedByteType) : T.UnsignedByteType, depthBuffer: true, stencilBuffer: false }); r.texture.generateMipmaps = false; return this.own(r); };
    const sh = this.shafts = { div, depthRT: rt(false), rt: rt(true), steps: hi ? 28 : 16, w: 0, h: 0, k: 1 };
    sh.depthMat = this.own(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, skinning: true }));
    // a small tiling noise for the haze clumps
    { const n = this.noise2(64, 64, 3, 17), d = new Uint8Array(64 * 64 * 4); for (let i = 0; i < 64 * 64; i++) { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = n[i] * 255; d[i * 4 + 3] = 255; } const tx = this.own(new T.DataTexture(d, 64, 64, T.RGBAFormat)); tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.magFilter = tx.minFilter = T.LinearFilter; tx.needsUpdate = true; sh.noise = tx; }
    const C = this.C, W = C.WIN, D = C.DOOR, R = C.ROOM;
    sh.mat = this.own(new T.ShaderMaterial({
      uniforms: { tDepth: { value: sh.depthRT.texture }, tShadow: { value: null }, tNoise: { value: sh.noise }, uShadowM: { value: new T.Matrix4() }, uHasShadow: { value: 0 },
        uSun: { value: this.sunDir.clone() }, uCol: { value: new T.Color(1, 0.62, 0.34) }, uDens: { value: 0.024 }, uTime: { value: 0 }, uNear: { value: 0.05 }, uFar: { value: 60 }, uRes: { value: new T.Vector2(1, 1) },
        uInvP: { value: new T.Matrix4() }, uCamW: { value: new T.Matrix4() }, uSteps: { value: sh.steps },
        uWin: { value: new T.Vector4(W.z0, W.z1, W.y0, W.y1) }, uDoor: { value: new T.Vector4(D.z0, D.z1, 0.0, D.y1) }, uWallX: { value: R.x0 }, uRoom: { value: new T.Vector4(R.x0, R.x1, R.z0, R.z1) } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy * 2.0, 0.0, 1.0); }',
      fragmentShader: `#include <packing>
        uniform sampler2D tDepth, tShadow, tNoise; uniform mat4 uShadowM, uInvP, uCamW; uniform float uHasShadow, uDens, uTime, uNear, uFar, uSteps, uWallX;
        uniform vec3 uSun, uCol; uniform vec2 uRes; uniform vec4 uWin, uDoor, uRoom; varying vec2 vUv;
        float inOpen(vec3 p) { // is p lit by the sky through an opening? (analytic, before the shadow map refines it)
          if (p.y < 0.0 || p.y > 2.7 || p.x < uWallX || p.x > uRoom.y || p.z < uRoom.z || p.z > uRoom.w) return 0.0;
          float s = (uWallX - p.x) / uSun.x; vec3 q = p + uSun * s;
          float w = step(uWin.x, q.z) * step(q.z, uWin.y) * step(uWin.z, q.y) * step(q.y, uWin.w);
          float d = step(uDoor.x, q.z) * step(q.z, uDoor.y) * step(q.y, uDoor.w);
          return max(w, d * 0.5);
        }
        float lit(vec3 p) {
          float a = inOpen(p); if (a <= 0.0 || uHasShadow < 0.5) return a;
          vec4 sc = uShadowM * vec4(p, 1.0); sc.xyz /= sc.w;
          if (sc.x < 0.0 || sc.x > 1.0 || sc.y < 0.0 || sc.y > 1.0) return a;
          return a * step(sc.z - 0.002, unpackRGBAToDepth(texture2D(tShadow, sc.xy)));
        }
        void main() {
          float d = unpackRGBAToDepth(texture2D(tDepth, vUv));
          vec4 ndc = vec4(vUv * 2.0 - 1.0, 1.0, 1.0); vec4 vf = uInvP * ndc; vec3 dirV = normalize(vf.xyz / vf.w);
          float vz = d >= 0.9999 ? -uFar : perspectiveDepthToViewZ(d, uNear, uFar);
          float tMax = min(12.0, vz / dirV.z);
          vec3 ro = (uCamW * vec4(0.0, 0.0, 0.0, 1.0)).xyz, rd = normalize((uCamW * vec4(dirV, 0.0)).xyz);
          float jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))) + uTime * 7.31);
          float dt = tMax / uSteps, acc = 0.0;
          for (int i = 0; i < 40; i++) { if (float(i) >= uSteps) break;
            vec3 p = ro + rd * (dt * (float(i) + jit));
            float l = lit(p);
            if (l > 0.0) { float n = texture2D(tNoise, p.xz * 0.35 + p.y * vec2(0.21, -0.17) + uTime * vec2(0.011, 0.006)).r; acc += l * (0.45 + 1.1 * n * n) * dt; }
          }
          float mu = dot(rd, uSun), phase = 0.35 + 1.4 * pow(max(mu, 0.0), 6.0) + 0.25 * mu * mu; // forward scattering: brighter looking toward the sun
          gl_FragColor = vec4(uCol * acc * uDens * phase, 1.0);
        }`,
      depthTest: false, depthWrite: false }));
    sh.quad = new T.Mesh(new T.PlaneGeometry(1, 1), sh.mat); sh.quad.frustumCulled = false; sh.scene = new T.Scene(); sh.scene.add(sh.quad); sh.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    // composite in the room scene: a box around the camera (BackSide) that adds the half-res shafts, keeping the alpha (HReal's depth)
    sh.comp = new T.Mesh(new T.BoxGeometry(30, 30, 30), this.own(new T.ShaderMaterial({ uniforms: { tIn: { value: sh.rt.texture }, uRes: { value: new T.Vector2(1, 1) }, uK: { value: 1 } },
      vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform sampler2D tIn; uniform vec2 uRes; uniform float uK; void main(){ gl_FragColor = vec4(texture2D(tIn, gl_FragCoord.xy / uRes).rgb * uK, 1.0); }',
      side: T.BackSide, depthTest: false, depthWrite: false, transparent: true, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor })));
    sh.comp.renderOrder = 990; sh.comp.frustumCulled = false; sh.comp.userData.nw = true; sh.comp.userData.rlSkip = true; this.scene.add(sh.comp);
    this.buildDust(T);
  },
  buildDust(T) {
    const n = this.q === 'high' ? 900 : this.q === 'med' ? 500 : 220, R = HX.rng(23), pos = new Float32Array(n * 3), ph = new Float32Array(n);
    for (let i = 0; i < n; i++) { pos[i * 3] = -3.5 + R() * 4.6; pos[i * 3 + 1] = 0.15 + R() * 2.3; pos[i * 3 + 2] = -2.7 + R() * 5.0; ph[i] = R() * 100; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('ph', new T.BufferAttribute(ph, 1));
    const C = this.C, W = C.WIN, D = C.DOOR, sh = this.shafts;
    const m = this.own(new T.ShaderMaterial({ uniforms: { uTime: { value: 0 }, uSun: { value: this.sunDir.clone() }, uWin: { value: new T.Vector4(W.z0, W.z1, W.y0, W.y1) }, uDoor: { value: new T.Vector4(D.z0, D.z1, 0, D.y1) }, uWallX: { value: C.ROOM.x0 },
        tShadow: { value: null }, uShadowM: { value: new T.Matrix4() }, uHasShadow: { value: 0 }, uCol: { value: new T.Color(1.1, 0.8, 0.52) }, uPx: { value: 1 } },
      vertexShader: `#include <packing>
        attribute float ph; uniform float uTime, uWallX, uHasShadow, uPx; uniform vec3 uSun; uniform vec4 uWin, uDoor; uniform sampler2D tShadow; uniform mat4 uShadowM; varying float vL;
        void main(){
          vec3 p = position + vec3(sin(uTime * 0.13 + ph) * 0.18, sin(uTime * 0.09 + ph * 1.7) * 0.12 + mod(uTime * 0.012 + ph, 0.3) - 0.15, cos(uTime * 0.11 + ph * 0.7) * 0.18);
          float s = (uWallX - p.x) / uSun.x; vec3 q = p + uSun * s;
          float l = max(step(uWin.x, q.z) * step(q.z, uWin.y) * step(uWin.z, q.y) * step(q.y, uWin.w), step(uDoor.x, q.z) * step(q.z, uDoor.y) * step(q.y, uDoor.w));
          if (l > 0.0 && uHasShadow > 0.5) { vec4 sc = uShadowM * vec4(p, 1.0); sc.xyz /= sc.w; if (sc.x > 0.0 && sc.x < 1.0 && sc.y > 0.0 && sc.y < 1.0) l *= step(sc.z - 0.002, unpackRGBAToDepth(texture2D(tShadow, sc.xy))); }
          float tw = 0.55 + 0.45 * sin(uTime * 2.3 + ph * 9.0);
          vL = l * tw;
          vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
          gl_PointSize = min(6.0, uPx * (0.9 + fract(ph * 3.7) * 1.4) / max(0.5, -mv.z));
        }`,
      fragmentShader: 'uniform vec3 uCol; varying float vL; void main(){ vec2 c = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.05, length(c)); if (vL * a < 0.01) discard; gl_FragColor = vec4(uCol * vL * a * 0.85, 1.0); }',
      transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor }));
    const pts = new T.Points(g, m); pts.frustumCulled = false; pts.userData.nw = true; pts.userData.rlSkip = true; pts.renderOrder = 980; this.scene.add(pts); this.dust = pts;
  },
  // the half-res passes (called from camera(), after the shot is set): scene depth -> march the shafts
  shaftPass() {
    const sh = this.shafts, H = this.H, r = H.renderer, cam = H.camera; if (!sh) return;
    const w = Math.max(4, Math.round(H.W / sh.div)), h = Math.max(4, Math.round(H.H / sh.div));
    if (w !== sh.w || h !== sh.h) { sh.w = w; sh.h = h; sh.depthRT.setSize(w, h); sh.rt.setSize(w, h); }
    const sun = this.sun, smap = sun.castShadow && sun.shadow.map ? sun.shadow.map.texture : null, u = sh.mat.uniforms;
    u.tShadow.value = smap; u.uHasShadow.value = smap ? 1 : 0; u.uShadowM.value.copy(sun.shadow.matrix);
    u.uNear.value = cam.near; u.uFar.value = cam.far; u.uInvP.value.copy(cam.projectionMatrixInverse); u.uCamW.value.copy(cam.matrixWorld); u.uTime.value = this.S.time;
    const du = this.dust.material.uniforms; du.tShadow.value = smap; du.uHasShadow.value = smap ? 1 : 0; du.uShadowM.value.copy(sun.shadow.matrix);
    // depth: the opaque room (no glass, no haze, no view plate)
    const sc = this.scene, prevO = sc.overrideMaterial, prevRT = r.getRenderTarget(), au = r.shadowMap.autoUpdate, bg = sc.background;
    const hide = [sh.comp, this.dust, this.ceilCaster, this.view, this.curtain && this.curtain.mesh, this.static && this.static.glass, this.lava && this.lava.g];
    const vis = hide.map(o => o ? o.visible : false); hide.forEach(o => { if (o) o.visible = false; });
    sc.overrideMaterial = sh.depthMat; r.shadowMap.autoUpdate = false; sc.background = null;
    r.setRenderTarget(sh.depthRT); r.setClearColor(0xffffff, 1); r.clear(); r.render(sc, cam);
    sc.overrideMaterial = prevO; hide.forEach((o, i) => { if (o) o.visible = vis[i]; }); sc.background = bg;
    r.setRenderTarget(sh.rt); r.setClearColor(0x000000, 1); r.clear(); r.render(sh.scene, sh.cam);
    r.setRenderTarget(prevRT); r.shadowMap.autoUpdate = au; r.setClearColor(0x05030b, 1);
    const cu = sh.comp.material.uniforms; cu.uRes.value.set(H.W * r.getPixelRatio(), H.H * r.getPixelRatio()); cu.uK.value = sh.k;
  },

  /* ======================================================================= the TV: a 75" panel on the concrete wall. Its picture is our own
     little broadcast chain: program sources (the studio + the drama set rendered live, painted channels, the clip) -> a
     compositor (cuts, wipes, channel-change static, the freeze zoom) -> CH 99 graphics (bug, lower thirds, ticker) -> one texture */
  buildTV(T) {
    const H = this.H, C = this.C.TV, q = this.q, gl2 = !!H.isGL2;
    const W = q === 'low' ? 640 : 1024, Hh = Math.round(W * 9 / 16);
    const tv = this.tv = { W, H: Hh, prog: 'black', t: 0, pt: 0, A: null, B: null, mix: 1, mixV: 0, wipe: 0, noise: 0, roll: 0, bright: 1, g: {}, dirty: true, gT: 0, ltT: 0,
      rigs: [], scenes: [], paint: {}, col: new T.Color(0.45, 0.5, 0.65), lum: 0.25, sampT: 0, on: true, zoom: null, frame: 0, tick: 0 };
    const mkRT = (w, h, msaa) => { const o = { minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: true, stencilBuffer: false };
      const r = this.own(msaa && gl2 && T.WebGLMultisampleRenderTarget ? new T.WebGLMultisampleRenderTarget(w, h, o) : new T.WebGLRenderTarget(w, h, o)); r.texture.encoding = T.sRGBEncoding; r.texture.generateMipmaps = false; return r; };
    tv.rt = mkRT(W, Hh, false);
    if (gl2) { tv.rt.texture.generateMipmaps = true; tv.rt.texture.minFilter = T.LinearMipmapLinearFilter; tv.rt.texture.anisotropy = Math.min(8, H.renderer.capabilities.getMaxAnisotropy()); }
    tv.sRT = mkRT(q === 'high' ? 1024 : 768, q === 'high' ? 576 : 432, q === 'high');
    // ---- the set itself: a thin black panel, a few mm of bezel, on a slim wall mount
    { const B = this.builder(), z = C.z, bw = C.w + 0.016, bh = C.h + 0.016;
      B.box('gloss', C.x, C.y - bh / 2, z - 0.012, bw, bh, 0.022, 0x0b0b0d, { r: 0.004 });
      B.box('matte', C.x, C.y - 0.32, z - 0.05, 0.6, 0.64, 0.05, 0x141416, { r: 0.01 });
      B.box('matte', C.x + 0.5, C.y - bh / 2 + 0.01, z - 0.004, 0.06, 0.004, 0.004, 0x2a2a2e); // the IR window strip
      this.tvBody = B.build(this.root); }
    tv.mat = this.own(new T.MeshStandardMaterial({ color: 0x030305, roughness: 0.16, metalness: 0, emissive: 0xffffff, emissiveMap: tv.rt.texture, emissiveIntensity: 1.12, envMapIntensity: 0.9, envMap: H.env || null }));
    tv.screen = new T.Mesh(new T.PlaneGeometry(C.w, C.h), tv.mat); tv.screen.position.set(C.x, C.y, C.z + 0.0005); tv.screen.userData.nw = true; tv.screen.userData.rlNoCast = true; this.root.add(tv.screen);
    // a standby LED under the panel
    tv.led = new T.Mesh(new T.PlaneGeometry(0.004, 0.003), this.own(new T.MeshBasicMaterial({ color: new T.Color(2.2, 0.25, 0.2) }))); tv.led.position.set(C.x + 0.78, C.y - C.h / 2 - 0.006, C.z + 0.001); tv.led.userData.nw = true; this.root.add(tv.led);

    // ---- the compositor
    const black = this.own(new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, T.RGBAFormat)); black.needsUpdate = true; tv.black = black;
    tv.comp = new T.Scene(); tv.comp.name = 'hnews-tv'; tv.compCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2); tv.compCam.position.z = 1;
    tv.pm = this.own(new T.ShaderMaterial({
      uniforms: { tA: { value: black }, tB: { value: black }, uA: { value: new T.Vector4(0, 0, 1, 1) }, uB: { value: new T.Vector4(0, 0, 1, 1) }, uMix: { value: 0 }, uWipe: { value: 0 },
        uNoise: { value: 0 }, uTime: { value: 0 }, uBright: { value: 1 }, uRoll: { value: 0 }, uRes: { value: new T.Vector2(W, Hh) }, uSoft: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `uniform sampler2D tA, tB; uniform vec4 uA, uB; uniform float uMix, uWipe, uNoise, uTime, uBright, uRoll, uSoft; uniform vec2 uRes; varying vec2 vUv;
        float h21(vec2 p) { p = fract(p * vec2(233.34, 851.73)); p += dot(p, p + 23.45); return fract(p.x * p.y); }
        vec3 src(sampler2D t, vec4 c, vec2 uv) { vec3 a = texture2D(t, c.xy + uv * c.zw).rgb;
          if (uSoft > 0.0) { vec2 d = c.zw / uRes * 1.5; a = (a * 2.0 + texture2D(t, c.xy + (uv + vec2(d.x, 0.0)) * c.zw).rgb + texture2D(t, c.xy + (uv - vec2(d.x, 0.0)) * c.zw).rgb + texture2D(t, c.xy + (uv + vec2(0.0, d.y)) * c.zw).rgb + texture2D(t, c.xy + (uv - vec2(0.0, d.y)) * c.zw).rgb) / 6.0; }
          return a; }
        void main() {
          vec2 uv = vUv; uv.y = fract(uv.y + uRoll);
          vec3 a = src(tA, uA, uv), col = a;
          if (uMix > 0.0) { vec3 b = src(tB, uB, uv);
            if (uWipe > 0.5) { float e = uMix * 1.25 - 0.125, x = 1.0 - uv.x; float m = smoothstep(e - 0.004, e + 0.004, x); col = mix(b, a, m);
              float band = smoothstep(0.03, 0.0, abs(x - e)); col = mix(col, vec3(0.86, 0.08, 0.16), band * 0.95); }
            else col = mix(a, b, uMix); }
          if (uNoise > 0.0) { vec2 px = floor(uv * uRes * 0.5); float n = h21(px + floor(uTime * 60.0) * 17.0); float bars = 0.75 + 0.25 * sin(uv.y * 40.0 + uTime * 30.0);
            col = mix(col, vec3(n * bars), uNoise); }
          gl_FragColor = vec4(col * uBright, 1.0);
        }`, depthTest: false, depthWrite: false }));
    const quad = (m, ro) => { const me = new T.Mesh(new T.PlaneGeometry(2, 2), m); me.frustumCulled = false; me.renderOrder = ro; me.userData.nw = true; tv.comp.add(me); return me; };
    quad(tv.pm, 0);
    // the graphics layer (CH 99's bug, lower thirds, OTS box, the TV's own OSD) is one canvas redrawn only when it changes
    tv.gc = this.cv(W, Hh); tv.gx = tv.gc.getContext('2d'); tv.gTex = this.ctex(tv.gc, true, false); tv.gTex.generateMipmaps = false; tv.gTex.minFilter = T.LinearFilter;
    const ovl = (map) => this.own(new T.ShaderMaterial({ uniforms: { t: { value: map }, uOff: { value: 0 }, uK: { value: 1 }, uR: { value: new T.Vector4(-1, -1, 1, 1) } },
      vertexShader: 'uniform vec4 uR; varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(mix(uR.xy, uR.zw, uv), 0.0, 1.0); }',
      fragmentShader: 'uniform sampler2D t; uniform float uOff, uK; varying vec2 vUv; void main(){ vec4 c = texture2D(t, vec2(fract(vUv.x * uK + uOff), vUv.y)); gl_FragColor = c; }',
      transparent: true, depthTest: false, depthWrite: false }));
    tv.gMesh = quad(ovl(tv.gTex), 1);
    // the ticker: one long strip, scrolled in the shader (Hebrew runs left to right)
    tv.tc = this.cv(16, 16); tv.tTex = this.ctex(tv.tc, true, false); tv.tTex.generateMipmaps = false; tv.tTex.minFilter = T.LinearFilter;
    tv.tMesh = quad(ovl(tv.tTex), 2); tv.tMesh.visible = false;
    // ---- the clip: <video> -> VideoTexture; its sound through the TV's speakers (WebAudio), muted until it is on air
    this.buildVideo(T);
    // ---- the 3D sets
    this.buildStudio(T); this.buildDrama(T);
    tv.onStudioTex = () => { if (tv.wallMat && this.tex.studio) { const tx = this.tex.studio; tv.wallMat.map = tx; tv.wallMat.needsUpdate = true; } };
    tv.onStudioTex();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (this.tv === tv) { tv.dirty = true; tv.tickW = 0; for (const k in tv.paint) tv.paint[k].stat = false; } });
  },

  buildVideo(T) {
    const tv = this.tv, v = document.createElement('video');
    v.src = 'assets/m3/news.mp4'; v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', ''); v.preload = 'auto'; v.loop = false; v.crossOrigin = 'anonymous';
    try { v.load(); } catch (e) {}
    tv.video = v; tv.vReady = false; v.addEventListener('loadeddata', () => { tv.vReady = true; }, { once: true });
    tv.vTex = this.own(new T.VideoTexture(v)); tv.vTex.encoding = T.sRGBEncoding; tv.vTex.minFilter = T.LinearFilter; tv.vTex.magFilter = T.LinearFilter; tv.vTex.generateMipmaps = false;
    tv.vCrop = [0.075, 0.15, 0.85, 0.85]; // the clip's own game HUD: the minimap + street name are cropped / under the lower third, the stars under the bug
    // sound: element -> TV speaker EQ -> the sfx bus (so the game's volume + pause apply)
    try {
      const ac = window.AudioSys && AudioSys.ctx, bus = ac && (AudioSys.sfxBus || AudioSys.master);
      if (ac && bus && ac.createMediaElementSource) {
        const s = ac.createMediaElementSource(v), hp = ac.createBiquadFilter(), pk = ac.createBiquadFilter(), lp = ac.createBiquadFilter(), g = ac.createGain();
        hp.type = 'highpass'; hp.frequency.value = 150; pk.type = 'peaking'; pk.frequency.value = 2600; pk.gain.value = 4; pk.Q.value = 0.8; lp.type = 'lowpass'; lp.frequency.value = 7500;
        g.gain.value = 0; s.connect(hp); hp.connect(pk); pk.connect(lp); lp.connect(g); g.connect(bus);
        tv.vGain = g; tv.vNodes = [s, hp, pk, lp, g]; v.muted = false; v.volume = 1;
      }
    } catch (e) { tv.vGain = null; v.muted = true; }
  },
  // play the clip from `from` (s); resolves when frames are flowing (or after a timeout: the show never waits forever)
  vPlay(from, rate) {
    const tv = this.tv, v = tv && tv.video; if (!v) return;
    try { v.playbackRate = rate || 1; if (from !== undefined && Math.abs(v.currentTime - from) > 0.08) v.currentTime = from; const p = v.play(); if (p && p.catch) p.catch(() => { tv.vFail = true; }); } catch (e) { tv.vFail = true; }
    tv.vClock = from || 0; tv.vPlaying = true;
  },
  vPause() { const tv = this.tv; if (!tv || !tv.video) return; try { tv.video.pause(); } catch (e) {} tv.vPlaying = false; },
  vTime() { const tv = this.tv, v = tv && tv.video; if (!v) return 0; return tv.vFail || !tv.vReady ? tv.vClock : v.currentTime; },
  vVol(k, dur) { const tv = this.tv; if (!tv || !tv.vGain) return; const ac = AudioSys.ctx, g = tv.vGain.gain; try { g.cancelScheduledValues(ac.currentTime); g.setValueAtTime(g.value, ac.currentTime); g.linearRampToValueAtTime(k, ac.currentTime + (dur || 0.3)); } catch (e) {} },

  /* ---------------------------------------------------------------- CH 99's studio: the curved LED wall (art_studio), a tall curved desk with
     an LED strip + the backlit 99, a glossy floor, ceiling light bars, and Shirly Shidur on a stool, reading the news */
  buildStudio(T) {
    const tv = this.tv, sc = new T.Scene(); sc.name = 'hnews-studio'; tv.studio = sc; tv.scenes.push(sc);
    sc.background = new T.Color(0x05070c); sc.environment = this.H.env || null;
    const S = o => this.own(new T.MeshStandardMaterial(Object.assign({ envMap: this.H.env || null }, o)));
    // the LED wall: a 7 m curve of panels; the picture is the empty newsroom plate's skyline band
    tv.wallMat = this.own(new T.MeshBasicMaterial({ color: new T.Color(1.1, 1.1, 1.15), toneMapped: true, side: T.DoubleSide }));
    { const g = new T.CylinderGeometry(5.2, 5.2, 3.6, 48, 1, true, -0.62, 1.24), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, 1 - uv.getX(i), 0.30 + uv.getY(i) * 0.62); // inside view
      const m = new T.Mesh(g, tv.wallMat); m.position.set(0, 1.5, 3.4); m.rotation.y = Math.PI; m.userData.nw = true; sc.add(m);
      // panel seams over it (a faint grid)
      const c = this.cv(256, 128), x = c.getContext('2d'); x.clearRect(0, 0, 256, 128); x.strokeStyle = 'rgba(0,0,0,0.55)'; x.lineWidth = 2; for (let i = 0; i <= 256; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 128); x.stroke(); } for (let j = 0; j <= 128; j += 32) { x.beginPath(); x.moveTo(0, j); x.lineTo(256, j); x.stroke(); }
      const gt = this.ctex(c, true, true); gt.repeat.set(5, 2.2);
      const m2 = new T.Mesh(g.clone(), this.own(new T.MeshBasicMaterial({ map: gt, transparent: true, depthWrite: false, side: T.DoubleSide }))); m2.position.copy(m.position); m2.rotation.y = Math.PI; m2.scale.set(0.998, 1, 0.998); m2.userData.nw = true; sc.add(m2); }
    // floor: dark glossy epoxy with a soft reflection of the wall
    { const m = new T.Mesh(new T.CircleGeometry(8, 48), S({ color: 0x0b0d12, roughness: 0.22, metalness: 0.1, envMapIntensity: 0.7 })); m.rotation.x = -Math.PI / 2; m.userData.nw = true; sc.add(m);
      const r = new T.Mesh(new T.PlaneGeometry(6.5, 2.2), this.own(new T.MeshBasicMaterial({ color: 0x1b3a66, transparent: true, opacity: 0.18, depthWrite: false }))); r.rotation.x = -Math.PI / 2; r.position.set(0, 0.002, -1.4); r.userData.nw = true; sc.add(r); }
    // the desk: a curved front (white solid surface), a glass top, an LED line, the 99 lightbox
    { const g = new T.Group(); sc.add(g); const C0 = -2.2, A0 = 0.45; // a curved desk, convex to the camera, its centre of curvature behind her
      const front = new T.Mesh(new T.CylinderGeometry(2.34, 2.22, 1.0, 48, 1, true, -A0, 2 * A0), S({ color: 0xe9ecf1, roughness: 0.3, side: T.DoubleSide, envMapIntensity: 0.8 })); front.position.set(0, 0.52, C0); front.userData.nw = true; g.add(front);
      const top = new T.Mesh(new T.RingGeometry(1.78, 2.37, 48, 1, -Math.PI / 2 - A0, 2 * A0), S({ color: 0x0f131b, roughness: 0.07, metalness: 0.25, side: T.DoubleSide, envMapIntensity: 1.2 })); top.rotation.x = -Math.PI / 2; top.position.set(0, 1.03, C0); top.userData.nw = true; g.add(top);
      const lip = new T.Mesh(new T.CylinderGeometry(2.37, 2.37, 0.03, 48, 1, true, -A0, 2 * A0), S({ color: 0xc0c6d0, roughness: 0.2, metalness: 0.8, side: T.DoubleSide })); lip.position.set(0, 1.03, C0); lip.userData.nw = true; g.add(lip);
      const led = new T.Mesh(new T.CylinderGeometry(2.226, 2.226, 0.025, 48, 1, true, -A0, 2 * A0), this.own(new T.MeshBasicMaterial({ color: new T.Color(3.0, 0.35, 0.5), side: T.DoubleSide }))); led.position.set(0, 0.06, C0); led.userData.nw = true; g.add(led);
      const lc = this.cv(256, 128), lx = lc.getContext('2d'); this.logo99(lx, 128, 64, 58, 1); const lt = this.ctex(lc, true, false);
      const logo = new T.Mesh(new T.PlaneGeometry(0.5, 0.25), this.own(new T.MeshBasicMaterial({ map: lt, transparent: true, color: new T.Color(1.5, 1.5, 1.5) }))); logo.position.set(0, 0.6, C0 + 2.345); logo.userData.nw = true; g.add(logo);
      // the anchor's papers, tablet, a mug
      const pap = new T.Mesh(new T.PlaneGeometry(0.21, 0.29), S({ color: 0xf4f4f0, roughness: 0.8 })); pap.rotation.set(-Math.PI / 2, 0, 0.12); pap.position.set(0.16, 1.034, -0.2); pap.userData.nw = true; g.add(pap);
      const tab = new T.Mesh(new T.BoxGeometry(0.25, 0.008, 0.17), S({ color: 0x15171c, roughness: 0.2 })); tab.position.set(-0.24, 1.036, -0.2); tab.rotation.y = -0.2; tab.userData.nw = true; g.add(tab);
      const mug = new T.Mesh(new T.CylinderGeometry(0.04, 0.036, 0.1, 18), S({ color: 0xc8102e, roughness: 0.35 })); mug.position.set(0.46, 1.08, -0.12); mug.userData.nw = true; g.add(mug); }
    // ceiling light bars + a few studio monitors at the edges (cheap, read as a real set at TV size)
    for (let i = -3; i <= 3; i++) { const m = new T.Mesh(new T.BoxGeometry(2.6, 0.04, 0.12), this.own(new T.MeshBasicMaterial({ color: new T.Color(2.2, 2.2, 2.3) }))); m.position.set(0, 3.6, -1.6 + i * 0.8); m.userData.nw = true; sc.add(m); }
    // the anchor: a woman in a coral top, on a stool behind the desk, facing the camera (+z)
    const rig = HModels.person('civ', { seed: 28 }); rig.base = 'stool'; rig.seatY = 0.74; rig.surfY = 1.03; rig.group.position.set(0, 0, -0.62); sc.add(rig.group); tv.anchor = rig; tv.rigs.push(rig);
    if (rig.shadow) rig.shadow.visible = false;
    // lights: big soft key (camera left), fill, a cool rim from the wall, a warm kicker on the desk
    const col = h => new T.Color(h).convertSRGBToLinear();
    sc.add(new T.HemisphereLight(col('#8fb0e8'), col('#1a1410'), 0.55));
    const key = new T.SpotLight(col('#fff3e6'), 2.4, 12, 0.6, 0.8, 1); key.position.set(-1.6, 2.8, 2.6); key.target.position.set(0, 1.3, -0.6); sc.add(key, key.target);
    const fill = new T.PointLight(col('#dfe8ff'), 0.7, 9, 1); fill.position.set(1.8, 1.8, 2.2); sc.add(fill);
    const rim = new T.SpotLight(col('#7fb4ff'), 2.6, 10, 0.5, 0.7, 1); rim.position.set(0.9, 3.0, -3.2); rim.target.position.set(0, 1.4, -0.6); sc.add(rim, rim.target);
    const rim2 = new T.SpotLight(col('#ff9a7a'), 1.2, 10, 0.5, 0.7, 1); rim2.position.set(-1.4, 2.6, -3.0); rim2.target.position.set(0, 1.4, -0.6); sc.add(rim2, rim2.target);
    tv.sCam = new T.PerspectiveCamera(30, 16 / 9, 0.1, 40);
    tv.shots = { // [pos, look, fov]
      wide: [[0.0, 1.55, 4.6], [0, 1.22, -0.8], 34], mid: [[0.0, 1.42, 2.25], [0, 1.36, -0.62], 26], ots: [[0.32, 1.44, 2.3], [-0.42, 1.34, -0.62], 30], close: [[0.0, 1.47, 1.5], [0, 1.45, -0.62], 22] };
    tv.sShot = 'wide'; tv.sT = 0;
  },
  // a telenovela set: a warm room at night, rain on the window behind, two people far too close to each other
  buildDrama(T) {
    const tv = this.tv, sc = new T.Scene(); sc.name = 'hnews-drama'; tv.drama = sc; tv.scenes.push(sc); sc.background = new T.Color(0x0a0706);
    const c = this.cv(512, 256), x = c.getContext('2d'), R = HX.rng(5);
    const gr = x.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#1c1220'); gr.addColorStop(1, '#3a1d12'); x.fillStyle = gr; x.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 46; i++) { const px = R() * 512, py = 40 + R() * 180, r = 6 + R() * 22, h = R(); const g2 = x.createRadialGradient(px, py, 0, px, py, r); const cc = h < 0.6 ? '255,170,90' : h < 0.85 ? '255,220,160' : '120,170,255'; g2.addColorStop(0, `rgba(${cc},0.55)`); g2.addColorStop(0.7, `rgba(${cc},0.25)`); g2.addColorStop(1, `rgba(${cc},0)`); x.fillStyle = g2; x.beginPath(); x.arc(px, py, r, 0, 6.3); x.fill(); }
    x.strokeStyle = 'rgba(30,18,14,0.9)'; x.lineWidth = 10; x.strokeRect(150, 10, 210, 230); x.beginPath(); x.moveTo(255, 10); x.lineTo(255, 240); x.moveTo(150, 125); x.lineTo(360, 125); x.stroke();
    tv.dramaBg = c; tv.dramaTex = this.ctex(c, true, false);
    const bg = new T.Mesh(new T.PlaneGeometry(9, 4.5), this.own(new T.MeshBasicMaterial({ map: tv.dramaTex, color: new T.Color(0.9, 0.85, 0.85) }))); bg.position.set(0, 1.6, -3.2); bg.userData.nw = true; sc.add(bg);
    // rain streaks on the window (an animated canvas)
    tv.rainC = this.cv(256, 256); tv.rainTex = this.ctex(tv.rainC, true, false);
    const rain = new T.Mesh(new T.PlaneGeometry(3.7, 4.0), this.own(new T.MeshBasicMaterial({ map: tv.rainTex, transparent: true, depthWrite: false, color: new T.Color(1.3, 1.3, 1.4) }))); rain.position.set(0.2, 1.6, -3.1); rain.userData.nw = true; sc.add(rain);
    const a = HModels.person('civ', { seed: 6 }), b = HModels.person('civ', { seed: 11 });
    a.group.position.set(-0.33, 0, 0); a.group.rotation.y = Math.PI / 2 - 0.25; b.group.position.set(0.33, 0, 0.02); b.group.rotation.y = -Math.PI / 2 + 0.2;
    for (const r of [a, b]) { sc.add(r.group); tv.rigs.push(r); if (r.shadow) r.shadow.visible = false; }
    tv.dA = a; tv.dB = b;
    const col = h => new T.Color(h).convertSRGBToLinear();
    sc.add(new T.HemisphereLight(col('#4a3a5a'), col('#1a0c06'), 0.5));
    const key = new T.SpotLight(col('#ffc890'), 2.6, 10, 0.5, 0.8, 1); key.position.set(-1.6, 2.4, 2.2); key.target.position.set(0, 1.5, 0); sc.add(key, key.target);
    const rim = new T.SpotLight(col('#7aa6ff'), 2.2, 10, 0.5, 0.6, 1); rim.position.set(0.6, 2.3, -2.4); rim.target.position.set(0, 1.5, 0); sc.add(rim, rim.target);
    tv.dShots = [[[0.55, 1.6, 1.2], [0.05, 1.56, 0], 28], [[-0.75, 1.58, 1.1], [0.2, 1.55, 0], 24]];
  },
  logo99(x, cx, cy, s, a) { // CH 99's mark: a rounded red square, a white "99", a thin highlight
    x.save(); x.globalAlpha = a; x.translate(cx, cy);
    const r = s * 0.22; x.beginPath(); x.moveTo(-s + r, -s / 2); x.lineTo(s - r, -s / 2); x.quadraticCurveTo(s, -s / 2, s, -s / 2 + r); x.lineTo(s, s / 2 - r); x.quadraticCurveTo(s, s / 2, s - r, s / 2); x.lineTo(-s + r, s / 2); x.quadraticCurveTo(-s, s / 2, -s, s / 2 - r); x.lineTo(-s, -s / 2 + r); x.quadraticCurveTo(-s, -s / 2, -s + r, -s / 2); x.closePath();
    const g = x.createLinearGradient(0, -s / 2, 0, s / 2); g.addColorStop(0, '#ff3b55'); g.addColorStop(1, '#b30c2a'); x.fillStyle = g; x.fill();
    x.fillStyle = '#fff'; x.font = `700 ${Math.round(s * 0.86)}px "Bebas Neue", "Secular One", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('99', 0, s * 0.05);
    x.globalAlpha = a * 0.35; x.fillStyle = '#fff'; x.fillRect(-s + r, -s / 2 + 2, 2 * s - 2 * r, s * 0.08); x.restore();
  },

  /* ---------------------------------------------------------------- the switcher */
  // put `name` on air: how = 'cut' | 'zap' (channel change: static + a roll) | 'wipe' (CH 99's red wipe) | 'fade'
  air(name, how, dur) {
    const tv = this.tv; if (!tv) return;
    if (how === 'zap') { tv.zap = { t: 0, d: dur || 0.42, to: name }; this.tvZapSound(); return; }
    if (how === 'wipe' || how === 'fade') { tv.B = name; tv.mix = 0; tv.mixD = dur || (how === 'wipe' ? 0.55 : 0.6); tv.wipe = how === 'wipe' ? 1 : 0; tv.transOn = true; if (how === 'wipe') this.sfx('newsWhoosh', () => this.synthWhoosh()); return; }
    tv.A = name; tv.prog = name; tv.pt = 0; tv.B = null; tv.transOn = false; tv.mix = 0;
  },
  src(name) { // -> [texture, crop vec4 array]
    const tv = this.tv;
    if (name === 'studio' || name === 'drama') return [tv.sRT.texture, [0, 0, 1, 1]];
    if (name === 'live') { const z = tv.zoom; return [tv.vTex, z ? z.cur : tv.vCrop]; }
    if (name === 'black' || name === 'static' || !name) return [tv.black, [0, 0, 1, 1]];
    const p = this.painting(name); return [p.tex, [0, 0, 1, 1]];
  },
  tvUpdate(dt) {
    const tv = this.tv, H = this.H, r = H.renderer; if (!tv) return;
    tv.t += dt; tv.pt += dt; tv.frame++;
    const pm = tv.pm.uniforms; pm.uTime.value = tv.t;
    // channel change: 0.1 s of black, a little static, the new channel rolls in
    if (tv.zap) { const z = tv.zap; z.t += dt; const k = z.t / z.d;
      if (k < 0.25) { pm.uBright.value = 1 - k * 4; } else { if (tv.A !== z.to) { tv.A = z.to; tv.prog = z.to; tv.pt = 0; tv.dirty = true; } pm.uBright.value = Math.min(1, (k - 0.25) * 2.2); }
      pm.uNoise.value = k > 0.15 && k < 0.65 ? 0.55 * (1 - Math.abs(k - 0.4) / 0.25) : 0; pm.uRoll.value = k > 0.25 && k < 0.8 ? (1 - (k - 0.25) / 0.55) * 0.06 : 0;
      if (k >= 1) { tv.zap = null; pm.uNoise.value = 0; pm.uRoll.value = 0; pm.uBright.value = 1; } }
    else if (tv.static) { pm.uNoise.value = 1; } else if (!tv.zap) pm.uNoise.value = 0;
    if (tv.transOn) { tv.mix = Math.min(1, tv.mix + dt / tv.mixD); if (tv.mix >= 1) { tv.A = tv.B; tv.prog = tv.B; tv.pt = 0; tv.B = null; tv.transOn = false; tv.mix = 0; tv.dirty = true; } }
    if (!tv.on) pm.uBright.value = 0;
    // the freeze zoom (the clip paused on his face): ease the crop
    if (tv.zoom) { const z = tv.zoom; z.k = Math.min(1, z.k + dt / z.d); const e = z.k * z.k * (3 - 2 * z.k); for (let i = 0; i < 4; i++) z.cur[i] = z.from[i] + (z.to[i] - z.from[i]) * e; pm.uSoft.value = 0.6 * e; } else pm.uSoft.value = 0;
    // sources
    const need = [tv.A, tv.B];
    const [ta, ca] = this.src(tv.A), [tb, cb] = tv.B ? this.src(tv.B) : [tv.black, [0, 0, 1, 1]];
    pm.tA.value = ta; pm.uA.value.fromArray(ca); pm.tB.value = tb; pm.uB.value.fromArray(cb); pm.uMix.value = tv.B ? tv.mix : 0; pm.uWipe.value = tv.wipe;
    for (const n of need) if (n && n !== 'studio' && n !== 'drama' && n !== 'live' && n !== 'black' && n !== 'static') this.paintTick(n, dt);
    // render the 3D sets (30 fps is how TV moves anyway; every frame on high)
    const set = need.indexOf('studio') >= 0 ? 'studio' : need.indexOf('drama') >= 0 ? 'drama' : null;
    const saveRT = r.getRenderTarget(), tm = r.toneMapping, te = r.toneMappingExposure, au = r.shadowMap.autoUpdate;
    r.shadowMap.autoUpdate = false;
    if (set && (this.q === 'high' || (tv.frame & 1) === 0)) {
      if (set === 'studio') this.studioTick(dt * (this.q === 'high' ? 1 : 2)); else this.dramaTick(dt * (this.q === 'high' ? 1 : 2));
      r.toneMapping = this.T.ACESFilmicToneMapping; r.toneMappingExposure = 1.0;
      r.setRenderTarget(tv.sRT); r.setClearColor(0x000000, 1); r.clear(); r.render(set === 'studio' ? tv.studio : tv.drama, tv.sCam);
      r.toneMapping = tm; r.toneMappingExposure = te;
    }
    // graphics + ticker
    this.gfxTick(dt);
    r.setRenderTarget(tv.rt); r.setClearColor(0x000000, 1); r.clear(); r.render(tv.comp, tv.compCam);
    r.setRenderTarget(saveRT); r.shadowMap.autoUpdate = au; r.setClearColor(0x05030b, 1);
    // what the screen throws into the room: average colour of the picture, ~6 times a second
    tv.sampT -= dt; if (tv.sampT <= 0) { tv.sampT = 0.16; this.tvSample(); }
  },
  tvSample() {
    const tv = this.tv, n = tv.A; let c = null;
    if (!tv.on || n === 'black') c = [0, 0, 0];
    else if (n === 'studio') c = [0.42, 0.5, 0.72]; else if (n === 'drama') c = [0.6, 0.38, 0.26]; else if (n === 'static') c = [0.5, 0.5, 0.5];
    else {
      const sc = tv.sampC || (tv.sampC = this.cv(8, 5)), x = tv.sampX || (tv.sampX = sc.getContext('2d', { willReadFrequently: true }));
      try {
        if (n === 'live') { if (tv.video.readyState >= 2) x.drawImage(tv.video, 0, 0, 8, 5); else c = [0.3, 0.2, 0.3]; }
        else { const p = this.painting(n); x.drawImage(p.c, 0, 0, 8, 5); }
        if (!c) { const d = x.getImageData(0, 0, 8, 5).data; let rr = 0, gg = 0, bb = 0; for (let i = 0; i < d.length; i += 4) { rr += d[i]; gg += d[i + 1]; bb += d[i + 2]; } const k = 1 / (40 * 255); c = [rr * k, gg * k, bb * k]; }
      } catch (e) { c = [0.4, 0.4, 0.45]; }
    }
    // sRGB average -> linear-ish; brightness drives the light, hue tints it
    const lin = v => Math.pow(v, 2.2), L = 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
    tv.tLum = L; const m = Math.max(1e-3, Math.max(c[0], c[1], c[2])); tv.tCol = [c[0] / m, c[1] / m, c[2] / m];
  },

  /* ---------------------------------------------------------------- the 3D sets move like TV: slow camera drift, an anchor who reads */
  studioTick(dt) {
    const tv = this.tv, a = tv.anchor, S = this.S; tv.sT += dt;
    const talk = tv.talk || 0; tv.talkS = (tv.talkS || 0) + (talk - (tv.talkS || 0)) * Math.min(1, dt * 4);
    a.setPose('stool', tv.t, 0.9); this.bp(a, 'talk', tv.t * 1.1, 0.45 + tv.talkS * 0.55, 0.85 * (0.35 + tv.talkS * 0.65), 'upper');
    const hd = a.bones[3]; hd.rotation.x += Math.sin(tv.t * 2.3) * 0.025 * tv.talkS + (tv.read ? 0.28 : 0); hd.rotation.y += Math.sin(tv.t * 0.7) * 0.05 * tv.talkS;
    const sh = tv.shots[tv.sShot] || tv.shots.wide, k = Math.min(1, tv.sT / 9), c = tv.sCam, push = 1 - 0.07 * k;
    c.position.set(sh[0][0] + Math.sin(tv.t * 0.21) * 0.02, sh[0][1] + Math.sin(tv.t * 0.33) * 0.01, sh[1][2] + (sh[0][2] - sh[1][2]) * push);
    c.fov = sh[2]; c.updateProjectionMatrix(); c.lookAt(sh[1][0], sh[1][1], sh[1][2]);
  },
  sShotSet(name) { const tv = this.tv; if (!tv || tv.sShot === name) return; tv.sShot = name; tv.sT = 0; tv.dirty = true; },
  dramaTick(dt) {
    const tv = this.tv, a = tv.dA, b = tv.dB, tt = tv.t;
    a.setPose('talk', tt, 1.15); b.setPose('talk', tt + 1.3, 0.25);
    a.bones[3].rotation.y += 0.1; b.bones[3].rotation.x -= 0.06; // she looks up at him
    const i = Math.floor(tt / 3.2) % 2, sh = tv.dShots[i], c = tv.sCam, k = (tt % 3.2) / 3.2;
    c.position.set(sh[0][0], sh[0][1], sh[0][2] - k * 0.12); c.fov = sh[2]; c.updateProjectionMatrix(); c.lookAt(sh[1][0], sh[1][1], sh[1][2]);
    // rain on the glass
    tv.rainK = (tv.rainK || 0) + dt; if (tv.rainK > 1 / 15) { tv.rainK = 0; const x = tv.rainC.getContext('2d'), R = Math.random; x.clearRect(0, 0, 256, 256); x.strokeStyle = 'rgba(200,220,255,0.35)'; x.lineWidth = 1;
      for (let j = 0; j < 70; j++) { const px = R() * 256, py = R() * 256; x.beginPath(); x.moveTo(px, py); x.lineTo(px - 2, py + 10 + R() * 14); x.stroke(); }
      x.fillStyle = 'rgba(220,235,255,0.5)'; for (let j = 0; j < 26; j++) { x.beginPath(); x.arc(R() * 256, R() * 256, 0.8 + R() * 1.6, 0, 6.3); x.fill(); } tv.rainTex.needsUpdate = true; }
  },

  /* ---------------------------------------------------------------- painted programs (640 x 360 canvases, redrawn ~15 fps while on) */
  painting(name) {
    const tv = this.tv; let p = tv.paint[name];
    if (!p) { const c = this.cv(640, 360); p = tv.paint[name] = { c, x: c.getContext('2d'), tex: this.ctex(c, true, false), k: 1, stat: false, anim: ['shop', 'nature', 'cafe', 'record', 'villa', 'sting', 'bsting', 'weather', 'quote'].indexOf(name) >= 0 }; p.tex.generateMipmaps = false; p.tex.minFilter = this.T.LinearFilter; }
    return p;
  },
  paintTick(name, dt) {
    const p = this.painting(name); p.k += dt;
    if (p.anim ? p.k < 1 / 15 : p.stat) return;
    p.k = 0; p.stat = true; const x = p.x; x.save(); x.direction = this.he() ? 'rtl' : 'ltr';
    try { const f = this['p_' + name]; if (f) f.call(this, x, 640, 360, this.tv.pt); } catch (e) { console.error(e); }
    x.restore(); p.tex.needsUpdate = true;
  },
  fH(sz, w) { return `${w || 400} ${sz}px ${this.he() ? '"Secular One", "Rubik"' : '"Rubik"'}, sans-serif`; },
  fB(sz, w) { return `${w || 500} ${sz}px "Rubik", sans-serif`; },
  txt(x, s, px, py, o) { // text with the usual broadcast niceties: align by direction, optional stroke/shadow
    o = o || {}; x.font = o.font || this.fB(20); x.fillStyle = o.col || '#fff'; x.textAlign = o.align || 'center'; x.textBaseline = o.base || 'middle';
    if (o.shadow) { x.shadowColor = 'rgba(0,0,0,0.6)'; x.shadowBlur = o.shadow; x.shadowOffsetY = 1; }
    if (o.stroke) { x.lineJoin = 'round'; x.lineWidth = o.stroke; x.strokeStyle = o.strokeCol || '#000'; x.strokeText(s, px, py, o.max); }
    x.fillText(s, px, py, o.max); x.shadowColor = 'transparent'; x.shadowBlur = 0; x.shadowOffsetY = 0;
  },
  p_shop(x, w, h, tt) { // TOP-SHOP 24: the miracle pan
    let g = x.createRadialGradient(w * 0.38, h * 0.4, 10, w * 0.4, h * 0.5, w * 0.7); g.addColorStop(0, '#ff6fb5'); g.addColorStop(0.5, '#7a1f8a'); g.addColorStop(1, '#250a3a'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(255,255,255,0.06)'; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(w * 0.38, -20); x.lineTo(i * 80 - 60, h); x.lineTo(i * 80 - 30, h); x.fill(); }
    // the pan, turning on a mirror turntable; an egg slides around in it
    const cx = w * 0.36, cy = h * 0.6, a = tt * 0.9, rx = 120, ry = 42;
    x.fillStyle = 'rgba(0,0,0,0.35)'; x.beginPath(); x.ellipse(cx, cy + 44, rx * 1.15, 16, 0, 0, 6.3); x.fill();
    const hx = Math.cos(a), hy = Math.sin(a) * 0.35; x.strokeStyle = '#1a1a1e'; x.lineWidth = 16; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx + hx * rx * 0.9, cy + hy * ry * 2.2); x.lineTo(cx + hx * rx * 2.0, cy + hy * ry * 2.2 - 14); x.stroke();
    g = x.createLinearGradient(cx - rx, cy, cx + rx, cy); g.addColorStop(0, '#2a2b30'); g.addColorStop(0.5, '#6d7078'); g.addColorStop(1, '#202125'); x.fillStyle = g; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 6.3); x.fill();
    g = x.createRadialGradient(cx - 30, cy - 8, 4, cx, cy, rx * 0.9); g.addColorStop(0, '#45464d'); g.addColorStop(1, '#121216'); x.fillStyle = g; x.beginPath(); x.ellipse(cx, cy - 4, rx * 0.88, ry * 0.8, 0, 0, 6.3); x.fill();
    const ex = cx + Math.sin(tt * 1.7) * 50, ey = cy - 4 + Math.cos(tt * 1.3) * 10; x.fillStyle = '#fbfbf6'; x.beginPath(); x.ellipse(ex, ey, 34, 14, 0.2, 0, 6.3); x.fill(); x.fillStyle = '#ffb21c'; x.beginPath(); x.ellipse(ex + 4, ey - 3, 10, 6, 0, 0, 6.3); x.fill();
    for (let i = 0; i < 4; i++) { const s = 0.5 + 0.5 * Math.sin(tt * 5 + i * 1.7), px = cx - 90 + i * 60, py = cy - 30 - (i % 2) * 20; x.fillStyle = `rgba(255,255,255,${s})`; x.beginPath(); x.moveTo(px, py - 9 * s); x.lineTo(px + 2, py - 2); x.lineTo(px + 9 * s, py); x.lineTo(px + 2, py + 2); x.lineTo(px, py + 9 * s); x.lineTo(px - 2, py + 2); x.lineTo(px - 9 * s, py); x.lineTo(px - 2, py - 2); x.fill(); }
    // the claims
    x.fillStyle = '#e8102a'; x.fillRect(0, 22, w, 46); this.txt(x, t('nw_tv_shop1'), w / 2, 46, { font: this.fH(30), max: w - 30 });
    const bx = w * 0.79, by = h * 0.47, R = 78; x.save(); x.translate(bx, by); x.rotate(-0.12 + Math.sin(tt * 3) * 0.04); const sc = 1 + 0.04 * Math.sin(tt * 6); x.scale(sc, sc);
    x.fillStyle = '#ffe21a'; x.beginPath(); for (let i = 0; i < 28; i++) { const rr = i % 2 ? R * 0.8 : R, aa = i / 28 * Math.PI * 2; x.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr); } x.fill();
    const pr = t('nw_tv_shop2').split(' '); this.txt(x, pr.slice(0, -1).join(' '), 0, -22, { font: this.fH(22), col: '#c4001c' }); this.txt(x, pr[pr.length - 1], 0, 12, { font: this.fH(34), col: '#c4001c', max: R * 1.6 }); x.restore();
    x.fillStyle = 'rgba(10,0,30,0.75)'; x.fillRect(0, h - 64, w, 64); this.txt(x, t('nw_tv_shop3'), w * 0.5, h - 32, { font: this.fH(30), col: '#ffe21a' });
    if ((tt % 5) > 2.5) { x.fillStyle = '#00c2ff'; x.fillRect(w * 0.52, h * 0.7, w * 0.46, 34); this.txt(x, t('nw_tv_shop4'), w * 0.75, h * 0.7 + 17, { font: this.fH(17), max: w * 0.44 }); }
    this.txt(x, t('nw_tv_shop'), 18, h - 84, { font: this.fB(14, 700), col: 'rgba(255,255,255,0.75)', align: 'left' });
    const left = Math.max(0, 299 - Math.floor(tt)); this.txt(x, `00:0${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`, w - 18, h - 84, { font: '700 15px "JetBrains Mono", monospace', col: '#fff', align: 'right' });
  },
  p_nature(x, w, h, tt) { // WILD WORLD: meerkats at golden hour
    let g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#f08a3c'); g.addColorStop(0.55, '#ffd08a'); g.addColorStop(0.62, '#e6a35a'); g.addColorStop(1, '#5a3a1c'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    g = x.createRadialGradient(w * 0.7, h * 0.52, 4, w * 0.7, h * 0.52, 160); g.addColorStop(0, 'rgba(255,255,230,1)'); g.addColorStop(0.12, 'rgba(255,240,190,0.9)'); g.addColorStop(1, 'rgba(255,200,120,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#9a5a36'; x.beginPath(); x.moveTo(0, h * 0.6); for (let i = 0; i <= 16; i++) x.lineTo(i * w / 16, h * 0.58 - Math.sin(i * 1.3) * 6 - (i > 9 && i < 13 ? 12 : 0)); x.lineTo(w, h); x.lineTo(0, h); x.fill();
    // acacia
    x.fillStyle = '#2a1608'; x.fillRect(w * 0.18, h * 0.32, 6, h * 0.3); x.beginPath(); x.moveTo(w * 0.18 + 3, h * 0.4); x.lineTo(w * 0.12, h * 0.3); x.lineTo(w * 0.125, h * 0.29); x.lineTo(w * 0.19, h * 0.38); x.fill();
    for (let i = 0; i < 7; i++) { x.beginPath(); x.ellipse(w * 0.08 + i * 26, h * 0.29 + Math.sin(i * 2) * 4, 40, 10, 0, 0, 6.3); x.fill(); }
    // grass
    g = x.createLinearGradient(0, h * 0.62, 0, h); g.addColorStop(0, '#b3793a'); g.addColorStop(1, '#3e2410'); x.fillStyle = g; x.fillRect(0, h * 0.64, w, h);
    x.strokeStyle = 'rgba(60,36,14,0.8)'; x.lineWidth = 1.5; for (let i = 0; i < 120; i++) { const px = (i * 53.7) % w, py = h * 0.66 + (i * 31) % (h * 0.34), sw = Math.sin(tt * 1.2 + i) * 3; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + sw, py - 14, px + sw * 2, py - 26); x.stroke(); }
    // the mound + three meerkats on watch, rim-lit by the sun
    x.fillStyle = '#6b4320'; x.beginPath(); x.ellipse(w * 0.46, h * 0.86, 150, 40, 0, Math.PI, 0); x.fill();
    for (let i = 0; i < 3; i++) { const mx = w * (0.38 + i * 0.075), my = h * 0.83 - i * 6, s = 1 - i * 0.12, turn = Math.sin(tt * 0.8 + i * 2.1) > 0.4 ? 1 : -1;
      x.fillStyle = '#4a2e16'; x.beginPath(); x.ellipse(mx, my - 40 * s, 13 * s, 34 * s, 0, 0, 6.3); x.fill();
      x.beginPath(); x.ellipse(mx + turn * 3, my - 80 * s, 10 * s, 11 * s, 0, 0, 6.3); x.fill(); x.beginPath(); x.ellipse(mx + turn * 12 * s, my - 78 * s, 8 * s, 4.5 * s, 0, 0, 6.3); x.fill();
      x.strokeStyle = 'rgba(255,200,120,0.85)'; x.lineWidth = 2; x.beginPath(); x.ellipse(mx, my - 40 * s, 13 * s, 34 * s, 0, -1.2, 0.9); x.stroke(); x.beginPath(); x.ellipse(mx + turn * 3, my - 80 * s, 10 * s, 11 * s, 0, -1.4, 0.6); x.stroke();
      x.fillStyle = '#120a04'; x.beginPath(); x.arc(mx + turn * 6 * s, my - 82 * s, 1.6, 0, 6.3); x.fill(); }
    x.fillStyle = 'rgba(255,255,255,0.8)'; this.txt(x, t('nw_tv_nature'), w - 20, 26, { font: this.fH(16), align: 'right', col: 'rgba(255,255,255,0.85)', shadow: 4 });
  },
  p_cafe(x, w, h, tt) { // the promenade, this morning: a gull makes off with a falafel
    let g = x.createLinearGradient(0, 0, 0, h * 0.5); g.addColorStop(0, '#5fa6e8'); g.addColorStop(1, '#cfe6f6'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    g = x.createLinearGradient(0, h * 0.45, 0, h * 0.6); g.addColorStop(0, '#1f6fae'); g.addColorStop(1, '#4fa7c8'); x.fillStyle = g; x.fillRect(0, h * 0.45, w, h * 0.16);
    x.fillStyle = 'rgba(255,255,255,0.5)'; for (let i = 0; i < 40; i++) x.fillRect((i * 97 + tt * 12) % w, h * 0.47 + (i * 13) % 40, 10, 1.5);
    x.fillStyle = '#e8d3a8'; x.fillRect(0, h * 0.6, w, h * 0.15); x.fillStyle = '#b8a07a'; x.fillRect(0, h * 0.74, w, h * 0.26);
    x.strokeStyle = '#d9dde2'; x.lineWidth = 4; x.beginPath(); x.moveTo(0, h * 0.72); x.lineTo(w, h * 0.72); x.stroke(); for (let i = 0; i < w; i += 40) { x.beginPath(); x.moveTo(i, h * 0.72); x.lineTo(i, h * 0.8); x.stroke(); }
    for (let i = 0; i < 3; i++) { const ux = 90 + i * 210; x.fillStyle = ['#f0f0ea', '#e94f37', '#f0f0ea'][i]; x.beginPath(); x.moveTo(ux - 70, h * 0.66); x.quadraticCurveTo(ux, h * 0.52, ux + 70, h * 0.66); x.fill(); x.fillStyle = '#555'; x.fillRect(ux - 2, h * 0.66, 4, 70); x.fillStyle = '#2b2b2b'; x.fillRect(ux - 36, h * 0.83, 72, 6); }
    const k = (tt % 6) / 6, gx = w * (1.05 - k * 1.2), gy = h * (0.3 - Math.sin(k * 3.1) * 0.1), fl = Math.sin(tt * 14);
    x.fillStyle = '#f4f4f2'; x.beginPath(); x.ellipse(gx, gy, 20, 8, -0.1, 0, 6.3); x.fill(); x.beginPath(); x.arc(gx - 18, gy - 4, 7, 0, 6.3); x.fill();
    x.fillStyle = '#9aa0a8'; x.beginPath(); x.moveTo(gx - 6, gy - 2); x.lineTo(gx + 26, gy - 30 * fl); x.lineTo(gx + 14, gy); x.fill(); x.beginPath(); x.moveTo(gx - 2, gy); x.lineTo(gx - 20, gy - 26 * fl); x.lineTo(gx + 8, gy); x.fill();
    x.fillStyle = '#f2b51a'; x.beginPath(); x.moveTo(gx - 25, gy - 4); x.lineTo(gx - 34, gy - 2); x.lineTo(gx - 25, gy - 1); x.fill();
    x.fillStyle = '#d9a75e'; x.beginPath(); x.ellipse(gx - 36, gy + 4, 9, 6, 0.5, 0, 6.3); x.fill(); x.fillStyle = '#5b8f2f'; x.beginPath(); x.arc(gx - 33, gy + 1, 3, 0, 6.3); x.fill();
  },
  p_idkit(x, w, h) { // the police identikit of the suspect
    x.fillStyle = '#ece8df'; x.fillRect(0, 0, w, h); const R = HX.rng(77); x.fillStyle = 'rgba(80,70,60,0.05)'; for (let i = 0; i < 900; i++) x.fillRect(R() * w, R() * h, 2, 2);
    x.fillStyle = '#c4001c'; x.fillRect(0, 0, w, 54); this.txt(x, t('nw_tv_wanted'), w / 2, 28, { font: this.fH(38), col: '#fff' });
    // the sketch: a gull's head in profile, pencil strokes
    const cx = this.he() ? w * 0.7 : w * 0.3, cy = h * 0.56; x.strokeStyle = 'rgba(40,40,46,0.85)'; x.lineCap = 'round';
    const stroke = (pts, wd) => { for (let p = 0; p < 3; p++) { x.lineWidth = wd * (0.6 + R() * 0.6); x.beginPath(); pts.forEach((q, i) => { const px = cx + q[0] + (R() - 0.5) * 3, py = cy + q[1] + (R() - 0.5) * 3; if (i) x.lineTo(px, py); else x.moveTo(px, py); }); x.stroke(); } };
    stroke([[-70, 90], [-80, 20], [-60, -50], [-10, -80], [40, -70], [70, -40], [80, -10]], 2.2);
    stroke([[80, -10], [150, -6], [158, 4], [140, 10], [80, 12]], 2); stroke([[140, 10], [146, 18], [128, 22], [84, 22]], 1.6);
    stroke([[80, 22], [60, 60], [40, 100]], 2); stroke([[20, -40], [34, -46], [44, -38], [32, -32], [20, -40]], 1.8);
    x.fillStyle = 'rgba(30,30,34,0.85)'; x.beginPath(); x.arc(cx + 32, cy - 40, 4, 0, 6.3); x.fill();
    stroke([[18, -52], [46, -56]], 2.6); // the eyebrow (the insolent look)
    x.fillStyle = 'rgba(200,40,30,0.55)'; x.beginPath(); x.arc(cx + 140, cy + 2, 5, 0, 6.3); x.fill();
    const tx = this.he() ? w * 0.36 : w * 0.64; [t('nw_tv_wanted1'), t('nw_tv_wanted2'), t('nw_tv_wanted3')].forEach((s, i) => this.txt(x, s, tx, 120 + i * 44, { font: this.fB(24, 700), col: '#222', max: w * 0.5 }));
    x.fillStyle = '#222'; x.fillRect(0, h - 34, w, 34); this.txt(x, t('nw_tv_idkit'), w / 2, h - 17, { font: this.fB(16, 500), col: '#eee' });
  },
  p_record(x, w, h, tt) { // the couch record: a living room at night, the TV glow, the counter running
    x.fillStyle = '#0b0d16'; x.fillRect(0, 0, w, h); let g = x.createRadialGradient(w * 0.5, h * 0.42, 10, w * 0.5, h * 0.42, w * 0.55); g.addColorStop(0, `rgba(90,140,255,${0.55 + 0.1 * Math.sin(tt * 9)})`); g.addColorStop(1, 'rgba(10,12,30,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#c8d8ff'; x.fillRect(w * 0.36, h * 0.2, w * 0.28, h * 0.3);
    x.fillStyle = '#05060a'; x.beginPath(); x.roundRect ? x.roundRect(w * 0.15, h * 0.62, w * 0.7, h * 0.4, 30) : x.rect(w * 0.15, h * 0.62, w * 0.7, h * 0.4); x.fill();
    x.beginPath(); x.arc(w * 0.5, h * 0.55, 34, 0, 6.3); x.fill(); x.beginPath(); x.ellipse(w * 0.5, h * 0.74, 80, 46, 0, 0, 6.3); x.fill();
    for (let i = 0; i < 5; i++) { x.fillStyle = '#d9a74a'; x.save(); x.translate(w * (0.25 + i * 0.12), h * 0.93); x.rotate(i); x.fillRect(-8, -3, 16, 6); x.restore(); }
    const s = 31 * 3600 + 7 * 60 + 44 + Math.floor(tt), hh = Math.floor(s / 3600), mm = Math.floor(s / 60) % 60, ss = s % 60;
    x.fillStyle = 'rgba(0,0,0,0.55)'; x.fillRect(w * 0.2, 18, w * 0.6, 76); this.txt(x, `${hh}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`, w / 2, 60, { font: '700 54px "JetBrains Mono", monospace', col: '#ffd23f', shadow: 12 });
    this.txt(x, t('nw_tv_record'), w / 2, 112, { font: this.fB(18, 700), col: '#fff', shadow: 6 }); this.txt(x, t('nw_tv_prev'), w / 2, 136, { font: this.fB(14, 500), col: 'rgba(255,255,255,0.7)', shadow: 6 });
  },
  p_villa(x, w, h, tt) { // Sami Crypto's villa last night: tape, the patrol lights on the walls
    let g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#06091a'); g.addColorStop(1, '#141a2e'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#d8dde6'; x.fillRect(w * 0.18, h * 0.3, w * 0.5, h * 0.36); x.fillRect(w * 0.4, h * 0.18, w * 0.42, h * 0.16); x.fillStyle = '#c0c6d2'; x.fillRect(w * 0.4, h * 0.34, w * 0.42, h * 0.32);
    x.fillStyle = '#ffcf7a'; [[0.22, 0.38], [0.3, 0.38], [0.5, 0.22], [0.62, 0.22], [0.72, 0.22], [0.5, 0.42], [0.6, 0.42]].forEach(q => x.fillRect(w * q[0], h * q[1], w * 0.06, h * 0.1));
    x.fillStyle = '#1b1e26'; x.fillRect(w * 0.34, h * 0.48, w * 0.07, h * 0.18); // the door, open
    const ph = Math.floor(tt * 4) % 2; g = x.createRadialGradient(ph ? w * 0.2 : w * 0.8, h * 0.8, 10, ph ? w * 0.2 : w * 0.8, h * 0.8, w * 0.6); g.addColorStop(0, ph ? 'rgba(40,90,255,0.55)' : 'rgba(255,30,40,0.45)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#0a0a10'; for (const px of [0.08, 0.9]) { x.fillRect(w * px, h * 0.2, 6, h * 0.5); for (let i = 0; i < 6; i++) { x.beginPath(); x.ellipse(w * px + 3 + Math.cos(i) * 30, h * 0.2 + Math.sin(i) * 8, 34, 7, i * 0.5, 0, 6.3); x.fill(); } }
    x.fillStyle = '#2a2d36'; x.fillRect(0, h * 0.66, w, h * 0.34);
    x.save(); x.translate(w / 2, h * 0.8); x.rotate(-0.08); x.fillStyle = '#ffd400'; x.fillRect(-w, -16, w * 2, 32); x.fillStyle = '#111'; x.font = this.fB(16, 800); x.textBaseline = 'middle'; x.textAlign = 'center';
    for (let i = -3; i <= 3; i++) x.fillText(t('nw_tv_tape'), i * 200, 1); x.restore();
  },
  p_quote(x, w, h, tt) { // the quote card: Sami's portrait (sunglasses, gold chain), his words, SAMICOIN going down
    let g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#0b1d44'); g.addColorStop(1, '#16083a'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    const rtl = this.he(), px = rtl ? w * 0.8 : w * 0.2, py = h * 0.42;
    x.save(); x.beginPath(); x.arc(px, py, 78, 0, 6.3); x.clip(); x.fillStyle = '#3a5a9a'; x.fillRect(px - 80, py - 80, 160, 160);
    x.fillStyle = '#c99a72'; x.beginPath(); x.ellipse(px, py - 8, 36, 44, 0, 0, 6.3); x.fill(); x.fillStyle = '#2a1a10'; x.beginPath(); x.ellipse(px, py - 46, 38, 18, 0, Math.PI, 0); x.fill();
    x.fillStyle = '#111'; x.fillRect(px - 32, py - 18, 28, 13); x.fillRect(px + 4, py - 18, 28, 13); x.fillRect(px - 6, py - 15, 12, 3);
    x.fillStyle = '#1a1a1a'; x.beginPath(); x.ellipse(px, py + 78, 70, 44, 0, 0, 6.3); x.fill(); x.strokeStyle = '#f5c542'; x.lineWidth = 5; x.beginPath(); x.arc(px, py + 30, 26, 0.3, Math.PI - 0.3); x.stroke(); x.restore();
    x.strokeStyle = '#ff4d64'; x.lineWidth = 4; x.beginPath(); x.arc(px, py, 80, 0, 6.3); x.stroke();
    this.txt(x, t('nw_tv_quoteBy'), px, py + 104, { font: this.fB(16, 700), col: '#ffd23f' });
    // the quote, wrapped
    const qx = rtl ? w * 0.6 : w * 0.4, words = t('nw_tv_quote').split(' '), lines = []; let ln = ''; x.font = this.fH(25);
    for (const wd of words) { const tst = ln ? ln + ' ' + wd : wd; if (x.measureText(tst).width > w * 0.52 && ln) { lines.push(ln); ln = wd; } else ln = tst; } if (ln) lines.push(ln);
    lines.forEach((l, i) => this.txt(x, l, qx, h * 0.25 + i * 36, { font: this.fH(25), col: '#fff', max: w * 0.55 }));
    // SAMICOIN chart
    const cx0 = rtl ? 30 : w * 0.62, cw = w * 0.36, cy0 = h * 0.72, ch = h * 0.22, k = Math.min(1, tt / 3);
    x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(cx0, cy0, cw, ch); x.strokeStyle = '#ff3b4f'; x.lineWidth = 2.5; x.beginPath();
    for (let i = 0; i <= 40 * k; i++) { const u = i / 40, v = u < 0.55 ? 0.15 + Math.sin(u * 30) * 0.04 + u * 0.1 : 0.2 + (u - 0.55) * 1.7 + Math.sin(u * 50) * 0.03; const X0 = cx0 + u * cw, Y0 = cy0 + Math.min(0.95, v) * ch; if (i) x.lineTo(X0, Y0); else x.moveTo(X0, Y0); } x.stroke();
    this.txt(x, t('nw_tv_coin') + '  −97%', cx0 + cw / 2, cy0 - 12, { font: this.fB(15, 700), col: '#ff6b7c' });
  },
  p_weather(x, w, h, tt) { // the weather map: the coast at sunset, wet roads
    let g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#0c3a6e'); g.addColorStop(0.45, '#1b5d96'); g.addColorStop(0.46, '#c9b07a'); g.addColorStop(1, '#7d8f4e'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#1b5d96'; x.beginPath(); x.moveTo(0, 0); x.lineTo(w * 0.42, 0); for (let i = 0; i <= 12; i++) x.lineTo(w * (0.42 + Math.sin(i * 0.9) * 0.03 + i * 0.006), h * i / 12); x.lineTo(0, h); x.fill();
    x.strokeStyle = 'rgba(255,255,255,0.25)'; x.lineWidth = 1; for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(0, i * 50 + 10); x.lineTo(w * 0.38, i * 50 + 20); x.stroke(); }
    const cities = [[0.52, 0.3, 'nw_tv_city1', 27], [0.62, 0.55, 'nw_tv_city2', 25], [0.5, 0.78, 'nw_tv_city3', 29]];
    for (const c of cities) { const X0 = w * c[0], Y0 = h * c[1]; x.fillStyle = '#fff'; x.beginPath(); x.arc(X0, Y0, 4, 0, 6.3); x.fill(); this.txt(x, t(c[2]), X0 + 70, Y0 - 2, { font: this.fB(17, 700), col: '#fff', stroke: 3, strokeCol: 'rgba(0,0,0,0.5)' });
      x.fillStyle = '#ffd23f'; x.beginPath(); x.arc(X0 + 150, Y0, 13, 0, 6.3); x.fill(); x.strokeStyle = '#ffd23f'; x.lineWidth = 2; for (let r = 0; r < 8; r++) { const a = r * 0.785 + tt * 0.5; x.beginPath(); x.moveTo(X0 + 150 + Math.cos(a) * 17, Y0 + Math.sin(a) * 17); x.lineTo(X0 + 150 + Math.cos(a) * 23, Y0 + Math.sin(a) * 23); x.stroke(); }
      this.txt(x, c[3] + '°', X0 + 196, Y0, { font: this.fH(24), col: '#fff', stroke: 3, strokeCol: 'rgba(0,0,0,0.4)' }); }
    const cx = w * (0.2 - (tt % 8) * 0.03); x.fillStyle = 'rgba(235,240,250,0.92)'; for (const q of [[0, 0, 30], [26, -10, 26], [50, 0, 24]]) { x.beginPath(); x.arc(cx + q[0], h * 0.22 + q[1], q[2], 0, 6.3); x.fill(); }
    x.strokeStyle = '#7fc4ff'; x.lineWidth = 2; for (let i = 0; i < 6; i++) { const dx = cx + i * 12, dy = h * 0.3 + ((tt * 60 + i * 13) % 26); x.beginPath(); x.moveTo(dx, dy); x.lineTo(dx - 3, dy + 8); x.stroke(); }
    x.fillStyle = 'rgba(8,20,44,0.85)'; x.fillRect(0, h - 56, w, 56); this.txt(x, '☀  ' + t('nw_tv_sunset'), w * 0.25, h - 28, { font: this.fB(20, 700), col: '#ffd23f' }); this.txt(x, '⚠  ' + t('nw_tv_wet'), w * 0.72, h - 28, { font: this.fB(20, 700), col: '#fff' });
    this.txt(x, t('nw_tv_weather'), w / 2, 26, { font: this.fH(24), col: '#fff', shadow: 6 });
  },
  p_sting(x, w, h, tt) { // CH 99 news open: rays, the 99 flying in, the title
    let g = x.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.7); g.addColorStop(0, '#1a3c8c'); g.addColorStop(1, '#02040e'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.save(); x.translate(w / 2, h / 2); x.rotate(tt * 0.25); for (let i = 0; i < 16; i++) { x.rotate(Math.PI / 8); x.fillStyle = i % 2 ? 'rgba(120,170,255,0.06)' : 'rgba(255,60,90,0.05)'; x.beginPath(); x.moveTo(0, 0); x.lineTo(w, -40); x.lineTo(w, 40); x.fill(); } x.restore();
    const k = Math.min(1, tt / 1.4), e = 1 - Math.pow(1 - k, 3), s = 160 - 92 * e, sweep = (tt * 0.7) % 1.6;
    this.logo99(x, w / 2, h * 0.42, s, Math.min(1, tt * 2));
    g = x.createLinearGradient(w * (sweep - 0.3), 0, w * sweep, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, h * 0.42 - 40, w, 80);
    const a = Math.max(0, Math.min(1, (tt - 1.2) * 2)); x.globalAlpha = a; this.txt(x, t('nw_tv_99'), w / 2, h * 0.68, { font: this.fH(46), col: '#fff' }); this.txt(x, t('nw_tv_edition'), w / 2, h * 0.79, { font: this.fB(22, 500), col: '#9fc0ff' }); x.globalAlpha = 1;
  },
  p_bsting(x, w, h, tt) { // BREAKING
    x.fillStyle = '#0a0006'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 7; i++) { const o = ((tt * 420 + i * 160) % (w + 400)) - 200; x.fillStyle = i % 2 ? 'rgba(220,0,40,0.85)' : 'rgba(120,0,20,0.8)'; x.beginPath(); x.moveTo(o, 0); x.lineTo(o + 70, 0); x.lineTo(o - 90, h); x.lineTo(o - 160, h); x.fill(); }
    const fl = (Math.floor(tt * 4) % 2) ? 1 : 0.85; x.fillStyle = `rgba(200,0,30,${fl})`; x.fillRect(0, h * 0.34, w, h * 0.32);
    this.txt(x, t('nw_tv_breaking'), w / 2, h / 2 + 4, { font: this.fH(92), col: '#fff', shadow: 18 });
    this.logo99(x, w - 60, 40, 26, 1);
  },
  p_static(x, w, h) { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); },

  /* ---------------------------------------------------------------- CH 99 graphics (one canvas, laid out on a 1024 x 576 grid) + the TV's own OSD */
  // g = { bug: null | 'news' | 'live', lt: null | { h, s, red }, ticker, ots: null | { p (painting), cap }, osd: null | { n, name }, pause, viewers, chopper, sub }
  gfx(o) { const tv = this.tv; if (!tv) return; const g = tv.g; for (const k in o) { if (k === 'lt' && JSON.stringify(o.lt) !== JSON.stringify(g.lt)) tv.ltT = 0; if (k === 'osd' && o.osd) tv.osdT = 0; if (k === 'pause' && o.pause && !g.pause) tv.pauseT = 0; g[k] = o[k]; } tv.dirty = true; },
  clock() { const m = 30 + Math.floor((this.S ? this.S.time : 0) / 60); return `18:${String(m).padStart(2, '0')}`; },
  gfxTick(dt) {
    const tv = this.tv, g = tv.g; tv.gT += dt; tv.ltT += dt; tv.osdT = (tv.osdT || 0) + dt; tv.pauseT = (tv.pauseT || 0) + dt;
    const anim = (g.lt && tv.ltT < 0.6) || (g.osd && tv.osdT < 3.2) || (g.pause && tv.pauseT < 1.2);
    if (tv.dirty || (anim && tv.gT > 1 / 30) || tv.gT > 0.5) { tv.gT = 0; tv.dirty = false; this.drawGfx(); }
    if (g.osd && tv.osdT > 3.2) { g.osd = null; tv.dirty = true; }
    // the ticker crawl
    const on = !!g.ticker && tv.on && (tv.A === 'studio' || tv.A === 'live' || (tv.B && (tv.B === 'studio' || tv.B === 'live')) || ['cafe', 'idkit', 'record', 'villa', 'quote', 'weather'].indexOf(tv.A) >= 0);
    tv.tMesh.visible = on;
    if (on) {
      if (!tv.tickW) this.drawTicker();
      const u = tv.tMesh.material.uniforms, vis = 936 / 1024 * tv.W; u.uK.value = vis / tv.tickW; u.uOff.value = (u.uOff.value + (this.he() ? -1 : 1) * dt * 80 * tv.W / 1024 / tv.tickW) % 1;
      u.uR.value.set(-1, -1, 2 * 936 / 1024 - 1, 1 - 2 * 534 / 576);
    }
  },
  drawTicker() {
    const tv = this.tv, s = tv.W / 1024, hh = Math.round(42 * s), str = t('nw_tv_tick'), c = tv.tc; let x = c.getContext('2d');
    x.font = `500 ${Math.round(21 * s)}px "Rubik", sans-serif`; const w = Math.min(8192, Math.ceil(x.measureText(str).width) + 4);
    c.width = w; c.height = hh; x = c.getContext('2d'); x.clearRect(0, 0, w, hh); x.direction = this.he() ? 'rtl' : 'ltr'; x.font = `500 ${Math.round(21 * s)}px "Rubik", sans-serif`; x.textBaseline = 'middle';
    // the bullets in CH 99 red: draw the text, then tint the ● glyphs by redrawing them
    x.fillStyle = '#f2f5fb'; x.textAlign = this.he() ? 'right' : 'left'; x.fillText(str, this.he() ? w - 2 : 2, hh / 2 + 1);
    tv.tickW = w; tv.tTex.image = c; tv.tTex.needsUpdate = true;
  },
  rrect(x, X, Y, W, H, r) { x.beginPath(); x.moveTo(X + r, Y); x.lineTo(X + W - r, Y); x.quadraticCurveTo(X + W, Y, X + W, Y + r); x.lineTo(X + W, Y + H - r); x.quadraticCurveTo(X + W, Y + H, X + W - r, Y + H); x.lineTo(X + r, Y + H); x.quadraticCurveTo(X, Y + H, X, Y + H - r); x.lineTo(X, Y + r); x.quadraticCurveTo(X, Y, X + r, Y); x.closePath(); },
  drawGfx() {
    const tv = this.tv, g = tv.g, c = tv.gc, x = tv.gx, s = tv.W / 1024, rtl = this.he(); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.setTransform(s, 0, 0, s, 0, 0); x.direction = rtl ? 'rtl' : 'ltr';
    const blink = Math.floor(tv.t * 2) % 2 === 0, ny = '#0c1a3a';
    // OTS box (the studio's 'ots' shot): the story's picture beside Shirly
    if (g.ots && tv.A === 'studio' && tv.sShot === 'ots') { this.paintTick(g.ots.p, 1); const p = this.painting(g.ots.p), X = 64, Y = 92, W = 410, Hb = 231;
      x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(X + 6, Y + 8, W, Hb); x.drawImage(p.c, X, Y, W, Hb); x.strokeStyle = '#fff'; x.lineWidth = 3; x.strokeRect(X, Y, W, Hb);
      x.fillStyle = '#d0102e'; x.fillRect(X, Y + Hb, W, 34); this.txt(x, g.ots.cap || '', X + W / 2, Y + Hb + 17, { font: this.fH(20), max: W - 16 }); }
    // the bug (top right). Live: an opaque block (also hides the clip's own HUD stars)
    if (g.bug === 'live') {
      let gr = x.createLinearGradient(0, 0, 0, 78); gr.addColorStop(0, '#0f2552'); gr.addColorStop(1, '#081733'); x.fillStyle = gr; x.fillRect(818, 0, 206, 78);
      x.fillStyle = '#d0102e'; x.fillRect(818, 74, 206, 4);
      this.logo99(x, 986, 30, 22, 1);
      x.fillStyle = '#d0102e'; this.rrect(x, 838, 15, 96, 30, 4); x.fill(); this.txt(x, t('nw_tv_live'), 893, 31, { font: this.fH(19), max: 70 });
      x.fillStyle = blink ? '#fff' : 'rgba(255,255,255,0.25)'; x.beginPath(); x.arc(848, 30, 4.5, 0, 6.3); x.fill();
      this.txt(x, this.clock(), 921, 60, { font: '600 15px "JetBrains Mono", monospace', col: '#cfe0ff' });
    } else if (g.bug === 'news') { x.globalAlpha = 0.88; this.logo99(x, 978, 40, 24, 1); x.globalAlpha = 1; }
    // TV-set captions over the picture (top left)
    if (g.viewers) { x.fillStyle = 'rgba(0,0,0,0.5)'; x.fillRect(30, 26, 300, 34); this.txt(x, t('nw_tv_viewers'), 180, 43, { font: this.fB(18, 600), max: 290 }); }
    if (g.chopper) { x.fillStyle = 'rgba(8,20,50,0.75)'; x.fillRect(30, 26, 240, 34); this.txt(x, '🚁 ' + t('nw_tv_chopper'), 150, 43, { font: this.fB(18, 600), max: 230 }); }
    // the lower third: tag block + headline + sub bar, the ticker band flush to the bottom
    const lt = g.lt;
    if (lt || g.ticker) {
      x.fillStyle = '#060f24'; x.fillRect(0, 532, 1024, 44); x.fillStyle = lt && lt.red ? '#d0102e' : '#1f4fd1'; x.fillRect(0, 529, 1024, 3);
      x.fillStyle = '#d0102e'; x.fillRect(936, 532, 88, 44); this.txt(x, this.clock(), 980, 555, { font: '700 19px "JetBrains Mono", monospace' });
    }
    if (lt) {
      const k = Math.min(1, tv.ltT / 0.45), e = 1 - Math.pow(1 - k, 3), ww = 868 * e;
      x.fillStyle = lt.red ? '#d0102e' : '#c8102e'; x.fillRect(868, 448, 156, 81);
      if (lt.red) { x.fillStyle = (Math.floor(tv.t * 2.5) % 2) ? '#ff2b47' : '#d0102e'; x.fillRect(868, 448, 156, 81); this.txt(x, t('nw_tv_breaking'), 946, 490, { font: this.fH(34), max: 140 }); }
      else { this.logo99(x, 946, 474, 22, 1); this.txt(x, t('nw_tv_99'), 946, 510, { font: this.fH(17), max: 140 }); }
      x.save(); x.beginPath(); x.rect(868 - ww, 440, ww, 92); x.clip();
      let gr = x.createLinearGradient(0, 448, 0, 500); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#e4e9f2'); x.fillStyle = gr; x.fillRect(0, 448, 868, 52);
      this.txt(x, lt.h || '', rtl ? 852 : 16, 475, { font: this.fH(32), col: ny, align: rtl ? 'right' : 'left', max: 836 });
      x.fillStyle = ny; x.fillRect(0, 500, 868, 29); this.txt(x, lt.s || '', rtl ? 852 : 16, 515, { font: this.fB(19, 500), col: '#fff', align: rtl ? 'right' : 'left', max: 836 });
      x.restore();
    }
    // drama subtitles
    if (g.sub) this.txt(x, g.sub, 512, 520, { font: this.fB(30, 600), col: '#fffbe0', stroke: 5, strokeCol: 'rgba(0,0,0,0.85)', max: 940 });
    // the TV's own OSD (channel number) and the time-shift pause bar: drawn by the set, over everything
    if (g.osd) { const a = Math.min(1, (3.2 - tv.osdT) * 2); x.globalAlpha = Math.max(0, a); x.fillStyle = 'rgba(10,12,16,0.72)'; this.rrect(x, 36, 30, 250, 74, 10); x.fill();
      this.txt(x, String(g.osd.n), 82, 67, { font: '700 40px "Rubik", sans-serif', col: '#fff' }); this.txt(x, g.osd.name, 190, 67, { font: this.fB(19, 500), col: '#dfe6f2', max: 170 }); x.globalAlpha = 1; }
    if (g.pause) {
      const a = Math.max(0, 1 - Math.max(0, tv.pauseT - 0.8) * 2); if (a > 0) { x.globalAlpha = a; x.fillStyle = 'rgba(0,0,0,0.45)'; x.beginPath(); x.arc(512, 250, 54, 0, 6.3); x.fill(); x.fillStyle = '#fff'; x.fillRect(490, 222, 14, 56); x.fillRect(520, 222, 14, 56); x.globalAlpha = 1; }
      x.fillStyle = 'rgba(10,12,16,0.78)'; this.rrect(x, 60, 380, 904, 52, 10); x.fill();
      x.fillStyle = '#fff'; x.fillRect(84, 394, 7, 24); x.fillRect(96, 394, 7, 24);
      const behind = Math.floor(tv.pauseT); x.fillStyle = 'rgba(255,255,255,0.22)'; x.fillRect(130, 404, 690, 6); x.fillStyle = '#e8203a'; x.fillRect(130, 404, 690 * (1 - Math.min(0.9, behind / 120)), 6);
      x.fillStyle = '#fff'; x.beginPath(); x.arc(130 + 690 * (1 - Math.min(0.9, behind / 120)), 407, 7, 0, 6.3); x.fill();
      this.txt(x, `−00:00:${String(Math.min(59, behind)).padStart(2, '0')}`, 892, 407, { font: '600 17px "JetBrains Mono", monospace', col: '#fff' });
      this.txt(x, t('nw_tv_pause'), rtl ? 960 : 64, 360, { font: this.fB(17, 600), col: '#fff', align: rtl ? 'right' : 'left', shadow: 6 });
    }
    tv.gTex.needsUpdate = true;
  },

  /* ======================================================================= the five: seated where they always sit, each with their thing
     (Yoav: the remote; Hadar: her phone; Ido: a beer; Dolev: pizza; Nehorai: the hookah), eyes on the TV unless something better happens */
  setupMembers(o) {
    const T = this.T, given = {}; this.members = [];
    for (const m of (o.members || [])) if (m && m.id && m.rig && m.rig.group) given[m.id] = m.rig;
    for (const id of this.IDS) {
      let rig = given[id], mine = false;
      if (!rig) { try { rig = id === 'dolev' ? HModels.person('dolev', { shoes: 'bare' }) : HModels.person(id); mine = true; } catch (e) { console.error(e); continue; } }
      const g = rig.group, prev = { pos: g.position.clone(), rot: g.rotation.y, vis: g.visible, parent: g.parent, cast: rig.mesh ? rig.mesh.castShadow : false };
      if (g.parent) g.parent.remove(g); this.scene.add(g); g.visible = true;
      const sp = this.C.SPOTS[id]; g.position.set(sp[0], 0, sp[1]); g.rotation.set(0, sp[2], 0); g.updateMatrixWorld(true);
      rig.base = 'sitLow'; rig.seatY = sp[3]; rig.surfY = this.TB.h + 0.02;
      if (rig.shadow) rig.shadow.visible = false;
      const m = { id, rig, mine, prev, ph: this.rnd() * 10, lean: 0.25, leanT: 0.25, yaw: 0, pitch: 0, look: null, lookT: 0, glance: 2 + this.rnd() * 6,
        over: null, talk: 0, talkT: 0, hand: { yoav: 'remote', hadar: 'phone', ido: 'beer', dolev: 'eat', nehorai: 'hookah' }[id], handW: 1, stand: 0, standT: 0, hit: 0 };
      this.members.push(m); this.props4(m);
    }
  },
  // hand props ride on the rigs' own prop slots (models.js keeps them oriented in rig space): the beer and the slice in the
  // glass slot (upright, tipped to the mouth by 'sip'), the remote in the torch slot (pointing ahead), the phone in the cig slot
  props4(m) {
    const T = this.T, rig = m.rig, add = (slot, mesh) => { const s = rig[slot]; if (!s) return; for (const ch of s.children) { ch.userData.nwHid = ch.visible; ch.visible = false; } mesh.userData.nwProp = true; s.add(mesh); s.visible = true; m[slot] = s; };
    const S = o => this.own(new T.MeshStandardMaterial(Object.assign({ envMap: this.H.env || null, envMapIntensity: 0.8 }, o)));
    if (m.hand === 'beer') { const g = new T.Group(); const b = new T.Mesh(new T.LatheGeometry([[0, -0.03], [0.031, -0.03], [0.032, 0.06], [0.03, 0.09], [0.012, 0.13], [0.012, 0.16], [0, 0.16]].map(p => new T.Vector2(p[0], p[1])), 14), S({ color: 0x5a3208, roughness: 0.12, transparent: true, opacity: 0.88 }));
      const lab = new T.Mesh(new T.CylinderGeometry(0.0325, 0.0325, 0.05, 14, 1, true), S({ map: this.M.atlas.map, roughness: 0.6 })); lab.position.y = 0.03; this.uvRect(lab.geometry, this.AT.beer); g.add(b, lab); g.position.y = 0.0; add('glass', g); }
    if (m.hand === 'eat') { const g = new T.Group(), sh = new T.Shape(); sh.moveTo(0, 0); sh.lineTo(-0.055, 0.15); sh.quadraticCurveTo(0, 0.17, 0.055, 0.15); sh.lineTo(0, 0);
      const sl = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: 0.012, bevelEnabled: false }), S({ color: 0xe8b04a, roughness: 0.75 })); sl.rotation.x = -1.2; sl.position.set(0, -0.02, -0.03); g.add(sl); add('glass', g); }
    if (m.hand === 'remote' || m.hand === 'phone') { // remote: slim black wand (torch slot); phone: a lit screen toward the face (cig slot)
      const g = new T.Group();
      if (m.hand === 'remote') { const b = new T.Mesh(new T.BoxGeometry(0.042, 0.17, 0.019), S({ color: 0x141416, roughness: 0.45 })); b.position.y = 0.03; g.add(b); add('torch', g); }
      else { const b = new T.Mesh(new T.BoxGeometry(0.072, 0.152, 0.008), S({ color: 0x0c0c0e, roughness: 0.2 })); const sc = new T.Mesh(new T.PlaneGeometry(0.066, 0.143), this.own(new T.MeshBasicMaterial({ map: this.phoneTex(), color: new T.Color(0.75, 0.75, 0.75) })));
        sc.rotation.y = Math.PI; sc.position.z = -0.0045; g.add(b, sc); g.position.y = 0.02; add('cig', g); m.phoneP = g; }
    }
  },
  bp(rig, name, t2, k, w, mask) { if (rig.blendPose) rig.blendPose(name, t2, k, w, mask); else if (HModels.blendPose) HModels.blendPose(rig, name, t2, k, w, mask); },
  uvRect(geo, r) { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, r[0] + (r[2] - r[0]) * uv.getX(i), r[1] + (r[3] - r[1]) * uv.getY(i)); uv.needsUpdate = true; },
  phoneTex() { // Hadar's feed: a vertical video app, bright on her face
    if (this._phTex) return this._phTex; const c = this.cv(96, 208), x = c.getContext('2d'); let g = x.createLinearGradient(0, 0, 0, 208); g.addColorStop(0, '#ff7a59'); g.addColorStop(0.5, '#6b3fd6'); g.addColorStop(1, '#141420'); x.fillStyle = g; x.fillRect(0, 0, 96, 208);
    x.fillStyle = 'rgba(255,255,255,0.85)'; x.fillRect(8, 160, 50, 6); x.fillRect(8, 172, 70, 5); for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(84, 100 + i * 24, 7, 0, 6.3); x.fill(); }
    this._phTex = this.ctex(c, true, false); return this._phTex;
  },

  // ---- a member reacts. kind: 'laugh' | 'groan' | 'whistle' | 'cheer' | 'throw' (at: id) | 'hit' | 'highfive' (with: id) | 'lean' | 'point' | 'stand' | 'talk'
  react(id, kind, o) {
    const m = this.member(id); if (!m) return; o = o || {};
    const d = { laugh: 2.6, groan: 2.2, whistle: 3.4, cheer: 1.8, throw: 0.9, hit: 0.7, highfive: 1.3, point: 2.5, talk: 1.6, startle: 0.9 }[kind] || 2;
    m.over = { kind, t: 0, d: o.d || d, k: o.k || 1, at: o.at || null, with: o.with || null, done: false };
    if (kind === 'laugh') { m.leanT = Math.max(0.1, m.leanT - 0.15); this.laughSound(id, o.k || 1); }
    if (kind === 'groan') this.sfx('groan', null);
    if (kind === 'whistle') this.whistleSound(id);
  },
  say(id, dur) { const m = this.member(id); if (m) { m.talk = 1; m.talkT = dur || 2; } },
  lookAt(id, target, dur) { const m = this.member(id); if (!m) return; m.look = target; m.lookT = dur || 2.5; },
  tvPoint() { return this._tvP || (this._tvP = new this.T.Vector3(this.C.TV.x, this.C.TV.y - 0.05, this.C.TV.z)); },
  headPos(m, out) { const b = m.rig.bones[3]; b.updateMatrixWorld(); return out.setFromMatrixPosition(b.matrixWorld).add(this._v3.set(0, 0.1, 0)); },

  peopleUpdate(dt) {
    const S = this.S, T = this.T, v = this._v, v2 = this._v2;
    for (const m of this.members) {
      const rig = m.rig, tt = S.time + m.ph, B = rig.bones, ov = m.over;
      m.lean += (m.leanT - m.lean) * Math.min(1, dt * 2.2);
      m.stand += ((m.standT ? 1 : 0) - m.stand) * Math.min(1, dt * 2.5);
      m.talkT -= dt; const talkK = m.talkT > 0 ? 1 : 0; m.talk += (talkK - m.talk) * Math.min(1, dt * 5);
      // the base: seated (the hookah pose is its own seat), or up on his feet pointing at the TV (Dolev at the recognition)
      if (m.stand > 0.5) { rig.setPose('point', tt, 1); }
      else if (m.hand === 'hookah' && m.handW > 0.5) { rig.setPose('hookah', tt, 0.85); if (m.lean > 0.6) this.bp(rig, 'sitLow', tt, m.lean, 0.6, 'upper'); }
      else rig.setPose('sitLow', tt, m.lean);
      // the hand thing
      const hw = m.handW = Math.max(0, Math.min(1, m.handW + ((m.handOn === false || (ov && ov.kind !== 'laugh' && ov.kind !== 'talk')) ? -dt * 3 : dt * 1.5)));
      if (m.stand < 0.5 && hw > 0.01) {
        if (m.hand === 'beer' || m.hand === 'eat') this.bp(rig, 'sip', tt * (m.hand === 'eat' ? 0.8 : 1), 1, hw, 'armR');
        else if (m.hand === 'phone') { const R = (i) => B[i].rotation, w = hw; R(6).x += (-0.5 - R(6).x) * w; R(6).z += (0.28 - R(6).z) * w; R(7).x += (-1.85 - R(7).x) * w; R(4).x += (-0.25 - R(4).x) * w * 0.6; R(5).x += (-1.3 - R(5).x) * w * 0.6; R(3).x += 0.42 * w; }
        else if (m.hand === 'remote' && m.zap > 0) this.bp(rig, 'point', tt, 1, Math.min(1, m.zap) * 0.85, 'armR');
      }
      if (m.zap > 0) m.zap = Math.max(0, m.zap - dt);
      if (m.glass) m.glass.visible = (m.hand === 'beer' || m.hand === 'eat') && m.stand < 0.5;
      if (m.torch) m.torch.visible = m.hand === 'remote' || m.callPhone;
      if (m.cig) m.cig.visible = (m.hand === 'phone' && hw > 0.3) || !!m.callPhone;
      // talking + reactions
      if (m.talk > 0.02 && m.stand < 0.5) this.bp(rig, 'talk', tt * 1.2, 0.8, m.talk * 0.7, 'upper');
      if (ov) {
        ov.t += dt; const u = ov.t / ov.d, w = Math.min(1, ov.t / 0.25, (ov.d - ov.t) / 0.35);
        if (ov.kind === 'laugh') { this.bp(rig, 'laugh', tt, ov.k, Math.max(0, w), 'upper'); }
        else if (ov.kind === 'cheer') this.bp(rig, 'cheer', tt, 1, Math.max(0, w) * 0.8, 'upper');
        else if (ov.kind === 'groan') { B[3].rotation.x += 0.35 * w; B[3].rotation.y += Math.sin(ov.t * 9) * 0.18 * w; B[2].rotation.x -= 0.1 * w; }
        else if (ov.kind === 'whistle') { B[3].rotation.x -= 0.42 * w; B[3].rotation.y += (0.35 + Math.sin(ov.t * 1.3) * 0.15) * w * (m.id === 'hadar' ? -1 : 1); }
        else if (ov.kind === 'startle' || ov.kind === 'hit') this.bp(rig, 'startled', ov.t * 20, Math.max(0, 1 - u) * 1.1, Math.max(0, w), 'upper');
        else if (ov.kind === 'throw') { this.bp(rig, 'throw', Math.min(1, u * 1.1), 1, Math.max(0, w), 'upper'); if (!ov.done && u > 0.42) { ov.done = true; this.throwPillow(m, ov.at); } }
        else if (ov.kind === 'highfive') { const o2 = ov.with && this.member(ov.with); if (o2) { const h1 = this.headPos(m, v), h2 = this.headPos(o2, v2); v.add(h2).multiplyScalar(0.5); v.y += 0.22; rig.group.worldToLocal(v); rig.reach = { x: v.x, y: v.y, z: v.z }; }
          const kk = u < 0.45 ? u / 0.45 : u < 0.6 ? 1 : Math.max(0, 1 - (u - 0.6) / 0.4); this.bp(rig, 'highfive', tt, kk, Math.min(1, w * 1.5), 'upper'); if (!ov.done && u > 0.45) { ov.done = true; if (m.id < (ov.with || '')) this.sfx('highfive', () => this.synthClap()); } }
        else if (ov.kind === 'point') this.bp(rig, 'point', tt, 1, Math.max(0, w), 'armR');
        if (ov.t >= ov.d) { m.over = null; rig.reach = undefined; }
      }
      // eyes: the TV, unless told otherwise; now and then a glance at someone (or the phone)
      m.lookT -= dt; m.glance -= dt;
      if (m.glance <= 0 && !m.look) { m.glance = 4 + this.rnd() * 9; const others = this.members.filter(o2 => o2 !== m); const o2 = others[Math.floor(this.rnd() * others.length)]; if (o2 && this.phase !== 'breaking') { m.look = o2; m.lookT = 0.9 + this.rnd() * 0.8; } }
      if (m.lookT <= 0) m.look = null;
      const tgt = m.look ? (m.look.isVector3 ? m.look : this.headPos(m.look, v2)) : this.tvPoint();
      const hp = this.headPos(m, v); rig.group.updateMatrixWorld(); const lp = rig.group.worldToLocal(v2 !== tgt ? v2.copy(tgt) : v2) , hl = rig.group.worldToLocal(hp.clone());
      const dx = lp.x - hl.x, dy = lp.y - hl.y, dz = lp.z - hl.z, yawT = Math.max(-1.1, Math.min(1.1, Math.atan2(dx, dz))), pitT = Math.max(-0.5, Math.min(0.5, Math.atan2(dy, Math.hypot(dx, dz))));
      const busy = (m.hand === 'phone' && m.handW > 0.6 && !m.look) || (ov && (ov.kind === 'whistle' || ov.kind === 'groan'));
      m.yaw += ((busy ? 0 : yawT) - m.yaw) * Math.min(1, dt * 4); m.pitch += ((busy ? 0 : pitT) - m.pitch) * Math.min(1, dt * 4);
      if (m.stand < 0.5 || true) { B[3].rotation.y += m.yaw * 0.7; B[2].rotation.y += m.yaw * 0.3; B[3].rotation.x -= m.pitch * 0.8; }
      // the hit: a pillow just bounced off this head
      if (m.hit > 0) { m.hit = Math.max(0, m.hit - dt * 2.5); B[3].rotation.z += Math.sin(m.hit * 14) * 0.25 * m.hit; B[2].rotation.x -= 0.15 * m.hit; }
      // smoke from Nehorai (the hookah pose writes rig.puff)
      if (m.hand === 'hookah' && rig.puff > 0.05 && this.smoke) { m.smk = (m.smk || 0) + dt * rig.puff * 22; while (m.smk > 1) { m.smk -= 1; rig.mouthAnchor.updateMatrixWorld(); this.smokeEmit(v.setFromMatrixPosition(rig.mouthAnchor.matrixWorld), rig.group.rotation.y, rig.puff); } }
    }
  },
  throwPillow(m, atId) {
    const vic = atId && this.member(atId); if (!vic) return;
    const hand = this._v.setFromMatrixPosition((m.rig.handR.updateMatrixWorld(), m.rig.handR.matrixWorld));
    let best = null, bd = 1e9; for (const p of this.pillows) { if (p.fly) continue; const d = p.mesh.position.distanceTo(hand); if (d < bd) { bd = d; best = p; } }
    if (!best) return; const T = this.T, to = this.headPos(vic, new T.Vector3());
    best.fly = { t: 0, d: 0.5, p0: hand.clone(), p1: to, rx: best.mesh.rotation.x, ry: best.mesh.rotation.y, spin: (this.rnd() - 0.5) * 14, vic, phase: 0 };
    this.sfx('whoosh', () => this.synthWhoosh(0.5));
  },
  pillowUpdate(dt) {
    for (const p of this.pillows) { const f = p.fly; if (!f) continue; f.t += dt; const me = p.mesh;
      if (f.phase === 0) { const u = Math.min(1, f.t / f.d); me.position.lerpVectors(f.p0, f.p1, u); me.position.y += Math.sin(u * Math.PI) * 0.28; me.rotation.x += f.spin * dt; me.rotation.z += f.spin * 0.6 * dt;
        if (u >= 1) { f.phase = 1; f.t = 0; f.vic.hit = 1; this.react(f.vic.id, 'hit'); this.sfx('pillowThud', () => this.synthThud()); const r = this.rnd(); f.p0 = me.position.clone(); f.p1 = me.position.clone().add(this._v.set((r - 0.5) * 0.5, 0, 0.25 + r * 0.2)); f.p1.y = 0.08; f.vy = 0.9; } }
      else { me.position.x += (f.p1.x - me.position.x) * Math.min(1, dt * 3); me.position.z += (f.p1.z - me.position.z) * Math.min(1, dt * 3); f.vy -= 9.8 * dt; me.position.y += f.vy * dt;
        const floorY = this.floorAt(me.position.x, me.position.z) + 0.075; if (me.position.y < floorY) { me.position.y = floorY; if (Math.abs(f.vy) > 1.2) { f.vy = -f.vy * 0.3; } else { p.fly = null; } me.rotation.x += (Math.PI / 2 * Math.sign(Math.cos(me.rotation.x) || 1) - me.rotation.x) * 0.5; }
        me.rotation.y += f.spin * dt * 0.3; } }
  },
  floorAt(x, z) { // what a falling pillow lands on: the seat cushions, the chaise, the table, else the floor
    if (z > 0.73 && z < 1.49 && x > -1.5 && x < 1.42) return this.C.SEAT; if (x > 1.42 && x < 2.32 && z > -0.3 && z < 1.74) return this.C.SEAT;
    const TB = this.TB; if (Math.abs(x - TB.x) < TB.w / 2 && Math.abs(z - TB.z) < TB.d / 2) return TB.h; return 0.012;
  },

  /* ---------------------------------------------------------------- small life in the room: the hose, hookah smoke, the lava lamp, the curtain, the clock */
  buildSmoke(T) {
    const n = 70, g = new T.BufferGeometry(), pos = new Float32Array(n * 3), a = new Float32Array(n), sz = new Float32Array(n);
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('a', new T.BufferAttribute(a, 1)); g.setAttribute('s', new T.BufferAttribute(sz, 1));
    const m = this.own(new T.ShaderMaterial({ uniforms: { uPx: { value: 1 }, uCol: { value: new T.Color(0.62, 0.6, 0.62) } },
      vertexShader: 'attribute float a; attribute float s; uniform float uPx; varying float vA; void main(){ vA = a; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = uPx * s / max(0.2, -mv.z); }',
      fragmentShader: 'uniform vec3 uCol; varying float vA; void main(){ vec2 c = gl_PointCoord - 0.5; float r = length(c); float a = smoothstep(0.5, 0.0, r) * vA; a *= 0.75 + 0.25 * sin(c.x * 9.0 + c.y * 7.0); if (a < 0.004) discard; gl_FragColor = vec4(uCol, a); }',
      transparent: true, depthWrite: false }));
    const pts = new T.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 970; pts.userData.nw = true; pts.userData.rlSkip = true; this.scene.add(pts);
    this.smoke = { pts, n, i: 0, P: Array.from({ length: n }, () => ({ life: 0, max: 1, p: new T.Vector3(), v: new T.Vector3(), s: 0.05 })) };
  },
  smokeEmit(at, yaw, k) {
    const s = this.smoke, p = s.P[s.i]; s.i = (s.i + 1) % s.n; p.life = 0; p.max = 3.5 + this.rnd() * 2.5; p.p.copy(at);
    const f = 0.25 + 0.3 * k; p.v.set(Math.sin(yaw) * f + (this.rnd() - 0.5) * 0.08, 0.05 + this.rnd() * 0.05, Math.cos(yaw) * f + (this.rnd() - 0.5) * 0.08); p.s = 0.04 + this.rnd() * 0.03;
  },
  smokeUpdate(dt) {
    const s = this.smoke; if (!s) return; const g = s.pts.geometry, pa = g.attributes.position.array, aa = g.attributes.a.array, sa = g.attributes.s.array, t2 = this.S.time;
    for (let i = 0; i < s.n; i++) { const p = s.P[i];
      if (p.life >= p.max) { aa[i] = 0; continue; } p.life += dt; const u = p.life / p.max;
      p.v.multiplyScalar(Math.pow(0.35, dt)); p.v.y += dt * 0.035; p.v.x += (Math.sin(t2 * 0.7 + i) * 0.02 - 0.012) * dt; p.v.z += Math.cos(t2 * 0.5 + i * 1.3) * 0.02 * dt;
      p.p.addScaledVector(p.v, dt); p.s += dt * 0.16;
      pa[i * 3] = p.p.x; pa[i * 3 + 1] = p.p.y; pa[i * 3 + 2] = p.p.z; aa[i] = Math.min(1, u * 4) * (1 - u) * (1 - u) * 0.09; sa[i] = p.s; }
    g.attributes.position.needsUpdate = true; g.attributes.a.needsUpdate = true; g.attributes.s.needsUpdate = true;
    s.pts.material.uniforms.uPx.value = this.H.H * 0.9;
  },
  hoseUpdate() {
    const h = this.hose, ne = this.member('nehorai'); if (!h) return; const T = this.T, P = h.P, n = h.n, rs = h.rs;
    const a = this._v.fromArray(this.HK.port), b = ne && ne.rig.handR ? (ne.rig.handR.updateMatrixWorld(), this._v2.setFromMatrixPosition(ne.rig.handR.matrixWorld)) : this._v2.set(a.x + 0.4, 0.5, a.z + 0.3);
    const sag = 0.28 + 0.1 * Math.max(0, 1 - a.distanceTo(b));
    for (let i = 0; i <= n; i++) { const u = i / n; P[i].lerpVectors(a, b, u); P[i].y -= Math.sin(u * Math.PI) * sag; if (P[i].y < 0.02) P[i].y = 0.02; }
    const g = h.mesh.geometry, pos = g.attributes.position.array; let nor = g.attributes.normal;
    if (!nor) { nor = new T.BufferAttribute(new Float32Array(pos.length), 3); g.setAttribute('normal', nor); }
    const na = nor.array, tg = new T.Vector3(), nx = new T.Vector3(), ny = new T.Vector3(), up = new T.Vector3(0, 1, 0), r = 0.011;
    for (let i = 0; i <= n; i++) { tg.subVectors(P[Math.min(n, i + 1)], P[Math.max(0, i - 1)]).normalize(); nx.crossVectors(tg, up); if (nx.lengthSq() < 1e-6) nx.set(1, 0, 0); nx.normalize(); ny.crossVectors(nx, tg).normalize();
      for (let j = 0; j < rs; j++) { const an = j / rs * Math.PI * 2, c = Math.cos(an), s = Math.sin(an), k = (i * rs + j) * 3, ox = nx.x * c + ny.x * s, oy = nx.y * c + ny.y * s, oz = nx.z * c + ny.z * s;
        pos[k] = P[i].x + ox * r; pos[k + 1] = P[i].y + oy * r; pos[k + 2] = P[i].z + oz * r; na[k] = ox; na[k + 1] = oy; na[k + 2] = oz; } }
    g.attributes.position.needsUpdate = true; nor.needsUpdate = true; g.computeBoundingSphere();
  },
  roomLife(dt) {
    const t2 = this.S.time;
    if (this.lava) for (const b of this.lava.blobs) { const u = b.userData, y = 0.17 + (0.5 + 0.5 * Math.sin(t2 * u.sp * 2 + u.ph)) * 0.17, r = 0.016 + 0.01 * Math.sin(u.ph * 3.1), sq = 1 + 0.25 * Math.sin(t2 * 0.9 + u.ph);
      const wr = y < 0.21 ? 0.045 : y < 0.3 ? 0.05 : 0.03; b.position.set(Math.sin(u.ph * 5) * (wr - r) * 0.5, y, Math.cos(u.ph * 3) * (wr - r) * 0.5); b.scale.set(r * sq, r / sq * 1.3, r * sq); }
    if (this.lavaL) this.lavaL.intensity = 0.32 + 0.05 * Math.sin(t2 * 0.6);
    // the curtain breathes: a slow gust through the gap of the sliding door
    const cu = this.curtain; if (cu) { const p = cu.mesh.geometry.attributes.position, b = cu.base, gust = 0.5 + 0.5 * Math.sin(t2 * 0.37) * Math.sin(t2 * 0.11 + 1);
      for (let i = 0; i < p.count; i++) { const x = b[i * 3], y = b[i * 3 + 1], v = 0.5 - y / cu.H, fold = Math.sin(x * 23) * 0.025 + Math.sin(x * 9.1 + 0.6) * 0.012;
        p.setZ(i, b[i * 3 + 2] + fold + v * v * gust * 0.12 * (0.6 + 0.4 * Math.sin(x * 5 + t2 * 1.7)) + Math.sin(t2 * 1.3 + x * 4 + y * 2) * 0.008 * v); }
      p.needsUpdate = true; cu.mesh.geometry.computeVertexNormals(); }
    // the clock on the TV wall
    if (this.clockH) { const mins = 30 + t2 / 60, hr = 6 + mins / 60; this.clockH.rotation.z = -(hr / 12) * Math.PI * 2; this.clockM.rotation.z = -(mins / 60) * Math.PI * 2; this.clockS.rotation.z = -Math.floor(t2 % 60) / 60 * Math.PI * 2; }
  },
  buildClock(T) {
    const mk = (w, l, c, z) => { const g = new T.PlaneGeometry(w, l); g.translate(0, l / 2 - 0.02, 0); const m = new T.Mesh(g, this.own(new T.MeshStandardMaterial({ color: c, roughness: 0.5 }))); m.position.set(2.55, 1.93, this.C.ROOM.z0 + 0.044 + z); m.userData.nw = true; m.userData.rlNoCast = true; this.root.add(m); return m; };
    this.clockH = mk(0.012, 0.09, 0x111111, 0); this.clockM = mk(0.008, 0.135, 0x111111, 0.001); this.clockS = mk(0.003, 0.14, 0xc0201a, 0.002);
  },

  /* ======================================================================= the evening, as a script (generators: yield seconds | a predicate) */
  JOKES: [
    { item: 1, opts: [['dolev', 'nw_j1a', 1, 'nehorai', 'nw_r1a'], ['ido', 'nw_j1b', 0, 'hadar', 'nw_r1b'], ['hadar', 'nw_j1c', 1, 'yoav', 'nw_r1c']] },
    { item: 2, opts: [['yoav', 'nw_j2a', 1, 'hadar', 'nw_r2a'], ['nehorai', 'nw_j2b', 1, 'dolev', 'nw_r2b'], ['ido', 'nw_j2c', 0, 'yoav', 'nw_r2c']] },
    { item: 3, opts: [['dolev', 'nw_j3a', 1, 'ido', 'nw_r3a'], ['nehorai', 'nw_j3b', 0, 'dolev', 'nw_r3b'], ['hadar', 'nw_j3c', 1, 'yoav', 'nw_r3c']] },
    { item: 4, opts: [['ido', 'nw_j4a', 1, 'hadar', 'nw_r4a'], ['dolev', 'nw_j4b', 0, 'yoav', 'nw_r4b']] },
    { item: 5, opts: [['hadar', 'nw_j5a', 1, 'nehorai', 'nw_r5a'], ['nehorai', 'nw_j5b', 1, 'ido', 'nw_r5b'], ['ido', 'nw_j5c', 0, 'yoav', 'nw_r5c']] },
  ],
  startScript(from) { this.gen = this.main(from); this._wait = 0; this._pred = null; this.step(0); },
  step(dt) {
    if (!this.gen) return;
    if (this._wait > 0) { this._wait -= dt * (this.dbg.fast ? 20 : 1); if (this._wait > 0 && !this._adv) return; }
    if (this._pred) { let ok = false; try { ok = this._pred(); } catch (e) { ok = true; } if (!ok) return; }
    this._pred = null; this._wait = 0;
    let r; try { r = this.gen.next(); } catch (e) { console.error(e); this.gen = null; return; }
    if (r.done) { this.gen = null; return; }
    const v = r.value; if (typeof v === 'number') this._wait = v; else if (typeof v === 'function') this._pred = v;
    this._adv = false;
  },
  // a spoken line: subtitle + the speaker animating + a voice (through the TV, the phone, or in the room)
  *line(who, key, o) {
    o = o || {}; const txt = t(key), dur = this.dbg.fast ? 0.15 : Math.max(1.5, Math.min(5.2, 0.9 + txt.length * 0.052)) * (o.k || 1);
    this.subtitle(who, txt, o); this.S.lines++;
    if (who === 'anchor') { this.tv.talk = 1; this.voice('anchor', dur, 'tv'); }
    else if (who === 'rep') this.voice('rep', dur, 'tv');
    else if (who === 'gefen') this.voice('gefen', dur, 'phone');
    else if (who === 'all') { for (const m of this.members) { this.say(m.id, dur * 0.7); this.voice(m.id, dur * 0.6, 'room', 0.5); } }
    else if (who === 'tv') this.voice('narr', dur, 'tv');
    else { this.say(who, dur); this.voice(who, dur, 'room'); if (!o.noLook) for (const m of this.members) if (m.id !== who && this.rnd() < 0.6) this.lookAt(m.id, this.member(who), dur * 0.8); }
    this._adv = false; const t0 = this.S.time;
    yield () => this.S.time - t0 >= dur || (this._adv && this.S.time - t0 > 0.25);
    if (who === 'anchor') this.tv.talk = 0;
    if (!o.keep) this.subtitle(null);
    yield this.dbg.fast ? 0 : (o.gap !== undefined ? o.gap : 0.18);
  },
  // wait for the player (E / space / tap) - with a prompt; never longer than `max` seconds
  *press(key, max) {
    this._adv = false; HHud.prompt(Input.touchMode ? '✋' : 'E', t(key || 'nw_p_zap')); const t0 = this.S.time;
    yield () => this._adv || this.dbg.fast || this.S.time - t0 > (max || 12);
    HHud.prompt(); this._adv = false;
  },
  // a joke pick: cards for the options; resolves to the index (1/2/3, a tap, or the first one after a while)
  *joke(item) {
    const J = this.JOKES.find(j => j.item === item); if (!J) return;
    this._pick = -1; this.choiceUI(J); if (HHud.setObjective) HHud.setObjective(t('nw_title'), [{ t: t('nw_o_jokes'), cur: true }]);
    const t0 = this.S.time; yield () => this._pick >= 0 || this.dbg.auto || this.S.time - t0 > 25;
    let i = this._pick >= 0 ? this._pick : 0; if (i >= J.opts.length) i = 0;
    this.choiceUI(null); const [who, key, landed, resp, rkey] = J.opts[i];
    this.S.picks.push({ item, pick: i, who, landed: !!landed });
    yield* this.line(who, key, { gap: 0.05 });
    if (landed) {
      this.S.landed++; this.scoreUI(true);
      this.shotReact(who, 2.6);
      for (const m of this.members) if (m.id !== who) setTimeout(() => this.active && this.react(m.id, 'laugh', { k: 0.8 + this.rnd() * 0.5, d: 2.2 + this.rnd() * 1.2 }), 80 + this.rnd() * 380);
      this.react(who, 'laugh', { k: 0.7, d: 1.8 });
      const near = this.members.filter(m => m.id !== who).sort((a, b) => a.rig.group.position.distanceTo(this.member(who).rig.group.position) - b.rig.group.position.distanceTo(this.member(who).rig.group.position))[0];
      if (near && item !== 3 && this.rnd() < 0.8) { this.react(who, 'highfive', { with: near.id }); this.react(near.id, 'highfive', { with: who }); }
      yield 1.0;
      yield* this.line(resp, rkey);
    } else {
      this.scoreUI(false);
      for (const m of this.members) if (m.id !== who) this.react(m.id, 'groan', { d: 1.6 + this.rnd() });
      yield 0.5; yield* this.line(resp, rkey, { gap: 0.05 });
      if (resp !== who) { this.react(resp, 'throw', { at: who }); yield 1.1; }
    }
    this.shot('couch'); if (HHud.setObjective) HHud.setObjective(t('nw_title'), [{ t: t('nw_o_watch'), cur: true }]);
    yield 0.4;
  },
  *vUntil(ts, max) { const t0 = this.S.time; yield () => this.vTime() >= ts - 0.02 || this.S.time - t0 > (max || (ts - this.vTime()) * 1.6 + 2) || this.dbg.fast; },
  *main(from) {
    const S = this.S, tv = this.tv, ORD = ['surf', 'news', 'item2', 'item3', 'item4', 'breaking', 'gefen', 'call'], st = Math.max(0, ORD.indexOf(from)), at = s => ORD.indexOf(s) >= st;
    const yo = this.member('yoav');
    if (from === 'surf') {
      this.phase = 'surf'; if (HHud.setObjective) HHud.setObjective(t('nw_title'), [{ t: t('nw_o_zap'), cur: true }]);
      tv.on = true; this.air('shop'); this.gfx({ osd: { n: 24, name: t('nw_tv_shop') } }); this.bed('shop');
      yield 1.2;
      yield* this.line('yoav', 'nw_s01'); yield* this.line('dolev', 'nw_s02');
      yield* this.press('nw_p_zap', 9); this.zap('drama', 31, t('nw_tv_drama'));
      yield 0.8; this.gfx({ sub: t('nw_tv_drama1') }); yield 1.4;
      yield* this.line('nehorai', 'nw_s03'); yield* this.line('hadar', 'nw_s04'); this.gfx({ sub: null });
      yield* this.press('nw_p_zap', 9); this.zap('nature', 45, t('nw_tv_nature'));
      yield 0.6; yield* this.line('tv', 'nw_tv_nature1'); yield* this.line('ido', 'nw_s05'); yield* this.line('dolev', 'nw_s06');
      this.react('hadar', 'laugh', { k: 0.7 });
      yield* this.press('nw_p_zap', 9); 
    }
    if (at('news')) {
      this.phase = 'news';  if (HHud.setObjective) HHud.setObjective(t('nw_title'), [{ t: t('nw_o_watch'), cur: true }]);
      this.zap('sting', 99, t('nw_tv_ch99')); this.bed('news'); this.sfx('newsSting', () => this.synthSting());
      yield* this.line('yoav', 'nw_s07', { gap: 0.1 });
      for (const m of this.members) { m.leanT = 0.55; if (m.hand === 'phone') m.handOn = false; }
      yield this.dbg.fast ? 0.1 : Math.max(0.3, 3.4 - (tv.pt || 0));
      this.shot('couch'); this.air('studio', 'fade', 0.5); this.gfx({ bug: 'news', ticker: true }); this.studioShot('wide');
      yield 0.8; this.studioShot('mid');
      yield* this.line('anchor', 'nw_a01');
    }
    if (at('news')) {
      { // item 1: the seagull
        this.gfx({ bug: 'news', ticker: true, lt: { h: t('nw_tv_h1'), s: t('nw_tv_s1') } }); this.studioShot('ots'); this.gfx({ ots: { p: 'cafe', cap: t('nw_tv_h1') } });
        yield* this.line('anchor', 'nw_a02', { keep: true });
        this.air('cafe', 'wipe'); yield 2.2; this.air('idkit', 'cut'); this.shot('tv', 3.5); yield 1.4;
        yield* this.joke(1);
      }
      
    }
    if (at('item2')) { // item 2: the couch record
      this.air('studio', 'wipe'); this.studioShot('ots'); this.gfx({ bug: 'news', ticker: true, lt: { h: t('nw_tv_h2'), s: t('nw_tv_s2') }, ots: { p: 'record', cap: t('nw_tv_h2') } });
      yield* this.line('anchor', 'nw_a03', { keep: true }); this.air('record', 'wipe'); yield 2.6;
      yield* this.joke(2); 
    }
    if (at('item3')) { // item 3: Sami Crypto's villa - the crew did that
      this.air('studio', 'wipe'); this.studioShot('ots'); this.gfx({ bug: 'news', ticker: true, lt: { h: t('nw_tv_h3'), s: t('nw_tv_s3') }, ots: { p: 'villa', cap: t('nw_tv_h3') } });
      yield* this.line('anchor', 'nw_a04', { keep: true }); this.air('villa', 'wipe'); yield 1.6;
      this.air('quote', 'wipe'); this.shot('wide', 4);
      for (const m of this.members) setTimeout(() => this.active && this.react(m.id, 'whistle', { d: 3.6 }), this.rnd() * 500);
      yield* this.line('all', 'nw_w3', { k: 1.2 }); yield* this.line('yoav', 'nw_y3');
      yield* this.joke(3); 
    }
    if (at('item4')) { // item 4: the weather
      this.air('studio', 'wipe'); this.studioShot('mid'); this.gfx({ bug: 'news', ticker: true, ots: null, lt: { h: t('nw_tv_h4'), s: t('nw_tv_s4') } });
      yield* this.line('anchor', 'nw_a05', { keep: true }); this.air('weather', 'wipe'); yield 2.2;
      yield* this.joke(4); 
    }
    if (at('breaking')) { // BREAKING: the chase, live from the chopper
      this.phase = 'breaking'; 
      this.air('bsting', 'cut'); this.gfx({ lt: null, ots: null, ticker: false, bug: null }); this.bed('breaking'); this.sfx('newsSting', () => this.synthSting(true));
      for (const m of this.members) { m.leanT = 0.8; this.lookAt(m.id, this.tvPoint(), 3); } this.shot('tv', 2.6);
      yield this.dbg.fast ? 0.1 : 2.4;
      this.air('studio', 'cut'); this.studioShot('close'); this.gfx({ bug: 'news', ticker: true, lt: { h: t('nw_tv_h5'), s: t('nw_tv_s5'), red: true } });
      yield* this.line('anchor', 'nw_a06');
      this.vPlay(7.0, 0.9); this.vVol(0.9, 0.4); yield () => this.vTime() > 7.05 || this.tv.vFail || this.dbg.fast; // frames flowing
      this.air('live', 'wipe', 0.45); this.gfx({ bug: 'live', chopper: true }); this.bed(null); this.shot('couch');
      yield 1.2; yield* this.line('dolev', 'nw_b01'); yield* this.line('nehorai', 'nw_b02'); this.vVol(1.25, 0.6); this.react('yoav', 'point', { d: 1.2 }); yo && (yo.zap = 1.2);
      yield* this.line('rep', 'nw_r01');
      yield* this.joke(5);
      yield* this.vUntil(13.0, 6); this.vPause();
      this.air('studio', 'cut'); this.studioShot('mid'); this.gfx({ bug: 'news', chopper: false });
      yield* this.line('anchor', 'nw_a07', { keep: true });
      
    }
    if (at('gefen')) { // the viewers' footage: the hoodie, the car... "זה גפן!"
      this.phase = 'breaking'; 
      this.vPlay(0.0, 1); this.vVol(1.0, 0.3); yield () => this.vTime() > 0.05 || this.tv.vFail || this.dbg.fast;
      this.air('live', 'cut'); this.gfx({ bug: 'live', chopper: false, viewers: true, lt: { h: t('nw_tv_h5'), s: t('nw_tv_s5'), red: true } }); this.subtitle(null);
      for (const m of this.members) m.leanT = 0.9;
      yield* this.vUntil(1.3, 3); this.shotReact('hadar', 2.4); yield* this.line('hadar', 'nw_g01', { gap: 0 });
      yield* this.vUntil(2.6, 3); this.shotReact('ido', 2.2); yield* this.line('ido', 'nw_g02', { gap: 0 });
      this.shot('tv', 3); yield* this.vUntil(4.2, 3); yield* this.line('hadar', 'nw_g03', { gap: 0 });
      yield* this.vUntil(5.0, 2.5); this.vPause(); yo && (yo.zap = 1.4); this.sfx('tvClick', () => this.synthClick());
      this.gfx({ pause: true, viewers: false }); this.freezeZoom(); for (const m of this.members) { m.leanT = 1.3; this.lookAt(m.id, this.tvPoint(), 6); }
      this.shot('freeze', 4.5); yield this.dbg.fast ? 0.1 : 2.2;
      this.member('dolev').standT = 1; this.react('dolev', 'point', { d: 3 });
      this.shot('wide', 3.2); yield* this.line('all', 'nw_g04', { k: 0.8 });
      for (const m of this.members) this.react(m.id, 'startle', { k: 0.6 });
      yield* this.line('nehorai', 'nw_g05'); yield* this.line('ido', 'nw_g06');
      this.member('dolev').standT = 0; this.shotReact('yoav', 3); yield* this.line('yoav', 'nw_g07');
    }
    if (at('call')) { // the phone call
      this.phase = 'call'; 
      this.tv.zoom = null; this.gfx({ pause: false, viewers: false, chopper: true, bug: 'live' }); this.vPlay(7.0, 1); this.vVol(0.25, 0.8); this.air('live', 'cut'); this.loopLive = true;
      if (HHud.setObjective) HHud.setObjective(t('nw_title'), [{ t: t('nw_o_call'), cur: true }]);
      for (const m of this.members) { m.leanT = 1.0; m.handOn = false; this.lookAt(m.id, yo || this.tvPoint(), 30); }
      if (yo) { yo.leanT = 0.9; yo.callPhone = true; yo.handOn = true; this.givePhone(yo); }
      this.shot('call'); this.phoneUI('dial'); yield 0.3;
      yield this.ringback(this.dbg.fast ? 0.2 : 4.2);
      this.phoneUI('talk'); this.callFx(true);
      yield* this.line('gefen', 'nw_c01'); yield* this.line('yoav', 'nw_c02'); yield* this.line('gefen', 'nw_c03');
      yield* this.line('hadar', 'nw_c04'); yield* this.line('gefen', 'nw_c05'); yield* this.line('dolev', 'nw_c06');
      for (const m of this.members) if (m.id !== 'dolev') this.react(m.id, 'laugh', { k: 0.6, d: 1.6 });
      yield* this.line('nehorai', 'nw_c07'); yield 0.3;
      this.shotReact('yoav', 5); yield* this.line('gefen', 'nw_c08', { k: 1.1 });
      yield* this.line('yoav', 'nw_c09', { gap: 0.6 });
      this.callFx(false); this.phoneUI('end'); this.sfx('phoneHangup', () => this.synthClick(0.6)); yield 1.2;
      S.done = true; this.phase = 'done';
      if (HHud.fade) { try { HHud.fade(1, 0.6); } catch (e) {} }
      yield 0.7;
      const cb = this.o && this.o.onDone, res = this.result(); this.phoneUI(null);
      if (cb) { try { cb(res); } catch (e) { console.error(e); } }
    }
  },
  zap(name, n, label) { const yo = this.member('yoav'); if (yo) { yo.zap = 1.1; } this.air(name, 'zap'); this.gfx({ osd: { n, name: label }, sub: null }); this.bed(name === 'sting' ? null : name); },
  studioShot(n) { this.sShotSet(n); }, // the studio camera (tv.sShot) - named for the script's sake
  freezeZoom() { const tv = this.tv; tv.zoom = { from: tv.vCrop.slice(), to: [0.03, 0.47, 0.44, 0.44], cur: tv.vCrop.slice(), k: 0, d: 1.8 }; },
  givePhone(m) { if (m.cig) { m.cig.visible = true; return; } const T = this.T; m.hand = m.hand || 'remote'; const g = new T.Group(); const b = new T.Mesh(new T.BoxGeometry(0.074, 0.156, 0.008), this.own(new T.MeshStandardMaterial({ color: 0x0c0c0e, roughness: 0.2 }))); const sc = new T.Mesh(new T.PlaneGeometry(0.068, 0.146), this.own(new T.MeshBasicMaterial({ color: new T.Color(0.9, 1.0, 1.1) }))); sc.rotation.y = Math.PI; sc.position.z = -0.0045; g.add(b, sc); g.position.y = 0.02;
    const s = m.rig.cig; for (const ch of s.children) { ch.userData.nwHid = ch.visible; ch.visible = false; } g.userData.nwProp = true; s.add(g); s.visible = true; m.cig = s; m.torch && (m.torch.visible = false); m.hand = 'phone'; m.handW = 1; },

  /* ======================================================================= the camera: a handheld over the couch (free look), reaction
     close-ups, the push-in on the TV, the freeze; cuts like an edit, slow dollies inside a shot, depth of field through HReal.cine */
  shot(name, dur, o) {
    const cm = this.cam; if (!cm) return; o = o || {};
    if (cm.shot === name && !o.force) { cm.dur = dur || 0; cm.t = Math.min(cm.t, 0.5); return; }
    cm.shot = name; cm.t = 0; cm.dur = dur || 0; cm.ease = name === 'freeze' ? 2.0 : 0; cm.cut = !cm.ease; cm.sYaw = cm.sPitch = 0;
    this.dofFor(name);
  },
  shotReact(id, dur) { if (this.member(id)) this.shot('react:' + id, dur || 2.5); },
  dofFor(name) {
    if (!(window.HReal && HReal.on && HReal.cine)) return; const m = name.indexOf('react:') === 0 && this.member(name.slice(6));
    let dof;
    if (m) dof = { focus: m.rig.bones[3], range: 0.35, max: 1.0 };
    else if (name === 'freeze' || name === 'tv') dof = { focus: this.tv.screen, range: 0.9, max: 0.7 };
    else if (name === 'wide') dof = { focus: (this.member('yoav') || this.members[0]).rig.bones[3], range: 1.6, max: 0.6 };
    else if (name === 'call') dof = { focus: (this.member('yoav') || this.members[0]).rig.bones[3], range: 0.9, max: 0.8 };
    else dof = { focus: this.tv.screen, range: 2.2, max: 0.45 };
    try { HReal.cine({ dof, shake: m ? 0.35 : name === 'freeze' ? 0.1 : 0.2, ease: 0.6 }); } catch (e) {}
  },
  pose(name, P, L) { // -> fov; P = camera position, L = look target
    const tt = this.S.time, cm = this.cam, k = cm.t;
    if (cm.dbg) { P.fromArray(cm.dbg.p); L.fromArray(cm.dbg.l); return cm.dbg.fov || 50; }
    if (name.indexOf('react:') === 0) { const m = this.member(name.slice(6)); if (m) { const h = this.headPos(m, L), tvp = this.tvPoint(), d = this._v3.subVectors(tvp, h).setY(0).normalize();
      P.copy(h).addScaledVector(d, 1.75 - Math.min(1, k / 6) * 0.12).add(this._v.set(-d.z, 0, d.x).multiplyScalar(0.3)); P.y += 0.08; L.y -= 0.12; return 34; } }
    switch (name) {
      case 'wide': P.set(-2.15 + k * 0.02, 1.58, -2.42); L.set(0.45, 0.86, 1.05); return 50;
      case 'tv': { const u = Math.min(1, k / 8); P.set(0.22 - u * 0.1, 1.3, 0.25 - u * 0.5); L.set(0, 1.25, -2.9); return 40; }
      case 'freeze': { const u = Math.min(1, k / 5), e = u * u * (3 - 2 * u); P.set(0.06, 1.28, -1.05 + (1 - e) * 0.6); L.set(0, 1.27, -2.9); return 38; }
      case 'call': P.set(0.6 - k * 0.01, 1.2, -0.6 + Math.min(0.25, k * 0.02)); L.set(-0.05, 0.98, 1.05); return 46;
      default: P.set(0.58 + Math.sin(tt * 0.13) * 0.015, 1.52 + Math.sin(tt * 0.21) * 0.008, 2.62); L.set(-0.12, 0.98, -2.9); return 48; // 'couch'
    }
  },
  camera(dt, c, mouse) {
    const cm = this.cam, T = this.T; if (!cm) return;
    cm.t += dt;
    if (cm.dur && cm.t > cm.dur) { this.shot('couch'); }
    // look around: mouse drag (desktop) or a finger on our tap layer (touch)
    let dx = 0, dy = 0; if (mouse && mouse.drag && (mouse.dx || mouse.dy)) { dx += mouse.dx; dy += mouse.dy; } if (mouse) { mouse.dx = 0; mouse.dy = 0; }
    if (this._drag) { dx += this._drag.dx; dy += this._drag.dy; this._drag.dx = this._drag.dy = 0; }
    const free = cm.shot === 'couch';
    if (free) { cm.yaw = HX.clamp(cm.yaw - dx * 0.0028, -1.15, 1.15); cm.pitch = HX.clamp(cm.pitch - dy * 0.0024, -0.5, 0.35); }
    else { cm.sYaw = HX.clamp(cm.sYaw - dx * 0.0015, -0.14, 0.14); cm.sPitch = HX.clamp(cm.sPitch - dy * 0.0015, -0.1, 0.1); if (!dx && !dy) { cm.sYaw *= Math.pow(0.25, dt); cm.sPitch *= Math.pow(0.25, dt); } }
    const P = cm.p, L = cm.l; let fov = this.pose(cm.shot, P, L);
    // aim: rotate the look direction by the player's yaw/pitch
    const yaw = free ? cm.yaw : cm.sYaw, pit = free ? cm.pitch : cm.sPitch, d = this._v.subVectors(L, P), len = d.length(); d.normalize();
    const e = new T.Euler(pit, yaw, 0, 'YXZ'), q0 = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, -1), d), q1 = new T.Quaternion().setFromEuler(e);
    d.set(0, 0, -1).applyQuaternion(q0.multiply(q1)); L.copy(P).addScaledVector(d, len);
    if (cm.cut || !cm.init) { cm.cp.copy(P); cm.cl.copy(L); cm.cf = fov; cm.cut = false; cm.init = true; }
    else { const k = cm.ease ? 1 - Math.exp(-dt * 3 / cm.ease) : 1 - Math.exp(-dt * 12); cm.cp.lerp(P, k); cm.cl.lerp(L, k); cm.cf += (fov - cm.cf) * k; }
    c.position.copy(cm.cp); c.up.set(0, 1, 0); c.lookAt(cm.cl); c.fov = cm.cf; c.near = 0.05; c.far = 120; c.updateProjectionMatrix(); c.updateMatrixWorld();
    // the haze needs this frame's camera
    this.shaftPass();
    if (this.dust) this.dust.material.uniforms.uPx.value = this.H.H * 0.0055;
  },

  /* ======================================================================= the DOM: subtitles with portraits, joke cards, the laugh count,
     Yoav's phone (a real call screen), a skip button, the tap layer (tap = next, drag = look) */
  ui() {
    if (!document.getElementById('nw-style')) { const st = document.createElement('style'); st.id = 'nw-style'; st.textContent = this.CSS; document.head.appendChild(st); }
    const root = document.createElement('div'); root.id = 'nw-ui';
    const f = this.FACES.gefen, fx = 0;
    const ic = { mute: '<svg viewBox="0 0 24 24"><path d="M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zm-7 9h2a5 5 0 0 0 10 0h2a7 7 0 0 1-6 6.9V21h-2v-2.1A7 7 0 0 1 5 12z"/></svg>',
      keys: '<svg viewBox="0 0 24 24"><g>' + [0, 1, 2].map(r => [0, 1, 2].map(c => `<circle cx="${6 + c * 6}" cy="${5 + r * 6}" r="2"/>`).join('')).join('') + '<circle cx="12" cy="23" r="2"/></g></svg>',
      spk: '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4zM16 8a5 5 0 0 1 0 8M18.5 5.5a9 9 0 0 1 0 13" stroke="currentColor" stroke-width="2" fill="none"/><path d="M4 9h4l5-4v14l-5-4H4z"/></svg>',
      add: '<svg viewBox="0 0 24 24"><path d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z"/></svg>', video: '<svg viewBox="0 0 24 24"><path d="M3 7h12v10H3zM16 10l5-3v10l-5-3z"/></svg>',
      con: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 4-6 8-6s8 2 8 6z"/></svg>', end: '<svg viewBox="0 0 24 24"><path d="M3 14c5-5 13-5 18 0l-2.5 2.5-3-1.5v-2.5c-2.3-.8-4.7-.8-7 0V15l-3 1.5z"/></svg>' };
    const btn = (k, lab, on) => `<div class="b${on ? ' on' : ''}"><i>${ic[k]}</i><span>${t(lab)}</span></div>`;
    root.innerHTML = `<div class="nw-tap"></div><div class="nw-vig"></div><div class="nw-lb top"></div><div class="nw-lb bot"></div>
      <div class="nw-score"><b>${t('nw_laughs')}</b><span>0</span><em></em></div>
      <div class="nw-sub"><i class="pf"></i><div><b></b><span></span></div></div>
      <div class="nw-choice"></div>
      <div class="nw-phone"><div class="scr"><div class="bg" style="--img:url(assets/${f[0]}.jpg)"></div><div class="sb"><span class="tm">18:34</span><span class="ic">▴ ▮▮▮ ▰</span></div>
        <div class="who"><i class="av" style="--img:url(assets/${f[0]}.jpg);--fx:${fx}%;--fs:${f[2] * 100}%"></i><b>${this.nameOf('gefen')}</b><small class="st">${t('nw_ph_calling')}</small><small class="mob">${t('nw_ph_mobile')}</small></div>
        <div class="wave"><s></s><s></s><s></s><s></s><s></s><s></s><s></s></div>
        <div class="grid">${btn('mute', 'nw_ph_mute')}${btn('keys', 'nw_ph_keys')}${btn('spk', 'nw_ph_spk', true)}${btn('add', 'nw_ph_add')}${btn('video', 'nw_ph_video')}${btn('con', 'nw_ph_contacts')}</div>
        <div class="endb">${ic.end}</div><div class="home"></div></div></div>
      <button class="nw-skip">${t('nw_skip')}</button>`;
    const host = HHud.el || this.H.stage || document.body; host.insertBefore(root, host.firstChild);
    const q = s => root.querySelector(s);
    this.$ = { root, tap: q('.nw-tap'), sub: q('.nw-sub'), subP: q('.nw-sub .pf'), subN: q('.nw-sub b'), subT: q('.nw-sub span'), choice: q('.nw-choice'), score: q('.nw-score'), scoreN: q('.nw-score span'), scoreE: q('.nw-score em'),
      phone: q('.nw-phone'), pst: q('.nw-phone .st'), skip: q('.nw-skip'), lb: [q('.nw-lb.top'), q('.nw-lb.bot')] };
    // input: tap / click = next line, drag = look around, keys 1-3 pick, E / space / enter = next
    const tap = this.$.tap; let down = null;
    this._drag = { dx: 0, dy: 0 };
    tap.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId, moved: 0 }; try { tap.setPointerCapture(e.pointerId); } catch (er) {} });
    tap.addEventListener('pointermove', e => { if (!down || e.pointerId !== down.id) return; const dx = e.clientX - (down.lx || down.x), dy = e.clientY - (down.ly || down.y); down.lx = e.clientX; down.ly = e.clientY; down.moved += Math.abs(dx) + Math.abs(dy); this._drag.dx += dx * 1.4; this._drag.dy += dy * 1.4; });
    const up = e => { if (!down) return; const quick = performance.now() - down.t < 350 && down.moved < 12; down = null; if (quick) this.advance(); };
    tap.addEventListener('pointerup', up); tap.addEventListener('pointercancel', () => { down = null; });
    this.$.skip.addEventListener('click', e => { e.stopPropagation(); this.advance(); });
    this._key = e => { if (!this.active || this.H.paused) return; const k = e.code;
      if (k === 'KeyE' || k === 'Space' || k === 'Enter') { this.advance(); e.preventDefault(); }
      else if (k === 'Digit1' || k === 'Numpad1') this.pick(0); else if (k === 'Digit2' || k === 'Numpad2') this.pick(1); else if (k === 'Digit3' || k === 'Numpad3') this.pick(2); };
    window.addEventListener('keydown', this._key);
    this.$.choice.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) { e.stopPropagation(); this.pick(+b.dataset.c); } });
  },
  uiOff() { if (this._key) window.removeEventListener('keydown', this._key); this._key = null; },
  face(id) { const f = this.FACES[id]; if (!f) return null; return { img: `url(assets/${f[0]}.jpg)`, fx: (f[2] > 1 ? f[1] / (f[2] - 1) * 100 : 0) + '%', fs: f[2] * 100 + '%' }; },
  subtitle(who, txt, o) {
    const $ = this.$; if (!$) return; if (!who) { $.sub.classList.remove('on'); return; }
    const acc = this.ACC[who] || '#fff', f = this.face(who === 'all' ? 'yoav' : who), p = $.subP;
    $.sub.style.setProperty('--ac', acc); $.sub.dataset.k = who === 'anchor' || who === 'rep' || who === 'tv' ? 'tv' : who === 'gefen' ? 'ph' : who === 'all' ? 'all' : '';
    if (f && who !== 'all') { p.style.setProperty('--img', f.img); p.style.setProperty('--fx', f.fx); p.style.setProperty('--fs', f.fs); } else p.style.setProperty('--img', 'none');
    $.subN.textContent = this.nameOf(who); $.subT.textContent = txt; $.sub.classList.add('on');
  },
  choiceUI(J) {
    const $ = this.$; if (!$) return; if (!J) { $.choice.classList.remove('on'); $.root.classList.remove('choosing'); $.choice.innerHTML = ''; return; }
    $.choice.innerHTML = J.opts.map((o, i) => { const f = this.face(o[0]); return `<button data-c="${i}" style="--ac:${this.ACC[o[0]]};--img:${f.img};--fx:${f.fx};--fs:${f.fs}"><kbd>${i + 1}</kbd><i class="pf"></i><div><b>${this.nameOf(o[0])}</b><span>${t(o[1])}</span></div></button>`; }).join('');
    $.choice.classList.add('on'); $.root.classList.add('choosing'); this.sfx('uiPop', null);
  },
  scoreUI(landed) { const $ = this.$; if (!$) return; $.scoreN.textContent = this.S.landed; $.scoreE.textContent = landed ? t('nw_landed') : t('nw_flop'); $.score.classList.remove('pop', 'flop'); void $.score.offsetWidth; $.score.classList.add(landed ? 'pop' : 'flop'); },
  phoneUI(st) {
    const $ = this.$; if (!$) return; const ph = $.phone;
    if (!st) { ph.classList.remove('on'); return; }
    ph.classList.add('on'); ph.dataset.st = st;
    if (st === 'dial') { $.pst.textContent = t('nw_ph_calling'); this._callT0 = null; }
    if (st === 'talk') { this._callT0 = this.S.time; }
    if (st === 'end') { $.pst.textContent = t('nw_ph_ended'); this._callT0 = null; }
  },
  uiTick(dt) {
    if (window.Input && Input.touchMode !== this._tm) { this._tm = Input.touchMode; if (HHud.help) HHud.help(this._tm ? t('nw_helpT') : t('nw_help')); }
    const $ = this.$; if (!$) return;
    if (this._callT0 !== null && this._callT0 !== undefined) { const s = Math.floor(this.S.time - this._callT0), v = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; if ($.pst.textContent !== v) $.pst.textContent = v; }
    const lb = this.cam && (this.cam.shot === 'freeze' || this.cam.shot.indexOf('react:') === 0 || this.cam.shot === 'tv') ? 1 : 0; if (this._lbOn !== lb) { this._lbOn = lb; $.root.classList.toggle('cine', !!lb); }
    $.score.classList.toggle('show', this.phase === 'news' || this.phase === 'breaking' || this.S.landed > 0);
    $.skip.classList.toggle('show', !!this.gen && this.phase !== 'done');
  },
  touchButtons() { return []; },
  CSS: `
  #nw-ui { position:absolute; inset:0; pointer-events:none; font-family: var(--body, "Rubik", system-ui); color:#fff; z-index:2; }
  #nw-ui .nw-tap { position:absolute; inset:0; pointer-events:auto; touch-action:none; }
  #nw-ui .nw-vig { position:absolute; inset:0; background: radial-gradient(ellipse 85% 80% at 50% 50%, rgba(0,0,0,0) 60%, rgba(8,4,2,.35) 100%); }
  #nw-ui .nw-lb { position:absolute; left:0; right:0; height:0; background:#000; transition: height .6s cubic-bezier(.4,0,.2,1); }
  #nw-ui .nw-lb.top { top:0; } #nw-ui .nw-lb.bot { bottom:0; }
  #nw-ui.cine .nw-lb { height:7.5vh; }
  #nw-ui .pf { width:44px; height:44px; border-radius:50%; flex:none; background: #223 var(--img) var(--fx,0%) 0% / var(--fs,300%) 100% no-repeat; box-shadow: 0 0 0 2px var(--ac,#fff); display:block; }
  #nw-ui .nw-sub { position:absolute; left:50%; bottom:11vh; transform: translateX(-50%) translateY(8px); max-width:70%; display:flex; align-items:center; gap:12px; padding:10px 18px 10px 10px; border-radius:16px;
    background: linear-gradient(90deg, rgba(8,8,14,.8), rgba(8,8,14,.6)); border:1px solid color-mix(in srgb, var(--ac,#fff) 35%, transparent); opacity:0; transition: opacity .18s, transform .18s; }
  [dir="rtl"] #nw-ui .nw-sub { padding:10px 10px 10px 18px; }
  #nw-ui .nw-sub.on { opacity:1; transform: translateX(-50%); }
  #nw-ui .nw-sub .pf { width:50px; height:50px; }
  #nw-ui .nw-sub[data-k="tv"] .pf { background: #0c1a3a; box-shadow: 0 0 0 2px var(--ac); position:relative; }
  #nw-ui .nw-sub[data-k="tv"] .pf::after { content:''; position:absolute; inset:13px 10px 15px; border:2px solid #fff; border-radius:3px; box-shadow: 0 9px 0 -7px #fff; }
  #nw-ui .nw-sub[data-k="ph"] .pf { position:relative; } #nw-ui .nw-sub[data-k="ph"] .pf::after { content:'☏'; position:absolute; right:-6px; bottom:-6px; width:20px; height:20px; border-radius:50%; background:#2bd36b; color:#fff; font:700 13px/20px system-ui; text-align:center; }
  #nw-ui .nw-sub[data-k="all"] .pf { background: radial-gradient(circle at 35% 40%, #ffd23f 0 18%, transparent 19%), radial-gradient(circle at 65% 40%, #5cf2a8 0 18%, transparent 19%), radial-gradient(circle at 50% 70%, #4da3ff 0 18%, transparent 19%), #223; }
  #nw-ui .nw-sub b { display:block; font: 800 13px/1.1 var(--body, system-ui); color: var(--ac,#fff); letter-spacing:.4px; margin-bottom:3px; }
  #nw-ui .nw-sub span { display:block; font: 600 20px/1.35 var(--body, system-ui); text-shadow: 0 2px 4px #000; }
  #nw-ui .nw-choice { position:absolute; left:50%; bottom:24vh; transform: translateX(-50%); display:none; gap:12px; pointer-events:auto; width:min(980px, 92%); justify-content:center; }
  #nw-ui .nw-choice.on { display:flex; animation: nwIn .28s ease-out; }
  @keyframes nwIn { from { opacity:0; transform: translateX(-50%) translateY(14px); } to { opacity:1; transform: translateX(-50%); } }
  #nw-ui .nw-choice button { flex:1 1 0; max-width:320px; display:flex; align-items:flex-start; gap:10px; text-align:start; padding:12px 12px; border-radius:14px; cursor:pointer; color:#fff;
    background: linear-gradient(180deg, rgba(16,16,26,.88), rgba(10,10,18,.8)); border:1px solid color-mix(in srgb, var(--ac) 55%, transparent); box-shadow: 0 8px 24px rgba(0,0,0,.35); font:inherit; transition: transform .12s, border-color .12s; }
  #nw-ui .nw-choice button:hover { transform: translateY(-3px); border-color: var(--ac); }
  #nw-ui .nw-choice kbd { flex:none; width:22px; height:22px; border-radius:6px; background: var(--ac); color:#111; font: 800 13px/22px "JetBrains Mono", monospace; text-align:center; }
  #nw-ui .nw-choice b { display:block; font: 800 13px/1.1 var(--body); color: var(--ac); margin-bottom:4px; }
  #nw-ui .nw-choice span { display:block; font: 500 15.5px/1.35 var(--body); }
  #nw-ui .nw-score { position:absolute; top:58px; left:14px; display:flex; align-items:center; gap:8px; padding:6px 12px; border-radius:12px; background: rgba(8,8,14,.6); opacity:0; transition: opacity .3s; }
  #nw-ui .nw-score.show { opacity:1; }
  #nw-ui .nw-score b { font: 700 12px/1 var(--body); letter-spacing:.5px; color:#ffd23f; } #nw-ui .nw-score span { font: 800 20px/1 "JetBrains Mono", monospace; }
  #nw-ui .nw-score em { font: 600 12px/1 var(--body); font-style:normal; opacity:0; }
  #nw-ui .nw-score.pop em { color:#5cf2a8; animation: nwFade 2.2s; } #nw-ui .nw-score.flop em { color:#ff8a5c; animation: nwFade 2.2s; }
  #nw-ui .nw-score.pop span { animation: nwBump .5s; }
  @keyframes nwFade { 0% { opacity:0; } 10%, 70% { opacity:1; } 100% { opacity:0; } } @keyframes nwBump { 40% { transform: scale(1.5); color:#5cf2a8; } }
  #nw-ui .nw-skip { position:absolute; bottom:14px; inset-inline-end:16px; pointer-events:auto; padding:7px 14px; border-radius:10px; border:1px solid rgba(255,255,255,.25); background: rgba(8,8,14,.55); color:#fff; font: 600 13px/1 var(--body); cursor:pointer; opacity:0; transition: opacity .3s; }
  #nw-ui .nw-skip.show { opacity:.75; } #nw-ui .nw-skip:hover { opacity:1; }
  /* the phone: a modern handset, Yoav's call screen */
  #nw-ui .nw-phone { position:absolute; top:50%; inset-inline-start:5%; width:250px; height:520px; transform: translateY(-50%) translateX(-40px) rotate(-3deg); opacity:0; transition: opacity .45s, transform .45s cubic-bezier(.2,.8,.2,1);
    border-radius:42px; padding:9px; background: linear-gradient(145deg, #3a3d44, #121316 40%, #2a2c31); box-shadow: 0 30px 60px rgba(0,0,0,.55), inset 0 0 0 1.5px rgba(255,255,255,.12); }
  [dir="rtl"] #nw-ui .nw-phone { transform: translateY(-50%) translateX(40px) rotate(3deg); }
  #nw-ui .nw-phone.on { opacity:1; transform: translateY(-50%) rotate(-2deg); } [dir="rtl"] #nw-ui .nw-phone.on { transform: translateY(-50%) rotate(2deg); }
  #nw-ui .nw-phone .scr { position:relative; width:100%; height:100%; border-radius:34px; overflow:hidden; background:#0b0c10; }
  #nw-ui .nw-phone .bg { position:absolute; inset:-30px; background: var(--img) center/cover; filter: blur(22px) brightness(.55) saturate(1.2); transform: scale(1.2); }
  #nw-ui .nw-phone .scr::before { content:''; position:absolute; top:9px; left:50%; width:84px; height:24px; margin-left:-42px; border-radius:14px; background:#000; z-index:3; }
  #nw-ui .nw-phone .sb { position:absolute; top:12px; left:22px; right:22px; display:flex; justify-content:space-between; font: 600 12px/1 system-ui; z-index:2; direction:ltr; }
  #nw-ui .nw-phone .who { position:absolute; top:70px; left:0; right:0; text-align:center; z-index:2; }
  #nw-ui .nw-phone .av { display:block; width:92px; height:92px; margin:0 auto 12px; border-radius:50%; background: #223 var(--img) var(--fx) 0% / var(--fs) 100% no-repeat; box-shadow: 0 0 0 3px rgba(255,255,255,.15); }
  #nw-ui .nw-phone[data-st="dial"] .av { animation: nwRing 1.2s ease-in-out infinite; }
  @keyframes nwRing { 50% { box-shadow: 0 0 0 10px rgba(255,255,255,.06), 0 0 0 3px rgba(255,255,255,.2); } }
  #nw-ui .nw-phone .who b { display:block; font: 600 26px/1.1 var(--body); }
  #nw-ui .nw-phone .who small { display:block; margin-top:6px; font: 500 14px/1 var(--body); opacity:.75; } #nw-ui .nw-phone .who .st { font-family: "JetBrains Mono", var(--body); }
  #nw-ui .nw-phone .wave { position:absolute; top:255px; left:0; right:0; display:flex; justify-content:center; gap:4px; height:26px; align-items:center; z-index:2; opacity:0; transition: opacity .3s; }
  #nw-ui .nw-phone[data-st="talk"] .wave { opacity:.8; }
  #nw-ui .nw-phone .wave s { width:4px; border-radius:2px; background:#fff; height:6px; animation: nwWave .9s ease-in-out infinite; } #nw-ui .nw-phone .wave s:nth-child(2n) { animation-delay:-.3s; } #nw-ui .nw-phone .wave s:nth-child(3n) { animation-delay:-.6s; }
  @keyframes nwWave { 50% { height:22px; } }
  #nw-ui .nw-phone .grid { position:absolute; bottom:118px; left:16px; right:16px; display:grid; grid-template-columns: repeat(3, 1fr); gap:14px 8px; z-index:2; }
  #nw-ui .nw-phone .grid .b { text-align:center; } #nw-ui .nw-phone .grid i { display:block; width:54px; height:54px; margin:0 auto 5px; border-radius:50%; background: rgba(255,255,255,.16); backdrop-filter: blur(6px); }
  #nw-ui .nw-phone .grid .on i { background:#fff; color:#111; } #nw-ui .nw-phone .grid svg { width:26px; height:26px; margin-top:14px; fill: currentColor; } #nw-ui .nw-phone .grid .on svg { fill:#111; }
  #nw-ui .nw-phone .grid span { font: 500 11px/1 var(--body); opacity:.85; }
  #nw-ui .nw-phone .endb { position:absolute; bottom:40px; left:50%; width:62px; height:62px; margin-left:-31px; border-radius:50%; background:#ff3b30; z-index:2; display:flex; align-items:center; justify-content:center; }
  #nw-ui .nw-phone .endb svg { width:32px; height:32px; fill:#fff; }
  #nw-ui .nw-phone .home { position:absolute; bottom:9px; left:50%; width:110px; height:4px; margin-left:-55px; border-radius:2px; background: rgba(255,255,255,.7); z-index:2; }
  #nw-ui .nw-phone[data-st="end"] .scr { filter: brightness(.6); }
  #stage.compact #nw-ui .nw-sub { bottom:20vh; max-width:86%; padding:6px 12px 6px 6px; } #stage.compact #nw-ui .nw-sub span { font-size:15px; } #stage.compact #nw-ui .nw-sub .pf { width:38px; height:38px; }
  #stage.compact #nw-ui .nw-choice { bottom:30px; gap:6px; width:96%; } #stage.compact #nw-ui.choosing .nw-sub { bottom: calc(30px + 62px); } #stage.compact #nw-ui .nw-score { top:50px; left:10px; padding:4px 9px; } #stage.compact #nw-ui .nw-lb { display:none; } #stage.compact #nw-ui .nw-choice button { padding:7px 8px; gap:6px; } #stage.compact #nw-ui .nw-choice .pf { width:30px; height:30px; } #stage.compact #nw-ui .nw-choice span { font-size:12.5px; }
  #stage.compact #nw-ui .nw-phone { width:150px; height:310px; border-radius:28px; padding:6px; inset-inline-start:3%; } #stage.compact #nw-ui .nw-phone .scr { border-radius:23px; }
  #stage.compact #nw-ui .nw-phone .who { top:40px; } #stage.compact #nw-ui .nw-phone .av { width:56px; height:56px; margin-bottom:6px; } #stage.compact #nw-ui .nw-phone .who b { font-size:17px; } #stage.compact #nw-ui .nw-phone .who small { font-size:11px; margin-top:3px; }
  #stage.compact #nw-ui .nw-phone .wave { top:150px; } #stage.compact #nw-ui .nw-phone .grid { bottom:70px; gap:6px 4px; left:8px; right:8px; } #stage.compact #nw-ui .nw-phone .grid i { width:32px; height:32px; } #stage.compact #nw-ui .nw-phone .grid svg { width:16px; height:16px; margin-top:8px; } #stage.compact #nw-ui .nw-phone .grid span { font-size:8px; }
  #stage.compact #nw-ui .nw-phone .endb { width:40px; height:40px; margin-left:-20px; bottom:20px; } #stage.compact #nw-ui .nw-phone .endb svg { width:22px; height:22px; } #stage.compact #nw-ui .nw-phone .scr::before { width:50px; height:14px; margin-left:-25px; top:6px; }
  `,

  /* ======================================================================= the frame */
  update(dt) {
    if (!this.active || !this.S) return; dt = Math.min(dt || 0.016, 0.1); const S = this.S; S.time += dt;
    this.step(dt);
    this.peopleUpdate(dt); this.pillowUpdate(dt); this.hoseUpdate(); this.smokeUpdate(dt); this.roomLife(dt);
    if (this.loopLive && this.tv && this.tv.vPlaying && this.vTime() > 13.1) this.vPlay(7.0, 1);
    this.tvUpdate(dt); this.lightTick(dt); this.uiTick(dt); this.audioTick(dt);
    if (this._probeT > 0) { this._probeT -= dt; if (this._probeT <= 0 && this._hr && HReal.room) { try { this._room = HReal.room(this.scene, { probe: new this.T.Vector3(0.1, 1.35, 0.3), intensity: 0.45, size: 7 }); } catch (e) { console.error(e); } } }
  },
  lightTick(dt) {
    const tv = this.tv, L = this.tvLight; if (!tv || !L) return;
    const on = tv.on && tv.A && tv.A !== 'black', lum = on ? (tv.tLum !== undefined ? tv.tLum : 0.15) : 0, c = tv.tCol || [0.6, 0.7, 1];
    const k = 1 - Math.exp(-dt * 10); tv.lum += (lum - tv.lum) * k;
    tv.col.r += (c[0] - tv.col.r) * k; tv.col.g += (c[1] - tv.col.g) * k; tv.col.b += (c[2] - tv.col.b) * k;
    L.color.setRGB(tv.col.r * 0.9 + 0.1, tv.col.g * 0.9 + 0.1, tv.col.b * 0.9 + 0.1); L.intensity = on ? 0.25 + Math.min(1.6, tv.lum * 5.5) : 0;
    if (tv.led) tv.led.visible = !on;
    // the sun goes down while they watch: a little lower, warmer, dimmer
    const s = Math.min(1, this.S.time / 360), sun = this.sun; if (sun) { sun.intensity = (3.6 - s * 0.9) * (this.sunK || 1); sun.color.setRGB(1.0, 0.62 - s * 0.08, 0.38 - s * 0.1); }
    if (this.shafts) { this.shafts.k = 1 - s * 0.25; this.shafts.mat.uniforms.uCol.value.setRGB(1, 0.6 - s * 0.06, 0.32 - s * 0.08); }
  },
  pauseCheck() { // the game's pause menu: freeze the clip + the beds
    const p = !!(this.H && this.H.paused), tv = this.tv; if (p === this._paused) return; this._paused = p;
    if (tv && tv.video) { try { if (p && !tv.video.paused) { tv.video.pause(); this._vWas = true; } else if (!p && this._vWas) { this._vWas = false; const r = tv.video.play(); if (r && r.catch) r.catch(() => {}); } } catch (e) {} }
    if (this.au && this.au.ac) { try { const g = this.au.mix.gain; g.setTargetAtTime(p ? 0 : 1, this.au.ac.currentTime, 0.05); } catch (e) {} }
  },

  /* ======================================================================= sound: the room's own (voices, laughs, the pillow), the TV's speakers
     (channel beds, the anchor, the clip), the phone (a band-limited line, sirens behind him). HAudio's named sfx win when they exist. */
  audioStart() {
    if (window.HAudio) { try { if (HAudio.music) HAudio.music(null); if (HAudio.ambience) HAudio.ambience(0.22, { apartment: 1, rain: 0 }); } catch (e) {} }
    const ac = window.AudioSys && AudioSys.ctx; if (!ac) { this.au = null; return; }
    try {
      const out = AudioSys.sfxBus || AudioSys.master || ac.destination, mix = ac.createGain(); mix.gain.value = 1; mix.connect(out);
      const tvIn = ac.createGain(), hp = ac.createBiquadFilter(), pk = ac.createBiquadFilter(), lp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 150; pk.type = 'peaking'; pk.frequency.value = 2600; pk.gain.value = 4; lp.type = 'lowpass'; lp.frequency.value = 7000;
      tvIn.connect(hp); hp.connect(pk); pk.connect(lp); lp.connect(mix); tvIn.gain.value = 0.9;
      const room = ac.createGain(); room.gain.value = 1; room.connect(mix);
      const ph = ac.createGain(), bp1 = ac.createBiquadFilter(), bp2 = ac.createBiquadFilter(), ws = ac.createWaveShaper(); bp1.type = 'highpass'; bp1.frequency.value = 320; bp2.type = 'lowpass'; bp2.frequency.value = 3300;
      const cur = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 128 - 1; cur[i] = Math.tanh(x * 2.2); } ws.curve = cur; ph.connect(bp1); bp1.connect(bp2); bp2.connect(ws); ws.connect(mix); ph.gain.value = 1.1;
      const nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
      this.au = { ac, mix, tv: tvIn, room, ph, noise: nb, bed: null, bedT: 0, step: 0, live: [] };
    } catch (e) { console.error(e); this.au = null; }
  },
  audioStop() {
    const au = this.au; this.au = null;
    if (au) { try { const t0 = au.ac.currentTime; au.mix.gain.setTargetAtTime(0, t0, 0.04); setTimeout(() => { try { au.mix.disconnect(); for (const n of au.live) { try { n.stop(); } catch (e) {} } } catch (e) {} }, 300); } catch (e) {} }
    const tv = this.tv; if (tv && tv.vNodes) { try { tv.vNodes.forEach(n => n.disconnect()); } catch (e) {} }
    if (window.HAudio && HAudio.ambience) { try { HAudio.ambience(0); } catch (e) {} }
  },
  // one enveloped note: osc type, freq (or [f0, f1] glide), start offset, length, peak, bus, filter {type, f, q}
  tone(type, f, at, len, peak, bus, flt) {
    const au = this.au; if (!au) return; const ac = au.ac, t0 = ac.currentTime + (at || 0), o = ac.createOscillator(), g = ac.createGain();
    o.type = type; if (Array.isArray(f)) { o.frequency.setValueAtTime(f[0], t0); o.frequency.exponentialRampToValueAtTime(Math.max(20, f[1]), t0 + len); } else o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(peak, t0 + Math.min(0.02, len * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
    let n = o; if (flt) { const b = ac.createBiquadFilter(); b.type = flt.type; b.frequency.value = flt.f; b.Q.value = flt.q || 1; o.connect(b); n = b; }
    n.connect(g); g.connect(bus || au.room); o.start(t0); o.stop(t0 + len + 0.05); return o;
  },
  hiss(at, len, peak, bus, flt, sweep) {
    const au = this.au; if (!au) return; const ac = au.ac, t0 = ac.currentTime + (at || 0), s = ac.createBufferSource(), g = ac.createGain(), b = ac.createBiquadFilter();
    s.buffer = au.noise; s.loop = true; b.type = flt ? flt.type : 'bandpass'; b.frequency.value = flt ? flt.f : 1200; b.Q.value = flt ? flt.q || 0.8 : 0.8;
    if (sweep) { b.frequency.setValueAtTime(sweep[0], t0); b.frequency.exponentialRampToValueAtTime(sweep[1], t0 + len * 0.5); b.frequency.exponentialRampToValueAtTime(sweep[2] || sweep[0], t0 + len); }
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(peak, t0 + Math.min(0.03, len * 0.3)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
    s.connect(b); b.connect(g); g.connect(bus || au.room); s.start(t0, Math.random()); s.stop(t0 + len + 0.05); return s;
  },
  VOX: { yoav: 118, hadar: 212, ido: 134, nehorai: 102, dolev: 124, anchor: 208, rep: 142, narr: 92, gefen: 126 },
  // speech you can't quite make out: voiced syllables through two formants, a consonant hiss now and then
  voice(who, dur, via, vol) {
    const au = this.au; if (!au || this.dbg.fast) return; const ac = au.ac, f0 = this.VOX[who] || 120, bus = via === 'tv' ? au.tv : via === 'phone' ? au.ph : au.room;
    const F1 = [320, 520, 700, 450, 600], F2 = [900, 1250, 1700, 2100, 1100]; let at = 0.02; const end = dur * 0.92, pk = (vol || 1) * (via === 'room' ? 0.05 : 0.065);
    while (at < end) {
      const len = 0.07 + Math.random() * 0.11, f = f0 * (0.92 + Math.random() * 0.22), t0 = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(), a = ac.createBiquadFilter(), b = ac.createBiquadFilter(), i = Math.floor(Math.random() * 5);
      o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 1.04, t0); o.frequency.linearRampToValueAtTime(f * (0.94 + Math.random() * 0.04), t0 + len);
      a.type = 'bandpass'; a.frequency.value = F1[i] * (f0 > 180 ? 1.15 : 1); a.Q.value = 5; b.type = 'bandpass'; b.frequency.value = F2[(i + 2) % 5] * (f0 > 180 ? 1.15 : 1); b.Q.value = 7;
      o.connect(a); o.connect(b); a.connect(g); b.connect(g);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(pk, t0 + 0.02); g.gain.setValueAtTime(pk * 0.8, t0 + len * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
      g.connect(bus); o.start(t0); o.stop(t0 + len + 0.03);
      if (Math.random() < 0.3) this.hiss(at, 0.05, pk * 0.5, bus, { type: 'highpass', f: 3800 });
      at += len + (Math.random() < 0.18 ? 0.12 + Math.random() * 0.1 : 0.015);
    }
  },
  laughSound(id, k) {
    if (this.dbg.fast) return; const now = this.S.time; if (this._laughT && now - this._laughT < 0.4 && this.sfxHas('laughCrew')) return; this._laughT = now;
    if (this.sfx('laughCrew', null, { vol: 0.8 })) return;
    const au = this.au; if (!au) return; const f0 = this.VOX[id] || 120, n = 4 + Math.floor(Math.random() * 3), d0 = 0.08 + Math.random() * 0.3;
    for (let i = 0; i < n; i++) { const at = d0 + i * (0.16 + Math.random() * 0.03), f = f0 * (1.35 - i * 0.05);
      this.tone('sawtooth', [f * 1.1, f * 0.9], at, 0.11, 0.045 * k, au.room, { type: 'bandpass', f: 800 + (f0 > 180 ? 300 : 0), q: 1.6 }); this.hiss(at, 0.12, 0.03 * k, au.room, { type: 'bandpass', f: 1600, q: 0.7 }); }
  },
  whistleSound(id) { const au = this.au; if (!au || this.dbg.fast) return; const m = [1180, 1320, 1180, 1050, 1180, 1400], d0 = Math.random() * 0.4; m.forEach((f, i) => this.tone('sine', [f, f * 1.04], d0 + i * 0.28, 0.24, 0.022, au.room)); },
  synthWhoosh(k) { const au = this.au; if (au) this.hiss(0, 0.35, 0.09 * (k || 1), au.room, { type: 'bandpass', f: 500, q: 1.2 }, [400, 2200, 600]); },
  synthThud() { const au = this.au; if (!au) return; this.tone('sine', [140, 55], 0, 0.18, 0.25, au.room); this.hiss(0, 0.12, 0.12, au.room, { type: 'lowpass', f: 500 }); },
  synthClap() { const au = this.au; if (!au) return; this.hiss(0, 0.06, 0.3, au.room, { type: 'highpass', f: 1100 }); this.hiss(0.012, 0.07, 0.22, au.room, { type: 'bandpass', f: 2200, q: 0.8 }); },
  synthClick(k) { const au = this.au; if (!au) return; this.tone('square', 1800, 0, 0.02, 0.03 * (k || 1), au.room); },
  tvZapSound() { this.sfx('tvClick', () => this.synthClick()); if (!this.sfx('channelStatic', null)) { const au = this.au; if (au) this.hiss(0.05, 0.28, 0.07, au.tv, { type: 'bandpass', f: 3000, q: 0.5 }); } },
  synthSting(br) { const au = this.au; if (!au) return; const bus = au.tv;
    if (br) { for (let i = 0; i < 3; i++) { [98, 147, 196, 233].forEach(f => this.tone('sawtooth', f, i * 0.24, 0.2, 0.03, bus, { type: 'lowpass', f: 2400 })); this.tone('sine', [90, 40], i * 0.24, 0.3, 0.2, bus); } this.hiss(0, 0.9, 0.05, bus, { type: 'bandpass', f: 800 }, [300, 3000, 600]); return; }
    this.hiss(0, 1.0, 0.05, bus, { type: 'bandpass', f: 500 }, [200, 2600, 900]); [131, 196, 262, 311, 392].forEach(f => this.tone('sawtooth', f, 0.9, 1.6, 0.025, bus, { type: 'lowpass', f: 2600 })); this.tone('sine', [110, 45], 0.9, 0.6, 0.25, bus); this.tone('triangle', 1568, 1.0, 0.8, 0.02, bus); },
  // the channel beds, sequenced a little ahead of the audio clock
  bed(name) { const au = this.au; if (!au) return; au.bed = name; au.step = 0; au.next = au.ac.currentTime + 0.05; },
  audioTick() {
    const au = this.au; if (!au || !au.bed || this.dbg.fast) return; const ac = au.ac, b = au.bed, bus = au.tv;
    const bpm = { shop: 124, drama: 60, nature: 60, news: 100, breaking: 140, live: 0 }[b] || 0; if (!bpm) return;
    while (au.next < ac.currentTime + 0.25) {
      const at = au.next - ac.currentTime, s = au.step++, beat = 60 / bpm / 2;
      if (b === 'shop') { const ch = [[262, 330, 392], [196, 247, 294], [220, 262, 330], [175, 220, 262]][Math.floor(s / 8) % 4]; this.tone('triangle', ch[s % 3] * 2, at, 0.12, 0.018, bus); if (s % 2 === 0) this.tone('sine', [120, 45], at, 0.14, 0.06, bus); if (s % 4 === 2) this.hiss(at, 0.05, 0.012, bus, { type: 'highpass', f: 6000 }); }
      else if (b === 'drama') { if (s % 8 === 0) [[220, 262, 330], [175, 220, 262], [196, 247, 294], [165, 196, 247]][Math.floor(s / 8) % 4].forEach(f => this.tone('sawtooth', f, at, beat * 8.2, 0.008, bus, { type: 'lowpass', f: 1200 })); }
      else if (b === 'nature') { if (s % 4 === 0) this.hiss(at, 2.2, 0.012, bus, { type: 'bandpass', f: 500, q: 0.4 }); if (Math.random() < 0.15) this.tone('sine', [2600 + Math.random() * 1200, 3600], at, 0.09, 0.008, bus); }
      else if (b === 'news') { if (s % 2 === 0) this.tone('sine', [62, 50], at, 0.35, 0.05, bus); if (s % 16 === 0) [196, 262, 311].forEach(f => this.tone('sawtooth', f, at, beat * 15, 0.005, bus, { type: 'lowpass', f: 900 })); this.hiss(at, 0.025, 0.006, bus, { type: 'highpass', f: 7000 }); }
      else if (b === 'breaking') { if (s % 2 === 0) [147, 175, 220].forEach(f => this.tone('sawtooth', f, at, 0.1, 0.01, bus, { type: 'lowpass', f: 1800 })); if (s % 4 === 0) this.tone('sine', [80, 38], at, 0.3, 0.08, bus); }
      au.next += beat;
    }
  },
  ringback(d) { // Israeli ringback: 425 Hz, 1 s on / 3 s off, through the phone's speaker
    this.sfx('phoneDial', null); const au = this.au; if (au && !this.dbg.fast) for (let at = 0.6; at < d - 0.5; at += 4) this.tone('sine', 425, at, 1.0, 0.05, au.ph);
    return d;
  },
  callFx(on) { // behind Gefen: a two-tone siren, the engine, the chopper - thin, through the phone line
    const au = this.au; if (!au) return; const ac = au.ac;
    if (this._call) { try { this._call.forEach(n => n.stop()); } catch (e) {} this._call = null; }
    if (!on || this.dbg.fast) return;
    try {
      const sir = ac.createOscillator(), lfo = ac.createOscillator(), lg = ac.createGain(), sg = ac.createGain(); sir.type = 'triangle'; sir.frequency.value = 980; lfo.type = 'square'; lfo.frequency.value = 0.55; lg.gain.value = 260; lfo.connect(lg); lg.connect(sir.frequency); sg.gain.value = 0.012; sir.connect(sg); sg.connect(au.ph);
      const eng = ac.createOscillator(), eg = ac.createGain(), ef = ac.createBiquadFilter(); eng.type = 'sawtooth'; eng.frequency.value = 62; ef.type = 'lowpass'; ef.frequency.value = 500; eg.gain.value = 0.03; eng.connect(ef); ef.connect(eg); eg.connect(au.ph);
      const rot = ac.createBufferSource(), rf = ac.createBiquadFilter(), rg = ac.createGain(), am = ac.createOscillator(), ag = ac.createGain(); rot.buffer = au.noise; rot.loop = true; rf.type = 'lowpass'; rf.frequency.value = 380; rg.gain.value = 0.0; am.frequency.value = 17; ag.gain.value = 0.05; am.connect(ag); ag.connect(rg.gain); rot.connect(rf); rf.connect(rg); rg.connect(au.ph);
      [sir, lfo, eng, rot, am].forEach(n => n.start()); this._call = [sir, lfo, eng, rot, am]; au.live.push(sir, lfo, eng, rot, am);
    } catch (e) {}
  },

  /* ======================================================================= test + story helpers */
  advance() { if (!this.active) return; if (this.$ && this.$.choice.classList.contains('on')) return; this._adv = true; },
  pick(i) { if (!this.active || !this.$ || !this.$.choice.classList.contains('on')) return; const n = this.$.choice.querySelectorAll('button').length; if (i >= 0 && i < n) this._pick = i; },
  jump(name) { if (!this.active) return false; this.subtitle(null); this.choiceUI(null); this.callFx(false); this.phoneUI(null); this.vPause(); this.loopLive = false; if (this.tv) this.tv.zoom = null;
    for (const m of this.members) { m.standT = 0; m.over = null; m.leanT = 0.5; } this.gfx({ pause: false, viewers: false, chopper: false, sub: null, osd: null }); this.shot('couch'); this.startScript(name); return true; },
  tvShow(name, tt) { if (!this.active) return false; this.gen = null; this.air(name); if (name === 'static') this.tv.static = true; else this.tv.static = false;
    if (name === 'live') { this.vPlay(tt || 7.5, 1); this.gfx({ bug: 'live', chopper: true, ticker: true, lt: { h: t('nw_tv_h5'), s: t('nw_tv_s5'), red: true } }); }
    else if (name === 'studio') { this.gfx({ bug: 'news', ticker: true, lt: { h: t('nw_tv_h1'), s: t('nw_tv_s1') } }); this.sShotSet('mid'); }
    if (tt !== undefined && name !== 'live') this.tv.pt = tt; return true; },
};
window.HNews = HNews;
