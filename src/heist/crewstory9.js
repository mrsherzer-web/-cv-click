/* HCrewStory9 (src/heist/crewstory9.js) - chapter 9, "SMALL COUNTRY, BIG TROUBLE" (ארץ קטנה, צרות גדולות): the core.

   Chapter 9 is a third table of chapters on the one story object (crewstory7.js: chapterAdd / chapterGo). It has no open world of its
   own: before it, between its sittings and after it the player is in chapter 8's open country (h_free), and this file joins the two.

   SAVES    kotc_crew9_cp   { v, cp, choice ('A' Shlomi finished | 'B' left alive), flags { deal: 'half' | 'more', ... }, retries, t }
            kotc_crew9_done { done, t, n, choice, deal }
            kotc_il.n9 = 1  once the opening at the Couch Spot was seen (Israel's own record, so a save that finished chapter 8 gets it once)
            Nothing of chapters 1-8 is rewritten; the wallet (kotc_base) is only added to, at the ending.
   ENTRY    - chapter 8's results screen ("roam Israel"), and the first entry into the open country of a save that had finished
              chapter 8 before this chapter existed: the opening (n_open), once; then the open country
            - the title card: the opening if it was never seen, else the open country by Nehorai's house; a save in progress: the
              "continue?" card; a finished chapter: the open country
            - the yellow N at Nehorai's house, in the open country: [E] / touch "check the drive with Nehorai" ->
              "start chapter 9" | "stay in the open world" (a save in progress: continue it; a finished chapter: play it again)
   STEPS    def9(name, at | fn, fn): a step on the map of Israel, warmed up at a place; checkpoints in CP_STEP (27 of them)
   PLACES   S.NEHO9 { x, y, z, door, drive, gate }: Nehorai's house. An invented house on a plot the map data leaves empty beside
            Sderot HaAmirim in Katzir (the street is real, the house and its place are not: no address is meant)
   API      card9(n, sec), n9State() -> 'off' | 'new' | 'part' | 'done', n9Ask(R), toFree9(o), rico9() -> true when Rico was finished in stage 7

   SHLOMI "THE SCORPION" AZULAY, his organisation, his estate on the Carmel, the port compound, the restaurant and the abandoned
   garage are invented. Place and street names are real geography. */
(function () {
  'use strict';
  const S = window.HCrewStory9; if (!S || !window.C7_TEXT || !S.def8 || !S.PL8 || !window.HIL) return;
  const PI = Math.PI, hyp = Math.hypot, clamp = S.clamp, ang = (x, z) => Math.atan2(x, z), PL = S.PL8, SEVEN = S.SEVEN8;
  const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }, del(k) { try { localStorage.removeItem(k); } catch (e) {} } };
  const KEY_CP = 'kotc_crew9_cp', KEY_DONE = 'kotc_crew9_done';

  C7_TEXT({
    // the title screen's card, the loading card
    ch9n: ['פרק 9 · חדש', 'CHAPTER 9 · NEW'], ch9: ['ארץ קטנה, צרות גדולות', 'SMALL COUNTRY, BIG TROUBLE'], ch9s: ['קציר · חדרה · חיפה · שבעה חברים', 'Katzir · Hadera · Haifa · seven friends'],
    ch9c: ['המשך: {s}', 'Continue: {s}'], ch9d: ['פרק 9 · הושלם', 'CHAPTER 9 · DONE'], ch9w: ['עולם פתוח · ישראל', 'Free roam · Israel'],
    c9_title: ['ארץ קטנה, צרות גדולות', 'SMALL COUNTRY, BIG TROUBLE'], c9_sub: ['מלך הספה · פרק 9', 'King of the Couch · Chapter 9'],
    c9_tip1: ['בפרק הזה משחקים בכל השבעה. כפתור ההחלפה מעביר את השליטה בין מי שנמצא במשימה.', 'All seven are played in this chapter. The switch button moves control between whoever is on the mission.'],
    c9_tip2: ['כל משימה שומרת נקודות ביניים. כישלון מחזיר לנקודה האחרונה, לא לתחילת הפרק.', 'Every mission saves checkpoints. A fail returns you to the last one, not to the start of the chapter.'],
    c9_tip3: ['ה־N הצהוב בקציר הוא הבית של נהוראי. שם מתחיל פרק 9, ואפשר לחזור אליו מתי שרוצים.', "The yellow N in Katzir is Nehorai's house. Chapter 9 starts there, and you can come back to it whenever you like."],
    // scenes (the pause screen, the cards). The titles are the script's own, in both languages
    c9_n0: ['הסוד של ויקטור', "VICTOR'S SECRET"], c9_n1: ['דברים שלא היינו צריכים לראות', "THINGS WE SHOULDN'T HAVE SEEN"], c9_n2: ['מרדף בקציר', 'WELCOME TO OUR NEIGHBORHOOD'], c9_n3: ['שישי אצלנו', 'FRIDAY NIGHT'],
    c9_n4: ['ליל שישי', 'FRIDAY NIGHT TROUBLE'], c9_n5: ['האויב של האויב שלי', 'THE ENEMY OF MY ENEMY'], c9_n6: ['השוד הגדול של חיפה', 'THE HAIFA HEIST'], c9_n7: ['העקרב', 'THE SCORPION'], c9_n8: ['עכשיו אנחנו משחקים', "NOW WE'RE PLAYING"],
    c9_p0: ['ספוט ספה, קציר · 06:12', 'Spot Sapa, Katzir · 06:12'], c9_p1: ['הבית של נהוראי, קציר · 14:30', "Nehorai's house, Katzir · 14:30"], c9_p2: ['קציר · אחר הצהריים', 'Katzir · the afternoon'], c9_p3: ['קציר · יום שישי, 15:00', 'Katzir · Friday, 15:00'],
    c9_p4: ['קציר · ליל שישי', 'Katzir · Friday night'], c9_p5: ['חיפה, מסעדה מול הים · שבת, 11:30', 'Haifa, a restaurant by the sea · Saturday, 11:30'], c9_p6: ['נמל חיפה · 02:00', 'The port of Haifa · 02:00'],
    c9_p7: ['כבישי הכרמל, חיפה · 04:20', 'The roads of the Carmel, Haifa · 04:20'], c9_p8: ['מצפה דור · למחרת, 18:45', 'Mitzpe Dor · the next day, 18:45'],
    // checkpoints
    c9_cp_open: ['הסוד של ויקטור', "Victor's secret"], c9_cp_m1: ['הכונן, אצל נהוראי', "The drive, at Nehorai's"], c9_cp_win: ['התיקייה TARGETS', 'The TARGETS folder'], c9_cp_m2: ['אחרי הג׳יפ השחור', 'After the black jeep'],
    c9_cp_chase: ['המרדף מחוץ לקציר', 'The chase out of Katzir'], c9_cp_forest: ['ביער', 'In the forest'], c9_cp_scorp: ['האחוזה בכרמל, 16:45', 'The estate on the Carmel, 16:45'], c9_cp_m3: ['שישי בקציר', 'Friday in Katzir'],
    c9_cp_dinner: ['ארוחת שישי, 20:15', 'Friday dinner, 20:15'], c9_cp_m4: ['אחרי האופנועים', 'After the motorbikes'], c9_cp_trap: ['המוסך הנטוש', 'The abandoned garage'], c9_cp_pit: ['בור הטיפולים', 'The service pit'],
    c9_cp_out: ['יוצאים מהמוסך', 'Out of the garage'], c9_cp_m5: ['המסעדה בחיפה', 'The restaurant in Haifa'], c9_cp_terms: ['תנאים טובים יותר', 'Better terms'], c9_cp_m6: ['הנמל, 02:00', 'The port, 02:00'],
    c9_cp_crane: ['המנוף של דולב', "Dolev's crane"], c9_cp_ambush: ['המלכודת בנמל', 'The trap in the port'], c9_cp_deck: ['הסיפון והמנוף הפגוע', 'The deck and the broken crane'], c9_cp_haul: ['מוציאים את המטען', 'Getting the cargo out'],
    c9_cp_boats: ['המפרץ', 'The bay'], c9_cp_m7: ['הכבישים של הכרמל', 'The roads of the Carmel'], c9_cp_yard: ['החצר והבריכה', 'The yard and the pool'], c9_cp_house: ['בתוך האחוזה', 'Inside the estate'],
    c9_cp_balc: ['המרפסת', 'The balcony'], c9_cp_verdict: ['מה עושים עם העקרב', 'What to do with the Scorpion'], c9_cp_dor: ['מצפה דור, 18:45', 'Mitzpe Dor, 18:45'],
    // who speaks
    c9_n_shlomi: ['שלומי ״העקרב״', 'Shlomi "the Scorpion"'], c9_n_lieut: ['הסגן', 'The lieutenant'], c9_n_goon: ['איש של העקרב', "The Scorpion's man"],
    c9_chA: ['העקרב חוסל', 'The Scorpion is finished'], c9_chB: ['העקרב עזב את הארץ', 'The Scorpion left the country'],
    // Nehorai's house in the open country
    c9_p_neho: ['הבית של נהוראי', "Nehorai's house"], c9_n_mark: ['נהוראי · הכונן', 'Nehorai · the drive'], c9_b_drive: ['בדוק את הכונן עם נהוראי', 'Check the drive with Nehorai'], c9_b_again: ['לדבר עם נהוראי', 'Talk to Nehorai'],
    c9_q_t: ['הכונן של ויקטור', "Victor's drive"], c9_q_s: ['נהוראי מוכן לחבר אותו למחשב. מה שיש בפנים ישנה את השבוע של כולם.', 'Nehorai is ready to plug it in. What is on it will change the week for all of them.'],
    c9_q_go: ['התחל את פרק 9 — ארץ קטנה, צרות גדולות', 'Start chapter 9 — Small Country, Big Trouble'], c9_q_free: ['המשך בעולם הפתוח', 'Stay in the open world'],
    c9_q_part: ['נקודת השמירה: {s}', 'Saved at: {s}'], c9_q_cont: ['המשך את פרק 9 — {s}', 'Continue chapter 9 — {s}'],
    c9_q_doneT: ['פרק 9 הושלם', 'Chapter 9 is finished'], c9_q_doneS: ['אפשר לשחק אותו שוב מההתחלה. הכסף, הנכסים והרכבים נשארים כמו שהם, והתגמולים לא ניתנים פעם שנייה.', 'You can play it again from the start. Money, assets and vehicles stay as they are, and the rewards are not paid a second time.'],
    c9_q_again: ['שחק שוב את פרק 9', 'Play chapter 9 again'],
    c9_t_n: ['N צהוב · הבית של נהוראי בקציר', "Yellow N · Nehorai's house in Katzir"], c9_o_n: ['הכונן של ויקטור', "Victor's drive"], c9_o_na: ['להגיע אל ה־N הצהוב, הבית של נהוראי', "Go to the yellow N, Nehorai's house"],
    c9_o_nb: ['או להמשיך בעולם הפתוח: ה־N מחכה', 'Or carry on in the open world: the N will wait'],
    // the opening at the Couch Spot. The four lines are the script's own; the first is a bridge (the script tells it as narration)
    c9_0_d0: ['אני רק אומר: יש מקום בחדרה שפותח בשש. שש!', "All I'm saying: there's a place in Hadera that opens at six. Six!"],
    c9_0_n1: ['טוב, אז מה עושים עם הדבר הזה?', 'Okay, so what do we do with this thing?'],
    c9_0_g1: ['קודם כול הולכים הביתה לישון. אני כבר לא יודע איזה יום היום.', "First of all we go home and sleep. I don't even know what day it is any more."],
    c9_0_h1: ['ולך אין בעיה לישון כשיש על הראש שלנו ארגון פשע בינלאומי?', 'And you have no problem sleeping with an international crime organisation on our heads?'],
    c9_0_g2: ['יש לי בעיה לישון כשדולב מדבר. חוץ מזה הכול בסדר.', 'I have a problem sleeping when Dolev talks. Apart from that everything is fine.']
  });

  /* ============================================================================================ the chapter's tables */
  const CP_STEP = { open: 'n_open', m1: 'n_drive', win: 'n_window', m2: 'n_tail', chase: 'n_chase', forest: 'n_forest', scorp: 'n_shlomi', m3: 'n_friday', dinner: 'n_dinner',
    m4: 'n_bikes', trap: 'n_trap', pit: 'n_pit', out: 'n_castel', m5: 'n_haifa', terms: 'n_terms', m6: 'n_port', crane: 'n_crane', ambush: 'n_ambush', deck: 'n_deck', haul: 'n_haul', boats: 'n_boats',
    m7: 'n_carmel', yard: 'n_yard', house: 'n_house', balc: 'n_balcony', verdict: 'n_verdict', dor: 'n_dor' };
  const SCENE = { n_open: 0, n_drive: 1, n_window: 1, n_tail: 2, n_chase: 2, n_forest: 2, n_shlomi: 2, n_friday: 3, n_dinner: 3, n_bikes: 4, n_trap: 4, n_pit: 4, n_castel: 4, n_haifa: 5, n_noon: 5, n_terms: 5,
    n_port: 6, n_crane: 6, n_ambush: 6, n_deck: 6, n_haul: 6, n_barge: 6, n_gate: 7, n_boats: 6, n_carmel: 7, n_yard: 7, n_house: 7, n_balcony: 7, n_verdict: 7, n_dor: 8, n_home: 8 };
  const EXTRA = { victor: ['c8_n_victor', '#d8b45a'], castel: ['c8_n_castel', '#c8b8ff'], shlomi: ['c9_n_shlomi', '#ff6a5a'], lieut: ['c9_n_lieut', '#ff9a6a'], goon: ['c9_n_goon', '#ff8a8a'], thug: ['c8_n_thug', '#ff8a8a'], radio: ['c8_n_radio', '#9fd0ff'] };
  const LANDS = {};
  // a step of this chapter: always on the map of Israel, warmed up at a place before its own code runs. at: { at [x, z], preset, card } or a function that gives one
  const def9 = (name, at, fn) => { LANDS[name] = at; S.def8(name, 'il', at, function () { if (S.css9) S.css9(); return fn.apply(this, arguments); }); };
  function landAt(opts) {
    const C = this.CHS[9], s = this.load(9), inProg = !!(s && s.cp && C.CPS.indexOf(s.cp) > 0); let step = C.FIRST; opts = opts || {};
    if (opts.cp && (C.CP_STEP[opts.cp] || this.STEPS[opts.cp])) step = C.CP_STEP[opts.cp] || opts.cp; else if (opts.free || (this.isDone(9) && !inProg)) step = C.HOME; else if (inProg) step = C.CP_STEP[s.cp];
    let a = LANDS[step]; try { a = (typeof a === 'function' ? a.call(this) : a) || {}; } catch (e) { a = {}; } return { at: a.at || PL.home.at, preset: a.preset || 'noon' };
  }
  S.chapterAdd({ n: 9, KEY_CP, KEY_DONE, CP_STEP, SCENE, EXTRA, FIRST: 'n_open', HOME: 'n_home', FREE: { n_home: 1 }, PRE: 'c9_', choice: true, landAt });
  S.def9 = def9;
  // the Scorpion's people: scorp1.. are his men, scorpH1.. the heavy ones (Shlomi and his lieutenant are 'shlomi' and 'lieut', kinds of their own)
  { const rig8 = S.rig; S.rig = function (id) { const R = this.rigs || (this.rigs = {}); if (!R[id] && /^scorpH?\d*$/.test(id)) { try { R[id] = HModels.person('scorp', { seed: +(id.replace(/\D/g, '') || 0), heavy: id[5] === 'H' }); } catch (e) { console.error(e); } } return rig8.call(this, id); }; }
  { let sn = 0; S.sco9 = (ai, o) => Object.assign({ kind: ai === 'heavy' ? 'scorpHeavy' : 'scorp', ai, faction: 'scorp', seed: sn++ }, o || {}); }

  /* ============================================================================================ Nehorai's house
     The house of chapter 8 turned to face the boulevard on its north side (model x -> -x, z -> -z) and washed a cooler white.
     The plot was found empty in the map data (no building within 20 m, 6 m of verge to the road). */
  const NX = 9553, NZ = -10509.5, NY = 361.45, m2w = (x, z) => [NX - x, NZ - z];
  const NEHO = S.NEHO9 = { x: NX, y: NY, z: NZ, door: m2w(5.3, 5.2), drive: { x: NX - 6.8, z: NZ - 10.4, h: 0 }, gate: m2w(6.85, 17.4), at: [NX - 6.85, NZ - 26] };
  { const B = (x0, x1, z0, z1, y1, roof) => { const a = m2w(x0, z0), b = m2w(x1, z1), e = { x0: Math.min(a[0], b[0]), x1: Math.max(a[0], b[0]), z0: Math.min(a[1], b[1]), z1: Math.max(a[1], b[1]), y0: NY - 2.8, y1: NY + y1 }; if (roof) e.roof = true; HIL.extra.push(e); };
    B(-5.5, 4, -4.5, 3.5, 6.8, true); B(4, 7.2, -3, 2, 3.6, true); B(-5.8, 0.6, 3.5, 7.5, 1.1); B(3.8, 6.9, 2, 3.4, 0.5); B(-13.9, 4.6, 16.1, 16.6, 0.8); B(9.0, 13.6, 16.1, 16.6, 0.8);
    HIL.clear.push([NX - 15, NZ - 19, NX + 15.5, NZ + 10.5]);
    for (const [x, z, k, s] of [[-10.2, 11.2, 3, 1.0], [-11.2, 3.4, 1, 0.9], [-10.8, -2.6, 4, 0.9], [11.4, -1.8, 3, 0.95], [11.8, 8.4, 4, 0.85], [-3.5, -9.2, 1, 1.0], [8.6, -8.6, 0, 0.95]]) { const p = m2w(x, z); HIL.plant.push([p[0], p[1], k, s]); }
    for (let z = -8; z < 15; z += 1.7) { const a = m2w(-13.8, z), b = m2w(13.6, z); HIL.plant.push([a[0], a[1], 7, 0.6 + (Math.abs(z * 7) % 3) * 0.05], [b[0], b[1], 7, 0.62 + (Math.abs(z * 5) % 3) * 0.05]); } }
  S.SETS8.neho = { at: [NX, NZ], r: 1200, build(W, g) {
    const gy = (x, z) => HIL.terrainH(x, z), P = (names, x, y, z, o) => { const p = m2w(x, z); return S.prop8(names, p[0], y, p[1], Object.assign({ parent: g }, o, { ry: ((o && o.ry) || 0) + PI })); };
    P(['houseW', 'houseM', 'houseG', 'houseL', 'houseV'], 0, NY, 0, { tint: '#dfe7ee' });
    const wall = (a, b) => { for (let x = a; x < b - 0.1; x += 2.38) { const p = m2w(x + 1.19, 16.35); P('gwall', x + 1.19, gy(p[0], p[1]) + 0.02, 16.35); } };
    wall(-13.9, 3.0); { const p = m2w(3.4, 16.35); P('gwall', 3.4, gy(p[0], p[1]) + 0.02, 16.35); } wall(9.1, 13.5);
    for (const x of [4.75, 8.9]) { const p = m2w(x, 16.35); P('gpillar', x, gy(p[0], p[1]), 16.35); } { const p = m2w(5.05, 16.1); P('ggate', 5.05, gy(p[0], p[1]) + 0.06, 16.1, { ry: 1.72 }); } { const p = m2w(8.6, 16.1); P('ggate', 8.6, gy(p[0], p[1]) + 0.06, 16.1, { ry: 1.42 }); }
    // the lawn, the drive and its apron out to the boulevard, the path to the door
    const pv = S.tex8('pave', 512, 512, (c, w, h) => { let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; c.fillStyle = '#85807a'; c.fillRect(0, 0, w, h); const n = 8, a = w / n; for (let j = 0; j < n * 2; j++) for (let i = -1; i < n; i++) { const v = 148 + r() * 38; c.fillStyle = 'rgb(' + (v | 0) + ',' + (v * 0.96 | 0) + ',' + (v * 0.89 | 0) + ')'; c.fillRect(i * a + (j & 1 ? a / 2 : 0) + 2, j * a / 2 + 2, a - 4, a / 2 - 4); } });
    const lw = S.tex8('lawn', 512, 512, (c, w, h) => { let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; c.fillStyle = '#4f6a2f'; c.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const v = r(); c.strokeStyle = 'rgba(' + (60 + v * 70 | 0) + ',' + (95 + v * 62 | 0) + ',' + (34 + v * 28 | 0) + ',.55)'; const x = r() * w, y = r() * h; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 7, y - 4 - r() * 7); c.stroke(); } });
    const pad = (x, z, w, d, tx, o) => { const p = m2w(x, z); return S.padG8(g, p[0], p[1], 0, w, d, tx, o); };
    pad(-0.1, 3.4, 27.2, 25.6, lw, { up: 0.035, step: 1.2 }); pad(6.85, 10.9, 4.3, 11.4, pv, { up: 0.06, step: 1.2 }); pad(5.3, 4.3, 2.4, 2.4, pv, { up: 0.066 }); pad(6.85, 20.4, 4.3, 8.4, pv, { up: 0.05, step: 1.0 });
    for (const o of g.children) if (o.isMesh) o.userData.c7 = false;
    // a satellite dish and a bundle of cables: this is the house of the one who fixes everybody's computers
    const G = S.geo({ rough: 0.6 }), d = m2w(-4.6, -4.62); G.cyl(0.42, 0.05, 0xd8dade, d[0], NY + 5.2, d[1], 18).cyl(0.03, 0.9, 0x55595f, d[0], NY + 4.5, d[1], 6); const gm = G.done(g); if (gm && gm.isMesh) gm.userData.c7 = false;
  } };

  /* ============================================================================================ the way in and out of the open country */
  Object.assign(S, {
    card9(n, sec) { const $ = this.$; if (!$) return; const run = this.run; $.cardC.textContent = '0' + n; $.cardN.textContent = t('c9_n' + n); $.cardL.textContent = t('c9_p' + n); $.card.classList.add('on'); const c = this._cd8 = { run, u: this.clockT + this.k(sec || 4.5), off: () => { if (this._cd8 !== c) return; this._cd8 = null; if (this.$) this.$.card.classList.remove('on'); } }; this.at(this.k(sec || 4.5), c.off); this.onLeave(c.off); },
    // was Rico finished at the end of stage 7? (the wallet's record; a player who never ended stage 7 gets the line for a living Rico)
    rico9() { try { return this.base().rico === 'A'; } catch (e) { return false; } },
    // the siren of a scene's patrol cars: 0…1, it holds until it is set again (every user sets 0 when the police are gone and when the step ends)
    siren9(v) { this.H.sirenV = v > 0 ? v : 0; if (!(v > 0)) try { HAudio.siren(0); } catch (e) {} },
    n9State() { if (this.isDone(9)) return 'done'; const s = this.load(9); if (s && this.CHS[9].CPS.indexOf(s.cp) > 0) return 'part'; return this.isDone(8) || this.il8().n9 ? 'new' : 'off'; },
    // the opening is owed to a save that finished chapter 8 and has not seen it
    open9Due() { return this.n9State() === 'new' && !this.il8().n9; },
    // from a step of this chapter into chapter 8's open country. o: h_free's own entry { x, z, h, on, foot, goal, kind }
    toFree9(o) { if (o) this.free8 = o; this.who8 = null; return this.chapterGo(8, { free: true }); },
    // the question at Nehorai's door
    n9Ask(R) {
      if (this.p7 || R.busy || R.pan) return; const st = this.n9State(), s = st === 'part' ? this.load(9) : null, nm = s ? t('c9_cp_' + s.cp) : ''; R.hold(true);
      const go = cp => { R.busy = true; this.btns(null); this.keep8(R); this.who8 = null; this.sfx('ui'); this.cut(() => this.chapterGo(9, { cp }), 0.5); };
      if (st === 'done') return this.ask8({ title: t('c9_q_doneT'), text: t('c9_q_doneS'), yes: t('c9_q_again'), no: t('c9_q_free'), onNo: () => R.hold(false), onYes: () => { ls.del(KEY_CP); go('m1'); } });
      return this.ask8({ title: t('c9_q_t'), text: s ? t('c9_q_part', { s: nm }) : t('c9_q_s'), yes: s ? t('c9_q_cont', { s: nm }) : t('c9_q_go'), no: t('c9_q_free'), onNo: () => R.hold(false), onYes: () => go(s ? s.cp : 'm1') });
    },
    // the yellow N over the house: a badge on the picture, on the round map and on the full map
    n9At() { if (!this.active || this.land !== 'il' || !this.CH || this.CH.n !== 8 || this.step !== 'h_free' || !this.R8) return null; const st = this.n9State(); return st === 'new' || st === 'part' ? NEHO : null; },
    n9Mark(p, hot) { const $ = this.$; if (!$) return; let el = this._nm9; if (!p) { if (el) el.style.display = 'none'; return; } this.css8(); if (!el || !el.isConnected) { el = this._nm9 = document.createElement('div'); el.className = 'c8-s'; el.textContent = 'N'; $.root.appendChild(el); } el.style.display = 'block'; el.style.left = clamp(p[0], 40, 1240) + 'px'; el.style.top = clamp(p[1], 80, 700) + 'px'; el.classList.toggle('hot', !!hot); },
    n9Tick(dt) { const N = this.n9At(), R = this.R8; if (!N || R.pan || R.busy || this.failing || this.p7) { if (this._nm9) this.n9Mark(null); return; }
      if (this._n9Hello > 0) { this._n9Hello -= dt; if (this._n9Hello <= 0) { this.toast('c9_t_n', '#ffd23a'); this.obj('c9_o_n', [{ t: 'c9_o_na', cur: true }, { t: 'c9_o_nb', cur: true }]); } }
      const d = hyp(N.door[0] - R.x, N.door[1] - R.z); if (d > 900) { this.n9Mark(null); return; } const q = this.toScreen(N.door[0], NY + (d < 30 ? 3.4 : 7.4), N.door[1]); this.n9Mark(q && q[0] > -20 && q[0] < 1300 && q[1] > 0 && q[1] < 720 ? q : null, !!(R.near && R.near.id === 'n9')); },
    mapBadge8(W) { const N = W && W.il ? this.n9At() : null; return N ? { x: N.door[0], z: N.door[1], ch: 'N', n: t('c9_n_mark') } : null; }
  });
  // one more place in the open country's list
  { const places0 = S.places8; S.places8 = function (who, hot, TT) {
    const P = places0.call(this, who, hot, TT), st = this.n9State(); if (st === 'off') return P; const q = this.snap8(NEHO.at[0], NEHO.at[1], { r: 80 });
    P.list.push({ id: 'n9', n: 'c9_p_neho', x: NEHO.door[0], z: NEHO.door[1], px: q.x, pz: q.z, r: 3, rf: 2.8, foot: true, hop: true, see: 420, btnT: () => t(st === 'done' ? 'c9_b_again' : 'c9_b_drive'), act: hot(R => this.n9Ask(R)) });
    return P; }; }
  // the badge follows the camera every frame; it leaves with the open country
  { const tick0 = S.tick; S.tick = function (dt) { tick0.call(this, dt); try { this.n9Tick(dt); } catch (e) { console.error(e); } }; }
  if (window.HRide) { const prev = HRide.mapExtra; HRide.mapExtra = (g, v) => { if (prev) { try { prev(g, v); } catch (e) {} } const N = S.n9At(); if (!N) return; const dx = N.door[0] - v.x, dz = N.door[1] - v.z, R = v.sz / 2, k = v.k; let bx = (dx * v.ct - dz * v.st) * k, by = (dx * v.st + dz * v.ct) * k; const l = hyp(bx, by), m = R - 13; if (l > m) { bx *= m / l; by *= m / l; } bx += R; by += R; g.fillStyle = '#ffd23a'; g.strokeStyle = '#15120a'; g.lineWidth = 2; g.beginPath(); g.arc(bx, by, 9, 0, 2 * PI); g.fill(); g.stroke(); g.fillStyle = '#15120a'; g.font = '900 13px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('N', bx, by + 0.5); }; }
  // the open country's own step: the opening comes first for whoever is owed it; a line about the N for whoever has just seen it
  { const free0 = S.STEPS.h_free; S.STEPS.h_free = function () {
    if (this.CH && this.CH.n === 8 && !this.free8 && this.from8 !== 'air' && S.STEPS.n_open && this.open9Due()) { this.from8 = null; const run = this.run; this.black(); this.at(0, () => { if (run === this.run) this.chapterGo(9, { cp: 'open' }); }); return; }
    this._n9Hello = this.free8 && this.free8.kind === 'n9' ? 1.8 : 0; return free0.call(this);
  }; }

  /* ============================================================================================ a finished chapter, or a card pressed again: the open country */
  LANDS.n_home = function () { const il = this.il8(); return { at: isFinite(il.sx) && isFinite(il.sz) ? [il.sx, il.sz] : PL.home.at, preset: this.hour8() }; };
  S.def('n_home', function () { const run = this.run; this.black(); this.at(0, () => { if (run === this.run) this.toFree9(null); }); });
  // by Nehorai's house, the car on the apron of his drive
  const atNeho = () => ({ kind: 'n9', x: NEHO.gate[0], z: NEHO.gate[1] - 3.2, h: 0, on: 'foot', foot: { x: NEHO.gate[0] + 2.2, z: NEHO.gate[1] - 2.4, yaw: 0 }, goal: 'n9' }); S.atNeho9 = atNeho;

  /* ============================================================================================ the opening: Victor's secret (06:12, the Couch Spot)
     Twenty-two minutes after chapter 8's last picture: the same fire, the same cars. Four lines, then everybody goes to the cars and
     the country is open. Shown once (kotc_il.n9); the title card pressed again goes straight to Nehorai's street. */
  const SP = PL.sapa.spot;
  def9('n_open', function () { return this.il8().n9 ? { at: [NX, NZ], preset: this.hour8() } : { at: SP, preset: 'dawn' }; }, function () {
    const run = this.run; this.skipFn = null; this.cine(false); this.rollOff8(); this.dropRigs(); this.clearProps();
    if (this.il8().n9) { this.black(); this.at(0, () => { if (run === this.run) this.toFree9(atNeho()); }); return; }
    const W = this.useMap('dawn', 0); if (!W) return; this.scene = W.scene; HIL.headOn = true;
    const A = S.SAPA8, qs = A.q, HV = A.h, N = this.night8(), gy = (x, z) => HIL.ground(x, z), C = this.circle8(A, W), y0 = C.y0, at3 = C.at; this.focus.x = SP[0]; this.focus.z = SP[1]; this.focus.y = y0; this.ilAt = SP.slice();
    for (const id of ['hadar', 'yoav', 'nehorai', 'dolev']) C.chair(id); C.fire(0.7);
    // the cars where the night left them: the one they were chased in, the friends' other one, the pickup, Dolev's lorry
    const CAR = {}, stand = (k, r, a, b, h, dmg) => { const p = qs(a, b); this.stand8(r, p[0], p[1], h); try { r.setLights(false); if (dmg) r.setDamage(dmg); } catch (e) {} CAR[k] = { x: p[0], z: p[1], h }; return r; };
    stand('run', this.car8(N.run).rig, 6.4, 7.6, HV + 2.45, 0.55); stand('other', this.car8(N.other).rig, -6.8, 5.6, HV + 0.75); if (N.run !== 'ford') stand('ford', this.car8('ford').rig, -8.6, -1.6, HV + 1.2);
    try { const lr = HLAKit.vehicle('il_hauler', { color: '#e8eaec', seed: 2, lights: false }); lr._own = true; const p = qs(-16.2, 12.7); this.stand8(lr, p[0], p[1], ang(-Math.cos(HV), Math.sin(HV)) + PI); if (this.ramp8) this.ramp8(lr); } catch (e) { console.error(e); }
    { const f = qs(A.FIRE[0] + 0.28, A.FIRE[1] - 0.1); this.prop8('finjan', f[0], gy(f[0], f[1]) + 0.13, f[1], { ry: 0.6 }); const j = qs(1.6, 1.7); this.prop8('pkal', j[0], gy(j[0], j[1]), j[1], { ry: HV + 2.4 }); }
    // who is where: Gefen on the couch with the drive in his hand, three in their chairs, Erez at the coffee, Dolev on his feet, Ido against the pickup
    C.sit('gefen', 'sitLow', 0.45); for (const id of ['hadar', 'yoav', 'nehorai']) C.sit(id, 'sitLow', id === 'yoav' ? 0.05 : 0.35); this.bandage();
    this.hold8('gefen', this.prop8('drive', 0, 0, 0, { parent: null, s: 1.15 }), { left: true, up: 0.01, out: 0.05 });
    const fq = qs(A.FIRE[0], A.FIRE[1]), put = (id, a, b, pose, k, look) => { const p = qs(a, b), l = look || fq; return this.place(id, p[0], gy(p[0], p[1]), p[1], ang(l[0] - p[0], l[1] - p[1]), pose, k); };
    put('erez', 0.95, 3.35, 'kneel'); put('dolev', 2.35, 4.5, 'talk', 1, SP);
    { const fd = CAR.ford || CAR.other, bx = fd.x - Math.sin(fd.h) * 3.05, bz = fd.z - Math.cos(fd.h) * 3.05; this.place('ido', bx, gy(bx, bz), bz, ang(SP[0] - bx, SP[1] - bz), 'crossed', 0.2); }
    const V = (a, b, h, la, lb, lh, f) => { const p = qs(a, b), l = qs(la, lb); this.cam([p[0], Math.max(y0 + h, gy(p[0], p[1]) + 0.35), p[1]], [l[0], y0 + lh, l[1]], f); }, VT = (a, b, h, la, lb, lh, f, d) => { const p = qs(a, b), l = qs(la, lb); this.camTo([p[0], Math.max(y0 + h, gy(p[0], p[1]) + 0.35), p[1]], [l[0], y0 + lh, l[1]], f, d); };
    const up = [], rise = (id, k, sec) => { const r = this.rigs && this.rigs[id], c = CAR[k]; if (!r || !c) return; r.base = undefined; r.seatY = undefined; r.surfY = undefined; r.surfZ = undefined; r.reach = undefined; up.push(r); const s = id.charCodeAt(0) % 2 ? 1.5 : -1.5; this.walkTo(id, c.x + Math.cos(c.h) * s, c.z - Math.sin(c.h) * s, sec, 'walk'); };
    this.sceneTick = dt => { this.rigsTick(dt); this.movesTick(dt); this.heldTick8(); C.tick(dt); for (const r of up) r.group.position.y = gy(r.group.position.x, r.group.position.z); };
    this.onLeave(() => { for (const id of SEVEN) { const r = this.rigs && this.rigs[id]; if (r) { r.base = undefined; r.seatY = undefined; r.surfY = undefined; r.surfZ = undefined; r.reach = undefined; } } });
    // the picture somebody takes of them this very morning, from between the trees: it turns up in the drive's TARGETS folder (crewstory9a.js)
    this.at(0.35, () => { if (run !== this.run) return; try { const p = qs(-2, 36), cv = (this.snap9 || this.photo8).call(this, 640, 360, [p[0], Math.max(y0 + 6.5, gy(p[0], p[1]) + 2.2), p[1]], [fq[0], y0 + 0.9, fq[1]], 17); S._spot9 = cv; try { localStorage.setItem('kotc_c9_spot', cv.toDataURL('image/jpeg', 0.72)); } catch (e) {} } catch (e) { console.error(e); } });
    let done = false; const end = () => { if (done || run !== this.run) return; done = true; this.skipFn = null; this.cutLines(); this.il8Set({ n9: 1, tm: 0 }); const f = qs(-0.9, 4.6); this.cut(() => this.toFree9({ kind: 'n9', x: A.park[0], z: A.park[1], h: HV + 2.45, on: 'foot', foot: { x: f[0], z: f[1], yaw: HV }, goal: 'n9' }), 0.6); };
    this.cine(true); this.music('il_home', 0.8); this.amb8(0.3, { birds: 0.6, wind: 0.3 }); this.time('morning', 70); this.fadeIn(0.9); this.card9(0, 4.2); this.skipFn = end; this.winFn = end;
    V(-3.6, -4.8, 2.3, 0.5, 3.2, 0.85, 46); VT(-2.7, -3.9, 2.05, 0.5, 3.2, 0.9, 44, 7.5);
    this.lines([1.3, ['dolev', 'c9_0_d0', { bark: true }], 0.5,
      () => { V(-0.45, 3.45, 1.08, -2.75, 2.75, 0.92, 40); this.pose('nehorai', 'sitLow', 0.6); }, ['nehorai', 'c9_0_n1'],
      () => { V(0.8, 2.3, 1.1, -0.02, 0, 0.98, 32); VT(0.65, 2.05, 1.1, 0, 0, 1.0, 30, 6); }, ['gefen', 'c9_0_g1'],
      () => { V(-0.55, 2.0, 1.08, -2.2, 1.0, 0.98, 30); }, ['hadar', 'c9_0_h1'],
      () => { V(-1.15, 2.6, 1.2, 0.5, 0.9, 1.0, 38); this.pose('dolev', 'talk', 1); }, ['gefen', 'c9_0_g2'], 0.5,
      // to the cars
      () => { V(6.8, -4.2, 2.7, -0.4, 3.2, 0.7, 48); VT(7.6, -5.4, 3.3, -0.4, 3.6, 0.6, 46, 4.5); this.sfx('robeRustle', { vol: 0.4 }); rise('hadar', 'other', 4.2); rise('yoav', 'other', 4.6); rise('nehorai', 'run', 4.4); rise('dolev', 'run', 3.6); rise('erez', 'run', 4.0); this.pose('ido', 'idle'); }, 3.3], end);
    this.test = { end, C, CAR }; this.info = () => ({ open: 1, seen: !!this.il8().n9, done });
  });
})();
