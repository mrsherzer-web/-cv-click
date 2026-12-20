/* Chapter 4: the walk up the Katzir road at golden hour (MRoad, MULTI_SPEC section G). Ido (white tee, no gadgets) walks
   world.points.roadPath from the village up to the hill; village life (birds, a sprinkler, a cat that does not trust him),
   then reality glitches: a leaf frozen in mid-air, the street lamps flicker in daylight, the colours pulse and for a blink
   the sky shows another universe (the saucer fleet), the sounds stutter. At roadPortal the portal (fx.portal) tears open
   and drags him in; he can fight the pull for a moment.
     MRoad.open(H, { onDone }) -> true (an interior of its own: MCore + MKatzir 'golden' + MFX + MHud (subtitles only) +
       MSwarm (the glimpse) + MHero without gadgets).  onDone() once he is through the portal.
     MRoad.close() (the director calls it before the next cut), MRoad.stop() (Heist.stop), MRoad.finish() (skip: done now).
     MRoad.ctx = its kernel context while open. Never a soft-lock: after 170 s the portal opens wherever he is. */
(function () {
  if (typeof I18N === 'undefined') return;
  Object.assign(I18N.he, {
    mr_obj: 'עלו בכביש לגבעה', mr_dist: '{n} מ׳',
    mr_help: 'WASD הליכה · Shift ריצה · עכבר מבט', mr_helpT: 'ג׳ויסטיק שמאלי: הליכה · ימני: מבט',
    mr_l1: 'יום רגיל. שמש, זיתים, ואף אחד לא צועק עליי.', mr_l2: 'היי חתול. …למה החתול הזה מסתכל עליי ככה?',
    mr_l3: 'רגע. למה העלה הזה עומד באוויר?', mr_l4: 'פנס דולק באמצע היום? מישהו שכח לשלם חשמל.',
    mr_l5: 'אוקיי. זה כבר לא מצחיק.', mr_l6: 'שקט פתאום. שקט מדי.', mr_l7: 'לא, לא, לא, לא—', mr_lost: 'הגבעה מהצד השני, עידו. בכביש למעלה.',
    mr_pull: 'תילחמו במשיכה!', mr_pullK: 'S אחורה', mr_pullT: 'הג׳ויסטיק אחורה',
  });
  Object.assign(I18N.en, {
    mr_obj: 'Walk up the road to the hill', mr_dist: '{n} m',
    mr_help: 'WASD walk · Shift jog · mouse look', mr_helpT: 'Left stick: walk · right stick: look',
    mr_l1: 'A normal day. Sun, olives, and nobody yelling at me.', mr_l2: 'Hey, cat. …Why is that cat looking at me like that?',
    mr_l3: 'Wait. Why is that leaf just hanging in the air?', mr_l4: 'A street lamp on in broad daylight? Somebody forgot the electric bill.',
    mr_l5: "OK. This isn't funny anymore.", mr_l6: 'Suddenly quiet. Too quiet.', mr_l7: 'No, no, no, no—', mr_lost: 'The hill is the other way, Ido. Up the road.',
    mr_pull: 'FIGHT THE PULL!', mr_pullK: 'S to pull back', mr_pullT: 'Stick back',
  });
})();

const MRoad = {
  active: false, H: null, ctx: null, o: null, scene: null, run: 0, t: 0, phase: 'off', idx: 0, prog: 0, len: 0, cum: null, f: null, jobs: [],
  props: null, portal: null, pull: 0, pullT: 0, tune0: null, $: null, _dT: 0, _lostT: 0, _sprT: 0, _done: false,
  open(H, o) {
    this.close();
    this.H = H; this.o = o || {}; this.active = true; this.run++; this.t = 0; this.phase = 'walk'; this.idx = 0; this.prog = 0; this.f = {}; this.jobs = []; this._done = false;
    const T = H.T, scene = this.scene = new T.Scene(); (H.extraScenes || (H.extraScenes = [])).push(scene);
    const ctx = this.ctx = MCore.create(H, scene); ctx.director = this;
    const w = MKatzir.build(ctx, { set: 'golden', quality: H.q });
    MFX.init(ctx); MHud.init(ctx); MSwarm.init(ctx);
    const P = w.points, path = P.roadPath, s = P.roadStart;
    this.cum = [0]; for (let i = 1; i < path.length; i++) this.cum.push(this.cum[i - 1] + Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z));
    this.len = this.cum[this.cum.length - 1] || 1;
    const K = MHero.TUNE; this.tune0 = { run: K.run, sprint: K.sprint, touchSprint: K.touchSprint }; K.run = 3.4; K.sprint = 5.8; K.touchSprint = false; this._sayEnd = 0;
    const h0 = path.length > 1 ? Math.atan2(path[1].x - s.x, path[1].z - s.z) : s.h;
    const hero = MHero.spawn(ctx, { x: s.x, z: s.z, h: h0, gadgets: [] });
    hero.look(h0, 0.05); ctx.hud.show(false); ctx.hud.town(false);
    this.buildProps();
    // golden hour: a little less exposure and a high bloom threshold keep the sunlit white tee from glowing
    H.interior = { scene, pointerLock: true, exposure: 0.85 * ((w.env && w.env.exposure) || 1), grade: 0, bloomTh: 2.2, touchButtons: () => [],
      update: dt => this.update(dt), camera: (dt, cam, m) => { if (this.ctx) this.ctx.hero.camera(dt, cam, m); } };
    H.state = 'interior'; H.desat = 0;
    if (window.HAudio && HAudio.ambience) HAudio.ambience(0.55, { rain: 0, wind: 0.35, birds: 1 });
    this.ui();
    this.at(2.2, () => this.say('mr_l1'));
    this.at(1.0, () => this.help(true));
    this.at(9.0, () => this.help(false));
    try { if (H.renderer && H.renderer.compile) H.renderer.compile(scene, H.camera); } catch (e) { /* the first frame compiles */ }
    return true;
  },
  close() {
    const H = this.H;
    this.run++; this.jobs = []; this.phase = 'off';
    if (!this.active) return;
    this.active = false;
    if (this.tune0 && window.MHero) { Object.assign(MHero.TUNE, this.tune0); } this.tune0 = null;
    this.dropProps();
    if (this.portal) { try { this.portal.end ? this.portal.end() : this.portal.close(0); } catch (e) {} this.portal = null; }
    const c = this.ctx;
    if (c) { for (const k of ['hero', 'swarm', 'hud', 'fx', 'world']) { try { if (c[k] && c[k].dispose) c[k].dispose(); } catch (e) { console.error(e); } } }
    if (window.MCore && MCore.ctx === c) MCore.destroy();
    if (H) { if (H.interior && H.interior.scene === this.scene) H.interior = null; H.desat = 0; H.timeScale = 1; }
    if (window.HAudio) { HAudio.duck(false); if (HAudio.ambience) HAudio.ambience(0); }
    if (this.$ && this.$.root) this.$.root.remove(); this.$ = null;
    const st = document.getElementById('mr-style'); if (st) st.remove();
    this.ctx = null; this.scene = null; this.H = null;
  },
  stop() { this.close(); },
  // straight to the end (a test, or a skip): onDone once
  finish() { if (!this.active || this._done) return; this.done(); },
  done() {
    if (this._done) return; this._done = true; this.phase = 'gone';
    const cb = this.o && this.o.onDone; if (cb) { try { cb(); } catch (e) { console.error(e); } }
  },

  /* ---------- helpers ---------- */
  at(sec, fn) { this.jobs.push({ t: this.t + sec, fn, run: this.run }); },
  // Ido's monologue: a line never cuts the one before it short (it waits its turn)
  say(key) {
    const c = this.ctx; if (!c || !c.hud || !c.hud.say) return 3;
    const txt = t(key), d = Math.max(2.2, Math.min(7, 1.5 + txt.length * 0.06)), wait = Math.max(0, (this._sayEnd || 0) - this.t - 0.2);
    this._sayEnd = this.t + wait + d;
    if (wait < 0.05) c.hud.say('ido', txt, d); else this.at(wait, () => { if (this.ctx && this.ctx.hud) this.ctx.hud.say('ido', txt, d); });
    return wait + d;
  },
  sfx(name, fb, o) { if (!window.HAudio) return; const n = HAudio.sfxNames && HAudio.sfxNames.indexOf(name) >= 0 ? name : fb; if (n) HAudio.sfx(n, o || {}); },
  pt(k) { // the road point at fraction k of its length (+ its unit direction)
    const P = this.ctx.world.points.roadPath, d = Math.max(0, Math.min(1, k)) * this.len; let i = 1; while (i < P.length - 1 && this.cum[i] < d) i++;
    const a = P[i - 1], b = P[i], sl = (this.cum[i] - this.cum[i - 1]) || 1, u = Math.max(0, Math.min(1, (d - this.cum[i - 1]) / sl)), dx = (b.x - a.x) / sl, dz = (b.z - a.z) / sl;
    return { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, dx, dz };
  },
  help(on) { if (!this.$) return; this.$.help.classList.toggle('on', !!on); if (on) this.$.help.textContent = t(Input.touchMode ? 'mr_helpT' : 'mr_help'); },

  /* ---------- props: a cat, a frozen leaf, a sprinkler ---------- */
  buildProps() {
    const H = this.H, T = H.T, c = this.ctx, g = new T.Group(); c.scene.add(g);
    const fur = new T.MeshStandardMaterial({ color: 0xc98a4a, roughness: 0.9 }), dark = new T.MeshStandardMaterial({ color: 0x3a2a1c, roughness: 0.8 });
    const leafM = new T.MeshStandardMaterial({ color: 0x6f8f3a, emissive: 0x2a3a10, roughness: 0.6, side: T.DoubleSide });
    const geos = [], cat = new T.Group();
    const box = (w, h, d, m, x, y, z) => { const ge = new T.BoxGeometry(w, h, d); geos.push(ge); const me = new T.Mesh(ge, m); me.position.set(x, y, z); cat.add(me); return me; };
    box(0.18, 0.17, 0.46, fur, 0, 0.26, 0); const head = box(0.16, 0.15, 0.15, fur, 0, 0.38, 0.27); box(0.04, 0.06, 0.03, dark, -0.05, 0.48, 0.28); box(0.04, 0.06, 0.03, dark, 0.05, 0.48, 0.28);
    const legs = []; for (const [x, z] of [[-0.06, 0.17], [0.06, 0.17], [-0.06, -0.17], [0.06, -0.17]]) legs.push(box(0.05, 0.2, 0.05, fur, x, 0.1, z));
    const tail = box(0.04, 0.04, 0.32, fur, 0, 0.36, -0.36); tail.rotation.x = 0.7;
    g.add(cat);
    const leafG = new T.PlaneGeometry(0.17, 0.09); geos.push(leafG); const leaf = new T.Mesh(leafG, leafM); g.add(leaf);
    H.linearize(g);
    // where they are: the cat crosses the road at 24 %, the leaf hangs at 46 %, the sprinkler waters a garden at 15 %
    const pc = this.pt(0.24), pl = this.pt(0.46), ps = this.pt(0.15), side = (p, k) => ({ x: p.x - p.dz * k, z: p.x === undefined ? 0 : p.z + p.dx * k });
    const c0 = side(pc, -5), c1 = side(pc, 6);
    cat.position.set(c0.x, c.groundY(c0.x, c0.z), c0.z); cat.rotation.y = Math.atan2(c1.x - c0.x, c1.z - c0.z);
    leaf.position.set(pl.x - pl.dz * 0.6, c.groundY(pl.x, pl.z) + 1.65, pl.z + pl.dx * 0.6); leaf.rotation.set(0.5, 0.9, 0.3);
    const sp = side(ps, 7.5);
    this.props = { g, cat, head, legs, tail, leaf, geos, mats: [fur, dark, leafM], c0, c1, catK: 0, catRun: 0, catGone: false, spr: { x: sp.x, z: sp.z, y: c.groundY(sp.x, sp.z) + 0.3, a: 0, t: 0 }, leafHit: false };
  },
  dropProps() {
    const p = this.props; if (!p) return; this.props = null;
    if (p.g.parent) p.g.parent.remove(p.g);
    for (const ge of p.geos) ge.dispose(); for (const m of p.mats) m.dispose();
  },

  /* ---------- frame ---------- */
  update(dt) {
    const c = this.ctx; if (!c || !this.active) return;
    c.step(dt); c.world.update(dt);
    this.logic(dt); if (!this.active || this.ctx !== c) return; // he went through: the road is closed
    c.hero.update(dt); c.swarm.update(dt); c.fx.update(dt); c.hud.update(dt);
  },
  logic(dt) {
    const c = this.ctx, H = this.H, hero = c.hero, w = c.world, P = w.points, path = P.roadPath, rd = H.realDt || dt;
    this.t += rd;
    if (this.jobs.length) { const js = this.jobs; this.jobs = []; for (const j of js) { if (j.run !== this.run) continue; if (j.t <= this.t) { try { j.fn(); } catch (e) { console.error(e); } } else this.jobs.push(j); } }
    if (this.phase === 'gone' || this.phase === 'off') return;
    // progress along the road (closest point on the nearby segments, never backwards)
    let best = 1e18, bestD = 0;
    for (let i = Math.max(1, this.idx - 2); i < Math.min(path.length, this.idx + 6); i++) {
      const a = path[i - 1], b = path[i], ex = b.x - a.x, ez = b.z - a.z, l2 = ex * ex + ez * ez || 1, u = Math.max(0, Math.min(1, ((hero.x - a.x) * ex + (hero.z - a.z) * ez) / l2));
      const qx = a.x + ex * u - hero.x, qz = a.z + ez * u - hero.z, d2 = qx * qx + qz * qz;
      if (d2 < best) { best = d2; bestD = this.cum[i - 1] + Math.sqrt(l2) * u; if (u > 0.5) this.idx = Math.max(this.idx, i); }
    }
    this.prog = Math.max(this.prog, bestD / this.len);
    const off = Math.sqrt(best), F = this.f;
    // the objective pill
    this._dT -= rd;
    if (this._dT <= 0 && this.$) { this._dT = 0.4; const pp = P.roadPortal, dd = Math.round(Math.hypot(pp.x - hero.x, pp.z - hero.z)); this.$.dist.textContent = t('mr_dist', { n: dd }); }
    if (off > 16 && this.phase === 'walk') { this._lostT += rd; if (this._lostT > 4) { this._lostT = -12; this.say('mr_lost'); } } else if (this._lostT > 0) this._lostT = 0;
    this.village(dt);
    // the glitches, in order
    const k = this.prog;
    if (!F.leafSay && this.props && !this.props.leafHit) { const L = this.props.leaf.position; if (Math.hypot(L.x - hero.x, L.z - hero.z) < 10) { F.leafSay = true; this.say('mr_l3'); this.sfx('glitch', 'whoosh', { vol: 0.4 }); } }
    if (!F.lamps && k > 0.58) { F.lamps = true; this.say('mr_l4'); this.sfx('glitch', 'whoosh', { vol: 0.6 }); this.flicker(3.2); }
    if (!F.pulse && k > 0.74) { F.pulse = true; this.glimpse(0); this.at(0.7, () => this.glimpse(1)); this.at(1.4, () => this.say('mr_l5')); }
    if (!F.quiet && k > 0.87) { F.quiet = true; if (window.HAudio) { HAudio.music(null); if (HAudio.ambience) HAudio.ambience(0); } this.stutter(); this.at(0.8, () => this.say('mr_l6')); }
    if (this.phase === 'walk') {
      const pp = P.roadPortal, dp = Math.hypot(pp.x - hero.x, pp.z - hero.z);
      if (k > 0.965 || dp < 7 || this.t > 170) this.openPortal(this.t > 170 && dp > 7);
    } else if (this.phase === 'pull') this.pullStep(dt, rd);
  },
  village(dt) {
    const p = this.props, c = this.ctx, hero = c.hero; if (!p) return;
    // the sprinkler: a few drops in an arc, now and then
    const s = p.spr; s.t -= dt; s.a += dt * 1.3;
    if (s.t <= 0 && c.fx.spark && Math.hypot(s.x - hero.x, s.z - hero.z) < 45) { s.t = 0.16; c.fx.spark(s.x + Math.sin(s.a) * 0.4, s.y + 0.5, s.z + Math.cos(s.a) * 0.4, 2, 0xd8f0ff); }
    // the cat: crosses the road as he comes, stops to stare, then bolts
    if (!p.catGone) {
      const cat = p.cat, d = Math.hypot(cat.position.x - hero.x, cat.position.z - hero.z);
      if (p.catK < 1 && d < 15) { p.catK = Math.min(1, p.catK + dt * (p.catRun ? 0.55 : 0.12)); }
      if (!p.catRun && p.catK > 0.45) { p.catRun = 1; if (!this.f.cat) { this.f.cat = true; this.say('mr_l2'); } }
      const x = p.c0.x + (p.c1.x - p.c0.x) * p.catK, z = p.c0.z + (p.c1.z - p.c0.z) * p.catK; cat.position.set(x, c.groundY(x, z), z);
      const run = p.catK > 0 && p.catK < 1, ph = this.t * (p.catRun ? 16 : 8);
      p.legs.forEach((l, i) => { l.rotation.x = run ? Math.sin(ph + (i % 2 ? Math.PI : 0) + (i > 1 ? 1.2 : 0)) * 0.6 : 0; });
      p.head.rotation.y = !p.catRun && d < 15 ? Math.atan2(hero.x - x, hero.z - z) - cat.rotation.y : 0;
      p.tail.rotation.z = Math.sin(this.t * 3) * 0.3;
      if (p.catK >= 1) { p.catGone = true; cat.visible = false; }
    }
    // the leaf does not fall. It just hangs there. Touching it breaks the spell
    if (!p.leafHit) {
      const L = p.leaf.position; p.leaf.rotation.z = Math.sin(this.t * 40) * 0.01;
      if (Math.random() < dt * 2 && c.fx.spark) c.fx.spark(L.x, L.y, L.z, 1, 0xb48cff);
      if (Math.hypot(L.x - hero.x, L.z - hero.z) < 1.2 && Math.abs(L.y - (hero.feet + 1.4)) < 1.2) { p.leafHit = true; p.leaf.visible = false; if (c.fx.spark) c.fx.spark(L.x, L.y, L.z, 22, 0x9a7bff); if (c.fx.flash) c.fx.flash(0xb48cff, 0.12); this.sfx('glitch', 'whoosh', { vol: 0.6 }); }
    }
  },
  // the street lamps blink on and off in daylight
  flicker(sec) {
    const w = this.ctx.world, n = Math.round(sec / 0.09);
    for (let i = 0; i < n; i++) this.at(i * 0.09, () => w.setLamps && w.setLamps(Math.random() < 0.5 ? 0 : 1.6 + Math.random() * 0.6));
    this.at(sec + 0.1, () => w.setLamps && w.setLamps(null));
  },
  // a blink of the other universe: the battle sky, the saucer fleet, colours gone violet
  glimpse(i) {
    const c = this.ctx, w = c.world, H = this.H;
    this.sfx('glitch', 'whoosh', { vol: 0.8 }); if (c.fx.flash) c.fx.flash(0x9a7bff, 0.25); if (c.fx.shake) c.fx.shake(0.25);
    w.setTime('battle'); if (c.swarm.backdrop) c.swarm.backdrop(i ? 30 : 18); H.desat = 0.7; H.desatTint = [0.75, 0.6, 1.25];
    this.at(0.16 + i * 0.08, () => { w.setTime('golden'); if (c.swarm.backdrop) c.swarm.backdrop(0); H.desat = 0; H.desatTint = [1, 1, 1]; if (c.fx.relight) c.fx.relight(); });
  },
  // the world's sound skips like a scratched record
  stutter() { if (!window.HAudio) return; for (let i = 0; i < 6; i++) { this.at(i * 0.18, () => HAudio.duck(true)); this.at(i * 0.18 + 0.09, () => HAudio.duck(false)); } },
  openPortal(here) {
    const c = this.ctx, hero = c.hero, P = c.world.points, pp = P.roadPortal; this.phase = 'pull'; this.pull = 0; this.pullT = 0;
    let x, z;
    if (here) { x = hero.x + Math.sin(hero.h) * 5; z = hero.z + Math.cos(hero.h) * 5; }
    else { const e = this.pt(1), b = this.pt(0.94), dx = e.x - b.x, dz = e.z - b.z, l = Math.hypot(dx, dz) || 1; x = pp.x + dx / l * 3; z = pp.z + dz / l * 3; }
    const so = c.world.solid(x, z, 1.2); x = so.x; z = so.z;
    const y = c.groundY(x, z) + 2.1, yaw = Math.atan2(hero.x - x, hero.z - z);
    this.pp = { x, y, z };
    this.portal = c.fx.portal ? c.fx.portal(x, y, z, { radius: 2.3, yaw, color: 0x8a6bff }) : null;
    this.sfx('portalOpen', 'riser', { vol: 0.9 }); if (c.fx.shake) c.fx.shake(0.5); if (c.fx.flash) c.fx.flash(0xb9a0ff, 0.25);
    this.say('mr_l7'); this.help(false);
    if (this.$) { this.$.pull.textContent = t('mr_pull') + ' · ' + t(Input.touchMode ? 'mr_pullT' : 'mr_pullK'); this.$.pull.classList.add('on'); this.$.obj.classList.add('off'); }
    hero.lookAt(x, y - 0.6, z);
  },
  // the portal drags him in; walking away slows it down for a while
  pullStep(dt, rd) {
    const c = this.ctx, hero = c.hero, p = this.pp; this.pullT += rd;
    const dx = p.x - hero.x, dz = p.z - hero.z, d = Math.hypot(dx, dz) || 0.001;
    const sp = 0.6 + this.pullT * this.pullT * 0.55; // m/s: he can out-walk it for ~2.5 s, then nobody can
    const st = Math.min(d, sp * dt); hero.x += dx / d * st; hero.z += dz / d * st;
    if (c.fx.shake) c.fx.shakeAmt = Math.max(c.fx.shakeAmt || 0, 0.12 + Math.min(0.5, this.pullT * 0.08));
    if (Math.random() < dt * 10 && c.fx.lightning) c.fx.lightning(p.x, p.y, p.z, hero.x, hero.feet + 1.2, hero.z, { color: 0xa98cff, dur: 0.12 });
    if (d < 1.3 || this.pullT > 9) {
      this.phase = 'gone'; if (this.$) this.$.pull.classList.remove('on');
      hero.enable(false); if (hero.rig && hero.rig.group) hero.rig.group.visible = false;
      if (c.fx.flash) c.fx.flash(0xffffff, 0.9); this.sfx('riftWhoosh', 'whoosh', { vol: 1 });
      HHud.fade(1, 0.35);
      this.at(0.45, () => this.done());
    }
  },

  /* ---------- UI ---------- */
  ui() {
    if (!document.getElementById('mr-style')) {
      const st = document.createElement('style'); st.id = 'mr-style';
      st.textContent = `.mr-root { position:absolute; inset:0; pointer-events:none; }
      .mr-obj { position:absolute; top:22px; inset-inline-start:24px; padding:9px 16px; border-radius:14px; background:rgba(20,14,8,.42); border:1px solid rgba(255,220,160,.25); color:#fff3dc; font-weight:700; font-size:calc(17px * var(--u, 1)); text-shadow:0 2px 4px rgba(0,0,0,.6); transition:opacity .5s; }
      .mr-obj b { display:block; } .mr-obj span { display:block; font-weight:400; font-size:.82em; opacity:.8; margin-top:2px; }
      .mr-obj.off { opacity:0; }
      .mr-help { position:absolute; bottom:24px; left:50%; transform:translateX(-50%); padding:6px 14px; border-radius:10px; background:rgba(0,0,0,.4); color:#fff; font-size:calc(15px * var(--u, 1)); opacity:0; transition:opacity .5s; white-space:nowrap; }
      .mr-help.on { opacity:.9; }
      .mr-pull { position:absolute; top:24%; left:50%; transform:translateX(-50%) scale(.9); font:400 calc(42px * var(--u, 1))/1 'Bebas Neue','Secular One',sans-serif; letter-spacing:2px; color:#d9c8ff; text-shadow:0 0 18px rgba(150,110,255,.9), 0 3px 0 #000; opacity:0; transition:opacity .3s, transform .3s; white-space:nowrap; }
      .mr-pull.on { opacity:1; transform:translateX(-50%) scale(1); animation:mr-shake .18s infinite; }
      @keyframes mr-shake { 0% { margin-left:-2px; } 50% { margin-left:2px; } 100% { margin-left:-2px; } }`;
      document.head.appendChild(st);
    }
    const host = HHud.el || this.H.stage, root = document.createElement('div'); root.className = 'mr-root';
    root.innerHTML = '<div class="mr-obj"><b></b><span></span></div><div class="mr-help"></div><div class="mr-pull"></div>';
    host.appendChild(root);
    this.$ = { root, obj: root.querySelector('.mr-obj'), dist: root.querySelector('.mr-obj span'), help: root.querySelector('.mr-help'), pull: root.querySelector('.mr-pull') };
    root.querySelector('.mr-obj b').textContent = t('mr_obj');
  },
};
window.MRoad = MRoad;
