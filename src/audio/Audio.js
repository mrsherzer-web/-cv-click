/**
 * Audio — the whole soundscape of the game, synthesised at runtime with the Web Audio API.
 * There are no sample files: every sound is built from oscillators, filtered white noise and
 * gain envelopes.
 *
 * Bus routing (built once in init()):
 *
 *   music ───┐
 *   sfx ─────┼─► master ─► compressor ─► speakers
 *   amb ─────┤
 *   revSend ─► reverb (convolver) ─┘
 *
 * Layers:
 *   - ambience loops (wind / dread drone / "frozen time" chord / crickets / fire crackle / heartbeat),
 *     mixed per mode by setMode() and driven every frame by update();
 *   - one-shot effects built on the two primitives tone() (enveloped oscillator) and burst()
 *     (enveloped, filtered noise);
 *   - positional HRTF sources: the monster's voice, the Vespa engine and the party loudspeaker;
 *   - two step sequencers: the prologue party track (darbuka + bass + Hijaz lead) and the
 *     score (menu / chase / dawn pad with plucked melody and an optional pulse).
 *
 * Units: times are seconds on the AudioContext clock (`this.now`), frequencies are Hz, gains are
 * linear. Positions handed to panners and to the listener are world-space metres.
 */

// Semitone offsets of the Hijaz (Phrygian dominant) scale, used by the party lead.
const HIJAZ = [0, 1, 4, 5, 7, 8, 10, 12];

export class Audio {
  constructor(settings) {
    this.settings = settings;
    this.ctx = null;
    this.ready = false;
    // Gain nodes of the always-running ambience layers, keyed by name (wind, drone, frozen, crackle).
    this.loops = {};
    this.time = 0;
  }

  // ---------------------------------------------------------------------------------------------
  // Lifecycle and buses
  // ---------------------------------------------------------------------------------------------

  /**
   * Creates the AudioContext and the bus graph. Browsers only allow this from a user gesture, so
   * the game calls it from the boot-screen click. Calling it again just resumes the context.
   */
  init() {
    if (this.ctx) {
      this.ctx.resume?.();
      return;
    }
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      return;
    }
    const ctx = (this.ctx = new AudioContextClass());
    this.master = ctx.createGain();
    // Gentle limiter on the master so stacked effects (explosion + scream + music) do not clip.
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.knee.value = 12;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.004;
    compressor.release.value = 0.2;
    this.master.connect(compressor).connect(ctx.destination);
    this.music = ctx.createGain();
    this.music.connect(this.master);
    this.sfx = ctx.createGain();
    this.sfx.connect(this.master);
    this.amb = ctx.createGain();
    this.amb.connect(this.master);
    // Shared reverb: a 2.6 s synthetic impulse response fed through the revSend bus.
    this.reverb = ctx.createConvolver();
    this.reverb.buffer = this.impulse(2.6, 2.2);
    this.revSend = ctx.createGain();
    this.revSend.gain.value = 0.35;
    this.revSend.connect(this.reverb).connect(this.master);
    // Two seconds of white noise shared by every noise-based sound.
    this.noiseBuf = this.makeNoise(2);
    this.applyVolumes();
    this.settings.onChange((key) => {
      if (['master', 'music', 'sfx'].includes(key)) {
        this.applyVolumes();
      }
    });
    this.ready = true;
    this.startAmbience();
  }

  /** Copies the volume settings onto the buses. Ambience follows the sfx slider (slightly quieter). */
  applyVolumes() {
    if (!this.ctx) {
      return;
    }
    const settings = this.settings;
    this.master.gain.value = settings.get('master');
    this.music.gain.value = settings.get('music') * 0.8;
    this.sfx.gain.value = settings.get('sfx');
    this.amb.gain.value = settings.get('sfx') * 0.9;
  }

  // ---------------------------------------------------------------------------------------------
  // Building blocks
  // ---------------------------------------------------------------------------------------------

  /** Mono buffer of uniform white noise in [-1, 1). */
  makeNoise(seconds) {
    const ctx = this.ctx;
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      samples[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  /**
   * Stereo reverb impulse response: white noise shaped by (1 - t)^decay, t = 0..1 over the buffer.
   * A larger `decay` exponent gives a tail that dies away faster.
   */
  impulse(seconds, decay) {
    const ctx = this.ctx;
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const samples = buffer.getChannelData(channel);
      for (let i = 0; i < length; i++) {
        samples[i] = (Math.random() * 2 - 1) * (1 - i / length) ** decay;
      }
    }
    return buffer;
  }

  /** New (not yet started) source playing the shared noise buffer. */
  noise(loop = true) {
    const source = this.ctx.createBufferSource();
    source.buffer = this.noiseBuf;
    source.loop = loop;
    source.loopStart = Math.random();
    return source;
  }

  /**
   * Attack/decay envelope on a GainNode: silence -> `peak` over `attack` seconds -> `endLevel` over
   * `decay` seconds. Exponential ramps cannot reach zero, hence the tiny floor values.
   */
  env(gainNode, startTime, attack, peak, decay, endLevel = 0) {
    gainNode.gain.cancelScheduledValues(startTime);
    gainNode.gain.setValueAtTime(0.0001, startTime);
    gainNode.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), startTime + attack);
    gainNode.gain.exponentialRampToValueAtTime(Math.max(endLevel, 0.0001), startTime + attack + decay);
  }

  /** Current time on the audio clock, in seconds. */
  get now() {
    return this.ctx.currentTime;
  }

  // ---------------------------------------------------------------------------------------------
  // Ambience
  // ---------------------------------------------------------------------------------------------

  /**
   * Starts the continuous ambience layers. They all run forever and start silent; setMode() fades
   * their gain nodes (stored in this.loops) up and down.
   */
  startAmbience() {
    const ctx = this.ctx;

    // Wind: band-passed noise whose centre frequency (420 Hz) is swept +-180 Hz by a slow LFO.
    const windNoise = this.noise();
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 420;
    windFilter.Q.value = 0.6;
    const windGain = ctx.createGain();
    windGain.gain.value = 0;
    const windLfo = ctx.createOscillator();
    windLfo.frequency.value = 0.08;
    const windLfoDepth = ctx.createGain();
    windLfoDepth.gain.value = 180;
    windLfo.connect(windLfoDepth).connect(windFilter.frequency);
    windNoise.connect(windFilter).connect(windGain).connect(this.amb);
    windNoise.start();
    windLfo.start();
    this.loops.wind = windGain;

    // Dread drone (present era): low E sawtooths, two of them 0.5 Hz apart so they beat, plus the
    // fifth above, through a resonant low-pass that slowly opens and closes.
    const droneGain = ctx.createGain();
    droneGain.gain.value = 0;
    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 180;
    droneFilter.Q.value = 4;
    for (const freq of [41.2, 41.7, 61.8]) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = freq;
      osc.connect(droneFilter);
      osc.start();
    }
    const droneLfo = ctx.createOscillator();
    droneLfo.frequency.value = 0.05;
    const droneLfoDepth = ctx.createGain();
    droneLfoDepth.gain.value = 90;
    droneLfo.connect(droneLfoDepth).connect(droneFilter.frequency);
    droneLfo.start();
    droneFilter.connect(droneGain).connect(this.amb);
    this.loops.drone = droneGain;

    // "Frozen time" pad (past era): a glassy A-major stack of sine partials with a slow tremolo
    // and a little high hiss, also sent to the reverb.
    const frozenGain = ctx.createGain();
    frozenGain.gain.value = 0;
    const frozenMix = ctx.createGain();
    frozenMix.gain.value = 0.7;
    const tremoloLfo = ctx.createOscillator();
    tremoloLfo.frequency.value = 0.35;
    const tremoloDepth = ctx.createGain();
    tremoloDepth.gain.value = 0.3;
    tremoloLfo.connect(tremoloDepth).connect(frozenMix.gain);
    tremoloLfo.start();
    // [frequency, level] of each partial.
    for (const [freq, level] of [
      [220, 0.25],
      [329.6, 0.18],
      [440.6, 0.14],
      [554.4, 0.1],
      [880.8, 0.05],
      [1319, 0.03],
    ]) {
      const partial = ctx.createOscillator();
      partial.type = 'sine';
      partial.frequency.value = freq;
      const partialGain = ctx.createGain();
      partialGain.gain.value = level;
      partial.connect(partialGain).connect(frozenMix);
      partial.start();
    }
    const hissNoise = this.noise();
    const hissFilter = ctx.createBiquadFilter();
    hissFilter.type = 'highpass';
    hissFilter.frequency.value = 7000;
    const hissGain = ctx.createGain();
    hissGain.gain.value = 0.05;
    hissNoise.connect(hissFilter).connect(hissGain).connect(frozenMix);
    hissNoise.start();
    frozenMix.connect(frozenGain);
    frozenGain.connect(this.amb);
    frozenGain.connect(this.revSend);
    this.loops.frozen = frozenGain;

    // Bus reserved for fire crackle. Nothing feeds it: crack() plays straight into the amb bus.
    const crackleGain = ctx.createGain();
    crackleGain.gain.value = 0;
    crackleGain.connect(this.amb);
    this.loops.crackle = crackleGain;

    // Schedulers for the event-based layers; `next` is the audio time of the next event.
    this.heart = { level: 0, next: 0 };
    this.crickets = { level: 0, next: 0 };
    this.mode = 'menu';
  }

  /**
   * Selects the ambience mix. Modes: 'menu', 'prologue' (party night, crickets), 'present'
   * (wind + drone around the burnt house), 'past' (frozen pad only) and 'dawn' (ending: light wind,
   * a few crickets). Leaving 'prologue' also fades the party music out.
   */
  setMode(mode) {
    this.mode = mode;
    if (!this.ready) {
      return;
    }
    const now = this.now;
    const loops = this.loops;
    const fadeTo = (gainNode, target, timeConstant = 0.8) => gainNode.gain.setTargetAtTime(target, now, timeConstant);
    fadeTo(loops.wind, mode === 'present' ? 0.28 : mode === 'past' ? 0 : mode === 'dawn' ? 0.12 : 0.1);
    fadeTo(loops.drone, mode === 'present' ? 0.07 : 0, 1.5);
    fadeTo(loops.frozen, mode === 'past' ? 0.16 : 0, 0.3);
    this.crickets.level = mode === 'prologue' ? 1 : mode === 'menu' ? 0.4 : mode === 'dawn' ? 0.3 : 0;
    if (mode !== 'prologue' && this.party) {
      this.party.gain.gain.setTargetAtTime(0, now, 0.3);
    }
  }

  /**
   * Per-frame update.
   * @param dt      frame time in seconds
   * @param pose    listener pose: { position, forward } world-space vectors (the camera)
   * @param levels  { fear: 0..1 drives the heartbeat, fire: 0..1 nearness to the burning house }
   */
  update(dt, pose, levels = {}) {
    if (!this.ready) {
      return;
    }
    const ctx = this.ctx;
    const now = this.now;
    this.time += dt;

    // Move the 3D listener with the camera (Y is up). Older browsers only have the setter methods.
    const listener = ctx.listener;
    const pos = pose.position;
    const forward = pose.forward;
    if (listener.positionX) {
      listener.positionX.setTargetAtTime(pos.x, now, 0.02);
      listener.positionY.setTargetAtTime(pos.y, now, 0.02);
      listener.positionZ.setTargetAtTime(pos.z, now, 0.02);
      listener.forwardX.setTargetAtTime(forward.x, now, 0.02);
      listener.forwardY.setTargetAtTime(forward.y, now, 0.02);
      listener.forwardZ.setTargetAtTime(forward.z, now, 0.02);
      listener.upX.value = 0;
      listener.upY.value = 1;
      listener.upZ.value = 0;
    } else {
      listener.setPosition(pos.x, pos.y, pos.z);
      listener.setOrientation(forward.x, forward.y, forward.z, 0, 1, 0);
    }

    // Crickets: one chirp every 0.08-0.58 s while the mode has any cricket level.
    const crickets = this.crickets;
    if (crickets.level > 0 && now > crickets.next) {
      crickets.next = now + 0.08 + Math.random() * 0.5;
      this.chirp(crickets.level);
    }

    // Fire crackle: random grains, on average 40 * fire per second.
    const fire = levels.fire ?? 0;
    if (fire > 0.02 && Math.random() < fire * dt * 40) {
      this.crack(fire);
    }

    // Heartbeat: 70 BPM at no fear rising to 160 BPM at full fear; silent below fear 0.15.
    const heart = this.heart;
    if (levels.fear > 0.15 && now > heart.next) {
      heart.next = now + 60 / (70 + levels.fear * 90);
      this.heartbeat(Math.min(1, levels.fear));
    }

    if (this.party) {
      this.scheduleParty();
    }
  }

  /** One cricket chirp: a 4.2-5.1 kHz sine with a 28-40 Hz trill, 0.1-0.2 s long, random stereo side. */
  chirp(level) {
    const ctx = this.ctx;
    const now = this.now;
    const carrier = ctx.createOscillator();
    carrier.type = 'sine';
    carrier.frequency.value = 4200 + Math.random() * 900;
    const trill = ctx.createOscillator();
    trill.frequency.value = 28 + Math.random() * 12;
    const trillDepth = ctx.createGain();
    trillDepth.gain.value = 0.5;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    const stereoPan = ctx.createStereoPanner();
    stereoPan.pan.value = Math.random() * 2 - 1;
    // The trill oscillator is summed into the gain parameter on top of the envelope below.
    trill.connect(trillDepth).connect(gain.gain);
    carrier.connect(gain).connect(stereoPan).connect(this.amb);
    const duration = (2 + Math.floor(Math.random() * 3)) * 0.05;
    const peak = level * 0.012 * (0.4 + Math.random() * 0.6);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.01);
    gain.gain.setValueAtTime(peak, now + duration);
    gain.gain.linearRampToValueAtTime(0, now + duration + 0.02);
    carrier.start(now);
    trill.start(now);
    carrier.stop(now + duration + 0.05);
    trill.stop(now + duration + 0.05);
  }

  /** One fire-crackle grain: a 30-80 ms high-passed noise tick of random loudness. */
  crack(fire) {
    const ctx = this.ctx;
    const now = this.now;
    const source = this.noise(false);
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1500 + Math.random() * 3000;
    const gain = ctx.createGain();
    source.connect(filter).connect(gain).connect(this.amb);
    this.env(gain, now, 0.002, fire * 0.15 * Math.random(), 0.03 + Math.random() * 0.05);
    source.start(now, Math.random());
    source.stop(now + 0.12);
  }

  /** "Lub-dub": two sine thumps falling 62 -> 38 Hz, 0.18 s apart, the second one softer. */
  heartbeat(intensity) {
    const ctx = this.ctx;
    const now = this.now;
    // [time offset in seconds, relative loudness] of each thump.
    for (const [offset, accent] of [
      [0, 1],
      [0.18, 0.7],
    ]) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(62, now + offset);
      osc.frequency.exponentialRampToValueAtTime(38, now + offset + 0.12);
      const gain = ctx.createGain();
      osc.connect(gain).connect(this.sfx);
      this.env(gain, now + offset, 0.01, intensity * 0.5 * accent, 0.16);
      osc.start(now + offset);
      osc.stop(now + offset + 0.25);
    }
  }

  // ---------------------------------------------------------------------------------------------
  // One-shot primitives
  // ---------------------------------------------------------------------------------------------

  /**
   * Plays an enveloped oscillator note right now.
   * @param freq      start frequency in Hz
   * @param duration  decay time in seconds (after the attack)
   * Options: type - oscillator waveform; vol - peak gain; attack - seconds; dest - output node
   * (default: sfx bus); slide - frequency in Hz to glide to by the end of the note;
   * rev - extra send level into the reverb.
   */
  tone(freq, duration, { type = 'sine', vol = 0.2, attack = 0.005, dest = null, slide = null, rev = 0 } = {}) {
    if (!this.ready) {
      return;
    }
    const ctx = this.ctx;
    const now = this.now;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slide) {
      osc.frequency.exponentialRampToValueAtTime(slide, now + duration);
    }
    const gain = ctx.createGain();
    osc.connect(gain).connect(dest || this.sfx);
    if (rev) {
      const send = ctx.createGain();
      send.gain.value = rev;
      gain.connect(send).connect(this.revSend);
    }
    this.env(gain, now, attack, vol, duration);
    osc.start(now);
    osc.stop(now + attack + duration + 0.05);
  }

  /**
   * Plays an enveloped burst of filtered noise.
   * @param duration  decay time in seconds (after the attack)
   * Options: freq / q / type - biquad filter settings; vol - peak gain; attack - seconds;
   * dest - output node (default: sfx bus); rev - reverb send level; delay - seconds from now.
   */
  burst(duration, { freq = 1000, q = 1, type = 'bandpass', vol = 0.3, attack = 0.002, dest = null, rev = 0, delay = 0 } = {}) {
    if (!this.ready) {
      return;
    }
    const ctx = this.ctx;
    const startTime = this.now + delay;
    const source = this.noise(false);
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    const gain = ctx.createGain();
    source
      .connect(filter)
      .connect(gain)
      .connect(dest || this.sfx);
    if (rev) {
      const send = ctx.createGain();
      send.gain.value = rev;
      gain.connect(send).connect(this.revSend);
    }
    this.env(gain, startTime, attack, vol, duration);
    source.start(startTime, Math.random() * 1.5);
    source.stop(startTime + attack + duration + 0.05);
  }

  // ---------------------------------------------------------------------------------------------
  // Player, camcorder and UI sounds
  // ---------------------------------------------------------------------------------------------

  /**
   * One footstep.
   * @param surface  ground type under the player ('gravel', 'grass', 'dry', 'wood', 'stone'; anything
   *                 else, e.g. asphalt, uses the default thud)
   * @param effort   how hard the foot lands: 0.25 crouching, 0.55 walking, 1 sprinting
   */
  footstep(surface, effort = 0.55) {
    const vol = 0.08 + effort * 0.22;
    switch (surface) {
      case 'gravel':
        // A few quick crunch grains.
        for (let i = 0; i < 4; i++) {
          this.burst(0.03, { freq: 2500 + Math.random() * 2500, q: 2, vol: vol * 0.6, delay: i * 0.012 });
        }
        break;
      case 'grass':
      case 'dry':
        this.burst(0.09, { freq: 1800, q: 0.6, vol: vol * 0.7, type: 'bandpass' });
        this.burst(0.05, { freq: 5000, type: 'highpass', vol: vol * 0.25 });
        break;
      case 'wood':
        this.tone(140, 0.08, { vol: vol * 1.2 });
        this.burst(0.04, { freq: 900, q: 3, vol: vol * 0.6 });
        break;
      case 'stone':
        this.burst(0.04, { freq: 2200, q: 3, vol: vol * 0.8 });
        this.tone(95, 0.05, { vol: vol * 0.6 });
        break;
      default:
        this.burst(0.05, { freq: 1400, q: 1.6, vol });
        this.tone(80, 0.06, { vol: vol * 0.7 });
    }
  }

  /** Metallic ladder rung. */
  ladderStep() {
    this.tone(520 + Math.random() * 80, 0.12, { type: 'triangle', vol: 0.06 });
    this.burst(0.03, { freq: 3000, q: 4, vol: 0.05 });
  }

  jump() {
    this.burst(0.08, { freq: 800, q: 0.7, vol: 0.08 });
  }

  /** Landing thud; `impactSpeed` is the downward speed in m/s at touchdown. */
  land(impactSpeed) {
    this.tone(70, 0.15, { vol: Math.min(0.5, impactSpeed * 0.04) });
    this.burst(0.1, { freq: 600, q: 0.5, vol: Math.min(0.3, impactSpeed * 0.025) });
  }

  /** Mechanical switch click (flashlight, camera button); `strength` scales the loudness. */
  click(strength = 1) {
    this.burst(0.015, { freq: 3500, q: 5, vol: strength * 0.12 });
    this.tone(1800, 0.02, { vol: strength * 0.04 });
  }

  uiClick() {
    this.tone(900, 0.04, { type: 'triangle', vol: 0.05 });
  }

  /** Dialogue text blip; each speaker id has their own voice pitch (Hz). */
  blip(speaker) {
    const pitch =
      {
        gal: 210,
        omer: 180,
        yoav: 230,
        dolev: 260,
        yiftach: 240,
      }[speaker] || 300;
    this.tone(pitch * (0.95 + Math.random() * 0.1), 0.03, { type: 'triangle', vol: 0.025 });
  }

  /** Camera shutter: two clicks and the rising whine of the flash recharging. */
  shutter() {
    this.burst(0.02, { freq: 4000, q: 2, vol: 0.25 });
    this.burst(0.05, { freq: 2000, q: 1, vol: 0.12, delay: 0.06 });
    this.tone(2600, 0.25, { vol: 0.04, slide: 7000, attack: 0.01 });
  }

  /** Night-vision toggle: a whine that rises when switching on and falls when switching off. */
  nv(on) {
    this.tone(on ? 6000 : 9000, 0.25, { vol: 0.035, slide: on ? 11000 : 3000 });
    this.burst(0.2, { freq: 8000, type: 'highpass', vol: 0.03 });
  }

  /** Incoming phone-message notification: two rising notes. */
  ping() {
    this.tone(1318, 0.12, { vol: 0.09 });
    setTimeout(() => this.tone(1760, 0.18, { vol: 0.08 }), 110);
  }

  /** New-objective chime: an open fifth with reverb. */
  objective() {
    this.tone(523, 0.6, { vol: 0.05, rev: 0.6 });
    this.tone(784, 0.8, { vol: 0.04, rev: 0.6 });
  }

  /**
   * Item pickup jingle. 'ember' is the big story pickup (rising arpeggio over a low note), 'oil' is
   * four descending glugs, anything else a short two-note blip.
   */
  pickup(kind = 'item') {
    if (kind === 'ember') {
      [880, 1174, 1568, 2093].forEach((freq, index) => setTimeout(() => this.tone(freq, 0.9, { vol: 0.06, rev: 0.9, type: 'triangle' }), index * 70));
      this.tone(110, 1.2, { vol: 0.12, rev: 0.6 });
    } else if (kind === 'oil') {
      for (let i = 0; i < 4; i++) {
        setTimeout(() => this.tone(300 - i * 30, 0.1, { vol: 0.08, slide: 180 }), i * 90);
      }
    } else {
      this.tone(1200, 0.08, { vol: 0.06 });
      setTimeout(() => this.tone(1600, 0.1, { vol: 0.06 }), 80);
    }
  }

  // ---------------------------------------------------------------------------------------------
  // Story effects
  // ---------------------------------------------------------------------------------------------

  /**
   * Time-shift whoosh (about 1.4 s). `toPast` is true when jumping from the present into the past:
   * the noise sweep and the tail note go up; on the way back they go down.
   */
  timeShift(toPast) {
    if (!this.ready) {
      return;
    }
    const ctx = this.ctx;
    const now = this.now;
    const source = this.noise(false);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 3;
    filter.frequency.setValueAtTime(toPast ? 200 : 3000, now);
    filter.frequency.exponentialRampToValueAtTime(toPast ? 4000 : 150, now + 0.9);
    const gain = ctx.createGain();
    source.connect(filter).connect(gain).connect(this.sfx);
    const send = ctx.createGain();
    send.gain.value = 0.8;
    gain.connect(send).connect(this.revSend);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.5, now + 0.8);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.3);
    source.start(now);
    source.stop(now + 1.4);
    // Sub-bass swell under the sweep, then a reverberant note once the new era is visible.
    this.tone(toPast ? 55 : 80, 1.4, { vol: 0.35, slide: toPast ? 30 : 160, attack: 0.6 });
    setTimeout(() => this.tone(toPast ? 1760 : 220, 1.2, { vol: 0.08, rev: 1, type: 'sine' }), 700);
  }

  /** Explosion: sub boom, long low rumble, bright crack and a scatter of debris ticks over two seconds. */
  explosion() {
    if (this.ready) {
      this.tone(60, 3.5, { vol: 0.9, slide: 22, attack: 0.005 });
      this.burst(2.5, { freq: 400, q: 0.3, type: 'lowpass', vol: 0.9, rev: 0.7 });
      this.burst(0.6, { freq: 3000, type: 'highpass', vol: 0.5 });
      for (let i = 0; i < 12; i++) {
        this.burst(0.05, { freq: 2000 + Math.random() * 4000, q: 2, vol: 0.2, delay: 0.3 + Math.random() * 2 });
      }
    }
  }

  /**
   * Monster scream (about 1.5 s): four inharmonic sawtooths that swoop up by 60% and then sag,
   * each with a fast, very deep vibrato, through a 1.2 kHz band-pass, plus a breath of noise.
   */
  scream() {
    if (!this.ready) {
      return;
    }
    const ctx = this.ctx;
    const now = this.now;
    const out = ctx.createGain();
    out.connect(this.sfx);
    const send = ctx.createGain();
    send.gain.value = 0.6;
    out.connect(send).connect(this.revSend);
    for (const freq of [420, 437, 611, 893]) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.linearRampToValueAtTime(freq * 1.6, now + 0.25);
      osc.frequency.linearRampToValueAtTime(freq * 0.7, now + 1.4);
      // 37-57 Hz frequency modulation of +-30%: the rasp in the voice.
      const vibrato = ctx.createOscillator();
      vibrato.frequency.value = 37 + Math.random() * 20;
      const vibratoDepth = ctx.createGain();
      vibratoDepth.gain.value = freq * 0.3;
      vibrato.connect(vibratoDepth).connect(osc.frequency);
      const formant = ctx.createBiquadFilter();
      formant.type = 'bandpass';
      formant.frequency.value = 1200;
      formant.Q.value = 1.5;
      osc.connect(formant).connect(out);
      osc.start(now);
      vibrato.start(now);
      osc.stop(now + 1.6);
      vibrato.stop(now + 1.6);
    }
    out.gain.setValueAtTime(0.0001, now);
    out.gain.exponentialRampToValueAtTime(0.5, now + 0.04);
    out.gain.exponentialRampToValueAtTime(0.0001, now + 1.5);
    this.burst(1.2, { freq: 2500, q: 0.4, vol: 0.5 });
  }

  /** Scare stinger: two sawtooths a semitone apart plus a bright reverberant noise wash. */
  stinger() {
    this.tone(98, 1.6, { type: 'sawtooth', vol: 0.12, rev: 0.8, attack: 0.01 });
    this.tone(103.8, 1.6, { type: 'sawtooth', vol: 0.12, rev: 0.8, attack: 0.01 });
    this.burst(0.8, { freq: 6000, q: 2, vol: 0.12, rev: 1 });
  }

  /** Camcorder glitch: six narrow noise ticks at random pitches, 40 ms apart. */
  glitch() {
    for (let i = 0; i < 6; i++) {
      this.burst(0.03, { freq: 500 + Math.random() * 6000, q: 6, vol: 0.12, delay: i * 0.04 });
    }
  }

  /**
   * Unintelligible whisper, 0.6-1.4 s long: noise through three vowel-like formant filters with a
   * stuttering gain that suggests syllables. `pan` is the stereo position, -1 (left) .. 1 (right).
   */
  whisper(pan = 0) {
    if (!this.ready) {
      return;
    }
    const ctx = this.ctx;
    const now = this.now;
    const source = this.noise(false);
    const stereoPan = ctx.createStereoPanner();
    stereoPan.pan.value = pan;
    const gain = ctx.createGain();
    // [centre frequency in Hz, Q] of each formant; the frequency is randomised by +-10%.
    for (const [freq, q] of [
      [700, 8],
      [1150, 9],
      [2600, 10],
    ]) {
      const formant = ctx.createBiquadFilter();
      formant.type = 'bandpass';
      formant.frequency.value = freq * (0.9 + Math.random() * 0.2);
      formant.Q.value = q;
      source.connect(formant).connect(gain);
    }
    gain.connect(stereoPan).connect(this.sfx);
    const send = ctx.createGain();
    send.gain.value = 0.7;
    stereoPan.connect(send).connect(this.revSend);
    const duration = 0.6 + Math.random() * 0.8;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.18, now + 0.15);
    // Five abrupt level steps spread over the whisper.
    for (let i = 0; i < 5; i++) {
      gain.gain.setValueAtTime(0.06 + Math.random() * 0.15, now + 0.15 + (i * duration) / 5);
    }
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration + 0.2);
    source.start(now, Math.random());
    source.stop(now + duration + 0.3);
  }

  // ---------------------------------------------------------------------------------------------
  // Positional (3D) sources
  // ---------------------------------------------------------------------------------------------

  /**
   * HRTF panner at a world position with inverse-distance attenuation: full level within
   * `refDistance` metres, no further attenuation beyond `maxDistance`.
   */
  panner(x, y, z, refDistance = 4, rolloff = 1.2, maxDistance = 120) {
    const pannerNode = this.ctx.createPanner();
    pannerNode.panningModel = 'HRTF';
    pannerNode.distanceModel = 'inverse';
    pannerNode.refDistance = refDistance;
    pannerNode.rolloffFactor = rolloff;
    pannerNode.maxDistance = maxDistance;
    this.setPannerPos(pannerNode, x, y, z);
    return pannerNode;
  }

  /** Moves a panner (world coordinates); falls back to setPosition() on older browsers. */
  setPannerPos(pannerNode, x, y, z) {
    if (pannerNode.positionX) {
      pannerNode.positionX.value = x;
      pannerNode.positionY.value = y;
      pannerNode.positionZ.value = z;
    } else {
      pannerNode.setPosition(x, y, z);
    }
  }

  /**
   * Continuous monster voice: slow wheezing breath (band-passed noise swelling at 0.4 Hz) over a
   * low sawtooth growl. Starts silent. Returns the nodes the monster drives every frame:
   * `pan` (position), `gain` (loudness) and `osc` (growl pitch); null before init().
   */
  monsterVoice() {
    if (!this.ready) {
      return null;
    }
    const ctx = this.ctx;
    const pan = this.panner(0, 0, 0, 3, 1.6, 90);
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.connect(pan).connect(this.sfx);
    const breathNoise = this.noise();
    const breathFilter = ctx.createBiquadFilter();
    breathFilter.type = 'bandpass';
    breathFilter.frequency.value = 300;
    breathFilter.Q.value = 2;
    const breathLfo = ctx.createOscillator();
    breathLfo.frequency.value = 0.4;
    const breathLfoDepth = ctx.createGain();
    breathLfoDepth.gain.value = 0.25;
    const breathGain = ctx.createGain();
    breathGain.gain.value = 0.3;
    breathLfo.connect(breathLfoDepth).connect(breathGain.gain);
    breathNoise.connect(breathFilter).connect(breathGain).connect(gain);
    const growl = ctx.createOscillator();
    growl.type = 'sawtooth';
    growl.frequency.value = 48;
    const growlFilter = ctx.createBiquadFilter();
    growlFilter.type = 'lowpass';
    growlFilter.frequency.value = 160;
    const growlGain = ctx.createGain();
    growlGain.gain.value = 0.35;
    growl.connect(growlFilter).connect(growlGain).connect(gain);
    breathNoise.start();
    breathLfo.start();
    growl.start();
    return {
      pan,
      gain,
      osc: growl,
    };
  }

  /**
   * Continuous Vespa engine. A sawtooth at the firing frequency and a square an octave below are
   * distorted by a tanh wave-shaper, then chopped by a square LFO two octaves below (the two-stroke
   * putter) and low-passed. Starts silent. Returns { pan, gain, set(revs, volume) }; null before init().
   */
  engine() {
    if (!this.ready) {
      return null;
    }
    const ctx = this.ctx;
    const pan = this.panner(0, 0, 0, 5, 1, 150);
    const gain = ctx.createGain();
    gain.gain.value = 0;
    const shaper = ctx.createWaveShaper();
    // Soft-clip transfer curve tanh(3x) sampled over x = -1..1.
    const curve = new Float32Array(256);
    for (let i = 0; i < 256; i++) {
      const x = i / 128 - 1;
      curve[i] = Math.tanh(x * 3);
    }
    shaper.curve = curve;
    const oscMain = ctx.createOscillator();
    oscMain.type = 'sawtooth';
    const oscSub = ctx.createOscillator();
    oscSub.type = 'square';
    const chopper = ctx.createOscillator();
    chopper.type = 'square';
    const chopDepth = ctx.createGain();
    chopDepth.gain.value = 0.35;
    const chopGain = ctx.createGain();
    chopGain.gain.value = 0.6;
    chopper.connect(chopDepth).connect(chopGain.gain);
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 1400;
    oscMain.connect(shaper);
    oscSub.connect(shaper);
    shaper.connect(chopGain).connect(lowpass).connect(gain).connect(pan).connect(this.sfx);
    oscMain.start();
    oscSub.start();
    chopper.start();
    return {
      pan,
      gain,
      // revs: 0 (stalled) .. about 1.2 (flat out); volume: target output gain.
      set: (revs, volume) => {
        const now = this.now;
        const baseFreq = 28 + revs * 70;
        oscMain.frequency.setTargetAtTime(baseFreq, now, 0.05);
        oscSub.frequency.setTargetAtTime(baseFreq * 0.5, now, 0.05);
        chopper.frequency.setTargetAtTime(baseFreq * 0.25, now, 0.05);
        lowpass.frequency.setTargetAtTime(700 + revs * 1800, now, 0.05);
        gain.gain.setTargetAtTime(volume, now, 0.1);
      },
    };
  }

  // ---------------------------------------------------------------------------------------------
  // Party music (prologue): a positional loudspeaker playing a sequenced darbuka groove
  // ---------------------------------------------------------------------------------------------

  /**
   * Starts the party track at the loudspeaker's world position. Chain: instruments -> low-pass
   * (`lp`, see partyMuffle) -> gain -> panner -> music bus. Does nothing if a party is already running.
   */
  startParty(x, y, z) {
    if (!this.ready || this.party) {
      return;
    }
    const ctx = this.ctx;
    const pan = this.panner(x, y, z, 6, 0.9, 260);
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 2500;
    const gain = ctx.createGain();
    gain.gain.value = 0.9;
    lowpass.connect(gain).connect(pan).connect(this.music);
    // Sequencer state: `step` counts sixteenth notes, `next` is the audio time of the next step.
    this.party = {
      pan,
      lp: lowpass,
      gain,
      bpm: 104,
      step: 0,
      next: this.now + 0.1,
    };
  }

  /** Fades the party out (near-instantly when `abrupt`) and releases its nodes two seconds later. */
  stopParty(abrupt = false) {
    if (!this.party) {
      return;
    }
    const now = this.now;
    this.party.gain.gain.setTargetAtTime(0, now, abrupt ? 0.02 : 0.4);
    const party = this.party;
    setTimeout(() => {
      try {
        party.pan.disconnect();
      } catch {}
    }, 2000);
    this.party = null;
  }

  /** Dulls the party music (low-pass down to 600 Hz) or opens it up again (2600 Hz). */
  partyMuffle(muffled) {
    if (this.party) {
      this.party.lp.frequency.setTargetAtTime(muffled ? 600 : 2600, this.now, 0.2);
    }
  }

  /**
   * Look-ahead sequencer, called every frame from update(): schedules every sixteenth-note step
   * that starts within the next 0.2 s. The pattern is two bars (32 steps) long.
   */
  scheduleParty() {
    const party = this.party;
    // (bare property read, no effect)
    this.ctx;
    const stepDur = 60 / party.bpm / 4;
    while (party.next < this.now + 0.2) {
      const step = party.step % 32;
      const time = party.next;
      // Darbuka, one bar of sixteenths: D = dum (low), t = tek (bright), k = ka (brighter, softer).
      const hit = ['D', '', 't', '', 't', '', 'D', '', 'D', '', 't', '', 'k', 't', 't', ''][step % 16];
      if (hit === 'D') {
        this.drum(time, 85, 0.7, 0.18, party.lp);
      }
      if (hit === 't') {
        this.drum(time, 0, 0.35, 0.05, party.lp, 3200);
      }
      if (hit === 'k') {
        this.drum(time, 0, 0.25, 0.04, party.lp, 5200);
      }
      // Kick on every half bar.
      if (step % 8 == 0) {
        this.drum(time, 52, 0.9, 0.28, party.lp);
      }
      // Bass on every beat: semitone offsets above D2 (73.4 Hz), one per beat of the two bars.
      if (step % 4 == 0) {
        this.synth(time, 2 ** ([0, 0, 5, 7, 8, 7, 5, 4][(step / 4) % 8] / 12) * 73.4, stepDur * 3.5, 'sawtooth', 0.16, 500, party.lp);
      }
      // Lead: ten syncopated notes per phrase, given as Hijaz scale degrees above D4 (293.7 Hz).
      if ([0, 3, 6, 10, 12, 16, 19, 22, 24, 28].includes(step)) {
        const degree = [4, 3, 1, 0, 1, 4, 5, 4, 3, 1][[0, 3, 6, 10, 12, 16, 19, 22, 24, 28].indexOf(step)];
        this.synth(time, 2 ** (HIJAZ[degree] / 12) * 293.7, stepDur * 2.2, 'square', 0.05, 2200, party.lp);
      }
      party.step++;
      party.next += stepDur;
    }
  }

  /**
   * Schedules a drum hit at audio time `time` into `dest`. Two optional layers share `vol` and
   * `decay` (seconds): a sine thump that drops from 2 * freq to `freq` (skipped when freq is 0) and
   * a band-passed noise snap centred on `noiseFreq` (skipped when 0).
   */
  drum(time, freq, vol, decay, dest, noiseFreq = 0) {
    const ctx = this.ctx;
    if (freq) {
      const osc = ctx.createOscillator();
      osc.frequency.setValueAtTime(freq * 2, time);
      osc.frequency.exponentialRampToValueAtTime(freq, time + 0.05);
      const gain = ctx.createGain();
      osc.connect(gain).connect(dest);
      gain.gain.setValueAtTime(vol, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + decay);
      osc.start(time);
      osc.stop(time + decay + 0.02);
    }
    if (noiseFreq) {
      const source = this.noise(false);
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = noiseFreq;
      filter.Q.value = 2;
      const gain = ctx.createGain();
      source.connect(filter).connect(gain).connect(dest);
      gain.gain.setValueAtTime(vol, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + decay);
      source.start(time, Math.random());
      source.stop(time + decay + 0.02);
    }
  }

  /** Schedules a synth note at `time`: oscillator of `type` -> low-pass at `cutoff` Hz -> `dest`. */
  synth(time, freq, duration, type, vol, cutoff, dest) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const gain = ctx.createGain();
    osc.connect(filter).connect(gain).connect(dest);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(vol, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    osc.start(time);
    osc.stop(time + duration + 0.05);
  }

  // ---------------------------------------------------------------------------------------------
  // Score: sustained pad + plucked melody (+ pulse during chases)
  // ---------------------------------------------------------------------------------------------

  /**
   * Starts the score, replacing any that is playing. `kind`: 'menu' (dark D-minor pad with a slow
   * melody), 'chase' (same pad, no melody, pulse on) or 'dawn' (bright D-major pad an octave up).
   */
  startMusic(kind = 'menu') {
    if (!this.ready) {
      return;
    }
    this.stopMusic();
    const ctx = this.ctx;
    const out = ctx.createGain();
    out.gain.value = 0;
    out.connect(this.music);
    const send = ctx.createGain();
    send.gain.value = 0.6;
    out.connect(send).connect(this.revSend);
    // Pad: every chord tone is two sawtooths detuned +-4 cents, each behind its own low-pass.
    const voices = [];
    const chord = kind === 'dawn' ? [146.8, 220, 293.7, 370, 440] : [73.4, 110, 146.8, 174.6, 220];
    for (const freq of chord) {
      for (const detune of [-4, 4]) {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.value = freq;
        osc.detune.value = detune;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = kind === 'dawn' ? 1400 : 600;
        const voiceGain = ctx.createGain();
        voiceGain.gain.value = 0.025;
        osc.connect(filter).connect(voiceGain).connect(out);
        osc.start();
        voices.push(osc);
      }
    }
    out.gain.setTargetAtTime(kind === 'chase' ? 0.6 : 0.8, this.now, 2);
    // Sequencer state: `next` is the audio time of the next step; `pulse` (0..1) is the strength
    // of the chase heartbeat-kick, see setMusicPulse().
    this.mus = {
      kind,
      out,
      voices,
      next: this.now + 1,
      step: 0,
      pulse: +(kind === 'chase'),
    };
    this.musTimer = setInterval(() => this.musicTick(), 100);
  }

  /** Sets the strength (0..1) of the rhythmic pulse under the score; above 0.05 it also speeds the steps up. */
  setMusicPulse(pulse) {
    if (this.mus) {
      this.mus.pulse = pulse;
    }
  }

  /**
   * Score sequencer, run by a 100 ms interval timer: schedules all steps starting within the next
   * 0.3 s. A step lasts 0.75 s, or 0.27 s while the pulse is on.
   */
  musicTick() {
    const mus = this.mus;
    if (mus && this.ready) {
      while (mus.next < this.now + 0.3) {
        const time = mus.next;
        // Melody: one plucked note every fourth step, as semitone offsets above D4 (D5 at dawn).
        if (mus.kind !== 'chase' && mus.step % 4 == 0) {
          const melody = mus.kind === 'dawn' ? [0, 4, 7, 11, 9, 7, 4, 2] : [0, 3, 7, 8, 7, 3, 2, 0];
          const semitone = melody[(mus.step / 4) % melody.length];
          const freq = (mus.kind === 'dawn' ? 587.3 : 293.7) * 2 ** (semitone / 12);
          this.pluck(time, freq, mus.out);
        }
        // Pulse: a low kick on every step and a bass stab on the off-steps.
        if (mus.pulse > 0.05) {
          this.drum(time, 45, mus.pulse * 0.5, 0.3, mus.out);
          if (mus.step % 2 == 1) {
            this.synth(time, 55, 0.2, 'sawtooth', mus.pulse * 0.08, 300, mus.out);
          }
        }
        mus.step++;
        mus.next += mus.pulse > 0.05 ? 0.27 : 0.75;
      }
    }
  }

  /** Plucked-string note: three sine harmonics, the higher ones quieter and faster to die away. */
  pluck(time, freq, dest) {
    const ctx = this.ctx;
    // [harmonic number, peak level]
    for (const [harmonic, level] of [
      [1, 0.09],
      [2, 0.03],
      [3, 0.012],
    ]) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq * harmonic;
      const gain = ctx.createGain();
      osc.connect(gain).connect(dest);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime(level, time + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 2.2 / harmonic);
      osc.start(time);
      osc.stop(time + 2.4);
    }
  }

  /** Fades the score out and stops its pad oscillators four seconds later. */
  stopMusic() {
    if (!this.mus) {
      return;
    }
    const mus = this.mus;
    clearInterval(this.musTimer);
    mus.out.gain.setTargetAtTime(0, this.now, 0.8);
    setTimeout(() => {
      for (const voice of mus.voices) {
        try {
          voice.stop();
        } catch {}
      }
      mus.out.disconnect();
    }, 4000);
    this.mus = null;
  }
}
