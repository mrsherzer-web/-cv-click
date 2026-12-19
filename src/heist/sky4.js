/* HSky4 (window.HSky4): chapter 3, mission 4 "LOS ANGELES" — the flight segments, on HFly (the NESHER, its weapons, the
   enemies, the tasks) over HLA (the one LA map). Hebrew first + English (LANG). three.js r128 through Heist.T; no imports,
   no external assets, no localStorage, no wall clock: everything runs on the game dt (nothing moves while paused).

   ======================================================================================= THE API AS BUILT
   HSky4.open(H, opts) -> true | false   (false when HFly or HLA is missing or H.renderer is null)
     opts = { seg: 'takeoff' | 'airwar' | 'lift' | 'escape', crew: { yoav, hadar, ido, nehorai, dolev, gefen } (rigs LENT
       by the story), aboard: [ids], seat: 'pilot' | 'gunner', quality, seen: [film names] | { name: true } (films to
       skip), onEvent(ev), onDone(result), onFail(kind, retry), cp (added: the checkpoint to start at) }
     seat 'gunner' puts the player on Hadar's door gun at every start / retry of airwar, lift and escape (the autopilot
     flies; C / SEAT goes back to the stick); takeoff, the lesson, always starts on the stick. aboard is not read: who
     rides is fixed per checkpoint (the spec's who-is-where table, see the segments below).
     It calls HLA.build(H, { preset, q }) itself (idempotent; a built map starts at once, else a black holding interior
     waits for the build), sets the hour with HLA.setTime and opens HFly over HLA.world. It never disposes the map.
     The crew: every lent rig's parent, position, rotation, scale and visibility are recorded at open and put back on
     close (HFly seats them with setCrew / board; HSky4 stands Yoav and Nehorai on the overwatch roof itself). Without
     crew HSky4 makes its own six (HModels.person x5 + the HD Gefen when HHD is ready), cached per renderer, freed by stop().
   HSky4.close({ black }) (idempotent; closes HFly, gives the rigs back, restores the interior the story had; black keeps
     HHud's fade at 1, else it fades in over 0.4 s) . HSky4.stop() = close + drop the caches . HSky4.active . HSky4.seg .
     HSky4.phase (the checkpoint, 'loading', 'stub' or 'off') . HSky4.setQuality(q) . HSky4.retry() (added)
   'takeoff' (step 7, golden hour into dusk). Checkpoints liftoff / gates / pickup / dogfight.
     liftoff: NESHER on COBRA TOWER's pad (Ido flies, Hadar on the right door gun, Gefen + Dolev in the back), Cobra
       squads burst onto the roof (film 'lift'); climb into the ring above the roof and hold it.
     gates: Sunny's course through downtown, 6 rings: off the tower, south, west down a street, north up another, under the
       sky-bridge, back east. Sunny teaches each control as it is needed (desktop and touch wording), with a key tip
       under the heading tape (HFly's own full key strip is off: help: false; the tips swap keys <-> touch labels live;
       on a narrow stage the tip, and a title card, drop below the objective panel when they would cover it).
       A retry resumes the course at the ring that was missed: NESHER waits in the last ring flown, nose on the next.
     pickup: two Cobra nests pin Yoav and Nehorai on the overwatch roof (the guns / rockets lesson), then land on their
       roof (yellow ring) and they board (HFly.board). A 4-minute timer (timeout).
     dogfight: the Queen's second helicopter rises behind the towers (film 'queen'); a boss in 3 phases (HFly 'boss'),
       two escorts at 66 %; at 12 % (or if a rocket finishes her) she is taken over by a scripted wreck that autorotates
       into THE WASH (or the stadium if nearer) and settles there, smoking: she survives (film 'down'). Then onDone.
   'airwar' (step 8, night). Checkpoints war / jobs / canyon.
     war: film 'war' over the east side (HLA.skirmish street battles, burning wrecks, tracers); three jobs in any order:
       convoy — six Jackal vehicles (5 on med, 4 on low) roll from the yard to Sunny's garage along HLA roads when NESHER comes within 560 m
         of the yard, after 150 s, or when another job is done; they shoot the garage (an HFly friend, 2600 hp) once
         within 260 m; the garage lost = fail 'friendLost'.
       nests — four Cobra rooftop nests and a squad 270-400 m round the garage; then land in Sunny's lot and hold
         6 s while the gear is loaded (NESHER frozen, a breather).
       trucks — two Jackal launcher trucks and two escorts (one on low) going back and forth on THE 99 (flares lesson
         on the first lock).
       Budget (med / low): past 320 / 200 m a car this file spawns is drawn as one instance of HLAKit.vehicleLOD(kind)
       (one InstancedMesh per kind), every wreck is that merged mesh in a dark tint, and its cars cast no shadows.
       Seat switching (C / SEAT): pilot -> Hadar's door gun (R) -> Dolev's door gun (L) -> pilot; the autopilot circles.
     jobs: the same as war after the first job is done (a retry keeps the jobs already done; no film).
     canyon: fly to the hills; two Gardener helicopters come off the ridge; then hover low over the canyon LZ under
       THE ORCHID and the four rope down (HFly.drop(['yoav', 'gefen', 'nehorai', 'dolev'])); film 'drop'; onDone.
   'lift' (step 10, 23:40, night). Checkpoints strain / free.
     Our own POD (HLAKit.prop('pod'), lit) stands in for the map's: HLA.orchidRoof(true) opens the greenhouse roof and
     its POD is hidden while the segment is open (close() shows it again). The greenhouse gets benches of orchids, violet
     grow bars, a haze volume (+ a violet lamp on high), the vault floor ring and four clamp jaws; the club's two
     searchlights sweep the sky. Yoav, Gefen, Nehorai and Dolev ride on the POD's roof (their rigs parented to it).
     strain: film 'roof'; the cable is on (HFly.sling.attach pinned, 18 m) and NESHER holds a hover ring over the open
       roof (r 8 m, 36 s of hold = the winch; the bar and 'Winch n %' fill with it, outside the ring it drains). Under
       fire: Gardener squads on the club roof and in the motor court, two SUV waves up the west hillside, a Gardener
       helicopter at 30 %; clamps snap at 25 / 62 / 86 %. At 49 % a magnet truck parks in the motor court and holds the
       winch at 50 % until it is destroyed (the objective points at it; Sunny says switch to Hadar's gun: in the gunner
       seat Ido holds the hover by himself). The last clamp: the POD tears free (event podFree, film 'tear'): a swinging
       14 m sling load.
     free: a launcher SUV in the motor court and a second Gardener helicopter; climb into the ring above the club
       (r 12, hold 3 s); then the four climb the cable from the POD's roof into the cabin (HFly.board, film 'board');
       all six aboard, onDone.
   'escape' (step 11, night). Checkpoints canyon / towers / wash / port (+ an internal 'deck' stage in port).
     The POD hangs 12 m under NESHER the whole way (its hp: opts.podHp, else what the lift left, at least 50 %). Each
     leg is a run of rings (the next three shown) set 26+ m over the highest roof or ridge of the leg into them, so a
     straight run at them keeps the POD clear; NESHER is topped up to 60 % hp at each new leg.
     canyon: film 'escape'; down the canyon (8 rings); two Gardener helicopters off the club must be shot down; two
       launcher SUVs (flares) on the road below.
     towers: between the towers (10 rings, the corridor at 78 m): Cobra nests on the tower roofs, Jackal squads on the
       low roofs (both come up at the third ring), the Queen on the radio and her two cobra2 escorts (must be shot down).
     wash: along THE WASH (9 rings, out north round the tower first): Jackal technicals in the bed, Jackal nests on the
       banks, Gardener launcher SUVs, both gangs' street skirmishes (HLA.skirmish).
     port: a ring over the port; the Director's black gunship rises from behind GOLDEN PELICAN (film 'director'; its
       searchlight hunts the POD and burns red while he locks on); a boss in 3 phases (HFly 'boss', 2200 hp): two
       Gardener escorts at 66 %; at 33 % his salvos at the POD (a lock warning, 1.6 s, then four rockets at where the
       POD will be: a dodge of ~8 m clears them; a hit takes 2-9 % and never below 12 %). At 12 % he limps out to sea,
       burning, his searchlight sputtering (event directorFled, film 'dirOut'): he survives. Then the deck stage (checkpoint event how 'deck'):
       a yellow ring on the deck pad; set the POD down in it (delivered = at rest inside, slow) -> film 'deck', onDone.
     In the gunner seat the autopilot flies these for the player: the strain hover, the climb ring, every leg's rings,
       an orbit round the Director, the set-down (HFly.autopilot; the player shoots).
   Result: { ok, seg, time (game seconds since open, retries included), retries, stats (HFly.stats()), podHp (null in
     takeoff / airwar; the POD's hp 0..1 at the end of lift, at the set-down in escape), kills: { air, jackal, cobra,
     gardener } (air = every air kill; the others ground kills by faction), films: [names played], cp (the last
     checkpoint), queenDown (takeoff), jobs: [order done] (airwar), dropped: [ids] (airwar), aboard: [six ids] (lift),
     delivered: true, director: 'fled' (escape) }
   Fails: onFail(kind, retry) with kind 'crash' (2.5 s after the crash; a load dropped by the crash is part of it) |
     'timeout' (the pick-up; in lift / escape only through lose()) | 'friendLost' (the garage; in lift / escape only
     through lose()) | 'podLost' (the POD shot to pieces or let go of; at the deck stage a POD let go over the pad
     still counts if it comes to rest in the ring within 6 s). retry() restarts the checkpoint with a repaired NESHER and the POD at its hp at
     that checkpoint (at least 45 %), the kills of that try taken back; in escape's port a retry after the Director is
     gone restarts at the deck stage. retry() may be called inside onFail (it runs on the next frame). Without onFail it
     retries by itself after 2 s (game time). Nothing is lost for good: every fail has a retry. The fail card: with
     onFail HSky4 shows none (the story shows its own); without onFail it shows its own card until the retry.
   Events (onEvent): everything HFly emits (ev.type as HFly's), plus { type: 'checkpoint', cp, how } (followed by
     { type: 'phase', phase: cp, how }: the story turns its step to 'dogfight' on it), { type: 'film',
     name, state: 'start' | 'end', skipped }, { type: 'job', job, state }, { type: 'fail', kind, cp },
     { type: 'retry', cp, retries }, { type: 'queenDown', x, z, where }, { type: 'podFree' } (lift: torn free),
     { type: 'directorFled', x, z } (escape), { type: 'done', result }, all with src: 'sky'; checkpoint how is 'start' |
     'next' | 'retry' | 'jump' | 'deck' (escape's port, the Director gone).
   Films: letterboxed, HFly frozen, the flight HUD hidden; skip = Enter / Space / E, or the skip button (touch, top
     right under the bar). While a film runs the stage gets the class 'sk-filming', which lifts HLAKit's subtitles
     (#lk-ui .lk-sub) above the bottom bar.
     Names: lift, queen, down (takeoff); war, drop (airwar); roof, tear, board (lift); escape, director, dirOut, deck
     (escape). opts.seen skips them; each plays once per open (a retry does not play it again); T.fast plays them 6x
     faster.
   TESTS: HSky4.T = { bot, fast, god } (mirrored into HFly.T and HLA.T, and fast into HLAKit.T.fast);
     HSky4.goto(seg, cp) (jumps inside the open segment or opens it at cp), HSky4.win() (finishes the current beat: a
     film, the climb, a gate, the nests, the landing, the boarding, the Queen, a job, the Gardeners, the drop; in lift
     the magnet truck, the hover, the climb ring; in escape a ring, the must-kill helicopters, the Director (to his
     escape), the set-down; repeated calls finish the segment), HSky4.lose(kind) ('podLost' drops the POD through HFly), HSky4.shot(name) ('chase' 'cockpit' 'gunner' 'front' 'side' 'rear'
     'top' 'low' 'door' 'q34' through HFly.shot, plus 'wide' (a high view of the current beat) and null; null during a
     film goes back to the film's camera), HSky4.debug().
     With T.bot the segment plays itself to the end (the HFly bot flies, films are skipped when T.fast is on too).

   ======================================================================================= DIFFERENCES FROM THE CONTRACT
   - The canyon drop is yoav, gefen, nehorai and dolev (the spec's who-is-where table, HOrchid's ground team), not the
     contract's "(Gefen, Hadar, Dolev, Nehorai)": Hadar stays on the door gun for 'lift', as the table says.
   - Hadar's door gun is the RIGHT one in this module (the tower's Cobras and the first targets are on that side); Dolev
     takes the left one in the seat cycle.
   - Added: opts.cp, HSky4.retry(), HSky4.phase, the events above, the result fields beyond the contract's
     (films, cp, queenDown, jobs, dropped, stub), close({ black }).
   - kills.air counts every helicopter brought down (escorts, Gardeners); the Queen is not a kill (she survives):
     result.queenDown says she went down.
   - Core edits (fix level): fly.js HFly.objective passed plain strings to HHud.setObjective, which reads { t, done }:
     the objective lines showed empty. Fixed in fly.js (noted in its header). la.js: on low the salvage yard's car
     stacks (~80k tris) are culled past 420 m (was 650 m): the airwar view over the yard went over the low budget.
   lift / escape:
   - The POD is this module's own (HLAKit.prop('pod')); the map's POD (HLA.orchidRoof's) is hidden while a lift or
     escape is open and shown again by close(). HLA.orchidRoof(true) is called (the roof stays open after close).
   - Added beats: the magnet truck in the motor court (holds the winch at 50 % until it is destroyed), the clamps
     snapping, the climb ring above the club before the boarding; the Queen's escorts over the towers; the Director's
     salvos at the POD and his searchlight.
   - 'timeout' and 'friendLost' have no source in lift / escape (no timer, no friend to guard): only lose() makes them.
   - Escape's port has a fifth, internal stage: after the Director is gone a retry restarts at the deck (checkpoint
     event how 'deck'), not before him again.
   - The Director is not a kill and never dies: at 12 % (or a finishing hit) a scripted copy limps out to sea and is
     removed 24 s later; result.director = 'fled'.
   - Added opts.podHp: the POD's hp at the start (lift 0.45..1, default 1; escape 0.5..1, default what the last lift
     in this page left, else 1). A retry gives the POD its hp at the checkpoint, at least 45 %. The salvos never take
     the POD under 12 % (only collisions and close blasts can break it).
   - NESHER is topped up to 60 % hp at each new escape leg (escape.heal); a retry repairs her fully, as in sky1.
   - In the gunner seat the autopilot flies the beat (above): the contract's "Ido holds a hover ... the gunner
     defends" is the gunner seat; in the pilot seat the player is Ido and holds it.
   - Added: events podFree, directorFled; checkpoint how 'deck'; result aboard / delivered / director; HSky4 DIFF
     entries (HFly.diff per beat, damage to us / their accuracy / their hp): pull 0.35 / 0.5 / 0.85 (lift), pod 0.5 /
     0.6 / 0.85 (escape legs), boss 0.5 / 0.65 / 0.9 (the port).
   - Core edits (fix level), noted in fly.js's header: HFly.win() finishes a hover task while NESHER is outside its
     ring (the hold drained below its end first: the win never landed); the load's damage is scaled by HFly.diff.dmg
     like the helicopter's; an entity with prio = true is the bot's / auto gunner's first pick (the magnet truck); the
     route dots are 6 on low and 10 on med (26 on high), each is a draw call; the test bot steps away from a wall it
     closes on (it only slowed: rotor strikes in the towers corridor). la.js: GOLDEN PELICAN's deck plate was
     lofted face down (the deck showed the sea from above): rows swapped; on low the salvage yard's car stacks are two
     cars high and the freeways drop the median wall with 6-sided piers (the wash and towers legs over the low budget);
     all noted in its header.
   QA pass (skyqa, real input + bots, he / en, desktop / phone):
   - opts.seat 'gunner' is honoured (it was ignored); opts.aboard is not read (above).
   - A gates retry resumes at the missed ring (it went back to ring 1); films play once per open; a checkpoint also
     emits { type: 'phase' }; with onFail HSky4 shows no fail card of its own (the story's card was under it).
   - A flare that breaks a launcher's lock keeps that launcher quiet 7 s (HFly lets it relock after 2.5 s): the tips
     teach "flares when they lock on", and with 3 flares (+1 per 9 s) two trucks relocking every 5.7 s left a
     first-timer dry in half a minute. HFly itself is unchanged (sky1-3 keep their balance).
   - No Director salvo (nor its warning) while a film runs; the board film's first shot looks down at the climbers.
   - An escape retry resumes the leg at the ring that was missed, or at the leg's fight (the Gardeners, the Queen's
     escorts) when every ring was flown: NESHER and the POD wait in the last ring flown, what those rings brought comes
     back without its lines (the canyon / towers / wash opening lines are skipped too). next / goto start at ring 0.
   - Airwar's canyon: a retry plays Yoav's "to the hills" and Sunny's warning, not the ride's banter again.
   - Escape's first canyon ring is at 360 m (was 349): 39 m over the club's roofs under the leg into it.
   - Core edits (fix level): la.js on low hides the freeway structure chunks past 1400 m (airwar's garage view west
     383k -> 342k triangles); fly.js: the touch wording of the gunner seat's help (fl_helpGT), reset() clears the
     HELICOPTER DOWN warning (it stood 4 s into every retry), and on a touch screen the heading tape and the hull / seat
     row slide into the gap between HHud's objective panel and the radar when the panel would lie under them. All
     noted in their headers.
   Join (the story's HCrewStory4 around it):
   - Added opts.titled: with it a fresh 'start' of takeoff / airwar / escape skips HSky4's own opening title card
     (sk_tkCard / sk_awCard / sk_esCard; the story's bridge card named the step). Retries, goto and the inner cards (gates,
     dogfight, canyon, towers, wash, port) are unchanged; lift keeps its card (the story passes titled false there).
   - The segment's last film holds its last frame while its lines are still being said and stays on through finish()'s
     fade: film(name, dur, fn, lines, { hold, last }) — airwar's 'drop' and escape's 'deck' (hold 10 s). Before, the
     flight HUD came back for the last lines (2-8 s of the chase camera between the film and the story's next scene).
     When the film was seen (opts.seen) the old quiet() wait runs.
   - sk_r8 (Gefen, in the lift's banter) is a callback to the bounced cheque of the story's orchid bridge: its old line
     told the same membership joke again.
   Fix round (g4 sky):
   - THE SKIP CONTRACT: open() returns false when it knows at once that the segment cannot run (HLA.build threw or
     returned nothing, or HFly would not open on a ready map; it has closed itself, black). When it only learns later
     (the build rejected, HFly would not open on the built map) it closes black and calls onDone({ skipped: true,
     reason: 'nomap' | 'nofly', seg }) exactly once. start() itself never throws to the caller.
   - While Heist is paused the film-skip keys (Enter / Space / E) are left to the pause menu.
   - Liftoff: the Cobra squads are armed and run out of the stair core's east roof door one by one (from / delay 2.2 s /
     stagger 0.45 s) to the deck east of the pad; in the 'lift' film they fire harmless bursts at NESHER. The film's
     second shot sits low on the deck's south-east corner, the Cobras running past the lens with NESHER beyond them.
   - Text canon: THE WASH is הוואדי, the ship שקנאי הזהב, Tooth שן (a name), NESHER masculine (he + en), downtown on the
     cards מרכז העיר, Gefen's debt to Sunny 18,000; the axis joke is not said right after the tower's boarding line, and
     the wash leg does not tell the one-tooth joke again (Dolev met Tooth at the yard).
   - The POD's frame and door leaf cast shadows; its glass, LED strips and cracks do not (they drew solid shadows and cost
     4 shadow calls in lift / escape).

   ======================================================================================= MEASURED (SwiftShader, stepped)
   Peak per frame over whole bot runs (draw calls / triangles / skinned rigs / particle quads / point lights); decals are
   HLAKit fx's ring, capped at 256 / 128 / 64 by construction.
     high he      takeoff 225 / 1.04M / 12 / 1875 / 4      airwar 356 / 1.09M / 18 / 1793 / 4   (budget 450 / 1.5M / 44 / 3000 / 4)
     phone med en takeoff 194 / 498k  /  7 / 1200 / 2      airwar 245 / 610k  / 17 / 1404 / 2   (budget 260 / 700k / 26 / 1500 / 2)
     low he       takeoff 126 / 313k  /  4 /  598 / 0      airwar 139 / 340k  /  5 /  599 / 0   (budget 160 / 350k / 16 /  600 / 0)
     high he      lift    259 / 585k  / 12 /  947 / 3      escape 348 / 1.13M / 19 / 1618 / 4
     phone med en lift    197 / 473k  / 10 /  719 / 2      escape 255 / 627k  / 17 / 1244 / 2
     low he       lift    126 / 290k  /  6 /  571 / 0      escape 152 / 346k  /  5 /  599 / 0
     (escape's worst frames: the towers corridor on med, the climb over the city after the Queen's escorts on low.)
   Re-measured by the QA pass (three chained bot runs on high, one on phone med en, one on low; escape again on high
   and airwar again on low after the fixes; peak per segment, worst of the runs):
     high he      takeoff 242 / 937k  /  8 / 1298 / 2      airwar 361 / 1.15M / 18 / 1683 / 4
                  lift    259 / 596k  /  6 / 1014 / 4      escape 352 / 1.17M / 19 / 1842 / 4
     phone med en takeoff 178 / 504k  /  8 / 1044 / 2      airwar 248 / 629k  / 17 / 1053 / 2
                  lift    194 / 454k  / 11 /  171 / 0      escape 245 / 629k  / 17 /  782 / 2
     low he       takeoff 121 / 287k  /  4 /  596 / 0      airwar 143 / 322k  /  6 /  598 / 0 (la.js low cull; 374k before)
                  lift    123 / 285k  /  6 /  589 / 0      escape 154 / 337k  /  5 /  598 / 0
   Re-measured after the g4 fix round (one chained bot run per tier, peak per segment, draw calls / triangles; the run
   includes the ride and the ground modules, whose peaks are the PEAKMAX where higher):
     high he      takeoff 239 / 965k      dogfight 256 / 1.06M     airwar 396 / 1.27M     lift 265 / 636k   escape 375 / 1.19M
     phone med en takeoff 181 / 559k      dogfight 194 / 548k      airwar 246 / 684k      lift 213 / 498k   escape 242 / 677k
     low he       takeoff 120 / 281k      dogfight 124 / 288k      airwar 145 / 340k      lift 142 / 282k   escape 159 / 336k
     (whole-mission PEAKMAX: high 396 / 1.30M, phone 246 / 684k, low 159 / 341k; the escape's towers corridor is still
     the worst frame on med and low.)
   Real-input runs of the QA pass (keyboard + mouse with pointer lock on high, touch on the 844x390 phone): takeoff on the
   phone 148 s, 0 retries; lift 88 s (high he) and 83 s (phone en), 0 retries; airwar's war + jobs 156 s, 0 retries,
   then the canyon's Gardener fight cost one retry; escape on high: canyon 112 s, towers 313 s (one crash to a Cobra
   escort, the retry resumed at the fight), wash 210 s, the Director driven off in 40 s, the deck set-down 32 s (high)
   and 29 s (phone).
   Real-speed length (the bot at game speed, no skips): takeoff 190 s (lift film 10 s, rings 16-88 s, pick-up 88-131 s,
   the Queen 131-176 s with the down film); airwar 276 s (war film 12 s, jobs 38-122 s, canyon 122-257 s, drop film
   257-266 s). The real-input runs flew the rings in 71-122 s and the pick-up in 39-45 s, near the bot's pace; a first
   play with the Queen, retries and the dialogue is likely 4-6 min for takeoff and 6-9 min for airwar.
   lift 95 s (roof film 0-12 s, strain 12-48 s, tear film 48-55 s, free 55-71 s, board film 71-79 s, done 95 s);
   escape 463 s (escape film 0-10 s, canyon 10-95 s, towers 95-236 s, wash 236-366 s, port 366-451 s: director film
   376-385 s, the Director to 400 s, dirOut film 400-407 s, the deck stage 407-451 s; deck film 451-460 s), 0 retries.
   In the gunner seat (the autopilot flying): lift 67 s, escape 430 s. A first play of escape with the POD, retries and
   the dialogue is likely 9-14 min; lift 2-4 min.
   g5 (takeoff; HFly's flight levels): the key tips follow the level's scheme and the input in use (TIPS_S: keyboard W / S,
   A / D, J / K, E; keyboard + mouse: LMB / J, RMB / K, a mouse drag to look; touch: the stick, FIRE, LAND; ace keeps the
   first tips, TIPS_A). A lesson tip (LESSON: climb, fly, turn, sink, guns, land, flare, seat, hover) stays until it is done
   and the last lesson of a checkpoint comes back after its second fail. A line key with an 'S' variant is used on the
   turn scheme (sk_g1S, sk_g3S, sk_g3aS, sk_g9S, sk_p2S, sk_p6S, sk_q6S: they name no device). The crash -> fail delay is
   HFly.lv.failT; a checkpoint reached by flying tops the hull up (HFly.topUp). Sub-checkpoints: the pick-up after both
   nests are down retries at the landing; the Queen retries at the phase she had reached (66 / 33 %). Fails per
   checkpoint: K.failN, the fail event's fails, HSky4.failsHere(); HSky4.skip() counts the checkpoint as flown and goes on
   (seg.skip may end the segment: takeoff's dogfight finishes with queenDown); result.skipped / fails / level.
   HSky4.tipTest(name) shows one tip (QA). The pick-up's marker sits on a nest that is still up.
   g5 stage 2 (airwar, lift, escape):
   - Sub-checkpoints (no more than ~2 min lost to a fail): airwar each job done and the nests down (jobsSaved), the canyon's
     hills and LZ approach (cyKeep); lift the clamps 25 / 62 / 86 % and the magnet truck down (winchKeep); escape each ring
     (legKeep), the Director's phases 2 / 3 (dirKeep, 66 / 33 % armour) and the deck (dirBeaten). Each emits
     { type: 'subCheckpoint', cp, at, keep } (keep = HSky4.keepState()); 'checkpoint' carries keep too. opts.keep (with
     opts.cp) resumes there on a continue: the story stores the last keep in its save (save.sky). HSky4.goto starts fresh.
   - fail(kind) hands the story onFail(kind, retry, info): info.cause (wall / rotor / ground / missile / air / shot / pod /
     garage / timeout, from the crash's why or the last damage), info.tip (sk_ft_<cause>, a T variant on touch: never a key
     name there), info.fails (at this checkpoint), info.offers: after 2 fails { id: 'gunner' } (Ido flies, every retry from
     here on: HSky4.gunner(true)), after 3 { id: 'skip' } (HSky4.skip()). Events: 'seatPick' { seat } (the story keeps it).
   - opts.intro: the first flight's intro card (after the checkpoint's first film; not for T.bot): the three controls of
     the input in use as pictures (stick / FIRE / LAND on touch; W A S D, J, E on keys; the mouse button on keys + mouse) and
     "I'll fly" / "Ido flies - I'm on the gun" (tap, click, or Tab / arrows + Enter). Event 'intro' { state, seat }.
   - Relaxed / normal: the garage holds out x2.5 / x1.5 and the convoy does not roll by itself (no timers on relaxed); the
     must-kill helicopters (Gardeners, the Queen's escorts, the Director's escort) and the Director's armour x0.55 / x0.8
     (airK); the garage's roof nests x0.78 / x0.9. The objective marker sits on the rolling convoy, the nearest Gardener in
     the canyon, the magnet truck and the Director. The magnet truck is prio (the door gun and the nose go for it first).
   - The deck and the escape's set-down: tip 'setdown' (E / LAND: HFly sets the POD down in the ring by itself).
*/
(function () {
  'use strict';
  const PI = Math.PI, TAU = PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), sat = v => clamp(v, 0, 1), lerp = (a, b, k) => a + (b - a) * k;
  const sstep = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const hyp = Math.hypot, wrap = a => { a = (a + PI) % TAU; if (a < 0) a += TAU; return a - PI; };
  const easeIO = k => k * k * (3 - 2 * k), easeO = k => 1 - (1 - k) * (1 - k) * (1 - k);
  const en = () => typeof LANG !== 'undefined' && LANG === 'en';
  const IDS = ['yoav', 'hadar', 'ido', 'nehorai', 'dolev', 'gefen'];
  const GROUND4 = ['yoav', 'gefen', 'nehorai', 'dolev'];
  const R = { radio: true };
  let GEN = 0, K = null, CACHE = null, CSS_ON = false;

  /* ======================================================================= test flags, mirrored into HFly / HLA / HLAKit */
  const T0 = { bot: false, fast: false, god: false };
  const T = {};
  for (const k of ['bot', 'fast', 'god']) Object.defineProperty(T, k, { enumerable: true, get: () => T0[k], set: v => { T0[k] = !!v; mirror(); } });
  function mirror() {
    for (const M of [window.HFly, window.HLA]) if (M && M.T) for (const k in T0) M.T[k] = T0[k];
    if (window.HLAKit && HLAKit.T) HLAKit.T.fast = T0.fast;
  }
  const fastK = () => (T0.fast ? 6 : 1);

  /* ======================================================================= strings */
  function tx(k, v) {
    const s = STR[k]; let r = s ? (en() ? s[1] : s[0]) : k;
    if (r.indexOf('|') >= 0) { const a = r.split('|'); r = a[(Math.random() * a.length) | 0]; }
    if (v) for (const n in v) r = r.split('{' + n + '}').join(v[n]);
    return r;
  }
  const touch = () => !!(typeof Input !== 'undefined' && Input.touchMode);   // Input is a top-level const (not on window)
  // a line key with an optional touch variant (key + 'T')
  // (g5) the flight level's scheme: 'turn' (relaxed / normal: the stick turns the nose, the height holds) or 'strafe' (ace: the
  // mouse points the nose); a line written for the turn scheme names no device (key + 'S'); the lesson tips name the exact keys
  const turnS = () => !(window.HFly && HFly.lv && HFly.lv.scheme === 'strafe');
  const mode = () => window.HFly && HFly.inMode ? HFly.inMode() : touch() ? 'touch' : 'keys';
  const txi = k => tx(turnS() && STR[k + 'S'] ? k + 'S' : touch() && STR[k + 'T'] ? k + 'T' : k);

  /* ======================================================================= the HFly / HLA / HLAKit / HAudio / HHud seams */
  const F = () => window.HFly;
  function sfx(n, o) { try { if (window.HAudio && HAudio.sfx) HAudio.sfx(n, o || {}); } catch (e) {} }
  function music(name, k) { try { if (window.HAudio && HAudio.music) { if (K && K.music !== name) { HAudio.music(name); K.music = name; } if (k !== undefined && HAudio.musicIntensity) HAudio.musicIntensity(k); } } catch (e) {} }
  // Heist, HHud and Input are top-level consts of their scripts (not window properties): reach them by name
  const HHUD = () => (typeof HHud !== 'undefined' ? HHud : null), HEIST = () => (typeof Heist !== 'undefined' ? Heist : null);
  function hud(fn) { try { const h = HHUD(); if (h && h.$ && h.ready !== false) fn(h); } catch (e) {} }
  function emitEv(ev) {
    ev.src = 'sky'; if (!K || !K.o.onEvent) return; try { K.o.onEvent(ev); } catch (e) { console.error('HSky4 onEvent', e); }
  }

  /* ======================================================================= the six: lent rigs (recorded, given back) or our own */
  function lend(rig) {
    const g = rig.group; K.lent.push({ rig, parent: g.parent || null, p: g.position.clone(), q: g.quaternion.clone(), s: g.scale.clone(), v: g.visible });
  }
  function giveBackAll(k) {
    for (const b of k.lent) {
      const g = b.rig.group; try { if (g.parent) g.parent.remove(g); if (b.parent) b.parent.add(g); g.position.copy(b.p); g.quaternion.copy(b.q); g.scale.copy(b.s); g.visible = b.v; } catch (e) { console.error('HSky4 give back', e); }
      try { b.rig.setPose('idle', 0, 1); } catch (e) {}
    }
    k.lent.length = 0;
    for (const id in k.own) { const g = k.own[id].group; if (g.parent) g.parent.remove(g); g.visible = true; }
  }
  function ownRig(H, id) {
    if (!CACHE || CACHE.r !== H.renderer) { freeCache(); CACHE = { r: H.renderer, rigs: {} }; }
    let rig = CACHE.rigs[id]; if (rig) return rig;
    try { if (id === 'gefen' && window.HHD && HHD.ready && HHD.person) rig = HHD.person('gefen', { outfit: 'combat' }); } catch (e) { rig = null; }
    if (!rig && window.HModels && HModels.person) { try { rig = HModels.person(id, { outfit: 'combat' }); } catch (e) { rig = null; } }
    if (!rig) { const T = H.T, g = new T.Group(); const m = new T.Mesh(new T.BoxGeometry(0.5, 1.8, 0.35), new T.MeshStandardMaterial({ color: 0x404850 })); m.position.y = 0.9; g.add(m); rig = { group: g, setPose() {}, dispose() { m.geometry.dispose(); m.material.dispose(); } }; }
    rig.group.userData.rlSkip = true; CACHE.rigs[id] = rig; return rig;
  }
  function freeCache() { if (!CACHE) return; for (const id in CACHE.rigs) { const r = CACHE.rigs[id]; try { if (r.group.parent) r.group.parent.remove(r.group); if (r.dispose) r.dispose(); } catch (e) {} } CACHE = null; }
  const rigOf = id => K.crew[id];
  function crewSet(list, gun) {
    // list: who is aboard; gun: 'hadar' | 'dolev' (the door gunner), the rest ride as passengers
    const fl = F(); if (!fl || !fl.active) return; K.seatBusy = true;
    const g = gun || K.gunId || 'hadar', pax = [];
    for (const id of ['gefen', 'dolev', 'yoav', 'nehorai', 'hadar']) if (id !== g && list.indexOf(id) >= 0) pax.push({ id, rig: rigOf(id) });
    fl.setCrew({ pilot: { id: 'ido', rig: rigOf('ido') }, gunner: list.indexOf(g) >= 0 ? { id: g, rig: rigOf(g), side: g === 'dolev' ? 'L' : 'R' } : null, pax });
    K.gunId = g; K.aboard = list.slice(); K.seatBusy = false;
  }
  // stand a rig in the world (not in NESHER): the overwatch pair, the dropped four
  function stand(id, x, y, z, h) { const r = rigOf(id), g = r.group; if (g.parent !== K.world.scene) { if (g.parent) g.parent.remove(g); K.world.scene.add(g); } g.position.set(x, y, z); g.rotation.set(0, h || 0, 0); g.scale.setScalar(1); g.visible = true; K.standing[id] = { x, y, z, h: h || 0, pose: 'idle' }; }

  /* ======================================================================= the little UI: letterbox, title card, key tip, skip, fail card */
  const CSS = `
  #sk-ui { position:absolute; inset:0; pointer-events:none; z-index:6; font-family:var(--body, Rubik, sans-serif); color:#fff; overflow:hidden; user-select:none; -webkit-user-select:none; }
  #sk-ui .sk-lb { position:absolute; left:0; right:0; height:0; background:#000; transition:height .55s ease; }
  #sk-ui .sk-lb.t { top:0; } #sk-ui .sk-lb.b { bottom:0; }
  #sk-ui.film .sk-lb { height:10.5%; }
  #sk-ui .sk-card { position:absolute; left:50%; top:22%; transform:translateX(-50%) scale(var(--u,1)); transform-origin:top center; text-align:center; opacity:0; transition:opacity .7s ease; white-space:nowrap; }
  #sk-ui .sk-card.on { opacity:1; }
  #sk-ui .sk-card b { display:block; font:400 66px/1 'Bebas Neue', Impact, sans-serif; letter-spacing:4px; color:#fff; text-shadow:0 3px 0 #000, 0 0 26px rgba(255,159,67,.55); }
  #sk-ui .sk-card i { display:block; font-style:normal; font-weight:600; font-size:17px; letter-spacing:2px; color:#ffd7a8; margin-top:8px; text-shadow:0 1px 3px #000, 0 0 8px #000; }
  #sk-ui .sk-card.fail b { color:#ff6a55; text-shadow:0 3px 0 #000, 0 0 26px rgba(255,60,40,.5); }
  #sk-ui .sk-tip { position:absolute; left:50%; top:128px; transform:translateX(-50%) scale(var(--u,1)); transform-origin:top center; display:flex; gap:14px; align-items:center; padding:7px 15px 7px 13px; border-radius:11px; background:rgba(8,10,12,.66); border:1px solid rgba(255,159,67,.5); box-shadow:0 4px 18px rgba(0,0,0,.45); font-size:16px; font-weight:600; opacity:0; transition:opacity .35s ease; white-space:nowrap; }
  #sk-ui .sk-tip.on { opacity:1; } body:has(#pause:not([hidden])) #sk-ui { visibility:hidden; }
  #sk-ui .sk-tip span { display:flex; gap:7px; align-items:center; }
  #sk-ui .sk-tip kbd { font:700 13px/1 ui-monospace, Menlo, Consolas, monospace; padding:5px 8px 4px; border-radius:6px; background:#ff9f43; color:#141414; box-shadow:0 2px 0 #9a5a1c; direction:ltr; }
  #stage.compact #sk-ui .sk-tip kbd { font-size:16px; }   /* the phone: the stage is scaled down, the control names stay 12 px or more */
  #stage.compact #sk-ui .sk-tip { max-width:450px; flex-wrap:wrap; justify-content:center; row-gap:5px; }   /* ... and a long tip wraps instead of reaching the weapon panel */
  #sk-ui .sk-tip u { text-decoration:none; height:6px; width:110px; border-radius:3px; background:rgba(255,255,255,.18); overflow:hidden; display:none; }
  #sk-ui .sk-tip u.on { display:block; } #sk-ui .sk-tip u i { display:block; height:100%; width:0; background:#ff9f43; }
  #stage.sk-filming #lk-ui .lk-sub, .sk-filming #lk-ui .lk-sub { bottom:calc(10.5% + 10px); }
  #sk-ui .sk-skip { position:absolute; right:3%; top:calc(10.5% + 10px); pointer-events:auto; touch-action:none; display:none; padding:8px 18px; border-radius:20px; border:1px solid rgba(255,255,255,.3); background:rgba(10,10,10,.6); color:#fff; font:700 15px/1 var(--body, Rubik, sans-serif); letter-spacing:1px; }
  #sk-ui.film .sk-skip.on { display:block; }
  #stage.compact #sk-ui .sk-skip { font-size:21px; padding:0 24px; min-width:calc(48px * var(--px)); line-height:calc(48px * var(--px) - 2px); top:auto; bottom:calc(10.5% + 10px); }   /* (g10) 48 screen px tall, in the bottom corner (the top corner is the pause button's in English) */
  #sk-ui.rtl .sk-tip, #sk-ui.rtl .sk-card { direction:rtl; }
  #sk-ui .sk-intro { position:absolute; left:50%; top:50%; transform:translate(-50%, -50%); width:min(560px, 90%); max-height:94%; overflow:auto; pointer-events:auto; padding:16px 22px 18px; border-radius:16px; background:linear-gradient(180deg, rgba(20,14,26,.9), rgba(10,8,14,.95)); border:1px solid rgba(255,159,67,.55); box-shadow:0 12px 48px rgba(0,0,0,.6); text-align:center; display:none; }
  #sk-ui .sk-intro.on { display:block; }
  #sk-ui .sk-intro b { display:block; font:400 34px/1.1 'Secular One', 'Bebas Neue', sans-serif; color:#ffc94a; margin:0 0 4px; }
  #sk-ui .sk-intro p { margin:0 0 10px; font:500 15px/1.4 var(--body, Rubik, sans-serif); opacity:.85; }
  #sk-ui .sk-intro .row { display:flex; align-items:center; gap:14px; margin:8px 0; text-align:start; }
  #sk-ui .sk-intro .pic { flex:0 0 112px; display:flex; gap:4px; justify-content:center; align-items:center; direction:ltr; }
  #sk-ui .sk-intro .row span { font:600 16px/1.35 var(--body, Rubik, sans-serif); }
  #sk-ui .sk-intro kbd { font:700 14px/1 ui-monospace, Menlo, Consolas, monospace; padding:6px 8px 5px; border-radius:6px; background:#ff9f43; color:#141414; box-shadow:0 2px 0 #9a5a1c; min-width:14px; }
  #sk-ui .sk-intro .stk { width:46px; height:46px; border-radius:50%; border:2px solid rgba(255,255,255,.55); background:rgba(255,255,255,.08); position:relative; }
  #sk-ui .sk-intro .stk::after { content:''; position:absolute; left:50%; top:50%; width:20px; height:20px; margin:-10px 0 0 -10px; border-radius:50%; background:#ffd23a; box-shadow:0 0 10px rgba(255,210,58,.6); }
  #sk-ui .sk-intro .tb { min-width:44px; height:44px; padding:0 6px; border-radius:22px; display:flex; align-items:center; justify-content:center; font:800 13px/1 var(--body, Rubik, sans-serif); border:2px solid rgba(255,255,255,.55); background:rgba(255,255,255,.1); }
  #sk-ui .sk-intro .tb.fire { background:#d8343a; border-color:#ff8a8a; }
  #sk-ui .sk-intro .ms { width:26px; height:38px; border-radius:13px; border:2px solid rgba(255,255,255,.7); position:relative; overflow:hidden; }
  #sk-ui .sk-intro .ms::before { content:''; position:absolute; left:0; top:0; width:50%; height:45%; background:#ff9f43; }
  #sk-ui .sk-intro .btns { display:flex; gap:10px; justify-content:center; flex-wrap:wrap; margin-top:12px; }
  #sk-ui .sk-intro button { pointer-events:auto; font:800 16px/1 var(--body, Rubik, sans-serif); color:#fff; border-radius:999px; border:1px solid rgba(255,255,255,.4); background:rgba(10,6,14,.6); padding:12px 20px; cursor:pointer; }
  #sk-ui .sk-intro button.y { background:#ffc94a; color:#1a1208; border-color:#ffc94a; }
  #sk-ui.rtl .sk-intro { direction:rtl; }
  #stage.compact #sk-ui .sk-intro { width:560px; max-height:none; overflow:visible; transform:translate(-50%, -56%) scale(var(--u,1)); }   /* the phone: the stage is scaled down, the card is scaled back up */
  /* the phone: the card owns the screen while it is up (the flight HUD under it is hidden; the subtitle line below stays clear of it),
     a wide, low card in the upper part, every text at least 16 px before the stage's scale (12 px or more on a 375 px tall screen),
     the two choices 60 px tall (46 px or more on screen) */
  #stage.sk-intro-on #fl-ui, #stage.sk-intro-on #hhud > :not(.hh-pause) { visibility:hidden; }
  #stage.compact #sk-ui .sk-intro { width:720px; top:2.5%; padding:12px 24px 14px; transform:translateX(-50%) scale(var(--u,1)); transform-origin:top center; }
  /* (g10) the pause button stays up beside the card (48 px on a phone): the card keeps 126 stage px clear at each side so the two never touch */
  #stage.compact #sk-ui .sk-intro { width:min(720px, calc(1028px / var(--u,1))); padding-left:12px; padding-right:12px; }
  #stage.compact #sk-ui .sk-intro b { font-size:30px; }
  #stage.compact #sk-ui .sk-intro p { font-size:16px; margin:0 0 6px; }
  #stage.compact #sk-ui .sk-intro .row { margin:5px 0; } #stage.compact #sk-ui .sk-intro .row span { font-size:17px; }
  #stage.compact #sk-ui .sk-intro .tb { font-size:16px; min-width:56px; height:48px; border-radius:24px; } #stage.compact #sk-ui .sk-intro kbd { font-size:16px; }
  #stage.compact #sk-ui .sk-intro .btns { margin-top:10px; gap:14px; } #stage.compact #sk-ui .sk-intro button { font-size:18px; min-height:60px; padding:0 28px; }
  `;
  const ui = {
    $: null,
    open(H) {
      if (this.$) this.close();
      if (!CSS_ON || !document.getElementById('sk-css')) { const st = document.createElement('style'); st.id = 'sk-css'; st.textContent = CSS; document.head.appendChild(st); CSS_ON = true; }
      const host = (H && H.stage) || document.getElementById('stage') || document.body, root = document.createElement('div'); root.id = 'sk-ui';
      root.innerHTML = '<div class="sk-lb t"></div><div class="sk-lb b"></div><div class="sk-card"><b></b><i></i></div><div class="sk-tip"></div><button class="sk-skip" tabindex="-1" type="button"></button><div class="sk-intro"></div>';
      host.appendChild(root); const q = s => root.querySelector(s);
      this.$ = { root, host, card: q('.sk-card'), cardB: q('.sk-card b'), cardI: q('.sk-card i'), tip: q('.sk-tip'), skip: q('.sk-skip'), intro: q('.sk-intro'), onSkip: null, cardT: 0, tipT: 0, tipK: '' };
      const $ = this.$; $.skip.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if ($.onSkip) $.onSkip(); });
      this.lang();
    },
    lang() { const $ = this.$; if (!$) return; $.root.classList.toggle('rtl', !en()); $.skip.textContent = tx('sk_skip'); },
    close() { if (!this.$) return; try { this.$.host.classList.remove('sk-filming', 'sk-intro-on'); this.$.root.remove(); } catch (e) {} this.$ = null; },
    film(on) { if (!this.$) return; this.$.root.classList.toggle('film', !!on); try { this.$.host.classList.toggle('sk-filming', !!on); } catch (e) {} },
    skip(on, fn) { const $ = this.$; if (!$) return; $.onSkip = on ? fn : null; $.skip.classList.toggle('on', !!on); },
    card(title, sub, cls, secs) { const $ = this.$; if (!$) return; if (!title) { $.card.classList.remove('on'); $.cardT = 0; return; } $.cardB.textContent = title; $.cardI.textContent = sub || ''; $.card.className = 'sk-card on ' + (cls || ''); $.cardT = secs === undefined ? 3.4 : secs; $.fitT = 0; },
    // tip: [[key, text], ...] | null; prog: 0..1 shows a bar
    tip(pairs, secs, prog) {
      const $ = this.$; if (!$) return; if (!pairs) { $.tip.classList.remove('on'); $.tipT = 0; $.tipK = ''; return; }
      const key = JSON.stringify(pairs) + (prog === undefined ? '' : 'p'); if (key !== $.tipK) { $.tipK = key; $.tip.innerHTML = ''; for (const p of pairs) { const s = document.createElement('span'); if (p[0]) { const k = document.createElement('kbd'); k.textContent = p[0]; s.appendChild(k); } const t = document.createElement('em'); t.style.fontStyle = 'normal'; t.textContent = p[1]; s.appendChild(t); $.tip.appendChild(s); }
        const u = document.createElement('u'); u.innerHTML = '<i></i>'; $.tip.appendChild(u); $.bar = u; }
      if ($.bar) { $.bar.classList.toggle('on', prog !== undefined); if (prog !== undefined) $.bar.firstChild.style.width = Math.round(sat(prog) * 100) + '%'; }
      $.tip.classList.add('on'); $.tipT = secs === undefined ? 1e9 : secs; $.fitT = 0;
    },
    // (g5) the first flight's intro card: the three controls of the input in use (pictures), then "I fly" / "Ido flies, I'm on the gun"
    intro(on, rows, pick) {
      const $ = this.$; if (!$) return; const el = $.intro; try { $.host.classList.toggle('sk-intro-on', !!on); } catch (e) {} if (!on) { el.classList.remove('on'); el.innerHTML = ''; return; }
      const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
      el.innerHTML = '<b>' + esc(tx('sk_i_title')) + '</b><p>' + esc(tx('sk_i_sub')) + '</p>' + rows.map(r => '<div class="row"><div class="pic">' + r[0] + '</div><span>' + esc(r[1]) + '</span></div>').join('')
        + '<div class="btns"><button type="button" class="y" data-a="pilot">' + esc(tx('sk_i_me')) + '</button><button type="button" data-a="gunner">' + esc(tx('sk_off_gunner')) + '</button></div>';
      for (const b of el.querySelectorAll('button')) b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); pick(b.dataset.a); });
      el.classList.add('on'); try { if (document.pointerLockElement) document.exitPointerLock(); el.querySelector('button').focus({ preventScroll: true }); } catch (e) {}
    },
    tick(dt) { const $ = this.$; if (!$) return; if ($.cardT > 0) { $.cardT -= dt; if ($.cardT <= 0) $.card.classList.remove('on'); } if ($.tipT > 0 && $.tipT < 1e8) { $.tipT -= dt; if ($.tipT <= 0) $.tip.classList.remove('on'); }
      $.fitT = ($.fitT || 0) - dt; if ($.fitT <= 0) { $.fitT = 0.25; const tipOn = $.tipT > 0 && $.tip.classList.contains('on'); if (tipOn) this.fit($.tip, false); if ($.cardT > 0) this.fit($.card, tipOn); } },
    // the key tip / the title card sit centred; on a narrow stage (the phone) the objective panel reaches under them, and the
    // card can land on the tip: each drops below what it would cover
    fit(el, underTip) {
      const $ = this.$; el.style.top = ''; if (el.style.left) { el.style.left = ''; el.style.maxWidth = ''; } const R = x => x.getBoundingClientRect(), boxes = [];
      const hh = document.getElementById('hhud'), o = hh && hh.querySelector('.hh-obj');
      try { if (o && !o.hidden && +getComputedStyle(hh).opacity >= 0.2) boxes.push(R(o)); } catch (e) {}
      if (underTip) boxes.push(R($.tip)); if (!boxes.length) return;
      let a = R(el); if (!a.width) return; const hr = R($.host), top0 = hr.top, k = hr.height / ($.host.offsetHeight || hr.height) || 1;   // the stage may be CSS-scaled
      // (g10) phones in flight: the tip first tries the gap beside the objective (narrower, between it and the map / pause column),
      // so it stays near the top and the helicopter keeps the middle of the screen; only when it does not fit there does it go under
      if (el === $.tip && o && $.host.classList.contains('compact') && $.host.classList.contains('fl-touch')) { const ob = R(o);
        if (ob.width && a.left < ob.right && a.right > ob.left && a.top < ob.bottom && a.bottom > ob.top) {
          const right = ob.left + ob.width / 2 > hr.left + hr.width / 2, sc = a.width / (el.offsetWidth || a.width); let lo = right ? hr.left + 245 * k : ob.right + 12 * k, hi = right ? ob.left - 12 * k : hr.right - 245 * k;
          // the weapon panel under the map is wider than the map column: when it reaches the tip's rows, the gap starts past it
          const wpE = document.querySelector('#fl-ui .fl-wp'), W = wpE && wpE.offsetParent ? R(wpE) : null, wpIn = W && W.width && W.top < hr.top + 330 * k;
          if (wpIn) { if (W.left + W.width / 2 < hr.left + hr.width / 2) lo = Math.max(lo, W.right + 12 * k); else hi = Math.min(hi, W.left - 12 * k); }
          if (hi - lo > 160 * k) { el.style.maxWidth = Math.floor((hi - lo) / sc) + 'px'; el.style.left = Math.round(((lo + hi) / 2 - hr.left) / k) + 'px'; a = R(el);
            if (a.left < lo - 2 || a.right > hi + 2 || a.bottom > hr.top + 330 * k || (wpIn && a.left < W.right + 4 * k && a.right > W.left - 4 * k && a.top < W.bottom && a.bottom > W.top - 4 * k)) { el.style.maxWidth = ''; el.style.left = ''; a = R(el); } } } }
      for (let pass = 0; pass < 3; pass++) { let moved = false;
        for (const b of boxes) if (b.width && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top) { el.style.top = Math.round((b.bottom - top0 + 6) / k) + 'px'; a = R(el); moved = true; }
        if (!moved) break; }
    },
  };
  // the key tips: desktop keys or the touch buttons' own labels
  // (g5) the turn scheme's tips name the device in use: keyboard (W / A / D, J / K, E), keyboard + mouse (the buttons or the
  // same keys; a mouse drag is only a look), touch (the stick and the buttons' own labels). The ace scheme keeps the first tips.
  const relaxed = () => !!(window.HFly && HFly.level === 'relaxed');
  const TIPS_S = {
    climb: () => touch() ? [['▲', tx('sk_t_hold')], ['', tx('sk_t_climb')]] : [['SPACE', tx('sk_t_hold')], ['', tx('sk_t_climb')]],
    fly: () => mode() === 'touch' ? [[tx('sk_k_stickUD'), tx('sk_t_speed')], [tx('sk_k_stickLR'), tx('sk_t_turn')]] : [['W / S', tx('sk_t_speed')], ['A / D', tx('sk_t_turn')]],
    sink: () => mode() === 'touch' ? [['', tx('sk_t_altAuto')], ['▲ ▼', tx('sk_t_climb') + ' / ' + tx('sk_t_sink')]] : [['', tx('sk_t_altAuto')], ['SPACE / SHIFT', tx('sk_t_climb') + ' / ' + tx('sk_t_sink')]],
    turn: () => mode() === 'touch' ? [[tx('sk_k_stickLR'), tx('sk_t_turn')], [tx('sk_k_drag'), tx('sk_t_look')]] : mode() === 'mouse' ? [['A / D', tx('sk_t_turn')], [tx('sk_k_mdrag'), tx('sk_t_look')]] : [['A / D', tx('sk_t_turn')]],
    guns: () => mode() === 'touch' ? [[tx('sk_k_stickLR'), tx('sk_t_aimNose')], [tx('sk_k_fire'), relaxed() || (window.HFly && HFly.lv && HFly.lv.autoFire !== 'none') ? tx('sk_t_autoFire') : tx('sk_t_guns')]]
      : mode() === 'mouse' ? [['A / D', tx('sk_t_aimNose')], [tx('sk_k_lmb') + ' / J', tx('sk_t_guns')], [tx('sk_k_rmb') + ' / K', tx('sk_t_rkts')]] : [['A / D', tx('sk_t_aimNose')], ['J', tx('sk_t_guns')], ['K', tx('sk_t_rkts')]],
    land: () => touch() ? [[tx('sk_k_land'), tx('sk_t_autoPad')]] : [['E', tx('sk_t_autoPad')]],
    setdown: () => touch() ? [[tx('sk_k_land'), tx('sk_t_autoPod')]] : [['E', tx('sk_t_autoPod')]],
    flare: () => (touch() ? [[tx('sk_k_flare'), tx('sk_t_flare')]] : [['F', tx('sk_t_flare')]]).concat(window.HFly && HFly.lv && HFly.lv.autoFlare ? [['', tx('sk_t_flareAuto')]] : []),
    seat: () => touch() ? [[tx('sk_k_seat'), tx('sk_t_seat')]] : [['C', tx('sk_t_seat')]],
    hover: () => touch() ? [[tx('sk_k_stickUD'), tx('sk_t_brake')], ['', tx('sk_t_stop')]] : [['S', tx('sk_t_brake')], ['', tx('sk_t_stop')]],
    cam: () => touch() ? [[tx('sk_k_cam'), tx('sk_t_cam')]] : [['V', tx('sk_t_cam')]],
  };
  const TIPS_A = {
    climb: () => touch() ? [['▲', tx('sk_t_hold')], ['', tx('sk_t_climb')]] : [['SPACE', tx('sk_t_hold')], ['', tx('sk_t_climb')]],
    fly: () => touch() ? [[tx('sk_k_stick'), tx('sk_t_fly')], [tx('sk_k_drag'), tx('sk_t_look')]] : [['W', tx('sk_t_fwd')], [tx('sk_k_mouse'), tx('sk_t_nose')]],
    sink: () => touch() ? [['▼', tx('sk_t_sink')], ['▲', tx('sk_t_climb')]] : [['SHIFT', tx('sk_t_sink')], ['SPACE', tx('sk_t_climb')]],
    turn: () => touch() ? [[tx('sk_k_drag'), tx('sk_t_turn')]] : [[tx('sk_k_mouse'), tx('sk_t_turn')], ['A / D', tx('sk_t_slide')]],
    guns: () => touch() ? [[tx('sk_k_fire'), tx('sk_t_guns')], [tx('sk_k_rkt'), tx('sk_t_rkts')]] : [['LMB', tx('sk_t_guns')], ['RMB', tx('sk_t_rkts')]],
    land: () => touch() ? [[tx('sk_k_land'), tx('sk_t_auto')], ['▼', tx('sk_t_gentle')]] : [['E', tx('sk_t_auto')], ['SHIFT', tx('sk_t_gentle')]],
    setdown: () => touch() ? [['▼', tx('sk_t_sink')], ['', tx('sk_t_deckRing')]] : [['SHIFT', tx('sk_t_sink')], ['', tx('sk_t_deckRing')]],
    flare: () => touch() ? [[tx('sk_k_flare'), tx('sk_t_flare')]] : [['F', tx('sk_t_flare')]],
    seat: () => touch() ? [[tx('sk_k_seat'), tx('sk_t_seat')]] : [['C', tx('sk_t_seat')]],
    hover: () => touch() ? [['▼', tx('sk_t_low')], ['', tx('sk_t_hoverRing')]] : [['SHIFT', tx('sk_t_low')], ['', tx('sk_t_hoverRing')]],
    cam: () => touch() ? [[tx('sk_k_cam'), tx('sk_t_cam')]] : [['V', tx('sk_t_cam')]],
  };
  const TIPS = {}; for (const n in TIPS_A) TIPS[n] = () => (turnS() ? TIPS_S : TIPS_A)[n]();
  // (g5) a lesson stays on screen until it is done (secs only caps a tip that has no check), and the last lesson of a checkpoint
  // comes back after the second fail there
  const LESSON = {
    climb: L => L.s.agl > 8, fly: L => L.s.spd > 12 && L.dist > 40, turn: L => L.turn > 1.1, sink: L => (K.flags.gates || 0) > L.g0,
    guns: L => killsN() > L.k0, land: L => L.s.landed && L.t > 1, setdown: () => !!K.flags.delivered, flare: L => flaresN() > L.f0 || L.t > 25, seat: () => !!K.flags.seatUsed, hover: L => L.hov !== hovN(),
  };
  const killsN = () => { let n = 0; for (const k in K.kills) n += K.kills[k] || 0; return n; };
  const flaresN = () => { try { const st = F().stats(); return (st && (st.flares || 0) + (st.autoFlares || 0)) || 0; } catch (e) { return 0; } };
  const hovN = () => Object.keys(K.flags).filter(k => k.indexOf('hover_') === 0 || k.indexOf('pad_') === 0).length;
  function lessonTick(dt) {
    const L = K.les; if (!L) return; const s = F().state(); if (!s) return; s.spd = hyp(s.vx, s.vz); L.s = s; L.t += dt;
    if (L.p) { L.dist += hyp(s.x - L.p.x, s.z - L.p.z); L.turn += Math.abs(wrapA(s.h - L.p.h)); } L.p = { x: s.x, z: s.z, h: s.h };
    if (!L.done && LESSON[L.name] && (LESSON[L.name](L) || (L.name === 'seat' && L.t > 25) || (K.seg !== 'takeoff' && L.t > 90))) {   // outside the takeoff (stage 2's segments) a lesson gives up after 90 s
      L.done = true; L.doneT = 0; emitEv({ type: 'lesson', name: L.name, state: 'done' }); }
    if (L.done) { L.doneT += dt; if (L.doneT > 1.2) { const q = K.lesQ || []; K.lesQ = null; if (K.tipName === L.name) tip(null); K.les = null;
      // lessons cut short by this one come back, newest first, with their own counters (one already done meanwhile is skipped)
      if (K.tipName === null && !K.film && !K.failed) { let nx; while ((nx = q.pop())) { nx.s = nx.s || s; if (LESSON[nx.name](nx)) continue; tip(nx.name); nx.t = 0; nx.p = null; K.les = nx; K.lesQ = q.length ? q : null; break; } } } }
  }
  const wrapA = a => { a = (a + PI) % (2 * PI); if (a < 0) a += 2 * PI; return a - PI; };
  function tip(name, secs, prog) { if (!K) return;
    if (name && prog === undefined && LESSON[name] && turnS()) { secs = 1e9; if (K.les && !K.les.done && K.les.name !== name && K.tipName === K.les.name) { const cur = K.les; (K.lesQ = (K.lesQ || []).filter(o => o.name !== cur.name && o.name !== name)).push(cur); }   // (g6) an unfinished lesson that a newer one replaces waits for it
      if (!K.les || K.les.name !== name) K.les = { name, t: 0, dist: 0, turn: 0, g0: K.flags.gates || 0, k0: killsN(), f0: flaresN(), hov: hovN(), p: null, s: null, done: false }; (K.lesCp = K.lesCp || {})[K.seg + '/' + K.cp] = name; }
    if (!name) { K.les = null; K.lesQ = null; }
    K.tipName = prog === undefined ? name : null; K.tipTouch = touch(); K.tipMode = mode(); ui.tip(name ? TIPS[name]() : null, secs, prog); }

  /* ======================================================================= lines: a paced queue (one line at a time, HLAKit.say's own queue stays short) */
  function sayNow(who, key, o) {
    const text = typeof key === 'function' ? key() : txi(key); if (!text) return 0;
    let d = 0; try { d = F().say(who, text, Object.assign({}, o || {})) || 0; } catch (e) { d = 0; }
    return d || (1.6 + text.length * 0.055) / fastK();
  }
  function talk(lines, o) { if (!K) return; if (o && o.clear) talkClear(); for (const l of lines) K.talk.push(l); }
  function talkClear() { if (!K) return; K.talk.length = 0; K.talkT = 0; try { if (window.HLAKit && HLAKit.sayClear) HLAKit.sayClear(); } catch (e) {} }
  const talking = () => K && (K.talk.length > 0 || K.talkT > 0);
  function talkTick(dt) {
    if (K.talkT > 0) K.talkT -= dt;
    if (K.talkT <= 0 && K.talk.length) { const l = K.talk.shift(); if (typeof l === 'function') { l(); K.talkT = 0; return; } if (l[0] === 'wait') { K.talkT = l[1] / fastK(); return; } K.talkT = sayNow(l[0], l[1], l[2]) + 0.3 / fastK(); K.lastLineT = K.time; }
  }

  /* ======================================================================= the script: one generator per checkpoint, stepped once a frame */
  function* wait(s) { let t = 0; while (t < s) { t += K.dt * fastK(); yield; } }
  function* until(fn) { while (!fn()) yield; }
  function* quiet(max) { let t = 0; while (talking() && t < (max || 30)) { t += K.dt * fastK(); yield; } }
  function coTick() { const co = K.co; if (!co) return; let r; try { r = co.next(); } catch (e) { console.error('HSky4 script', e); r = { done: true }; } if (r.done && K && K.co === co) K.co = null; }

  /* ======================================================================= films */
  function seenHas(name) { const s = K.o.seen; if (!s) return false; if (s === true) return true;   // the story passes a boolean (this checkpoint seen before)
    if (Array.isArray(s)) return s.indexOf(name) >= 0; if (s instanceof Set) return s.has(name); return !!s[name]; }
  // opt (join): { hold: s } keeps the last frame on while the film's lines are still being said (up to s more seconds);
  // { last: true } leaves the film camera on at the end (no flash of the HUD back before finish()'s fade: the segment's last film)
  function* film(name, dur, fn, lines, opt) {
    if ((seenHas(name) || K.films.indexOf(name) >= 0) && !K.forceFilm) return false;   // once per open: a retry does not play it again
    const fl = F(); K.film = { name, t: 0, dur, skip: false }; K.films.push(name); emitEv({ type: 'film', name, state: 'start' });
    fl.freeze(true); fl.hud(false); ui.film(true); tip(null); ui.skip(true, () => { if (K && K.film) K.film.skip = true; });
    K.filmCam = (dt, cam) => { if (!K || !K.film) return; try { fn(sat(K.film.t / K.film.dur), cam, K.film.t); } catch (e) { console.error('HSky4 film', name, e); } }; fl.cam(K.filmCam);
    if (lines) talk(lines);
    const hold = (opt && opt.hold) || 0;
    while (K.film && !K.film.skip && (K.film.t < dur || (talking() && K.film.t < dur + hold))) { K.film.t += K.dt * fastK(); yield; }
    const skipped = !!(K.film && K.film.skip); if (skipped) talkClear();
    if (opt && opt.last && K.film) { ui.skip(false); emitEv({ type: 'film', name, state: 'end', skipped }); return true; }
    endFilm(); emitEv({ type: 'film', name, state: 'end', skipped }); return true;
  }
  // (g5) the intro card (opts.intro, once: the story stores it): after the first film of the first flight, NESHER held still
  const KC = k => '<kbd>' + k + '</kbd>', TB = (k, cls) => '<i class="tb' + (cls ? ' ' + cls : '') + '">' + tx(k) + '</i>';
  function introRows() {
    const m = mode(), tch = m === 'touch', ace = !turnS();
    if (tch) return [['<i class="stk"></i>', tx(ace ? 'sk_i_flyA' : 'sk_i_fly')], [TB('sk_k_fire', 'fire'), tx('sk_i_fire')], [TB('sk_k_land'), tx('sk_i_land')]];
    const mouse = m === 'mouse' || ace;
    return [[KC('W') + KC('A') + KC('S') + KC('D') + (ace ? '<i class="ms"></i>' : ''), tx(ace ? 'sk_i_flyA' : 'sk_i_fly')], [(mouse ? '<i class="ms"></i>' : '') + KC('J'), tx('sk_i_fire')], [KC('E'), tx('sk_i_land')]];
  }
  function introTick() {
    if (!K.intro) { K.intro = { mode: mode() }; K.introWait = false; const fl = F(); try { fl.freeze(true); } catch (e) {} tip(null); ui.intro(true, introRows(), introPick); emitEv({ type: 'intro', state: 'open' }); return; }
    if (K.intro.mode !== mode()) { K.intro.mode = mode(); ui.intro(true, introRows(), introPick); }   // keys <-> mouse <-> touch pictures
  }
  function introPick(a) {
    if (!K || !K.intro) return; K.intro = null; K.introDone = true; ui.intro(false); const fl = F(); try { fl.freeze(false); } catch (e) {}
    emitEv({ type: 'intro', state: 'done', seat: a === 'gunner' ? 'gunner' : 'pilot' }); if (a === 'gunner') SK.gunner(true);
  }
  function endFilm() { if (!K || !K.film) return; K.film = null; K.filmCam = null; const fl = F(); if (fl && fl.active) { fl.cam(null); fl.freeze(false); fl.hud(true); } ui.film(false); ui.skip(false); }
  function keyCap(e) {
    if (K && K.intro && !e.repeat && !(K.H && K.H.paused)) { const c = e.code, el = ui.$ && ui.$.intro, bs = el ? [...el.querySelectorAll('button')] : [], f = bs.indexOf(document.activeElement);
      if (c === 'Enter' || c === 'Space' || c === 'NumpadEnter') { e.preventDefault(); e.stopImmediatePropagation(); introPick(f >= 0 ? bs[f].dataset.a : 'pilot'); return; }
      if ((c === 'Tab' || c.indexOf('Arrow') === 0) && bs.length) { e.preventDefault(); e.stopImmediatePropagation(); try { bs[(Math.max(0, f) + 1) % bs.length].focus(); } catch (er) {} return; } }   // a keyboard alone picks either button
    if (!K || !K.film || e.repeat || (K.H && K.H.paused)) return; const c = e.code;   // paused: the pause menu's buttons own Enter / Space
    if (c === 'Enter' || c === 'Space' || c === 'KeyE' || c === 'NumpadEnter') { e.preventDefault(); e.stopImmediatePropagation(); K.film.skip = true; }
  }
  // camera helpers: a shot between two keys { p, l, f }
  function camSet(cam, p, l, f) { cam.position.set(p[0], p[1], p[2]); cam.up.set(0, 1, 0); cam.lookAt(l[0], l[1], l[2]); if (f) cam.fov = f; }
  function camLerp(cam, k, A, B) { const e = easeIO(sat(k)); const p = [0, 1, 2].map(i => lerp(A.p[i], B.p[i], e)), l = [0, 1, 2].map(i => lerp(A.l[i], B.l[i], e)); camSet(cam, p, l, lerp(A.f || 50, B.f || 50, e)); }
  const heliP = () => { const s = F().state(); return s ? [s.x, s.y, s.z, s.h] : [0, 0, 0, 0]; };

  /* ======================================================================= map helpers */
  const _sol = [];
  function topAt(x, z) { const W = K.world; let y = W.ground(x, z); const n = W.solids(x, z, 0.5, _sol); for (let i = 0; i < n; i++) { const c = _sol[i]; if (x >= c.minX && x <= c.maxX && z >= c.minZ && z <= c.maxZ && c.y1 > y) y = c.y1; } return y; }
  // a flat roof near (x, z) with its top between y0 and y1, at least `far` from the points in avoid
  function roofNear(x, z, rad, y0, y1, avoid, far) {
    const W = K.world, list = []; const n = W.solids(x, z, rad, list); let best = null, bs = -1e9;
    for (let i = 0; i < n; i++) { const c = list[i]; if (c.flat === false || c.kind === 'crane') continue; if (c.y1 < y0 || c.y1 > y1) continue; const w = c.maxX - c.minX, d = c.maxZ - c.minZ; if (w < 10 || d < 10) continue;
      const cx = (c.minX + c.maxX) / 2, cz = (c.minZ + c.maxZ) / 2; if (topAt(cx, cz) > c.y1 + 0.5) continue;
      if (avoid && avoid.some(a => hyp(a[0] - cx, a[2] - cz) < (far || 60))) continue;
      const s = -hyp(cx - x, cz - z) + Math.min(w, d) * 0.4; if (s > bs) { bs = s; best = [cx, c.y1, cz]; } }
    return best;
  }
  function roadNear(x, z) { const rd = K.world.roads; if (!rd || !rd.nearest) return [x, z]; try { const r = rd.nearest(x, z, true); const nd = typeof r === 'number' ? rd.nodes[r] : r; if (nd && nd.x !== undefined) return [nd.x, nd.z]; } catch (e) {} return [x, z]; }
  function washPoint(x, z) { // the nearest point of THE WASH's centre line
    const L = window.HLA.LM.wash; let best = null, bd = 1e9;
    for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i]; for (let k = 0; k <= 20; k++) { const px = lerp(a[0], b[0], k / 20), pz = lerp(a[1], b[1], k / 20), d = hyp(px - x, pz - z); if (d < bd) { bd = d; best = [px, pz]; } } }
    return { x: best[0], z: best[1], d: bd };
  }

  /* ======================================================================= open / close */
  const SEGS = {};
  const SK = { active: false, seg: null, phase: 'off' };
  Object.defineProperty(SK, 'T', { enumerable: true, get: () => T, set: v => { Object.assign(T, v || {}); } });

  SK.open = function (H, o) {
    H = H || HEIST(); o = o || {};
    if (!window.HFly || !window.HLA || !H || !H.renderer) return false;
    if (K) SK.close();
    const seg = SEGS[o.seg] ? o.seg : 'takeoff', q = ['high', 'med', 'low'].indexOf(o.quality) >= 0 ? o.quality : (['high', 'med', 'low'].indexOf(H.q) >= 0 ? H.q : 'high');
    mirror();
    K = { H, o, seg, q, gen: ++GEN, time: 0, dt: 0, retries: 0, cp: null, cpI: 0, co: null, flags: {}, kills: { air: 0, jackal: 0, cobra: 0, gardener: 0 }, kills0: null,
      films: [], lent: [], own: {}, crew: {}, aboard: [], standing: {}, gunId: 'hadar', talk: [], talkT: 0, lastLineT: 0, film: null, failed: null, pendingFail: null, crashT: 0, autoRetry: 0, failN: {}, skipped: [], les: null, lesCp: {},
      finishing: null, prevInt: H.interior || null, prevState: H.state, world: null, flyOpen: false, started: false, stubN: 0, music: null, diff0: null, skirm: [], props: [], ents: {}, tipName: null,
      jobs: null, jobsSaved: null, jobOrder: [], dropped: [], queenDown: false, listeners: [],
      closers: [], disp: [], pod: null, gh: null, deck: null, riders: null, dd: null, dir: null, lift: null, hv: null, podAt: null, dirBeaten: false, relT: null };
    for (const id of IDS) { const rig = o.crew && o.crew[id]; if (rig && rig.group) { lend(rig); K.crew[id] = rig; } else { K.crew[id] = ownRig(H, id); K.own[id] = K.crew[id]; } }
    const T3 = H.T; K.holdScene = new T3.Scene(); K.holdScene.background = new T3.Color(0x000000);
    K.hold = { scene: K.holdScene, update: holdTick, camera: () => {}, touchButtons: () => NOBTN, pointerLock: false, noSticks: () => true, exposure: 1, grade: 0 };
    H.interior = K.hold; H.state = 'interior';
    ui.open(H); window.addEventListener('keydown', keyCap, true);
    SK.active = true; SK.seg = seg; SK.phase = 'loading';
    if (SEGS[seg].stub) { SK.phase = 'stub'; return true; }
    const gen = K.gen, preset = SEGS[seg].preset;
    let p = null, threw = false; try { p = window.HLA.build(H, { preset, q }); } catch (e) { threw = true; console.error('HSky4 HLA.build', e); }
    const ready = () => window.HLA.phase === 'ready' && window.HLA.world && (!window.HLA._R || !window.HLA._R.renderer || window.HLA._R.renderer === H.renderer);
    // THE SKIP CONTRACT: what cannot run says so. Known now (the build threw, HFly would not open on a ready map) -> close, false;
    // known later (the build rejected, the map never came, HFly would not open) -> close({ black }) and onDone({ skipped, reason }) once
    if (ready()) { if (!start(window.HLA.world)) { SK.close({ black: true }); return false; } }
    else if (threw || !p) { SK.close({ black: true }); return false; }
    else Promise.resolve(p).then(w => { if (K && K.gen === gen && !K.started && !start(w || window.HLA.world)) skipSeg(gen, 'nofly'); },
      e => { console.error('HSky4 HLA build', e); skipSeg(gen, 'nomap'); });
    return true;
  };
  // the segment cannot run (the map failed to build, HFly would not open): close cleanly, then onDone({ skipped: true, reason }) exactly once
  function skipSeg(gen, reason) {
    if (!K || K.gen !== gen || K.skipped) return; K.skipped = true; const o = K.o, seg = K.seg;
    console.warn('HSky4: ' + seg + ' cannot run (' + reason + '): skipped');
    try { SK.close({ black: true }); } catch (e) { console.error('HSky4 close', e); }
    if (o.onDone) { try { o.onDone({ skipped: true, reason, seg }); } catch (e) { console.error('HSky4 onDone', e); } }
  }
  const NOBTN = [];

  // -> true when the segment runs (false: no map, HFly would not open, or the first checkpoint threw; the caller skips)
  function start(world) {
    if (!K || K.started || !world) return false;
    try { return start_(world); } catch (e) { console.error('HSky4 start', e); return false; }
  }
  function start_(world) {
    K.started = true; K.world = world; const H = K.H, seg = SEGS[K.seg], fl = F();
    try { window.HLA.setTime(seg.preset, 0); } catch (e) {} try { window.HLA.setQuality(K.q); } catch (e) {}
    K.diff0 = Object.assign({}, fl.diff); K.assist0 = fl.assist;
    const cp = seg.cps.indexOf(K.o.cp) >= 0 ? K.o.cp : seg.cps[0], at = seg.at[cp];
    const ok = fl.open(H, { world, at: { x: at.x, y: at.y, z: at.z, h: at.h }, grounded: !!at.grounded, crew: {}, onEvent: onFly, update: flyTick, quality: K.q, engine: 'on', autoReset: false, phase: K.seg, radarR: 900, help: false });   // the lessons' own key tips teach; HFly's full key strip would sit over the objective panel
    if (!ok) { console.error('HSky4: HFly.open failed'); return false; }
    K.flyOpen = true; mirror();
    if (K.o.keep && K.o.keep.seg === K.seg && K.o.keep.cp === cp) { keepApply(K.o.keep); K.resumed = true; }   // (g5) a continue: the checkpoint's inner progress
    try { const r = fl.debug() && fl.debug().rig; if (r && r.setTag) r.setTag(true); } catch (e) {}  // Dolev's "king of the couch" on the tail boom
    goCp(cp, K.resumed ? 'retry' : 'start');
    return true;
  }

  SK.close = function (co) {
    if (!K) return; const k = K, H = k.H; K = null; SK.active = false; SK.seg = null; SK.phase = 'off';
    try { window.removeEventListener('keydown', keyCap, true); } catch (e) {}
    try { for (const s of k.skirm) s.stop(); } catch (e) {} k.skirm.length = 0;
    try { if (k.qd && k.qd.rig) { const g = k.qd.rig.group; if (g.parent) g.parent.remove(g); k.qd.rig.dispose && k.qd.rig.dispose(); } } catch (e) {}
    try { if (k.dd && k.dd.rig) { const g = k.dd.rig.group; if (g.parent) g.parent.remove(g); k.dd.rig.dispose && k.dd.rig.dispose(); } } catch (e) {} k.dd = null;
    for (const p of k.props) { try { if (p.parent) p.parent.remove(p); } catch (e) {} } k.props.length = 0;
    for (const f of k.closers) { try { f(); } catch (e) {} } k.closers.length = 0;   // the map's POD shown again (lift / escape)
    const fl = F(); try { if (fl && fl.active && k.flyOpen) { fl.close(); } } catch (e) { console.error('HSky4 HFly.close', e); }
    try { if (fl && k.diff0) { Object.assign(fl.diff, k.diff0); fl.assist = k.assist0; } } catch (e) {}
    giveBackAll(k); lodFree(k);
    for (const d of k.disp) { try { d.dispose(); } catch (e) {} } k.disp.length = 0;
    try { if (H.interior === k.hold) { H.interior = k.prevInt; H.state = k.prevInt ? 'interior' : (k.prevState === 'interior' ? 'play' : k.prevState || 'play'); } } catch (e) {}
    ui.close(); try { if (window.HLAKit && HLAKit.sayClear) HLAKit.sayClear(); } catch (e) {}
    hud(h => { h.setObjective('', []); h.help(''); h.prompt(); if (!co || !co.black) h.fade(0, 0.4); });
  };
  SK.stop = function () { try { SK.close(); } catch (e) { console.error('HSky4.stop', e); } freeCache(); };
  SK.setQuality = function (q) { if (['high', 'med', 'low'].indexOf(q) < 0) return false; if (K) K.q = q; try { if (F() && F().active) F().setQuality(q); } catch (e) {} try { if (window.HLA && window.HLA.phase === 'ready') window.HLA.setQuality(q); } catch (e) {} return true; };

  // the holding interior: black while the map builds; the stubs finish here
  function holdTick(dt) {
    if (!K) return; K.time += dt; ui.tick(dt);
    if (SEGS[K.seg].stub) { if (++K.stubN >= 2) finishNow({ stub: true, podHp: 1 }); return; }
    if (K.finishing) finishTick(dt);
  }

  /* ======================================================================= checkpoints, fails, retries, the end */
  function goCp(cp, how) {
    const seg = SEGS[K.seg], fl = F(), i = seg.cps.indexOf(cp); if (i < 0) return;
    K.cp = cp; K.cpI = i; SK.phase = cp; K.flags = {}; K.co = null; K.jobsLive = false; K.objKey = '';
    if (K.o.intro && !T.bot && !K.introDone && !K.intro && (how === 'start' || how === 'retry')) K.introWait = 2;   // (the bots fly on)   // (g5) the intro card: after this checkpoint's first film
    if (how !== 'retry') K.kills0 = Object.assign({}, K.kills);
    talkClear(); endFilm(); tip(null); fl.timer(null); fl.objective(null);
    if (how !== 'next') {
      const at = seg.at[cp]; fl.reset({ at: { x: at.x, y: at.y, z: at.z, h: at.h }, grounded: !!at.grounded, engine: 'on', hp: 1 });
      try { const S = fl.debug(); if (S) { S.boarding.length = 0; S.boardIds.length = 0; S.dropping.length = 0; S.dropIds.length = 0; } } catch (e) {}
      try { window.HLA.setTime(seg.time[cp], 0); } catch (e) {}
      if (fl.seat) { K.seatBusy = true; fl.seat('pilot', true); K.seatBusy = false; }
      K.standing = {}; if (seg.reset) seg.reset(cp, how);
      if (K.o.seat === 'gunner' && (K.seg !== 'takeoff' || K.seatPick) && fl.seat) { K.seatBusy = true; fl.seat('gunner', true); K.seatBusy = false; K.flags.seatUsed = true; }   // opts.seat 'gunner': every start / retry of airwar, lift, escape is on Hadar's gun (takeoff, the lesson, starts on the stick)
    }
    if (how === 'next' && fl.topUp) fl.topUp();   // (g5) the level's hull top-up at every checkpoint (relaxed: full)
    if (how === 'next' && seg.heal) { try { const S = fl.debug(); if (S && S.hp < seg.heal) S.hp = seg.heal; } catch (e) {} }   // the escape tops NESHER up between legs (a first run must be finishable)
    K.crashWhy = null; K.lastBy = null;
    emitEv({ type: 'checkpoint', cp, how, keep: keepState() }); emitEv({ type: 'phase', phase: cp, how });   // the story turns its step to 'dogfight' on { type: 'phase', phase: 'dogfight' }
    K.co = seg.run[cp](how);
  }
  function fail(kind) {
    if (!K || K.failed || K.finishing) return; const fl = F(); K.failed = kind; K.pendingFail = null; K.co = null;
    talkClear(); endFilm(); tip(null); try { fl.timer(null); fl.freeze(true); fl.hud(false); } catch (e) {}
    if (!K.o.onFail) ui.card(tx('sk_fail_' + kind), tx('sk_failSub'), 'fail', 1e9);   // with onFail the story shows its own fail card (one card, not two)
    sayNow(kind === 'friendLost' ? 'sunny' : kind === 'timeout' ? 'yoav' : 'sunny', 'sk_failL_' + kind, R);
    const fk = K.seg + '/' + K.cp; K.failN[fk] = (K.failN[fk] || 0) + 1;
    const cause = failCause(kind), n = K.failN[fk];
    emitEv({ type: 'fail', kind, cp: K.cp, seg: K.seg, fails: n, cause });
    const k = K, retry = () => { if (K === k && K.failed === kind) K.retryReq = true; };   // run on the next frame: never inside HFly's own call (a sling event)
    // (g5) the story's fail card: what brought us down (one line) and, after 2 fails here, Ido flies while the player takes the gun;
    // after 3, a skip of this part (the story goes on, the results note it)
    const offers = [];
    if (n >= 2 && K.o.seat !== 'gunner') offers.push({ id: 'gunner', label: tx('sk_off_gunner'), fn: () => { if (K !== k) return; SK.gunner(true); retry(); } });
    if (n >= 3) offers.push({ id: 'skip', label: tx('sk_off_skip'), fn: () => { if (K !== k) return; SK.skip(); } });
    const info = { cause, fails: n, tip: tx(touch() && STR['sk_ft_' + cause + 'T'] ? 'sk_ft_' + cause + 'T' : 'sk_ft_' + cause), offers };
    if (K.o.onFail) { try { K.o.onFail(kind, retry, info); } catch (e) { console.error('HSky4 onFail', e); } } else K.autoRetry = 2;
  }
  // (g5) what brought NESHER down, for the fail card's tip line: wall / rotor / ground (a hard landing) / missile / air / shot / pod / garage / timeout
  const AIRK4 = ['cobra2', 'gardener', 'director', 'news'];
  function failCause(kind) {
    if (kind === 'podLost') return 'pod'; if (kind === 'friendLost') return 'garage'; if (kind === 'timeout') return 'timeout';
    const w = K.crashWhy || K.lastBy || 'shot'; if (w === 'wall' || w === 'rotor' || w === 'ground') return w;
    if (w === 'launcher' || w === 'missile') return 'missile'; if (AIRK4.indexOf(w) >= 0) return 'air'; return 'shot';
  }
  // (g5) a checkpoint's inner progress, for the story's save (a quit + continue resumes here) and opts.keep
  function keepState() { if (!K) return null; return { seg: K.seg, cp: K.cp, gate: K.gateKeep || 0, pick: !!K.pickKeep, queen: K.queenKeep || 1, jobs: K.jobsSaved ? JSON.parse(JSON.stringify(K.jobsSaved)) : null,
    cy: K.cyKeep || 0, winch: K.winchKeep || 0, leg: K.legKeep ? Object.assign({}, K.legKeep) : null, dir: K.dirKeep || 1, dirBeaten: !!K.dirBeaten, pod: typeof K.podAt === 'number' ? +K.podAt.toFixed(3) : null }; }
  function keepApply(o) { if (!o || o.seg !== K.seg) return; K.gateKeep = o.gate || 0; K.pickKeep = !!o.pick; K.queenKeep = o.queen || 1; K.jobsSaved = o.jobs || null; K.cyKeep = o.cy || 0; K.winchKeep = o.winch || 0;
    K.legKeep = o.leg && o.leg.cp ? o.leg : null; K.dirKeep = o.dir || 1; K.dirBeaten = !!o.dirBeaten; if (typeof o.pod === 'number') K.podAt = o.pod; }
  function subCp(at) { if (!K) return; emitEv({ type: 'subCheckpoint', cp: K.cp, at, keep: keepState() }); }
  SK.keepState = keepState;
  // (g5) the gunner seat by choice (the intro card, the fail card, the pause screen): Ido flies every start / retry from here on
  SK.gunner = function (on) { if (!K) return false; K.o.seat = on ? 'gunner' : 'pilot'; K.seatPick = true; const fl = F(); let ok = true;
    if (fl && fl.active && !K.failed && !K.film) { K.seatBusy = true; try { ok = fl.gunnerAuto ? fl.gunnerAuto(!!on) : fl.seat(on ? 'gunner' : 'pilot', true); } catch (e) { ok = false; } K.seatBusy = false; }
    if (on) K.flags.seatUsed = true; emitEv({ type: 'seatPick', seat: K.o.seat }); return ok; };
  function doRetry() {
    if (!K) return; K.failed = null; K.retryReq = false; K.autoRetry = 0; K.retries++; ui.card(null); K.kills = Object.assign({}, K.kills0 || K.kills);
    const fl = F(); try { fl.freeze(false); fl.hud(true); } catch (e) {}
    emitEv({ type: 'retry', cp: K.cp, retries: K.retries }); goCp(K.cp, 'retry');
    const fk = K.seg + '/' + K.cp, ln = K.lesCp && K.lesCp[fk]; if (K && ln && (K.failN[fk] || 0) >= 2 && !K.failed && K.tipName !== ln) tip(ln);   // the lesson comes back after two fails
  }
  // (g5) fails at the current checkpoint (the story offers the gunner seat after 2, a skip after 3); skip: count this checkpoint
  // as flown and go on (the results list it)
  SK.tipTest = function (name) { if (!K) return false; tip(name || null); return !!(K.tipName || !name); };   // (g5) QA: show one lesson tip now
  SK.failsHere = function () { return K ? K.failN[K.seg + '/' + K.cp] || 0 : 0; };
  SK.skip = function () { if (!K || !K.flyOpen || K.finishing) return false; const seg = SEGS[K.seg], i = seg.cps.indexOf(K.cp); K.skipped.push(K.seg + '/' + K.cp);
    emitEv({ type: 'skip', seg: K.seg, cp: K.cp });
    const fl = F(); if (K.failed) { K.failed = null; K.retryReq = false; K.autoRetry = 0; ui.card(null); try { fl.freeze(false); fl.hud(true); } catch (e) {} }
    K.pendingFail = null; if (seg.skip) { try { if (seg.skip(K.cp) === true) return true; } catch (e) { console.error('HSky4 skip', e); } }
    if (i < seg.cps.length - 1) goCp(seg.cps[i + 1], 'jump'); else finish({ skippedLast: true }); return true; };
  SK.retry = function () { if (!K || !K.flyOpen) return false; if (K.failed) doRetry(); else { K.retries++; goCp(K.cp, 'retry'); } return true; };
  function result(extra) {
    const fl = F(); let st = null; try { st = fl.stats(); } catch (e) {}
    return Object.assign({ ok: true, seg: K.seg, time: K.time, retries: K.retries, stats: st, podHp: null, kills: Object.assign({}, K.kills), films: K.films.slice(), cp: K.cp, skipped: K.skipped.slice(), fails: Object.assign({}, K.failN), level: window.HFly ? HFly.level : null }, extra || {});
  }
  function finish(extra) { if (!K || K.finishing) return; K.finishing = { t: 0, res: result(extra) }; tip(null); hud(h => h.fade(1, 1.1)); }
  function finishTick(dt) { const f = K.finishing; f.t += dt; if (f.t >= (T0.fast ? 0.05 : 1.25)) { const k = K, res = f.res; emitEv({ type: 'done', result: res }); SK.close({ black: true }); if (k.o.onDone) { try { k.o.onDone(res); } catch (e) { console.error('HSky4 onDone', e); } } } }
  function finishNow(extra) { if (!K) return; const k = K, res = result(extra); emitEv({ type: 'done', result: res }); SK.close({ black: true }); if (k.o.onDone) { try { k.o.onDone(res); } catch (e) { console.error('HSky4 onDone', e); } } }

  /* ======================================================================= HFly events */
  function onFly(ev) {
    if (!K) return; const t = ev.type, fl = F();
    switch (t) {
      case 'kill': if (ev.air) K.kills.air++; else if (K.kills[ev.faction] !== undefined) K.kills[ev.faction]++; if (ev.tag) K.flags['kill_' + ev.tag] = (K.flags['kill_' + ev.tag] || 0) + 1; break;
      case 'damage': if (ev.by) K.lastBy = ev.by; break;
      case 'gunnerAuto': if (!K.seatBusy) { K.o.seat = ev.on ? 'gunner' : 'pilot'; K.seatPick = true; emitEv({ type: 'seatPick', seat: K.o.seat }); } break;
      case 'crash': if (!K.failed && !K.finishing) { K.crashWhy = ev.why || null; K.pendingFail = 'crash'; K.crashT = 0; K.co = null; endFilm(); tip(null); } break;
      case 'friendLost': if (!K.failed && !K.finishing) fail('friendLost'); break;
      case 'timeout': if (!K.failed && !K.finishing && ev.tag && ev.tag.indexOf('sk_') === 0) fail('timeout'); break;
      case 'hover': K.flags['hover_' + ev.tag] = true; break;
      case 'pad': K.flags['pad_' + ev.id] = true; break;
      case 'gate': K.flags.gates = Math.max(K.flags.gates || 0, ev.i || 0); K.flags.gateLast = ev; if (K.seg === 'takeoff' && K.cp === 'gates') { K.gateKeep = K.flags.gates; subCp('ring' + K.flags.gates); } else if (K.seg === 'escape' && ev.set) { K.legKeep = { cp: K.cp, n: K.flags.gates }; subCp('ring' + K.flags.gates); } break;
      case 'boarded': K.flags.boarded = true; break;
      case 'dropped': K.flags.dropped = true; break;
      case 'phase': if (ev.tag) K.flags['phase_' + ev.tag] = ev.phase; if (ev.tag === 'queen' && ev.phase > (K.queenKeep || 1)) { K.queenKeep = ev.phase; subCp('phase' + ev.phase); } break;
      case 'lock': if (ev.on) K.flags.lock = (K.flags.lock || 0) + 1; else if (ev.flare) flareCd(ev.by); break;
      case 'friend': if (ev.tag) K.flags['friendHp_' + ev.tag] = ev.hp; break;
      case 'seat': seatEv(ev); break;
    }
    try { const sg = SEGS[K.seg]; if (sg && sg.onEv) sg.onEv(ev); } catch (e) { console.error('HSky4 seg event', e); }
    if (!K) return;
    if (K && K.o.onEvent) { try { K.o.onEvent(ev); } catch (e) { console.error('HSky4 onEvent', e); } }
    void fl;
  }
  // C / SEAT: pilot -> Hadar's gun -> Dolev's gun -> pilot
  function seatEv(ev) {
    if (!K || K.seatBusy || K.film) return; const fl = F();
    if (ev.seat === 'gunner') { K.flags.seatUsed = true; fl.say(K.gunId, tx(K.gunId === 'dolev' ? 'sk_seatDolev' : 'sk_seatHadar'), { bark: true }); return; }
    // back to 'pilot' from Hadar's gun: Dolev takes the other door, and the player with him
    if (K.gunId === 'hadar' && K.aboard.indexOf('dolev') >= 0) { crewSet(K.aboard, 'dolev'); K.seatBusy = true; fl.seat('gunner', true); K.seatBusy = false; fl.say('dolev', tx('sk_seatDolev'), { bark: true }); hud(h => h.toast(tx('sk_seatToastD'), '#ffd23f')); return; }
    if (K.gunId === 'dolev') { crewSet(K.aboard, 'hadar'); hud(h => h.toast(tx('sk_seatToastP'), '#8dffb0')); }
  }

  /* ======================================================================= the frame (HFly's update hook: the end of each HFly frame) */
  function flyTick(dt) {
    if (!K) return; K.dt = dt; K.time += dt; ui.tick(dt);
    if (K.tipName && ui.$ && ui.$.tipT > 0 && (K.tipTouch !== touch() || K.tipMode !== mode())) { K.tipTouch = touch(); K.tipMode = mode(); ui.tip(TIPS[K.tipName](), ui.$.tipT < 1e8 ? ui.$.tipT : undefined); }   // keys <-> mouse <-> touch labels when the input changes
    if (K.les && !K.film && !K.failed) lessonTick(dt);
    if (K.finishing) { finishTick(dt); return; }
    if (K.pendingFail === 'crash') { K.crashT += dt * fastK(); if (K.crashT > ((window.HFly && HFly.lv && HFly.lv.failT) || 2.5)) fail('crash'); }
    if (K.retryReq) { K.retryReq = false; if (K.failed) doRetry(); return; }
    if (K.autoRetry > 0) { K.autoRetry -= dt; if (K.autoRetry <= 0) doRetry(); return; }
    if (K.failed) return;
    if ((K.introWait === 1 && !K.film) || K.intro) { introTick(); return; }
    talkTick(dt);
    try { SEGS[K.seg].tick(dt); } catch (e) { console.error('HSky4 tick', e); }
    standTick(dt);
    lodTick();
    coTick(); if (K && K.introWait === 2) K.introWait = 1;   // the checkpoint's script has had its first step (its film, if any, is on)
  }
  /* ---- a vehicle LOD for the cars this file spawns (med / low): past LOD_D metres - and every wreck - a car is one
     instance of HLAKit.vehicleLOD(kind) (one merged mesh; one InstancedMesh per kind, one draw call for all of that kind) */
  const LOD_D = { high: 0, med: 320, low: 200 };
  const LOD_COL = { jackal: '#6a3a1c', cobra: '#1d3a24', gardener: '#141416', wreck: '#1a1714' };
  function lodTick() {
    const d0 = LOD_D[K.q]; if (!d0) return; const T = K.H.T, cam = K.H.camera.position, kit = window.HLAKit;
    if (!K.lod) K.lod = { im: {}, col: new T.Color(), ok: !!(kit && kit.vehicleLOD) };
    const L = K.lod; for (const k in L.im) L.im[k].n = 0;
    for (const key of ['convoy', 'trucks', 'veh']) { const list = K.ents[key]; if (!list) continue;
      for (const e of list) { if (!e || !e.rig || !e.grp || !e.grp.parent) continue;
        if (!e._ns) { e._ns = true; e.rig.group.traverse(o => { if (o.isMesh) o.castShadow = false; }); }   // no car shadows on med / low (the shadow pass doubled their calls)
        const kind = (e.rig.group.name || '').replace('lk-veh-', '') || 'sedan', d = hyp(e.x - cam.x, e.y - cam.y, e.z - cam.z);
        const use = L.ok && kind !== 'bike' && (e.alive ? d > d0 : true);   // a wreck is always the merged mesh (dark) on med / low
        if (e._lod !== use) { e._lod = use; e.rig.group.visible = !use; }
        if (!use) continue;
        let P = L.im[kind]; if (!P) { const lg = kit.vehicleLOD(kind), im = new T.InstancedMesh(lg.geometry, lg.material, 12); im.count = 0; im.frustumCulled = false; im.userData.rlSkip = true; im.name = 'sk-lod-' + kind;
          im.instanceColor = new T.InstancedBufferAttribute(new Float32Array(36).fill(1), 3); (e.grp.parent).add(im); P = L.im[kind] = { im, n: 0 }; }
        if (P.n >= 12) { e._lod = false; e.rig.group.visible = true; continue; }
        e.grp.updateMatrix(); P.im.setMatrixAt(P.n, e.grp.matrix); L.col.set(LOD_COL[e.alive ? e.faction : 'wreck'] || '#303030'); P.im.setColorAt(P.n, L.col); P.n++; } }
    for (const k in L.im) { const P = L.im[k]; P.im.count = P.n; P.im.visible = P.n > 0; if (P.n) { P.im.instanceMatrix.needsUpdate = true; P.im.instanceColor.needsUpdate = true; } }
  }
  function lodFree(k) { const L = k.lod; k.lod = null; if (!L) return; for (const n in L.im) { const im = L.im[n].im; try { if (im.parent) im.parent.remove(im); if (im.dispose) im.dispose(); } catch (e) {} } }
  // the people standing in the world: poses (and they face what matters)
  function standTick(dt) {
    for (const id in K.standing) { const s = K.standing[id], r = rigOf(id); if (!r) continue; try { r.setPose(s.pose, K.time + id.length * 0.37, s.k === undefined ? 1 : s.k); } catch (e) { try { r.setPose('idle', K.time, 1); } catch (er) {} }
      if (s.face) { const a = Math.atan2(s.face[0] - s.x, s.face[1] - s.z); r.group.rotation.y = lerp(r.group.rotation.y, r.group.rotation.y + wrap(a - r.group.rotation.y), sat(dt * 4)); } }
  }
  function objective(title, lines, at, r) { const fl = F(); fl.objective({ title: tx(title), lines, at, r: r || 30 }); }
  function card(t, s, secs) { ui.card(tx(t), tx(s), '', secs); }
  function diff(name) { const fl = F(), d = DIFF[name] || DIFF.std; Object.assign(fl.diff, { dmg: d[0], acc: d[1], hp: d[2] }); }
  // first-timer friendly numbers: [damage to us, their accuracy, their hp]
  const DIFF = { pull: [0.35, 0.5, 0.85], pod: [0.5, 0.6, 0.85], boss: [0.5, 0.65, 0.9], lift: [0.35, 0.5, 1], gates: [0.4, 0.5, 1], lesson: [0.5, 0.6, 0.8], dog: [0.6, 0.7, 1], war: [0.65, 0.75, 0.9], hills: [0.6, 0.7, 0.9], std: [0.7, 0.8, 1] };

  /* ================================================================================================================
     'takeoff' — step 7: COBRA TOWER's pad at golden hour -> Sunny's course -> the pick-up -> the Queen (dusk)
     ================================================================================================================ */
  const TWR = { x: 128.5, z: -132.5, h: PI / 2 };                       // NESHER as the tower module parks it (world)
  const OW = { x: 219, y: 212, z: -95 };                                  // the pick-up ring on the overwatch roof (east of its crane)
  // Sunny's course (checked clear of every collider with the rotor's margin): off the tower's north edge, a corner west, along the
  // street, a corner south, the turn east under the sky-bridge, east past the tower towards the overwatch
  const COURSE = [[150, 250, -66, 0], [150, 210, 38, -0.785], [-22, 175, 40, -2.36], [-22, 150, -42, 2.62], [31, 132, -58, PI / 2], [175, 165, -58, PI / 2]];
  const BRIDGE_I = 4;
  const TK = {
    preset: 'golden', cps: ['liftoff', 'gates', 'pickup', 'dogfight'],
    at: { liftoff: { x: TWR.x, z: TWR.z, h: TWR.h, grounded: true }, gates: { x: TWR.x, y: 268, z: TWR.z, h: 0 }, pickup: { x: 272, y: 196, z: -128, h: -0.4 }, dogfight: { x: OW.x, z: OW.z, h: -2.4, grounded: true } },
    time: { liftoff: 'golden', gates: 'golden', pickup: 'dusk', dogfight: 'dusk' },
    run: {},
    reset(cp) {
      const base = ['ido', 'hadar', 'gefen', 'dolev'];
      if (cp === 'dogfight') { crewSet(IDS.slice(), 'hadar'); }
      else { crewSet(base, 'hadar'); owPair(); }
      if (K.qd) qdFree();
    },
    tick(dt) { if (K.qd) qdTick(dt); if (K.cp === 'dogfight') dogTick(dt); if (K.cp === 'pickup' || K.cp === 'gates' || K.cp === 'liftoff') owTick(dt); },
  };
  TK.skip = cp => { if (cp === 'dogfight') { finish({ queenDown: true, skippedLast: true }); return true; } return false; };   // (g5) a skipped dogfight still ends the step
  SEGS.takeoff = TK;
  // Yoav and Nehorai on the overwatch roof (north-east corner, clear of the rotor), facing the Cobra nests north of them
  function owPair() { stand('yoav', 226, OW.y, -84, PI); stand('nehorai', 223.5, OW.y, -82.5, PI); K.standing.yoav.pose = 'rifleCrouch'; K.standing.nehorai.pose = 'rifle'; K.standing.yoav.face = [200, -215]; K.standing.nehorai.face = [120, -215]; }
  function owTick() {
    const y = K.standing.yoav, n = K.standing.nehorai; if (!y || !n) return; const s = F().state(); if (!s) return; const d = hyp(s.x - OW.x, s.z - OW.z);
    const nestsUp = F().count('lesson') > 0;
    if (!nestsUp && K.cp === 'pickup') { y.pose = d < 90 ? 'cheer' : 'point'; n.pose = d < 90 ? 'cheer' : 'earpiece'; y.face = n.face = [s.x, s.z]; }
  }

  TK.run.liftoff = function* (how) {
    const fl = F(); diff('lift'); music('la_air', 1);
    // Cobras burst out of the stair core's roof door (east face) one by one, rifles up, and take the deck east of the pad (right side
    // of NESHER, where Hadar's gun is); in the film they fire harmless bursts at her (HFly squads: armed, film, from)
    const door = [[156.9, -114.4], [158.7, -125]], nn = K.q === 'low' ? 2 : 3;
    K.ents.roof = [fl.ground({ kind: 'squad', at: { x: 151.5, z: -127.5 }, n: nn, faction: 'cobra', tag: 'roof', armed: true, film: true, from: door, delay: 2.2, stagger: 0.45 }),
      fl.ground({ kind: 'squad', at: { x: 154.5, z: -134.5 }, n: nn, faction: 'cobra', tag: 'roof', armed: true, film: true, from: door, delay: 2.45, stagger: 0.45 })];
    if (how !== 'retry' && !(how === 'start' && K.o.titled)) card('sk_tkCard', 'sk_tkCardSub', 4);   // opts.titled: the story's own card named this already
    yield* film('lift', 10, filmLift, [['sunny', 'sk_l1', R], ['ido', 'sk_l2'], ['sunny', 'sk_l3', R]]);
    objective('sk_o_lift', [{ t: tx('sk_o_liftL') }], [TWR.x, 272, TWR.z], 12);
    fl.hoverTask({ x: TWR.x, y: 274, z: TWR.z, r: 12, hold: 1.2, tag: 'climb' });
    tip('climb'); talk([['sunny', 'sk_l4', R], ['hadar', 'sk_l5']]);
    yield* until(() => K.flags.hover_climb);
    tip(null); fl.objective(null);
    goCp('gates', 'next');
  };
  function filmLift(k, cam) {
    const P = heliP();
    // a: NESHER on the pad, the city behind it; b: low on the deck's south-east corner, the Cobras running out of the stair door
    // past the camera with NESHER beyond them (the stair core is off to the right: nothing between the lens and the pad); c: Ido in the cockpit
    if (k < 0.42) camLerp(cam, k / 0.42, { p: [P[0] - 40, P[1] + 15, P[2] - 44], l: [P[0], P[1] + 2.5, P[2]], f: 42 }, { p: [P[0] - 26, P[1] + 7, P[2] - 32], l: [P[0] + 2, P[1] + 2.5, P[2]], f: 40 });
    else if (k < 0.72) { const e = (k - 0.42) / 0.3, r0 = K.ents.roof && K.ents.roof[0], dy = r0 && r0.y !== undefined ? r0.y : P[1];
      camLerp(cam, e, { p: [161.5, dy + 1.6, -142.5], l: [140, P[1] + 2.6, -115], f: 50 }, { p: [159.5, dy + 2.3, -144], l: [136, P[1] + 2.4, -118], f: 46 }); }
    else { const e = (k - 0.72) / 0.28, h = P[3], fx = Math.sin(h), fz = Math.cos(h), lx = Math.cos(h), lz = -Math.sin(h);
      camLerp(cam, e, { p: [P[0] + fx * 13 + lx * 7, P[1] + 3.2, P[2] + fz * 13 + lz * 7], l: [P[0] + fx * 2.2, P[1] + 2, P[2] + fz * 2.2], f: 32 }, { p: [P[0] + fx * 12 + lx * 9.5, P[1] + 3.6, P[2] + fz * 12 + lz * 9.5], l: [P[0] + fx * 2.2, P[1] + 2.1, P[2] + fz * 2.2], f: 28 }); }
  }

  TK.run.gates = function* (how) {
    const fl = F(); diff('gates'); music('la_air', 1);
    for (const e of K.ents.roof || []) { try { if (e.alive) e.remove(); } catch (er) {} } K.ents.roof = [];
    if (how === 'next') { try { window.HLA.setTime('dusk', 200); } catch (e) {} } else { try { window.HLA.setTime('golden', 0); window.HLA.setTime('dusk', 200); } catch (e) {} }
    const GS = COURSE.map((g, i) => fl.gate({ x: g[0], y: g[1], z: g[2], h: g[3], r: i === 1 ? 11 : 13, set: 'dt', tag: 'g' + i }));
    // a retry resumes the course at the ring that was missed (the ones flown stay flown): NESHER waits in the last ring flown, nose on the next
    const keep = how === 'retry' ? Math.min(COURSE.length - 1, K.gateKeep || 0) : 0; K.gateKeep = keep;
    if (keep > 0) { for (let i = 0; i < keep; i++) { const g = GS[i]; if (g) { g.passed = true; g.mesh.visible = false; } } K.flags.gates = keep;
      const a = COURSE[keep - 1], b = COURSE[keep]; fl.teleport({ x: a[0], y: a[1], z: a[2], h: Math.atan2(b[0] - a[0], b[2] - a[2]) }, { grounded: false }); }
    const n = COURSE.length, obj = () => objective('sk_o_gates', [{ t: tx('sk_o_gatesL', { a: Math.min(n, K.flags.gates || 0), b: n }) }], COURSE[Math.min(n - 1, K.flags.gates || 0)].slice(0, 3), 13);
    obj(); tip('fly'); if (!keep) talk([['sunny', 'sk_g1', R]]);
    let seen = keep ? -1 : 0;
    while ((K.flags.gates || 0) < n) {
      const g = K.flags.gates || 0;
      if (g !== seen) { seen = g; obj();
        if (g === 1) { tip('turn', 10); talk([['sunny', 'sk_g9', R], ['hadar', 'sk_g10']]); }
        else if (g === 2) { tip('sink', 12); talk([['sunny', 'sk_g3a', R], ['ido', 'sk_g6'], ['dolev', 'sk_g7'], ['ido', 'sk_g8']]); }
        else if (g === 3) { tip(null); talk([['gefen', 'sk_g11'], ['hadar', 'sk_g12'], ['sunny', 'sk_g13', R]]); }
        else if (g === BRIDGE_I) { tip('sink', 10); talk([['sunny', 'sk_g3', R], ['gefen', 'sk_g4'], ['dolev', 'sk_g5']], { clear: true }); }
        else if (g === BRIDGE_I + 1) { tip(null); talk([['ido', 'sk_g2'], ['sunny', 'sk_g16', R], ['dolev', 'sk_g14'], ['ido', 'sk_g15']], { clear: true }); }
      }
      yield;
    }
    tip(null); goCp('pickup', 'next');
  };

  TK.run.pickup = function* (how) {
    const fl = F(); diff('lesson'); music('la_air', 2);
    // two Cobra nests on the roofs north of the overwatch: they pin Yoav and Nehorai (the guns lesson)
    const a = roofNear(118, -212, 70, 150, 236, null) || [118, null, -212], b = roofNear(232, -215, 70, 150, 236, [a]) || [232, null, -215];
    // (g5) a sub-checkpoint: once both nests are down, a retry starts at the landing (the nests stay down)
    if (how !== 'retry') K.pickKeep = false; const keepNests = how === 'retry' && K.pickKeep;
    K.ents.lesson = keepNests ? [] : [a, b].map(p => fl.ground({ kind: 'nest', at: { x: p[0], z: p[2] }, faction: 'cobra', tag: 'lesson', hp: 150 }));
    fl.timer(240 / (T0.fast ? 4 : 1), 'sk_pickup'); K.pickT = 0;
    // (g5) the marker sits on a nest that is still up (the edge arrow points at it), not between the two
    const nestAt = () => { const e = (K.ents.lesson || []).find(n => n && n.alive); return e ? [e.x, e.y + 2, e.z] : [(a[0] + b[0]) / 2, 200, (a[2] + b[2]) / 2]; };
    const nestObj = () => objective('sk_o_nests', [{ t: tx('sk_o_nestsL', { n: fl.count('lesson') }) }, { t: tx('sk_o_pickL') }], nestAt(), 20);
    if (!keepNests) { nestObj(); tip('guns');
    talk([['yoav', 'sk_p1', R], ['sunny', 'sk_p2', R], ['nehorai', 'sk_p3', R]]); }
    let left = fl.count('lesson');
    while (fl.count('lesson') > 0) { const n = fl.count('lesson'); if (n !== left) { left = n; nestObj(); talk([['hadar', 'sk_p4']]); } yield; }
    K.pickKeep = true; emitEv({ type: 'subCheckpoint', cp: 'pickup', at: 'land' });
    tip(null);
    talk([['nehorai', 'sk_p5', R], ['sunny', 'sk_p6', R]]);
    fl.pad({ id: 'ow', x: OW.x - 4, y: OW.y, z: OW.z, r: 12, need: 'land', hold: 0.8, tag: 'pickup' });   // the roof is x 199..231, z -109..-81: a 12 m ring fits
    objective('sk_o_pick', [{ t: tx('sk_o_nestsD'), done: true }, { t: tx('sk_o_pickL') }], [OW.x, OW.y, OW.z], 12);
    tip('land', 14);
    let landSaid = false;
    while (!K.flags.pad_ow) { const s = fl.state(); if (!landSaid && s && hyp(s.x - OW.x, s.z - OW.z) < 70) { landSaid = true; tip('land', 12); talk([['yoav', 'sk_p7', R]]); } yield; }
    // aboard: they run to the doors
    fl.timer(null); tip(null); fl.freeze(true);
    objective('sk_o_pick', [{ t: tx('sk_o_board') }], null);
    talk([['ido', 'sk_p8'], ['yoav', 'sk_p9'], ['nehorai', 'sk_p10']]);
    delete K.standing.yoav; delete K.standing.nehorai;
    fl.board([{ id: 'yoav', rig: rigOf('yoav') }, { id: 'nehorai', rig: rigOf('nehorai') }]);
    yield* until(() => K.flags.boarded);
    K.aboard = IDS.slice(); fl.freeze(false);
    yield* quiet(12);
    talk([['dolev', 'sk_p11'], ['yoav', 'sk_p12'], ['dolev', 'sk_p13']]);
    yield* wait(1.5);
    goCp('dogfight', 'next');
  };

  /* ---- the dogfight: the Queen's second helicopter */
  TK.run.dogfight = function* (how) {
    const fl = F(); diff('dog'); music('la_air', 3);
    if (how !== 'next') { yield* wait(0.2); }
    K.flags.wingSpawned = false;
    // she rises out of a street south-west of the towers and swings round at them
    const q = fl.air({ kind: 'cobra2', at: { x: -115, y: 70, z: -255, h: PI / 2 }, ai: 'flee', hostile: false, hp: 1500, tag: 'queen', faction: 'cobra', speed: 34,
      path: [[-112, 150, -250], [-80, 225, -225], [-10, 252, -185], [80, 250, -150]] });
    K.queen = q; K.qTaken = false;
    if (how !== 'retry') card('sk_dfCard', 'sk_dfCardSub', 4);
    yield* film('queen', 9, filmQueen, [['queen', 'sk_q1', R], ['ido', 'sk_q2'], ['queen', 'sk_q3', R], ['gefen', 'sk_q4'], ['dolev', 'sk_q5']]);
    if (!q.alive) { /* a skip after a bot kill: nothing */ }
    q.path = null; q.ai = 'boss'; q.hostile = true;
    if (q.y < 200) q.y = 200;
    // (g5) sub-checkpoints: a retry starts her at the phase she had reached (2: 66 %, 3: 33 % of her armour)
    if (how === 'retry' && K.queenKeep > 1) q.hp = q.maxHp * (K.queenKeep >= 3 ? 0.33 : 0.66) - 1; else if (how !== 'retry') K.queenKeep = 1;
    const objQ = () => { const ls = [{ t: tx('sk_o_queenL') + ' · ' + Math.max(0, Math.round((q.alive ? q.hp / q.maxHp : 0) * 100)) + '%' }]; if (K.flags.wingSpawned) ls.push({ t: tx('sk_o_wingL', { n: fl.count('wing') }), done: fl.count('wing') === 0 }); objective('sk_o_queen', ls, null); };
    objQ(); tip('flare', 10); talk([['sunny', 'sk_q6', R], ['hadar', 'sk_q7']]);
    let lastPh = 1, objT = 0;
    while (!K.qTaken) {
      objT -= K.dt; if (objT <= 0) { objT = 0.5; objQ(); }
      const ph = K.flags.phase_queen || 1;
      if (ph !== lastPh) { lastPh = ph;
        if (ph === 2 && !K.flags.wingSpawned) { K.flags.wingSpawned = true; for (const s of [-1, 1]) fl.air({ kind: 'cobra2', at: { x: -320, y: 230, z: -160 + s * 90, h: PI / 2 }, ai: 'hunt', hp: 320, tag: 'wing', faction: 'cobra' }); talk([['queen', 'sk_q8', R], ['hadar', 'sk_q9'], ['ido', 'sk_q10']], { clear: true }); }
        else if (ph === 3) talk([['queen', 'sk_q11', R], ['ido', 'sk_q12'], ['gefen', 'sk_q13']], { clear: true }); }
      // banter when it goes quiet
      if (!talking() && K.time - K.lastLineT > 16) { const pool = DOG_BANTER; const l = pool[(K.flags.bant = ((K.flags.bant || 0) + 1)) % pool.length]; talk([l]); }
      yield;
    }
    // she is going down: the film follows her into the wash (or the stadium)
    tip(null); fl.objective(null);
    for (const e of [].concat(K.ents.wing || [])) void e;
    yield* film('down', K.qd ? K.qd.dur + 3 : 8, filmDown, [['queen', 'sk_d1', R], ['hadar', 'sk_d2'], ['wait', 1.5], ['queen', 'sk_d3', R], ['ido', 'sk_d4']]);
    // no film (seen): she still lands, off screen
    if (K.qd && K.qd.st !== 'down') { K.qd.t = K.qd.dur; qdTick(0.016); }
    // the escorts that are left peel off
    try { const S = fl.debug(); for (const e of S.air.slice()) if (e.alive && e.tag === 'wing') { e.hostile = false; e.ai = 'flee'; e.path = [[e.x - 900, 300, e.z - 900]]; } } catch (e) {}
    talk([['sunny', 'sk_d5', R], ['gefen', 'sk_d6'], ['sunny', 'sk_d7', R]]);
    yield* quiet(14);
    finish({ queenDown: true });
  };
  const DOG_BANTER = [['dolev', 'sk_b1'], ['hadar', 'sk_b2'], ['gefen', 'sk_b3'], ['queen', 'sk_b4', R], ['yoav', 'sk_b5'], ['ido', 'sk_b6'], ['nehorai', 'sk_b7'], ['queen', 'sk_b8', R]];
  function dogTick() {
    const q = K.queen; if (!q || K.qTaken || K.failed) return;
    if (q.ai === 'boss' && (q.hp <= q.maxHp * 0.12 || !q.alive || q.dying)) queenTakeover();
  }
  function filmQueen(k, cam) {
    // a: from beside NESHER on the overwatch, a long lens on the tower top she rises behind, then on her; b: alongside her cockpit
    const q = K.queen, P = heliP(), Q = q ? [q.x, q.y, q.z] : [-60, 200, -220], tower = [-22, 236, -222];
    if (k < 0.62) { const e = k / 0.62, f = sstep(0.08, 0.45, e), cp = [P[0] - 12, P[1] + 9, P[2] - 7];
      camSet(cam, cp, [lerp(tower[0], Q[0], f), lerp(tower[1], Q[1] + 2, f), lerp(tower[2], Q[2], f)], lerp(24, 30, f)); }
    else { const e = (k - 0.62) / 0.38, h = q ? q.h : 0; camSet(cam, [Q[0] + Math.sin(h + 1.9) * (24 - 5 * e), Q[1] + 2.5 + 2 * e, Q[2] + Math.cos(h + 1.9) * (24 - 5 * e)], [Q[0], Q[1] + 2, Q[2]], 44); }
  }

  /* ---- the Queen's fall: a scripted wreck that autorotates into THE WASH (or the stadium) and settles: she lives */
  function queenTakeover() {
    const q = K.queen, fl = F(), H = K.H; K.qTaken = true;
    const x = q.x, y = q.y, z = q.z, h = q.h || 0; q.hostile = false; try { q.remove(); } catch (e) {}
    let rig = null; try { rig = fl.heli('cobra2', { H, rpm: 1 }); } catch (e) { rig = null; }
    if (rig) { rig.group.position.set(x, y, z); rig.group.rotation.set(0, h, 0, 'YXZ'); K.world.scene.add(rig.group); try { rig.setDamage && rig.setDamage(0.85); } catch (e) {} }
    const w = washPoint(x, z), st = window.HLA.LM.stadium, ds = hyp(st.x - x, st.z - z);
    const toW = w.d <= ds, tx_ = toW ? w.x : st.x, tz = toW ? w.z : st.z, gy = K.world.ground(tx_, tz), d = hyp(tx_ - x, tz - z);
    K.qd = { rig, x0: x, y0: y, z0: z, h0: h, x, y, z, h, tx: tx_, tz, gy, d, dur: clamp(d / 48, 6, 13), t: 0, st: 'fall', smokeT: 0, rpm: 1, settle: 0, where: toW ? 'wash' : 'stadium' };
    K.queenDown = true; sfx('heliAlarm', { x, y, z, kind: 'fire' });
    emitEv({ type: 'queenDown', x: tx_, z: tz, where: K.qd.where });
  }
  function qdTick(dt) {
    const Q = K.qd; if (!Q) return; Q.t += dt * (K.film ? fastK() : fastK()); const fl = F(), fx = fl.debug() && fl.debug().fx;
    if (Q.st === 'fall') {
      const k = sat(Q.t / Q.dur), e = easeO(k);
      Q.x = lerp(Q.x0, Q.tx, e); Q.z = lerp(Q.z0, Q.tz, e);
      // autorotation: a steady sink, a flare (the nose up, the sink checked) over the last 15 %
      const yk = k < 0.85 ? (k / 0.85) * 0.9 : 0.9 + 0.1 * sstep(0.85, 1, k);
      Q.y = lerp(Q.y0, Q.gy + 0.4, yk);
      Q.h += dt * fastK() * (1.6 - 1.2 * k); Q.rpm = 0.85;
      const pit = k < 0.85 ? 0.18 : -0.32 * sstep(0.85, 1, k), rol = Math.sin(Q.t * 2.3) * 0.12 * (1 - k);
      if (Q.rig) { Q.rig.group.position.set(Q.x, Q.y, Q.z); Q.rig.group.rotation.set(pit, Q.h, rol, 'YXZ'); }
      Q.smokeT -= dt; if (fx && Q.smokeT <= 0) { Q.smokeT = K.q === 'low' ? 0.12 : 0.06; fx.burst('smoke', Q.x, Q.y + 2.5, Q.z, { n: 1, size: 4, life: 3, speed: 2, color: '#2a2a2a', dir: [0, 1, 0] }); if (Math.random() < 0.3) fx.burst('fire', Q.x, Q.y + 2.2, Q.z, { n: 1, size: 1.6, life: 0.5, speed: 1, dir: [0, 1, 0] }); }
      if (k >= 1) { Q.st = 'down'; Q.t = 0; sfx('heliHit', { x: Q.x, y: Q.y, z: Q.z, intensity: 1 }); sfx('explSmall', { x: Q.x, y: Q.y, z: Q.z });
        if (fx) { fx.burst('dust', Q.x, Q.gy + 0.5, Q.z, { n: 24, speed: 12, size: 5, life: 2.2, color: '#a89a80' }); fx.burst('spark', Q.x, Q.gy + 1, Q.z, { n: 20, speed: 10, life: 0.6, size: 0.4 }); } }
    } else {
      Q.settle = Math.min(1, Q.settle + dt); Q.rpm = Math.max(0, Q.rpm - dt * 0.3);
      if (Q.rig) { Q.rig.group.position.set(Q.x, Q.gy + 0.4 - 0.25 * Math.sin(Math.min(1, Q.settle * 3) * PI) * (1 - Q.settle), Q.z); Q.rig.group.rotation.set(0.06 * (1 - Q.settle), Q.h, 0.08, 'YXZ'); }
      Q.smokeT -= dt; if (fx && Q.smokeT <= 0) { Q.smokeT = K.q === 'low' ? 0.3 : 0.15; fx.burst('smoke', Q.x, Q.gy + 2.5, Q.z, { n: 1, size: 5, life: 4, speed: 2.5, color: '#303030', dir: [0, 1, 0] }); }
    }
    if (Q.rig) { try { Q.rig.update(dt, { rpm: Q.rpm, night: 0.4 }); } catch (e) {} }
  }
  function qdFree() { const Q = K.qd; K.qd = null; if (Q && Q.rig) { try { if (Q.rig.group.parent) Q.rig.group.parent.remove(Q.rig.group); Q.rig.dispose && Q.rig.dispose(); } catch (e) {} } }
  function filmDown(k, cam) {
    const Q = K.qd; if (!Q) return; const T1 = Q.dur / (Q.dur + 3);
    if (k < T1 * 0.75) { const a = Math.atan2(Q.tx - Q.x0, Q.tz - Q.z0); camSet(cam, [Q.x - Math.sin(a) * 19 + Math.cos(a) * 21, Q.y + 6, Q.z - Math.cos(a) * 19 - Math.sin(a) * 21], [Q.x, Q.y + 0.5, Q.z], 46); }
    else { const a = Math.atan2(Q.tx - Q.x0, Q.tz - Q.z0) + 1.2; camSet(cam, [Q.tx + Math.sin(a) * 44, Q.gy + 16, Q.tz + Math.cos(a) * 44], [Q.x, Q.y + 1.2, Q.z], lerp(40, 30, sat((k - T1 * 0.75) / (1 - T1 * 0.75)))); }
  }

  /* ================================================================================================================
     'airwar' — step 8: night; the gangs at war in the streets; three jobs in any order; then the hills and the drop
     ================================================================================================================ */
  const GAR = window.HLA ? window.HLA.LM.garage : { x: 1650, z: 700 }, YARD = { x: 790, z: 420 }, LZ = { x: -640, y: 190, z: -2300 };
  const AW = {
    preset: 'night', cps: ['war', 'jobs', 'canyon'],
    at: { war: { x: 300, y: 230, z: -60, h: PI / 2 + 0.25 }, jobs: { x: 1150, y: 190, z: 160, h: PI * 0.75 }, canyon: { x: 820, y: 230, z: -420, h: -2.42 } },
    time: { war: 'night', jobs: 'night', canyon: 'night' },
    run: {},
    reset(cp, how) {
      crewSet(IDS.slice(), 'hadar');
      if (cp === 'war' || cp === 'jobs') K.jobs = K.jobsSaved ? JSON.parse(JSON.stringify(K.jobsSaved)) : null;
    },
    tick(dt) { if (K.cp === 'war' || K.cp === 'jobs') jobsTick(dt); },
  };
  SEGS.airwar = AW;
  function newJobs() { return { convoy: { st: 'wait' }, nests: { st: 'live' }, trucks: { st: 'live' } }; }
  function startSkirmishes() {
    for (const s of K.skirm) { try { s.stop(); } catch (e) {} } K.skirm.length = 0;
    const spots = [[1210, 760], [1460, 560], [960, 300], [700, 120], [1350, 330]].slice(0, K.q === 'low' ? 2 : K.q === 'med' ? 3 : 4);
    for (const s of spots) { const p = roadNear(s[0], s[1]); try { const sk = window.HLA.skirmish(p[0], p[1], { a: 'jackal', b: 'cobra', n: K.q === 'low' ? 5 : 8, r: 28 }); if (sk) K.skirm.push(sk); } catch (e) { console.error('HSky4 skirmish', e); } }
  }
  AW.run.war = function* (how) {
    const fl = F(); diff('war'); music('la_war', 2);
    if (!K.jobs) K.jobs = newJobs();
    startSkirmishes();
    if (how !== 'retry' && !(how === 'start' && K.o.titled)) card('sk_awCard', 'sk_awCardSub', 4);   // opts.titled: the story's own card named this already
    yield* film('war', 12, filmWar, [['sunny', 'sk_w1', R], ['gefen', 'sk_w2'], ['sunny', 'sk_w3', R], ['yoav', 'sk_w4'], ['hadar', 'sk_w5']]);
    yield* jobsRun(how);
  };
  AW.run.jobs = function* (how) { const fl = F(); diff('war'); music('la_war', 2); if (!K.jobs) K.jobs = newJobs(); startSkirmishes(); void fl; yield* jobsRun(how); };
  function* jobsRun(how) {
    const fl = F(), J = K.jobs; K.warT = 0;
    spawnJobs();
    jobsObj();
    if (!(K.cp === 'jobs' && how === 'retry')) { talk([['sunny', 'sk_w6', R]]); tip('guns', 7); }
    yield* quiet(16);
    if (!K.flags.seatUsed) { tip('seat', 14); talk([['sunny', 'sk_w7', R], ['hadar', 'sk_w8'], ['dolev', 'sk_w9']]); }
    while (!(J.convoy.st === 'done' && J.nests.st === 'done' && J.trucks.st === 'done')) yield;
    tip(null);
    talk([['sunny', 'sk_w30', R], ['yoav', 'sk_w31'], ['gefen', 'sk_w32'], ['yoav', 'sk_w33']], { clear: true });
    yield* quiet(14);
    goCp('canyon', 'next');
  }
  // the units of the jobs still open (a retry keeps what was done)
  function spawnJobs() {
    const fl = F(), J = K.jobs;
    // THE 99: two launcher trucks and two escorts going back and forth on the freeway deck
    if (J.trucks.st !== 'done') {
      const nodes = freewayNodes(900, 1360); const fw = nodes.length >= 2 ? nodes : [[926, 9, 592], [1113, 9, 557], [1309, 9, 513]];
      const there = fw.concat(fw.slice(1, -1).reverse());
      const mk = (kind, off, tag) => { const p = there.slice(off).concat(there.slice(0, off)); return fl.ground({ kind, path: p, loop: true, faction: 'jackal', tag, speed: kind === 'launcher' ? 7 : 9, hp: kind === 'launcher' ? 380 : 150 }); };
      K.ents.trucks = [mk('launcher', 0, 'trucks'), mk('car', 1, 'trucks'), mk('launcher', Math.max(1, (there.length / 2) | 0), 'trucks')];
      if (K.q !== 'low') K.ents.trucks.push(mk('car', Math.max(2, ((there.length / 2) | 0) + 1), 'trucks'));
    }
    // the Cobra nests round the garage: 270-400 m out (beyond the 260 m the gunners would shoot the garage from)
    if (J.nests.st === 'live') {
      const picked = []; for (const a of [0.3, 1.9, 3.4, 4.9]) { const px = GAR.x + Math.sin(a) * 330, pz = GAR.z + Math.cos(a) * 330; const r = roofNear(px, pz, 90, 5, 45, picked, 70); if (r && hyp(r[0] - GAR.x, r[2] - GAR.z) > 268) picked.push(r); }
      K.ents.nests = picked.map(p => fl.ground({ kind: 'nest', at: { x: p[0], z: p[2] }, faction: 'cobra', tag: 'nests', hp: Math.round(170 * (airK() + 1) / 2) }));
      const sq = roofNear(GAR.x - 300, GAR.z - 120, 90, 5, 45, picked, 40); if (sq && hyp(sq[0] - GAR.x, sq[2] - GAR.z) > 268) K.ents.nests.push(fl.ground({ kind: 'squad', at: { x: sq[0], z: sq[2] }, n: K.q === 'low' ? 3 : 4, faction: 'cobra', tag: 'nests' }));
      J.nests.n0 = K.ents.nests.length;
    } else if (J.nests.st === 'land' || J.nests.st === 'loading') { J.nests.st = 'land'; garagePad(); }
    // the garage (a friend the convoy shoots once it is within 260 m) and the convoy itself once it has rolled
    K.jobsLive = true;
    if (J.convoy.st !== 'done') { K.ents.garage = fl.friend({ kind: 'point', at: [GAR.x, K.world.ground(GAR.x, GAR.z), GAR.z], hp: 2600 * garK(), r: 14, cy: 3, tag: 'garage' }); K.flags.friendHp_garage = 1; if (J.convoy.st === 'rolling') { J.convoy.st = 'wait'; convoyRoll(); } }
  }
  // (g5) the garage's armour by level (relaxed x2.5, normal x1.5): the convoy job is a defence with a clock in it
  const airK = () => { const l = window.HFly && HFly.level; return l === 'relaxed' ? 0.55 : l === 'normal' ? 0.8 : 1; };   // (g5) the must-kill helicopters of the escape (with the POD under her) are softer on relaxed / normal
  const garK = () => { const l = window.HFly && HFly.level; return l === 'relaxed' ? 2.5 : l === 'normal' ? 1.5 : 1; };
  function freewayNodes(x0, x1) {
    const rd = K.world.roads; if (!rd || !rd.nodes) return []; const out = [];
    for (const n of rd.nodes) if (n.x >= x0 && n.x <= x1 && n.y > 5 && n.z > 350 && n.z < 700) out.push([n.x, n.y, n.z]);
    out.sort((a, b) => a[0] - b[0]); const ded = []; for (const p of out) if (!ded.length || hyp(p[0] - ded[ded.length - 1][0], p[2] - ded[ded.length - 1][2]) > 40) ded.push(p); return ded;
  }
  function convoyRoll() {
    const fl = F(), J = K.jobs; if (J.convoy.st !== 'wait') return; J.convoy.st = 'rolling';
    let path = null; try { path = K.world.roads.route(YARD.x + 66, YARD.z + 20, GAR.x, GAR.z); } catch (e) { path = null; }
    if (!path || path.length < 2) path = [[856, 0, 440], [981, 0, 440], [981, 0, 740], [1681, 0, 740], [GAR.x, 0, GAR.z]];
    const a = path[0], b = path[1], l = hyp(b[0] - a[0], b[2] - a[2]) || 1, dx = (b[0] - a[0]) / l, dz = (b[2] - a[2]) / l;
    const kinds = ['technical', 'car', 'technical', 'car', 'bike', 'bike'].slice(0, K.q === 'low' ? 4 : K.q === 'med' ? 5 : 6);
    K.ents.convoy = kinds.map((kind, i) => { const back = i * 15, st = [a[0] - dx * back, a[1], a[2] - dz * back]; return fl.ground({ kind, path: [st].concat(path), faction: 'jackal', tag: 'convoy', speed: 10.5 }); });
    J.convoy.n0 = K.ents.convoy.length;
    talk([['sunny', 'sk_w10', R], ['gefen', 'sk_w11'], ['dolev', 'sk_w12']], { clear: true });
    emitEv({ type: 'job', job: 'convoy', state: 'rolling' });
  }
  function garagePad() { const fl = F(); const gy = K.world.ground(GAR.x, GAR.z); K.ents.gpad = fl.pad({ id: 'garage', x: GAR.x, y: gy, z: GAR.z, r: 13, need: 'land', hold: 0.6, tag: 'garage' }); }
  function jobDone(job) {
    const J = K.jobs; J[job].st = 'done'; K.jobOrder.push(job); emitEv({ type: 'job', job, state: 'done' });
    K.jobsSaved = JSON.parse(JSON.stringify(J)); subCp('job:' + job); if (K.cp === 'war') { K.cp = 'jobs'; SK.phase = 'jobs'; K.kills0 = Object.assign({}, K.kills); emitEv({ type: 'checkpoint', cp: 'jobs', how: 'next', keep: keepState() }); emitEv({ type: 'phase', phase: 'jobs', how: 'next' }); }
    else K.kills0 = Object.assign({}, K.kills);
    // the convoy rolls when another job is done first
    if (J.convoy.st === 'wait') convoyRoll();
    const n = ['convoy', 'nests', 'trucks'].filter(k => J[k].st === 'done').length;
    if (n < 3) talk([['sunny', 'sk_wd_' + job, R], [['hadar', 'dolev', 'gefen', 'nehorai'][K.jobOrder.length % 4], 'sk_wdc_' + job]]);
  }
  function jobsObj() {
    const fl = F(), J = K.jobs, s = fl.state(); if (!J || !s) return;
    const ls = [];
    const gp = Math.round(sat(K.flags.friendHp_garage === undefined ? 1 : K.flags.friendHp_garage) * 100);
    if (J.convoy.st === 'done') ls.push({ t: tx('sk_o_conv'), done: true }); else ls.push({ t: tx('sk_o_conv') + ' ' + (J.convoy.st === 'wait' ? tx('sk_o_convWait') : tx('sk_o_convN', { n: fl.count('convoy') })) + ' · ' + tx('sk_o_garage', { p: gp }) });
    if (J.nests.st === 'done') ls.push({ t: tx('sk_o_nests2D'), done: true });
    else if (J.nests.st === 'live') ls.push({ t: tx('sk_o_nests2', { n: fl.count('nests') }) });
    else if (J.nests.st === 'land') ls.push({ t: tx('sk_o_land') });
    else ls.push({ t: tx('sk_o_load', { p: Math.round(sat(J.nests.load || 0) * 100) }) });
    ls.push(J.trucks.st === 'done' ? { t: tx('sk_o_trucksD'), done: true } : { t: tx('sk_o_trucks', { n: fl.count('trucks') }) });
    // the marker (and the bot's way): the nearest open job
    const cand = []; if (J.convoy.st === 'wait') cand.push([YARD.x, 60, YARD.z]); else if (J.convoy.st === 'rolling') { const c = (K.ents.convoy || []).find(e => e.alive); if (c) cand.push([c.x, c.y + 20, c.z]); }
    if (J.nests.st === 'live') { const n = (K.ents.nests || []).find(e => e.alive); if (n) cand.push([n.x, n.y + 20, n.z]); } else if (J.nests.st === 'land' || J.nests.st === 'loading') cand.push([GAR.x, 20, GAR.z]);
    if (J.trucks.st !== 'done') { const t = (K.ents.trucks || []).find(e => e.alive); if (t) cand.push([t.x, t.y + 20, t.z]); }
    let at = null, bd = 1e9; for (const c of cand) { const d = hyp(c[0] - s.x, c[2] - s.z); if (d < bd) { bd = d; at = c; } }
    if (J.convoy.st === 'rolling') { const c = (K.ents.convoy || []).find(e => e.alive); if (c) at = [c.x, c.y + 20, c.z]; }   // (g5) the convoy is the job with a clock in it: the marker goes to it
    const key = JSON.stringify(ls) + (at ? at.map(Math.round).join(',') : '');
    if (key !== K.objKey) { K.objKey = key; objective('sk_o_war', ls, at, 60); }
  }
  function jobsTick(dt) {
    const fl = F(), J = K.jobs; if (!J || !K.jobsLive || K.failed || K.film) return; const s = fl.state(); if (!s) return;
    K.warT = (K.warT || 0) + dt; K.objT = (K.objT || 0) - dt; if (K.objT <= 0) { K.objT = 0.4; jobsObj(); }
    // the convoy
    if (J.convoy.st === 'wait' && (hyp(s.x - YARD.x, s.z - YARD.z) < 560 || (K.warT * fastK() > 150 && !(window.HFly && HFly.lv && HFly.lv.timer === 0)))) convoyRoll();   // (g5) relaxed: no clock, it rolls when you come or another job is done
    if (J.convoy.st === 'rolling' && fl.count('convoy') === 0) { jobDone('convoy'); try { if (K.ents.garage && K.ents.garage.alive) K.ents.garage.remove(); } catch (e) {} }
    if (J.convoy.st === 'rolling') { const gp = K.flags.friendHp_garage === undefined ? 1 : K.flags.friendHp_garage; if (gp < 0.55 && !K.flags.g50) { K.flags.g50 = true; talk([['sunny', 'sk_w13', R]]); } if (gp < 0.28 && !K.flags.g25) { K.flags.g25 = true; talk([['sunny', 'sk_w14', R]]); }
      const lead = (K.ents.convoy || []).find(e => e.alive); if (lead && !K.flags.gNear && hyp(lead.x - GAR.x, lead.z - GAR.z) < 280) { K.flags.gNear = true; talk([['sunny', 'sk_w15', R]]); } }
    // the nests, then the landing and the loading
    if (J.nests.st === 'live') { if (!K.flags.nestSaid && hyp(s.x - GAR.x, s.z - GAR.z) < 700) { K.flags.nestSaid = true; talk([['yoav', 'sk_w16'], ['hadar', 'sk_w17']]); }
      if (fl.count('nests') === 0) { J.nests.st = 'land'; garagePad(); K.jobsSaved = JSON.parse(JSON.stringify(J)); subCp('nestsDown'); talk([['sunny', 'sk_w18', R]], { clear: true }); tip('land', 10); } }
    else if (J.nests.st === 'land' && K.flags.pad_garage) { J.nests.st = 'loading'; J.nests.load = 0; fl.freeze(true); tip(null); talk([['sunny', 'sk_w19', R], ['hadar', 'sk_w20'], ['sunny', 'sk_w21', R]]); }
    else if (J.nests.st === 'loading') { J.nests.load += dt * fastK() / 6; ui.tip([['', tx('sk_t_loading')]], 1e9, J.nests.load); if (J.nests.load >= 1) { fl.freeze(false); ui.tip(null); jobDone('nests'); } }
    // the trucks
    if (J.trucks.st === 'live') { if (!K.flags.truckSaid && fl.count('trucks') > 0) { const t = (K.ents.trucks || []).find(e => e.alive); if (t && hyp(s.x - t.x, s.z - t.z) < 1000) { K.flags.truckSaid = true; tip('flare', 10); talk([['sunny', 'sk_w22', R]]); } }
      if (K.flags.lock && !K.flags.lockSaid) { K.flags.lockSaid = true; tip('flare', 8); talk([['ido', 'sk_w23'], ['sunny', 'sk_w24', R]], { clear: true }); }
      if (fl.count('trucks') === 0) jobDone('trucks'); }
    // banter when it goes quiet
    if (!talking() && K.time - K.lastLineT > 22) { const l = WAR_BANTER[(K.flags.bant = ((K.flags.bant || 0) + 1)) % WAR_BANTER.length]; talk([l]); }
  }
  const WAR_BANTER = [['dolev', 'sk_wb1'], ['nehorai', 'sk_wb2'], ['gefen', 'sk_wb3'], ['hadar', 'sk_wb4'], ['yoav', 'sk_wb5'], ['ido', 'sk_wb6'], ['sunny', 'sk_wb7', R], ['dolev', 'sk_wb8']];
  function filmWar(k, cam) {
    const P = heliP();
    if (k < 0.5) { const e = k / 0.5, a = -0.9 + 0.5 * e; camSet(cam, [1150 + Math.sin(a) * 560, 280 - 40 * e, 470 + Math.cos(a) * 560], [1150, 10, 470], lerp(44, 36, e)); }
    else if (k < 0.75) { const e = (k - 0.5) / 0.25, p = roadNear(1210, 760), g = K.world.ground(p[0], p[1]); camSet(cam, [p[0] - 26 + 12 * e, g + 12 - 3 * e, p[1] + 30], [p[0], g + 1.2, p[1]], 46); }
    else { const e = (k - 0.75) / 0.25, h = P[3]; camSet(cam, [P[0] - Math.sin(h) * 26 + Math.cos(h) * 9, P[1] + 6 + 2 * e, P[2] - Math.cos(h) * 26 - Math.sin(h) * 9], [P[0] + Math.sin(h) * 60, P[1] - 10, P[2] + Math.cos(h) * 60], 55); }
  }

  /* ---- to the hills: the Gardeners, the LZ, the drop */
  AW.run.canyon = function* (how) {
    const fl = F(); diff('hills'); music('la_war', 1);
    for (const s of K.skirm) { try { s.stop(); } catch (e) {} } K.skirm.length = 0;
    if (how !== 'retry') card('sk_cyCard', 'sk_cyCardSub', 4);
    // (g5) sub-checkpoints: a retry after the hills were reached starts there (the 2.4 km flight is not flown again), after the
    // Gardeners came down it starts at the LZ approach
    const cyk = how === 'retry' ? (K.cyKeep || 0) : 0; K.cyKeep = cyk;
    if (cyk >= 2) fl.teleport({ x: LZ.x + 260, y: 250, z: LZ.z + 380, h: Math.atan2(-260, -380) }, { grounded: false });
    else if (cyk >= 1) fl.teleport({ x: LZ.x + 420, y: 260, z: LZ.z + 900, h: Math.atan2(-420, -900) }, { grounded: false });
    objective('sk_o_hills', [{ t: tx('sk_o_hillsL') }], [LZ.x, LZ.y + 40, LZ.z], 40);
    if (how !== 'next') talk([['yoav', 'sk_c0']]);
    if (how !== 'retry') talk([['nehorai', 'sk_c1'], ['dolev', 'sk_c2'], ['hadar', 'sk_c3'], ['dolev', 'sk_c4'], ['gefen', 'sk_c5'], ['ido', 'sk_c6'], ['gefen', 'sk_c7'], ['yoav', 'sk_c8']]);   // the ride's banter once (QA: a retry replayed all eight)
    yield* until(() => { const s = fl.state(); return cyk >= 2 || (s && (s.z < -1350 || hyp(s.x - LZ.x, s.z - LZ.z) < 1300)); });
    if (cyk < 1) { K.cyKeep = 1; subCp('hills'); }
    // two Gardener helicopters come off the ridge
    if (cyk < 2) { for (const s of [-1, 1]) fl.air({ kind: 'gardener', at: { x: LZ.x + 300 * s, y: 420, z: LZ.z - 250, h: 0 }, ai: 'hunt', hp: 520, tag: 'gard', faction: 'gardener' });
    talk(how === 'retry' ? [['sunny', 'sk_c9', R]] : [['sunny', 'sk_c9', R], ['director', 'sk_c10', R], ['gefen', 'sk_c11'], ['sunny', 'sk_c12', R], ['dolev', 'sk_c13']], { clear: true });
    let n0 = -1, mk0 = '', mT = 0;
    // (g5) the marker sits on the nearest Gardener (it showed nothing while they were up)
    while (fl.count('gard') > 0) { const n = fl.count('gard'); mT -= K.dt; if (n !== n0 || mT <= 0) { mT = 0.4; const s = fl.state(); let e = null, bd = 1e9; for (const a of fl.debug().air) if (a.alive && a.tag === 'gard') { const d = s ? hyp(a.x - s.x, a.z - s.z) : 0; if (d < bd) { bd = d; e = a; } }
      const at = e ? [Math.round(e.x), Math.round(e.y), Math.round(e.z)] : null, mk = n + ':' + (at ? at.join(',') : ''); if (mk !== mk0) { n0 = n; mk0 = mk; objective('sk_o_hills', [{ t: tx('sk_o_gardL', { n }) }, { t: tx('sk_o_hillsL') }], at, 30); } } yield; }
    talk([['hadar', 'sk_c14'], ['sunny', 'sk_c15', R]]); }
    if (K.cyKeep < 2) { K.cyKeep = 2; subCp('lz'); }
    fl.pad({ id: 'lz', x: LZ.x, y: LZ.y, z: LZ.z, r: 16, need: 'hover', hold: 2, tag: 'lz' });
    objective('sk_o_hills', [{ t: tx('sk_o_gardL', { n: 0 }), done: true }, { t: tx('sk_o_lzL') }], [LZ.x, LZ.y, LZ.z], 16);
    let near = false;
    while (!K.flags.pad_lz) { const s = fl.state(); if (!near && s && hyp(s.x - LZ.x, s.z - LZ.z) < 200) { near = true; tip('hover', 12); } yield; }
    tip(null); fl.freeze(true);
    objective('sk_o_hills', [{ t: tx('sk_o_dropL') }], null);
    talk([['yoav', 'sk_c16'], ['nehorai', 'sk_c17']]);
    fl.drop(GROUND4.slice(), { to: [LZ.x, LZ.y, LZ.z] }); K.aboard = ['ido', 'hadar'];
    yield* until(() => K.flags.dropped);
    K.dropped = GROUND4.slice(); for (const id of GROUND4) { const g = rigOf(id).group; K.standing[id] = { x: g.position.x, y: g.position.y, z: g.position.z, h: g.rotation.y, pose: id === 'dolev' ? 'wave' : id === 'yoav' ? 'point' : 'rifle', face: [-700, -2580] }; }
    fl.freeze(false); fl.objective(null);
    const dropFilm = yield* film('drop', 9, filmDrop, [['yoav', 'sk_c18'], ['ido', 'sk_c19'], ['dolev', 'sk_c20'], ['nehorai', 'sk_c21'], ['sunny', 'sk_c22', R]], { hold: 10, last: true });
    if (!dropFilm) yield* quiet(10);
    finish({ dropped: K.dropped.slice(), jobs: K.jobOrder.slice() });
  };
  function filmDrop(k, cam) {
    // low on the ground beside the four (their mean spot), looking up past them at NESHER as she climbs out
    const P = heliP(), e = easeIO(k), W = K.world; let mx = 0, mz = 0, my = 0, n = 0;
    for (const id of GROUND4) { const st = K.standing[id]; if (st) { mx += st.x; my += st.y; mz += st.z; n++; } }
    if (n) { mx /= n; my /= n; mz /= n; } else { mx = LZ.x; mz = LZ.z; my = W.ground(LZ.x, LZ.z); }
    const cx = mx + 13 - 5 * e, cz = mz + 11 - 3 * e, cy = Math.max(W.ground(cx, cz), my) + 1.7 + 1.4 * e;
    camSet(cam, [cx, cy, cz], [lerp(mx, P[0], e * 0.55), lerp(my + 1.4, P[1] + 2, e * 0.75), lerp(mz, P[2], e * 0.55)], lerp(48, 58, e));
    // NESHER climbs away over the four
    if (k > 0.35) { const fl = F(), s = fl.state(); if (s && !K.flags.climbOut) { K.flags.climbOut = true; fl.autopilot({ path: [[LZ.x + 80, LZ.y + 120, LZ.z + 160]], speed: 16 }); } }
  }

  /* ================================================================================================================
     the POD (lift / escape): our own HLAKit POD hangs under NESHER; the map's POD (THE ORCHID's lift) is hidden while
     the segment runs and shown again on close. Its hp carries from 'lift' into 'escape' (LAST_POD, or opts.podHp).
     ================================================================================================================ */
  const POD_MASS = 3200, POD_S = 2.4, HANG = 2.6, CAB = 18, ESC_LEN = 12;
  let LAST_POD = 1;
  const PA = { pa: true };
  const GHv = () => (window.HLA && window.HLA.LM && window.HLA.LM.greenhouse) || { x: -700, y: 310, z: -2580, w: 30, d: 18, ridge: 9 };
  const STRAIN_Y = () => GHv().y + POD_S + HANG + CAB - 0.5;                 // NESHER's height with the cable taut over the POD on the floor
  function podReady() {
    if (K.pod) return K.pod; const kit = window.HLAKit;
    // hide the map's POD (the greenhouse lift's); close() shows it again
    try { const mp = window.HLA.orchidRoof(true), g = mp && (mp.group || mp); if (g && g.isObject3D) { const v = g.visible; g.visible = false; K.closers.push(() => { g.visible = v; }); } } catch (e) {}
    let pod = null; try { pod = kit && kit.prop ? kit.prop('pod') : null; } catch (e) { pod = null; }
    if (!pod || !pod.group) { const T = K.H.T, g = new T.Group(), m = new T.Mesh(new T.BoxGeometry(2.4, 2.4, 2.4), new T.MeshStandardMaterial({ color: 0x30343a, metalness: 0.8, roughness: 0.4 })); m.position.y = 1.2; g.add(m); g.userData.pod = { size: 2.4 }; K.disp.push(m.geometry, m.material); pod = { group: g, rings: [], setOpen() {}, setDamage() {}, setLit() {}, size: 2.4 }; }
    try { pod.setLit && pod.setLit(true); pod.setOpen && pod.setOpen(0); } catch (e) {}
    pod.group.name = 'sk-pod'; pod.group.traverse(o => { if (o.isMesh) { const m = o.material; o.castShadow = !(m && (m.transparent || m.isMeshBasicMaterial)); } });   // the frame and the door leaf cast; the glass, the LED strips and the cracks do not (they drew solid shadows: 3 shadow calls on every tier)
    K.world.scene.add(pod.group); K.props.push(pod.group); K.pod = pod; return pod;
  }
  const podP = () => { const g = K.pod.group.position; return [g.x, g.y, g.z]; };
  // the vehicles lift / escape spawn: on med / low lodTick draws them far off as instances of HLAKit.vehicleLOD (as the airwar's)
  const veh = e => { if (e && K) (K.ents.veh || (K.ents.veh = [])).push(e); return e; };
  // a flare buys a launcher more quiet than HFly's 2.5 s: the tips teach "flares when they lock on", and two trucks
  // relocking every 5.7 s ate the 3 flares (+1 per 9 s) in half a minute (QA hand, airwar); 7 s + the 3.2 s lock > 9 s
  function flareCd(id) { if (!K || id === undefined) return; for (const k in K.ents) { const L = K.ents[k]; if (!Array.isArray(L)) continue; for (const e of L) if (e && e.id === id) { e.lockCd = Math.max(e.lockCd || 0, 7); return; } } }
  function podHpSet(hp) { try { const S = F().debug(); if (S && S.sl) { S.sl.hp = hp; S.stats.podHp = hp; } K.pod.setDamage && K.pod.setDamage(1 - hp); } catch (e) {} }
  // the four ride on the POD's roof (children of its group: they swing with it)
  const RIDE = { yoav: [-0.55, -0.5, 'rifleCrouch', 0.4], gefen: [0.55, -0.55, 'cower', -2.6], nehorai: [0.5, 0.55, 'rifleCrouch', 2.4], dolev: [-0.5, 0.5, 'wave', -0.9] };
  function riders(on) {
    K.riders = on ? {} : null; if (!on) return;
    for (const id of GROUND4) { const r = rigOf(id), g = r.group, d = RIDE[id]; if (g.parent) g.parent.remove(g); K.pod.group.add(g); g.position.set(d[0], POD_S + 0.02, d[1]); g.rotation.set(0, d[3], 0); g.scale.setScalar(1); g.visible = true; K.riders[id] = { pose: d[2] }; }
  }
  function riderTick() {
    if (!K.riders) return; const L = F().sling, strain = L ? L.strain : 0;
    for (const id in K.riders) { const r = rigOf(id), s = K.riders[id]; let pose = s.pose; if (K.cp === 'strain' && id === 'dolev') pose = strain > 0.5 ? 'cower' : 'wave'; if (K.cp === 'free' && id !== 'gefen') pose = id === 'dolev' ? 'cheer' : 'point';
      try { r.setPose(pose, K.time + id.length * 0.41, 1); } catch (e) { try { r.setPose('idle', K.time, 1); } catch (er) {} } }
  }
  // the greenhouse dressed for the night: orchid benches, purple grow bars, four floor clamps round the POD, the vault light
  function ghDress() {
    if (K.gh) return; const kit = window.HLAKit, T = K.H.T, gh = GHv(); if (!kit || !kit.geo) return;
    const g = kit.geo(), x0 = gh.x - gh.w / 2 + 1.2, x1 = gh.x + gh.w / 2 - 1.2, y = gh.y;
    // benches along both long walls, orchids in pots
    for (const sz of [-1, 1]) { const z = gh.z + sz * (gh.d / 2 - 1.5);
      g.col('#3a3d40').rm(0.6, 0.6); for (let x = x0; x <= x1 + 0.01; x += 3.4) { g.box(x, y, z - 0.6, 0.06, 0.82, 0.06).box(x, y, z + 0.6, 0.06, 0.82, 0.06); }
      g.col('#5a4a38').rm(0.8, 0).box((x0 + x1) / 2, y + 0.82, z, x1 - x0 + 0.4, 0.06, 1.5);
      for (let i = 0; i < 18; i++) { const x = x0 + 0.5 + i * (x1 - x0 - 1) / 17, zz = z + ((i % 2) ? 0.35 : -0.35);
        g.col('#2b2622').rm(0.9, 0).cyl(x, y + 0.88, zz, 0.11, 0.08, 0.2, 6);
        g.col('#3e6a34').rm(0.7, 0).box(x, y + 1.08, zz, 0.02, 0.34, 0.02).box(x + 0.06, y + 1.08, zz, 0.14, 0.02, 0.05);
        g.col(['#f3c6e8', '#ffffff', '#c86ad8', '#f0e070'][i % 4]).rm(0.6, 0, 0.25).box(x, y + 1.42, zz, 0.16, 0.08, 0.1).box(x + 0.04, y + 1.32, zz + 0.03, 0.12, 0.07, 0.08); } }
    // the purple grow bars under the eaves
    g.col('#c070ff').rm(0.4, 0, 3.2); for (const sz of [-1, 1]) for (let x = x0 + 1; x <= x1 - 1; x += 4.2) g.box(x, y + 4.3, gh.z + sz * (gh.d / 2 - 1.5), 2.4, 0.05, 0.12);
    // the vault floor: a cyan ring of light round the lift plate, hazard stripes
    g.col('#38e0ff').rm(0.4, 0, 1.6); for (const [a, b, w, d] of [[0, -3.3, 6.8, 0.12], [0, 3.3, 6.8, 0.12], [-3.3, 0, 0.12, 6.8], [3.3, 0, 0.12, 6.8]]) g.box(gh.x + a, y + 0.01, gh.z + b, w, 0.02, d);
    g.col('#e8b21a').rm(0.7, 0.1); for (let i = 0; i < 8; i++) g.box(gh.x - 3.6 + i * 1.03, y + 0.005, gh.z - 3.7, 0.5, 0.012, 0.3).box(gh.x - 3.6 + i * 1.03, y + 0.005, gh.z + 3.7, 0.5, 0.012, 0.3);
    const m = kit.mesh(g, 'paint'); m.name = 'sk-gh'; m.receiveShadow = true; m.userData.rlSkip = true; K.world.scene.add(m); K.props.push(m); K.disp.push(m.geometry);
    // the four clamps (bases in one mesh, each jaw its own: they snap open one by one)
    const cb = kit.geo(); cb.col('#24272c').rm(0.5, 0.8); const C4 = [[0, -1.75, 0], [1.75, 0, PI / 2], [0, 1.75, PI], [-1.75, 0, -PI / 2]];
    for (const c of C4) cb.push().tr(gh.x + c[0], y, gh.z + c[1]).ry(c[2]).box(0, 0, 0, 1.3, 0.45, 0.7).col('#e8b21a').rm(0.6, 0.2).box(0, 0.45, -0.2, 1.3, 0.04, 0.1).col('#24272c').rm(0.5, 0.8).pop();
    const bm = kit.mesh(cb, 'paint'); bm.userData.rlSkip = true; K.world.scene.add(bm); K.props.push(bm); K.disp.push(bm.geometry);
    const jawMat = new T.MeshStandardMaterial({ color: 0x3a4048, metalness: 0.85, roughness: 0.35, emissive: new T.Color(0x2aa8ff), emissiveIntensity: 0.0 }); K.disp.push(jawMat);
    const jg = kit.geo(); jg.col('#ffffff').box(0, 0, -0.1, 1.0, 0.18, 0.5).box(0, 0.18, 0.12, 1.0, 0.6, 0.14); const jgeo = kit.mesh(jg, 'paint').geometry; K.disp.push(jgeo);
    const jaws = C4.map(c => { const j = new T.Mesh(jgeo, jawMat); j.position.set(gh.x + c[0] * 0.86, y + 0.45, gh.z + c[1] * 0.86); j.rotation.y = c[2]; j.userData.rlSkip = true; j.castShadow = true; K.world.scene.add(j); K.props.push(j); return j; });
    // the club's two searchlights sweep the sky (additive cones)
    const cg = new T.CylinderGeometry(6.5, 0.35, 170, 16, 1, true); cg.translate(0, 85, 0);   // narrow at the lamp, wide in the sky
    { const pos = cg.attributes.position, col = new Float32Array(pos.count * 3); for (let i = 0; i < pos.count; i++) { const f = Math.pow(1 - pos.getY(i) / 170, 1.8); col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = f; } cg.setAttribute('color', new T.BufferAttribute(col, 3)); }   // the beam fades along its length
    const cm = new T.MeshBasicMaterial({ color: 0xbfd8ff, vertexColors: true, transparent: true, opacity: 0.055, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false }); K.disp.push(cg, cm);
    const beams = [[gh.x - 34, gh.y + 11.5, gh.z + 50], [gh.x + 30, gh.y + 8.5, gh.z + 22]].map(p => { const b = new T.Mesh(cg, cm); b.position.set(p[0], p[1], p[2]); b.userData.rlSkip = true; b.renderOrder = 6; K.world.scene.add(b); K.props.push(b); return b; });
    // the grow-light haze that fills the glasshouse (one additive volume) and, on high, a violet lamp that lights the POD from below the eaves
    const hz = new T.BoxGeometry(gh.w - 1.2, 5.2, gh.d - 1.2); hz.translate(gh.x, y + 2.6, gh.z);
    const hm = new T.MeshBasicMaterial({ color: 0x7a3aa8, transparent: true, opacity: 0.16, blending: T.AdditiveBlending, depthWrite: false, fog: false }); K.disp.push(hz, hm);
    const haze = new T.Mesh(hz, hm); haze.userData.rlSkip = true; haze.renderOrder = 5; K.world.scene.add(haze); K.props.push(haze);
    if (K.q === 'high') { const L = new T.PointLight(0xc58aff, 2.2, 26, 2); L.position.set(gh.x + 3, y + 4.2, gh.z + 2); K.world.scene.add(L); K.props.push(L); }
    K.gh = { jaws, jawMat, beams, open: 0 };
  }
  // the clamps: n jaws snapped open (0..4), the magnet's glow on the closed ones
  function clamps(n) { if (!K.gh) return; K.gh.open = n; K.gh.jaws.forEach((j, i) => { const op = i < n; j.rotation.x = op ? -1.1 : 0; j.position.y = GHv().y + (op ? 0.62 : 0.45); }); }
  function snap(i) {
    const gh = GHv(), fx = F().debug() && F().debug().fx, c = [[0, -1.6], [1.6, 0], [0, 1.6], [-1.6, 0]][i % 4];
    clamps(i + 1); sfx('vaultClamp', { x: gh.x + c[0], y: gh.y + 0.6, z: gh.z + c[1], open: true }); sfx('metalGroan', { x: gh.x, y: gh.y + 1, z: gh.z });
    if (fx) { fx.burst('spark', gh.x + c[0], gh.y + 0.7, gh.z + c[1], { n: 26, speed: 9, life: 0.7, size: 0.35 }); fx.flash(gh.x + c[0], gh.y + 1, gh.z + c[1], { color: '#9fd8ff', power: 1.4, life: 0.12 }); }
    try { F().debug().cam.trauma = Math.min(1, (F().debug().cam.trauma || 0) + 0.35); } catch (e) {}
  }
  function ghTick(dt) {
    const G = K.gh; if (!G) return; G.t = (G.t || 0) + dt;
    G.beams.forEach((b, i) => { b.rotation.order = 'YXZ'; b.rotation.set(0.45 + 0.25 * Math.sin(G.t * 0.37 + i * 2), G.t * (i ? -0.21 : 0.17) + i * 1.7, 0); });
    const mag = K.lift && K.lift.magnet === 'on'; G.jawMat.emissiveIntensity = mag ? 1.2 + 0.8 * Math.sin(G.t * 22) : 0.08;
  }

  /* ================================================================================================================
     'lift' — step 10: 23:40, THE ORCHID. The roof is open, the cable is on, the floor clamps hold the POD. Ido holds the
     hover in the ring while the winch strains; the POD tears free, swings, the four ride up on it and climb in.
     ================================================================================================================ */
  const LI = {
    preset: 'night', cps: ['strain', 'free'],
    at: { strain: { x: -700, y: 332.5, z: -2580, h: 0 }, free: { x: -700, y: 345, z: -2580, h: 0 } },
    time: { strain: 'night', free: 'night' },
    run: {},
    reset(cp, how) {
      const fl = F(), gh = GHv(); podReady(); ghDress();
      if (K.dd) ddFree();
      crewSet(['ido', 'hadar'], 'hadar'); riders(true);
      const hp0 = how === 'retry' ? Math.max(0.45, K.podAt || 1) : (typeof K.o.podHp === 'number' ? clamp(K.o.podHp, 0.45, 1) : 1);
      if (cp === 'strain') { clamps(0); K.pod.group.position.set(gh.x, gh.y, gh.z); K.pod.group.rotation.set(0, 0, 0); fl.sling.attach(K.pod.group, { pinned: true, len: CAB, mass: POD_MASS, hp: hp0 }); }
      else { clamps(4); fl.sling.attach(K.pod.group, { instant: true, len: 14, mass: POD_MASS, hp: hp0 }); }
      podHpSet(hp0);
    },
    tick(dt) { riderTick(); ghTick(dt); liftTick(dt); },
    onEv: podEv,
  };
  SEGS.lift = LI;
  // the strain: what comes for them while the winch pulls (by its progress)
  function liftTick(dt) {
    const fl = F(), Lf = K.lift; if (!Lf || K.cp !== 'strain' || K.failed || K.film || !K.hv) return; const k = K.hv.k;
    if (Lf.magnet === 'on') { if (K.hv.t > K.hv.hold * 0.5) K.hv.t = K.hv.hold * 0.5; if (fl.count('magnet') === 0) { Lf.magnet = 'off'; K.winchKeep = Math.max(K.winchKeep || 0, 0.5); subCp('magnet'); talk([['dolev', 'sk_m5'], ['yoav', 'sk_m6', R]], { clear: true }); K.objKey = ''; } }
    if (Lf.magnet === 'wait' && k >= 0.42) { Lf.magnet = 'rolling'; const gy = K.world.ground(-600, -2655), cy = K.world.ground(-676, -2628);
      K.ents.magnet = veh(fl.ground({ kind: 'car', vehicle: 'truck', faction: 'gardener', tag: 'magnet', hp: 300, speed: 9, path: [[-575, gy, -2660], [-630, K.world.ground(-630, -2640), -2640], [-676, cy, -2628]] })); }
    if (Lf.magnet === 'rolling' && k >= 0.49) { Lf.magnet = 'on'; if (K.ents.magnet) K.ents.magnet.prio = true; sfx('metalGroan', { x: GHv().x, y: GHv().y, z: GHv().z }); talk([['gardener', 'sk_m1', R], ['yoav', 'sk_m2', R], ['sunny', 'sk_m3', R], ['hadar', 'sk_m4'], ['sunny', 'sk_m7', R]], { clear: true }); K.objKey = ''; if (!K.flags.seatUsed) tip('seat', 12); }
    if (!Lf.heli && k >= 0.3) { Lf.heli = true; fl.air({ kind: 'gardener', at: { x: -380, y: 420, z: -2700, h: -PI / 2 }, ai: 'hunt', hp: 380, tag: 'lg', faction: 'gardener' }); talk([['sunny', 'sk_h1', R], ['ido', 'sk_h2'], ['hadar', 'sk_h3']]); }
    if (!Lf.suv2 && k >= 0.18) { Lf.suv2 = true; liftSuvs(1); }
    for (const [i, at] of [[0, 0.25], [1, 0.62], [2, 0.86]]) if (Lf.snaps === i && k >= at) { Lf.snaps = i + 1; snap(i); if ((K.winchKeep || 0) < at) { K.winchKeep = at; subCp('clamp' + (i + 1)); } talk([['yoav', 'sk_s' + (i + 1), R]].concat(i === 0 ? [['dolev', 'sk_s4']] : []), {}); }
    // the winch bar and the objective
    Lf.objT = (Lf.objT || 0) - dt; if (Lf.objT <= 0) { Lf.objT = 0.25; const p = Math.round(k * 100);
      const ls = [{ t: tx('sk_o_strainL') }, { t: tx('sk_o_winch', { p }) + (Lf.magnet === 'on' ? ' · ' + tx('sk_o_stuck') : '') }]; if (Lf.magnet === 'on') ls.push({ t: tx('sk_o_magnetL'), cur: true });
      const key = JSON.stringify(ls); if (key !== K.objKey) { K.objKey = key; const m = Lf.magnet === 'on' && K.ents.magnet && K.ents.magnet.alive ? [K.ents.magnet.x, K.ents.magnet.y + 4, K.ents.magnet.z] : null; objective('sk_o_strain', ls, m, 10); }
      // a lesson that is not done yet (the hover at the start, the seat when the magnet bites) keeps its lines, the winch bar under them
      if (ui.$ && K.tipName && K.les && K.les.name === K.tipName && !K.les.done) ui.tip(TIPS[K.tipName](), 1e9, k);
      else if (ui.$ && (ui.$.tipT <= 0 || ui.$.tipT > 1e8)) { K.tipName = null; ui.tip([['', tx(Lf.magnet === 'on' ? 'sk_t_magnet' : 'sk_t_winch')]], 1e9, k); } }
    if (!talking() && K.time - K.lastLineT > 13) { const l = LIFT_BANTER[(K.flags.bant = ((K.flags.bant || 0) + 1)) % LIFT_BANTER.length]; talk([l]); }
  }
  const LIFT_BANTER = [['dolev', 'sk_lb1'], ['nehorai', 'sk_lb2'], ['gefen', 'sk_lb3'], ['director', 'sk_lb5', PA], ['yoav', 'sk_lb4', R], ['hadar', 'sk_lb6'], ['gefen', 'sk_r8'], ['nehorai', 'sk_r9'], ['gefen', 'sk_r10']];
  function liftSuvs(wave) {
    const fl = F(), W = K.world, n = K.q === 'low' ? 1 : 2, list = [];
    for (let i = 0; i < n; i++) { const z0 = -2650 + i * 14 + wave * 6, pts = [[-900, z0 - 10], [-835, z0], [-770, z0 + 8], [-728, -2628 + i * 8]].map(p => [p[0], W.ground(p[0], p[1]), p[1]]);
      list.push(veh(fl.ground({ kind: 'car', vehicle: 'suv', faction: 'gardener', tag: 'lsuv', hp: 170, speed: 11, path: pts }))); }
    K.ents.lsuv = (K.ents.lsuv || []).concat(list);
  }
  LI.run.strain = function* (how) {
    const fl = F(), gh = GHv(); diff('pull'); music('la_orchid', 2); K.podAt = fl.sling.hp;
    K.lift = { snaps: 0, magnet: 'wait', heli: false, suv2: false };
    // the Gardeners: a squad on the club roof, one in the motor court, two SUVs up the west hillside
    fl.ground({ kind: 'squad', at: { x: gh.x - 8, z: gh.z + 46 }, n: K.q === 'low' ? 2 : 3, faction: 'gardener', tag: 'lsq' });
    fl.ground({ kind: 'squad', at: { x: gh.x + 14, z: gh.z - 46 }, n: K.q === 'low' ? 2 : 3, faction: 'gardener', tag: 'lsq' });
    liftSuvs(0);
    if (how !== 'retry') card('sk_liCard', 'sk_liCardSub', 4);
    yield* film('roof', 12, filmRoof, [['director', 'sk_r1', PA], ['dolev', 'sk_r2'], ['director', 'sk_r3', PA], ['yoav', 'sk_r4', R], ['ido', 'sk_r5']]);
    // (g5) the ring is wider on the easier levels (the hold pauses near it there), and a retry keeps the winch at the last clamp that
    // snapped (25 / 62 / 86 %) or at 50 % once the magnet truck is down: the clamps stay open, the truck does not come back
    const lvl = window.HFly && HFly.level, wk = how === 'retry' || K.resumed ? (K.winchKeep || 0) : 0; K.winchKeep = wk; K.resumed = false;
    K.hv = fl.hoverTask({ x: gh.x, y: STRAIN_Y() + 3, z: gh.z, r: lvl === 'relaxed' ? 11 : lvl === 'normal' ? 9.5 : 8, hold: 36, tag: 'strain' }); dimRing(K.hv);
    if (wk > 0) { K.hv.t = K.hv.hold * wk; K.hv.k = wk; const sn = [0.25, 0.62, 0.86].filter(a => a <= wk + 1e-6).length; K.lift.snaps = sn; clamps(sn); if (wk >= 0.5) K.lift.magnet = 'done'; }
    fl.autopilot({ path: [[gh.x, STRAIN_Y() + 1.5, gh.z]], loop: true, speed: 6 });   // the gunner seat: Ido holds the hover, the player shoots
    tip('hover', 9); talk([['sunny', 'sk_r6', R], ['hadar', 'sk_r7']]);
    yield* until(() => K.flags.hover_strain);
    // the last clamp: it tears free
    tip(null); ui.tip(null); fl.objective(null); K.lift.magnet = 'done'; fl.autopilot(null);
    snap(3); fl.sling.unpin(); sfx('metalGroan', { x: gh.x, y: gh.y + 2, z: gh.z }); K.podAt = fl.sling.hp;
    emitEv({ type: 'podFree' });
    yield* film('tear', 6.5, filmTear, [['yoav', 'sk_t1', R], ['dolev', 'sk_t2', R], ['director', 'sk_t3', PA]]);
    const S = fl.debug(); if (S && !K.flags.liftNudged) { K.flags.liftNudged = true; S.holdReset = false; S.altHold = Math.max(S.altHold, STRAIN_Y() + 7); }
    goCp('free', 'next');
  };
  LI.run.free = function* (how) {
    const fl = F(), gh = GHv(); diff('pull'); music('la_heist', 2); K.podAt = fl.sling.hp;
    try { const S = fl.debug(); if (S && S.sl) S.sl.lenT = 14; } catch (e) {}
    if (how !== 'next') { /* a retry here: the POD already hangs */ }
    // a launcher SUV rolls into the motor court, a second Gardener helicopter comes round the ridge
    const cy = K.world.ground(-690, -2632);
    veh(fl.ground({ kind: 'launcher', vehicle: 'suv', faction: 'gardener', tag: 'lfree', hp: 260, at: { x: -690, y: cy, z: -2632, h: PI / 2 } }));
    fl.air({ kind: 'gardener', at: { x: -1000, y: 430, z: -2450, h: PI / 2 }, ai: 'hunt', hp: 380, tag: 'lg', faction: 'gardener' });
    const ring = { x: gh.x + 30, y: STRAIN_Y() + 64, z: gh.z - 22 };
    fl.hoverTask({ x: ring.x, y: ring.y, z: ring.z, r: 12, hold: 3, tag: 'up' }); fl.autopilot({ path: [[ring.x, ring.y - 1.5, ring.z]], loop: true, speed: 12 });
    objective('sk_o_free', [{ t: tx('sk_o_freeL') }], [ring.x, ring.y, ring.z], 12);
    tip('climb', 8); talk([['sunny', 'sk_f1', R], ['ido', 'sk_f2'], ['gefen', 'sk_f3', R]]);
    let lockSaid = false, heliSaid = false;
    while (!K.flags.hover_up) {
      if (!lockSaid && K.flags.lock) { lockSaid = true; tip('flare', 8); talk([['sunny', 'sk_f4', R]], { clear: true }); }
      if (!heliSaid && fl.count('lg') > 0) { const s = fl.state(), e = fl.debug().air.find(a => a.alive && a.tag === 'lg'); if (s && e && hyp(e.x - s.x, e.z - s.z) < 600) { heliSaid = true; talk([['hadar', 'sk_f5']]); } }
      yield;
    }
    // the four climb the cable into the cabin (a short scripted shot)
    tip(null); fl.autopilot(null); fl.objective(null); objective('sk_o_free', [{ t: tx('sk_o_boardL') }], null);
    K.flags.boarded = false; const pp = podP(), top = [pp[0], pp[1] + POD_S, pp[2]];
    for (const id of GROUND4) { const g = rigOf(id).group; g.updateMatrixWorld(true); }
    fl.board(GROUND4.map(id => ({ id, rig: rigOf(id) })), { from: top }); K.riders = null;
    yield* film('board', 8, filmBoard, [['yoav', 'sk_bo1'], ['dolev', 'sk_bo2'], ['hadar', 'sk_bo4'], ['nehorai', 'sk_bo3'], ['gefen', 'sk_bo5']]);
    if (!K.flags.boarded) { fl.freeze(true); yield* until(() => K.flags.boarded); fl.freeze(false); }
    K.aboard = IDS.slice(); fl.objective(null);
    talk([['ido', 'sk_e1'], ['dolev', 'sk_e2'], ['nehorai', 'sk_e3'], ['gefen', 'sk_e4'], ['yoav', 'sk_e5']]);
    yield* quiet(14);
    LAST_POD = fl.sling.hp;
    finish({ podHp: +fl.sling.hp.toFixed(3), aboard: K.aboard.slice() });
  };
  // a hover ring round NESHER herself: thinner and dimmer than HFly's (its glow hid her)
  function dimRing(h) {
    if (!h || !h.ring) return; const T = K.H.T;
    for (const m of [h.ring, h.ring2]) { if (!m) continue; const mat = new T.MeshBasicMaterial({ color: 0xd8fff0, transparent: true, opacity: 0.2, depthWrite: false, fog: false }); K.disp.push(mat); m.material = mat; }
  }
  function filmRoof(k, cam) {
    const P = heliP(), g = GHv();
    if (k < 0.5) { const e = k / 0.5, up = sstep(0.25, 0.95, e); camSet(cam, [g.x + 10.5 - 2.5 * e, g.y + 1.3 + 0.5 * e, g.z + 4.6], [lerp(g.x, P[0], up), lerp(g.y + 2.2, P[1] + 1, up), lerp(g.z, P[2], up)], lerp(52, 46, e)); }
    else { const e = (k - 0.5) / 0.5, a = -2.25 + 0.45 * e; camSet(cam, [g.x + Math.sin(a) * (86 - 14 * e), g.y + 34 - 8 * e, g.z + Math.cos(a) * (86 - 14 * e)], [g.x, g.y + 11, g.z], lerp(36, 31, e)); }
  }
  function filmTear(k, cam) {
    const g = GHv(), P = heliP(), pp = podP();
    if (k < 0.4) { const e1 = k / 0.4; camSet(cam, [g.x + 4.2 + 0.8 * e1, g.y + 0.55 + 0.3 * e1, g.z - 4.4], [pp[0], pp[1] + 1.1, pp[2]], 58); }
    else { const e2 = easeIO((k - 0.4) / 0.6); camSet(cam, [g.x - 17 - 5 * e2, pp[1] + 9 + 9 * e2, g.z - 15 - 5 * e2], [pp[0], lerp(pp[1] + 2, (pp[1] + P[1]) * 0.5, e2), pp[2]], lerp(52, 58, e2)); }   // from above the glass (the club stands on the other side)
    const S = F().debug(); if (S) { S.holdReset = false; S.altHold = STRAIN_Y() + 7 * sstep(0.1, 0.85, k); }
  }
  // a: low on the POD's roof, the four starting up the cable; b: wide, the whole climb from the POD to the door
  function filmBoard(k, cam) {
    const P = heliP(), pp = podP(), mid = [(P[0] + pp[0]) / 2, (P[1] + pp[1]) / 2, (P[2] + pp[2]) / 2];
    if (k < 0.45) { const e = k / 0.45, a = P[3] + 0.9 + 0.3 * e; camSet(cam, [pp[0] + Math.sin(a) * 10, pp[1] + 10 + 3 * e, pp[2] + Math.cos(a) * 10], [pp[0], pp[1] + 2.5 + 4 * e, pp[2]], 60); }   // above them, looking down: the climbers and the POD against the lit club (from below they floated in a black sky)
    else { const e = easeIO((k - 0.45) / 0.55), a = P[3] + 1.4 + 0.5 * e, up = [lerp(pp[0], P[0], 0.45), lerp(pp[1], P[1], 0.45), lerp(pp[2], P[2], 0.45)];   // level with NESHER, aside: NESHER, the cable, the climbers and the POD against the lit club below (a dark sky hid them)
      camSet(cam, [up[0] + Math.sin(a) * (26 + 2 * e), P[1] + 1 + 2 * e, up[2] + Math.cos(a) * (26 + 2 * e)], [up[0], up[1] - 1, up[2]], 58); }
  }

  /* ================================================================================================================
     'escape' — step 11: midnight, the POD hanging: down the canyon, between the towers, along THE WASH, to the port; the
     Director's black gunship; the set-down on GOLDEN PELICAN's deck.
     ================================================================================================================ */
  const ROUTE = {
    // each ring sits 26+ m over the highest top within 14 m of the leg into it (s_route2 probe): a straight dive at it keeps the POD clear
    // (the canyon's first ring is 39 m over the club's roofs, 321 m, under the leg into it: at 349 a first-timer who dropped to
    // the ring's height at once swung the POD into those roofs, 100 -> 59 % before the first ring; QA hand)
    canyon: [[-705, 360, -2455], [-718, 330, -2385], [-726, 232, -2310], [-728, 184, -2235], [-715, 165, -2160], [-680, 135, -2080], [-620, 90, -1990], [-550, 82, -1890]],
    towers: [[-430, 72, -1620], [-330, 80, -1400], [-240, 108, -1180], [-150, 106, -950], [-80, 84, -770], [-21, 78, -600], [-21, 78, -409], [-9, 78, -215], [-22, 78, -13], [-22, 80, 288]],
    wash: [[-22, 88, 450], [150, 78, 490], [450, 55, 490], [690, 40, 540], [668, 38, 900], [645, 36, 1300], [610, 36, 1700], [560, 36, 2100], [520, 36, 2500]],
    port: [[470, 36, 2750]],
  };
  const DECK = { x: 420, y: 14, z: 3200, r: 9 };
  const ES = {
    preset: 'night', cps: ['canyon', 'towers', 'wash', 'port'], heal: 0.6,
    at: { canyon: { x: -670, y: 396, z: -2602, h: -0.23 }, towers: { x: -560, y: 84, z: -1905, h: 0.42 }, wash: { x: -22, y: 80, z: 300, h: 0 }, port: { x: 525, y: 40, z: 2440, h: -0.15 } },
    time: { canyon: 'night', towers: 'night', wash: 'night', port: 'night' },
    run: {},
    reset(cp, how) {
      const fl = F(); podReady(); if (K.dd) ddFree(); K.riders = null; if (how !== 'retry') K.dirBeaten = false; K.dir = null; K.salvo = null; K.relT = null;
      crewSet(IDS.slice(), 'hadar');
      const hp0 = how === 'retry' ? Math.max(0.45, K.podAt || 1) : (typeof K.o.podHp === 'number' ? clamp(K.o.podHp, 0.5, 1) : clamp(LAST_POD, 0.5, 1));
      fl.sling.attach(K.pod.group, { instant: true, len: ESC_LEN, mass: POD_MASS, hp: hp0 }); podHpSet(hp0);
      for (const s of K.skirm) { try { s.stop(); } catch (e) {} } K.skirm.length = 0;
      deckMark(false);
    },
    tick(dt) { escTick(dt); },
    onEv: podEv,
  };
  SEGS.escape = ES;
  // gates along a list of [x, y, z]: each faces along the route
  function routeGates(list, set) {
    const fl = F();
    list.forEach((g, i) => { const a = list[i - 1], b = list[i + 1]; let h = 0; if (b) h = Math.atan2(b[0] - g[0], b[2] - g[2]); if (a) { const ha = Math.atan2(g[0] - a[0], g[2] - a[2]); h = b ? ha + wrap(h - ha) / 2 : ha; }
      K.gates.push(fl.gate({ x: g[0], y: g[1], z: g[2], h, r: 15, set, tag: set + i })); });
    return list.length;
  }
  function escObj(title, list, extra) {
    const n = list.length, g = Math.min(n, K.flags.gates || 0), ls = [];
    if (n) ls.push({ t: tx('sk_o_ringsL', { a: g, b: n }), done: g >= n });
    for (const l of extra || []) ls.push(l);
    ls.push({ t: tx('sk_o_podL', { p: Math.round(sat(F().sling.hp) * 100) }) });
    const at = g < n ? list[g] : (extra && extra.mark) || null; const key = JSON.stringify(ls) + (at ? at.join(',') : '');
    if (key !== K.objKey) { K.objKey = key; objective(title, ls, at, 15); }
  }
  function* gatesRun(title, list, set, onGate, how) {
    K.gates = []; routeGates(list, set); let seen = -1; const fl = F();
    // a retry resumes the leg at the ring that was missed, or at the leg's fight when every ring was flown (QA: a crash in
    // the towers' escort fight sent a first-timer back through ten rings with the POD): NESHER and the POD wait in the
    // last ring flown, nose on the next; what the rings flown had brought (squads, escorts) comes back without the lines
    const L = K.legKeep, keep = how === 'retry' && L && L.cp === K.cp ? Math.min(list.length, L.n) : 0; K.legKeep = keep ? { cp: K.cp, n: keep } : null;
    if (keep > 0) {
      for (let i = 0; i < keep; i++) { const G = K.gates[i]; if (G) { G.passed = true; G.mesh.visible = false; } if (onGate) onGate(i, true); }
      K.flags.gates = keep; const a = list[keep - 1], b = list[keep], h = b ? Math.atan2(b[0] - a[0], b[2] - a[2]) : (K.gates[keep - 1] ? K.gates[keep - 1].h : 0);
      fl.teleport({ x: a[0], y: a[1], z: a[2], h }, { grounded: false });
    }
    while ((K.flags.gates || 0) < list.length) { const g = K.flags.gates || 0; if (g !== seen) { seen = g; if (onGate) onGate(g); const G = K.gates[g], h = G ? G.h : 0, p = list[g], nx = Math.sin(h), nz = Math.cos(h); fl.autopilot({ path: [[p[0] - nx * 30, p[1] - 1, p[2] - nz * 30], [p[0] + nx * 20, p[1] - 1, p[2] + nz * 20]], loop: true, speed: 26 }); }   // the gunner seat: Ido flies through the active ring (in front of it, then past it, again if he missed)
      K.objT2 = (K.objT2 || 0) - K.dt; if (K.objT2 <= 0) { K.objT2 = 0.3; escObj(title, list, K.extra); } yield; }
    fl.autopilot(null); escObj(title, list, K.extra);
  }
  const legResume = (cp, how) => how === 'retry' && !!K.legKeep && K.legKeep.cp === cp && K.legKeep.n > 0;   // a retry that resumes mid-leg skips the leg's opening lines
  // a fight that must be over before the next leg: the tagged helicopters
  function* clearAir(title, tag, key, list) {
    while (F().count(tag) > 0) { K.objT2 = (K.objT2 || 0) - K.dt; if (K.objT2 <= 0) { K.objT2 = 0.3; const n = F().count(tag); const e = F().debug().air.find(a => a.alive && a.tag === tag); escObj(title, list, Object.assign([{ t: tx(key, { n }) }], { mark: e ? [Math.round(e.x), Math.round(e.y), Math.round(e.z)] : null })); } yield; }
  }
  ES.run.canyon = function* (how) {
    const fl = F(), gh = GHv(); diff('pod'); music('la_chase', 1); K.podAt = fl.sling.hp; K.extra = null;
    // the Gardeners lift off the club after them
    for (const s of [-1, 1]) fl.air({ kind: 'gardener', at: { x: gh.x + 70 * s, y: gh.y + 40, z: gh.z + 60, h: 0 }, ai: 'hunt', hp: Math.round(360 * airK()), tag: 'gcy', faction: 'gardener' });
    if (how !== 'retry' && !(how === 'start' && K.o.titled)) card('sk_esCard', 'sk_esCardSub', 4);   // opts.titled: the story's own card named this already
    yield* film('escape', 10, filmEscape, [['sunny', 'sk_x1', R], ['ido', 'sk_x2'], ['director', 'sk_x3', R], ['dolev', 'sk_x4']]);
    if (!legResume('canyon', how)) { tip('sink', 8); talk([['sunny', 'sk_x5', R], ['hadar', 'sk_x6'], ['gardener', 'sk_x7', R], ['gefen', 'sk_x8']]); }
    yield* gatesRun('sk_o_canyon', ROUTE.canyon, 'cy', (g, quiet) => {
      if (g === 2) { const W = K.world; for (const p of [[-719, -1760], [-619, -1760]].slice(0, K.q === 'low' ? 1 : 2)) { const q = roadNear(p[0], p[1]); veh(fl.ground({ kind: 'launcher', vehicle: 'suv', faction: 'gardener', tag: 'lcy', hp: 240, at: { x: q[0], y: W.ground(q[0], q[1]), z: q[1], h: PI } })); }
        if (!quiet) { talk([['sunny', 'sk_x9', R]]); tip('flare', 8); } }
    }, how);
    yield* clearAir('sk_o_canyon', 'gcy', 'sk_o_gardL', []);
    talk([['hadar', 'sk_x10']], { clear: true });
    goCp('towers', 'next');
  };
  ES.run.towers = function* (how) {
    const fl = F(); diff('pod'); music('la_chase', 2); K.podAt = fl.sling.hp; K.extra = null;
    if (how !== 'retry') card('sk_twCard', 'sk_twCardSub', 4);
    // both gangs on the roofs along the corridor: Cobra nests up on the towers, Jackal squads on the low roofs; they come
    // up at the third ring (the corridor is 1-1.5 km off at the leg's start: they were draw calls and nothing else)
    const gangs = () => { const picked = [], nN = K.q === 'high' ? 5 : 3;
      for (const p of [[-80, -409], [42, -409], [-64, -215], [35, -211], [-68, -13], [27, -10], [35, 87]]) { if (picked.length >= nN) break; const r = roofNear(p[0], p[1], 45, 110, 300, picked, 60); if (r) { picked.push(r); fl.ground({ kind: 'nest', at: { x: r[0], z: r[2] }, faction: 'cobra', tag: 'tnest', hp: 160 }); } }
      const low = []; for (const p of [[-45, -520], [10, -300], [-50, 120]]) { if (low.length >= (K.q === 'low' ? 1 : 2)) break; const r = roofNear(p[0], p[1], 60, 12, 70, low.concat(picked), 50); if (r) { low.push(r); fl.ground({ kind: 'squad', at: { x: r[0], z: r[2] }, n: K.q === 'low' ? 3 : 4, faction: 'jackal', tag: 'tsq' }); } } };
    if (!legResume('towers', how)) talk([['sunny', 'sk_tw1', R], ['queen', 'sk_tw2', R], ['ido', 'sk_tw3'], ['queen', 'sk_tw4', R]]);
    yield* gatesRun('sk_o_towers', ROUTE.towers, 'tw', (g, quiet) => {
      if (g === 2) { gangs(); if (!quiet) talk([['yoav', 'sk_tw5'], ['nehorai', 'sk_tw6']]); }
      if (g === 4) { for (const s of [-1, 1]) fl.air({ kind: 'cobra2', at: { x: 260, y: 190, z: -60 + 90 * s, h: -PI / 2 }, ai: 'hunt', hp: Math.round(300 * airK()), tag: 'qwing', faction: 'cobra' }); if (!quiet) talk([['hadar', 'sk_tw7'], ['dolev', 'sk_tw8'], ['gefen', 'sk_tw9']], { clear: true }); }
    }, how);
    yield* clearAir('sk_o_towers', 'qwing', 'sk_o_cobL', []);
    talk([['sunny', 'sk_tw10', R]], { clear: true });
    goCp('wash', 'next');
  };
  function washSpawn(wave) {
    const fl = F(), W = K.world, wl = window.HLA.LM.wash, pts = [];
    // a path down the channel's bed from the gate the player is at
    for (let i = 0; i < wl.length; i++) if (wl[i][1] > (wave ? 1200 : 420)) pts.push([wl[i][0], -10, wl[i][1]]);
    const off = (p, o) => [p[0] + o, p[1], p[2]];
    const n = K.q === 'low' ? 1 : 2;
    for (let i = 0; i < n; i++) veh(fl.ground({ kind: 'technical', faction: 'jackal', tag: 'wtec', hp: 200, speed: 15 + i * 2, path: [off([wave ? 655 : 700, -10, wave ? 1150 - i * 18 : 380 - i * 18], i ? 7 : -7)].concat(pts.map(p => off(p, i ? 7 : -7))) }));
    if (!wave) {
      const picked = []; for (const p of [[740, 760], [600, 1150], [690, 1500], [540, 1950]]) { if (picked.length >= (K.q === 'low' ? 2 : 3)) break; const r = roofNear(p[0], p[1], 110, 4, 45, picked, 120); if (r) { picked.push(r); fl.ground({ kind: 'nest', at: { x: r[0], z: r[2] }, faction: 'jackal', tag: 'wnest', hp: 150 }); } }
      for (const p of [[720, 1260], [575, 2010]].slice(0, K.q === 'low' ? 1 : 2)) { const q = roadNear(p[0], p[1]); veh(fl.ground({ kind: 'launcher', vehicle: 'suv', faction: 'gardener', tag: 'wl', hp: 240, at: { x: q[0], y: W.ground(q[0], q[1]), z: q[1] } })); }
      for (const s of K.skirm) { try { s.stop(); } catch (e) {} } K.skirm.length = 0;
      for (const p of [[735, 1000], [600, 1640], [560, 2250]].slice(0, K.q === 'low' ? 1 : K.q === 'med' ? 2 : 3)) { const q = roadNear(p[0], p[1]); try { const sk = window.HLA.skirmish(q[0], q[1], { a: 'jackal', b: 'cobra', n: K.q === 'low' ? 5 : 8, r: 26 }); if (sk) K.skirm.push(sk); } catch (e) {} }
    }
  }
  ES.run.wash = function* (how) {
    const fl = F(); diff('pod'); music('la_chase', 3); K.podAt = fl.sling.hp; K.extra = null;
    if (how !== 'retry') card('sk_wsCard', 'sk_wsCardSub', 4);
    washSpawn(0);
    if (!legResume('wash', how)) talk([['sunny', 'sk_ws1', R], ['tooth', 'sk_ws2', R], ['dolev', 'sk_ws3'], ['yoav', 'sk_ws4'], ['dolev', 'sk_ws5']]);
    yield* gatesRun('sk_o_wash', ROUTE.wash, 'ws', (g, quiet) => {
      if (g === 3 && !quiet) talk([['hadar', 'sk_ws6'], ['sunny', 'sk_ws7', R]]);
      if (g === 4) { washSpawn(1); if (!quiet) talk([['gefen', 'sk_ws8'], ['nehorai', 'sk_ws9'], ['yoav', 'sk_ws10']]); }
    }, how);
    goCp('port', 'next');
  };
  ES.run.port = function* (how) {
    const fl = F(); diff('boss'); music('la_fight', 2); K.podAt = fl.sling.hp; K.extra = null;
    for (const s of K.skirm) { try { s.stop(); } catch (e) {} } K.skirm.length = 0;
    if (how !== 'retry') card('sk_poCard', 'sk_poCardSub', 4);
    if (!K.dirBeaten) {
      yield* gatesRun('sk_o_port', ROUTE.port, 'po');
      // the Director's gunship rises from behind GOLDEN PELICAN's bridge
      const d = fl.air({ kind: 'director', at: { x: 500, y: 26, z: 3245, h: PI }, ai: 'flee', hostile: false, hp: Math.round(2200 * airK()), tag: 'dir', faction: 'gardener', speed: 20, path: [[500, 80, 3150]] });
      K.dir = d; K.dirTaken = false; K.salvo = { t: 4, st: 'idle' }; dirBeam();
      yield* film('director', 9, filmDirector, [['director', 'sk_dr1', R], ['hadar', 'sk_dr2'], ['director', 'sk_dr3', R], ['ido', 'sk_dr4']]);
      d.path = null; d.ai = 'boss'; d.hostile = true; if (d.y < 70) d.y = 70;
      // (g5) sub-checkpoints: a retry starts him at the phase he had reached (2: 66 %, 3: 33 % of his armour)
      if (how === 'retry' && (K.dirKeep || 1) > 1) d.hp = d.maxHp * (K.dirKeep >= 3 ? 0.33 : 0.66) - 1; else if (how !== 'retry') K.dirKeep = 1;
      // in the gunner seat NESHER circles the port by herself
      fl.autopilot({ orbit: { x: 430, z: 2960, r: 190, alt: 78, speed: 16 } });
      tip('flare', 8); talk([['sunny', 'sk_dr5', R]]);
      let lastPh = 1;
      while (!K.dirTaken) {
        const ph = K.flags.phase_dir || 1;
        if (ph !== lastPh) { lastPh = ph; if (ph > (K.dirKeep || 1)) { K.dirKeep = ph; subCp('dir' + ph); }
          if (ph === 2) { for (const s of [-1, 1]) fl.air({ kind: 'gardener', at: { x: 430 + 260 * s, y: 120, z: 3350, h: PI }, ai: 'hunt', hp: Math.round(300 * airK()), tag: 'desc', faction: 'gardener' }); talk([['director', 'sk_dr6', R], ['dolev', 'sk_dr7']], { clear: true }); }
          if (ph === 3) { K.salvo.st = 'idle'; K.salvo.t = 2; talk([['director', 'sk_dr8', R], ['yoav', 'sk_dr9']], { clear: true }); } }
        K.objT2 = (K.objT2 || 0) - K.dt; if (K.objT2 <= 0) { K.objT2 = 0.4; const ls = [{ t: tx('sk_o_dirL') + ' · ' + Math.max(0, Math.round((d.alive ? d.hp / d.maxHp : 0) * 100)) + '%' }]; if (ph >= 2) ls.push({ t: tx('sk_o_gardL', { n: fl.count('desc') }), done: fl.count('desc') === 0 }); if (d.alive) ls.mark = [Math.round(d.x), Math.round(d.y), Math.round(d.z)]; escObj('sk_o_port', [], ls); }   // (g5) the marker rides on the Director (before: none, and a first-timer lost him over the port)
        if (!talking() && K.time - K.lastLineT > 15) { const l = BOSS_BANTER[(K.flags.bant = ((K.flags.bant || 0) + 1)) % BOSS_BANTER.length]; talk([l]); }
        yield;
      }
      tip(null); fl.objective(null); fl.autopilot(null);
      yield* film('dirOut', 7, filmDirOut, [['director', 'sk_do1', R], ['hadar', 'sk_do2'], ['director', 'sk_do3', R], ['ido', 'sk_do4']]);
      K.dirBeaten = true; K.podAt = fl.sling.hp;
      try { const S = fl.debug(); for (const e of S.air.slice()) if (e.alive && e.tag === 'desc') { e.hostile = false; e.ai = 'flee'; e.path = [[e.x + 600, 300, e.z + 1400]]; } } catch (e) {}
      emitEv({ type: 'checkpoint', cp: 'port', how: 'deck', keep: keepState() });
    }
    // the set-down: the yellow ring on the deck
    music('la_fight', 1); fl.sling.clearZones(); fl.sling.zone({ x: DECK.x, y: DECK.y, z: DECK.z, r: DECK.r }); deckMark(true);
    tip('setdown'); talk([['sunny', 'sk_dk1', R], ['yoav', 'sk_dk2']]);   // (g5) E / LAND sets the POD down by itself (ace: down slowly into the ring)
    fl.autopilot({ path: [[DECK.x, DECK.y + POD_S + HANG + ESC_LEN + 10 - 1.5, DECK.z]], loop: true, speed: 14 });   // the gunner seat: Ido sets it down himself on 10 m more cable (the autopilot keeps ~20 m over the deck)
    while (!K.flags.delivered) { try { const S = fl.debug(); if (S.sl.state === 'attached') S.sl.lenT = S.seat === 'gunner' ? ESC_LEN + 10 : ESC_LEN; } catch (e) {}
      K.objT2 = (K.objT2 || 0) - K.dt; if (K.objT2 <= 0) { K.objT2 = 0.4; escObj('sk_o_port', [], Object.assign([{ t: tx('sk_o_deckL') }], { mark: [DECK.x, DECK.y + 2, DECK.z] })); } yield; }
    tip(null); fl.objective(null); fl.autopilot(null); deckMark(false);
    sfx('shipHorn', { x: DECK.x + 70, y: DECK.y + 30, z: DECK.z }); music('la_dawn', 1);
    const deckFilm = yield* film('deck', 9, filmDeck, [['dolev', 'sk_dk3'], ['sunny', 'sk_dk4', R], ['gefen', 'sk_dk5'], ['ido', 'sk_dk6']], { hold: 10, last: true });
    if (!deckFilm) yield* quiet(10);
    LAST_POD = fl.sling.hp || LAST_POD;
    finish({ podHp: +(K.flags.deliveredHp !== undefined ? K.flags.deliveredHp : fl.sling.hp).toFixed(3), delivered: true, director: 'fled' });
  };
  const BOSS_BANTER = [['dolev', 'sk_xb1'], ['hadar', 'sk_xb5'], ['director', 'sk_lb5', R], ['gefen', 'sk_xb3'], ['ido', 'sk_xb7'], ['nehorai', 'sk_xb2'], ['dolev', 'sk_xb8']];
  const ESC_BANTER = [['dolev', 'sk_xb1'], ['nehorai', 'sk_xb2'], ['gefen', 'sk_xb3'], ['yoav', 'sk_xb4'], ['hadar', 'sk_xb5'], ['sunny', 'sk_xb6', R], ['ido', 'sk_xb7'], ['dolev', 'sk_xb8']];
  // the deck's ring (our own marker; HFly's zone does the counting)
  function deckMark(on) {
    if (!K.deck && on) { const T = K.H.T, g = new T.Group(); const rg = new T.RingGeometry(0.86, 1, 48); rg.rotateX(-PI / 2); const bg = new T.CylinderGeometry(1, 1, 1, 24, 1, true); bg.translate(0, 0.5, 0);
      const m1 = new T.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false }), m2 = new T.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.12, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
      const ring = new T.Mesh(rg, m1); ring.scale.setScalar(DECK.r); ring.renderOrder = 8; const beam = new T.Mesh(bg, m2); beam.scale.set(DECK.r * 0.9, 90, DECK.r * 0.9); beam.renderOrder = 7; g.add(ring, beam);
      g.position.set(DECK.x, DECK.y + 0.08, DECK.z); g.traverse(o => { o.userData.rlSkip = true; }); K.world.scene.add(g); K.props.push(g); K.disp.push(rg, bg, m1, m2);
      // the deck floodlights' pool round the pad (additive, no light): it stays on after the set-down so the POD reads at night
      const pg = new T.CircleGeometry(1, 40); pg.rotateX(-PI / 2); { const pos = pg.attributes.position, col = new Float32Array(pos.count * 3); for (let i = 0; i < pos.count; i++) { const r = hyp(pos.getX(i), pos.getZ(i)), f = Math.pow(1 - Math.min(1, r), 1.6); col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = f; } pg.setAttribute('color', new T.BufferAttribute(col, 3)); }
      const pm = new T.MeshBasicMaterial({ color: 0xffc890, vertexColors: true, transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false, fog: false }); const pool = new T.Mesh(pg, pm); pool.scale.setScalar(DECK.r * 1.5); pool.position.set(DECK.x, DECK.y + 0.06, DECK.z); pool.userData.rlSkip = true; pool.renderOrder = 6; pool.visible = false; K.world.scene.add(pool); K.props.push(pool); K.disp.push(pg, pm);
      K.deck = { g, ring, beam, pool }; }
    if (K.deck) { K.deck.g.visible = !!on; K.deck.pool.visible = !!on || !!(K.flags && K.flags.delivered); }
  }
  // the Director's salvos at the POD (phase 3): a warning, then four rockets at where it will be; a dodge of ~8 m clears them
  function salvoTick(dt) {
    const d = K.dir, Sv = K.salvo; if (!d || !d.alive || K.dirTaken || K.film || !Sv || (K.flags.phase_dir || 1) < 3) return; const S = F().debug(); if (!S || !S.sl) return; const L = S.sl;   // no salvo (nor its 'move it!' warning) while a film holds the stick
    Sv.t -= dt * fastK();
    if (Sv.st === 'idle' && Sv.t <= 0) { Sv.st = 'warn'; Sv.t = 1.6; sfx('lockWarn', { x: L.p.x, y: L.p.y, z: L.p.z }); hud(h => h.toast(tx('sk_salvo'), '#ff6a55')); try { F().say('hadar', tx('sk_dr10'), { bark: true }); } catch (e) {} }
    else if (Sv.st === 'warn' && Sv.t <= 0) { Sv.st = 'fly'; Sv.t = 0.9; Sv.n = 0; const lead = 1.1; Sv.aim = [L.p.x + L.v.x * lead, L.p.y - HANG - 1.2 + L.v.y * lead, L.p.z + L.v.z * lead];
      const fx = S.fx; if (fx) for (let i = 0; i < 4; i++) { const ax = Sv.aim[0] + (i - 1.5) * 1.6, az = Sv.aim[2] + ((i % 2) - 0.5) * 2; fx.tracer(d.x, d.y - 1, d.z, ax, Sv.aim[1], az, { color: '#ffb070', speed: 140, width: 0.12 }); }
      sfx('rocketFire', { x: d.x, y: d.y, z: d.z }); }
    else if (Sv.st === 'fly' && Sv.t <= 0) { Sv.st = 'idle'; Sv.t = 6.5; const fx = S.fx, a = Sv.aim, cy = L.p.y - HANG - POD_S / 2, dd = hyp(L.p.x - a[0], cy - a[1], L.p.z - a[2]);
      if (fx) { fx.explosion(a[0], a[1], a[2], { r: 5 }); fx.burst('smoke', a[0], a[1], a[2], { n: 4, size: 4, life: 2, speed: 2 }); } sfx('explSmall', { x: a[0], y: a[1], z: a[2] });
      if (dd < 7.5) { const hp = Math.max(0.12, L.hp - 0.075 * (1 - dd / 7.5) - 0.02); L.hp = hp; S.stats.podHp = hp; try { K.pod.setDamage(1 - hp); } catch (e) {} if (fx) fx.burst('spark', L.p.x, cy, L.p.z, { n: 18, speed: 10, life: 0.6, size: 0.35 }); sfx('hitMetal', { x: L.p.x, y: cy, z: L.p.z, intensity: 1 }); K.flags.salvoHits = (K.flags.salvoHits || 0) + 1; }
      else { try { F().say('gefen', tx('sk_dr11'), { bark: true }); } catch (e) {} K.flags.salvoMiss = (K.flags.salvoMiss || 0) + 1; } }
  }
  // the Director's searchlight (our own mesh, not a child of HFly's rig): it finds the POD, and burns red while he locks on
  function dirBeam() {
    if (K.dirBeam) return; const T = K.H.T, g = new T.CylinderGeometry(0.075, 0.004, 1, 14, 1, true); g.translate(0, 0.5, 0);
    { const pos = g.attributes.position, col = new Float32Array(pos.count * 3); for (let i = 0; i < pos.count; i++) { const f = Math.pow(1 - pos.getY(i), 1.5); col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = f; } g.setAttribute('color', new T.BufferAttribute(col, 3)); }
    const m = new T.MeshBasicMaterial({ color: 0xfff0cc, vertexColors: true, transparent: true, opacity: 0.16, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false });
    const b = new T.Mesh(g, m); b.userData.rlSkip = true; b.renderOrder = 6; b.visible = false; b.frustumCulled = false; K.world.scene.add(b); K.props.push(b); K.disp.push(g, m);
    K.dirBeam = { b, m, up: new T.Vector3(0, 1, 0), v: new T.Vector3(), t: 0 };
  }
  function dirBeamTick(dt) {
    // the beam stays on the burning gunship as he limps out to sea (the night hid him), sputtering
    const B = K.dirBeam; if (!B) return; const tk = !!K.dirTaken, d = tk ? K.dd : K.dir, on = !!(d && (tk || d.alive)); B.b.visible = on; if (!on) return;
    const S = F().debug(); B.t += dt; let tx_ = d.x + Math.sin(d.h || 0) * 30, ty = d.y - 40, tz = d.z + Math.cos(d.h || 0) * 30;
    if (tk) { const fl_ = Math.sin(B.t * 23) * Math.sin(B.t * 7.3) > -0.35; tx_ = d.x + Math.sin(d.h) * 45 + 8 * Math.sin(B.t * 2.1); ty = d.y - 30; tz = d.z + Math.cos(d.h) * 45;
      B.v.set(tx_ - d.x, ty - (d.y - 1.2), tz - d.z); const len = Math.min(130, B.v.length() + 25); B.v.normalize(); B.b.position.set(d.x, d.y - 1.2, d.z); B.b.quaternion.setFromUnitVectors(B.up, B.v); B.b.scale.setScalar(len);
      B.m.color.setHex(0xffd8a0); B.m.opacity = fl_ ? 0.15 : 0.03; return; }
    if (S && S.sl && (S.sl.state === 'attached' || S.sl.state === 'pinned') && !K.film) { const L = S.sl.p, w = 1.6 * Math.sin(B.t * 1.3); tx_ = L.x + w; ty = L.y - HANG; tz = L.z + w * 0.6; }
    B.v.set(tx_ - d.x, ty - (d.y - 1.2), tz - d.z); const len = Math.min(130, Math.max(20, B.v.length() + 25)); B.v.normalize();
    B.b.position.set(d.x, d.y - 1.2, d.z); B.b.quaternion.setFromUnitVectors(B.up, B.v); B.b.scale.setScalar(len);
    const lock = K.salvo && K.salvo.st === 'warn'; B.m.color.setHex(lock ? (((B.t * 8) | 0) & 1 ? 0xff3020 : 0xff8060) : 0xfff0cc); B.m.opacity = lock ? 0.26 : 0.16;
  }
  // the Director's way out: a scripted wreck-in-progress that limps out to sea (he lives: the outro needs him)
  function dirTakeover() {
    const d = K.dir, fl = F(); K.dirTaken = true; const x = d.x, y = d.y, z = d.z, h = d.h || 0; d.hostile = false; try { d.remove(); } catch (e) {}
    let rig = null; try { rig = fl.heli('director', { H: K.H, rpm: 1 }); } catch (e) { rig = null; }
    if (rig) { rig.group.position.set(x, y, z); rig.group.rotation.set(0, h, 0, 'YXZ'); K.world.scene.add(rig.group); try { rig.setDamage && rig.setDamage(0.75); } catch (e) {} }
    K.dd = { rig, x, y, z, h, x0: x, y0: y, z0: z, t: 0, smokeT: 0 };
    sfx('heliAlarm', { x, y, z, kind: 'fire' }); emitEv({ type: 'directorFled', x, z });
  }
  function ddTick(dt) {
    const Q = K.dd; if (!Q) return; Q.t += dt * fastK(); const fx = F().debug() && F().debug().fx;
    const k = Q.t / 14, tx_ = Q.x0 + 900, tz = Q.z0 + 2200, a = Math.atan2(tx_ - Q.x0, tz - Q.z0);
    Q.h = Q.h + wrap(a - Q.h) * sat(dt * 0.8); const sp = 22 + 30 * sat(k); Q.x += Math.sin(Q.h) * sp * dt * fastK(); Q.z += Math.cos(Q.h) * sp * dt * fastK(); Q.y = lerp(Q.y, Math.max(40, Q.y0 - 10 + 60 * sat(k)), sat(dt * 0.5));
    if (Q.rig) { Q.rig.group.position.set(Q.x, Q.y, Q.z); Q.rig.group.rotation.set(0.12, Q.h, 0.15 * Math.sin(Q.t * 1.7), 'YXZ'); try { Q.rig.update(dt, { rpm: 1, night: 1 }); } catch (e) {} }
    Q.smokeT -= dt; if (fx && Q.smokeT <= 0) { Q.smokeT = K.q === 'low' ? 0.12 : 0.06; fx.burst('smoke', Q.x, Q.y + 2.5, Q.z, { n: 1, size: 4, life: 3, speed: 2, color: '#262626', dir: [0, 1, 0] }); if (Math.random() < 0.6) fx.burst('fire', Q.x, Q.y + 2.2, Q.z, { n: 1, size: 2, life: 0.6, speed: 1, dir: [0, 1, 0] }); }   // the fire reads at night, the smoke barely
    if (Q.t > 24) ddFree();
  }
  function ddFree() { const Q = K.dd; K.dd = null; if (Q && Q.rig) { try { if (Q.rig.group.parent) Q.rig.group.parent.remove(Q.rig.group); Q.rig.dispose && Q.rig.dispose(); } catch (e) {} } }
  function escTick(dt) {
    if (K.dd) ddTick(dt); dirBeamTick(dt);
    if (K.gates) { let n = 0; for (const g of K.gates) if (g && !g.passed && g.mesh) g.mesh.visible = n++ < 3; }   // the next three rings only (each is a draw call, and a wall of rings reads worse)
    if (K.failed) return;
    if (K.cp === 'port' && K.dir && !K.dirTaken) { const d = K.dir; if (d.ai === 'boss' && (!d.alive || d.dying || d.hp <= d.maxHp * 0.12)) dirTakeover(); else if (!K.film) salvoTick(dt); }
    if (K.relT !== undefined && K.relT !== null) { K.relT -= dt * fastK(); if (K.relT <= 0) { K.relT = null; if (!K.flags.delivered) fail('podLost'); } }
    if (!K.film && !talking() && K.time - K.lastLineT > 20 && K.cp !== 'port') { const l = ESC_BANTER[(K.flags.bant = ((K.flags.bant || 0) + 1)) % ESC_BANTER.length]; talk([l]); }
  }
  // the POD's own events (lift + escape): hits, a lost or dropped load, the set-down
  function podEv(ev) {
    if (ev.type !== 'sling' || !K || K.failed || K.finishing || K.pendingFail) return;   // NESHER going down: the crash is the fail, not the POD hitting the ground first
    if (ev.state === 'hit') { if (K.time - (K.podSayT || -99) > 7) { K.podSayT = K.time; try { F().say('yoav', tx('sk_ph1'), { bark: true }); } catch (e) {} } if (ev.hp < 0.35 && !K.flags.podLow) { K.flags.podLow = true; talk([['sunny', 'sk_ph2', R]]); } }
    else if (ev.state === 'lost') { if (ev.why !== 'crash' && K.pendingFail !== 'crash') fail('podLost'); }
    else if (ev.state === 'released') { if (K.seg === 'escape' && K.cp === 'port' && K.dirBeaten) K.relT = 6; else fail('podLost'); }
    else if (ev.state === 'down') { if (!K.flags.delivered) fail('podLost'); }
    else if (ev.state === 'delivered') { K.flags.delivered = true; K.flags.deliveredHp = ev.hp; K.relT = null; }
  }
  function filmEscape(k, cam) {
    const P = heliP(), h = P[3], fx = Math.sin(h), fz = Math.cos(h), lx = Math.cos(h), lz = -Math.sin(h);
    if (k < 0.55) { const e = k / 0.55; camSet(cam, [P[0] + fx * (36 - 8 * e) + lx * 15, P[1] - 15 + 5 * e, P[2] + fz * (36 - 8 * e) + lz * 15], [P[0] - fx * 4, P[1] - 7, P[2] - fz * 4], 46); }
    else { const e = (k - 0.55) / 0.45; camSet(cam, [P[0] - fx * 24 - lx * 9, P[1] - 15 + 7 * e, P[2] - fz * 24 - lz * 9], [P[0] + fx * 240, P[1] - 90, P[2] + fz * 240], 54); }
  }
  function filmDirector(k, cam) {
    const d = K.dir, P = heliP(); if (d && d.alive) { d.y = lerp(26, 82, sstep(0.05, 0.75, k)); d.x = lerp(500, 470, sstep(0.3, 1, k)); d.h = Math.atan2(P[0] - d.x, P[2] - d.z); }
    const Q = d && d.alive ? [d.x, d.y, d.z] : [480, 80, 3200];
    if (k < 0.5) { const e = k / 0.5; camSet(cam, [455 - 6 * e, 24 + 5 * e, 3200 - 4 * e], [Q[0], Q[1] + 1.5, Q[2]], lerp(46, 40, e)); }   // from GOLDEN PELICAN's deck, looking up as he rises past the bridge
    else { const e = easeIO((k - 0.5) / 0.5), a = Math.atan2(P[0] - Q[0], P[2] - Q[2]), bk = 22 - 5 * e;   // over his shoulder: NESHER and the POD far off over the port
      camSet(cam, [Q[0] - Math.sin(a) * bk + Math.cos(a) * 7, Q[1] + 4.5, Q[2] - Math.cos(a) * bk - Math.sin(a) * 7], [Q[0] + Math.sin(a) * 90, lerp(Q[1], P[1], 0.25), Q[2] + Math.cos(a) * 90], 42); }
  }
  // a: alongside the smoking gunship as it turns for the sea; b: from NESHER's door, the smoke trail going away
  function filmDirOut(k, cam) {
    const Q = K.dd, P = heliP(); if (!Q) return;
    if (k < 0.55) { const e = k / 0.55, h = Q.h; camSet(cam, [Q.x - Math.sin(h) * (16 + 8 * e) + Math.cos(h) * 10, Q.y + 3 + 2 * e, Q.z - Math.cos(h) * (16 + 8 * e) - Math.sin(h) * 10], [Q.x, Q.y + 1, Q.z], 48); }
    else { const e = easeIO((k - 0.55) / 0.45), far = hyp(P[0] - Q.x, P[1] - Q.y, P[2] - Q.z) > 220;   // NESHER far off: a long lens from behind his track instead
      if (far) camSet(cam, [Q.x0 - Math.sin(Q.h) * 60 + Math.cos(Q.h) * 25, Q.y0 + 14, Q.z0 - Math.cos(Q.h) * 60 - Math.sin(Q.h) * 25], [Q.x, Q.y + 1, Q.z], lerp(40, 24, e));
      else camSet(cam, [P[0] + 2, P[1] + 1.2, P[2] + 2], [Q.x, Q.y + 1, Q.z], lerp(36, 20, e)); }
  }
  // a: the POD on GOLDEN PELICAN's deck pad, from above the rail; b: the crane-up, the ship, the POD and NESHER over it at dawn
  function filmDeck(k, cam) {
    const pp = podP();
    if (k < 0.5) { const e = easeIO(k / 0.5); camSet(cam, [pp[0] - 5.5 + 1.5 * e, pp[1] + 3.4 - 0.6 * e, pp[2] + 6.5 - 0.5 * e], [pp[0], pp[1] + 1.2, pp[2]], 50); }
    else { const e = easeIO((k - 0.5) / 0.5);   // the crane-up stays on the POD: the ship opens out round it (NESHER is in it when she is over the deck)
      camSet(cam, [pp[0] - 20 + 4 * e, pp[1] + 7 + 13 * e, pp[2] + 24 + 6 * e], [pp[0], pp[1] + 2 + 3 * e, pp[2]], 50 + 6 * e); }
  }

  /* ======================================================================= test hooks */
  SK.goto = function (seg, cp) {
    if (K && K.flyOpen && K.seg === seg) { const s = SEGS[seg]; if (s.cps.indexOf(cp) < 0) return false; if (K.failed) { K.failed = null; K.autoRetry = 0; ui.card(null); try { F().freeze(false); F().hud(true); } catch (e) {} }
      if (seg === 'airwar') K.jobsSaved = cp === 'jobs' ? newJobs() : null; K.cyKeep = 0; K.winchKeep = 0; K.legKeep = null; K.dirKeep = 1; K.gateKeep = 0;   // a jump starts the checkpoint fresh (no sub-checkpoint of an earlier try)
      goCp(cp, 'jump'); return true; }
    const o = Object.assign({}, K ? K.o : {}, { seg, cp }); const H = K ? K.H : HEIST(); return SK.open(H, o);
  };
  SK.win = function () {
    if (!K) return false; const fl = F();
    if (K.film) { K.film.skip = true; return true; }
    if (K.finishing) return true;
    if (K.failed) { doRetry(); return true; }
    if (K.seg === 'takeoff') {
      if (K.cp === 'dogfight' && K.queen && !K.qTaken) { if (K.queen.ai !== 'boss') { K.queen.path = null; K.queen.ai = 'boss'; K.queen.hostile = true; } queenTakeover(); return true; }
      if (K.cp === 'pickup') { if (fl.count('lesson') > 0) { const S = fl.debug(); for (const e of S.ground) if (e.alive && e.tag === 'lesson') e.hp = 0.01; fl.win(); return true; } }
      return fl.win() || true;
    }
    if (K.seg === 'airwar') {
      if (K.cp === 'war' || K.cp === 'jobs') { const J = K.jobs; if (!J) return false;
        for (const job of ['convoy', 'trucks', 'nests']) { if (J[job].st === 'done') continue;
          if (job === 'convoy') { if (J.convoy.st === 'wait') convoyRoll(); for (const e of K.ents.convoy || []) if (e.alive) e.remove(); return true; }
          if (job === 'trucks') { for (const e of K.ents.trucks || []) if (e.alive) e.remove(); return true; }
          if (job === 'nests') { if (J.nests.st === 'live') { for (const e of K.ents.nests || []) if (e.alive) e.remove(); return true; } if (J.nests.st === 'land') { fl.win(); return true; } if (J.nests.st === 'loading') { J.nests.load = 1; return true; } } }
        return false; }
      if (K.cp === 'canyon') { if (fl.count('gard') > 0) { const S = fl.debug(); for (const e of S.air.slice()) if (e.alive && e.tag === 'gard') e.remove(); return true; } return fl.win() || true; }
    }
    if (K.seg === 'lift') {
      if (K.cp === 'strain' && K.lift && K.lift.magnet === 'on' && fl.count('magnet') > 0) { for (const e of fl.debug().ground) if (e.alive && e.tag === 'magnet') e.remove(); return true; }
      return fl.win() || true;
    }
    if (K.seg === 'escape') {
      const S = fl.debug();
      if (K.cp === 'port' && K.dir && !K.dirTaken && K.dir.alive) { if (K.dir.ai !== 'boss') { K.dir.path = null; K.dir.ai = 'boss'; K.dir.hostile = true; } dirTakeover(); return true; }
      if (S.gateAct) return fl.win();
      for (const tag of ['gcy', 'qwing']) if (fl.count(tag) > 0) { for (const e of S.air.slice()) if (e.alive && e.tag === tag) e.remove(); return true; }
      if (K.cp === 'port' && K.dirBeaten && !K.flags.delivered) return fl.win();
      return fl.win() || true;
    }
    return fl.win();
  };
  SK.lose = function (kind) {
    if (!K || !K.flyOpen) return false; kind = kind || 'crash'; const fl = F();
    if (kind === 'crash') { K.crashT = 2.5; return fl.lose('crash'); }
    if (kind === 'friendLost') { if (K.ents.garage && K.ents.garage.alive) return fl.lose('friendLost'); fail('friendLost'); return true; }
    if (kind === 'podLost' && (fl.sling.state === 'attached' || fl.sling.state === 'pinned')) return fl.lose('lost');   // through HFly: the load drops, the sling event fails the segment
    if (kind === 'timeout' || kind === 'podLost') { fail(kind); return true; }
    return false;
  };
  SK.shot = function (name) {
    if (!K || !K.flyOpen) return false; const fl = F();
    if (name === 'wide') { const s = fl.state(); fl.cam({ pos: [s.x - 140, s.y + 90, s.z + 160], look: { x: s.x, y: s.y, z: s.z }, fov: 50, ease: 0.01 }); return true; }
    if (!name && K.film && K.filmCam) { fl.cam(K.filmCam); return true; }   // back to the running film's camera
    return fl.shot(name || null);
  };
  SK.debug = () => K;
  SK.SEGS = SEGS; SK.STR = null;

  /* ======================================================================= strings: [he, en]; a key + 'T' is its touch wording */
  const STR = {
    sk_skip: ['דלג ⏭', 'SKIP ⏭'],
    sk_tkCard: ['המראה', 'TAKEOFF'], sk_tkCardSub: ['מגדל הקוברה · שקיעה', 'COBRA TOWER · sunset'],
    sk_dfCard: ['קרב אוויר', 'DOGFIGHT'], sk_dfCardSub: ['המלכה, במסוק השני שלה', 'The Queen, in her second helicopter'],
    sk_awCard: ['מלחמת כנופיות', 'GANG WAR'], sk_awCardSub: ['מזרח העיר · לילה', 'The east side · night'],
    sk_cyCard: ['אל הגבעות', 'TO THE HILLS'], sk_cyCardSub: ['הקניון מתחת לאורכידאה', 'The canyon under THE ORCHID'],
    // objectives
    sk_o_lift: ['להמריא', 'Lift off'], sk_o_liftL: ['לטפס לטבעת שמעל הגג ולהחזיק בה', 'Climb into the ring above the roof and hold it'],
    sk_o_gates: ['המסלול של סאני', "Sunny's course"], sk_o_gatesL: ['לעבור בטבעות ({a}/{b})', 'Fly through the rings ({a}/{b})'],
    sk_o_nests: ['קנים על הגגות', 'Rooftop nests'], sk_o_nestsL: ['להשמיד את קני הקוברה ({n})', 'Destroy the Cobra nests ({n})'], sk_o_nestsD: ['קני הקוברה הושמדו', 'Cobra nests destroyed'],
    sk_o_pick: ['האיסוף', 'The pick-up'], sk_o_pickL: ['לנחות על הגג של יואב ונהוראי', "Land on Yoav and Nehorai's roof"], sk_o_board: ['לחכות שיעלו', 'Wait while they climb in'],
    sk_o_queen: ['המלכה', 'The Queen'], sk_o_queenL: ['להפיל את המסוק של המלכה', "Bring down the Queen's helicopter"], sk_o_wingL: ['המלווים שלה ({n})', 'Her escorts ({n})'],
    sk_o_war: ['שלוש משימות, באיזה סדר שבא לכם', 'Three jobs, any order'],
    sk_o_conv: ['לעצור את שיירת התנים בדרך למוסך', 'Stop the Jackal convoy to the garage'], sk_o_convWait: ['(עוד במגרש)', '(still in the yard)'], sk_o_convN: ['({n} כלי רכב)', '({n} vehicles)'], sk_o_garage: ['המוסך {p}%', 'garage {p}%'],
    sk_o_nests2: ['לנקות את קני הקוברה סביב המוסך ({n})', 'Clear the Cobra nests round the garage ({n})'], sk_o_nests2D: ['הגגות סביב המוסך נקיים', 'The roofs round the garage are clear'], sk_o_land: ['לנחות במגרש של סאני ולהעמיס', "Land in Sunny's lot to load the gear"], sk_o_load: ['מעמיסים... {p}%', 'Loading... {p}%'],
    sk_o_trucks: ['להשמיד את משאיות הטילים על ה-99 ({n})', 'Destroy the launcher trucks on the 99 ({n})'], sk_o_trucksD: ['משאיות הטילים על ה-99 הושמדו', 'The launcher trucks on the 99 are down'],
    sk_o_hills: ['אל הקניון', 'To the canyon'], sk_o_hillsL: ['לטוס לנקודת ההורדה מתחת לאורכידאה', 'Fly to the drop zone under THE ORCHID'], sk_o_gardL: ['מסוקי הגננים ({n})', 'Gardener helicopters ({n})'],
    sk_o_lzL: ['לרחף נמוך מעל הטבעת הכחולה', 'Hover low over the blue ring'], sk_o_dropL: ['הצוות יורד בחבלים', 'The team ropes down'],
    // key tips
    sk_t_hold: ['החזק', 'hold'], sk_t_climb: ['עלייה', 'climb'], sk_t_sink: ['ירידה', 'sink'], sk_t_fwd: ['קדימה', 'forward'], sk_t_nose: ['האף הולך אחרי המבט', 'the nose follows your view'],
    sk_t_fly: ['טיסה', 'fly'], sk_t_look: ['מבט', 'look'], sk_t_turn: ['פנייה', 'turn'], sk_t_slide: ['החלקה הצידה', 'sidestep'], sk_t_guns: ['מקלע', 'guns'], sk_t_rkts: ['רקטות', 'rockets'],
    sk_t_auto: ['נחיתה אוטומטית', 'auto-land'], sk_t_gentle: ['לאט ובעדינות', 'slow and gentle'], sk_t_flare: ['נורים כשננעלים עליך', 'flares when they lock on'],
    sk_t_seat: ['מושב: המקלע של הדר ← של דולב ← הגה', 'seat: Hadar\'s gun → Dolev\'s gun → the stick'], sk_t_low: ['נמוך', 'low'], sk_t_hoverRing: ['ולהחזיק מעל הטבעת', 'and hold over the ring'], sk_t_cam: ['מצלמה', 'camera'],
    sk_t_loading: ['מעמיסים את הציוד', 'Loading the gear'],
    // g5: the turn scheme's tips (the stick / A-D turn the nose, the height holds by itself)
    sk_t_speed: ['מהירות', 'speed'], sk_t_altAuto: ['הגובה מתכוונן לבד לטבעת', 'the height follows the ring by itself'], sk_t_aimNose: ['מכוונים עם האף', 'aim with the nose'],
    sk_t_autoFire: ['יורה לבד כשיש מטרה בכוונת', 'fires by itself with a target in the sight'], sk_t_autoPad: ['נוחת לבד על המנחת', 'lands itself on the pad'],
    // (g5) the deck: E / LAND sets the POD down by itself; the ace tip
    sk_t_autoPod: ['מניח את הפוד לבד בטבעת', 'sets the POD down in the ring by itself'], sk_t_deckRing: ['הפוד לתוך הטבעת הצהובה, לאט', 'the POD into the yellow ring, slowly'],
    // (g5) the fail card: what brought us down, one line each (a key + 'T' is the touch wording)
    sk_ft_wall: ['פגעתם בבניין במהירות. ליד מגדלים — לאט: שפשוף איטי לא מפיל את נשר.', "You hit a building at speed. Slow down near the towers: a slow scrape won't bring NESHER down."],
    sk_ft_rotor: ['הרוטור פגע בקיר. תנו למגדלים מרחק — לאט, ונשר מחליק לאורך הקיר.', 'The rotor hit a wall. Give the towers room: go slowly and NESHER slides along a wall.'],
    sk_ft_ground: ['נחיתה חזקה מדי. כשמנחת הוא היעד — E, ונשר נוחת לבד.', 'Too hard a landing. When a pad is the objective, press E and NESHER lands himself.'],
    sk_ft_groundT: ['נחיתה חזקה מדי. כשמנחת הוא היעד — "נחיתה", ונשר נוחת לבד.', 'Too hard a landing. When a pad is the objective, tap LAND and NESHER lands himself.'],
    sk_ft_missile: ['טיל. כשנשמע הצפצוף — נורים. ב"רגוע" הם נורים לבד.', 'A missile. When the lock tone sounds: flares. On "relaxed" they fire by themselves.'],
    sk_ft_air: ['מסוק הפיל אתכם. סובבו אליו את האף — הסמן בקצה המסך מראה איפה הוא.', 'A helicopter shot you down. Turn the nose to it: the arrow on the edge of the screen shows where it is.'],
    sk_ft_shot: ['הפילו אתכם באש מהקרקע. אל תרחפו במקום — תמשיכו לזוז ותירו בחזרה.', "Ground fire brought you down. Don't sit still: keep moving and shoot back."],
    sk_ft_pod: ['הפוד אבד. טוסו ישר אל הטבעות — הן גבוהות מספיק שהפוד יעבור מעל הגגות.', 'The POD is lost. Fly straight at the rings: they sit high enough for the POD to clear the roofs.'],
    sk_ft_garage: ['השיירה הגיעה למוסך. כשהיא יוצאת — אליה קודם; הסמן מראה איפה היא.', 'The convoy reached the garage. Once it rolls, go for it first: the marker shows where it is.'],
    sk_ft_timeout: ['נגמר הזמן. ב"רגוע" אין שעון — אפשר להחליף רמה בתפריט ההשהיה.', 'Time ran out. "Relaxed" has no clock: the pause menu changes the level.'],
    sk_off_gunner: ['עידו טס — אני על התותח', "Ido flies — I'm on the gun"], sk_off_skip: ['דלג על הקטע', 'Skip this part'],
    sk_i_title: ['לפני שממריאים', 'Before we take off'], sk_i_sub: ['שלושה דברים, זה הכול. את הרמה מחליפים בתפריט ההשהיה.', "Three things, that's all. The pause menu changes the level."],
    sk_i_fly: ['טסים ומסתובבים. הגובה נשמר לבד.', 'Fly and turn. The height holds by itself.'], sk_i_flyA: ['טסים, והאף הולך אחרי המבט.', 'Fly, and the nose follows your look.'],
    sk_i_fire: ['אש. התותחים יורים במה שמול האף.', 'Fire. The guns hit what is in front of the nose.'], sk_i_land: ['נחיתה והנחת הפוד: נשר עושה לבד.', 'Landing and setting the POD down: NESHER does it himself.'],
    sk_i_me: ['אני טס', "I'll fly"],
    sk_t_flareAuto: ['לא הספקתם? יוצאים לבד', "Too slow? They go by themselves"], sk_t_brake: ['בלימה', 'brake'], sk_t_stop: ['לעצור מעל הטבעת, הגובה מתכוונן לבד', 'stop over the ring, the height sets itself'],
    sk_k_mdrag: ['גרירה בעכבר', 'MOUSE DRAG'], sk_k_stickLR: ['ג׳ויסטיק ◄ ►', 'STICK ◄ ►'], sk_k_stickUD: ['ג׳ויסטיק ▲ ▼', 'STICK ▲ ▼'], sk_k_lmb: ['לחצן שמאלי', 'LMB'], sk_k_rmb: ['לחצן ימני', 'RMB'],

    sk_k_mouse: ['עכבר', 'MOUSE'], sk_k_stick: ['ג׳ויסטיק', 'STICK'], sk_k_drag: ['גרירה', 'DRAG'], sk_k_fire: ['אש', 'FIRE'], sk_k_rkt: ['רקטות', 'RKT'], sk_k_land: ['נחיתה', 'LAND'], sk_k_flare: ['נורים', 'FLARE'], sk_k_seat: ['מושב', 'SEAT'], sk_k_cam: ['מצלמה', 'CAM'],
    // seats
    sk_seatHadar: ['המיניגאן שלי. סוף סוף.|תן לי לעבוד.|אני על הדלת. תטוס יפה.', 'My minigun. Finally.|Let me work.|I\'m on the door. Fly pretty.'],
    sk_seatDolev: ['דולב על הדלת השנייה! בלי נעליים, עם מקלע.|תורי! תורי!', 'Dolev on the other door! No shoes, one minigun.|My turn! My turn!'],
    sk_seatToastD: ['דולב על המקלע השמאלי', 'Dolev on the left gun'], sk_seatToastP: ['חזרה להגה', 'Back on the stick'],
    // fails
    sk_fail_crash: ['נשר הופל', 'NESHER DOWN'], sk_fail_timeout: ['מאוחר מדי', 'TOO LATE'], sk_fail_friendLost: ['המוסך של סאני נפל', "SUNNY'S GARAGE IS LOST"], sk_fail_podLost: ['הפוד אבד', 'THE POD IS LOST'],
    sk_failSub: ['מנסים שוב מהנקודה האחרונה', 'Back to the last checkpoint'],
    sk_failL_crash: ['זה ישאיר סימן. שוב.|נשר, תגיד משהו. ...טוב. עוד פעם.', "That'll leave a mark. Again.|NESHER, say something. ...Right. Once more."],
    sk_failL_timeout: ['הם על הגג, עידו! אנחנו בורחים במדרגות!', "They're on the roof, Ido! We're taking the stairs!"],
    sk_failL_friendLost: ['המוסך שלי! מכונת הקפה שלי! עידו!', 'My garage! My coffee machine! Ido!'],
    sk_failL_podLost: ['הפוד. איפה. הפוד.', 'The POD. Where. Is. The POD.'],

    /* ---- takeoff: the lift */
    sk_l1: ['נשר, כאן סאני. אני רואה אתכם במצלמה של החדשות. כולם רואים אתכם במצלמה של החדשות.', 'NESHER, Sunny here. I can see you on the news cam. Everyone can see you on the news cam.'],
    sk_l2: ['סאני, תירגעי. עשיתי את זה כבר. בסימולטור. בטלפון.', "Relax, Sunny. I've done this before. In a simulator. On my phone."],
    sk_l3: ['אז תתחיל לטוס. יש לך קוברות על הגג.', 'Then start flying. You have Cobras on the roof.'],
    sk_l4: ['רווח זה הקולקטיב. תחזיק אותו ונשר עולה. תטפס לטבעת שמעליך ותישאר בתוכה. בעדינות.', 'Space is the collective. Hold it and NESHER climbs. Climb into the ring above you and stay in it. Gently.'],
    sk_l4T: ['החץ למעלה זה הקולקטיב. תחזיק אותו ונשר עולה. תטפס לטבעת שמעליך ותישאר בתוכה. בעדינות.', 'The up arrow is the collective. Hold it and NESHER climbs. Climb into the ring above you and stay in it. Gently.'],
    sk_l5: ['אני על המקלע הימני! תעלה, אני מטפל בהם!', "I'm on the right gun! Go up, I've got them!"],
    /* ---- takeoff: the course */
    sk_g1: ['יפה. עכשיו האף: הוא הולך אחרי העכבר. W קדימה. טבעת ראשונה: ישר, למטה, ליד המגדל.', 'Nice. Now the nose: it follows your mouse. W flies forward. First ring: straight ahead, down past the tower.'],
    sk_g1S: ['יפה. עכשיו טסים: קדימה זה מהירות, ימינה ושמאלה מסובבים את האף. את הגובה נשר שומר לבד. טבעת ראשונה: ישר, למטה, ליד המגדל.', 'Nice. Now fly: forward is speed, left and right turn the nose. NESHER holds the height by itself. First ring: straight ahead, down past the tower.'],
    sk_g1T: ['יפה. הג׳ויסטיק השמאלי טס, גרירה בצד ימין מסובבת את המבט. טבעת ראשונה: ישר, למטה, ליד המגדל.', 'Nice. The left stick flies, a drag on the right side turns your view. First ring: straight ahead, down past the tower.'],
    sk_g2: ['אחי, אני טס. אני ממש טס.', "Bro, I'm flying. I'm actually flying."],
    sk_g3a: ['עכשיו למטה, לאורך הרחוב. שיפט מוריד. אל תמהר, הגשר מחכה לך.', "Now down, along the street. Shift sinks you. No rush, the bridge will wait."],
    sk_g3aS: ['עכשיו למטה, לאורך הרחוב. הגובה הולך אחרי הטבעות, רק תחזיק עליהן את האף. אל תמהר, הגשר מחכה לך.', 'Now down, along the street. The height follows the rings, just keep the nose on them. No rush, the bridge will wait.'],
    sk_g3aT: ['עכשיו למטה, לאורך הרחוב. החץ למטה מוריד. אל תמהר, הגשר מחכה לך.', 'Now down, along the street. The down arrow sinks you. No rush, the bridge will wait.'],
    sk_g3: ['עכשיו מתחת לגשר. שיפט מוריד אותך. לא לגעת בגשר, זה הדבר היפה היחיד במרכז העיר.', "Now under the sky-bridge. Shift takes you down. Don't touch the bridge, it's the only nice thing downtown."],
    sk_g3S: ['עכשיו מתחת לגשר. האף על הטבעת ונשר יורד לבד. לא לגעת בגשר, זה הדבר היפה היחיד במרכז העיר.', 'Now under the sky-bridge. Nose on the ring and NESHER takes you down. Don\'t touch the bridge, it\'s the only nice thing downtown.'],
    sk_g3T: ['עכשיו מתחת לגשר. החץ למטה מוריד אותך. לא לגעת בגשר, זה הדבר היפה היחיד במרכז העיר.', "Now under the sky-bridge. The down arrow takes you down. Don't touch the bridge, it's the only nice thing downtown."],
    sk_g4: ['מתחת?! למה מתחת? יש מעל! מעל זה בחינם!', 'Under?! Why under? There\'s an over! Over is free!'],
    sk_g5: ['גפן, אתה מחזיק לי את היד.', "Gefen, you're holding my hand."],
    sk_g6: ['אמרתי לכם. אוטו עם עוד ציר. או שניים.', 'Told you. A car with one more axis. Or two.'],
    sk_g7: ['מי הציר?', "Who's the axis?"],
    sk_g8: ['אתה, דולב. אתה הציר.', "You, Dolev. You're the axis."],
    sk_g9: ['פנייה חדה בפינה הבאה. מסובבים את המבט, האף בא אחריו. בעדינות, זה מסוק, לא קורקינט.', "Hard turn at the next corner. Turn your view and the nose follows. Easy, it's a helicopter, not a scooter."],
    sk_g9S: ['פנייה חדה בפינה הבאה. מסובבים את האף ומורידים קצת מהירות. בעדינות, זה מסוק, לא קורקינט.', 'Hard turn at the next corner. Turn the nose and ease off the speed. Easy, it\'s a helicopter, not a scooter.'],
    sk_g9T: ['פנייה חדה בפינה הבאה. גוררים את המבט, האף בא אחריו. בעדינות, זה מסוק, לא קורקינט.', "Hard turn at the next corner. Drag your view and the nose follows. Easy, it's a helicopter, not a scooter."],
    sk_g10: ['עידו, הקיר! הקיר! ...יפה. לא היה קיר.', 'Ido, the wall! The wall! ...Nice. No wall.'],
    sk_g11: ['עידו, אני משלם על מחלקה ראשונה.', "Ido, I'm paying for first class."],
    sk_g12: ['אתה לא משלם על כלום, גפן.', "You're not paying for anything, Gefen."],
    sk_g13: ['גם לי הוא לא שילם. שמונה עשר אלף. לא שכחתי.', "He didn't pay me either. Eighteen thousand. I haven't forgotten."],
    sk_g14: ['אפשר לפתוח חלון? אה. אין חלון. אין דלת.', "Can I open a window? Oh. There's no window. There's no door."],
    sk_g15: ['תחזיק את החגורה ותפסיק לזוז, אתה משנה לי את מרכז הכובד.', "Hold your belt and stop moving, you're shifting my centre of gravity."],
    sk_g16: ['טבעת אחרונה, ואז הגג עם שני החברים שלך. הם מנופפים. או יורים. קשה לדעת מפה.', "Last ring, then the roof with your two friends. They're waving. Or shooting. Hard to tell from here."],
    /* ---- takeoff: the pick-up */
    sk_p1: ['עידו, זה יואב. שני קנים על הגגות מצפון לנו. הם מצמידים אותנו לרצפה.', "Ido, it's Yoav. Two nests on the roofs north of us. They've got us pinned."],
    sk_p2: ['תנחת עכשיו והם יחוררו אותך. מקלע: כפתור שמאלי. רקטות: ימני. מכוונים עם הכוונת.', "Land now and they'll shred you. Guns: left mouse button. Rockets: right. Aim with the reticle."],
    sk_p2S: ['תנחת עכשיו והם יחוררו אותך. מסובבים את האף אליהם ויורים. המקשים על המסך. מכוונים עם הכוונת.', 'Land now and they\'ll shred you. Turn the nose onto them and shoot. The keys are on screen. Aim with the reticle.'],
    sk_p2T: ['תנחת עכשיו והם יחוררו אותך. אש: המקלע. רקטות: הרקטות. מכוונים עם הכוונת.', "Land now and they'll shred you. FIRE for the guns, RKT for the rockets. Aim with the reticle."],
    sk_p3: ['ותזדרזו, נגמר לי הסנדוויץ׳.', 'And hurry, I ran out of sandwich.'],
    sk_p4: ['אחד ירד! עוד אחד!|ירד! עוד אחד מצפון!', 'One down! One more!|Down! One more to the north!'],
    sk_p5: ['הם שקטים! בואו קחו אותנו, אני רעב.', "They're quiet! Come get us, I'm starving."],
    sk_p6: ['נחת על הטבעת הצהובה. לאט וישר. E נוחת לבד, אם אתה פחדן.', 'Land on the yellow ring. Slow and level. E lands by itself, if you\'re chicken.'],
    sk_p6S: ['נחת על הטבעת הצהובה. לאט וישר. או שתלחץ נחיתה ונשר נוחת לבד, אם אתה פחדן.', 'Land on the yellow ring. Slow and level. Or hit land and NESHER does it by itself, if you\'re chicken.'],
    sk_p6T: ['נחת על הטבעת הצהובה. לאט וישר. "נחיתה" נוחת לבד, אם אתה פחדן.', 'Land on the yellow ring. Slow and level. LAND does it by itself, if you\'re chicken.'],
    sk_p7: ['אנחנו רואים אותך. הרוטור, עידו, יש פה מנוף!', 'We see you. The rotor, Ido, there\'s a crane here!'],
    sk_p8: ['נחתנו. כולם לעלות, יש לנו פגישה עם מלכה.', "We're down. Everybody in, we have a date with a queen."],
    sk_p9: ['נהוראי, תשאיר את הסנדוויץ׳.', 'Nehorai, leave the sandwich.'],
    sk_p10: ['אף פעם.', 'Never.'],
    sk_p11: ['ברוכים הבאים לנשר איירליינס. נעליים לא חובה.', 'Welcome to NESHER Airlines. Shoes optional.'],
    sk_p12: ['מי ריסס "מלך הספה" על הזנב?', 'Who sprayed "KING OF THE COUCH" on the tail?'],
    sk_p13: ['אמנות לא מסבירים, יואב.', "Art isn't explained, Yoav."],
    /* ---- takeoff: the Queen */
    sk_q1: ['ציפורים קטנות. לקחתם משהו שלי.', 'Little birds. You took something of mine.'],
    sk_q2: ['טכנית, שאלנו.', 'Technically, we borrowed it.'],
    sk_q3: ['אז אני אקח אותו בחזרה. בחתיכות.', "Then I'll take it back. In pieces."],
    sk_q4: ['למה יש לה מסוק שני? מי צריך שני מסוקים?', 'Why does she have a second helicopter? Who needs two helicopters?'],
    sk_q5: ['יש אנשים שיש להם שניים מהכול. לי אין אפילו נעל אחת.', "Some people have two of everything. I don't even have one shoe."],
    sk_q6: ['יש לה תותח ורקטות. אל תעמוד לה מול האף. כשמשהו ננעל עליך: F, נורים.', "She has a cannon and rockets. Don't sit in front of her nose. When something locks on you: F, flares."],
    sk_q6S: ['יש לה תותח ורקטות. אל תעמוד לה מול האף. כשמשהו ננעל עליך: נורים. ואם אתה איטי, הם יוצאים לבד.', 'She has a cannon and rockets. Don\'t sit in front of her nose. When something locks on you: flares. If you\'re slow, they go by themselves.'],
    sk_q6T: ['יש לה תותח ורקטות. אל תעמוד לה מול האף. כשמשהו ננעל עליך: "נורים".', "She has a cannon and rockets. Don't sit in front of her nose. When something locks on you: FLARE."],
    sk_q7: ['תסובב אותי אליה ואני עושה את השאר.', "Turn me towards her and I'll do the rest."],
    sk_q8: ['בנים! לעזור למלכה שלכם!', 'Boys! Help your queen!'],
    sk_q9: ['עוד שניים! מערב! אני עליהם!', "Two more! West! I'm on them!"],
    sk_q10: ['זה לוס אנג׳לס או מטס של יום העצמאות?', 'Is this LA or an air show?'],
    sk_q11: ['מספיק. עכשיו אני כועסת.', "Enough. Now I'm angry."],
    sk_q12: ['עכשיו? מה זה היה עד עכשיו?', 'Now? What was that until now?'],
    sk_q13: ['אני רוצה לרדת. מישהו? תחנה הבאה?', 'I want to get off. Anyone? Next stop?'],
    sk_b1: ['אם נשרוד את זה אני קונה נעליים. אולי.', "If we survive this I'm buying shoes. Maybe."],
    sk_b2: ['עוד צרור! עוד צרור אחד!', 'One more burst! Just one more!'],
    sk_b3: ['אני מרגיש את הבוריטו של הבוקר עולה לי למעלה.', "I can feel this morning's burrito coming up."],
    sk_b4: ['אתם טסים כמו תיירים!', 'You fly like tourists!'],
    sk_b5: ['היא נשברת. עוד קצת, עידו.', "She's breaking. A little more, Ido."],
    sk_b6: ['ציר אחד. ציר אחד יותר מאוטו. מה כבר.', "One axis. One more axis than a car. What's the big deal."],
    sk_b7: ['מי שנפצע, שיגיד לי. אני פה מאחורה.', "Anyone hurt, tell me. I'm back here."],
    sk_b8: ['כשאני אתפוס אותך, עידו, תצטרך מוסך חדש.', "When I catch you, Ido, you'll need a new garage."],
    sk_d1: ['לא, לא, לא! הציפור שלי!', 'No, no, no! My bird!'],
    sk_d2: ['היא נופלת! ...היא מסתובבת, היא לא נופלת. היא נוחתת?!', "She's falling! ...She's spinning, she's not falling. She's landing?!"],
    sk_d3: ['זה לא נגמר, עידו! אתה שומע?! אני יודעת איפה הסאני שלך גרה!', "This isn't over, Ido! You hear me?! I know where your Sunny lives!"],
    sk_d4: ['שומע ברור. גם הציפור שלך.', 'Loud and clear. So does your bird.'],
    sk_d5: ['כולם יודעים איפה אני גרה. זה כתוב על השלט.', 'Everyone knows where I live. It says so on the sign.'],
    sk_d6: ['עידו, זה היה... אני לא אגיד יפה. אני אגיד שאני חי.', "Ido, that was... I won't say beautiful. I'll say I'm alive."],
    sk_d7: ['טיסה יפה. עכשיו צאו ממרכז העיר לפני שמסוקי החדשות יעשו אתכם מפורסמים.', 'Nice flying. Now get out of downtown before the news helicopters make you famous.'],

    /* ---- airwar */
    sk_w1: ['ערב טוב, נשר. מאז שגנבתם לקוברות את המסוק, התנים חושבים שהקוברות גנבו להם את הארגז. כולם טועים, כולם חמושים.', 'Good evening, NESHER. Since you stole the Cobras\' helicopter, the Jackals think the Cobras stole their crate. Everyone\'s wrong, everyone\'s armed.'],
    sk_w2: ['אז... זה באשמתנו?', 'So... it\'s our fault?'],
    sk_w3: ['זה תמיד באשמתך, גפן. ואתה עדיין חייב לי שמונה עשר אלף.', "It's always your fault, Gefen. And you still owe me eighteen thousand."],
    sk_w4: ['שלוש משימות: השיירה, הקנים סביב המוסך, המשאיות על ה-99.', 'Three jobs: the convoy, the nests round the garage, the trucks on the 99.'],
    sk_w5: ['ויש לי מיניגאן. אז ארבע משימות.', 'And I have a minigun. So, four jobs.'],
    sk_w6: ['סימנתי לכם הכול. באיזה סדר שבא לכם. רק שהמוסך שלי יישאר עומד.', "I've marked it all. Any order you like. Just keep my garage standing."],
    sk_w7: ['טיפ: C מחליף מושב. אתה לוקח את המקלע של הדר ונשר מסתובב לבד. עוד C — המקלע של דולב. עוד אחד — חזרה להגה.', "Tip: C swaps seats. You take Hadar's gun and NESHER circles by himself. C again: Dolev's gun. Once more: back to the stick."],
    sk_w7T: ['טיפ: "מושב" מחליף מושב. אתה לוקח את המקלע של הדר ונשר מסתובב לבד. עוד פעם — המקלע של דולב. עוד פעם — חזרה להגה.', "Tip: SEAT swaps seats. You take Hadar's gun and NESHER circles by himself. Again: Dolev's gun. Once more: back to the stick."],
    sk_w8: ['רק שלא תשרוף לי את הקנה.', "Just don't burn out my barrel."],
    sk_w9: ['ואני? אני גם מקבל מקלע? יש!', 'And me? I get a gun too? Yes!'],
    sk_w10: ['הם זזים! שש מכוניות יוצאות מהמגרש, בדרך למוסך שלי!', "They're moving! Six vehicles out of the yard, heading for my garage!"],
    sk_w11: ['שש? אנחנו שישה.', "Six? There are six of us."],
    sk_w12: ['ומיניגאן אחד. יתרון לנו.', 'And one minigun. Advantage us.'],
    sk_w13: ['המוסך שלי בחצי!', 'My garage is at half!'],
    sk_w14: ['עידו, מכונת הקפה שלי שם בפנים!', 'Ido, my coffee machine is in there!'],
    sk_w15: ['הם ליד הדלת שלי! תעצור אותם!', "They're at my door! Stop them!"],
    sk_w16: ['ארבעה קנים על הגגות סביב המוסך. וחוליה על הפינה.', 'Four nests on the roofs round the garage. And a squad on the corner.'],
    sk_w17: ['קיבלתי. תן לי צד.', 'Copy. Give me a side.'],
    sk_w18: ['הגגות נקיים. תנחת במגרש שלי, בטבעת הצהובה. החבר׳ה שלי מעמיסים.', 'The roofs are clear. Land in my lot, the yellow ring. My guys load the gear.'],
    sk_w19: ['שני ארגזים של אריחי קרמיקה. אל תשאלו.', "Two crates of ceramic tiles. Don't ask."],
    sk_w20: ['אריחי קרמיקה עם הדק.', 'Ceramic tiles with a trigger.'],
    sk_w21: ['אריחים, הדר. של סבתא שלי.', "Tiles, Hadar. My grandmother's."],
    sk_w22: ['משאיות טילים על ה-99. כשאתה שומע צפצוף, הן ננעלו עליך. נורים: F.', "Launcher trucks on the 99. When you hear the tone, they've locked on you. Flares: F."],
    sk_w22T: ['משאיות טילים על ה-99. כשאתה שומע צפצוף, הן ננעלו עליך. "נורים".', "Launcher trucks on the 99. When you hear the tone, they've locked on you. FLARE."],
    sk_w23: ['מה זה הצפצוף הזה?!', "What's that beeping?!"],
    sk_w24: ['זה הצפצוף שסיפרתי לך עליו! נורים!', "That's the beeping I told you about! FLARES!"],
    sk_wd_convoy: ['השיירה גמורה. אתם מוזמנים לקפה. לא אתה, גפן.', "The convoy's done. You're all invited for coffee. Not you, Gefen."],
    sk_wd_nests: ['מועמס. תעופו, יש לי לקוחות.', 'Loaded. Off you go, I have customers.'],
    sk_wd_trucks: ['ה-99 נקי. הפקקים עדיין נוראיים.', 'The 99 is clear. The traffic is still terrible.'],
    sk_wdc_convoy: ['תנים בלי שיירה זה סתם כלבים.|זה בשביל מכונת הקפה.', 'Jackals without a convoy are just dogs.|That one was for the coffee machine.'],
    sk_wdc_nests: ['קרמיקה. בטח.|אני שם את היד על הארגז הזה.', 'Ceramics. Sure.|I call dibs on that crate.'],
    sk_wdc_trucks: ['שלום ולא להתראות, משאיות.|טילים על כביש מהיר. רק באל איי.', 'Bye, trucks. Don\'t write.|Rockets on a freeway. Only in LA.'],
    sk_w30: ['זה הכול. עכשיו הגבעות. האורכידאה על הרכס; תורידו את הארבעה בקניון מתחתיה.', "That's all of it. Now the hills. THE ORCHID is on the ridge; drop the four in the canyon below it."],
    sk_w31: ['עידו, הדר: אתם נשארים באוויר. אנחנו עולים ברגל.', 'Ido, Hadar: you stay in the air. We go up on foot.'],
    sk_w32: ['ברגל? יש לי שלושה מסוקים.', 'On foot? I own three helicopters.'],
    sk_w33: ['היו לך, גפן. היו.', 'You owned, Gefen. Owned.'],
    sk_wb1: ['תגידו, למטה הם יודעים שזה אנחנו?', 'Do they know down there that it\'s us?'],
    sk_wb2: ['מישהו רוצה חטיף? מצאתי בתא הכפפות של הקוברות.', "Anyone want a snack? Found it in the Cobras' glove box."],
    sk_wb3: ['כשזה ייגמר אני קונה את המסוק הזה.', "When this is over I'm buying this helicopter."],
    sk_wb4: ['הוא גנוב, גפן.', "It's stolen, Gefen."],
    sk_wb5: ['תתרכזו. שלוש משימות, אחר כך הגבעות.', 'Focus. Three jobs, then the hills.'],
    sk_wb6: ['לילה, אורות, מסוק... אמא שלי הייתה גאה. ואז הייתה מתעלפת.', 'Night, lights, a helicopter... my mom would be proud. Then she\'d faint.'],
    sk_wb7: ['אתם עדיין באוויר? טוב. אל תנחתו על המכונית שלי.', "Still in the air? Good. Don't land on my van."],
    sk_wb8: ['קר ברגליים פה למעלה.', "My feet are cold up here."],
    /* ---- to the hills */
    sk_c0: ['לגבעות. הקניון מתחת לאורכידאה.', 'To the hills. The canyon under THE ORCHID.'],
    sk_c1: ['יש למישהו אוכל? השארתי את הסנדוויץ׳ במגדל.', 'Anyone got food? I left my sandwich in the tower.'],
    sk_c2: ['אני השארתי נעליים בתל אביב. שומעים אותי מתלונן?', "I left my shoes in Tel Aviv. You hear me complaining?"],
    sk_c3: ['כל הזמן.', 'All the time.'],
    sk_c4: ['זה לא תלונות, זה פרשנות.', "That's not complaining, that's commentary."],
    sk_c5: ['אני עדיין קונה את המסוק הזה. שתדעו.', "I'm still buying this helicopter. Just so you know."],
    sk_c6: ['הוא עדיין גנוב.', "It's still stolen."],
    sk_c7: ['אז אני אקנה אותו בזול.', "Then I'll get it cheap."],
    sk_c8: ['תתרכזו. הקניון, הגנים, אגף השירות, החממה. שלושים דקות.', 'Focus. The canyon, the gardens, the service wing, the greenhouse. Thirty minutes.'],
    sk_c9: ['שימו לב: שני מסוקים שחורים יורדים מהגבעה. הגננים. האבטחה של האורכידאה.', 'Heads up: two black helicopters coming off the hill. The Gardeners. ORCHID security.'],
    sk_c10: ['מסוק לא מזוהה, אתם לא בתסריט שלי. נא לצאת מהפריים.', 'Unidentified helicopter, you are not in my script. Please exit the frame.'],
    sk_c11: ['מי זה?', "Who's that?"],
    sk_c12: ['הבמאי. הבעלים של המועדון. אף אחד לא ראה לו את הפרצוף.', 'The Director. He owns the club. Nobody has ever seen his face.'],
    sk_c13: ['אולי אין לו.', "Maybe he doesn't have one."],
    sk_c14: ['השמיים נקיים!', 'The sky is clear!'],
    sk_c15: ['נקודת ההורדה היא הטבעת הכחולה בקניון. תרחף נמוך, הם יורדים בחבלים.', 'The drop zone is the blue ring in the canyon. Hover low; they rope down.'],
    sk_c16: ['צוות קרקע, חבלים! אחד אחד!', 'Ground team, ropes! One at a time!'],
    sk_c17: ['דולב, החבל זה לא נדנדה!', "Dolev, the rope isn't a swing!"],
    sk_c18: ['צוות קרקע למטה. עידו, אל תתרחק.', "Ground team down. Ido, don't go far."],
    sk_c19: ['אני? אני אסתובב פה כמו מונית בשדה תעופה.', "Me? I'll be circling like a cab at the airport."],
    sk_c20: ['האדמה קרה. מי ידע שבגבעות קר.', 'The ground is cold. Who knew the hills get cold.'],
    sk_c21: ['מי ידע שצריך נעליים.', 'Who knew you need shoes.'],
    sk_c22: ['האורכידאה שלוש מאות מטר במעלה הקניון. בהצלחה. וגפן — ריבית.', 'THE ORCHID is three hundred metres up the canyon. Good luck. And Gefen: interest.'],

    /* ---- lift: THE ORCHID */
    sk_liCard: ['האורכידאה', 'THE ORCHID'], sk_liCardSub: ['23:40 · הגג פתוח', '23:40 · the roof is open'],
    sk_o_strain: ['החממה', 'The greenhouse'], sk_o_strainL: ['להחזיק את נשר בתוך הטבעת בזמן שהכננת מושכת', 'Hold NESHER inside the ring while the winch pulls'],
    sk_o_winch: ['כננת {p}%', 'Winch {p}%'], sk_o_stuck: ['תקועה', 'stuck'], sk_o_magnetL: ['להשמיד את משאית המגנט בחניה', 'Destroy the magnet truck in the motor court'],
    sk_o_free: ['הפוד באוויר', 'The POD is up'], sk_o_freeL: ['לטפס לטבעת שמעל המועדון ולהחזיק בה', 'Climb into the ring above the club and hold it'], sk_o_boardL: ['הארבעה מטפסים על הכבל', 'The four climb the cable'],
    sk_t_winch: ['הכננת מושכת', 'The winch is pulling'], sk_t_magnet: ['המגנט מחזיק את הרצפה', 'The magnet holds the floor'],
    sk_r1: ['רבותיי. הפוד הזה במשפחה שלי שלוש מאות שנה. תניחו אותו בעדינות ואף אחד לא ייפגע.', 'Gentlemen. That POD has been in my family for three hundred years. Put it down gently and nobody gets hurt.'],
    sk_r2: ['שלוש מאות שנה? יש לו שקע USB.', 'Three hundred years? It has a USB port.'],
    sk_r3: ['...תאורה! תנו לי תאורה על הגג!', '...Lights! Give me lights on that roof!'],
    sk_r4: ['עידו, הכבל מחובר. הרצפה מחזיקה אותה במלחציים מגנטיים. תמשוך, ואל תפסיק למשוך.', "Ido, the cable's on. The floor holds her with magnetic clamps. Pull, and don't stop pulling."],
    sk_r5: ['אני מושך. היא מושכת בחזרה.', "I'm pulling. She's pulling back."],
    sk_r6: ['תחזיק את נשר בתוך הטבעת. רווח מושך, הכננת עושה את השאר. מחוץ לטבעת הכננת מאבדת את מה שהרוויחה.', 'Keep NESHER inside the ring. Space pulls, the winch does the rest. Out of the ring, the winch loses what it gained.'],
    sk_r6T: ['תחזיק את נשר בתוך הטבעת. החץ למעלה מושך, הכננת עושה את השאר. מחוץ לטבעת הכננת מאבדת את מה שהרוויחה.', 'Keep NESHER inside the ring. The up arrow pulls, the winch does the rest. Out of the ring, the winch loses what it gained.'],
    sk_r7: ['רכבים עולים מהגבעה! אני עליהם!', "Cars coming up the hill! I'm on them!"],
    sk_r8: ['שתדעו, את הצ׳ק החוזר ההוא עוד לא כיסיתי.', 'For the record, I still haven\'t covered that bounced cheque.'],   // (join: a callback to the story's orchid bridge, which tells the membership)
    sk_r9: ['גפן, אתה עומד על קופסה שגנבנו מהמועדון שלך.', "Gefen, you're standing on a box we stole from your club."],
    sk_r10: ['שאלנו.', 'Borrowed.'],
    sk_s1: ['מלחציים אחד השתחרר! עוד שלושה!', 'Clamp one is off! Three to go!'],
    sk_s2: ['שניים! היא זזה!', "Two! She's moving!"],
    sk_s3: ['שלושה! עוד אחד, עידו, תן הכול!', 'Three! One more, Ido, give it everything!'],
    sk_s4: ['זה הצליל הכי יפה ששמעתי בחיים.', "That's the most beautiful sound I've ever heard."],
    sk_m1: ['כאן הגנן הראשי. מפעילים את המגנט. אף אחד לא יוצא עם הפוד.', 'Head Gardener. Engaging the magnet. Nobody leaves with the POD.'],
    sk_m2: ['הכננת נתקעה! יש משאית בחניה עם גנרטור, היא מחזיקה את הרצפה!', "The winch is stuck! There's a truck in the motor court with a generator. It's holding the floor!"],
    sk_m3: ['תשמיד את המשאית. מתוך הטבעת. אל תזוז ממנה.', "Kill the truck. From inside the ring. Don't leave it."],
    sk_m4: ['המשאית שלי.', 'The truck is mine.'],
    sk_m5: ['המגנט כבה! הכננת חזרה למשוך!', 'Magnet off! The winch is pulling again!'],
    sk_m7: ['עידו מחזיק את נשר לבד. C, תעבור לתותח של הדר ותוריד את המשאית.', 'Ido can hold NESHER by himself. Press C, take Hadar\'s gun and kill that truck.'],
    sk_m7T: ['עידו מחזיק את נשר לבד. SEAT, תעבור לתותח של הדר ותוריד את המשאית.', 'Ido can hold NESHER by himself. Tap SEAT, take Hadar\'s gun and kill that truck.'],
    sk_m6: ['עידו, אל תרפה עכשיו.', "Ido, don't let go now."],
    sk_h1: ['מסוק גננים מהמזרח. הם יורים עליך כמו על ברווז במטווח.', "Gardener helicopter from the east. They're shooting at you like a duck in a shooting gallery."],
    sk_h2: ['אני הברווז?', "I'm the duck?"],
    sk_h3: ['אתה הברווז. אני הצייד. תחזיק יציב.', "You're the duck. I'm the hunter. Hold steady."],
    sk_lb1: ['אני לא מרגיש את הרגליים. אה, זה כי אין לי נעליים.', "I can't feel my feet. Oh, that's because I have no shoes."],
    sk_lb2: ['מישהו ראה את הסנדוויץ׳ שלי? השארתי אותו על הקופסה.', 'Anyone seen my sandwich? I left it on the box.'],
    sk_lb3: ['אם אבא שלי שומע על זה, אני מת. אם הוא לא שומע, אני עשיר.', "If my dad hears about this, I'm dead. If he doesn't, I'm rich."],
    sk_lb4: ['עידו, אנחנו על הקופסה. ממש על הקופסה. תזכור את זה כשאתה טס.', "Ido, we're on the box. Literally on the box. Remember that when you fly."],
    sk_lb5: ['מי ליהק אתכם? אני רוצה שמות!', 'Who cast you people? I want names!'],
    sk_lb6: ['עוד קצת, עידו. היא מתרוממת.', "A bit more, Ido. She's coming up."],
    sk_t1: ['היא משתחררת!', "She's tearing free!"],
    sk_t2: ['אנחנו עפים! אנחנו על קופסה ועפים!', "We're flying! We're on a box and we're flying!"],
    sk_t3: ['לא! לא! זה לא בתסריט! קאט! קאט!', "No! No! That's not in the script! Cut! CUT!"],
    sk_f1: ['היא באוויר. תטפס לטבעת למעלה, רחוק מהגג, ותן להם לעלות.', "She's in the air. Climb to the ring up top, clear of the roof, and let them climb in."],
    sk_f2: ['היא כבדה. ממש כבדה. מה יש בה?', "She's heavy. Really heavy. What's in it?"],
    sk_f3: ['זהב, מזומן וסרטים. הסרטים הכי כבדים.', 'Gold, cash and films. The films are the heaviest.'],
    sk_f4: ['משגר בחניה! כשאתה שומע צפצוף: F, נורים!', 'Launcher in the motor court! When you hear the tone: F, flares!'],
    sk_f4T: ['משגר בחניה! כשאתה שומע צפצוף: "נורים"!', 'Launcher in the motor court! When you hear the tone: FLARE!'],
    sk_f5: ['עוד גנן באוויר! אני רואה אותו!', 'Another Gardener in the air! I see him!'],
    sk_bo1: ['לטפס! אחד אחד! על הכבל!', 'Climb! One at a time! Up the cable!'],
    sk_bo2: ['יחף על כבל פלדה. תכתבו את זה על המצבה שלי.', 'Barefoot on a steel cable. Put that on my tombstone.'],
    sk_bo3: ['אני לא עוזב את הסנדוויץ׳.', "I'm not leaving the sandwich."],
    sk_bo4: ['ידיים! תנו לי יד!', 'Hands! Give me your hand!'],
    sk_bo5: ['מחלקה ראשונה, אמרתי!', 'First class, I said!'],
    sk_e1: ['כולם בפנים? תספרו את עצמכם.', 'Everyone in? Count yourselves.'],
    sk_e2: ['אחד!', 'One!'],
    sk_e3: ['שתיים.', 'Two.'],
    sk_e4: ['שלוש, ואני רוצה חלון.', 'Three, and I want a window.'],
    sk_e5: ['ארבע. שישה בסך הכול, וארבעים מיליון בקופסה. סע, עידו.', 'Four. Six all told, and forty million in the box. Go, Ido.'],
    /* ---- escape */
    sk_esCard: ['הבריחה', 'THE ESCAPE'], sk_esCardSub: ['הפוד מתחת לבטן · חצות', 'The POD under the belly · midnight'],
    sk_twCard: ['בין המגדלים', 'BETWEEN THE TOWERS'], sk_twCardSub: ['מרכז העיר · חצות', 'Downtown · midnight'],
    sk_wsCard: ['הוואדי', 'THE WASH'], sk_wsCardSub: ['תעלת הבטון, עד הים', 'The concrete channel, down to the sea'],
    sk_poCard: ['הנמל', 'THE PORT'], sk_poCardSub: ['שקנאי הזהב · 00:20', 'GOLDEN PELICAN · 00:20'],
    sk_o_canyon: ['במורד הקניון', 'Down the canyon'], sk_o_towers: ['בין המגדלים', 'Between the towers'], sk_o_wash: ['לאורך הוואדי', 'Along THE WASH'], sk_o_port: ['הנמל', 'The port'],
    sk_o_ringsL: ['לעבור בטבעות עם הפוד ({a}/{b})', 'Through the rings with the POD ({a}/{b})'], sk_o_podL: ['הפוד {p}%', 'POD {p}%'],
    sk_o_cobL: ['מסוקי הקוברה ({n})', 'Cobra helicopters ({n})'], sk_o_dirL: ['להבריח את המסוק של הבמאי', "Drive off the Director's gunship"], sk_o_deckL: ['להניח את הפוד על הסיפון, בתוך הטבעת', 'Set the POD down on the deck, inside the ring'],
    sk_salvo: ['הוא נועל על הפוד! להזיז אותו!', 'He is locking on the POD! Move it!'],
    sk_x1: ['נשר, כאן סאני. הנמל, הספינה "שקנאי הזהב". הקניון, המגדלים, הוואדי, הים. בלי עצירות.', 'NESHER, Sunny. The port, the ship GOLDEN PELICAN. The canyon, the towers, THE WASH, the sea. No stops.'],
    sk_x2: ['ובלי לשבור את הקופסה.', 'And without breaking the box.'],
    sk_x3: ['אתם לוקחים את הסרט שלי? אז תקבלו סוף. סוף רע.', "You're taking my film? Then you get an ending. A bad one."],
    sk_x4: ['למה תמיד סוף רע? פעם אחת סוף טוב.', 'Why always a bad ending? Just once, a happy one.'],
    sk_x5: ['במורד הקניון, לאט. הפוד תלוי שנים-עשר מטר מתחתיך: תשאיר לו מקום מעל הסלעים, ותן לו להירגע לפני כל טבעת.', 'Down the canyon, slowly. The POD hangs twelve metres under you: leave it room over the rocks, and let it settle before each ring.'],
    sk_x6: ['שני גננים מאחורינו!', 'Two Gardeners behind us!'],
    sk_x7: ['למטרה יש מטען תלוי. לכוון לכבל.', 'Target has a sling load. Aim for the cable.'],
    sk_x8: ['לכבל?! היו עליו אנשים לפני דקה!', 'The cable?! There were people on it a minute ago!'],
    sk_x9: ['רכבי שיגור בעמק. צפצוף זה נורים.', 'Launcher SUVs in the valley. A tone means flares.'],
    sk_x10: ['השמיים נקיים. לעיר.', 'Sky is clear. Into the city.'],
    sk_tw1: ['בין המגדלים, לא מעליהם: למעלה יש מסוקי חדשות ומשטרה. במסדרון, עידו. בעדינות.', 'Between the towers, not over them: up there are news choppers and police. Down the corridor, Ido. Gently.'],
    sk_tw2: ['ציפורים קטנות. אני רואה אתכם. וגם הבנים שלי על הגגות.', 'Little birds. I see you. So do my boys on the roofs.'],
    sk_tw3: ['המלכה! מה שלום הגב?', "Your Majesty! How's the back?"],
    sk_tw4: ['תשאל את המסוק שלך עוד דקה.', 'Ask your helicopter in a minute.'],
    sk_tw5: ['קנים על הגגות, משני הצדדים!', 'Nests on the roofs, both sides!'],
    sk_tw6: ['אם מישהו נפגע, אני פה. אם הקופסה נפגעת, אני לא אחראי.', "If anyone's hit, I'm here. If the box is hit, I'm not responsible."],
    sk_tw7: ['שני מסוקי קוברה מאחורי המגדל!', 'Two Cobra helicopters behind the tower!'],
    sk_tw8: ['למה לכולם פה יש מסוקים?!', 'Why does everyone here have a helicopter?!'],
    sk_tw9: ['לי היו שלושה.', 'I had three.'],
    sk_tw10: ['יצאתם ממרכז העיר. עכשיו מזרחה, לוואדי.', "You're out of downtown. Now east, to THE WASH."],
    sk_ws1: ['הוואדי: תעלת בטון עד הנמל. נמוך מעליה, ואף בניין לא בדרך.', 'THE WASH: a concrete channel all the way to the port. Stay low over it and no building is in the way.'],
    sk_ws2: ['כאן שן. הפוד הזה שלנו. תנים, לתעלה!', 'Tooth here. That POD is ours. Jackals, into the channel!'],
    sk_ws3: ['שן? שוב? חשבתי שסגרנו איתו במגרש.', 'Tooth? Again? I thought we settled up with him at the yard.'],
    sk_ws4: ['שן לא סוגר חשבונות. שן פותח חדשים.', "Tooth doesn't settle accounts. Tooth opens new ones."],
    sk_ws5: ['אז שיעמוד בתור. אחרי סאני.', 'Then he can get in line. Behind Sunny.'],
    sk_ws6: ['טנדרים בתעלה! הם נוסעים בתוך התעלה!', "Pickups in the channel! They're driving IN the channel!"],
    sk_ws7: ['משגרים של הגננים על הגדה. נורים מוכנים.', 'Gardener launchers on the bank. Flares ready.'],
    sk_ws8: ['תנים, קוברות, גננים. כל לוס אנג׳לס רוצה את הקופסה שלנו.', 'Jackals, Cobras, Gardeners. All of LA wants our box.'],
    sk_ws9: ['כי יש בה סנדוויץ׳.', "Because there's a sandwich in it."],
    sk_ws10: ['הם נלחמים זה בזה על הגדה. שיהיה להם בכיף.', "They're fighting each other on the bank. Let them have fun."],
    sk_dr1: ['גבירותיי ורבותיי. המערכה השלישית.', 'Ladies and gentlemen. Act three.'],
    sk_dr2: ['מסוק שחור. גדול. מאוד.', 'Black helicopter. Big. Very.'],
    sk_dr3: ['את הסוף אני תמיד מצלם בעצמי.', 'I always shoot the ending myself.'],
    sk_dr4: ['גם אנחנו.', 'So do we.'],
    sk_dr5: ['הוא כבד וחמוש, אבל איטי. תשמור מרחק, תן להדר לעבוד, ואל תעמוד לו מול האף. C מעביר אותך למקלע.', "He's heavy and armed, but slow. Keep your distance, let Hadar work, and don't sit in front of his nose. C puts you on the gun."],
    sk_dr5T: ['הוא כבד וחמוש, אבל איטי. תשמור מרחק, תן להדר לעבוד, ואל תעמוד לו מול האף. "מושב" מעביר אותך למקלע.', "He's heavy and armed, but slow. Keep your distance, let Hadar work, and don't sit in front of his nose. SEAT puts you on the gun."],
    sk_dr6: ['שחקני משנה! עכשיו!', 'Supporting cast! Now!'],
    sk_dr7: ['הוא קרא לניצבים!', 'He called in the extras!'],
    sk_dr8: ['אם אני לא מקבל את הפוד, אף אחד לא מקבל.', "If I can't have the POD, nobody can."],
    sk_dr9: ['הוא מכוון לפוד! תזיז אותו! תזיז!', "He's aiming at the POD! Move it! Move!"],
    sk_dr10: ['טילים על הפוד!|הוא שוב מכוון לקופסה!', 'Rockets on the POD!|He is going for the box again!'],
    sk_dr11: ['פספס! פספס!|הקופסה בסדר!', 'Missed! Missed!|The box is fine!'],
    sk_do1: ['...זה לא הסוף שכתבתי.', "...That's not the ending I wrote."],
    sk_do2: ['הוא בורח! מעשן ובורח!', "He's running! Smoking and running!"],
    sk_do3: ['קאט. נצלם את זה שוב. בקרוב.', "Cut. We'll reshoot. Soon."],
    sk_do4: ['תשאיר את הקופסה מחוץ לזה.', 'Leave the box out of it.'],
    sk_dk1: ['הספינה מתחתיך. לאט על הסיפון, בתוך הטבעת הצהובה. לאט, עידו. לאט.', 'The ship is under you. Down slowly onto the deck, inside the yellow ring. Slowly, Ido. Slowly.'],
    sk_dk2: ['הנדנוד. תן לו להירגע.', 'The swing. Let it settle.'],
    sk_dk3: ['נגענו! נגענו בספינה!', 'We touched! We touched the ship!'],
    sk_dk4: ['הקופסה על הסיפון. חבר׳ה... עשיתם את זה.', 'The box is on the deck. Guys... you did it.'],
    sk_dk5: ['עכשיו אני יכול לקנות את המסוק.', 'Now I can buy the helicopter.'],
    sk_dk6: ['הוא עדיין גנוב, גפן.', "It's still stolen, Gefen."],
    sk_xb1: ['הפוד מתנדנד כמו סבתא שלי בחתונות.', 'The POD swings like my grandma at weddings.'],
    sk_xb2: ['עידו, אני מרגיש כל טבעת בבטן.', 'Ido, I feel every ring in my stomach.'],
    sk_xb3: ['תגידו, יש לנו ביטוח על הקופסה?', 'Tell me, do we have insurance on the box?'],
    sk_xb4: ['תסתכלו למטה. כל העיר רואה אותנו.', 'Look down. The whole city can see us.'],
    sk_xb5: ['אתה ממשיך לטוס, אני ממשיך לירות.', 'You keep flying, I keep shooting.'],
    sk_xb6: ['הקפה מוכן כשתנחתו. לא בשבילך, גפן.', "Coffee's ready when you land. Not for you, Gefen."],
    sk_xb7: ['אוטו עם עוד ציר אחד. ועם קופסה.', 'A car with one more axis. And a box.'],
    sk_xb8: ['אני רוצה להגיד משהו מרגש, אבל אני מפחד שאני אקיא.', "I want to say something moving, but I'm afraid I'll throw up."],
    sk_ph1: ['הפוד נפגע!|הקופסה! תיזהר עם הקופסה!|זה היה קיר, עידו!', 'The POD took a hit!|The box! Careful with the box!|That was a wall, Ido!'],
    sk_ph2: ['הפוד בקושי מחזיק. עוד מכה רצינית ואין קופסה.', "The POD is barely holding. One more hard knock and there's no box."],
  };
  SK.STR = STR;
  window.HSky4 = SK;
})();
