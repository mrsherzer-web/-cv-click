

const HIJAZ = [0, 1, 4, 5, 7, 8, 10, 12];

export class Audio {
  constructor(e) {
    this.settings = e, this.ctx = null, this.ready = !1, this.loops = {}, this.time = 0;
  }
  init() {
    if (this.ctx) {
      this.ctx.resume?.();
      return;
    }
    let e = window.AudioContext || window.webkitAudioContext;
    if (!e) return;
    let t = this.ctx = new e();
    this.master = t.createGain();
    let n = t.createDynamicsCompressor();
    n.threshold.value = -14, n.knee.value = 12, n.ratio.value = 4, n.attack.value = .004, n.release.value = .2, this.master.connect(n).connect(t.destination), this.music = t.createGain(), this.music.connect(this.master), this.sfx = t.createGain(), this.sfx.connect(this.master), this.amb = t.createGain(), this.amb.connect(this.master), this.reverb = t.createConvolver(), this.reverb.buffer = this.impulse(2.6, 2.2), this.revSend = t.createGain(), this.revSend.gain.value = .35, this.revSend.connect(this.reverb).connect(this.master), this.noiseBuf = this.makeNoise(2), this.applyVolumes(), this.settings.onChange(e => {
      ["master", "music", "sfx"].includes(e) && this.applyVolumes();
    }), this.ready = !0, this.startAmbience();
  }
  applyVolumes() {
    if (!this.ctx) return;
    let e = this.settings;
    this.master.gain.value = e.get("master"), this.music.gain.value = e.get("music") * .8, this.sfx.gain.value = e.get("sfx"), this.amb.gain.value = e.get("sfx") * .9;
  }
  makeNoise(e) {
    let t = this.ctx,
      n = Math.floor(t.sampleRate * e),
      r = t.createBuffer(1, n, t.sampleRate),
      i = r.getChannelData(0);
    for (let e = 0; e < n; e++) i[e] = Math.random() * 2 - 1;
    return r;
  }
  impulse(e, t) {
    let n = this.ctx,
      r = Math.floor(n.sampleRate * e),
      i = n.createBuffer(2, r, n.sampleRate);
    for (let e = 0; e < 2; e++) {
      let n = i.getChannelData(e);
      for (let e = 0; e < r; e++) n[e] = (Math.random() * 2 - 1) * (1 - e / r) ** t;
    }
    return i;
  }
  noise(e = !0) {
    let t = this.ctx.createBufferSource();
    return t.buffer = this.noiseBuf, t.loop = e, t.loopStart = Math.random(), t;
  }
  env(e, t, n, r, i, a = 0) {
    e.gain.cancelScheduledValues(t), e.gain.setValueAtTime(1e-4, t), e.gain.exponentialRampToValueAtTime(Math.max(r, 2e-4), t + n), e.gain.exponentialRampToValueAtTime(Math.max(a, 1e-4), t + n + i);
  }
  get now() {
    return this.ctx.currentTime;
  }
  startAmbience() {
    let e = this.ctx,
      t = this.noise(),
      n = e.createBiquadFilter();
    n.type = "bandpass", n.frequency.value = 420, n.Q.value = .6;
    let r = e.createGain();
    r.gain.value = 0;
    let i = e.createOscillator();
    i.frequency.value = .08;
    let a = e.createGain();
    a.gain.value = 180, i.connect(a).connect(n.frequency), t.connect(n).connect(r).connect(this.amb), t.start(), i.start(), this.loops.wind = r;
    let o = e.createGain();
    o.gain.value = 0;
    let s = e.createBiquadFilter();
    s.type = "lowpass", s.frequency.value = 180, s.Q.value = 4;
    for (let t of [41.2, 41.7, 61.8]) {
      let n = e.createOscillator();
      n.type = "sawtooth", n.frequency.value = t, n.connect(s), n.start();
    }
    let c = e.createOscillator();
    c.frequency.value = .05;
    let l = e.createGain();
    l.gain.value = 90, c.connect(l).connect(s.frequency), c.start(), s.connect(o).connect(this.amb), this.loops.drone = o;
    let u = e.createGain();
    u.gain.value = 0;
    let d = e.createGain();
    d.gain.value = .7;
    let f = e.createOscillator();
    f.frequency.value = .35;
    let p = e.createGain();
    p.gain.value = .3, f.connect(p).connect(d.gain), f.start();
    for (let [t, n] of [[220, .25], [329.6, .18], [440.6, .14], [554.4, .1], [880.8, .05], [1319, .03]]) {
      let r = e.createOscillator();
      r.type = "sine", r.frequency.value = t;
      let i = e.createGain();
      i.gain.value = n, r.connect(i).connect(d), r.start();
    }
    let m = this.noise(),
      h = e.createBiquadFilter();
    h.type = "highpass", h.frequency.value = 7e3;
    let g = e.createGain();
    g.gain.value = .05, m.connect(h).connect(g).connect(d), m.start(), d.connect(u), u.connect(this.amb), u.connect(this.revSend), this.loops.frozen = u;
    let _ = e.createGain();
    _.gain.value = 0, _.connect(this.amb), this.loops.crackle = _, this.heart = {
      level: 0,
      next: 0
    }, this.crickets = {
      level: 0,
      next: 0
    }, this.mode = "menu";
  }
  setMode(e) {
    if (this.mode = e, !this.ready) return;
    let t = this.now,
      n = this.loops,
      r = (e, n, r = .8) => e.gain.setTargetAtTime(n, t, r);
    r(n.wind, e === "present" ? .28 : e === "past" ? 0 : e === "dawn" ? .12 : .1), r(n.drone, e === "present" ? .07 : 0, 1.5), r(n.frozen, e === "past" ? .16 : 0, .3), this.crickets.level = e === "prologue" ? 1 : e === "menu" ? .4 : e === "dawn" ? .3 : 0, e !== "prologue" && this.party && this.party.gain.gain.setTargetAtTime(0, t, .3);
  }
  update(e, t, n = {}) {
    if (!this.ready) return;
    let r = this.ctx,
      i = this.now;
    this.time += e;
    let a = r.listener,
      o = t.position,
      s = t.forward;
    a.positionX ? (a.positionX.setTargetAtTime(o.x, i, .02), a.positionY.setTargetAtTime(o.y, i, .02), a.positionZ.setTargetAtTime(o.z, i, .02), a.forwardX.setTargetAtTime(s.x, i, .02), a.forwardY.setTargetAtTime(s.y, i, .02), a.forwardZ.setTargetAtTime(s.z, i, .02), a.upX.value = 0, a.upY.value = 1, a.upZ.value = 0) : (a.setPosition(o.x, o.y, o.z), a.setOrientation(s.x, s.y, s.z, 0, 1, 0));
    let c = this.crickets;
    c.level > 0 && i > c.next && (c.next = i + .08 + Math.random() * .5, this.chirp(c.level));
    let l = n.fire ?? 0;
    l > .02 && Math.random() < l * e * 40 && this.crack(l);
    let u = this.heart;
    n.fear > .15 && i > u.next && (u.next = i + 60 / (70 + n.fear * 90), this.heartbeat(Math.min(1, n.fear))), this.party && this.scheduleParty();
  }
  chirp(e) {
    let t = this.ctx,
      n = this.now,
      r = t.createOscillator();
    r.type = "sine", r.frequency.value = 4200 + Math.random() * 900;
    let i = t.createOscillator();
    i.frequency.value = 28 + Math.random() * 12;
    let a = t.createGain();
    a.gain.value = .5;
    let o = t.createGain();
    o.gain.value = 0;
    let s = t.createStereoPanner();
    s.pan.value = Math.random() * 2 - 1, i.connect(a).connect(o.gain), r.connect(o).connect(s).connect(this.amb);
    let c = .05 * (2 + Math.floor(Math.random() * 3)),
      l = .012 * e * (.4 + Math.random() * .6);
    o.gain.setValueAtTime(0, n), o.gain.linearRampToValueAtTime(l, n + .01), o.gain.setValueAtTime(l, n + c), o.gain.linearRampToValueAtTime(0, n + c + .02), r.start(n), i.start(n), r.stop(n + c + .05), i.stop(n + c + .05);
  }
  crack(e) {
    let t = this.ctx,
      n = this.now,
      r = this.noise(!1),
      i = t.createBiquadFilter();
    i.type = "highpass", i.frequency.value = 1500 + Math.random() * 3e3;
    let a = t.createGain();
    r.connect(i).connect(a).connect(this.amb), this.env(a, n, .002, .15 * e * Math.random(), .03 + Math.random() * .05), r.start(n, Math.random()), r.stop(n + .12);
  }
  heartbeat(e) {
    let t = this.ctx,
      n = this.now;
    for (let [r, i] of [[0, 1], [.18, .7]]) {
      let a = t.createOscillator();
      a.type = "sine", a.frequency.setValueAtTime(62, n + r), a.frequency.exponentialRampToValueAtTime(38, n + r + .12);
      let o = t.createGain();
      a.connect(o).connect(this.sfx), this.env(o, n + r, .01, .5 * e * i, .16), a.start(n + r), a.stop(n + r + .25);
    }
  }
  tone(e, t, {
    type: n = "sine",
    vol: r = .2,
    attack: i = .005,
    dest: a = null,
    slide: o = null,
    rev: s = 0
  } = {}) {
    if (!this.ready) return;
    let c = this.ctx,
      l = this.now,
      u = c.createOscillator();
    u.type = n, u.frequency.setValueAtTime(e, l), o && u.frequency.exponentialRampToValueAtTime(o, l + t);
    let d = c.createGain();
    if (u.connect(d).connect(a || this.sfx), s) {
      let e = c.createGain();
      e.gain.value = s, d.connect(e).connect(this.revSend);
    }
    this.env(d, l, i, r, t), u.start(l), u.stop(l + i + t + .05);
  }
  burst(e, {
    freq: t = 1e3,
    q: n = 1,
    type: r = "bandpass",
    vol: i = .3,
    attack: a = .002,
    dest: o = null,
    rev: s = 0,
    delay: c = 0
  } = {}) {
    if (!this.ready) return;
    let l = this.ctx,
      u = this.now + c,
      d = this.noise(!1),
      f = l.createBiquadFilter();
    f.type = r, f.frequency.value = t, f.Q.value = n;
    let p = l.createGain();
    if (d.connect(f).connect(p).connect(o || this.sfx), s) {
      let e = l.createGain();
      e.gain.value = s, p.connect(e).connect(this.revSend);
    }
    this.env(p, u, a, i, e), d.start(u, Math.random() * 1.5), d.stop(u + a + e + .05);
  }
  footstep(e, t = .55) {
    let n = .08 + t * .22;
    switch (e) {
      case "gravel":
        for (let e = 0; e < 4; e++) this.burst(.03, {
          freq: 2500 + Math.random() * 2500,
          q: 2,
          vol: n * .6,
          delay: e * .012
        });
        break;
      case "grass":
      case "dry":
        this.burst(.09, {
          freq: 1800,
          q: .6,
          vol: n * .7,
          type: "bandpass"
        }), this.burst(.05, {
          freq: 5e3,
          type: "highpass",
          vol: n * .25
        });
        break;
      case "wood":
        this.tone(140, .08, {
          vol: n * 1.2
        }), this.burst(.04, {
          freq: 900,
          q: 3,
          vol: n * .6
        });
        break;
      case "stone":
        this.burst(.04, {
          freq: 2200,
          q: 3,
          vol: n * .8
        }), this.tone(95, .05, {
          vol: n * .6
        });
        break;
      default:
        this.burst(.05, {
          freq: 1400,
          q: 1.6,
          vol: n
        }), this.tone(80, .06, {
          vol: n * .7
        });
    }
  }
  ladderStep() {
    this.tone(520 + Math.random() * 80, .12, {
      type: "triangle",
      vol: .06
    }), this.burst(.03, {
      freq: 3e3,
      q: 4,
      vol: .05
    });
  }
  jump() {
    this.burst(.08, {
      freq: 800,
      q: .7,
      vol: .08
    });
  }
  land(e) {
    this.tone(70, .15, {
      vol: Math.min(.5, e * .04)
    }), this.burst(.1, {
      freq: 600,
      q: .5,
      vol: Math.min(.3, e * .025)
    });
  }
  click(e = 1) {
    this.burst(.015, {
      freq: 3500,
      q: 5,
      vol: .12 * e
    }), this.tone(1800, .02, {
      vol: .04 * e
    });
  }
  uiClick() {
    this.tone(900, .04, {
      type: "triangle",
      vol: .05
    });
  }
  blip(e) {
    let t = {
      gal: 210,
      omer: 180,
      yoav: 230,
      dolev: 260,
      yiftach: 240
    }[e] || 300;
    this.tone(t * (.95 + Math.random() * .1), .03, {
      type: "triangle",
      vol: .025
    });
  }
  shutter() {
    this.burst(.02, {
      freq: 4e3,
      q: 2,
      vol: .25
    }), this.burst(.05, {
      freq: 2e3,
      q: 1,
      vol: .12,
      delay: .06
    }), this.tone(2600, .25, {
      vol: .04,
      slide: 7e3,
      attack: .01
    });
  }
  nv(e) {
    this.tone(e ? 6e3 : 9e3, .25, {
      vol: .035,
      slide: e ? 11e3 : 3e3
    }), this.burst(.2, {
      freq: 8e3,
      type: "highpass",
      vol: .03
    });
  }
  ping() {
    this.tone(1318, .12, {
      vol: .09
    }), setTimeout(() => this.tone(1760, .18, {
      vol: .08
    }), 110);
  }
  objective() {
    this.tone(523, .6, {
      vol: .05,
      rev: .6
    }), this.tone(784, .8, {
      vol: .04,
      rev: .6
    });
  }
  pickup(e = "item") {
    if (e === "ember") [880, 1174, 1568, 2093].forEach((e, t) => setTimeout(() => this.tone(e, .9, {
      vol: .06,
      rev: .9,
      type: "triangle"
    }), t * 70)), this.tone(110, 1.2, {
      vol: .12,
      rev: .6
    });else if (e === "oil") for (let e = 0; e < 4; e++) setTimeout(() => this.tone(300 - e * 30, .1, {
      vol: .08,
      slide: 180
    }), e * 90);else this.tone(1200, .08, {
      vol: .06
    }), setTimeout(() => this.tone(1600, .1, {
      vol: .06
    }), 80);
  }
  timeShift(e) {
    if (!this.ready) return;
    let t = this.ctx,
      n = this.now,
      r = this.noise(!1),
      i = t.createBiquadFilter();
    i.type = "bandpass", i.Q.value = 3, i.frequency.setValueAtTime(e ? 200 : 3e3, n), i.frequency.exponentialRampToValueAtTime(e ? 4e3 : 150, n + .9);
    let a = t.createGain();
    r.connect(i).connect(a).connect(this.sfx);
    let o = t.createGain();
    o.gain.value = .8, a.connect(o).connect(this.revSend), a.gain.setValueAtTime(1e-4, n), a.gain.exponentialRampToValueAtTime(.5, n + .8), a.gain.exponentialRampToValueAtTime(1e-4, n + 1.3), r.start(n), r.stop(n + 1.4), this.tone(e ? 55 : 80, 1.4, {
      vol: .35,
      slide: e ? 30 : 160,
      attack: .6
    }), setTimeout(() => this.tone(e ? 1760 : 220, 1.2, {
      vol: .08,
      rev: 1,
      type: "sine"
    }), 700);
  }
  explosion() {
    if (this.ready) {
      this.tone(60, 3.5, {
        vol: .9,
        slide: 22,
        attack: .005
      }), this.burst(2.5, {
        freq: 400,
        q: .3,
        type: "lowpass",
        vol: .9,
        rev: .7
      }), this.burst(.6, {
        freq: 3e3,
        type: "highpass",
        vol: .5
      });
      for (let e = 0; e < 12; e++) this.burst(.05, {
        freq: 2e3 + Math.random() * 4e3,
        q: 2,
        vol: .2,
        delay: .3 + Math.random() * 2
      });
    }
  }
  scream() {
    if (!this.ready) return;
    let e = this.ctx,
      t = this.now,
      n = e.createGain();
    n.connect(this.sfx);
    let r = e.createGain();
    r.gain.value = .6, n.connect(r).connect(this.revSend);
    for (let r of [420, 437, 611, 893]) {
      let i = e.createOscillator();
      i.type = "sawtooth", i.frequency.setValueAtTime(r, t), i.frequency.linearRampToValueAtTime(r * 1.6, t + .25), i.frequency.linearRampToValueAtTime(r * .7, t + 1.4);
      let a = e.createOscillator();
      a.frequency.value = 37 + Math.random() * 20;
      let o = e.createGain();
      o.gain.value = r * .3, a.connect(o).connect(i.frequency);
      let s = e.createBiquadFilter();
      s.type = "bandpass", s.frequency.value = 1200, s.Q.value = 1.5, i.connect(s).connect(n), i.start(t), a.start(t), i.stop(t + 1.6), a.stop(t + 1.6);
    }
    n.gain.setValueAtTime(1e-4, t), n.gain.exponentialRampToValueAtTime(.5, t + .04), n.gain.exponentialRampToValueAtTime(1e-4, t + 1.5), this.burst(1.2, {
      freq: 2500,
      q: .4,
      vol: .5
    });
  }
  stinger() {
    this.tone(98, 1.6, {
      type: "sawtooth",
      vol: .12,
      rev: .8,
      attack: .01
    }), this.tone(103.8, 1.6, {
      type: "sawtooth",
      vol: .12,
      rev: .8,
      attack: .01
    }), this.burst(.8, {
      freq: 6e3,
      q: 2,
      vol: .12,
      rev: 1
    });
  }
  glitch() {
    for (let e = 0; e < 6; e++) this.burst(.03, {
      freq: 500 + Math.random() * 6e3,
      q: 6,
      vol: .12,
      delay: e * .04
    });
  }
  whisper(e = 0) {
    if (!this.ready) return;
    let t = this.ctx,
      n = this.now,
      r = this.noise(!1),
      i = t.createStereoPanner();
    i.pan.value = e;
    let a = t.createGain();
    for (let [e, n] of [[700, 8], [1150, 9], [2600, 10]]) {
      let i = t.createBiquadFilter();
      i.type = "bandpass", i.frequency.value = e * (.9 + Math.random() * .2), i.Q.value = n, r.connect(i).connect(a);
    }
    a.connect(i).connect(this.sfx);
    let o = t.createGain();
    o.gain.value = .7, i.connect(o).connect(this.revSend);
    let s = .6 + Math.random() * .8;
    a.gain.setValueAtTime(1e-4, n), a.gain.exponentialRampToValueAtTime(.18, n + .15);
    for (let e = 0; e < 5; e++) a.gain.setValueAtTime(.06 + Math.random() * .15, n + .15 + e * s / 5);
    a.gain.exponentialRampToValueAtTime(1e-4, n + s + .2), r.start(n, Math.random()), r.stop(n + s + .3);
  }
  panner(e, t, n, r = 4, i = 1.2, a = 120) {
    let o = this.ctx.createPanner();
    return o.panningModel = "HRTF", o.distanceModel = "inverse", o.refDistance = r, o.rolloffFactor = i, o.maxDistance = a, this.setPannerPos(o, e, t, n), o;
  }
  setPannerPos(e, t, n, r) {
    e.positionX ? (e.positionX.value = t, e.positionY.value = n, e.positionZ.value = r) : e.setPosition(t, n, r);
  }
  monsterVoice() {
    if (!this.ready) return null;
    let e = this.ctx,
      t = this.panner(0, 0, 0, 3, 1.6, 90),
      n = e.createGain();
    n.gain.value = 0, n.connect(t).connect(this.sfx);
    let r = this.noise(),
      i = e.createBiquadFilter();
    i.type = "bandpass", i.frequency.value = 300, i.Q.value = 2;
    let a = e.createOscillator();
    a.frequency.value = .4;
    let o = e.createGain();
    o.gain.value = .25;
    let s = e.createGain();
    s.gain.value = .3, a.connect(o).connect(s.gain), r.connect(i).connect(s).connect(n);
    let c = e.createOscillator();
    c.type = "sawtooth", c.frequency.value = 48;
    let l = e.createBiquadFilter();
    l.type = "lowpass", l.frequency.value = 160;
    let u = e.createGain();
    return u.gain.value = .35, c.connect(l).connect(u).connect(n), r.start(), a.start(), c.start(), {
      pan: t,
      gain: n,
      osc: c
    };
  }
  engine() {
    if (!this.ready) return null;
    let e = this.ctx,
      t = this.panner(0, 0, 0, 5, 1, 150),
      n = e.createGain();
    n.gain.value = 0;
    let r = e.createWaveShaper(),
      i = new Float32Array(256);
    for (let e = 0; e < 256; e++) {
      let t = e / 128 - 1;
      i[e] = Math.tanh(t * 3);
    }
    r.curve = i;
    let a = e.createOscillator();
    a.type = "sawtooth";
    let o = e.createOscillator();
    o.type = "square";
    let s = e.createOscillator();
    s.type = "square";
    let c = e.createGain();
    c.gain.value = .35;
    let l = e.createGain();
    l.gain.value = .6, s.connect(c).connect(l.gain);
    let u = e.createBiquadFilter();
    return u.type = "lowpass", u.frequency.value = 1400, a.connect(r), o.connect(r), r.connect(l).connect(u).connect(n).connect(t).connect(this.sfx), a.start(), o.start(), s.start(), {
      pan: t,
      gain: n,
      set: (e, t) => {
        let r = this.now,
          i = 28 + e * 70;
        a.frequency.setTargetAtTime(i, r, .05), o.frequency.setTargetAtTime(i * .5, r, .05), s.frequency.setTargetAtTime(i * .25, r, .05), u.frequency.setTargetAtTime(700 + e * 1800, r, .05), n.gain.setTargetAtTime(t, r, .1);
      }
    };
  }
  startParty(e, t, n) {
    if (!this.ready || this.party) return;
    let r = this.ctx,
      i = this.panner(e, t, n, 6, .9, 260),
      a = r.createBiquadFilter();
    a.type = "lowpass", a.frequency.value = 2500;
    let o = r.createGain();
    o.gain.value = .9, a.connect(o).connect(i).connect(this.music), this.party = {
      pan: i,
      lp: a,
      gain: o,
      bpm: 104,
      step: 0,
      next: this.now + .1
    };
  }
  stopParty(e = !1) {
    if (!this.party) return;
    let t = this.now;
    this.party.gain.gain.setTargetAtTime(0, t, e ? .02 : .4);
    let n = this.party;
    setTimeout(() => {
      try {
        n.pan.disconnect();
      } catch {}
    }, 2e3), this.party = null;
  }
  partyMuffle(e) {
    this.party && this.party.lp.frequency.setTargetAtTime(e ? 600 : 2600, this.now, .2);
  }
  scheduleParty() {
    let e = this.party;
    this.ctx;
    let t = 60 / e.bpm / 4;
    for (; e.next < this.now + .2;) {
      let n = e.step % 32,
        r = e.next,
        i = ["D", "", "t", "", "t", "", "D", "", "D", "", "t", "", "k", "t", "t", ""][n % 16];
      if (i === "D" && this.drum(r, 85, .7, .18, e.lp), i === "t" && this.drum(r, 0, .35, .05, e.lp, 3200), i === "k" && this.drum(r, 0, .25, .04, e.lp, 5200), n % 8 == 0 && this.drum(r, 52, .9, .28, e.lp), n % 4 == 0 && this.synth(r, 73.4 * 2 ** ([0, 0, 5, 7, 8, 7, 5, 4][n / 4 % 8] / 12), t * 3.5, "sawtooth", .16, 500, e.lp), [0, 3, 6, 10, 12, 16, 19, 22, 24, 28].includes(n)) {
        let i = [4, 3, 1, 0, 1, 4, 5, 4, 3, 1][[0, 3, 6, 10, 12, 16, 19, 22, 24, 28].indexOf(n)];
        this.synth(r, 293.7 * 2 ** (HIJAZ[i] / 12), t * 2.2, "square", .05, 2200, e.lp);
      }
      e.step++, e.next += t;
    }
  }
  drum(e, t, n, r, i, a = 0) {
    let o = this.ctx;
    if (t) {
      let a = o.createOscillator();
      a.frequency.setValueAtTime(t * 2, e), a.frequency.exponentialRampToValueAtTime(t, e + .05);
      let s = o.createGain();
      a.connect(s).connect(i), s.gain.setValueAtTime(n, e), s.gain.exponentialRampToValueAtTime(.001, e + r), a.start(e), a.stop(e + r + .02);
    }
    if (a) {
      let t = this.noise(!1),
        s = o.createBiquadFilter();
      s.type = "bandpass", s.frequency.value = a, s.Q.value = 2;
      let c = o.createGain();
      t.connect(s).connect(c).connect(i), c.gain.setValueAtTime(n, e), c.gain.exponentialRampToValueAtTime(.001, e + r), t.start(e, Math.random()), t.stop(e + r + .02);
    }
  }
  synth(e, t, n, r, i, a, o) {
    let s = this.ctx,
      c = s.createOscillator();
    c.type = r, c.frequency.value = t;
    let l = s.createBiquadFilter();
    l.type = "lowpass", l.frequency.value = a;
    let u = s.createGain();
    c.connect(l).connect(u).connect(o), u.gain.setValueAtTime(1e-4, e), u.gain.exponentialRampToValueAtTime(i, e + .01), u.gain.exponentialRampToValueAtTime(1e-4, e + n), c.start(e), c.stop(e + n + .05);
  }
  startMusic(e = "menu") {
    if (!this.ready) return;
    this.stopMusic();
    let t = this.ctx,
      n = t.createGain();
    n.gain.value = 0, n.connect(this.music);
    let r = t.createGain();
    r.gain.value = .6, n.connect(r).connect(this.revSend);
    let i = [],
      a = e === "dawn" ? [146.8, 220, 293.7, 370, 440] : [73.4, 110, 146.8, 174.6, 220];
    for (let r of a) for (let a of [-4, 4]) {
      let o = t.createOscillator();
      o.type = "sawtooth", o.frequency.value = r, o.detune.value = a;
      let s = t.createBiquadFilter();
      s.type = "lowpass", s.frequency.value = e === "dawn" ? 1400 : 600;
      let c = t.createGain();
      c.gain.value = .025, o.connect(s).connect(c).connect(n), o.start(), i.push(o);
    }
    n.gain.setTargetAtTime(e === "chase" ? .6 : .8, this.now, 2), this.mus = {
      kind: e,
      out: n,
      voices: i,
      next: this.now + 1,
      step: 0,
      pulse: +(e === "chase")
    }, this.musTimer = setInterval(() => this.musicTick(), 100);
  }
  setMusicPulse(e) {
    this.mus && (this.mus.pulse = e);
  }
  musicTick() {
    let e = this.mus;
    if (e && this.ready) for (; e.next < this.now + .3;) {
      let t = e.next;
      if (e.kind !== "chase" && e.step % 4 == 0) {
        let n = e.kind === "dawn" ? [0, 4, 7, 11, 9, 7, 4, 2] : [0, 3, 7, 8, 7, 3, 2, 0],
          r = n[e.step / 4 % n.length],
          i = (e.kind === "dawn" ? 587.3 : 293.7) * 2 ** (r / 12);
        this.pluck(t, i, e.out);
      }
      e.pulse > .05 && (this.drum(t, 45, .5 * e.pulse, .3, e.out), e.step % 2 == 1 && this.synth(t, 55, .2, "sawtooth", .08 * e.pulse, 300, e.out)), e.step++, e.next += e.pulse > .05 ? .27 : .75;
    }
  }
  pluck(e, t, n) {
    let r = this.ctx;
    for (let [i, a] of [[1, .09], [2, .03], [3, .012]]) {
      let o = r.createOscillator();
      o.type = "sine", o.frequency.value = t * i;
      let s = r.createGain();
      o.connect(s).connect(n), s.gain.setValueAtTime(1e-4, e), s.gain.exponentialRampToValueAtTime(a, e + .008), s.gain.exponentialRampToValueAtTime(1e-4, e + 2.2 / i), o.start(e), o.stop(e + 2.4);
    }
  }
  stopMusic() {
    if (!this.mus) return;
    let e = this.mus;
    clearInterval(this.musTimer), e.out.gain.setTargetAtTime(0, this.now, .8), setTimeout(() => {
      for (let t of e.voices) try {
        t.stop();
      } catch {}
      e.out.disconnect();
    }, 4e3), this.mus = null;
  }
}
