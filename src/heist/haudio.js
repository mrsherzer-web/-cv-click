/* HAudio — procedural WebAudio for chapter 2, "THE BIG SCORE".
 *
 * Built on AudioSys (src/audio.js). Every sound is routed into AudioSys.sfxBus or AudioSys.musicBus,
 * so the global mute, the compressor, the brick-wall limiter and suspend/resume keep working.
 * No samples: the flat-12 engine, tyres, sirens, the rainy night city, stings and three
 * synthwave scores are all synthesized. Chapter 4 ("THE BATTLE OF KATZIR") adds its gadgets, the Swarm, portals, Titan
 * and the other Idos, a village ambience and four more scores. Chapter 3's mission 2 ("SHESH-BESH") adds the bar and the house
 * job: their sounds, two scores ('lounge', 'creep'), the crowd / suburb scene beds and muffle() for the walk-in.
 * Chapter 3's mission 4 ("LOS ANGELES") adds the gunfire, the helicopter, the gangs' yards and the club: see the last part of this header.
 *
 * Every public function is a safe no-op until AudioSys.init() has run (from a user gesture),
 * and while AudioSys.live() is false. Continuous voices (engine, skid, siren) fade out on their own
 * if the game stops calling them for ~0.35 s, so a paused or crashed frame loop never leaves a stuck drone.
 *
 * ================================ CHAPTER 3, MISSION 4 "LOS ANGELES" - THE API AS BUILT ================================
 * Additive: nothing older changed (heli(), jet(), engineVoice(), every older sfx / track / bed render as before).
 *
 * 1. PLACED ONE-SHOTS   HAudio.sfx(name, o)
 *    o = { x, y, z }  world metres, the listener is Heist.camera (its matrixWorld)   - or -   { dist, pan }   - or neither (at the ear)
 *        + vol 0..2, intensity 0..1, pitch (x, 0.4..2.5), occl 0..1 (a wall / a roof in the way: duller and 45% quieter), per-sound keys.
 *    HAudio does ALL the distance work - never scale vol by distance: the level (a reference distance and a roll-off per kind), the
 *    air's lowpass, the stereo place, the wet share, a dist / 343 s delay (ramped in between 40 and 60 m, full beyond), the far
 *    variants of the guns and the blasts (the crack goes, a thud and its slap-back stay), out of earshot = not played at all.
 *    Earshot: gunfire 900 m (full level inside 7 m), blasts 3500 m (22 m), impacts / glass / voices 300 m (5 m), small foley 80 m
 *    (2.5 m), big machines 2800 m (18 m). The player's own feedback is never placed.
 *    The gap of each name (GAP) is passed by a clearly nearer one (1.5 x the level of the last that played).
 *    Names (all in HAudio.sfxNames):
 *      firearms   gunPistol gunSmg gunRifle gunShotgun gunSniper gunLmg gunMounted gunGl rocketFire
 *      handling   dryFire  reloadOut / reloadIn / reloadBolt (kind: 'pump' | 'belt')  shellTink (kind: 'shotgun')  grenadePin
 *                 grenadeBounce (intensity: how hard)
 *      blasts     explSmall explBig (intensity: size; fire: false = no burning after)  explFar (never nearer than far; without a
 *                 position: a blast somewhere in the city)
 *      impacts    bulletWhiz hitBody hitMetal hitConcrete hitGlass hitDirt glassBig ricochet meleeHit
 *      the squad  pickupAmmo pickupHealth armorBreak downed reviveUp  abilityOn (kind: 'eye' | 'suppress' | 'focus' | 'tip' |
 *                 'medic' | 'oops')  hitMarker (head: true)  killMarker  radioChirp (kind: 'out')
 *      the heli   heliStart (about 7.5 s; duration scales it; start the two loops ~2.5 s in)  heliAlarm (kind: 'low' | 'fire')
 *                 heliHit (intensity: how many rounds)  heliCrash  lockTone (one beep per call, intensity = how tight the lock)
 *                 lockWarn  flare (intensity: how many)  hookClunk (open: true = the release)  jetFlyby (duration, default 5 s)
 *      the yard   craneMagnet (kind: 'on' | 'off' | 'grab')  carCrush (about 3 s; kind: 'drop' = a car let go)  metalGroan (duration)
 *      the club   vaultClamp (open: false = it bites)  crowdPanic (about 4 s; intensity: how many)  sprayCan (duration)  cashRiffle
 *      the port   shipHorn (duration, default 2.6 s)
 *    Every loop below is ALSO a one-shot of the same name: sfx('heliRotor', { ..., duration }) holds it that long (1.5 s by
 *    default, 0.3 s for gunAuto / minigunFire) - so minigunFire, rocketFly, heliTurbine, tyreScreech ... are in sfxNames too.
 *
 * 2. LOOPS   var h = HAudio.loop(name, o)  ->  { set(o), stop(fade = 0.3) }, or null when audio is not ready / the name is unknown
 *    o = { x, y, z | dist, pan, level 0..2, rate 0..1, load 0..1, cabin 0..1, kind, pitch, occl }. set(o) changes what it is given
 *    and keeps the rest; call it every frame with the position. HAudio.loopNames lists them:
 *      gunAuto      kind 'pistol' | 'smg' | 'rifle' | 'lmg' | 'mounted' | 'shotgun' | 'sniper' | 'minigun'; the rounds are the same
 *                   ones the single shots play, and the tail rings out when it stops (keep stop()'s fade short).
 *      minigunFire  rate 0..1 = 1300..3200 rounds a minute      minigunSpin  rate = barrel speed
 *      rocketFly, missileFly (doppler from the handle's own movement)
 *      heliTurbine  rate = N1, load = collective, cabin      heliRotor  rate = rotor rpm, load = blade slap, cabin, kind 'light' | 'heavy'
 *      carEngine (kind 'van' | 'pickup' | 'suv' | 'muscle' | 'sport'), bikeEngine, truckEngine   rate = rpm, load = throttle
 *      tyreScreech  level = how hard, rate = how high      winch  rate = speed, load      cableStrain  load (strands ping near the limit)
 *      sprinkler, alarmClub
 *
 * 3. BEDS   HAudio.ambience(level, { la, yard, sky, club, port, night })   each 0..1, a key left out = 0, all 0 = off.
 * 4. MUSIC  HAudio.music('la_day' | 'la_deal' | 'la_fight' | 'la_chase' | 'la_air' | 'la_war' | 'la_orchid' | 'la_heist' | 'la_dawn'),
 *    all looped, all with musicIntensity 0..3 layers (la_orchid from outside the club: muffle(0.85)).
 *    Each has a RECORDED loop in assets/m4/audio/<name>.mp3, played when it is there and decoded (the synth score otherwise and as the
 *    stand-in while it loads): see "the RECORDED soundtrack" above music(). HAudio.musicLoad(name) -> Promise<bool> loads one ahead;
 *    HAudio.debug().music -> { name, mode 'rec' | 'synth' | 'wait', t, loading, held, ... }.
 *
 * DIFFERENCES FROM LA_SPEC B3 (what a caller must know):
 *  - gunAuto's `rate` is the rate of fire in rounds per minute / 1000 (0.66 = 660 rpm; a plain rpm above 4 is understood too), not
 *    a 0..1 dial. A 'mounted' gun asked for 950 rpm or more IS the door minigun (gun.js clamps the minigun's 1500 rpm to 1).
 *  - set() returns true, and false once the handle has ended (stop(), stopAll(), a new audio context): drop it and ask for a new one.
 *  - A handle that is not set for 0.5 s fades out and SLEEPS (a paused game); the next set() wakes it. Only stop() / stopAll() end it.
 *  - Real voices are capped per name (gunAuto 8, rocketFly / missileFly 4, heliRotor 4, heliTurbine 3, carEngine 5, bikeEngine 4,
 *    truckEngine 3, the rest 2..3). More handles than that is fine: the nearest / loudest sound, the others are silent and take
 *    over when there is room. More than 96 live handles: the stalest is ended.
 *  - The delay starts ramping in at 40 m (the spec said 60 m: it is complete there), so nothing jumps as a fight moves away.
 *  - The busy-battle limiter is two things: every shot / blast lowers the next ones while a lot is going on (the player's own gun,
 *    inside 10 m, never by more than 3 dB), and all gunfire and blasts share one limiter bus in front of the game's compressor.
 *    Lab: thirty automatic weapons + single shots + grenades + a rocket over la_fight at intensity 3 peak at -1.5 dBFS, 0 clipped.
 *  - `club` is also a key of the home city's bed. It is the LA club only in a call without any of the city's keys (rain, wind,
 *    crowd, suburb, birds, crickets, booms, village); a call with la / yard / sky / port is always LA. The LA beds are a scene
 *    of their own: they let the city bed and mission 3's beds go, and a plain ambience(level > 0, {...city keys}) lets them go.
 *    A plain ambience(0) / ambience(0, {}) switches them off too; the engine's own interior call (level 0 WITH the city's keys)
 *    leaves them alone.
 *  - Extra, not in the spec: `occl`, `pitch`, `night` (la: crickets for birds), the `kind`s above, HAudio.loopNames,
 *    HAudio._test.la4() -> { loops, real, rounds, battle }.
 *  - tyreScreech existed only as skid() (the player's car): it is a loop here. carEngine is a loop of its own, not engine().
 *  - While muted: sfx are not played, loops and beds hold at zero and come back on unmute.
 */
var HAudio = (typeof HAudio === 'object' && HAudio && HAudio.__isHAudio) ? HAudio : (function () {
  'use strict';

  /* ================================================================ basics */
  var S = null;            // per-AudioContext state (rebuilt if AudioSys.ctx changes)
  var timer = null;        // housekeeping + music scheduler (setInterval 25 ms)
  var manual = false;      // test hook: tick() is driven by hand (OfflineAudioContext renders)
  var lastSfx = {};
  var pendingI = 0;        // music intensity requested before the context existed
  var TAU = Math.PI * 2;
  // mix levels (calibrated against chapter 1's score/SFX through AudioSys's compressor + limiter)
  var LV = { engine: 0.28, road: 0.55, siren: 0.6 };
  // per-SFX trims (measured peak targets: UI ~-16 dBFS, gameplay ~-8, big stings ~-3 after the limiter)
  var TRIM = { beep: 2.6, hackOk: 3.2, hackFail: 1.4, checkpoint: 2.8, ui: 3, type: 7, coin: 4, whoosh: 4, riser: 3.2, starDown: 2.8,
    horn: 2.4, scrape: 2.2, cash: 1.8, bigCash: 1.7, busted: 0.75, wasted: 0.75, heistComplete: 0.78, missionComplete: 0.78 };

  function AS() { return (typeof AudioSys !== 'undefined') ? AudioSys : null; }
  function num(x, d) { x = +x; return (x === x && isFinite(x)) ? x : d; }      // NaN/undefined safe
  function clamp(x, a, b) { x = num(x, a); return x < a ? a : x > b ? b : x; }
  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(arr) { return arr[(Math.random() * arr.length) | 0]; }
  function seeded(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  // smooth parameter move; ignores non-finite targets (setTargetAtTime throws on them)
  function glide(p, v, t, tc) { if (isFinite(v)) p.setTargetAtTime(v, t, tc > 0.0005 ? tc : 0.0005); }
  // freeze a param at its current value so new automation can start at t (works without cancelAndHoldAtTime)
  function holdAt(p, t) {
    if (p.cancelAndHoldAtTime) { try { p.cancelAndHoldAtTime(t); return; } catch (e) {} }
    var v = p.value; p.cancelScheduledValues(t); p.setValueAtTime(v, t);
  }

  function enabled() { var a = AS(); return !!(a && a.enabled); }
  function ready() {
    var a = AS();
    if (!a || !a.ctx || !a.sfxBus || !a.musicBus) return false;
    if (!a.live()) return false;
    if (!S || S.ctx !== a.ctx) build(a);
    return !!S;
  }
  function now() { return S.ctx.currentTime; }

  /* ---------------------------------------------------------------- buffers & waves */
  function noiseBuf(c, secs, kind, chans) {
    var len = Math.floor(c.sampleRate * secs), b = c.createBuffer(chans, len, c.sampleRate);
    for (var ch = 0; ch < chans; ch++) {
      var d = b.getChannelData(ch), b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0, peak = 0, i, w;
      for (i = 0; i < len; i++) {
        w = Math.random() * 2 - 1;
        if (kind === 'pink') {          // Paul Kellet's pink filter
          b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
          b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
          d[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362; b6 = w * 0.115926;
        } else if (kind === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last; }
        else d[i] = w;
        if (Math.abs(d[i]) > peak) peak = Math.abs(d[i]);
      }
      var k = 0.95 / (peak || 1); for (i = 0; i < len; i++) d[i] *= k;
      // seamless loop: crossfade the last 20 ms into the start
      var xf = Math.floor(c.sampleRate * 0.02);
      for (i = 0; i < xf; i++) { var u = i / xf; d[len - xf + i] = d[len - xf + i] * (1 - u) + d[i] * u; }
    }
    return b;
  }
  // band-limited, perfectly periodic random wobble (1..30 Hz) for engine jitter / squeal flutter.
  // computed at 1 kHz (phasor recurrence, no per-sample trig) and linearly interpolated: ~2 ms instead of ~200
  function smoothBuf(c) {
    var secs = 4, len = Math.floor(c.sampleRate * secs), b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0), r = seeded(99);
    var CP = 4000, cp = new Float32Array(CP + 1), k, i, peak = 0;
    for (k = 4; k <= 120; k += 1 + ((r() * 2) | 0)) {
      var amp = 1 / Math.sqrt(k), ph = r() * TAU, cr = Math.cos(ph), ci = Math.sin(ph), wr = Math.cos(TAU * k / CP), wi = Math.sin(TAU * k / CP);
      for (i = 0; i < CP; i++) { cp[i] += amp * ci; var nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr; }
    }
    cp[CP] = cp[0];
    for (i = 0; i < CP; i++) if (Math.abs(cp[i]) > peak) peak = Math.abs(cp[i]);
    var step = CP / len;
    for (i = 0; i < len; i++) { var x = i * step, j = x | 0, u = x - j; d[i] = (cp[j] * (1 - u) + cp[j + 1] * u) / peak; }
    return b;
  }
  // stereo impulse response: early reflections + exponentially decaying, darkening noise tail
  function irBuf(c, secs, rt60, pre, bright) {
    var sr = c.sampleRate, len = Math.floor(sr * secs), b = c.createBuffer(2, len, sr), p0 = Math.floor(sr * pre);
    var dec = Math.exp(-6.9 / (rt60 * sr)), dk = Math.exp(-2.2 / sr), fade = Math.floor(sr * 0.05);
    for (var ch = 0; ch < 2; ch++) {
      var d = b.getChannelData(ch), lp = 0, r = seeded(17 + ch * 31), env = 1, kk = bright;
      for (var i = p0; i < len; i++) {
        lp += ((r() * 2 - 1) - lp) * (kk + 0.04);          // gets darker as it decays
        d[i] = lp * env * (i > len - fade ? (len - i) / fade : 1);
        env *= dec; kk *= dk;
      }
      for (var e = 0; e < 7; e++) { var at = p0 + Math.floor(sr * (0.006 + r() * 0.07)); if (at < len) d[at] += (r() < 0.5 ? -1 : 1) * (0.5 - e * 0.05); }
    }
    return b;
  }
  // one engine cycle (720 deg of crank) of a flat-12: 12 exhaust pulses, two banks that differ a little,
  // per-cylinder variation -> energy at the half-firing order gives the V8-ish growl on top of the smooth wail
  function engineWave(c) {
    var N = 2048, H = 200, x = new Float32Array(N), r = seeded(1234), cyl = 12, wid = 0.30 / cyl, k, i, h;
    for (k = 0; k < cyl; k++) {
      var amp = ((k & 1) ? 0.74 : 1) * (0.86 + 0.28 * r()), pos = (k + (r() - 0.5) * 0.12) / cyl;
      var i0 = Math.floor(pos * N), span = Math.ceil(wid * 2.4 * N) + 2;
      for (var q = 0; q < span; q++) {
        i = (i0 + q) % N;
        var dd = i / N - pos; dd -= Math.floor(dd); var u = dd / wid;
        if (u < 1) { var sn = Math.sin(Math.PI * Math.pow(u, 0.6)); x[i] += amp * sn * sn; }
        else if (u < 2.4) x[i] -= amp * 0.3 * Math.sin(Math.PI * (u - 1) / 1.4);
      }
    }
    var re = new Float32Array(H + 1), im = new Float32Array(H + 1);
    for (h = 1; h <= H; h++) {      // DFT bin h via phasor recurrence
      var sr = 0, si = 0, cr = 1, ci = 0, wr = Math.cos(TAU * h / N), wi = Math.sin(TAU * h / N);
      for (i = 0; i < N; i++) { sr += x[i] * cr; si += x[i] * ci; var nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr; }
      re[h] = 2 * sr / N; im[h] = 2 * si / N;
    }
    return c.createPeriodicWave(re, im);
  }
  function oddWave(c, n, even, roll) {      // square-ish: siren speakers, alarms
    var re = new Float32Array(n + 1), im = new Float32Array(n + 1);
    for (var k = 1; k <= n; k++) im[k] = (k & 1) ? 1 / Math.pow(k, roll) : even / k;
    return c.createPeriodicWave(re, im);
  }
  function shapeCurve(drive, asym) {
    var n = 1024, cv = new Float32Array(n), norm = Math.tanh(drive);
    for (var i = 0; i < n; i++) { var x = i / (n - 1) * 2 - 1; cv[i] = (Math.tanh(drive * (x + asym)) - Math.tanh(drive * asym)) / norm; }
    return cv;
  }

  /* ---------------------------------------------------------------- graph */
  function build(a) {
    hardReset();
    var c = a.ctx;
    S = { ctx: c, pn: 0, on: 0, voices: {}, tracks: [], recs: [], cur: null, musI: pendingI, duck: false, reap: [], mfx: null, sfxVerb: null, echo: null, step: { ph: 0, last: -1, lr: 1 } };
    S.sfxOut = c.createGain(); S.sfxOut.connect(a.sfxBus);
    S.musOut = c.createGain();
    // AudioSys runs music through a 5.2 kHz lowpass (lo-fi for chapter 1); a shelf restores some synthwave air
    var shelf = c.createBiquadFilter(); shelf.type = 'highshelf'; shelf.frequency.value = 3600; shelf.gain.value = 6;
    S.musOut.connect(shelf); shelf.connect(a.musicBus); S.shelf = shelf;
    S.contBus = c.createGain(); S.contBus.connect(S.sfxOut);
    S.pn = 4;
    newGen();
    S.white = noiseBuf(c, 2, 'white', 1);
    S.pink = noiseBuf(c, 3, 'pink', 2);
    S.brown = noiseBuf(c, 3, 'brown', 2);
    S.smooth = smoothBuf(c);
    S.wSiren = oddWave(c, 15, 0.12, 1.15);
    S.wSoft = oddWave(c, 9, 0.3, 1.6);
    S.cSoft = shapeCurve(1.6, 0.06);
    S.cHard = shapeCurve(4, 0.12);
    S.hasPan = typeof c.createStereoPanner === 'function';
  }
  // one-shot "generation": stopAll swaps it so already-scheduled future notes go silent
  function newGen() {
    var c = S.ctx, g = { dry: c.createGain(), verb: c.createGain() };
    g.dry.connect(S.sfxOut); g.verb.gain.value = 1; g.verb.connect(sfxVerbIn());
    S.gen = g; S.pn += 2;
  }
  function sfxVerbIn() {
    if (S.sfxVerb) return S.sfxVerb.input;
    var c = S.ctx, v = S.sfxVerb = {};
    v.input = c.createGain();
    v.conv = c.createConvolver(); v.conv.buffer = S.irSfx || (S.irSfx = irBuf(c, 1.1, 0.95, 0.012, 0.55));
    v.ret = c.createGain(); v.ret.gain.value = 0.5;
    v.input.connect(v.conv); v.conv.connect(v.ret); v.ret.connect(S.sfxOut);
    S.pn += 3;
    return v.input;
  }
  // street slap-back for sirens / horns bouncing between the hotels
  function echoIn() {
    if (S.echo) return S.echo.input;
    var c = S.ctx, e = S.echo = {};
    e.input = c.createGain(); e.d = c.createDelay(1); e.d.delayTime.value = 0.14; e.fb = c.createGain(); e.fb.gain.value = 0.32;
    e.lp = c.createBiquadFilter(); e.lp.type = 'lowpass'; e.lp.frequency.value = 2200;
    e.out = c.createGain(); e.out.gain.value = 0.55;
    e.input.connect(e.d); e.d.connect(e.lp); e.lp.connect(e.fb); e.fb.connect(e.d); e.lp.connect(e.out); e.out.connect(S.sfxOut);
    S.pn += 5;
    return e.input;
  }
  function mkPan(c, p) {
    if (S.hasPan) { var n = c.createStereoPanner(); n.pan.value = clamp(p, -1, 1); return n; }
    var g = c.createGain(); g.pan = { value: 0, setTargetAtTime: function () {}, setValueAtTime: function () {}, linearRampToValueAtTime: function () {}, cancelScheduledValues: function () {} }; return g;
  }

  /* ---------------------------------------------------------------- one-shot primitives (counted, self-cleaning) */
  var OS_CAP = 72;
  function room(prio) { return S.on < (prio ? OS_CAP : OS_CAP * 0.55); }
  var shotName = '';       // test hook: which sfx the one-shots being created belong to (_test.attr)
  var costK = 1;           // budget weight of the one-shots being created (1 = a node each; see SFX.explosion)
  // mission 2's sounds start their envelopes from a zeroed gain: a source scheduled between two sample frames otherwise leaks its
  // first (interpolated) sample at the gain's default 1 - a one-sample spike after a highpass. (Off for everything older: unchanged.)
  var zg = false;
  function finish(src, nodes) {
    var st = S, n = costK < 1 ? Math.max(1, Math.round(nodes.length * costK)) : nodes.length, by = st.byName, nm = shotName; st.on += n; if (by) by[nm] = (by[nm] || 0) + n;
    src.onended = function () { st.on -= n; if (by) by[nm] -= n; for (var i = 0; i < nodes.length; i++) { try { nodes[i].disconnect(); } catch (e) {} } };
  }
  function route(out, o, nodes) {
    var c = S.ctx, dest = o.dest || S.gen.dry, node = out;
    if (o.pan != null && o.pan !== 0) { var p = mkPan(c, o.pan); node.connect(p); node = p; nodes.push(p); }
    node.connect(dest);
    if (o.verb) { var s = c.createGain(); s.gain.value = o.verb; node.connect(s); s.connect(o.verbDest || S.gen.verb); nodes.push(s); }
    if (o.echo) { var e = c.createGain(); e.gain.value = o.echo; node.connect(e); e.connect(echoIn()); nodes.push(e); }
  }
  // envelope: linear attack a, optional hold, exponential decay over d
  function envelope(g, t, a, hold, d, v) {
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + a);
    if (hold) g.gain.setValueAtTime(v, t + a + hold);
    g.gain.exponentialRampToValueAtTime(0.0005, t + a + hold + d);
    g.gain.linearRampToValueAtTime(0, t + a + hold + d + 0.01);
    return t + a + hold + d + 0.03;
  }
  function filt(c, f) {
    var n = c.createBiquadFilter(); n.type = f.type || 'lowpass'; n.frequency.value = f.f; n.Q.value = f.q != null ? f.q : 0.7;
    if (f.g != null) n.gain.value = f.g;
    return n;
  }
  // o: t, f, f1, sweep, type|wave, det, a, hold, d, v, flt{type,f,f1,q,dur}, dest, pan, verb, echo
  function tone(o) {
    var c = S.ctx, t = o.t != null ? o.t : now(), src = c.createOscillator(), g = c.createGain(), nodes = [src, g], head = src;
    if (zg) g.gain.value = 0;
    if (o.wave) src.setPeriodicWave(o.wave); else src.type = o.type || 'sine';
    src.frequency.setValueAtTime(o.f, t);
    if (o.f1 != null && o.f1 !== o.f) {
      if (o.lin) src.frequency.linearRampToValueAtTime(o.f1, t + (o.sweep || o.d));
      else src.frequency.exponentialRampToValueAtTime(Math.max(1, o.f1), t + (o.sweep || o.d));
    }
    if (o.det) src.detune.value = o.det;
    if (o.flt) {
      var f = filt(c, o.flt); nodes.push(f);
      if (o.flt.f1 != null) f.frequency.exponentialRampToValueAtTime(Math.max(20, o.flt.f1), t + (o.flt.dur || o.d));
      src.connect(f); head = f;
    }
    head.connect(g);
    var end = envelope(g, t, o.a || 0.004, o.hold || 0, o.d || 0.2, o.v);
    route(g, o, nodes);
    src.start(t); src.stop(end); finish(src, nodes);
    return g;
  }
  // o: t, buf, rate, rate1, a, hold, d, v, flt{...}, flt2{...}, dest, pan, verb, echo
  function noise(o) {
    var c = S.ctx, t = o.t != null ? o.t : now(), src = c.createBufferSource(), g = c.createGain(), nodes = [src, g], head = src;
    if (zg) g.gain.value = 0;
    src.buffer = o.buf || S.white; src.loop = true;
    src.playbackRate.setValueAtTime(o.rate || 1, t);
    if (o.rate1) src.playbackRate.exponentialRampToValueAtTime(o.rate1, t + (o.d || 0.2));
    var fl = [o.flt, o.flt2];
    for (var i = 0; i < 2; i++) {
      if (!fl[i]) continue;
      var f = filt(c, fl[i]); nodes.push(f);
      if (fl[i].f1 != null) {
        if (fl[i].lin) f.frequency.linearRampToValueAtTime(fl[i].f1, t + (fl[i].dur || o.d));
        else f.frequency.exponentialRampToValueAtTime(Math.max(20, fl[i].f1), t + (fl[i].dur || o.d));
      }
      head.connect(f); head = f;
    }
    head.connect(g);
    var end = envelope(g, t, o.a || 0.002, o.hold || 0, o.d || 0.2, o.v);
    route(g, o, nodes);
    src.start(t, Math.random() * 1.5); src.stop(end); finish(src, nodes);
    return g;
  }
  // inharmonic struck metal / bell: a few sine partials
  function bell(t, f, partials, d, v, o) {
    o = o || {};
    for (var i = 0; i < partials.length; i++) {
      var p = partials[i];
      tone({ t: t, f: f * p[0], d: d * p[2], a: 0.002, v: v * p[1], dest: o.dest, pan: o.pan, verb: o.verb, echo: o.echo });
    }
  }
  // short polyphonic synth-brass chord for stings: detuned saws through an opening lowpass
  function brass(t, notes, dur, v, o) {
    o = o || {};
    var c = S.ctx, lp = c.createBiquadFilter(), g = c.createGain(), nodes = [lp, g], srcs = [];
    lp.type = 'lowpass'; lp.Q.value = o.q || 1.2;
    var f0 = o.cut0 || 500, f1 = o.cut1 || 3200;
    lp.frequency.setValueAtTime(f0, t); lp.frequency.exponentialRampToValueAtTime(f1, t + (o.open || 0.08));
    lp.frequency.exponentialRampToValueAtTime(Math.max(200, o.cutEnd || f0 * 1.4), t + dur);
    notes.forEach(function (m, i) {
      for (var k = -1; k <= 1; k += 2) {
        var s = c.createOscillator(); s.type = o.type || 'sawtooth'; s.frequency.value = mtof(m); s.detune.value = k * (o.spread || 9) + (i - 1.5) * 2;
        if (o.bend) s.detune.linearRampToValueAtTime(s.detune.value + o.bend, t + dur);
        s.connect(lp); srcs.push(s); nodes.push(s);
      }
    });
    lp.connect(g);
    var end = envelope(g, t, o.a || 0.012, o.hold != null ? o.hold : dur * 0.35, dur * 0.65, v / Math.sqrt(notes.length * 2));
    route(g, o, nodes);
    srcs.forEach(function (s) { s.start(t); s.stop(end); });
    finish(srcs[0], nodes);
  }

  /* ================================================================ continuous voices */
  function V(name) {
    var v = { name: name, nodes: [], srcs: [], dead: false, seen: now(), killAt: 0 };
    S.voices[name] = v; wake(); return v;
  }
  function vn(v, node) { v.nodes.push(node); S.pn++; return node; }
  function vg(v, val, dest) { var g = vn(v, S.ctx.createGain()); g.gain.value = val; if (dest) g.connect(dest); return g; }
  function vf(v, type, f, q, dest) { var n = vn(v, S.ctx.createBiquadFilter()); n.type = type; n.frequency.value = f; n.Q.value = q; if (dest) n.connect(dest); return n; }
  function vo(v, type, f, dest) {
    var o = vn(v, S.ctx.createOscillator()); if (typeof type === 'string') o.type = type; else o.setPeriodicWave(type);
    o.frequency.value = f; if (dest) o.connect(dest); v.srcs.push(o); return o;
  }
  function vnoise(v, buf, rate, dest) {
    var s = vn(v, S.ctx.createBufferSource()); s.buffer = buf; s.loop = true; s.playbackRate.value = rate || 1;
    if (dest) s.connect(dest); s._off = Math.random() * (buf.duration - 0.1); v.srcs.push(s); return s;
  }
  function vstart(v, t) { v.srcs.forEach(function (s) { s.start(t, s._off || 0); }); }
  function vkill(v) {
    if (!v || v.dead) return;
    v.dead = true;
    v.srcs.forEach(function (s) { try { s.stop(); } catch (e) {} });
    v.nodes.forEach(function (n) { try { n.disconnect(); } catch (e) {} });
    S.pn -= v.nodes.length; v.nodes = []; v.srcs = [];
    if (S.voices[v.name] === v) delete S.voices[v.name];
  }
  // fade a voice's master gain to 0 and tear it down if it stays silent
  function vrelease(v, t, tc, after) { glide(v.out.gain, 0, t, tc); if (v.road) glide(v.road.gain, 0, t, tc); v.on = false; if (!v.killAt) v.killAt = t + (after || 1.2); }

  /* ---------------------------------------------------------------- engine */
  function engineBuild() {
    var v = V('engine'), c = S.ctx;
    v.out = vg(v, 0, S.contBus);               // on/off fade (to LV.engine)
    v.shift = vg(v, 1, v.out);                 // ignition-cut dips on upshift, rev limiter
    // exhaust core: pulse-train oscillator -> drive -> soft clip -> roughness AM -> tracking lowpass -> pipe resonances
    if (!S.wEngine) S.wEngine = engineWave(c);
    v.osc = vo(v, S.wEngine, 800 / 120);
    v.drive = vg(v, 1); v.osc.connect(v.drive);
    v.shaper = vn(v, c.createWaveShaper()); v.shaper.curve = S.cSoft; v.shaper.oversample = '2x'; v.drive.connect(v.shaper);
    v.am = vg(v, 1); v.shaper.connect(v.am);
    v.lp = vf(v, 'lowpass', 1200, 0.8); v.am.connect(v.lp);
    v.pk1 = vf(v, 'peaking', 150, 0.9); v.pk1.gain.value = 5; v.lp.connect(v.pk1);
    v.pk2 = vf(v, 'peaking', 560, 1.6); v.pk2.gain.value = 4; v.pk1.connect(v.pk2);
    v.ex = vg(v, 0.3, v.shift); v.pk2.connect(v.ex);
    // second exhaust bank, an octave of growl below the firing order
    v.sub = vo(v, 'triangle', 40); v.subG = vg(v, 0.2, v.shift); v.sub.connect(v.subG);
    // combustion jitter (pitch + amplitude), periodic band-limited random
    v.jit = vnoise(v, S.smooth, 1); v.jitP = vg(v, 12); v.jit.connect(v.jitP); v.jitP.connect(v.osc.detune); v.jitP.connect(v.sub.detune);
    v.jitA = vg(v, 0.1); v.jit.connect(v.jitA); v.jitA.connect(v.am.gain);
    // induction roar: pink noise through a resonant band that tracks rpm
    v.nz = vnoise(v, S.pink, 1);
    v.inBp = vf(v, 'bandpass', 600, 3.5); v.nz.connect(v.inBp); v.inG = vg(v, 0, v.shift); v.inBp.connect(v.inG);
    // road: tyre rumble, wet-asphalt spray hiss and wind - independent of the engine being on
    v.road = vg(v, LV.road, S.contBus);
    v.tyBp = vf(v, 'bandpass', 300, 1.1); v.nz.connect(v.tyBp); v.tyG = vg(v, 0, v.road); v.tyBp.connect(v.tyG);
    v.wetHp = vf(v, 'highpass', 2400, 0.6); v.nz.connect(v.wetHp); v.wetG = vg(v, 0, v.road); v.wetHp.connect(v.wetG);
    v.wBp = vf(v, 'bandpass', 700, 0.5); v.nz.connect(v.wBp); v.wG = vg(v, 0, v.road); v.wBp.connect(v.wG);
    vstart(v, now());
    v.gear = null; v.thr = 0; v.rpm = 800; v.on = false; v.override = 0; v.popT = 0;
    return v;
  }
  function enginePop(t, big) {
    noise({ t: t, d: big ? 0.07 : 0.04, a: 0.001, v: big ? 0.5 : rnd(0.18, 0.34), flt: { type: 'bandpass', f: rnd(700, 1800), q: 0.9 }, verb: 0.15, echo: 0.2 });
    tone({ t: t, f: rnd(80, 120), f1: 40, d: 0.06, a: 0.001, v: big ? 0.45 : 0.25 });
  }
  function gearClunk(t, v) {      // gated-shifter clack + driveline thunk
    noise({ t: t, d: 0.018, a: 0.001, v: 0.12 * v, flt: { type: 'bandpass', f: 2400, q: 3 } });
    tone({ t: t + 0.004, f: 120, f1: 70, d: 0.06, a: 0.002, v: 0.22 * v });
  }
  function engine(p) {
    if (!ready()) return;
    p = p || {};
    if (engVoice === 'hyper' || p.voice === 'hyper') { var fv = S.voices.engine; if (fv && !fv.dead && !fv.killAt) { holdAt(fv.out.gain, now()); vrelease(fv, now(), 0.05, 0.5); fv.override = 0; } hyper(p); return; }   // mission 3: the NOX
    var v = S.voices.engine, t = now();
    var on = !!p.on && enabled(), rpm = clamp(p.rpm != null ? p.rpm : 800, 300, 9000), thr = clamp(p.throttle, 0, 1), spd = Math.abs(num(p.speed, 0));
    var gear = p.gear != null ? (p.gear | 0) : null;
    if (!v) { if (!on && spd < 0.5) return; v = engineBuild(); }
    v.seen = t;
    if (on || (spd >= 0.5 && enabled())) v.killAt = 0; else if (!v.killAt) v.killAt = t + 1.5;
    if (t < v.override) { v.on = on; v.rpm = rpm; v.thr = thr; v.gear = gear; return; }
    var r = rpm / 7500;
    // road noise (rainy streets) even when coasting with the engine off
    var sp = Math.min(1, spd / 40);
    glide(v.tyBp.frequency, 180 + spd * 9, t, 0.08);
    glide(v.road.gain, LV.road, t, 0.05);
    glide(v.tyG.gain, enabled() ? sp * 0.22 : 0, t, 0.08);
    glide(v.wetHp.frequency, 2000 + spd * 25, t, 0.1);
    glide(v.wetG.gain, enabled() ? Math.min(1, spd / 25) * 0.075 : 0, t, 0.1);
    glide(v.wBp.frequency, 500 + spd * 14, t, 0.15);
    glide(v.wG.gain, enabled() ? Math.min(0.32, Math.pow(spd / 60, 2) * 0.22) : 0, t, 0.15);
    if (!on) {
      if (v.on) { // shut down: revs sag as it dies
        glide(v.osc.frequency, 260 / 120, t, 0.25); glide(v.sub.frequency, 260 / 20, t, 0.25);
      }
      v.on = false;
      glide(v.out.gain, 0, t, 0.12);
      return;
    }
    if (!v.on) glide(v.out.gain, LV.engine, t, 0.05);
    v.on = true;
    var tc = rpm >= v.rpm ? 0.03 : 0.07;     // revs fall a bit slower than they climb (flywheel inertia)
    glide(v.osc.frequency, rpm / 120, t, tc);
    glide(v.sub.frequency, rpm / 20, t, tc);
    glide(v.drive.gain, 0.9 + thr * 2.6 + r * 0.8, t, 0.05);
    glide(v.am.gain, 1, t, 0.05);
    glide(v.jitP.gain, 4 + 20 * (1 - Math.min(1, r)) * (0.6 + 0.4 * thr), t, 0.1);
    glide(v.jitA.gain, 0.06 + 0.22 * thr, t, 0.1);
    glide(v.lp.frequency, 380 + rpm * 0.42 + thr * (500 + rpm * 0.38), t, 0.05);
    glide(v.ex.gain, 0.16 + 0.26 * thr + 0.12 * Math.min(1, r), t, 0.04);
    glide(v.subG.gain, (0.16 + 0.12 * thr) * Math.max(0.25, 1 - r * 0.8), t, 0.05);
    glide(v.inBp.frequency, Math.min(5000, rpm / 10 * 2.4 + 200), t, 0.04);
    glide(v.inG.gain, thr * (0.05 + 0.1 * Math.min(1, r)), t, 0.05);
    // rev limiter bounce
    if (rpm > 7350 && thr > 0.7) glide(v.shift.gain, (Math.floor(t * 15) & 1) ? 0.45 : 1, t, 0.006);
    else if (t > v.shiftUntil || !v.shiftUntil) glide(v.shift.gain, 1, t, 0.02);
    // gear change: ignition cut on upshift, burble on downshift
    if (gear != null && v.gear != null && gear !== v.gear && gear > 0 && v.gear > 0) {
      if (gear > v.gear) {
        v.shift.gain.cancelScheduledValues(t);
        glide(v.shift.gain, 0.3, t, 0.008); glide(v.shift.gain, 1, t + 0.08, 0.035); v.shiftUntil = t + 0.2;
        if (thr > 0.4 && Math.random() < 0.7) enginePop(t + 0.03, true);
      } else { for (var i = 0; i < 3; i++) enginePop(t + 0.04 + i * rnd(0.05, 0.09), false); }
      gearClunk(t, 0.6);
    }
    v.gear = gear;
    // overrun crackle: lift off the throttle at high revs
    if (v.thr > 0.55 && thr < 0.2 && rpm > 3200 && room()) {
      var n = 2 + ((Math.random() * 4) | 0), tt = t + 0.05;
      for (var k = 0; k < n; k++) { tt += rnd(0.04, 0.14); enginePop(tt, false); }
    } else if (thr < 0.15 && rpm > 4200 && t > v.popT && Math.random() < 0.03 && room()) { enginePop(t, false); v.popT = t + 0.08; }
    v.thr = thr; v.rpm = rpm;
  }
  function engineStart() {
    var v = S.voices.engine || engineBuild(), t = now();
    // starter motor: geared whirr, chopped by the compression strokes
    var c = S.ctx, st = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain(), am = c.createOscillator(), amg = c.createGain();
    st.type = 'sawtooth'; st.frequency.setValueAtTime(70, t); st.frequency.linearRampToValueAtTime(110, t + 0.5);
    lp.type = 'lowpass'; lp.frequency.value = 1400; lp.Q.value = 2;
    am.type = 'square'; am.frequency.setValueAtTime(8, t); am.frequency.linearRampToValueAtTime(13, t + 0.5); amg.gain.value = 0.11;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.13, t + 0.03); g.gain.setValueAtTime(0.13, t + 0.5); g.gain.linearRampToValueAtTime(0, t + 0.62);
    am.connect(amg); amg.connect(g.gain); st.connect(lp); lp.connect(g); g.connect(S.gen.dry);
    st.start(t); am.start(t); st.stop(t + 0.65); am.stop(t + 0.65); finish(st, [st, lp, g, am, amg]);
    // catch: the flat-12 barks to 4000 rpm and settles to idle
    var tc = t + 0.55, o = v.osc.frequency, s = v.sub.frequency;
    [o, s, v.out.gain, v.lp.frequency, v.drive.gain, v.ex.gain, v.shift.gain].forEach(function (p) { holdAt(p, t); });
    v.out.gain.linearRampToValueAtTime(0, t + 0.03); v.out.gain.setValueAtTime(0, tc - 0.01); v.out.gain.linearRampToValueAtTime(LV.engine, tc + 0.02);
    v.shift.gain.linearRampToValueAtTime(1, t + 0.03);
    o.setValueAtTime(350 / 120, tc); o.exponentialRampToValueAtTime(4200 / 120, tc + 0.2); o.setTargetAtTime(950 / 120, tc + 0.22, 0.28);
    s.setValueAtTime(350 / 20, tc); s.exponentialRampToValueAtTime(4200 / 20, tc + 0.2); s.setTargetAtTime(950 / 20, tc + 0.22, 0.28);
    v.lp.frequency.setValueAtTime(900, tc); v.lp.frequency.linearRampToValueAtTime(3800, tc + 0.2); v.lp.frequency.setTargetAtTime(900, tc + 0.22, 0.3);
    v.drive.gain.setValueAtTime(3.5, tc); v.drive.gain.setTargetAtTime(1.2, tc + 0.25, 0.3);
    v.ex.gain.setValueAtTime(0.42, tc); v.ex.gain.setTargetAtTime(0.2, tc + 0.25, 0.3);
    enginePop(tc + 0.21, true);
    v.override = tc + 1.1; v.on = true; v.killAt = 0; v.seen = tc + 1.1; v.thr = 0; v.rpm = 950;
  }

  /* ---------------------------------------------------------------- tyre screech */
  function skidBuild() {
    var v = V('skid');
    v.out = vg(v, 0, S.contBus);
    v.flut = vg(v, 1, v.out);                                         // stick-slip flutter (AM target)
    // the squeal: two rubber "voices" whose pitch wobbles fast, through a resonant band
    v.sq = vo(v, 'sawtooth', 1050); v.sq2 = vo(v, 'sawtooth', 1050 * 1.49);
    v.sqBp = vf(v, 'bandpass', 1900, 2.2); v.sq.connect(v.sqBp); v.sq2G = vg(v, 0.5, v.sqBp); v.sq2.connect(v.sq2G);
    v.sqG = vg(v, 0.42, v.flut); v.sqBp.connect(v.sqG);
    // rubber-on-asphalt hiss
    v.nz = vnoise(v, S.white, 1);
    v.bp1 = vf(v, 'bandpass', 1500, 5); v.nz.connect(v.bp1); v.g1 = vg(v, 0.7, v.flut); v.bp1.connect(v.g1);
    v.wob = vnoise(v, S.smooth, 7); v.wobP = vg(v, 120); v.wob.connect(v.wobP); v.wobP.connect(v.sq.detune); v.wobP.connect(v.sq2.detune);
    v.wobA = vg(v, 0.4); v.wob.connect(v.wobA); v.wobA.connect(v.flut.gain);
    vstart(v, now());
    return v;
  }
  function skid(amount) {
    if (!ready()) return;
    var a = enabled() ? clamp(amount, 0, 1) : 0, v = S.voices.skid, t = now();
    if (!v) { if (a < 0.02) return; v = skidBuild(); }
    v.seen = t;
    if (a < 0.02) { if (!v.killAt) vrelease(v, t, 0.05, 1.5); return; }
    v.killAt = 0;
    glide(v.out.gain, Math.pow(a, 1.1) * 0.5, t, 0.035);
    glide(v.sq.frequency, 880 + a * 420, t, 0.06); glide(v.sq2.frequency, (880 + a * 420) * 1.49, t, 0.06);
    glide(v.sqBp.frequency, 1500 + a * 900, t, 0.06);
    glide(v.bp1.frequency, 1200 + a * 600, t, 0.06);
  }

  /* ---------------------------------------------------------------- police siren (US wail / yelp) */
  function sirenBuild() {
    var v = V('siren'), c = S.ctx;
    v.out = vg(v, 0); v.pan = vn(v, mkPan(c, 0)); v.out.connect(v.pan); v.pan.connect(S.contBus);
    v.lp = vf(v, 'lowpass', 4000, 0.7, v.out);
    v.horn = vf(v, 'peaking', 1400, 1.2, v.lp); v.horn.gain.value = 5;
    v.shape = vn(v, c.createWaveShaper()); v.shape.curve = S.cSoft; v.shape.connect(v.horn);
    v.o1 = vo(v, S.wSiren, 700); v.g1 = vg(v, 0.55, v.shape); v.o1.connect(v.g1);
    v.o2 = vo(v, S.wSiren, 700 * 1.012); v.g2 = vg(v, 0.3, v.shape); v.o2.connect(v.g2);
    v.echo = vg(v, 0.3); v.out.connect(v.echo); v.echo.connect(echoIn());
    v.next = now() + 0.02; v.mode = 'wail'; v.left = 2; v.lo = 640; v.hi = 1460;
    v.o1.frequency.setValueAtTime(v.lo, v.next); v.o2.frequency.setValueAtTime(v.lo * 1.012, v.next);
    vstart(v, now());
    return v;
  }
  function sirenSchedule(t) {
    var v = S.voices.siren; if (!v || v.dead || v.killAt) return;
    while (v.next < t + 0.3) {
      if (v.left <= 0) {
        if (v.force) v.mode = v.force;
        else if (v.mode === 'wail') v.mode = Math.random() < 0.75 ? 'yelp' : 'wail';
        else v.mode = Math.random() < 0.8 ? 'wail' : 'yelp';
        v.left = v.mode === 'wail' ? 1 + ((Math.random() * 2) | 0) : 10 + ((Math.random() * 10) | 0);
      }
      var up = v.mode === 'wail' ? 1.75 : 0.12, dn = v.mode === 'wail' ? 2.35 : 0.16, t0 = v.next;
      [[v.o1, 1], [v.o2, 1.012]].forEach(function (oo) {
        var f = oo[0].frequency;
        f.setValueAtTime(v.lo * oo[1], t0);
        f.exponentialRampToValueAtTime(v.hi * oo[1], t0 + up);
        f.linearRampToValueAtTime(v.lo * oo[1], t0 + up + dn);
      });
      v.next = t0 + up + dn; v.left--;
    }
  }
  function siren(level, pan, pitch, opts) {
    if (!ready()) return;
    var l = enabled() ? clamp(level, 0, 1) : 0, v = S.voices.siren, t = now();
    if (!v) { if (l < 0.01) return; v = sirenBuild(); }
    v.seen = t;
    v.force = opts && (opts.mode === 'wail' || opts.mode === 'yelp') ? opts.mode : null;
    if (l < 0.01) { if (!v.killAt) vrelease(v, t, 0.15, 2); return; }
    if (v.killAt) {                     // revived while fading: resync the sweep pattern
      v.killAt = 0;
      if (v.next < t) { [v.o1, v.o2].forEach(function (o) { holdAt(o.frequency, t); }); v.next = t + 0.01; v.left = 0; }
    }
    var pt = clamp(pitch != null ? pitch : 1, 0.5, 2), cents = 1200 * Math.log(pt) / Math.LN2;
    glide(v.out.gain, (l * l * 0.36 + l * 0.04) * LV.siren, t, 0.05);
    glide(v.pan.pan, clamp(pan, -1, 1) * 0.85, t, 0.05);
    glide(v.o1.detune, cents, t, 0.05); glide(v.o2.detune, cents, t, 0.05);
    glide(v.lp.frequency, 1600 + l * l * 6000, t, 0.08);                  // distance: air soaks up the highs
    glide(v.echo.gain, 0.18 + (1 - l) * 0.5, t, 0.1);                       // ...and more of it is reflections
  }

  /* ---------------------------------------------------------------- night city ambience */
  function ambBuild() {
    var v = V('amb');
    v.out = vg(v, 0, S.contBus);
    v.nb = vnoise(v, S.brown, 0.9);
    v.tBp = vf(v, 'bandpass', 230, 0.7); v.nb.connect(v.tBp); v.tG = vg(v, 0.32, v.out); v.tBp.connect(v.tG);       // distant traffic wash
    v.np = vnoise(v, S.pink, 1);
    v.rHp = vf(v, 'highpass', 3200, 0.5); v.np.connect(v.rHp); v.rG = vg(v, 0.15, v.out); v.rHp.connect(v.rG);     // light rain hiss
    v.wBp = vf(v, 'bandpass', 520, 0.9); v.np.connect(v.wBp); v.wG = vg(v, 0.06, v.out); v.wBp.connect(v.wG);      // wind between the towers
    v.lfo = vo(v, 'sine', 0.07); v.lfoF = vg(v, 260); v.lfo.connect(v.lfoF); v.lfoF.connect(v.wBp.frequency);
    v.lfoA = vg(v, 0.1); v.lfo.connect(v.lfoA); v.lfoA.connect(v.tG.gain);
    vstart(v, now());
    v.level = 0; v.rain = 1; v.club = 0; v.next = now() + rnd(2, 4); v.drip = now() + 0.3; v.beat = 0; v.bs = 0;
    return v;
  }
  // level 0..1; opts: { rain 0..1 (default 1), wind 0..1 (0.6), club 0..1 (0: a muffled beat from a hotel party) }
  // chapter 4: passing birds / crickets / booms (or village: true) swaps the night city for open country - no traffic wash, horns,
  // sirens or cars: birds 0..1 (chirps, a warbler, a palm dove), crickets 0..1, booms 0..1 (a battle beyond the hill)
  // mission 2: { crowd 0..1 } (the bar) or { suburb 0..1 } (the villa's street) play a scene bed of their own instead (see scene())
  function ambience(level, opts) {
    if (!ready()) return;
    if (opts && (opts.crowd != null || opts.suburb != null) && scene(level, opts)) return;
    if (bed3Has(opts)) { bed3(level, opts); return; }     // mission 3: { beach, apartment, sea, airfield }
    if (bedLAHas(opts)) { bedLA(level, opts); return; }   // mission 4: { la, yard, sky, port } (+ club)
    var l = enabled() ? clamp(level, 0, 1) : 0, v = S.voices.amb, t = now(), fresh = false;
    if (l >= 0.01) sceneOff(t);            // the city bed is back: a scene bed gives way
    if (l >= 0.01) bed3City(t);            // ...and so do mission 3's apartment / sea / airfield (the beach stays)
    if (l >= 0.01 || bedLAOff(opts)) bedLACity(t);     // ...and mission 4's beds (a plain ambience(0) too)
    if (!v) { if (l < 0.01) return; v = ambBuild(); fresh = true; }
    v.seen = t;
    if (l < 0.01) { if (!v.killAt) vrelease(v, t, 0.4, 3); v.level = 0; return; }
    v.killAt = 0; v.level = l;
    opts = opts || {};
    v.rain = clamp(opts.rain != null ? opts.rain : 1, 0, 1);
    v.club = clamp(opts.club, 0, 1);
    var vil = opts.village != null ? !!opts.village : (opts.birds != null || opts.crickets != null || opts.booms != null);
    v.birds = vil ? clamp(opts.birds, 0, 1) : 0; v.crickets = vil ? clamp(opts.crickets, 0, 1) : 0; v.booms = vil ? clamp(opts.booms, 0, 1) : 0;
    if (vil !== !!v.village) { v.village = vil; glide(v.tG.gain, vil ? 0 : 0.32, t, fresh ? 0.005 : 0.5); glide(v.lfoA.gain, vil ? 0 : 0.1, t, fresh ? 0.005 : 0.5); }
    if (v.crickets > 0.01 && !v.cG) cricketsBuild(v, t);
    if (v.cG) glide(v.cG.gain, v.crickets * 0.15, t, 0.5);
    var wind = clamp(opts.wind != null ? opts.wind : 0.6, 0, 1);
    glide(v.out.gain, l * 0.6, t, 0.4);
    glide(v.rG.gain, 0.03 + v.rain * 0.2, t, 0.5);
    glide(v.wG.gain, 0.02 + wind * 0.09, t, 0.5);
  }
  // (chapter 8) let one bed go and leave the others as they are: 'city' (the home city / open country), 'scene' (crowd, suburb),
  // 'coast' (beach, apartment, sea, airfield), 'la'. ambience() lets a bed go only as a side effect of starting another one, and not
  // every pair is covered (the airfield does not let Los Angeles go, a plain ambience(0) leaves the airfield and the crowd on)
  function bedOff(name) {
    if (!ready()) return;
    var t = now(), v;
    if (name === 'scene') sceneOff(t);
    else if (name === 'la') bedLACity(t);
    else if (name === 'coast') { v = S.voices.bed3; if (v && !v.dead && !v.killAt) { vrelease(v, t, 0.6, 3); v.lv = {}; } }
    else if (name === 'city') { v = S.voices.amb; if (v && !v.dead && !v.killAt) { vrelease(v, t, 0.6, 3); v.level = 0; } }
  }
  // sparse life in the distance: horns, a far siren, a car hissing past, thunder; rain ticking on metal; a party bassline
  function ambEvents(t) {
    var v = S.voices.amb; if (!v || v.dead || v.level < 0.01 || !enabled()) return;
    var L = v.level;
    if (v.drip < t - 0.5) v.drip = t;
    while (v.drip < t + 0.1) {
      if (v.rain > 0.05 && room()) {
        if (Math.random() < 0.7) tone({ t: v.drip, f: rnd(2400, 5600), f1: rnd(1500, 2100), d: 0.02, a: 0.001, v: rnd(0.01, 0.035) * L * v.rain, pan: rnd(-0.9, 0.9) });
        else tone({ t: v.drip, f: rnd(1100, 1900), d: rnd(0.05, 0.12), a: 0.001, v: rnd(0.008, 0.02) * L * v.rain, pan: rnd(-0.9, 0.9), verb: 0.3 });   // plink on a car roof
      }
      v.drip += rnd(0.05, 0.3) / Math.max(0.2, v.rain);
    }
    if (v.club > 0.01) {                       // four-on-the-floor through three walls, 122 bpm
      var bt = 60 / 122;
      if (v.beat < t - 0.3) v.beat = t + 0.05;
      while (v.beat < t + 0.12) {
        tone({ t: v.beat, f: 95, f1: 45, d: 0.22, a: 0.003, v: 0.22 * v.club * L, flt: { type: 'lowpass', f: 170 } });
        var bn = [33, 33, 40, 38][(v.bs >> 2) & 3];
        tone({ t: v.beat + bt / 2, type: 'triangle', f: mtof(bn + 12), d: bt * 0.45, a: 0.01, v: 0.12 * v.club * L, flt: { type: 'lowpass', f: 240 } });
        v.beat += bt; v.bs++;
      }
    }
    if (v.village) { villageEvents(v, t, L); return; }
    if (t < v.next) return;
    v.next = t + rnd(4, 10);
    if (!room()) return;
    var e = Math.random(), p = rnd(-0.8, 0.8);
    if (e < 0.28) {                // distant honk, bouncing off the hotels
      var f = rnd(330, 440), n = 1 + ((Math.random() * 2) | 0);
      for (var i = 0; i < n; i++) {
        var tt = t + i * rnd(0.3, 0.45);
        tone({ t: tt, wave: S.wSoft, f: f, d: 0.2, hold: 0.14, a: 0.02, v: 0.05 * L, flt: { type: 'lowpass', f: 1200 }, pan: p, verb: 0.9, echo: 0.3 });
        tone({ t: tt, wave: S.wSoft, f: f * 1.26, d: 0.2, hold: 0.14, a: 0.02, v: 0.035 * L, flt: { type: 'lowpass', f: 1200 }, pan: p, verb: 0.9 });
      }
    } else if (e < 0.5) {          // a far-off siren wail
      tone({ t: t, wave: S.wSiren, f: 640, f1: 1350, sweep: 1.7, d: 2.4, a: 0.5, v: 0.03 * L, flt: { type: 'lowpass', f: 1600 }, pan: p, verb: 1, echo: 0.4 });
    } else if (e < 0.85) {         // a car hissing by on the wet road
      noise({ t: t, buf: S.pink, d: 1.5, a: 1.0, v: 0.16 * L, flt: { type: 'bandpass', f: 500, f1: 2200, q: 0.8, dur: 1 }, flt2: { type: 'lowpass', f: 4000 }, pan: p, verb: 0.3 });
      tone({ t: t + 0.4, f: rnd(70, 95), f1: rnd(50, 60), d: 1.3, a: 0.5, v: 0.06 * L, pan: p });
    } else if (v.rain > 0.3) {     // thunder rolling in over the bay
      noise({ t: t, buf: S.brown, d: 3.5, a: 0.3, v: 0.45 * L, flt: { type: 'lowpass', f: 260, f1: 90, dur: 3 }, verb: 0.6 });
      noise({ t: t + 0.12, buf: S.brown, d: 1.2, a: 0.05, v: 0.3 * L, flt: { type: 'lowpass', f: 600 }, verb: 0.6, pan: p });
    }
  }

  // two crickets inside the ambience voice: a carrier chopped by a fast pulse and a slow chirp gate (no one-shots at all)
  function cricketsBuild(v, t) {
    var c = S.ctx, n = 256, cp = new Float32Array(n), cg = new Float32Array(n), i;
    for (i = 0; i < n; i++) { var x = i / (n - 1) * 2 - 1; cp[i] = Math.pow(Math.max(0, x), 3); cg[i] = x < 0.5 ? 0 : x > 0.7 ? 1 : (x - 0.5) / 0.2; }
    v.cG = vg(v, 0, v.out);
    [[4300, 31, 1.9, -0.55], [4850, 37, 1.55, 0.5]].forEach(function (d) {
      var o = vo(v, 'sine', d[0]), a = vg(v, 0), b = vg(v, 0), pl = vo(v, 'sine', d[1]), ps = vn(v, c.createWaveShaper()), gl = vo(v, 'sine', d[2]), gs = vn(v, c.createWaveShaper()), pn = vn(v, mkPan(c, d[3]));
      ps.curve = cp; gs.curve = cg;
      o.connect(a); pl.connect(ps); ps.connect(a.gain); a.connect(b); gl.connect(gs); gs.connect(b.gain); b.connect(pn); pn.connect(v.cG);
      o.start(t); pl.start(t); gl.start(t, Math.random());
    });
  }
  // chapter 4's open country: birdsong and the battle rumbling beyond the hill (the crickets are part of the voice)
  function villageEvents(v, t, L) {
    var i;
    if (v.birds > 0.01) {
      if (!v.bird || v.bird < t - 1) v.bird = t + rnd(0.3, 1.5);
      if (t >= v.bird) {
        var e = Math.random(), pp = rnd(-0.85, 0.85), b = L * v.birds;
        if (room()) {
          if (e < 0.45) {                 // quick chirps
            var n = 2 + ((Math.random() * 4) | 0), f = rnd(2600, 4200), x = t;
            for (i = 0; i < n; i++) { tone({ t: x, f: f * rnd(0.95, 1.05), f1: f * rnd(1.2, 1.5), sweep: 0.04, d: 0.05, a: 0.004, v: 0.09 * b, pan: pp, verb: 0.25 }); x += rnd(0.07, 0.12); }
          } else if (e < 0.82) {          // a warbler: a few liquid notes up and down
            var f0 = rnd(1400, 1800), m = 3 + ((Math.random() * 3) | 0);
            for (i = 0; i < m; i++) { var fr = f0 * pick([1, 1.122, 1.26, 1.335, 1.5, 0.89]); tone({ t: t + i * 0.11, f: fr, f1: fr * rnd(0.9, 1.15), sweep: 0.08, d: 0.09, a: 0.01, v: 0.11 * b, pan: pp, verb: 0.3 }); }
          } else {                        // the palm dove: "coo-COO-coo-coo"
            [0, 0.32, 0.6, 0.85].forEach(function (x, j) { tone({ t: t + x, f: j === 1 ? 560 : 500, f1: j === 1 ? 470 : 440, d: 0.2, hold: 0.06, a: 0.05, v: 0.12 * b, pan: pp, verb: 0.35, flt: { type: 'lowpass', f: 1200 } }); });
          }
        }
        v.bird = t + rnd(1.2, 4.5) / Math.max(0.3, v.birds);
      }
    }
    if (v.booms > 0.01) {                 // far booms rolling over the hill, a saucer whining past high up
      if (!v.boom || v.boom < t - 2) v.boom = t + rnd(1, 3);
      if (t >= v.boom) {
        var bb = L * v.booms, bp = rnd(-0.9, 0.9);
        if (room()) {
          if (Math.random() < 0.7) {
            noise({ t: t, buf: S.brown, d: rnd(1.5, 3), a: rnd(0.03, 0.15), v: rnd(0.35, 0.6) * bb, flt: { type: 'lowpass', f: rnd(180, 320), f1: 70, dur: 2 }, pan: bp * 0.6, verb: 0.7 });
            tone({ t: t, f: rnd(50, 70), f1: 28, d: 1.2, a: 0.02, v: 0.4 * bb });
          } else wob({ t: t, type: 'sawtooth', f: rnd(700, 1000), f1: rnd(400, 600), sweep: 2.2, d: 1.2, hold: 0.4, a: 0.9, v: 0.012 * bb, lfo: 12, depth: 60, flt: { type: 'bandpass', f: 1200, q: 2 }, pan: bp, verb: 0.8 });
        }
        v.boom = t + rnd(2, 6) / Math.max(0.3, v.booms);
      }
    }
  }


  /* ---------------------------------------------------------------- chapter 3 mission 2: scene beds (the bar's crowd, the suburb at night)
     A voice of its own ('scene'): the engine sends a plain ambience(0) when an interior opens, which must not silence the bar or the
     yard. ambience(level, { crowd }) / ({ suburb }) starts or retunes it and lets the city bed go; a plain ambience(level > 0) (the city
     is back) or a scene call with both at 0 lets it go. The crowd runs through the muffle() lowpasses with the music; the suburb does not.
     While muted the bed holds at zero (no events) and comes back on unmute. */
  // when the crowd goes (the bar is left behind) a muffle() left on by the walk-in opens again
  function sceneOff(t) { var v = S.voices.scene; if (v && !v.dead && !v.killAt) { if (v.crowd > 0.01 && S.mufK) mufSet(0, 0.6); vrelease(v, t, 0.5, 3); v.crowd = v.suburb = 0; } }
  function scene(level, opts) {
    var L = clamp(level, 0, 1), cr = clamp(opts.crowd, 0, 1) * L, sb = clamp(opts.suburb, 0, 1) * L, t = now(), v = S.voices.scene;
    if (cr < 0.01 && sb < 0.01) { sceneOff(t); return false; }
    var a = S.voices.amb; if (a && !a.killAt) { vrelease(a, t, 0.6, 3); a.level = 0; }
    if (!v || v.dead) v = sceneBuild();
    if (v.crowd > 0.01 && cr < 0.01 && S.mufK) mufSet(0, 0.6);
    v.killAt = 0; v.seen = t; v.crowd = cr; v.suburb = sb;
    var i0 = v.srcs.length;
    if (cr > 0.01 && !v.cIn) crowdBuild(v);
    if (sb > 0.01 && !v.sIn) suburbBuild(v);
    for (var i = i0; i < v.srcs.length; i++) v.srcs[i].start(t, v.srcs[i]._off || 0);
    if (sb > 0.01 && !v.cG) cricketsBuild(v, t);
    if (v.cIn) glide(v.cIn.gain, cr * 0.3, t, 0.4);
    if (v.sIn) glide(v.sIn.gain, sb * 0.16, t, 0.5);
    if (v.cG) glide(v.cG.gain, sb * 0.09, t, 0.5);
    v.audible = enabled(); glide(v.out.gain, v.audible ? 1 : 0, t, 0.3); glide(v.road.gain, v.audible ? 0.22 : 0, t, 0.3);
    return true;
  }
  function sceneBuild() {
    var v = V('scene'), c = S.ctx, f = mufF(S.mufK || 0);
    v.out = vg(v, 0, S.contBus);
    // crowd path: fader -> two lowpasses that follow muffle() -> level -> out (+ a little room)
    v.lp = vf(v, 'lowpass', f, 0.55); v.lp2 = vf(v, 'lowpass', f, 0.8); v.lp.connect(v.lp2);
    v.cOut = vg(v, 1 - 0.4 * (S.mufK || 0), v.out); v.lp2.connect(v.cOut);
    v.road = vg(v, 0); v.cOut.connect(v.road); v.road.connect(sfxVerbIn());   // the room (named 'road' so vrelease / stopAll fade it with out)
    v.ev = vg(v, 0.5, v.lp);         // the crowd's one-shots (laughs, glasses) share the muffle
    v.sev = vg(v, 1, v.out);         // the suburb's
    v.crowd = v.suburb = 0;
    return v;
  }
  // a room full of people: speech-shaped noise (two formant bands) breathing with an irregular syllable rhythm, a few talkers you
  // almost make out (buzzy voices with drifting intonation through moving vowel formants, chopped into syllables), the HVAC and bass bleed
  function crowdBuild(v) {
    var c = S.ctx, i;
    v.cIn = vg(v, 0, v.lp);
    var nz = vnoise(v, S.pink, 1), f1 = vf(v, 'bandpass', 520, 1.1), f2 = vf(v, 'bandpass', 1450, 1.6), am = vg(v, 0.65, v.cIn), f2g = vg(v, 0.55, am);
    nz.connect(f1); nz.connect(f2); f1.connect(am); f2.connect(f2g);
    var m1 = vnoise(v, S.smooth, 0.3), m1g = vg(v, 0.35); m1.connect(m1g); m1g.connect(am.gain);
    var m2 = vnoise(v, S.smooth, 0.11), m2g = vg(v, 140); m2.connect(m2g); m2g.connect(f1.frequency);
    if (!S.cSyl) { var n = 256, cv = new Float32Array(n); for (i = 0; i < n; i++) { var x = i / (n - 1) * 2 - 1; cv[i] = x < 0.05 ? 0 : Math.pow((x - 0.05) / 0.95, 0.7); } S.cSyl = cv; }
    var fa = vf(v, 'bandpass', 620, 3), fb = vf(v, 'bandpass', 1500, 4), tg = vg(v, 1.4, v.cIn); fa.connect(tg); fb.connect(tg);
    var vm = vnoise(v, S.smooth, 1.7), vmA = vg(v, 200), vmB = vg(v, 480); vm.connect(vmA); vm.connect(vmB); vmA.connect(fa.frequency); vmB.connect(fb.frequency);
    [[118, 0.9, -0.55], [168, 1.3, 0.35], [212, 1.1, -0.15], [142, 0.75, 0.6]].forEach(function (d) {
      var o = vo(v, 'sawtooth', d[0]), pm = vnoise(v, S.smooth, d[1] * 0.4), pmg = vg(v, 170); pm.connect(pmg); pmg.connect(o.detune);
      var gt = vg(v, 0), sm = vnoise(v, S.smooth, d[1] * 1.6), sh = vn(v, c.createWaveShaper()); sh.curve = S.cSyl; sm.connect(sh); sh.connect(gt.gain);
      var pn = vn(v, mkPan(c, d[2])); o.connect(gt); gt.connect(pn); pn.connect(fa); pn.connect(fb);
    });
    var hv = vnoise(v, S.brown, 1), hl = vf(v, 'lowpass', 140, 0.7), hg = vg(v, 0.22, v.cIn); hv.connect(hl); hl.connect(hg);
    v.lgh = v.clk = v.shout = -1e9;
  }
  // the villa's street at night: still air, leaves stirring in gusts, the highway far off (crickets: cricketsBuild)
  function suburbBuild(v) {
    v.sIn = vg(v, 0, v.out);
    var nz = vnoise(v, S.pink, 0.8), lp = vf(v, 'lowpass', 420, 0.5, v.sIn); nz.connect(lp);
    var lv = vf(v, 'bandpass', 2400, 0.6), lg = vg(v, 0.05, v.sIn); nz.connect(lv); lv.connect(lg);
    var gm = vnoise(v, S.smooth, 0.05), gg = vg(v, 0.045); gm.connect(gg); gg.connect(lg.gain);
    var hw = vnoise(v, S.brown, 1), hb = vf(v, 'bandpass', 170, 0.7), hg = vg(v, 0.35, v.sIn); hw.connect(hb); hb.connect(hg);
    v.dog = v.car = v.sprAt = -1e9; v.spr = null;
  }
  // one laugh ("ha-ha-ha"): a voice (buzz + breath) through the "a" formants, chopped by a pulse LFO, the pitch falling (9 nodes)
  function laugh(t, f0, n, v, p, dest) {
    var c = S.ctx, rate = rnd(4.6, 6.2), d = n / rate, o = c.createOscillator(), nz = c.createBufferSource(), ng = c.createGain(), b1 = c.createBiquadFilter(), b2 = c.createBiquadFilter(),
      gate = c.createGain(), l = c.createOscillator(), sh = c.createWaveShaper(), g = c.createGain(), nodes = [o, nz, ng, b1, b2, gate, l, sh, g];
    if (!S.cLaugh) { var m = 256, cv = new Float32Array(m); for (var i = 0; i < m; i++) { var x = i / (m - 1) * 2 - 1; cv[i] = x > 0 ? Math.pow(x, 1.6) : 0; } S.cLaugh = cv; }
    g.gain.value = 0; o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * 0.72, t + d);
    nz.buffer = S.white; nz.loop = true; ng.gain.value = 0.3;
    b1.type = 'bandpass'; b1.frequency.value = rnd(650, 850); b1.Q.value = 2; b2.type = 'bandpass'; b2.frequency.value = rnd(1150, 1450); b2.Q.value = 3;
    o.connect(b1); o.connect(b2); nz.connect(ng); ng.connect(b1); ng.connect(b2); b1.connect(gate); b2.connect(gate);
    gate.gain.value = 0; l.frequency.value = rate; sh.curve = S.cLaugh; l.connect(sh); sh.connect(gate.gain); gate.connect(g);
    var end = envelope(g, t, 0.02, d * 0.5, d * 0.5, v);
    route(g, { pan: p, dest: dest }, nodes);
    o.start(t); nz.start(t, Math.random()); l.start(t); o.stop(end); nz.stop(end); l.stop(end); finish(o, nodes);
  }
  function sceneEvents(t) {
    var v = S.voices.scene; if (!v || v.dead || v.killAt) return;
    var on = enabled();
    if (on !== v.audible) { v.audible = on; glide(v.out.gain, on ? 1 : 0, t, 0.3); glide(v.road.gain, on ? 0.22 : 0, t, 0.3); }
    if (!on) return;
    zg = true;
    if (v.crowd > 0.01) crowdEvents(v, t, Math.min(1, v.crowd * 1.4));
    if (v.suburb > 0.01) suburbEvents(v, t, Math.min(1, v.suburb * 1.6));
    zg = false;
  }
  function crowdEvents(v, t, C) {
    var d = v.ev, p, i, sc = 1 / Math.max(0.35, C);
    if (v.lgh < t - 2) v.lgh = t + rnd(0.5, 2);
    if (v.clk < t - 2) v.clk = t + rnd(0.3, 1.5);
    if (v.shout < t - 2) v.shout = t + rnd(3, 8);
    if (t >= v.lgh) {                      // laughter: one person or a little group cracking up
      if (room()) {
        var n = Math.random() < 0.35 ? 2 + ((Math.random() * 2) | 0) : 1; p = rnd(-0.8, 0.8);
        for (i = 0; i < n; i++) laugh(t + i * rnd(0.05, 0.25), pick([125, 160, 205, 250, 290]) * rnd(0.95, 1.05), 3 + ((Math.random() * 5) | 0), rnd(0.2, 0.36) * C, clamp(p + rnd(-0.3, 0.3), -1, 1), d);
      }
      v.lgh = t + rnd(2.5, 8) * sc;
    }
    if (t >= v.clk) {                      // glasses: a toast somewhere, a bottle or a glass set down
      if (room()) {
        p = rnd(-0.9, 0.9); var f = rnd(2400, 3300);
        if (Math.random() < 0.6) {
          bell(t, f, [[1, 1, 1], [2.3, 0.4, 0.5]], 0.35, rnd(0.02, 0.04) * C, { pan: p, dest: d });
          if (Math.random() < 0.5) bell(t + rnd(0.004, 0.012), f * rnd(1.02, 1.06), [[1, 1, 1]], 0.3, 0.025 * C, { pan: p, dest: d });
        } else {
          noise({ t: t, d: 0.03, a: 0.001, v: 0.06 * C, flt: { type: 'bandpass', f: rnd(900, 1400), q: 2 }, pan: p, dest: d });
          tone({ t: t, f: rnd(170, 240), f1: 110, d: 0.06, a: 0.002, v: 0.08 * C, pan: p, dest: d });
        }
      }
      v.clk = t + rnd(1.2, 4.5) * sc;
    }
    if (t >= v.shout) {                    // someone calls across the room ("ayy!"), a cough, a chair dragged
      if (room()) {
        var e = Math.random(); p = rnd(-0.85, 0.85);
        if (e < 0.4) wob({ t: t, type: 'sawtooth', f: rnd(220, 320), f1: rnd(330, 420), sweep: 0.25, d: 0.35, hold: 0.15, a: 0.04, v: 0.035 * C, lfo: 6, depth: 25, flt: { type: 'bandpass', f: 1000, q: 1.5 }, pan: p, dest: d });
        else if (e < 0.7) { for (i = 0; i < 2; i++) noise({ t: t + i * 0.22, buf: S.pink, d: 0.12, a: 0.005, v: 0.12 * C, flt: { type: 'bandpass', f: 700, q: 1.3 }, pan: p, dest: d }); }
        else arc(t, 0.35, rnd(900, 1300), 0.25 * C, { rate: 18, q: 3, hold: 0.2, pan: p, dest: d });
      }
      v.shout = t + rnd(5, 12) * sc;
    }
  }
  function suburbEvents(v, t, B) {
    var d = v.sev, sc = 1 / Math.max(0.35, B), i, p;
    if (v.dog < t - 3) v.dog = t + rnd(5, 12);
    if (v.car < t - 3) v.car = t + rnd(9, 18);
    if (v.sprAt < t - 3 && !v.spr) v.sprAt = t + rnd(3, 9);
    // the sprinkler next door: "tch - tch - tch" stepping across the lawn, then the fast ratchet back
    var s = v.spr;
    if (!s && t >= v.sprAt) {
      s = v.spr = { n: 0, at: t, p: rnd(0.3, 0.8) * (Math.random() < 0.5 ? -1 : 1) };
      noise({ t: t, d: 6.5, hold: 0.5, a: 0.4, v: 0.012 * B, flt: { type: 'highpass', f: 4000 }, flt2: { type: 'lowpass', f: 9000 }, pan: s.p, dest: d });   // the spray
    }
    if (s) {
      if (s.at < t - 0.5) s.at = t;
      while (s && s.at < t + 0.1) {
        var back = s.n >= 34;
        if (room()) noise({ t: s.at, d: back ? 0.02 : 0.05, a: 0.0015, v: (back ? 0.03 : 0.05) * B, flt: { type: back ? 'bandpass' : 'highpass', f: back ? 2600 : 2800, q: 2 }, pan: s.p + (back ? 0 : (s.n - 17) * 0.012), dest: d, verb: back ? 0 : 0.12 });
        s.at += back ? 0.04 : 0.17; s.n++;
        if (s.n >= 62) { v.spr = s = null; v.sprAt = t + rnd(16, 34) * sc; }
      }
    }
    if (t >= v.dog) {                      // a dog a few gardens away (sometimes an owl instead)
      p = rnd(-0.9, 0.9);
      if (room()) {
        if (Math.random() < 0.8) {
          var n = 2 + ((Math.random() * 3) | 0), k = rnd(0.85, 1.15);
          for (i = 0; i < n; i++) {
            var x = t + i * rnd(0.32, 0.5);
            tone({ t: x, type: 'sawtooth', f: 520 * k, f1: 300 * k, sweep: 0.11, d: 0.12, a: 0.008, v: 0.045 * B, flt: { type: 'lowpass', f: 900 }, pan: p, verb: 0.9, dest: d });
            noise({ t: x, buf: S.pink, d: 0.1, a: 0.006, v: 0.05 * B, flt: { type: 'bandpass', f: 700, q: 1.2 }, pan: p, dest: d });
          }
        } else [0, 0.55, 0.8].forEach(function (x, j) { tone({ t: t + x, f: j ? 400 : 380, f1: j ? 360 : 350, d: j ? 0.25 : 0.4, hold: 0.05, a: 0.05, v: 0.03 * B, flt: { type: 'lowpass', f: 900 }, pan: p, verb: 0.7, dest: d }); });
      }
      v.dog = t + rnd(12, 30) * sc;
    }
    if (t >= v.car) {                      // a car rolling past at the end of the street, dry tyres, a low engine
      if (room()) {
        var dir = Math.random() < 0.5 ? 1 : -1, pn = sweepPan(t, 5, -0.85 * dir, 0.85 * dir);
        noise({ t: t, buf: S.pink, d: 2.4, a: 2.2, v: 0.1 * B, flt: { type: 'bandpass', f: 380, f1: 900, q: 0.7, dur: 2.2 }, flt2: { type: 'lowpass', f: 2400 }, dest: pn || d });
        tone({ t: t + 0.5, f: rnd(75, 95), f1: rnd(58, 68), d: 2.4, a: 1.6, v: 0.045 * B, flt: { type: 'lowpass', f: 300 }, dest: pn || d });
      }
      v.car = t + rnd(18, 40) * sc;
    }
  }

  /* ---------------------------------------------------------------- vault alarm loop */
  function alarmStart(level) {
    var v = S.voices.alarm, c = S.ctx, t = now();
    if (v && !v.dead) { v.killAt = 0; glide(v.out.gain, level * 0.2, t, 0.05); return; }
    v = V('alarm');
    v.out = vg(v, 0, S.contBus);
    v.bp = vf(v, 'bandpass', 1300, 0.9, v.out);
    v.sh = vn(v, c.createWaveShaper()); v.sh.curve = S.cHard; v.sh.connect(v.bp);
    v.amp = vg(v, 0, v.sh);
    v.o = vo(v, 'square', 860, v.amp);
    // one sawtooth LFO drives the rising "whoop" sweep (560 -> 1160 Hz) and, through a shaper, the gap at each reset
    v.lfo = vo(v, 'sawtooth', 1.3); v.lfoG = vg(v, 300); v.lfo.connect(v.lfoG); v.lfoG.connect(v.o.frequency);
    var n = 256, cv = new Float32Array(n);
    for (var i = 0; i < n; i++) { var x = i / (n - 1) * 2 - 1; cv[i] = Math.min(1, (x + 1) / 0.12) * Math.min(1, (1 - x) / 0.08); }
    v.gate = vn(v, c.createWaveShaper()); v.gate.curve = cv; v.lfo.connect(v.gate); v.gate.connect(v.amp.gain);
    v.send = vg(v, 0.35); v.out.connect(v.send); v.send.connect(sfxVerbIn());
    vstart(v, t);
    glide(v.out.gain, clamp(level, 0, 1) * 0.2, t, 0.03);
    v.seen = t;
  }


  /* ---------------------------------------------------------------- muffle: "heard through the door" (mission 2's walk-in) */
  // k 0..1 -> two cascaded lowpasses (24 dB/oct, 20 kHz open .. ~320 Hz shut) and -4.4 dB on the music, and the same on the crowd bed.
  // Inserted into the music path on first use only, so nothing else ever runs through it; stopAll() opens it again.
  function mufF(k) { return 20000 * Math.pow(0.016, clamp(k, 0, 1)); }
  function mufGlide(p, f, t, dur) { holdAt(p, t); p.exponentialRampToValueAtTime(f, t + dur); }
  function muffle(k, fade) { if (ready()) mufSet(clamp(k, 0, 1), clamp(fade != null ? fade : 0.25, 0.01, 8)); }
  function mufSet(k, dur) {
    var ke = Math.max(k, (S.uwK || 0) * 0.95);   // under water (mission 3) the music sinks with everything else: the deeper of the two wins
    var t = now(), f = mufF(ke), g = 1 - 0.4 * ke, m = S.muf;
    if (!m && ke < 0.001) { S.mufK = 0; return; }
    if (!m) {
      var c = S.ctx; m = S.muf = { a: c.createBiquadFilter(), b: c.createBiquadFilter(), g: c.createGain() };
      m.a.type = m.b.type = 'lowpass'; m.a.Q.value = 0.55; m.b.Q.value = 0.8; m.a.frequency.value = m.b.frequency.value = mufF(S.mufK || 0);
      S.musOut.disconnect(); S.musOut.connect(m.a); m.a.connect(m.b); m.b.connect(m.g); m.g.connect(S.shelf);
      S.pn += 3;
    }
    S.mufK = k;
    mufGlide(m.a.frequency, f, t, dur); mufGlide(m.b.frequency, f, t, dur);
    holdAt(m.g.gain, t); m.g.gain.linearRampToValueAtTime(g, t + dur);
    var v = S.voices.scene;
    if (v && !v.dead && v.lp) { mufGlide(v.lp.frequency, f, t, dur); mufGlide(v.lp2.frequency, f, t, dur); holdAt(v.cOut.gain, t); v.cOut.gain.linearRampToValueAtTime(g, t + dur); }
  }

  /* ---------------------------------------------------------------- the villa's alarm (mission 2) */
  // a piezo siren: a shrill square swapping between two pitches four times a second over a fast warble, bouncing off the houses.
  // A voice of its own, a state like 'alarm' (starts even while muted); sfx('alarmStop') ends both alarms
  function alarmHouseStart(level) {
    var v = S.voices.alarmH, t = now(), L = clamp(level, 0, 1) * 0.19;
    if (v && !v.dead) { v.killAt = 0; glide(v.out.gain, L, t, 0.05); return; }
    v = V('alarmH');
    v.out = vg(v, 0, S.contBus);
    v.bp = vf(v, 'bandpass', 2500, 0.8, v.out);
    v.sh = vn(v, S.ctx.createWaveShaper()); v.sh.curve = S.cSoft; v.sh.connect(v.bp);
    v.amp = vg(v, 0.8, v.sh);
    v.o = vo(v, 'square', 2300, v.amp);
    v.sw = vo(v, 'square', 2); v.swG = vg(v, 260); v.sw.connect(v.swG); v.swG.connect(v.o.frequency);
    v.wb = vo(v, 'sine', 28); v.wbG = vg(v, 55); v.wb.connect(v.wbG); v.wbG.connect(v.o.frequency);
    v.send = vg(v, 0.4); v.out.connect(v.send); v.send.connect(sfxVerbIn());
    v.ech = vg(v, 0.3); v.out.connect(v.ech); v.ech.connect(echoIn());
    vstart(v, t);
    glide(v.out.gain, L, t, 0.03);
    v.seen = t;
  }

  /* ---------------------------------------------------------------- footsteps */
  function step(o) {
    if (!ready() || !enabled()) return;
    o = o || {};
    if (!room()) return;
    var t = now(), sf = o.surface || 'wet', vol = clamp(o.vol != null ? o.vol : 1, 0, 2) * 1.6, st = S.step, p = (st.lr = -st.lr) * 0.12, k = rnd(0.9, 1.1);
    if (sf === 'carpet') {
      noise({ t: t, d: 0.07, a: 0.004, v: 0.16 * vol, flt: { type: 'lowpass', f: 700 * k }, pan: p });
      return;
    }
    var heel = { wet: 2300, marble: 3300, metal: 1900, concrete: 2600 }[sf] || 2300;
    tone({ t: t, f: 150 * k, f1: 70, d: 0.045, a: 0.002, v: 0.22 * vol, pan: p });                                       // weight
    noise({ t: t, d: sf === 'marble' ? 0.03 : 0.04, a: 0.001, v: 0.2 * vol, flt: { type: 'bandpass', f: heel * k, q: sf === 'metal' ? 5 : 1.4 }, pan: p, verb: sf === 'marble' ? 0.5 : sf === 'metal' ? 0.35 : 0.08 });
    if (sf === 'wet') noise({ t: t + 0.012, d: 0.09, a: 0.006, v: 0.05 * vol, flt: { type: 'highpass', f: 3200 * k }, pan: p });     // splash
    if (sf === 'metal') tone({ t: t, f: 620 * k, d: 0.14, a: 0.001, v: 0.04 * vol, pan: p, verb: 0.3 });
    if (sf !== 'wet') noise({ t: t + 0.09, d: 0.025, a: 0.001, v: 0.07 * vol, flt: { type: 'bandpass', f: heel * 1.3 * k, q: 2 }, pan: p });   // toe
  }
  // speed01: 0..1 walk->run. trigger === true plays a step now (animation-synced);
  // pass a boolean every frame to use only animation triggers, or leave it undefined to use the built-in cadence
  function footsteps(speed01, trigger, surface) {
    if (!ready()) return;
    var st = S.step, t = now(), s = clamp(speed01, 0, 1), dt = st.last < 0 ? 0 : Math.min(0.1, Math.max(0, t - st.last));
    st.last = t;
    var o = { surface: surface, vol: 0.55 + s * 0.6 };
    if (typeof trigger === 'boolean') { if (trigger) step(o); return; }
    if (s < 0.05) { st.ph = 0.9; return; }       // next step lands right away when walking starts
    st.ph += dt * (1.7 + 1.6 * s);
    if (st.ph >= 1) { st.ph -= Math.floor(st.ph); step(o); }
  }

  /* ================================================================ one-shot SFX */
  var GAP = { door: 0.15, engineStart: 0.8, crash: 0.09, scrape: 0.12, cash: 0.05, bigCash: 0.15, beep: 0.04, hackOk: 0.1, hackFail: 0.1,
    accessGranted: 0.3, star: 0.25, starDown: 0.25, busted: 1, wasted: 1, heistComplete: 1, missionComplete: 1, checkpoint: 0.15,
    horn: 0.12, whoosh: 0.1, splash: 0.2, land: 0.15, ui: 0.03, type: 0.03, pop: 0.03, coin: 0.03, shift: 0.08, vaultOpen: 1, riser: 0.5, impact: 0.12 };
  var LOWPRIO = { beep: 1, ui: 1, type: 1, coin: 1, pop: 1, whoosh: 1, scrape: 1 };

  function sfx(name, o) {
    if (!ready()) return;
    o = o || {};
    var t = now(), gap = GAP[name] || 0;
    // the alarm is a state, not a one-shot: start/stop it even while muted so unmuting stays consistent
    if (name === 'alarm') { alarmStart(o.level != null ? clamp(o.level, 0, 1) : 0.8); return; }
    if (name === 'alarmHouse') { alarmHouseStart(o.level != null ? clamp(o.level, 0, 1) : 0.8); return; }
    if (name === 'alarmStop') { var al = S.voices.alarm; if (al) vrelease(al, t, 0.08, 0.6); var ah = S.voices.alarmH; if (ah) vrelease(ah, t, 0.08, 0.6); return; }
    // mission 3's states: the chopper and the water (like the alarm, they start and stop even while muted)
    if (name === 'underwater') { underwater(o.level != null ? o.level : 1, o.fade, o.bubbles); return; }
    if (name === 'heliLoop') { heli(o, true); return; }
    if (name === 'heliStop') { var hl = S.voices.heli; if (hl && !hl.dead) { hl.held = false; if (!hl.killAt) vrelease(hl, t, o.fade != null ? clamp(o.fade, 0.05, 8) / 3 : 0.4, 3); } return; }
    if (!enabled()) return;
    if (name === 'engineStart' || name === 'hyperStart') {
      if (lastSfx.engineStart && t - lastSfx.engineStart < GAP.engineStart) return;
      lastSfx.engineStart = t;
      if (name === 'hyperStart') { lastStartT = -9; engineVoice('hyper'); }
      lastStartT = t;
      if (engVoice === 'hyper') hyperStart(); else engineStart();
      return;
    }
    var inten = clamp(o.intensity != null ? o.intensity : 0.7, 0, 1);
    var la4 = C4L[name] ? la4Pre(name, o) : null;      // mission 4: where it is heard from (false = out of earshot)
    if (la4 === false) return;
    if (gap && lastSfx[name] != null && t - lastSfx[name] < gap && t >= lastSfx[name]) {
      if (!(name === 'crash' && inten > (lastSfx._crashI || 0) + 0.25) && !(la4 && la4.g > 1.5 * (la4Last[name] || 0))) return;
    }
    if (!(CRIT[name] ? S.on < CRIT_CAP : room(!LOWPRIO[name]))) { S.refused = (S.refused || 0) + 1; return; }
    lastSfx[name] = t;
    if (name === 'crash') lastSfx._crashI = inten;
    if (la4) la4Last[name] = la4.g;
    var fn = SFX[name];
    shotName = name;
    zg = !!(C3B[name] || C3G[name] || C4L[name]);
    if (fn) fn(t, o, inten, o.pan != null ? clamp(o.pan, -1, 1) : 0, (o.vol != null ? clamp(o.vol, 0, 2) : 1) * (TRIM[name] || 1));
    zg = false;
  }

  var SFX = {
    door: function (t, o, I, p, vol) {
      if (o.open) {
        noise({ t: t, d: 0.03, a: 0.001, v: 0.3 * vol, flt: { type: 'bandpass', f: 2600, q: 2 }, pan: p });
        noise({ t: t + 0.05, d: 0.05, a: 0.001, v: 0.2 * vol, flt: { type: 'bandpass', f: 1500, q: 2 }, pan: p });
        tone({ t: t + 0.05, f: 140, f1: 90, d: 0.08, v: 0.25 * vol, pan: p });
        return;
      }
      noise({ t: t, d: 0.012, a: 0.001, v: 0.25 * vol, flt: { type: 'highpass', f: 2500 }, pan: p });            // latch
      tone({ t: t + 0.008, f: 95, f1: 52, d: 0.16, a: 0.002, v: 0.85 * vol, pan: p });                          // panel thump
      noise({ t: t + 0.008, d: 0.12, a: 0.002, v: 0.55 * vol, flt: { type: 'lowpass', f: 900 }, pan: p, verb: 0.15 });
      tone({ t: t + 0.01, f: 410, d: 0.14, a: 0.001, v: 0.06 * vol, pan: p });                                   // sheet-metal ring
      tone({ t: t + 0.01, f: 1130, d: 0.08, a: 0.001, v: 0.03 * vol, pan: p });
      noise({ t: t + 0.035, d: 0.02, a: 0.001, v: 0.18 * vol, flt: { type: 'bandpass', f: 3200, q: 3 }, pan: p }); // lock catch
    },
    crash: function (t, o, I, p, vol) {
      var v = (0.45 + 0.55 * I) * vol;
      tone({ t: t, f: 90, f1: 32, d: 0.25 + 0.4 * I, a: 0.002, v: 0.9 * v, pan: p * 0.5 });                       // body blow
      noise({ t: t, d: 0.18 + 0.4 * I, a: 0.002, v: 0.75 * v, flt: { type: 'lowpass', f: 1800 + 2500 * I, f1: 300, dur: 0.4 }, pan: p, verb: 0.3 }); // crunch
      noise({ t: t + 0.005, d: 0.08, a: 0.001, v: 0.5 * v, flt: { type: 'bandpass', f: 1200, q: 1.5 }, pan: p });
      for (var i = 0; i < 2 + Math.round(I * 2); i++)                                                          // bent metal resonances
        tone({ t: t + rnd(0, 0.03), f: rnd(280, 2400), d: rnd(0.15, 0.4) * (0.6 + I), a: 0.001, v: rnd(0.04, 0.09) * v, pan: p });
      if (I > 0.45) {                                                                                            // glass
        noise({ t: t + 0.02, d: 0.25 + 0.3 * I, a: 0.002, v: 0.2 * v, flt: { type: 'highpass', f: 4500 }, pan: p, verb: 0.25 });
        for (var k = 0; k < Math.round(I * 6); k++) tone({ t: t + 0.04 + rnd(0, 0.45) * I, f: rnd(2800, 6500), d: rnd(0.04, 0.16), a: 0.001, v: rnd(0.025, 0.07) * v });
      }
      if (I > 0.6) noise({ t: t + 0.06, d: 0.5, a: 0.02, v: 0.18 * v, flt: { type: 'bandpass', f: 600, q: 2 }, pan: p, verb: 0.3 }); // debris
    },
    scrape: function (t, o, I, p, vol) {
      var d = o.duration || (0.3 + 0.5 * I), v = (0.25 + 0.3 * I) * vol;
      var c = S.ctx, src = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain(), lfo = c.createBufferSource(), lg = c.createGain(), nodes = [src, bp, g, lfo, lg];
      src.buffer = S.white; src.loop = true; lfo.buffer = S.smooth; lfo.loop = true; lfo.playbackRate.value = 14;
      bp.type = 'bandpass'; bp.Q.value = 6; bp.frequency.value = rnd(1600, 2600); lg.gain.value = 600;
      lfo.connect(lg); lg.connect(bp.frequency); src.connect(bp); bp.connect(g);
      var end = envelope(g, t, 0.01, d * 0.6, d * 0.4, v); route(g, { pan: p, verb: 0.2 }, nodes);
      src.start(t); lfo.start(t, Math.random() * 3); src.stop(end); lfo.stop(end); finish(src, nodes);
      tone({ t: t, f: rnd(700, 1100), d: d, a: 0.02, v: 0.04 * v, pan: p, flt: { type: 'bandpass', f: 1500, q: 4 } });
    },
    cash: function (t, o, I, p, vol) {
      // "cha": drawer ratchet ... "ching": register bell
      for (var i = 0; i < 3; i++) noise({ t: t + i * 0.022, d: 0.02, a: 0.001, v: 0.22 * vol, flt: { type: 'bandpass', f: 3400 - i * 300, q: 3 }, pan: p });
      noise({ t: t + 0.07, d: 0.06, a: 0.002, v: 0.12 * vol, flt: { type: 'highpass', f: 5000 }, pan: p });
      bell(t + 0.085, 2093, [[1, 1, 1], [2.76, 0.45, 0.6], [5.4, 0.25, 0.35], [1.003, 0.6, 0.9]], 0.75, 0.13 * vol, { pan: p, verb: 0.3 });
      bell(t + 0.085, 2637, [[1, 0.6, 1], [2.76, 0.2, 0.5]], 0.6, 0.1 * vol, { pan: p, verb: 0.3 });
      for (var k = 0; k < 4; k++) tone({ t: t + 0.12 + k * rnd(0.03, 0.07), f: rnd(4200, 7400), d: 0.07, a: 0.001, v: 0.035 * vol, pan: p + rnd(-0.3, 0.3) });
    },
    bigCash: function (t, o, I, p, vol) {
      SFX.cash(t, o, I, p, vol);
      tone({ t: t, f: 110, f1: 55, d: 0.4, a: 0.004, v: 0.5 * vol });                                              // whomp
      [69, 73, 76, 81, 85, 88].forEach(function (m, i) { tone({ t: t + 0.12 + i * 0.06, type: 'triangle', f: mtof(m + 12), d: 0.35, a: 0.003, v: 0.07 * vol, verb: 0.5, pan: (i - 2.5) * 0.15 }); });
      for (var k = 0; k < 12; k++) tone({ t: t + 0.15 + k * rnd(0.03, 0.08), f: rnd(3600, 8000), d: rnd(0.05, 0.12), a: 0.001, v: 0.03 * vol, pan: rnd(-0.7, 0.7) });
      bell(t + 0.5, 3136, [[1, 1, 1], [2.76, 0.4, 0.5]], 0.9, 0.08 * vol, { verb: 0.5 });
    },
    coin: function (t, o, I, p, vol) { var f = rnd(2500, 3100); bell(t, f, [[1, 1, 1], [2.4, 0.5, 0.6]], 0.12, 0.05 * vol, { pan: p }); bell(t + 0.045, f * 1.33, [[1, 1, 1], [2.4, 0.4, 0.6]], 0.16, 0.045 * vol, { pan: p }); },
    beep: function (t, o, I, p, vol) {
      var f = o.pitch ? 1320 * o.pitch : 1320;
      tone({ t: t, wave: S.wSoft, f: f, d: 0.03, hold: 0.04, a: 0.002, v: 0.08 * vol, flt: { type: 'lowpass', f: 4000 }, pan: p });
    },
    type: function (t, o, I, p, vol) {
      noise({ t: t, d: 0.012, a: 0.001, v: rnd(0.08, 0.14) * vol, flt: { type: 'bandpass', f: rnd(2600, 4200), q: 2 }, pan: p });
      noise({ t: t + 0.004, d: 0.03, a: 0.001, v: 0.07 * vol, flt: { type: 'bandpass', f: rnd(450, 700), q: 2 }, pan: p });
    },
    hackOk: function (t, o, I, p, vol) {
      [84, 88, 91, 96].forEach(function (m, i) { tone({ t: t + i * 0.055, wave: S.wSoft, f: mtof(m), d: 0.06, a: 0.002, v: 0.075 * vol, flt: { type: 'lowpass', f: 5000 }, pan: p, verb: 0.15 }); });
      tone({ t: t + 0.22, f: 1500, f1: 3200, d: 0.12, a: 0.002, v: 0.04 * vol, pan: p });
    },
    hackFail: function (t, o, I, p, vol) {
      [0, 0.2].forEach(function (dt) { tone({ t: t + dt, type: 'sawtooth', f: 155, d: 0.04, hold: 0.11, a: 0.004, v: 0.17 * vol, flt: { type: 'lowpass', f: 1400 }, pan: p }); tone({ t: t + dt, type: 'square', f: 158, d: 0.04, hold: 0.11, a: 0.004, v: 0.08 * vol, flt: { type: 'lowpass', f: 900 }, pan: p }); });
    },
    accessGranted: function (t, o, I, p, vol) {
      [79, 84, 88].forEach(function (m, i) { bell(t + i * 0.09, mtof(m), [[1, 1, 1], [2, 0.25, 0.5], [3.01, 0.1, 0.3]], 0.7, 0.08 * vol, { pan: p, verb: 0.35 }); });
      tone({ t: t + 0.32, f: 90, f1: 45, d: 0.25, a: 0.002, v: 0.6 * vol, pan: p });                                // bolts retract
      noise({ t: t + 0.32, d: 0.06, a: 0.001, v: 0.35 * vol, flt: { type: 'bandpass', f: 1100, q: 2 }, pan: p, verb: 0.3 });
      noise({ t: t + 0.4, d: 0.7, a: 0.05, v: 0.09 * vol, flt: { type: 'highpass', f: 3500 }, pan: p });              // hydraulic hiss
    },
    vaultOpen: function (t, o, I, p, vol) {
      tone({ t: t, type: 'sawtooth', f: 42, f1: 38, d: 2.2, a: 0.3, v: 0.25 * vol, flt: { type: 'bandpass', f: 220, f1: 480, q: 5, dur: 2.2 }, verb: 0.4 });
      tone({ t: t, type: 'sawtooth', f: 63, f1: 57, d: 2.2, a: 0.4, v: 0.12 * vol, flt: { type: 'bandpass', f: 340, f1: 720, q: 7, dur: 2.2 }, verb: 0.4 });
      noise({ t: t, d: 1.8, a: 0.3, v: 0.06 * vol, flt: { type: 'highpass', f: 2500 } });
      tone({ t: t + 2.3, f: 80, f1: 38, d: 0.6, a: 0.002, v: 0.9 * vol, verb: 0.6 });
      noise({ t: t + 2.3, d: 0.2, a: 0.001, v: 0.5 * vol, flt: { type: 'lowpass', f: 1200 }, verb: 0.6 });
      tone({ t: t + 2.3, f: 520, d: 0.7, a: 0.001, v: 0.05 * vol, verb: 0.6 });
    },
    alarm: null, alarmStop: null, engineStart: null,
    star: function (t, o, I, p, vol) {
      tone({ t: t, wave: S.wSiren, f: 600, f1: 1500, sweep: 0.2, d: 0.32, a: 0.01, v: 0.12 * vol, flt: { type: 'lowpass', f: 4000 }, echo: 0.3 });   // "whoop"
      brass(t + 0.02, [45, 52, 57, 60], 0.55, 0.32 * vol, { cut0: 300, cut1: 2400, open: 0.04, verb: 0.35 });
      tone({ t: t, f: 70, f1: 40, d: 0.3, v: 0.5 * vol });
      noise({ t: t, d: 0.25, a: 0.003, v: 0.12 * vol, flt: { type: 'highpass', f: 6000 } });
    },
    starDown: function (t, o, I, p, vol) {
      [76, 72, 69].forEach(function (m, i) { tone({ t: t + i * 0.13, type: 'triangle', f: mtof(m), d: 0.5, a: 0.01, v: 0.1 * vol, verb: 0.5 }); });
      noise({ t: t, d: 0.6, a: 0.25, v: 0.05 * vol, flt: { type: 'bandpass', f: 2500, f1: 600, q: 1 } });
    },
    busted: function (t, o, I, p, vol) {
      for (var i = 0; i < 2; i++) tone({ t: t + i * 0.28, wave: S.wSiren, f: 650, f1: 1450, sweep: 0.12, d: 0.26, a: 0.01, v: 0.1 * vol, flt: { type: 'lowpass', f: 3500 }, echo: 0.4 });
      var h = t + 0.6;
      impact(h, 0.9 * vol);
      brass(h, [46, 49, 53, 58], 1.6, 0.42 * vol, { cut0: 400, cut1: 2800, cutEnd: 300, bend: -700, hold: 0.25, verb: 0.5 });
      brass(h, [34, 46], 1.8, 0.3 * vol, { cut0: 200, cut1: 900, cutEnd: 120, bend: -500, hold: 0.3 });
    },
    wasted: function (t, o, I, p, vol) {
      impact(t, 1.0 * vol);
      tone({ t: t, f: 75, f1: 24, sweep: 2.2, d: 2.6, a: 0.01, v: 0.6 * vol });
      brass(t + 0.05, [40, 46, 52], 2.8, 0.35 * vol, { cut0: 900, cut1: 1500, cutEnd: 150, bend: -500, hold: 0.6, open: 0.3, verb: 0.6, spread: 14 });
      bell(t + 0.35, mtof(64), [[1, 1, 1], [2.4, 0.5, 0.6], [3.9, 0.3, 0.4], [5.3, 0.2, 0.3]], 2.4, 0.11 * vol, { verb: 0.8 });
      [1.0, 1.25, 1.9, 2.2].forEach(function (dt, i) { tone({ t: t + dt, f: 60, f1: 38, d: 0.18, v: (i % 2 ? 0.25 : 0.4) * vol }); });   // fading heartbeat
    },
    heistComplete: function (t, o, I, p, vol) {
      // bVI - bVII - I in A: the getaway victory cadence
      var hits = [[0, [53, 57, 60, 65]], [0.36, [55, 59, 62, 67]], [0.72, [57, 61, 64, 69]]];
      hits.forEach(function (h, i) {
        var last = i === 2, tt = t + h[0];
        brass(tt, h[1], last ? 2.4 : 0.34, (last ? 0.5 : 0.42) * vol, { cut0: 600, cut1: last ? 4200 : 3000, open: 0.05, hold: last ? 0.9 : 0.12, verb: 0.45 });
        brass(tt, [h[1][0] - 12], last ? 2.2 : 0.3, 0.3 * vol, { cut0: 300, cut1: 1000, hold: last ? 0.8 : 0.1 });
        tone({ t: tt, f: 120, f1: 45, d: 0.25, a: 0.002, v: 0.7 * vol });
        gatedSnare(tt, 0.32 * vol);
      });
      noise({ t: t + 0.72, d: 2.2, a: 0.004, v: 0.12 * vol, flt: { type: 'highpass', f: 5500 }, verb: 0.4 });                      // crash cymbal
      [81, 85, 88, 93, 97, 100].forEach(function (m, i) { tone({ t: t + 0.8 + i * 0.07, type: 'triangle', f: mtof(m), d: 0.6, a: 0.003, v: 0.06 * vol, verb: 0.5, pan: (i - 2.5) * 0.2 }); });
      SFX.cash(t + 1.25, o, I, 0, 0.8 * vol);
    },
    missionComplete: function (t, o, I, p, vol) {
      riser(t, 0.42, 0.5 * vol);
      var h = t + 0.42, s16 = 60 / 112 / 4;
      [[0, 40], [2, 52], [3, 50], [5, 52], [6, 55], [7, 57]].forEach(function (n) {
        tone({ t: h + n[0] * s16, type: 'sawtooth', f: mtof(n[1]), d: s16 * 1.4, a: 0.004, v: 0.22 * vol, flt: { type: 'lowpass', f: 1600, f1: 400, q: 3, dur: s16 * 1.4 } });
      });
      tone({ t: h, f: 120, f1: 45, d: 0.25, v: 0.7 * vol }); gatedSnare(h + 4 * s16, 0.3 * vol);
      var e = h + 8 * s16;
      brass(e, [52, 55, 59, 62, 66], 0.3, 0.4 * vol, { cut0: 800, cut1: 3500, hold: 0.1, verb: 0.4 });
      brass(e + 3 * s16, [48, 52, 55, 59, 62], 0.3, 0.4 * vol, { cut0: 800, cut1: 3500, hold: 0.1, verb: 0.4 });
      var f = e + 6 * s16;
      brass(f, [40, 52, 56, 59, 63, 66], 2.4, 0.55 * vol, { cut0: 700, cut1: 4500, open: 0.06, hold: 0.8, verb: 0.55, spread: 11 });
      tone({ t: f, f: 120, f1: 40, d: 0.4, v: 0.8 * vol }); gatedSnare(f, 0.35 * vol);
      noise({ t: f, d: 2.4, a: 0.004, v: 0.1 * vol, flt: { type: 'highpass', f: 5500 }, verb: 0.4 });
      [76, 80, 83, 87, 88, 92].forEach(function (m, i) { tone({ t: f + 0.08 + i * 0.075, type: 'triangle', f: mtof(m), d: 0.7, a: 0.003, v: 0.055 * vol, verb: 0.55, pan: (i - 2.5) * 0.25 }); });
    },
    checkpoint: function (t, o, I, p, vol) {
      tone({ t: t, type: 'triangle', f: mtof(88), d: 0.25, a: 0.003, v: 0.12 * vol, verb: 0.35 });
      tone({ t: t + 0.08, type: 'triangle', f: mtof(95), d: 0.45, a: 0.003, v: 0.12 * vol, verb: 0.35 });
      noise({ t: t, d: 0.25, a: 0.1, v: 0.06 * vol, flt: { type: 'bandpass', f: 1500, f1: 6000, q: 1.5 } });
    },
    horn: function (t, o, I, p, vol) {
      var d = clamp(o.duration != null ? o.duration : 0.42, 0.08, 3);
      [415, 523].forEach(function (f, i) {
        tone({ t: t, type: 'sawtooth', f: f, d: 0.06, hold: d, a: 0.012, v: (i ? 0.1 : 0.13) * vol, flt: { type: 'bandpass', f: 1000, q: 0.8 }, pan: p, echo: 0.35, verb: 0.15 });
      });
    },
    whoosh: function (t, o, I, p, vol) {
      var d = o.duration || 0.6, c = S.ctx;
      var g = noise({ t: t, buf: S.pink, d: d * 0.55, a: d * 0.45, v: 0.32 * vol, flt: { type: 'bandpass', f: 400, f1: 2600, q: 1.4, dur: d * 0.45 }, flt2: { type: 'lowpass', f: 6000 } });
      if (S.hasPan) { var pn = c.createStereoPanner(); g.disconnect(); g.connect(pn); pn.connect(S.gen.dry); pn.pan.setValueAtTime(-0.8 * (p || 1), t); pn.pan.linearRampToValueAtTime(0.8 * (p || 1), t + d); }
    },
    splash: function (t, o, I, p, vol) {
      noise({ t: t, d: 0.9, a: 0.01, v: 0.5 * vol, flt: { type: 'lowpass', f: 4000, f1: 500, dur: 0.8 }, pan: p, verb: 0.3 });
      tone({ t: t, f: 70, f1: 35, d: 0.3, v: 0.5 * vol, pan: p });
      for (var i = 0; i < 8; i++) tone({ t: t + 0.1 + rnd(0, 0.7), f: rnd(300, 700), f1: rnd(900, 1600), d: 0.05, a: 0.003, v: 0.05 * vol, pan: p + rnd(-0.4, 0.4) });
    },
    land: function (t, o, I, p, vol) {
      var v = (0.4 + 0.6 * I) * vol;
      tone({ t: t, f: 65, f1: 32, d: 0.3, a: 0.002, v: 0.9 * v, pan: p });
      noise({ t: t, d: 0.16, a: 0.002, v: 0.5 * v, flt: { type: 'lowpass', f: 500 }, pan: p });
      tone({ t: t + 0.03, f: 230, f1: 150, d: 0.18, a: 0.002, v: 0.12 * v, flt: { type: 'bandpass', f: 230, q: 3 }, pan: p });     // suspension
      if (I > 0.4) noise({ t: t + 0.02, d: 0.12, a: 0.005, v: 0.12 * v, flt: { type: 'bandpass', f: 1800, q: 6 }, pan: p });      // tyre chirp
    },
    ui: function (t, o, I, p, vol) { tone({ t: t, f: 1900, f1: 1300, d: 0.03, a: 0.001, v: 0.09 * vol }); },
    pop: function (t) { enginePop(t, Math.random() < 0.3); },
    shift: function (t, o, I, p, vol) { gearClunk(t, vol); },
    riser: function (t, o, I, p, vol) { riser(t, o.duration || 1.4, vol); },
    impact: function (t, o, I, p, vol) { impact(t, (0.5 + 0.5 * I) * vol); }
  };
  function impact(t, v) {
    tone({ t: t, f: 110, f1: 30, d: 1.2, a: 0.002, v: 0.95 * v });
    noise({ t: t, d: 0.9, a: 0.002, v: 0.45 * v, flt: { type: 'lowpass', f: 1500, f1: 120, dur: 0.8 }, verb: 0.5 });
  }
  function riser(t, d, v) {
    noise({ t: t, buf: S.pink, d: 0.04, hold: 0, a: d, v: 0.22 * v, flt: { type: 'bandpass', f: 300, f1: 5000, q: 2, dur: d }, verb: 0.3 });
    tone({ t: t, type: 'sawtooth', f: 110, f1: 440, sweep: d, d: 0.04, a: d, v: 0.07 * v, flt: { type: 'lowpass', f: 400, f1: 4000, dur: d } });
  }
  function gatedSnare(t, v) {      // stings: 80s gated-reverb snare, tone body + noise held flat then chopped
    tone({ t: t, f: 220, f1: 165, d: 0.08, a: 0.001, v: 0.45 * v });
    noise({ t: t, d: 0.03, hold: 0.16, a: 0.001, v: 0.5 * v, flt: { type: 'bandpass', f: 1700, q: 0.6 }, flt2: { type: 'highpass', f: 300 }, verb: 0.35 });
    noise({ t: t, d: 0.06, a: 0.001, v: 0.35 * v, flt: { type: 'highpass', f: 4500 } });
  }

  /* ---------------------------------------------------------------- chapter 3 "THE CREW": bombs, the trap, nitro, slow motion,
     the crew switch, the gun-store till and the vault's money burst. Same primitives and level targets as above. */
  GAP.explosion = 0.07; GAP.bombDrop = 0.15; GAP.bombBeep = 0.03; GAP.thermalBeep = 0.03; GAP.nitro = 0.4; GAP.slowIn = 0.3; GAP.slowOut = 0.3;
  GAP.switchUp = 0.12; GAP.switchDown = 0.12; GAP.purchase = 0.15; GAP.moneyBurst = 0.4;
  LOWPRIO.bombBeep = 1; LOWPRIO.thermalBeep = 1; LOWPRIO.switchUp = 1;
  TRIM.explosion = 0.8; TRIM.bombDrop = 1.3; TRIM.bombBeep = 2.6; TRIM.thermalBeep = 3.2; TRIM.slowIn = 0.85; TRIM.slowOut = 2.2;
  TRIM.switchUp = 3.5; TRIM.switchDown = 0.7; TRIM.purchase = 0.9; TRIM.moneyBurst = 1.6;
  // o.far (0..1, distance: duller + wetter), o.mega (the gas trap: a second, deeper fireball), o.pitch (beeps), o.duration (whooshes), o.stamp (purchase)
  // ~20 layers (70 nodes for the trap's mega blast, OS_CAP is 72): they count at 40% so one blast can't starve the
  // crashes, the slow-motion whoosh and the chain blasts right after it (a blast's nodes live 1-3 s; the real count tops
  // out a few dozen nodes above the cap for that long)
  SFX.explosion = function (t, o, I, p, vol) { costK = 0.4; try { explosionLayers(t, o, I, p, vol); } finally { costK = 1; } };
  function explosionLayers(t, o, I, p, vol) {
    var far = clamp(o.far != null ? o.far : 0, 0, 1), v = (0.5 + 0.5 * I) * vol, nf = 1 - far * 0.8, big = !!o.mega;
    // 1. the pressure crack (bright, a few ms) - distance eats it first
    noise({ t: t, d: 0.05 + 0.05 * I, a: 0.0008, v: 1.0 * v * nf, flt: { type: 'highpass', f: 700 }, flt2: { type: 'lowpass', f: 9000 - far * 7000 }, pan: p });
    tone({ t: t, type: 'triangle', f: 1900, f1: 220, d: 0.045, a: 0.0006, v: 0.22 * v * nf });
    // 2. the boom: sub drop + chest-thump body + the fireball's low roar
    tone({ t: t + 0.004, f: 76, f1: 25, sweep: 0.8 + 0.7 * I, d: 1.0 + 1.3 * I, a: 0.004, v: 0.85 * v });
    tone({ t: t + 0.004, type: 'triangle', f: 160, f1: 46, sweep: 0.3, d: 0.4 + 0.4 * I, a: 0.003, v: 0.36 * v });
    noise({ t: t + 0.006, buf: S.brown, d: 1.4 + 1.6 * I, a: 0.006, v: 0.95 * v, flt: { type: 'lowpass', f: 400 + 2200 * nf, f1: 100, dur: 1.2 + I }, pan: p * 0.5, verb: 0.4 + far * 0.4 });
    noise({ t: t + 0.01, buf: S.pink, d: 0.7 + 0.7 * I, a: 0.004, v: 1.05 * v * (0.4 + 0.6 * nf), flt: { type: 'bandpass', f: 1100, f1: 220, q: 0.6, dur: 1.0 }, verb: 0.35 }); // the fireball's roar
    noise({ t: t + 0.003, d: 0.28 + 0.2 * I, a: 0.002, v: 0.42 * v * nf, flt: { type: 'bandpass', f: 2400, f1: 520, q: 0.7, dur: 0.3 }, verb: 0.25, pan: p * 0.6 }); // the air tearing (small speakers hear this)
    // 3. the rumble rolling off the buildings
    noise({ t: t + 0.07, buf: S.brown, d: 1.8 + 2.2 * I, a: 0.22, v: 0.34 * v, flt: { type: 'lowpass', f: 300, f1: 85, dur: 3 }, verb: 0.65 });
    // 4. debris: chunks, glass and sheet metal raining down
    var n = Math.max(1, 1 + Math.round(I * 3) - Math.round(far * 2));
    for (var i = 0; i < n; i++) noise({ t: t + 0.12 + rnd(0, 0.8) * (0.6 + I), d: rnd(0.03, 0.08), a: 0.001, v: rnd(0.24, 0.4) * v * nf, flt: { type: 'bandpass', f: rnd(700, 3400), q: rnd(1.5, 4) }, verb: 0.25 });
    for (var k = 0; k < Math.round(I * 2 * nf); k++) tone({ t: t + 0.2 + rnd(0, 1.0), f: rnd(900, 3400), d: rnd(0.08, 0.22), a: 0.001, v: rnd(0.02, 0.045) * v, pan: clamp(p + rnd(-0.6, 0.6), -1, 1) });
    if (big) {
      tone({ t: t + 0.13, f: 62, f1: 21, sweep: 1.7, d: 2.6, a: 0.01, v: 0.8 * v });
      noise({ t: t + 0.13, buf: S.brown, d: 2.8, a: 0.03, v: 0.65 * v, flt: { type: 'lowpass', f: 1300, f1: 75, dur: 2.6 }, verb: 0.6 });
      for (var c = 0; c < 4; c++) noise({ t: t + 0.4 + rnd(0, 1.6), d: rnd(0.01, 0.025), a: 0.0005, v: rnd(0.06, 0.12) * v * nf, flt: { type: 'bandpass', f: rnd(1500, 4200), q: 2 } }); // fire crackle
    }
  };
  SFX.bombDrop = function (t, o, I, p, vol) {
    // the canister hits the asphalt: body thump + clank, a short skitter, then the arming chirp
    tone({ t: t, f: 150, f1: 82, d: 0.09, a: 0.001, v: 0.55 * vol, pan: p });
    noise({ t: t, d: 0.035, a: 0.0008, v: 0.4 * vol, flt: { type: 'bandpass', f: 2600, q: 2.5 }, pan: p });
    bell(t, 1180, [[1, 1, 1], [2.71, 0.5, 0.55], [4.13, 0.3, 0.35]], 0.22, 0.09 * vol, { pan: p, verb: 0.15 });
    noise({ t: t + 0.075, d: 0.02, a: 0.001, v: 0.2 * vol, flt: { type: 'bandpass', f: 3400, q: 3 }, pan: p });
    noise({ t: t + 0.13, d: 0.015, a: 0.001, v: 0.12 * vol, flt: { type: 'bandpass', f: 3000, q: 3 }, pan: p });
    tone({ t: t + 0.24, wave: S.wSoft, f: 1870, d: 0.03, hold: 0.025, a: 0.002, v: 0.07 * vol, flt: { type: 'lowpass', f: 5000 }, pan: p });
    tone({ t: t + 0.31, wave: S.wSoft, f: 2490, d: 0.03, hold: 0.025, a: 0.002, v: 0.07 * vol, flt: { type: 'lowpass', f: 5000 }, pan: p });
  };
  SFX.bombBeep = function (t, o, I, p, vol) {
    var f = 2650 * clamp(o.pitch != null ? o.pitch : 1, 0.5, 2);
    tone({ t: t, wave: S.wSoft, f: f, d: 0.025, hold: 0.03, a: 0.001, v: 0.075 * vol, flt: { type: 'lowpass', f: 6000 }, pan: p });
    tone({ t: t, f: f * 0.5, d: 0.04, a: 0.001, v: 0.03 * vol, pan: p });
  };
  SFX.thermalBeep = function (t, o, I, p, vol) {
    // the vault charge: a harsher two-step chirp over the sizzle of the thermite cell.
    // o.intensity = how far the fuse has burnt (0..1): higher, tighter and hotter toward the blast; o.pitch overrides the pitch
    var u = o.intensity != null ? I : 0, k = clamp(o.pitch != null ? o.pitch : 1 + 0.4 * u, 0.5, 2), gap = 0.07 - 0.025 * u, lv = vol * (0.85 + 0.3 * u);
    tone({ t: t, type: 'square', f: 1480 * k, d: 0.02, hold: 0.035 - 0.01 * u, a: 0.001, v: 0.045 * lv, flt: { type: 'lowpass', f: 3800 }, pan: p });
    tone({ t: t + gap, type: 'square', f: 1975 * k, d: 0.02, hold: 0.03 - 0.008 * u, a: 0.001, v: 0.04 * lv, flt: { type: 'lowpass', f: 4200 }, pan: p });
    noise({ t: t, d: 0.09 + 0.06 * u, a: 0.004, v: (0.03 + 0.03 * u) * lv, flt: { type: 'highpass', f: 6000 - 2000 * u }, pan: p });
  };
  SFX.nitro = function (t, o, I, p, vol) {
    // valve "pssht", a whoosh into the jet roar, a kick in the back
    noise({ t: t, d: 0.12, a: 0.004, v: 0.35 * vol, flt: { type: 'highpass', f: 3500 }, pan: p });
    noise({ t: t + 0.02, buf: S.pink, d: 0.7, a: 0.12, v: 0.45 * vol, flt: { type: 'bandpass', f: 500, f1: 2800, q: 1.1, dur: 0.3 }, flt2: { type: 'lowpass', f: 7000 }, verb: 0.2 });
    tone({ t: t + 0.04, type: 'sawtooth', f: 48, f1: 66, sweep: 0.5, d: 0.9, hold: 0.2, a: 0.06, v: 0.22 * vol, flt: { type: 'lowpass', f: 300, f1: 1100, dur: 0.5 } });
    tone({ t: t + 0.03, f: 90, f1: 40, d: 0.35, a: 0.004, v: 0.6 * vol });
    noise({ t: t + 0.08, d: 1.3, a: 0.15, v: 0.12 * vol, flt: { type: 'bandpass', f: 5200, q: 0.9 }, verb: 0.15 });
  };
  SFX.slowIn = function (t, o, I, p, vol) {
    // time drags: a falling "vwoom", the air closing in, one slow heartbeat
    tone({ t: t, type: 'triangle', f: 520, f1: 60, sweep: 0.75, d: 0.85, a: 0.02, v: 0.18 * vol, flt: { type: 'lowpass', f: 2400, f1: 300, dur: 0.75 } });
    noise({ t: t, buf: S.pink, d: 0.8, a: 0.05, v: 0.3 * vol, flt: { type: 'lowpass', f: 5000, f1: 260, dur: 0.7 }, verb: 0.5 });
    tone({ t: t + 0.05, f: 70, f1: 34, d: 0.9, a: 0.01, v: 0.6 * vol, verb: 0.3 });
  };
  SFX.slowOut = function (t, o, I, p, vol) {
    noise({ t: t, buf: S.pink, d: 0.12, a: 0.35, v: 0.28 * vol, flt: { type: 'bandpass', f: 250, f1: 3800, q: 1, dur: 0.4 }, verb: 0.3 });
    tone({ t: t, type: 'triangle', f: 70, f1: 480, sweep: 0.4, d: 0.12, a: 0.32, v: 0.14 * vol, flt: { type: 'lowpass', f: 400, f1: 3000, dur: 0.4 } });
  };
  SFX.switchUp = function (t, o, I, p, vol) {
    // the sky cam lifting off: a rising whoosh with a thin airy shimmer
    var d = clamp(o.duration != null ? o.duration : 0.55, 0.2, 2);
    noise({ t: t, buf: S.pink, d: d * 0.5, a: d * 0.5, v: 0.34 * vol, flt: { type: 'bandpass', f: 350, f1: 3200, q: 1.3, dur: d * 0.55 }, flt2: { type: 'lowpass', f: 7000 }, verb: 0.35, pan: p });
    tone({ t: t + d * 0.1, type: 'triangle', f: 660, f1: 1320, sweep: d * 0.6, d: d * 0.5, a: d * 0.35, v: 0.035 * vol, verb: 0.5 });
  };
  SFX.switchDown = function (t, o, I, p, vol) {
    // dropping into the next character: air rushing down, then a heavy thump
    noise({ t: t, buf: S.pink, d: 0.08, a: 0.16, v: 0.22 * vol, flt: { type: 'bandpass', f: 2600, f1: 500, q: 1.2, dur: 0.18 } });
    var h = t + 0.17;
    tone({ t: h, f: 110, f1: 34, d: 0.55, a: 0.002, v: 0.95 * vol });
    tone({ t: h, type: 'triangle', f: 220, f1: 90, d: 0.12, a: 0.001, v: 0.25 * vol });
    noise({ t: h, buf: S.brown, d: 0.5, a: 0.002, v: 0.6 * vol, flt: { type: 'lowpass', f: 1100, f1: 90, dur: 0.45 }, verb: 0.45 });
  };
  SFX.purchase = function (t, o, I, p, vol) {
    // the till (drawer ratchet + bell), then the PURCHASED stamp
    SFX.cash(t, o, I, p, 1.6 * vol);
    var s = t + clamp(o.stamp != null ? o.stamp : 0.32, 0, 2);
    tone({ t: s, f: 170, f1: 62, d: 0.16, a: 0.001, v: 0.75 * vol, pan: p });
    noise({ t: s, d: 0.07, a: 0.0008, v: 0.45 * vol, flt: { type: 'lowpass', f: 1500 }, verb: 0.25 });
    noise({ t: s, d: 0.025, a: 0.0005, v: 0.2 * vol, flt: { type: 'highpass', f: 3500 } });
  };
  SFX.moneyBurst = function (t, o, I, p, vol) {
    // a fwump, then the air full of banknotes (dense at first, thinning out) and a glint
    var d = clamp(o.duration != null ? o.duration : 1.4, 0.4, 4);
    tone({ t: t, f: 120, f1: 50, d: 0.3, a: 0.003, v: 0.45 * vol });
    noise({ t: t, buf: S.pink, d: d * 0.75, a: 0.03, v: 0.4 * vol, flt: { type: 'bandpass', f: 900, f1: 2600, q: 0.9, dur: d * 0.5 }, verb: 0.3 });
    for (var i = 0; i < 10; i++) noise({ t: t + Math.pow(Math.random(), 1.6) * d, d: rnd(0.02, 0.05), a: 0.002, v: rnd(0.18, 0.3) * vol, flt: { type: 'bandpass', f: rnd(1400, 4200), q: rnd(1.2, 2.5) } });
    bell(t + 0.15, 3520, [[1, 1, 1], [2.76, 0.3, 0.5]], 0.5, 0.035 * vol, { verb: 0.5 });
  };

  /* ---------------------------------------------------------------- chapter 4 "THE BATTLE OF KATZIR": the glove, the jet boots, the shield,
     the missiles and the mega beam; the Swarm (saucers, walkers, bombers, the mothership); portals, the rift, Titan and the other Idos.
     Same primitives and level targets as above. Every one of them reads o.pitch (a frequency multiplier, 0.4..2.5; the very low and
     very high ones bend it gently) and o.intensity where it says so. Long stings create their later layers just in time (later()),
     so one big moment never holds the one-shot voice budget for its whole length. */
  // [gap s, trim, class]. class 1: low priority (yields first, like LOWPRIO above); class 2: the player's own feedback and the story's
  // big beats - they may run past the one-shot budget up to CRIT_CAP, because a shot, a kill or a hit that makes no sound reads as a bug
  var C4 = {
    pulse: [0.03, 2.0, 2], pulseHit: [0.05, 1.6, 1], alienZap: [0.04, 5], alienHit: [0.05, 1.5, 1], saucerDown: [0.06, 0.85, 2], walkerStep: [0.06, 0.9, 1],
    beamCharge: [0.1, 1.2, 2], beamFire: [0.08, 0.9, 2], megaBeam: [0.5, 0.75, 2], shieldOn: [0.15, 2.1, 2], shieldHit: [0.05, 1.3, 1], shieldBreak: [0.12, 0.9, 2],
    parry: [0.08, 1.4, 2], jet: [0.05, 1.25, 2], jumpM: [0.08, 2.1, 2], dashM: [0.12, 1.3, 2], missileLock: [0.04, 6, 2], missileFire: [0.03, 1.5, 2],
    gadgetGet: [0.5, 1.0, 2], cellGet: [0.06, 3.8, 2], portalOpen: [0.2, 1.1, 2], portalClose: [0.2, 1.3], riftWhoosh: [0.6, 0.95, 2], riftHit: [0.1, 1.1, 2],
    sparkGet: [0.03, 4.8, 1], tokenGet: [0.3, 1.9, 2], variantJoin: [0.25, 1.1, 2], allyArrive: [0.2, 1.2, 2], titanLand: [0.5, 0.8, 2], mothershipHorn: [0.8, 0.4, 2],
    doomCharge: [0.8, 0.5, 2], doomFire: [0.3, 0.42, 2], townHit: [0.1, 1.1, 2], houseCollapse: [0.3, 0.9, 2], heroDown: [1, 1.1, 2], heroHurt: [0.12, 1.2, 2],
    revive: [0.5, 1.4, 2], waveStart: [0.8, 1.1, 2], waveClear: [0.8, 1.2, 2], victory: [2, 0.7, 2], glitch: [0.08, 4, 2],
    overheat: [0.4, 1.6, 2], jetOut: [0.4, 5, 2], deny: [0.15, 5.5, 2], allyDown: [0.3, 1.1], swordSwing: [0.08, 1.3], kick: [0.08, 1.3], ringThrow: [0.1, 3.2],
    flame: [0.1, 1.3], gravity: [0.15, 1.05], servo: [0.15, 4, 1], toss: [0.15, 3, 2], titanHit: [0.4, 0.85, 2], titanDive: [0.5, 1.2, 2], visor: [0.3, 4, 2],
    stomp: [0.12, 0.95], powerUp: [0.3, 1.8], blast: [0.07, 0.9]
  };
  var CRIT = {}, CRIT_CAP = OS_CAP * 1.6;
  for (var c4 in C4) { GAP[c4] = C4[c4][0]; TRIM[c4] = C4[c4][1]; if (C4[c4][2] === 1) LOWPRIO[c4] = 1; else if (C4[c4][2] === 2) CRIT[c4] = 1; }
  // pitch multiplier from o.pitch; e < 1 compresses it (e = 0.5: pitch 0.5 -> 0.71) for sounds callers push very far
  function PK(o, e) { var k = clamp(o.pitch != null ? o.pitch : 1, 0.4, 2.5); return e ? Math.pow(k, e) : k; }
  function semis(k) { return 12 * Math.log(k) / Math.LN2; }
  // run fn(at) just before ctx time `at` (from the housekeeping tick); dropped after stopAll (new generation) or while muted
  function later(at, fn) { var gen = S.gen; S.reap.push({ at: at - 0.12, fn: function () { if (S && S.gen === gen && enabled()) fn(Math.max(at, now() + 0.005)); } }); wake(); }
  // a stereo panner sweeping a -> b over d, for o.dest (torn down by the housekeeping tick)
  function sweepPan(t, d, a, b) {
    if (!S.hasPan) return null;
    var pn = S.ctx.createStereoPanner(); pn.pan.setValueAtTime(clamp(a, -1, 1), t); pn.pan.linearRampToValueAtTime(clamp(b, -1, 1), t + d);
    pn.connect(S.gen.dry);
    S.reap.push({ at: t + d + 1, fn: function () { try { pn.disconnect(); } catch (e) {} } }); wake();
    return pn;
  }
  // like tone() with a vibrato LFO on the pitch: o.lfo Hz (-> o.lfo1 over the sweep), o.depth cents. Saucers, alien horns, warbles
  function wob(o) {
    var c = S.ctx, t = o.t != null ? o.t : now(), src = c.createOscillator(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain(), nodes = [src, g, l, lg], head = src;
    if (zg) g.gain.value = 0;
    if (o.wave) src.setPeriodicWave(o.wave); else src.type = o.type || 'sine';
    var sw = o.sweep || o.d || 0.2;
    src.frequency.setValueAtTime(o.f, t);
    if (o.f1 != null && o.f1 !== o.f) src.frequency.exponentialRampToValueAtTime(Math.max(1, o.f1), t + sw);
    l.frequency.setValueAtTime(o.lfo || 6, t); if (o.lfo1) l.frequency.linearRampToValueAtTime(o.lfo1, t + sw);
    lg.gain.value = o.depth || 40; l.connect(lg); lg.connect(src.detune);
    if (o.flt) {
      var f = filt(c, o.flt); nodes.push(f);
      if (o.flt.f1 != null) f.frequency.exponentialRampToValueAtTime(Math.max(20, o.flt.f1), t + (o.flt.dur || sw));
      src.connect(f); head = f;
    }
    head.connect(g);
    var end = envelope(g, t, o.a || 0.004, o.hold || 0, o.d || 0.2, o.v);
    route(g, o, nodes);
    src.start(t); l.start(t); src.stop(end); l.stop(end); finish(src, nodes);
  }
  // lean chord: one oscillator per note into one filter and one envelope (n + 2 nodes). o: t, notes (midi), type|wave, det, a, hold, d, v, flt, pan, verb
  function chord(o) {
    var c = S.ctx, t = o.t, g = c.createGain(), nodes = [g], srcs = [], f = null;
    if (o.flt) { f = filt(c, o.flt); nodes.push(f); if (o.flt.f1 != null) f.frequency.exponentialRampToValueAtTime(Math.max(20, o.flt.f1), t + (o.flt.dur || o.d)); f.connect(g); }
    for (var i = 0; i < o.notes.length; i++) {
      var s = c.createOscillator(); if (o.wave) s.setPeriodicWave(o.wave); else s.type = o.type || 'triangle';
      s.frequency.value = mtof(o.notes[i]); s.detune.value = (o.det || 0) * (i & 1 ? 1 : -1) * (1 + i * 0.3);
      s.connect(f || g); srcs.push(s); nodes.push(s);
    }
    var end = envelope(g, t, o.a || 0.01, o.hold || 0, o.d || 0.5, o.v / Math.sqrt(o.notes.length));
    route(g, o, nodes);
    srcs.forEach(function (s) { s.start(t); s.stop(end); }); finish(srcs[0], nodes);
  }
  function shift(notes, st) { return notes.map(function (m) { return m + st; }); }
  // an electric arc: white noise in a band, chopped into spiky bursts by a fast random modulator (7 nodes for any length).
  // o: rate (burst density, ~8 sparse .. 45 dense), q, f1 (band sweep), a, hold, pan, verb
  function arc(t, d, f, v, o) {
    o = o || {};
    var c = S.ctx, src = c.createBufferSource(), bp = c.createBiquadFilter(), am = c.createGain(), g = c.createGain(), mod = c.createBufferSource(), sh = c.createWaveShaper(), nodes = [src, bp, am, g, mod, sh];
    if (!S.cSpike) { var n = 256, cv = new Float32Array(n); for (var i = 0; i < n; i++) { var x = i / (n - 1) * 2 - 1; cv[i] = x > 0.22 ? Math.pow((x - 0.22) / 0.78, 1.4) * 2.2 : 0; } S.cSpike = cv; }
    src.buffer = S.white; src.loop = true; if (zg) g.gain.value = 0;
    bp.type = 'bandpass'; bp.Q.value = o.q || 1.1; bp.frequency.setValueAtTime(f, t); if (o.f1) bp.frequency.exponentialRampToValueAtTime(o.f1, t + d);
    mod.buffer = S.smooth; mod.loop = true; mod.playbackRate.value = o.rate || 30; sh.curve = S.cSpike;
    am.gain.value = 0; mod.connect(sh); sh.connect(am.gain);
    src.connect(bp); bp.connect(am); am.connect(g);
    var end = envelope(g, t, o.a || 0.008, o.hold != null ? o.hold : d * 0.5, d * 0.5, v);
    route(g, o, nodes);
    src.start(t, Math.random()); mod.start(t, Math.random() * 3); src.stop(end); mod.stop(end); finish(src, nodes);
  }

  /* ---- the hero's gadgets */
  SFX.pulse = function (t, o, I, p, vol) {
    // the pulse glove: a soft, round "pew" with a thump of recoil. ~6 a second, so short, mellow and a hair different every time
    var k = PK(o) * rnd(0.97, 1.03);
    tone({ t: t, type: 'triangle', f: 1250 * k, f1: 380 * k, sweep: 0.075, d: 0.085, a: 0.0015, v: 0.2 * vol, flt: { type: 'lowpass', f: 4200 }, pan: p, verb: 0.06 });
    tone({ t: t, wave: S.wSoft, f: 2500 * k, f1: 1100 * k, sweep: 0.03, d: 0.03, a: 0.001, v: 0.045 * vol, pan: p });
    tone({ t: t, f: 170 * k, f1: 85, d: 0.06, a: 0.002, v: 0.3 * vol });
  };
  SFX.pulseHit = function (t, o, I, p, vol) {
    var k = PK(o) * rnd(0.92, 1.08);
    noise({ t: t, d: 0.045, a: 0.001, v: 0.3 * vol, flt: { type: 'bandpass', f: 2600 * k, q: 1.4 }, pan: p });
    tone({ t: t, type: 'triangle', f: 900 * k, f1: 320 * k, d: 0.05, a: 0.001, v: 0.1 * vol, pan: p });
  };
  SFX.overheat = function (t, o, I, p, vol) {
    // the glove overheats: a sharp vent of steam, two falling warning blips, the metal ticking as it cools
    var k = PK(o);
    noise({ t: t, d: 0.5, hold: 0.1, a: 0.008, v: 0.3 * vol, flt: { type: 'highpass', f: 2600 * k }, flt2: { type: 'lowpass', f: 9000 }, pan: p, verb: 0.15 });
    tone({ t: t, wave: S.wSoft, f: 1250 * k, d: 0.04, hold: 0.05, a: 0.002, v: 0.07 * vol, flt: { type: 'lowpass', f: 4000 }, pan: p });
    tone({ t: t + 0.12, wave: S.wSoft, f: 880 * k, d: 0.06, hold: 0.07, a: 0.002, v: 0.07 * vol, flt: { type: 'lowpass', f: 4000 }, pan: p });
    for (var i = 0; i < 3; i++) noise({ t: t + 0.4 + i * rnd(0.12, 0.2), d: 0.012, a: 0.0005, v: 0.12 * vol, flt: { type: 'bandpass', f: 4200, q: 6 }, pan: p });
  };
  SFX.jumpM = function (t, o, I, p, vol) {
    var k = PK(o);
    noise({ t: t, buf: S.pink, d: 0.12, a: 0.015, v: 0.28 * vol, flt: { type: 'bandpass', f: 450 * k, f1: 1400 * k, q: 1.3, dur: 0.1 }, pan: p });
    tone({ t: t, f: 130 * k, f1: 70, d: 0.08, v: 0.35 * vol, pan: p });
  };
  SFX.jet = function (t, o, I, p, vol) {
    // the jet boots: a burst of thrust (roar + hiss). Fired every ~0.2 s while hovering, the bursts overlap into one steady jet
    var k = PK(o);
    noise({ t: t, buf: S.pink, d: 0.28, hold: 0.06, a: 0.03, v: 0.4 * vol, flt: { type: 'bandpass', f: 700 * k, f1: 1500 * k, q: 0.9, dur: 0.2 }, flt2: { type: 'lowpass', f: 5000 }, pan: p, verb: 0.1 });
    noise({ t: t, buf: S.brown, d: 0.3, hold: 0.05, a: 0.02, v: 0.45 * vol, flt: { type: 'lowpass', f: 380 * k }, pan: p });
    noise({ t: t, d: 0.16, a: 0.01, v: 0.06 * vol, flt: { type: 'highpass', f: 6000 }, pan: p });
  };
  SFX.jetOut = function (t, o, I, p, vol) {
    // out of fuel: the jets cough and sputter out
    var k = PK(o), x = t;
    for (var i = 0; i < 4; i++) { noise({ t: x, buf: S.pink, d: 0.05, a: 0.004, v: (0.35 - i * 0.07) * vol, flt: { type: 'bandpass', f: 900 * k * (1 - i * 0.12), q: 1.2 }, pan: p }); x += 0.06 + i * 0.03; }
    tone({ t: t, type: 'triangle', f: 320 * k, f1: 110 * k, sweep: 0.35, d: 0.35, a: 0.005, v: 0.06 * vol, pan: p });
  };
  SFX.dashM = function (t, o, I, p, vol) {
    // a jet-boosted dash: a hard, fast swish sweeping across, with a kick of thrust
    var k = PK(o), pn = sweepPan(t, 0.24, -0.6, 0.6);
    noise({ t: t, buf: S.pink, d: 0.22, a: 0.012, v: 0.45 * vol, flt: { type: 'bandpass', f: 2600 * k, f1: 600 * k, q: 1.2, dur: 0.22 }, flt2: { type: 'lowpass', f: 7000 }, dest: pn || undefined });
    noise({ t: t, buf: S.brown, d: 0.2, a: 0.008, v: 0.4 * vol, flt: { type: 'lowpass', f: 420 } });
    tone({ t: t, f: 110 * k, f1: 55, d: 0.12, v: 0.4 * vol });
  };
  SFX.shieldOn = function (t, o, I, p, vol) {
    // the energy shield snaps up: a rising "vwomm", a glassy ring and a hum that settles
    var k = PK(o);
    wob({ t: t, f: 200 * k, f1: 420 * k, sweep: 0.12, d: 0.4, a: 0.02, v: 0.28 * vol, lfo: 9, depth: 40, pan: p, verb: 0.25 });
    noise({ t: t, d: 0.2, a: 0.06, v: 0.18 * vol, flt: { type: 'bandpass', f: 700 * k, f1: 3200 * k, q: 1.6, dur: 0.12 }, pan: p });
    chord({ t: t + 0.06, notes: [88 + semis(k), 100 + semis(k)], type: 'sine', det: 4, a: 0.003, d: 0.45, v: 0.07 * vol, pan: p, verb: 0.4 });
  };
  SFX.shieldHit = function (t, o, I, p, vol) {
    // a hit on the energy shield: a muffled "thoom" through the field and a bright ring
    var k = PK(o) * rnd(0.95, 1.05), v = (0.6 + 0.4 * I) * vol;
    tone({ t: t, f: 260 * k, f1: 140 * k, d: 0.14, a: 0.002, v: 0.45 * v, pan: p });
    bell(t, 880 * k, [[1, 1, 1], [1.5, 0.5, 0.6], [2.76, 0.35, 0.4]], 0.28, 0.07 * v, { pan: p, verb: 0.2 });
    noise({ t: t, d: 0.06, a: 0.001, v: 0.3 * v, flt: { type: 'bandpass', f: 2200 * k, q: 1.5 }, pan: p });
  };
  SFX.shieldBreak = function (t, o, I, p, vol) {
    // a shield shatters (yours, or a plate of the elite's): a crack, a shower of glass, the field powering down
    var k = PK(o, 0.7), v = (0.6 + 0.4 * I) * vol;
    tone({ t: t, f: 120 * k, f1: 40, d: 0.4, a: 0.002, v: 0.7 * v, pan: p });
    noise({ t: t, d: 0.5, a: 0.001, v: 0.35 * v, flt: { type: 'highpass', f: 3000 * k }, pan: p, verb: 0.3 });
    tone({ t: t, type: 'sawtooth', f: 700 * k, f1: 70 * k, sweep: 0.5, d: 0.55, a: 0.004, v: 0.09 * v, flt: { type: 'lowpass', f: 2500, f1: 300, dur: 0.5 }, pan: p, verb: 0.2 });
    for (var i = 0; i < 5; i++) tone({ t: t + 0.02 + rnd(0, 0.35), f: rnd(2600, 6400) * k, d: rnd(0.05, 0.15), a: 0.001, v: rnd(0.03, 0.06) * v, pan: clamp(p + rnd(-0.5, 0.5), -1, 1) });
  };
  SFX.parry = function (t, o, I, p, vol) {
    // the perfect block: a punchy thump, a bright, long "TING" and two answering chimes
    var k = PK(o);
    bell(t, 1760 * k, [[1, 1, 1], [2.76, 0.45, 0.5], [5.4, 0.25, 0.3], [1.5, 0.3, 0.8]], 0.9, 0.11 * vol, { pan: p, verb: 0.5 });
    tone({ t: t, f: 140 * k, f1: 55, d: 0.2, a: 0.001, v: 0.7 * vol });
    noise({ t: t, d: 0.25, a: 0.002, v: 0.3 * vol, flt: { type: 'bandpass', f: 5000, f1: 1500, q: 1.2, dur: 0.25 }, pan: p, verb: 0.3 });
    tone({ t: t + 0.05, type: 'triangle', f: mtof(88) * k, d: 0.4, a: 0.002, v: 0.05 * vol, verb: 0.5, pan: -0.4 });
    tone({ t: t + 0.1, type: 'triangle', f: mtof(95) * k, d: 0.5, a: 0.002, v: 0.05 * vol, verb: 0.5, pan: 0.4 });
  };
  SFX.missileLock = function (t, o, I, p, vol) {
    // a target locked: a crisp double chirp (callers raise o.pitch with each lock)
    var k = PK(o);
    tone({ t: t, wave: S.wSoft, f: 1500 * k, d: 0.02, hold: 0.025, a: 0.001, v: 0.06 * vol, flt: { type: 'lowpass', f: 6000 }, pan: p });
    tone({ t: t + 0.055, wave: S.wSoft, f: 2000 * k, d: 0.04, hold: 0.02, a: 0.001, v: 0.06 * vol, flt: { type: 'lowpass', f: 6000 }, pan: p });
  };
  SFX.missileFire = function (t, o, I, p, vol) {
    // a micro-missile leaves the rack: an ignition pop, then a hissing rocket whooshing away
    var k = PK(o) * rnd(0.95, 1.05);
    noise({ t: t, d: 0.03, a: 0.0008, v: 0.4 * vol, flt: { type: 'bandpass', f: 1800 * k, q: 1 }, pan: p });
    tone({ t: t, f: 150 * k, f1: 60, d: 0.1, v: 0.4 * vol });
    noise({ t: t + 0.01, buf: S.pink, d: 0.4, a: 0.02, v: 0.34 * vol, flt: { type: 'bandpass', f: 1300 * k, f1: 3400 * k, q: 1.3, dur: 0.4 }, pan: p, verb: 0.15 });
  };
  SFX.megaBeam = function (t, o, I, p, vol) {
    // the ultimate: a thunderclap, then a roaring, singing column of light for o.duration (3 s) that fades into a ringing tail
    var k = PK(o), d = clamp(o.duration != null ? o.duration : 3, 0.5, 8), st = semis(k);
    noise({ t: t, d: 0.09, a: 0.0008, v: 0.9 * vol, flt: { type: 'highpass', f: 800 } });
    tone({ t: t, f: 70 * k, f1: 26, sweep: 1.2, d: 1.6, a: 0.003, v: 1 * vol });
    tone({ t: t + 0.004, type: 'triangle', f: 160 * k, f1: 50, sweep: 0.3, d: 0.5, a: 0.003, v: 0.4 * vol });
    noise({ t: t + 0.005, buf: S.brown, hold: d * 0.7, d: d * 0.4, a: 0.01, v: 0.55 * vol, flt: { type: 'lowpass', f: 1600, f1: 300, dur: d }, verb: 0.4 });       // the roar
    wob({ t: t, type: 'sawtooth', f: mtof(38 + st), hold: d * 0.75, d: d * 0.3, a: 0.02, v: 0.24 * vol, lfo: 46, depth: 30, flt: { type: 'lowpass', f: 2600, f1: 700, dur: d } });   // the column
    chord({ t: t, notes: shift([45, 50], st), type: 'sawtooth', det: 9, flt: { type: 'lowpass', f: 2000, f1: 600, dur: d }, a: 0.02, hold: d * 0.75, d: d * 0.3, v: 0.2 * vol, verb: 0.35 });
    chord({ t: t + 0.08, notes: shift([62, 69, 74, 78, 81], st), type: 'triangle', det: 7, a: 0.35, hold: d * 0.6, d: d * 0.5, v: 0.13 * vol, verb: 0.6 });   // the choir of light
    arc(t, d, 3000 * k, 0.22 * vol, { rate: 26, hold: d * 0.6, verb: 0.3 });
  };
  SFX.deny = function (t, o, I, p, vol) {
    var k = PK(o);
    tone({ t: t, wave: S.wSoft, f: 330 * k, d: 0.05, hold: 0.04, a: 0.003, v: 0.09 * vol, flt: { type: 'lowpass', f: 1800 }, pan: p });
    tone({ t: t + 0.11, wave: S.wSoft, f: 247 * k, d: 0.08, hold: 0.05, a: 0.003, v: 0.09 * vol, flt: { type: 'lowpass', f: 1500 }, pan: p });
  };
  SFX.gadgetGet = function (t, o, I, p, vol) {
    // a new gadget clamps on: a mechanical snap, a power-up sweep and a bright heroic chord (D major)
    var k = PK(o), st = semis(k);
    noise({ t: t, d: 0.025, a: 0.0008, v: 0.4 * vol, flt: { type: 'bandpass', f: 2600, q: 2 } });
    tone({ t: t, f: 140, f1: 70, d: 0.12, v: 0.5 * vol });
    tone({ t: t + 0.03, type: 'sawtooth', f: 220 * k, f1: 880 * k, sweep: 0.25, d: 0.1, a: 0.22, v: 0.05 * vol, flt: { type: 'lowpass', f: 900, f1: 5000, dur: 0.25 } });
    later(t + 0.26, function (h) {
      brass(h, shift([50, 57, 62, 66], st), 0.8, 0.3 * vol, { cut0: 500, cut1: 3200, open: 0.05, verb: 0.4 });
      tone({ t: h, f: 100, f1: 45, d: 0.3, v: 0.6 * vol });
      [74, 78, 81, 86].forEach(function (m, i) { tone({ t: h + i * 0.06, type: 'triangle', f: mtof(m + st), d: 0.5, a: 0.003, v: 0.06 * vol, verb: 0.5, pan: (i - 1.5) * 0.3 }); });
    });
  };
  SFX.cellGet = function (t, o, I, p, vol) {
    var k = PK(o) * rnd(0.98, 1.02);
    tone({ t: t, type: 'triangle', f: 600 * k, f1: 1300 * k, sweep: 0.09, d: 0.14, a: 0.003, v: 0.13 * vol, pan: p });
    bell(t + 0.07, 1760 * k, [[1, 1, 1], [2, 0.3, 0.6]], 0.35, 0.06 * vol, { pan: p, verb: 0.35 });
    noise({ t: t, d: 0.14, a: 0.04, v: 0.05 * vol, flt: { type: 'bandpass', f: 3000, f1: 8000, q: 1.5 }, pan: p });
  };
  SFX.heroHurt = function (t, o, I, p, vol) {
    // Ido takes a hit (o.intensity = how hard): a body blow, the suit crunching and sparking
    var k = PK(o) * rnd(0.95, 1.05), v = (0.5 + 0.5 * I) * vol;
    tone({ t: t, f: 140 * k, f1: 55, d: 0.18 + 0.1 * I, a: 0.002, v: 0.85 * v, pan: p });
    noise({ t: t, d: 0.1, a: 0.001, v: 0.45 * v, flt: { type: 'bandpass', f: 1100 * k, q: 1 }, pan: p });
    noise({ t: t + 0.02, d: 0.12 + 0.1 * I, a: 0.002, v: 0.1 * v, flt: { type: 'highpass', f: 5000 }, pan: p });
    tone({ t: t, type: 'sawtooth', f: 300 * k, f1: 160 * k, d: 0.12, a: 0.002, v: 0.05 * v, flt: { type: 'lowpass', f: 1500 }, pan: p });
  };
  SFX.heroDown = function (t, o, I, p, vol) {
    // Ido goes down: the suit's power whining away, a heavy fall, a sad chord, two slow heartbeats
    var k = PK(o);
    tone({ t: t, type: 'triangle', f: 620 * k, f1: 90 * k, sweep: 0.9, d: 1, a: 0.01, v: 0.12 * vol, flt: { type: 'lowpass', f: 2000, f1: 300, dur: 0.9 }, verb: 0.4 });
    tone({ t: t + 0.1, f: 100, f1: 38, d: 0.45, a: 0.002, v: 0.85 * vol });
    noise({ t: t + 0.1, d: 0.25, a: 0.002, v: 0.4 * vol, flt: { type: 'lowpass', f: 900 }, verb: 0.3 });
    chord({ t: t + 0.35, notes: [50, 57, 62, 65], type: 'sawtooth', det: 8, flt: { type: 'lowpass', f: 900, f1: 300, dur: 1.4 }, a: 0.2, hold: 0.3, d: 1.2, v: 0.12 * vol, verb: 0.5 });
    later(t + 0.95, function (h) { tone({ t: h, f: 62, f1: 38, d: 0.2, v: 0.5 * vol }); tone({ t: h + 0.36, f: 62, f1: 38, d: 0.2, v: 0.35 * vol }); });
  };
  SFX.revive = function (t, o, I, p, vol) {
    // back on your feet: two heartbeats, the suit powering back up and a warm major chord opening
    var k = PK(o), st = semis(k);
    tone({ t: t, f: 65, f1: 40, d: 0.18, v: 0.45 * vol }); tone({ t: t + 0.22, f: 65, f1: 40, d: 0.2, v: 0.55 * vol });
    tone({ t: t + 0.1, type: 'sawtooth', f: 110 * k, f1: 880 * k, sweep: 0.6, d: 0.1, a: 0.55, v: 0.05 * vol, flt: { type: 'lowpass', f: 600, f1: 4500, dur: 0.6 } });
    later(t + 0.55, function (h) {
      chord({ t: h, notes: shift([62, 66, 69, 74, 78], st), type: 'triangle', det: 6, a: 0.04, hold: 0.25, d: 1, v: 0.2 * vol, verb: 0.55 });
      tone({ t: h, type: 'triangle', f: mtof(86 + st), d: 0.8, a: 0.003, v: 0.05 * vol, verb: 0.5 });
    });
  };

  /* ---- the Swarm */
  SFX.alienZap = function (t, o, I, p, vol) {
    // a Swarm bolt: nasal, warbling and falling ("tsiooo") - never to be confused with the glove's round "pew"
    var k = PK(o) * rnd(0.96, 1.04);
    wob({ t: t, type: 'sawtooth', f: 1100 * k, f1: 260 * k, sweep: 0.2, d: 0.2, a: 0.003, v: 0.13 * vol, lfo: 38, depth: 90, flt: { type: 'bandpass', f: 1400 * k, q: 2.5 }, pan: p, verb: 0.12 });
    tone({ t: t, type: 'square', f: 1650 * k, f1: 600 * k, sweep: 0.08, d: 0.08, a: 0.001, v: 0.04 * vol, pan: p });
  };
  SFX.alienHit = function (t, o, I, p, vol) {
    // something hits alien metal (or an alien bolt lands): a hollow "tank" with an electric fizz
    var k = PK(o) * rnd(0.93, 1.07);
    bell(t, 620 * k, [[1, 1, 1], [2.32, 0.55, 0.6]], 0.16, 0.085 * vol, { pan: p });
    noise({ t: t, d: 0.07, a: 0.001, v: 0.22 * vol, flt: { type: 'bandpass', f: 1900 * k, q: 1.2 }, pan: p });
    tone({ t: t, f: 160 * k, f1: 80, d: 0.06, v: 0.25 * vol, pan: p });
  };
  SFX.saucerDown = function (t, o, I, p, vol) {
    // a saucer blown out of the sky: its hum spins down into a warbling whine; a crack, the boom, sparks and clanging hull
    var k = PK(o), v = (0.55 + 0.45 * I) * vol;
    wob({ t: t, type: 'sawtooth', f: 1300 * k, f1: 170 * k, sweep: 0.6, d: 0.6, a: 0.004, v: 0.08 * v, lfo: 16, lfo1: 5, depth: 120, flt: { type: 'bandpass', f: 1500 * k, f1: 400, q: 2 }, pan: p });
    noise({ t: t, d: 0.06 + 0.04 * I, a: 0.0008, v: 0.75 * v, flt: { type: 'highpass', f: 900 }, pan: p });
    tone({ t: t + 0.004, f: 95 * k, f1: 30, sweep: 0.5, d: 0.5 + 0.5 * I, a: 0.003, v: 0.85 * v });
    noise({ t: t + 0.006, buf: S.brown, d: 0.7 + 0.8 * I, a: 0.005, v: 0.95 * v, flt: { type: 'lowpass', f: 2600 * k, f1: 110, dur: 0.8 + 0.4 * I }, pan: p * 0.5, verb: 0.35 });
    arc(t + 0.02, 0.35 + 0.3 * I, 4200 * k, 0.32 * v, { rate: 34 });
    tone({ t: t + rnd(0.08, 0.3), f: rnd(700, 1600) * k, d: rnd(0.2, 0.35), a: 0.001, v: 0.06 * v, pan: p });
  };
  SFX.walkerStep = function (t, o, I, p, vol) {
    // a walker's foot: a heavy metal thud, a clank of plates, the hydraulics hissing
    var k = PK(o), v = (0.5 + 0.5 * I) * vol;
    tone({ t: t, f: 78 * k, f1: 34 * k, d: 0.3, a: 0.002, v: 0.9 * v, pan: p });
    noise({ t: t, d: 0.12, a: 0.002, v: 0.45 * v, flt: { type: 'lowpass', f: 520 * k }, pan: p });
    tone({ t: t + 0.012, f: 360 * k, d: 0.16, a: 0.002, v: 0.06 * v, pan: p });
    noise({ t: t + 0.05, d: 0.16, a: 0.02, v: 0.07 * v, flt: { type: 'bandpass', f: 4200, q: 1.2 }, pan: p });
  };
  SFX.beamCharge = function (t, o, I, p, vol) {
    // energy gathering: a rising, warbling whine over a swelling hum and a fizz that tightens (o.duration, 0.9 s)
    var k = PK(o), d = clamp(o.duration != null ? o.duration : 0.9, 0.2, 4), v = (0.6 + 0.4 * I) * vol;
    wob({ t: t, type: 'sawtooth', f: 160 * k, f1: 1250 * k, sweep: d, a: d * 0.92, d: 0.06, v: 0.1 * v, lfo: 6, lfo1: 30, depth: 35, flt: { type: 'bandpass', f: 500 * k, f1: 3000 * k, q: 3, dur: d }, pan: p, verb: 0.25 });
    tone({ t: t, f: 80 * k, f1: 160 * k, sweep: d, a: d * 0.85, d: 0.08, v: 0.32 * v, pan: p });
    noise({ t: t, d: 0.05, a: d * 0.95, v: 0.14 * v, flt: { type: 'bandpass', f: 1200 * k, f1: 6000, q: 2.5, dur: d }, pan: p });
  };
  SFX.beamFire = function (t, o, I, p, vol) {
    // a beam strike: a crack, then a fat buzzing column that thins out, with arcs fizzing on top (o.duration = the column, 0.35 s)
    var k = PK(o, 0.7), v = (0.55 + 0.45 * I) * vol, h = clamp(o.duration != null ? o.duration : 0.35, 0.05, 3);
    noise({ t: t, d: 0.05, a: 0.0008, v: 0.7 * v, flt: { type: 'highpass', f: 1200 }, pan: p });
    tone({ t: t, f: 120 * k, f1: 40, d: 0.5, a: 0.003, v: 0.75 * v });
    wob({ t: t, type: 'sawtooth', f: 110 * k, f1: 92 * k, sweep: h + 0.4, hold: h, d: 0.4, a: 0.01, v: 0.22 * v, lfo: 52, depth: 40, flt: { type: 'lowpass', f: 3200 * k, f1: 500, dur: h + 0.4 }, pan: p, verb: 0.3 });
    tone({ t: t, type: 'sawtooth', f: 165.5 * k, f1: 140 * k, hold: h, d: 0.35, a: 0.01, v: 0.1 * v, flt: { type: 'lowpass', f: 2400, f1: 400, dur: h + 0.35 }, pan: p });
    arc(t, h + 0.35, 3500 * k, 0.26 * v, { pan: p, rate: 45, verb: 0.2 });
  };
  SFX.mothershipHorn = function (t, o, I, p, vol) {
    // the mothership's horn: a vast, dissonant brass blast that sags and trembles, shaking the valley (o.duration, 2.6 s)
    var k = PK(o, 0.5), d = clamp(o.duration != null ? o.duration : 2.6, 0.5, 8), c = S.ctx;
    var lp = c.createBiquadFilter(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain(), nodes = [lp, g, l, lg], srcs = [l];
    lp.type = 'lowpass'; lp.Q.value = 2.5;
    lp.frequency.setValueAtTime(150, t); lp.frequency.exponentialRampToValueAtTime(1100 * k, t + 0.35); lp.frequency.exponentialRampToValueAtTime(260 * k, t + d);
    l.frequency.value = 5.5; lg.gain.value = 22; l.connect(lg);
    [[36, -8], [36, 9], [42, -5], [42, 6], [48, 3]].forEach(function (n) {        // C, F#, C: a tritone stack in detuned pairs
      var s = c.createOscillator(); s.type = 'sawtooth'; s.frequency.setValueAtTime(mtof(n[0]) * k, t); s.frequency.exponentialRampToValueAtTime(mtof(n[0] - 1.2) * k, t + d);
      s.detune.value = n[1]; lg.connect(s.detune); s.connect(lp); srcs.push(s); nodes.push(s);
    });
    lp.connect(g);
    var end = envelope(g, t, 0.18, d * 0.55, d * 0.45, 0.32 * vol);
    route(g, { pan: p * 0.5, verb: 0.6, echo: 0.35 }, nodes);
    srcs.forEach(function (s) { s.start(t); s.stop(end); }); finish(srcs[1], nodes);
    tone({ t: t, f: mtof(24) * k, f1: mtof(23) * k, hold: d * 0.5, d: d * 0.5, a: 0.2, v: 0.7 * vol });
    noise({ t: t, buf: S.brown, hold: d * 0.4, d: d * 0.6, a: 0.25, v: 0.25 * vol, flt: { type: 'lowpass', f: 220 }, verb: 0.5 });
  };
  SFX.doomCharge = function (t, o, I, p, vol) {
    // the mothership charges the beam that would erase Katzir: a deep drone climbing, arcs tightening, a pulse closing in (o.duration, 2 s)
    var k = PK(o, 0.6), d = clamp(o.duration != null ? o.duration : 2, 0.5, 8);
    wob({ t: t, type: 'sawtooth', f: 45 * k, f1: 180 * k, sweep: d, a: d * 0.9, d: 0.15, v: 0.3 * vol, lfo: 3, lfo1: 14, depth: 40, flt: { type: 'lowpass', f: 300, f1: 2600, dur: d }, verb: 0.3 });
    wob({ t: t, type: 'sawtooth', f: 67 * k, f1: 271 * k, sweep: d, a: d * 0.9, d: 0.15, v: 0.18 * vol, lfo: 2, lfo1: 11, depth: 30, flt: { type: 'lowpass', f: 300, f1: 2400, dur: d }, verb: 0.3 });
    tone({ t: t, f: 300 * k, f1: 2400 * k, sweep: d, a: d * 0.95, d: 0.05, v: 0.05 * vol, verb: 0.4 });
    arc(t, d, 1800 * k, 0.3 * vol, { f1: 6000, rate: 14, a: d * 0.8, hold: 0.02, verb: 0.3 });
    var n = Math.round(4 + d * 2.5);
    for (var i = 0; i < n; i++) (function (u) { later(t + d * Math.sqrt(u), function (h) { tone({ t: h, f: 72, f1: 40, d: 0.18, a: 0.002, v: (0.35 + 0.45 * u) * vol }); }); })(i / n);
  };
  SFX.doomFire = function (t, o, I, p, vol) {
    // the doom beam lands (also the mothership's death blasts): a pressure wave, a colossal boom, the beam roaring, the valley rumbling on
    var k = PK(o, 0.6), d = clamp(o.duration != null ? o.duration : 2.6, 0.5, 8);
    noise({ t: t, d: 0.12, a: 0.0008, v: 1 * vol, flt: { type: 'highpass', f: 500 } });
    tone({ t: t, f: 64 * k, f1: 20, sweep: 1.8, d: 2.6, a: 0.004, v: 1 * vol });
    tone({ t: t + 0.004, type: 'triangle', f: 150 * k, f1: 40, sweep: 0.4, d: 0.8, a: 0.003, v: 0.45 * vol });
    noise({ t: t + 0.006, buf: S.brown, d: 2.2, a: 0.006, v: 1 * vol, flt: { type: 'lowpass', f: 2600 * k, f1: 90, dur: 2 }, verb: 0.5 });
    noise({ t: t + 0.01, buf: S.pink, d: 1.2, a: 0.004, v: 0.8 * vol, flt: { type: 'bandpass', f: 1100 * k, f1: 200, q: 0.6, dur: 1.2 }, verb: 0.4 });
    wob({ t: t + 0.02, type: 'sawtooth', f: 55 * k, f1: 41 * k, sweep: d, hold: d * 0.6, d: d * 0.5, a: 0.05, v: 0.25 * vol, lfo: 30, depth: 50, flt: { type: 'lowpass', f: 1500, f1: 200, dur: d } });
    arc(t + 0.05, d * 0.8, 2600 * k, 0.24 * vol, { rate: 18 });
    later(t + 0.9, function (h) {
      noise({ t: h, buf: S.brown, d: d + 0.8, a: 0.2, v: 0.4 * vol, flt: { type: 'lowpass', f: 240, f1: 70, dur: d + 0.8 }, verb: 0.7 });
      for (var i = 0; i < 2; i++) noise({ t: h + rnd(0.05, 0.6), d: rnd(0.03, 0.08), a: 0.001, v: rnd(0.2, 0.35) * vol, flt: { type: 'bandpass', f: rnd(600, 3000), q: rnd(1.5, 3) }, pan: rnd(-0.6, 0.6) });
    });
  };

  SFX.blast = function (t, o, I, p, vol) {
    // a chapter-4 explosion (missiles, footballs, wrecks): the crack-boom-roar of 'explosion' in about half the voices, with the
    // debris as one arc instead of many one-shots. o.far (0..1) dulls and wets it, o.intensity sizes it
    var far = clamp(o.far != null ? o.far : 0, 0, 1), v = (0.5 + 0.5 * I) * vol, nf = 1 - far * 0.8, k = PK(o, 0.7);
    noise({ t: t, d: 0.05 + 0.05 * I, a: 0.0008, v: 0.9 * v * nf, flt: { type: 'highpass', f: 700 }, flt2: { type: 'lowpass', f: 9000 - far * 7000 }, pan: p });
    tone({ t: t + 0.004, f: 76 * k, f1: 25, sweep: 0.8 + 0.6 * I, d: 0.9 + 1.1 * I, a: 0.004, v: 0.85 * v });
    noise({ t: t + 0.006, buf: S.brown, d: 1.2 + 1.4 * I, a: 0.006, v: 0.95 * v, flt: { type: 'lowpass', f: (400 + 2200 * nf) * k, f1: 100, dur: 1 + I }, pan: p * 0.5, verb: 0.4 + far * 0.4 });
    noise({ t: t + 0.01, buf: S.pink, d: 0.6 + 0.6 * I, a: 0.004, v: 1.0 * v * (0.4 + 0.6 * nf), flt: { type: 'bandpass', f: 1100 * k, f1: 220, q: 0.6, dur: 0.9 }, pan: p });
    if (I > 0.35 && nf > 0.4) arc(t + 0.1, 0.5 + 0.6 * I, 2400 * k, 0.3 * v * nf, { rate: 8, q: 1.4, pan: p });
  };

  /* ---- Katzir */
  SFX.townHit = function (t, o, I, p, vol) {
    // a house in Katzir takes a hit: stone crunching, roof tiles clattering
    var k = PK(o), v = (0.5 + 0.5 * I) * vol;
    tone({ t: t, f: 120 * k, f1: 45, d: 0.3, a: 0.002, v: 0.75 * v, pan: p });
    noise({ t: t, d: 0.3, a: 0.002, v: 0.55 * v, flt: { type: 'bandpass', f: 900 * k, f1: 400, q: 0.8, dur: 0.3 }, pan: p, verb: 0.3 });
    for (var i = 0; i < 3; i++) { var tt = t + 0.06 + rnd(0, 0.35); tone({ t: tt, f: rnd(1700, 2600) * k, d: rnd(0.04, 0.09), a: 0.001, v: rnd(0.04, 0.07) * v, pan: clamp(p + rnd(-0.4, 0.4), -1, 1) }); noise({ t: tt, d: 0.03, a: 0.001, v: 0.12 * v, flt: { type: 'bandpass', f: 3000, q: 2 }, pan: p }); }
  };
  SFX.houseCollapse = function (t, o, I, p, vol) {
    // a house comes down: a groaning crack, walls and roof caving in, a long rumble of rubble and dust
    var k = PK(o), v = (0.6 + 0.4 * I) * vol;
    noise({ t: t, d: 0.09, a: 0.001, v: 0.55 * v, flt: { type: 'bandpass', f: 2200 * k, q: 1.2 }, pan: p });
    tone({ t: t + 0.05, type: 'sawtooth', f: 95 * k, f1: 60 * k, sweep: 0.5, d: 0.4, a: 0.05, v: 0.08 * v, flt: { type: 'lowpass', f: 600 }, pan: p });
    later(t + 0.25, function (h) {
      tone({ t: h, f: 70 * k, f1: 28, sweep: 0.8, d: 1.2, a: 0.004, v: 0.9 * v });
      noise({ t: h, buf: S.brown, d: 2, a: 0.04, v: 0.85 * v, flt: { type: 'lowpass', f: 1500 * k, f1: 120, dur: 1.8 }, pan: p * 0.5, verb: 0.5 });
      arc(h + 0.05, 1.3, 1100 * k, 0.5 * v, { rate: 7, q: 0.8, pan: p });          // rubble tumbling
      noise({ t: h + 0.25, buf: S.pink, d: 1.6, a: 0.3, v: 0.12 * v, flt: { type: 'highpass', f: 2500 } });
    });
  };

  /* ---- portals, the rift, the tunnel */
  SFX.portalOpen = function (t, o, I, p, vol) {
    // a ring of violet lightning tears space open: arcs crackling, the air sucked in, a shimmering chord swelling, a sub "whumm" (o.duration 1.6 s)
    var k = PK(o), st = semis(k), d = clamp(o.duration != null ? o.duration : 1.6, 0.4, 5);
    arc(t, d, 3200 * k, 0.4 * vol, { rate: 22, a: 0.05, hold: d * 0.5, pan: p, verb: 0.35, q: 0.9 });
    noise({ t: t, buf: S.pink, d: d * 0.55, a: d * 0.45, v: 0.32 * vol, flt: { type: 'bandpass', f: 200 * k, f1: 1800 * k, q: 1.4, dur: d * 0.5 }, pan: p });
    tone({ t: t, f: 46 * k, f1: 70 * k, sweep: d * 0.5, a: d * 0.4, d: d * 0.6, v: 0.55 * vol });
    chord({ t: t + 0.1, notes: shift([76, 80, 83, 87], st), type: 'triangle', det: 9, a: d * 0.4, hold: d * 0.15, d: d * 0.5, v: 0.1 * vol, verb: 0.6 });
    tone({ t: t + rnd(0.1, d * 0.5), type: 'sawtooth', f: rnd(1800, 3000) * k, f1: 120, sweep: 0.06, d: 0.07, a: 0.001, v: 0.06 * vol, flt: { type: 'highpass', f: 600 }, pan: p });   // one lightning zap
  };
  SFX.portalClose = function (t, o, I, p, vol) {
    // the portal snaps shut: air rushing back in, a falling "fwoomp" and a last spark
    var k = PK(o);
    noise({ t: t, buf: S.pink, d: 0.3, a: 0.03, v: 0.34 * vol, flt: { type: 'bandpass', f: 2600 * k, f1: 220 * k, q: 1.3, dur: 0.32 }, pan: p, verb: 0.3 });
    tone({ t: t, type: 'triangle', f: 700 * k, f1: 70 * k, sweep: 0.3, d: 0.32, a: 0.01, v: 0.14 * vol, pan: p, verb: 0.3 });
    tone({ t: t + 0.28, f: 110 * k, f1: 42, d: 0.3, a: 0.002, v: 0.6 * vol });
    noise({ t: t + 0.28, d: 0.04, a: 0.001, v: 0.2 * vol, flt: { type: 'bandpass', f: 3800 * k, q: 2 }, pan: p, verb: 0.4 });
  };
  SFX.riftWhoosh = function (t, o, I, p, vol) {
    // dragged into the rift: a huge rising rush sweeping across, arcs crackling, everything stretching up, then a pop through (o.duration 1.6 s)
    var k = PK(o), d = clamp(o.duration != null ? o.duration : 1.6, 0.4, 5), st = semis(k), pn = sweepPan(t, d, -0.7, 0.7);
    noise({ t: t, buf: S.pink, d: d * 0.25, a: d * 0.75, v: 0.45 * vol, flt: { type: 'bandpass', f: 150 * k, f1: 3800 * k, q: 1.2, dur: d * 0.8 }, flt2: { type: 'lowpass', f: 8000 }, verb: 0.35, dest: pn || undefined });
    wob({ t: t, type: 'sawtooth', f: 70 * k, f1: 560 * k, sweep: d * 0.85, a: d * 0.8, d: d * 0.2, v: 0.1 * vol, lfo: 3, lfo1: 22, depth: 60, flt: { type: 'lowpass', f: 400, f1: 4000, dur: d * 0.85 }, verb: 0.3 });
    tone({ t: t, f: 40 * k, f1: 75 * k, sweep: d, a: d * 0.7, d: d * 0.3, v: 0.6 * vol });
    arc(t + d * 0.2, d * 0.8, 2800 * k, 0.3 * vol, { rate: 20, a: d * 0.4, hold: 0.05, verb: 0.4 });
    chord({ t: t + d * 0.3, notes: shift([64, 71, 76, 80], st), type: 'triangle', det: 7, a: d * 0.6, d: 0.5, v: 0.1 * vol, verb: 0.7 });
    later(t + d * 0.96, function (h) {
      noise({ t: h, d: 0.5, a: 0.002, v: 0.3 * vol, flt: { type: 'highpass', f: 2500 }, verb: 0.6 });
      tone({ t: h, f: 160, f1: 50, d: 0.4, v: 0.6 * vol, verb: 0.3 });
    });
  };
  SFX.riftHit = function (t, o, I, p, vol) {
    // smacked by something flung out of another world: a thud, a crunch and the rift warbling around it
    var k = PK(o), v = (0.55 + 0.45 * I) * vol;
    tone({ t: t, f: 150 * k, f1: 55, d: 0.3, a: 0.002, v: 0.8 * v, pan: p });
    noise({ t: t, d: 0.16, a: 0.001, v: 0.45 * v, flt: { type: 'bandpass', f: 1400 * k, q: 0.9 }, pan: p, verb: 0.3 });
    wob({ t: t + 0.02, type: 'triangle', f: 700 * k, f1: 260 * k, sweep: 0.35, d: 0.4, a: 0.005, v: 0.08 * v, lfo: 11, depth: 120, pan: p, verb: 0.5 });
  };
  var SPARK = [86, 88, 90, 93, 95, 98];      // D major pentatonic: a stream of sparks climbs a little tune
  SFX.sparkGet = function (t, o, I, p, vol) {
    var k = PK(o); S.sparkN = ((S.sparkN || 0) + (Math.random() < 0.25 ? 2 : 1)) % SPARK.length;
    var m = SPARK[S.sparkN];
    tone({ t: t, type: 'triangle', f: mtof(m) * k, d: 0.22, a: 0.002, v: 0.07 * vol, pan: p, verb: 0.4 });
    tone({ t: t, f: mtof(m + 12) * k, d: 0.08, a: 0.001, v: 0.025 * vol, pan: p });
  };
  SFX.tokenGet = function (t, o, I, p, vol) {
    // a token from another Ido: a warm, magical rising chime over a soft swell (it will matter later)
    var k = PK(o), st = semis(k);
    [74, 78, 81, 85, 86].forEach(function (m, i) { tone({ t: t + i * 0.07, type: 'triangle', f: mtof(m + st), d: 0.6, a: 0.003, v: 0.07 * vol, verb: 0.55, pan: (i - 2) * 0.25 }); });
    chord({ t: t, notes: shift([62, 69, 74, 78], st), type: 'sine', det: 6, a: 0.25, hold: 0.2, d: 0.9, v: 0.16 * vol, verb: 0.6 });
    noise({ t: t, d: 0.5, a: 0.2, v: 0.05 * vol, flt: { type: 'bandpass', f: 4000, f1: 9000, q: 1.2 } });
  };
  SFX.glitch = function (t, o, I, p, vol) {
    // reality skips: the sound chopped into stuttering digital slices, pitch jumping, a buzz under it, then a tape-stop drop
    var k = PK(o), n = 6 + ((Math.random() * 4) | 0), x = t;
    for (var i = 0; i < n; i++) {
      var w = rnd(0.018, 0.045), f = pick([220, 330, 440, 660, 880, 1320]) * k * rnd(0.98, 1.02);
      if (Math.random() < 0.55) tone({ t: x, type: 'square', f: f, d: 0.004, hold: w, a: 0.001, v: rnd(0.03, 0.06) * vol, flt: { type: 'lowpass', f: 3500 }, pan: rnd(-0.6, 0.6) });
      else noise({ t: x, d: 0.004, hold: w, a: 0.001, v: rnd(0.1, 0.2) * vol, flt: { type: 'bandpass', f: rnd(800, 5000), q: 3 }, pan: rnd(-0.6, 0.6) });
      x += w + (Math.random() < 0.3 ? rnd(0.02, 0.06) : 0.004);
    }
    tone({ t: t, type: 'sawtooth', f: 50, d: 0.01, hold: x - t, a: 0.002, v: 0.05 * vol, flt: { type: 'lowpass', f: 700 } });
    tone({ t: x, type: 'sawtooth', f: 520 * k, f1: 40, sweep: 0.3, d: 0.32, a: 0.002, v: 0.07 * vol, flt: { type: 'lowpass', f: 2200, f1: 200, dur: 0.3 }, verb: 0.3 });
  };

  /* ---- Titan and the other Idos */
  SFX.titanDive = function (t, o, I, p, vol) {
    // Titan dives out of the sky: the jets screaming down toward you (o.duration 1.1 s)
    var k = PK(o), d = clamp(o.duration != null ? o.duration : 1.1, 0.3, 4);
    noise({ t: t, buf: S.pink, d: 0.15, a: d, v: 0.4 * vol, flt: { type: 'bandpass', f: 3200 * k, f1: 900 * k, q: 1.1, dur: d }, flt2: { type: 'lowpass', f: 8000 }, pan: p, verb: 0.25 });
    tone({ t: t, type: 'sawtooth', f: 520 * k, f1: 190 * k, sweep: d, d: 0.15, a: d, v: 0.06 * vol, flt: { type: 'lowpass', f: 2400 }, pan: p, verb: 0.2 });
    noise({ t: t, buf: S.brown, d: 0.2, a: d, v: 0.5 * vol, flt: { type: 'lowpass', f: 300, f1: 500, dur: d }, pan: p });
  };
  SFX.titanLand = function (t, o, I, p, vol) {
    // TITAN arrives: a three-point landing that cracks the hill - sub boom, ground crunch, armour clank, gravel, servos lifting him up
    var k = PK(o, 0.7);
    tone({ t: t, f: 85 * k, f1: 26, sweep: 0.9, d: 1.4, a: 0.002, v: 1 * vol });
    noise({ t: t, d: 0.05, a: 0.0008, v: 0.8 * vol, flt: { type: 'highpass', f: 600 }, pan: p });
    noise({ t: t + 0.004, buf: S.brown, d: 1.1, a: 0.004, v: 0.9 * vol, flt: { type: 'lowpass', f: 2400, f1: 120, dur: 0.9 }, pan: p * 0.5, verb: 0.45 });
    bell(t + 0.01, 210 * k, [[1, 1, 1], [2.31, 0.6, 0.6], [3.93, 0.35, 0.4]], 0.7, 0.13 * vol, { verb: 0.35 });
    later(t + 0.1, function (h) {
      noise({ t: h, buf: S.brown, d: 1.6, a: 0.15, v: 0.3 * vol, flt: { type: 'lowpass', f: 300, f1: 90, dur: 1.5 }, verb: 0.6 });
      arc(h + 0.02, 0.7, 2000, 0.4 * vol, { rate: 6, q: 1.5, pan: p });          // gravel skittering
      tone({ t: h + 0.45, type: 'sawtooth', f: 380 * k, f1: 760 * k, sweep: 0.45, d: 0.2, a: 0.3, hold: 0.1, v: 0.035 * vol, flt: { type: 'bandpass', f: 1200, q: 3 }, pan: p });
    });
  };
  SFX.titanHit = function (t, o, I, p, vol) {
    // Titan takes the hit meant for Ido: a huge armoured impact, sparks spitting, the suit's power sagging away
    var k = PK(o, 0.7);
    noise({ t: t, d: 0.06, a: 0.0008, v: 0.8 * vol, flt: { type: 'highpass', f: 800 }, pan: p });
    tone({ t: t, f: 95 * k, f1: 28, sweep: 0.7, d: 1.1, a: 0.002, v: 1 * vol });
    noise({ t: t + 0.004, buf: S.brown, d: 0.9, a: 0.004, v: 0.8 * vol, flt: { type: 'lowpass', f: 2200, f1: 120, dur: 0.8 }, pan: p * 0.5, verb: 0.4 });
    bell(t + 0.005, 260 * k, [[1, 1, 1], [2.31, 0.6, 0.6], [3.93, 0.35, 0.45]], 0.8, 0.14 * vol, { pan: p, verb: 0.3 });
    arc(t + 0.05, 1.1, 3800, 0.3 * vol, { rate: 16, pan: p, verb: 0.25 });
    tone({ t: t + 0.15, type: 'sawtooth', f: 900 * k, f1: 50 * k, sweep: 1.3, d: 1.4, a: 0.01, v: 0.07 * vol, flt: { type: 'lowpass', f: 3000, f1: 200, dur: 1.3 }, pan: p, verb: 0.3 });
  };
  SFX.visor = function (t, o, I, p, vol) {
    // the helmet slides open (or shut): a latch click, a short servo slide, a breath of air, the second latch
    var k = PK(o, 0.5);
    noise({ t: t, d: 0.015, a: 0.0005, v: 0.3 * vol, flt: { type: 'bandpass', f: 3200 * k, q: 3 }, pan: p });
    tone({ t: t + 0.02, type: 'sawtooth', f: 600 * k, f1: 900 * k, sweep: 0.16, d: 0.08, hold: 0.08, a: 0.02, v: 0.04 * vol, flt: { type: 'bandpass', f: 1500 * k, q: 3 }, pan: p });
    noise({ t: t + 0.03, d: 0.2, a: 0.04, v: 0.08 * vol, flt: { type: 'highpass', f: 3500 }, pan: p });
    noise({ t: t + 0.2, d: 0.02, a: 0.0005, v: 0.25 * vol, flt: { type: 'bandpass', f: 2400 * k, q: 3 }, pan: p });
  };
  SFX.servo = function (t, o, I, p, vol) {
    var k = PK(o);
    tone({ t: t, type: 'sawtooth', f: 320 * k, f1: 620 * k, sweep: 0.2, d: 0.12, hold: 0.1, a: 0.04, v: 0.05 * vol, flt: { type: 'bandpass', f: 1100 * k, q: 3 }, pan: p });
    noise({ t: t + 0.24, d: 0.02, a: 0.0006, v: 0.2 * vol, flt: { type: 'bandpass', f: 2800, q: 3 }, pan: p });
  };
  SFX.toss = function (t, o, I, p, vol) {
    // Titan lobs a gadget pod: a swoosh up and a glinting chime
    var k = PK(o);
    noise({ t: t, buf: S.pink, d: 0.3, a: 0.1, v: 0.28 * vol, flt: { type: 'bandpass', f: 500 * k, f1: 2000 * k, q: 1.4, dur: 0.3 }, pan: p });
    bell(t + 0.08, 2093 * k, [[1, 1, 1], [2.4, 0.3, 0.5]], 0.5, 0.04 * vol, { pan: p, verb: 0.4 });
  };
  SFX.powerUp = function (t, o, I, p, vol) {
    // pouring energy in: a bright sweep up into a ringing chord
    var k = PK(o), st = semis(k);
    tone({ t: t, type: 'sawtooth', f: 150 * k, f1: 1200 * k, sweep: 0.5, d: 0.12, a: 0.48, v: 0.06 * vol, flt: { type: 'lowpass', f: 600, f1: 5000, dur: 0.5 }, pan: p, verb: 0.3 });
    noise({ t: t, d: 0.1, a: 0.45, v: 0.1 * vol, flt: { type: 'bandpass', f: 1500, f1: 8000, q: 1.4, dur: 0.5 }, pan: p });
    later(t + 0.45, function (h) { chord({ t: h, notes: shift([62, 69, 74, 81], st), type: 'triangle', det: 7, a: 0.02, hold: 0.2, d: 0.8, v: 0.15 * vol, verb: 0.5, pan: p }); });
  };
  SFX.allyArrive = function (t, o, I, p, vol) {
    // stepping out of a portal: a swelling whoosh, a landing thump and a shimmer
    var k = PK(o), st = semis(k);
    noise({ t: t, buf: S.pink, d: 0.2, a: 0.25, v: 0.3 * vol, flt: { type: 'bandpass', f: 500 * k, f1: 2400 * k, q: 1.2, dur: 0.25 }, pan: p, verb: 0.3 });
    chord({ t: t + 0.2, notes: shift([76, 83, 88], st), type: 'sine', det: 8, a: 0.1, d: 0.7, v: 0.08 * vol, pan: p, verb: 0.6 });
    tone({ t: t + 0.26, f: 90 * k, f1: 38, d: 0.35, a: 0.002, v: 0.7 * vol, pan: p });
    noise({ t: t + 0.26, d: 0.14, a: 0.002, v: 0.3 * vol, flt: { type: 'lowpass', f: 700 }, pan: p });
  };
  SFX.variantJoin = function (t, o, I, p, vol) {
    // another Ido joins: a short heroic brass stab, a timpani hit and a sparkle (o.pitch 0.6: the Big One)
    var k = PK(o), st = semis(k);
    brass(t, shift([50, 57, 62, 66], st), 0.7, 0.36 * vol, { cut0: 450, cut1: 3000, open: 0.04, hold: 0.15, verb: 0.4 });
    tone({ t: t, f: 98 * k, f1: 70 * k, sweep: 0.1, d: 0.5, a: 0.002, v: 0.6 * vol, verb: 0.3 });
    noise({ t: t, d: 0.35, a: 0.002, v: 0.12 * vol, flt: { type: 'highpass', f: 5500 }, verb: 0.3 });
    tone({ t: t + 0.1, type: 'triangle', f: mtof(86 + st), d: 0.5, a: 0.003, v: 0.05 * vol, verb: 0.5 });
  };
  SFX.allyDown = function (t, o, I, p, vol) {
    var k = PK(o);
    tone({ t: t, f: 110 * k, f1: 40, d: 0.4, a: 0.002, v: 0.8 * vol, pan: p });
    noise({ t: t, d: 0.2, a: 0.002, v: 0.4 * vol, flt: { type: 'lowpass', f: 1200 * k }, pan: p, verb: 0.3 });
    bell(t + 0.02, 430 * k, [[1, 1, 1], [2.7, 0.4, 0.5]], 0.3, 0.06 * vol, { pan: p });
    tone({ t: t, type: 'triangle', f: 500 * k, f1: 120 * k, sweep: 0.5, d: 0.55, a: 0.01, v: 0.07 * vol, pan: p, verb: 0.3 });
  };
  SFX.swordSwing = function (t, o, I, p, vol) {
    // King Ido's blade: a fast ringing "shwing", then the shockwave thumping out along the ground
    var k = PK(o);
    noise({ t: t, buf: S.pink, d: 0.16, a: 0.03, v: 0.4 * vol, flt: { type: 'bandpass', f: 1600 * k, f1: 600 * k, q: 1.6, dur: 0.18 }, pan: p });
    bell(t + 0.02, 2350 * k, [[1, 1, 1], [1.51, 0.5, 0.7], [2.93, 0.3, 0.4]], 0.5, 0.045 * vol, { pan: p, verb: 0.35 });
    tone({ t: t + 0.06, f: 120 * k, f1: 48, d: 0.35, a: 0.003, v: 0.6 * vol, pan: p });
    noise({ t: t + 0.06, buf: S.brown, d: 0.35, a: 0.01, v: 0.4 * vol, flt: { type: 'lowpass', f: 900, f1: 150, dur: 0.35 }, pan: p, verb: 0.25 });
  };
  SFX.kick = function (t, o, I, p, vol) {
    // Striker Ido's boot meets an (explosive) football: a hard leather "POK", the ball whizzing off
    var k = PK(o);
    tone({ t: t, f: 230 * k, f1: 90, d: 0.07, a: 0.001, v: 0.7 * vol, pan: p });
    noise({ t: t, d: 0.025, a: 0.0006, v: 0.4 * vol, flt: { type: 'bandpass', f: 1900 * k, q: 1.5 }, pan: p });
    noise({ t: t + 0.03, buf: S.pink, d: 0.3, a: 0.04, v: 0.12 * vol, flt: { type: 'bandpass', f: 900 * k, f1: 2400 * k, q: 2, dur: 0.3 }, pan: p });
  };
  SFX.ringThrow = function (t, o, I, p, vol) {
    // Captain Ido's energy ring: a spinning, pulsing hum that whirs away
    var k = PK(o);
    wob({ t: t, type: 'triangle', f: 520 * k, f1: 780 * k, sweep: 0.5, d: 0.45, hold: 0.08, a: 0.01, v: 0.1 * vol, lfo: 24, lfo1: 14, depth: 260, pan: p, verb: 0.3 });
    noise({ t: t, buf: S.pink, d: 0.35, a: 0.05, v: 0.2 * vol, flt: { type: 'bandpass', f: 1200 * k, f1: 2600 * k, q: 2, dur: 0.35 }, pan: p });
  };
  SFX.flame = function (t, o, I, p, vol) {
    // Blaze Ido lets rip: a "fwoosh" of fire, roaring and crackling (o.duration 0.6 s)
    var k = PK(o, 0.6), d = clamp(o.duration != null ? o.duration : 0.6, 0.2, 3);
    noise({ t: t, buf: S.pink, d: d * 0.6, hold: d * 0.3, a: 0.05, v: 0.42 * vol, flt: { type: 'bandpass', f: 600 * k, f1: 1100 * k, q: 0.8, dur: d }, pan: p, verb: 0.2 });
    noise({ t: t, buf: S.brown, d: d * 0.6, hold: d * 0.3, a: 0.04, v: 0.5 * vol, flt: { type: 'lowpass', f: 500 * k }, pan: p });
    arc(t + 0.05, d, 2600 * k, 0.16 * vol, { rate: 9, pan: p });
  };
  SFX.gravity = function (t, o, I, p, vol) {
    // Astro Ido's gravity lift: a deep, wobbling "wub" that rises, with a starry shimmer
    var k = PK(o);
    wob({ t: t, f: 70 * k, f1: 140 * k, sweep: 0.8, d: 0.6, hold: 0.25, a: 0.06, v: 0.4 * vol, lfo: 7, depth: 200, pan: p });
    wob({ t: t + 0.05, type: 'triangle', f: 1400 * k, f1: 2100 * k, sweep: 0.8, d: 0.6, hold: 0.1, a: 0.2, v: 0.03 * vol, lfo: 9, depth: 40, pan: p, verb: 0.6 });
  };
  SFX.stomp = function (t, o, I, p, vol) {
    // the Big One's foot (or fist) comes down: the ground jumps, steel creaks, hydraulics hiss
    var k = PK(o, 0.6);
    tone({ t: t, f: 80 * k, f1: 26, sweep: 0.6, d: 0.9, a: 0.002, v: 1 * vol, pan: p });
    noise({ t: t, d: 0.3, a: 0.002, v: 0.6 * vol, flt: { type: 'lowpass', f: 800 * k, f1: 120, dur: 0.3 }, pan: p, verb: 0.4 });
    bell(t + 0.015, 220 * k, [[1, 1, 1], [2.43, 0.5, 0.5], [3.7, 0.3, 0.4]], 0.5, 0.1 * vol, { pan: p });
    noise({ t: t + 0.1, d: 0.3, a: 0.03, v: 0.08 * vol, flt: { type: 'bandpass', f: 4500, q: 1 }, pan: p });
  };

  /* ---- the battle's beats */
  SFX.waveStart = function (t, o, I, p, vol) {
    // here they come: two low brass blasts over war drums
    var k = PK(o), st = semis(k);
    brass(t, shift([38, 45, 50], st), 0.32, 0.38 * vol, { cut0: 300, cut1: 1800, open: 0.05, hold: 0.12 });
    [0, 0.2, 0.4].forEach(function (x, i) { tone({ t: t + x, f: 150, f1: 80, sweep: 0.06, d: 0.35, a: 0.002, v: (0.45 + i * 0.1) * vol, verb: 0.4 }); });
    later(t + 0.4, function (h) { brass(h, shift([41, 48, 53], st), 0.8, 0.42 * vol, { cut0: 300, cut1: 2200, open: 0.06, hold: 0.3, verb: 0.4 }); });
  };
  SFX.waveClear = function (t, o, I, p, vol) {
    // the wave is beaten: a bright brass "ta-daa" and bells
    var k = PK(o), st = semis(k);
    brass(t, shift([57, 62, 66], st), 0.18, 0.3 * vol, { cut0: 600, cut1: 3000, hold: 0.05 });
    later(t + 0.16, function (h) {
      brass(h, shift([50, 62, 66, 69], st), 1.2, 0.42 * vol, { cut0: 600, cut1: 4000, open: 0.06, hold: 0.35, verb: 0.45, spread: 10 });
      tone({ t: h, f: 110, f1: 45, d: 0.35, v: 0.6 * vol });
      [81, 86, 90, 93].forEach(function (m, i) { tone({ t: h + 0.04 + i * 0.07, type: 'triangle', f: mtof(m + st), d: 0.6, a: 0.003, v: 0.05 * vol, verb: 0.5 }); });
    });
  };
  SFX.victory = function (t, o, I, p, vol) {
    // KATZIR IS SAVED: a riser, a D-major brass fanfare over timpani ("ta-ta-taaa, ta-ta TAAAA"), a cymbal and a cascade of bells
    var k = PK(o), st = semis(k), b = 60 / 100;
    riser(t, 0.5, 0.6 * vol);
    var h = t + 0.5, timp = function (x, f, v) { tone({ t: x, f: f, f1: f * 0.92, sweep: 0.08, d: 0.7, a: 0.002, v: v * vol, verb: 0.4 }); };
    var hits = [[0, [50, 57, 62, 66], 0.22], [b * 0.5, [50, 57, 62, 66], 0.22], [b, [55, 59, 62, 67], 0.4], [b * 1.75, [57, 61, 64, 69], 0.35]];
    hits.forEach(function (n) {
      later(h + n[0], function (x) { brass(x, shift(n[1], st), n[2], 0.4 * vol, { cut0: 700, cut1: 3600, open: 0.03, hold: n[2] * 0.4, verb: 0.4 }); timp(x, mtof(38 + st), 0.6); });
    });
    later(h + b * 2.5, function (x) {
      brass(x, shift([38, 50, 57, 62, 66], st), 2.6, 0.6 * vol, { cut0: 700, cut1: 4500, open: 0.06, hold: 0.9, verb: 0.55, spread: 11 });
      timp(x, mtof(38 + st), 1); gatedSnare(x, 0.35 * vol);
      noise({ t: x, d: 2.6, a: 0.004, v: 0.16 * vol, flt: { type: 'highpass', f: 5000 }, flt2: { type: 'peaking', f: 8000, q: 1, g: 4 }, verb: 0.4 });
      [86, 90, 93, 98].forEach(function (m, i) { tone({ t: x + 0.1 + i * 0.09, type: 'triangle', f: mtof(m + st), d: 0.9, a: 0.003, v: 0.06 * vol, verb: 0.6, pan: (i - 1.5) * 0.3 }); });
    });
  };


  /* ---------------------------------------------------------------- chapter 3, mission 2 "SHESH-BESH": the LAVA LOUNGE (shots, the
     lighter and the hookah, shesh-besh, the pool table, the heavy door, the crowd cheering) and the house job (soft steps, creaky boards
     and doors, the lock and the safe, the bag, the dog, the sleeping owner, the motion lights, the power cut). Same primitives, level
     targets and [gap, trim, class] table as chapter 4. Most read o.pitch; o.far (0..1) puts the sound in another room / across the yard
     (one lowpass for all its layers); o.duration stretches the long ones (pour, exhale, hookahBubble, doorCreak, zipBag, tvStatic,
     chairScrape, dogGrowl). 'alarmHouse' is a state voice (see alarmHouseStart). */
  var C3B = {
    glassClink: [0.06, 3.4, 1], pour: [0.3, 4], gulp: [0.2, 1.6], shotSlam: [0.1, 1, 2], lighter: [0.3, 2.1], exhale: [0.3, 3.7], hookahBubble: [0.15, 1.5, 1],
    diceRoll: [0.15, 2, 2], checker: [0.05, 1.3, 1], crowdCheer: [0.6, 4.2, 2], barDoor: [0.4, 1.65, 2], chairScrape: [0.2, 1.27], poolBreak: [0.3, 3.4, 2],
    handshakeSlap: [0.3, 1.33, 2], footSoft: [0.05, 2.4, 1], footCreak: [0.15, 1.1], doorCreak: [0.3, 1.4], doorLatch: [0.12, 1.5], lockTick: [0.04, 6.5, 2],
    lockOpen: [0.4, 1.16, 2], safeDial: [0.03, 4.7, 2], safeOpen: [0.8, 1.3, 2], lootGrab: [0.06, 8, 2], zipBag: [0.3, 0.66], dogGrowl: [0.4, 1.4], dogBark: [0.2, 1.72, 2],
    snore: [1.2, 0.95, 1], wakeGasp: [0.8, 1.82, 2], tvStatic: [0.3, 1.19], motionLight: [0.5, 5.6], powerCut: [0.8, 0.91, 2], heartbeat: [0.25, 0.66, 1], whisper: [0.4, 1.3],
    click: [0.05, 7, 2]
  };
  for (var c3 in C3B) { GAP[c3] = C3B[c3][0]; TRIM[c3] = C3B[c3][1]; if (C3B[c3][2] === 1) LOWPRIO[c3] = 1; else if (C3B[c3][2] === 2) CRIT[c3] = 1; }
  function laterZ(at, fn) { later(at, function (x) { zg = true; fn(x); zg = false; }); }
  // o.far: one lowpass for every layer of a sound (9 kHz .. ~630 Hz), torn down by the housekeeping tick
  function farIn(t, far, d) {
    far = clamp(far, 0, 1); if (far < 0.02) return undefined;
    var f = S.ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 0.6; f.frequency.value = 9000 * Math.pow(0.07, far);
    f.connect(S.gen.dry);
    S.reap.push({ at: t + d + 1.5, fn: function () { try { f.disconnect(); } catch (e) {} } }); wake();
    return f;
  }
  // wood / hinge creak: a sawtooth stick-slip pulse train (r0 -> r1 Hz, jittered) ringing two resonances (f, 2.3 f). 6 nodes
  function creak(t, d, f, v, p, o) {
    o = o || {};
    var c = S.ctx, s = c.createOscillator(), b1 = c.createBiquadFilter(), b2 = c.createBiquadFilter(), g = c.createGain(), l = c.createBufferSource(), lg = c.createGain(), nodes = [s, b1, b2, g, l, lg];
    var r0 = o.r0 || 40, r1 = o.r1 || 28, q = o.q || 9; g.gain.value = 0;
    s.type = 'sawtooth'; s.frequency.setValueAtTime(r0, t); s.frequency.linearRampToValueAtTime(r1, t + d);
    l.buffer = S.smooth; l.loop = true; l.playbackRate.value = o.wob || 2; lg.gain.value = r0 * 0.22; l.connect(lg); lg.connect(s.frequency);
    b1.type = 'bandpass'; b1.frequency.value = f; b1.Q.value = q; b2.type = 'bandpass'; b2.frequency.value = f * 2.3; b2.Q.value = q * 1.3;
    s.connect(b1); s.connect(b2); b1.connect(g); b2.connect(g);
    var end = envelope(g, t, o.a || d * 0.2, d * 0.4, d * 0.4, v);
    route(g, { pan: p, verb: o.verb != null ? o.verb : 0.15, dest: o.dest }, nodes);
    s.start(t); l.start(t, Math.random() * 3); s.stop(end); l.stop(end); finish(s, nodes);
  }

  /* ---- the bar */
  SFX.glassClink = function (t, o, I, p, vol) {
    // two glasses touching: a bright, slightly detuned ring and a tick
    var k = PK(o) * rnd(0.96, 1.04);
    noise({ t: t, d: 0.012, a: 0.0005, v: 0.18 * vol, flt: { type: 'bandpass', f: 5200 * k, q: 2 }, pan: p });
    bell(t, 2650 * k, [[1, 1, 1], [2.32, 0.45, 0.55], [4.1, 0.2, 0.3]], 0.45, 0.07 * vol, { pan: p, verb: 0.25 });
    bell(t + 0.004, 2730 * k, [[1, 0.7, 0.9], [2.5, 0.3, 0.4]], 0.4, 0.05 * vol, { pan: p });
  };
  SFX.pour = function (t, o, I, p, vol) {
    // a shot poured: a glugging stream whose resonance climbs as the glass fills, the hiss of the stream, a splash at the start
    var d = clamp(o.duration || 0.9, 0.3, 3), k = PK(o);
    var c = S.ctx, src = c.createBufferSource(), bp = c.createBiquadFilter(), am = c.createGain(), g = c.createGain(), mod = c.createBufferSource(), mg = c.createGain(), nodes = [src, bp, am, g, mod, mg];
    src.buffer = S.pink; src.loop = true; g.gain.value = 0;
    bp.type = 'bandpass'; bp.Q.value = 5; bp.frequency.setValueAtTime(420 * k, t); bp.frequency.exponentialRampToValueAtTime(1500 * k, t + d);
    mod.buffer = S.smooth; mod.loop = true; mod.playbackRate.value = 3; mg.gain.value = 0.6; am.gain.value = 0.55;
    mod.connect(mg); mg.connect(am.gain); src.connect(bp); bp.connect(am); am.connect(g);
    var end = envelope(g, t, 0.04, d * 0.75, d * 0.25, 0.5 * vol); route(g, { pan: p, verb: 0.12 }, nodes);
    src.start(t, Math.random()); mod.start(t, Math.random() * 3); src.stop(end); mod.stop(end); finish(src, nodes);
    noise({ t: t, d: d * 0.9, a: 0.05, v: 0.06 * vol, flt: { type: 'highpass', f: 3500 }, flt2: { type: 'lowpass', f: 9000 }, pan: p });
    noise({ t: t + 0.03, d: 0.08, a: 0.004, v: 0.12 * vol, flt: { type: 'bandpass', f: 2200, q: 1.5 }, pan: p });
  };
  SFX.gulp = function (t, o, I, p, vol) {
    // a swallow: a wet click, a throat "glk" dropping in pitch, a breath after
    var k = PK(o) * rnd(0.95, 1.05);
    noise({ t: t, d: 0.015, a: 0.001, v: 0.14 * vol, flt: { type: 'bandpass', f: 1800 * k, q: 3 }, pan: p });
    tone({ t: t + 0.03, type: 'triangle', f: 340 * k, f1: 120 * k, sweep: 0.09, d: 0.1, a: 0.004, v: 0.3 * vol, flt: { type: 'lowpass', f: 900 }, pan: p });
    noise({ t: t + 0.03, d: 0.09, a: 0.006, v: 0.2 * vol, flt: { type: 'bandpass', f: 520 * k, f1: 260 * k, q: 4, dur: 0.09 }, pan: p });
    noise({ t: t + 0.2, buf: S.pink, d: 0.22, a: 0.03, v: 0.05 * vol, flt: { type: 'bandpass', f: 1300, q: 0.8 }, pan: p });
  };
  SFX.shotSlam = function (t, o, I, p, vol) {
    // the empty shot glass slammed on the wooden bar: a hard knock, the counter booming under it, the glass ringing, bottles rattling
    var k = PK(o, 0.6), v = (0.7 + 0.3 * I) * vol;
    tone({ t: t, f: 210 * k, f1: 95, d: 0.13, a: 0.001, v: 0.75 * v, pan: p });
    noise({ t: t, d: 0.05, a: 0.0008, v: 0.55 * v, flt: { type: 'bandpass', f: 1100 * k, q: 1.2 }, pan: p, verb: 0.15 });
    noise({ t: t, d: 0.012, a: 0.0005, v: 0.4 * v, flt: { type: 'highpass', f: 4000 }, pan: p });
    bell(t + 0.004, 3300 * k, [[1, 1, 1], [2.1, 0.4, 0.5]], 0.22, 0.05 * v, { pan: p, verb: 0.2 });
    for (var i = 0; i < 3; i++) tone({ t: t + 0.03 + rnd(0, 0.1), f: rnd(2200, 4200), d: rnd(0.05, 0.12), a: 0.001, v: rnd(0.012, 0.025) * v, pan: clamp(p + rnd(-0.6, 0.6), -1, 1) });
  };
  SFX.lighter = function (t, o, I, p, vol) {
    // a flint lighter: the wheel scratches twice (the second one catches), the flame breathes on
    var k = PK(o);
    for (var s = 0; s < 2; s++) {
      var x = t + s * 0.22;
      noise({ t: x, d: 0.05, a: 0.002, v: 0.2 * vol, flt: { type: 'bandpass', f: 3600 * k, q: 1.6 }, pan: p });
      noise({ t: x + 0.012, d: 0.008, a: 0.0005, v: 0.18 * vol, flt: { type: 'highpass', f: 5500 }, pan: p });
    }
    noise({ t: t + 0.24, buf: S.pink, d: 0.5, hold: 0.25, a: 0.06, v: 0.14 * vol, flt: { type: 'lowpass', f: 700 * k, f1: 1100 * k, dur: 0.2 }, pan: p });
    noise({ t: t + 0.24, d: 0.12, a: 0.004, v: 0.06 * vol, flt: { type: 'bandpass', f: 1600, q: 1 }, pan: p });
  };
  SFX.exhale = function (t, o, I, p, vol) {
    // a long, lazy exhale of smoke
    var d = clamp(o.duration || 1.3, 0.4, 3), k = PK(o);
    noise({ t: t, buf: S.pink, d: d * 0.75, hold: d * 0.1, a: d * 0.15, v: 0.22 * vol, flt: { type: 'bandpass', f: 1150 * k, f1: 800 * k, q: 0.9, dur: d }, flt2: { type: 'lowpass', f: 3500 }, pan: p, verb: 0.08 });
    noise({ t: t, d: d * 0.6, a: d * 0.12, v: 0.035 * vol, flt: { type: 'bandpass', f: 2900 * k, q: 2.5 }, pan: p });
  };
  SFX.hookahBubble = function (t, o, I, p, vol) {
    // a pull on the hookah: water bubbling in the glass base (bubbles chirping up) over a low gurgle
    var d = clamp(o.duration || 0.9, 0.3, 2.5), k = PK(o), x = t, n = Math.min(12, Math.round(5 + d * 6));
    noise({ t: t, buf: S.brown, d: d * 0.7, hold: d * 0.2, a: 0.05, v: 0.3 * vol, flt: { type: 'lowpass', f: 320 * k }, pan: p });
    for (var i = 0; i < n && x < t + d; i++) {
      var f = rnd(260, 720) * k;
      tone({ t: x, f: f, f1: f * rnd(1.4, 1.9), sweep: 0.03, d: rnd(0.025, 0.05), a: 0.002, v: rnd(0.05, 0.12) * vol, pan: p });
      x += rnd(0.035, 0.11) * d / 0.9;
    }
  };
  SFX.diceRoll = function (t, o, I, p, vol) {
    // two dice thrown into the wooden board: they clatter, knock the side and settle
    var k = PK(o), x = t, gp = 0.06;
    for (var i = 0; i < 8; i++) {
      var a = (i < 2 ? 0.6 : 1) * Math.pow(0.84, i) * vol;
      noise({ t: x, d: 0.02, a: 0.0006, v: 0.45 * a, flt: { type: 'bandpass', f: rnd(2300, 3700) * k, q: 4 }, pan: p });
      if (i === 2 || i === 5) tone({ t: x, f: 170 * k, f1: 95, d: 0.06, a: 0.001, v: 0.3 * a, pan: p });     // the board booms
      x += gp * rnd(0.6, 1.4); gp *= 0.9;
    }
  };
  SFX.checker = function (t, o, I, p, vol) {
    // a checker slapped down on the board (shesh-besh is played fast and loud): a hard wooden "tak"
    var k = PK(o) * rnd(0.94, 1.06);
    noise({ t: t, d: 0.03, a: 0.0006, v: 0.35 * vol, flt: { type: 'bandpass', f: 1900 * k, q: 2.2 }, pan: p, verb: 0.08 });
    tone({ t: t, f: 520 * k, f1: 380 * k, d: 0.05, a: 0.0008, v: 0.22 * vol, pan: p });
    tone({ t: t, f: 140 * k, f1: 90, d: 0.05, a: 0.001, v: 0.2 * vol, pan: p });
  };
  SFX.crowdCheer = function (t, o, I, p, vol) {
    // the bar cheers ("ayyyy!"): a swell of voices, a few whoops riding over it, claps, a whistle when it's big (o.intensity)
    var v = (0.6 + 0.4 * I) * vol, d = 1.6 + I * 0.6;
    noise({ t: t, buf: S.pink, d: d * 0.6, hold: d * 0.2, a: 0.12, v: 0.5 * v, flt: { type: 'bandpass', f: 750, f1: 620, q: 1.1, dur: d }, flt2: { type: 'peaking', f: 1900, q: 2, g: 6 }, verb: 0.3 });
    noise({ t: t + 0.05, buf: S.pink, d: d * 0.5, hold: d * 0.2, a: 0.15, v: 0.25 * v, flt: { type: 'bandpass', f: 1500, f1: 1200, q: 1.5, dur: d }, pan: -0.3, verb: 0.3 });
    [[260, 0.05, -0.5], [330, 0.12, 0.4], [210, 0.2, 0.1]].forEach(function (w) {
      wob({ t: t + w[1], type: 'sawtooth', f: w[0], f1: w[0] * 1.35, sweep: 0.35, d: 0.55, hold: 0.3, a: 0.08, v: 0.045 * v, lfo: 5.5, depth: 30, flt: { type: 'bandpass', f: 900, q: 1.2 }, pan: w[2] });
    });
    laterZ(t + 0.35, function (at) { for (var i = 0; i < 6; i++) noise({ t: at + i * rnd(0.07, 0.14), d: 0.02, a: 0.001, v: rnd(0.12, 0.22) * v, flt: { type: 'bandpass', f: rnd(1100, 1800), q: 1.2 } }); });
    if (I > 0.5) wob({ t: t + 0.25, f: 2300, f1: 3100, sweep: 0.25, d: 0.35, hold: 0.25, a: 0.03, v: 0.03 * v, lfo: 7, depth: 25, pan: 0.6, verb: 0.3 });
  };
  SFX.barDoor = function (t, o, I, p, vol) {
    // the bar's heavy padded door: the push bar clunks, the seal lets go with a soft "fwump", the hinge groans (o.close: it thuds shut)
    var k = PK(o);
    if (o.close) {
      tone({ t: t, f: 85 * k, f1: 45, d: 0.25, a: 0.003, v: 0.38 * vol, pan: p });
      noise({ t: t, d: 0.18, a: 0.003, v: 0.25 * vol, flt: { type: 'lowpass', f: 700 }, pan: p, verb: 0.2 });
      noise({ t: t + 0.02, d: 0.02, a: 0.001, v: 0.2 * vol, flt: { type: 'bandpass', f: 3000, q: 3 }, pan: p });
      return;
    }
    noise({ t: t, d: 0.02, a: 0.001, v: 0.28 * vol, flt: { type: 'bandpass', f: 2600 * k, q: 2.5 }, pan: p });
    tone({ t: t + 0.01, f: 140 * k, f1: 80, d: 0.09, a: 0.002, v: 0.45 * vol, pan: p });
    noise({ t: t + 0.06, buf: S.pink, d: 0.35, a: 0.05, v: 0.3 * vol, flt: { type: 'lowpass', f: 380, f1: 900, dur: 0.3 }, pan: p });
    creak(t + 0.12, 0.5, 520 * k, 1.2 * vol, p, { r0: 70, r1: 48 });
  };
  SFX.chairScrape = function (t, o, I, p, vol) {
    // a chair (or a frame) dragged over floor tiles: the legs judder in quick stick-slip bursts
    var d = clamp(o.duration || 0.45, 0.15, 1.5), k = PK(o) * rnd(0.9, 1.1);
    arc(t, d, 1100 * k, 1.1 * vol, { rate: 18, q: 3, f1: 900 * k, a: 0.02, hold: d * 0.6, pan: p, verb: 0.15 });
    noise({ t: t, buf: S.brown, d: d * 0.6, hold: d * 0.3, a: 0.02, v: 0.2 * vol, flt: { type: 'lowpass', f: 300 }, pan: p });
  };
  SFX.poolBreak = function (t, o, I, p, vol) {
    // the break: the tip snaps into the cue ball, the rack bursts into clacks, balls thud off the cushions and roll
    var k = PK(o), v = (0.6 + 0.4 * I) * vol, x = t + 0.11;
    noise({ t: t, d: 0.015, a: 0.0005, v: 0.35 * v, flt: { type: 'bandpass', f: 2200 * k, q: 2 }, pan: p });
    tone({ t: t, f: 700 * k, d: 0.03, a: 0.0005, v: 0.08 * v, pan: p });
    noise({ t: x, d: 0.03, a: 0.0004, v: 0.6 * v, flt: { type: 'bandpass', f: 3000 * k, q: 2.5 }, pan: p, verb: 0.15 });
    bell(x, 2350 * k, [[1, 1, 1], [1.43, 0.6, 0.6]], 0.08, 0.12 * v, { pan: p });
    laterZ(x + 0.03, function (at) {
      for (var i = 0; i < 7; i++) { var y = at + Math.pow(Math.random(), 1.3) * 0.7; noise({ t: y, d: 0.02, a: 0.0004, v: rnd(0.25, 0.6) * v * (1 - (y - at)), flt: { type: 'bandpass', f: rnd(2400, 4000) * k, q: 3 }, pan: p }); }
      for (var j = 0; j < 3; j++) tone({ t: at + rnd(0.15, 0.8), f: rnd(90, 130), f1: 60, d: 0.08, a: 0.002, v: rnd(0.15, 0.3) * v, pan: p });
      noise({ t: at + 0.2, buf: S.brown, d: 1.2, a: 0.2, v: 0.12 * v, flt: { type: 'lowpass', f: 420 }, pan: p });
    });
  };
  SFX.handshakeSlap = function (t, o, I, p, vol) {
    // the deal is sealed: a palm-to-palm slap, the grip, two claps on the back
    var k = PK(o);
    noise({ t: t, d: 0.05, a: 0.0006, v: 0.55 * vol, flt: { type: 'bandpass', f: 1500 * k, q: 0.9 }, pan: p, verb: 0.15 });
    noise({ t: t, d: 0.012, a: 0.0004, v: 0.35 * vol, flt: { type: 'highpass', f: 3500 }, pan: p });
    tone({ t: t, f: 180 * k, f1: 110, d: 0.06, a: 0.001, v: 0.3 * vol, pan: p });
    noise({ t: t + 0.09, buf: S.pink, d: 0.12, a: 0.01, v: 0.12 * vol, flt: { type: 'bandpass', f: 900, q: 1 }, pan: p });
    noise({ t: t + 0.32, d: 0.04, a: 0.0008, v: 0.3 * vol, flt: { type: 'bandpass', f: 800 * k, q: 1 }, pan: p });
    noise({ t: t + 0.47, d: 0.04, a: 0.0008, v: 0.24 * vol, flt: { type: 'bandpass', f: 850 * k, q: 1 }, pan: p });
  };

  /* ---- the house job */
  SFX.footSoft = function (t, o, I, p, vol) {
    // a careful step (socks, a rubber sole on tiles or a rug): a muffled pad and a whisper of fabric (o.far: upstairs / next room)
    var k = PK(o) * rnd(0.9, 1.1), F = farIn(t, o.far, 0.4);
    noise({ t: t, d: 0.06, a: 0.006, v: 0.22 * vol, flt: { type: 'lowpass', f: 600 * k }, pan: p, dest: F });
    tone({ t: t, f: 110 * k, f1: 65, d: 0.05, a: 0.004, v: 0.18 * vol, pan: p, dest: F });
    noise({ t: t + 0.02, d: 0.07, a: 0.015, v: 0.03 * vol, flt: { type: 'bandpass', f: 2600 * k, q: 1 }, pan: p, dest: F });
  };
  SFX.footCreak = function (t, o, I, p, vol) {
    // a floorboard (or a stair) giving under a foot: a short, low groan of wood and the board knocking back
    var k = PK(o) * rnd(0.9, 1.1), F = farIn(t, o.far, 0.6);
    creak(t, rnd(0.25, 0.4), rnd(380, 520) * k, 1.2 * vol, p, { r0: rnd(30, 45), r1: rnd(18, 28), q: 7, dest: F });
    tone({ t: t + 0.01, f: 120 * k, f1: 70, d: 0.08, a: 0.003, v: 0.18 * vol, pan: p, dest: F });
  };
  SFX.doorCreak = function (t, o, I, p, vol) {
    // a door (or the gate): the latch lets go, the hinge squeals up and down as it swings
    var d = clamp(o.duration || 0.9, 0.3, 2.5), k = PK(o) * rnd(0.93, 1.07), F = farIn(t, o.far, d);
    noise({ t: t, d: 0.015, a: 0.0008, v: 0.2 * vol, flt: { type: 'bandpass', f: 2800 * k, q: 3 }, pan: p, dest: F });
    creak(t + 0.04, d, 640 * k, 1.4 * vol, p, { r0: 55, r1: 95, q: 10, wob: 1.5, verb: 0.25, dest: F });
    creak(t + 0.04 + d * 0.45, d * 0.6, 980 * k, 0.6 * vol, p, { r0: 90, r1: 60, q: 12, dest: F });
  };
  SFX.doorLatch = function (t, o, I, p, vol) {
    // a latch / a sliding door's catch: click-clack of metal, a soft knock of the door in its frame
    var k = PK(o) * rnd(0.95, 1.05);
    noise({ t: t, d: 0.012, a: 0.0005, v: 0.3 * vol, flt: { type: 'bandpass', f: 3400 * k, q: 4 }, pan: p });
    tone({ t: t, f: 2300 * k, d: 0.03, a: 0.0006, v: 0.04 * vol, pan: p });
    noise({ t: t + 0.065, d: 0.016, a: 0.0005, v: 0.35 * vol, flt: { type: 'bandpass', f: 2600 * k, q: 4 }, pan: p, verb: 0.1 });
    tone({ t: t + 0.065, f: 150 * k, f1: 95, d: 0.07, a: 0.001, v: 0.3 * vol, pan: p });
  };
  SFX.lockTick = function (t, o, I, p, vol) {
    // a pin sets / a tumbler drops into place: a tiny bright metallic tick (callers may raise o.pitch with each one)
    var k = PK(o);
    noise({ t: t, d: 0.008, a: 0.0004, v: 0.25 * vol, flt: { type: 'bandpass', f: 4200 * k, q: 5 }, pan: p });
    bell(t, 2900 * k, [[1, 1, 1], [2.7, 0.35, 0.5]], 0.07, 0.05 * vol, { pan: p });
  };
  SFX.lockOpen = function (t, o, I, p, vol) {
    // the lock gives: the cylinder turns (a ratchet), the bolt slides back and lands with a solid clunk
    var k = PK(o);
    for (var i = 0; i < 3; i++) noise({ t: t + i * 0.035, d: 0.012, a: 0.0005, v: 0.18 * vol, flt: { type: 'bandpass', f: (3000 + i * 250) * k, q: 4 }, pan: p });
    noise({ t: t + 0.12, d: 0.12, a: 0.02, v: 0.16 * vol, flt: { type: 'bandpass', f: 1300 * k, f1: 2100 * k, q: 3, dur: 0.12 }, pan: p });
    tone({ t: t + 0.25, f: 170 * k, f1: 80, d: 0.12, a: 0.001, v: 0.55 * vol, pan: p });
    noise({ t: t + 0.25, d: 0.04, a: 0.0006, v: 0.35 * vol, flt: { type: 'bandpass', f: 1800 * k, q: 2 }, pan: p, verb: 0.12 });
    tone({ t: t + 0.25, f: 1250 * k, d: 0.12, a: 0.001, v: 0.025 * vol, pan: p });
  };
  SFX.safeDial = function (t, o, I, p, vol) {
    // the combination dial passing a detent: a dry, tiny tick
    var k = PK(o) * rnd(0.97, 1.03);
    noise({ t: t, d: 0.006, a: 0.0003, v: 0.3 * vol, flt: { type: 'bandpass', f: 3600 * k, q: 6 }, pan: p });
    tone({ t: t, f: 1700 * k, f1: 1500 * k, d: 0.02, a: 0.0004, v: 0.05 * vol, pan: p });
  };
  SFX.safeOpen = function (t, o, I, p, vol) {
    // the safe: the last number lands, the handle turns, three bolts pull back one after another, the heavy door swings out
    var k = PK(o, 0.6);
    noise({ t: t, d: 0.012, a: 0.0005, v: 0.3 * vol, flt: { type: 'bandpass', f: 3200, q: 5 }, pan: p });
    noise({ t: t + 0.12, d: 0.22, a: 0.03, v: 0.2 * vol, flt: { type: 'bandpass', f: 900 * k, f1: 1500 * k, q: 2.5, dur: 0.22 }, pan: p });
    [0.38, 0.5, 0.62].forEach(function (x, i) {
      tone({ t: t + x, f: (150 - i * 12) * k, f1: 70, d: 0.14, a: 0.001, v: 0.6 * vol, pan: p });
      noise({ t: t + x, d: 0.05, a: 0.0006, v: 0.4 * vol, flt: { type: 'bandpass', f: 1500 * k, q: 1.8 }, pan: p, verb: 0.15 });
    });
    laterZ(t + 0.85, function (at) {
      creak(at, 1.1, 260 * k, 1.6 * vol, p, { r0: 26, r1: 18, q: 6, verb: 0.3 });
      noise({ t: at, buf: S.brown, d: 0.9, a: 0.25, v: 0.35 * vol, flt: { type: 'lowpass', f: 260 }, pan: p });
      bell(at + 0.45, 1568, [[1, 1, 1], [2.76, 0.3, 0.5]], 0.9, 0.045 * vol, { verb: 0.5 });
      bell(at + 0.6, 2349, [[1, 1, 1], [2.76, 0.3, 0.5]], 1.1, 0.04 * vol, { verb: 0.5 });
    });
  };
  SFX.lootGrab = function (t, o, I, p, vol) {
    // something valuable lifted and stuffed into the bag: a cloth swish, a little rattle, a quiet "got it" glint
    var k = PK(o) * rnd(0.95, 1.05);
    noise({ t: t, buf: S.pink, d: 0.16, a: 0.02, v: 0.28 * vol, flt: { type: 'bandpass', f: 2400 * k, f1: 900 * k, q: 1.1, dur: 0.16 }, pan: p });
    for (var i = 0; i < 3; i++) noise({ t: t + 0.06 + i * rnd(0.025, 0.045), d: 0.01, a: 0.0005, v: 0.12 * vol, flt: { type: 'bandpass', f: rnd(3000, 5000), q: 4 }, pan: p });
    bell(t + 0.1, 2093 * k, [[1, 1, 1], [2.76, 0.3, 0.5]], 0.35, 0.04 * vol, { pan: p, verb: 0.3 });
    bell(t + 0.17, 3136 * k, [[1, 1, 1]], 0.4, 0.03 * vol, { pan: p, verb: 0.3 });
  };
  SFX.zipBag = function (t, o, I, p, vol) {
    // the backpack zipped shut: a fast burr of teeth rising in pitch, a tug at the end
    var d = clamp(o.duration || 0.45, 0.15, 1.2), k = PK(o);
    arc(t, d, 2600 * k, 0.9 * vol, { rate: 40, q: 2.2, f1: 4600 * k, a: 0.02, hold: d * 0.7, pan: p, verb: 0.05 });
    noise({ t: t, d: d, a: 0.03, v: 0.05 * vol, flt: { type: 'bandpass', f: 1500 * k, f1: 2600 * k, q: 1, dur: d }, pan: p });
    noise({ t: t + d, d: 0.05, a: 0.002, v: 0.15 * vol, flt: { type: 'bandpass', f: 1200 * k, q: 1.5 }, pan: p });
  };
  SFX.dogGrowl = function (t, o, I, p, vol) {
    // a big dog growling low: a rough, throaty rumble that swells and fades
    var d = clamp(o.duration || 1.2, 0.4, 3), k = PK(o) * rnd(0.95, 1.05), F = farIn(t, o.far, d);
    wob({ t: t, type: 'sawtooth', f: 92 * k, f1: 80 * k, sweep: d, d: d * 0.4, hold: d * 0.35, a: d * 0.25, v: 0.3 * vol, lfo: 23, lfo1: 17, depth: 90, flt: { type: 'bandpass', f: 480 * k, q: 1.6 }, pan: p, dest: F });
    arc(t, d, 650 * k, 0.5 * vol, { rate: 22, q: 1.4, f1: 520 * k, a: d * 0.25, hold: d * 0.35, pan: p, dest: F });
    noise({ t: t, buf: S.brown, d: d * 0.5, hold: d * 0.2, a: d * 0.3, v: 0.25 * vol, flt: { type: 'lowpass', f: 240 }, pan: p, dest: F });
  };
  SFX.dogBark = function (t, o, I, p, vol) {
    // one deep bark ("WOF"): a burst of breath and a voice that cracks down in pitch, echoing off the houses
    var k = PK(o) * rnd(0.94, 1.06), F = farIn(t, o.far, 0.6);
    noise({ t: t, buf: S.pink, d: 0.12, a: 0.006, v: 0.35 * vol, flt: { type: 'bandpass', f: 1100 * k, q: 1.2 }, pan: p, dest: F, verb: 0.2 });
    tone({ t: t + 0.004, type: 'sawtooth', f: 560 * k, f1: 300 * k, sweep: 0.12, d: 0.13, a: 0.008, v: 0.3 * vol, flt: { type: 'bandpass', f: 900 * k, q: 1.6 }, pan: p, dest: F, verb: 0.25 });
    tone({ t: t + 0.004, type: 'sawtooth', f: 280 * k, f1: 160 * k, sweep: 0.12, d: 0.12, a: 0.008, v: 0.18 * vol, flt: { type: 'lowpass', f: 1600 }, pan: p, dest: F });
    tone({ t: t, f: 150 * k, f1: 90, d: 0.1, a: 0.004, v: 0.3 * vol, pan: p, dest: F });
  };
  SFX.snore = function (t, o, I, p, vol) {
    // one snore of the sleeping owner: a rattling in-breath (the soft palate fluttering), then a long breathy out-breath
    var k = PK(o) * rnd(0.95, 1.05), d = 1.1, F = farIn(t, o.far, 2.4);
    wob({ t: t, type: 'sawtooth', f: 34 * k, f1: 30 * k, sweep: d, d: d * 0.45, hold: d * 0.2, a: d * 0.35, v: 0.5 * vol, lfo: 3, depth: 60, flt: { type: 'bandpass', f: 420 * k, q: 1.3 }, pan: p, dest: F });
    noise({ t: t, buf: S.pink, d: d * 0.5, hold: d * 0.2, a: d * 0.3, v: 0.12 * vol, flt: { type: 'bandpass', f: 700 * k, q: 1 }, pan: p, dest: F });
    noise({ t: t + d + 0.15, buf: S.pink, d: 0.9, a: 0.12, v: 0.08 * vol, flt: { type: 'bandpass', f: 1100 * k, f1: 700 * k, q: 1.2, dur: 0.9 }, pan: p, dest: F });
    if (Math.random() < 0.3) tone({ t: t + d + 0.2, f: 380 * k, f1: 300 * k, d: 0.5, a: 0.1, v: 0.012 * vol, pan: p, dest: F });
  };
  SFX.wakeGasp = function (t, o, I, p, vol) {
    // the owner jolts awake: a sharp in-breath ("HHUH?!") and the bed springs creaking under him
    var k = PK(o), F = farIn(t, o.far, 1);
    noise({ t: t, buf: S.pink, d: 0.22, a: 0.03, v: 0.4 * vol, flt: { type: 'bandpass', f: 900 * k, f1: 1700 * k, q: 1.3, dur: 0.2 }, flt2: { type: 'peaking', f: 2600 * k, q: 2, g: 6 }, pan: p, dest: F });
    tone({ t: t + 0.06, type: 'sawtooth', f: 240 * k, f1: 330 * k, sweep: 0.14, d: 0.12, a: 0.02, v: 0.08 * vol, flt: { type: 'bandpass', f: 1000 * k, q: 1.5 }, pan: p, dest: F });
    creak(t + 0.15, 0.35, 900 * k, 0.8 * vol, p, { r0: 60, r1: 40, q: 6, dest: F });
    tone({ t: t + 0.12, f: 110, f1: 70, d: 0.15, a: 0.004, v: 0.25 * vol, pan: p, dest: F });
  };
  SFX.tvStatic = function (t, o, I, p, vol) {
    // the big TV flicking onto a dead channel: a hiss of snow with a buzzing edge
    var d = clamp(o.duration || 0.9, 0.2, 4), k = PK(o);
    noise({ t: t, d: d * 0.85, hold: d * 0.1, a: 0.01, v: 0.22 * vol, flt: { type: 'highpass', f: 900 * k }, flt2: { type: 'lowpass', f: 8500 }, pan: p, verb: 0.1 });
    arc(t, d, 1800 * k, 0.12 * vol, { rate: 45, q: 0.8, pan: p });
    tone({ t: t, type: 'sawtooth', f: 60, d: d * 0.85, hold: d * 0.1, a: 0.01, v: 0.03 * vol, flt: { type: 'lowpass', f: 900 }, pan: p });
    noise({ t: t, d: 0.015, a: 0.0005, v: 0.25 * vol, flt: { type: 'highpass', f: 2500 }, pan: p });
  };
  SFX.motionLight = function (t, o, I, p, vol) {
    // a motion-sensor floodlight trips: a relay clacks, the lamp's driver hums for a moment
    var k = PK(o), F = farIn(t, o.far, 1);
    noise({ t: t, d: 0.01, a: 0.0004, v: 0.35 * vol, flt: { type: 'bandpass', f: 2800 * k, q: 3 }, pan: p, dest: F });
    noise({ t: t + 0.022, d: 0.014, a: 0.0004, v: 0.25 * vol, flt: { type: 'bandpass', f: 2100 * k, q: 3 }, pan: p, dest: F });
    tone({ t: t + 0.02, f: 100, d: 0.5, hold: 0.15, a: 0.03, v: 0.06 * vol, pan: p, dest: F });
    tone({ t: t + 0.02, wave: S.wSoft, f: 200, d: 0.4, hold: 0.1, a: 0.03, v: 0.02 * vol, flt: { type: 'lowpass', f: 2000 }, pan: p, dest: F });
  };
  SFX.powerCut = function (t, o, I, p, vol) {
    // the power is cut: the main breaker clunks, every appliance in the house whines down, the hum drops out
    var k = PK(o, 0.6);
    noise({ t: t, d: 0.02, a: 0.0005, v: 0.35 * vol, flt: { type: 'bandpass', f: 2400, q: 2 }, pan: p });
    tone({ t: t, f: 120 * k, f1: 50, d: 0.25, a: 0.001, v: 0.8 * vol, pan: p });
    tone({ t: t, type: 'sawtooth', f: 900 * k, f1: 60 * k, sweep: 0.9, d: 0.9, a: 0.005, v: 0.06 * vol, flt: { type: 'lowpass', f: 2200, f1: 300, dur: 0.9 }, pan: p, verb: 0.2 });
    tone({ t: t, f: 100, f1: 30, sweep: 0.6, d: 0.6, a: 0.002, v: 0.25 * vol, pan: p });
    tone({ t: t + 0.05, f: 1600 * k, f1: 400 * k, sweep: 0.5, d: 0.5, a: 0.005, v: 0.02 * vol, pan: p });
  };
  SFX.heartbeat = function (t, o, I, p, vol) {
    // one heartbeat, "lub-DUB" (o.intensity: harder, the two closer together) - call it once per beat
    var k = PK(o), v = (0.6 + 0.4 * I) * vol, g = 0.2 - 0.06 * I;
    tone({ t: t, type: 'triangle', f: 62 * k, f1: 40, d: 0.12, a: 0.006, v: 0.7 * v, flt: { type: 'lowpass', f: 260 } });
    tone({ t: t + g, type: 'triangle', f: 56 * k, f1: 36, d: 0.16, a: 0.006, v: 0.9 * v, flt: { type: 'lowpass', f: 220 } });
    noise({ t: t + g, buf: S.brown, d: 0.1, a: 0.004, v: 0.25 * v, flt: { type: 'lowpass', f: 180 } });
  };
  SFX.whisper = function (t, o, I, p, vol) {
    // "psst!": a soft lip pop, a hissed "sss", a tiny "t"
    var k = PK(o) * rnd(0.96, 1.04);
    noise({ t: t, d: 0.02, a: 0.001, v: 0.12 * vol, flt: { type: 'lowpass', f: 900 }, pan: p });
    noise({ t: t + 0.03, d: 0.22, hold: 0.06, a: 0.04, v: 0.3 * vol, flt: { type: 'bandpass', f: 6200 * k, q: 1.6 }, flt2: { type: 'peaking', f: 3800 * k, q: 3, g: 5 }, pan: p });
    noise({ t: t + 0.36, d: 0.015, a: 0.0006, v: 0.12 * vol, flt: { type: 'bandpass', f: 4500 * k, q: 2 }, pan: p });
  };
  SFX.click = function (t, o, I, p, vol) {
    // a flashlight's tail switch: a small, dry plastic double click
    var k = PK(o);
    noise({ t: t, d: 0.006, a: 0.0003, v: 0.3 * vol, flt: { type: 'bandpass', f: 3300 * k, q: 3 }, pan: p });
    noise({ t: t + 0.018, d: 0.008, a: 0.0003, v: 0.2 * vol, flt: { type: 'bandpass', f: 2200 * k, q: 3 }, pan: p });
    tone({ t: t + 0.018, f: 1300 * k, d: 0.02, a: 0.0004, v: 0.03 * vol, pan: p });
  };

  /* ================================================================ chapter 3 mission 3 (GEFEN): sounds, voices, beds */

  /* ---------------------------------------------------------------- chapter 3, mission 3 "GEFEN": the news on the couch (the TV, the
     remote, static, the crew cracking up, a pillow, the phone call), the switch, the NOX (a V12 hypercar voice: engineVoice('hyper'),
     its start, the scissor doors), the news chopper (heli(): positional - distance, air absorption, doppler, cover), the police PA, the
     pool (the big splash, under water, swimming, dripping, the party screaming, the robe), the villa (champagne) and the jet (the
     door, the spool-up, the take-off roll over the runway lights, the cabin chime, the seat belt; jet(): the same engines from the
     cabin or from outside). Same primitives, level targets and [gap, trim, class] table as mission 2. Everything new is built lazily
     and seeded, so the older chapters render sample-for-sample as before. o.far (0..1) = farther away (one lowpass for every layer);
     o.tv (0..1) = heard through the living-room TV (a band-limited speaker in a small room: the news sounds default to it). */
  var C3G = {
    newsSting: [0.8, 0.66, 2], newsWhoosh: [0.12, 2.5, 1], tvClick: [0.05, 2.15, 2], channelStatic: [0.1, 0.75, 1], laughCrew: [0.6, 1.2, 2],
    pillowThud: [0.15, 1.05, 2], phoneRing: [0.3, 1.7, 2], phoneDial: [0.5, 1.55, 2], phoneHangup: [0.4, 2.75, 2], callTone: [0.5, 2.9, 2],
    phoneSirens: [0.5, 0.95, 1], skyWhoosh: [0.6, 0.95, 2], scissorDoor: [0.4, 1.65, 2], hyperStart: [1, 1, 2], carDoorThunk: [0.15, 1, 2],
    megaphone: [0.6, 0.85, 2], splashBig: [1, 0.9, 2], swimStroke: [0.12, 2.15, 1], dripping: [0.4, 1.55, 1], poolCrowdScream: [1, 1.1, 2],
    robeRustle: [0.3, 1.8], champagnePop: [0.5, 1.95, 2], jetDoor: [0.8, 0.92, 2], jetSpool: [1, 1, 2], jetTakeoff: [2, 1, 2],
    cabinDing: [0.4, 2.3, 2], seatbeltClick: [0.08, 2.3, 2], airfieldWind: [0.6, 1.4, 1]
  };
  for (var c3g in C3G) { GAP[c3g] = C3G[c3g][0]; TRIM[c3g] = C3G[c3g][1]; if (C3G[c3g][2] === 1) LOWPRIO[c3g] = 1; else if (C3G[c3g][2] === 2) CRIT[c3g] = 1; }
  var TVDEF = { newsSting: 1, newsWhoosh: 1, channelStatic: 1 };   // the TV's own sounds: o.tv defaults to 1 (pass tv: 0 for a dry sting)
  // where a sound is heard: o.tv (the TV speaker + a small room) and / or o.far (distance lowpass). Returns the destination for all of its
  // layers (undefined = the normal dry path); torn down by the housekeeping tick after d seconds
  function hearIn(t, o, d, name) {
    var tv = clamp(o.tv != null ? o.tv : (TVDEF[name] ? 1 : 0), 0, 1), far = clamp(o.far, 0, 1);
    if (tv < 0.02 && far < 0.02) return undefined;
    var c = S.ctx, nodes = [], inp = c.createGain(), head = inp; nodes.push(inp);
    if (tv >= 0.02) {
      var hp = c.createBiquadFilter(), pk = c.createBiquadFilter(), lp = c.createBiquadFilter(), rd = c.createDelay(0.05), rg = c.createGain(), vs = c.createGain();
      hp.type = 'highpass'; hp.frequency.value = 20 + 170 * tv; hp.Q.value = 0.9;
      pk.type = 'peaking'; pk.frequency.value = 2700; pk.Q.value = 1; pk.gain.value = 4 * tv;
      lp.type = 'lowpass'; lp.frequency.value = 20000 * Math.pow(0.33, tv); lp.Q.value = 0.7;
      rd.delayTime.value = 0.0095; rg.gain.value = 0.28 * tv; vs.gain.value = 0.3 * tv;      // the wall behind the couch, the room
      head.connect(hp); hp.connect(pk); pk.connect(lp); lp.connect(rd); rd.connect(rg); head = c.createGain(); lp.connect(head); rg.connect(head);
      head.connect(vs); vs.connect(S.gen.verb);
      nodes.push(hp, pk, lp, rd, rg, vs, head);
    }
    if (far >= 0.02) { var f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 0.6; f.frequency.value = 9000 * Math.pow(0.07, far); head.connect(f); head = f; nodes.push(f); }
    head.connect(S.gen.dry);
    S.reap.push({ at: t + d + 1.5, fn: function () { nodes.forEach(function (n) { try { n.disconnect(); } catch (e) {} }); } }); wake();
    return inp;
  }
  // a small one-shot chain for o.dest (a phone earpiece, the police horn...): [[type, f, q, gain]] filters + optional shaper curve
  function chainIn(t, d, spec, curve, verb, echo, og) {   // og: the output level (after a curve the input level only sets the drive)
    var c = S.ctx, nodes = [], inp = c.createGain(), head = inp; nodes.push(inp);
    if (curve) { var sh = c.createWaveShaper(); sh.curve = curve; head.connect(sh); head = sh; nodes.push(sh); }
    spec.forEach(function (s) { var f = c.createBiquadFilter(); f.type = s[0]; f.frequency.value = s[1]; f.Q.value = s[2] != null ? s[2] : 0.7; if (s[3] != null) f.gain.value = s[3]; head.connect(f); head = f; nodes.push(f); });
    var out = c.createGain(); if (og != null) out.gain.value = og; head.connect(out); out.connect(S.gen.dry); nodes.push(out);
    if (verb) { var vs = c.createGain(); vs.gain.value = verb; out.connect(vs); vs.connect(S.gen.verb); nodes.push(vs); }
    if (echo) { var es = c.createGain(); es.gain.value = echo; out.connect(es); es.connect(echoIn()); nodes.push(es); }
    S.reap.push({ at: t + d + 1.5, fn: function () { nodes.forEach(function (n) { try { n.disconnect(); } catch (e) {} }); } }); wake();
    return inp;
  }
  // a voice: a glottal buzz (saw) and breath (noise), each gated per syllable, through a cascade of formant peaks (spectral tilt +
  // F1..F3). syl: [[at, dur, k0, k1, amp, breath]] (pitch f0*k0 -> f0*k1 across the syllable, breath = the "h" at its onset).
  // o: f0, form [[f, q, dB] x3], form2 (the vowel the formants glide to over each syllable), tilt (lowpass Hz), rough (jitter cents),
  // vib [Hz, cents], v, pan, dest, verb. 9 nodes (+2 rough, +2 vib, +1 pan) for any number of syllables
  function vox(t, o) {
    var c = S.ctx, src = c.createOscillator(), og = c.createGain(), nz = c.createBufferSource(), ng = c.createGain(), tl = c.createBiquadFilter(), g = c.createGain(), nodes = [src, og, nz, ng, tl, g];
    var f0 = o.f0, syl = o.syl, F = o.form, F2 = o.form2 || null, i, end = t;
    src.type = 'sawtooth'; og.gain.value = 0; ng.gain.value = 0; g.gain.value = 0;
    nz.buffer = S.white; nz.loop = true;
    tl.type = 'lowpass'; tl.frequency.value = o.tilt || 3800; tl.Q.value = 0.5;
    src.connect(og); nz.connect(ng); og.connect(tl); ng.connect(tl);
    var pk = [], head = tl;
    for (i = 0; i < 3; i++) { var p = c.createBiquadFilter(); p.type = 'peaking'; p.frequency.value = F[i][0]; p.Q.value = F[i][1]; p.gain.value = F[i][2]; head.connect(p); head = p; pk.push(p); nodes.push(p); }
    head.connect(g);
    for (i = 0; i < syl.length; i++) {
      var s = syl[i], a = t + s[0], d = Math.max(0.03, s[1]), amp = s[4], br = s[5] || 0, h = br > 0 ? Math.min(0.06, d * 0.3) : 0;
      src.frequency.setValueAtTime(f0 * s[2], a); src.frequency.exponentialRampToValueAtTime(f0 * s[3], a + d);
      if (h) { ng.gain.setTargetAtTime(amp * br, a, 0.006); ng.gain.setTargetAtTime(amp * br * 0.12, a + h, 0.02); }
      else ng.gain.setTargetAtTime(amp * 0.06, a, 0.01);
      og.gain.setTargetAtTime(amp, a + h * 0.7, o.atk || 0.012);
      og.gain.setTargetAtTime(0, a + d * 0.72, d * 0.12); ng.gain.setTargetAtTime(0, a + d * 0.8, d * 0.1);
      if (F2) for (var k = 0; k < 3; k++) { pk[k].frequency.setValueAtTime(F[k][0], a); pk[k].frequency.linearRampToValueAtTime(F2[k][0], a + d); }
      if (a + d > end) end = a + d;
    }
    if (o.rough) { var j = c.createBufferSource(), jg = c.createGain(); j.buffer = S.smooth; j.loop = true; j.playbackRate.value = o.roughRate || 9; jg.gain.value = o.rough; j.connect(jg); jg.connect(src.detune); j.start(t, Math.random() * 3); j.stop(end + 0.3); nodes.push(j, jg); }
    if (o.vib) { var l = c.createOscillator(), lg = c.createGain(); l.frequency.value = o.vib[0]; lg.gain.value = o.vib[1]; l.connect(lg); lg.connect(src.detune); l.start(t); l.stop(end + 0.3); nodes.push(l, lg); }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.v, t + 0.01); g.gain.setValueAtTime(o.v, end); g.gain.linearRampToValueAtTime(0, end + 0.2);
    route(g, o, nodes);
    src.start(t); nz.start(t, Math.random() * 1.5); src.stop(end + 0.3); nz.stop(end + 0.3); finish(src, nodes);
    return end;
  }
  // syllables of a laugh: n "ha"s, fast then tiring, each a little lower; an inhale at the end
  function haSyl(n, rate, k0, fall) {
    var s = [], at = 0, k = k0;
    for (var i = 0; i < n; i++) { var d = (0.11 + 0.03 * Math.random()) * (5 / rate) * (1 + i * 0.04); s.push([at, d, k * 1.04, k * (0.93 - 0.03 * Math.random()), (1 - i * 0.5 / n) * rnd(0.75, 1), 0.7]); at += d + rnd(0.015, 0.05); k *= fall; }
    s.push([at + 0.05, 0.28, 0.9, 1.15, 0.22, 1]);
    return s;
  }
  // DTMF keypad pairs and a phone's earpiece / small speaker
  var DTMF = [[941, 1336], [697, 1209], [697, 1336], [697, 1477], [770, 1209], [770, 1336], [770, 1477], [852, 1209], [852, 1336], [852, 1477]];
  function phoneIn(t, d, o) { return chainIn(t, d, [['highpass', 330, 0.8], ['peaking', 1800, 1.1, 4], ['lowpass', 3300, 1]], S.cSoft, (o && o.room) || 0.05, 0); }
  // one water droplet: a bubble's upward chirp (the Minnaert resonance as the cavity collapses) and a tiny click
  function drop(t, f, v, p, dest) {
    tone({ t: t, f: f, f1: f * rnd(1.35, 1.7), sweep: rnd(0.012, 0.03), d: rnd(0.035, 0.07), a: 0.0015, v: v, pan: p, dest: dest });
    if (Math.random() < 0.5) noise({ t: t, d: 0.004, a: 0.0005, v: v * 0.5, flt: { type: 'highpass', f: 5000 }, pan: p, dest: dest });
  }

  /* ---- the news on the couch */
  SFX.newsSting = function (t, o, I, p, vol) {
    // CHANNEL 99's ident: three staccato pickups, the big hit (brass + strings + timpani + sub), a glockenspiel motif and a ticking pulse
    var dest = hearIn(t, o, 3.5, 'newsSting'), st = [0, 0.107, 0.214], hit = t + 0.43, i;
    noise({ t: t, buf: S.pink, d: 0.03, a: 0.42, v: 0.14 * vol, flt: { type: 'bandpass', f: 600, f1: 5200, q: 1.6, dur: 0.42 }, dest: dest });
    st.forEach(function (x, j) {
      brass(t + x, [38, 50, 57], 0.09, (0.22 + j * 0.05) * vol, { cut0: 500, cut1: 2600, open: 0.012, hold: 0.02, dest: dest });
      tone({ t: t + x, f: 98, f1: 72, d: 0.12, a: 0.002, v: 0.3 * vol, dest: dest });
    });
    laterZ(hit, function (hit) {           // the hit is built when due (the pickups have let their nodes go by then)
    brass(hit, [38, 50, 57, 62, 64, 69], 2.1, 0.55 * vol, { cut0: 700, cut1: 4200, open: 0.04, hold: 0.5, cutEnd: 500, spread: 11, verb: 0.5, dest: dest });
    chord({ t: hit, notes: [62, 69, 74, 76], type: 'sawtooth', det: 7, a: 0.03, hold: 0.6, d: 1.6, v: 0.11 * vol, flt: { type: 'lowpass', f: 3200, f1: 900, dur: 2 }, verb: 0.6, dest: dest });
    tone({ t: hit, f: 92, f1: 68, sweep: 0.12, d: 0.9, a: 0.002, v: 0.7 * vol, dest: dest });                        // timpani
    noise({ t: hit, d: 0.5, a: 0.002, v: 0.22 * vol, flt: { type: 'lowpass', f: 700, f1: 160, dur: 0.4 }, dest: dest, verb: 0.4 });
    tone({ t: hit, f: 58, f1: 30, d: 1.1, a: 0.003, v: 0.6 * vol, dest: dest });                                     // sub
    noise({ t: hit, d: 1.6, a: 0.004, v: 0.1 * vol, flt: { type: 'highpass', f: 5200 }, flt2: { type: 'peaking', f: 8000, q: 1, g: 4 }, dest: dest, verb: 0.4 });
    });
    laterZ(hit + 0.12, function (x) {
      [81, 86, 88, 93].forEach(function (m, j) { bell(x + j * 0.135, mtof(m), [[1, 1, 1], [2.76, 0.3, 0.4], [5.4, 0.12, 0.25]], 0.9, 0.06 * vol, { dest: dest, verb: 0.5 }); });
      for (i = 0; i < 8; i++) noise({ t: x + 0.09 + i * 0.214, d: 0.012, a: 0.0005, v: (0.07 - i * 0.006) * vol, flt: { type: 'bandpass', f: 4200, q: 5 }, dest: dest });
    });
  };
  SFX.newsWhoosh = function (t, o, I, p, vol) {
    // a graphics transition: an airy swish across the screen into a soft low thud, a glassy shimmer on top
    var d = clamp(o.duration || 0.5, 0.2, 2), dest = hearIn(t, o, d + 1, 'newsWhoosh'), sw = sweepPan(t, d, -0.7, 0.7);
    noise({ t: t, buf: S.pink, d: d * 0.4, a: d * 0.6, v: 0.3 * vol, flt: { type: 'bandpass', f: 350, f1: 4200, q: 1.3, dur: d * 0.6 }, flt2: { type: 'lowpass', f: 9000 }, dest: dest || sw || undefined });
    tone({ t: t + d * 0.2, f: 2600, f1: 3900, sweep: d * 0.5, d: d * 0.5, a: d * 0.3, v: 0.018 * vol, verb: 0.5, dest: dest });
    tone({ t: t + d * 0.62, f: 110, f1: 42, d: 0.32, a: 0.003, v: 0.4 * vol, dest: dest });
    noise({ t: t + d * 0.62, d: 0.16, a: 0.002, v: 0.08 * vol, flt: { type: 'lowpass', f: 900 }, dest: dest });
  };
  SFX.tvClick = function (t, o, I, p, vol) {
    // the remote's rubber button (click + dome), then the set switching over: a relay tick and the audio's tiny pop
    noise({ t: t, d: 0.005, a: 0.0004, v: 0.22 * vol, flt: { type: 'bandpass', f: 4300, q: 2 }, pan: p });
    tone({ t: t + 0.003, f: 620, f1: 380, d: 0.02, a: 0.0006, v: 0.1 * vol, pan: p });
    noise({ t: t + 0.07, d: 0.006, a: 0.0005, v: 0.1 * vol, flt: { type: 'bandpass', f: 2400, q: 3 } });
    tone({ t: t + 0.072, f: 140, f1: 70, d: 0.05, a: 0.001, v: 0.18 * vol });
  };
  SFX.channelStatic = function (t, o, I, p, vol) {
    // between channels: a burst of bright static with crackle and a digital stutter (o.duration)
    var d = clamp(o.duration || 0.35, 0.08, 3), dest = hearIn(t, o, d + 0.5, 'channelStatic');
    noise({ t: t, d: 0.04, hold: d - 0.06, a: 0.004, v: 0.24 * vol, flt: { type: 'highpass', f: 900 }, flt2: { type: 'peaking', f: 5500, q: 0.8, g: 5 }, dest: dest });
    arc(t, d, 3000, 0.4 * vol, { rate: 26, q: 0.7, hold: d * 0.5, dest: dest });
    for (var i = 0; i < Math.min(6, 2 + d * 8); i++) tone({ t: t + rnd(0, d * 0.8), type: 'square', f: rnd(300, 2400), d: 0.018, a: 0.001, v: 0.04 * vol, flt: { type: 'lowpass', f: 5000 }, dest: dest });
  };
  SFX.laughCrew = function (t, o, I, p, vol) {
    // the friends cracking up on the couch: 2-5 men's laughs (o.intensity), each its own voice and timing, a slap on a thigh
    var n = 2 + Math.round(I * 3), dest = hearIn(t, o, 3.5, 'laughCrew');
    var vowels = [[[720, 4, 15], [1150, 5, 12], [2500, 7, 8]], [[520, 4, 15], [1650, 6, 11], [2550, 7, 8]], [[600, 4, 14], [950, 5, 12], [2400, 7, 7]]];
    for (var i = 0; i < n; i++) {
      var at = t + (i ? rnd(0.05, 0.45) : 0), f0 = rnd(102, 150), F = vowels[i % 3], rate = rnd(4.5, 6);
      var syl = haSyl(3 + Math.round(rnd(1, 4) * (0.6 + 0.6 * I)), rate, rnd(1.05, 1.25), rnd(0.95, 0.985));
      vox(at, { f0: f0, syl: syl, form: F, tilt: 3200, rough: 30, v: rnd(0.16, 0.24) * vol, pan: clamp(p + (i - (n - 1) / 2) * 0.32, -1, 1), dest: dest, verb: 0.12 });
    }
    if (I > 0.5) { var s = t + rnd(0.2, 0.5); noise({ t: s, d: 0.04, a: 0.001, v: 0.32 * vol, flt: { type: 'bandpass', f: 1300, q: 1 }, pan: rnd(-0.5, 0.5), dest: dest }); tone({ t: s, f: 160, f1: 90, d: 0.05, a: 0.001, v: 0.2 * vol, dest: dest }); }
  };
  SFX.pillowThud = function (t, o, I, p, vol) {
    // a pillow landing on someone: a fluffy air "fwump", a dull body thump, the fabric settling
    var v = (0.55 + 0.45 * I) * vol;
    noise({ t: t, buf: S.pink, d: 0.17, a: 0.008, v: 0.55 * v, flt: { type: 'lowpass', f: 1100, f1: 260, dur: 0.15 }, pan: p, verb: 0.08 });
    tone({ t: t + 0.004, f: 92, f1: 52, d: 0.14, a: 0.003, v: 0.55 * v, pan: p });
    noise({ t: t + 0.03, d: 0.26, a: 0.02, v: 0.06 * v, flt: { type: 'bandpass', f: 2600, q: 0.9 }, pan: p });
  };
  SFX.phoneRing = function (t, o, I, p, vol) {
    // one cycle of an (original) marimba ringtone from a phone's small speaker, optionally buzzing on a table (o.vibrate)
    var dest = phoneIn(t, 2.2, { room: 0.12 }), mel = [[0, 88], [0.13, 83], [0.26, 80], [0.39, 83], [0.65, 88], [0.78, 90], [0.91, 87], [1.04, 83]];
    if (o.far) dest = hearIn(t, o, 2.5) || dest;
    mel.forEach(function (n) { var f = mtof(n[1]); bell(t + n[0], f, [[1, 1, 1], [3.93, 0.32, 0.18], [9.2, 0.1, 0.07]], 0.32, 0.12 * vol, { pan: p, dest: dest }); });
    if (o.vibrate) for (var k = 0; k < 2; k++) { var b = t + k * 0.6; tone({ t: b, type: 'square', f: 165, d: 0.05, hold: 0.35, a: 0.01, v: 0.05 * vol, flt: { type: 'bandpass', f: 330, q: 2 }, pan: p }); noise({ t: b, d: 0.05, hold: 0.35, a: 0.01, v: 0.04 * vol, flt: { type: 'bandpass', f: 2200, q: 2 }, pan: p }); }
  };
  SFX.phoneDial = function (t, o, I, p, vol) {
    // tapping a number: o.n (7) keypad tones, a little uneven, then the call connecting (a soft rising two-note)
    var n = clamp(o.n || 7, 1, 12) | 0, at = t, dest = phoneIn(t, n * 0.2 + 1, { room: 0.08 });
    for (var i = 0; i < n; i++) {
      var dt = DTMF[(Math.random() * 10) | 0];
      noise({ t: at, d: 0.006, a: 0.0005, v: 0.05 * vol, flt: { type: 'bandpass', f: 3800, q: 2 }, pan: p });
      tone({ t: at, f: dt[0], d: 0.03, hold: 0.06, a: 0.003, v: 0.05 * vol, dest: dest });
      tone({ t: at, f: dt[1], d: 0.03, hold: 0.06, a: 0.003, v: 0.045 * vol, dest: dest });
      at += rnd(0.13, 0.24);
    }
    tone({ t: at + 0.15, f: mtof(76), d: 0.12, a: 0.004, v: 0.05 * vol, dest: dest }); tone({ t: at + 0.27, f: mtof(83), d: 0.2, a: 0.004, v: 0.05 * vol, dest: dest });
  };
  SFX.phoneHangup = function (t, o, I, p, vol) {
    // the call ends: a tap on the glass, then the falling two-tone "call ended"
    noise({ t: t, d: 0.006, a: 0.0005, v: 0.06 * vol, flt: { type: 'bandpass', f: 3500, q: 2 }, pan: p });
    var dest = phoneIn(t, 0.8);
    [[0.08, 84], [0.22, 79], [0.36, 79]].forEach(function (n, i) { tone({ t: t + n[0], f: mtof(n[1]), d: 0.06, hold: i === 2 ? 0.05 : 0.03, a: 0.004, v: 0.07 * vol, dest: dest }); });
  };
  SFX.callTone = function (t, o, I, p, vol) {
    // ringback in the earpiece / on speaker: a 425 Hz "tuuut" (o.count rings, 4 s apart), on the faint hiss of the line
    var cnt = clamp(o.count || 1, 1, 8) | 0, d = clamp(o.duration || 1, 0.3, 2);
    for (var i = 0; i < cnt; i++) {
      var at = t + i * 4, go = function (x) {
        var dest = phoneIn(x, d + 0.3);
        tone({ t: x, f: 425, d: 0.02, hold: d, a: 0.012, v: 0.05 * vol, dest: dest });
        tone({ t: x, f: 850, d: 0.02, hold: d, a: 0.012, v: 0.004 * vol, dest: dest });
        noise({ t: x, d: 0.1, hold: d, a: 0.04, v: 0.006 * vol, flt: { type: 'bandpass', f: 1500, q: 0.4 }, dest: dest });
      };
      if (i === 0) go(at); else laterZ(at, go);
    }
  };
  SFX.phoneSirens = function (t, o, I, p, vol) {
    // the other end of the call: sirens wailing and the wind of a fast car, squashed through a phone line with codec dropouts
    var d = clamp(o.duration || 3, 0.8, 8), c = S.ctx, dest = chainIn(t, d, [['highpass', 380, 0.8], ['peaking', 1500, 1, 5], ['lowpass', 3200, 1.2]], S.cHard, 0, 0, 0.37 * vol);
    var am = c.createGain(), mod = c.createBufferSource(), sh = c.createWaveShaper(), nodes = [am, mod, sh];
    if (!S.cDrop) { var nn = 256, cv = new Float32Array(nn); for (var i = 0; i < nn; i++) { var x = i / (nn - 1) * 2 - 1; cv[i] = x < -0.55 ? 0.15 : 1; } S.cDrop = cv; }
    mod.buffer = S.smooth; mod.loop = true; mod.playbackRate.value = 3.2; sh.curve = S.cDrop; am.gain.value = 0; mod.connect(sh); sh.connect(am.gain); am.connect(dest);
    mod.start(t, Math.random() * 3); mod.stop(t + d + 0.2); finish(mod, nodes);
    tone({ t: t, wave: S.wSiren, f: 640, f1: 1400, sweep: d * 0.45, d: d * 0.45, hold: 0.1, a: d * 0.1, v: 0.16 * vol, dest: am });
    tone({ t: t + d * 0.3, wave: S.wSiren, f: 760, f1: 1300, sweep: d * 0.5, d: d * 0.5, a: d * 0.2, v: 0.1 * vol, dest: am });
    noise({ t: t, buf: S.pink, d: d * 0.3, hold: d * 0.5, a: 0.2, v: 0.25 * vol, flt: { type: 'lowpass', f: 900 }, dest: am });
  };

  /* ---- the switch */
  SFX.skyWhoosh = function (t, o, I, p, vol) {
    // the camera tears up out of the apartment, rushes across the city and drops onto Gefen (o.duration, the drop lands at the end)
    var d = clamp(o.duration || 2.6, 1, 8), up = Math.min(0.9, d * 0.35), dn = Math.min(0.8, d * 0.3);
    noise({ t: t, buf: S.pink, d: 0.25, a: up, v: 0.4 * vol, flt: { type: 'bandpass', f: 260, f1: 3600, q: 1.1, dur: up }, flt2: { type: 'lowpass', f: 9000 }, verb: 0.35 });
    tone({ t: t + up * 0.2, type: 'triangle', f: 330, f1: 990, sweep: up, d: up * 0.8, a: up * 0.6, v: 0.03 * vol, verb: 0.6 });
    tone({ t: t + up * 0.2, type: 'triangle', f: 334, f1: 1002, sweep: up, d: up * 0.8, a: up * 0.6, v: 0.025 * vol, verb: 0.6, pan: 0.4 });
    tone({ t: t, f: 45, f1: 70, sweep: up, d: up * 0.6, a: up * 0.5, v: 0.4 * vol });
    noise({ t: t + up * 0.7, buf: S.pink, d: 0.4, hold: Math.max(0, d - up - dn - 0.2), a: 0.3, v: 0.16 * vol, flt: { type: 'lowpass', f: 1500 }, flt2: { type: 'peaking', f: 600, q: 0.7, g: 4 } });
    laterZ(t + d - dn, function (x) {
      noise({ t: x, buf: S.pink, d: 0.08, a: dn, v: 0.34 * vol, flt: { type: 'bandpass', f: 3400, f1: 420, q: 1.2, dur: dn }, verb: 0.3 });
      var h = x + dn;
      tone({ t: h, f: 105, f1: 32, d: 0.7, a: 0.002, v: 0.95 * vol });
      tone({ t: h, type: 'triangle', f: 230, f1: 85, d: 0.14, a: 0.001, v: 0.25 * vol });
      noise({ t: h, buf: S.brown, d: 0.6, a: 0.002, v: 0.6 * vol, flt: { type: 'lowpass', f: 1200, f1: 90, dur: 0.5 }, verb: 0.5 });
    });
  };

  /* ---- the NOX (the doors; the engine voice is further down) */
  SFX.scissorDoor = function (t, o, I, p, vol) {
    // up: the latch lets go, the seal peels, the electro-hydraulic strut lifts it with a rising hiss and a motor whine, damped at the top.
    // o.close: the strut hisses it down and the latch catches with a heavy, carbon-dull thunk
    var close = !!o.close, d = 1.05;
    if (!close) {
      noise({ t: t, d: 0.014, a: 0.0006, v: 0.3 * vol, flt: { type: 'bandpass', f: 2300, q: 2.5 }, pan: p });
      tone({ t: t + 0.002, f: 170, f1: 110, d: 0.05, a: 0.001, v: 0.25 * vol, pan: p });
      noise({ t: t + 0.02, d: 0.09, a: 0.004, v: 0.08 * vol, flt: { type: 'bandpass', f: 620, q: 1.6 }, pan: p });            // the seal
      noise({ t: t + 0.06, buf: S.pink, d: 0.35, hold: d * 0.55, a: 0.12, v: 0.07 * vol, flt: { type: 'bandpass', f: 700, f1: 1700, q: 2.2, dur: d }, pan: p });
      tone({ t: t + 0.06, type: 'sawtooth', f: 132, f1: 176, sweep: d, d: 0.25, hold: d * 0.6, a: 0.1, v: 0.03 * vol, flt: { type: 'bandpass', f: 640, q: 1.6 }, pan: p });
      tone({ t: t + 0.06, f: 1180, f1: 1460, sweep: d, d: 0.25, hold: d * 0.6, a: 0.1, v: 0.006 * vol, pan: p });
      tone({ t: t + d + 0.1, f: 118, f1: 78, d: 0.12, a: 0.01, v: 0.22 * vol, pan: p });
      noise({ t: t + d + 0.14, d: 0.01, a: 0.0006, v: 0.06 * vol, flt: { type: 'bandpass', f: 3200, q: 3 }, pan: p });
      return;
    }
    noise({ t: t, buf: S.pink, d: 0.2, hold: d * 0.55, a: 0.08, v: 0.06 * vol, flt: { type: 'bandpass', f: 1500, f1: 650, q: 2, dur: d }, pan: p });
    tone({ t: t, type: 'sawtooth', f: 168, f1: 128, sweep: d, d: 0.2, hold: d * 0.55, a: 0.08, v: 0.026 * vol, flt: { type: 'bandpass', f: 600, q: 1.6 }, pan: p });
    var h = t + d;
    tone({ t: h, f: 76, f1: 44, d: 0.16, a: 0.002, v: 0.9 * vol, pan: p });
    noise({ t: h, d: 0.1, a: 0.002, v: 0.5 * vol, flt: { type: 'lowpass', f: 700, f1: 220, dur: 0.08 }, pan: p, verb: 0.08 });
    noise({ t: h + 0.006, d: 0.012, a: 0.0006, v: 0.16 * vol, flt: { type: 'bandpass', f: 2900, q: 3 }, pan: p });
    noise({ t: h + 0.03, d: 0.012, a: 0.0006, v: 0.12 * vol, flt: { type: 'bandpass', f: 3600, q: 3 }, pan: p });
  };
  SFX.carDoorThunk = function (t, o, I, p, vol) {
    // a well-built door: a deep, short, damped thunk and a double latch click, no ring. o.open: the handle and the latch letting go
    if (o.open) {
      noise({ t: t, d: 0.01, a: 0.0006, v: 0.2 * vol, flt: { type: 'bandpass', f: 2600, q: 2 }, pan: p });
      noise({ t: t + 0.05, d: 0.016, a: 0.0006, v: 0.24 * vol, flt: { type: 'bandpass', f: 1700, q: 2 }, pan: p });
      tone({ t: t + 0.05, f: 150, f1: 95, d: 0.06, a: 0.001, v: 0.2 * vol, pan: p });
      noise({ t: t + 0.07, d: 0.08, a: 0.005, v: 0.05 * vol, flt: { type: 'bandpass', f: 700, q: 1.5 }, pan: p });
      return;
    }
    noise({ t: t, d: 0.004, a: 0.0004, v: 0.06 * vol, flt: { type: 'highpass', f: 3000 }, pan: p });
    tone({ t: t + 0.004, f: 74, f1: 46, d: 0.13, a: 0.002, v: 0.95 * vol, pan: p });
    tone({ t: t + 0.004, type: 'triangle', f: 210, f1: 140, d: 0.05, a: 0.001, v: 0.14 * vol, pan: p });
    noise({ t: t + 0.004, d: 0.08, a: 0.002, v: 0.45 * vol, flt: { type: 'lowpass', f: 650, f1: 200, dur: 0.07 }, pan: p, verb: 0.06 });
    noise({ t: t + 0.012, d: 0.01, a: 0.0006, v: 0.12 * vol, flt: { type: 'bandpass', f: 2800, q: 3 }, pan: p });
    noise({ t: t + 0.03, d: 0.01, a: 0.0006, v: 0.09 * vol, flt: { type: 'bandpass', f: 3500, q: 3 }, pan: p });
  };

  /* ---- the police */
  SFX.megaphone = function (t, o, I, p, vol) {
    // the cruiser's PA: a yelp to get attention (o.yelp !== false), the key click, then a shouted line through a horn speaker,
    // slapping back off the hotels (o.duration of talking; o.far)
    var d = clamp(o.duration || 1.7, 0.4, 5), at = t, c = S.ctx, far = clamp(o.far, 0, 1);
    var dest = chainIn(t, d + 1, [['highpass', 480, 0.9], ['peaking', 1250, 2, 9], ['peaking', 2500, 3, 6], ['lowpass', 3600 * Math.pow(0.5, far), 1.2]], S.cHard, 0.25, 0.4, 0.3 * vol);
    if (o.yelp !== false) { tone({ t: at, wave: S.wSiren, f: 700, f1: 1500, sweep: 0.14, d: 0.16, hold: 0.04, a: 0.005, v: 0.08 * vol, flt: { type: 'lowpass', f: 3500 }, pan: p, echo: 0.4 }); at += 0.42; }
    noise({ t: at, d: 0.012, a: 0.0006, v: 0.12 * vol, dest: dest });
    noise({ t: at + 0.01, d: 0.1, hold: d, a: 0.02, v: 0.012 * vol, flt: { type: 'bandpass', f: 2000, q: 0.5 }, dest: dest });   // the amp's hiss
    var syl = [], x = 0.12, k = 1.15, vw = [[[700, 3, 16], [1200, 4, 12], [2500, 6, 8]], [[480, 3, 14], [1800, 5, 12], [2600, 6, 8]], [[420, 3, 14], [900, 4, 12], [2400, 6, 8]], [[320, 3, 14], [2200, 5, 12], [2900, 6, 8]]];
    while (x < d) { var sd = rnd(0.09, 0.2); syl.push([x, sd, k, k * rnd(0.9, 1.02), rnd(0.7, 1), Math.random() < 0.4 ? 0.8 : 0.2]); x += sd + (Math.random() < 0.18 ? rnd(0.12, 0.25) : rnd(0.01, 0.04)); k *= rnd(0.97, 1.01); }
    var vi = (Math.random() * 4) | 0;
    vox(at, { f0: rnd(150, 175), syl: syl, form: vw[vi], form2: vw[(vi + 1 + ((Math.random() * 3) | 0)) % 4], tilt: 4000, rough: 40, v: 0.32 * vol, dest: dest, pan: p });
  };

  /* ---- the pool */
  SFX.splashBig = function (t, o, I, p, vol) {
    // a car hitting the pool: the slam (sub + body), the surface cracking open, the water thrown up and raining back down,
    // the waves slopping against the edges, the car glugging as it sinks
    var v = (0.6 + 0.4 * I) * vol, dest = hearIn(t, o, 4.5);
    tone({ t: t, f: 58, f1: 26, d: 0.9, a: 0.003, v: 0.9 * v, dest: dest });
    noise({ t: t, buf: S.brown, d: 1.2, a: 0.004, v: 0.8 * v, flt: { type: 'lowpass', f: 320, f1: 80, dur: 1 }, dest: dest, verb: 0.3 });
    noise({ t: t, d: 0.35, a: 0.002, v: 0.75 * v, flt: { type: 'highpass', f: 260 }, flt2: { type: 'lowpass', f: 7000, f1: 1500, dur: 0.3 }, pan: p, dest: dest });
    noise({ t: t + 0.015, buf: S.pink, d: 1.4, a: 0.01, v: 0.9 * v, flt: { type: 'bandpass', f: 850, f1: 280, q: 0.5, dur: 1.2 }, pan: p * 0.5, dest: dest, verb: 0.35 });
    bell(t + 0.01, 186, [[1, 1, 1], [2.21, 0.5, 0.6], [3.7, 0.25, 0.4]], 0.45, 0.06 * v, { pan: p, dest: dest });
    noise({ t: t + 0.25, d: 0.5, hold: 0.7, a: 0.3, v: 0.22 * v, flt: { type: 'highpass', f: 2200 }, flt2: { type: 'lowpass', f: 9000 }, dest: dest, verb: 0.2 });   // the spray up
    arc(t + 0.6, 2.2, 3200, 0.55 * v, { rate: 40, q: 0.6, a: 0.25, hold: 0.7, dest: dest });                                                                      // raining back down
    laterZ(t + 1, function (x) {
      for (var i = 0; i < 4; i++) noise({ t: x + 0.1 + i * rnd(0.35, 0.6), buf: S.pink, d: rnd(0.25, 0.45), a: 0.04, v: rnd(0.12, 0.2) * v, flt: { type: 'lowpass', f: rnd(700, 1100) }, pan: rnd(-0.7, 0.7), dest: dest, verb: 0.2 });
      for (var k = 0; k < 7; k++) { var b = x + 0.3 + rnd(0, 2.4), f = rnd(110, 260); tone({ t: b, f: f, f1: f * 1.8, sweep: 0.06, d: 0.1, a: 0.004, v: rnd(0.08, 0.16) * v, flt: { type: 'lowpass', f: 600 }, dest: dest }); }
    });
  };
  SFX.swimStroke = function (t, o, I, p, vol) {
    // an arm going in (a splash with a bubble), the pull (a gurgle), the kicks. o.under (0..1): heard with the head under
    var u = clamp(o.under, 0, 1), k = rnd(0.9, 1.1), v = (0.6 + 0.4 * I) * vol, dest = u > 0.05 ? chainIn(t, 1, [['lowpass', 2200 * Math.pow(0.25, u), 0.7]], null, 0, 0) : undefined;
    noise({ t: t, d: 0.13, a: 0.005, v: 0.32 * v, flt: { type: 'bandpass', f: 1900 * k, q: 1.1 }, pan: p, dest: dest });
    drop(t + 0.01, rnd(600, 900), 0.06 * v, p, dest);
    noise({ t: t + 0.08, buf: S.pink, d: 0.22, a: 0.05, v: 0.14 * v, flt: { type: 'lowpass', f: 600 }, pan: p, dest: dest });
    for (var i = 0; i < 2; i++) noise({ t: t + 0.25 + i * rnd(0.12, 0.18), d: 0.06, a: 0.004, v: 0.1 * v, flt: { type: 'highpass', f: 2500 * k }, pan: clamp(p + rnd(-0.3, 0.3), -1, 1), dest: dest });
    if (u > 0.3) for (var b = 0; b < 4; b++) drop(t + rnd(0.05, 0.4), rnd(300, 700), 0.05 * v, p, dest);
  };
  SFX.dripping = function (t, o, I, p, vol) {
    // water running off soaked clothes onto stone: a trickle, then drops thinning out over o.duration
    var d = clamp(o.duration || 2.5, 0.5, 8), n = Math.round((6 + 10 * I) * Math.min(2, d / 2.5)), dest = hearIn(t, o, d + 0.5);
    arc(t, Math.min(0.7, d * 0.3), 3200, 0.1 * vol, { rate: 34, q: 1.2, hold: 0.1, pan: p, dest: dest });
    for (var i = 0; i < n; i++) {
      var at = t + Math.pow(Math.random(), 1.7) * d, f = rnd(1100, 2600), dv = rnd(0.05, 0.1) * vol, dp = clamp(p + rnd(-0.2, 0.2), -1, 1), sp = Math.random() < 0.3;
      var one = function (x, f, dv, dp, sp) { drop(x, f, dv, dp, dest); if (sp) tone({ t: x, f: rnd(240, 380), f1: 180, d: 0.025, a: 0.001, v: 0.04 * vol, pan: p, dest: dest }); };
      if (at < t + 0.4) one(at, f, dv, dp, sp); else (function (f, dv, dp, sp) { laterZ(at, function (x) { one(x, f, dv, dp, sp); }); })(f, dv, dp, sp);   // the late drops are built when due
    }
  };
  SFX.poolCrowdScream = function (t, o, I, p, vol) {
    // the party as the car comes flying in: screams and shouts in every direction, a wave of commotion, a tray of glasses going down
    var n = 3 + Math.round(I * 2.5), dest = hearIn(t, o, 3.5);
    noise({ t: t, buf: S.pink, d: 1.6, hold: 0.3, a: 0.15, v: 0.2 * vol, flt: { type: 'bandpass', f: 900, q: 0.9 }, flt2: { type: 'peaking', f: 2000, q: 1, g: 5 }, dest: dest, verb: 0.2 });
    var sc = function (x, i) {
      var fem = i % 3 !== 2, f0 = fem ? rnd(620, 1050) : rnd(210, 320), d = fem ? rnd(0.6, 1.3) : rnd(0.3, 0.55);
      var F = fem ? [[950, 3, 16], [1650, 4, 12], [3000, 5, 9]] : [[680, 3, 15], [1150, 4, 12], [2500, 5, 8]];
      vox(x, { f0: f0, syl: [[0, d, 0.92, fem ? 0.85 : 0.8, 1, 0.5]], form: F, form2: [[F[0][0] * 0.92], [F[1][0] * 1.08], [F[2][0]]], tilt: 5200, atk: 0.04, rough: fem ? 55 : 35, roughRate: 14, vib: [rnd(5, 7), fem ? 45 : 20], v: (fem ? 0.075 : 0.13) * vol, pan: rnd(-0.9, 0.9), dest: dest, verb: 0.25 });
    };
    for (var i = 0; i < n; i++) { var at = t + rnd(0, 0.5); if (at - t < 0.15 || i < 3) sc(at, i); else (function (j) { laterZ(at, function (x) { sc(x, j); }); })(i); }
    laterZ(t + 0.45, function (x) {
      noise({ t: x, d: 0.3, a: 0.002, v: 0.18 * vol, flt: { type: 'highpass', f: 3500 }, pan: rnd(-0.6, 0.6), dest: dest, verb: 0.2 });
      for (var k = 0; k < 5; k++) tone({ t: x + rnd(0, 0.35), f: rnd(2600, 6000), d: rnd(0.05, 0.15), a: 0.001, v: rnd(0.02, 0.04) * vol, pan: rnd(-0.6, 0.6), dest: dest });
    });
  };
  SFX.robeRustle = function (t, o, I, p, vol) {
    // a thick terry bathrobe: swung round the shoulders (a soft flap), the arms in, the belt pulled tight
    var d = clamp(o.duration || 1.1, 0.4, 3);
    [[0, 0.3, 1400, 0.16], [0.28, 0.2, 2200, 0.1], [0.5, 0.25, 1700, 0.12], [d - 0.2, 0.12, 2600, 0.08]].forEach(function (r) {
      arc(t + r[0], r[1], r[2], r[3] * vol * 3, { rate: 11, q: 0.8, a: r[1] * 0.4, hold: r[1] * 0.3, pan: p });
    });
    noise({ t: t + 0.05, buf: S.pink, d: 0.18, a: 0.04, v: 0.12 * vol, flt: { type: 'lowpass', f: 700 }, pan: p });
    tone({ t: t + 0.08, f: 110, f1: 70, d: 0.08, a: 0.01, v: 0.06 * vol, pan: p });
  };
  SFX.champagnePop = function (t, o, I, p, vol) {
    // the cork: a hollow "pop", the gas rushing out, the foam fizzing up and settling
    tone({ t: t, f: 560, f1: 360, d: 0.07, a: 0.0008, v: 0.32 * vol, pan: p });
    noise({ t: t, d: 0.025, a: 0.0006, v: 0.4 * vol, flt: { type: 'bandpass', f: 1300, q: 1.2 }, pan: p, verb: 0.15 });
    tone({ t: t, f: 150, f1: 70, d: 0.08, a: 0.001, v: 0.3 * vol, pan: p });
    noise({ t: t + 0.01, d: 0.35, a: 0.004, v: 0.14 * vol, flt: { type: 'highpass', f: 3000 }, pan: p });
    arc(t + 0.05, 2.4, 5200, 0.2 * vol, { rate: 44, q: 0.6, a: 0.08, hold: 0.4, pan: p });
    if (o.cheer !== false && I > 0.6) bell(t + 0.9, 2700, [[1, 1, 1], [2.32, 0.4, 0.5]], 0.4, 0.04 * vol, { pan: -p, verb: 0.2 });
  };

  /* ---- the jet (the voice is further down) */
  SFX.jetDoor = function (t, o, I, p, vol) {
    // the airstair door: the motor runs, the steps fold with a clank each, the door swings up and the latch seals with a thunk and a
    // "pfff". o.open: the latch lets go, the seal sighs, the motor lowers the stairs onto the apron
    var open = !!o.open, d = 2.2, i;
    tone({ t: t + (open ? 0.25 : 0), type: 'sawtooth', f: 96, f1: open ? 88 : 104, sweep: d, d: 0.2, hold: d - 0.2, a: 0.08, v: 0.05 * vol, flt: { type: 'bandpass', f: 320, q: 1.4 }, pan: p, verb: 0.15 });
    tone({ t: t + (open ? 0.25 : 0), f: 1240, f1: 1180, sweep: d, d: 0.2, hold: d - 0.2, a: 0.08, v: 0.006 * vol, pan: p });
    var clank = function (k, f) { bell(k, f, [[1, 1, 1], [2.4, 0.5, 0.5], [4.1, 0.2, 0.3]], 0.18, 0.05 * vol, { pan: p, verb: 0.2 }); noise({ t: k, d: 0.02, a: 0.001, v: 0.12 * vol, flt: { type: 'bandpass', f: 1500, q: 1.5 }, pan: p }); };
    for (i = 0; i < 4; i++) { var k = t + (open ? 0.5 : 0.25) + i * 0.42, cf = rnd(560, 680); if (i === 0) clank(k, cf); else (function (cf) { laterZ(k, function (x) { clank(x, cf); }); })(cf); }
    if (open) {
      noise({ t: t, d: 0.016, a: 0.0006, v: 0.24 * vol, flt: { type: 'bandpass', f: 1900, q: 2 }, pan: p }); tone({ t: t, f: 120, f1: 80, d: 0.08, a: 0.001, v: 0.3 * vol, pan: p });
      noise({ t: t + 0.04, d: 0.3, a: 0.01, v: 0.05 * vol, flt: { type: 'highpass', f: 2500 }, pan: p });
      tone({ t: t + d + 0.3, f: 85, f1: 50, d: 0.18, a: 0.002, v: 0.55 * vol, pan: p }); noise({ t: t + d + 0.3, d: 0.1, a: 0.002, v: 0.2 * vol, flt: { type: 'lowpass', f: 900 }, pan: p, verb: 0.2 });
      return;
    }
    laterZ(t + d + 0.05, function (h) {
      tone({ t: h, f: 72, f1: 44, d: 0.2, a: 0.002, v: 0.85 * vol, pan: p });
      noise({ t: h, d: 0.12, a: 0.002, v: 0.4 * vol, flt: { type: 'lowpass', f: 800, f1: 220, dur: 0.1 }, pan: p, verb: 0.15 });
      noise({ t: h + 0.02, d: 0.014, a: 0.0006, v: 0.14 * vol, flt: { type: 'bandpass', f: 3000, q: 3 }, pan: p });
      noise({ t: h + 0.12, d: 0.45, a: 0.02, v: 0.05 * vol, flt: { type: 'highpass', f: 2200 }, pan: p });
    });
  };
  SFX.cabinDing = function (t, o, I, p, vol) {
    // the cabin chime from the ceiling speaker: "ding-dong" (o.n: 1 = a single ding)
    var dest = chainIn(t, 2.5, [['highpass', 280, 0.7], ['lowpass', 6500, 0.7]], null, 0.35, 0), n = o.n === 1 ? 1 : 2;
    bell(t, mtof(88), [[1, 1, 1], [2, 0.18, 0.5], [3.01, 0.08, 0.3]], 1.6, 0.12 * vol, { dest: dest });
    if (n > 1) bell(t + 0.62, mtof(84), [[1, 1, 1], [2, 0.18, 0.5], [3.01, 0.08, 0.3]], 1.9, 0.12 * vol, { dest: dest });
  };
  SFX.seatbeltClick = function (t, o, I, p, vol) {
    // the strap pulled across, the tongue sliding in, the latch: a crisp metal "clack"
    noise({ t: t, d: 0.12, a: 0.03, v: 0.05 * vol, flt: { type: 'bandpass', f: 1800, q: 0.8 }, pan: p });
    noise({ t: t + 0.14, d: 0.025, a: 0.004, v: 0.08 * vol, flt: { type: 'bandpass', f: 3600, q: 2 }, pan: p });
    noise({ t: t + 0.17, d: 0.006, a: 0.0004, v: 0.3 * vol, flt: { type: 'bandpass', f: 2600, q: 2.5 }, pan: p });
    bell(t + 0.17, 2950, [[1, 1, 1], [1.49, 0.6, 0.7], [2.7, 0.3, 0.4]], 0.07, 0.05 * vol, { pan: p });
    tone({ t: t + 0.17, f: 260, f1: 180, d: 0.03, a: 0.0006, v: 0.1 * vol, pan: p });
  };
  SFX.airfieldWind = function (t, o, I, p, vol) {
    // a gust across the open apron: it swells and lets go, a whistle round the stairs, a flag snapping
    var d = clamp(o.duration || 4, 1, 10), v = (0.6 + 0.4 * I) * vol;
    noise({ t: t, buf: S.pink, d: d * 0.55, hold: d * 0.1, a: d * 0.35, v: 0.3 * v, flt: { type: 'lowpass', f: 400, f1: 1500, dur: d * 0.4 }, flt2: { type: 'peaking', f: 700, q: 0.7, g: 3 }, pan: p });
    noise({ t: t + d * 0.1, d: d * 0.5, hold: d * 0.1, a: d * 0.3, v: 0.03 * v, flt: { type: 'bandpass', f: 820, f1: 1150, q: 14, dur: d * 0.6 }, pan: -p });
    arc(t + d * 0.25, d * 0.45, 600, 0.35 * v, { rate: 9, q: 0.7, a: d * 0.12, hold: d * 0.1, pan: p * 0.5 });
  };


  /* ---------------------------------------------------------------- the NOX: a naturally aspirated V12 hypercar
     engineVoice('hyper') swaps the engine() voice (the stock flat-12 is untouched and comes back with engineVoice(null) or stopAll).
     The game's generic rpm is only used to rev it in place: the NOX runs its own 7-speed dual-clutch box from the road speed and the
     throttle (quick shifts with an ignition-cut crack on the way up, a throttle blip and burble on the way down). Layers: the 720-degree
     pulse train of twelve cylinders firing every 60 degrees (two banks, each with its own small character) driven harder with load,
     the bank note (half the firing order: the deep burble at idle), the howl (the firing order itself, the shriek past 7000), the
     intake roar, a cam-drive whine, and the overrun crackle when you lift. engineVoice('hyper', { cabin: 0..1 }) moves the listener
     into the cockpit (the exhaust through the bulkhead, the intake and the whine right behind your head, a little cabin boom). */
  var engVoice = null, engCabin = 0, lastStartT = -9;
  var V12G = [16, 26, 37, 48, 60, 74, 96];         // road speed (m/s) at 9000 rpm in each gear
  function v12Wave(c) {
    var N = 2048, H = 240, x = new Float32Array(N), r = seeded(9012), cyl = 12, wid = 0.22 / cyl, k, i, h;
    for (k = 0; k < cyl; k++) {
      var bank = k & 1, amp = (bank ? 0.86 : 1) * (0.9 + 0.2 * r()), pos = (k + (r() - 0.5) * 0.06) / cyl;
      var i0 = Math.floor(pos * N), span = Math.ceil(wid * 3.2 * N) + 2;
      for (var q = 0; q < span; q++) {
        i = (i0 + q) % N;
        var dd = i / N - pos; dd -= Math.floor(dd); var u = dd / wid;
        if (u < 1) { var sn = Math.sin(Math.PI * Math.pow(u, 0.45)); x[i] += amp * sn * sn * (bank ? 1 : 0.92); }
        else if (u < 3.2) x[i] -= amp * 0.2 * Math.sin(Math.PI * (u - 1) / 2.2) * (1 + 0.15 * bank);
      }
    }
    var re = new Float32Array(H + 1), im = new Float32Array(H + 1);
    for (h = 1; h <= H; h++) {
      var sr = 0, si = 0, cr = 1, ci = 0, wr = Math.cos(TAU * h / N), wi = Math.sin(TAU * h / N);
      for (i = 0; i < N; i++) { sr += x[i] * cr; si += x[i] * ci; var nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr; }
      re[h] = 2 * sr / N; im[h] = 2 * si / N;
    }
    return c.createPeriodicWave(re, im);
  }
  function hyperBuild() {
    var v = V('hyper'), c = S.ctx;
    v.out = vg(v, 0, S.contBus);
    v.cabPk = vf(v, 'peaking', 115, 1.1, v.out); v.cabPk.gain.value = 0;    // cockpit boom
    v.cab = vf(v, 'lowpass', 20000, 0.5, v.cabPk);                          // the bulkhead between you and the exhaust
    v.eng = vg(v, 0, v.cab);                                                 // engine on/off (to LV.engine)
    v.shift = vg(v, 1, v.eng);                                               // ignition cut, limiter
    if (!S.wV12) S.wV12 = v12Wave(c);
    if (!S.cRasp) S.cRasp = shapeCurve(2.4, 0.1);
    v.osc = vo(v, S.wV12, 1050 / 120);
    v.drive = vg(v, 1); v.osc.connect(v.drive);
    v.shaper = vn(v, c.createWaveShaper()); v.shaper.curve = S.cRasp; v.shaper.oversample = '2x'; v.drive.connect(v.shaper);
    v.am = vg(v, 1); v.shaper.connect(v.am);
    v.lp = vf(v, 'lowpass', 1400, 0.75); v.am.connect(v.lp);
    v.pk1 = vf(v, 'peaking', 165, 0.9); v.pk1.gain.value = 4.5; v.lp.connect(v.pk1);
    v.pk2 = vf(v, 'peaking', 1250, 1.5); v.pk2.gain.value = 3.5; v.pk1.connect(v.pk2);
    v.ex = vg(v, 0.3, v.shift); v.pk2.connect(v.ex);
    v.howl = vo(v, 'sawtooth', 105); v.hBp = vf(v, 'bandpass', 600, 2.4); v.howl.connect(v.hBp); v.hG = vg(v, 0, v.shift); v.hBp.connect(v.hG);
    v.bank = vo(v, 'triangle', 52); v.bankLp = vf(v, 'lowpass', 400, 0.7); v.bank.connect(v.bankLp); v.bankG = vg(v, 0.2, v.shift); v.bankLp.connect(v.bankG);
    v.jit = vnoise(v, S.smooth, 1.4); v.jitP = vg(v, 8); v.jit.connect(v.jitP); v.jitP.connect(v.osc.detune); v.jitP.connect(v.bank.detune); v.jitP.connect(v.howl.detune);
    v.jitA = vg(v, 0.08); v.jit.connect(v.jitA); v.jitA.connect(v.am.gain);
    v.nz = vnoise(v, S.pink, 1);
    v.inBp = vf(v, 'bandpass', 700, 3.2); v.nz.connect(v.inBp); v.inG = vg(v, 0, v.shift); v.inBp.connect(v.inG);
    v.mech = vo(v, 'sine', 600); v.mG = vg(v, 0, v.eng); v.mech.connect(v.mG);
    v.road = vg(v, LV.road, v.cab);
    v.tyBp = vf(v, 'bandpass', 300, 1.1); v.nz.connect(v.tyBp); v.tyG = vg(v, 0, v.road); v.tyBp.connect(v.tyG);
    v.wetHp = vf(v, 'highpass', 2400, 0.6); v.nz.connect(v.wetHp); v.wetG = vg(v, 0, v.road); v.wetHp.connect(v.wetG);
    v.wBp = vf(v, 'bandpass', 700, 0.5); v.nz.connect(v.wBp); v.wG = vg(v, 0, v.road); v.wBp.connect(v.wG);
    vstart(v, now());
    v.gear = 1; v.rpm = 1050; v.thr = 0; v.on = false; v.override = 0; v.popT = 0; v.shiftT = 0; v.cabK = -1;
    return v;
  }
  // a crack from the exhaust: big = a bang (the upshift cut at full load, the first catch), else a crackle pop
  function v12Pop(t, big, k) {
    k = k == null ? 1 : k;
    noise({ t: t, d: big ? 0.06 : rnd(0.018, 0.04), a: 0.0006, v: (big ? 0.55 : rnd(0.14, 0.32)) * k, flt: { type: 'bandpass', f: big ? rnd(900, 1300) : rnd(1100, 2800), q: 0.8 }, verb: 0.15, echo: big ? 0.3 : 0.18 });
    tone({ t: t, f: big ? rnd(85, 105) : rnd(95, 150), f1: 38, d: big ? 0.09 : 0.04, a: 0.0008, v: (big ? 0.55 : 0.2) * k });
  }
  function hyperCabin(v, t) {
    var k = engCabin; if (k === v.cabK) return; v.cabK = k;
    glide(v.cab.frequency, 20000 * Math.pow(1700 / 20000, k), t, 0.08); glide(v.cabPk.gain, 7 * k, t, 0.08);
  }
  function hyper(p) {
    var v = S.voices.hyper, t = now();
    var on = !!p.on && enabled(), thr = clamp(p.throttle, 0, 1), spd = Math.abs(num(p.speed, 0)), rIn = clamp(p.rpm != null ? p.rpm : 800, 300, 9000);
    if (!v) { if (!on && spd < 0.5) return; v = hyperBuild(); }
    v.seen = t;
    if (on || (spd >= 0.5 && enabled())) v.killAt = 0; else if (!v.killAt) v.killAt = t + 1.5;
    glide(v.out.gain, 1, t, 0.05);
    hyperCabin(v, t);
    var sp = Math.min(1, spd / 50), en = enabled() ? 1 : 0;
    glide(v.road.gain, LV.road, t, 0.05);
    glide(v.tyBp.frequency, 170 + spd * 7, t, 0.08); glide(v.tyG.gain, en * sp * 0.2, t, 0.08);
    glide(v.wetHp.frequency, 2000 + spd * 22, t, 0.1); glide(v.wetG.gain, en * Math.min(1, spd / 30) * 0.075, t, 0.1);
    glide(v.wBp.frequency, 480 + spd * 12, t, 0.15); glide(v.wG.gain, en * Math.min(0.36, Math.pow(spd / 75, 2) * 0.3), t, 0.15);
    if (t < v.override) { v.on = on; v.thr = thr; return; }
    // the gearbox
    var g = v.gear, rpm = 9000 * spd / V12G[g - 1], up = 3300 + 5500 * thr, dn = 1500 + 2700 * thr, shifted = 0;
    if (rpm > up && g < 7 && t > v.shiftT + 0.22) { g++; shifted = 1; }
    else if (g > 1 && rpm < dn && 9000 * spd / V12G[g - 2] < up * 0.9 && t > v.shiftT + 0.22) { g--; shifted = -1; }
    rpm = 9000 * spd / V12G[g - 1];
    var floor = 1050 + thr * 2600 * clamp(1 - (spd - 9) / 6, 0, 1);          // idle; off the line the clutch slips at ~3600 until the road catches up
    if (spd < 3 && rIn > 3000) floor = Math.max(floor, 1000 + (rIn - 800) * 1.15);   // the game revs it in place (launch, burnout)
    rpm = clamp(Math.max(rpm, floor), 700, 9400);
    if (!on) {
      if (v.on) { glide(v.osc.frequency, 300 / 120, t, 0.3); glide(v.bank.frequency, 300 / 20, t, 0.3); glide(v.howl.frequency, 30, t, 0.3); }
      v.on = false; glide(v.eng.gain, 0, t, 0.15); return;
    }
    if (!v.on) glide(v.eng.gain, LV.engine * 1.05, t, 0.05);
    v.on = true;
    var tc = shifted ? 0.018 : rpm >= v.rpm ? 0.035 : 0.07, r = rpm / 9000, r2 = r * r, cab = engCabin;
    glide(v.osc.frequency, rpm / 120, t, tc); glide(v.bank.frequency, rpm / 20, t, tc); glide(v.howl.frequency, rpm / 10, t, tc);
    glide(v.drive.gain, 0.8 + thr * 2.3 + r * 1.3, t, 0.05);
    glide(v.jitP.gain, 3 + 18 * (1 - Math.min(1, r * 1.6)) * (0.5 + 0.5 * thr), t, 0.1);
    glide(v.jitA.gain, 0.05 + 0.16 * thr * (1 - r * 0.5) + 0.12 * Math.max(0, 1 - r * 4), t, 0.1);
    glide(v.lp.frequency, 480 + rpm * 0.45 + thr * (500 + rpm * 0.5), t, 0.05);
    glide(v.ex.gain, 0.14 + 0.24 * thr + 0.16 * r, t, 0.04);
    glide(v.bankG.gain, (0.2 + 0.1 * thr) * Math.max(0.15, 1 - r * 1.1), t, 0.05);
    glide(v.bankLp.frequency, 180 + rpm * 0.06, t, 0.05);
    glide(v.hBp.frequency, Math.min(7000, rpm / 10 * 2.5 + 200), t, 0.04);
    glide(v.hG.gain, (thr * r2 * 0.16 + r2 * r * 0.05) * (1 + cab * 0.5), t, 0.05);
    glide(v.inBp.frequency, Math.min(6000, rpm / 10 * 3 + 300), t, 0.04);
    glide(v.inG.gain, thr * (0.03 + 0.13 * Math.pow(r, 1.5)) * (1 + 1.6 * cab), t, 0.05);
    glide(v.mech.frequency, rpm * 0.6, t, tc); glide(v.mG.gain, (0.003 + 0.016 * r2) * (1 + 2 * cab), t, 0.1);
    if (rpm > 9100 && thr > 0.8) glide(v.shift.gain, (Math.floor(t * 18) & 1) ? 0.5 : 1, t, 0.006);
    else if (t > (v.shiftUntil || 0)) glide(v.shift.gain, 1, t, 0.02);
    if (shifted > 0) {               // DCT upshift: the cut, a crack at full load
      v.shift.gain.cancelScheduledValues(t); glide(v.shift.gain, 0.32, t, 0.006); glide(v.shift.gain, 1, t + 0.055, 0.025); v.shiftUntil = t + 0.15;
      if (thr > 0.6 && room()) v12Pop(t + 0.02, Math.random() < 0.6, 0.9);
      gearClunk(t, 0.35);
    } else if (shifted < 0) {        // downshift: the throttle blip and a burble
      holdAt(v.osc.frequency, t); v.osc.frequency.linearRampToValueAtTime(rpm * 1.12 / 120, t + 0.06); v.osc.frequency.setTargetAtTime(rpm / 120, t + 0.07, 0.06);
      if (room()) for (var i = 0; i < 3; i++) v12Pop(t + 0.07 + i * rnd(0.04, 0.08), false, 0.8);
      gearClunk(t, 0.3);
    }
    if (shifted) { v.gear = g; v.shiftT = t; }
    // the overrun crackle: off the throttle from high revs it spits and bangs for a moment, then pops now and then on the way down
    if (v.thr > 0.5 && thr < 0.15 && rpm > 3500 && room()) {
      var n = 5 + ((Math.random() * 7) | 0), tt = t + 0.04;
      for (var k = 0; k < n; k++) { tt += rnd(0.025, 0.11); v12Pop(tt, Math.random() < 0.15, 1 - k * 0.05); }
    } else if (thr < 0.12 && rpm > 3800 && t > v.popT && Math.random() < 0.05 && room()) { v12Pop(t, false, 0.8); v.popT = t + 0.07; }
    v.thr = thr; v.rpm = rpm;
  }
  // the NOX waking up: the fuel pumps prime, a quick high starter, the catch: a bark past 6500 with a bang, settling to a lumpy idle
  // from: the time the stock start began (its starter is already turning): only the catch is replayed, on the stock timing
  function hyperStart(from) {
    var v = S.voices.hyper || hyperBuild(), t = now(), c = S.ctx;
    if (v.killAt) v.killAt = 0;
    var s = from != null ? from + 0.11 : t + 0.3;
    if (from == null) tone({ t: t, f: 920, f1: 980, d: 0.08, hold: 0.25, a: 0.02, v: 0.012 });
    if (from == null) {
    var st = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain(), am = c.createOscillator(), amg = c.createGain();
    st.type = 'sawtooth'; st.frequency.setValueAtTime(115, s); st.frequency.linearRampToValueAtTime(175, s + 0.42);
    lp.type = 'lowpass'; lp.frequency.value = 1700; lp.Q.value = 2;
    am.type = 'square'; am.frequency.setValueAtTime(13, s); am.frequency.linearRampToValueAtTime(21, s + 0.42); amg.gain.value = 0.1;
    g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(0.12, s + 0.03); g.gain.setValueAtTime(0.12, s + 0.42); g.gain.linearRampToValueAtTime(0, s + 0.5);
    am.connect(amg); amg.connect(g.gain); st.connect(lp); lp.connect(g); g.connect(S.gen.dry);
    st.start(s); am.start(s); st.stop(s + 0.55); am.stop(s + 0.55); finish(st, [st, lp, g, am, amg]);
    }
    var tc = Math.max(t + 0.02, s + 0.44), o = v.osc.frequency, b = v.bank.frequency, h = v.howl.frequency;
    [o, b, h, v.eng.gain, v.lp.frequency, v.drive.gain, v.ex.gain, v.shift.gain, v.hG.gain].forEach(function (pp) { holdAt(pp, t); });
    v.eng.gain.linearRampToValueAtTime(0, t + 0.03); v.eng.gain.setValueAtTime(0, tc - 0.01); v.eng.gain.linearRampToValueAtTime(LV.engine * 1.05, tc + 0.02);
    v.shift.gain.linearRampToValueAtTime(1, t + 0.03);
    [[o, 120], [b, 20], [h, 10]].forEach(function (x) { var pp = x[0], dv = x[1]; pp.setValueAtTime(380 / dv, tc); pp.exponentialRampToValueAtTime(6600 / dv, tc + 0.19); pp.setTargetAtTime(1500 / dv, tc + 0.21, 0.16); pp.setTargetAtTime(1080 / dv, tc + 0.9, 0.35); });
    v.lp.frequency.setValueAtTime(900, tc); v.lp.frequency.linearRampToValueAtTime(7000, tc + 0.19); v.lp.frequency.setTargetAtTime(1000, tc + 0.22, 0.25);
    v.drive.gain.setValueAtTime(4, tc); v.drive.gain.setTargetAtTime(1.2, tc + 0.25, 0.3);
    v.ex.gain.setValueAtTime(0.5, tc); v.ex.gain.setTargetAtTime(0.18, tc + 0.25, 0.3);
    v.hG.gain.setValueAtTime(0, tc); v.hG.gain.linearRampToValueAtTime(0.09, tc + 0.19); v.hG.gain.setTargetAtTime(0, tc + 0.22, 0.12);
    v12Pop(tc + 0.2, true); v12Pop(tc + 0.29, false); v12Pop(tc + 0.36, false, 0.7);
    v.override = tc + 1.2; v.on = true; v.seen = tc + 1.2; v.thr = 0; v.rpm = 1080; v.gear = 1;
  }
  // which engine voice engine() drives: null / 'flat12' (stock) or 'hyper' (the NOX). opts.cabin 0..1 = the listener in the cockpit.
  // Switching to 'hyper' right after the stock start (heist.js plays 'engineStart' before the story's onEnterCar) replays the start on it
  function engineVoice(name, opts) {
    var nv = name === 'hyper' ? 'hyper' : null;
    if (opts && opts.cabin != null) engCabin = clamp(opts.cabin, 0, 1);
    if (!ready()) { engVoice = nv; return engVoice || 'flat12'; }
    var t = now();
    if (nv !== engVoice) {
      var old = S.voices[engVoice === 'hyper' ? 'hyper' : 'engine'];
      if (old && !old.dead) { holdAt(old.out.gain, t); vrelease(old, t, 0.03, 0.4); old.override = 0; }
      engVoice = nv;
      if (nv === 'hyper' && t - lastStartT < 0.4 && enabled()) hyperStart(lastStartT);
    }
    var hv = S.voices.hyper; if (hv && !hv.dead) hyperCabin(hv, t);
    return engVoice || 'flat12';
  }

  /* ---------------------------------------------------------------- the news chopper: heli(p), every frame (it fades out on its own when
     not fed; sfx('heliLoop', {...}) holds it until sfx('heliLoop', { level: 0 }) / 'heliStop' / stopAll).
     p: { dist (m), pan (-1..1), vel (closing speed m/s, + = coming closer), level (0..1, default from dist), occl (0..1: under a roof),
     load (0..1: blade slap in hard turns / descents) } or world coordinates { x, y, z, vx, vy, vz } (the listener = Heist's camera).
     Layers: the main rotor's thump (a 4-blade pulse train ~25 Hz), the blade chop (broadband noise gated by the same pulses), the tail
     rotor's buzz, the turbine whine and roar, the gearbox. Distance: 1/r level (a ground bounce keeps it from vanishing), air soaks up
     the highs (the whine goes first, the thump carries), a roof muffles it; doppler shifts every layer. */
  function rotorWave(c) {
    var H = 48, re = new Float32Array(H + 1), im = new Float32Array(H + 1), r = seeded(4242);
    for (var k = 1; k <= H; k++) re[k] = Math.exp(-k / 13) * (0.85 + 0.3 * r()) * (k & 1 ? 1 : 0.8);
    return c.createPeriodicWave(re, im);
  }
  function heliBuild() {
    var v = V('heli'), c = S.ctx;
    if (!S.wRotor) S.wRotor = rotorWave(c);
    if (!S.cChop) { var n = 256, cv = new Float32Array(n); for (var i = 0; i < n; i++) { var x = i / (n - 1) * 2 - 1; cv[i] = x > 0.1 ? Math.pow((x - 0.1) / 0.9, 2.2) : 0; } S.cChop = cv; }
    v.out = vg(v, 0); v.pan = vn(v, mkPan(c, 0)); v.out.connect(v.pan); v.pan.connect(S.contBus);
    v.occ = vf(v, 'lowpass', 20000, 0.6, v.out);
    v.air = vf(v, 'lowpass', 16000, 0.6, v.occ);
    v.rot = vo(v, S.wRotor, 25);
    v.thLp = vf(v, 'lowpass', 240, 0.8); v.rot.connect(v.thLp); v.thG = vg(v, 0.75, v.air); v.thLp.connect(v.thG);
    v.ch = vnoise(v, S.pink, 1); v.chBp = vf(v, 'bandpass', 950, 0.65); v.ch.connect(v.chBp);
    v.chAm = vg(v, 0); v.chBp.connect(v.chAm); v.chG = vg(v, 0.9, v.air); v.chAm.connect(v.chG);
    v.chSh = vn(v, c.createWaveShaper()); v.chSh.curve = S.cChop; v.rot.connect(v.chSh); v.chSh.connect(v.chAm.gain);
    v.tail = vo(v, 'sawtooth', 96); v.tBp = vf(v, 'bandpass', 460, 1.3); v.tail.connect(v.tBp); v.tG = vg(v, 0.07, v.air); v.tBp.connect(v.tG);
    v.tAm = vg(v, 0.25); v.rot.connect(v.tAm); v.tAm.connect(v.tG.gain);
    v.wh1 = vo(v, 'sine', 6150); v.wh2 = vo(v, 'sine', 3075); v.whG = vg(v, 0.006, v.air); v.wh1.connect(v.whG); v.wh2G = vg(v, 0.5, v.whG); v.wh2.connect(v.wh2G);
    v.tn = vnoise(v, S.white, 1); v.tnBp = vf(v, 'bandpass', 3400, 1.6); v.tn.connect(v.tnBp); v.tnG = vg(v, 0.02, v.air); v.tnBp.connect(v.tnG);
    v.rb = vnoise(v, S.brown, 1); v.rbLp = vf(v, 'lowpass', 170, 0.7); v.rb.connect(v.rbLp); v.rbG = vg(v, 0.3, v.air); v.rbLp.connect(v.rbG);
    v.gb = vo(v, 'sine', 1340); v.gbG = vg(v, 0.004, v.air); v.gb.connect(v.gbG);
    vstart(v, now());
    v.held = false; v.lx = null;
    return v;
  }
  // world position -> { dist, pan, vel } against Heist's camera (its velocity from the last call)
  function heliRel(p, v, t) {
    var H = (typeof window !== 'undefined' && window.Heist) || null, cam = H && H.camera; if (!cam || !cam.matrixWorld) return null;
    var e = cam.matrixWorld.elements, cx = e[12], cy = e[13], cz = e[14], dx = num(p.x, 0) - cx, dy = num(p.y, 60) - cy, dz = num(p.z, 0) - cz, d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
    var lvx = 0, lvy = 0, lvz = 0;
    if (v.lx != null && t > v.lt + 0.001) { var dt = t - v.lt; lvx = (cx - v.lx) / dt; lvy = (cy - v.ly) / dt; lvz = (cz - v.lz) / dt; if (Math.abs(lvx) + Math.abs(lvz) > 150) lvx = lvy = lvz = 0; }
    v.lx = cx; v.ly = cy; v.lz = cz; v.lt = t;
    var ux = dx / d, uy = dy / d, uz = dz / d, rl = Math.hypot(e[0], e[1], e[2]) || 1;
    return { dist: d, pan: (ux * e[0] + uy * e[1] + uz * e[2]) / rl, vel: -((num(p.vx, 0) - lvx) * ux + (num(p.vy, 0) - lvy) * uy + (num(p.vz, 0) - lvz) * uz) };
  }
  function heli(p, held) {
    if (!ready()) return;
    if (typeof p === 'number') p = { level: p };
    p = p || {};
    var v = S.voices.heli, t = now();
    var lv0 = p.level != null ? clamp(p.level, 0, 1) : 1;
    if (lv0 < 0.005 || p.on === false) { if (v && !v.dead && !v.killAt) vrelease(v, t, 0.4, 2.5); return; }
    if (!v || v.dead) v = heliBuild();
    v.seen = t; v.killAt = 0; if (held != null) v.held = held;
    var rel = (p.x != null && p.dist == null) ? heliRel(p, v, t) : null;
    var dist = Math.max(4, num(rel ? rel.dist : p.dist, 70)), pan = clamp(rel ? rel.pan : num(p.pan, 0), -1, 1), vel = clamp(rel ? rel.vel : num(p.vel, 0), -120, 120);
    var occl = clamp(p.occl, 0, 1), load = clamp(p.load != null ? p.load : 0.3, 0, 1), en = enabled() ? 1 : 0;
    var g = lv0 * Math.min(1.4, 32 / dist + 0.06) * (1 - 0.45 * occl);
    glide(v.out.gain, en * Math.min(0.8, g * 0.75), t, 0.08);
    glide(v.pan.pan, pan * 0.8, t, 0.08);
    glide(v.air.frequency, 900 + 15000 * Math.exp(-dist / 210), t, 0.15);
    glide(v.occ.frequency, 20000 * Math.pow(0.035, occl), t, 0.2);
    var cents = 1200 * Math.log(343 / (343 - vel)) / Math.LN2, kk = 343 / (343 - vel);
    [v.rot, v.tail, v.wh1, v.wh2, v.gb].forEach(function (o) { glide(o.detune, cents, t, 0.12); });
    [v.ch, v.tn, v.rb].forEach(function (s) { glide(s.playbackRate, kk, t, 0.12); });
    glide(v.chG.gain, 0.55 + 0.9 * load, t, 0.2); glide(v.chBp.frequency, 800 + 500 * load, t, 0.2);
    glide(v.thG.gain, 0.7 + 0.3 * load, t, 0.2);
    glide(v.whG.gain, 0.006 * Math.min(1, 50 / dist), t, 0.2);
  }

  /* ---------------------------------------------------------------- under water: underwater(k, fade) / sfx('underwater', { level })
     Everything heard through the water: two lowpasses on the whole SFX bus (inserted on first use only) and the music pushed into
     muffle() (the larger of the two wins), plus a bed of its own that bypasses them: the pressure rumble, the pool pump through the
     water, the return jets, bubbles (more right after going under; o.bubbles 0..1). k 0 opens it all again (stopAll too). */
  function uwF(k) { return 20000 * Math.pow(0.019, clamp(k, 0, 1)); }
  function uwSet(k, dur, bub) {
    var t = now(), m = S.uw, a = AS();
    if (!m && k < 0.001) { S.uwK = 0; return; }
    if (!m) {
      var c = S.ctx; m = S.uw = { a: c.createBiquadFilter(), b: c.createBiquadFilter(), g: c.createGain(), by: c.createGain() };
      m.a.type = m.b.type = 'lowpass'; m.a.Q.value = 0.6; m.b.Q.value = 0.9; m.a.frequency.value = m.b.frequency.value = 20000;
      S.sfxOut.disconnect(); S.sfxOut.connect(m.a); m.a.connect(m.b); m.b.connect(m.g); m.g.connect(a.sfxBus);
      m.by.gain.value = S.duck ? 0.22 : 1; m.by.connect(a.sfxBus);
      S.pn += 4;
    }
    var was = S.uwK || 0;
    S.uwK = k;
    mufGlide(m.a.frequency, uwF(k), t, dur); mufGlide(m.b.frequency, uwF(k), t, dur);
    holdAt(m.g.gain, t); m.g.gain.linearRampToValueAtTime(1 - 0.3 * k, t + dur);
    mufSet(S.mufK || 0, dur);
    var v = S.voices.uw;
    if (k < 0.02) { if (v && !v.dead && !v.killAt) vrelease(v, t, Math.max(0.05, dur / 3), 2); return; }
    if (!v || v.dead) v = uwBuild();
    v.killAt = 0; v.seen = t; v.k = k; v.bub = bub != null ? clamp(bub, 0, 1) : 0.5;
    if (k > 0.5 && was < 0.5) v.burst = t + 0.8;                // just went under: the air comes off you in a rush of bubbles
    glide(v.out.gain, enabled() ? k : 0, t, Math.max(0.03, dur / 3));
  }
  function uwBuild() {
    var v = V('uw');
    v.out = vg(v, 0, S.uw.by);
    var rb = vnoise(v, S.brown, 0.8), rl = vf(v, 'lowpass', 150, 0.7), rg = vg(v, 0.55, v.out); rb.connect(rl); rl.connect(rg);
    var am = vnoise(v, S.smooth, 0.08), amg = vg(v, 0.25); am.connect(amg); amg.connect(rg.gain);
    var h1 = vo(v, 'sine', 100), h2 = vo(v, 'sine', 150), hg = vg(v, 0.03, v.out), h2g = vg(v, 0.4, hg); h1.connect(hg); h2.connect(h2g);
    var jn = vnoise(v, S.pink, 1), jb = vf(v, 'bandpass', 900, 0.8), jg = vg(v, 0.06, v.out); jn.connect(jb); jb.connect(jg);
    v.bus = vg(v, 1, v.out);
    vstart(v, now());
    v.next = now() + 0.1; v.burst = 0;
    return v;
  }
  function uwEvents(t) {
    var v = S.voices.uw; if (!v || v.dead || v.killAt || !enabled()) return;
    if (v.next < t - 0.5) v.next = t;
    while (v.next < t + 0.1) {
      var b = v.next < v.burst;
      if (room()) {
        zg = true;
        var f = b ? rnd(350, 1300) : rnd(500, 1800);
        drop(v.next, f, (b ? rnd(0.08, 0.16) : rnd(0.02, 0.06)) * v.k, rnd(-0.6, 0.6), v.bus);
        zg = false;
      }
      v.next += b ? rnd(0.02, 0.07) : rnd(0.15, 0.9) / (0.3 + v.bub);
    }
  }
  function underwater(k, fade, bub) { if (ready()) uwSet(clamp(k, 0, 1), clamp(fade != null ? fade : 0.15, 0.01, 8), bub); }

  /* ---------------------------------------------------------------- the jet: jet(p) every frame, or the jetSpool / jetTakeoff programs
     p: { thrust (0 off, 0.25 idle .. 1 take-off power), speed (m/s), ground (wheels on the runway), inside (0..1: in the cabin),
     dist (m; 0 = right by it), pan, vel (closing m/s: doppler), level }. A program (the one-shots) drives thrust / speed / ground on
     its own; per-frame calls with only the listener keys (inside / dist / pan / vel) keep it running and just move you around it
     (an exterior shot, a cut to the cabin); a call with thrust or speed takes over from the program. Layers: the fan's buzz-saw tones
     (shaft orders, only near full power), the fan whine (blade pass) and the HP compressor whine, the exhaust roar with its crackle
     from behind, the runway rumble and the nose gear over the centreline lights, the slipstream hiss and the A/C packs in the cabin. */
  function fanWave(c) {
    var H = 40, re = new Float32Array(H + 1), im = new Float32Array(H + 1), r = seeded(7070);
    for (var k = 1; k <= H; k++) im[k] = (0.3 + r() * 0.9) / Math.pow(k, 0.55);
    return c.createPeriodicWave(re, im);
  }
  function jetBuild() {
    var v = V('jet'), c = S.ctx;
    if (!S.wFan) S.wFan = fanWave(c);
    if (!S.cSpike) { var n = 256, cv = new Float32Array(n); for (var i = 0; i < n; i++) { var x = i / (n - 1) * 2 - 1; cv[i] = x > 0.22 ? Math.pow((x - 0.22) / 0.78, 1.4) * 2.2 : 0; } S.cSpike = cv; }
    v.out = vg(v, 0); v.pan = vn(v, mkPan(c, 0)); v.out.connect(v.pan); v.pan.connect(S.contBus);
    v.cabPk = vf(v, 'peaking', 120, 1, v.out); v.cabPk.gain.value = 0;
    v.air = vf(v, 'lowpass', 18000, 0.6, v.cabPk);
    v.mix = vg(v, 1, v.air);
    v.fan = vo(v, S.wFan, 60); v.fanBp = vf(v, 'bandpass', 900, 0.7); v.fan.connect(v.fanBp); v.fanG = vg(v, 0, v.mix); v.fanBp.connect(v.fanG);
    v.bpf = vo(v, 'triangle', 1300); v.bpfG = vg(v, 0, v.mix); v.bpf.connect(v.bpfG);
    v.hp = vo(v, 'sine', 6000); v.hpG = vg(v, 0, v.mix); v.hp.connect(v.hpG);
    v.nz = vnoise(v, S.pink, 1);
    v.roarLp = vf(v, 'lowpass', 900, 0.7); v.nz.connect(v.roarLp); v.roarPk = vf(v, 'peaking', 330, 0.8); v.roarPk.gain.value = 6; v.roarLp.connect(v.roarPk);
    v.roarG = vg(v, 0, v.mix); v.roarPk.connect(v.roarG);
    v.wn = vnoise(v, S.white, 1); v.crBp = vf(v, 'bandpass', 1400, 0.6); v.wn.connect(v.crBp); v.crAm = vg(v, 0); v.crBp.connect(v.crAm); v.crG = vg(v, 0, v.mix); v.crAm.connect(v.crG);
    v.crM = vnoise(v, S.smooth, 22); v.crSh = vn(v, c.createWaveShaper()); v.crSh.curve = S.cSpike; v.crM.connect(v.crSh); v.crSh.connect(v.crAm.gain);
    v.rb = vnoise(v, S.brown, 1); v.rumLp = vf(v, 'lowpass', 140, 0.8); v.rb.connect(v.rumLp); v.rumG = vg(v, 0, v.out); v.rumLp.connect(v.rumG);
    v.flBp = vf(v, 'bandpass', 1500, 0.55); v.nz.connect(v.flBp); v.flG = vg(v, 0, v.out); v.flBp.connect(v.flG);
    v.acHp = vf(v, 'highpass', 400, 0.6); v.nz.connect(v.acHp); v.acG = vg(v, 0, v.out); v.acHp.connect(v.acG);
    v.thIn = vg(v, 1, v.out);
    vstart(v, now());
    v.th = 0; v.spd = 0; v.gnd = true; v.inside = 0; v.dist = 0; v.panV = 0; v.vel = 0; v.lv = 1; v.prog = null; v.held = false; v.thump = 0; v.gearUp = false;
    return v;
  }
  function jetApply(v, t, tc) {
    var en = enabled() ? 1 : 0, k = v.th, ins = v.inside, s = v.spd, d = v.dist, kk = 343 / (343 - clamp(v.vel, -150, 150)), cents = 1200 * Math.log(kk) / Math.LN2;
    var g = v.lv * (d > 0.5 ? Math.min(1, 45 / Math.max(12, d) + 0.03) : 1);
    glide(v.out.gain, en * g * (1 - 0.25 * ins), t, tc);
    glide(v.pan.pan, clamp(v.panV, -1, 1) * 0.8 * (1 - ins), t, tc);
    var airF = Math.min(18000 * Math.pow(950 / 18000, ins), d > 0.5 ? 900 + 17000 * Math.exp(-d / 260) : 18000);
    glide(v.air.frequency, airF, t, tc); glide(v.cabPk.gain, 6 * ins, t, tc);
    var n1 = 20 + 150 * k, on = k > 0.02 ? 1 : 0;
    glide(v.fan.frequency, n1, t, tc); glide(v.fanBp.frequency, 500 + 1600 * k, t, tc);
    glide(v.fanG.gain, on * Math.max(0, k - 0.55) * 0.35, t, tc);
    glide(v.bpf.frequency, n1 * 22, t, tc); glide(v.bpfG.gain, on * (0.008 + 0.02 * k) * (1 + 3 * ins), t, tc);
    glide(v.hp.frequency, 3600 + 5600 * Math.pow(k, 0.7), t, tc); glide(v.hpG.gain, on * (0.004 + 0.006 * k) * (1 - 0.6 * ins), t, tc);
    glide(v.roarG.gain, on * (0.05 + 0.75 * Math.pow(k, 2.2)), t, tc); glide(v.roarLp.frequency, 600 + 2200 * k, t, tc);
    glide(v.crG.gain, on * Math.max(0, k - 0.6) * 1.1 * (1 - ins) * Math.min(1, d / 30 + 0.3), t, tc);
    [v.fan, v.bpf, v.hp].forEach(function (o) { glide(o.detune, cents, t, tc); });
    [v.nz, v.wn].forEach(function (sx) { glide(sx.playbackRate, kk, t, tc); });
    var rum = v.gnd ? Math.min(1, s / 45) : 0;
    glide(v.rumG.gain, en * rum * (0.25 + 0.35 * ins), t, 0.15);
    glide(v.flG.gain, en * ins * Math.min(0.12, Math.pow(s / 90, 2) * 0.12), t, 0.3); glide(v.flBp.frequency, 900 + s * 12, t, 0.3);
    glide(v.acG.gain, en * ins * 0.014, t, 0.5);
  }
  // the program: [[at, thrust, speed, ground], ...] (times from t0); between keys thrust and speed move linearly
  function jetProgram(v, t) {
    var P = v.prog; if (!P) return;
    var x = t - P.t0, K = P.keys, i = 0;
    while (i < K.length - 1 && K[i + 1][0] <= x) i++;
    var a = K[i], b = K[Math.min(K.length - 1, i + 1)], u = b[0] > a[0] ? clamp((x - a[0]) / (b[0] - a[0]), 0, 1) : 1;
    v.th = a[1] + (b[1] - a[1]) * u; v.spd = a[2] + (b[2] - a[2]) * u; v.gnd = a[3];
    if (P.gearAt && x >= P.gearAt && !v.gearUp) { v.gearUp = true; jetGear(t, v.inside); }
    if (x > P.end) { v.prog = null; if (!v.held) { v.th = 0; } }
  }
  function jetGear(t, ins) {     // the gear coming up: the unlock clunk, the hydraulic pumps, the doors, the uplock
    var k = 0.5 + 0.8 * ins;
    tone({ t: t, f: 95, f1: 55, d: 0.12, a: 0.002, v: 0.35 * k });
    noise({ t: t, d: 0.05, a: 0.001, v: 0.12 * k, flt: { type: 'bandpass', f: 900, q: 1.5 } });
    tone({ t: t + 0.1, type: 'sawtooth', f: 360, f1: 430, sweep: 2, d: 0.4, hold: 1.4, a: 0.2, v: 0.02 * k, flt: { type: 'bandpass', f: 800, q: 2 } });
    tone({ t: t + 2.1, f: 80, f1: 45, d: 0.16, a: 0.002, v: 0.45 * k }); noise({ t: t + 2.1, d: 0.06, a: 0.001, v: 0.14 * k, flt: { type: 'bandpass', f: 1200, q: 1.5 } });
  }
  function jetThumps(v, t) {
    if (!v.gnd || v.spd < 3 || v.th < 0.02 || !enabled()) { v.thump = 0; return; }
    if (!v.thump || v.thump < t - 0.5) v.thump = t + 0.05;
    while (v.thump < t + 0.1) {
      var k = Math.min(1, v.spd / 50) * (0.35 + 0.65 * v.inside) * (v.dist > 30 ? 0.3 : 1);
      if (room()) { zg = true; tone({ t: v.thump, f: 68, f1: 44, d: 0.07, a: 0.002, v: 0.4 * k, dest: v.thIn }); noise({ t: v.thump, d: 0.03, a: 0.001, v: 0.1 * k, flt: { type: 'lowpass', f: 500 }, dest: v.thIn }); zg = false; }
      v.thump += 15 / Math.max(3, v.spd);                 // a centreline light every 15 m
    }
  }
  function jet(p) {
    if (!ready()) return;
    p = p || {};
    var v = S.voices.jet, t = now();
    if (p.on === false || (p.thrust != null && +p.thrust <= 0.001 && !(v && v.prog))) { if (v && !v.dead && !v.killAt) { v.th = 0; v.prog = null; v.held = false; vrelease(v, t, 0.6, 4); } return; }
    if (!v || v.dead) v = jetBuild();
    v.seen = t; v.killAt = 0;
    if (p.thrust != null) { v.prog = null; v.th = clamp(p.thrust, 0, 1); }
    if (p.speed != null) { v.prog = null; v.spd = Math.max(0, num(p.speed, 0)); }
    if (p.ground != null) v.gnd = !!p.ground;
    if (p.inside != null) v.inside = clamp(p.inside, 0, 1);
    if (p.dist != null) v.dist = Math.max(0, num(p.dist, 0));
    if (p.pan != null) v.panV = clamp(p.pan, -1, 1);
    if (p.vel != null) v.vel = num(p.vel, 0);
    if (p.level != null) v.lv = clamp(p.level, 0, 1.5);
    jetApply(v, t, 0.08);
  }
  function jetStartProg(o, keys, end, gearAt) {
    var v = S.voices.jet; if (!v || v.dead) v = jetBuild();
    var t = now();
    v.killAt = 0; v.seen = t; v.held = true; v.gearUp = false;
    if (o.inside != null) v.inside = clamp(o.inside, 0, 1);
    if (o.dist != null) v.dist = Math.max(0, num(o.dist, 0));
    if (o.pan != null) v.panV = clamp(o.pan, -1, 1);
    v.prog = { t0: t, keys: keys, end: end, gearAt: gearAt || 0 };
    v.holdUntil = t + end + clamp(o.hold != null ? o.hold : 25, 0, 600);
    return v;
  }
  // the engines coming to life on the apron: the air starter's rising whine, light-off ("whoomp"), N1 winding up to idle (o.duration)
  SFX.jetSpool = function (t, o, I, p, vol) {
    var d = clamp(o.duration || 7, 3, 20), v = jetStartProg(o, [[0, 0, 0, true], [d * 0.32, 0.02, 0, true], [d * 0.38, 0.12, 0, true], [d * 0.9, 0.25, 0, true], [d, 0.25, 0, true]], d, 0), ins = v.inside;
    var k = (1 - 0.5 * ins) * vol;
    tone({ t: t, type: 'triangle', f: 240, f1: 2600, sweep: d * 0.7, d: d * 0.4, hold: d * 0.3, a: d * 0.3, v: 0.03 * k, flt: { type: 'lowpass', f: 9000 * Math.pow(0.12, ins) }, pan: p });
    tone({ t: t, f: 480, f1: 5200, sweep: d * 0.7, d: d * 0.4, hold: d * 0.3, a: d * 0.3, v: 0.008 * k, pan: p });
    noise({ t: t, d: d * 0.3, hold: d * 0.2, a: d * 0.3, v: 0.05 * k, flt: { type: 'bandpass', f: 1800, f1: 4200, q: 1.4, dur: d * 0.6 }, pan: p });
    var lo = t + d * 0.34;
    noise({ t: lo, buf: S.brown, d: 0.7, a: 0.03, v: 0.4 * vol, flt: { type: 'lowpass', f: 600, f1: 150, dur: 0.6 }, pan: p, verb: 0.2 });
    tone({ t: lo, f: 64, f1: 34, d: 0.6, a: 0.01, v: 0.45 * vol, pan: p });
  };
  // the take-off: spool to take-off power on the brakes, release, the roll with the runway lights thumping faster and faster,
  // rotate, the rumble stops, the gear comes up, the climb (o.duration ~16 s; o.inside / dist / pan; the jet holds the climb after)
  SFX.jetTakeoff = function (t, o, I, p, vol) {
    var d = clamp(o.duration || 16, 8, 40), r = d / 16;
    var v = jetStartProg(o, [[0, 0.28, 0, true], [2.4 * r, 1, 0, true], [3 * r, 1, 0.5, true], [6 * r, 1, 18, true], [9 * r, 1, 42, true], [11.4 * r, 1, 66, true], [11.6 * r, 1, 68, false], [d, 0.92, 88, false]], d, 13 * r);
    var k = (1 - 0.4 * v.inside) * vol;
    tone({ t: t + 3 * r, f: 120, f1: 70, d: 0.1, a: 0.002, v: 0.3 * k });                                                      // the brakes let go
    noise({ t: t + 3 * r, d: 0.05, a: 0.001, v: 0.06 * k, flt: { type: 'bandpass', f: 700, q: 1.5 } });
    tone({ t: t + 11.5 * r, f: 90, f1: 50, d: 0.25, a: 0.01, v: 0.25 * k * (0.4 + v.inside) });                                  // the nose wheel leaves (a last thud)
    if (v.inside > 0.3) creak(t + 11.8 * r, 0.8, 320, 0.05 * vol, 0, { r0: 22, r1: 16, verb: 0.05 });                             // the cabin flexes as it rotates
  };
  function jetTick(t) {
    var v = S.voices.jet; if (!v || v.dead || v.killAt) return;
    jetProgram(v, t);
    if (v.held && !v.prog && v.holdUntil && t > v.holdUntil) { v.held = false; vrelease(v, t, 2, 7); return; }
    jetApply(v, t, 0.06);
    jetThumps(v, t);
  }


  /* ---------------------------------------------------------------- mission 3 scene beds: ambience(level, { beach, apartment, sea, airfield })
     A voice of its own ('bed3'), one layer per place, built when first asked for. A call with any of the four keys sets all four (a key
     left out = 0; all 0 lets the voice go). The beach lies along the city, so it plays over the city bed and survives the engine's
     plain ambience() calls; the apartment, the night sea at the villa and the airfield are scenes of their own: they let the city bed
     go, and a plain ambience(level > 0) (the city is back) lets them go. While muted the bed holds at zero (no events).
     beach: the surf (a swell building, the break, the wash fizzing back), gulls, the crowd on the sand and the café, a volleyball,
     palms in the breeze. apartment: the street below through the window, the AC, a car or a scooter going by, swifts at sunset, a bus.
     sea: the night surf booming against the rocks below the cliff, the wind, crickets, a far boat. airfield: wind across the apron, a
     halyard ringing on the flagpole, the ground power unit, a far APU whine, crickets in the grass, a far take-off, a walkie-talkie. */
  var B3K = ['beach', 'apartment', 'sea', 'airfield'];
  function bed3Has(o) { return !!o && (o.beach != null || o.apartment != null || o.sea != null || o.airfield != null); }
  function bed3(level, opts) {
    var L = clamp(level, 0, 1), t = now(), v = S.voices.bed3, want = {}, any = false, own = false, i;
    for (i = 0; i < 4; i++) { var k = B3K[i]; want[k] = clamp(opts[k], 0, 1) * L * BED3G[k]; if (want[k] > 0.01) { any = true; if (k !== 'beach') own = true; } }
    if (!any) { if (v && !v.dead && !v.killAt) { vrelease(v, t, 0.6, 3); v.lv = {}; } return; }
    if (own) { var a = S.voices.amb; if (a && !a.killAt) { vrelease(a, t, 0.6, 3); a.level = 0; } }
    sceneOff(t);
    if (!v || v.dead) v = bed3Build();
    v.killAt = 0; v.seen = t;
    var i0 = v.srcs.length;
    for (i = 0; i < 4; i++) { var n = B3K[i]; if (want[n] > 0.01 && !v.L[n]) BED3[n](v); }
    for (i = i0; i < v.srcs.length; i++) v.srcs[i].start(t, v.srcs[i]._off || 0);
    if ((want.sea > 0.01 || want.airfield > 0.01) && !v.cG) cricketsBuild(v, t);
    for (i = 0; i < 4; i++) { var m = B3K[i]; if (v.L[m]) glide(v.L[m].gain, want[m], t, 0.6); }
    if (v.cG) glide(v.cG.gain, Math.max(want.sea * 0.07, want.airfield * 0.05), t, 0.6);
    v.lv = want;
    v.audible = enabled(); glide(v.out.gain, v.audible ? 1 : 0, t, 0.3);
  }
  // the engine's plain city call: the city is back -> the apartment / sea / airfield go, the beach stays
  function bed3City(t) {
    var v = S.voices.bed3; if (!v || v.dead || v.killAt || !v.lv) return;
    var keep = v.lv.beach || 0;
    if (keep < 0.01) { vrelease(v, t, 0.6, 3); v.lv = {}; return; }
    ['apartment', 'sea', 'airfield'].forEach(function (k) { if (v.L[k]) glide(v.L[k].gain, 0, t, 0.6); v.lv[k] = 0; });
    if (v.cG) glide(v.cG.gain, 0, t, 0.6);
  }
  var BED3G = { beach: 0.6, apartment: 0.5, sea: 0.55, airfield: 1 };   // each place's level at ambience(1, { place: 1 })
  function bed3Build() {
    var v = V('bed3');
    v.out = vg(v, 0, S.contBus);
    v.ev = vg(v, 1, v.out);
    v.L = {}; v.lv = {};
    return v;
  }
  var BED3 = {
    beach: function (v) {
      var L = v.L.beach = vg(v, 0, v.out), c = S.ctx;
      var sb = vnoise(v, S.brown, 0.9), sl = vf(v, 'lowpass', 420, 0.5), sg = vg(v, 0.2, L); sb.connect(sl); sl.connect(sg);   // the sea's steady wash
      var sm = vnoise(v, S.smooth, 0.04), smg = vg(v, 0.12); sm.connect(smg); smg.connect(sg.gain);
      var sp = vnoise(v, S.pink, 1);
      v.swLp = vf(v, 'lowpass', 300, 0.6); sp.connect(v.swLp); v.swG = vg(v, 0, L); v.swLp.connect(v.swG);                      // the swell building
      v.brBp = vf(v, 'bandpass', 1100, 0.6); sp.connect(v.brBp); v.brG = vg(v, 0, L); v.brBp.connect(v.brG);                     // the break
      var wn = vnoise(v, S.white, 1), wh = vf(v, 'highpass', 2600, 0.6); wn.connect(wh); v.waAm = vg(v, 0); wh.connect(v.waAm);   // the wash fizzing back
      v.waG = vg(v, 0, L); v.waAm.connect(v.waG);
      if (!S.cSpike) { var n = 256, cv = new Float32Array(n); for (var i = 0; i < n; i++) { var x = i / (n - 1) * 2 - 1; cv[i] = x > 0.22 ? Math.pow((x - 0.22) / 0.78, 1.4) * 2.2 : 0; } S.cSpike = cv; }
      var wm = vnoise(v, S.smooth, 30), ws = vn(v, c.createWaveShaper()); ws.curve = S.cSpike; wm.connect(ws); ws.connect(v.waAm.gain);
      var cn = vnoise(v, S.pink, 1), c1 = vf(v, 'bandpass', 480, 1.1), c2 = vf(v, 'bandpass', 1400, 1.5), ca = vg(v, 0.045, L), c2g = vg(v, 0.6, ca);   // the crowd
      cn.connect(c1); cn.connect(c2); c1.connect(ca); c2.connect(c2g);
      var cm = vnoise(v, S.smooth, 0.25), cmg = vg(v, 0.02); cm.connect(cmg); cmg.connect(ca.gain);
      var pa = vf(v, 'highpass', 3800, 0.5), pg = vg(v, 0.012, L); sp.connect(pa); pa.connect(pg);                                // palms in the breeze
      var pm = vnoise(v, S.smooth, 0.07), pmg = vg(v, 0.01); pm.connect(pmg); pmg.connect(pg.gain);
      v.wave = -1e9; v.gull = v.ball = v.kid = -1e9;
    },
    apartment: function (v) {
      var L = v.L.apartment = vg(v, 0, v.out);
      var st = vnoise(v, S.brown, 1), sl = vf(v, 'lowpass', 320, 0.6), sg = vg(v, 0.3, L); st.connect(sl); sl.connect(sg);        // the street, four floors down
      var sm = vnoise(v, S.smooth, 0.06), smg = vg(v, 0.1); sm.connect(smg); smg.connect(sg.gain);
      var an = vnoise(v, S.pink, 1), ab = vf(v, 'bandpass', 360, 0.7), ag = vg(v, 0.05, L); an.connect(ab); ab.connect(ag);         // the AC's fan
      var ah = vf(v, 'highpass', 1800, 0.6), ahg = vg(v, 0.008, L); an.connect(ah); ah.connect(ahg);
      var h1 = vo(v, 'sine', 100), h2 = vo(v, 'sine', 300), hg = vg(v, 0.004, L), h2g = vg(v, 0.3, hg); h1.connect(hg); h2.connect(h2g);
      v.aCar = v.aSwift = v.aHorn = -1e9;
    },
    sea: function (v) {
      var L = v.L.sea = vg(v, 0, v.out);
      var sb = vnoise(v, S.brown, 0.7), sl = vf(v, 'lowpass', 260, 0.6), sg = vg(v, 0.35, L); sb.connect(sl); sl.connect(sg);
      var sp = vnoise(v, S.pink, 0.9);
      v.sBoomLp = vf(v, 'lowpass', 240, 0.7); sb.connect(v.sBoomLp); v.sBoom = vg(v, 0, L); v.sBoomLp.connect(v.sBoom);
      v.sWashBp = vf(v, 'bandpass', 700, 0.5); sp.connect(v.sWashBp); v.sWash = vg(v, 0, L); v.sWashBp.connect(v.sWash);
      var wb = vf(v, 'bandpass', 560, 0.6), wg = vg(v, 0.05, L); sp.connect(wb); wb.connect(wg);                                   // the wind
      var wm = vnoise(v, S.smooth, 0.05), wmg = vg(v, 0.04), wmf = vg(v, 240); wm.connect(wmg); wmg.connect(wg.gain); wm.connect(wmf); wmf.connect(wb.frequency);
      var ws = vf(v, 'bandpass', 1150, 16), wsg = vg(v, 0.012, L); sp.connect(ws); ws.connect(wsg); wm.connect(wmf);                // the wind finding an edge
      var wsf = vg(v, 160); wm.connect(wsf); wsf.connect(ws.frequency);
      v.sWave = -1e9; v.sBird = v.sBoat = -1e9;
    },
    airfield: function (v) {
      var L = v.L.airfield = vg(v, 0, v.out);
      var wn = vnoise(v, S.pink, 1), wl = vf(v, 'lowpass', 1100, 0.5), wg = vg(v, 0.09, L); wn.connect(wl); wl.connect(wg);       // wind over the apron
      var wm = vnoise(v, S.smooth, 0.07), wmg = vg(v, 0.07); wm.connect(wmg); wmg.connect(wg.gain);
      var hh = vf(v, 'highpass', 3600, 0.6), hg = vg(v, 0.012, L); wn.connect(hh); hh.connect(hg); wm.connect(wmg);
      var gp = vo(v, 'sawtooth', 25), gl = vf(v, 'lowpass', 170, 0.9), gg = vg(v, 0.035, L); gp.connect(gl); gl.connect(gg);        // the GPU's diesel
      var gj = vnoise(v, S.smooth, 3), gjg = vg(v, 30); gj.connect(gjg); gjg.connect(gp.detune);
      var ap = vo(v, 'sine', 1130), ap2 = vo(v, 'sine', 2265), apg = vg(v, 0.0035, L), ap2g = vg(v, 0.5, apg); ap.connect(apg); ap2.connect(ap2g);   // an APU far off
      v.fHal = v.fJet = v.fRadio = v.fBeep = -1e9; v.gust = 0;
    }
  };
  function gullCall(t, p, k, dest) {    // a herring gull: "kyow" x n, rough, bright
    var n = 1 + ((Math.random() * 4) | 0), f0 = rnd(680, 900);
    for (var i = 0; i < n; i++) {
      var x = t + i * rnd(0.24, 0.34), syl = [[0, rnd(0.16, 0.24), 0.75, 1.0, 1, 0.3]];
      vox(x, { f0: f0 * rnd(0.97, 1.03), syl: syl, form: [[1800, 2, 10], [2900, 3, 8], [4200, 4, 4]], form2: [[1500], [2600], [4000]], tilt: 6000, rough: 70, roughRate: 30, atk: 0.008, v: 0.035 * k, pan: p, dest: dest, verb: 0.2 });
    }
  }
  function bed3Events(t) {
    var v = S.voices.bed3; if (!v || v.dead || v.killAt) return;
    var on = enabled();
    if (on !== v.audible) { v.audible = on; glide(v.out.gain, on ? 1 : 0, t, 0.3); }
    if (!on || !v.lv) return;
    zg = true;
    try {
      var B = v.lv.beach || 0, A = v.lv.apartment || 0, Se = v.lv.sea || 0, F = v.lv.airfield || 0, d = v.ev, p, i;
      if (B > 0.01 && v.swG) {
        if (v.wave < t - 12) v.wave = t + 0.5;
        if (t >= v.wave - 0.1) {           // one wave: the swell rises, breaks, washes up the sand and fizzes back
          var s = rnd(0.55, 1), w = Math.max(t, v.wave), br = w + rnd(1.6, 2.4);
          v.swG.gain.setTargetAtTime(0.3 * s, w, 0.7); v.swLp.frequency.setTargetAtTime(900, w, 0.9);
          v.swG.gain.setTargetAtTime(0, br, 0.5); v.swLp.frequency.setTargetAtTime(320, br + 0.3, 1);
          v.brG.gain.setTargetAtTime(0.75 * s, br, 0.05); v.brG.gain.setTargetAtTime(0, br + 0.22, 0.75);
          v.brBp.frequency.setTargetAtTime(1300, br, 0.02); v.brBp.frequency.setTargetAtTime(480, br + 0.1, 0.8);
          v.waG.gain.setTargetAtTime(0.24 * s, br + 0.3, 0.3); v.waG.gain.setTargetAtTime(0, br + 1, 1.3);
          v.wave = w + rnd(5.5, 10);
        }
        if (v.gull < t - 20) v.gull = t + rnd(2, 6);
        if (t >= v.gull) { if (room()) gullCall(t, rnd(-0.9, 0.9), B, d); v.gull = t + rnd(5, 15) / Math.max(0.4, B); }
        if (v.ball < t - 30) v.ball = t + rnd(4, 10);
        if (t >= v.ball) {                 // the volleyball game down the beach: set, spike, someone laughs
          if (room()) { p = rnd(-0.6, 0.6); for (i = 0; i < 2; i++) { var x = t + i * rnd(0.9, 1.3); tone({ t: x, f: rnd(330, 420), f1: 260, d: 0.06, a: 0.001, v: 0.06 * B, pan: p, dest: d, verb: 0.15 }); noise({ t: x, d: 0.02, a: 0.0006, v: 0.05 * B, flt: { type: 'bandpass', f: 1500, q: 1.5 }, pan: p, dest: d }); } if (Math.random() < 0.5) laugh(t + 2.6, rnd(220, 300), 3 + ((Math.random() * 3) | 0), 0.06 * B, p, d); }
          v.ball = t + rnd(9, 20);
        }
        if (v.kid < t - 30) v.kid = t + rnd(6, 14);
        if (t >= v.kid) { if (room()) laugh(t, rnd(300, 380), 3 + ((Math.random() * 4) | 0), 0.05 * B, rnd(-0.8, 0.8), d); v.kid = t + rnd(10, 24); }
      }
      if (A > 0.01) {
        if (v.aCar < t - 30) v.aCar = t + rnd(2, 6);
        if (t >= v.aCar) {                 // a car (or a scooter) going by below the window
          if (room()) {
            var dir = Math.random() < 0.5 ? 1 : -1, pn = sweepPan(t, 4.5, -0.7 * dir, 0.7 * dir) || d;
            if (Math.random() < 0.65) { noise({ t: t, buf: S.pink, d: 2, a: 2, v: 0.09 * A, flt: { type: 'bandpass', f: 380, f1: 800, q: 0.7, dur: 2 }, flt2: { type: 'lowpass', f: 1600 }, dest: pn }); tone({ t: t + 0.5, f: rnd(70, 90), f1: rnd(55, 65), d: 2, a: 1.5, v: 0.04 * A, flt: { type: 'lowpass', f: 260 }, dest: pn }); }
            else { var f = rnd(95, 120); tone({ t: t, type: 'sawtooth', f: f, f1: f * 1.45, sweep: 2.2, d: 1.8, hold: 0.4, a: 1.6, v: 0.025 * A, flt: { type: 'bandpass', f: 700, q: 1.5 }, dest: pn }); noise({ t: t, d: 1.8, hold: 0.4, a: 1.6, v: 0.03 * A, flt: { type: 'bandpass', f: 1600, q: 1 }, dest: pn }); }
          }
          v.aCar = t + rnd(4, 11);
        }
        if (v.aSwift < t - 30) v.aSwift = t + rnd(3, 9);
        if (t >= v.aSwift) {               // swifts screaming past at sunset
          if (room()) { p = rnd(-0.9, 0.9); var m = 2 + ((Math.random() * 4) | 0); for (i = 0; i < m; i++) wob({ t: t + i * rnd(0.12, 0.3), type: 'sawtooth', f: rnd(3600, 4600), f1: rnd(3000, 3600), sweep: 0.3, d: 0.28, a: 0.03, v: 0.006 * A, lfo: rnd(28, 40), depth: 180, flt: { type: 'bandpass', f: 4200, q: 2 }, pan: clamp(p + i * 0.15, -1, 1), dest: d }); }
          v.aSwift = t + rnd(6, 16);
        }
        if (v.aHorn < t - 40) v.aHorn = t + rnd(8, 20);
        if (t >= v.aHorn) {                // a horn, or a bus's air brakes sighing at the stop
          if (room()) { p = rnd(-0.8, 0.8); if (Math.random() < 0.6) { var hf = rnd(330, 440); tone({ t: t, wave: S.wSoft, f: hf, d: 0.2, hold: 0.18, a: 0.02, v: 0.03 * A, flt: { type: 'lowpass', f: 1100 }, pan: p, dest: d, verb: 0.6 }); tone({ t: t, wave: S.wSoft, f: hf * 1.26, d: 0.2, hold: 0.18, a: 0.02, v: 0.02 * A, flt: { type: 'lowpass', f: 1100 }, pan: p, dest: d }); }
            else noise({ t: t, d: 0.6, a: 0.02, v: 0.04 * A, flt: { type: 'highpass', f: 2500 }, flt2: { type: 'lowpass', f: 6000 }, pan: p, dest: d }); }
          v.aHorn = t + rnd(12, 30);
        }
      }
      if (Se > 0.01 && v.sBoom) {
        if (v.sWave < t - 15) v.sWave = t + 0.5;
        if (t >= v.sWave - 0.1) {          // a swell booming into the rocks below, the water draining off them
          var sz = rnd(0.5, 1), h = Math.max(t, v.sWave);
          v.sBoom.gain.setTargetAtTime(0.5 * sz, h, 0.12); v.sBoom.gain.setTargetAtTime(0, h + 0.4, 1.2);
          v.sWash.gain.setTargetAtTime(0.1 * sz, h + 0.2, 0.3); v.sWash.gain.setTargetAtTime(0, h + 1.2, 1.8);
          v.sWashBp.frequency.setTargetAtTime(900, h, 0.1); v.sWashBp.frequency.setTargetAtTime(400, h + 0.5, 2);
          v.sWave = h + rnd(8, 14);
        }
        if (v.sBird < t - 40) v.sBird = t + rnd(6, 15);
        if (t >= v.sBird) {                // a scops owl's soft "tyoo" (sometimes a far boat's horn instead)
          if (room()) { p = rnd(-0.9, 0.9); if (Math.random() < 0.75) { for (i = 0; i < 3; i++) tone({ t: t + i * 2.4, f: 1180, f1: 1120, d: 0.16, a: 0.02, v: 0.02 * Se, flt: { type: 'lowpass', f: 2000 }, pan: p, dest: d, verb: 0.5 }); }
            else tone({ t: t, wave: S.wSoft, f: 110, d: 1.2, hold: 1.5, a: 0.3, v: 0.03 * Se, flt: { type: 'lowpass', f: 500 }, pan: p, dest: d, verb: 1 }); }
          v.sBird = t + rnd(14, 30);
        }
      }
      if (F > 0.01) {
        if (v.fHal < t - 20) v.fHal = t + rnd(1, 4);
        if (t >= v.fHal) {                 // the halyard slapping the flagpole in the gusts
          if (room()) { p = rnd(-0.5, 0.5); var nn = 1 + ((Math.random() * 3) | 0); for (i = 0; i < nn; i++) bell(t + i * rnd(0.15, 0.4), rnd(1850, 2150), [[1, 1, 1], [2.71, 0.4, 0.5], [5.2, 0.15, 0.3]], 0.6, 0.012 * F, { pan: p, dest: d, verb: 0.3 }); }
          v.fHal = t + rnd(2, 7);
        }
        if (v.fBeep < t - 60) v.fBeep = t + rnd(10, 20);
        if (t >= v.fBeep) {                // the fuel truck backing up across the apron (or a crew radio crackling)
          if (room()) { p = rnd(-0.8, 0.8); if (Math.random() < 0.5) { for (i = 0; i < 5; i++) tone({ t: t + i * 0.9, type: 'square', f: 1040, d: 0.02, hold: 0.45, a: 0.005, v: 0.006 * F, flt: { type: 'lowpass', f: 2500 }, pan: p, dest: d, verb: 0.6 }); }
            else { var rd = chainIn(t, 1.6, [['highpass', 500, 0.8], ['lowpass', 2800, 1]], S.cHard, 0.3, 0, 0.12 * F); noise({ t: t, d: 0.06, a: 0.002, v: 0.02 * F, dest: rd }); vox(t + 0.08, { f0: rnd(110, 140), syl: [[0, 0.16, 1, 0.95, 1, 0.5], [0.2, 0.12, 1.05, 1, 0.9, 0.3], [0.36, 0.2, 1, 0.9, 1, 0.4], [0.62, 0.14, 0.95, 0.9, 0.8, 0.5]], form: [[650, 3, 12], [1200, 4, 10], [2500, 5, 6]], form2: [[450], [1700], [2500]], rough: 40, v: 0.05 * F, dest: rd }); noise({ t: t + 0.9, d: 0.1, a: 0.002, v: 0.03 * F, dest: rd }); } }
          v.fBeep = t + rnd(18, 40);
        }
        if (v.fJet < t - 120) v.fJet = t + rnd(15, 30);
        if (t >= v.fJet) {                 // a far jet taking off: the roar rolls in, peaks and drifts away over the field
          if (room()) { var dr = Math.random() < 0.5 ? 1 : -1, jp = sweepPan(t, 14, -0.6 * dr, 0.7 * dr) || d; noise({ t: t, buf: S.pink, d: 7, hold: 2, a: 4, v: 0.11 * F, flt: { type: 'lowpass', f: 500, f1: 900, dur: 6 }, flt2: { type: 'peaking', f: 250, q: 0.7, g: 5 }, dest: jp }); tone({ t: t + 1, type: 'triangle', f: 1900, f1: 2100, sweep: 8, d: 5, hold: 1, a: 4, v: 0.004 * F, dest: jp }); }
          v.fJet = t + rnd(50, 90);
        }
      }
    } finally { zg = false; }
  }

  /* ================================================================ chapter 3 mission 4 (LOS ANGELES): sounds, loops, beds */

  /* ---------------------------------------------------------------- chapter 3, mission 4 "LOS ANGELES": the firearms (nine weapons, each
     with its own crack / body / thump / tail), the things they hit, the blasts, the squad's feedback, the helicopter (start, alarms,
     hits, the crash, locks, flares), the hook and the winch, the yard (the crane's magnet, the crusher, steel groaning), the club
     (the clamps, the crowd panicking), the radio, the spray can, the cash and the ship's horn. Same primitives and [gap, trim, class]
     table as mission 3, with a fourth column: WHERE the sound lives. Every one of them takes a world position { x, y, z } (the
     listener is Heist.camera) or { dist, pan }; without either it plays at the listener. From that HAudio does the distance itself:
     the level (a reference distance and a roll-off per kind), the air soaking up the highs, a dist / 343 s delay beyond 40..60 m, the
     wet share growing, the far variants of the guns and the blasts (the crack goes, a thud and its echoes stay), the stereo place.
     Callers never scale vol by distance. Everything is built lazily and seeded, so the older chapters render as before. */
  // [gap s, trim, class (1: yields first, 2: the player's own feedback and the big beats), where]
  // where: g gunfire, x blast, m mid (impacts, glass, voices), s small foley, b big machines, u the player's own feedback (never placed)
  var C4L = {
    gunPistol: [0.045, 1, 2, 'g'], gunSmg: [0.04, 1, 2, 'g'], gunRifle: [0.045, 1, 2, 'g'], gunShotgun: [0.08, 1, 2, 'g'], gunSniper: [0.1, 1, 2, 'g'],
    gunLmg: [0.045, 1, 2, 'g'], gunMounted: [0.05, 1, 2, 'g'], gunGl: [0.08, 0.4, 2, 'g'], rocketFire: [0.12, 0.55, 2, 'g'],
    dryFire: [0.08, 1.8, 2, 's'], reloadOut: [0.12, 2.6, 0, 's'], reloadIn: [0.12, 1.25, 0, 's'], reloadBolt: [0.12, 1, 0, 's'], shellTink: [0.03, 0.8, 1, 's'],
    grenadePin: [0.15, 1.55, 0, 's'], grenadeBounce: [0.05, 1, 1, 's'],
    explSmall: [0.07, 0.5, 2, 'x'], explBig: [0.1, 0.75, 2, 'x'], explFar: [0.12, 1, 0, 'x'],
    bulletWhiz: [0.05, 1, 1, 's'], hitBody: [0.04, 0.65, 1, 'm'], hitMetal: [0.04, 1.25, 1, 'm'], hitConcrete: [0.04, 0.8, 1, 'm'], hitGlass: [0.04, 1.6, 1, 'm'],
    hitDirt: [0.04, 0.68, 1, 'm'], glassBig: [0.12, 1, 2, 'm'], ricochet: [0.07, 2.6, 1, 'm'], meleeHit: [0.1, 0.68, 2, 's'],
    pickupAmmo: [0.1, 1.3, 2, 'u'], pickupHealth: [0.2, 1.55, 2, 'u'], armorBreak: [0.2, 0.8, 2, 'm'], downed: [0.3, 0.6, 2, 'm'], reviveUp: [0.3, 1.1, 2, 'm'],
    abilityOn: [0.2, 0.9, 2, 'u'], hitMarker: [0.03, 2.4, 2, 'u'], killMarker: [0.08, 1, 2, 'u'],
    heliStart: [3, 1, 2, 'b'], heliAlarm: [0.3, 2.5, 2, 'u'], heliHit: [0.07, 1.3, 2, 'm'], heliCrash: [1, 0.8, 2, 'x'], lockTone: [0.06, 1.8, 2, 'u'],
    lockWarn: [0.4, 3, 2, 'u'], flare: [0.15, 0.9, 2, 'm'], hookClunk: [0.2, 0.6, 2, 'm'], jetFlyby: [2, 0.9, 0, 'b'],
    craneMagnet: [0.4, 1.2, 2, 'b'], carCrush: [0.6, 0.9, 2, 'b'], metalGroan: [0.4, 1, 0, 'b'], vaultClamp: [0.25, 0.77, 2, 'm'], radioChirp: [0.08, 0.6, 2, 'u'],
    crowdPanic: [1.5, 0.86, 2, 'b'], sprayCan: [0.3, 1.5, 0, 's'], cashRiffle: [0.25, 0.76, 0, 's'], shipHorn: [1.5, 1, 2, 'b'],
    // the loops, as a one-shot burst of o.duration seconds (see LOOPS below)
    rocketFly: [0.1, 1, 0, 'L'], minigunSpin: [0.2, 1, 0, 'L'], minigunFire: [0.1, 1, 2, 'L'], heliTurbine: [0.5, 1, 0, 'L'], heliRotor: [0.5, 1, 0, 'L'],
    missileFly: [0.1, 1, 0, 'L'], winch: [0.3, 1, 0, 'L'], cableStrain: [0.3, 1, 0, 'L'], tyreScreech: [0.15, 1, 0, 'L'], bikeEngine: [0.3, 1, 0, 'L'],
    truckEngine: [0.3, 1, 0, 'L'], carEngine: [0.3, 1, 0, 'L'], sprinkler: [0.5, 1, 0, 'L'], alarmClub: [0.5, 1, 2, 'L'], gunAuto: [0.08, 1, 2, 'L']
  };
  for (var c4l in C4L) { GAP[c4l] = C4L[c4l][0]; TRIM[c4l] = C4L[c4l][1]; if (C4L[c4l][2] === 1) LOWPRIO[c4l] = 1; else if (C4L[c4l][2] === 2) CRIT[c4l] = 1; }
  // how each kind carries: [reference distance m (full level inside it), roll-off exponent, out of earshot m, air (the lowpass's e-fold m),
  // where the far variant starts m, where it is complete m]
  var HEAR = { g: [7, 0.65, 900, 120, 35, 260], x: [22, 0.7, 3500, 330, 110, 650], m: [5, 1, 300, 150, 30, 150], s: [2.5, 1.1, 80, 120, 15, 60],
    b: [18, 0.75, 2800, 300, 100, 600], r: [30, 0.8, 3200, 260, 150, 900], e: [9, 0.9, 700, 200, 40, 300] };
  var HP = { dist: 0, pan: 0, pos: false, g: 1, cls: 'u', occl: 0 };   // where the sound being made is heard from
  var la4Last = {};                                           // the level of the last one of each name that played (a nearer one passes the gap)
  function sm01(x) { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }
  // o -> { dist, pan }: a world position against Heist's camera, or { dist, pan } as given, or the listener itself
  function listen(o, out) {
    var H = (typeof window !== 'undefined' && window.Heist) || null, cam = H && H.camera;
    if (o.x != null && o.dist == null && cam && cam.matrixWorld) {
      var e = cam.matrixWorld.elements, dx = num(o.x, e[12]) - e[12], dy = num(o.y, e[13]) - e[13], dz = num(o.z, e[14]) - e[14], d = Math.sqrt(dx * dx + dy * dy + dz * dz), rl = Math.sqrt(e[0] * e[0] + e[1] * e[1] + e[2] * e[2]) || 1;
      out.dist = d; out.pan = d > 0.3 ? clamp((dx * e[0] + dy * e[1] + dz * e[2]) / (d * rl), -1, 1) * Math.min(1, d / 3) : 0; out.pos = true;
    } else if (o.dist != null) { out.dist = Math.max(0, num(o.dist, 0)); out.pan = clamp(num(o.pan, 0), -1, 1); out.pos = true; }
    else { out.dist = 0; out.pan = clamp(num(o.pan, 0), -1, 1); out.pos = false; }
    return out;
  }
  // the air between: the lowpass a sound d metres away is heard through (occl 0..1: a wall or a roof in the way)
  function airHz(h, d, occl) { return (800 + 19000 * Math.exp(-d / h[3])) * Math.pow(0.05, occl || 0); }
  function levelAt(h, d) { return d <= h[0] ? 1 : Math.pow(h[0] / d, h[1]) * Math.min(1, (h[2] - d) / (0.15 * h[2])); }
  function la4Pre(name, o) {
    var cls = C4L[name][3], h = HEAR[cls];
    listen(o, HP); HP.cls = cls; HP.occl = clamp(o.occl, 0, 1);
    if (!S.bat) batBus();                                     // the first sound of mission 4 warms the battle bus up
    if (!h) { HP.dist = 0; HP.g = 1; HP.occl = 0; if (cls === 'u') HP.pan = 0; return HP; }
    if (HP.dist >= h[2]) return false;
    HP.g = levelAt(h, HP.dist) * (1 - 0.45 * HP.occl);
    return HP;
  }

  /* ---- the busy-battle limiter: (1) every shot and blast adds its level to a leaky count, and the more is going on the less each one
     weighs (the player's own gun keeps most of its punch); (2) all gunfire and blasts share one bus with a fast limiter in front of
     the game's own compressor: one shot passes untouched, thirty are held, and the score does not pump. A compressor node ducks for
     its first tenth of a second (measured: -10 dB rising to 0 over ~0.1 s), so the bus is warmed up by anything of mission 4 that
     comes first (the beds, a loop, any of its sounds) and a shot fired inside that window goes round it. */
  var BAT_IN = 0.4, BAT_MAKEUP = 0.607;     // into the limiter at -8 dB (one big gun's peak then sits at its threshold); 0.607 undoes
                                            // the node's built-in make-up gain (+4.34 dB at these settings, measured)
  function batBus() {
    if (S.bat) return S.bat.inp;
    var c = S.ctx, b = S.bat = { inp: c.createGain(), comp: c.createDynamicsCompressor(), post: c.createGain(), n: 0, at: 0, born: c.currentTime };
    // 8 ms of attack: a shot's crack passes whole, the sustained roar of many is what gets held
    b.inp.gain.value = BAT_IN; b.comp.threshold.value = -12; b.comp.knee.value = 8; b.comp.ratio.value = 6; b.comp.attack.value = 0.008; b.comp.release.value = 0.15;
    b.post.gain.value = BAT_MAKEUP / BAT_IN;
    b.inp.connect(b.comp); b.comp.connect(b.post); b.post.connect(S.sfxOut); S.pn += 3;
    return b.inp;
  }
  function batWarm(t) { batBus(); return t - S.bat.born > 0.2; }
  function batIn() { var g = S.gen; if (!g.bat) { g.bat = S.ctx.createGain(); g.bat.connect(batBus()); S.pn++; } return g.bat; }
  function batK(t, g, own) {
    batBus();
    var b = S.bat, n = b.n * Math.exp(-Math.max(0, t - b.at) / 0.3);
    b.n = n + g; b.at = t;
    var k = 1 / Math.sqrt(1 + 0.4 * n);
    return own ? Math.max(k, 0.7) : k;
  }
  /* ---- the chain every layer of a placed sound runs through: level -> the air's lowpass -> the stereo place -> the battle bus (guns and
     blasts) or the dry path, with a reverb send that grows with distance. Returns { t (the start, later for a far sound), d (the
     destination for every layer), pn (the panner or null), dist, far 0..1, near }. Torn down by the housekeeping tick. */
  function put(t, dur, vol, wet, forcePan) {
    var c = S.ctx, h = HEAR[HP.cls], d = HP.dist, far = h ? sm01((d - h[4]) / (h[5] - h[4])) : 0, g = HP.g * vol, bat = HP.cls === 'g' || HP.cls === 'x';
    var P = { t: t, d: null, pn: null, dist: d, far: far, near: 1 - far, pan: HP.pan };
    if (d > 40) P.t = t + d / 343 * Math.min(1, (d - 40) / 20);
    if (bat) g *= batK(t, HP.g, d <= h[0] * 1.5);
    var inp = c.createGain(), head = inp, nodes = [inp]; inp.gain.value = g;
    if (h && (d > 10 || HP.occl > 0.02)) { var lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.5; lp.frequency.value = airHz(h, d, HP.occl); head.connect(lp); head = lp; nodes.push(lp); }
    if (S.hasPan && (forcePan || Math.abs(HP.pan) > 0.02)) { var pn = c.createStereoPanner(); pn.pan.value = HP.pan * 0.85; head.connect(pn); head = pn; nodes.push(pn); P.pn = pn; }
    head.connect(bat && batWarm(t) ? batIn() : S.gen.dry);
    var w = (wet != null ? wet : 0.1) * (1 + 3 * far);
    if (w > 0.005) { var vs = c.createGain(); vs.gain.value = w; head.connect(vs); vs.connect(S.gen.verb); nodes.push(vs); }
    S.reap.push({ at: P.t + dur + 1.2, fn: function () { for (var i = 0; i < nodes.length; i++) { try { nodes[i].disconnect(); } catch (e) {} } } }); wake();
    P.d = inp;
    return P;
  }
  // a firearm or a blast is a dozen short layers: they count at 40% of their nodes, like the old explosion
  function lean(fn) { return function (t, o, I, p, vol) { costK = 0.4; try { fn(t, o, I, p, vol); } finally { costK = 1; } }; }
  // later, zeroed-gain and counted lean (the second half of a long sound)
  function laterL(at, fn) { later(at, function (x) { zg = true; costK = 0.4; try { fn(x); } finally { zg = false; costK = 1; } }); }
  // small parts: a filtered click, a falling thud
  function tk(t, f, q, d, v, dest) { noise({ t: t, d: d, a: 0.0005, v: v, flt: { type: 'bandpass', f: f, q: q }, dest: dest }); }
  function thud(t, f0, f1, d, v, dest) { tone({ t: t, f: f0, f1: f1, sweep: d * 0.6, d: d, a: 0.0015, v: v, dest: dest }); }

  /* ---- the firearms. One round of each weapon is RENDERED once into small mono buffers by plain arithmetic (no nodes, a few ms
     for all of them, seeded): three takes of the shot itself and one tail. A single shot plays a take + the tail; automatic fire
     (the gunAuto / minigunFire loops) plays the takes at the weapon's rate and the tail when the trigger is let go. That is what
     keeps a thirty-gun battle cheap: two nodes per round.
     c: the crack (the muzzle blast's bright edge) [band Hz, Q, s, level]; k: the knock (the report's hard middle) [band Hz, Q, s,
     level]; b: the body (the gas letting go: a lowpass falling)
     [Hz -> Hz, s, level]; th: the thump in the chest [Hz -> Hz, s, level]; tl: the tail rolling off the walls [band Hz, s, level];
     m: the action cycling [band Hz, after s, level]; len: the take's length s; pk: its peak; rpm: the default rate of fire. */
  var GUNS = {
    pistol:  { c: [2600, 0.9, 0.022, 0.6],  k: [820, 1.3, 0.04, 1.3],   b: [3800, 600, 0.07, 0.7],   th: [200, 100, 0.05, 0.3],   tl: [1000, 0.32, 0.16], m: [4300, 0.03, 0.1],   len: 0.14, pk: 0.46, rpm: 620, seed: 11 },
    smg:     { c: [5200, 0.9, 0.02, 1.3],   k: [1100, 1.1, 0.025, 0.8], b: [8000, 1800, 0.045, 0.7], th: [260, 150, 0.035, 0.16], tl: [1900, 0.26, 0.14], m: [5600, 0.022, 0.2],  len: 0.09, pk: 0.5,  rpm: 860, seed: 12 },
    rifle:   { c: [3200, 0.6, 0.04, 1.0],   k: [420, 0.9, 0.06, 1.2],   b: [7000, 520, 0.12, 0.95],  th: [140, 62, 0.1, 0.26],    tl: [850, 0.8, 0.3],    m: [3500, 0.036, 0.1],  len: 0.2,  pk: 0.72, rpm: 660, seed: 13 },
    shotgun: { c: [1700, 0.45, 0.05, 0.9],  k: [250, 0.8, 0.12, 1.6],   b: [4200, 240, 0.36, 1.5],   th: [92, 40, 0.26, 0.45],    tl: [560, 1.35, 0.44],  m: null,                len: 0.46, pk: 0.86, rpm: 72,  seed: 14, drive: 2.2 },
    sniper:  { c: [3800, 0.5, 0.05, 1.0],   k: [290, 0.8, 0.1, 1.6],    b: [7500, 260, 0.26, 1.0],   th: [105, 44, 0.22, 0.42],   tl: [600, 1.9, 0.42],   m: null,                len: 0.4,  pk: 0.95, rpm: 110, seed: 15, drive: 2 },
    lmg:     { c: [2500, 0.55, 0.04, 1.0],  k: [300, 0.9, 0.075, 1.4],  b: [5200, 400, 0.14, 1.0],   th: [118, 58, 0.11, 0.36],   tl: [850, 0.7, 0.24],   m: [2300, 0.04, 0.22],  len: 0.22, pk: 0.74, rpm: 740, seed: 16 },
    mounted: { c: [2100, 0.7, 0.03, 1.1],   k: [360, 1.6, 0.07, 1.8],   b: [3400, 300, 0.12, 0.9],   th: [90, 45, 0.12, 0.5],     tl: [520, 0.6, 0.2],    m: [1250, 0.055, 0.3],  len: 0.24, pk: 0.86, rpm: 560, seed: 17, drive: 2 },
    minigun: { c: [3000, 0.6, 0.02, 0.9],   k: [430, 1.0, 0.03, 1.1],   b: [5400, 800, 0.04, 0.8],   th: [150, 85, 0.035, 0.25],  tl: [900, 0.9, 0.3],    m: [1900, 0.012, 0.2],  len: 0.07, pk: 0.5,  rpm: 2300, seed: 18 }
  };
  // plain-arithmetic DSP for the rendered rounds: white noise, an RBJ biquad, a two-pole lowpass whose corner falls
  function nzArr(n, r) { var x = new Float32Array(n); for (var i = 0; i < n; i++) x[i] = r() * 2 - 1; return x; }
  function bq(x, type, f, q, sr) {
    var w = TAU * Math.min(f, sr * 0.45) / sr, cs = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al, b0, b1, b2;
    if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; } else if (type === 'hp') { b0 = (1 + cs) / 2; b1 = -(1 + cs); b2 = b0; } else { b0 = (1 - cs) / 2; b1 = 1 - cs; b2 = b0; }
    b0 /= a0; b1 /= a0; b2 /= a0;
    var a1 = -2 * cs / a0, a2 = (1 - al) / a0, x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (var i = 0; i < x.length; i++) { var xi = x[i], y = b0 * xi + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = xi; y2 = y1; y1 = y; x[i] = y; }
    return x;
  }
  function swLp(x, f0, f1, dur, sr) {
    var a = 0, b = 0, n = x.length, end = Math.max(1, Math.floor(dur * sr)), k = Math.log(f1 / f0) / end;
    for (var i = 0; i < n; i++) { var g = 1 - Math.exp(-TAU * Math.min(f0 * Math.exp(k * Math.min(i, end)), sr * 0.45) / sr); a += (x[i] - a) * g; b += (a - b) * g; x[i] = b; }
    return x;
  }
  function toBuf(x, sr, pk, fade) {
    var n = x.length, m = 0, i, fo = Math.floor(fade * sr);
    for (i = 0; i < n; i++) if (Math.abs(x[i]) > m) m = Math.abs(x[i]);
    var k = pk / (m || 1), b = S.ctx.createBuffer(1, n, sr), d = b.getChannelData(0);
    for (i = 0; i < n; i++) d[i] = x[i] * k * (i > n - fo ? (n - i) / fo : 1);
    return b;
  }
  function gunDry(G, sr, r) {
    var n = Math.ceil(sr * G.len), out = new Float32Array(n), c = G.c, b = G.b, th = G.th, m = G.m, jit = 0.94 + 0.12 * r(), i, x, e;
    x = bq(bq(nzArr(n, r), 'bp', c[0] * jit, c[1], sr), 'hp', 700, 0.7, sr); e = c[2] / 5 * sr;                       // the crack
    for (i = 0; i < n; i++) out[i] += x[i] * c[3] * 1.5 * Math.exp(-i / e) * Math.min(1, i / (0.0003 * sr));
    x = swLp(nzArr(n, r), b[0], b[1], b[2] * 0.7, sr); e = b[2] / 4.5 * sr;                                           // the body
    for (i = 0; i < n; i++) out[i] += x[i] * b[3] * 1.8 * Math.exp(-i / e) * Math.min(1, i / (0.0008 * sr));
    var kn = G.k; x = bq(nzArr(n, r), 'bp', kn[0] * jit, kn[1], sr); e = kn[2] / 4 * sr;                                 // the knock
    for (i = 0; i < n; i++) out[i] += x[i] * kn[3] * 3 * Math.exp(-i / e) * Math.min(1, i / (0.0005 * sr));
    var ph = 0, sw = th[2] * 0.6 * sr, kf = Math.log(th[1] / th[0]) / sw; e = th[2] / 3.6 * sr;                       // the thump
    for (i = 0; i < n; i++) { ph += TAU * th[0] * Math.exp(kf * Math.min(i, sw)) * jit / sr; out[i] += Math.sin(ph) * th[3] * Math.exp(-i / e) * Math.min(1, i / (0.001 * sr)); }
    if (m) {                                                                                                          // the action
      var o0 = Math.floor(m[1] * sr), nn = Math.min(n - o0, Math.floor(0.03 * sr));
      if (nn > 8) { x = bq(nzArr(nn, r), 'bp', m[0] * jit, 4, sr); e = 0.0035 * sr; for (i = 0; i < nn; i++) out[o0 + i] += x[i] * m[2] * 4 * Math.exp(-i / e); }
    }
    var dr = G.drive || 1.6; for (i = 0; i < n; i++) out[i] = Math.tanh(out[i] * dr);       // the blast overloading the ear: a soft clip
    return toBuf(out, sr, G.pk, 0.006);
  }
  function gunTail(G, sr, r) {
    var tl = G.tl, n = Math.ceil(sr * tl[1] * 1.6), x = nzArr(n, r), out = new Float32Array(n), e = tl[1] / 4.2 * sr, a = 0.008 * sr, i;
    bq(swLp(x, tl[0] * 2.4, tl[0] * 0.5, tl[1], sr), 'hp', 110, 0.7, sr);
    for (i = 0; i < n; i++) x[i] *= Math.min(1, i / a) * Math.exp(-i / e);
    var d1 = Math.floor(sr * (0.04 + 0.03 * r())), d2 = Math.floor(sr * (0.1 + 0.05 * r()));     // the nearest walls answering
    for (i = 0; i < n; i++) out[i] = x[i] + (i >= d1 ? 0.55 * x[i - d1] : 0) - (i >= d2 ? 0.4 * x[i - d2] : 0);
    return toBuf(out, sr, 1, 0.03);
  }
  function gunBufs(key) {
    var bank = S.gunB || (S.gunB = {}); if (bank[key]) return bank[key];
    var G = GUNS[key], sr = S.ctx.sampleRate, r = seeded(G.seed * 7919), o = { dry: [], tail: null, G: G };
    for (var i = 0; i < 3; i++) o.dry.push(gunDry(G, sr, r));
    o.tail = gunTail(G, sr, r);
    return (bank[key] = o);
  }
  // a rendered buffer played once: 2 nodes. free: one of a loop's rounds - not counted against the one-shot budget (the loops are capped by voice)
  function bufShot(t, b, rate, v, dest, free) {
    var c = S.ctx, src = c.createBufferSource(), g = c.createGain();
    src.buffer = b; src.playbackRate.value = rate; g.gain.value = v; src.connect(g); g.connect(dest); src.start(t);
    if (free) { var st = S; st.lon = (st.lon || 0) + 1; src.onended = function () { st.lon--; try { src.disconnect(); g.disconnect(); } catch (e) {} }; }
    else finish(src, [src, g]);
  }
  function gunShot(P, key, o, lv) {
    var B = gunBufs(key), G = B.G, k = PK(o) * rnd(0.965, 1.035), n = P.near, f = P.far, d = P.d, t = P.t;
    bufShot(t, pick(B.dry), k, lv * (0.3 + 0.7 * n), d);
    bufShot(t + 0.003, B.tail, k, lv * G.tl[2] * (1 + 1.4 * f), d);
    if (f > 0.25) bufShot(t + rnd(0.16, 0.34), B.tail, k * 0.72, lv * G.tl[2] * 0.8 * f, d);      // far away: the report slapping back off a wall a moment later
    return B;
  }
  SFX.gunPistol = lean(function (t, o, I, p, vol) { gunShot(put(t, 1.6, vol), 'pistol', o, 1); });
  SFX.gunSmg = lean(function (t, o, I, p, vol) { gunShot(put(t, 1.3, vol), 'smg', o, 1); });
  SFX.gunRifle = lean(function (t, o, I, p, vol) { gunShot(put(t, 2.2, vol), 'rifle', o, 1); });
  SFX.gunLmg = lean(function (t, o, I, p, vol) { gunShot(put(t, 2.2, vol), 'lmg', o, 1); });
  SFX.gunShotgun = lean(function (t, o, I, p, vol) { gunShot(put(t, 2.6, vol), 'shotgun', o, 1); });      // the BRUTUS 12: the widest and the lowest of the hand guns
  SFX.gunSniper = lean(function (t, o, I, p, vol) {
    // the LONGSHOT: the supersonic snap first, the boom under it, and the report coming back twice off the far walls
    var P = put(t, 4.2, vol), B = gunShot(P, 'sniper', o, 1);
    if (P.near > 0.04) noise({ t: P.t, d: 0.012, a: 0.0003, v: 0.5 * P.near, flt: { type: 'highpass', f: 5200 }, dest: P.d });
    for (var i = 0; i < 2; i++) bufShot(P.t + 0.24 + i * 0.29 + rnd(0, 0.06), B.tail, 0.8 - 0.14 * i, (0.2 - 0.07 * i) * (1 + P.far), P.d);
  });
  SFX.gunMounted = lean(function (t, o, I, p, vol) {
    // the heavy machine gun on its mount: the slowest and the deepest, the cradle ringing
    var P = put(t, 2.6, vol); gunShot(P, 'mounted', o, 1);
    if (P.dist < 40) bell(P.t + 0.006, rnd(560, 640), [[1, 1, 1], [2.4, 0.5, 0.6], [3.9, 0.25, 0.4]], 0.16, 0.06 * P.near, { dest: P.d });
  });

  SFX.gunGl = lean(function (t, o, I, p, vol) {
    // the SABABA 40: a hollow "thoomp" out of the tube, the spring ringing, no crack at all
    var P = put(t, 1.6, vol), d = P.d, k = PK(o) * rnd(0.96, 1.04), n = P.near; t = P.t;
    tone({ t: t, f: 250 * k, f1: 84 * k, sweep: 0.09, d: 0.21, a: 0.002, v: 0.95, dest: d });
    tone({ t: t, type: 'triangle', f: 480 * k, f1: 190 * k, sweep: 0.06, d: 0.09, a: 0.001, v: 0.3 * n, dest: d });
    noise({ t: t, buf: S.pink, d: 0.13, a: 0.002, v: 0.6 * n, flt: { type: 'bandpass', f: 720, f1: 260, q: 0.8, dur: 0.1 }, dest: d });
    tk(t, 2600, 2, 0.02, 0.25 * n, d);
    if (P.dist < 25) bell(t + 0.015, 1320 * k, [[1, 1, 1], [2.32, 0.5, 0.6], [3.9, 0.25, 0.4]], 0.16, 0.05, { dest: d });
    noise({ t: t + 0.03, buf: S.pink, d: 0.5 * (1 + P.far), a: 0.02, v: 0.14 * (1 + P.far), flt: { type: 'bandpass', f: 420, f1: 200, q: 0.7, dur: 0.4 }, dest: d });
  });
  SFX.rocketFire = lean(function (t, o, I, p, vol) {
    // the SHOFAR (and the gunship's pods): the motor lights with a crack, the backblast roars out behind, the rocket tears away
    var P = put(t, 2.6, vol), d = P.d, n = P.near; t = P.t;
    noise({ t: t, d: 0.06, a: 0.0006, v: 0.85 * n, flt: { type: 'highpass', f: 1200 }, dest: d });
    tone({ t: t, f: 130, f1: 44, sweep: 0.25, d: 0.5, a: 0.002, v: 0.9, dest: d });
    noise({ t: t + 0.005, buf: S.pink, d: 0.55, hold: 0.12, a: 0.01, v: 0.75 * (0.3 + 0.7 * n), flt: { type: 'bandpass', f: 1500, f1: 420, q: 0.6, dur: 0.6 }, dest: d });
    noise({ t: t + 0.01, buf: S.brown, d: 0.9, a: 0.02, v: 0.8, flt: { type: 'lowpass', f: 900, f1: 120, dur: 0.8 }, dest: d });
    noise({ t: t + 0.02, d: 0.5, a: 0.03, v: 0.28 * n, flt: { type: 'bandpass', f: 3200, f1: 5200, q: 1.2, dur: 0.35 }, dest: d });
    noise({ t: t + 0.15, buf: S.pink, d: 1.1 * (1 + P.far), a: 0.1, v: 0.2 * (1 + P.far), flt: { type: 'bandpass', f: 500, f1: 220, q: 0.6, dur: 1 }, dest: d });
  });

  /* ---- the blasts. s: 0 a grenade .. 1 a rocket, a car, a fuel tank. Near: the pressure crack, the sub drop, the fireball, the air
     tearing, debris coming down. Far: no crack - a boom that arrives late and rolls. */
  function blast4(P, s, o) {
    var t = P.t, d = P.d, n = P.near, f = P.far, i;
    if (n > 0.04) {
      noise({ t: t, d: 0.05 + 0.05 * s, a: 0.0006, v: 1.0 * n, flt: { type: 'highpass', f: 700 }, flt2: { type: 'lowpass', f: 9000 }, dest: d });
      tone({ t: t, type: 'triangle', f: 1900, f1: 220, d: 0.045, a: 0.0006, v: 0.2 * n, dest: d });
      noise({ t: t + 0.003, d: 0.26 + 0.2 * s, a: 0.002, v: 0.42 * n, flt: { type: 'bandpass', f: 2400, f1: 520, q: 0.7, dur: 0.3 }, dest: d });
    }
    tone({ t: t + 0.004, f: 82 - 20 * s, f1: 26 - 5 * s, sweep: 0.7 + 0.8 * s, d: 0.9 + 1.5 * s, a: 0.004 + 0.03 * f, v: 0.9, dest: d });
    tone({ t: t + 0.004, type: 'triangle', f: 170 - 20 * s, f1: 46, sweep: 0.3, d: 0.35 + 0.45 * s, a: 0.003 + 0.02 * f, v: 0.36 * (1 - 0.5 * f), dest: d });
    noise({ t: t + 0.006, buf: S.brown, d: 1.2 + 1.8 * s, a: 0.006 + 0.05 * f, v: 0.95, flt: { type: 'lowpass', f: 500 + 2200 * n, f1: 100, dur: 1 + s }, dest: d });
    noise({ t: t + 0.01, buf: S.pink, d: 0.6 + 0.8 * s, a: 0.004 + 0.03 * f, v: 1.0 * (0.35 + 0.65 * n), flt: { type: 'bandpass', f: 1100, f1: 220, q: 0.6, dur: 0.9 }, dest: d });
    noise({ t: t + 0.07, buf: S.brown, d: (1.6 + 2.4 * s) * (1 + 0.6 * f), a: 0.22 + 0.3 * f, v: 0.34 * (1 + 0.8 * f), flt: { type: 'lowpass', f: 300, f1: 85, dur: 3 }, dest: d });
    if (n > 0.3) {
      var nd = 2 + Math.round(s * 3);
      for (i = 0; i < nd; i++) tk(t + 0.12 + rnd(0, 0.8) * (0.6 + s), rnd(700, 3400), rnd(1.5, 4), rnd(0.03, 0.08), rnd(0.2, 0.36) * n, d);
      for (i = 0; i < Math.round(s * 2); i++) tone({ t: t + 0.2 + rnd(0, 1), f: rnd(900, 3400), d: rnd(0.08, 0.22), a: 0.001, v: rnd(0.02, 0.04) * n, dest: d });
    }
    if (s > 0.6) {      // the big one: a second, deeper fireball and the fire it leaves
      tone({ t: t + 0.13, f: 62, f1: 21, sweep: 1.6, d: 2.4, a: 0.01, v: 0.7, dest: d });
      noise({ t: t + 0.13, buf: S.brown, d: 2.6, a: 0.03, v: 0.6, flt: { type: 'lowpass', f: 1300 * (0.3 + 0.7 * n), f1: 75, dur: 2.4 }, dest: d });
      if (n > 0.5 && o.fire !== false) arc(t + 0.5, 1.8, 2600, 0.1 * n, { rate: 14, q: 0.8, dest: d });
    }
  }
  SFX.explSmall = lean(function (t, o, I, p, vol) { blast4(put(t, 3.6, vol, 0.2), 0.15 + 0.3 * (o.intensity != null ? I : 0.5), o); });
  SFX.explBig = lean(function (t, o, I, p, vol) { blast4(put(t, 6, vol, 0.22), 0.7 + 0.3 * (o.intensity != null ? I : 0.6), o); });
  SFX.explFar = lean(function (t, o, I, p, vol) {
    // a blast somewhere else in the city (the gangs' war from the air): placed like the others, but never nearer than far
    var P = put(t, 6, vol * (HP.pos ? 1 : 0.2), 0.25); if (P.far < 0.85) { P.far = 0.85; P.near = 0.15; }
    blast4(P, 0.3 + 0.6 * I, o);
  });

  /* ---- handling the weapons. o.kind: 'pump' (the shotgun), 'belt' (the LMG's cover), default a magazine weapon */
  SFX.dryFire = function (t, o, I, p, vol) {
    // the hammer falling on nothing
    var P = put(t, 0.3, vol, 0.04), d = P.d; t = P.t;
    tk(t, 3600, 3, 0.008, 0.32, d); tone({ t: t, f: 900, f1: 600, d: 0.02, a: 0.0005, v: 0.12, dest: d }); tk(t + 0.012, 5200, 4, 0.006, 0.12, d);
  };
  SFX.reloadOut = function (t, o, I, p, vol) {
    // the catch, the magazine sliding out of the well (pump: a shell thumbed in; belt: the cover flipped up)
    var P = put(t, 0.6, vol, 0.05), d = P.d, k = PK(o) * rnd(0.95, 1.05); t = P.t;
    if (o.kind === 'belt') { tk(t, 1900 * k, 2.5, 0.016, 0.4, d); bell(t, 1150 * k, [[1, 1, 1], [2.2, 0.5, 0.6], [3.6, 0.3, 0.4]], 0.14, 0.06, { dest: d }); noise({ t: t + 0.08, d: 0.12, a: 0.02, v: 0.1, flt: { type: 'bandpass', f: 2600, q: 1 }, dest: d }); return; }
    tk(t, 2800 * k, 3, 0.012, 0.3, d);
    noise({ t: t + 0.02, d: 0.09, a: 0.02, v: 0.12, flt: { type: 'bandpass', f: 1800 * k, f1: 1100 * k, q: 1.2, dur: 0.09 }, dest: d });
    tone({ t: t + 0.1, f: 320 * k, f1: 200 * k, d: 0.04, a: 0.001, v: 0.14, dest: d });
    if (o.kind === 'pump') tk(t + 0.1, 1400 * k, 2, 0.02, 0.2, d);
  };
  SFX.reloadIn = function (t, o, I, p, vol) {
    // the fresh magazine sliding in and seating with a clack, the palm's slap (belt: the cover slammed shut)
    var P = put(t, 0.6, vol, 0.05), d = P.d, k = PK(o) * rnd(0.95, 1.05), s; t = P.t;
    if (o.kind === 'belt') { noise({ t: t, d: 0.1, a: 0.02, v: 0.1, flt: { type: 'bandpass', f: 3000, q: 1 }, dest: d }); s = t + 0.14; tone({ t: s, f: 330 * k, f1: 170 * k, d: 0.07, a: 0.001, v: 0.5, dest: d }); tk(s, 1700 * k, 2, 0.024, 0.55, d); bell(s, 1050 * k, [[1, 1, 1], [2.3, 0.5, 0.6]], 0.12, 0.06, { dest: d }); return; }
    noise({ t: t, d: 0.07, a: 0.03, v: 0.1, flt: { type: 'bandpass', f: 1500 * k, f1: 2400 * k, q: 1.2, dur: 0.07 }, dest: d });
    s = t + 0.075;
    tk(s, 2200 * k, 2.5, 0.018, 0.5, d); tone({ t: s, f: 420 * k, f1: 260 * k, d: 0.05, a: 0.001, v: 0.3, dest: d });
    bell(s, 1900 * k, [[1, 1, 1], [2.6, 0.4, 0.5]], 0.06, 0.05, { dest: d });
    tk(s + 0.055, 3400 * k, 4, 0.008, 0.12, d);
  };
  SFX.reloadBolt = function (t, o, I, p, vol) {
    // the charging handle (or the slide) pulled back and let go: "chk-CHK". pump: the fore-end, lower and longer
    var P = put(t, 0.7, vol, 0.06), d = P.d, pump = o.kind === 'pump', k = PK(o) * rnd(0.95, 1.05) * (pump ? 0.7 : 1), gap = pump ? 0.19 : 0.13, s; t = P.t;
    noise({ t: t, d: pump ? 0.09 : 0.06, a: 0.015, v: 0.14, flt: { type: 'bandpass', f: 2100 * k, f1: 1500 * k, q: 1.5, dur: 0.06 }, dest: d });
    tk(t + gap * 0.45, 2500 * k, 3, 0.012, 0.35, d); tone({ t: t + gap * 0.45, f: 500 * k, f1: 300 * k, d: 0.03, a: 0.001, v: 0.15, dest: d });
    s = t + gap;
    if (pump) noise({ t: s - 0.07, d: 0.07, a: 0.02, v: 0.12, flt: { type: 'bandpass', f: 1300, f1: 2000, q: 1.5, dur: 0.07 }, dest: d });
    tk(s, 3000 * k, 2.5, 0.016, 0.6, d); tone({ t: s, f: 380 * k, f1: 200 * k, d: 0.05, a: 0.001, v: 0.4, dest: d });
    bell(s, 2300 * k, [[1, 1, 1], [1.58, 0.6, 0.7], [2.9, 0.3, 0.4]], 0.09, 0.07, { dest: d });
  };
  SFX.shellTink = function (t, o, I, p, vol) {
    // a spent case on the concrete: it rings, bounces twice, each bounce sooner and softer (o.kind 'shotgun': a plastic hull, "tok")
    var P = put(t, 0.6, vol, 0.08), d = P.d, n = 2 + ((Math.random() * 2) | 0), f = rnd(3800, 5200) * PK(o, 0.5), at = P.t, gap = rnd(0.07, 0.11);
    for (var i = 0; i < n; i++) {
      var v = 0.13 * Math.pow(0.55, i);
      if (o.kind === 'shotgun') { tone({ t: at, f: 760 - i * 40, f1: 520, d: 0.03, a: 0.0006, v: v * 2, dest: d }); tk(at, 1500, 2, 0.012, v * 1.5, d); }
      else { bell(at, f * Math.pow(0.97, i), [[1, 1, 1], [1.51, 0.5, 0.7], [2.33, 0.3, 0.5]], 0.09, v, { dest: d }); tk(at, 6000, 2, 0.004, v * 1.2, d); }
      at += gap; gap *= 0.55;
    }
  };
  SFX.grenadePin = function (t, o, I, p, vol) {
    // the ring pulled, the spoon springing off, the fuse starting to fizz
    var P = put(t, 1, vol, 0.06), d = P.d; t = P.t;
    bell(t, 5200, [[1, 1, 1], [1.47, 0.6, 0.8], [2.2, 0.3, 0.5]], 0.12, 0.08, { dest: d }); tk(t, 4000, 2, 0.01, 0.2, d);
    noise({ t: t, d: 0.05, a: 0.01, v: 0.06, flt: { type: 'bandpass', f: 6000, q: 1.5 }, dest: d });
    bell(t + 0.2, 2900, [[1, 1, 1], [2.1, 0.5, 0.6], [3.3, 0.25, 0.4]], 0.16, 0.07, { dest: d }); tk(t + 0.2, 3200, 3, 0.012, 0.3, d);
    noise({ t: t + 0.22, d: 0.45, a: 0.02, v: 0.02, flt: { type: 'highpass', f: 7000 }, dest: d });
  };
  SFX.grenadeBounce = function (t, o, I, p, vol) {
    // the grenade's iron body on the floor: a dull "tok" with a faint ring (o.intensity: how hard)
    var P = put(t, 0.4, vol, 0.1), d = P.d, v = 0.5 + 0.5 * I, k = rnd(0.9, 1.12); t = P.t;
    tone({ t: t, f: 520 * k, f1: 380 * k, d: 0.035, a: 0.0006, v: 0.3 * v, dest: d }); tk(t, 1700 * k, 2, 0.02, 0.4 * v, d);
    thud(t, 150, 90, 0.05, 0.3 * v, d);
    bell(t, 2400 * k, [[1, 1, 1], [1.7, 0.4, 0.6]], 0.07, 0.05 * v, { dest: d });
  };

  /* ---- what the rounds do: the near miss, the things they hit */
  SFX.bulletWhiz = function (t, o, I, p, vol) {
    // a round going past the ear: the snap, then the air tearing as it leaves, falling fast and crossing the head
    var P = put(t, 0.5, vol, 0.03, true), d = P.d, k = rnd(0.8, 1.25), side = HP.pan !== 0 ? (HP.pan > 0 ? 1 : -1) : (Math.random() < 0.5 ? 1 : -1); t = P.t;
    if (P.pn) { P.pn.pan.setValueAtTime(side * 0.8, t); P.pn.pan.linearRampToValueAtTime(-side * 0.5, t + 0.12); }
    noise({ t: t, d: 0.012, a: 0.0003, v: 0.45 * (0.5 + 0.5 * I), flt: { type: 'highpass', f: 3500 }, dest: d });
    noise({ t: t + 0.004, d: 0.11, a: 0.012, v: 0.5, flt: { type: 'bandpass', f: 3800 * k, f1: 900 * k, q: 3.5, dur: 0.1 }, dest: d });
    tone({ t: t + 0.004, type: 'triangle', f: 2600 * k, f1: 700 * k, sweep: 0.1, d: 0.1, a: 0.01, v: 0.05, dest: d });
  };
  SFX.hitBody = function (t, o, I, p, vol) {
    // a round finding a body: a dull, padded "thwup" (bloodless: cloth and a thump)
    var P = put(t, 0.4, vol, 0.05), d = P.d, k = rnd(0.9, 1.15); t = P.t;
    thud(t, 170 * k, 70, 0.07, 0.6, d);
    noise({ t: t, buf: S.pink, d: 0.06, a: 0.001, v: 0.5, flt: { type: 'lowpass', f: 1100 * k, f1: 300, dur: 0.05 }, dest: d });
    tk(t, 2600 * k, 1, 0.02, 0.12, d);
  };
  SFX.hitMetal = function (t, o, I, p, vol) {
    // steel: a bright "tink" on a plate that rings (a car door, a container, a steel target)
    var P = put(t, 0.7, vol, 0.12), d = P.d, k = rnd(0.75, 1.35) * PK(o, 0.5); t = P.t;
    tk(t, 5200, 1.5, 0.012, 0.4, d); tone({ t: t, f: 300, f1: 180, d: 0.03, a: 0.0006, v: 0.2, dest: d });
    bell(t, 1900 * k, [[1, 1, 1], [1.83, 0.6, 0.7], [2.71, 0.45, 0.5], [4.2, 0.2, 0.3]], 0.2 + 0.15 * I, 0.14, { dest: d });
  };
  SFX.hitConcrete = function (t, o, I, p, vol) {
    // concrete: a gritty "tchk", a puff, chips skittering
    var P = put(t, 0.6, vol, 0.1), d = P.d; t = P.t;
    noise({ t: t, d: 0.05, a: 0.0005, v: 0.5, flt: { type: 'highpass', f: 1800 }, flt2: { type: 'lowpass', f: 7000 }, dest: d });
    noise({ t: t, buf: S.pink, d: 0.09, a: 0.001, v: 0.4, flt: { type: 'lowpass', f: 900, f1: 250, dur: 0.08 }, dest: d });
    if (P.dist < 40) for (var i = 0; i < 2; i++) tk(t + rnd(0.05, 0.22), rnd(1500, 4000), 2, 0.02, 0.1, d);
  };
  SFX.hitGlass = function (t, o, I, p, vol) {
    // glass: a tick, a crack running, two slivers
    var P = put(t, 0.5, vol, 0.1), d = P.d, f = rnd(3400, 5200); t = P.t;
    tk(t, 6200, 1, 0.012, 0.4, d);
    bell(t, f, [[1, 1, 1], [1.41, 0.7, 0.6], [2.3, 0.5, 0.4], [3.1, 0.3, 0.3]], 0.1, 0.1, { dest: d });
    if (P.dist < 40) for (var i = 0; i < 2; i++) bell(t + rnd(0.04, 0.2), rnd(4200, 7600), [[1, 1, 1], [1.6, 0.4, 0.5]], 0.05, 0.03, { dest: d });
  };
  SFX.hitDirt = function (t, o, I, p, vol) {
    // earth, sand, a planter: a soft "pff" and the grit falling back
    var P = put(t, 0.5, vol, 0.05), d = P.d; t = P.t;
    noise({ t: t, buf: S.pink, d: 0.11, a: 0.003, v: 0.5, flt: { type: 'lowpass', f: 1500, f1: 350, dur: 0.1 }, dest: d });
    thud(t, 120, 60, 0.06, 0.35, d);
    noise({ t: t + 0.02, d: 0.12, a: 0.02, v: 0.05, flt: { type: 'bandpass', f: 3000, q: 0.7 }, dest: d });
  };
  SFX.glassBig = lean(function (t, o, I, p, vol) {
    // a whole pane going (the greenhouse, a pallet of glass): the crack, the sheet coming down in a hundred pieces, the last ones
    // tinkling on the floor
    var P = put(t, 2.4, vol, 0.2), d = P.d, n = P.dist < 60 ? 8 : 4, i; t = P.t;
    noise({ t: t, d: 0.06, a: 0.0006, v: 0.7, flt: { type: 'highpass', f: 2500 }, dest: d }); thud(t, 200, 90, 0.08, 0.3, d);
    arc(t + 0.03, 0.75, 6000, 0.3, { rate: 42, q: 0.8, a: 0.02, hold: 0.25, dest: d });
    noise({ t: t + 0.02, d: 0.5, a: 0.04, v: 0.16, flt: { type: 'highpass', f: 4500 }, dest: d });
    for (i = 0; i < n; i++) bell(t + 0.04 + Math.pow(Math.random(), 1.5) * 0.5, rnd(2600, 7000), [[1, 1, 1], [1.5, 0.5, 0.6]], rnd(0.05, 0.14), rnd(0.04, 0.09), { dest: d });
    if (P.dist < 60) laterL(t + 0.6, function (x) { for (var j = 0; j < 5; j++) bell(x + Math.pow(Math.random(), 0.8) * 0.8, rnd(3000, 8000), [[1, 1, 1]], rnd(0.04, 0.09), rnd(0.015, 0.035), { dest: d }); });
  });
  SFX.ricochet = function (t, o, I, p, vol) {
    // the round skipping off steel and singing away: "peeeow"
    var P = put(t, 0.7, vol, 0.12, true), d = P.d, k = rnd(0.8, 1.25) * PK(o, 0.5); t = P.t;
    if (P.pn) P.pn.pan.linearRampToValueAtTime(clamp(HP.pan * 0.85 + rnd(-0.7, 0.7), -1, 1), t + 0.3);
    tk(t, 4500, 2, 0.01, 0.35, d);
    wob({ t: t, type: 'triangle', f: 3600 * k, f1: 1100 * k, sweep: 0.3, d: 0.32, a: 0.004, v: 0.09, lfo: 38, depth: 60, dest: d });
    noise({ t: t, d: 0.25, a: 0.01, v: 0.12, flt: { type: 'bandpass', f: 3000 * k, f1: 1000 * k, q: 6, dur: 0.25 }, dest: d });
  };
  SFX.meleeHit = function (t, o, I, p, vol) {
    // a rifle butt, a fist: the swing, then the thwack
    var P = put(t, 0.5, vol, 0.06), d = P.d, s; t = P.t; s = t + 0.07;
    noise({ t: t, buf: S.pink, d: 0.03, a: 0.06, v: 0.2, flt: { type: 'bandpass', f: 600, f1: 1800, q: 1, dur: 0.07 }, dest: d });
    thud(s, 150, 60, 0.09, 0.8, d);
    noise({ t: s, buf: S.pink, d: 0.07, a: 0.001, v: 0.6, flt: { type: 'lowpass', f: 1400, f1: 400, dur: 0.06 }, dest: d });
    tk(s, 2200, 1.5, 0.02, 0.2, d);
  };

  /* ---- the squad: pick-ups, armour, going down and getting up, the abilities, the markers */
  SFX.pickupAmmo = function (t, o, I, p, vol) {
    // rounds scooped up: a rattle of brass, a magazine pushed into the pouch
    var P = put(t, 0.5, vol, 0.04), d = P.d; t = P.t;
    tk(t, 2600, 3, 0.012, 0.3, d);
    for (var i = 0; i < 3; i++) tk(t + 0.03 + i * rnd(0.025, 0.04), rnd(3000, 4500), 3, 0.008, 0.15, d);
    tone({ t: t + 0.12, f: 340, f1: 240, d: 0.04, a: 0.001, v: 0.25, dest: d }); tk(t + 0.12, 1900, 2, 0.014, 0.25, d);
    tone({ t: t + 0.13, wave: S.wSoft, f: 1320, d: 0.05, a: 0.003, v: 0.025, dest: d });
  };
  SFX.pickupHealth = function (t, o, I, p, vol) {
    // the med kit: the velcro ripped open, two warm notes
    var P = put(t, 1, vol, 0.2), d = P.d; t = P.t;
    arc(t, 0.14, 3200, 0.2, { rate: 45, q: 0.9, a: 0.01, hold: 0.06, dest: d });
    tone({ t: t + 0.12, type: 'triangle', f: 880, d: 0.3, a: 0.006, v: 0.08, dest: d });
    tone({ t: t + 0.21, type: 'triangle', f: 1318.5, d: 0.45, a: 0.006, v: 0.08, dest: d });
    tone({ t: t + 0.21, f: 2637, d: 0.25, a: 0.004, v: 0.015, dest: d });
  };
  SFX.armorBreak = function (t, o, I, p, vol) {
    // the plate giving up: a ceramic crack, a clank, the pieces dropping, a tone falling away
    var P = put(t, 1.2, vol, 0.15), d = P.d; t = P.t;
    noise({ t: t, d: 0.07, a: 0.0005, v: 0.7, flt: { type: 'bandpass', f: 2100, q: 0.8 }, dest: d });
    thud(t, 260, 110, 0.1, 0.5, d);
    bell(t, 1250, [[1, 1, 1], [1.6, 0.7, 0.6], [2.9, 0.4, 0.4]], 0.25, 0.1, { dest: d });
    tone({ t: t + 0.02, type: 'triangle', f: 700, f1: 180, sweep: 0.25, d: 0.3, a: 0.01, v: 0.07, dest: d });
    for (var i = 0; i < 4; i++) tk(t + 0.12 + rnd(0, 0.4), rnd(1800, 4200), 3, 0.012, rnd(0.08, 0.16), d);
  };
  SFX.downed = function (t, o, I, p, vol) {
    // a friend hits the floor: the body, the kit rattling, two low notes a half-step apart beating against each other
    var P = put(t, 1.6, vol, 0.25), d = P.d; t = P.t;
    thud(t, 110, 45, 0.25, 0.8, d);
    noise({ t: t, buf: S.pink, d: 0.2, a: 0.002, v: 0.5, flt: { type: 'lowpass', f: 900, f1: 200, dur: 0.18 }, dest: d });
    for (var i = 0; i < 3; i++) tk(t + 0.05 + i * rnd(0.04, 0.08), rnd(1800, 3600), 3, 0.012, 0.12, d);
    tone({ t: t + 0.05, f: 98, d: 0.9, a: 0.05, v: 0.2, dest: d }); tone({ t: t + 0.05, f: 103.8, d: 0.9, a: 0.05, v: 0.14, dest: d });
    tone({ t: t + 0.05, type: 'triangle', f: 196, f1: 185, sweep: 0.7, d: 0.7, a: 0.05, v: 0.04, dest: d });
  };
  SFX.reviveUp = function (t, o, I, p, vol) {
    // back on your feet: a breath drawn, the kit, a warm fifth
    var P = put(t, 1.4, vol, 0.25), d = P.d; t = P.t;
    noise({ t: t, buf: S.pink, d: 0.12, a: 0.25, v: 0.2, flt: { type: 'bandpass', f: 400, f1: 2400, q: 1.2, dur: 0.3 }, dest: d });
    for (var i = 0; i < 2; i++) tk(t + 0.1 + i * 0.09, rnd(1800, 3000), 3, 0.012, 0.1, d);
    thud(t + 0.24, 130, 70, 0.08, 0.35, d);
    tone({ t: t + 0.22, type: 'triangle', f: 587.3, d: 0.4, a: 0.008, v: 0.09, dest: d });
    tone({ t: t + 0.32, type: 'triangle', f: 880, d: 0.6, a: 0.008, v: 0.09, dest: d });
    tone({ t: t + 0.32, f: 1760, d: 0.3, a: 0.005, v: 0.015, dest: d });
  };
  var ABIL4 = { eye: 1.26, suppress: 0.75, focus: 1, tip: 1.5, medic: 1.12, oops: 0.84 };
  SFX.abilityOn = function (t, o, I, p, vol) {
    // an ability firing (o.kind: eye / suppress / focus / tip / medic / oops, each at its own pitch): a kick, a quick rise, a shimmer
    var P = put(t, 1.4, vol, 0.3), d = P.d, k = (ABIL4[o.kind] || 1) * PK(o); t = P.t;
    thud(t, 90, 45, 0.4, 0.5, d);
    tone({ t: t, type: 'triangle', f: 300 * k, f1: 1500 * k, sweep: 0.18, d: 0.08, a: 0.16, v: 0.07, flt: { type: 'lowpass', f: 900, f1: 5000, dur: 0.18 }, dest: d });
    noise({ t: t, buf: S.pink, d: 0.08, a: 0.17, v: 0.14, flt: { type: 'bandpass', f: 500, f1: 4200, q: 1.5, dur: 0.2 }, dest: d });
    bell(t + 0.17, 2093 * k, [[1, 1, 1], [2, 0.3, 0.6], [3.01, 0.15, 0.4]], 0.6, 0.06, { dest: d });
    bell(t + 0.23, 3136 * k, [[1, 1, 1], [2, 0.2, 0.5]], 0.5, 0.03, { dest: d });
  };
  SFX.hitMarker = function (t, o, I, p, vol) {
    // your round landed: one dry tick (o.head: a brighter double tick)
    var P = put(t, 0.2, vol, 0), d = P.d, k = (o.head ? 1.5 : 1) * PK(o, 0.5);
    tk(t, 2400 * k, 4, 0.016, 0.5, d); tone({ t: t, f: 1800 * k, f1: 1500 * k, d: 0.02, a: 0.0005, v: 0.1, dest: d });
    if (o.head) tk(t + 0.035, 3900, 5, 0.014, 0.4, d);
  };
  SFX.killMarker = function (t, o, I, p, vol) {
    // he is down: a tick with weight under it and a small bright ring
    var P = put(t, 0.6, vol, 0.08), d = P.d;
    tk(t, 1800, 3, 0.018, 0.5, d); thud(t, 200, 90, 0.08, 0.5, d);
    tk(t + 0.03, 3600, 4, 0.012, 0.3, d);
    bell(t + 0.03, 2637, [[1, 1, 1], [2.01, 0.3, 0.5]], 0.28, 0.07, { dest: d });
  };

  /* ---- the helicopter. The turbine and the rotor are loops (heliTurbine, heliRotor): these are the moments around them */
  SFX.heliStart = function (t, o, I, p, vol) {
    // the start: the battery relay, the igniters ticking, the starter winding the compressor up, the light-off ("whoomf"), the
    // turbine finding its idle while the blades start to swing, each "whop" sooner than the last. About 7.5 s (o.duration scales it);
    // the loops take over from there
    var s = clamp((o.duration != null ? o.duration : 7.5) / 7.5, 0.4, 1.6), P = put(t, 8 * s, vol, 0.12), d = P.d; t = P.t;
    tk(t, 1800, 2, 0.02, 0.2, d); tone({ t: t, f: 240, f1: 180, d: 0.04, a: 0.001, v: 0.15, dest: d });
    tone({ t: t + 0.4 * s, type: 'square', f: 4.3, d: 0.2, hold: 2.5 * s, a: 0.02, v: 0.22, flt: { type: 'highpass', f: 3000, q: 0.7 }, dest: d });                    // igniters
    tone({ t: t + 0.5 * s, type: 'sawtooth', f: 170, f1: 540, sweep: 3 * s, d: 0.6, hold: 2.6 * s, a: 0.3, v: 0.07, flt: { type: 'bandpass', f: 1200, q: 1.5 }, dest: d });  // the starter
    tone({ t: t + 0.6 * s, f: 800, f1: 3400, sweep: 4.4 * s, d: 0.5, hold: 4 * s, a: 0.8, v: 0.012, dest: d });                                                          // the compressor
    laterZ(t + 2.6 * s, function (x) {
      noise({ t: x, buf: S.brown, d: 0.9, a: 0.08, v: 0.5, flt: { type: 'lowpass', f: 520, f1: 200, dur: 0.8 }, dest: d }); thud(x, 70, 45, 0.6, 0.4, d);               // light-off
      noise({ t: x, buf: S.pink, d: 1.2, hold: 0.8 * s, a: 3.4 * s, v: 0.12, flt: { type: 'bandpass', f: 1800, f1: 3200, q: 0.9, dur: 4 * s }, dest: d });                // the roar coming up
      tone({ t: x + 1.4 * s, f: 3400, f1: 5200, sweep: 3 * s, d: 0.8, hold: 2.4 * s, a: 0.6, v: 0.008, dest: d });
    });
    var at = t + 3.1 * s, gap = 0.85 * s, i = 0, whop = function (x, k) { noise({ t: x, buf: S.pink, d: 0.13, a: 0.03, v: 0.16 + 0.14 * k, flt: { type: 'lowpass', f: 380 + 300 * k, q: 0.8 }, dest: d }); tone({ t: x, f: 62, f1: 40, d: 0.12, a: 0.01, v: 0.2 + 0.2 * k, dest: d }); };
    while (at < t + 7.6 * s && i < 26) { (function (a, k) { laterZ(a, function (x) { whop(x, k); }); })(at, Math.min(1, i / 14)); at += gap; gap = Math.max(0.12, gap * 0.87); i++; }
  };
  // the cockpit's small speaker
  function cockpit(t, d, vol) { return chainIn(t, d, [['highpass', 420, 0.8], ['peaking', 2200, 1.2, 4], ['lowpass', 4600, 0.8]], null, 0.04, 0, vol); }
  SFX.heliAlarm = function (t, o, I, p, vol) {
    // the master caution: three urgent beeps. o.kind 'low' (low rotor rpm: a slow warble), 'fire' (fast and high)
    var d = cockpit(t, 1.2, vol), i, w = S.wSoft;
    if (o.kind === 'low') { for (i = 0; i < 4; i++) tone({ t: t + i * 0.2, wave: w, f: i & 1 ? 560 : 720, d: 0.02, hold: 0.16, a: 0.006, v: 0.06, dest: d }); return; }
    if (o.kind === 'fire') { for (i = 0; i < 6; i++) tone({ t: t + i * 0.085, wave: w, f: 2250, d: 0.012, hold: 0.045, a: 0.003, v: 0.055, dest: d }); return; }
    for (i = 0; i < 3; i++) { tone({ t: t + i * 0.17, wave: w, f: 1480, d: 0.015, hold: 0.085, a: 0.004, v: 0.06, dest: d }); tone({ t: t + i * 0.17, f: 2960, d: 0.015, hold: 0.085, a: 0.004, v: 0.012, dest: d }); }
  };
  SFX.heliHit = function (t, o, I, p, vol) {
    // rounds walking across the airframe: thunks through the skin, sheet metal ringing, one singing off
    var P = put(t, 1, vol, 0.1), d = P.d, n = 1 + Math.round(I * 2), at = P.t;
    for (var i = 0; i < n; i++) {
      thud(at, rnd(140, 220), 70, 0.07, 0.6, d); tk(at, 4000, 1.5, 0.01, 0.3, d);
      bell(at, rnd(700, 1400), [[1, 1, 1], [2.3, 0.5, 0.6], [3.7, 0.3, 0.4]], 0.18, 0.1, { dest: d });
      at += rnd(0.04, 0.09);
    }
    if (Math.random() < 0.4) wob({ t: at, type: 'triangle', f: rnd(2800, 3800), f1: 1200, sweep: 0.25, d: 0.25, a: 0.004, v: 0.04, lfo: 40, depth: 60, dest: d });
  };
  SFX.heliCrash = lean(function (t, o, I, p, vol) {
    // a helicopter going in: the airframe folding, the blades thrashing themselves to pieces, the turbine dying, then the fuel
    var P = put(t, 7, vol, 0.25), d = P.d, n = P.near, i; t = P.t;
    tone({ t: t, f: 60, f1: 22, sweep: 0.9, d: 1.6, a: 0.003, v: 1, dest: d });
    noise({ t: t, buf: S.brown, d: 1.4, a: 0.004, v: 0.9, flt: { type: 'lowpass', f: 400 + 1400 * n, f1: 90, dur: 1.2 }, dest: d });
    noise({ t: t, d: 0.25, a: 0.001, v: 0.6 * n, flt: { type: 'bandpass', f: 1500, q: 0.6 }, dest: d });
    if (n > 0.2) {
      creak(t, 0.7, 320, 0.35 * n, 0, { r0: 60, r1: 25, q: 6, verb: 0, dest: d });
      for (i = 0; i < 3; i++) { var w = t + 0.12 + i * rnd(0.16, 0.24); noise({ t: w, buf: S.pink, d: 0.09, a: 0.002, v: 0.5 * n, flt: { type: 'bandpass', f: 900, f1: 400, q: 0.8, dur: 0.08 }, dest: d }); bell(w, rnd(420, 620), [[1, 1, 1], [2.3, 0.6, 0.6], [3.8, 0.3, 0.4]], 0.3, 0.14 * n, { dest: d }); }
      tone({ t: t, f: 3000, f1: 300, sweep: 1.4, d: 1.4, a: 0.05, v: 0.03 * n, dest: d });
    }
    laterZ(t + 0.85, function (x) { costK = 0.4; try { blast4({ t: x, d: d, near: P.near, far: P.far, dist: P.dist }, 1, o); } finally { costK = 1; } });
    if (n > 0.3) laterL(t + 1.6, function (x) { for (var j = 0; j < 6; j++) { var a = x + Math.pow(Math.random(), 0.8) * 1.8; if (j & 1) tk(a, rnd(900, 3200), 2.5, rnd(0.02, 0.06), rnd(0.12, 0.25) * n, d); else bell(a, rnd(700, 2400), [[1, 1, 1], [2.5, 0.4, 0.5]], 0.2, 0.05 * n, { dest: d }); } });
  });
  SFX.lockTone = function (t, o, I, p, vol) {
    // somebody's radar finding you: one beep per call, higher and shorter as the lock tightens (o.intensity 0..1; the caller repeats it faster)
    var u = o.intensity != null ? I : 0.3, d = cockpit(t, 0.4, vol), f = 950 + 900 * u;
    tone({ t: t, wave: S.wSoft, f: f, d: 0.012, hold: 0.05 - 0.022 * u, a: 0.003, v: 0.06, dest: d });
    tone({ t: t, f: f * 2, d: 0.012, hold: 0.04 - 0.02 * u, a: 0.003, v: 0.01, dest: d });
  };
  SFX.lockWarn = function (t, o, I, p, vol) {
    // a missile is in the air: the fast two-note warble
    var d = cockpit(t, 0.8, vol);
    for (var i = 0; i < 6; i++) tone({ t: t + i * 0.068, type: 'square', f: i & 1 ? 1900 : 2450, d: 0.01, hold: 0.05, a: 0.002, v: 0.04, flt: { type: 'lowpass', f: 6000 }, dest: d });
  };

  SFX.flare = lean(function (t, o, I, p, vol) {
    // decoy flares punched out of the dispenser (o.intensity: how many, 1..4): each a "thup", then the magnesium tearing and spitting as it falls away
    var P = put(t, 3, vol, 0.1), d = P.d, n = 1 + Math.round(I * 3), x = P.t;
    for (var i = 0; i < n; i++) {
      thud(x, 210, 80, 0.07, 0.5, d); noise({ t: x, buf: S.pink, d: 0.07, a: 0.002, v: 0.5, flt: { type: 'bandpass', f: 1100, f1: 500, q: 0.9, dur: 0.06 }, dest: d });
      noise({ t: x + 0.02, d: 0.9, a: 0.04, v: 0.1, flt: { type: 'bandpass', f: 5200, f1: 2600, q: 0.8, dur: 1 }, dest: d });
      x += rnd(0.09, 0.14);
    }
    arc(P.t + 0.08, 1.6, 4200, 0.16, { rate: 34, q: 0.7, f1: 2200, a: 0.05, hold: 0.5, dest: d });
  });
  SFX.hookClunk = function (t, o, I, p, vol) {
    // the cargo hook: the jaw snapping shut round the ring, the keeper dropping, the slings taking up (o.open: the release - the jaw springs back)
    var P = put(t, 1.2, vol, 0.12), d = P.d, k = rnd(0.92, 1.08); t = P.t;
    if (o.open) { tk(t, 2600 * k, 2, 0.02, 0.5, d); thud(t, 190, 100, 0.07, 0.5, d); bell(t + 0.01, 980 * k, [[1, 1, 1], [2.4, 0.5, 0.6], [4.1, 0.3, 0.4]], 0.3, 0.08, { dest: d }); wob({ t: t + 0.03, type: 'triangle', f: 420, f1: 250, sweep: 0.25, d: 0.25, a: 0.004, v: 0.06, lfo: 28, depth: 90, dest: d }); return; }
    thud(t, 130, 52, 0.16, 0.95, d); noise({ t: t, buf: S.pink, d: 0.09, a: 0.001, v: 0.7, flt: { type: 'lowpass', f: 1500, f1: 400, dur: 0.08 }, dest: d }); tk(t, 3100 * k, 1.5, 0.012, 0.4, d);
    bell(t, 410 * k, [[1, 1, 1], [2.3, 0.6, 0.7], [3.8, 0.4, 0.5], [5.9, 0.2, 0.3]], 0.55, 0.14, { dest: d });
    tk(t + 0.09, 2100 * k, 2.5, 0.014, 0.3, d); thud(t + 0.09, 240, 150, 0.04, 0.3, d);
    for (var i = 0; i < 2; i++) bell(t + 0.16 + i * rnd(0.05, 0.1), rnd(1700, 2900), [[1, 1, 1]], 0.08, 0.035, { dest: d });
  };
  SFX.jetFlyby = lean(function (t, o, I, p, vol) {
    // a jet going over (o.duration, default 5 s): the whine ahead of it, the roar arriving late, tearing across the sky and rolling away, an octave lower
    var D = clamp(o.duration != null ? o.duration : 5, 1.5, 14), P = put(t, D + 2, vol, 0.2, true), d = P.d, side = HP.pan >= 0 ? 1 : -1; t = P.t;
    if (P.pn) { P.pn.pan.setValueAtTime(-0.8 * side, t); P.pn.pan.linearRampToValueAtTime(0.8 * side, t + D); }
    tone({ t: t, f: 3900, f1: 2100, sweep: D * 0.75, lin: true, d: D * 0.3, hold: D * 0.1, a: D * 0.4, v: 0.012, dest: d });
    noise({ t: t, buf: S.pink, d: D * 0.55, hold: D * 0.08, a: D * 0.4, v: 0.75, flt: { type: 'bandpass', f: 2300, f1: 380, q: 0.5, dur: D * 0.95 }, dest: d });
    noise({ t: t + D * 0.2, buf: S.brown, d: D * 0.6, hold: D * 0.1, a: D * 0.25, v: 0.9, flt: { type: 'lowpass', f: 700, f1: 140, dur: D * 0.8 }, dest: d });
    arc(t + D * 0.36, D * 0.35, 1600, 0.2, { rate: 26, q: 0.6, f1: 500, a: D * 0.06, dest: d });
  });

  /* ---- the yard: the crane's magnet, the crusher, steel giving way */
  SFX.craneMagnet = lean(function (t, o, I, p, vol) {
    // the electromagnet. o.kind 'on' (default): the contactor, the coil's hum swelling, loose iron jumping to the plate; 'off': the
    // contactor again and the hum collapsing; 'grab': a car coming up against it
    var P = put(t, 2.4, vol, 0.15), d = P.d, k = o.kind; t = P.t;
    tk(t, 1700, 2, 0.02, 0.5, d); thud(t, 180, 90, 0.06, 0.5, d);
    if (k === 'off') { tone({ t: t, type: 'sawtooth', f: 120, f1: 55, sweep: 0.35, d: 0.4, a: 0.004, v: 0.22, flt: { type: 'lowpass', f: 900, f1: 200, dur: 0.35 }, dest: d }); return; }
    if (k === 'grab') {
      thud(t, 95, 38, 0.3, 1, d); noise({ t: t, buf: S.pink, d: 0.25, a: 0.002, v: 0.8, flt: { type: 'lowpass', f: 2200, f1: 300, dur: 0.2 }, dest: d });
      bell(t, rnd(190, 260), [[1, 1, 1], [2.2, 0.7, 0.7], [3.6, 0.5, 0.5], [5.4, 0.3, 0.4]], 0.9, 0.16, { dest: d });
      for (var j = 0; j < 3; j++) tk(t + 0.05 + rnd(0, 0.3), rnd(1500, 4200), 3, 0.014, rnd(0.1, 0.2), d);
      return;
    }
    tone({ t: t + 0.03, type: 'sawtooth', f: 120, d: 0.5, hold: 1.2, a: 0.25, v: 0.16, flt: { type: 'lowpass', f: 300, f1: 1100, dur: 1 }, dest: d });
    tone({ t: t + 0.03, type: 'square', f: 240.6, d: 0.5, hold: 1.2, a: 0.4, v: 0.03, flt: { type: 'bandpass', f: 1900, q: 1.5 }, dest: d });
    thud(t + 0.03, 60, 60, 1.6, 0.3, d);
    for (var i = 0; i < 4; i++) { var x = t + 0.2 + rnd(0, 0.7); tk(x, rnd(2200, 5200), 3, 0.01, rnd(0.08, 0.2), d); if (i < 2) bell(x, rnd(900, 2400), [[1, 1, 1]], 0.1, 0.03, { dest: d }); }
  });
  SFX.carCrush = lean(function (t, o, I, p, vol) {
    // o.kind 'drop': a car let go from the magnet - it lands on its roof, the glass goes, it rocks once. Default: the crusher closing
    // on a wreck (about 3 s): the pump straining, the roof folding in stages, glass popping, the pack settling
    var P = put(t, 4, vol, 0.2), d = P.d, n = P.near, i; t = P.t;
    if (o.kind === 'drop') {
      thud(t, 78, 28, 0.5, 1, d); noise({ t: t, buf: S.brown, d: 0.6, a: 0.003, v: 1, flt: { type: 'lowpass', f: 300 + 1900 * n, f1: 110, dur: 0.5 }, dest: d });
      noise({ t: t, buf: S.pink, d: 0.3, a: 0.002, v: 0.8 * n, flt: { type: 'bandpass', f: 1300, q: 0.6 }, dest: d });
      bell(t, rnd(150, 210), [[1, 1, 1], [2.3, 0.7, 0.7], [3.9, 0.5, 0.5], [6.2, 0.25, 0.4]], 0.8, 0.14 * n, { dest: d });
      if (n > 0.2) { arc(t + 0.03, 0.5, 6000, 0.25 * n, { rate: 40, q: 0.8, a: 0.01, hold: 0.15, dest: d }); for (i = 0; i < 4; i++) bell(t + 0.05 + Math.pow(Math.random(), 1.5) * 0.6, rnd(2800, 7000), [[1, 1, 1]], rnd(0.05, 0.12), rnd(0.03, 0.06) * n, { dest: d }); }
      thud(t + 0.42, 90, 45, 0.2, 0.45, d); creak(t + 0.3, 0.5, 280, 0.2 * n, 0, { r0: 40, r1: 18, q: 6, verb: 0, dest: d });
      return;
    }
    tone({ t: t, type: 'sawtooth', f: 148, f1: 118, sweep: 2.6, d: 0.4, hold: 2.4, a: 0.2, v: 0.1, flt: { type: 'bandpass', f: 600, q: 1.2 }, dest: d });       // the hydraulic pump, pulled down by the load
    noise({ t: t, buf: S.brown, d: 0.5, hold: 2.3, a: 0.3, v: 0.5, flt: { type: 'lowpass', f: 180 }, dest: d });
    for (i = 0; i < 5; i++) {
      var x = t + 0.3 + i * 0.48 + rnd(0, 0.15), f = rnd(150, 420);
      noise({ t: x, buf: S.pink, d: rnd(0.15, 0.3), a: 0.003, v: rnd(0.5, 0.85), flt: { type: 'lowpass', f: rnd(1400, 3200), f1: 300, dur: 0.25 }, dest: d });
      thud(x, rnd(90, 140), 45, 0.18, 0.6, d);
      bell(x, f, [[1, 1, 1], [2.3, 0.6, 0.6], [3.7, 0.4, 0.5]], rnd(0.3, 0.6), 0.1 * (0.3 + 0.7 * n), { dest: d });
      if (n > 0.2 && (i & 1)) creak(x + 0.05, rnd(0.25, 0.4), rnd(300, 620), 0.22 * n, 0, { r0: rnd(60, 90), r1: rnd(20, 35), q: 7, verb: 0, dest: d });
      if (n > 0.3 && i < 3) for (var j = 0; j < 2; j++) bell(x + rnd(0, 0.25), rnd(3000, 7200), [[1, 1, 1]], rnd(0.04, 0.1), rnd(0.03, 0.06) * n, { dest: d });
    }
    thud(t + 2.75, 70, 34, 0.4, 0.8, d); tk(t + 2.75, 1500, 1.5, 0.03, 0.4, d);
    noise({ t: t + 2.8, d: 0.5, a: 0.02, v: 0.14, flt: { type: 'highpass', f: 3000, f1: 800, dur: 0.5 }, dest: d });                                               // the rams letting the pressure go
  });
  SFX.metalGroan = lean(function (t, o, I, p, vol) {
    // big steel giving way slowly (the scaffold over the wash, a crane's jib, the POD's floor tearing free): a groan that climbs as the
    // load shifts, shudders, rivets letting go. o.duration (default 2.2 s)
    var D = clamp(o.duration != null ? o.duration : 2.2, 0.6, 8), P = put(t, D + 1, vol, 0.3), d = P.d, k = PK(o) * rnd(0.9, 1.1); t = P.t;
    creak(t, D, 190 * k, 0.9, 0, { r0: 22, r1: 46, q: 10, wob: 1.2, verb: 0, dest: d });
    creak(t + D * 0.15, D * 0.8, 430 * k, 0.6, 0, { r0: 34, r1: 70, q: 12, wob: 2.4, verb: 0, dest: d });
    tone({ t: t, type: 'triangle', f: 74 * k, f1: 96 * k, sweep: D, d: D * 0.5, hold: D * 0.3, a: D * 0.2, v: 0.16, dest: d });
    noise({ t: t, buf: S.brown, d: D * 0.6, hold: D * 0.2, a: D * 0.2, v: 0.3, flt: { type: 'bandpass', f: 330, q: 0.6 }, dest: d });
    for (var i = 0; i < 2 + Math.round(I * 2); i++) { var x = t + D * rnd(0.3, 0.95); tk(x, rnd(1500, 3600), 2.5, 0.016, rnd(0.2, 0.4), d); bell(x, rnd(500, 1300), [[1, 1, 1], [2.5, 0.5, 0.6]], 0.25, 0.06, { dest: d }); }
  });

  /* ---- the club and the POD */
  SFX.vaultClamp = function (t, o, I, p, vol) {
    // one of the POD's floor clamps. Default: it lets go - the pressure bleeding off, the pin drawn, the jaw dropping open with a
    // clang that runs through the platform. o.open === false: it bites (the alarm trips): a hiss and a slam
    var P = put(t, 1.6, vol, 0.2), d = P.d, k = rnd(0.94, 1.06); t = P.t;
    if (o.open === false) { noise({ t: t, d: 0.14, a: 0.01, v: 0.18, flt: { type: 'highpass', f: 2800 }, dest: d }); t += 0.12; thud(t, 105, 40, 0.22, 1, d); noise({ t: t, buf: S.pink, d: 0.12, a: 0.001, v: 0.8, flt: { type: 'lowpass', f: 1800, f1: 400, dur: 0.1 }, dest: d }); bell(t, 300 * k, [[1, 1, 1], [2.3, 0.6, 0.7], [3.8, 0.4, 0.5]], 0.6, 0.12, { dest: d }); return; }
    noise({ t: t, d: 0.28, a: 0.015, v: 0.2, flt: { type: 'bandpass', f: 4200, f1: 1800, q: 0.8, dur: 0.3 }, dest: d });
    tone({ t: t + 0.05, type: 'sawtooth', f: 90, f1: 150, sweep: 0.22, d: 0.08, hold: 0.16, a: 0.03, v: 0.05, flt: { type: 'bandpass', f: 700, q: 2 }, dest: d });
    var s = t + 0.3;
    tk(s, 2300 * k, 2, 0.016, 0.5, d); thud(s, 150, 60, 0.12, 0.8, d);
    bell(s + 0.06, 360 * k, [[1, 1, 1], [2.2, 0.7, 0.7], [3.6, 0.45, 0.5], [5.7, 0.25, 0.4]], 0.8, 0.14, { dest: d });
    thud(s + 0.06, 80, 36, 0.25, 0.7, d); noise({ t: s + 0.06, buf: S.pink, d: 0.1, a: 0.001, v: 0.5, flt: { type: 'lowpass', f: 1500, f1: 350, dur: 0.08 }, dest: d });
  };
  SFX.radioChirp = function (t, o, I, p, vol) {
    // the radio keying up: squelch opening and the chirp (o.kind 'out': the roger beep and the squelch tail closing)
    var d = chainIn(t, 0.5, [['highpass', 480, 0.8], ['peaking', 1900, 1.1, 5], ['lowpass', 3600, 0.9]], S.cSoft, 0, 0, 0.5 * vol);
    if (o.kind === 'out') { tone({ t: t, wave: S.wSoft, f: 1560, d: 0.02, hold: 0.07, a: 0.004, v: 0.3, dest: d }); noise({ t: t + 0.1, d: 0.09, a: 0.004, v: 0.5, flt: { type: 'bandpass', f: 2200, q: 0.7 }, dest: d }); tk(t + 0.2, 1400, 2, 0.012, 0.5, d); return; }
    tk(t, 1400, 2, 0.012, 0.5, d); noise({ t: t + 0.01, d: 0.05, a: 0.004, v: 0.4, flt: { type: 'bandpass', f: 2200, q: 0.7 }, dest: d });
    tone({ t: t + 0.05, wave: S.wSoft, f: 1180, f1: 1750, sweep: 0.05, d: 0.02, hold: 0.045, a: 0.004, v: 0.3, dest: d });
  };
  SFX.crowdPanic = lean(function (t, o, I, p, vol) {
    // the party at the first shot: one scream, then the whole room - screams in every direction, a tray of glasses, chairs going
    // over, heels running for the doors (about 4 s; o.intensity: how many)
    var P = put(t, 5, vol, 0.3), d = P.d, n = 3 + Math.round(I * 3), i; t = P.t;
    noise({ t: t + 0.25, buf: S.pink, d: 2.6, hold: 0.8, a: 0.4, v: 0.3, flt: { type: 'bandpass', f: 950, q: 0.8 }, flt2: { type: 'peaking', f: 2100, q: 1, g: 5 }, dest: d });
    var sc = function (x, j) {
      var fem = j % 3 !== 2, f0 = fem ? rnd(640, 1080) : rnd(220, 330), len = fem ? rnd(0.5, 1.2) : rnd(0.3, 0.5);
      var F = fem ? [[950, 3, 16], [1650, 4, 12], [3000, 5, 9]] : [[680, 3, 15], [1150, 4, 12], [2500, 5, 8]];
      vox(x, { f0: f0, syl: [[0, len, 0.9, fem ? 0.84 : 0.8, 1, 0.5]], form: F, form2: [[F[0][0] * 0.92], [F[1][0] * 1.08], [F[2][0]]], tilt: 5200, atk: 0.04, rough: fem ? 55 : 35, roughRate: 14, vib: [rnd(5, 7), fem ? 45 : 20], v: fem ? 0.08 : 0.13, pan: rnd(-0.9, 0.9), dest: d });
    };
    sc(t, 0);
    for (i = 1; i < n; i++) (function (j) { laterL(t + 0.3 + (j - 1) * 0.42 + rnd(0, 0.3), function (x) { sc(x, j); }); })(i);
    laterL(t + 0.7, function (x) {
      noise({ t: x, d: 0.3, a: 0.002, v: 0.25, flt: { type: 'highpass', f: 3500 }, dest: d });
      for (var j = 0; j < 5; j++) bell(x + Math.pow(Math.random(), 1.4) * 0.6, rnd(2800, 6500), [[1, 1, 1], [1.6, 0.4, 0.5]], rnd(0.06, 0.16), rnd(0.03, 0.06), { dest: d });
    });
    laterL(t + 1.1, function (x) {
      for (var j = 0; j < 3; j++) { var a = x + j * rnd(0.3, 0.6); thud(a, 160, 70, 0.1, 0.4, d); tk(a, 900, 1.5, 0.04, 0.3, d); }                       // chairs
      for (j = 0; j < 9; j++) { var b = x + j * 0.14 + rnd(0, 0.05); tk(b, rnd(1700, 2300), 3, 0.01, 0.1 * (1 - j / 11), d); }                              // heels
    });
  });
  SFX.sprayCan = lean(function (t, o, I, p, vol) {
    // Dolev signing the tail boom: the ball rattling in the can, then the hiss in strokes (o.duration: how long he sprays, default 1.6 s)
    var D = clamp(o.duration != null ? o.duration : 1.6, 0.2, 8), P = put(t, D + 1.2, vol, 0.05), d = P.d, x = P.t, i;
    for (i = 0; i < 6; i++) { if (i & 1) bell(x, rnd(2700, 3300), [[1, 1, 1]], 0.03, 0.07, { dest: d }); tk(x, 4200, 3, 0.006, 0.14, d); x += rnd(0.06, 0.09); }
    x += 0.12;
    var end = x + D; i = 0;
    while (x < end && i < 5) { var len = Math.min(end - x, rnd(0.35, 0.75)); noise({ t: x, d: 0.05, hold: len, a: 0.02, v: 0.16, flt: { type: 'bandpass', f: 6200, q: 0.6 }, flt2: { type: 'highpass', f: 3000 }, dest: d }); x += len + rnd(0.1, 0.2); i++; }
  });
  SFX.cashRiffle = function (t, o, I, p, vol) {
    // a brick of notes run past the thumb, and dropped on the pile
    var P = put(t, 1, vol, 0.05), d = P.d; t = P.t;
    arc(t, 0.34, 3400, 0.3, { rate: 46, q: 0.9, f1: 5200, a: 0.01, hold: 0.24, dest: d });
    noise({ t: t, d: 0.3, a: 0.05, v: 0.05, flt: { type: 'bandpass', f: 2400, f1: 4200, q: 1, dur: 0.3 }, dest: d });
    thud(t + 0.42, 170, 80, 0.07, 0.4, d); noise({ t: t + 0.42, buf: S.pink, d: 0.05, a: 0.001, v: 0.3, flt: { type: 'lowpass', f: 1600 }, dest: d });
  };
  SFX.shipHorn = function (t, o, I, p, vol) {
    // Sunny's cousin's ship: two great reeds a fourth apart, leaning into the note and rolling back off the cranes (o.duration, default 2.6 s)
    var D = clamp(o.duration != null ? o.duration : 2.6, 0.5, 8), P = put(t, D + 3, vol, 0.5), d = P.d, k = PK(o); t = P.t;
    [[77.8, 1], [103.8, 0.7], [155.6, 0.35]].forEach(function (n, i) {
      tone({ t: t, type: 'sawtooth', f: n[0] * k * 0.94, f1: n[0] * k, sweep: 0.3, d: 0.9, hold: D, a: 0.12, v: 0.2 * n[1], det: i * 5 - 4, flt: { type: 'lowpass', f: 260, f1: 900, q: 0.8, dur: 0.4 }, dest: d, echo: 0.4 });
    });
    tone({ t: t, type: 'square', f: 38.9 * k, d: 0.9, hold: D, a: 0.2, v: 0.12, flt: { type: 'lowpass', f: 160 }, dest: d });
    noise({ t: t, buf: S.pink, d: 0.8, hold: D, a: 0.2, v: 0.05, flt: { type: 'bandpass', f: 900, q: 0.8 }, dest: d });
  };

  /* ---------------------------------------------------------------- mission 4: HAudio.loop(name, o) -> { set(o), stop(fade) } | null
     Any number of continuous sounds at once, each a handle of its own (unlike engine() / heli(), which are one voice each).
     o: { x, y, z } (world metres, the listener = Heist.camera) or { dist, pan }; level 0..2; rate 0..1 (rpm / speed / pitch; for
     gunAuto the rate of fire in rounds per minute / 1000); load 0..1; cabin 0..1 (heard from inside); kind; pitch (x); occl 0..1.
     set(o) changes what it is given and keeps the rest; it returns false once the handle has ended (stop(), stopAll(), a new audio
     context) and true otherwise. A handle that is not set for 0.5 s fades out and sleeps (a paused game); the next set() wakes it.
     Each name has a cap of real voices (the nearest / loudest win; the others are silent handles that take over when there is
     room). Distance does the level, the air's lowpass, the wet share and - for the things that fly and drive - the doppler shift,
     from the handle's own movement between two set() calls. */
  var LOOPS = {}, LOOPN = [], loopId = 0;
  var LQ = { dist: 0, pan: 0, pos: false }, LKEYS = ['level', 'rate', 'load', 'cabin', 'kind', 'pitch', 'occl'];
  function loopSet(h, o, t) {
    var p = h.p, def = h.def, hr = HEAR[def.cls], i;
    for (i = 0; i < LKEYS.length; i++) if (o[LKEYS[i]] != null) p[LKEYS[i]] = o[LKEYS[i]];
    if (o.dist != null) { p.dist = o.dist; p.pan = o.pan != null ? o.pan : 0; p.x = null; }
    else if (o.x != null) { p.x = o.x; p.y = o.y; p.z = o.z; p.dist = null; }
    else if (o.pan != null) p.pan = o.pan;
    h.seen = t;
    listen(p, LQ);
    var d = LQ.dist, occl = clamp(p.occl, 0, 1);
    if (def.dop && LQ.pos) {
      if (h.lastD == null) { h.lastD = d; h.lastT = t; }
      else if (t > h.lastT + 0.004) { var raw = -(d - h.lastD) / (t - h.lastT); if (Math.abs(raw) < 220) h.vel += (raw - h.vel) * Math.min(1, (t - h.lastT) * 7); else h.vel = 0; h.lastD = d; h.lastT = t; }
    }
    h.dist = d; h.pan = LQ.pan; h.far = sm01((d - hr[4]) / (hr[5] - hr[4]));
    h.g = d >= hr[2] ? 0 : levelAt(hr, d) * clamp(p.level != null ? p.level : 1, 0, 2) * (1 - 0.45 * occl);
    var v = h.v;
    if (v && v.dead) v = h.v = null;
    if (!v) { if (h.g < 0.004 || !loopRoom(h, t)) return; v = loopVoice(h, t); }
    else if (v.killAt) { v.killAt = 0; glide(v.out.gain, 1, t, 0.05); }       // it had dozed off: back
    glide(v.mix.gain, h.g * def.gain * (enabled() ? 1 : 0), t, 0.05);
    glide(v.pan.pan, h.pan * 0.85, t, 0.06);
    glide(v.air.frequency, Math.min(20000, airHz(hr, d, occl)), t, 0.1);
    glide(v.wet.gain, (def.wet || 0) * (1 + 3 * h.far), t, 0.2);
    def.set(v, p, t, (def.dop ? 343 / (343 - clamp(h.vel, -110, 110)) : 1) * clamp(p.pitch != null ? p.pitch : 1, 0.5, 2), h);
  }
  // is there a real voice for this handle? Under the cap: yes. At the cap: only by taking the quietest one's, if this one is clearly louder
  function loopRoom(h, t) {
    var n = 0, q = null, L = S.loops;
    for (var i = 0; i < L.length; i++) { var x = L[i]; if (x !== h && x.name === h.name && x.v && !x.v.dead && !x.v.killAt) { n++; if (!q || x.g < q.g) q = x; } }
    if (n < h.def.cap) return true;
    if (q && h.g > 1.6 * q.g) { vrelease(q.v, t, 0.03, 0.5); q.v = null; return true; }
    return false;
  }
  function loopVoice(h, t) {
    var def = h.def, c = S.ctx, v = V('L' + h.id + ':' + h.name);
    v.out = vg(v, 0); v.pan = vn(v, mkPan(c, 0)); v.air = vf(v, 'lowpass', 20000, 0.5); v.mix = vg(v, 0);
    v.mix.connect(v.air); v.air.connect(v.pan); v.pan.connect(v.out); v.out.connect(def.bat ? batBus() : S.contBus);
    v.wet = vg(v, 0, sfxVerbIn()); v.out.connect(v.wet);
    h.v = v;
    def.build(v, h.p, t);
    vstart(v, t);
    v.out.gain.setTargetAtTime(1, t, (def.atk || 0.04) / 3);
    return v;
  }
  function loopEnd(h, fade) {
    var v = h.v, t = now(), i = S.loops.indexOf(h);
    h.v = null; if (i >= 0) S.loops.splice(i, 1);
    if (!v || v.dead) return;
    var hold = h.def.end ? h.def.end(v, h, t) : 0;
    if (hold > 0) v.killAt = t + hold;                 // a tail rings out through the voice, then it goes
    else vrelease(v, t, fade / 3, fade + 0.6);
  }
  function loop(name, o) {
    if (!ready()) return null;
    var def = LOOPS[name]; if (!def) return null;
    batBus();                                                 // warm before the first round (see the battle bus)
    if (!S.loops) S.loops = [];
    if (S.loops.length >= 96) { var old = S.loops[0]; for (var i = 1; i < S.loops.length; i++) if (S.loops[i].seen < old.seen) old = S.loops[i]; old.ended = true; loopEnd(old, 0.1); }   // somebody forgot theirs
    var st = S, h = { name: name, def: def, p: {}, v: null, seen: now(), ended: false, id: ++loopId, lastD: null, lastT: 0, vel: 0, hold: 0, g: 0, dist: 0, pan: 0, far: 0 };
    h.set = function (o2) { if (h.ended || S !== st) return false; if (ready()) loopSet(h, o2 || h.p, now()); return true; };
    h.stop = function (fade) { if (h.ended) return; h.ended = true; if (S === st) loopEnd(h, fade != null ? clamp(fade, 0.01, 8) : 0.3); };
    S.loops.push(h); loopSet(h, o || {}, h.seen); wake();
    return h;
  }
  function la4Tick(t) {
    bedLAEvents(t);
    var L = S.loops; if (!L || !L.length) return;
    for (var i = L.length - 1; i >= 0; i--) {
      var h = L[i], v = h.v;
      if (h.hold) { if (t >= h.hold) { h.ended = true; loopEnd(h, 0.3); continue; } h.seen = t; }
      if (v && v.dead) v = h.v = null;
      if (!v) continue;
      if (t - h.seen > 0.5) { if (!v.killAt) vrelease(v, t, 0.12, 3); continue; }
      if (h.def.tick) h.def.tick(v, h, t);
    }
  }
  // stopAll(): every handle ends (its voice is faded with the others), the battle bus lets go of the old generation
  function la4Stop(old, t) {
    var L = S.loops || [];
    for (var i = 0; i < L.length; i++) { L[i].ended = true; L[i].v = null; }
    S.loops = [];
    if (old.bat) { var b = old.bat; glide(b.gain, 0, t, 0.03); S.reap.push({ at: t + 0.4, fn: function () { try { b.disconnect(); } catch (e) {} S.pn--; } }); }
    if (S.bat) S.bat.n = 0;
  }
  function la4Info() {
    if (!S) return null;
    var L = S.loops || [], real = 0; for (var i = 0; i < L.length; i++) if (L[i].v && !L[i].v.dead && !L[i].v.killAt) real++;
    return { loops: L.length, real: real, rounds: S.lon || 0, battle: S.bat ? +(S.bat.n * Math.exp(-Math.max(0, now() - S.bat.at) / 0.3)).toFixed(2) : 0 };
  }
  // a loop as a one-shot: sfx(name, { duration }) holds it for that long (the names are in sfxNames too)
  function loopBurst(name, dur) {
    return function (t, o, I, p, vol) {
      var q = {}; for (var k in o) q[k] = o[k];
      q.level = (o.level != null ? clamp(o.level, 0, 2) : 1) * vol;
      var h = loop(name, q); if (h) h.hold = t + clamp(o.duration != null ? o.duration : dur, 0.05, 30);
    };
  }

  /* ---- automatic fire: the rendered rounds at the weapon's rate, a little uneven like the real thing, and the tail when it stops */
  function shotsTick(v, h, t) {
    if (!enabled() || t - h.seen > 0.2) return;
    var B = v.B, per = 60 / v.rpm;
    if (v.next < t - 0.1) v.next = t + 0.004;
    while (v.next < t + 0.07) {
      bufShot(v.next, B.dry[(Math.random() * 3) | 0], v.k * rnd(0.97, 1.03), batK(v.next, h.g, h.dist <= 9) * rnd(0.8, 1) * (0.3 + 0.7 * (1 - h.far)), v.mix, true);
      v.last = v.next; v.shots++;
      v.next += per * rnd(0.96, 1.04);
    }
  }
  function shotsEnd(v, h, t) {
    if (v.ng) { glide(v.ng.gain, 0, t, 0.03); glide(v.gg.gain, 0, t, 0.03); }
    if (!v.shots || !enabled()) return 0;
    var G = v.B.G, at = Math.max(t, v.last) + 0.004;
    bufShot(at, v.B.tail, v.k, G.tl[2] * (1.1 + 1.4 * h.far), v.mix, true);
    return (at - t) + G.tl[1] * 1.05 + 0.12;       // the voice lives until the tail is 36 dB down, then goes
  }
  // gunAuto: kind 'pistol' | 'smg' | 'rifle' | 'lmg' | 'mounted' | 'shotgun' | 'sniper' | 'minigun'; rate = rounds per minute / 1000 (a
  // plain rpm is understood too). A 'mounted' gun asked for 950 rpm or more is the door minigun (gun.js clamps its 1500 rpm to 1).
  function miniBuild(v, t) {
    v.B = gunBufs('minigun'); v.next = t + 0.004; v.shots = 0; v.last = t; v.k = 1; v.rpm = 1500;
    v.nz = vnoise(v, S.pink, 1); v.bp = vf(v, 'bandpass', 1300, 0.7); v.nz.connect(v.bp); v.ng = vg(v, 0.2, v.mix); v.bp.connect(v.ng);
    v.gr = vo(v, 'sawtooth', 25); v.lp = vf(v, 'lowpass', 420, 0.8); v.gr.connect(v.lp); v.gg = vg(v, 0.2, v.mix); v.lp.connect(v.gg);
  }
  function miniSet(v, rpm, t, k, h) { v.rpm = rpm; v.k = k; glide(v.gr.frequency, rpm / 60 * k, t, 0.05); shotsTick(v, h, t); }
  function autoRate(r) { r = num(r, 0); return r > 4 ? r / 1000 : r; }
  LOOPS.gunAuto = { cls: 'g', cap: 8, gain: 1, wet: 0.1, bat: true, atk: 0.004,
    build: function (v, p, t) {
      v.mini = p.kind === 'minigun' || (p.kind === 'mounted' && autoRate(p.rate) >= 0.95);
      if (v.mini) { miniBuild(v, t); return; }
      v.B = gunBufs(GUNS[p.kind] ? p.kind : 'rifle'); v.next = t + 0.004; v.shots = 0; v.last = t; v.k = 1; v.rpm = v.B.G.rpm;
    },
    set: function (v, p, t, k, h) {
      if (v.mini) { miniSet(v, p.kind === 'minigun' && p.rate != null ? clamp(autoRate(p.rate), 0.6, 3.2) * 1000 : 1500, t, k, h); return; }
      v.rpm = p.rate != null ? clamp(autoRate(p.rate), 0.05, 1.6) * 1000 : v.B.G.rpm; v.k = k; shotsTick(v, h, t);
    },
    tick: shotsTick, end: shotsEnd };
  // the door minigun firing (rate 0..1 = 1300..3200 rounds a minute): the rounds fuse into one tearing note; a roar and a growl at the
  // rate of fire glue them
  LOOPS.minigunFire = { cls: 'g', cap: 3, gain: 1, wet: 0.08, bat: true, atk: 0.004,
    build: function (v, p, t) { miniBuild(v, t); },
    set: function (v, p, t, k, h) { miniSet(v, 1300 + 1900 * clamp(p.rate != null ? p.rate : 0.1, 0, 1), t, k, h); },
    tick: shotsTick, end: shotsEnd };
  function chopCurve() { if (!S.cChop) { var n = 256, cv = new Float32Array(n); for (var i = 0; i < n; i++) { var x = i / (n - 1) * 2 - 1; cv[i] = x > 0.1 ? Math.pow((x - 0.1) / 0.9, 2.2) : 0; } S.cChop = cv; } return S.cChop; }
  function spikeCurve() { if (!S.cSpike) { var n = 256, cv = new Float32Array(n); for (var i = 0; i < n; i++) { var x = i / (n - 1) * 2 - 1; cv[i] = x > 0.22 ? Math.pow((x - 0.22) / 0.78, 1.4) * 2.2 : 0; } S.cSpike = cv; } return S.cSpike; }
  // a pulse train for a gain: osc (saw / rotor wave) -> the chop curve -> dest (an AudioParam)
  function vpulse(v, type, f, dest) { var o = vo(v, type, f), sh = vn(v, S.ctx.createWaveShaper()); sh.curve = chopCurve(); o.connect(sh); sh.connect(dest); return o; }
  // the barrels spinning (before the first round, and winding down after): the motor's whine and six barrels cutting the air
  LOOPS.minigunSpin = { cls: 'm', cap: 3, gain: 1.5, wet: 0.05,
    build: function (v) {
      v.m = vo(v, 'sawtooth', 120); v.mb = vf(v, 'bandpass', 360, 3); v.m.connect(v.mb); v.mg = vg(v, 0.3, v.mix); v.mb.connect(v.mg);
      v.nz = vnoise(v, S.white, 1); v.nb = vf(v, 'bandpass', 2600, 1.2); v.nz.connect(v.nb); v.am = vg(v, 0); v.nb.connect(v.am); v.ag = vg(v, 0.5, v.mix); v.am.connect(v.ag);
      v.bl = vpulse(v, 'sawtooth', 60, v.am.gain);
    },
    set: function (v, p, t, k) { var r = clamp(p.rate != null ? p.rate : 1, 0, 1), f = (60 + 420 * r) * k; glide(v.m.frequency, f, t, 0.05); glide(v.mb.frequency, f * 3, t, 0.05); glide(v.bl.frequency, (5 + 45 * r) * 6 * k, t, 0.05); glide(v.mg.gain, 0.08 + 0.3 * r, t, 0.08); glide(v.ag.gain, 0.6 * r, t, 0.08); } };
  // a rocket on its way: the motor roaring and fluttering, the hiss, the low push (kind 'missile': a guided one - higher, with a whistle)
  function flyBuild(mis) {
    return function (v) {
      v.nz = vnoise(v, S.pink, 1); v.bp = vf(v, 'bandpass', mis ? 1500 : 900, 0.6); v.nz.connect(v.bp); v.am = vg(v, 0.65); v.bp.connect(v.am); v.ng = vg(v, 0.8, v.mix); v.am.connect(v.ng);
      v.fl = vnoise(v, S.smooth, mis ? 30 : 20); v.flG = vg(v, 0.35, v.am.gain); v.fl.connect(v.flG);
      v.hi = vnoise(v, S.white, 1); v.hp = vf(v, 'highpass', 3200, 0.7); v.hi.connect(v.hp); v.hg = vg(v, mis ? 0.16 : 0.1, v.mix); v.hp.connect(v.hg);
      v.lo = vnoise(v, S.brown, 1); v.ll = vf(v, 'lowpass', 190, 0.7); v.lo.connect(v.ll); v.lg = vg(v, mis ? 0.3 : 0.6, v.mix); v.ll.connect(v.lg);
      if (mis) { v.wh = vo(v, 'triangle', 1750); v.wg = vg(v, 0.035, v.mix); v.wh.connect(v.wg); v.bz = vo(v, 'sawtooth', 236); v.bb = vf(v, 'bandpass', 950, 2); v.bz.connect(v.bb); v.bg = vg(v, 0.1, v.mix); v.bb.connect(v.bg); }
    };
  }
  function flySet(mis) {
    return function (v, p, t, k) {
      glide(v.nz.playbackRate, k, t, 0.06); glide(v.hi.playbackRate, k, t, 0.06); glide(v.lo.playbackRate, k, t, 0.06); glide(v.bp.frequency, (mis ? 1500 : 900) * k, t, 0.06);
      if (mis) { glide(v.wh.frequency, 1750 * k, t, 0.06); glide(v.bz.frequency, 236 * k, t, 0.06); }
    };
  }
  LOOPS.rocketFly = { cls: 'e', cap: 4, gain: 0.55, wet: 0.08, dop: true, atk: 0.03, build: flyBuild(false), set: flySet(false) };
  LOOPS.missileFly = { cls: 'e', cap: 4, gain: 0.5, wet: 0.08, dop: true, atk: 0.03, build: flyBuild(true), set: flySet(true) };

  /* ---- the helicopters. Two loops per machine: the turbines (rate = N1, load = the collective pulled) and the rotor (rate = rotor
     rpm, load = blade slap in hard turns and descents). cabin 0..1 = heard from inside: the whine and the chop go dull, the thump is
     felt through the seat. Far away the air takes the whine first and the thump carries. Mission 3's heli() is a voice of its own. */
  LOOPS.heliTurbine = { cls: 'r', cap: 3, gain: 2.2, wet: 0.04, dop: true, atk: 0.2,
    build: function (v) {
      v.cabG = vg(v, 1, v.mix); v.cab = vf(v, 'lowpass', 20000, 0.6, v.cabG);
      v.wh1 = vo(v, 'sine', 6150); v.wh2 = vo(v, 'sine', 3075); v.whG = vg(v, 0.01, v.cab); v.wh1.connect(v.whG); v.w2 = vg(v, 0.5, v.whG); v.wh2.connect(v.w2);
      v.tn = vnoise(v, S.white, 1); v.tb = vf(v, 'bandpass', 3400, 1.6); v.tn.connect(v.tb); v.tG = vg(v, 0.03, v.cab); v.tb.connect(v.tG);
      v.ex = vnoise(v, S.pink, 1); v.eb = vf(v, 'bandpass', 520, 0.6); v.ex.connect(v.eb); v.eG = vg(v, 0.1, v.cab); v.eb.connect(v.eG);
      v.rb = vnoise(v, S.brown, 1); v.rl = vf(v, 'lowpass', 170, 0.7); v.rb.connect(v.rl); v.rG = vg(v, 0.2, v.cab); v.rl.connect(v.rG);
      v.gb = vo(v, 'sine', 1340); v.gG = vg(v, 0.005, v.cab); v.gb.connect(v.gG);
    },
    set: function (v, p, t, k) {
      var r = clamp(p.rate != null ? p.rate : 1, 0, 1.1), ld = clamp(p.load != null ? p.load : 0.4, 0, 1), cab = clamp(p.cabin, 0, 1), f = (1900 + 4250 * r) * (1 + 0.03 * ld) * k;
      glide(v.wh1.frequency, f, t, 0.15); glide(v.wh2.frequency, f / 2, t, 0.15); glide(v.gb.frequency, (430 + 910 * r) * k, t, 0.15); glide(v.tb.frequency, (1700 + 1700 * r) * k, t, 0.15);
      glide(v.tn.playbackRate, k, t, 0.15); glide(v.ex.playbackRate, k, t, 0.15);
      glide(v.whG.gain, 0.012 * r * r * (1 - 0.75 * cab), t, 0.2); glide(v.tG.gain, 0.035 * r * (0.7 + 0.6 * ld), t, 0.2); glide(v.eG.gain, 0.11 * r * (0.5 + ld), t, 0.2);
      glide(v.rG.gain, 0.2 * r * (0.6 + 0.8 * ld) * (1 + 0.9 * cab), t, 0.2); glide(v.gG.gain, 0.005 * r * (1 + 2 * cab), t, 0.2);
      glide(v.cab.frequency, 20000 * Math.pow(0.11, cab), t, 0.25); glide(v.cabG.gain, 1 - 0.6 * cab, t, 0.25);
    } };
  LOOPS.heliRotor = { cls: 'r', cap: 4, gain: 0.85, wet: 0.05, dop: true, atk: 0.15,
    build: function (v) {
      var c = S.ctx; if (!S.wRotor) S.wRotor = rotorWave(c); chopCurve();
      v.post = vg(v, 0.55, v.mix); v.sat = vn(v, c.createWaveShaper()); v.sat.curve = S.cSoft; v.sat.connect(v.post); v.all = vg(v, 1.5, v.sat);    // the blades' peaks rounded off
      v.cab = vf(v, 'lowpass', 20000, 0.6, v.all);
      v.rot = vo(v, S.wRotor, 23);
      v.thLp = vf(v, 'lowpass', 240, 0.8); v.rot.connect(v.thLp); v.thG = vg(v, 0.75, v.all); v.thLp.connect(v.thG);            // the thump (felt in the cabin too)
      v.ch = vnoise(v, S.pink, 1); v.chBp = vf(v, 'bandpass', 770, 0.5); v.ch.connect(v.chBp); v.chAm = vg(v, 0.4); v.chBp.connect(v.chAm); v.chG = vg(v, 0.9, v.cab); v.chAm.connect(v.chG);
      v.chSh = vn(v, c.createWaveShaper()); v.chSh.curve = S.cChop; v.rot.connect(v.chSh); v.chSh.connect(v.chAm.gain);          // the blade chop, gated by the same pulses
      v.tail = vo(v, 'sawtooth', 96); v.tBp = vf(v, 'bandpass', 460, 1.3); v.tail.connect(v.tBp); v.tG = vg(v, 0.07, v.cab); v.tBp.connect(v.tG);
      v.tAm = vg(v, 0.25, v.tG.gain); v.rot.connect(v.tAm);
      v.ws = vnoise(v, S.brown, 1); v.wl = vf(v, 'lowpass', 300, 0.6); v.ws.connect(v.wl); v.wG = vg(v, 0.2, v.cab); v.wl.connect(v.wG);     // the downwash
    },
    set: function (v, p, t, k, h) {
      var r = clamp(p.rate != null ? p.rate : 1, 0, 1.1), ld = clamp(p.load != null ? p.load : 0.3, 0, 1), cab = clamp(p.cabin, 0, 1), big = p.kind === 'light' ? 1.22 : p.kind === 'heavy' ? 0.86 : 1;
      var f = (3 + 20 * r) * big * k, lv = Math.min(1, r * 1.6);
      glide(v.rot.frequency, f, t, 0.12); glide(v.tail.frequency, (20 + 76 * r) * big * k, t, 0.12); glide(v.ch.playbackRate, k, t, 0.12);
      glide(v.thG.gain, 0.5 * lv * (0.7 + 0.3 * ld) * (1 + 0.35 * cab), t, 0.2); glide(v.thLp.frequency, 240 - 90 * cab, t, 0.2);
      glide(v.chG.gain, 1.5 * lv * (0.5 + 0.95 * ld) * (1 - 0.45 * cab) * (1 - 0.5 * h.far), t, 0.2); glide(v.chBp.frequency, 620 + 500 * ld, t, 0.2);
      glide(v.tG.gain, 0.07 * lv * (1 - 0.8 * cab), t, 0.2); glide(v.wG.gain, 0.2 * lv * (0.5 + 0.5 * ld), t, 0.2);
      glide(v.cab.frequency, 20000 * Math.pow(0.09, cab), t, 0.25); glide(v.post.gain, 0.55 * (1 - 0.5 * cab), t, 0.25);
    } };

  /* ---- the things on wheels: one engine voice with a profile per loop (rate = rpm 0..1, load = throttle). carEngine kinds: 'car',
     'van' (Sunny's: lower, rattly), 'pickup', 'suv', 'muscle', 'sport'. The stock engine() / skid() are the player's car in the home
     city and are switched off by the engine itself inside a module scene: LA's vehicles use these. */
  var ENG4 = {
    car: { f0: 27, f1: 118, type: 'sawtooth', lp: [260, 2300], sub: 0.35, nz: 0.05, nf: 900, rough: 10, g: 0.4 },
    bike: { f0: 42, f1: 265, type: 'sawtooth', lp: [600, 5200], sub: 0.15, nz: 0.07, nf: 2100, rough: 18, g: 0.42, bark: [1700, 1.4, 0.5] },
    truck: { f0: 17, f1: 64, type: 'sawtooth', lp: [170, 1300], sub: 0.7, nz: 0.09, nf: 520, rough: 16, g: 0.55, knock: 0.25, turbo: 0.012 }
  };
  var CARK = { van: [0.82, 1.5], pickup: [0.76, 1.5], suv: [0.86, 1.1], muscle: [0.7, 1.9], sport: [1.25, 0.8] };
  function engBuild(P) {
    return function (v) {
      var c = S.ctx;
      v.o = vo(v, P.type, P.f0); v.s = vo(v, 'square', P.f0 / 2); v.sg = vg(v, P.sub); v.s.connect(v.sg);
      v.sh = vn(v, c.createWaveShaper()); v.sh.curve = S.cSoft; v.pre = vg(v, 0.7, v.sh); v.o.connect(v.pre); v.sg.connect(v.pre);
      v.lp = vf(v, 'lowpass', P.lp[0], 1.1); v.sh.connect(v.lp); v.og = vg(v, 0.5, v.mix); v.lp.connect(v.og);
      v.jt = vnoise(v, S.smooth, 3); v.jg = vg(v, P.rough); v.jt.connect(v.jg); v.jg.connect(v.o.detune); v.jg.connect(v.s.detune);
      v.nz = vnoise(v, S.pink, 1); v.nb = vf(v, 'bandpass', P.nf, 0.7); v.nz.connect(v.nb); v.ng = vg(v, P.nz, v.mix); v.nb.connect(v.ng);
      if (P.bark) { v.bk = vf(v, 'bandpass', P.bark[0], P.bark[1]); v.sh.connect(v.bk); v.bg = vg(v, 0, v.mix); v.bk.connect(v.bg); }
      if (P.knock) { v.kn = vnoise(v, S.white, 1); v.kb = vf(v, 'bandpass', 2100, 1.2); v.kn.connect(v.kb); v.ka = vg(v, 0); v.kb.connect(v.ka); v.kg = vg(v, P.knock, v.mix); v.ka.connect(v.kg); v.kp = vpulse(v, 'sawtooth', P.f0 * 3, v.ka.gain); }
      if (P.turbo) { v.tu = vo(v, 'sine', 5000); v.tg = vg(v, 0, v.mix); v.tu.connect(v.tg); }
    };
  }
  function engSet(P) {
    return function (v, p, t, k) {
      var r = clamp(p.rate != null ? p.rate : 0.2, 0, 1.1), ld = clamp(p.load != null ? p.load : 0.4, 0, 1), K = CARK[p.kind] || [1, 1], f = (P.f0 + (P.f1 - P.f0) * r) * K[0] * k;
      glide(v.o.frequency, f, t, 0.06); glide(v.s.frequency, f / 2, t, 0.06);
      glide(v.jg.gain, P.rough * K[1] * (1.6 - r), t, 0.2); glide(v.sg.gain, P.sub * K[1] * (1 - 0.5 * r), t, 0.2);
      glide(v.lp.frequency, P.lp[0] + (P.lp[1] - P.lp[0]) * (0.25 * r + 0.75 * r * ld + 0.1 * ld), t, 0.08);
      glide(v.og.gain, P.g * (0.55 + 0.45 * ld) * (0.7 + 0.3 * r), t, 0.08);
      glide(v.ng.gain, P.nz * (0.3 + r) * (0.4 + ld), t, 0.1); glide(v.nb.frequency, P.nf * (0.7 + 0.9 * r), t, 0.1);
      if (v.bg) glide(v.bg.gain, P.bark[2] * ld * (0.3 + 0.7 * r), t, 0.06);
      if (v.kp) { glide(v.kp.frequency, f * 3, t, 0.06); glide(v.kg.gain, P.knock * (1.2 - 0.6 * r), t, 0.1); }
      if (v.tu) { glide(v.tu.frequency, (3800 + 5200 * r) * k, t, 0.25); glide(v.tg.gain, P.turbo * ld * r, t, 0.3); }
    };
  }
  LOOPS.carEngine = { cls: 'e', cap: 5, gain: 0.7, wet: 0.03, dop: true, atk: 0.08, build: engBuild(ENG4.car), set: engSet(ENG4.car) };
  LOOPS.bikeEngine = { cls: 'e', cap: 4, gain: 0.7, wet: 0.03, dop: true, atk: 0.06, build: engBuild(ENG4.bike), set: engSet(ENG4.bike) };
  LOOPS.truckEngine = { cls: 'e', cap: 3, gain: 0.6, wet: 0.03, dop: true, atk: 0.1, build: engBuild(ENG4.truck), set: engSet(ENG4.truck) };
  // tyres letting go (level = how hard, rate = how high it sings): two squeal resonances that flutter, the rubber's rumble under them
  LOOPS.tyreScreech = { cls: 'e', cap: 3, gain: 0.5, wet: 0.06, dop: true, atk: 0.03,
    build: function (v) {
      v.nz = vnoise(v, S.white, 1); v.b1 = vf(v, 'bandpass', 1700, 9); v.b2 = vf(v, 'bandpass', 2520, 12); v.nz.connect(v.b1); v.nz.connect(v.b2);
      v.sg = vg(v, 1.1, v.mix); v.b1.connect(v.sg); v.b2g = vg(v, 0.6, v.sg); v.b2.connect(v.b2g);
      v.fl = vnoise(v, S.smooth, 2.2); v.fg = vg(v, 220); v.fl.connect(v.fg); v.fg.connect(v.b1.detune); v.fg.connect(v.b2.detune);
      v.rb = vnoise(v, S.pink, 1); v.rl = vf(v, 'lowpass', 420, 0.7); v.rb.connect(v.rl); v.rg = vg(v, 0.5, v.mix); v.rl.connect(v.rg);
    },
    set: function (v, p, t, k) { var r = clamp(p.rate != null ? p.rate : 0.5, 0, 1), f = (1250 + 950 * r) * k; glide(v.b1.frequency, f, t, 0.06); glide(v.b2.frequency, f * 1.48, t, 0.06); } };

  /* ---- the hook: the winch (rate = how fast it runs, load = what hangs on it) and the cable under strain (load = how close to the limit) */
  LOOPS.winch = { cls: 'm', cap: 2, gain: 0.9, wet: 0.05,
    build: function (v) {
      v.m = vo(v, 'sawtooth', 130); v.mb = vf(v, 'bandpass', 390, 2); v.m.connect(v.mb); v.mg = vg(v, 0.3, v.mix); v.mb.connect(v.mg);
      v.w = vo(v, 'triangle', 950); v.wg = vg(v, 0.04, v.mix); v.w.connect(v.wg);
      v.nz = vnoise(v, S.white, 1); v.nb = vf(v, 'bandpass', 2400, 3); v.nz.connect(v.nb); v.am = vg(v, 0); v.nb.connect(v.am); v.ag = vg(v, 0.5, v.mix); v.am.connect(v.ag);
      v.rt = vpulse(v, 'sawtooth', 18, v.am.gain);                                                                             // the pawl on the ratchet
      v.rb = vnoise(v, S.brown, 1); v.rl = vf(v, 'lowpass', 150, 0.7); v.rb.connect(v.rl); v.rg = vg(v, 0.3, v.mix); v.rl.connect(v.rg);
      v.gr = vo(v, 'sawtooth', 52); v.gb = vf(v, 'bandpass', 320, 6); v.gr.connect(v.gb); v.gg = vg(v, 0, v.mix); v.gb.connect(v.gg);          // the drum groaning under the weight
    },
    set: function (v, p, t, k) {
      var r = clamp(p.rate != null ? p.rate : 0.7, 0, 1), ld = clamp(p.load, 0, 1), f = (70 + 120 * r) * (1 - 0.1 * ld) * k;
      glide(v.m.frequency, f, t, 0.08); glide(v.mb.frequency, f * 3, t, 0.08); glide(v.w.frequency, f * 7.3, t, 0.08); glide(v.rt.frequency, 9 + 18 * r, t, 0.08);
      glide(v.mg.gain, 0.3 * (0.4 + 0.6 * r) * (1 + 0.5 * ld), t, 0.1); glide(v.gg.gain, 0.25 * ld, t, 0.2); glide(v.gr.frequency, 52 * (1 - 0.15 * ld), t, 0.3);
    } };
  LOOPS.cableStrain = { cls: 'm', cap: 2, gain: 2, wet: 0.12,
    build: function (v, p, t) {
      v.s = vo(v, 'sawtooth', 24); v.b1 = vf(v, 'bandpass', 310, 9); v.b2 = vf(v, 'bandpass', 715, 11); v.s.connect(v.b1); v.s.connect(v.b2); v.cg = vg(v, 0.2, v.mix); v.b1.connect(v.cg); v.b2.connect(v.cg);
      v.jt = vnoise(v, S.smooth, 1.6); v.jg = vg(v, 7); v.jt.connect(v.jg); v.jg.connect(v.s.frequency);                              // stick-slip: the rate wanders
      v.si = vo(v, 'sine', 900); v.sg = vg(v, 0, v.mix); v.si.connect(v.sg); v.vj = vg(v, 14); v.jt.connect(v.vj); v.vj.connect(v.si.frequency);  // the wire singing
      v.nz = vnoise(v, S.pink, 1); v.nb = vf(v, 'bandpass', 2600, 4); v.nz.connect(v.nb); v.ng = vg(v, 0, v.mix); v.nb.connect(v.ng);
      v.ping = t + 0.4; v.ld = 0;
    },
    set: function (v, p, t) {
      var ld = v.ld = clamp(p.load != null ? p.load : 0.5, 0, 1);
      glide(v.s.frequency, 14 + 34 * ld, t, 0.2); glide(v.cg.gain, 0.08 + 0.3 * ld, t, 0.2); glide(v.b1.frequency, 310 * (1 + 0.25 * ld), t, 0.3); glide(v.b2.frequency, 715 * (1 + 0.25 * ld), t, 0.3);
      glide(v.si.frequency, 880 + 640 * ld, t, 0.3); glide(v.sg.gain, 0.03 * ld * ld, t, 0.3); glide(v.ng.gain, 0.05 * ld, t, 0.3);
    },
    tick: function (v, h, t) {       // strands letting go one by one
      if (t < v.ping || !enabled()) return;
      v.ping = t + rnd(0.5, 1.8) / (0.25 + v.ld);
      if (v.ld > 0.35 && room()) { zg = true; bell(t, rnd(1300, 2700), [[1, 1, 1], [2.76, 0.5, 0.6], [5.4, 0.25, 0.4]], rnd(0.15, 0.4), 0.05 * v.ld, { dest: v.mix }); zg = false; }
    } };

  /* ---- the club: the sprinklers over the greenhouse and the Orchid's alarm (an invented two-tone warble with a ping riding on it) */
  LOOPS.sprinkler = { cls: 'm', cap: 2, gain: 0.65, wet: 0.06, atk: 0.3,
    build: function (v) {
      v.hi = vnoise(v, S.white, 1); v.hp = vf(v, 'highpass', 3600, 0.7); v.hi.connect(v.hp); v.hg = vg(v, 0.16, v.mix); v.hp.connect(v.hg);
      v.bd = vnoise(v, S.pink, 1); v.bb = vf(v, 'bandpass', 1400, 0.5); v.bd.connect(v.bb); v.bg = vg(v, 0.3, v.mix); v.bb.connect(v.bg);
      v.pt = vnoise(v, S.white, 0.7); v.pb = vf(v, 'bandpass', 3000, 1); v.pt.connect(v.pb); v.pa = vg(v, 0); v.pb.connect(v.pa); v.pg = vg(v, 0.35, v.mix); v.pa.connect(v.pg);     // drops on glass and leaves
      v.pm = vnoise(v, S.smooth, 38); v.ps = vn(v, S.ctx.createWaveShaper()); v.ps.curve = spikeCurve(); v.pm.connect(v.ps); v.ps.connect(v.pa.gain);
      v.hum = vo(v, 'sine', 118); v.ug = vg(v, 0.02, v.mix); v.hum.connect(v.ug);
    },
    set: function () {} };
  LOOPS.alarmClub = { cls: 'e', cap: 2, gain: 0.75, wet: 0.25, atk: 0.02,
    build: function (v) {
      v.o = vo(v, S.wSiren, 740); v.l = vo(v, 'square', 1.6); v.lg = vg(v, 105); v.l.connect(v.lg); v.lg.connect(v.o.frequency);
      v.horn = vf(v, 'bandpass', 1500, 0.8); v.o.connect(v.horn); v.g1 = vg(v, 0.3, v.mix); v.horn.connect(v.g1);
      v.p = vo(v, 'sine', 2960); v.pa = vg(v, 0); v.p.connect(v.pa); v.pg = vg(v, 0.07, v.mix); v.pa.connect(v.pg); v.pl = vpulse(v, 'sawtooth', 3.2, v.pa.gain);
    },
    set: function () {} };
  for (var ln in LOOPS) { LOOPN.push(ln); SFX[ln] = loopBurst(ln, ln === 'gunAuto' || ln === 'minigunFire' ? 0.3 : 1.5); }

  /* ---------------------------------------------------------------- mission 4 scene beds: ambience(level, { la, yard, sky, club, port })
     A voice of its own ('bedLA'), one layer per place, built when first asked for. A call with la / yard / sky / port sets all five
     (a key left out = 0; all 0 lets the voice go). `club` alone also counts, as long as the call carries none of the home city's keys
     (rain, wind, crowd, suburb, birds, crickets, booms, village): with one of those it is still the old city bed's muffled party.
     They are scenes of their own: they let the city bed and mission 3's beds go, and a plain ambience(level > 0) lets them go.
     A plain ambience(0) or ambience(0, {}) also lets them go.
     Optional: night 0..1 (la: the birds give way to crickets; yard: no crows). While muted the bed holds at zero (no events).
     la: the freeway's wash far off, the city's air, palms in the breeze, finches and a mockingbird, a far siren, a horn, a light
     aircraft. yard: wind through the stacked wrecks, sheet metal banging loose, a chain, a generator, steel creaking, a dog two lots
     away, crows. sky: the wind at height - its roar, its whistle in the rebar and the cables, plastic sheeting cracking, the city far
     below. club: the Orchid's party before the first shot - well-dressed murmur, glasses, a laugh, the air conditioning, ice.
     port: water slapping the quay and the hull, gulls, a buoy bell, a far crane's clank, a chain, rope creaking, a ship's horn. */
  var BLK = ['la', 'yard', 'sky', 'club', 'port'], BLG = { la: 0.42, yard: 0.5, sky: 0.5, club: 1, port: 0.55 };
  function bedLAHas(o) {
    if (!o) return false;
    if (o.la != null || o.yard != null || o.sky != null || o.port != null) return true;
    return o.club != null && o.rain == null && o.wind == null && o.crowd == null && o.suburb == null && o.birds == null && o.crickets == null && o.booms == null && o.village == null;
  }
  function bedLA(level, opts) {
    var L = clamp(level, 0, 1), t = now(), v = S.voices.bedLA, want = {}, any = false, i, k;
    for (i = 0; i < 5; i++) { k = BLK[i]; want[k] = clamp(opts[k], 0, 1) * L * BLG[k]; if (want[k] > 0.01) any = true; }
    if (!any) { if (v && !v.dead && !v.killAt) { vrelease(v, t, 0.6, 3); v.lv = {}; } return; }
    batBus();                                 // LA is on: the battle bus is warm before the first shot
    var a = S.voices.amb; if (a && !a.killAt) { vrelease(a, t, 0.6, 3); a.level = 0; }
    var b3 = S.voices.bed3; if (b3 && !b3.dead && !b3.killAt) { vrelease(b3, t, 0.6, 3); b3.lv = {}; }
    sceneOff(t);
    if (!v || v.dead) { v = V('bedLA'); v.out = vg(v, 0, S.contBus); v.ev = vg(v, 1, v.out); v.L = {}; v.lv = {}; v.at = {}; }
    v.killAt = 0; v.seen = t;
    v.night = clamp(opts.night, 0, 1);
    var i0 = v.srcs.length;
    for (i = 0; i < 5; i++) { k = BLK[i]; if (want[k] > 0.01 && !v.L[k]) { v.L[k] = vg(v, 0, v.out); BEDLA[k](v, v.L[k]); v.at[k] = t + rnd(1.5, 4); } }
    for (i = i0; i < v.srcs.length; i++) v.srcs[i].start(t, v.srcs[i]._off || 0);
    if (want.la > 0.01 && v.night > 0.3 && !v.cG) cricketsBuild(v, t);      // (it starts its own sources)
    for (i = 0; i < 5; i++) { k = BLK[i]; if (v.L[k]) glide(v.L[k].gain, want[k], t, 0.6); }
    if (v.cG) glide(v.cG.gain, want.la * v.night * 0.09, t, 0.6);
    v.lv = want;
    v.audible = enabled(); glide(v.out.gain, v.audible ? 1 : 0, t, 0.3);
  }
  // a plain ambience(0) / ambience(0, {}) is "everything off": the LA beds go too (the engine's own level-0 call carries the city's keys)
  function bedLAOff(o) { if (!o) return true; for (var k in o) return false; return true; }
  // the engine's plain city call: the home city is back -> the LA beds go
  function bedLACity(t) { var v = S.voices.bedLA; if (v && !v.dead && !v.killAt) { vrelease(v, t, 0.6, 3); v.lv = {}; } }
  // a noise layer: buffer -> filter -> gain -> dest, its level breathing with a slow random swell (depth 0..1 of the level)
  function bedN(v, buf, type, f, q, lvl, dest, swell, rate) {
    var s = vnoise(v, buf, 1), fl = vf(v, type, f, q), g = vg(v, lvl, dest); s.connect(fl); fl.connect(g);
    if (swell) { var m = vnoise(v, S.smooth, rate || 0.03), mg = vg(v, lvl * swell, g.gain); m.connect(mg); }
    return fl;
  }
  var BEDLA = {
    la: function (v, d) {
      bedN(v, S.brown, 'lowpass', 430, 0.5, 0.3, d, 0.35, 0.02);             // the freeway, a mile off
      bedN(v, S.pink, 'bandpass', 950, 0.4, 0.07, d, 0.5, 0.035);            // tyres on concrete, when the air carries them
      bedN(v, S.white, 'highpass', 6500, 0.7, 0.006, d);                     // the city's air
      bedN(v, S.white, 'bandpass', 4300, 0.7, 0.03, d, 0.95, 0.06);          // palm fronds
    },
    yard: function (v, d) {
      bedN(v, S.pink, 'bandpass', 520, 0.9, 0.16, d, 0.7, 0.05);             // wind through the stacks
      bedN(v, S.brown, 'lowpass', 220, 0.6, 0.3, d, 0.4, 0.03);
      var o = vo(v, 'sawtooth', 49), lp = vf(v, 'lowpass', 250, 0.8), g = vg(v, 0.035, d), m = vnoise(v, S.smooth, 0.9), mg = vg(v, 1.2, o.frequency); o.connect(lp); lp.connect(g); m.connect(mg);   // the generator behind the office
      bedN(v, S.white, 'bandpass', 2900, 2.5, 0.006, d, 0.9, 0.12);          // loose tin singing in the gusts
    },
    sky: function (v, d) {
      bedN(v, S.brown, 'lowpass', 300, 0.6, 0.34, d, 0.45, 0.05);            // the wind's roar
      bedN(v, S.pink, 'bandpass', 1700, 0.5, 0.08, d, 0.6, 0.07);
      var w = bedN(v, S.white, 'bandpass', 950, 14, 0.06, d, 0.95, 0.08), m = vnoise(v, S.smooth, 0.05), mg = vg(v, 500, w.detune); m.connect(mg);   // its whistle in the rebar
      bedN(v, S.brown, 'lowpass', 110, 0.6, 0.14, d);                        // the city, far below
    },
    club: function (v, d) {
      bedN(v, S.pink, 'bandpass', 480, 0.7, 0.2, d, 0.5, 0.35);              // the room talking
      bedN(v, S.pink, 'bandpass', 1500, 0.9, 0.07, d, 0.7, 0.55);
      bedN(v, S.brown, 'lowpass', 190, 0.6, 0.1, d);                         // the air conditioning
      bedN(v, S.white, 'highpass', 5000, 0.7, 0.004, d);
    },
    port: function (v, d) {
      bedN(v, S.pink, 'lowpass', 700, 0.6, 0.22, d, 0.8, 0.14);              // water against the quay
      bedN(v, S.brown, 'lowpass', 95, 0.6, 0.3, d, 0.5, 0.06);               // the swell under the hulls
      bedN(v, S.pink, 'bandpass', 900, 0.5, 0.04, d, 0.6, 0.05);             // the wind off the water
      var o = vo(v, 'sine', 58), o2 = vo(v, 'sine', 116.4), g = vg(v, 0.03, d), g2 = vg(v, 0.4, g); o.connect(g); o2.connect(g2);   // a ship's generators
    }
  };
  function bark4(t, v, p, d) {        // a dog two lots away: "wuf"
    var f = rnd(330, 420);
    tone({ t: t, type: 'sawtooth', f: f, f1: f * 0.62, sweep: 0.09, d: 0.11, a: 0.008, v: v, flt: { type: 'bandpass', f: 780, q: 2 }, pan: p, dest: d, verb: 0.5, echo: 0.3 });
    noise({ t: t, buf: S.pink, d: 0.08, a: 0.006, v: v * 0.6, flt: { type: 'bandpass', f: 1100, q: 1.2 }, pan: p, dest: d, verb: 0.4 });
  }
  function bedLAEvents(t) {
    var v = S.voices.bedLA; if (!v || v.dead || v.killAt) return;
    var on = enabled();
    if (on !== v.audible) { v.audible = on; glide(v.out.gain, on ? 1 : 0, t, 0.3); }
    if (!on || !v.lv) return;
    zg = true; costK = 0.5;           // the bed's incidents count for half: they must not starve the fight
    try {
      var A = v.lv.la || 0, Y = v.lv.yard || 0, K = v.lv.sky || 0, C = v.lv.club || 0, P = v.lv.port || 0, d = v.ev, at = v.at, p, i, n, f, x, r;
      if (A > 0.01 && t >= at.la) {
        at.la = t + rnd(1.6, 4.2); r = Math.random(); p = rnd(-0.8, 0.8);
        if (!room()) r = 9;
        if (r < 0.42 && v.night < 0.6) {                  // a finch: quick rising chips; now and then the mockingbird runs through its repertoire
          n = 2 + ((Math.random() * 5) | 0); f = rnd(2600, 4200); x = t;
          for (i = 0; i < n; i++) { tone({ t: x, f: f * rnd(0.9, 1.1), f1: f * rnd(1.15, 1.5), sweep: 0.05, d: 0.06, a: 0.004, v: 0.016 * A * (1 - v.night), pan: p, dest: d, verb: 0.3 }); x += rnd(0.07, 0.16); }
        } else if (r < 0.52 && v.night < 0.6) {
          x = t; for (i = 0; i < 3; i++) { f = rnd(1800, 3600); n = 2 + ((Math.random() * 3) | 0); for (var j = 0; j < n; j++) { tone({ t: x, type: 'triangle', f: f, f1: f * (i & 1 ? 0.8 : 1.3), sweep: 0.09, d: 0.1, a: 0.006, v: 0.014 * A, pan: p, dest: d, verb: 0.3 }); x += 0.13; } x += 0.12; }
        } else if (r < 0.62) {                              // a horn on the boulevard
          f = rnd(330, 420); tone({ t: t, wave: S.wSoft, f: f, d: 0.08, hold: rnd(0.15, 0.5), a: 0.01, v: 0.012 * A, flt: { type: 'lowpass', f: 1300 }, pan: p, dest: d, verb: 0.5, echo: 0.5 });
          tone({ t: t, wave: S.wSoft, f: f * 1.26, d: 0.08, hold: 0.3, a: 0.01, v: 0.008 * A, flt: { type: 'lowpass', f: 1300 }, pan: p, dest: d, verb: 0.5, echo: 0.5 });
        } else if (r < 0.7 && t >= (v.sirT || 0)) {         // a siren far off: a slow wail that never comes closer
          v.sirT = t + rnd(28, 60);
          wob({ t: t, wave: S.wSiren, f: 760, f1: 700, sweep: 7, d: 2.5, hold: 4.5, a: 1.8, v: 0.011 * A, lfo: 0.23, depth: 420, flt: { type: 'lowpass', f: 1500 }, pan: p, dest: d, verb: 0.6, echo: 0.5 });
        } else if (r < 0.76 && t >= (v.plT || 0)) {         // a light aircraft crossing the basin
          v.plT = t + rnd(40, 80);
          tone({ t: t, type: 'sawtooth', f: 96, f1: 88, sweep: 9, d: 4, hold: 3, a: 3.5, v: 0.02 * A, flt: { type: 'lowpass', f: 520, f1: 300, dur: 9 }, dest: sweepPan(t, 11, p, -p) || d });
        } else if (r < 0.84) bark4(t, 0.02 * A, p, d);
      }
      if (Y > 0.01 && t >= at.yard) {
        at.yard = t + rnd(1.4, 4); r = Math.random(); p = rnd(-0.8, 0.8);
        if (!room()) r = 9;
        if (r < 0.3) {                                      // a loose sheet banging in the wind: once, twice
          n = 1 + ((Math.random() * 3) | 0); x = t;
          for (i = 0; i < n; i++) { f = rnd(170, 330); bell(x, f, [[1, 1, 1], [2.3, 0.6, 0.6], [3.9, 0.4, 0.4]], rnd(0.3, 0.6), 0.03 * Y, { pan: p, dest: d, verb: 0.5 }); noise({ t: x, buf: S.pink, d: 0.1, a: 0.002, v: 0.05 * Y, flt: { type: 'lowpass', f: 900 }, pan: p, dest: d, verb: 0.4 }); x += rnd(0.25, 0.6); }
        } else if (r < 0.48) {                              // a chain swinging against a hook
          n = 3 + ((Math.random() * 3) | 0); x = t;
          for (i = 0; i < n; i++) { bell(x, rnd(2100, 3900), [[1, 1, 1], [1.5, 0.5, 0.6]], 0.09, 0.016 * Y, { pan: p, dest: d, verb: 0.3 }); x += rnd(0.05, 0.2); }
        } else if (r < 0.62) creak(t, rnd(0.6, 1.3), rnd(240, 420), 0.05 * Y, p, { r0: rnd(30, 50), r1: rnd(16, 26), q: 8, verb: 0.4, dest: d });      // a stack settling
        else if (r < 0.76) { n = 1 + ((Math.random() * 3) | 0); for (i = 0; i < n; i++) bark4(t + i * rnd(0.3, 0.45), 0.03 * Y, p, d); }
        else if (r < 0.88 && v.night < 0.5) {               // a crow on the crusher tower
          n = 2 + ((Math.random() * 2) | 0);
          for (i = 0; i < n; i++) vox(t + i * rnd(0.36, 0.46), { f0: rnd(440, 520), syl: [[0, rnd(0.2, 0.28), 1, 0.8, 1, 0.4]], form: [[1250, 2.5, 10], [2300, 3, 7], [3400, 4, 3]], tilt: 4200, rough: 160, roughRate: 55, atk: 0.012, v: 0.03 * Y, pan: p, dest: d, verb: 0.35 });
        }
      }
      if (K > 0.01 && t >= at.sky) {
        at.sky = t + rnd(2, 5.5); r = Math.random(); p = rnd(-0.8, 0.8);
        if (!room()) r = 9;
        if (r < 0.34) {                                     // plastic sheeting cracking in a gust
          n = 3 + ((Math.random() * 6) | 0); x = t;
          for (i = 0; i < n; i++) { noise({ t: x, buf: S.pink, d: rnd(0.04, 0.09), a: 0.003, v: rnd(0.04, 0.09) * K, flt: { type: 'lowpass', f: rnd(900, 2200), q: 0.8 }, pan: p, dest: d, verb: 0.2 }); x += rnd(0.06, 0.2); }
        } else if (r < 0.6) noise({ t: t, buf: S.pink, d: 1.8, hold: 0.6, a: 1.4, v: 0.1 * K, flt: { type: 'bandpass', f: rnd(420, 600), f1: rnd(1100, 1600), q: 1.6, dur: 2.2 }, dest: sweepPan(t, 4, p, -p) || d });   // a gust coming through
        else if (r < 0.74) bell(t, rnd(900, 1500), [[1, 1, 1], [2.76, 0.5, 0.7], [5.4, 0.3, 0.5]], rnd(0.5, 1), 0.012 * K, { pan: p, dest: d, verb: 0.5 });                                                 // a crane cable tapping its mast
        else if (r < 0.84) tone({ t: t, wave: S.wSoft, f: rnd(300, 380), d: 0.1, hold: rnd(0.3, 0.7), a: 0.02, v: 0.006 * K, flt: { type: 'lowpass', f: 600 }, pan: p, dest: d, verb: 0.8, echo: 0.6 });         // a horn, sixty floors down
      }
      if (C > 0.01 && t >= at.club) {
        at.club = t + rnd(0.7, 2.4); r = Math.random(); p = rnd(-0.8, 0.8);
        if (!room()) r = 9;
        if (r < 0.34) { n = 1 + ((Math.random() * 2) | 0); for (i = 0; i < n; i++) bell(t + i * rnd(0.09, 0.2), rnd(2900, 4700), [[1, 1, 1], [2.32, 0.4, 0.6], [4.2, 0.2, 0.4]], rnd(0.25, 0.5), 0.016 * C, { pan: p, dest: d, verb: 0.3 }); }   // glasses
        else if (r < 0.56) laugh(t, Math.random() < 0.5 ? rnd(190, 260) : rnd(110, 150), 3 + ((Math.random() * 4) | 0), 0.035 * C, p, d);
        else if (r < 0.7) { n = 2 + ((Math.random() * 3) | 0); for (i = 0; i < n; i++) tk(t + i * rnd(0.03, 0.08), rnd(3800, 6200), 4, 0.006, 0.02 * C, d); }                                        // ice in a glass
        else if (r < 0.8) { x = t; for (i = 0; i < 4; i++) { noise({ t: x, d: 0.012, a: 0.001, v: 0.02 * C, flt: { type: 'bandpass', f: 1900, q: 3 }, pan: p, dest: d, verb: 0.3 }); tone({ t: x, f: 190, f1: 120, d: 0.03, a: 0.001, v: 0.02 * C, pan: p, dest: d }); x += rnd(0.42, 0.5); p += 0.08; } }   // heels across the marble
      }
      if (P > 0.01 && t >= at.port) {
        at.port = t + rnd(1.6, 4.4); r = Math.random(); p = rnd(-0.8, 0.8);
        if (!room()) r = 9;
        if (r < 0.26) gullCall(t, p, P * 1.4, d);
        else if (r < 0.44) { noise({ t: t, buf: S.pink, d: 0.5, a: 0.12, v: 0.08 * P, flt: { type: 'lowpass', f: 1500, f1: 500, dur: 0.6 }, pan: p, dest: d, verb: 0.2 }); noise({ t: t + 0.15, d: 0.5, a: 0.1, v: 0.012 * P, flt: { type: 'highpass', f: 4200 }, pan: p, dest: d }); }   // a wave slapping the hull, the fizz
        else if (r < 0.56 && t >= (v.buoyT || 0)) { v.buoyT = t + rnd(7, 13); bell(t, 642, [[1, 1, 1], [2.71, 0.5, 0.7], [5.2, 0.25, 0.5], [8.1, 0.1, 0.3]], 2.2, 0.02 * P, { pan: p, dest: d, verb: 0.5 }); }
        else if (r < 0.7) { f = rnd(110, 190); bell(t, f, [[1, 1, 1], [2.3, 0.7, 0.7], [3.7, 0.5, 0.5], [6.1, 0.2, 0.3]], rnd(0.5, 0.9), 0.035 * P, { pan: p, dest: d, verb: 0.6, echo: 0.4 }); noise({ t: t, buf: S.brown, d: 0.3, a: 0.004, v: 0.1 * P, flt: { type: 'lowpass', f: 400 }, pan: p, dest: d, verb: 0.6, echo: 0.3 }); }   // a container set down, three berths away
        else if (r < 0.8) creak(t, rnd(0.7, 1.4), rnd(180, 300), 0.04 * P, p, { r0: rnd(22, 34), r1: rnd(12, 18), q: 7, verb: 0.3, dest: d });                                                                   // a mooring rope taking the strain
        else if (r < 0.86 && t >= (v.hornT || 0)) { v.hornT = t + rnd(45, 90); chord({ t: t, notes: [34, 41, 46], type: 'sawtooth', det: 5, a: 0.5, hold: 2, d: 1.5, v: 0.03 * P, flt: { type: 'lowpass', f: 300 }, pan: p, dest: d, verb: 0.8, echo: 0.6 }); }   // a ship answering from the roads
      }
    } finally { zg = false; costK = 1; }
  }

  /* ================================================================ music */
  // shared music FX: dry, Juno-style stereo chorus, ping-pong delay, hall reverb
  function musFX() {
    if (S.mfx) return S.mfx;
    var c = S.ctx, f = S.mfx = { nodes: [], srcs: [], dead: false };
    var m = function (n) { f.nodes.push(n); S.pn++; return n; };
    f.dry = m(c.createGain()); f.dry.connect(S.musOut);
    f.verbIn = m(c.createGain());
    var conv = m(c.createConvolver()); conv.buffer = S.irMus || (S.irMus = irBuf(c, 2.0, 1.9, 0.02, 0.5));
    f.verbRet = m(c.createGain()); f.verbRet.gain.value = 0.6;
    f.verbIn.connect(conv); conv.connect(f.verbRet); f.verbRet.connect(S.musOut);
    f.choIn = m(c.createGain()); f.choIn.connect(f.dry);
    var cl = m(c.createDelay(0.05)), cr = m(c.createDelay(0.05)), lfo = m(c.createOscillator()), dl = m(c.createGain()), dr = m(c.createGain()), cm = m(c.createChannelMerger(2));
    cl.delayTime.value = 0.011; cr.delayTime.value = 0.016; lfo.frequency.value = 0.5; dl.gain.value = 0.0032; dr.gain.value = -0.0032;
    lfo.connect(dl); lfo.connect(dr); dl.connect(cl.delayTime); dr.connect(cr.delayTime);
    f.choIn.connect(cl); f.choIn.connect(cr); cl.connect(cm, 0, 0); cr.connect(cm, 0, 1);
    f.choRet = m(c.createGain()); f.choRet.gain.value = 0.75; cm.connect(f.choRet); f.choRet.connect(S.musOut);
    f.srcs.push(lfo);
    f.dlyIn = m(c.createGain());
    var mono = m(c.createBiquadFilter()); mono.type = 'lowpass'; mono.frequency.value = 3800; mono.channelCount = 1; mono.channelCountMode = 'explicit';
    f.dL = m(c.createDelay(2)); f.dR = m(c.createDelay(2));
    var fb = m(c.createGain()), pm = m(c.createChannelMerger(2)); fb.gain.value = 0.42;
    f.dlyIn.connect(mono); mono.connect(f.dL); f.dL.connect(f.dR); f.dR.connect(fb); fb.connect(f.dL);
    f.dL.connect(pm, 0, 0); f.dR.connect(pm, 0, 1);
    f.dlyRet = m(c.createGain()); f.dlyRet.gain.value = 0.5; pm.connect(f.dlyRet); f.dlyRet.connect(S.musOut);
    var dv = m(c.createGain()); dv.gain.value = 0.25; f.dlyRet.connect(dv); dv.connect(f.verbIn);
    lfo.start();
    return f;
  }
  function killFX() {
    var f = S.mfx; if (!f) return;
    f.srcs.forEach(function (s) { try { s.stop(); } catch (e) {} });
    f.nodes.forEach(function (n) { try { n.disconnect(); } catch (e) {} });
    S.pn -= f.nodes.length; S.mfx = null;
  }

  function tn(tr, n) { tr.nodes.push(n); S.pn++; return n; }
  function tgain(tr, val, dest) { var g = tn(tr, S.ctx.createGain()); g.gain.value = val; if (dest) g.connect(dest); return g; }
  function sendTo(tr, node, dests) {
    dests.forEach(function (d) { if (d[1] === 1) node.connect(d[0]); else { var g = tgain(tr, d[1], d[0]); node.connect(g); } });
  }
  // monophonic synth voice, persistent: oscillators run, notes are envelopes (no per-note nodes)
  function Mono(tr, o) {
    var c = S.ctx, v = { oscs: [] };
    v.lp = tn(tr, c.createBiquadFilter()); v.lp.type = 'lowpass'; v.lp.frequency.value = o.cut; v.lp.Q.value = o.q || 0.8;
    v.amp = tgain(tr, 0); v.lp.connect(v.amp);
    o.osc.forEach(function (d) {      // [type, octave, detune, level]
      var s = tn(tr, c.createOscillator()); if (typeof d[0] === 'string') s.type = d[0]; else s.setPeriodicWave(d[0]);
      s.detune.value = d[2] || 0; tr.srcs.push(s);
      if (d[3] != null && d[3] !== 1) { var g = tgain(tr, d[3], v.lp); s.connect(g); } else s.connect(v.lp);
      v.oscs.push([s, d[1] || 0]);
    });
    if (o.vib) {
      var l = tn(tr, c.createOscillator()); l.frequency.value = 5.4; tr.srcs.push(l);
      v.vib = tgain(tr, 0); l.connect(v.vib); v.oscs.forEach(function (x) { v.vib.connect(x[0].detune); });
      v.vibDepth = o.vib;
    }
    sendTo(tr, v.amp, o.dest);
    v.cut = o.cut; v.lvl = o.lvl || 1;
    // n: {glide, fenv (multiplier), fdec, atk, dec, sus, rel}
    v.note = function (m, t, dur, vel, n) {
      n = n || {};
      v.oscs.forEach(function (x) {
        var p = x[0].frequency, f = mtof(m + x[1]); p.cancelScheduledValues(t);
        if (n.glide) p.setTargetAtTime(f, t, n.glide); else p.setValueAtTime(f, t);
      });
      var a = v.amp.gain, pk = vel * v.lvl, atk = n.atk || 0.004, sus = n.sus != null ? n.sus : 0.6;
      a.cancelScheduledValues(t);
      a.setTargetAtTime(pk, t, atk / 3);
      a.setTargetAtTime(pk * sus, t + atk, (n.dec || 0.12) / 3);
      a.setTargetAtTime(0, t + Math.max(dur, atk + 0.01), (n.rel || 0.04) / 3);
      var fq = v.lp.frequency, base = n.cut || v.cut;
      fq.cancelScheduledValues(t);
      if (n.fenv) { fq.setTargetAtTime(Math.min(16000, base * n.fenv), t, 0.002); fq.setTargetAtTime(base, t + 0.006, (n.fdec || 0.12) / 3); }
      else fq.setTargetAtTime(base, t, 0.01);
      if (v.vib) { var vb = v.vib.gain; vb.cancelScheduledValues(t); vb.setTargetAtTime(0, t, 0.01); if (n.vib && dur > 0.25) vb.setTargetAtTime(v.vibDepth, t + 0.18, 0.15); }
    };
    return v;
  }
  // polyphonic pad: n oscillators retuned per chord, one filter, one gate (pump / swell)
  function Pad(tr, o) {
    var c = S.ctx, v = { oscs: [] }, det = [-9, 7, -4, 11, -12, 5];
    v.lp = tn(tr, c.createBiquadFilter()); v.lp.type = 'lowpass'; v.lp.frequency.value = o.cut; v.lp.Q.value = o.q || 0.7;
    v.gate = tgain(tr, 0); v.lp.connect(v.gate);
    for (var i = 0; i < o.n; i++) {
      var s = tn(tr, c.createOscillator()); s.type = o.type || 'sawtooth'; s.detune.value = det[i] * (o.spread || 1);
      s.connect(v.lp); tr.srcs.push(s); v.oscs.push(s);
    }
    sendTo(tr, v.gate, o.dest);
    v.lvl = o.lvl;
    v.chord = function (notes, t) { v.oscs.forEach(function (s, i) { var p = s.frequency; p.cancelScheduledValues(t); p.setTargetAtTime(mtof(notes[i % notes.length]), t, 0.006); }); };
    v.pump = function (t, beat, depth) { var g = v.gate.gain; g.cancelScheduledValues(t); g.setTargetAtTime(v.lvl * (1 - depth), t, 0.004); g.setTargetAtTime(v.lvl, t + 0.025, beat * 0.25); };
    v.swell = function (t, up, hold, down, lvl) { var g = v.gate.gain; g.cancelScheduledValues(t); g.setTargetAtTime(v.lvl * (lvl || 1), t, up / 3); g.setTargetAtTime(v.lvl * 0.35, t + up + hold, down / 3); };
    v.cutoff = function (f, t, tc) { glide(v.lp.frequency, f, t, tc || 0.3); };
    return v;
  }
  // persistent drum kit per track: one noise source + one kick oscillator, hits are envelopes (no per-hit nodes)
  function Kit(tr) {
    var c = S.ctx, k = {};
    k.nz = tn(tr, c.createBufferSource()); k.nz.buffer = S.white; k.nz.loop = true; tr.srcs.push(k.nz);
    k.ko = tn(tr, c.createOscillator()); k.ko.frequency.value = 46; tr.srcs.push(k.ko);
    k.kg = tgain(tr, 0, tr.drums); k.ko.connect(k.kg);
    k.sbp = tn(tr, c.createBiquadFilter()); k.sbp.type = 'bandpass'; k.sbp.frequency.value = 1700; k.sbp.Q.value = 0.6; k.nz.connect(k.sbp);
    k.sg = tgain(tr, 0, tr.drums); k.sbp.connect(k.sg); var sv = tgain(tr, 0.7, tr.verbDr); k.sg.connect(sv);
    k.so = tn(tr, c.createOscillator()); k.so.type = 'triangle'; k.so.frequency.value = 190; tr.srcs.push(k.so);
    k.sog = tgain(tr, 0, tr.drums); k.so.connect(k.sog);
    k.hp = tn(tr, c.createBiquadFilter()); k.hp.type = 'highpass'; k.hp.frequency.value = 5200; k.hp.Q.value = 0.7; k.nz.connect(k.hp);
    k.hg = tgain(tr, 0, tr.drums); k.hp.connect(k.hg);
    return k;
  }
  function hit(p, t, v, atk, at, tc) { p.cancelScheduledValues(t); p.setTargetAtTime(v, t, atk); p.setTargetAtTime(0, t + at, tc); }
  function kick(tr, t, v) {
    var k = tr.kit, f = k.ko.frequency;
    f.cancelScheduledValues(t); f.setValueAtTime(420, t); f.setTargetAtTime(130, t, 0.004); f.setTargetAtTime(46, t + 0.012, 0.035);
    hit(k.kg.gain, t, 0.95 * v, 0.0006, 0.014, 0.085);
  }
  function hat(tr, t, v, open) { hit(tr.kit.hg.gain, t, v * 0.9, 0.0004, 0.002, open ? 0.07 : 0.011); }
  function shaker(tr, t, v) { hit(tr.kit.hg.gain, t, v * 0.9, 0.005, 0.016, 0.014); }
  // mode: 'gated' (80s gated reverb), 'clap', 'both'
  function snare(tr, t, v, mode) {
    var k = tr.kit, g = k.sg.gain, f = k.sbp.frequency;
    f.cancelScheduledValues(t); f.setValueAtTime(mode === 'clap' ? 1250 : 1700, t);
    g.cancelScheduledValues(t);
    if (mode !== 'gated') {          // three quick hand-claps
      g.setTargetAtTime(0.8 * v, t, 0.0005); g.setTargetAtTime(0.06 * v, t + 0.004, 0.003);
      g.setTargetAtTime(0.8 * v, t + 0.011, 0.0005); g.setTargetAtTime(0.06 * v, t + 0.015, 0.003);
      t += 0.022;
    }
    g.setTargetAtTime(v, t, 0.0006);
    if (mode === 'clap') g.setTargetAtTime(0, t + 0.006, 0.045);
    else { g.setTargetAtTime(v * 0.42, t + 0.006, 0.025); g.setTargetAtTime(v * 0.36, t + 0.06, 0.25); g.setTargetAtTime(0, t + 0.2, 0.008); }
    if (mode !== 'clap') {
      var o = k.so.frequency; o.cancelScheduledValues(t); o.setValueAtTime(240, t); o.setTargetAtTime(175, t, 0.02);
      hit(k.sog.gain, t, 0.7 * v, 0.0006, 0.004, 0.03);
    }
  }
  function tom(tr, t, f, v) { tone({ t: t, f: f * 1.5, f1: f, sweep: 0.06, d: 0.28, a: 0.002, v: 0.55 * v, dest: tr.drums, verb: 0.5, verbDest: tr.verbDr }); }
  function crash(tr, t, v) { noise({ t: t, d: 1.6, a: 0.003, v: 0.22 * v, flt: { type: 'highpass', f: 5000 }, flt2: { type: 'peaking', f: 8000, q: 1, g: 4 }, dest: tr.drums, verb: 0.4, verbDest: tr.verbDr }); }
  function clk(tr, t, v, hi) { noise({ t: t, d: 0.018, a: 0.0005, v: v, flt: { type: 'bandpass', f: hi ? 3600 : 2500, q: 7 }, dest: tr.drums, verb: 0.4, verbDest: tr.verbDr }); }

  var TRACKS = {
    /* ---- outrun night drive: A minor, i-VI-III-VII, 16th-note bass, pumping pads, gated snare ---- */
    drive: {
      bpm: 104,
      ch: [{ b: 45, p: [57, 60, 64, 67] }, { b: 41, p: [53, 57, 60, 64] }, { b: 48, p: [55, 60, 64, 67] }, { b: 43, p: [55, 59, 62, 67] }],
      lead: [
        [[0, 76, 3], [3, 74, 1], [4, 76, 4], [8, 79, 4], [12, 76, 4]],
        [[0, 77, 3], [3, 76, 1], [4, 72, 4], [8, 77, 2], [10, 76, 2], [12, 72, 4]],
        [[0, 79, 6], [6, 76, 2], [8, 72, 4], [12, 74, 4]],
        [[0, 74, 3], [3, 72, 1], [4, 71, 8], [12, 67, 2], [14, 69, 2]]],
      lead2: [[[0, 69, 6], [6, 72, 2], [8, 76, 8]], [[0, 77, 8], [8, 76, 4], [12, 72, 4]], [[0, 76, 6], [6, 72, 2], [8, 67, 8]], [[0, 71, 8], [8, 74, 4], [12, 71, 4]]],
      build: function (tr) {
        tr.pad = Pad(tr, { n: 4, cut: 1600, q: 1, lvl: 0.068, dest: [[tr.cho, 1], [tr.verb, 0.35]] });
        tr.bass = Mono(tr, { osc: [['sawtooth', 0, -4, 1], ['square', -12, 3, 0.3]], cut: 480, q: 5, lvl: 0.24, dest: [[tr.out, 1]] });
        tr.arp = Mono(tr, { osc: [['square', 12, 0, 1]], cut: 2200, q: 3, lvl: 0.085, dest: [[tr.out, 1], [tr.dly, 0.7], [tr.verb, 0.25]] });
        tr.lead = Mono(tr, { osc: [['sawtooth', 0, -7, 1], ['sawtooth', 0, 8, 1]], cut: 2600, q: 1.6, vib: 14, lvl: 0.075, dest: [[tr.cho, 1], [tr.dly, 0.45], [tr.verb, 0.5]] });
      },
      step: function (tr, s, t, sp) {
        var bar = (s >> 4) & 7, st = s & 15, I = tr.I, ch = this.ch[bar & 3], beat = sp * 4;
        if (st === 0) {
          tr.pad.chord(ch.p, t);
          tr.pad.cutoff(1400 + I * 550 + (bar >= 4 ? 350 : 0), t, 0.6);
          if ((I >= 3 && (bar & 3) === 0) || (I >= 1 && bar === 0)) crash(tr, t, I >= 3 ? 0.9 : 0.6);
        }
        if ((st & 3) === 0) tr.pad.pump(t, beat, I >= 1 ? 0.72 : 0.55);
        if (tr.late) return;
        if (st === 0 || st === 8 || (I >= 2 && (st === 4 || st === 12)) || (I >= 1 && (bar & 3) === 3 && st === 10) || (I >= 3 && (bar & 1) && st === 14)) kick(tr, t, 1);
        if (st === 4 || st === 12) snare(tr, t, I >= 1 ? 0.8 : 0.6, I >= 2 ? 'both' : 'gated');
        if (I === 0) { if ((st & 3) === 2) hat(tr, t, 0.32); }
        else if (I === 1) { if ((st & 1) === 0) hat(tr, t, (st & 3) === 2 ? 0.34 : 0.18); if (st === 14 && (bar & 1)) hat(tr, t, 0.22, true); }
        else { hat(tr, t, (st & 3) === 2 ? 0.34 : (st & 1) ? 0.12 : 0.2); if (st === 14) hat(tr, t, 0.22, true); }
        // driving bass: straight 16ths, octave pops, accents
        var acc = [1, 0.55, 0.85, 0.6][st & 3], oct = (st & 3) === 2 ? 12 : 0, root = ch.b;
        if ((bar & 3) === 3 && st >= 14) root = this.ch[0].b - (st === 14 ? 3 : 1);
        if (I >= 1 || (st & 1) === 0) tr.bass.note(root + oct, t, sp * 0.6, acc, { fenv: 3 + acc * 3, fdec: 0.1, sus: 0.5, rel: 0.03, cut: 420 + I * 110 });
        if (I >= 1) {
          var seq = [0, 1, 2, 3, 4, 3, 2, 1, 0, 2, 1, 3, 2, 4, 3, 1], idx = seq[st], m = idx === 4 ? ch.p[0] + 12 : ch.p[idx];
          tr.arp.note(m, t, sp * 0.55, (st & 3) === 0 ? 1 : 0.7, { fenv: 2.4, fdec: 0.09, sus: 0.3, rel: 0.05, cut: 1500 + I * 400 });
        }
        if (I >= 2) {
          var ph = bar >= 4 ? this.lead[bar - 4] : (I >= 3 ? this.lead2[bar] : null);
          if (ph) for (var i = 0; i < ph.length; i++) if (ph[i][0] === st) tr.lead.note(ph[i][1], t, ph[i][2] * sp * 0.9, 1, { glide: 0.02, fenv: 1.7, fdec: 0.3, sus: 0.75, atk: 0.01, rel: 0.12, vib: true });
        }
        if (I >= 3 && bar === 7 && st >= 12) tom(tr, t, [196, 165, 147, 110][st - 12], 0.8);
      }
    },
    /* ---- stealth: D minor, ticking clock, heartbeat, half-step ostinato, cold bells ---- */
    stealth: {
      bpm: 88,
      ch: [{ b: 38, p: [62, 65, 69] }, { b: 38, p: [62, 65, 70] }, { b: 38, p: [62, 67, 70] }, { b: 33, p: [61, 64, 69] }],
      bells: [81, 77, 74, 84, 86, 79],
      build: function (tr) {
        tr.pad = Pad(tr, { n: 3, type: 'sawtooth', cut: 900, q: 2, lvl: 0.085, spread: 0.7, dest: [[tr.cho, 1], [tr.verb, 0.6]] });
        tr.bass = Mono(tr, { osc: [['sawtooth', 0, 0, 1], ['sine', 0, 0, 0.45]], cut: 380, q: 3, lvl: 0.11, dest: [[tr.out, 1]] });
        tr.ost = Mono(tr, { osc: [[S.wSoft, 0, 0, 1]], cut: 1000, q: 4, lvl: 0.17, dest: [[tr.out, 1], [tr.dly, 0.35]] });
        tr.bell = Mono(tr, { osc: [['sine', 0, 0, 1], ['sine', 12, 3, 0.25]], cut: 6000, q: 0.5, lvl: 0.11, dest: [[tr.out, 0.7], [tr.dly, 0.8], [tr.verb, 0.9]] });
        tr.glass = Mono(tr, { osc: [['triangle', 0, 0, 1], ['sine', 7, 4, 0.4]], cut: 5000, q: 0.5, vib: 9, lvl: 0.045, dest: [[tr.cho, 1], [tr.verb, 0.9]] });
      },
      step: function (tr, s, t, sp) {
        var bar = (s >> 4) & 7, st = s & 15, I = tr.I, ch = this.ch[bar & 3], beat = sp * 4;
        if (st === 0) {
          tr.pad.chord(ch.p, t);
          tr.pad.swell(t, beat * 1.5, beat * 1, beat * 1.5, 0.8 + I * 0.15);
          tr.pad.cutoff(750 + I * 220 + ((bar & 3) === 3 ? 500 : 0), t, 1.2);
          tr.bass.note(ch.b, t, beat * 3.6, 1, { atk: 0.25, dec: 1, sus: 0.7, rel: 0.6, cut: 320 + I * 60 });
          if ((bar & 1) === 0) tr.glass.note([86, 81, 89, 85][(bar >> 1) & 3], t + beat, beat * 6, 1, { atk: 1.2, dec: 2, sus: 0.8, rel: 1.5, vib: true });
        }
        if (tr.late) return;
        // the clock
        if ((st & 1) === 0 && (I >= 1 || (st & 3) === 0)) clk(tr, t, (st & 3) === 0 ? 0.16 : 0.1, (st & 7) === 0);
        if (I >= 3 && (st & 1)) clk(tr, t, 0.05, false);
        // heartbeat
        if ((I >= 1 || (bar & 1) === 0) && (st === 0 || st === 3)) kick(tr, t, st === 0 ? 0.55 : 0.4);
        if (I >= 2 && st === 8) kick(tr, t, 0.35);
        if (I >= 3 && st === 8) snare(tr, t, 0.35, 'gated');
        if (I >= 2 && (st & 1) === 0) shaker(tr, t, (st & 3) === 2 ? 0.09 : 0.05);
        // half-step ostinato
        if (I >= 1 && (st & 1) === 0) {
          var o = [0, 0, 0, 0, 1, 0, 0, 0][st >> 1], base = (bar & 3) === 3 ? 45 : 50;
          tr.ost.note(base + o, t, sp * 1.2, (st & 3) === 0 ? 1 : 0.7, { fenv: 2.5, fdec: 0.1, sus: 0.3, rel: 0.05, cut: 600 + I * 200 });
        }
        // cold bells
        if ((st === 6 && (bar & 1)) || (I >= 2 && st === 14 && bar === 2)) tr.bell.note(pick(this.bells), t, sp * 2, 1, { atk: 0.002, dec: 0.6, sus: 0.15, rel: 0.4 });
        if (I >= 2 && (bar & 3) === 3 && st === 0) riserTr(tr, t, beat * 4);
      }
    },
    /* ---- free roam at sunset: F - G - Em - Am, lazy groove, singing lead ---- */
    free: {
      bpm: 94, swing: 0.06,
      ch: [{ b: 41, p: [53, 57, 60, 64] }, { b: 43, p: [55, 59, 62, 64] }, { b: 40, p: [52, 55, 59, 62] }, { b: 45, p: [55, 59, 60, 64] }],
      lead: [
        [[0, 72, 6], [6, 69, 2], [8, 72, 4], [12, 76, 4]],
        [[0, 74, 8], [8, 71, 4], [12, 67, 4]],
        [[0, 71, 6], [6, 67, 2], [8, 71, 4], [12, 74, 4]],
        [[0, 72, 10], [12, 76, 2], [14, 79, 2]],
        [[0, 81, 6], [6, 79, 2], [8, 76, 4], [12, 72, 4]],
        [[0, 74, 6], [6, 76, 2], [8, 79, 8]],
        [[0, 76, 4], [4, 74, 4], [8, 71, 4], [12, 67, 4]],
        [[0, 69, 12], [12, 71, 2], [14, 72, 2]]],
      build: function (tr) {
        tr.pad = Pad(tr, { n: 4, cut: 2000, q: 0.6, lvl: 0.06, spread: 1.2, dest: [[tr.cho, 1], [tr.verb, 0.5]] });
        tr.bass = Mono(tr, { osc: [['sawtooth', 0, 0, 1], ['triangle', -12, 0, 0.6]], cut: 700, q: 1.5, lvl: 0.24, dest: [[tr.out, 1]] });
        tr.lead = Mono(tr, { osc: [['triangle', 0, -5, 1], ['sawtooth', 0, 6, 0.45]], cut: 1900, q: 1, vib: 16, lvl: 0.12, dest: [[tr.cho, 1], [tr.dly, 0.5], [tr.verb, 0.6]] });
        tr.arp = Mono(tr, { osc: [['triangle', 12, 0, 1]], cut: 3000, q: 1, lvl: 0.1, dest: [[tr.out, 0.6], [tr.dly, 0.8], [tr.verb, 0.4]] });
      },
      step: function (tr, s, t, sp) {
        var bar = (s >> 4) & 7, st = s & 15, I = tr.I, ch = this.ch[bar & 3], beat = sp * 4;
        if (st === 0) {
          tr.pad.chord(ch.p, t); tr.pad.cutoff(1700 + I * 400, t, 0.8);
          tr.pad.swell(t, 0.08, beat * 3.2, beat * 0.8, 1);
          if (bar === 0 && I >= 1) crash(tr, t, 0.45);
        }
        if (tr.late) return;
        if (st === 0 || st === 8 || (I >= 1 && st === 10 && (bar & 1)) || (I >= 3 && (st === 4 || st === 12))) kick(tr, t, 0.85);
        if (st === 4 || st === 12) snare(tr, t, I >= 2 ? 0.5 : 0.42, I >= 2 ? 'both' : 'clap');
        if ((st & 1) === 0) hat(tr, t, (st & 3) === 2 ? 0.2 : 0.11);
        if (I >= 1 && (st & 1)) shaker(tr, t, 0.06);
        if (I >= 2 && (st === 6 || st === 14)) hat(tr, t, 0.15, true);
        var pat = [[0, 0, 3], [3, 0, 1], [6, 12, 2], [8, 0, 2], [10, 7, 2], [12, 12, 1], [14, 0, 2]];
        for (var i = 0; i < pat.length; i++) if (pat[i][0] === st) tr.bass.note(ch.b + pat[i][1], t, pat[i][2] * sp * 0.85, st === 0 ? 1 : 0.8, { glide: 0.012, fenv: 2.2, fdec: 0.16, sus: 0.6, rel: 0.05 });
        // the melody sings every other phrase at rest, always once things heat up
        if (I >= 1 || (s >> 7) % 2 === 1) {
          var ph = this.lead[bar];
          for (var k = 0; k < ph.length; k++) if (ph[k][0] === st) tr.lead.note(ph[k][1], t, ph[k][2] * sp * 0.92, 1, { glide: 0.03, atk: 0.02, dec: 0.4, sus: 0.8, rel: 0.25, fenv: 1.4, fdec: 0.4, vib: true });
        }
        if (I >= 2 && (st & 1) === 0) {
          var seq = [0, 1, 2, 3, 2, 1, 2, 3];
          tr.arp.note(ch.p[seq[st >> 1]] + 12, t, sp * 0.9, 0.8, { atk: 0.003, dec: 0.2, sus: 0.2, rel: 0.1 });
        }
      }
    }
  };
  function riserTr(tr, t, d) {
    noise({ t: t, buf: S.pink, d: 0.05, a: d, v: 0.12, flt: { type: 'bandpass', f: 300, f1: 4500, q: 2.5, dur: d }, dest: tr.drums, verb: 0.5, verbDest: tr.verbDr });
  }

  /* ---- chapter 4 scores ---------------------------------------------------------------------------------------------------- */
  // 'village': Katzir at golden hour - G major with a folk flat-seven, a lilting plucked broken chord, a soft pad, a flute that sings
  TRACKS.village = {
    bpm: 84, swing: 0.07, calm: true,
    ch: [{ b: 43, p: [59, 62, 66, 67] }, { b: 40, p: [59, 62, 64, 67] }, { b: 36, p: [59, 60, 64, 67] }, { b: 38, p: [57, 62, 66, 69] },
      { b: 43, p: [59, 62, 67, 71] }, { b: 47, p: [57, 59, 62, 66] }, { b: 36, p: [55, 59, 64, 67] }, { b: 41, p: [57, 60, 65, 69] }],
    mel: [[[0, 74, 4], [4, 71, 2], [6, 74, 2], [8, 79, 6], [14, 78, 2]], [[0, 76, 6], [6, 74, 2], [8, 71, 8]], [[0, 72, 4], [4, 76, 4], [8, 79, 4], [12, 76, 4]],
      [[0, 74, 10], [12, 72, 2], [14, 71, 2]], [[0, 71, 4], [4, 74, 4], [8, 79, 4], [12, 81, 4]], [[0, 83, 6], [6, 81, 2], [8, 78, 4], [12, 74, 4]],
      [[0, 76, 4], [4, 79, 2], [6, 76, 2], [8, 72, 8]], [[0, 77, 6], [6, 76, 2], [8, 72, 4], [12, 74, 4]]],
    pl: [[0, 0, 0], [2, 1, 0], [3, 2, 0], [6, 3, 0], [8, 1, 12], [10, 2, 0], [11, 0, 12], [14, 3, 0]],
    build: function (tr) {
      tr.pad = Pad(tr, { n: 4, cut: 1100, q: 0.6, lvl: 0.065, spread: 1.3, dest: [[tr.cho, 1], [tr.verb, 0.6]] });
      tr.bass = Mono(tr, { osc: [['triangle', 0, 0, 1], ['sine', -12, 0, 0.5]], cut: 700, q: 0.7, lvl: 0.28, dest: [[tr.out, 1]] });
      tr.pluck = Mono(tr, { osc: [['triangle', 0, -4, 1], ['sawtooth', 0, 5, 0.35]], cut: 2400, q: 1.2, lvl: 0.15, dest: [[tr.out, 0.8], [tr.cho, 0.5], [tr.dly, 0.35], [tr.verb, 0.35]] });
      tr.flute = Mono(tr, { osc: [['sine', 0, 0, 1], ['triangle', 12, 3, 0.18]], cut: 3500, q: 0.5, vib: 18, lvl: 0.12, dest: [[tr.cho, 1], [tr.dly, 0.45], [tr.verb, 0.7]] });
    },
    step: function (tr, s, t, sp) {
      var bar = (s >> 4) & 7, st = s & 15, I = tr.I, ch = this.ch[bar], beat = sp * 4, i;
      if (st === 0) { tr.pad.chord(ch.p, t); tr.pad.cutoff(950 + I * 300, t, 1); tr.pad.swell(t, beat * 1.2, beat * 1.8, beat, 0.9); }
      if (tr.late) return;
      for (i = 0; i < this.pl.length; i++) if (this.pl[i][0] === st) tr.pluck.note(ch.p[this.pl[i][1]] + this.pl[i][2], t, sp * 1.6, st === 0 ? 1 : 0.72, { fenv: 2.2, fdec: 0.12, atk: 0.003, dec: 0.25, sus: 0.15, rel: 0.25 });
      if (st === 0) tr.bass.note(ch.b, t, beat * 1.4, 1, { atk: 0.01, dec: 0.4, sus: 0.5, rel: 0.2 });
      if (st === 6) tr.bass.note(ch.b + 7, t, beat * 0.9, 0.7, { atk: 0.01, dec: 0.3, sus: 0.4, rel: 0.15 });
      if (st === 12 && I >= 1) tr.bass.note(ch.b + 12, t, beat * 0.8, 0.6, { atk: 0.01, dec: 0.3, sus: 0.4, rel: 0.15 });
      if ((st & 3) === 2) shaker(tr, t, 0.05 + I * 0.02);
      if (I >= 1 && (st === 0 || st === 10)) kick(tr, t, 0.45);
      if (I >= 1 && (st === 4 || st === 12)) clk(tr, t, 0.12, false);
      if (I >= 2 && (st === 4 || st === 12)) snare(tr, t, 0.3, 'clap');
      if (I >= 2 && (st & 1) === 0) hat(tr, t, (st & 3) === 2 ? 0.12 : 0.06);
      if (I >= 1 || (s >> 7) % 2 === 1) {          // the flute sings every other pass at rest, always once things warm up
        var ph = this.mel[bar];
        for (i = 0; i < ph.length; i++) if (ph[i][0] === st) tr.flute.note(ph[i][1], t, ph[i][2] * sp * 0.92, 1, { glide: 0.04, atk: 0.04, dec: 0.5, sus: 0.8, rel: 0.3, vib: true });
      }
    }
  };
  // 'rift': the fall between universes - E lydian, weightless, two arpeggios shimmering against each other over a pedal
  TRACKS.rift = {
    bpm: 120, calm: true,
    ch: [{ b: 40, p: [64, 68, 71, 75, 78] }, { b: 40, p: [66, 70, 73, 78, 82] }, { b: 37, p: [61, 64, 68, 71, 75] }, { b: 33, p: [57, 61, 64, 68, 75] }],
    seq: [0, 1, 2, 3, 4, 3, 2, 1, 0, 2, 4, 1, 3, 4, 2, 3],
    build: function (tr) {
      tr.pad = Pad(tr, { n: 5, cut: 2400, q: 0.5, lvl: 0.045, spread: 1.6, dest: [[tr.cho, 1], [tr.verb, 0.9]] });
      tr.sub = Mono(tr, { osc: [['sine', 0, 0, 1], ['triangle', 12, 0, 0.15]], cut: 500, q: 0.5, lvl: 0.2, dest: [[tr.out, 1]] });
      tr.arp = Mono(tr, { osc: [['triangle', 12, 0, 1], ['square', 24, 4, 0.12]], cut: 4000, q: 1, lvl: 0.075, dest: [[tr.out, 0.7], [tr.dly, 0.8], [tr.verb, 0.4]] });
      tr.arp2 = Mono(tr, { osc: [['sine', 24, 0, 1]], cut: 6000, q: 0.5, lvl: 0.05, dest: [[tr.cho, 0.6], [tr.dly, 0.9], [tr.verb, 0.6]] });
      tr.bass = Mono(tr, { osc: [['sawtooth', 0, -3, 1], ['sine', -12, 0, 0.6]], cut: 500, q: 3, lvl: 0.14, dest: [[tr.out, 1]] });
      tr.glass = Mono(tr, { osc: [['triangle', 0, 0, 1], ['sine', 7, 4, 0.4]], cut: 5000, q: 0.5, vib: 9, lvl: 0.045, dest: [[tr.cho, 1], [tr.verb, 0.9]] });
    },
    step: function (tr, s, t, sp) {
      var bar = (s >> 4) & 7, st = s & 15, I = tr.I, ch = this.ch[bar & 3], beat = sp * 4;
      if (st === 0) {
        tr.pad.chord(ch.p, t); tr.pad.swell(t, beat * 1.5, beat * 1.5, beat, 0.9 + I * 0.1); tr.pad.cutoff(2000 + I * 500 + (bar >= 4 ? 600 : 0), t, 1);
        tr.sub.note(ch.b, t, beat * 3.8, 1, { atk: 0.3, dec: 1, sus: 0.8, rel: 0.5 });
        if ((bar & 1) === 0) tr.glass.note([88, 87, 85, 83][(bar >> 1) & 3], t + beat, beat * 5, 1, { atk: 1, dec: 2, sus: 0.8, rel: 1.5, vib: true });
      }
      if (tr.late) return;
      tr.arp.note(ch.p[this.seq[st]] + (bar >= 4 && st >= 8 ? 12 : 0), t, sp * 0.7, (st & 3) === 0 ? 1 : 0.7, { atk: 0.002, dec: 0.12, sus: 0.25, rel: 0.08, fenv: 1.6, fdec: 0.08 });
      if (st % 3 === 0) tr.arp2.note(ch.p[(st / 3 + bar) % 5], t, sp * 1.5, 0.8, { atk: 0.002, dec: 0.3, sus: 0.1, rel: 0.2 });     // dotted 8ths against the 16ths
      if (I >= 1) { if (st === 0 || st === 8) kick(tr, t, 0.4); if ((st & 1) === 0) shaker(tr, t, (st & 3) === 2 ? 0.07 : 0.035); }
      if (I >= 2) {
        if ([0, 3, 6, 8, 11, 14].indexOf(st) >= 0) tr.bass.note(ch.b + (st === 6 || st === 14 ? 12 : 0), t, sp * 1.5, 0.9, { fenv: 3, fdec: 0.1, sus: 0.4, rel: 0.05 });
        if (st === 8) snare(tr, t, 0.45, 'gated');
        if (st === 4 || st === 12) kick(tr, t, 0.35);
      }
      if (I >= 3) { hat(tr, t, (st & 3) === 2 ? 0.25 : 0.1); if (st === 4 || st === 12) snare(tr, t, 0.5, 'both'); }
      if (I >= 1 && bar === 7 && st === 0) riserTr(tr, t, beat * 4);
    }
  };
  // 'battle': the Battle of Katzir - D minor, heroic and driving. 0: string ostinato + war drums, 1: + kit and bass,
  // 2: + the brass theme and 16th strings, 3: + a high arpeggio, crashes and fills (the mothership)
  TRACKS.battle = {
    bpm: 132,
    ch: [{ b: 38, p: [62, 65, 69, 74] }, { b: 34, p: [62, 65, 70, 74] }, { b: 41, p: [60, 65, 69, 72] }, { b: 36, p: [60, 64, 67, 72] },
      { b: 38, p: [62, 65, 69, 74] }, { b: 34, p: [62, 65, 70, 74] }, { b: 43, p: [62, 67, 70, 74] }, { b: 45, p: [61, 64, 69, 73] }],
    lead: [[[0, 62, 3], [3, 69, 1], [4, 69, 4], [8, 72, 2], [10, 70, 2], [12, 69, 4]], [[0, 70, 6], [6, 69, 2], [8, 65, 4], [12, 62, 4]],
      [[0, 65, 3], [3, 72, 1], [4, 72, 4], [8, 77, 4], [12, 76, 2], [14, 74, 2]], [[0, 72, 8], [8, 67, 4], [12, 72, 4]],
      [[0, 74, 3], [3, 77, 1], [4, 81, 6], [10, 79, 2], [12, 77, 4]], [[0, 77, 4], [4, 74, 4], [8, 70, 4], [12, 74, 4]],
      [[0, 74, 3], [3, 74, 1], [4, 79, 4], [8, 77, 4], [12, 74, 4]], [[0, 73, 6], [6, 76, 2], [8, 81, 8]]],
    ost: [0, 0, 12, 0, 7, 0, 12, 7],
    arp: [0, 1, 2, 3, 2, 1, 2, 3, 0, 1, 2, 3, 2, 3, 2, 1],
    build: function (tr) {
      tr.pad = Pad(tr, { n: 4, cut: 1300, q: 1.2, lvl: 0.06, dest: [[tr.cho, 1], [tr.verb, 0.4]] });
      tr.str = Mono(tr, { osc: [['sawtooth', 0, -6, 1], ['sawtooth', 12, 7, 0.4]], cut: 1500, q: 2, lvl: 0.12, dest: [[tr.out, 1], [tr.verb, 0.2]] });
      tr.bass = Mono(tr, { osc: [['sawtooth', 0, -4, 1], ['square', -12, 3, 0.35]], cut: 420, q: 4, lvl: 0.22, dest: [[tr.out, 1]] });
      tr.lead = Mono(tr, { osc: [['sawtooth', 0, -7, 1], ['sawtooth', 0, 8, 1], ['square', -12, 0, 0.25]], cut: 2400, q: 1.4, vib: 14, lvl: 0.075, dest: [[tr.cho, 1], [tr.dly, 0.3], [tr.verb, 0.5]] });
      tr.arp = Mono(tr, { osc: [['square', 12, 0, 1]], cut: 2600, q: 3, lvl: 0.06, dest: [[tr.out, 1], [tr.dly, 0.6], [tr.verb, 0.2]] });
    },
    step: function (tr, s, t, sp) {
      var bar = (s >> 4) & 7, st = s & 15, I = tr.I, ch = this.ch[bar], beat = sp * 4, i;
      if (st === 0) {
        tr.pad.chord(ch.p, t); tr.pad.cutoff(1100 + I * 450, t, 0.4);
        if (I >= 1) tr.pad.swell(t, 0.05, beat * 2.6, beat * 1.2, 1); else tr.pad.swell(t, beat, beat * 2, beat, 1.1);
        if ((I >= 3 && (bar & 3) === 0) || (I >= 2 && bar === 0)) crash(tr, t, I >= 3 ? 0.85 : 0.6);
      }
      if (tr.late) return;
      if (I === 0) { if (st === 0 || st === 8) tom(tr, t, st === 0 ? 98 : 82, 0.95); if (st === 14 && (bar & 1)) tom(tr, t, 110, 0.6); }
      else {
        if (st === 0 || st === 8 || (I >= 2 && (st === 4 || st === 12)) || (st === 10 && (bar & 1)) || (I >= 3 && st === 14)) kick(tr, t, 1);
        if (st === 4 || st === 12) snare(tr, t, I >= 2 ? 0.8 : 0.65, I >= 3 ? 'both' : 'gated');
        if (I === 1) { if ((st & 3) === 2) hat(tr, t, 0.3); if (st === 0 && (bar & 1)) tom(tr, t, 98, 0.5); }
        else { hat(tr, t, (st & 3) === 2 ? 0.32 : (st & 1) ? 0.1 : 0.18); if (st === 14) hat(tr, t, 0.22, true); }
      }
      // the ostinato: "da-da-DA-da" on the root, 8ths at rest, 16ths in the thick of it
      if (I >= 2 || (st & 1) === 0) tr.str.note(ch.b + 12 + this.ost[I >= 2 ? (st & 7) : (st >> 1) & 7], t, sp * (I >= 2 ? 0.7 : 1.4), (st & 3) === 0 ? 1 : 0.7, { fenv: 2.2, fdec: 0.08, sus: 0.35, rel: 0.04, cut: 1100 + I * 300 });
      if (I >= 1 && (st & 1) === 0) tr.bass.note(ch.b + ((st & 7) === 6 ? 12 : 0), t, sp * 1.4, (st & 3) === 0 ? 1 : 0.75, { fenv: 3, fdec: 0.1, sus: 0.5, rel: 0.03, cut: 380 + I * 100 });
      if (I >= 2) { var ph = this.lead[bar]; for (i = 0; i < ph.length; i++) if (ph[i][0] === st) tr.lead.note(ph[i][1], t, ph[i][2] * sp * 0.9, 1, { glide: 0.02, fenv: 1.7, fdec: 0.3, sus: 0.75, atk: 0.01, rel: 0.12, vib: true }); }
      if (I >= 3) tr.arp.note(ch.p[this.arp[st]] + 12, t, sp * 0.55, (st & 3) === 0 ? 1 : 0.7, { fenv: 2.4, fdec: 0.09, sus: 0.3, rel: 0.05, cut: 2200 });
      if (I >= 3 && bar === 7 && st >= 12) tom(tr, t, [196, 165, 147, 110][st - 12], 0.8);
      if (I >= 1 && bar === 7 && st === 8) riserTr(tr, t, beat * 2);
    }
  };
  // 'triumph': the victory theme - D major. Two bars of swelling pad and timpani (the victory sting plays over them), then the brass
  // fanfare over a march; after the first pass the fanfare comes every other pass and bells answer in between
  TRACKS.triumph = {
    bpm: 100,
    ch: [{ b: 38, p: [62, 66, 69, 74] }, { b: 43, p: [62, 67, 71, 74] }, { b: 45, p: [61, 64, 69, 73] }, { b: 38, p: [62, 66, 69, 74] },
      { b: 47, p: [62, 66, 71, 74] }, { b: 43, p: [62, 67, 71, 74] }, { b: 45, p: [61, 64, 67, 69] }, { b: 38, p: [62, 66, 69, 74] }],
    lead: [[[0, 69, 3], [3, 69, 1], [4, 74, 8], [12, 73, 2], [14, 74, 2]], [[0, 76, 4], [4, 74, 4], [8, 71, 8]], [[0, 73, 3], [3, 74, 1], [4, 76, 4], [8, 81, 8]],
      [[0, 78, 6], [6, 76, 2], [8, 74, 8]], [[0, 74, 3], [3, 76, 1], [4, 78, 4], [8, 74, 4], [12, 71, 4]], [[0, 79, 6], [6, 78, 2], [8, 76, 4], [12, 74, 4]],
      [[0, 76, 4], [4, 78, 4], [8, 81, 4], [12, 79, 4]], [[0, 81, 12], [12, 78, 2], [14, 81, 2]]],
    bp: [[0, 0, 3], [4, 7, 2], [6, 12, 2], [8, 0, 3], [12, 7, 2], [14, 12, 2]],
    build: function (tr) {
      tr.pad = Pad(tr, { n: 5, cut: 1800, q: 1, lvl: 0.06, dest: [[tr.cho, 1], [tr.verb, 0.5]] });
      tr.bass = Mono(tr, { osc: [['sawtooth', 0, 0, 1], ['triangle', -12, 0, 0.6]], cut: 600, q: 1.5, lvl: 0.2, dest: [[tr.out, 1]] });
      tr.lead = Mono(tr, { osc: [['sawtooth', 0, -6, 1], ['sawtooth', 0, 7, 1], ['triangle', 12, 0, 0.3]], cut: 2800, q: 1.2, vib: 16, lvl: 0.095, dest: [[tr.cho, 1], [tr.dly, 0.35], [tr.verb, 0.6]] });
      tr.bell = Mono(tr, { osc: [['sine', 0, 0, 1], ['sine', 12, 3, 0.25]], cut: 6000, q: 0.5, lvl: 0.08, dest: [[tr.out, 0.6], [tr.dly, 0.7], [tr.verb, 0.8]] });
    },
    step: function (tr, s, t, sp) {
      var u = s - 32, beat = sp * 4, I = tr.I, i;
      if (u < 0) {                                   // the intro: a held D, timpani rolling in under the sting
        if ((s & 15) === 0) { tr.pad.chord(this.ch[0].p, t); tr.pad.cutoff(900, t, 0.5); tr.pad.swell(t, beat * 2, beat * 2, beat, 0.6); if (s === 0) tr.bass.note(38, t, beat * 7.5, 0.6, { atk: 0.8, dec: 2, sus: 0.7, rel: 0.6 }); }
        if (!tr.late && s >= 24) tom(tr, t, 98, 0.12 + (s - 24) * 0.06);
        return;
      }
      var bar = (u >> 4) & 7, st = u & 15, ch = this.ch[bar], first = u < 128;
      if (st === 0) {
        tr.pad.chord(ch.p, t); tr.pad.cutoff(1600 + I * 400, t, 0.5);
        if (first) tr.pad.swell(t, 0.03, beat * 3, beat, 1); else tr.pad.swell(t, beat * 0.8, beat * 2, beat * 1.2, 0.8);
        if (bar === 0) crash(tr, t, first ? 0.8 : 0.4);
      }
      if (tr.late) return;
      if (st === 0 || st === 8) kick(tr, t, first ? 0.9 : 0.6);
      if (st === 4 || st === 12) snare(tr, t, first ? 0.55 : 0.38, 'gated');
      if ((bar === 3 || bar === 7) && st >= 12) snare(tr, t, 0.22 + (st - 12) * 0.08, 'clap');
      if ((st & 1) === 0) hat(tr, t, (st & 3) === 2 ? 0.18 : 0.08);
      if (st === 0 && (bar & 1) === 0) tom(tr, t, 98, 0.55);
      for (i = 0; i < this.bp.length; i++) if (this.bp[i][0] === st) tr.bass.note(ch.b + this.bp[i][1], t, this.bp[i][2] * sp * 0.9, 0.9, { fenv: 2, fdec: 0.15, sus: 0.6, rel: 0.05 });
      if (first || (u >> 7) % 2 === 0) {
        var ph = this.lead[bar];
        for (i = 0; i < ph.length; i++) if (ph[i][0] === st) tr.lead.note(ph[i][1], t, ph[i][2] * sp * 0.9, 1, { glide: 0.02, fenv: 1.6, fdec: 0.3, sus: 0.8, atk: 0.015, rel: 0.15, vib: true });
      } else if (st === 0 || st === 6 || st === 8) tr.bell.note(ch.p[(st >> 1) % 4] + 24, t, sp * 4, 0.9, { atk: 0.002, dec: 0.6, sus: 0.15, rel: 0.5 });
    }
  };


  /* ---- chapter 3 mission 2 scores ------------------------------------------------------------------------------------------ */
  // a dusty vinyl loop: sparse crackles (little ringing clicks) over a faint hiss; seeded, so it never touches Math.random
  function crackleBuf(c) {
    var sr = c.sampleRate, len = Math.floor(sr * 2.5), b = c.createBuffer(1, len, sr), d = b.getChannelData(0), r = seeded(77), lp = 0, i, n;
    for (i = 0; i < len; i++) { lp += ((r() * 2 - 1) - lp) * 0.3; d[i] = lp * 0.05; }
    for (n = 0; n < 80; n++) { var at = Math.floor(r() * (len - 64)), a = Math.pow(r(), 2.5) * (r() < 0.5 ? -1 : 1), dk = 0.55 + r() * 0.3; for (i = 0; i < 40; i++) { d[at + i] += a; a *= -dk; } }
    return b;
  }
  // a short chord chop on a Pad's gate (the skank, the organ bubble)
  function stab(pad, t, dur, k) { var g = pad.gate.gain; g.cancelScheduledValues(t); g.setTargetAtTime(pad.lvl * k, t, 0.004); g.setTargetAtTime(0, t + dur, 0.035); }
  // a dub rimshot: a woody click thrown into the echo
  function rim(tr, t, v, wet) { noise({ t: t, d: 0.025, a: 0.0005, v: v, flt: { type: 'bandpass', f: 1900, q: 5 }, dest: tr.drums, verb: wet ? 1.2 : 0.6, verbDest: tr.dly }); }
  // 'lounge': the LAVA LOUNGE's house music - smoky dub / lo-fi in G minor, 78 bpm with a lazy swing: a round sub bass walking down,
  // Rhodes-ish skanks on the 2 and the 4 into the dub echo, a one-drop rim on the 3, dusty hats, vinyl crackle. The melodica sings
  // every 4th pass at 0, every other at 1, always from 2; 2: + an organ bubble and a shaker; 3: + fuller kick, rim throws, a dub siren
  TRACKS.lounge = {
    bpm: 78, swing: 0.11, calm: true,
    ch: [{ p: [58, 62, 65, 69], bl: [[0, 43, 5], [6, 55, 1], [7, 53, 2], [10, 50, 2], [12, 48, 2], [14, 46, 2]] },
      { p: [58, 62, 65, 69], bl: [[0, 43, 3], [3, 43, 1], [6, 50, 2], [8, 46, 4], [12, 45, 2], [14, 46, 2]] },
      { p: [58, 62, 63, 67], bl: [[0, 48, 5], [6, 48, 1], [7, 46, 2], [10, 43, 2], [12, 46, 2], [14, 48, 2]] },
      { p: [57, 60, 66, 69], bl: [[0, 50, 5], [6, 45, 2], [8, 48, 2], [10, 50, 2], [12, 54, 2], [14, 57, 2]] }],
    mel: [[[0, 74, 3], [3, 77, 1], [4, 79, 6], [12, 77, 2], [14, 74, 2]], [[0, 72, 8], [10, 70, 2], [12, 67, 4]],
      [[0, 70, 3], [3, 72, 1], [4, 74, 4], [8, 75, 4], [12, 74, 4]], [[0, 72, 6], [6, 69, 2], [8, 66, 8]],
      [[0, 79, 4], [4, 77, 2], [6, 74, 2], [8, 77, 6], [14, 79, 2]], [[0, 82, 6], [6, 81, 2], [8, 79, 8]],
      [[0, 75, 4], [4, 74, 4], [8, 72, 4], [12, 70, 4]], [[0, 69, 4], [4, 66, 4], [8, 67, 8]]],
    build: function (tr) {
      var c = S.ctx;
      tr.keys = Pad(tr, { n: 4, type: 'triangle', cut: 2200, q: 0.8, lvl: 0.2, spread: 0.6, dest: [[tr.cho, 1], [tr.dly, 0.55], [tr.verb, 0.3]] });
      tr.pad = Pad(tr, { n: 4, type: 'sine', cut: 1200, q: 0.5, lvl: 0.05, spread: 1.4, dest: [[tr.cho, 1], [tr.verb, 0.5]] });
      tr.bub = Pad(tr, { n: 3, type: 'square', cut: 1400, q: 1, lvl: 0.035, dest: [[tr.out, 0.7], [tr.verb, 0.2]] });
      tr.bass = Mono(tr, { osc: [['sine', -12, 0, 0.55], ['triangle', 0, 0, 0.8]], cut: 520, q: 0.7, lvl: 0.22, dest: [[tr.out, 1]] });
      tr.mel = Mono(tr, { osc: [['sawtooth', 0, -5, 1], ['square', 0, 6, 0.5]], cut: 1700, q: 1.2, vib: 12, lvl: 0.07, dest: [[tr.cho, 1], [tr.dly, 0.6], [tr.verb, 0.55]] });
      if (!S.crackle) S.crackle = crackleBuf(c);
      var cr = tn(tr, c.createBufferSource()); cr.buffer = S.crackle; cr.loop = true; tr.srcs.push(cr);
      var hp = tn(tr, c.createBiquadFilter()); hp.type = 'highpass'; hp.frequency.value = 700; cr.connect(hp); tr.crk = tgain(tr, 0, tr.out); hp.connect(tr.crk);
    },
    step: function (tr, s, t, sp) { zg = true; this.st(tr, s, t, sp); zg = false; },
    st: function (tr, s, t, sp) {
      var bar = (s >> 4) & 7, st = s & 15, I = tr.I, ch = this.ch[bar & 3], beat = sp * 4, i, pass = s >> 7;
      if (st === 0) {
        tr.keys.chord(ch.p, t); tr.pad.chord(ch.p, t); tr.bub.chord([ch.p[1] + 12, ch.p[2] + 12, ch.p[3] + 12], t);
        tr.keys.cutoff(1800 + I * 300, t, 0.5);
        tr.pad.swell(t, beat * 1.5, beat * 1.5, beat, 0.8 + I * 0.1);
        var cg = tr.crk.gain; cg.cancelScheduledValues(t); cg.setTargetAtTime(0.12, t, 0.02); cg.setTargetAtTime(0, t + beat * 4.3, 0.05);   // the crackle runs bar by bar (stops when muted)
      }
      if (tr.late) return;
      if (st === 4 || st === 12) stab(tr.keys, t, sp * 1.1, 1);
      if (I >= 1 && st === 14 && (bar & 1)) stab(tr.keys, t, sp * 0.6, 0.5);
      if (st === 8) { kick(tr, t, 0.55); rim(tr, t, 0.22, I >= 3 && (bar & 1)); }
      if (st === 0) kick(tr, t, 0.32 + I * 0.06);
      if (I >= 3 && st === 11) kick(tr, t, 0.35);
      if ((st & 1) === 0) hat(tr, t, ((st & 3) === 2 ? 0.15 : 0.07) * (I >= 2 ? 1.2 : 1));
      if (I >= 2 && (st & 1)) shaker(tr, t, 0.04);
      if (I >= 2 && (st & 3) === 2) stab(tr.bub, t, sp * 0.5, 1);
      for (i = 0; i < ch.bl.length; i++) if (ch.bl[i][0] === st) tr.bass.note(ch.bl[i][1], t, ch.bl[i][2] * sp * 0.92, st === 0 ? 1 : 0.8, { glide: 0.015, atk: 0.008, dec: 0.25, sus: 0.75, rel: 0.08 });
      if (I >= 2 || (I === 1 && pass % 2 === 1) || pass % 4 === 3) {
        var ph = this.mel[bar];
        for (i = 0; i < ph.length; i++) if (ph[i][0] === st) tr.mel.note(ph[i][1], t, ph[i][2] * sp * 0.9, 1, { glide: 0.03, atk: 0.03, dec: 0.4, sus: 0.75, rel: 0.2, vib: true });
      }
      if (I >= 3 && bar === 7 && st === 8) wob({ t: t, wave: S.wSoft, f: 520, f1: 1250, sweep: beat * 1.5, d: beat, hold: beat * 0.5, a: 0.05, v: 0.05, lfo: 6, depth: 60, flt: { type: 'lowpass', f: 2500 }, dest: tr.out, verb: 1, verbDest: tr.dly });
    }
  };
  // 'creep': the house job - E minor and almost nothing: a clock ticking in the dark house, a sub pulse like a held breath, a cold
  // drone of two sines beating. 1 (something stirs): + the tock doubles, a half-step pizzicato, the pulse twice a bar;
  // 2 (searching): + a heartbeat kick, a shaker and a tremolo minor-second cluster; 3 (loud / chase): + a kit, a low driving ostinato, a riser
  TRACKS.creep = {
    bpm: 60, calm: true,
    ch: [{ b: 40, p: [55, 59, 64, 66] }, { b: 40, p: [55, 59, 64, 67] }, { b: 36, p: [55, 59, 64, 66] }, { b: 35, p: [57, 60, 63, 66] }],
    build: function (tr) {
      tr.pad = Pad(tr, { n: 4, type: 'sawtooth', cut: 700, q: 1.5, lvl: 0.07, spread: 0.6, dest: [[tr.cho, 1], [tr.verb, 0.7]] });
      tr.sub = Mono(tr, { osc: [['sine', -12, 0, 0.6], ['triangle', 0, 0, 0.6]], cut: 320, q: 0.5, lvl: 0.26, dest: [[tr.out, 1]] });
      tr.glass = Mono(tr, { osc: [['sine', 0, 0, 1], ['sine', 0, 7, 0.8]], cut: 6000, q: 0.5, lvl: 0.04, dest: [[tr.cho, 1], [tr.verb, 0.9]] });
      tr.piz = Mono(tr, { osc: [['triangle', 0, 0, 1], ['sine', 12, 0, 0.3]], cut: 2200, q: 1, lvl: 0.12, dest: [[tr.out, 0.8], [tr.dly, 0.5], [tr.verb, 0.3]] });
      tr.str = Mono(tr, { osc: [['sawtooth', 0, -8, 1], ['sawtooth', 1, 6, 0.8]], cut: 1600, q: 1.5, vib: 30, lvl: 0.045, dest: [[tr.cho, 1], [tr.verb, 0.6]] });
      tr.ost = Mono(tr, { osc: [['sawtooth', 0, 0, 1], ['square', -12, 0, 0.4]], cut: 500, q: 4, lvl: 0.12, dest: [[tr.out, 1], [tr.dly, 0.2]] });
    },
    step: function (tr, s, t, sp) { zg = true; this.st(tr, s, t, sp); zg = false; },
    st: function (tr, s, t, sp) {
      var bar = (s >> 4) & 7, st = s & 15, I = tr.I, ch = this.ch[bar & 3], beat = sp * 4;
      if (st === 0) {
        tr.pad.chord(ch.p, t); tr.pad.swell(t, beat * 1.5, beat * 1.5, beat, 0.6 + I * 0.2); tr.pad.cutoff(550 + I * 250, t, 1.2);
        if ((bar & 1) === 0) tr.glass.note([83, 81, 79, 78][(bar >> 1) & 3], t, beat * 7, 1, { atk: 2, dec: 3, sus: 0.8, rel: 2 });
        if (I >= 2 && (bar & 1) === 0) tr.str.note(ch.p[2] + 12, t, beat * 6, 1, { atk: 1.2, dec: 2, sus: 0.8, rel: 1.2, vib: true });
      }
      if (tr.late) return;
      // the clock: tick ... tock on every beat; 8ths once something stirs, 16ths when it's loud
      if ((st & 3) === 0) clk(tr, t, 0.14, (st & 7) === 0);
      else if (I >= 1 && (st & 3) === 2) clk(tr, t, 0.05, false);
      else if (I >= 3) clk(tr, t, 0.03, true);
      // the sub pulse: a held breath on the 1 (and the 3 once things stir)
      if (st === 0 || (I >= 1 && st === 8)) tr.sub.note(ch.b, t, beat * (I >= 1 ? 1.6 : 2.6), st === 0 ? 1 : 0.7, { atk: 0.08, dec: 0.8, sus: 0.5, rel: 0.5 });
      if (I >= 1 && (st === 0 || st === 6 || st === 8 || st === 14)) tr.piz.note(ch.b + 24 + ((st === 6 || st === 14) ? 1 : 0), t, sp * 0.8, st === 0 ? 1 : 0.75, { atk: 0.002, dec: 0.18, sus: 0.05, rel: 0.1 });
      if (I >= 2) {
        if (st === 0 || st === 3 || st === 8 || st === 11) kick(tr, t, (st === 0 || st === 8) ? 0.5 : 0.35);
        if ((st & 1) === 0) shaker(tr, t, (st & 3) === 2 ? 0.07 : 0.04);
      }
      if (I >= 3) {
        if ((st & 1) === 0) tr.ost.note(ch.b + 12 + ((st & 7) === 6 ? 1 : 0), t, sp * 1.2, (st & 3) === 0 ? 1 : 0.7, { fenv: 2.5, fdec: 0.1, sus: 0.3, rel: 0.05, cut: 700 });
        if (st === 4 || st === 12) snare(tr, t, 0.5, 'gated');
        hat(tr, t, (st & 3) === 2 ? 0.14 : 0.06);
        if (bar === 7 && st === 0) riserTr(tr, t, beat * 4);
      }
    }
  };

  /* ---- chapter 3 mission 3 (GEFEN) scores ---------------------------------------------------------------------------------------- */
  // 'golden': the sunset chase down the coast road - D major synthwave at 108: Gmaj7 - A(add9) - F#m7 - Bm9, pumping pads, a gated
  // snare, a bass in 8ths with octave pops, sparkle bells. 1: + four on the floor, a 16th arp, 8th hats, a crash every 8 bars;
  // 2: + the lead sings the 8-bar hook, open hats, a riser into the top; 3: + 16th bass, bells doubling the hook, toms into the turn
  TRACKS.golden = {
    bpm: 108,
    ch: [{ b: 43, p: [55, 59, 62, 66] }, { b: 45, p: [57, 61, 64, 71] }, { b: 42, p: [54, 57, 61, 64] }, { b: 47, p: [57, 61, 62, 66] }],
    lead: [[[0, 74, 4], [4, 76, 2], [6, 78, 6], [12, 81, 4]], [[0, 79, 3], [3, 78, 1], [4, 76, 4], [8, 73, 4], [12, 76, 4]],
      [[0, 78, 6], [6, 76, 2], [8, 73, 4], [12, 69, 4]], [[0, 71, 8], [8, 73, 4], [12, 74, 4]],
      [[0, 83, 6], [6, 81, 2], [8, 78, 4], [12, 79, 4]], [[0, 81, 6], [6, 76, 2], [8, 85, 8]],
      [[0, 81, 4], [4, 78, 4], [8, 76, 4], [12, 73, 4]], [[0, 74, 10], [10, 76, 2], [12, 78, 4]]],
    build: function (tr) {
      tr.pad = Pad(tr, { n: 4, cut: 1700, q: 0.9, lvl: 0.06, spread: 1.1, dest: [[tr.cho, 1], [tr.verb, 0.4]] });
      tr.bass = Mono(tr, { osc: [['sawtooth', 0, -5, 1], ['square', -12, 4, 0.35]], cut: 500, q: 4, lvl: 0.22, dest: [[tr.out, 1]] });
      tr.arp = Mono(tr, { osc: [['square', 12, 0, 1], ['sawtooth', 12, 7, 0.4]], cut: 2300, q: 2.5, lvl: 0.065, dest: [[tr.out, 0.9], [tr.dly, 0.7], [tr.verb, 0.25]] });
      tr.lead = Mono(tr, { osc: [['sawtooth', 0, -8, 1], ['sawtooth', 0, 9, 1], ['square', 12, 0, 0.16]], cut: 2700, q: 1.4, vib: 15, lvl: 0.064, dest: [[tr.cho, 1], [tr.dly, 0.5], [tr.verb, 0.55]] });
      tr.bell = Mono(tr, { osc: [['sine', 0, 0, 1], ['sine', 19, 0, 0.18]], cut: 7000, q: 0.5, lvl: 0.055, dest: [[tr.out, 0.6], [tr.dly, 0.9], [tr.verb, 0.8]] });
    },
    step: function (tr, s, t, sp) { zg = true; this.st(tr, s, t, sp); zg = false; },
    st: function (tr, s, t, sp) {
      var bar = (s >> 4) & 7, st = s & 15, I = tr.I, ch = this.ch[bar & 3], beat = sp * 4, i;
      if (st === 0) {
        tr.pad.chord(ch.p, t); tr.pad.cutoff(1400 + I * 500 + (bar >= 4 ? 300 : 0), t, 0.7);
        if (I >= 1 && bar === 0) crash(tr, t, I >= 3 ? 0.8 : 0.55);
        if (I >= 3 && bar === 4) crash(tr, t, 0.6);
      }
      if ((st & 3) === 0) tr.pad.pump(t, beat, I >= 1 ? 0.7 : 0.5);
      if (tr.late) return;
      if (st === 0 || st === 8 || (I >= 1 && (st === 4 || st === 12)) || (I >= 3 && st === 14 && (bar & 1))) kick(tr, t, 0.95);
      if (st === 4 || st === 12) snare(tr, t, I >= 1 ? 0.75 : 0.55, I >= 2 ? 'both' : 'gated');
      if (I === 0) { if ((st & 3) === 2) hat(tr, t, 0.26); }
      else { if ((st & 1) === 0) hat(tr, t, (st & 3) === 2 ? 0.32 : 0.16); else if (I >= 3) hat(tr, t, 0.08); }
      if (I >= 2 && (st === 14 || (I >= 3 && st === 6))) hat(tr, t, 0.2, true);
      var root = ch.b;
      if ((bar & 3) === 3 && st >= 12) root = [45, 45, 44, 44][st - 12];      // B - A - G# - G walking into the top
      if ((st & 1) === 0 || I >= 3) {
        var acc = [1, 0.55, 0.85, 0.6][st & 3], oct = (st & 3) === 2 ? 12 : 0;
        tr.bass.note(root + oct, t, sp * (I >= 3 ? 0.6 : 1.4), acc, { fenv: 3 + acc * 3, fdec: 0.11, sus: 0.55, rel: 0.035, cut: 420 + I * 100 });
      }
      if (I >= 1) {
        var seq = [0, 1, 2, 3, 4, 3, 2, 1, 0, 2, 1, 3, 2, 4, 3, 1], idx = seq[st], m = idx === 4 ? ch.p[0] + 12 : ch.p[idx];
        tr.arp.note(m, t, sp * 0.55, (st & 3) === 0 ? 1 : 0.7, { fenv: 2.4, fdec: 0.09, sus: 0.3, rel: 0.05, cut: 1500 + I * 350 });
      }
      var ph = this.lead[bar];
      if (I >= 2) for (i = 0; i < ph.length; i++) if (ph[i][0] === st) {
        tr.lead.note(ph[i][1], t, ph[i][2] * sp * 0.9, 1, { glide: 0.02, fenv: 1.7, fdec: 0.3, sus: 0.75, atk: 0.01, rel: 0.14, vib: true });
        if (I >= 3) tr.bell.note(ph[i][1] + 12, t, sp * 2, 0.7, { atk: 0.002, dec: 0.5, sus: 0.1, rel: 0.4 });
      }
      if (I <= 1 && ((st === 0 && !(bar & 1)) || (st === 10 && (bar & 1)))) tr.bell.note(ch.p[(bar + (st ? 2 : 3)) & 3] + 24, t, sp * 3, 1, { atk: 0.002, dec: 0.7, sus: 0.12, rel: 0.6 });
      if (I >= 2 && bar === 7 && st === 0) riserTr(tr, t, beat * 4);
      if (I >= 3 && bar === 7 && st >= 12) tom(tr, t, [196, 165, 147, 110][st - 12], 0.8);
    }
  };
  // 'party': the pool club at the villa - A minor house at 124: Am9 - Fmaj9 - Cmaj7 - G6/9, four on the floor, a clap on the 2 and
  // the 4, the offbeat open hat, an offbeat bass. 1: + 16th hats, a bass pick-up, the stabs every other bar; 2: + piano stabs every
  // bar, a shaker, a riser into the top; 3: + a filtered vocal chop. Under water it comes through HAudio.muffle(k).
  TRACKS.party = {
    bpm: 124,
    ch: [{ b: 45, p: [60, 64, 67, 71] }, { b: 41, p: [57, 60, 64, 67] }, { b: 48, p: [59, 64, 67, 72] }, { b: 43, p: [59, 62, 64, 69] }],
    chop: [[0, 76, 2], [3, 79, 1], [6, 76, 2], [8, 81, 2], [11, 79, 1], [14, 76, 2]],
    build: function (tr) {
      tr.pad = Pad(tr, { n: 4, cut: 1300, q: 0.8, lvl: 0.042, spread: 1.2, dest: [[tr.cho, 1], [tr.verb, 0.5]] });
      tr.keys = Pad(tr, { n: 4, type: 'square', cut: 2600, q: 1.1, lvl: 0.1, spread: 0.5, dest: [[tr.cho, 1], [tr.dly, 0.28], [tr.verb, 0.25]] });
      tr.bass = Mono(tr, { osc: [['sawtooth', 0, 0, 0.7], ['sine', -12, 0, 0.9]], cut: 400, q: 2.5, lvl: 0.21, dest: [[tr.out, 1]] });
      tr.vox = Mono(tr, { osc: [['sawtooth', 0, -6, 1], ['sawtooth', 0, 6, 1]], cut: 1300, q: 7, vib: 10, lvl: 0.045, dest: [[tr.cho, 1], [tr.dly, 0.5], [tr.verb, 0.5]] });
    },
    step: function (tr, s, t, sp) { zg = true; this.st(tr, s, t, sp); zg = false; },
    st: function (tr, s, t, sp) {
      var bar = (s >> 4) & 7, st = s & 15, I = tr.I, ch = this.ch[bar & 3], beat = sp * 4, i;
      if (st === 0) {
        tr.pad.chord(ch.p, t); tr.keys.chord([ch.p[0] + 12, ch.p[1] + 12, ch.p[2] + 12, ch.p[3] + 12], t);
        tr.pad.cutoff(1000 + I * 400, t, 0.8); tr.keys.cutoff(2000 + I * 400, t, 0.3);
        if (I >= 1 && bar === 0) crash(tr, t, 0.5);
      }
      if ((st & 3) === 0) tr.pad.pump(t, beat, 0.78);
      if (tr.late) return;
      var drop = I >= 2 && bar === 7 && st >= 12;                       // the kick drops out for the last beat before the top
      if ((st & 3) === 0 && !drop) kick(tr, t, 0.82);
      if (st === 4 || st === 12) snare(tr, t, I >= 1 ? 0.6 : 0.45, 'clap');
      if ((st & 3) === 2) hat(tr, t, 0.26, true);
      if (I >= 1 && (st & 1)) hat(tr, t, 0.07);
      if (I >= 2 && (st & 3) === 0) shaker(tr, t, 0.05);
      if ((st & 3) === 2) tr.bass.note(ch.b + (st === 14 && I >= 1 ? 12 : 0), t, sp * 1.5, 1, { fenv: 3, fdec: 0.12, sus: 0.6, rel: 0.04, cut: 360 + I * 80 });
      if (I >= 1 && st === 15 && (bar & 1)) tr.bass.note(ch.b + 7, t, sp * 0.8, 0.6, { fenv: 2.5, fdec: 0.1, sus: 0.5, rel: 0.03 });
      if ((I >= 2 || (I === 1 && (bar & 1))) && (st === 3 || st === 6 || st === 10 || st === 13)) stab(tr.keys, t, sp * 0.7, st === 6 ? 1 : 0.8);
      if (I >= 3) for (i = 0; i < this.chop.length; i++) if (this.chop[i][0] === st) tr.vox.note(this.chop[i][1], t, this.chop[i][2] * sp * 0.8, 1, { glide: 0.025, atk: 0.008, dec: 0.15, sus: 0.6, rel: 0.06, fenv: 1.8, fdec: 0.18, vib: true });
      if (I >= 2 && bar === 7 && st === 0) riserTr(tr, t, beat * 4);
    }
  };
  // 'villa': late night at the villa - D minor deep house at 118 with a lazy swing: Dm9 - Gm9 - Bbmaj9 - A7b9, a soft kick, Rhodes
  // stabs into the echo, a round sub bass, rims, brushed hats. The lead sings every 4th pass at 0-1, always from 2; 3: + claps
  TRACKS.villa = {
    bpm: 118, swing: 0.08, calm: true,
    ch: [{ b: 38, p: [53, 57, 60, 64] }, { b: 43, p: [58, 62, 65, 69] }, { b: 46, p: [57, 60, 62, 65] }, { b: 45, p: [55, 61, 64, 70] }],
    bl: [[0, 0, 3], [6, 0, 1], [7, 12, 1], [10, 0, 2], [14, 7, 2]],
    mel: [[[4, 72, 2], [6, 74, 4], [12, 77, 4]], [[0, 77, 6], [8, 74, 4], [12, 70, 4]], [[0, 72, 8], [10, 69, 2], [12, 74, 4]], [[0, 73, 6], [8, 70, 4], [12, 69, 4]],
      [[0, 81, 6], [6, 79, 2], [8, 77, 4], [12, 76, 4]], [[0, 74, 8], [8, 77, 4], [12, 79, 4]], [[0, 81, 4], [4, 77, 4], [8, 74, 8]], [[0, 76, 6], [6, 73, 2], [8, 70, 4], [12, 69, 4]]],
    build: function (tr) {
      tr.keys = Pad(tr, { n: 4, type: 'triangle', cut: 1900, q: 0.8, lvl: 0.14, spread: 0.6, dest: [[tr.cho, 1], [tr.dly, 0.6], [tr.verb, 0.35]] });
      tr.pad = Pad(tr, { n: 4, type: 'sawtooth', cut: 850, q: 0.6, lvl: 0.035, spread: 1.4, dest: [[tr.cho, 1], [tr.verb, 0.6]] });
      tr.bass = Mono(tr, { osc: [['sine', 0, 0, 1], ['triangle', 0, 0, 0.35]], cut: 420, q: 0.7, lvl: 0.24, dest: [[tr.out, 1]] });
      tr.lead = Mono(tr, { osc: [['sine', 0, 0, 1], ['triangle', 12, 3, 0.15]], cut: 3000, q: 0.5, vib: 10, lvl: 0.08, dest: [[tr.cho, 1], [tr.dly, 0.7], [tr.verb, 0.7]] });
    },
    step: function (tr, s, t, sp) { zg = true; this.st(tr, s, t, sp); zg = false; },
    st: function (tr, s, t, sp) {
      var bar = (s >> 4) & 7, st = s & 15, I = tr.I, ch = this.ch[bar & 3], beat = sp * 4, i, pass = s >> 7;
      if (st === 0) {
        tr.keys.chord(ch.p, t); tr.pad.chord(ch.p, t);
        tr.keys.cutoff(1500 + I * 300, t, 0.5); tr.pad.swell(t, beat * 2, beat, beat, 0.7 + I * 0.1);
      }
      if (tr.late) return;
      if ((st & 3) === 0 && (I >= 1 || st === 0 || st === 8)) kick(tr, t, 0.48 + I * 0.06);
      if ((st & 3) === 2) hat(tr, t, I >= 2 ? 0.14 : 0.1, I >= 2);
      if (I >= 1 && (st & 1)) shaker(tr, t, 0.035);
      if (st === 12 || (I >= 1 && st === 7 && (bar & 1))) rim(tr, t, 0.16, st === 7);
      if (I >= 3 && (st === 4 || st === 12)) snare(tr, t, 0.35, 'clap');
      if (st === 3 || st === 10 || (I >= 1 && st === 14 && !(bar & 1))) stab(tr.keys, t, sp * (st === 10 ? 1.6 : 1.1), st === 3 ? 1 : 0.8);
      for (i = 0; i < this.bl.length; i++) if (this.bl[i][0] === st) tr.bass.note(ch.b + this.bl[i][1], t, this.bl[i][2] * sp * 0.9, st === 0 ? 1 : 0.75, { glide: 0.01, atk: 0.006, dec: 0.25, sus: 0.7, rel: 0.07 });
      if (I >= 2 || pass % 4 === 3) {
        var ph = this.mel[bar];
        for (i = 0; i < ph.length; i++) if (ph[i][0] === st) tr.lead.note(ph[i][1], t, ph[i][2] * sp * 0.9, 1, { glide: 0.03, atk: 0.02, dec: 0.5, sus: 0.7, rel: 0.3, vib: true });
      }
    }
  };
  // 'flight': take-off and the title - E major ambient at 72: Emaj9 - C#m11 - Amaj7#11 - Bsus4, a wide pad that breathes, a
  // shimmer an octave up, a sub drone, bells into the echo. 1: + a soft 8th pulse; 2: + a heartbeat kick and a shaker; 3: + the lead,
  // a half-time snare, a riser into the top
  TRACKS.flight = {
    bpm: 72, calm: true,
    ch: [{ b: 40, p: [56, 59, 63, 66] }, { b: 37, p: [56, 59, 61, 66] }, { b: 45, p: [57, 61, 63, 68] }, { b: 47, p: [59, 64, 66, 71] }],
    mel: [[[0, 71, 8], [8, 75, 4], [12, 78, 4]], [[0, 80, 12], [12, 78, 4]], [[0, 76, 8], [8, 75, 4], [12, 73, 4]], [[0, 76, 8], [8, 78, 8]],
      [[0, 78, 6], [6, 80, 2], [8, 83, 8]], [[0, 85, 8], [8, 83, 4], [12, 80, 4]], [[0, 81, 8], [8, 80, 4], [12, 78, 4]], [[0, 76, 12], [12, 78, 4]]],
    build: function (tr) {
      tr.pad = Pad(tr, { n: 5, type: 'sawtooth', cut: 1000, q: 0.5, lvl: 0.048, spread: 1.6, dest: [[tr.cho, 1], [tr.verb, 0.9]] });
      tr.pad2 = Pad(tr, { n: 3, type: 'sine', cut: 4000, q: 0.5, lvl: 0.04, spread: 0.8, dest: [[tr.cho, 1], [tr.verb, 0.9]] });
      tr.sub = Mono(tr, { osc: [['sine', 0, 0, 1], ['triangle', 12, 0, 0.12]], cut: 300, q: 0.5, lvl: 0.22, dest: [[tr.out, 1]] });
      tr.bell = Mono(tr, { osc: [['sine', 0, 0, 1], ['sine', 12, 4, 0.25], ['sine', 24, -3, 0.08]], cut: 8000, q: 0.5, lvl: 0.06, dest: [[tr.out, 0.5], [tr.dly, 0.9], [tr.verb, 0.9]] });
      tr.arp = Mono(tr, { osc: [['triangle', 0, 0, 1]], cut: 1700, q: 1.5, lvl: 0.06, dest: [[tr.out, 0.7], [tr.dly, 0.7], [tr.verb, 0.5]] });
      tr.lead = Mono(tr, { osc: [['sawtooth', 0, -6, 0.5], ['triangle', 0, 5, 1]], cut: 2000, q: 0.8, vib: 14, lvl: 0.058, dest: [[tr.cho, 1], [tr.dly, 0.6], [tr.verb, 0.8]] });
    },
    step: function (tr, s, t, sp) { zg = true; this.st(tr, s, t, sp); zg = false; },
    st: function (tr, s, t, sp) {
      var bar = (s >> 4) & 7, st = s & 15, I = tr.I, ch = this.ch[bar & 3], beat = sp * 4, i;
      if (st === 0) {
        tr.pad.chord(ch.p, t); tr.pad2.chord([ch.p[1] + 12, ch.p[2] + 12, ch.p[3] + 12], t);
        tr.pad.swell(t, beat * 2, beat * 1.5, beat * 1.5, 0.8 + I * 0.12); tr.pad2.swell(t, beat * 3, beat * 0.5, beat * 2, 0.5 + I * 0.2);
        tr.pad.cutoff(850 + I * 350 + (bar >= 4 ? 200 : 0), t, 2);
        tr.sub.note(ch.b, t, beat * 3.8, 1, { atk: 0.6, dec: 1.5, sus: 0.8, rel: 1 });
      }
      if (tr.late) return;
      if ((st === 0 && !(bar & 1)) || st === 6 || (st === 10 && (bar & 1))) tr.bell.note(ch.p[st === 0 ? 3 : st === 6 ? 2 : 1] + 12 + (st === 10 ? 12 : 0), t, sp * 3, st ? 0.7 : 1, { atk: 0.002, dec: 0.9, sus: 0.1, rel: 0.8 });
      if (I >= 1 && (st & 1) === 0) {
        var seq = [0, 2, 1, 3, 2, 1, 3, 2];
        tr.arp.note(ch.p[seq[st >> 1]] + 12, t, sp * 0.9, (st & 3) === 0 ? 0.9 : 0.6, { fenv: 1.8, fdec: 0.15, atk: 0.004, dec: 0.25, sus: 0.2, rel: 0.15, cut: 1300 + I * 300 });
      }
      if (I >= 2 && (st === 0 || st === 3)) kick(tr, t, st === 0 ? 0.5 : 0.35);
      if (I >= 2 && (st & 1) === 0) shaker(tr, t, (st & 3) === 2 ? 0.05 : 0.03);
      if (I >= 3) {
        var ph = this.mel[bar];
        for (i = 0; i < ph.length; i++) if (ph[i][0] === st) tr.lead.note(ph[i][1], t, ph[i][2] * sp * 0.92, 1, { glide: 0.04, atk: 0.06, dec: 0.6, sus: 0.8, rel: 0.4, fenv: 1.3, fdec: 0.5, vib: true });
        if (st === 8) snare(tr, t, 0.35, 'gated');
        if (bar === 7 && st === 0) riserTr(tr, t, beat * 4);
      }
    }
  };

  /* ---- chapter 3, mission 4 "LOS ANGELES": nine scores (all invented). musicIntensity 0..3 adds layers in each of them. --------- */
  // a tight, dry snare for the breaks (the kit's own nodes, no reverb tail to speak of); a ghost note is the same thing at a tenth
  function snT(tr, t, v) {
    var k = tr.kit, f = k.sbp.frequency, o = k.so.frequency;
    f.cancelScheduledValues(t); f.setValueAtTime(2100, t); hit(k.sg.gain, t, v, 0.0005, 0.004, 0.042);
    o.cancelScheduledValues(t); o.setValueAtTime(265, t); o.setTargetAtTime(185, t, 0.015); hit(k.sog.gain, t, 0.6 * v, 0.0005, 0.004, 0.024);
  }
  function phrase(v, ph, st, t, sp, vel, n) { for (var i = 0; i < ph.length; i++) if (ph[i][0] === st) v.note(ph[i][1], t, ph[i][2] * sp * 0.92, vel, n); }

  // 'la_day': the drive in from the airport - a lazy west-coast synth-funk at 92 with a swung sixteenth: Bbmaj7 - Am7 - Gm9 - C13,
  // electric-piano stabs off the beat, a rubber bass that slides, claps, and from 1 a high sine lead whining its way down the scale.
  // 0: keys, bass, kick and clap; 1: + the lead; 2: + shaker and a clav; 3: + the lead an octave up in the answers, open hats
  TRACKS.la_day = {
    bpm: 92, swing: 0.14, calm: true,
    ch: [{ b: 34, p: [58, 62, 65, 69] }, { b: 34, p: [58, 62, 65, 69] }, { b: 33, p: [57, 60, 64, 67] }, { b: 33, p: [57, 60, 64, 67] },
      { b: 31, p: [55, 58, 62, 69] }, { b: 31, p: [55, 58, 62, 69] }, { b: 36, p: [58, 62, 64, 69] }, { b: 36, p: [58, 60, 64, 67] }],
    lead: [[[0, 81, 6], [6, 79, 2], [8, 77, 6], [14, 74, 2]], [[0, 77, 3], [3, 74, 5], [10, 72, 2], [12, 74, 4]],
      [[0, 79, 6], [6, 76, 2], [8, 72, 4], [12, 76, 4]], [[0, 76, 3], [3, 72, 9]],
      [[0, 77, 4], [4, 79, 4], [8, 82, 6], [14, 81, 2]], [[0, 79, 3], [3, 74, 5], [10, 77, 2], [12, 74, 4]],
      [[0, 76, 6], [6, 74, 2], [8, 72, 4], [12, 69, 4]], [[0, 72, 3], [3, 67, 3], [6, 69, 2], [8, 72, 8]]],
    clav: [[2, 0], [3, 2], [7, 1], [10, 3], [11, 2], [14, 1]],
    build: function (tr) {
      tr.drums.gain.value = 0.62;
      tr.keys = Pad(tr, { n: 4, type: 'triangle', cut: 2200, q: 0.9, lvl: 0.16, spread: 0.5, dest: [[tr.cho, 1], [tr.verb, 0.3], [tr.dly, 0.15]] });
      tr.pad = Pad(tr, { n: 4, cut: 900, q: 0.7, lvl: 0.03, spread: 1.1, dest: [[tr.cho, 1], [tr.verb, 0.5]] });
      tr.bass = Mono(tr, { osc: [['sawtooth', 0, 0, 0.55], ['sine', 0, 0, 1], ['square', -12, 0, 0.2]], cut: 520, q: 3.2, lvl: 0.18, dest: [[tr.out, 1]] });
      tr.lead = Mono(tr, { osc: [['sine', 0, 0, 1], ['sawtooth', 0, 5, 0.22]], cut: 3600, q: 1, vib: 16, lvl: 0.06, dest: [[tr.cho, 1], [tr.dly, 0.3], [tr.verb, 0.4]] });
      tr.clav = Mono(tr, { osc: [['square', 0, 0, 1], ['sawtooth', 12, 4, 0.3]], cut: 1100, q: 5, lvl: 0.05, dest: [[tr.out, 1], [tr.dly, 0.25], [tr.verb, 0.15]] });
    },
    step: function (tr, s, t, sp) { zg = true; this.st(tr, s, t, sp); zg = false; },
    st: function (tr, s, t, sp) {
      var bar = (s >> 4) & 7, st = s & 15, I = tr.I, ch = this.ch[bar], beat = sp * 4, i;
      if (st === 0) { tr.keys.chord(ch.p, t); tr.pad.chord([ch.p[0] - 12, ch.p[1], ch.p[2], ch.p[3]], t); tr.pad.swell(t, beat, beat * 2, beat, 1); tr.keys.cutoff(1900 + I * 350, t, 0.3); }
      if (st === 0 || st === 3 || st === 6 || st === 11 || (st === 14 && (bar & 1))) stab(tr.keys, t, sp * (st === 0 ? 2.6 : 1.2), st === 0 ? 1 : 0.7);
      var b = st === 0 ? [0, 2.6, 1] : st === 3 ? [0, 0.8, 0.7] : st === 6 ? [12, 0.9, 0.8] : st === 8 ? [0, 1.6, 0.9] : st === 10 ? [7, 0.9, 0.7] : st === 11 ? [10, 0.9, 0.7] : st === 14 ? [bar & 1 ? -2 : 12, 1.2, 0.8] : null;
      if (b) tr.bass.note(ch.b + b[0], t, sp * b[1], b[2], { glide: st === 11 || st === 14 ? 0.03 : 0, fenv: 2.8, fdec: 0.16, sus: 0.6, rel: 0.05, cut: 430 + I * 70 });
      if (tr.late) return;
      if (st === 0 || st === 7 || st === 10) kick(tr, t, st === 0 ? 0.85 : 0.7);
      if (st === 4 || st === 12) snare(tr, t, 0.42 + 0.06 * I, 'clap');
      if ((st & 1) === 0) hat(tr, t, (st & 3) === 2 ? 0.2 : 0.1); else if (I >= 2) shaker(tr, t, 0.045);
      if (I >= 3 && st === 14) hat(tr, t, 0.2, true);
      if (I >= 1 && ((bar & 2) === 0 || I >= 3)) phrase(tr.lead, this.lead[bar], st, t, sp, 1, { glide: 0.07, atk: 0.02, dec: 0.2, sus: 0.8, rel: 0.12, vib: true });
      if (I >= 3 && (bar & 2)) phrase(tr.lead, this.lead[bar], st, t, sp, 0.8, { glide: 0.07, atk: 0.02, dec: 0.2, sus: 0.8, rel: 0.12, vib: true });
      if (I >= 2) for (i = 0; i < this.clav.length; i++) if (this.clav[i][0] === st) tr.clav.note(ch.p[this.clav[i][1]] + 12, t, sp * 0.6, 0.9, { fenv: 4, fdec: 0.07, sus: 0.2, rel: 0.04 });
    }
  };
  // 'la_deal': the deal at the yard - 84, D with a flat second hanging over it. A bass that only pulses, a heartbeat, ticks, a pad
  // that will not resolve. 0: pulse, heartbeat, pad; 1: + the three-note bell figure, a rim; 2: + shivering strings; 3: + toms closing in
  TRACKS.la_deal = {
    bpm: 84, calm: true,
    ch: [[50, 57, 62, 65], [50, 57, 63, 65], [50, 56, 62, 65], [50, 57, 62, 64], [48, 55, 62, 65], [50, 57, 63, 67], [50, 56, 62, 68], [49, 57, 61, 64]],
    bell: [[[0, 74, 4], [6, 75, 4], [12, 72, 4]], [], [[0, 74, 4], [6, 77, 4], [12, 75, 4]], [], [[0, 69, 4], [6, 75, 4], [12, 74, 4]], [], [[0, 74, 4], [6, 73, 6]], []],
    build: function (tr) {
      tr.pad = Pad(tr, { n: 4, cut: 800, q: 1.4, lvl: 0.055, spread: 1.4, dest: [[tr.cho, 1], [tr.verb, 0.6]] });
      tr.bass = Mono(tr, { osc: [['sawtooth', 0, -5, 1], ['sawtooth', 0, 6, 0.8], ['sine', -12, 0, 0.9]], cut: 240, q: 3, lvl: 0.2, dest: [[tr.out, 1]] });
      tr.bell = Mono(tr, { osc: [['sine', 0, 0, 1], ['sine', 19, 0, 0.3], ['triangle', 12, 3, 0.2]], cut: 4000, q: 0.7, lvl: 0.06, dest: [[tr.out, 1], [tr.dly, 0.6], [tr.verb, 0.6]] });
      tr.str = Mono(tr, { osc: [['sawtooth', 0, -8, 1], ['sawtooth', 0, 9, 1]], cut: 1500, q: 1.2, lvl: 0.035, dest: [[tr.cho, 1], [tr.verb, 0.5]] });
    },
    step: function (tr, s, t, sp) { zg = true; this.st(tr, s, t, sp); zg = false; },
    st: function (tr, s, t, sp) {
      var bar = (s >> 4) & 7, st = s & 15, I = tr.I, ch = this.ch[bar], beat = sp * 4;
      if (st === 0) { tr.pad.chord(ch, t); tr.pad.swell(t, beat * 1.5, beat, beat * 1.5, 1); tr.pad.cutoff(650 + I * 260, t, 1); }
      if ((st & 1) === 0) tr.bass.note(38 + (st === 14 && bar === 7 ? 1 : 0), t, sp * 1.3, (st & 7) === 0 ? 1 : 0.6, { fenv: 1.8 + 0.4 * I, fdec: 0.12, sus: 0.5, rel: 0.05, cut: 200 + I * 60 });
      if (tr.late) return;
      if (st === 0) kick(tr, t, 0.7); if (st === 3) kick(tr, t, 0.42);
      if ((st & 3) === 2) clk(tr, t, 0.1 + 0.03 * I, st === 10);
      if (I >= 1) { if (st === 12) rim(tr, t, 0.16, true); phrase(tr.bell, this.bell[bar], st, t, sp, 1, { atk: 0.003, dec: 0.5, sus: 0.25, rel: 0.5 }); }
      if (I >= 2) tr.str.note(ch[3] + 12, t, sp * 0.8, (st & 3) === 0 ? 1 : 0.55, { atk: 0.012, dec: 0.06, sus: 0.5, rel: 0.05 });
      if (I >= 3) { if (st === 8 || st === 11 || st === 14) tom(tr, t, st === 8 ? 82 : st === 11 ? 73 : 98, 0.6); if (bar === 7 && st === 8) riserTr(tr, t, beat * 2); }
    }
  };
  // 'la_fight': the gang battles - a 132 breakbeat in E minor with a detuned bass that growls the riff. 0: the lull between waves
  // (the bass pulsing, hats, a low pad); 1: + the break and the riff; 2: + stabs and the hook; 3: + sixteenth hats, the arp, crashes
  TRACKS.la_fight = {
    bpm: 132,
    root: [40, 40, 36, 38, 40, 43, 45, 47],
    ch: [[64, 67, 71, 74], [64, 67, 71, 76], [60, 64, 67, 71], [62, 66, 69, 74], [64, 67, 71, 74], [62, 67, 71, 74], [64, 69, 72, 76], [63, 66, 71, 75]],
    riff: [[0, 0, 1.6, 1], [3, 0, 0.8, 0.8], [6, 3, 0.9, 0.9], [8, 0, 1.5, 1], [11, -2, 0.9, 0.8], [13, 7, 0.8, 0.7], [14, 12, 1.2, 0.9]],
    hook: [[[0, 76, 2], [3, 79, 2], [6, 76, 2], [8, 83, 4], [12, 81, 2], [14, 79, 2]], [[0, 76, 6], [8, 74, 2], [10, 76, 4]],
      [[0, 76, 2], [3, 79, 2], [6, 76, 2], [8, 84, 4], [12, 83, 2], [14, 79, 2]], [[0, 78, 6], [8, 81, 2], [10, 78, 4]]],
    build: function (tr) {
      tr.pad = Pad(tr, { n: 4, cut: 1500, q: 1.3, lvl: 0.06, dest: [[tr.cho, 1], [tr.verb, 0.35]] });
      tr.bass = Mono(tr, { osc: [['sawtooth', 0, -11, 1], ['sawtooth', 0, 11, 1], ['square', -12, 0, 0.5]], cut: 520, q: 3.5, lvl: 0.2, dest: [[tr.out, 1]] });
      tr.lead = Mono(tr, { osc: [['square', 0, -6, 1], ['sawtooth', 0, 7, 0.8]], cut: 2600, q: 2.2, vib: 10, lvl: 0.06, dest: [[tr.cho, 1], [tr.dly, 0.35], [tr.verb, 0.35]] });
      tr.arp = Mono(tr, { osc: [['square', 12, 0, 1]], cut: 3000, q: 3, lvl: 0.045, dest: [[tr.out, 1], [tr.dly, 0.5], [tr.verb, 0.2]] });
    },
    step: function (tr, s, t, sp) { zg = true; this.st(tr, s, t, sp); zg = false; },
    st: function (tr, s, t, sp) {
      var bar = (s >> 4) & 7, st = s & 15, I = tr.I, rt = this.root[bar], ch = this.ch[bar], beat = sp * 4, i;
      if (st === 0) { tr.pad.chord(ch, t); tr.pad.cutoff(900 + I * 500, t, 0.3); if (I === 0) tr.pad.swell(t, beat, beat * 2, beat, 0.7); if (I >= 3 && (bar & 3) === 0) crash(tr, t, 0.8); }
      if (I === 0) { if ((st & 1) === 0) tr.bass.note(rt, t, sp * 1.2, (st & 7) === 0 ? 0.8 : 0.5, { fenv: 1.6, fdec: 0.1, sus: 0.5, rel: 0.04, cut: 300 }); }
      else for (i = 0; i < this.riff.length; i++) { var r = this.riff[i]; if (r[0] === st) tr.bass.note(rt + r[1], t, sp * r[2], r[3], { glide: r[0] === 14 ? 0.02 : 0, fenv: 3.2, fdec: 0.11, sus: 0.55, rel: 0.04, cut: 420 + I * 110 }); }
      if (tr.late) return;
      if (I === 0) { if ((st & 3) === 2) hat(tr, t, 0.2); if (st === 0) kick(tr, t, 0.6); if (st === 12 && (bar & 1)) rim(tr, t, 0.2, true); return; }
      if (st === 0 || st === 10 || (st === 3 && (bar & 1)) || (I >= 3 && st === 7)) kick(tr, t, st === 0 ? 1 : 0.85);
      if (st === 4 || st === 12) snT(tr, t, 0.8); else if (st === 7 || st === 9 || st === 15) snT(tr, t, 0.1 + 0.03 * I);
      if (I >= 3) hat(tr, t, (st & 3) === 2 ? 0.3 : (st & 1) ? 0.09 : 0.17); else if ((st & 1) === 0) hat(tr, t, (st & 3) === 2 ? 0.3 : 0.16);
      if (st === 14) hat(tr, t, 0.2, true);
      if (I >= 2) { if (st === 6 || st === 14) stab(tr.pad, t, sp * 1.3, 1); else if (st === 3 && (bar & 1)) stab(tr.pad, t, sp * 0.8, 0.7); phrase(tr.lead, this.hook[bar & 3], st, t, sp, 1, { glide: 0.015, fenv: 1.8, fdec: 0.2, sus: 0.7, atk: 0.006, rel: 0.08, vib: true }); }
      if (I >= 3) tr.arp.note(ch[(st * 3) & 3] + 12, t, sp * 0.5, (st & 3) === 0 ? 1 : 0.65, { fenv: 2.2, fdec: 0.08, sus: 0.3, rel: 0.04 });
      if (bar === 7 && st >= 12) tom(tr, t, [196, 165, 147, 110][st - 12], 0.7);
      if (I >= 2 && bar === 7 && st === 0) riserTr(tr, t, beat * 4);
    }
  };
  // 'la_chase': down the wash in a stolen pickup - 140, A minor, four on the floor with the bass on the off-beats and a string
  // figure that gallops. 0: the gallop and a light kick; 1: + bass, snare; 2: + the brass line; 3: + the arp an octave up, crashes
  TRACKS.la_chase = {
    bpm: 140,
    ch: [{ b: 45, p: [57, 60, 64, 69] }, { b: 45, p: [57, 60, 64, 69] }, { b: 41, p: [57, 60, 65, 69] }, { b: 43, p: [55, 59, 62, 67] },
      { b: 45, p: [57, 60, 64, 69] }, { b: 48, p: [55, 60, 64, 67] }, { b: 41, p: [57, 60, 65, 69] }, { b: 40, p: [56, 59, 64, 68] }],
    lead: [[[0, 69, 6], [6, 72, 2], [8, 76, 8]], [[0, 74, 4], [4, 72, 4], [8, 69, 8]], [[0, 72, 6], [6, 77, 2], [8, 81, 8]], [[0, 79, 6], [6, 74, 2], [8, 71, 8]],
      [[0, 76, 6], [6, 81, 2], [8, 84, 8]], [[0, 79, 4], [4, 76, 4], [8, 79, 8]], [[0, 77, 6], [6, 81, 2], [8, 84, 6], [14, 81, 2]], [[0, 80, 8], [8, 76, 4], [12, 80, 4]]],
    build: function (tr) {
      tr.pad = Pad(tr, { n: 4, cut: 1200, q: 1, lvl: 0.045, dest: [[tr.cho, 1], [tr.verb, 0.4]] });
      tr.str = Mono(tr, { osc: [['sawtooth', 0, -6, 1], ['sawtooth', 12, 7, 0.35]], cut: 1700, q: 2, lvl: 0.11, dest: [[tr.out, 1], [tr.verb, 0.2]] });
      tr.bass = Mono(tr, { osc: [['sawtooth', 0, -4, 1], ['square', -12, 3, 0.4]], cut: 440, q: 4, lvl: 0.21, dest: [[tr.out, 1]] });
      tr.lead = Mono(tr, { osc: [['sawtooth', 0, -8, 1], ['sawtooth', 0, 8, 1], ['square', -12, 0, 0.3]], cut: 2100, q: 1.3, vib: 12, lvl: 0.07, dest: [[tr.cho, 1], [tr.dly, 0.25], [tr.verb, 0.45]] });
      tr.arp = Mono(tr, { osc: [['square', 12, 0, 1]], cut: 2800, q: 3, lvl: 0.05, dest: [[tr.out, 1], [tr.dly, 0.55], [tr.verb, 0.2]] });
    },
    step: function (tr, s, t, sp) { zg = true; this.st(tr, s, t, sp); zg = false; },
    st: function (tr, s, t, sp) {
      var bar = (s >> 4) & 7, st = s & 15, I = tr.I, ch = this.ch[bar], beat = sp * 4, q = st & 3;
      if (st === 0) { tr.pad.chord(ch.p, t); tr.pad.cutoff(1000 + I * 400, t, 0.4); if ((I >= 3 && (bar & 3) === 0) || (I >= 2 && bar === 0)) crash(tr, t, 0.75); }
      if (q === 0) tr.pad.pump(t, beat, I >= 1 ? 0.7 : 0.3);
      if (q !== 1) tr.str.note(ch.p[q === 0 ? 0 : q === 2 ? 2 : 1] + (st >= 8 && q === 0 ? 12 : 0), t, sp * 0.7, q === 0 ? 1 : 0.7, { fenv: 2.2, fdec: 0.07, sus: 0.35, rel: 0.04, cut: 1200 + I * 280 });
      if (I >= 1 && q === 2) tr.bass.note(ch.b - 12 + (st === 14 ? 12 : 0), t, sp * 1.5, 1, { fenv: 3, fdec: 0.1, sus: 0.55, rel: 0.03, cut: 380 + I * 90 });
      if (tr.late) return;
      if (q === 0) kick(tr, t, I >= 1 ? 0.95 : 0.6);
      if (I >= 1 && (st === 4 || st === 12)) snare(tr, t, I >= 2 ? 0.75 : 0.6, 'gated');
      if (I >= 1) hat(tr, t, q === 2 ? 0.3 : (st & 1) ? 0.07 : 0.13); else if (q === 2) hat(tr, t, 0.2);
      if (I >= 2) phrase(tr.lead, this.lead[bar], st, t, sp, 1, { glide: 0.02, fenv: 1.7, fdec: 0.3, sus: 0.75, atk: 0.012, rel: 0.12, vib: true });
      if (I >= 3) tr.arp.note(ch.p[[0, 2, 1, 3][q]] + 12, t, sp * 0.5, q === 0 ? 1 : 0.7, { fenv: 2.4, fdec: 0.08, sus: 0.3, rel: 0.04 });
      if (I >= 1 && (bar & 3) === 3 && st >= 12) tom(tr, t, [196, 165, 147, 110][st - 12], 0.75);
      if (I >= 1 && bar === 7 && st === 8) riserTr(tr, t, beat * 2);
    }
  };
  // 'la_air': the player flies - 126, D major, wide and heroic: D - A/C# - Bm - G - D - A - G - Asus. A pad that breathes with the
  // kick, a sixteenth arp into the echo, a horn theme that climbs. 0: pad and arp (a hover); 1: + drums and bass; 2: + the theme;
  // 3: + the theme doubled an octave up, toms, crashes
  TRACKS.la_air = {
    bpm: 126,
    ch: [{ b: 38, p: [62, 66, 69, 74] }, { b: 37, p: [61, 64, 69, 73] }, { b: 35, p: [59, 62, 66, 71] }, { b: 31, p: [59, 62, 67, 71] },
      { b: 38, p: [62, 66, 69, 74] }, { b: 33, p: [61, 64, 69, 76] }, { b: 31, p: [62, 67, 71, 74] }, { b: 33, p: [62, 64, 69, 74] }],
    lead: [[[0, 74, 6], [6, 76, 2], [8, 78, 8]], [[0, 76, 6], [6, 73, 2], [8, 69, 8]], [[0, 71, 4], [4, 74, 4], [8, 78, 6], [14, 76, 2]], [[0, 74, 8], [8, 71, 4], [12, 74, 4]],
      [[0, 78, 6], [6, 79, 2], [8, 81, 8]], [[0, 76, 6], [6, 78, 2], [8, 76, 4], [12, 73, 4]], [[0, 74, 4], [4, 71, 4], [8, 79, 8]], [[0, 76, 12], [12, 73, 2], [14, 76, 2]]],
    arp: [0, 1, 2, 3, 2, 1, 2, 3, 0, 1, 2, 3, 2, 3, 2, 1],
    build: function (tr) {
      tr.pad = Pad(tr, { n: 6, cut: 1500, q: 0.9, lvl: 0.05, spread: 1.3, dest: [[tr.cho, 1], [tr.verb, 0.55]] });
      tr.bass = Mono(tr, { osc: [['sawtooth', 0, -4, 1], ['sine', -12, 0, 0.8]], cut: 460, q: 3, lvl: 0.2, dest: [[tr.out, 1]] });
      tr.lead = Mono(tr, { osc: [['sawtooth', 0, -7, 1], ['sawtooth', 0, 7, 1], ['square', -12, 0, 0.35]], cut: 1900, q: 1.2, vib: 13, lvl: 0.075, dest: [[tr.cho, 1], [tr.dly, 0.3], [tr.verb, 0.55]] });
      tr.hi = Mono(tr, { osc: [['sawtooth', 12, 5, 1]], cut: 2600, q: 1, vib: 10, lvl: 0.028, dest: [[tr.cho, 1], [tr.verb, 0.6]] });
      tr.arp = Mono(tr, { osc: [['square', 12, 0, 1], ['sawtooth', 12, 6, 0.4]], cut: 2400, q: 2.5, lvl: 0.045, dest: [[tr.out, 1], [tr.dly, 0.65], [tr.verb, 0.25]] });
    },
    step: function (tr, s, t, sp) { zg = true; this.st(tr, s, t, sp); zg = false; },
    st: function (tr, s, t, sp) {
      var bar = (s >> 4) & 7, st = s & 15, I = tr.I, ch = this.ch[bar], beat = sp * 4, q = st & 3, n = { glide: 0.025, fenv: 1.6, fdec: 0.35, sus: 0.8, atk: 0.02, rel: 0.16, vib: true };
      if (st === 0) {
        tr.pad.chord([ch.p[0] - 12, ch.p[1], ch.p[2], ch.p[3], ch.p[0], ch.p[2] + 12], t); tr.pad.cutoff(1200 + I * 450, t, 0.5);
        if (I === 0) tr.pad.swell(t, beat, beat * 2, beat, 1.1);
        if ((I >= 3 && (bar & 3) === 0) || (I >= 2 && bar === 0)) crash(tr, t, 0.8);
      }
      if (I >= 1 && q === 0) tr.pad.pump(t, beat, 0.6);
      tr.arp.note(ch.p[this.arp[st]] + (I >= 2 && (st & 8) ? 12 : 0), t, sp * 0.55, q === 0 ? 1 : 0.65, { fenv: 2.2, fdec: 0.09, sus: 0.3, rel: 0.05, cut: 1800 + I * 300 });
      if (I >= 1 && (st & 1) === 0) tr.bass.note(ch.b + ((st & 7) === 6 ? 12 : 0), t, sp * 1.4, q === 0 ? 1 : 0.75, { fenv: 2.8, fdec: 0.1, sus: 0.55, rel: 0.03, cut: 400 + I * 90 });
      if (tr.late) return;
      if (I >= 1) {
        if (q === 0) kick(tr, t, 0.95);
        if (st === 4 || st === 12) snare(tr, t, I >= 2 ? 0.8 : 0.62, I >= 3 ? 'both' : 'gated');
        if (I >= 2) hat(tr, t, q === 2 ? 0.3 : (st & 1) ? 0.08 : 0.15); else if (q === 2) hat(tr, t, 0.26, true);
      }
      if (I >= 2) phrase(tr.lead, this.lead[bar], st, t, sp, 1, n);
      if (I >= 3) phrase(tr.hi, this.lead[bar], st, t, sp, 1, n);
      if (I >= 2 && (bar & 3) === 3 && st >= 12) tom(tr, t, [220, 196, 165, 147][st - 12], 0.8);
      if (I >= 1 && bar === 7 && st === 0) riserTr(tr, t, beat * 4);
    }
  };
  // 'la_war': the gangs go to war under you - 100, D minor, half-time and heavy: a bass that grinds, a kick you feel, a dark choir,
  // a three-note brass threat. 0: the bass and the choir; 1: + the half-time kit; 2: + the brass; 3: + war toms, a high alarm figure
  TRACKS.la_war = {
    bpm: 100,
    ch: [{ b: 26, p: [50, 57, 62, 65] }, { b: 26, p: [50, 57, 62, 65] }, { b: 34, p: [50, 58, 62, 65] }, { b: 34, p: [53, 58, 62, 65] },
      { b: 31, p: [50, 55, 58, 62] }, { b: 31, p: [50, 55, 58, 62] }, { b: 33, p: [49, 57, 61, 64] }, { b: 33, p: [49, 55, 58, 64] }],
    brass: [[[0, 50, 6], [8, 53, 4], [12, 52, 4]], [[0, 50, 10]], [[0, 50, 6], [8, 58, 4], [12, 57, 4]], [[0, 53, 10]],
      [[0, 55, 6], [8, 58, 4], [12, 57, 4]], [[0, 55, 10]], [[0, 57, 6], [8, 61, 4], [12, 64, 4]], [[0, 61, 6], [8, 58, 8]]],
    build: function (tr) {
      tr.pad = Pad(tr, { n: 6, cut: 700, q: 1.2, lvl: 0.055, spread: 1.5, dest: [[tr.cho, 1], [tr.verb, 0.7]] });
      tr.bass = Mono(tr, { osc: [['sawtooth', 0, -9, 1], ['sawtooth', 0, 9, 1], ['square', 0, 0, 0.5], ['sine', -12, 0, 0.6]], cut: 300, q: 4, lvl: 0.2, dest: [[tr.out, 1]] });
      tr.brass = Mono(tr, { osc: [['sawtooth', 0, -6, 1], ['sawtooth', 0, 6, 1], ['sawtooth', -12, 0, 0.6]], cut: 900, q: 1.5, lvl: 0.1, dest: [[tr.out, 1], [tr.verb, 0.5]] });
      tr.al = Mono(tr, { osc: [['square', 0, 0, 1], ['square', 0, 9, 0.6]], cut: 3200, q: 2, lvl: 0.02, dest: [[tr.cho, 1], [tr.dly, 0.5], [tr.verb, 0.4]] });
    },
    step: function (tr, s, t, sp) { zg = true; this.st(tr, s, t, sp); zg = false; },
    st: function (tr, s, t, sp) {
      var bar = (s >> 4) & 7, st = s & 15, I = tr.I, ch = this.ch[bar], beat = sp * 4;
      if (st === 0) { tr.pad.chord([ch.p[0], ch.p[1], ch.p[2], ch.p[3], ch.p[0] + 12, ch.p[2] + 12], t); tr.pad.swell(t, beat, beat * 1.6, beat * 1.2, 1); tr.pad.cutoff(600 + I * 300, t, 0.8); if (I >= 3 && (bar & 3) === 0) crash(tr, t, 0.7); }
      var b = st === 0 ? [0, 5, 1] : st === 10 ? [0, 0.9, 0.8] : st === 11 ? [0, 0.9, 0.7] : st === 14 ? [bar & 1 ? 3 : -2, 1.6, 0.85] : (I >= 2 && st === 6) ? [12, 0.9, 0.6] : null;
      if (b) tr.bass.note(ch.b + 12 + b[0], t, sp * b[1], b[2], { glide: st === 14 ? 0.04 : 0, fenv: 3.4, fdec: 0.22, sus: 0.7, rel: 0.06, cut: 240 + I * 70 });
      if (tr.late) return;
      if (I >= 1) {
        if (st === 0 || st === 10 || (I >= 3 && st === 11)) kick(tr, t, 1);
        if (st === 8) snare(tr, t, 0.85, I >= 2 ? 'both' : 'gated');
        if ((st & 3) === 2) hat(tr, t, 0.22); else if (I >= 2 && (st & 1) === 0) hat(tr, t, 0.1);
      } else if (st === 0) tom(tr, t, 62, 0.8);
      if (I >= 2) phrase(tr.brass, this.brass[bar], st, t, sp, 1, { glide: 0.03, fenv: 2.2, fdec: 0.4, sus: 0.8, atk: 0.03, rel: 0.2, cut: 800 + I * 150 });
      if (I >= 3) { if (bar & 1) { if (st >= 12) tom(tr, t, [98, 98, 82, 73][st - 12], 0.85); } tr.al.note((st & 4) ? 86 : 81, t, sp * 0.5, (st & 3) === 0 ? 1 : 0.5, { fenv: 1.5, fdec: 0.06, sus: 0.3, rel: 0.03 }); }
      if (I >= 1 && bar === 7 && st === 8) riserTr(tr, t, beat * 2);
    }
  };
  // 'la_orchid': the club on the ridge - deep house at 122 with a lazy swing, A minor: Am9 - Fmaj9 - Dm9 - E7#9. A soft kick, hats
  // off the beat, a round bass, organ-ish stabs into the echo. Heard from the gardens through muffle(). 0: kick, hats, bass, stabs;
  // 1: + claps; 2: + shaker and the plucked figure; 3: + a pad that opens, a ride
  TRACKS.la_orchid = {
    bpm: 122, swing: 0.07, calm: true,
    ch: [{ b: 33, p: [60, 64, 67, 71] }, { b: 33, p: [60, 64, 67, 71] }, { b: 29, p: [57, 60, 64, 67] }, { b: 29, p: [57, 60, 64, 69] },
      { b: 26, p: [57, 60, 64, 65] }, { b: 26, p: [57, 60, 64, 65] }, { b: 28, p: [56, 62, 67, 68] }, { b: 28, p: [56, 59, 62, 68] }],
    pl: [[[0, 76, 2], [3, 72, 2], [6, 74, 2], [10, 69, 2], [12, 72, 3]], [[3, 76, 2], [6, 79, 3], [11, 76, 3]], [[0, 76, 2], [3, 72, 2], [6, 69, 2], [10, 67, 2], [12, 69, 3]], [[3, 72, 2], [6, 76, 5]]],
    build: function (tr) {
      tr.drums.gain.value = 0.68;
      tr.keys = Pad(tr, { n: 4, type: 'square', cut: 1500, q: 1.3, lvl: 0.085, spread: 0.6, dest: [[tr.cho, 1], [tr.dly, 0.4], [tr.verb, 0.35]] });
      tr.pad = Pad(tr, { n: 4, cut: 800, q: 0.8, lvl: 0.04, spread: 1.3, dest: [[tr.cho, 1], [tr.verb, 0.6]] });
      tr.bass = Mono(tr, { osc: [['sine', 0, 0, 1], ['triangle', 0, 0, 0.5], ['sawtooth', 0, 0, 0.15]], cut: 380, q: 1.5, lvl: 0.21, dest: [[tr.out, 1]] });
      tr.pl = Mono(tr, { osc: [['triangle', 0, 0, 1], ['sine', 12, 0, 0.4]], cut: 2600, q: 1.5, lvl: 0.06, dest: [[tr.out, 1], [tr.dly, 0.6], [tr.verb, 0.4]] });
    },
    step: function (tr, s, t, sp) { zg = true; this.st(tr, s, t, sp); zg = false; },
    st: function (tr, s, t, sp) {
      var bar = (s >> 4) & 7, st = s & 15, I = tr.I, ch = this.ch[bar], beat = sp * 4, q = st & 3;
      if (st === 0) { tr.keys.chord(ch.p, t); tr.pad.chord([ch.p[0] - 12, ch.p[1], ch.p[2], ch.p[3] + 12], t); tr.keys.cutoff(1300 + I * 300, t, 0.4); tr.pad.cutoff(I >= 3 ? 1900 : 700, t, 1.5); }
      if (q === 0) tr.pad.pump(t, beat, I >= 3 ? 0.75 : 0.95);
      if (st === 3 || st === 6 || st === 11 || st === 14) stab(tr.keys, t, sp * (st === 6 || st === 14 ? 1.6 : 0.8), st === 6 ? 1 : 0.75);
      if (q === 2 || st === 13) tr.bass.note(ch.b + (st === 6 ? 12 : st === 13 ? 7 : 0), t, sp * (st === 13 ? 0.8 : 1.5), 1, { fenv: 2, fdec: 0.14, sus: 0.7, rel: 0.05 });
      if (tr.late) return;
      if (q === 0) kick(tr, t, 0.8);
      if (q === 2) hat(tr, t, 0.24, true);
      if (I >= 1 && (st === 4 || st === 12)) snare(tr, t, 0.42, 'clap');
      if (I >= 2) { if (st & 1) shaker(tr, t, 0.05); phrase(tr.pl, this.pl[bar & 3], st, t, sp, 1, { fenv: 2.4, fdec: 0.12, atk: 0.003, dec: 0.2, sus: 0.3, rel: 0.2 }); }
      if (I >= 3 && (st & 1) === 0 && q !== 2) hat(tr, t, 0.09);
      if (I >= 2 && bar === 7 && st === 0) riserTr(tr, t, beat * 4);
    }
  };
  // 'la_heist': the POD in the air - the finale at 138, F minor: Fm - Fm - Db - Eb - Fm - Ab - Bbm - C. A sixteenth ostinato that
  // never lets go, brass hits in threes, the flying theme turned minor. 0: the ostinato over a pulse (the hover over the roof);
  // 1: + the kit and the bass; 2: + the brass hits and the theme; 3: + the arp, toms and crashes
  TRACKS.la_heist = {
    bpm: 138,
    ch: [{ b: 41, p: [60, 65, 68, 72] }, { b: 41, p: [60, 65, 68, 72] }, { b: 37, p: [61, 65, 68, 73] }, { b: 39, p: [58, 63, 67, 70] },
      { b: 41, p: [60, 65, 68, 72] }, { b: 44, p: [60, 63, 68, 72] }, { b: 34, p: [61, 65, 70, 73] }, { b: 36, p: [60, 64, 67, 72] }],
    lead: [[[0, 72, 3], [3, 77, 1], [4, 77, 4], [8, 80, 4], [12, 79, 4]], [[0, 77, 8], [8, 72, 4], [12, 75, 4]], [[0, 73, 3], [3, 77, 1], [4, 80, 4], [8, 85, 6], [14, 84, 2]], [[0, 82, 4], [4, 79, 4], [8, 75, 8]],
      [[0, 72, 3], [3, 77, 1], [4, 77, 4], [8, 80, 4], [12, 84, 4]], [[0, 87, 6], [6, 84, 2], [8, 80, 8]], [[0, 85, 4], [4, 82, 4], [8, 77, 4], [12, 82, 4]], [[0, 79, 8], [8, 76, 4], [12, 79, 4]]],
    ost: [0, 0, 12, 0, 7, 0, 12, 10],
    build: function (tr) {
      tr.pad = Pad(tr, { n: 6, cut: 1700, q: 1.2, lvl: 0.07, dest: [[tr.cho, 1], [tr.verb, 0.4]] });
      tr.str = Mono(tr, { osc: [['sawtooth', 0, -6, 1], ['sawtooth', 12, 7, 0.4]], cut: 1500, q: 2, lvl: 0.11, dest: [[tr.out, 1], [tr.verb, 0.2]] });
      tr.bass = Mono(tr, { osc: [['sawtooth', 0, -5, 1], ['sawtooth', 0, 5, 0.7], ['square', -12, 0, 0.4]], cut: 420, q: 4, lvl: 0.2, dest: [[tr.out, 1]] });
      tr.lead = Mono(tr, { osc: [['sawtooth', 0, -7, 1], ['sawtooth', 0, 8, 1], ['square', -12, 0, 0.3]], cut: 2300, q: 1.4, vib: 14, lvl: 0.075, dest: [[tr.cho, 1], [tr.dly, 0.3], [tr.verb, 0.5]] });
      tr.arp = Mono(tr, { osc: [['square', 12, 0, 1]], cut: 2700, q: 3, lvl: 0.05, dest: [[tr.out, 1], [tr.dly, 0.6], [tr.verb, 0.2]] });
    },
    step: function (tr, s, t, sp) { zg = true; this.st(tr, s, t, sp); zg = false; },
    st: function (tr, s, t, sp) {
      var bar = (s >> 4) & 7, st = s & 15, I = tr.I, ch = this.ch[bar], beat = sp * 4, q = st & 3;
      if (st === 0) { tr.pad.chord([ch.p[0] - 12, ch.p[1], ch.p[2], ch.p[3], ch.p[0], ch.p[2] + 12], t); tr.pad.cutoff(1300 + I * 450, t, 0.3); if (I < 2) tr.pad.swell(t, beat, beat * 2, beat, 0.6); if ((I >= 3 && (bar & 3) === 0) || (I >= 2 && bar === 0)) crash(tr, t, 0.85); }
      tr.str.note(ch.b + 12 + this.ost[st & 7], t, sp * 0.7, q === 0 ? 1 : 0.7, { fenv: 2.2, fdec: 0.08, sus: 0.35, rel: 0.04, cut: 1000 + I * 320 });
      if (I >= 1 && (st & 1) === 0) tr.bass.note(ch.b - 12 + ((st & 7) === 6 ? 12 : 0), t, sp * 1.4, q === 0 ? 1 : 0.75, { fenv: 3, fdec: 0.1, sus: 0.5, rel: 0.03, cut: 360 + I * 100 });
      if (tr.late) return;
      if (I === 0) { if (st === 0 || st === 8) tom(tr, t, st === 0 ? 87 : 73, 0.9); if (q === 2) hat(tr, t, 0.16); return; }
      if (st === 0 || st === 6 || st === 8 || st === 14 || (I >= 3 && st === 11)) kick(tr, t, 1);
      if (st === 4 || st === 12) snare(tr, t, I >= 2 ? 0.82 : 0.66, I >= 3 ? 'both' : 'gated');
      hat(tr, t, q === 2 ? 0.3 : (st & 1) ? 0.09 : 0.16); if (st === 14) hat(tr, t, 0.2, true);
      if (I >= 2) { if (st === 0 || st === 3 || st === 6) stab(tr.pad, t, sp * (st === 6 ? 2.4 : 1), st === 6 ? 1.1 : 0.9); phrase(tr.lead, this.lead[bar], st, t, sp, 1, { glide: 0.02, fenv: 1.7, fdec: 0.3, sus: 0.75, atk: 0.01, rel: 0.12, vib: true }); }
      if (I >= 3) { tr.arp.note(ch.p[[0, 1, 2, 3, 2, 1, 2, 3][st & 7]] + 12, t, sp * 0.5, q === 0 ? 1 : 0.7, { fenv: 2.4, fdec: 0.08, sus: 0.3, rel: 0.04 }); if ((bar & 1) && st >= 12) tom(tr, t, [220, 196, 165, 131][st - 12], 0.85); }
      if (bar === 7 && st === 0) riserTr(tr, t, beat * 4);
    }
  };
  // 'la_dawn': first light at the port - 76, F major, warm and unhurried: Fmaj9 - C/E - Dm9 - Bbmaj9 - Fmaj9 - Am7 - Bbmaj9 - Csus.
  // A pad that swells, an electric piano that takes its time, a round bass. 0: pad and piano; 1: + bass, a shaker, a soft kick;
  // 2: + a picked figure; 3: + strings an octave up
  TRACKS.la_dawn = {
    bpm: 76, calm: true,
    ch: [{ b: 41, p: [57, 60, 64, 67] }, { b: 40, p: [55, 60, 64, 67] }, { b: 38, p: [57, 60, 64, 65] }, { b: 34, p: [57, 60, 62, 65] },
      { b: 41, p: [57, 60, 64, 67] }, { b: 45, p: [55, 60, 64, 67] }, { b: 34, p: [57, 60, 62, 65] }, { b: 36, p: [55, 60, 62, 65] }],
    mel: [[[0, 69, 4], [4, 72, 4], [8, 76, 8]], [[0, 79, 6], [6, 76, 2], [8, 72, 8]], [[0, 69, 4], [4, 72, 4], [8, 77, 8]], [[0, 74, 6], [6, 72, 2], [8, 70, 8]],
      [[0, 72, 4], [4, 76, 4], [8, 81, 8]], [[0, 79, 4], [4, 76, 4], [8, 72, 8]], [[0, 74, 4], [4, 77, 4], [8, 81, 6], [14, 79, 2]], [[0, 79, 8], [8, 72, 8]]],
    build: function (tr) {
      tr.pad = Pad(tr, { n: 6, cut: 1100, q: 0.7, lvl: 0.05, spread: 1.2, dest: [[tr.cho, 1], [tr.verb, 0.7]] });
      tr.ep = Mono(tr, { osc: [['triangle', 0, 0, 1], ['sine', 12, 0, 0.35], ['sine', 24, 4, 0.08]], cut: 2600, q: 0.8, lvl: 0.1, dest: [[tr.cho, 1], [tr.dly, 0.45], [tr.verb, 0.5]] });
      tr.bass = Mono(tr, { osc: [['sine', 0, 0, 1], ['triangle', 0, 0, 0.4]], cut: 400, q: 1, lvl: 0.24, dest: [[tr.out, 1]] });
      tr.pick = Mono(tr, { osc: [['square', 0, 0, 0.6], ['triangle', 0, 5, 1]], cut: 1500, q: 2, lvl: 0.05, dest: [[tr.out, 1], [tr.dly, 0.4], [tr.verb, 0.4]] });
      tr.str = Mono(tr, { osc: [['sawtooth', 12, -7, 1], ['sawtooth', 12, 7, 1]], cut: 1700, q: 0.8, vib: 9, lvl: 0.03, dest: [[tr.cho, 1], [tr.verb, 0.7]] });
    },
    step: function (tr, s, t, sp) { zg = true; this.st(tr, s, t, sp); zg = false; },
    st: function (tr, s, t, sp) {
      var bar = (s >> 4) & 7, st = s & 15, I = tr.I, ch = this.ch[bar], beat = sp * 4;
      if (st === 0) { tr.pad.chord([ch.b + 12, ch.p[0], ch.p[1], ch.p[2], ch.p[3], ch.p[1] + 12], t); tr.pad.swell(t, beat * 1.2, beat * 1.6, beat * 1.2, 1); tr.pad.cutoff(950 + I * 250, t, 1.2); }
      phrase(tr.ep, this.mel[bar], st, t, sp, 1, { atk: 0.006, dec: 0.5, sus: 0.4, rel: 0.5, fenv: 1.6, fdec: 0.3 });
      if (I >= 1) { if (st === 0) tr.bass.note(ch.b, t, sp * 9, 1, { atk: 0.02, sus: 0.8, rel: 0.2 }); if (st === 10) tr.bass.note(ch.b + 7, t, sp * 5, 0.7, { glide: 0.05, atk: 0.02, sus: 0.8, rel: 0.2 }); }
      if (I >= 2 && (st & 1) === 0) tr.pick.note(ch.p[[0, 2, 1, 3, 2, 3, 1, 2][st >> 1]] + ((st & 6) === 6 ? 12 : 0), t, sp * 1.6, (st & 3) === 0 ? 1 : 0.7, { fenv: 2.2, fdec: 0.12, atk: 0.004, dec: 0.25, sus: 0.25, rel: 0.2 });
      if (I >= 3) phrase(tr.str, this.mel[bar], st, t, sp, 1, { glide: 0.06, atk: 0.12, dec: 0.3, sus: 0.8, rel: 0.4, vib: true });
      if (tr.late || I < 1) return;
      if ((st & 1) === 0) shaker(tr, t, (st & 3) === 2 ? 0.06 : 0.03);
      if (st === 0 || st === 10) kick(tr, t, 0.5);
      if (st === 8) rim(tr, t, 0.16, true);
    }
  };

  /* ---- stage 7 "Street Rules" scores: six original street beats, synthesised here (no recordings, no voices) ---------------- */
  function hatRoll(tr, t, sp, n, v) { for (var i = 0; i < n; i++) hat(tr, t + i * sp / n, v * (0.55 + 0.45 * i / (n - 1 || 1))); }
  function inSt(list, st) { return list.indexOf(st) >= 0; }
  function low8(ph) { return ph.map(function (b) { return b.map(function (n) { return [n[0], n[1] - 12, n[2]]; }); }); }
  // 'st_drive': cruising South L.A. - 94 with a lazy swing, G minor: Gm9 - Gm9 - Cm9 - Cm9 - Ebmaj7 - D7#9 - Gm9 - D7. A round
  // synth bass that talks, soft keys off the beat, and a high whistle lead that slides between its notes.
  // 0: keys, bass and a tick (parked, talking); 1: + the beat, the whole bass line, the whistle on every second pass;
  // 2: the whistle on every pass + shaker; 3: + a second voice under it, crashes, a tom fill
  TRACKS.st_drive = {
    bpm: 94, swing: 0.1,
    ch: [{ b: 43, x: 10, p: [58, 62, 65, 69] }, { b: 43, x: 10, p: [58, 62, 65, 69] }, { b: 48, x: 10, p: [58, 62, 63, 67] }, { b: 48, x: 10, p: [58, 62, 63, 67] },
      { b: 51, x: 9, p: [58, 62, 67, 70] }, { b: 50, x: 10, p: [54, 60, 65, 69] }, { b: 43, x: 10, p: [58, 62, 65, 69] }, { b: 50, x: 10, p: [54, 60, 62, 69] }],
    riff: [[0, 0, 3], [3, 0, 1], [6, 12, 1], [10, 99, 1], [11, 12, 2], [14, 7, 1]],
    lead: [[[0, 86, 5], [6, 89, 2], [8, 86, 3], [12, 84, 2], [14, 82, 2]], [[0, 79, 10], [12, 82, 2], [14, 84, 2]],
      [[0, 87, 6], [6, 86, 2], [8, 84, 4], [12, 82, 4]], [[0, 79, 4], [4, 82, 4], [8, 84, 8]],
      [[0, 86, 6], [6, 82, 2], [8, 79, 6], [14, 82, 2]], [[0, 81, 4], [4, 84, 4], [8, 89, 3], [11, 86, 5]],
      [[0, 91, 8], [8, 89, 2], [10, 86, 2], [12, 84, 2], [14, 82, 2]], [[0, 81, 6], [6, 78, 4], [12, 81, 4]]],
    build: function (tr) {
      tr.pad = Pad(tr, { n: 4, cut: 1300, q: 0.8, lvl: 0.045, spread: 0.9, dest: [[tr.cho, 1], [tr.verb, 0.4]] });
      tr.keys = Pad(tr, { n: 4, type: 'triangle', cut: 2600, q: 0.9, lvl: 0.13, spread: 0.4, dest: [[tr.cho, 1], [tr.dly, 0.22], [tr.verb, 0.3]] });
      tr.bass = Mono(tr, { osc: [['sawtooth', 0, 0, 0.6], ['sine', 0, 0, 1], ['square', 12, 4, 0.18]], cut: 520, q: 4, lvl: 0.24, dest: [[tr.out, 1]] });
      tr.lead = Mono(tr, { osc: [['sine', 0, 0, 1], ['sawtooth', 0, 5, 0.14]], cut: 5200, q: 0.7, vib: 16, lvl: 0.06, dest: [[tr.out, 0.8], [tr.dly, 0.4], [tr.verb, 0.45]] });
      tr.low = Mono(tr, { osc: [['square', 0, 0, 1], ['sawtooth', 0, -7, 0.5]], cut: 1500, q: 5, vib: 8, lvl: 0.035, dest: [[tr.cho, 1], [tr.verb, 0.3]] });
    },
    step: function (tr, s, t, sp) { zg = true; this.st(tr, s, t, sp); zg = false; },
    st: function (tr, s, t, sp) {
      var bar = (s >> 4) & 7, st = s & 15, I = tr.I, ch = this.ch[bar], beat = sp * 4, pass = s >> 7, i, r;
      if (st === 0) {
        tr.pad.chord(ch.p, t); tr.keys.chord([ch.p[1], ch.p[2], ch.p[3], ch.p[0] + 12], t);
        tr.pad.cutoff(1000 + I * 300, t, 0.8);
        if (I >= 3 && (bar & 3) === 0) crash(tr, t, 0.6);
      }
      if ((st & 3) === 0) tr.pad.pump(t, beat, I >= 1 ? 0.6 : 0.3);
      if (I === 0) { if (st === 0 || st === 10) tr.bass.note(ch.b, t, sp * (st ? 3 : 6), 0.8, { fenv: 2.2, fdec: 0.2, sus: 0.6, rel: 0.08, cut: 420 }); }
      else {
        for (i = 0; i < this.riff.length; i++) if ((r = this.riff[i])[0] === st) tr.bass.note(ch.b + (r[1] === 99 ? ch.x : r[1]), t, sp * r[2] * 0.9, st === 0 ? 1 : 0.82, { glide: st === 11 ? 0.03 : 0, fenv: 3.2, fdec: 0.14, sus: 0.55, rel: 0.05, cut: 430 + I * 70 });
        if (st === 15) tr.bass.note(this.ch[(bar + 1) & 7].b - 1, t, sp * 0.8, 0.7, { fenv: 2.6, fdec: 0.1, sus: 0.5, rel: 0.03 });
      }
      if (tr.late) return;
      if (st === 2 || st === 7 || st === 10 || (I >= 1 && st === 13)) stab(tr.keys, t, sp * (st === 10 ? 1.6 : 0.8), st === 7 ? 1 : 0.75);
      if (I >= 1) {
        if ((bar & 1) ? inSt([0, 3, 10, 11], st) : inSt([0, 7, 10], st)) kick(tr, t, st === 0 ? 1 : 0.8);
        if (st === 4 || st === 12) snare(tr, t, 0.62, 'both');
        if ((st & 1) === 0) hat(tr, t, st === 14 && (bar & 1) ? 0.2 : (st & 3) === 2 ? 0.26 : 0.14, st === 14 && (bar & 1));
        else if (I >= 2) shaker(tr, t, 0.07);
      } else { if (st === 0) kick(tr, t, 0.45); if ((st & 3) === 2) hat(tr, t, 0.1); }
      if (I >= 2 || (I === 1 && (pass & 1))) phrase(tr.lead, this.lead[bar], st, t, sp, 1, { glide: 0.045, atk: 0.02, dec: 0.3, sus: 0.85, rel: 0.14, vib: true });
      if (I >= 3) { if (!this.lo) this.lo = low8(this.lead); phrase(tr.low, this.lo[bar], st, t, sp, 1, { glide: 0.03, atk: 0.015, dec: 0.2, sus: 0.7, rel: 0.1, fenv: 1.8, fdec: 0.2, vib: true }); }
      if (I >= 3 && bar === 7 && st >= 12) tom(tr, t, [196, 165, 147, 98][st - 12], 0.75);
    }
  };
  // 'st_chase': sirens behind you - 148 in half time, E minor with the half step above it: Em - Em - F - Em - C - C - B7 - B7.
  // A low string figure in eighths that never lets go, a long sliding sub, the snare on three, hats that roll.
  // 0: the figure, a kick and a tick (they are closing in); 1: + the beat, the sub, stabs, the theme on every second pass;
  // 2: the theme on every pass, more rolls, a riser into the top; 3: + a sixteenth arp, the snare doubles, toms, crashes
  TRACKS.st_chase = {
    bpm: 148,
    ch: [{ b: 40, p: [59, 64, 67, 71], o: [0, 0, 3, 0, 0, 0, 1, 0] }, { b: 40, p: [59, 64, 67, 71], o: [0, 0, 3, 0, 0, 0, 1, 0] },
      { b: 41, p: [60, 65, 69, 72], o: [0, 0, 4, 0, 0, 0, -1, 0] }, { b: 40, p: [59, 64, 67, 71], o: [0, 0, 3, 0, 0, 0, 1, 0] },
      { b: 36, p: [60, 64, 67, 72], o: [0, 0, 4, 0, 0, 0, 7, 0] }, { b: 36, p: [60, 64, 67, 72], o: [0, 0, 4, 0, 0, 0, 7, 0] },
      { b: 35, p: [57, 63, 66, 71], o: [0, 0, 4, 0, 0, 0, 10, 0] }, { b: 35, p: [59, 63, 66, 69], o: [0, 0, 4, 0, 0, 0, 10, 0] }],
    lead: [[[0, 76, 4], [4, 79, 4], [8, 83, 8]], [[0, 84, 2], [2, 83, 6], [8, 79, 8]], [[0, 77, 4], [4, 81, 4], [8, 84, 8]], [[0, 83, 8], [8, 76, 8]],
      [[0, 79, 4], [4, 84, 4], [8, 88, 8]], [[0, 86, 2], [2, 84, 6], [8, 79, 8]], [[0, 78, 4], [4, 81, 4], [8, 87, 8]], [[0, 87, 4], [4, 83, 4], [8, 78, 4], [12, 75, 4]]],
    build: function (tr) {
      tr.pad = Pad(tr, { n: 4, cut: 1900, q: 1.2, lvl: 0.125, dest: [[tr.cho, 1], [tr.verb, 0.35]] });
      tr.ost = Mono(tr, { osc: [['sawtooth', 0, -6, 1], ['sawtooth', 12, 7, 0.6]], cut: 1400, q: 2, lvl: 0.11, dest: [[tr.out, 1], [tr.verb, 0.2]] });
      tr.bass = Mono(tr, { osc: [['sine', 0, 0, 1], ['triangle', 12, 0, 0.45], ['sawtooth', 0, 0, 0.25]], cut: 400, q: 1.5, lvl: 0.235, dest: [[tr.out, 1]] });
      tr.lead = Mono(tr, { osc: [['sawtooth', 0, -9, 1], ['sawtooth', 0, 9, 1], ['square', 12, 0, 0.25]], cut: 2400, q: 1.4, vib: 12, lvl: 0.072, dest: [[tr.cho, 1], [tr.dly, 0.3], [tr.verb, 0.45]] });
      tr.arp = Mono(tr, { osc: [['square', 12, 0, 1]], cut: 2800, q: 3, lvl: 0.045, dest: [[tr.out, 1], [tr.dly, 0.5], [tr.verb, 0.2]] });
    },
    step: function (tr, s, t, sp) { zg = true; this.st(tr, s, t, sp); zg = false; },
    st: function (tr, s, t, sp) {
      var bar = (s >> 4) & 7, st = s & 15, I = tr.I, ch = this.ch[bar], pass = s >> 7, odd = bar & 1, rl;
      if (st === 0) { tr.pad.chord(ch.p, t); tr.pad.cutoff(1500 + I * 350, t, 0.4); if ((I >= 3 && (bar & 3) === 0) || (I >= 2 && bar === 0)) crash(tr, t, 0.7); }
      if ((st & 1) === 0) tr.ost.note(ch.b + 12 + ch.o[st >> 1], t, sp * 1.3, (st & 7) === 0 ? 1 : 0.72, { fenv: 2.4, fdec: 0.08, sus: 0.4, rel: 0.05, cut: 700 + I * 300 });
      if (I >= 1) {
        if (st === 0) tr.bass.note(ch.b, t, sp * 5, 1, { fenv: 2.4, fdec: 0.16, sus: 0.8, dec: 0.4, rel: 0.12 });
        if (st === 6) tr.bass.note(ch.b, t, sp * 3, 0.9, { fenv: 2.2, fdec: 0.14, sus: 0.8, dec: 0.3, rel: 0.1 });
        if (st === 10) tr.bass.note(ch.b + 12, t, sp * 2, 0.85, { fenv: 2, fdec: 0.1, sus: 0.8, rel: 0.05 });
        if (st === 12) tr.bass.note(ch.b, t, sp * (odd ? 1.8 : 3), 0.9, { glide: 0.035, fenv: 1.6, fdec: 0.1, sus: 0.8, rel: 0.1 });
        if (st === 14 && odd) tr.bass.note(ch.b + 7, t, sp * 1.6, 0.8, { glide: 0.02, fenv: 1.8, fdec: 0.1, sus: 0.7, rel: 0.06 });
      }
      if (tr.late) return;
      if (I >= 1 && inSt(odd ? [0, 3, 6, 11, 14] : [0, 3, 6], st)) stab(tr.pad, t, sp * (st === 6 ? 1.8 : 0.75), st === 0 ? 1 : 0.8);
      if (I === 0) { if (st === 0 || st === 6) kick(tr, t, 0.5); if ((st & 3) === 2) hat(tr, t, 0.12); return; }
      if (st === 0 || st === 6 || st === 10 || (I >= 2 && odd && st === 13)) kick(tr, t, st === 0 ? 1 : 0.85);
      if (st === 8) snare(tr, t, 0.78, 'both');
      if (I >= 3 && (st === 4 || st === 12)) snare(tr, t, 0.4, 'clap');
      if (st === 15 && (bar & 3) === 3) snare(tr, t, 0.32, 'clap');
      rl = (odd && st >= 12 && st < 15) ? 2 : (I >= 2 && !odd && st === 7) ? 3 : 0;
      if (rl) hatRoll(tr, t, sp, rl, 0.17);
      else if ((st & 1) === 0) hat(tr, t, (st & 3) === 2 ? 0.24 : 0.14, st === 14 && !odd);
      if (I >= 2 || (pass & 1)) phrase(tr.lead, this.lead[bar], st, t, sp, 1, { glide: 0.03, fenv: 1.7, fdec: 0.3, sus: 0.78, atk: 0.012, rel: 0.12, vib: true });
      if (I >= 3) tr.arp.note(ch.p[[0, 2, 1, 3][st & 3]] + 12, t, sp * 0.5, (st & 3) === 0 ? 1 : 0.7, { fenv: 2.4, fdec: 0.08, sus: 0.3, rel: 0.04 });
      if (I >= 2 && bar === 7 && st === 8) riserTr(tr, t, sp * 8);
      if (I >= 3 && bar === 7 && st >= 12) tom(tr, t, [196, 165, 147, 110][st - 12], 0.75);
    }
  };
  // 'st_fight': guns out - 98 boom-bap with swing, D minor: Dm - Dm - Bb - A7 - Dm - Gm - Bb - A7. Short string hits, a gritty
  // bass riff, a plucked figure that answers itself two bars at a time.
  // 0: a low drone, slow bass and a rim (the stand-off); 1: + the beat, the riff, the string hits, the figure on every second
  // pass; 2: the figure on every pass, ghost snares, crashes; 3: + a brass voice under the figure, a tom fill
  TRACKS.st_fight = {
    bpm: 98, swing: 0.13,
    ch: [{ b: 50, m: 3, p: [57, 62, 65, 69] }, { b: 50, m: 3, p: [57, 62, 65, 69] }, { b: 46, m: 4, p: [58, 62, 65, 70] }, { b: 45, m: 4, p: [57, 61, 64, 67] },
      { b: 50, m: 3, p: [57, 62, 65, 69] }, { b: 43, m: 3, p: [58, 62, 67, 70] }, { b: 46, m: 4, p: [58, 62, 65, 70] }, { b: 45, m: 4, p: [57, 61, 64, 67] }],
    riff: [[0, 0, 2.5], [3, 0, 1], [6, 12, 1], [7, 10, 1], [10, 0, 2], [13, 98, 1], [14, 7, 1], [15, 12, 1]],
    fig: [[[0, 74, 2], [2, 77, 1], [3, 76, 3], [6, 74, 2], [8, 69, 3], [11, 72, 1], [12, 74, 4]], [[0, 77, 2], [2, 81, 1], [3, 79, 3], [6, 77, 2], [8, 74, 3], [11, 76, 1], [12, 77, 4]],
      [[0, 77, 2], [2, 82, 1], [3, 81, 3], [6, 77, 2], [8, 74, 3], [11, 77, 1], [12, 74, 4]], [[0, 76, 2], [2, 79, 1], [3, 77, 3], [6, 76, 2], [8, 73, 3], [11, 76, 1], [12, 69, 4]],
      [[0, 81, 2], [2, 84, 1], [3, 82, 3], [6, 81, 2], [8, 77, 3], [11, 79, 1], [12, 81, 4]], [[0, 79, 2], [2, 82, 1], [3, 81, 3], [6, 79, 2], [8, 74, 3], [11, 77, 1], [12, 79, 4]],
      [[0, 82, 2], [2, 86, 1], [3, 84, 3], [6, 82, 2], [8, 77, 3], [11, 81, 1], [12, 82, 4]], [[0, 81, 2], [2, 85, 1], [3, 82, 3], [6, 81, 2], [8, 79, 3], [11, 76, 1], [12, 73, 4]]],
    build: function (tr) {
      tr.pad = Pad(tr, { n: 3, cut: 700, q: 1.4, lvl: 0.05, spread: 0.8, dest: [[tr.cho, 1], [tr.verb, 0.5]] });
      tr.str = Pad(tr, { n: 4, cut: 2400, q: 1, lvl: 0.1, dest: [[tr.cho, 1], [tr.verb, 0.45]] });
      tr.bass = Mono(tr, { osc: [['sawtooth', 0, 0, 1], ['sine', -12, 0, 0.8], ['square', 0, 6, 0.3]], cut: 460, q: 5, lvl: 0.22, dest: [[tr.out, 1]] });
      tr.fig = Mono(tr, { osc: [['triangle', 0, 0, 1], ['sine', 12, 3, 0.35], ['square', 0, -5, 0.12]], cut: 3600, q: 1, lvl: 0.1, dest: [[tr.out, 0.8], [tr.dly, 0.35], [tr.verb, 0.4]] });
      tr.brass = Mono(tr, { osc: [['sawtooth', 0, -7, 1], ['sawtooth', 0, 7, 1]], cut: 1500, q: 1.6, vib: 8, lvl: 0.04, dest: [[tr.cho, 1], [tr.verb, 0.4]] });
    },
    step: function (tr, s, t, sp) { zg = true; this.st(tr, s, t, sp); zg = false; },
    st: function (tr, s, t, sp) {
      var bar = (s >> 4) & 7, st = s & 15, I = tr.I, ch = this.ch[bar], beat = sp * 4, pass = s >> 7, odd = bar & 1, i, r;
      if (st === 0) {
        tr.pad.chord([ch.b, ch.b + 7, ch.b + 12], t); tr.str.chord(ch.p, t);
        tr.pad.cutoff(600 + I * 160, t, 0.8); tr.pad.swell(t, beat, beat * 2, beat, I === 0 ? 1.3 : 0.8);
        if (I >= 2 && (bar & 3) === 0) crash(tr, t, I >= 3 ? 0.8 : 0.55);
      }
      if (I === 0) { if (st === 0) tr.bass.note(ch.b, t, beat * 3, 0.75, { atk: 0.02, dec: 0.8, sus: 0.6, rel: 0.4, fenv: 1.6, fdec: 0.5, cut: 320 }); }
      else for (i = 0; i < this.riff.length; i++) if ((r = this.riff[i])[0] === st) tr.bass.note(ch.b + (r[1] === 98 ? ch.m : r[1]), t, sp * r[2] * 0.9, st === 0 || st === 10 ? 1 : 0.8, { fenv: 3.4, fdec: 0.12, sus: 0.5, rel: 0.04, cut: 400 + I * 80 });
      if (tr.late) return;
      if (I === 0) { if (st === 0) kick(tr, t, 0.5); if (st === 4 || st === 12) rim(tr, t, 0.14, true); return; }
      if (inSt(odd ? [0, 3, 6, 11, 14] : [0, 3, 6, 10], st)) stab(tr.str, t, sp * (st === 10 || st === 14 ? 1.9 : 0.7), st === 0 ? 1 : 0.8);
      if (inSt(odd ? [0, 6, 9, 10] : [0, 6, 10], st)) kick(tr, t, st === 0 ? 1 : 0.85);
      if (st === 4 || st === 12) snare(tr, t, 0.8, 'gated');
      if (I >= 2 && odd && st === 15) snare(tr, t, 0.28, 'clap');
      if ((st & 1) === 0) hat(tr, t, st === 14 && odd ? 0.2 : (st & 3) === 2 ? 0.26 : 0.13, st === 14 && odd);
      else if (I >= 2 && (st & 3) === 3) hat(tr, t, 0.07);
      if (I >= 2 || (pass & 1)) phrase(tr.fig, this.fig[bar], st, t, sp, 1, { atk: 0.003, dec: 0.22, sus: 0.3, rel: 0.12, fenv: 2, fdec: 0.12 });
      if (I >= 3) { if (!this.lo) this.lo = low8(this.fig); phrase(tr.brass, this.lo[bar], st, t, sp, 1, { glide: 0.012, atk: 0.02, dec: 0.2, sus: 0.8, rel: 0.1, fenv: 2, fdec: 0.25, vib: true }); }
      if (I >= 3 && bar === 7 && st >= 12) tom(tr, t, [196, 165, 147, 110][st - 12], 0.8);
    }
  };
  // 'st_club': Rico's floor - 100, straight and bouncing, F minor: Fm7 - Fm7 - Db - Eb - Fm7 - Fm7 - Db - C7. A plucked hook
  // that calls and answers, a long sub under a three-hit kick, claps, an off-beat open hat.
  // 0: kick, sub and a dim pad (heard from the door); 1: + claps, hats and the hook; 2: + chopped voice-like stabs, shaker, a
  // riser into the top; 3: + a sixteenth arp, crashes
  TRACKS.st_club = {
    bpm: 100,
    ch: [{ b: 41, p: [56, 60, 63, 68] }, { b: 41, p: [56, 60, 63, 68] }, { b: 37, p: [56, 61, 65, 68] }, { b: 39, p: [58, 63, 67, 70] },
      { b: 41, p: [56, 60, 63, 68] }, { b: 41, p: [56, 60, 63, 68] }, { b: 37, p: [56, 61, 65, 68] }, { b: 36, p: [58, 60, 64, 67] }],
    hook: [[[0, 77, 1], [2, 77, 1], [3, 80, 1], [6, 77, 1], [8, 75, 1], [10, 77, 2]], [[0, 77, 1], [2, 77, 1], [3, 80, 1], [6, 82, 1], [8, 84, 2], [11, 80, 2], [14, 77, 2]],
      [[0, 80, 1], [2, 80, 1], [3, 85, 1], [6, 80, 1], [8, 77, 1], [10, 80, 2]], [[0, 79, 1], [2, 79, 1], [3, 82, 1], [6, 87, 1], [8, 82, 2], [11, 79, 2], [14, 75, 2]],
      [[0, 77, 1], [2, 77, 1], [3, 80, 1], [6, 77, 1], [8, 75, 1], [10, 77, 2]], [[0, 77, 1], [2, 77, 1], [3, 80, 1], [6, 82, 1], [8, 84, 2], [11, 80, 2], [14, 77, 2]],
      [[0, 80, 1], [2, 80, 1], [3, 85, 1], [6, 80, 1], [8, 77, 1], [10, 80, 2]], [[0, 76, 1], [2, 76, 1], [3, 79, 1], [6, 82, 1], [8, 84, 4], [12, 79, 2], [14, 76, 2]]],
    chop: [[2, 0, 1], [5, 2, 1], [9, 1, 1], [12, 3, 2]],
    build: function (tr) {
      tr.pad = Pad(tr, { n: 4, cut: 1100, q: 0.9, lvl: 0.07, spread: 1.1, dest: [[tr.cho, 1], [tr.verb, 0.5]] });
      tr.bass = Mono(tr, { osc: [['sine', 0, 0, 1], ['triangle', 12, 0, 0.5], ['sawtooth', 0, 0, 0.24]], cut: 380, q: 1.5, lvl: 0.235, dest: [[tr.out, 1]] });
      tr.hook = Mono(tr, { osc: [['square', 0, 0, 1], ['sawtooth', 12, 5, 0.3]], cut: 2400, q: 3, lvl: 0.105, dest: [[tr.out, 1], [tr.dly, 0.3], [tr.verb, 0.25]] });
      tr.vox = Mono(tr, { osc: [['sawtooth', 0, -6, 1], ['sawtooth', 0, 6, 1]], cut: 1200, q: 8, vib: 10, lvl: 0.04, dest: [[tr.cho, 1], [tr.dly, 0.45], [tr.verb, 0.4]] });
      tr.arp = Mono(tr, { osc: [['triangle', 12, 0, 1]], cut: 3200, q: 2, lvl: 0.04, dest: [[tr.out, 1], [tr.dly, 0.5]] });
    },
    step: function (tr, s, t, sp) { zg = true; this.st(tr, s, t, sp); zg = false; },
    st: function (tr, s, t, sp) {
      var bar = (s >> 4) & 7, st = s & 15, I = tr.I, ch = this.ch[bar], beat = sp * 4, odd = bar & 1, i, c;
      if (st === 0) { tr.pad.chord(ch.p, t); tr.pad.cutoff(800 + I * 500, t, 0.8); if (I >= 3 && (bar & 3) === 0) crash(tr, t, 0.6); }
      if ((st & 3) === 0) tr.pad.pump(t, beat, 0.75);
      if (st === 0) tr.bass.note(ch.b, t, sp * 5, 1, { fenv: 2.4, fdec: 0.16, sus: 0.8, dec: 0.4, rel: 0.12 });
      if (st === 6) tr.bass.note(ch.b, t, sp * 3, 0.9, { fenv: 2.2, fdec: 0.14, sus: 0.8, dec: 0.3, rel: 0.1 });
      if (st === 10) tr.bass.note(ch.b + (I >= 1 ? 12 : 0), t, sp * 2.4, 0.85, { glide: 0.03, fenv: 2, fdec: 0.1, sus: 0.8, rel: 0.08 });
      if (st === 13 && odd && I >= 1) tr.bass.note(ch.b + 7, t, sp * 2.4, 0.8, { glide: 0.03, fenv: 1.8, fdec: 0.1, sus: 0.75, rel: 0.08 });
      if (tr.late) return;
      if (st === 0 || st === 6 || st === 10 || (odd && st === 13 && I >= 1)) kick(tr, t, st === 0 ? 0.95 : 0.8);
      if (I === 0) { if ((st & 3) === 2) hat(tr, t, 0.08); return; }
      if (st === 4 || st === 12) snare(tr, t, 0.62, 'clap');
      if ((st & 3) === 2) hat(tr, t, 0.24, true); else if (st & 1) hat(tr, t, 0.08); else if (I >= 2) shaker(tr, t, 0.06);
      phrase(tr.hook, this.hook[bar], st, t, sp, 1, { atk: 0.003, dec: 0.1, sus: 0.45, rel: 0.05, fenv: 2.6, fdec: 0.09 });
      if (I >= 2) for (i = 0; i < this.chop.length; i++) if ((c = this.chop[i])[0] === st) tr.vox.note(ch.p[c[1]] + 12, t, c[2] * sp * 0.8, 1, { glide: 0.02, atk: 0.008, dec: 0.12, sus: 0.6, rel: 0.05, fenv: 1.9, fdec: 0.16, vib: true });
      if (I >= 3) tr.arp.note(ch.p[[0, 1, 2, 3, 2, 1, 3, 2][st & 7]] + 12, t, sp * 0.5, (st & 3) === 0 ? 1 : 0.7, { fenv: 2, fdec: 0.07, sus: 0.3, rel: 0.04 });
      if (I >= 2 && bar === 7 && st === 0) riserTr(tr, t, beat * 4);
    }
  };
  // 'st_race': the line of twelve - 132, C minor: Cm7 - Cm7 - Ab - Bb - Cm7 - Eb - Ab - G. An electro break (no four on the floor),
  // a bass in eighths that jumps the octave, a sixteenth arp into the echo, a bold saw hook that climbs for eight bars.
  // 0: pad, a quarter-note bass and hats (engines idling on the grid); 1: + the break, the arp, the hook on every second pass;
  // 2: the hook on every pass, risers; 3: + the hook doubled low, toms, crashes
  TRACKS.st_race = {
    bpm: 132,
    ch: [{ b: 48, p: [60, 63, 67, 70] }, { b: 48, p: [60, 63, 67, 70] }, { b: 44, p: [60, 63, 68, 72] }, { b: 46, p: [58, 62, 65, 70] },
      { b: 48, p: [60, 63, 67, 70] }, { b: 51, p: [58, 63, 67, 70] }, { b: 44, p: [60, 63, 68, 72] }, { b: 43, p: [59, 62, 67, 71] }],
    lead: [[[0, 72, 3], [3, 75, 3], [6, 79, 6], [12, 77, 2], [14, 75, 2]], [[0, 79, 6], [6, 82, 2], [8, 84, 8]], [[0, 80, 3], [3, 84, 3], [6, 87, 6], [12, 84, 2], [14, 80, 2]], [[0, 82, 6], [6, 86, 2], [8, 89, 8]],
      [[0, 91, 4], [4, 87, 4], [8, 84, 4], [12, 79, 4]], [[0, 82, 3], [3, 87, 3], [6, 91, 10]], [[0, 92, 4], [4, 87, 4], [8, 84, 4], [12, 80, 4]], [[0, 79, 4], [4, 83, 4], [8, 86, 4], [12, 91, 4]]],
    build: function (tr) {
      tr.pad = Pad(tr, { n: 4, cut: 1300, q: 1, lvl: 0.055, dest: [[tr.cho, 1], [tr.verb, 0.4]] });
      tr.bass = Mono(tr, { osc: [['sawtooth', 0, -4, 1], ['square', -12, 3, 0.4], ['sine', -12, 0, 0.5]], cut: 460, q: 4.5, lvl: 0.21, dest: [[tr.out, 1]] });
      tr.arp = Mono(tr, { osc: [['square', 12, 0, 1], ['sawtooth', 12, 6, 0.3]], cut: 2600, q: 3, lvl: 0.055, dest: [[tr.out, 1], [tr.dly, 0.55], [tr.verb, 0.2]] });
      tr.lead = Mono(tr, { osc: [['sawtooth', 0, -8, 1], ['sawtooth', 0, 8, 1], ['square', -12, 0, 0.3]], cut: 2300, q: 1.4, vib: 12, lvl: 0.06, dest: [[tr.cho, 1], [tr.dly, 0.28], [tr.verb, 0.45]] });
    },
    step: function (tr, s, t, sp) { zg = true; this.st(tr, s, t, sp); zg = false; },
    st: function (tr, s, t, sp) {
      var bar = (s >> 4) & 7, st = s & 15, I = tr.I, ch = this.ch[bar], beat = sp * 4, pass = s >> 7, odd = bar & 1, q = st & 3;
      if (st === 0) { tr.pad.chord(ch.p, t); tr.pad.cutoff(1000 + I * 400, t, 0.4); if ((I >= 3 && (bar & 3) === 0) || (I >= 1 && bar === 0)) crash(tr, t, I >= 3 ? 0.8 : 0.55); }
      if (q === 0) tr.pad.pump(t, beat, I >= 1 ? 0.7 : 0.35);
      if (I === 0) { if (q === 0) tr.bass.note(ch.b, t, sp * 2.4, 0.8, { fenv: 2.4, fdec: 0.14, sus: 0.5, rel: 0.05, cut: 380 }); }
      else if ((st & 1) === 0) tr.bass.note(ch.b + ((st & 7) === 6 ? 12 : st === 14 && odd ? 7 : 0), t, sp * 1.3, q === 0 ? 1 : 0.8, { fenv: 3.2, fdec: 0.1, sus: 0.5, rel: 0.03, cut: 400 + I * 90 });
      if (tr.late) return;
      if (I === 0) { if (q === 2) hat(tr, t, 0.16); if (st === 0) kick(tr, t, 0.5); return; }
      if (inSt(odd ? [0, 3, 6, 10, 14] : [0, 6, 10], st)) kick(tr, t, st === 0 ? 1 : 0.85);
      if (st === 4 || st === 12) snare(tr, t, 0.78, 'both');
      hat(tr, t, q === 2 ? 0.28 : (st & 1) ? 0.07 : 0.14, st === 14 && odd);
      tr.arp.note(ch.p[[0, 1, 2, 3, 2, 1, 2, 3][st & 7]] + (st >= 8 ? 12 : 0), t, sp * 0.5, q === 0 ? 1 : 0.7, { fenv: 2.4, fdec: 0.08, sus: 0.3, rel: 0.04, cut: 1900 + I * 400 });
      if (I >= 2 || (pass & 1)) phrase(tr.lead, this.lead[bar], st, t, sp, 1, { glide: 0.02, fenv: 1.7, fdec: 0.3, sus: 0.78, atk: 0.012, rel: 0.12, vib: true });
      if (I >= 2 && (bar & 3) === 3 && st === 8) riserTr(tr, t, beat * 2);
      if (I >= 3 && bar === 7 && st >= 12) tom(tr, t, [196, 165, 147, 110][st - 12], 0.8);
    }
  };
  // 'st_tense': something is about to happen - 84, D minor over a D that does not move: Dm - Dm - Eb/D - Dm - Bb - Bb - Gm - A7b9.
  // A dark pad that swells, a three-note bell figure that hangs in the echo, a heartbeat.
  // 0: the pad and the bell; 1: + the heartbeat, a sub and slow ticking hats; 2: + a low three-three-two pulse, the snare on
  // three, a riser on the last bar; 3: + sixteenth ticks and a ghost clap
  TRACKS.st_tense = {
    bpm: 84, calm: true,
    ch: [{ b: 38, p: [57, 62, 65, 69] }, { b: 38, p: [57, 62, 65, 69] }, { b: 38, p: [58, 63, 67, 70] }, { b: 38, p: [57, 62, 65, 69] },
      { b: 46, p: [58, 62, 65, 70] }, { b: 46, p: [58, 62, 65, 70] }, { b: 43, p: [58, 62, 67, 70] }, { b: 45, p: [57, 61, 64, 70] }],
    bell: [[[4, 74, 3], [8, 77, 3], [12, 76, 6]], [], [[4, 75, 3], [8, 79, 3], [12, 77, 6]], [], [[4, 77, 3], [8, 82, 3], [12, 81, 6]], [], [[4, 74, 3], [8, 79, 3], [12, 77, 6]], [[8, 76, 3], [12, 73, 6]]],
    build: function (tr) {
      tr.pad = Pad(tr, { n: 4, cut: 800, q: 1.8, lvl: 0.08, spread: 0.8, dest: [[tr.cho, 1], [tr.verb, 0.6]] });
      tr.bass = Mono(tr, { osc: [['sine', 0, 0, 1], ['triangle', 12, 0, 0.4], ['sawtooth', 0, 0, 0.18]], cut: 340, q: 1.5, lvl: 0.2, dest: [[tr.out, 1]] });
      tr.bell = Mono(tr, { osc: [['sine', 0, 0, 1], ['triangle', 12, 3, 0.2]], cut: 4200, q: 0.6, lvl: 0.1, dest: [[tr.out, 0.7], [tr.dly, 0.7], [tr.verb, 0.8]] });
      tr.pulse = Mono(tr, { osc: [[S.wSoft, 0, 0, 1], ['sawtooth', 0, 5, 0.3]], cut: 900, q: 4, lvl: 0.13, dest: [[tr.out, 1], [tr.dly, 0.3]] });
    },
    step: function (tr, s, t, sp) { zg = true; this.st(tr, s, t, sp); zg = false; },
    st: function (tr, s, t, sp) {
      var bar = (s >> 4) & 7, st = s & 15, I = tr.I, ch = this.ch[bar], beat = sp * 4;
      if (st === 0) {
        tr.pad.chord(ch.p, t); tr.pad.swell(t, beat * 1.5, beat, beat * 1.5, 0.8 + I * 0.12); tr.pad.cutoff(700 + I * 200 + (bar === 7 ? 500 : 0), t, 1.2);
        if (I >= 1) tr.bass.note(ch.b, t, beat * 3.5, 1, { atk: 0.2, dec: 1, sus: 0.7, rel: 0.6, cut: 300 + I * 50 });
      }
      if (I >= 2 && inSt([0, 3, 6, 8, 11, 14], st)) tr.pulse.note(ch.b + 12, t, sp * 1.1, st === 0 || st === 8 ? 1 : 0.7, { fenv: 2.6, fdec: 0.1, sus: 0.3, rel: 0.05, cut: 650 + I * 150 });
      if (tr.late) return;
      phrase(tr.bell, this.bell[bar], st, t, sp, 1, { atk: 0.003, dec: 0.6, sus: 0.2, rel: 0.5 });
      if (I === 0) return;
      if (st === 0 || st === 3) kick(tr, t, st === 0 ? 0.6 : 0.42);
      if (I >= 2 && st === 8) snare(tr, t, 0.4, 'gated');
      if (I >= 3 && st === 15 && (bar & 1)) snare(tr, t, 0.2, 'clap');
      if (bar === 3 && st === 14) hatRoll(tr, t, sp, 3, 0.1);
      else if ((st & 1) === 0) hat(tr, t, (st & 3) === 2 ? 0.14 : 0.08);
      else if (I >= 3) hat(tr, t, 0.05);
      if (I >= 2 && bar === 7 && st === 0) riserTr(tr, t, beat * 4);
    }
  };

  /* ---- chapter 8 "Back Home": the scores of Israel, original and synthesised here (no recordings, no voices) ------------------- */
  // 'il_home': coming home - 96, D minor with the lowered second of the Hijaz on its dominant: Dm - Bb - Gm - A7b9 - Dm - Bb - C - A7.
  // A plucked string that walks the chord, a darbuka's maqsum (dum - tek - - tek - dum - - tek), and a bowed lead that slides and
  // trembles between its notes.
  // 0: the strings and the pluck, far away (a memory); 1: + the drum, the bass, the tune on every second pass;
  // 2: the tune on every pass, the drum's fills; 3: + a second voice an octave under it, cymbals (the coast comes into sight)
  TRACKS.il_home = {
    bpm: 96, swing: 0.06,
    ch: [{ b: 38, x: 7, p: [57, 62, 65, 69] }, { b: 46, x: 7, p: [58, 62, 65, 70] }, { b: 43, x: 7, p: [58, 62, 67, 70] }, { b: 45, x: 7, p: [57, 61, 64, 70] },
      { b: 38, x: 7, p: [57, 62, 65, 69] }, { b: 46, x: 7, p: [58, 62, 65, 70] }, { b: 48, x: 7, p: [55, 60, 64, 67] }, { b: 45, x: 4, p: [57, 61, 64, 67] }],
    pl: [[0, 0], [3, 2], [4, 3], [6, 4], [8, 1], [10, 3], [11, 2], [12, 4], [14, 3]],
    lead: [[[0, 81, 6], [6, 82, 2], [8, 81, 2], [10, 79, 2], [12, 77, 4]], [[0, 77, 4], [4, 79, 2], [6, 77, 2], [8, 74, 8]],
      [[0, 74, 3], [3, 75, 1], [4, 74, 2], [6, 72, 2], [8, 70, 4], [12, 72, 2], [14, 74, 2]], [[0, 73, 6], [6, 76, 2], [8, 79, 2], [10, 82, 2], [12, 81, 4]],
      [[0, 86, 6], [6, 84, 2], [8, 82, 2], [10, 81, 2], [12, 79, 2], [14, 81, 2]], [[0, 82, 4], [4, 81, 2], [6, 79, 2], [8, 77, 6], [14, 79, 2]],
      [[0, 79, 4], [4, 76, 4], [8, 72, 4], [12, 76, 2], [14, 79, 2]], [[0, 81, 3], [3, 82, 1], [4, 81, 2], [6, 79, 2], [8, 76, 2], [10, 73, 2], [12, 73, 4]]],
    build: function (tr) {
      tr.pad = Pad(tr, { n: 4, cut: 1500, q: 0.7, lvl: 0.055, spread: 0.9, dest: [[tr.cho, 1], [tr.verb, 0.55]] });
      tr.oud = Mono(tr, { osc: [['triangle', 0, 0, 1], ['sawtooth', 0, 3, 0.34], ['square', 12, 0, 0.07]], cut: 2300, q: 2.2, lvl: 0.11, dest: [[tr.out, 0.8], [tr.dly, 0.24], [tr.verb, 0.3]] });
      tr.bass = Mono(tr, { osc: [['sine', 0, 0, 1], ['sawtooth', 0, 0, 0.32]], cut: 480, q: 2.4, lvl: 0.25, dest: [[tr.out, 1]] });
      tr.lead = Mono(tr, { osc: [['sawtooth', 0, 0, 0.5], ['square', 0, 4, 0.3], ['sine', 0, 0, 0.6]], cut: 3000, q: 1.1, vib: 22, lvl: 0.058, dest: [[tr.out, 0.8], [tr.dly, 0.34], [tr.verb, 0.6]] });
      tr.low = Mono(tr, { osc: [['sine', 0, 0, 1], ['triangle', 0, -5, 0.5]], cut: 1800, q: 1, vib: 10, lvl: 0.04, dest: [[tr.cho, 1], [tr.verb, 0.4]] });
    },
    step: function (tr, s, t, sp) { zg = true; this.st(tr, s, t, sp); zg = false; },
    st: function (tr, s, t, sp) {
      var bar = (s >> 4) & 7, st = s & 15, I = tr.I, ch = this.ch[bar], beat = sp * 4, pass = s >> 7, i, q, m;
      if (st === 0) { tr.pad.chord(ch.p, t); tr.pad.cutoff(1100 + I * 320, t, 1.2); if (I >= 3 && (bar & 3) === 0) crash(tr, t, 0.5); }
      if ((st & 3) === 0) tr.pad.pump(t, beat, I >= 1 ? 0.45 : 0.2);
      // the pluck: 0 the root, 1 the root an octave up, 2-4 the chord's upper notes
      for (i = 0; i < this.pl.length; i++) if ((q = this.pl[i])[0] === st && (I >= 1 || !(i & 1))) {
        m = q[1] === 0 ? ch.b + 12 : q[1] === 1 ? ch.b + 24 : ch.p[q[1] - 1];
        tr.oud.note(m, t, sp * 0.95, st === 0 ? 1 : 0.72, { fenv: 3.2, fdec: 0.08, sus: 0.12, dec: 0.14, rel: 0.09, cut: 1700 + I * 260 });
        if (I >= 2 && st === 14) tr.oud.note(m, t + sp * 0.5, sp * 0.4, 0.5, { fenv: 2.6, fdec: 0.06, sus: 0.1, dec: 0.1, rel: 0.06 });
      }
      if (I >= 1) {
        if (st === 0 || st === 8) tr.bass.note(ch.b, t, sp * (st ? 3.2 : 5.5), st ? 0.8 : 1, { fenv: 1.8, fdec: 0.2, sus: 0.7, rel: 0.08 });
        if (st === 6 || st === 14) tr.bass.note(ch.b + ch.x, t, sp * 1.6, 0.66, { glide: 0.03, fenv: 1.6, fdec: 0.14, sus: 0.6, rel: 0.05 });
      } else if (st === 0) tr.bass.note(ch.b, t, sp * 10, 0.6, { fenv: 1.2, fdec: 0.3, sus: 0.7, rel: 0.2 });
      if (tr.late) return;
      if (I >= 1) {   // the maqsum on a hand drum: the low dum (a soft kick with a tom under it), the dry tek at its rim
        if (st === 0 || st === 8) { kick(tr, t, st ? 0.62 : 0.8); tom(tr, t, 92, 0.5); }
        if (st === 2 || st === 6 || st === 12) rim(tr, t, st === 6 ? 0.34 : 0.26, st === 12);
        if (I >= 2 && (st === 4 || st === 10 || st === 14 || st === 15)) rim(tr, t, 0.12);
        if ((st & 1) === 0) shaker(tr, t, (st & 3) === 2 ? 0.07 : 0.045);
        if (I >= 2 && bar === 7 && st >= 12) tom(tr, t, [130, 110, 98, 82][st - 12], 0.6);
      }
      if (I >= 2 || (I === 1 && (pass & 1))) phrase(tr.lead, this.lead[bar], st, t, sp, 1, { glide: 0.06, atk: 0.035, dec: 0.3, sus: 0.86, rel: 0.2, vib: true });
      if (I >= 3) { if (!this.lo) this.lo = low8(this.lead); phrase(tr.low, this.lo[bar], st, t, sp, 1, { glide: 0.05, atk: 0.04, dec: 0.3, sus: 0.8, rel: 0.2, vib: true }); }
    }
  };

  // 'il_club': Castel's floor, "Levana" - 126, the Hijaz scale on E (E F G# A B C D): E - E - F - E - E - Am - Dm - F. Four on the
  // floor with a darbuka's malfuf (three-three-two) over it, a plucked hook that runs up the scale and falls back, a reed that answers.
  // 0: heard through a wall (kick, sub, a dim pad); 1: + claps, open hats, the drum, the hook; 2: + the reed, a riser into the top;
  // 3: + the hook doubled an octave up, sixteenth tek rolls, crashes
  TRACKS.il_club = {
    bpm: 126,
    ch: [{ b: 40, p: [56, 59, 64, 68] }, { b: 40, p: [56, 59, 64, 68] }, { b: 41, p: [57, 60, 65, 69] }, { b: 40, p: [56, 59, 64, 68] },
      { b: 40, p: [56, 59, 64, 68] }, { b: 45, p: [57, 60, 64, 69] }, { b: 38, p: [57, 62, 65, 69] }, { b: 41, p: [57, 60, 65, 69] }],
    hook: [[[0, 76, 1], [2, 76, 1], [3, 77, 1], [5, 80, 1], [6, 81, 1], [8, 80, 1], [10, 77, 1], [11, 80, 1], [13, 77, 1], [14, 76, 2]], [[0, 76, 1], [2, 76, 1], [3, 77, 1], [5, 80, 1], [6, 83, 1], [8, 81, 1], [10, 80, 1], [11, 81, 1], [13, 80, 1], [14, 77, 2]],
      [[0, 81, 1], [2, 81, 1], [3, 80, 1], [5, 77, 1], [6, 81, 1], [8, 84, 1], [10, 83, 1], [11, 81, 1], [13, 80, 1], [14, 77, 2]], [[0, 76, 1], [2, 77, 1], [3, 76, 1], [5, 74, 1], [6, 76, 4], [11, 76, 1], [12, 77, 1], [13, 80, 1], [14, 83, 2]],
      [[0, 88, 1], [2, 88, 1], [3, 86, 1], [5, 84, 1], [6, 83, 1], [8, 84, 1], [10, 83, 1], [11, 81, 1], [13, 80, 1], [14, 81, 2]], [[0, 84, 1], [2, 84, 1], [3, 83, 1], [5, 81, 1], [6, 80, 1], [8, 81, 1], [10, 80, 1], [11, 77, 1], [13, 76, 1], [14, 77, 2]],
      [[0, 81, 1], [2, 81, 1], [3, 77, 1], [5, 77, 1], [6, 74, 1], [8, 77, 1], [10, 76, 1], [11, 74, 1], [13, 76, 1], [14, 77, 2]], [[0, 77, 1], [2, 81, 1], [3, 84, 1], [5, 83, 1], [6, 81, 1], [8, 80, 2], [11, 77, 1], [12, 80, 1], [13, 77, 1], [14, 76, 2]]],
    reed: [[], [[8, 83, 3], [11, 84, 1], [12, 83, 4]], [], [[8, 88, 2], [10, 89, 1], [11, 88, 1], [12, 86, 2], [14, 84, 2]], [], [[8, 88, 3], [11, 86, 1], [12, 84, 4]], [[0, 86, 6], [6, 84, 2], [8, 81, 8]], [[0, 84, 4], [4, 83, 2], [6, 81, 2], [8, 80, 8]]],
    build: function (tr) {
      tr.pad = Pad(tr, { n: 4, cut: 1200, q: 1, lvl: 0.06, spread: 1, dest: [[tr.cho, 1], [tr.verb, 0.45]] });
      tr.bass = Mono(tr, { osc: [['sawtooth', 0, 0, 0.7], ['sine', 0, 0, 1], ['square', 0, 5, 0.2]], cut: 420, q: 3.4, lvl: 0.215, dest: [[tr.out, 1]] });
      tr.hook = Mono(tr, { osc: [['sawtooth', 0, 0, 0.8], ['triangle', 0, 4, 0.8], ['square', 12, 0, 0.16]], cut: 2500, q: 2.6, lvl: 0.1, dest: [[tr.out, 0.9], [tr.dly, 0.3], [tr.verb, 0.24]] });
      tr.hi = Mono(tr, { osc: [['triangle', 12, 0, 1], ['sawtooth', 12, -6, 0.3]], cut: 4200, q: 1.6, lvl: 0.032, dest: [[tr.cho, 0.8], [tr.dly, 0.3]] });
      tr.reed = Mono(tr, { osc: [['sawtooth', 0, 0, 0.7], ['square', 0, -5, 0.6]], cut: 1900, q: 4.5, vib: 26, lvl: 0.05, dest: [[tr.out, 0.7], [tr.dly, 0.36], [tr.verb, 0.5]] });
    },
    step: function (tr, s, t, sp) { zg = true; this.st(tr, s, t, sp); zg = false; },
    st: function (tr, s, t, sp) {
      var bar = (s >> 4) & 7, st = s & 15, I = tr.I, ch = this.ch[bar], beat = sp * 4, q = st & 3;
      if (st === 0) { tr.pad.chord(ch.p, t); tr.pad.cutoff(700 + I * 480, t, 0.6); if (I >= 3 && (bar & 3) === 0) crash(tr, t, 0.7); }
      if (q === 0) tr.pad.pump(t, beat, 0.85);
      if (I === 0) { if (st === 0 || st === 10) tr.bass.note(ch.b, t, sp * 3, 0.8, { fenv: 1.4, fdec: 0.16, sus: 0.6, rel: 0.08, cut: 260 }); }
      else if (q === 2) tr.bass.note(ch.b, t, sp * 1.5, 1, { fenv: 3, fdec: 0.1, sus: 0.55, rel: 0.04, cut: 380 + I * 80 });
      else if (st === 15 || st === 7) tr.bass.note(ch.b + (st === 15 ? 12 : 7), t, sp * 0.8, 0.72, { fenv: 2.4, fdec: 0.08, sus: 0.4, rel: 0.03 });
      if (tr.late) return;
      if (q === 0) kick(tr, t, I === 0 ? 0.62 : 0.98); if (I === 0) return;
      if (st === 4 || st === 12) snare(tr, t, 0.6, 'clap');
      if (q === 2) hat(tr, t, 0.24, true); else if (st & 1) hat(tr, t, 0.07);
      // the hand drum: dum, tek, tek in three-three-two, the bar's end filled in
      if (st === 0 || st === 8) tom(tr, t, 104, 0.4); if (st === 3 || st === 6 || st === 11 || st === 14) rim(tr, t, st === 6 || st === 14 ? 0.34 : 0.26, st === 14); if (I >= 2 && (bar & 1) && st >= 12) rim(tr, t, 0.2);
      if (I >= 3 && (st & 1)) rim(tr, t, 0.1); if (I >= 2 && bar === 7 && st >= 12) tom(tr, t, [164, 138, 116, 98][st - 12], 0.62);
      phrase(tr.hook, this.hook[bar], st, t, sp, 1, { atk: 0.003, dec: 0.12, sus: 0.32, rel: 0.06, fenv: 3, fdec: 0.09 });
      if (I >= 3) phrase(tr.hi, this.hook[bar], st, t, sp, 1, { atk: 0.003, dec: 0.1, sus: 0.3, rel: 0.05 });
      if (I >= 2) phrase(tr.reed, this.reed[bar], st, t, sp, 1, { glide: 0.05, atk: 0.02, dec: 0.2, sus: 0.85, rel: 0.12, fenv: 1.6, fdec: 0.2, vib: true });
      if (I >= 2 && bar === 7 && st === 0) riserTr(tr, t, beat * 4);
    }
  };
  // 'il_chase': the promenade - 150, the Hijaz scale on D: Dm(b2) - D - Eb - D - Gm - Gm - Cm - Eb/A. A bass that gallops on one string, a
  // hand drum in sixteenths against a hard two-and-four, a tremolo pluck that climbs, low brass on the turns.
  // 0: the gallop and the hats (hidden, listening); 1: + the drums and the pluck; 2: + the brass, risers; 3: + the pluck doubled, toms, crashes
  TRACKS.il_chase = {
    bpm: 150,
    ch: [{ b: 38, p: [57, 62, 66, 69] }, { b: 38, p: [57, 62, 66, 69] }, { b: 39, p: [58, 63, 67, 70] }, { b: 38, p: [57, 62, 66, 69] },
      { b: 43, p: [58, 62, 67, 70] }, { b: 43, p: [58, 62, 67, 70] }, { b: 36, p: [55, 60, 63, 67] }, { b: 39, p: [58, 61, 63, 67] }],
    lead: [[[0, 74, 3], [3, 75, 3], [6, 78, 4], [10, 79, 2], [12, 78, 2], [14, 75, 2]], [[0, 74, 6], [6, 78, 2], [8, 81, 8]], [[0, 82, 3], [3, 81, 3], [6, 79, 4], [10, 78, 2], [12, 79, 2], [14, 81, 2]], [[0, 81, 4], [4, 78, 4], [8, 75, 4], [12, 74, 4]],
      [[0, 86, 6], [6, 84, 2], [8, 82, 4], [12, 81, 4]], [[0, 82, 3], [3, 81, 3], [6, 79, 6], [12, 78, 2], [14, 79, 2]], [[0, 84, 6], [6, 82, 2], [8, 79, 4], [12, 75, 4]], [[0, 79, 3], [3, 82, 3], [6, 85, 2], [8, 87, 4], [12, 85, 2], [14, 81, 2]]],
    build: function (tr) {
      tr.pad = Pad(tr, { n: 4, cut: 1200, q: 1.4, lvl: 0.05, dest: [[tr.cho, 1], [tr.verb, 0.4]] });
      tr.bass = Mono(tr, { osc: [['sawtooth', 0, -4, 1], ['square', 0, 4, 0.4], ['sine', -12, 0, 0.45]], cut: 420, q: 4, lvl: 0.2, dest: [[tr.out, 1]] });
      tr.oud = Mono(tr, { osc: [['sawtooth', 0, 0, 0.7], ['triangle', 0, 5, 0.9], ['square', 12, 0, 0.12]], cut: 2700, q: 2, lvl: 0.085, dest: [[tr.out, 0.85], [tr.dly, 0.3], [tr.verb, 0.3]] });
      tr.brass = Mono(tr, { osc: [['sawtooth', -12, -7, 1], ['sawtooth', -12, 7, 1], ['square', -24, 0, 0.3]], cut: 900, q: 1.6, lvl: 0.075, dest: [[tr.out, 0.8], [tr.verb, 0.45]] });
    },
    step: function (tr, s, t, sp) { zg = true; this.st(tr, s, t, sp); zg = false; },
    st: function (tr, s, t, sp) {
      var bar = (s >> 4) & 7, st = s & 15, I = tr.I, ch = this.ch[bar], beat = sp * 4, pass = s >> 7, q = st & 3, i, L, n;
      if (st === 0) { tr.pad.chord(ch.p, t); tr.pad.cutoff(900 + I * 380, t, 0.4); if ((I >= 3 && (bar & 3) === 0) || (I >= 1 && bar === 0)) crash(tr, t, I >= 3 ? 0.8 : 0.5); }
      if (q === 0) tr.pad.pump(t, beat, I >= 1 ? 0.65 : 0.3);
      // the gallop: one long, two short
      if (q !== 1) tr.bass.note(ch.b + (st === 14 ? 1 : st === 15 ? 0 : 0) + (I >= 2 && st === 10 ? 12 : 0), t, sp * (q === 0 ? 1.6 : 0.8), q === 0 ? 1 : 0.74, { fenv: 3, fdec: 0.08, sus: 0.45, rel: 0.025, cut: 340 + I * 90 });
      if (tr.late) return;
      hat(tr, t, q === 2 ? 0.24 : (st & 1) ? 0.06 : 0.12, I >= 2 && st === 14); if (I === 0) { if (st === 0) kick(tr, t, 0.45); return; }
      if (st === 0 || st === 6 || st === 8 || (st === 14 && (bar & 1))) kick(tr, t, st === 0 ? 1 : 0.84); if (st === 4 || st === 12) snare(tr, t, 0.74, 'both');
      if (inSt([2, 3, 7, 10, 11, 15], st)) rim(tr, t, st === 3 || st === 11 ? 0.3 : 0.18, st === 11); if (st === 0 || st === 8) tom(tr, t, 96, 0.36);
      if (I >= 2 || (pass & 1)) for (i = 0, L = this.lead[bar]; i < L.length; i++) { n = L[i]; if (st >= n[0] && st < n[0] + n[2]) tr.oud.note(n[1], t, sp * 0.8, st === n[0] ? 1 : 0.55, { fenv: 2.8, fdec: 0.06, sus: 0.22, dec: 0.08, rel: 0.04 }); }
      if (I >= 3 && (st & 1) === 0) { L = this.lead[bar]; for (i = 0; i < L.length; i++) if (L[i][0] === st) tr.oud.note(L[i][1] + 12, t + sp * 0.5, sp * 0.4, 0.5, { fenv: 2.4, fdec: 0.05, sus: 0.2, dec: 0.06, rel: 0.03 }); }
      if (I >= 2 && (st === 0 || (st === 6 && (bar & 1)))) tr.brass.note(ch.b + 12, t, sp * (st ? 2 : 4.5), st ? 0.8 : 1, { fenv: 2.2, fdec: 0.25, atk: 0.02, sus: 0.6, dec: 0.3, rel: 0.1 });
      if (I >= 2 && (bar & 3) === 3 && st === 8) riserTr(tr, t, beat * 2); if (I >= 3 && bar === 7 && st >= 12) tom(tr, t, [190, 160, 134, 108][st - 12], 0.8);
    }
  };
  // 'il_drive': windows down along the sea - 104, G minor: Gm - Eb - Bb - F - Gm - Eb - Cm - D7. A muted pluck in eighths, a soft
  // clap-and-darbuka groove, a warm bass that slides, a flute-like tune that takes its time.
  // 0: the pluck and the pad; 1: + the groove, the bass, the tune on every second pass; 2: the tune on every pass; 3: + a high echo of it, a cymbal
  TRACKS.il_drive = {
    bpm: 104, swing: 0.08,
    ch: [{ b: 43, x: 7, p: [58, 62, 67, 70] }, { b: 39, x: 7, p: [58, 63, 67, 70] }, { b: 46, x: 7, p: [58, 62, 65, 70] }, { b: 41, x: 7, p: [57, 60, 65, 69] },
      { b: 43, x: 7, p: [58, 62, 67, 70] }, { b: 39, x: 7, p: [58, 63, 67, 72] }, { b: 48, x: 7, p: [60, 63, 67, 72] }, { b: 38, x: 7, p: [57, 60, 66, 69] }],
    lead: [[[0, 79, 4], [4, 82, 2], [6, 81, 2], [8, 79, 6]], [[2, 77, 2], [4, 79, 4], [8, 75, 8]], [[0, 74, 3], [3, 77, 3], [6, 82, 6], [12, 81, 2], [14, 79, 2]], [[0, 77, 8], [10, 79, 2], [12, 81, 4]],
      [[0, 82, 4], [4, 86, 2], [6, 84, 2], [8, 82, 6]], [[2, 81, 2], [4, 82, 4], [8, 79, 8]], [[0, 75, 3], [3, 79, 3], [6, 84, 6], [12, 82, 2], [14, 79, 2]], [[0, 78, 4], [4, 81, 4], [8, 84, 2], [10, 81, 2], [12, 78, 4]]],
    build: function (tr) {
      tr.pad = Pad(tr, { n: 4, cut: 1300, q: 0.7, lvl: 0.055, spread: 0.9, dest: [[tr.cho, 1], [tr.verb, 0.5]] });
      tr.pl = Mono(tr, { osc: [['triangle', 0, 0, 1], ['sawtooth', 0, 3, 0.3]], cut: 1700, q: 1.8, lvl: 0.1, dest: [[tr.out, 0.8], [tr.dly, 0.26], [tr.verb, 0.24]] });
      tr.bass = Mono(tr, { osc: [['sine', 0, 0, 1], ['sawtooth', 0, 0, 0.3], ['triangle', 12, 0, 0.25]], cut: 460, q: 2, lvl: 0.24, dest: [[tr.out, 1]] });
      tr.lead = Mono(tr, { osc: [['sine', 0, 0, 1], ['triangle', 0, 5, 0.6], ['sawtooth', 0, -4, 0.12]], cut: 3200, q: 0.9, vib: 18, lvl: 0.07, dest: [[tr.out, 0.8], [tr.dly, 0.34], [tr.verb, 0.55]] });
    },
    step: function (tr, s, t, sp) { zg = true; this.st(tr, s, t, sp); zg = false; },
    st: function (tr, s, t, sp) {
      var bar = (s >> 4) & 7, st = s & 15, I = tr.I, ch = this.ch[bar], beat = sp * 4, pass = s >> 7;
      if (st === 0) { tr.pad.chord(ch.p, t); tr.pad.cutoff(1000 + I * 300, t, 1); if (I >= 3 && (bar & 3) === 0) crash(tr, t, 0.4); }
      if ((st & 3) === 0) tr.pad.pump(t, beat, I >= 1 ? 0.5 : 0.2);
      if ((st & 1) === 0 || (I >= 2 && st === 11)) tr.pl.note(ch.p[[0, 2, 1, 3, 2, 1, 3, 2][(st >> 1) & 7]] + (st === 6 || st === 14 ? 12 : 0), t, sp * 0.9, (st & 3) === 0 ? 0.9 : 0.6, { fenv: 2.4, fdec: 0.07, sus: 0.14, dec: 0.12, rel: 0.07, cut: 1300 + I * 220 });
      if (I >= 1) { if (st === 0) tr.bass.note(ch.b, t, sp * 4.6, 1, { fenv: 1.7, fdec: 0.2, sus: 0.72, rel: 0.08 }); if (st === 6 || st === 11) tr.bass.note(ch.b + (st === 11 ? ch.x : 0), t, sp * 1.8, 0.75, { glide: 0.04, fenv: 1.6, fdec: 0.14, sus: 0.6, rel: 0.06 }); if (st === 14 && (bar & 1)) tr.bass.note(ch.b + 12, t, sp * 1.6, 0.7, { glide: 0.06, fenv: 1.5, fdec: 0.12, sus: 0.6, rel: 0.05 }); }
      else if (st === 0) tr.bass.note(ch.b, t, sp * 9, 0.5, { fenv: 1.2, fdec: 0.3, sus: 0.7, rel: 0.2 });
      if (tr.late) return;
      if (I >= 1) { if (st === 0 || st === 7 || st === 10) kick(tr, t, st === 0 ? 0.82 : 0.56); if (st === 4 || st === 12) { snare(tr, t, 0.36, 'clap'); rim(tr, t, 0.2); } if (st === 3 || st === 6 || st === 14) rim(tr, t, 0.16, st === 14); if ((st & 1) === 0) shaker(tr, t, (st & 3) === 2 ? 0.08 : 0.05); if (I >= 2 && bar === 7 && st >= 13) rim(tr, t, 0.26); }
      if (I >= 2 || (I === 1 && (pass & 1))) phrase(tr.lead, this.lead[bar], st, t, sp, 1, { glide: 0.05, atk: 0.04, dec: 0.3, sus: 0.85, rel: 0.2, vib: true });
    }
  };

  function Track(name, t0) {
    var def = TRACKS[name], f = musFX(), c = S.ctx;
    f.idleAt = 0;
    glide(f.verbRet.gain, 0.6, t0, 0.03); glide(f.dlyRet.gain, 0.5, t0, 0.03); glide(f.choRet.gain, 0.75, t0, 0.03);
    var tr = { name: name, def: def, nodes: [], srcs: [], s: 0, next: t0, I: S.musI, stopAt: 0, lateAt: 0, late: false, dead: false };
    tr.out = tgain(tr, 0, f.dry); tr.cho = tgain(tr, 0, f.choIn); tr.verb = tgain(tr, 0, f.verbIn); tr.dly = tgain(tr, 0, f.dlyIn);
    tr.faders = [tr.out, tr.cho, tr.verb, tr.dly];
    tr.drums = tgain(tr, 0.8, tr.out);
    tr.verbDr = tgain(tr, 0.5, tr.verb);
    tr.kit = Kit(tr);
    def.build(tr);
    tr.srcs.forEach(function (s) { s.start(t0); });
    var sp = 60 / def.bpm / 4, dly = sp * 3;                    // dotted-8th echoes
    f.dL.delayTime.setTargetAtTime(dly, t0, 0.05); f.dR.delayTime.setTargetAtTime(dly, t0, 0.05);
    return tr;
  }
  // equal-power fades on all of a track's faders (piecewise-linear, so it can be interrupted safely)
  function fadeTrack(tr, to, t, dur) {
    var from = tr.faders[0].gain.value, n = 8;
    if (!(from >= 0 && from <= 1.5)) from = to > 0.5 ? 0 : 1;
    dur = Math.max(0.02, dur);
    tr.faders.forEach(function (g) {
      var p = g.gain; holdAt(p, t);
      for (var i = 1; i <= n; i++) {
        var u = i / n, v = to > from ? from + (to - from) * Math.sin(u * Math.PI / 2) : to + (from - to) * Math.cos(u * Math.PI / 2);
        p.linearRampToValueAtTime(v, t + dur * u);
      }
    });
  }
  function killTrack(tr) {
    if (tr.dead) return; tr.dead = true;
    tr.srcs.forEach(function (s) { try { s.stop(); } catch (e) {} });
    tr.nodes.forEach(function (n) { try { n.disconnect(); } catch (e) {} });
    S.pn -= tr.nodes.length; tr.nodes = []; tr.srcs = [];
  }
  function retire(tr, t, fade) {
    if (tr.stopAt && tr.stopAt <= t + fade + 0.05) return;
    fadeTrack(tr, 0, t, fade);
    tr.stopAt = t + fade + 0.05;
    tr.lateAt = t + fade * 0.45;            // drums and leads drop out half-way, pads/bass carry the fade
  }
  function musicSchedule(t) {
    if (!S.tracks.length) return;
    var on = enabled();
    for (var i = 0; i < S.tracks.length; i++) {
      var tr = S.tracks[i]; if (tr.dead) continue;
      var sp = 60 / tr.def.bpm / 4, sw = tr.def.swing || 0;
      if (tr.next < t - 0.2) tr.next = t + 0.02;          // fell behind (throttled timer): skip, don't burst
      while (tr.next < t + 0.12 && (!tr.stopAt || tr.next < tr.stopAt)) {
        if ((tr.s & 3) === 0) { if (S.musI > tr.I && !tr.stopAt && on && tr.name !== 'stealth' && !tr.def.calm) crash(tr, tr.next, 0.55); tr.I = S.musI; }
        tr.late = tr.lateAt && tr.next > tr.lateAt;
        if (on) tr.def.step(tr, tr.s, tr.next, sp);
        tr.next += sp * ((tr.s & 1) ? 1 - sw : 1 + sw);
        tr.s++;
      }
      if (tr.stopAt && t > tr.stopAt) killTrack(tr);
    }
    S.tracks = S.tracks.filter(function (x) { return !x.dead; });
  }
  /* ---- mission 4: the RECORDED soundtrack. Each of the nine LA scores has a recorded loop under assets/m4/audio/ (an mp3 that holds
     [the loop's last 0.5 s][the loop][its first 0.5 s], so any window of `len` seconds from `ls` loops seamlessly whatever delay the
     decoder adds). music(name) plays the recording when it is decoded, the synth score otherwise:
      - lazy: a file is fetched the first time its score is asked for; once it is in, the next scores of the mission are fetched
        ahead, bytes only, one at a time;
      - not decoded yet: up to REC_WAIT s of waiting (the old score is still fading out, so there is no silence), then the synth starts
        and the recording crossfades over it (1.5 s) once it is ready; a file that is not there (404) or that the decoder refuses =
        the synth for the rest of the session; a network failure (offline, a 5xx) is tried again after 30 s or when the page is
        back online;
      - after a stopAll (the mission ended or was left) the decoded recordings and fetched bytes are let go after 60 s unless a
        recorded score plays again (a quick restart keeps them);
      - memory: phones / the med and low tiers decode at 22.05 kHz and hold at most 2 decoded recordings, desktops 3 (least recently
        used that is not playing goes first); the compressed bytes of a file are dropped once it is decoded;
      - it runs into the same musOut as the synth: duck(), muffle(), the chapter-1 bus lowpass (and the shelf that answers it), the
        mute and the music volume all act on it; a suspended context (a hidden tab) stops it where it is;
      - musicIntensity 0..3 = level and an opening lowpass (gliding, no pumping): 0 = quiet and dark ... 3 = full;
      - HAudio.debug().music -> { name, mode: 'rec' | 'synth' | 'wait' | null, t (s into the loop), loading: [...], held: [...] }. */
  var REC = {
    la_day: { f: 'assets/m4/audio/la_day.mp3', ls: 0.25, len: 83.478254, g: 0.97 },
    la_deal: { f: 'assets/m4/audio/la_deal.mp3', ls: 0.25, len: 68.562517, g: 0.58 },
    la_fight: { f: 'assets/m4/audio/la_fight.mp3', ls: 0.25, len: 58.181814, g: 0.8 },
    la_chase: { f: 'assets/m4/audio/la_chase.mp3', ls: 0.25, len: 54.857143, g: 1.02 },
    la_air: { f: 'assets/m4/audio/la_air.mp3', ls: 0.25, len: 60.952381, g: 1.2 },
    la_war: { f: 'assets/m4/audio/la_war.mp3', ls: 0.25, len: 67.2, g: 1.0 },
    la_orchid: { f: 'assets/m4/audio/la_orchid.mp3', ls: 0.25, len: 39.338617, g: 0.97 },
    la_heist: { f: 'assets/m4/audio/la_heist.mp3', ls: 0.25, len: 55.652177, g: 1.27 },
    la_dawn: { f: 'assets/m4/audio/la_dawn.mp3', ls: 0.25, len: 63.168209, g: 1.06 }
  };
  var REC_GAIN = 1.62;                                      // all nine files sit at one loudness; g trims each to its synth score's level
  var REC_WAIT = 1.0;
  var REC_NEXT = { la_day: ['la_deal'], la_deal: ['la_fight', 'la_chase'], la_fight: ['la_chase', 'la_heist'], la_chase: ['la_heist', 'la_fight'],
    la_heist: ['la_air', 'la_fight'], la_air: ['la_war', 'la_chase'], la_war: ['la_orchid', 'la_air'], la_orchid: ['la_fight', 'la_heist'], la_dawn: [] };
  var REC_IL = [{ g: 0.66, f: 2400 }, { g: 0.8, f: 4200 }, { g: 0.85, f: 6500 }, { g: 1, f: 20000 }];   // musicIntensity -> level, lowpass
  // the cache outlives an audio context (AudioBuffers are not tied to one) and a stopAll (a second run of the mission starts at once)
  // miss[name]: true = the file is not there (404 / 410) or does not decode, for good; a number = a network failure at that
  // time: the score is tried again after REC_RETRY ms or when the browser says it is back online.
  // After a stopAll the cache is kept for REC_DROP ms (an instant restart), then let go unless a recording plays again.
  var RC = { buf: {}, bytes: {}, used: {}, busy: {}, miss: {}, cbs: {}, off: false, dropT: 0 };
  var REC_RETRY = 30000, REC_DROP = 60000;
  try { window.addEventListener('online', function () { for (var k in RC.miss) if (RC.miss[k] !== true) delete RC.miss[k]; }); } catch (e) {}
  function recDrop() { RC.dropT = 0; if (S && S.recs.some(function (r) { return !r.dead; })) return; RC.buf = {}; RC.bytes = {}; }
  function recLite() {
    try {
      if (window.Heist && Heist.q && Heist.q !== 'high') return true;
      return !!(window.matchMedia && matchMedia('(hover: none) and (pointer: coarse)').matches);
    } catch (e) { return false; }
  }
  function recOk(name) { var m = RC.miss[name]; if (m && m !== true && Date.now() - m > REC_RETRY) { delete RC.miss[name]; m = 0; } return !RC.off && !!REC[name] && !m && typeof fetch === 'function'; }
  function recFail(name, net) {
    RC.miss[name] = net ? Date.now() : true; RC.busy[name] = false; delete RC.bytes[name];
    var cbs = RC.cbs[name] || []; RC.cbs[name] = [];
    cbs.forEach(function (f) { try { f(false); } catch (e) {} });
  }
  function recFetch(name, then) {                          // bytes only (about 1 MB); then(ok)
    if (RC.bytes[name] || RC.buf[name]) { if (then) then(true); return; }
    if (!recOk(name)) { if (then) then(false); return; }
    if (then) (RC.cbs[name] = RC.cbs[name] || []).push(then);
    if (RC.busy[name]) return;
    RC.busy[name] = 'fetch';
    var p;
    var gone = false;
    try { p = fetch(REC[name].f); } catch (e) { recFail(name, true); return; }
    p.then(function (r) { if (!r || !r.ok) { gone = !!r && (r.status === 404 || r.status === 410); throw new Error('no file'); } return r.arrayBuffer(); })
      .then(function (ab) {
        if (!ab || ab.byteLength < 1024) throw new Error('empty');
        RC.bytes[name] = ab; RC.busy[name] = false;
        var cbs = RC.cbs[name] || []; RC.cbs[name] = [];
        cbs.forEach(function (f) { try { f(true); } catch (e) {} });
      })['catch'](function () { recFail(name, !gone); });          // a 404 is for good; a network error or a 5xx is tried again
  }
  function recEvict(keep) {                                // at most 2 (phones) / 3 decoded buffers; never one that is playing
    var cap = recLite() ? 2 : 3, playing = {}, names = [], i;
    if (S) S.recs.forEach(function (r) { if (!r.dead) playing[r.name] = true; });
    for (var k in RC.buf) names.push(k);
    names.sort(function (a, b) { return (RC.used[a] || 0) - (RC.used[b] || 0); });
    var limit = cap - (keep && !RC.buf[keep] ? 1 : 0), n = names.length;
    for (i = 0; i < names.length && n > limit; i++) {
      if (playing[names[i]] || names[i] === keep) continue;
      delete RC.buf[names[i]]; n--;
    }
  }
  function recLoad(name, then) {                           // fetch + decode; then(ok)
    if (RC.buf[name]) { RC.used[name] = Date.now(); if (then) then(true); return; }
    if (!recOk(name)) { if (then) then(false); return; }
    if (RC.busy[name] === 'decode') { if (then) (RC.cbs[name] = RC.cbs[name] || []).push(then); return; }
    recFetch(name, function (ok) {
      if (!ok) { if (then) then(false); return; }
      if (RC.buf[name]) { if (then) then(true); return; }
      if (then) (RC.cbs[name] = RC.cbs[name] || []).push(then);
      if (RC.busy[name] === 'decode') return;
      var ab = RC.bytes[name]; if (!ab) { recFail(name, true); return; }
      RC.busy[name] = 'decode';
      recEvict(name);
      var a = AS(), ctx = null, lite = recLite();
      try {
        if (lite) { var OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (OAC) ctx = new OAC(2, 1, 22050); }
      } catch (e) { ctx = null; }
      if (!ctx) ctx = a && a.ctx;
      if (!ctx || !ctx.decodeAudioData) { recFail(name); return; }
      var done = false;
      var okf = function (b) {
        if (done) return; done = true;
        if (!b || !(b.duration > REC[name].ls + REC[name].len)) { recFail(name); return; }
        delete RC.bytes[name];                              // decoded: the compressed copy is no longer needed
        RC.buf[name] = b; RC.used[name] = Date.now(); RC.busy[name] = false;
        recEvict(name);
        var cbs = RC.cbs[name] || []; RC.cbs[name] = [];
        cbs.forEach(function (f) { try { f(true); } catch (e) {} });
      };
      var bad = function () { if (done) return; done = true; recFail(name); };
      try {
        var p = ctx.decodeAudioData(ab.slice(0), okf, bad);  // a copy: decodeAudioData detaches what it is given
        if (p && p.then) p.then(okf, bad);
      } catch (e) { bad(); }
    });
  }
  // the next scenes' files, one at a time (called once the current score is in, so they never share its bandwidth)
  function recPrefetch(name) {
    var list = REC_NEXT[name] || [];
    (function nx(i) { if (i >= list.length) return; var n = list[i]; if (recOk(n) && !RC.buf[n] && !RC.bytes[n] && !RC.busy[n]) recFetch(n, function () { nx(i + 1); }); else nx(i + 1); })(0);
  }
  // a playing recording: src (looping) -> lp (intensity) -> ig (intensity level) -> fg (fades) -> musOut
  function recStart(name, t, fadeIn) {
    var c = S.ctx, R = REC[name], b = RC.buf[name], r = { name: name, rec: true, dead: false, stopAt: 0, I: S.musI, t0: t };
    RC.used[name] = Date.now();
    r.src = c.createBufferSource(); r.src.buffer = b; r.src.loop = true; r.src.loopStart = R.ls; r.src.loopEnd = R.ls + R.len;
    r.lp = c.createBiquadFilter(); r.lp.type = 'lowpass'; r.lp.Q.value = 0.5; r.lp.frequency.value = REC_IL[r.I].f;
    r.ig = c.createGain(); r.ig.gain.value = REC_IL[r.I].g * R.g * REC_GAIN;
    r.fg = c.createGain(); r.fg.gain.value = 0;
    r.src.connect(r.lp); r.lp.connect(r.ig); r.ig.connect(r.fg); r.fg.connect(S.musOut);
    r.faders = [r.fg];
    r.src.start(t, R.ls);
    fadeTrack(r, 1, t, fadeIn);
    S.recs.push(r);
    return r;
  }
  function recKill(r) {
    if (r.dead) return; r.dead = true;
    try { r.src.stop(); } catch (e) {}
    [r.src, r.lp, r.ig, r.fg].forEach(function (n) { try { n.disconnect(); } catch (e) {} });
  }
  function recRetire(r, t, fade) {
    if (r.stopAt && r.stopAt <= t + fade + 0.05) return;
    fadeTrack(r, 0, t, fade); r.stopAt = t + fade + 0.05;
  }
  function anyRetire(x, t, fade) { if (!x) return; if (x.ph) x.dead = true; else if (x.rec) recRetire(x, t, fade); else retire(x, t, fade); }
  function synthStart(name, t, fade) {
    var tr = Track(name, t + 0.05);
    fadeTrack(tr, 1, t + 0.05, S.tracks.length || S.recs.length ? fade * 0.6 : 0.4);
    S.tracks.push(tr);
    return tr;
  }
  // the recording of the current score is decoded (or failed): take over from the wait / the synth stand-in
  function recArrived(name, ok, s0) {
    if (!S || S !== s0 || !ready()) return;
    var cur = S.cur; if (!cur || cur.dead || cur.stopAt || cur.name !== name || cur.rec) return;
    var t = now();
    if (cur.ph) {                                          // still waiting: play the recording (or the synth) as if it had been there
      S.cur = ok ? recStart(name, t + 0.03, cur.fadeIn) : synthStart(name, t, cur.fade);
      wake(); return;
    }
    if (ok && cur.wantRec) { retire(cur, t, 1.5); S.cur = recStart(name, t + 0.03, 1.5); wake(); }
  }
  function recTick(t) {
    var cur = S.cur;
    if (cur && cur.ph && !cur.dead && t > cur.until) { S.cur = synthStart(cur.name, t, cur.fade); S.cur.wantRec = true; }
    // the synth stands in for a recording that failed on the network: look again every 5 s (recOk says when it may be retried)
    if (cur && !cur.ph && !cur.rec && !cur.dead && !cur.stopAt && REC[cur.name] && !RC.buf[cur.name] && !RC.busy[cur.name] && Date.now() > (RC.nextTry || 0)) {
      RC.nextTry = Date.now() + 5000;
      if (recOk(cur.name)) { var nm = cur.name, s0 = S; cur.wantRec = true; recLoad(nm, function (ok) { recArrived(nm, ok, s0); }); }
    }
    for (var i = 0; i < S.recs.length; i++) {
      var r = S.recs[i]; if (r.dead) continue;
      if (r.stopAt && t > r.stopAt) { recKill(r); continue; }
      if (r.I !== S.musI && !r.stopAt) {                  // intensity: a slow glide of the level and the lowpass
        r.I = S.musI; var L = REC_IL[r.I], R = REC[r.name];
        holdAt(r.ig.gain, t); glide(r.ig.gain, L.g * R.g * REC_GAIN, t, 0.6);
        holdAt(r.lp.frequency, t); glide(r.lp.frequency, L.f, t, 0.5);
      }
    }
    S.recs = S.recs.filter(function (x) { return !x.dead; });
  }
  function music(track, opts) {
    if (!ready()) return;
    var name = track && TRACKS[track] ? track : null, t = now(), fade = clamp(opts && opts.fade != null ? opts.fade : 2.2, 0.05, 8);
    if (S.cur && !S.cur.dead && !S.cur.stopAt && S.cur.name === name) return;
    if (!S.cur && !name) return;
    var a = AS(); if (name && a.musicOn && a.stopMusic) a.stopMusic();   // never two scores at once
    var busy = !!(S.cur && !S.cur.ph);
    if (S.cur) anyRetire(S.cur, t, fade);
    S.cur = null;
    if (name) {
      var fadeIn = S.tracks.length || S.recs.length ? fade * 0.6 : 0.4;
      if (recOk(name)) {
        if (RC.dropT) { clearTimeout(RC.dropT); RC.dropT = 0; }
        if (RC.buf[name]) { S.cur = recStart(name, t + 0.05, fadeIn); recPrefetch(name); }
        else {
          var s0 = S;
          S.cur = { name: name, ph: true, dead: false, stopAt: 0, until: t + (busy ? REC_WAIT : REC_WAIT * 0.7), fade: fade, fadeIn: fadeIn };
          recLoad(name, function (ok) { recArrived(name, ok, s0); recPrefetch(name); });
        }
      } else S.cur = synthStart(name, t, fade);
    }
    wake();
  }
  // fetch + decode a score's recording ahead of its scene (resolves true when it is ready, false when it is not available)
  function musicLoad(name) {
    return new Promise(function (res) { if (!recOk(name)) { res(!!RC.buf[name]); return; } recLoad(name, function (ok) { res(!!ok); }); });
  }
  function musicIntensity(n) { pendingI = clamp(Math.round(num(n, 0)), 0, 3); if (S) S.musI = pendingI; }
  function debugInfo() {
    var held = [], loading = [], k, m = { name: null, mode: null, t: 0, loading: loading, held: held, intensity: S ? S.musI : pendingI };
    for (k in RC.buf) held.push(k);
    for (k in RC.busy) if (RC.busy[k]) loading.push(k);
    m.missing = Object.keys(RC.miss).filter(function (x) { return RC.miss[x]; });
    m.bytes = Object.keys(RC.bytes);
    if (S && S.cur && !S.cur.dead) {
      var c = S.cur; m.name = c.name; m.mode = c.ph ? 'wait' : c.rec ? 'rec' : 'synth';
      if (c.rec) { var R = REC[c.name], e = S.ctx.currentTime - c.t0; m.t = e > 0 ? e % R.len : 0; }
      else if (!c.ph) m.t = Math.max(0, S.ctx.currentTime - (c.next - (c.s || 0) * 60 / c.def.bpm / 4));
    }
    m.recsAlive = S ? S.recs.filter(function (x) { return !x.dead; }).length : 0;
    return { music: m };
  }

  /* ================================================================ housekeeping */
  function wake() { if (manual || timer) return; timer = setInterval(tick, 25); }
  function stopTimer() { if (timer) clearInterval(timer); timer = null; }
  function tick() {
    var a = AS();
    if (!S || !a || a.ctx !== S.ctx) { stopTimer(); return; }
    if (!a.live()) return;
    var t = now();
    musicSchedule(t);
    recTick(t);
    sirenSchedule(t);
    ambEvents(t);
    sceneEvents(t);
    bed3Events(t); uwEvents(t); jetTick(t); la4Tick(t);
    for (var k in S.voices) {
      var v = S.voices[k];
      // watchdog: a moving-object voice the game stopped feeding fades out by itself
      if ((k === 'engine' || k === 'skid' || k === 'siren' || k === 'hyper' || ((k === 'heli' || k === 'jet') && !v.held)) && !v.killAt && t - v.seen > 0.35 && t > (v.override || 0)) vrelease(v, t, k === 'heli' || k === 'jet' ? 0.5 : 0.1, k === 'heli' || k === 'jet' ? 3 : 1);
      if (v.killAt && t > v.killAt) vkill(v);
    }
    for (var i = S.reap.length - 1; i >= 0; i--) if (t > S.reap[i].at) { S.reap[i].fn(); S.reap.splice(i, 1); }
    if (S.mfx && !S.tracks.length && !S.mfx.idleAt) S.mfx.idleAt = t + 3;
    if (S.mfx && S.tracks.length) S.mfx.idleAt = 0;
    if (S.mfx && S.mfx.idleAt && t > S.mfx.idleAt) killFX();
    var busy = S.tracks.length || S.recs.length || (S.cur && S.cur.ph) || S.reap.length || S.mfx; for (k in S.voices) { busy = true; break; }
    if (!busy) stopTimer();
  }
  function hardReset() {
    stopTimer();
    if (S && S.recs) S.recs.forEach(recKill);
    S = null; lastSfx = {}; la4Last = {};
  }

  /* ================================================================ public */
  function stopAll() {
    if (!S) return;
    var a = AS(); if (!a || a.ctx !== S.ctx) { hardReset(); return; }
    var t = now();
    for (var k in S.voices) { var v = S.voices[k]; holdAt(v.out.gain, t); glide(v.out.gain, 0, t, 0.05); if (v.road) { holdAt(v.road.gain, t); glide(v.road.gain, 0, t, 0.05); } v.killAt = t + 0.35; v.override = 0; v.seen = t; v.on = false; }
    S.tracks.forEach(function (tr) { retire(tr, t, 0.25); });
    S.recs.forEach(function (r) { recRetire(r, t, 0.25); });
    S.cur = null;
    if (RC.dropT) clearTimeout(RC.dropT); RC.dropT = setTimeout(recDrop, REC_DROP); // the recordings let go of their memory if no score comes back soon
    if (S.mfx) { var f = S.mfx; [f.verbRet, f.dlyRet, f.choRet].forEach(function (g) { glide(g.gain, 0, t, 0.06); }); f.idleAt = t + 0.6; }
    // silence anything already scheduled ahead (stings, pops) and the sfx reverb tail
    var old = S.gen; glide(old.dry.gain, 0, t, 0.03); glide(old.verb.gain, 0, t, 0.03);
    la4Stop(old, t);                        // mission 4: every loop handle ends, the battle bus lets go of the old generation
    S.reap.push({ at: t + 0.4, fn: function () { try { old.dry.disconnect(); old.verb.disconnect(); } catch (e) {} S.pn -= 2; } });
    if (S.sfxVerb) { var r = S.sfxVerb.ret.gain; glide(r, 0, t, 0.06); r.setTargetAtTime(0.5, t + 1.6, 0.05); }
    if (S.echo) { var eo = S.echo.out.gain; glide(eo, 0, t, 0.04); S.echo.fb.gain.setTargetAtTime(0, t, 0.02); eo.setTargetAtTime(0.55, t + 1.6, 0.05); S.echo.fb.gain.setTargetAtTime(0.32, t + 1.6, 0.05); }
    newGen();
    S.step.ph = 0; S.step.last = -1;
    S.musI = pendingI = 0;            // a fresh chapter starts calm
    if (S.uw || S.uwK) uwSet(0, 0.05);      // ...not under water
    if (S.muf || S.mufK) mufSet(0, 0.05);   // ...and not behind a door
    engVoice = null; engCabin = 0;          // the stock engine again
    duck(false);
    wake();
  }
  function duck(on) {
    if (!S) return;
    var a = AS(); if (!a || a.ctx !== S.ctx) return;
    on = !!on; S.duck = on;
    var t = now();
    glide(S.musOut.gain, on ? 0.16 : 1, t, on ? 0.12 : 0.35);
    glide(S.sfxOut.gain, on ? 0.22 : 1, t, on ? 0.1 : 0.3);
    if (S.uw) glide(S.uw.by.gain, on ? 0.22 : 1, t, on ? 0.1 : 0.3);
  }
  // call once when the chapter loads (after AudioSys.init): pre-computes the engine wave and reverb
  // impulse responses so the first engine()/music() call never hitches a frame
  function init() {
    if (!ready()) return false;
    var c = S.ctx;
    if (!S.wEngine) S.wEngine = engineWave(c);
    if (!S.irMus) S.irMus = irBuf(c, 2.0, 1.9, 0.02, 0.5);
    if (!S.irSfx) S.irSfx = irBuf(c, 1.1, 0.95, 0.012, 0.55);
    return true;
  }
  function stats() {
    if (!S) return { ready: false };
    var vs = []; for (var k in S.voices) vs.push(k);
    return { ready: true, persistentNodes: S.pn, oneShotNodes: S.on, voices: vs, track: S.cur && !S.cur.dead ? S.cur.name : null, musicMode: S.cur && !S.cur.dead ? (S.cur.ph ? 'wait' : S.cur.rec ? 'rec' : 'synth') : null,
      tracks: S.tracks.map(function (x) { return x.name + (x.stopAt ? '(out)' : ''); }), intensity: S.musI, ducked: S.duck, muffle: S.mufK || 0, timer: !!timer, refused: S.refused || 0, engineVoice: engVoice || 'flat12', underwater: S.uwK || 0 };
  }

  return {
    __isHAudio: true,
    init: init,
    engine: engine,
    skid: skid,
    siren: siren,
    ambience: ambience,
    bedOff: bedOff,
    footsteps: footsteps,
    step: step,
    sfx: sfx,
    music: music,
    musicIntensity: musicIntensity,
    musicLoad: musicLoad,
    debug: debugInfo,
    stopAll: stopAll,
    duck: duck,
    stats: stats,
    muffle: muffle,
    // mission 3 (GEFEN)
    engineVoice: engineVoice,
    heli: heli,
    underwater: underwater,
    jet: jet,
    // mission 4 (LOS ANGELES)
    loop: loop,
    loopNames: LOOPN,
    tracks: ['drive', 'stealth', 'free', 'village', 'rift', 'battle', 'triumph', 'lounge', 'creep', 'golden', 'party', 'villa', 'flight',
      'la_day', 'la_deal', 'la_fight', 'la_chase', 'la_air', 'la_war', 'la_orchid', 'la_heist', 'la_dawn',
      'st_drive', 'st_chase', 'st_fight', 'st_club', 'st_race', 'st_tense', 'il_home', 'il_club', 'il_chase', 'il_drive'],
    sfxNames: Object.keys(GAP).concat(['alarm', 'alarmStop', 'alarmHouse', 'underwater', 'heliLoop', 'heliStop']).filter(function (n, i, arr) { return arr.indexOf(n) === i; }),
    // test hooks: drive housekeeping by hand (OfflineAudioContext renders)
    _test: { manual: function (on) { manual = !!on; if (manual) stopTimer(); }, tick: tick, reset: hardReset,
      rec: function (off) { if (off !== undefined) RC.off = !!off; return RC; },
      attr: function () { if (!S) return null; if (!S.byName) S.byName = {}; return S.byName; }, la4: la4Info }
  };
})();
