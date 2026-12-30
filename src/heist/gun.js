/* HGun — chapter 3, mission 4 "LOS ANGELES": the combat core (section A1 of LA_SPEC.md).
   The third-person shooter every ground battle uses. HGun owns actors (movement, collision, AI), weapons, damage, effects,
   the camera, input, the combat HUD and the squad; an ARENA module owns the place, the script and the lines.
   Everything is invented (weapon names, factions). Units metres, y up, people face +z; heading h: 0 = +z, +PI/2 = +x.
   ONE hand-edited file: the scratch parts it was first put together from are stale (never rebuild from them).

   ---- THE API AS BUILT (every difference from A1 is marked DIFF) ----
   SPACE  sp = HGun.space()
     sp.bounds(x0, z0, x1, z1, { yMin = -3, yMax, ground = true })   sp.box(x0, z0, x1, z1, { y0 = 0, h = 3, cover: 'low'|'high'|null,
     mat, see = false, shoot = false, breakable: hp|0, tag }) -> solid   sp.circle(x, z, r, opts)   sp.floor(x0, z0, x1, z1, y0, y1 = y0, ax,
     { mat, thick = 0.3, tag })   sp.edge(x0, z0, x1, z1, y, { open: true })   sp.link(ax, az, ay, bx, bz, by, { kind: 'ladder'|'vault'|'drop',
     both })   sp.done()   sp.set(tag, on)   sp.tagged(tag)   sp.info()
     queries: sp.ground(x, z, y) -> number|null   sp.sees(a, b)   sp.ray(from, to | dir, { max, mode: 'shot'|'sight'|'all', actors = true,
     ignore }) -> { t, x, y, z, nx, ny, nz, mat, tag, actor, target, part, floor } | null (the hit object is from a ring of 8: copy what you keep)
     sp.path(a, b) -> [{ x, y, z, link }] | null: the way points AFTER the start (1 point = walk straight there); when b cannot be
     reached it ends at the nearest reachable node (DIFF: not null), so compare the last point with b.   Points are [x, y, z] or { x, y, z }.
     63 points at most (a longer way ends early: ask again from its end).
     ROUTES  sp.done() also cuts the walkable nodes into sectors (8 x 8 cells, per level); a search is a weighted A* (x 1.5) led
     by a flood of the sector graph from the goal, so a way across levels (ramps, links) costs about 1 ms instead of a search of the
     whole floor, and may be up to about 5 % longer than the shortest. sp.set(tag, on) and a late box / link rebuild the sectors on
     the next search. Two floors within one step (0.45 m) of each other in a cell are ONE node, the upper (a ramp's foot over a slab).
     BOUNDS  people are kept inside the bounds, except across an sp.edge(..., { open: true }) that lies on them: there they walk
     off and fall like from any open ledge (event `fall`; under yMin a member comes back at his last safe spot with -25 hp and no
     regeneration for 4 s, an enemy dies).
   SESSION  HGun.open(H, { scene, space, look, members: [{ id, rig?, x, z, y?, h, loadout? }], active, allow?, camera?, hud = true,
     onEvent(ev), update(dt, rdt), peace, quality, quiet, drops = 0.22, exposure, grade, bloomTh, noLock }) -> HGun | false
     HGun.close() (rigs go back, H.interior / H.state as they were)   HGun.stop() (idempotent)   HGun.active   HGun.phase
     a member without a rig gets HModels.person(id) (Gefen: HHD.person('gefen') when the HD pack is loaded); setRig / close never
     dispose a rig HGun was given.   camera hints: { dist = 2.85, aimDist = 1.35 }.
   EVENTS  one object { type, ev (= type), id, x, y, z, actor, ...payload } to opts.onEvent, HGun.on(type | '*', fn) -> { remove() }
     and actor.on(type, fn).  fire reload aim weapon grenade melee roll vault cover hit hurt kill dead allDead (tag, also tag null
     = the whole field) down revive wipe pickup zone switch ability mount alert draw break fall arrive use barrel explode
     targetDead armorBreak phase restore close.   kill: { tag, kind, faction, by (a member id | null), head, part }.
   ARENA SIDE  spawn({ kind, x, z, y, h, weapon, ai, hp, armor, path, tag, sleep, rig, opts, faction, hostile, enter, mount, nade, id }) -> actor
     wave(list, { delay, from: [[x, z] | [x, y, z] | { x, y, z, h }], tag, gap = 0.45 })   count(tag?) (alive + still queued)   actors(tag?)
       a list entry with `solo: true` waits while an enemy of its ai role is up (the rest of the wave goes past it): one heavy
       at a time.   hurry(tag, s = 0) shifts the queued waves of tag so the earliest comes in s seconds (a held second wave).
       spawn / list entries take dmgK (x on the enemy's damage; ROLE.dmgK by default: shield 0.6, heavy 0.65).
     ease(k) (0.3..1: x on all enemy damage to the crew until ease(1); the arenas set 0.8 / 0.7 after 2 / 4 wipes of one wave)
     hint(html, secs) | hint(null)   a one-line pill under the objective box (kbd chips; hidden during a wipe) — the arenas'
       "tough? C cover · X ability ..." line after 2 wipes (the story's fail card carries no hint).
     zone(box [x0, z0, x1, z1, y0?, y1?] | { x, z, r, y? }, fn(member), { once, tag }) -> { remove() }
     objective({ title, lines: [string | { t, done, cur }], at: [x, y, z] | null, r } | null)   barrel(x, y, z, { r, dmg, tag })
     pickup('ammo'|'health'|'armor'|'frag'|weapon name, x, y, z, { ttl }) -> { remove() }   mounted({ x, y, z, h, arc, kind = 'MOUNTED'
     | 'MINIGUN', tag, model?, yawPivot?, pitchPivot? })   explode(x, y, z, { r, dmg, by })   setLoadout(id, [names])
     give(id, weapon | 'FRAG' | 'armor' | 'health', ammo) (a NEW weapon: ammo is the total, magazine included: 'SHOFAR', 4 = 1 + 3;
     a weapon he has: ammo is added to the reserve)   freeze(on)   cam(null | { pos, look: [x, y, z] | actor, fov = 50, ease = 0.6 }
     | fn(dt, camera))   say(id | name, text, opts)   setActive(id)   teleport(id | actor, x, z, y, h)   stats()   peace(on)   alert(tag | null)
     use({ x, y, z, r = 1.6, label, hold = 0, once, tag, can(member), onUse(member), bot }) -> { enable(on), remove() }
     target({ obj | box [x0, y0, z0, x1, y1, z1], hp, mat, tag, parts: [{ name, obj | box, hp, mul }], solid, moving, knock, hostile, onHit(part,
     dmg, by), onDead(part) }) -> { hp, dead, remove() }   addMember(m)   removeMember(id)   setRig(id, rig)
     members() -> [{ id, x, y, z, h, hp, down, out, away, ai, actor }]   aimed() -> actor | target | null
     shot(from, to | actor, { by, dmg, tracer }) (the scripted shot)   action({ id, key, label, icon, cooldown, can(), onPress(member,
     aimed) }) -> { enable(on), remove() }   weaponModel(name) -> Object3D   snapshot() / restore(sn?)   setQuality(q)
     actor = { id, kind, tag, x, y, z, h, hp, alive, rig, on(ev, fn), hurt(dmg, by), kill(by), goto(x, z, y, { run }) }
   KINDS  spawn's kind is a cast kind of HModels.LA_KINDS (jackal, tooth, cobra, queen, pilotC, gardener, headGardener ...) or a
     base kind with its look in the name: jackalHeavy, jackalShield, cobraHeavy, cobraShield, cobraSniper, gardenerTac,
     gardenerShield ... (jackal | cobra | gardener + a suffix holding Heavy / Shield / Tac -> the cast's { heavy } / { shield } /
     { tac } look; any other suffix is the plain look; the faction follows the base). Without a suffix the role decides: ai
     'heavy' and 'shield' get those looks. spawn's own opts win over both. The look is dealt by spawn order (seed = n mod
     min(12, HModels.LA_VARIANTS[kind])), so neighbours differ; rigs are pooled per kind + seed + opts. The shield is HGun's prop.
   ADDED (not in A1)  park(on) (only the player's own member stands still, without input; the rest of the field goes on)
     setAway(id, on) (a member who is elsewhere: no control, no AI, not a target)
     hold(id, [x, y, z, h] | null, { fight = false, walk = false }) a member goes to a mark and stays (fight: he still shoots from it;
     walk: no running). A held member and an actor sent with actor.goto() keep WALKING while freeze(true) is on and while the actor
     is asleep: that is how a cutscene moves people. Nobody else moves or shoots in a freeze.
     target option knock: true (default: a solid moving part faster than 4 m/s knocks down and hurts whoever it hits: 30 crew /
     70 enemy) | 'enemy' (the crew is only shoved) | false (everybody is only shoved). A slower mover always just shoves, the
     sleeping and the frozen too, so nobody ends up inside it.
     actors(tag)   propModel(kind)   reviveAll()   quiet(on)   hud(on)   fade(t, k)   debug()   session   current   kit
     sens / sensTouch / invertY / autoFire   W, LOADOUT, ABIL, IDS, MODELS, diff = { dmg, acc, hp }
   TEST HOOKS  T = { fast, bot, god }   goto(phase)   win() (everything hostile dies)   lose() (the crew goes down -> wipe)
     shotCam(name) with q ql front side back hands top wide.   DIFF: A1 gives `shot` to the scripted shot and the conventions give
     `shot(name)` to the camera hook; HGun.shot('name') (a string) is routed to shotCam, HGun.shot(from, to, o) is the scripted shot.
   RULES WORTH KNOWING  no friendly fire from bullets (explosions hurt everybody, the crew included: Dolev's cluster can drop a
     friend who stands in it) · only the player's own bullets get the head multiplier · squad damage x0.55 and a squad bullet
     never takes the kill of a healthy big enemy · armour soaks 75 % of a hit on an enemy (66 % on the crew) until the plate
     breaks (event armorBreak) · a downed member is out after 30 s unless picked up; all down = `wipe` 1.6 s later, and when
     nobody handles it (reviveAll / restore / reviveA) HGun restores the last snapshot itself 3.5 s after that · FAIRNESS
     (mission 4 playtest: a no-cover newcomer was wiped ~25 times in the yard's wave 2): the player's member takes at most 70 % of
     his max health inside any 0.5 s (no single hit, burst or blast downs him from full; falls and scripted damage excepted) ·
     while the player is up, the LAST other member standing cannot go down (left on 1 hp, 0.8 s invulnerable), so Tab always has
     somebody to take over · switching from a downed member to a standing one gives him 1.5 s invulnerability and at least
     half health · a sniper's telegraph (1.35 s, touch 1.7) shows a glint at his scope (additive sprite, 3 at most) and plays
     lockTone, besides the HUD mark and the "sniper!" warning · a blind rush / heavy / shield walks on to where the target was last
     seen (it used to stop at its firing range behind a wall for good) · enemies
     fighting at once are capped by tier (16 / 12 / 8), the rest of a wave waits · touch: 2 attack slots instead of 3, enemy
     accuracy x0.78, damage x0.85, longer telegraphs · the AI and the bot shoot at what they can hit (the head over cover) and
     a cover fighter with no line from his cover pushes in · a `hostile: false` actor turns hostile when weapons come out in
     his sight (peace(false), a shot, the PLAYER's own sprint: a friend running to catch up does not count) or on alert(tag) · crew
     chatter (the gn_bk_* lines) never takes the subtitle from an arena's line: while a line is on or waiting, optional chatter
     is dropped and the calls that matter (down, grenade, sniper, reloading) show as the small bark line instead · mounted kinds are W.MOUNTED and W.MINIGUN, the grenade is W.FRAG.
   THE PLAYER  camera over the RIGHT shoulder by default (V swaps; the bullet leaves from the eye line on the camera's side) ·
     links: a ladder or a drop is taken by pushing into its foot for 0.16 s (a two-way link from either end), a vault link by
     Space while pushing along it; without a link Space vaults any low cover in front, else rolls · C crouches and, against
     cover, sticks to it (fire or aim to pop up) · downed: crawl + pistol; Nehorai's own AI waits 1.8 s before he uses MEDIC.
   THE HUD  desktop: reticle, weapon + ammo + frags in a bottom corner, health + armour + the ability chip bottom-left,
     compass and crew strip top centre, action chips on the right. On touch, and in any window where the stage scales under
     0.75 (#stage.compact), the strip and the compass move to the pause-button side of the stock objective box and (touch)
     the weapon panel and the health bar sit under them, so the objective box, the pause button and the subtitle band stay
     free in both languages; while HGun is open on touch the stage carries the class gn-touch and the subtitle box (the
     kit's .lk-sub too) is 600 px wide at most and sits 6 % left of centre, clear of AIM and USE. Touch buttons: FIRE (hold; drag it to aim), AIM (toggle), reload, weapon, grenade, crouch,
     roll, melee, ability, USE (shown at a use point), AUTO (auto-fire toggle), the crew strip (tap a face).
     #gn-ui is at z-index 3: under the kit's subtitles (#lk-ui 5), the pause screen (5) and the arenas' own layers (4), so the
     scope's black mask never covers a line (desktop or phone).
   THE BOT (T.bot)  fights from cover, reloads, swaps, revives, switches member when down, walks to the objective point and
     uses the use points there (also through links); after 5 stalled seconds it walks off to a nearby point and tries again.
   NOT AS THE SPEC SAYS  open() returns the HGun object (truthy), false when it cannot start; HGun is a core, so it has no
     onDone / result object: stats() is the result and the arena makes its own · win() kills everything hostile, lose() puts
     the crew down (one kind) · of the cast's HModels.LA_POSES HGun uses the five falls (dieBack / dieFront / dieRight / dieLeft by
     where the killing hit came from, dieKnees for half of the head shots) and `stagger` with rig.hitYaw; arms, aim, reload, roll,
     vault and cover are still HGun's own posing (on the 12-bone rigs and the HD Gefen alike; the HD rig keeps the old fall) · a
     body does not fade (the cast's kinds share one material): it lies for 5.2 s, sinks into the floor and is gone at 6.6 s; over
     the tier's body cap (5 / 3 / 2) the oldest sinks at once · open's `hud` is a boolean (an object counts as true) · music and ambience beds are left to the arenas · impact marks are sized by weapon class (the kit's
     decal is the same for all) · the file is one file of about 335 KB (the split into gun.js + gunai.js was not done).
   Stand-alone fallbacks: without HLAKit (fx, say, shader) HGun uses its own particles / decals / subtitle line; without
   HModels.LA_KINDS an enemy kind is a seeded 'civ' rig tinted in its faction's colours (opts are then ignored); without
   HAudio.loop and the new sound names it plays the nearest old ones. */
(function () {
  'use strict';
  if (typeof I18N === 'undefined') return;
  Object.assign(I18N.he, {
    gn_n_yoav: 'יואב', gn_n_hadar: 'הדר', gn_n_ido: 'עידו', gn_n_nehorai: 'נהוראי', gn_n_dolev: 'דולב', gn_n_gefen: 'גפן',
    gn_c_pistol: 'אקדח', gn_c_pistol2: 'זוג אקדחים', gn_c_smg: 'תת־מקלע', gn_c_rifle: 'רובה סער', gn_c_shotgun: 'שוטגאן', gn_c_sniper: 'רובה צלפים', gn_c_lmg: 'מקלע',
    gn_c_gl: 'מטול רימונים', gn_c_rocket: 'מטול רקטות', gn_c_mg: 'מקלע כבד', gn_c_minigun: 'מיניגאן', gn_c_frag: 'רימון',
    gn_reload: 'טוענים…', gn_noAmmo: 'אין תחמושת', gn_low: 'מחסנית כמעט ריקה — R', gn_lowT: 'מחסנית כמעט ריקה', gn_empty: 'ריק! R לטעינה', gn_emptyT: 'ריק! טענו',
    gn_down: 'נפלתם', gn_downSub: 'זחלו למחסה · החברים בדרך · 1–6 להחליף', gn_downSubT: 'זחלו למחסה · החברים בדרך · הקישו על חבר להחליף', gn_out: '{n} מחוץ למשחק עד סוף השלב',
    gn_reviving: 'מרימים את {n}…', gn_p_revive: 'להרים את {n}', gn_p_take: 'לקחת: {w}', gn_p_swap: 'להחליף ל־{w}', gn_p_mount: 'לתפוס את המקלע', gn_p_unmount: 'לעזוב את המקלע', gn_p_hold: '(החזיקו)',
    gn_pk_ammo: '+ תחמושת', gn_pk_health: '+ חיים', gn_pk_armor: '+ שכפ״ץ', gn_pk_frag: '+ רימון', gn_pk_full: 'מלא',
    gn_switchNo: 'לא עכשיו', gn_switchDown: '{n} למטה', gn_switchFar: '{n} לא איתכם כרגע',
    gn_ab_yoav: 'העין', gn_ab_hadar: 'ריתוק', gn_ab_ido: 'פוקוס', gn_ab_gefen: 'הטיפ', gn_ab_nehorai: 'חובש', gn_ab_dolev: 'אופס',
    gn_abd_yoav: 'מסמן אויבים דרך קירות', gn_abd_hadar: 'האויבים מורידים ראש', gn_abd_ido: 'הזמן מאט', gn_abd_gefen: 'מטרה שווה כפול', gn_abd_nehorai: 'מרים ומרפא את כולם', gn_abd_dolev: 'צרור רימונים',
    gn_abNo: 'עוד לא מוכן', gn_tip: 'הטיפ: {n}', gn_tipNone: 'אין על מי לשים כסף',
    gn_help: 'WASD תנועה · עכבר מבט · לחצן שמאלי ירי · ימני כיוון · R טעינה · Q / גלגלת נשק · G רימון · רווח גלגול · C כריעה · Shift ריצה · E פעולה · F מכה · X יכולת · V כתף · 1–6 / Tab החלפה',
    gn_helpT: 'שמאל: תנועה · ימין: מבט · הכפתור האדום יורה (אפשר לגרור אותו) · העיגול מכוון',
    gn_auto: 'ירי אוטומטי', gn_grenade: 'רימון!', gn_sniper: 'צלף!', gn_headshot: 'בראש', gn_wipe: 'כולם למטה',
    gn_t_auto: 'AUTO',
    // the crew's battle chatter (variants split by |)
    gn_b_reload: 'טוען!|מחליף מחסנית!|רגע, טוען!', gn_b_reload_yoav: 'מחליף מחסנית. בדיוק לפי התוכנית.|טוען. תספרו עד שלוש.', gn_b_reload_gefen: 'מישהו יכול לטעון לי? …לא? טוב.|טוען. זה יוצא לי יקר.',
    gn_b_reload_dolev: 'שנייה, נפלה לי המחסנית על הרגל.|טוען! אל תסתכלו.', gn_b_reload_hadar: 'טוען! תחזיקו אותם!|עוד סרט, שנייה!', gn_b_reload_ido: 'טוען, תחפו עליי!|פיט־סטופ!',
    gn_b_kill: 'הלך!|אחד פחות!|ירד!', gn_b_kill_yoav: 'אחד פחות. אני סופר.|כמו בתרשים.', gn_b_kill_hadar: 'הלך!|מי הבא?|תגידו שלום.', gn_b_kill_ido: 'ביי.|נשאר מאחור.|אאוט.',
    gn_b_kill_gefen: 'זה על חשבוני.|תשלחו חשבונית.|מצטער, עסקים.', gn_b_kill_nehorai: 'אמא שלי לא תאמין.|יש!|ירד, ירד!', gn_b_kill_dolev: 'אופס. בכוונה.|אפילו בלי נעליים.|סליחה! לא סליחה.',
    gn_b_hurt: 'חטפתי!|פוגעים בי!|אח!', gn_b_downed: 'אני למטה!|נפלתי, בואו!|חברים… קצת עזרה?', gn_b_downed_gefen: 'אני למטה! החולצה הזאת עלתה אלפיים דולר!', gn_b_downed_dolev: 'נפלתי. הרצפה דווקא נעימה.',
    gn_b_revive: 'קום, קום, יש עבודה.|אני מרים אותך.|על הרגליים, נסיך.', gn_b_revive_nehorai: 'חובש הגיע! קום.|אל תזוז. טוב, עכשיו תזוז.', gn_b_revived: 'תודה, אחי.|חזרתי.|חייב לך בירה.',
    gn_b_grenade: 'רימון! זוזו!|רימון!', gn_b_sniper: 'צלף! תורידו ראש!|יש צלף למעלה!', gn_b_heavy: 'בא אחד גדול!|זה לא בן אדם, זה מקרר!', gn_b_shield: 'מגן! תאגפו אותו!|מגן! מהצד!',
    gn_b_flank: 'מאגפים אותנו!|מהצד, מהצד!', gn_b_ammo: 'נגמרה לי התחמושת!|אני יבש!', gn_b_clear: 'נקי.|שקט… חשוד.|זהו? זה הכול?', gn_b_clear_gefen: 'נקי. מישהו רוצה קפה?', gn_b_clear_hadar: 'נקי! חבל, רק התחממתי.',
    gn_b_ab_yoav: 'רואה את כולם.', gn_b_ab_hadar: 'ראש למטה, חמודים!', gn_b_ab_ido: 'הכול לאט… כמו פקק באיילון.', gn_b_ab_gefen: 'ההוא שם שווה כסף.', gn_b_ab_nehorai: 'כולם לקום! חובש!', gn_b_ab_dolev: 'אופס…',
    // enemy barks per faction
    gn_e_jackal_spot: 'הנה הם!|תפסו אותם!|על הישראלים!', gn_e_jackal_reload: 'טוען!', gn_e_jackal_nade: 'תפוס!|מתנה!', gn_e_jackal_flank: 'אני מהצד!', gn_e_jackal_hurt: 'נפגעתי!', gn_e_jackal_cover: 'תחפו עליי!',
    gn_e_cobra_spot: 'הם פה!|קומה שלנו!|המלכה רוצה אותם!', gn_e_cobra_reload: 'מחסנית!', gn_e_cobra_nade: 'רימון יוצא!', gn_e_cobra_flank: 'סוגר מהצד!', gn_e_cobra_hurt: 'אח!', gn_e_cobra_cover: 'אש חיפוי!',
    gn_e_gardener_spot: 'מגע.|יעד בטווח.|אורחים לא מוזמנים.', gn_e_gardener_reload: 'מחליף.', gn_e_gardener_nade: 'רסס.', gn_e_gardener_flank: 'מאגף.', gn_e_gardener_hurt: 'נפגעתי.', gn_e_gardener_cover: 'מחפה.',
    gn_e_spot: 'הנה הם!', gn_e_reload: 'טוען!', gn_e_nade: 'רימון!', gn_e_flank: 'מהצד!', gn_e_hurt: 'אח!', gn_e_cover: 'חיפוי!', gn_e_push: 'נכנסים בהם!|קדימה, עליהם!|לא מחכים להם!',
    gn_f_jackal: 'תן', gn_f_cobra: 'קוברה', gn_f_gardener: 'גנן', gn_f_enemy: 'אויב',
  });
  Object.assign(I18N.en, {
    gn_n_yoav: 'Yoav', gn_n_hadar: 'Hadar', gn_n_ido: 'Ido', gn_n_nehorai: 'Nehorai', gn_n_dolev: 'Dolev', gn_n_gefen: 'Gefen',
    gn_c_pistol: 'pistol', gn_c_pistol2: 'twin pistols', gn_c_smg: 'SMG', gn_c_rifle: 'carbine', gn_c_shotgun: 'shotgun', gn_c_sniper: 'marksman rifle', gn_c_lmg: 'LMG',
    gn_c_gl: 'grenade launcher', gn_c_rocket: 'rocket launcher', gn_c_mg: 'heavy MG', gn_c_minigun: 'minigun', gn_c_frag: 'frag',
    gn_reload: 'Reloading…', gn_noAmmo: 'No ammo', gn_low: 'Low mag — R', gn_lowT: 'Low mag', gn_empty: 'Empty! R to reload', gn_emptyT: 'Empty! Reload',
    gn_down: "YOU'RE DOWN", gn_downSub: 'Crawl to cover · the crew is coming · 1–6 to switch', gn_downSubT: 'Crawl to cover · the crew is coming · tap a friend to switch', gn_out: '{n} is out until the end of the stage',
    gn_reviving: 'Picking {n} up…', gn_p_revive: 'Pick {n} up', gn_p_take: 'Take: {w}', gn_p_swap: 'Swap for {w}', gn_p_mount: 'Man the gun', gn_p_unmount: 'Leave the gun', gn_p_hold: '(hold)',
    gn_pk_ammo: '+ ammo', gn_pk_health: '+ health', gn_pk_armor: '+ armour', gn_pk_frag: '+ frag', gn_pk_full: 'full',
    gn_switchNo: 'Not now', gn_switchDown: '{n} is down', gn_switchFar: "{n} isn't with you right now",
    gn_ab_yoav: 'THE EYE', gn_ab_hadar: 'SUPPRESS', gn_ab_ido: 'FOCUS', gn_ab_gefen: 'THE TIP', gn_ab_nehorai: 'MEDIC', gn_ab_dolev: 'OOPS',
    gn_abd_yoav: 'Tags enemies through walls', gn_abd_hadar: 'Enemies keep their heads down', gn_abd_ido: 'Time slows down', gn_abd_gefen: 'One target pays double', gn_abd_nehorai: 'Picks everyone up and heals', gn_abd_dolev: 'A cluster of grenades',
    gn_abNo: 'Not ready yet', gn_tip: 'The tip: {n}', gn_tipNone: 'Nobody here is worth the money',
    gn_help: 'WASD move · mouse look · LMB fire · RMB aim · R reload · Q / wheel weapon · G grenade · Space roll · C crouch · Shift sprint · E use · F melee · X ability · V shoulder · 1–6 / Tab switch',
    gn_helpT: 'Left: move · right: look · the red button fires (drag it to aim) · the ring aims',
    gn_auto: 'Auto-fire', gn_grenade: 'GRENADE!', gn_sniper: 'SNIPER!', gn_headshot: 'HEADSHOT', gn_wipe: 'Everybody is down',
    gn_t_auto: 'AUTO',
    gn_b_reload: 'Reloading!|Changing mag!|Hang on, reloading!', gn_b_reload_yoav: 'Changing mag. Exactly as planned.|Reloading. Count to three.', gn_b_reload_gefen: 'Can somebody reload this for me? …No? Fine.|Reloading. This is getting expensive.',
    gn_b_reload_dolev: 'One sec, dropped the mag on my foot.|Reloading! Don\'t look.', gn_b_reload_hadar: 'Reloading! Hold them!|New belt, one sec!', gn_b_reload_ido: 'Reloading, cover me!|Pit stop!',
    gn_b_kill: 'Got him!|One less!|He\'s down!', gn_b_kill_yoav: 'One less. I\'m counting.|Just like the diagram.', gn_b_kill_hadar: 'Gone!|Who\'s next?|Say goodbye.', gn_b_kill_ido: 'Bye.|Left behind.|Out.',
    gn_b_kill_gefen: 'That one\'s on me.|Send me the invoice.|Sorry. Business.', gn_b_kill_nehorai: 'My mom won\'t believe this.|Yes!|Down, down!', gn_b_kill_dolev: 'Oops. On purpose.|Not even wearing shoes.|Sorry! Not sorry.',
    gn_b_hurt: 'I\'m hit!|They\'re on me!|Ow!', gn_b_downed: 'I\'m down!|I fell, come on!|Guys… a little help?', gn_b_downed_gefen: 'I\'m down! This shirt cost two grand!', gn_b_downed_dolev: 'I\'m down. The floor\'s actually nice.',
    gn_b_revive: 'Up, up, there\'s work to do.|I\'ve got you.|On your feet, princess.', gn_b_revive_nehorai: 'Medic\'s here! Get up.|Don\'t move. Okay, now move.', gn_b_revived: 'Thanks, bro.|I\'m back.|I owe you a beer.',
    gn_b_grenade: 'Grenade! Move!|Grenade!', gn_b_sniper: 'Sniper! Heads down!|Sniper up high!', gn_b_heavy: 'Big one coming!|That\'s not a man, that\'s a fridge!', gn_b_shield: 'Shield! Flank him!|Shield! From the side!',
    gn_b_flank: 'They\'re flanking us!|The side, the side!', gn_b_ammo: 'I\'m out of ammo!|I\'m dry!', gn_b_clear: 'Clear.|Quiet… suspicious.|That\'s it? That\'s all?', gn_b_clear_gefen: 'Clear. Anybody want coffee?', gn_b_clear_hadar: 'Clear! Shame, I was just warming up.',
    gn_b_ab_yoav: 'I see all of them.', gn_b_ab_hadar: 'Heads down, sweethearts!', gn_b_ab_ido: 'Everything\'s slow… like rush hour.', gn_b_ab_gefen: 'That one is worth money.', gn_b_ab_nehorai: 'Everybody up! Medic!', gn_b_ab_dolev: 'Oops…',
    gn_e_jackal_spot: 'There they are!|Get them!|On the tourists!', gn_e_jackal_reload: 'Reloading!', gn_e_jackal_nade: 'Catch!|Present for you!', gn_e_jackal_flank: 'Going round!', gn_e_jackal_hurt: 'I\'m hit!', gn_e_jackal_cover: 'Cover me!',
    gn_e_cobra_spot: 'They\'re here!|Our floor!|Queen wants them!', gn_e_cobra_reload: 'Mag!', gn_e_cobra_nade: 'Frag out!', gn_e_cobra_flank: 'Closing the side!', gn_e_cobra_hurt: 'Agh!', gn_e_cobra_cover: 'Covering fire!',
    gn_e_gardener_spot: 'Contact.|Target in range.|Uninvited guests.', gn_e_gardener_reload: 'Changing.', gn_e_gardener_nade: 'Frag.', gn_e_gardener_flank: 'Flanking.', gn_e_gardener_hurt: 'Hit.', gn_e_gardener_cover: 'Covering.',
    gn_e_spot: 'There!', gn_e_reload: 'Reloading!', gn_e_nade: 'Grenade!', gn_e_flank: 'Flank!', gn_e_hurt: 'Agh!', gn_e_cover: 'Cover!', gn_e_push: 'Push them!|Move up!|Not waiting for them!',
    gn_f_jackal: 'Jackal', gn_f_cobra: 'Cobra', gn_f_gardener: 'Gardener', gn_f_enemy: 'Hostile',
  });

  /* ======================================================================= small utils */
  const PI = Math.PI, TAU = PI * 2, DEG = PI / 180;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const wrapA = a => { a = (a + PI) % TAU; if (a < 0) a += TAU; return a - PI; };
  const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
  const dampA = (a, b, k, dt) => a + wrapA(b - a) * (1 - Math.exp(-k * dt));
  const hyp = Math.hypot;
  // deterministic random (gameplay may not depend on wall clock; one stream per session)
  let _rs = 0x2f6e2b1;
  const rnd = () => { _rs = (_rs + 0x6D2B79F5) >>> 0; let t = _rs; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const rr = (a, b) => a + (b - a) * rnd();
  const rpick = arr => arr[(rnd() * arr.length) | 0];
  const tx = (k, p) => { let s = (typeof t === 'function') ? t(k) : undefined; if (s === undefined || s === null) s = k; if (p) for (const n in p) s = s.replace('{' + n + '}', p[n]); return s; };
  const txv = (k, salt) => { const a = tx(k).split('|'); return a[(salt === undefined ? (rnd() * a.length) | 0 : salt % a.length)]; };
  const has = k => { const s = tx(k); return !!s && s !== k; };
  const curLang = () => (typeof LANG !== 'undefined' ? LANG : (document.documentElement.lang || 'he'));

  /* ======================================================================= constants (Shared conventions of the spec) */
  const R_ACT = 0.35, H_STAND = 1.8, EYE_STAND = 1.62, H_CROUCH = 1.1, EYE_CROUCH = 1.0, STEP = 0.45, GRAV = 20, SLAB = 0.3;
  const IDS = ['yoav', 'hadar', 'ido', 'nehorai', 'dolev', 'gefen', 'erez']; // erez: chapter 6
  const ACC = { yoav: '#ffd23f', hadar: '#5cf2a8', ido: '#4da3ff', nehorai: '#ff8a5c', dolev: '#b7e36a', gefen: '#ffc94a', erez: '#e0a15a' };
  const FACTION = { jackal: { col: 0xd9722c, css: '#ff9a4a' }, cobra: { col: 0x39ff6a, css: '#5dff8a' }, gardener: { col: 0xa05cff, css: '#c08cff' }, enemy: { col: 0xff5a5a, css: '#ff6a6a' }, crown: { col: 0xd8dbe6, css: '#e3e6ee' }, diablo: { col: 0xe02432, css: '#ff5a5f' }, kasman: { col: 0xc8b8ff, css: '#d6ccff' }, scorp: { col: 0xe0322f, css: '#ff6a5a' } }; // crown: THE BLACK CROWN (chapter 6)
  const KIND_FACTION = { jackal: 'jackal', tooth: 'jackal', cobra: 'cobra', queen: 'cobra', pilotC: 'cobra', gardener: 'gardener', headGardener: 'gardener', diablo: 'diablo', rico: 'diablo', kasman: 'kasman', scorp: 'scorp', shlomi: 'scorp', lieut: 'scorp' };
  const CAP = { high: { enemies: 16, rigs: 44, corpses: 5, parts: 3000, decals: 256, lights: 4, markers: 28 }, med: { enemies: 12, rigs: 26, corpses: 3, parts: 1500, decals: 128, lights: 2, markers: 20 }, low: { enemies: 8, rigs: 16, corpses: 2, parts: 600, decals: 64, lights: 0, markers: 14 } };

  /* ======================================================================= the weapons (HGun.W)
     dmg per pellet at close range · head = head-shot multiplier · r0..r1 = full damage until r0, down to dmg*min at r1 (m)
     rpm, auto · pellets · spread / aim (half-angle deg from the hip / aiming) · bloom per shot, bloomMax, rec (deg/s back)
     kick [up deg, side deg] per shot, kickRec (1/s) · mag, reserve (-1 = endless), reload (s), rk reload kind · draw (s)
     ads (s to the shoulder), fov (aiming) · move (speed x) · pen: damage kept after going through 0.6 m or less of a material
     proj: a projectile instead of a hit-scan ray · hold: how the rig carries it · ai: enemy / squad fire pattern
     len (m, muzzle from the grip) and the model live in MODELS below. */
  const W = {
    'VESPER 9':    { cls: 'pistol', dmg: 27, head: 2.2, r0: 16, r1: 42, min: 0.5, rpm: 400, auto: false, pellets: 1, spread: 1.0, aim: 0.32, bloom: 0.9, bloomMax: 3.6, rec: 11, kick: [1.15, 0.4], kickRec: 10, mag: 15, reserve: -1, reload: 1.35, rk: 'mag', draw: 0.3, ads: 0.13, fov: 50, move: 1.0, snd: 'gunPistol', shell: 's', hold: 'pistol', pen: { glass: 0.9, plant: 0.9, wood: 0.35 }, ai: { burst: [2, 4], rest: [0.5, 1.1], gap: 0.24, pref: [5, 16], acc: 0.55 } },
    'VESPER 9 x2': { cls: 'pistol2', dmg: 25, head: 2.0, r0: 14, r1: 38, min: 0.5, rpm: 620, auto: true, pellets: 1, spread: 1.6, aim: 0.7, bloom: 0.8, bloomMax: 4.2, rec: 10, kick: [0.9, 0.55], kickRec: 10, mag: 30, reserve: -1, reload: 1.9, rk: 'mag', draw: 0.34, ads: 0.12, fov: 52, move: 1.0, snd: 'gunPistol', shell: 's', hold: 'akimbo', pen: { glass: 0.9, plant: 0.9, wood: 0.35 }, ai: { burst: [4, 8], rest: [0.5, 1.0], gap: 0.12, pref: [5, 14], acc: 0.5 } },
    'KITE':        { cls: 'smg', dmg: 17, head: 1.8, r0: 12, r1: 34, min: 0.45, rpm: 860, auto: true, pellets: 1, spread: 1.5, aim: 0.55, bloom: 0.32, bloomMax: 3.4, rec: 8, kick: [0.52, 0.42], kickRec: 9, mag: 32, reserve: 224, reload: 1.75, rk: 'mag', draw: 0.36, ads: 0.15, fov: 48, move: 1.0, snd: 'gunSmg', loop: 'smg', shell: 's', hold: 'long', pen: { glass: 0.9, plant: 0.9, wood: 0.4 }, ai: { burst: [5, 9], rest: [0.6, 1.2], gap: 0.075, pref: [5, 16], acc: 0.5 } },
    'ARAK-15':     { cls: 'rifle', dmg: 27, head: 2.0, r0: 28, r1: 75, min: 0.6, rpm: 660, auto: true, pellets: 1, spread: 1.3, aim: 0.22, bloom: 0.3, bloomMax: 2.8, rec: 7, kick: [0.62, 0.3], kickRec: 8, mag: 30, reserve: 180, reload: 2.1, rk: 'mag', draw: 0.42, ads: 0.18, fov: 44, move: 0.97, snd: 'gunRifle', loop: 'rifle', shell: 'r', hold: 'long', pen: { glass: 0.95, plant: 1, wood: 0.6, metal: 0.25 }, ai: { burst: [3, 6], rest: [0.7, 1.4], gap: 0.1, pref: [10, 28], acc: 0.6 } },
    'BRUTUS 12':   { cls: 'shotgun', dmg: 14, head: 1.4, r0: 7, r1: 22, min: 0.2, rpm: 72, auto: false, pellets: 9, spread: 3.6, aim: 2.6, bloom: 1.2, bloomMax: 2.5, rec: 6, kick: [3.6, 0.9], kickRec: 6, mag: 6, reserve: 42, reload: 0.52, rk: 'shell', draw: 0.45, ads: 0.2, fov: 50, move: 0.97, snd: 'gunShotgun', shell: 'g', pump: 0.42, hold: 'long', pen: { glass: 0.8, plant: 0.8, wood: 0.25 }, ai: { burst: [1, 2], rest: [0.9, 1.5], gap: 0.85, pref: [3, 10], acc: 0.6 } },
    'LONGSHOT':    { cls: 'sniper', dmg: 88, head: 2.6, r0: 80, r1: 160, min: 0.8, rpm: 110, auto: false, pellets: 1, spread: 3.2, aim: 0.03, bloom: 1.6, bloomMax: 4, rec: 5, kick: [2.6, 0.6], kickRec: 5.5, mag: 8, reserve: 48, reload: 2.3, rk: 'mag', draw: 0.5, ads: 0.26, fov: 17, scope: true, move: 0.94, snd: 'gunSniper', shell: 'r', hold: 'long', pen: { glass: 1, plant: 1, wood: 0.85, metal: 0.5, concrete: 0.2 }, ai: { burst: [1, 1], rest: [2.2, 3.4], gap: 1, pref: [22, 70], acc: 0.8 } },
    'HAMSA':       { cls: 'lmg', dmg: 25, head: 1.8, r0: 30, r1: 80, min: 0.6, rpm: 740, auto: true, pellets: 1, spread: 2.4, aim: 0.6, bloom: 0.22, bloomMax: 3.2, rec: 5, kick: [0.55, 0.5], kickRec: 6.5, mag: 100, reserve: 200, reload: 3.9, rk: 'belt', draw: 0.62, ads: 0.3, fov: 46, move: 0.86, snd: 'gunLmg', loop: 'lmg', shell: 'r', hold: 'long', heavy: true, pen: { glass: 1, plant: 1, wood: 0.7, metal: 0.3 }, ai: { burst: [8, 16], rest: [0.8, 1.6], gap: 0.085, pref: [10, 30], acc: 0.5 } },
    'SABABA 40':   { cls: 'gl', dmg: 0, head: 1, r0: 0, r1: 0, min: 1, rpm: 85, auto: false, pellets: 1, spread: 0.8, aim: 0.3, bloom: 0.6, bloomMax: 2, rec: 5, kick: [2.2, 0.5], kickRec: 6, mag: 6, reserve: 18, reload: 0.62, rk: 'shell', draw: 0.5, ads: 0.2, fov: 50, move: 0.94, snd: 'gunGl', hold: 'long', proj: { kind: 'gl', speed: 34, grav: 14, fuse: 1.3, r: 5.2, dmg: 150, arm: 5 }, pen: {}, ai: { burst: [1, 1], rest: [2.2, 3.5], gap: 1, pref: [12, 30], acc: 0.6 } },
    'SHOFAR':      { cls: 'rocket', dmg: 0, head: 1, r0: 0, r1: 0, min: 1, rpm: 40, auto: false, pellets: 1, spread: 0.6, aim: 0.15, bloom: 0, bloomMax: 1, rec: 5, kick: [3.2, 0.8], kickRec: 5, mag: 1, reserve: 3, reload: 2.6, rk: 'tube', draw: 0.7, ads: 0.3, fov: 46, move: 0.86, snd: 'rocketFire', hold: 'shoulder', heavy: true, proj: { kind: 'rocket', speed: 26, accel: 70, vmax: 85, grav: 0, fuse: 6, r: 6.5, dmg: 420, arm: 4 }, pen: {}, ai: { burst: [1, 1], rest: [4, 6], gap: 1, pref: [15, 45], acc: 0.6 } },
    'MOUNTED':     { cls: 'mg', dmg: 34, head: 1.6, r0: 40, r1: 110, min: 0.65, rpm: 560, auto: true, pellets: 1, spread: 1.1, aim: 0.7, bloom: 0.16, bloomMax: 2.4, rec: 6, kick: [0.3, 0.3], kickRec: 9, mag: -1, reserve: -1, reload: 0, rk: 'none', draw: 0, ads: 0, fov: 50, move: 0, snd: 'gunMounted', loop: 'mounted', shell: 'r', hold: 'mounted', heat: 7.5, pen: { glass: 1, plant: 1, wood: 0.9, metal: 0.5, concrete: 0.15 }, ai: { burst: [10, 22], rest: [1.0, 1.8], gap: 0.107, pref: [8, 60], acc: 0.42 } },
    'MINIGUN':     { cls: 'minigun', dmg: 11, head: 1.3, r0: 22, r1: 60, min: 0.6, rpm: 1500, auto: true, pellets: 1, spread: 2.6, aim: 1.6, bloom: 0.05, bloomMax: 2, rec: 5, kick: [0.14, 0.3], kickRec: 9, mag: 400, reserve: -1, reload: 4.5, rk: 'belt', draw: 0.8, ads: 0.3, fov: 50, move: 0.7, snd: 'minigunFire', loop: 'mounted', shell: 'r', hold: 'hip', heavy: true, spin: 0.9, chew: 3, pen: { glass: 1, plant: 1, wood: 0.8, metal: 0.2 }, ai: { burst: [40, 90], rest: [1.6, 2.6], gap: 0.04, pref: [6, 26], acc: 0.34 } },
    'FRAG':        { cls: 'frag', dmg: 0, mag: 1, reserve: 0, proj: { kind: 'frag', speed: 17, grav: 16, fuse: 2.4, r: 6, dmg: 170, bounce: 0.38 }, hold: 'none', snd: 'grenadePin' },
  };
  for (const k in W) W[k].id = k;
  const HAND = ['VESPER 9', 'VESPER 9 x2', 'KITE', 'ARAK-15', 'BRUTUS 12', 'LONGSHOT', 'HAMSA', 'SABABA 40', 'SHOFAR'];
  /* the only loadout table (the bench, the crate and the story read it) */
  const LOADOUT = {
    start: { yoav: ['LONGSHOT', 'VESPER 9'], hadar: ['BRUTUS 12', 'VESPER 9'], ido: ['KITE', 'VESPER 9'], gefen: ['ARAK-15', 'VESPER 9 x2'], nehorai: ['BRUTUS 12', 'KITE'], dolev: ['KITE', 'VESPER 9'], erez: ['ARAK-15', 'BRUTUS 12'] },
    crate: { yoav: ['LONGSHOT', 'VESPER 9'], hadar: ['HAMSA', 'BRUTUS 12'], ido: ['KITE', 'VESPER 9'], gefen: ['ARAK-15', 'VESPER 9 x2'], nehorai: ['BRUTUS 12', 'KITE'], dolev: ['SABABA 40', 'VESPER 9'], erez: ['ARAK-15', 'BRUTUS 12'] },
    frags: { yoav: 2, hadar: 2, ido: 2, gefen: 2, nehorai: 2, dolev: 4, erez: 3 },
    unlocked: ['VESPER 9', 'VESPER 9 x2', 'KITE', 'ARAK-15', 'BRUTUS 12', 'LONGSHOT'], crateWeapons: ['HAMSA', 'SABABA 40', 'SHOFAR'], third: 'SHOFAR',
    hp: { yoav: 100, hadar: 150, ido: 100, gefen: 100, nehorai: 110, dolev: 100, erez: 130 },
  };
  /* abilities (X): cd = cooldown s, dur = how long it lasts */
  const ABIL = { yoav: { cd: 30, dur: 7, icon: 'eye' }, hadar: { cd: 32, dur: 6, icon: 'shield' }, ido: { cd: 34, dur: 4, icon: 'clock' }, gefen: { cd: 28, dur: 12, icon: 'cash' }, nehorai: { cd: 40, dur: 5, icon: 'medic' }, dolev: { cd: 34, dur: 0, icon: 'blast' }, erez: { cd: 30, dur: 7, icon: 'shield' } };

  /* ======================================================================= the Space (HGun.space())
     Axis-aligned boxes / vertical cylinders (walls, cover, glass), floors (slabs 0.3 m thick; ramps), open ledges, links.
     done() bakes a 4 m spatial hash, a 0.5 m nav grid (several layers per cell: one node per floor height) and cover points. */
  const MODE_ALL = 0, MODE_SHOT = 1, MODE_SIGHT = 2, MODE_CAM = 3;
  const newHit = () => ({ t: 0, x: 0, y: 0, z: 0, nx: 0, ny: 1, nz: 0, mat: 'concrete', tag: null, actor: null, solid: null, target: null, part: null, floor: false });
  let _hn = 0, _hx = 0, _hy = 1, _hz = 0; // normal of the last primitive test
  function rayBoxT(x0, y0, z0, x1, y1, z1, ox, oy, oz, dx, dy, dz, best) {
    let t0 = 0, t1 = best, ax = -1, ta, tb, inv, sg = 0;
    if (dx !== 0) { inv = 1 / dx; ta = (x0 - ox) * inv; tb = (x1 - ox) * inv; if (ta > tb) { const q = ta; ta = tb; tb = q; } if (ta > t0) { t0 = ta; ax = 0; sg = dx > 0 ? -1 : 1; } if (tb < t1) t1 = tb; if (t0 > t1) return -1; } else if (ox < x0 || ox > x1) return -1;
    if (dy !== 0) { inv = 1 / dy; ta = (y0 - oy) * inv; tb = (y1 - oy) * inv; if (ta > tb) { const q = ta; ta = tb; tb = q; } if (ta > t0) { t0 = ta; ax = 1; sg = dy > 0 ? -1 : 1; } if (tb < t1) t1 = tb; if (t0 > t1) return -1; } else if (oy < y0 || oy > y1) return -1;
    if (dz !== 0) { inv = 1 / dz; ta = (z0 - oz) * inv; tb = (z1 - oz) * inv; if (ta > tb) { const q = ta; ta = tb; tb = q; } if (ta > t0) { t0 = ta; ax = 2; sg = dz > 0 ? -1 : 1; } if (tb < t1) t1 = tb; if (t0 > t1) return -1; } else if (oz < z0 || oz > z1) return -1;
    if (ax < 0) return -1; // the origin is inside
    _hx = ax === 0 ? sg : 0; _hy = ax === 1 ? sg : 0; _hz = ax === 2 ? sg : 0; return t0;
  }
  function rayCylT(cx, cz, r, y0, y1, ox, oy, oz, dx, dy, dz, best) {
    const fx = ox - cx, fz = oz - cz, a = dx * dx + dz * dz; let t0 = 0, t1 = best, side = false;
    if (a > 1e-9) { const b = fx * dx + fz * dz, c = fx * fx + fz * fz - r * r, disc = b * b - a * c; if (disc < 0) return -1; const sq = Math.sqrt(disc), ta = (-b - sq) / a, tb = (-b + sq) / a; if (ta > t0) { t0 = ta; side = true; } if (tb < t1) t1 = tb; if (t0 > t1) return -1; }
    else if (fx * fx + fz * fz > r * r) return -1;
    let cap = 0;
    if (dy !== 0) { const inv = 1 / dy; let ta = (y0 - oy) * inv, tb = (y1 - oy) * inv; if (ta > tb) { const q = ta; ta = tb; tb = q; } if (ta > t0) { t0 = ta; side = false; cap = dy > 0 ? -1 : 1; } if (tb < t1) t1 = tb; if (t0 > t1) return -1; } else if (oy < y0 || oy > y1) return -1;
    if (!side && !cap) return -1;
    if (side) { _hx = (ox + dx * t0 - cx) / r; _hy = 0; _hz = (oz + dz * t0 - cz) / r; } else { _hx = 0; _hy = cap; _hz = 0; }
    return t0;
  }
  function makeSpace() {
    const CS = 4, NC = 0.5, RN = 0.3;
    const solids = [], floors = [], edges = [], links = [], dyn = [], cover = [];
    const sp = { solids, floors, edges, links, dyn, cover, B: null, baked: false, session: null, NC };
    let hx0 = 0, hz0 = 0, hnx = 0, hnz = 0, cells = null, fcells = null, stampS = null, stampF = null, gen = 1;
    let nx = 0, nz = 0, start = null, nY = null, nBlk = null, nDead = null, nClr = null, nFl = null, N = 0;
    const mk = (t, x0, z0, x1, z1, o) => { o = o || {}; const y0 = o.y0 || 0, h = o.h === undefined ? 3 : o.h;
      return { t, id: solids.length, x0, z0, x1, z1, y0, y1: y0 + h, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, r: 0, cover: o.cover || null, mat: o.mat || 'concrete', see: !!o.see, shoot: !!o.shoot, hp: o.breakable || 0, hp0: o.breakable || 0, tag: o.tag || null, on: true, user: o.user || null }; };
    sp.box = (x0, z0, x1, z1, o) => { if (x0 > x1) { const q = x0; x0 = x1; x1 = q; } if (z0 > z1) { const q = z0; z0 = z1; z1 = q; } const s = mk(0, x0, z0, x1, z1, o); solids.push(s); if (sp.baked) lateAdd(s); return s; };
    sp.circle = (x, z, r, o) => { const s = mk(1, x - r, z - r, x + r, z + r, o); s.cx = x; s.cz = z; s.r = r; solids.push(s); if (sp.baked) lateAdd(s); return s; };
    // a slope runs from y0 at (x0, z0) to y1 at (x1, z1): given from the high coordinate to the low one, its heights turn round with its ends
    sp.floor = (x0, z0, x1, z1, y0, y1, ax, o) => { if (y1 === undefined || y1 === null) y1 = y0; if (x0 > x1) { let q = x0; x0 = x1; x1 = q; if (ax !== 'z') { q = y0; y0 = y1; y1 = q; } } if (z0 > z1) { let q = z0; z0 = z1; z1 = q; if (ax === 'z') { q = y0; y0 = y1; y1 = q; } } o = o || {};
      const f = { id: floors.length, x0, z0, x1, z1, y0, y1, ax: y1 === y0 ? 0 : ax === 'z' ? 2 : 1, yMax: Math.max(y0, y1), yMin: Math.min(y0, y1), thick: o.thick || SLAB, mat: o.mat || 'concrete', tag: o.tag || null, implied: false }; floors.push(f); return f; };
    // the open ground as a function of the place (chapter 8: real terrain); one per space, instead of the flat ground of bounds()
    sp.field = (x0, z0, x1, z1, fn, o) => { let lo = 1e9, hi = -1e9; for (let i = 0; i <= 12; i++) for (let j = 0; j <= 12; j++) { const y = fn(x0 + (x1 - x0) * i / 12, z0 + (z1 - z0) * j / 12); lo = Math.min(lo, y); hi = Math.max(hi, y); } const f = { id: floors.length, x0, z0, x1, z1, y0: lo - 0.6, y1: hi + 0.6, ax: 3, fn, yMax: hi + 0.6, yMin: lo - 0.6, thick: SLAB, mat: (o && o.mat) || 'concrete', tag: null, implied: true }; floors.push(f); return f; };
    sp.bounds = (x0, z0, x1, z1, o) => { o = o || {}; sp.B = { x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1), yMin: o.yMin === undefined ? -3 : o.yMin, yMax: o.yMax === undefined ? 60 : o.yMax, ground: o.ground !== false }; return sp; };
    sp.edge = (x0, z0, x1, z1, y, o) => { edges.push({ x0, z0, x1, z1, y, open: !o || o.open !== false }); return sp; };
    sp.link = (ax, az, ay, bx, bz, by, o) => { o = o || {}; const l = { id: links.length, ax, az, ay, bx, bz, by, kind: o.kind || 'vault', both: o.both !== false && o.kind !== 'drop', na: -1, nb: -1, len: hyp(bx - ax, by - ay, bz - az) }; links.push(l); if (sp.baked) { linkNodes(l); secDirty = true; } return l; };
    const fh = (f, x, z) => f.ax === 0 ? f.y0 : f.ax === 3 ? f.fn(x, z) : f.ax === 1 ? f.y0 + clamp((x - f.x0) / (f.x1 - f.x0), 0, 1) * (f.y1 - f.y0) : f.y0 + clamp((z - f.z0) / (f.z1 - f.z0), 0, 1) * (f.y1 - f.y0);
    sp.floorH = fh;

    /* ---- bake */
    const hcell = (x, z) => { const cx = Math.floor((x - hx0) / CS), cz = Math.floor((z - hz0) / CS); return (cx < 0 || cz < 0 || cx >= hnx || cz >= hnz) ? -1 : cz * hnx + cx; };
    function hashInsert(list, o) { const a = clamp(Math.floor((o.x0 - hx0) / CS), 0, hnx - 1), b = clamp(Math.floor((o.x1 - hx0) / CS), 0, hnx - 1), c = clamp(Math.floor((o.z0 - hz0) / CS), 0, hnz - 1), d = clamp(Math.floor((o.z1 - hz0) / CS), 0, hnz - 1);
      for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) list[j * hnx + i].push(o.id); }
    function lateAdd(s) { hashInsert(cells, s); if (stampS.length <= s.id) { const n = new Int32Array(s.id + 64); n.set(stampS); stampS = n; } navBlock(s, 1); clrRect(s.x0 - 2, s.z0 - 2, s.x1 + 2, s.z1 + 2); }
    sp.done = () => {
      if (sp.baked) return sp;
      if (!sp.B) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const s of solids) { a = Math.min(a, s.x0); b = Math.min(b, s.z0); c = Math.max(c, s.x1); d = Math.max(d, s.z1); } for (const f of floors) { a = Math.min(a, f.x0); b = Math.min(b, f.z0); c = Math.max(c, f.x1); d = Math.max(d, f.z1); } if (a > c) { a = b = -20; c = d = 20; } sp.bounds(a - 1, b - 1, c + 1, d + 1); }
      const B = sp.B;
      if (B.ground) { const g = sp.floor(B.x0, B.z0, B.x1, B.z1, 0); g.implied = true; g.mat = B.mat || 'concrete'; }
      hx0 = B.x0 - CS; hz0 = B.z0 - CS; hnx = Math.ceil((B.x1 - B.x0) / CS) + 2; hnz = Math.ceil((B.z1 - B.z0) / CS) + 2;
      cells = new Array(hnx * hnz); fcells = new Array(hnx * hnz); for (let i = 0; i < cells.length; i++) { cells[i] = []; fcells[i] = []; }
      for (const s of solids) hashInsert(cells, s); for (const f of floors) hashInsert(fcells, f);
      stampS = new Int32Array(solids.length + 64); stampF = new Int32Array(floors.length + 8);
      bakeNav(); sp.baked = true; for (const l of links) linkNodes(l); bakeSectors(); bakeCover();
      return sp;
    };
    const cix = x => Math.floor((x - sp.B.x0) / NC), ciz = z => Math.floor((z - sp.B.z0) / NC);
    function bakeNav() {
      const B = sp.B; nx = Math.max(1, Math.ceil((B.x1 - B.x0) / NC)); nz = Math.max(1, Math.ceil((B.z1 - B.z0) / NC)); const nc = nx * nz;
      const cnt = new Uint8Array(nc);
      const each = (x0, z0, x1, z1, fn) => { const a = Math.max(0, Math.ceil((x0 - B.x0) / NC - 0.5)), b = Math.min(nx - 1, Math.floor((x1 - B.x0) / NC - 0.5)), c = Math.max(0, Math.ceil((z0 - B.z0) / NC - 0.5)), d = Math.min(nz - 1, Math.floor((z1 - B.z0) / NC - 0.5));
        for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) fn(j * nx + i, B.x0 + (i + 0.5) * NC, B.z0 + (j + 0.5) * NC); };
      sp._each = each;
      for (const f of floors) each(f.x0, f.z0, f.x1, f.z1, c => { if (cnt[c] < 250) cnt[c]++; });
      start = new Int32Array(nc + 1); for (let i = 0; i < nc; i++) start[i + 1] = start[i] + cnt[i];
      N = start[nc]; nY = new Float32Array(N); nBlk = new Uint8Array(N); nDead = new Uint8Array(N); nClr = new Uint8Array(N); nFl = new Int16Array(N);
      cnt.fill(0);
      for (const f of floors) each(f.x0, f.z0, f.x1, f.z1, (c, x, z) => { if (cnt[c] >= 250) return; const k = start[c] + cnt[c]++; nY[k] = fh(f, x, z); nFl[k] = f.id; });
      for (let c = 0; c < nc; c++) for (let a = start[c]; a < start[c + 1]; a++) for (let b = a + 1; b < start[c + 1]; b++) if (!nDead[a] && !nDead[b] && Math.abs(nY[a] - nY[b]) <= STEP + 0.02) nDead[nY[a] < nY[b] ? a : b] = 1; // two floors within a step of each other are one place to stand: the higher one (as sp.ground answers); with two live nodes a neighbour found the lower first and a ramp's foot over another floor was a dead end
      // a slab above with less than standing room, or a floor edge higher than a step, closes the node
      for (const f of floors) { if (f.implied) continue; each(f.x0 - RN, f.z0 - RN, f.x1 + RN, f.z1 + RN, (c, x, z) => { const top = fh(f, clamp(x, f.x0, f.x1), clamp(z, f.z0, f.z1)), bot = top - f.thick;
        for (let k = start[c]; k < start[c + 1]; k++) if (nFl[k] !== f.id && nY[k] + STEP < top && bot < nY[k] + 1.7) nDead[k] = 1; }); }
      for (const s of solids) if (s.on) navBlock(s, 1);
      clrRect(B.x0, B.z0, B.x1, B.z1);
      sp.nodes = N;
    }
    function navBlock(s, d) { if (!start) return; secDirty = true; sp._each(s.x0 - RN, s.z0 - RN, s.x1 + RN, s.z1 + RN, (c, x, z) => { if (s.t === 1 && hyp(x - s.cx, z - s.cz) > s.r + RN) return;
      for (let k = start[c]; k < start[c + 1]; k++) if (s.y1 > nY[k] + STEP && s.y0 < nY[k] + 1.7) nBlk[k] = Math.max(0, nBlk[k] + d); }); }
    const walk = k => k >= 0 && !nDead[k] && nBlk[k] === 0;
    function nbr(k, c, dx, dz) { const ix = c % nx + dx, iz = ((c / nx) | 0) + dz; if (ix < 0 || iz < 0 || ix >= nx || iz >= nz) return -1; const c2 = iz * nx + ix, y = nY[k];
      for (let s = start[c2]; s < start[c2 + 1]; s++) if (!nDead[s] && nBlk[s] === 0 && Math.abs(nY[s] - y) <= STEP + 0.02) return s; return -1; }
    const nCellOf = k => { let lo = 0, hi = nx * nz; while (lo < hi) { const m = (lo + hi) >> 1; if (start[m + 1] <= k) lo = m + 1; else hi = m; } return lo; };
    function clrRect(x0, z0, x1, z1) { const B = sp.B; if (!start) return;
      const a = clamp(cix(x0), 0, nx - 1), b = clamp(cix(x1), 0, nx - 1), c = clamp(ciz(z0), 0, nz - 1), d = clamp(ciz(z1), 0, nz - 1);
      for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) { const cc = j * nx + i; for (let k = start[cc]; k < start[cc + 1]; k++) nClr[k] = walk(k) ? 4 : 0; }
      for (let it = 1; it <= 3; it++) for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) { const cc = j * nx + i;
        for (let k = start[cc]; k < start[cc + 1]; k++) { if (nClr[k] <= it - 1 || nClr[k] < 4) continue; let low = false;
          for (let q = 0; q < 8 && !low; q++) { const n = nbr(k, cc, DX8[q], DZ8[q]); if (n < 0 ? it === 1 : nClr[n] === it - 1) low = true; }
          if (low) nClr[k] = it; } } }
    const DX8 = [1, -1, 0, 0, 1, 1, -1, -1], DZ8 = [0, 0, 1, -1, 1, -1, 1, -1], DC8 = [1, 1, 1, 1, 1.4142, 1.4142, 1.4142, 1.4142];
    // the walkable node under / nearest to a point (rings up to `ring` cells)
    function nodeAt(x, z, y, ring) { if (!start) return -1; const ix = cix(x), iz = ciz(z); let best = -1, bd = 1e9; ring = ring === undefined ? 3 : ring;
      for (let r = 0; r <= ring; r++) { for (let j = iz - r; j <= iz + r; j++) for (let i = ix - r; i <= ix + r; i++) { if (i < 0 || j < 0 || i >= nx || j >= nz || (r > 0 && Math.abs(i - ix) < r && Math.abs(j - iz) < r)) continue; const c = j * nx + i;
          for (let k = start[c]; k < start[c + 1]; k++) { if (nDead[k] || nBlk[k]) continue; const dy = Math.abs(nY[k] - y); if (dy > 1.3) continue; const d = r * NC + dy * 2; if (d < bd) { bd = d; best = k; } } }
        if (best >= 0) return best; }
      return -1; }
    const nodeX = k => sp.B.x0 + ((nCellOf(k) % nx) + 0.5) * NC, nodeZ = k => sp.B.z0 + (((nCellOf(k) / nx) | 0) + 0.5) * NC;
    sp._nodeAt = nodeAt; sp._nodeY = k => nY[k]; sp._nodeX = nodeX; sp._nodeZ = nodeZ; sp._clr = k => (k >= 0 ? nClr[k] : 0); sp._walk = walk;
    function linkNodes(l) { l.na = nodeAt(l.ax, l.az, l.ay, 2); l.nb = nodeAt(l.bx, l.bz, l.by, 2); }
    /* ---- A* (binary heap; stamps instead of clearing) */
    let aG = null, aP = null, aSt = null, aCell = null, aLink = null, aGen = 0, hN = new Int32Array(4096), hF = new Float32Array(4096), hLen = 0;
    const hPush = (n, f) => { if (hLen >= hN.length) { const a = new Int32Array(hLen * 2), b = new Float32Array(hLen * 2); a.set(hN); b.set(hF); hN = a; hF = b; } let i = hLen++; while (i > 0) { const p = (i - 1) >> 1; if (hF[p] <= f) break; hN[i] = hN[p]; hF[i] = hF[p]; i = p; } hN[i] = n; hF[i] = f; };
    const hPop = () => { const top = hN[0]; hLen--; if (hLen > 0) { const n = hN[hLen], f = hF[hLen]; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= hLen) break; if (c + 1 < hLen && hF[c + 1] < hF[c]) c++; if (hF[c] >= f) break; hN[i] = hN[c]; hF[i] = hF[c]; i = c; } hN[i] = n; hF[i] = f; } return top; };
    const pBuf = new Int32Array(4096), pLk = new Int16Array(4096);
    /* ---- sectors: the nav graph at 4 m (blocks of 8 x 8 cells; one sector per connected patch of a block, links included).
       A flood from the goal over the sectors gives the search a heuristic that knows where the stairs and the links are, so a
       route to another level costs a corridor of nodes instead of a flood of the whole floor (with the plain distance
       heuristic the roof of a four-level tower was out of reach of the AI's budget). Rebuilt lazily after sp.set / a break. */
    const SB = 8, fields = []; let nSec = null, secN = 0, secX = null, secZ = null, secY = null, secRev = null, secDirty = true, fieldI = 0;
    function bakeSectors() {
      secDirty = false; if (!nSec || nSec.length < N) nSec = new Int32Array(N); nSec.fill(-1); const X = [], Z = [], Y = [], nc = nx * nz; let st = new Int32Array(1024), id = 0;
      for (let c0 = 0; c0 < nc; c0++) for (let k0 = start[c0]; k0 < start[c0 + 1]; k0++) { if (nSec[k0] >= 0 || nDead[k0] || nBlk[k0]) continue;
        const bx = ((c0 % nx) / SB) | 0, bz = (((c0 / nx) | 0) / SB) | 0; let sn = 0, sx = 0, sz = 0, sy = 0, cnt = 0; st[sn++] = k0; st[sn++] = c0; nSec[k0] = id;
        while (sn > 0) { const c = st[--sn], k = st[--sn], ix = c % nx, iz = (c / nx) | 0; sx += ix; sz += iz; sy += nY[k]; cnt++;
          for (let q = 0; q < 4; q++) { const jx = ix + DX8[q], jz = iz + DZ8[q]; if (jx < 0 || jz < 0 || ((jx / SB) | 0) !== bx || ((jz / SB) | 0) !== bz) continue; const n = nbr(k, c, DX8[q], DZ8[q]); if (n < 0 || nSec[n] >= 0) continue;
            nSec[n] = id; if (sn + 2 > st.length) { const g2 = new Int32Array(st.length * 2); g2.set(st); st = g2; } st[sn++] = n; st[sn++] = jz * nx + jx; } }
        X.push(sp.B.x0 + (sx / cnt + 0.5) * NC); Z.push(sp.B.z0 + (sz / cnt + 0.5) * NC); Y.push(sy / cnt); id++; }
      secN = id; secX = X; secZ = Z; secY = Y; secRev = new Array(id); for (let i = 0; i < id; i++) secRev[i] = [];
      const edge = (a2, b2, cost) => { const L = secRev[b2]; for (let i = 0; i < L.length; i += 2) if (L[i] === a2) { if (cost < L[i + 1]) L[i + 1] = cost; return; } L.push(a2, cost); }; // a -> b, kept on b: the flood runs back from the goal
      for (let c = 0; c < nc; c++) for (let k = start[c]; k < start[c + 1]; k++) { const a2 = nSec[k]; if (a2 < 0) continue; for (let q = 0; q < 4; q++) { const n = nbr(k, c, DX8[q], DZ8[q]); if (n < 0) continue; const b2 = nSec[n]; if (b2 < 0 || b2 === a2) continue; edge(a2, b2, Math.max(0.5, hyp(X[a2] - X[b2], Y[a2] - Y[b2], Z[a2] - Z[b2]))); } }
      for (const l of links) { if (l.na < 0 || l.nb < 0) continue; const a2 = nSec[l.na], b2 = nSec[l.nb]; if (a2 < 0 || b2 < 0 || a2 === b2) continue; edge(a2, b2, l.len * 1.6 + 1); if (l.both) edge(b2, a2, l.len * 1.6 + 1); }
      fields.length = 0; fieldI = 0; sp.sectors = id;
    }
    // the distance of every sector to the goal's sector (kept for the last 8 goals: a pack that hunts one man shares one flood)
    function field(gs) { for (let i = 0; i < fields.length; i++) if (fields[i].g === gs) return fields[i];
      let f; if (fields.length < 8) { f = { g: gs, D: new Float32Array(secN), P: new Int32Array(secN) }; fields.push(f); } else { f = fields[fieldI]; fieldI = (fieldI + 1) % 8; f.g = gs; }
      const D = f.D, Pr = f.P; D.fill(1e30); Pr.fill(-1); D[gs] = 0; hLen = 0; hPush(gs, 0);
      while (hLen > 0) { const d = hF[0], s2 = hPop(); if (d > D[s2]) continue; const L = secRev[s2]; for (let i = 0; i < L.length; i += 2) { const a2 = L[i], nd = d + L[i + 1]; if (nd < D[a2]) { D[a2] = nd; Pr[a2] = s2; hPush(a2, nd); } } }
      return f; }
    let hGs = -1, hD = null, hP = null, hGx = 0, hGz = 0, hGy = 0;
    function hf(k, ix, iz) { // guided: on to the next sector of the flood, then what the flood says is left; in the goal's own sector (or unguided) the plain distance
      if (hD) { const s2 = nSec[k]; if (s2 !== hGs) { const p = hP[s2]; if (p < 0) return 1e30; if (p !== hGs) { const ex = Math.abs(sp.B.x0 + (ix + 0.5) * NC - secX[p]), ez = Math.abs(sp.B.z0 + (iz + 0.5) * NC - secZ[p]); return hD[p] + Math.max(ex, ez) + 0.4142 * Math.min(ex, ez) + Math.abs(nY[k] - secY[p]); } } }
      const ex = Math.abs(ix - hGx), ez = Math.abs(iz - hGz); return (Math.max(ex, ez) + 0.4142 * Math.min(ex, ez)) * NC + Math.abs(nY[k] - hGy); }
    function astar(ks, kg, maxExp) {
      if (ks < 0 || kg < 0) return 0; if (!aG || aG.length < N) { aG = new Float32Array(N); aP = new Int32Array(N); aSt = new Int32Array(N); aCell = new Int32Array(N); aLink = new Int16Array(N); aGen = 0; }
      if (secDirty) bakeSectors();
      const gc = nCellOf(kg); hGx = gc % nx; hGz = (gc / nx) | 0; hGy = nY[kg]; hGs = nSec[kg]; hD = null; hP = null;
      if (hGs >= 0 && nSec[ks] >= 0) { const f = field(hGs); if (f.D[nSec[ks]] < 1e29) { hD = f.D; hP = f.P; } }
      if (!hD) maxExp = Math.min(maxExp, 3000); // the sectors say there is no way there: only the nearest spot that can be reached is wanted
      aGen += 2; const open = aGen, closed = aGen + 1; hLen = 0;
      const sc = nCellOf(ks); aG[ks] = 0; aP[ks] = -1; aSt[ks] = open; aCell[ks] = sc; aLink[ks] = -1; hPush(ks, 0);
      let exp = 0, bestK = ks, bestH = 1e31; const HW = hD ? (sp._hw || 1.5) : 1; // guided, the estimate is weighted: the flood is a real route, so the search may run along it
      while (hLen > 0) {
        const k = hPop(); if (aSt[k] === closed) continue; aSt[k] = closed; const c = aCell[k];
        const ix = c % nx, iz = (c / nx) | 0, h0 = hf(k, ix, iz);
        if (h0 < bestH) { bestH = h0; bestK = k; }
        if (k === kg) { bestK = k; break; } if (++exp > maxExp) break;
        const g = aG[k];
        for (let q = 0; q < 8; q++) { const n = nbr(k, c, DX8[q], DZ8[q]); if (n < 0 || aSt[n] === closed) continue;
          if (q >= 4 && (nbr(k, c, DX8[q], 0) < 0 || nbr(k, c, 0, DZ8[q]) < 0)) continue;
          const g2 = g + DC8[q] * NC + Math.abs(nY[n] - nY[k]) + (nClr[n] < 2 ? 0.45 : 0);
          if (aSt[n] === open && aG[n] <= g2) continue; const c2 = (iz + DZ8[q]) * nx + ix + DX8[q];
          aG[n] = g2; aP[n] = k; aSt[n] = open; aCell[n] = c2; aLink[n] = -1;
          hPush(n, g2 + hf(n, ix + DX8[q], iz + DZ8[q]) * HW); }
        for (let li = 0; li < links.length; li++) { const l = links[li]; let n = -1; if (l.na === k) n = l.nb; else if (l.both && l.nb === k) n = l.na; if (n < 0 || aSt[n] === closed || !walk(n)) continue;
          const g2 = g + l.len * 1.6 + 1; if (aSt[n] === open && aG[n] <= g2) continue; aG[n] = g2; aP[n] = k; aSt[n] = open; aCell[n] = nCellOf(n); aLink[n] = li;
          const c2 = aCell[n]; hPush(n, g2 + hf(n, c2 % nx, (c2 / nx) | 0) * HW); }
      }
      sp._lastExp = exp;
      // a chain longer than the buffer (over 2 km of route) keeps its START end: the far end is dropped and the path is partial
      let n = 0, k = bestK, L = 0, part = bestK !== kg; for (let q = bestK; q >= 0; q = aP[q]) L++;
      if (L > pBuf.length) { for (let q = L - pBuf.length; q > 0; q--) k = aP[k]; part = true; }
      while (k >= 0 && n < pBuf.length) { pBuf[n] = k; pLk[n] = aLink[k]; n++; k = aP[k]; }
      return part ? -n : n; // negative = partial (closest reachable)
    }
    // can an actor walk the straight line between two nodes?
    function navLine(k0, x0, z0, x1, z1, minClr) { const d = hyp(x1 - x0, z1 - z0), st = Math.max(1, Math.ceil(d / 0.24)); let k = k0, c = aCell ? nCellOf(k0) : nCellOf(k0);
      for (let i = 1; i <= st; i++) { const x = x0 + (x1 - x0) * i / st, z = z0 + (z1 - z0) * i / st, ix = cix(x), iz = ciz(z); if (ix < 0 || iz < 0 || ix >= nx || iz >= nz) return false; const c2 = iz * nx + ix; if (c2 === c) continue;
        let f = -1; for (let s = start[c2]; s < start[c2 + 1]; s++) if (!nDead[s] && nBlk[s] === 0 && Math.abs(nY[s] - nY[k]) <= STEP + 0.02) { f = s; break; }
        if (f < 0 || nClr[f] < minClr) return false; const ox = c % nx, oz = (c / nx) | 0;
        if (ox !== ix && oz !== iz && (nbr(k, c, ix - ox, 0) < 0 || nbr(k, c, 0, iz - oz) < 0)) return false;
        k = f; c = c2; }
      return true; }
    sp._navLine = (x0, y0, z0, x1, z1) => { const k = nodeAt(x0, z0, y0, 1); return k >= 0 && navLine(k, x0, z0, x1, z1, 1); };
    /* path into out (Float32Array xyz triples) + kinds (Int8Array: 0 walk, link id + 1); returns the point count (0 = none) */
    sp._path = (x0, y0, z0, x1, y1, z1, out, kinds, maxPts, maxExp) => {
      if (!sp.baked) return 0; const ks = nodeAt(x0, z0, y0, 3), kg = nodeAt(x1, z1, y1, 4); if (ks < 0 || kg < 0) return 0;
      let n = astar(ks, kg, maxExp || 9000); const partial = n < 0; sp._partial = partial; if (partial) n = -n; if (n === 0) return 0;
      // pBuf is goal -> start; walk it backwards, pulling the string
      let cnt = 0, i = n - 1, ax = x0, az = z0, ak = ks; maxPts = maxPts || 48;
      while (i > 0 && cnt < maxPts - 1) {
        let j = i - 1, best = i - 1; const lim = Math.max(0, i - 28), mc = nClr[ak] >= 2 ? 2 : 1;
        if (pLk[i - 1] >= 0) { // the next step is a link: go to its foot, then across
          const k = pBuf[i], kk = pBuf[i - 1]; if (k !== ak) { out[cnt * 3] = nodeX(k); out[cnt * 3 + 1] = nY[k]; out[cnt * 3 + 2] = nodeZ(k); kinds[cnt++] = 0; }
          out[cnt * 3] = nodeX(kk); out[cnt * 3 + 1] = nY[kk]; out[cnt * 3 + 2] = nodeZ(kk); kinds[cnt++] = pLk[i - 1] + 1; i--; ak = kk; ax = out[cnt * 3 - 3]; az = out[cnt * 3 - 1]; continue; }
        for (j = i - 2; j >= lim; j--) { if (pLk[j] >= 0) break; const k = pBuf[j]; if (navLine(ak, ax, az, nodeX(k), nodeZ(k), nClr[k] >= 2 ? mc : 1)) best = j; else if (i - j > 6) break; }
        const k = pBuf[best]; ax = nodeX(k); az = nodeZ(k); ak = k; out[cnt * 3] = ax; out[cnt * 3 + 1] = nY[k]; out[cnt * 3 + 2] = az; kinds[cnt++] = 0; i = best;
      }
      if (!partial && cnt > 0 && hyp(x1 - out[cnt * 3 - 3], z1 - out[cnt * 3 - 1]) < NC * 1.5 && !kinds[cnt - 1]) { out[cnt * 3 - 3] = x1; out[cnt * 3 - 1] = z1; }
      else if (cnt === 0) { out[0] = partial ? nodeX(pBuf[0]) : x1; out[1] = nY[pBuf[0]]; out[2] = partial ? nodeZ(pBuf[0]) : z1; kinds[0] = 0; cnt = 1; }
      return cnt;
    };
    const _po = new Float32Array(192), _pk = new Int8Array(64), V3 = p => (Array.isArray(p) ? p : [p.x, p.y || 0, p.z]);
    sp.path = (a, b) => { a = V3(a); b = V3(b); const n = sp._path(a[0], a[1], a[2], b[0], b[1], b[2], _po, _pk, 64, 30000); if (!n) return null; const r = []; for (let i = 0; i < n; i++) r.push({ x: _po[i * 3], y: _po[i * 3 + 1], z: _po[i * 3 + 2], link: _pk[i] ? links[_pk[i] - 1] : null }); return r; };

    /* ---- cover points along cover edges */
    function bakeCover() {
      cover.length = 0;
      const add = (s, x, z, nxn, nzn, px, pz, lean) => { if (cover.length > 5000) return; const k = nodeAt(x, z, s.y0, 0); if (k < 0 || Math.abs(nY[k] - s.y0) > 0.5) return; let pk = k;
        if (px !== x || pz !== z) { pk = nodeAt(px, pz, nY[k], 0); if (pk < 0 || Math.abs(nY[pk] - nY[k]) > STEP) return; }
        cover.push({ id: cover.length, x, z, y: nY[k], nx: nxn, nz: nzn, low: s.cover === 'low', px, pz, lean, s, k, taken: null, takenT: 0 }); };
      for (const s of solids) { if (!s.cover) continue; const off = R_ACT + 0.17;
        if (s.t === 1) { for (let q = 0; q < 8; q++) { const a = q * PI / 4, ux = Math.sin(a), uz = Math.cos(a), R = s.r + off; add(s, s.cx + ux * R, s.cz + uz * R, ux, uz, s.cx + ux * R + uz * (s.r + 0.5), s.cz + uz * R - ux * (s.r + 0.5), 1); } continue; }
        const side = (fx, fz, nxn, nzn, tx_, tz_, len) => { // fx,fz = one end of the face; t = along it
          if (s.cover === 'low') { const n = Math.max(1, Math.round((len - 0.5) / 1.0)); for (let i = 0; i < n; i++) { const u = n === 1 ? len / 2 : 0.35 + (len - 0.7) * i / (n - 1); const x = fx + tx_ * u + nxn * off, z = fz + tz_ * u + nzn * off; add(s, x, z, nxn, nzn, x, z, 0); } }
          else { const u0 = Math.min(0.3, len / 2), x0 = fx + tx_ * u0 + nxn * off, z0 = fz + tz_ * u0 + nzn * off; add(s, x0, z0, nxn, nzn, fx - tx_ * 0.5 + nxn * off, fz - tz_ * 0.5 + nzn * off, -1);
            const u1 = len - u0, x1 = fx + tx_ * u1 + nxn * off, z1 = fz + tz_ * u1 + nzn * off; if (len > 0.7) add(s, x1, z1, nxn, nzn, fx + tx_ * (len + 0.5) + nxn * off, fz + tz_ * (len + 0.5) + nzn * off, 1); } };
        side(s.x0, s.z0, -1, 0, 0, 1, s.z1 - s.z0); side(s.x1, s.z0, 1, 0, 0, 1, s.z1 - s.z0); side(s.x0, s.z0, 0, -1, 1, 0, s.x1 - s.x0); side(s.x0, s.z1, 0, 1, 1, 0, s.x1 - s.x0); }
    }
    /* ---- dynamic: sp.set(tag, on), breakables */
    sp._setSolid = (s, on) => { on = !!on; if (s.on === on) return; s.on = on; if (sp.baked) { navBlock(s, on ? 1 : -1); clrRect(s.x0 - 2, s.z0 - 2, s.x1 + 2, s.z1 + 2); } };
    sp.set = (tag, on) => { let n = 0; for (const s of solids) if (s.tag === tag) { sp._setSolid(s, on); if (on && s.hp0) s.hp = s.hp0; n++; } return n; };
    sp.tagged = tag => solids.filter(s => s.tag === tag);

    /* ---- queries */
    sp.ground = (x, z, y) => { if (y === undefined) y = 1e6; let best = null; const lim = y + STEP;
      if (!sp.baked) { for (const f of floors) if (x >= f.x0 && x <= f.x1 && z >= f.z0 && z <= f.z1) { const h = fh(f, x, z); if (h <= lim && (best === null || h > best)) best = h; } return best; }
      const c = hcell(x, z); if (c < 0) return null; const L = fcells[c];
      for (let i = 0; i < L.length; i++) { const f = floors[L[i]]; if (x < f.x0 || x > f.x1 || z < f.z0 || z > f.z1) continue; const h = fh(f, x, z); if (h <= lim && (best === null || h > best)) best = h; }
      return best; };
    sp._floorMat = (x, z, y) => { const c = hcell(x, z); if (c < 0) return 'concrete'; const L = fcells[c]; let best = -1e9, m = 'concrete'; for (let i = 0; i < L.length; i++) { const f = floors[L[i]]; if (x < f.x0 || x > f.x1 || z < f.z0 || z > f.z1) continue; const h = fh(f, x, z); if (h <= y + STEP && h > best) { best = h; m = f.mat; } } return m; };
    sp._openEdge = (x, z, y) => { for (let i = 0; i < edges.length; i++) { const e = edges[i]; if (!e.open || Math.abs(e.y - y) > 0.7) continue; const ex = e.x1 - e.x0, ez = e.z1 - e.z0, l2 = ex * ex + ez * ez || 1e-6, u = clamp(((x - e.x0) * ex + (z - e.z0) * ez) / l2, 0, 1); if (hyp(x - e.x0 - ex * u, z - e.z0 - ez * u) < 0.75) return true; } return false; };
    const passes = (s, mode) => !s.on || (mode === MODE_SHOT ? s.shoot : mode === MODE_SIGHT ? s.see : mode === MODE_CAM ? (s.see && s.shoot) : false);
    /* the 3D ray: direction must be normalised; fills `hit`, returns true on a hit closer than max */
    sp._ray = (ox, oy, oz, dx, dy, dz, max, mode, hit) => {
      let best = max, found = false, bs = null, bf = null, bnx = 0, bny = 1, bnz = 0;
      if (sp.baked) {
        gen++; let cx = Math.floor((ox - hx0) / CS), cz = Math.floor((oz - hz0) / CS);
        const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1, tdx = dx !== 0 ? CS / Math.abs(dx) : 1e30, tdz = dz !== 0 ? CS / Math.abs(dz) : 1e30;
        let tmx = dx !== 0 ? ((hx0 + (cx + (dx > 0 ? 1 : 0)) * CS) - ox) / dx : 1e30, tmz = dz !== 0 ? ((hz0 + (cz + (dz > 0 ? 1 : 0)) * CS) - oz) / dz : 1e30;
        for (let it = 0; it < 400; it++) {
          if (cx >= 0 && cz >= 0 && cx < hnx && cz < hnz) { const ci = cz * hnx + cx, L = cells[ci], F = fcells[ci];
            for (let i = 0; i < L.length; i++) { const id = L[i]; if (stampS[id] === gen) continue; stampS[id] = gen; const s = solids[id]; if (passes(s, mode)) continue;
              const tt = s.t === 0 ? rayBoxT(s.x0, s.y0, s.z0, s.x1, s.y1, s.z1, ox, oy, oz, dx, dy, dz, best) : rayCylT(s.cx, s.cz, s.r, s.y0, s.y1, ox, oy, oz, dx, dy, dz, best);
              if (tt >= 0 && tt < best) { best = tt; found = true; bs = s; bf = null; bnx = _hx; bny = _hy; bnz = _hz; } }
            for (let i = 0; i < F.length; i++) { const id = F[i]; if (stampF[id] === gen) continue; stampF[id] = gen; const f = floors[id]; let tt = -1;
              if (f.ax === 0) tt = rayBoxT(f.x0, f.y0 - f.thick, f.z0, f.x1, f.y0, f.z1, ox, oy, oz, dx, dy, dz, best);
              else if (f.ax === 3) { if (dy < 0) { let t2 = 0; for (let q = 0; q < 4; q++) t2 = Math.max(0, (f.fn(ox + dx * t2, oz + dz * t2) - oy) / dy); if (t2 > 0 && t2 < best) { const px = ox + dx * t2, pz = oz + dz * t2; if (px >= f.x0 && px <= f.x1 && pz >= f.z0 && pz <= f.z1) { tt = t2; _hx = 0; _hy = 1; _hz = 0; } } } }
              else { const k = (f.y1 - f.y0) / (f.ax === 1 ? f.x1 - f.x0 : f.z1 - f.z0), oa = f.ax === 1 ? ox - f.x0 : oz - f.z0, da = f.ax === 1 ? dx : dz, den = dy - k * da;
                if (den !== 0) { const t2 = (f.y0 + k * oa - oy) / den; if (t2 > 0 && t2 < best) { const px = ox + dx * t2, pz = oz + dz * t2; if (px >= f.x0 && px <= f.x1 && pz >= f.z0 && pz <= f.z1) { tt = t2; const il = 1 / Math.sqrt(1 + k * k), sgn = den < 0 ? 1 : -1; _hx = f.ax === 1 ? -k * il * sgn : 0; _hy = il * sgn; _hz = f.ax === 2 ? -k * il * sgn : 0; } } } }
              if (tt >= 0 && tt < best) { best = tt; found = true; bs = null; bf = f; bnx = _hx; bny = _hy; bnz = _hz; } }
          } else if ((cx < 0 && sx < 0) || (cx >= hnx && sx > 0) || (cz < 0 && sz < 0) || (cz >= hnz && sz > 0)) break;
          const tn = tmx < tmz ? tmx : tmz; if (tn > best) break; if (tmx < tmz) { cx += sx; tmx += tdx; } else { cz += sz; tmz += tdz; }
        }
      }
      for (let i = 0; i < dyn.length; i++) { const s = dyn[i]; if (passes(s, mode)) continue; const tt = s.t === 0 ? rayBoxT(s.x0, s.y0, s.z0, s.x1, s.y1, s.z1, ox, oy, oz, dx, dy, dz, best) : rayCylT(s.cx, s.cz, s.r, s.y0, s.y1, ox, oy, oz, dx, dy, dz, best);
        if (tt >= 0 && tt < best) { best = tt; found = true; bs = s; bf = null; bnx = _hx; bny = _hy; bnz = _hz; } }
      if (found && hit) { hit.t = best; hit.x = ox + dx * best; hit.y = oy + dy * best; hit.z = oz + dz * best; hit.nx = bnx; hit.ny = bny; hit.nz = bnz; hit.solid = bs; hit.floor = !!bf; hit.mat = bs ? bs.mat : bf ? bf.mat : 'concrete'; hit.tag = bs ? bs.tag : bf ? bf.tag : null; hit.actor = null; hit.target = bs && bs.target ? bs.target : null; hit.part = bs && bs.part ? bs.part : null; }
      return found;
    };
    const _h1 = newHit(), ring = [newHit(), newHit(), newHit(), newHit(), newHit(), newHit(), newHit(), newHit()]; let ringI = 0;
    sp.ray = (from, to, o) => { from = V3(from); to = V3(to); o = o || {}; let dx = to[0], dy = to[1], dz = to[2], max = o.max === undefined ? 200 : o.max; const l0 = hyp(dx, dy, dz);
      if (!(o.dir === true || (o.dir !== false && Math.abs(l0 - 1) < 1e-3))) { dx -= from[0]; dy -= from[1]; dz -= from[2]; const l = hyp(dx, dy, dz) || 1e-6; dx /= l; dy /= l; dz /= l; if (o.max === undefined) max = l; } else { dx /= l0; dy /= l0; dz /= l0; }
      const hit = ring[ringI = (ringI + 1) & 7], mode = o.mode === 'sight' ? MODE_SIGHT : o.mode === 'all' ? MODE_ALL : MODE_SHOT;
      let ok = sp._ray(from[0], from[1], from[2], dx, dy, dz, max, mode, hit);
      if (o.actors !== false && sp.session && sp.session.rayActors) ok = sp.session.rayActors(from[0], from[1], from[2], dx, dy, dz, ok ? hit.t : max, hit, o.ignore || null) || ok;
      return ok ? hit : null; };
    sp.sees = (a, b) => { a = V3(a); b = V3(b); const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = hyp(dx, dy, dz); if (l < 1e-4) return true; return !sp._ray(a[0], a[1], a[2], dx / l, dy / l, dz / l, l - 0.05, MODE_SIGHT, null); };
    sp._sees = (ax, ay, az, bx, by, bz) => { const dx = bx - ax, dy = by - ay, dz = bz - az, l = hyp(dx, dy, dz); if (l < 1e-4) return true; return !sp._ray(ax, ay, az, dx / l, dy / l, dz / l, l - 0.05, MODE_SIGHT, null); };
    sp._clearShot = (ax, ay, az, bx, by, bz) => { const dx = bx - ax, dy = by - ay, dz = bz - az, l = hyp(dx, dy, dz); if (l < 1e-4) return true; return !sp._ray(ax, ay, az, dx / l, dy / l, dz / l, l - 0.05, MODE_SHOT, null); };
    /* ---- an actor's circle against the solids (and floor edges higher than a step); out = { x, z, hit } */
    function pushBox(s, x, z, r, out) { const qx = clamp(x, s.x0, s.x1), qz = clamp(z, s.z0, s.z1), ddx = x - qx, ddz = z - qz, d2 = ddx * ddx + ddz * ddz; if (d2 >= r * r) return false;
      if (d2 > 1e-8) { const d = Math.sqrt(d2); out.x = qx + ddx / d * r; out.z = qz + ddz / d * r; }
      else { const a = x - s.x0 + r, b = s.x1 - x + r, c = z - s.z0 + r, e = s.z1 - z + r, m = Math.min(a, b, c, e); if (m === a) out.x = s.x0 - r; else if (m === b) out.x = s.x1 + r; else if (m === c) out.z = s.z0 - r; else out.z = s.z1 + r; }
      return true; }
    function pushCyl(s, x, z, r, out) { const ddx = x - s.cx, ddz = z - s.cz, R = r + s.r, d2 = ddx * ddx + ddz * ddz; if (d2 >= R * R) return false; const d = Math.sqrt(d2); if (d > 1e-5) { out.x = s.cx + ddx / d * R; out.z = s.cz + ddz / d * R; } else out.x = s.cx + R; return true; }
    sp._collide = (x, z, y, r, h, out, skip) => {
      out.x = x; out.z = z; out.hit = false; out.solid = null; if (!sp.baked) return out;
      for (let it = 0; it < 2; it++) { let any = false; gen++;
        const a = Math.floor((out.x - r - hx0) / CS), b = Math.floor((out.x + r - hx0) / CS), c = Math.floor((out.z - r - hz0) / CS), d = Math.floor((out.z + r - hz0) / CS);
        for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) { if (i < 0 || j < 0 || i >= hnx || j >= hnz) continue; const ci = j * hnx + i, L = cells[ci], F = fcells[ci];
          for (let q = 0; q < L.length; q++) { const id = L[q]; if (stampS[id] === gen) continue; stampS[id] = gen; const s = solids[id]; if (!s.on || s.y1 <= y + STEP || s.y0 >= y + h) continue;
            if (s.t === 0 ? pushBox(s, out.x, out.z, r, out) : pushCyl(s, out.x, out.z, r, out)) { any = true; out.solid = s; } }
          for (let q = 0; q < F.length; q++) { const id = F[q]; if (stampF[id] === gen) continue; stampF[id] = gen; const f = floors[id]; if (f.implied) continue;
            const top = fh(f, clamp(out.x, f.x0, f.x1), clamp(out.z, f.z0, f.z1)); if (top <= y + STEP || top - f.thick >= y + h) continue; if (pushBox(f, out.x, out.z, r, out)) any = true; } }
        for (let q = 0; q < dyn.length; q++) { const s = dyn[q]; if (!s.on || !s.solid || s === skip || s.y1 <= y + STEP || s.y0 >= y + h) continue; if (s.t === 0 ? pushBox(s, out.x, out.z, r, out) : pushCyl(s, out.x, out.z, r, out)) { any = true; out.solid = s; } }
        if (!any) break; out.hit = true; }
      const B = sp.B; if (edges.length && (out.x < B.x0 + r || out.x > B.x1 - r || out.z < B.z0 + r || out.z > B.z1 - r) && sp._openEdge(out.x, out.z, y)) return out; // an open ledge on the bounds' own edge stays open
      if (out.x < B.x0 + r) { out.x = B.x0 + r; out.hit = true; } else if (out.x > B.x1 - r) { out.x = B.x1 - r; out.hit = true; } if (out.z < B.z0 + r) { out.z = B.z0 + r; out.hit = true; } else if (out.z > B.z1 - r) { out.z = B.z1 - r; out.hit = true; }
      return out; };
    // the low cover within reach in a direction (vault / pop-up / cover test): returns the solid or null
    sp._coverNear = (x, z, y, dirx, dirz, reach, lowOnly) => { let best = null, bd = reach; gen++;
      const a = Math.floor((x - reach - hx0) / CS), b = Math.floor((x + reach - hx0) / CS), c = Math.floor((z - reach - hz0) / CS), d = Math.floor((z + reach - hz0) / CS);
      for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) { if (i < 0 || j < 0 || i >= hnx || j >= hnz) continue; const L = cells[j * hnx + i];
        for (let q = 0; q < L.length; q++) { const id = L[q]; if (stampS[id] === gen) continue; stampS[id] = gen; const s = solids[id]; if (!s.on || !s.cover || (lowOnly && s.cover !== 'low') || Math.abs(s.y0 - y) > 0.6) continue;
          const qx = clamp(x, s.x0, s.x1), qz = clamp(z, s.z0, s.z1), ddx = qx - x, ddz = qz - z, dd = hyp(ddx, ddz); if (dd >= bd) continue; if (dirx !== 0 || dirz !== 0) { if (dd > 0.05 && (ddx * dirx + ddz * dirz) / dd < 0.35) continue; } bd = dd; best = s; } }
      return best; };
    sp.info = () => ({ solids: solids.length, floors: floors.length, nodes: N, cover: cover.length, links: links.length, cells: nx * nz });
    return sp;
  }

  /* ======================================================================= models (weapons, pickups, the barrel, the shield)
     Weapon space: origin = the right hand's grip (palm centre), +z = muzzle, +y up, +x = the weapon's LEFT side.
     Parts: ['b', mat, colour, w, h, d, x, y, z, rotX?, rotZ?] box · ['c', mat, colour, r0 (front), r1 (rear), len, x, y, z, seg?, axis?]
     cylinder along z (axis 'x' | 'y' to turn it) · ['g', name] the following parts go to the sub-object `name`
     (mag, pump, rocket, barrels, yaw, pitch). mat 0 = metal, 1 = matte (polymer / wood / cloth). */
  const C_GUN = 0x33363b, C_BLK = 0x151617, C_STL = 0x7d838b, C_DRK = 0x222427, C_TAN = 0x8c7a57, C_WOOD = 0x6a4526, C_OLV = 0x495235, C_BRS = 0xb89243, C_RED = 0xb3261e, C_GLS = 0x1a3340, C_GOLD = 0xd9a93a, C_BLUE = 0x2f6fd0, C_ORG = 0xd9722c;
  const MODELS = {
    'VESPER 9': { len: 0.155, muzzle: [0, 0.079, 0.155], eject: [-0.02, 0.092, 0.03], gripL: [0.028, -0.022, 0.012], stock: null, magPt: [0, -0.07, -0.012], parts: [
      ['b', 0, C_GUN, 0.027, 0.03, 0.195, 0, 0.079, 0.052], ['b', 0, C_DRK, 0.022, 0.012, 0.03, 0, 0.097, -0.03], ['b', 0, C_DRK, 0.006, 0.01, 0.008, 0, 0.099, 0.14], ['b', 0, C_STL, 0.012, 0.012, 0.05, -0.008, 0.084, 0.03],
      ['c', 0, C_STL, 0.0075, 0.0075, 0.02, 0, 0.079, 0.156, 8], ['b', 1, C_BLK, 0.026, 0.024, 0.15, 0, 0.054, 0.045], ['b', 1, C_BLK, 0.029, 0.112, 0.046, 0, 0.0, -0.012, -0.24], ['b', 1, C_DRK, 0.03, 0.06, 0.03, 0, -0.005, -0.012, -0.24],
      ['b', 1, C_BLK, 0.008, 0.006, 0.06, 0, 0.022, 0.058], ['b', 1, C_BLK, 0.008, 0.03, 0.006, 0, 0.034, 0.088], ['b', 0, C_STL, 0.004, 0.018, 0.006, 0, 0.036, 0.055, 0.3], ['b', 0, C_DRK, 0.02, 0.012, 0.05, 0, 0.045, 0.115],
      ['g', 'mag'], ['b', 0, C_DRK, 0.022, 0.1, 0.034, 0, -0.012, -0.014, -0.24], ['b', 1, C_BLK, 0.03, 0.012, 0.05, 0, -0.064, -0.028, -0.24]] },
    'KITE': { len: 0.36, muzzle: [0, 0.062, 0.375], eject: [-0.028, 0.075, 0.07], gripL: [0.004, -0.03, 0.225], stock: [0, 0.045, -0.3], magPt: [0, -0.1, 0.11], parts: [
      ['b', 0, C_GUN, 0.042, 0.062, 0.27, 0, 0.058, 0.06], ['b', 0, C_DRK, 0.03, 0.014, 0.25, 0, 0.096, 0.06], ['b', 0, C_DRK, 0.044, 0.02, 0.07, -0.002, 0.07, 0.07], ['c', 0, C_DRK, 0.021, 0.021, 0.12, 0, 0.062, 0.25, 8],
      ['c', 0, C_STL, 0.009, 0.009, 0.06, 0, 0.062, 0.345, 6], ['b', 0, C_STL, 0.004, 0.022, 0.1, 0.018, 0.062, 0.25], ['b', 0, C_STL, 0.004, 0.022, 0.1, -0.018, 0.062, 0.25],
      ['b', 1, C_BLK, 0.034, 0.105, 0.044, 0, -0.005, -0.012, -0.26], ['b', 1, C_BLK, 0.03, 0.07, 0.036, 0, -0.012, 0.225, 0.12], ['b', 1, C_BLK, 0.008, 0.006, 0.075, 0, 0.018, 0.045], ['b', 1, C_BLK, 0.008, 0.03, 0.006, 0, 0.03, 0.082],
      ['b', 0, C_STL, 0.008, 0.008, 0.26, 0.017, 0.085, -0.2], ['b', 0, C_STL, 0.008, 0.008, 0.26, -0.017, 0.085, -0.2], ['b', 1, C_BLK, 0.05, 0.09, 0.02, 0, 0.055, -0.33], ['b', 0, C_DRK, 0.03, 0.03, 0.045, 0, 0.117, 0.03], ['c', 0, C_GLS, 0.012, 0.012, 0.004, 0, 0.12, 0.054, 8],
      ['b', 0, C_DRK, 0.012, 0.03, 0.012, 0, 0.11, 0.2],
      ['g', 'mag'], ['b', 0, C_DRK, 0.026, 0.2, 0.034, 0, -0.07, 0.11, 0.06], ['b', 0, C_STL, 0.028, 0.01, 0.036, 0, -0.168, 0.104, 0.06]] },
    'ARAK-15': { len: 0.6, muzzle: [0, 0.068, 0.64], eject: [-0.03, 0.085, 0.07], gripL: [0.005, 0.012, 0.29], stock: [0, 0.05, -0.29], magPt: [0, -0.09, 0.105], parts: [
      ['b', 0, C_GUN, 0.044, 0.07, 0.24, 0, 0.06, 0.05], ['b', 0, C_GUN, 0.04, 0.035, 0.2, 0, 0.1, 0.03], ['b', 0, C_DRK, 0.022, 0.012, 0.46, 0, 0.123, 0.15], ['b', 0, C_DRK, 0.046, 0.022, 0.08, -0.002, 0.085, 0.075],
      ['b', 1, C_BLK, 0.05, 0.056, 0.27, 0, 0.07, 0.31], ['b', 1, C_DRK, 0.052, 0.02, 0.24, 0, 0.07, 0.31], ['b', 1, C_BLK, 0.03, 0.024, 0.26, 0, 0.04, 0.31, 0, 0.785],
      ['c', 0, C_STL, 0.0095, 0.0105, 0.2, 0, 0.07, 0.52, 8], ['c', 0, C_DRK, 0.014, 0.014, 0.05, 0, 0.07, 0.62, 8], ['b', 0, C_DRK, 0.01, 0.04, 0.012, 0, 0.1, 0.5],
      ['b', 1, C_BLK, 0.034, 0.105, 0.046, 0, -0.005, -0.012, -0.3], ['b', 1, C_BLK, 0.008, 0.006, 0.08, 0, 0.018, 0.05], ['b', 1, C_BLK, 0.008, 0.032, 0.006, 0, 0.032, 0.09],
      ['c', 0, C_DRK, 0.014, 0.014, 0.16, 0, 0.075, -0.13, 8], ['b', 1, C_BLK, 0.04, 0.085, 0.15, 0, 0.055, -0.235], ['b', 1, C_BLK, 0.044, 0.11, 0.022, 0, 0.045, -0.315], ['b', 1, C_DRK, 0.03, 0.02, 0.1, 0, 0.105, -0.22],
      ['b', 0, C_DRK, 0.034, 0.04, 0.07, 0, 0.152, 0.02], ['c', 0, C_GLS, 0.015, 0.015, 0.005, 0, 0.154, 0.057, 8], ['c', 0, C_DRK, 0.018, 0.018, 0.03, 0, 0.154, 0.045, 8], ['b', 0, C_STL, 0.012, 0.012, 0.03, 0.03, 0.105, -0.05],
      ['g', 'mag'], ['b', 0, C_DRK, 0.026, 0.09, 0.062, 0, -0.01, 0.1, 0.1], ['b', 0, C_DRK, 0.026, 0.09, 0.06, 0, -0.088, 0.118, 0.3], ['b', 0, C_STL, 0.028, 0.012, 0.062, 0, -0.135, 0.135, 0.3]] },
    'BRUTUS 12': { len: 0.68, muzzle: [0, 0.075, 0.7], eject: [-0.03, 0.08, 0.08], gripL: [0.004, 0.005, 0.33], stock: [0, 0.035, -0.3], magPt: [0, 0.02, 0.1], parts: [
      ['b', 0, C_GUN, 0.044, 0.07, 0.26, 0, 0.062, 0.06], ['c', 0, C_DRK, 0.0125, 0.0135, 0.52, 0, 0.078, 0.44, 8], ['c', 0, C_DRK, 0.0145, 0.0145, 0.44, 0, 0.042, 0.4, 8], ['c', 0, C_STL, 0.016, 0.016, 0.012, 0, 0.042, 0.625, 8],
      ['b', 0, C_DRK, 0.034, 0.012, 0.3, 0, 0.1, 0.42], ['b', 0, C_STL, 0.004, 0.02, 0.28, 0.016, 0.092, 0.42], ['b', 0, C_STL, 0.004, 0.02, 0.28, -0.016, 0.092, 0.42], ['b', 0, C_DRK, 0.014, 0.03, 0.014, 0, 0.115, 0.01], ['b', 0, C_DRK, 0.008, 0.022, 0.008, 0, 0.105, 0.66],
      ['b', 1, C_TAN, 0.036, 0.1, 0.05, 0, -0.002, -0.02, -0.5], ['b', 1, C_TAN, 0.04, 0.075, 0.24, 0, 0.03, -0.2, -0.12], ['b', 1, C_BLK, 0.044, 0.11, 0.025, 0, 0.022, -0.335], ['b', 1, C_BLK, 0.008, 0.006, 0.08, 0, 0.018, 0.05], ['b', 1, C_BLK, 0.008, 0.032, 0.006, 0, 0.03, 0.09],
      ['b', 1, C_BLK, 0.012, 0.05, 0.14, -0.03, 0.06, 0.08], ['c', 0, C_RED, 0.0095, 0.0095, 0.05, -0.04, 0.07, 0.03, 6, 'y'], ['c', 0, C_RED, 0.0095, 0.0095, 0.05, -0.04, 0.07, 0.055, 6, 'y'], ['c', 0, C_RED, 0.0095, 0.0095, 0.05, -0.04, 0.07, 0.08, 6, 'y'], ['c', 0, C_RED, 0.0095, 0.0095, 0.05, -0.04, 0.07, 0.105, 6, 'y'], ['c', 0, C_RED, 0.0095, 0.0095, 0.05, -0.04, 0.07, 0.13, 6, 'y'],
      ['g', 'pump'], ['b', 1, C_TAN, 0.05, 0.05, 0.19, 0, 0.042, 0.33], ['b', 1, C_BLK, 0.052, 0.012, 0.15, 0, 0.03, 0.33], ['b', 1, C_BLK, 0.052, 0.012, 0.15, 0, 0.052, 0.33]] },
    'LONGSHOT': { len: 0.86, muzzle: [0, 0.07, 0.9], eject: [-0.03, 0.085, 0.07], gripL: [0.005, 0.0, 0.3], stock: [0, 0.045, -0.3], magPt: [0, -0.07, 0.1], parts: [
      ['b', 0, C_GUN, 0.046, 0.066, 0.3, 0, 0.06, 0.07], ['c', 0, C_DRK, 0.012, 0.0145, 0.6, 0, 0.07, 0.52, 8], ['b', 0, C_DRK, 0.034, 0.03, 0.07, 0, 0.07, 0.855], ['b', 0, C_BLK, 0.05, 0.012, 0.016, 0, 0.07, 0.84], ['b', 0, C_BLK, 0.05, 0.012, 0.016, 0, 0.07, 0.87],
      ['b', 1, C_OLV, 0.05, 0.05, 0.36, 0, 0.045, 0.36], ['b', 1, C_OLV, 0.046, 0.1, 0.2, 0, 0.035, -0.2], ['b', 1, C_OLV, 0.04, 0.03, 0.14, 0, 0.1, -0.2], ['b', 1, C_BLK, 0.05, 0.12, 0.024, 0, 0.035, -0.325], ['b', 1, C_OLV, 0.036, 0.1, 0.05, 0, -0.005, -0.02, -0.42],
      ['b', 1, C_BLK, 0.008, 0.006, 0.08, 0, 0.016, 0.05], ['b', 1, C_BLK, 0.008, 0.03, 0.006, 0, 0.028, 0.09], ['b', 0, C_DRK, 0.022, 0.014, 0.2, 0, 0.1, 0.1],
      ['c', 0, C_BLK, 0.019, 0.019, 0.2, 0, 0.142, 0.08, 10], ['c', 0, C_BLK, 0.029, 0.021, 0.09, 0, 0.142, 0.225, 10], ['c', 0, C_BLK, 0.023, 0.02, 0.06, 0, 0.142, -0.05, 10], ['c', 0, C_GLS, 0.026, 0.026, 0.004, 0, 0.142, 0.272, 10], ['c', 0, C_GLS, 0.02, 0.02, 0.004, 0, 0.142, -0.082, 10],
      ['c', 0, C_DRK, 0.012, 0.012, 0.03, 0, 0.168, 0.08, 8, 'y'], ['c', 0, C_DRK, 0.012, 0.012, 0.03, -0.026, 0.142, 0.08, 8, 'x'], ['b', 0, C_DRK, 0.016, 0.03, 0.02, 0, 0.115, 0.02], ['b', 0, C_DRK, 0.016, 0.03, 0.02, 0, 0.115, 0.15],
      ['c', 0, C_STL, 0.006, 0.006, 0.24, 0.02, 0.012, 0.4, 6], ['c', 0, C_STL, 0.006, 0.006, 0.24, -0.02, 0.012, 0.4, 6], ['b', 0, C_DRK, 0.05, 0.02, 0.03, 0, 0.016, 0.51],
      ['g', 'mag'], ['b', 0, C_DRK, 0.03, 0.075, 0.075, 0, -0.01, 0.1], ['b', 0, C_STL, 0.032, 0.01, 0.077, 0, -0.05, 0.1]] },
    'HAMSA': { len: 0.72, muzzle: [0, 0.072, 0.76], eject: [-0.035, 0.07, 0.1], gripL: [0.01, -0.028, 0.3], stock: [0, 0.05, -0.3], magPt: [0.06, -0.06, 0.13], parts: [
      ['b', 0, C_GUN, 0.054, 0.08, 0.36, 0, 0.07, 0.1], ['b', 0, C_DRK, 0.05, 0.02, 0.2, 0, 0.12, 0.1], ['b', 0, C_DRK, 0.026, 0.014, 0.12, 0, 0.136, 0.1], ['c', 0, C_DRK, 0.0145, 0.016, 0.44, 0, 0.072, 0.5, 8], ['c', 0, C_BLK, 0.02, 0.02, 0.06, 0, 0.072, 0.74, 8],
      ['b', 0, C_STL, 0.046, 0.01, 0.22, 0, 0.102, 0.42], ['b', 0, C_STL, 0.008, 0.03, 0.22, 0.022, 0.088, 0.42], ['b', 0, C_STL, 0.008, 0.03, 0.22, -0.022, 0.088, 0.42],
      ['b', 0, C_DRK, 0.012, 0.012, 0.16, 0, 0.165, 0.36], ['b', 0, C_DRK, 0.012, 0.04, 0.012, 0, 0.142, 0.29], ['b', 0, C_DRK, 0.012, 0.04, 0.012, 0, 0.142, 0.43],
      ['b', 1, C_BLK, 0.052, 0.05, 0.2, 0, 0.04, 0.34], ['b', 1, C_BLK, 0.036, 0.105, 0.048, 0, -0.005, -0.012, -0.3], ['b', 1, C_BLK, 0.008, 0.006, 0.08, 0, 0.018, 0.05], ['b', 1, C_BLK, 0.008, 0.032, 0.006, 0, 0.03, 0.09],
      ['b', 0, C_DRK, 0.012, 0.012, 0.24, 0.018, 0.09, -0.2], ['b', 0, C_DRK, 0.012, 0.012, 0.24, -0.018, 0.09, -0.2], ['b', 0, C_DRK, 0.012, 0.012, 0.2, 0, 0.03, -0.21, 0.28], ['b', 1, C_BLK, 0.05, 0.12, 0.024, 0, 0.05, -0.34],
      ['c', 0, C_STL, 0.006, 0.006, 0.26, 0.024, 0.02, 0.52, 6], ['c', 0, C_STL, 0.006, 0.006, 0.26, -0.024, 0.02, 0.52, 6],
      ['b', 0, C_BRS, 0.05, 0.012, 0.05, 0.04, 0.085, 0.13], ['b', 1, C_BLUE, 0.022, 0.03, 0.004, 0, 0.128, 0.36], ['b', 1, C_BLUE, 0.006, 0.014, 0.004, 0, 0.15, 0.36],
      ['g', 'mag'], ['b', 1, C_OLV, 0.085, 0.12, 0.15, 0.062, -0.005, 0.13], ['b', 0, C_DRK, 0.088, 0.012, 0.152, 0.062, 0.058, 0.13], ['b', 0, C_BRS, 0.02, 0.04, 0.06, 0.035, 0.075, 0.13]] },
    'SABABA 40': { len: 0.48, muzzle: [0, 0.07, 0.5], eject: [-0.05, 0.07, 0.16], gripL: [0.004, -0.085, 0.31], stock: [0, 0.04, -0.3], magPt: [0, 0.0, 0.16], parts: [
      ['b', 0, C_GUN, 0.046, 0.07, 0.12, 0, 0.06, 0.02], ['c', 0, C_DRK, 0.07, 0.07, 0.14, 0, 0.07, 0.16, 12], ['c', 0, C_STL, 0.072, 0.072, 0.012, 0, 0.07, 0.1, 12], ['c', 0, C_STL, 0.072, 0.072, 0.012, 0, 0.07, 0.22, 12],
      ['c', 0, C_BLK, 0.019, 0.019, 0.142, 0.045, 0.07, 0.16, 6], ['c', 0, C_BLK, 0.019, 0.019, 0.142, -0.045, 0.07, 0.16, 6], ['c', 0, C_BLK, 0.019, 0.019, 0.142, 0.0225, 0.109, 0.16, 6], ['c', 0, C_BLK, 0.019, 0.019, 0.142, -0.0225, 0.109, 0.16, 6], ['c', 0, C_BLK, 0.019, 0.019, 0.142, 0.0225, 0.031, 0.16, 6], ['c', 0, C_BLK, 0.019, 0.019, 0.142, -0.0225, 0.031, 0.16, 6],
      ['c', 0, C_GUN, 0.03, 0.03, 0.26, 0, 0.07, 0.36, 10], ['c', 0, C_DRK, 0.034, 0.034, 0.03, 0, 0.07, 0.48, 10], ['b', 0, C_DRK, 0.03, 0.012, 0.3, 0, 0.148, 0.2], ['b', 0, C_DRK, 0.03, 0.04, 0.04, 0, 0.17, 0.12], ['c', 0, C_GLS, 0.014, 0.014, 0.004, 0, 0.175, 0.142, 8],
      ['b', 1, C_BLK, 0.034, 0.105, 0.046, 0, -0.005, -0.012, -0.28], ['b', 1, C_BLK, 0.03, 0.1, 0.036, 0, -0.03, 0.31, 0.1], ['b', 1, C_BLK, 0.04, 0.04, 0.1, 0, 0.03, 0.31], ['b', 1, C_BLK, 0.008, 0.006, 0.075, 0, 0.018, 0.045], ['b', 1, C_BLK, 0.008, 0.03, 0.006, 0, 0.03, 0.082],
      ['c', 0, C_DRK, 0.012, 0.012, 0.2, 0, 0.06, -0.14, 8], ['b', 1, C_BLK, 0.044, 0.1, 0.05, 0, 0.045, -0.275], ['b', 1, C_OLV, 0.02, 0.02, 0.06, 0, 0.11, -0.2]] },
    'SHOFAR': { len: 0.62, muzzle: [0, 0.135, 0.66], eject: [0, 0.135, -0.5], gripL: [0.004, -0.01, 0.23], stock: [0, 0.07, -0.12], magPt: [0, 0.135, 0.5], parts: [
      ['c', 0, C_OLV, 0.052, 0.052, 0.86, 0, 0.135, 0.07, 12], ['c', 0, C_OLV, 0.088, 0.054, 0.14, 0, 0.135, 0.57, 12], ['c', 0, C_DRK, 0.09, 0.09, 0.016, 0, 0.135, 0.645, 12], ['c', 0, C_DRK, 0.056, 0.085, 0.14, 0, 0.135, -0.43, 12],
      ['c', 0, C_DRK, 0.056, 0.056, 0.03, 0, 0.135, 0.3, 12], ['c', 0, C_DRK, 0.056, 0.056, 0.03, 0, 0.135, -0.1, 12], ['c', 0, C_BRS, 0.057, 0.057, 0.012, 0, 0.135, 0.44, 12], ['c', 0, C_BRS, 0.06, 0.06, 0.012, 0, 0.135, 0.5, 12],
      ['b', 1, C_BLK, 0.034, 0.11, 0.046, 0, 0.005, -0.012, -0.2], ['b', 1, C_BLK, 0.03, 0.1, 0.036, 0, 0.015, 0.23, 0.08], ['b', 1, C_BLK, 0.03, 0.03, 0.34, 0, 0.07, 0.1], ['b', 1, C_BLK, 0.07, 0.05, 0.12, 0, 0.075, -0.16],
      ['b', 0, C_DRK, 0.04, 0.06, 0.1, 0.07, 0.17, 0.12], ['c', 0, C_GLS, 0.016, 0.016, 0.004, 0.07, 0.175, 0.172, 8], ['b', 0, C_DRK, 0.03, 0.02, 0.03, 0.045, 0.15, 0.12], ['b', 1, C_TAN, 0.008, 0.05, 0.5, -0.05, 0.1, 0.05],
      ['g', 'rocket'], ['c', 0, C_DRK, 0.012, 0.045, 0.12, 0, 0.135, 0.66, 10], ['c', 0, C_RED, 0.046, 0.046, 0.02, 0, 0.135, 0.6, 10]] },
    'MINIGUN': { len: 0.7, muzzle: [0, 0.0, 0.78], eject: [-0.07, -0.02, 0.1], gripL: [0.0, 0.17, 0.2], stock: null, magPt: [0, 0, 0], parts: [
      ['c', 0, C_GUN, 0.075, 0.075, 0.26, 0, 0.0, 0.1, 12], ['b', 0, C_DRK, 0.13, 0.1, 0.16, 0, -0.01, -0.06], ['b', 1, C_BLK, 0.03, 0.03, 0.16, 0, 0.17, 0.2], ['b', 0, C_DRK, 0.02, 0.12, 0.02, 0, 0.1, 0.13], ['b', 0, C_DRK, 0.02, 0.12, 0.02, 0, 0.1, 0.27],
      ['b', 1, C_BLK, 0.034, 0.1, 0.044, 0, 0.0, -0.012, -0.2], ['b', 0, C_BRS, 0.07, 0.03, 0.12, -0.09, -0.03, 0.06], ['c', 0, C_STL, 0.062, 0.062, 0.016, 0, 0.0, 0.46, 12], ['c', 0, C_STL, 0.062, 0.062, 0.016, 0, 0.0, 0.72, 12],
      ['g', 'barrels'], ['c', 0, C_DRK, 0.013, 0.013, 0.52, 0.045, 0.0, 0.5, 6], ['c', 0, C_DRK, 0.013, 0.013, 0.52, -0.045, 0.0, 0.5, 6], ['c', 0, C_DRK, 0.013, 0.013, 0.52, 0.0225, 0.039, 0.5, 6], ['c', 0, C_DRK, 0.013, 0.013, 0.52, -0.0225, 0.039, 0.5, 6], ['c', 0, C_DRK, 0.013, 0.013, 0.52, 0.0225, -0.039, 0.5, 6], ['c', 0, C_DRK, 0.013, 0.013, 0.52, -0.0225, -0.039, 0.5, 6]] },
    'FRAG': { len: 0.05, muzzle: [0, 0, 0], eject: [0, 0, 0], gripL: [0, 0, 0], stock: null, magPt: [0, 0, 0], parts: [
      ['c', 1, C_OLV, 0.03, 0.03, 0.05, 0, 0, 0, 8, 'y'], ['c', 1, C_OLV, 0.02, 0.03, 0.016, 0, 0.033, 0, 8, 'y'], ['c', 1, C_OLV, 0.03, 0.02, 0.016, 0, -0.033, 0, 8, 'y'], ['c', 0, C_STL, 0.012, 0.012, 0.022, 0, 0.05, 0, 6, 'y'], ['b', 0, C_STL, 0.008, 0.06, 0.012, 0.03, 0.025, 0, 0, 0.2], ['c', 0, C_BRS, 0.012, 0.012, 0.003, -0.02, 0.055, 0, 8, 'x']] },
    'MOUNTED': { len: 1.0, muzzle: [0, 0.0, 1.08], eject: [-0.08, -0.02, 0.1], gripL: [0.08, 0.0, -0.33], stock: null, magPt: [0, 0, 0], parts: [
      ['g', 'base'], ['c', 0, C_DRK, 0.03, 0.03, 0.75, 0, 0.72, 0, 8, 'y'], ['c', 0, C_GUN, 0.07, 0.07, 0.06, 0, 1.08, 0, 10, 'y'], ['b', 0, C_DRK, 0.03, 0.03, 0.9, 0.0, 0.36, 0.3, 0.72], ['b', 0, C_DRK, 0.9, 0.03, 0.03, 0.0, 0.36, -0.2, 0, 0.72], ['b', 0, C_DRK, 0.9, 0.03, 0.03, 0.0, 0.36, -0.2, 0, -0.72], ['b', 1, C_OLV, 0.5, 0.26, 0.3, 0, 0.13, -0.3],
      ['g', 'pitch'], ['b', 0, C_GUN, 0.09, 0.11, 0.46, 0, 0, -0.02], ['c', 0, C_DRK, 0.034, 0.034, 0.5, 0, 0, 0.46, 10], ['c', 0, C_DRK, 0.017, 0.019, 0.42, 0, 0, 0.86, 8], ['c', 0, C_BLK, 0.03, 0.022, 0.07, 0, 0, 1.05, 8],
      ['b', 0, C_STL, 0.07, 0.012, 0.4, 0, 0.038, 0.46], ['b', 0, C_STL, 0.07, 0.012, 0.4, 0, -0.038, 0.46], ['b', 0, C_DRK, 0.012, 0.09, 0.03, 0.05, 0, -0.3], ['b', 0, C_DRK, 0.012, 0.09, 0.03, -0.05, 0, -0.3], ['b', 1, C_WOOD, 0.03, 0.03, 0.09, 0.08, 0, -0.33, 0], ['b', 1, C_WOOD, 0.03, 0.03, 0.09, -0.08, 0, -0.33, 0],
      ['b', 1, C_OLV, 0.12, 0.16, 0.2, 0.12, -0.04, 0.05], ['b', 0, C_BRS, 0.06, 0.02, 0.06, 0.06, 0.05, 0.05], ['b', 0, C_DRK, 0.01, 0.05, 0.01, 0, 0.08, 0.2], ['b', 0, C_DRK, 0.03, 0.04, 0.01, 0, 0.09, -0.2]] },
  };
  MODELS['VESPER 9 x2'] = MODELS['VESPER 9'];
  const PROPS = {
    ammo: [['b', 1, C_OLV, 0.34, 0.2, 0.2, 0, 0.1, 0], ['b', 1, 0xd8b23a, 0.345, 0.05, 0.205, 0, 0.12, 0], ['b', 0, C_DRK, 0.2, 0.02, 0.03, 0, 0.215, 0], ['b', 0, C_DRK, 0.03, 0.06, 0.21, 0.12, 0.17, 0], ['b', 0, C_DRK, 0.03, 0.06, 0.21, -0.12, 0.17, 0]],
    health: [['b', 1, 0xe8e8e2, 0.3, 0.2, 0.2, 0, 0.1, 0], ['b', 1, C_RED, 0.1, 0.03, 0.202, 0, 0.11, 0], ['b', 1, C_RED, 0.03, 0.1, 0.202, 0, 0.11, 0], ['b', 0, C_STL, 0.14, 0.02, 0.03, 0, 0.215, 0]],
    armor: [['b', 1, 0x30343a, 0.3, 0.36, 0.05, 0, 0.2, 0, -0.25], ['b', 1, 0x3d424a, 0.26, 0.1, 0.052, 0, 0.3, 0.025, -0.25], ['b', 1, 0x1c1e21, 0.3, 0.05, 0.06, 0, 0.1, -0.03, -0.25]],
    frag: [['b', 1, C_OLV, 0.3, 0.12, 0.2, 0, 0.06, 0], ['c', 1, 0x3c442c, 0.03, 0.03, 0.05, -0.07, 0.15, 0, 8, 'y'], ['c', 1, 0x3c442c, 0.03, 0.03, 0.05, 0.07, 0.15, 0, 8, 'y'], ['c', 0, C_STL, 0.012, 0.012, 0.02, -0.07, 0.185, 0, 6, 'y'], ['c', 0, C_STL, 0.012, 0.012, 0.02, 0.07, 0.185, 0, 6, 'y']],
    barrel: [['c', 0, C_RED, 0.29, 0.29, 0.88, 0, 0.44, 0, 14, 'y'], ['c', 0, 0x8f1e18, 0.3, 0.3, 0.03, 0, 0.3, 0, 14, 'y'], ['c', 0, 0x8f1e18, 0.3, 0.3, 0.03, 0, 0.6, 0, 14, 'y'], ['c', 0, 0x8f1e18, 0.3, 0.3, 0.03, 0, 0.87, 0, 14, 'y'], ['b', 1, 0xf2c21a, 0.2, 0.2, 0.012, 0, 0.45, 0.288, 0, 0.785], ['b', 1, C_BLK, 0.05, 0.11, 0.014, 0, 0.44, 0.29], ['c', 0, C_DRK, 0.03, 0.03, 0.02, 0.15, 0.885, 0.08, 8, 'y']],
    shield: [['b', 1, 0x1b1d20, 0.56, 1.06, 0.02, 0, 0, 0], ['b', 1, 0x1b1d20, 0.08, 1.0, 0.02, 0.3, 0, -0.018, 0, 0], ['b', 1, 0x1b1d20, 0.08, 1.0, 0.02, -0.3, 0, -0.018], ['b', 0, C_GLS, 0.3, 0.1, 0.024, 0, 0.3, 0], ['b', 1, 0x5dff8a, 0.5, 0.04, 0.022, 0, -0.1, 0.001], ['b', 0, C_DRK, 0.04, 0.26, 0.05, 0, 0, -0.04]],
  };
  const MC = { r: null, geo: {}, mat: null, mats: {} };
  function mcReset(H) { if (MC.r === H.renderer) return; MC.r = H.renderer; MC.geo = {}; MC.mat = null; MC.mats = {}; }
  const _mm = { m: null, q: null, e: null, p: null, s: null, c: null };
  function buildGeo(T, parts, tint) { // -> { subName: BufferGeometry with groups 0 metal / 1 matte }
    if (!_mm.m) { _mm.m = new T.Matrix4(); _mm.q = new T.Quaternion(); _mm.e = new T.Euler(); _mm.p = new T.Vector3(); _mm.s = new T.Vector3(1, 1, 1); _mm.c = new T.Color(); }
    const subs = {}; let cur = 'main';
    const acc = n => subs[n] || (subs[n] = [{ p: [], n: [], c: [] }, { p: [], n: [], c: [] }]);
    for (const P of parts) {
      if (P[0] === 'g') { cur = P[1]; continue; }
      let geo, rx = 0, ry = 0, rz = 0; const mat = P[1]; let col = P[2]; if (tint && mat === 0) col = tint(col);
      if (P[0] === 'b') { geo = new T.BoxGeometry(P[3], P[4], P[5]); _mm.p.set(P[6], P[7], P[8]); rx = P[9] || 0; rz = P[10] || 0; }
      else { geo = new T.CylinderGeometry(P[3], P[4], P[5], P[9] || 8, 1, false); _mm.p.set(P[6], P[7], P[8]); const ax = P[10] || 'z'; if (ax === 'z') rx = PI / 2; else if (ax === 'x') rz = -PI / 2; }
      _mm.q.setFromEuler(_mm.e.set(rx, ry, rz)); _mm.m.compose(_mm.p, _mm.q, _mm.s);
      const g = geo.toNonIndexed(); g.applyMatrix4(_mm.m); const pa = g.attributes.position.array, na = g.attributes.normal.array, A = acc(cur)[mat]; _mm.c.setHex(col).convertSRGBToLinear();
      for (let i = 0; i < pa.length; i += 3) { A.p.push(pa[i], pa[i + 1], pa[i + 2]); A.n.push(na[i], na[i + 1], na[i + 2]); A.c.push(_mm.c.r, _mm.c.g, _mm.c.b); }
      geo.dispose(); g.dispose();
    }
    const out = {};
    for (const n in subs) { const a = subs[n], g = new T.BufferGeometry(), p = a[0].p.concat(a[1].p), nn = a[0].n.concat(a[1].n), c = a[0].c.concat(a[1].c);
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nn, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
      g.addGroup(0, a[0].p.length / 3, 0); g.addGroup(a[0].p.length / 3, a[1].p.length / 3, 1); g.computeBoundingSphere(); g.computeBoundingBox(); g.userData.tris = p.length / 9; out[n] = g; }
    return out;
  }
  function gunMats(T, H, gold) { const key = (gold ? 'g' : 'n') + (H.q === 'low' ? 'L' : 'H'); if (MC.mats[key]) return MC.mats[key];
    const mk = (m, r) => { const x = new T.MeshStandardMaterial({ vertexColors: true, metalness: m, roughness: r }); x.userData.lin = true; x.userData.gnOwn = true; return x; };
    const a = gold ? mk(1.0, 0.24) : mk(0.82, 0.36), b = mk(0.05, 0.62);
    return (MC.mats[key] = H.q === 'low' ? mk(gold ? 0.8 : 0.45, 0.45) : [a, b]); }
  const goldTint = c => (c === C_GUN || c === C_DRK || c === C_STL ? C_GOLD : c);
  /* HGun.weaponModel(name, { gold, merged }) -> Object3D { userData: { muzzle: Object3D, eject, mag, pump, rocket, barrels, yaw, pitch, def } } */
  function weaponModel(name, o) {
    const H = window.Heist, T = H && H.T, def = MODELS[name]; if (!T || !def) return null; mcReset(H); o = o || {};
    const key = name + (o.gold ? '|gold' : ''); const G = MC.geo[key] || (MC.geo[key] = buildGeo(T, def.parts, o.gold ? goldTint : null));
    const mats = gunMats(T, H, !!o.gold), root = new T.Group(); root.name = 'gn-' + name; const u = root.userData; u.def = def; u.name = name; u.tris = 0;
    const cast = H.q === 'high';
    for (const n in G) { const m = new T.Mesh(G[n], mats); m.castShadow = cast; m.userData.gnShared = true; u.tris += G[n].userData.tris;
      if (n === 'main') root.add(m); else { const h = new T.Group(); h.name = n; h.add(m); u[n] = h; (n === 'barrels' || n === 'pump' || n === 'mag' || n === 'rocket' || n === 'base' ? root : root).add(h); } }
    if (name === 'MOUNTED') { // yaw pivot at the pintle head, the gun pitches on it
      const yaw = new T.Group(), pitch = u.pitch; yaw.position.set(0, 1.16, 0); root.add(yaw); root.remove(pitch); yaw.add(pitch); u.yaw = yaw; }
    if (name === 'MINIGUN' && u.barrels) { /* spins round z through (0, 0) */ }
    const mz = new T.Object3D(); mz.position.set(def.muzzle[0], def.muzzle[1], def.muzzle[2]); (u.pitch || root).add(mz); u.muzzle = mz;
    // the muzzle flash: three crossed additive cards, shown for a frame or two
    const fm = flashMat(T), fg = flashGeo(T), fl = new T.Mesh(fg, fm); fl.visible = false; fl.renderOrder = 6; fl.userData.gnShared = true; mz.add(fl); u.flash = fl; fl.frustumCulled = false;
    return root;
  }
  function flashGeo(T) { if (MC.geo._flash) return MC.geo._flash; const p = [], uv = [], add = (ax) => { const s = 0.5; const q = ax === 0 ? [[-s, 0, 0], [s, 0, 0], [s, 0, 1], [-s, 0, 1]] : ax === 1 ? [[0, -s, 0], [0, s, 0], [0, s, 1], [0, -s, 1]] : [[-s, -s, 0.25], [s, -s, 0.25], [s, s, 0.25], [-s, s, 0.25]];
      const u = [[0, 0], [1, 0], [1, 1], [0, 1]]; for (const i of [0, 1, 2, 0, 2, 3]) { p.push(q[i][0], q[i][1], q[i][2]); uv.push(u[i][0], u[i][1]); } };
    add(0); add(1); add(2); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); return (MC.geo._flash = g); }
  function flashMat(T) { if (MC.mats._flash) return MC.mats._flash;
    const m = shm(T, { uniforms: { uC: { value: new T.Color(1.0, 0.72, 0.32) } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false,
      vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 uC; varying vec2 vU; void main(){ vec2 d = vU - vec2(0.5, 0.0); float a = smoothstep(0.5, 0.0, abs(d.x) * (1.0 + vU.y * 2.2)) * smoothstep(1.0, 0.15, vU.y) * smoothstep(0.0, 0.08, vU.y); float c = smoothstep(0.5, 0.0, length(vU - 0.5)); a = max(a, c * c * step(0.2, 0.25)); gl_FragColor = vec4(uC * (2.5 + 6.0 * a) * a, a); }' });
    return (MC.mats._flash = m); }
  // a ShaderMaterial that ends like three's own (tone mapping + encodings): HLAKit.shader when the kit is there
  function shm(T, p) { if (window.HLAKit && HLAKit.shader) { try { const m = HLAKit.shader(p); if (m) { m.userData.gnOwn = true; return m; } } catch (e) {} }
    const q = Object.assign({}, p), fs = q.fragmentShader, i = fs.lastIndexOf('}'); q.fragmentShader = fs.slice(0, i) + '\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n' + fs.slice(i);
    const m = new T.ShaderMaterial(q); m.userData.gnOwn = true; m.userData.lin = true; m.userData.rlSkip = true; return m; }
  function propModel(kind) { const H = window.Heist, T = H && H.T; if (!T || !PROPS[kind]) return null; mcReset(H); const G = MC.geo['p_' + kind] || (MC.geo['p_' + kind] = buildGeo(T, PROPS[kind]));
    const m = new T.Mesh(G.main, gunMats(T, H, false)); m.castShadow = H.q === 'high'; m.userData.gnShared = true; const g = new T.Group(); g.add(m); return g; }

  /* ======================================================================= effects (HLAKit.fx when the kit is loaded, else these pools), sound, subtitles */
  const MATCOL = { concrete: [0.62, 0.6, 0.57], metal: [0.5, 0.5, 0.52], wood: [0.5, 0.36, 0.22], glass: [0.8, 0.92, 0.96], dirt: [0.46, 0.38, 0.28], plant: [0.3, 0.45, 0.2], body: [0.8, 0.78, 0.74], water: [0.7, 0.82, 0.9], sand: [0.78, 0.7, 0.52] };
  const _fo = { color: 0, speed: 320, width: 0.03, power: 1, life: 0.06, r: 5, big: false, n: 6, dir: [0, 1, 0], spread: 0.6, size: 0.1 };
  function ownFx(H, scene, q) {
    const T = H.T, cap = CAP[q] || CAP.high, NP = Math.min(cap.parts, 900), NT = 56, ND = Math.min(cap.decals, 96);
    const quad = () => { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
    const ia = (g, name, n, sz) => { const a = new T.InstancedBufferAttribute(new Float32Array(n * sz), sz); a.setUsage(T.DynamicDrawUsage); g.setAttribute(name, a); return a; };
    // ---- particles: premultiplied output so one material does smoke (alpha) and fire / sparks (additive)
    const pg = quad(), pP = ia(pg, 'iP', NP, 3), pC = ia(pg, 'iC', NP, 4), pS = ia(pg, 'iS', NP, 2);
    const pm = shm(T, { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, fog: false,
      vertexShader: 'attribute vec3 iP; attribute vec4 iC; attribute vec2 iS; varying vec4 vC; varying vec2 vU; varying float vK; void main(){ vec4 mv = viewMatrix * vec4(iP, 1.0); mv.xy += position.xy * iS.x; gl_Position = projectionMatrix * mv; vC = iC; vU = position.xy * 2.0; vK = iS.y; }',
      fragmentShader: 'varying vec4 vC; varying vec2 vU; varying float vK; void main(){ float d = length(vU); float a = vK > 1.5 ? step(max(abs(vU.x), abs(vU.y)), 0.9) : smoothstep(1.0, vK > 0.5 ? 0.0 : 0.25, d); a *= vC.a; if (a < 0.004) discard; float add = vK > 0.5 && vK < 1.5 ? 1.0 : 0.0; gl_FragColor = vec4(vC.rgb * a, a * (1.0 - add)); }' });
    const pmesh = new T.Mesh(pg, pm); pmesh.frustumCulled = false; pmesh.renderOrder = 5; pmesh.userData.gnOwn = true; pmesh.userData.rlSkip = true; scene.add(pmesh);
    const P = []; for (let i = 0; i < NP; i++) P.push({ on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 1, g: 1, b: 1, a: 1, s: 0.1, gs: 0, k: 0, t: 0, life: 1, grav: 0, drag: 0, gy: -1e9 });
    let pi = 0, pAlive = 0;
    const part = () => { for (let i = 0; i < NP; i++) { pi = (pi + 1) % NP; if (!P[pi].on) return P[pi]; } pi = (pi + 1) % NP; return P[pi]; };
    // ---- tracers
    const tg = quad(), tA = ia(tg, 'iA', NT, 3), tB = ia(tg, 'iB', NT, 3), tC = ia(tg, 'iC', NT, 4);
    const tm = shm(T, { transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, side: T.DoubleSide,
      vertexShader: 'attribute vec3 iA; attribute vec3 iB; attribute vec4 iC; varying vec4 vC; varying vec2 vU; void main(){ vec4 a = viewMatrix * vec4(iA, 1.0), b = viewMatrix * vec4(iB, 1.0); float u = position.x + 0.5; vec4 p = mix(a, b, u); vec2 d = b.xy - a.xy; float l = length(d); d = l > 1e-5 ? d / l : vec2(1.0, 0.0); float w = iC.a * (1.0 + (-p.z) * 0.012); p.xy += vec2(-d.y, d.x) * position.y * w; gl_Position = projectionMatrix * p; vC = iC; vU = vec2(u, position.y * 2.0); }',
      fragmentShader: 'varying vec4 vC; varying vec2 vU; void main(){ float a = smoothstep(1.0, 0.0, abs(vU.y)) * smoothstep(0.0, 0.5, vU.x); gl_FragColor = vec4(vC.rgb * a * 3.0, a); }' });
    const tmesh = new T.Mesh(tg, tm); tmesh.frustumCulled = false; tmesh.renderOrder = 6; tmesh.userData.gnOwn = true; tmesh.userData.rlSkip = true; scene.add(tmesh);
    const TR = []; for (let i = 0; i < NT; i++) TR.push({ on: false, x0: 0, y0: 0, z0: 0, dx: 0, dy: 0, dz: 0, len: 0, d: 0, sp: 320, r: 1, g: 1, b: 1, w: 0.03 }); let ti = 0;
    // ---- decals
    const dg = quad(), dP = ia(dg, 'iP', ND, 3), dN = ia(dg, 'iN', ND, 3), dS = ia(dg, 'iS', ND, 2);
    const dm = shm(T, { transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      vertexShader: 'attribute vec3 iP; attribute vec3 iN; attribute vec2 iS; varying vec2 vU; varying float vK; void main(){ vec3 n = normalize(iN); vec3 t = normalize(abs(n.y) > 0.9 ? cross(n, vec3(1.0, 0.0, 0.0)) : cross(n, vec3(0.0, 1.0, 0.0))); vec3 b = cross(n, t); vec3 p = iP + n * 0.012 + (t * position.x + b * position.y) * iS.x; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); vU = position.xy * 2.0; vK = iS.y; }',
      fragmentShader: 'varying vec2 vU; varying float vK; void main(){ float d = length(vU); float a = vK > 0.5 ? smoothstep(1.0, 0.1, d) * 0.72 : smoothstep(1.0, 0.55, d) * 0.9; vec3 c = vK > 0.5 ? vec3(0.02) : mix(vec3(0.01), vec3(0.16), smoothstep(0.3, 0.9, d)); gl_FragColor = vec4(c, a); }' });
    const dmesh = new T.Mesh(dg, dm); dmesh.frustumCulled = false; dmesh.renderOrder = 2; dmesh.userData.gnOwn = true; dmesh.userData.rlSkip = true; scene.add(dmesh); let di = 0, dn = 0;
    // ---- lights (made once; parked at intensity 0)
    const L = []; for (let i = 0; i < Math.min(2, cap.lights); i++) { const l = new T.PointLight(0xffb060, 0, 16, 2); l.userData.gnOwn = true; l.position.set(0, -50, 0); scene.add(l); L.push({ l, t: 0, life: 0.06, p: 0 }); } let li = 0;
    const fx = { kit: false,
      burst(kind, x, y, z, o) { o = o || _fo; const n = o.n || 6, dir = o.dir || _fo.dir, spread = o.spread === undefined ? 0.6 : o.spread, speed = o.speed === undefined ? 2 : o.speed, size = o.size || 0.12, life = o.life || 0.8, col = o.color;
        for (let i = 0; i < n; i++) { const p = part(); p.on = true; p.x = x; p.y = y; p.z = z; p.t = 0; const sx = rr(-1, 1), sy = rr(-1, 1), sz = rr(-1, 1), sp = speed * rr(0.5, 1.2);
          p.vx = (dir[0] + sx * spread) * sp; p.vy = (dir[1] + sy * spread) * sp; p.vz = (dir[2] + sz * spread) * sp; p.life = life * rr(0.7, 1.25); p.s = size * rr(0.7, 1.3); p.gy = -1e9; p.a = 1;
          if (kind === 'smoke' || kind === 'dust') { p.k = 0; p.grav = kind === 'smoke' ? -0.8 : 0.4; p.drag = 2.2; p.gs = size * 1.6; const c = col || (kind === 'smoke' ? 0x2a2a2a : 0x9a8f80); p.r = ((c >> 16) & 255) / 255 * 0.6; p.g = ((c >> 8) & 255) / 255 * 0.6; p.b = (c & 255) / 255 * 0.6; p.a = kind === 'smoke' ? 0.55 : 0.4; }
          else if (kind === 'fire') { p.k = 1; p.grav = -2.5; p.drag = 2.5; p.gs = size * 1.2; p.r = 6; p.g = 2.6; p.b = 0.6; }
          else if (kind === 'spark') { p.k = 1; p.grav = 9; p.drag = 0.6; p.gs = 0; p.s = size * 0.35; p.r = 8; p.g = 5; p.b = 1.6; }
          else if (kind === 'water') { p.k = 0; p.grav = 9; p.drag = 0.4; p.gs = size; p.r = 0.7; p.g = 0.8; p.b = 0.9; p.a = 0.5; }
          else { p.k = 2; p.grav = 14; p.drag = 0.3; p.gs = 0; p.s = size * (kind === 'shell' ? 0.22 : 0.4); const c = col || (kind === 'shell' ? 0xc8a040 : kind === 'glass' ? 0xcfe6ee : 0x5a544c); p.r = ((c >> 16) & 255) / 255; p.g = ((c >> 8) & 255) / 255; p.b = (c & 255) / 255; p.gy = o.floor === undefined ? y - 1.4 : o.floor; } } },
      tracer(x0, y0, z0, x1, y1, z1, o) { o = o || _fo; const t = TR[ti = (ti + 1) % NT], dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, l = hyp(dx, dy, dz) || 1e-3; t.on = true; t.x0 = x0; t.y0 = y0; t.z0 = z0; t.dx = dx / l; t.dy = dy / l; t.dz = dz / l; t.len = l; t.d = Math.min(l, 2.5); t.sp = o.speed || 320; t.w = o.width || 0.03; const c = o.color || 0xffd9a0; t.r = ((c >> 16) & 255) / 255; t.g = ((c >> 8) & 255) / 255; t.b = (c & 255) / 255; },
      flash(x, y, z, o) { o = o || _fo; const p = part(); p.on = true; p.x = x; p.y = y; p.z = z; p.vx = p.vy = p.vz = 0; p.t = 0; p.life = (o.life || 0.06) * 1.4; p.s = 0.5 * (o.power || 1); p.gs = 2; p.k = 1; p.grav = 0; p.drag = 0; p.r = 5; p.g = 3.2; p.b = 1.2; p.a = 1; p.gy = -1e9;
        if (L.length) { const l = L[li = (li + 1) % L.length]; l.l.position.set(x, y, z); l.p = 2.4 * (o.power || 1); l.t = 0; l.life = Math.max(0.05, (o.life || 0.06)); l.l.color.setHex(o.color || 0xffb060); } },
      decal(kind, x, y, z, nx, ny, nz, size) { const i = di; di = (di + 1) % ND; dn = Math.min(ND, dn + 1); dP.setXYZ(i, x, y, z); dN.setXYZ(i, nx, ny, nz); dS.setXY(i, size || 0.08, kind === 'scorch' ? 1 : 0); dP.needsUpdate = dN.needsUpdate = dS.needsUpdate = true; dg.instanceCount = dn; },
      impact(mat, x, y, z, nx, ny, nz, scale) { scale = scale || 1; const c = MATCOL[mat] || MATCOL.concrete, hex = ((c[0] * 255) << 16) | ((c[1] * 255) << 8) | (c[2] * 255 | 0); _fo.dir[0] = nx; _fo.dir[1] = ny + 0.3; _fo.dir[2] = nz;
        this.burst('dust', x, y, z, { n: 2, dir: _fo.dir, spread: 0.5, speed: 1.4 * scale, size: 0.16 * scale, life: 0.5, color: hex });
        if (mat === 'metal') this.burst('spark', x, y, z, { n: 4, dir: _fo.dir, spread: 0.8, speed: 5, size: 0.1, life: 0.3 });
        else if (mat !== 'body' && mat !== 'water') this.burst(mat === 'glass' ? 'glass' : 'debris', x, y, z, { n: 3, dir: _fo.dir, spread: 0.9, speed: 3.2, size: 0.09 * scale, life: 0.8, color: hex, floor: y - 1.2 });
        if (mat !== 'body' && mat !== 'water' && mat !== 'glass') this.decal('hole', x, y, z, nx, ny, nz, 0.06 * scale); },
      explosion(x, y, z, o) { o = o || _fo; const r = o.r || 5, k = r / 5; _fo.dir[0] = 0; _fo.dir[1] = 0.6; _fo.dir[2] = 0;
        this.flash(x, y + 0.4, z, { power: 4 * k, life: 0.16, color: 0xffa040 });
        this.burst('fire', x, y + 0.3, z, { n: 12, dir: _fo.dir, spread: 1, speed: 3.4 * k, size: 0.9 * k, life: 0.5 });
        this.burst('smoke', x, y + 0.5, z, { n: 9, dir: _fo.dir, spread: 0.9, speed: 2.2 * k, size: 1.2 * k, life: 2.2 });
        this.burst('spark', x, y + 0.3, z, { n: 14, dir: _fo.dir, spread: 1.3, speed: 9 * k, size: 0.14, life: 0.7 });
        this.burst('debris', x, y + 0.2, z, { n: 10, dir: _fo.dir, spread: 1.2, speed: 7 * k, size: 0.16, life: 1.4, floor: y });
        this.decal('scorch', x, y + 0.02, z, 0, 1, 0, 1.6 * k); },
      update(dt, cam) { let n = 0;
        for (let i = 0; i < NP; i++) { const p = P[i]; if (!p.on) continue; p.t += dt; if (p.t >= p.life) { p.on = false; continue; }
          const dr = Math.max(0, 1 - p.drag * dt); p.vx *= dr; p.vz *= dr; p.vy = p.vy * dr - p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < p.gy) { p.y = p.gy; p.vy = -p.vy * 0.3; p.vx *= 0.5; p.vz *= 0.5; }
          p.s += p.gs * dt; const u = p.t / p.life, a = p.a * (p.k === 2 ? (u > 0.8 ? (1 - u) * 5 : 1) : (1 - u) * (u < 0.1 ? u * 10 : 1));
          pP.setXYZ(n, p.x, p.y, p.z); pC.setXYZW(n, p.r, p.g, p.b, a); pS.setXY(n, p.s, p.k); n++; }
        pg.instanceCount = n; pP.needsUpdate = pC.needsUpdate = pS.needsUpdate = true; pmesh.visible = n > 0;
        let m = 0; for (let i = 0; i < NT; i++) { const t = TR[i]; if (!t.on) continue; t.d += t.sp * dt; const tail = Math.max(0, t.d - Math.min(9, t.len * 0.5)); if (tail >= t.len) { t.on = false; continue; } const hd = Math.min(t.d, t.len);
          tA.setXYZ(m, t.x0 + t.dx * tail, t.y0 + t.dy * tail, t.z0 + t.dz * tail); tB.setXYZ(m, t.x0 + t.dx * hd, t.y0 + t.dy * hd, t.z0 + t.dz * hd); tC.setXYZW(m, t.r, t.g, t.b, t.w); m++; }
        tg.instanceCount = m; tA.needsUpdate = tB.needsUpdate = tC.needsUpdate = true; tmesh.visible = m > 0; dmesh.visible = dn > 0;
        for (const l of L) { if (l.p <= 0) continue; l.t += dt; const k = 1 - l.t / l.life; if (k <= 0) { l.p = 0; l.l.intensity = 0; } else l.l.intensity = l.p * k; } },
      clear() { for (const p of P) p.on = false; for (const t of TR) t.on = false; dn = 0; di = 0; dg.instanceCount = 0; pg.instanceCount = 0; tg.instanceCount = 0; for (const l of L) { l.p = 0; l.l.intensity = 0; } },
      dispose() { for (const m of [pmesh, tmesh, dmesh]) { if (m.parent) m.parent.remove(m); m.geometry.dispose(); m.material.dispose(); } for (const l of L) if (l.l.parent) l.l.parent.remove(l.l); },
    };
    pg.instanceCount = 0; tg.instanceCount = 0; dg.instanceCount = 0;
    return fx;
  }
  function makeFx(H, scene, q) { if (window.HLAKit && HLAKit.fx) { try { const f = HLAKit.fx(scene); if (f && f.tracer && f.impact) { f.kit = true; return f; } } catch (e) {} } return ownFx(H, scene, q); }

  /* ---- sound: the mission-4 names when haudio.js has them (they take world positions), else the nearest stock sound */
  const SFB = { gunPistol: 'pop', gunSmg: 'pop', gunRifle: 'pop', gunShotgun: 'explosion', gunSniper: 'explosion', gunLmg: 'pop', gunMounted: 'pop', gunGl: 'toss', rocketFire: 'missileFire', minigunFire: 'pop', dryFire: 'click', reloadOut: 'lockTick', reloadIn: 'lockOpen', reloadBolt: 'click',
    shellTink: null, grenadePin: 'click', grenadeBounce: 'footSoft', explSmall: 'explosion', explBig: 'explosion', explFar: 'explosion', bulletWhiz: 'whoosh', hitBody: 'impact', hitMetal: 'impact', hitConcrete: 'impact', hitGlass: 'glassClink', hitDirt: 'impact', glassBig: 'glassClink', ricochet: null,
    meleeHit: 'kick', pickupAmmo: 'gadgetGet', pickupHealth: 'powerUp', armorBreak: 'shieldBreak', downed: 'heroDown', reviveUp: 'revive', abilityOn: 'powerUp', hitMarker: 'beep', killMarker: 'coin', radioChirp: 'beep', switchUp: 'switchUp', deny: 'deny', land: 'land', whoosh: 'whoosh', click: 'click', footSoft: 'footSoft', slowIn: 'slowIn', slowOut: 'slowOut' };
  const SND = { _has: {}, cam: null, mute: false,
    has(n) { if (n in this._has) return this._has[n]; return (this._has[n] = !!(window.HAudio && HAudio.sfxNames && HAudio.sfxNames.indexOf(n) >= 0)); },
    reset() { this._has = {}; },
    // world-positioned
    at(name, x, y, z, vol, intensity) { if (!window.HAudio || this.mute || !name) return; const o = this._o;
      try { if (this.has(name) && !this.OLD[name]) { o.x = x; o.y = y; o.z = z; o.vol = vol === undefined ? 1 : vol; o.intensity = intensity === undefined ? 0.7 : intensity; HAudio.sfx(name, o); }
        else { const n = this.has(name) ? name : SFB[name]; if (n && this.has(n)) this._old(n, x, y, z, vol, intensity); } } catch (e) {} },
    OLD: { switchUp: 1, deny: 1, land: 1, whoosh: 1, click: 1, footSoft: 1, slowIn: 1, slowOut: 1 },
    _o: { x: 0, y: 0, z: 0, vol: 1, intensity: 0.7 }, _p: { vol: 1, pan: 0, far: 0, intensity: 0.7 },
    _old(name, x, y, z, vol, intensity) { const c = this.cam, p = this._p; let d = 0, pan = 0; if (c) { const dx = x - c.position.x, dy = y - c.position.y, dz = z - c.position.z; d = hyp(dx, dy, dz); const e = c.matrixWorld.elements; pan = d > 0.5 ? clamp((dx * e[0] + dy * e[1] + dz * e[2]) / d, -1, 1) * 0.8 : 0; }
      const k = clamp(1 - d / 110, 0, 1); p.vol = (vol === undefined ? 1 : vol) * k * k; if (p.vol < 0.02) return; p.pan = pan; p.far = clamp((d - 12) / 70, 0, 1); p.intensity = intensity === undefined ? 0.7 : intensity; HAudio.sfx(name, p); },
    ui(name, vol) { if (!window.HAudio || this.mute) return; try { const n = this.has(name) ? name : SFB[name]; if (n && this.has(n)) { this._u.vol = vol === undefined ? 1 : vol; HAudio.sfx(n, this._u); } } catch (e) {} }, _u: { vol: 1 },
    loop(name, o) { try { return (window.HAudio && HAudio.loop && !this.mute) ? HAudio.loop(name, o) : null; } catch (e) { return null; } },
  };

  /* ---- subtitles: HLAKit.say is THE line of this mission; this strip is only the stand-alone fallback */
  const SAY = { el: null, q: [], t: 0, cur: null, bark: null, barkT: 0,
    say(who, text, o) { o = o || {}; if (window.HLAKit && HLAKit.say) { try { HLAKit.say(who, text, o); return; } catch (e) {} }
      if (!this.el) return; if (o.bark) { this.bark.textContent = (o.name ? o.name + ': ' : '') + text; this.bark.style.color = o.color || '#ffb0a0'; this.bark.classList.add('on'); this.barkT = o.dur || 1.8; return; }
      const it = { who, text, name: o.name || (IDS.indexOf(who) >= 0 ? tx('gn_n_' + who) : who || ''), col: ACC[who] || o.color || '#fff', dur: o.dur || clamp(1.1 + text.length * 0.055, 1.6, 6) };
      if (this.q.length >= 2) this.q.shift(); this.q.push(it); },
    update(dt) { if (!this.el) return; if (this.barkT > 0) { this.barkT -= dt; if (this.barkT <= 0) this.bark.classList.remove('on'); }
      if (this.cur) { this.t -= dt; if (this.t <= 0) { this.cur = null; this.el.classList.remove('on'); } }
      if (!this.cur && this.q.length) { const it = this.cur = this.q.shift(); this.t = it.dur; this.el.firstChild.textContent = it.name; this.el.firstChild.style.color = it.col; this.el.lastChild.textContent = it.text; this.el.classList.add('on'); } },
    clear() { this.q.length = 0; this.cur = null; if (this.el) this.el.classList.remove('on'); if (this.bark) this.bark.classList.remove('on'); if (window.HLAKit && HLAKit.sayClear) { try { HLAKit.sayClear(); } catch (e) {} } },
  };

  /* ======================================================================= HGun: the session, events, actors */
  const G = { active: false, phase: 'off', T: { fast: false, bot: false, god: false }, diff: { dmg: 1, acc: 1, hp: 1 }, W, LOADOUT, IDS, ABIL, MODELS, _last: null, _listeners: [] };
  let S = null;          // the live session (null while closed)
  const PITCH0 = -0.055; // the resting pitch of the camera: the reticle sits on a chest about 11 m out, not over the heads
  let V = null;          // scratch three.js objects (made at the first open)
  const _col = { x: 0, z: 0, hit: false, solid: null }, _hit = newHit(), _hit2 = newHit(), _hit3 = newHit();
  function scratch(T) { if (V) return; V = { a: new T.Vector3(), b: new T.Vector3(), c: new T.Vector3(), d: new T.Vector3(), e: new T.Vector3(), q: new T.Quaternion(), q2: new T.Quaternion(), m: new T.Matrix4(), m2: new T.Matrix4(), m3: new T.Matrix4(), eu: new T.Euler(0, 0, 0, 'YXZ'), box: new T.Box3(), up: new T.Vector3(0, 1, 0), X: new T.Vector3(1, 0, 0), s: new T.Vector3(1, 1, 1), fr: new T.Frustum() }; }

  /* ---- events: { type, ev (= type), id, x, y, z, ...payload } -> opts.onEvent, HGun.on listeners, actor.on handlers */
  function emit(type, a, extra) {
    if (!S) return; const ev = { type, ev: type, id: a ? a.id : null, x: a ? a.x : 0, y: a ? a.y : 0, z: a ? a.z : 0, actor: a || null };
    if (extra) for (const k in extra) ev[k] = extra[k];
    if (a && a._on && a._on[type]) { const L = a._on[type].slice(); for (const fn of L) { try { fn(ev); } catch (e) { console.error('HGun actor.on(' + type + ')', e); } } }
    if (S && S.o.onEvent) { try { S.o.onEvent(ev); } catch (e) { console.error('HGun onEvent(' + type + ')', e); } }
    for (const l of G._listeners) if (l.type === type || l.type === '*') { try { l.fn(ev); } catch (e) { console.error('HGun.on(' + type + ')', e); } }
    return ev;
  }

  /* ---- rigs */
  function isLAKind(kind) { return !!(window.HModels && HModels.LA_KINDS && HModels.LA_KINDS.indexOf(kind) >= 0); }
  function laPose(n) { return !!(window.HModels && HModels.LA_POSES && HModels.LA_POSES.indexOf(n) >= 0); }
  /* a kind may carry its variant in the name: 'jackalHeavy', 'cobraShield', 'gardenerTac', 'cobraSniper' = the cast's base kind + its flag (the faction follows the base) */
  const _kb = { base: '', opts: null };
  function kindBase(kind) { _kb.base = kind; _kb.opts = null; const m = /^(jackal|cobra|gardener|diablo|kasman|scorp)([A-Z][A-Za-z]*)$/.exec(kind); if (m) { _kb.base = m[1]; if (/Heavy/.test(m[2])) _kb.opts = { heavy: true }; else if (/Shield/.test(m[2])) _kb.opts = { shield: true }; else if (/Tac/.test(m[2])) _kb.opts = { tac: true }; } return _kb; }
  function makeCrewRig(id) { let rig = null; try { if (id === 'gefen' && window.HHD && HHD.ready && HHD.person) rig = HHD.person('gefen', {}); } catch (e) { rig = null; }
    if (!rig) rig = HModels.person(id, {}); return rig; }
  // an HD rig layers poses over its mocap through its proxy's blendPose: give the proxy one when it has none (HModels.blendPose is the same code)
  function hdFix(rig) { try { if (rig && rig.hd && rig.proxy && !rig.proxy.blendPose && HModels.blendPose) { const p = rig.proxy; p.blendPose = (n, t, k, w, mask) => HModels.blendPose(p, n, t, k, w, mask); } } catch (e) {} return rig; }
  function tintMat(rig, faction) { // a seeded civ in the faction's colour (until the cast of models.js has the kind)
    const H = S.H, key = 'tint_' + faction; mcReset(H); let m = MC.mats[key];
    if (!m) { m = rig.mesh.material.clone(); const c = FACTION[faction] || FACTION.enemy; m.color = new H.T.Color(c.col).convertSRGBToLinear().lerp(new H.T.Color(1, 1, 1), 0.35); m.userData = Object.assign({}, rig.mesh.material.userData, { gnOwn: true }); MC.mats[key] = m; }
    rig.mesh.material = m; }
  function enemyRig(kind, seed, opts) {
    const key = kind + '|' + seed + '|' + (opts ? JSON.stringify(opts) : ''), pool = S.rigPool[key] || (S.rigPool[key] = []);
    let rig = pool.pop();
    if (!rig) { const la = isLAKind(kind); const o = Object.assign({ seed }, la ? opts || {} : {});
      try { rig = HModels.person(la ? kind : 'civ', o); } catch (e) { rig = HModels.person('civ', { seed }); }
      rig._gnKey = key; rig._gnLA = la; if (!la) { try { tintMat(rig, KIND_FACTION[kind] || KIND_FACTION[kindBase(kind).base] || 'enemy'); } catch (e) {} }
      S.rigCount++; }
    return rig; }
  function freeEnemyRig(rig) { if (!rig) return; if (rig.group.parent) rig.group.parent.remove(rig.group); if (rig._gnKey && S && S.rigPool[rig._gnKey]) S.rigPool[rig._gnKey].push(rig); }
  function rigScale(rig) { const m = (rig.hd && rig.proxy ? rig.proxy.mesh : rig.mesh); return m ? m.scale : V.s; }
  function shadowOn(rig, on) { try { if (rig.mesh) rig.mesh.castShadow = !!on; } catch (e) {} }

  /* ---- actors */
  let _aid = 0;
  function newActor(o) {
    const a = { id: o.id || ('e' + (++_aid)), kind: o.kind || 'civ', tag: o.tag || null, team: o.team, faction: o.faction || 'enemy', rig: o.rig, mine: !!o.mine,
      x: o.x || 0, y: o.y || 0, z: o.z || 0, h: o.h || 0, vx: 0, vy: 0, vz: 0, kx: 0, kz: 0, grounded: true, gx: o.x || 0, gy: o.y || 0, gz: o.z || 0, fallY: 0, fallT: 0, falling: false,
      hp: o.hp || 100, hp0: o.hp || 100, armor: o.armor || 0, armor0: o.armor || 0, alive: true, down: false, downT: 0, out: false, deadT: 0, gone: false, inv: 0, wndT: -9, wndD: 0,
      crouch: false, sprint: false, aimK: 0, aiming: false, yaw: o.h || 0, pitch: 0, drawn: true, rdy: 0,
      slots: [], wi: 0, w: null, wm: null, wm2: null, fireCd: 0, reloadT: 0, reloadDur: 0, reloadN: 0, swapT: 0, bloom: 0, lastShot: -99, lastHurt: -99, lastHurtBy: null, spinK: 0, heat: 0, hot: false, pumpT: 0, kickT: 0,
      rollT: 0, rollX: 0, rollZ: 0, vaultT: 0, vx0: 0, vz0: 0, vx1: 0, vz1: 0, vy1: 0, stag: 0, flx: 0, flz: 0, sup: 0, meleeT: 0, throwT: 0, useT: 0,
      moveT: rnd() * 10, spd: 0, mvx: 0, mvz: 0, frags: 0, abCd: 0, abOn: 0, score: 0,
      ai: null, shield: null, mount: null, cover: null, coverK: 0, hostile: o.hostile !== false, awake: !o.sleep, enter: null, marked: 0, tip: false, pinned: 0,
      path: new Float32Array(144), pk: new Int8Array(48), pn: 0, pi: 0, goalX: 0, goalY: 0, goalZ: 0, hasGoal: false, run: true, repath: 0, stuckT: 0, stuckX: 0, stuckZ: 0, stuckN: 0, arriveR: 0.5,
      _on: null, spawn: o.spawn || null, seen: 0, vis: true, vdist: 0, slot: -1, reviveT: 0, reviving: null, regenT: 0, lastSaid: -99,
      on(type, fn) { (this._on || (this._on = {}))[type] = (this._on[type] || []).concat([fn]); return this; },
      hurt(dmg, by) { damage(this, dmg, by && by.x !== undefined ? by : null, { part: 'body', script: true }); return this; },
      kill(by) { if (this.alive) { this.armor = 0; damage(this, 1e6, by && by.x !== undefined ? by : null, { part: 'body', script: true, force: true }); } return this; },
      goto(x, z, y, opt) { setGoal(this, x, y === undefined || y === null ? this.y : y, z, !opt || opt.run !== false); if (this.ai) { this.ai.order = 1; this.ai.state = 'goto'; } else this.order = 1; return this; },
    };
    return a;
  }
  function eyeY(a) { return a.y + (a.down ? 0.5 : a.crouch && a.coverK < 0.5 ? EYE_CROUCH : a.rollT > 0 ? 0.8 : EYE_STAND); }
  function chestY(a) { return a.y + (a.down ? 0.3 : a.crouch && a.coverK < 0.5 ? 0.7 : 1.2); }
  function bodyH(a) { return a.down || !a.alive ? 0.55 : a.rollT > 0 ? 0.9 : a.crouch && a.coverK < 0.5 ? H_CROUCH : H_STAND; }
  function nameOf(id) { return has('gn_n_' + id) ? tx('gn_n_' + id) : id; }

  /* ---- weapons on an actor */
  function mkSlot(name, ammo) { const d = W[name]; if (!d) return null; return { name, d, mag: d.mag < 0 ? 1 : d.mag, reserve: ammo !== undefined ? ammo : d.reserve }; }
  function setSlots(a, list, keepAmmo) { const old = a.slots; a.slots = [];
    for (const n of list || []) { const prev = keepAmmo ? old.find(s => s.name === n) : null, s = prev || mkSlot(n); if (s) a.slots.push(s); }
    if (!a.slots.length) a.slots.push(mkSlot('VESPER 9')); a.wi = clamp(a.wi, 0, a.slots.length - 1); equip(a, a.wi, true); }
  function unequip(a) { for (const k of ['wm', 'wm2']) { const m = a[k]; if (m) { if (m.parent) m.parent.remove(m); a[k] = null; } } }
  function equip(a, i, instant) {
    if (!a.slots.length) return; i = ((i % a.slots.length) + a.slots.length) % a.slots.length; const s = a.slots[i]; unequip(a); a.wi = i; a.w = s.d; a.slot_ = s;
    const gold = a.id === 'gefen' && (s.name === 'ARAK-15' || s.name === 'VESPER 9 x2' || s.name === 'VESPER 9');
    a.wm = weaponModel(s.name, { gold: gold && s.name === 'ARAK-15' }); if (a.wm) { a.rig.group.add(a.wm); a.wm.visible = a.drawn; }
    if (s.d.hold === 'akimbo') { a.wm2 = weaponModel(s.name, {}); if (a.wm2) { a.rig.group.add(a.wm2); a.wm2.visible = a.drawn; } }
    a.reloadT = 0; a.swapT = instant ? 0 : s.d.draw; a.bloom = 0; a.fireCd = Math.max(a.fireCd, instant ? 0 : s.d.draw); a.spinK = 0;
    if (a.wm && a.wm.userData.rocket) a.wm.userData.rocket.visible = s.mag > 0;
  }
  function curSlot(a) { return a.slots[a.wi] || null; }

  /* ---- goals + paths (enemies, the squad and the bot all walk through here) */
  function setGoal(a, x, y, z, run) { a.goalX = x; a.goalY = y; a.goalZ = z; a.hasGoal = true; a.run = run !== false; a.repath = 0; a.pn = 0; a.pi = 0; }
  function clearGoal(a) { a.hasGoal = false; a.pn = 0; a.pi = 0; }
  function planPath(a) { const sp = S.sp; let n = sp._path(a.x, a.y, a.z, a.goalX, a.goalY, a.goalZ, a.path, a.pk, 48, a.team === 0 ? 6000 : 4500); S.paths++;
    // the capped search stopped short (the goal is on another level, behind a long way round): one wide search, rate-limited over the whole session
    if (sp._partial && S.time >= S.bigPathT && (a.bigT || 0) <= S.time) { S.bigPathT = S.time + 0.12; a.bigT = S.time + 2.5; n = sp._path(a.x, a.y, a.z, a.goalX, a.goalY, a.goalZ, a.path, a.pk, 48, 120000); S.bigPaths++; }
    a.pathPart = sp._partial; a.pn = n; a.pi = 0; a.repath = (a.pathPart ? 2.4 : 0.9) + rnd() * 0.6; return n; }
  /* steer along the path; returns true while moving. sets a.mvx / a.mvz (unit wish dir) */
  function followPath(a, dt) {
    a.mvx = 0; a.mvz = 0; if (!a.hasGoal) return false;
    const dg = hyp(a.goalX - a.x, a.goalZ - a.z), dyg = Math.abs(a.goalY - a.y);
    if (dg < a.arriveR && dyg < 1.2) { clearGoal(a); if (a._on && a._on.arrive) emit('arrive', a); return false; }
    a.repath -= dt; if (a.pn === 0 || a.repath <= 0) { if (S.pathBudget > 0) { S.pathBudget--; planPath(a); } else if (a.pn === 0) return false; }
    if (a.pn === 0) return false;
    while (a.pi < a.pn) { const px = a.path[a.pi * 3], pz = a.path[a.pi * 3 + 2], py = a.path[a.pi * 3 + 1], d = hyp(px - a.x, pz - a.z);
      if (d < 0.32 && Math.abs(py - a.y) < 1.0 && a.pi < a.pn - 1) { a.pi++; continue; }
      if (a.pk[a.pi]) { // a link step: take it from its foot (vault / ladder / drop = a short scripted hop)
        const l = S.sp.links[a.pk[a.pi] - 1]; if (l) { let fx, fz; if (a.pi > 0) { fx = a.path[(a.pi - 1) * 3]; fz = a.path[(a.pi - 1) * 3 + 2]; }
          else { /* the path began ON the foot node, so the link is its first step: the foot is the link's other end */ const sp = S.sp, toB = hyp(sp._nodeX(l.nb) - px, sp._nodeZ(l.nb) - pz) < 0.3 && Math.abs(sp._nodeY(l.nb) - py) < 0.6, kf = toB ? l.na : l.nb; fx = sp._nodeX(kf); fz = sp._nodeZ(kf); }
          const df = hyp(a.x - fx, a.z - fz); if (df < 0.6) { hop(a, px, py, pz, l.kind); a.pi++; return true; }
          a.mvx = (fx - a.x) / df; a.mvz = (fz - a.z) / df; return true; } }
      if (d < 0.12) { if (a.pi >= a.pn - 1) { const k = hyp(a.goalX - a.x, a.goalZ - a.z); if (k < 0.9) { clearGoal(a); if (a._on && a._on.arrive) emit('arrive', a); } else a.pn = 0; return false; } a.pi++; continue; }
      a.mvx = (px - a.x) / d; a.mvz = (pz - a.z) / d; return true; }
    a.pn = 0; return false;
  }
  function hop(a, x, y, z, kind) { a.vaultT = kind === 'ladder' ? Math.max(0.6, Math.abs(y - a.y) * 0.45) : 0.5; a.vaultD = a.vaultT; a.vx0 = a.x; a.vz0 = a.z; a.vy0 = a.y; a.vx1 = x; a.vz1 = z; a.vy1 = y; a.vaultKind = kind || 'vault'; a.grounded = true; emit('vault', a, { kind: a.vaultKind }); }

  /* ---- movement + collision. wish = world velocity (m/s). Closed ledges slide, open ledges fall. */
  function moveActor(a, vx, vz, dt) {
    const sp = S.sp;
    if (a.vaultT > 0) { a.vaultT -= dt; const u = clamp(1 - a.vaultT / a.vaultD, 0, 1), e = u * u * (3 - 2 * u); a.x = lerp(a.vx0, a.vx1, e); a.z = lerp(a.vz0, a.vz1, e); a.y = lerp(a.vy0, a.vy1, e) + (a.vaultKind === 'ladder' ? 0 : Math.sin(u * PI) * 0.55); if (a.vaultT <= 0) { a.y = a.vy1; a.gx = a.x; a.gy = a.y; a.gz = a.z; } a.spd = 2; return; }
    // knock-back decays
    if (a.kx || a.kz) { vx += a.kx; vz += a.kz; const k = Math.exp(-6 * dt); a.kx *= k; a.kz *= k; if (Math.abs(a.kx) + Math.abs(a.kz) < 0.05) a.kx = a.kz = 0; }
    const ox = a.x, oz = a.z; let nx = a.x + vx * dt, nz = a.z + vz * dt; const h = bodyH(a);
    if (a.falling) { // the long fall: nothing to stand on (event `fall`)
      a.fallT -= dt; a.vy -= GRAV * dt; a.y += a.vy * dt; if (a.fallT <= 0) fallBack(a); return; }
    sp._collide(nx, nz, a.y, R_ACT, h, _col, a.mount ? a.mount.solid : null); nx = _col.x; nz = _col.z;
    if (a.grounded) {
      let g = sp.ground(nx, nz, a.y);
      if (g === null || g < a.y - STEP - 0.02) {
        if (sp._openEdge(nx, nz, a.y) && (a.team === 0 || a.kx || a.kz)) { a.grounded = false; a.vy = 0; a.fallY = a.y; if (g === null || a.y - g > 4 || g < sp.B.yMin) { a.falling = true; a.fallT = 1.2; emit('fall', a); } }
        else { // a closed ledge: slide along it
          let g1 = sp.ground(nx, oz, a.y), ok1 = g1 !== null && g1 >= a.y - STEP - 0.02, g2 = sp.ground(ox, nz, a.y), ok2 = g2 !== null && g2 >= a.y - STEP - 0.02;
          if (ok1 && (!ok2 || Math.abs(vx) >= Math.abs(vz))) { nz = oz; g = g1; } else if (ok2) { nx = ox; g = g2; } else { nx = ox; nz = oz; g = sp.ground(ox, oz, a.y); if (g === null) g = a.y; } }
      }
      if (a.grounded) { a.y = g > a.y ? Math.min(g, a.y + 6 * dt + (g - a.y) * 0.4) : Math.max(g, a.y - 8 * dt); a.gx = nx; a.gy = a.y; a.gz = nz; }
    } else {
      a.vy -= GRAV * dt; a.y += a.vy * dt; const g = sp.ground(nx, nz, a.y + 0.2);
      if (g !== null && a.y <= g) { const drop = a.fallY - g; a.y = g; a.grounded = true; a.vy = 0; if (drop > 2.5) { a.stag = Math.max(a.stag, 0.7); SND.at('land', a.x, a.y, a.z, 1); } else if (drop > 0.6) SND.at('land', a.x, a.y, a.z, 0.5); }
      else if (a.y < sp.B.yMin - 2) { a.falling = true; a.fallT = 0.4; emit('fall', a); }
    }
    a.x = nx; a.z = nz; const d = hyp(nx - ox, nz - oz); a.spd = dt > 0 ? d / dt : 0; a.moveT += d;
  }
  function fallBack(a) { a.falling = false; a.grounded = true; a.vy = 0; a.x = a.gx; a.y = a.gy; a.z = a.gz; a.kx = a.kz = 0;
    // step back from the edge
    const k = S.sp._nodeAt(a.x, a.z, a.y, 4); if (k >= 0 && S.sp._clr(k) < 2) { let best = k; for (let r = 1; r <= 3 && S.sp._clr(best) < 2; r++) for (let q = 0; q < 8; q++) { const n = S.sp._nodeAt(a.x + Math.sin(q * PI / 4) * r * 0.6, a.z + Math.cos(q * PI / 4) * r * 0.6, a.y, 0); if (n >= 0 && S.sp._clr(n) > S.sp._clr(best)) best = n; } a.x = S.sp._nodeX(best); a.z = S.sp._nodeZ(best); a.y = S.sp._nodeY(best); }
    if (a.team === 0) { a.inv = 1.5; if (!G.T.god) { a.hp = Math.max(1, a.hp - 25); a.lastHurt = S.time; a.regenT = 4; } if (a === S.cur) S.fadeT = 0.5; } else if (a.alive) { a.armor = 0; damage(a, 1e6, null, { part: 'body', force: true, fall: true }); } }
  // push apart the living: the crew walk through each other softly, enemies and crew shove
  function separate(dt) {
    const A = S.actors, n = A.length;
    for (let i = 0; i < n; i++) { const a = A[i]; if (!a.alive || a.down || a.vaultT > 0 || a.falling || a.mount) continue;
      for (let j = i + 1; j < n; j++) { const b = A[j]; if (!b.alive || b.down || b.vaultT > 0 || b.falling || b.mount) continue; const dx = b.x - a.x, dz = b.z - a.z; if (Math.abs(dx) > 0.8 || Math.abs(dz) > 0.8 || Math.abs(a.y - b.y) > 1.2) continue;
        const d = hyp(dx, dz), min = R_ACT * 2; if (d >= min) continue; const ux = d > 1e-4 ? dx / d : 1, uz = d > 1e-4 ? dz / d : 0, pen = (min - d);
        let wa = 0.5, wb = 0.5; if (a === S.cur) { wa = 0.12; wb = 0.88; } else if (b === S.cur) { wa = 0.88; wb = 0.12; } if (a.team === 0 && b.team === 0) { const k = Math.min(1, 9 * dt); wa *= k; wb *= k; }
        pushA(a, -ux * pen * wa, -uz * pen * wa); pushA(b, ux * pen * wb, uz * pen * wb); } }
  }
  function pushA(a, dx, dz) { const sp = S.sp; sp._collide(a.x + dx, a.z + dz, a.y, R_ACT, bodyH(a), _col); const g = sp.ground(_col.x, _col.z, a.y); if (g === null || g < a.y - STEP) return; a.x = _col.x; a.z = _col.z; }
  function teleportA(a, x, z, y, h) { a.x = x; a.z = z; const g = y === undefined || y === null ? S.sp.ground(x, z, a.y + 2) : S.sp.ground(x, z, y + 0.3); a.y = g === null ? (y || 0) : (y !== undefined && y !== null && Math.abs(g - y) > 1 ? y : g); if (h !== undefined && h !== null) { a.h = h; a.yaw = h; } a.gx = a.x; a.gy = a.y; a.gz = a.z; a.vy = 0; a.grounded = true; a.falling = false; a.kx = a.kz = 0; a.vaultT = 0; clearGoal(a); a.cover = null; }
  // is this point on screen (roughly: inside the camera frustum and not hidden behind a wall)?
  function onScreen(x, y, z, margin) { const c = S.H.camera, e = c.matrixWorldInverse.elements, vx = e[0] * x + e[4] * y + e[8] * z + e[12], vy = e[1] * x + e[5] * y + e[9] * z + e[13], vz = e[2] * x + e[6] * y + e[10] * z + e[14];
    if (vz > -0.3) return false; const th = Math.tan(c.fov * DEG / 2) * (margin || 1.1), ta = th * c.aspect; return Math.abs(vx) < -vz * ta && Math.abs(vy) < -vz * th; }

  /* ======================================================================= combat: rays, bullets, damage, projectiles, explosions */
  function raySphere(cx, cy, cz, r, ox, oy, oz, dx, dy, dz, best) { const fx = ox - cx, fy = oy - cy, fz = oz - cz, b = fx * dx + fy * dy + fz * dz, c = fx * fx + fy * fy + fz * fz - r * r; if (c > 0 && b > 0) return -1; const disc = b * b - c; if (disc < 0) return -1; const t = -b - Math.sqrt(disc); return t >= 0 && t < best ? t : -1; }
  // the ray against every actor: fills hit (actor, part 'head' | 'body' | 'legs' | 'shield'); returns true when one is closer than max
  function rayActors(ox, oy, oz, dx, dy, dz, max, hit, ignore, teamSkip) {
    let best = max, ba = null, part = 'body', bnx = 0, bny = 0, bnz = 0; const A = S.actors;
    for (let i = 0; i < A.length; i++) { const a = A[i]; if (a === ignore || a.gone || (!a.alive && a.deadT > 0.25) || a.team === teamSkip) continue;
      // quick reject: distance from the ray to the actor's axis
      const rx = a.x - ox, rz = a.z - oz, along = rx * dx + rz * dz; if (along < -1 || along > best + 1) continue; const px = rx - dx * along, pz = rz - dz * along; if (px * px + pz * pz > 1.2 && Math.abs(dy) < 0.98) continue;
      const hgt = a.down || !a.alive ? 0.5 : a.rollT > 0 ? 0.85 : a.crouch && a.coverK < 0.5 ? 0.95 : 1.47, rad = a.down || !a.alive ? 0.5 : (a.ai && a.ai.role === 'heavy' ? 0.42 : 0.3);
      let t = rayCylT(a.x, a.z, rad, a.y, a.y + hgt, ox, oy, oz, dx, dy, dz, best), p = 'body';
      if (t >= 0) { bnx = _hx; bny = _hy; bnz = _hz; if (oy + dy * t < a.y + 0.55 && !a.down && a.alive) p = 'legs'; }
      if (!a.down && a.alive) { const th = raySphere(a.x, a.y + hgt + 0.1, a.z, 0.165, ox, oy, oz, dx, dy, dz, t >= 0 ? t : best); if (th >= 0) { t = th; p = 'head'; bnx = -dx; bny = -dy; bnz = -dz; } }
      if (t < 0 || t >= best) continue;
      if (a.shield && a.alive && p !== 'legs' && !a.stag) { const f = -(dx * Math.sin(a.h) + dz * Math.cos(a.h)); if (f > 0.45) p = 'shield'; }
      best = t; ba = a; part = p; }
    if (!ba) return false;
    hit.t = best; hit.x = ox + dx * best; hit.y = oy + dy * best; hit.z = oz + dz * best; hit.nx = bnx; hit.ny = bny; hit.nz = bnz; hit.actor = ba; hit.part = part; hit.mat = part === 'shield' ? 'metal' : 'body'; hit.solid = null; hit.target = null; hit.tag = ba.tag; hit.floor = false; return true;
  }
  function boxExit(s, ox, oy, oz, dx, dy, dz) { let t1 = 1e9; if (dx !== 0) t1 = Math.min(t1, ((dx > 0 ? s.x1 : s.x0) - ox) / dx); if (dy !== 0) t1 = Math.min(t1, ((dy > 0 ? s.y1 : s.y0) - oy) / dy); if (dz !== 0) t1 = Math.min(t1, ((dz > 0 ? s.z1 : s.z0) - oz) / dz); return t1; }
  /* how big a bullet's mark and puff are, by weapon class (the kit's impact scale: its 1 is a hand-sized chip) */
  const IMPK = { pistol: 0.62, pistol2: 0.62, smg: 0.62, rifle: 0.78, shotgun: 0.55, sniper: 1.15, lmg: 0.85, mg: 1.2, minigun: 0.9 };
  const HITSND = { concrete: 'hitConcrete', metal: 'hitMetal', wood: 'hitConcrete', glass: 'hitGlass', dirt: 'hitDirt', plant: 'hitDirt', body: 'hitBody', water: 'hitDirt', sand: 'hitDirt' };
  function falloff(d, dist) { return dist <= d.r0 ? 1 : dist >= d.r1 ? d.min : lerp(1, d.min, (dist - d.r0) / (d.r1 - d.r0)); }
  function hurtSolid(s, dmg, by, x, y, z) { if (!s || !s.hp0 || !s.on) return false; s.hp -= dmg; if (s.hp > 0) return false; breakSolid(s, x, y, z); return true; }
  function breakSolid(s, x, y, z) { const sp = S.sp; sp._setSolid(s, false); if (x === undefined) { x = s.cx; z = s.cz; y = (s.y0 + s.y1) / 2; }
    const glass = s.mat === 'glass', n = glass ? (S.q === 'low' ? 8 : 18) : 8, cx = s.cx, cy = (s.y0 + s.y1) / 2, cz = s.cz;
    for (let i = 0; i < 3; i++) S.fx.burst(glass ? 'glass' : 'debris', lerp(s.x0, s.x1, rnd()), lerp(s.y0, s.y1, rnd()), lerp(s.z0, s.z1, rnd()), { n: n / 3 | 0, dir: _up, spread: 1.1, speed: 3.2, size: glass ? 0.16 : 0.2, life: 1.3, floor: s.y0 });
    SND.at(glass ? 'glassBig' : 'hitConcrete', cx, cy, cz, 1, 0.9); if (s.user && s.user.isObject3D) s.user.visible = false;
    if (s.tag) for (const o of S.sp.solids) if (o !== s && o.tag === s.tag && o.on && o.hp0) { o.hp = 0; sp._setSolid(o, false); if (o.user && o.user.isObject3D) o.user.visible = false; }
    emit('break', null, { tag: s.tag, x: cx, y: cy, z: cz, mat: s.mat }); }
  const _up = [0, 1, 0], _dir = [0, 0, 0], _to = { color: 0xffd9a0, speed: 320, width: 0.03 }, _fl = { color: 0xffb060, power: 1, life: 0.06 }, _bo = { n: 1, dir: _dir, spread: 0.3, speed: 2, size: 0.1, life: 0.8, color: 0, floor: 0 };
  /* one bullet. (ox, oy, oz) = where it really starts (the eye line), (mx, my, mz) = the muzzle the tracer is drawn from */
  function bullet(a, d, ox, oy, oz, dx, dy, dz, mx, my, mz, dmgK, tracer) {
    const sp = S.sp; let range = d.r1 * 2.2 + 30, sx = ox, sy = oy, sz = oz, k = dmgK, done = 0, ex = ox + dx * range, ey = oy + dy * range, ez = oz + dz * range, hitSomething = false;
    for (let pass = 0; pass < 3 && range > 0.5; pass++) {
      const hs = sp._ray(sx, sy, sz, dx, dy, dz, range, MODE_SHOT, _hit), ts = hs ? _hit.t : range;
      if (rayActors(sx, sy, sz, dx, dy, dz, ts, _hit2, a, a.team === 0 ? 0 : -1)) { const v = _hit2.actor, h = _hit2; ex = h.x; ey = h.y; ez = h.z; hitSomething = true;
        if (h.part === 'shield') { S.fx.impact('metal', h.x, h.y, h.z, -dx, -dy, -dz, 1); SND.at('hitMetal', h.x, h.y, h.z, 0.8); if (a === S.cur) S.hud.block = 0.25; if (d.chew) v.stag = Math.max(v.stag, 0.2); break; }
        if (v.team === a.team && !(a.ai && v === S.cur && false)) { break; } // no friendly fire from bullets
        const dist = hyp(h.x - ox, h.y - oy, h.z - oz); let dmg = d.dmg * falloff(d, dist) * k * (v.team === 0 || a !== S.cur ? 1 : h.part === 'head' ? d.head : h.part === 'legs' ? 0.8 : 1); // head shots are the player's own; nobody head-shots the crew
        _dmgO.part = h.part; _dmgO.x = h.x; _dmgO.y = h.y; _dmgO.z = h.z; _dmgO.dx = dx; _dmgO.dz = dz; _dmgO.w = d; _dmgO.expl = false; _dmgO.script = false; _dmgO.force = false; _dmgO.fall = false;
        damage(v, dmg, a, _dmgO); S.fx.impact('body', h.x, h.y, h.z, -dx, -dy, -dz, 0.8); break; }
      if (!hs) break;
      const h = _hit; ex = h.x; ey = h.y; ez = h.z; hitSomething = true; const dist = hyp(h.x - ox, h.y - oy, h.z - oz), dmg = d.dmg * falloff(d, dist) * k;
      if (h.target) { hitTarget(h.target, h.part, dmg, a, h.x, h.y, h.z); S.fx.impact(h.mat, h.x, h.y, h.z, h.nx, h.ny, h.nz, IMPK[d.cls] || 0.85); if (++S.hitSnd < 3) SND.at(HITSND[h.mat] || 'hitConcrete', h.x, h.y, h.z, 0.7); break; }
      S.fx.impact(h.mat, h.x, h.y, h.z, h.nx, h.ny, h.nz, IMPK[d.cls] || 0.85); if (++S.hitSnd < 3) SND.at(HITSND[h.mat] || 'hitConcrete', h.x, h.y, h.z, 0.6, 0.5);
      const s = h.solid; let through = false;
      if (s && s.hp0) { through = hurtSolid(s, dmg * (d.chew || 1), a, h.x, h.y, h.z); }
      const pk = d.pen ? d.pen[h.mat] : 0;
      if (!through && !(pk > 0 && s && s.t === 0 && !h.floor)) break;
      let adv = 0.05; if (!through) { adv = boxExit(s, h.x + dx * 0.001, h.y + dy * 0.001, h.z + dz * 0.001, dx, dy, dz); if (!(adv <= 0.6)) break; adv += 0.02; k *= pk; if (k * d.dmg < 2) break; }
      range -= h.t + adv; sx = h.x + dx * adv; sy = h.y + dy * adv; sz = h.z + dz * adv; ex = sx + dx * range; ey = sy + dy * range; ez = sz + dz * range; done++;
    }
    if (tracer) { _to.color = a.team === 0 ? 0xffe2a8 : (FACTION[a.faction] ? 0xffb07a : 0xffb07a); _to.width = d.cls === 'sniper' || d.cls === 'mg' ? 0.045 : 0.028; _to.speed = 340; S.fx.tracer(mx, my, mz, ex, ey, ez, _to); }
    // near-miss whizz for the player
    const p = S.cur; if (p && a.team !== 0 && p.alive) { const rx = p.x - ox, ry = eyeY(p) - oy, rz = p.z - oz, al = rx * dx + ry * dy + rz * dz, len = hyp(ex - ox, ey - oy, ez - oz); if (al > 1 && al < len + 0.5) { const qx = rx - dx * al, qy = ry - dy * al, qz = rz - dz * al, m = hyp(qx, qy, qz); if (m < 1.3 && m > 0.2) { p.sup = Math.min(1, p.sup + 0.16); if (S.time - S.whizT > 0.12) { S.whizT = S.time; SND.at('bulletWhiz', p.x + qx, eyeY(p) + qy, p.z + qz, 0.8); } } } }
    return hitSomething;
  }
  const _dmgO = { part: 'body', x: 0, y: 0, z: 0, dx: 0, dz: 0, w: null, expl: false, script: false, force: false, fall: false };
  function muzzleWorld(a, out) { const m = a.mount ? a.mount.model : a.wm; if (m && m.userData.muzzle && a.vis !== false) { m.userData.muzzle.getWorldPosition(out); if (S.root !== S.scene) S.root.worldToLocal(out); if (isFinite(out.x) && hyp(out.x - a.x, out.z - a.z) < 3) return out; }
    return out.set(a.x + Math.sin(a.yaw) * 0.6, eyeY(a) - 0.12, a.z + Math.cos(a.yaw) * 0.6); }
  /* fire the actor's weapon toward (tx, ty, tz). Handles ammo, rate, spread, effects, sound. Returns true when a shot left */
  function fire(a, tx_, ty_, tz_, accK) {
    const s = a.mount ? a.mount.slot : curSlot(a); if (!s) return false; const d = s.d;
    if (a.fireCd > 0 || a.reloadT > 0 || a.swapT > 0 || a.rollT > 0 || a.stag > 0 || a.vaultT > 0 || a.meleeT > 0 || a.throwT > 0) return false;
    if (S.peace && a.team === 0) return false;
    if (d.spin && a.spinK < 1) { a.spinning = 2; return false; }
    if (a.mount && a.hot) return false;
    if (d.mag > 0 && s.mag <= 0) { if (a === S.cur && S.time - a.dryT > 0.4) { a.dryT = S.time; SND.ui('dryFire', 0.7); } startReload(a); return false; }
    if (d.mag > 0) s.mag--; a.fireCd = 60 / d.rpm; a.lastShot = S.time; a.kickT = 1; if (d.pump) a.pumpT = d.pump;
    const H = S.H, mz = muzzleWorld(a, V.a), mx = mz.x, my = mz.y, mzz = mz.z;
    // origin: the eye line next to the weapon (so a muzzle poking through a wall cannot shoot through it)
    let ox = a.x, oy = eyeY(a) - 0.06, oz = a.z; if (a.mount) { ox = mx; oy = my; oz = mzz; } else { const rs = (a === S.cur ? S.cam.side : 1) * 0.16; ox -= Math.cos(a.yaw) * rs; oz += Math.sin(a.yaw) * rs; }
    let dx = tx_ - ox, dy = ty_ - oy, dz = tz_ - oz; const l = hyp(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
    const moveK = a.spd > 4.8 ? 1.5 : a.spd > 0.5 ? 1.15 : 1, base = lerp(d.spread, d.aim, a.aimK) * (a.crouch ? 0.8 : 1) * moveK, sprd = (base + a.bloom) * DEG * (accK || 1);
    a.bloom = Math.min(d.bloomMax, a.bloom + d.bloom);
    if (a.team === 0) S.stats.shots++;
    const kills0 = S.stats.kills.total, hits0 = S.stats.hits;
    if (d.proj) launch(a, d, mx, my, mzz, dx, dy, dz, sprd);
    else for (let i = 0; i < d.pellets; i++) { // a cone: a random point in a disc perpendicular to the direction
      const r = Math.sqrt(rnd()) * Math.tan(sprd), th = rnd() * TAU; let ux = -dz, uz = dx; const ul = hyp(ux, uz) || 1; ux /= ul; uz /= ul; const vx = -dy * uz, vy = dz * ux - dx * uz, vz = dy * ux;
      let bx = dx + (ux * Math.cos(th) + vx * Math.sin(th)) * r, by = dy + vy * Math.sin(th) * r, bz = dz + (uz * Math.cos(th) + vz * Math.sin(th)) * r; const bl = hyp(bx, by, bz); bx /= bl; by /= bl; bz /= bl;
      bullet(a, d, ox, oy, oz, bx, by, bz, mx, my, mzz, (a.team === 0 ? (a === S.cur ? 1 : S.squadDmg) : G.diff.dmg * S.enemyDmg) * (a.dmgK || 1), i < 3); }
    if (a.team === 0 && S.stats.hits > hits0) { /* counted in damage() */ }
    // effects
    const f = (a.mount ? a.mount.model : a.wm); if (f && f.userData.flash) { f.userData.flash.visible = true; f.userData.flash.rotation.z = rnd() * TAU; const k = d.cls === 'shotgun' || d.cls === 'sniper' || d.cls === 'mg' ? 0.5 : d.cls === 'pistol' ? 0.26 : 0.36; f.userData.flash.scale.set(k, k, k * 1.5); a.flashT = 0.045; }
    _fl.power = d.cls === 'shotgun' || d.cls === 'sniper' || d.cls === 'mg' || d.proj ? 1.6 : 1; _fl.life = 0.06; S.fx.flash(mx + dx * 0.15, my + dy * 0.15, mzz + dz * 0.15, _fl);
    if (d.shell && a.vdist < 30) { const e = f && f.userData.def ? f.userData.def.eject : null; _dir[0] = -Math.cos(a.yaw) * 0.9 - dx * 0.2; _dir[1] = 0.9; _dir[2] = Math.sin(a.yaw) * 0.9 - dz * 0.2; _bo.n = 1; _bo.dir = _dir; _bo.spread = 0.25; _bo.speed = 2.4; _bo.size = d.shell === 'g' ? 0.14 : 0.09; _bo.life = 1.6; _bo.color = d.shell === 'g' ? 0xb3261e : 0xc8a040; _bo.floor = a.y + 0.02; S.fx.burst('shell', mx - dx * 0.35, my, mzz - dz * 0.35, _bo); }
    if (d.proj && d.proj.kind === 'rocket') { _dir[0] = -dx; _dir[1] = 0.1; _dir[2] = -dz; _bo.n = 8; _bo.dir = _dir; _bo.spread = 0.5; _bo.speed = 6; _bo.size = 0.5; _bo.life = 0.9; _bo.color = 0x8a8a8a; S.fx.burst('smoke', a.x - dx * 0.9, my, a.z - dz * 0.9, _bo); if (a.wm && a.wm.userData.rocket) a.wm.userData.rocket.visible = false;
      for (const b of S.actors) if (b !== a && b.alive && !b.down) { const bx = b.x - a.x, bz = b.z - a.z, bd = hyp(bx, bz); if (bd < 3 && (bx * -dx + bz * -dz) / (bd || 1) > 0.7) { b.stag = Math.max(b.stag, 0.6); b.kx -= dx * 4; b.kz -= dz * 4; } } }
    // sound: automatic weapons are one looping voice when HAudio has loops, else the (gap-limited) one-shot
    if (d.loop && window.HAudio && HAudio.loop) { a.loopT = 0.12; if (!a.loopH) { a.loopH = SND.loop('gunAuto', { x: mx, y: my, z: mzz, kind: d.loop, rate: clamp(d.rpm / 1000, 0, 1), level: 1 }); if (!a.loopH) SND.at(d.snd, mx, my, mzz, 1, 0.8); } }
    else SND.at(d.snd, mx, my, mzz, a === S.cur ? 1 : 0.85, 0.8);
    if (a === S.cur) recoil(d); else if (a.team !== 0) ping(a);
    emit('fire', a, { weapon: s.name });
    if (d.mag > 0 && s.mag <= 0 && d.rk !== 'none' && a.team !== 0) startReload(a);
    noise(a, d.cls === 'pistol' ? 28 : 45);
    return true;
  }
  function startReload(a) { const s = curSlot(a); if (!s || a.mount || a.reloadT > 0) return false; const d = s.d; if (d.mag <= 0 || s.mag >= d.mag || (d.reserve >= 0 && s.reserve <= 0 && a.team === 0)) { if (a === S.cur && s.mag <= 0 && d.reserve >= 0 && s.reserve <= 0 && S.time - (a.noAmmoT || -9) > 1.5) { a.noAmmoT = S.time; autoSwap(a); } return false; }
    a.reloadDur = d.reload * (a.id === 'ido' ? 0.9 : 1); a.reloadT = a.reloadDur; a.reloadN = 0; a.aiming = a === S.cur ? a.aiming : false;
    SND.at('reloadOut', a.x, a.y + 1.2, a.z, a === S.cur ? 1 : 0.5); emit('reload', a, { weapon: s.name });
    if (a.team === 0 && a !== S.cur && S.time - a.lastSaid > 6 && rnd() < 0.4) crewBark(a, 'reload'); else if (a === S.cur && rnd() < 0.25) crewBark(a, 'reload');
    if (a.team !== 0 && rnd() < 0.3) enemyBark(a, 'reload'); return true; }
  function autoSwap(a) { for (let k = 1; k < a.slots.length; k++) { const i = (a.wi + k) % a.slots.length, s = a.slots[i]; if (s.mag > 0 || s.reserve !== 0) { equip(a, i); emit('weapon', a, { name: s.name }); return true; } } return false; }
  function reloadTick(a, dt) { if (a.reloadT <= 0) return; const s = curSlot(a); if (!s) { a.reloadT = 0; return; } const d = s.d; a.reloadT -= dt;
    if (d.rk === 'shell') { if (a.reloadT <= 0) { const inf = d.reserve < 0 || a.team !== 0; if (s.mag < d.mag && (inf || s.reserve > 0)) { s.mag++; if (!inf) s.reserve--; SND.at('reloadIn', a.x, a.y + 1.2, a.z, a === S.cur ? 0.9 : 0.4); }
        if (s.mag < d.mag && (inf || s.reserve > 0) && !(a === S.cur && S.inp.fire && s.mag > 0)) a.reloadT = a.reloadDur; else { a.reloadT = 0; SND.at('reloadBolt', a.x, a.y + 1.2, a.z, a === S.cur ? 0.9 : 0.4); a.fireCd = Math.max(a.fireCd, 0.25); } } }
    else if (a.reloadT <= 0) { const inf = d.reserve < 0 || a.team !== 0, need = d.mag - s.mag, take = inf ? need : Math.min(need, s.reserve); s.mag += take; if (!inf) s.reserve -= take; a.reloadT = 0; SND.at('reloadBolt', a.x, a.y + 1.2, a.z, a === S.cur ? 0.9 : 0.4); if (a.wm && a.wm.userData.rocket) a.wm.userData.rocket.visible = s.mag > 0; }
    else if (!a._rin && a.reloadT < a.reloadDur * 0.45) { a._rin = true; SND.at('reloadIn', a.x, a.y + 1.2, a.z, a === S.cur ? 0.9 : 0.4); }
    if (a.reloadT <= 0) a._rin = false; }
  function nextWeapon(a, dir) { if (a.slots.length < 2 || a.mount || a.down) return; equip(a, a.wi + (dir || 1)); SND.ui('click', 0.6); emit('weapon', a, { name: a.slots[a.wi].name }); }
  // someone made noise: sleeping / unaware enemies in earshot come alive
  function noise(a, r) { if (a.team !== 0) return; for (const e of S.enemies) { if (!e.alive || !e.ai || e.ai.state !== 'idle' && e.ai.state !== 'patrol') continue; if (!e.hostile && e.ai.calm) { if (hyp(e.x - a.x, e.z - a.z) < r * 0.6) alertActor(e, a); continue; } if (hyp(e.x - a.x, e.z - a.z) < r && Math.abs(e.y - a.y) < 8) alertActor(e, a); } }
  function alertActor(e, src) { if (!e.ai || !e.alive) return; const was = e.ai.state; e.awake = true; if (!e.hostile) { e.hostile = true; } if (was === 'idle' || was === 'patrol' || was === 'goto' && !e.ai.order) { e.ai.state = 'alert'; e.ai.t = 0.25 + rnd() * 0.35; if (src) { e.ai.lkx = src.x; e.ai.lky = src.y; e.ai.lkz = src.z; e.ai.lkT = S.time; } emit('alert', e, { tag: e.tag }); if (S.time - S.spotT > 3) { S.spotT = S.time; enemyBark(e, 'spot'); } } }

  /* ---- damage */
  function damage(a, dmg, by, o) {
    if (!S || !a.alive || a.gone) return; o = o || _dmgO0;
    if (!o.force) { if (a.inv > 0 || a.enter) return; if (a.team === 0 && (G.T.god || S.frozen)) return; if (a.down) return; }
    if (a.team !== 0) { if (a.tip) dmg *= 2; if (by && by.team === 0 && by !== S.cur && !o.expl && a.hp - dmg <= 0 && a.hp0 >= 60 && a.hp > a.hp0 * 0.5) dmg = a.hp - 1; }
    if (a.team === 0 && a.rollT > 0 && !o.expl) dmg *= 0.35;
    if (a.team === 0 && a.crouch && a.cover && !o.expl) dmg *= 0.75;
    if (a.team === 0 && !o.force && !o.fall) { // fairness for the crew (play-01): the arena's ease, no instant downs, somebody left to switch to
      if (by && by.team !== 0) dmg *= S.easeK;
      if (a === S.cur && by !== a) { // the player loses at most 70 % of his health in any 0.5 s, whatever hits him (a sniper, a blast, a shotgun, three at once)
        if (S.time - a.wndT > 0.5) { a.wndT = S.time; a.wndD = 0; } const room = Math.max(0, a.hp0 * 0.7 - a.wndD); if (dmg > room) dmg = room; a.wndD += dmg; }
      else if (a !== S.cur && S.cur && S.cur.alive && !S.cur.down && a.hp - dmg <= 0) { // an AI member does not go down while he is the last one standing beside the player
        let up = 0; for (const m of S.members) if (m !== a && m !== S.cur && m.alive && !m.down && !m.out && !m.away) up++;
        if (!up) { dmg = Math.max(0, a.hp - 1); a.inv = Math.max(a.inv, 0.8); } }
      if (dmg <= 0) return; }
    let arm = 0; if (a.armor > 0 && !o.fall) { arm = Math.min(a.armor, dmg * (a.team === 0 ? 0.66 : 0.75)); a.armor -= arm; dmg -= arm; if (a.armor <= 0) { SND.at('armorBreak', a.x, a.y + 1, a.z, 1); emit('armorBreak', a, { tag: a.tag }); if (a.team !== 0) a.stag = Math.max(a.stag, 0.9); } }
    a.hp -= dmg; a.lastHurt = S.time; a.lastHurtBy = by || null; a.regenT = 4;
    if (o.dx !== undefined && !o.script) { a.flx = clamp(a.flx + o.dx * 0.5, -1, 1); a.flz = clamp(a.flz + o.dz * 0.5, -1, 1); }
    if (by && by.team === 0 && a.team !== 0) { S.stats.hits++; if (by === S.cur) { S.hud.hitM = 0.16; S.hud.hitHead = o.part === 'head'; if (S.time - S.hitMT > 0.07) { S.hitMT = S.time; SND.ui('hitMarker', 0.55); } } }
    if (a === S.cur) { S.hud.hurt = Math.min(1, S.hud.hurt + dmg / 45); if (by) arc(by.x, by.z, dmg); S.cam.trauma = Math.min(1, S.cam.trauma + dmg / 110); if (S.time - S.hurtSndT > 0.25) { S.hurtSndT = S.time; SND.ui('hitBody', 0.7); } }
    if (a.tag || a.team === 0) emit('hit', a, { tag: a.tag, part: o.part, dmg, by: by ? by.id : null });
    if (a._on && a._on.hurt) emit('hurt', a, { dmg, by: by ? by.id : null });
    if (a.hp <= 0) { if (a.team === 0) goDown(a, by); else die(a, by, o); return; }
    if (a.team !== 0) { const heavy = a.ai && (a.ai.role === 'heavy' || a.ai.role === 'boss'); if (!heavy && (dmg > 34 || o.expl || rnd() < 0.22)) a.stag = Math.max(a.stag, o.expl ? 0.8 : 0.3); if (a.ai) { alertActor(a, by); a.ai.hurtT = S.time; if (by) { a.ai.lkx = by.x; a.ai.lky = by.y; a.ai.lkz = by.z; a.ai.lkT = S.time; } if (S.time - S.ehurtT > 4 && rnd() < 0.3) { S.ehurtT = S.time; enemyBark(a, 'hurt'); } } }
    else if (a !== S.cur && S.time - a.lastSaid > 8 && rnd() < 0.25) crewBark(a, 'hurt');
  }
  const _dmgO0 = { part: 'body' };
  function die(a, by, o) {
    a.alive = false; a.hp = 0; a.deadT = 0; a.stag = 0; a.dieDx = o && o.dx !== undefined ? o.dx : -Math.sin(a.h); a.dieDz = o && o.dz !== undefined ? o.dz : -Math.cos(a.h); a.dieHead = !!(o && o.part === 'head');
    { /* which way he goes down (the cast's directional falls): pushed back, forward, to a side; a head shot often folds him on his knees */ const fx = Math.sin(a.h), fz = Math.cos(a.h), fd = a.dieDx * fx + a.dieDz * fz, sd = -a.dieDx * fz + a.dieDz * fx; a.dieP = a.dieHead && !(o && o.expl) && rnd() < 0.5 ? 'dieKnees' : fd < -0.45 ? 'dieBack' : fd > 0.45 ? 'dieFront' : sd > 0 ? 'dieRight' : 'dieLeft'; a.dieH = a.h; }
    if (a.cover) { a.cover.taken = null; a.cover = null; } if (a.mount) leaveMount(a); if (a.loopH) { try { a.loopH.stop(0.1); } catch (e) {} a.loopH = null; }
    if (o && o.expl) { a.kx += (o.dx || 0) * 5; a.kz += (o.dz || 0) * 5; }
    const f = a.faction; S.stats.kills[f] = (S.stats.kills[f] || 0) + 1; S.stats.kills.total++; const head = !!(o && o.part === 'head'), crewKill = !!(by && by.team === 0);
    if (head && crewKill) S.stats.headshots++; let sc = Math.round(a.hp0 * (a.tip ? 2 : 1) * (head ? 1.5 : 1)); if (crewKill) { S.stats.score += sc; by.score += sc; }
    if (by === S.cur) { S.hud.killM = 0.5; S.hud.killHead = head; SND.ui('killMarker', 0.7); if (rnd() < 0.3) crewBark(by, 'kill'); } else if (crewKill && rnd() < 0.2 && S.time - by.lastSaid > 6) crewBark(by, 'kill');
    S.corpses.push(a); const lim = S.cap.corpses; let n = 0; for (const c of S.corpses) if (!c.gone) n++; if (n > lim) for (const c of S.corpses) if (!c.gone && c !== a && c.deadT < 5.2) { c.deadT = Math.max(c.deadT, 5.2); break; }
    if (a.spawn && a.spawn.drop !== false && S.dropRate > 0 && rnd() < S.dropRate && !o.fall) pickup(rnd() < 0.7 ? 'ammo' : rnd() < 0.6 ? 'health' : 'armor', a.x, a.y, a.z, { ttl: 40 });
    emit('kill', a, { tag: a.tag, kind: a.kind, faction: f, by: by ? by.id : null, head, part: o ? o.part : 'body' }); if (a._on && a._on.dead) emit('dead', a, { by: by ? by.id : null });
    if (a.tag && countTag(a.tag) === 0) emit('allDead', a, { tag: a.tag });
    if (countTag(null) === 0) { emit('allDead', a, { tag: null }); if (S.time - S.clearT > 12) { S.clearT = S.time; S.clearSay = 1.4; } for (const m of S.members) if (m.out) reviveA(m, null); }
  }
  function countTag(tag) { let n = 0; for (const e of S.enemies) if (e.alive && (tag === null || tag === undefined || e.tag === tag) && (e.hostile || tag)) n++; for (const w of S.queue) for (const q of w.list) if (tag === null || tag === undefined || (q.tag || w.tag) === tag) n++; return n; }
  function goDown(a, by) { a.hp = 0; a.down = true; a.downT = 30; a.stag = 0; a.rollT = 0; a.aiming = false; a.reloadT = 0; a.crouch = false; if (a.mount) leaveMount(a); if (a.cover) { a.cover.taken = null; a.cover = null; } clearGoal(a);
    a.prevWi = a.wi; let pi = a.slots.findIndex(s => s.d.cls === 'pistol' || s.d.cls === 'pistol2'); if (pi < 0) { a.slots.push(mkSlot('VESPER 9')); pi = a.slots.length - 1; a.downSlot = true; } equip(a, pi, true);
    S.stats.downs++; SND.at('downed', a.x, a.y + 0.5, a.z, 1); crewBark(a, 'downed', true); emit('down', a, { by: by ? by.id : null });
    let up = 0; for (const m of S.members) if (m.alive && !m.down && !m.out && !m.away) up++;
    if (up === 0 && !S.wiped) { S.wiped = true; S.wipeT = 1.6; }
    else if (a === S.cur) S.hud.downT = 0; }
  function reviveA(a, by) { if (!a.down && !a.out) return; a.down = false; a.out = false; a.hp = Math.round(a.hp0 * (by && by.id === 'nehorai' ? 0.7 : 0.45)); a.inv = 2; a.downT = 0; a.reviveT = 0;
    if (a.downSlot) { a.slots.pop(); a.downSlot = false; } equip(a, a.prevWi || 0, true); S.stats.revives++; SND.at('reviveUp', a.x, a.y + 1, a.z, 1); emit('revive', a, { by: by ? by.id : null }); if (by) crewBark(a, 'revived'); S.wiped = false; }

  /* ---- projectiles: frag (bounces, fuse), 40 mm (arms after a few metres, then bursts on impact), rocket */
  function projMesh(kind) { const P = S.projMesh[kind] || (S.projMesh[kind] = []); for (const m of P) if (!m.visible) { m.visible = true; return m; }
    const T = S.H.T; let m; if (kind === 'frag') m = weaponModel('FRAG', {}); else { const key = 'pj_' + kind; mcReset(S.H); const G2 = MC.geo[key] || (MC.geo[key] = buildGeo(T, kind === 'rocket' ? [['c', 0, C_OLV, 0.04, 0.04, 0.34, 0, 0, 0, 8], ['c', 0, C_DRK, 0.012, 0.04, 0.1, 0, 0, 0.22, 8], ['b', 0, C_DRK, 0.14, 0.006, 0.07, 0, 0, -0.15], ['b', 0, C_DRK, 0.006, 0.14, 0.07, 0, 0, -0.15]] : [['c', 0, C_BRS, 0.02, 0.02, 0.06, 0, 0, 0, 8], ['c', 0, C_OLV, 0.008, 0.02, 0.03, 0, 0, 0.045, 8]]));
      m = new T.Group(); const me = new T.Mesh(G2.main, gunMats(T, S.H, false)); me.userData.gnShared = true; m.add(me); }
    if (!m) m = new T.Group(); S.root.add(m); P.push(m); m.userData.gnProj = true; return m; }
  function launch(a, d, mx, my, mz, dx, dy, dz, sprd) { const p = d.proj; let pj = null; for (const q of S.projs) if (!q.on) { pj = q; break; } if (!pj) { if (S.projs.length >= 24) return; pj = { on: false }; S.projs.push(pj); }
    const r = sprd * 0.6; dx += rr(-r, r); dy += rr(-r, r); dz += rr(-r, r); const l = hyp(dx, dy, dz); dx /= l; dy /= l; dz /= l;
    pj.on = true; pj.kind = p.kind; pj.p = p; pj.x = mx; pj.y = my; pj.z = mz; pj.vx = dx * p.speed; pj.vy = dy * p.speed + (p.kind === 'gl' ? 1.6 : 0); pj.vz = dz * p.speed; pj.t = 0; pj.dist = 0; pj.by = a; pj.mesh = projMesh(p.kind); pj.smoke = 0; pj.rest = false; pj.dmgK = (a.team === 0 ? 1 : G.diff.dmg * S.enemyDmg);
    if (p.kind === 'rocket' && window.HAudio && HAudio.loop) pj.loop = SND.loop('rocketFly', { x: mx, y: my, z: mz, level: 1 }); return pj; }
  function throwFrag(a, tx_, ty_, tz_, fuse) { const d = W.FRAG, ox = a.x - Math.cos(a.yaw) * 0.2, oy = a.y + (a.down ? 0.5 : 1.5), oz = a.z + Math.sin(a.yaw) * 0.2; let dx = tx_ - ox, dy = ty_ - oy, dz = tz_ - oz; const dh = hyp(dx, dz) || 0.01, v = d.proj.speed, g = d.proj.grav;
    // the low arc that lands at the target (or 40 degrees when it is out of range)
    let ang; const disc = v * v * v * v - g * (g * dh * dh + 2 * dy * v * v); if (disc >= 0) ang = Math.atan2(v * v - Math.sqrt(disc), g * dh); else ang = 0.7; ang = clamp(ang, -0.3, 1.1);
    const c = Math.cos(ang); const pj = launch(a, d, ox, oy, oz, dx / dh * c, Math.sin(ang), dz / dh * c, 0); if (pj && fuse) pj.fuse = fuse; SND.at('grenadePin', ox, oy, oz, 0.8); return pj; }
  function projTick(dt) { const sp = S.sp;
    for (const pj of S.projs) { if (!pj.on) continue; const p = pj.p; pj.t += dt; let boom = false;
      if (!pj.rest) {
        if (p.accel) { const v = hyp(pj.vx, pj.vy, pj.vz), nv = Math.min(p.vmax, v + p.accel * dt), k = nv / (v || 1); pj.vx *= k; pj.vy *= k; pj.vz *= k; }
        pj.vy -= p.grav * dt; const sx = pj.vx * dt, sy = pj.vy * dt, sz = pj.vz * dt, l = hyp(sx, sy, sz);
        if (l > 1e-5) { const ux = sx / l, uy = sy / l, uz = sz / l; const hs = sp._ray(pj.x, pj.y, pj.z, ux, uy, uz, l + 0.05, MODE_SHOT, _hit); const ha = rayActors(pj.x, pj.y, pj.z, ux, uy, uz, hs ? _hit.t : l, _hit2, pj.by, pj.dist < 2 ? pj.by.team : -1);
          if (ha && p.kind !== 'frag') { pj.x = _hit2.x; pj.y = _hit2.y; pj.z = _hit2.z; boom = true; }
          else if (hs) { const h = _hit; pj.x = h.x + h.nx * 0.03; pj.y = h.y + h.ny * 0.03; pj.z = h.z + h.nz * 0.03; pj.dist += h.t;
            if (h.solid && h.solid.hp0 && h.solid.mat === 'glass') { hurtSolid(h.solid, 999, pj.by, h.x, h.y, h.z); }
            else if (p.kind === 'rocket' || (p.kind === 'gl' && pj.dist >= p.arm)) boom = true;
            else { const b = p.bounce || 0.3, dn = pj.vx * h.nx + pj.vy * h.ny + pj.vz * h.nz; pj.vx = (pj.vx - 2 * dn * h.nx) * (h.ny > 0.5 ? 0.62 : b); pj.vy = (pj.vy - 2 * dn * h.ny) * b; pj.vz = (pj.vz - 2 * dn * h.nz) * (h.ny > 0.5 ? 0.62 : b);
              if (Math.abs(dn) > 1.5) SND.at('grenadeBounce', pj.x, pj.y, pj.z, 0.7); if (h.ny > 0.5 && hyp(pj.vx, pj.vy, pj.vz) < 1.2) { pj.rest = true; pj.vx = pj.vy = pj.vz = 0; } } }
          else { pj.x += sx; pj.y += sy; pj.z += sz; pj.dist += l; } }
        if (pj.y < sp.B.yMin - 5) { pj.on = false; pj.mesh.visible = false; if (pj.loop) { pj.loop.stop(0.1); pj.loop = null; } continue; }
      }
      if (pj.t >= (pj.fuse || p.fuse)) boom = true;
      if (p.kind === 'rocket' || p.kind === 'gl') { pj.smoke -= dt; if (pj.smoke <= 0) { pj.smoke = p.kind === 'rocket' ? 0.022 : 0.05; _dir[0] = 0; _dir[1] = 0.2; _dir[2] = 0; _bo.n = 1; _bo.dir = _dir; _bo.spread = 0.3; _bo.speed = 0.6; _bo.size = p.kind === 'rocket' ? 0.4 : 0.16; _bo.life = p.kind === 'rocket' ? 1.3 : 0.5; _bo.color = 0xb0b0b0; S.fx.burst('smoke', pj.x, pj.y, pj.z, _bo); if (p.kind === 'rocket') { _bo.size = 0.3; _bo.life = 0.12; S.fx.burst('fire', pj.x, pj.y, pj.z, _bo); } } if (pj.loop) pj.loop.set({ x: pj.x, y: pj.y, z: pj.z, level: 1 }); }
      const m = pj.mesh; m.position.set(pj.x, pj.y, pj.z); if (pj.rest) { /* lies there */ } else if (p.kind === 'frag') { m.rotation.x += dt * 9; m.rotation.z += dt * 6; } else { V.b.set(pj.x + pj.vx, pj.y + pj.vy, pj.z + pj.vz); m.lookAt(V.b); }
      if (p.kind === 'frag' && pj.by.team !== 0 && S.cur && !pj.warned && hyp(S.cur.x - pj.x, S.cur.z - pj.z) < 7) { pj.warned = true; S.hud.nadeT = 2.2; const c = nearestCrew(pj.x, pj.z, S.cur); if (c && S.time - S.nadeSayT > 5) { S.nadeSayT = S.time; crewBark(c, 'grenade', true); } }
      if (boom) { pj.on = false; pj.warned = false; pj.fuse = 0; m.visible = false; if (pj.loop) { pj.loop.stop(0.1); pj.loop = null; } explode(pj.x, pj.y, pj.z, { r: p.r, dmg: p.dmg * pj.dmgK, by: pj.by, big: p.kind === 'rocket' }); } }
  }
  function nearestCrew(x, z, not) { let b = null, bd = 1e9; for (const m of S.members) { if (m === not || !m.alive || m.down || m.out || m.away) continue; const d = hyp(m.x - x, m.z - z); if (d < bd) { bd = d; b = m; } } return b; }
  const _eo = { r: 5, big: false };
  function explode(x, y, z, o) { if (!S) return; o = o || {}; const r = o.r || 5, dmg = o.dmg === undefined ? 150 : o.dmg, by = o.by || null, sp = S.sp;
    _eo.r = r; _eo.big = !!o.big; S.fx.explosion(x, y, z, _eo); SND.at(o.big || r > 6 ? 'explBig' : 'explSmall', x, y, z, 1, 1);
    const c = S.H.camera, cd = hyp(c.position.x - x, c.position.y - y, c.position.z - z); S.cam.trauma = Math.min(1, S.cam.trauma + clamp(1.5 - cd / (r * 3.2), 0, 1) * (o.big ? 1 : 0.75));
    const ey = y + 0.35;
    for (const a of S.actors) { if (!a.alive || a.gone) continue; const dx = a.x - x, dz = a.z - z, dy = chestY(a) - ey, d = hyp(dx, dy, dz); if (d > r) continue;
      if (d > 0.9 && !sp._clearShot(x, ey, z, a.x, chestY(a), a.z) && !sp._clearShot(x, ey, z, a.x, a.y + 0.25, a.z)) continue;
      let k = d < r * 0.3 ? 1 : lerp(1, 0.12, (d - r * 0.3) / (r * 0.7)), dm = dmg * k; const dh = hyp(dx, dz) || 1;
      if (by && by.team === 0 && a.team === 0) dm *= a === by ? 0.4 : 0.15; else if (by && by.team !== 0 && a.team !== 0) dm *= 0.5; else if (!by && a.team === 0) dm *= 0.6;
      if (a.team === 0 && dm > a.hp0 * 0.8) dm = a.hp0 * 0.8;
      a.kx += dx / dh * 7 * k; a.kz += dz / dh * 7 * k; _dmgO.part = 'body'; _dmgO.x = a.x; _dmgO.y = a.y + 1; _dmgO.z = a.z; _dmgO.dx = dx / dh; _dmgO.dz = dz / dh; _dmgO.expl = true; _dmgO.script = false; _dmgO.force = false; _dmgO.fall = false; _dmgO.w = null;
      damage(a, dm, by, _dmgO); _dmgO.expl = false; if (a.alive && !a.down && k > 0.4 && !(a.ai && a.ai.role === 'heavy')) a.stag = Math.max(a.stag, 0.9); }
    for (const s of sp.solids) { if (!s.on || !s.hp0) continue; const qx = clamp(x, s.x0, s.x1), qy = clamp(y, s.y0, s.y1), qz = clamp(z, s.z0, s.z1); if (hyp(qx - x, qy - y, qz - z) < r * 0.8) hurtSolid(s, dmg, by); }
    for (const t of S.targets.slice()) { if (t.dead) continue; let bp = null, bd = r; for (const p of t.parts) { const s = p.solid; if (!s.on) continue; const qx = clamp(x, s.x0, s.x1), qy = clamp(y, s.y0, s.y1), qz = clamp(z, s.z0, s.z1), d = hyp(qx - x, qy - y, qz - z); if (d < bd) { bd = d; bp = p; } } if (bp) hitTarget(t, bp, dmg * lerp(1, 0.25, bd / r) * (t.explK || 1), by, x, y, z, true); }
    for (const e of S.enemies) if (e.alive && e.ai && hyp(e.x - x, e.z - z) < 40) alertActor(e, by && by.team === 0 ? by : null);
    emit('explode', null, { x, y, z, r, by: by ? by.id : null });
  }

  /* ---- shootable things that are not people */
  function boxOf(obj, out) { V.box.setFromObject(obj); out[0] = V.box.min.x; out[1] = V.box.min.y; out[2] = V.box.min.z; out[3] = V.box.max.x; out[4] = V.box.max.y; out[5] = V.box.max.z; return out; }
  function mkDyn(b, mat, solid, target, part) { const s = { t: 0, id: -1, x0: b[0], y0: b[1], z0: b[2], x1: b[3], y1: b[4], z1: b[5], cx: (b[0] + b[3]) / 2, cz: (b[2] + b[5]) / 2, r: 0, mat: mat || 'metal', see: !solid, shoot: false, solid: !!solid, on: true, hp0: 0, hp: 0, tag: target ? target.tag : null, target, part, cover: null, vx: 0, vz: 0, px: 0, pz: 0 }; S.sp.dyn.push(s); return s; }
  function rmDyn(s) { const i = S.sp.dyn.indexOf(s); if (i >= 0) S.sp.dyn.splice(i, 1); }
  function target(o) {
    const t = { hp: o.hp === undefined ? 100 : o.hp, hp0: o.hp === undefined ? 100 : o.hp, mat: o.mat || 'metal', tag: o.tag || null, solid: !!o.solid, moving: !!o.moving, obj: o.obj || null, onHit: o.onHit || null, onDead: o.onDead || null, dead: false, parts: [], explK: o.explK === undefined ? 1 : o.explK, knock: o.knock === undefined ? true : o.knock, faction: o.faction || null, hostile: !!o.hostile, x: 0, y: 0, z: 0, isTarget: true,
      remove() { for (const p of this.parts) rmDyn(p.solid); const i = S ? S.targets.indexOf(this) : -1; if (i >= 0) S.targets.splice(i, 1); this.dead = true; } };
    const b = [0, 0, 0, 0, 0, 0]; const add = (name, src, hp, mul, mat) => { if (src.isObject3D) { src.updateWorldMatrix(true, true); boxOf(src, b); } else for (let i = 0; i < 6; i++) b[i] = src[i];
      const p = { name, obj: src.isObject3D ? src : null, hp: hp === undefined ? 0 : hp, hp0: hp === undefined ? 0 : hp, mul: mul === undefined ? 1 : mul, dead: false, solid: null, loc: null }; p.solid = mkDyn(b, mat || t.mat, t.solid, t, p);
      if (p.obj && t.moving) { // remember the box in the object's own frame: re-read every frame
        V.m.copy(p.obj.matrixWorld).invert(); let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; for (let i = 0; i < 8; i++) { V.a.set(i & 1 ? b[3] : b[0], i & 2 ? b[4] : b[1], i & 4 ? b[5] : b[2]).applyMatrix4(V.m); x0 = Math.min(x0, V.a.x); y0 = Math.min(y0, V.a.y); z0 = Math.min(z0, V.a.z); x1 = Math.max(x1, V.a.x); y1 = Math.max(y1, V.a.y); z1 = Math.max(z1, V.a.z); } p.loc = [x0, y0, z0, x1, y1, z1]; }
      t.parts.push(p); return p; };
    if (o.obj || o.box) add('body', o.obj || o.box, undefined, 1);
    for (const p of o.parts || []) if (p.obj || p.box) add(p.name, p.obj || p.box, p.hp, p.mul, p.mat);
    if (t.parts.length) { const s = t.parts[0].solid; t.x = s.cx; t.y = (s.y0 + s.y1) / 2; t.z = s.cz; }
    S.targets.push(t); return t;
  }
  function hitTarget(t, part, dmg, by, x, y, z, expl) { if (!t || t.dead) return; const name = part ? part.name : 'body';
    if (part && part.hp0 > 0 && !part.dead) { part.hp -= dmg; if (part.hp <= 0) { part.dead = true; part.hp = 0; if (t.onDead) { try { t.onDead(name, by); } catch (e) { console.error(e); } } } }
    const d2 = dmg * (part ? part.mul : 1); if (t.hp0 > 0) t.hp -= d2;
    if (by && by.team === 0) { S.stats.hits++; if (by === S.cur && !expl) { S.hud.hitM = 0.16; S.hud.hitHead = false; if (S.time - S.hitMT > 0.07) { S.hitMT = S.time; SND.ui('hitMarker', 0.5); } } }
    if (t.onHit) { try { t.onHit(name, dmg, by); } catch (e) { console.error(e); } }
    emit('hit', null, { tag: t.tag, part: name, dmg, target: t, x, y, z, by: by ? by.id : null });
    if (t.hp0 > 0 && t.hp <= 0 && !t.dead) { t.dead = true; t.hp = 0; if (by === S.cur) { S.hud.killM = 0.5; S.hud.killHead = false; SND.ui('killMarker', 0.7); } if (t.onDead) { try { t.onDead(null, by); } catch (e) { console.error(e); } } emit('targetDead', null, { tag: t.tag, target: t, x, y, z }); }
  }
  // moving targets: re-read their boxes, shove and knock down what they hit
  function targetsTick(dt) { for (const t of S.targets) { if (!t.moving) continue; for (const p of t.parts) { if (!p.obj || !p.loc) continue; const s = p.solid, L = p.loc; p.obj.updateWorldMatrix(true, false); const m = p.obj.matrixWorld; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
        for (let i = 0; i < 8; i++) { V.a.set(i & 1 ? L[3] : L[0], i & 2 ? L[4] : L[1], i & 4 ? L[5] : L[2]).applyMatrix4(m); x0 = Math.min(x0, V.a.x); y0 = Math.min(y0, V.a.y); z0 = Math.min(z0, V.a.z); x1 = Math.max(x1, V.a.x); y1 = Math.max(y1, V.a.y); z1 = Math.max(z1, V.a.z); }
        const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; if (dt > 0) { s.vx = (cx - s.cx) / dt; s.vz = (cz - s.cz) / dt; } s.x0 = x0; s.y0 = y0; s.z0 = z0; s.x1 = x1; s.y1 = y1; s.z1 = z1; s.cx = cx; s.cz = cz;
        if (p === t.parts[0]) { t.x = cx; t.y = (y0 + y1) / 2; t.z = cz; const sp2 = hyp(s.vx, s.vz); if (t.solid && sp2 > 0.05 && sp2 < 80) for (const a of S.actors) { if (!a.alive || a.enter || a.mount || a.falling || a.vaultT > 0 || a.y > y1 || a.y + 1.6 < y0) continue; if (!(a.x > x0 - 0.4 && a.x < x1 + 0.4 && a.z > z0 - 0.4 && a.z < z1 + 0.4)) continue;
            if (sp2 <= 4 || a.inv > 0 || t.knock === false || (t.knock === 'enemy' && a.team === 0)) { pushA(a, 0, 0); continue; } /* a slow mover (or one told not to knock) shoves whoever stands in it, the sleeping, the held and the frozen too */
            { a.kx += s.vx * 0.8; a.kz += s.vz * 0.8; a.stag = Math.max(a.stag, 1); _dmgO.part = 'body'; _dmgO.dx = s.vx / sp2; _dmgO.dz = s.vz / sp2; _dmgO.expl = true; _dmgO.force = false; _dmgO.script = false; _dmgO.fall = false; damage(a, a.team === 0 ? 30 : 70, null, _dmgO); _dmgO.expl = false; a.inv = Math.max(a.inv, 0.6); } } } } } }

  /* ---- barrels, pickups, mounted guns */
  function barrel(x, y, z, o) { o = o || {}; const g = propModel('barrel'); if (y === undefined || y === null) y = S.sp.ground(x, z, 100) || 0; g.position.set(x, y, z); g.rotation.y = rnd() * TAU; S.root.add(g);
    const b = { x, y, z, g, t: null, dead: false, fuse: -1, tag: o.tag || 'barrel', r: o.r || 5.5, dmg: o.dmg || 170 };
    b.t = target({ box: [x - 0.3, y, z - 0.3, x + 0.3, y + 0.9, z + 0.3], hp: 28, mat: 'metal', tag: b.tag, solid: true, onDead: (part, by) => { if (b.dead) return; b.dead = true; b.by = by; b.fuse = 0.05 + rnd() * 0.12; } });
    b.t.parts[0].solid.t = 1; b.t.parts[0].solid.r = 0.3; b.t.barrel = b; S.barrels.push(b); return b; }
  function barrelsTick(dt) { for (const b of S.barrels) { if (b.fuse < 0) continue; b.fuse -= dt; if (b.fuse <= 0) { b.fuse = -1; b.g.visible = false; b.t.remove(); explode(b.x, b.y + 0.5, b.z, { r: b.r, dmg: b.dmg, by: b.by && b.by.team === 0 ? b.by : null, big: true }); emit('barrel', null, { x: b.x, y: b.y, z: b.z, tag: b.tag }); } } }
  function pickup(kind, x, y, z, o) { o = o || {}; const isW = !!W[kind] && kind !== 'FRAG'; let g = isW ? weaponModel(kind, {}) : propModel(kind === 'frag' || kind === 'FRAG' ? 'frag' : kind); if (!g) return null; if (y === undefined || y === null) y = S.sp.ground(x, z, 100) || 0;
    const holder = new S.H.T.Group(); holder.add(g); if (isW) { g.rotation.set(0, 0, PI / 2); g.position.y = 0.5; } holder.position.set(x, y, z); S.root.add(holder);
    const p = { kind, isW, x, y, z, g: holder, on: true, ttl: o.ttl || 0, amount: o.amount, tag: o.tag || null, t: rnd() * 6, remove() { this.on = false; if (this.g.parent) this.g.parent.remove(this.g); } }; S.pickups.push(p); return p; }
  function pickupsTick(dt) { const a = S.cur; for (const p of S.pickups) { if (!p.on) continue; p.t += dt; p.g.rotation.y = p.t * 1.4; p.g.position.y = p.y + 0.12 + Math.sin(p.t * 2.2) * 0.05; if (p.ttl > 0) { p.ttl -= dt; if (p.ttl <= 0) { p.remove(); continue; } if (p.ttl < 4) p.g.visible = ((p.ttl * 6) | 0) % 2 === 0; }
      if (!a || !a.alive || a.down || p.isW) continue; if (Math.abs(a.x - p.x) > 1.1 || Math.abs(a.z - p.z) > 1.1 || Math.abs(a.y - p.y) > 1.5) continue; takePickup(a, p); } }
  function takePickup(a, p) { let ok = false, msg = '';
    if (p.kind === 'ammo') { for (const s of a.slots) if (s.d.reserve > 0) { const cap2 = s.d.reserve, add = Math.ceil(cap2 * 0.4); if (s.reserve < cap2) { s.reserve = Math.min(cap2, s.reserve + add); ok = true; } } const fr = LOADOUT.frags[a.id] || 2; if (a.frags < fr) { a.frags++; ok = true; } msg = 'gn_pk_ammo'; if (ok) SND.ui('pickupAmmo', 0.8); }
    else if (p.kind === 'health') { if (a.hp < a.hp0) { a.hp = Math.min(a.hp0, a.hp + (p.amount || 50)); ok = true; SND.ui('pickupHealth', 0.8); } msg = 'gn_pk_health'; }
    else if (p.kind === 'armor') { if (a.armor < 100) { a.armor = Math.min(100, a.armor + (p.amount || 50)); a.armor0 = 100; ok = true; SND.ui('pickupAmmo', 0.8); } msg = 'gn_pk_armor'; }
    else if (p.kind === 'frag' || p.kind === 'FRAG') { if (a.frags < 6) { a.frags += p.amount || 1; ok = true; SND.ui('pickupAmmo', 0.8); } msg = 'gn_pk_frag'; }
    else if (p.isW) { const have = a.slots.find(s => s.name === p.kind); if (have) { have.reserve = have.d.reserve; ok = true; } else { const old = a.slots[a.wi].name; a.slots[a.wi] = mkSlot(p.kind); equip(a, a.wi); p.kind = old; ok = true; const g2 = weaponModel(old, {}); p.g.clear(); if (g2) { g2.rotation.set(0, 0, PI / 2); g2.position.y = 0.5; p.g.add(g2); } SND.ui('pickupAmmo', 0.8); emit('pickup', a, { kind: a.slots[a.wi].name, weapon: true }); emit('weapon', a, { name: a.slots[a.wi].name }); return true; } }
    if (!ok) return false; p.remove(); if (a === S.cur && msg) hudToast(tx(msg)); emit('pickup', a, { kind: p.kind, tag: p.tag }); return true; }
  function mounted(o) { const T = S.H.T, m = { x: o.x, y: o.y === undefined ? (S.sp.ground(o.x, o.z, 100) || 0) : o.y, z: o.z, h: o.h || 0, arc: o.arc === undefined ? PI * 0.6 : o.arc, kind: o.kind || 'MOUNTED', user: null, yaw: o.h || 0, pitch: 0, slot: mkSlot(W[o.kind] ? o.kind : 'MOUNTED'), tag: o.tag || null, heat: 0, model: null, solid: null, own: !o.model };
      m.model = o.model || weaponModel('MOUNTED', {}); if (m.own && m.model) { m.model.position.set(m.x, m.y, m.z); m.model.rotation.y = m.h; S.root.add(m.model); }
      m.yawP = o.yawPivot || (m.model && m.model.userData.yaw) || null; m.pitchP = o.pitchPivot || (m.model && m.model.userData.pitch) || null;
      m.solid = mkDyn([m.x - 0.3, m.y, m.z - 0.3, m.x + 0.3, m.y + 1.0, m.z + 0.3], 'metal', true, null, null); m.solid.t = 1; m.solid.r = 0.3; m.solid.see = true; m.solid.shoot = true;
      m.remove = () => { if (m.user) leaveMount(m.user); rmDyn(m.solid); if (m.own && m.model && m.model.parent) m.model.parent.remove(m.model); const i = S.mounts.indexOf(m); if (i >= 0) S.mounts.splice(i, 1); };
      S.mounts.push(m); return m; }
  function takeMount(a, m) { if (m.user || a.mount || a.down) return false; m.user = a; a.mount = m; a.mountT = S.time; a.crouch = false; a.aiming = false; a.reloadT = 0; if (a.wm) a.wm.visible = false; if (a.wm2) a.wm2.visible = false; a.yaw = m.yaw; a.pitch = 0; mountPlace(a, m); if (a === S.cur) { S.cam.yaw = m.yaw; S.cam.pitch = -0.05; } emit('mount', a, { on: true, tag: m.tag }); return true; }
  function mountPlace(a, m) { a.x = m.x - Math.sin(m.yaw) * 0.85; a.z = m.z - Math.cos(m.yaw) * 0.85; a.h = m.yaw; const g = S.sp.ground(a.x, a.z, m.y + 0.5); if (g !== null) a.y = g; }
  function leaveMount(a) { const m = a.mount; if (!m) return; m.user = null; a.mount = null; a.spinK = 0; if (a.wm) a.wm.visible = a.drawn; if (a.wm2) a.wm2.visible = a.drawn; if (a.loopH) { try { a.loopH.stop(0.2); } catch (e) {} a.loopH = null; } emit('mount', a, { on: false, tag: m.tag }); }
  function mountsTick(dt) { for (const m of S.mounts) { if (m.heat > 0 && !(m.user && m.user.lastShot > S.time - 0.2)) m.heat = Math.max(0, m.heat - dt * 1.6); const a = m.user; if (a) { if (!a.alive || a.down) { leaveMount(a); continue; } m.yaw = m.h + clamp(wrapA(a.yaw - m.h), -m.arc, m.arc); m.pitch = clamp(a.pitch, -0.5, 0.6); a.yaw = m.yaw; mountPlace(a, m);
          if (a.lastShot > S.time - 0.12) { m.heat += dt; if (m.slot.d.heat && m.heat > m.slot.d.heat) { a.hot = true; } } if (a.hot && m.heat < 2) a.hot = false; }
        if (m.yawP) m.yawP.rotation.y = m.yaw - m.h; if (m.pitchP) m.pitchP.rotation.x = -m.pitch; } }

  /* ---- melee, grenades, abilities (the player's and the squad's verbs) */
  function melee(a) { if (a.meleeT > 0 || a.rollT > 0 || a.down || a.reloadT > 0 && false) return false; a.meleeT = 0.45; a.meleeHit = false; emit('melee', a); SND.at('whoosh', a.x, a.y + 1.2, a.z, 0.6); return true; }
  function meleeTick(a, dt) { if (a.meleeT <= 0) return; a.meleeT -= dt; if (!a.meleeHit && a.meleeT < 0.3) { a.meleeHit = true; const fx_ = Math.sin(a.yaw), fz_ = Math.cos(a.yaw); let best = null, bd = 1.9;
      for (const e of S.actors) { if (e === a || !e.alive || e.team === a.team || e.down) continue; const dx = e.x - a.x, dz = e.z - a.z, d = hyp(dx, dz); if (d < bd && Math.abs(e.y - a.y) < 1.2 && (dx * fx_ + dz * fz_) / (d || 1) > 0.35) { bd = d; best = e; } }
      if (best) { _dmgO.part = 'body'; _dmgO.dx = fx_; _dmgO.dz = fz_; _dmgO.expl = false; _dmgO.script = false; _dmgO.force = false; _dmgO.fall = false; best.kx += fx_ * 5; best.kz += fz_ * 5; best.stag = Math.max(best.stag, 0.8); if (best.shield) best.stag = 1.2; damage(best, a.team === 0 ? (a.id === 'hadar' ? 120 : 75) : 22 * G.diff.dmg, a, _dmgO); SND.at('meleeHit', best.x, best.y + 1.2, best.z, 1); if (a === S.cur) S.cam.trauma = Math.min(1, S.cam.trauma + 0.2); }
      else { // glass and other breakables in reach
        if (S.sp._ray(a.x, a.y + 1.2, a.z, fx_, 0, fz_, 1.5, MODE_SHOT, _hit) && _hit.solid && _hit.solid.hp0) hurtSolid(_hit.solid, 60, a, _hit.x, _hit.y, _hit.z); } } }
  function grenade(a, tx_, ty_, tz_) { if (a.frags <= 0 || a.throwT > 0 || a.rollT > 0 || a.mount || (S.peace && a.team === 0)) return false; a.frags--; a.throwT = 0.55; a.throwAt = [tx_, ty_, tz_]; a.thrown = false; emit('grenade', a); return true; }
  function throwTick(a, dt) { if (a.throwT <= 0) return; a.throwT -= dt; if (!a.thrown && a.throwT < 0.3) { a.thrown = true; throwFrag(a, a.throwAt[0], a.throwAt[1], a.throwAt[2]); } }
  function ability(a) { const id = a.id, ab = ABIL[id]; if (!ab || a.down || !a.alive) return false; if (a.abCd > 0) { if (a === S.cur) { SND.ui('deny', 0.6); hudToast(tx('gn_abNo')); } return false; }
    if (id === 'gefen') { let best = null, bs = 0; for (const e of S.enemies) { if (!e.alive || !e.hostile || e.enter) continue; const d = hyp(e.x - a.x, e.z - a.z); if (d > 70) continue; const sc = e.hp0 + e.armor0 - d * 0.3; if (sc > bs) { bs = sc; best = e; } } if (!best) { if (a === S.cur) hudToast(tx('gn_tipNone')); return false; } for (const e of S.enemies) e.tip = false; best.tip = true; best.marked = S.time + ab.dur; S.tipT = ab.dur; S.tipA = best; if (a === S.cur) hudToast(tx('gn_tip', { n: tx('gn_f_' + best.faction) })); }
    else if (id === 'yoav') { S.eyeT = ab.dur; for (const e of S.enemies) if (e.alive) e.marked = S.time + ab.dur; }
    else if (id === 'hadar') { for (const e of S.enemies) { if (!e.alive || !e.ai) continue; if (hyp(e.x - a.x, e.z - a.z) < 34) { e.pinned = ab.dur; if (e.ai.role !== 'heavy' && e.ai.role !== 'boss') e.stag = Math.max(e.stag, 0.3); } } a.dmgBoost = ab.dur; }
    else if (id === 'ido') { S.focusT = ab.dur; SND.ui('slowIn', 0.9); }
    else if (id === 'nehorai') { for (const m of S.members) if ((m.down || m.out) && hyp(m.x - a.x, m.z - a.z) < 30) reviveA(m, a); S.healT = ab.dur; S.healBy = a; }
    else if (id === 'erez') { for (const e of S.enemies) { if (!e.alive || !e.ai) continue; if (hyp(e.x - a.x, e.z - a.z) < 14) { e.stag = Math.max(e.stag, 1); if (e.ai.role !== 'heavy' && e.ai.role !== 'boss') e.pinned = 2.5; } } a.dmgBoost = ab.dur; } // BREACH (chapter 6)
    else if (id === 'dolev') { const f = aimPoint(a, 16); for (let i = 0; i < 4; i++) { const an = (i - 1.5) * 0.22, c = Math.cos(an), s = Math.sin(an), dx = f[0] - a.x, dz = f[2] - a.z; const pj = throwFrag(a, a.x + dx * c - dz * s, f[1], a.z + dz * c + dx * s, 1.5 + i * 0.16); } }
    a.abCd = ab.cd; a.abOn = ab.dur; SND.ui('abilityOn', 0.9); crewBark(a, 'ab', true); emit('ability', a, { name: id }); return true; }
  // where an actor is aiming, `dist` metres out (or the wall before it)
  const _ap = [0, 0, 0];
  function aimPoint(a, dist) { const cp = Math.cos(a.pitch), dx = Math.sin(a.yaw) * cp, dy = Math.sin(a.pitch), dz = Math.cos(a.yaw) * cp, ey = eyeY(a); let t = dist; if (S.sp._ray(a.x, ey, a.z, dx, dy, dz, dist, MODE_SHOT, _hit3)) t = _hit3.t; _ap[0] = a.x + dx * t; _ap[1] = ey + dy * t; _ap[2] = a.z + dz * t; return _ap; }

  /* ---- chatter */
  function say(who, text, o) { SAY.say(who, text, o); }
  // is a line on the subtitle band (or waiting for it)? The crew's own chatter never pushes an arena's line out of the queue
  function lineBusy() { if (window.HLAKit && HLAKit.say) { try { return !!(HLAKit.saying && HLAKit.saying()); } catch (e) { return false; } } return !!(SAY.cur || SAY.q.length); }
  function crewBark(a, kind, force) { if (!S || S.quiet || (!force && S.time - S.barkT < 2.5)) return; let k = 'gn_b_' + kind + '_' + a.id; if (!has(k)) k = 'gn_b_' + kind; if (!has(k)) return; const busy = lineBusy(); if (busy && !force) return; /* chatter waits for a free band; a call that matters (down, revive) goes out as the small unqueued line */
    S.barkT = S.time; a.lastSaid = S.time; say(a.id, txv(k), { dur: 2.2, bark: busy, name: busy ? nameOf(a.id) : undefined, color: busy ? ACC[a.id] : undefined }); }
  function enemyBark(a, kind) { if (!S || S.quiet || S.time - S.ebarkT < 3.2 || a.vdist > 45) return; let k = 'gn_e_' + a.faction + '_' + kind; if (!has(k)) k = 'gn_e_' + kind; if (!has(k)) return; S.ebarkT = S.time; say(a.faction, txv(k), { bark: true, dur: 1.7, name: tx('gn_f_' + (FACTION[a.faction] ? a.faction : 'enemy')), color: (FACTION[a.faction] || FACTION.enemy).css }); }

  /* ======================================================================= poses: locomotion from the rig, the weapon hold by our own two-bone arm IK
     Bones (HModels.BONES): 0 root 1 hips 2 spine 3 head 4 uArmL 5 fArmL 6 uArmR 7 fArmR 8 thighL 9 shinL 10 thighR 11 shinR.
     The weapon is a child of rig.group and is placed from the AIM (so it always points where the shots go); both hands
     are then solved onto its grips. Gefen (HD): the same on his proxy bones, then the weapon snaps to his real palm. */
  const IKL1 = 0.286, IKL2 = 0.292; let IKV = null;
  function bl(rig, n, t, k, w, mask) { try { if (rig.blendPose) rig.blendPose(n, t, k, w, mask); else if (HModels.blendPose) HModels.blendPose(rig, n, t, k, w, mask); } catch (e) {} }
  function spineFrame(B) { B[0].updateMatrix(); B[1].updateMatrix(); B[2].updateMatrix(); V.m.multiplyMatrices(B[0].matrix, B[1].matrix).multiply(B[2].matrix); V.m2.copy(V.m).invert(); }
  // target + pole in rig space (pre-scale); spineFrame() must be current. side +1 = the left arm
  function armIK(B, side, tx_, ty_, tz_, px, py, pz) {
    const T = S.H.T; if (!IKV) IKV = { v: new T.Vector3(), p: new T.Vector3(), u: new T.Vector3(), f: new T.Vector3(), x: new T.Vector3(), y: new T.Vector3(), z: new T.Vector3(), r: new T.Matrix4() };
    const U = side > 0 ? 4 : 6, F = side > 0 ? 5 : 7, D = IKV.v.set(tx_, ty_, tz_).applyMatrix4(V.m2).sub(B[U].position), P = IKV.p.set(px, py, pz).transformDirection(V.m2);
    const d0 = D.length() || 1e-4, d = clamp(d0, 0.06, IKL1 + IKL2 - 0.004); D.multiplyScalar(1 / d0);
    const ca = clamp((IKL1 * IKL1 + d * d - IKL2 * IKL2) / (2 * IKL1 * d), -1, 1), sa = Math.sqrt(1 - ca * ca), beta = PI - Math.acos(clamp((IKL1 * IKL1 + IKL2 * IKL2 - d * d) / (2 * IKL1 * IKL2), -1, 1));
    P.addScaledVector(D, -P.dot(D)); if (P.lengthSq() < 1e-8) P.set(0, -1, 0).addScaledVector(D, D.y); P.normalize();
    const u = IKV.u.copy(D).multiplyScalar(ca).addScaledVector(P, sa), f = IKV.f.copy(D).multiplyScalar(d).addScaledVector(u, -IKL1).normalize();
    const y = IKV.y.copy(u).negate(), z = IKV.z.copy(f).addScaledVector(u, -f.dot(u)); if (z.lengthSq() < 1e-8) z.set(0, 0, 1).addScaledVector(u, -u.z); z.normalize();
    IKV.r.makeBasis(IKV.x.crossVectors(y, z), y, z); B[U].rotation.setFromRotationMatrix(IKV.r, 'XYZ'); B[F].rotation.set(-beta, 0, 0);
  }
  const HOLD = { // grip relative to the right shoulder (aimed), low-ready pitch / yaw, spine twist, elbow poles
    long: { g: [0.07, -0.035, 0.25], lp: -0.72, ly: 0.5, tw: -0.4 }, pistol: { g: [0.17, 0.045, 0.44], lp: -0.85, ly: 0.1, tw: -0.08 }, akimbo: { g: [0.03, 0.02, 0.44], lp: -0.9, ly: 0, tw: 0 },
    shoulder: { g: [0.03, -0.03, 0.15], lp: -0.35, ly: 0.15, tw: -0.25 }, hip: { g: [-0.06, -0.52, 0.2], lp: -0.1, ly: 0.1, tw: -0.32 }, mounted: { g: [0, 0, 0], lp: 0, ly: 0, tw: 0 }, none: { g: [0, 0, 0], lp: 0, ly: 0, tw: 0 } };
  function poseActor(a, dt) {
    const rig = a.rig, g = rig.group, t = S.time, B = rig.bones;
    if (g.parent !== S.root) S.root.add(g);
    if (a.gone || a.hidden || a.away) { g.visible = false; return; }
    g.position.set(a.x, a.y, a.z); g.rotation.set(0, a.h, 0);
    if (!a.alive) { g.visible = true; if (S.castP.die && !rig.hd && a.dieP) { rig.setPose(a.dieP, t, clamp(a.deadT / 0.7, 0, 1)); g.rotation.y = a.dieH; } else { const u = clamp(a.deadT / 0.6, 0, 1); rig.setPose('fall', t, u * u * (3 - 2 * u)); g.rotation.y = Math.atan2(-a.dieDx, -a.dieDz); } if (a.deadT > 5.2) g.position.y = a.y - (a.deadT - 5.2) * 0.75; if (a.wm) a.wm.visible = false; if (a.wm2) a.wm2.visible = false; if (a.shield) a.shield.visible = a.deadT < 0.3; if (rig.shadow) rig.shadow.visible = a.deadT < 5; return; }
    if (a.enter && a.enter.kind === 'rappel') { rig.setPose('idle', t, 1); g.visible = true; B[4].rotation.set(-2.9, 0, 0.15); B[6].rotation.set(-2.9, 0, -0.15); B[8].rotation.x = -0.5; B[9].rotation.x = 0.9; B[10].rotation.x = -0.3; B[11].rotation.x = 0.7; if (a.wm) a.wm.visible = false; return; }
    if (a.falling) { rig.setPose('fall', t, 0.4); g.visible = true; g.rotation.x = 0.3; return; }
    g.visible = !(a === S.cur && S.cam.hideRig);
    if (a.down) { const mv = a.spd > 0.1; rig.setPose('down', t, mv ? 0.72 + 0.12 * Math.sin(a.moveT * 9) : a.reviveT > 0 ? 0.9 : 0.62); if (mv) { B[4].rotation.x += Math.sin(a.moveT * 9) * 0.3; B[6].rotation.x -= Math.sin(a.moveT * 9) * 0.3; } weaponRest(a); return; }
    if (a.rollT > 0) { const u = 1 - a.rollT / 0.62; rig.setPose('cover', t, 1); B[0].rotation.x = u * TAU; B[0].position.y = 0.42 * Math.sin(u * PI) + 0.1; g.rotation.y = Math.atan2(a.rollX, a.rollZ); weaponRest(a); return; }
    if (a.vaultT > 0) { const u = 1 - a.vaultT / a.vaultD; if (a.vaultKind === 'ladder') { rig.setPose('walk', a.moveT * 2 + t * 6, 0.6); B[4].rotation.set(-2.3 + Math.sin(t * 9) * 0.5, 0, 0.1); B[6].rotation.set(-2.3 - Math.sin(t * 9) * 0.5, 0, -0.1); } else { rig.setPose('run', t * 2, 1); B[0].rotation.x = 0.5 * Math.sin(u * PI); B[8].rotation.x = -1.5 * Math.sin(u * PI); B[9].rotation.x = 1.4 * Math.sin(u * PI); B[4].rotation.set(-1.2, 0, 0.3); B[5].rotation.x = -0.6; } weaponRest(a); return; }
    // locomotion
    const sp_ = a.spd, cr = a.crouch ? 1 - a.coverK : 0;
    if (a.stag > 0.25 && !a.shield) { if (S.castP.stag && !rig.hd) { /* the cast's stagger leans away from where the hit came from */ const sx = -a.flx, sz = -a.flz; rig.hitYaw = Math.abs(sx) + Math.abs(sz) > 0.02 ? Math.atan2(sx * Math.cos(a.h) - sz * Math.sin(a.h), sx * Math.sin(a.h) + sz * Math.cos(a.h)) : 0; rig.setPose('stagger', t, clamp(a.stag * 1.7, 0, 1.3)); } else rig.setPose('hurt', t, clamp(a.stag * 1.6, 0, 1.1)); weaponRest(a); return; }
    if (sp_ < 0.25) rig.setPose('idle', t, 1); else if (sp_ < 3.9 || cr > 0.5) rig.setPose('walk', a.moveT * (rig.hd ? 1 : 1.35), clamp(sp_ / 2.6, 0.3, 1)); else rig.setPose('run', a.moveT * (rig.hd ? 1 : 0.62), clamp(sp_ / 6, 0.5, 1));
    if (cr > 0.02 && !rig.hd) { // a low combat crouch on top of the cycle
      const sw = sp_ > 0.25 ? Math.sin(a.moveT * 4.2) * 0.35 : 0; B[1].position.y -= 0.5 * cr; B[8].rotation.x = lerp(B[8].rotation.x, -1.5 + sw, cr); B[9].rotation.x = lerp(B[9].rotation.x, 2.25 - sw * 0.4, cr); B[10].rotation.x = lerp(B[10].rotation.x, -0.95 - sw, cr); B[11].rotation.x = lerp(B[11].rotation.x, 2.2 + sw * 0.4, cr); B[2].rotation.x += 0.32 * cr; B[3].rotation.x -= 0.25 * cr; }
    else if (cr > 0.02) { bl(rig, 'kneel', t, 1, cr, 'lower'); B[1].position.y -= 0.0; }
    if (a.throwT > 0) { bl(rig, 'throw', t, clamp(1 - a.throwT / 0.55, 0, 1), 1, 'upper'); if (a.wm) a.wm.visible = false; if (a.wm2) a.wm2.visible = false; return; }
    if (a.useT > 0 || a.reviving) { bl(rig, 'kneel', t, 1, 1); weaponRest(a); return; }
    if (!a.drawn || !a.wm || (!a.w && !a.mount)) { if (a.wm) a.wm.visible = false; if (a.wm2) a.wm2.visible = false; return; }
    holdPose(a, rig, B, dt);
  }
  // not holding it up: the weapon stays in the right hand along the forearm
  function weaponRest(a) { const m = a.wm; if (!m) return; if (a.wm2) a.wm2.visible = false; const rig = a.rig; if (rig.hd || !a.drawn) { m.visible = false; return; } m.visible = true; const B = rig.bones, sc = rigScale(rig); spineFrame(B); B[6].updateMatrix(); B[7].updateMatrix(); V.m3.multiplyMatrices(V.m, B[6].matrix).multiply(B[7].matrix);
    V.a.set(0, -0.33, 0.03).applyMatrix4(V.m3).multiply(sc); m.position.copy(V.a); V.q.setFromRotationMatrix(V.m3); m.quaternion.copy(V.q).multiply(V.q2.setFromEuler(V.eu.set(PI / 2 - 0.2, 0, 0))); }
  function holdPose(a, rig, B, dt) {
    const T = S.H.T, d = a.mount ? a.mount.slot.d : a.w, hold = a.mount ? 'mounted' : d.hold, HP = HOLD[hold] || HOLD.long, m = a.wm, def = m.userData.def, sc = rigScale(rig), hd = !!rig.hd, t = S.time;
    const rdy = a.rdy, relYaw = clamp(wrapA(a.yaw - a.h), -1.4, 1.4) * rdy, pitch = clamp(a.pitch, -1.05, 1.05), cr = a.crouch ? 1 - a.coverK : 0;
    if (hd) bl(rig, 'aim2', t, 0, 1, 'upper');
    const fl = clamp(a.flx * Math.sin(a.h) + a.flz * Math.cos(a.h), -1, 1), fs = clamp(a.flx * Math.cos(a.h) - a.flz * Math.sin(a.h), -1, 1);
    // spine + head: a bladed stance, the lean into the aim, the flinch
    const tw = HP.tw * rdy, sx = (0.1 - pitch * 0.32) * rdy + 0.3 * cr - fl * 0.3 + (a.sprintK || 0) * 0.2, sy = relYaw * 0.55 + tw;
    B[2].rotation.set(lerp(B[2].rotation.x, sx, 0.5 + rdy * 0.5), lerp(B[2].rotation.y, sy, 0.3 + rdy * 0.7), fs * 0.2);
    B[3].rotation.set((-pitch * 0.5 - 0.06) * rdy - 0.2 * cr, (relYaw * 0.42 - tw) * (0.3 + rdy * 0.7), 0);
    spineFrame(B);
    const shR = V.a.copy(B[6].position).applyMatrix4(V.m).multiply(sc), shL = V.b.copy(B[4].position).applyMatrix4(V.m).multiply(sc);
    if (hold === 'mounted') { mountHands(a, rig, B, sc); return; }
    m.visible = true;
    // the weapon's attitude: low ready <-> on target, + recoil, + the reload tilt
    const ru = a.reloadT > 0 ? clamp(1 - a.reloadT / a.reloadDur, 0, 1) : -1, rk = ru >= 0 ? Math.sin(clamp(ru * 1.15, 0, 1) * PI) : 0, kick = a.kickT * a.kickT;
    const mel = a.meleeT > 0 ? Math.sin(clamp(1 - a.meleeT / 0.45, 0, 1) * PI) : 0, sw = a.swapT > 0 ? clamp(a.swapT / Math.max(0.15, d.draw), 0, 1) : 0;
    const wp = lerp(HP.lp, pitch, rdy) + kick * (d.cls === 'shotgun' || d.cls === 'sniper' ? 0.16 : 0.05) + rk * 0.38 - sw * 0.9 - mel * 0.2, wy = relYaw + lerp(HP.ly, 0, rdy) + rk * 0.25 + mel * 0.5;
    V.q.setFromEuler(V.eu.set(-wp, wy, rk * (hold === 'pistol' || hold === 'akimbo' ? 0.9 : 0.5) + mel * 0.6));
    // the grip: shoulder-relative in the aim frame (yaw only for the offset sideways, so the stock stays in the shoulder)
    const gx = HP.g[0], gy = HP.g[1] + (1 - rdy) * (hold === 'long' ? -0.2 : hold === 'pistol' || hold === 'akimbo' ? -0.2 : 0), gz = HP.g[2] - (1 - rdy) * (hold === 'pistol' || hold === 'akimbo' ? 0.16 : 0.05) - kick * 0.045 + mel * 0.3;
    const cy = Math.cos(wy), sy_ = Math.sin(wy), cp = Math.cos(wp * 0.6), sp2 = Math.sin(wp * 0.6);
    const base = hold === 'hip' ? V.c.set(shR.x, shR.y, shR.z) : hold === 'akimbo' ? V.c.set((shR.x + shL.x) / 2 - 0.15, shR.y, (shR.z + shL.z) / 2) : V.c.copy(shR);
    const fz = gz * cp, fy = gy + gz * sp2 * (hold === 'hip' ? 0.3 : 1);
    const grip = V.d.set(base.x + gx * cy + fz * sy_, base.y + fy, base.z - gx * sy_ + fz * cy);
    if (hold === 'long' && def.stock) { /* the stock sits in the shoulder pocket whatever the pitch */ }
    m.position.copy(grip); m.quaternion.copy(V.q);
    // hands. right: the wrist sits just behind / under the grip. left: the fore-end (or the reload moves)
    let lx = def.gripL[0], ly = def.gripL[1], lz = def.gripL[2];
    const u = m.userData;
    if (ru >= 0) { // the left hand: to the magazine, down to the belt, back up, home
      const mp = def.magPt; if (d.rk === 'shell') { const c = (ru * 1.0) % 1, s = Math.sin(c * PI); lx = lerp(mp[0] + 0.03, 0.1, 1 - s); ly = lerp(mp[1], -0.3, 1 - s); lz = lerp(mp[2], 0.02, 1 - s); }
      else { const k1 = sstep(0, 0.22, ru), k2 = sstep(0.28, 0.5, ru), k3 = sstep(0.5, 0.74, ru), k4 = sstep(0.8, 1, ru); lx = lerp(lx, mp[0], k1); ly = lerp(ly, mp[1], k1); lz = lerp(lz, mp[2], k1);
        const dn = k2 - k3; ly -= dn * 0.3; lx += dn * 0.12; lz -= dn * 0.1; lx = lerp(lx, def.gripL[0], k4); ly = lerp(ly, def.gripL[1], k4); lz = lerp(lz, def.gripL[2], k4);
        if (u.mag) { u.mag.position.set(0, -dn * 0.3, 0); u.mag.visible = !(ru > 0.36 && ru < 0.5); if (ru > 0.3 && !a._magFx) { a._magFx = true; if (a.vdist < 25) { m.localToWorld(V.e.set(mp[0], mp[1], mp[2])); _dir[0] = 0; _dir[1] = -0.2; _dir[2] = 0; _bo.n = 1; _bo.dir = _dir; _bo.spread = 0.2; _bo.speed = 1; _bo.size = 0.3; _bo.life = 1.8; _bo.color = 0x222427; _bo.floor = a.y + 0.03; S.fx.burst('debris', V.e.x, V.e.y, V.e.z, _bo); } } } }
    } else { if (a._magFx) a._magFx = false; if (u.mag && (u.mag.position.y !== 0 || !u.mag.visible)) { u.mag.position.set(0, 0, 0); u.mag.visible = true; } }
    if (u.pump) { const pk = a.pumpT > 0 ? Math.sin(clamp(1 - a.pumpT / d.pump, 0, 1) * PI) : 0; u.pump.position.z = -pk * 0.085; if (ru < 0) lz -= pk * 0.085; }
    if (u.barrels) u.barrels.rotation.z += a.spinK * 38 * dt;
    if (u.flash && u.flash.visible) { a.flashT -= dt; if (a.flashT <= 0) u.flash.visible = false; }
    const wr = IKV ? IKV.f : V.e; V.e.set(-0.012, -0.04, -0.07).applyQuaternion(V.q).add(grip);
    const rx = V.e.x / sc.x, ry = V.e.y / sc.y, rz = V.e.z / sc.z;
    V.e.set(lx, ly, lz).applyQuaternion(V.q).add(grip); const lhx = V.e.x / sc.x, lhy = V.e.y / sc.y, lhz = V.e.z / sc.z;
    armIK(B, -1, rx, ry, rz, -0.55, -0.75, -0.35);
    if (hold === 'akimbo') { const m2 = a.wm2; if (m2) { m2.visible = true; m2.quaternion.copy(V.q); m2.position.set(grip.x + 0.3 * cy, grip.y, grip.z - 0.3 * sy_); V.e.set(0.012, -0.04, -0.07).applyQuaternion(V.q).add(m2.position); armIK(B, 1, V.e.x / sc.x, V.e.y / sc.y, V.e.z / sc.z, 0.55, -0.75, -0.35); const f2 = m2.userData.flash; if (f2 && f2.visible) { a.flash2T = (a.flash2T || 0) - dt; if (a.flash2T <= 0) f2.visible = false; } } }
    else if (hold === 'pistol' && (rdy < 0.5 || a.spd > 5)) { /* one-handed low carry: the left arm swings with the walk */ }
    else armIK(B, 1, lhx, lhy, lhz, 0.5, -0.8, -0.2);
    if (hd) { // Gefen: his own skeleton follows the proxy; put the weapon into his real palm
      try { rig.update(); const hR = rig.handR, hh = hR.parent; V.e.copy(hR.position).applyQuaternion(hh.quaternion).add(hh.position); m.position.copy(V.e); m.position.add(V.e.set(0, 0.01, 0.0).applyQuaternion(V.q));
        if (hold === 'akimbo' && a.wm2) { const hL = rig.handL, h2 = hL.parent; V.e.copy(hL.position).applyQuaternion(h2.quaternion).add(h2.position); a.wm2.position.copy(V.e); } } catch (e) {} }
    if (a.shield) { a.shield.visible = true; }
  }
  function mountHands(a, rig, B, sc) { const mo = a.mount, p = mo.pitchP || mo.model; if (!p) return; if (a.wm) a.wm.visible = false; if (a.wm2) a.wm2.visible = false; p.updateWorldMatrix(true, false); rig.group.updateMatrixWorld(); V.m3.copy(rig.group.matrixWorld).invert();
    const u = mo.model.userData; if (u.flash && u.flash.visible) { a.flashT -= S.dt; if (a.flashT <= 0) u.flash.visible = false; }
    V.e.set(0.08, 0, -0.33).applyMatrix4(p.matrixWorld).applyMatrix4(V.m3); const lx = V.e.x / sc.x, ly = V.e.y / sc.y, lz = V.e.z / sc.z; V.e.set(-0.08, 0, -0.33).applyMatrix4(p.matrixWorld).applyMatrix4(V.m3);
    armIK(B, -1, V.e.x / sc.x, V.e.y / sc.y, V.e.z / sc.z, -0.6, -0.7, -0.3); armIK(B, 1, lx, ly, lz, 0.6, -0.7, -0.3); }
  // timers that drive the pose (called for every living actor)
  function poseTimers(a, dt) {
    const up = a.aiming || S.time - a.lastShot < (a.team === 0 ? 1.6 : 1.0) || a.reloadT > 0 || a.mount || (a.ai && a.ai.ready) || a.meleeT > 0;
    a.rdy = damp(a.rdy, up && a.drawn ? 1 : 0, up ? 16 : 5, dt); a.aimK = damp(a.aimK, a.aiming ? 1 : 0, a.w ? 3.2 / Math.max(0.08, a.w.ads) * 0.6 : 12, dt); if (a.aimK > 0.995) a.aimK = 1; if (a.aimK < 0.005) a.aimK = 0;
    a.coverK = damp(a.coverK, a.crouch && (a.aiming || S.time - a.lastShot < 0.5) && a.popUp ? 1 : 0, 11, dt);
    a.kickT = Math.max(0, a.kickT - dt * 9); if (a.pumpT > 0) a.pumpT -= dt; a.flx *= Math.exp(-7 * dt); a.flz *= Math.exp(-7 * dt);
    if (a.w) a.bloom = Math.max(0, a.bloom - a.w.rec * dt); if (a.fireCd > 0) a.fireCd -= dt; if (a.swapT > 0) a.swapT -= dt; if (a.stag > 0) a.stag -= dt; if (a.inv > 0) a.inv -= dt; if (a.sup > 0) a.sup = Math.max(0, a.sup - dt * 0.45); if (a.pinned > 0) a.pinned -= dt;
    const d = a.mount ? a.mount.slot.d : a.w; if (d && d.spin) { const want = a.spinning > 0 ? 1 : 0; a.spinK = clamp(a.spinK + (want ? dt / d.spin : -dt / 0.6), 0, 1); if (a.spinning > 0) a.spinning--; }
    if (a.loopH) { a.loopT -= dt; if (a.loopT <= 0) { try { a.loopH.stop(0.12); } catch (e) {} a.loopH = null; } else { try { a.loopH.set({ x: a.x, y: a.y + 1.3, z: a.z, level: 1 }); } catch (e) {} } }
    reloadTick(a, dt); meleeTick(a, dt); throwTick(a, dt);
  }

  /* ======================================================================= input, the player's controller, the camera */
  function newInput() { return { mx: 0, mz: 0, lookX: 0, lookY: 0, fire: false, aim: false, reload: false, next: 0, nade: false, roll: false, crouch: false, sprint: false, use: false, useHeld: false, melee: false, ability: false, shoulder: false, switchTo: null, action: null }; }
  function bindInput() {
    const H = S.H, cv = H.canvas, L = S.listeners;
    const add = (el, ev, fn, opt) => { el.addEventListener(ev, fn, opt); L.push([el, ev, fn, opt]); };
    add(cv, 'mousedown', e => { if (!S || S.touch) return; if (!H.mouse.locked && !S.o.noLock) return; if (e.button === 0) S.mb |= 1; else if (e.button === 2) S.mb |= 2; });
    add(window, 'mouseup', e => { if (!S) return; if (e.button === 0) S.mb &= ~1; else if (e.button === 2) S.mb &= ~2; });
    add(window, 'blur', () => { if (S) S.mb = 0; });
    add(cv, 'wheel', e => { if (!S) return; e.preventDefault(); if (!H.paused) S.wheel += e.deltaY > 0 ? 1 : -1; }, { passive: false });
    add(window, 'keydown', e => { if (S && e.code === 'Tab') e.preventDefault(); });
    add(document, 'pointerlockchange', () => { if (!S) return; if (document.pointerLockElement !== cv) { S.mb = 0; if (S.hadLock && G.active && !H.paused && !S.frozen && !Input.touchMode && !(window.HHack && HHack.active) && H.interior === S.int) { try { H.pause(); } catch (e) {} } S.hadLock = false; } else S.hadLock = true; });
  }
  function unbindInput() { for (const l of S.listeners) l[0].removeEventListener(l[1], l[2], l[3]); S.listeners.length = 0; }
  // Tab, 1-7 and X never reach the rest of the game while HGun is open (the HCrew switcher would eat them otherwise); parked, X is the story's
  function grabKeys() { const P = Input.pressed, k = S.keys; k.tab = false; k.n = 0; k.x = false; if (P.has('Tab')) { k.tab = true; P.delete('Tab'); } for (let i = 1; i <= 7; i++) if (P.has('Digit' + i)) { k.n = i; P.delete('Digit' + i); } if (P.has('KeyX') && !S.parked) { k.x = true; P.delete('KeyX'); } }
  function readInput(dt) {
    const I = S.inp, H = S.H; I.mx = I.mz = 0; I.lookX = I.lookY = 0; I.reload = I.nade = I.roll = I.crouch = I.use = I.melee = I.ability = I.shoulder = false; I.next = 0; I.switchTo = null; I.action = null; I.sprint = false; I.useHeld = false;
    const touch = S.touch = !!Input.touchMode, tb = S.tb, k = S.keys;
    if (H.paused) { S.mb = 0; tb.fire = false; }
    if (S.frozen || S.parked || S.hold > 0 || (window.HHack && HHack.active)) { I.fire = false; I.aim = false; H.mouse.dx = H.mouse.dy = 0; S.wheel = 0; S.mb = 0; S.aimLast = null; for (const n in tb.p) tb.p[n] = false; tb.dx = tb.dy = 0; return; }
    if (G.T.bot) { H.mouse.dx = H.mouse.dy = 0; S.wheel = 0; botInput(dt); return; }
    const mv = H.moveInput(); I.mx = mv.x; I.mz = -mv.y;
    const a = S.cur, fovK = a && a.w ? Math.tan(lerp(62, a.w.fov, a.aimK) * DEG / 2) / Math.tan(31 * DEG) : 1;
    if (!touch) {
      const sens = 0.0023 * G.sens * fovK; I.lookX = -H.mouse.dx * sens; I.lookY = -H.mouse.dy * sens * (G.invertY ? -1 : 1); H.mouse.dx = H.mouse.dy = 0;
      I.fire = !!(S.mb & 1); I.aim = !!(S.mb & 2);
      I.reload = H.pressed('KeyR'); I.next = H.pressed('KeyQ') ? 1 : S.wheel; S.wheel = 0; I.nade = H.pressed('KeyG'); I.roll = H.pressed('Space'); I.crouch = H.pressed('KeyC'); I.sprint = H.key('ShiftLeft', 'ShiftRight');
      I.use = H.pressed('KeyE'); I.useHeld = H.key('KeyE'); I.melee = H.pressed('KeyF'); I.ability = k.x; I.shoulder = H.pressed('KeyV');
      for (const ac of S.actions) if (ac.on && ac.key && H.pressed(ac.key)) I.action = ac;
    } else {
      H.mouse.dx = H.mouse.dy = 0; const st = Input.sticks.aim, sens = 0.0062 * G.sensTouch * fovK;
      if (st) { if (S.aimLast && S.aimLast.id === st.id) { let dx = st.x - S.aimLast.x, dy = st.y - S.aimLast.y; const sp_ = hyp(dx, dy), acc = 1 + clamp((sp_ - 6) / 30, 0, 0.9); I.lookX = -dx * sens * acc; I.lookY = -dy * sens * acc * 0.8; } S.aimLast = S.aimLast || { id: 0, x: 0, y: 0 }; S.aimLast.id = st.id; S.aimLast.x = st.x; S.aimLast.y = st.y; } else if (S.aimLast) S.aimLast.id = -1;
      I.lookX -= tb.dx * sens; I.lookY -= tb.dy * sens * 0.8; tb.dx = tb.dy = 0;
      I.fire = tb.fire; I.aim = tb.aim; const p = tb.p; I.reload = p.reload; I.next = p.weapon ? 1 : 0; I.nade = p.nade; I.roll = p.roll; I.crouch = p.crouch; I.use = p.use; I.useHeld = tb.use; I.melee = p.melee; I.ability = p.ability; I.shoulder = false;
      if (p.action) I.action = p.action; for (const n in p) p[n] = false;
      I.sprint = mv.mag > 0.94 && I.mz > 0.55 && !I.aim && !I.fire; if (H.key('Space')) I.roll = true;
    }
    if (k.tab) I.switchTo = 'next'; else if (k.n) I.switchTo = S.order[k.n - 1] || null;
  }
  /* what is under the reticle: S.aim = { x, y, z, d, actor, target, part } */
  function aimRay(a) {
    const c = S.cam, cp = Math.cos(c.pitch), dx = Math.sin(c.yaw) * cp, dy = Math.sin(c.pitch), dz = Math.cos(c.yaw) * cp, A = S.aim, t0 = Math.max(0, c.dist - 0.15), ox = c.px + dx * t0, oy = c.py + dy * t0, oz = c.pz + dz * t0;
    let t = 160; A.actor = null; A.target = null; A.part = null; const hs = S.sp._ray(ox, oy, oz, dx, dy, dz, t, MODE_SHOT, _hit3); if (hs) { t = _hit3.t; A.target = _hit3.target; A.part = _hit3.part; }
    if (rayActors(ox, oy, oz, dx, dy, dz, t, _hit2, a, -1)) { t = _hit2.t; A.actor = _hit2.actor; A.target = null; A.part = _hit2.part; }
    A.x = ox + dx * t; A.y = oy + dy * t; A.z = oz + dz * t; A.d = t + t0; A.dx = dx; A.dy = dy; A.dz = dz;
  }
  // the enemy nearest to the centre of the screen inside `cone` degrees (line of sight needed): fills S.as
  function assistScan(a, cone) {
    const c = S.cam, A = S.as, cp = Math.cos(c.pitch), dx = Math.sin(c.yaw) * cp, dy = Math.sin(c.pitch), dz = Math.cos(c.yaw) * cp, ey = eyeY(a); A.actor = null; A.ang = 9; let best = Math.cos(cone * DEG);
    for (const e of S.enemies) { if (!e.alive || e.enter || !e.hostile || e.gone) continue; const ty = e.y + (e.crouch && e.coverK < 0.5 ? 0.75 : 1.25), rx = e.x - c.px, ry = ty - c.py, rz = e.z - c.pz, d = hyp(rx, ry, rz); if (d < 1 || d > 70) continue; const dot = (rx * dx + ry * dy + rz * dz) / d; if (dot < best) continue;
      if (!S.sp._clearShot(a.x, ey, a.z, e.x, ty, e.z) && !S.sp._clearShot(a.x, ey, a.z, e.x, e.y + 1.5, e.z)) continue; best = dot; A.actor = e; A.x = e.x; A.y = ty; A.z = e.z; A.d = d; A.ang = Math.acos(clamp(dot, -1, 1)); A.yaw = Math.atan2(rx, rz); A.pitch = Math.atan2(ry, hyp(rx, rz)); }
    return A.actor;
  }
  function recoil(d) { const c = S.cam, k = (S.cur.aimK > 0.5 ? 0.8 : 1) * (S.cur.crouch ? 0.85 : 1) * (S.touch ? 0.55 : 1), up = d.kick[0] * DEG * k, sd = d.kick[1] * DEG * k * rr(-1, 1); c.pitch = clamp(c.pitch + up, -1.25, 1.2); c.yaw += sd; c.recP += up * 0.72; c.recRate = d.kickRec; c.kickFov = Math.min(1, c.kickFov + (d.cls === 'shotgun' || d.cls === 'sniper' ? 0.7 : 0.18)); c.trauma = Math.min(1, c.trauma + (d.cls === 'shotgun' || d.cls === 'sniper' || d.proj ? 0.22 : d.cls === 'mg' || d.cls === 'lmg' ? 0.07 : 0.035)); }
  function control(a, dt) {
    const I = S.inp, c = S.cam, sp = S.sp, touch = S.touch, T_ = S.time;
    // ---- look (+ aim assist: slow-down, magnetism and snap on the phone; a whisper of bullet magnetism on the desktop)
    let lx = I.lookX, ly = I.lookY; const as = S.as; let asA = null;
    if (!S.peace && a.alive) { asA = assistScan(a, touch ? (a.aiming ? 9 : 7) : 1.6);
      if (touch && asA) { const near = clamp(1 - as.ang / (7 * DEG), 0, 1); const slow = 1 - 0.5 * near; lx *= slow; ly *= slow;
        const pull = (I.fire || a.aiming ? 3.4 : (Math.abs(I.mx) + Math.abs(I.mz) + Math.abs(lx) * 40 > 0.05 ? 1.5 : 0)) * near * dt; if (pull > 0) { c.yaw += clamp(wrapA(as.yaw - c.yaw), -pull, pull); c.pitch += clamp(as.pitch - c.pitch, -pull, pull); } }
      if (touch && a.aiming && !S.wasAim) { const sn = assistScan(a, 16); if (sn) { c.yaw = dampA(c.yaw, as.yaw, 1, 1); c.pitch = lerp(c.pitch, as.pitch, 0.85); } }
    }
    S.wasAim = a.aiming;
    c.yaw = wrapA(c.yaw + lx); c.pitch = clamp(c.pitch + ly, -1.25, 1.2);
    if (c.recP > 0) { const r = Math.min(c.recP, (c.recRate || 8) * dt * (c.recP * 3 + 0.02)); c.pitch -= r; c.recP -= r; if (Math.abs(ly) > 0.002 && ly < 0) c.recP = Math.max(0, c.recP + ly); }
    a.yaw = c.yaw; a.pitch = c.pitch;
    if (I.shoulder) { c.side = -c.side; }
    if (!a.alive) return;
    // ---- crew switching, arena actions, ability
    if (I.switchTo) { const id = I.switchTo === 'next' ? nextMember(a.id) : I.switchTo; if (id && id !== a.id) { if (!setActive(id, true)) { SND.ui('deny', 0.5); } else return; } }
    if (I.action) pressAction(I.action);
    if (I.ability) ability(a);
    const d = a.mount ? a.mount.slot.d : a.w;
    // ---- movement
    const mag = Math.min(1, hyp(I.mx, I.mz)), fx_ = Math.sin(c.yaw), fz_ = Math.cos(c.yaw), rx_ = -fz_, rz_ = fx_;
    let wx = fx_ * I.mz + rx_ * I.mx, wz = fz_ * I.mz + rz_ * I.mx; const wl = hyp(wx, wz); if (wl > 1) { wx /= wl; wz /= wl; }
    if (a.mount) { a.vx = a.vz = 0; a.spd = 0; a.aiming = I.aim; }
    else if (a.falling || a.vaultT > 0) { moveActor(a, 0, 0, dt); }
    else {
      if (I.crouch && !a.down) { a.crouch = !a.crouch; if (!a.crouch && a.cover) { a.cover = null; emit('cover', a, { on: false }); } }
      a.sprint = I.sprint && I.mz > 0.4 && mag > 0.5 && !a.down && !I.aim && !(I.fire && !S.peace) && a.stag <= 0 && a.reloadT <= 0; if (a.sprint && a.crouch) { a.crouch = false; if (a.cover) { a.cover = null; emit('cover', a, { on: false }); } }
      a.sprintK = damp(a.sprintK || 0, a.sprint ? 1 : 0, 7, dt);
      const aimWant = I.aim && !a.sprint && a.rollT <= 0 && !S.peace && a.swapT <= 0; if (aimWant !== a.aiming) { a.aiming = aimWant; emit('aim', a, { on: aimWant }); }
      // links: a ladder or a drop is taken by pushing into its foot for a moment, a vault link with Space
      if (sp.links.length && a.grounded && !a.down && a.rollT <= 0 && a.stag <= 0 && playerLink(a, wx, wz, wl, fx_, fz_, I.roll, dt)) { a.aiming = false; a.sprint = false; a.vx = a.vz = 0; return; }
      // roll / vault
      if (I.roll && a.rollT <= 0 && !a.down && a.stag <= 0 && T_ - (a.rollEnd || -9) > 0.25 && a.grounded) { let dx = wx, dz = wz; if (wl < 0.2) { dx = fx_; dz = fz_; } else { dx /= Math.min(1, wl) || 1; dz /= Math.min(1, wl) || 1; const l2 = hyp(dx, dz); dx /= l2; dz /= l2; }
        if (!tryVault(a, dx, dz)) { a.rollT = 0.62; a.rollX = dx; a.rollZ = dz; a.aiming = false; a.reloadT > 0 && (a.reloadT += 0.2); emit('roll', a); SND.at('whoosh', a.x, a.y + 0.5, a.z, 0.5); } }
      let speed = a.down ? 0.95 : S.peace ? (a.sprint ? 5.6 : 3.3) : a.crouch && a.coverK < 0.5 ? 2.4 : a.aiming ? 2.7 : a.sprint ? 6.5 : 4.7; if (d && !S.peace) speed *= d.move || 1; if (a.stag > 0) speed *= 0.3; if (a.meleeT > 0) speed *= 0.5; if (a.id === 'ido') speed *= 1.05;
      // the touch stick: speed follows the thumb. The inner half walks / jogs as before (normal speed x deflection), the outer half
      // ramps on to the sprint speed (full stick = today's top speed); the sprint STATE (enemy sight, camera, FOV) still needs the outer edge
      if (touch && !a.down && !a.aiming && !(a.crouch && a.coverK < 0.5) && mag > 0.05) { const base = S.peace ? 3.3 : 4.7, top = S.peace ? 5.6 : 6.5;
        const ok = !I.aim && !(I.fire && !S.peace) && a.stag <= 0 && a.reloadT <= 0, fwd = clamp((I.mz / mag - 0.4) / 0.25, 0, 1), u = clamp((mag - 0.5) / 0.5, 0, 1);
        speed = base + (ok ? (top - base) * fwd * u * Math.sqrt(u) / mag : 0); if (d && !S.peace) speed *= d.move || 1; if (a.stag > 0) speed *= 0.3; if (a.meleeT > 0) speed *= 0.5; if (a.id === 'ido') speed *= 1.05; }
      if (S.focusT > 0 && S.H.timeScale < 1) speed *= 1.5;
      if (a.rollT > 0) { a.rollT -= dt; const u = 1 - a.rollT / 0.62, v = lerp(8.2, 3.6, u); a.vx = a.rollX * v; a.vz = a.rollZ * v; if (a.rollT <= 0) { a.rollEnd = T_; a.h = Math.atan2(a.rollX, a.rollZ); } }
      else { const k = 1 - Math.exp(-(mag > 0.05 ? 13 : 16) * dt); a.vx += (wx * speed - a.vx) * k; a.vz += (wz * speed - a.vz) * k; }
      if (a.useT > 0 || a.reviving) { a.vx *= 0.2; a.vz *= 0.2; }
      moveActor(a, a.vx, a.vz, dt);
      // heading: toward the aim when aiming / firing, else toward the run
      const faceAim = a.aiming || T_ - a.lastShot < 1.0 || a.throwT > 0 || a.meleeT > 0 || a.reloadT > 0 && a.spd < 0.5 || a.down;
      if (faceAim) a.h = dampA(a.h, c.yaw, 20, dt); else if (a.spd > 0.4 && a.rollT <= 0) a.h = dampA(a.h, Math.atan2(a.vx, a.vz), 12, dt); else if (!S.peace && Math.abs(wrapA(c.yaw - a.h)) > 1.25) a.h = dampA(a.h, c.yaw, 5, dt);
      // cover: crouched beside a cover box (pop up to fire over low cover)
      a.coverT = (a.coverT || 0) - dt; if (a.coverT <= 0) { a.coverT = 0.15; const cv = a.crouch ? sp._coverNear(a.x, a.z, a.y, 0, 0, 1.0, false) : null; if (cv !== a.cover) { a.cover = cv; emit('cover', a, { on: !!cv }); } a.popUp = !!(a.crouch && sp._coverNear(a.x, a.z, a.y, fx_, fz_, 1.3, true)); }
      footsteps(a, dt);
    }
    // ---- the reticle + weapons
    aimRay(a); const A = S.aim;
    if (S.peace) { if ((I.fire || I.aim) && !S.drawAsk) { S.drawAsk = true; emit('draw', a); } return; }
    if (a.down && a.reviveT > 0) return;
    if (I.next && a.rollT <= 0) nextWeapon(a, I.next);
    if (I.reload) startReload(a);
    if (I.melee) melee(a);
    if (I.nade && !a.down) { const f = aimPoint(a, 26); grenade(a, f[0], f[1], f[2]); }
    // target point: the reticle, bent a little toward the assisted enemy
    let px = A.x, py = A.y, pz = A.z, onEnemy = !!(A.actor && A.actor.team !== 0 && A.actor.alive);
    if (!onEnemy && asA && as.ang < (touch ? 3.2 : 0.9) * DEG * (a.aiming ? 1 : 1.4)) { px = as.x; py = as.y; pz = as.z; onEnemy = true; }
    S.onEnemy = onEnemy;
    // fire: automatic = held; semi = a press (buffered); the phone holds to repeat and may auto-fire on a target
    const auto = d && d.auto; let want = false; if (I.fire && !S.prevFire) S.fireBuf = 0.2; S.prevFire = I.fire; if (S.fireBuf > 0) S.fireBuf -= dt;
    if (auto) want = I.fire; else want = S.fireBuf > 0 || (touch && I.fire);
    if (touch && G.autoFire && !I.fire && onEnemy && (a.aiming || (asA && as.d < 22))) { S.autoT += dt; if (S.autoT > 0.16) want = true; } else S.autoT = 0;
    if (d && d.spin && (I.fire || want)) a.spinning = 2;
    if (want && d) { if (fire(a, px, py, pz, 1)) { S.fireBuf = 0; if (!auto && touch) a.fireCd *= 1.15; } }
  }
  /* the player at the foot of a link: returns true when he has started across. A two-way link works from either end, a drop only from its top.
     The push must point along the link (for a vertical ladder: at its foot); 0.16 s of it, so brushing past a ladder does not climb it. */
  function playerLink(a, wx, wz, wl, fwx, fwz, space, dt) {
    const L = S.sp.links; let best = null, bx = 0, by = 0, bz = 0, bd = 1e9, bdx = 0, bdz = 0;
    for (let i = 0; i < L.length; i++) { const l = L[i]; if (l.off) continue;
      for (let e = 0; e < 2; e++) { if (e === 1 && !l.both) break;
        const sx = e ? l.bx : l.ax, sy = e ? l.by : l.ay, sz = e ? l.bz : l.az, tx = e ? l.ax : l.bx, ty = e ? l.ay : l.by, tz = e ? l.az : l.bz;
        if (Math.abs(sy - a.y) > 0.8) continue; const d = hyp(sx - a.x, sz - a.z); if (d > (l.kind === 'vault' ? 1.15 : 0.95) || d >= bd) continue;
        let dx = tx - sx, dz = tz - sz; const pl = hyp(dx, dz); if (pl > 0.25) { dx /= pl; dz /= pl; } else if (d > 0.15) { dx = (sx - a.x) / d; dz = (sz - a.z) / d; } else { dx = fwx; dz = fwz; }
        if (l.kind === 'vault') { if (!space || (wl > 0.2 ? (wx * dx + wz * dz) / wl : fwx * dx + fwz * dz) < 0.35) continue; }
        else if (wl < 0.3 || (wx * dx + wz * dz) / wl < 0.55) continue;
        best = l; bd = d; bx = tx; by = ty; bz = tz; bdx = dx; bdz = dz; } }
    if (!best) { a.linkT = 0; return false; }
    if (best.kind !== 'vault') { a.linkT = (a.linkT || 0) + dt; if (a.linkT < 0.16) return false; }
    a.linkT = 0; if (a.cover) { a.cover = null; emit('cover', a, { on: false }); } a.crouch = false; hop(a, bx, by, bz, best.kind); a.h = Math.atan2(bdx, bdz); SND.at(best.kind === 'ladder' ? 'footSoft' : 'whoosh', a.x, a.y + 0.6, a.z, 0.5); return true; }
  function tryVault(a, dx, dz) { const sp = S.sp, s = sp._coverNear(a.x, a.z, a.y, dx, dz, 0.75, true); if (!s || s.t !== 0 || s.y1 - a.y > 1.25) return false;
    const w = Math.abs(dx) > Math.abs(dz) ? s.x1 - s.x0 : s.z1 - s.z0; if (w > 1.3) return false; const lx = a.x + dx * (w + 1.5), lz = a.z + dz * (w + 1.5), g = sp.ground(lx, lz, a.y + 0.3); if (g === null || Math.abs(g - a.y) > 0.5) return false;
    sp._collide(lx, lz, g, R_ACT, 1.7, _col); if (_col.hit && hyp(_col.x - lx, _col.z - lz) > 0.25) return false; hop(a, _col.x, g, _col.z, 'vault'); a.h = Math.atan2(dx, dz); SND.at('whoosh', a.x, a.y + 0.6, a.z, 0.5); return true; }
  function footsteps(a, dt) { if (a.spd < 1.2 || a.rollT > 0 || a.down) return; a.stepD = (a.stepD || 0) + a.spd * dt; const len = a.sprint ? 1.9 : 1.45; if (a.stepD > len) { a.stepD = 0; if (a === S.cur || a.vdist < 14) SND.at('footSoft', a.x, a.y, a.z, a === S.cur ? (a.crouch ? 0.25 : 0.5) : 0.3); } }
  function nextMember(id) { const L = S.order; let i = L.indexOf(id); for (let k = 1; k <= L.length; k++) { const m = memberOf(L[(i + k) % L.length]); if (m && canSwitchTo(m)) return m.id; } return null; }
  function memberOf(id) { for (const m of S.members) if (m.id === id) return m; return null; }
  function canSwitchTo(m) { return !!m && m.alive && !m.out && !m.away && !m.falling && (!S.o.allow || S.o.allow.indexOf(m.id) >= 0) && (!S.allow || S.allow.indexOf(m.id) >= 0); }
  function setActive(id, user) { const m = memberOf(id), prev = S.cur; if (!m || m === prev) return !!m; if (!canSwitchTo(m)) { if (user) hudToast(tx(m && m.away ? 'gn_switchFar' : m && (m.out) ? 'gn_switchDown' : 'gn_switchNo', { n: nameOf(id) })); return false; }
    if (prev) { prev.aiming = false; prev.sprint = false; if (prev.mount) leaveMount(prev); prev.ai = prev.ai || squadBrain(prev); prev.vx = prev.vz = 0; /* the player's cover is a box, the AI's a cover point: hand none over */ if (prev.cover) { prev.cover = null; emit('cover', prev, { on: false }); } prev.popUp = false; }
    if (prev && prev.down && !m.down && m.alive) { m.inv = Math.max(m.inv, 1.5); m.hp = Math.max(m.hp, Math.round(m.hp0 * 0.5)); m.wndT = -9; } // the second chance: taking over a friend while you are down gives him a breath
    if (m.mount) leaveMount(m); S.cur = m; m.isPlayer = true; if (prev) prev.isPlayer = false; clearGoal(m); if (m.cover) { m.cover.taken = null; m.cover = null; } m.reviving = null;
    const c = S.cam; c.yaw = m.yaw = (m.ai && m.ai.tgt ? Math.atan2(m.ai.tgt.x - m.x, m.ai.tgt.z - m.z) : m.h); c.pitch = 0; m.pitch = 0; c.recP = 0; c.snap = true; S.mb = 0; S.tb.fire = false; S.fireBuf = 0; S.prevFire = false;
    if (user) { S.flash = 0.22; SND.ui('switchUp', 0.7); } S.hud.dirty = true; emit('switch', m, { from: prev ? prev.id : null, user: !!user }); return true; }
  function pressAction(ac) { if (!ac.on || ac.cd > 0) { SND.ui('deny', 0.5); return; } const m = S.cur; if (ac.can) { let ok = false; try { ok = ac.can(m, aimed()) !== false; } catch (e) {} if (!ok) { SND.ui('deny', 0.5); return; } } ac.cd = ac.cooldown || 0; try { ac.onPress && ac.onPress(m, aimed()); } catch (e) { console.error('HGun.action', e); } }
  function aimed() { if (!S) return null; return S.aim.actor && S.aim.actor.alive ? S.aim.actor : S.aim.target || null; }

  /* ---- uses: the E prompt (arena points, revive, weapon pickups, mounted guns) */
  function usesTick(dt) {
    const a = S.cur, I = S.inp; let best = null, bd = 1e9, kind = '';
    if (a && a.alive && !a.falling && !S.frozen) {
      if (a.mount) { best = a.mount; kind = 'unmount'; }
      else {
        if (!a.down) for (const m of S.members) { if (m === a || !m.down || m.out) continue; const d = hyp(m.x - a.x, m.z - a.z); if (d < 1.9 && Math.abs(m.y - a.y) < 1.5 && d < bd) { bd = d; best = m; kind = 'revive'; } }
        if (!best && !a.down) { for (const u of S.uses) { if (!u.on) continue; const d = hyp(u.x - a.x, u.z - a.z); if (d > u.r || Math.abs((u.y || 0) - a.y) > 2.2 || d >= bd) continue; if (u.can) { let ok = false; try { ok = u.can(a) !== false; } catch (e) {} if (!ok) continue; } bd = d; best = u; kind = 'use'; }
          if (!S.peace) { for (const p of S.pickups) { if (!p.on || !p.isW) continue; const d = hyp(p.x - a.x, p.z - a.z); if (d < 1.5 && Math.abs(p.y - a.y) < 1.5 && d < bd) { bd = d; best = p; kind = 'take'; } }
            for (const m of S.mounts) { if (m.user) continue; const d = hyp(m.x - a.x, m.z - a.z); if (d < 1.7 && Math.abs(m.y - a.y) < 1.5 && d < bd) { bd = d; best = m; kind = 'mount'; } } } } }
    }
    const U = S.useCur; if (U.o !== best) { U.o = best; U.kind = kind; U.prog = 0; U.label = ''; if (a) a.useT = 0; if (best) { const hold = kind === 'revive' ? (a.id === 'nehorai' ? 1.0 : 2.2) : kind === 'use' ? best.hold || 0 : 0; U.hold = hold;
        U.label = kind === 'revive' ? tx('gn_p_revive', { n: nameOf(best.id) }) : kind === 'take' ? tx(a.slots.find(s => s.name === best.kind) ? 'gn_p_take' : 'gn_p_swap', { w: best.kind }) : kind === 'mount' ? tx('gn_p_mount') : kind === 'unmount' ? tx('gn_p_unmount') : (best.label || ''); if (hold > 0) U.label += ' ' + tx('gn_p_hold'); } S.hud.dirty = true; }
    if (!best) { if (a) { a.reviving = null; a.useT = 0; } return; } /* nothing in reach: never leave the 'busy hands' slow-down armed (a once-only use point used to leave it on) */
    if (U.hold > 0) { if (I.useHeld || I.use) { U.prog += dt / U.hold; a.useT = 0.15; if (kind === 'revive') { a.reviving = best; best.reviveT = 0.3; } if (U.prog >= 1) { U.prog = 0; doUse(a, best, kind); } } else { U.prog = Math.max(0, U.prog - dt * 2); a.reviving = null; if (a.useT > 0) a.useT -= dt; } }
    else { if (a.useT > 0) a.useT = 0; if (I.use) doUse(a, best, kind); }
  }
  function doUse(a, o, kind) { if (kind === 'revive') { reviveA(o, a); a.reviving = null; crewBark(a, 'revive', true); } else if (kind === 'take') takePickup(a, o); else if (kind === 'mount') takeMount(a, o); else if (kind === 'unmount') leaveMount(a);
    else { if (o.once) { o.on = false; } SND.ui('click', 0.7); try { o.onUse && o.onUse(a); } catch (e) { console.error('HGun.use', e); } emit('use', a, { tag: o.tag }); } S.useCur.o = null; S.hud.dirty = true; }

  /* ---- the camera: over the shoulder, tighter when aiming, never inside a wall */
  function camUpdate(dt, cam) {
    const c = S.cam, a = S.cur, sp = S.sp, rdt = S.H.realDt || dt; if (!a) return;
    if (S.shot) { shotCam(dt, cam); return; }
    const d = a.mount ? a.mount.slot.d : a.w, aimK = a.aimK, scope = !!(d && d.scope && aimK > 0.82 && a.aiming && !a.mount);
    c.sideK = damp(c.sideK, c.side, 9, rdt); const eyeT = a.y + (a.down ? 0.55 : a.rollT > 0 ? 1.0 : a.crouch && a.coverK < 0.5 ? 1.12 : 1.6) + (a.mount ? 0.1 : 0);
    if (c.snap) { c.eye = eyeT; c.fx = a.x; c.fz = a.z; } else { c.eye = damp(c.eye, eyeT, 12, rdt); c.fx = damp(c.fx, a.x, 30, rdt); c.fz = damp(c.fz, a.z, 30, rdt); }
    const cp = Math.cos(c.pitch), dx = Math.sin(c.yaw) * cp, dy = Math.sin(c.pitch), dz = Math.cos(c.yaw) * cp, rx = -Math.cos(c.yaw), rz = Math.sin(c.yaw);
    const hint = S.o.camera || {}, wantD = (a.mount ? 2.3 : lerp(hint.dist || 2.85, hint.aimDist || 1.35, aimK)) + (a.sprintK || 0) * 0.25, side = c.sideK * lerp(hint.side || 0.62, 0.48, aimK) * (a.down ? 0.5 : 1), up = lerp(0.2, 0.1, aimK);
    let p0x = c.fx, p0y = c.eye + up, p0z = c.fz;
    // the pivot steps out to the shoulder (not through a wall)
    let s = Math.abs(side), sg = side < 0 ? -1 : 1; if (s > 0.01 && sp._ray(p0x, p0y, p0z, rx * sg, 0, rz * sg, s + 0.25, MODE_CAM, _hit3)) s = Math.max(0, _hit3.t - 0.25);
    const p1x = p0x + rx * sg * s, p1z = p0z + rz * sg * s; let dist = wantD;
    if (sp._ray(p1x, p0y, p1z, -dx, -dy, -dz, wantD + 0.3, MODE_CAM, _hit3)) dist = Math.max(0.25, _hit3.t - 0.3);
    c.dist = c.snap || dist < c.dist ? dist : damp(c.dist, dist, 5, rdt); c.snap = false;
    let px = p1x - dx * c.dist, py = p0y - dy * c.dist, pz = p1z - dz * c.dist;
    const g = sp.ground(px, pz, Math.min(py + 0.5, p0y - STEP)); if (g !== null && py < g + 0.18) py = g + 0.18; // the floor under the camera, never the slab above the player's head (it used to pop the camera up onto the next level)
    let fov = lerp(hint.fov || 62, d ? d.fov : 50, aimK) + (a.sprintK || 0) * 7 - c.kickFov * 1.3;
    if (scope) { px = a.x + dx * 0.25 + rx * 0.05; py = eyeY(a) + 0.02; pz = a.z + dz * 0.25 + rz * 0.05; }
    c.hideRig = scope || c.dist < 0.65; c.scope = scope;
    // shake
    c.trauma = Math.max(0, c.trauma - rdt * 1.5); c.kickFov = Math.max(0, c.kickFov - rdt * 7); const tr = c.trauma * c.trauma, T_ = S.rtime * 31;
    const shx = tr * 0.035 * Math.sin(T_ * 1.3 + 1), shy = tr * 0.035 * Math.sin(T_ * 1.7 + 2);
    c.px = px; c.py = py; c.pz = pz;
    cam.position.set(px, py, pz); V.a.set(px + dx * 10 + rx * shx * 10, py + dy * 10 + shy * 10, pz + dz * 10 + rz * shx * 10); cam.up.set(0, 1, 0); cam.lookAt(V.a); cam.rotateZ(tr * 0.02 * Math.sin(T_ * 2.1));
    if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); }
    cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  }
  function shotCam(dt, cam) { const s = S.shot, c = S.cam, rdt = S.H.realDt || dt; if (typeof s === 'function') { try { s(dt, cam); } catch (e) { console.error('HGun.cam fn', e); } c.px = cam.position.x; c.py = cam.position.y; c.pz = cam.position.z; cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); return; }
    let lx, ly, lz; const L = s.look; if (Array.isArray(L)) { lx = L[0]; ly = L[1]; lz = L[2]; } else if (L && L.x !== undefined) { lx = L.x; ly = (L.y || 0) + (L.rig ? 1.3 : 0); lz = L.z; } else { lx = S.cur.x; ly = S.cur.y + 1.3; lz = S.cur.z; }
    const e = s.ease === undefined ? 0.6 : s.ease, k = s._t === undefined || e <= 0 ? 1 : 1 - Math.exp(-rdt * 3 / e); s._t = (s._t || 0) + rdt;
    if (s._first) { s._first = false; s._lx = lx; s._ly = ly; s._lz = lz; if (e <= 0 || s.cut) { cam.position.set(s.pos[0], s.pos[1], s.pos[2]); } }
    cam.position.x += (s.pos[0] - cam.position.x) * k; cam.position.y += (s.pos[1] - cam.position.y) * k; cam.position.z += (s.pos[2] - cam.position.z) * k; s._lx += (lx - s._lx) * k; s._ly += (ly - s._ly) * k; s._lz += (lz - s._lz) * k;
    cam.up.set(0, 1, 0); cam.lookAt(V.a.set(s._lx, s._ly, s._lz)); const fov = s.fov || 50; if (Math.abs(cam.fov - fov) > 0.01) { cam.fov += (fov - cam.fov) * k; cam.updateProjectionMatrix(); }
    c.px = cam.position.x; c.py = cam.position.y; c.pz = cam.position.z; c.hideRig = false; c.scope = false; c.snap = true; cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); }

  /* ======================================================================= AI: enemies (roles), the squad, the bot
     Everyone thinks on a staggered clock (about 7 Hz) and moves every frame along a string-pulled nav path.
     Fairness: an enemy telegraphs before the first shot of a burst, his chance to hit ramps with how long the target has
     been exposed, only S.slots of them fire accurately at the player at once, and the phone gets softer numbers. */
  const SIGHT = { sniper: 95, heavy: 60, gunner: 80 };
  function enemyBrain(a, role, o) { o = o || {}; return { role: role || 'cover', role0: role || 'cover', state: o.path ? 'patrol' : 'idle', t: rnd() * 0.3, tgt: null, see: false, seeT: 0, lostT: 0, lkx: a.x, lky: a.y, lkz: a.z, lkT: -99, burst: 0, rest: rr(0.2, 0.8), tele: 0, first: true,
      cov: null, phase: 'move', pt: 0, peeks: 0, relocT: 0, order: 0, home: [a.x, a.y, a.z], path: o.path || null, pi: 0, nade: o.nade === undefined ? (role === 'cover' || role === 'flank' ? 1 : 0) : o.nade, campT: 0, side: rnd() < 0.5 ? -1 : 1, calm: o.hostile === false, ready: false, hurtT: -99, slot: false, goalT: 0, flanked: 0, mount: o.mount || null, retreated: false, searchT: 0, meleeT: 0, fleeT: 0, flee: null }; }
  function squadBrain(a) { return { squad: true, role: 'squad', state: 'follow', t: rnd() * 0.3, tgt: null, see: false, seeT: 0, lostT: 0, lkx: a.x, lky: a.y, lkz: a.z, lkT: -99, burst: 0, rest: 0.4, tele: 0, first: true, cov: null, phase: 'move', pt: 0, peeks: 0, relocT: 0, rev: null, revT: 0, ready: false, goalT: 0, fx: a.x, fz: a.z, farT: 0, hold: null }; }
  function canSee(a, b, range) { const dx = b.x - a.x, dz = b.z - a.z, d2 = dx * dx + dz * dz; if (d2 > range * range) return false; const ey = eyeY(a); return S.sp._sees(a.x, ey, a.z, b.x, chestY(b), b.z) || S.sp._sees(a.x, ey, a.z, b.x, eyeY(b), b.z); }
  function perceive(a, ai, tdt) {
    const range = SIGHT[ai.role] || 55, idle = ai.state === 'idle' || ai.state === 'patrol'; let best = null, bs = 1e9;
    for (const m of S.members) { if (!m.alive || m.away || m.out || m.falling) continue; const dx = m.x - a.x, dz = m.z - a.z, d = hyp(dx, dz); if (d > range) continue;
      if (idle) { const facing = (dx * Math.sin(a.h) + dz * Math.cos(a.h)) / (d || 1); const loud = d < 6 && m.spd > 3.2 && !m.crouch; if (facing < 0.25 && !loud && d > 2.5) continue; if (ai.calm && S.peace && !(m === S.cur && m.sprint)) continue; /* only the player's own sprint gives the crew away: a squad member running to catch up used to blow the cover */ if (m.crouch && d > 22) continue; }
      let sc = d * (m === S.cur ? 0.8 : 1) + (m.down ? 30 : 0) + (m === ai.tgt ? -4 : 0); if (sc >= bs) continue; if (!canSee(a, m, range)) continue; bs = sc; best = m; }
    if (best) { if (ai.tgt !== best) { ai.seeT = 0; ai.first = true; } ai.tgt = best; ai.see = true; ai.seeT += tdt; ai.lostT = 0; ai.lkx = best.x; ai.lky = best.y; ai.lkz = best.z; ai.lkT = S.time; if (idle) alertActor(a, best); S.combatT = 5; }
    else { ai.see = false; ai.seeT = Math.max(0, ai.seeT - tdt * 2); ai.lostT += tdt; if (ai.tgt && (!ai.tgt.alive || ai.tgt.away || ai.tgt.out)) ai.tgt = null; }
  }
  function hitChance(a, ai, tg, w) { const d = hyp(tg.x - a.x, tg.z - a.z), pr = w.ai.pref; let p = w.ai.acc * (a.team === 0 ? 1 : G.diff.acc * S.enemyAcc);
    p *= clamp(0.22 + ai.seeT / (a.team === 0 ? 1.2 : 2.4), 0.22, 1); p *= d <= pr[1] ? 1 : clamp(1 - (d - pr[1]) / (pr[1] * 1.6), 0.3, 1);
    if (tg.rollT > 0) p *= 0.12; else if (tg.spd > 5.2) p *= 0.5; else if (tg.spd > 2) p *= 0.8; if (tg.crouch && tg.cover && tg.coverK < 0.5) p *= 0.45; if (a.pinned > 0) p *= 0.3; if (a.spd > 2) p *= 0.6; if (a.sup > 0.4) p *= 0.6;
    if (a.team !== 0) { if (tg === S.cur) { if (!ai.slot) p *= 0.3; if (tg.sup > 0.7) p *= 0.75; if (S.focusT > 0) p *= 0.5; } else p *= 0.55; if (tg.inv > 0) p = 0; }
    return clamp(p, 0, 0.92); }
  const _hitS = {};
  /* true when a bullet along this line arrives: nothing in the way, or only something that breaks (a window) */
  function shotLine(ax, ay, az, bx, by, bz) { const dx = bx - ax, dy = by - ay, dz = bz - az, l = hyp(dx, dy, dz); if (l < 1e-4) return true; if (!S.sp._ray(ax, ay, az, dx / l, dy / l, dz / l, l - 0.05, MODE_SHOT, _hitS)) return true; return !!(_hitS.solid && _hitS.solid.hp0); }
  function takeSlot(a, ai) { if (ai.slot) return true; let n = 0; for (const e of S.enemies) if (e.alive && e.ai && e.ai.slot) n++; if (n < S.slots) { ai.slot = true; return true; } return false; }
  // turn toward the target, telegraph, fire bursts. returns true while he is "on the gun"
  function shootAt(a, ai, tg, dt, o) {
    const w = a.mount ? a.mount.slot.d : a.w; if (!w || !tg) { ai.ready = false; return false; } ai.ready = true; a.aiming = true;
    const dx = tg.x - a.x, dz = tg.z - a.z, d = hyp(dx, dz), ty = ai.hi ? eyeY(tg) - 0.06 : chestY(tg) - 0.05, wy = Math.atan2(dx, dz), wp = Math.atan2(ty - (eyeY(a) - 0.1), d), rate = (ai.role === 'shield' ? 1.7 : ai.role === 'heavy' ? 2.6 : 7) * dt;
    a.yaw += clamp(wrapA(wy - a.yaw), -rate, rate); a.pitch += clamp(wp - a.pitch, -rate, rate);
    if (a.reloadT > 0 || a.stag > 0) return true;
    if (ai.rest > 0) { ai.rest -= dt; ai.slot = false; return true; }
    if (ai.burst <= 0) { // what can really be hit from here: the chest, else the head over the cover, else nothing (he does not hose a wall)
      const e0 = eyeY(a); ai.hi = false; if (!a.mount && !(o && o.blind) && !shotLine(a.x, e0, a.z, tg.x, chestY(tg) - 0.05, tg.z)) { if (shotLine(a.x, e0, a.z, tg.x, eyeY(tg) - 0.06, tg.z)) ai.hi = true; else { ai.blk = (ai.blk || 0) + 1; ai.rest = 0.45; ai.slot = false; return true; } } ai.blk = 0;
      ai.burst = Math.round(rr(w.ai.burst[0], w.ai.burst[1])) * (a.pinned > 0 ? 0.5 : 1) | 0 || 1; const sn = ai.role === 'sniper'; ai.tele = o && o.blind ? 0.1 : a.team === 0 ? 0.12 : sn ? (S.touch ? 1.7 : 1.35) : ai.first ? (ai.role === 'heavy' ? 0.9 : S.touch ? 0.75 : 0.55) : 0.22; ai.first = false; if (a.team !== 0 && tg === S.cur) takeSlot(a, ai);
      if (sn && tg === S.cur) { S.hud.sniperT = ai.tele + 0.3; S.hud.sniperA = a; SND.ui('lockTone', 0.7); const c = nearestCrew(tg.x, tg.z, tg); if (c && S.time - S.sniperSayT > 9) { S.sniperSayT = S.time; crewBark(c, 'sniper', true); } } }
    if (ai.tele > 0) { ai.tele -= dt; a.glint = ai.role === 'sniper' ? ai.tele : 0; return true; }
    if (Math.abs(wrapA(wy - a.yaw)) > 0.25) return true;
    if (a.fireCd > 0) return true;
    if (w.spin && a.spinK < 1) { a.spinning = 2; return true; }
    const p = hitChance(a, ai, tg, w) * (o && o.blind ? 0.25 : 1), hit = rnd() < p; let px = tg.x, py = ty, pz = tg.z;
    if (w.proj) { py = tg.y + 0.1; if (!hit) { px += rr(-2.5, 2.5); pz += rr(-2.5, 2.5); } }
    else if (hit) { px += rr(-0.1, 0.1); py += ai.hi ? rr(-0.06, 0.07) : rr(-0.25, 0.2); pz += rr(-0.1, 0.1); }
    else { const s = rnd() < 0.5 ? -1 : 1, off = rr(0.55, 1.3); px += -dz / (d || 1) * off * s; pz += dx / (d || 1) * off * s; py += rr(-0.2, 0.75); }
    if (a.team === 0 && !S.sp._clearShot(a.x, eyeY(a), a.z, S.cur.x, chestY(S.cur), S.cur.z) === false) { /* the squad holds fire when the player stands in the line */ const lx = S.cur.x - a.x, lz = S.cur.z - a.z, ld = hyp(lx, lz); if (ld < d && ld > 0.1 && (lx * dx + lz * dz) / (ld * d) > 0.985) return true; }
    if (fire(a, px, py, pz, w.pellets > 1 ? 1 : 0.06)) { ai.burst--; a.fireCd = Math.max(a.fireCd, w.ai.gap); if (ai.burst <= 0) { ai.rest = rr(w.ai.rest[0], w.ai.rest[1]) * (a.pinned > 0 ? 1.8 : 1) * (a.team === 0 ? 0.8 : ai.slot ? 1 : 1.4); ai.slot = false; } }
    return true;
  }
  /* cover: a baked point whose solid stands between it and the threat */
  function pickCover(a, cx, cz, R, tx_, tz_, ideal, minD, far, avoid) {
    let best = null, bs = 1e9; const C = S.sp.cover, R2 = R * R;
    for (let i = 0; i < C.length; i++) { const c = C[i]; if (c.taken && c.taken !== a && c.taken.alive && !c.taken.down) continue; if (!c.s.on || Math.abs(c.y - a.y) > 2.6) continue; const dx = c.x - cx, dz = c.z - cz; if (dx * dx + dz * dz > R2) continue;
      const ux = tx_ - c.x, uz = tz_ - c.z, td = hyp(ux, uz); if (td < minD) continue; if ((c.nx * ux + c.nz * uz) / td > -0.45) continue;
      if (avoid) { const lx = c.x - avoid.x, lz = c.z - avoid.z, ld = hyp(lx, lz); if (ld < 1.3 || (ld < 7 && (lx * Math.sin(avoid.yaw) + lz * Math.cos(avoid.yaw)) / ld > 0.9)) continue; }
      let sc = hyp(c.x - a.x, c.z - a.z) * (far ? 0.4 : 1) + Math.abs(td - ideal) * 0.6 + (far ? -td * 0.5 : 0) + rnd() * 1.5 + (c === a.cover ? -1.5 : 0); if (sc < bs) { bs = sc; best = c; } }
    return best; }
  function takeCover(a, c) { if (a.cover && a.cover !== c) a.cover.taken = null; a.cover = c; if (c) { c.taken = a; setGoal(a, c.x, c.y, c.z, true); a.arriveR = 0.3; } }
  function dropCover(a) { if (a.cover) { if (a.cover.taken === a) a.cover.taken = null; a.cover = null; } a.arriveR = 0.5; }
  // walk the actor: path following, speed, stuck handling, heading
  function drive(a, ai, dt, speed) {
    const moving = followPath(a, dt); const k = 1 - Math.exp(-10 * dt); a.vx += ((moving ? a.mvx * speed : 0) - a.vx) * k; a.vz += ((moving ? a.mvz * speed : 0) - a.vz) * k;
    moveActor(a, a.vx, a.vz, dt);
    if (moving && a.vaultT <= 0) { a.stuckT += dt; if (a.stuckT > 1.1) { const mv = hyp(a.x - a.stuckX, a.z - a.stuckZ); a.stuckT = 0; a.stuckX = a.x; a.stuckZ = a.z;
        if (mv < 0.3) { a.stuckN++; a.pn = 0; a.repath = 0; S.stuckFix++; if (a.stuckN >= 3) { // really stuck: hop to the next reachable node (out of sight when it can be)
              const kx = a.goalX, kz = a.goalZ, n = S.sp._nodeAt(a.x + (kx - a.x) * 0.15 + rr(-1, 1), a.z + (kz - a.z) * 0.15 + rr(-1, 1), a.y, 4); if (n >= 0 && (a.stuckN >= 6 || !onScreen(a.x, a.y + 1, a.z))) { a.x = S.sp._nodeX(n); a.z = S.sp._nodeZ(n); a.y = S.sp._nodeY(n); a.stuckN = 0; S.unstuck++; } } } else a.stuckN = 0; } }
    else { a.stuckT = 0; a.stuckX = a.x; a.stuckZ = a.z; }
    const face = ai.ready && ai.tgt ? a.yaw : (a.spd > 0.4 ? Math.atan2(a.vx, a.vz) : null); if (face !== null) a.h = dampA(a.h, face, ai.role === 'shield' ? 4 : 10, dt); if (!(ai.ready && ai.tgt)) { a.yaw = a.h; a.pitch = damp(a.pitch, 0, 6, dt); }
    return moving;
  }
  function nearFrag(a) { for (const pj of S.projs) if (pj.on && pj.kind === 'frag' && pj.by.team !== a.team && hyp(pj.x - a.x, pj.z - a.z) < 5.5 && Math.abs(pj.y - a.y) < 3) return pj; return null; }
  function enemyTick(a, dt) {
    const ai = a.ai, sp = S.sp; if (!ai) return;
    if (a.enter) { const e = a.enter; e.u += dt / e.t; if (e.kind === 'rappel') { const u = clamp(e.u, 0, 1); a.x = e.to[0]; a.z = e.to[2]; a.y = lerp(e.from[1], e.to[1], u * u * (3 - 2 * u)); a.spd = 0; if (u >= 1) { a.enter = null; a.gx = a.x; a.gy = a.y; a.gz = a.z; SND.at('land', a.x, a.y, a.z, 0.8); alertActor(a, S.cur); } return; }
      if (e.u >= 1 || !a.hasGoal) { a.enter = null; alertActor(a, null); } else { drive(a, ai, dt, 5.6); return; } }
    if ((!a.awake || S.frozen) && ai.order && ai.state === 'goto' && !a.mount) { /* an order is an order: actor.goto() walks a sleeper, and it walks during a freeze (a cut-scene) */ ai.ready = false; a.aiming = false; a.crouch = false; if (a.stag > 0) { moveActor(a, 0, 0, dt); return; } if (!drive(a, ai, dt, a.run ? 5.2 : 2.2) && !a.hasGoal) { ai.order = 0; ai.state = 'idle'; a.vx = a.vz = 0; } return; }
    if (!a.awake || S.frozen) { a.vx = a.vz = 0; a.spd = 0; ai.ready = false; a.aiming = false; return; }
    if (a.stag > 0) { a.aiming = false; moveActor(a, 0, 0, dt); return; }
    if (a.mount && a.mount.user === a) { gunnerTick(a, ai, dt); return; }
    ai.t -= dt; const think = ai.t <= 0; if (think) { const tdt = 0.14 + rnd() * 0.06; ai.t = tdt; perceive(a, ai, tdt); }
    if (ai.order && ai.state === 'goto') { ai.ready = false; a.aiming = false; a.crouch = false; if (!drive(a, ai, dt, a.run ? 5.2 : 2.2) && !a.hasGoal) { ai.order = 0; ai.state = ai.tgt ? 'engage' : 'idle'; } return; }
    if (ai.state === 'idle') { ai.ready = false; a.aiming = false; a.vx = a.vz = 0; moveActor(a, 0, 0, dt); return; }
    if (ai.state === 'patrol') { ai.ready = false; a.aiming = false; const P = ai.path; if (P && P.length) { if (!a.hasGoal) { const p = P[ai.pi % P.length]; ai.pi++; setGoal(a, p[0], p[2] === undefined ? a.y : p[2], p[1], false); } drive(a, ai, dt, 1.6); } return; }
    if (ai.state === 'alert') { ai.pt += dt; ai.ready = true; if (ai.tgt || ai.lkT > 0) { const wy = Math.atan2(ai.lkx - a.x, ai.lkz - a.z); a.yaw = dampA(a.yaw, wy, 8, dt); a.h = dampA(a.h, wy, 6, dt); } moveActor(a, 0, 0, dt); if (ai.pt > 0.45) { ai.state = 'engage'; ai.pt = 0; ai.phase = 'move'; } return; }
    // ---- engage / search
    const tg = ai.tgt, w = a.w; a.crouch = false;
    if (ai.fleeT > 0) { ai.fleeT -= dt; ai.ready = false; a.aiming = false; drive(a, ai, dt, 5.6); return; }
    if (think && ai.role !== 'heavy' && ai.role !== 'shield') { const fr = nearFrag(a); if (fr) { const dx = a.x - fr.x, dz = a.z - fr.z, d = hyp(dx, dz) || 1, n = sp._nodeAt(a.x + dx / d * 7, a.z + dz / d * 7, a.y, 5); if (n >= 0) { dropCover(a); setGoal(a, sp._nodeX(n), sp._nodeY(n), sp._nodeZ(n), true); ai.fleeT = 1.3; ai.phase = 'move'; return; } } }
    if (!tg || (!ai.see && ai.lostT > (ai.role === 'sniper' ? 12 : 5))) { // search: to the last known place, then hunt the nearest of the crew
      ai.ready = false; a.aiming = false; if (ai.role === 'sniper' || ai.role === 'gunner' && ai.mount) { moveActor(a, 0, 0, dt); return; } dropCover(a);
      ai.goalT -= dt; if (ai.goalT <= 0 || !a.hasGoal) { ai.goalT = 1.5; let m = nearestCrew(a.x, a.z, null); if (ai.lostT < 9 && ai.lkT > 0) setGoal(a, ai.lkx, ai.lky, ai.lkz, false); else if (m) setGoal(a, m.x, m.y, m.z, true); a.arriveR = 1.5; }
      drive(a, ai, dt, ai.lostT < 9 ? 2.6 : 4.6); return; }
    const dx = tg.x - a.x, dz = tg.z - a.z, d = hyp(dx, dz); S.combatT = 5;
    if (think && tg.spd < 0.8 && tg.cover && tg.crouch) ai.campT += 0.17; else if (think && tg.spd > 2) ai.campT = Math.max(0, ai.campT - 0.4);
    // grenades flush a camper
    if (think && ai.nade > 0 && ai.campT > (S.touch ? 7 : 4.5) && d > 8 && d < 24 && S.time - S.enadeT > (S.touch ? 11 : 7) && ai.see && a.throwT <= 0 && Math.abs(tg.y - a.y) < 3) { ai.nade--; S.enadeT = S.time; ai.campT = 0; a.frags = 1; a.yaw = Math.atan2(dx, dz); grenade(a, tg.x + rr(-0.8, 0.8), tg.y, tg.z + rr(-0.8, 0.8)); enemyBark(a, 'nade'); }
    if (d < 1.7 && Math.abs(tg.y - a.y) < 1 && a.meleeT <= 0 && S.time - ai.meleeT > 1.6 && !tg.down) { ai.meleeT = S.time; a.yaw = Math.atan2(dx, dz); a.h = a.yaw; melee(a); }
    const role = ai.role;
    if (role === 'gunner') { const m = ai.mount && !ai.mount.user ? ai.mount : null; if (m) { if (hyp(m.x - a.x, m.z - a.z) < 1.5) { takeMount(a, m); return; } if (!a.hasGoal) setGoal(a, m.x - Math.sin(m.h) * 0.85, m.y, m.z - Math.cos(m.h) * 0.85, true); drive(a, ai, dt, 5.2); return; } ai.role = 'cover'; }
    if (role === 'rush' || role === 'heavy' || role === 'shield') {
      const stop = role === 'heavy' ? 11 : role === 'shield' ? 2.2 : (w ? w.ai.pref[0] : 5) + 1, sp_ = role === 'heavy' ? 1.9 : role === 'shield' ? 2.5 : 5.4;
      ai.goalT -= dt; if (ai.see && d < stop) { clearGoal(a); } else if (ai.goalT <= 0 || !a.hasGoal) { ai.goalT = 0.5; const gx = ai.see ? tg.x : ai.lkx, gz = ai.see ? tg.z : ai.lkz, gy = ai.see ? tg.y : ai.lky; if (!a.hasGoal || hyp(a.goalX - gx, a.goalZ - gz) > 1.2 || (!ai.see && a.arriveR > 1.5)) { setGoal(a, gx, gy, gz, true); a.arriveR = ai.see ? Math.max(1, stop - 1) : 1; } } // blind: walk on to where he was last seen (a heavy 10 m off behind a wall used to stand there for good)
      if (ai.see && (d < (w ? w.ai.pref[1] : 14) + 6 || role === 'heavy')) shootAt(a, ai, tg, dt); else { ai.ready = role === 'shield'; a.aiming = false; if (role === 'shield') { a.yaw += clamp(wrapA(Math.atan2(dx, dz) - a.yaw), -1.7 * dt, 1.7 * dt); } }
      drive(a, ai, dt, sp_); return; }
    if (role === 'flank') { // round the side first, then fight from cover
      if (ai.phase === 'move' && !ai.fp) { const l = d || 1, n = sp._nodeAt(tg.x - dz / l * ai.side * 10 - dx / l * 2, tg.z + dx / l * ai.side * 10 - dz / l * 2, tg.y, 6); if (n >= 0) { ai.fp = true; setGoal(a, sp._nodeX(n), sp._nodeY(n), sp._nodeZ(n), true); a.arriveR = 1.2; if (rnd() < 0.5) enemyBark(a, 'flank'); } else ai.role = 'cover'; }
      if (ai.fp && a.hasGoal && !(ai.see && d < 9)) { ai.ready = false; a.aiming = false; drive(a, ai, dt, 5.6); return; }
      ai.role = 'cover'; ai.phase = 'move'; clearGoal(a); const c = nearestCrew(a.x, a.z, null); if (c && S.time - S.flankSayT > 12 && ai.see) { S.flankSayT = S.time; crewBark(c, 'flank', true); } }
    if (role === 'sniper') { a.crouch = !(ai.see && (ai.tele > 0 || ai.burst > 0 || ai.rest < 0.6)) && !!a.cover; if (think && !a.cover && !ai.noCov) { const c = pickCover(a, a.x, a.z, 4, tg.x, tg.z, d, 4); if (c) { takeCover(a, c); } else ai.noCov = true; }
      if (ai.see) shootAt(a, ai, tg, dt); else { ai.ready = true; ai.burst = 0; ai.tele = 0; a.glint = 0; a.yaw = dampA(a.yaw, Math.atan2(ai.lkx - a.x, ai.lkz - a.z), 3, dt); }
      if (S.time - ai.hurtT < 0.3 && think && rnd() < 0.5) { const c = pickCover(a, a.x, a.z, 9, tg.x, tg.z, d, 4); if (c && c !== a.cover) takeCover(a, c); }
      drive(a, ai, dt, 4.5); return; }
    // ---- cover fighters (cover, guard, patrol once alerted, flankers after the flank)
    const ideal = w ? (w.ai.pref[0] + w.ai.pref[1]) / 2 : 12, hurt = a.hp < a.hp0 * 0.35 && !ai.retreated;
    if (think && ai.blk >= 3 && ai.role0 !== 'guard') { ai.blk = 0; ai.role = 'rush'; dropCover(a); ai.phase = 'move'; if (rnd() < 0.5) enemyBark(a, 'push'); return; } // no line from any cover here: go and get them
    if (think) { let need = !a.cover && ai.phase !== 'open'; const c0 = a.cover;
      if (c0) { const ux = tg.x - c0.x, uz = tg.z - c0.z, td = hyp(ux, uz) || 1; if (!c0.s.on || (c0.nx * ux + c0.nz * uz) / td > -0.2) { ai.flanked += 1; } else ai.flanked = Math.max(0, ai.flanked - 0.5); if (ai.flanked >= 3 || td < 3.5 || td > ideal * 2.4 + 10 || ai.peeks >= 4 + (a.id.length % 3) || hurt) need = true; }
      else if (ai.phase === 'open') { ai.relocT -= 0.17; if (ai.relocT <= 0) need = true; }
      if (need) { const guard = ai.role0 === 'guard', cx = guard ? ai.home[0] : a.x, cz = guard ? ai.home[2] : a.z; const c = pickCover(a, cx, cz, guard ? 12 : hurt ? 26 : 20, tg.x, tg.z, hurt ? ideal + 8 : ideal, 4.5, hurt, null); ai.flanked = 0; ai.peeks = 0; if (hurt) ai.retreated = true;
        if (c && c !== c0) { takeCover(a, c); ai.phase = 'move'; if (rnd() < 0.25) enemyBark(a, 'cover'); } else if (!c && !c0) { ai.phase = 'open'; ai.relocT = 3 + rnd() * 2; const l = d || 1, n = sp._nodeAt(a.x - dz / l * ai.side * 3 + (d > ideal + 4 ? dx / l * 4 : d < ideal - 4 ? -dx / l * 3 : 0), a.z + dx / l * ai.side * 3 + (d > ideal + 4 ? dz / l * 4 : d < ideal - 4 ? -dz / l * 3 : 0), a.y, 3); ai.side = -ai.side; if (n >= 0) { setGoal(a, sp._nodeX(n), sp._nodeY(n), sp._nodeZ(n), d > ideal + 8); a.arriveR = 0.5; } } } }
    const c = a.cover;
    if (!c) { if (ai.see) shootAt(a, ai, tg, dt); else { ai.ready = false; a.aiming = false; if (!a.hasGoal && ai.lostT > 1.5) { setGoal(a, ai.lkx, ai.lky, ai.lkz, true); a.arriveR = 2; } } drive(a, ai, dt, ai.see ? 3.2 : 5); return; }
    if (ai.phase === 'move') { if (ai.see && d < 14 && a.spd > 1) shootAt(a, ai, tg, dt); else { ai.ready = false; a.aiming = false; } const mv = drive(a, ai, dt, 5.4); if (!mv && !a.hasGoal) { if (hyp(a.x - c.x, a.z - c.z) < 0.9) { ai.phase = 'hide'; ai.pt = rr(0.5, 1.5); } else setGoal(a, c.x, c.y, c.z, true); } return; }
    if (ai.phase === 'hide') { a.crouch = c.low; ai.ready = false; a.aiming = false; ai.burst = 0; ai.slot = false; ai.pt -= dt * (a.pinned > 0 ? 0.35 : 1); const s = curSlot(a); if (s && s.d.mag > 0 && s.mag < s.d.mag * 0.4 && a.reloadT <= 0) startReload(a);
      const wy = Math.atan2(dx, dz); a.h = dampA(a.h, wy, 6, dt); a.yaw = a.h; if (hyp(a.x - c.x, a.z - c.z) > 0.25 && !a.hasGoal) { setGoal(a, c.x, c.y, c.z, false); a.arriveR = 0.15; } drive(a, ai, dt, 3);
      if (ai.pt <= 0 && a.reloadT <= 0) { ai.phase = 'peek'; ai.pt = rr(1.6, 3.2); ai.peeks++; ai.first = ai.first || rnd() < 0.5; ai.blind = (a.pinned > 0 || a.sup > 0.5 || (a.hp < a.hp0 * 0.4 && rnd() < 0.5)) && c.low; if (!c.low && c.lean) { setGoal(a, c.px, c.y, c.pz, false); a.arriveR = 0.15; } } return; }
    if (ai.phase === 'peek') { a.crouch = false; ai.pt -= dt; if (ai.see) shootAt(a, ai, tg, dt, ai.blind ? _blind : null); else { ai.ready = true; a.yaw = dampA(a.yaw, Math.atan2(ai.lkx - a.x, ai.lkz - a.z), 5, dt); }
      drive(a, ai, dt, 2.6); if ((ai.pt <= 0 && ai.burst <= 0) || ai.pt < -2 || (S.time - ai.hurtT < 0.2 && rnd() < 0.3)) { ai.phase = 'hide'; ai.pt = rr(0.8, 2.3) * (a.hp < a.hp0 * 0.5 ? 1.4 : 1); ai.tele = 0; if (!c.low && c.lean) { setGoal(a, c.x, c.y, c.z, false); a.arriveR = 0.15; } } return; }
    ai.phase = 'move';
  }
  const _blind = { blind: true };
  function gunnerTick(a, ai, dt) { ai.t -= dt; if (ai.t <= 0) { ai.t = 0.16; perceive(a, ai, 0.16); } const m = a.mount, tg = ai.tgt; a.spd = 0; if (tg && ai.see) { const off = Math.abs(wrapA(Math.atan2(tg.x - m.x, tg.z - m.z) - m.h)); if (off < m.arc + 0.1) { shootAt(a, ai, tg, dt); a.pitch = clamp(a.pitch, -0.5, 0.6); return; } } ai.ready = true; a.aiming = false; }

  /* ---- the squad: follow in formation, fight from cover near the leader, pick people up */
  const SLOT = [[-1.5, -2.2], [1.5, -2.4], [-2.9, -3.8], [2.9, -3.8], [0, -4.6]];
  function holdWalk(a, ai, dt) { const h = ai.hold; ai.ready = false; a.aiming = false; a.sprint = false; if (hyp(h[0] - a.x, h[2] - a.z) > 0.6 || Math.abs(h[1] - a.y) > 1.2) { if (!a.hasGoal) setGoal(a, h[0], h[1], h[2], !h.walk); drive(a, ai, dt, h.walk ? 2.2 : 4.8); } else { a.vx = a.vz = 0; moveActor(a, 0, 0, dt); if (h[3] !== undefined && h[3] !== null) { a.h = dampA(a.h, h[3], 6, dt); a.yaw = a.h; } } }
  function squadTick(a, dt, k) {
    const ai = a.ai, sp = S.sp, L = S.cur; if (!ai || a.away) return;
    if (a.down || !a.alive) { a.spd = 0; ai.ready = false; if (a.down && a.downT > 0 && !S.wiped) { a.downT -= dt; if (a.downT <= 0) { a.out = true; a.down = true; if (S.cur !== a) hudToast(tx('gn_out', { n: nameOf(a.id) })); } } return; }
    if (S.frozen && !ai.hold) { a.vx = a.vz = 0; a.spd = 0; ai.ready = false; a.aiming = false; return; }
    if (a.falling || a.vaultT > 0 || a.stag > 0) { moveActor(a, 0, 0, dt); return; }
    if (ai.hold) { holdWalk(a, ai, dt); if (!ai.hold.fight || S.frozen) return; } /* a held member walks to his mark in a freeze too: that is how a cut-scene stages the crew */
    ai.t -= dt; const think = ai.t <= 0; let tdt = 0;
    if (think) { tdt = 0.15 + rnd() * 0.06; ai.t = tdt;
      // who to shoot: the nearest visible hostile (a bias to whoever the player is fighting)
      let best = null, bs = 1e9; if (!S.peace) for (const e of S.enemies) { if (!e.alive || !e.hostile || e.enter || !e.awake || (e.ai && (e.ai.state === 'idle' || e.ai.state === 'patrol') && !S.squadFree)) continue; const d = hyp(e.x - a.x, e.z - a.z); if (d > 48) continue; let sc = d + (e === ai.tgt ? -3 : 0) + (e === S.aim.actor ? -4 : 0) + (e.ai && e.ai.tgt === a ? -3 : 0); if (sc >= bs) continue; if (!canSee(a, e, 48)) continue; bs = sc; best = e; }
      if (best) { if (ai.tgt !== best) { ai.seeT = 0; ai.first = true; } ai.tgt = best; ai.see = true; ai.seeT += tdt; ai.lostT = 0; callOut(a, best); } else { ai.see = false; ai.lostT += tdt; if (ai.tgt && !ai.tgt.alive) ai.tgt = null; if (ai.lostT > 3) ai.tgt = null; }
      // revive duty: the nearest free hand goes
      if (!ai.rev) for (const m of S.members) { if (!m.down || m.out || m === a) continue; let taken = false, near = true; const dm = hyp(m.x - a.x, m.z - a.z); for (const o of S.members) { if (o === a || o === m || o.down || !o.alive || o.away) continue; if (o.ai && o.ai.rev === m && o !== S.cur) taken = true; if (o !== S.cur && hyp(m.x - o.x, m.z - o.z) < dm - 0.5) near = false; } if (!taken && (near || dm < 6) && dm < 45) { ai.rev = m; ai.revT = 0; dropCover(a); break; } }
      if (a.id === 'nehorai' && a.abCd <= 0) { let nd = 0, old = 0; for (const m of S.members) if (m.down && !m.out) { nd++; old = Math.max(old, 30 - m.downT); } /* the medic lets a fall land before he fixes it */ if (nd && old > 1.8 && (L.down || nd >= 2)) ability(a); }
    }
    if (ai.rev) { const m = ai.rev; if (!m.down || m.out) { ai.rev = null; a.reviving = null; } else { const d = hyp(m.x - a.x, m.z - a.z); ai.ready = false; a.aiming = false; a.crouch = false;
        if (d < 1.5 && Math.abs(m.y - a.y) < 1.5) { clearGoal(a); a.vx = a.vz = 0; moveActor(a, 0, 0, dt); a.reviving = m; m.reviveT = 0.3; ai.revT += dt; a.h = dampA(a.h, Math.atan2(m.x - a.x, m.z - a.z), 8, dt); if (ai.revT >= (a.id === 'nehorai' ? 1.0 : 2.2)) { reviveA(m, a); crewBark(a, 'revive', true); ai.rev = null; a.reviving = null; } }
        else { a.reviving = null; ai.goalT -= dt; if (ai.goalT <= 0 || !a.hasGoal) { ai.goalT = 0.8; setGoal(a, m.x, m.y, m.z, true); a.arriveR = 1.2; } drive(a, ai, dt, 6); } return; } }
    const dL = hyp(L.x - a.x, L.z - a.z), combat = S.combatT > 0 && !S.peace;
    // left behind: catch up out of sight
    if (dL > 30 || (dL > 16 && a.stuckN >= 2) || Math.abs(L.y - a.y) > 6 && dL > 10) { ai.farT += dt; if (ai.farT > 1.2 && !onScreen(a.x, a.y + 1, a.z)) { for (let i = 0; i < 6; i++) { const an = L.h + PI + rr(-0.9, 0.9), r = rr(4, 7), n = sp._nodeAt(L.x + Math.sin(an) * r, L.z + Math.cos(an) * r, L.y, 2); if (n < 0) continue; const nx = sp._nodeX(n), nz = sp._nodeZ(n), ny = sp._nodeY(n); if (onScreen(nx, ny + 1, nz) && i < 5) continue; teleportA(a, nx, nz, ny, L.h); dropCover(a); ai.farT = 0; S.catchUps++; break; } } } else ai.farT = 0;
    const tg = ai.tgt;
    if (combat && !ai.hold) {
      a.sprint = false; const thr = tg || nearestEnemy(a.x, a.z); let c = a.cover; if (c && !c.s) { /* a box the PLAYER crouched behind (not a cover point): never the AI's */ a.cover = null; c = null; }
      if (think && thr) { let need = !c; if (c) { const ux = thr.x - c.x, uz = thr.z - c.z, td = hyp(ux, uz) || 1; if (!c.s.on || (c.nx * ux + c.nz * uz) / td > -0.2 || hyp(c.x - L.x, c.z - L.z) > 17 || td < 3) need = true; }
        if (need) { const nc = pickCover(a, L.x, L.z, 11, thr.x, thr.z, 14, 4, false, L); if (nc && nc !== c) { takeCover(a, nc); ai.phase = 'move'; } else if (!nc && c) { dropCover(a); } c = a.cover; } }
      if (c) { if (ai.phase === 'move') { a.crouch = false; if (tg && ai.see && a.spd > 1) shootAt(a, ai, tg, dt); else { ai.ready = false; a.aiming = false; } const mv = drive(a, ai, dt, 5.6); if (!mv && !a.hasGoal) { if (hyp(a.x - c.x, a.z - c.z) < 0.9) { ai.phase = 'hide'; ai.pt = rr(0.3, 0.9); } else setGoal(a, c.x, c.y, c.z, true); } return; }
        if (ai.phase === 'hide') { a.crouch = c.low; ai.ready = false; a.aiming = false; ai.burst = 0; ai.pt -= dt; const s = curSlot(a); if (s && s.d.mag > 0 && s.mag < s.d.mag * 0.35 && a.reloadT <= 0) startReload(a); if (hyp(a.x - c.x, a.z - c.z) > 0.25 && !a.hasGoal) { setGoal(a, c.x, c.y, c.z, false); a.arriveR = 0.15; } drive(a, ai, dt, 3); if (ai.pt <= 0 && a.reloadT <= 0 && tg) { ai.phase = 'peek'; ai.pt = rr(1.6, 3); if (!c.low && c.lean) { setGoal(a, c.px, c.y, c.pz, false); a.arriveR = 0.15; } } return; }
        a.crouch = false; ai.pt -= dt; if (tg && ai.see) shootAt(a, ai, tg, dt); else { ai.ready = !!tg; a.aiming = false; } drive(a, ai, dt, 2.6); if ((ai.pt <= 0 && ai.burst <= 0) || ai.pt < -2 || !tg) { ai.phase = 'hide'; ai.pt = rr(0.5, 1.4); if (!c.low && c.lean) { setGoal(a, c.x, c.y, c.z, false); a.arriveR = 0.15; } } return; }
      if (tg && ai.see) { shootAt(a, ai, tg, dt); a.crouch = dL < 12 && !a.hasGoal; } else { ai.ready = false; a.aiming = false; a.crouch = false; }
      if (dL > 9 || !tg) formation(a, ai, L, k, dt, think); else if (!a.hasGoal) { a.vx *= 0.8; a.vz *= 0.8; }
      drive(a, ai, dt, dL > 12 ? 6 : 4.4); return;
    }
    // no fight: formation behind the leader
    if (a.cover) dropCover(a); a.crouch = L.crouch && dL < 8 && !S.peace; ai.ready = false; a.aiming = false; ai.phase = 'move';
    if (!ai.hold) formation(a, ai, L, k, dt, think);
    const sp_ = dL > 13 ? 6.4 : dL > 5.5 || L.spd > 4 ? (S.peace ? 3.6 : 4.8) : 2.6; a.sprint = sp_ > 6; if (!ai.hold) drive(a, ai, dt, a.crouch ? 2.4 : sp_);
    if (!a.hasGoal && a.spd < 0.3 && dL < 6) { const look = Math.atan2(S.aim.x - a.x, S.aim.z - a.z); a.h = dampA(a.h, look + (k % 2 ? 0.5 : -0.5), 2, dt); }
  }
  function formation(a, ai, L, k, dt, think) { if (!think) return; const sp = S.sp, sl = SLOT[k % SLOT.length], s = Math.sin(L.h), c = Math.cos(L.h); let gx = L.x + sl[0] * c * -1 + sl[1] * s, gz = L.z + sl[0] * s + sl[1] * c;
    // a slot that is in a wall or off a ledge slides to the nearest walkable node
    const n = sp._nodeAt(gx, gz, L.y, 4); if (n < 0) return; gx = sp._nodeX(n); gz = sp._nodeZ(n); const gy = sp._nodeY(n);
    const dg = hyp(gx - a.x, gz - a.z); if (dg < 1.1 && !a.hasGoal) { // do not stand in the leader's way
      const lx = a.x - L.x, lz = a.z - L.z, ld = hyp(lx, lz); if (ld < 1.2 && L.spd > 1 && (lx * L.vx + lz * L.vz) > 0) { const n2 = sp._nodeAt(a.x - L.vz * 0.4, a.z + L.vx * 0.4, a.y, 2); if (n2 >= 0) { setGoal(a, sp._nodeX(n2), sp._nodeY(n2), sp._nodeZ(n2), true); a.arriveR = 0.3; } } return; }
    if (!a.hasGoal || hyp(a.goalX - gx, a.goalZ - gz) > 1.4) { setGoal(a, gx, gy, gz, true); a.arriveR = 0.7; } }
  function nearestEnemy(x, z) { let b = null, bd = 1e9; for (const e of S.enemies) { if (!e.alive || !e.hostile || !e.awake) continue; const d = hyp(e.x - x, e.z - z); if (d < bd) { bd = d; b = e; } } return b; }
  function callOut(a, e) { if (e.called || !e.ai) return; const r = e.ai.role0; if (r !== 'heavy' && r !== 'shield' || S.time - a.lastSaid < 5) return; e.called = true; crewBark(a, r, true); }

  /* ---- the bot (HGun.T.bot): plays the active member through the same input struct a person fills.
     It fights (aims with a human's lag and wobble, uses cover when hurt, reloads, switches, throws, revives) and
     otherwise walks to the objective and uses what is there. */
  function botInput(dt) {
    const a = S.cur, I = S.inp, c = S.cam, b = S.bot, sp = S.sp; I.fire = false; I.aim = false; if (!a || !a.alive) return;
    b.clock += dt;
    if (a.down || a.out) { const id = nextUp(a.id); if (id) { I.switchTo = id; return; } }
    b.t -= dt; if (b.t <= 0) { b.t = 0.13; let best = null, bs = 1e9, bt = null, bhi = false; const ey = eyeY(a);
      if (!S.peace) { for (const e of S.enemies) { if (!e.alive || !e.hostile || e.enter || e.gone) continue; const d = hyp(e.x - a.x, e.z - a.z); if (d > 75) continue; const sc = d + (e === b.tgt ? -5 : 0) + (e.shield ? 8 : 0); if (sc >= bs) continue; const cC = shotLine(a.x, ey, a.z, e.x, chestY(e), e.z); if (!cC && !shotLine(a.x, ey, a.z, e.x, eyeY(e) - 0.05, e.z)) continue; bs = sc; best = e; bhi = !cC; }
        if (!best) for (const t of S.targets) { if (t.dead || !t.hostile) continue; const d = hyp(t.x - a.x, t.z - a.z); if (d > 80 || d >= bs) continue; if (!sp._clearShot(a.x, ey, a.z, t.x, t.y, t.z) && false) continue; bs = d; bt = t; } }
      if (best !== b.tgt || bt !== b.tt) { b.react = best || bt ? rr(0.16, 0.32) : 0; b.ex = rr(-1, 1); b.ey = rr(-1, 1); } b.tgt = best; b.tt = bt; b.hi = bhi;
      b.wob += 1; if (b.wob % 4 === 0) { b.ex = lerp(b.ex, rr(-1, 1), 0.6); b.ey = lerp(b.ey, rr(-1, 1), 0.6); }
      b.down = null; for (const m of S.members) if (m !== a && m.down && !m.out && !m.away && hyp(m.x - a.x, m.z - a.z) < 45) { let helper = false; for (const o of S.members) if (o.ai && o.ai.rev === m && o !== a && !o.down) helper = true; if (!helper || hyp(m.x - a.x, m.z - a.z) < 5) b.down = m; }
    }
    const tg = b.tgt, tt = b.tt, U = S.useCur; let gx = null, gy = 0, gz = 0, run = true, faceMove = true;
    if (a.mount) { if (!tg && !tt) { b.idleM += dt; if (b.idleM > 2.5) { I.use = true; b.idleM = 0; } } else b.idleM = 0; }
    if (tg || tt) {
      const tx_ = tg ? tg.x : tt.x, tz_ = tg ? tg.z : tt.z, ty_ = tg ? (b.hi ? eyeY(tg) - 0.05 : tg.shield ? tg.y + 0.3 : chestY(tg) + (b.clock % 5 < 1.2 && !tg.crouch ? 0.3 : 0)) : tt.y, dx = tx_ - c.px, dz = tz_ - c.pz, dy = ty_ - c.py, d = hyp(dx, dz), dist = hyp(tx_ - a.x, tz_ - a.z);
      const err = (0.012 + dist * 0.0005) * (S.touch ? 1.5 : 1), wy = Math.atan2(dx, dz) + b.ex * err, wp = Math.atan2(dy, d) + b.ey * err * 0.7, rate = (S.touch ? 4.2 : 6) * dt;
      if (b.react > 0) b.react -= dt; else { I.lookX = clamp(wrapA(wy - c.yaw), -rate, rate); I.lookY = clamp(wp - c.pitch, -rate, rate); }
      const off = Math.abs(wrapA(wy - c.yaw)) + Math.abs(wp - c.pitch), d_ = a.mount ? a.mount.slot.d : a.w; I.aim = dist > 9 && !a.mount && d_ && !d_.proj || (d_ && d_.scope);
      const tol = 0.02 + 0.6 / Math.max(3, dist) * (d_ && d_.pellets > 1 ? 2 : 1), okShot = off < tol && b.react <= 0 && (!d_ || !d_.proj || dist > 7) && !(d_ && d_.scope && a.aimK < 0.8);
      if (okShot) { if (d_ && d_.auto) I.fire = true; else { b.semi -= dt; if (b.semi <= 0) { I.fire = true; b.semi = 0.14 + rnd() * 0.08; } } }
      // weapon choice
      b.swT -= dt; const s = curSlot(a); if (s && !a.mount && b.swT <= 0 && a.slots.length > 1 && a.reloadT <= 0) { const o = a.slots[(a.wi + 1) % a.slots.length], dry = s.mag <= 0 && s.d.reserve >= 0 && s.reserve <= 0; const fit = (w, r) => (r < 9 ? (w.cls === 'shotgun' ? 3 : w.cls === 'smg' || w.cls === 'pistol2' ? 2 : w.cls === 'sniper' || w.proj ? -2 : 1) : r > 32 ? (w.cls === 'sniper' ? 3 : w.cls === 'rifle' || w.cls === 'lmg' ? 2 : w.cls === 'shotgun' ? -3 : w.cls === 'smg' ? 0 : 1) : (w.cls === 'shotgun' ? (r < 14 ? 1 : -1) : w.cls === 'sniper' ? 1 : 2));
        const oDry = o.mag <= 0 && o.d.reserve >= 0 && o.reserve <= 0; if (!oDry && (dry || fit(o.d, dist) > fit(s.d, dist) + 1)) { I.next = 1; b.swT = 3.5; } }
      if (dist < 1.7 && tg) I.melee = true;
      // grenades: a knot of enemies, or a shield
      b.nadeT -= dt; if (tg && a.frags > 0 && b.nadeT <= 0 && dist > 9 && dist < 24 && !a.mount) { let n = 0; for (const e of S.enemies) if (e.alive && hyp(e.x - tg.x, e.z - tg.z) < 4.5) n++; if (n >= 3 || tg.shield || (tg.ai && tg.ai.role === 'heavy' && n >= 1 && rnd() < 0.02)) { I.nade = true; b.nadeT = 7; } }
      // ability
      if (a.abCd <= 0 && b.clock > 3) { let alive = 0; for (const e of S.enemies) if (e.alive && e.hostile) alive++; const id = a.id; if ((id === 'yoav' && alive >= 3) || (id === 'hadar' && alive >= 3) || (id === 'ido' && (a.hp < a.hp0 * 0.5 || alive >= 5)) || (id === 'gefen' && alive >= 2) || (id === 'nehorai' && S.members.some(m => m.down)) || (id === 'dolev' && alive >= 3 && dist > 8 && dist < 22)) I.ability = true; }
      // movement: cover when hurt or reloading, otherwise hold a working distance and keep moving sideways
      const d2 = a.w, pr = d2 ? d2.ai.pref : [6, 16]; b.strafeT -= dt; if (b.strafeT <= 0) { b.strafeT = rr(0.9, 2.2); b.strafe = -b.strafe || 1; }
      const hurt = a.hp < a.hp0 * 0.45 || (a.reloadT > 0 && dist < 25);
      if (!a.mount) { if (hurt && tg) { b.covT -= dt; if (b.covT <= 0 || !b.cov) { b.covT = 1.2; b.cov = pickCover(a, a.x, a.z, 12, tg.x, tg.z, 14, 4, true, null); } if (b.cov) { gx = b.cov.x; gy = b.cov.y; gz = b.cov.z; faceMove = false; if (hyp(gx - a.x, gz - a.z) < 0.8) { gx = null; if (!a.crouch && b.cov.low) I.crouch = true; } } }
        else { b.cov = null; if (a.crouch && !hurt) I.crouch = true; }
        if (gx === null && !(hurt && b.cov)) { const fw = dist > pr[1] + 4 ? 1 : dist < Math.max(3.5, pr[0] - 2) ? -1 : 0; I.mz = fw; I.mx = b.strafe * (fw ? 0.4 : 0.8); if (!tg && tt && dist < pr[1]) { I.mx *= 0.3; } faceMove = false; } }
      b.idle = 0;
    } else {
      // nobody to shoot: reload, pick a friend up, use what is here, go to the objective, else hunt
      b.cov = null; if (a.crouch) I.crouch = true; const s = curSlot(a); if (s && s.d.mag > 0 && s.mag < s.d.mag * 0.6 && a.reloadT <= 0 && (s.d.reserve < 0 || s.reserve > 0)) I.reload = true;
      if (b.down) { gx = b.down.x; gy = b.down.y; gz = b.down.z; if (U.o === b.down) { gx = null; I.use = true; I.useHeld = true; } }
      else if (U.o && U.kind === 'use' && S.obj && hyp(U.o.x - S.obj.x, U.o.z - S.obj.z) < Math.max(4, U.o.r + 1)) { I.use = !b.useHeld; I.useHeld = true; b.useHeld = true; }
      else if (U.o && U.kind === 'use' && !S.obj && U.o.bot !== false) { I.use = !b.useHeld; I.useHeld = true; b.useHeld = true; }
      else { b.useHeld = false; let hunt = !(S.obj && S.obj.at);
        if (!hunt) { if (b.objRef !== S.obj) { b.objRef = S.obj; b.atObj = 0; } let foe = false; if (!S.peace) for (const e of S.enemies) if (e.alive && e.hostile && !e.enter) { foe = true; break; } if (!foe) b.atObj = Math.min(b.atObj, 1.2);
          if (b.atObj > 1.5 && foe) hunt = true; // nothing to do at the objective while somebody is still out there: go and find him
          else { gx = S.obj.x; gy = S.obj.y; gz = S.obj.z; if (hyp(gx - a.x, gz - a.z) < (S.obj.r || 1.0) + 0.4 && Math.abs(gy - a.y) < 1.5) { gx = null; // at the objective: step onto the nearest use point there
              let bu = null, bd = 6; for (const u of S.uses) { if (!u.on || u.bot === false) continue; const d = hyp(u.x - a.x, u.z - a.z); if (d < bd) { bd = d; bu = u; } } if (bu && bd > Math.max(0.5, bu.r * 0.5)) { gx = bu.x; gy = bu.y || a.y; gz = bu.z; } else b.atObj += dt; } } }
        if (hunt) { let ne = null, nd = 1e9; if (!S.peace) for (const e of S.enemies) { if (!e.alive || !e.hostile || e.enter) continue; const d = hyp(e.x - a.x, e.z - a.z) + Math.abs(e.y - a.y) * 3; if (d < nd) { nd = d; ne = e; } } if (ne) { gx = ne.x; gy = ne.y; gz = ne.z; } else { let bu = null, bd = 60; for (const u of S.uses) { if (!u.on || u.bot === false) continue; const d = hyp(u.x - a.x, u.z - a.z); if (d < bd) { bd = d; bu = u; } } if (bu && bd > Math.max(0.5, bu.r * 0.5)) { gx = bu.x; gy = bu.y || a.y; gz = bu.z; } } } }
      if (!U.o || U.kind !== 'use') b.useHeld = false;
    }
    // five seconds without progress on a path: walk somewhere else nearby for a moment, then plan again from there
    if (b.wanderT > 0 && !a.mount) { b.wanderT -= dt; if (gx !== null) { gx = b.wx; gy = b.wy; gz = b.wz; } }
    // walk the path to the goal through the same nav the AI uses
    if (gx !== null && !a.mount) { if (!a.hasGoal || hyp(a.goalX - gx, a.goalZ - gz) > 1.0 || Math.abs(a.goalY - gy) > 1.5) { setGoal(a, gx, gy, gz, true); a.arriveR = 0.35; }
      const mv = followPath(a, dt); if (mv) { const yawM = Math.atan2(a.mvx, a.mvz); if (faceMove) { const r = 5 * dt; I.lookX = clamp(wrapA(yawM - c.yaw), -r, r); I.lookY = clamp(-0.05 - c.pitch, -r, r); }
          const rel = wrapA(yawM - c.yaw); I.mz = Math.cos(rel); I.mx = -Math.sin(rel); const far = hyp(gx - a.x, gz - a.z) > 7; I.sprint = far && faceMove && Math.abs(rel) < 0.5 && !S.peace || (S.peace && far);
          b.stuckT += dt; if (b.stuckT > 1) { const m = hyp(a.x - b.sx, a.z - b.sz); b.stuckT = 0; b.sx = a.x; b.sz = a.z; if (m < 0.35) { b.stuckN++; S.bot.stuck++; a.pn = 0; a.repath = 0; if (b.stuckN % 2 === 1) I.roll = true; else { I.mx = b.strafe; b.strafe = -b.strafe; }
              if (b.stuckN >= 5 && !(b.wanderT > 0)) { for (let k = 0; k < 10; k++) { const an = rnd() * PI * 2, r = 3 + rnd() * 4, wx = a.x + Math.sin(an) * r, wz = a.z + Math.cos(an) * r, kn = S.sp._nodeAt(wx, wz, a.y, 1); if (kn < 0 || Math.abs(S.sp._nodeY(kn) - a.y) > 0.6 || !S.sp._navLine(a.x, a.y, a.z, wx, wz)) continue; b.wx = wx; b.wy = S.sp._nodeY(kn); b.wz = wz; b.wanderT = 2.2; b.stuckN = 0; break; } } } else b.stuckN = 0; } }
      else if (a.pn === 0 && a.hasGoal) { b.noPath += dt; } }
    else if (!a.mount) { if (a.hasGoal) clearGoal(a); b.stuckT = 0; b.sx = a.x; b.sz = a.z; }
  }
  function nextUp(id) { const L = S.order, i = L.indexOf(id); for (let k = 1; k <= L.length; k++) { const m = memberOf(L[(i + k) % L.length]); if (m && canSwitchTo(m) && !m.down) return m.id; } return null; }

  /* ======================================================================= the combat HUD (DOM, 1280 x 720 logical px inside H.stage) + the touch buttons */
  // (g10) the phone's action buttons: centre x, y and radius in stage px (the desktop / tablet layout is the one in hudOpen)
  const BTN_C = { auto: [1122, 258, 44], ab: [1226, 258, 44], crouch: [1018, 362, 44], weapon: [1122, 362, 44], reload: [1226, 362, 44], use: [840, 380, 44], nade: [950, 470, 44],
    roll: [1226, 500, 44], fire: [1100, 548, 64], melee: [1226, 620, 44], aim: [968, 640, 48] };
  const CSS = `
  #gn-ui { position:absolute; inset:0; z-index:3; pointer-events:none; font-family:var(--body, Rubik, sans-serif); color:#fff; overflow:hidden; user-select:none; -webkit-user-select:none; }
  #gn-ui[hidden] { display:none; }
  #gn-ui * { box-sizing:border-box; }
  #hhud.gn-on .hh-bl, #hhud.gn-on .hh-tr, #hhud.gn-on .hh-speed { display:none !important; }
  .gn-ret { position:absolute; left:640px; top:360px; width:0; height:0; }
  .gn-ret i { position:absolute; background:#fff; box-shadow:0 0 2px #000, 0 0 1px #000; border-radius:1px; }
  .gn-ret .t { width:2px; height:9px; left:-1px; top:calc(-9px - var(--g)); } .gn-ret .b { width:2px; height:9px; left:-1px; top:var(--g); }
  .gn-ret .l { height:2px; width:9px; top:-1px; left:calc(-9px - var(--g)); } .gn-ret .r { height:2px; width:9px; top:-1px; left:var(--g); }
  .gn-ret .d { width:3px; height:3px; left:-1.5px; top:-1.5px; border-radius:50%; }
  .gn-ret.foe i { background:#ff5a4a; } .gn-ret.pal i { background:#6fe38a; } .gn-ret.off { opacity:.0; } .gn-ret.dim { opacity:.35; }
  .gn-ret.dot .t, .gn-ret.dot .b, .gn-ret.dot .l, .gn-ret.dot .r { display:none; }
  .gn-hm { position:absolute; left:640px; top:360px; width:0; height:0; opacity:0; }
  .gn-hm i { position:absolute; width:12px; height:2.5px; background:#fff; left:-6px; top:-1px; box-shadow:0 0 3px #000; }
  .gn-hm i:nth-child(1) { transform:rotate(45deg) translate(15px,0); } .gn-hm i:nth-child(2) { transform:rotate(135deg) translate(15px,0); } .gn-hm i:nth-child(3) { transform:rotate(225deg) translate(15px,0); } .gn-hm i:nth-child(4) { transform:rotate(315deg) translate(15px,0); }
  .gn-hm.head i { background:#ffd23f; } .gn-hm.kill i { background:#ff4a3a; width:16px; height:3px; left:-8px; }
  .gn-blk { position:absolute; left:640px; top:392px; transform:translateX(-50%); font:700 15px/1 var(--body, sans-serif); letter-spacing:1px; color:#9fc4ff; text-shadow:0 1px 3px #000; opacity:0; }
  .gn-wp { position:absolute; right:26px; bottom:22px; text-align:right; direction:ltr; text-shadow:0 2px 4px rgba(0,0,0,.8); }
  .gn-wp b { display:block; font:400 30px/1 'Bebas Neue','Secular One',sans-serif; letter-spacing:1.5px; }
  .gn-wp small { display:block; font-size:14px; opacity:.75; margin-top:2px; }
  .gn-wp .am { font:400 62px/0.95 'Bebas Neue','Secular One',sans-serif; margin-top:4px; } .gn-wp .am s { text-decoration:none; font-size:30px; opacity:.7; margin-left:6px; }
  .gn-wp .am.low { color:#ffb13b; } .gn-wp .am.empty { color:#ff4a3a; }
  .gn-wp .fr { font-size:17px; font-weight:700; margin-top:2px; } .gn-wp .fr u { text-decoration:none; display:inline-block; width:11px; height:14px; border-radius:5px 5px 6px 6px; background:#8fae5a; margin-left:4px; box-shadow:0 1px 2px #000; }
  .gn-wp .hint { font-size:16px; font-weight:700; color:#ffb13b; height:20px; margin-top:4px; } .gn-wp .heat { height:6px; width:160px; margin:6px 0 0 auto; background:rgba(0,0,0,.5); border-radius:3px; overflow:hidden; display:none; } .gn-wp .heat i { display:block; height:100%; width:0; background:linear-gradient(90deg,#ffd23f,#ff4a3a); }
  .gn-hp { position:absolute; left:26px; bottom:22px; width:300px; direction:ltr; }
  .gn-hp .nm { font:400 26px/1 'Bebas Neue','Secular One',sans-serif; letter-spacing:1.2px; text-shadow:0 2px 4px #000; margin-bottom:6px; color:var(--ac,#fff); }
  .gn-bar { height:12px; background:rgba(8,4,18,.7); border-radius:3px; overflow:hidden; box-shadow:0 0 0 1.5px rgba(255,255,255,.18); } .gn-bar i { display:block; height:100%; width:100%; background:#6fe38a; transform-origin:0 50%; }
  .gn-bar.ar { height:7px; margin-top:4px; } .gn-bar.ar i { background:#7db7ff; } .gn-bar.low i { background:#ff4a3a; }
  .gn-ab { margin-top:9px; display:flex; align-items:center; gap:9px; font-size:15px; font-weight:700; text-shadow:0 1px 3px #000; }
  .gn-ab .c { position:relative; width:44px; height:44px; border-radius:50%; background:rgba(8,4,18,.75); box-shadow:0 0 0 2px var(--ac,#fff); display:grid; place-items:center; font:400 21px/1 'Bebas Neue',sans-serif; overflow:hidden; }
  .gn-ab .c::after { content:''; position:absolute; left:0; right:0; bottom:0; height:var(--cd,0%); background:rgba(0,0,0,.72); } .gn-ab .c span { position:relative; z-index:1; }
  .gn-ab.rdy .c { box-shadow:0 0 0 2px var(--ac,#fff), 0 0 14px var(--ac,#fff); } .gn-ab.on .c { background:var(--ac,#fff); color:#111; }
  .gn-ab small { display:block; font-weight:400; opacity:.75; font-size:13px; }
  .gn-crew { position:absolute; left:0; right:0; top:52px; display:flex; justify-content:center; gap:10px; direction:ltr; }
  .gn-m { position:relative; width:48px; height:58px; padding:0; margin:0; border:0; background:none; color:#fff; font:inherit; pointer-events:none; opacity:.78; transition:transform .12s; }
  #gn-ui.touch .gn-m { pointer-events:auto; touch-action:none; width:72px; height:78px; }
  .gn-m .pf { display:grid; place-items:center; width:46px; height:46px; margin:0 auto; border-radius:50%; background:#223 var(--img) var(--fx,0%) 0% / var(--fs,300%) 100% no-repeat; box-shadow:0 0 0 2px rgba(0,0,0,.65), 0 0 0 4px var(--ac,#fff); font:400 22px/1 'Bebas Neue',sans-serif; font-style:normal; }
  #gn-ui.touch .gn-m .pf { width:62px; height:62px; }
  .gn-m b { display:none; } .gn-m kbd { position:absolute; right:-3px; top:-5px; min-width:17px; height:17px; border-radius:9px; background:#15101f; font:700 11px/17px var(--body,sans-serif); text-align:center; }
  #gn-ui.touch .gn-m kbd { display:none; }
  .gn-m .h { position:absolute; left:3px; right:3px; bottom:0; height:5px; background:rgba(0,0,0,.7); border-radius:2px; overflow:hidden; } .gn-m .h i { display:block; height:100%; background:#6fe38a; transform-origin:0 50%; }
  .gn-m.cur { opacity:1; transform:scale(1.16); } .gn-m.cur .pf { box-shadow:0 0 0 3px #fff, 0 0 14px var(--ac,#fff); }
  .gn-m.down .pf { filter:grayscale(1) brightness(.6); box-shadow:0 0 0 3px #ff4a3a; } .gn-m.down .h i { background:#ff4a3a; }
  .gn-m.out, .gn-m.away { opacity:.3; } .gn-m.away .h { display:none; }
  .gn-comp { position:absolute; left:440px; top:14px; width:400px; height:30px; overflow:hidden; direction:ltr; -webkit-mask-image:linear-gradient(90deg, transparent, #000 18%, #000 82%, transparent); mask-image:linear-gradient(90deg, transparent, #000 18%, #000 82%, transparent); }
  .gn-comp::after { content:''; position:absolute; left:199px; top:20px; border:5px solid transparent; border-bottom-color:#fff; }
  .gn-comp b { position:absolute; top:2px; width:40px; margin-left:-20px; text-align:center; font:700 14px/1 var(--body,sans-serif); text-shadow:0 1px 3px #000; opacity:.85; }
  .gn-comp i { position:absolute; top:3px; width:4px; height:13px; margin-left:-2px; background:#ff4a3a; border-radius:2px; box-shadow:0 0 4px #000; display:none; }
  .gn-comp u { position:absolute; top:1px; width:14px; height:14px; margin-left:-7px; background:#ffd23f; transform:rotate(45deg); box-shadow:0 0 4px #000; display:none; }
  .gn-mk { position:absolute; left:0; top:0; width:0; height:0; display:none; direction:ltr; }
  .gn-mk i { position:absolute; left:-9px; top:-9px; width:18px; height:18px; background:#ffd23f; transform:rotate(45deg); box-shadow:0 0 0 2px rgba(0,0,0,.6); }
  .gn-mk b { position:absolute; left:-50px; width:100px; top:14px; text-align:center; font:700 14px/1 var(--body,sans-serif); text-shadow:0 1px 3px #000; }
  .gn-mk.foe i { left:-6px; top:-6px; width:12px; height:12px; background:#ff4a3a; border-radius:0; } .gn-mk.tip i { background:#ffd23f; left:-8px; top:-8px; width:16px; height:16px; }
  .gn-mk.dn i { background:#ff4a3a; border-radius:50%; transform:none; } .gn-mk.dn b { color:#ff8a7a; } .gn-mk.nade i { background:#ff7a1a; border-radius:50%; transform:none; animation:gnPulse .35s infinite alternate; }
  .gn-mk.edge { opacity:.8; } .gn-mk.pal i { background:var(--ac,#6fe38a); width:8px; height:8px; left:-4px; top:-4px; border-radius:50%; transform:none; } .gn-mk.pal b { top:-22px; font-size:12px; opacity:.85; }
  @keyframes gnPulse { from { transform:scale(.8); } to { transform:scale(1.25); } }
  .gn-arc { position:absolute; left:640px; top:360px; width:0; height:0; opacity:0; }
  .gn-arc i { position:absolute; left:-70px; top:-190px; width:140px; height:34px; border-radius:50% 50% 0 0 / 100% 100% 0 0; background:radial-gradient(ellipse at 50% 100%, rgba(255,60,40,0) 52%, rgba(255,60,40,.95) 62%, rgba(255,60,40,0) 74%); }
  .gn-vig { position:absolute; inset:0; opacity:0; background:radial-gradient(ellipse at center, rgba(120,0,0,0) 45%, rgba(170,10,0,.62) 100%); }
  .gn-sup { position:absolute; inset:0; opacity:0; background:radial-gradient(ellipse at center, rgba(0,0,0,0) 52%, rgba(0,0,0,.72) 100%); }
  .gn-low { position:absolute; inset:0; opacity:0; background:radial-gradient(ellipse at center, rgba(120,0,0,0) 55%, rgba(120,0,0,.5) 100%); animation:gnBeat 1s infinite; }
  @keyframes gnBeat { 0%,100% { filter:brightness(1); } 50% { filter:brightness(1.7); } }
  .gn-scope { position:absolute; inset:0; display:none; background:radial-gradient(circle at 640px 360px, rgba(0,0,0,0) 0, rgba(0,0,0,0) 300px, #000 304px); }
  .gn-scope::before, .gn-scope::after { content:''; position:absolute; background:rgba(0,0,0,.85); } .gn-scope::before { left:340px; width:600px; top:359.5px; height:1px; } .gn-scope::after { top:60px; height:600px; left:639.5px; width:1px; }
  .gn-fade { position:absolute; inset:0; background:#000; opacity:0; } .gn-fl { position:absolute; inset:0; background:#fff; opacity:0; }
  .gn-down { position:absolute; left:0; right:0; top:150px; text-align:center; display:none; text-shadow:0 2px 8px #000; }
  .gn-down h2 { margin:0; font:400 76px/1 'Bebas Neue','Secular One',sans-serif; letter-spacing:3px; color:#ff4a3a; } .gn-down p { margin:8px 0 12px; font-size:19px; }
  .gn-down .gn-bar { width:320px; margin:0 auto; } .gn-down .gn-bar i { background:#ff4a3a; }
  .gn-use { position:absolute; left:50%; bottom:172px; transform:translateX(-50%); display:none; align-items:center; gap:10px; padding:8px 16px 8px 8px; background:rgba(8,4,18,.78); border-radius:26px; font-size:19px; font-weight:700; white-space:nowrap; }
  .gn-use kbd { display:grid; place-items:center; min-width:34px; height:34px; border-radius:50%; background:#fff; color:#111; font:700 17px/1 var(--body,sans-serif); }
  .gn-use .p { position:absolute; left:14px; right:14px; bottom:2px; height:4px; border-radius:2px; overflow:hidden; } .gn-use .p i { display:block; height:100%; width:0; background:#ffd23f; }
  #gn-ui.touch .gn-use kbd { display:none; } #gn-ui.touch .gn-use { padding-left:16px; bottom:236px; }
  .gn-acts { position:absolute; right:26px; bottom:200px; display:flex; flex-direction:column; gap:6px; align-items:flex-end; }
  .gn-act { position:relative; display:flex; align-items:center; gap:8px; padding:6px 12px 6px 6px; background:rgba(8,4,18,.75); border:0; color:#fff; border-radius:20px; font:700 15px/1 var(--body,sans-serif); overflow:hidden; pointer-events:none; }
  #gn-ui.touch .gn-act { pointer-events:auto; touch-action:none; min-width:112px; min-height:72px; padding:10px 22px 10px 16px; border-radius:36px; font-size:20px; }
  .gn-act kbd { display:grid; place-items:center; min-width:26px; height:26px; padding:0 6px; border-radius:13px; background:#fff; color:#111; font:700 13px/1 var(--body,sans-serif); } #gn-ui.touch .gn-act kbd { display:none; }
  .gn-act.off { opacity:.4; } .gn-act::after { content:''; position:absolute; left:0; top:0; bottom:0; width:var(--cd,0%); background:rgba(0,0,0,.6); }
  .gn-toast { position:absolute; left:0; right:0; top:150px; text-align:center; font-size:19px; font-weight:700; text-shadow:0 2px 5px #000; opacity:0; transition:opacity .2s; }
  .gn-hint { position:absolute; left:50%; top:186px; transform:translateX(-50%); max-width:860px; padding:7px 16px; border-radius:18px; background:rgba(8,4,18,.8); box-shadow:inset 0 0 0 1px rgba(255,210,63,.55); font-size:18px; font-weight:700; line-height:1.3; text-align:center; white-space:nowrap; opacity:0; transition:opacity .3s; }
  .gn-hint.on { opacity:1; } .gn-hint kbd { display:inline-block; min-width:22px; padding:1px 6px; margin:0 3px; border-radius:6px; background:#ffd23f; color:#111; font:800 14px/1.4 var(--body,sans-serif); text-align:center; }
  .gn-warn { position:absolute; left:0; right:0; top:236px; text-align:center; font:400 40px/1 'Bebas Neue','Secular One',sans-serif; letter-spacing:3px; color:#ff7a1a; text-shadow:0 2px 8px #000; opacity:0; }
  .gn-sub { position:absolute; left:50%; bottom:92px; transform:translateX(-50%); max-width:760px; padding:8px 18px; background:rgba(8,4,18,.74); border-radius:8px; font-size:21px; line-height:1.3; text-align:center; opacity:0; transition:opacity .15s; }
  .gn-sub.on { opacity:1; } .gn-sub b { margin-inline-end:8px; }
  .gn-brk { position:absolute; left:50%; top:122px; transform:translateX(-50%); font-size:17px; font-weight:700; text-shadow:0 2px 4px #000; opacity:0; transition:opacity .15s; white-space:nowrap; } .gn-brk.on { opacity:.95; }
  .gn-help { position:absolute; left:0; right:0; bottom:4px; text-align:center; font-size:13px; opacity:0; text-shadow:0 1px 3px #000; transition:opacity .6s; } .gn-help.on { opacity:.8; }
  .gn-tb { position:absolute; inset:0; display:none; direction:ltr; } #gn-ui.touch .gn-tb { display:block; }
  .gn-b { position:absolute; display:grid; place-items:center; margin:0; padding:0; border:0; border-radius:50%; background:rgba(255,255,255,.16); box-shadow:inset 0 0 0 2px rgba(255,255,255,.5); color:#fff; pointer-events:auto; touch-action:none; -webkit-tap-highlight-color:transparent; font:700 13px/1 var(--body,sans-serif); }
  .gn-b svg { width:54%; height:54%; fill:none; stroke:#fff; stroke-width:2.4; stroke-linecap:round; stroke-linejoin:round; pointer-events:none; }
  .gn-b.on { background:rgba(255,255,255,.5); } .gn-b.tog { background:rgba(255,210,63,.55); box-shadow:inset 0 0 0 2px #ffd23f; } .gn-b.dis { opacity:.3; } .gn-b[hidden] { display:none; }
  .gn-b.fire { background:rgba(255,80,50,.3); box-shadow:inset 0 0 0 3px rgba(255,120,90,.9); } .gn-b.fire.on { background:rgba(255,80,50,.65); }
  .gn-b.ab { box-shadow:inset 0 0 0 3px var(--ac,#fff); overflow:hidden; } .gn-b.ab::after { content:''; position:absolute; left:0; right:0; bottom:0; height:var(--cd,0%); background:rgba(0,0,0,.6); }
  .gn-stick { position:absolute; width:140px; height:140px; margin:-70px 0 0 -70px; border-radius:50%; box-shadow:inset 0 0 0 3px rgba(255,255,255,.3); display:none; }
  .gn-stick i { position:absolute; left:40px; top:40px; width:60px; height:60px; border-radius:50%; background:rgba(255,210,63,.6); }
  #stage.compact #gn-ui .gn-wp b { font-size:34px; } #stage.compact #gn-ui .gn-wp small { font-size:17px; } #stage.compact #gn-ui .gn-toast, #stage.compact #gn-ui .gn-use { font-size:23px; }
  #stage.compact #gn-ui .gn-sub { font-size:25px; max-width:860px; } #stage.compact #gn-ui .gn-m b { font-size:17px; } #stage.compact #gn-ui .gn-ab { font-size:17px; } #stage.compact #gn-ui .gn-help { display:none; }
  /* phones and small windows: the stock objective box grows (x1.3, up to 568 px from its corner), so the crew strip, the compass, the health bar and the
     weapon read-out all live on the pause-button side of it: right of it in English, left of it in Hebrew (the pause button sits at y 142-219 in that corner) */
  #stage.compact #gn-ui .gn-crew, #gn-ui.touch .gn-crew { left:520px; right:0; } #stage.compact #gn-ui .gn-comp, #gn-ui.touch .gn-comp { left:700px; }
  [dir="rtl"] #stage.compact #gn-ui .gn-crew, [dir="rtl"] #gn-ui.touch .gn-crew { left:0; right:520px; } [dir="rtl"] #stage.compact #gn-ui .gn-comp, [dir="rtl"] #gn-ui.touch .gn-comp { left:180px; }
  #gn-ui.touch .gn-crew { gap:4px; }
  #gn-ui.touch .gn-wp { right:112px; bottom:auto; top:172px; } #gn-ui.touch .gn-wp b { font-size:26px; } #gn-ui.touch .gn-wp small { display:none; } #gn-ui.touch .gn-wp .am { font-size:46px; margin-top:2px; } #gn-ui.touch .gn-wp .hint { display:none; }
  [dir="rtl"] #gn-ui.touch .gn-wp { right:auto; left:112px; text-align:left; } [dir="rtl"] #gn-ui.touch .gn-wp .heat { margin:6px auto 0 0; }
  #gn-ui.touch .gn-hp { left:760px; bottom:auto; top:138px; width:280px; } [dir="rtl"] #gn-ui.touch .gn-hp { left:240px; } #gn-ui.touch .gn-hp .nm { display:none; } #gn-ui.touch .gn-ab { display:none; } #gn-ui.touch .gn-acts { bottom:auto; top:290px; right:auto; left:22px; align-items:flex-start; }
  #stage.compact #gn-ui .gn-hint { font-size:24px; max-width:1000px; } #gn-ui.touch .gn-hint, #stage.compact #gn-ui.touch .gn-hint { top:auto; bottom:31%; left:44%; white-space:normal; width:max-content; max-width:560px; font-size:22px; text-align:center; } #gn-ui.touch .gn-hint kbd { display:none; }
  #gn-ui.touch .gn-toast { top:200px; } #gn-ui.touch .gn-warn { top:250px; } #gn-ui.touch .gn-brk { top:172px; }
  /* touch: the subtitle box (the kit's line, or HGun's own without the kit) stays clear of the AIM and USE buttons */
  .gn-touch #lk-ui .lk-sub { left:44%; max-width:600px; } #gn-ui.touch .gn-sub { left:44%; max-width:600px; } #stage.compact #gn-ui.touch .gn-sub { left:640px; max-width:500px; bottom:20px; }   /* (g10) phones: between the stick's corner and the buttons */
  /* (g10) phones: every action button at least 88 stage px across (46 screen px at 667x375) and 16 stage px (8+ screen px) from the next; the crew strip's
     portraits 48 screen px with room for the current one's zoom */
  ${Object.entries(BTN_C).map(([n, p]) => `#stage.compact #gn-ui .gn-b[data-b=${n}] { left:${p[0] - p[2]}px !important; top:${p[1] - p[2]}px !important; width:${2 * p[2]}px !important; height:${2 * p[2]}px !important; }`).join('\n  ')}
  #stage.compact #gn-ui.touch .gn-m { width:calc(48px * var(--px)); height:calc(52px * var(--px)); } #stage.compact #gn-ui.touch .gn-m .pf { width:calc(40px * var(--px)); height:calc(40px * var(--px)); } #stage.compact #gn-ui.touch .gn-crew { gap:calc(10px * var(--px)); } #stage.compact #gn-ui.touch .gn-m.cur { transform:scale(1.08); } [dir="rtl"] #stage.compact #gn-ui.touch .gn-crew { left:140px; right:auto; justify-content:flex-start; }
  [dir="ltr"] #stage.compact #gn-ui.touch .gn-crew { left:auto; right:128px; justify-content:flex-end; }   /* (g10) the strip stops short of the pause button's corner */
  [dir="ltr"] #stage.compact #gn-ui .gn-b[data-b=auto] { left:786px !important; top:206px !important; } [dir="ltr"] #stage.compact #gn-ui .gn-b[data-b=ab] { left:896px !important; top:206px !important; }   /* (g10) English: the pause button sits top right, so the top pair moves left of it */
  #stage.compact #gn-ui.touch .gn-act { min-height:calc(48px * var(--px)); min-width:calc(56px * var(--px)); } #stage.compact #gn-ui.touch .gn-acts { gap:calc(10px * var(--px)); }
  `;
  const ICON = { fire: '<circle cx="12" cy="12" r="7"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>', aim: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.2"/>', reload: '<path d="M19 12a7 7 0 1 1-2.2-5.1"/><path d="M19 4v4h-4"/>', weapon: '<path d="M4 8h13l3 3M17 8v3M20 16H7l-3-3M7 16v-3"/>',
    nade: '<circle cx="12" cy="14" r="6"/><path d="M10 8V5h4v3M14 5h4"/>', crouch: '<path d="M12 4v10M7 10l5 5 5-5M5 20h14"/>', roll: '<path d="M5 15a7 7 0 1 1 7 5"/><path d="M12 16v4h-4"/>', use: '<path d="M8 12V6a1.5 1.5 0 0 1 3 0v5M11 11V5a1.5 1.5 0 0 1 3 0v6M14 11V7a1.5 1.5 0 0 1 3 0v8a6 6 0 0 1-6 6c-3 0-4.500-2-6-5l-1-2.500a1.5 1.5 0 0 1 2.700-1.300L8 14"/>', melee: '<path d="M6 11h10a3 3 0 0 1 0 6H9a3 3 0 0 1-3-3zM6 11V8h9v3M9 8V6h6v2"/>' };
  const HUD = { el: null, $: null, c: {}, marks: [], arcs: [], pings: [], toastT: 0, helpT: 0, btn: {} };
  function hudOpen() {
    const H = S.H; if (!document.getElementById('gn-css')) { const st = document.createElement('style'); st.id = 'gn-css'; st.textContent = CSS; document.head.appendChild(st); }
    let el = document.getElementById('gn-ui'); if (el) el.remove(); el = HUD.el = document.createElement('div'); el.id = 'gn-ui';
    const B = (cls, ic, x, y, r, extra) => `<button class="gn-b ${cls}" data-b="${cls.split(' ')[0]}" tabindex="-1" type="button" style="left:${x - r}px;top:${y - r}px;width:${r * 2}px;height:${r * 2}px"${extra || ''}>${ICON[ic] ? '<svg viewBox="0 0 24 24">' + ICON[ic] + '</svg>' : ic}</button>`;
    el.innerHTML = `<div class="gn-sup"></div><div class="gn-low"></div><div class="gn-vig"></div><div class="gn-scope"></div>
      <div class="gn-marks"></div>
      <div class="gn-comp">${'<b></b>'.repeat(8)}${'<i></i>'.repeat(8)}<u></u></div>
      <div class="gn-ret"><i class="t"></i><i class="b"></i><i class="l"></i><i class="r"></i><i class="d"></i></div><div class="gn-hm"><i></i><i></i><i></i><i></i></div><div class="gn-blk">BLOCKED</div>
      ${'<div class="gn-arc"><i></i></div>'.repeat(4)}
      <div class="gn-crew"></div>
      <div class="gn-hp"><div class="nm"></div><div class="gn-bar hpb"><i></i></div><div class="gn-bar ar"><i></i></div><div class="gn-ab"><div class="c"><span>X</span></div><div><span class="an"></span><small class="ad"></small></div></div></div>
      <div class="gn-wp"><b></b><small></small><div class="am"><span></span><s></s></div><div class="fr"></div><div class="heat"><i></i></div><div class="hint"></div></div>
      <div class="gn-acts"></div>
      <div class="gn-use"><kbd>E</kbd><span></span><div class="p"><i></i></div></div>
      <div class="gn-toast"></div><div class="gn-hint"></div><div class="gn-warn"></div><div class="gn-brk"></div><div class="gn-sub"><b></b><span></span></div>
      <div class="gn-down"><h2></h2><p></p><div class="gn-bar"><i></i></div></div><div class="gn-help"></div>
      <div class="gn-tb"><div class="gn-stick"><i></i></div>
        ${B('fire', 'fire', 1118, 566, 64)}${B('aim', 'aim', 984, 640, 46)}${B('reload', 'reload', 1232, 418, 42)}${B('weapon', 'weapon', 1128, 410, 42)}${B('nade', 'nade', 1002, 486, 42)}
        ${B('roll', 'roll', 1232, 548, 42)}${B('crouch', 'crouch', 1010, 388, 41)}${B('melee', 'melee', 1235, 664, 41)}${B('ab ability', 'X', 1232, 330, 42)}${B('use', 'use', 900, 540, 44, ' hidden')}${B('auto', 'AUTO', 1134, 322, 41)}
      </div><div class="gn-fl"></div><div class="gn-fade"></div>`;
    (H.stage || document.body).appendChild(el);
    const q = s => el.querySelector(s), qa = s => Array.from(el.querySelectorAll(s));
    const $ = HUD.$ = { ret: q('.gn-ret'), hm: q('.gn-hm'), blk: q('.gn-blk'), wpN: q('.gn-wp b'), wpC: q('.gn-wp small'), am: q('.gn-wp .am'), amN: q('.gn-wp .am span'), amR: q('.gn-wp .am s'), fr: q('.gn-wp .fr'), hint: q('.gn-wp .hint'), heat: q('.gn-wp .heat'), heatI: q('.gn-wp .heat i'),
      hp: q('.gn-hp'), nm: q('.gn-hp .nm'), hpb: q('.gn-hp .hpb'), hpI: q('.gn-hp .hpb i'), arB: q('.gn-hp .ar'), arI: q('.gn-hp .ar i'), ab: q('.gn-ab'), abC: q('.gn-ab .c'), abN: q('.gn-ab .an'), abD: q('.gn-ab .ad'),
      crew: q('.gn-crew'), comp: q('.gn-comp'), compB: qa('.gn-comp b'), compI: qa('.gn-comp i'), compU: q('.gn-comp u'), marks: q('.gn-marks'), arcs: qa('.gn-arc'), vig: q('.gn-vig'), sup: q('.gn-sup'), low: q('.gn-low'), scope: q('.gn-scope'), fade: q('.gn-fade'), fl: q('.gn-fl'),
      down: q('.gn-down'), downT: q('.gn-down h2'), downS: q('.gn-down p'), downB: q('.gn-down .gn-bar i'), use: q('.gn-use'), useT: q('.gn-use span'), useP: q('.gn-use .p i'), acts: q('.gn-acts'), toast: q('.gn-toast'), ahint: q('.gn-hint'), warn: q('.gn-warn'), help: q('.gn-help'), tb: q('.gn-tb'), stick: q('.gn-stick'), stickI: q('.gn-stick i') };
    SAY.el = q('.gn-sub'); SAY.bark = q('.gn-brk');
    const L = ['S', '', 'E', '', 'N', '', 'W', '']; $.compB.forEach((b, i) => { b.textContent = L[i] || '·'; });
    HUD.c = {}; HUD.marks = []; HUD.arcs = [{ t: 0 }, { t: 0 }, { t: 0 }, { t: 0 }]; HUD.toastT = 0; HUD.hintT = 0; HUD.helpT = 7; HUD.btn = {};
    // touch buttons: FIRE holds (and drags the view), AIM toggles, the rest are presses
    const tb = S.tb; for (const b of qa('.gn-b')) { const n = b.dataset.b === 'ab' ? 'ability' : b.dataset.b; HUD.btn[n] = b;
      const down = e => { if (!S) return; e.preventDefault(); e.stopPropagation(); try { b.setPointerCapture(e.pointerId); } catch (er) {} b._pid = e.pointerId; b._x = e.clientX; b._y = e.clientY; Input.touchMode = true;
        if (n === 'fire') { tb.fire = true; b.classList.add('on'); } else if (n === 'aim') { tb.aim = !tb.aim; b.classList.toggle('tog', tb.aim); } else if (n === 'auto') { G.autoFire = !G.autoFire; b.classList.toggle('tog', G.autoFire); hudToast(tx('gn_auto') + ': ' + (G.autoFire ? 'ON' : 'OFF')); } else { if (n === 'use') tb.use = true; tb.p[n] = true; b.classList.add('on'); } };
      const move = e => { if (!S || b._pid !== e.pointerId) return; if (n === 'fire' || n === 'aim') { const k = 1280 / (S.H.stage ? S.H.stage.getBoundingClientRect().width || 1280 : 1280); tb.dx += (e.clientX - b._x) * k; tb.dy += (e.clientY - b._y) * k; } b._x = e.clientX; b._y = e.clientY; };
      const up = e => { if (b._pid !== e.pointerId) return; b._pid = null; if (!S) return; if (n === 'fire') { tb.fire = false; } if (n === 'use') tb.use = false; if (n !== 'aim' && n !== 'auto') b.classList.remove('on'); };
      b.addEventListener('pointerdown', down); b.addEventListener('pointermove', move); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('contextmenu', e => e.preventDefault()); }
    HUD.btn.auto.classList.toggle('tog', !!G.autoFire);
    $.crew.addEventListener('pointerdown', e => { const m = e.target.closest && e.target.closest('.gn-m'); if (!m || !S) return; e.preventDefault(); S.tapSwitch = m.dataset.id; });
    $.acts.addEventListener('pointerdown', e => { const m = e.target.closest && e.target.closest('.gn-act'); if (!m || !S) return; e.preventDefault(); const ac = S.actions.find(a => a.id === m.dataset.id); if (ac) S.tb.p.action = ac; });
    const hh = document.getElementById('hhud'); if (hh) hh.classList.add('gn-on');
    hudCrew(); hudActs();
  }
  function hudClose() { if (HUD.el) { const st = HUD.el.parentNode; if (st && st.classList) st.classList.remove('gn-touch'); HUD.el.remove(); HUD.el = null; } SAY.el = null; SAY.bark = null; const hh = document.getElementById('hhud'); if (hh) hh.classList.remove('gn-on'); HUD.$ = null; }
  function hudCrew() { const $ = HUD.$; if (!$) return; const kit = window.HVilla && HVilla.kit && HVilla.kit.faceCss ? HVilla.kit : null; let h = '';
    S.order.forEach((id, k) => { const m = memberOf(id); if (!m) return; const face = kit && kit.FACES && kit.FACES[id]; h += `<button class="gn-m" data-id="${id}" tabindex="-1" type="button" style="${face ? kit.faceCss(id) : '--ac:' + (ACC[id] || '#fff')}"><i class="pf">${face ? '' : nameOf(id).slice(0, 1)}</i><b>${nameOf(id)}</b><kbd>${k + 1}</kbd><span class="h"><i></i></span></button>`; });
    $.crew.innerHTML = h; HUD.crewEls = Array.from($.crew.children); HUD.c.crew = null; }
  function hudActs() { const $ = HUD.$; if (!$) return; let h = ''; for (const ac of S.actions) h += `<button class="gn-act" data-id="${ac.id}" tabindex="-1" type="button"><kbd>${(ac.key || '').replace('Key', '').replace('Digit', '')}</kbd><span>${ac.label || ''}</span></button>`; $.acts.innerHTML = h; HUD.actEls = Array.from($.acts.children); }
  function hudToast(text) { if (!HUD.$ || !S) return; if (S.o.hud === false) return; HUD.$.toast.textContent = text; HUD.$.toast.style.opacity = 1; HUD.toastT = 2.2; }
  function ping(a) { a.pingT = 2.5; }
  function arc(x, z, dmg) { let b = HUD.arcs[0]; for (const r of HUD.arcs) if (r.t < b.t) b = r; b.x = x; b.z = z; b.t = clamp(0.7 + dmg / 40, 0.8, 1.6); }
  const _pj = { x: 0, y: 0, on: false, edge: false };
  function project(x, y, z, clampEdge) { const c = S.H.camera, e = c.matrixWorldInverse.elements, p = c.projectionMatrix.elements, vx = e[0] * x + e[4] * y + e[8] * z + e[12], vy = e[1] * x + e[5] * y + e[9] * z + e[13], vz = e[2] * x + e[6] * y + e[10] * z + e[14];
    let nx, ny; const behind = vz > -0.1; if (behind) { const l = hyp(vx, vy) || 1; nx = vx / l * 2; ny = vy / l * 2; } else { nx = p[0] * vx / -vz; ny = p[5] * vy / -vz; }
    _pj.edge = behind || Math.abs(nx) > 0.94 || Math.abs(ny) > 0.9; _pj.on = !_pj.edge; if (_pj.edge && clampEdge) { const k = Math.max(Math.abs(nx) / 0.8, ny > 0 ? ny / 0.66 : -ny / 0.58); nx /= k; ny /= k; } // an edge marker stays inside the free middle of the screen, clear of the corner panels
    _pj.x = (nx * 0.5 + 0.5) * 1280; _pj.y = (1 - (ny * 0.5 + 0.5)) * 720; return _pj; }
  function mark(i) { let m = HUD.marks[i]; if (!m) { const d = document.createElement('div'); d.className = 'gn-mk'; d.innerHTML = '<i></i><b></b>'; HUD.$.marks.appendChild(d); m = HUD.marks[i] = { el: d, b: d.lastChild, cls: '', txt: '', on: false }; } return m; }
  function setMark(i, cls, x, y, txt, style) { const m = mark(i); if (!m.on) { m.el.style.display = 'block'; m.on = true; } if (m.cls !== cls) { m.cls = cls; m.el.className = 'gn-mk ' + cls; } m.el.style.transform = 'translate(' + (x | 0) + 'px,' + (y | 0) + 'px)'; if (m.txt !== txt) { m.txt = txt; m.b.textContent = txt; } if (style !== undefined && m.st !== style) { m.st = style; m.el.style.setProperty('--ac', style); } }
  function setTxt(key, el, v) { if (HUD.c[key] !== v) { HUD.c[key] = v; el.textContent = v; } }
  function setCls(key, el, v) { if (HUD.c[key] !== v) { HUD.c[key] = v; el.className = v; } }
  function setSty(key, el, prop, v) { if (HUD.c[key] !== v) { HUD.c[key] = v; el.style[prop] = v; } }
  function hudUpdate(dt) {
    const $ = HUD.$; if (!$) return; const a = S.cur, H = S.H, c = S.cam, hud = S.hud, C = HUD.c, touch = S.touch, rdt = H.realDt || dt;
    const show = S.o.hud !== false && !S.shot && !S.hideHud; if (C.show !== show) { C.show = show; HUD.el.hidden = false; for (const k of ['ret', 'hp', 'crew', 'comp', 'marks', 'acts', 'tb']) $[k].style.visibility = show ? '' : 'hidden'; $.wpN.parentNode.style.visibility = show ? '' : 'hidden'; }
    if (C.touch !== touch) { C.touch = touch; HUD.el.classList.toggle('touch', touch); const st = HUD.el.parentNode; if (st && st.classList) st.classList.toggle('gn-touch', touch); const hh = document.getElementById('hhud'); if (hh) hh.classList.toggle('touch', touch); }
    // fades + flashes always run
    if (S.fadeT > 0) S.fadeT = Math.max(0, S.fadeT - rdt); setSty('fade', $.fade, 'opacity', (clamp(S.fadeT / 0.25, 0, 1) * (S.fadeK || 1)).toFixed(2)); if (S.flash > 0) S.flash = Math.max(0, S.flash - rdt); setSty('fl', $.fl, 'opacity', (clamp(S.flash / 0.22, 0, 1) * 0.35).toFixed(2));
    if (HUD.toastT > 0) { HUD.toastT -= rdt; if (HUD.toastT <= 0) $.toast.style.opacity = 0; }
    if (HUD.hintT > 0) { HUD.hintT -= rdt; if (HUD.hintT <= 0 || S.wiped) { HUD.hintT = 0; $.ahint.classList.remove('on'); } } // the arena's hint pill ($.hint is the weapon panel's ammo line)
    SAY.update(rdt);
    if (!a) return;
    const d = a.mount ? a.mount.slot.d : a.w, s = a.mount ? a.mount.slot : curSlot(a), peace = S.peace;
    // reticle
    const scope = c.scope; setSty('scope', $.scope, 'display', scope ? 'block' : 'none');
    let rc = 'gn-ret'; if (!show || scope || peace || a.down && false || a.rollT > 0 || !a.alive) rc += ' off'; else if (a.sprint || a.reloadT > 0 || a.swapT > 0) rc += ' dim'; if (S.onEnemy) rc += ' foe'; else if (S.aim.actor && S.aim.actor.team === 0) rc += ' pal'; if (d && d.proj) rc += ' dot'; setCls('ret', $.ret, rc);
    if (d) { const moveK = a.spd > 4.8 ? 1.5 : a.spd > 0.5 ? 1.15 : 1, sp = (lerp(d.spread, d.aim, a.aimK) * (a.crouch ? 0.8 : 1) * moveK + a.bloom) * DEG, fovR = (H.camera.fov || 60) * DEG / 2, g = Math.round(clamp(Math.tan(sp) / Math.tan(fovR) * 360, 3, 90)); if (C.gap !== g) { C.gap = g; $.ret.style.setProperty('--g', g + 'px'); } }
    if (hud.hitM > 0) hud.hitM -= rdt; if (hud.killM > 0) hud.killM -= rdt; if (hud.block > 0) hud.block -= rdt;
    const hmO = hud.killM > 0 ? clamp(hud.killM / 0.3, 0, 1) : hud.hitM > 0 ? clamp(hud.hitM / 0.1, 0, 1) : 0; setSty('hmO', $.hm, 'opacity', hmO.toFixed(2)); if (hmO > 0) setCls('hm', $.hm, 'gn-hm' + (hud.killM > 0 ? ' kill' : hud.hitHead ? ' head' : ''));
    setSty('blk', $.blk, 'opacity', hud.block > 0 ? '1' : '0');
    // weapon + ammo
    if (s && d) { setTxt('wpN', $.wpN, s.name); setTxt('wpC', $.wpC, has('gn_c_' + d.cls) ? tx('gn_c_' + d.cls) : d.cls);
      const inf = d.mag <= 0, low = !inf && s.mag <= Math.max(1, d.mag * 0.25), empty = !inf && s.mag <= 0; setTxt('amN', $.amN, inf ? '∞' : String(s.mag)); setTxt('amR', $.amR, inf ? '' : d.reserve < 0 ? '/ ∞' : '/ ' + s.reserve); setCls('am', $.am, 'am' + (empty ? ' empty' : low ? ' low' : ''));
      let fr = ''; for (let i = 0; i < Math.min(6, a.frags); i++) fr += '<u></u>'; if (C.fr !== fr) { C.fr = fr; $.fr.innerHTML = fr; }
      const hint = peace ? '' : a.reloadT > 0 ? tx('gn_reload') : empty ? (d.reserve >= 0 && s.reserve <= 0 ? tx('gn_noAmmo') : tx(touch ? 'gn_emptyT' : 'gn_empty')) : low && d.rk !== 'none' ? tx(touch ? 'gn_lowT' : 'gn_low') : ''; setTxt('hint', $.hint, hint);
      const heat = a.mount && d.heat ? clamp(a.mount.heat / d.heat, 0, 1) : -1; setSty('heatD', $.heat, 'display', heat >= 0 ? 'block' : 'none'); if (heat >= 0) setSty('heatW', $.heatI, 'width', Math.round(heat * 100) + '%'); }
    // health, armour, ability
    setTxt('nm', $.nm, nameOf(a.id)); if (C.ac !== a.id) { C.ac = a.id; HUD.el.style.setProperty('--ac', ACC[a.id] || '#fff'); }
    const hpK = clamp(a.hp / a.hp0, 0, 1); setSty('hpI', $.hpI, 'transform', 'scaleX(' + hpK.toFixed(3) + ')'); setCls('hpb', $.hpb, 'gn-bar hpb' + (hpK < 0.3 ? ' low' : '')); setSty('arD', $.arB, 'visibility', a.armor0 > 0 || a.armor > 0 ? 'visible' : 'hidden'); setSty('arI', $.arI, 'transform', 'scaleX(' + clamp(a.armor / Math.max(1, a.armor0 || 100), 0, 1).toFixed(3) + ')');
    const ab = ABIL[a.id]; if (ab) { setTxt('abN', $.abN, tx('gn_ab_' + a.id)); setTxt('abD', $.abD, tx('gn_abd_' + a.id)); const cd = Math.round(clamp(a.abCd / ab.cd, 0, 1) * 100); if (C.abCd !== cd) { C.abCd = cd; $.abC.style.setProperty('--cd', cd + '%'); if (HUD.btn.ability) HUD.btn.ability.style.setProperty('--cd', cd + '%'); } setCls('ab', $.ab, 'gn-ab' + (a.abOn > 0 ? ' on' : cd === 0 ? ' rdy' : '')); }
    // crew strip
    let key = ''; for (const id of S.order) { const m = memberOf(id); if (m) key += (m === a ? 'c' : '') + (m.down ? 'd' : '') + (m.out ? 'o' : '') + (m.away ? 'a' : '') + Math.round(clamp(m.hp / m.hp0, 0, 1) * 20) + '|'; }
    if (C.crew !== key && HUD.crewEls) { C.crew = key; S.order.forEach((id, i) => { const m = memberOf(id), el = HUD.crewEls[i]; if (!m || !el) return; el.className = 'gn-m' + (m === a ? ' cur' : '') + (m.down ? ' down' : '') + (m.out ? ' out' : '') + (m.away ? ' away' : ''); el.lastChild.firstChild.style.transform = 'scaleX(' + clamp(m.hp / m.hp0, 0, 1).toFixed(2) + ')'; }); }
    // compass
    const yaw = c.yaw, px = 400 / (100 * DEG); for (let i = 0; i < 8; i++) { const rel = wrapA(i * PI / 4 - yaw); $.compB[i].style.transform = 'translateX(' + (200 - rel * px).toFixed(1) + 'px)'; }
    let pi_ = 0; if (!peace) for (const e of S.enemies) { if (!e.alive || pi_ >= 8) continue; if (e.pingT > 0) e.pingT -= rdt; if (!(e.pingT > 0) && !(e.marked > S.time)) continue; const rel = wrapA(Math.atan2(e.x - a.x, e.z - a.z) - yaw); if (Math.abs(rel) > 55 * DEG) continue; const el = $.compI[pi_++]; el.style.display = 'block'; el.style.transform = 'translateX(' + (200 - rel * px).toFixed(1) + 'px)'; }
    for (let i = pi_; i < 8; i++) if ($.compI[i].style.display !== 'none') $.compI[i].style.display = 'none';
    const ob = S.obj; if (ob && ob.at) { const rel = clamp(wrapA(Math.atan2(ob.x - a.x, ob.z - a.z) - yaw), -50 * DEG, 50 * DEG); $.compU.style.display = 'block'; $.compU.style.transform = 'translateX(' + (200 - rel * px).toFixed(1) + 'px) rotate(45deg)'; } else if ($.compU.style.display !== 'none') $.compU.style.display = 'none';
    // world markers: the objective, friends who are down, marked enemies (the eye / the tip), live grenades
    let mi = 0; const cap = S.cap.markers || 12;
    if (show) {
      if (ob && ob.at) { const dist = hyp(ob.x - a.x, ob.z - a.z); if (dist > 2.5) { const p = project(ob.x, ob.y + 1.6, ob.z, true); setMark(mi++, p.edge ? 'edge' : '', p.x, p.y, Math.round(dist) + ' m'); } }
      for (const m of S.members) { if (m === a || m.away || mi >= cap) continue; if (m.down && !m.out) { const p = project(m.x, m.y + 0.9, m.z, true); setMark(mi++, 'dn' + (p.edge ? ' edge' : ''), p.x, p.y, nameOf(m.id) + ' ' + Math.ceil(m.downT)); } else if (m.alive && !m.out && m.vdist > 9) { const p = project(m.x, m.y + 2.05, m.z, false); if (p.on) setMark(mi++, 'pal', p.x, p.y, nameOf(m.id), ACC[m.id] || '#6fe38a'); } }
      if (!peace) for (const e of S.enemies) { if (mi >= cap) break; if (!e.alive || !(e.marked > S.time)) continue; const p = project(e.x, e.y + (e.crouch ? 1.3 : 2.0), e.z, false); if (p.on) setMark(mi++, e.tip ? 'tip' : 'foe', p.x, p.y, e.tip ? '$$' : ''); }
      for (const pj of S.projs) { if (mi >= cap) break; if (!pj.on || pj.kind !== 'frag' || pj.by.team === 0 || hyp(pj.x - a.x, pj.z - a.z) > 9) continue; const p = project(pj.x, pj.y + 0.3, pj.z, true); setMark(mi++, 'nade' + (p.edge ? ' edge' : ''), p.x, p.y, ''); }
      if (hud.sniperT > 0 && hud.sniperA && hud.sniperA.alive && mi < cap) { const e = hud.sniperA, p = project(e.x, e.y + 1.5, e.z, true); setMark(mi++, 'nade' + (p.edge ? ' edge' : ''), p.x, p.y, ''); }
    }
    for (let i = mi; i < HUD.marks.length; i++) { const m = HUD.marks[i]; if (m.on) { m.on = false; m.el.style.display = 'none'; } }
    // damage arcs, vignettes
    for (let i = 0; i < 4; i++) { const r = HUD.arcs[i], el = $.arcs[i]; if (r.t > 0) { r.t -= rdt; const rel = wrapA(Math.atan2(r.x - a.x, r.z - a.z) - yaw); el.style.opacity = clamp(r.t / 0.5, 0, 1).toFixed(2); el.style.transform = 'rotate(' + (-rel).toFixed(3) + 'rad)'; r.on = true; } else if (r.on) { r.on = false; el.style.opacity = 0; } }
    hud.hurt = Math.max(0, hud.hurt - rdt * 0.9); setSty('vig', $.vig, 'opacity', clamp(hud.hurt, 0, 0.85).toFixed(2)); setSty('sup', $.sup, 'opacity', (clamp(a.sup, 0, 1) * 0.6).toFixed(2)); setSty('low', $.low, 'opacity', a.alive && !a.down && hpK < 0.3 ? ((0.3 - hpK) / 0.3 * 0.9).toFixed(2) : a.down ? '0.8' : '0');
    // warnings
    if (hud.nadeT > 0) hud.nadeT -= rdt; if (hud.sniperT > 0) hud.sniperT -= rdt; const warn = hud.nadeT > 0 ? tx('gn_grenade') : hud.sniperT > 0 ? tx('gn_sniper') : S.wiped ? tx('gn_wipe') : ''; setTxt('warn', $.warn, warn); setSty('warnO', $.warn, 'opacity', warn ? '1' : '0');
    // the down screen
    const dn = a.down && !S.wiped; setSty('down', $.down, 'display', dn ? 'block' : 'none'); if (dn) { const rv = a.reviveT > 0; setTxt('downT', $.downT, tx('gn_down')); setTxt('downS', $.downS, rv ? tx('gn_reviving', { n: nameOf(a.id) }) : tx(touch ? 'gn_downSubT' : 'gn_downSub')); setSty('downB', $.downB, 'transform', 'scaleX(' + clamp(a.downT / 30, 0, 1).toFixed(3) + ')'); }
    // the use prompt, action chips
    const U = S.useCur, useOn = !!U.o && show && !S.frozen && !(a.mount && S.time - (a.mountT || 0) > 3.5); /* on the gun the 'leave' prompt steps aside after a moment: it sat on the targets */ setSty('use', $.use, 'display', useOn ? 'flex' : 'none'); if (useOn) { setTxt('useT', $.useT, U.label); setSty('useP', $.useP, 'width', Math.round(clamp(U.prog, 0, 1) * 100) + '%'); }
    if (HUD.btn.use && C.useB !== useOn) { C.useB = useOn; HUD.btn.use.hidden = !useOn; if (!useOn) { S.tb.use = false; HUD.btn.use.classList.remove('on'); } }
    if (HUD.actEls) for (let i = 0; i < S.actions.length; i++) { const ac = S.actions[i], el = HUD.actEls[i]; if (!el) continue; if (ac.cd > 0) ac.cd = Math.max(0, ac.cd - dt); const st = (ac.on ? '' : 'h') + Math.round((ac.cooldown ? ac.cd / ac.cooldown : 0) * 50); if (ac._st !== st) { ac._st = st; el.style.display = ac.on ? '' : 'none'; el.style.setProperty('--cd', (ac.cooldown ? Math.round(ac.cd / ac.cooldown * 100) : 0) + '%'); } }
    // touch: button states, the move stick ring
    if (touch) { const B = HUD.btn; if (C.tAim !== S.tb.aim) { C.tAim = S.tb.aim; B.aim.classList.toggle('tog', S.tb.aim); } const st = Input.sticks.move; if (st) { $.stick.style.display = 'block'; $.stick.style.left = clamp(st.ox, 80, 560) + 'px'; $.stick.style.top = clamp(st.oy, 80, 640) + 'px'; const v = Input.stickVec('move', 0); $.stickI.style.transform = 'translate(' + (v.x * 45).toFixed(0) + 'px,' + (v.y * 45).toFixed(0) + 'px)'; } else if ($.stick.style.display !== 'none') $.stick.style.display = 'none';
      const fr = a.frags > 0; if (C.tN !== fr) { C.tN = fr; B.nade.classList.toggle('dis', !fr); } }
    if (HUD.helpT > 0) { HUD.helpT -= rdt; const on = HUD.helpT > 0 && HUD.helpT < 6.5 && S.o.help !== false && !peace; if (C.help !== on) { C.help = on; $.help.textContent = tx(touch ? 'gn_helpT' : 'gn_help'); $.help.classList.toggle('on', on); } }
  }

  /* ======================================================================= the session: open / frame / close, and the arena-facing API */
  const ROLE = { // defaults per AI role
    rush: { hp: 70, w: ['KITE', 'BRUTUS 12', 'VESPER 9'] }, cover: { hp: 85, w: ['ARAK-15', 'KITE'] }, flank: { hp: 80, w: ['KITE'] }, sniper: { hp: 70, w: ['LONGSHOT'] }, heavy: { hp: 420, armor: 160, w: ['HAMSA'], dmgK: 0.65 /* a wall of lead to keep you down, not a one-man wipe (play-01: 60 % of all damage) */ },
    shield: { hp: 130, w: ['VESPER 9'], dmgK: 0.6 /* one-handed behind the shield: slow and hard to drop, not a damage dealer */ }, guard: { hp: 85, w: ['ARAK-15'] }, patrol: { hp: 80, w: ['VESPER 9', 'KITE'] }, gunner: { hp: 90, w: ['ARAK-15'] } };
  const _noBtn = [];
  function groundAt(x, z, y) { const sp = S.sp; let g = sp.ground(x, z, y === undefined || y === null ? 0.3 : y + 0.3); if (g === null) g = sp.ground(x, z); return g === null ? (y || 0) : g; }
  function addMemberA(m) {
    const id = m.id, rig = hdFix(m.rig || makeCrewRig(id)), y = m.y === undefined || m.y === null ? groundAt(m.x, m.z) : m.y;
    const a = newActor({ id, kind: id, team: 0, faction: 'crew', rig, mine: !m.rig, x: m.x || 0, y, z: m.z || 0, h: m.h || 0, hp: LOADOUT.hp[id] || 100 });
    a.drawn = !S.peace; a.frags = LOADOUT.frags[id] === undefined ? 2 : LOADOUT.frags[id]; a.loadout = (m.loadout || LOADOUT.start[id] || ['VESPER 9']).slice(); setSlots(a, a.loadout);
    a.ai = squadBrain(a); S.members.push(a); S.actors.push(a); if (rig.group.parent !== S.root) S.root.add(rig.group); rig.group.visible = true; shadowOn(rig, S.q !== 'low');
    S.order = IDS.filter(i => S.members.some(q => q.id === i)).concat(S.members.filter(q => IDS.indexOf(q.id) < 0).map(q => q.id)); return a; }
  /* a rig HGun made itself (a member without a rig, an enemy): its own materials and its skeleton's bone texture go with it; a rig the arena handed in is never touched */
  function disposeRig(rig) { if (!rig || !rig.group) return; try { if (rig.group.parent) rig.group.parent.remove(rig.group); } catch (e) {} try { if (typeof rig.dispose === 'function') rig.dispose(); } catch (e) {} try { const b = rig.hd && rig.shadow; if (b && b.isMesh) { b.geometry.dispose(); b.material.dispose(); } } catch (e) {}
    try { rig.group.traverse(o => { if (o.isSkinnedMesh && o.skeleton && o.skeleton.boneTexture) o.skeleton.dispose(); }); } catch (e) {} }
  function giveRigBack(a) { unequip(a); if (a.shield) { if (a.shield.parent) a.shield.parent.remove(a.shield); a.shield = null; } const rig = a.rig, g = rig.group; g.scale.set(1, 1, 1); g.rotation.set(0, a.h, 0);
    try { rig.setPose('idle', 0, 1); } catch (e) {} if (a.mine || a.team !== 0) { if (a.team !== 0 && rig._gnKey) freeEnemyRig(rig); else if (g.parent) g.parent.remove(g); } else g.visible = true; }
  function spawnA(o) {
    o = o || {}; const kind = o.kind || 'thug', role = ROLE[o.ai] ? o.ai : 'cover', R = ROLE[role], kb = kindBase(kind), base = kb.base, kopts = kb.opts, faction = o.faction || KIND_FACTION[kind] || KIND_FACTION[base] || 'enemy';
    let x = o.x || 0, z = o.z || 0, y = o.y === undefined || o.y === null ? groundAt(x, z) : o.y; const n = S.seedN++;
    const looks = (isLAKind(base) && HModels.LA_VARIANTS && HModels.LA_VARIANTS[base]) || 6; // the cast deals a kind's looks by seed: use them all, neighbours differ
    const rig = o.rig || enemyRig(base, n % Math.min(12, looks), o.opts || kopts || (role === 'heavy' ? { heavy: true } : role === 'shield' ? { shield: true } : null));
    const a = newActor({ kind, tag: o.tag, team: 1, faction, rig, x, y, z, h: o.h || 0, hp: Math.round((o.hp || R.hp) * G.diff.hp), armor: o.armor === undefined ? (R.armor || 0) : o.armor, hostile: o.hostile, sleep: o.sleep, spawn: o });
    if (o.id) a.id = o.id; a.ownRig = !o.rig; a.ai = enemyBrain(a, role, o); a.dmgK = o.dmgK || R.dmgK || 1; setSlots(a, [W[o.weapon] ? o.weapon : R.w[n % R.w.length]]);
    if (role === 'heavy' && !rig._gnLA) rig.group.scale.setScalar(1.13); else rig.group.scale.setScalar(1);
    if (role === 'shield') { const sh = propModel('shield'); if (sh) { sh.position.set(0.1, 0.72, 0.42); rig.group.add(sh); a.shield = sh; } }
    if (role === 'gunner' && o.mount) a.ai.mount = o.mount;
    if (o.enter) { const e = o.enter, f = e.from || [x, y + 9, z]; if (e.kind === 'rappel') { a.enter = { kind: 'rappel', from: f, to: [x, y, z], u: 0, t: e.t || 2.4 }; a.y = f[1]; } else { a.x = f[0]; a.y = f[1]; a.z = f[2]; a.gx = a.x; a.gy = a.y; a.gz = a.z; a.enter = { kind: e.kind || 'run', u: 0, t: e.t || 8 }; setGoal(a, x, y, z, true); } a.awake = true; }
    S.enemies.push(a); S.actors.push(a); if (rig.group.parent !== S.root) S.root.add(rig.group); shadowOn(rig, S.q === 'high'); rig.group.visible = true; return a; }
  function removeActor(a) { let i = S.actors.indexOf(a); if (i >= 0) S.actors.splice(i, 1); i = S.enemies.indexOf(a); if (i >= 0) S.enemies.splice(i, 1); i = S.corpses.indexOf(a); if (i >= 0) S.corpses.splice(i, 1); if (a.cover) { a.cover.taken = null; a.cover = null; } if (a.mount) leaveMount(a); if (a.loopH) { try { a.loopH.stop(0.05); } catch (e) {} a.loopH = null; } a.gone = true; a.alive = false; giveRigBack(a); }
  function fromPt(p) { if (!p) return null; if (Array.isArray(p)) return p.length >= 3 ? { x: p[0], y: p[1], z: p[2] } : { x: p[0], z: p[1] }; return p; }
  function wavesTick(dt) { if (!S.queue.length) return; let alive = 0; for (const e of S.enemies) if (e.alive) alive++;
    for (let i = 0; i < S.queue.length; i++) { const w = S.queue[i]; if (w.delay > 0) { w.delay -= dt * (G.T.fast ? 6 : 1); continue; } w.t -= dt; if (w.t > 0 || alive >= S.cap.enemies || S.rigCount - poolFree() >= S.cap.rigs - S.members.length) continue;
      let qi = 0; while (qi < w.list.length && w.list[qi].solo && S.enemies.some(e => e.alive && e.ai && e.ai.role0 === w.list[qi].ai)) qi++; // a solo entry (one heavy at a time) waits while one of his role is up; the rest of the wave goes past him
      if (qi >= w.list.length) continue;
      const o = Object.assign({}, w.list.splice(qi, 1)[0]); if (!o.tag && w.tag) o.tag = w.tag; if (w.from && w.from.length && (o.x === undefined || o.z === undefined)) { // a spawn point: prefer one the camera does not see
        let best = null, bs = -1e9; for (let k = 0; k < w.from.length; k++) { const p = fromPt(w.from[(w.n + k) % w.from.length]), y = p.y === undefined ? groundAt(p.x, p.z) : p.y, sc = (onScreen(p.x, y + 1, p.z) ? -50 : 0) - k * 3 - (hyp(p.x - S.cur.x, p.z - S.cur.z) < 8 ? 40 : 0); if (sc > bs) { bs = sc; best = p; } }
        w.n++; o.x = best.x + rr(-0.6, 0.6); o.z = best.z + rr(-0.6, 0.6); if (best.y !== undefined) o.y = best.y; if (o.h === undefined) o.h = best.h === undefined ? Math.atan2(S.cur.x - o.x, S.cur.z - o.z) : best.h; }
      const a = spawnA(o); alive++; w.t = w.gap; if (!o.sleep && !o.path && o.hostile !== false && !a.enter) alertActor(a, S.cur); if (!w.list.length) { S.queue.splice(i, 1); i--; } } }
  function poolFree() { let n = 0; for (const k in S.rigPool) n += S.rigPool[k].length; return n; }
  function zonesTick() { const a = S.cur; if (!a) return; for (let i = 0; i < S.zones.length; i++) { const zn = S.zones[i], b = zn.box; let inside; if (zn.r) inside = hyp(a.x - b.x, a.z - b.z) < zn.r && (b.y === undefined || Math.abs(a.y - b.y) < 2.5); else inside = a.x >= b[0] && a.x <= b[2] && a.z >= b[1] && a.z <= b[3] && (b.length < 6 || (a.y >= b[4] - 0.5 && a.y <= b[5]));
      if (inside && !zn.inside) { zn.inside = true; if (zn.once) { S.zones.splice(i, 1); i--; } try { zn.fn && zn.fn(a); } catch (e) { console.error('HGun.zone', e); } if (!S) return; emit('zone', a, { tag: zn.tag }); } else if (!inside) zn.inside = false; } }

  function frame(dt) {
    if (!S) return; const H = S.H, rdt = H.realDt || dt, ses = S; S.dt = dt; S.time += dt; S.rtime += rdt; S.hitSnd = 0; S.pathBudget = 4; S.touch = !!Input.touchMode; S.slots = S.touch ? 2 : 3; S.enemyAcc = S.touch ? 0.78 : 1; S.enemyDmg = S.touch ? 0.85 : 1;
    if (S.hold > 0) S.hold -= dt; if (S.combatT > 0) S.combatT -= dt;
    if (S.o.update) { try { S.o.update(dt, rdt); } catch (e) { console.error('HGun: arena update', e); } if (S !== ses) return; }
    readInput(dt); if (S.tapSwitch) { S.inp.switchTo = S.tapSwitch; S.tapSwitch = null; }
    let a = S.cur;
    if (a) { if (S.frozen || S.parked) { if (a.ai && a.ai.hold && !a.down && a.alive && !a.mount && !a.falling && a.vaultT <= 0 && !(a.stag > 0)) { a.crouch = false; holdWalk(a, a.ai, dt); } /* frozen + held: the player's own member walks to his mark as well */ else { a.vx = a.vz = 0; a.aiming = false; a.sprint = false; if (!a.falling && a.vaultT <= 0) { a.spd = 0; } else moveActor(a, 0, 0, dt); } S.inp.fire = false; }
      else { control(a, dt); if (S !== ses) return; a = S.cur; }
      if (a.down && !S.wiped && !S.frozen) { if (a.reviveT > 0) a.reviveT -= dt; else a.downT -= dt; if (a.downT <= 0) { a.out = true; const id = nextUp(a.id); if (id) { hudToast(tx('gn_out', { n: nameOf(a.id) })); setActive(id, false); a = S.cur; } else { S.wiped = true; S.wipeT = 0.6; } } } }
    let k = 0; for (const m of S.members) { if (m === S.cur) { k++; continue; } if (m.reviveT > 0) m.reviveT -= dt; squadTick(m, dt, k++); }
    for (let i = 0; i < S.enemies.length; i++) { const e = S.enemies[i]; if (e.alive) enemyTick(e, dt); }
    // timers, the dead, regeneration
    const cam = H.camera.position;
    for (let i = S.actors.length - 1; i >= 0; i--) { const x = S.actors[i]; x.vdist = hyp(x.x - cam.x, x.y - cam.y, x.z - cam.z); x.vis = x === S.cur || x.vdist < 5 || onScreen(x.x, x.y + 1, x.z, 1.35);
      if (!x.alive) { x.deadT += dt; if (x.kx || x.kz) { const sl = Math.exp(-5 * dt); pushA(x, x.kx * dt, x.kz * dt); x.kx *= sl; x.kz *= sl; } if (x.deadT > 6.6 || (x.deadT > 1.5 && S.corpses.length > S.cap.corpses + 4 && !x.vis)) removeActor(x); continue; }
      poseTimers(x, dt); if (x.abCd > 0) x.abCd -= dt; if (x.abOn > 0) x.abOn -= dt;
      if (x.team === 0) { if (x.dmgBoost > 0) { x.dmgBoost -= dt; x.dmgK = 1.35; } else x.dmgK = 1; if (!x.down && x.hp < x.hp0) { x.regenT -= dt; if (x.regenT <= 0) x.hp = Math.min(x.hp0, x.hp + 16 * dt); if (S.healT > 0 && S.healBy && hyp(x.x - S.healBy.x, x.z - S.healBy.z) < 30) x.hp = Math.min(x.hp0, x.hp + 30 * dt); } } }
    separate(dt); projTick(dt); targetsTick(dt); barrelsTick(dt); pickupsTick(dt); mountsTick(dt); zonesTick(); if (S !== ses) return; usesTick(dt); if (S !== ses) return; wavesTick(dt);
    // abilities that run on a clock
    if (S.healT > 0) S.healT -= dt; if (S.eyeT > 0) S.eyeT -= dt; if (S.tipT > 0) { S.tipT -= dt; if (S.tipT <= 0 && S.tipA) { S.tipA.tip = false; S.tipA = null; } }
    if (S.focusT > 0) { S.focusT -= rdt; H.timeScale = 0.42; H.desat = 0.4; S.focusOn = true; if (S.focusT <= 0 || !S.cur || S.cur.down) S.focusT = 0; } else if (S.focusOn) { S.focusOn = false; H.timeScale = 1; H.desat = 0; SND.ui('slowOut', 0.8); }
    if (S.clearSay > 0) { S.clearSay -= dt; if (S.clearSay <= 0) { const c = nearestCrew(S.cur.x, S.cur.z, S.cur) || S.cur; if (countTag(null) === 0) crewBark(c, 'clear', true); } }
    // everybody down
    if (S.wiped) { S.wipeT -= dt; if (S.wipeT <= 0 && !S.wipeSent) { S.wipeSent = true; S.retries++; emit('wipe', S.cur, {}); if (S !== ses) return; } if (S.wiped && S.wipeT < -3.5 && S.snap) { restore(); } }
    for (let i = 0; i < S.actors.length; i++) poseActor(S.actors[i], dt);
  }
  /* ---- the sniper's glint (play-01): a lens flash on his scope for as long as he lines up a shot (a.glint = the telegraph left); with the beep in shootAt */
  let _glTex = null;
  function glintTex(T) { if (_glTex) return _glTex; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.16, 'rgba(255,244,214,0.95)'); g.addColorStop(0.42, 'rgba(255,206,130,0.28)'); g.addColorStop(1, 'rgba(255,180,90,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    x.fillStyle = 'rgba(255,250,232,0.8)'; x.fillRect(0, 31, 64, 2); x.fillRect(31, 6, 2, 52); _glTex = new T.CanvasTexture(c); return _glTex; }
  function glintTick(dt, cam) { const L = S.glints; let n = 0;
    for (const e of S.enemies) { if (!(e.glint > 0)) continue; e.glint -= dt; if (!e.alive || n >= 3) continue; let sp = L[n];
      if (!sp) { const T = S.H.T; sp = L[n] = new T.Sprite(new T.SpriteMaterial({ map: glintTex(T), transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); sp.renderOrder = 5; sp.userData.rlSkip = true; sp.userData.lkNoCast = true; }
      if (sp.parent !== S.root) S.root.add(sp);
      const ey = eyeY(e), d = hyp(e.x - cam.position.x, ey - cam.position.y, e.z - cam.position.z), pulse = 0.75 + 0.4 * Math.abs(Math.sin(S.rtime * 11));
      sp.position.set(e.x + Math.sin(e.yaw) * 0.5, ey + 0.03, e.z + Math.cos(e.yaw) * 0.5); sp.scale.setScalar(Math.max(0.45, d * 0.032) * pulse); sp.visible = true; n++; }
    for (let i = n; i < L.length; i++) L[i].visible = false; }
  function post(dt, cam) { // after the camera: effects, the look, the HUD, the listener
    if (!S) return; const H = S.H; SND.cam = cam;
    try { glintTick(dt, cam); } catch (e) {}
    try { S.fx.update(dt, cam); } catch (e) {}
    const L = S.look; if (L) { try { if (L.update) L.update(dt, cam); const li = L.interior; if (li) { if (li.exposure !== undefined) S.int.exposure = li.exposure; if (li.grade !== undefined) S.int.grade = li.grade; if (li.bloomTh !== undefined) S.int.bloomTh = li.bloomTh; } } catch (e) {} }
    hudUpdate(dt);
  }

  /* ---- snapshot / restore: the arena calls snapshot() when a phase begins and restore() to retry it */
  function snapshot() { if (!S) return null; const sp = S.sp;
    const sn = { time: S.time, active: S.cur ? S.cur.id : null, peace: S.peace, obj: S.obj ? Object.assign({}, S.obj) : null, objArg: S.objArg, phase: G.phase,
      members: S.members.map(m => ({ id: m.id, x: m.x, y: m.y, z: m.z, h: m.h, away: !!m.away, loadout: m.slots.filter((s, i) => !(m.downSlot && i === m.slots.length - 1)).map(s => s.name), frags: Math.max(m.frags, LOADOUT.frags[m.id] === undefined ? 2 : LOADOUT.frags[m.id]), hold: m.ai && m.ai.hold ? m.ai.hold : null })),
      enemies: S.enemies.filter(e => e.alive && e.spawn).map(e => e.spawn), queue: S.queue.map(w => ({ list: w.list.map(o => Object.assign({}, o)), tag: w.tag, delay: w.delay, from: w.from, gap: w.gap, t: 0, n: 0 })),
      solids: sp.solids.filter(s => s.hp0 || s.tag).map(s => [s, s.on, s.hp]), barrels: S.barrels.filter(b => !b.dead).map(b => ({ x: b.x, y: b.y, z: b.z, tag: b.tag, r: b.r, dmg: b.dmg })),
      pickups: S.pickups.filter(p => p.on).map(p => ({ kind: p.kind, x: p.x, y: p.y, z: p.z, amount: p.amount, tag: p.tag, ttl: p.ttl })), targets: S.targets.filter(t => !t.barrel).map(t => [t, t.hp, t.dead, t.parts.map(p => [p.hp, p.dead])]),
      uses: S.uses.map(u => [u, u.on]), actions: S.actions.map(u => [u, u.on]), zones: S.zones.slice(), stats: JSON.parse(JSON.stringify(S.stats)) };
    S.snap = sn; return sn; }
  function restore(sn) { if (!S) return false; sn = sn || S.snap; if (!sn) return false; const sp = S.sp;
    for (const e of S.enemies.slice()) removeActor(e); for (const c of S.corpses.slice()) removeActor(c); S.enemies.length = 0; S.corpses.length = 0;
    for (const pj of S.projs) { if (pj.on) { pj.on = false; if (pj.mesh) pj.mesh.visible = false; if (pj.loop) { try { pj.loop.stop(0.05); } catch (e) {} pj.loop = null; } } }
    try { S.fx.clear(); } catch (e) {} SAY.clear();
    for (const b of S.barrels) { if (b.g.parent) b.g.parent.remove(b.g); if (b.t && !b.t.dead) b.t.remove(); } S.barrels.length = 0; for (const p of S.pickups) if (p.on) p.remove(); S.pickups.length = 0;
    for (const m of S.mounts) { if (m.user) leaveMount(m.user); m.heat = 0; m.yaw = m.h; }
    for (const r of sn.solids) { const s = r[0]; s.hp = s.hp0 || r[2]; sp._setSolid(s, r[1]); if (s.user && s.user.isObject3D) s.user.visible = r[1]; }
    for (const r of sn.targets) { const t = r[0]; if (S.targets.indexOf(t) < 0) continue; t.hp = t.hp0; t.dead = false; t.parts.forEach((p, i) => { p.hp = p.hp0; p.dead = false; p.solid.on = true; }); }
    for (const r of sn.uses) if (S.uses.indexOf(r[0]) >= 0) r[0].on = r[1]; for (const r of sn.actions) if (S.actions.indexOf(r[0]) >= 0) { r[0].on = r[1]; r[0].cd = 0; }
    S.zones = sn.zones.slice(); for (const zn of S.zones) zn.inside = false;
    for (const b of sn.barrels) barrel(b.x, b.y, b.z, b); for (const p of sn.pickups) pickup(p.kind, p.x, p.y, p.z, p);
    S.peace = sn.peace; S.wiped = false; S.wipeSent = false; S.wipeT = 0; S.frozen = false; S.hold = 0; S.focusT = 0; S.healT = 0; S.eyeT = 0; S.tipT = 0; S.tipA = null; S.drawAsk = false; S.combatT = 0; S.shot = null; S.useCur.o = null; S.stats = JSON.parse(JSON.stringify(sn.stats));
    for (const r of sn.members) { const m = memberOf(r.id); if (!m) continue; if (m.mount) leaveMount(m); m.down = false; m.out = false; m.downT = 0; m.downSlot = false; m.away = r.away; m.hp = m.hp0; m.armor = m.armor0; m.inv = 1.5; m.stag = 0; m.rollT = 0; m.abCd = 0; m.abOn = 0; m.frags = r.frags; m.sup = 0; m.reviving = null; m.reviveT = 0; m.drawn = !S.peace; m.crouch = false; m.aiming = false;
      teleportA(m, r.x, r.z, r.y, r.h); m.wi = 0; m.slots = []; setSlots(m, r.loadout); m.ai = squadBrain(m); if (r.hold) m.ai.hold = r.hold; }
    for (const o of sn.enemies) { const a = spawnA(o); if (o._alerted) alertActor(a, null); } S.queue = sn.queue.map(w => ({ list: w.list.map(o => Object.assign({}, o)), tag: w.tag, delay: w.delay, from: w.from, gap: w.gap, t: 0, n: 0 }));
    S.obj = sn.obj ? Object.assign({}, sn.obj) : null; S.objArg = sn.objArg; if (S.o.hud !== false && window.HHud && HHud.setObjective) { const o = S.objArg; try { HHud.setObjective(o ? o.title || '' : '', o ? objLines(o.lines) : []); } catch (e) {} }
    if (sn.active && memberOf(sn.active)) { S.cur = null; for (const m of S.members) m.isPlayer = false; S.cur = memberOf(sn.active); S.cur.isPlayer = true; }
    const c = S.cam; c.yaw = S.cur.h; c.pitch = 0; c.snap = true; c.recP = 0; c.trauma = 0; S.hud.hurt = 0; S.hud.dirty = true; S.fadeT = 0.4; if (S.bot) { S.bot.tgt = null; S.bot.cov = null; S.bot.useHeld = false; }
    G.phase = sn.phase; emit('restore', S.cur, {}); return true; }
  function objLines(lines) { return (lines || []).map(l => (typeof l === 'string' ? { t: l } : l)); }

  /* ---- open / close */
  G.sens = 1; G.sensTouch = 1; G.invertY = false; G.autoFire = true;
  G.space = () => makeSpace();
  G.open = function (H, o) {
    if (S) G.close(); o = o || {}; H = H || window.Heist; if (!H || !H.T || !window.HModels) return false; const T = H.T; scratch(T); mcReset(H); SND.reset(); SND.cam = H.camera; SND.mute = false;
    let sp = o.space; if (!sp) { sp = makeSpace(); sp.bounds(-60, -60, 60, 60); } if (!sp.baked) sp.done();
    const q = CAP[o.quality] ? o.quality : CAP[H.q] ? H.q : 'high', scene = o.scene || new T.Scene();
    S = { H, o, scene, root: o.root || scene, ownScene: !o.scene, sp, look: o.look || null, q, cap: CAP[q], fx: null, actors: [], enemies: [], members: [], order: [], targets: [], barrels: [], pickups: [], mounts: [], projs: [], projMesh: {}, corpses: [], queue: [], uses: [], zones: [], actions: [], easeK: 1, glints: [],
      rigPool: {}, rigCount: 0, seedN: 0, castP: { die: laPose('dieBack') && laPose('dieFront') && laPose('dieRight') && laPose('dieLeft') && laPose('dieKnees'), stag: laPose('stagger') }, stats: { shots: 0, hits: 0, kills: { total: 0 }, headshots: 0, downs: 0, revives: 0, score: 0 }, retries: 0,
      hud: { block: 0, hitM: 0, hitHead: false, killM: 0, killHead: false, hurt: 0, nadeT: 0, downT: 0, sniperT: 0, sniperA: null, dirty: true },
      cam: { yaw: 0, pitch: PITCH0, side: 1, sideK: 1, eye: 1.6, fx: 0, fz: 0, dist: 2.8, px: 0, py: 2, pz: 0, recP: 0, recRate: 8, kickFov: 0, trauma: 0, snap: true, hideRig: false, scope: false },
      inp: newInput(), keys: { tab: false, n: 0, x: false }, tb: { fire: false, aim: false, use: false, dx: 0, dy: 0, p: { reload: false, weapon: false, nade: false, roll: false, crouch: false, use: false, melee: false, ability: false, action: null } },
      aim: { x: 0, y: 0, z: 0, d: 0, actor: null, target: null, part: null, dx: 0, dy: 0, dz: 1 }, as: { actor: null, x: 0, y: 0, z: 0, d: 0, ang: 9, yaw: 0, pitch: 0 }, useCur: { o: null, kind: '', prog: 0, label: '', hold: 0 },
      bot: { t: 0, clock: 0, tgt: null, tt: null, cov: null, covT: 0, down: null, ex: 0, ey: 0, idle: 0, idleM: 0, nadeT: 3, noPath: 0, atObj: 0, objRef: null, hi: false, react: 0, semi: 0, strafe: 1, strafeT: 0, stuckN: 0, stuckT: 0, stuck: 0, wanderT: 0, wx: 0, wy: 0, wz: 0, swT: 0, sx: 0, sz: 0, useHeld: false, wob: 0 },
      time: 0, rtime: 0, dt: 0, listeners: [], mb: 0, wheel: 0, hadLock: false, int: null, aimLast: null, allow: null, autoT: 0, fireBuf: 0, prevFire: false, wasAim: false, onEnemy: false, tapSwitch: null,
      barkT: -9, ebarkT: -9, spotT: -9, ehurtT: -9, clearT: -99, clearSay: 0, nadeSayT: -9, sniperSayT: -9, flankSayT: -9, enadeT: -9, hitMT: -9, hurtSndT: -9, whizT: -9, hitSnd: 0,
      quiet: !!o.quiet, peace: !!o.peace, frozen: false, hold: 0, drawAsk: false, squadFree: false, combatT: 0, squadDmg: 0.55, enemyDmg: 1, enemyAcc: 1, dropRate: o.drops === undefined ? 0.22 : o.drops, slots: 3, touch: !!Input.touchMode,
      wiped: false, wipeT: 0, wipeSent: false, obj: null, objArg: null, shot: null, eyeT: 0, tipT: 0, tipA: null, focusT: 0, focusOn: false, healT: 0, healBy: null, fadeT: 0, fadeK: 1, flash: 0, hideHud: false,
      paths: 0, bigPaths: 0, bigPathT: 0, pathBudget: 4, stuckFix: 0, unstuck: 0, catchUps: 0, snap: null, prevInt: H.interior || null, prevState: H.state, btn0: null, mod: null };
    sp.session = { rayActors: (ox, oy, oz, dx, dy, dz, max, hit, ignore) => (S ? rayActors(ox, oy, oz, dx, dy, dz, max, hit, ignore || null, -2) : false) };
    for (const c of sp.cover) { c.taken = null; }
    S.fx = makeFx(H, S.root, q);
    for (const m of o.members || []) if (m && m.id) addMemberA(m);
    if (!S.members.length) addMemberA({ id: 'yoav', x: 0, z: 0, h: 0 });
    S.cur = memberOf(o.active) || S.members[0]; S.cur.isPlayer = true; S.cam.yaw = S.cur.yaw = S.cur.h; S.cam.fx = S.cur.x; S.cam.fz = S.cur.z;
    S.int = { scene, update: frame, camera: (dt, c) => { if (!S) return; camUpdate(dt, c); post(dt, c); }, touchButtons: () => _noBtn, pointerLock: true, noSticks: () => true, exposure: o.exposure || 1, grade: o.grade === undefined ? 0.3 : o.grade, bloomTh: o.bloomTh };
    if (S.look && S.look.interior) { const li = S.look.interior; if (li.exposure !== undefined) S.int.exposure = li.exposure; if (li.grade !== undefined) S.int.grade = li.grade; if (li.bloomTh !== undefined) S.int.bloomTh = li.bloomTh; }
    H.interior = S.int; H.state = 'interior';
    S.btn0 = Input.BTN; Input.BTN = { dash: { x: -9999, y: -9999 }, special: { x: -9999, y: -9999 }, r: 38, hit: 0 };
    S.mod = { preUpdate() { if (S && H.interior === S.int && !H.paused) grabKeys(); } }; H.mods.unshift(S.mod);
    bindInput(); hudOpen(); try { if (window.HHud && HHud.prompt) HHud.prompt('', ''); } catch (e) {} G.active = true; G.phase = o.phase || 'open'; G._last = null;
    camUpdate(0, H.camera); for (const a of S.actors) { poseTimers(a, 0); poseActor(a, 0); }
    snapshot(); try { H.renderer.compile(scene, H.camera); } catch (e) {}
    return G;
  };
  G.close = function () {
    if (!S) return; const H = S.H, ses = S;
    G._last = { ok: !S.wiped, time: S.time, retries: S.retries, phase: G.phase, stats: G.stats() };
    try { unbindInput(); } catch (e) {} try { hudClose(); } catch (e) {} try { SAY.clear(); } catch (e) {}
    try { const i = H.mods.indexOf(S.mod); if (i >= 0) H.mods.splice(i, 1); if (S.btn0) Input.BTN = S.btn0; if (S.focusOn) { H.timeScale = 1; H.desat = 0; } } catch (e) {}
    try { for (const a of S.actors.slice()) { if (a.loopH) { try { a.loopH.stop(0.05); } catch (e) {} a.loopH = null; } if (a.mount) { a.mount.user = null; a.mount = null; } giveRigBack(a); } } catch (e) {}
    try { for (const a of S.members) if (a.mine) disposeRig(a.rig); for (const k in S.rigPool) { for (const r of S.rigPool[k]) disposeRig(r); S.rigPool[k].length = 0; } } catch (e) {}
    try { for (const pj of S.projs) if (pj.loop) { try { pj.loop.stop(0.05); } catch (e) {} } for (const k in S.projMesh) for (const m of S.projMesh[k]) if (m.parent) m.parent.remove(m); for (const p of S.pickups) if (p.g.parent) p.g.parent.remove(p.g); for (const b of S.barrels) if (b.g.parent) b.g.parent.remove(b.g); for (const m of S.mounts) if (m.own && m.model && m.model.parent) m.model.parent.remove(m.model); } catch (e) {}
    try { if (S.fx) { if (S.fx.kit) { S.fx.clear && S.fx.clear(); S.fx.dispose && S.fx.dispose(); } else S.fx.dispose(); } } catch (e) {}
    try { for (const g of S.glints) { if (g.parent) g.parent.remove(g); g.material.dispose(); } S.glints.length = 0; } catch (e) {}
    try { S.sp.session = null; S.sp.dyn.length = 0; for (const c of S.sp.cover) c.taken = null; } catch (e) {}
    try { if (H.interior === S.int) { H.interior = S.prevInt; H.state = S.prevInt ? 'interior' : (S.prevState === 'interior' ? 'play' : S.prevState || 'play'); } } catch (e) {}
    try { if (document.pointerLockElement === H.canvas && !S.prevInt) { /* the next owner decides */ } } catch (e) {}
    S = null; G.active = false; G.phase = 'off'; emitClosed(ses);
  };
  function emitClosed(ses) { for (const l of G._listeners.slice()) if (l.type === 'close') { try { l.fn({ type: 'close', ev: 'close' }); } catch (e) {} } }
  G.stop = function () { try { G.close(); } catch (e) { console.error('HGun.stop', e); } if (S) { try { hudClose(); } catch (e) {} S = null; } G.active = false; G.phase = 'off'; };
  G.on = (type, fn) => { const l = { type, fn }; G._listeners.push(l); return { remove() { const i = G._listeners.indexOf(l); if (i >= 0) G._listeners.splice(i, 1); } }; };
  G.off = (type, fn) => { for (let i = G._listeners.length - 1; i >= 0; i--) if (G._listeners[i].type === type && (!fn || G._listeners[i].fn === fn)) G._listeners.splice(i, 1); };

  /* ---- the arena-facing API (all of it needs an open session) */
  G.spawn = o => (S ? spawnA(o) : null);
  G.wave = (list, o) => { if (!S) return 0; o = o || {}; S.queue.push({ list: (list || []).map(q => Object.assign({}, q)), tag: o.tag || null, delay: o.delay || 0, from: o.from || null, gap: o.gap === undefined ? 0.45 : o.gap, t: 0, n: 0 }); return list.length; };
  G.count = tag => (S ? countTag(tag === undefined ? null : tag) : 0);
  /* fairness knobs for the arenas (play-01): ease(k) scales everything the enemies do to the crew (1 = as built; the arena eases after
     repeated wipes of one wave and puts it back for the next); hint(html, secs) shows one line (with <kbd>) on the HUD, null clears it */
  G.hurry = (tag, s) => { if (!S) return 0; let m = 1e9; for (const w of S.queue) if (w.tag === tag) m = Math.min(m, w.delay); if (m === 1e9) return 0; const sh = Math.max(0, m - (s || 0)); for (const w of S.queue) if (w.tag === tag) w.delay -= sh; return sh; }; // queued waves of a tag held with a long delay: the first goes now (s later), the rest keep their spacing
  G.ease = k => { if (!S) return 1; if (k !== undefined) S.easeK = clamp(+k || 1, 0.3, 1); return S.easeK; };
  G.hint = (html, secs) => { if (!S || !HUD.$) return; const h = HUD.$.ahint; if (!html || S.o.hud === false) { HUD.hintT = 0; h.classList.remove('on'); return; } h.innerHTML = html; h.classList.add('on'); HUD.hintT = secs || 9; };
  G.zone = (box, fn, o) => { if (!S) return null; o = o || {}; const zn = { box, r: !Array.isArray(box) && box && box.r ? box.r : 0, fn, once: !!o.once, tag: o.tag || null, inside: false }; S.zones.push(zn); return { remove() { if (!S) return; const i = S.zones.indexOf(zn); if (i >= 0) S.zones.splice(i, 1); } }; };
  G.objective = o => { if (!S) return; S.objArg = o || null; if (!o) S.obj = null; else if (o.at) { const p = o.at; S.obj = Array.isArray(p) ? { x: p[0], y: p[1], z: p[2], at: true, r: o.r || 1.0 } : { x: p.x, y: p.y || 0, z: p.z, at: true, r: o.r || 1.0 }; } else S.obj = null;
    if (S.o.hud !== false && window.HHud && HHud.setObjective) { try { HHud.setObjective(o ? o.title || '' : '', o ? objLines(o.lines) : []); } catch (e) {} } };
  G.barrel = (x, y, z, o) => (S ? barrel(x, y, z, o) : null);
  G.pickup = (kind, x, y, z, o) => (S ? pickup(kind, x, y, z, o) : null);
  G.mounted = o => (S ? mounted(o || {}) : null);
  G.explode = (x, y, z, o) => { if (!S) return; o = Object.assign({}, o || {}); if (typeof o.by === 'string') o.by = memberOf(o.by); explode(x, y, z, o); };
  G.setLoadout = (id, list) => { if (!S) return false; const m = memberOf(id); if (!m) return false; m.loadout = list.slice(); m.wi = 0; setSlots(m, list); if (m.wm) m.wm.visible = m.drawn; S.hud.dirty = true; return true; };
  G.give = (id, weapon, ammo) => { if (!S) return false; const m = memberOf(id); if (!m) return false; if (weapon === 'FRAG' || weapon === 'frag') { m.frags = Math.min(8, m.frags + (ammo || 1)); return true; } if (weapon === 'armor' || weapon === 'armour') { m.armor0 = 100; m.armor = Math.min(100, m.armor + (ammo || 100)); return true; } if (weapon === 'health') { m.hp = Math.min(m.hp0, m.hp + (ammo || m.hp0)); return true; }
    if (!W[weapon]) return false; const have = m.slots.find(s => s.name === weapon); if (have) { have.reserve = have.d.reserve < 0 ? -1 : Math.min(have.d.reserve * 2, have.reserve + (ammo === undefined ? have.d.reserve : ammo)); return true; }
    const s = mkSlot(weapon, ammo); if (ammo !== undefined && s.d.mag > 0) { s.mag = Math.min(s.d.mag, Math.max(0, ammo)); s.reserve = s.d.reserve < 0 ? -1 : Math.max(0, ammo - s.mag); } /* `ammo` is everything he gets with a new weapon: give(id, 'SHOFAR', 4) = one in the tube + 3 */ if (m.slots.length >= 3) { m.slots[m.slots.length - 1] = s; if (m.wi === m.slots.length - 1) equip(m, m.wi, true); } else m.slots.push(s); emit('pickup', m, { kind: weapon, weapon: true, given: true }); return true; };
  G.freeze = on => { if (!S) return; S.frozen = !!on; if (on) { S.mb = 0; S.tb.fire = false; S.inp.fire = false; for (const m of S.members) { m.aiming = false; m.sprint = false; m.vx = m.vz = 0; } } };
  G.cam = s => { if (!S) return; S.shot = s || null; if (s && typeof s === 'object') { s._first = true; s._t = undefined; } S.cam.snap = true; };
  G.say = (who, text, o) => { if (S) SAY.say(who, text, o); };
  G.setActive = id => (S ? setActive(id, false) : false);
  // the player's own member stands still and takes no input (the player is busy with something else: a crane, a camera); everybody else goes on
  G.park = on => { if (!S) return; S.parked = !!on; if (S.cur) { S.cur.vx = S.cur.vz = 0; S.cur.spd = 0; } };
  G.teleport = (id, x, z, y, h) => { if (!S) return false; const a = typeof id === 'string' ? (memberOf(id) || S.actors.find(q => q.id === id)) : id; if (!a) return false; if (a.mount) leaveMount(a); teleportA(a, x, z, y, h); if (a === S.cur) { S.cam.snap = true; if (h !== undefined && h !== null) { S.cam.yaw = h; S.cam.pitch = PITCH0; } } return true; };
  G.stats = () => (S ? { shots: S.stats.shots, hits: S.stats.hits, kills: Object.assign({}, S.stats.kills), headshots: S.stats.headshots, downs: S.stats.downs, revives: S.stats.revives, time: S.time, score: S.stats.score } : (G._last ? G._last.stats : null));
  G.peace = on => { if (!S) return; S.peace = !!on; S.drawAsk = false; for (const m of S.members) { m.drawn = !S.peace; if (m.wm) m.wm.visible = m.drawn; if (m.wm2) m.wm2.visible = m.drawn; m.aiming = false; } };
  G.use = o => { if (!S) return null; const u = { x: o.x, y: o.y === undefined ? groundAt(o.x, o.z) : o.y, z: o.z, r: o.r || 1.6, label: o.label || '', hold: o.hold || 0, once: !!o.once, tag: o.tag || null, can: o.can || null, onUse: o.onUse || null, on: true, bot: o.bot };
    S.uses.push(u); return { enable(on) { u.on = on !== false; }, remove() { u.on = false; if (!S) return; const i = S.uses.indexOf(u); if (i >= 0) S.uses.splice(i, 1); }, get on() { return u.on; } }; };
  G.target = o => (S ? target(o || {}) : null);
  G.addMember = m => { if (!S || !m || !m.id) return null; let a = memberOf(m.id); if (a) return a; a = addMemberA(m); poseTimers(a, 0); hudCrew(); return a; };
  G.removeMember = id => { if (!S) return false; const m = memberOf(id); if (!m || S.members.length <= 1) return false; if (m === S.cur) { const n = nextUp(id) || S.members.find(q => q !== m).id; setActive(n, false); if (S.cur === m) { S.cur = S.members.find(q => q !== m); S.cur.isPlayer = true; } }
    S.members.splice(S.members.indexOf(m), 1); const i = S.actors.indexOf(m); if (i >= 0) S.actors.splice(i, 1); if (m.cover) m.cover.taken = null; if (m.mount) leaveMount(m); giveRigBack(m); if (m.mine) disposeRig(m.rig); S.order = S.order.filter(q => q !== id); hudCrew(); return true; };
  G.setRig = (id, rig) => { if (!S || !rig) return false; const m = memberOf(id); if (!m) return false; hdFix(rig); unequip(m); const old = m.rig; if (m.mine && old !== rig) disposeRig(old); else if (old !== rig) old.group.visible = false; m.rig = rig; m.mine = false; if (rig.group.parent !== S.root) S.root.add(rig.group); rig.group.visible = true; equip(m, m.wi, true); if (m.wm) m.wm.visible = m.drawn; return true; };
  G.setAway = (id, away) => { if (!S) return false; const m = memberOf(id); if (!m) return false; m.away = !!away; if (m.away && m === S.cur) { const n = nextUp(id); if (n) setActive(n, false); } S.hud.dirty = true; return true; };
  G.hold = (id, at, o) => { if (!S) return false; const m = memberOf(id); if (!m || !m.ai) return false; m.ai.hold = at ? [at[0], at[1], at[2], at[3], at.fight] : null; if (at) { if (at.fight || (o && o.fight)) m.ai.hold.fight = true; if (at.walk || (o && o.walk)) m.ai.hold.walk = true; } clearGoal(m); return true; };
  G.members = () => (S ? S.members.map(m => ({ id: m.id, x: m.x, y: m.y, z: m.z, h: m.h, hp: m.hp, down: m.down || m.out, out: m.out, away: !!m.away, ai: m !== S.cur, actor: m })) : []);
  G.actors = tag => (S ? S.enemies.filter(e => e.alive && (tag === undefined || tag === null || e.tag === tag)) : []);
  G.alert = tag => { if (!S) return 0; let n = 0; for (const e of S.enemies) { if (!e.alive || (tag !== null && tag !== undefined && e.tag !== tag)) continue; e.hostile = true; e.awake = true; if (e.ai) { e.ai.calm = false; alertActor(e, S.cur); } n++; } return n; };
  G.aimed = () => aimed();
  const _sw = { dmg: 60, head: 2, r0: 900, r1: 1000, min: 1, cls: 'sniper', pen: null, chew: 1 }, _sa = { team: 0, faction: 'crew', id: 'script', x: 0, y: 0, z: 0, ai: null, score: 0, lastSaid: 0 };
  G.shot = (from, to, o) => { if (typeof from === 'string' || from === null || from === undefined) return G.shotCam(from); if (!S) return false; o = o || {}; const f = Array.isArray(from) ? from : [from.x, from.y, from.z], t = Array.isArray(to) ? to : [to.x, to.y + (to.rig ? 1.25 : 0), to.z]; let by = typeof o.by === 'string' ? memberOf(o.by) : o.by; if (!by) { by = _sa; by.x = f[0]; by.y = f[1]; by.z = f[2]; by.team = o.team === undefined ? 0 : o.team; }
    let dx = t[0] - f[0], dy = t[1] - f[1], dz = t[2] - f[2]; const l = hyp(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; _sw.dmg = o.dmg === undefined ? 60 : o.dmg; _sw.r1 = l * 2 + 50; _sw.r0 = _sw.r1 - 1;
    const hit = bullet(by, _sw, f[0], f[1], f[2], dx, dy, dz, f[0], f[1], f[2], 1, o.tracer !== false); if (o.snd !== false) SND.at(o.snd || 'gunSniper', f[0], f[1], f[2], 1, 0.9); return hit; };
  G.action = o => { if (!S) return null; const ac = { id: o.id || ('act' + S.actions.length), key: o.key || '', label: o.label || '', icon: o.icon || '', cooldown: o.cooldown || 0, can: o.can || null, onPress: o.onPress || null, on: true, cd: 0 }; S.actions.push(ac); hudActs();
    return { enable(on) { ac.on = on !== false; ac._st = null; }, remove() { if (!S) return; const i = S.actions.indexOf(ac); if (i >= 0) { S.actions.splice(i, 1); hudActs(); } } }; };
  G.weaponModel = (name, o) => weaponModel(name, o || {});
  G.propModel = kind => propModel(kind);
  G.snapshot = () => snapshot();
  G.restore = sn => restore(sn);
  G.reviveAll = () => { if (!S) return; for (const m of S.members) { if (m.down || m.out) reviveA(m, null); m.hp = m.hp0; } S.wiped = false; S.wipeSent = false; };
  G.setQuality = q => { if (!CAP[q]) return false; if (!S) return true; S.q = q; S.cap = CAP[q]; for (const a of S.actors) shadowOn(a.rig, a.team === 0 ? q !== 'low' : q === 'high'); try { if (S.fx.setQuality) S.fx.setQuality(q); } catch (e) {} return true; };
  G.quiet = on => { if (S) S.quiet = !!on; };
  G.hud = on => { if (S) S.hideHud = on === false; };
  G.fade = (t, k) => { if (S) { S.fadeT = t === undefined ? 0.5 : t; S.fadeK = k === undefined ? 1 : k; } };
  Object.defineProperty(G, 'session', { get() { return S; } });
  Object.defineProperty(G, 'current', { get() { return S ? S.cur : null; } });
  /* ---- test hooks */
  G.goto = phase => { G.phase = String(phase); if (S) emit('phase', S.cur, { phase: G.phase }); return true; };
  G.win = () => { if (!S) return false; S.queue.length = 0; for (const e of S.enemies.slice()) if (e.alive) e.kill(S.cur); for (const t of S.targets.slice()) if (t.hostile && !t.dead) hitTarget(t, t.parts[0], 1e6, S.cur, t.x, t.y, t.z); return true; };
  G.lose = kind => { if (!S) return false; const god = G.T.god; G.T.god = false; for (const m of S.members) if (!m.down && !m.out) { m.inv = 0; m.armor = 0; damage(m, 1e6, null, { part: 'body', force: true }); } G.T.god = god; return true; };
  const SHOTS = { q: [1.5, 1.5, 2.1, 1.22, 38], ql: [-1.5, 1.5, 2.1, 1.22, 38], front: [0.5, 1.35, 2.6, 1.15, 40], side: [2.7, 1.3, 0.3, 1.15, 40], back: [-0.6, 1.5, -2.6, 1.2, 40], hands: [0.75, 1.45, 1.1, 1.3, 34], top: [0.01, 4.5, 0.4, 1, 45], wide: [2.5, 2.2, 5, 1, 50] };
  G.shotCam = name => { if (!S) return false; const p = SHOTS[name]; if (!p) { G.cam(null); return name === null || name === undefined; } const a = S.cur, s = Math.sin(a.h), c = Math.cos(a.h); G.cam({ pos: [a.x + p[2] * s - p[0] * c, a.y + p[1], a.z + p[2] * c + p[0] * s], look: [a.x, a.y + p[3], a.z], fov: p[4], ease: 0 }); return true; };
  G.debug = () => (S ? { enemies: S.enemies.filter(e => e.alive).length, queued: S.queue.reduce((n, w) => n + w.list.length, 0), rigs: S.rigCount, pooled: poolFree(), actors: S.actors.length, paths: S.paths, bigPaths: S.bigPaths, stuckFix: S.stuckFix, unstuck: S.unstuck, catchUps: S.catchUps, botStuck: S.bot.stuck, space: S.sp.info(), projs: S.projs.filter(p => p.on).length, time: S.time, cur: S.cur ? S.cur.id : null, wiped: S.wiped, peace: S.peace, frozen: S.frozen } : null);
  G.kit = { IDS, ACC, FACTION, CAP, makeSpace };
  const HGun = G;
  window.HGun = HGun;
})();
