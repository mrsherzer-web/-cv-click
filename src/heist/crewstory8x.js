/* HCrewStory8 - mission 6, the second half (src/heist/crewstory8x.js):
   h_prom  from the club's car park south along the promenade (the Black Crown), left into the city past the Carmel market, Ahad Ha'am,
           Rothschild Boulevard, HaRakevet and La Guardia with every patrol car in the city behind, then Ayalon North, where Dolev waits
           with a lorry whose back is open. The car drives up its ramp for real; the cut takes over once the wheels are on it.
   The line of the chase lies on the map's real streets (S.promWay8). Three places to come back to after a failure: the start, the
   turn into the city, the slip road to Ayalon. */
(function () {
  'use strict';
  const S = window.HCrewStory8; if (!S || !S.def8 || !S.CLUB8) return;
  const { clamp, lerp } = S, PI = Math.PI, hyp = Math.hypot, def8 = S.def8, wrap = a => { while (a > PI) a -= PI * 2; while (a < -PI) a += PI * 2; return a; };
  const VIA6 = [[-21846, 34850], [-22212, 35991], [-21130.5, 36516.3], [-19336, 35501], [-18533, 32256]], TURN = 1473, LANES = [1440, 2600], ROTH = 2620, AYA = 5180, LAST = 9000, STAGE = [3, 1640, 4560];   // metres along the line: the turn off the sea road, the narrow streets, Rothschild Boulevard, Ayalon North
  // how far to the right of the road the walk along the sea lies, every 50 m from s = 200 (measured on the map)
  const WALK = [13.6, 13, 12, 12.7, 15.3, 16.3, 13.6, 14.9, 16.2, 15.7, 15.2, 15.2, 16, 16.7, 15.6, 14.5, 13.2, 12.3, 11.5, 10.4, 9.5, 8], walkLat = s => { const k = clamp((s - 200) / 50, 0, WALK.length - 1.001), i = Math.floor(k); return lerp(WALK[i], WALK[i + 1], k - i); };
  C7_TEXT({
    c8_o6h: ['להתנער מהכתר השחור לאורך הטיילת', 'Shake off the Black Crown along the promenade'], c8_o6i: ['להתנער מהמשטרה', 'Lose the police'], c8_o6j: ['להיכנס למשאית של דולב', "Drive into Dolev's lorry"],
    c8_h_prom: ['הנוסעים יורים על הרכבים השחורים · Q מחליף לנשק', 'Your passengers shoot at the black cars · Q takes the gun'], c8_h_promT: ['הנוסעים יורים על הרכבים השחורים · הכפתור מחליף לנשק', 'Your passengers shoot at the black cars · the button takes the gun'],
    c8_h_ramp: ['להצטמד מאחור ולעלות על הרמפה · דולב מיישר את המשאית', 'Close in from behind and drive up the ramp · Dolev lines the lorry up'], c8_h_far: ['להתרחק מהניידות', 'Get away from the patrol cars'],
    c8_m_lorry: ['המשאית של דולב', "Dolev's lorry"], c8_f_lorry: ['המשאית המשיכה בלי הרכב', 'The lorry drove on without you'], c8_f_lorryS: ['לנסות שוב מהעלייה לאיילון', 'Try again from the slip road to Ayalon'],
    c8_7_x1: ['שני רכבים מאחור. הכתר השחור.', 'Two cars behind. Black Crown.'], c8_7_x2: ['ויקטור שלח אותם. ויקטור!', 'Victor sent them. Victor!'], c8_7_x3: ['אחר כך נדבר על ויקטור.', "We'll talk about Victor later."], c8_7_x4: ['שמאלה! עכשיו!', 'Left! Now!'],
    c8_7_x5: ['כל הניידות, רכב חשוד במרדף לכיוון רוטשילד.', 'All units, suspect vehicle in a chase towards Rothschild.'], c8_7_x6: ['כל תל אביב מחפשת אותנו.', 'All of Tel Aviv is looking for us.'], c8_7_x7: ['אני על איילון צפון. משאית לבנה, הדלת האחורית פתוחה. תיכנסו.', "I'm on Ayalon North. White lorry, back door open. Drive in."],
    c8_7_x8: ['אמרת להיכנס?', 'Did you say drive in?'], c8_7_x9: ['ראיתי את זה בסרט.', 'I saw it in a film.'], c8_7_xa: ['דולב. מאיפה המשאית?', "Dolev. Where's the lorry from?"], c8_7_xb: ['אל תשאל. יש בה גם בורקס.', "Don't ask. There are burekas in it, too."],
    c8_7_xc: ['וקסטל? אתה מאמין לו?', 'And Castel? Do you believe him?'], c8_7_xd: ['עוד לא יודע.', "I don't know yet."], c8_7_xe: ['יש אחד על הטיילת!', "There's one on the promenade!"], c8_7_xf: ['הם חסמו את הכביש!', "They've blocked the road!"], c8_7_xg: ['אז יש מדרכה.', "Then there's a pavement."],
    c8_7_xh: ['מחסום מלפנים! משמאל, משמאל!', 'Roadblock ahead! Left, left!'], c8_7_xi: ['עברתם אותי! אני מגביר.', "You passed me! I'm speeding up."]
  });

  Object.assign(S, {
    // the line of the chase on the map's roads (kept: it is the same every time)
    promWay8() {
      if (this._pw8) return this._pw8; const pts = []; let from = VIA6[0]; for (const to of VIA6.slice(1)) { const q = HIL.route(from[0], from[1], to[0], to[1], {}); if (!q) return null; from = to; for (const p of q.pts) { const l = pts[pts.length - 1]; if (l && hyp(p[0] - l[0], p[2] - l[2]) < 0.3) continue; pts.push([p[0], p[2]]); } }
      return (this._pw8 = this.path(pts, 7));
    },
    // the same line for the map and the autopilot, every 4 m between the houses, moved to the middle of the free room where a corner stands close
    line8(pa, s0, s1, tight) {
      const P = [], O = [], S0 = [], B = [], q = {}; for (let s = s0; s < s1;) { const t = s > tight[0] - 30 && s < tight[1] + 30; pa.at(Math.min(s, pa.len), q); let off = 0; if (t) { const y = HIL.ground(q.x, q.z), rx = -Math.cos(q.h), rz = Math.sin(q.h); let n = 0, bs = -1; try { n = HIL.solids(q.x, q.z, 7, B); } catch (e) { n = 0; } for (const o of [0, -0.4, 0.4, -0.8, 0.8, -1.2, 1.2, -1.6, 1.6]) { const x = q.x + rx * o, z = q.z + rz * o; let m = 3; for (let i = 0; i < n; i++) { const b = B[i]; if (!b || b.y0 > y + 2.2 || b.y1 < y + 0.4) continue; m = Math.min(m, hyp(Math.max(b.minX - x, 0, x - b.maxX), Math.max(b.minZ - z, 0, z - b.maxZ))); } const v = Math.min(m, 2.4) - Math.abs(o) * 0.05; if (v > bs + 0.01) { bs = v; off = o; } } } P.push([q.x, q.z, q.h]); O.push(off); S0.push(s); s += t ? 4 : 9; }
      return P.map((p, i) => { let a = 0, k = 0; for (let j = Math.max(0, i - 2); j <= Math.min(P.length - 1, i + 2); j++) { a += O[j]; k++; } a /= k; return [p[0] - Math.cos(p[2]) * a, p[1] + Math.sin(p[2]) * a]; });
    },
    /* cars standing across a road. list: [[metres further on, to the right, turn, kind, colour]...]; o: { cones [[ds, lat]...], hurt } -> { s, L, tick(dt, car) } */
    block8(pa, s, list, o) {
      o = o || {}; const W = this.world(), L = [], cone = [], me = this;
      for (const [ds, lat, dh, kind, col] of list) { const q = pa.at(s + ds, {}), x = q.x - Math.cos(q.h) * lat, z = q.z + Math.sin(q.h) * lat, h = q.h + dh, y = HIL.ground(x, z, HIL.ground(q.x, q.z) + 1.5), r = this.veh(kind, col || null, x, z, h, { y, seed: 5 + L.length, lights: true }); if (!r) continue; const D = r.dims || {}; L.push({ rig: r, pol: kind === 'police', on: true, mass: 2600, W: D.W || 1.9, L: D.L || 4.6, pa: { at: () => ({ h }) }, dir: 1, latV: 0, lat: 0, s: 0, x, z, y, h, v: 0 }); }
      for (const [ds, lat] of o.cones || []) { const q = pa.at(s + ds, {}), x = q.x - Math.cos(q.h) * lat, z = q.z + Math.sin(q.h) * lat; try { const g = HLAKit.prop('cone', {}); g.position.set(x, HIL.ground(x, z, L[0] ? L[0].y + 1.5 : undefined), z); this.own(g, W.scene); cone.push({ g, x, z }); } catch (e) {} }
      const B = { s, L, t: 0, tick: (dt, c) => { B.t += dt; for (const p of L) { if (p.pol) { try { p.rig.setSiren(B.t); } catch (e) {} } if (hyp(p.x - c.x, p.z - c.z) < 9) { p.v = 0; const im = me.bump(c, p, dt); if (im > 3) { me.hurtCar((im - 2) * (o.hurt || 0.004)); me.sfx('crash', { vol: 0.5 }); } } }
        for (const k of cone) if (!k.hit && hyp(k.x - c.x, k.z - c.z) < 1.5) { k.hit = 1; k.g.rotation.z = 1.4; k.g.position.y += 0.12; me.sfx('hitMetal', { vol: 0.3 }); } } };
      return B;
    },
    // the back of Dolev's lorry: a ramp dragging on the road and two doors folded against the sides -> { doors(k: 0 open .. 1 shut), up(on) }
    ramp8(rig) {
      const T = this.H.T, g = new T.Group(); g.position.set(0, 0.98, -5.34); rig.group.add(g); this.props.push(g); const G = this.geo({ metal: 0.65, rough: 0.45 }), a = 0.222; g.rotation.x = -a;
      G.box(2.24, 0.05, 4.25, 0x4c5156, 0, -0.05, -2.12).box(0.07, 0.14, 4.25, 0x7d8388, 1.1, -0.05, -2.12).box(0.07, 0.14, 4.25, 0x7d8388, -1.1, -0.05, -2.12); for (let i = 0; i < 15; i++) G.box(2.1, 0.02, 0.05, 0x80868c, 0, 0, -0.2 - i * 0.28); for (const x of [-0.72, 0.72]) G.box(0.3, 0.012, 4.1, 0xb08a20, x, 0.002, -2.12); G.done(g);
      const D = []; for (const s of [-1, 1]) { const p = new T.Group(); p.position.set(s * 1.25, 1.0, -5.37); rig.group.add(p); this.props.push(p); const K = this.geo({ metal: 0.35, rough: 0.5 }); K.box(1.24, 2.38, 0.05, 0xc9cdd0, -s * 0.62, 0, 0).box(0.05, 2.3, 0.03, 0x6d7276, -s * 1.0, 0.04, -0.04).box(0.05, 2.3, 0.03, 0x6d7276, -s * 0.3, 0.04, -0.04).box(0.3, 0.05, 0.05, 0x3a3e42, -s * 0.95, 1.0, -0.05); K.done(p); D.push([p, s]); }
      const R = { doors: k => { for (const [p, s] of D) p.rotation.y = -s * PI * 1.49 * (1 - k); }, up: k => { g.rotation.x = lerp(-a, 1.5, k); } }; R.doors(0); return R;
    }
  });

  /* ============================================================================================ the chase */
  def8('h_prom', 'il', { at: S.CLUB8.at, preset: 'night' }, function () {
    const run = this.run, N = this.night8(), F = this.save.flags, H = this.H, q3 = { high: 0, med: 1, low: 2 }[H.q]; this.skipFn = null; this.cine(false); this.rollOff8(); this.dropRigs(); this.clearProps(); const W = this.useMap('night', 0); if (!W) return; const pa = this.promWay8(); if (!pa) { console.error('HCrewStory8: no way out of Tel Aviv'); return; }
    const st0 = clamp(F.prom8 | 0, 0, 2), S0 = STAGE[st0], route = this.line8(pa, S0, LAST + 160, LANES);
    const q0 = pa.at(S0, {}), qE = pa.at(LAST, {}); this.dk = { gy: (x, z, y) => HIL.ground(x, z, y), y: HIL.ground(q0.x, q0.z) }; this.onLeave(() => { this.dk = null; });
    const back = () => this.go('h_prom'); let ps = S0, lost = 0, over = false, nF = st0 ? 9 : 0, spF = 3, spP = 0, zone = [0, 3, 5][st0], gunOff = false, blk = null, blk2 = null, blk3 = null, heli = null, HL = null, RP = null, ent = null, warn = 0, tt = 0; const said = {}, men = [], junk = [];
    const St = this.drive8({ car: N.run, at: { x: q0.x, z: q0.z, h: q0.h }, speed: st0 ? 15 : 9, to: { x: qE.x, z: qE.z, n: 'c8_m_lorry' }, route, crew: N.four, tick: (dt, c, RS) => tick(dt, c, RS) }); if (!St) return; try { HRide.goal(null); } catch (e) {}
    let tr = this.traffic8({ n: [4, 3, 1][q3] }), trOn = true; const P = this.pack({ label: t('c8_l_heat'), vmax: 33, tough: 0.5, fire: 0.62, retry: back }); P.stars = [2, 4, 5][st0];
    this.fadeIn(0.5); this.music('il_chase', st0 ? 2.4 : 1.6); this.amb(0.35, { night: 1, sea: st0 ? 0 : 0.5 }); this.obj('c8_o6', st0 ? ['c8_o6h', 'c8_o6i'] : ['c8_o6h']); if (!st0) this.tip7('c8_h_prom', 8);
    const foes = () => P.list().filter(p => p.foe).concat(J && !J.dead && J.on ? [J] : [], men.filter(m => !m.dead && ps < TURN + 40)), cops = () => P.list().filter(p => p.police), L = (who, key, o) => [who, key, o || {}], talk = (id, list) => { if (said[id]) return; said[id] = 1; this.lines(list); };
    let J = null, boxL = null;                                                             // the one that drives along the sea; the lamp inside the lorry (made now: a new lamp later would stall the picture)
    if (q3 < 2) { boxL = new H.T.PointLight(0xffe6c0, 0, 9, 1.6); W.scene.add(boxL); this.props.push(boxL); }
    const kill = (b, by) => { if (b.man) { b.dead = true; this.fall8(b.id); if (b.gun) b.gun.visible = false; } else { P.kill(b); if (b === J) { J.on = false; } } if (by) this.say(by, 'c7_1_k1', { bark: true }); };
    const G = this.guns({ driver: 'gefen', seats: [{ id: 'erez', dmg: 10, rate: 0.12, sfx: 'gunRifle' }, { id: 'ido', dmg: 30, rate: 0.62, sfx: 'shotSlam', pellets: 5, wide: 0.05 }], limit: 24, targets: foes, onKill: kill });
    const gunsOff = () => { if (gunOff) return; gunOff = true; G.end(); try { const RS = HRide.debug(); if (RS && (this.T.bot || this.T.autoD)) RS.o.autoDrive = true; } catch (e) {} }; if (st0) gunsOff();
    // sun beds, folded umbrellas and bins along the sea: whatever the jeep or our car runs over flies off
    if (!st0) for (let i = 0; i < [16, 11, 6][q3]; i++) { const s = 236 + i * [60, 86, 158][q3], q = pa.at(s, {}), lt = walkLat(s) + (i % 3 - 1) * 0.7, x = q.x - Math.cos(q.h) * lt, z = q.z + Math.sin(q.h) * lt, K = this.geo({ rough: 0.8 }); if (i % 3 === 0) { for (let k = 0; k < 3; k++) K.box(0.62, 0.07, 1.85, 0xb8b4a6, 0, 0.3 + k * 0.13, k * 0.03).box(0.62, 0.05, 0.62, 0xa8a496, 0, 0.42 + k * 0.13, -0.72, 0, 0.4); for (const a of [-0.26, 0.26]) for (const b of [-0.75, 0.75]) K.box(0.05, 0.32, 0.05, 0x8a8a86, a, 0, b); } else if (i % 3 === 1) { K.cyl(0.03, 2.5, 0x9a9a96, 0, 0, 0, 6).cyl(0.02, 1.5, 0xa03a2a, 0, 1.05, 0, 8, 0.13).cyl(0.26, 0.09, 0x4a4a48, 0, 0, 0, 10); } else { K.cyl(0.28, 0.9, 0x2a4a5a, 0, 0, 0, 12).cyl(0.3, 0.06, 0x1a2a32, 0, 0.9, 0, 12); } const g = new H.T.Group(); K.done(g); g.position.set(x, HIL.ground(x, z), z); g.rotation.y = q.h + (i % 2 ? 0.5 : -1.2); this.own(g, W.scene); junk.push({ g, x, z, v: null }); }
    const flyTick = dt => { for (const j of junk) if (j.v && j.v[1] > -40) { j.v[1] -= 13 * dt; const p = j.g.position; p.x += j.v[0] * dt; p.y += j.v[1] * dt; p.z += j.v[2] * dt; j.g.rotation.x += j.w * dt; j.g.rotation.z += j.w * 0.7 * dt; const y = HIL.ground(p.x, p.z) + 0.12; if (p.y < y && j.v[1] < 0) { p.y = y; j.v = [j.v[0] * 0.5, -j.v[1] * 0.3, j.v[2] * 0.5]; j.w *= 0.5; if (hyp(j.v[0], j.v[2]) < 0.7) j.v = [0, -99, 0]; } } };
    const smash = (x, z, h, v) => { for (const j of junk) if (!j.v && v > 3 && hyp(j.x - x, j.z - z) < 1.9) { j.v = [Math.sin(h) * v * 0.8 + (Math.random() - 0.5) * 4, 3.5 + Math.random() * 3, Math.cos(h) * v * 0.8 + (Math.random() - 0.5) * 4]; j.w = 4 + Math.random() * 6; this.sfx('crash', { x, y: 5, z, vol: 0.35 }); } };
    // the Black Crown's block: two of their cars and the men beside them
    const crownBlock = s => { const B = this.block8(pa, s, [[0, 3.7, 1.25, 'il_jeep', '#0b0b0d'], [8, -5.4, 0.16, 'il_cross', '#0c0c0e']]); for (const [i, ds, lat] of [[1, 2.2, 5.4], [2, 3.0, 2.4], [3, 10.5, -6.8]].slice(0, [3, 3, 2][q3])) { const q = pa.at(s + ds, {}), x = q.x - Math.cos(q.h) * lat, z = q.z + Math.sin(q.h) * lat, y = HIL.ground(x, z, HIL.ground(q.x, q.z) + 1.5), id = 'crown' + (60 + i); try { this.put(id, x, y, z, q.h + PI, 'aim', 1); } catch (e) { continue; } const K = this.geo({ metal: 0.5, rough: 0.5 }); K.box(0.05, 0.1, 0.72, 0x0a0a0b, 0, 0, 0).box(0.045, 0.16, 0.06, 0x0a0a0b, 0, -0.14, 0.06); const g = new H.T.Group(); K.done(g); g.position.set(x - Math.sin(q.h) * 0.52, y + 1.36, z - Math.cos(q.h) * 0.52); g.rotation.y = q.h; this.own(g, W.scene); men.push({ man: true, id, x, y, z, h: q.h + PI, hp: 34, r: 0.75, gun: g, ft: i * 0.3 }); } return B; };
    const menTick = (dt, c) => { for (const m of men) { if (m.dead) continue; const d = hyp(m.x - c.x, m.z - c.z); if (d > 95 || d < 3) continue; const a = Math.atan2(c.x - m.x, c.z - m.z), r = this.rigs[m.id]; m.h = a; if (r) r.group.rotation.y = a; if (m.gun) { m.gun.position.set(m.x + Math.sin(a) * 0.52, m.y + 1.36, m.z + Math.cos(a) * 0.52); m.gun.rotation.y = a; } m.ft -= dt; if (m.ft <= 0) { m.ft = 0.16 + Math.random() * 0.5; const hx = c.x + (Math.random() - 0.5) * 2.4, hy = c.y + 0.7 + Math.random() * 0.6, hz = c.z + (Math.random() - 0.5) * 3.4; try { const f = HLAKit.fx(this.scene); f.tracer(m.x + Math.sin(a) * 0.9, m.y + 1.4, m.z + Math.cos(a) * 0.9, hx, hy, hz, { color: 0xffc07a }); f.burst('spark', hx, hy, hz, { n: 2, speed: 3 }); } catch (e) {} this.sfx('gunRifle', { x: m.x, y: m.y + 1.3, z: m.z, intensity: 0.4 }); this.hurtCar(0.0035); } } };
    // once in the city nobody of theirs joins any more; whoever fell back is let go, the rest is still a matter for the passengers
    const dropFoes = (c, all) => { for (const p of P.list().filter(p => p.foe)) if (all || hyp(p.x - c.x, p.z - c.z) > 70) { p.rig.group.visible = false; P.ch.list = P.ch.list.filter(z => z !== p); } };
    const heliUp = c => { if (heli || H.q === 'low' && this.PHONE) return; heli = this.heliOn(c); };
    const lorry = () => { if (HL) return; HL = this.racer(pa, { kind: 'il_hauler', color: '#e8eaec', s: ps + 330, lat: 0, v: 18, mass: 14000, seed: 2, D: this.dk, grip: 6 }); if (!HL) return; try { this.seat8(HL.rig, 'dolev', 'driver'); } catch (e) {} RP = this.ramp8(HL.rig); if (boxL) { HL.rig.group.add(boxL); boxL.position.set(0, 3.05, -0.9); boxL.intensity = 1.1; } try { HL.rig.setLights(true); } catch (e) {} P.ch.o.vmax = 20; this.obj('c8_o6', [{ t: 'c8_o6h', done: true }, 'c8_o6i', 'c8_o6j']); };
    // the car in the lorry's own frame
    const rel = c => { const f = [Math.sin(HL.h), Math.cos(HL.h)], dx = c.x - HL.x, dz = c.z - HL.z; return { z: dx * f[0] + dz * f[1], x: dx * f[1] - dz * f[0] }; }, atL = (x, y, z) => { const f = [Math.sin(HL.h), Math.cos(HL.h)]; return [HL.x + f[0] * z + f[1] * x, HL.y + y, HL.z + f[1] * z - f[0] * x]; }, floorY = z => (z > -5.35 ? 1.0 : z < -9.5 ? 0 : (z + 9.5) / 4.15);
    const cam9 = { pos: [0, 0, 0], look: [0, 0, 0], fov: 50, ease: 0 }, setC = (p, l) => { for (let i = 0; i < 3; i++) { cam9.pos[i] = p[i]; cam9.look[i] = l[i]; } };
    const enter = c => {
      if (ent || over) return; const e = rel(c); ent = { t: 0, z0: e.z, x0: e.x, v0: Math.max(3, c.vf - HL.v), shot: 0, pol: [], t3: 0 }; this.winFn = null; this.labelsOff(); this.tipLine(''); this.btns(null); this.cutLines(); this.park(true); try { HRide.hud(false); } catch (er) {} this.cine(true); this.obj(null); for (const p of cops().slice()) { p.rig.group.visible = false; } P.ch.list = []; if (trOn) { tr.off(); trOn = false; }
      this.sfx('scrape', { vol: 0.6 }); this.sfx('checkpoint', { vol: 0.5 }); try { HRide.debug().cam.trauma = 0.5; } catch (er) {} cam9.fov = 52; HRide.cam(cam9); this.lines([2.9, ['gefen', 'c8_7_xa'], ['dolev', 'c8_7_xb'], 0.3, ['erez', 'c8_7_xc'], ['gefen', 'c8_7_xd']]);
    };
    const finish = () => { if (over) return; over = true; this.winFn = null; this.labelsOff(); this.tipLine(''); F.prom8 = 0; F.prom = 1; this.persist(); this.cut(() => this.go('h_spot'), 1.0); };
    // the wheels are on the ramp: from here the car belongs to the lorry
    const inside = (dt, c, RS) => {
      const E = ent; E.t += dt; HL.latT = clamp(HL.latT, -2, 2); this.racerTick(HL, dt, 17, 3); const k = clamp(E.t / 2.5, 0, 1), e = 1 - (1 - k) * (1 - k), z = lerp(E.z0, -1.95, e), x = lerp(E.x0, 0, Math.min(1, k * 2)), wb = 1.35, y0 = floorY(z - wb), y1 = floorY(z + wb), y = (y0 + y1) / 2, pit = Math.atan2(y1 - y0, wb * 2), p = atL(x, y, z);
      c.x = p[0]; c.z = p[2]; c.y = p[1]; c.h = HL.h; c.w = 0; c.vf = HL.v; c.vx = Math.sin(HL.h) * HL.v; c.vz = Math.cos(HL.h) * HL.v; if (this.dk) this.dk.y = HL.y; const g = c.rig.group; g.position.set(p[0], p[1], p[2]); g.rotation.order = 'YXZ'; g.rotation.set(-pit, HL.h, 0); try { for (const w of c.rig.wheels || []) w.spin((1 - k) * 6 * dt); } catch (er) {}
      if (k < 1 && Math.random() < dt * 26) { const s = atL((Math.random() - 0.5) * 1.8, 0.06, -9.4); try { HLAKit.fx(this.scene).burst('spark', s[0], s[1], s[2], { n: 4, speed: 5, dir: [-Math.sin(HL.h), 0.4, -Math.cos(HL.h)] }); } catch (er) {} }
      const shut = clamp((E.t - 3.1) / 1.5, 0, 1); RP.up(clamp((E.t - 2.7) / 0.9, 0, 1)); RP.doors(shut * shut * (3 - 2 * shut)); if (shut >= 1 && !E.bang) { E.bang = 1; this.sfx('metalGroan', { vol: 0.4 }); this.sfx('carDoorThunk', { vol: 0.8 }); }
      if (E.t < 2.8) { const a = E.t / 2.8; setC(atL(-3.6 + a * 0.6, 1.5 + a * 0.4, -13.5 + a * 2.2), atL(0, 1.5, -6 + a * 2)); }
      else if (E.t < 8.6) { if (E.shot < 1) { E.shot = 1; cam9.fov = 62; HRide.cam(cam9); } const a = (E.t - 2.8) / 5.8; setC(atL(0.62 - a * 0.3, 2.62 - a * 0.1, 1.28), atL(0, 1.62, -4)); }
      else { if (E.shot < 2) { E.shot = 2; cam9.fov = 40; HRide.cam(cam9); const q = pa.at(HL.s + 62, {}); E.c3 = [q.x + Math.cos(q.h) * 8.6, HIL.ground(q.x, q.z, HL.y + 1) + 1.0, q.z - Math.sin(q.h) * 8.6]; for (let i = 0; i < 3; i++) { const p3 = this.racer(pa, { kind: 'police', s: HL.s - 24 - i * 17, lat: HL.lat + (i % 2 ? -3.4 : -3.9), v: 34, seed: 3 + i, D: this.dk }); if (p3) E.pol.push(p3); } this.siren8(1); if (heli) heli.low = 1; }
        E.t3 += dt; for (const p3 of E.pol) { this.racerTick(p3, dt, 35, 6); try { p3.rig.setSiren(E.t + p3.seed * 0.3); } catch (er) {} } setC(E.c3, [HL.x, HL.y + 1.7, HL.z]); const n = Math.max(0, 5 - Math.floor((E.t3 - 0.9) / 0.55)); if (n < P.stars) { P.stars = n; this.sfx('uiPop', { vol: 0.4 }); if (!n && !E.ok) { E.ok = 1; this.toast('c8_t_clean', '#7dffb0'); this.music('il_drive', 0.6); } } if (E.t3 > 5.4) finish(); }
      P.tick(dt, c); if (heli) heli.tick(dt, c, 46);
    };
    this.winFn = () => { const c = this.car(); if (ps < AYA) { nF = 9; for (const p of foes().slice()) kill(p); gunsOff(); if (J) { J.on = false; J.dead = true; } zone = 5; ps = AYA + 40; P.stars = 5; this.putOn(c, pa, ps, 0, 24, HIL.ground(pa.at(ps, {}).x, pa.at(ps, {}).z)); lorry(); } else { lorry(); if (HL) { this.putOn(c, pa, HL.s - 14, HL.lat, HL.v + 5, HL.y); } } };
    if (this.T.bot || this.T.botGun) this.at(4, () => { if (run === this.run && !over && !gunOff && this.T.botGun) G.seat('erez'); });
    const tick = (dt, c, RS) => {
      if (this.failing || over) return; tt += dt; flyTick(dt); if (ent) { inside(dt, c, RS); return; } const q = pa.near(c.x, c.z, ps); if (q.d < 60) ps = Math.max(ps - 60, q.s); lost = q.d > 40 ? lost + dt : 0; if (RS.o.autoDrive && !G.who) RS.limit = this.paceAt(pa, ps, zone >= 5 ? 31 : ps > LANES[0] && ps < LANES[1] ? 15 : 22, 5.2);
      if (lost > 1.2) { lost = -2.5; const a = Math.min(LAST - 5, ps + 160), m = pa.at(a, {}), Lr = this.way8({ x: c.x, z: c.z, h: c.h }, { x: m.x, z: m.z }); Lr.push(...this.line8(pa, a + 12, LAST + 160, LANES)); try { HRide.reroute(Lr); } catch (e) { console.error(e); } }
      const lanes = ps > LANES[0] - 140 && ps < LANES[1]; if (trOn && (lanes || ps > AYA - 300)) { tr.off(); trOn = false; } else if (!trOn && !lanes && ps >= LANES[1] && ps < AYA - 700) { tr = this.traffic8({ n: [4, 3, 1][q3] }); trOn = true; } if (trOn) tr.tick(dt, c); if (blk) blk.tick(dt, c); if (blk2) blk2.tick(dt, c); if (blk3) blk3.tick(dt, c); menTick(dt, c);
      // one: the Black Crown along the sea
      spF -= dt; if (zone < 2 && nF < 5 && spF <= 0 && P.list().filter(p => p.foe).length < 2) { spF = 8; P.add(['il_cross', 'il_sedan', 'il_sport', 'il_cross', 'il_sedan'][nF], nF ? 76 : 38); nF++; if (nF === 1) spF = 1.6; }
      if (!st0) talk('a', [0.8, L('erez', 'c8_7_x1'), L('nehorai', 'c8_7_x2'), L('gefen', 'c8_7_x3')]);
      if (!J && !st0 && ps > 150 && ps < 600) { J = this.racer(pa, { kind: 'il_jeep', color: '#0b0b0d', seed: 4, s: Math.max(130, ps - 42), lat: walkLat(210), v: Math.max(16, c.vf + 6), mass: 2100, D: this.dk, grip: 7 }); if (J) { J.hp = 150; J.r = 2.1; J.foe = true; J.ft = 1; } }
      if (J && J.on) { const gap = J.s - ps; J.latT = walkLat(J.s); J.latMax = 7; this.racerTick(J, dt, clamp(c.vf + (7 - gap) * 0.5, 8, 30), 9); smash(J.x, J.z, J.h, J.v); if (gap > -20) talk('j', [L('ido', 'c8_7_xe')]); J.ft -= dt; if (J.ft <= 0 && Math.abs(gap) < 45) { J.ft = 0.2 + Math.random() * 0.55; const hx = c.x + (Math.random() - 0.5) * 2, hy = c.y + 0.9, hz = c.z + (Math.random() - 0.5) * 3; try { const f = HLAKit.fx(this.scene); f.tracer(J.x, J.y + 1.2, J.z, hx, hy, hz, { color: 0xffb07a }); f.burst('spark', hx, hy, hz, { n: 2, speed: 3 }); } catch (e) {} this.sfx('gunRifle', { x: J.x, y: J.y + 1, z: J.z, intensity: 0.4 }); this.hurtCar(0.004); } if (J.s > 1180 || gap < -90) { J.on = false; kill(J); } }
      smash(c.x, c.z, c.h, c.vf);
      if (zone < 1 && ps > 800) { zone = 1; P.stars = 3; blk = crownBlock(1330); } if (zone === 1 && ps > 1170) talk('b', [L('nehorai', 'c8_7_xf'), L('gefen', 'c8_7_xg')]);
      // two: the turn into the city, and the police join in
      if (zone < 2 && ps > TURN + 40) { zone = 2; P.stars = 4; nF = 9; this.obj('c8_o6', [{ t: 'c8_o6h', cur: true }, 'c8_o6i']); talk('c', [['off', 'c8_7_x5', { name: t('c7_n_pol'), radio: true }]]); this.siren8(0.8); this.music('il_chase', 2.2); }
      if (zone === 1 && ps > TURN - 112) talk('u', [L('ido', 'c8_7_x4')]);
      if (zone < 3 && ps > STAGE[1] - 20) { zone = 3; F.prom8 = 1; this.persist(); this.sfx('checkpoint'); }
      if (zone === 3 && !gunOff) { dropFoes(c, ps > ROTH - 60); if (!foes().length) { gunsOff(); this.obj('c8_o6', [{ t: 'c8_o6h', done: true }, 'c8_o6i']); } }
      spP -= dt; if (zone >= 2 && zone < 5 && spP <= 0 && cops().length < (zone > 3 ? 3 : 2) && P.list().length < 4) { spP = 5; const p = P.add('police', zone === 2 ? 60 : 78); if (p) p.hp = 1e9; }
      if (zone < 4 && ps > ROTH) { dropFoes(c, true); gunsOff(); zone = 4; P.stars = 5; this.music('il_chase', 3); talk('d', [L('nehorai', 'c8_7_x6')]); heliUp(c); }
      if (heli) heli.tick(dt, c, 34); if (zone === 4 && !blk3 && ps > 3600) blk3 = this.block8(pa, 4060, [[0, 4.1, 1.2, 'police'], [0.6, -4.3, -1.2, 'police']], { cones: [[-14, 2.7], [-14, -2.9], [-9, 2.4], [-9, -2.6]] });
      if (zone === 4 && !blk2 && ps > 3030) blk2 = this.block8(pa, 3560, [[0, 3.5, 1.35, 'police'], [7, -6.4, 0.1, 'police']], { cones: [[-16, 1.9], [-12, 2.4], [-8, 2.9], [-16, 4.6]] }); if (zone === 4 && ps > 3390 && ps < 3550) talk('k', [L('ido', 'c8_7_xh')]);
      if (ps > 4200) talk('l', [['dolev', 'c8_7_x7', { radio: true }], L('gefen', 'c8_7_x8'), ['dolev', 'c8_7_x9', { radio: true }]]);
      // three: Ayalon
      if (zone < 5 && ps > STAGE[2] - 20) { zone = 5; gunsOff(); P.stars = 5; F.prom8 = 2; this.persist(); this.sfx('checkpoint'); this.music('il_chase', 3); } if (zone >= 5 && !heli) heliUp(c); if (zone >= 5 && ps > AYA - 40) lorry();
      if (HL) {
        const gap = HL.s - ps, r = rel(c); if (gap < 90) HL.latT = clamp(q.lat, -3.6, 3.6); this.racerTick(HL, dt, HL.s > LAST - 20 ? 12 : gap < -4 ? 34 : gap > 130 ? 15 : 18, 4); if (gap < -12) talk('v', [['dolev', 'c8_7_xi', { radio: true }]]);
        if (HL.v > 5 && Math.random() < dt * 14) { const s = atL((Math.random() - 0.5) * 1.8, 0.06, -9.4); try { HLAKit.fx(this.scene).burst('spark', s[0], s[1], s[2], { n: 2, speed: 4 }); } catch (e) {} }
        try { HRide.goal(HL.x, HL.z, t('c8_m_lorry')); } catch (e) {} this.label(0, gap > -30 ? this.toScreen(HL.x, HL.y + 4.3, HL.z) : null, t('c8_m_lorry') + (gap > 25 ? ' · ' + t('c7_m_m', { n: Math.round(gap) }) : ''), '#7dffb0'); if (gap < 60 && gap > 0 && !warn) { warn = 1; this.tip7('c8_h_ramp', 9); } if (RS.o.autoDrive) RS.limit = gap > 0 ? clamp(HL.v + 3 + gap * 0.16, 12, 33) : 14;
        const nose = r.z + (c.L || 4.5) / 2; if (nose > -9.3 && r.z < -4.5 && Math.abs(r.x) < 1.0 && Math.abs(wrap(c.h - HL.h)) < 0.4 && c.vf > HL.v - 1.5) { enter(c); return; } this.bump(c, HL, dt); if (HL.s > LAST && !ent) { over = true; this.park(true); this.failCard('c8_f_lorry', 'c8_f_lorryS', back); return; }
      }
      P.tick(dt, c); if (!gunOff) G.tick(dt, c, RS); this.rigsTick(dt); this.carChip(back);
    };
    this.test = { P, G, pa, block8: crownBlock, enter: () => enter(this.car()), get HL() { return HL; }, get J() { return J; }, put: (s, v) => { ps = s; this.putOn(this.car(), pa, s, 0, v || 18, HIL.ground(pa.at(s, {}).x, pa.at(s, {}).z)); }, get ent() { return ent; } };
    this.info = () => { const c = this.car(); return { ps: Math.round(ps), z: zone, n: foes().length + '/' + cops().length, nF, stars: P.stars, v: c ? Math.round(c.vf) : 0, hp: this.rideS ? Math.round(this.rideS.hp * 100) : 0, seat: G.who, J: J ? [Math.round(J.s - ps), J.on ? 1 : 0] : 0, HL: HL ? Math.round(HL.s - ps) : 0, ent: ent ? +ent.t.toFixed(1) : 0 }; };
  });
})();
