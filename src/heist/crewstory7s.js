/* Stage 7 "STREET RULES": tighter scenes (src/heist/crewstory7s.js).
   The stage aims at nine parts play to one part scene, so a scene keeps what has to be SEEN and gives the rest back to the player:
   - in a scene a line is held a little shorter, the beats between lines are shorter and the opening's pictures of the city go by faster
     (talk over play keeps its pace). { hold: s } in a list of lines is a beat that keeps its full length.
   - some lines leave their scene and are said over the play that follows it, in their order: the scene cuts away and the talk goes on
     at the wheel or on the way in. They are the same words. A line the player did not reach within the next two steps is not said,
     and a scene the player skipped takes its late lines with it.
   No line of the script is deleted. The lines dropped (DROP) are connecting lines of ours that the scene reads well without.
   The script's talk about petrol money (MOVED) is said on the road to the beach; if it was not said there (the save was opened at the
   restaurant, or the drive was over before the talk), it is said at the table, where the script has it.
   Loaded after the scene files. */
(function () {
  'use strict';
  const S7 = window.HCrewStory7; if (!S7) return;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const PAUSE = 0.55, GAP = 0.07, SHOT = 0.6;
  const LATE = new Set([
    'c7_0_e1', 'c7_0_y1', 'c7_0_g2',               // waking Gefen: the laugh stays in the room, the "remember when" goes on in the car
    'c7_2_y0b', 'c7_2_n1', 'c7_2_y1', 'c7_2_n2',   // the garage: said over the tuning
    'c7_2_t1', 'c7_2_y2',                           // the start line: said as the race begins
    'c7_2_y6',                                      // "go after him": said as Nehorai starts after the man with the bag
    'c7_4_d0', 'c7_4_h0',                           // the day off: said as the cars leave
    'c7_5_n1', 'c7_5_gl', 'c7_5_gq',               // the factory's plan and how we go in: said at its gate
    'c7_5_y4',                                      // "let's get out of here": said as the way out begins
  ]);
  const MOVED = new Set(['c7_4_e1', 'c7_4_n1', 'c7_4_y1']);   // queued for the road in crewstory7c.js
  const DROP = new Set([
    'c7_4_g0', 'c7_1_i5', 'c7_1_g3', 'c7_3_s2', 'c7_3_g2', 'c7_3_e3', 'c7_3_r2', 'c7_4_c1', 'c7_4_g4', 'c7_4_y4',   // ours
  ]);
  const VO_OPT = { c7_0_y1: { radio: true }, c7_2_y6: { radio: true }, c7_5_n1: { radio: true } };   // whoever is not there is heard on the phone
  const inCine = s => !!(s.$ && s.$.root && s.$.root.classList.contains('cine'));
  const quiet = () => { try { return !HLAKit.saying(); } catch (e) { return true; } };
  const two = tx => tx.indexOf('\u2069\n(');   // an English line with its translation under it
  const wasSaid = (s, key) => !!((s.saidK && s.saidK.has(key)) || (s.save && s.save.flags && s.save.flags['s' + key.slice(2)]));   // in this sitting, or in the save
  const lineDur = key => { const tx = window.t(key), ix = two(tx); return ix > 0 ? clamp(1.75 + Math.max(ix - 1, tx.length - ix - 3) * 0.058, 1.7, 7) : clamp(1.15 + tx.length * 0.058, 1.7, 7); };

  // lines for later: said over play when nothing else is being said, or at the head of the next run of lines there
  S7.late = function (list) { const Q = this.voQ || (this.voQ = []); for (const it of list) Q.push({ it: typeof it === 'number' ? it : [it[0], it[1], Object.assign({}, it[2] || {}, VO_OPT[it[1]] || {})], run: this.run }); };
  S7.lateTake = function () { const Q = this.voQ || [], L = []; while (Q.length) { const e = Q.shift(); if (this.run <= e.run + 2) L.push(e.it); } return L; };
  S7.lateClear = function () { if (this.voQ) this.voQ.length = 0; };

  // a run of lines and beats, as before: ['who', 'key', opts] | seconds | function | { hold: seconds }
  S7.lines = function (list, done) {
    const run = this.run, cut = this.cutN || 0; let i = 0;
    if (!inCine(this)) { const L = this.lateTake(); if (L.length) list = L.concat([0.3], list); }
    const wait = (sec, f) => { this.chain = { t: (this.clockT || 0) + sec, run, cut }; this.at(sec, f); };
    const next = () => {
      if (run !== this.run || cut !== (this.cutN || 0) || !this.active) return;
      if (i >= list.length) { if (done) done(); return; }
      const it = list[i++], ci = inCine(this);
      if (typeof it === 'number') { wait(this.k(ci && it <= 2 ? it * PAUSE : it), next); return; }
      if (typeof it === 'function') { try { it(); } catch (e) { console.error(e); } next(); return; }
      if (!Array.isArray(it)) { wait(this.k(it.hold || 0), next); return; }
      if (ci && DROP.has(it[1])) { next(); return; }
      if (ci && MOVED.has(it[1])) { if (wasSaid(this, it[1])) { next(); return; } const Q = this.voQ || []; for (let j = Q.length - 1; j >= 0; j--) if (Array.isArray(Q[j].it) && Q[j].it[1] === it[1]) Q.splice(j, 1); }
      else if (ci && LATE.has(it[1])) { this.late([it]); next(); return; }
      const d = this.say(it[0], it[1], it[2]); wait(Math.max(0.25, d) + (this.T.fast ? 0.03 : ci ? GAP : 0.18), next);
    };
    next();
  };

  // a line in a scene is held a little shorter than a line over play (which is read with one eye on the road)
  const say0 = S7.say;
  S7.say = function (who, key, o) {
    if (inCine(this) && !(o && (o.dur > 0 || o.bark))) { const tx = window.t(key), ix = two(tx); o = Object.assign({}, o || {}, { dur: ix > 0 ? clamp(1.3 + Math.max(ix - 1, tx.length - ix - 3) * 0.055, 1.6, 6.6) : clamp(0.75 + tx.length * 0.055, 1.5, 6.6) }); }
    if (MOVED.has(key)) { (this.saidK || (this.saidK = new Set())).add(key); if (this.save && this.save.flags) this.save.flags['s' + key.slice(2)] = 1; }
    return say0.call(this, who, key, o);
  };

  // the late lines over play: one at a time, when the screen is quiet and no running list is about to speak
  const tick0 = S7.tick;
  S7.tick = function (dt) {
    tick0.call(this, dt); const Q = this.voQ; if (!Q || !Q.length || !this.active) return;
    if (inCine(this) || this.failing || this.contOn) { this.voT = 0; this.voW = 1; return; }
    while (Q.length && this.run > Q[0].run + 2) Q.shift(); if (!Q.length) return;
    if (this.voW > 0) { this.voW -= dt; return; }
    if (!quiet()) { this.voT = 0; return; }
    this.voT = (this.voT || 0) + dt; const h = Q[0].it;
    if (typeof h === 'number') { if (this.voT >= this.k(h)) { Q.shift(); this.voT = 0.3; } return; }
    if (this.voT < 0.3) return;
    const c = this.chain, now = this.clockT || 0; if (c && c.run === this.run && c.cut === (this.cutN || 0) && c.t > now && c.t - now < lineDur(h[1]) + 0.4) return;
    Q.shift(); this.voT = 0; this.say(h[0], h[1], h[2]);
  };
  const begin0 = S7.begin; S7.begin = function (H, free) { this.voQ = []; this.voT = 0; this.voW = 0; this.chain = null; this.saidK = new Set(); return begin0.call(this, H, free); };
  // the free roam and the end card start with nothing left over from a mission
  const go0 = S7.go; S7.go = function (step) { if (step === 'world' || step === 'city' || step === 'end') this.lateClear(); return go0.apply(this, arguments); };
  // the pictures of a montage, shorter
  const shots0 = S7.shots; if (shots0) S7.shots = function (L, done) { return shots0.call(this, L.map(s => [s[0] * SHOT, s[1]]), done); };
  S7.TRIM = { LATE, DROP, MOVED, PAUSE, GAP, SHOT };
})();
