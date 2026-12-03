const HIJAZ = [0, 1, 4, 5, 7, 8, 10, 12];
export class Audio {
  constructor(e) {
    this.settings = e;
    this.ctx = null;
    this.ready = false;
    this.loops = {};
    this.time = 0;
  }
  init() {
    if (this.ctx) {
      this.ctx.resume?.();
      return;
    }
    let e = window.AudioContext || window.webkitAudioContext;
    if (!e) {
      return;
    }
    let t = (this.ctx = new e());
    this.master = t.createGain();
    let n = t.createDynamicsCompressor();
    n.threshold.value = -14;
    n.knee.value = 12;
    n.ratio.value = 4;
    n.attack.value = 0.004;
    n.release.value = 0.2;
    this.master.connect(n).connect(t.destination);
    this.music = t.createGain();
    this.music.connect(this.master);
    this.sfx = t.createGain();
    this.sfx.connect(this.master);
    this.amb = t.createGain();
    this.amb.connect(this.master);
    this.reverb = t.createConvolver();
    this.reverb.buffer = this.impulse(2.6, 2.2);
    this.revSend = t.createGain();
    this.revSend.gain.value = 0.35;
    this.revSend.connect(this.reverb).connect(this.master);
    this.noiseBuf = this.makeNoise(2);
    this.applyVolumes();
    this.settings.onChange((e) => {
      if (['master', 'music', 'sfx'].includes(e)) {
        this.applyVolumes();
      }
    });
    this.ready = true;
    this.startAmbience();
  }
  applyVolumes() {
    if (!this.ctx) {
      return;
    }
    let e = this.settings;
    this.master.gain.value = e.get('master');
    this.music.gain.value = e.get('music') * 0.8;
    this.sfx.gain.value = e.get('sfx');
    this.amb.gain.value = e.get('sfx') * 0.9;
  }
  makeNoise(e) {
    let t = this.ctx;
    let n = Math.floor(t.sampleRate * e);
    let r = t.createBuffer(1, n, t.sampleRate);
    let i = r.getChannelData(0);
    for (let e = 0; e < n; e++) {
      i[e] = Math.random() * 2 - 1;
    }
    return r;
  }
  impulse(e, t) {
    let n = this.ctx;
    let r = Math.floor(n.sampleRate * e);
    let i = n.createBuffer(2, r, n.sampleRate);
    for (let e = 0; e < 2; e++) {
      let n = i.getChannelData(e);
      for (let e = 0; e < r; e++) {
        n[e] = (Math.random() * 2 - 1) * (1 - e / r) ** t;
      }
    }
    return i;
  }
  noise(e = true) {
    let t = this.ctx.createBufferSource();
    t.buffer = this.noiseBuf;
    t.loop = e;
    t.loopStart = Math.random();
    return t;
  }
  env(e, t, n, r, i, a = 0) {
    e.gain.cancelScheduledValues(t);
    e.gain.setValueAtTime(0.0001, t);
    e.gain.exponentialRampToValueAtTime(Math.max(r, 0.0002), t + n);
    e.gain.exponentialRampToValueAtTime(Math.max(a, 0.0001), t + n + i);
  }
  get now() {
    return this.ctx.currentTime;
  }
  startAmbience() {
    let e = this.ctx;
    let t = this.noise();
    let n = e.createBiquadFilter();
    n.type = 'bandpass';
    n.frequency.value = 420;
    n.Q.value = 0.6;
    let r = e.createGain();
    r.gain.value = 0;
    let i = e.createOscillator();
    i.frequency.value = 0.08;
    let a = e.createGain();
    a.gain.value = 180;
    i.connect(a).connect(n.frequency);
    t.connect(n).connect(r).connect(this.amb);
    t.start();
    i.start();
    this.loops.wind = r;
    let o = e.createGain();
    o.gain.value = 0;
    let s = e.createBiquadFilter();
    s.type = 'lowpass';
    s.frequency.value = 180;
    s.Q.value = 4;
    for (let t of [41.2, 41.7, 61.8]) {
      let n = e.createOscillator();
      n.type = 'sawtooth';
      n.frequency.value = t;
      n.connect(s);
      n.start();
    }
    let c = e.createOscillator();
    c.frequency.value = 0.05;
    let l = e.createGain();
    l.gain.value = 90;
    c.connect(l).connect(s.frequency);
    c.start();
    s.connect(o).connect(this.amb);
    this.loops.drone = o;
    let u = e.createGain();
    u.gain.value = 0;
    let d = e.createGain();
    d.gain.value = 0.7;
    let f = e.createOscillator();
    f.frequency.value = 0.35;
    let p = e.createGain();
    p.gain.value = 0.3;
    f.connect(p).connect(d.gain);
    f.start();
    for (let [t, n] of [
      [220, 0.25],
      [329.6, 0.18],
      [440.6, 0.14],
      [554.4, 0.1],
      [880.8, 0.05],
      [1319, 0.03],
    ]) {
      let r = e.createOscillator();
      r.type = 'sine';
      r.frequency.value = t;
      let i = e.createGain();
      i.gain.value = n;
      r.connect(i).connect(d);
      r.start();
    }
    let m = this.noise();
    let h = e.createBiquadFilter();
    h.type = 'highpass';
    h.frequency.value = 7000;
    let g = e.createGain();
    g.gain.value = 0.05;
    m.connect(h).connect(g).connect(d);
    m.start();
    d.connect(u);
    u.connect(this.amb);
    u.connect(this.revSend);
    this.loops.frozen = u;
    let _ = e.createGain();
    _.gain.value = 0;
    _.connect(this.amb);
    this.loops.crackle = _;
    this.heart = {
      level: 0,
      next: 0,
    };
    this.crickets = {
      level: 0,
      next: 0,
    };
    this.mode = 'menu';
  }
  setMode(e) {
    this.mode = e;
    if (!this.ready) {
      return;
    }
    let t = this.now;
    let n = this.loops;
    let r = (e, n, r = 0.8) => e.gain.setTargetAtTime(n, t, r);
    r(n.wind, e === 'present' ? 0.28 : e === 'past' ? 0 : e === 'dawn' ? 0.12 : 0.1);
    r(n.drone, e === 'present' ? 0.07 : 0, 1.5);
    r(n.frozen, e === 'past' ? 0.16 : 0, 0.3);
    this.crickets.level = e === 'prologue' ? 1 : e === 'menu' ? 0.4 : e === 'dawn' ? 0.3 : 0;
    if (e !== 'prologue' && this.party) {
      this.party.gain.gain.setTargetAtTime(0, t, 0.3);
    }
  }
  update(e, t, n = {}) {
    if (!this.ready) {
      return;
    }
    let r = this.ctx;
    let i = this.now;
    this.time += e;
    let a = r.listener;
    let o = t.position;
    let s = t.forward;
    if (a.positionX) {
      a.positionX.setTargetAtTime(o.x, i, 0.02);
      a.positionY.setTargetAtTime(o.y, i, 0.02);
      a.positionZ.setTargetAtTime(o.z, i, 0.02);
      a.forwardX.setTargetAtTime(s.x, i, 0.02);
      a.forwardY.setTargetAtTime(s.y, i, 0.02);
      a.forwardZ.setTargetAtTime(s.z, i, 0.02);
      a.upX.value = 0;
      a.upY.value = 1;
      a.upZ.value = 0;
    } else {
      a.setPosition(o.x, o.y, o.z);
      a.setOrientation(s.x, s.y, s.z, 0, 1, 0);
    }
    let c = this.crickets;
    if (c.level > 0 && i > c.next) {
      c.next = i + 0.08 + Math.random() * 0.5;
      this.chirp(c.level);
    }
    let l = n.fire ?? 0;
    if (l > 0.02 && Math.random() < l * e * 40) {
      this.crack(l);
    }
    let u = this.heart;
    if (n.fear > 0.15 && i > u.next) {
      u.next = i + 60 / (70 + n.fear * 90);
      this.heartbeat(Math.min(1, n.fear));
    }
    if (this.party) {
      this.scheduleParty();
    }
  }
  chirp(e) {
    let t = this.ctx;
    let n = this.now;
    let r = t.createOscillator();
    r.type = 'sine';
    r.frequency.value = 4200 + Math.random() * 900;
    let i = t.createOscillator();
    i.frequency.value = 28 + Math.random() * 12;
    let a = t.createGain();
    a.gain.value = 0.5;
    let o = t.createGain();
    o.gain.value = 0;
    let s = t.createStereoPanner();
    s.pan.value = Math.random() * 2 - 1;
    i.connect(a).connect(o.gain);
    r.connect(o).connect(s).connect(this.amb);
    let c = (2 + Math.floor(Math.random() * 3)) * 0.05;
    let l = e * 0.012 * (0.4 + Math.random() * 0.6);
    o.gain.setValueAtTime(0, n);
    o.gain.linearRampToValueAtTime(l, n + 0.01);
    o.gain.setValueAtTime(l, n + c);
    o.gain.linearRampToValueAtTime(0, n + c + 0.02);
    r.start(n);
    i.start(n);
    r.stop(n + c + 0.05);
    i.stop(n + c + 0.05);
  }
  crack(e) {
    let t = this.ctx;
    let n = this.now;
    let r = this.noise(false);
    let i = t.createBiquadFilter();
    i.type = 'highpass';
    i.frequency.value = 1500 + Math.random() * 3000;
    let a = t.createGain();
    r.connect(i).connect(a).connect(this.amb);
    this.env(a, n, 0.002, e * 0.15 * Math.random(), 0.03 + Math.random() * 0.05);
    r.start(n, Math.random());
    r.stop(n + 0.12);
  }
  heartbeat(e) {
    let t = this.ctx;
    let n = this.now;
    for (let [r, i] of [
      [0, 1],
      [0.18, 0.7],
    ]) {
      let a = t.createOscillator();
      a.type = 'sine';
      a.frequency.setValueAtTime(62, n + r);
      a.frequency.exponentialRampToValueAtTime(38, n + r + 0.12);
      let o = t.createGain();
      a.connect(o).connect(this.sfx);
      this.env(o, n + r, 0.01, e * 0.5 * i, 0.16);
      a.start(n + r);
      a.stop(n + r + 0.25);
    }
  }
  tone(e, t, { type: n = 'sine', vol: r = 0.2, attack: i = 0.005, dest: a = null, slide: o = null, rev: s = 0 } = {}) {
    if (!this.ready) {
      return;
    }
    let c = this.ctx;
    let l = this.now;
    let u = c.createOscillator();
    u.type = n;
    u.frequency.setValueAtTime(e, l);
    if (o) {
      u.frequency.exponentialRampToValueAtTime(o, l + t);
    }
    let d = c.createGain();
    u.connect(d).connect(a || this.sfx);
    if (s) {
      let e = c.createGain();
      e.gain.value = s;
      d.connect(e).connect(this.revSend);
    }
    this.env(d, l, i, r, t);
    u.start(l);
    u.stop(l + i + t + 0.05);
  }
  burst(e, { freq: t = 1000, q: n = 1, type: r = 'bandpass', vol: i = 0.3, attack: a = 0.002, dest: o = null, rev: s = 0, delay: c = 0 } = {}) {
    if (!this.ready) {
      return;
    }
    let l = this.ctx;
    let u = this.now + c;
    let d = this.noise(false);
    let f = l.createBiquadFilter();
    f.type = r;
    f.frequency.value = t;
    f.Q.value = n;
    let p = l.createGain();
    d.connect(f)
      .connect(p)
      .connect(o || this.sfx);
    if (s) {
      let e = l.createGain();
      e.gain.value = s;
      p.connect(e).connect(this.revSend);
    }
    this.env(p, u, a, i, e);
    d.start(u, Math.random() * 1.5);
    d.stop(u + a + e + 0.05);
  }
  footstep(e, t = 0.55) {
    let n = 0.08 + t * 0.22;
    switch (e) {
      case 'gravel':
        for (let e = 0; e < 4; e++) {
          this.burst(0.03, {
            freq: 2500 + Math.random() * 2500,
            q: 2,
            vol: n * 0.6,
            delay: e * 0.012,
          });
        }
        break;
      case 'grass':
      case 'dry':
        this.burst(0.09, {
          freq: 1800,
          q: 0.6,
          vol: n * 0.7,
          type: 'bandpass',
        });
        this.burst(0.05, {
          freq: 5000,
          type: 'highpass',
          vol: n * 0.25,
        });
        break;
      case 'wood':
        this.tone(140, 0.08, {
          vol: n * 1.2,
        });
        this.burst(0.04, {
          freq: 900,
          q: 3,
          vol: n * 0.6,
        });
        break;
      case 'stone':
        this.burst(0.04, {
          freq: 2200,
          q: 3,
          vol: n * 0.8,
        });
        this.tone(95, 0.05, {
          vol: n * 0.6,
        });
        break;
      default:
        this.burst(0.05, {
          freq: 1400,
          q: 1.6,
          vol: n,
        });
        this.tone(80, 0.06, {
          vol: n * 0.7,
        });
    }
  }
  ladderStep() {
    this.tone(520 + Math.random() * 80, 0.12, {
      type: 'triangle',
      vol: 0.06,
    });
    this.burst(0.03, {
      freq: 3000,
      q: 4,
      vol: 0.05,
    });
  }
  jump() {
    this.burst(0.08, {
      freq: 800,
      q: 0.7,
      vol: 0.08,
    });
  }
  land(e) {
    this.tone(70, 0.15, {
      vol: Math.min(0.5, e * 0.04),
    });
    this.burst(0.1, {
      freq: 600,
      q: 0.5,
      vol: Math.min(0.3, e * 0.025),
    });
  }
  click(e = 1) {
    this.burst(0.015, {
      freq: 3500,
      q: 5,
      vol: e * 0.12,
    });
    this.tone(1800, 0.02, {
      vol: e * 0.04,
    });
  }
  uiClick() {
    this.tone(900, 0.04, {
      type: 'triangle',
      vol: 0.05,
    });
  }
  blip(e) {
    let t =
      {
        gal: 210,
        omer: 180,
        yoav: 230,
        dolev: 260,
        yiftach: 240,
      }[e] || 300;
    this.tone(t * (0.95 + Math.random() * 0.1), 0.03, {
      type: 'triangle',
      vol: 0.025,
    });
  }
  shutter() {
    this.burst(0.02, {
      freq: 4000,
      q: 2,
      vol: 0.25,
    });
    this.burst(0.05, {
      freq: 2000,
      q: 1,
      vol: 0.12,
      delay: 0.06,
    });
    this.tone(2600, 0.25, {
      vol: 0.04,
      slide: 7000,
      attack: 0.01,
    });
  }
  nv(e) {
    this.tone(e ? 6000 : 9000, 0.25, {
      vol: 0.035,
      slide: e ? 11000 : 3000,
    });
    this.burst(0.2, {
      freq: 8000,
      type: 'highpass',
      vol: 0.03,
    });
  }
  ping() {
    this.tone(1318, 0.12, {
      vol: 0.09,
    });
    setTimeout(
      () =>
        this.tone(1760, 0.18, {
          vol: 0.08,
        }),
      110,
    );
  }
  objective() {
    this.tone(523, 0.6, {
      vol: 0.05,
      rev: 0.6,
    });
    this.tone(784, 0.8, {
      vol: 0.04,
      rev: 0.6,
    });
  }
  pickup(e = 'item') {
    if (e === 'ember') {
      [880, 1174, 1568, 2093].forEach((e, t) =>
        setTimeout(
          () =>
            this.tone(e, 0.9, {
              vol: 0.06,
              rev: 0.9,
              type: 'triangle',
            }),
          t * 70,
        ),
      );
      this.tone(110, 1.2, {
        vol: 0.12,
        rev: 0.6,
      });
    } else if (e === 'oil') {
      for (let e = 0; e < 4; e++) {
        setTimeout(
          () =>
            this.tone(300 - e * 30, 0.1, {
              vol: 0.08,
              slide: 180,
            }),
          e * 90,
        );
      }
    } else {
      this.tone(1200, 0.08, {
        vol: 0.06,
      });
      setTimeout(
        () =>
          this.tone(1600, 0.1, {
            vol: 0.06,
          }),
        80,
      );
    }
  }
  timeShift(e) {
    if (!this.ready) {
      return;
    }
    let t = this.ctx;
    let n = this.now;
    let r = this.noise(false);
    let i = t.createBiquadFilter();
    i.type = 'bandpass';
    i.Q.value = 3;
    i.frequency.setValueAtTime(e ? 200 : 3000, n);
    i.frequency.exponentialRampToValueAtTime(e ? 4000 : 150, n + 0.9);
    let a = t.createGain();
    r.connect(i).connect(a).connect(this.sfx);
    let o = t.createGain();
    o.gain.value = 0.8;
    a.connect(o).connect(this.revSend);
    a.gain.setValueAtTime(0.0001, n);
    a.gain.exponentialRampToValueAtTime(0.5, n + 0.8);
    a.gain.exponentialRampToValueAtTime(0.0001, n + 1.3);
    r.start(n);
    r.stop(n + 1.4);
    this.tone(e ? 55 : 80, 1.4, {
      vol: 0.35,
      slide: e ? 30 : 160,
      attack: 0.6,
    });
    setTimeout(
      () =>
        this.tone(e ? 1760 : 220, 1.2, {
          vol: 0.08,
          rev: 1,
          type: 'sine',
        }),
      700,
    );
  }
  explosion() {
    if (this.ready) {
      this.tone(60, 3.5, {
        vol: 0.9,
        slide: 22,
        attack: 0.005,
      });
      this.burst(2.5, {
        freq: 400,
        q: 0.3,
        type: 'lowpass',
        vol: 0.9,
        rev: 0.7,
      });
      this.burst(0.6, {
        freq: 3000,
        type: 'highpass',
        vol: 0.5,
      });
      for (let e = 0; e < 12; e++) {
        this.burst(0.05, {
          freq: 2000 + Math.random() * 4000,
          q: 2,
          vol: 0.2,
          delay: 0.3 + Math.random() * 2,
        });
      }
    }
  }
  scream() {
    if (!this.ready) {
      return;
    }
    let e = this.ctx;
    let t = this.now;
    let n = e.createGain();
    n.connect(this.sfx);
    let r = e.createGain();
    r.gain.value = 0.6;
    n.connect(r).connect(this.revSend);
    for (let r of [420, 437, 611, 893]) {
      let i = e.createOscillator();
      i.type = 'sawtooth';
      i.frequency.setValueAtTime(r, t);
      i.frequency.linearRampToValueAtTime(r * 1.6, t + 0.25);
      i.frequency.linearRampToValueAtTime(r * 0.7, t + 1.4);
      let a = e.createOscillator();
      a.frequency.value = 37 + Math.random() * 20;
      let o = e.createGain();
      o.gain.value = r * 0.3;
      a.connect(o).connect(i.frequency);
      let s = e.createBiquadFilter();
      s.type = 'bandpass';
      s.frequency.value = 1200;
      s.Q.value = 1.5;
      i.connect(s).connect(n);
      i.start(t);
      a.start(t);
      i.stop(t + 1.6);
      a.stop(t + 1.6);
    }
    n.gain.setValueAtTime(0.0001, t);
    n.gain.exponentialRampToValueAtTime(0.5, t + 0.04);
    n.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
    this.burst(1.2, {
      freq: 2500,
      q: 0.4,
      vol: 0.5,
    });
  }
  stinger() {
    this.tone(98, 1.6, {
      type: 'sawtooth',
      vol: 0.12,
      rev: 0.8,
      attack: 0.01,
    });
    this.tone(103.8, 1.6, {
      type: 'sawtooth',
      vol: 0.12,
      rev: 0.8,
      attack: 0.01,
    });
    this.burst(0.8, {
      freq: 6000,
      q: 2,
      vol: 0.12,
      rev: 1,
    });
  }
  glitch() {
    for (let e = 0; e < 6; e++) {
      this.burst(0.03, {
        freq: 500 + Math.random() * 6000,
        q: 6,
        vol: 0.12,
        delay: e * 0.04,
      });
    }
  }
  whisper(e = 0) {
    if (!this.ready) {
      return;
    }
    let t = this.ctx;
    let n = this.now;
    let r = this.noise(false);
    let i = t.createStereoPanner();
    i.pan.value = e;
    let a = t.createGain();
    for (let [e, n] of [
      [700, 8],
      [1150, 9],
      [2600, 10],
    ]) {
      let i = t.createBiquadFilter();
      i.type = 'bandpass';
      i.frequency.value = e * (0.9 + Math.random() * 0.2);
      i.Q.value = n;
      r.connect(i).connect(a);
    }
    a.connect(i).connect(this.sfx);
    let o = t.createGain();
    o.gain.value = 0.7;
    i.connect(o).connect(this.revSend);
    let s = 0.6 + Math.random() * 0.8;
    a.gain.setValueAtTime(0.0001, n);
    a.gain.exponentialRampToValueAtTime(0.18, n + 0.15);
    for (let e = 0; e < 5; e++) {
      a.gain.setValueAtTime(0.06 + Math.random() * 0.15, n + 0.15 + (e * s) / 5);
    }
    a.gain.exponentialRampToValueAtTime(0.0001, n + s + 0.2);
    r.start(n, Math.random());
    r.stop(n + s + 0.3);
  }
  panner(e, t, n, r = 4, i = 1.2, a = 120) {
    let o = this.ctx.createPanner();
    o.panningModel = 'HRTF';
    o.distanceModel = 'inverse';
    o.refDistance = r;
    o.rolloffFactor = i;
    o.maxDistance = a;
    this.setPannerPos(o, e, t, n);
    return o;
  }
  setPannerPos(e, t, n, r) {
    if (e.positionX) {
      e.positionX.value = t;
      e.positionY.value = n;
      e.positionZ.value = r;
    } else {
      e.setPosition(t, n, r);
    }
  }
  monsterVoice() {
    if (!this.ready) {
      return null;
    }
    let e = this.ctx;
    let t = this.panner(0, 0, 0, 3, 1.6, 90);
    let n = e.createGain();
    n.gain.value = 0;
    n.connect(t).connect(this.sfx);
    let r = this.noise();
    let i = e.createBiquadFilter();
    i.type = 'bandpass';
    i.frequency.value = 300;
    i.Q.value = 2;
    let a = e.createOscillator();
    a.frequency.value = 0.4;
    let o = e.createGain();
    o.gain.value = 0.25;
    let s = e.createGain();
    s.gain.value = 0.3;
    a.connect(o).connect(s.gain);
    r.connect(i).connect(s).connect(n);
    let c = e.createOscillator();
    c.type = 'sawtooth';
    c.frequency.value = 48;
    let l = e.createBiquadFilter();
    l.type = 'lowpass';
    l.frequency.value = 160;
    let u = e.createGain();
    u.gain.value = 0.35;
    c.connect(l).connect(u).connect(n);
    r.start();
    a.start();
    c.start();
    return {
      pan: t,
      gain: n,
      osc: c,
    };
  }
  engine() {
    if (!this.ready) {
      return null;
    }
    let e = this.ctx;
    let t = this.panner(0, 0, 0, 5, 1, 150);
    let n = e.createGain();
    n.gain.value = 0;
    let r = e.createWaveShaper();
    let i = new Float32Array(256);
    for (let e = 0; e < 256; e++) {
      let t = e / 128 - 1;
      i[e] = Math.tanh(t * 3);
    }
    r.curve = i;
    let a = e.createOscillator();
    a.type = 'sawtooth';
    let o = e.createOscillator();
    o.type = 'square';
    let s = e.createOscillator();
    s.type = 'square';
    let c = e.createGain();
    c.gain.value = 0.35;
    let l = e.createGain();
    l.gain.value = 0.6;
    s.connect(c).connect(l.gain);
    let u = e.createBiquadFilter();
    u.type = 'lowpass';
    u.frequency.value = 1400;
    a.connect(r);
    o.connect(r);
    r.connect(l).connect(u).connect(n).connect(t).connect(this.sfx);
    a.start();
    o.start();
    s.start();
    return {
      pan: t,
      gain: n,
      set: (e, t) => {
        let r = this.now;
        let i = 28 + e * 70;
        a.frequency.setTargetAtTime(i, r, 0.05);
        o.frequency.setTargetAtTime(i * 0.5, r, 0.05);
        s.frequency.setTargetAtTime(i * 0.25, r, 0.05);
        u.frequency.setTargetAtTime(700 + e * 1800, r, 0.05);
        n.gain.setTargetAtTime(t, r, 0.1);
      },
    };
  }
  startParty(e, t, n) {
    if (!this.ready || this.party) {
      return;
    }
    let r = this.ctx;
    let i = this.panner(e, t, n, 6, 0.9, 260);
    let a = r.createBiquadFilter();
    a.type = 'lowpass';
    a.frequency.value = 2500;
    let o = r.createGain();
    o.gain.value = 0.9;
    a.connect(o).connect(i).connect(this.music);
    this.party = {
      pan: i,
      lp: a,
      gain: o,
      bpm: 104,
      step: 0,
      next: this.now + 0.1,
    };
  }
  stopParty(e = false) {
    if (!this.party) {
      return;
    }
    let t = this.now;
    this.party.gain.gain.setTargetAtTime(0, t, e ? 0.02 : 0.4);
    let n = this.party;
    setTimeout(() => {
      try {
        n.pan.disconnect();
      } catch {}
    }, 2000);
    this.party = null;
  }
  partyMuffle(e) {
    if (this.party) {
      this.party.lp.frequency.setTargetAtTime(e ? 600 : 2600, this.now, 0.2);
    }
  }
  scheduleParty() {
    let e = this.party;
    this.ctx;
    let t = 60 / e.bpm / 4;
    while (e.next < this.now + 0.2) {
      let n = e.step % 32;
      let r = e.next;
      let i = ['D', '', 't', '', 't', '', 'D', '', 'D', '', 't', '', 'k', 't', 't', ''][n % 16];
      if (i === 'D') {
        this.drum(r, 85, 0.7, 0.18, e.lp);
      }
      if (i === 't') {
        this.drum(r, 0, 0.35, 0.05, e.lp, 3200);
      }
      if (i === 'k') {
        this.drum(r, 0, 0.25, 0.04, e.lp, 5200);
      }
      if (n % 8 == 0) {
        this.drum(r, 52, 0.9, 0.28, e.lp);
      }
      if (n % 4 == 0) {
        this.synth(r, 2 ** ([0, 0, 5, 7, 8, 7, 5, 4][(n / 4) % 8] / 12) * 73.4, t * 3.5, 'sawtooth', 0.16, 500, e.lp);
      }
      if ([0, 3, 6, 10, 12, 16, 19, 22, 24, 28].includes(n)) {
        let i = [4, 3, 1, 0, 1, 4, 5, 4, 3, 1][[0, 3, 6, 10, 12, 16, 19, 22, 24, 28].indexOf(n)];
        this.synth(r, 2 ** (HIJAZ[i] / 12) * 293.7, t * 2.2, 'square', 0.05, 2200, e.lp);
      }
      e.step++;
      e.next += t;
    }
  }
  drum(e, t, n, r, i, a = 0) {
    let o = this.ctx;
    if (t) {
      let a = o.createOscillator();
      a.frequency.setValueAtTime(t * 2, e);
      a.frequency.exponentialRampToValueAtTime(t, e + 0.05);
      let s = o.createGain();
      a.connect(s).connect(i);
      s.gain.setValueAtTime(n, e);
      s.gain.exponentialRampToValueAtTime(0.001, e + r);
      a.start(e);
      a.stop(e + r + 0.02);
    }
    if (a) {
      let t = this.noise(false);
      let s = o.createBiquadFilter();
      s.type = 'bandpass';
      s.frequency.value = a;
      s.Q.value = 2;
      let c = o.createGain();
      t.connect(s).connect(c).connect(i);
      c.gain.setValueAtTime(n, e);
      c.gain.exponentialRampToValueAtTime(0.001, e + r);
      t.start(e, Math.random());
      t.stop(e + r + 0.02);
    }
  }
  synth(e, t, n, r, i, a, o) {
    let s = this.ctx;
    let c = s.createOscillator();
    c.type = r;
    c.frequency.value = t;
    let l = s.createBiquadFilter();
    l.type = 'lowpass';
    l.frequency.value = a;
    let u = s.createGain();
    c.connect(l).connect(u).connect(o);
    u.gain.setValueAtTime(0.0001, e);
    u.gain.exponentialRampToValueAtTime(i, e + 0.01);
    u.gain.exponentialRampToValueAtTime(0.0001, e + n);
    c.start(e);
    c.stop(e + n + 0.05);
  }
  startMusic(e = 'menu') {
    if (!this.ready) {
      return;
    }
    this.stopMusic();
    let t = this.ctx;
    let n = t.createGain();
    n.gain.value = 0;
    n.connect(this.music);
    let r = t.createGain();
    r.gain.value = 0.6;
    n.connect(r).connect(this.revSend);
    let i = [];
    let a = e === 'dawn' ? [146.8, 220, 293.7, 370, 440] : [73.4, 110, 146.8, 174.6, 220];
    for (let r of a) {
      for (let a of [-4, 4]) {
        let o = t.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = r;
        o.detune.value = a;
        let s = t.createBiquadFilter();
        s.type = 'lowpass';
        s.frequency.value = e === 'dawn' ? 1400 : 600;
        let c = t.createGain();
        c.gain.value = 0.025;
        o.connect(s).connect(c).connect(n);
        o.start();
        i.push(o);
      }
    }
    n.gain.setTargetAtTime(e === 'chase' ? 0.6 : 0.8, this.now, 2);
    this.mus = {
      kind: e,
      out: n,
      voices: i,
      next: this.now + 1,
      step: 0,
      pulse: +(e === 'chase'),
    };
    this.musTimer = setInterval(() => this.musicTick(), 100);
  }
  setMusicPulse(e) {
    if (this.mus) {
      this.mus.pulse = e;
    }
  }
  musicTick() {
    let e = this.mus;
    if (e && this.ready) {
      while (e.next < this.now + 0.3) {
        let t = e.next;
        if (e.kind !== 'chase' && e.step % 4 == 0) {
          let n = e.kind === 'dawn' ? [0, 4, 7, 11, 9, 7, 4, 2] : [0, 3, 7, 8, 7, 3, 2, 0];
          let r = n[(e.step / 4) % n.length];
          let i = (e.kind === 'dawn' ? 587.3 : 293.7) * 2 ** (r / 12);
          this.pluck(t, i, e.out);
        }
        if (e.pulse > 0.05) {
          this.drum(t, 45, e.pulse * 0.5, 0.3, e.out);
          if (e.step % 2 == 1) {
            this.synth(t, 55, 0.2, 'sawtooth', e.pulse * 0.08, 300, e.out);
          }
        }
        e.step++;
        e.next += e.pulse > 0.05 ? 0.27 : 0.75;
      }
    }
  }
  pluck(e, t, n) {
    let r = this.ctx;
    for (let [i, a] of [
      [1, 0.09],
      [2, 0.03],
      [3, 0.012],
    ]) {
      let o = r.createOscillator();
      o.type = 'sine';
      o.frequency.value = t * i;
      let s = r.createGain();
      o.connect(s).connect(n);
      s.gain.setValueAtTime(0.0001, e);
      s.gain.exponentialRampToValueAtTime(a, e + 0.008);
      s.gain.exponentialRampToValueAtTime(0.0001, e + 2.2 / i);
      o.start(e);
      o.stop(e + 2.4);
    }
  }
  stopMusic() {
    if (!this.mus) {
      return;
    }
    let e = this.mus;
    clearInterval(this.musTimer);
    e.out.gain.setTargetAtTime(0, this.now, 0.8);
    setTimeout(() => {
      for (let t of e.voices) {
        try {
          t.stop();
        } catch {}
      }
      e.out.disconnect();
    }, 4000);
    this.mus = null;
  }
}
