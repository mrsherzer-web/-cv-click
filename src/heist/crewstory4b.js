/* HCrewStory4 films (src/heist/crewstory4b.js) - chapter 3, mission 4 "LOS ANGELES": the films, the dialogue between the
   modules, the opening, the finale and the results of HCrewStory4. Loaded right after crewstory4.js; it adds to the
   HCrewStory4 object (Object.assign) and replaces its land / bridge / outro / results methods. Without HCrewStory4 it does
   nothing. Header = the API as built.

   WHAT IT ADDS (all on HCrewStory4; the step machine, saves and modules stay in crewstory4.js)
   - a small film kit on the HLA map (the story's own interior, mapOn()):
       flStart(o) / flStop()            a film: actors, a camera, a beat list; flStop() clears it (props go with clearProps())
       actor(id, rig, x, z, h, o)       a person in the film (walks paths with walk / run, turns, poses, the talk gesture
                                        while it is that person's line, the head turning to whoever speaks)
       walk(a, pts, v, then)            pts [[x, z], ...] at v m/s; then() at the end
       cut(spec)                        the camera: { a, b, la, lb, fov, fovB, dur, ease 'io' | 'lin' | 'out', near, far, shake,
                                        roll, fn(k, ct, out) (out.p / out.l / out.fov: a tracking shot), dof: actor id | Vector3 }
       single(id, o) / two(a, b, o) / group(ids, o)   framings computed from where people stand (no one in between, no wall)
       play(beats, done)                beats: [who, key, opts] (a line; the camera cuts to its framing when a 5th / cam is
                                        given), { cam, say, fn, wait, gap }; the speaker gets the talk gesture
       sup(text, sub) / name card       a lower-third caption on the film (places, Sunny's introduction)
   - land: the dawn over the basin (night lights fading: the basin, THE 99's streams, the sign), the title, the jet's approach
     cut between the long lens, the cockpit, the wing, the runway's edge and the roll-out (HLA.jetPath + world.jet.move), the
     taxi onto the stand, Sunny's van crossing the apron (her name card), the door and the airstair, the six down the stairs,
     the meet (singles / two-shots / the group), boarding the van, the van driving off -> 'cruise'.
   - bridge(cp, then): a short film for every checkpoint between two modules (yard: the drive to the yard at 17:00; river:
     Tooth on the Jackals' radio over the wash; tower: the reveal of COBRA TOWER at sunset, a long crane-up; heli: NESHER on
     the pad at dusk, Ido in the cockpit; war: nightfall, the gangs' war seen from the air (HLA.skirmish); orchid: the hills
     at 23:00; lift: NESHER over the open greenhouse; escape: the city at night with the POD under NESHER).
   - outro: first light at the port, NESHER on the GOLDEN PELICAN's deck, the POD opens (cash, gold, the Director's film
     reels), Sunny's cut, the Director on the reels' speaker (the hook), "to be continued", then results.
   - results(): #hresults.c4-res redesigned (he + en, desktop + phone): the crew, the time, accuracy, takedowns by faction,
     air kills, the POD's condition, the range medal, retries, score / best, and the take as a ledger (Sunny's cut, Gefen's
     debt, the interest, the camel, what is left, per head); buttons menu / free roam.

   DIFFERENCES / NOTES
   - All films run on the HLA map (HLA.world) through the story's map interior; with no map they fall back to the old
     cards of crewstory4.js (holdCard / bridge over black).
   - Close shots set camera.near to 0.25-0.3 (the map's own near is 1); the story restores near / far / fov at every black
     hold and at stop().
   - HSky4 owns everything inside the air segments; the bridges only show NESHER as a prop of the story's own
     (HFly.heli('nesher')) and never touch HFly's state. Every prop / rig of a film is removed at the next holdBlack().
   - Lines are HLAKit.say lines; the speaker's 'talk' blend and the listeners' head turns are the story's (HModels poses).
*/
(function () {
  'use strict';
  const S4 = window.HCrewStory4;
  if (!S4 || typeof I18N === 'undefined') return;

  Object.assign(I18N.he, {
    // supers
    c4f_sup1: 'לוס אנג׳לס · 06:12', c4f_sup2: 'כביש 99', c4f_sup3: 'אורכיד הילס', c4f_sup4: 'נמל התעופה ואן דורה',
    c4f_sunnyN: 'סאני וגה', c4f_sunnyR: 'מכונאית · מתקנת · נושה',
    // the approach (PA + the cabin)
    c4f_la1: 'גבירותיי ורבותיי, מתחילים בהנמכה ללוס אנג׳לס. השעה שש ועשרים, שמונה עשרה מעלות בחוץ, וחשבון הדלק נשלח לגפן.',
    c4f_la2: 'מי אישר את הכריזה הזאת?',
    c4f_la3: 'שש בבוקר? בבית עכשיו ארבע אחר הצהריים. הגוף שלי רוצה שקשוקה ושנ״צ באותו זמן.',
    c4f_la4: 'גפן, תזכיר לי שוב למה טסנו חצי עולם?', c4f_la5: 'עסקים. ושמש. בעיקר עסקים.',
    c4f_la6: 'בפעם האחרונה שאמרת "עסקים", מצאנו את עצמנו על המטוס הזה בשתיים בלילה.', c4f_la7: 'ותראה כמה נהנינו.',
    c4f_la8: 'עידו. אתה לא זה שמנחית אותנו, נכון?', c4f_la9: 'לא. אבל אני יושב ממש קרוב למי שכן.',
    c4f_la10: 'ברוכים הבאים ללוס אנג׳לס. העיר היחידה בעולם שבה אף אחד לא מכיר אותי.',
    c4f_la11: 'שמור את המשפט הזה. יש לי הרגשה שהוא הולך להזדקן רע.',
    c4f_la12: 'מחיאות כפיים לטייס!', c4f_la13: 'אין צורך למחוא כפיים. זה מטוס פרטי. אתם השישה היחידים פה.',
    c4f_la14: 'אנחנו מוחאים כפיים מתוך הרגל. זה גנטי.',
    c4f_la15: 'מי אוסף אותנו?', c4f_la16: 'סאני. חברה ותיקה. היא תעזור לנו.',
    c4f_la17: 'חברה ותיקה, או עוד מישהי שאתה חייב לה כסף?', c4f_la18: '…למה זה חייב להיות או-או?',
    // the meet on the apron
    c4f_m1: 'גפן.', c4f_m2: 'סאני! איזה כיף לראות אותך! התגעגעתי!',
    c4f_m3: 'אני לא התגעגעתי. ספרתי. ארבע שנים, שבעה חודשים ושמונה עשר אלף דולר.', c4f_m4: 'אני כבר אוהב אותה.',
    c4f_m5: 'פלוס ריבית. פלוס הפעם ההיא עם הגמל.', c4f_m6: 'איזה גמל?', c4f_m7: 'אל תשאל על הגמל.', c4f_m8: 'הגמל שואל עליך.',
    c4f_m9: 'למה הוא יחף?', c4f_m10: 'הוא תמיד יחף.', c4f_m11: 'הנעליים שלי נשארו בארץ. הן מפחדות לטוס.',
    c4f_m12: 'גפן אמר שיש לך עבודה בשבילנו.',
    c4f_m13: 'יש לי עבודה. אתם סוגרים לי את החוב שלו, ואם תשרדו, אולי גם תרוויחו משהו.',
    c4f_m14: '"אם תשרדו"?', c4f_m15: 'ביטוי. בערך. לוואן.', c4f_m16: 'אני נוהג. מפתחות.',
    c4f_m17: 'תשמור עליו. הוא מבוגר ממך ואמין יותר ממנו.', c4f_m18: 'אני עומד פה.', c4f_m19: 'בגלל זה אמרתי את זה בקול.',
  });
  Object.assign(I18N.en, {
    c4f_sup1: 'LOS ANGELES · 06:12', c4f_sup2: 'THE 99', c4f_sup3: 'ORCHID HILLS', c4f_sup4: 'VAN DORA EXECUTIVE AIRPORT',
    c4f_sunnyN: 'SUNNY VEGA', c4f_sunnyR: 'Mechanic · fixer · creditor',
    c4f_la1: 'Ladies and gentlemen, we have begun our descent into Los Angeles. Local time six twenty, eighteen degrees outside, and the fuel bill has been sent to Gefen.',
    c4f_la2: 'Who approved that announcement?',
    c4f_la3: 'Six in the morning? Back home it\'s four in the afternoon. My body wants shakshuka and a nap at the same time.',
    c4f_la4: 'Gefen, remind me again why we flew halfway round the world?', c4f_la5: 'Business. And sunshine. Mostly business.',
    c4f_la6: 'The last time you said "business", we ended up on this plane at two in the morning.', c4f_la7: 'And look how much fun we had.',
    c4f_la8: 'Ido. You\'re not the one landing this, right?', c4f_la9: 'No. But I\'m sitting really close to the guy who is.',
    c4f_la10: 'Welcome to Los Angeles. The one city in the world where nobody knows me.',
    c4f_la11: 'Hold on to that sentence. I have a feeling it\'s going to age badly.',
    c4f_la12: 'A round of applause for the pilot!', c4f_la13: 'No need to clap. This is a private jet. You six are the only ones on board.',
    c4f_la14: 'We clap out of habit. It\'s genetic.',
    c4f_la15: 'Who\'s picking us up?', c4f_la16: 'Sunny. An old friend. She\'ll help us.',
    c4f_la17: 'An old friend, or one more person you owe money to?', c4f_la18: '…Why does it have to be one or the other?',
    c4f_m1: 'Gefen.', c4f_m2: 'Sunny! So good to see you! I missed you!',
    c4f_m3: 'I didn\'t miss you. I counted. Four years, seven months and eighteen thousand dollars.', c4f_m4: 'I love her already.',
    c4f_m5: 'Plus interest. Plus that time with the camel.', c4f_m6: 'What camel?', c4f_m7: 'Don\'t ask about the camel.', c4f_m8: 'The camel asks about you.',
    c4f_m9: 'Why is he barefoot?', c4f_m10: 'He\'s always barefoot.', c4f_m11: 'My shoes stayed home. They\'re afraid of flying.',
    c4f_m12: 'Gefen says you have a job for us.',
    c4f_m13: 'I have a job. You clear his debt for me, and if you survive it, you might even make something.',
    c4f_m14: '"If we survive"?', c4f_m15: 'Figure of speech. More or less. In the van.', c4f_m16: 'I\'m driving. Keys.',
    c4f_m17: 'Be nice to it. It\'s older than you and more reliable than him.', c4f_m18: 'I\'m standing right here.', c4f_m19: 'That\'s why I said it out loud.',
  });

  const IDS = S4.IDS;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k);
  const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
  const HEAD = 3, SPINE = 2;
  const ORIG = { mapCam: S4.mapCam, holdBlack: S4.holdBlack, ui: S4.ui, stop: S4.stop, bridge: S4.bridge };

  Object.assign(S4, {
    /* ======================================================================= the film kit */
    // a film on the map interior: { preset, time (s to ease to it), cams? } -> the film state (this.fl) or null without a map
    flStart(o) {
      o = o || {};
      if (!this.mapOn({ preset: o.preset || null, cams: [] })) return null;
      if (o.preset && o.ease) { try { HLA.setTime(o.from || o.preset, 0); HLA.setTime(o.preset, o.ease); } catch (e) {} }
      const T = this.H.T;
      this.fl = { t: 0, ct: 0, cam: null, actors: [], by: {}, speaker: null, talkT: 0, yfn: o.yfn || null, tick: null, amb: o.amb || null, ambT: 0,
        fv: this._fv || (this._fv = new T.Vector3()), out: { p: [0, 0, 0], l: [0, 0, 0], fov: 50, roll: 0 }, dofOn: null };
      this.sceneTick = dt => this.flTick(dt);
      return this.fl;
    },
    flStop() {
      const F = this.fl; this.fl = null;
      if (F) for (const a of F.actors) { try { const r = a.rig; if (r && r.lookAt && r.hd) r.lookAt(null); } catch (e) {} }
      this.cineFx(null);
      if (this.$ && this.$.sup) this.$.sup.classList.remove('on');
    },
    cineFx(o) { if (window.HReal && HReal.on && HReal.cine) { try { if (o) HReal.cine(o); else HReal.cine({ snap: false }); } catch (e) {} } },
    actor(id, rig, x, z, h, o) {
      const F = this.fl, W = this.world(); if (!F || !W || !rig) return null; o = o || {};
      const a = { id, rig, x, z, h: h || 0, y: 0, path: null, pi: 0, v: 1.35, wt: Math.random() * 2, pose: o.pose || 'idle', pk: o.pk === undefined ? 1 : o.pk,
        ph: o.ph === undefined ? Math.random() * 4 : o.ph, face: o.face === undefined ? null : o.face, look: null, hy: 0, tw: 0, hide: !!o.hide, fixY: o.y,
        talkMask: o.talkMask || 'upper', poseFn: o.poseFn || null, then: null, hh: (rig.height || 1.75) * 0.93, run: false };
      const g = rig.group; if (g.parent !== W.scene) { if (g.parent) g.parent.remove(g); W.scene.add(g); }
      g.visible = !a.hide; g.position.set(x, a.fixY !== undefined ? a.fixY : W.ground(x, z), z); g.rotation.set(0, a.h, 0);
      F.actors.push(a); F.by[id] = a;
      return a;
    },
    walk(a, pts, v, then) { if (!a) return; a.path = pts.map(p => [p[0], p[1]]); a.pi = 0; a.v = v || 1.35; a.then = then || null; a.run = a.v > 2.6; },
    yOf(a, W) { const F = this.fl; if (a.fixY !== undefined) return a.fixY; if (F && F.yfn) { const y = F.yfn(a.x, a.z); if (y !== undefined && y !== null) return y; } return W.ground(a.x, a.z); },
    headOf(a, out) { out = out || [0, 0, 0]; out[0] = a.x; out[1] = a.y + a.hh; out[2] = a.z; return out; },
    bl(rig, n, tt, k, w, mask) { try { if (rig.blendPose) rig.blendPose(n, tt, k, w, mask); else if (HModels.blendPose) HModels.blendPose(rig, n, tt, k, w, mask); } catch (e) {} },
    flTick(dt) {
      const F = this.fl, W = this.world(); if (!F || !W) return;
      F.t += dt; F.ct += dt; F.talkT = Math.max(0, F.talkT - dt);
      if (F.tick) { try { F.tick(dt, F.t); } catch (e) { console.error(e); F.tick = null; } }
      for (const a of F.actors) { try { this.actTick(a, dt, F, W); } catch (e) { console.error(e); a.hide = true; } }
      F.ambT -= dt; if (F.amb && F.ambT <= 0 && window.HAudio && HAudio.ambience) { F.ambT = 1; try { HAudio.ambience(F.amb[0], F.amb[1]); } catch (e) {} }
    },
    actTick(a, dt, F, W) {
      const r = a.rig, g = r && r.group; if (!g) return;
      g.visible = !a.hide; if (a.hide) return;
      let moving = false;
      if (a.path) {
        const p = a.path[a.pi], dx = p[0] - a.x, dz = p[1] - a.z, d = Math.hypot(dx, dz), st = a.v * dt;
        if (d <= st) { a.x = p[0]; a.z = p[1]; a.pi++; if (a.pi >= a.path.length) { a.path = null; const f = a.then; a.then = null; if (f) { try { f(a); } catch (e) { console.error(e); } } } }
        else { a.x += dx / d * st; a.z += dz / d * st; const want = Math.atan2(dx, dz); a.h += wrapA(want - a.h) * Math.min(1, dt * 9); }
        moving = !!a.path || d > st;
      } else if (a.face !== null && a.face !== undefined) {
        let want = a.h;
        if (typeof a.face === 'number') want = a.face; else { const f = a.face, fx = f.x !== undefined ? f.x : f[0], fz = f.z !== undefined ? f.z : f[2]; if (Math.hypot(fx - a.x, fz - a.z) > 0.3) want = Math.atan2(fx - a.x, fz - a.z); }
        a.h += wrapA(want - a.h) * Math.min(1, dt * 3.2);
      }
      a.y = this.yOf(a, W);
      g.position.set(a.x, a.y, a.z); g.rotation.set(0, a.h, 0);
      const tt = F.t + a.ph;
      try {
        if (moving) { a.wt += dt * (a.run ? 1 : a.v / 1.35); r.setPose(a.run ? 'run' : 'walk', a.wt, 1); }
        else if (a.poseFn) a.poseFn(a, tt, r);
        else r.setPose(a.pose, tt, a.pk);
      } catch (e) {}
      // the talk gesture while it is this person's line
      const talking = F.speaker === a.id && F.talkT > 0;
      a.tw = clamp(a.tw + (talking ? 4 : -3) * dt, 0, 1);
      if (a.tw > 0.02 && !moving && a.talkMask) this.bl(r, 'talk', tt, 0.9, a.tw * 0.85, a.talkMask);
      // the head turns to whoever speaks (or a.look)
      let tg = a.look; if (!tg && F.speaker && F.speaker !== a.id && F.talkT > 0) tg = F.by[F.speaker] || null;
      let yaw = 0;
      if (tg && !moving) { const tx = tg.x !== undefined ? tg.x : tg[0], tz = tg.z !== undefined ? tg.z : tg[2]; if (Math.hypot(tx - a.x, tz - a.z) < 14) yaw = clamp(wrapA(Math.atan2(tx - a.x, tz - a.z) - a.h), -1.15, 1.15); }
      a.hy += (yaw - a.hy) * Math.min(1, dt * 4);
      if (r.hd && r.lookAt) {
        if (tg && !moving && Math.abs(yaw) > 0.01) { const v = a._lv || (a._lv = new this.H.T.Vector3()); const ty = tg.y !== undefined ? tg.y + (tg.hh || 1.6) : tg[1]; v.set(tg.x !== undefined ? tg.x : tg[0], ty, tg.z !== undefined ? tg.z : tg[2]); r.lookAt(v, 0.85); }
        else r.lookAt(null);
      } else if (r.bones && Math.abs(a.hy) > 0.002) {
        const b = r.bones; if (b[HEAD]) b[HEAD].rotation.y += a.hy * 0.7; if (b[SPINE]) b[SPINE].rotation.y += a.hy * 0.3;
      }
    },
    // the camera of the film (called from mapCam)
    cut(spec) {
      const F = this.fl; if (!F) return;
      F.cam = spec || null; F.ct = 0;
      if (spec && spec.dof && this.H.q === 'high') { F.dofOn = spec.dof; const a = typeof spec.dof === 'string' ? F.by[spec.dof] : null; if (a) F.fv.set(a.x, a.y + a.hh, a.z); else if (spec.dof.isVector3) F.fv.copy(spec.dof); this.cineFx({ dof: { focus: F.fv, range: spec.dofR || 2.2, max: spec.dofMax || 5 }, ease: 0.9, snap: true }); }
      else { F.dofOn = null; this.cineFx({ snap: true }); }
    },
    flCam(dt, c) {
      const F = this.fl, W = this.world(), cm = F && F.cam; if (!cm || !W) return false;
      const k = clamp(F.ct / Math.max(0.01, cm.dur || 6), 0, 1), e = cm.ease === 'lin' ? k : cm.ease === 'out' ? 1 - (1 - k) * (1 - k) : cm.ease === 'in' ? k * k : ease(k);
      const o = F.out; o.roll = cm.roll || 0;
      if (cm.fn) { o.fov = cm.fov || 45; cm.fn(e, F.ct, o, k); }
      else {
        const a = cm.a, b = cm.b || a, la = cm.la, lb = cm.lb || la;
        for (let i = 0; i < 3; i++) { o.p[i] = lerp(a[i], b[i], e); o.l[i] = lerp(la[i], lb[i], e); }
        o.fov = cm.fovB ? lerp(cm.fov || 45, cm.fovB, e) : cm.fov || 45;
      }
      if (cm.shake) { const s = cm.shake, t = F.t; o.l[0] += (Math.sin(t * 1.31) + Math.sin(t * 2.71) * 0.5) * s; o.l[1] += (Math.sin(t * 1.73 + 1) + Math.sin(t * 3.1) * 0.4) * s * 0.7; o.l[2] += Math.sin(t * 1.07 + 2) * s; }
      if (!cm.noClamp) { const gy = W.ground(o.p[0], o.p[2]) + 0.35; if (o.p[1] < gy) o.p[1] = gy; }
      c.position.set(o.p[0], o.p[1], o.p[2]); c.up.set(0, 1, 0); c.lookAt(o.l[0], o.l[1], o.l[2]);
      if (o.roll) c.rotateZ(o.roll);
      const near = cm.near || W.view.near, far = cm.far || W.view.far;
      if (Math.abs(c.fov - o.fov) > 0.01 || c.near !== near || c.far !== far) { c.fov = o.fov; c.near = near; c.far = far; c.updateProjectionMatrix(); }
      if (F.dofOn) { const d = F.dofOn; if (typeof d === 'string') { const a = F.by[d]; if (a) F.fv.set(a.x, a.y + a.hh, a.z); } else if (d.isVector3) F.fv.copy(d); }
      this.focus.x = o.l[0]; this.focus.y = o.l[1]; this.focus.z = o.l[2];
      return true;
    },
    mapCam(dt, c) { if (this.fl && this.fl.cam) { this.flCam(dt, c); return; } return ORIG.mapCam.call(this, dt, c); },
    holdBlack() { this.flStop(); this.loopsOff(); this.supOff(); const W = this.world(); if (W && W.jet && W.jet.park) { try { W.jet.park(); } catch (e) {} } return ORIG.holdBlack.call(this); },
    stop() { this.flStop(); this.loopsOff(); return ORIG.stop.call(this); },
    ui() {
      ORIG.ui.call(this);
      if (!document.getElementById('c4f-style')) { const st = document.createElement('style'); st.id = 'c4f-style'; st.textContent = this.CSSF; document.head.appendChild(st); }
      const $ = this.$; if (!$ || !$.root) return;
      const d = document.createElement('div'); d.className = 'c4-sup'; d.innerHTML = '<b></b><span></span>'; $.root.appendChild(d);
      $.sup = d; $.supT = d.querySelector('b'); $.supS = d.querySelector('span');
    },
    // framings from where people are: a close single on one person, a two-shot, the group
    blocked(p, h, skip) {
      const F = this.fl; if (!F) return false;
      const dx = h[0] - p[0], dy = h[1] - p[1], dz = h[2] - p[2], L = Math.hypot(dx, dy, dz) || 1;
      for (const a of F.actors) {
        if (a.hide || skip.indexOf(a.id) >= 0) continue;
        for (const yy of [a.hh, a.hh * 0.72]) {
          const qx = a.x - p[0], qy = a.y + yy - p[1], qz = a.z - p[2], s = clamp((qx * dx + qy * dy + qz * dz) / (L * L), 0, 1);
          if (s > 0.92) continue; const ex = qx - dx * s, ey = qy - dy * s, ez = qz - dz * s; if (Math.hypot(ex, ey, ez) < 0.36) return true;
        }
      }
      const W = this.world(); if (W && W.ray) { try { const v = this._rv || (this._rv = { x: 0, y: 0, z: 0 }), dd = this._rd || (this._rd = { x: 0, y: 0, z: 0 }); v.x = h[0]; v.y = h[1]; v.z = h[2]; dd.x = -dx / L; dd.y = -dy / L; dd.z = -dz / L; const r = W.ray(v, dd, L); if (r && r.t < L - 0.2) return true; } catch (e) {} }
      return false;
    },
    single(id, o) {
      o = o || {};
      const F = this.fl; if (!F) return null; const a = F.by[id]; if (!a) return null;
      // whom they talk to: o.to, else the nearest other person in front of them, else straight ahead
      let to = o.to ? F.by[o.to] : null;
      if (!to) { let best = 1e9; for (const b of F.actors) { if (b === a || b.hide) continue; const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), f = (dx * Math.sin(a.h) + dz * Math.cos(a.h)) / (d || 1); const sc = d * (1.6 - f); if (sc < best && d < 9) { best = sc; to = b; } } }
      const hd = this.headOf(a), dir = to ? Math.atan2(to.x - a.x, to.z - a.z) : a.h, pd = to ? Math.hypot(to.x - a.x, to.z - a.z) : 4;
      const d = clamp(o.d || Math.min(2.5, pd * 0.62), 1.1, 3.2), hF = o.frame || 0.95;
      let side = o.side || (this._side = -(this._side || 1)), pos = null, dist = d;
      const angs = [o.ang || 0.42, 0.62, 0.84, 0.25, 1.05, 1.3];
      for (let tries = 0; tries < angs.length * 2 && !pos; tries++) {
        const an = dir + side * angs[tries >> 1], p = [hd[0] + Math.sin(an) * d, hd[1] - 0.03 + (o.dy || 0), hd[2] + Math.cos(an) * d];
        if (!this.blocked(p, hd, [a.id]) && !this.behind(p, hd)) pos = p; else side = -side;
      }
      if (!pos) { for (const dd of [1.6, 1.25]) { const an = dir + side * 0.3, p = [hd[0] + Math.sin(an) * dd, hd[1] - 0.03, hd[2] + Math.cos(an) * dd]; if (!this.blocked(p, hd, [a.id])) { pos = p; dist = dd; break; } } }
      if (!pos) { const an = dir + side * 0.3; dist = 1.25; pos = [hd[0] + Math.sin(an) * dist, hd[1] - 0.03, hd[2] + Math.cos(an) * dist]; }
      const fov = 2 * Math.atan(hF / 2 / dist) * 180 / Math.PI;
      const ox = pos[0] - hd[0], oz = pos[2] - hd[2], push = o.push === undefined ? 0.06 : o.push;
      return { dur: o.dur || 8, near: 0.25, dof: a.id, dofR: 1.8, fov, ease: 'lin', shake: o.shake === undefined ? 0.006 : o.shake,
        fn: (k, ct, out) => { const h = this.headOf(a, this._hd || (this._hd = [0, 0, 0])), s = 1 - push * k; out.p[0] = h[0] + ox * s; out.p[1] = h[1] - 0.03 + (o.dy || 0); out.p[2] = h[2] + oz * s; out.l[0] = h[0]; out.l[1] = h[1] - 0.09 - (o.low || 0); out.l[2] = h[2]; out.fov = fov; } };
    },
    // something big and near right behind the subject (F.avoid: [{ x, y, z, r }]) makes a bad background
    behind(p, h) {
      const F = this.fl; if (!F || !F.avoid) return false;
      const dx = h[0] - p[0], dy = h[1] - p[1], dz = h[2] - p[2], L = Math.hypot(dx, dy, dz) || 1;
      for (const v of F.avoid) {
        const qx = v.x - p[0], qy = v.y - p[1], qz = v.z - p[2], D = Math.hypot(qx, qy, qz) || 1; if (D > (v.far || 26)) continue;
        const c = (qx * dx + qy * dy + qz * dz) / (D * L); if (c > Math.cos(Math.atan((v.r + 1.4) / D) + 0.2)) return true;
      }
      return false;
    },
    two(ia, ib, o) {
      o = o || {};
      const F = this.fl; if (!F) return null; const A = F.by[ia], B = F.by[ib]; if (!A || !B) return null;
      const mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2, sep = Math.hypot(B.x - A.x, B.z - A.z) || 1, ny = (A.y + B.y) / 2 + Math.min(A.hh, B.hh) - 0.12;
      const nx = -(B.z - A.z) / sep, nz = (B.x - A.x) / sep, d = clamp((sep + 1.6) / (2 * Math.tan(0.36)), 2.4, 8);
      let side = o.side || 1, pos = null;
      for (let tries = 0; tries < 4 && !pos; tries++) {
        const sw = tries > 1 ? 0.35 * (tries === 2 ? 1 : -1) : 0, ca = Math.cos(sw), sa = Math.sin(sw), vx = nx * ca - nz * sa, vz = nx * sa + nz * ca;
        const p = [mx + vx * d * side, ny + (o.dy || 0.05), mz + vz * d * side];
        if (!this.blocked(p, [mx, ny, mz], [ia, ib])) pos = p; else side = -side;
      }
      if (!pos) pos = [mx + nx * d, ny, mz + nz * d];
      return { dur: o.dur || 8, near: 0.3, fov: o.fov || 40, ease: 'lin', shake: 0.008, dof: null,
        fn: (k, ct, out) => { out.p[0] = pos[0] + (mx - pos[0]) * 0.05 * k; out.p[1] = pos[1]; out.p[2] = pos[2] + (mz - pos[2]) * 0.05 * k; out.l[0] = (A.x + B.x) / 2; out.l[1] = ny - 0.08; out.l[2] = (A.z + B.z) / 2; out.fov = o.fov || 40; } };
    },
    group(ids, o) {
      o = o || {};
      const F = this.fl; if (!F) return null; const L = (ids || F.actors.map(a => a.id)).map(i => F.by[i]).filter(a => a && !a.hide); if (!L.length) return null;
      let cx = 0, cz = 0, cy = 0; for (const a of L) { cx += a.x; cz += a.z; cy += a.y + a.hh; } cx /= L.length; cz /= L.length; cy /= L.length;
      let R = 0.8; for (const a of L) R = Math.max(R, Math.hypot(a.x - cx, a.z - cz) + 0.5);
      const fov = o.fov || 42, d = clamp(R / Math.tan(fov * Math.PI / 360) * 1.05, 3, 30), hdg = o.from !== undefined ? o.from : 0, up = o.up === undefined ? 1.2 : o.up;
      const p = [cx + Math.sin(hdg) * d, cy + up, cz + Math.cos(hdg) * d], dr = o.drift || 0;
      return { dur: o.dur || 8, near: 0.3, fov, ease: 'lin', shake: 0.01,
        fn: (k, ct, out) => { out.p[0] = p[0] + Math.cos(hdg) * dr * k; out.p[1] = p[1]; out.p[2] = p[2] - Math.sin(hdg) * dr * k; out.l[0] = cx; out.l[1] = cy - 0.35 - (o.low || 0); out.l[2] = cz; out.fov = fov; } };
    },
    camOf(spec, who) {
      if (!spec) return null;
      if (typeof spec === 'function') return spec();
      if (typeof spec !== 'string') return spec;
      if (spec === 'single') return this.single(who);
      if (spec.indexOf('single:') === 0) return this.single(spec.slice(7));
      if (spec.indexOf('two:') === 0) { const p = spec.slice(4).split(','); return this.two(p[0], p[1]); }
      if (spec === 'group') return this.group();
      return null;
    },
    // the beat runner: lines, cuts, waits, events (each beat after the previous one is over)
    line(who, key, o) {
      const d = this.say(who, key, o); const F = this.fl; if (F) { F.speaker = who; F.talkT = Math.max(0, d - 0.25); } return d;
    },
    play(beats, done, delay) {
      const run = this.run; let i = 0;
      const next = () => {
        if (run !== this.run) return;
        if (i >= beats.length) { if (done) done(); return; }
        const b = beats[i++]; let d = 0, gap = 0.28;
        try {
          if (!b) gap = 0;
          else if (typeof b === 'function') { b(); gap = 0; }
          else if (Array.isArray(b)) { if (b[3]) { const c = this.camOf(b[3], b[0]); if (c) this.cut(c); } d = this.line(b[0], b[1], b[2]); if (b[4] !== undefined) gap = b[4]; }
          else {
            gap = b.gap !== undefined ? b.gap : 0;
            if (b.fn) b.fn();
            if (b.cam) { const c = this.camOf(b.cam, b.say && b.say[0]); if (c) this.cut(c); }
            if (b.say) { d = this.line(b.say[0], b.say[1], b.say[2]); if (b.gap === undefined) gap = 0.28; }
            if (b.wait !== undefined) d = Math.max(d, this.k(b.wait));
          }
        } catch (e) { console.error(e); }
        this.at(d + this.k(gap), next);
      };
      this.at(this.k(delay || 0), next);
    },
    // a caption on the film: a place / a name card (o.name = the big line, o.sub, o.side 'l' | 'r')
    sup(text, sub, sec, cls) {
      const $ = this.$; if (!$ || !$.sup) return; const run = this.run;
      $.supT.textContent = text || ''; $.supS.textContent = sub || ''; $.sup.className = 'c4-sup on' + (cls ? ' ' + cls : '');
      this.at(this.k(sec || 4), () => { if (this.$ && run === this.run) this.$.sup.classList.remove('on'); });
    },
    supOff() { if (this.$ && this.$.sup) this.$.sup.classList.remove('on'); },
    // a plain mesh group of the story's own, freed with the props
    own(group) { const W = this.world(); if (!W || !group) return group; W.scene.add(group); this.props.push({ group, _own: true, dispose: () => group.traverse(o => { if (o.isMesh) { try { o.geometry.dispose(); } catch (e) {} } }) }); return group; },
    kitMesh(build, mat) { if (!window.HLAKit || !HLAKit.geo) return null; try { const g = HLAKit.geo(); build(g); const m = HLAKit.mesh(g, mat || 'paint'); m.castShadow = true; m.receiveShadow = true; return m; } catch (e) { console.error(e); return null; } },
    vehicleProp(kind, o) { const W = this.world(); if (!W || !window.HLAKit) return null; try { const v = HLAKit.vehicle(kind, o || {}); v._own = true; W.scene.add(v.group); this.props.push(v); return v; } catch (e) { console.error(e); return null; } },
    heliProp(kind, o) { const W = this.world(); if (!W || !window.HFly || !HFly.heli) return null; try { const r = HFly.heli(kind, Object.assign({ H: this.H }, o || {})); if (!r) return null; r._own = true; W.scene.add(r.group); this.props.push(r); return r; } catch (e) { console.error(e); return null; } },
    fxOf() { const W = this.world(); try { return W && window.HLAKit ? HLAKit.fx(W.scene) : null; } catch (e) { return null; } },
    // a positional engine loop the film owns (stopped at the next film / hold)
    loopOn(name, o) { if (!window.HAudio || !HAudio.loop) return null; try { const h = HAudio.loop(name, o); if (h) (this._loops || (this._loops = [])).push(h); return h; } catch (e) { return null; } },
    loopsOff() { for (const h of this._loops || []) { try { h.stop(0.4); } catch (e) {} } this._loops = []; },
  });
  /* ============================================================================ step 1: the opening (land) */
  const J = { x: 2770, z: 1160, h: -Math.PI / 2 }, RX = 2950;
  const DOOR_Z = 10;                       // the airstair door: local x +1.3 (the jet's left side), local z 10
  const VAN = { x: 2749, z: 1181.2, h: Math.PI / 2 }, SUN = { x: 2750.2, z: 1179.85 };
  const SPOT = { gefen: [2751.0, 1177.5], yoav: [2752.7, 1177.25], hadar: [2748.9, 1177.0], ido: [2753.9, 1178.35], nehorai: [2747.6, 1178.25], dolev: [2750.1, 1175.85] };
  // the jet's local -> world (rotation y = h only, on the stand)
  const jw = (lx, lz) => [J.x + lx * Math.cos(J.h) + lz * Math.sin(J.h), J.z - lx * Math.sin(J.h) + lz * Math.cos(J.h)];
  Object.assign(S4, {
    CSSF: `
    #c4-ui .c4-sup { position:absolute; left:5%; top:calc(7.5vh + 18px); opacity:0; transform:translateX(-12px); transition:opacity .7s, transform .7s; text-shadow:0 2px 10px rgba(0,0,0,.85); }
    [dir="rtl"] #c4-ui .c4-sup { left:auto; right:5%; text-align:right; transform:translateX(12px); }
    #c4-ui .c4-sup.on { opacity:1; transform:none; }
    #c4-ui .c4-sup b { display:block; font:700 clamp(12px, 2.3vh, 17px)/1.2 var(--body, system-ui); letter-spacing:6px; text-transform:uppercase; color:#fff; }
    #c4-ui .c4-sup span { display:block; font:500 clamp(11px, 1.9vh, 14px)/1.3 var(--body, system-ui); letter-spacing:2px; opacity:.75; margin-top:3px; }
    #c4-ui .c4-sup b::before { content:''; display:inline-block; width:26px; height:2px; background:#ffc94a; vertical-align:middle; margin-inline-end:10px; }
    #c4-ui .c4-sup.name { top:auto; bottom:calc(7.5vh + 26%); }
    #c4-ui .c4-sup.name b { font:400 clamp(34px, 7.4vh, 66px)/1 'Bebas Neue','Secular One',sans-serif; letter-spacing:5px; color:#ffb35c; text-transform:none; }
    [dir="rtl"] #c4-ui .c4-sup.name b { font-family:'Secular One','Bebas Neue',sans-serif; letter-spacing:1px; }
    #c4-ui .c4-sup.name b::before { display:none; }
    #c4-ui .c4-sup.name span { font:700 clamp(12px, 2.2vh, 16px)/1.2 var(--body, system-ui); letter-spacing:4px; text-transform:uppercase; opacity:.92; margin-top:6px; border-top:2px solid #ffc94a; padding-top:6px; display:inline-block; }
    `,
    // the airstair (it unfolds from the door), the doorway, the landing lights: children of the map's jet
    jetKit(W) {
      const T = this.H.T, jg = W.jet && W.jet.group; if (!jg) return null;
      const kit = { stairP: null, lights: null };
      const st = this.kitMesh(g => {
        const L = 3.62, n = 8;
        g.col('#cfd2d6').rm(0.45, 0.6);
        g.box(L / 2, -0.06, 0.37, L, 0.05, 0.05); g.box(L / 2, -0.06, -0.37, L, 0.05, 0.05);   // stringers
        for (let i = 0; i < n; i++) { const x = (i + 0.6) * L / n; g.push().tr(x, 0, 0).rz(0.588).box(0, -0.02, 0, 0.27, 0.035, 0.72).pop(); }
        g.col('#2b2e33').rm(0.6, 0.4);
        for (const zz of [0.39, -0.39]) { g.push().tr(0, 0, zz).rz(0).box(L / 2, 0.86, 0, L, 0.035, 0.035).pop(); for (let i = 1; i < 5; i++) g.box(i * L / 5, 0.0, zz, 0.025, 0.86, 0.025); }
      }, 'paint');
      if (st) { const piv = new T.Group(); piv.position.set(1.28, 2.03, DOOR_Z); piv.add(st); piv.rotation.z = 1.35; jg.add(piv); kit.stairP = piv; this.props.push({ group: piv, _own: true, dispose: () => { try { st.geometry.dispose(); } catch (e) {} } }); }
      // the doorway: a dark strip that follows the hull's curve (radius 1.3 round y 2.9 here)
      const dw = this.kitMesh(g => { g.col('#101215').rm(0.8, 0.1); const ys = [2.03, 2.4, 2.8, 3.2, 3.58]; for (let i = 0; i < ys.length - 1; i++) { const y0 = ys[i], y1 = ys[i + 1], x0 = Math.sqrt(Math.max(0, 1.69 - (y0 - 2.9) * (y0 - 2.9))) + 0.012, x1 = Math.sqrt(Math.max(0, 1.69 - (y1 - 2.9) * (y1 - 2.9))) + 0.012; g.quad([x0, y0, DOOR_Z + 0.43], [x0, y0, DOOR_Z - 0.43], [x1, y1, DOOR_Z - 0.43], [x1, y1, DOOR_Z + 0.43]); } }, 'paint2');
      if (dw) { dw.visible = false; jg.add(dw); kit.door = dw; this.props.push({ group: dw, _own: true, dispose: () => { try { dw.geometry.dispose(); } catch (e) {} } }); }
      // the landing lights (nose gear, wing roots): on for the approach and the taxi
      const ll = this.kitMesh(g => { g.col('#fff6e0').rm(0.3, 0, 7, 0); g.box(0, 1.05, 10.95, 0.34, 0.22, 0.08); for (const x of [-2.3, 2.3]) g.box(x, 2.05, 2.62, 0.4, 0.16, 0.08); }, 'paint');
      if (ll) { ll.castShadow = false; jg.add(ll); kit.lights = ll; this.props.push({ group: ll, _own: true, dispose: () => { try { ll.geometry.dispose(); } catch (e) {} } }); }
      return kit;
    },
    jetLocal(lx, ly, lz, out) { const W = this.world(), jg = W && W.jet && W.jet.group; out = out || [0, 0, 0]; if (!jg) return out; const v = this._jv || (this._jv = new this.H.T.Vector3()); v.set(lx, ly, lz); jg.updateMatrixWorld(true); jg.localToWorld(v); out[0] = v.x; out[1] = v.y; out[2] = v.z; return out; },
    openLand() {
      this.setStep('land');
      const W = this.world();
      const F = W && this.flStart({ preset: 'dawn', from: 'night', ease: 24, amb: [0.35, { la: 0.6 }] });
      if (!F) { this.holdCard('land', 4, () => this.finish('land')); return; }
      const run = this.run, H = this.H, T = H.T, fx = this.fxOf(), fast = this.T.fast;
      try { HLA.setTime('night', 0); HLA.setTime('dawn', fast ? 3 : 26); } catch (e) {}
      this.music('la_dawn', 0); this.cine(true); HHud.fade(0, 2.2);
      const kit = this.jetKit(W) || {};
      // the jet: on its approach (jt = HLA.jetPath time), then taxiing onto the stand, then parked
      const jet = { mode: 'path', t: 0, rate: 1, j0: 0, j1: 22, tt: 0, td: false, inside: 1 };
      const jmove = () => {
        if (jet.mode === 'path') { const s = HLA.jetPath(Math.min(jet.t, 22)); W.jet.move(s.x, s.y, s.z, s.h, s.pitch || 0, 0); }
        else if (jet.mode === 'taxi') { const D = 76, v0 = 2 * D / 12, a = v0 / 12, tt = Math.min(jet.tt, 12), d = v0 * tt - 0.5 * a * tt * tt; W.jet.move(J.x + D - d, 0, J.z, J.h, 0, 0); }
        else W.jet.park();
      };
      jmove();
      // Sunny's van (crosses the apron, parks by the stairs) and the people
      const van = this.vehicleProp('van', { color: '#c9b88e', seed: 3, lights: false });
      const vanTrack = { on: false, t: 0, D: 9, pts: [[2652, 1195], [2700, 1186], [2735, 1181.6], [VAN.x, VAN.z]], k: 0, out: false, ot: 0 };
      const vanAt = (x, z, h) => { if (!van) return; van.group.position.set(x, W.ground(x, z), z); van.group.rotation.y = h; };
      vanAt(2652, 1195, Math.PI / 2 + 0.18); if (van) van.group.visible = false;
      const crew = this.crew('plain'), A = {};
      const sunny = this.actor('sunny', this.rig('sunny'), SUN.x, SUN.z, Math.PI, { pose: 'lean', hide: true, talkMask: 'armR' });
      A.sunny = sunny;
      IDS.forEach((id, i) => { const [x, z] = jw(0.3, DOOR_Z), a = this.actor(id, crew[id], x, z, Math.PI * 0, { hide: true }); if (a) { a.h = 0; A[id] = a; } });
      // the stairs: from the door sill (local x 1.3, y 2.03) to the ground (local x 4.3)
      const stair = { k: 0, on: false };
      const [sx0, sz0] = jw(0.3, DOOR_Z), [sx1, sz1] = jw(1.3, DOOR_Z), [sx2, sz2] = jw(4.45, DOOR_Z);
      F.yfn = (x, z) => { if (Math.abs(x - sx1) > 0.8) return undefined; const lx = z - J.z; if (lx < -0.2 || lx > 4.45) return undefined; return lx < 1.3 ? 2.03 : lx > 4.3 ? 0 : lerp(2.03, 0, (lx - 1.3) / 3.0); };
      // cameras of the opening
      const C = {
        basin: { a: [-1500, 430, 1780], b: [-1240, 380, 1500], la: [260, 150, -260], lb: [240, 150, -240], fov: 50, dur: 14, ease: 'lin', far: 16000 },
        fwy: { a: [2180, 34, 250], b: [2080, 30, 285], la: [860, 6, 610], lb: [860, 6, 610], fov: 26, dur: 9, ease: 'lin' },
        // the sign sits in a notch behind a ridge (z -2770, 450 m): seen from high in front
        sign: { a: [-40, 640, -2590], b: [-75, 626, -2606], la: [-100, 398, -2846], lb: [-102, 399, -2846], fov: 26, dur: 9, ease: 'lin', far: 9000 },
        // a long lens from beside the runway: the jet low in frame (the title above it), the lens follows its size
        tele: { dur: 12, near: 1, far: 9000, ease: 'lin', fn: (k, ct, o) => { const j = W.jet, d = Math.hypot(j.x - 2878, j.y - 3.2, j.z - 300), fh = 34; o.p[0] = 2878; o.p[1] = 3.2; o.p[2] = 300; o.fov = 2 * Math.atan(fh / 2 / d) * 180 / Math.PI; o.l[0] = j.x; o.l[1] = j.y + 2.2 + fh * 0.2; o.l[2] = j.z; } },
        // over the nose: the runway coming up
        nose: { dur: 8, near: 0.15, far: 9000, ease: 'lin', noClamp: true, fn: (k, ct, o) => { this.jetLocal(0.95, 4.7, 7.6, o.p); this.jetLocal(0, 1.2 - 2 * k, 80, o.l); o.fov = 56; } },
        wing: { dur: 4, near: 0.2, ease: 'lin', noClamp: true, fn: (k, ct, o) => { this.jetLocal(1.9, 3.42, 1.6, o.p); this.jetLocal(10.5, 2.0, -5.2, o.l); o.fov = 58; } },
        edge: { dur: 8, near: 1, ease: 'lin', fn: (k, ct, o) => { const j = W.jet; o.p[0] = RX + 46; o.p[1] = 1.5; o.p[2] = 500; o.l[0] = j.x; o.l[1] = j.y + 2.2; o.l[2] = j.z; o.fov = 30; } },
        roll: { dur: 6, near: 1, ease: 'lin', fn: (k, ct, o) => { const j = W.jet; o.p[0] = RX - 12; o.p[1] = 5.5; o.p[2] = j.z - 52 + 10 * k; o.l[0] = j.x; o.l[1] = 3; o.l[2] = j.z + 6; o.fov = 34; } },
        vanX: { dur: 10, near: 0.5, ease: 'lin', fn: (k, ct, o) => { const g = van ? van.group.position : { x: VAN.x, y: 0, z: VAN.z }; o.p[0] = 2722; o.p[1] = 1.3; o.p[2] = 1202; o.l[0] = g.x + 2; o.l[1] = 1.25; o.l[2] = g.z; o.fov = lerp(40, 34, k); } },
        stand: { a: [2743.5, 1.5, 1186], b: [2744.2, 1.55, 1185.4], la: [2790, 3.4, 1160], lb: [2772, 3.0, 1161], fov: 44, dur: 10, near: 0.4, ease: 'lin' },
        door: { a: [2766.4, 1.05, 1171.2], b: [2765.6, 1.1, 1170.6], la: [2760, 2.4, 1161.9], lb: [2760, 2.5, 1162.0], fov: 40, dur: 7, near: 0.4, ease: 'lin' },
        low: { a: [2756.2, 0.55, 1168.6], b: [2756.5, 0.6, 1168.2], la: [2760, 3.05, 1161.6], lb: [2760, 2.4, 1162.4], fov: 44, dur: 14, near: 0.3, ease: 'lin' },
        board: { dur: 20, near: 0.4, ease: 'lin', fn: (k, ct, o) => { const g = van ? van.group.position : { x: VAN.x, y: 0, z: VAN.z }; o.p[0] = VAN.x + 9.5; o.p[1] = 1.75; o.p[2] = VAN.z - 9.0; o.l[0] = g.x; o.l[1] = 1.05; o.l[2] = g.z; o.fov = vanTrack.out ? lerp(40, 52, clamp(vanTrack.ot / 6, 0, 1)) : 40; } },
      };
      // the per-frame tracks
      let lastT = 0;
      F.tick = (dt) => {
        if (jet.mode === 'path') { jet.t = Math.min(jet.j1, jet.t + dt * jet.rate); if (!jet.td && jet.t >= 14) { jet.td = true; this.touchdown(fx, W); } }
        else if (jet.mode === 'taxi') jet.tt += dt;
        jmove();
        // sound: the jet, from where the camera is (inside = the cabin)
        if (window.HAudio && HAudio.jet && jet.mode !== 'park') {
          const c = H.camera, j = W.jet, d = Math.hypot(c.position.x - j.x, c.position.y - j.y, c.position.z - j.z), gr = jet.mode !== 'path' || jet.t >= 14;
          const sp = jet.mode === 'taxi' ? Math.max(0, 12.7 - 1.06 * jet.tt) : jet.t < 14 ? 72 : Math.max(10, 72 - 7.2 * (jet.t - 14));
          try { HAudio.jet({ thrust: jet.mode === 'taxi' ? 0.26 : gr ? (jet.t < 19 ? 0.7 : 0.35) : 0.42, speed: sp, ground: gr, dist: jet.inside ? 0 : d, inside: jet.inside, level: 0.85 }); } catch (e) {}
        } else if (jet.mode === 'park' && window.HAudio && HAudio.jet && jet.spool > 0) { jet.spool -= dt; try { HAudio.jet({ thrust: Math.max(0, 0.25 * jet.spool / 4), speed: 0, ground: true, dist: 18, inside: 0, level: 0.7 }); } catch (e) {} }
        // the van crossing the apron
        if (van && vanTrack.on) {
          vanTrack.t += dt; const k = clamp(vanTrack.t / vanTrack.D, 0, 1), e = 1 - (1 - k) * (1 - k) * (1 - k), P = vanTrack.pts;
          const u = e * (P.length - 1), i = Math.min(P.length - 2, Math.floor(u)), f = u - i, x = lerp(P[i][0], P[i + 1][0], f), z = lerp(P[i][1], P[i + 1][1], f);
          const h = Math.atan2(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); vanAt(x, z, k >= 1 ? VAN.h : h + (VAN.h - h) * e * e);
          this.spin(van, (1 - e) * 9 * dt);
          if (this._vl) { try { this._vl.set({ x, y: 1, z, rate: 0.25 + 0.4 * (1 - e), load: 0.3 * (1 - e) }); } catch (e2) {} }
          if (k >= 1) { vanTrack.on = false; }
        }
        if (van && vanTrack.out) {
          vanTrack.ot += dt; const P = [[VAN.x, VAN.z], [2760, 1183.8], [2790, 1185.5], [2815, 1206], [2826, 1246]], k = clamp(vanTrack.ot / 9, 0, 1), e = k * k;
          const u = e * (P.length - 1), i = Math.min(P.length - 2, Math.floor(u)), f = u - i, x = lerp(P[i][0], P[i + 1][0], f), z = lerp(P[i][1], P[i + 1][1], f);
          vanAt(x, z, Math.atan2(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1])); this.spin(van, (2 + 10 * e) * dt);
          if (this._vl) { try { this._vl.set({ x, y: 1, z, rate: 0.3 + 0.5 * e, load: 0.6 }); } catch (e2) {} }
        }
        if (stair.on && kit.stairP) { stair.k = Math.min(1, stair.k + dt / 2.6); const e = ease(stair.k); kit.stairP.rotation.z = lerp(1.35, -0.588, e); }
        lastT = F.t;
      };
      // the beats
      const est = keys => keys.reduce((s, k2) => s + clamp(1.15 + t(k2).length * 0.058, 1.7, 7) + 0.28, 0);
      const go = (cam, extra) => ({ fn: () => { this.cut(cam); if (extra) extra(); }, gap: 0 });
      const vo = (who, key, o) => ({ say: [who, key, Object.assign({}, o || {})] });
      const beats = [
        go(C.basin, () => { jet.inside = 1; this.sup(t('c4f_sup1'), '', 5.5); }), { wait: 1.6 },
        vo('pilot', 'c4f_la1', { pa: true }), vo('gefen', 'c4f_la2'),
        go(C.fwy, () => this.sup(t('c4f_sup2'), '', 4.5)), { wait: 0.4 }, vo('dolev', 'c4f_la3'),
        go(C.sign, () => this.sup(t('c4f_sup3'), '', 4.5)), { wait: 0.3 }, vo('nehorai', 'c4f_la4'), vo('gefen', 'c4f_la5'),
        go(C.tele, () => { jet.mode = 'path'; jet.t = 0; jet.inside = 0; const d = est(['c4f_la6', 'c4f_la7']) + 1.2; jet.rate = clamp(8.4 / d, 0.75, 1.1); jet.j1 = 8.6; this.title(true); this.music('la_dawn', 1); }),
        { wait: 0.8 }, vo('yoav', 'c4f_la6'), vo('gefen', 'c4f_la7'), { wait: 0.5, fn: () => this.title(false) },
        go(C.nose, () => { jet.t = 8.6; jet.inside = 1; jet.j1 = 12.4; const d = est(['c4f_la8', 'c4f_la9']) + 0.3; jet.rate = clamp(3.8 / d, 0.45, 1); }),
        vo('hadar', 'c4f_la8'), vo('ido', 'c4f_la9'),
        go(C.wing, () => { jet.t = Math.max(jet.t, 12.0); jet.rate = 1; jet.j1 = 22; jet.inside = 0.5; }), { wait: 2.5 },
        go(C.edge, () => { jet.t = 13.4; jet.td = false; jet.inside = 0; this.music('la_dawn', 2); }), { wait: 0.9 },
        vo('dolev', 'c4f_la12'), vo('pilot', 'c4f_la13', { pa: true }),
        go(C.roll, () => { jet.t = Math.max(jet.t, 18.4); }), vo('nehorai', 'c4f_la14'),
        go(C.vanX, () => { jet.mode = 'taxi'; jet.tt = 0; if (van) van.group.visible = true; vanTrack.on = true; vanTrack.t = 0; this._vl = this.loopOn('carEngine', { kind: 'van', x: 2652, y: 1, z: 1195, level: 0.9, rate: 0.5, load: 0.4 }); }),
        vo('ido', 'c4f_la15'), vo('gefen', 'c4f_la16'), vo('hadar', 'c4f_la17'), vo('gefen', 'c4f_la18'),
        { fn: () => { this.sup(t('c4f_sunnyN'), t('c4f_sunnyR'), 4.2, 'name'); this.sfx('carDoor', { vol: 0.35 }); }, wait: 0.2 },
        go(C.stand, () => { jet.mode = 'taxi'; jet.tt = Math.max(jet.tt, 3.5); vanTrack.t = vanTrack.D; if (sunny) sunny.hide = false; if (this._vl) { try { this._vl.stop(1.2); } catch (e) {} this._vl = null; } }), { wait: 8.8 },
        go(C.door, () => { jet.mode = 'park'; jet.spool = 4; if (kit.lights) kit.lights.visible = false; try { HLA.setTime('morning', fast ? 3 : 50); } catch (e) {} if (kit.door) kit.door.visible = true; stair.on = true; this.sfx('doorLatch', { vol: 0.7 }); this.music('la_day', 0); }), { wait: 3.2 },
        go(C.low, () => this.descend(A, SPOT, sunny)), { wait: 2.2 },
        vo('gefen', 'c4f_la10', {}), vo('yoav', 'c4f_la11'),
        { wait: 3.4 },
        { cam: () => this.group(['sunny', 'gefen', 'yoav', 'hadar'], { from: -2.2, fov: 40, up: 0.4, dur: 12 }), gap: 0, wait: 1.2 },
      ];
      const meet = [
        ['sunny', 'c4f_m1', {}, 'single'], ['gefen', 'c4f_m2', {}, 'single'], ['sunny', 'c4f_m3', {}, 'single'],
        ['dolev', 'c4f_m4', {}, 'single'], ['sunny', 'c4f_m5', {}, () => this.two('sunny', 'gefen')], ['nehorai', 'c4f_m6', {}, 'single'],
        ['gefen', 'c4f_m7', {}, 'single'], ['sunny', 'c4f_m8', {}, 'single'],
        { fn: () => { if (sunny) sunny.look = A.dolev; }, cam: () => this.group(null, { from: -2.4, fov: 44, up: 0.6, dur: 14 }), say: ['sunny', 'c4f_m9'] },
        ['hadar', 'c4f_m10', {}, 'single'], ['dolev', 'c4f_m11', {}, 'single'],
        { fn: () => { if (sunny) sunny.look = null; } },
        ['yoav', 'c4f_m12', {}, 'single'], ['sunny', 'c4f_m13', {}, 'single'], ['hadar', 'c4f_m14', {}, 'single'],
        { fn: () => { if (sunny) { sunny.pose = 'idle'; sunny.talkMask = 'upper'; } }, say: ['sunny', 'c4f_m15'], cam: () => this.two('sunny', 'yoav') },
        ['ido', 'c4f_m16', {}, 'single'], { fn: () => { if (sunny) sunny.look = A.ido; }, say: ['sunny', 'c4f_m17'], cam: () => this.two('sunny', 'ido') },
        { fn: () => { if (sunny) sunny.look = null; }, say: ['gefen', 'c4f_m18'], cam: 'single:gefen' }, ['sunny', 'c4f_m19', {}, 'single'],
        { wait: 0.6 },
        { cam: C.board, fn: () => this.boardVan(A, sunny, () => { vanTrack.out = true; this._vl = this.loopOn('carEngine', { kind: 'van', x: VAN.x, y: 1, z: VAN.z, level: 1, rate: 0.35, load: 0.6 }); this.at(this.k(5.2), out); }), wait: 24 },
      ];
      let outed = false;
      const out = () => { if (run !== this.run || outed) return; outed = true; this.skipFn = null; HHud.fade(1, 0.9); this.at(this.k(1.0), () => { if (run === this.run) this.finish('land'); }); };
      this.skipFn = () => { if (window.HLAKit) HLAKit.sayClear(); this.title(false); out(); };
      this.play(beats.concat(meet), out, 0.2);
    },
    spin(v, d) { if (!v || !v.wheels) return; for (const w of v.wheels) { const r = (v.dims && v.dims.wheelRadius) || 0.36; if (w.spin) w.spin.rotation.x += d / r; } },
    touchdown(fx, W) {
      const j = W.jet; this.sfx('tyreScreech', { x: j.x, y: 0.4, z: j.z, duration: 0.5, vol: 0.8 });
      if (!fx) return;
      for (const s of [-1, 1]) { const p = this.jetLocal(s * 1.6, 0.2, -1, [0, 0, 0]); try { fx.burst('smoke', p[0], 0.25, p[2], { n: 10, speed: 2.4, size: 1.6, life: 2.2, color: [0.75, 0.74, 0.72], dir: [0, 0.5, -1], spread: 0.8 }); } catch (e) {} }
    },
    // the six come down the airstair one after another and walk to their places by Sunny
    descend(A, SPOT, sunny) {
      const ord = ['gefen', 'yoav', 'hadar', 'ido', 'nehorai', 'dolev'];
      ord.forEach((id, i) => {
        const a = A[id]; if (!a) return;
        this.at(this.k(i === 0 ? 0 : 3.6 + i * 1.25), () => {
          a.hide = false; a.x = jw(0.3, DOOR_Z)[0]; a.z = jw(0.3, DOOR_Z)[1]; a.h = 0;
          const [x1, z1] = jw(1.45, DOOR_Z), [x2, z2] = jw(4.6, DOOR_Z), s = SPOT[id];
          if (id === 'gefen') {
            // he stops at the top of the stairs, takes in the city (his line), then comes down
            this.walk(a, [[x1, z1]], 1.1, () => { a.pose = 'victory'; a.pk = 1; this.at(this.k(5.8), () => { a.pose = 'idle'; this.walk(a, [[x2, z2], [s[0], s[1]]], 1.25, () => { a.face = sunny; }); }); });
          } else this.walk(a, [[x1, z1], [x2, z2], [s[0] + 0.6, s[1] - 0.8], [s[0], s[1]]], 1.25 + (i % 2) * 0.08, () => { a.face = sunny; });
        });
      });
    },
    // everyone into the van (it faces east: the sliding door and Sunny's door on the south side, by the group; Ido round the front to the
    // driver's door); the van goes when the last one is in (or after 12 s)
    boardVan(A, sunny, then) {
      const vx = VAN.x, vz = VAN.z, ord = ['ido', 'gefen', 'yoav', 'hadar', 'nehorai', 'dolev'], run = this.run; let left = 0, gone = false;
      const go = () => { if (gone || run !== this.run) return; gone = true; this.sfx('carDoor', { vol: 0.5 }); if (then) then(); };
      const inside = (a, door) => { a.hide = true; if (door) this.sfx('carDoor', { vol: 0.4 }); if (--left <= 0) this.at(this.k(0.9), go); };
      ord.forEach((id, i) => {
        const a = A[id]; if (!a) return; a.face = null; a.look = null; left++;
        this.at(this.k(id === 'ido' ? 0.2 : 0.5 + i * 0.55), () => {
          if (id === 'ido') this.walk(a, [[vx + 3.2, vz - 2.0], [vx + 3.4, vz + 1.4], [vx + 1.1, vz + 1.45]], 1.5, () => inside(a, true));
          else this.walk(a, [[vx - 0.7 + (i % 2) * 0.5, vz - 2.6], [vx - 0.6, vz - 1.55]], 1.35, () => inside(a, false));
        });
      });
      if (sunny) { left++; sunny.face = null; sunny.look = null; this.at(this.k(1.4), () => this.walk(sunny, [[vx + 1.3, vz - 2.0], [vx + 1.25, vz - 1.5]], 1.2, () => inside(sunny, true))); }
      this.at(this.k(12), go);
    },
  });

})();
