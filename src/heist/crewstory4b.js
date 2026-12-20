/* HCrewStory4 films (src/heist/crewstory4b.js) - chapter 3, mission 4 "LOS ANGELES": the films, the dialogue between the
   modules, the opening, the finale and the results of HCrewStory4. Loaded right after crewstory4.js; it adds to the
   HCrewStory4 object (Object.assign) and replaces its land / bridge / outro / results methods. Without HCrewStory4 it does
   nothing. Header = the API as built.

   WHAT IT ADDS (all on HCrewStory4; the step machine, saves and modules stay in crewstory4.js)
   - a small film kit on the HLA map (the story's own interior, mapOn()):
       flStart(o) / flStop()            a film: actors, a camera, a beat list; flStop() clears it (props go with clearProps())
       actor(id, rig, x, z, h, o)       a person in the film (walks paths with walk / run, turns, poses, the talk gesture
                                        while it is that person's line, the head turning to whoever speaks)
       walk(a, pts, v, then)            pts [[x, z], ...] at v m/s; then() at the end
       cut(spec)                        the camera: { a, b, la, lb, fov, fovB, dur, ease 'io' | 'lin' | 'out', near, far, shake,
                                        roll, fn(k, ct, out) (out.p / out.l / out.fov: a tracking shot), dof: actor id | Vector3 }
       single(id, o) / two(a, b, o) / group(ids, o)   framings computed from where people stand (no one in between, no wall)
       play(beats, done)                beats: [who, key, opts] (a line; the camera cuts to its framing when a 5th / cam is
                                        given), { cam, say, fn, wait, gap }; the speaker gets the talk gesture
       sup(text, sub) / name card       a lower-third caption on the film (places, Sunny's introduction)
   - land: the dawn over the basin (night lights fading: the basin, THE 99's streams, the sign), the title, the jet's approach
     cut between the long lens, the cockpit, the wing, the runway's edge and the roll-out (HLA.jetPath + world.jet.move), the
     taxi onto the stand, Sunny's van up the terminal's service lane (her name card), the door and the airstair, the six down
     the stairs, the meet (singles / two-shots / the group), boarding the van, the van driving off east -> 'cruise'.
     dressStand(W) stages the stand (J 2770,1160) against VAN DORA's executive terminal, built by the story: an L of two
     glass wings (A: x 2700-2728 facing the meet across the lane; B: z 1122-1150 behind the six), the canopy and the roof
     name, the raised sidewalk, the service lane with its paint and the crosswalk to the meet, bollards, planters and palms,
     the stand's lead-in line / stop bar / safety box, the GPU, a tug and luggage carts, the shuttle and parked cars, a second
     jet on the next stand (not on low), walking / waiting civilians (fewer on low and phones); its boxes go to F.solids.
     Measured peaks over the whole land film (calls / triangles): high 230 / 895k, phone 191 / 636k, low 121 / 290k. The title ("LOS ANGELES",
     chapter · mission · 06:20) sits on the low pass up THE 99 toward downtown (C.fwy, ~12-17 s), THE 99's caption after it;
     sup() captions keep their own time (a newer caption is not hidden by an older one's timer).
   - bridge(cp, then): a short film for every checkpoint between two modules (yard: the drive to the yard at 17:00; river:
     Tooth on the Jackals' radio over the wash; tower: the reveal of COBRA TOWER at sunset, a long crane-up; heli: NESHER on
     the pad in the golden hour, Ido in the cockpit; war: nightfall, the gangs' war seen from the air (HLA.skirmish), radio
     only; orchid: NESHER drifting up the canyon after the drop, the hills at 23:00; lift: none (HSky4's own card);
     escape: NESHER over THE ORCHID at 23:55 with the POD under her).
   - outro: first light at the port, NESHER parked on the GOLDEN PELICAN's pad since the night, the crew comes out, the POD
     opens (cash, gold, the Director's film reels), Sunny's cut, the Director on the reels' speaker (the hook), "to be
     continued", then results.
   - results(): #hresults.c4-res redesigned (he + en, desktop + phone): the crew, the time, accuracy, takedowns by faction,
     air kills, the POD's condition, the range medal, retries, score / best, and the take as a ledger (Sunny's cut, Gefen's
     debt, the interest, the camel, what is left, per head); buttons menu / free roam.

   API AS BUILT (HCrewStory4, after this file)
   - openLand() / openOutro() / bridge(cp, then) / results() are replaced; mapCam / holdBlack / stop / ui are wrapped (the
     originals run inside). go(cp) / holdBlack / bridge order, saves, checkpoints, retries, skip are the frame's.
   - film kit: flStart({ preset, amb }) -> F (F.actors, F.by[id], F.cam, F.t, F.ct, F.ft, F.tick, F.solids, F.avoid),
     flStop(), actor(id, rig, x, z, h, { pose, pk, ph, face, hide, y, talkMask, poseFn }), walk(a, pts, v, then),
     cut(spec), single(id, { to, side, d, frame, ang, dy, low, push, dur, dof }), two(a, b, { fov, side, dy }),
     group(ids, { from, fov, up, drift, low }), camOf('single' | 'single:id' | 'two:a,b' | 'group' | fn | spec),
     play(beats, done, delay) with beats [who, key, opts, cam, gap] | { fn, cam, say, wait, until (film clock F.ft),
     cond (fn; polled every 0.1 s, max sec), gap } | fn; line(who, key, o) (= HLAKit.say + the talk gesture),
     sup(text, sub, sec, cls) / supOff(), own(group), vehicleProp(kind, o), heliProp(kind, o), kitMesh(), fxOf(),
     loopOn(name, o) / loopsOff(), blocked(p, h, skip) (actors, F.solids boxes / spheres, W.ray), segBox / segSph.
   - bridges: brStart(B, preset, from) (F.tickers + film clock), brHeli(F, path(ft, out[x, y, z, h, pitch, roll]), o),
     brSling(F, heli, cable), fly(a, b, dur, out, ft, bank), seat(heli, seat, rig, pose), brOff(fn) / brClean();
     br_<cp>(B, end) for yard river tower heli war orchid lift escape returns the beats; B = { preset, amb, music, mus }.
     cruise and garage have no film of their own (the frame's card bridge runs).
   - results(): the frame's results() runs first (score, saves, best), then resultsView(el, R, prevBest) rebuilds
     #hresults.c4-res (.c4r): header with the crew, stats card (time, accuracy, air kills, medal, retries, best, the POD
     bar, takedowns per faction), the ledger card (take, Sunny's cut, Gefen's debt, interest, the camel, left, per head,
     the helicopter, PAID stamp), score / NEW BEST, the hook line, buttons data-a=menu / free (the frame's handlers).
   - strings: c4f_* in I18N he + en (opening c4f_sup*, c4f_la*, c4f_m*; bridges c4f_br*, c4f_bt*, c4f_bh*, c4f_bw*,
     c4f_bo*, c4f_bl*; outro c4f_od*; results c4f_r*, c4f_l*, c4f_f*).

   DIFFERENCES / NOTES (from the spec / the frame / the sky contract)
   - All films run on the HLA map (HLA.world) through the story's map interior; with no map they fall back to the old
     cards of crewstory4.js (holdCard / bridge over black). No arena, no extra textures: assets/m4/ is not used.
   - The outro replaces the frame's deck() scene (a plate + NESHER + the POD prop of HLAKit, deckPlate() is reused).
   - Frame strings no longer used (they repeated what a module says): c4_w*, c4_t7..t9, c4_h1/h2, c4_o*, c4_l*, c4_d1..d12,
     c4_v1..v3 and c4_e2 / e3 (the join: HSky4 says them). Still used: c4_y1..y6 (yard), c4_t1..t6 (tower), c4_e1, c4_e4..e6
     (escape).
   - DOF (HReal.cine) is off in singles by default (bokeh smeared the hills' bright road lines and missed the subject at
     near 0.25); spec.dof turns it on for a shot.
   - Close shots set camera.near to 0.1-0.4 (the map's own near is 1); the story restores near / far / fov at every
     black hold and at stop().
   - HSky4 owns everything inside the air segments; the bridges only show NESHER as a prop of the story's own
     (HFly.heli('nesher')) and never touch HFly's state. Every prop / rig of a film is removed at the next holdBlack();
     rigs seated in a prop heli are taken off the seat at brClean().
   - Lines are HLAKit.say lines; the speaker's 'talk' blend and the listeners' head turns are the story's (HModels poses).
   - la.js (not mine): the hillside letters sign (LM.sign) sits in a notch behind a ridge (z -2770, 450 m): from the basin it is
     hidden, so the opening shows it from high up.

   JOIN (the sky lane merged; every bridge lined up with the module before it and HSky4's own opening: no line said twice,
   no double fade, NESHER where the last module left her)
   - tower -> heli: TWR.h is +PI/2 (HTower's NESHER_AT and HSky4's liftoff: the nose to +x; the bridge had her at -PI/2).
     br_heli runs at 'golden' (was 'dusk'; HSky4's liftoff / gates are golden) and its two windscreen shots carry exp 2.1.
   - cut(spec) takes exp: it multiplies the map interior's exposure for that shot (high / med through the post pass; low
     reads renderer.toneMappingExposure, which mapTick also sets); the next cut without exp is back at the preset's.
   - heli -> war: br_war is radio chatter only (c4f_bw1..bw4) over the chase and the gangs' war; HSky4's 'war' film says
     the war / the three jobs (sk_w1 / w2 / w4), so c4_v1..v3 are gone.
   - war -> orchid: br_orchid opens on NESHER drifting up the canyon from (-641, 240, -2318) to (-660, 318, -2436), after
     HSky4's 'drop' film, towards the 'leave' point of HOrchid's approach film (-664, 304, -2448); every c4f_bo line is a
     radio line (the four are on the ground, Ido and Hadar in the air).
   - orchid -> lift: no film (br_lift removed; bridge('lift') calls then() at once while HSky4 is loaded): HOrchid's hook /
     finale ends on NESHER over the roof, HSky4's 'roof' film and its card follow.
   - lift -> escape: br_escape is over THE ORCHID (NESHER, the POD slung, from (-702, 384, -2588) to (-671, 395, -2606),
     heading 0.9 -> -0.23, night) with c4_e1, c4_e4..e6; HSky4's sk_x1 says where the ship is (c4_e2 / e3 cut).
   - escape -> outro: parked mode whenever HSky4 is loaded: NESHER stands on the pad and the POD on the deck (HSky4's
     set-down + 'deck' film ended the night); the outro opens at first light with Sunny on the radio (c4f_oj1..oj3), the
     door opens, the six come out (c4f_oj4 / oj5), then the POD scene as before. No rotor / turbine loops, rpm 0. Without
     HSky4 the old arrival plays (NESHER flies in with the POD slung, c4f_od1..od3).
   - fadeIn(sec): the land film, every bridge and the outro fade up from black at their first cut() (or after 1 s at the
     latest), no longer as they start: play() runs its first beat 0.2-0.4 s in, and until then the map camera stood at its
     default spot (a street downtown showed through, up to half faded in, at the start of every bridge). A film that ends
     or is skipped before its first cut clears the pending fade.
   - Lines rewritten so that nothing is said twice: c4_e1 (crewstory4.js; it listed the three gangs, as HSky4's sk_ws8 does
     in the wash) and c4f_od19 (the Director's "not the ending I wrote" is his exit line in HSky4's dirOut film: the outro's
     PA now calls back to it, "I said it last night").
*/
(function () {
  'use strict';
  const S4 = window.HCrewStory4;
  if (!S4 || typeof I18N === 'undefined') return;

  Object.assign(I18N.he, {
    // supers
    c4f_sup1: 'לוס אנג׳לס · 06:20', c4f_sup2: 'כביש 99', c4f_sup3: 'אורכיד הילס', c4f_sup4: 'נמל התעופה ואן דורה',
    c4f_sunnyN: 'סאני וגה', c4f_sunnyR: 'מכונאית · מתקנת · נושה',
    // the approach (PA + the cabin)
    c4f_la1: 'גבירותיי ורבותיי, מתחילים בהנמכה ללוס אנג׳לס. השעה שש ועשרים, שמונה עשרה מעלות בחוץ, וחשבון הדלק נשלח לגפן.',
    c4f_la2: 'מי אישר את הכריזה הזאת?',
    c4f_la3: 'שש בבוקר? בבית עכשיו ארבע אחר הצהריים. הגוף שלי רוצה שקשוקה ושנ״צ באותו זמן.',
    c4f_la4: 'גפן, תזכיר לי שוב למה טסנו חצי עולם?', c4f_la5: 'עסקים. ושמש. בעיקר עסקים.',
    c4f_la6: 'בפעם האחרונה שאמרת "עסקים", מצאנו את עצמנו על המטוס הזה בשתיים בלילה.', c4f_la7: 'ותראה כמה נהנינו.',
    c4f_la8: 'עידו. אתה לא זה שמנחית אותנו, נכון?', c4f_la9: 'לא. אבל אני יושב ממש קרוב למי שכן.',
    c4f_la10: 'ברוכים הבאים ללוס אנג׳לס. העיר היחידה בעולם שבה אף אחד לא מכיר אותי.',
    c4f_la11: 'שמור את המשפט הזה. יש לי הרגשה שהוא עוד יחזור לרדוף אותך.',
    c4f_la12: 'מחיאות כפיים לטייס!', c4f_la13: 'אין צורך למחוא כפיים. זה מטוס פרטי. אתם השישה היחידים פה.',
    c4f_la14: 'אנחנו מוחאים כפיים מתוך הרגל. זה גנטי.',
    c4f_la15: 'מי אוסף אותנו?', c4f_la16: 'סאני. חברה ותיקה. היא תעזור לנו.',
    c4f_la17: 'חברה ותיקה, או עוד מישהי שאתה חייב לה כסף?', c4f_la18: '…למה זה חייב להיות או-או?',
    // the meet on the apron
    c4f_m1: 'גפן.', c4f_m2: 'סאני! איזה כיף לראות אותך! התגעגעתי!',
    c4f_m3: 'אני לא התגעגעתי. ספרתי. ארבע שנים, שבעה חודשים ושמונה עשר אלף דולר.', c4f_m4: 'אני כבר אוהב אותה.',
    c4f_m5: 'פלוס ריבית. פלוס הפעם ההיא עם הגמל.', c4f_m6: 'איזה גמל?', c4f_m7: 'אל תשאל על הגמל.', c4f_m8: 'הגמל שואל עליך.',
    c4f_m9: 'למה הוא יחף?', c4f_m10: 'הוא תמיד יחף.', c4f_m11: 'הנעליים שלי נשארו בארץ. הן מפחדות לטוס.',
    c4f_m12: 'גפן אמר שיש לך עבודה בשבילנו.',
    c4f_m13: 'יש לי עבודה. אתם סוגרים לי את החוב שלו, ואם תשרדו, אולי גם תרוויחו משהו.',
    c4f_m14: '"אם תשרדו"?', c4f_m15: 'ביטוי. בערך. לוואן.', c4f_m16: 'אני נוהג. מפתחות.',
    c4f_m17: 'תשמור עליו. הוא מבוגר ממך ואמין יותר ממנו.', c4f_m18: 'אני עומד פה.', c4f_m19: 'בגלל זה אמרתי את זה בקול.',
    // the outro: the port at first light
    c4f_sup5: 'נמל סן פליקנו · 05:50',
    c4f_od1: 'רואים את הספינה עם השקנאי על הצד? של בן דוד שלי. יש לכם עשר דקות עד שהמכס מתעורר.',
    c4f_od2: 'מוריד אותה. כמו נוצה.', c4f_od3: 'נוצה של ארבעה טון.',
    // the outro after HSky4's set-down (the POD has been on the deck since the night): first light, they come out
    c4f_oj1: 'בוקר טוב, חבר׳ה. חמש שעות אתם יושבים במסוק על הסיפון של בן דוד שלי. יש לכם עשר דקות עד שהמכס מתעורר.',
    c4f_oj2: 'גפן אמר שלא פותחים בחושך. "בשביל התמונה".', c4f_oj3: 'לארבעים מיליון מגיעה זריחה.',
    c4f_oj4: 'ואני ישנתי על הדר. הלילה הכי טוב שהיה לי.', c4f_oj5: 'שמתי לב.',
    c4f_od4: 'יואב. הכבוד שלך.', c4f_od5: 'קוד, בריח, ו…', c4f_od6: 'וואו.',
    c4f_od7: 'זה הכי הרבה כסף שראיתי בחיים. כולל החשבון של גפן במכולת.',
    c4f_od8: 'רגע. מה זה? "הבמאי. לא לפתוח. אף פעם."', c4f_od9: 'אז ברור שפותחים.',
    c4f_od10: 'מי מחביא סרטים בכספת של ארבעים מיליון?', c4f_od11: 'מישהו שמה שמצולם עליהם שווה לו יותר מארבעים מיליון.',
    c4f_od12: 'החלק שלי. החוב של גפן. הריבית. והגמל.', c4f_od13: 'את גובה גם על הגמל?', c4f_od14: 'הגמל עלה לי יותר ממך.',
    c4f_od15: 'אז כמה נשאר לנו?', c4f_od16: 'תלוי אם סופרים את המסוק.', c4f_od17: 'את המסוק אני שומר.',
    c4f_od18: 'ושמישהו יחדש את "מלך הספה" על הזנב. הוא קצת נשרף.',
    c4f_od19: 'קאט! …יפה מאוד. באמת. אבל אמרתי לכם כבר בלילה: זה לא הסוף שכתבתי.', c4f_od20: 'מאיפה זה בא?!', c4f_od21: '…מהרמקולים של הספינה.',
    c4f_od22: 'תשמרו לי על הסרטים, חבר׳ה. אני בא לקחת אותם. עם צוות מלא.',
    c4f_od23: '…אמרתי שאף אחד פה לא מכיר אותי?', c4f_od24: 'גפן. תשע דקות.',
    // the results: Sunny's ledger
    c4f_rStats: 'המשימה במספרים', c4f_rLedger: 'החשבון של סאני', c4f_rPaid: 'שולם',
    c4f_l1: 'השלל', c4f_l2: 'החלק של סאני (10%)', c4f_l3: 'החוב של גפן', c4f_l4: 'ריבית · 4 שנים ו־7 חודשים', c4f_l5: 'הגמל',
    c4f_l6: 'נשאר', c4f_l7: 'לכל אחד מהשישה', c4f_l8: 'המסוק', c4f_l8v: 'עידו שומר',
    c4f_rBest: 'שיא', c4f_rTime: 'זמן', c4f_rFac: 'הוצאו מכלל פעולה',
    c4f_fJ: 'תנים', c4f_fC: 'קוברות', c4f_fG: 'גננים',
    // the bridges (new lines; the frame's c4_w*, c4_t7-9, c4_h1/2, c4_o*, c4_l* repeated the modules and are not used)
    c4f_br1: 'כל התנים לוואדי! מי שמחזיר לי את הטנדר — שלו.', c4f_br2: 'גם עם המקלע?', c4f_br3: '…בלי המקלע.',
    c4f_br4: 'רק שנבין: גנבנו טנדר עם מקלע מבן אדם עם שן אחת.', c4f_br5: '"גנבנו" זאת מילה חזקה. המפתח היה בסוויץ׳.',
    c4f_bt7: 'ומה אני עושה?', c4f_bt8: 'אתה דופק בדלת הראשית ואומר שלום.', c4f_bt9: 'עם רובים.', c4f_bt10: 'נימוס זה עניין תרבותי.',
    c4f_bh1: 'שלושים מתגים, ועל אף אחד מהם לא כתוב "לטוס".', c4f_bh2: 'תלחץ על כולם.', c4f_bh3: 'לא על האדום!',
    c4f_bh4: '…כולם אדומים.', c4f_bh5: 'שלב ראשון: נושמים. שלב שני: לא נוגעים באדום.',
    c4f_bw1: 'תנים לכל היחידות: הקוברות גנבו לשן את הטנדר!', c4f_bw2: 'קוברות לכל היחידות: התנים גנבו למלכה את המסוק!',
    c4f_bw3: 'טכנית, שניהם צודקים.', c4f_bw4: 'רק טעו בכתובת.',
    c4f_bo1: 'אוזניות, תגים, חיוכים. אנחנו הצוות של המסיבה.', c4f_bo2: 'זה מועדון לחברים בלבד. ואני חבר.', c4f_bo3: 'באמת?',
    c4f_bo4: 'הייתי. עד הצ׳ק.', c4f_bo5: 'איזה צ׳ק?', c4f_bo6: 'זה שחזר.',
    c4f_bl1: 'הגג פתוח, הפוד עולה. עידו, איפה אתה?', c4f_bl2: 'מעליך. תסתכל למעלה.', c4f_bl3: 'הוא חיכה כל החיים להגיד את המשפט הזה.',
  });
  Object.assign(I18N.en, {
    c4f_sup1: 'LOS ANGELES · 06:20', c4f_sup2: 'THE 99', c4f_sup3: 'ORCHID HILLS', c4f_sup4: 'VAN DORA EXECUTIVE AIRPORT',
    c4f_sunnyN: 'SUNNY VEGA', c4f_sunnyR: 'Mechanic · fixer · creditor',
    c4f_la1: 'Ladies and gentlemen, we have begun our descent into Los Angeles. Local time six twenty, eighteen degrees outside, and the fuel bill has been sent to Gefen.',
    c4f_la2: 'Who approved that announcement?',
    c4f_la3: 'Six in the morning? Back home it\'s four in the afternoon. My body wants shakshuka and a nap at the same time.',
    c4f_la4: 'Gefen, remind me again why we flew halfway round the world?', c4f_la5: 'Business. And sunshine. Mostly business.',
    c4f_la6: 'The last time you said "business", we ended up on this plane at two in the morning.', c4f_la7: 'And look how much fun we had.',
    c4f_la8: 'Ido. You\'re not the one landing this, right?', c4f_la9: 'No. But I\'m sitting really close to the guy who is.',
    c4f_la10: 'Welcome to Los Angeles. The one city in the world where nobody knows me.',
    c4f_la11: 'Hold on to that sentence. I have a feeling it\'s going to come back to haunt you.',
    c4f_la12: 'A round of applause for the pilot!', c4f_la13: 'No need to clap. This is a private jet. You six are the only ones on board.',
    c4f_la14: 'We clap out of habit. It\'s genetic.',
    c4f_la15: 'Who\'s picking us up?', c4f_la16: 'Sunny. An old friend. She\'ll help us.',
    c4f_la17: 'An old friend, or one more person you owe money to?', c4f_la18: '…Why does it have to be one or the other?',
    c4f_m1: 'Gefen.', c4f_m2: 'Sunny! So good to see you! I missed you!',
    c4f_m3: 'I didn\'t miss you. I counted. Four years, seven months and eighteen thousand dollars.', c4f_m4: 'I love her already.',
    c4f_m5: 'Plus interest. Plus that time with the camel.', c4f_m6: 'What camel?', c4f_m7: 'Don\'t ask about the camel.', c4f_m8: 'The camel asks about you.',
    c4f_m9: 'Why is he barefoot?', c4f_m10: 'He\'s always barefoot.', c4f_m11: 'My shoes stayed home. They\'re afraid of flying.',
    c4f_m12: 'Gefen says you have a job for us.',
    c4f_m13: 'I have a job. You clear his debt for me, and if you survive it, you might even make something.',
    c4f_m14: '"If we survive"?', c4f_m15: 'Figure of speech. More or less. In the van.', c4f_m16: 'I\'m driving. Keys.',
    c4f_m17: 'Be nice to it. It\'s older than you and more reliable than him.', c4f_m18: 'I\'m standing right here.', c4f_m19: 'That\'s why I said it out loud.',
    c4f_sup5: 'PORT OF SAN PELICANO · 05:50',
    c4f_od1: 'See the ship with the pelican on the side? My cousin\'s. You have ten minutes before customs wakes up.',
    c4f_od2: 'Bringing her down. Like a feather.', c4f_od3: 'A four-ton feather.',
    c4f_oj1: 'Morning, boys. Five hours you\'ve been sitting in that helicopter on my cousin\'s deck. Ten minutes until customs wakes up.',
    c4f_oj2: 'Gefen said we don\'t open it in the dark. "For the photo."', c4f_oj3: 'Forty million deserves a sunrise.',
    c4f_oj4: 'And I slept on Hadar. Best night of my life.', c4f_oj5: 'I noticed.',
    c4f_od4: 'Yoav. Do the honours.', c4f_od5: 'Code, latch, and…', c4f_od6: 'Whoa.',
    c4f_od7: 'That\'s the most money I\'ve ever seen. Including Gefen\'s tab at the corner store.',
    c4f_od8: 'Wait. What\'s this? "THE DIRECTOR. DO NOT OPEN. EVER."', c4f_od9: 'So obviously we\'re opening them.',
    c4f_od10: 'Who hides films in a forty-million-dollar vault?', c4f_od11: 'Someone who thinks what\'s on them is worth more than forty million.',
    c4f_od12: 'My cut. Gefen\'s debt. The interest. And the camel.', c4f_od13: 'You\'re charging for the camel too?', c4f_od14: 'The camel cost me more than you did.',
    c4f_od15: 'So how much is left for us?', c4f_od16: 'Depends if you count the helicopter.', c4f_od17: 'I\'m keeping the helicopter.',
    c4f_od18: 'And somebody touch up "KING OF THE COUCH" on the tail. It got a bit scorched.',
    c4f_od19: 'Cut! …Very nice. Really. But I said it last night: that\'s not the ending I wrote.', c4f_od20: 'Where is that coming from?!', c4f_od21: '…The ship\'s speakers.',
    c4f_od22: 'Keep my films safe, boys. I\'m coming for them. With a full crew.',
    c4f_od23: '…Did I mention nobody here knows me?', c4f_od24: 'Gefen. Nine minutes.',
    c4f_rStats: 'THE JOB IN NUMBERS', c4f_rLedger: 'SUNNY\'S LEDGER', c4f_rPaid: 'PAID',
    c4f_l1: 'The take', c4f_l2: 'Sunny\'s cut (10%)', c4f_l3: 'Gefen\'s debt', c4f_l4: 'Interest · 4 years, 7 months', c4f_l5: 'The camel',
    c4f_l6: 'Left', c4f_l7: 'Each of the six', c4f_l8: 'The helicopter', c4f_l8v: 'Ido\'s keeping it',
    c4f_rBest: 'Best', c4f_rTime: 'Time', c4f_rFac: 'Takedowns',
    c4f_fJ: 'Jackals', c4f_fC: 'Cobras', c4f_fG: 'Gardeners',
    c4f_br1: 'All Jackals to the wash! Whoever brings my truck back, keeps it.', c4f_br2: 'With the gun too?', c4f_br3: '…Without the gun.',
    c4f_br4: 'Just so we\'re clear: we stole a pickup with a machine gun from a man with one tooth.', c4f_br5: '"Stole" is a strong word. The key was in it.',
    c4f_bt7: 'And what do I do?', c4f_bt8: 'You knock on the front door and say hello.', c4f_bt9: 'With rifles.', c4f_bt10: 'Courtesy is cultural.',
    c4f_bh1: 'Thirty switches, and not one of them says "fly".', c4f_bh2: 'Press all of them.', c4f_bh3: 'Not the red one!',
    c4f_bh4: '…They\'re all red.', c4f_bh5: 'Step one: breathe. Step two: don\'t touch the red one.',
    c4f_bw1: 'Jackals, all units: the Cobras stole Tooth\'s truck!', c4f_bw2: 'Cobras, all units: the Jackals stole the Queen\'s chopper!',
    c4f_bw3: 'Technically, they\'re both right.', c4f_bw4: 'Just the wrong address.',
    c4f_bo1: 'Earpieces, badges, smiles. We\'re the party staff.', c4f_bo2: 'It\'s a members-only club. And I\'m a member.', c4f_bo3: 'Really?',
    c4f_bo4: 'I was. Until the cheque.', c4f_bo5: 'What cheque?', c4f_bo6: 'The one that bounced.',
    c4f_bl1: 'The roof\'s open, the POD is coming up. Ido, where are you?', c4f_bl2: 'Above you. Look up.', c4f_bl3: 'He\'s waited his whole life to say that.',
  });

  const IDS = S4.IDS;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k);
  const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
  const HEAD = 3, SPINE = 2;
  const ORIG = { mapCam: S4.mapCam, holdBlack: S4.holdBlack, ui: S4.ui, stop: S4.stop, bridge: S4.bridge, results: S4.results };

  Object.assign(S4, {
    /* ======================================================================= the film kit */
    // a film on the map interior: { preset, time (s to ease to it), cams? } -> the film state (this.fl) or null without a map
    flStart(o) {
      o = o || {};
      if (!this.mapOn({ preset: o.preset || null, cams: [] })) return null;
      if (o.preset && o.ease) { try { HLA.setTime(o.from || o.preset, 0); HLA.setTime(o.preset, o.ease); } catch (e) {} }
      const T = this.H.T;
      this.fl = { t: 0, ct: 0, cam: null, actors: [], by: {}, speaker: null, talkT: 0, yfn: o.yfn || null, tick: null, amb: o.amb || null, ambT: 0,
        fv: this._fv || (this._fv = new T.Vector3()), out: { p: [0, 0, 0], l: [0, 0, 0], fov: 50, roll: 0 }, dofOn: null };
      this.sceneTick = dt => this.flTick(dt);
      return this.fl;
    },
    flStop() {
      const F = this.fl; this.fl = null; this._fadeIn = 0;
      if (F) for (const a of F.actors) { try { const r = a.rig; if (r && r.lookAt && r.hd) r.lookAt(null); } catch (e) {} }
      this.cineFx(null);
      if (this.$ && this.$.sup) this.$.sup.classList.remove('on');
    },
    cineFx(o) { if (window.HReal && HReal.on && HReal.cine) { try { if (o) HReal.cine(o); else HReal.cine({ snap: false }); } catch (e) {} } },
    actor(id, rig, x, z, h, o) {
      const F = this.fl, W = this.world(); if (!F || !W || !rig) return null; o = o || {};
      const a = { id, rig, x, z, h: h || 0, y: 0, path: null, pi: 0, v: 1.45, wt: Math.random() * 2, pose: o.pose || 'idle', pk: o.pk === undefined ? 1 : o.pk,
        ph: o.ph === undefined ? Math.random() * 4 : o.ph, face: o.face === undefined ? null : o.face, look: null, hy: 0, tw: 0, hide: !!o.hide, fixY: o.y,
        talkMask: o.talkMask || 'upper', poseFn: o.poseFn || null, then: null, hh: (rig.height || 1.75) * (rig.hd ? 0.875 : 0.905), run: false };
      const g = rig.group; if (g.parent !== W.scene) { if (g.parent) g.parent.remove(g); W.scene.add(g); }
      g.visible = !a.hide; g.position.set(x, a.fixY !== undefined ? a.fixY : W.ground(x, z), z); g.rotation.set(0, a.h, 0);
      F.actors.push(a); F.by[id] = a;
      return a;
    },
    walk(a, pts, v, then) { if (!a) return; a.path = pts.map(p => [p[0], p[1]]); a.pi = 0; a.v = v || 1.45; a.then = then || null; a.run = a.v > 2.6; },
    yOf(a, W) { const F = this.fl; if (a.fixY !== undefined) return a.fixY; if (F && F.yfn) { const y = F.yfn(a.x, a.z); if (y !== undefined && y !== null) return y; } return W.ground(a.x, a.z); },
    headOf(a, out) {
      out = out || [0, 0, 0]; out[0] = a.x; out[1] = a.y + a.hh; out[2] = a.z;
      const b = a.rig && a.rig.bones && a.rig.bones[HEAD];
      if (b && b.name === 'head' && !a.hide && !a.rig.hd) { const v = this._hb || (this._hb = new this.H.T.Vector3()); try { b.getWorldPosition(v); const s = (a.rig.height || 1.8) / 1.8; if (Math.abs(v.y - out[1]) < 0.6 && Math.abs(v.x - a.x) < 0.7 && Math.abs(v.z - a.z) < 0.7) { out[0] = v.x; out[1] = v.y + 0.15 * s; out[2] = v.z; } } catch (e) {} }
      return out;
    },
    bl(rig, n, tt, k, w, mask) { try { if (rig.blendPose) rig.blendPose(n, tt, k, w, mask); else if (HModels.blendPose) HModels.blendPose(rig, n, tt, k, w, mask); } catch (e) {} },
    flTick(dt) {
      const F = this.fl, W = this.world(); if (!F || !W) return;
      F.t += dt; F.ct += dt; F.talkT = Math.max(0, F.talkT - dt);
      if (F.tick) { try { F.tick(dt, F.t); } catch (e) { console.error(e); F.tick = null; } }
      for (const a of F.actors) { try { this.actTick(a, dt, F, W); } catch (e) { console.error(e); a.hide = true; } }
      F.ambT -= dt; if (F.amb && F.ambT <= 0 && window.HAudio && HAudio.ambience) { F.ambT = 1; try { HAudio.ambience(F.amb[0], F.amb[1]); } catch (e) {} }
    },
    actTick(a, dt, F, W) {
      const r = a.rig, g = r && r.group; if (!g) return;
      g.visible = !a.hide; if (a.hide) return;
      let moving = false;
      if (a.path) {
        const p = a.path[a.pi], dx = p[0] - a.x, dz = p[1] - a.z, d = Math.hypot(dx, dz), st = a.v * dt;
        if (d <= st) { a.x = p[0]; a.z = p[1]; a.pi++; if (a.pi >= a.path.length) { a.path = null; const f = a.then; a.then = null; if (f) { try { f(a); } catch (e) { console.error(e); } } } }
        else { a.x += dx / d * st; a.z += dz / d * st; const want = Math.atan2(dx, dz); a.h += wrapA(want - a.h) * Math.min(1, dt * 9); }
        moving = !!a.path || d > st;
      } else if (a.face !== null && a.face !== undefined) {
        let want = a.h;
        if (typeof a.face === 'number') want = a.face; else { const f = a.face, fx = f.x !== undefined ? f.x : f[0], fz = f.z !== undefined ? f.z : f[2]; if (Math.hypot(fx - a.x, fz - a.z) > 0.3) want = Math.atan2(fx - a.x, fz - a.z); }
        a.h += wrapA(want - a.h) * Math.min(1, dt * 3.2);
      }
      a.y = this.yOf(a, W);
      g.position.set(a.x, a.y, a.z); g.rotation.set(0, a.h, 0);
      const tt = F.t + a.ph;
      try {
        if (moving) { a.wt += dt * (a.run ? 1 : a.v / 1.35); r.setPose(a.run ? 'run' : 'walk', a.wt, 1); }
        else if (a.poseFn) a.poseFn(a, tt, r);
        else r.setPose(a.pose, tt, a.pk);
      } catch (e) {}
      // the talk gesture while it is this person's line
      const talking = F.speaker === a.id && F.talkT > 0;
      a.tw = clamp(a.tw + (talking ? 4 : -3) * dt, 0, 1);
      if (a.tw > 0.02 && !moving && a.talkMask) this.bl(r, 'talk', tt, 0.9, a.tw * 0.85, a.talkMask);
      // the head turns to whoever speaks (or a.look)
      let tg = a.look; if (!tg && F.speaker && F.speaker !== a.id && F.talkT > 0) tg = F.by[F.speaker] || null;
      let yaw = 0;
      if (tg && !moving) { const tx = tg.x !== undefined ? tg.x : tg[0], tz = tg.z !== undefined ? tg.z : tg[2]; if (Math.hypot(tx - a.x, tz - a.z) < 14) yaw = clamp(wrapA(Math.atan2(tx - a.x, tz - a.z) - a.h), -1.15, 1.15); }
      a.hy += (yaw - a.hy) * Math.min(1, dt * 4);
      if (r.hd && r.lookAt) {
        if (tg && !moving && Math.abs(yaw) > 0.01) { const v = a._lv || (a._lv = new this.H.T.Vector3()); const ty = tg.y !== undefined ? tg.y + (tg.hh || 1.6) : tg[1]; v.set(tg.x !== undefined ? tg.x : tg[0], ty, tg.z !== undefined ? tg.z : tg[2]); r.lookAt(v, 0.85); }
        else r.lookAt(null);
      } else if (r.bones && Math.abs(a.hy) > 0.002) {
        const b = r.bones; if (b[HEAD]) b[HEAD].rotation.y += a.hy * 0.7; if (b[SPINE]) b[SPINE].rotation.y += a.hy * 0.3;
      }
    },
    // the camera of the film (called from mapCam)
    cut(spec) {
      const F = this.fl; if (!F) return;
      F.cam = spec || null; F.ct = 0;
      if (spec && this._fadeIn) { const s = this._fadeIn; this._fadeIn = 0; HHud.fade(0, s); }   // the film's first shot: only now up from black
      if (spec && spec.dof && this.H.q === 'high') { F.dofOn = spec.dof; const a = typeof spec.dof === 'string' ? F.by[spec.dof] : null; if (a) F.fv.set(a.x, a.y + a.hh, a.z); else if (spec.dof.isVector3) F.fv.copy(spec.dof); this.cineFx({ dof: { focus: F.fv, range: spec.dofR || 2.2, max: spec.dofMax || 5 }, ease: 0.9, snap: true }); }
      else { F.dofOn = null; this.cineFx({ snap: true }); }
    },
    // fade up from black at the film's first cut, not before (until then the map camera stands at its default spot: a
    // street downtown showed through the first 0.2-0.4 s of every bridge, the land film and the outro); 1 s at the latest
    fadeIn(sec) {
      const run = this.run; this._fadeIn = sec;
      this.at(this.k(1), () => { if (run === this.run && this._fadeIn) { const s = this._fadeIn; this._fadeIn = 0; HHud.fade(0, s); } });
    },
    flCam(dt, c) {
      const F = this.fl, W = this.world(), cm = F && F.cam; if (!cm || !W) return false;
      const k = clamp(F.ct / Math.max(0.01, cm.dur || 6), 0, 1), e = cm.ease === 'lin' ? k : cm.ease === 'out' ? 1 - (1 - k) * (1 - k) : cm.ease === 'in' ? k * k : ease(k);
      const o = F.out; o.roll = cm.roll || 0;
      if (cm.fn) { o.fov = cm.fov || 45; cm.fn(e, F.ct, o, k); }
      else {
        const a = cm.a, b = cm.b || a, la = cm.la, lb = cm.lb || la;
        for (let i = 0; i < 3; i++) { o.p[i] = lerp(a[i], b[i], e); o.l[i] = lerp(la[i], lb[i], e); }
        o.fov = cm.fovB ? lerp(cm.fov || 45, cm.fovB, e) : cm.fov || 45;
      }
      if (cm.exp && this.mapI) this.mapI.exposure = (this.mapI.exposure || 1) * cm.exp;   // a shot exposed for a face against a bright sky (mapTick resets it every frame)
      if (cm.shake) { const s = cm.shake, t = F.t; o.l[0] += (Math.sin(t * 1.31) + Math.sin(t * 2.71) * 0.5) * s; o.l[1] += (Math.sin(t * 1.73 + 1) + Math.sin(t * 3.1) * 0.4) * s * 0.7; o.l[2] += Math.sin(t * 1.07 + 2) * s; }
      if (!cm.noClamp) { const gy = W.ground(o.p[0], o.p[2]) + 0.35; if (o.p[1] < gy) o.p[1] = gy; }
      c.position.set(o.p[0], o.p[1], o.p[2]); c.up.set(0, 1, 0); c.lookAt(o.l[0], o.l[1], o.l[2]);
      if (o.roll) c.rotateZ(o.roll);
      const near = cm.near || W.view.near, far = this.H.q === 'low' ? Math.min(cm.far || W.view.far, 4500) : cm.far || W.view.far;   // low: the far city goes (the tri budget)
      if (Math.abs(c.fov - o.fov) > 0.01 || c.near !== near || c.far !== far) { c.fov = o.fov; c.near = near; c.far = far; c.updateProjectionMatrix(); }
      if (F.dofOn) { const d = F.dofOn; if (typeof d === 'string') { const a = F.by[d]; if (a) F.fv.set(a.x, a.y + a.hh, a.z); } else if (d.isVector3) F.fv.copy(d); }
      this.focus.x = o.l[0]; this.focus.y = o.l[1]; this.focus.z = o.l[2];
      return true;
    },
    mapCam(dt, c) { if (this.fl && this.fl.cam) { this.flCam(dt, c); return; } return ORIG.mapCam.call(this, dt, c); },
    holdBlack() { this.flStop(); this.loopsOff(); this.supOff(); const W = this.world(); if (W && W.jet && W.jet.park) { try { W.jet.park(); } catch (e) {} } return ORIG.holdBlack.call(this); },
    stop() { this.flStop(); this.loopsOff(); return ORIG.stop.call(this); },
    ui() {
      ORIG.ui.call(this);
      if (!document.getElementById('c4f-style')) { const st = document.createElement('style'); st.id = 'c4f-style'; st.textContent = this.CSSF; document.head.appendChild(st); }
      const $ = this.$; if (!$ || !$.root) return;
      const d = document.createElement('div'); d.className = 'c4-sup'; d.innerHTML = '<b></b><span></span>'; $.root.appendChild(d);
      $.sup = d; $.supT = d.querySelector('b'); $.supS = d.querySelector('span');
    },
    // framings from where people are: a close single on one person, a two-shot, the group
    blocked(p, h, skip) {
      const F = this.fl; if (!F) return false;
      const dx = h[0] - p[0], dy = h[1] - p[1], dz = h[2] - p[2], L = Math.hypot(dx, dy, dz) || 1;
      for (const a of F.actors) {
        if (a.hide || skip.indexOf(a.id) >= 0) continue;
        for (const yy of [a.hh, a.hh * 0.72]) {
          const qx = a.x - p[0], qy = a.y + yy - p[1], qz = a.z - p[2], s = clamp((qx * dx + qy * dy + qz * dz) / (L * L), 0, 1);
          if (s > 0.92) continue; const ex = qx - dx * s, ey = qy - dy * s, ez = qz - dz * s; if (Math.hypot(ex, ey, ez) < 0.36) return true;
        }
      }
      for (const s of F.solids || []) { if (s.box ? this.segBox(p, h, s.box) : this.segSph(p, h, s.s)) return true; }
      const W = this.world(); if (W && W.ray) { try { const v = this._rv || (this._rv = { x: 0, y: 0, z: 0 }), dd = this._rd || (this._rd = { x: 0, y: 0, z: 0 }); v.x = h[0]; v.y = h[1]; v.z = h[2]; dd.x = -dx / L; dd.y = -dy / L; dd.z = -dz / L; const r = W.ray(v, dd, L); if (r && r.t < L - 0.2) return true; } catch (e) {} }
      return false;
    },
    // the segment p -> h crosses (or p is inside) a box [x0, y0, z0, x1, y1, z1] (+0.2 m) / a sphere [x, y, z, r]
    segBox(p, h, b) {
      let t0 = 0, t1 = 1;
      for (let i = 0; i < 3; i++) { const lo = b[i] - 0.2, hi = b[i + 3] + 0.2, d = h[i] - p[i];
        if (Math.abs(d) < 1e-6) { if (p[i] < lo || p[i] > hi) return false; continue; }
        let a = (lo - p[i]) / d, c = (hi - p[i]) / d; if (a > c) { const q = a; a = c; c = q; } t0 = Math.max(t0, a); t1 = Math.min(t1, c); if (t0 > t1) return false; }
      return t0 < 0.97;
    },
    segSph(p, h, s) { const dx = h[0] - p[0], dy = h[1] - p[1], dz = h[2] - p[2], L2 = dx * dx + dy * dy + dz * dz || 1, qx = s[0] - p[0], qy = s[1] - p[1], qz = s[2] - p[2], k = clamp((qx * dx + qy * dy + qz * dz) / L2, 0, 0.97); return Math.hypot(qx - dx * k, qy - dy * k, qz - dz * k) < s[3]; },
    single(id, o) {
      o = o || {};
      const F = this.fl; if (!F) return null; const a = F.by[id]; if (!a) return null;
      // whom they talk to: o.to, else the nearest other person in front of them, else straight ahead
      let to = o.to ? F.by[o.to] : null;
      if (!to) { let best = 1e9; for (const b of F.actors) { if (b === a || b.hide) continue; const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), f = (dx * Math.sin(a.h) + dz * Math.cos(a.h)) / (d || 1); const sc = d * (1.6 - f); if (sc < best && d < 9) { best = sc; to = b; } } }
      const hd = this.headOf(a), pd = to ? Math.hypot(to.x - a.x, to.z - a.z) : 4;
      let dir = a.h; if (o.to && to) dir = a.h + clamp(wrapA(Math.atan2(to.x - a.x, to.z - a.z) - a.h), -0.7, 0.7);
      const n = (F.nS = F.nS || {})[id] = (F.nS[id] || 0) + 1;
      const d = clamp(o.d || Math.min(2.5, pd * 0.62), 1.1, 3.2), hF = o.frame || [1.0, 1.45, 0.9][(n - 1) % 3];
      let side = o.side || (this._side = -(this._side || 1)), pos = null, dist = d;
      const angs = [o.ang || 0.42, 0.62, 0.84, 0.25, 1.05, 1.3];
      for (let tries = 0; tries < angs.length * 2 && !pos; tries++) {
        const an = dir + side * angs[tries >> 1], p = [hd[0] + Math.sin(an) * d, hd[1] - 0.03 + (o.dy || 0), hd[2] + Math.cos(an) * d];
        if (!this.blocked(p, hd, [a.id]) && !this.behind(p, hd)) pos = p; else side = -side;
      }
      if (!pos) { for (const dd of [1.6, 1.25]) { const an = dir + side * 0.3, p = [hd[0] + Math.sin(an) * dd, hd[1] - 0.03, hd[2] + Math.cos(an) * dd]; if (!this.blocked(p, hd, [a.id])) { pos = p; dist = dd; break; } } }
      if (!pos) { const an = dir + side * 0.3; dist = 1.25; pos = [hd[0] + Math.sin(an) * dist, hd[1] - 0.03, hd[2] + Math.cos(an) * dist]; }
      const fov = 2 * Math.atan(hF / 2 / dist) * 180 / Math.PI;
      const ox = pos[0] - hd[0], oz = pos[2] - hd[2], push = o.push === undefined ? 0.06 : o.push;
      return { dur: o.dur || 8, near: 0.25, dof: o.dof ? a.id : null, dofR: 1.8, fov, ease: 'lin', shake: o.shake === undefined ? 0.006 : o.shake,
        fn: (k, ct, out) => { const h = this.headOf(a, this._hd || (this._hd = [0, 0, 0])), s = 1 - push * k; out.p[0] = h[0] + ox * s; out.p[1] = h[1] - 0.03 + (o.dy || 0); out.p[2] = h[2] + oz * s; out.l[0] = h[0]; out.l[1] = h[1] - 0.09 - hF * 0.08 - (o.low || 0); out.l[2] = h[2]; out.fov = fov; } };
    },
    // something big and near right behind the subject (F.avoid: [{ x, y, z, r }]) makes a bad background
    behind(p, h) {
      const F = this.fl; if (!F || !F.avoid) return false;
      const dx = h[0] - p[0], dy = h[1] - p[1], dz = h[2] - p[2], L = Math.hypot(dx, dy, dz) || 1;
      for (const v of F.avoid) {
        const qx = v.x - p[0], qy = v.y - p[1], qz = v.z - p[2], D = Math.hypot(qx, qy, qz) || 1; if (D > (v.far || 26)) continue;
        const c = (qx * dx + qy * dy + qz * dz) / (D * L); if (c > Math.cos(Math.atan((v.r + 1.4) / D) + 0.2)) return true;
      }
      return false;
    },
    two(ia, ib, o) {
      o = o || {};
      const F = this.fl; if (!F) return null; const A = F.by[ia], B = F.by[ib]; if (!A || !B) return null;
      const mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2, sep = Math.hypot(B.x - A.x, B.z - A.z) || 1, ny = (A.y + B.y) / 2 + Math.min(A.hh, B.hh) - 0.12;
      const nx = -(B.z - A.z) / sep, nz = (B.x - A.x) / sep, d = clamp((sep + 1.6) / (2 * Math.tan(0.36)), 2.4, 8);
      let side = o.side || 1, pos = null;
      for (let tries = 0; tries < 4 && !pos; tries++) {
        const sw = tries > 1 ? 0.35 * (tries === 2 ? 1 : -1) : 0, ca = Math.cos(sw), sa = Math.sin(sw), vx = nx * ca - nz * sa, vz = nx * sa + nz * ca;
        const p = [mx + vx * d * side, ny + (o.dy || 0.05), mz + vz * d * side];
        if (!this.blocked(p, [mx, ny, mz], [ia, ib])) pos = p; else side = -side;
      }
      if (!pos) pos = [mx + nx * d, ny, mz + nz * d];
      return { dur: o.dur || 8, near: 0.3, fov: o.fov || 40, ease: 'lin', shake: 0.008, dof: null,
        fn: (k, ct, out) => { out.p[0] = pos[0] + (mx - pos[0]) * 0.05 * k; out.p[1] = pos[1]; out.p[2] = pos[2] + (mz - pos[2]) * 0.05 * k; out.l[0] = (A.x + B.x) / 2; out.l[1] = ny - 0.08; out.l[2] = (A.z + B.z) / 2; out.fov = o.fov || 40; } };
    },
    group(ids, o) {
      o = o || {};
      const F = this.fl; if (!F) return null; const L = (ids || F.actors.map(a => a.id)).map(i => F.by[i]).filter(a => a && !a.hide); if (!L.length) return null;
      // o.at { id: [x, z] }: where they will stand (a group still walking in is framed on its marks)
      const X = a => (o.at && o.at[a.id] ? o.at[a.id][0] : a.x), Z = a => (o.at && o.at[a.id] ? o.at[a.id][1] : a.z);
      let cx = 0, cz = 0, cy = 0; for (const a of L) { cx += X(a); cz += Z(a); cy += a.y + a.hh; } cx /= L.length; cz /= L.length; cy /= L.length;
      let R = 0.8; for (const a of L) R = Math.max(R, Math.hypot(X(a) - cx, Z(a) - cz) + 0.5);
      const fov = o.fov || 42, d = clamp(R / Math.tan(fov * Math.PI / 360) * 1.05, 3, 30), hdg = o.from !== undefined ? o.from : 0, up = o.up === undefined ? 1.2 : o.up;
      const p = [cx + Math.sin(hdg) * d, cy + up, cz + Math.cos(hdg) * d], dr = o.drift || 0;
      return { dur: o.dur || 8, near: 0.3, fov, ease: 'lin', shake: 0.01,
        fn: (k, ct, out) => { out.p[0] = p[0] + Math.cos(hdg) * dr * k; out.p[1] = p[1]; out.p[2] = p[2] - Math.sin(hdg) * dr * k; out.l[0] = cx; out.l[1] = cy - 0.35 - (o.low || 0); out.l[2] = cz; out.fov = fov; } };
    },
    camOf(spec, who) {
      if (!spec) return null;
      if (typeof spec === 'function') return spec();
      if (typeof spec !== 'string') return spec;
      if (spec === 'single') return this.single(who);
      if (spec.indexOf('single:') === 0) return this.single(spec.slice(7));
      if (spec.indexOf('two:') === 0) { const p = spec.slice(4).split(','); return this.two(p[0], p[1]); }
      if (spec === 'group') return this.group();
      return null;
    },
    // the beat runner: lines, cuts, waits, events (each beat after the previous one is over)
    line(who, key, o) {
      const d = this.say(who, key, o); const F = this.fl; if (F) { F.speaker = who; F.talkT = Math.max(0, d - 0.25); } return d;
    },
    play(beats, done, delay) {
      const run = this.run; let i = 0;
      const next = () => {
        if (run !== this.run) return;
        if (i >= beats.length) { if (done) done(); return; }
        const b = beats[i++]; let d = 0, gap = 0.28;
        if (b && b.cond) { const t0 = this.fl ? this.fl.t : 0, mx = b.max || 12; const poll = () => { if (run !== this.run) return; let ok = true; try { ok = !!b.cond() || !this.fl || this.fl.t - t0 > this.k(mx); } catch (e) {} if (ok) this.at(this.k(b.gap || 0), next); else this.at(this.k(0.1), poll); }; poll(); return; }
        try {
          if (!b) gap = 0;
          else if (typeof b === 'function') { b(); gap = 0; }
          else if (Array.isArray(b)) { if (b[3]) { const c = this.camOf(b[3], b[0]); if (c) this.cut(c); } d = this.line(b[0], b[1], b[2]); if (b[4] !== undefined) gap = b[4]; }
          else {
            gap = b.gap !== undefined ? b.gap : 0;
            if (b.fn) b.fn();
            if (b.cam) { const c = this.camOf(b.cam, b.say && b.say[0]); if (c) this.cut(c); }
            if (b.say) { d = this.line(b.say[0], b.say[1], b.say[2]); if (b.gap === undefined) gap = 0.28; }
            if (b.wait !== undefined) d = Math.max(d, this.k(b.wait));
            if (b.until !== undefined && this.fl) d = Math.max(d, this.k(b.until - (this.fl.ft || 0)));
          }
        } catch (e) { console.error(e); }
        this.at(d + this.k(gap), next);
      };
      this.at(this.k(delay || 0), next);
    },
    // a caption on the film: a place / a name card (o.name = the big line, o.sub, o.side 'l' | 'r')
    sup(text, sub, sec, cls) {
      const $ = this.$; if (!$ || !$.sup) return; const run = this.run, tok = this._supTok = (this._supTok || 0) + 1;   // a newer caption keeps its own time
      $.supT.textContent = text || ''; $.supS.textContent = sub || ''; $.sup.className = 'c4-sup on' + (cls ? ' ' + cls : '');
      this.at(this.k(sec || 4), () => { if (this.$ && run === this.run && tok === this._supTok) this.$.sup.classList.remove('on'); });
    },
    supOff() { if (this.$ && this.$.sup) this.$.sup.classList.remove('on'); },
    // a plain mesh group of the story's own, freed with the props
    own(group) { const W = this.world(); if (!W || !group) return group; W.scene.add(group); this.props.push({ group, _own: true, dispose: () => group.traverse(o => { if (o.isMesh) { try { o.geometry.dispose(); } catch (e) {} } }) }); return group; },
    kitMesh(build, mat) { if (!window.HLAKit || !HLAKit.geo) return null; try { const g = HLAKit.geo(); build(g); const m = HLAKit.mesh(g, mat || 'paint'); m.castShadow = true; m.receiveShadow = true; return m; } catch (e) { console.error(e); return null; } },
    vehicleProp(kind, o) { const W = this.world(); if (!W || !window.HLAKit) return null; try { const v = HLAKit.vehicle(kind, o || {}); v._own = true; W.scene.add(v.group); this.props.push(v); return v; } catch (e) { console.error(e); return null; } },
    heliProp(kind, o) { const W = this.world(); if (!W || !window.HFly || !HFly.heli) return null; try { const r = HFly.heli(kind, Object.assign({ H: this.H }, o || {})); if (!r) return null; r._own = true; W.scene.add(r.group); this.props.push(r); return r; } catch (e) { console.error(e); return null; } },
    fxOf() { const W = this.world(); try { return W && window.HLAKit ? HLAKit.fx(W.scene) : null; } catch (e) { return null; } },
    // a positional engine loop the film owns (stopped at the next film / hold)
    loopOn(name, o) { if (!window.HAudio || !HAudio.loop) return null; try { const h = HAudio.loop(name, o); if (h) (this._loops || (this._loops = [])).push(h); return h; } catch (e) { return null; } },
    loopsOff() { for (const h of this._loops || []) { try { h.stop(0.4); } catch (e) {} } this._loops = []; },
  });
  /* ============================================================================ step 1: the opening (land) */
  const J = { x: 2770, z: 1160, h: -Math.PI / 2 }, RX = 2950;
  const DOOR_Z = 10;                       // the airstair door: local x +1.3 (the jet's left side), local z 10
  const VAN = { x: 2749, z: 1181.2, h: Math.PI / 2 }, SUN = { x: 2750.2, z: 1179.85 };
  const SPOT = { gefen: [2751.0, 1177.5], yoav: [2752.7, 1177.25], hadar: [2748.9, 1177.0], ido: [2753.9, 1178.35], nehorai: [2747.6, 1178.25], dolev: [2750.1, 1175.85] };
  // the jet's local -> world (rotation y = h only, on the stand)
  const jw = (lx, lz) => [J.x + lx * Math.cos(J.h) + lz * Math.sin(J.h), J.z - lx * Math.sin(J.h) + lz * Math.cos(J.h)];
  // the executive terminal by the stand (dressStand): wing A (east face glass, the entrance under a canopy at ENT) and wing B (south face
  // glass, behind the six); the sidewalk on a 0.15 m kerb, the service lane in front of wing A with the crosswalk CW to the meet
  const FBO = { ax0: 2700, ax1: 2728, az0: 1150, az1: 1214, bx0: 2700, bx1: 2748, bz0: 1122, h: 8.2 }, ENT = { z: 1173.2, w: 6 };
  const LANE = { x0: 2732, x1: 2742, xc: 2737, zN: 1153.5, zS: 1262 }, CW = { z0: 1171, z1: 1175.4 };
  const PLANT = [[2728.9, 1158], [2728.9, 1164], [2728.9, 1183], [2728.9, 1195], [2728.9, 1207], [2736, 1151], [2745, 1151]];
  const TALL = [[2695, 1131, 1], [2694, 1158, 0], [2696, 1188, 1], [2693, 1212, 0], [2746, 1270, 1], [2776, 1272, 0], [2806, 1269, 1], [2836, 1271, 0], [2866, 1268, 0]];
  const CONES = [[2753.2, 1157.4], [2753.2, 1162.6], [2771, 1175.6], [2771, 1144.4], [2786.8, 1160]];
  const GPU = { x: 2752.6, z: 1154.9 }, TUG = { x: 2778, z: 1169 }, SHUT = { x: 2733.4, z: 1162 }, JET2 = { x: 2797, z: 1214, h: -Math.PI / 2 };
  const CARS = [{ k: 'van', c: '#f1f1ec', s: 7, x: SHUT.x, z: SHUT.z, h: Math.PI }, { k: 'sedan', c: '#1d2b3a', s: 2, x: 2733.4, z: 1186.5, h: Math.PI },
    { k: 'suv', c: '#e6e3dc', s: 4, x: 2733.4, z: 1193.5, h: Math.PI, lite: false }, { k: 'sedan', c: '#7a1f24', s: 5, x: 2733.4, z: 1200.5, h: Math.PI, lite: false },
    { k: 'sedan', c: '#e3ad22', s: 1, x: 2773.5, z: 1221, h: -0.6, lite: false }, { k: 'van', c: '#dcdcd6', s: 9, x: 2790.5, z: 1219.6, h: -Math.PI / 2, lite: false }];
  const FOLK = [{ seed: 3, pts: [[2731.2, 1157], [2731.2, 1213]], v: 1.25, y: 0.15 }, { seed: 8, pts: [[2730.6, 1210], [2730.6, 1156]], v: 1.1, y: 0.15, lite: false },
    { seed: 12, pts: [[2733, 1152.5], [2749.5, 1152.5]], v: 1.15, y: 0.15 }, { seed: 5, x: 2729.2, z: 1161, h: Math.PI / 2, y: 0.15 },
    { seed: 21, x: 2753.9, z: 1156.6, h: 0.32 }, { seed: 26, x: 2776.2, z: 1171.2, h: 1.9, lite: false }];
  // the van: up the service lane from the south, then right into its spot by the stairs; and out east past the tail
  const VAN_IN = [[2738.6, 1252], [2738.7, 1222], [2738.9, 1196], [2741.6, 1184.6], [2749, 1181.2]];
  const VAN_OUT = [[2749, 1181.2], [2762, 1184.2], [2790, 1185.6], [2814, 1180], [2842, 1170]];
  Object.assign(S4, {
    CSSF: `
    #c4-ui .c4-sup { position:absolute; left:5%; top:calc(7.5vh + 18px); opacity:0; transform:translateX(-12px); transition:opacity .7s, transform .7s; text-shadow:0 2px 10px rgba(0,0,0,.85); }
    [dir="rtl"] #c4-ui .c4-sup { left:auto; right:5%; text-align:right; transform:translateX(12px); }
    #c4-ui .c4-sup.on { opacity:1; transform:none; }
    #c4-ui .c4-sup b { display:block; font:700 clamp(12px, 2.3vh, 17px)/1.2 var(--body, system-ui); letter-spacing:6px; text-transform:uppercase; color:#fff; }
    #c4-ui .c4-sup span { display:block; font:500 clamp(11px, 1.9vh, 14px)/1.3 var(--body, system-ui); letter-spacing:2px; opacity:.75; margin-top:3px; }
    #c4-ui .c4-sup b::before { content:''; display:inline-block; width:26px; height:2px; background:#ffc94a; vertical-align:middle; margin-inline-end:10px; }
    #c4-ui .c4-sup.name { top:auto; bottom:calc(7.5vh + 26%); }
    #c4-ui .c4-sup.name b { font:400 clamp(34px, 7.4vh, 66px)/1 'Bebas Neue','Secular One',sans-serif; letter-spacing:5px; color:#ffb35c; text-transform:none; }
    [dir="rtl"] #c4-ui .c4-sup.name b { font-family:'Secular One','Bebas Neue',sans-serif; letter-spacing:1px; }
    #c4-ui .c4-sup.name b::before { display:none; }
    #c4-ui .c4-sup.name span { font:700 clamp(12px, 2.2vh, 16px)/1.2 var(--body, system-ui); letter-spacing:4px; text-transform:uppercase; opacity:.92; margin-top:6px; border-top:2px solid #ffc94a; padding-top:6px; display:inline-block; }
    `,
    // the airstair (it unfolds from the door), the doorway, the landing lights: children of the map's jet
    jetKit(W) {
      const T = this.H.T, jg = W.jet && W.jet.group; if (!jg) return null;
      const kit = { stairP: null, lights: null };
      const st = this.kitMesh(g => {
        const L = 3.62, n = 8;
        g.col('#cfd2d6').rm(0.45, 0.6);
        g.box(L / 2, -0.06, 0.37, L, 0.05, 0.05); g.box(L / 2, -0.06, -0.37, L, 0.05, 0.05);   // stringers
        for (let i = 0; i < n; i++) { const x = (i + 0.6) * L / n; g.push().tr(x, 0, 0).rz(0.588).box(0, -0.02, 0, 0.27, 0.035, 0.72).pop(); }
        g.col('#2b2e33').rm(0.6, 0.4);
        for (const zz of [0.39, -0.39]) { g.push().tr(0, 0, zz).rz(0).box(L / 2, 0.86, 0, L, 0.035, 0.035).pop(); for (let i = 1; i < 5; i++) g.box(i * L / 5, 0.0, zz, 0.025, 0.86, 0.025); }
      }, 'paint');
      if (st) { const piv = new T.Group(); piv.position.set(1.28, 2.03, DOOR_Z); piv.add(st); piv.rotation.z = 1.35; piv.visible = false; jg.add(piv); kit.stairP = piv; this.props.push({ group: piv, _own: true, dispose: () => { try { st.geometry.dispose(); } catch (e) {} } }); }
      // the doorway: a dark strip that follows the hull's curve (radius 1.3 round y 2.9 here)
      const dw = this.kitMesh(g => { g.col('#101215').rm(0.8, 0.1); const ys = [2.03, 2.4, 2.8, 3.2, 3.58]; for (let i = 0; i < ys.length - 1; i++) { const y0 = ys[i], y1 = ys[i + 1], x0 = Math.sqrt(Math.max(0, 1.69 - (y0 - 2.9) * (y0 - 2.9))) + 0.012, x1 = Math.sqrt(Math.max(0, 1.69 - (y1 - 2.9) * (y1 - 2.9))) + 0.012; g.quad([x0, y0, DOOR_Z + 0.43], [x0, y0, DOOR_Z - 0.43], [x1, y1, DOOR_Z - 0.43], [x1, y1, DOOR_Z + 0.43]); } }, 'paint2');
      if (dw) { dw.visible = false; jg.add(dw); kit.door = dw; this.props.push({ group: dw, _own: true, dispose: () => { try { dw.geometry.dispose(); } catch (e) {} } }); }
      // the landing lights (nose gear, wing roots): on for the approach and the taxi
      const ll = this.kitMesh(g => { g.col('#fff6e0').rm(0.3, 0, 7, 0); g.box(0, 1.05, 10.95, 0.34, 0.22, 0.08); for (const x of [-2.3, 2.3]) g.box(x, 2.05, 2.62, 0.4, 0.16, 0.08); }, 'paint');
      if (ll) { ll.castShadow = false; jg.add(ll); kit.lights = ll; this.props.push({ group: ll, _own: true, dispose: () => { try { ll.geometry.dispose(); } catch (e) {} } }); }
      return kit;
    },
    // the stand at VAN DORA's executive terminal (look-09): the terminal's glass front behind the meet (wing A: its east face,
    // the entrance, the canopy, the crosswalk to the stand; wing B: its south face behind the six), the kerb and the sidewalk
    // with bollards and planted palms, the service lane (lane paint, a zebra crosswalk), the stand's lead-in line and stop bar,
    // a GPU at the nose, a tug with two luggage carts, cones; cars and the hotel shuttle at the kerb, a second jet on the next
    // stand, tall palms behind the roof and along the apron's edge, a few people walking (fewer on low). All story props: gone
    // at the next black hold. Returns { solids, tick(dt) }.
    dressStand(W) {
      const T = this.H.T, q = this.H.q, low = q === 'low', ph = typeof Input !== 'undefined' && !!Input.touchMode, lite = low || ph, A = FBO;
      const y0 = W.ground(2736, 1180), KB = 0.15, out = { solids: [], tick: null };
      // 1. the building frame, the kerb, the paint, the bollards, the planters, the ground equipment: one paint mesh
      const frame = this.kitMesh(g => {
        const band = (x0, z0, x1, z1) => { g.col('#d6d2c8').rm(0.85, 0); g.box((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, 0.6, z1 - z0); g.box((x0 + x1) / 2, y0 + A.h - 1.0, (z0 + z1) / 2, x1 - x0, 1.0, z1 - z0);
          g.col('#bdb8ad').rm(0.9, 0); g.box((x0 + x1) / 2, y0 + A.h, (z0 + z1) / 2, x1 - x0 + 0.3, 0.45, z1 - z0 + 0.3, { skip: 'b' }); };
        band(A.ax0, A.az0, A.ax1, A.az1); band(A.bx0, A.bz0, A.bx1, A.bz0 + 0.01 + (A.az0 - A.bz0));
        // the walls nobody looks at (west / north) in stucco; the glass is its own mesh
        g.col('#cfc8ba').rm(0.9, 0); g.box(A.ax0 + 0.2, y0 + 0.6, (A.bz0 + A.az1) / 2, 0.4, A.h - 1.6, A.az1 - A.bz0); g.box((A.bx0 + A.bx1) / 2, y0 + 0.6, A.bz0 + 0.2, A.bx1 - A.bx0, A.h - 1.6, 0.4);
        // mullion fins every 6 m on the glass faces
        g.col('#3a3f45').rm(0.5, 0.6);
        for (let z = A.az0 + 6; z < A.az1; z += 6) g.box(A.ax1 + 0.12, y0 + 0.6, z, 0.24, A.h - 1.6, 0.16);
        for (let x = A.ax1 + 4; x < A.bx1; x += 6) g.box(x, y0 + 0.6, A.az0 + 0.12, 0.16, A.h - 1.6, 0.24);
        for (let z = A.bz0 + 6; z < A.az0; z += 6) g.box(A.bx1 + 0.12, y0 + 0.6, z, 0.24, A.h - 1.6, 0.16);
        // the entrance canopy over the sidewalk (wing A, facing the crosswalk) and its posts; the doors' dark frame
        g.col('#e9e6df').rm(0.6, 0.2); g.box(A.ax1 + 2.0, y0 + 3.8, ENT.z, 4.0, 0.32, ENT.w + 2); g.col('#2c3036').rm(0.4, 0.7);
        for (const s of [-1, 1]) g.cyl(A.ax1 + 3.7, y0 + KB, ENT.z + s * (ENT.w / 2 + 0.6), 0.09, 0.09, 3.66, 8, {});
        g.box(A.ax1 + 0.06, y0, ENT.z, 0.12, 2.8, ENT.w + 0.3, { skip: 'b' });
        // the sidewalk (raised kerb) along both glass faces
        g.col('#c9c6be').rm(0.85, 0); g.box((A.ax1 + LANE.x0) / 2, y0, (A.az0 + A.az1) / 2 + 2, LANE.x0 - A.ax1, KB, A.az1 - A.az0 + 4, { skip: 'b' });
        g.box((A.ax1 + A.bx1 + 2) / 2, y0, (A.az0 + LANE.zN) / 2, A.bx1 + 2 - A.ax1, KB, LANE.zN - A.az0, { skip: 'b' });
        // the service lane (darker asphalt), its paint, the zebra crosswalk; the stand's lead-in line, stop bar and safety box
        const flat = (x0, z0, x1, z1, y) => g.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]);
        g.col('#4a4b4d').rm(0.95, 0); flat(LANE.x0, LANE.zN, LANE.x1, LANE.zS, y0 + 0.012);
        g.col('#e8e6de').rm(0.7, 0); for (let z = LANE.zN + 3; z < LANE.zS - 2; z += 6) if (z + 3 < CW.z0 - 0.5 || z > CW.z1 + 0.5) flat(LANE.xc - 0.07, z, LANE.xc + 0.07, z + 3, y0 + 0.022);
        flat(LANE.x1 - 0.32, LANE.zN + 2, LANE.x1 - 0.18, CW.z0 - 0.6, y0 + 0.022); flat(LANE.x1 - 0.32, CW.z1 + 0.6, LANE.x1 - 0.18, LANE.zS, y0 + 0.022);
        for (let x = LANE.x0 + 0.4; x < LANE.x1 - 0.3; x += 1.0) flat(x, CW.z0, x + 0.5, CW.z1, y0 + 0.024);
        g.col('#e2b43a').rm(0.7, 0); flat(J.x - 15.6, J.z - 0.08, 2860, J.z + 0.08, y0 + 0.022); flat(J.x - 16.6, J.z - 1.6, J.x - 16.1, J.z + 1.6, y0 + 0.022);
        g.col('#c0392b').rm(0.7, 0); for (const [x0, z0, x1, z1] of [[2752, 1143.6, 2792, 1143.8], [2752, 1172.6, 2792, 1172.8], [2791.8, 1143.6, 2792, 1172.8]]) for (let x = x0; x < x1 + 0.01; x += 2.4) if (z1 - z0 < 1) flat(x, z0, Math.min(x1, x + 1.4), z1, y0 + 0.022); else for (let z = z0; z < z1; z += 2.4) flat(x0, z, x1, Math.min(z1, z + 1.4), y0 + 0.022);
        // bollards along the kerb (yellow, a white band) except at the crosswalk
        const bol = (x, z) => { g.col('#d9a520').rm(0.6, 0.2).cyl(x, y0 + KB, z, 0.11, 0.11, 0.95, 8, {}); g.col('#f2f0ea').cyl(x, y0 + KB + 0.62, z, 0.115, 0.115, 0.12, 8, { caps: '' }); };
        for (let z = A.az0 + 6; z < A.az1 + 2; z += 3) if (z < CW.z0 - 0.4 || z > CW.z1 + 0.4) bol(LANE.x0 - 0.3, z);
        for (let x = A.ax1 + 2; x < A.bx1 + 1; x += 3) bol(x, LANE.zN - 0.3);
        // planters (the palms go in them)
        g.col('#b9b2a4').rm(0.9, 0); for (const p of PLANT) g.box(p[0], y0 + KB, p[1], 1.5, 0.55, 1.5); g.col('#4a3a2a').rm(1, 0); for (const p of PLANT) g.box(p[0], y0 + KB + 0.55, p[1], 1.3, 0.02, 1.3, { skip: 'b' });
        // the GPU at the nose (a cart with its cable), the tug and two luggage carts, suitcases
        g.col('#e8e4da').rm(0.6, 0.2); g.box(GPU.x, y0 + 0.25, GPU.z, 1.7, 1.05, 1.15); g.col('#2b2d31').rm(0.7, 0.2); for (const s of [-1, 1]) for (const t2 of [-1, 1]) g.cyl(GPU.x + s * 0.6, y0, GPU.z + t2 * 0.62, 0.2, 0.2, 0.12, 8, { caps: 'bt' });
        g.box((GPU.x + J.x - 13.6) / 2 + 0.4, y0 + 0.03, (GPU.z + J.z - 0.9) / 2, Math.abs(J.x - 13.6 - GPU.x), 0.05, 0.06);
        const tx = TUG.x, tz = TUG.z; g.col('#3f6fb0').rm(0.5, 0.3); g.box(tx, y0 + 0.3, tz, 2.6, 0.75, 1.5); g.box(tx + 0.5, y0 + 1.05, tz, 0.9, 0.55, 1.4); g.col('#1c1e22').rm(0.6, 0.3);
        for (const s of [-1, 1]) for (const t2 of [-0.9, 0.9]) g.push().tr(tx + t2, y0 + 0.32, tz + s * 0.72).rx(Math.PI / 2).cyl(0, -0.1, 0, 0.32, 0.32, 0.2, 10, { caps: 'bt' }).pop();
        const BAGS = ['#2b2f3a', '#7a2e2e', '#c8a060', '#3d5a3d', '#585858', '#9a4a8a', '#202020', '#b5b0a5'];
        for (let c = 0; c < 2; c++) { const cx = tx + 3.4 + c * 3.4; g.col('#8a8f96').rm(0.5, 0.6); g.box(cx, y0 + 0.42, tz, 2.6, 0.08, 1.4);
          for (const s of [-1, 1]) { g.box(cx, y0 + 0.5, tz + s * 0.68, 2.6, 0.5, 0.04); } g.col('#1c1e22').rm(0.6, 0.3); for (const s of [-1, 1]) for (const t2 of [-0.95, 0.95]) g.cyl(cx + t2, y0, tz + s * 0.6, 0.16, 0.16, 0.1, 8, {});
          for (let b = 0; b < 4; b++) { g.col(BAGS[(b + c * 3) % BAGS.length]).rm(0.6, 0.1); g.box(cx - 0.9 + b * 0.6, y0 + 0.5, tz - 0.25 + (b % 2) * 0.45, 0.52, 0.62 + (b % 3) * 0.08, 0.34); } }
        // a row of empty luggage carts staged on the apron south of the stand (the van shot's left side)
        g.col('#8a8f96').rm(0.5, 0.6); for (let c = 0; c < 3; c++) { const cx = 2752 + c * 3.1, cz = 1214; g.box(cx, y0 + 0.42, cz, 2.6, 0.08, 1.4); for (const s of [-1, 1]) g.box(cx, y0 + 0.5, cz + s * 0.68, 2.6, 0.5, 0.04); }
        g.col('#1c1e22').rm(0.6, 0.3); for (let c = 0; c < 3; c++) for (const s of [-1, 1]) for (const t2 of [-0.95, 0.95]) g.cyl(2752 + c * 3.1 + t2, y0, 1214 + s * 0.6, 0.16, 0.16, 0.1, 8, {});
        // two suitcases by the door of the shuttle (the walker's)
        g.col('#2b2f3a').rm(0.6, 0.1); g.box(LANE.x0 - 1.4, y0 + KB, SHUT.z - 3.6, 0.46, 0.66, 0.28); g.col('#a0442e'); g.box(LANE.x0 - 1.0, y0 + KB, SHUT.z - 3.4, 0.38, 0.5, 0.24);
      }, 'paint');
      if (frame) this.own(frame);
      // 2. the curtain wall (the kit's glass: 3 m bays, the sky in it)
      const glass = this.kitMesh(g => {
        g.col('#ffffff').rm(1, 0);
        g.quad([A.ax1, y0 + 0.6, A.az1], [A.ax1, y0 + 0.6, A.az0], [A.ax1, y0 + A.h - 1.0, A.az0], [A.ax1, y0 + A.h - 1.0, A.az1]);   // wing A, east (+x)
        g.quad([A.ax1, y0 + 0.6, A.az1], [A.ax0, y0 + 0.6, A.az1], [A.ax0, y0 + A.h - 1.0, A.az1], [A.ax1, y0 + A.h - 1.0, A.az1]).quad([A.ax0, y0 + 0.6, A.az1], [A.ax1, y0 + 0.6, A.az1], [A.ax1, y0 + A.h - 1.0, A.az1], [A.ax0, y0 + A.h - 1.0, A.az1]);   // wing A, south
        g.quad([A.ax1, y0 + 0.6, A.az0], [A.bx1, y0 + 0.6, A.az0], [A.bx1, y0 + A.h - 1.0, A.az0], [A.ax1, y0 + A.h - 1.0, A.az0]);   // wing B, south (+z): behind the six
        g.quad([A.bx1, y0 + 0.6, A.az0], [A.bx1, y0 + 0.6, A.bz0], [A.bx1, y0 + A.h - 1.0, A.bz0], [A.bx1, y0 + A.h - 1.0, A.az0]);   // wing B, east
      }, window.HLAKit && HLAKit.mat ? HLAKit.mat.glass : 'paint');
      if (glass) { glass.castShadow = false; this.own(glass); }
      // 3. the name on the roof band, east and south (a canvas of the story's own)
      try {
        const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 64; const c = cv.getContext('2d');
        c.fillStyle = '#d6d2c8'; c.fillRect(0, 0, 1024, 64); c.fillStyle = '#1f3a5c'; c.font = '700 44px "Bebas Neue", "Arial Narrow", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('V A N   D O R A   ·   E X E C U T I V E   T E R M I N A L', 512, 34);
        const tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding; tex.anisotropy = 4;
        const mat = new T.MeshStandardMaterial({ map: tex, roughness: 0.85, metalness: 0 }), geo = new T.PlaneGeometry(26, 1.6);
        const grp = new T.Group();
        const m1 = new T.Mesh(geo, mat); m1.position.set(A.ax1 + 0.03, y0 + A.h - 0.5, ENT.z); m1.rotation.y = Math.PI / 2; grp.add(m1);
        const m2 = new T.Mesh(geo, mat); m2.position.set((A.ax1 + A.bx1) / 2 + 2, y0 + A.h - 0.5, A.az0 + 0.03); m2.scale.set(0.62, 1, 1); grp.add(m2);
        this.own(grp); this.props.push({ _own: true, dispose: () => { try { geo.dispose(); mat.dispose(); tex.dispose(); } catch (e) {} } });
      } catch (e) { console.error(e); }
      // 4. palms (instanced): date palms in the planters, tall fan palms behind the roof and along the apron's south edge; cones
      if (window.HLAKit && HLAKit.scatter) {
        const L = [], lod = lite ? 1 : 0;
        for (const p of PLANT) L.push({ name: 'palmDate', x: p[0], y: y0 + KB + 0.55, z: p[1], h: p[0] * 7 % 6.28, s: 0.8 + (p[1] % 3) * 0.06, opts: { h: 7.5, lod } });
        for (const p of TALL) if (!low || p[2]) L.push({ name: 'palm', x: p[0], y: W.ground(p[0], p[1]), z: p[1], h: p[0] % 6.28, s: 0.85 + (p[0] % 5) * 0.06, opts: { h: 20, lod } });
        for (const p of CONES) L.push({ name: 'cone', x: p[0], y: y0, z: p[1], h: 0 });
        const sc = HLAKit.scatter(L, W.scene); this.props.push({ group: sc, _own: true, dispose: () => { try { sc.userData.dispose(); } catch (e) {} } });
      }
      // 5. vehicles: the hotel shuttle and cars at the kerb (fewer on low / phones), a follow-me car by the next stand
      for (const v of CARS) { if (lite && v.lite === false) continue; const r = this.vehicleProp(v.k, { color: v.c, seed: v.s, lights: false }); if (r) { r.group.position.set(v.x, W.ground(v.x, v.z), v.z); r.group.rotation.y = v.h; } }
      out.solids.push({ box: [A.ax0, y0, A.bz0, A.ax1, y0 + A.h + 0.5, A.az1] }, { box: [A.ax1, y0, A.bz0, A.bx1, y0 + A.h + 0.5, A.az0] }, { box: [SHUT.x - 1.1, y0, SHUT.z - 3, SHUT.x + 1.1, y0 + 2.3, SHUT.z + 3] });
      // 6. the next stand: a second business jet (the map's own mesh, shared) parked nose-in
      if (!low) { try { const jm = W.jet && W.jet.group && W.jet.group.children.find(o => o.isMesh); if (jm) { const m = new T.Mesh(jm.geometry, jm.material); m.castShadow = true; m.userData.rlSkip = true; const gr = new T.Group(); gr.add(m); gr.position.set(JET2.x, W.ground(JET2.x, JET2.z), JET2.z); gr.rotation.y = JET2.h; W.scene.add(gr); this.props.push({ group: gr }); } } catch (e) { console.error(e); } }
      // 7. people: walkers on the sidewalks, a passenger waiting by the shuttle, the ground crew at the GPU and the tug
      const folk = [];
      const civ = (seed, o) => { if (!window.HModels || !HModels.person) return; let r = null; try { r = HModels.person('civ', { seed }); } catch (e) { return; } if (!r) return; try { if (HLAKit.casters) HLAKit.casters(r.group); } catch (e) {} W.scene.add(r.group); this.props.push({ group: r.group, _own: true, dispose: () => { try { r.dispose(); } catch (e) {} } }); const p = Object.assign({ r, i: 0, k: 0, t: seed * 0.37, x: o.pts ? o.pts[0][0] : o.x, z: o.pts ? o.pts[0][1] : o.z, h: o.h || 0, pose: o.pose || 'idle' }, o); folk.push(p); r.group.position.set(p.x, y0 + (p.y || 0), p.z); r.group.rotation.y = p.h; };
      for (const w of FOLK) if (!lite || w.lite !== false) civ(w.seed, w);
      out.tick = dt => {
        for (const p of folk) {
          const g = p.r.group; p.t += dt;
          if (p.pts) { const a = p.pts[p.i], b = p.pts[(p.i + 1) % p.pts.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; p.k += dt * (p.v || 1.3) / L; if (p.k >= 1) { p.k = 0; p.i = (p.i + 1) % p.pts.length; }
            const a2 = p.pts[p.i], b2 = p.pts[(p.i + 1) % p.pts.length]; p.x = lerp(a2[0], b2[0], p.k); p.z = lerp(a2[1], b2[1], p.k); const want = Math.atan2(b2[0] - a2[0], b2[1] - a2[1]); p.h += wrapA(want - p.h) * Math.min(1, dt * 6);
            try { p.r.setPose('walk', p.t * (p.v || 1.3) / 1.35, 1); } catch (e) {} }
          else { try { p.r.setPose(p.pose, p.t, 1); } catch (e) {} }
          g.position.set(p.x, y0 + (p.y || 0), p.z); g.rotation.y = p.h;
        }
      };
      return out;
    },
    jetLocal(lx, ly, lz, out) { const W = this.world(), jg = W && W.jet && W.jet.group; out = out || [0, 0, 0]; if (!jg) return out; const v = this._jv || (this._jv = new this.H.T.Vector3()); v.set(lx, ly, lz); jg.updateMatrixWorld(true); jg.localToWorld(v); out[0] = v.x; out[1] = v.y; out[2] = v.z; return out; },
    openLand() {
      this.setStep('land');
      const W = this.world();
      const F = W && this.flStart({ preset: 'dawn', from: 'night', ease: 24, amb: [0.35, { la: 0.6 }] });
      if (!F) { this.holdCard('land', 4, () => this.finish('land')); return; }
      const run = this.run, H = this.H, T = H.T, fx = this.fxOf(), fast = this.T.fast;
      try { HLA.setTime('night', 0); HLA.setTime('dawn', fast ? 3 : 26); } catch (e) {}
      this.music('la_dawn', 0); this.cine(true); this.fadeIn(2.2);
      const kit = this.jetKit(W) || {};
      const dress = this.dressStand(W); if (dress.solids.length) F.solids = (F.solids || []).concat(dress.solids);
      // the jet: on its approach (jt = HLA.jetPath time), then taxiing onto the stand, then parked
      const jet = { mode: 'path', t: 0, rate: 1, j0: 0, j1: 22, tt: 0, td: false, inside: 1 };
      const jmove = () => {
        if (jet.mode === 'path') { const s = HLA.jetPath(Math.min(jet.t, 22)); W.jet.move(s.x, s.y, s.z, s.h, s.pitch || 0, 0); }
        else if (jet.mode === 'taxi') { const D = 76, v0 = 2 * D / 12, a = v0 / 12, tt = Math.min(jet.tt, 12), d = v0 * tt - 0.5 * a * tt * tt; W.jet.move(J.x + D - d, 0, J.z, J.h, 0, 0); }
        else W.jet.park();
      };
      jmove();
      // Sunny's van (crosses the apron, parks by the stairs) and the people
      const van = this.vehicleProp('van', { color: '#c9b88e', seed: 3, lights: false });
      const vanTrack = { on: false, t: 0, D: 9, pts: VAN_IN, k: 0, out: false, ot: 0 };
      const vanAt = (x, z, h) => { if (!van) return; van.group.position.set(x, W.ground(x, z), z); van.group.rotation.y = h; };
      vanAt(VAN_IN[0][0], VAN_IN[0][1], Math.PI); if (van) van.group.visible = false;
      const crew = this.crew('plain'), A = {};
      const sunny = this.actor('sunny', this.rig('sunny'), SUN.x, SUN.z, Math.PI, { pose: 'lean', hide: true, talkMask: 'armR' });
      A.sunny = sunny;
      IDS.forEach((id, i) => { const [x, z] = jw(0.3, DOOR_Z), a = this.actor(id, crew[id], x, z, Math.PI * 0, { hide: true }); if (a) { a.h = 0; A[id] = a; } });
      // the stairs: from the door sill (local x 1.3, y 2.03) to the ground (local x 4.3)
      const stair = { k: 0, on: false };
      const [sx0, sz0] = jw(0.3, DOOR_Z), [sx1, sz1] = jw(1.3, DOOR_Z), [sx2, sz2] = jw(4.45, DOOR_Z);
      F.yfn = (x, z) => { if (Math.abs(x - sx1) > 0.8) return undefined; const lx = z - J.z; if (lx < -0.2 || lx > 4.45) return undefined; return lx < 1.3 ? 2.03 : lx > 4.3 ? 0 : lerp(2.03, 0, (lx - 1.3) / 3.0); };
      // cameras of the opening
      const C = {
        // low: lower and narrower (HLA shows tiles out to tileR + 0.6 x the height over 60 m: the tri budget)
        basin: this.H.q === 'low' ? { a: [-2050, 220, 2350], b: [-1985, 214, 2300], la: [260, 300, -260], lb: [200, 280, -240], fov: 32, dur: 14, ease: 'lin', far: 4200 }
          : { a: [-1500, 430, 1780], b: [-1240, 380, 1500], la: [260, 150, -260], lb: [240, 150, -240], fov: 50, dur: 14, ease: 'lin', far: 16000 },
        fwy: { a: [2180, 34, 250], b: [2080, 30, 285], la: [860, 6, 610], lb: [860, 6, 610], fov: 26, dur: 9, ease: 'lin' },
        // the sign sits in a notch behind a ridge (z -2770, 450 m): seen from high in front
        sign: { a: [-40, 640, -2590], b: [-75, 626, -2606], la: [-100, 398, -2846], lb: [-102, 399, -2846], fov: 26, dur: 9, ease: 'lin', far: 9000 },
        // a long lens from beside the runway: the jet low in frame (the title above it), the lens follows its size
        tele: { dur: 12, near: 1, far: 9000, ease: 'lin', fn: (k, ct, o) => { const j = W.jet, d = Math.hypot(j.x - 2878, j.y - 3.2, j.z - 300), fh = 34; o.p[0] = 2878; o.p[1] = 3.2; o.p[2] = 300; o.fov = 2 * Math.atan(fh / 2 / d) * 180 / Math.PI; o.l[0] = j.x; o.l[1] = j.y + 2.2 + fh * 0.2; o.l[2] = j.z; } },
        // over the nose: the runway coming up
        nose: { dur: 8, near: 0.15, far: 9000, ease: 'lin', noClamp: true, fn: (k, ct, o) => { this.jetLocal(0.95, 4.7, 7.6, o.p); this.jetLocal(0, 1.2 - 2 * k, 80, o.l); o.fov = 56; } },
        wing: { dur: 4, near: 0.2, ease: 'lin', noClamp: true, fn: (k, ct, o) => { this.jetLocal(1.9, 3.42, 1.6, o.p); this.jetLocal(10.5, 2.0, -5.2, o.l); o.fov = 58; } },
        edge: { dur: 8, near: 1, ease: 'lin', fn: (k, ct, o) => { const j = W.jet; o.p[0] = RX + 46; o.p[1] = 1.5; o.p[2] = 500; o.l[0] = j.x; o.l[1] = j.y + 2.2; o.l[2] = j.z; o.fov = 30; } },
        roll: { dur: 6, near: 1, ease: 'lin', fn: (k, ct, o) => { const j = W.jet; o.p[0] = RX - 12; o.p[1] = 5.5; o.p[2] = j.z - 52 + 10 * k; o.l[0] = j.x; o.l[1] = 3; o.l[2] = j.z + 6; o.fov = 34; } },
        // low off the stand's corner, looking back down the service lane: the van comes up it past the terminal and turns in toward the camera
        vanX: { dur: 10, near: 0.5, ease: 'lin', fn: (k, ct, o) => { const g = van ? van.group.position : { x: VAN.x, y: 0, z: VAN.z }; o.p[0] = 2757.5; o.p[1] = 1.35; o.p[2] = 1171.5; o.l[0] = g.x - 1.5; o.l[1] = 1.2; o.l[2] = g.z + 1.0; o.fov = lerp(40, 46, k); } },
        stand: { a: [2738.5, 1.55, 1172.4], b: [2739.5, 1.6, 1172.0], la: [2790, 3.2, 1158.5], lb: [2775, 2.9, 1159.2], fov: 44, dur: 10, near: 0.4, ease: 'lin' },
        sunny: { a: [2752.9, 1.5, 1175.2], b: [2752.4, 1.45, 1175.9], la: [2750.2, 1.32, 1179.85], lb: [2750.2, 1.36, 1179.85], fov: 34, dur: 6, near: 0.3, ease: 'lin' },
        door: { a: [2766.4, 1.05, 1171.2], b: [2765.6, 1.1, 1170.6], la: [2760, 2.4, 1161.9], lb: [2760, 2.5, 1162.0], fov: 40, dur: 7, near: 0.4, ease: 'lin' },
        low: { a: [2765.2, 0.55, 1168.9], b: [2764.8, 0.6, 1168.5], la: [2760, 3.05, 1161.8], lb: [2759.2, 2.4, 1163.0], fov: 46, dur: 14, near: 0.3, ease: 'lin' },
        board: { dur: 20, near: 0.4, ease: 'lin', fn: (k, ct, o) => { const g = van ? van.group.position : { x: VAN.x, y: 0, z: VAN.z }; o.p[0] = VAN.x + 9.5; o.p[1] = 1.75; o.p[2] = VAN.z - 9.0; o.l[0] = g.x; o.l[1] = 1.05; o.l[2] = g.z; o.fov = vanTrack.out ? lerp(40, 52, clamp(vanTrack.ot / 6, 0, 1)) : 40; } },
      };
      // the per-frame tracks
      let lastT = 0;
      F.tick = (dt) => {
        if (jet.mode === 'path') { jet.t = Math.min(jet.j1, jet.t + dt * jet.rate); if (!jet.td && jet.t >= 14) { jet.td = true; this.touchdown(fx, W); } }
        else if (jet.mode === 'taxi') jet.tt += dt;
        jmove();
        // sound: the jet, from where the camera is (inside = the cabin)
        if (window.HAudio && HAudio.jet && jet.mode !== 'park') {
          const c = H.camera, j = W.jet, d = Math.hypot(c.position.x - j.x, c.position.y - j.y, c.position.z - j.z), gr = jet.mode !== 'path' || jet.t >= 14;
          const sp = jet.mode === 'taxi' ? Math.max(0, 12.7 - 1.06 * jet.tt) : jet.t < 14 ? 72 : Math.max(10, 72 - 7.2 * (jet.t - 14));
          try { HAudio.jet({ thrust: jet.mode === 'taxi' ? 0.26 : gr ? (jet.t < 19 ? 0.7 : 0.35) : 0.42, speed: sp, ground: gr, dist: jet.inside ? 0 : d, inside: jet.inside, level: 0.85 }); } catch (e) {}
        } else if (jet.mode === 'park' && window.HAudio && HAudio.jet && jet.spool > 0) { jet.spool -= dt; try { HAudio.jet({ thrust: Math.max(0, 0.25 * jet.spool / 4), speed: 0, ground: true, dist: 18, inside: 0, level: 0.7 }); } catch (e) {} }
        // the van crossing the apron
        if (van && vanTrack.on) {
          vanTrack.t += dt; const k = clamp(vanTrack.t / vanTrack.D, 0, 1), e = 1 - (1 - k) * (1 - k) * (1 - k), P = vanTrack.pts;
          const u = e * (P.length - 1), i = Math.min(P.length - 2, Math.floor(u)), f = u - i, x = lerp(P[i][0], P[i + 1][0], f), z = lerp(P[i][1], P[i + 1][1], f);
          const h = Math.atan2(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); vanAt(x, z, k >= 1 ? VAN.h : h + (VAN.h - h) * e * e);
          this.spin(van, (1 - e) * 9 * dt);
          if (this._vl) { try { this._vl.set({ x, y: 1, z, rate: 0.25 + 0.4 * (1 - e), load: 0.3 * (1 - e) }); } catch (e2) {} }
          if (k >= 1) { vanTrack.on = false; }
        }
        if (van && vanTrack.out) {
          vanTrack.ot += dt; const P = VAN_OUT, k = clamp(vanTrack.ot / 9, 0, 1), e = k * k;
          const u = e * (P.length - 1), i = Math.min(P.length - 2, Math.floor(u)), f = u - i, x = lerp(P[i][0], P[i + 1][0], f), z = lerp(P[i][1], P[i + 1][1], f);
          vanAt(x, z, Math.atan2(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1])); this.spin(van, (2 + 10 * e) * dt);
          if (this._vl) { try { this._vl.set({ x, y: 1, z, rate: 0.3 + 0.5 * e, load: 0.6 }); } catch (e2) {} }
        }
        if (stair.on && kit.stairP) { stair.k = Math.min(1, stair.k + dt / 2.6); const e = ease(stair.k); kit.stairP.rotation.z = lerp(1.35, -0.588, e); }
        if (dress.tick) dress.tick(dt);
        lastT = F.t;
      };
      // the beats
      const est = keys => keys.reduce((s, k2) => s + clamp(1.15 + t(k2).length * 0.058, 1.7, 7) + 0.28, 0);
      const go = (cam, extra) => ({ fn: () => { this.cut(cam); if (extra) extra(); }, gap: 0 });
      const vo = (who, key, o) => ({ say: [who, key, Object.assign({}, o || {})] });
      const beats = [
        go(C.basin, () => { jet.inside = 1; this.sup(t('c4f_sup1'), '', 5.5); }), { wait: 1.6 },
        vo('pilot', 'c4f_la1', { pa: true }), vo('gefen', 'c4f_la2'),
        // the title on the low pass up THE 99 toward downtown (the towers at the end of the freeway's light streams), the film's best
        // city shot; it fades before the cut to the sign; the road's own name card comes after it
        go(C.fwy, () => { this.title(true); this.music('la_dawn', 1); this.at(this.k(4.6), () => { if (run === this.run) this.title(false); }); this.at(this.k(5.6), () => { if (run === this.run) this.sup(t('c4f_sup2'), '', 3); }); }), { wait: 0.4 }, vo('dolev', 'c4f_la3'),
        go(C.sign, () => { this.title(false); this.sup(t('c4f_sup3'), '', 4.5); }), { wait: 0.3 }, vo('nehorai', 'c4f_la4'), vo('gefen', 'c4f_la5'),
        go(C.tele, () => { jet.mode = 'path'; jet.t = 0; jet.inside = 0; const d = est(['c4f_la6', 'c4f_la7']) + 1.2; jet.rate = clamp(8.4 / d, 0.75, 1.1); jet.j1 = 8.6; }),
        { wait: 0.8 }, vo('yoav', 'c4f_la6'), vo('gefen', 'c4f_la7'), { wait: 0.5 },
        go(C.nose, () => { jet.t = 8.6; jet.inside = 1; jet.j1 = 12.4; const d = est(['c4f_la8', 'c4f_la9']) + 0.3; jet.rate = clamp(3.8 / d, 0.45, 1); }),
        vo('hadar', 'c4f_la8'), vo('ido', 'c4f_la9'),
        go(C.wing, () => { jet.t = Math.max(jet.t, 12.0); jet.rate = 1; jet.j1 = 22; jet.inside = 0.5; }), { wait: 2.5 },
        go(C.edge, () => { jet.t = 13.4; jet.td = false; jet.inside = 0; this.music('la_dawn', 2); }), { wait: 0.6 },
        vo('dolev', 'c4f_la12'),
        go(C.roll, () => { jet.rate = 0.55; }), vo('pilot', 'c4f_la13', { pa: true }), vo('nehorai', 'c4f_la14'),
        go(C.vanX, () => { jet.mode = 'taxi'; jet.tt = 0; if (van) van.group.visible = true; vanTrack.on = true; vanTrack.t = 0; this._vl = this.loopOn('carEngine', { kind: 'van', x: VAN_IN[0][0], y: 1, z: VAN_IN[0][1], level: 0.9, rate: 0.5, load: 0.4 }); }),
        vo('ido', 'c4f_la15'), vo('gefen', 'c4f_la16'), vo('hadar', 'c4f_la17'), vo('gefen', 'c4f_la18'),
        go(C.stand, () => { jet.mode = 'taxi'; jet.tt = Math.max(jet.tt, 5); vanTrack.t = vanTrack.D; if (this._vl) { try { this._vl.stop(1.2); } catch (e) {} this._vl = null; } this.sfx('carDoor', { vol: 0.35 }); }), { wait: 5.2 },
        go(C.sunny, () => { if (sunny) sunny.hide = false; this.sup(t('c4f_sunnyN'), t('c4f_sunnyR'), 4.4, 'name'); }), { wait: 4.6 },
        go(C.door, () => { jet.mode = 'park'; jet.spool = 4; if (kit.lights) kit.lights.visible = false; try { HLA.setTime('morning', fast ? 3 : 50); } catch (e) {} if (kit.door) kit.door.visible = true; if (kit.stairP) kit.stairP.visible = true; stair.on = true; this.sfx('doorLatch', { vol: 0.7 }); this.music('la_day', 0); }), { wait: 3.2 },
        go(C.low, () => this.descend(A, SPOT, sunny)), { wait: 2.2 },
        vo('gefen', 'c4f_la10', {}), vo('yoav', 'c4f_la11'),
        { wait: 1.2 },
        { fn: () => { if (this.fl) this.fl.avoid = [{ x: J.x - 15.5, y: 2.6, z: J.z, r: 2.2, far: 45 }]; }, cam: () => this.group(['sunny', 'gefen', 'yoav', 'hadar'], { from: 1.3, fov: 40, up: 0.4, dur: 12, at: Object.assign({ sunny: [SUN.x, SUN.z] }, SPOT) }), gap: 0, wait: 1.2 },
        { cond: () => IDS.every(id => !A[id] || !A[id].path), max: 6 },
      ];
      const meet = [
        ['sunny', 'c4f_m1', {}, 'single'], ['gefen', 'c4f_m2', {}, 'single'], ['sunny', 'c4f_m3', {}, 'single'],
        ['dolev', 'c4f_m4', {}, 'single'], ['sunny', 'c4f_m5', {}, () => this.two('sunny', 'gefen')], ['nehorai', 'c4f_m6', {}, 'single'],
        ['gefen', 'c4f_m7', {}, 'single'], ['sunny', 'c4f_m8', {}, 'single'],
        { fn: () => { if (sunny) sunny.look = A.dolev; }, cam: () => this.group(null, { from: -2.4, fov: 44, up: 0.6, dur: 14 }), say: ['sunny', 'c4f_m9'] },
        ['hadar', 'c4f_m10', {}, 'single'], ['dolev', 'c4f_m11', {}, 'single'],
        { fn: () => { if (sunny) sunny.look = null; } },
        ['yoav', 'c4f_m12', {}, 'single'], ['sunny', 'c4f_m13', {}, 'single'], ['hadar', 'c4f_m14', {}, 'single'],
        { fn: () => { if (sunny) { sunny.pose = 'idle'; sunny.talkMask = 'upper'; } }, say: ['sunny', 'c4f_m15'], cam: () => this.two('sunny', 'yoav') },
        ['ido', 'c4f_m16', {}, 'single'], { fn: () => { if (sunny) sunny.look = A.ido; }, say: ['sunny', 'c4f_m17'], cam: () => this.two('sunny', 'ido') },
        { fn: () => { if (sunny) sunny.look = null; }, say: ['gefen', 'c4f_m18'], cam: 'single:gefen' }, ['sunny', 'c4f_m19', {}, 'single'],
        { wait: 0.6 },
        { cam: C.board, fn: () => this.boardVan(A, sunny, () => { vanTrack.out = true; this._vl = this.loopOn('carEngine', { kind: 'van', x: VAN.x, y: 1, z: VAN.z, level: 1, rate: 0.35, load: 0.6 }); this.at(this.k(5.2), out); }), wait: 24 },
      ];
      let outed = false;
      const out = () => { if (run !== this.run || outed) return; outed = true; this.skipFn = null; this._fadeIn = 0; HHud.fade(1, 0.9); this.at(this.k(1.0), () => { if (run === this.run) this.finish('land'); }); };
      this.skipFn = () => { if (window.HLAKit) HLAKit.sayClear(); this.title(false); out(); };
      this.play(beats.concat(meet), out, 0.2);
    },
    spin(v, d) { if (!v || !v.wheels) return; for (const w of v.wheels) { const r = (v.dims && v.dims.wheelRadius) || 0.36; if (w.spin) w.spin.rotation.x += d / r; } },
    touchdown(fx, W) {
      const j = W.jet; this.sfx('tyreScreech', { x: j.x, y: 0.4, z: j.z, duration: 0.5, vol: 0.8 });
      if (!fx) return;
      for (const s of [-1, 1]) { const p = this.jetLocal(s * 1.6, 0.2, -1, [0, 0, 0]); try { fx.burst('smoke', p[0], 0.25, p[2], { n: 10, speed: 2.4, size: 1.6, life: 2.2, color: [0.75, 0.74, 0.72], dir: [0, 0.5, -1], spread: 0.8 }); } catch (e) {} }
    },
    // the six come down the airstair one after another and walk to their places by Sunny
    descend(A, SPOT, sunny) {
      const ord = ['gefen', 'yoav', 'hadar', 'ido', 'nehorai', 'dolev'];
      ord.forEach((id, i) => {
        const a = A[id]; if (!a) return;
        this.at(this.k(i === 0 ? 0 : 3.6 + i * 1.25), () => {
          a.hide = false; a.x = jw(0.3, DOOR_Z)[0]; a.z = jw(0.3, DOOR_Z)[1]; a.h = 0;
          const [x1, z1] = jw(1.45, DOOR_Z), [x2, z2] = jw(4.6, DOOR_Z), s = SPOT[id];
          if (id === 'gefen') {
            // he stops at the top of the stairs, takes in the city (his line), then comes down
            this.walk(a, [[x1, z1]], 1.1, () => { a.pose = 'victory'; a.pk = 1; this.at(this.k(5.8), () => { a.pose = 'idle'; this.walk(a, [[x2, z2], [s[0], s[1]]], 1.25, () => { a.face = sunny; }); }); });
          } else this.walk(a, [[x1, z1], [x2, z2], [s[0] + 0.6, s[1] - 0.8], [s[0], s[1]]], 1.25 + (i % 2) * 0.08, () => { a.face = sunny; });
        });
      });
    },
    // everyone into the van (it faces east; -z is north: the driver's door on the north side, by the group, the sliding door and
    // Sunny's door on the south side, round the back / the front); the van goes when the last one is in (or after 12 s)
    boardVan(A, sunny, then) {
      const vx = VAN.x, vz = VAN.z, ord = ['ido', 'gefen', 'yoav', 'hadar', 'nehorai', 'dolev'], run = this.run; let left = 0, gone = false;
      const go = () => { if (gone || run !== this.run) return; gone = true; this.sfx('carDoor', { vol: 0.5 }); if (then) then(); };
      const inside = (a, door) => { a.hide = true; if (door) this.sfx('carDoor', { vol: 0.4 }); if (--left <= 0) this.at(this.k(0.9), go); };
      ord.forEach((id, i) => {
        const a = A[id]; if (!a) return; a.face = null; a.look = null; left++;
        this.at(this.k(id === 'ido' ? 0.2 : 0.5 + i * 0.55), () => {
          if (id === 'ido') this.walk(a, [[vx + 1.0, vz - 2.1], [vx + 1.05, vz - 1.4]], 1.4, () => inside(a, true));
          else this.walk(a, [[vx - 3.3, vz - 2.0 - (i % 2) * 0.4], [vx - 3.5, vz + 1.8], [vx - 0.6, vz + 1.6]], 1.45, () => inside(a, false));
        });
      });
      if (sunny) { left++; sunny.face = null; sunny.look = null; this.at(this.k(1.0), () => this.walk(sunny, [[vx + 3.4, vz - 1.9], [vx + 3.5, vz + 1.7], [vx + 1.25, vz + 1.5]], 1.3, () => inside(sunny, true))); }
      this.at(this.k(12), go);
    },
  });

  /* ============================================================================ step 12: the port at first light (the outro) */
  const PORT = { x: 420, y: 14, z: 3200 };
  const POD = { x: 409, z: 3191 }, HL = { x: 421, z: 3199, h: -0.6 }, CABLE = 11, RING = 2.53;
  const DSPOT = { yoav: [409.6, 3193.7], gefen: [407.5, 3194.4], hadar: [411.7, 3194.5], dolev: [406.2, 3195.9], nehorai: [409.0, 3195.8], ido: [412.9, 3196.1] };
  const bez = (P, u, o) => { const v = 1 - u, a = v * v * v, b = 3 * v * v * u, c = 3 * v * u * u, d = u * u * u; for (let i = 0; i < 3; i++) o[i] = a * P[0][i] + b * P[1][i] + c * P[2][i] + d * P[3][i]; return o; };
  Object.assign(S4, {
    openOutro() {
      this.setStep('outro');
      const W = this.world(), H = this.H;
      const F = W && this.flStart({ preset: 'dawn', amb: [0.45, { port: 1, la: 0.3 }] });
      if (!F) { this.at(this.k(1), () => this.results()); return; }
      const run = this.run, T = H.T, fx = this.fxOf(), sp = 1 / this.k(1);
      try { HLA.setTime('dawn', 0); HLA.setTime('morning', this.T.fast ? 3 : 140); } catch (e) {}
      this.music('la_dawn', 1); this.cine(true); this.fadeIn(1.6);
      const pad = (W.pads || []).find(p => p.id === 'ship') || PORT, PY = pad.y;
      const plate = this.deckPlate && this.deckPlate(pad.x, PY, pad.z); if (plate) this.own(plate);
      // NESHER with the POD on the cable; the POD
      const heli = this.heliProp('nesher', { doors: 0 }); if (heli) heli.group.rotation.order = 'YXZ';
      let pod = null; try { pod = HLAKit.prop('pod'); this.own(pod.group); pod.group.position.set(POD.x, PY + 30, POD.z); } catch (e) { console.error(e); pod = null; }
      // the four slings from the hook to the POD's lifting rings
      const lg = new T.BufferGeometry(), lp = new Float32Array(24); lg.setAttribute('position', new T.BufferAttribute(lp, 3));
      const sling = new T.LineSegments(lg, new T.LineBasicMaterial({ color: 0x23262a })); sling.frustumCulled = false; this.own(sling);
      const hv = new T.Vector3(), rv = new T.Vector3();
      // parked: HSky4's escape set the POD down on this deck in the night ('deck' film): at first light NESHER stands on the pad, rotor
      // still, the POD beside it, and the six come out. Without HSky4, or when the escape was a holding card (this.skySkipped.escape), NESHER brings the POD in here.
      const parked = !!(window.HSky4 && HSky4.open) && !(this.skySkipped && this.skySkipped.escape);
      const hs = { p: [0, 0, 0], h: -0.68, pitch: 0, roll: 0, rpm: 1, podY: PY + 20, slung: !parked, down: parked, landed: parked, door: 0, doorGo: false };
      if (parked) { sling.visible = false; if (pod) { pod.group.position.set(POD.x, PY, POD.z); pod.group.rotation.y = 0; } hs.podY = PY; }
      const P1 = [[600, 112, 2958], [528, 78, 3056], [436, 46, 3160], [POD.x, 40, POD.z]];
      const prev = [0, 0, 0];
      const pose = ft => {
        const p = hs.p; prev[0] = p[0]; prev[1] = p[1]; prev[2] = p[2];
        if (parked) { p[0] = HL.x; p[1] = PY; p[2] = HL.z; hs.h = HL.h; hs.pitch = 0; hs.roll = 0; return 0; }
        if (ft < 12) { const u = clamp(ft / 12, 0, 1), e = 1 - Math.pow(1 - u, 2.2); bez(P1, e, p); }
        else if (ft < 16.6) { const k = clamp((ft - 12) / 4.6, 0, 1), e = 1 - (1 - k) * (1 - k); p[0] = POD.x; p[2] = POD.z; p[1] = lerp(40, PY + RING + CABLE - 0.5 + 0.1, e); }
        else if (ft < 17.6) { p[1] = PY + RING + CABLE - 0.5 - 0.35 * clamp((ft - 16.6) / 0.6, 0, 1); }
        else { const k = clamp((ft - 17.6) / 5.2, 0, 1), e = ease(k), ky = clamp((ft - 18.4) / 7, 0, 1), ey = ky < 0.6 ? lerp(0, 0.35, ease(ky / 0.6)) : lerp(0.35, 1, ease((ky - 0.6) / 0.4));
          p[0] = lerp(POD.x, HL.x, e); p[2] = lerp(POD.z, HL.z, e); p[1] = lerp(PY + RING + CABLE - 0.85, PY, ey); if (ky >= 1) p[1] = PY; }
        const vx = p[0] - prev[0], vz = p[2] - prev[2], v = Math.hypot(vx, vz) * 60;
        hs.h = ft < 12 ? lerp(-0.68, HL.h, clamp((ft - 6) / 6, 0, 1)) : HL.h;
        hs.pitch = ft < 12 ? clamp(0.1 * (1 - clamp((ft - 8) / 4, 0, 1)) - 0.12 * Math.sin(clamp((ft - 8.5) / 3.5, 0, 1) * Math.PI), -0.15, 0.15) : ft > 17.6 && ft < 22 ? 0.04 * Math.sin((ft - 17.6) / 4.4 * Math.PI) : 0;
        hs.roll = ft > 17.6 && ft < 22.8 ? -0.07 * Math.sin((ft - 17.6) / 5.2 * Math.PI) : 0;
        return v;
      };
      // people: the six in the cabin (shown at the door), Sunny on the deck aft
      const crew = this.crew('plain'), A = {};
      IDS.forEach(id => { const a = this.actor(id, crew[id], HL.x, HL.z, 0, { hide: true, y: PY }); if (a) A[id] = a; });
      const sunny = this.actor('sunny', this.rig('sunny'), 446, 3214.4, -Math.PI / 2, { hide: true, y: PY, talkMask: 'upper' }); A.sunny = sunny;
      const doorW = () => { if (!heli || !heli.anchors || !heli.anchors.doorR) return [HL.x - 1.8, HL.z - 1.3]; heli.group.updateMatrixWorld(true); heli.anchors.doorR.getWorldPosition(hv); return [hv.x, hv.z]; };
      const exitCrew = () => {
        const ord = ['ido', 'gefen', 'yoav', 'hadar', 'nehorai', 'dolev'];
        ord.forEach((id, i) => this.at(this.k(i * 0.95), () => {
          const a = A[id]; if (!a) return; const [dx, dz] = doorW(); a.x = dx; a.z = dz; a.h = Math.atan2(-0.83, -0.55); a.hide = false;
          const s2 = DSPOT[id]; this.walk(a, [[dx - 2.0, dz - 1.2], [s2[0] + 0.4, s2[1] + 1.4], [s2[0], s2[1]]], 1.3 + (i % 3) * 0.06, () => { a.face = [POD.x, 0, POD.z - 0.4]; });
        }));
      };
      // the rotor / turbine and the POD
      const rotor = parked ? null : this.loopOn('heliRotor', { kind: 'light', x: 600, y: 100, z: 2960, rate: 1, load: 0.5, level: 1 }), turb = parked ? null : this.loopOn('heliTurbine', { x: 600, y: 100, z: 2960, rate: 1, load: 0.5, level: 0.8 });
      let podOpen = 0, podOpening = false;
      F.tick = (dt) => {
        const ft = F.ft = (F.ft || 0) + dt * sp;
        const v = pose(ft), p = hs.p;
        if (heli) {
          heli.group.position.set(p[0], p[1], p[2]); heli.group.rotation.set(hs.pitch, hs.h, hs.roll);
          hs.rpm = parked ? 0 : ft < 26 ? 1 : Math.max(0.28, 1 - (ft - 26) * 0.045);
          try { heli.update(dt, { rpm: hs.rpm, coll: ft < 25.5 ? 0.5 : 0.1, night: false, fx, cam: H.camera, land: p[1] - PY < 4 }); } catch (e) {}
          if ((parked ? hs.doorGo : ft > 27) && hs.door < 1) { hs.door = Math.min(1, hs.door + dt * sp); try { heli.setDoor('R', ease(hs.door)); } catch (e) {} }
        }
        // the POD hangs under the hook until it is down, then it stays
        if (pod) {
          if (hs.slung) { if (heli) { heli.group.updateMatrixWorld(true); if (heli.anchors && heli.anchors.hook) heli.anchors.hook.getWorldPosition(hv); else hv.set(p[0], p[1] + 0.5, p[2]); } else hv.set(p[0], p[1] + 0.5, p[2]);
            const sw = ft < 16 ? Math.sin(ft * 1.3) * 0.25 * clamp((16 - ft) / 6, 0, 1) : 0;
            hs.podY = Math.max(PY, hv.y - CABLE - RING); pod.group.position.set(hv.x + sw, hs.podY, hv.z + sw * 0.4); pod.group.rotation.y = hs.h * 0.6 + sw * 0.2;
            if (!hs.down && hs.podY <= PY + 0.001 && ft > 15) { hs.down = true; this.sfx('titanLand', { x: POD.x, y: PY, z: POD.z, vol: 0.55 }); this.sfx('vaultClamp', { x: POD.x, y: PY, z: POD.z, vol: 0.5 });
              if (fx) { try { fx.burst('dust', POD.x, PY + 0.2, POD.z, { n: 16, speed: 3.2, size: 1.4, life: 1.6, spread: 1, color: [0.78, 0.76, 0.72] }); } catch (e) {} } }
          }
          if (ft > 17.6 && hs.slung) { hs.slung = false; sling.visible = false; this.sfx('hookClunk', { x: p[0], y: p[1], z: p[2], vol: 0.7 }); pod.group.rotation.y = 0; pod.group.position.set(POD.x, PY, POD.z); }
          if (sling.visible && pod.rings) { let k2 = 0; for (const r of pod.rings) { r.getWorldPosition(rv); lp[k2++] = hv.x; lp[k2++] = hv.y; lp[k2++] = hv.z; lp[k2++] = rv.x; lp[k2++] = rv.y; lp[k2++] = rv.z; } lg.attributes.position.needsUpdate = true; }
          if (podOpening && podOpen < 1) { podOpen = Math.min(1, podOpen + dt * sp / 2.4); try { pod.setOpen(ease(podOpen)); } catch (e) {} }
        }
        if (!hs.landed && ft > 25.4) { hs.landed = true; this.sfx('stomp', { x: HL.x, y: PY, z: HL.z, vol: 0.35 }); }
        const cp = H.camera.position, near = Math.hypot(cp.x - p[0], cp.z - p[2]) < 8;
        if (rotor) { try { rotor.set({ x: p[0], y: p[1] + 3, z: p[2], rate: hs.rpm, load: ft < 25.5 ? 0.55 : 0.15, level: near ? 0.8 : 1 }); } catch (e) {} }
        if (turb) { try { turb.set({ x: p[0], y: p[1] + 2, z: p[2], rate: ft < 26 ? 1 : Math.max(0.3, 1 - (ft - 26) * 0.05), load: ft < 25.5 ? 0.6 : 0.1 }); } catch (e) {} }
      };
      const Y = PY;
      { const sh = Math.sin(HL.h), ch = Math.cos(HL.h), S = (lz, y, r) => ({ s: [HL.x + sh * lz, PY + y, HL.z + ch * lz, r] });
        F.solids = [{ box: [POD.x - 1.25, PY, POD.z - 1.25, POD.x + 1.25, PY + 2.55, POD.z + 2.6] }, S(2.7, 1.4, 1.35), S(0.5, 1.5, 1.5), S(-1.8, 1.5, 1.45), S(-4.4, 1.9, 0.75), S(-6.6, 2.0, 0.7)]; }
      const settled = () => IDS.every(id => !A[id] || (!A[id].path && !A[id].hide));
      const C = {
        sea: { dur: 14, near: 0.5, far: 12000, ease: 'lin', fn: (k, ct, o) => { o.p[0] = lerp(372, 380, k); o.p[1] = Y + 16; o.p[2] = lerp(3268, 3262, k); const p = hs.p; o.l[0] = lerp(p[0], 414, 0.3); o.l[1] = lerp(p[1] - 4, Y + 6, 0.3); o.l[2] = lerp(p[2], 3194, 0.3); o.fov = 40; } },
        deck: { dur: 7, near: 0.3, ease: 'lin', fn: (k, ct, o) => { o.p[0] = 398.6; o.p[1] = Y + 1.15; o.p[2] = 3201.2; o.l[0] = POD.x; o.l[1] = Y + 2.2 + (hs.podY - Y) * 0.55; o.l[2] = POD.z; o.fov = 50; } },
        settle: { dur: 9, near: 0.3, ease: 'lin', fn: (k, ct, o) => { o.p[0] = 433.5; o.p[1] = Y + 1.7; o.p[2] = 3187.6 + k * 0.8; const p = hs.p; o.l[0] = p[0]; o.l[1] = p[1] + 1.8; o.l[2] = p[2]; o.fov = 44; } },
        exit: { a: [401.8, Y + 1.7, 3197.6], b: [402.4, Y + 1.66, 3197.2], la: [416.5, Y + 1.3, 3197.4], lb: [413.5, Y + 1.25, 3196.4], fov: 42, dur: 12, near: 0.3, ease: 'lin' },
        keys: { a: [411.4, Y + 1.78, 3199.0], b: [411.0, Y + 1.74, 3198.5], la: [409.4, Y + 1.35, 3192.2], lb: [409.4, Y + 1.3, 3192.3], fov: 38, dur: 8, near: 0.25, ease: 'lin' },
        vault: { a: [411.75, Y + 1.5, 3191.4], b: [411.6, Y + 1.45, 3191.7], la: [408.4, Y + 1.45, 3195.2], lb: [408.6, Y + 1.4, 3195.2], fov: 44, dur: 10, near: 0.1, ease: 'lin' },
        cans: { a: [409.6, Y + 1.3, 3193.0], b: [409.6, Y + 1.2, 3192.85], la: [409.5, Y + 0.32, 3190.45], lb: [409.5, Y + 0.3, 3190.45], fov: 40, dur: 6, near: 0.1, ease: 'lin' },
        arrive: { a: [419.6, Y + 1.6, 3190.5], b: [419.0, Y + 1.6, 3191.0], la: [412.5, Y + 1.2, 3195.2], lb: [411.5, Y + 1.2, 3195.0], fov: 46, dur: 14, near: 0.3, ease: 'lin' },
        pa: { a: [404.2, Y + 0.9, 3199.6], b: [404.6, Y + 0.95, 3199.2], la: [470, Y + 13, 3197], lb: [488, Y + 17, 3196], fov: 40, dur: 9, near: 0.3, ease: 'lin' },
        crane: { a: [403.5, Y + 2.2, 3203.5], b: [372, Y + 52, 3258], la: [410, Y + 1.2, 3194.6], lb: [428, Y + 4, 3186], fov: 44, dur: 15, near: 0.3, far: 12000, ease: 'io' },
      };
      const go = (cam, extra) => ({ fn: () => { this.cut(cam); if (extra) extra(); }, gap: 0 });
      const vo = (who, key, o) => ({ say: [who, key, Object.assign({}, o || {})] });
      const arrive = parked ? [
        go(C.sea, () => this.sup(t('c4f_sup5'), '', 5.5)), { wait: 2.2 },
        vo('sunny', 'c4f_oj1', { radio: true }), vo('ido', 'c4f_oj2', { radio: true }), vo('gefen', 'c4f_oj3', { radio: true }), { wait: 0.4 },
        go(C.exit, () => { hs.doorGo = true; this.sfx('door', { vol: 0.45 }); this.at(this.k(0.9), exitCrew); this.music('la_dawn', 2); }), { wait: 2.6 },
        vo('dolev', 'c4f_oj4'), vo('hadar', 'c4f_oj5'), { cond: settled, max: 8 },
      ] : [
        go(C.sea, () => this.sup(t('c4f_sup5'), '', 5.5)), { wait: 2.2 },
        vo('sunny', 'c4f_od1', { radio: true }), vo('ido', 'c4f_od2', { radio: true }),
        { until: 12.2 }, go(C.deck), { until: 16.9 },
        vo('hadar', 'c4f_od3', { radio: true }), { until: 18.2 },
        go(C.settle), { until: 27.2 },
        go(C.exit, () => { exitCrew(); this.music('la_dawn', 2); }), { wait: 5.5 }, { cond: settled, max: 6 },
      ];
      const beats = arrive.concat([
        { say: ['gefen', 'c4f_od4'], cam: 'single:gefen' },
        { fn: () => { if (A.yoav) A.yoav.pose = 'point'; }, cam: C.keys, say: ['yoav', 'c4f_od5'] },
        { fn: () => { podOpening = true; this.sfx('lockOpen', { vol: 0.7 }); this.sfx('safeOpen', { vol: 0.5 }); if (pod && pod.setLit) { try { pod.setLit(true); } catch (e) {} } if (A.yoav) A.yoav.pose = 'idle'; }, wait: 1.4 },
        go(C.vault, () => { this.music('la_dawn', 3);
          if (sunny) { sunny.hide = false; sunny.x = 418.5; sunny.z = 3213; this.walk(sunny, [[415.8, 3205], [414.9, 3197.5], [414.3, 3194.4]], 1.45, () => { sunny.arrived = true; sunny.face = [POD.x, 0, POD.z + 2.4]; sunny.pose = 'crossed'; sunny.pk = 0.6; }); }
          this.at(this.k(1.4), () => { for (const id of ['dolev', 'nehorai']) if (A[id]) { A[id].pose = 'cheer'; A[id].pk = 1; } this.sfx('cashRiffle', { vol: 0.4 }); }); }), { wait: 1.2 },
        vo('dolev', 'c4f_od6'), vo('nehorai', 'c4f_od7'),
        { fn: () => { for (const id of ['dolev', 'nehorai']) if (A[id]) A[id].pose = 'idle'; }, cam: C.cans, say: ['yoav', 'c4f_od8'] },
        ['dolev', 'c4f_od9', {}, 'single'], ['hadar', 'c4f_od10', {}, 'single'], ['gefen', 'c4f_od11', {}, 'single'],
        go(C.arrive), { wait: 1.6 }, { cond: () => !sunny || sunny.arrived, max: 9 }, { wait: 0.4 }, { fn: () => { for (const id of IDS) if (A[id] && sunny) A[id].face = sunny; }, say: ['sunny', 'c4f_od12'] },
        ['gefen', 'c4f_od13', {}, () => this.single('gefen', { to: 'sunny' })], ['sunny', 'c4f_od14', {}, () => this.single('sunny', { to: 'gefen' })],
        ['nehorai', 'c4f_od15', {}, 'single'], ['sunny', 'c4f_od16', {}, () => this.single('sunny', { to: 'nehorai' })], ['ido', 'c4f_od17', {}, 'single'],
        ['dolev', 'c4f_od18', {}, 'single'], { wait: 0.8 },
        { fn: () => { this.sfx('megaphone', { vol: 0.35 }); this.music('la_dawn', 1); for (const id of IDS) if (A[id]) A[id].look = [488, Y + 17, 3196]; }, cam: C.pa, wait: 0.9 },
        vo('director', 'c4f_od19', { pa: true }),
        { fn: () => { for (const id of IDS) if (A[id]) A[id].look = null; }, say: ['yoav', 'c4f_od20'], cam: 'single:yoav' }, ['hadar', 'c4f_od21', {}, 'single'],
        { cam: () => this.group(null, { from: 2.6, fov: 44, up: 0.5, dur: 12 }), say: ['director', 'c4f_od22', { pa: true }] },
        ['gefen', 'c4f_od23', {}, 'single'], ['sunny', 'c4f_od24', {}, () => this.single('sunny', { to: 'gefen', frame: 1.3 })],
        go(C.crane, () => this.music('la_dawn', 2)), { wait: 7.5 },
      ]);
      let outed = false;
      const out = () => { if (run !== this.run || outed) return; outed = true; this.skipFn = null; this._fadeIn = 0; if (window.HLAKit) HLAKit.sayClear(); this.fin(); };
      this.skipFn = out;
      this.play(beats, out, 0.3);
    },
  });

  /* ============================================================================ the results: the job in numbers + Sunny's ledger */
  const LEDGER = { take: 40000000, cut: 4000000, debt: 18000, interest: 2750, camel: 640 };
  const money = n => '$' + Math.round(n).toLocaleString('en-US');
  const CSSR = `
    #hresults.c4-res.c4r .panel { width:980px; max-width:96%; max-height:96vh; padding:14px 24px 16px; text-align:center; }
    #hresults.c4r .c4r-head .c4-pass { font-size:17px; letter-spacing:4px; }
    #hresults.c4r .c4r-head h2.c4-rt { font-size:40px; letter-spacing:5px; }
    #hresults.c4r .c4-crew i { width:40px; height:40px; }
    #hresults.c4r .c4r-tail { display:flex; justify-content:center; align-items:baseline; gap:6px 18px; flex-wrap:wrap; margin:0 0 9px; }
    #hresults.c4r .c4r-tail p { margin:0; }
    #hresults.c4r .c4-next { margin:0; font-size:17px; }
    #hresults.c4r .c4r-head { display:grid; grid-template-columns:1fr auto; align-items:end; gap:4px 18px; text-align:start; border-bottom:1px solid rgba(255,201,74,.28); padding-bottom:8px; margin-bottom:10px; }
    #hresults.c4r .c4r-head .c4-pass { grid-column:1; }
    #hresults.c4r .c4r-head h2.c4-rt { grid-column:1; line-height:.95; }
    #hresults.c4r .c4r-head .c4r-sub { grid-column:1; margin:2px 0 0; color:#f3dcc0; font-size:15px; opacity:.9; }
    #hresults.c4r .c4r-head .c4-crew { grid-column:2; grid-row:1 / span 3; margin:0; align-self:center; }
    #hresults.c4r .c4r-cols { display:grid; grid-template-columns:1.1fr 1fr; gap:14px; text-align:start; }
    #hresults.c4r .c4r-card { position:relative; background:linear-gradient(180deg, rgba(255,255,255,.055), rgba(255,255,255,.02)); border:1px solid rgba(255,255,255,.12); border-radius:12px; padding:10px 14px 11px; overflow:hidden; }
    #hresults.c4r .c4r-card h3 { margin:0 0 7px; font:400 19px/1 'Bebas Neue','Secular One',sans-serif; letter-spacing:4px; color:#ffc94a; }
    [dir="rtl"] #hresults.c4r .c4r-card h3 { font-family:'Secular One','Bebas Neue',sans-serif; letter-spacing:1px; }
    #hresults.c4r .c4r-grid { display:grid; grid-template-columns:repeat(3, 1fr); gap:8px; }
    #hresults.c4r .c4r-grid > div { background:rgba(0,0,0,.28); border-radius:8px; padding:5px 9px; min-width:0; }
    #hresults.c4r .c4r-grid span, #hresults.c4r .c4r-fac > span { display:block; font-size:11px; letter-spacing:1.5px; text-transform:uppercase; opacity:.7; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    #hresults.c4r .c4r-grid b { display:block; font-size:18px; margin-top:1px; color:#fff; }
    #hresults.c4r .c4r-grid .c4r-wide { grid-column:span 3; display:grid; grid-template-columns:auto auto 1fr; align-items:center; gap:4px 12px; }
    #hresults.c4r .c4r-grid .c4r-wide b { margin:0; }
    #hresults.c4r .c4r-bar { display:block; height:8px; border-radius:4px; background:rgba(255,255,255,.12); overflow:hidden; }
    #hresults.c4r .c4r-bar em { display:block; height:100%; border-radius:4px; background:linear-gradient(90deg, #ff6a3d, #ffc94a 55%, #7dffb0); }
    #hresults.c4r .c4r-fac { margin-top:7px; }
    #hresults.c4r .c4r-fac div { display:flex; gap:8px; margin-top:5px; flex-wrap:wrap; }
    #hresults.c4r .c4r-fac i { font-style:normal; display:inline-flex; align-items:center; gap:7px; padding:5px 11px 5px 9px; border-radius:999px; background:rgba(0,0,0,.35); border:1px solid var(--fc); font-size:13px; }
    #hresults.c4r .c4r-fac i::before { content:''; width:9px; height:9px; border-radius:50%; background:var(--fc); box-shadow:0 0 8px var(--fc); }
    #hresults.c4r .c4r-fac i b { font-size:16px; color:#fff; }
    #hresults.c4r .c4r-ledger { background:linear-gradient(180deg, #f3ead6, #e6dabf); color:#2a2118; border-color:rgba(0,0,0,.2); box-shadow:inset 0 0 30px rgba(120,90,40,.18); }
    #hresults.c4r .c4r-ledger h3 { color:#8a3b12; }
    #hresults.c4r .c4r-ledger ol { list-style:none; margin:0; padding:0; font:500 14px/1.25 ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace; }
    #hresults.c4r .c4r-ledger li { display:flex; align-items:baseline; gap:6px; padding:2px 0; }
    #hresults.c4r .c4r-ledger li span { font-family:var(--body, system-ui); font-size:13px; white-space:nowrap; }
    #hresults.c4r .c4r-ledger li::after { content:''; order:1; flex:1; border-bottom:1px dotted rgba(42,33,24,.45); transform:translateY(-3px); }
    #hresults.c4r .c4r-ledger li b { order:2; font-weight:700; white-space:nowrap; }
    #hresults.c4r .c4r-ledger li.neg b { color:#a3341a; }
    #hresults.c4r .c4r-ledger li.tot { border-top:2px solid #2a2118; margin-top:4px; padding-top:6px; }
    #hresults.c4r .c4r-ledger li.tot b, #hresults.c4r .c4r-ledger li.each b { color:#16602f; font-size:16px; }
    #hresults.c4r .c4r-ledger li.heli b { font-family:var(--body, system-ui); font-style:italic; font-weight:600; color:#5b3d8a; }
    #hresults.c4r .c4r-stamp { position:absolute; inset-inline-end:34%; top:7px; transform:rotate(-9deg); border:3px solid rgba(190,40,30,.75); color:rgba(190,40,30,.8); border-radius:7px; padding:1px 9px; font:400 20px/1 'Bebas Neue','Secular One',sans-serif; letter-spacing:4px; pointer-events:none; }
    #hresults.c4r .c4r-score { display:flex; align-items:baseline; justify-content:center; gap:12px; margin:8px 0 2px; flex-wrap:wrap; }
    #hresults.c4r .c4r-score span { font-size:13px; letter-spacing:3px; text-transform:uppercase; opacity:.75; }
    #hresults.c4r .c4r-score b { font:400 38px/1 'Bebas Neue','Secular One',sans-serif; letter-spacing:2px; color:#ffc94a; text-shadow:0 0 24px rgba(255,170,60,.5); }
    #hresults.c4r .c4r-score em { font-style:normal; font-size:13px; font-weight:700; color:#0d1a12; background:#7dffb0; padding:3px 9px; border-radius:999px; }
    #hresults.c4r .c4r-score small { font-size:13px; opacity:.65; }
    #hresults.c4r .c4-end { margin:2px 0 2px; }
    #hresults.c4r .c4r-btns { display:flex; gap:10px; justify-content:center; flex-wrap:wrap; }
    #hresults.c4r .c4r-btns .btn { margin:0; font-size:17px; padding:10px 28px; min-width:0; min-height:0; height:auto; line-height:1.2; }
    #hresults.c4r .c4r-btns .btn.big { padding:10px 40px; }
    #stage.compact #hresults.c4r .c4r-btns { gap:0; } #stage.compact #hresults.c4r .c4r-btns .btn { min-height:calc(48px * var(--px) / 1.15); min-width:calc(48px * var(--px) / 1.15); margin:0 calc(5px * var(--px) / 1.15); } #stage.compact #hresults.c4-res.c4r .panel { max-height:calc(98vh * var(--px) / 1.15); } #stage.compact #hresults.c4r .c4r-cols { grid-template-columns:1.1fr 1fr; } #stage.compact #hresults.c4r .c4r-head { grid-template-columns:1fr auto; } #stage.compact #hresults.c4r .c4r-head .c4-crew { grid-column:2; grid-row:1 / span 3; justify-content:normal; }   /* (g10) phones: 48 px targets */
    @media (max-width: 720px) { #hresults.c4r .c4r-cols { grid-template-columns:1fr; } #hresults.c4r .c4r-head { grid-template-columns:1fr; } #hresults.c4r .c4r-head .c4-crew { grid-column:1; grid-row:auto; justify-content:flex-start; } }
    @media (max-height: 500px) {
      #hresults.c4-res.c4r .panel { padding:8px 14px 10px; max-height:98vh; }
      #hresults.c4r .c4r-head { margin-bottom:6px; padding-bottom:5px; }
      #hresults.c4r .c4r-head h2.c4-rt { font-size:28px; } #hresults.c4r .c4r-head .c4-pass { font-size:12px; } #hresults.c4r .c4r-head .c4r-sub { font-size:11px; }
      #hresults.c4r .c4r-btns .btn { font-size:14px; padding:7px 18px; } #hresults.c4r .c4r-btns .btn.big { padding:7px 28px; }
      #hresults.c4r .c4r-card { padding:7px 10px 8px; } #hresults.c4r .c4r-card h3 { font-size:14px; margin-bottom:5px; }
      #hresults.c4r .c4r-grid { gap:5px; } #hresults.c4r .c4r-grid > div { padding:4px 7px; } #hresults.c4r .c4r-grid b { font-size:15px; } #hresults.c4r .c4r-grid span, #hresults.c4r .c4r-fac > span { font-size:9px; }
      #hresults.c4r .c4r-fac { margin-top:5px; } #hresults.c4r .c4r-fac i { font-size:11px; padding:3px 8px 3px 7px; } #hresults.c4r .c4r-fac i b { font-size:13px; }
      #hresults.c4r .c4r-ledger ol { font-size:11.5px; } #hresults.c4r .c4r-ledger li { padding:1px 0; } #hresults.c4r .c4r-ledger li span { font-size:11px; }
      #hresults.c4r .c4r-ledger li.tot b, #hresults.c4r .c4r-ledger li.each b { font-size:13px; } #hresults.c4r .c4r-stamp { font-size:14px; top:5px; }
      #hresults.c4r .c4r-score { margin:5px 0 2px; gap:8px; } #hresults.c4r .c4r-score b { font-size:30px; }
      #hresults.c4r .c4-end { font-size:11px; margin:0; } #hresults.c4r .c4-next { font-size:13px; } #hresults.c4r .c4r-tail { margin-bottom:5px; } #hresults.c4r .c4-crew i { width:26px; height:26px; } #hresults.c4r .c4-crew { gap:6px; }
    }`;
  Object.assign(S4, {
    results() {
      const prev = this.bestScore ? this.bestScore() : 0;
      this.supOff();
      ORIG.results.call(this);
      const el = document.getElementById('hresults'), R = this.lastResult; if (!el || !R || !el.classList.contains('c4-res')) return;
      try { this.resultsView(el, R, prev); } catch (e) { console.error(e); }
    },
    resultsView(el, R, prev) {
      if (!document.getElementById('c4r-style')) { const st = document.createElement('style'); st.id = 'c4r-style'; st.textContent = CSSR; document.head.appendChild(st); }
      const st = R.stats || {}, k = st.kills || { jackal: 0, cobra: 0, gardener: 0 }, L = x => this.ltr(x);
      const acc = st.shots > 0 ? Math.round(100 * st.hits / st.shots) : 0, podK = st.podHp === null || st.podHp === undefined ? null : clamp(st.podHp, 0, 1);
      const isNew = R.score > prev && prev > 0, best = Math.max(prev, R.score);
      const crewHTML = (el.querySelector('.c4-crew') || {}).innerHTML || '', endTxt = (el.querySelector('.c4-end') || {}).textContent || '';
      const FC = (window.HFly && HFly.FACTION) || { jackal: { col: '#d2611c' }, cobra: { col: '#39ff14' }, gardener: { col: '#9a5cf0' } };
      const left = LEDGER.take - LEDGER.cut - LEDGER.debt - LEDGER.interest - LEDGER.camel, each = Math.floor(left / 6);
      const li = (key, v, cls) => `<li${cls ? ` class="${cls}"` : ''}><span>${t(key)}</span><b dir="ltr">${v}</b></li>`;
      el.classList.add('c4r');
      el.innerHTML = `<div class="c4-bg"></div><div class="panel">
        <header class="c4r-head"><span class="c4-pass">${t('c4_passed')}</span><h2 class="c4-rt">${t('c4_resTitle')}</h2><p class="c4r-sub">${t('c4_resText')}</p><div class="c4-crew">${crewHTML}</div></header>
        <div class="c4r-cols">
          <section class="c4r-card c4r-stats"><h3>${t('c4f_rStats')}</h3>
            <div class="c4r-grid">
              <div><span>${t('c4f_rTime')}</span><b dir="ltr">${this.clock(R.time)}</b></div>
              <div><span>${t('c4_r_acc')}</span><b dir="ltr">${acc}%</b></div>
              <div><span>${t('c4_r_air')}</span><b dir="ltr">${st.air || 0}</b></div>
              <div><span>${t('c4_r_medal')}</span><b class="m-${R.medal || 'none'}">${t('c4_m_' + (R.medal || 'none'))}</b></div>
              <div><span>${t('c4_r_retries')}</span><b dir="ltr">${st.retries || 0}</b></div>
              <div><span>${t('c4f_rBest')}</span><b dir="ltr">${best.toLocaleString('en-US')}</b></div>
              <div class="c4r-wide"><span>${t('c4_r_pod')}</span><b dir="ltr">${podK === null ? '—' : Math.round(podK * 100) + '%'}</b><i class="c4r-bar"><em style="width:${podK === null ? 0 : Math.round(podK * 100)}%"></em></i></div>
            </div>
            <div class="c4r-fac"><span>${t('c4f_rFac')}</span><div>
              <i style="--fc:${FC.jackal.col}">${t('c4f_fJ')} <b dir="ltr">${k.jackal || 0}</b></i><i style="--fc:${FC.cobra.col}">${t('c4f_fC')} <b dir="ltr">${k.cobra || 0}</b></i><i style="--fc:${FC.gardener.col}">${t('c4f_fG')} <b dir="ltr">${k.gardener || 0}</b></i>
            </div></div>
          </section>
          <section class="c4r-card c4r-ledger"><h3>${t('c4f_rLedger')}</h3><div class="c4r-stamp">${t('c4f_rPaid')}</div>
            <ol>${li('c4f_l1', money(LEDGER.take))}${li('c4f_l2', '−' + money(LEDGER.cut), 'neg')}${li('c4f_l3', '−' + money(LEDGER.debt), 'neg')}${li('c4f_l4', '−' + money(LEDGER.interest), 'neg')}${li('c4f_l5', '−' + money(LEDGER.camel), 'neg')}
            ${li('c4f_l6', money(left), 'tot')}${li('c4f_l7', money(each), 'each')}<li class="heli"><span>${t('c4f_l8')}</span><b>${t('c4f_l8v')}</b></li></ol>
          </section>
        </div>
        <div class="c4r-score"><span>${t('c4_r_score')}</span><b dir="ltr">${R.score.toLocaleString('en-US')}</b>${isNew ? `<em>${t('c4_r_new')}</em>` : ''}</div>
        <div class="c4r-tail"><p class="c4-end"></p><p class="c4-next">${t('c4_next')}</p></div>
        <div class="c4r-btns"><button class="btn big" type="button" data-a="menu">${t('quit')}</button><button class="btn" type="button" data-a="free">${t('c4_free')}</button>${window.HCrewStory5 && I18N.he.c4_to5 ? `<button class="btn" type="button" data-a="ch5">${t('c4_to5')}</button>` : ''}</div></div>`;
      el.querySelector('.c4-end').textContent = endTxt;
      const H = this.H;
      el.querySelector('[data-a=menu]').addEventListener('click', () => { el.remove(); H.quit(); });
      el.querySelector('[data-a=free]').addEventListener('click', () => { el.remove(); this.toFree(); });
      // the story goes on: chapter 5 opens on this deck
      const b5 = el.querySelector('[data-a=ch5]'); if (b5) b5.addEventListener('click', () => { el.remove(); const Hh = this.H || window.Heist; if (!Hh || !Hh.active) return; const opts = Object.assign({}, Hh.opts, { story: 'crew5', free: false }); delete opts.cp; delete opts.lab; Hh.stop(); Hh.start(opts); });
      setTimeout(() => { const bt = el.querySelector('[data-a=menu]'); if (bt && el.isConnected) { try { bt.focus({ preventScroll: true }); } catch (e) { bt.focus(); } const pn = el.querySelector('.panel'); if (pn) pn.scrollTop = 0; } }, 80);
    },
  });

  /* ============================================================================ the bridges: a short film between two steps */
  const YARD_ROAD = [[1062, 440], [881, 440], [856, 440], [851, 428]];
  const TWR = { x: 128.5, z: -132.5, y: 244, h: Math.PI / 2 };   // NESHER on COBRA TOWER's pad as HTower parks it and HSky4's takeoff lifts it (nose east)
  // a point along a polyline at distance d (x, z, heading)
  const along = (P, d, o) => { for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d <= L || i === P.length - 2) { const k = clamp(d / (L || 1), 0, 1); o[0] = lerp(a[0], b[0], k); o[1] = lerp(a[1], b[1], k); o[2] = Math.atan2(b[0] - a[0], b[1] - a[1]); return o; } d -= L; } return o; };
  const plen = P => { let L = 0; for (let i = 0; i < P.length - 1; i++) L += Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); return L; };
  Object.assign(S4, {
    bridge(cp, then) {
      if (cp === 'lift' && window.HSky4 && HSky4.open) return then();   // (see br_lift's note below)
      const fn = this['br_' + cp]; if (!fn || !this.world()) return ORIG.bridge.call(this, cp, then);
      const run = this.run; let done = false;
      const end = () => { if (done || run !== this.run) return; done = true; this.skipFn = null; this._fadeIn = 0; if (window.HLAKit && HLAKit.sayClear) HLAKit.sayClear(); this.cine(false); HHud.fade(1, 0.35);
        this.at(this.k(0.4), () => { this.brClean(); then(); }); };
      const B = { preset: 'golden', amb: null, music: null, mus: 1 };
      let beats = null;
      try { beats = fn.call(this, B, end); } catch (e) { console.error(e); beats = null; }
      if (!beats || !this.fl) { this.brClean(); return ORIG.bridge.call(this, cp, then); }
      this.card(cp, 4);
      if (B.music) this.music(B.music, B.mus);
      this.cine(true); this.fadeIn(0.7);
      this.skipFn = end;
      this.play(beats, end, 0.4);
    },
    brClean() {
      for (const f of this._brOff || []) { try { f(); } catch (e) {} } this._brOff = [];
      this.flStop(); this.loopsOff();
    },
    brOff(f) { (this._brOff || (this._brOff = [])).push(f); },
    // a film of the bridge: the map at that hour, ticks of its own
    brStart(B, preset, from) { B.preset = preset; const F = this.flStart({ preset, amb: B.amb }); if (F && from) { try { HLA.setTime(from, 0); HLA.setTime(preset, this.T.fast ? 2 : 30); } catch (e) {} } F && (F.tickers = []); if (F) F.tick = (dt) => { F.ft = (F.ft || 0) + dt / this.k(1); for (const f of F.tickers) { try { f(dt, F.ft); } catch (e) { console.error(e); } } }; return F; },
    // a NESHER of the film's own (rotor on), moved by its own path function each frame: path(ft, out[x, y, z, h, pitch, roll])
    brHeli(F, path, o) {
      o = o || {}; const H = this.H, heli = this.heliProp('nesher', { doors: 0 }); if (!heli) return null;
      heli.group.rotation.order = 'YXZ'; const st = [0, 0, 0, 0, 0, 0], fx = this.fxOf();
      const rot = o.sound === false ? null : this.loopOn('heliRotor', { kind: 'light', x: 0, y: 0, z: 0, rate: o.rpm || 1, load: 0.5, level: o.level || 1 });
      const tick = (dt, ft) => { path(ft, st); heli.group.position.set(st[0], st[1], st[2]); heli.group.rotation.set(st[4], st[3], st[5]);
        const rpm = o.rpmFn ? o.rpmFn(ft) : (o.rpm === undefined ? 1 : o.rpm);
        try { heli.update(dt, { rpm, coll: 0.5, night: !!o.night, fx, cam: H.camera, land: false }); } catch (e) {}
        if (rot) { try { rot.set({ x: st[0], y: st[1] + 3, z: st[2], rate: Math.max(0.05, rpm), load: 0.5 }); } catch (e) {} } };
      if (o.night) { try { const T = H.T, L = 70, cg = new T.CylinderGeometry(0.25, 11, L, 20, 1, true); cg.translate(0, -L / 2, 0);
        const cm = new T.MeshBasicMaterial({ color: 0xfff1d0, transparent: true, opacity: 0.075, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false });
        const beam = new T.Mesh(cg, cm); beam.position.set(0, 0.3, 3.9); beam.rotation.x = -0.42; beam.renderOrder = 6; beam.frustumCulled = false; heli.group.add(beam);
        const sg = new T.SphereGeometry(0.22, 10, 8), lamp = new T.Mesh(sg, new T.MeshBasicMaterial({ color: 0xfff6e0 })); lamp.position.set(0, 0.3, 3.9); heli.group.add(lamp);
        this.brOff(() => { for (const m of [beam, lamp]) { if (m.parent) m.parent.remove(m); m.geometry.dispose(); m.material.dispose(); } }); } catch (e) {} }
      tick(0, 0); F.tickers.push(tick); heli._st = st; return heli;
    },
    // the POD on four slings under a heli (the slings follow every frame)
    brSling(F, heli, cable) {
      const T = this.H.T; let pod = null; try { pod = HLAKit.prop('pod'); this.own(pod.group); } catch (e) { return null; }
      const lg = new T.BufferGeometry(), lp = new Float32Array(24); lg.setAttribute('position', new T.BufferAttribute(lp, 3));
      const sl = new T.LineSegments(lg, new T.LineBasicMaterial({ color: 0x23262a })); sl.frustumCulled = false; this.own(sl);
      const hv = new T.Vector3(), rv = new T.Vector3(); let sw = 0;
      F.tickers.push((dt, ft) => {
        heli.group.updateMatrixWorld(true); if (heli.anchors && heli.anchors.hook) heli.anchors.hook.getWorldPosition(hv); else hv.copy(heli.group.position);
        sw = Math.sin(ft * 1.1) * 0.6; pod.group.position.set(hv.x + sw * Math.cos(heli._st[3]), hv.y - cable - RING, hv.z - sw * Math.sin(heli._st[3])); pod.group.rotation.y = heli._st[3] * 0.8 + sw * 0.1;
        let k = 0; for (const r of pod.rings) { r.getWorldPosition(rv); lp[k++] = hv.x; lp[k++] = hv.y; lp[k++] = hv.z; lp[k++] = rv.x; lp[k++] = rv.y; lp[k++] = rv.z; } lg.attributes.position.needsUpdate = true;
      });
      return pod;
    },
    // a straight flight: from a to b ([x, y, z]) over dur seconds, heading along it, a little nose-down
    fly(a, b, dur, out, ft, bank) { const k = clamp(ft / dur, 0, 1); for (let i = 0; i < 3; i++) out[i] = lerp(a[i], b[i], k); out[3] = Math.atan2(b[0] - a[0], b[2] - a[2]); out[4] = 0.09; out[5] = (bank || 0) * Math.sin(ft * 0.4); return out; },
    // seat a rig in a heli seat (pilot pose); taken out again when the bridge ends
    seat(heli, seatName, rig, pose) {
      if (!heli || !rig || !heli.seats || !heli.seats[seatName]) return;
      const g = rig.group; if (g.parent) g.parent.remove(g); heli.seats[seatName].add(g); g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.visible = true;
      try { rig.setPose(pose || 'pilot', 0, 1); } catch (e) {}
      const F = this.fl; if (F) F.tickers.push((dt, ft) => { try { rig.setPose(pose || 'pilot', ft, 1); } catch (e) {} });
      this.brOff(() => { if (g.parent) g.parent.remove(g); g.position.set(0, 0, 0); });
    },

    // 17:00: the van to Tooth's scrapyard
    br_yard(B, end) {
      B.amb = [0.4, { la: 1 }]; B.music = 'la_deal'; const F = this.brStart(B, 'golden'); if (!F) return null; const W = this.world();
      const van = this.vehicleProp('van', { color: '#c9b88e', seed: 3, lights: false }), L = plen(YARD_ROAD), vs = [0, 0, 0], tr = { d: 0, on: true };
      const eng = this.loopOn('carEngine', { kind: 'van', x: 1062, y: 1, z: 440, rate: 0.6, load: 0.4, level: 0.9 });
      F.tickers.push((dt) => { if (!van) return; const v = tr.d > L - 26 ? Math.max(0, (L - tr.d) / 26) * 11 + 0.4 : 11; if (tr.on) tr.d = Math.min(L, tr.d + v * dt / this.k(1)); along(YARD_ROAD, tr.d, vs);
        van.group.position.set(vs[0], W.ground(vs[0], vs[1]), vs[1]); van.group.rotation.y = vs[2]; this.spin(van, v * dt);
        if (eng) { try { eng.set({ x: vs[0], y: 1, z: vs[1], rate: 0.3 + v / 22, load: 0.35 }); } catch (e) {} } if (tr.d >= L && tr.on) { tr.on = false; this.sfx('carDoor', { vol: 0.4 }); } });
      const C = {
        high: { a: [992, 104, 612], b: [966, 96, 592], la: [880, 6, 436], lb: [862, 6, 434], fov: 46, dur: 10, ease: 'lin', far: 12000 },
        side: { dur: 14, near: 0.4, ease: 'lin', fn: (k, ct, o) => { o.p[0] = vs[0] - 7.5; o.p[1] = 1.55; o.p[2] = vs[1] + 6.8; o.l[0] = vs[0] + 0.5; o.l[1] = 1.2; o.l[2] = vs[1]; o.fov = 46; } },
        gate: { dur: 14, near: 0.4, ease: 'lin', fn: (k, ct, o) => { o.p[0] = 853.5; o.p[1] = 1.45; o.p[2] = 405; o.l[0] = vs[0]; o.l[1] = 1.3; o.l[2] = vs[1]; o.fov = clamp(2 * Math.atan(5.5 / (Math.hypot(vs[0] - 853.5, vs[1] - 405) || 1)) * 180 / Math.PI, 10, 40); } },
      };
      return [
        { fn: () => { tr.d = 105; this.cut(C.high); } }, { wait: 1.6 },
        { say: ['sunny', 'c4_y1', { radio: true }] },
        { fn: () => { tr.d = 0; this.cut(C.side); }, say: ['yoav', 'c4_y2'] }, { say: ['sunny', 'c4_y3', { radio: true }] }, { say: ['gefen', 'c4_y4'] },
        { fn: () => { tr.d = Math.max(tr.d, L - 70); this.cut(C.gate); }, say: ['hadar', 'c4_y5'] }, { say: ['dolev', 'c4_y6'] }, { wait: 1.2 },
      ];
    },
    // 18:10: Tooth sends every Jackal to the wash (the wash bed, golden hour)
    br_river(B, end) {
      B.amb = [0.4, { la: 0.6 }]; B.music = 'la_chase'; B.mus = 1; const F = this.brStart(B, 'golden'); if (!F) return null; const W = this.world();
      const wx = HLA.washX ? (z => HLA.washX(z)) : (z => z < 0 ? lerp(724, 756, -z / 300) : z < 300 ? lerp(724, 700, z / 300) : lerp(700, 684, (z - 300) / 300));
      const cars = [['pickup', '#d2611c', 110], ['bike', '#2a2a2a', 80], ['pickup', '#8a3b12', 140], ['bike', '#d2611c', 50]].map(([kind, color, z0], i) => { const v = this.vehicleProp(kind, { color, seed: 7 + i, lights: true }); return v && { v, z: z0, off: [3.5, -2.5, -5, 1][i], sp: 24 + i * 2.5 }; }).filter(Boolean);
      const eng = this.loopOn('carEngine', { kind: 'pickup', x: 724, y: -9, z: 0, rate: 0.9, load: 0.8, level: 1 });
      F.tickers.push((dt) => { let n = null; for (const c of cars) { c.z += c.sp * dt / this.k(1); const x = wx(c.z) + c.off; c.v.group.position.set(x, W.ground(x, c.z), c.z); c.v.group.rotation.y = Math.atan2(wx(c.z + 5) - wx(c.z), 5); this.spin(c.v, c.sp * dt); if (!n || Math.abs(c.z - 250) < Math.abs(n.z - 250)) n = c; }
        if (eng && n) { try { eng.set({ x: wx(n.z), y: -8, z: n.z, rate: 1, load: 0.8 }); } catch (e) {} } });
      const C = {
        bed: { dur: 9, near: 0.4, ease: 'lin', fn: (k, ct, o) => { const cz = 262, bx = wx(cz) - 11; o.p[0] = bx; o.p[1] = W.ground(bx, cz) + 0.9; o.p[2] = cz; const c = cars[0] || { z: 150 }, lz = Math.min(c.z, cz - 25); o.l[0] = wx(lz) + 1; o.l[1] = o.p[1] + 0.6; o.l[2] = lz; o.fov = 42; } },
        top: { dur: 10, ease: 'lin', near: 0.5, fn: (k, ct, o) => { const c = cars[2] || cars[0] || { z: 300 }, pz = c.z - 24; o.p[0] = wx(pz) - 8; o.p[1] = W.ground(wx(pz), pz) + 36; o.p[2] = pz; o.l[0] = wx(c.z + 10); o.l[1] = W.ground(wx(c.z), c.z) + 1; o.l[2] = c.z + 10; o.fov = 44; } },
      };
      return [
        { fn: () => this.cut(C.bed) }, { wait: 0.8 },
        { say: ['tooth', 'c4f_br1', { radio: true }] }, { say: ['jackal', 'c4f_br2', { radio: true }] }, { say: ['tooth', 'c4f_br3', { radio: true }] },
        { fn: () => this.cut(C.top), say: ['dolev', 'c4f_br4'] }, { say: ['gefen', 'c4f_br5'] }, { wait: 0.6 },
      ];
    },
    // 19:00: under COBRA TOWER at sunset: the long look up to the roof (and the chopper on it), the six on the kerb
    br_tower(B, end) {
      B.amb = [0.45, { la: 1 }]; B.music = 'la_heist'; const F = this.brStart(B, 'dusk', 'golden'); if (!F) return null;
      const heli = this.brHeli(F, (ft, o) => { o[0] = TWR.x; o[1] = TWR.y; o[2] = TWR.z; o[3] = TWR.h; o[4] = 0; o[5] = 0; }, { rpm: 0, sound: false });
      if (heli && heli.setTied) { try { heli.setTied(true); } catch (e) {} }
      const van = this.vehicleProp('van', { color: '#c9b88e', seed: 3, lights: false }); if (van) { van.group.position.set(158, 0, -62.2); van.group.rotation.y = -Math.PI / 2; }
      const crew = this.crew('plain'), sp = { yoav: [150.5, -67.6], gefen: [148.2, -68.2], hadar: [152.8, -68.0], ido: [146.2, -67.4], nehorai: [154.6, -67.2], dolev: [149.6, -66.4] };
      for (const id of IDS) { const a = this.actor(id, crew[id], sp[id][0], sp[id][1], Math.PI, { pose: 'idle' }); if (a) { a.face = [TWR.x + 10, 0, TWR.z]; a.look = [140, 200, -120]; } }
      const C = {
        up: { a: [161, 1.6, -63.5], b: [160.5, 1.7, -64.2], la: [146, 22, -97], lb: [130, 252, -128], fov: 52, fovB: 34, dur: 13, near: 0.4, ease: 'io' },
        roof: { dur: 14, ease: 'lin', far: 12000, fn: (k, ct, o) => { const a = 2.2 + k * 0.5; o.p[0] = TWR.x + Math.cos(a) * 46; o.p[1] = TWR.y + 16 - k * 4; o.p[2] = TWR.z + Math.sin(a) * 46; o.l[0] = TWR.x; o.l[1] = TWR.y + 2; o.l[2] = TWR.z; o.fov = 40; } },
        kerb: { a: [157.5, 1.35, -75.2], b: [157.0, 1.4, -74.6], la: [150.3, 1.45, -67.4], lb: [150.3, 1.5, -67.4], fov: 40, dur: 16, near: 0.3, ease: 'lin' },
      };
      return [
        { fn: () => this.cut(C.up) }, { wait: 1.2 },
        { say: ['sunny', 'c4_t1', { radio: true }] }, { say: ['sunny', 'c4_t2', { radio: true }] },
        { fn: () => this.cut(C.roof), say: ['nehorai', 'c4_t3'] }, { say: ['sunny', 'c4_t4', { radio: true }] }, { say: ['nehorai', 'c4_t5'] },
        { fn: () => { this.cut(C.kerb); for (const a of F.actors) a.look = null; }, say: ['yoav', 'c4_t6'] },
        ['gefen', 'c4f_bt7', {}, 'single'], ['yoav', 'c4f_bt8', {}, () => this.single('yoav', { side: 1 })], ['hadar', 'c4f_bt9', {}, 'single'], ['gefen', 'c4f_bt10', {}, 'single'], { wait: 0.8 },
      ];
    },
    // 19:40: on the roof, in the Queen's chopper: Ido and the switches
    br_heli(B, end) {
      // golden: HTower's last light and HSky4's lift-off ('liftoff' is golden too) on both sides of this film; NESHER's nose is east, so
      // the windscreen shots look into the low sun: they are exposed for the cockpit (exp)
      B.amb = [0.35, { la: 0.5, sky: 0.6 }]; B.music = 'la_air'; const F = this.brStart(B, 'golden'); if (!F) return null;
      let rpm = 0;
      const heli = this.brHeli(F, (ft, o) => { o[0] = TWR.x; o[1] = TWR.y; o[2] = TWR.z; o[3] = TWR.h; o[4] = 0; o[5] = 0; }, { rpmFn: () => rpm, sound: true, level: 0.8 });
      if (!heli) return null;
      if (heli.setDoor) { try { heli.setDoor('L', 1); } catch (e) {} }
      const crew = this.crew('combat'); this.seat(heli, 'pilot', crew.ido, 'pilot'); this.seat(heli, 'copilot', crew.hadar, 'sit'); this.seat(heli, 'pax0', crew.gefen, 'sit'); this.seat(heli, 'pax1', crew.dolev, 'sit');
      F.tickers.push((dt) => { if (rpm > 0 && rpm < 1) rpm = Math.min(1, rpm + dt / this.k(1) * 0.12); });
      const N = (lx, ly, lz, out) => { heli.group.updateMatrixWorld(true); const v = this._bv || (this._bv = new this.H.T.Vector3()); v.set(lx, ly, lz); heli.group.localToWorld(v); out[0] = v.x; out[1] = v.y; out[2] = v.z; return out; };
      const C = {
        wide: { dur: 12, ease: 'lin', far: 12000, fn: (k, ct, o) => { N(-9 + k * 2, 4.5, 11, o.p); N(0, 1.6, 0, o.l); o.fov = 44; } },
        glass: { dur: 10, near: 0.2, ease: 'lin', exp: 2.1, fn: (k, ct, o) => { N(-0.75 + 0.12 * k, 2.1, 6.9, o.p); N(-0.2, 1.62, 2.0, o.l); o.fov = 34; } },
        glass2: { dur: 10, near: 0.2, ease: 'lin', exp: 2.1, fn: (k, ct, o) => { N(1.1 - 0.1 * k, 2.0, 6.4, o.p); N(-0.4, 1.66, 2.05, o.l); o.fov = 30; } },
        side: { dur: 10, near: 0.3, ease: 'lin', far: 12000, fn: (k, ct, o) => { N(7.2 - k * 0.8, 3.0, -5.8, o.p); N(0, 1.7, 0.4, o.l); o.fov = 40; } },
        spin: { dur: 9, ease: 'lin', far: 12000, fn: (k, ct, o) => { const a = -0.6 + k * 0.5; N(Math.sin(a) * 16, 6 + k * 2, Math.cos(a) * 16, o.p); N(0, 2.5, 0, o.l); o.fov = 42; } },
      };
      return [
        { fn: () => this.cut(C.wide) }, { wait: 1.0 },
        { fn: () => this.cut(C.glass), say: ['ido', 'c4f_bh1'] }, { say: ['hadar', 'c4f_bh2'] },
        { fn: () => this.cut(C.side), say: ['gefen', 'c4f_bh3'] }, { say: ['ido', 'c4f_bh4'] },
        { fn: () => this.cut(C.glass2), say: ['sunny', 'c4f_bh5', { radio: true }] },
        { fn: () => { this.cut(C.spin); rpm = 0.02; this.sfx('heliStart', { x: TWR.x, y: TWR.y, z: TWR.z, vol: 0.9 }); this.music('la_air', 2); }, wait: 6.5 },
      ];
    },
    // 21:00: the city at war under them (from the air)
    br_war(B, end) {
      B.amb = [0.4, { la: 0.6, night: 1, sky: 0.5 }]; B.music = 'la_war'; B.mus = 2; const F = this.brStart(B, 'night'); if (!F) return null;
      const A0 = [900, 170, 700], A1 = [520, 150, 250];
      const heli = this.brHeli(F, (ft, o) => this.fly(A0, A1, 28, o, ft, 0.06), { night: true });
      // the battles: on the streets under the flight path (a street node, never the wash or the yard)
      const W = this.world(), spots = [];
      for (const [x, z, a, b2] of [[770, 545, 'jackal', 'cobra'], [688, 452, 'cobra', 'jackal'], [612, 362, 'jackal', 'cobra'], [745, 470, 'cobra', 'jackal']]) {
        let px = x, pz = z;
        try { for (let tr2 = 0; tr2 < 4; tr2++) { const ni = W.roads.nearest(px, pz, true), nd = ni >= 0 && W.roads.nodes[ni]; if (!nd) break; const wet = HLA.washX && Math.abs(nd.x - HLA.washX(nd.z)) < 50, yd = nd.x > 728 && nd.x < 852 && nd.z > 368 && nd.z < 472; if (!wet && !yd) { px = nd.x; pz = nd.z; break; } px += 70; pz += 25; } } catch (e) {}
        spots.push([px, pz]); }
      const sk = []; spots.forEach(([x, z], i) => { try { const h = HLA.skirmish(x, z, { a: i % 2 ? 'cobra' : 'jackal', b: i % 2 ? 'jackal' : 'cobra', n: 14, r: 24 }); if (h) sk.push(h); } catch (e) {} });
      this.brOff(() => { for (const h of sk) { try { h.stop(); } catch (e) {} } });
      const st = () => heli ? heli._st : [500, 140, 300, 0], S0 = spots[1] || [690, 450], pass = { p: null };
      const C = {
        chase: { dur: 12, ease: 'lin', far: 12000, fn: (k, ct, o) => { const p = st(), h = p[3]; o.p[0] = p[0] - Math.sin(h) * 22 + Math.cos(h) * 7; o.p[1] = p[1] + 6; o.p[2] = p[2] - Math.cos(h) * 22 - Math.sin(h) * 7; o.l[0] = p[0] + Math.sin(h) * 26; o.l[1] = p[1] - (this.H.q === 'low' ? 7 : 16); o.l[2] = p[2] + Math.cos(h) * 26; o.fov = this.H.q === 'low' ? 44 : 50; } },
        down: { dur: 10, ease: 'lin', far: 12000, fn: (k, ct, o) => { const a = 3.6 + k * 0.25; o.p[0] = S0[0] + Math.cos(a) * 62; o.p[1] = W.ground(S0[0], S0[1]) + 40 - k * 4; o.p[2] = S0[1] + Math.sin(a) * 62; o.l[0] = S0[0]; o.l[1] = W.ground(S0[0], S0[1]) + 1; o.l[2] = S0[1]; o.fov = 36; } },
        // a fly-by: the camera waits where NESHER will be in 3 s, 16 m to the side, and turns with it
        pass: { dur: 10, ease: 'lin', far: 12000, fn: (k, ct, o) => { const p = st(); if (!pass.p) { const q = this.fly(A0, A1, 28, [0, 0, 0, 0, 0, 0], (F.ft || 0) + 3.2), h = q[3]; pass.p = [q[0] + Math.cos(h) * 16, q[1] - 5, q[2] - Math.sin(h) * 16]; } o.p[0] = pass.p[0]; o.p[1] = pass.p[1]; o.p[2] = pass.p[2]; o.l[0] = p[0]; o.l[1] = p[1] + 1; o.l[2] = p[2]; o.fov = 50; } },
      };
      // (Sunny's briefing, "because of us" and the three jobs are HSky4's own 'war' film right after this: sk_w1..w5)
      return [
        { fn: () => this.cut(C.chase) }, { wait: 4.2 },
        { fn: () => this.cut(C.down), say: ['jackal', 'c4f_bw1', { radio: true }] }, { say: ['cobra', 'c4f_bw2', { radio: true }] },
        { fn: () => { pass.p = null; this.cut(C.pass); }, say: ['yoav', 'c4f_bw3'] }, { say: ['gefen', 'c4f_bw4'] }, { wait: 1.6 },
      ];
    },
    // 23:00: over the hills to the Orchid
    br_orchid(B, end) {
      B.amb = [0.35, { night: 1, sky: 0.6 }]; B.music = 'la_orchid'; B.mus = 0; const F = this.brStart(B, 'night'); if (!F) return null;
      // after HSky4's drop at the canyon LZ (-640, 190, -2300): NESHER drifts up the canyon over the four, toward where HOrchid's intro
      // shows it pulling away (the club's local (36, -6, 102) = world (-664, 304, -2448))
      const A0 = [-641, 240, -2318], A1 = [-660, 318, -2436];
      const heli = this.brHeli(F, (ft, o) => { this.fly(A0, A1, 30, o, ft, 0.03); o[4] = 0.03; }, { night: true });
      const st = () => heli ? heli._st : [-500, 400, -2100, 0];
      const C = {
        estate: { a: [-560, 352, -2400], b: [-575, 348, -2420], la: [-700, 318, -2575], lb: [-700, 318, -2578], fov: 36, dur: 12, ease: 'lin' },
        chase: { dur: 14, ease: 'lin', far: 12000, fn: (k, ct, o) => { const p = st(), h = p[3], ex = -700 - p[0], ey = 318 - p[1], ez = -2575 - p[2], eL = Math.hypot(ex, ey, ez) || 1; o.p[0] = p[0] - Math.sin(h) * 15 - Math.cos(h) * 5; o.p[1] = p[1] + 3.5; o.p[2] = p[2] - Math.cos(h) * 15 + Math.sin(h) * 5; o.l[0] = p[0] + ex / eL * 22; o.l[1] = p[1] + ey / eL * 22 - 2; o.l[2] = p[2] + ez / eL * 22; o.fov = 50; } },
      };
      return [
        { fn: () => this.cut(C.estate) }, { wait: 1.2 },
        { say: ['yoav', 'c4f_bo1', { radio: true }] }, { say: ['gefen', 'c4f_bo2', { radio: true }] }, { say: ['nehorai', 'c4f_bo3', { radio: true }] },
        { fn: () => this.cut(C.chase), say: ['gefen', 'c4f_bo4', { radio: true }] }, { say: ['hadar', 'c4f_bo5', { radio: true }] }, { say: ['gefen', 'c4f_bo6', { radio: true }] }, { wait: 1.0 },
      ];
    },
    // 23:40 (lift): no film of the story's own. HOrchid's finale leaves NESHER on the cable over the open roof and HSky4's
    // 'roof' film goes on from exactly there, so bridge() opens the segment at once; HSky4's own title card ('THE ORCHID · 23:40 · the
    // roof is open') is the step's card.
    // 23:55: the POD under NESHER over THE ORCHID, the whole city after them
    br_escape(B, end) {
      B.amb = [0.4, { la: 0.6, night: 1, sky: 0.6 }]; B.music = 'la_air'; B.mus = 3; const F = this.brStart(B, 'night'); if (!F) return null;
      // NESHER with the POD, from the climb ring over THE ORCHID (where the lift ends) to where HSky4's escape starts (canyon:
      // -670, 396, -2602, nose -0.23): a slow turn down the canyon
      const A0 = [-702, 384, -2588], A1 = [-671, 395, -2606], H0 = 0.9, H1 = -0.23;
      const heli = this.brHeli(F, (ft, o) => { const k = clamp(ft / 22, 0, 1), e = k * k * (3 - 2 * k); for (let i = 0; i < 3; i++) o[i] = lerp(A0[i], A1[i], e); o[3] = lerp(H0, H1, e); o[4] = 0.05 * Math.sin(k * Math.PI); o[5] = -0.06 * Math.sin(k * Math.PI); }, { night: true });
      if (heli) this.brSling(F, heli, CABLE);
      const st = () => heli ? heli._st : [0, 170, 0, 0];
      const C = {
        chase: { dur: 14, ease: 'lin', far: 12000, fn: (k, ct, o) => { const p = st(), h = p[3]; o.p[0] = p[0] - Math.sin(h) * 30 + Math.cos(h) * 14; o.p[1] = p[1] - 3; o.p[2] = p[2] - Math.cos(h) * 30 - Math.sin(h) * 14; o.l[0] = p[0]; o.l[1] = p[1] - 6.5; o.l[2] = p[2]; o.fov = 52; } },
        under: { dur: 12, ease: 'lin', far: 12000, fn: (k, ct, o) => { const p = st(), h = p[3]; o.p[0] = p[0] + Math.sin(h) * 34 + Math.cos(h) * 16; o.p[1] = p[1] - 12; o.p[2] = p[2] + Math.cos(h) * 34 - Math.sin(h) * 16; o.l[0] = p[0]; o.l[1] = p[1] - 1.5; o.l[2] = p[2]; o.fov = 54; } },
      };
      return [
        { fn: () => this.cut(C.chase) }, { wait: 1.0 },
        { say: ['hadar', 'c4_e1'] }, { wait: 0.6 },
        { fn: () => this.cut(C.under), say: ['gefen', 'c4_e4'] }, { say: ['dolev', 'c4_e5'] }, { wait: 0.4 }, { say: ['dolev', 'c4_e6'] }, { wait: 0.8 },
      ];
    },
  });

})();
