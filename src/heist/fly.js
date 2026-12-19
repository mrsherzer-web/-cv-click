/* HFly (window.HFly): chapter 3, mission 4 "LOS ANGELES". The NESHER gunship the crew flies, its weapons, enemy
   helicopters and ground threats, the sling load, the gates / pads / hover tasks and the flight HUD (LA_SPEC.md, B4).
   three.js r128 (Heist.T), no imports, no external assets; uses HLAKit (look, fx, props, vehicles, say) and HAudio when
   present and falls back to stand-ins / silence when not. Hebrew first + English (LANG).

   ======================================================================================= THE API AS BUILT
   MODELS
   HFly.heli(kind, { H, rpm = 0, damage, doors = 1, tag, tied, standIn, big, q }) -> rig
     kind 'nesher' | 'cobra2' | 'gardener' | 'director' (= a bigger gardener) | 'news'. Without HLAKit (or standIn: true)
     a stand-in: a dark box of the same size with a rotor disc, the same anchors / seats / guns.
     nesher rig = { kind, group, body, glass, rotor, rotorSpin, blades, disc, tail, tailSpin, guns: { L, R } (each
       { yaw, pitch, barrels, muzzle, side: +1 L / -1 R }), chin, pods, doors, anchors: { pilotDoor, doorL, doorR, hook,
       nose }, seats: { pilot, copilot, gunL, gunR, pax0..pax3, list }, eye, lamps, panel (the canvas instrument panel),
       sticks, colls, dim, rpm, damage, door: { L, R }, rotorR, hubY, tris,
       setDamage(k) (smoke from 0.35, fire from 0.7, drawn by update), setDoor('L' | 'R' | null, k), setTag(on),
       setTied(on) (tie-down straps, rotor stopped), setRotor(rpm), update(dt, { rpm, coll, tiltX, tiltZ, night, fx,
       cam, cockpit, panel, stickX, stickY, land }), dispose() }.
     Rig space: +z nose, +x LEFT, origin on the ground between the skids. HFly.DIM.nesher = { rotorR 7.3, hubY 3.9,
     length 13.2, lengthAll 17.2, floorY 0.95, skidTrack 2.7, padR 11, width, height, noseZ, tailZ, mass 5200, anchors,
     seats, eye, gunPivot, chin, pods } (+ cobra2 / gardener / news sizes). HFly.FACTION = faction colours.
   HFly.testWorld(H, { preset }) -> the flat test world (a basin, a hill, a downtown block, a sky-bridge, roof pads, a
     ship deck, an airport pad, a road loop) with exactly the adapter shape of B4; open() builds it when no world is given.

   SESSION
   HFly.open(H, { world, heli: rig | 'nesher', at: { x, y, z, h }, grounded, crew, seat: 'pilot' | 'gunner', onEvent,
       update(dt), onDone(result), quality, engine: 'on', cam: 'chase' | 'cockpit', preset (test world), radarR = 800,
       exposure, grade, bloomTh, phase, hud = true, help = true, hookLen = 12, wind = 1, noLock, fightFrozen,
       autoReset: true | seconds }) -> true | false
     Takes H.interior (pointerLock, noSticks: its own touch controls), H.state = 'interior', swaps Input.BTN, adds the
     world scene to H.extraScenes. `at` without y (or within 1.5 m of a surface) = on the ground with the engine off
     (engine: 'on' = spooled); with y in the air = flying. Sets camera near / far from world.view and puts the old
     values back on close.
   HFly.close() (gives every borrowed rig back to its parent / transform, restores interior / state / BTN / camera,
     disposes what it made, the test world too) . HFly.stop() = close + drop the caches. HFly.active, HFly.phase.
   HFly.reset({ at, grounded, hp = 1, sling, engine }) . HFly.freeze(on) . HFly.seat('pilot' | 'gunner')
   HFly.cam(null | { pos, look, fov, ease } | fn(dt, camera)) . HFly.timer(sec | null, tag) (-> event timeout)
   HFly.hud(on) . HFly.state() -> { x, y, z, h, vx, vy, vz, agl, hp, rpm, eng, grounded, landed, pad, seat, dead, cam, ... }
   HFly.teleport(at, { grounded }) . HFly.repair(k = 1) . HFly.engine(true | false | 'instant') . HFly.autoLand(x, z)
   HFly.done(ok, extra) -> onDone({ ok, time, retries, phase, stats, ...extra }) . HFly.setQuality(q) . HFly.diff = { dmg,
     acc, hp } (scales damage to us, enemy accuracy, enemy hp) . HFly.sens / sensTouch / invertY / assist (0 = no floor
     and no look-ahead pull-up) . HFly.FM (flight numbers) . HFly.WP (weapon numbers)
   HFly.stats() -> { time, shots, hits, airKills, groundKills: { jackal, cobra, gardener }, damage, crashes, podHp, gates,
     rockets, flares, bumps } (after close: the last session's).
   HFly.on(type | '*', fn) -> { remove() } . HFly.off(type, fn)
     (listeners belong to HFly, not to a session: they outlive close() and also hear the next session; remove() them.)
   Heist.stop() does not know HFly: the integration calls HFly.stop() in the heist teardown (quit / restart), as it does
     for the other modules. close() and stop() are safe in either order and twice.

   THREATS / FRIENDS (entities are their own handles: { id, x, y, z, hp, alive, remove(), tag, kind, ... })
   HFly.air({ kind: 'cobra2' | 'gardener' | 'director' | 'news', at, ai: 'hunt' | 'strafe' | 'flee' | 'boss', hp, tag,
     faction, hostile, path, speed })   ('boss': 3 phases at 66 % / 33 % hp, event phase)
   HFly.ground({ kind: 'nest' | 'technical' | 'launcher' | 'car' | 'bike' | 'squad', at | path: [[x, y, z]...] |
     route: [ax, az, bx, bz] (world.roads.route), faction, hp, tag, hostile })   (a nest / squad without y stands on the
     roof under it; launchers lock on: rising tone -> missile; flares or breaking line of sight end it)
   HFly.friend({ kind (an HLAKit vehicle kind or 'point'), at | path, loop, speed, hp, r, cy, solid, tag })
   HFly.count(tag) . HFly.explode(x, y, z, { r, dmg, by }) . HFly.autopilot({ orbit: { x, z, r, alt, speed } } |
     { path: [[x, y, z]...], loop, speed } | { follow: entity | fn, dist, alt, speed } | null)

   TASKS
   HFly.gate({ x, y, z, h, r = 12, tag, set }) (counted in order inside a set, either direction; a route line of glowing
     dots runs through the next two) . HFly.pad({ id, x, y, z, r, need: 'land' | 'hover', hold, tag })
   HFly.hoverTask({ x, y, z, r, hold, onProgress(k), tag }) . HFly.objective({ title, lines, at: [x, y, z], r, hud } | null)
   HFly.sling: lower(len = 12) . raise() . attach(obj, { mass = 4000, len = 14, hp = 1, height, instant, pinned }) .
     unpin() . release() . zone({ x, y, z, r }) . clearZones(). Keyboard: G lowers / raises the hook, hold G 0.6 s
     releases the load.
   HFly.setCrew({ pilot: { id, rig }, gunner: { id, rig, side: 'L' | 'R' }, pax: [{ id, rig }] }) .
     HFly.board([{ id, rig }], { from: [x, y, z] }) . HFly.drop(ids, { to: [x, y, z] }) . HFly.say(who, text, opts)

   EVENTS (onEvent(ev) and HFly.on; ev.type): takeoff { pad } . land { pad, flat } . engine { on: 'start' | true } .
     gate { i, n, set, tag, last } . pad { id, need, state: 'done', tag } . hover { tag, state: 'done' } .
     kill { tag, kind, faction, by, id, air } . allDead { tag } . hit { tag, kind, id, by, hp } (our hits, 0.3 s apart
     per target) . damage { hp, by, dmg } . crash { why } . lock { on, by, tag, kind, fired, flare } . missile { by } .
     flare { n } . seat { seat } . phase { phase } (F.goto) or { tag, phase, kind, id } (a boss) . friend { tag, hp } .
     friendLost { tag } . sling { state: lowered | raised | attached { pinned } | free | hit { hp, impact, what } |
     released | down | lost { why } | delivered } . boarded { ids } . dropped { ids } . autopilot { done } .
     bounds . reset . timeout { tag }
   TESTS: HFly.T = { bot, fast, god }; HFly.goto(phase), HFly.win() (finishes the live task), HFly.lose('crash' | 'lost' |
     'timeout' | 'friendLost'), HFly.shot('chase' | 'cockpit' | 'gunner' | 'front' | 'side' | 'rear' | 'top' | 'low' |
     'door' | 'q34' | null), HFly.debug() -> the live session state.

   CONTROLS: desktop: WASD fly (the nose follows the mouse view), Space up / Shift down (Space held on the ground starts
     the engine), LMB guns, RMB rockets, F flares, C pilot <-> gunner, V chase <-> cockpit, G hook, E auto-land.
     Touch: left stick flies, a drag on the right half looks; buttons FIRE, ROCKETS, FLARE, UP, DOWN, SEAT, CAM, HOOK and
     LAND (the last two only when they do something). Let go of everything = it hovers.

   ======================================================================================= DIFFERENCES FROM THE SPEC
   - open() returns true / false, not a session object: the session lives in HFly (one at a time; a second open closes
     the first). Everything the spec puts on the session is an HFly function.
   - Added: HFly.testWorld, HFly.engine, HFly.autoLand, HFly.timer, HFly.hud, HFly.state, HFly.teleport, HFly.repair,
     HFly.done, HFly.stop, HFly.setQuality, HFly.diff, HFly.on / off, HFly.explode, HFly.count, sling.raise / unpin /
     clearZones, sling.attach({ pinned, height }), sling states free / raised / released / down, the events listed above
     beyond the spec's (engine, bounds, phase, missile, flare, boarded, dropped, reset, autopilot, hover, pad, timeout,
     hit with our hits), the open() options beyond the spec's (see SESSION).
   - The models have no LOD meshes: the hero NESHER is one PBR mesh set (canvas-textured) and the enemy helicopters are
     lighter builds. They stay inside the draw-call / triangle budgets measured in the bot runs.
   - The pilot's gun: the chin gun is slaved to the reticle (door guns belong to the gunner seat); the AI gunner uses the
     door on its side. With the player on the gun and no autopilot set the autopilot orbits as the spec says.
   - Damage costs at most 15 % of the rotor's thrust, so a damaged NESHER can still lift a load (no soft-lock); a hard
     hit or a rotor strike is fatal (crash event; autoReset or the story decides what follows).
   - The load's swing is damped a little relative to the helicopter (it dies in a few seconds) and a set-down on a flat
     top hurts the load only above 3.5 m/s (side hits above 2.6 m/s): a first-timer can deliver it.
   - HFly.T.fast speeds up the waits (engine start, reloads, hover / pad holds, the winch, the auto-reset); with T.bot the
     whole course (gates, dogfight, ground units, hover, sling through gates, landing) takes about 11-13k updates at
     30 Hz (budget 40 000).
   - Look-ahead (flyqa): the autopilot, the gunner-seat autopilot and the test bot check the line ahead along both the
     commanded direction and the current momentum (about 2.5 s of travel) and climb over what is in the way.
   - Player safety net (assist > 0, the player's own flying only; the autopilot, the bot and story cams are not
     touched): a forward ray every 0.1 s over about 3.5 s of travel. When the wall ahead is too tall to climb over in
     time, PULL UP shows about 3 s before impact with the alarm (once per warning), and the commanded speed toward it is
     capped so the helicopter can stop about 14 m short (it brakes at about 5.5 m/s2). assist 0 turns both off.
   - reset({ sling }) places the helicopter before it hangs the load; teleport() carries a hanging load along.
   - Lifetimes (flyqa): an air wreck leaves the world once it has burnt out. Settled ground wrecks are pruned to 8 / 5 / 3
     (high / med / low): the oldest one out of view goes first, and at twice the cap the oldest one anywhere. A squad
     leaves after its fall. Enemy crew and squad rigs are pooled per look and reused. rig.dispose() frees the rig's
     geometry. close() frees the pool and everything the session made, its own NESHER included.
   - A lost load (broken, cut or crash) that falls into a delivery zone lands as 'down' and never sends 'delivered'.
   - Fixes (sky4 lift / escape): HFly.win() finishes a hover task even while the helicopter is outside its ring (the hold
     drained below 1 before it was checked); the load's damage is scaled by HFly.diff.dmg like ours (it was not).
     A ground or air entity with prio = true (set on the handle) is the bot's and the auto gunner's first pick (x0.3 range).
     The bot steps away from a wall it is closing on (it only slowed before): rotor strikes in sky4's towers corridor.
     The route dots to the next gates are 6 on low and 10 on med (26 on high; 9 / 14 until the g4 fix round): each is a
     draw call (escape budget).
   - Fix (sky4): HFly.objective hands HHud.setObjective { t, done, cur } lines (it passed plain strings, which HHud showed
     empty). This edit is in fly.js itself: S/g4/fly/parts is stale on this line.
   - Fix (sky QA): the gunner seat's help line on a touch screen names the touch controls (fl_helpGT: drag on the right,
     the red button, SEAT); it showed the mouse / LMB / C line.
   - Fix (sky QA): on a touch screen the heading tape, the heading and the hull / seat row slide sideways into the free gap
     between HHud's objective panel and the radar when the panel would lie under them (checked every 0.3 s; --fl-dx).
   - Fix (sky QA): reset() clears the HUD warning: the crash's HELICOPTER DOWN (4 s, its timer stands still while the HUD is
     hidden for the fail card) showed again for 4 s after every retry.
   - Fix round (g4 sky): tx / pick fill every {name} of a key, in every '|' alternative (a raw {n} showed in the gunner's
     callouts). The chase camera frames a hanging load (attached or pinned; C.ld eases it in over ~1.5 s): the look point
     drops 0.5..1 of the way to the load (more when looking up), 35 % toward it across, the camera pulls back by 0.75 x
     the cable + 3 m and pitches 0.12 rad lower when level; the reticle stays the screen centre (sky4 escape on high: the
     POD's NDC y -0.29..-0.59, was -0.9..-1.74 = under the screen). HFly.ground squads take o.armed (a rifle in their
     hands: one shared geometry, a mesh per pooled rig), o.from [[x, z]...] (they run out of a door, o.delay + i x
     o.stagger s apart) and o.film (while HFly is frozen for a film they aim at NESHER and fire harmless bursts that miss
     by 3-8 m). Target markers: sorted by distance; an on-screen target within 40 px of a nearer one of the same colour
     joins its bracket (a count, x3); the distance (past 120 m) shows only on the nearest hostile and on locked targets;
     no label (a target's or the objective's) inside the top band y < 96 of the 1280 x 720 HUD space (the tape, the seat
     chip, the hull bar). Airwar on high at 50 s: 4 labels (was 8 stacked + 5 on the tape).
     The view's extra pitch under a load is kept in C.pOff (0 in the other modes) and the test bot aims with it: without
     it the bot's chin gun shot 0.12 rad low with a load on (sky4's lift: the magnet truck was never hit on phone med).
     HFly.heli takes o.q: below 'high' the guns (door guns, chin gun) cast no shadow; HFly passes its quality for the
     helicopters it builds itself (NESHER at open, every air entity): 2 shadow draws per gun (sky4 escape on phone).
     On low NESHER's cockpit detail (panel, sticks, collectives) draws within 24 m (rig.detailR; 90 m above). Below high
     the foot soldiers (personRig) have no blob shadow and the seated door gunner's is hidden (a draw each; med has the
     shadow map). sky4 escape towers on low: 164 -> about 157 at the bot's worst frame.
   - HUD (flyqa): the small-text panels scale with the stage's --u, as hhud's do. On a phone the weapons and sling panels
     sit on the left in both languages, because the action buttons own the right side.
   - Measured (flyqa, stepped headless runs). A 10 game-minute soak with waves on high: draw calls <= 200, triangles
     <= 211k, particle quads <= 819, point lights <= 4, rigs <= 21, decals at the cap 256. Phone (med), 6 min: <= 157 /
     179k / 877 / 2 / 13. Low, 6 min: <= 108 / 93k / 585 / 0 / 8. The bot course on high: calls 81-95, triangles about
     90k.
   - g5 "flyable by anyone": three flight levels. HFly.level ('relaxed' default | 'normal' | 'ace'; setter = setLevel),
     HFly.setLevel(l) (rescales live rings and a live task timer, emits 'level' { level, was }), HFly.lv (the level's
     numbers, F.LEVELS). The story keeps it in localStorage kotc_fly_level (crewstory4). HFly.diff stays the story's
     per-beat multiplier; the level multiplies on top of it (damage, accuracy). HFly.assist keeps its meaning (> 1 = the
     touch magnet on every input).
     Controls: scheme 'turn' (relaxed, normal): A / D or the stick's x turn the nose (keys ramp from ~27 to ~64 deg/s over
     0.9 s held; letting go brakes the turn 2.5x harder), W / S speed, no sidestep; the height holds and follows the next ring / hover ring / pad approach / drop zone
     (and 24 m above a gun on a roof ahead; in a dogfight with nothing else to fly to, the nearest hostile aircraft, at most
     45 m over where the fight began) 3.5 s after the last Space / Shift; the chase camera eases in behind the nose and
     tilts to the hostile nearest the nose (a hostile aircraft within ~57 deg: frontAir) or the objective ahead; a mouse move / right-hand drag is a free look for ~2 s.
     Scheme 'strafe' (ace) is the build before g5. Pointer lock is never required: LMB or J fires, RMB (under lock) or K / R
     fires rockets; blur / a hidden tab clear every held button and key.
     Guidance: one objective marker (curTask: ring > hover ring > drop zone > pad > objective point) with the distance and
     ▲ / ▼, an arrow on the screen edge when off screen, a dim pip on the ring after it; E / LAND flies to the objective pad
     and lands (the prompt fl_q_land* says so; the stick nudges it on the turn scheme); the help line (fl_helpK / M / TS,
     fl_helpGK / GTS) names the controls of the input in use (HFly.inMode() 'keys' | 'mouse' | 'touch').
     Forgiveness per level (relaxed / normal / ace): damage to us x0.45 / 0.7 / 1, their accuracy x0.6 / 0.8 / 1, lock
     speed x0.6 / 0.8 / 1, flares by themselves 1.2 / 2.6 s / never after a missile is fired at us (relaxed: a free one when
     empty), gun magnet 0.12 / 0.06 / 0 rad, auto-fire on a hostile in the sight all / touch / never, fatal wall 42 / 33 /
     26 m/s, fatal rotor 36 / 28 / 22 m/s, fatal landing sink/slide 21,44 / 17,36 / 14,30, rotor scrape x0.3 / 0.65 / 1 (all of a touch's damage), our own guns and rockets x1.5 / 1.2 / 1,
     rings x1.6 / 1.25 / 1 wide (a skipped ring counts when the next is taken: relaxed, normal), hover holds pause while
     near (relaxed, normal; relaxed also drifts back into the ring when let go), task timers off / x2 / x1, the load's hp
     floor 25 / 10 / 0 %, its swing x0.55 / 0.8 / 1, hull top-up at a checkpoint 100 / 60 / 0 %, crash -> fail 1.2 / 2 /
     2.5 s (sky4), wall avoid 1 / 0.5 / 0 (a tower ahead slows us, the speed into a wall goes along it toward the objective,
     a close ring far below with a roof holding the height drifts us toward its column), nose assist 0.32 / 0.14 / 0 rad
     (x3.5 for a hostile aircraft when no ring / pad is up; it waits 0.8 s after a turn input), a scrape / bump under 12 m/s
     cannot take the hull below 25 / 10 / 0 %, top speed x0.6 / 0.85 / 1.
     The gunner seat (C / SEAT, HFly.gunnerAuto(on)) is flown by the autopilot through the objective (rings, hover, pads,
     the hook, the load's zone: the bot's own task code, navTaskOf / navCase / navPost) and orbits when there is none; a
     story autopilot (HFly.autopilot) still wins. HFly.topUp(), HFly.pauseHTML() (the level buttons, the gunner toggle,
     the controls; data-flv / data-fgun, one document click handler), HFly.target(), HFly.timer(sec, tag) (x the level).
   - g5 stage 2: E / LAND with a hanging load and its drop zone as the objective sets it down by itself (S.autoZone: the
     bot's 'deliver' task; prompt fl_q_zone / fl_q_zoneT, then fl_q_zoning / fl_q_zoningT; Space cancels; the stick only
     nudges it on the turn scheme). The climb comes first: at full thrust with the wanted climb unmet (a heavy load at full
     speed) the tilt gives way (before, NESHER sank under a ring with the POD on). A turn toward a hostile close to the nose
     stops on it (cone 2 x LV.nose; held over 1 s it goes past). The height follows a near objective point (a convoy, a nest)
     and, with a load on too, the nearest hostile aircraft. LV.airRad 0.55 / 0.8 / 1: the hunters' orbit radius. An entity
     with prio (the magnet truck) is the door gun's and the nose's first pick. Relaxed: the hook lets go of a load only over
     its drop zone (a held G elsewhere does nothing).
*/
(function () {
  'use strict';
  if (typeof I18N === 'undefined') return;
  Object.assign(I18N.he, {
    fl_alt: 'גובה', fl_spd: 'קמ״ש', fl_hull: 'מסוק', fl_gun: 'מיניגאן', fl_rkt: 'רקטות', fl_flr: 'נורים', fl_hot: 'רותח!', fl_block: 'חסום! לעלות או להתקרב', fl_reload: 'טוען…',
    fl_lock: 'ננעלים עליכם', fl_missile: 'טיל! נורים!', fl_pull: 'למשוך למעלה!', fl_bounds: 'חוזרים לעיר', fl_low: 'נזק כבד',
    fl_seat_pilot: 'טייס', fl_seat_gunner: 'מקלען', fl_auto: 'טייס אוטומטי', fl_autoland: 'נחיתה אוטומטית', fl_landed: 'על הקרקע',
    fl_p_start: 'החזיקו רווח — מתניעים', fl_p_startT: 'החזיקו ▲ — מתניעים', fl_p_lift: 'החזיקו רווח — ממריאים', fl_p_liftT: 'החזיקו ▲ — ממריאים',
    fl_starting: 'מתניעים… {n}%', fl_notflat: 'אי אפשר לנחות פה', fl_toofast: 'מהר מדי לנחיתה', fl_blade: 'הרוטור!',
    fl_load: 'מטען', fl_cable: 'כבל', fl_hooked: 'מחובר!', fl_lost: 'המטען אבד', fl_delivered: 'המטען הונח', fl_strain: 'הכבל מתוח!', fl_released: 'שוחרר',
    fl_hookdown: 'הוו למטה', fl_hookup: 'הוו למעלה', fl_gate: 'שער {a}/{b}', fl_hover: 'להחזיק ריחוף', fl_pad: 'מנחת', fl_m: 'מ׳',
    fl_cam_chase: 'מצלמה: מאחור', fl_cam_cockpit: 'מצלמה: תא הטייס', fl_down: 'המסוק נפל', fl_repair: 'מתקנים…',
    fl_help: 'עכבר — לאן טסים · W/S קדימה/אחורה · A/D הצידה · רווח למעלה · Shift למטה · לחצן שמאלי מיניגאן · ימני רקטות · F נורים · E נחיתה · V מצלמה · C מושב · G וו',
    fl_helpT: 'שמאל: טסים · גוררים בצד ימין: מכוונים · ▲▼ גובה · הכפתור האדום יורה',
    fl_helpG: 'עכבר — מכוונים · לחצן שמאלי מיניגאן · C חזרה לטייס',
    fl_helpGT: 'גוררים בצד ימין: מכוונים · הכפתור האדום: מיניגאן · מושב: חזרה לטייס',
    fl_t_gun: 'אש', fl_t_rkt: 'רקטות', fl_t_flr: 'נורים', fl_t_seat: 'מושב', fl_t_hook: 'מנוף', fl_t_land: 'נחיתה', fl_t_cam: 'מצלמה', fl_t_use: 'פעולה',
    fl_f_jackal: 'התנים', fl_f_cobra: 'הקוברות', fl_f_gardener: 'הגננים', fl_f_enemy: 'אויב',
    // the door gunner's calls (variants split by |)
    fl_g_air: 'מסוק בשעה {n}!|יש לנו חברה, שעה {n}!|מסוק שלהם, שעה {n}. שלי.', fl_g_ground: 'יורים עלינו מלמטה, שעה {n}!|מקלע על הגג, שעה {n}!|למטה, שעה {n}. מטפל.',
    fl_g_launcher: 'משאית טילים, שעה {n}! אל תרחף לי!|משגר בשעה {n}!', fl_g_kill: 'ירד!|הלך!|אחד פחות.|זה היה יקר להם.', fl_g_killAir: 'מסוק למטה!|הוא בדרך לחניון. מלמעלה.|שלום ולא להתראות!',
    fl_g_hot: 'המקלע רותח, שנייה!|קנה אדום! נותן לו לנשום.', fl_g_arc: 'תסובב אותי, אני לא רואה אותו!|תן לי צד, עידו!', fl_g_miss: 'תחזיק ישר שנייה!|אתה טס כמו שאתה חונה!',
    fl_p_hit: 'אכלנו!|פוגעים בנו!|היי! זה מסוק חדש!', fl_p_hard: 'עוד אחת כזאת ואנחנו הולכים ברגל.|המסוק לא אוהב את זה!', fl_p_lock: 'ננעלים עלינו!|מישהו שם אוהב אותנו יותר מדי.',
    fl_p_flare: 'נורים בחוץ!|זיקוקים!', fl_p_missile: 'טיל! טיל!|טיל בדרך, להחזיק חזק!', fl_p_dodge: 'עבר לידנו!|הלך לחפש מישהו אחר.', fl_p_crash: 'זה לא היה ברוטור, נכון?|סליחה! בניין קפץ לי.',
    // g5: the flight levels, the 'turn' scheme's help lines per input, the land prompt, the gunner seat's offer
    fl_helpK: 'W/S מהירות · A/D פונים · הגובה נשמר לבד (רווח/Shift לשנות) · J מיניגאן · K רקטות · F נורים · E נחיתה · C מושב · G וו',
    fl_helpM: 'W/S מהירות · A/D פונים · הגובה נשמר לבד (רווח/Shift) · לחצן שמאלי או J מיניגאן · ימני או K רקטות · גוררים עם העכבר: מסתכלים · E נחיתה',
    fl_helpTS: 'הסטיק: שמאלה/ימינה פונים, קדימה/אחורה מהירות · הגובה נשמר לבד · ▲▼ לשנות · האש יורה לבד כשיש מטרה בכוונת',
    fl_helpGK: 'עידו טס · W/A/S/D או החצים מכוונים · J מיניגאן · K רקטות · C חזרה להגה',
    fl_helpGTS: 'עידו טס · הסטיק מכוון · יורים לבד על מטרה בכוונת · מושב: חזרה להגה',
    fl_q_zone: 'E — נשר מניח את הפוד לבד בטבעת', fl_q_zoneT: 'נחיתה — נשר מניח את הפוד לבד בטבעת', fl_q_zoning: 'מניחים את הפוד… (E מבטל)', fl_q_zoningT: 'מניחים את הפוד… (נחיתה מבטלת)',
    fl_q_land: 'E — נחיתה אוטומטית על המנחת', fl_q_landT: 'נחיתה — המסוק נוחת לבד על המנחת', fl_q_landing: 'נוחתים לבד… (E מבטל)', fl_q_landingT: 'נוחתים לבד… (נחיתה מבטלת)',
    fl_lv: 'רמת טיסה', fl_lv_relaxed: 'רגוע', fl_lv_normal: 'רגיל', fl_lv_ace: 'אס',
    fl_lvd_relaxed: 'הגובה נשמר לבד, עזרה בכיוון, המסוק סולח על נגיעות', fl_lvd_normal: 'אותה שליטה, פחות עזרה ופחות סליחה', fl_lvd_ace: 'השליטה הישנה: העכבר מכוון את האף, A/D הצידה, בלי עזרה',
    fl_gunner_on: 'עידו טס — אני על התותח', fl_gunner_off: 'אני חוזר להגה', fl_gunner_d: 'הטייס האוטומטי טס את המשימה עד הסוף. אתם רק יורים.',
    fl_ctl: 'שליטה', fl_ctl_keys: 'מקלדת', fl_ctl_mouse: 'מקלדת ועכבר', fl_ctl_touch: 'מסך מגע',
    fl_p_blade: 'זה הרוטור! תתרחק מהקיר!', fl_p_land: 'נגענו. בעדינות, כמו חנייה ברוורס.|על הקרקע.', fl_b_lift: 'עולים!|ממריאים. תחזיקו בכובעים.',
  });
  Object.assign(I18N.en, {
    fl_alt: 'ALT', fl_spd: 'KM/H', fl_hull: 'HULL', fl_gun: 'MINIGUN', fl_rkt: 'ROCKETS', fl_flr: 'FLARES', fl_hot: 'HOT!', fl_block: 'BLOCKED: CLIMB OR GET CLOSER', fl_reload: 'RELOADING…',
    fl_lock: 'LOCKING ON YOU', fl_missile: 'MISSILE! FLARES!', fl_pull: 'PULL UP!', fl_bounds: 'TURN BACK', fl_low: 'HEAVY DAMAGE',
    fl_seat_pilot: 'PILOT', fl_seat_gunner: 'GUNNER', fl_auto: 'AUTOPILOT', fl_autoland: 'AUTO-LAND', fl_landed: 'ON THE GROUND',
    fl_p_start: 'Hold Space — start the engine', fl_p_startT: 'Hold ▲ — start the engine', fl_p_lift: 'Hold Space — lift off', fl_p_liftT: 'Hold ▲ — lift off',
    fl_starting: 'Engine start… {n}%', fl_notflat: "Can't land here", fl_toofast: 'Too fast to land', fl_blade: 'ROTOR!',
    fl_load: 'LOAD', fl_cable: 'CABLE', fl_hooked: 'HOOKED!', fl_lost: 'LOAD LOST', fl_delivered: 'LOAD DOWN', fl_strain: 'CABLE STRAIN!', fl_released: 'RELEASED',
    fl_hookdown: 'Hook down', fl_hookup: 'Hook up', fl_gate: 'Gate {a}/{b}', fl_hover: 'HOLD THE HOVER', fl_pad: 'PAD', fl_m: 'm',
    fl_cam_chase: 'Camera: chase', fl_cam_cockpit: 'Camera: cockpit', fl_down: 'HELICOPTER DOWN', fl_repair: 'Repairing…',
    fl_help: 'Mouse — where you fly · W/S forward/back · A/D strafe · Space up · Shift down · LMB minigun · RMB rockets · F flares · E land · V camera · C seat · G hook',
    fl_helpT: 'Left: fly · drag on the right: aim · ▲▼ height · the red button fires',
    fl_helpG: 'Mouse — aim · LMB minigun · C back to the pilot seat',
    fl_helpGT: 'Drag on the right: aim · the red button: minigun · SEAT: back to the pilot seat',
    fl_t_gun: 'FIRE', fl_t_rkt: 'RKT', fl_t_flr: 'FLARE', fl_t_seat: 'SEAT', fl_t_hook: 'HOOK', fl_t_land: 'LAND', fl_t_cam: 'CAM', fl_t_use: 'USE',
    fl_f_jackal: 'JACKALS', fl_f_cobra: 'COBRAS', fl_f_gardener: 'GARDENERS', fl_f_enemy: 'HOSTILE',
    fl_g_air: "Chopper, {n} o'clock!|We've got company, {n} o'clock!|Their bird, {n} o'clock. Mine.", fl_g_ground: "Taking fire from below, {n} o'clock!|MG on the roof, {n} o'clock!|Down there, {n} o'clock. On it.",
    fl_g_launcher: "Missile truck, {n} o'clock! Do not hover!|Launcher, {n} o'clock!", fl_g_kill: "He's down!|Gone!|One less.|That was expensive for them.", fl_g_killAir: "Chopper down!|He's headed for the car park. From above.|Bye. Don't write.",
    fl_g_hot: 'Gun is cooking, one sec!|Red barrels! Letting it breathe.', fl_g_arc: "Turn me, I can't see him!|Give me a side, Ido!", fl_g_miss: 'Hold it steady for a second!|You fly like you park!',
    fl_p_hit: "We're hit!|They're hitting us!|Hey! This helicopter is new!", fl_p_hard: "One more like that and we're walking.|The helicopter does not like that!", fl_p_lock: "They're locking on!|Somebody down there likes us too much.",
    fl_p_flare: 'Flares out!|Fireworks!', fl_p_missile: 'Missile! Missile!|Missile inbound, hold on!', fl_p_dodge: 'That one went past!|It went looking for somebody else.', fl_p_crash: 'That was not the rotor, right?|Sorry! A building jumped out.',
    fl_helpK: 'W/S speed · A/D turn · height holds by itself (Space/Shift to change) · J minigun · K rockets · F flares · E land · C seat · G hook',
    fl_helpM: 'W/S speed · A/D turn · height holds by itself (Space/Shift) · LMB or J minigun · RMB or K rockets · drag the mouse to look · E land',
    fl_helpTS: 'Stick: left/right turns, forward/back is speed · height holds by itself · ▲▼ to change · the gun fires by itself when a target is in the sight',
    fl_helpGK: 'Ido flies · W/A/S/D or the arrows aim · J minigun · K rockets · C back to the controls',
    fl_helpGTS: 'Ido flies · the stick aims · it fires by itself on a target in the sight · SEAT: back to the controls',
    fl_q_zone: 'E — NESHER sets the POD down in the ring himself', fl_q_zoneT: 'LAND — NESHER sets the POD down in the ring himself', fl_q_zoning: 'Setting the POD down… (E cancels)', fl_q_zoningT: 'Setting the POD down… (LAND cancels)',
    fl_q_land: 'E — auto-land on the pad', fl_q_landT: 'LAND — the helicopter lands itself on the pad', fl_q_landing: 'Landing itself… (E cancels)', fl_q_landingT: 'Landing itself… (LAND cancels)',
    fl_lv: 'Flight level', fl_lv_relaxed: 'Relaxed', fl_lv_normal: 'Normal', fl_lv_ace: 'Ace',
    fl_lvd_relaxed: 'Height holds by itself, aim help, the helicopter forgives bumps', fl_lvd_normal: 'Same controls, less help, less forgiving', fl_lvd_ace: 'The old controls: the mouse points the nose, A/D strafe, no help',
    fl_gunner_on: "Ido flies — I'm on the gun", fl_gunner_off: 'I take the controls back', fl_gunner_d: 'The autopilot flies the whole job. You just shoot.',
    fl_ctl: 'Controls', fl_ctl_keys: 'Keyboard', fl_ctl_mouse: 'Keyboard and mouse', fl_ctl_touch: 'Touch screen',
    fl_p_blade: "That's the rotor! Get off the wall!", fl_p_land: 'Touchdown. Gentle, like reverse parking.|On the ground.', fl_b_lift: 'Going up!|Lifting off. Hold on to your hats.',
  });

  const PI = Math.PI, TAU = PI * 2, G9 = 9.81, EMPTY = Object.freeze({});
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k, sat = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const wrap = a => { a = (a + PI) % TAU; if (a < 0) a += TAU; return a - PI; };
  const damp = (k, dt) => 1 - Math.exp(-k * dt), sstep = (a, b, x) => { x = sat((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const hyp = Math.hypot, rnd = Math.random, rs = () => rnd() * 2 - 1;
  // every {name} is filled (globally: a key with '|' alternatives carries the placeholder once per alternative)
  const fill = (s, p) => { if (p) for (const n in p) s = s.split('{' + n + '}').join(p[n]); return s; };
  const tx = (k, p) => { let s = (typeof t === 'function') ? t(k) : undefined; if (s === undefined || s === null) s = k; return fill(s, p); };
  const pick = (k, p) => { const a = tx(k).split('|'); return fill(a[(rnd() * a.length) | 0], p); };
  const kit = () => (window.HLAKit && HLAKit._r && HLAKit.geo ? HLAKit : null);
  const sfxOK = n => !!(window.HAudio && HAudio.sfx && (!HAudio.sfxNames || HAudio.sfxNames.indexOf(n) >= 0));
  let TH = null; // THREE of the running renderer
  const F = { active: false, phase: 'off', T: { fast: false, bot: false, god: false }, sens: 0.0023, sensTouch: 0.0052, invertY: false, assist: 1, _listeners: [], _own: [], _last: null };
  let S = null; // the session

  /* fixed numbers of the NESHER (rig space: +z nose, +x left, origin on the ground between the skids). The stand-in other modules
     use before this file exists is a black box of these sizes with the same anchors. seats = [x, floor y, z, heading in rig space]. */
  const DIM = {
    nesher: { rotorR: 7.3, hubY: 3.9, length: 13.2, lengthAll: 17.2, floorY: 0.95, skidTrack: 2.7, padR: 11, width: 2.44, height: 4.35, noseZ: 4.6, tailZ: -8.6, mass: 5200,
      anchors: { pilotDoor: [-2.15, 0, 2.2], doorL: [2.25, 0, 0.25], doorR: [-2.25, 0, 0.25], hook: [0, 0.5, 0], nose: [0, 1.3, 4.6] },
      seats: { pilot: [-0.56, 0.95, 2.02, 0], copilot: [0.56, 0.95, 2.02, 0], gunL: [0.4, 0.95, 0.35, PI / 2], gunR: [-0.4, 0.95, 0.35, -PI / 2],
        pax0: [0.86, 0.95, -1.78, 0], pax1: [0.29, 0.95, -1.78, 0], pax2: [-0.29, 0.95, -1.78, 0], pax3: [-0.86, 0.95, -1.78, 0] },
      eye: [-0.56, 2.16, 2.1], gunPivot: [1.26, 2.1, 0.35], chin: [0, 0.6, 3.72], pods: [2.02, 0.52, -0.42] },
    cobra2: { rotorR: 5.6, hubY: 3.1, length: 10.6, width: 1.1, height: 3.4, r: 3.6 },
    gardener: { rotorR: 5.9, hubY: 3.2, length: 11.4, width: 1.7, height: 3.5, r: 4.0 },
    news: { rotorR: 5.0, hubY: 3.0, length: 9.4, width: 1.6, height: 3.3, r: 3.4 },
  };
  F.DIM = DIM;
  const FACTION = { jackal: { col: '#d2611c', dark: '#3a2a20' }, cobra: { col: '#39ff14', dark: '#10140f' }, gardener: { col: '#9a5cf0', dark: '#0c0c10' }, ally: { col: '#4da3ff', dark: '#203040' }, enemy: { col: '#ff5a4a', dark: '#201010' } };
  F.FACTION = FACTION;
  const own = o => { F._own.push(o); return o; };
  const V3 = () => new TH.Vector3();
  let _v = null; // scratch vectors, made at the first open / heli()
  function scratch() { if (_v && _v.T === TH) return _v; _v = { T: TH, a: V3(), b: V3(), c: V3(), d: V3(), e: V3(), f: V3(), q: new TH.Quaternion(), q2: new TH.Quaternion(), m: new TH.Matrix4(), eu: new TH.Euler(0, 0, 0, 'YXZ'), col: new TH.Color() }; return _v; }
  function setTH(H) { H = H || window.Heist; if (H && H.T) TH = H.T; else if (window.THREE) TH = window.THREE; return TH; }

  /* ======================================================================= models
     Every helicopter is a few meshes on the kit's vertex-colour PBR paint: a lofted hull (stations along z, a super-ellipse ring at
     each), a blur disc + real blades for each rotor, pivots for the guns. rig space: +z nose, +x left, origin on the ground. */
  function ringPt(st, a, out) { const c = Math.cos(a), s = Math.sin(a), e = st[4], cy = (st[2] + st[3]) / 2, hh = (st[3] - st[2]) / 2; out[0] = Math.sign(c) * Math.pow(Math.abs(c), e) * st[1]; out[1] = cy + Math.sign(s) * Math.pow(Math.abs(s), e) * hh; out[2] = st[0]; return out; }
  function stAt(tab, z) { for (let i = 0; i < tab.length - 1; i++) { const a = tab[i], b = tab[i + 1]; if (z <= a[0] && z >= b[0]) { const k = (a[0] - z) / ((a[0] - b[0]) || 1); return [z, lerp(a[1], b[1], k), lerp(a[2], b[2], k), lerp(a[3], b[3], k), lerp(a[4], b[4], k)]; } } return z > tab[0][0] ? tab[0] : tab[tab.length - 1]; }
  // hull(g, gg, tab, K, cls, cols, o): cls(i, k) -> 0 open | 2 glass (into gg, or a dark glossy paint when gg is null) | any other key of cols = [colour, rough, metal, emissive]
  function hull(g, gg, tab, K, cls, cols, o) {
    o = o || EMPTY; const sub = o.sub || 1, cls0 = cls;
    if (sub > 1) { const t2 = []; for (let i = 0; i < tab.length - 1; i++) { const p0 = tab[Math.max(0, i - 1)], p1 = tab[i], p2 = tab[i + 1], p3 = tab[Math.min(tab.length - 1, i + 2)]; t2.push(p1);
        const m = [(p1[0] + p2[0]) / 2]; for (let j = 1; j < 5; j++) { const li = (p1[j] + p2[j]) / 2, cr = (-p0[j] + 9 * p1[j] + 9 * p2[j] - p3[j]) / 16; m.push(clamp(li + (cr - li) * 0.6, Math.min(p1[j], p2[j]) - 0.03, Math.max(p1[j], p2[j]) + 0.03)); } t2.push(m); }
      t2.push(tab[tab.length - 1]); tab = t2; K *= sub; cls = (i, k) => cls0((i / sub) | 0, (k / sub) | 0); }
    const R = tab.length, P = [], N = [], p = [0, 0, 0];
    for (let i = 0; i < R; i++) { const row = []; for (let k = 0; k < K; k++) { ringPt(tab[i], k / K * TAU, p); row.push([p[0], p[1], p[2]]); } P.push(row); }
    for (let i = 0; i < R; i++) { const row = [], cy = (tab[i][2] + tab[i][3]) / 2; for (let k = 0; k < K; k++) {
      const a = P[i][(k + K - 1) % K], b = P[i][(k + 1) % K], c = P[Math.max(0, i - 1)][k], d = P[Math.min(R - 1, i + 1)][k], q = P[i][k];
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - c[0], vy = d[1] - c[1], vz = d[2] - c[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = hyp(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      if (nx * q[0] + ny * (q[1] - cy) < 0) { nx = -nx; ny = -ny; nz = -nz; } row.push([nx, ny, nz]); } N.push(row); }
    const emit = (G, i, k, inner) => { const k2 = (k + 1) % K, A = P[i][k], B = P[i][k2], C = P[i + 1][k2], D = P[i + 1][k], nA = N[i][k], s = inner ? -1 : 1, off = inner ? 0.035 : 0;
      const v = (q, n) => G.v(q[0] - n[0] * off, q[1] - n[1] * off, q[2] - n[2] * off, n[0] * s, n[1] * s, n[2] * s, q[2], q[1] + q[0] * 0.5);
      const a = v(A, nA), b = v(B, N[i][k2]), c = v(C, N[i + 1][k2]), d = v(D, N[i + 1][k]);
      const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = D[0] - A[0], vy = D[1] - A[1], vz = D[2] - A[2];
      if (((uy * vz - uz * vy) * nA[0] + (uz * vx - ux * vz) * nA[1] + (ux * vy - uy * vx) * nA[2]) * s > 0) G.i.push(a, b, c, a, c, d); else G.i.push(a, c, b, a, d, c); };
    const edges = {}, edge = (i0, k0, i1, k1) => { edges[i0 + ',' + k0 + ',' + i1 + ',' + k1] = [i0, k0, i1, k1]; }, posts = o.posts || [];
    for (let i = 0; i < R - 1; i++) for (let k = 0; k < K; k++) { const c = cls(i, k), k2 = (k + 1) % K; if (!c) continue;
      if (c === 2) {
        if (gg) emit(gg, i, k, false); else { g.col('#06090c').rm(0.07, 0.1); emit(g, i, k, false); }
        if (o.frames !== false) { if (i % sub === 0) edge(i, k, i, k2); if (i === R - 2 || cls(i + 1, k) !== 2) edge(i + 1, k, i + 1, k2); if (cls(i, (k + K - 1) % K) !== 2 || (k % sub === 0 && posts.indexOf(k / sub) >= 0)) edge(i, k, i + 1, k); if (cls(i, k2) !== 2) edge(i, k2, i + 1, k2); }
      } else { const cc = cols[c] || cols[1]; g.col(cc[0]).rm(cc[1], cc[2], cc[3] || 0); emit(g, i, k, false); if (cols.in) { g.col(cols.in[0]).rm(cols.in[1], cols.in[2]); emit(g, i, k, true); } } }
    g.col(o.frameCol || '#0a0b0c').rm(0.45, 0.4);
    for (const key in edges) { const e = edges[key], a = P[e[0]][e[1]], b = P[e[2]][e[3]], na = N[e[0]][e[1]], nb = N[e[2]][e[3]]; g.tube([[a[0] + na[0] * 0.012, a[1] + na[1] * 0.012, a[2] + na[2] * 0.012], [b[0] + nb[0] * 0.012, b[1] + nb[1] * 0.012, b[2] + nb[2] * 0.012]], o.frameR || 0.024, 4); }
    return { P, N };
  }
  // a patch of the same surface pushed out by `off` (a door, a livery strip): quads of ring angles a0..a1 between z0 and z1
  function patch(g, tab, z0, z1, a0, a1, nz, na, off, uv, both) {
    const p = [0, 0, 0], q = [0, 0, 0], row = [];
    for (let i = 0; i <= nz; i++) { const z = lerp(z0, z1, i / nz), st = stAt(tab, z), r = [];
      for (let j = 0; j <= na; j++) { const a = lerp(a0, a1, j / na); ringPt(st, a, p); ringPt(st, a + 0.02, q); let nx = q[1] - p[1], ny = -(q[0] - p[0]); const l = hyp(nx, ny) || 1; nx /= l; ny /= l; r.push([p[0] + nx * off, p[1] + ny * off, z, nx, ny]); } row.push(r); }
    for (let i = 0; i < nz; i++) for (let j = 0; j < na; j++) { const A = row[i][j], B = row[i][j + 1], C = row[i + 1][j + 1], D = row[i + 1][j];
      const u0 = uv ? lerp(uv[0], uv[2], i / nz) : A[2], u1 = uv ? lerp(uv[0], uv[2], (i + 1) / nz) : D[2], v0 = uv ? lerp(uv[1], uv[3], j / na) : A[1], v1 = uv ? lerp(uv[1], uv[3], (j + 1) / na) : B[1];
      const a = g.v(A[0], A[1], A[2], A[3], A[4], 0, u0, v0), b = g.v(B[0], B[1], B[2], B[3], B[4], 0, u0, v1), c = g.v(C[0], C[1], C[2], C[3], C[4], 0, u1, v1), d = g.v(D[0], D[1], D[2], D[3], D[4], 0, u1, v0);
      // outward winding: (B - A) x (D - A) must follow the normal
      const ux = B[0] - A[0], uy = B[1] - A[1], vz = D[2] - A[2], f = (uy * vz) * A[3] + (-ux * vz) * A[4] > 0;
      if (f) g.i.push(a, b, c, a, c, d); else g.i.push(a, c, b, a, d, c);
      if (both) { const a2 = g.v(A[0], A[1], A[2], -A[3], -A[4], 0, u0, v0), b2 = g.v(B[0], B[1], B[2], -B[3], -B[4], 0, u0, v1), c2 = g.v(C[0], C[1], C[2], -C[3], -C[4], 0, u1, v1), d2 = g.v(D[0], D[1], D[2], -D[3], -D[4], 0, u1, v0); if (f) g.i.push(a2, c2, b2, a2, d2, c2); else g.i.push(a2, b2, c2, a2, c2, d2); } }
  }
  // a rotor blade along +x from r0 to r1 (chord along z, drooping `droop` m at the tip), with a coloured tip band
  function blade(g, r0, r1, chord, th, droop, col, tip) {
    const n = 5, rings = []; for (let i = 0; i <= n; i++) { const k = i / n, x = lerp(r0, r1, k), y = -droop * k * k, c = chord * (i === 0 ? 0.55 : 1), tw = (1 - k) * 0.14; rings.push([[x, y + c * 0.5 * tw, -c * 0.5], [x, y + th * 0.5, -c * 0.12], [x, y - c * 0.5 * tw, c * 0.5], [x, y - th * 0.5, -c * 0.12]]); }
    g.col(col).rm(0.55, 0.3); g.loft(rings.slice(0, n), { closed: true, flat: true, cap0: true }); g.col(tip || col); g.loft(rings.slice(n - 1), { closed: true, flat: true, cap1: true });
  }
  const BLK = '#121417', BLK2 = '#1a1d21', GRN = '#39ff14', MET = '#5a5d61', INT = '#1b1d20', OLV = '#2c3226';
  const NES_TAB = [[4.6, 0.16, 1.1, 1.46, 1], [4.35, 0.55, 0.86, 1.78, 0.9], [3.9, 0.9, 0.72, 2.16, 0.75], [3.3, 1.1, 0.66, 2.5, 0.6], [2.6, 1.2, 0.64, 2.7, 0.5], [1.45, 1.22, 0.64, 2.75, 0.45],
    [-0.95, 1.22, 0.64, 2.75, 0.45], [-2.4, 1.18, 0.68, 2.72, 0.5], [-3.2, 0.95, 0.95, 2.66, 0.6], [-4.0, 0.6, 1.45, 2.58, 0.8], [-4.8, 0.4, 1.78, 2.52, 1], [-8.1, 0.2, 2.22, 2.62, 1], [-8.6, 0.06, 2.38, 2.56, 1]];
  const NK = 20; // quads 0..9: the upper half from the left waist over the top to the right waist; 10..19: the lower half back round
  function nesCls(i, k) {
    const up = k <= 9, m = up ? Math.min(k, 9 - k) : Math.min(k - 10, 19 - k);
    if (i === 0) return 3;
    if (i === 1) return up && m >= 1 ? 2 : 3;
    if (i === 2 || i === 3) return up ? 2 : (m === 1 || m === 2) ? 2 : 1;
    if (i === 4) return up && m <= 2 ? 2 : 1;
    if (i === 5) return m <= 1 ? 0 : 1;
    if (i === 6) return up && m === 0 ? 2 : 4;
    return i >= 10 ? 1 : 4;
  }
  function minigun(K_, short) { // pivot at the origin, firing along +z; returns { body, barrels } builders
    const g = K_.geo(), b = K_.geo(), L = short ? 0.5 : 0.72;
    g.col('#1a1b1d').rm(0.45, 0.6); g.box(0, -0.075, -0.16, 0.13, 0.15, 0.56); g.col('#2a2c2f'); g.push().tr(0, 0, 0.12).rx(PI / 2).cyl(0, 0, 0, 0.075, 0.075, 0.1, 10, { caps: 'bt' }).pop();
    g.col('#232527'); g.push().tr(0.1, 0.0, -0.2).rx(PI / 2).cyl(0, 0, 0, 0.05, 0.05, 0.22, 8, { caps: 'bt' }).pop();                       // the drive motor
    if (!short) { g.col('#141516').rm(0.6, 0.3); g.box(0.085, -0.07, -0.5, 0.03, 0.16, 0.03); g.box(-0.085, -0.07, -0.5, 0.03, 0.16, 0.03); g.box(0, -0.01, -0.5, 0.2, 0.025, 0.03); g.box(0, -0.02, -0.44, 0.05, 0.04, 0.1);
      g.col('#3a3524').rm(0.6, 0.5); g.tube([[-0.07, -0.02, -0.1], [-0.16, -0.12, -0.12], [-0.2, -0.34, -0.16], [-0.2, -0.62, -0.2]], 0.045, 6);                 // the ammunition chute
      g.col('#1a1b1d').rm(0.5, 0.6); g.box(0, -0.2, 0, 0.04, 0.14, 0.04); g.box(0.09, -0.2, 0, 0.02, 0.2, 0.05); g.box(-0.09, -0.2, 0, 0.02, 0.2, 0.05); g.box(0, -0.215, 0, 0.2, 0.025, 0.05); }
    b.col('#232528').rm(0.35, 0.85); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; b.push().tr(Math.cos(a) * 0.042, Math.sin(a) * 0.042, 0.2).rx(PI / 2).cyl(0, 0, 0, 0.013, 0.013, L, 5, { caps: 't' }).pop(); }
    b.col('#17181a'); for (const z of [0.3, 0.2 + L * 0.62, 0.2 + L - 0.05]) b.push().tr(0, 0, z).rx(PI / 2).cyl(0, 0, 0, 0.064, 0.064, 0.03, 10, { caps: 'bt' }).pop();
    return { body: g, barrels: b, len: 0.2 + L };
  }
  function rocketPod(g, x, y, z, len, r, col) { // a seven-tube pod along z, its mouth at z + len / 2
    g.push().tr(x, y, z); g.col(col).rm(0.5, 0.4); g.push().tr(0, 0, -len / 2).rx(PI / 2).cyl(0, 0, 0, r, r, len, 12, { caps: '' }).pop();
    g.push().tr(0, 0, -len / 2).rx(-PI / 2).cyl(0, 0, 0, r, r * 0.35, 0.3, 12, { caps: 't' }).pop();
    g.col('#2a2c2f'); g.push().tr(0, 0, len / 2).rx(PI / 2).cyl(0, 0, 0, r, r, 0.001, 12, { caps: 't' }).pop();
    g.col('#030303').rm(0.9, 0); for (let i = 0; i < 7; i++) { const a = i / 6 * TAU, rr = i === 6 ? 0 : r * 0.62; g.push().tr(Math.cos(a) * rr, Math.sin(a) * rr, len / 2 + 0.004).rx(PI / 2).cyl(0, 0, 0, r * 0.24, r * 0.24, 0.001, 8, { caps: 't' }).pop(); }
    g.col(col).rm(0.5, 0.4); g.box(0, r - 0.02, 0, 0.07, 0.2, len * 0.5); g.pop();
  }
  // unlit materials shared by every rig of one renderer: the rotor blur disc, the lamps, the livery
  const MAT = { r: null };
  function mats() {
    const K_ = kit(), T = TH; if (MAT.r === (K_ && K_._r) && MAT.disc) return MAT;
    MAT.r = K_._r; MAT.list = [];
    MAT.discMake = (nb) => { const m = K_.shader({ transparent: true, depthWrite: false, side: T.DoubleSide, depthA: false,
      uniforms: { uA: { value: 0 }, uPh: { value: 0 }, uC: { value: new T.Color(0.05, 0.05, 0.055) }, uN: { value: nb }, uL: { value: 1 } },
      vertexShader: 'varying vec2 vP; void main() { vP = uv; vec4 mvPosition = modelViewMatrix * vec4( position, 1.0 ); gl_Position = projectionMatrix * mvPosition; }',
      fragmentShader: 'uniform float uA; uniform float uPh; uniform float uN; uniform float uL; uniform vec3 uC; varying vec2 vP;\nvoid main() { float r = length( vP ); if ( r > 1.0 || r < 0.045 ) discard; float a = atan( vP.y, vP.x );\nfloat lob = pow( 0.5 + 0.5 * cos( ( a - uPh ) * uN ), 2.5 ); float lob2 = pow( 0.5 + 0.5 * cos( ( a + uPh * 0.37 ) * uN ), 6.0 );\nfloat al = uA * ( 0.085 + 0.25 * lob + 0.08 * lob2 ) * smoothstep( 1.0, 0.95, r ) * smoothstep( 0.045, 0.1, r ) * ( 0.55 + 0.45 * r );\nfloat tip = smoothstep( 0.925, 0.955, r ) * smoothstep( 0.995, 0.97, r );\nvec3 col = mix( uC, uC * vec3( 9.0, 7.0, 1.2 ), tip * 0.55 * uL ); al += uA * tip * 0.09 * uL;\ngl_FragColor = vec4( col, al ); }' });
      MAT.list.push(m); return m; };
    MAT.disc = true;
    MAT.lamp = K_.shader({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, depthA: false,
      uniforms: { uT: { value: 0 }, uK: { value: 1 }, uLand: { value: 0 } },
      vertexShader: 'attribute vec4 aL; attribute vec3 aB; uniform float uT; uniform float uK; uniform float uLand; varying vec2 vU; varying vec3 vC;\nvoid main() { vec4 mvPosition = modelViewMatrix * vec4( position, 1.0 ); float on = aB.x > 0.0 ? step( fract( uT / aB.x + aB.z ), aB.y ) + step( fract( uT / aB.x + aB.z + 0.12 ), aB.y ) * step( 1.5, aB.x ) : ( aB.x < 0.0 ? uLand : 1.0 );\nfloat s = aL.w * ( 1.0 + ( - mvPosition.z ) * 0.02 ) * ( 0.4 + 0.6 * min( on, 1.0 ) ); mvPosition.xy += uv * s; vU = uv; vC = aL.rgb * min( on, 1.0 ) * uK; gl_Position = projectionMatrix * mvPosition; }',
      fragmentShader: 'varying vec2 vU; varying vec3 vC;\nvoid main() { float d = dot( vU, vU ); float a = exp( - d * 6.0 ) * 0.55 + exp( - d * 60.0 ) * 2.4; a *= smoothstep( 1.0, 0.6, d ); gl_FragColor = vec4( vC * a, 1.0 ); }' });
    MAT.pool = K_.shader({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, depthA: false, uniforms: { uK: { value: 0 } },
      vertexShader: 'varying vec2 vU; void main() { vU = uv * 2.0 - 1.0; vec4 mvPosition = modelViewMatrix * vec4( position, 1.0 ); gl_Position = projectionMatrix * mvPosition; }',
      fragmentShader: 'uniform float uK; varying vec2 vU;\nvoid main() { float d = dot( vU, vU ); gl_FragColor = vec4( vec3( 1.0, 0.94, 0.8 ) * uK * exp( - d * 3.2 ) * smoothstep( 1.0, 0.7, d ), 1.0 ); }' });
    MAT.list.push(MAT.lamp, MAT.pool);
    // the livery: one canvas (the cobra along the boom, THE VULTURE on the nose, the emblem, the call sign)
    MAT.liveryTex = K_.ctex(1024, 256, (c, w, h) => {
      c.clearRect(0, 0, w, h); c.lineCap = 'round'; c.lineJoin = 'round';
      // the cobra: tail at the left, the hooded head at the right (0..700 x 0..128)
      const yy = x => 64 + Math.sin(x * 0.021) * 17 * (0.25 + 0.75 * Math.min(1, x / 240));
      for (const [lw, col] of [[42, '#06140a'], [34, '#39ff14']]) { c.strokeStyle = col; c.beginPath(); for (let x = 14; x <= 560; x += 6) { c.lineWidth = lw * (0.3 + 0.7 * Math.min(1, x / 300)); if (x === 14) c.moveTo(x, yy(x)); else c.lineTo(x, yy(x)); } c.stroke();
        c.beginPath(); c.lineWidth = lw; for (let x = 200; x <= 560; x += 6) { if (x === 200) c.moveTo(x, yy(x)); else c.lineTo(x, yy(x)); } c.stroke(); }
      c.fillStyle = '#0c3a10'; for (let x = 40; x < 560; x += 26) { const y = yy(x), s = 7 * (0.4 + 0.6 * Math.min(1, x / 300)); c.beginPath(); c.moveTo(x - s, y); c.lineTo(x, y - s); c.lineTo(x + s, y); c.lineTo(x, y + s); c.fill(); }
      c.fillStyle = '#06140a'; c.beginPath(); c.ellipse(606, 62, 74, 56, 0, 0, TAU); c.fill(); c.fillStyle = '#39ff14'; c.beginPath(); c.ellipse(606, 62, 66, 49, 0, 0, TAU); c.fill();       // the hood
      c.fillStyle = '#0c3a10'; c.beginPath(); c.ellipse(590, 62, 38, 30, 0, 0, TAU); c.fill(); c.fillStyle = '#39ff14'; c.beginPath(); c.ellipse(596, 62, 26, 19, 0, 0, TAU); c.fill();
      c.fillStyle = '#06140a'; c.beginPath(); c.moveTo(640, 34); c.lineTo(694, 50); c.lineTo(700, 62); c.lineTo(694, 76); c.lineTo(640, 92); c.closePath(); c.fill();                            // the head
      c.fillStyle = '#39ff14'; c.beginPath(); c.moveTo(644, 40); c.lineTo(688, 53); c.lineTo(693, 62); c.lineTo(688, 72); c.lineTo(644, 86); c.closePath(); c.fill();
      c.fillStyle = '#fff36b'; c.beginPath(); c.ellipse(668, 53, 6, 4, 0.3, 0, TAU); c.fill(); c.fillStyle = '#000'; c.fillRect(667, 49, 2.5, 8);
      c.strokeStyle = '#ff3b6b'; c.lineWidth = 3; c.beginPath(); c.moveTo(694, 63); c.lineTo(716, 60); c.moveTo(706, 62); c.lineTo(720, 68); c.stroke();
      c.fillStyle = '#fff'; c.beginPath(); c.moveTo(676, 72); c.lineTo(680, 86); c.lineTo(684, 71); c.fill();
      // THE VULTURE (the nose), twice: once to read from each side
      c.textBaseline = 'middle'; c.textAlign = 'center'; c.font = '900 46px "Secular One", "Rubik", Impact, system-ui, sans-serif';
      c.fillStyle = '#06140a'; c.fillText('THE VULTURE', 258, 172); c.fillStyle = '#d8dccf'; c.fillText('THE VULTURE', 255, 169);
      c.font = '900 30px "Secular One", "Rubik", "Arial Hebrew", system-ui, sans-serif'; c.fillStyle = '#39ff14'; c.fillText('נשר', 255, 222); c.fillRect(120, 204, 80, 4); c.fillRect(310, 204, 80, 4);
      // the emblem: a cobra coiled round a tower
      c.save(); c.translate(900, 64); c.fillStyle = '#06140a'; c.beginPath(); c.arc(0, 0, 60, 0, TAU); c.fill(); c.strokeStyle = '#39ff14'; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, 54, 0, TAU); c.stroke();
      c.fillStyle = '#1d2a1f'; c.fillRect(-9, -40, 18, 80); c.fillStyle = '#39ff14'; for (let i = 0; i < 6; i++) c.fillRect(-5, -34 + i * 13, 10, 3);
      c.lineWidth = 9; c.beginPath(); for (let i = 0; i <= 40; i++) { const k = i / 40, a = k * 13, x = Math.sin(a) * (22 - k * 6), y = 40 - k * 66; if (!i) c.moveTo(x, y); else c.lineTo(x, y); } c.stroke();
      c.beginPath(); c.ellipse(4, -34, 15, 11, -0.4, 0, TAU); c.fill(); c.restore();
      // the call sign and the stencils
      c.font = '900 40px "Secular One", "Rubik", Impact, system-ui, sans-serif'; c.fillStyle = '#9aa39a'; c.fillText('CB-07', 640, 170); c.font = '700 17px system-ui, sans-serif'; c.fillStyle = '#c9a21a'; c.fillText('▲ DANGER · ROTOR ▲', 640, 214); c.fillText('סכנה · רוטור זנב', 640, 238);
      c.fillStyle = '#c9a21a'; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(800 + i * 24, 150); c.lineTo(812 + i * 24, 150); c.lineTo(800 + i * 24, 180); c.lineTo(788 + i * 24, 180); c.fill(); }
      c.font = '700 20px system-ui, sans-serif'; c.fillStyle = '#d8dccf'; c.fillText('RESCUE →', 880, 214); c.fillText('NO STEP', 880, 240);
    }, { clamp: true });
    MAT.livery = new T.MeshStandardMaterial({ map: MAT.liveryTex, emissiveMap: MAT.liveryTex, emissive: new T.Color(0.35, 0.35, 0.35), transparent: true, alphaTest: 0.04, roughness: 0.5, metalness: 0.1, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, depthWrite: false });
    MAT.livery.defines = { LK_AP: '' }; MAT.list.push(MAT.livery);
    MAT.glass = K_.mat.glassV.clone(); MAT.glass.defines = { LK_AP: '' }; MAT.glass.opacity = 0.3; MAT.glass.color.setRGB(0.02, 0.035, 0.03); MAT.list.push(MAT.glass);
    return MAT;
  }
  function freeMats() { if (MAT.list) for (const m of MAT.list) { try { m.dispose(); } catch (e) {} } MAT.r = null; MAT.disc = null; MAT.list = null; MAT.panelC = null; }
  function discMesh(R, nb) { // a flat ring whose y grows with the radius: scale.y = R * tan(coning)
    const T = TH, n = 40, pos = [], uv = [], idx = []; for (let i = 0; i <= n; i++) { const a = i / n * TAU, c = Math.cos(a), s = Math.sin(a); pos.push(0, 0, 0, c * R, 1, s * R); uv.push(0, 0, c, s); }
    for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); own(g);
    const m = new T.Mesh(g, mats().discMake(nb)); m.frustumCulled = false; m.renderOrder = 6; m.userData.rlSkip = true; m.scale.y = 0.001; return m;
  }
  function lampMesh(list) { // [x, y, z, r, g, b, size, period, duty, phase]: period 0 = steady, < 0 = the landing light
    const T = TH, pos = [], uv = [], aL = [], aB = [], idx = [];
    list.forEach((l, i) => { for (const c of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(l[0], l[1], l[2]); uv.push(c[0], c[1]); aL.push(l[3], l[4], l[5], l[6]); aB.push(l[7] || 0, l[8] || 0, l[9] || 0); } idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('aL', new T.Float32BufferAttribute(aL, 4)); g.setAttribute('aB', new T.Float32BufferAttribute(aB, 3)); g.setIndex(idx); own(g);
    const m = new T.Mesh(g, mats().lamp); m.frustumCulled = false; m.renderOrder = 7; m.userData.rlSkip = true; return m;
  }
  // a rig's own geometries, listed when it is built (before anyone sits in it), are freed by its dispose()
  function ownGeos(...roots) { const l = []; for (const r of roots) if (r) r.traverse(o => { if (o.geometry && l.indexOf(o.geometry) < 0) l.push(o.geometry); }); return l; }
  function freeGeos(l) { for (const g of l) { try { g.dispose(); } catch (e) {} } l.length = 0; }
  const anchor = (parent, p, h) => { const o = new TH.Object3D(); o.position.set(p[0], p[1], p[2]); if (h) o.rotation.y = h; o.x = p[0]; o.y = p[1]; o.z = p[2]; o[0] = p[0]; o[1] = p[1]; o[2] = p[2]; parent.add(o); return o; };
  // low tier: an enemy helicopter past 200 m drops its tail rotor, chin gun and lamps (3-4 draw calls each, a few pixels
  // at that range; the body, main rotor and disc stay)
  function lowDetail(rig) {
    const c = S.H && S.H.camera; if (!c || !rig.group) return; const p = rig.group.position, far = (p.x - c.position.x) ** 2 + (p.y - c.position.y) ** 2 + (p.z - c.position.z) ** 2 > 200 * 200;
    if (rig._far === far) return; rig._far = far;
    if (rig.tail) rig.tail.visible = !far; if (rig.chin && rig.chin.mount) rig.chin.mount.visible = !far; if (rig.lamps) rig.lamps.visible = !far;
  }
  function gunRig(K_, parent, at, h, short) {
    const T = TH, mg = minigun(K_, short), mount = new T.Group(), yaw = new T.Group(), pitch = new T.Group(), spin = new T.Group();
    mount.position.set(at[0], at[1], at[2]); mount.rotation.y = h; parent.add(mount); mount.add(yaw); yaw.add(pitch);
    const body = K_.mesh(mg.body, 'paint'); pitch.add(body); const bar = K_.mesh(mg.barrels, 'paint'); spin.add(bar); pitch.add(spin);
    const muzzle = new T.Object3D(); muzzle.position.set(0, 0, mg.len + 0.04); pitch.add(muzzle);
    return { mount, yaw, pitch, barrels: spin, muzzle, spin: 0, heat: 0, body, bar };
  }

  /* ---- the NESHER */
  function buildNesher(o) {
    const K_ = kit(), T = TH, M = mats(), D = DIM.nesher, group = new T.Group(), detail = new T.Group(); group.name = 'nesher'; group.add(detail);
    const g = K_.geo(), gg = K_.geo(), cols = { 1: [BLK, 0.42, 0.4], 3: ['#08090a', 0.28, 0.5], 4: [BLK2, 0.48, 0.35], in: [INT, 0.85, 0.05] };
    hull(g, gg, NES_TAB, NK, nesCls, cols, { posts: [5], sub: 2 });
    g.col('#08090a').rm(0.3, 0.5); g.push().tr(0, 1.28, 4.6).rx(PI / 2).sph(0, 0, 0, 0.16, 0.1, 0.18, 8, 3, { t1: PI / 2 }).pop();                                       // the nose cap
    // door sills, the floor, the rear bulkhead
    g.col(INT).rm(0.9, 0.1); g.quad([-1.17, 0.95, 3.5], [1.17, 0.95, 3.5], [1.17, 0.95, -2.36], [-1.17, 0.95, -2.36]); g.quad([1.14, 0.95, -2.36], [-1.14, 0.95, -2.36], [-1.14, 2.68, -2.36], [1.14, 2.68, -2.36]);
    g.col('#2a2c30').rm(0.5, 0.7); for (const s of [1, -1]) { g.box(s * 1.2, 0.86, 0.25, 0.06, 0.1, 2.4); g.box(s * 1.21, 2.5, 0.25, 0.05, 0.06, 2.4); g.box(s * 1.19, 0.9, -2.1, 0.05, 0.04, 2.3); }
    // the engine cowl: two turbines side by side, intakes, exhausts, the mast
    const CW = [[1.75, 0.5, 2.5, 3.02, 0.9], [1.5, 0.78, 2.5, 3.34, 0.7], [0.6, 0.86, 2.5, 3.44, 0.6], [-1.6, 0.84, 2.5, 3.4, 0.6], [-3.0, 0.62, 2.5, 3.12, 0.7], [-4.3, 0.3, 2.3, 2.72, 1]];
    hull(g, null, CW, 14, (i, k) => (k <= 6 ? (i === 0 ? 5 : 1) : 0), { 1: [BLK2, 0.5, 0.4], 5: ['#0a0b0c', 0.4, 0.5] }, { frames: false });
    g.col('#020202').rm(0.9, 0.1); for (const s of [1, -1]) g.push().tr(s * 0.36, 3.0, 1.66).rx(PI / 2 - 0.25).cyl(0, 0, 0, 0.2, 0.2, 0.01, 10, { caps: 't' }).pop();
    g.col('#34363a').rm(0.4, 0.85); for (const s of [1, -1]) { g.tube([[s * 0.42, 3.12, -2.7], [s * 0.6, 3.22, -3.3], [s * 0.86, 3.3, -3.75]], 0.17, 8, { cap1: false }); g.col('#020202').rm(0.95, 0); g.push().tr(s * 0.84, 3.295, -3.72).ry(s * 0.5).rx(PI / 2 - 0.15).cyl(0, 0, 0, 0.14, 0.14, 0.01, 8, { caps: 't' }).pop(); g.col('#34363a').rm(0.4, 0.85); }
    g.col(BLK2).rm(0.5, 0.4); g.cyl(0, 3.38, 0, 0.3, 0.24, 0.2, 12, { caps: 't' }); g.col(MET).rm(0.35, 0.9); g.cyl(0, 3.5, 0, 0.09, 0.09, 0.4, 8); g.cyl(0, 3.62, 0, 0.3, 0.3, 0.035, 12, { caps: 'bt' });
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4; g.tube([[Math.cos(a) * 0.27, 3.64, Math.sin(a) * 0.27], [Math.cos(a + 0.5) * 0.3, 3.88, Math.sin(a + 0.5) * 0.3]], 0.014, 4); }
    // the tail: fin, stabilisers, the tail-rotor gearbox, the skid
    g.col(BLK).rm(0.5, 0.35); g.extrude([[-7.35, 2.5], [-8.3, 2.42], [-8.78, 4.28], [-8.32, 4.34], [-7.95, 3.3]], -0.05, 0.05);
    for (const s of [1, -1]) { g.push().tr(s * 0.16, 2.36, -6.7); g.loft([[[0, 0.02, 0.38], [0, 0.05, 0], [0, 0.02, -0.38], [0, -0.03, 0]], [[s * 1.35, 0.02, 0.22], [s * 1.35, 0.04, -0.06], [s * 1.35, 0.02, -0.34], [s * 1.35, -0.01, -0.06]]], { closed: true, flat: true, cap1: true }); g.pop(); }
    g.col(MET).rm(0.4, 0.8); g.push().tr(0.05, 3.75, -8.45).rz(-PI / 2).cyl(0, 0, 0, 0.1, 0.08, 0.2, 8).pop(); g.col('#1a1b1d').rm(0.5, 0.5); g.tube([[0, 2.3, -7.6], [0, 1.95, -8.2], [0, 1.88, -8.42]], 0.028, 5, { cap1: true });
    g.col(GRN).rm(0.5, 0, 0.55, 0); g.box(0, 4.3, -8.55, 0.11, 0.05, 0.46); for (const s of [1, -1]) g.box(s * 1.5, 2.375, -6.75, 0.03, 0.035, 0.3);                                             // neon trims
    // skids, cross tubes, steps
    g.col('#1b1c1e').rm(0.45, 0.6); for (const s of [1, -1]) { g.tube([[s * 1.35, 0.06, -2.5], [s * 1.35, 0.06, 2.2], [s * 1.35, 0.13, 2.62], [s * 1.35, 0.36, 2.98]], 0.06, 8, { cap0: true, cap1: true }); g.box(s * 1.35, 0.0, -0.2, 0.16, 0.025, 3.6);
      g.box(s * 1.33, 0.5, 0.3, 0.26, 0.03, 1.5); g.box(s * 1.33, 0.5, 2.15, 0.22, 0.03, 0.5); }
    for (const z of [1.55, -1.6]) g.tube([[-1.35, 0.08, z], [-1.2, 0.4, z], [-0.75, 0.66, z], [0.75, 0.66, z], [1.2, 0.4, z], [1.35, 0.08, z]], 0.05, 7);
    // stub wings + the two seven-tube pods, pylons, wing-tip rails
    for (const s of [1, -1]) { g.col(BLK2).rm(0.5, 0.4); g.push().tr(s * 1.12, 0.8, -1.3); g.loft([[[0, 0.09, 0.62], [0, 0.11, 0], [0, 0.05, -0.62], [0, -0.03, 0]], [[s * 1.3, 0.0, 0.42], [s * 1.3, 0.035, 0.02], [s * 1.3, 0.0, -0.44], [s * 1.3, -0.045, 0.02]]], { closed: true, flat: true, cap1: true }); g.pop();
      rocketPod(g, s * D.pods[0], D.pods[1], -1.22, 1.6, 0.25, '#1c1e21'); g.col(GRN).rm(0.5, 0, 0.5, 0); g.push().tr(s * D.pods[0], D.pods[1], -0.9).rx(PI / 2).cyl(0, 0, 0, 0.256, 0.256, 0.05, 12, { caps: '' }).pop(); }
    // the hook, antennas, pitot tubes, the wire cutters, the search light, door-gun posts and ammunition boxes, handles
    g.col(MET).rm(0.4, 0.85); g.box(0, 0.5, 0, 0.16, 0.16, 0.22); g.tube([[0, 0.5, 0], [0, 0.42, 0.02], [0.05, 0.36, 0.02], [0.05, 0.42, -0.04]], 0.022, 5);
    g.col('#101112').rm(0.5, 0.5); g.tube([[0, 2.5, -5.6], [0, 3.5, -6.1]], 0.012, 4, { cap1: true }); g.box(0, 0.44, -1.6, 0.02, 0.22, 0.3); g.tube([[0.3, 1.36, 4.5], [0.3, 1.36, 4.95]], 0.014, 4, { cap1: true }); g.tube([[-0.3, 1.36, 4.5], [-0.3, 1.36, 4.95]], 0.014, 4, { cap1: true });
    g.extrude([[2.55, 2.72], [2.95, 2.62], [2.62, 3.1]], -0.012, 0.012); g.extrude([[4.2, 0.82], [3.85, 0.74], [4.28, 0.5]], -0.012, 0.012);
    g.col('#2a2c2f').rm(0.3, 0.8); g.push().tr(0.42, 0.62, 3.32).rx(PI / 2 + 0.5).cyl(0, 0, 0, 0.1, 0.12, 0.12, 10, { caps: 'b' }).pop(); g.col('#fff6da').rm(0.2, 0, 1.2, 1); g.push().tr(0.42, 0.565, 3.42).rx(PI / 2 + 0.5).cyl(0, 0, 0, 0.1, 0.1, 0.005, 10, { caps: 't' }).pop();
    g.col('#1a1b1d').rm(0.45, 0.6); for (const s of [1, -1]) { g.tube([[s * 1.12, 0.95, 0.35], [s * 1.2, 1.5, 0.35], [s * D.gunPivot[0], D.gunPivot[1] - 0.2, 0.35]], 0.035, 6); g.tube([[s * 1.12, 0.95, 0.75], [s * 1.21, 1.52, 0.37]], 0.02, 4);
      g.col('#3a3524').rm(0.6, 0.4); g.box(s * 0.92, 0.95, 0.95, 0.3, 0.26, 0.42); g.col('#1a1b1d').rm(0.45, 0.6); g.box(s * 1.235, 1.5, 2.0, 0.02, 0.03, 0.2); }
    // the cockpit: seats, the panel housing, the console, pedals
    for (const s of [1, -1]) { const x = s * 0.56, z = 2.02; g.col('#202226').rm(0.7, 0.2); g.box(x, 0.95, z - 0.02, 0.5, 0.3, 0.5); g.col(OLV).rm(0.9, 0); g.box(x, 1.29, z + 0.0, 0.46, 0.1, 0.46);
      g.push().tr(x, 1.37, z - 0.25).rx(-0.14); g.box(0, 0, 0, 0.46, 0.66, 0.09); g.col('#202226').rm(0.7, 0.2); g.box(0, 0.66, 0, 0.26, 0.2, 0.08); g.box(0.26, -0.1, 0.12, 0.03, 0.6, 0.34); g.box(-0.26, -0.1, 0.12, 0.03, 0.6, 0.34); g.pop();
      g.col('#141516').rm(0.6, 0.5); for (const p of [0.1, -0.1]) { g.box(x + p, 1.1, z + 0.74, 0.09, 0.1, 0.03); g.box(x + p, 0.95, z + 0.76, 0.02, 0.16, 0.02); } }
    g.col('#141517').rm(0.7, 0.2); g.push().tr(0, 1.42, 3.16); g.box(0, 0, 0, 1.56, 0.5, 0.3, { t: [1, 0.75], tz: 0.05 }); g.box(0, 0.5, -0.1, 1.6, 0.03, 0.42); g.pop(); g.box(0, 0.95, 2.6, 0.3, 0.5, 0.9); g.box(0, 0.95, 3.1, 0.5, 0.5, 0.3);
    g.col('#2c2e31').rm(0.5, 0.4); g.box(0, 1.45, 2.6, 0.26, 0.012, 0.8); g.col('#39ff14').rm(0.5, 0, 1.4, 0); for (let i = 0; i < 6; i++) g.box(-0.08 + (i % 3) * 0.08, 1.462, 2.35 + ((i / 3) | 0) * 0.3, 0.03, 0.004, 0.03); g.col('#ff8a2a').rm(0.5, 0, 1.4, 0); for (let i = 0; i < 3; i++) g.box(-0.08 + i * 0.08, 1.462, 2.5, 0.03, 0.004, 0.03);
    // the cabin: a four-seat sling bench against the bulkhead, grab rails, a first-aid box, a fire bottle
    g.col('#2a2c30').rm(0.5, 0.7); g.tube([[-1.1, 1.36, -1.56], [1.1, 1.36, -1.56]], 0.02, 5); g.tube([[-1.1, 2.2, -2.3], [1.1, 2.2, -2.3]], 0.02, 5); for (const x of [-1.1, -0.57, 0, 0.57, 1.1]) g.tube([[x, 0.95, -1.58], [x, 1.36, -1.56], [x, 1.4, -2.3], [x, 2.2, -2.3]], 0.016, 4);
    g.col(OLV).rm(0.95, 0); g.box(0, 1.36, -1.8, 2.2, 0.035, 0.46); g.push().tr(0, 1.42, -2.28).rx(-0.08); g.box(0, 0, 0, 2.2, 0.74, 0.03); g.pop();
    g.col('#2a2c30').rm(0.5, 0.7); g.tube([[-0.9, 2.6, 1.3], [-0.9, 2.6, -0.8]], 0.016, 4); g.tube([[0.9, 2.6, 1.3], [0.9, 2.6, -0.8]], 0.016, 4); g.col('#b3261e').rm(0.5, 0.2); g.cyl(1.0, 0.95, -2.2, 0.07, 0.07, 0.34, 8); g.col('#d8dccf').rm(0.6, 0); g.box(-0.95, 1.9, -2.33, 0.3, 0.22, 0.06);
    const body = K_.mesh(g, 'paint'); body.name = 'body'; group.add(body);
    const glass = new T.Mesh(gg.build(), M.glass); glass.renderOrder = 5; glass.name = 'glass'; group.add(glass);
    // the instrument panel (a canvas) + the sticks
    const pc = document.createElement('canvas'); pc.width = 512; pc.height = 160; const ptex = new T.CanvasTexture(pc); ptex.encoding = T.sRGBEncoding; ptex.generateMipmaps = false; ptex.minFilter = T.LinearFilter; own(ptex);
    const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.Float32BufferAttribute([0.75, 1.445, 3.0, -0.75, 1.445, 3.0, -0.75, 1.9, 3.055, 0.75, 1.9, 3.055], 3)); pg.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); pg.setIndex([0, 1, 2, 0, 2, 3]); own(pg);
    const pmat = own(new T.MeshBasicMaterial({ map: ptex })); pmat.defines = { LK_AP: '' }; const panel = new T.Mesh(pg, pmat); panel.userData.rlSkip = true; detail.add(panel);
    const sg = K_.geo(); sg.col('#111213').rm(0.5, 0.5); for (const s of [1, -1]) { const x = s * 0.56; sg.tube([[x, 0, 0], [x, 0.3, -0.04], [x, 0.52, -0.05]], 0.016, 5); sg.col('#060606'); sg.tube([[x, 0.5, -0.05], [x, 0.64, -0.07]], 0.024, 6, { cap1: true }); sg.col('#111213'); }
    const sticks = K_.mesh(sg, 'paint'); sticks.position.set(0, 0.95, 2.45); detail.add(sticks);
    const cg = K_.geo(); cg.col('#111213').rm(0.5, 0.5); for (const s of [1, -1]) { const x = s * 0.56 + 0.27; cg.tube([[x, 0, 0], [x, 0.3, 0.2]], 0.016, 5); cg.col('#060606'); cg.tube([[x, 0.3, 0.2], [x, 0.38, 0.3]], 0.026, 6, { cap1: true }); cg.col('#111213'); }
    const colls = K_.mesh(cg, 'paint'); colls.position.set(0, 1.12, 1.85); detail.add(colls);
    // the livery (an alpha decal on the hull) and Dolev's tag
    const lg = K_.geo(); lg.col('#ffffff');
    for (const s of [1, -1]) { const a = s > 0 ? 0 : PI, f = s > 0 ? 1 : -1;
      patch(lg, NES_TAB, -8.0, -4.9, a - 0.9 * f, a + 0.9 * f, 8, 2, 0.008, [0.02, 0.5, 0.44, 1.0]); patch(lg, NES_TAB, -4.9, -2.5, a - 0.62 * f, a + 0.66 * f, 5, 3, 0.008, [0.44, 0.5, 0.705, 1.0]);       // the cobra, head toward the nose
      patch(lg, NES_TAB, s > 0 ? 4.3 : 2.75, s > 0 ? 2.75 : 4.3, a - 0.52 * f, a - 0.1 * f, 5, 2, 0.01, [0.04, 0.02, 0.46, 0.48]);                                                                         // THE VULTURE
      patch(lg, NES_TAB, s > 0 ? -1.2 : -2.2, s > 0 ? -2.2 : -1.2, a - 0.42 * f, a - 0.18 * f, 2, 1, 0.01, [0.53, 0.26, 0.72, 0.42]);                                                                        // the call sign
    }
    for (const s of [1, -1]) { const x = s * 0.83; lg.push().tr(x, 3.0, -0.6); const v = [[0, -0.3, s > 0 ? 0.5 : -0.5], [0, -0.3, s > 0 ? -0.5 : 0.5], [-s * 0.06, 0.3, s > 0 ? -0.5 : 0.5], [-s * 0.06, 0.3, s > 0 ? 0.5 : -0.5]]; lg.quad(v[0], v[1], v[2], v[3], [0.82, 0.52, 0.94, 0.98]); lg.pop(); }
    const livery = new T.Mesh(lg.build(), M.livery); livery.renderOrder = 3; livery.userData.lkNoCast = true; group.add(livery);
    const tag = new T.Group(); tag.visible = false; group.add(tag);
    if (K_.graffiti) for (const s of [1, -1]) { const m = K_.graffiti('sofa', 2.6, 0.62); m.position.set(s * 0.345, 2.16, -6.2); m.rotation.y = s * PI / 2; m.rotation.x = -0.0; m.rotation.z = s * 0.125; tag.add(m); }
    // sliding doors
    const doors = {};
    for (const s of [1, -1]) { const dg = K_.geo(), a = s > 0 ? 0 : PI, f = s > 0 ? 1 : -1; dg.col(BLK2).rm(0.55, 0.3); patch(dg, NES_TAB, 1.43, -0.93, a - 0.63 * f, a + 0.02 * f, 1, 3, 0.03, null, true); patch(dg, NES_TAB, 1.43, 1.05, a + 0.02 * f, a + 0.63 * f, 1, 3, 0.03, null, true); patch(dg, NES_TAB, -0.55, -0.93, a + 0.02 * f, a + 0.63 * f, 1, 3, 0.03, null, true);
      dg.col('#06090c').rm(0.07, 0.1); patch(dg, NES_TAB, 1.05, -0.55, a + 0.02 * f, a + 0.63 * f, 1, 3, 0.03, null, true); dg.col('#2a2c2f').rm(0.4, 0.7); dg.box(s * 1.27, 1.6, 1.2, 0.03, 0.04, 0.16);
      const m = K_.mesh(dg, 'paint'); m.name = 'door' + (s > 0 ? 'L' : 'R'); group.add(m); doors[s > 0 ? 'L' : 'R'] = m; }
    // rotors
    const rotor = new T.Group(); rotor.position.set(0, D.hubY, 0); group.add(rotor); const rg = K_.geo(), spinG = new T.Group(); rotor.add(spinG);
    rg.col(MET).rm(0.35, 0.9); rg.cyl(0, -0.12, 0, 0.2, 0.16, 0.2, 10, { caps: 'bt' }); rg.cyl(0, 0.08, 0, 0.1, 0.03, 0.12, 8);
    for (let i = 0; i < 4; i++) { rg.push().ry(i * PI / 2); rg.col('#2a2c2f').rm(0.4, 0.8); rg.box(0.38, -0.05, 0, 0.5, 0.09, 0.16); rg.tube([[0.2, -0.1, 0.12], [0.55, -0.02, 0.2]], 0.014, 4); blade(rg, 0.6, D.rotorR, 0.46, 0.055, 0.3, '#0c0d0e', '#c9a21a'); rg.pop(); }
    const blades = K_.mesh(rg, 'paint'); spinG.add(blades); const disc = discMesh(D.rotorR, 4); rotor.add(disc);
    const tail = new T.Group(); tail.position.set(0.26, 3.75, -8.45); group.add(tail); const tg = K_.geo(), tspin = new T.Group(); tail.add(tspin);
    tg.col(MET).rm(0.35, 0.9); tg.push().rz(-PI / 2).cyl(0, -0.03, 0, 0.07, 0.07, 0.1, 8, { caps: 'bt' }).pop(); for (let i = 0; i < 2; i++) { tg.push().rx(i * PI).rz(PI / 2); blade(tg, 0.1, 1.35, 0.2, 0.03, 0, '#0c0d0e', '#b3261e'); tg.pop(); }
    const tblades = K_.mesh(tg, 'paint'); tspin.add(tblades); const tdisc = discMesh(1.35, 2); tdisc.rotation.z = PI / 2; tdisc.scale.y = 0.001; tail.add(tdisc);
    // rotor tie-downs (parked)
    const tieG = K_.geo(); tieG.col('#b3261e').rm(0.8, 0); for (const s of [1, -1]) { tieG.tube([[0, 3.6, s * 7.2], [0, 2.0, s * (s > 0 ? 4.4 : 6.6)], [0, s > 0 ? 1.5 : 2.4, s * (s > 0 ? 4.5 : 6.4)]], 0.012, 4); tieG.box(0, 2.6, s * (s > 0 ? 5.4 : 6.9), 0.01, 0.3, 0.12); }
    const tied = K_.mesh(tieG, 'paint2'); tied.visible = false; tied.castShadow = false; group.add(tied);
    // guns
    const guns = { L: gunRig(K_, group, D.gunPivot, PI / 2), R: gunRig(K_, group, [-D.gunPivot[0], D.gunPivot[1], D.gunPivot[2]], -PI / 2) }; guns.L.side = 1; guns.R.side = -1;
    const cgm = K_.geo(); cgm.col('#141517').rm(0.4, 0.6); cgm.sph(0, 0.04, 0, 0.2, 0.2, 0.2, 10, 5, { t0: PI * 0.4 }); const chinBall = K_.mesh(cgm, 'paint');
    const chin = gunRig(K_, group, D.chin, 0, true); chin.yaw.add(chinBall); chin.pitch.position.y = -0.1;
    // lamps: nav red (left) / green (right) on the wing tips, a white tail lamp, red beacons, white strobes, the landing light
    const lamps = lampMesh([[2.46, 0.82, -1.3, 1, 0.08, 0.05, 0.11, 0, 0, 0], [-2.46, 0.82, -1.3, 0.1, 1, 0.25, 0.11, 0, 0, 0], [0, 2.47, -8.62, 1, 1, 0.9, 0.09, 0, 0, 0],
      [0, 4.38, -8.5, 1, 0.1, 0.06, 0.26, 1.1, 0.09, 0], [0, 0.42, -0.9, 1, 0.1, 0.06, 0.24, 1.1, 0.09, 0.5], [2.46, 0.86, -1.5, 1, 1, 1, 0.3, 1.6, 0.035, 0.2], [-2.46, 0.86, -1.5, 1, 1, 1, 0.3, 1.6, 0.035, 0.2],
      [0.42, 0.55, 3.45, 1, 0.95, 0.82, 0.5, -1, 0, 0]]); group.add(lamps);
    const poolG = own(new T.PlaneGeometry(1, 1)); poolG.rotateX(-PI / 2); const pool = new T.Mesh(poolG, M.pool); pool.visible = false; pool.renderOrder = 4; pool.userData.rlSkip = true; pool.frustumCulled = false;
    const anchors = {}; for (const k in D.anchors) anchors[k] = anchor(group, D.anchors[k]);
    const seats = {}; for (const k in D.seats) seats[k] = anchor(group, D.seats[k], D.seats[k][3]);
    seats.list = [seats.pilot, seats.copilot, seats.pax0, seats.pax1, seats.pax2, seats.pax3];
    const podM = { L: anchor(group, [D.pods[0], D.pods[1], -0.4]), R: anchor(group, [-D.pods[0], D.pods[1], -0.4]) };
    const exh = [anchor(group, [0.9, 3.32, -3.8]), anchor(group, [-0.9, 3.32, -3.8])], eye = anchor(group, D.eye);
    K_.casters(group); glass.castShadow = false; livery.castShadow = false; lamps.castShadow = false; disc.castShadow = false; tdisc.castShadow = false; panel.castShadow = false;
    const rig = { kind: 'nesher', group, body, glass, detail, rotor, rotorSpin: spinG, blades, disc, tail, tailSpin: tspin, tailBlades: tblades, tailDisc: tdisc, guns, chin, pods: podM, doors, anchors, seats, exhaust: exh, eye, lamps, pool, panel, sticks, colls, livery, tag, tied, dim: D,
      rpm: 0, ang: 0, ph: 0, damage: 0, door: { L: 0, R: 0 }, panelT: 0, smokeT: 0, pc, ptex, r: 4.2, tris: (g.tris + gg.tris + rg.tris + tg.tris + lg.tris) | 0, rotorR: D.rotorR, hubY: D.hubY, lampK: 1, land: 0 };
    rig.setDoor = function (side, k) { for (const sd of (side === 'L' || side === 'R') ? [side] : ['L', 'R']) { const m = doors[sd], s = sd === 'L' ? 1 : -1; k = sat(k); rig.door[sd] = k; m.position.set(s * 0.075 * Math.min(1, k * 6), 0, -2.36 * sstep(0.1, 1, k)); } };
    rig.setTag = function (on) { tag.visible = !!on; };
    rig.setTied = function (on) { tied.visible = !!on; if (on) { rig.rpm = 0; spinG.rotation.y = PI / 2; } };
    rig.setDamage = function (k) { rig.damage = sat(k); };
    rig.setRotor = function (rpm) { rig.rpm = sat(rpm); rotorVis(rig); };
    rig.update = function (dt, st) { heliTick(rig, dt, st || EMPTY); };
    const geos = ownGeos(group, pool);
    rig.dispose = function () { if (group.parent) group.parent.remove(group); if (pool.parent) pool.parent.remove(pool); for (const m of [disc, tdisc]) { try { m.material.dispose(); } catch (e) {} } try { ptex.dispose(); pmat.dispose(); } catch (e) {} freeGeos(geos); };
    group.userData.rig = rig; rig.setDoor('L', o.doors === undefined ? 1 : o.doors); rig.setDoor('R', o.doors === undefined ? 1 : o.doors); rotorVis(rig); drawPanel(rig, null); if (o.tag) rig.setTag(true); if (o.tied) rig.setTied(true);
    return rig;
  }
  function rotorVis(rig) {
    const k = rig.rpm, a = sstep(0.16, 0.62, k); rig.blades.visible = k < 0.6; if (rig.disc) { rig.disc.visible = a > 0.01; rig.disc.material.uniforms.uA.value = a; }
    if (rig.tailBlades) rig.tailBlades.visible = k < 0.45; if (rig.tailDisc) { rig.tailDisc.visible = a > 0.01; rig.tailDisc.material.uniforms.uA.value = a * 0.9; }
  }
  // per-frame animation of any helicopter rig. st = { rpm, coll, tiltX, tiltZ, night, fx, cam (camera), cockpit, panel: {...}, stickX, stickY, land }
  function heliTick(rig, dt, st) {
    if (st.rpm !== undefined) rig.rpm = st.rpm; const k = rig.rpm, K_ = kit();
    rig.ang += k * 34 * dt; rig.ph += dt * (k > 0.8 ? -1.9 : k * 9); rig.rotorSpin.rotation.y = rig.ang; rotorVis(rig);
    const sunK = K_ && K_.U && K_.U.sunC && K_.U.sunC.value ? Math.min(1.4, (K_.U.sunC.value.r + K_.U.sunC.value.g + K_.U.sunC.value.b) * 0.22 + (K_.U.amb.value.r + K_.U.amb.value.g + K_.U.amb.value.b) * 0.3) : 0.6;
    if (rig.disc) { const u = rig.disc.material.uniforms; u.uPh.value = rig.ph; u.uC.value.setRGB(0.012 + 0.05 * sunK, 0.012 + 0.05 * sunK, 0.014 + 0.055 * sunK); rig.disc.scale.y = Math.max(0.001, rig.rotorR * Math.tan(0.02 + 0.055 * k * (0.5 + 0.5 * (st.coll === undefined ? 0.5 : st.coll)))); }
    rig.rotor.rotation.x = (st.tiltX || 0); rig.rotor.rotation.z = (st.tiltZ || 0);
    if (rig.tailSpin) { rig.tailSpin.rotation.x = rig.ang * 4.3; if (rig.tailDisc) { const u = rig.tailDisc.material.uniforms; u.uPh.value = -rig.ph * 1.7; u.uC.value.copy(rig.disc.material.uniforms.uC.value); rig.tailDisc.scale.y = 0.001; } }
    for (const gk of ['L', 'R']) { const gn = rig.guns && rig.guns[gk]; if (gn && gn.spin) { gn.barrels.rotation.z += gn.spin * 40 * dt; } }
    if (st.night !== undefined) { const lk = 1 - 0.85 * sat(st.night); for (const d of [rig.disc, rig.tailDisc]) if (d && d.material.uniforms && d.material.uniforms.uL) d.material.uniforms.uL.value = lk; } // the painted tips catch no light at night
    if (rig.lamps) { const u = rig.lamps.material.uniforms; u.uT.value = st.t !== undefined ? st.t : (u.uT.value + dt); u.uK.value = rig.lampK = lerp(0.9, 3.2, sat(st.night === undefined ? 0.5 : st.night)); u.uLand.value = rig.land = st.land || 0; }
    if (rig.sticks) { rig.sticks.rotation.x = (st.stickY || 0) * 0.1; rig.sticks.position.x = -(st.stickX || 0) * 0.04; rig.colls.rotation.x = -0.25 + (st.coll === undefined ? 0.4 : st.coll) * 0.3; }
    if (rig.pc) { rig.panelT -= dt; if (rig.panelT <= 0 && (st.panel || st.cockpit)) { rig.panelT = st.cockpit ? 0.1 : 0.7; drawPanel(rig, st.panel || null); } }
    if (rig.detail && st.cam) { const p = rig.group.position, c = st.cam.position; const dr = rig.detailR || 90; rig.detail.visible = (p.x - c.x) * (p.x - c.x) + (p.y - c.y) * (p.y - c.y) + (p.z - c.z) * (p.z - c.z) < dr * dr; }
    // damage: grey smoke from 0.35, black from 0.6, flames from 0.8; turbine haze while the engines run
    const fx = st.fx; if (fx && rig.exhaust) { rig.smokeT -= dt; if (rig.smokeT <= 0) { const d = rig.damage, V = scratch(), near = !st.cam || st.cam.position.distanceToSquared(rig.group.position) < 400 * 400; rig.smokeT = d > 0.35 ? 0.09 : 0.09;
      if (near) { const e = rig.exhaust[(rnd() * rig.exhaust.length) | 0]; e.getWorldPosition(V.a);
        if (d > 0.35) { fx.burst('smoke', V.a.x, V.a.y, V.a.z, { n: 1, size: 1.1 + d * 1.5, life: 1.2 + d * 1.2, speed: 1.5, color: d > 0.6 ? '#1c1c1c' : '#77787a', dir: [0, 1, 0], spread: 0.6 }); if (d > 0.8) fx.burst('fire', V.a.x, V.a.y - 0.2, V.a.z, { n: 2, size: 1.6, life: 0.4, speed: 2, dir: [0, 1, 0], spread: 0.7 }); }
        else if (k > 0.5 && st.haze !== false) fx.burst('smoke', V.a.x, V.a.y, V.a.z, { n: 1, size: 1.1, life: 0.42, speed: 5, color: '#26272a', dir: [e.position.x > 0 ? 0.5 : -0.5, 0.35, -1], spread: 0.25 }); } } }
  }
  // the instrument panel canvas: p = { pitch, roll, alt, agl, spd, vs, h, torque, rpm, hp, lock, heat, low, fire, rockets, flares }
  function drawPanel(rig, p) {
    const c = rig.pc.getContext('2d'), W = 512, Hh = 160; p = p || { pitch: 0, roll: 0, alt: 0, agl: 0, spd: 0, vs: 0, h: 0, torque: 0, rpm: rig.rpm, hp: 1, off: true };
    c.fillStyle = '#0b0c0d'; c.fillRect(0, 0, W, Hh); c.strokeStyle = '#26282b'; c.lineWidth = 2; c.strokeRect(3, 3, W - 6, Hh - 6);
    const on = !p.off && (p.rpm === undefined || p.rpm > 0.1), gl = on ? 1 : 0.18;
    const dial = (x, y, r, v, label, col, max) => { c.fillStyle = '#050606'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = '#3a3d41'; c.lineWidth = 2; c.stroke(); c.globalAlpha = gl; c.strokeStyle = '#8f969c'; c.lineWidth = 1.5;
      for (let i = 0; i <= 10; i++) { const a = PI * 0.75 + i / 10 * PI * 1.5; c.beginPath(); c.moveTo(x + Math.cos(a) * r * 0.82, y + Math.sin(a) * r * 0.82); c.lineTo(x + Math.cos(a) * r * 0.95, y + Math.sin(a) * r * 0.95); c.stroke(); }
      const a = PI * 0.75 + sat(v / max) * PI * 1.5; c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78); c.stroke(); c.fillStyle = '#aab1b7'; c.font = '700 9px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText(label, x, y + r * 0.62); c.globalAlpha = 1; };
    // the pilot's side is the right half of the canvas (he sits on the right)
    { const x = 388, y = 78, r = 54; c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.globalAlpha = gl; c.translate(x, y); c.rotate(-(p.roll || 0)); const py = (p.pitch || 0) * 120;
      c.fillStyle = '#2f6fb3'; c.fillRect(-90, -180 - py, 180, 180); c.fillStyle = '#6b4a25'; c.fillRect(-90, -py, 180, 180); c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(-90, -py); c.lineTo(90, -py); c.stroke();
      c.lineWidth = 1; for (const d of [-20, -10, 10, 20]) { const yy = -py - d * 2.1; c.beginPath(); c.moveTo(-14, yy); c.lineTo(14, yy); c.stroke(); } c.restore(); c.globalAlpha = gl; c.strokeStyle = '#ffd23a'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 30, y); c.lineTo(x - 10, y); c.lineTo(x, y + 7); c.lineTo(x + 10, y); c.lineTo(x + 30, y); c.stroke(); c.globalAlpha = 1;
      c.strokeStyle = '#3a3d41'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); }
    dial(468, 44, 32, p.spd * 3.6, 'KM/H', '#fff', 260); dial(468, 116, 32, Math.abs(p.agl), 'RAD ALT', p.agl < 12 ? '#ff5a4a' : '#fff', 300); dial(302, 44, 30, p.torque * 100, 'TORQUE', p.torque > 0.92 ? '#ff5a4a' : '#39ff14', 110); dial(302, 116, 30, (p.rpm || 0) * 100, 'ROTOR', '#39ff14', 110);
    // the centre: heading, the tactical screen, the warning lights
    c.fillStyle = '#04100a'; c.fillRect(150, 14, 112, 96); c.strokeStyle = '#3a3d41'; c.lineWidth = 2; c.strokeRect(150, 14, 112, 96); c.globalAlpha = gl; c.strokeStyle = '#1f7a2c'; c.lineWidth = 1; for (let i = 1; i < 4; i++) { c.beginPath(); c.arc(206, 62, i * 15, 0, TAU); c.stroke(); } c.beginPath(); c.moveTo(206, 16); c.lineTo(206, 108); c.moveTo(152, 62); c.lineTo(260, 62); c.stroke();
    c.fillStyle = '#39ff14'; c.font = '700 11px system-ui, sans-serif'; c.textAlign = 'left'; c.fillText('COBRA TAC', 154, 26); c.textAlign = 'right'; c.fillText(String(Math.round((((-(p.h || 0) * 180 / PI) + 180) % 360 + 360) % 360)).padStart(3, '0') + '°', 258, 26); c.beginPath(); c.moveTo(206, 55); c.lineTo(201, 68); c.lineTo(211, 68); c.fill();
    if (p.blips) { c.fillStyle = '#ff5a4a'; for (const b of p.blips) c.fillRect(206 + b[0] * 44 - 2, 62 - b[1] * 44 - 2, 4, 4); } c.globalAlpha = 1;
    const warn = (x, y, txt, onW, col) => { c.fillStyle = onW && on ? col : '#1a1b1d'; c.fillRect(x, y, 50, 15); c.fillStyle = onW && on ? '#000' : '#3a3d41'; c.font = '700 9px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText(txt, x + 25, y + 11); };
    warn(152, 118, 'LOCK', p.lock, '#ff5a4a'); warn(210, 118, 'FIRE', p.fire, '#ff5a4a'); warn(152, 137, 'LOW ALT', p.low, '#ffb020'); warn(210, 137, 'GUN HOT', p.heat > 0.8, '#ffb020');
    // the left: fuel, engine temperatures, the stores
    c.globalAlpha = gl; for (let i = 0; i < 4; i++) { const x = 22 + i * 30, v = [0.82, 0.78, 0.55 + (p.torque || 0) * 0.35, 0.5 + (p.torque || 0) * 0.3][i]; c.fillStyle = '#050606'; c.fillRect(x, 16, 16, 92); c.fillStyle = i < 2 ? '#39ff14' : (v > 0.86 ? '#ff5a4a' : '#ffb020'); c.fillRect(x + 3, 16 + 92 * (1 - v), 10, 92 * v); c.fillStyle = '#aab1b7'; c.font = '700 8px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText(['F1', 'F2', 'T1', 'T2'][i], x + 8, 119); }
    c.fillStyle = '#39ff14'; c.font = '700 12px system-ui, sans-serif'; c.textAlign = 'left'; c.fillText('RKT ' + (p.rockets === undefined ? 14 : p.rockets), 20, 138); c.fillText('FLR ' + (p.flares === undefined ? 3 : p.flares), 80, 138); c.fillText('HULL ' + Math.round((p.hp === undefined ? 1 : p.hp) * 100), 20, 152); c.globalAlpha = 1;
    rig.ptex.needsUpdate = true;
  }

  /* ---- the others: Queen's light attack helicopter, the Gardeners' sleek black one (big: the Director's), the news bird */
  const LIGHT = {
    cobra2: { tab: [[5.0, 0.1, 1.2, 1.4, 1], [4.4, 0.36, 0.95, 1.6, 0.9], [3.5, 0.52, 0.8, 2.0, 0.7], [2.3, 0.55, 0.78, 2.45, 0.6], [1.0, 0.55, 0.8, 2.6, 0.6], [-0.6, 0.52, 0.85, 2.5, 0.65], [-1.8, 0.36, 1.2, 2.2, 0.8], [-5.2, 0.14, 1.75, 2.1, 1], [-5.6, 0.05, 1.85, 2.02, 1]],
      cls: (i, k, K) => (i >= 1 && i <= 3 && k >= 1 && k <= K / 2 - 2 ? 2 : i === 0 ? 3 : 1), cols: { 1: ['#2c8436', 0.42, 0.35], 3: ['#0c0d0e', 0.4, 0.4] }, trim: '#b6ff3a', hub: 3.1, R: 5.6, nb: 2, fin: [[-4.7, 2.0], [-5.5, 1.95], [-5.95, 3.35], [-5.55, 3.4], [-5.1, 2.6]], tr: [0.16, 2.95, -5.6, 0.95], skid: 0.95, wing: [0.5, 1.25, 0.2, 1.25], pod: [1.35, 1.0, 0.6], chin: [0, 0.78, 3.9], cowl: [0.42, 2.5, 3.0, 1.2, -1.6] },
    gardener: { tab: [[5.4, 0.08, 1.25, 1.4, 1], [4.8, 0.42, 0.95, 1.7, 0.95], [3.8, 0.74, 0.72, 2.15, 0.8], [2.4, 0.86, 0.66, 2.5, 0.7], [0.6, 0.86, 0.66, 2.55, 0.65], [-1.2, 0.8, 0.72, 2.5, 0.7], [-2.6, 0.5, 1.15, 2.3, 0.9], [-5.3, 0.2, 1.7, 2.15, 1], [-6.0, 0.16, 1.72, 2.12, 1]],
      cls: (i, k, K) => (i >= 1 && i <= 3 && k >= 1 && k <= K / 2 - 2 ? 2 : (i === 4 && (k === 0 || k === K / 2 - 1)) ? 2 : 1), cols: { 1: ['#08080a', 0.28, 0.6], 3: ['#08080a', 0.28, 0.6] }, trim: '#9a5cf0', hub: 3.2, R: 5.9, nb: 5, fin: [[-5.2, 2.1], [-6.0, 2.0], [-6.5, 3.3], [-6.0, 3.4], [-5.5, 2.7]], fen: [0, 2.35, -5.75, 0.55], gear: true, wing: [0.8, 1.0, -0.2, 1.1], pod: [1.6, 0.86, 0.2], chin: [0, 0.74, 4.2], cowl: [0.6, 2.45, 3.02, 1.0, -2.2] },
    news: { tab: [[4.3, 0.1, 1.2, 1.4, 1], [3.8, 0.5, 0.85, 1.8, 0.9], [2.9, 0.78, 0.7, 2.3, 0.75], [1.6, 0.82, 0.68, 2.5, 0.65], [0.0, 0.8, 0.7, 2.5, 0.65], [-1.2, 0.5, 1.2, 2.3, 0.9], [-4.6, 0.14, 1.75, 2.05, 1], [-5.0, 0.05, 1.82, 1.98, 1]],
      cls: (i, k, K) => (i >= 1 && i <= 2 && k >= 0 && k <= K / 2 - 1 ? 2 : (i === 3 && (k <= 1 || (k >= K / 2 - 2 && k <= K / 2 - 1))) ? 2 : 1), cols: { 1: ['#d9dde2', 0.4, 0.2], 3: ['#d9dde2', 0.4, 0.2] }, trim: '#2a6fd0', hub: 3.0, R: 5.0, nb: 3, fin: [[-4.2, 2.0], [-4.9, 1.95], [-5.3, 3.2], [-4.95, 3.25], [-4.55, 2.5]], tr: [0.14, 2.8, -5.0, 0.8], skid: 1.0, cam: [0, 0.6, 3.2], cowl: [0.5, 2.45, 2.92, 0.8, -1.4] },
  };
  function buildLight(kind, o) {
    const K_ = kit(), T = TH, L = LIGHT[kind], D = DIM[kind], K = 14, group = new T.Group(), g = K_.geo(), big = o.big ? 1.28 : 1; group.name = kind;
    const cols = { 1: L.cols[1].slice(), 3: L.cols[3].slice() }; if (o.color) cols[1][0] = o.color;
    hull(g, null, L.tab, K, (i, k) => L.cls(i, k, K), cols, { frameR: 0.02, sub: 2 });
    const C = L.cowl; hull(g, null, [[C[3] + 0.3, C[0] * 0.5, C[1], C[2] - 0.3, 0.9], [C[3], C[0], C[1], C[2], 0.7], [C[4], C[0] * 0.9, C[1], C[2] - 0.04, 0.7], [C[4] - 1.0, C[0] * 0.4, C[1] - 0.2, C[2] - 0.5, 1]], 10, (i, k) => (k <= 4 ? 1 : 0), { 1: [cols[1][0], cols[1][1], cols[1][2]] }, { frames: false });
    g.col(cols[1][0]).rm(cols[1][1], cols[1][2]); g.extrude(L.fin, -0.04, 0.04); g.col(MET).rm(0.4, 0.85); g.cyl(0, C[2] - 0.05, 0, 0.07, 0.07, L.hub - C[2] + 0.05, 8);
    g.col(L.trim).rm(0.5, 0, 0.6, 0); { const f = L.fin; g.box(0, f[3][1] - 0.02, (f[2][0] + f[3][0]) / 2, 0.09, 0.05, Math.abs(f[2][0] - f[3][0])); } for (const s of [1, -1]) patch(g, L.tab, L.tab[1][0], L.tab[L.tab.length - 2][0], (s > 0 ? 0 : PI) - 0.07, (s > 0 ? 0 : PI) + 0.07, 10, 1, 0.006);
    if (L.skid) { g.col('#1b1c1e').rm(0.45, 0.6); for (const s of [1, -1]) g.tube([[s * L.skid, 0.05, -1.5], [s * L.skid, 0.05, 1.9], [s * L.skid, 0.25, 2.4]], 0.05, 6, { cap0: true, cap1: true }); for (const z of [1.2, -0.9]) g.tube([[-L.skid, 0.07, z], [-L.skid * 0.6, 0.7, z], [L.skid * 0.6, 0.7, z], [L.skid, 0.07, z]], 0.04, 6); }
    if (L.gear) { g.col('#141517').rm(0.5, 0.5); for (const p of [[0.9, -0.6], [-0.9, -0.6], [0, 3.6]]) { g.tube([[p[0], 0.7, p[1]], [p[0], 0.3, p[1]]], 0.05, 6); g.push().tr(p[0], 0.24, p[1]).rz(PI / 2).cyl(0, -0.07, 0, 0.24, 0.24, 0.14, 10, { caps: 'bt' }).pop(); } }
    if (L.wing) { const w = L.wing; for (const s of [1, -1]) { g.col(cols[1][0]).rm(cols[1][1], cols[1][2]); g.push().tr(s * w[0], w[1], w[2]); g.loft([[[0, 0.06, 0.45], [0, 0.08, 0], [0, 0.03, -0.45], [0, -0.03, 0]], [[s * w[3], 0, 0.3], [s * w[3], 0.03, 0], [s * w[3], 0, -0.32], [s * w[3], -0.04, 0]]], { closed: true, flat: true, cap1: true }); g.pop(); rocketPod(g, s * L.pod[0], L.pod[1] - 0.24, L.pod[2], 1.3, 0.2, '#1a1b1d'); } }
    if (L.cam) { g.col('#141517').rm(0.3, 0.6); g.sph(L.cam[0], L.cam[1], L.cam[2], 0.24, 0.24, 0.24, 10, 6); g.col('#06090c').rm(0.05, 0.2); g.push().tr(L.cam[0], L.cam[1], L.cam[2] + 0.2).rx(PI / 2).cyl(0, 0, 0, 0.1, 0.1, 0.06, 8, { caps: 't' }).pop(); }
    if (L.fen) { const f = L.fen; g.col(cols[1][0]).rm(cols[1][1], cols[1][2]); g.push().tr(f[0], f[1], f[2]).rz(PI / 2).cyl(0, -0.09, 0, f[3] + 0.12, f[3] + 0.12, 0.18, 14, { caps: '' }).pop(); g.col('#020202').rm(0.9, 0); g.push().tr(f[0], f[1], f[2]).rz(PI / 2).cyl(0, -0.05, 0, f[3], f[3], 0.1, 14, { caps: 'bt' }).pop(); }
    if (kind === 'news' && K_.sign) { /* no brand: a blue cheat line is the whole livery */ }
    const body = K_.mesh(g, 'paint'); group.add(body);
    const rotor = new T.Group(); rotor.position.set(0, L.hub, 0); group.add(rotor); const spinG = new T.Group(); rotor.add(spinG); const rg = K_.geo(); rg.col(MET).rm(0.35, 0.9); rg.cyl(0, -0.08, 0, 0.14, 0.12, 0.16, 8, { caps: 'bt' });
    for (let i = 0; i < L.nb; i++) { rg.push().ry(i / L.nb * TAU); blade(rg, 0.3, L.R, 0.34, 0.045, 0.2, '#0c0d0e', L.trim); rg.pop(); }
    const blades = K_.mesh(rg, 'paint'); spinG.add(blades); const disc = discMesh(L.R, L.nb); rotor.add(disc);
    let tail = null, tspin = null, tblades = null, tdisc = null;
    if (L.tr) { tail = new T.Group(); tail.position.set(L.tr[0], L.tr[1], L.tr[2]); group.add(tail); tspin = new T.Group(); tail.add(tspin); const tg = K_.geo(); for (let i = 0; i < 2; i++) { tg.push().rx(i * PI).rz(PI / 2); blade(tg, 0.06, L.tr[3], 0.15, 0.025, 0, '#0c0d0e', '#b3261e'); tg.pop(); } tblades = K_.mesh(tg, 'paint'); tspin.add(tblades); tdisc = discMesh(L.tr[3], 2); tdisc.rotation.z = PI / 2; tail.add(tdisc); }
    const chin = L.chin ? gunRig(K_, group, L.chin, 0, true) : null;
    const lamps = lampMesh([[D.width / 2 + 0.4, 1.3, 0, 1, 0.08, 0.05, 0.1, 0, 0, 0], [-D.width / 2 - 0.4, 1.3, 0, 0.1, 1, 0.25, 0.1, 0, 0, 0], [0, L.fin[3][1] + 0.05, L.fin[3][0], 1, 0.1, 0.06, 0.3, 1.0, 0.09, kind === 'news' ? 0.3 : 0.7], [0, 0.6, 0, 1, 1, 1, 0.3, 1.7, 0.04, 0.4]]); group.add(lamps);
    const podM = L.pod ? { L: anchor(group, [L.pod[0], L.pod[1] - 0.24, L.pod[2] + 0.7]), R: anchor(group, [-L.pod[0], L.pod[1] - 0.24, L.pod[2] + 0.7]) } : null;
    const exh = [anchor(group, [0, C[2] - 0.1, C[4] - 0.6])], nose = anchor(group, [0, 1.3, L.tab[0][0]]);
    K_.casters(group); disc.castShadow = false; if (tdisc) tdisc.castShadow = false; lamps.castShadow = false;
    if (big !== 1) group.scale.setScalar(big);
    const rig = { kind, group, body, rotor, rotorSpin: spinG, blades, disc, tail, tailSpin: tspin, tailBlades: tblades, tailDisc: tdisc, chin, guns: null, pods: podM, anchors: { nose }, exhaust: exh, lamps, dim: D, rpm: 1, ang: rnd() * 6, ph: rnd() * 6, damage: 0, smokeT: 0, r: D.r * big, rotorR: L.R, hubY: L.hub * big, tris: (g.tris + rg.tris) | 0 };
    rig.setDamage = k => { rig.damage = sat(k); }; rig.setRotor = rpm => { rig.rpm = sat(rpm); rotorVis(rig); }; rig.update = (dt, st) => heliTick(rig, dt, st || EMPTY); rig.setDoor = rig.setTag = rig.setTied = () => {};
    const geos = ownGeos(group);
    rig.dispose = () => { if (group.parent) group.parent.remove(group); for (const m of [disc, tdisc]) if (m) { try { m.material.dispose(); } catch (e) {} } freeGeos(geos); };
    group.userData.rig = rig; rotorVis(rig); return rig;
  }
  // without the kit: a black box of the right size with a rotor disc and the same anchors / seats / gun pivots
  function buildStandIn(kind, o) {
    const T = TH, D = DIM[kind] || DIM.nesher, nes = kind === 'nesher', group = new T.Group(), L = D.length, W = D.width, Hh = D.height - 1.2;
    const mat = own(new T.MeshStandardMaterial({ color: kind === 'cobra2' ? 0x1c4a1a : kind === 'news' ? 0xd9dde2 : 0x0d0e10, roughness: 0.5, metalness: 0.3 })), mk = (w, h, d, x, y, z) => { const m = new T.Mesh(own(new T.BoxGeometry(w, h, d)), mat); m.position.set(x, y, z); m.castShadow = true; group.add(m); return m; };
    const body = mk(W, Hh * 0.62, L * 0.55, 0, 0.65 + Hh * 0.31, L * 0.08); mk(W * 0.3, 0.6, L * 0.45, 0, 0.65 + Hh * 0.55, -L * 0.4); mk(0.1, 1.6, 0.9, 0, D.hubY - 0.5, -L * 0.6);
    const rotor = new T.Group(); rotor.position.y = D.hubY; group.add(rotor); const spinG = new T.Group(); rotor.add(spinG);
    const dm = own(new T.MeshBasicMaterial({ color: 0x111111, transparent: true, opacity: 0.3, side: T.DoubleSide, depthWrite: false })), disc = new T.Mesh(own(new T.CircleGeometry(D.rotorR, 24)), dm); disc.rotation.x = -PI / 2; rotor.add(disc);
    const blades = new T.Mesh(own(new T.BoxGeometry(D.rotorR * 2, 0.05, 0.4)), mat); spinG.add(blades);
    const mkGun = (at, h) => { const mount = new T.Group(), yaw = new T.Group(), pitch = new T.Group(), spin = new T.Group(), muzzle = new T.Object3D(); mount.position.set(at[0], at[1], at[2]); mount.rotation.y = h; group.add(mount); mount.add(yaw); yaw.add(pitch); pitch.add(spin); muzzle.position.z = 0.9; pitch.add(muzzle); const b = new T.Mesh(own(new T.BoxGeometry(0.1, 0.1, 0.9)), mat); b.position.z = 0.4; pitch.add(b); return { mount, yaw, pitch, barrels: spin, muzzle, spin: 0 }; };
    const gp = nes ? D.gunPivot : [W / 2, 1.5, 0], guns = nes ? { L: mkGun(gp, PI / 2), R: mkGun([-gp[0], gp[1], gp[2]], -PI / 2) } : null, chin = mkGun(nes ? D.chin : [0, 0.7, L * 0.35], 0); if (guns) { guns.L.side = 1; guns.R.side = -1; }
    const A = nes ? D.anchors : { nose: [0, 1.3, L * 0.4] }, anchors = {}; for (const k in A) anchors[k] = anchor(group, A[k]); const seats = {}; if (nes) { for (const k in D.seats) seats[k] = anchor(group, D.seats[k], D.seats[k][3]); seats.list = [seats.pilot, seats.copilot, seats.pax0, seats.pax1, seats.pax2, seats.pax3]; }
    const pd = nes ? D.pods : [W / 2 + 0.6, 1, 0.5], pods = { L: anchor(group, [pd[0], pd[1], pd[2]]), R: anchor(group, [-pd[0], pd[1], pd[2]]) };
    const rig = { kind, group, body, rotor, rotorSpin: spinG, blades, disc: null, guns, chin, pods, anchors, seats, exhaust: [anchor(group, [0, D.hubY - 0.6, -2])], eye: anchor(group, nes ? D.eye : [0, 2, 1]), dim: D, rpm: 0, ang: 0, damage: 0, smokeT: 0, r: nes ? 4.2 : D.r, rotorR: D.rotorR, hubY: D.hubY, standIn: true, door: { L: 1, R: 1 }, tris: 60 };
    rig.setDoor = rig.setTag = rig.setTied = () => {}; rig.setDamage = k => { rig.damage = sat(k); }; rig.setRotor = r => { rig.rpm = sat(r); disc.visible = r > 0.2; blades.visible = r < 0.6; };
    rig.update = (dt, st) => { st = st || EMPTY; if (st.rpm !== undefined) rig.rpm = st.rpm; rig.ang += rig.rpm * 34 * dt; spinG.rotation.y = rig.ang; disc.visible = rig.rpm > 0.2; blades.visible = rig.rpm < 0.6; if (st.fx && rig.damage > 0.35) { rig.smokeT -= dt; if (rig.smokeT <= 0) { rig.smokeT = 0.08; const V = scratch(); rig.exhaust[0].getWorldPosition(V.a); st.fx.burst('smoke', V.a.x, V.a.y, V.a.z, { n: 1, size: 3, life: 2 }); } } };
    rig.dispose = () => { if (group.parent) group.parent.remove(group); };
    group.userData.rig = rig; rig.setRotor(o.rpm || 0); return rig;
  }
  F.heli = function (kind, opts) {
    const o = opts || {}; if (!setTH(o.H)) return null; scratch(); kind = DIM[kind] ? kind : (kind === 'director' ? 'gardener' : 'nesher'); if (opts && opts.kind === 'director') o.big = true;
    let rig = null; if (kit() && !o.standIn) { try { rig = kind === 'nesher' ? buildNesher(o) : buildLight(kind, o); } catch (e) { console.error('HFly.heli', kind, e); rig = null; } }
    if (!rig) rig = buildStandIn(kind, o);
    if (o.rpm !== undefined) rig.setRotor(o.rpm); if (o.damage) rig.setDamage(o.damage);
    // o.q below 'high': the guns (door guns, chin gun: body + barrels) cast no shadow (budget: 2 shadow draws per gun)
    if (o.q && o.q !== 'high') for (const gn of [rig.guns && rig.guns.L, rig.guns && rig.guns.R, rig.chin]) if (gn) { if (gn.body) gn.body.castShadow = false; if (gn.bar) gn.bar.castShadow = false; }
    // on low the cockpit's panel, sticks and collectives draw only within 24 m (90 m above): 3 draws behind the glass in the chase view
    if (rig.detail) rig.detailR = o.q === 'low' ? 24 : 90;
    return rig;
  };

  /* ======================================================================= the flat test world
     HFly.testWorld(H, { preset = 'dusk', backdrop = true, seed }) -> world: exactly the adapter of B4 (what HLA provides), on a flat
     basin with one hill, a downtown block of towers, a sky-bridge to fly under, roof pads, a ship deck and a road loop.
     world.dispose() frees it. Test hook only: the game flies on HLA. */
  F.testWorld = function (H, o) {
    o = o || {}; if (!setTH(H)) return null; scratch(); const T = TH, K_ = kit(), scene = new T.Scene(); scene.name = 'fly-test';
    const B = { minX: -2200, minZ: -2200, maxX: 2200, maxZ: 2200, ceil: 800 }, cols = [];
    const hill = (x, z) => { const dx = x + 900, dz = z + 1100; return 90 * Math.exp(-(dx * dx + dz * dz) / (300 * 300)) + 30 * Math.exp(-((x + 1300) * (x + 1300) + (z + 700) * (z + 700)) / (200 * 200)); };
    const ground = (x, z) => hill(x, z);
    const add = (x, z, w, d, y0, y1, flat, kind) => { const c = { minX: x - w / 2, minZ: z - d / 2, maxX: x + w / 2, maxZ: z + d / 2, y0, y1, flat: flat !== false, kind: kind || 'building' }; cols.push(c); return c; };
    let sd = o.seed || 7; const rr = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    const LM = { tower: { x: 140, z: -120, padY: 244 }, overwatch: { x: 215, z: -95, y: 212 }, garage: { x: 1650, z: 700 }, ship: { x: 420, z: 1900, deckY: 14 }, airport: { x: 1500, z: 1250 }, canyon: { x: -640, z: -1500, y: 0 }, orchid: { x: -900, z: -1100, y: 0 }, yard: { x: 790, z: 420 } };
    LM.canyon.y = ground(LM.canyon.x, LM.canyon.z); LM.orchid.y = ground(LM.orchid.x, LM.orchid.z);
    // downtown: a 7 x 7 grid of blocks, 110 m apart, some left empty; the two landmark roofs are fixed
    const towers = [];
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const x = i * 110 + 30, z = j * 110 - 10; if ((i === 1 && j === -1) || (i === 2 && j === -1)) continue; if (rr() < 0.22) continue;
      const w = 34 + rr() * 30, d = 34 + rr() * 30, h = 36 + rr() * rr() * 190 * (1 - Math.min(1, hyp(i, j) / 5) * 0.6); towers.push([x, z, w, d, h, (rr() * 4) | 0]); }
    towers.push([LM.tower.x, LM.tower.z, 46, 46, LM.tower.padY, 4], [LM.overwatch.x, LM.overwatch.z, 30, 34, LM.overwatch.y, 5], [-600, 500, 60, 60, 120, 1], [-700, 560, 50, 40, 80, 2], [900, -700, 70, 50, 150, 0], [1000, -640, 40, 40, 60, 3]);
    for (const t of towers) add(t[0], t[1], t[2], t[3], 0, t[4], true, 'building');
    const bridge = add(-545, 530, 50, 10, 58, 64, true, 'bridge');                                             // the sky-bridge between the two western towers: fly under it
    add(LM.ship.x, LM.ship.z, 44, 190, 0, LM.ship.deckY, true, 'ship'); add(LM.garage.x + 30, LM.garage.z, 26, 18, 0, 7, true, 'building');
    const pads = [{ id: 'tower', x: LM.tower.x, y: LM.tower.padY, z: LM.tower.z, r: 13, h: 0 }, { id: 'overwatch', x: LM.overwatch.x, y: LM.overwatch.y, z: LM.overwatch.z, r: 11, h: 0 }, { id: 'garage', x: LM.garage.x, y: 0, z: LM.garage.z, r: 14, h: 0 },
      { id: 'canyon', x: LM.canyon.x, y: LM.canyon.y, z: LM.canyon.z, r: 14, h: 0 }, { id: 'orchid', x: LM.orchid.x, y: LM.orchid.y + 40, z: LM.orchid.z, r: 12, h: 0 }, { id: 'ship', x: LM.ship.x, y: LM.ship.deckY, z: LM.ship.z + 40, r: 14, h: 0 }, { id: 'airport', x: LM.airport.x, y: 0, z: LM.airport.z, r: 16, h: 0 }];
    // roads: a loop round downtown and a boulevard to the garage and the airport
    const nodes = [[-420, -430], [0, -430], [420, -430], [420, 0], [420, 430], [0, 430], [-420, 430], [-420, 0], [900, 500], [1400, 640], [1650, 730], [1560, 1150]].map(p => ({ x: p[0], y: ground(p[0], p[1]), z: p[1] }));
    const edges = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0], [4, 8], [8, 9], [9, 10], [10, 11]].map(e => ({ a: e[0], b: e[1], w: e[0] >= 4 && e[1] >= 8 ? 22 : 16, kind: e[1] >= 8 ? 'boulevard' : 'street' }));
    const nearNode = (x, z) => { let b = 0, bd = 1e18; nodes.forEach((n, i) => { const d = (n.x - x) * (n.x - x) + (n.z - z) * (n.z - z); if (d < bd) { bd = d; b = i; } }); return b; };
    const route = (ax, az, bx, bz) => { const s = nearNode(ax, az), e = nearNode(bx, bz), prev = new Array(nodes.length).fill(-1), seen = new Array(nodes.length).fill(false), qu = [s]; seen[s] = true;
      while (qu.length) { const n = qu.shift(); if (n === e) break; for (const ed of edges) { const m = ed.a === n ? ed.b : ed.b === n ? ed.a : -1; if (m >= 0 && !seen[m]) { seen[m] = true; prev[m] = n; qu.push(m); } } }
      const out = []; for (let n = e; n >= 0; n = prev[n]) out.unshift([nodes[n].x, nodes[n].y, nodes[n].z]); return out; };
    // ---- geometry
    const own_ = [];
    if (K_) {
      const g = K_.geo(), PAL = ['#8a8f96', '#6f7a86', '#9a948a', '#5d6670', '#3b4046', '#7b8087'];
      for (const t of towers) { const [x, z, w, d, h, ci] = t; g.col(PAL[ci % PAL.length]).rm(0.55, 0.15); g.box(x, 0, z, w, h, d, { skip: 'b' }); g.col('#2b2e33').rm(0.8, 0.1); g.box(x, h, z, w - 3, 0.5, d - 3, { skip: 'b' });
        const nf = Math.floor(h / 4); g.col('#1a2330').rm(0.12, 0.5, 0.0, 1); for (let f = 1; f < nf; f++) { const y = f * 4; g.quad([x - w / 2 + 1, y, z + d / 2 + 0.05], [x + w / 2 - 1, y, z + d / 2 + 0.05], [x + w / 2 - 1, y + 2.4, z + d / 2 + 0.05], [x - w / 2 + 1, y + 2.4, z + d / 2 + 0.05]); g.quad([x + w / 2 - 1, y, z - d / 2 - 0.05], [x - w / 2 + 1, y, z - d / 2 - 0.05], [x - w / 2 + 1, y + 2.4, z - d / 2 - 0.05], [x + w / 2 - 1, y + 2.4, z - d / 2 - 0.05]);
          g.quad([x + w / 2 + 0.05, y, z + d / 2 - 1], [x + w / 2 + 0.05, y, z - d / 2 + 1], [x + w / 2 + 0.05, y + 2.4, z - d / 2 + 1], [x + w / 2 + 0.05, y + 2.4, z + d / 2 - 1]); g.quad([x - w / 2 - 0.05, y, z - d / 2 + 1], [x - w / 2 - 0.05, y, z + d / 2 - 1], [x - w / 2 - 0.05, y + 2.4, z + d / 2 - 1], [x - w / 2 - 0.05, y + 2.4, z - d / 2 + 1]); }
        g.col('#ffd9a0').rm(0.5, 0, 2.2, 1); for (let f = 1; f < nf; f++) if (rr() < 0.5) { const y = f * 4 + 0.3, u = (rr() - 0.5) * (w - 8), l = 3 + rr() * 8; g.quad([x + u, y, z + d / 2 + 0.08], [x + u + l, y, z + d / 2 + 0.08], [x + u + l, y + 1.8, z + d / 2 + 0.08], [x + u, y + 1.8, z + d / 2 + 0.08]); g.quad([x + w / 2 + 0.08, y, z + u * d / w + l], [x + w / 2 + 0.08, y, z + u * d / w], [x + w / 2 + 0.08, y + 1.8, z + u * d / w], [x + w / 2 + 0.08, y + 1.8, z + u * d / w + l]); }
        if (ci < 4 && w > 40) { g.col('#55585c').rm(0.6, 0.5); g.box(x + w * 0.2, h + 0.5, z - d * 0.2, 6, 2.5, 5); g.box(x - w * 0.25, h + 0.5, z + d * 0.2, 3, 1.6, 3); } }
      g.col('#3c4148').rm(0.6, 0.3); g.box(-545, 58, 530, 50, 6, 10); g.col('#1a2330').rm(0.12, 0.5, 0, 1); g.quad([-568, 59.5, 535.06], [-522, 59.5, 535.06], [-522, 63, 535.06], [-568, 63, 535.06]); g.quad([-522, 59.5, 524.94], [-568, 59.5, 524.94], [-568, 63, 524.94], [-522, 63, 524.94]);
      g.col('#3a4a58').rm(0.6, 0.4); g.box(LM.ship.x, 0, LM.ship.z, 44, 13.6, 190, { t: [1, 1] }); g.col('#6a7076').rm(0.8, 0.1); g.box(LM.ship.x, 13.6, LM.ship.z, 44, 0.4, 190); g.col('#d8dccf').rm(0.6, 0.1); g.box(LM.ship.x, 14, LM.ship.z - 70, 30, 16, 22); g.col('#8a5a3a').rm(0.7, 0.2); g.box(LM.garage.x + 30, 0, LM.garage.z, 26, 7, 18);
      // pad markings: a ring and an H
      for (const p of pads) { if (p.id === 'orchid') continue; const y = p.y + 0.06; g.col('#e8e2c8').rm(0.7, 0, 0.25, 1); const n = 28; for (let i = 0; i < n; i++) { const a0 = i / n * TAU, a1 = (i + 0.7) / n * TAU, r0 = p.r - 1.2, r1 = p.r - 0.5; g.quad([p.x + Math.cos(a0) * r0, y, p.z + Math.sin(a0) * r0], [p.x + Math.cos(a0) * r1, y, p.z + Math.sin(a0) * r1], [p.x + Math.cos(a1) * r1, y, p.z + Math.sin(a1) * r1], [p.x + Math.cos(a1) * r0, y, p.z + Math.sin(a1) * r0]); }
        for (const b of [[-2.2, 0, 0.9, 6], [2.2, 0, 0.9, 6], [0, 0, 4.4, 0.9]]) g.quad([p.x + b[0] - b[2] / 2, y, p.z + b[1] + b[3] / 2], [p.x + b[0] + b[2] / 2, y, p.z + b[1] + b[3] / 2], [p.x + b[0] + b[2] / 2, y, p.z + b[1] - b[3] / 2], [p.x + b[0] - b[2] / 2, y, p.z + b[1] - b[3] / 2]); }
      // roads
      g.col('#2a2c30').rm(0.9, 0); for (const e of edges) { const a = nodes[e.a], b = nodes[e.b], dx = b.x - a.x, dz = b.z - a.z, l = hyp(dx, dz), nx = -dz / l * e.w / 2, nz = dx / l * e.w / 2, n = Math.max(1, Math.round(l / 40));
        for (let i = 0; i < n; i++) { const x0 = a.x + dx * i / n, z0 = a.z + dz * i / n, x1 = a.x + dx * (i + 1) / n, z1 = a.z + dz * (i + 1) / n; g.quad([x0 - nx, ground(x0 - nx, z0 - nz) + 0.08, z0 - nz], [x0 + nx, ground(x0 + nx, z0 + nz) + 0.08, z0 + nz], [x1 + nx, ground(x1 + nx, z1 + nz) + 0.08, z1 + nz], [x1 - nx, ground(x1 - nx, z1 - nz) + 0.08, z1 - nz]); } }
      const city = K_.mesh(g, 'paint'); city.userData.rlSkip = true; city.castShadow = true; scene.add(city);
      // the ground: a displaced plane (fine near the hill is not needed: 44 m cells)
      const pg = new T.PlaneGeometry(B.maxX - B.minX + 1600, B.maxZ - B.minZ + 1600, 120, 120); pg.rotateX(-PI / 2); const pp = pg.attributes.position, uv = pg.attributes.uv; for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), z = pp.getZ(i); pp.setY(i, ground(x, z)); uv.setXY(i, x, z); } pg.computeVertexNormals(); own_.push(pg);
      const gm = new T.Mesh(pg, K_.material ? K_.material('concrete', { color: '#8d8a80', tile: 18 }) : K_.mat.concrete); gm.receiveShadow = true; gm.userData.rlSkip = true; scene.add(gm);
    } else {
      const gm = new T.Mesh(new T.PlaneGeometry(6000, 6000), new T.MeshStandardMaterial({ color: 0x6a6860, roughness: 1 })); gm.rotation.x = -PI / 2; scene.add(gm); own_.push(gm.geometry, gm.material);
      const bm = new T.MeshStandardMaterial({ color: 0x7d838a, roughness: 0.6 }), bg = new T.BoxGeometry(1, 1, 1); own_.push(bm, bg); for (const c of cols) { const m = new T.Mesh(bg, bm); m.scale.set(c.maxX - c.minX, c.y1 - c.y0, c.maxZ - c.minZ); m.position.set((c.minX + c.maxX) / 2, (c.y0 + c.y1) / 2, (c.minZ + c.maxZ) / 2); scene.add(m); }
      scene.add(new T.HemisphereLight(0xbfd4ff, 0x60584c, 0.9)); const dl = new T.DirectionalLight(0xffe2b8, 1.4); dl.position.set(-300, 400, 200); scene.add(dl); scene.background = new T.Color(0x7f9bc0);
    }
    let look = null, bd = null;
    if (K_ && K_.look) { look = K_.look(scene, o.preset || 'dusk', { shadow: { size: 110, depth: 900, height: 160 }, cityDir: 200 }); if (o.backdrop !== false && K_.backdrop) { try { bd = K_.backdrop(scene, { from: [0, 0], height: 0, radius: 7600, inner: 3100, palms: false }); } catch (e) { console.error(e); bd = null; } } }
    // the pre-rendered map
    const MS = 512, mc = document.createElement('canvas'); mc.width = mc.height = MS; { const c = mc.getContext('2d'), k = MS / (B.maxX - B.minX), X = x => (x - B.minX) * k, Z = z => (z - B.minZ) * k;
      c.fillStyle = '#1d2226'; c.fillRect(0, 0, MS, MS); for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(90,110,70,' + (0.1 + i * 0.05) + ')'; c.beginPath(); c.arc(X(-900), Z(-1100), (330 - i * 50) * k, 0, TAU); c.fill(); }
      c.strokeStyle = '#4a5058'; c.lineCap = 'round'; for (const e of edges) { c.lineWidth = Math.max(1.5, e.w * k * 1.6); c.beginPath(); c.moveTo(X(nodes[e.a].x), Z(nodes[e.a].z)); c.lineTo(X(nodes[e.b].x), Z(nodes[e.b].z)); c.stroke(); }
      for (const cl of cols) { c.fillStyle = cl.kind === 'ship' ? '#5d7386' : cl.kind === 'bridge' ? '#6a6f76' : '#7f858c'; c.fillRect(X(cl.minX), Z(cl.minZ), Math.max(2, (cl.maxX - cl.minX) * k), Math.max(2, (cl.maxZ - cl.minZ) * k)); }
      c.strokeStyle = '#e8e2c8'; c.lineWidth = 1.5; for (const p of pads) { c.beginPath(); c.arc(X(p.x), Z(p.z), 4, 0, TAU); c.stroke(); } }
    const hitO = { t: 0, x: 0, y: 0, z: 0, nx: 0, ny: 1, nz: 0, mat: 'concrete' };
    const world = {
      scene, view: { near: 0.5, far: 9000 }, ground, bounds: B, pads, lm: LM, look, test: true, cols,
      solids(x, z, r, out) { out.length = 0; for (let i = 0; i < cols.length; i++) { const c = cols[i]; if (x + r > c.minX && x - r < c.maxX && z + r > c.minZ && z - r < c.maxZ) out.push(c); } return out.length; },
      // terrain + colliders; the returned object is reused: copy what you keep
      ray(o_, d, max) {
        let best = max === undefined ? 1e9 : max, nx = 0, ny = 1, nz = 0, mat = 'concrete', hit = false; const ox = o_.x, oy = o_.y, oz = o_.z, dx = d.x, dy = d.y, dz = d.z;
        for (let i = 0; i < cols.length; i++) { const c = cols[i]; let t0 = 0, t1 = best, ax = -1, sg = 0;
          for (let a = 0; a < 3; a++) { const o1 = a === 0 ? ox : a === 1 ? oy : oz, d1 = a === 0 ? dx : a === 1 ? dy : dz, mn = a === 0 ? c.minX : a === 1 ? c.y0 : c.minZ, mx = a === 0 ? c.maxX : a === 1 ? c.y1 : c.maxZ;
            if (Math.abs(d1) < 1e-9) { if (o1 < mn || o1 > mx) { t0 = 1; t1 = 0; break; } continue; }
            let ta = (mn - o1) / d1, tb = (mx - o1) / d1, s = -1; if (ta > tb) { const q = ta; ta = tb; tb = q; s = 1; } if (ta > t0) { t0 = ta; ax = a; sg = s; } if (tb < t1) t1 = tb; if (t0 > t1) break; }
          if (t0 <= t1 && t0 > 0 && t0 < best && ax >= 0) { best = t0; hit = true; nx = ax === 0 ? sg : 0; ny = ax === 1 ? sg : 0; nz = ax === 2 ? sg : 0; mat = c.kind === 'ship' ? 'metal' : 'concrete'; } }
        // the terrain: sphere-trace the height field
        let t = 0; for (let k = 0; k < 48 && t < best; k++) { const px = ox + dx * t, py = oy + dy * t, pz = oz + dz * t, gh = ground(px, pz), dh = py - gh; if (dh < 0.05) { best = t; hit = true; nx = 0; ny = 1; nz = 0; mat = 'dirt'; break; } if (dy >= 0 && dh > 130) break; t += Math.max(0.6, dh * (dy < -0.05 ? Math.min(1, 0.5 / -dy + 0.3) : 0.8)); }
        if (!hit) return null; hitO.t = best; hitO.x = ox + dx * best; hitO.y = oy + dy * best; hitO.z = oz + dz * best; hitO.nx = nx; hitO.ny = ny; hitO.nz = nz; hitO.mat = mat; return hitO;
      },
      roads: { nodes, edges, route },
      minimap(ctx, m) { const k = m.size / (2 * m.r), mk = (B.maxX - B.minX) / MS; ctx.save(); ctx.translate(m.size / 2, m.size / 2); if (m.heading !== null && m.heading !== undefined) ctx.rotate(m.heading + PI); ctx.scale(k * mk, k * mk); ctx.drawImage(mc, -(m.x - B.minX) / mk, -(m.z - B.minZ) / mk); ctx.restore(); },
      update(dt, focus, camera) {},
      dispose() { try { if (bd && bd.userData.dispose) bd.userData.dispose(); } catch (e) {} try { const fx = scene.userData.lkFx; if (fx && fx.dispose) fx.dispose(); } catch (e) {} try { if (look) look.dispose(); } catch (e) {} for (const x of own_) { try { x.dispose(); } catch (e) {} } const i = H.extraScenes ? H.extraScenes.indexOf(scene) : -1; if (i >= 0) H.extraScenes.splice(i, 1); },
    };
    if (H.extraScenes && H.extraScenes.indexOf(scene) < 0) H.extraScenes.push(scene);
    return world;
  };

  /* ======================================================================= the session core: input, the flight model, contact, collisions, cameras */
  // the NESHER's flight numbers: an arcade model with weight (velocity command through the tilted disc; momentum; the tail lines the
  // flight path up with the nose at speed; auto-level and auto-hover with no input)
  const FM = { vmax: 70, vback: 16, vside: 22, vup: 13, vdown: 15, tilt: 0.6, kv: 0.85, kz: 2.4, tmax: 1.7, yawR: 1.55, yawRfast: 0.7, yawAcc: 3.6,
    drag1: 0.02, drag2: 0.001, dragY: 0.18, floor: 7, startT: 4.5, align: 0.85, mass: 5200, bankMax: 1.0 };
  F.FM = FM;
  /* ---- the flight level (g5): 'relaxed' (the default: flyable by anyone), 'normal', 'ace' (the rules as first built).
     scheme 'turn': A / D (the stick's x) turn the nose in a banked turn, W / S speed, the altitude holds and follows the next
     objective by itself; the mouse / a right-side drag is a free look that eases back behind the nose. 'strafe' (ace): A / D
     sidestep and the nose follows the view (the mouse). Numbers: dmg (x damage to us, on top of HFly.diff), acc (x their
     accuracy), lock (x the launchers' lock speed), autoFlare (s a missile may fly at us before the flares go by themselves; 0
     off), magnet (rad: the gun takes the hostile nearest the reticle), autoFire ('all' | 'touch' | 'none': the gun fires by
     itself while the reticle rests on a hostile), wall / rotor (m/s of a fatal hit), land [sink, slide] (m/s of a fatal
     landing), ring (x gate radius), ringSkip (a ring flown past counts when the next one is taken), ringNear (x radius at
     the crossing), hold ('pause': a hover hold waits while you are near; 'drain'), holdPull (no input = drift back into the
     hover ring), timer (x task timers; 0 = no timer), slingMin (the load's hp floor), swing (x the load's swing), topUp
     (the hull at a new checkpoint), failT (s from a crash to the fail; sky4), altAuto, scrape (x the damage of a rotor touch under the fatal speed), gunK (x the damage our own guns and rockets do), avoid (0..1: slow before a tower ahead, slide along a wall), nose (rad: a hostile this close to the nose pulls it on when the turn is let go), vmax (x the stick's top speed) */
  const LEVELS = {
    relaxed: { gunK: 1.5, scheme: 'turn', dmg: 0.45, acc: 0.6, lock: 0.6, autoFlare: 1.2, magnet: 0.12, autoFire: 'all', wall: 42, rotor: 36, land: [21, 44], ring: 1.6, ringSkip: true, ringNear: 1.15, hold: 'pause', holdPull: true, timer: 0, slingMin: 0.25, swing: 0.55, topUp: 1, failT: 1.2, altAuto: true, scrape: 0.3, avoid: 1, nose: 0.32, vmax: 0.6, airRad: 0.55 },
    normal: { gunK: 1.2, scheme: 'turn', dmg: 0.7, acc: 0.8, lock: 0.8, autoFlare: 2.6, magnet: 0.06, autoFire: 'touch', wall: 33, rotor: 28, land: [17, 36], ring: 1.25, ringSkip: true, ringNear: 1.05, hold: 'pause', holdPull: false, timer: 2, slingMin: 0.1, swing: 0.8, topUp: 0.6, failT: 2, altAuto: true, scrape: 0.65, avoid: 0.5, nose: 0.14, vmax: 0.85, airRad: 0.8 },
    ace: { gunK: 1, scheme: 'strafe', dmg: 1, acc: 1, lock: 1, autoFlare: 0, magnet: 0, autoFire: 'none', wall: 26, rotor: 22, land: [14, 30], ring: 1, ringSkip: false, ringNear: 1, hold: 'drain', holdPull: false, timer: 1, slingMin: 0, swing: 1, topUp: 0, failT: 2.5, altAuto: false, scrape: 1, avoid: 0, nose: 0, vmax: 1, airRad: 1 },
  };
  F.LEVELS = LEVELS;
  let LV = LEVELS.relaxed; F._level = 'relaxed';
  Object.defineProperty(F, 'level', { enumerable: true, get: () => F._level, set: v => F.setLevel(v) });
  Object.defineProperty(F, 'lv', { enumerable: true, get: () => LV });
  F.setLevel = function (l) {
    if (!LEVELS[l]) return false; const was = F._level; F._level = l; LV = LEVELS[l];
    if (S) { for (const g of S.gates) { g.r = g.r0 * LV.ring; g.mesh.scale.setScalar(g.r); } S.freeT = -9;
      if (S.timer && S.timer.base) { const k0 = (LEVELS[was] && LEVELS[was].timer) || 1, left = sat(S.timer.t / (S.timer.base * k0)); S.timer = LV.timer ? { t: Math.max(5, S.timer.base * LV.timer * left), tag: S.timer.tag, base: S.timer.base } : null; }
      hudHelp(); }
    if (was !== l) emit('level', { level: l, was }); return true;
  };
  const CAMS = ['chase', 'cockpit'];
  function newInp() { return { fwd: 0, side: 0, up: 0, fire: false, rocket: false, flare: false, hook: false, hookHeld: false, cam: false, seat: false, land: false, lookX: 0, lookY: 0, startHeld: false }; }
  function emit(type, o) {
    const ev = o || {}; ev.type = type; ev.ev = type;
    if (S && S.o.onEvent) { try { S.o.onEvent(ev); } catch (e) { console.error('HFly onEvent', type, e); } }
    for (const l of F._listeners.slice()) if (l.type === type || l.type === '*') { try { l.fn(ev); } catch (e) { console.error('HFly.on', type, e); } }
    return ev;
  }
  F.on = (type, fn) => { const l = { type, fn }; F._listeners.push(l); return { remove() { const i = F._listeners.indexOf(l); if (i >= 0) F._listeners.splice(i, 1); } }; };
  F.off = (type, fn) => { for (let i = F._listeners.length - 1; i >= 0; i--) if (F._listeners[i].type === type && (!fn || F._listeners[i].fn === fn)) F._listeners.splice(i, 1); };
  const fast = () => (F.T.fast ? 6 : 1);

  /* ---- input (desktop: keys + mouse under pointer lock; touch: the engine's left stick, a drag on the right half, DOM buttons) */
  function bindInput() {
    const H = S.H, cv = H.canvas, L = S.listeners;
    const add = (el, ev, fn, opt) => { if (!el) return; el.addEventListener(ev, fn, opt); L.push([el, ev, fn, opt]); };
    // (g5) pointer lock is never required: inside a sandboxed frame the browser may refuse it, and the guns used to stay silent
    // without it. Without the lock a held button drags the view (Heist) and LMB still fires; RMB fires rockets only under the
    // lock (without it a right-drag is a look), R / K fire rockets from the keyboard in every mode.
    add(cv, 'mousedown', e => { if (!S || Input.touchMode) return; S.mouseUsed = true; const lk = H.mouse.locked || S.o.noLock; if (e.button === 0) S.mb |= 1; else if (e.button === 2 && lk) S.mb |= 2; });
    add(window, 'mouseup', e => { if (!S) return; if (e.button === 0) S.mb &= ~1; else if (e.button === 2) S.mb &= ~2; });
    add(window, 'blur', () => { if (S) { S.mb = 0; for (const n in S.tb.p) S.tb.p[n] = false; S.tb.fire = S.tb.rkt = S.tb.up = S.tb.down = S.tb.hookHeld = false; } });
    add(document, 'visibilitychange', () => { if (S && document.hidden) { S.mb = 0; S.tb.fire = S.tb.rkt = S.tb.up = S.tb.down = S.tb.hookHeld = false; try { Input.keys.clear(); } catch (e) {} } });
    add(cv, 'wheel', e => { if (!S) return; e.preventDefault(); if (!H.paused) S.wheel += e.deltaY > 0 ? 1 : -1; }, { passive: false });
    add(document, 'pointerlockchange', () => { if (!S) return; if (document.pointerLockElement !== cv) { S.mb = 0; if (S.hadLock && F.active && !H.paused && !S.frozen && !Input.touchMode && !(window.HHack && HHack.active) && H.interior === S.int) { try { H.pause(); } catch (e) {} } S.hadLock = false; } else S.hadLock = true; });
  }
  function unbindInput() { for (const l of S.listeners) { try { l[0].removeEventListener(l[1], l[2], l[3]); } catch (e) {} } S.listeners.length = 0; }
  function readInput(dt) {
    const I = S.inp, H = S.H, tb = S.tb; I.fwd = I.side = I.up = 0; I.lookX = I.lookY = 0; I.flare = I.hook = I.cam = I.seat = I.land = false; I.fire = I.rocket = I.hookHeld = I.startHeld = false;
    const touch = S.touch = !!Input.touchMode;
    if (H.paused) { S.mb = 0; tb.fire = tb.rkt = tb.up = tb.down = false; }
    if (S.frozen || (window.HHack && HHack.active)) { H.mouse.dx = H.mouse.dy = 0; S.wheel = 0; S.mb = 0; S.aimPrev = null; for (const n in tb.p) tb.p[n] = false; return; }
    if (F.T.bot) { H.mouse.dx = H.mouse.dy = 0; S.wheel = 0; return; }
    const mv = H.moveInput(); I.fwd = -mv.y; I.side = mv.x;
    if (!touch) {
      // a jump of hundreds of px in one frame is the browser's pointer-lock spike (the cursor re-centred), not a hand: drop it
      const spike = Math.abs(H.mouse.dx) > 320 || Math.abs(H.mouse.dy) > 320, k = F.sens * fovK(); I.lookX = spike ? 0 : -H.mouse.dx * k; I.lookY = spike ? 0 : -H.mouse.dy * k * (F.invertY ? -1 : 1); H.mouse.dx = H.mouse.dy = 0;
      if (I.lookX || I.lookY) S.lookT = S.time;
      I.up = (H.key('Space') ? 1 : 0) - (H.key('ShiftLeft', 'ShiftRight') ? 1 : 0); I.startHeld = H.key('Space');
      I.fire = !!(S.mb & 1) || H.key('KeyJ'); I.rocket = !!(S.mb & 2) || H.key('KeyK', 'KeyR'); I.flare = H.pressed('KeyF');
      if (H.key('KeyJ', 'KeyK', 'KeyR')) S.keyGun = true; I.hook = H.pressed('KeyG'); I.hookHeld = H.key('KeyG'); I.cam = H.pressed('KeyV') || S.wheel !== 0 && false; I.seat = H.pressed('KeyC'); I.land = H.pressed('KeyE');
      S.wheel = 0;
    } else {
      H.mouse.dx = H.mouse.dy = 0; const st = Input.sticks.aim, k = F.sensTouch * fovK() * 0.45;
      if (st) { if (S.aimPrev && S.aimPrev.id === st.id) { I.lookX = -(st.x - S.aimPrev.x) * k; I.lookY = -(st.y - S.aimPrev.y) * k; S.aimPrev.x = st.x; S.aimPrev.y = st.y; } else S.aimPrev = { id: st.id, x: st.x, y: st.y }; } else S.aimPrev = null;
      I.lookX -= tb.dx * k; I.lookY -= tb.dy * k; tb.dx = tb.dy = 0; if (I.lookX || I.lookY) S.lookT = S.time;
      I.up = (tb.up ? 1 : 0) - (tb.down ? 1 : 0); I.startHeld = tb.up; I.fire = tb.fire; I.rocket = tb.rkt;
      I.flare = tb.p.flare; I.hook = tb.p.hook; I.hookHeld = tb.hookHeld; I.cam = tb.p.cam; I.seat = tb.p.seat; I.land = tb.p.land; for (const n in tb.p) tb.p[n] = false;
      // touch aim assist: the view drifts onto the hostile nearest the reticle (fire held or not)
    }
    if (H.pressed('KeyV')) I.cam = true;
    // (g5) in the gunner seat the autopilot flies, so the stick / WASD / arrows aim the gun (no mouse or right-hand drag needed)
    if (S.seat === 'gunner' && (I.side || I.fwd)) { I.lookX -= I.side * 1.5 * dt; I.lookY += I.fwd * 0.9 * dt; S.lookT = S.time; }
  }
  function fovK() { const c = S.H.camera; return Math.tan((c.fov || 60) * PI / 360) / Math.tan(31 * PI / 180); }

  /* ---- control targets: the pilot's input, the autopilot or the bot all end up as S.ctl = { vx, vz (wanted world velocity), vs (wanted
     climb rate; null = hold this altitude), h (wanted heading), land (settle onto what is below) } */
  function pilotCtl(dt) {
    const I = S.inp, c = S.ctl, sh = Math.sin(S.h), ch = Math.cos(S.h);
    const fT = I.fwd > 0 ? I.fwd * FM.vmax * LV.vmax : I.fwd * FM.vback;   // (g5) relaxed tops out under the fatal wall speed
    if (LV.scheme === 'turn') {
      // A / D turn the nose (a banked turn; the yaw rate limit in flight() makes it slower at speed), W / S the speed; no sidestep
      // keys are all-or-nothing: the turn starts slow (~27 deg/s, a tap is a small correction) and builds to ~64 deg/s over ~0.9 s held;
      // the touch stick is proportional
      const sd = Math.abs(I.side) > 0.3 ? Math.sign(I.side) : 0; S.turnHold = sd && sd === S.turnSgn ? (S.turnHold || 0) + dt : 0; S.turnSgn = sd;
      const tk = S.touch ? 0.48 : 0.15 + 0.2 * sat(S.turnHold / 0.9);
      c.vx = sh * fT; c.vz = ch * fT; c.h = wrap(S.h - I.side * tk);
      if (Math.abs(I.side) > 0.3) S.turnUsed = (S.turnUsed || 0) + Math.abs(S.yawV) * dt;
      S.yawBrake = Math.abs(I.side) < 0.1;   // let go of the turn: the nose stops crisply (flight() brakes the yaw 2.5x harder)
    } else { const rT = I.side * FM.vside; c.vx = sh * fT - ch * rT; c.vz = ch * fT + sh * rT; c.h = S.cam.yaw; }
    c.vs = I.up > 0.05 ? I.up * FM.vup : I.up < -0.05 ? I.up * FM.vdown : null;
    if (c.vs !== null) S.upT = S.time;
    // the auto-land: Space (or E / LAND again) cancels it; on the turn scheme the stick only nudges it (a novice keeps steering while it
    // lands), on ace any stick input takes the controls back
    if (S.autoLand) { if (I.up > 0.1 || (LV.scheme !== 'turn' && (Math.abs(I.fwd) > 0.2 || Math.abs(I.side) > 0.2))) S.autoLand = null;
      else { const vx0 = c.vx, vz0 = c.vz; autoLandCtl(); if (LV.scheme === 'turn' && (I.fwd || I.side)) { c.vx += vx0 * 0.12; c.vz += vz0 * 0.12; } return; } }
    // (g5) the load's set-down (E / LAND with a drop zone as the objective): Space cancels, the stick nudges it on the turn scheme
    if (S.autoZone) { if (I.up > 0.1 || !landZone() || (LV.scheme !== 'turn' && (Math.abs(I.fwd) > 0.2 || Math.abs(I.side) > 0.2))) S.autoZone = null;
      else { const vx0 = c.vx, vz0 = c.vz, B = navB(); if (B.task !== 'deliver') { B.task = 'deliver'; B.taskT = 0; B.stage = 0; } B.taskT += dt; navCase('deliver', dt); navPost(dt, 'deliver'); if (LV.scheme === 'turn' && (I.fwd || I.side)) { c.vx += vx0 * 0.12; c.vz += vz0 * 0.12; } return; } }
    if (LV.altAuto && c.vs === null && !S.grounded && S.time - (S.upT || -99) > 3.5) { const y = autoAlt(dt); if (y !== null) c.vs = clamp((y - S.p.y) * 0.55, -7, 8); }
    if (LV.avoid && !S.grounded) pilotAvoid(dt);
    // (g5) the nose's aim assist (turn scheme): with the stick's turn let go, a hostile close to the nose pulls it on (a keyboard tap
    // that stops a few degrees off still ends on target); a turn input always wins
    // (g5) in a dogfight (no ring, hover or pad to fly) the nose also comes round to a hostile aircraft in a wider cone (relaxed ~64 deg)
    // the nose assist waits 0.8 s after the last turn input: a tap on A / D is a correction the player meant, not one to undo
    if (Math.abs(I.side) >= 0.1) S.sideT = S.time; const noseOk = S.time - (S.sideT === undefined ? -99 : S.sideT) > 0.8;
    let eA = null; if (LV.scheme === 'turn' && LV.nose > 0 && noseOk) { const tk = curTask(); if (!tk || tk.kind === 'obj') { let bk = LV.nose * 3.5; for (const e of S.air) { if (!e.alive || !e.hostile) continue; const d = hyp(e.x - S.p.x, e.z - S.p.z); if (d > 650 || d < 20) continue; const a = Math.abs(wrap(Math.atan2(e.x - S.p.x, e.z - S.p.z) - S.h)); if (a < bk) { bk = a; eA = e; } }
        // (g5) slow over the objective with a gun or a vehicle close by (not in front: it was flown over): the nose comes round to it
        if (!eA && hyp(S.v.x, S.v.z) < 14) { let bd = 330; for (const e of S.ground) { if (!e.alive || !e.hostile || e.dying) continue; const d = hyp(e.x - S.p.x, e.z - S.p.z); if (d < bd && d > 12) { bd = d; eA = e; } } } } }
    // (g5) the story's first pick (prio: the magnet truck that holds the winch) close by: the nose comes round to it even in a hover
    if (LV.scheme === 'turn' && LV.nose > 0 && noseOk && !eA) { for (const e of S.ground) { if (e.prio && e.alive && e.hostile && !e.dying && hyp(e.x - S.p.x, e.z - S.p.z) < 260) { eA = e; break; } } }
    if (LV.scheme === 'turn' && LV.nose > 0 && noseOk) { const e = eA || frontThreat(520, LV.nose, 'nose'); if (e) { const a = wrap(Math.atan2(e.x - S.p.x, e.z - S.p.z) - S.h); c.h = wrap(S.h + clamp(a * 1.5, -0.5, 0.5)); } }
    // (g5) a turn toward a hostile close to the nose stops on it (relaxed / normal): the stick's turn cannot swing past it (a novice
    // on the phone stick swung back and forth across a roof nest for minutes); held on for over a second, the turn goes on past it
    if (LV.scheme === 'turn' && LV.nose > 0 && Math.abs(I.side) >= 0.1) { if (!S.snapS || Math.sign(I.side) !== S.snapS) { S.snapS = Math.sign(I.side); S.snapT = 0; }
      const e = S.snapT < 1.0 ? frontThreat(520, LV.nose * 2, 'snap') : null; if (e) { const a = wrap(Math.atan2(e.x - S.p.x, e.z - S.p.z) - S.h), w = wrap(c.h - S.h);
        if (Math.sign(w) === Math.sign(a) && Math.abs(w) > Math.abs(a)) { c.h = wrap(S.h + a * 1.2); if (Math.abs(a) < 0.05) S.snapT += dt; } else if (Math.sign(w) !== Math.sign(a) && Math.abs(a) < 0.05) S.snapT += dt; } }
    else S.snapS = 0;
    // let go near a hover ring (relaxed): NESHER drifts back into it and holds
    // (g5) a ring close by but well below, with a roof under us holding the height up (the altitude hold never sinks into a roof):
    // drift off the roof toward the ring's column so the height can follow it down (relaxed, normal)
    if (LV.altAuto && LV.avoid > 0 && S.gateAct && !S.grounded) { const g = S.gateAct, dx = g.x - S.p.x, dz = g.z - S.p.z, dd = hyp(dx, dz);
      if (dd > 3 && dd < g.r * 3 && g.y - S.p.y < -g.r * 0.6 && (S.altUnder || -1e9) + 6 > g.y) { const k = 7 * LV.avoid; c.vx += dx / dd * k; c.vz += dz / dd * k; } }
    if (LV.holdPull && Math.abs(I.fwd) < 0.1 && Math.abs(I.side) < 0.1) { const hv = S.hoverT.find(h => !h.done) || S.padTasks.find(p => !p.done && p.need === 'hover');
      if (hv) { const dx = hv.x - S.p.x, dz = hv.z - S.p.z, d = hyp(dx, dz); if (d < hv.r * 2.5) { c.vx = clamp(dx * 0.6, -8, 8); c.vz = clamp(dz * 0.6, -8, 8); } } }
  }
  // (g5) relaxed / normal: a tower ahead slows NESHER before it hits (a fatal rotor strike is a fast one), and close to a wall the
  // stick's push into it turns into a slide along it, with a nudge away (the bot's own wall rule, softer). The pull-up warning stays.
  function pilotAvoid(dt) {
    const c = S.ctl, P = S.p, V = S.v, A = S.avo || (S.avo = { t: 0, cap: 1e9, walls: [] }), R = FM_R(), sp = hyp(V.x, V.z);
    A.t -= dt; if (A.t <= 0) { A.t = 0.15; A.cap = 1e9; A.walls.length = 0;
      if (sp > 4) { const ux = V.x / sp, uz = V.z / sp, ts = [0.5, 1.1, 1.9, 2.8], caps = [10, 16, 24, 34];
        for (let i = 0; i < ts.length && A.cap > 1e8; i++) { const x = P.x + ux * sp * ts[i], z = P.z + uz * sp * ts[i], n = S.world.solids(x, z, R + 3, _sol);
          for (let j = 0; j < n; j++) { const q = _sol[j]; if (q.y1 > P.y - 1 && q.y0 < P.y + 6 && x > q.minX - R - 3 && x < q.maxX + R + 3 && z > q.minZ - R - 3 && z < q.maxZ + R + 3) { A.cap = caps[i]; break; } } } }
      const n = S.world.solids(P.x, P.z, R + 12, _sol); for (let j = 0; j < n; j++) { const q = _sol[j]; if (q.y1 > P.y - 1 && q.y0 < P.y + 6) A.walls.push(q); } }
    const k0 = LV.avoid, cs = hyp(c.vx, c.vz), cap = A.cap + (1 - k0) * 30; if (cs > cap) { c.vx *= cap / cs; c.vz *= cap / cs; }
    const lim = R + 10; for (const q of A.walls) { const qx = clamp(P.x, q.minX, q.maxX), qz = clamp(P.z, q.minZ, q.maxZ), d = hyp(P.x - qx, P.z - qz); if (d < 0.01 || d > lim) continue;
      const nx = (P.x - qx) / d, nz = (P.z - qz) / d, k = (lim - d) / lim, vn = c.vx * nx + c.vz * nz;
      if (vn < 0) { const m = Math.min(1, k * 1.6) * k0; c.vx -= vn * nx * m; c.vz -= vn * nz * m;
        // the speed taken off into the wall goes along it instead, round the side the objective is on (else the way we already slide)
        let tx = -nz, tz = nx; const tg = curTask(), sd = tg ? (tg.x - P.x) * tx + (tg.z - P.z) * tz : V.x * tx + V.z * tz; if (sd < 0) { tx = -tx; tz = -tz; }
        c.vx -= tx * vn * m * 0.8; c.vz -= tz * vn * m * 0.8; }
      c.vx += nx * k * 7 * k0; c.vz += nz * k * 7 * k0; }
  }
  // the height the altitude hold follows when the player leaves it alone: the next ring, the hover ring, the approach over a pad,
  // the set-down height of a load; never below what is under us and ahead (a roof, a ridge) with a margin. null = hold what we have.
  function autoAlt(dt) {
    const P = S.p, V = S.v, spd = hyp(V.x, V.z), L = S.sl, ly = S.slAttached ? L.len + L.hang + L.objH + 5 : 0;
    const tg = curTask(); let y = null, d = 1e9, land = false;
    if (tg) { d = hyp(tg.x - P.x, tg.z - P.z); if (tg.kind === 'gate') y = tg.y - 2; else if (tg.kind === 'hover') y = tg.y - 1.5; else if (tg.kind === 'padHover') y = tg.y + 6;
      else if (tg.kind === 'pad') { y = tg.y + (d < tg.r * 2 ? 9 : 16); land = d < tg.r * 2; } else if (tg.kind === 'zone') y = tg.y + ly + (d < 30 ? 6 : 14);
      else if (tg.kind === 'obj' && d < 800 && !S.slAttached) y = tg.y + 4; }   // (g5) a near objective point (a convoy, a nest: the marker sits ~20 m over them): its height, so they stay in the sight
    // (g5) the objective is a gun position the guns cannot see (a taller tower stands between): climb in steps until they can
    if (tg && tg.kind === 'obj' && y !== null && d < 600) { let ge = null, gd = 45; for (const e of S.ground) { if (!e.alive || !e.hostile) continue; const q = hyp(e.x - tg.x, e.z - tg.z); if (q < gd) { gd = q; ge = e; } }
      if (ge !== S.losE) { S.losE = ge; S.losNo = 0; S.losUp = 0; } if (ge) { S.losNo = losTo(ge) ? 0 : (S.losNo || 0) + dt; if (S.losNo > 2) { S.losNo = 0; S.losUp = Math.min(100, (S.losUp || 0) + 20); } y += S.losUp || 0; } }
    // (g5) no ring / pad to fly: a gun on a roof ahead is shot from above it (from below, its own roof edge eats the bullets)
    if (y === null || (tg && tg.kind === 'obj')) { const th = frontThreat(480, 0.9, 'alt'); if (th && !th.air) { y = Math.max(y === null ? -1e9 : y, th.y + 24); } }
    // (g5) a dogfight: with nothing else to fly to, the height follows the nearest hostile aircraft (a little under it, where the guns
    // reach it); a keyboard or stick pilot has no other way to get level with a helicopter 80 m above
    if (y === null) { let a = null, ad = 900; for (const e of S.air) { if (!e.alive || !e.hostile) continue; const dd = hyp(e.x - P.x, e.z - P.z); if (dd < ad) { ad = dd; a = e; } }
      // she keeps herself 15-40 m over us, so following her all the way is a climb without end: at most 45 m over where the fight began
      if (a) { if (S.airBase == null) S.airBase = P.y; y = Math.min(a.y - 3, S.airBase + (S.slAttached ? 60 : 45)); } else S.airBase = null; }   // (g5) with a load on too: the escape's escorts are fought with the POD under her
    S.altT = (S.altT || 0) - dt;
    if (S.altT <= 0) { S.altT = 0.25; const h = spd > 3 ? Math.atan2(V.x, V.z) : S.h, l = Math.max(45, spd * 3 + 25);
      S.altAhead = lineClear(P.x, P.z, P.x + Math.sin(h) * l, P.z + Math.cos(h) * l, 0); S.altUnder = groundClear(P.x, P.z, 0); S.altLook = l; }
    if (y === null) { if (!S.slAttached) return null; y = P.y; }
    // the roofs ahead only count on a long leg (> 250 m to go): near the ring / pad its own height wins and the walls are left to
    // pilotAvoid (a ring in a street between towers is flown down to, not over)
    const floor = Math.max(S.altUnder + (land ? 4 : 6) + ly, d > Math.max(250, S.altLook * 0.8) ? S.altAhead + 12 + ly : -1e9);
    // (g5) a bridge / overhang over us or just ahead: no climb into its underside (the rotor met the course's sky bridge when the
    // next ring was higher than the one under it); the climb waits until it is clear
    const cl = ceilNear(P, V), hub = (S.rig && S.rig.hubY) || 3.9; if (cl < 1e8) return Math.min(Math.max(y, floor), cl - hub - 3);
    return Math.max(y, floor);
  }
  const _ceil = [];
  function ceilNear(P, V) { let c = 1e9; const R = FM_R() + 3; for (const t of [0, 0.8, 1.6]) { const x = P.x + V.x * t, z = P.z + V.z * t, n = S.world.solids(x, z, R, _ceil);
    for (let i = 0; i < n; i++) { const q = _ceil[i]; if (q.y0 > P.y + 1.5 && q.y0 < P.y + 40 && x > q.minX - R && x < q.maxX + R && z > q.minZ - R && z < q.maxZ + R && q.y0 < c) c = q.y0; } } return c; }
  // the one "what now": the active ring, a hover ring, a pad, the drop zone of a hanging load, else the objective point
  const _cur = { kind: '', x: 0, y: 0, z: 0, r: 0, ref: null };
  function curTask() {
    const c = _cur; c.ref = null; const g = S.gateAct; if (g) { c.kind = 'gate'; c.x = g.x; c.y = g.y; c.z = g.z; c.r = g.r; c.ref = g; return c; }
    const hv = S.hoverT.find(h => !h.done); if (hv) { c.kind = 'hover'; c.x = hv.x; c.y = hv.y; c.z = hv.z; c.r = hv.r; c.ref = hv; return c; }
    const L = S.sl; if (S.slAttached && L.zones.length) { const z = L.zones[0]; c.kind = 'zone'; c.x = z.x; c.y = z.y; c.z = z.z; c.r = z.r; c.ref = z; return c; }
    const pd = S.padTasks.find(p => !p.done); if (pd) { c.kind = pd.need === 'land' ? 'pad' : 'padHover'; c.x = pd.x; c.y = pd.y; c.z = pd.z; c.r = pd.r; c.ref = pd; return c; }
    if (S.obj) { c.kind = 'obj'; c.x = S.obj.x; c.y = S.obj.y; c.z = S.obj.z; c.r = S.obj.r; return c; }
    return null;
  }
  F.target = () => { if (!S) return null; const c = curTask(); return c ? { kind: c.kind, x: c.x, y: c.y, z: c.z, r: c.r } : null; };
  function autoLandCtl() {
    const c = S.ctl, al = S.autoLand; let tx = al.x, tz = al.z; const dx = tx - S.p.x, dz = tz - S.p.z, d = hyp(dx, dz);
    if (d > 45) { flyTo(tx, al.y + 16, tz, { vmax: 30, k: 0.35 }); c.land = false; clearAhead(S.dtR, S.autoS); return; }   // a pad far off: fly there first (g5: E lands on the pad that is the objective)
    const sp = Math.min(14, d * 0.45); c.vx = d > 0.5 ? dx / d * sp : 0; c.vz = d > 0.5 ? dz / d * sp : 0;
    c.vs = d > 6 ? (al.y + 14 - S.p.y) * 0.6 : -Math.max(1.0, Math.min(6, S.agl * 0.45)); c.land = true;
  }
  // the landing pad that is the objective (E / LAND flies there and sets down on it, on every level)
  function landPad() { if (S.gateAct || S.hoverT.some(h => !h.done)) return null; return S.padTasks.find(p => !p.done && p.need === 'land') || null; }
  // (g5) the slung load's drop zone when it is the objective: E / LAND flies there and sets the load down (the bot's own set-down)
  function landZone() { if (S.gateAct || S.hoverT.some(h => !h.done) || !S.slAttached || S.sl.state !== 'attached') return null; return S.sl.zones[0] || null; }
  F.autoLand = function (x, z) { if (!S) return false; const y = support(x === undefined ? S.p.x : x, z === undefined ? S.p.z : z, S.p.y + 2); S.autoLand = { x: x === undefined ? S.p.x : x, z: z === undefined ? S.p.z : z, y }; return true; };

  /* ---- what holds the skids up: the terrain or the top of a collider below (roofs, decks, pads), never one above */
  const _sol = [];
  function support(x, z, yTop) {
    const W = S.world; let s = W.ground(x, z); S.supFlat = true; S.supCol = null;
    const n = W.solids(x, z, 1.2, _sol);
    for (let i = 0; i < n; i++) { const c = _sol[i]; if (c.y1 <= yTop + 0.7 && c.y1 > s && x >= c.minX - 1.2 && x <= c.maxX + 1.2 && z >= c.minZ - 1.2 && z <= c.maxZ + 1.2) { s = c.y1; S.supFlat = c.flat !== false; S.supCol = c; } }
    return s;
  }

  /* ---- the flight model */
  function engineTick(dt, I) {
    const H = S.H;
    if (S.eng === 'off') { S.rpm = Math.max(0, S.rpm - dt * 0.12);
      if (S.grounded && (I.startHeld || S.botStart)) { S.engHold += dt * fast(); if (S.engHold > 0.35) startEngine(); } else S.engHold = 0; }
    else if (S.eng === 'start') { S.engT += dt * fast(); S.rpm = sstep(1.2, FM.startT, S.engT); if (S.rpm >= 0.999) { S.rpm = 1; S.eng = 'on'; emit('engine', { on: true }); } }
    else if (S.eng === 'stop') { S.rpm = Math.max(0, S.rpm - dt * 0.09 * fast()); if (S.rpm <= 0) S.eng = 'off'; }
    else S.rpm = Math.min(1, S.rpm + dt * 0.5);
  }
  function startEngine() { if (!S || S.eng === 'on' || S.eng === 'start') return; S.eng = 'start'; S.engT = S.rpm * FM.startT; if (sfxOK('heliStart')) { try { HAudio.sfx('heliStart', { x: S.p.x, y: S.p.y + 2, z: S.p.z, duration: F.T.fast ? 1.3 : undefined }); } catch (e) {} } emit('engine', { on: 'start' }); }
  F.engine = function (on) { if (!S) return; if (on === 'instant') { S.eng = 'on'; S.rpm = 1; return; } if (on) startEngine(); else if (S.grounded) S.eng = 'stop'; };

  function flight(dt) {
    const P = S.p, V = S.v, c = S.ctl, W = S.world, Vs = scratch();
    const spd = hyp(V.x, V.z);
    // the heading follows what the camera looks at (rate-limited; slower at speed); on the skids it only turns once the disc is light
    const light = !S.grounded || S.liftK > 0.6;
    let yrT = 0; if (light && S.rpm > 0.9) { const R = lerp(FM.yawR, FM.yawRfast, sat(spd / 60)); yrT = clamp(wrap(c.h - S.h) * 3.2, -R, R); }
    const yAcc = FM.yawAcc * (S.yawBrake && LV.scheme === 'turn' && Math.abs(yrT) < Math.abs(S.yawV) ? 2.5 : 1); S.yawBrake = false;
    S.yawV += clamp(yrT - S.yawV, -yAcc * dt, yAcc * dt); const dpsi = S.yawV * dt; S.h = wrap(S.h + dpsi);
    // the tail lines the flight path up with the nose at speed (keeps the momentum, turns its direction)
    if (!S.grounded && spd > 2) { const k = FM.align * sat((spd - 4) / 22) * (S.slAttached ? 0.7 : 1), a = dpsi * k, ca = Math.cos(a), sa = Math.sin(a), vx = V.x * ca + V.z * sa, vz = -V.x * sa + V.z * ca; V.x = vx; V.z = vz; }
    const sh = Math.sin(S.h), ch = Math.cos(S.h);
    // horizontal: the wanted velocity -> an acceleration (drag compensated) -> the tilt that gives it
    let cvx = c.vx, cvz = c.vz; if (S.grounded) { const m = hyp(cvx, cvz); if (m > 4) { cvx *= 4 / m; cvz *= 4 / m; } } // on the skids: no dragging along the ground
    // a wall close ahead that the climb assist cannot clear: the wanted speed toward it bleeds off (a bump instead of a fatal strike)
    // (S.wallD: a wall straight ahead whose top the climb cannot reach in time: the wanted speed is held to what still stops short of it)
    else if (S.hand && S.wallD > 0 && F.assist > 0 && !c.land) { const cm = hyp(cvx, cvz); if (cm > 1 && (cvx * V.x + cvz * V.z) > 0) { const vc = Math.sqrt(2 * 5.5 * Math.max(0, S.wallD - 14)), tv = spd > vc ? Math.max(0, vc - 2 * (spd - vc)) : vc; if (cm > tv) { cvx *= tv / cm; cvz *= tv / cm; } } }
    const dk = FM.drag1 + FM.drag2 * spd; let ax = (cvx - V.x) * FM.kv + V.x * dk, az = (cvz - V.z) * FM.kv + V.z * dk;
    if (S.slAttached) { ax -= S.slFx * 0.8; az -= S.slFz * 0.8; }
    let amax = G9 * Math.tan(FM.tilt); const am = hyp(ax, az);
    // (g5) the climb comes first: when the disc is at full thrust and the wanted climb is not met (a heavy load at full speed), the
    // tilt gives way so the thrust lifts (before, a stick held forward with the POD on sank NESHER under a ring 60 m up)
    if (F.assist > 0 && !S.grounded && S.vNeed > G9 && S.tcapL > 0) { const amV = Math.sqrt(Math.max(0, S.tcapL * S.tcapL - S.vNeed * S.vNeed)); if (amV < amax) amax = Math.max(G9 * 0.12, amV); }
    if (am > amax) { ax *= amax / am; az *= amax / am; }
    let pitD = Math.atan2(ax * sh + az * ch, G9), rolD = Math.atan2(-(ax * ch - az * sh), G9);
    // a coordinated bank into the turn at speed (looks right; the alignment above does the turning)
    rolD += clamp(Math.atan2(-S.yawV * spd * 0.85, G9) * 0.9, -FM.bankMax, FM.bankMax) * sat(spd / 15);
    if (S.grounded) { if (S.liftK < 0.9) { pitD = 0; rolD = 0; } else { pitD *= 0.3; rolD *= 0.3; } } // a skid take-off stays nearly level
    // gusts (low-frequency, stronger high up and between towers)
    S.gT += dt; const gk = (0.25 + 0.6 * sat(S.agl / 120)) * (S.o.wind === undefined ? 1 : S.o.wind) * (S.grounded ? 0 : 1);
    const gx = (Math.sin(S.gT * 0.71 + 1.3) + Math.sin(S.gT * 1.93) * 0.5) * gk, gz = (Math.sin(S.gT * 0.53 + 4.1) + Math.sin(S.gT * 2.31 + 2) * 0.5) * gk, gy = Math.sin(S.gT * 1.37 + 0.6) * gk * 0.6;
    // the tilt follows (a damped spring: weight, not a snap)
    const wk = S.grounded ? 60 : 30, zk = S.grounded ? 16 : 9.5;
    S.pitV += ((pitD - S.pit) * wk - S.pitV * zk) * dt; S.pit += S.pitV * dt; S.rolV += ((rolD - S.rol) * wk - S.rolV * zk) * dt; S.rol += S.rolV * dt;
    S.pit = clamp(S.pit, -1.1, 1.1); S.rol = clamp(S.rol, -1.25, 1.25);
    // the disc's normal
    Vs.eu.set(S.pit, S.h, S.rol, 'YXZ'); Vs.q.setFromEuler(Vs.eu); const up = Vs.a.set(0, 1, 0).applyQuaternion(Vs.q);
    // vertical: hold the altitude, or the wanted climb rate; the floor and the look-ahead assists; a soft cushion near the ground
    let vs = c.vs;
    if (S.grounded && (vs === null || vs === undefined)) { vs = hyp(c.vx, c.vz) > 3 && S.rpm > 0.95 && !c.land && !S.frozen ? 3.2 : -1.2; S.holdReset = true; } // on the skids, no collective: it sits; a stick input at full rpm lifts it off gently
    else if (vs === null || vs === undefined) { if (S.holdReset) { S.altHold = P.y; S.holdReset = false; } vs = clamp((S.altHold - P.y) * 0.9, -5, 5); } else S.holdReset = true;
    S.pull = 0;
    if (!S.grounded && F.assist > 0) {
      if (spd > 12 && S.agl < FM.floor && !c.land) vs = Math.max(vs, (FM.floor - S.agl) * 1.4);
      S.laT -= dt; if (S.laT <= 0) { S.laT = 0.1; S.ahead = 0; S.tti = 99; S.wallD = 0; if (spd > 9) { const l = spd * 2.1 + 14, R = FM_R() * 0.9, sx = -V.z / spd * R, sz = V.x / spd * R; Vs.b.set(V.x / spd, Math.min(0, V.y / spd) - 0.04, V.z / spd).normalize();
        for (let k = -1; k <= 1; k++) { Vs.c.set(P.x + sx * k, P.y + (k ? 3.6 : 1.6), P.z + sz * k); const r = W.ray(Vs.c, Vs.b, l); if (r && !(r.ny > 0.9 && S.agl < 4)) S.ahead = Math.max(S.ahead, 1 - r.t / l); }
        // the PULL UP warning looks further: a wall straight ahead within ~3.5 s (the climb above only starts nearer)
        if (spd > 15) { Vs.c.set(P.x, P.y + 2.4, P.z); const l2 = spd * 3.5 + 20, r2 = W.ray(Vs.c, Vs.b, l2); if (r2 && Math.abs(r2.ny) < 0.7) { S.tti = r2.t / spd;
          let top = r2.y; const n2 = W.solids(r2.x - r2.nx * 1.5, r2.z - r2.nz * 1.5, 1, _sol2); for (let i = 0; i < n2; i++) if (_sol2[i].y0 < r2.y + 1 && _sol2[i].y1 > top) top = _sol2[i].y1;
          if (top + 6 - P.y > 9 * S.tti) S.wallD = r2.t; } } } }
      if (S.ahead > 0) { S.pull = S.ahead; vs = Math.max(vs, 6 + 14 * S.ahead); }
    }
    if (vs < 0 && !S.grounded) vs = Math.max(vs, -Math.max(c.land ? 0.9 : 1.3, S.agl * (c.land ? 0.45 : 0.7)));
    if (P.y > S.world.bounds.ceil) vs = Math.min(vs, -2);
    // thrust: what the wanted climb needs, up to what the disc can give (rpm, ground effect, translational lift)
    const eff = 1 + 0.12 * sstep(6, 22, spd) + 0.15 * sat(1 - S.agl / (1.6 * FM_R()));
    const rk = S.rpm > 0.6 ? ((S.rpm - 0.6) / 0.4) * ((S.rpm - 0.6) / 0.4) : 0, tcap = FM.tmax * G9 * eff * rk * (0.85 + 0.15 * sat(S.hp * 2.5)); // damage costs a little power, never so much that a loaded NESHER cannot hover (no soft-lock)
    let avN = (vs - V.y) * FM.kz + G9; if (S.slAttached) avN -= S.slFy * 0.9;
    S.vNeed = avN; S.tcapL = tcap * 0.97;
    let aT = clamp(avN / Math.max(0.45, up.y), 0, tcap); if (S.dead) aT *= 0.25;
    S.torque = sat(aT / (FM.tmax * G9 * 0.82)); S.coll = sat(aT / (FM.tmax * G9)); S.liftK = sat(aT * up.y / G9);
    // integrate
    V.x += (up.x * aT - V.x * dk + gx) * dt; V.z += (up.z * aT - V.z * dk + gz) * dt; V.y += (up.y * aT - G9 - V.y * FM.dragY + gy) * dt;
    if (S.grounded && S.liftK < 0.98) { const f = Math.exp(-6 * dt); V.x *= f; V.z *= f; if (V.y < 0) V.y = 0; }
    P.x += V.x * dt; P.y += V.y * dt; P.z += V.z * dt;
    // the bounds: a soft wall that turns you back
    const B = W.bounds, m = 60; S.bnd = 0; let bx = 0, bz = 0;
    if (P.x < B.minX + m) bx = B.minX + m - P.x; else if (P.x > B.maxX - m) bx = B.maxX - m - P.x; if (P.z < B.minZ + m) bz = B.minZ + m - P.z; else if (P.z > B.maxZ - m) bz = B.maxZ - m - P.z;
    if (bx || bz) { S.bnd = 1; V.x += bx * 0.8 * dt; V.z += bz * 0.8 * dt; if (!S.bndSaid) { S.bndSaid = true; emit('bounds', {}); } } else S.bndSaid = false;
    P.x = clamp(P.x, B.minX + 5, B.maxX - 5); P.z = clamp(P.z, B.minZ + 5, B.maxZ - 5);
  }
  const FM_R = () => (S.rig && S.rig.rotorR) || DIM.nesher.rotorR;

  /* ---- the skids on what is below; landing / take-off; a hard landing hurts */
  function contact(dt) {
    const P = S.p, V = S.v, sup = support(P.x, P.z, P.y); S.supY = sup; S.agl = Math.max(0, P.y - sup); S.gnd = S.world.ground(P.x, P.z);
    if (P.y <= sup) {
      const vin = -V.y, vh = hyp(V.x, V.z);
      if (!S.grounded && !S.dead) {
        if (vin > LV.land[0] || vh > LV.land[1]) { P.y = sup; crash('ground'); return; }   // fatal sink / slide (g5: by level; ace 14 / 30)
        if (vin > 5 || vh > 13) { damage((vin - 5) * 0.045 + Math.max(0, vh - 13) * 0.02, 'ground', P.x, P.y, P.z); V.y = vin * 0.25; trauma(0.5); if (S.fx) S.fx.burst('spark', P.x, sup + 0.1, P.z, { n: 10, speed: 6, life: 0.4, size: 0.3 }); }
        else if (vin > 2.5) trauma(0.15);
        if (!S.supFlat && !S.dead) { // not a place to land: slide off
          V.x += (rnd() - 0.5) * 4; V.z += (rnd() - 0.5) * 4; if (S.time - S.notFlatT > 3) { S.notFlatT = S.time; hudWarn('fl_notflat', 1.6); } }
      }
      P.y = sup; if (V.y < 0) V.y = 0; S.grounded = true;
    } else if (P.y > sup + 0.05) S.grounded = false;
    if (S.grounded) {
      S.gndT += dt; S.airT = 0;
      if (!S.landed && S.gndT > 0.35 && hyp(V.x, V.z) < 3.5 && !S.dead) { S.landed = true; S.autoLand = null; const pd = padAt(P.x, P.y, P.z); S.landPad = pd ? pd.id : null;
        emit('land', { pad: S.landPad, x: P.x, y: P.y, z: P.z, flat: S.supFlat }); if (S.everAir) say(S.crew.pilot ? S.crew.pilot.id : 'ido', pick('fl_p_land'), { bark: true }); }
    } else { S.gndT = 0; S.airT += dt; if (S.landed && S.agl > 2.5) { S.landed = false; S.everAir = true; S.altHold = P.y; emit('takeoff', { x: P.x, y: P.y, z: P.z, pad: S.landPad }); if (S.time - (S.liftSayT || -99) > 30) { S.liftSayT = S.time; say(pilotId(), pick('fl_b_lift'), { bark: true }); } } }
  }
  // the pads of the world (+ the task pads) under a point
  function padAt(x, y, z) {
    let best = null; for (const p of S.world.pads || []) { if (Math.abs(p.y - y) < 3 && hyp(p.x - x, p.z - z) < (p.r || 12)) best = p; }
    for (const p of S.padTasks) if (!p.done && Math.abs(p.y - y) < 3 && hyp(p.x - x, p.z - z) < p.r) best = p; return best;
  }

  /* ---- buildings: the fuselage (four circles along it) and the rotor disc against every collider near; a hard hit is fatal */
  const _sol2 = [];
  const BODY = [[3.6, 1.35], [0.6, 1.6], [-3.3, 0.95], [-7.0, 0.85]];
  function collide(dt) {
    const P = S.p, V = S.v, W = S.world, R = FM_R(), hub = (S.rig && S.rig.hubY) || 3.9, sh = Math.sin(S.h), ch = Math.cos(S.h);
    const n = W.solids(P.x, P.z, R + 2, _sol); S.rotorHit = Math.max(0, S.rotorHit - dt);
    for (let i = 0; i < n; i++) {
      const c = _sol[i]; if (c.y1 <= P.y + 0.25) continue;                         // below the skids: that is contact()
      // the rotor: a disc at the hub height
      const hy = P.y + hub; if (c.y0 < hy + 0.35 && c.y1 > hy - 0.35) { const qx = clamp(P.x, c.minX, c.maxX), qz = clamp(P.z, c.minZ, c.maxZ), dx = P.x - qx, dz = P.z - qz, d = hyp(dx, dz);
        if (d < R) { let nx, nz; if (d > 0.01) { nx = dx / d; nz = dz / d; } else { nx = -sh; nz = -ch; } const pen = R - d;
          if (c.y1 - hy < 1.2 && c.y1 < hy + 0.35 && pen > 0.5) { /* the rotor just above a roof edge: lift instead */ P.y += (c.y1 + 0.36 - hy) * 0.5; V.y = Math.max(V.y, 2); }
          else { P.x += nx * Math.min(pen, 2.5); P.z += nz * Math.min(pen, 2.5); const vn = V.x * nx + V.z * nz; if (vn < 0) { V.x -= 1.5 * vn * nx; V.z -= 1.5 * vn * nz; } rotorStrike(-vn, qx, hy, qz); } } }
      // the fuselage
      if (c.y0 < P.y + 3.2 && c.y1 > P.y + 0.25) for (const b of BODY) {
        const bx = P.x + sh * b[0], bz = P.z + ch * b[0], qx = clamp(bx, c.minX, c.maxX), qz = clamp(bz, c.minZ, c.maxZ); let dx = bx - qx, dz = bz - qz, d = hyp(dx, dz); if (d >= b[1]) continue;
        let nx, nz, pen; if (d > 0.001) { nx = dx / d; nz = dz / d; pen = b[1] - d; }
        else { const ex = [bx - c.minX, c.maxX - bx, bz - c.minZ, c.maxZ - bz], up = c.y1 - P.y; let k = 0; for (let j = 1; j < 4; j++) if (ex[j] < ex[k]) k = j;
          if (up < 1.6 && up < ex[k]) { P.y = c.y1; if (V.y < 0) V.y = 0; continue; } nx = k === 0 ? -1 : k === 1 ? 1 : 0; nz = k === 2 ? -1 : k === 3 ? 1 : 0; pen = ex[k] + b[1]; }
        P.x += nx * Math.min(pen, 3); P.z += nz * Math.min(pen, 3); const vn = V.x * nx + V.z * nz;
        if (vn < 0) { const imp = -vn; V.x -= 1.35 * vn * nx; V.z -= 1.35 * vn * nz; V.x *= 0.85; V.z *= 0.85; bump(imp, bx - nx * b[1], P.y + 1.6, bz - nz * b[1], nx, nz); }
        break;
      }
    }
  }
  function bump(imp, x, y, z, nx, nz) {
    if (imp < 2.5 || S.time - S.bumpT < 0.25) return; S.bumpT = S.time; trauma(Math.min(1, imp / 18));
    if (S.fx) { S.fx.burst('spark', x, y, z, { n: 6 + (imp | 0), dir: [nx, 0.4, nz], spread: 0.8, speed: 9, life: 0.5, size: 0.35 }); S.fx.impact('metal', x, y, z, nx, 0, nz, 1.2); }
    sfx('heliHit', { x, y, z, intensity: Math.min(1, imp / 16) });
    if (imp > LV.wall) { crash('wall'); return; }   // (g5) a fatal wall hit by level (ace 26 m/s)
    damage(soft(Math.max(0, imp - 4) * 0.025, imp), 'wall', x, y, z);
    if (S.time - S.crashSayT > 6 && imp > 8) { S.crashSayT = S.time; say(pilotId(), pick('fl_p_crash'), { bark: true }); }
    S.stats.bumps++;
  }
  // (g5) a slow scrape or bump (under 12 m/s) cannot take the hull below the level's floor (relaxed 25 %, normal 10 %): a novice who
  // rubs a tower for a while gets sparks and a warning, not a crash. A fast hit still costs what it costs.
  function soft(k, v) { const fl = LV.scrape <= 0.3 ? 0.25 : LV.scrape < 1 ? 0.1 : 0; if (fl <= 0 || v >= 12 || !S) return k; return Math.min(k, Math.max(0, (S.hp - fl) / Math.max(1e-6, F.diff.dmg * LV.dmg * (F.T.god ? 0.02 : 1)))); }
  function rotorStrike(vn, x, y, z) {
    if (S.rotorHit > 0) return; S.rotorHit = 0.35; trauma(0.6); hudWarn('fl_blade', 1.2);
    if (S.fx) { S.fx.burst('spark', x, y, z, { n: 18, speed: 14, life: 0.5, size: 0.4 }); S.fx.burst('debris', x, y, z, { n: 6, speed: 8, life: 1.4, size: 0.5 }); }
    sfx('heliHit', { x, y, z, intensity: 1 }); damage(soft((0.06 + Math.max(0, vn - 4) * 0.03) * LV.scrape, vn), 'rotor', x, y, z); if (vn > LV.rotor) crash('rotor');
    if (S.time - S.bladeSayT > 8) { S.bladeSayT = S.time; say(pilotId(), pick('fl_p_blade'), { bark: true }); }
  }
  function damage(k, by, x, y, z) {
    if (!S || S.dead || k <= 0) return; if (F.T.god) k *= 0.02; k *= F.diff.dmg * LV.dmg;
    S.hp = Math.max(0, S.hp - k); S.hitT = S.time; S.stats.damage += k; S.lastBy = by;
    emit('damage', { hp: S.hp, by, dmg: k }); if (S.hp <= 0) crash(by || 'shot');
    else if (S.hp < 0.3 && !S.lowSaid) { S.lowSaid = true; sfx('heliAlarm', { kind: 'low' }); hudWarn('fl_low', 2.5); say(pilotId(), pick('fl_p_hard'), { bark: true }); }
  }
  function crash(why) {
    if (!S || S.dead) return; S.dead = true; S.deadT = 0; S.hp = 0; S.stats.crashes++; S.autoLand = null; S.autoZone = null; S.sl && S.sl.state === 'attached' && slingLost('crash');
    const P = S.p; sfx('heliCrash', { x: P.x, y: P.y + 2, z: P.z }); if (S.fx) S.fx.explosion(P.x, P.y + 2, P.z, { r: 9, big: true }); trauma(1);
    S.cam.cine = 2.5; emit('crash', { why, x: P.x, y: P.y, z: P.z }); hudWarn('fl_down', 4);
  }
  function trauma(k) { if (S) S.cam.trauma = Math.min(1, S.cam.trauma + k); }
  const pilotId = () => (S && S.crew.pilot && S.crew.pilot.id) || 'ido';
  function sfx(n, o) { if (!sfxOK(n)) return; try { HAudio.sfx(n, o); } catch (e) {} }

  /* ---- cameras: chase (lag, look-ahead, speed FOV, never inside a wall), cockpit (the panel works), gunner (over the door gun),
     cine (a crash / a cut: orbits the helicopter), and HFly.cam(shot | fn) for the story */
  function camTick(dt, cam) {
    const C = S.cam, P = S.p, V = S.v, I = S.inp, Vs = scratch(), W = S.world, spd = hyp(V.x, V.z, V.y), H = S.H;
    // a load on the sling (attached or pinned): the chase camera frames NESHER and the load together (C.ld eases 0..1 over ~1.5 s):
    // the pivot drops half way down to the load when looking level (all the way down to it when looking 30+ deg up: the
    // camera sinks to the load's height so both stay in frame) and 35 % toward it across, the camera pulls back by most of the
    // cable and looks a little further down when level (the reticle is still the screen centre: the aim is unchanged)
    const L_ = S.sl, ldOn = !!(L_ && L_.obj && (L_.state === 'attached' || L_.state === 'pinned'));
    C.ld = C.snap ? (ldOn ? 1 : 0) : lerp(C.ld || 0, ldOn ? 1 : 0, damp(1.6, dt)); if (C.ld < 0.002 && !ldOn) C.ld = 0;
    if (!S.frozen) { C.yaw = wrap(C.yaw + I.lookX); C.pitch = clamp(C.pitch + I.lookY, -1.25, 0.75); }
    // (g5) the 'turn' scheme: the camera settles in behind the nose (the stick turns the helicopter, the view follows) and tilts
    // toward the objective, or a hostile, ahead; a look with the mouse / right-hand drag holds for ~2 s and then it eases back
    if (!S.frozen && !F.T.bot && LV.scheme === 'turn' && S.seat === 'pilot' && !(C.cine > 0) && S.time - (S.lookT === undefined ? -99 : S.lookT) > 2.2) {
      C.yaw = wrap(C.yaw + wrap(S.h - C.yaw) * damp(Math.abs(I.side) > 0.1 ? 3.4 : 2, dt));
      let tp = -0.14; const tg = curTask(), th = frontThreat(650, 0.6) || frontAir(700, 1);
      const ahead = (x, z) => Math.abs(wrap(Math.atan2(x - P.x, z - P.z) - S.h)) < 0.7;
      if (th) tp = Math.atan2(th.y + (th.cy || 1) - (P.y + 5.8), Math.max(20, hyp(th.x - P.x, th.z - P.z)));
      else if (tg && ahead(tg.x, tg.z) && hyp(tg.x - P.x, tg.z - P.z) > 10) tp = Math.atan2(tg.y - P.y, hyp(tg.x - P.x, tg.z - P.z)) * 0.8;
      C.pitch = lerp(C.pitch, clamp(tp, -0.7, 0.45), damp(1.3, dt));
    }
    C.trauma = Math.max(0, C.trauma - dt * 1.4); const sk = C.trauma * C.trauma, t = S.time; C.pOff = 0;   // C.pOff: the view's pitch minus C.pitch (the bot aims with it)
    const shx = sk * (Math.sin(t * 37) * 0.5 + Math.sin(t * 61) * 0.3) * 0.04, shy = sk * (Math.sin(t * 43 + 1) * 0.5 + Math.sin(t * 71) * 0.3) * 0.04;
    let mode = C.mode; if (S.seat === 'gunner' && mode !== 'cine') mode = 'gunner'; if (C.cine > 0) { C.cine -= dt; mode = 'cine'; }
    const vf = W.view || { near: 0.5, far: 9000 }; let near = Math.max(1, vf.near || 1), far = vf.far || 9000, fov = 62;
    if (S.shot) { // a scripted shot (HFly.cam)
      if (typeof S.shot === 'function') { frameOff(cam); S.shot(dt, cam); C.vis = 'shot'; setPlanes(cam, cam.near < 0.6 ? cam.near : Math.max(0.5, cam.near), far, cam.fov); return; }
      const sh_ = S.shot, e = damp(1 / Math.max(0.05, sh_.ease === undefined ? 0.6 : sh_.ease), dt);
      const lp = sh_.look && sh_.look.x !== undefined ? sh_.look : sh_.look ? { x: sh_.look[0], y: sh_.look[1], z: sh_.look[2] } : { x: P.x, y: P.y + 2, z: P.z };
      Vs.b.set(sh_.pos[0], sh_.pos[1], sh_.pos[2]); if (C.shotSnap) { cam.position.copy(Vs.b); C.shotSnap = false; } else cam.position.lerp(Vs.b, e); cam.lookAt(lp.x, lp.y, lp.z); setPlanes(cam, near, far, sh_.fov || 50); C.vis = 'shot'; frameOff(cam); return;
    }
    if (mode === 'chase') {
      let lx = 0, ly = 0, lz = 0, lD = 0;
      if (C.ld > 0 && L_ && L_.obj) { const cyL = L_.p.y - (L_.hang || 0) - (L_.objH || 2) * 0.5; ly = clamp(P.y + 3.4 - cyL, 0, 45); lx = clamp(L_.p.x - P.x, -30, 30); lz = clamp(L_.p.z - P.z, -30, 30); lD = (L_.len || 12) * 0.75 + 3; }
      const ldk = C.ld, pv = C.pitch, up = sat((pv + 0.12) / 0.62), dropK = 0.5 + 0.5 * up; C.pOff = -0.12 * ldk * (1 - up);
      const lift = LV.scheme === 'turn' && S.seat === 'pilot' ? 2.4 : 0;   // (g5) the turn scheme: NESHER sits under the reticle, not on it
      Vs.b.set(P.x + V.x * 0.28 + lx * 0.35 * ldk, P.y + 3.4 + lift + V.y * 0.1 - ly * dropK * ldk, P.z + V.z * 0.28 + lz * 0.35 * ldk);
      if (C.snap) { C.tgt.copy(Vs.b); } else C.tgt.lerp(Vs.b, damp(9, dt));
      const dist = (C.dist || 19) + spd * 0.13 + Math.max(S.slAttached ? 9 : 0, lD * ldk), cp = Math.cos(pv), dx = -Math.sin(C.yaw) * cp, dy = -Math.sin(pv), dz = -Math.cos(C.yaw) * cp;
      // keep the camera out of walls: a ray from the target back to where it wants to be
      Vs.c.set(dx, dy + 0.12, dz).normalize(); let dd = dist; const r = W.ray(C.tgt, Vs.c, dist + 1.5); if (r) dd = Math.max(3.5, r.t - 1.5);
      C.dd = C.snap ? dd : (dd < C.dd ? dd : lerp(C.dd, dd, damp(2.5, dt)));
      const cx = C.tgt.x + Vs.c.x * C.dd, cz = C.tgt.z + Vs.c.z * C.dd; let cy = C.tgt.y + Vs.c.y * C.dd; const gy = W.ground(cx, cz) + 1.2; if (cy < gy) cy = gy;
      cam.position.set(cx, cy, cz); Vs.eu.set(pv + C.pOff + shy, C.yaw + PI + shx, 0, 'YXZ'); cam.quaternion.setFromEuler(Vs.eu);
      fov = 62 + 12 * sstep(12, 70, spd) + (S.boostFov || 0); C.vis = 'chase';
    } else if (mode === 'cockpit') {
      S.rig.group.updateMatrixWorld(true); (S.rig.eye || S.rig.group).getWorldPosition(Vs.b); cam.position.copy(Vs.b);
      const rel = wrap(C.yaw - S.h); C.yaw = wrap(S.h + clamp(rel, -1.6, 1.6));
      Vs.eu.set(C.pitch * 0.8 - S.pit * 0.35 + shy, C.yaw + PI + shx, -S.rol * 0.75, 'YXZ'); cam.quaternion.setFromEuler(Vs.eu);
      near = 0.2; fov = 74; C.vis = 'cockpit';
    } else if (mode === 'gunner') {
      const g = gunnerGun(); S.rig.group.updateMatrixWorld(true);
      if (g) { g.mount.getWorldPosition(Vs.b); const s = g.side; // behind the gunner's shoulder, inside the cabin
        Vs.c.set(-s * 1.05, 0.62, -0.55); Vs.c.applyQuaternion(S.rig.group.quaternion); cam.position.copy(Vs.b).add(Vs.c); }
      Vs.eu.set(C.pitch + shy, C.yaw + PI + shx, -S.rol * 0.5, 'YXZ'); cam.quaternion.setFromEuler(Vs.eu); near = 0.3; fov = 64; C.vis = 'gunner';
    } else { // cine: a slow orbit at a distance
      C.cineA = (C.cineA || 0) + dt * 0.25; const r = 26, a = S.h + 2.2 + C.cineA; Vs.b.set(P.x + Math.sin(a) * r, P.y + 7, P.z + Math.cos(a) * r); const gy = W.ground(Vs.b.x, Vs.b.z) + 2; if (Vs.b.y < gy) Vs.b.y = gy;
      // keep the orbit out of the tower it crashed into: a ray from the helicopter out to the orbit point (flyqa)
      Vs.e.set(P.x, P.y + 2.5, P.z); Vs.f.copy(Vs.b).sub(Vs.e); const cl = Vs.f.length(); if (cl > 0.1) { Vs.f.divideScalar(cl); const rc = W.ray(Vs.e, Vs.f, cl + 1.5); if (rc) Vs.b.copy(Vs.e).addScaledVector(Vs.f, Math.max(3.5, rc.t - 1.5)); }
      cam.position.lerp(Vs.b, C.snap ? 1 : damp(3, dt)); cam.lookAt(P.x, P.y + 2.5, P.z); fov = 50; C.vis = 'cine';
    }
    C.snap = false;
    C.fov = C.fovS === undefined ? fov : lerp(C.fov, fov, damp(3, dt)); C.fovS = 1; setPlanes(cam, near, far, C.fov);
    frameTick(dt, cam, C.vis === 'chase');
  }
  /* (g10) phones: in the chase view the picture slides up or down (the lens's centre moves, the reticle moves with it, the aim is
     unchanged: it is still the camera's axis) so the whole helicopter sits between the read-outs / lesson tip above it and the
     subtitle band, buttons and stick below it. Desktop, the other views and F.T.frameV17 keep V17's centred framing. */
  const FR = { f: 0, rig: null, box: null, t: 9, obs: [], cr: null, s: 1, snap: false, rdy: null, hx: [0.4, 0.6], seen: 0 };
  F.T.frameV17 = false;
  const FR_SEL = '#lk-ui .lk-sub.on, #fl-ui .fl-sub.on, #sk-ui .sk-tip.on, #hhud .hh-obj, #hhud .hh-pause, #fl-ui .fl-stick, #fl-ui .fl-b, #fl-ui .fl-top, #fl-ui .fl-hdg, #fl-ui .fl-tape';
  function frameBox() { // points on the helicopter's own parts in the group's space (the bullet pool, lamps and effects are left out); the rotor as a ring of its full reach
    const r = S.rig; if (!r || !r.group) return null; r.group.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(r.group.matrixWorld).invert(), v = new THREE.Vector3(), pts = [], rot = [];
    for (const p of [r.body, r.glass, r.detail, r.livery, r.tail, r.chin, r.doors && r.doors.L, r.doors && r.doors.R, r.rotor]) {
      if (!p || !p.traverse) continue; const isR = p === r.rotor;
      p.traverse(o => { if (!o.isMesh || !o.geometry || !o.geometry.attributes.position || (o.userData && o.userData.rlSkip)) return; const pa = o.geometry.attributes.position, st = Math.max(1, Math.floor(pa.count / 40));
        for (let i = 0; i < pa.count; i += st) { v.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv); (isR ? rot : pts).push(v.clone()); } });
    }
    if (rot.length) { let cx = 0, cy = 0, cz = 0; for (const q of rot) { cx += q.x; cy += q.y; cz += q.z; } cx /= rot.length; cy /= rot.length; cz /= rot.length; let rr = 0; for (const q of rot) rr = Math.max(rr, Math.hypot(q.x - cx, q.z - cz));
      for (let i = 0; i < 16; i++) pts.push(new THREE.Vector3(cx + Math.sin(i * PI / 8) * rr, cy, cz + Math.cos(i * PI / 8) * rr)); }
    if (pts.length > 400) { const k = pts.length / 400, o = []; for (let i = 0; i < 400; i++) o.push(pts[Math.floor(i * k)]); return o; }
    return pts.length ? pts : null;
  }
  function frameDom(px) { const v = Math.round(px * 10) / 10; if (v === FR.rdy || !HUD.el) return; FR.rdy = v; HUD.el.style.setProperty('--rdy', v + 'px'); }
  function frameOff(cam) { if (FR.f !== 0 || (cam && cam.view && cam.view.enabled)) { FR.f = 0; if (cam) cam.clearViewOffset(); } frameDom(0); F.frameNdcY = 0; }
  function frameObs(cv) { // what the helicopter must stay clear of, as fractions of the picture (left, top, right, bottom)
    const cr = cv.getBoundingClientRect(), st = S.H.stage || document.getElementById('stage'); FR.cr = cr; FR.s = st ? st.getBoundingClientRect().height / 720 : 1; FR.obs = [];
    if (cr.width < 2 || cr.height < 2) return; const W_ = cr.width, H_ = cr.height;
    for (const el of document.querySelectorAll(FR_SEL)) { const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue; const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity < 0.05) continue;
      FR.obs.push([(r.left - cr.left) / W_, (r.top - cr.top) / H_, (r.right - cr.left) / W_, (r.bottom - cr.top) / H_]); }
    // the band a two-line subtitle with a portrait takes, kept free even between lines (so the helicopter does not jump when one starts)
    if (st) { const sr = st.getBoundingClientRect(), k = sr.height / 720; FR.obs.push([(sr.left + 390 * k - cr.left) / W_, (sr.top + 505 * k - cr.top) / H_, (sr.left + 890 * k - cr.left) / W_, (sr.top + 700 * k - cr.top) / H_]); }
  }
  function frameTick(dt, cam, on) {
    const H = S.H, st = H.stage || document.getElementById('stage'), cv = H.renderer && H.renderer.domElement;
    if (!on || F.T.frameV17 || !S.touch || !st || !cv || !st.classList.contains('compact')) { frameOff(cam); return; }
    if (FR.rig !== S.rig) { FR.rig = S.rig; FR.box = frameBox(); } const B = FR.box; if (!B) { frameOff(cam); return; }
    FR.t += dt; if (FR.t > 0.3 || FR.snap || !FR.cr) { FR.t = 0; frameObs(cv); }
    const Vs = scratch(), M = S.rig.group.matrixWorld; let yt = 9, yb = -9, xl = 9, xr = -9, n = 0;
    for (const q of B) { Vs.f.copy(q).applyMatrix4(M).project(cam); if (Vs.f.z > 1) continue; n++;
      const fy = (1 - Vs.f.y) / 2 + FR.f, fx = (1 + Vs.f.x) / 2; if (fy < yt) yt = fy; if (fy > yb) yb = fy; if (fx < xl) xl = fx; if (fx > xr) xr = fx; }   // fy: as if unshifted
    let tgt = 0;
    if (n >= 8) {
      let top = 0, bot = 1; const mx = 0.01;
      for (const o of FR.obs) { if (o[2] < xl - mx || o[0] > xr + mx) continue;   // above the middle: the heli stays under it; below: over it
        if (o[1] + o[3] < 1) top = Math.max(top, o[3]); else bot = Math.min(bot, o[1]); }
      // a read-out that was there a moment ago still counts for a few seconds (a tip comes and goes: the picture does not chase it)
      FR.topS = Math.max(top, (FR.topS || 0) - 0.04 * dt); FR.botS = Math.min(bot, (FR.botS === undefined ? 1 : FR.botS) + 0.04 * dt); top = FR.topS; bot = FR.botS;
      const m = 10 / Math.max(200, FR.cr.height); let lo = yb - (bot - m), hi = yt - (top + m);   // the shift f keeps the box inside when lo <= f <= hi
      if (lo > hi) lo = hi = (lo + hi) / 2;
      // the nearest hostile within 900 m that is in view unshifted stays in view
      let best = 900, ey = null; const P = S.p; forEnts(e => { if (!e.alive || !e.hostile) return; const d = hyp(e.x - P.x, e.y - P.y, e.z - P.z); if (d >= best) return; Vs.e.set(e.x, e.y + (e.cy || 1), e.z).project(cam);
        const fy = (1 - Vs.e.y) / 2 + FR.f; if (Vs.e.z > 1 || Math.abs(Vs.e.x) > 0.98 || fy < 0.02 || fy > 0.98) return; best = d; ey = fy; });
      if (ey !== null) { const eLo = ey - 0.95, eHi = ey - 0.05; if (eLo > hi) lo = hi = eLo; else if (eHi < lo) lo = hi = eHi; else { lo = Math.max(lo, eLo); hi = Math.min(hi, eHi); } }
      tgt = clamp(clamp(0, lo, hi), -0.24, 0.4);
      FR.last = { yt, yb, xl, xr, top, bot, lo, hi, ey };
    }
    FR.f = FR.snap ? tgt : lerp(FR.f, tgt, damp(3, dt)); FR.snap = false; if (Math.abs(FR.f) < 1e-4) FR.f = 0;
    const w = cv.width, h = cv.height; if (FR.f === 0) { if (cam.view && cam.view.enabled) cam.clearViewOffset(); } else cam.setViewOffset(w, h, 0, FR.f * h, w, h);
    F.frameNdcY = 2 * FR.f; frameDom(FR.cr ? FR.f * FR.cr.height / FR.s : 0);
  }
  F.frameDbg = () => ({ f: FR.f, obs: FR.obs, last: FR.last, box: FR.box && FR.box.length });
  F.reframe = () => { const cam = S && S.H && S.H.camera; if (!cam) return; FR.snap = true; frameTick(0, cam, S.cam && S.cam.vis === 'chase'); cam.updateMatrixWorld(); };
  function setPlanes(cam, near, far, fov) { if (cam.near !== near || cam.far !== far || Math.abs(cam.fov - fov) > 0.01) { cam.near = near; cam.far = far; cam.fov = fov; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); }
  function gunnerGun() { const g = S.rig && S.rig.guns; if (!g) return null; return g[S.gSide] || g.L || null; }

  /* ======================================================================= weapons: the minigun (chin / door), rockets, flares, missiles, the AI gunner */
  const WP = { rate: 22, dmg: 9, spread: 0.011, heatUp: 0.27, heatDown: 0.34, spinUp: 0.45, rkN: 14, rkCd: 0.15, rkReload: 6, rkSpeed: 120, rkAcc: 160, rkMax: 300, rkDmg: 220, rkR: 10,
    flN: 3, flRe: 9, msTurn: 1.15, msSpeed: 150, chinYaw: 1.75, chinUp: 0.2, chinDown: 1.25, doorYaw: 1.95, doorUp: 0.38, doorDown: 1.32 };
  F.WP = WP;
  /* ---- the aim: what the reticle (the screen centre) is on. S.aim = { x, y, z, d, ent, fig } */
  function aimTick() {
    const cam = S.H.camera, Vs = scratch(), A = S.aim; cam.getWorldDirection(Vs.d); Vs.e.copy(cam.position);
    let best = 2400; A.ent = null; A.fig = null; const r = S.world.ray(Vs.e, Vs.d, best); if (r) best = r.t;
    const h = rayEnts(Vs.e.x, Vs.e.y, Vs.e.z, Vs.d.x, Vs.d.y, Vs.d.z, best, 1.5); if (h) { best = h.t; A.ent = h.ent; A.fig = h.fig; }
    A.d = best; A.x = Vs.e.x + Vs.d.x * best; A.y = Vs.e.y + Vs.d.y * best; A.z = Vs.e.z + Vs.d.z * best; A.dx = Vs.d.x; A.dy = Vs.d.y; A.dz = Vs.d.z;
    // the assisted mark: on touch (or with assist), the hostile nearest the reticle within ~4 degrees
    A.near = null; if (S.touch || F.assist > 1 || LV.magnet > 0) { let bk = Math.max(LV.magnet, S.touch || F.assist > 1 ? 0.07 : 0); forEnts(e => { if (!e.alive || !e.hostile) return; const dx = e.x - Vs.e.x, dy = e.y + (e.cy || 1) - Vs.e.y, dz = e.z - Vs.e.z, d = hyp(dx, dy, dz); if (d > 1500) return; const k = 1 - (dx * Vs.d.x + dy * Vs.d.y + dz * Vs.d.z) / d; if (k < bk * bk / 2) { bk = Math.sqrt(k * 2); A.near = e; } }); }
  }
  const _hit = { t: 0, ent: null, fig: null };
  // the nearest entity sphere along a ray (pad = extra radius: aim assist)
  function rayEnts(ox, oy, oz, dx, dy, dz, max, pad, by) {
    let best = max, ent = null, fig = null;
    const test = (e, x, y, z, r, f) => { const px = x - ox, py = y - oy, pz = z - oz, tc = px * dx + py * dy + pz * dz; if (tc < 0 || tc - r > best) return; const d2 = px * px + py * py + pz * pz - tc * tc, rr = (r + pad) * (r + pad); if (d2 > rr) return; const t = tc - Math.sqrt(Math.max(0, rr - d2)); if (t < best && t > 0) { best = t; ent = e; fig = f; } };
    for (const e of S.air) if (e.alive && e !== by) test(e, e.x, e.y + e.cy, e.z, e.r, null);
    for (const e of S.ground) { if (!e.alive || e === by) continue; if (e.figs) { for (const f of e.figs) if (f.alive) test(e, f.x, f.y + 1.1, f.z, 0.9, f); } else test(e, e.x, e.y + e.cy, e.z, e.r, null); }
    for (const e of S.friends) if (e.alive && e.solid) test(e, e.x, e.y + e.cy, e.z, e.r, null);
    if (!ent) return null; _hit.t = best; _hit.ent = ent; _hit.fig = fig; return _hit;
  }
  function forEnts(fn) { for (const e of S.air) fn(e); for (const e of S.ground) fn(e); }

  // (g5) the gun fires by itself while the reticle rests on a hostile in reach (relaxed: every input; normal: touch), not when hot
  function autoFire(g) { const m = LV.autoFire; if (m === 'none' || (m === 'touch' && !S.touch)) return false; const e = S.aim.near || (S.aim.ent && S.aim.ent.hostile && S.aim.ent.alive ? S.aim.ent : null); if (!e || !e.alive || !e.hostile) return false;
    if (hyp(e.x - S.p.x, e.y - S.p.y, e.z - S.p.z) > 650) return false; return !g.over && (g.heat < 0.85 || g.firing); }
  /* ---- the minigun: a spin-up, a dense tracer stream, heat */
  function gunTick(dt, g, want, aimX, aimY, aimZ, isPlayer) {
    const Vs = scratch(); g.spin = clamp(g.spin + (want && !g.over ? dt / WP.spinUp : -dt / 0.9), 0, 1);
    const firing = want && !g.over && g.spin >= 1; g.firing = firing;
    g.heat = clamp(g.heat + (firing ? dt * WP.heatUp * (isPlayer ? 1 : 0.75) : -dt * WP.heatDown), 0, 1.05);
    if (g.heat >= 1 && !g.over) { g.over = true; if (isPlayer) { hudWarn('fl_hot', 1.5); } if (S.crew.gunner) gunnerSay('fl_g_hot', 10); }
    if (g.over && g.heat < 0.3) g.over = false;
    if (g.rig) g.rig.spin = g.spin;
    if (!firing) { g.acc = 0; return; }
    g.acc += dt * WP.rate;
    const mz = g.rig ? g.rig.muzzle : null; if (mz) mz.getWorldPosition(Vs.e); else Vs.e.set(S.p.x, S.p.y + 1, S.p.z);
    while (g.acc >= 1) { g.acc -= 1; g.n = (g.n || 0) + 1; round(g, Vs.e.x, Vs.e.y, Vs.e.z, aimX, aimY, aimZ, isPlayer); }
  }
  function round(g, ox, oy, oz, ax, ay, az, isPlayer) {
    const Vs = scratch(), fx = S.fx; let dx = ax - ox, dy = ay - oy, dz = az - oz; const l = hyp(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
    const sp = WP.spread * (isPlayer ? 1 : 2.4); dx += rs() * sp; dy += rs() * sp; dz += rs() * sp; const l2 = hyp(dx, dy, dz); dx /= l2; dy /= l2; dz /= l2;
    let best = 1700, mat = null, nx = 0, ny = 1, nz = 0; Vs.f.set(ox, oy, oz); Vs.b.set(dx, dy, dz); const r = S.world.ray(Vs.f, Vs.b, best); if (r) { best = r.t; mat = r.mat; nx = r.nx; ny = r.ny; nz = r.nz; }
    const h = rayEnts(ox, oy, oz, dx, dy, dz, best, isPlayer ? 0.6 : 0.2); S.stats.shots += isPlayer ? 1 : 0;
    const hx = ox + dx * best, hy = oy + dy * best, hz = oz + dz * best;
    // (g7) a building between the gun and the marked hostile eats the stream: after ~3 s of it the HUD says so (a novice holding the
    // height by hand, under the climb the level would make, fired into the roof in front of a nest for minutes with nothing said)
    if (isPlayer) { const e = S.aim.near; if (h) S.blkN = 0; else if (mat && e && !e.air && best < hyp(e.x - ox, e.y + (e.cy || 1) - oy, e.z - oz) - 6) { S.blkN = (S.blkN || 0) + 1; if (S.blkN >= 66 && S.time - (S.blkT || -99) > 4) { S.blkT = S.time; S.blkN = 0; hudWarn('fl_block', 2.5); } } }
    if (h) { const e = h.ent, f = h.fig; if (isPlayer) S.stats.hits++; hurtEnt(e, WP.dmg * (isPlayer ? 1 : 0.8) * (e.kind === 'nest' ? 1.2 : 1), isPlayer ? 'player' : 'gunner', f, hx, hy, hz); if (fx && (g.n % 3 === 0)) fx.impact(e.air || e.veh ? 'metal' : 'body', hx, hy, hz, -dx, -dy, -dz, 0.8); if (isPlayer) S.hud.hitM = 0.12; }
    // (g5) relaxed / normal: rounds that strike the roof edge / sandbags right in front of a ground position still wear it down
    // (a novice hovering a little low over a roof nest poured fire into its parapet for minutes and never scored)
    if (!h && mat && LV.magnet > 0 && (isPlayer || g === S.gunA || g === S.gunG)) { const rr = LV.magnet > 0.1 ? 4.5 : 3; let ce = null, cd = rr; for (const e of S.ground) { if (!e.alive || !e.hostile || e.figs) continue; const d = hyp(hx - e.x, hy - e.y - (e.cy || 1), hz - e.z); if (d < cd) { cd = d; ce = e; } }
      if (ce) hurtEnt(ce, WP.dmg * 0.6 * (isPlayer ? 1 : 0.8), isPlayer ? 'player' : 'gunner', null, hx, hy, hz); }
    else if (mat && fx) { if (g.n % 3 === 0) fx.impact(mat, hx, hy, hz, nx, ny, nz, 1); else if (g.n % 3 === 1) fx.burst(mat === 'water' ? 'water' : 'dust', hx, hy, hz, { n: 1, dir: [nx, ny, nz], speed: 3, size: mat === 'water' ? 1.4 : 0.9, life: 0.6 }); }
    if (fx && g.n % 2 === 0) fx.tracer(ox, oy, oz, hx, hy, hz, { color: isPlayer ? '#ffcf7a' : '#ffc06a', speed: 900, width: 0.07 });
    if (fx && g.n % 4 === 0) { fx.flash(ox, oy, oz, { color: '#ffb35a', power: 0.7, life: 0.05 }); if (g.rig && g.rig !== S.rig.chin) fx.burst('shell', ox - dx * 0.6, oy - 0.2, oz - dz * 0.6, { n: 1, speed: 2.5, size: 0.04, life: 1.2 }); }
  }
  function aimGunRig(gr, ax, ay, az, dt, yawL, upL, downL, rate) {
    // the gun's yaw / pitch pivots toward a world point, inside its limits; returns how far off the point the limit leaves it (rad)
    const Vs = scratch(); gr.mount.updateMatrixWorld(true); Vs.m.copy(gr.mount.matrixWorld).invert(); Vs.c.set(ax, ay, az).applyMatrix4(Vs.m);
    const y0 = Math.atan2(Vs.c.x, Vs.c.z), p0 = Math.atan2(Vs.c.y, hyp(Vs.c.x, Vs.c.z)), y = clamp(y0, -yawL, yawL), p = clamp(p0, -downL, upL);
    const k = rate ? damp(rate, dt) : 1; gr.yaw.rotation.y = lerp(gr.yaw.rotation.y, y, k); gr.pitch.rotation.x = lerp(gr.pitch.rotation.x, -p, k);
    return Math.abs(y0 - y) + Math.abs(p0 - p);
  }
  // where a gun actually points (after its limits): a point 400 m along its barrel
  function gunPoint(gr, out) { const Vs = scratch(); gr.muzzle.getWorldPosition(out); gr.pitch.getWorldDirection(Vs.c); out.addScaledVector(Vs.c, 400); return out; }

  function weaponsTick(dt) {
    const I = S.inp, A = S.aim, Vs = scratch(), rig = S.rig, pg = S.gunP, gg = S.gunG;
    // the player's gun: the chin gun (pilot) or the door gun (gunner seat)
    if (S.seat === 'pilot') {
      if (rig.chin) { const off = aimGunRig(rig.chin, A.x, A.y, A.z, dt, WP.chinYaw, WP.chinUp, WP.chinDown, 14); pg.rig = rig.chin; pg.off = off; }
      const ok = !S.dead && S.rpm > 0.8 && !S.frozen, want = (I.fire || autoFire(pg)) && ok; let ax = A.x, ay = A.y, az = A.z; if (pg.off > 0.05 && rig.chin) { gunPoint(rig.chin, Vs.f); ax = Vs.f.x; ay = Vs.f.y; az = Vs.f.z; }
      if (A.near && (S.touch || LV.magnet > 0) && want) { const e = A.near; ax = e.x; ay = e.y + (e.cy || 1); az = e.z; }   // the magnet (g5: every input on relaxed / normal)
      gunTick(dt, pg, want, ax, ay, az, true);
      rocketsTick(dt, I.rocket && !S.dead && S.rpm > 0.8 && !S.frozen);
      aiGunner(dt);
    } else {
      const gr = gunnerGun(); if (gr) { const off = aimGunRig(gr, A.x, A.y, A.z, dt, WP.doorYaw, WP.doorUp, WP.doorDown, 0); gg.rig = gr; gg.off = off;
        let ax = A.x, ay = A.y, az = A.z; if (off > 0.03) { gunPoint(gr, Vs.f); ax = Vs.f.x; ay = Vs.f.y; az = Vs.f.z; }
        if (A.near && LV.magnet > 0 && (I.fire || autoFire(gg))) { const e = A.near; ax = e.x; ay = e.y + (e.cy || 1); az = e.z; }
        gunTick(dt, gg, (I.fire || autoFire(gg)) && !S.dead && !S.frozen, ax, ay, az, true); }
      if (pg.rig) gunTick(dt, pg, false, 0, 0, 0, true); rocketsTick(dt, false);
    }
    // flares
    S.fl.cd -= dt; if (S.fl.n < WP.flN) { S.fl.t += dt * fast(); if (S.fl.t >= WP.flRe) { S.fl.t = 0; S.fl.n++; } } else S.fl.t = 0;
    if (I.flare && !S.dead) flares();
    // (g5) flares by themselves when a missile has been on its way at us for LV.autoFlare s and nobody reacted
    if (LV.autoFlare > 0 && !S.dead && !S.frozen) { let m = 0; for (const p of S.projs) if (p.kind === 'missile' && p.tgtMe && p.t > m) m = p.t; if (m > LV.autoFlare && S.fl.cd <= 0) { if (S.fl.n <= 0 && F._level === 'relaxed') S.fl.n = 1; flares(); S.stats.autoFlares = (S.stats.autoFlares || 0) + 1; } }
    // the minigun's sound: one spin voice + one fire voice for the gun in use
    const g = S.seat === 'pilot' ? pg : gg, ai = S.gunA; const spin = Math.max(g.spin, ai.spin * 0.8), fire = g.firing || ai.firing;
    loopSet('mgSpin', 'minigunSpin', spin > 0.02, { x: S.p.x, y: S.p.y + 1.5, z: S.p.z, rate: spin, level: S.cam.vis === 'cockpit' ? 0.7 : 1, cabin: S.cam.vis === 'cockpit' ? 0.6 : 0 });
    loopSet('mgFire', 'minigunFire', fire, { x: S.p.x, y: S.p.y + 1.5, z: S.p.z, rate: 1, level: g.firing ? 1 : 0.75, cabin: S.cam.vis === 'cockpit' ? 0.6 : 0 });
  }
  // a looped voice that lives while `on` (HAudio.loop handles; set every frame, stopped when off)
  function loopSet(key, name, on, o) {
    let h = S.loops[key]; if (!on) { if (h) { try { h.stop(0.25); } catch (e) {} S.loops[key] = null; } return; }
    if (!window.HAudio || !HAudio.loop) return; if (h && h.set(o) === false) h = null; if (!h) { try { h = HAudio.loop(name, o); } catch (e) { h = null; } S.loops[key] = h; }
  }
  function loopsOff() { for (const k in S.loops) { const h = S.loops[k]; if (h) { try { h.stop(0.1); } catch (e) {} } S.loops[k] = null; } }

  /* ---- rockets: 14 a rack, alternate pods, a slight spread, smoke trails, splash */
  function rocketsTick(dt, want) {
    const R = S.rk; R.cd -= dt; if (R.rel > 0) { R.rel -= dt * fast(); if (R.rel <= 0) { R.n = WP.rkN; R.rel = 0; } return; }
    if (!want || R.cd > 0 || R.n <= 0) return; R.cd = WP.rkCd; R.n--; if (R.n === 0) R.rel = WP.rkReload;
    const Vs = scratch(), rig = S.rig, pod = rig.pods ? (R.side > 0 ? rig.pods.L : rig.pods.R) : null; R.side = -R.side; rig.group.updateMatrixWorld(true);
    if (pod) pod.getWorldPosition(Vs.e); else Vs.e.set(S.p.x, S.p.y + 0.8, S.p.z);
    rocketDir(Vs.d); Vs.e.addScaledVector(Vs.d, 1.0);
    const sp = 0.014; Vs.d.x += rs() * sp; Vs.d.y += rs() * sp; Vs.d.z += rs() * sp; Vs.d.normalize();
    spawnProj('rocket', Vs.e.x, Vs.e.y, Vs.e.z, Vs.d.x, Vs.d.y, Vs.d.z, WP.rkSpeed, { by: 'player', dmg: WP.rkDmg, r: WP.rkR, acc: WP.rkAcc, max: WP.rkMax, life: 5, vx: S.v.x, vy: S.v.y, vz: S.v.z });
    sfx('rocketFire', { x: Vs.e.x, y: Vs.e.y, z: Vs.e.z, intensity: 0.8 }); if (S.fx) { S.fx.flash(Vs.e.x, Vs.e.y, Vs.e.z, { color: '#ffb35a', power: 1.2, life: 0.08 }); S.fx.burst('smoke', Vs.e.x - Vs.d.x * 2, Vs.e.y, Vs.e.z - Vs.d.z * 2, { n: 3, dir: [-Vs.d.x, 0.2, -Vs.d.z], spread: 0.6, speed: 4, size: 2.2, life: 1.6, color: '#b9b4aa' }); }
    trauma(0.06); S.stats.rockets++;
  }
  // the pods are fixed forward with a small droop; within ~9 degrees of the reticle they take its point (the sight is boresighted there)
  function rocketDir(out) {
    const Vs = scratch(); Vs.eu.set(S.pit + 0.035, S.h, S.rol, 'YXZ'); Vs.q2.setFromEuler(Vs.eu); out.set(0, 0, 1).applyQuaternion(Vs.q2);
    const A = S.aim; if (A && A.d) { const dx = A.x - S.p.x, dy = A.y - S.p.y - 0.8, dz = A.z - S.p.z, l = hyp(dx, dy, dz); if (l > 20) { const c = (dx * out.x + dy * out.y + dz * out.z) / l; if (c > Math.cos(0.16)) out.set(dx / l, dy / l, dz / l); } }
    return out;
  }
  F.rocketPip = function () { if (!S) return null; const o = scratch().f; rocketDir(o); return o; };

  /* ---- projectiles: rockets (ours and theirs), guided missiles; one InstancedMesh for the bodies, the kit's fx for trails */
  function projMeshes() {
    if (S.projMesh) return S.projMesh; const T = TH;
    const g = own(new T.CylinderGeometry(0.075, 0.075, 1.4, 6, 1)); g.rotateX(PI / 2);
    const m = own(new T.MeshStandardMaterial({ color: 0x3a3c3f, roughness: 0.5, metalness: 0.6, emissive: new T.Color(0, 0, 0) }));
    const im = new T.InstancedMesh(g, m, 48); im.count = 0; im.frustumCulled = false; im.userData.rlSkip = true; S.scene.add(im);
    const gl = own(new T.PlaneGeometry(1, 1)); const gm = own(new T.SpriteMaterial({ color: 0xffd9a0, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); gm.color.setRGB(4, 2.6, 1.2);
    const sprites = []; for (let i = 0; i < 16; i++) { const s = new T.Sprite(gm); s.scale.set(2.2, 2.2, 1); s.visible = false; s.userData.rlSkip = true; S.scene.add(s); sprites.push(s); }
    S.projMesh = { im, sprites, gl }; return S.projMesh;
  }
  function spawnProj(kind, x, y, z, dx, dy, dz, speed, o) {
    if (S.projs.length >= 44) return null; const p = { kind, x, y, z, dx, dy, dz, sp: speed, vx: dx * speed + (o.vx || 0) * 0.6, vy: dy * speed + (o.vy || 0) * 0.6, vz: dz * speed + (o.vz || 0) * 0.6, acc: o.acc || 0, max: o.max || speed, life: o.life || 6, t: 0,
      by: o.by, dmg: o.dmg || 100, r: o.r || 6, trailT: 0, tgt: o.tgt || null, turn: o.turn || 0, decoy: null, loop: null, src: o.src || null, los: 0 };
    S.projs.push(p); if (kind === 'missile') { p.loop = window.HAudio && HAudio.loop ? (() => { try { return HAudio.loop('missileFly', { x, y, z, level: 1 }); } catch (e) { return null; } })() : null; } return p;
  }
  function projTick(dt) {
    const Vs = scratch(), fx = S.fx, W = S.world, pm = projMeshes(); let ni = 0, ns = 0;
    for (let i = S.projs.length - 1; i >= 0; i--) {
      const p = S.projs[i]; p.t += dt; let boom = p.t > p.life;
      if (p.kind === 'missile') missileSteer(p, dt);
      else { const sp = hyp(p.vx, p.vy, p.vz); if (sp < p.max) { const k = 1 + p.acc * dt / sp; p.vx *= k; p.vy *= k; p.vz *= k; } p.vy -= (p.kind === 'erocket' ? 2.5 : 1.2) * dt; }
      const sp = hyp(p.vx, p.vy, p.vz), step = sp * dt, dx = p.vx / sp, dy = p.vy / sp, dz = p.vz / sp; p.dx = dx; p.dy = dy; p.dz = dz;
      Vs.e.set(p.x, p.y, p.z); Vs.d.set(dx, dy, dz); let hitT = step + 0.001, hn = null; const r = W.ray(Vs.e, Vs.d, hitT); if (r) { hitT = r.t; hn = r.mat; Vs.c.set(r.nx, r.ny, r.nz); }
      // ours hit their entities; theirs hit us (a sphere round the NESHER) or a friend
      let he = null; if (p.by === 'player' || p.by === 'gunner') { const h = rayEnts(p.x, p.y, p.z, dx, dy, dz, hitT, 1.2); if (h) { hitT = h.t; he = h.ent; } else { /* proximity fuse on helicopters */ for (const e of S.air) if (e.alive) { const ex = e.x - p.x, ey = e.y + e.cy - p.y, ez = e.z - p.z; if (ex * ex + ey * ey + ez * ez < 16) { he = e; hitT = 0; break; } } } }
      else { const ex = S.p.x - p.x, ey = S.p.y + 1.8 - p.y, ez = S.p.z - p.z, tc = ex * dx + ey * dy + ez * dz, d2 = ex * ex + ey * ey + ez * ez - tc * tc, prox = p.kind === 'missile' ? 7 : 3.4; if (!S.dead && tc > -prox && tc < hitT + prox && d2 < prox * prox) { hitT = Math.max(0, Math.min(hitT, tc)); he = 'me'; } }
      p.x += dx * Math.min(hitT, step); p.y += dy * Math.min(hitT, step); p.z += dz * Math.min(hitT, step);
      if (he || hn || boom || hitT < step) boom = true;
      // the trail
      p.trailT -= dt; if (fx && p.trailT <= 0) { p.trailT = p.kind === 'missile' ? 0.022 : 0.028; fx.burst('smoke', p.x - dx * 0.8, p.y - dy * 0.8, p.z - dz * 0.8, { n: 1, speed: 0.6, size: p.kind === 'missile' ? 1.5 : 1.0, life: p.kind === 'missile' ? 2.6 : 1.4, color: '#c8c4bc', dir: [0, 1, 0], spread: 1 }); }
      if (p.loop) { try { p.loop.set({ x: p.x, y: p.y, z: p.z }); } catch (e) {} }
      if (boom) { S.projs.splice(i, 1); if (p.loop) { try { p.loop.stop(0.05); } catch (e) {} }
        const big = p.kind === 'missile' || p.kind === 'rocket'; explode(p.x, p.y, p.z, { r: p.r, dmg: p.dmg, by: p.by, big: p.kind === 'missile', direct: he, mat: hn, src: p.src, mine: p.by === 'player' || p.by === 'gunner' });
        if (p.kind === 'missile' && he !== 'me' && p.tgtMe && !S.dead) { if (S.time - S.dodgeSayT > 6) { S.dodgeSayT = S.time; say(pilotId(), pick('fl_p_dodge'), { bark: true }); } }
        void big; continue; }
      // draw
      if (ni < 48) { Vs.m.lookAt(Vs.f.set(0, 0, 0), Vs.d.set(-dx, -dy, -dz), Math.abs(dy) > 0.98 ? Vs.b.set(1, 0, 0) : Vs.b.set(0, 1, 0)); Vs.m.setPosition(p.x, p.y, p.z); pm.im.setMatrixAt(ni++, Vs.m); }
      // low: a glow (one draw call each) only for rockets within 250 m of the camera, at most 6
      if (ns < (S.q === 'low' ? 6 : pm.sprites.length) && (S.q !== 'low' || (p.x - S.H.camera.position.x) ** 2 + (p.y - S.H.camera.position.y) ** 2 + (p.z - S.H.camera.position.z) ** 2 < 250 * 250)) { const s = pm.sprites[ns++]; s.visible = true; s.position.set(p.x - dx * 0.9, p.y - dy * 0.9, p.z - dz * 0.9); const k = p.kind === 'missile' ? 3.2 : 2.2; s.scale.set(k, k, 1); }
    }
    pm.im.count = ni; pm.im.instanceMatrix.needsUpdate = true; for (let i = ns; i < pm.sprites.length; i++) if (pm.sprites[i].visible) pm.sprites[i].visible = false;
  }
  function missileSteer(p, dt) {
    // guided: toward the NESHER while it sees it; flares pull it off; behind a building it goes dumb after half a second
    let tx, ty, tz; if (p.decoy) { const d = p.decoy; d.vy -= 9.81 * 0.35 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; tx = d.x; ty = d.y; tz = d.z; }
    else if (p.tgtMe && !S.dead) { tx = S.p.x + S.v.x * 0.35; ty = S.p.y + 1.8; tz = S.p.z + S.v.z * 0.35;
      p.losT = (p.losT || 0) - dt; if (p.losT <= 0) { p.losT = 0.12; const Vs = scratch(); Vs.e.set(p.x, p.y, p.z); const dx = tx - p.x, dy = ty - p.y, dz = tz - p.z, l = hyp(dx, dy, dz); Vs.d.set(dx / l, dy / l, dz / l); const r = S.world.ray(Vs.e, Vs.d, l - 6); p.los = r ? p.los + 0.12 : 0; if (p.los > 0.5) { p.tgtMe = false; p.lost = true; } } }
    else { tx = null; }
    const sp0 = hyp(p.vx, p.vy, p.vz), sp = Math.min(p.max, sp0 + p.acc * dt);
    let dx = p.vx / sp0, dy = p.vy / sp0, dz = p.vz / sp0;
    if (tx !== null && tx !== undefined) { let wx = tx - p.x, wy = ty - p.y, wz = tz - p.z; const l = hyp(wx, wy, wz) || 1; wx /= l; wy /= l; wz /= l; const c = clamp(dx * wx + dy * wy + dz * wz, -1, 1), ang = Math.acos(c), mx = p.turn * dt;
      const k = ang > mx ? mx / ang : 1; dx += (wx - dx) * k; dy += (wy - dy) * k; dz += (wz - dz) * k; const l2 = hyp(dx, dy, dz); dx /= l2; dy /= l2; dz /= l2; }
    p.vx = dx * sp; p.vy = dy * sp; p.vz = dz * sp;
  }
  // a blast: kit fx + sound, damage with a fall-off to everything in reach (with line of sight), shakes the camera when near
  function explode(x, y, z, o) {
    const fx = S.fx, r = o.r || 6, big = !!o.big, Vs = scratch(); if (fx) fx.explosion(x, y, z, { r: r * 0.6, big, scorch: Math.abs(y - S.world.ground(x, z)) < 2 });
    sfx(big || r > 8 ? 'explBig' : 'explSmall', { x, y, z, intensity: Math.min(1, r / 12) });
    const dc = hyp(x - S.H.camera.position.x, y - S.H.camera.position.y, z - S.H.camera.position.z); if (dc < 140) trauma(Math.min(0.8, (140 - dc) / 140 * (big ? 0.9 : 0.5)));
    if (o.mine) { // ours: splash on their units
      forEnts(e => { if (!e.alive) return; if (e === o.direct) { hurtEnt(e, o.dmg, o.by, null, x, y, z); return; }
        if (e.figs) { for (const f of e.figs) if (f.alive) { const d = hyp(f.x - x, f.y + 1 - y, f.z - z); if (d < r * 1.2) hurtEnt(e, o.dmg * (1 - d / (r * 1.2)), o.by, f, x, y, z); } return; }
        const d = hyp(e.x - x, e.y + e.cy - y, e.z - z) - e.r * 0.6; if (d < r) hurtEnt(e, o.dmg * sat(1 - d / r) * (e.air ? 0.8 : 1), o.by, null, x, y, z); });
    } else { // theirs: the NESHER, the load, friends
      if (o.direct === 'me') damage(o.dmg / 1000, o.src ? o.src.kind : 'blast', x, y, z);
      else { const d = hyp(S.p.x - x, S.p.y + 1.8 - y, S.p.z - z); if (d < r * 1.4) damage(o.dmg / 1000 * sat(1 - d / (r * 1.4)) * 0.8, 'blast', x, y, z); }
      for (const f of S.friends) if (f.alive) { const d = hyp(f.x - x, f.y + f.cy - y, f.z - z); if (d < r + f.r) hurtFriend(f, o.dmg * 0.5 * sat(1 - (d - f.r) / r)); }
    }
    if (S.sl.state === 'attached' || S.sl.state === 'pinned') { const L = S.sl, d = hyp(L.p.x - x, L.p.y - y, L.p.z - z); if (d < r * 1.3 && !o.mine) slingHit(0.08 * sat(1 - d / (r * 1.3)), x, y, z); }
  }
  F.explode = (x, y, z, o) => { if (S) explode(x, y, z, Object.assign({ r: 6, dmg: 150, mine: true, by: 'script' }, o || {})); };

  /* ---- flares: a fan of burning decoys; every missile within reach may follow them, every lock breaks */
  function flares() {
    const F_ = S.fl; if (F_.n <= 0 || F_.cd > 0) return; F_.n--; F_.cd = 1.0; S.stats.flares++;
    const P = S.p, fx = S.fx, sh = Math.sin(S.h), ch = Math.cos(S.h);
    if (fx) for (const s of [1, -1]) { fx.burst('spark', P.x + ch * s * 1.4, P.y + 1.0, P.z - sh * s * 1.4, { n: 7, dir: [ch * s - sh * 0.6, -0.35, -sh * s - ch * 0.6], spread: 0.55, speed: 22, life: 2.4, size: 1.3, color: '#ffd9a0' }); fx.flash(P.x, P.y + 1, P.z, { color: '#ffd9a0', power: 2, life: 0.25 }); }
    sfx('flare', { x: P.x, y: P.y, z: P.z, intensity: 1 });
    for (const p of S.projs) if (p.kind === 'missile' && p.tgtMe && hyp(p.x - P.x, p.y - P.y, p.z - P.z) < 1300 && rnd() < 0.88) { p.tgtMe = false; p.decoy = { x: P.x - sh * 6, y: P.y, z: P.z - ch * 6, vx: S.v.x * 0.5 + rs() * 6, vy: -2, vz: S.v.z * 0.5 + rs() * 6 }; }
    for (const e of S.ground) if (e.lock > 0) { e.lock = 0; e.lockCd = 2.5; emit('lock', { on: false, by: e.id, tag: e.tag, flare: true }); }
    for (const e of S.air) if (e.lock > 0) { e.lock = 0; }
    emit('flare', { n: F_.n }); say(pilotId(), pick('fl_p_flare'), { bark: true });
  }

  /* ---- the AI gunner on the door gun while the player flies: what the pilot marks (in the arc) first, else the nearest threat */
  function aiGunner(dt) {
    const g = S.gunA, gr = gunnerGun(), gm = S.crew.gunner; if (!gr || !gm || S.dead || S.frozen || S.rpm < 0.8) { if (g.rig) gunTick(dt, g, false, 0, 0, 0, false); return; }
    g.rig = gr; g.think -= dt; const P = S.p;
    if (g.think <= 0) { g.think = 0.3; let best = null, bs = 1e9; const mk = S.aim.ent && S.aim.ent.alive && S.aim.ent.hostile ? S.aim.ent : null;
      forEnts(e => { if (!e.alive || !e.hostile) return; const dx = e.x - P.x, dz = e.z - P.z, d = hyp(dx, e.y - P.y, dz); if (d > 750) return; if (!inArc(e.x, e.y + e.cy, e.z, gr)) return; let s = d * (e.air ? 0.6 : 1) * (e.kind === 'launcher' ? 0.5 : 1) * (e.prio ? 0.3 : 1); if (e === mk) s *= 0.2; /* (g5) prio: the story's first pick (the magnet truck), for the door gunner too */ if (s < bs) { bs = s; best = e; } });
      if (best !== g.tgt) { g.tgt = best; g.burst = 0; g.aimT = 0; if (best) { const n = clockOf(best.x, best.z), key = best.air ? 'fl_g_air' : best.kind === 'launcher' ? 'fl_g_launcher' : 'fl_g_ground'; gunnerSay(key, 6, { n }); } }
      else if (!best) { let out = null; forEnts(e => { if (e.alive && e.hostile && hyp(e.x - P.x, e.z - P.z) < 500) out = e; }); if (out) gunnerSay('fl_g_arc', 18); } }
    const t = g.tgt; let want = false;
    if (t && t.alive) { const lead = hyp(t.x - P.x, t.y - P.y, t.z - P.z) / 900, ex = t.x + (t.vx || 0) * lead, ey = t.y + t.cy + (t.vy || 0) * lead, ez = t.z + (t.vz || 0) * lead;
      const jitter = 1.2 + 4 * sat(hyp(S.v.x, S.v.z) / 50), wob = Math.sin(S.time * 3.1) * jitter;
      const off = aimGunRig(gr, ex + wob, ey + Math.cos(S.time * 2.3) * jitter * 0.5, ez - wob, dt, WP.doorYaw, WP.doorUp, WP.doorDown, 6); g.aimT += dt;
      g.burst -= dt; if (g.burst <= -0.6) g.burst = 1.4 + rnd() * 0.8; want = g.burst > 0 && off < 0.08 && g.aimT > 0.45;
      if (want) { gunPoint(gr, scratch().f); } }
    else { aimGunRig(gr, P.x + Math.sin(S.h + gr.side * PI / 2) * 100, P.y - 25, P.z + Math.cos(S.h + gr.side * PI / 2) * 100, dt, WP.doorYaw, WP.doorUp, WP.doorDown, 2); }
    const f = scratch().f; gunTick(dt, g, want, want ? f.x : 0, want ? f.y : 0, want ? f.z : 0, false);
  }
  function inArc(x, y, z, gr) { const Vs = scratch(); gr.mount.updateMatrixWorld(true); Vs.m.copy(gr.mount.matrixWorld).invert(); Vs.c.set(x, y, z).applyMatrix4(Vs.m); const yaw = Math.atan2(Vs.c.x, Vs.c.z), p = Math.atan2(Vs.c.y, hyp(Vs.c.x, Vs.c.z)); return Math.abs(yaw) < WP.doorYaw - 0.05 && p < WP.doorUp && p > -WP.doorDown; }
  function clockOf(x, z) { const rel = wrap(Math.atan2(x - S.p.x, z - S.p.z) - S.h); return ((12 - Math.round(rel / (PI / 6))) % 12 + 12) % 12 || 12; }
  function gunnerSay(key, gap, p) { const gm = S.crew.gunner; if (!gm || S.time - (S.saidT[key] || -99) < gap || S.time - S.gSayT < 2.5) return; S.saidT[key] = S.time; S.gSayT = S.time; say(gm.id, pick(key, p), { bark: true }); }

  /* ======================================================================= threats: enemy helicopters, ground units, things to protect */
  const AIRK = { cobra2: { hp: 650, faction: 'cobra', speed: 62, acc: 0.32, cy: 1.5 }, gardener: { hp: 720, faction: 'gardener', speed: 64, acc: 0.36, cy: 1.6 }, director: { hp: 2600, faction: 'gardener', speed: 58, acc: 0.42, cy: 2.0 }, news: { hp: 260, faction: 'news', speed: 40, acc: 0, cy: 1.5 } };
  const GRK = { nest: { hp: 170, r: 2.2, cy: 0.9, range: 620, rate: 9, speed: 0 }, technical: { hp: 320, r: 2.8, cy: 1.2, range: 650, rate: 10, speed: 13, veh: 'pickup' }, launcher: { hp: 380, r: 3.4, cy: 1.6, range: 1150, rate: 0, speed: 8, veh: 'truck' },
    car: { hp: 150, r: 2.5, cy: 0.9, range: 420, rate: 6, speed: 16, veh: 'suv' }, bike: { hp: 70, r: 1.4, cy: 0.9, range: 380, rate: 5, speed: 21, veh: 'bike' }, squad: { hp: 40, r: 6, cy: 1.1, range: 480, rate: 7, speed: 0 } };
  const PKIND = { jackal: 'jackal', cobra: 'cobra', gardener: 'gardener' };
  let _eid = 0;
  const xyz = (a, out) => { out = out || {}; if (!a) { out.x = 0; out.y = 0; out.z = 0; out.h = 0; return out; } if (Array.isArray(a)) { out.x = a[0]; out.y = a[1]; out.z = a[2]; out.h = a[3] || 0; } else { out.x = a.x; out.y = a.y; out.z = a.z; out.h = a.h || 0; } return out; };
  function handle(e) { return e; } // entities are their own handles: { id, x, y, z, hp, alive, remove() }
  // the people on enemy positions come from a per-session pool (bounded seeds; a freed rig is reused, so a long fight makes no new
  // skeletons / bone textures and the rig cap counts only the living)
  function personRig(fac, seed, opts) {
    if (!window.HModels || !HModels.person) return null; const kind = PKIND[fac] || 'jackal', LA = HModels.LA_KINDS && HModels.LA_KINDS.indexOf(kind) >= 0, key = (LA ? kind : 'civ') + ':' + (seed % 6);
    const pool = S.rigPool || (S.rigPool = {}), list = pool[key]; if (list && list.length) { const r = list.pop(); r.group.visible = true; r.group.position.set(0, 0, 0); r.group.rotation.set(0, 0, 0); return r; }
    try { const o = Object.assign({ seed: seed % 6 }, opts || {}); if (fac === 'gardener') o.tac = true; const r = LA ? HModels.person(kind, o) : HModels.person('civ', { seed: seed % 6 }); if (r && kit()) kit().casters(r.group); if (r) r._flPool = key;
      if (r && S.q !== 'high' && r.shadow && r.shadow.parent) r.shadow.parent.remove(r.shadow);   // below high no blob shadow (a draw each; med has the shadow map, on low it is a few pixels from the air)
      return r; } catch (e) { return null; }
  }
  function freeRig(r) { if (!r || !S) return; if (r.group.parent) r.group.parent.remove(r.group); r.group.visible = false; if (r._flGun) r._flGun.visible = false; S.rigN = Math.max(0, S.rigN - 1); if (r._flPool) { const pool = S.rigPool || (S.rigPool = {}); (pool[r._flPool] || (pool[r._flPool] = [])).push(r); } }
  function freePool() { if (!S || !S.rigPool) return; for (const k in S.rigPool) for (const r of S.rigPool[k]) { try { r.group.traverse(o => { if (o.isSkinnedMesh && o.skeleton) o.skeleton.dispose(); }); } catch (e) {} } S.rigPool = {}; }
  function poseRig(r, name, k, aimP, aimY) { if (!r) return; r.aimPitch = aimP || 0; r.aimYaw = aimY || 0; try { r.setPose(name, S.time, k === undefined ? 1 : k); } catch (e) {} }

  /* ---- enemy helicopters: HFly.air({ kind, at, ai: 'hunt' | 'strafe' | 'flee' | 'boss', hp, tag, faction, path, hostile }) */
  F.air = function (o) {
    if (!S) return null; o = o || {}; const kind = AIRK[o.kind] ? o.kind : 'cobra2', K = AIRK[kind], at = xyz(o.at, {});
    const rig = F.heli(kind === 'director' ? 'gardener' : kind, { big: kind === 'director', rpm: 1, H: S.H, q: S.q });
    const e = { id: ++_eid, air: true, kind, tag: o.tag || null, faction: o.faction || K.faction, ai: o.ai || (kind === 'news' ? 'flee' : 'hunt'), hostile: o.hostile !== undefined ? !!o.hostile : kind !== 'news',
      rig, x: at.x, y: at.y, z: at.z, vx: 0, vy: 0, vz: 0, h: at.h || 0, pit: 0, rol: 0, yawV: 0, hp: (o.hp || K.hp) * F.diff.hp, maxHp: (o.hp || K.hp) * F.diff.hp, alive: true, cy: K.cy * (kind === 'director' ? 1.28 : 1), r: rig ? rig.r : 4,
      speed: o.speed || K.speed, acc: K.acc, st: 'in', stT: 0, orbA: rnd() * TAU, rad: 170 + rnd() * 90, fireT: 2 + rnd() * 2, burst: 0, tele: 0, rkT: 6 + rnd() * 4, expo: 0, avoid: 0, avT: 0, avY: 0, avS: 1, phase: 1, path: o.path || null, pi: 0,
      dying: false, fall: 0, wreck: 0, hitT: 0, lastLos: 0, losT: 0, los: false, loop: null, n: 0, lock: 0 };
    if (rig) { rig.group.position.set(e.x, e.y, e.z); rig.group.rotation.set(0, e.h, 0, 'YXZ'); S.scene.add(rig.group); }
    e.remove = () => removeEnt(e); S.air.push(e); return handle(e);
  };
  function airTick(e, dt) {
    const P = S.p, W = S.world, Vs = scratch(); e.hitT = Math.max(0, e.hitT - dt);
    if (e.dying) return airDying(e, dt);
    if (!e.alive) { if (e.wreck > 0) { e.wreck -= dt; if (S.fx && (e.n++ % 5 === 0)) S.fx.burst('fire', e.x + rs() * 2, e.y + 1, e.z + rs() * 2, { n: 1, size: 2.4, life: 0.8, speed: 2, dir: [0, 1, 0] }); if (S.fx && e.n % 9 === 0) S.fx.burst('smoke', e.x, e.y + 2, e.z, { n: 1, size: 5, life: 4, speed: 3, color: '#222', dir: [0, 1, 0] }); if (e.wreck <= 0) removeEnt(e); } return; }
    const dx = P.x - e.x, dy = P.y - e.y, dz = P.z - e.z, dist = hyp(dx, dy, dz), dh = hyp(dx, dz);
    e.losT -= dt; if (e.losT <= 0) { e.losT = 0.25; Vs.e.set(e.x, e.y + e.cy, e.z); Vs.d.set(dx, dy + 1.8 - e.cy, dz).normalize(); const r = W.ray(Vs.e, Vs.d, dist - 4); e.los = !r && !S.dead; }
    let vx = 0, vy = 0, vz = 0, faceX = null, faceZ = null, sp = e.speed, attack = false;
    const hostile = e.hostile && !S.dead && !(S.frozen && !S.o.fightFrozen);
    // the boss changes how it fights by its health
    if (e.ai === 'boss') { const k = e.hp / e.maxHp, ph = k > 0.66 ? 1 : k > 0.33 ? 2 : 3; if (ph !== e.phase) { e.phase = ph; emit('phase', { tag: e.tag, phase: ph, kind: e.kind, id: e.id }); e.st = ph === 2 ? 'in' : 'hunt'; } }
    const mode = e.ai === 'boss' ? (e.phase === 2 ? 'strafe' : 'hunt') : e.ai;
    if (!hostile && mode !== 'flee') { // idle: circle where it is
      e.orbA += dt * 0.2; vx = Math.cos(e.orbA) * 20; vz = Math.sin(e.orbA) * 20; }
    else if (mode === 'hunt') {
      const rad = e.ai === 'boss' && e.phase === 3 ? 120 : e.ai === 'boss' ? e.rad : e.rad * (LV.airRad || 1);   // (g5) relaxed / normal: the hunters circle closer (a first-timer cannot chase one 250 m out)
      if (e.brk > 0) { e.brk -= dt; const l = hyp(e.vx, e.vz) || 1; vx = e.vx / l * sp; vz = e.vz / l * sp; vy = 6; }
      else if (dh > rad + 380) { vx = dx / dh * sp; vz = dz / dh * sp; faceX = dx; faceZ = dz; }
      else { e.orbA += dt * (0.16 + 0.1 * Math.sin(S.time * 0.13 + e.id)) * (e.id % 2 ? 1 : -1); const tx = P.x + Math.sin(e.orbA) * rad, tz = P.z + Math.cos(e.orbA) * rad, ex = tx - e.x, ez = tz - e.z, el = hyp(ex, ez) || 1;
        const s = Math.min(sp, el * 0.6 + 8); vx = ex / el * s + S.v.x * 0.5; vz = ez / el * s + S.v.z * 0.5; faceX = dx; faceZ = dz; attack = dist < 560; if (dist < 70) e.brk = 2.2; }
      vy = (Math.max(P.y + 22 + 10 * Math.sin(S.time * 0.3 + e.id), 0) - e.y) * 0.6;
    } else if (mode === 'strafe') {
      e.stT += dt; if (e.st === 'in') { vx = dx / dh * sp; vz = dz / dh * sp; faceX = dx; faceZ = dz; attack = dist < 470; vy = (P.y + 15 - e.y) * 0.5; if (dh < 90) { e.st = 'out'; e.stT = 0; } }
      else if (e.st === 'out') { const l = hyp(e.vx, e.vz) || 1; vx = e.vx / l * sp; vz = e.vz / l * sp; vy = 8; if (e.stT > 4) { e.st = 'turn'; e.stT = 0; e.turnS = rnd() < 0.5 ? 1 : -1; } }
      else { const l = hyp(e.vx, e.vz) || 1, a = Math.atan2(e.vx, e.vz) + e.turnS * 0.9 * dt * 3; vx = Math.sin(a) * sp * 0.8; vz = Math.cos(a) * sp * 0.8; vy = (P.y + 30 - e.y) * 0.3; void l; if (e.stT > 3.5 || dh > 650) { e.st = 'in'; e.stT = 0; } }
    } else if (mode === 'flee') {
      if (e.path && e.path.length) { const q = e.path[e.pi % e.path.length], ex = q[0] - e.x, ey = q[1] - e.y, ez = q[2] - e.z, el = hyp(ex, ez); if (el < 40) e.pi++; vx = ex / (el || 1) * sp; vz = ez / (el || 1) * sp; vy = ey * 0.5; }
      else { vx = -dx / (dh || 1) * sp; vz = -dz / (dh || 1) * sp; vy = (P.y + 40 - e.y) * 0.3; if (dh > 900) { vx *= 0.3; vz *= 0.3; } }
      if (dh < 160) { vx += Math.sin(S.time * 1.7 + e.id) * 14; vz += Math.cos(S.time * 1.3 + e.id) * 14; }
    }
    // keep off the ground and the roofs; swerve and climb round what is ahead
    const floorY = groundClear(e.x, e.z, 22); if (e.y < floorY) vy = Math.max(vy, (floorY - e.y) * 1.6 + 4);
    e.avT -= dt; if (e.avT <= 0) { e.avT = 0.2; const l = hyp(e.vx, e.vy, e.vz); if (l > 6) { Vs.e.set(e.x, e.y + 1, e.z); Vs.d.set(e.vx / l, e.vy / l, e.vz / l); const r = W.ray(Vs.e, Vs.d, l * 2.6 + 20); if (r) { e.avoid = 1.2; e.avS = ((e.vx * r.nz - e.vz * r.nx) > 0 ? 1 : -1); } } }
    if (e.avoid > 0) { e.avoid -= dt; vy = Math.max(vy, 16); const l = hyp(vx, vz) || 1; vx += -vz / l * 18 * e.avS; vz += vx / l * 18 * e.avS; }
    // fly: a velocity command through tilt, like ours but keener
    const ax = clamp((vx - e.vx) * 1.1, -9, 9), ay = clamp((vy - e.vy) * 1.4, -7, 9), az = clamp((vz - e.vz) * 1.1, -9, 9);
    e.vx += ax * dt; e.vy += ay * dt; e.vz += az * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt;
    const spd = hyp(e.vx, e.vz); let ht = e.h; if (faceX !== null && (dist < 650 || spd < 15)) ht = Math.atan2(faceX, faceZ); else if (spd > 6) ht = Math.atan2(e.vx, e.vz);
    const yr = clamp(wrap(ht - e.h) * 2.4, -1.5, 1.5); e.yawV = lerp(e.yawV, yr, damp(4, dt)); e.h = wrap(e.h + e.yawV * dt);
    const sh = Math.sin(e.h), ch = Math.cos(e.h), af = ax * sh + az * ch, ar = -(ax * ch - az * sh);
    e.pit = lerp(e.pit, clamp(Math.atan2(af + spd * 0.02 * 9, 9.81) * 0.9, -0.5, 0.55), damp(3, dt)); e.rol = lerp(e.rol, clamp(Math.atan2(ar, 9.81) + clamp(-e.yawV * spd * 0.03, -0.7, 0.7), -0.9, 0.9), damp(3, dt));
    if (e.rig) { e.rig.group.position.set(e.x, e.y, e.z); e.rig.group.rotation.set(e.pit, e.h, e.rol, 'YXZ'); if (S.q === 'low') lowDetail(e.rig); }
    // fire: telegraphed bursts from the chin gun (accuracy ramps the longer you stay in its sights), dodgeable rocket pairs
    if (hostile && e.faction !== 'news') {
      const facing = Math.abs(wrap(Math.atan2(dx, dz) - e.h)) < 0.5; e.expo = attack && e.los && facing ? Math.min(1, e.expo + dt * 0.25) : Math.max(0, e.expo - dt * 0.4);
      e.fireT -= dt; if (e.tele > 0) { e.tele -= dt; if (e.tele <= 0) e.burst = (e.ai === 'boss' ? 1.8 : 1.3); }
      else if (e.burst > 0) { e.burst -= dt; e.rate = (e.rate || 0) + dt * 12; while (e.rate >= 1) { e.rate -= 1; airShot(e, dist); } if (e.burst <= 0) e.fireT = 1.4 + rnd() * 1.6; }
      else if (e.fireT <= 0 && attack && e.los && facing) { e.tele = 0.65; if (S.fx && e.rig && e.rig.chin) { e.rig.chin.muzzle.getWorldPosition(Vs.e); S.fx.flash(Vs.e.x, Vs.e.y, Vs.e.z, { color: '#ff5a3a', power: 0.5, life: 0.5 }); } }
      e.rkT -= dt; const rkGap = e.ai === 'boss' ? (e.phase === 1 ? 9 : 5) : 10;
      if (e.rkT <= 0 && e.los && dist > 140 && dist < 720 && facing) { e.rkT = rkGap + rnd() * 3; const n = e.ai === 'boss' && e.phase >= 2 ? 4 : 2; for (let k = 0; k < n; k++) e.rkQ = (e.rkQ || 0) + 1; e.rkGapT = 0; }
      if (e.rkQ > 0) { e.rkGapT -= dt; if (e.rkGapT <= 0) { e.rkGapT = 0.22; e.rkQ--; airRocket(e, dist); } }
    }
    // sound: the nearest two carry a rotor voice (heliRotor 'light')
    e.loopOn = e.near; if (e.near) { if (!e.loop || e.loop.set({ x: e.x, y: e.y + 2, z: e.z, rate: 1, load: 0.5 + 0.4 * sat(spd / 50), kind: e.kind === 'director' ? 'heavy' : 'light' }) === false) { e.loop = null; if (window.HAudio && HAudio.loop) { try { e.loop = HAudio.loop('heliRotor', { x: e.x, y: e.y + 2, z: e.z, rate: 1, load: 0.6, kind: e.kind === 'director' ? 'heavy' : 'light', level: 1 }); } catch (er) {} } } }
    else if (e.loop) { try { e.loop.stop(0.4); } catch (er) {} e.loop = null; }
  }
  // a point inside a collider (a unit placed inside a building cannot see out of it)
  function inSolid(x, y, z) { const n = S.world.solids(x, z, 0.1, _sol); for (let i = 0; i < n; i++) { const c = _sol[i]; if (y > c.y0 && y < c.y1 && x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ) return true; } return false; }
  // the highest of the terrain and the roofs under a point, plus a margin
  function groundClear(x, z, m) { let y = S.world.ground(x, z); const n = S.world.solids(x, z, 14, _sol); for (let i = 0; i < n; i++) if (_sol[i].y1 > y) y = _sol[i].y1; return y + m; }
  function airShot(e, dist) {
    const P = S.p, Vs = scratch(); if (e.rig && e.rig.chin) e.rig.chin.muzzle.getWorldPosition(Vs.e); else Vs.e.set(e.x, e.y + 0.6, e.z + 2);
    const spd = hyp(S.v.x, S.v.z, S.v.y), p = (e.acc + 0.38 * e.expo) * sat(1.25 - dist / 700) * (1 - 0.55 * sat(spd / 55)) * F.diff.acc * LV.acc * (S.cam.vis === 'cockpit' ? 0.9 : 1);
    const hit = rnd() < p, mx = hit ? rs() * 1.2 : rs() * 9, my = hit ? 1.6 + rs() * 0.6 : rs() * 6, mz = hit ? rs() * 1.2 : rs() * 9;
    if (S.fx) { S.fx.tracer(Vs.e.x, Vs.e.y, Vs.e.z, P.x + mx, P.y + my, P.z + mz, { color: '#ff9a4a', speed: 700, width: 0.08 }); if ((e.n++ & 3) === 0) S.fx.flash(Vs.e.x, Vs.e.y, Vs.e.z, { color: '#ffb35a', power: 0.6, life: 0.05 }); }
    if ((e.n & 7) === 0) sfx('gunMounted', { x: Vs.e.x, y: Vs.e.y, z: Vs.e.z, intensity: 0.7 });
    if (hit) { damage(0.0048 * (e.ai === 'boss' ? 1.4 : 1), e.kind, P.x, P.y, P.z); hitFrom(e.x, e.z); if (S.fx && (e.n & 1)) S.fx.impact('metal', P.x + mx, P.y + my, P.z + mz, -S.v.x * 0.01, 1, 0, 0.7); }
    else if (hyp(mx, my - 1.5, mz) < 6 && S.time - S.whizT > 0.4) { S.whizT = S.time; sfx('bulletWhiz', { x: P.x + mx, y: P.y + my, z: P.z + mz }); }
  }
  function airRocket(e, dist) {
    const P = S.p, Vs = scratch(), pod = e.rig && e.rig.pods ? ((e.rkQ & 1) ? e.rig.pods.L : e.rig.pods.R) : null; if (pod) pod.getWorldPosition(Vs.e); else Vs.e.set(e.x, e.y + 0.5, e.z);
    const t = dist / 150, sp_ = 5 / Math.max(0.4, LV.acc), tx = P.x + S.v.x * t * 0.7 + rs() * sp_, ty = P.y + 1.8 + S.v.y * t * 0.5, tz = P.z + S.v.z * t * 0.7 + rs() * sp_; Vs.d.set(tx - Vs.e.x, ty - Vs.e.y, tz - Vs.e.z).normalize();
    spawnProj('erocket', Vs.e.x, Vs.e.y, Vs.e.z, Vs.d.x, Vs.d.y, Vs.d.z, 120, { by: 'enemy', dmg: 120, r: 7, acc: 40, max: 160, life: 7, src: e });
    sfx('rocketFire', { x: Vs.e.x, y: Vs.e.y, z: Vs.e.z, intensity: 0.7 });
  }
  function airDying(e, dt) {
    e.fall += dt; e.vy -= 9.81 * 0.8 * dt; e.vx *= Math.exp(-0.4 * dt); e.vz *= Math.exp(-0.4 * dt); e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt; e.h += dt * 4.2; e.pit = lerp(e.pit, 0.5, damp(1, dt)); e.rol = Math.sin(e.fall * 3) * 0.4;
    if (e.rig) { e.rig.group.position.set(e.x, e.y, e.z); e.rig.group.rotation.set(e.pit, e.h, e.rol, 'YXZ'); }
    if (S.fx && (e.n++ & 1) === 0) { S.fx.burst('smoke', e.x, e.y + 2, e.z, { n: 1, size: 3.5, life: 3, speed: 2, color: '#1e1e1e', dir: [0, 1, 0] }); S.fx.burst('fire', e.x, e.y + 1.8, e.z, { n: 1, size: 2.2, life: 0.4, speed: 3 }); }
    const gy = groundClear(e.x, e.z, 0); if (e.y <= gy || e.fall > 12) { e.y = Math.max(e.y, gy); e.dying = false; e.wreck = 22; if (S.fx) { S.fx.explosion(e.x, e.y + 1, e.z, { r: 9, big: true, scorch: true }); S.fx.burst('debris', e.x, e.y + 1, e.z, { n: 16, speed: 14, life: 2.4, size: 0.7 }); } sfx('explBig', { x: e.x, y: e.y, z: e.z, intensity: 1 }); if (e.rig) { e.rig.setRotor(0); e.rig.group.rotation.set(0.12, e.h, 0.35, 'YXZ'); e.rig.group.position.y = e.y - 0.3; } }
  }

  /* ---- ground units: HFly.ground({ kind: 'nest' | 'technical' | 'launcher' | 'car' | 'bike' | 'squad', at | path | route, faction, hp, tag, n, loop, speed, vehicle }) */
  F.ground = function (o) {
    if (!S) return null; o = o || {}; const kind = GRK[o.kind] ? o.kind : 'nest', K = GRK[kind], fac = o.faction || 'jackal', at = xyz(o.at || (o.path && o.path[0]), {}), K_ = kit(), T = TH;
    let path = o.path ? o.path.map(p => Array.isArray(p) ? p : [p.x, p.y, p.z]) : null;
    if (!path && o.route && S.world.roads && S.world.roads.route) { try { path = S.world.roads.route(o.route[0], o.route[1], o.route[2], o.route[3]); } catch (e) { path = null; } }
    if (path && path.length && !o.at) { at.x = path[0][0]; at.y = path[0][1]; at.z = path[0][2]; }
    if (o.at === undefined || at.y === undefined || isNaN(at.y)) at.y = (kind === 'nest' || kind === 'squad') && !path ? support(at.x, at.z, 1e5) : S.world.ground(at.x, at.z); // nests and squads stand on the roof under them
    const e = { id: ++_eid, kind, tag: o.tag || null, faction: fac, hostile: o.hostile !== false, x: at.x, y: at.y, z: at.z, h: at.h || 0, vx: 0, vy: 0, vz: 0, hp: (o.hp || K.hp) * F.diff.hp, maxHp: (o.hp || K.hp) * F.diff.hp, alive: true, cy: K.cy, r: K.r,
      path, pi: 1, loop: !!o.loop, speed: o.speed || K.speed, range: K.range, rate: K.rate, fireT: 1 + rnd() * 2, burst: 0, rateA: 0, los: false, losT: rnd() * 0.3, lock: 0, lockCd: 2 + rnd() * 2, lockSaid: false, rig: null, grp: null, gun: null, figs: null, crew: null, veh: !!K.veh, wreck: 0, n: 0, sec: 0, hitT: 0, tgtF: null };
    const grp = new T.Group(); grp.position.set(e.x, e.y, e.z); grp.rotation.y = e.h; S.scene.add(grp); e.grp = grp;
    if (K.veh && K_ && K_.vehicle) { let vk = o.vehicle || K.veh; if (kind === 'car' && !o.vehicle) vk = fac === 'jackal' ? 'lowrider' : fac === 'gardener' ? 'suv' : 'sedan';
      try { e.rig = K_.vehicle(vk, { seed: e.id % 5, color: o.color || (fac === 'jackal' ? '#7a3a16' : fac === 'cobra' ? '#16301a' : fac === 'gardener' ? '#0b0b0d' : undefined), lights: true }); grp.add(e.rig.group); if (e.rig.gun) e.gun = e.rig.gun; } catch (er) { console.error('HFly.ground vehicle', er); e.rig = null; } }
    if (kind === 'nest') buildNest(e, grp, fac);
    if (kind === 'squad') { e.figs = []; const n = o.n || (S.q === 'low' ? 3 : 4); for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd() * 0.5, rr = 1.6 + rnd() * 2.4, fx_ = e.x + Math.sin(a) * rr, fz = e.z + Math.cos(a) * rr;
        const f = { rig: S.rigN < S.cap.rigs ? personRig(fac, e.id * 3 + i) : null, x: fx_, y: S.world.ground(fx_, fz) > e.y + 2 ? e.y : Math.max(e.y, S.world.ground(fx_, fz)), z: fz, h: 0, hp: (o.hp || K.hp) * F.diff.hp, alive: true, fireT: rnd() * 2, die: 0, ph: rnd() * 6 };
        if (f.rig) { S.rigN++; S.scene.add(f.rig.group); f.rig.group.position.set(f.x, f.y, f.z); } else { const m = standIn(fac, 0.5, 1.8, 0.4); m.position.set(f.x, f.y + 0.9, f.z); S.scene.add(m); f.box = m; } e.figs.push(f);
        if (o.armed && f.rig) rifleOn(f.rig, true);
        // o.from: [[x, z], ...] a way out (a stair door): the figure waits o.delay + i * o.stagger s, then runs the way to its spot
        if (o.from && o.from.length) { const way = o.from.map(q => [q[0] + rs() * 0.6, q[1] + rs() * 0.6]); way.push([f.x, f.z]); f.run = { way, i: 1, d: (o.delay || 0) + i * (o.stagger || 0.5) }; f.x = way[0][0]; f.z = way[0][1]; if (f.rig) { f.rig.group.position.set(f.x, f.y, f.z); f.rig.group.visible = false; } else if (f.box) { f.box.position.set(f.x, f.y + 0.9, f.z); f.box.visible = false; } e.runIn = true; } }
      e.hp = e.figs.length; e.maxHp = e.figs.length; e.film = !!o.film; }
    if (!K.veh && kind !== 'nest' && kind !== 'squad') {}
    if (K.veh && !e.rig) { const m = standIn(fac, kind === 'bike' ? 0.8 : 2.2, kind === 'bike' ? 1.2 : 1.8, kind === 'bike' ? 2 : 5); m.position.y = 0.9; grp.add(m); }
    // a gunner on the technical's bed (not on low)
    if (kind === 'technical' && e.rig && e.rig.seats && e.rig.seats.gunner && S.q !== 'low' && S.rigN < S.cap.rigs) { const r = personRig(fac, e.id); if (r) { S.rigN++; const s = e.rig.seats.gunner; r.group.position.set(s[0], s[1], s[2] - 0.45); e.rig.group.add(r.group); e.crew = r; } }
    if (kind === 'bike' && e.rig && e.rig.seats && S.q !== 'low' && S.rigN < S.cap.rigs) { const r = personRig(fac, e.id); if (r) { S.rigN++; const s = e.rig.seats.rider || e.rig.seats.driver; r.group.position.set(s[0], s[1] - (r.seatHeight || 0.44), s[2]); e.rig.group.add(r.group); e.crew = r; e.crewPose = 'drive'; } }
    if (path && path.length > 1) { const q = path[1]; e.h = Math.atan2(q[0] - e.x, q[2] - e.z); grp.rotation.y = e.h; }
    e.remove = () => removeEnt(e); S.ground.push(e); return handle(e);
  };
  function standIn(fac, w, h, d) { const T = TH; const m = new T.Mesh(own(new T.BoxGeometry(w, h, d)), own(new T.MeshStandardMaterial({ color: (FACTION[fac] || FACTION.enemy).dark, roughness: 0.7 }))); m.castShadow = true; return m; }
  function buildNest(e, grp, fac) {
    const K_ = kit(), T = TH; if (K_) { const g = K_.geo(); g.col('#7d7059').rm(0.95, 0);
        for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; if (i === 3) continue; for (let row = 0; row < 2; row++) { g.push().tr(Math.sin(a + row * 0.13) * 1.75, 0.18 + row * 0.3, Math.cos(a + row * 0.13) * 1.75).ry(a); g.box(0, -0.15, 0, 0.92, 0.3, 0.42); g.pop(); } }
        g.col((FACTION[fac] || FACTION.enemy).col).rm(0.8, 0); g.box(-0.9, 0.62, 1.0, 0.9, 0.04, 0.5); const m = K_.mesh(g, 'paint'); m.userData.flGeo = true; grp.add(m); K_.casters(m);
        e.gunR = gunRig(K_, grp, [0, 1.05, 0.6], 0, false); e.gunR.body.userData.flGeo = e.gunR.bar.userData.flGeo = true; const tg = K_.geo(); tg.col('#1b1c1e').rm(0.5, 0.6); for (const a of [0, 2.1, 4.2]) tg.tube([[0, 1.0, 0.6], [Math.sin(a) * 0.5, 0, 0.6 + Math.cos(a) * 0.5]], 0.025, 4); const tm = K_.mesh(tg, 'paint'); tm.userData.flGeo = true; grp.add(tm); }
    else { const m = standIn(fac, 3, 0.7, 3); m.position.y = 0.35; grp.add(m); }
    if (S.q !== 'low' && S.rigN < S.cap.rigs) { const r = personRig(fac, e.id); if (r) { S.rigN++; r.group.position.set(0, 0, -0.1); grp.add(r.group); e.crew = r; } }
  }
  function groundTick(e, dt) {
    const P = S.p, W = S.world, Vs = scratch(); e.hitT = Math.max(0, e.hitT - dt);
    if (!e.alive) { if (e.sec > 0) { e.sec -= dt; if (e.sec <= 0) { if (S.fx) S.fx.explosion(e.x, e.y + 1.5, e.z, { r: 7, big: true }); sfx('explBig', { x: e.x, y: e.y, z: e.z, intensity: 0.8 }); } }
      if (e.wreck > 0) { e.wreck -= dt; if (e.rig && e.rig.burn && S.fx) { try { e.rig.burn(S.fx, dt, sat(e.wreck / 10)); } catch (er) {} } else if (S.fx && (e.n++ % 6 === 0)) S.fx.burst('fire', e.x, e.y + 1, e.z, { n: 1, size: 2, life: 0.8, speed: 2, dir: [0, 1, 0] }); }
      if (e.figs) for (const f of e.figs) figDie(f, dt);
      if (!e.settled && e.wreck <= 0 && e.sec <= 0 && (!e.figs || e.figs.every(f => f.die >= 1.6))) { e.settled = S.time; if (e.figs) removeEnt(e); } return; }
    // move along the path (vehicles)
    if (e.path && e.path.length > 1 && e.speed > 0 && !(S.frozen && !S.o.fightFrozen)) {
      if (e.pi >= e.path.length) { if (e.loop) e.pi = 0; }
      if (e.pi < e.path.length) { const q = e.path[e.pi], dx = q[0] - e.x, dz = q[2] - e.z, d = hyp(dx, dz); if (d < 6) e.pi++;
        const ht = Math.atan2(dx, dz), sp = e.speed * (e.kind === 'launcher' && e.lock > 0.2 ? 0.4 : 1) * (Math.abs(wrap(ht - e.h)) > 0.8 ? 0.45 : 1); const yr = clamp(wrap(ht - e.h) * 1.6, -0.9, 0.9); e.h = wrap(e.h + yr * dt);
        e.vx = Math.sin(e.h) * sp; e.vz = Math.cos(e.h) * sp; e.x += e.vx * dt; e.z += e.vz * dt; const py = q[1] !== undefined ? q[1] : 0; e.y = Math.max(W.ground(e.x, e.z), py - 0.5 > W.ground(e.x, e.z) ? lerp(e.y, py, damp(3, dt)) : W.ground(e.x, e.z));
        if (e.rig) { e.rig.setSteer && e.rig.setSteer(clamp(-yr, -1, 1)); for (const w of e.rig.wheels || []) if (w.spin) w.spin.rotation.x += sp / ((e.rig.dims && e.rig.dims.wheelRadius) || 0.4) * dt; } }
      else { e.vx = e.vz = 0; } }
    e.grp.position.set(e.x, e.y, e.z); e.grp.rotation.y = e.h;
    if (e.figs && (e.runIn || e.film) && squadScript(e, dt)) return;
    if (!e.hostile || S.dead || (S.frozen && !S.o.fightFrozen)) return;
    // who to shoot: us, or a friend nearby while it is easier to hit
    const dx = P.x - e.x, dy = P.y + 1.8 - (e.y + 1.5), dz = P.z - e.z, dist = hyp(dx, dy, dz);
    e.losT -= dt; if (e.losT <= 0) { e.losT = 0.25 + rnd() * 0.1; Vs.e.set(e.x, e.y + 2.2, e.z); Vs.d.set(dx, dy, dz).normalize(); e.los = dist < e.range && !W.ray(Vs.e, Vs.d, dist - 5) && !inSolid(e.x, e.y + 2.2, e.z); e.tgtF = null;
      if (!e.los || rnd() < 0.3) for (const f of S.friends) if (f.alive && hyp(f.x - e.x, f.z - e.z) < 260) { e.tgtF = f; break; } }
    if (e.kind === 'launcher') return launcherTick(e, dt, dist);
    const tf = e.tgtF, tx = tf ? tf.x : P.x, ty = tf ? tf.y + tf.cy : P.y + 1.8, tz = tf ? tf.z : P.z;
    // aim the mounted gun / the crew
    if (e.gun) { const lx = tx - e.x, lz = tz - e.z, yaw = wrap(Math.atan2(lx, lz) - e.h), el = Math.atan2(ty - e.y - 2, hyp(lx, lz)); e.gun.yaw.rotation.y = lerp(e.gun.yaw.rotation.y, yaw, damp(5, dt)); e.gun.pitch.rotation.x = lerp(e.gun.pitch.rotation.x, -clamp(el, -0.2, 1.2), damp(5, dt)); }
    if (e.gunR) { const lx = tx - e.x, lz = tz - e.z, yaw = wrap(Math.atan2(lx, lz) - e.h), el = Math.atan2(ty - e.y - 1, hyp(lx, lz)); e.gunR.yaw.rotation.y = lerp(e.gunR.yaw.rotation.y, yaw, damp(4, dt)); e.gunR.pitch.rotation.x = lerp(e.gunR.pitch.rotation.x, -clamp(el, -0.2, 1.3), damp(4, dt)); e.gunR.spin = e.burst > 0 ? 1 : 0; }
    if (e.crew) { const lx = tx - e.x, lz = tz - e.z, el = Math.atan2(ty - e.y - 1.5, hyp(lx, lz)); if (e.crewPose === 'drive') poseRig(e.crew, 'drive', 1); else { if (e.kind === 'nest') { e.crew.group.rotation.y = e.gunR ? e.gunR.yaw.rotation.y : 0; } poseRig(e.crew, 'gunner', e.burst > 0 ? 1 : 0, el, e.kind === 'technical' && e.gun ? e.gun.yaw.rotation.y : 0); } }
    if (e.figs) { for (const f of e.figs) { if (!f.alive) { figDie(f, dt); continue; } const lx = tx - f.x, lz = tz - f.z; f.h = Math.atan2(lx, lz); if (f.run) continue; if (f.rig) { const ap = Math.atan2(ty - f.y - 1.5, hyp(lx, lz)); f.rig.group.rotation.y = f.h; poseRig(f.rig, 'rifle', 1, ap, 0); rifleAim(f.rig, ap); } } }
    // bursts
    const ok = tf ? true : e.los; e.fireT -= dt;
    if (e.burst > 0) { e.burst -= dt; e.rateA += dt * e.rate; while (e.rateA >= 1) { e.rateA -= 1; groundShot(e, tf, dist); } if (e.burst <= 0) e.fireT = 1.6 + rnd() * 1.8; }
    else if (e.fireT <= 0 && ok && dist < e.range * 1.05) { e.burst = 1.1 + rnd() * 0.8; }
  }
  function muzzleOf(e, out, f) {
    if (f) return out.set(f.x, f.y + 1.45, f.z);
    if (e.gunR) { e.gunR.muzzle.getWorldPosition(out); return out; } if (e.rig && e.rig.muzzle) { e.rig.muzzle.getWorldPosition(out); return out; }
    return out.set(e.x, e.y + 1.4, e.z);
  }
  function groundShot(e, tf, dist) {
    const P = S.p, Vs = scratch(); let f = null; if (e.figs) { let n = 0; for (const g of e.figs) if (g.alive) n++; let k = (rnd() * n) | 0; for (const g of e.figs) if (g.alive && k-- === 0) { f = g; break; } }
    muzzleOf(e, Vs.e, f); const spd = hyp(S.v.x, S.v.z, S.v.y), acc = (e.kind === 'nest' ? 0.34 : e.kind === 'technical' ? 0.3 : 0.2) * sat(1.3 - dist / e.range) * (1 - 0.5 * sat(spd / 50)) * F.diff.acc * LV.acc;
    let tx, ty, tz; if (tf) { tx = tf.x; ty = tf.y + tf.cy; tz = tf.z; } else { tx = P.x; ty = P.y + 1.8; tz = P.z; }
    const hit = rnd() < (tf ? 0.4 : acc), m = hit ? 1 : 8; tx += rs() * m; ty += rs() * m * 0.6; tz += rs() * m;
    if (S.fx) { if ((e.n++ & 1) === 0) S.fx.tracer(Vs.e.x, Vs.e.y, Vs.e.z, tx, ty, tz, { color: e.faction === 'cobra' ? '#b6ff7a' : '#ffb06a', speed: 650, width: 0.06 }); if ((e.n & 3) === 0) S.fx.flash(Vs.e.x, Vs.e.y, Vs.e.z, { color: '#ffb35a', power: 0.5, life: 0.05 }); }
    if ((e.n & 7) === 1) sfx(e.kind === 'nest' || e.kind === 'technical' ? 'gunMounted' : 'gunRifle', { x: Vs.e.x, y: Vs.e.y, z: Vs.e.z, intensity: 0.6 });
    if (hit) { if (tf) hurtFriend(tf, e.kind === 'nest' ? 7 : 4); else { damage(e.kind === 'nest' ? 0.0042 : e.kind === 'technical' ? 0.004 : 0.0025, e.kind, P.x, P.y, P.z); hitFrom(e.x, e.z); } }
  }
  function launcherTick(e, dt, dist) {
    const P = S.p; e.lockCd -= dt; const can = e.los && dist < e.range && e.lockCd <= 0 && !S.dead;
    if (e.gun) { const lx = P.x - e.x, lz = P.z - e.z, yaw = wrap(Math.atan2(lx, lz) - e.h), el = Math.atan2(P.y - e.y - 3, hyp(lx, lz)); e.gun.yaw.rotation.y = lerp(e.gun.yaw.rotation.y, yaw, damp(2, dt)); e.gun.pitch.rotation.x = lerp(e.gun.pitch.rotation.x, -clamp(el, 0, 1.2), damp(2, dt)); }
    const was = e.lock > 0;
    if (can) { e.lock = Math.min(1, e.lock + dt / 3.2 * LV.lock); e.beepT = (e.beepT || 0) - dt; if (e.beepT <= 0 && e === S.lockBy) { e.beepT = 0.5 - 0.36 * e.lock; sfx('lockTone', { intensity: e.lock }); } }
    else e.lock = Math.max(0, e.lock - dt * 0.6);
    if (!was && e.lock > 0) { emit('lock', { on: true, by: e.id, tag: e.tag, kind: e.kind }); if (S.time - S.lockSayT > 10) { S.lockSayT = S.time; say(pilotId(), pick('fl_p_lock'), { bark: true }); } }
    if (was && e.lock <= 0) emit('lock', { on: false, by: e.id, tag: e.tag });
    if (e.lock >= 1) { e.lock = 0; e.lockCd = 7 + rnd() * 3; const Vs = scratch(); muzzleOf(e, Vs.e); Vs.d.set(P.x - Vs.e.x, P.y + 30 - Vs.e.y, P.z - Vs.e.z).normalize();
      const m = spawnProj('missile', Vs.e.x, Vs.e.y, Vs.e.z, Vs.d.x, Vs.d.y, Vs.d.z, 60, { by: 'enemy', dmg: 320, r: 8, acc: 70, max: WP.msSpeed, life: 11, turn: WP.msTurn, src: e }); if (m) m.tgtMe = true;
      sfx('rocketFire', { x: Vs.e.x, y: Vs.e.y, z: Vs.e.z, intensity: 1 }); sfx('lockWarn', {}); if (S.fx) S.fx.burst('smoke', Vs.e.x, Vs.e.y, Vs.e.z, { n: 6, speed: 6, size: 3, life: 2.5, color: '#bdb8ae' }); emit('missile', { by: e.id, tag: e.tag }); emit('lock', { on: false, by: e.id, tag: e.tag, fired: true });
      if (S.time - S.msSayT > 5) { S.msSayT = S.time; say(pilotId(), pick('fl_p_missile'), { bark: true }); } }
  }
  // a rifle in the hands of a squad figure (o.armed): one shared geometry, a mesh per rig kept on the rig (hidden when the rig goes
  // back to the pool); it sits at the right hand of the 'rifle' pose and follows its pitch, slung across the chest at a run
  function rifleOn(r, on) { if (!r) return; if (!r._flGun && on) { const K_ = kit(); if (!K_) return; if (!S.rifleGeo) { const g = K_.geo(); g.col('#1d1e20').rm(0.45, 0.55).box(0, 0, 0.14, 0.055, 0.09, 0.72).box(0, 0.012, 0.62, 0.028, 0.028, 0.34).box(0, -0.1, 0.2, 0.045, 0.15, 0.07).box(0, -0.06, -0.2, 0.05, 0.13, 0.22); S.rifleGeo = own(g.build()); }
      const m = new TH.Mesh(S.rifleGeo, K_.mat.paint); m.name = 'fl-rifle'; m.userData.flGeo = true; r.group.add(m); r._flGun = m; }
    if (r._flGun) r._flGun.visible = !!on; }
  function rifleAim(r, p, run) { const m = r && r._flGun; if (!m || !m.visible) return; if (run) { m.position.set(-0.04, 1.18, 0.2); m.rotation.set(0.55, 0.5, 0.75); return; }
    const cp = Math.cos(p), sp = Math.sin(p); m.position.set(-0.11, 1.31 + 0.25 * sp, 0.27 * cp); m.rotation.set(-p, 0, 0); }
  // squads with a way out (o.from) and squads in a film (o.film): figures run out one by one; while HFly is frozen for a film the
  // film squads aim at NESHER and fire harmless bursts (tracers and muzzle flashes that miss by metres, no damage) -> true = done
  function squadScript(e, dt) {
    const P = S.p; let running = false;
    for (const f of e.figs) { const r = f.run; if (!f.alive || !r) continue;
      if (r.d > 0) { r.d -= dt; running = true; continue; }
      if (f.rig) f.rig.group.visible = true; else if (f.box) f.box.visible = true;
      const q = r.way[r.i], dx = q[0] - f.x, dz = q[1] - f.z, d = hyp(dx, dz);
      if (d < 0.25) { if (++r.i >= r.way.length) f.run = null; running = !!f.run; continue; }
      const st = Math.min(d, 4.8 * dt); f.x += dx / d * st; f.z += dz / d * st; f.h = Math.atan2(dx, dz); running = true;
      if (f.rig) { f.rig.group.position.set(f.x, f.y, f.z); f.rig.group.rotation.y = f.h; poseRig(f.rig, 'run', 1); rifleAim(f.rig, 0, true); } else if (f.box) f.box.position.set(f.x, f.y + 0.9, f.z); }
    if (!running) e.runIn = false;
    if (!e.film || !S.frozen || S.o.fightFrozen || S.dead) return false;
    for (const f of e.figs) { if (!f.alive || f.run) continue; const lx = P.x - f.x, lz = P.z - f.z, ap = Math.atan2(P.y + 1.8 - f.y - 1.5, hyp(lx, lz)); f.h = Math.atan2(lx, lz); if (f.rig) { f.rig.group.rotation.y = f.h; poseRig(f.rig, 'rifle', 1, ap, 0); rifleAim(f.rig, ap); } }
    e.filmT = (e.filmT || 0) - dt;
    if (e.filmT <= 0 && S.fx) { e.filmT = 0.08 + rnd() * 0.16; let n = 0; for (const f of e.figs) if (f.alive && !f.run) n++;
      if (n) { let k = (rnd() * n) | 0, f = null; for (const g of e.figs) if (g.alive && !g.run && k-- === 0) { f = g; break; }
        const sh = Math.sin(f.h), ch = Math.cos(f.h), mx = f.x + sh * 0.75 - ch * 0.1, my = f.y + 1.36, mz = f.z + ch * 0.75 + sh * 0.1, miss = 3 + rnd() * 5, a = rnd() * TAU;
        S.fx.tracer(mx, my, mz, P.x + Math.cos(a) * miss, P.y + 2 + rs() * 3, P.z + Math.sin(a) * miss, { color: e.faction === 'cobra' ? '#b6ff7a' : e.faction === 'gardener' ? '#d0a0ff' : '#ffb06a', speed: 420, width: 0.06 });
        S.fx.burst('flash', mx, my, mz, FL_MZ); if (rnd() < 0.25) S.fx.flash(mx, my, mz, { color: '#ffb35a', power: 0.5, life: 0.05 }); if (rnd() < 0.3) sfx('gunRifle', { x: mx, y: my, z: mz, intensity: 0.5 }); } }
    return true;
  }
  const FL_MZ = { n: 1, size: 1.3, life: 0.06, speed: 0 };
  function figDie(f, dt) { if (f.die >= 1.6) return; f.die += dt; if (f.rig) { poseRig(f.rig, f.dieP || 'dieBack', Math.min(1, f.die / 0.8)); if (f.die >= 1.6) { freeRig(f.rig); f.rig = null; } } else if (f.box) { f.box.rotation.x = Math.min(1.5, f.die * 3); if (f.die >= 1.6 && f.box.parent) f.box.parent.remove(f.box); } }
  // burnt-out wrecks: only the newest few stay (draw calls and rigs stay flat through a long air war)
  // (the oldest one out of sight goes first; past twice the cap the oldest goes wherever it is)
  function pruneWrecks() {
    const cap = S.q === 'low' ? 3 : S.q === 'med' ? 5 : 8, cam = S.H.camera, Vs = scratch(); cam.getWorldDirection(Vs.d); const cp = cam.position;
    const seen = e => { const dx = e.x - cp.x, dy = e.y - cp.y, dz = e.z - cp.z, d = hyp(dx, dy, dz); return d < 380 && (dx * Vs.d.x + dy * Vs.d.y + dz * Vs.d.z) > 0.2 * d; };
    for (let k = 0; k < 4; k++) { let n = 0, old = null, oldU = null; for (const e of S.ground) if (!e.alive && e.settled) { n++; if (!old || e.settled < old.settled) old = e; if (!seen(e) && (!oldU || e.settled < oldU.settled)) oldU = e; }
      if (n <= cap) return; const v = oldU || (n > cap * 2 ? old : null); if (!v) return; removeEnt(v); }
  }

  /* ---- damage to their units; kills; the events */
  function hurtEnt(e, dmg, by, fig, x, y, z) {
    if (!e.alive || dmg <= 0) return; if (e.friend) return hurtFriend(e, dmg); if (!e.hostile) { S.stats.nearCiv = (S.stats.nearCiv || 0) + 1; return; }
    if (by === 'player') dmg *= LV.gunK;   // (g5) our own guns and rockets hit harder on the easier levels
    e.hitT = 0.12; if (by === 'player') S.hud.hitM = 0.12; if ((by === 'player' || by === 'gunner') && S.time - (e.hitEvT || -9) > 0.3) { e.hitEvT = S.time; emit('hit', { tag: e.tag, kind: e.kind, id: e.id, by, hp: e.hp / e.maxHp }); }
    if (fig) { if (!fig.alive) return; fig.hp -= dmg; if (fig.hp <= 0) { fig.alive = false; fig.die = 0; fig.dieP = ['dieBack', 'dieFront', 'dieKnees'][(rnd() * 3) | 0]; e.hp = 0; for (const f of e.figs) if (f.alive) e.hp++; if (e.hp <= 0) killEnt(e, by); } return; }
    if (e.figs) { let left = dmg; for (const f of e.figs) if (f.alive && left > 0) { const d = hyp(f.x - x, f.z - z); if (d < 5) { f.hp -= left; if (f.hp <= 0) { f.alive = false; f.die = 0; f.dieP = 'dieBack'; } } } e.hp = 0; for (const f of e.figs) if (f.alive) e.hp++; if (e.hp <= 0) killEnt(e, by); return; }
    e.hp -= dmg; if (e.rig && e.rig.setDamage) e.rig.setDamage(sat(1 - e.hp / e.maxHp) * 0.8);
    if (e.hp <= 0) killEnt(e, by);
  }
  function killEnt(e, by) {
    if (!e.alive) return; e.alive = false; e.hp = 0; const fac = e.faction;
    if (e.air) { e.dying = true; e.fall = 0; S.stats.airKills++; if (e.rig) e.rig.setDamage(1); if (e.loop) { try { e.loop.stop(1.5); } catch (er) {} e.loop = null; } sfx('explSmall', { x: e.x, y: e.y, z: e.z, intensity: 0.8 }); if (S.fx) S.fx.explosion(e.x, e.y + 1.5, e.z, { r: 4 }); gunnerSay('fl_g_killAir', 4); }
    else { if (S.stats.groundKills[fac] !== undefined) S.stats.groundKills[fac]++; else S.stats.groundKills[fac] = 1;
      if (e.veh || e.kind === 'nest') { if (S.fx) { S.fx.explosion(e.x, e.y + 1.2, e.z, { r: e.kind === 'bike' ? 3 : 6, big: e.kind !== 'bike', scorch: true }); S.fx.burst('debris', e.x, e.y + 1, e.z, { n: 12, speed: 11, life: 2, size: 0.5 }); } sfx(e.kind === 'bike' ? 'explSmall' : 'explBig', { x: e.x, y: e.y, z: e.z, intensity: 0.8 });
        if (e.rig && e.rig.setWreck) { try { e.rig.setWreck(true); } catch (er) {} } e.wreck = 14; if (e.kind === 'technical' || e.kind === 'launcher') e.sec = 1.1 + rnd() * 0.6;
        if (e.crew) { freeRig(e.crew); e.crew = null; } if (e.gunR) { e.gunR.pitch.rotation.x = 0.5; e.gunR.spin = 0; } if (e.lock > 0) { e.lock = 0; emit('lock', { on: false, by: e.id, tag: e.tag }); } }
      gunnerSay('fl_g_kill', 5); }
    const ev = emit('kill', { tag: e.tag, kind: e.kind, faction: fac, by: by || null, id: e.id, x: e.x, y: e.y, z: e.z, air: !!e.air });
    if (by === 'player') S.hud.killM = 0.5; void ev;
    if (e.tag && countTag(e.tag) === 0) emit('allDead', { tag: e.tag });
  }
  function countTag(tag) { let n = 0; for (const e of S.air) if (e.alive && e.hostile && (tag === null || tag === undefined || e.tag === tag)) n++; for (const e of S.ground) if (e.alive && e.hostile && (tag === null || tag === undefined || e.tag === tag)) n++; return n; }
  function removeEnt(e) {
    if (!S) return; e.alive = false; e.dying = false; e.wreck = 0; if (e.loop) { try { e.loop.stop(0.2); } catch (er) {} e.loop = null; }
    for (const L of [S.air, S.ground, S.friends]) { const i = L.indexOf(e); if (i >= 0) L.splice(i, 1); }
    disposeEnt(e);
  }
  function disposeEnt(e) { // idempotent: a handle's remove() after the session pruned it is harmless
    try { if (e.crew) { freeRig(e.crew); e.crew = null; } } catch (er) {}
    try { if (e.figs) for (const f of e.figs) { if (f.rig) { freeRig(f.rig); f.rig = null; } if (f.box && f.box.parent) f.box.parent.remove(f.box); } } catch (er) {}
    try { if (e.rig && e.rig.dispose) e.rig.dispose(); } catch (er) {} e.rig = null;
    try { if (e.grp) { e.grp.traverse(o => { if (o.userData.flGeo && o.geometry) o.geometry.dispose(); }); if (e.grp.parent) e.grp.parent.remove(e.grp); } } catch (er) {} e.grp = null;
  }

  /* ---- things to protect: HFly.friend({ kind (a vehicle kind of HLAKit, or anything: an invisible point), at | path, hp, tag, r, loop, speed }) */
  F.friend = function (o) {
    if (!S) return null; o = o || {}; const at = xyz(o.at || (o.path && o.path[0]), {}), K_ = kit(), T = TH; if (at.y === undefined || isNaN(at.y)) at.y = S.world.ground(at.x, at.z);
    const f = { id: ++_eid, friend: true, kind: o.kind || 'point', tag: o.tag || null, x: at.x, y: at.y, z: at.z, h: at.h || 0, hp: o.hp || 400, maxHp: o.hp || 400, alive: true, cy: o.cy || 1.2, r: o.r || 3, solid: !!o.solid,
      path: o.path ? o.path.map(p => Array.isArray(p) ? p : [p.x, p.y, p.z]) : null, pi: 1, loop: !!o.loop, speed: o.speed || 9, rig: null, grp: null, evT: 0 };
    if (K_ && K_.VEHICLES && K_.VEHICLES.indexOf(f.kind) >= 0) { f.grp = new T.Group(); S.scene.add(f.grp); try { f.rig = K_.vehicle(f.kind, { seed: 1, lights: true }); f.grp.add(f.rig.group); } catch (e) { f.rig = null; } f.grp.position.set(f.x, f.y, f.z); f.grp.rotation.y = f.h; }
    f.remove = () => removeEnt(f); S.friends.push(f); return f;
  };
  function friendTick(f, dt) {
    if (!f.alive) { if (f.rig && f.rig.burn && S.fx && f.wreck > 0) { f.wreck -= dt; try { f.rig.burn(S.fx, dt, 1); } catch (e) {} } return; }
    if (f.path && f.path.length > 1 && f.pi < f.path.length + (f.loop ? 1 : 0)) { if (f.pi >= f.path.length) f.pi = 0; const q = f.path[f.pi], dx = q[0] - f.x, dz = q[2] - f.z, d = hyp(dx, dz); if (d < 5) f.pi++; else { const ht = Math.atan2(dx, dz); f.h = wrap(f.h + clamp(wrap(ht - f.h) * 1.5, -0.8, 0.8) * dt); f.x += Math.sin(f.h) * f.speed * dt; f.z += Math.cos(f.h) * f.speed * dt; f.y = S.world.ground(f.x, f.z); }
      if (f.rig) for (const w of f.rig.wheels || []) if (w.spin) w.spin.rotation.x += f.speed / 0.4 * dt; }
    if (f.grp) { f.grp.position.set(f.x, f.y, f.z); f.grp.rotation.y = f.h; } f.evT -= dt;
  }
  function hurtFriend(f, dmg) {
    if (!f.alive || dmg <= 0) return; f.hp = Math.max(0, f.hp - dmg); if (f.evT <= 0 || f.hp <= 0) { f.evT = 0.5; emit('friend', { tag: f.tag, hp: f.hp / f.maxHp, id: f.id }); }
    if (f.hp <= 0) { f.alive = false; f.wreck = 12; if (f.rig && f.rig.setWreck) { try { f.rig.setWreck(true); } catch (e) {} } if (S.fx) S.fx.explosion(f.x, f.y + 1, f.z, { r: 6, big: true }); emit('friendLost', { tag: f.tag, id: f.id }); }
  }
  F.count = tag => (S ? countTag(tag === undefined ? null : tag) : 0);

  /* ======================================================================= tasks: gates, pads, hover holds, the sling, the objective; the crew aboard */
  function glowMat(col, k, o) { const T = TH, m = own(new T.MeshBasicMaterial(Object.assign({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false }, o || {}))); m.color.set(col).multiplyScalar(k || 1); return m; }
  /* ---- gates: rings flown in order, a flowing route line to the next two */
  F.gate = function (o) {
    if (!S) return null; o = o || {}; const T = TH, r0 = o.r || 12, r = r0 * LV.ring, i = S.gates.length;   // (g5) wider by level
    if (!S.gateGeo) { S.gateGeo = own(new T.TorusGeometry(1, 0.03, 6, 48)); S.gateMatA = glowMat('#5dff7a', 2.4); S.gateMatB = glowMat('#5dff7a', 0.6); S.gateMatC = glowMat('#ffffff', 3); }
    const m = new T.Mesh(S.gateGeo, S.gateMatB); m.scale.setScalar(r); m.position.set(o.x, o.y, o.z); m.rotation.y = o.h || 0; m.renderOrder = 8; m.userData.rlSkip = true; m.frustumCulled = false; S.scene.add(m);
    const g = { i, x: o.x, y: o.y, z: o.z, h: o.h || 0, r, r0, mesh: m, passed: false, tag: o.tag || null, set: o.set || null, flash: 0 }; g.remove = () => { const k = S.gates.indexOf(g); if (k >= 0) S.gates.splice(k, 1); if (m.parent) m.parent.remove(m); };
    S.gates.push(g); return g;
  };
  function gatesTick(dt) {
    const Vs = scratch(), P = S.p; let act = null, nxt = null;
    for (const g of S.gates) { if (g.flash > 0) { g.flash -= dt; g.mesh.scale.setScalar(g.r * (1 + (0.5 - g.flash) * 0.6)); if (g.flash <= 0) g.mesh.visible = false; continue; } if (g.passed) continue; if (!act) act = g; else if (!nxt) nxt = g; }
    for (const g of S.gates) if (!g.passed) g.mesh.material = g === act ? S.gateMatA : S.gateMatB;
    if (act) { if (crossed(act, LV.ringNear)) passGate(act);
      // (g5) a ring flown past or missed counts when the next one is taken (relaxed / normal): the course never dead-ends
      else if (nxt && LV.ringSkip && nxt.set === act.set && crossed(nxt, LV.ringNear)) { passGate(act); passGate(nxt); } }
    S.gateAct = act; S.gateNxt = nxt; routeTick(dt, act, nxt);
  }
  function crossed(g, kr) { const P = S.p, nx = Math.sin(g.h), nz = Math.cos(g.h), ox = P.x - g.x, oy = P.y + 2 - g.y, oz = P.z - g.z, px = S.prevP.x - g.x, pz = S.prevP.z - g.z, py = S.prevP.y + 2 - g.y;
    const s0 = px * nx + pz * nz, s1 = ox * nx + oz * nz;
    if ((s0 <= 0 && s1 > 0) || (s0 >= 0 && s1 < 0)) { const k = s0 / (s0 - s1 || 1), qx = px + (ox - px) * k, qy = py + (oy - py) * k, qz = pz + (oz - pz) * k; return hyp(qx, qy, qz) < g.r * (kr || 1); }
    return hyp(ox, oy, oz) < g.r * 0.35; }
  function passGate(g) {
    g.passed = true; g.flash = 0.5; g.mesh.material = S.gateMatC; const all = S.gates.filter(q => q.set === g.set), n = all.length, i = all.indexOf(g) + 1;
    sfx('hitMarker', {}); S.stats.gates++; emit('gate', { i, n, tag: g.tag, set: g.set, last: i === n, x: g.x, y: g.y, z: g.z }); hudToast(tx('fl_gate', { a: i, b: n }));
  }
  // the route: glowing dots streaming from the NESHER through the next two gates (or to the active pad / hover point)
  function routeTick(dt, a, b) {
    const T = TH; if (!S.route) { const tex = dotTex(); const mat = own(new T.SpriteMaterial({ map: tex, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false })); mat.color.setRGB(1.2, 3, 1.4); S.route = { sprites: [], mat, ph: 0 }; for (let i = 0; i < 26; i++) { const s = new T.Sprite(mat); s.visible = false; s.userData.rlSkip = true; s.renderOrder = 9; S.scene.add(s); S.route.sprites.push(s); } }
    const R = S.route, pts = R.pts || (R.pts = [S.p.clone(), S.p.clone(), S.p.clone()]); let np = 0; R.ph = (R.ph + dt * 0.9) % 1;
    const tgt = a || (S.padTasks.find(p => !p.done)) || (S.hoverT.find(h => !h.done)) || null;
    if (tgt && !S.frozen && S.o.hud !== false) { pts[0].set(S.p.x, S.p.y + 2, S.p.z); pts[1].set(tgt.x, tgt.y + (a ? 0 : 3), tgt.z); np = 2; if (a && b) { pts[2].set(b.x, b.y, b.z); np = 3; } }
    let L = 0; for (let i = 1; i < np; i++) L += pts[i].distanceTo(pts[i - 1]);
    const n = Math.min(R.sprites.length, S.q === 'low' ? 4 : S.q === 'med' ? 10 : 26), step = Math.max(10, L / n); let k = 0;   // each dot is a draw call: fewer on med / low (sky4 budget fix)
    if (np >= 2) { let acc = R.ph * step; for (let i = 1; i < np && k < n; i++) { const l = pts[i].distanceTo(pts[i - 1]); while (acc < l && k < n) { const s = R.sprites[k++], t = acc / l; s.position.lerpVectors(pts[i - 1], pts[i], t); const d = s.position.distanceTo(S.H.camera.position); const sc = clamp(d * 0.012, 0.5, 6) * (i === 1 && acc < 12 ? acc / 12 : 1); s.scale.set(sc, sc, 1); s.visible = d > 6; acc += step; } acc -= l; } }
    for (; k < R.sprites.length; k++) if (R.sprites[k].visible) R.sprites[k].visible = false;
  }
  let _dotTex = null;
  function dotTex() { if (_dotTex && _dotTex.r === S.H.renderer) return _dotTex.t; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new TH.CanvasTexture(c); own(t); _dotTex = { r: S.H.renderer, t }; return t; }

  /* ---- pads: land on it (hold = seconds on the skids) or hover over it (hold = seconds low over it) -> event pad */
  F.pad = function (o) {
    if (!S) return null; o = o || {}; const T = TH, r = o.r || 12, need = o.need === 'hover' ? 'hover' : 'land';
    const grp = new T.Group(); grp.position.set(o.x, o.y + 0.08, o.z); S.scene.add(grp);
    if (!S.padGeo) { S.padGeo = own(new T.RingGeometry(0.86, 1, 48)); S.padGeo.rotateX(-PI / 2); S.beamGeo = own(new T.CylinderGeometry(1, 1, 1, 24, 1, true)); S.beamGeo.translate(0, 0.5, 0); }
    const ring = new T.Mesh(S.padGeo, glowMat(need === 'land' ? '#ffd23a' : '#5dd2ff', 2.2)); ring.scale.setScalar(r); ring.userData.rlSkip = true; ring.renderOrder = 8; grp.add(ring);
    const beam = new T.Mesh(S.beamGeo, glowMat(need === 'land' ? '#ffd23a' : '#5dd2ff', 0.18)); beam.scale.set(r * 0.9, need === 'land' ? 140 : 60, r * 0.9); beam.userData.rlSkip = true; beam.renderOrder = 7; grp.add(beam);
    const p = { id: o.id || ('pad' + (S.padTasks.length + 1)), x: o.x, y: o.y, z: o.z, r, need, hold: o.hold === undefined ? (need === 'land' ? 0.6 : 2) : o.hold, t: 0, done: false, tag: o.tag || null, grp, ring, beam };
    p.remove = () => { const k = S.padTasks.indexOf(p); if (k >= 0) S.padTasks.splice(k, 1); if (grp.parent) grp.parent.remove(grp); };
    S.padTasks.push(p); return p;
  };
  function padsTick(dt) {
    const P = S.p; for (const p of S.padTasks) { if (p.done) continue; const d = hyp(P.x - p.x, P.z - p.z), dy = P.y - p.y; let inn = false;
      if (p.need === 'land') inn = S.landed && d < p.r && Math.abs(dy) < 2; else inn = d < p.r && dy > -1 && dy < 14 && !S.dead;
      p.t = inn ? p.t + dt : LV.hold === 'pause' && d < p.r * 2 ? p.t : Math.max(0, p.t - dt * 2); p.ring.material.opacity = inn ? 1 : 0.55 + 0.45 * Math.sin(S.time * 4); p.beam.visible = d > 30;
      if (p.t >= p.hold) { p.done = true; p.grp.visible = false; emit('pad', { id: p.id, need: p.need, state: 'done', tag: p.tag }); } }
  }
  /* ---- hover holds: stay inside the ring (r round x, z; half of r above / below y) for hold seconds; outside, progress drains slowly */
  F.hoverTask = function (o) {
    if (!S) return null; o = o || {}; const T = TH, r = o.r || 8; const grp = new T.Group(); grp.position.set(o.x, o.y, o.z); S.scene.add(grp);
    if (!S.hvGeo) { S.hvGeo = own(new T.TorusGeometry(1, 0.025, 6, 48)); S.hvGeo.rotateX(PI / 2); }
    const ring = new T.Mesh(S.hvGeo, glowMat('#5dd2ff', 2.2)); ring.scale.setScalar(r); ring.userData.rlSkip = true; ring.renderOrder = 8; grp.add(ring);
    const ring2 = new T.Mesh(S.hvGeo, glowMat('#5dff7a', 2.6)); ring2.scale.setScalar(0.01); ring2.userData.rlSkip = true; ring2.renderOrder = 8; grp.add(ring2);
    const h = { x: o.x, y: o.y, z: o.z, r, hold: o.hold || 6, t: 0, k: 0, done: false, tag: o.tag || null, onProgress: o.onProgress || null, grp, ring, ring2, inside: false, point: o.point || 'body' };
    h.remove = () => { const k = S.hoverT.indexOf(h); if (k >= 0) S.hoverT.splice(k, 1); if (grp.parent) grp.parent.remove(grp); };
    S.hoverT.push(h); return h;
  };
  function hoverTick(dt) {
    for (const h of S.hoverT) { if (h.done) continue; const P = S.p, py = P.y + 1.5, d = hyp(P.x - h.x, P.z - h.z), inn = d < h.r && Math.abs(py - h.y) < Math.max(3, h.r * 0.5) && !S.dead; h.inside = inn;
      const near = !inn && LV.hold === 'pause' && !S.dead && d < h.r * 3 && Math.abs(py - h.y) < Math.max(10, h.r * 2); h.near = near;   // (g5) near the ring: the hold waits, it does not drain
      h.t = inn ? h.t + dt * fast() : near ? h.t : Math.max(0, h.t - dt * 0.5); const k = sat(h.t / h.hold); if (k !== h.k) { h.k = k; if (h.onProgress) { try { h.onProgress(k); } catch (e) {} } }
      h.ring.material.color.set(inn ? '#5dff7a' : '#5dd2ff').multiplyScalar(2.2); h.ring2.scale.setScalar(Math.max(0.01, h.r * k));
      if (k >= 1) { h.done = true; h.grp.visible = false; emit('hover', { tag: h.tag, state: 'done', x: h.x, y: h.y, z: h.z }); } }
  }

  /* ---- the objective: the HUD text + a world marker + a radar pip */
  F.objective = function (o) {
    if (!S) return; S.objArg = o || null; if (!o || !o.at) S.obj = null; else { const p = xyz(o.at, {}); S.obj = { x: p.x, y: p.y, z: p.z, r: o.r || 20 }; }
    if (S.o.hud !== false && window.HHud && HHud.setObjective) { try { HHud.setObjective(o ? o.title || '' : '', o ? (o.lines || []).map(l => typeof l === 'string' ? { t: l } : { t: l.t || '', done: !!l.done, cur: !!l.cur }) : []); } catch (e) {} }
  };

  /* ---- the sling: lower the hook, hang a load (pendulum physics that pulls on the helicopter), set it down inside a zone */
  function slingNew() { return { state: 'up', len: 0, lenT: 0, obj: null, mass: 0, hp: 1, p: new TH.Vector3(), v: new TH.Vector3(), pin: new TH.Vector3(), pinned: false, zones: [], hang: 2.6, objH: 2.4, strain: 0, yaw: 0, drop: false, holdG: 0, hitT: 0, inst: null, hookM: null }; }
  function hookPos(out) { const a = S.rig.anchors && S.rig.anchors.hook; if (a) { S.rig.group.updateMatrixWorld(true); a.getWorldPosition(out); } else out.set(S.p.x, S.p.y + 0.5, S.p.z); return out; }
  const sling = {
    get state() { return S ? S.sl.state : 'off'; }, get hp() { return S ? S.sl.hp : 0; }, get load() { return S ? S.sl.obj : null; }, get strain() { return S ? S.sl.strain : 0; },
    lower(len) { if (!S) return; const L = S.sl; if (L.state !== 'up' && L.state !== 'delivered' && L.state !== 'down') return; L.obj = null; L.hp = 1; L.doneT = 0; L.lostPending = false; L.state = 'lowered'; L.lenT = len || 12; L.mass = 60; hookPos(L.p); L.v.copy(S.v); L.len = 0.5; sfx('hookClunk', { x: S.p.x, y: S.p.y, z: S.p.z }); emit('sling', { state: 'lowered' }); },
    raise() { if (!S) return; const L = S.sl; if (L.state !== 'lowered') return; L.lenT = 0; L.raising = true; },
    attach(obj, o) { if (!S) return; o = o || {}; const L = S.sl; L.obj = obj || null; L.mass = o.mass || 4000; L.hp = o.hp === undefined ? 1 : o.hp; L.lenT = o.len || 14; L.objH = o.height || (obj && obj.userData && obj.userData.pod ? obj.userData.pod.size || 2.4 : 2.4); L.drop = false;
      if (obj && !obj.parent) S.scene.add(obj); const Hk = hookPos(scratch().a);
      if (o.instant || !obj) { L.p.set(Hk.x, Hk.y - L.lenT, Hk.z); L.len = L.lenT; L.v.copy(S.v); }
      else { L.p.set(obj.position.x, obj.position.y + L.objH + L.hang, obj.position.z); L.len = Math.max(L.lenT, L.p.distanceTo(Hk)); L.v.set(0, 0, 0); }
      L.yaw = obj ? obj.rotation.y : S.h; L.pinned = !!o.pinned; if (L.pinned) L.pin.copy(L.p);
      L.state = L.pinned ? 'pinned' : 'attached'; S.slAttached = !L.pinned; sfx('hookClunk', { x: L.p.x, y: L.p.y, z: L.p.z }); emit('sling', { state: 'attached', pinned: L.pinned, hp: L.hp }); },
    unpin() { if (!S) return; const L = S.sl; if (L.state !== 'pinned') return; L.pinned = false; L.state = 'attached'; S.slAttached = true; L.v.set(0, 2, 0); sfx('vaultClamp', { x: L.p.x, y: L.p.y, z: L.p.z, open: true }); emit('sling', { state: 'free', hp: L.hp }); },
    release() { if (!S) return; const L = S.sl; if (L.state === 'lowered') { this.raise(); return; } if (L.state !== 'attached' && L.state !== 'pinned') return; L.state = 'dropped'; L.drop = true; S.slAttached = false; L.pinned = false; sfx('hookClunk', { x: L.p.x, y: L.p.y, z: L.p.z, open: true }); emit('sling', { state: 'released', hp: L.hp }); },
    zone(z) { if (!S || !z) return null; const zz = { x: z.x, y: z.y, z: z.z, r: z.r || 10 }; S.sl.zones.push(zz); return zz; },
    clearZones() { if (S) S.sl.zones.length = 0; },
  };
  F.sling = sling;
  function slingMeshes() {
    if (S.sl.inst) return S.sl.inst; const T = TH, g = own(new T.CylinderGeometry(1, 1, 1, 6, 1, true)); g.translate(0, 0.5, 0);
    const m = own(new T.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.5, metalness: 0.7 })); const im = new T.InstancedMesh(g, m, 5); im.count = 0; im.frustumCulled = false; im.userData.rlSkip = true; im.castShadow = false; S.scene.add(im);
    const hg = own(new T.BoxGeometry(0.34, 0.46, 0.22)); const hk = new T.Mesh(hg, own(new T.MeshStandardMaterial({ color: 0xc9a21a, roughness: 0.45, metalness: 0.6 }))); hk.visible = false; hk.castShadow = true; S.scene.add(hk);
    S.sl.inst = im; S.sl.hookM = hk; return im;
  }
  function cyl(im, i, a, b, r) { const Vs = scratch(); Vs.c.copy(b).sub(a); const l = Vs.c.length() || 0.001; Vs.c.divideScalar(l); Vs.q2.setFromUnitVectors(Vs.d.set(0, 1, 0), Vs.c); Vs.m.compose(a, Vs.q2, Vs.e.set(r, l, r)); im.setMatrixAt(i, Vs.m); }
  function slingTick(dt) {
    const L = S.sl, Vs = scratch(), im = slingMeshes(); let n = 0;
    if (L.state === 'delivered' || L.state === 'down') { L.doneT = (L.doneT || 0) + dt; if (L.doneT > 3) { L.state = 'up'; L.obj = null; L.lostPending = false; L.doneT = 0; } }
    if (L.state === 'up' || L.state === 'off' || L.state === 'delivered' || L.state === 'down') { im.count = 0; L.hookM.visible = false; loopSet('winch', 'winch', false); loopSet('strain', 'cableStrain', false); S.slFx = S.slFy = S.slFz = 0; return; }
    const Hk = hookPos(Vs.a), hang = L.state === 'lowered' || L.state === 'attached' || L.state === 'pinned';
    // the winch
    const wl = L.len; if (hang) { const ws = 3 * fast(); L.len = L.len < L.lenT ? Math.min(L.lenT, L.len + ws * dt) : Math.max(L.lenT, L.len - ws * dt); }
    loopSet('winch', 'winch', hang && Math.abs(L.len - wl) > 1e-4, { x: Hk.x, y: Hk.y, z: Hk.z, rate: 0.8, load: L.obj ? 0.8 : 0.2 });
    if (L.state === 'lowered' && L.raising && L.len <= 0.6) { L.state = 'up'; L.raising = false; im.count = 0; L.hookM.visible = false; emit('sling', { state: 'raised' }); return; }
    if (L.state === 'pinned') {
      const d = Vs.b.copy(L.pin).sub(Hk), dist = d.length(); L.p.copy(L.pin); L.v.set(0, 0, 0);
      if (dist > L.len) { d.divideScalar(dist); const over = dist - L.len; S.p.addScaledVector(d, over * 0.6); const vr = -(S.v.x * d.x + S.v.y * d.y + S.v.z * d.z); if (vr > 0) S.v.addScaledVector(d, vr * 0.9); L.strain = Math.min(1, L.strain + dt * (0.35 + 0.65 * sat(S.liftK - 0.9) * 4)); }
      else L.strain = Math.max(0, L.strain - dt * 0.6);
      S.slFx = S.slFy = S.slFz = 0;
    } else if (hang) {
      // a point mass on a rope (only tension); the rope's pull goes into the helicopter (scaled: arcade) and the controller leans against it
      L.v.y -= G9 * dt; const sp = L.v.length(); if (sp > 0.01) L.v.multiplyScalar(Math.max(0, 1 - (0.04 + 0.0012 * sp) * dt));
      { const kd = 1 - Math.exp(-0.3 / LV.swing * dt); L.v.x += (S.v.x - L.v.x) * kd; L.v.z += (S.v.z - L.v.z) * kd; } // the swing dies in a few seconds (arcade: a first-timer can set it down)
      L.p.addScaledVector(L.v, dt);
      const d = Vs.b.copy(L.p).sub(Hk), dist = d.length(); let ax = 0, ay = 0, az = 0;
      if (dist > L.len && dist > 0.01) { d.divideScalar(dist); L.p.addScaledVector(d, -(dist - L.len)); const vr = (L.v.x - S.v.x) * d.x + (L.v.y - S.v.y) * d.y + (L.v.z - S.v.z) * d.z;
        if (vr > 0) { const mH = FM.mass, mL = L.mass, kl = mH / (mH + mL), kh = mL / (mH + mL) * 0.55; L.v.addScaledVector(d, -vr * kl); S.v.addScaledVector(d, vr * kh); ax = d.x * vr * kh / dt; ay = d.y * vr * kh / dt; az = d.z * vr * kh / dt; } }
      const k = damp(4, dt); S.slFx = lerp(S.slFx || 0, ax, k); S.slFy = lerp(S.slFy || 0, ay, k); S.slFz = lerp(S.slFz || 0, az, k);
      L.strain = lerp(L.strain, sat(hyp(ax, ay, az) / (G9 * 0.6) - 0.2), damp(3, dt));
      if (L.obj) slingCollide(dt);
    } else if (L.state === 'dropped') { L.v.y -= G9 * dt; L.p.addScaledVector(L.v, dt); if (L.obj) slingCollide(dt); S.slFx = S.slFy = S.slFz = 0; }
    loopSet('strain', 'cableStrain', (L.state === 'pinned' && L.strain > 0.05) || (L.state === 'attached' && L.strain > 0.35), { x: Hk.x, y: Hk.y, z: Hk.z, load: L.strain });
    // place the load: it hangs from four slings under the master link, yawing slowly after the helicopter
    if (L.obj && L.state !== 'delivered' && L.state !== 'lost' && L.state !== 'down') { L.yaw = L.state === 'pinned' ? L.yaw : L.yaw + wrap(S.h - L.yaw) * damp(0.6, dt); L.obj.position.set(L.p.x, L.p.y - L.hang - L.objH, L.p.z);
      const tl = L.state === 'pinned' || L.state === 'dropped' ? 0 : 0.25; Vs.c.copy(L.p).sub(Hk); L.obj.rotation.set(clamp(Vs.c.z * 0.02, -0.12, 0.12) * tl * 4, L.yaw, clamp(-Vs.c.x * 0.02, -0.12, 0.12) * tl * 4, 'YXZ'); }
    // draw: the cable, the four slings (to the load's rings, or its top corners), the hook block
    if (hang) { cyl(im, n++, L.p, Hk, 0.035); }
    if (L.obj && (L.state === 'attached' || L.state === 'pinned' || L.state === 'dropped')) { L.obj.updateMatrixWorld(true); const pod = L.obj.userData && L.obj.userData.pod, rings = pod && pod.rings;
      for (let i = 0; i < 4; i++) { if (rings && rings[i]) rings[i].getWorldPosition(Vs.f); else { const s = L.objH * 0.45; Vs.f.set(i & 1 ? s : -s, L.objH, i & 2 ? s : -s).applyMatrix4(L.obj.matrixWorld); } if (L.state !== 'dropped') cyl(im, n++, Vs.f, L.p, 0.022); } }
    im.count = n; im.instanceMatrix.needsUpdate = true; L.hookM.visible = hang; if (hang) { L.hookM.position.set(L.p.x, L.p.y - 0.2, L.p.z); L.hookM.rotation.y = S.h; }
  }
  // the load against the ground and the colliders: hits cost it hp; set down inside a zone slowly = delivered
  function slingCollide(dt) {
    const L = S.sl, W = S.world, half = L.objH / 2, cx = L.p.x, cz = L.p.z; let cy = L.p.y - L.hang - half; const rr = half * 1.15;
    L.hitT = Math.max(0, L.hitT - dt); let rest = null, impact = 0;
    const gy = W.ground(cx, cz); if (cy - half < gy) { impact = Math.max(impact, -L.v.y); cy = gy + half; rest = 'ground'; }
    const n = W.solids(cx, cz, rr, _sol);
    for (let i = 0; i < n; i++) { const c = _sol[i]; if (c.y1 < cy - half - 0.05 || c.y0 > cy + half) continue; const qx = clamp(cx, c.minX, c.maxX), qz = clamp(cz, c.minZ, c.maxZ), dx = cx - qx, dz = cz - qz, d = hyp(dx, dz);
      if (c.y1 - (cy - half) < 1.0 && c.y1 >= cy - half - 0.05) { if (d < rr * 0.7 || (cx > c.minX && cx < c.maxX && cz > c.minZ && cz < c.maxZ)) { impact = Math.max(impact, -L.v.y); cy = c.y1 + half; rest = c; } continue; }
      if (d < rr) { const nx = d > 0.01 ? dx / d : 1, nz = d > 0.01 ? dz / d : 0, vn = L.v.x * nx + L.v.z * nz; L.p.x += nx * (rr - d); L.p.z += nz * (rr - d); if (vn < 0) { impact = Math.max(impact, -vn); L.v.x -= 1.4 * vn * nx; L.v.z -= 1.4 * vn * nz; } } }
    if (rest) { L.p.y = cy + half + L.hang; if (L.v.y < 0) L.v.y = 0; const f = Math.exp(-5 * dt); L.v.x *= f; L.v.z *= f; }
    const thr = rest ? 3.5 : 2.6; if (impact > thr && L.hitT <= 0) slingHit((impact - thr) * 0.035, cx, cy - half, cz, impact, rest === 'ground' ? 'ground' : rest ? 'roof' : 'wall');
    // delivered: resting inside a zone, slow
    // a load that was lost (broken / cut) and fell is never 'delivered', even if it comes to rest inside the zone (flyqa)
    if (rest && hyp(L.v.x, L.v.y, L.v.z) < 2 && L.state !== 'delivered') { if (!L.lostPending) for (const z of L.zones) if (hyp(cx - z.x, cz - z.z) < z.r && Math.abs(cy - half - z.y) < 2.5) { L.state = 'delivered'; S.slAttached = false; L.drop = false; sfx('hookClunk', { x: cx, y: cy, z: cz, open: true }); emit('sling', { state: 'delivered', hp: L.hp, x: cx, y: cy - half, z: cz }); hudToast(tx('fl_delivered')); return; }
      if (L.state === 'dropped') { L.state = 'down'; emit('sling', { state: 'down', hp: L.hp, x: cx, y: cy - half, z: cz }); } }
  }
  function slingHit(k, x, y, z, imp, what) {
    const L = S.sl; if (k <= 0 || L.hitT > 0) return; L.hitT = 0.3; const fl_ = LV.slingMin > 0 && L.hp > 0 ? Math.min(L.hp, LV.slingMin) : 0; L.hp = Math.max(fl_, L.hp - k * (F.T.god ? 0.1 : 1) * (F.diff.dmg > 0 ? F.diff.dmg : 1) * LV.dmg);   // (g5) relaxed: the load cannot be shot to pieces (it stops at 25 %) S.stats.podHp = L.hp;   // diff.dmg covers our load too (sky4)
    if (S.fx) { S.fx.burst('spark', x, y, z, { n: 14, speed: 9, life: 0.5, size: 0.35 }); S.fx.impact('metal', x, y, z, 0, 1, 0, 1.4); } sfx('hitMetal', { x, y, z, intensity: 1 }); trauma(0.25);
    if (L.obj && L.obj.userData && L.obj.userData.pod && L.obj.userData.pod.setDamage) { try { L.obj.userData.pod.setDamage(1 - L.hp); } catch (e) {} }
    emit('sling', { state: 'hit', hp: L.hp, impact: imp || 0, what: what || 'shot' }); if (L.hp <= 0) slingLost('broken');
  }
  function slingLost(why) { const L = S.sl; if (L.state === 'lost') return; L.state = L.obj ? 'dropped' : 'up'; L.drop = true; S.slAttached = false; L.pinned = false; L.lostWhy = why; emit('sling', { state: 'lost', hp: L.hp, why }); if (L.obj) L.lostPending = true; hudWarn('fl_lost', 2.5); }

  /* ---- the crew aboard: rigs borrowed onto the seats, posed every frame, given back on close */
  const SEAT_TOP = { pilot: 1.34, copilot: 1.34, pax0: 1.39, pax1: 1.39, pax2: 1.39, pax3: 1.39 }, PAX = ['copilot', 'pax0', 'pax1', 'pax2', 'pax3'];
  function borrow(rig) { if (!rig || !rig.group) return; if (S.borrowed.some(b => b.rig === rig)) return; const g = rig.group; S.borrowed.push({ rig, parent: g.parent || null, p: g.position.clone(), r: g.rotation.clone(), s: g.scale.clone(), v: g.visible }); }
  function giveBack(rig) { const i = S.borrowed.findIndex(b => b.rig === rig); if (i < 0) return; const b = S.borrowed[i]; S.borrowed.splice(i, 1); const g = rig.group; if (g.parent) g.parent.remove(g); if (b.parent) b.parent.add(g); g.position.copy(b.p); g.rotation.copy(b.r); g.scale.copy(b.s); g.visible = b.v; }
  function seatRig(m, seat) {
    const sd = S.rig.seats && S.rig.seats[seat], g = m.rig.group; if (!sd) { g.visible = false; return; }
    if (g.parent !== S.rig.group) { if (g.parent) g.parent.remove(g); S.rig.group.add(g); }
    const gunner = seat === 'gunL' || seat === 'gunR', top = SEAT_TOP[seat] || 1.34, sh = m.rig.seatHeight || 0.44 * (m.rig.height ? m.rig.height / 1.8 : 1);
    g.position.set(sd.x, gunner ? sd.y : top - sh, sd.z - (gunner ? 0 : (seat === 'pilot' || seat === 'copilot') ? 0.08 : 0.17)); g.rotation.set(0, sd.rotation.y, 0); g.visible = true; m.seat = seat;
  }
  F.setCrew = function (crew) {
    if (!S) return; crew = crew || {}; const old = S.crew, keep = new Set();
    const nc = { pilot: crew.pilot && crew.pilot.rig ? { id: crew.pilot.id, rig: crew.pilot.rig } : crew.pilot ? { id: crew.pilot.id, rig: null } : null,
      gunner: crew.gunner ? { id: crew.gunner.id, rig: crew.gunner.rig || null, side: crew.gunner.side === 'R' ? 'R' : 'L' } : null, pax: (crew.pax || []).map(p => ({ id: p.id, rig: p.rig || null })) };
    for (const m of [nc.pilot, nc.gunner].concat(nc.pax)) if (m && m.rig) keep.add(m.rig);
    for (const m of [old.pilot, old.gunner].concat(old.pax || [])) if (m && m.rig && !keep.has(m.rig)) giveBack(m.rig);
    S.crew = nc; S.gSide = nc.gunner ? nc.gunner.side : 'L';
    if (nc.pilot && nc.pilot.rig) { borrow(nc.pilot.rig); seatRig(nc.pilot, 'pilot'); }
    if (nc.gunner && nc.gunner.rig) { borrow(nc.gunner.rig); seatRig(nc.gunner, nc.gunner.side === 'R' ? 'gunR' : 'gunL'); }
    nc.pax.forEach((m, i) => { if (!m.rig) return; borrow(m.rig); seatRig(m, PAX[i] || 'pax3'); });
    crewVis();
  };
  function crewVis() { const low = S.q === 'low'; for (const m of S.crew.pax || []) if (m.rig && m.seat) m.rig.group.visible = !low; }
  function crewTick(dt) {
    const t = S.time, c = S.crew, pl = c.pilot;
    if (pl && pl.rig && pl.seat) { const r = pl.rig; r.stickX = clamp(S.rolV * 0.6 + S.rol * 0.5, -1, 1); r.stickY = clamp(S.pit * 1.4, -1, 1); r.coll = S.coll; r.pedal = clamp(S.yawV / 1.5, -1, 1); r.lookYaw = clamp(wrap(S.cam.yaw - S.h) * 0.6, -1, 1); r.steer = -r.pedal * 0.3;
      const pose = havePose('pilot') ? 'pilot' : 'drive'; try { r.setPose(pose, t, 1); } catch (e) {} r.group.visible = S.cam.vis !== 'cockpit'; }
    const gm = c.gunner; if (gm && gm.rig && gm.seat) { const gr = gunnerGun(); const r = gm.rig; if (gr) { r.aimYaw = gr.yaw.rotation.y; r.aimPitch = -gr.pitch.rotation.x; } const f = S.seat === 'gunner' ? S.gunG.firing : S.gunA.firing;
      try { r.setPose(havePose('gunner') ? 'gunner' : 'aim2', t, f ? 1 : 0); } catch (e) {} r.group.visible = !(S.seat === 'gunner' && S.cam.vis === 'gunner'); if (S.q !== 'high' && r.shadow) r.shadow.visible = false; }
    if (S.q !== 'low') for (const m of c.pax || []) if (m.rig && m.seat) { try { m.rig.setPose('sit', t + m.rig.group.id, 1); } catch (e) {} }
    boardTick(dt);
  }
  function havePose(n) { return !!(window.HModels && ((HModels.LA_POSES && HModels.LA_POSES.indexOf(n) >= 0) || (HModels.POSES && HModels.POSES.indexOf && HModels.POSES.indexOf(n) >= 0))); }
  // boarding: they run to the nearest door while landed (or climb in from below while hovering), then take the free seats
  F.board = function (list, o) {
    if (!S) return; o = o || {}; const Vs = scratch(), from = o.from ? xyz(o.from, {}) : null; S.rig.group.updateMatrixWorld(true);
    (list || []).forEach((m, i) => { if (!m || !m.rig) return; borrow(m.rig); const g = m.rig.group; if (g.parent) g.parent.remove(g); S.scene.add(g);
      const sx = from ? from.x + (i % 3 - 1) * 1.2 : g.position.x, sz = from ? from.z + ((i / 3) | 0) * 1.2 : g.position.z, sy = from ? from.y : g.position.y; g.position.set(sx, sy, sz);
      const side = (() => { const L = S.rig.anchors.doorL, R = S.rig.anchors.doorR; L.getWorldPosition(Vs.b); const dl = Vs.b.distanceToSquared(g.position); R.getWorldPosition(Vs.b); return dl < Vs.b.distanceToSquared(g.position) ? 'doorL' : 'doorR'; })();
      S.boarding.push({ m: { id: m.id, rig: m.rig }, t: 0, from: new TH.Vector3(sx, sy, sz), side, delay: i * 0.35, climb: !S.landed, dur: 0 }); });
  };
  function boardTick(dt) {
    if (!S.boarding.length && !S.dropping.length) return; const Vs = scratch();
    for (let i = S.boarding.length - 1; i >= 0; i--) { const b = S.boarding[i], g = b.m.rig.group; b.t += dt * fast(); if (b.t < b.delay) continue; const t = b.t - b.delay;
      S.rig.anchors[b.side].getWorldPosition(Vs.b); if (!b.dur) b.dur = b.climb ? 4 : Math.max(0.8, b.from.distanceTo(Vs.b) / 4.2);
      const k = sat(t / b.dur); if (b.climb) { const e = sstep(0, 1, k); g.position.lerpVectors(b.from, Vs.b, e); try { b.m.rig.setPose(havePose('vault') ? 'vault' : 'run', S.time, (k * 3) % 1); } catch (er) {} }
      else { g.position.lerpVectors(b.from, Vs.b, k); g.rotation.y = Math.atan2(Vs.b.x - b.from.x, Vs.b.z - b.from.z); try { b.m.rig.setPose('run', S.time, (t * 1.6) % 1); } catch (er) {} }
      if (k >= 1) { S.boarding.splice(i, 1); const used = new Set((S.crew.pax || []).map(p => p.seat)); let seat = PAX.find(s => !used.has(s)) || 'pax3'; const pm = { id: b.m.id, rig: b.m.rig }; S.crew.pax.push(pm); seatRig(pm, seat); crewVis();
        if (!S.boarding.length) emit('boarded', { ids: S.boardIds.splice(0).concat([b.m.id]) }); else S.boardIds.push(b.m.id); } }
    for (let i = S.dropping.length - 1; i >= 0; i--) { const d = S.dropping[i], g = d.rig.group; d.t += dt * fast(); const k = sat(d.t / d.dur);
      if (d.rappel) { const k1 = sat(k / 0.75); g.position.set(d.a.x, lerp(d.a.y, d.to.y, k1 * k1), d.a.z); if (k > 0.75) g.position.lerpVectors(Vs.c.set(d.a.x, d.to.y, d.a.z), d.to, (k - 0.75) / 0.25); }
      else g.position.lerpVectors(d.a, d.to, k);
      try { d.rig.setPose(k < 1 ? 'run' : 'idle', S.time, (d.t * 1.6) % 1); } catch (er) {}
      if (k >= 1) { S.dropping.splice(i, 1); if (!S.dropping.length) emit('dropped', { ids: S.dropIds.splice(0) }); } }
  }
  F.drop = function (ids, o) {
    if (!S) return; o = o || {}; const to = o.to ? xyz(o.to, {}) : { x: S.p.x + 8, y: S.supY, z: S.p.z }, Vs = scratch(); S.rig.group.updateMatrixWorld(true); let k = 0;
    for (const id of ids || []) { const L = S.crew.pax || []; let m = null, j = L.findIndex(p => p.id === id); if (j >= 0) { m = L[j]; L.splice(j, 1); } else if (S.crew.gunner && S.crew.gunner.id === id) { m = S.crew.gunner; S.crew.gunner = null; } if (!m || !m.rig) continue;
      const g = m.rig.group; g.getWorldPosition(Vs.b); if (g.parent) g.parent.remove(g); S.scene.add(g); g.position.copy(Vs.b); g.rotation.set(0, S.h, 0); m.seat = null;
      const tp = new TH.Vector3(to.x + (k % 2 ? 1.2 : -1.2) * Math.ceil(k / 2), to.y, to.z + ((k / 2) | 0) * 1.1), rappel = S.agl > 3;
      S.dropping.push({ id, rig: m.rig, a: Vs.b.clone(), to: tp, t: 0, dur: rappel ? 3.2 : 1.6, rappel }); S.dropIds.push(id); k++; }
  };

  /* ---- rotor wash: dust (or water rings) blown out under the disc near the ground */
  function washTick(dt) {
    const fx = S.fx; if (!fx || S.rpm < 0.5 || S.agl > 2.3 * FM_R()) return; S.washT -= dt; if (S.washT > 0) return; S.washT = S.q === 'low' ? 0.12 : 0.05;
    const k = sat(1 - S.agl / (2.3 * FM_R())) * S.rpm, a = rnd() * TAU, r = 3 + rnd() * 9, x = S.p.x + Math.sin(a) * r, z = S.p.z + Math.cos(a) * r, y = S.supY + 0.3;
    S.surfT -= dt * 20; if (S.surfT <= 0) { S.surfT = 1; const Vs = scratch(); Vs.e.set(S.p.x, S.p.y + 0.5, S.p.z); Vs.d.set(0, -1, 0); const h = S.world.ray(Vs.e, Vs.d, 60); S.surf = h ? h.mat : 'dirt'; }
    const water = S.surf === 'water'; fx.burst(water ? 'water' : 'dust', x, y, z, { n: 1, dir: [Math.sin(a), water ? 0.6 : 0.15, Math.cos(a)], spread: 0.3, speed: 6 + 8 * k, size: (water ? 1.8 : 3) * (0.6 + k), life: water ? 0.8 : 1.6, color: water ? undefined : '#b8ab90' });
  }

  /* ======================================================================= the flight HUD (DOM, 1280 x 720 logical px inside H.stage) + the touch buttons */
  // (g10) the phone's touch buttons: centre x, y and radius in stage px (the desktop / tablet layout is the one in hudOpen)
  const FLB_C = { cam: [1226, 306, 44], up: [1226, 410, 44], down: [1226, 514, 44], seat: [1110, 410, 44], land: [972, 380, 44], hook: [966, 494, 44], fire: [1100, 556, 64], rkt: [972, 660, 46], flare: [1226, 664, 44] };
  const CSS = `
  #fl-ui { position:absolute; inset:0; z-index:5; pointer-events:none; font-family:var(--body, Rubik, sans-serif); color:#e9fff0; overflow:hidden; user-select:none; -webkit-user-select:none; direction:ltr; }
  #fl-ui * { box-sizing:border-box; }
  #hhud.fl-on .hh-bl, #hhud.fl-on .hh-tr, #hhud.fl-on .hh-speed { display:none !important; }
  #fl-ui .g { --c:#8dffb0; color:var(--c); text-shadow:0 0 4px rgba(0,0,0,.9), 0 1px 2px #000; }
  .fl-ret { position:absolute; left:640px; top:calc(360px - var(--rdy, 0px)); width:0; height:0; }
  .fl-ret i { position:absolute; border:2px solid var(--c); border-radius:50%; width:34px; height:34px; left:-17px; top:-17px; box-shadow:0 0 3px #000, inset 0 0 2px #000; }
  .fl-ret b { position:absolute; width:4px; height:4px; left:-2px; top:-2px; background:var(--c); border-radius:50%; box-shadow:0 0 2px #000; }
  .fl-ret s { position:absolute; background:var(--c); box-shadow:0 0 2px #000; } .fl-ret s.a { width:12px; height:2px; left:-35px; top:-1px; } .fl-ret s.b { width:12px; height:2px; left:23px; top:-1px; } .fl-ret s.c { width:2px; height:10px; left:-1px; top:22px; }
  .fl-ret.foe { --c:#ff5a4a; } .fl-ret.off i { border-style:dashed; opacity:.6; } .fl-ret.hot { --c:#ffb020; }
  .fl-hm { position:absolute; left:640px; top:calc(360px - var(--rdy, 0px)); width:0; height:0; opacity:0; } .fl-hm i { position:absolute; width:12px; height:2.5px; background:#fff; left:-6px; top:-1px; box-shadow:0 0 3px #000; }
  .fl-hm i:nth-child(1){transform:rotate(45deg) translate(22px,0)} .fl-hm i:nth-child(2){transform:rotate(135deg) translate(22px,0)} .fl-hm i:nth-child(3){transform:rotate(225deg) translate(22px,0)} .fl-hm i:nth-child(4){transform:rotate(315deg) translate(22px,0)} .fl-hm.kill i { background:#ff4a3a; width:16px; left:-8px; }
  .fl-pip { position:absolute; width:14px; height:14px; margin:-7px 0 0 -7px; border:2px solid var(--c); transform:rotate(45deg); box-shadow:0 0 3px #000; left:0; top:0; }
  .fl-hor { position:absolute; left:640px; top:calc(360px - var(--rdy, 0px)); width:0; height:0; } .fl-hor i { position:absolute; left:-190px; width:130px; height:2px; background:var(--c); opacity:.55; box-shadow:0 0 2px #000; } .fl-hor i + i { left:60px; }
  .fl-hor u { position:absolute; left:-40px; width:80px; height:0; border-top:1px dashed var(--c); opacity:.35; }
  .fl-tape { position:absolute; top:12px; left:440px; width:400px; height:34px; overflow:hidden; border-bottom:2px solid rgba(141,255,176,.55); -webkit-mask-image:linear-gradient(90deg,transparent,#000 18%,#000 82%,transparent); mask-image:linear-gradient(90deg,transparent,#000 18%,#000 82%,transparent); }
  .fl-tape .s { position:absolute; top:0; left:0; height:34px; white-space:nowrap; font:700 13px/1 var(--body,sans-serif); }
  .fl-tape .s span { position:absolute; bottom:4px; transform:translateX(-50%); } .fl-tape .s span.k { font-size:17px; color:#fff; } .fl-tape .s span:after { content:''; position:absolute; left:50%; bottom:-4px; width:2px; height:6px; background:var(--c); }
  .fl-tape .m { position:absolute; left:199px; bottom:0; width:2px; height:12px; background:#fff; }
  .fl-hdg { position:absolute; top:48px; left:640px; transform:translateX(-50%); font:700 16px/1 var(--body,sans-serif); color:#fff; }
  .fl-top { position:absolute; top:72px; left:640px; transform:translateX(-50%); display:flex; gap:14px; align-items:center; font:700 14px/1 var(--body,sans-serif); letter-spacing:.5px; }
  .fl-top .hb { width:140px; height:8px; background:rgba(0,0,0,.5); border:1px solid rgba(141,255,176,.4); border-radius:4px; overflow:hidden; } .fl-top .hb i { display:block; height:100%; width:100%; background:linear-gradient(90deg,#4dff7a,#b8ff4d); }
  .fl-top .hb.low i { background:linear-gradient(90deg,#ff4a3a,#ffb020); } .fl-top .seat { padding:3px 9px; border:1px solid rgba(141,255,176,.5); border-radius:5px; background:rgba(0,0,0,.35); }
  .fl-top .tm { display:none; color:#fff; font-size:17px; } .fl-top .tm.on { display:block; } .fl-top .tm.red { color:#ff5a4a; }
  .fl-spd, .fl-alt { position:absolute; top:330px; width:110px; text-align:center; } .fl-spd { left:330px; } .fl-alt { left:840px; }
  .fl-spd b, .fl-alt b { display:block; font:400 34px/1 'Bebas Neue','Secular One',sans-serif; letter-spacing:1px; color:#fff; } .fl-spd small, .fl-alt small { display:block; font:700 11px/1.2 var(--body,sans-serif); letter-spacing:1px; }
  .fl-alt .r { color:#ffb020; } .fl-alt .r.low { color:#ff5a4a; } .fl-vs { position:absolute; left:952px; top:300px; width:6px; height:120px; background:rgba(0,0,0,.35); border-radius:3px; } .fl-vs i { position:absolute; left:0; width:6px; background:var(--c); border-radius:3px; }
  .fl-rad { position:absolute; left:18px; bottom:18px; width:176px; height:176px; border-radius:50%; overflow:hidden; background:rgba(6,14,10,.55); box-shadow:0 0 0 2px rgba(141,255,176,.45), 0 2px 10px rgba(0,0,0,.6); }
  .fl-rad canvas { width:100%; height:100%; display:block; }
  .fl-wp { position:absolute; right:24px; bottom:22px; width:230px; text-align:right; font:700 13px/1 var(--body,sans-serif); letter-spacing:.6px; }
  .fl-wp .row { display:block; margin-top:8px; } .fl-wp .row b { display:block; margin-bottom:4px; } .fl-wp .bar { height:7px; background:rgba(0,0,0,.5); border:1px solid rgba(141,255,176,.35); border-radius:4px; overflow:hidden; } .fl-wp .bar i { display:block; height:100%; width:0; background:linear-gradient(90deg,#ffd23f,#ff4a3a); }
  .fl-wp .pips { display:flex; gap:3px; justify-content:flex-end; } .fl-wp .pips u { width:9px; height:13px; border-radius:2px 2px 4px 4px; background:var(--c); box-shadow:0 0 2px #000; } .fl-wp .pips u.x { background:rgba(255,255,255,.15); }
  .fl-wp .rel { color:#ffb020; } .fl-wp .hot { color:#ff5a4a; }
  .fl-sl { position:absolute; left:26px; top:300px; width:190px; display:none; font:700 13px/1 var(--body,sans-serif); } .fl-sl.on { display:block; } .fl-sl .bar { height:8px; margin:4px 0 9px; background:rgba(0,0,0,.5); border:1px solid rgba(141,255,176,.35); border-radius:4px; overflow:hidden; } .fl-sl .bar i { display:block; height:100%; width:100%; background:#4dff7a; } .fl-sl .bar.s i { background:linear-gradient(90deg,#ffd23f,#ff4a3a); width:0; }
  .fl-sl .st { font-size:15px; color:#fff; }
  .fl-hv { position:absolute; left:640px; top:420px; transform:translateX(-50%); width:220px; text-align:center; display:none; font:700 14px/1 var(--body,sans-serif); } .fl-hv.on { display:block; } .fl-hv .bar { height:8px; margin-top:5px; background:rgba(0,0,0,.5); border:1px solid rgba(93,210,255,.6); border-radius:4px; overflow:hidden; } .fl-hv .bar i { display:block; height:100%; width:0; background:#5dd2ff; }
  .fl-hv.in .bar i { background:#5dff7a; }
  .fl-warn { position:absolute; left:640px; top:236px; transform:translateX(-50%); font:400 34px/1 'Bebas Neue','Secular One',sans-serif; letter-spacing:2px; color:#ff4a3a; text-shadow:0 0 8px rgba(0,0,0,.9), 0 2px 2px #000; opacity:0; white-space:nowrap; }
  .fl-lock { position:absolute; left:640px; top:196px; transform:translateX(-50%); font:700 17px/1 var(--body,sans-serif); letter-spacing:1.5px; color:#ff4a3a; border:2px solid #ff4a3a; padding:5px 12px; border-radius:4px; background:rgba(40,0,0,.45); opacity:0; white-space:nowrap; }
  .fl-toast { position:absolute; left:640px; top:282px; transform:translateX(-50%); font:400 28px/1 'Bebas Neue','Secular One',sans-serif; letter-spacing:1.5px; color:#fff; text-shadow:0 2px 4px #000; opacity:0; transition:opacity .3s; white-space:nowrap; }
  .fl-prompt { position:absolute; left:640px; top:478px; transform:translateX(-50%); background:rgba(4,12,8,.72); border:1px solid rgba(141,255,176,.5); border-radius:9px; padding:8px 16px; font:700 19px/1.1 var(--body,sans-serif); color:#fff; display:none; white-space:nowrap; } .fl-prompt.on { display:block; } .fl-prompt i { display:block; height:4px; margin-top:6px; background:rgba(255,255,255,.15); border-radius:2px; overflow:hidden; } .fl-prompt i b { display:block; height:100%; width:0; background:#8dffb0; }
  .fl-help { position:absolute; left:640px; top:100px; transform:translateX(-50%); font:600 14px/1.3 var(--body,sans-serif); color:rgba(255,255,255,.9); background:rgba(0,0,0,.42); padding:6px 14px; border-radius:8px; text-shadow:0 1px 2px #000; white-space:nowrap; transition:opacity .8s; }
  body:has(#pause:not([hidden])) #fl-ui { visibility:hidden; }
  [dir="rtl"] .fl-help, [dir="rtl"] .fl-prompt, [dir="rtl"] .fl-toast, [dir="rtl"] .fl-warn, [dir="rtl"] .fl-lock { direction:rtl; }
  .fl-marks { position:absolute; inset:0; }
  .fl-mk { position:absolute; left:0; top:0; display:none; --ac:#ff5a4a; }
  .fl-mk .br { position:absolute; left:calc(var(--s) * -0.5); top:calc(var(--s) * -0.5); width:var(--s); height:var(--s); border:2px solid var(--ac); -webkit-mask:linear-gradient(#000,#000) 0 0/30% 30% no-repeat, linear-gradient(#000,#000) 100% 0/30% 30% no-repeat, linear-gradient(#000,#000) 0 100%/30% 30% no-repeat, linear-gradient(#000,#000) 100% 100%/30% 30% no-repeat; mask:linear-gradient(#000,#000) 0 0/30% 30% no-repeat, linear-gradient(#000,#000) 100% 0/30% 30% no-repeat, linear-gradient(#000,#000) 0 100%/30% 30% no-repeat, linear-gradient(#000,#000) 100% 100%/30% 30% no-repeat; filter:drop-shadow(0 0 1px #000); }
  .fl-mk .hp { position:absolute; left:-18px; width:36px; height:3px; top:calc(var(--s) * 0.5 + 5px); background:rgba(0,0,0,.6); } .fl-mk .hp i { display:block; height:100%; background:var(--ac); }
  .fl-mk b { position:absolute; left:calc(var(--s) * 0.5 + 6px); top:-7px; font:700 12px/1 var(--body,sans-serif); color:var(--ac); text-shadow:0 1px 2px #000; white-space:nowrap; }
  .fl-mk.edge .br { border-radius:50%; -webkit-mask:none; mask:none; width:14px; height:14px; left:-7px; top:-7px; background:var(--ac); } .fl-mk.edge .hp { display:none; }
  .fl-mk.lead .br { border-radius:50%; -webkit-mask:none; mask:none; width:9px; height:9px; left:-4.5px; top:-4.5px; border-width:2px; } .fl-mk.lead b { display:none; }
  .fl-mk.obj .br { -webkit-mask:none; mask:none; transform:rotate(45deg); width:16px; height:16px; left:-8px; top:-8px; border-color:var(--ac); background:rgba(255,255,255,.18); } .fl-mk.obj b { color:var(--ac); top:14px; left:-40px; width:80px; text-align:center; font-size:calc(14px * var(--u, 1)); }
  .fl-mk.obj.edge .br { width:0; height:0; left:-12px; top:-11px; border:none; border-left:12px solid transparent; border-right:12px solid transparent; border-bottom:22px solid var(--ac); background:none; border-radius:0; transform:rotate(var(--a, 0rad)); transform-origin:12px 11px; filter:drop-shadow(0 0 2px #000); }
  .fl-mk.obj.nxt .br { width:9px; height:9px; left:-4.5px; top:-4.5px; opacity:.55; } .fl-mk.obj.nxt b { display:none; }
  .fl-mk.lock .br { animation:flk .25s steps(2) infinite; } @keyframes flk { 50% { opacity:.2; } }
  .fl-mk.tele .br { border-color:#fff; } .fl-mk.hit .br { border-color:#fff; }
  .fl-arc { position:absolute; left:640px; top:calc(360px - var(--rdy, 0px)); width:0; height:0; opacity:0; } .fl-arc i { position:absolute; left:-70px; top:-140px; width:140px; height:40px; border-top:5px solid #ff3a2a; border-radius:50% 50% 0 0 / 100% 100% 0 0; filter:drop-shadow(0 0 4px #ff3a2a); }
  .fl-fade { position:absolute; inset:0; background:#000; opacity:0; } .fl-hurt { position:absolute; inset:0; opacity:0; background:radial-gradient(ellipse at center, transparent 55%, rgba(200,20,10,.55)); }
  .fl-tb { position:absolute; inset:0; display:none; } #fl-ui.touch .fl-tb { display:block; }
  .fl-b { position:absolute; pointer-events:auto; touch-action:none; border-radius:50%; border:2px solid rgba(255,255,255,.55); background:rgba(10,20,14,.42); color:#fff; font:800 15px/1 var(--body,sans-serif); letter-spacing:.5px; padding:0; outline:none; -webkit-tap-highlight-color:transparent; text-shadow:0 1px 2px #000; }
  .fl-b.on { background:rgba(141,255,176,.45); border-color:#fff; } .fl-b.fire { background:rgba(190,30,20,.55); border-color:#ff9a8a; font-size:19px; } .fl-b.fire.on { background:rgba(255,70,50,.85); }
  .fl-b[hidden] { display:none; } .fl-b small { display:block; font-size:10px; opacity:.8; margin-top:2px; }
  #fl-ui.touch .fl-rad { bottom:auto; top:12px; left:auto; right:84px; width:150px; height:150px; } [dir="rtl"] #fl-ui.touch .fl-rad { right:auto; left:84px; }
  /* on a phone the weapons and sling panels sit on the left in both languages (the action buttons own the right side), stacked under the radar / objective */
  #fl-ui.touch .fl-wp, [dir="rtl"] #fl-ui.touch .fl-wp { bottom:auto; top:calc(30px + 136px * var(--u, 1) + var(--fl-wdy, 0px)); right:auto; left:22px; width:180px; font-size:12px; text-align:left; } #fl-ui.touch .fl-wp .row { margin-top:5px; } #fl-ui.touch .fl-wp .pips { justify-content:flex-start; }
  #fl-ui.touch .fl-sl, [dir="rtl"] #fl-ui.touch .fl-sl { top:calc(30px + 244px * var(--u, 1)); right:auto; left:30px; width:176px; } #fl-ui.touch .fl-help { top:auto; bottom:12px; left:40%; white-space:normal; max-width:560px; text-align:center; }
  .fl-touch #lk-ui .lk-sub, #fl-ui.touch .fl-sub { left:44%; max-width:600px; }
  .fl-stick { position:absolute; width:140px; height:140px; margin:-70px 0 0 -70px; border-radius:50%; box-shadow:inset 0 0 0 3px rgba(255,255,255,.3); display:none; } .fl-stick i { position:absolute; left:40px; top:40px; width:60px; height:60px; border-radius:50%; background:rgba(255,210,63,.6); }
  #fl-ui.touch .fl-spd { left:300px; } #fl-ui.touch .fl-alt { left:870px; } #fl-ui.touch .fl-vs { left:982px; } #stage.compact #fl-ui.touch .fl-alt { left:836px; } /* (g10) clear of the phone LAND button */
  .fl-sub { position:absolute; left:50%; bottom:44px; transform:translateX(-50%); max-width:900px; text-align:center; font:600 22px/1.3 var(--body,sans-serif); color:#fff; text-shadow:0 2px 3px #000; background:rgba(0,0,0,.42); padding:6px 16px; border-radius:8px; display:none; } .fl-sub.on { display:block; } .fl-sub b { margin-inline-end:8px; }
  /* legibility on small screens (flyqa): the small-text panels follow the stage's --u (1 on a full-size screen, ~1.48 on a phone), as hhud's panels do */
  .fl-top { transform:translateX(-50%) scale(var(--u, 1)); transform-origin:top center; } .fl-hdg { font-size:calc(16px * var(--u, 1)); }
  .fl-help { top:calc(72px + 28px * var(--u, 1)); transform:translateX(-50%) scale(var(--u, 1)); transform-origin:top center; }
  .fl-spd small, .fl-alt small { font-size:calc(11px * var(--u, 1)); } .fl-mk b { font-size:calc(12px * var(--u, 1)); }
  .fl-wp { transform:scale(var(--u, 1)); transform-origin:bottom right; } .fl-sl { transform:scale(var(--u, 1)); transform-origin:top left; }
  .fl-hv, .fl-prompt { transform:translateX(-50%) scale(var(--u, 1)); transform-origin:top center; } .fl-lock { transform:translateX(-50%) scale(var(--u, 1)); transform-origin:bottom center; }
  #fl-ui.touch .fl-wp { transform-origin:top left; }
  #fl-ui.touch .fl-help { top:auto; bottom:12px; transform-origin:bottom center; max-width:calc(560px / var(--u, 1)); }
  #fl-ui.touch .fl-tape, #fl-ui.touch .fl-hdg, #fl-ui.touch .fl-top { translate:var(--fl-dx, 0px) 0; }
  /* (g10) phones: every touch button at least 88 stage px across (46 screen px at 667x375) and 16 stage px (8+ screen px) from the next */
  ${Object.entries(FLB_C).map(([n, p]) => `#stage.compact #fl-ui .fl-b[data-b=${n}] { left:${p[0] - p[2]}px !important; top:${p[1] - p[2]}px !important; width:${2 * p[2]}px !important; height:${2 * p[2]}px !important; }`).join('\n  ')}
  #stage.compact #fl-ui .fl-b { font-size:19px; } #stage.compact #fl-ui .fl-b.fire { font-size:24px; }
  `;
  const HUD = { el: null, $: null, c: {}, marks: [], arcs: [], toastT: 0, warnT: 0, warnK: '', helpT: 0, subT: 0 };
  function injectCss() { if (document.getElementById('fl-css')) return; const s = document.createElement('style'); s.id = 'fl-css'; s.textContent = CSS; document.head.appendChild(s); }
  function hudOpen() {
    injectCss(); const H = S.H, el = document.createElement('div'); el.id = 'fl-ui'; HUD.el = el; HUD.dx = 0; HUD.fitT = 0;
    const B = (n, label, x, y, r, extra) => `<button class="fl-b ${n}" data-b="${n}" tabindex="-1" type="button" style="left:${x - r}px;top:${y - r}px;width:${2 * r}px;height:${2 * r}px"${extra || ''}>${label}</button>`;
    let tape = ''; const L = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' }; for (let d = -360; d <= 720; d += 15) { const n = ((d % 360) + 360) % 360; tape += `<span style="left:${(d + 360) * 4}px" class="${L[n] ? 'k' : ''}">${L[n] || (n % 30 === 0 ? n : '')}</span>`; }
    el.innerHTML = `<div class="fl-marks"></div><div class="fl-hor g"><i></i><i></i><u></u></div>
      <div class="fl-ret g"><i></i><b></b><s class="a"></s><s class="b"></s><s class="c"></s></div><div class="fl-hm"><i></i><i></i><i></i><i></i></div><div class="fl-pip g"></div>
      <div class="fl-tape g"><div class="s">${tape}</div><div class="m"></div></div><div class="fl-hdg"></div>
      <div class="fl-top g"><span class="hl">${tx('fl_hull')}</span><div class="hb"><i></i></div><span class="seat"></span><span class="tm"></span></div>
      <div class="fl-spd g"><b>0</b><small>${tx('fl_spd')}</small></div><div class="fl-alt g"><b>0</b><small>${tx('fl_alt')} ${tx('fl_m')}</small><small class="r"></small></div><div class="fl-vs g"><i></i></div>
      <div class="fl-rad"><canvas width="190" height="190"></canvas></div>
      <div class="fl-wp g"><div class="row"><b class="gn">${tx('fl_gun')}</b><div class="bar"><i></i></div></div><div class="row"><b class="rk">${tx('fl_rkt')}</b><div class="pips rp"></div></div><div class="row"><b class="fl">${tx('fl_flr')}</b><div class="pips fp"></div></div></div>
      <div class="fl-sl g"><span>${tx('fl_load')}</span><div class="bar"><i></i></div><span>${tx('fl_cable')}</span><div class="bar s"><i></i></div><div class="st"></div></div>
      <div class="fl-hv g"><span>${tx('fl_hover')}</span><div class="bar"><i></i></div></div>
      <div class="fl-lock">${tx('fl_lock')}</div><div class="fl-warn"></div><div class="fl-toast"></div><div class="fl-prompt"><span></span><i><b></b></i></div><div class="fl-help"></div>
      <div class="fl-arc"><i></i></div><div class="fl-arc"><i></i></div><div class="fl-arc"><i></i></div><div class="fl-hurt"></div><div class="fl-sub"></div>
      <div class="fl-tb"><div class="fl-stick"><i></i></div>${B('fire', tx('fl_t_gun'), 1150, 575, 64)}${B('rkt', tx('fl_t_rkt'), 1018, 650, 46)}${B('flare', tx('fl_t_flr'), 1236, 668, 38)}${B('up', '▲', 1234, 368, 42)}${B('down', '▼', 1234, 466, 42)}
        ${B('seat', tx('fl_t_seat'), 1124, 442, 34)}${B('hook', tx('fl_t_hook'), 1032, 528, 34, ' hidden')}${B('land', tx('fl_t_land'), 930, 610, 38, ' hidden')}${B('cam', tx('fl_t_cam'), 1236, 290, 28)}</div><div class="fl-fade"></div>`;
    (H.stage || document.body).appendChild(el);
    const q = s => el.querySelector(s), qa = s => Array.from(el.querySelectorAll(s));
    HUD.$ = { ret: q('.fl-ret'), hm: q('.fl-hm'), pip: q('.fl-pip'), hor: q('.fl-hor'), tape: q('.fl-tape .s'), hdg: q('.fl-hdg'), hb: q('.fl-top .hb'), hbI: q('.fl-top .hb i'), seat: q('.fl-top .seat'), tm: q('.fl-top .tm'),
      spd: q('.fl-spd b'), alt: q('.fl-alt b'), ralt: q('.fl-alt .r'), vs: q('.fl-vs i'), rad: q('.fl-rad canvas'), radBox: q('.fl-rad'), heat: q('.fl-wp .bar i'), gn: q('.fl-wp .gn'), rk: q('.fl-wp .rk'), rp: q('.fl-wp .rp'), fp: q('.fl-wp .fp'), fl: q('.fl-wp .fl'),
      sl: q('.fl-sl'), slHp: q('.fl-sl .bar i'), slS: q('.fl-sl .bar.s i'), slSt: q('.fl-sl .st'), hv: q('.fl-hv'), hvI: q('.fl-hv .bar i'), lock: q('.fl-lock'), warn: q('.fl-warn'), toast: q('.fl-toast'), prompt: q('.fl-prompt'), promptT: q('.fl-prompt span'), promptB: q('.fl-prompt i b'),
      help: q('.fl-help'), arcs: qa('.fl-arc'), hurt: q('.fl-hurt'), marks: q('.fl-marks'), fade: q('.fl-fade'), sub: q('.fl-sub'), tb: q('.fl-tb'), stick: q('.fl-stick'), stickI: q('.fl-stick i') };
    HUD.$.rp.innerHTML = '<u></u>'.repeat(WP.rkN); HUD.$.fp.innerHTML = '<u></u>'.repeat(WP.flN); HUD.rpU = Array.from(HUD.$.rp.children); HUD.fpU = Array.from(HUD.$.fp.children);
    HUD.c = {}; HUD.marks = []; HUD.arcs = HUD.$.arcs.map(e => ({ el: e, t: 0, a: 0 })); HUD.helpT = S.o.help === false ? 0 : 11; HUD.btn = {}; HUD.helpK = null;
    const tb = S.tb; for (const b of qa('.fl-b')) { const n = b.dataset.b; HUD.btn[n] = b;
      const down = e => { if (!S) return; e.preventDefault(); e.stopPropagation(); try { b.setPointerCapture(e.pointerId); } catch (er) {} b._pid = e.pointerId; b._x = e.clientX; b._y = e.clientY; Input.touchMode = true; b.classList.add('on');
        if (n === 'fire') tb.fire = true; else if (n === 'rkt') tb.rkt = true; else if (n === 'up') tb.up = true; else if (n === 'down') tb.down = true; else if (n === 'hook') { tb.hookHeld = true; tb.p.hook = true; } else tb.p[n] = true; };
      const move = e => { if (!S || b._pid !== e.pointerId) return; if (n === 'fire' || n === 'rkt') { const k = 1280 / ((S.H.stage && S.H.stage.getBoundingClientRect().width) || 1280); tb.dx += (e.clientX - b._x) * k; tb.dy += (e.clientY - b._y) * k; } b._x = e.clientX; b._y = e.clientY; };
      const up = e => { if (b._pid !== e.pointerId) return; b._pid = null; b.classList.remove('on'); if (!S) return; if (n === 'fire') tb.fire = false; else if (n === 'rkt') tb.rkt = false; else if (n === 'up') tb.up = false; else if (n === 'down') tb.down = false; else if (n === 'hook') tb.hookHeld = false; };
      b.addEventListener('pointerdown', down); b.addEventListener('pointermove', move); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('contextmenu', e => e.preventDefault()); }
    const hh = document.getElementById('hhud'); if (hh) hh.classList.add('fl-on');
    hudHelp();
  }
  function hudClose() { try { frameOff(S && S.H && S.H.camera); } catch (e) {} FR.rig = null; FR.cr = null; FR.topS = 0; FR.botS = 1; if (HUD.el) { HUD.el.remove(); HUD.el = null; } HUD.$ = null; const hh = document.getElementById('hhud'); if (hh) hh.classList.remove('fl-on'); try { if (S && S.H.stage) S.H.stage.classList.remove('fl-touch'); } catch (e) {} }
  function hudToast(text) { if (!HUD.$ || !S || S.o.hud === false) return; HUD.$.toast.textContent = text; HUD.$.toast.style.opacity = 1; HUD.toastT = 2; }
  function hudWarn(key, sec) { if (!S) return; HUD.warnK = key; HUD.warnT = sec || 1.5; if (HUD.$) HUD.$.warn.textContent = tx(key); }
  function hitFrom(x, z) { if (!S) return; const a = wrap(Math.atan2(x - S.p.x, z - S.p.z) - S.cam.yaw); let b = HUD.arcs[0]; for (const r of HUD.arcs) if (r.t < b.t) b = r; if (b) { b.t = 0.9; b.a = a; } S.hud.hurt = Math.min(1, S.hud.hurt + 0.25); if (S.time - S.hitSayT > 9) { S.hitSayT = S.time; say(pilotId(), pick('fl_p_hit'), { bark: true }); } }
  function setT(k, el, v) { if (HUD.c[k] !== v) { HUD.c[k] = v; el.textContent = v; } }
  function setC(k, el, v) { if (HUD.c[k] !== v) { HUD.c[k] = v; el.className = v; } }
  function setS(k, el, p, v) { if (HUD.c[k] !== v) { HUD.c[k] = v; el.style[p] = v; } }
  const _pj = { x: 0, y: 0, on: false, edge: false, d: 0 };
  function project(x, y, z, clampEdge) { const c = S.H.camera, e = c.matrixWorldInverse.elements, p = c.projectionMatrix.elements, vx = e[0] * x + e[4] * y + e[8] * z + e[12], vy = e[1] * x + e[5] * y + e[9] * z + e[13], vz = e[2] * x + e[6] * y + e[10] * z + e[14];
    let nx, ny; const behind = vz > -0.1; if (behind) { const l = hyp(vx, vy) || 1; nx = vx / l * 2; ny = vy / l * 2; } else { nx = p[0] * vx / -vz; ny = p[5] * vy / -vz; }
    _pj.edge = behind || Math.abs(nx) > 0.95 || Math.abs(ny) > 0.92; _pj.on = !_pj.edge; _pj.d = -vz; if (_pj.edge && clampEdge) { const k = Math.max(Math.abs(nx) / 0.86, Math.abs(ny) / 0.7); nx /= k; ny /= k; }
    _pj.x = (nx * 0.5 + 0.5) * 1280; _pj.y = (1 - (ny * 0.5 + 0.5)) * 720; return _pj; }
  function mark(i) { let m = HUD.marks[i]; if (!m) { const d = document.createElement('div'); d.className = 'fl-mk'; d.innerHTML = '<div class="br"></div><div class="hp"><i></i></div><b></b>'; HUD.$.marks.appendChild(d); m = HUD.marks[i] = { el: d, hp: d.children[1].firstChild, b: d.lastChild, c: {} }; } return m; }
  function setMark(i, cls, x, y, s, txt, col, hp) { const m = mark(i), c = m.c; if (!c.on) { m.el.style.display = 'block'; c.on = true; } if (c.cls !== cls) { c.cls = cls; m.el.className = 'fl-mk ' + cls; } m.el.style.transform = 'translate(' + (x | 0) + 'px,' + (y | 0) + 'px)';
    if (c.s !== s) { c.s = s; m.el.style.setProperty('--s', s + 'px'); } if (c.t !== txt) { c.t = txt; m.b.textContent = txt; } if (c.col !== col) { c.col = col; m.el.style.setProperty('--ac', col); } const hw = hp === null ? '' : ((hp * 100) | 0) + '%'; if (c.hp !== hw) { c.hp = hw; m.hp.parentNode.style.display = hp === null ? 'none' : ''; m.hp.style.width = hw; } }
  // on a phone HHud's objective panel (wide, scaled up) reaches under the heading tape and the hull / seat row: slide that
  // top cluster into the free gap between the objective and the radar (sky QA: the objective's lines ran into 'PILOT · IDO')
  function hudFitTop(touch) {
    const el = HUD.el, $ = HUD.$; if (!el || !$) return; const cur = HUD.dx || 0;
    const o = touch ? document.querySelector('#hhud .hh-obj') : null; let dx = 0;
    if (o && !o.hidden) {
      const B = o.getBoundingClientRect(), T = $.tape.parentNode.getBoundingClientRect(), P = $.hb.parentNode.getBoundingClientRect(), Rd = $.radBox.getBoundingClientRect(), E = el.getBoundingClientRect();
      const k = E.width / (el.offsetWidth || E.width) || 1, sh = cur * k, L = Math.min(T.left, P.left) - sh, Rr = Math.max(T.right, P.right) - sh;   // the cluster where it stands unshifted
      if (B.width && B.top < P.bottom && L < B.right && Rr > B.left) {
        const right = (B.left + B.right) / 2 > (L + Rr) / 2, g0 = right ? (Rd.width ? Rd.right : E.left) + 6 : B.right + 6, g1 = right ? B.left - 6 : (Rd.width ? Rd.left : E.right) - 6;
        dx = Math.round(((g0 + g1) / 2 - (L + Rr) / 2) / k);
      }
    }
    if (dx !== cur) { HUD.dx = dx; el.style.setProperty('--fl-dx', dx + 'px'); }
    // (g5) touch, left-to-right: a long objective list (three goals on two lines each at 667x375) ran over the gun / rockets panel
    // under it; the panel steps down below the list (and back up when the list is short again)
    const wp = el.querySelector('.fl-wp'); let dy = 0; if (o && !o.hidden && wp) { const B = o.getBoundingClientRect(), E = el.getBoundingClientRect(), k = E.height / (el.offsetHeight || E.height) || 1, W = wp.getBoundingClientRect(), top0 = W.top - (HUD.wdy || 0) * k;
      if (B.width && W.left < B.right && W.right > B.left && B.bottom + 4 > top0) dy = Math.min(Math.round((B.bottom + 6 - top0) / k), Math.max(0, Math.round((E.bottom - top0 - W.height) / k) - 8)); }
    if (dy !== (HUD.wdy || 0)) { HUD.wdy = dy; el.style.setProperty('--fl-wdy', dy + 'px'); }
  }
  function hudTick(dt) {
    const $ = HUD.$; if (!$) return; const C = HUD.c, H = S.H, P = S.p, V = S.v, touch = S.touch, show = S.o.hud !== false && !S.shot && !S.hideHud;
    if (C.show !== show) { C.show = show; HUD.el.style.visibility = show ? '' : 'hidden'; } if (!show) return;
    HUD.fitT = (HUD.fitT || 0) - dt; if (HUD.fitT <= 0) { HUD.fitT = 0.3; hudFitTop(touch); }
    if (C.touch !== touch) { C.touch = touch; HUD.el.classList.toggle('touch', touch); if (H.stage) H.stage.classList.toggle('fl-touch', touch); hudHelp(); }
    const spd = hyp(V.x, V.z), cv = S.cam.vis, gunner = S.seat === 'gunner';
    // reticle: red over a hostile, dashed when the gun cannot reach, amber when the gun is hot
    const A = S.aim, g = gunner ? S.gunG : S.gunP; setC('ret', $.ret, 'fl-ret g' + (A.ent && A.ent.hostile && A.ent.alive ? ' foe' : '') + (g.off > 0.05 ? ' off' : '') + (g.over ? ' hot' : ''));
    S.hud.hitM = Math.max(0, S.hud.hitM - dt); S.hud.killM = Math.max(0, S.hud.killM - dt); setS('hm', $.hm, 'opacity', S.hud.killM > 0 ? '1' : S.hud.hitM > 0 ? '0.9' : '0'); setC('hmc', $.hm, 'fl-hm' + (S.hud.killM > 0 ? ' kill' : ''));
    // the rocket pip (pilot)
    if (!gunner && S.rk.n > 0 && S.rk.rel <= 0) { const d = F.rocketPip(); const pj = project(P.x + d.x * 400, P.y + 0.8 + d.y * 400, P.z + d.z * 400); setS('pipv', $.pip, 'display', pj.on ? '' : 'none'); if (pj.on) $.pip.style.transform = 'translate(' + (pj.x | 0) + 'px,' + (pj.y | 0) + 'px) rotate(45deg)'; } else setS('pipv', $.pip, 'display', 'none');
    // the horizon bars (roll + pitch) and the heading tape
    const camH = (((S.cam.yaw * 180 / PI * -1 + 180) % 360) + 360) % 360;
    if (cv !== 'cockpit') { $.hor.style.transform = 'translateY(' + clamp(S.pit * 220, -150, 150).toFixed(1) + 'px) rotate(' + (-S.rol * 57.3).toFixed(1) + 'deg)'; setS('horv', $.hor, 'display', ''); } else setS('horv', $.hor, 'display', 'none');
    $.tape.style.transform = 'translateX(' + (200 - (camH + 360) * 4).toFixed(1) + 'px)'; setT('hdg', $.hdg, String(Math.round(camH) % 360).padStart(3, '0') + '°');
    // hull, seat, timer
    const hp = S.hp; setS('hb', $.hbI, 'width', ((hp * 100) | 0) + '%'); setC('hbc', $.hb, 'hb' + (hp < 0.3 ? ' low' : '')); setT('seat', $.seat, tx(gunner ? 'fl_seat_gunner' : 'fl_seat_pilot') + ' · ' + nameOf(gunner ? (S.crew.gunner ? S.crew.gunner.id : 'hadar') : pilotId()) + (gunner ? ' · ' + tx('fl_auto') : ''));
    if (S.timer) { const t = Math.max(0, S.timer.t), s = Math.ceil(t); setT('tm', $.tm, ((s / 60) | 0) + ':' + String(s % 60).padStart(2, '0')); setC('tmc', $.tm, 'tm on' + (t < 15 ? ' red' : '')); } else setC('tmc', $.tm, 'tm');
    // speed, altitude, radar altitude near the ground, the climb bar
    setT('spd', $.spd, String(Math.round(spd * 3.6))); const alt = Math.round(P.y - (S.world.lm && S.world.lm.base || 0)); setT('alt', $.alt, String(alt)); const ag = S.agl;
    setT('ralt', $.ralt, ag < 60 ? 'R ' + ag.toFixed(ag < 10 ? 1 : 0) : ''); setC('raltc', $.ralt, 'r' + (ag < 8 && !S.grounded && spd > 10 ? ' low' : ''));
    const vs = clamp(V.y / 15, -1, 1); $.vs.style.top = (vs > 0 ? 60 - vs * 60 : 60) + 'px'; $.vs.style.height = Math.abs(vs * 60).toFixed(1) + 'px';
    // weapons
    const ht = g.heat; setS('heat', $.heat, 'width', ((ht * 100) | 0) + '%'); setC('gnc', $.gn, 'gn' + (g.over ? ' hot' : '')); setT('gnt', $.gn, tx('fl_gun') + (g.over ? ' · ' + tx('fl_hot') : ''));
    const rn = gunner ? 0 : S.rk.n; if (C.rn !== rn) { C.rn = rn; HUD.rpU.forEach((u, i) => { u.className = i < rn ? '' : 'x'; }); } setT('rkt', $.rk, tx('fl_rkt') + (S.rk.rel > 0 ? ' · ' + tx('fl_reload') : ' ' + rn + '/' + WP.rkN)); setC('rkc', $.rk, 'rk' + (S.rk.rel > 0 ? ' rel' : ''));
    const fn = S.fl.n; if (C.fn !== fn) { C.fn = fn; HUD.fpU.forEach((u, i) => { u.className = i < fn ? '' : 'x'; }); }
    // the sling
    const L = S.sl, slOn = L.state !== 'up'; setC('slc', $.sl, 'fl-sl g' + (slOn ? ' on' : '')); if (slOn) { setS('slhp', $.slHp, 'width', ((L.hp * 100) | 0) + '%'); setS('sls', $.slS, 'width', ((L.strain * 100) | 0) + '%'); setT('slst', $.slSt, L.state === 'lowered' ? tx('fl_hookdown') : L.state === 'attached' ? tx('fl_hooked') : L.state === 'pinned' ? tx('fl_strain') : L.state === 'delivered' ? tx('fl_delivered') : L.state === 'lost' || L.lostPending ? tx('fl_lost') : tx('fl_released')); }
    // the hover hold
    const hv = S.hoverT.find(h => !h.done); setC('hvc', $.hv, 'fl-hv g' + (hv ? ' on' : '') + (hv && hv.inside ? ' in' : '')); if (hv) setS('hvw', $.hvI, 'width', ((hv.k * 100) | 0) + '%');
    // warnings: the lock, PULL UP, bounds, short messages
    const lk = S.lockK; setS('lk', $.lock, 'opacity', lk > 0 ? (S.missileIn ? (Math.sin(S.time * 30) > 0 ? '1' : '0.3') : (0.6 + 0.4 * Math.sin(S.time * 12)).toFixed(2)) : '0'); setT('lkt', $.lock, tx(S.missileIn ? 'fl_missile' : 'fl_lock'));
    let wk = ''; if (HUD.warnT > 0) { HUD.warnT -= dt; wk = HUD.warnK; } else if ((S.pull > 0.25 || S.tti < 3.2) && spd > 15) { wk = 'fl_pull'; if (!HUD.pullOn) { HUD.pullOn = true; sfx('heliAlarm', { kind: 'pull' }); } } else if (S.bnd) wk = 'fl_bounds';
    if (wk !== 'fl_pull') HUD.pullOn = false;
    setT('warn', $.warn, wk ? tx(wk) : ''); setS('warnO', $.warn, 'opacity', wk ? (Math.sin(S.time * 10) > -0.3 ? '1' : '0.5') : '0');
    if (HUD.toastT > 0) { HUD.toastT -= dt; if (HUD.toastT <= 0) $.toast.style.opacity = 0; }
    // (g10) touch: the help line sits in the subtitle band, so it waits (hidden, its time held) while a subtitle is up,
    // and 1.2 s after one ends (the subtitle's fade-out, and the gap to the next line of a conversation: no flicker)
    const subOn = touch && ($.sub.classList.contains('on') || (((HUD.lkSub && HUD.lkSub.isConnected) || (HUD.lkSub = document.querySelector('#lk-ui .lk-sub'))) && HUD.lkSub.classList.contains('on')));
    HUD.subHold = subOn ? 1.2 : Math.max(0, (HUD.subHold || 0) - dt); const subUp = subOn || HUD.subHold > 0;
    setS('helpV', $.help, 'visibility', subUp ? 'hidden' : '');
    hudHelp(); if (HUD.helpT > 0) { if (!subUp) HUD.helpT -= dt; setS('helpO', $.help, 'opacity', HUD.helpT > 0.8 && !subUp ? '1' : '0'); } else setS('helpO', $.help, 'opacity', '0');
    for (const r of HUD.arcs) { r.t = Math.max(0, r.t - dt); r.el.style.opacity = r.t > 0 ? Math.min(1, r.t * 2).toFixed(2) : '0'; if (r.t > 0) r.el.style.transform = 'rotate(' + (-r.a * 57.3).toFixed(0) + 'deg)'; }
    S.hud.hurt = Math.max(0, S.hud.hurt - dt * 0.8); setS('hurt', $.hurt, 'opacity', (Math.max(S.hud.hurt * 0.8, hp < 0.3 ? 0.25 + 0.15 * Math.sin(S.time * 5) : 0)).toFixed(2));
    // the prompt: the engine start, lift off, the hook release
    promptTick(); markTick(); radarTick(dt);
    // touch buttons that only make sense sometimes
    if (touch) { const st = Input.sticks.move; if (st) { $.stick.style.display = 'block'; $.stick.style.left = clamp(st.ox, 80, 560) + 'px'; $.stick.style.top = clamp(st.oy, 80, 640) + 'px'; const v = Input.stickVec('move', 0); $.stickI.style.transform = 'translate(' + (v.x * 45).toFixed(0) + 'px,' + (v.y * 45).toFixed(0) + 'px)'; } else if ($.stick.style.display !== 'none') $.stick.style.display = 'none'; }
    if (HUD.subT > 0) { HUD.subT -= dt; if (HUD.subT <= 0) $.sub.className = 'fl-sub'; }
    if (touch && HUD.btn) { const hk = S.sl.state !== 'up' || !!S.o.hook; if (C.hk !== hk) { C.hk = hk; HUD.btn.hook.hidden = !hk; } const ld = !gunner && ((S.agl < 30 && spd < 14 && !S.grounded) || S.landed || ((!!landPad() || !!landZone()) && S.eng === 'on')); if (C.ld !== ld) { C.ld = ld; HUD.btn.land.hidden = !ld; } const rk = !gunner; if (C.rkb !== rk) { C.rkb = rk; HUD.btn.rkt.hidden = !rk; } }
  }
  // (g5) the help line names the controls of this level's scheme in the input the player is using (keys / keys + mouse / touch)
  function inMode() { return Input.touchMode ? 'touch' : S && S.mouseUsed ? 'mouse' : 'keys'; }
  function helpKey() { const m = inMode(), g = S.seat === 'gunner';
    if (LV.scheme === 'strafe') return g ? (m === 'touch' ? 'fl_helpGT' : 'fl_helpG') : m === 'touch' ? 'fl_helpT' : 'fl_help';
    if (g) return m === 'touch' ? 'fl_helpGTS' : m === 'mouse' ? 'fl_helpG' : 'fl_helpGK';
    return m === 'touch' ? 'fl_helpTS' : m === 'mouse' ? 'fl_helpM' : 'fl_helpK'; }
  function hudHelp() { if (!S || !HUD.$) return; const k = helpKey(); if (HUD.helpK !== k) { if (HUD.helpK && S.o.help !== false) HUD.helpT = Math.max(HUD.helpT, 6); HUD.helpK = k; HUD.$.help.textContent = tx(k); } }
  F.inMode = () => S ? inMode() : (typeof Input !== 'undefined' && Input.touchMode ? 'touch' : 'keys');
  function promptTick() {
    const $ = HUD.$; let t = '', k = -1;
    if (S.eng === 'off' && S.grounded && !S.frozen) { t = tx(S.touch ? 'fl_p_startT' : 'fl_p_start'); k = sat(S.engHold / 0.35) * 0.1; }
    else if (S.eng === 'start') { t = tx('fl_starting', { n: Math.round(S.rpm * 100) }); k = S.rpm; }
    else if (S.landed && S.eng === 'on' && S.time - S.landedT0 > 1.2 && !S.everAir && !S.frozen) { t = tx(S.touch ? 'fl_p_liftT' : 'fl_p_lift'); }
    else if ((S.sl.state === 'attached' || S.sl.state === 'pinned') && S.sl.holdG > 0) { t = tx('fl_released'); k = S.sl.holdG; }
    else if (S.seat === 'pilot' && S.eng === 'on' && !S.frozen && !S.dead && landZone()) t = tx(S.autoZone ? (S.touch ? 'fl_q_zoningT' : 'fl_q_zoning') : S.touch ? 'fl_q_zoneT' : 'fl_q_zone');
    else if (S.seat === 'pilot' && S.eng === 'on' && !S.frozen && !S.dead && !S.landed && landPad()) t = tx(S.autoLand ? (S.touch ? 'fl_q_landingT' : 'fl_q_landing') : S.touch ? 'fl_q_landT' : 'fl_q_land');
    setC('pr', $.prompt, 'fl-prompt' + (t ? ' on' : '')); setT('prt', $.promptT, t); setS('prb', $.promptB.parentNode, 'display', k >= 0 ? '' : 'none'); if (k >= 0) setS('prw', $.promptB, 'width', ((k * 100) | 0) + '%');
  }
  // brackets on what you can shoot, lead pips on helicopters, the objective, edge markers. On screen, a target within 40 px of a nearer
  // one of the same colour joins its bracket (a count: x3); the distance shows on the nearest hostile and on locked targets only, and no
  // label is drawn inside the top HUD band (y < 96: the heading tape, the seat chip, the hull bar)
  const _mk = [];
  function markTick() {
    let i = 0, nM = 0, near = null, nearD = 1e9; const P = S.p, cam = S.H.camera.position, maxM = S.q === 'low' ? 14 : 24;
    const add = (e) => { if (nM >= 64) return; const d = hyp(e.x - cam.x, e.y - cam.y, e.z - cam.z); if (d > (e.air ? 2200 : 1400)) return; const col = e.friend ? '#4da3ff' : (FACTION[e.faction] || FACTION.enemy).col;
      const pj = project(e.x, e.y + e.cy, e.z, e.air); if (!pj.on && !e.air && !e.friend) return; if (!pj.on && !(e.air && e.hostile)) return;
      const q = _mk[nM] || (_mk[nM] = {}); nM++; q.e = e; q.d = d; q.x = pj.x; q.y = pj.y; q.on = pj.on; q.pd = pj.d; q.col = col; q.n = 1; q.head = true; q.lock = e.lock > 0.05 || e.tele > 0;
      if (e.hostile && !e.friend && d < nearD) { nearD = d; near = q; } };
    for (const e of S.air) if (e.alive) add(e); for (const e of S.ground) if (e.alive && e.hostile) add(e); for (const f of S.friends) if (f.alive) add(f);
    for (let a = 1; a < nM; a++) { const q = _mk[a]; let b = a - 1; while (b >= 0 && _mk[b].d > q.d) { _mk[b + 1] = _mk[b]; b--; } _mk[b + 1] = q; }
    for (let a = 1; a < nM; a++) { const q = _mk[a]; if (!q.on) continue; for (let b = 0; b < a; b++) { const h = _mk[b]; if (!h.head || !h.on || h.col !== q.col) continue;
        if (Math.abs(h.x - q.x) < 40 && Math.abs(h.y - q.y) < 40) { q.head = false; h.n++; if (q.lock) h.lock = true; break; } } }
    for (let a = 0; a < nM && i < maxM; a++) { const q = _mk[a], e = q.e; if (!q.head) continue;
      const s = clamp(2600 / Math.max(1, q.pd) * (e.r / 3), 18, 90), cls = (q.on ? '' : 'edge') + (q.lock ? ' lock' : '') + (e.hitT > 0 ? ' hit' : '');
      let lbl = (q === near || q.lock) && q.d > 120 ? Math.round(q.d) + tx('fl_m') : ''; if (q.n > 1) lbl = '\u00d7' + q.n + (lbl ? ' ' + lbl : ''); if (q.on && q.y < 96) lbl = '';
      setMark(i++, cls, q.x, q.y, s, lbl, q.col, e.friend || e.hp < e.maxHp ? sat(e.hp / e.maxHp) : null);
      if (e.air && e.hostile && q.on && i < maxM) { const t = q.d / 900, lx = e.x + e.vx * t - S.v.x * t * 0.5, ly = e.y + e.cy + e.vy * t, lz = e.z + e.vz * t - S.v.z * t * 0.5, pl = project(lx, ly, lz); if (pl.on && hyp(pl.x - q.x, pl.y - q.y) > 6) setMark(i++, 'lead', pl.x, pl.y, 10, '', q.col, null); } }
    // (g5) one "what now" marker: the active ring, a hover ring, the drop zone, a pad, else the objective point; off screen it is an
    // arrow on the edge pointing at it, always with the distance (and ▲ / ▼ when it is well above / below); the ring after the
    // active one shows as a small dim pip (the route)
    const tg = curTask();
    if (tg && i < maxM + 3) { const ty = tg.kind === 'pad' || tg.kind === 'zone' ? tg.y + 1 : tg.y, pj = project(tg.x, ty, tg.z, true), d = hyp(tg.x - P.x, tg.z - P.z), dy = ty - P.y;
      const col = tg.kind === 'gate' ? '#5dff7a' : tg.kind === 'hover' || tg.kind === 'padHover' ? '#5dd2ff' : '#ffd23a', edge = !pj.on;
      let lbl = d > 25 || Math.abs(dy) > 12 ? Math.round(hyp(d, dy)) + tx('fl_m') : ''; if (Math.abs(dy) > 14 && (d > 25 || edge)) lbl += dy > 0 ? ' \u25b2' : ' \u25bc'; if (pj.on && pj.y < 96) lbl = '';
      const m = i; setMark(i++, 'obj' + (edge ? ' edge' : ''), pj.x, pj.y, 16, lbl, col, null);
      if (edge) { const a = Math.atan2(pj.x - 640, -(pj.y - 360)); HUD.marks[m].el.style.setProperty('--a', a.toFixed(2) + 'rad'); }
      const nx = tg.kind === 'gate' && S.gateNxt; if (nx && !nx.passed) { const pn = project(nx.x, nx.y, nx.z, false); if (pn.on) setMark(i++, 'obj nxt', pn.x, pn.y, 10, '', col, null); } }
    for (; i < HUD.marks.length; i++) { const m = HUD.marks[i]; if (m.c.on) { m.c.on = false; m.el.style.display = 'none'; } }
  }
  // the radar: the world's minimap under the blips, heading up
  function radarTick(dt) {
    HUD.radT = (HUD.radT || 0) - dt; if (HUD.radT > 0) return; HUD.radT = S.q === 'low' ? 0.12 : 0.05;
    const cv = HUD.$.rad, c = cv.getContext('2d'), sz = 190, R = S.radarR || 800, P = S.p, h = S.h, k = sz / (2 * R), th = h + PI, ct = Math.cos(th), st = Math.sin(th);
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, sz, sz); try { if (S.world.minimap) S.world.minimap(c, { x: P.x, z: P.z, r: R, heading: h, size: sz }); } catch (e) {}
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = 'rgba(6,14,10,.25)'; c.fillRect(0, 0, sz, sz); c.strokeStyle = 'rgba(141,255,176,.35)'; c.lineWidth = 1; c.beginPath(); c.arc(sz / 2, sz / 2, sz / 4, 0, TAU); c.stroke();
    const blip = (x, z, col, r, shape) => { const dx = x - P.x, dz = z - P.z; let bx = (dx * ct - dz * st) * k, by = (dx * st + dz * ct) * k; const l = hyp(bx, by), mx = sz / 2 - 6; if (l > mx) { bx *= mx / l; by *= mx / l; } c.fillStyle = col; c.beginPath(); if (shape === 'd') { c.moveTo(sz / 2 + bx, sz / 2 + by - r); c.lineTo(sz / 2 + bx + r, sz / 2 + by); c.lineTo(sz / 2 + bx, sz / 2 + by + r); c.lineTo(sz / 2 + bx - r, sz / 2 + by); } else if (shape === 's') c.rect(sz / 2 + bx - r, sz / 2 + by - r, 2 * r, 2 * r); else c.arc(sz / 2 + bx, sz / 2 + by, r, 0, TAU); c.fill(); };
    for (const g of S.gates) if (!g.passed) blip(g.x, g.z, g === S.gateAct ? '#5dff7a' : 'rgba(93,255,122,.45)', 3.5, 'd');
    for (const p of S.padTasks) if (!p.done) blip(p.x, p.z, p.need === 'land' ? '#ffd23a' : '#5dd2ff', 4, 's'); for (const hv of S.hoverT) if (!hv.done) blip(hv.x, hv.z, '#5dd2ff', 4, 's');
    if (S.obj) blip(S.obj.x, S.obj.z, '#ffd23a', 5, 'd'); for (const f of S.friends) if (f.alive) blip(f.x, f.z, '#4da3ff', 4);
    const fl = (S.time * 4 | 0) % 2; for (const e of S.ground) if (e.alive && e.hostile) blip(e.x, e.z, e.lock > 0 && fl ? '#fff' : (FACTION[e.faction] || FACTION.enemy).col, 3, 's');
    for (const e of S.air) if (e.alive) blip(e.x, e.z, e.hostile ? '#ff5a4a' : '#d9dde2', 4.5);
    for (const p of S.projs) if (p.kind === 'missile' && p.tgtMe) blip(p.x, p.z, fl ? '#fff' : '#ff5a4a', 2.5);
    if (S.sl.obj && S.sl.state !== 'up') blip(S.sl.p.x, S.sl.p.z, '#ffd23a', 3);
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(sz / 2, sz / 2 - 8); c.lineTo(sz / 2 + 5.5, sz / 2 + 6); c.lineTo(sz / 2, sz / 2 + 3); c.lineTo(sz / 2 - 5.5, sz / 2 + 6); c.closePath(); c.fill();
    // north
    const nx = (0 * ct - (-1) * st), ny = (0 * st + (-1) * ct); c.fillStyle = '#8dffb0'; c.font = '700 12px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('N', sz / 2 + nx * (sz / 2 - 10), sz / 2 + ny * (sz / 2 - 10));
  }
  const NAMES = { yoav: ['יואב', 'Yoav'], hadar: ['הדר', 'Hadar'], ido: ['עידו', 'Ido'], gefen: ['גפן', 'Gefen'], nehorai: ['נהוראי', 'Nehorai'], dolev: ['דולב', 'Dolev'] };
  function nameOf(id) { const n = NAMES[id]; if (!n) return id || ''; return (typeof LANG !== 'undefined' && LANG === 'en') ? n[1] : n[0]; }
  /* ---- the line: HLAKit.say when the kit is loaded, else a minimal band of our own */
  function say(who, text, o) {
    o = o || {}; if (!text) return 0; if (window.HLAKit && HLAKit.say) { try { return HLAKit.say(who, text, o); } catch (e) {} }
    if (!HUD.$ || o.bark && S && S.time - (S.lastSub || -9) < 2.5) return 0; if (S) S.lastSub = S.time; HUD.$.sub.innerHTML = '<b></b><span></span>'; HUD.$.sub.firstChild.textContent = (o.name || nameOf(who)) + ':'; HUD.$.sub.lastChild.textContent = text; HUD.$.sub.className = 'fl-sub on'; HUD.subT = (o.dur || 2 + text.length * 0.05) / fast(); return HUD.subT;
  }
  F.say = (who, text, o) => say(who, text, o);

  /* ======================================================================= the autopilot (the player on the gun) and the bot pilot (HFly.T.bot) */
  // HFly.autopilot({ orbit: { x, z, r, alt, speed } } | { path: [[x, y, z], ...], loop, speed } | { follow: entity | fn() -> {x, y, z}, dist, alt } | null)
  F.autopilot = function (o) { if (!S) return; S.auto = o ? Object.assign({}, o) : null; if (S.auto && S.auto.path) S.auto.pi = 0; };
  // the highest roof (or terrain) along a line, sampled every ~40 m: the cruise height of the bot / autopilot
  function lineClear(ax, az, bx, bz, m) {
    const d = hyp(bx - ax, bz - az), n = Math.min(24, 1 + Math.ceil(d / 40)); let y = -1e9;
    for (let i = 0; i <= n; i++) { const k = i / n, x = ax + (bx - ax) * k, z = az + (bz - az) * k; const g = groundClear(x, z, 0); if (g > y) y = g; }
    return y + (m || 0);
  }
  // fly to a point: speed scaled by the distance, climbing first when the way is blocked; returns the distance
  function flyTo(tx, ty, tz, o) {
    o = o || EMPTY; const c = S.ctl, P = S.p, dx = tx - P.x, dz = tz - P.z, d = hyp(dx, dz), vmax = o.vmax || FM.vmax * 0.92;
    const B = S.bot || S.autoS; B.clrT = (B.clrT || 0) - S.dtR; if (B.clrT <= 0 || B.clrK !== tx + tz) { B.clrT = 0.5; B.clrK = tx + tz; B.clrY = d > 40 ? lineClear(P.x, P.z, tx, tz, 0) : -1e9; }
    let wantY = ty; if (d > 60) wantY = Math.max(ty, B.clrY + 18 + (S.slAttached ? S.sl.len + S.sl.hang + S.sl.objH + 4 : 0));
    const climbK = d > 60 ? sat(1 - (wantY - 10 - P.y) / 50) : 1;
    let sp = Math.min(vmax, Math.max(o.vmin || 0, d * (o.k || 0.42))); sp *= Math.max(0.12, climbK);
    c.vx = d > 0.3 ? dx / d * sp : 0; c.vz = d > 0.3 ? dz / d * sp : 0; c.vs = clamp((wantY - P.y) * (o.kz || 0.7), -FM.vdown, FM.vup);
    if (o.face !== false && d > 8) c.h = Math.atan2(dx, dz);
    return d;
  }
  // the autopilot: an orbit with the gunner's door facing the centre (default: the objective, or the nearest threat, r 140 m, 60 m above)
  function autoCtl(dt) {
    const c = S.ctl, P = S.p, A = S.auto; S.autoS = S.autoS || {}; c.land = false;
    if (A && A.path && A.path.length) { const q = A.path[A.pi % A.path.length]; const d = flyTo(q[0], q[1], q[2], { vmax: A.speed || 32 }); if (d < 25) { A.pi++; if (A.pi >= A.path.length && !A.loop) { A.path = null; S.auto = null; emit('autopilot', { done: true }); } } clearAhead(dt, S.autoS); return; }
    if (A && A.follow) { const f = typeof A.follow === 'function' ? A.follow() : A.follow; if (f) { const fd = A.dist || 60; const dx = P.x - f.x, dz = P.z - f.z, l = hyp(dx, dz) || 1; flyTo(f.x + dx / l * fd, (f.y || 0) + (A.alt || 40), f.z + dz / l * fd, { vmax: A.speed || 45 }); c.h = Math.atan2(f.x - P.x, f.z - P.z); clearAhead(dt, S.autoS); return; } }
    let o = A && A.orbit; if (!o) { let cx = null, cz = null, cy = 0; if (S.obj) { cx = S.obj.x; cz = S.obj.z; cy = S.obj.y; } else { let best = 1e9; forEnts(e => { if (!e.alive || !e.hostile) return; const d = hyp(e.x - P.x, e.z - P.z); if (d < best) { best = d; cx = e.x; cz = e.z; cy = e.y; } }); }
      if (cx === null) { if (S.autoS.hx === undefined) { S.autoS.hx = P.x; S.autoS.hz = P.z; S.autoS.hy = P.y; } cx = S.autoS.hx + Math.sin(S.h + PI / 2) * 140; cz = S.autoS.hz + Math.cos(S.h + PI / 2) * 140; cy = S.autoS.hy - 60; }
      o = { x: cx, z: cz, r: 140, alt: cy + 60, speed: 24 }; }
    const r = o.r || 140, dx = P.x - o.x, dz = P.z - o.z, d = hyp(dx, dz) || 1, ux = dx / d, uz = dz / d, side = S.gSide === 'R' ? -1 : 1;
    const fx = uz * side, fz = -ux * side, sp = o.speed || 24, radial = clamp((r - d) * 0.4, -20, 20);
    const alt = o.alt !== undefined ? o.alt : groundClear(o.x, o.z, 0) + 60; const clr = groundClear(P.x, P.z, 24);
    c.vx = fx * sp + ux * radial; c.vz = fz * sp + uz * radial; c.vs = clamp((Math.max(alt, clr) - P.y) * 0.6, -FM.vdown, FM.vup); c.h = Math.atan2(fx, fz);
    if (d > r * 2.2) flyTo(o.x + ux * r, Math.max(alt, clr), o.z + uz * r, { vmax: 50 });
    clearAhead(dt, S.autoS);
  }
  // what flies us (the autopilot, the bot in a fight) never grinds its rotor along a tower: it looks ~3.5 s along the wanted path for
  // roofs, climbs over them before it gets there (slowing while it climbs), and after a touch it stops, climbs and comes off the wall
  function clearAhead(dt, A) {
    const c = S.ctl, P = S.p, sp = hyp(c.vx, c.vz); A.laT = (A.laT || 0) - dt;
    if (A.laT <= 0) { A.laT = 0.25; const l = Math.max(70, sp * 3.5 + FM_R() * 2); A.laY = sp > 1 ? lineClear(P.x, P.z, P.x + c.vx / sp * l, P.z + c.vz / sp * l, 0) : groundClear(P.x, P.z, 0);
      // and where the momentum still carries it (a sharp change of course at speed: the old direction is the one that hits)
      const vs = hyp(S.v.x, S.v.z); if (vs > 8) { const lv = vs * 2.5 + FM_R() * 2; A.laY = Math.max(A.laY, lineClear(P.x, P.z, P.x + S.v.x / vs * lv, P.z + S.v.z / vs * lv, 0)); } }
    if (S.rotorHit > 0 || S.time - S.bumpT < 0.3) A.backT = 1.4;
    if (A.backT > 0) { A.backT -= dt; c.vx = -S.v.x * 0.2; c.vz = -S.v.z * 0.2; c.vs = FM.vup; return; }
    const need = A.laY + FM_R() + 14, gap = need - P.y; if (gap <= -4) return;
    c.vs = Math.max(c.vs === null || c.vs === undefined ? -99 : c.vs, clamp(gap * 0.7 + 2, -FM.vdown, FM.vup)); const k = clamp(1 - (gap + 4) / 26, 0.08, 1); c.vx *= k; c.vz *= k;
  }

  /* ---- the bot pilot: works through what is live (lock, hover / pad, gate, air, ground, objective), sets S.ctl, aims the camera, fires */
  function botTick(dt) {
    const B = S.bot, c = S.ctl, P = S.p, I = S.inp; B.t += dt; c.land = false; I.fire = false; I.rocket = false; I.flare = false; I.hook = false; I.hookHeld = false;
    if (S.frozen || S.dead) { c.vx = c.vz = 0; c.vs = null; return; }
    if (S.seat === 'gunner') { if (S.frozen) return; gunnerFly(dt); botGunner(dt); return; }
    if (S.eng !== 'on') { S.botStart = S.eng === 'off'; c.vx = c.vz = 0; c.vs = null; c.h = S.h; return; }
    S.botStart = false;
    // 1. a lock or a missile: flares, and keep moving
    let lockK = 0; for (const e of S.ground) if (e.alive && e.lock > lockK) lockK = e.lock; const ms = S.projs.find(p => p.kind === 'missile' && p.tgtMe && hyp(p.x - P.x, p.y - P.y, p.z - P.z) < 600);
    if ((lockK > 0.55 || ms) && S.fl.n > 0 && S.fl.cd <= 0) I.flare = true;
    // the task
    const L = S.sl, hv = S.hoverT.find(h => !h.done), pad = S.padTasks.find(p => !p.done), gate = S.gateAct;
    let task = navTaskOf();
    if (!task) { const a = nearest(S.air, P, 2400), g = pickGround(P); if (a) task = 'air'; else if (g) task = 'ground'; else if (S.obj) task = 'obj'; B.a = a; B.g = g; }
    if (task !== B.task) { B.task = task; B.taskT = 0; B.stage = 0; } B.taskT += dt;
    let aimE = null; const fightNear = nearestThreat(P, 700);
    switch (task) {
      case 'lift': case 'hookUp': case 'hover': case 'pad': case 'deliver': navCase(task, dt); aimE = fightNear; break;
      case 'gate': navCase(task, dt); aimE = fightNear && hyp(fightNear.x - P.x, fightNear.z - P.z) < 450 ? fightNear : null; break;
      case 'air': { const e = B.a; aimE = e; fightAir(e, dt); break; }
      case 'ground': { const e = B.g; aimE = e; fightGround(e, dt); break; }
      case 'obj': { const o = S.obj; const d = flyTo(o.x, Math.max(o.y + 40, P.y > o.y + 200 ? o.y + 40 : o.y + 40), o.z, { vmax: 50 }); if (d < 30) { c.vx *= 0.5; c.vz *= 0.5; } aimE = fightNear; break; }
      default: c.vx = clamp(-S.v.x, -5, 5) * 0.5; c.vz = clamp(-S.v.z, -5, 5) * 0.5; c.vs = null; c.h = S.h; aimE = fightNear;
    }
    navPost(dt, task);
    // aim + fire
    botAim(aimE, dt);
  }
  // one step of flying the objective (shared by the bot and the gunner seat's autopilot)
  function navCase(task, dt) {
    const B = navB(), c = S.ctl, P = S.p, L = S.sl, hv = S.hoverT.find(h => !h.done), pad = S.padTasks.find(p => !p.done), gate = S.gateAct;
    switch (task) {
      case 'lift': c.vx = c.vz = 0; c.vs = 4; c.h = S.h; break;
      case 'hookUp': c.vx = c.vz = 0; c.vs = null; if (B.taskT > 0.5) sling.raise(); break;
      case 'hover': { const ty = hv.y - 1.5, d = hyp(hv.x - P.x, hv.z - P.z); if (d > 30) flyTo(hv.x, ty, hv.z, { vmax: 50 }); else { const k = 0.9; c.vx = clamp((hv.x - P.x) * k - S.v.x * 0.3, -12, 12); c.vz = clamp((hv.z - P.z) * k - S.v.z * 0.3, -12, 12); c.vs = clamp((ty - P.y) * 1.1, -5, 5); } break; }
      case 'pad': { if (pad.need === 'hover') { const ty = pad.y + 6, d = hyp(pad.x - P.x, pad.z - P.z); if (d > 25) flyTo(pad.x, ty, pad.z, { vmax: 50 }); else { c.vx = clamp((pad.x - P.x) * 0.8 - S.v.x * 0.3, -10, 10); c.vz = clamp((pad.z - P.z) * 0.8 - S.v.z * 0.3, -10, 10); c.vs = clamp((ty - P.y) * 1.0, -4, 4); } }
        else { const d = hyp(pad.x - P.x, pad.z - P.z); if (S.landed && d < (pad.r || 11)) { c.vx = c.vz = 0; c.vs = -2; } else if (S.grounded && d >= (pad.r || 11)) { c.vx = c.vz = 0; c.vs = 6; } else if (d > 40) flyTo(pad.x, pad.y + 25, pad.z, { vmax: 55 }); else { if (!S.autoLand) F.autoLand(pad.x, pad.z); autoLandCtl(); } } break; }
      case 'gate': gateCtl(gate, gate === S.gateAct ? S.gateNxt : null); break;
      case 'deliver': { const z = L.zones[0], d = hyp(z.x - P.x, z.z - P.z), ly = L.len + L.hang + L.objH;
        if (d > 18) { flyTo(z.x, z.y + ly + 14, z.z, { vmax: 22, k: 0.2 }); B.stage = 0; }
        else { c.vx = clamp((z.x - P.x) * 0.45 + (L.v.x - S.v.x) * 0.7, -7, 7); c.vz = clamp((z.z - P.z) * 0.45 + (L.v.z - S.v.z) * 0.7, -7, 7); // follow the swing = damp it
          // let the swing die before the last metres, then set it down slowly
          const above = L.p.y - L.hang - L.objH - z.y, swing = hyp(L.v.x - S.v.x, L.v.z - S.v.z); c.vs = above > 6 ? -Math.min(2.5, above * 0.3) : swing > 2.2 ? 0 : -0.6; }
        break; }
    }
  }
  function navB() { return S.bot || (S.navB = S.navB || { t: 0, taskT: 0, stage: 0 }); }
  // the task the bot (and the gunner seat's autopilot, g5) flies: a hover ring first (the lift: hold the ring while the winch
  // strains), then a pinned load: pull; the hook up; a pad (unless a load is on with a zone); a ring; the load's zone
  function navTaskOf() {
    const L = S.sl, hv = S.hoverT.find(h => !h.done), pad = S.padTasks.find(p => !p.done), gate = S.gateAct;
    if (hv) return 'hover'; if (L.state === 'pinned') return 'lift';
    if (L.state === 'lowered' && !L.obj) return 'hookUp'; if (pad && !(L.state === 'attached' && L.zones.length)) return 'pad'; if (gate) return 'gate';
    if (L.state === 'attached' && L.zones.length) return 'deliver'; return null;
  }
  function navPost(dt, task) {
    const c = S.ctl, P = S.p, B = navB(), L = S.sl;
    // sat down somewhere it did not mean to (a roof, a bridge): lift off
    if (S.grounded && (task === 'gate' || task === 'air' || task === 'ground' || task === 'obj')) c.vs = Math.max(c.vs === null ? 0 : c.vs, 5);
    // with a sling load on: gentle (the load swings), never below its height over the roofs
    if (L.state === 'attached') { const sp = hyp(c.vx, c.vz), mx = task === 'gate' ? 34 : 26; if (sp > mx) { c.vx *= mx / sp; c.vz *= mx / sp; } const need = groundClear(P.x, P.z, L.len + L.hang + L.objH + 6) ; if (task !== 'deliver' && P.y < need) c.vs = Math.max(c.vs === null ? 0 : c.vs, (need - P.y) * 0.8); }
    // between towers: slow (the bot keeps its rotor off the walls the way a careful pilot would)
    B.wallT = (B.wallT || 0) - dt; if (B.wallT <= 0) { B.wallT = 0.2; B.wall = false; const n = S.world.solids(P.x + S.v.x * 0.8, P.z + S.v.z * 0.8, FM_R() + 16, _sol); B.walls = B.walls || []; B.walls.length = 0; for (let i = 0; i < n; i++) { const q = _sol[i]; if (q.y1 > P.y - 1 && q.y0 < P.y + 5) { B.wall = true; B.walls.push(q); } } }
    if (B.wall) { const sp = hyp(c.vx, c.vz), mx = 17; if (sp > mx) { c.vx *= mx / sp; c.vz *= mx / sp; }
      // and step away from the wall itself: the rotor strikes came from drifting sideways in the towers corridor (sky4)
      const lim = FM_R() + 9; for (const q of B.walls) { const qx = clamp(P.x, q.minX, q.maxX), qz = clamp(P.z, q.minZ, q.maxZ), d = hyp(P.x - qx, P.z - qz); if (d > 0.01 && d < lim) { const k = (lim - d) / lim * 16; c.vx += (P.x - qx) / d * k; c.vz += (P.z - qz) / d * k; } } }
  }
  // (g5) the gunner seat: the autopilot flies whatever the objective is (rings, hover, the landing, the load's course and its
  // set-down) the way the bot does, and orbits for the gunner when there is nothing to fly; the player only shoots
  function gunnerFly(dt) {
    const c = S.ctl, B = navB(); c.land = false; S.autoS = S.autoS || {};
    if (S.auto) { autoCtl(dt); return; } // a path / follow / orbit the story asked for
    if (S.eng !== 'on') { S.botStart = S.eng === 'off'; c.vx = c.vz = 0; c.vs = S.eng === 'on' ? 4 : null; c.h = S.h; return; } S.botStart = false;
    let task = navTaskOf();
    // (g5) nothing to fly: the fights and the objective the way the bot takes them (air, then ground, then the marker), never a
    // wide orbit that keeps the objective 140 m away (the escape's waypoints, the deck, the canyon all wait for us to get there)
    if (!task) { const P = S.p, a = nearest(S.air, P, 1400), g = pickGround(P); if (a) task = 'air'; else if (g && hyp(g.x - P.x, g.z - P.z) < 1100) task = 'ground'; else if (S.obj) task = 'obj'; B.a = a; B.g = g; }
    if (!task) { if (S.grounded) { c.vx = c.vz = 0; c.vs = 5; c.h = S.h; return; } autoCtl(dt); return; }
    if (task !== B.task) { B.task = task; B.taskT = 0; B.stage = 0; } B.taskT += dt;
    if (task === 'air') fightAir(B.a, dt); else if (task === 'ground') fightGround(B.g, dt);
    else if (task === 'obj') { const o = S.obj, d = flyTo(o.x, o.y + 40, o.z, { vmax: 50 }); if (d < 30) { c.vx *= 0.5; c.vz *= 0.5; } clearAhead(dt, S.autoS); }
    else navCase(task, dt);
    navPost(dt, task);
  }
  function nearest(list, P, max) { let best = null, bd = max; for (const e of list) { if (!e.alive || !e.hostile) continue; const d = hyp(e.x - P.x, e.z - P.z); if (d < bd) { bd = d; best = e; } } return best; }
  // (g5) the hostile closest to the nose's line (within `cone` rad, `max` m): what the turn scheme's camera tilts to
  const _ft = {};
  // (g5) the hostile aircraft nearest the nose within a cone (the camera tilts up to it: the Queen keeps 15-40 m over us)
  function frontAir(max, cone) { let best = null, bk = cone; const P = S.p; for (const e of S.air) { if (!e.alive || !e.hostile) continue; const d = hyp(e.x - P.x, e.z - P.z); if (d > max || d < 15) continue; const a = Math.abs(wrap(Math.atan2(e.x - P.x, e.z - P.z) - S.h)); if (a < bk) { bk = a; best = e; } } return best; }
  function frontThreat(max, cone, key) { const P = S.p, c = _ft[key || 'cam'] || (_ft[key || 'cam'] = { t: 0, e: null, s: null }); c.t -= S.dtR; if (c.s === S && c.t > 0 && (!c.e || (c.e.alive && c.e.hostile))) return c.e; c.t = 0.2; c.s = S;
    let best = null, bk = cone; forEnts(e => { if (!e.alive || !e.hostile) return; const d = hyp(e.x - P.x, e.z - P.z); if (d > max || d < 8) return; const a = Math.abs(wrap(Math.atan2(e.x - P.x, e.z - P.z) - S.h)); if (a < bk) { bk = a; best = e; } }); c.e = best; return best; }
  function nearestThreat(P, max) { let best = null, bd = max; forEnts(e => { if (!e.alive || !e.hostile) return; const d = hyp(e.x - P.x, e.y - P.y, e.z - P.z) * (e.kind === 'launcher' ? 0.5 : 1) * (e.prio ? 0.3 : 1); if (d < bd) { bd = d; best = e; } }); return best; }
  // gates: line up with the ring's normal, then fly through its centre
  function gateCtl(g, nx_) {
    const c = S.ctl, P = S.p, nx = Math.sin(g.h), nz = Math.cos(g.h), ox = P.x - g.x, oz = P.z - g.z, s = ox * nx + oz * nz, side = s >= 0 ? 1 : -1, lat = Math.abs(ox * nz - oz * nx), ty = g.y - 2;
    const across = Math.abs(s), dh = hyp(ox, oz), load = S.slAttached, dy = ty - P.y, off = Math.abs(dy) > g.r * 0.55;
    // line up on the ring's normal; too high or low close in = hold short on this side and sort the height first (with a heavy load the climb is slow)
    let tx, tz; if (across > 18 && lat > g.r * 0.45 + across * 0.25) { const back = Math.min(load ? 90 : 60, across * 0.6 + (load ? 40 : 20)); tx = g.x + nx * side * back; tz = g.z + nz * side * back; }
    else if (off && across < 45) { let hold = Math.max(across, 28), sd = side; // hold short on this side, or the other one when a roof / bridge stands over this one
      if (groundClear(g.x + nx * sd * hold, g.z + nz * sd * hold, 0) > ty - 4 && groundClear(g.x - nx * sd * 34, g.z - nz * sd * 34, 0) <= ty - 4) { sd = -sd; hold = 34; }
      tx = g.x + nx * sd * hold; tz = g.z + nz * sd * hold; }
    else { tx = g.x - nx * side * 30; tz = g.z - nz * side * 30; }
    flyTo(tx, ty, tz, { vmax: dh < 160 ? (load ? 22 : 40) : (load ? 30 : 62), vmin: off ? 0 : (load ? 10 : 14), k: 0.5 }); void nx_;
    // (g5 join) a tower's wall between us and the ring at our height, and no progress for 6 s (pushed off course beside the ring's
    // street, or a retry that left us there): climb over it, slow while we climb, and hold that height until the tower is no longer
    // between us and the ring. Holding the ring's height here pinned the bot and Ido's autopilot to the wall. Overhangs (a sky
    // bridge: its underside above us) never count, so the rings under the bridge are flown as before.
    const B = navB(); if (B.gpG !== g) { B.gpG = g; B.gpD = dh; B.gpT = 0; B.gUp = 0; }
    if (dh < B.gpD - 5) { B.gpD = dh; B.gpT = 0; } else B.gpT += S.dtR;
    if (!B.gUp && B.gpT > 6 && dh < 150) { const w = wallTo(g.x, g.z, P.y + 2, P.y); if (w > P.y) B.gUp = w + 14; }
    if (B.gUp && wallTo(g.x, g.z, ty, ty - 2) < 0) { B.gUp = 0; B.gpT = 0; B.gpD = dh; }
    if (B.gUp) { c.vs = Math.max(c.vs === null || c.vs === undefined ? -99 : c.vs, clamp((B.gUp + 2 - P.y) * 0.7, -FM.vdown, FM.vup)); if (P.y < B.gUp - 4) { const k = clamp(1 - (B.gUp - 4 - P.y) / 30, 0.1, 1); c.vx *= k; c.vz *= k; } }
    else if (dh < 150) { c.vs = clamp(dy * 1.2, -FM.vdown, FM.vup);
      const fl = floorUnder(P.x, P.z, P.y, FM_R() + 2); // a roof under us that is higher than the ring: slide off it first, never sit down on it
      if (fl > S.world.ground(P.x, P.z) + 1.5 && ty < fl + 8) c.vs = Math.max(c.vs, (fl + 9 - P.y) * 0.8);
      else if (off) { const k = Math.max(0.12, 1 - (Math.abs(dy) - g.r * 0.55) / 20); c.vx *= k; c.vz *= k; } }
  }
  // (g5 join) the top of the highest solid on the line from us to (x, z) that rises from below y0 to above y1 (a wall in the way at
  // that height; an overhang whose underside is above y0 never counts), or -1 when there is none. Sampled every 8 m, rotor wide.
  function wallTo(x, z, y0, y1) { const P = S.p, d = hyp(x - P.x, z - P.z), n = Math.min(40, 1 + Math.ceil(d / 8)), R = FM_R() + 1; let top = -1;
    for (let i = 0; i <= n; i++) { const k = i / n, sx = P.x + (x - P.x) * k, sz = P.z + (z - P.z) * k, m = S.world.solids(sx, sz, R, _sol);
      for (let j = 0; j < m; j++) { const q = _sol[j]; if (q.y0 < y0 && q.y1 > y1 && sx > q.minX - R && sx < q.maxX + R && sz > q.minZ - R && sz < q.maxZ + R && q.y1 > top) top = q.y1; } }
    return top; }
  // the highest surface below a height (the terrain, or a roof / deck under that height) within r
  function floorUnder(x, z, y, r) { let f = S.world.ground(x, z); const n = S.world.solids(x, z, r, _sol); for (let i = 0; i < n; i++) { const q = _sol[i]; if (q.y1 <= y + 1.5 && q.y1 > f) f = q.y1; } return f; }
  // a dogfight: hold 150-320 m, slide round it, keep the nose on it
  function fightAir(e, dt) {
    const c = S.ctl, P = S.p, B = S.bot, dx = e.x - P.x, dz = e.z - P.z, d = hyp(dx, dz) || 1, ux = dx / d, uz = dz / d;
    B.strT = (B.strT || 0) - dt; if (B.strT <= 0) { B.strT = 3 + rnd() * 3; B.str = rnd() < 0.5 ? 1 : -1; }
    const want = 230, rad = clamp((d - want) * 0.35, -25, 40), sp = 22;
    c.vx = ux * rad + uz * B.str * sp; c.vz = uz * rad - ux * B.str * sp; c.h = Math.atan2(dx, dz);
    const clr = groundClear(P.x, P.z, 26); c.vs = clamp((Math.max(e.y + 4, clr) - P.y) * 0.6, -FM.vdown, FM.vup); clearAhead(dt, B);
  }
  // a ground fight: stand off ~220 m, high enough to see over the roofs between; no line of sight for a while = climb and slide round
  function fightGround(e, dt) {
    const c = S.ctl, P = S.p, B = S.bot, dx = e.x - P.x, dz = e.z - P.z, d = hyp(dx, dz) || 1, ux = dx / d, uz = dz / d, los = losTo(e);
    if (B.gE !== e) { B.gE = e; B.noLos = 0; B.altB = 0; } B.noLos = los ? 0 : B.noLos + dt; if (B.noLos > 2.5) { B.noLos = 0; B.altB = Math.min(160, B.altB + 40); B.str = -B.str || 1; B.strT = 5; }
    B.strT = (B.strT || 0) - dt; if (B.strT <= 0) { B.strT = 4 + rnd() * 3; B.str = rnd() < 0.5 ? 1 : -1; }
    const want = e.kind === 'launcher' ? 260 : 220, rad = clamp((d - want) * 0.35, -20, 45), sp = d < want * 1.5 ? (los ? 10 : 22) : 0;
    c.vx = ux * rad + uz * B.str * sp; c.vz = uz * rad - ux * B.str * sp; c.h = Math.atan2(dx, dz);
    B.gClrT = (B.gClrT || 0) - dt; if (B.gClrT <= 0) { B.gClrT = 0.6; B.gClr = lineClear(P.x, P.z, e.x - ux * 30, e.z - uz * 30, 0); }
    const alt = Math.max(e.y + 90 + B.altB, groundClear(P.x, P.z, 30), B.gClr + 40 + B.altB * 0.5); c.vs = clamp((alt - P.y) * 0.6, -FM.vdown, FM.vup);
    if (d > 600) { flyTo(e.x - ux * want, alt, e.z - uz * want, { vmax: 55 }); c.h = Math.atan2(dx, dz); } else { const k = Math.max(0.15, sat(1 - (alt - 12 - P.y) / 40)); c.vx *= k; c.vz *= k; } clearAhead(dt, B);
  }
  function losTo(e) { if (S.time - (e.bLosT === undefined ? -9 : e.bLosT) < 0.4) return e.bLos; e.bLosT = S.time; const Vs = scratch(), f = e.figs ? e.figs.find(q => q.alive) : null, tx = f ? f.x : e.x, ty = f ? f.y + 1.1 : e.y + (e.cy || 1), tz = f ? f.z : e.z;
    Vs.e.set(S.p.x, S.p.y + 1, S.p.z); const dx = tx - Vs.e.x, dy = ty - Vs.e.y, dz = tz - Vs.e.z, l = hyp(dx, dy, dz) || 1; Vs.d.set(dx / l, dy / l, dz / l); e.bLos = !S.world.ray(Vs.e, Vs.d, Math.max(1, l - (f ? 1 : e.r || 2) - 0.5)); return e.bLos; }
  function pickGround(P) { let best = null, bs = 1e18; for (const e of S.ground) { if (!e.alive || !e.hostile) continue; const d = hyp(e.x - P.x, e.z - P.z); if (d > 2200) continue; let s = d * (losTo(e) ? 1 : 2.2) * (e.kind === 'launcher' ? 0.6 : 1) * (e.prio ? 0.3 : 1); if (e === S.bot.g) s *= 0.75; if (s < bs) { bs = s; best = e; } } return best; }
  // the bot's eyes: the camera slews onto the target (with lead), fires the gun when on it, rockets when lined up
  function botAim(e, dt) {
    const C = S.cam, B = S.bot, I = S.inp, cam = S.H.camera, P = S.p;
    if (!e || !e.alive) { const yT = S.ctl.h, pT = -0.12; C.yaw = wrap(C.yaw + clamp(wrap(yT - C.yaw), -2.2 * dt, 2.2 * dt)); C.pitch += clamp(pT - C.pitch, -1.5 * dt, 1.5 * dt); B.on = 0; return; }
    const d = hyp(e.x - P.x, e.y - P.y, e.z - P.z), lead = d / 850, f = e.figs ? e.figs.find(q => q.alive) : null;
    const tx = (f ? f.x : e.x) + (e.vx || 0) * lead, ty = (f ? f.y + 1.1 : e.y + e.cy) + (e.vy || 0) * lead, tz = (f ? f.z : e.z) + (e.vz || 0) * lead;
    const cx = cam.position.x, cy = cam.position.y, cz = cam.position.z, yT = Math.atan2(tx - cx, tz - cz), pT = Math.atan2(ty - cy, hyp(tx - cx, tz - cz));
    const ey = wrap(yT - C.yaw), ep = pT - C.pitch - (C.pOff || 0); C.yaw = wrap(C.yaw + clamp(ey, -2.6 * dt, 2.6 * dt)); C.pitch = clamp(C.pitch + clamp(ep, -2 * dt, 2 * dt), -1.25, 0.75);
    if (S.ctl && S.seat === 'pilot' && hyp(S.ctl.vx, S.ctl.vz) < 30) S.ctl.h = Math.atan2(tx - P.x, tz - P.z);
    const err = Math.abs(ey) + Math.abs(ep), tol = Math.max(0.012, (e.r || 2) * 1.6 / Math.max(1, d)), on = err < tol; B.on = on ? B.on + dt : 0;
    const g = S.seat === 'pilot' ? S.gunP : S.gunG;
    I.fire = (on || (err < tol * 2 && g.firing)) && d < 720 && !g.over && (g.heat < 0.85 || g.firing);
    const nose = Math.abs(wrap(Math.atan2(tx - P.x, tz - P.z) - S.h)) < 0.15;
    I.rocket = S.seat === 'pilot' && nose && on && B.on > 0.2 && d < (e.air ? 380 : 520) && d > 60 && S.rk.rel <= 0 && (e.air ? e.hp > 120 : e.hp > 60 || e.kind === 'launcher');
  }
  function botGunner(dt) { const e = nearestThreat(S.p, 800); botAim(e, dt); }
  // (g5) the gunner seat with the hand off the gun (no look, no fire for 3.5 s) on relaxed / normal: the gun swings onto the nearest
  // threat and fires by itself, so a player who only watches still gets through every fight (Ido flies, the turret keeps working)
  function gunIdle(dt) { const I = S.inp; if (I.fire || I.lookX || I.lookY) S.gHandT = S.time; if (!(LV.magnet > 0) || S.frozen || S.dead || S.time - (S.gHandT || 0) < 3.5) return;
    S.gIdle = true; const e = nearestThreat(S.p, 760); botAim(e, dt * 0.7); }

  /* ======================================================================= the session: open / close / the frame / reset / test hooks */
  F.diff = { dmg: 1, acc: 1, hp: 1 };                    // the story may soften or harden the fights (damage to us, their accuracy, their hp)
  const CAPS = { high: { rigs: 30, wash: 1 }, med: { rigs: 16, wash: 1 }, low: { rigs: 8, wash: 0.5 } };
  const _noBtn = [];
  function gunState() { return { heat: 0, spin: 0, over: false, acc: 0, firing: false, rig: null, n: 0, off: 0, think: 0, tgt: null, burst: 0, aimT: 0 }; }
  function newStats() { return { time: 0, shots: 0, hits: 0, airKills: 0, groundKills: { jackal: 0, cobra: 0, gardener: 0 }, damage: 0, crashes: 0, podHp: 1, bumps: 0, gates: 0, rockets: 0, flares: 0 }; }

  F.open = function (H, o) {
    if (S) F.close(); o = o || {}; H = H || window.Heist; if (!H || !setTH(H)) return false; scratch();
    const q = CAPS[o.quality] ? o.quality : CAPS[H.q] ? H.q : 'high';
    let world = o.world || null, ownWorld = false; if (!world) { world = F.testWorld(H, { preset: o.preset || 'dusk' }); ownWorld = true; }
    const scene = world.scene, at = xyz(o.at || { x: 0, y: undefined, z: 0, h: 0 }, {});
    const own0 = F._own.length; // what the session makes from here on (the heli it builds included) is freed at close
    let rig = o.heli && o.heli.group ? o.heli : null, ownRig = false, rigParent0 = null;
    if (!rig) { rig = F.heli(typeof o.heli === 'string' ? o.heli : 'nesher', { H, rpm: 0, q }); ownRig = true; } else rigParent0 = rig.group.parent || null;
    if (rig.group.parent !== scene) { if (rig.group.parent) rig.group.parent.remove(rig.group); scene.add(rig.group); }
    const c0 = H.camera;
    S = { H, o, world, ownWorld, scene, rig, ownRig, rigParent0, rigXf0: rigParent0 ? { p: rig.group.position.clone(), r: rig.group.rotation.clone() } : null, q, cap: CAPS[q], fx: null, own0,
      p: new TH.Vector3(at.x, 0, at.z), v: new TH.Vector3(), prevP: new TH.Vector3(), h: at.h || 0, pit: 0, rol: 0, pitV: 0, rolV: 0, yawV: 0,
      eng: 'off', rpm: 0, engHold: 0, engT: 0, botStart: false, grounded: true, landed: true, gndT: 1, airT: 0, everAir: false, landPad: null, landedT0: 0, agl: 0, supY: 0, gnd: 0, supFlat: true, supCol: null,
      ctl: { vx: 0, vz: 0, vs: null, h: at.h || 0, land: false }, inp: newInp(), tb: { fire: false, rkt: false, up: false, down: false, hookHeld: false, dx: 0, dy: 0, p: { flare: false, hook: false, cam: false, seat: false, land: false } },
      touch: !!Input.touchMode, aimPrev: null, listeners: [], mb: 0, wheel: 0, hadLock: false,
      autoLand: null, altHold: 0, holdReset: true, pull: 0, ahead: 0, laT: 0, gT: rnd() * 50, bnd: 0, bndSaid: false, torque: 0, coll: 0, liftK: 0, slFx: 0, slFy: 0, slFz: 0, slAttached: false,
      hp: 1, dead: false, deadT: 0, hitT: -9, lastBy: null, lowSaid: false, stats: newStats(), rotorHit: 0, bumpT: -9, crashSayT: -9, bladeSayT: -9, notFlatT: -9,
      cam: { mode: o.cam === 'cockpit' ? 'cockpit' : 'chase', yaw: at.h || 0, pitch: -0.12, dist: 19, tgt: new TH.Vector3(), dd: 19, trauma: 0, snap: true, cine: 0, cineA: 0, fov: 62, fovS: undefined, vis: 'chase', shotSnap: false },
      shot: null, frozen: false, hideHud: false, seat: 'pilot', gSide: 'L', crew: { pilot: null, gunner: null, pax: [] }, borrowed: [], boarding: [], dropping: [], boardIds: [], dropIds: [],
      aim: { x: 0, y: 0, z: 0, d: 0, ent: null, fig: null, dx: 0, dy: 0, dz: 1, near: null }, gunP: gunState(), gunG: gunState(), gunA: gunState(),
      rk: { n: WP.rkN, rel: 0, cd: 0, side: 1 }, fl: { n: WP.flN, t: 0, cd: 0 }, projs: [], projMesh: null, loops: {},
      air: [], ground: [], friends: [], rigN: 0, lockBy: null, lockK: 0, missileIn: false,
      whizT: -9, lockSayT: -9, msSayT: -9, dodgeSayT: -9, hitSayT: -9, saidT: {}, gSayT: -9, lastSub: -9,
      gates: [], gateAct: null, gateNxt: null, route: null, padTasks: [], hoverT: [], obj: null, objArg: null, sl: null, washT: 0, surfT: 0, surf: 'dirt',
      hud: { hitM: 0, killM: 0, hurt: 0 }, time: 0, dtR: 1 / 60, timer: null, radarR: o.radarR || 800, night: 0, landK: 0, ambT: 0, amb: -1, alarmT: 0,
      auto: null, autoS: {}, bot: { t: 0, task: null, taskT: 0, stage: 0, on: 0, str: 1, strT: 0 }, int: null, prevInt: H.interior || null, prevState: H.state, btn0: null, mod: null, cam0: { fov: c0.fov, near: c0.near, far: c0.far },
      resetAt: null, retries: 0 };
    S.sl = slingNew();
    // where: on the ground (support under the point) or in the air
    const sup = support(at.x, at.z, at.y === undefined || isNaN(at.y) ? 1e5 : at.y + 1);
    const grounded = o.grounded !== undefined ? !!o.grounded : (at.y === undefined || isNaN(at.y) || at.y - sup < 1.5);
    S.p.y = grounded ? sup : at.y; S.grounded = S.landed = grounded; S.altHold = S.p.y; S.resetAt = { x: at.x, y: at.y, z: at.z, h: at.h || 0, grounded };
    if (!grounded) { S.eng = 'on'; S.rpm = 1; S.everAir = true; } else if (o.engine === 'on') { S.eng = 'on'; S.rpm = 1; }
    S.prevP.copy(S.p); S.supY = sup; S.agl = S.p.y - sup;
    S.fx = kit() && kit().fx ? kit().fx(scene) : null;
    // the interior
    S.int = { scene, update: frame, camera: (dt, c) => camera(dt, c), touchButtons: () => _noBtn, pointerLock: true, noSticks: () => true, exposure: o.exposure || 1, grade: o.grade === undefined ? 0.3 : o.grade, bloomTh: o.bloomTh };
    if (world.look && world.look.interior) { const li = world.look.interior; if (li.exposure !== undefined) S.int.exposure = li.exposure; if (li.grade !== undefined) S.int.grade = li.grade; if (li.bloomTh !== undefined) S.int.bloomTh = li.bloomTh; }
    H.interior = S.int; H.state = 'interior';
    S.btn0 = Input.BTN; Input.BTN = { dash: { x: -9999, y: -9999 }, special: { x: -9999, y: -9999 }, r: 38, hit: 0 };
    S.mod = { preUpdate() {} }; H.mods.unshift(S.mod);
    if (H.extraScenes && H.extraScenes.indexOf(scene) < 0) H.extraScenes.push(scene);
    bindInput(); hudOpen(); try { if (window.HHud && HHud.prompt) HHud.prompt('', ''); } catch (e) {}
    F.active = true; F.phase = o.phase || 'open'; F._last = null;
    F.setCrew(o.crew || {}); if (o.seat === 'gunner') F.seat('gunner', true);
    placeRig(0); camera(0, H.camera);
    try { if (window.HAudio && HAudio.ambience) HAudio.ambience(0.8, { sky: 1, la: 0.5, night: S.night > 0.5 ? 1 : 0 }); } catch (e) {}
    try { if (world.look && world.look.sweep) world.look.sweep(); H.renderer.compile(scene, H.camera); } catch (e) {}
    return true;
  };

  /* ---- one frame (game dt only; never called while paused) */
  function frame(dt) {
    if (!S) return; const H = S.H, I = S.inp, c = S.ctl; dt = Math.min(dt, 0.1); S.dtR = dt; S.time += dt; S.stats.time = S.time; S.prevP.copy(S.p);
    readInput(dt);
    // keys: seat, camera, land, hook
    if (!S.frozen && !S.dead && !F.T.bot) {
      if (I.seat) F.seat(S.seat === 'pilot' ? 'gunner' : 'pilot');
      if (I.cam && S.seat === 'pilot') { S.cam.mode = S.cam.mode === 'chase' ? 'cockpit' : 'chase'; S.cam.snap = true; hudToast(tx(S.cam.mode === 'chase' ? 'fl_cam_chase' : 'fl_cam_cockpit')); }
      if (I.land && S.seat === 'pilot' && (S.autoZone || landZone())) { S.autoZone = S.autoZone ? null : landZone(); if (S.autoZone) hudToast(tx('fl_autoland')); }
      else if (I.land && S.seat === 'pilot') { const pd = landPad(); if (S.autoLand) S.autoLand = null; else if (pd && !(S.landed && hyp(pd.x - S.p.x, pd.z - S.p.z) < pd.r)) { F.autoLand(pd.x, pd.z); S.autoLand.y = pd.y; hudToast(tx('fl_autoland')); } else if (!S.grounded) { F.autoLand(); hudToast(tx('fl_autoland')); } }
    }
    hookInput(dt);
    // who flies
    c.land = false; S.hand = false;
    if (S.dead) { c.vx = c.vz = 0; c.vs = null; }
    else if (F.T.bot) botTick(dt);
    else if (S.frozen) { c.vx = c.vz = 0; c.vs = null; c.h = S.h; }
    else if (S.seat === 'gunner') { gunnerFly(dt); gunIdle(dt); }
    else { pilotCtl(dt); S.hand = true; }
    engineTick(dt, I);
    if (S.dead) deadTick(dt); else flight(dt);
    slingTick(dt); contact(dt); if (!S.dead || S.grounded === false) collide(dt);
    if (S.landed && !S.landedT0) S.landedT0 = S.time; if (!S.landed) S.landedT0 = 0;
    // threats
    threatsTick(dt);
    projTick(dt); weaponsTick(dt);
    gatesTick(dt); padsTick(dt); hoverTick(dt);
    crewTick(dt); washTick(dt);
    placeRig(dt); audioTick(dt);
    if (S.timer && S.timer.t > 0) { S.timer.t -= dt; if (S.timer.t <= 0) { S.timer.t = 0; emit('timeout', { tag: S.timer.tag || null }); } }
    if (S.dead) { S.deadT += dt; if (S.o.autoReset && S.deadT > (S.o.autoReset === true ? 4 : S.o.autoReset) / fast()) { S.retries++; F.reset({ at: S.resetAt, grounded: S.resetAt.grounded }); } }
    if (S && S.o.update) { try { S.o.update(dt); } catch (e) { console.error('HFly update', e); } }
  }
  function camera(dt, cam) {
    if (!S) return; camTick(dt, cam); aimTick();
    const W = S.world; try { if (W.update) W.update(dt, S.p, cam); } catch (e) { console.error('HFly world.update', e); }
    if (W.look) { try { W.look.update(dt, cam); const li = W.look.interior; if (li) { if (li.exposure !== undefined) S.int.exposure = li.exposure; if (li.grade !== undefined) S.int.grade = li.grade; if (li.bloomTh !== undefined) S.int.bloomTh = li.bloomTh; } S.night = W.look.lamp || 0; } catch (e) {} }
    if (S.fx && S.fx.update) { try { S.fx.update(dt, cam); } catch (e) {} }
    if (dt > 0) hudTick(dt);
  }
  // the helicopter rig follows the body; its animation gets what the cockpit shows
  const _panel = { pitch: 0, roll: 0, alt: 0, agl: 0, spd: 0, vs: 0, h: 0, torque: 0, rpm: 0, hp: 1, lock: 0, heat: 0, low: false, fire: false, rockets: 0, flares: 0, blips: null };
  const _st = { rpm: 0, coll: 0, tiltX: 0, tiltZ: 0, night: 0, fx: null, cam: null, cockpit: false, panel: _panel, stickX: 0, stickY: 0, land: 0, t: 0, haze: true };
  function placeRig(dt) {
    const g = S.rig.group; g.position.copy(S.p); g.rotation.set(S.pit, S.h, S.rol, 'YXZ');
    const P = _panel, cock = S.cam.vis === 'cockpit'; P.pitch = S.pit; P.roll = S.rol; P.alt = S.p.y; P.agl = S.agl; P.spd = hyp(S.v.x, S.v.z); P.vs = S.v.y; P.h = S.h; P.torque = S.torque; P.rpm = S.rpm; P.hp = S.hp; P.lock = S.lockK; P.heat = S.gunP.heat; P.low = S.hp < 0.3; P.fire = S.hp < 0.15; P.rockets = S.rk.n; P.flares = S.fl.n;
    S.landK = lerp(S.landK, S.night > 0.35 && S.agl < 70 && S.rpm > 0.9 ? 1 : 0, damp(3, dt || 1));
    const st = _st; st.rpm = S.rpm; st.coll = S.coll; st.tiltX = clamp(S.pitV * 0.04, -0.07, 0.07); st.tiltZ = clamp(S.rolV * 0.04, -0.07, 0.07); st.night = S.night; st.fx = S.fx; st.cam = S.H.camera; st.cockpit = cock;
    st.stickX = clamp(S.rolV * 0.6 + S.rol * 0.5, -1, 1); st.stickY = clamp(S.pit * 1.4, -1, 1); st.land = S.landK; st.t = S.time;
    S.rig.setDamage && S.rig.setDamage(sat((1 - S.hp) * 1.15 - 0.05)); try { S.rig.update(dt, st); } catch (e) { if (!S.rigErr) { S.rigErr = true; console.error('HFly rig.update', e); } }
  }
  function threatsTick(dt) {
    const P = S.p; let n1 = null, n2 = null, d1 = 900, d2 = 900;
    for (const e of S.air) { e.near = false; if (!e.alive && !e.dying) continue; const d = hyp(e.x - P.x, e.y - P.y, e.z - P.z); if (d < d1) { n2 = n1; d2 = d1; n1 = e; d1 = d; } else if (d < d2) { n2 = e; d2 = d; } }
    if (n1) n1.near = true; if (n2) n2.near = true;
    for (let i = S.air.length - 1; i >= 0; i--) airTick(S.air[i], dt);
    let lk = null, lkK = 0; for (const e of S.ground) { if (e.alive && e.lock > lkK) { lkK = e.lock; lk = e; } } S.lockBy = lk; S.lockK = lkK;
    for (let i = S.ground.length - 1; i >= 0; i--) groundTick(S.ground[i], dt);
    S.pruneT = (S.pruneT || 0) - dt; if (S.pruneT <= 0) { S.pruneT = 1; pruneWrecks(); }
    for (const f of S.friends) friendTick(f, dt);
    let mi = false; for (const p of S.projs) if (p.kind === 'missile' && p.tgtMe) { mi = true; break; } S.missileIn = mi; if (mi) S.lockK = 1;
  }
  // G: lower the hook (or raise it); hold G 0.6 s with a load on = release
  function hookInput(dt) {
    const I = S.inp, L = S.sl; if (S.frozen || S.dead) { L.holdG = 0; return; }
    // (g5) relaxed: the hook lets go of a load only over its drop zone (a held G away from it cannot lose the POD)
    if (L.state === 'attached' || L.state === 'pinned') { const zoneOk = LV.slingMin <= 0 || L.zones.some(z => hyp(L.p.x - z.x, L.p.z - z.z) < z.r * 1.5); if (I.hookHeld && zoneOk) { L.holdG += dt / 0.6; if (L.holdG >= 1) { L.holdG = 0; sling.release(); } } else L.holdG = 0; return; }
    L.holdG = 0; if (!I.hook) return;
    if (L.state === 'up' || L.state === 'delivered' || L.state === 'down') sling.lower(S.o.hookLen || 12); else if (L.state === 'lowered') sling.raise();
  }
  // dead: it falls, spinning, and burns where it lands
  function deadTick(dt) {
    const P = S.p, V = S.v; if (S.grounded) { V.set(0, 0, 0); if (!S.wrecked) { S.wrecked = true; if (S.fx) { S.fx.explosion(P.x, P.y + 1.5, P.z, { r: 8, big: true, scorch: true }); S.fx.burst('debris', P.x, P.y + 1, P.z, { n: 14, speed: 12, life: 2, size: 0.6 }); } sfx('explBig', { x: P.x, y: P.y, z: P.z, intensity: 1 }); trauma(0.8); } S.rpm = Math.max(0, S.rpm - dt * 0.4); return; }
    V.y -= G9 * 0.85 * dt; V.x *= Math.exp(-0.3 * dt); V.z *= Math.exp(-0.3 * dt); S.yawV = lerp(S.yawV, 3.2, damp(1.5, dt)); S.h = wrap(S.h + S.yawV * dt); S.pit = lerp(S.pit, 0.35, damp(1, dt)); S.rol = Math.sin(S.deadT * 2.6) * 0.3;
    P.addScaledVector(V, dt); S.rpm = Math.max(0.3, S.rpm - dt * 0.2);
  }
  // the engine and rotor voices, the beds, the alarm
  function audioTick(dt) {
    const P = S.p, cab = S.cam.vis === 'cockpit' || S.cam.vis === 'gunner' ? 0.75 : 0, run = S.eng === 'on' || (S.eng === 'start' && S.engT > 2.5) || (S.eng === 'stop' && S.rpm > 0.15) || (S.dead && S.rpm > 0.3);
    loopSet('turb', 'heliTurbine', run, { x: P.x, y: P.y + 3, z: P.z, rate: S.rpm, load: S.coll, cabin: cab, level: 1 });
    loopSet('rotor', 'heliRotor', run, { x: P.x, y: P.y + 3.9, z: P.z, rate: S.rpm, load: sat(0.25 + S.coll * 0.5 + Math.abs(S.rolV) * 0.3 + S.liftK * 0.1), cabin: cab, kind: 'heavy', level: 1 });
    S.ambT -= dt; if (S.ambT <= 0 && window.HAudio && HAudio.ambience) { S.ambT = 1; const k = sat(S.agl / 150); if (Math.abs(k - S.amb) > 0.08) { S.amb = k; try { HAudio.ambience(0.8, { sky: 0.4 + 0.6 * k, la: 0.6 * (1 - k) + 0.15, night: S.night > 0.5 ? 1 : 0 }); } catch (e) {} } }
    if (S.hp < 0.15 && !S.dead) { S.alarmT -= dt; if (S.alarmT <= 0) { S.alarmT = 3; sfx('heliAlarm', { kind: 'fire' }); } }
  }

  /* ---- seats, the camera, freeze */
  F.seat = function (seat, quiet) {
    if (!S) return false; seat = seat === 'gunner' ? 'gunner' : 'pilot'; if (seat === S.seat) return true; if (seat === 'gunner' && !gunnerGun()) return false;
    S.seat = seat; const C = S.cam; S.mb = 0;
    if (seat === 'gunner') { C.yaw = wrap(S.h + (S.gSide === 'R' ? -PI / 2 : PI / 2)); C.pitch = -0.25; S.autoS = {}; } else { C.yaw = S.h; C.pitch = -0.12; }
    C.snap = true; hudHelp(); HUD.helpT = Math.max(HUD.helpT, 4);
    if (!quiet) hudToast(tx(seat === 'gunner' ? 'fl_seat_gunner' : 'fl_seat_pilot')); emit('seat', { seat }); return true;
  };
  F.freeze = function (on) { if (!S) return; S.frozen = !!on; if (on) { S.mb = 0; S.tb.fire = S.tb.rkt = false; S.inp.fire = S.inp.rocket = false; S.autoLand = null; S.autoZone = null; } };
  F.cam = function (s) { if (!S) return; S.shot = s || null; S.cam.shotSnap = true; S.cam.snap = true; };
  // task timers follow the level (x2 on normal, none on relaxed: they only add stress); base = the story's own seconds
  F.timer = function (sec, tag) { if (!S) return; S.timer = sec && LV.timer ? { t: sec * LV.timer, tag: tag || null, base: sec } : null; };
  F.hud = function (on) { if (S) S.hideHud = !on; };
  F.state = function () { if (!S) return null; return { x: S.p.x, y: S.p.y, z: S.p.z, h: S.h, vx: S.v.x, vy: S.v.y, vz: S.v.z, agl: S.agl, hp: S.hp, rpm: S.rpm, eng: S.eng, grounded: S.grounded, landed: S.landed, pad: S.landPad, seat: S.seat, dead: S.dead, cam: S.cam.vis, sling: S.sl.state }; };
  F.teleport = function (at, o) { if (!S) return; const p = xyz(at, {}); o = o || {}; const ox = S.p.x, oy = S.p.y, oz = S.p.z; S.p.set(p.x, p.y, p.z); S.v.set(0, 0, 0); S.h = p.h || S.h; S.altHold = p.y; S.cam.yaw = S.h; S.cam.snap = true; S.prevP.copy(S.p); if (o.grounded) { S.p.y = support(p.x, p.z, p.y + 1); S.grounded = S.landed = true; }
    const L = S.sl; if (L.state === 'lowered' || L.state === 'attached') { L.p.x += S.p.x - ox; L.p.y += S.p.y - oy; L.p.z += S.p.z - oz; L.v.set(0, 0, 0); } placeRig(0); }; // a hanging load comes along (a pinned one stays)
  // (g5) a new checkpoint tops the hull up to the level's floor (relaxed: full)
  F.topUp = function () { if (!S || S.dead || !LV.topUp) return; if (S.hp < LV.topUp) { S.hp = LV.topUp; if (S.hp >= 0.3) S.lowSaid = false; emit('topUp', { hp: S.hp }); } };
  // (g5) the gunner seat with the autopilot flying the objective ("Ido flies — I'm on the gun"); off = back to the controls
  F.gunnerAuto = function (on) { if (!S) return false; if (on && !gunnerGun()) return false; S.autoLand = null; S.autoZone = null; const ok = F.seat(on ? 'gunner' : 'pilot'); if (ok) { S.stats.gunnerT0 = on ? S.time : null; emit('gunnerAuto', { on: !!on }); } return ok; };
  // (g5) rows for the pause / help overlay: the flight level (3 buttons), the gunner seat toggle, the controls of the input in use.
  // The buttons work through one document-level click handler (data-flv / data-fgun), so the host only drops the HTML in.
  F.pauseHTML = function () {
    const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    const lv = ['relaxed', 'normal', 'ace'].map(l => `<button type="button" class="fl-pz-b${l === F._level ? ' on' : ''}" data-flv="${l}">${esc(tx('fl_lv_' + l))}</button>`).join('');
    const g = S && S.seat === 'gunner', canG = !!(S && !S.dead && gunnerGun());
    const m = F.inMode(), ctl = S ? tx(helpKey()) : '';
    return `<div class="fl-pz"><div><span>${esc(tx('fl_lv'))}</span><b class="fl-pz-row">${lv}</b></div><div class="fl-pz-d">${esc(tx('fl_lvd_' + F._level))}</div>` +
      (canG ? `<div><b class="fl-pz-row"><button type="button" class="fl-pz-b wide${g ? ' on' : ''}" data-fgun="${g ? 0 : 1}">${esc(tx(g ? 'fl_gunner_off' : 'fl_gunner_on'))}</button></b></div>${g ? '' : `<div class="fl-pz-d">${esc(tx('fl_gunner_d'))}</div>`}` : '') +
      (ctl ? `<div class="fl-pz-c"><span>${esc(tx('fl_ctl'))} · ${esc(tx('fl_ctl_' + m))}</span><p>${esc(ctl)}</p></div>` : '') + '</div>';
  };
  if (typeof document !== 'undefined') {
    document.addEventListener('click', e => { const b = e.target && e.target.closest && e.target.closest('[data-flv],[data-fgun]'); if (!b) return; e.preventDefault(); e.stopPropagation();
      if (b.dataset.flv) F.setLevel(b.dataset.flv); else F.gunnerAuto(b.dataset.fgun === '1');
      const box = b.closest('.fl-pz'); if (box) { const t = document.createElement('div'); t.innerHTML = F.pauseHTML(); box.replaceWith(t.firstChild); } }, true);
    const st = document.createElement('style'); st.textContent = `.fl-pz { margin-top:10px; display:flex; flex-direction:column; gap:6px; } .fl-pz-row { display:flex; gap:6px; flex-wrap:wrap; justify-content:flex-end; }
      .fl-pz-b { font:700 14px/1 var(--body,sans-serif); padding:9px 14px; border-radius:8px; border:1px solid rgba(255,255,255,.35); background:rgba(255,255,255,.08); color:#fff; cursor:pointer; min-height:40px; }
      .fl-pz-b.on { background:#ffd23a; color:#111; border-color:#ffd23a; } .fl-pz-b.wide { width:100%; } .fl-pz-d { font-size:13px; opacity:.8; }
      .fl-pz-c p { margin:4px 0 0; font-size:13px; line-height:1.45; opacity:.9; white-space:normal; }
      #stage.compact .fl-pz-row { gap:calc(10px * var(--px) / 1.15); } #stage.compact .fl-pz-b { min-height:calc(48px * var(--px) / 1.15); min-width:calc(48px * var(--px) / 1.15); padding:0 16px; font-size:17px; }   /* (g10) phones: 48 px targets on the pause screen */`; (document.head || document.documentElement).appendChild(st);
  }
  F.repair = function (k) { if (!S) return; S.hp = Math.min(1, S.hp + (k === undefined ? 1 : k)); if (S.hp >= 0.3) S.lowSaid = false; };
  F.done = function (ok, extra) { if (!S) return; const r = Object.assign({ ok: ok !== false, time: S.time, retries: S.retries, phase: F.phase, stats: F.stats() }, extra || {}); if (S.o.onDone) { try { S.o.onDone(r); } catch (e) { console.error('HFly onDone', e); } } return r; };

  /* ---- reset: clears every air / ground / friend / gate / pad / task, puts the helicopter back (same rig, same world) */
  F.reset = function (o) {
    if (!S) return false; o = o || {}; clearAll();
    const at = xyz(o.at || S.resetAt, {}), sup = support(at.x, at.z, at.y === undefined || isNaN(at.y) ? 1e5 : at.y + 1);
    const grounded = o.grounded !== undefined ? !!o.grounded : (at.y === undefined || isNaN(at.y) || at.y - sup < 1.5);
    S.p.set(at.x, grounded ? sup : at.y, at.z); S.v.set(0, 0, 0); S.prevP.copy(S.p); S.h = at.h || 0; S.pit = S.rol = S.pitV = S.rolV = S.yawV = 0;
    S.hp = o.hp === undefined ? 1 : o.hp; S.dead = false; S.deadT = 0; S.wrecked = false; S.lowSaid = false; S.grounded = S.landed = grounded; S.gndT = grounded ? 1 : 0; S.everAir = !grounded; S.altHold = S.p.y; S.holdReset = true; S.autoLand = null; S.autoZone = null;
    if (grounded && o.engine !== 'on') { S.eng = o.engine === 'off' ? 'off' : 'on'; S.rpm = S.eng === 'on' ? 1 : 0; } else { S.eng = 'on'; S.rpm = 1; }
    S.rk.n = WP.rkN; S.rk.rel = 0; S.fl.n = WP.flN; S.fl.t = 0; for (const g of [S.gunP, S.gunG, S.gunA]) { g.heat = 0; g.over = false; g.spin = 0; g.tgt = null; }
    const C = S.cam; C.yaw = S.h; C.pitch = -0.12; C.snap = true; C.trauma = 0; C.cine = 0; S.shot = null; S.hud.hurt = 0; HUD.warnT = 0;   // the last life's HELICOPTER DOWN (its timer stood still while the HUD was hidden)
    if (S.rig.setDamage) S.rig.setDamage(0); S.rig.group.visible = true;
    placeRig(0); // the rig first: an instant load hangs from where the hook is NOW (not from the wreck's place)
    if (o.sling && o.sling.obj !== undefined) sling.attach(o.sling.obj, Object.assign({ instant: true }, o.sling));
    S.resetAt = { x: at.x, y: at.y, z: at.z, h: at.h || 0, grounded };
    placeRig(0); emit('reset', {}); return true;
  };
  function clearAll() {
    for (const e of S.air.concat(S.ground, S.friends)) { if (e.loop) { try { e.loop.stop(0.1); } catch (er) {} e.loop = null; } disposeEnt(e); } S.air.length = S.ground.length = S.friends.length = 0; S.rigN = 0;
    for (const g of S.gates) if (g.mesh.parent) g.mesh.parent.remove(g.mesh); S.gates.length = 0; S.gateAct = S.gateNxt = null;
    for (const p of S.padTasks) if (p.grp.parent) p.grp.parent.remove(p.grp); S.padTasks.length = 0; for (const h of S.hoverT) if (h.grp.parent) h.grp.parent.remove(h.grp); S.hoverT.length = 0;
    for (const p of S.projs) if (p.loop) { try { p.loop.stop(0.05); } catch (e) {} } S.projs.length = 0;
    const L = S.sl; L.state = 'up'; L.obj = null; L.hp = 1; L.zones.length = 0; L.pinned = false; L.drop = false; L.holdG = 0; L.lostPending = false; S.slAttached = false; S.slFx = S.slFy = S.slFz = 0;
    S.timer = null; S.lockBy = null; S.lockK = 0; S.missileIn = false; S.auto = null; S.bot.task = null;
    try { if (S.fx && S.fx.clear) S.fx.clear(); } catch (e) {}
  }

  /* ---- close / stop */
  F.close = function () {
    if (!S) return; const H = S.H, ses = S;
    F._last = { ok: !S.dead, time: S.time, retries: S.retries, phase: F.phase, stats: F.stats() };
    try { unbindInput(); } catch (e) {} try { hudClose(); } catch (e) {} try { loopsOff(); } catch (e) {}
    try { const i = H.mods.indexOf(S.mod); if (i >= 0) H.mods.splice(i, 1); if (S.btn0) Input.BTN = S.btn0; } catch (e) {}
    try { for (const b of S.borrowed.slice()) giveBack(b.rig); } catch (e) { console.error('HFly giveBack', e); }
    try { clearAll(); } catch (e) {} try { freePool(); } catch (e) {}
    try { if (S.projMesh) { const pm = S.projMesh; if (pm.im.parent) pm.im.parent.remove(pm.im); for (const s of pm.sprites) if (s.parent) s.parent.remove(s); } if (S.route) for (const s of S.route.sprites) if (s.parent) s.parent.remove(s); if (S.sl.inst) { if (S.sl.inst.parent) S.sl.inst.parent.remove(S.sl.inst); if (S.sl.hookM && S.sl.hookM.parent) S.sl.hookM.parent.remove(S.sl.hookM); } } catch (e) {}
    try { if (S.ownRig) S.rig.dispose(); else { const g = S.rig.group; if (g.parent) g.parent.remove(g); if (S.rigParent0) { S.rigParent0.add(g); g.position.copy(S.rigXf0.p); g.rotation.copy(S.rigXf0.r); } } } catch (e) {}
    try { const c = H.camera, s = S.cam0; c.fov = s.fov; c.near = s.near; c.far = s.far; c.updateProjectionMatrix(); } catch (e) {}
    try { if (S.ownWorld) S.world.dispose(); } catch (e) {}
    try { for (let i = F._own.length - 1; i >= S.own0; i--) { try { F._own[i].dispose(); } catch (er) {} } F._own.length = Math.min(F._own.length, S.own0); } catch (e) {}
    try { if (H.interior === S.int) { H.interior = S.prevInt; H.state = S.prevInt ? 'interior' : (S.prevState === 'interior' ? 'play' : S.prevState || 'play'); } } catch (e) {}
    S = null; F.active = false; F.phase = 'off';
    for (const l of F._listeners.slice()) if (l.type === 'close') { try { l.fn({ type: 'close', ev: 'close' }); } catch (e) {} } void ses;
  };
  F.stop = function () {
    try { F.close(); } catch (e) { console.error('HFly.stop', e); } if (S) { try { hudClose(); } catch (e) {} S = null; }
    for (const x of F._own) { try { x.dispose(); } catch (e) {} } F._own.length = 0; try { freeMats(); } catch (e) {} _dotTex = null; F.active = false; F.phase = 'off';
  };
  F.setQuality = function (q) { if (!CAPS[q]) return false; if (!S) return true; S.q = q; S.cap = CAPS[q]; try { crewVis(); } catch (e) {} return true; };
  F.stats = () => { if (!S) return F._last ? F._last.stats : null; const s = S.stats; return { time: S.time, shots: s.shots, hits: s.hits, airKills: s.airKills, groundKills: Object.assign({}, s.groundKills), damage: s.damage, crashes: s.crashes, podHp: S.sl.hp, gates: s.gates, rockets: s.rockets, flares: s.flares, autoFlares: s.autoFlares || 0, bumps: s.bumps, level: F._level }; };

  /* ---- test hooks: T = { fast, bot, god }, goto(phase), win() (finish what is current), lose(kind), shot(name) */
  F.goto = phase => { F.phase = String(phase); if (S) emit('phase', { phase: F.phase }); return true; };
  F.win = function () {
    if (!S) return false; const hv = S.hoverT.find(h => !h.done); if (hv) { hv.t = hv.hold + 1; return true; }   // + 1: outside the ring the hold drains before it is checked (fix, sky4)
    const pd = S.padTasks.find(p => !p.done); if (pd) { pd.done = true; pd.grp.visible = false; emit('pad', { id: pd.id, need: pd.need, state: 'done', tag: pd.tag }); return true; }
    if (S.gateAct) { passGate(S.gateAct); return true; }
    const L = S.sl; if ((L.state === 'attached' || L.state === 'pinned') && L.zones.length) { const z = L.zones[0]; L.state = 'delivered'; S.slAttached = false; if (L.obj) L.obj.position.set(z.x, z.y, z.z); emit('sling', { state: 'delivered', hp: L.hp, x: z.x, y: z.y, z: z.z }); return true; }
    let n = 0; forEnts(e => { if (e.alive && e.hostile) { killEnt(e, 'player'); n++; } }); return n > 0;
  };
  F.lose = function (kind) {
    if (!S) return false; kind = kind || 'crash';
    if (kind === 'crash') { const g = F.T.god; F.T.god = false; crash('test'); F.T.god = g; }
    else if (kind === 'lost') { if (S.sl.state === 'attached' || S.sl.state === 'pinned') slingLost('test'); else emit('sling', { state: 'lost', hp: 0, why: 'test' }); }
    else if (kind === 'timeout') { S.timer = null; emit('timeout', { tag: null }); }
    else if (kind === 'friendLost') { for (const f of S.friends) if (f.alive) { hurtFriend(f, 1e9); break; } }
    else return false; return true;
  };
  // contact-sheet cameras: 'chase' 'cockpit' 'gunner' 'front' 'side' 'rear' 'top' 'low' 'door' (null = back to play)
  F.shot = function (name) {
    if (!S) return false; if (!name) { S.shot = null; S.cam.snap = true; return true; }
    if (name === 'chase' || name === 'cockpit') { S.shot = null; S.cam.mode = name; S.cam.snap = true; return true; }
    if (name === 'gunner') { S.shot = null; return F.seat('gunner', true); }
    const P = S.p, h = S.h, fw = [Math.sin(h), Math.cos(h)], lf = [Math.cos(h), -Math.sin(h)];
    const V = { front: [fw[0] * 16, 3.2, fw[1] * 16, 45], side: [lf[0] * 17, 2.6, lf[1] * 17, 45], rear: [-fw[0] * 20 + lf[0] * 6, 4, -fw[1] * 20 + lf[1] * 6, 48], top: [fw[0] * 2 + 0.01, 30, fw[1] * 2, 50], low: [fw[0] * 9 - lf[0] * 6, 0.8, fw[1] * 9 - lf[1] * 6, 50],
      door: [lf[0] * 4.2 + fw[0] * 0.6, 2.2, lf[1] * 4.2 + fw[1] * 0.6, 58], q34: [fw[0] * 12 + lf[0] * 10, 5, fw[1] * 12 + lf[1] * 10, 45] }[name];
    if (!V) return false; S.shot = { pos: [P.x + V[0], P.y + V[1], P.z + V[2]], look: { x: P.x, y: P.y + 1.8, z: P.z }, fov: V[3], ease: 0.01 }; S.cam.shotSnap = true; return true;
  };
  F.debug = () => S;
  window.HFly = F;
})();
