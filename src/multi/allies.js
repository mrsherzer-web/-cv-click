/* Chapter 4 "THE BATTLE OF KATZIR": the allies (MULTI_SPEC section G) — TITAN, the armoured Ido, and the other Idos
   (king, striker, captain, blaze, astro, the CEO cameo and the Big One, a mech piloted by one more Ido).

   MAllies.init(ctx) -> allies (= ctx.allies; call after MHero.spawn). MAllies.stop() disposes (Heist.stop calls it).
   Conventions (same as MKatzir / MHero): metres, seconds, y up, heading h: forward = (sin h, cos h).
   An ally object `a` = { id, kind, rig, ent, x, y (FEET height), z, h, mode, state, hp/maxHp/alive (getters over ent),
     setMode(m), goTo(x, z, { fly, speed, y, alt, onArrive }), stop(), face(x, z) | face(null), setPose(name | null, k), say(key) }.
   ent = the kernel entity { team 'good', kind = id, keep true, x, y, z (hit-sphere centre), r, hp, maxHp, ally: a }.
   Titan adds: power, landAt, setVisor, give, dropCell, shieldHero, revive, down, up, channel (the API block at the end of the file).
   Allies never die: at 0 hp they are down for ~8 s and get back up. Battle barks only (rate limited); story lines are the director's. */
(function () {
  'use strict';
  const TAU = Math.PI * 2, PI = Math.PI;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, k) => a + (b - a) * k;
  const damp = (k, dt) => 1 - Math.exp(-k * dt);
  const wrap = (a) => { a = (a + PI) % TAU; if (a < 0) a += TAU; return a - PI; };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  const smooth = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  const fin = (v, d) => (Number.isFinite(v) ? v : d);
  const hyp2 = (x, z) => Math.sqrt(x * x + z * z);

  /* ---------------- strings (he first) ---------------- */
  const STR = {
    he: {
      ma_titan_walker1: 'הולך ליד הבתים — אני עליו!', ma_titan_walker2: 'הולך בכפר! מכסה אותך.',
      ma_titan_bomber1: 'מפציץ בדרך לבתים — תוריד אותו!', ma_titan_bomber2: 'מפציץ מעל הבתים! עכשיו!',
      ma_titan_back1: 'מאחוריך!', ma_titan_back2: 'מאחוריך — טיפלתי.',
      ma_titan_elite1: 'זה עם המגנים — חכה שהעין תיפתח!', ma_titan_pods1: 'התותחים! כולם על התותחים!',
      ma_titan_cellhp1: 'תפוס — תא תיקון!', ma_titan_cellhp2: 'אתה נראה רע. קח תיקון.', ma_titan_cellen1: 'תפוס — אנרגיה!',
      ma_titan_cover1: 'מאחוריי! אני סופג.', ma_titan_cover2: 'תישאר מאחוריי!',
      ma_titan_down1: 'המערכות... רגע... מאתחל.', ma_titan_up1: 'חזרתי. איפה היינו?', ma_titan_up2: 'אתחול הושלם. ממשיכים.',
      ma_titan_revive1: 'קום! עוד לא סיימנו.', ma_titan_revive2: 'אני לא נותן לעצמי ליפול. קום.',
      ma_titan_kill1: 'אחד פחות.', ma_titan_kill2: 'בדיוק כמו באימונים.', ma_titan_kill3: 'נקי.',
      ma_titan_catch1: 'תפוס!', ma_titan_catch2: 'זה בשבילך — תפוס!',
      ma_king_hi1: 'המלך הגיע! מי הזמין חייזרים?', ma_king_hi2: 'קציר? ממלכה קטנה, אבל שלנו.',
      ma_king_atk1: 'לממלכה!', ma_king_atk2: 'תתכופפו!', ma_king_kill1: 'עוד הולך לאוסף.', ma_king_kill2: 'כך נופלים אויבי הכתר.',
      ma_king_down1: 'המלך... רק נח רגע.', ma_king_up1: 'הממלכה קמה!', ma_king_bye1: 'שמרו לי על הכתר מבריק.',
      ma_striker_hi1: 'שמעתי שיש פה משחק.', ma_striker_hi2: 'מי שם את השער כל כך גבוה?',
      ma_striker_atk1: 'מסירה!', ma_striker_atk2: 'כדור מסובב!', ma_striker_kill1: 'גוווווול!', ma_striker_kill2: 'ישר לחיבורים!',
      ma_striker_down1: 'פאול! איפה השופט?!', ma_striker_up1: 'אני בסדר, אני בסדר!', ma_striker_bye1: 'נתראה במשחק הבא!',
      ma_captain_hi1: 'קפטן עידו, למשימה!', ma_captain_hi2: 'מישהו קרא לקפטן?',
      ma_captain_atk1: 'מפנה את השמיים!', ma_captain_atk2: 'טבעת בדרך!', ma_captain_ram1: 'דרך!', ma_captain_kill1: 'נחיתה לא מתוכננת.',
      ma_captain_down1: 'נפגעתי... קם עוד שנייה.', ma_captain_up1: 'חזרה לאוויר!', ma_captain_bye1: 'השמיים נקיים. תשמרו עליהם.',
      ma_blaze_hi1: 'מישהו הזמין חימום?', ma_blaze_hi2: 'הבאתי את המנגל.',
      ma_blaze_atk1: 'חם פה, אה?', ma_blaze_atk2: 'על האש!', ma_blaze_kill1: 'עשוי היטב.', ma_blaze_kill2: 'צלוי ומוגש.',
      ma_blaze_down1: 'מישהו כיבה אותי!', ma_blaze_up1: 'נדלקתי מחדש!', ma_blaze_bye1: 'אל תשכחו לכבות את הגז.',
      ma_astro_hi1: 'נחיתה רכה... יחסית.', ma_astro_hi2: 'הכבידה פה כבדה, אה?',
      ma_astro_atk1: 'אפס כבידה, אפס בעיות.', ma_astro_lift1: 'תרחף לך קצת.', ma_astro_lift2: 'למעלה אתה!',
      ma_astro_fix1: 'מתקן את הגג, רגע.', ma_astro_kill1: 'הכבידה תמיד מנצחת.',
      ma_astro_down1: 'אני רואה כוכבים... אמיתיים.', ma_astro_up1: 'חזרתי למסלול.', ma_astro_bye1: 'נתראה בין הכוכבים.',
      ma_ceo_hi1: 'כן, אני על הקו עם הביטוח.', ma_ceo_hi2: 'יש לי עשר דקות בין ישיבות.',
      ma_ceo_fix1: 'הביטוח מכסה את זה!', ma_ceo_fix2: 'תרשמו את זה כהוצאה.', ma_ceo_fix3: 'קבלן בדרך. כבר שילמתי.',
      ma_ceo_down1: 'תעבירו את השיחות...', ma_ceo_up1: 'איפה הייתי? אה כן — כסף.', ma_ceo_bye1: 'תשלחו לי חשבונית.',
      ma_big_hi1: 'הגדול פה. תפנו מקום.', ma_big_hi2: 'מישהו ביקש גיבוי? גיבוי גדול?',
      ma_big_atk1: 'בום.', ma_big_atk2: 'סליחה, דרכתי עליך.', ma_big_kill1: 'מעוך.', ma_big_kill2: 'תפסתי! אני שומר את זה.',
      ma_big_down1: 'נפלתי. לוקח זמן לקום כשאתה כזה גדול.', ma_big_up1: 'עומד!', ma_big_bye1: 'גודל זה לא הכול. אבל זה עוזר.',
    },
    en: {
      ma_titan_walker1: "Walker at the houses — I'm on it!", ma_titan_walker2: "Walker in the village! I've got you covered.",
      ma_titan_bomber1: 'Bomber on a run — take it down!', ma_titan_bomber2: 'Bomber over the houses! Now!',
      ma_titan_back1: 'Behind you!', ma_titan_back2: 'Your six — handled.',
      ma_titan_elite1: 'The one with the plates — wait for the eye to open!', ma_titan_pods1: 'The cannons! Everyone on the cannons!',
      ma_titan_cellhp1: 'Catch — repair cell!', ma_titan_cellhp2: 'You look rough. Take a repair.', ma_titan_cellen1: 'Catch — energy!',
      ma_titan_cover1: "Get behind me! I'll soak it.", ma_titan_cover2: 'Stay behind me!',
      ma_titan_down1: 'Systems... hold on... rebooting.', ma_titan_up1: "I'm back. Where were we?", ma_titan_up2: 'Reboot complete. Moving on.',
      ma_titan_revive1: "Up! We're not done yet.", ma_titan_revive2: "I don't let myself fall. Up you get.",
      ma_titan_kill1: 'One less.', ma_titan_kill2: 'Just like in training.', ma_titan_kill3: 'Clean.',
      ma_titan_catch1: 'Catch!', ma_titan_catch2: 'This one is for you — catch!',
      ma_king_hi1: 'The king has arrived! Who ordered aliens?', ma_king_hi2: 'Katzir? A small kingdom, but ours.',
      ma_king_atk1: 'For the kingdom!', ma_king_atk2: 'Duck!', ma_king_kill1: 'Another tripod for the collection.', ma_king_kill2: 'Thus fall the enemies of the crown.',
      ma_king_down1: 'The king is... just resting.', ma_king_up1: 'The kingdom rises!', ma_king_bye1: 'Keep my crown shiny.',
      ma_striker_hi1: "Heard there's a game on.", ma_striker_hi2: 'Who put the goal so high up?',
      ma_striker_atk1: 'Pass!', ma_striker_atk2: 'Bending it!', ma_striker_kill1: 'GOOOOAL!', ma_striker_kill2: 'Top corner!',
      ma_striker_down1: "Foul! Where's the ref?!", ma_striker_up1: "I'm fine, I'm fine!", ma_striker_bye1: 'See you next match!',
      ma_captain_hi1: 'Captain Ido, reporting!', ma_captain_hi2: 'Somebody called the captain?',
      ma_captain_atk1: 'Clearing the skies!', ma_captain_atk2: 'Ring incoming!', ma_captain_ram1: 'Coming through!', ma_captain_kill1: 'Unscheduled landing.',
      ma_captain_down1: "I'm hit... up in a second.", ma_captain_up1: 'Back in the air!', ma_captain_bye1: 'The skies are clear. Keep them that way.',
      ma_blaze_hi1: 'Somebody order heating?', ma_blaze_hi2: 'I brought the barbecue.',
      ma_blaze_atk1: 'Hot in here, huh?', ma_blaze_atk2: 'Barbecue time!', ma_blaze_kill1: 'Well done.', ma_blaze_kill2: 'Grilled and served.',
      ma_blaze_down1: 'Somebody put me out!', ma_blaze_up1: 'Reignited!', ma_blaze_bye1: "Don't forget to turn off the gas.",
      ma_astro_hi1: 'Soft landing... relatively.', ma_astro_hi2: 'Gravity is heavy here, huh?',
      ma_astro_atk1: 'Zero gravity, zero problems.', ma_astro_lift1: 'Float a while.', ma_astro_lift2: 'Up you go!',
      ma_astro_fix1: 'Patching a roof, one sec.', ma_astro_kill1: 'Gravity always wins.',
      ma_astro_down1: "I'm seeing stars... real ones.", ma_astro_up1: 'Back in orbit.', ma_astro_bye1: 'See you among the stars.',
      ma_ceo_hi1: "Yes, I'm on the line with the insurance.", ma_ceo_hi2: 'I have ten minutes between meetings.',
      ma_ceo_fix1: 'The insurance covers it!', ma_ceo_fix2: 'Put it down as an expense.', ma_ceo_fix3: "Contractor's on the way. Already paid.",
      ma_ceo_down1: 'Hold my calls...', ma_ceo_up1: 'Where was I? Oh right — money.', ma_ceo_bye1: 'Send me the invoice.',
      ma_big_hi1: "The Big One's here. Make room.", ma_big_hi2: 'Somebody asked for backup? Big backup?',
      ma_big_atk1: 'Boom.', ma_big_atk2: 'Sorry, stepped on you.', ma_big_kill1: 'Squashed.', ma_big_kill2: "Caught it! I'm keeping this one.",
      ma_big_down1: "Down. Takes a while to get up when you're this big.", ma_big_up1: 'Standing!', ma_big_bye1: "Size isn't everything. But it helps.",
    },
  };
  if (typeof I18N !== 'undefined') {
    Object.assign(I18N.he, STR.he); Object.assign(I18N.en, STR.en);
    // the HUD names the Big One 'big'; callers that use the ally id 'giant' (hud.say / hud.allies) get the same name
    if (!I18N.he.mh_n_giant) I18N.he.mh_n_giant = 'הגדול'; if (!I18N.en.mh_n_giant) I18N.en.mh_n_giant = 'The Big One';
  }
  const tr = (k) => (typeof t === 'function' ? t(k) : (STR.he[k] || k));
  // the keys of one line family: ma_<who>_<type>1..n
  const FAM = {};
  function family(who, type) {
    const key = who + '_' + type; if (FAM[key]) return FAM[key];
    const out = []; for (let i = 1; i < 6; i++) { const k = 'ma_' + who + '_' + type + i; if (STR.he[k]) out.push(k); }
    return (FAM[key] = out);
  }

  /* ---------------- kinds ---------------- */
  // hp: max hp; armor: damage taken multiplier; speed / run (m/s on foot); fly: can fly (flySpeed m/s, alt cruise m);
  // range: preferred attack distance; who: the HUD speaker id; color: accent (sRGB hex)
  const KIND = {
    titan: { scale: 1.15, hp: 520, armor: 0.45, speed: 3.2, run: 7.5, fly: true, flySpeed: 19, alt: 7, range: 34, r: 0.95, cy: 1.1, who: 'titan', color: 0xb48cff, jet: 0xc2a3ff },
    king: { hp: 300, armor: 0.55, speed: 3, run: 6.6, fly: false, range: 11, r: 0.85, cy: 1.0, who: 'king', color: 0xffd23f },
    striker: { hp: 230, armor: 0.6, speed: 3.4, run: 8, fly: false, range: 26, r: 0.8, cy: 1.0, who: 'striker', color: 0x5cf2a8 },
    captain: { hp: 250, armor: 0.55, speed: 3.2, run: 7, fly: true, flySpeed: 23, alt: 9, range: 26, r: 0.85, cy: 1.0, who: 'captain', color: 0xff5a6e },
    blaze: { hp: 250, armor: 0.55, speed: 3.2, run: 7, fly: true, flySpeed: 14, alt: 3.2, range: 13, r: 0.85, cy: 1.0, who: 'blaze', color: 0xff9a3c, jet: 0xff9a3c },
    astro: { hp: 240, armor: 0.55, speed: 2.8, run: 6, fly: true, flySpeed: 13, alt: 6, range: 30, r: 0.85, cy: 1.0, who: 'astro', color: 0xe8f4ff, jet: 0x9fd0ff },
    ceo: { hp: 160, armor: 0.6, speed: 2.6, run: 5.4, fly: false, range: 0, r: 0.8, cy: 1.0, who: 'ceo', color: 0xc9b89a, civ: true },
    giant: { hp: 1100, armor: 0.45, speed: 2.6, run: 4.4, fly: false, range: 16, r: 2.3, cy: 2.5, who: 'big', color: 0x9fe8ff },
  };
  const IDS = ['titan', 'king', 'striker', 'captain', 'blaze', 'astro', 'ceo', 'giant'];
  const GADGET_COL = { pulse: 0x4da3ff, boots: 0x9fd0ff, shield: 0x2f9dff, missiles: 0xffb060, beam: 0xb48cff };
  const TUNE = {
    dmg: 1,              // all ally damage
    titanDmg: 1,         // Titan's damage (on top of dmg)
    fire: 1,             // fire-rate multiplier (> 1 = faster)
    leash: 34,           // fight: how far from the hero the allies roam (m)
    barkGap: 6,          // s between two battle barks (all allies)
    barkSelf: 16,        // s between two barks of the same ally
    downTime: 8,         // s an ally stays down at 0 hp
    regen: 5,            // hp/s after regenDelay without damage
    regenDelay: 4,
    cellHp: 30, cellEnergy: 0.6, cellLife: 30,
    autoCells: true, autoCover: true, autoCalls: true,
  };

  /* ---------------- sound ---------------- */
  // chapter-4 names first, stock fallbacks when the audio module does not know them yet
  function sndName(name, fb) { const A = window.HAudio; if (!A || !A.sfx) return null; const L = A.sfxNames; return !L || L.indexOf(name) >= 0 ? name : fb; }

  /* ================================================================ the allies context ================================================================ */
  function makeAllies(ctx) {
    const H = ctx.H, T = ctx.T || H.T;
    let disposed = false, time = 0, barkT = -99, myBarkEnd = -99, hudT = 0, subEl = null, killOff = null, swarmHooked = null;
    const list = [];                       // living allies (Titan included), in arrival order
    const pods = [], cells = [], waves = [], holds = [], orphans = [];
    const V1 = new T.Vector3(), V2 = new T.Vector3(), V3 = new T.Vector3();
    const P = { x: 0, y: 0, z: 0 };        // scratch point (copy what you keep)
    const DUMMY = { alive: false, k: 0, x: 0, y: 0, z: 0, set() {}, end() {}, hide() {}, open() {}, close() {}, move() {}, collect() {}, hit() {}, burst() {}, group: null };
    // every MFX call goes through here: no fx (or an fx error) never breaks the allies
    function F(name, a, b, c, d, e, f, g) {
      const fx = ctx.fx; if (!fx || typeof fx[name] !== 'function') return DUMMY;
      try { return fx[name](a, b, c, d, e, f, g) || DUMMY; } catch (err) { console.error(err); return DUMMY; }
    }
    const W = () => ctx.world;
    function gy(x, z) { const w = ctx.world; const y = w && w.height ? w.height(x, z) : 0; return Number.isFinite(y) ? y : 0; }
    // the highest thing to fly over at (x, z): terrain or a standing house's ridge
    function clearance(x, z) {
      let y = gy(x, z); const w = ctx.world;
      if (w && w.houseAt) { const hs = w.houseAt(x, z, 2.2); if (hs && hs.state !== 'ruined' && Number.isFinite(hs.top)) y = Math.max(y, hs.top + 0.6); }
      return y;
    }
    const inside = (x, z, m) => { const w = ctx.world; return !w || !w.inside || w.inside(x, z, m || 0); };
    const blocked = (ax, ay, az, bx, by, bz) => { const w = ctx.world; return !!(w && w.rayBlock && w.rayBlock(ax, ay, az, bx, by, bz)); };
    const hero = () => { const h = ctx.hero; return h && h.alive !== undefined ? h : null; };
    const heroUp = () => { const h = hero(); return !!h && h.alive && h.state !== 'down'; };

    function snd(name, fb, x, y, z, vol, pitch) {
      const nm = sndName(name, fb); if (!nm) return;
      let v = vol === undefined ? 0.8 : vol, pan = 0; const cam = H.camera;
      if (cam && x !== undefined) {
        const e = cam.matrixWorld.elements, dx = x - e[12], dy = y - e[13], dz = z - e[14], d = Math.hypot(dx, dy, dz);
        v *= clamp(1.15 - d / 110, 0.12, 1); if (d > 0.5) pan = clamp((dx * e[0] + dy * e[1] + dz * e[2]) / d, -1, 1) * 0.7;
      }
      try { HAudio.sfx(nm, { vol: v, pan, pitch: pitch || 1 }); } catch (err) { /* audio is optional */ }
    }

    /* ---------------- barks ---------------- */
    function subBusy() {
      const hud = ctx.hud; if (!hud || !hud.root) return false;
      if (!subEl || !subEl.isConnected) subEl = hud.root.querySelector ? hud.root.querySelector('.mh-sub') : null;
      return !!subEl && subEl.classList.contains('show') && time > myBarkEnd + 0.15;   // somebody else's line is up: never talk over the story
    }
    function bark(a, type, force) {
      if (!allies.barks || !ctx.hud || !ctx.hud.say || disposed || ctx.hud.visible === false) return false;   // no barks in the director's cutscenes
      const keys = family(a.who, type); if (!keys.length) return false;
      if (!force && (time - barkT < TUNE.barkGap || time - a.barkT < TUNE.barkSelf)) return false;
      if (subBusy()) return false;
      let dur = 0; try { dur = ctx.hud.say(a.who, tr(pick(keys))) || 2.5; } catch (err) { return false; }
      barkT = a.barkT = time; myBarkEnd = time + dur; return true;
    }

    /* ---------------- rigs ---------------- */
    function makeRig(kind) {
      let rig = null;
      if (kind === 'giant') { try { rig = makeGiant(); } catch (err) { console.error(err); rig = null; } }
      else if (window.HModels && HModels.person) { try { rig = HModels.person(kind); } catch (err) { console.error(err); rig = null; } }
      if (!rig) { try { rig = H.makePerson('civ', { seed: 7 }); rig.shared = true; } catch (err) { rig = null; } }
      if (!rig) { const g = new T.Group(); rig = { group: g, setPose() {}, shared: true }; }
      if (rig.group.parent) rig.group.parent.remove(rig.group);
      ctx.scene.add(rig.group); rig.group.rotation.order = 'YXZ';
      return rig;
    }
    function freeRig(rig) {
      if (!rig) return; if (rig.group && rig.group.parent) rig.group.parent.remove(rig.group);
      if (!rig.shared && rig.dispose) { try { rig.dispose(); } catch (err) { /* shared */ } }
    }
    // a world point of an Object3D (the rig was posed this frame: refresh its matrices first)
    function wpos(obj, out) { if (!obj) return null; obj.updateWorldMatrix(true, false); const e = obj.matrixWorld.elements; out.x = e[12]; out.y = e[13]; out.z = e[14]; return out; }

    /* ---------------- ally objects ---------------- */
    function newAlly(id, o) {
      const K = KIND[id]; o = o || {};
      const x = fin(o.x, 0), z = fin(o.z, 0), rig = makeRig(id);
      const a = {
        id, kind: id, K, rig, who: K.who, color: K.color,
        x, y: Number.isFinite(o.y) ? o.y : gy(x, z), z, h: fin(o.h, 0), vx: 0, vy: 0, vz: 0, fly: false, onGround: true, airT: 0,
        mode: 'idle', state: 'act', st: 0, task: null, queue: [], cmd: null, faceTo: null, guardAt: null, poseO: null,
        wx: x, wz: z, wy: NaN, wfly: false, wspeed: 0, warrive: 0.6, wface: null,
        target: null, tgtT: 0, prio: '', atkT: rnd(0.6, 1.6), act: null, orbA: 0, orbW: (Math.random() < 0.5 ? -1 : 1) * rnd(0.12, 0.3),
        hurtK: 0, lastHurt: -99, downT: 0, scriptDown: false, barkT: -99, power: 1, glowK: 1,
        animT: Math.random() * 10, runPh: 0, scale: 1, hidden: false, jets: [], jetK: 0,
        stuck: { t: 0, x, z, hops: 0 }, data: {},
        shielding: false,
      };
      a.ent = ctx.add({ team: 'good', kind: id, x, y: a.y + K.cy, z, r: K.r, hp: K.hp, maxHp: K.hp, keep: true, ally: a,
        onHit: (dmg, info) => onHitAlly(a, dmg, info), onKill: (info) => knockDown(a, info) });
      Object.defineProperty(a, 'hp', { get: () => a.ent.hp, set: (v) => { a.ent.hp = fin(v, a.ent.hp); }, enumerable: true });
      Object.defineProperty(a, 'maxHp', { get: () => a.ent.maxHp, enumerable: true });
      Object.defineProperty(a, 'alive', { get: () => a.ent.alive, enumerable: true });
      a.setMode = (m, o2) => setMode(a, m, o2);
      a.goTo = (gx, gz, o2) => goTo(a, gx, gz, o2);
      a.stop = () => { a.cmd = null; a.wx = a.x; a.wz = a.z; a.wy = NaN; return a; };
      a.face = (fx, fz) => { a.faceTo = fx === null || fx === undefined ? null : (typeof fx === 'object' ? fx : { x: fx, z: fz }); return a; };
      a.setPose = (name, k) => { a.poseO = name ? { name, k: k === undefined ? 1 : k, t: 0 } : null; return a; };
      a.say = (type, force) => bark(a, type, force);
      a.teleport = (tx, tz, th, ty) => teleport(a, tx, tz, th, ty);
      a.guard = (gx, gz) => { a.guardAt = gx === null || gx === undefined ? null : { x: gx, z: gz }; return setMode(a, 'guard'); };
      a.rangeFor = RANGE[id] || null;
      if (K.jet) makeJets(a);
      a.rig.group.position.set(a.x, a.y, a.z); a.rig.group.rotation.y = a.h;
      list.push(a);
      return a;
    }
    function makeJets(a) {
      const j = a.rig.jets; if (!j) return;
      const names = a.id === 'titan' ? ['footL', 'footR', 'backL', 'backR'] : a.id === 'astro' ? ['backL', 'backR'] : ['footL', 'footR'];
      for (const n of names) if (j[n]) { const h = F('jet', j[n], { size: a.id === 'titan' ? (n[0] === 'b' ? 0.8 : 1.05) : 0.8, color: a.K.jet }); if (h !== DUMMY) a.jets.push(h); }
    }
    function teleport(a, x, z, h, y) {
      a.x = fin(x, a.x); a.z = fin(z, a.z); a.y = Number.isFinite(y) ? y : gy(a.x, a.z); if (Number.isFinite(h)) a.h = h;
      a.vx = a.vy = a.vz = 0; a.fly = a.y > gy(a.x, a.z) + 0.5 && !!a.K.fly; a.onGround = !a.fly;
      a.wx = a.x; a.wz = a.z; a.wy = NaN; a.stuck.x = a.x; a.stuck.z = a.z; a.stuck.t = 0; a.stuck.hops = 0;
      syncEnt(a); place(a); return a;
    }
    function removeAlly(a) {
      if (!a || a.state === 'gone') return;
      a.state = 'gone'; endTask(a); if (a.act && a.act.beam) a.act.beam.end();
      for (const j of a.jets) j.end(); a.jets.length = 0;
      if (a.data.trail) { a.data.trail.end(); a.data.trail = null; }
      if (a.shield) { a.shield.end(); a.shield = null; }
      ctx.remove(a.ent); freeRig(a.rig);
      const i = list.indexOf(a); if (i >= 0) list.splice(i, 1);
      if (allies.titan === a) allies.titan = null;
      for (let k = holds.length - 1; k >= 0; k--) if (holds[k].by === a) releaseHold(holds[k], false);
    }
    function syncEnt(a) {
      const e = a.ent, K = a.K;
      if (a.shielding && a.shield && a.shield.group) { const p = a.shield.group.position; e.x = p.x; e.y = p.y; e.z = p.z; e.r = a.shield.radius || 2.3; return; }
      e.x = a.x; e.y = a.y + K.cy * a.scale; e.z = a.z; e.r = K.r * a.scale;
    }

    /* ---------------- damage, down, up ---------------- */
    function onHitAlly(a, dmg, info) {
      if (a.state !== 'act' && a.state !== 'land') return 0;          // arriving, leaving, getting up: untouchable
      if (a.shielding && a.shield) { const ix = info && Number.isFinite(info.x) ? info.x : a.ent.x, iy = info && Number.isFinite(info.y) ? info.y : a.ent.y, iz = info && Number.isFinite(info.z) ? info.z : a.ent.z; a.shield.hit(ix, iy, iz); snd('shieldHit', 'impact', ix, iy, iz, 0.5, 0.8); a.data.soaked = (a.data.soaked || 0) + dmg; return 0; }
      if (a.task && a.task.armor) dmg *= a.task.armor;
      dmg *= a.K.armor; a.hurtK = Math.min(1.1, a.hurtK + dmg / 18); a.lastHurt = time;
      return dmg;
    }
    function knockDown(a, info) {   // the kernel killed the entity (hp 0): down for a while, never dead
      a.ent.alive = false; a.ent.hp = 0;
      endTask(a); a.act = null; a.cmd = null; a.shielding = false; if (a.shield) a.shield.set(false);
      a.state = 'downed'; a.st = 0; a.downT = a.scriptDown ? Infinity : TUNE.downTime; a.fly = false; a.onGround = false;
      F('spark', a.x, a.y + a.K.cy, a.z, 16, a.color); F('explode', a.x, a.y + a.K.cy, a.z, { power: 0.5, color: a.color, smoke: true, scorch: false, debris: false, quiet: true });
      snd('allyDown', 'crash', a.x, a.y, a.z, 0.6, a.id === 'giant' ? 0.7 : 1.1);
      bark(a, 'down', true); ctx.emit('ally', a.id, 'down', a);
    }
    function getUp(a) {
      if (a.state !== 'downed') return;
      a.state = 'rise'; a.st = 0; a.scriptDown = false; a.downT = 0;
    }
    function risen(a) {
      a.state = 'act'; a.st = 0; a.ent.alive = true; a.ent.hp = Math.max(a.ent.hp, a.ent.maxHp * 0.6); a.hurtK = 0; a.lastHurt = time;
      if (a.id === 'titan') { a.power = 1; } bark(a, 'up'); ctx.emit('ally', a.id, 'up', a);
    }

    /* ---------------- modes + commands ---------------- */
    const MODES = { idle: 1, follow: 1, fight: 1, guard: 1, script: 1, down: 1 };
    function setMode(a, m, o) {
      if (!MODES[m]) return a;
      if (m === 'down') { if (a.down) a.down(o && o.onDone); return a; }
      if (a.state === 'downed' && a.scriptDown) getUp(a);
      a.mode = m; a.target = null; a.tgtT = 0;
      if (m !== 'fight' && m !== 'guard' && a.act && !a.act.keep) { if (a.act.beam) a.act.beam.end(); a.act = null; }
      return a;
    }
    function goTo(a, x, z, o) {
      o = o || {};
      if (!Number.isFinite(x) || !Number.isFinite(z)) return a;
      const fly = o.fly === undefined ? (a.fly && !!a.K.fly) : !!o.fly && !!a.K.fly;
      a.cmd = { x, z, y: Number.isFinite(o.y) ? o.y : NaN, alt: o.alt, fly, speed: o.speed || (fly ? a.K.flySpeed : a.K.run), arrive: o.arrive || (fly ? 1.2 : 0.7), onArrive: o.onArrive || null, t: 0, h: o.h };
      a.stuck.hops = 0; a.stuck.t = 0; a.stuck.x = a.x; a.stuck.z = a.z;
      return a;
    }
    function arrivedCmd(a) {
      const c = a.cmd; a.cmd = null; if (Number.isFinite(c.h)) a.faceTo = { x: a.x + Math.sin(c.h) * 10, z: a.z + Math.cos(c.h) * 10 };
      a.wx = a.x; a.wz = a.z; a.wy = c.fly ? a.y : NaN; a.wfly = c.fly;
      if (c.onArrive) { try { c.onArrive(a); } catch (err) { console.error(err); } }
    }
    function endTask(a) { const tk = a.task; if (!tk) return; a.task = null; if (tk.end) { try { tk.end(a, tk); } catch (err) { console.error(err); } } }
    function runTask(a, tk) {   // one task at a time; queued ones start when it ends
      if (a.task) { if (tk.queue !== false) a.queue.push(tk); return; }
      a.task = tk; tk.t = 0; tk.ph = tk.ph || 0; if (tk.begin) tk.begin(a, tk);
    }

    /* ---------------- movement ---------------- */
    // a free spot on the ground near (x, z) for a body of radius r (copies the shared world.solid result)
    function freeSpot(x, z, r, out) {
      out = out || P; out.x = x; out.z = z; const w = ctx.world;
      if (w && w.solid) { for (let i = 0; i < 3; i++) { const s = w.solid(out.x, out.z, r || 0.6); out.x = s.x; out.z = s.z; if (!s.hit) break; } }
      out.y = gy(out.x, out.z); return out;
    }
    function takeOff(a) {
      a.fly = true; a.onGround = false; a.vy = Math.max(a.vy, a.id === 'titan' ? 7 : 5.5);
      F('dust', a.x, gy(a.x, a.z) + 0.1, a.z, { size: a.id === 'titan' ? 1.1 : 0.8, n: 6 });
      if (a.jets.length) snd('jet', 'whoosh', a.x, a.y, a.z, 0.45, 0.9);
    }
    function touchDown(a, hard) {
      const g = gy(a.x, a.z); a.fly = false; a.onGround = true; a.y = g; a.vy = 0;
      F('dust', a.x, g + 0.1, a.z, { size: hard ? 1.6 : 0.8, n: hard ? 10 : 5 });
      if (hard) snd('land', 'land', a.x, g, a.z, 0.5, a.id === 'giant' ? 0.6 : 1);
    }
    function stepGround(a, dt) {
      const K = a.K, w = ctx.world, giant = a.id === 'giant';
      let dx = a.wx - a.x, dz = a.wz - a.z; const d = hyp2(dx, dz);
      let sp = 0; if (d > a.warrive && a.wspeed > 0) { sp = Math.min(a.wspeed, (d - a.warrive * 0.5) * 2.2 + 0.4); dx /= d; dz /= d; } else { dx = dz = 0; }
      if (a.act && a.act.stop) sp = 0;
      const k = damp(a.onGround ? (giant ? 4 : 9) : 1.6, dt);
      a.vx += (dx * sp - a.vx) * k; a.vz += (dz * sp - a.vz) * k;
      let nx = a.x + a.vx * dt, nz = a.z + a.vz * dt;
      if (w && w.solid) { const s = w.solid(nx, nz, giant ? 1.5 : K.r * 0.5, a.y + 0.45); nx = s.x; nz = s.z; }
      a.x = nx; a.z = nz;
      const g = gy(a.x, a.z);
      if (a.onGround) {
        if (a.y - g > 0.7) { a.onGround = false; a.airT = 0; }
        else a.y = Math.abs(g - a.y) < 0.6 ? a.y + (g - a.y) * damp(22, dt) : g;
      }
      if (!a.onGround) {
        a.airT += dt; a.vy -= 26 * dt; a.y += a.vy * dt;
        if (a.y <= g && a.vy <= 0) { const hard = a.vy < -9; a.y = g; a.vy = 0; a.onGround = true; a.airT = 0; if (hard) touchDown(a, true); }
      }
    }
    function stepFly(a, dt, landing) {
      const K = a.K, tx = a.wx, tz = a.wz;
      let dx = tx - a.x, dz = tz - a.z; const dh = hyp2(dx, dz);
      let ty;
      if (landing) ty = gy(tx, tz) + (dh > 3 ? Math.min(K.alt || 4, 0.6 + dh * 0.22) : 0);
      else { ty = Number.isFinite(a.wy) ? a.wy : gy(tx, tz) + (a.walt || K.alt || 5); ty = Math.max(ty, clearance(tx, tz) + 1.2); }
      let dy = ty - a.y; const d = Math.hypot(dh, dy);
      const spMax = a.wspeed || K.flySpeed || 12, sp = d > a.warrive ? Math.min(spMax, d * 1.5 + 0.6) : 0;
      let ux = 0, uy = 0, uz = 0; if (d > 1e-4) { ux = dx / d; uy = dy / d; uz = dz / d; }
      if (a.act && a.act.stop) { ux = uy = uz = 0; }
      const acc = (a.id === 'captain' ? 36 : a.id === 'titan' ? 28 : 20) * dt;
      let ax = ux * sp - a.vx, ay = uy * sp - a.vy, az = uz * sp - a.vz; const am = Math.hypot(ax, ay, az);
      if (am > acc) { const s = acc / am; ax *= s; ay *= s; az *= s; }
      a.vx += ax; a.vy += ay; a.vz += az;
      if (sp < 1) a.vy += Math.sin(time * 2.1 + a.animT * 0.1) * 0.6 * dt;   // a little hover bob
      // look ahead: climb over the terrain and the houses in the way
      if (!landing) {
        const lx = a.x + a.vx * 0.8, lz = a.z + a.vz * 0.8, floor = Math.max(clearance(a.x, a.z), clearance(lx, lz)) + 0.9;
        if (a.y < floor) a.vy = Math.max(a.vy, (floor - a.y) * 5);
      }
      a.x += a.vx * dt; a.y += a.vy * dt; a.z += a.vz * dt;
      const g = gy(a.x, a.z); if (a.y < g) { a.y = g; if (a.vy < 0) a.vy = 0; }
      if (a.y > 170) { a.y = 170; if (a.vy > 0) a.vy = 0; }
      if (landing && dh < Math.max(1.6, a.warrive * 1.5) && a.y - g < 0.45) touchDown(a, a.vy < -6);
    }
    function blink(a, x, z) {   // the last resort for a stuck ally: a short hop through a rift
      F('impact', a.x, a.y + 1, a.z, { color: a.color, size: 1.6 }); F('spark', a.x, a.y + 1, a.z, 12, a.color);
      const s = freeSpot(x, z, a.id === 'giant' ? 1.6 : 0.7); teleport(a, s.x, s.z, a.h);
      F('impact', a.x, a.y + 1, a.z, { color: a.color, size: 1.6 }); F('ring', a.x, a.y + 0.1, a.z, { radius: 2.2, color: a.color, dur: 0.4 });
      snd('portalOpen', 'whoosh', a.x, a.y, a.z, 0.35, 1.4);
    }
    function move(a, dt) {
      const wantFly = !!a.wfly && !!a.K.fly;
      if (wantFly && !a.fly && a.state === 'act') takeOff(a);
      if (a.fly) stepFly(a, dt, !wantFly); else stepGround(a, dt);
      // stuck watch (on foot): hop, then take off or blink
      const s = a.stuck; s.t += dt;
      if (s.t > 1.1) {
        const moved = hyp2(a.x - s.x, a.z - s.z), wantD = hyp2(a.wx - a.x, a.wz - a.z);
        if (!a.fly && a.wspeed > 0.5 && wantD > a.warrive + 1.5 && moved < 0.25 * Math.min(a.wspeed, 4) * s.t && !(a.act && a.act.stop)) {
          s.hops++;
          if (s.hops <= 2 && a.onGround) { a.vy = a.id === 'giant' ? 7.5 : 8.6; a.onGround = false; a.airT = 0; const k = 3 / (wantD || 1); a.vx += (a.wx - a.x) * k; a.vz += (a.wz - a.z) * k; }
          else if (a.K.fly && s.hops <= 3) { takeOff(a); a.vy = 8; }
          else if (s.hops > 3) { const k = Math.min(1, 6 / (wantD || 1)); blink(a, a.x + (a.wx - a.x) * k, a.z + (a.wz - a.z) * k); s.hops = 0; }
        } else if (moved > 1.2) s.hops = 0;
        s.t = 0; s.x = a.x; s.z = a.z;
      }
      // never off the map, never NaN
      if (!Number.isFinite(a.x + a.y + a.z + a.vx + a.vy + a.vz)) { const g = a.data.good || { x: 0, y: 20, z: 40 }; a.x = g.x; a.y = g.y; a.z = g.z; a.vx = a.vy = a.vz = 0; }
      else { const g = a.data.good || (a.data.good = { x: 0, y: 0, z: 0 }); g.x = a.x; g.y = a.y; g.z = a.z; }
      if (!inside(a.x, a.z, 1)) { const w = ctx.world, S = (w && w.size) || 150; a.x = clamp(a.x, -S + 2, S - 2); a.z = clamp(a.z, -S + 2, S - 2); a.vx *= -0.3; a.vz *= -0.3; }
    }
    function turn(a, dt) {
      let fh = null; const hs = hyp2(a.vx, a.vz);
      if (a.wface !== null && a.wface !== undefined) fh = a.wface;
      else if (hs > 1.4) fh = Math.atan2(a.vx, a.vz);
      else if (a.faceTo) fh = Math.atan2(a.faceTo.x - a.x, a.faceTo.z - a.z);
      if (fh !== null && Number.isFinite(fh)) a.h = wrap(a.h + wrap(fh - a.h) * damp(a.id === 'giant' ? 3 : 9, dt));
    }

    /* ---------------- pose + placement ---------------- */
    function animate(a, dt) {
      const rig = a.rig;
      if (rig && rig.setPose) {
        let name = 'idle', t = a.animT, k = 1, still = true;
        const hs = hyp2(a.vx, a.vz);
        if (a.poseNow) { name = a.poseNow; t = a.poseT || 0; k = a.poseK === undefined ? 1 : a.poseK; }
        else if (a.poseO) { name = a.poseO.name; a.poseO.t += dt; t = a.poseO.t; k = a.poseO.k; }
        else if (a.fly) { still = false; if (hs > 7) { name = 'fly'; k = clamp((hs - 5) / 12, 0.2, 1); } else { name = 'hover'; k = 1; } }
        else if (!a.onGround && a.airT > 0.06) { still = false; name = 'jump'; t = a.airT; k = 1; }
        else if (hs > 0.35) {
          still = false; const run = hs > a.K.speed * 1.2, ref = a.id === 'giant' ? 2.2 : 1;
          a.runPh += dt * Math.min(1.9, hs / ((run ? 6.4 : 3.2) * ref) * 1.5); name = run ? 'run' : 'walk'; t = a.runPh; k = run ? 1 : clamp(hs / 3, 0.4, 1);
        }
        rig.setPose(name, t, k);
        const act = a.act;
        if (act && act.pose && !a.poseNow && !a.poseO) {
          const p = act.k !== undefined ? act.k : clamp(act.t / act.dur, 0, 1);
          if (rig.aimPitch !== undefined) rig.aimPitch = act.pitch || 0;
          if (still || !rig.blendPose) rig.setPose(act.pose, act.t, p); else rig.blendPose(act.pose, act.t, p, 1, 'upper');
        }
        if (a.hurtK > 0.05 && rig.blendPose && !a.poseNow) rig.blendPose('hurt', 0, a.hurtK, 0.55, 'upper');
        if (rig.update) rig.update(a.animT);
        if (rig.aimCannon && a.data.cannon) rig.aimCannon(a.data.cannon.yaw, a.data.cannon.pitch);
      }
      a.poseNow = null;
      // jets follow the flight
      if (a.jets.length) {
        const want = a.fly ? clamp(0.55 + a.vy * 0.1 + hyp2(a.vx, a.vz) * 0.035, 0.25, 1.7) + a.jetK : a.jetK;
        a.data.jp = (a.data.jp || 0) + (want - (a.data.jp || 0)) * damp(10, dt);
        for (const j of a.jets) j.set(a.data.jp);
      }
      place(a, dt);
    }
    function place(a, dt) {
      const g = a.rig.group; if (!g) return;
      g.position.set(a.x, a.y, a.z); g.rotation.y = a.h;
      // bank into turns while flying
      const lat = dt ? clamp(-(a.vx * Math.cos(a.h) - a.vz * Math.sin(a.h)) * 0.02, -0.35, 0.35) : 0;
      a.data.bank = (a.data.bank || 0) + ((a.fly ? lat : 0) - (a.data.bank || 0)) * damp(5, dt || 0.016);
      g.rotation.z = a.data.bank;
      const s = a.scale * (a.K.scale || 1); g.scale.set(s, s, s);
      if (a.hidden !== a.data.hid) { a.data.hid = a.hidden; g.visible = !a.hidden; }   // only on a change: a director may hide the rig itself
      if (a.rig.shadow) { const d = Math.max(0, a.y - gy(a.x, a.z)); a.rig.shadow.position.y = 0.02 - d / Math.max(0.2, s); a.rig.shadow.visible = d < 12; }
    }

    /* ---------------- targets ---------------- */
    const PREF = {
      titan: { walker: -8, bomber: -10, elite: -6, pod: -10, core: -14 },
      king: { walker: -26, scout: 6, bomber: 8, pod: -6 },
      striker: { scout: -18, bomber: -10, walker: 4 },
      captain: { scout: -14, bomber: -20, elite: -6, pod: -8 },
      blaze: { walker: -24, pod: -20, scout: 4 },
      astro: { scout: -16, walker: -6 },
      giant: { walker: -30, scout: -4 },
    };
    const validTarget = (e) => !!e && e.alive && e.team === 'bad' && !e.invuln;
    function targetable(e) {
      if (!e.alive || e.team !== 'bad' || e.boss || e.noAim || e.invuln || e.kind === 'eye') return false;
      if (e.kind === 'core') { const b = ctx.swarm && ctx.swarm.boss; if (!b || !b.open) return false; }
      return Number.isFinite(e.x + e.y + e.z);
    }
    function heroView() { const h = hero(); if (!h) return 0; return Number.isFinite(h.yaw) ? h.yaw : h.h || 0; }
    // the best enemy for ally `a` around the anchor (ax, az); sets a.prio ('walker' | 'bomber' | 'back' | 'elite' | 'pods' | '')
    function chooseTarget(a, ax, az, maxR) {
      const ents = ctx.ents, h = hero(), hAim = h && h.aim ? h.aim.target : null, pref = PREF[a.kind] || {}, titan = a.kind === 'titan';
      let best = null, bs = Infinity, bp = '';
      for (let i = 0; i < ents.length; i++) {
        const e = ents[i]; if (!targetable(e)) continue;
        const dx = e.x - ax, dz = e.z - az, dh = hyp2(dx, dz), bossPart = e.kind === 'pod' || e.kind === 'core';
        const townThreat = e.kind === 'walker' && e.tgt && e.tgt.team === 'town' || e.kind === 'bomber' && e.state === 'run';
        if (dh > (bossPart ? 330 : titan && townThreat ? 150 : maxR)) continue;   // Titan flies out to save the houses
        let s = bossPart ? 34 + dh * 0.12 : dh + hyp2(e.x - a.x, e.z - a.z) * 0.25, pr = '';
        s += pref[e.kind] || 0;
        if (h && e.tgt === h) s -= 6;
        if (e.kind === 'walker' && e.tgt && e.tgt.team === 'town' && hyp2(e.x - e.tgt.x, e.z - e.tgt.z) < 18) { s -= titan ? 20 : 8; pr = 'walker'; }
        if (e.kind === 'bomber' && e.state === 'run') { s -= titan ? 16 : 6; pr = 'bomber'; }
        if (titan && h && e.tgt === h && dh < 28) { const ang = Math.abs(wrap(Math.atan2(e.x - h.x, e.z - h.z) - heroView())); if (ang > 1.9) { s -= 24; pr = 'back'; } }
        if (e.kind === 'elite') pr = pr || 'elite';
        if (bossPart) pr = 'pods';
        if (e === hAim) s += titan ? 22 : 12;                               // the hero is on it: let him have it
        let n = 0; for (let k = 0; k < list.length; k++) if (list[k] !== a && list[k].target === e) n++;
        s += n * (bossPart ? 3 : 9);                                         // spread the team over the enemies
        if (e === a.target) s -= 7;                                          // hysteresis
        if (e.hp < e.maxHp * 0.3 && h && e === hAim) s += 30;                 // never snipe the hero's almost-kill
        if (s < bs) { bs = s; best = e; bp = pr; }
      }
      a.prio = best ? bp : ''; return best;
    }
    const dmgK = (a) => TUNE.dmg * (a.kind === 'titan' ? TUNE.titanDmg : 1);
    // where a shot leaves: an anchor of the rig (hand / foot / cannon) or the chest
    function muzzle(a, name, out) {
      out = out || V1; const r = a.rig;
      const o = name === 'cannon' ? r.cannonMuzzle : (r.jets && r.jets[name]) || (r.anchors && r.anchors[name]);
      if (o && a.state !== 'gone') { o.updateWorldMatrix(true, false); const e = o.matrixWorld.elements; out.x = e[12]; out.y = e[13]; out.z = e[14]; if (Number.isFinite(out.x + out.y + out.z)) return out; }
      out.x = a.x + Math.sin(a.h) * 0.5; out.y = a.y + a.K.cy + 0.35; out.z = a.z + Math.cos(a.h) * 0.5; return out;
    }
    // the led aim point on e for a shot of `speed` from (x, y, z)
    function lead(e, x, y, z, speed, out) {
      out = out || V2; const d = Math.hypot(e.x - x, e.y - y, e.z - z), tt = Math.min(1.2, d / (speed || 60));
      out.x = e.x + fin(e.vx, 0) * tt; out.y = e.y + fin(e.vy, 0) * tt * 0.5; out.z = e.z + fin(e.vz, 0) * tt; return out;
    }
    function clearShot(a, e, m) { return !blocked(m.x, m.y, m.z, e.x, e.y, e.z); }

    /* ---------------- brains ---------------- */
    function slotAround(a, anc, dt) {   // no target: walk / hover next to the anchor (the hero), each ally in its own slot
      const i = Math.max(0, list.indexOf(a)), n = Math.max(1, list.length), giant = a.kind === 'giant';
      const side = i % 2 ? 1 : -1, ring = 1 + ((i / 2) | 0), hh = anc.h !== undefined ? anc.h : 0;
      const ang = hh + PI + side * (0.75 + ring * 0.33), R = giant ? 9 : 3.4 + ring * 1.4 + (n > 5 ? 1 : 0);
      a.wx = anc.x + Math.sin(ang) * R; a.wz = anc.z + Math.cos(ang) * R;
      const d = hyp2(a.wx - a.x, a.wz - a.z); a.wspeed = d > 7 ? a.K.run : a.K.speed; a.warrive = 1.1;
      const h = hero(), heroAir = h && h === anc && Number.isFinite(h.feet) && h.feet > gy(h.x, h.z) + 3;
      a.wfly = !!a.K.fly && (heroAir || d > 14);
      a.wy = heroAir ? h.feet + 1 : NaN; a.walt = a.kind === 'astro' ? 2.5 : a.kind === 'blaze' ? 1.6 : undefined;
      if (d < 2) a.faceTo = { x: anc.x + Math.sin(hh) * 30, z: anc.z + Math.cos(hh) * 30 };
    }
    function engage(a, e, ax, az, leash, R, dt) {
      a.orbA += a.orbW * dt;
      let sx = e.x + Math.cos(a.orbA) * R, sz = e.z + Math.sin(a.orbA) * R;
      const bossPart = e.kind === 'pod' || e.kind === 'core';
      if (!(bossPart && a.K.fly)) { const lx = sx - ax, lz = sz - az, ld = hyp2(lx, lz); if (ld > leash) { sx = ax + lx / ld * leash; sz = az + lz / ld * leash; } }
      a.wx = sx; a.wz = sz; const d = hyp2(sx - a.x, sz - a.z); a.wspeed = d > 6 ? (a.fly ? a.K.flySpeed * (d > 40 ? 1.8 : 1) : a.K.run) : a.K.speed * 1.2; a.warrive = 1.4;
      const ge = gy(e.x, e.z), air = e.y - ge > 3.5;
      if (a.K.fly) { a.wfly = air || a.kind === 'captain' || a.kind === 'titan' && a.data.air; a.wy = air ? clamp(e.y - (bossPart ? (a.kind === 'blaze' ? 4 : 10) : 1.5), gy(sx, sz) + 2, e.y + 3) : NaN; a.walt = a.kind === 'blaze' ? 2.2 : undefined; }
      else a.wfly = false;
      if (hyp2(e.x - a.x, e.z - a.z) < R * 2.4 + 12) a.wface = Math.atan2(e.x - a.x, e.z - a.z);
    }
    function brainFight(a, dt) {
      const h = hero(), guard = a.mode === 'guard';
      const anc = guard && a.guardAt ? a.guardAt : (h && h.alive ? h : a);
      a.tgtT -= dt;
      if (a.tgtT <= 0 || !validTarget(a.target)) {
        const old = a.target; a.target = chooseTarget(a, anc.x, anc.z, guard ? 26 : 72); a.tgtT = rnd(0.45, 0.85);
        if (a.target && a.target !== old) { a.orbA = Math.atan2(a.z - a.target.z, a.x - a.target.x); if (a.onTarget) a.onTarget(a, a.target, a.prio); }
      }
      const e = a.target;
      if (!e) { slotAround(a, anc, dt); return; }
      const R = a.rangeFor ? a.rangeFor(a, e) : a.K.range || 10;
      engage(a, e, anc.x, anc.z, guard ? 9 : a.kind === 'titan' && (a.prio === 'walker' || a.prio === 'bomber') ? 160 : TUNE.leash, R, dt);
    }
    function brainFollow(a, dt) {
      const h = hero(); if (!h) { a.wx = a.x; a.wz = a.z; a.wspeed = 0; return; }
      slotAround(a, h, dt);
    }
    function attack(a, dt) {
      const act = a.act;
      if (act) {
        act.t += dt;
        if (!act.fired && act.t >= act.rel) { act.fired = true; if (act.fire) { try { act.fire(a, act); } catch (err) { console.error(err); } } }
        if (act.tick) { try { act.tick(a, act, dt); } catch (err) { console.error(err); act.t = act.dur; } }
        if (act.t >= act.dur) { if (act.beam) act.beam.end(); a.act = null; a.atkT = act.cd || 1; }
        return;
      }
      a.atkT -= dt * TUNE.fire;
      if (a.hold) return;   // the director keeps him quiet (a lesson: the hero's targets)
      const e = a.target; if (a.atkT > 0 || !validTarget(e) || !ATK[a.kind]) return;
      ATK[a.kind](a, e);
    }
    function startAct(a, o) { o.t = 0; o.fired = false; a.act = o; return o; }

    /* ---------------- signature attacks ---------------- */
    const ATK = {}, FIRE = {};
    // KING — sword shockwaves along the ground (walkers take 1.7x), golden crescents at flyers
    ATK.king = (a, e) => {
      const d = hyp2(e.x - a.x, e.z - a.z), air = e.y - gy(e.x, e.z) > 4;
      if (!air && d < 17) startAct(a, { pose: 'slash', dur: 0.8, rel: 0.44, stop: true, cd: 2.1, e, fire: FIRE.kingWave });
      else if (d < (e.kind === 'pod' || e.kind === 'core' ? 320 : 42)) startAct(a, { pose: 'slash', dur: 0.7, rel: 0.4, stop: true, cd: 1.7, e, fire: FIRE.kingCrescent });
      if (a.act && Math.random() < 0.25) bark(a, 'atk');
    };
    FIRE.kingWave = (a, act) => {
      const e = act.e, dx = e.x - a.x, dz = e.z - a.z, d = hyp2(dx, dz) || 1;
      waves.push({ x: a.x + dx / d * 1.2, z: a.z + dz / d * 1.2, dx: dx / d, dz: dz / d, d: 0, max: 18, speed: 26, w: 2.4, dmg: 30 * dmgK(a), by: a, hit: [], stepT: 0, color: 0xffd23f });
      F('ring', a.x + dx / d * 1.2, gy(a.x, a.z) + 0.1, a.z + dz / d * 1.2, { radius: 2.4, color: 0xffd23f, dur: 0.35 });
      snd('swordSwing', 'whoosh', a.x, a.y, a.z, 0.6, 0.8); F('shake', 0.08);
    };
    FIRE.kingCrescent = (a, act) => {
      const e = act.e, m = muzzle(a, 'handR'), L = lead(e, m.x, m.y, m.z, 48);
      F('shoot', { x: m.x, y: m.y + 0.3, z: m.z, tx: L.x, ty: L.y, tz: L.z, speed: 48, team: 'good', dmg: 13 * dmgK(a), kind: 'shard', color: 0xffd23f, size: 0.42, homing: e, turn: 1.6, life: e.kind === 'pod' || e.kind === 'core' ? 8 : 2.5, owner: a.ent });
      snd('swordSwing', 'whoosh', a.x, a.y, a.z, 0.5, 1.15);
    };
    // STRIKER — explosive footballs that bend into the saucers
    ATK.striker = (a, e) => {
      if (hyp2(e.x - a.x, e.z - a.z) > (e.kind === 'pod' ? 300 : 58)) return;
      startAct(a, { pose: 'kick', dur: 0.8, rel: 0.45, stop: true, cd: 1.5, e, fire: FIRE.ball });
      if (Math.random() < 0.2) bark(a, 'atk');
    };
    FIRE.ball = (a, act) => {
      const e = act.e, side = Math.random() < 0.5 ? -1 : 1, x = a.x + Math.sin(a.h) * 0.45, z = a.z + Math.cos(a.h) * 0.45, y = a.y + 0.55;
      let dx = e.x - x, dy = e.y - y, dz = e.z - z; const d = Math.hypot(dx, dy, dz) || 1; dx /= d; dy /= d; dz /= d;
      const rx = dz, rz = -dx;   // horizontal right of the shot: the ball leaves wide and bends back in
      const far = d > 70, ground = e.y - gy(e.x, e.z) < 5, bend = ground ? 0.2 : 0.55;   // a walker: a low drive with a little lift
      F('shoot', { x, y, z, dx: dx + rx * side * bend, dy: dy + (ground ? 0.3 : 0.22), dz: dz + rz * side * bend, speed: far ? 46 : 32, kind: 'ball', homing: e, turn: far ? 1.6 : ground ? 5 : 2.6, arm: ground ? 0.1 : 0.12, team: 'good', dmg: 22 * dmgK(a), splash: 3.2, life: far ? 9 : 5, owner: a.ent, color: 0xffffff });
      if (a.rig.ball) { a.rig.ball.visible = false; a.data.ballT = 0.7; }
      snd('kick', 'pop', a.x, a.y, a.z, 0.7, 0.8); F('dust', x, gy(x, z) + 0.05, z, { size: 0.5, n: 3, ring: false });
    };
    // CAPTAIN — flies, throws energy rings, now and then rams straight through a saucer
    ATK.captain = (a, e) => {
      const d = Math.hypot(e.x - a.x, e.y - a.y, e.z - a.z);
      if (d > (e.kind === 'pod' ? 120 : 48)) return;
      a.data.n = (a.data.n || 0) + 1;
      if (a.data.n % 4 === 0 && d < 32 && e.kind !== 'pod' && e.kind !== 'core' && e.kind !== 'elite') { startAct(a, { pose: null, dur: 2.2, rel: 99, cd: 1.6, e, tick: FIRE.ramTick, keep: false }); bark(a, 'ram'); return; }
      startAct(a, { pose: 'throw', dur: 0.62, rel: 0.36, cd: 1.15, e, fire: FIRE.ring });
      if (Math.random() < 0.2) bark(a, 'atk');
    };
    FIRE.ring = (a, act) => {
      const e = act.e, m = muzzle(a, 'handR'), L = lead(e, m.x, m.y, m.z, 44);
      F('shoot', { x: m.x, y: m.y, z: m.z, tx: L.x, ty: L.y, tz: L.z, speed: 44, team: 'good', dmg: 14 * dmgK(a), kind: 'orb', color: 0xff5a6e, size: 0.5, homing: e, turn: 3.2, life: 4, owner: a.ent,
        onHit: (ent, x, y, z) => F('ring', x, y, z, { radius: 2.2, color: 0xff5a6e, dur: 0.35 }) });
      snd('ringThrow', 'whoosh', m.x, m.y, m.z, 0.45, 1.3);
    };
    FIRE.ramTick = (a, act, dt) => {
      const e = act.e;
      if (!act.hit && validTarget(e)) {
        const dx = e.x - a.x, dy = e.y - a.y, dz = e.z - a.z, d = Math.hypot(dx, dy, dz) || 1;
        a.wx = e.x + dx / d * 8; a.wz = e.z + dz / d * 8; a.wy = e.y + dy / d * 3; a.wfly = true; a.wspeed = 34; a.warrive = 0.5; a.wface = Math.atan2(dx, dz);
        a.poseNow = 'fly'; a.poseK = 1; a.poseT = 0;
        if (!act.trail) { act.trail = F('trail', a.ent, { color: 0xff5a6e, width: 0.5, len: 7, life: 0.45 }); }
        if (d < e.r + 1.3) {
          act.hit = true; act.t = Math.max(act.t, act.dur - 0.45);
          ctx.hurt(e, 40 * dmgK(a), { kind: 'ram', src: a.ent, x: a.x, y: a.y + 1, z: a.z });
          F('explode', a.x, a.y + 1, a.z, { power: 0.6, color: 0xff5a6e, smoke: false, scorch: false, debris: false }); F('shake', 0.15);
          a.vx *= 0.4; a.vy = 6; a.vz *= 0.4;
        }
      } else if (!act.hit) act.t = act.dur;
      if (act.t >= act.dur - dt && act.trail) { act.trail.end(); act.trail = null; }
    };
    // BLAZE — flame streams (walkers and pods burn: x1.8)
    ATK.blaze = (a, e) => {
      const d = Math.hypot(e.x - a.x, e.y - a.y, e.z - a.z);
      if (d > 17) return;
      startAct(a, { pose: 'cast', k: 1, dur: 1.35, rel: 0, cd: 1.9, e, shotT: 0, tick: FIRE.flameTick, fire: () => snd('flame', 'whoosh', a.x, a.y, a.z, 0.5, 0.7) });
      if (Math.random() < 0.25) bark(a, 'atk');
    };
    FIRE.flameTick = (a, act, dt) => {
      const e = act.e; if (!validTarget(e)) { act.t = act.dur; return; }
      act.pitch = Math.atan2(e.y - (a.y + 1.3), hyp2(e.x - a.x, e.z - a.z));
      act.shotT -= dt;
      while (act.shotT <= 0) {
        act.shotT += 0.075; const m = muzzle(a, act.n++ % 2 ? 'handL' : 'handR'), burn = e.kind === 'walker' || e.kind === 'pod' ? 1.8 : 1;
        F('shoot', { x: m.x, y: m.y, z: m.z, tx: e.x + rnd(-0.6, 0.6), ty: e.y + rnd(-0.4, 0.6), tz: e.z + rnd(-0.6, 0.6), speed: 27, life: 0.75, kind: 'flame', team: 'good', dmg: 3.2 * burn * dmgK(a), size: 0.55, owner: a.ent, muzzle: false });
      }
    };
    // ASTRO — gravity lift: holds a saucer helpless in the air, then slams it; a plain gravity pulse otherwise
    ATK.astro = (a, e) => {
      const d = Math.hypot(e.x - a.x, e.y - a.y, e.z - a.z);
      if (d > 42) return;
      if (e.kind === 'scout' && !isHeld(e) && holds.length < 2 && d < 36) {
        startAct(a, { pose: 'cast', k: 1, dur: 0.8, rel: 0.35, cd: 4.5, e, pitch: 0.5, fire: FIRE.lift });
        bark(a, 'lift');
      } else startAct(a, { pose: 'cast', dur: 0.55, rel: 0.3, cd: 1.3, e, fire: FIRE.gpulse });
    };
    FIRE.gpulse = (a, act) => {
      const e = act.e, m = muzzle(a, 'handR'), L = lead(e, m.x, m.y, m.z, 40);
      F('shoot', { x: m.x, y: m.y, z: m.z, tx: L.x, ty: L.y, tz: L.z, speed: 40, team: 'good', dmg: (e.kind === 'walker' ? 19 : 12) * dmgK(a), kind: 'orb', color: 0xbfe6ff, size: 0.42, homing: e, turn: 2, life: 3, owner: a.ent });
      snd('gravity', 'pop', m.x, m.y, m.z, 0.45, 0.7);
    };
    FIRE.lift = (a, act) => {
      const e = act.e; if (!validTarget(e) || isHeld(e)) return;
      const beam = F('beam', { color: 0xbfe6ff, width: 0.16 });
      holds.push({ e, by: a, t: 0, dur: e.kind === 'walker' ? 2.6 : 3.2, x: e.x, y: e.y, z: e.z, y0: e.y, lift: e.kind === 'walker' ? 3.2 : 4.5, spin: rnd(-3, 3), beam, walker: e.kind === 'walker' });
      F('ring', e.x, e.y, e.z, { radius: 3, color: 0xbfe6ff, dur: 0.5 }); snd('gravity', 'riser', e.x, e.y, e.z, 0.6, 1.2);
    };
    const isHeld = (e) => { for (let i = 0; i < holds.length; i++) if (holds[i].e === e) return true; return false; };
    function releaseHold(hd, slam) {
      const i = holds.indexOf(hd); if (i >= 0) holds.splice(i, 1);
      if (hd.beam) hd.beam.end();
      const e = hd.e; if (!e) return;
      if (e.obj && e.obj.rotation && !hd.walker) { e.obj.rotation.z = 0; }
      if (slam && e.alive) {
        ctx.hurt(e, (hd.walker ? 34 : 45) * dmgK(hd.by), { kind: 'lift', src: hd.by.ent, x: e.x, y: e.y, z: e.z });
        F('impact', e.x, e.y, e.z, { color: 0xbfe6ff, size: 2 }); F('ring', e.x, e.y, e.z, { radius: 3.5, color: 0xbfe6ff, dur: 0.4 }); F('shake', 0.12);
        if (e.alive && Number.isFinite(e.vy)) e.vy = -14;
      }
    }
    // after the swarm moved its units this frame: pin the held ones (they float, spin and cannot shoot)
    function applyHolds() {
      for (let i = holds.length - 1; i >= 0; i--) {
        const hd = holds[i], e = hd.e;
        if (!e || !e.alive || hd.by.state !== 'act') { releaseHold(hd, false); continue; }
        const k = smooth(Math.min(1, hd.t / 0.8)), bob = Math.sin(hd.t * 3.2) * 0.25;
        e.x = hd.x; e.z = hd.z; e.y = hd.y0 + hd.lift * k + bob;
        if (Number.isFinite(e.vx)) { e.vx = 0; e.vy = 0; e.vz = 0; }
        if (e.cd !== undefined) e.cd = Math.max(e.cd, 0.6); if (e.charge !== undefined) e.charge = 0;
        if (hd.walker) { if (e.stun !== undefined) e.stun = Math.max(e.stun, 0.3); }
        else if (e.state === 'aim' || e.state === 'burst' || e.state === 'swoop') { e.state = 'orbit'; e.st = 0; e.atk = false; }
        if (e.obj) { if (hd.walker) e.obj.position.y = e.y - (e.bh || 0); else { e.obj.position.set(e.x, e.y, e.z); e.obj.rotation.z = Math.sin(hd.t * 2.3) * 0.5; e.obj.rotation.y += hd.spin * ctx.dt; } }
      }
    }
    function updHolds(dt) {
      for (let i = holds.length - 1; i >= 0; i--) {
        const hd = holds[i]; hd.t += dt; const a = hd.by, e = hd.e;
        if (hd.beam && e && e.alive && a.state === 'act') { const m = muzzle(a, 'handR'); hd.beam.set(m.x, m.y, m.z, e.x, e.y, e.z, true); }
        if (hd.t >= hd.dur) releaseHold(hd, true);
      }
    }
    // the hold hook: wrap swarm.update once (restored on dispose)
    function hookSwarm() {
      const sw = ctx.swarm; if (!sw || swarmHooked === sw || typeof sw.update !== 'function') return;
      if (swarmHooked && swarmHooked.__maOrig) { swarmHooked.update = swarmHooked.__maOrig; delete swarmHooked.__maOrig; }
      const orig = sw.update; sw.__maOrig = orig; swarmHooked = sw;
      sw.update = function (dt) { const r = orig.call(this, dt); if (holds.length && dt > 0 && !disposed) { try { applyHolds(); } catch (err) { console.error(err); } } return r; };
    }
    // the king's shockwaves
    function updWaves(dt) {
      for (let i = waves.length - 1; i >= 0; i--) {
        const w = waves[i], step = w.speed * dt; w.d += step; w.x += w.dx * step; w.z += w.dz * step; w.stepT -= step;
        const g = gy(w.x, w.z);
        if (w.stepT <= 0) { w.stepT = 1.5; F('impact', w.x, g + 0.35, w.z, { color: w.color, size: 1.1, ground: true }); F('dust', w.x, g + 0.05, w.z, { size: 0.6, n: 2, ring: false }); }
        const ents = ctx.ents;
        for (let k = 0; k < ents.length; k++) {
          const e = ents[k]; if (!e.alive || e.team !== 'bad' || e.boss || w.hit.indexOf(e) >= 0) continue;
          if (e.y - g > 5.5) continue;
          const rr = w.w + e.r; if ((e.x - w.x) * (e.x - w.x) + (e.z - w.z) * (e.z - w.z) > rr * rr) continue;
          w.hit.push(e); ctx.hurt(e, w.dmg * (e.kind === 'walker' ? 1.7 : 1), { kind: 'wave', src: w.by.ent, x: w.x, y: g + 1, z: w.z, dx: w.dx, dy: 0, dz: w.dz });
          F('spark', e.x, e.y, e.z, 10, w.color);
        }
        const wd = ctx.world;
        if (w.d >= w.max || (wd && wd.solid && wd.solid(w.x, w.z, 0.3, g + 0.8).hit)) { F('ring', w.x, g + 0.1, w.z, { radius: 2.6, color: w.color, dur: 0.35 }); waves.splice(i, 1); }
      }
    }

    /* ================================================================ TITAN ================================================================ */
    const TITAN_BOLT = 0xc9a8ff, TITAN_COL = 0xb48cff;
    // fight: a rhythm of ground stance (beside the hero, hand bolts + shoulder cannon) and air passes around the target
    function brainTitan(a, dt) {
      const d = a.data, h = hero();
      d.modeT = (d.modeT === undefined ? rnd(3, 5) : d.modeT) - dt;
      if (d.modeT <= 0) { d.air = !d.air; d.modeT = d.air ? rnd(5, 8) : rnd(4, 7); }
      brainFight(a, dt);
      const e = a.target;
      if (e && (e.kind === 'pod' || e.kind === 'core' || e.y - gy(e.x, e.z) > 30 || h && hyp2(e.x - h.x, e.z - h.z) > 40)) { d.air = true; a.wfly = true; }
      if (e && !d.air && h && h.alive && a.mode === 'fight') {   // ground: at the hero's side, between him and the threat
        const th = Math.atan2(e.x - h.x, e.z - h.z), side = wrap(th - (h.h || 0)) > 0 ? 1 : -1, ang = th + side * 1.15;
        a.wx = h.x + Math.sin(ang) * 4.6; a.wz = h.z + Math.cos(ang) * 4.6; a.wfly = false; a.wy = NaN;
        const dd = hyp2(a.wx - a.x, a.wz - a.z); a.wspeed = dd > 8 ? (a.fly ? a.K.flySpeed : a.K.run) : a.K.speed * 1.3; a.warrive = 1.2;
      }
      autoSupport(a, h);
    }
    function autoSupport(a, h) {
      const d = a.data; if (!h || !h.alive || h.state === 'down' || a.task || a.mode !== 'fight' && a.mode !== 'guard') return;
      if (TUNE.autoCells && h.hp < h.maxHp * 0.35 && time > (d.cellT || 0)) { d.cellT = time + 22; a.dropCell('hp'); return; }
      if (TUNE.autoCells && h.has && h.has('shield') && h.energy < 0.12 && time > (d.enT || 0)) { d.enT = time + 30; a.dropCell('energy'); return; }
      if (TUNE.autoCover && h.hp < h.maxHp * 0.5 && time > (d.coverT || 0)) {
        let n = 0; ctx.each('bad', (e) => { if (e.tgt === h && hyp2(e.x - h.x, e.z - h.z) < 42) n++; });
        if (n >= 3) { d.coverT = time + 40; a.shieldHero(3.2); }
      }
    }
    const CALL = { walker: 'walker', bomber: 'bomber', back: 'back', elite: 'elite', pods: 'pods' };
    function titanOnTarget(a, e, prio) {
      const d = a.data; d.calls = d.calls || {};
      if (!TUNE.autoCalls || !CALL[prio] || time < (d.calls[prio] || 0)) return;
      if (bark(a, CALL[prio])) { d.calls[prio] = time + (prio === 'elite' || prio === 'pods' ? 1e9 : 24); F('ring', e.x, e.y, e.z, { radius: e.r * 1.4 + 1, color: TITAN_COL, dur: 0.7 }); }
    }
    ATK.titan = (a, e) => {
      const m = muzzle(a, 'handR'), d = Math.hypot(e.x - m.x, e.y - m.y, e.z - m.z);
      if (d > (e.kind === 'pod' || e.kind === 'core' ? 140 : 75) || !clearShot(a, e, m)) { a.atkT = 0.35; return; }
      const h = hero(); if (h && h.aim && h.aim.target === e && e.hp < e.maxHp * 0.3 && d < 60) { a.atkT = 0.5; return; }   // leave the hero his kill
      startAct(a, { pose: 'aim', k: 1, dur: 1.0, rel: 99, cd: 1.15, e, n: 0, tick: FIRE.titanBolts });
    };
    FIRE.titanBolts = (a, act) => {
      const e = act.e; if (!validTarget(e)) { act.t = act.dur; return; }
      const m = muzzle(a, 'handR'); act.pitch = Math.atan2(e.y - m.y, hyp2(e.x - m.x, e.z - m.z));
      if (act.n < 3 && act.t >= 0.22 + act.n * 0.24) {
        act.n++; const L = lead(e, m.x, m.y, m.z, 95);
        F('shoot', { x: m.x, y: m.y, z: m.z, tx: L.x + rnd(-0.25, 0.25), ty: L.y + rnd(-0.2, 0.2), tz: L.z + rnd(-0.25, 0.25), speed: 95, team: 'good', dmg: 6 * dmgK(a), kind: 'bolt', color: TITAN_BOLT, size: 0.2, owner: a.ent });
        snd('pulse', 'pop', m.x, m.y, m.z, 0.35, 0.72);
      }
    };
    // per frame: glow, visor, the shoulder cannon (tracks the target, fires heavy orbs)
    function titanFrame(a, dt) {
      const d = a.data, r = a.rig;
      let g = a.state === 'downed' ? 0.12 + (Math.random() < 0.08 ? 0.5 : 0) : a.state === 'rise' ? 0.12 + 0.88 * smooth(a.st / 1.1) * 1.2 : (a.task && a.task.glow) || 1;
      a.glowK += (g - a.glowK) * damp(a.state === 'downed' ? 30 : 6, dt); a.power = clamp(a.glowK, 0, 1);
      if (r.glow) r.glow(a.glowK);
      if (d.visorT !== undefined && r.setVisor) { d.visor = (d.visor || 0) + (d.visorT - (d.visor || 0)) * damp(7, dt); if (Math.abs(d.visorT - d.visor) < 0.002) d.visor = d.visorT; r.setVisor(d.visor); }
      // cannon
      const c = d.cannon || (d.cannon = { yaw: 0, pitch: 0.12, ty: 0, tp: 0.12 }), e = a.state === 'act' && (a.mode === 'fight' || a.mode === 'guard') && !a.task ? a.target : null;
      if (e && validTarget(e)) {
        const bx = a.x, by = a.y + 2.15, bz = a.z; c.ty = clamp(wrap(Math.atan2(e.x - bx, e.z - bz) - a.h), -1.4, 1.4); c.tp = clamp(Math.atan2(e.y - by, hyp2(e.x - bx, e.z - bz)), -0.5, 1.25);
      } else if (a.task && a.task.cannon) { c.ty = a.task.cannon.yaw; c.tp = a.task.cannon.pitch; }
      else { c.ty = 0; c.tp = 0.12; }
      c.yaw += (c.ty - c.yaw) * damp(7, dt); c.pitch += (c.tp - c.pitch) * damp(7, dt);
      d.canT = (d.canT === undefined ? 2 : d.canT) - dt * TUNE.fire;
      if (e && !a.hold && d.canT <= 0 && Math.abs(c.ty - c.yaw) < 0.12 && Math.abs(c.tp - c.pitch) < 0.12) {
        const m = muzzle(a, 'cannon', V3), dist = Math.hypot(e.x - m.x, e.y - m.y, e.z - m.z);
        if (dist < (e.kind === 'pod' || e.kind === 'core' ? 170 : 85) && clearShot(a, e, m)) {
          const L = lead(e, m.x, m.y, m.z, 62);
          F('shoot', { x: m.x, y: m.y, z: m.z, tx: L.x, ty: L.y, tz: L.z, speed: 62, team: 'good', dmg: 20 * dmgK(a), splash: 3.2, kind: 'orb', color: TITAN_COL, size: 0.5, life: 4, owner: a.ent });
          snd('beamFire', 'impact', m.x, m.y, m.z, 0.5, 1.2); d.canT = rnd(3.8, 4.8); d.recoil = 1;
        } else d.canT = 0.6;
      }
      if (d.recoil) { d.recoil = Math.max(0, d.recoil - dt * 5); c.pitch += d.recoil * 0.05; }
    }

    /* ---------------- Titan's tasks ---------------- */
    // the entrance: from the sky, a dive, the slam into the three-point landing (dust, shock ring, shake), then he rises
    function taskLand(a, tk, dt) {
      const r = a.rig;
      if (tk.ph === 0) {   // the dive
        const u = Math.min(1, tk.t / tk.T0), e = u * u;
        const px = lerp(tk.sx, tk.x, e), pz = lerp(tk.sz, tk.z, e), py = lerp(tk.sy, tk.g + 8.5, e) + Math.sin(u * PI) * 6;
        a.vx = (px - a.x) / Math.max(dt, 1e-3); a.vy = (py - a.y) / Math.max(dt, 1e-3); a.vz = (pz - a.z) / Math.max(dt, 1e-3);
        a.x = px; a.y = py; a.z = pz; a.fly = true; a.onGround = false;
        a.h = Math.atan2(tk.x - tk.sx, tk.z - tk.sz); a.poseNow = 'fly'; a.poseK = 1; a.poseT = tk.t;
        r.group.rotation.x = 0.35 + 0.25 * u; a.jetK = 0.8;
        if (u >= 1) { tk.ph = 1; tk.t1 = 0; snd('jet', 'whoosh', a.x, a.y, a.z, 0.8, 0.7); }
      } else if (tk.ph === 1) {   // flip upright, jets roar, the slam
        tk.t1 += dt; const u = Math.min(1, tk.t1 / 0.42);
        a.y = tk.g + 8.5 * (1 - u * u); a.x = tk.x; a.z = tk.z; a.vy = -40 * u;
        a.h = a.h + wrap(tk.h - a.h) * damp(14, dt);
        r.group.rotation.x = 0.6 * (1 - smooth(u * 2));
        if (u < 0.55) { a.poseNow = 'hover'; a.poseK = 1; a.poseT = tk.t; } else { a.poseNow = 'land3'; a.poseK = 0; a.poseT = 0; }
        a.jetK = 1.3 * (1 - u);
        if (u >= 1) { tk.ph = 2; tk.t2 = 0; impactFx(a, tk); }
      } else if (tk.ph === 2) {   // the crouch: fist on the ground, the dust settles
        tk.t2 += dt; a.poseNow = 'land3'; a.poseK = 0; a.poseT = 0; a.jetK = 0; r.group.rotation.x = 0;
        if (tk.t2 >= tk.hold) { tk.ph = 3; tk.t3 = 0; snd('servo', 'whoosh', a.x, a.y, a.z, 0.35, 0.6); }
      } else {   // he rises
        tk.t3 += dt; const u = Math.min(1, tk.t3 / tk.rise); a.poseNow = 'land3'; a.poseK = smooth(u); a.poseT = 0;
        if (u >= 1) { a.fly = false; a.onGround = true; return true; }
      }
      a.wx = a.x; a.wz = a.z; a.wspeed = 0; a.lockMove = true;
      return false;
    }
    function impactFx(a, tk) {
      const x = tk.x, z = tk.z, g = tk.g; a.y = g; a.vy = 0; a.vx = a.vz = 0; a.fly = false; a.onGround = true;
      F('dust', x, g + 0.1, z, { size: 1.1, n: 6, ring: true, speed: 8, alpha: 0.35 });   // light: the crouch must stay readable
      F('ring', x, g + 0.1, z, { radius: 8.5, color: TITAN_COL, dur: 0.65 });
      F('impact', x, g + 0.3, z, { color: TITAN_COL, size: 2.6, ground: true });
      if (tk.dmg > 0) { const near = ctx.inSphere('bad', x, g + 1, z, 6); for (let i = 0; i < near.length; i++) ctx.hurt(near[i], tk.dmg, { kind: 'land', src: a.ent, x, y: g + 0.5, z }); }
      F('spark', x, g + 0.3, z, 14, TITAN_COL); F('shake', 0.75); F('flash', 0xd9ccff, 0.1);
      snd('titanLand', 'land', x, g, z, 1, 0.75); snd('impact', 'impact', x, g, z, 0.7, 0.6);
      ctx.emit('ally', 'titan', 'land', a);
      if (tk.onImpact) { try { tk.onImpact(a); } catch (err) { console.error(err); } }
    }
    // a gadget pod tossed to the hero in an arc; on the catch: hero.give(id)
    function taskToss(a, tk, dt) {
      const h = hero(); if (!h) return true;
      const dx = h.x - a.x, dz = h.z - a.z, d = hyp2(dx, dz);
      if (tk.ph === 0) {   // close enough to throw
        if (d > 13 && tk.t < 6) { a.wx = h.x - dx / d * 7; a.wz = h.z - dz / d * 7; a.wfly = d > 22; a.wy = NaN; a.wspeed = a.wfly ? a.K.flySpeed : a.K.run; a.warrive = 1.5; a.wface = null; return false; }
        tk.ph = 1; tk.t1 = 0; a.wfly = false;
      }
      tk.t1 += dt; a.wx = a.x; a.wz = a.z; a.wspeed = 0; a.wface = Math.atan2(dx, dz);
      const k = Math.min(1, tk.t1 / 0.85); a.poseNow = 'throw'; a.poseK = k; a.poseT = tk.t1;
      if (!tk.thrown && k >= 0.6) {
        tk.thrown = true; const m = muzzle(a, 'handR');
        if (tk.cell) spawnCell(a, tk.kind, m); else spawnPod(a, tk.id, tk.onCaught, m);
        snd('toss', 'whoosh', m.x, m.y, m.z, 0.5, 1.2);
      }
      return tk.t1 >= 1.05;
    }
    function spawnPod(a, id, onCaught, m) {
      const h = hero(), col = GADGET_COL[id] || TITAN_COL, d = h ? Math.hypot(h.x - m.x, h.y - m.y, h.z - m.z) : 8;
      const p = { id, onCaught, sx: m.x, sy: m.y, sz: m.z, x: m.x, y: m.y, z: m.z, t: 0, T: clamp(d / 12, 0.75, 1.5), arc: 1.4 + d * 0.12, alive: true, by: a };
      p.handle = F('pickup', m.x, m.y, m.z, { kind: 'cell', color: col, quiet: true });
      p.trail = F('trail', p, { color: col, width: 0.2, len: 4, life: 0.4 });
      pods.push(p);
    }
    function updPods(dt) {
      for (let i = pods.length - 1; i >= 0; i--) {
        const p = pods[i], h = hero(); p.t += dt;
        if (!h) { p.alive = false; p.handle.end(); p.trail.end(); pods.splice(i, 1); continue; }
        const k = Math.min(1, p.t / p.T), tx = h.x, ty = h.y + 0.35, tz = h.z;
        p.x = lerp(p.sx, tx, k); p.z = lerp(p.sz, tz, k); p.y = lerp(p.sy, ty, k) + p.arc * 4 * k * (1 - k);
        p.handle.move(p.x, p.y, p.z);
        if (k >= 1) {
          p.alive = false; pods.splice(i, 1); p.handle.collect(); p.trail.end();
          F('ring', tx, ty, tz, { radius: 1.6, color: GADGET_COL[p.id] || TITAN_COL, dur: 0.35 });
          if (h.give) { try { h.give(p.id); } catch (err) { console.error(err); } }
          ctx.emit('ally', 'titan', 'caught', p.id);
          if (p.onCaught) { try { p.onCaught(p.id); } catch (err) { console.error(err); } }
        }
      }
    }
    // a repair / energy cell lands in front of the hero; he collects it by walking into it
    function spawnCell(a, kind, m) {
      const h = hero(); if (!h) return;
      const fh = h.h || 0, s = freeSpot(h.x + Math.sin(fh) * 2.4, h.z + Math.cos(fh) * 2.4, 0.5);
      const c = { kind, sx: m.x, sy: m.y, sz: m.z, tx: s.x, ty: s.y + 0.9, tz: s.z, x: m.x, y: m.y, z: m.z, t: 0, T: 0.85, rest: false, life: TUNE.cellLife };
      c.handle = F('pickup', m.x, m.y, m.z, { kind: kind === 'energy' ? 'energy' : 'hp' });
      cells.push(c); while (cells.length > 4) { const o = cells.shift(); o.handle.end(); }
    }
    function updCells(dt) {
      const h = hero();
      for (let i = cells.length - 1; i >= 0; i--) {
        const c = cells[i]; c.t += dt; c.life -= dt;
        if (!c.rest) { const k = Math.min(1, c.t / c.T); c.x = lerp(c.sx, c.tx, k); c.z = lerp(c.sz, c.tz, k); c.y = lerp(c.sy, c.ty, k) + 2.2 * 4 * k * (1 - k); c.handle.move(c.x, c.y, c.z); if (k >= 1) { c.rest = true; F('ring', c.x, c.ty - 0.85, c.z, { radius: 1.2, color: c.kind === 'energy' ? 0x4da3ff : 0x5cf2a8, dur: 0.3 }); } continue; }
        if (h && h.alive && h.state !== 'down' && hyp2(h.x - c.x, h.z - c.z) < 1.8 && Math.abs(h.y - c.y) < 2.6) {
          c.handle.collect(); cells.splice(i, 1);
          if (c.kind === 'energy') { if (h.addEnergy) h.addEnergy(TUNE.cellEnergy); } else if (h.heal) h.heal(TUNE.cellHp);
          ctx.emit('ally', 'titan', 'cell', c.kind); continue;
        }
        if (c.life <= 0) { c.handle.end(); cells.splice(i, 1); }
      }
    }
    // shieldHero: Titan plants himself between the hero and the threat behind a big bubble that eats the shots
    function threatDir(h, out) {
      let sx = 0, sz = 0, n = 0; const boss = ctx.swarm && ctx.swarm.boss;
      if (boss && boss.doom && Number.isFinite(boss.doom.x)) { sx = boss.doom.x - h.x; sz = boss.doom.z - h.z; n = 1; }
      else ctx.each('bad', (e) => { if (e.boss) return; const dx = e.x - h.x, dz = e.z - h.z, d = hyp2(dx, dz); if (d < 55 && d > 0.1) { const w = (e.tgt === h ? 3 : 1) / d; sx += dx / d * w; sz += dz / d * w; n++; } });
      if (!n || hyp2(sx, sz) < 1e-4) { const v = heroView(); sx = Math.sin(v); sz = Math.cos(v); }
      const l = hyp2(sx, sz) || 1; out.x = sx / l; out.z = sz / l; return out;
    }
    function taskShield(a, tk, dt) {
      const h = hero(); if (!h || !h.alive) return true;
      const dir = threatDir(h, tk.dir || (tk.dir = { x: 0, z: 1 }));
      const cx = h.x + dir.x * 1.9, cz = h.z + dir.z * 1.9, d = hyp2(cx - a.x, cz - a.z);
      a.wx = cx; a.wz = cz; a.wy = NaN; a.wfly = d > 10 && !tk.on; a.wspeed = d > 3 ? a.K.flySpeed * 1.3 : a.K.run; a.warrive = 0.4;
      a.wface = Math.atan2(dir.x, dir.z);
      if (!tk.on && (d < 1.4 || tk.t > 3.5)) {
        tk.on = true; tk.t1 = 0; a.shielding = true; if (!a.shield || !a.shield.alive) a.shield = F('shield', null, { radius: 2.6, color: TITAN_COL });
        a.shield.set(true); snd('shieldOn', 'riser', a.x, a.y, a.z, 0.6, 1.1); bark(a, 'cover');
        if (tk.invuln) { tk.inv0 = h.invuln; h.invuln = true; }
      }
      if (tk.on) {
        tk.t1 += dt; a.poseNow = 'block'; a.poseK = 1; a.poseT = 0;
        const g = a.shield.group; if (g) g.position.set(h.x + dir.x * 1.05, Math.max(h.y, a.y + 1.1), h.z + dir.z * 1.05);
        if (tk.t1 >= tk.dur) return true;
      }
      return false;
    }
    function endShield(a, tk) { a.shielding = false; if (a.shield) a.shield.set(false); const h = hero(); if (tk.invuln && h && tk.on) h.invuln = tk.inv0 || false; }
    // revive: Titan flies to the downed hero, kneels over him and pours energy in -> hero.revive()
    function taskRevive(a, tk, dt) {
      const h = hero(); if (!h) return true;
      const dx = a.x - h.x, dz = a.z - h.z, d = hyp2(dx, dz) || 1, hf = Number.isFinite(h.feet) ? h.feet : h.y - 1;
      if (tk.ph === 0) {
        const sx = h.x + dx / d * 1.35, sz = h.z + dz / d * 1.35, dd = hyp2(sx - a.x, sz - a.z);
        a.wx = sx; a.wz = sz; a.wy = NaN; a.wfly = dd > 9; a.wspeed = dd > 4 ? 24 : 5; a.warrive = 0.35;
        if ((dd < 0.9 && !a.fly) || tk.t > 3.2) { if (tk.t > 3.2) { const s = freeSpot(sx, sz, 0.7); teleport(a, s.x, s.z); } tk.ph = 1; tk.t1 = 0; snd('beamCharge', 'riser', a.x, a.y, a.z, 0.6, 1); }
        return false;
      }
      tk.t1 += dt; a.wx = a.x; a.wz = a.z; a.wspeed = 0; a.wface = Math.atan2(h.x - a.x, h.z - a.z);
      a.poseNow = 'cast'; a.poseK = 1; a.poseT = tk.t1; if (a.rig.aimPitch !== undefined) a.rig.aimPitch = -0.75;
      const m1 = muzzle(a, 'handL', V1), lx = m1.x, ly = m1.y, lz = m1.z, m2 = muzzle(a, 'handR', V2);
      tk.beam = tk.beam || F('beam', { color: TITAN_COL, width: 0.22 });
      tk.beam.set((lx + m2.x) / 2, (ly + m2.y) / 2, (lz + m2.z) / 2, h.x, hf + 0.35, h.z, true);
      tk.ringT = (tk.ringT || 0) - dt; if (tk.ringT <= 0) { tk.ringT = 0.38; F('ring', h.x, hf + 0.15, h.z, { radius: 1.6 + tk.t1, color: TITAN_COL, dur: 0.4 }); F('spark', h.x, hf + 0.4, h.z, 6, TITAN_COL); }
      if (tk.t1 >= 1.5) {
        if (h.revive) { try { h.revive(tk.hp); } catch (err) { console.error(err); } }
        F('ring', h.x, hf + 0.1, h.z, { radius: 5, color: 0xffffff, dur: 0.5 }); F('impact', h.x, hf + 1, h.z, { color: TITAN_COL, size: 2.2 }); F('flash', 0xe4d8ff, 0.12);
        snd('revive', 'riser', h.x, h.y, h.z, 0.9, 1.3); bark(a, 'revive', true); ctx.emit('ally', 'titan', 'revive', a);
        if (tk.onDone) { const f = tk.onDone; tk.onDone = null; try { f(a); } catch (err) { console.error(err); } }
        return true;
      }
      return false;
    }
    // channel: a continuous beam into the hero's mega-beam target (or into the hero / an entity / a point)
    function channelPoint(a, tg, out) {
      const h = hero(); out.hero = false;
      if (tg && typeof tg === 'object' && Number.isFinite(tg.x) && (tg.alive === undefined || tg.alive)) { out.x = tg.x; out.y = tg.y; out.z = tg.z; return out; }
      if (h && (tg === 'hero' || !(h.state === 'beam' && h.aim))) { out.hero = true; const m = h.muzzle ? h.muzzle(out) : null; if (m && Number.isFinite(m.x)) return out; out.x = h.x; out.y = h.y + 0.3; out.z = h.z; return out; }
      if (h && h.aim && Number.isFinite(h.aim.x)) { out.x = h.aim.x; out.y = h.aim.y; out.z = h.aim.z; return out; }
      out.x = a.x + Math.sin(a.h) * 20; out.y = a.y + 6; out.z = a.z + Math.cos(a.h) * 20; return out;
    }
    function taskChannel(a, tk, dt) {
      const p = channelPoint(a, tk.tg, tk.p || (tk.p = { x: 0, y: 0, z: 0 }));
      a.wx = a.x; a.wz = a.z; a.wspeed = 0; a.wy = a.fly ? a.y : NaN; a.wfly = a.fly;
      a.wface = Math.atan2(p.x - a.x, p.z - a.z);
      const giant = a.kind === 'giant';
      if (!giant) { a.poseNow = 'aim2'; a.poseK = 1; a.poseT = tk.t; if (a.rig.aimPitch !== undefined) a.rig.aimPitch = clamp(Math.atan2(p.y - (a.y + 1.4), hyp2(p.x - a.x, p.z - a.z)), -0.8, 1.1); }
      let sx, sy, sz;
      if (giant) { const m = muzzle(a, 'chest'); sx = m.x; sy = m.y; sz = m.z; }
      else { const m1 = muzzle(a, 'handL', V1); sx = m1.x; sy = m1.y; sz = m1.z; const m2 = muzzle(a, 'handR', V2); sx = (sx + m2.x) / 2; sy = (sy + m2.y) / 2; sz = (sz + m2.z) / 2; }
      if (!tk.beam) { tk.beam = F('beam', { color: a.color, width: a.kind === 'titan' ? 0.34 : giant ? 0.4 : 0.26 }); snd('beamFire', 'riser', a.x, a.y, a.z, 0.5, 0.8 + Math.random() * 0.4); }
      const intoHero = !!tk.p.hero;   // pouring into Ido himself: thin streams, no impact flare (seven flares on one man white the screen out)
      if (tk.t > tk.delay) { tk.beam.set(sx, sy, sz, p.x, p.y, p.z, !intoHero); tk.beam.power = intoHero ? 0.55 : 1; tk.beam.width = (a.kind === 'titan' ? 0.34 : giant ? 0.4 : 0.26) * (intoHero ? 0.55 : 1); } else tk.beam.hide();
      if (tk.dps > 0 && tk.tg && tk.tg.team === 'bad' && tk.tg.alive && tk.t > tk.delay) ctx.hurt(tk.tg, tk.dps * dt, { kind: 'channel', src: a.ent, x: p.x, y: p.y, z: p.z });
      if (a.kind === 'titan' && a.data.cannon) { tk.cannon = tk.cannon || {}; tk.cannon.yaw = clamp(wrap(Math.atan2(p.x - a.x, p.z - a.z) - a.h), -1.4, 1.4); tk.cannon.pitch = clamp(Math.atan2(p.y - a.y - 2.1, hyp2(p.x - a.x, p.z - a.z)), -0.5, 1.2); }
      return false;   // until channel(false)
    }
    function channelOne(a, on, tg, o) {
      if (!on) { if (a.task && a.task.name === 'channel') { endTask(a); const nx = a.queue.shift(); if (nx) runTask(a, nx); } return a; }
      if (a.state !== 'act' || a.kind === 'ceo' && !(o && o.ceo)) return a;
      if (a.task && a.task.name === 'channel') { a.task.tg = tg; return a; }
      if (a.task && a.task.name !== 'land') endTask(a);
      if (a.act) { if (a.act.beam) a.act.beam.end(); a.act = null; }
      runTask(a, { name: 'channel', tg, dps: (o && o.dps) || 0, delay: (o && o.delay) || 0, glow: 1.45, update: taskChannel, end: (al, tk) => { if (tk.beam) tk.beam.end(); }, queue: false });
      return a;
    }
    // the shared ally API that exists on everybody (Titan uses it most)
    function addCommonApi(a) {
      a.channel = (on, tg, o) => channelOne(a, on, tg, o);
      a.down = (onDone) => {
        if (a.state === 'gone' || a.state === 'arrive' || a.state === 'leave') return a;
        endTask(a); a.queue.length = 0; if (a.act && a.act.beam) a.act.beam.end(); a.act = null; a.cmd = null;
        a.scriptDown = true; a.shielding = false; if (a.shield) a.shield.set(false);
        const was = a.state; a.ent.alive = false; a.state = 'downed'; a.st = 0; a.downT = Infinity; a.data.downDone = onDone || null; a.data.downCalled = false;
        if (a.fly) { a.fly = false; a.onGround = false; }
        if (was !== 'downed') {
          const cy = a.y + a.K.cy * a.scale;
          F('explode', a.x, cy, a.z, { power: 0.9, color: 0xffb060, smoke: true, debris: 'metal', scorch: false, flash: true });
          F('spark', a.x, cy, a.z, 26, a.color); F('shake', 0.4); snd('titanHit', 'explosion', a.x, cy, a.z, 0.9, 0.8);
          bark(a, 'down', true); ctx.emit('ally', a.id, 'down', a);
        }
        return a;
      };
      a.up = () => { if (a.state === 'downed') getUp(a); return a; };
    }
    function addTitanApi(a) {
      a.onTarget = titanOnTarget;
      a.rangeFor = (al, e) => (al.data.air ? (e.kind === 'pod' || e.kind === 'core' ? 34 : 15) : 12);
      a.landAt = (x, z, onDone, o) => {
        o = o || {}; endTask(a); a.queue.length = 0; a.act = null; a.cmd = null;
        if (a.state === 'downed' || a.state === 'rise') { a.state = 'act'; a.scriptDown = false; a.ent.alive = true; }
        const s = freeSpot(fin(x, a.x), fin(z, a.z), 0.9), h = hero();
        const fh = Number.isFinite(o.h) ? o.h : h ? (Number.isFinite(h.h) ? h.h : 0) : a.h;
        const from = Number.isFinite(o.from) ? o.from : fh + PI * 0.8;
        const tk = { name: 'land', x: s.x, z: s.z, g: s.y, h: fh, sx: s.x + Math.sin(from) * 42, sz: s.z + Math.cos(from) * 42, sy: s.y + 64, T0: o.time || 1.5, hold: o.hold === undefined ? 0.85 : o.hold, rise: o.rise || 1.15,
          dmg: o.dmg === undefined ? 40 : o.dmg, onImpact: o.onImpact, glow: 1.15, update: taskLand, queue: false,
          end: (al, t2) => { al.lockMove = false; al.jetK = 0; al.rig.group.rotation.x = 0; al.ent.alive = true; if (onDone && t2.done) { try { onDone(al); } catch (err) { console.error(err); } } } };
        a.hidden = false; a.x = tk.sx; a.z = tk.sz; a.y = tk.sy; a.fly = true; a.onGround = false; a.vx = a.vy = a.vz = 0;
        if (a.rig.setVisor) { a.data.visorT = 0; a.data.visor = 0; a.rig.setVisor(0); }
        a.ent.alive = false;   // not a target while he falls
        runTask(a, tk);
        snd('titanDive', 'riser', s.x, s.y + 20, s.z, 0.7, 0.8);
        return a;
      };
      a.setVisor = (open) => { a.data.visorT = open === true ? 1 : !open ? 0 : clamp(+open, 0, 1); if (a.data.visor === undefined) a.data.visor = a.rig.visorOpen || 0; snd('visor', 'whoosh', a.x, a.y + 1.8, a.z, 0.3, 1.7); return a; };
      a.give = (id, onCaught) => { runTask(a, { name: 'give', id, onCaught, update: taskToss }); return a; };
      a.dropCell = (kind) => { if (kind === 'energy') a.data.enT = time + 20; else a.data.cellT = time + 18; runTask(a, { name: 'cell', cell: true, kind: kind === 'energy' ? 'energy' : 'hp', update: taskToss }); bark(a, kind === 'energy' ? 'cellen' : 'cellhp'); return a; };
      a.shieldHero = (dur, o) => {
        if (a.task && a.task.name === 'shield') { a.task.dur = Math.max(a.task.dur, (a.task.t1 || 0) + (dur || 3)); return a; }
        if (a.task && a.task.name !== 'land') endTask(a);
        runTask(a, { name: 'shield', dur: dur || 3, invuln: !!(o && o.invuln), update: taskShield, end: endShield, queue: false });
        return a;
      };
      a.revive = (onDone, o) => {
        if (a.state !== 'act') { const h = hero(); if (h && h.revive) h.revive(o && o.hp); if (onDone) onDone(a); return a; }
        if (a.task && a.task.name !== 'land') endTask(a);
        runTask(a, { name: 'revive', onDone, hp: o && o.hp, update: taskRevive, end: (al, tk) => { if (tk.beam) tk.beam.end(); }, queue: false });
        return a;
      };
    }

    /* ================================================================ the other Idos ================================================================ */
    // houses that need help: the most damaged standing one within maxD of (x, z)
    function worstHouse(x, z, maxD, below) {
      const w = ctx.world; if (!w || !w.houses) return null; let best = null, bk = below;
      for (const hs of w.houses) {
        if (!hs || hs.state === 'ruined' || !hs.maxHp || !hs.repair) continue;
        const k = hs.hp / hs.maxHp; if (k >= bk) continue;
        if (Number.isFinite(x) && hyp2(hs.x - x, hs.z - z) > maxD) continue;
        bk = k; best = hs;
      }
      return best;
    }
    function repairFx(hs, col) {
      const y = Number.isFinite(hs.top) ? hs.top : (hs.y || gy(hs.x, hs.z) + 4);
      F('spark', hs.x, y, hs.z, 18, col); F('ring', hs.x, gy(hs.x, hs.z) + 0.2, hs.z, { radius: (hs.r || 6) * 0.9, color: col, dur: 0.7 });
      F('pickup', hs.x, y + 1, hs.z, { kind: 'cell', color: col, quiet: true }).collect();
    }
    // CEO (cameo): never fights; stays behind the hero on the phone; "the insurance covers it" — repairs houses
    function brainCeo(a, dt) {
      const h = hero(), d = a.data;
      if (h) { const ang = (h.h || 0) + PI + 0.55, x = h.x + Math.sin(ang) * 9, z = h.z + Math.cos(ang) * 9, dd = hyp2(x - a.x, z - a.z); a.wx = x; a.wz = z; a.wspeed = dd > 6 ? a.K.run : a.K.speed; a.warrive = 2; }
      else { a.wx = a.x; a.wz = a.z; a.wspeed = 0; }
      a.wfly = false;
      d.fixT = (d.fixT === undefined ? rnd(4, 6) : d.fixT) - dt;
      if (d.fixT <= 0) {
        d.fixT = rnd(9, 13); const hs = worstHouse(NaN, NaN, 0, 0.9);
        if (hs) { hs.repair(0.1); repairFx(hs, 0xffd27a); snd('coin', 'coin', hs.x, hs.y || 10, hs.z, 0.6, 1); bark(a, 'fix'); ctx.emit('ally', a.id, 'repair', hs); a.faceTo = { x: hs.x, z: hs.z }; }
      }
    }
    // ASTRO: now and then flies over to a damaged house and patches it with a tractor beam
    function astroCare(a, dt) {
      const d = a.data, h = hero(); d.fixT = (d.fixT === undefined ? rnd(10, 14) : d.fixT) - dt;
      if (d.fixT > 0 || a.task || a.act) return;
      d.fixT = rnd(16, 21);
      const hs = worstHouse(h ? h.x : a.x, h ? h.z : a.z, 95, 0.75); if (!hs) return;
      if (ctx.nearest('bad', a.x, a.y, a.z, 14)) { d.fixT = 4; return; }
      runTask(a, { name: 'repair', hs, update: taskRepair, end: (al, tk) => { if (tk.beam) tk.beam.end(); } });
    }
    function taskRepair(a, tk, dt) {
      const hs = tk.hs; if (!hs || hs.state === 'ruined') return true;
      const dx = a.x - hs.x, dz = a.z - hs.z, d = hyp2(dx, dz) || 1, R = (hs.r || 6) + 4;
      if (tk.ph === 0) {
        a.wx = hs.x + dx / d * R; a.wz = hs.z + dz / d * R; a.wfly = true; a.wy = (Number.isFinite(hs.top) ? hs.top : gy(hs.x, hs.z) + 6) + 2.5; a.wspeed = a.K.flySpeed; a.warrive = 1.5;
        if (hyp2(a.wx - a.x, a.wz - a.z) < 2.5 || tk.t > 9) { tk.ph = 1; tk.t1 = 0; bark(a, 'fix'); }
        return false;
      }
      tk.t1 += dt; a.wx = a.x; a.wz = a.z; a.wspeed = 0; a.wy = a.y; a.wface = Math.atan2(hs.x - a.x, hs.z - a.z);
      a.poseNow = 'cast'; a.poseK = 1; a.poseT = tk.t1; if (a.rig.aimPitch !== undefined) a.rig.aimPitch = -0.4;
      const m = muzzle(a, 'handR'), top = Number.isFinite(hs.top) ? hs.top : gy(hs.x, hs.z) + 5;
      tk.beam = tk.beam || F('beam', { color: 0xbfe6ff, width: 0.2 });
      tk.beam.set(m.x, m.y, m.z, hs.x + Math.sin(tk.t1 * 3) * 2, top - 1 + Math.cos(tk.t1 * 2.3), hs.z + Math.cos(tk.t1 * 3) * 2, true);
      if (tk.t1 >= 2.3) { hs.repair(0.15); repairFx(hs, 0xbfe6ff); ctx.emit('ally', a.id, 'repair', hs); return true; }
      return false;
    }

    /* ---------------- arrive (summon) / leave (dismiss) ---------------- */
    const ARRIVE_POSE = { king: ['victory', 1], striker: ['kick', -1], captain: ['salute', 1], blaze: ['cast', 1], astro: ['float', 1], ceo: ['phone', 1], giant: ['stomp', -1], titan: ['land3', 1] };
    function summon(id, o, onArrive) {
      if (disposed) return null;
      id = id === 'big' ? 'giant' : id; if (!KIND[id]) { if (onArrive) onArrive(null); return null; }
      const old = get(id);
      if (old) { if (onArrive) onArrive(old); return old; }
      o = o || {}; const h = hero(), giant = id === 'giant';
      let x = o.x, z = o.z; if (!Number.isFinite(x) || !Number.isFinite(z)) { const p = (h || { x: 0, z: 40, h: 0 }), ang = (p.h || 0) + PI + rnd(-1, 1); x = p.x + Math.sin(ang) * 8; z = p.z + Math.cos(ang) * 8; }
      const s = freeSpot(x, z, giant ? 1.8 : 0.8); x = s.x; z = s.z;
      const fh = Number.isFinite(o.h) ? o.h : h ? Math.atan2(h.x - x, h.z - z) : 0;
      const a = id === 'titan' ? spawnTitan({ x, z, h: fh, mode: allies.mode }) : newAlly(id, { x, z, h: fh });
      if (id !== 'titan') { addCommonApi(a); a.mode = MODES[o.mode] ? o.mode : allies.mode; }
      a.state = 'arrive'; a.st = 0; a.ent.alive = false; a.hidden = true; a.scale = 0.3;
      const R = giant ? 3.7 : 1.95, fwd = 0.9;
      a.data.arrive = { x0: x - Math.sin(fh) * fwd, z0: z - Math.cos(fh) * fwd, x1: x + Math.sin(fh) * (giant ? 3 : 1.6), z1: z + Math.cos(fh) * (giant ? 3 : 1.6), h: fh, onArrive, shown: false, closed: false, said: false };
      a.x = a.data.arrive.x0; a.z = a.data.arrive.z0; a.y = gy(a.x, a.z); a.h = fh;
      a.data.portal = F('portal', x - Math.sin(fh) * fwd, s.y + R + 0.15, z - Math.cos(fh) * fwd, { radius: R, yaw: fh, color: a.color, color2: 0x8a6bff });
      if (giant) { const p = a.data.portal; if (p.group) p.group.scale.set(1, 1.18, 1); }
      return a;
    }
    function updArrive(a, dt) {
      const ar = a.data.arrive, st = a.st, giant = a.kind === 'giant';
      const T1 = 0.55, T2 = giant ? 2.2 : 1.55, T3 = T2 + 1.1;
      if (!ar.shown && st >= T1) {
        ar.shown = true; a.hidden = false;
        const p = a.data.portal; F('impact', ar.x0, a.y + (giant ? 3 : 1.4), ar.z0, { color: a.color, size: giant ? 3.5 : 2.2 });
        snd('variantJoin', 'pop', a.x, a.y, a.z, 0.8, giant ? 0.6 : 1); snd('allyArrive', 'riser', a.x, a.y, a.z, 0.6, 1);
        if (p && p.k !== undefined) { /* the portal lives on */ }
      }
      if (st < T1) { a.poseNow = 'idle'; }
      else if (st < T2) {   // step / fly out of the portal
        const u = smooth((st - T1) / (T2 - T1)), fl = a.kind === 'captain' || a.kind === 'astro';
        a.x = lerp(ar.x0, ar.x1, u); a.z = lerp(ar.z0, ar.z1, u);
        const g = gy(a.x, a.z); a.y = fl ? g + Math.sin(u * PI) * 1.6 + (1 - u) * 0.6 : g;
        a.scale = Math.min(1, 0.35 + (st - T1) / 0.35); a.h = ar.h;
        if (a.kind === 'astro') { a.poseNow = 'float'; a.poseK = 0.6; a.poseT = st; }
        else if (a.kind === 'captain') { a.poseNow = 'hover'; a.poseK = 1; a.poseT = st; }
        else { a.runPh += dt * 1.7 * (giant ? 0.5 : 1); a.poseNow = 'walk'; a.poseK = 1; a.poseT = a.runPh; }
      } else {   // the beat: each Ido's own entrance pose
        const ap = ARRIVE_POSE[a.kind] || ['idle', 1], u = clamp((st - T2) / (T3 - T2), 0, 1);
        a.scale = 1; a.x = ar.x1; a.z = ar.z1; a.y = gy(a.x, a.z);
        a.poseNow = ap[0]; a.poseK = ap[1] < 0 ? u : smooth(Math.min(1, u * 1.6)) * ap[1]; a.poseT = st;
        if (a.kind === 'blaze' && !ar.fx) { ar.fx = true; F('explode', a.x, a.y + 1, a.z, { power: 0.5, color: 0xff9a3c, smoke: false, scorch: false, debris: false, quiet: true }); }
        if (giant && !ar.fx && u > 0.55) { ar.fx = true; F('ring', a.x, a.y + 0.1, a.z, { radius: 9, color: 0x9fe8ff, dur: 0.6 }); F('dust', a.x, a.y + 0.1, a.z, { size: 1.3, n: 7 }); F('shake', 0.5); snd('stomp', 'land', a.x, a.y, a.z, 1, 0.5); }
        if (!ar.said && u > 0.15) { ar.said = true; if (!ar.quiet && time - barkT > 2.3) bark(a, 'hi', true); }
      }
      if (!ar.closed && st >= T2 + 0.3) { ar.closed = true; const p = a.data.portal; if (p) p.close(0.5); }
      a.vx = a.vy = a.vz = 0; a.fly = false; a.onGround = true;
      animate(a, dt);
      if (st >= T3) {
        a.state = 'act'; a.st = 0; a.ent.alive = true; a.scale = 1; a.data.portal = null;
        a.stuck.x = a.x; a.stuck.z = a.z; a.wx = a.x; a.wz = a.z;
        ctx.emit('ally', a.id, 'arrive', a);
        if (ar.onArrive) { try { ar.onArrive(a); } catch (err) { console.error(err); } }
      }
    }
    function leave(a, onGone, o) {
      if (!a || a.state === 'gone' || a.state === 'leave') { if (onGone) onGone(a); return; }
      endTask(a); a.queue.length = 0; if (a.act && a.act.beam) a.act.beam.end(); a.act = null; a.cmd = null; a.shielding = false;
      for (let k = holds.length - 1; k >= 0; k--) if (holds[k].by === a) releaseHold(holds[k], false);
      a.state = 'leave'; a.st = 0; a.ent.alive = false; a.data.leave = { onGone, said: false, portal: null, fx: false, hx: (o && Number.isFinite(o.x)) ? o.x : null, hz: o && o.z };
    }
    function updLeave(a, dt) {
      const L = a.data.leave, st = a.st, giant = a.kind === 'giant', h = hero();
      // land first if flying
      if (a.fly || a.y > gy(a.x, a.z) + 0.3) { a.wx = a.x; a.wz = a.z; a.wfly = false; a.wspeed = 0; a.warrive = 0.5; if (a.fly) stepFly(a, dt, true); else stepGround(a, dt); a.st = Math.min(a.st, 0.01); animate(a, dt); return; }
      const lx = L.hx !== null ? L.hx : h ? h.x : a.x + Math.sin(a.h), lz = L.hx !== null ? L.hz : h ? h.z : a.z + Math.cos(a.h);
      if (!L.dir) { const dh = Math.atan2(lx - a.x, lz - a.z); L.dir = Number.isFinite(dh) ? dh : a.h; L.px = a.x - Math.sin(L.dir) * (giant ? 3.4 : 1.7); L.pz = a.z - Math.cos(L.dir) * (giant ? 3.4 : 1.7); L.x0 = a.x; L.z0 = a.z; }
      if (st < 1.25) {   // goodbye: face the hero, salute / wave
        a.h += wrap(L.dir - a.h) * damp(8, dt);
        a.poseNow = giant ? 'victory' : a.kind === 'ceo' ? 'phone' : 'salute'; a.poseK = smooth(st / 0.5); a.poseT = st;
        if (!L.said) { L.said = true; if (time - barkT > 1.8) bark(a, 'bye', true); }
        if (st > 0.7 && !L.portal) { const R = giant ? 3.7 : 1.95; L.portal = F('portal', L.px, gy(L.px, L.pz) + R + 0.15, L.pz, { radius: R, yaw: L.dir, color: a.color, color2: 0x8a6bff }); if (giant && L.portal.group) L.portal.group.scale.set(1, 1.18, 1); }
      } else if (st < 2.6) {   // turn round and walk into the portal
        const back = L.dir + PI; a.h += wrap(back - a.h) * damp(10, dt);
        const u = smooth((st - 1.25) / 1.35); a.x = lerp(L.x0, L.px - Math.sin(L.dir) * 0.6, u); a.z = lerp(L.z0, L.pz - Math.cos(L.dir) * 0.6, u); a.y = gy(a.x, a.z);
        a.runPh += dt * 1.6 * (giant ? 0.5 : 1); a.poseNow = 'walk'; a.poseK = 1; a.poseT = a.runPh;
        if (u > 0.72) { a.scale = Math.max(0.05, 1 - (u - 0.72) / 0.28); if (!L.fx) { L.fx = true; F('impact', L.px, a.y + (giant ? 3 : 1.3), L.pz, { color: a.color, size: giant ? 3.2 : 2 }); snd('portalClose', 'whoosh', a.x, a.y, a.z, 0.6, 1); } }
      } else { a.hidden = true; if (L.portal && !L.closed) { L.closed = true; L.portal.close(0.45); } }
      animate(a, dt);
      if (st >= 3.1) { const f = L.onGone; ctx.emit('ally', a.id, 'leave', a); removeAlly(a); if (f) { try { f(a); } catch (err) { console.error(err); } } }
    }

    /* ---------------- down / rise ---------------- */
    function updDowned(a, dt) {
      a.downT -= dt; a.wx = a.x; a.wz = a.z; a.wspeed = 0; a.wfly = false;
      if (a.fly) { a.fly = false; a.onGround = false; }
      stepGround(a, dt);
      const titan = a.kind === 'titan';
      if (titan) { if (a.st < 0.45) { a.poseNow = 'hurt'; a.poseK = 1.2 * (1 - a.st / 0.45); } else { a.poseNow = 'land3'; a.poseK = 0.14; } a.poseT = 0; }
      else { a.poseNow = a.st < 0.3 ? 'hurt' : 'down'; a.poseK = a.st < 0.3 ? 1 : 0; a.poseT = a.st; }
      a.data.spT = (a.data.spT || 0) - dt;
      if (titan && a.data.spT <= 0) { a.data.spT = rnd(0.35, 0.8); const m = muzzle(a, 'chest'); F('spark', m.x, m.y, m.z, 5, Math.random() < 0.5 ? TITAN_COL : 0xffc070); }
      if (a.data.downDone && !a.data.downCalled && a.st > 1.0) { a.data.downCalled = true; const f = a.data.downDone; a.data.downDone = null; try { f(a); } catch (err) { console.error(err); } }
      animate(a, dt);
      if (a.downT <= 0) getUp(a);
    }
    function updRise(a, dt) {
      a.wx = a.x; a.wz = a.z; a.wspeed = 0; a.wfly = false; stepGround(a, dt);
      const titan = a.kind === 'titan', st = a.st;
      if (titan) { a.poseNow = 'land3'; a.poseK = 0.14 + 0.86 * smooth(st / 1.1); a.poseT = 0; if (st < dt * 1.5) { snd('powerUp', 'riser', a.x, a.y, a.z, 0.7, 1.2); F('ring', a.x, a.y + 0.1, a.z, { radius: 3, color: TITAN_COL, dur: 0.5 }); } }
      else if (st < 0.7) { a.poseNow = 'down'; a.poseK = smooth(st / 0.7); a.poseT = st; }
      else { a.poseNow = 'land3'; a.poseK = 0.3 + 0.7 * smooth((st - 0.7) / 0.6); a.poseT = 0; }
      animate(a, dt);
      if (st >= (titan ? 1.15 : 1.35)) risen(a);
    }

    /* ---------------- the per-frame ally step ---------------- */
    function cmdWant(a, dt) {
      const c = a.cmd; c.t += dt;
      if (c.t0 === undefined) { c.t0 = hyp2(c.x - a.x, c.z - a.z); c.tmax = 4 + c.t0 / Math.max(2, c.speed * 0.45); if (!c.fly) { const s = freeSpot(c.x, c.z, a.kind === 'giant' ? 1.6 : 0.6); c.x = s.x; c.z = s.z; } }
      a.wx = c.x; a.wz = c.z; a.wfly = c.fly; a.wy = c.y; a.walt = c.alt; a.wspeed = c.speed; a.warrive = c.arrive;
      const d = hyp2(c.x - a.x, c.z - a.z), dy = c.fly && Number.isFinite(c.y) ? Math.abs(c.y - a.y) : 0;
      if (d <= c.arrive + 0.05 && dy < 1.6 && (c.fly || !a.fly)) arrivedCmd(a);
      else if (c.t > c.tmax) { if (c.fly) { a.x = c.x; a.z = c.z; if (Number.isFinite(c.y)) a.y = c.y; } else blink(a, c.x, c.z); arrivedCmd(a); }
    }
    function updAct(a, dt) {
      a.wface = null;
      const fighting = (a.mode === 'fight' || a.mode === 'guard') && a.ent.alive;
      if (a.task) {
        const tk = a.task; tk.t += dt; let done = false;
        try { done = tk.update(a, tk, dt); } catch (err) { console.error(err); done = true; }
        if (done && a.task === tk) { tk.done = true; endTask(a); const nx = a.queue.shift(); if (nx) runTask(a, nx); }
      } else if (a.cmd) {
        cmdWant(a, dt);
        if (fighting && a.kind !== 'ceo') { a.tgtT -= dt; if (a.tgtT <= 0 || !validTarget(a.target)) { const h = hero() || a; a.target = chooseTarget(a, h.x, h.z, 60); a.tgtT = 0.7; } if (a.target) a.wface = Math.atan2(a.target.x - a.x, a.target.z - a.z); }
      } else if (fighting) {
        if (a.kind === 'titan') brainTitan(a, dt);
        else if (a.kind === 'ceo') brainCeo(a, dt);
        else { brainFight(a, dt); if (a.kind === 'astro') astroCare(a, dt); }
      } else if (a.mode === 'follow') brainFollow(a, dt);
      else { a.wx = a.x; a.wz = a.z; a.wspeed = 0; a.wy = a.fly ? a.y : NaN; a.wfly = a.fly && a.mode === 'script'; if (a.mode === 'idle' && !a.faceTo) { const h = hero(); if (h && hyp2(h.x - a.x, h.z - a.z) < 25) a.wface = Math.atan2(h.x - a.x, h.z - a.z); } }
      // left far behind (the hero sprinted / flew off): an Ido from another universe just hops through a small rift
      const hh = hero();
      if (hh && hh.alive && !a.task && !a.cmd && (a.mode === 'follow' || a.mode === 'fight')) {
        const far = hyp2(hh.x - a.x, hh.z - a.z) > (a.K.fly ? 60 : 32);
        a.data.farT = far ? (a.data.farT || 0) + dt : 0;
        if (a.data.farT > (a.K.fly ? 4 : 2.5)) { a.data.farT = 0; const ang = (hh.h || 0) + PI + rnd(-0.9, 0.9), R = a.kind === 'giant' ? 10 : 6; blink(a, hh.x + Math.sin(ang) * R, hh.z + Math.cos(ang) * R); }
      }
      if (!a.task && fighting && a.kind !== 'ceo') attack(a, dt);
      else if (a.act && !a.task) { a.act.t += dt; if (a.act.t >= a.act.dur) { if (a.act.beam) a.act.beam.end(); a.act = null; } }
      const landing = a.task && a.task.name === 'land';
      if (!landing) { move(a, dt); turn(a, dt); }
      if (a.data.ballT > 0) { a.data.ballT -= dt; if (a.data.ballT <= 0 && a.rig.ball) a.rig.ball.visible = true; }
      animate(a, dt);
    }
    function updAlly(a, dt) {
      a.st += dt; a.animT += dt;
      if (a.hurtK > 0) a.hurtK = Math.max(0, a.hurtK - dt * 2.4);
      if (a.ent.alive && a.state === 'act' && time - a.lastHurt > TUNE.regenDelay && a.ent.hp < a.ent.maxHp) a.ent.hp = Math.min(a.ent.maxHp, a.ent.hp + TUNE.regen * dt);
      switch (a.state) {
        case 'arrive': updArrive(a, dt); break;
        case 'leave': updLeave(a, dt); break;
        case 'downed': updDowned(a, dt); break;
        case 'rise': updRise(a, dt); break;
        case 'gone': return;
        default: updAct(a, dt);
      }
      if (a.kind === 'titan' && a.state !== 'gone') titanFrame(a, dt);
      if (a.state !== 'gone') syncEnt(a);
    }

    /* ---------------- group API ---------------- */
    function get(id) { id = id === 'big' ? 'giant' : id; for (let i = 0; i < list.length; i++) if (list[i].id === id && list[i].state !== 'gone') return list[i]; return null; }
    function spawnTitan(o) {
      if (disposed) return null;
      o = o || {}; const w = ctx.world, pt = w && w.points && w.points.titanLand;
      const x = Number.isFinite(o.x) ? o.x : pt ? pt.x : 0, z = Number.isFinite(o.z) ? o.z : pt ? pt.z : 0;
      let a = allies.titan;
      if (!a || a.state === 'gone') { const s = freeSpot(x, z, 0.9); a = newAlly('titan', { x: s.x, z: s.z, h: o.h }); addCommonApi(a); addTitanApi(a); allies.titan = a; list.splice(list.indexOf(a), 1); list.unshift(a); }
      else { endTask(a); a.queue.length = 0; a.act = null; a.cmd = null; if (a.state !== 'act') { a.state = 'act'; a.ent.alive = true; a.scriptDown = false; } const s = freeSpot(x, z, 0.9); teleport(a, s.x, s.z, o.h); }
      a.mode = MODES[o.mode] && o.mode !== 'down' ? o.mode : 'idle'; a.hidden = !!o.hidden;
      if (a.rig.deployCannon) a.rig.deployCannon(1);
      if (a.rig.setVisor) { a.data.visor = a.data.visorT = o.visor ? 1 : 0; a.rig.setVisor(a.data.visor); }
      if (o.mode === 'down') a.down();
      place(a, 0); return a;
    }
    function assemble(ids, onEach, onDone, o) {
      ids = (ids || []).slice(); o = o || {};
      const w = ctx.world, pts = (w && w.points && w.points.alliesPortals) || [], h = hero();
      let n = 0, slot = 0; const total = ids.length; if (!total) { if (onDone) later(0, () => onDone(list)); return; }
      const fin1 = (id, al) => { if (onEach && al) { try { onEach(id, al); } catch (err) { console.error(err); } } if (++n === total && onDone) { try { onDone(list); } catch (err) { console.error(err); } } };
      ids.forEach((id, i) => later(i * (o.gap || 1.1), () => {
        let p = null;
        if (id === 'giant' || id === 'big') {   // the Big One comes through behind the arc
          if (pts.length) { let cx = 0, cz = 0; for (const q of pts) { cx += q.x; cz += q.z; } cx /= pts.length; cz /= pts.length; const hx = h ? h.x : 0, hz = h ? h.z : 0, d = hyp2(cx - hx, cz - hz) || 1; p = { x: cx + (cx - hx) / d * 6, z: cz + (cz - hz) / d * 6, h: Math.atan2(hx - cx, hz - cz) }; }
        } else p = pts.length ? pts[slot++ % pts.length] : null;
        const al = summon(id, p ? { x: p.x, z: p.z, h: p.h } : null, (a2) => fin1(id, a2));
        if (al && al.data.arrive && onEach) al.data.arrive.quiet = true;   // the caller voices the arrivals
        if (!al) fin1(id, null);
      }));
    }
    function setModeAll(m, o) {
      if (!MODES[m] || m === 'down') { if (m === 'down') for (const a of list) if (a.kind === 'titan' || !(o && o.titan === false)) a.down(); return allies; }
      if (m !== 'script' || !(o && o.keep)) allies.mode = m;
      for (const a of list) { if (o && o.titan === false && a.kind === 'titan') continue; if (a.state === 'act' || a.state === 'downed' || a.state === 'rise') a.setMode(m); else a.mode = m; }
      return allies;
    }
    function channelAll(on, tg, o) {   // staggered: the streams join one after another
      let i = 0; for (const a of list) { const d = o && o.delay !== undefined ? o.delay : (a.kind === 'titan' ? 0 : 0.15 + 0.13 * i++); channelOne(a, on, tg, { dps: o && o.dps, delay: d, ceo: o && o.ceo }); }
      return allies;
    }
    // the line-up of team.jpg: everybody on world.points.heroLine.spots facing the camera
    const LINE_ORDER = ['astro', 'blaze', 'king', 'hero', 'titan', 'striker', 'captain'];   // Ido and Titan in the middle
    const LINE_POSE = { titan: ['idle', 1], king: ['victory', 0.3], striker: ['idle', 1], captain: ['idle', 1], blaze: ['idle', 1], astro: ['idle', 1], ceo: ['phone', 1], giant: ['idle', 1] };
    function lineup(onDone, o) {
      o = o || {}; const w = ctx.world, HL = w && w.points && w.points.heroLine, h = hero(), withHero = o.hero !== false && !!h;
      let spots = HL && HL.spots && HL.spots.length ? HL.spots.slice().sort((p, q) => p.x - q.x) : null;
      if (!spots) { const c = h || { x: 0, z: 37, h: 0 }; spots = []; for (let i = 0; i < 7; i++) spots.push({ x: c.x - 5.1 + i * 1.7, z: c.z, h: 0 }); }
      const names = LINE_ORDER.filter((n) => (n === 'hero' ? withHero : !!get(n)));
      for (const a of list) if (names.indexOf(a.id) < 0 && a.id !== 'giant' && a.id !== 'ceo' && a.state !== 'leave') names.push(a.id);
      const N = Math.min(names.length, spots.length), first = Math.max(0, Math.floor((spots.length - N) / 2));
      const cam = HL && HL.cam, cx = spots.reduce((s, p) => s + p.x, 0) / spots.length, cz = spots.reduce((s, p) => s + p.z, 0) / spots.length;
      let bx = 0, bz = -1; if (cam) { const d = hyp2(cx - cam.x, cz - cam.z) || 1; bx = (cx - cam.x) / d; bz = (cz - cam.z) / d; }
      const st = { pending: 0, t: 0, timeout: o.timeout || 9, onDone, members: [] }; lineState = st;
      const put = (a, x, z, hh, pose) => {
        if (!a || a.state === 'gone' || a.state === 'leave') return;
        if (a.state === 'downed' || a.state === 'rise') { a.state = 'act'; a.ent.alive = true; a.scriptDown = false; }
        endTask(a); a.queue.length = 0; a.act = null; a.setMode('script'); a.setPose(null);
        const done = () => { a.faceTo = { x: a.x + Math.sin(hh) * 30, z: a.z + Math.cos(hh) * 30 }; a.wface = hh; a.h = Number.isFinite(hh) ? hh : a.h; if (pose) a.setPose(pose[0], pose[1]); st.pending--; };
        st.members.push({ a, x, z, h: hh, done }); st.pending++;
        // far away (or still arriving): straight to the spot; near: walk there
        if (o.instant || a.state === 'arrive' || hyp2(x - a.x, z - a.z) > (o.walk || 18)) { teleport(a, x, z, hh, gy(x, z)); if (a.state === 'arrive') { const pt = a.data.portal; if (pt) pt.close(0.3); a.data.portal = null; a.state = 'act'; a.ent.alive = true; a.hidden = false; a.scale = 1; } done(); }
        else a.goTo(x, z, { fly: false, speed: a.K.run, arrive: 0.3, h: hh, onArrive: done });
      };
      for (let i = 0; i < N; i++) {
        const sp = spots[first + i], nm = names[i], hh = Number.isFinite(sp.h) ? sp.h : (cam ? Math.atan2(cam.x - sp.x, cam.z - sp.z) : 0);
        if (nm === 'hero') { try { h.teleport(sp.x, sp.z, hh); if (h.look) h.look(hh, 0); } catch (err) { console.error(err); } continue; }
        put(get(nm), sp.x, sp.z, hh, LINE_POSE[nm] || ['idle', 1]);
      }
      const last = spots[first + N - 1] || spots[spots.length - 1], prev = spots[first + N - 2] || spots[0];
      const g = get('giant'); if (g) { const ih = names.indexOf('hero'), it = names.indexOf('titan'), sa = spots[first + (ih >= 0 ? ih : 0)] || spots[0], sb = spots[first + (it >= 0 ? it : ih >= 0 ? ih : 0)] || sa; const gx = (sa.x + sb.x) / 2 + bx * 5.2, gz = (sa.z + sb.z) / 2 + bz * 5.2; put(g, gx, gz, cam ? Math.atan2(cam.x - gx, cam.z - gz) : 0, LINE_POSE.giant); }
      const c = get('ceo'); if (c) { const ex = last.x + (last.x - prev.x) * 1.1 - bx * 0.6, ez = last.z + (last.z - prev.z) * 1.1 - bz * 0.6; put(c, ex, ez, cam ? Math.atan2(cam.x - ex, cam.z - ez) : 0, LINE_POSE.ceo); }
      if (!st.pending) { lineState = null; if (onDone) later(0, () => onDone(list)); }
      return allies;
    }
    function updLine(dt) {
      const st = lineState; if (!st) return; st.t += dt;
      if (st.pending <= 0 || st.t > st.timeout) {
        if (st.pending > 0) for (const m of st.members) if (m.a.cmd && m.a.cmd.onArrive === m.done) { m.a.cmd = null; teleport(m.a, m.x, m.z, m.h); m.done(); }
        lineState = null; if (st.onDone) { try { st.onDone(list); } catch (err) { console.error(err); } }
      }
    }
    function dismiss(onDone, o) {
      o = o || {}; const who = list.filter((a) => (o.titan || a.kind !== 'titan') && a.state !== 'gone' && a.state !== 'leave' && (!o.ids || o.ids.indexOf(a.id) >= 0));
      if (!who.length) { if (onDone) later(0, () => onDone()); return allies; }
      let n = 0; who.forEach((a, i) => later(i * (o.gap || 0.55), () => leave(a, () => { if (++n === who.length && onDone) { try { onDone(); } catch (err) { console.error(err); } } }, o.to)));
      return allies;
    }

    /* ================================================================ THE BIG ONE (a 4.6 m mech, one more Ido in the cockpit) ================================================================ */
    function makeGiant() {
      const g = new T.Group(); g.name = 'ma-giant'; const own = [];
      // few draw calls: every part of one limb is merged per material (metal plates carry their colour per vertex)
      const mMetal = new T.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, metalness: 0.72, roughness: 0.38 }); mMetal.userData.lin = true; own.push(mMetal);
      const mGlow = new T.MeshBasicMaterial({ color: 0xffffff }); own.push(mGlow);
      const mGlass = new T.MeshStandardMaterial({ color: 0x2a4a5c, metalness: 0, roughness: 0.08, transparent: true, opacity: 0.22, depthWrite: false }); own.push(mGlass);
      const mHull = 0x5d6776, mDark = 0x252a32, mTrim = 0xbac3cd;
      const piv = (x, y, z, parent) => { const o = new T.Object3D(); o.position.set(x, y, z); parent.add(o); return o; };
      const bins = new Map(), MX = new T.Matrix4(), EU = new T.Euler(), CC = new T.Color();
      const put = (geo, col, x, y, z, parent, rx, ry, rz) => {
        geo.deleteAttribute('uv');
        MX.makeRotationFromEuler(EU.set(rx || 0, ry || 0, rz || 0)); MX.setPosition(x, y, z); geo.applyMatrix4(MX);
        const mat = typeof col === 'number' ? mMetal : col;
        if (mat === mMetal) { CC.set(col).convertSRGBToLinear(); const n = geo.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = CC.r; a[i * 3 + 1] = CC.g; a[i * 3 + 2] = CC.b; } geo.setAttribute('color', new T.BufferAttribute(a, 3)); }
        const key = parent.uuid + mat.uuid; let b = bins.get(key); if (!b) bins.set(key, b = { parent, mat, geos: [] }); b.geos.push(geo);
      };
      const box = (w, h, d, col, x, y, z, parent, rx, ry, rz) => put(new T.BoxGeometry(w, h, d), col, x, y, z, parent, rx, ry, rz);
      const cyl = (r0, r1, h, col, x, y, z, parent, rx, rz) => put(new T.CylinderGeometry(r0, r1, h, 10), col, x, y, z, parent, rx, 0, rz);
      const merge = (list, colors) => {
        let nv = 0, ni = 0; for (const q of list) { nv += q.attributes.position.count; ni += q.index ? q.index.count : q.attributes.position.count; }
        const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = colors ? new Float32Array(nv * 3) : null, idx = new Uint16Array(ni); let vo = 0, io = 0;
        for (const q of list) {
          const pa = q.attributes.position, n = pa.count; pos.set(pa.array.subarray(0, n * 3), vo * 3); nor.set(q.attributes.normal.array.subarray(0, n * 3), vo * 3); if (col) col.set(q.attributes.color.array.subarray(0, n * 3), vo * 3);
          if (q.index) { const ia = q.index.array; for (let i = 0; i < q.index.count; i++) idx[io++] = ia[i] + vo; } else for (let i = 0; i < n; i++) idx[io++] = vo + i;
          vo += n; q.dispose();
        }
        const m = new T.BufferGeometry(); m.setAttribute('position', new T.BufferAttribute(pos, 3)); m.setAttribute('normal', new T.BufferAttribute(nor, 3)); if (col) m.setAttribute('color', new T.BufferAttribute(col, 3));
        m.setIndex(new T.BufferAttribute(idx, 1)); m.computeBoundingSphere(); return m;
      };
      const B = {};
      B.hips = piv(0, 2.05, 0, g);
      box(1.5, 0.55, 1.0, mDark, 0, 0, 0, B.hips); box(1.1, 0.35, 0.3, mTrim, 0, -0.05, 0.5, B.hips);
      B.spine = piv(0, 0.25, 0, B.hips);
      // the torso with a cockpit niche in front: the pilot sits behind the glass
      box(2.3, 1.5, 1.2, mHull, 0, 1.0, -0.22, B.spine); box(0.58, 1.5, 0.42, mHull, 0.86, 1.0, 0.56, B.spine); box(0.58, 1.5, 0.42, mHull, -0.86, 1.0, 0.56, B.spine);
      box(2.55, 0.5, 1.72, mHull, 0, 1.8, -0.05, B.spine); box(1.7, 0.62, 1.3, mDark, 0, 0.22, 0, B.spine);
      box(1.15, 1.0, 0.08, mDark, 0, 1.05, 0.42, B.spine); box(1.34, 0.12, 0.42, mTrim, 0, 1.6, 0.62, B.spine); box(1.34, 0.12, 0.42, mTrim, 0, 0.5, 0.62, B.spine);
      box(0.9, 0.05, 0.05, mGlow, 0, 0.6, 0.5, B.spine);
      box(1.12, 0.98, 0.04, mGlass, 0, 1.05, 0.8, B.spine);
      box(0.07, 1.15, 0.06, mGlow, 1.12, 1.0, 0.74, B.spine); box(0.07, 1.15, 0.06, mGlow, -1.12, 1.0, 0.74, B.spine); box(1.9, 0.06, 0.06, mGlow, 0, 2.06, 0.82, B.spine);
      box(0.9, 0.36, 1.0, mDark, 0.98, 2.2, -0.4, B.spine); box(0.9, 0.36, 1.0, mDark, -0.98, 2.2, -0.4, B.spine);
      box(0.7, 0.06, 0.06, mGlow, 0.98, 2.2, 0.11, B.spine); box(0.7, 0.06, 0.06, mGlow, -0.98, 2.2, 0.11, B.spine);
      B.head = piv(0, 2.12, 0.05, B.spine); box(0.72, 0.4, 0.66, mDark, 0, 0.2, 0, B.head); box(0.6, 0.1, 0.05, mGlow, 0, 0.24, 0.34, B.head);
      for (const s of [1, -1]) {
        const arm = B[s > 0 ? 'armL' : 'armR'] = piv(s * 1.48, 1.55, 0, B.spine);
        box(1.0, 0.72, 1.1, mHull, s * 0.14, 0.18, 0, arm); box(1.06, 0.12, 1.16, mTrim, s * 0.14, -0.12, 0, arm);
        cyl(0.27, 0.24, 1.0, mDark, 0, -0.62, 0, arm);
        const el = B[s > 0 ? 'elbowL' : 'elbowR'] = piv(0, -1.15, 0, arm);
        box(0.72, 1.0, 0.78, mHull, 0, -0.48, 0.04, el); box(0.8, 0.62, 0.8, mDark, 0, -1.22, 0.06, el); box(0.62, 0.08, 0.06, mGlow, 0, -1.12, 0.47, el);
        B[s > 0 ? 'handL' : 'handR'] = piv(0, -1.3, 0.1, el);
        const leg = B[s > 0 ? 'legL' : 'legR'] = piv(s * 0.62, -0.05, 0, B.hips);
        box(0.64, 1.0, 0.72, mDark, 0, -0.48, 0, leg);
        const kn = B[s > 0 ? 'kneeL' : 'kneeR'] = piv(0, -0.98, 0, leg);
        box(0.78, 0.95, 0.88, mHull, 0, -0.5, 0.02, kn); box(0.52, 0.42, 0.2, mTrim, 0, -0.06, 0.44, kn); box(0.5, 0.06, 0.06, mGlow, 0, -0.42, 0.47, kn);
        box(0.88, 0.24, 1.38, mDark, 0, -1.0, 0.2, kn);
        B[s > 0 ? 'footL' : 'footR'] = piv(0, -1.1, 0.2, kn);
      }
      const anchors = { chest: piv(0, 1.06, 0.95, B.spine), head: piv(0, 0.3, 0.4, B.head), podL: piv(0.98, 2.42, 0.1, B.spine), podR: piv(-0.98, 2.42, 0.1, B.spine), handL: B.handL, handR: B.handR, footL: B.footL, footR: B.footR };
      for (const b of bins.values()) { const geo = merge(b.geos, b.mat === mMetal); own.push(geo); const mesh = new T.Mesh(geo, b.mat); if (b.mat === mGlass) mesh.renderOrder = 4; b.parent.add(mesh); }
      bins.clear();
      if (H.linearize) H.linearize(g);
      const glowBase = new T.Color(0x9fe8ff).convertSRGBToLinear(); mGlow.color.copy(glowBase).multiplyScalar(2.6); mGlow.userData.lin = true;
      // the pilot: one more Ido, small, at the controls
      let pilot = null;
      try { if (window.HModels && HModels.person) { pilot = HModels.person('ido', { outfit: 'white' }); pilot.group.scale.setScalar(0.5); pilot.group.position.set(0, 0.58, 0.58); B.spine.add(pilot.group); if (pilot.shadow) pilot.shadow.visible = false; pilot.setPose('drive', 0, 1); } } catch (err) { pilot = null; }
      let shadow = null; try { shadow = H.addBlob(g, 3.4, 3.4); if (shadow && shadow.geometry) own.push(shadow.geometry); } catch (err) { shadow = null; }
      const R = (o, x, y, z) => o.rotation.set(x, y || 0, z || 0);
      const rig = {
        group: g, giant: true, height: 4.6, shadow, bones: B, anchors, jets: {}, pilot,
        glow(k) { mGlow.color.copy(glowBase).multiplyScalar(2.6 * (k === undefined ? 1 : k)); return rig; },
        update(t) { if (pilot) { pilot.group.rotation.y = Math.sin(t * 0.7) * 0.12; } },
        dispose() { for (const o of own) o.dispose(); if (pilot && pilot.dispose) pilot.dispose(); },
        setPose(name, t, k) {
          t = t || 0; k = k === undefined ? 1 : k;
          for (const n of ['hips', 'spine', 'head', 'armL', 'armR', 'elbowL', 'elbowR', 'legL', 'legR', 'kneeL', 'kneeR']) B[n].rotation.set(0, 0, 0);
          B.hips.position.y = 2.05;
          R(B.armL, 0.05, 0, 0.14); R(B.armR, 0.05, 0, -0.14); R(B.elbowL, -0.3); R(B.elbowR, -0.3);
          const kneel = (a) => {   // a 0 standing .. 1 on its knees, slumped
            B.hips.position.y = 2.05 - 0.75 * a; R(B.legL, -0.35 * a); R(B.legR, -0.25 * a); R(B.kneeL, 1.75 * a); R(B.kneeR, 1.65 * a);
            B.spine.rotation.x = 0.45 * a; B.head.rotation.x = 0.3 * a; R(B.armL, -0.35 * a, 0, 0.14); R(B.armR, -0.3 * a, 0, -0.14);
          };
          if (name === 'walk' || name === 'run') {
            const ph = t * 6.5, s = Math.sin(ph), c = Math.cos(ph), amp = (name === 'run' ? 0.55 : 0.42) * Math.min(1.2, k);
            R(B.legL, -s * amp); R(B.legR, s * amp); R(B.kneeL, Math.max(0, c) * amp * 1.4); R(B.kneeR, Math.max(0, -c) * amp * 1.4);
            R(B.armL, s * 0.32 * amp / 0.42, 0, 0.14); R(B.armR, -s * 0.32 * amp / 0.42, 0, -0.14);
            B.hips.position.y = 2.05 - Math.abs(c) * 0.1 * amp / 0.42; B.spine.rotation.y = s * 0.09; B.spine.rotation.x = 0.06;
          } else if (name === 'stomp') {
            const up = k < 0.55 ? smooth(k / 0.55) : 1 - smooth((k - 0.55) / 0.12);
            R(B.legR, -0.95 * up); R(B.kneeR, 1.1 * up); R(B.armL, -0.5 * up, 0, 0.5 * up + 0.14); R(B.armR, -0.5 * up, 0, -0.5 * up - 0.14); R(B.elbowL, -1.2 * up); R(B.elbowR, -1.2 * up);
            B.spine.rotation.x = -0.12 * up + (k > 0.55 ? 0.18 * (1 - smooth((k - 0.55) / 0.45)) : 0);
          } else if (name === 'swat') {
            const w = k < 0.4 ? smooth(k / 0.4) : 1, s2 = k < 0.4 ? 0 : smooth((k - 0.4) / 0.25);
            R(B.armR, 0.7 * w - 2.4 * s2, 0, -0.14 - 0.6 * w + 0.4 * s2); R(B.elbowR, -0.4); B.spine.rotation.y = -0.5 * w + 0.95 * s2;
          } else if (name === 'aim2' || name === 'cast') { R(B.armL, -1.45, 0, 0.12); R(B.armR, -1.45, 0, -0.12); R(B.elbowL, 0); R(B.elbowR, 0); B.spine.rotation.x = -0.05; }
          else if (name === 'victory') { R(B.armL, 0, 0, 0.14 + 2.3 * k); R(B.armR, 0, 0, -0.14 - 2.3 * k); R(B.elbowL, -0.25); R(B.elbowR, -0.25); B.head.rotation.x = -0.12 * k; }
          else if (name === 'salute') { R(B.armR, -1.35 * k, 0, -0.14 - 0.35 * k); R(B.elbowR, -1.7 * k); }
          else if (name === 'down') kneel(1 - 0.35 * k);
          else if (name === 'land3') kneel(1 - k);
          else if (name === 'hurt') { B.spine.rotation.x = -0.22 * Math.min(1, k); B.head.rotation.x = -0.2 * Math.min(1, k); }
          else if (name === 'jump' || name === 'hover') { R(B.legL, -0.5); R(B.kneeL, 0.9); R(B.legR, -0.2); R(B.kneeR, 0.5); R(B.armL, 0, 0, 0.5); R(B.armR, 0, 0, -0.5); }
          else { const b = Math.sin(t * 1.6) * 0.025; B.spine.rotation.x = b; B.head.rotation.y = Math.sin(t * 0.37) * 0.25; }
          return rig;
        },
      };
      rig.setPose('idle', 0, 1);
      return rig;
    }
    ATK.giant = (a, e) => {
      const dh = hyp2(e.x - a.x, e.z - a.z), air = e.y - gy(e.x, e.z);
      if (e.kind === 'walker' && dh < 7.5) startAct(a, { pose: 'stomp', dur: 1.0, rel: 0.62, stop: true, cd: 2.4, e, fire: FIRE.stomp });
      else if (air < 9 && air > 2 && dh < 8.5 && e.kind === 'scout') startAct(a, { pose: 'swat', dur: 0.85, rel: 0.52, stop: true, cd: 2.0, e, fire: FIRE.swat });
      else if (dh < (e.kind === 'pod' ? 300 : 75)) startAct(a, { pose: null, dur: 0.6, rel: 99, cd: 3.2, e, n: 0, tick: FIRE.salvo });
      if (a.act && a.act.pose && Math.random() < 0.3) bark(a, 'atk');
    };
    FIRE.stomp = (a) => {
      const m = muzzle(a, 'footR'), g = gy(m.x, m.z);
      F('explode', m.x, g + 0.2, m.z, { power: 1.1, color: 0x9fe8ff, dmg: 42 * dmgK(a), team: 'bad', radius: 6.5, owner: a.ent, smoke: false, debris: 'stone', flash: false, quiet: true });
      F('ring', m.x, g + 0.1, m.z, { radius: 7.5, color: 0x9fe8ff, dur: 0.55 }); F('dust', m.x, g + 0.1, m.z, { size: 2, n: 12 }); F('shake', 0.35);
      snd('stomp', 'land', m.x, g, m.z, 1, 0.5);
    };
    FIRE.swat = (a, act) => {
      const e = act.e; if (!validTarget(e) || hyp2(e.x - a.x, e.z - a.z) > 10) return;
      ctx.hurt(e, 45 * dmgK(a), { kind: 'swat', src: a.ent, x: e.x, y: e.y, z: e.z });
      if (e.alive && Number.isFinite(e.vx)) { const d = hyp2(e.x - a.x, e.z - a.z) || 1; e.vx += (e.x - a.x) / d * 18; e.vz += (e.z - a.z) / d * 18; e.vy = (e.vy || 0) + 6; }
      F('impact', e.x, e.y, e.z, { color: 0x9fe8ff, size: 2.4 }); F('shake', 0.2); snd('impact', 'impact', e.x, e.y, e.z, 0.8, 0.6);
    };
    FIRE.salvo = (a, act) => {
      const e = act.e; if (!validTarget(e)) { act.t = act.dur; return; }
      if (act.n < 2 && act.t >= 0.08 + act.n * 0.22) {
        const m = muzzle(a, act.n ? 'podR' : 'podL'); act.n++;
        F('shoot', { x: m.x, y: m.y, z: m.z, dx: Math.sin(a.h) * 0.3, dy: 1, dz: Math.cos(a.h) * 0.3, speed: 16, accel: 55, maxSpeed: e.kind === 'pod' ? 70 : 50, kind: 'missile', homing: e, turn: 4.2, arm: 0.22, team: 'good', dmg: 16 * dmgK(a), splash: 3, life: e.kind === 'pod' ? 9 : 5, owner: a.ent });
        snd('missileFire', 'whoosh', m.x, m.y, m.z, 0.5, 0.8);
      }
    };

    /* ================================================================ frame, teardown, the public object ================================================================ */
    let lineState = null; const timers = [], hudArr = [];
    function later(dt, fn) { timers.push({ t: time + Math.max(0, dt || 0), fn }); }
    const RANGE = {
      king: (a, e) => (e.kind === 'walker' ? 7 : e.y - gy(e.x, e.z) > 4 ? 13 : 9),
      striker: () => 18, captain: (a, e) => (e.kind === 'pod' || e.kind === 'core' ? 30 : 14), blaze: () => 8.5, astro: () => 17,
      giant: (a, e) => (e.kind === 'walker' ? 4.5 : e.kind === 'scout' && e.y - gy(e.x, e.z) < 9 ? 6 : 15),
    };
    killOff = ctx.on('kill', (e, info) => {
      const s = info && info.src; if (disposed || !e || e.team !== 'bad' || !s || !s.ally) return;
      const a = s.ally; if (list.indexOf(a) >= 0 && a.state === 'act' && Math.random() < (a.kind === 'titan' ? 0.25 : 0.35)) bark(a, 'kill');
    });
    const downOff = ctx.on('heroDown', () => { if (!disposed && allies.autoRevive && allies.titan && allies.titan.state === 'act') later(1.2, () => { const tt = allies.titan; if (tt && !disposed) tt.revive(); }); });
    function syncHud() {
      const hud = ctx.hud; if (!allies.hudSync || !hud || !hud.allies) return;
      hudArr.length = 0;
      for (const a of list) {
        if (a.state === 'gone' || a.state === 'leave' || a.hidden && a.state !== 'arrive') continue;
        const o = a.hudO || (a.hudO = { id: a.who, hp: 1, down: false }); o.hp = clamp(a.ent.hp / a.ent.maxHp, 0, 1); o.down = a.state === 'downed' || a.state === 'rise'; hudArr.push(o);
      }
      try { hud.allies(hudArr); } catch (err) { /* hud optional */ }
    }
    function update(dt) {
      if (disposed || !(dt > 0)) return;
      dt = Math.min(dt, 0.05); time += dt;
      hookSwarm();
      for (let i = timers.length - 1; i >= 0; i--) if (timers[i].t <= time) { const tm = timers[i]; timers.splice(i, 1); try { tm.fn(); } catch (err) { console.error(err); } }
      for (let i = list.length - 1; i >= 0; i--) { const a = list[i]; if (!a) continue; try { updAlly(a, dt); } catch (err) { console.error(err); a.task = null; a.act = null; a.cmd = null; } }
      updPods(dt); updCells(dt); updWaves(dt); updHolds(dt); updLine(dt);
      hudT -= dt; if (hudT <= 0) { hudT = 0.25; syncHud(); }
    }
    function dispose() {
      if (disposed) return;
      for (let i = list.length - 1; i >= 0; i--) removeAlly(list[i]);
      disposed = true;
      for (const p of pods) { p.handle.end(); p.trail.end(); } pods.length = 0;
      for (const c of cells) c.handle.end(); cells.length = 0;
      for (let i = holds.length - 1; i >= 0; i--) releaseHold(holds[i], false);
      waves.length = 0; timers.length = 0; lineState = null;
      if (swarmHooked && swarmHooked.__maOrig) { swarmHooked.update = swarmHooked.__maOrig; delete swarmHooked.__maOrig; } swarmHooked = null;
      if (killOff) ctx.off('kill', killOff); ctx.off('heroDown', downOff);
      try { if (ctx.hud && ctx.hud.allies && allies.hudSync) ctx.hud.allies([]); } catch (err) { /* gone */ }
      allies.titan = null;
    }
    const allies = {
      list, titan: null, mode: 'fight', barks: true, hudSync: false, autoRevive: false, tune: TUNE,
      get time() { return time; }, get disposed() { return disposed; },
      spawnTitan, summon, assemble, get, lineup, dismiss,
      setMode: setModeAll, channel: channelAll,
      remove(id) { const a = typeof id === 'object' ? id : get(id); if (a) removeAlly(a); return allies; },
      clear(withTitan) { for (let i = list.length - 1; i >= 0; i--) if (withTitan || list[i].kind !== 'titan') removeAlly(list[i]); return allies; },
      hudList() { syncHud(); return hudArr.slice(); },
      update, dispose,
    };
    return allies;
  }

  const MAllies = {
    cur: null, TUNE, KIND, IDS,
    init(ctx) { if (this.cur) { try { this.cur.dispose(); } catch (err) { console.error(err); } } const a = makeAllies(ctx); this.cur = a; ctx.allies = a; return a; },
    stop() { if (this.cur) { try { this.cur.dispose(); } catch (err) { console.error(err); } this.cur = null; } },
  };
  window.MAllies = MAllies;
})();
/* API (exact; details and tests in the allies REPORT):
   allies = MAllies.init(ctx)            list, titan, mode ('fight' = default for arrivals), barks, hudSync (false), autoRevive (false), tune
     spawnTitan({ x, z, h, mode = 'idle', hidden, visor })                  -> titan (re-places the existing one)
     summon(id, { x, z, h, mode }, onArrive(ally))                          -> ally   id: king striker captain blaze astro ceo giant ('big')
     assemble(ids, onEach(id, ally), onDone(list), { gap })                 staggered at world.points.alliesPortals; onEach = caller voices them
     get(id) · setMode(m, { titan: false }) · channel(on, target, { dps, delay }) · lineup(onDone, { hero, instant, walk, timeout })
     dismiss(onDone, { titan, ids, gap, to }) · remove(id) · clear(withTitan) · hudList() · update(dt) · dispose()
   ally: id kind rig ent x y(feet) z h fly mode state target hp maxHp alive · setMode goTo(x, z, { fly, speed, y, alt, arrive, h, onArrive })
     stop face(x, z)|face(null) setPose(name|null, k) teleport(x, z, h, y) guard(x, z) say(type) channel(on, target, o) down(onDone) up()
   titan: + power, landAt(x, z, onDone, { h, from, time, hold, rise, dmg, onImpact }), setVisor(open), give(id, onCaught), dropCell('hp'|'energy'),
     shieldHero(dur, { invuln }), revive(onDone, { hp })
   events: ctx.emit('ally', id, 'arrive'|'leave'|'down'|'up'|'land'|'caught'|'cell'|'revive'|'repair', x) */
