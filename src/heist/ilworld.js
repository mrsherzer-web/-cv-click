/* HIL (the 3D half) — the Israel map as a world the engine can drive and walk in, at its true size.

   HIL.build(H, { preset = 'golden', at: [x, z], q, onProgress }) -> Promise<world>     (again while it is up: the same world, moved to `at`)
   HIL.stop()                frees everything this file made (scene, meshes, textures; the data of il.js stays in memory)
   HIL.setTime(preset, sec)  through the look (the presets of HLAKit: dawn morning noon golden dusk night)
   world = { scene, view { near, far }, il: true, look, bounds, lm, roads { route, nearest }, ground(x, z, y?), solids, ray, minimap, atlas,
             update(dt, focus, cam), warm(x, z) -> Promise (builds what surrounds a point before a cut to it), setTime, speedLimit(x, z, y), H, q }

   How it is drawn (north is -z, a unit is a metre, heights are metres above the sea):
     L0   128 m chunks round the player: the carved ground the wheels stand on (4 m cells), roads with paint, kerbs and pavements,
          buildings floor by floor, trees.
     L1   512 m chunks beyond: the same ground at 16 m cells with the woods raised to their crowns, plain road ribbons, plain buildings.
     L2   the whole map as one coarse surface under the aerial picture; L3 the country beyond the map, for the horizon; the sea.
   A level is only shown as a complete square round the player, and each coarser level is cut away (and lowered a little) under the
   finer one, so nothing is drawn twice and nothing is missing while chunks are still being built. Building packs and the sharper
   aerial picture of a region are fetched when the player comes near it. */
(function () {
  'use strict';
  const HIL = window.HIL, D = HIL.D, G = HIL.G, hyp = Math.hypot, PI = Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  let T = null, K = null;
  const TS = 128, MS = 512, FAR = 72000, VIS = 0.3;
  const QS = { high: { r0: 3, r1: 3, cell2: 120, trees: 12000, tstep: 6, budget: 5, atlas: 2048, far3: 1, cast: true },
    med: { r0: 2, r1: 2, cell2: 180, trees: 5000, tstep: 7, budget: 5, atlas: 1024, far3: 1, cast: true },
    low: { r0: 2, r1: 1, cell2: 240, trees: 2200, tstep: 9, budget: 4, atlas: 1024, far3: 2, cast: false } };
  const V = HIL.V = { scene: null, q: 'high', H: null, world: null, look: null, mats: {}, sat2: {}, U: null, c0: new Map(), c1: new Map(), pend: [], far: [], pools: null, geos: [], texs: [], matl: [],
    c0i: 1e9, c0j: 1e9, c1i: 1e9, c1j: 1e9, rv0: -1, rv1: -1, plan: true, vis: true, treeDirty: true, treeT: 0, regT: 0, fx: 0, fz: 0, packV: 0, asked: {}, meanT: 0, t: 0 };
  const Q = () => V.qo || QS[V.q] || QS.high, key = (i, j) => (i + 4096) * 8192 + (j + 4096);
  const rng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  /* ---------------------------------------------------------------- textures */
  function loadTex(file, o) { o = o || {}; return new Promise(res => { new T.TextureLoader().load(file, tx => { tx.encoding = o.srgb === false ? T.LinearEncoding : T.sRGBEncoding; tx.wrapS = tx.wrapT = o.clamp ? T.ClampToEdgeWrapping : T.RepeatWrapping;
      tx.anisotropy = Math.min(o.aniso || 4, K && K.aniso || 4); if (o.clamp && !(V.H.renderer.capabilities.isWebGL2)) { tx.generateMipmaps = false; tx.minFilter = T.LinearFilter; } V.texs.push(tx); res(tx); }, undefined, () => { console.error('HIL: no ' + file); res(null); }); }); }
  function canvasTex(w, h, o) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const tx = new T.CanvasTexture(cv); tx.encoding = T.sRGBEncoding; tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.anisotropy = Math.min(8, K && K.aniso || 4); V.texs.push(tx); tx.userData = { cv, ctx: cv.getContext('2d') }; return tx; }

  // the wall picture: 8 rows of 8 bays (a bay is 4 m of wall, one floor high), white plaster that the building's own colour tints.
  // Rows: house upper, house ground, flats upper, flats ground, the family houses of the Arab towns, towers and public buildings,
  // shops (every name invented), and a split row: the wall of a shed above, a strip of clay roof tiles below. The last bay of a row is bare.
  const SHOPS = [['מכולת השכונה', '#2e6b3a'], ['פלאפל הצומת', '#c8442a'], ['מספרת אבי', '#24507a'], ['פיצה שלוש פינות', '#b5321e'], ['ירקות ופירות', '#3d7a2c'], ['קיוסק הכיכר', '#d08a1a'], ['חומרי בניין', '#555a60']];
  function drawWalls(c, S, lit, LS) {
    const t = S / 8, r = rng(11), k = S / 2048, wins = [];
    const R4 = (i, j, u, v, w, h, f) => { c.fillStyle = f; c.fillRect((i + u) * t, (j + v) * t, w * t, h * t); };
    const line = (i, j, u0, v0, u1, v1, f, lw) => { c.strokeStyle = f; c.lineWidth = Math.max(1, (lw || 2) * k); c.beginPath(); c.moveTo((i + u0) * t, (j + v0) * t); c.lineTo((i + u1) * t, (j + v1) * t); c.stroke(); };
    const wall = (i, j, f) => { R4(i, j, 0, 0, 1, 1, f || '#f2f0ea'); for (let q = 0; q < 26; q++) { c.fillStyle = 'rgba(' + (r() > 0.5 ? '255,255,255' : '120,112,100') + ',' + (0.03 + r() * 0.05) + ')'; c.fillRect((i + r()) * t, (j + r()) * t, (0.02 + r() * 0.25) * t, (0.02 + r() * 0.2) * t); }
      c.fillStyle = 'rgba(90,84,74,0.10)'; c.fillRect(i * t, (j + 0.97) * t, t, 0.03 * t); };
    // a window: glass in an aluminium frame, a roller shutter part of the way down from its box
    const win = (i, j, u, v, w, h, o) => { o = o || {}; R4(i, j, u - 0.012, v - 0.012, w + 0.024, h + 0.024, o.frame || '#c9cbc8'); const g = c.createLinearGradient(0, (j + v) * t, 0, (j + v + h) * t); g.addColorStop(0, '#3a4c5c'); g.addColorStop(1, '#1c2630'); c.fillStyle = g; c.fillRect((i + u) * t, (j + v) * t, w * t, h * t);
      c.fillStyle = 'rgba(255,255,255,0.10)'; c.beginPath(); c.moveTo((i + u) * t, (j + v + h * 0.7) * t); c.lineTo((i + u + w * 0.55) * t, (j + v) * t); c.lineTo((i + u + w * 0.8) * t, (j + v) * t); c.lineTo((i + u) * t, (j + v + h) * t); c.fill();
      if (o.split !== 0) line(i, j, u + w / 2, v, u + w / 2, v + h, o.frame || '#c9cbc8', 3); wins.push([i + u, j + v, w, h, o.shop ? 2 : 1]);
      if (o.shut !== 0) { const s = o.shut === undefined ? (r() < 0.25 ? 1 : r() * 0.75) : o.shut; R4(i, j, u - 0.02, v - 0.06, w + 0.04, 0.055, '#dedcd4'); if (s > 0.02) { R4(i, j, u, v, w, h * s, '#e6e3da'); for (let y = 0.012; y < h * s; y += 0.022) line(i, j, u, v + y, u + w, v + y, 'rgba(120,116,104,0.55)', 1.5); if (s > 0.9) wins.pop(); } }
      if (o.bars) for (let x = 0.03; x < w; x += 0.05) line(i, j, u + x, v, u + x, v + h, '#30343a', 2); };
    const ac = (i, j, u, v) => { R4(i, j, u, v, 0.2, 0.13, '#d8d8d2'); R4(i, j, u + 0.02, v + 0.02, 0.1, 0.09, '#8a8e90'); line(i, j, u + 0.2, v + 0.13, u + 0.2, 0.99, 'rgba(110,110,104,0.6)', 2); c.fillStyle = 'rgba(60,56,50,0.18)'; c.fillRect((i + u) * t, (j + v + 0.13) * t, 0.2 * t, 0.02 * t); };
    const door = (i, j, u, w, f) => { R4(i, j, u - 0.015, 0.3, w + 0.03, 0.7, '#b9b6ae'); R4(i, j, u, 0.315, w, 0.685, f); R4(i, j, u + w * 0.12, 0.38, w * 0.76, 0.2, 'rgba(255,255,255,0.10)'); R4(i, j, u + w * 0.8, 0.66, 0.02, 0.05, '#d8c890'); };
    const rail = (i, j, v) => { R4(i, j, 0, v, 1, 0.025, '#5a5e62'); for (let x = 0.02; x < 1; x += 0.04) line(i, j, x, v, x, v + 0.3, '#5a5e62', 2); R4(i, j, 0, v + 0.3, 1, 0.03, '#8a8880'); };
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const blank = i === 7;
      if (j === 0) { wall(i, j); if (blank) continue; const m = i % 7; if (m === 0) win(i, j, 0.2, 0.3, 0.6, 0.42); else if (m === 1) { win(i, j, 0.12, 0.34, 0.3, 0.36, { split: 0 }); win(i, j, 0.58, 0.34, 0.3, 0.36, { split: 0 }); } else if (m === 2) { win(i, j, 0.18, 0.2, 0.64, 0.74, { shut: 0.3 }); rail(i, j, 0.66); }
        else if (m === 3) { win(i, j, 0.5, 0.32, 0.36, 0.4); ac(i, j, 0.12, 0.55); } else if (m === 4) win(i, j, 0.28, 0.3, 0.44, 0.44, { bars: 1, shut: 0 }); else if (m === 5) win(i, j, 0.14, 0.28, 0.72, 0.46); else { win(i, j, 0.36, 0.36, 0.28, 0.3, { split: 0, shut: 0 }); } }
      else if (j === 1) { wall(i, j); R4(i, j, 0, 0.93, 1, 0.07, 'rgba(120,112,100,0.22)'); if (blank) continue; const m = i % 7; if (m === 0) { door(i, j, 0.36, 0.26, '#6a4a32'); win(i, j, 0.72, 0.36, 0.18, 0.26, { split: 0, shut: 0, bars: 1 }); } else if (m === 1) win(i, j, 0.2, 0.3, 0.6, 0.4, { bars: 1 });
        else if (m === 2) { R4(i, j, 0.12, 0.3, 0.76, 0.7, '#cfcdc6'); for (let y = 0.33; y < 1; y += 0.06) line(i, j, 0.12, y, 0.88, y, 'rgba(110,108,100,0.6)', 2); } else if (m === 3) win(i, j, 0.14, 0.22, 0.72, 0.78, { shut: 0.2 }); else if (m === 4) { door(i, j, 0.16, 0.24, '#3a4a5a'); win(i, j, 0.52, 0.32, 0.36, 0.36); }
        else if (m === 5) { win(i, j, 0.3, 0.34, 0.4, 0.36); R4(i, j, 0.06, 0.5, 0.12, 0.2, '#9a9c98'); } else { win(i, j, 0.12, 0.3, 0.3, 0.36, { split: 0 }); ac(i, j, 0.6, 0.62); } }
      else if (j === 2) { wall(i, j); R4(i, j, 0, 0, 1, 0.035, 'rgba(120,112,100,0.25)'); if (blank) continue; const m = i % 7; if (m === 0 || m === 4) { win(i, j, 0.1, 0.18, 0.8, 0.8, { shut: m ? 0.5 : 0.15 }); R4(i, j, 0, 0.64, 1, 0.36, '#ebe8e0'); R4(i, j, 0, 0.62, 1, 0.03, '#b8b4aa'); if (m === 4) for (let x = 0.1; x < 0.9; x += 0.13) R4(i, j, x, 0.5, 0.09, 0.13, ['#c44', '#fff', '#36a', '#eb5', '#fff', '#5a8'][Math.floor(r() * 6)]); }
        else if (m === 1) { win(i, j, 0.14, 0.3, 0.44, 0.42); ac(i, j, 0.68, 0.6); } else if (m === 2) win(i, j, 0.2, 0.3, 0.6, 0.42); else if (m === 3) { win(i, j, 0.4, 0.1, 0.2, 0.8, { split: 0, shut: 0, frame: '#9a9c98' }); line(i, j, 0.4, 0.5, 0.6, 0.5, '#9a9c98', 3); }
        else if (m === 5) { win(i, j, 0.1, 0.32, 0.32, 0.4, { split: 0 }); win(i, j, 0.56, 0.32, 0.32, 0.4, { split: 0 }); } else { win(i, j, 0.22, 0.28, 0.56, 0.46); ac(i, j, 0.02, 0.78); } }
      else if (j === 3) { wall(i, j); if (blank) continue; const m = i % 7; if (m === 0 || m === 3 || m === 5) { R4(i, j, 0, 0.12, 1, 0.88, '#2a2c30'); R4(i, j, 0, 0.12, 1, 0.06, 'rgba(0,0,0,0.35)'); R4(i, j, 0.42, 0.12, 0.16, 0.88, '#d8d5cc'); if (m === 3) { R4(i, j, 0.62, 0.5, 0.3, 0.42, '#7a8a96'); R4(i, j, 0.64, 0.52, 0.26, 0.2, '#b8c4cc'); } }
        else if (m === 1) { R4(i, j, 0.2, 0.2, 0.6, 0.8, '#3a4048'); win(i, j, 0.24, 0.24, 0.52, 0.76, { shut: 0, frame: '#8a8e92' }); R4(i, j, 0.1, 0.1, 0.8, 0.09, '#c9c6bc'); } else if (m === 2) win(i, j, 0.2, 0.36, 0.6, 0.36, { bars: 1 }); else if (m === 4) { win(i, j, 0.5, 0.36, 0.36, 0.36, { bars: 1, shut: 0 }); R4(i, j, 0.1, 0.52, 0.22, 0.4, '#8f9a8a'); }
        else win(i, j, 0.16, 0.36, 0.68, 0.36, { bars: 1 }); }
      else if (j === 4) { wall(i, j, '#efece2'); for (let y = 0.125; y < 1; y += 0.125) line(i, j, 0, y, 1, y, 'rgba(150,140,120,0.22)', 2); for (let y = 0, o = 0; y < 1; y += 0.125, o ^= 1) for (let x = o * 0.125; x < 1; x += 0.25) line(i, j, x, y, x, y + 0.125, 'rgba(150,140,120,0.18)', 2); if (blank) continue; const m = i % 7;
        const arch = (u, v, w, h) => { win(i, j, u, v + w / 2, w, h - w / 2, { shut: 0, split: 0, frame: '#b0a892' }); c.fillStyle = '#b0a892'; c.beginPath(); c.arc((i + u + w / 2) * t, (j + v + w / 2) * t, (w / 2 + 0.012) * t, PI, 0); c.fill(); c.fillStyle = '#28323c'; c.beginPath(); c.arc((i + u + w / 2) * t, (j + v + w / 2) * t, w / 2 * t, PI, 0); c.fill(); };
        if (m === 0) { arch(0.14, 0.24, 0.26, 0.5); arch(0.6, 0.24, 0.26, 0.5); } else if (m === 1) { win(i, j, 0.16, 0.2, 0.68, 0.8, { shut: 0.25, frame: '#8a8478' }); rail(i, j, 0.66); } else if (m === 2) arch(0.3, 0.2, 0.4, 0.58); else if (m === 3) { win(i, j, 0.22, 0.32, 0.56, 0.4, { frame: '#8a8478' }); ac(i, j, 0.02, 0.76); }
        else if (m === 4) { door(i, j, 0.36, 0.28, '#3c5a44'); arch(0.74, 0.34, 0.16, 0.3); } else if (m === 5) { R4(i, j, 0.1, 0.3, 0.8, 0.7, '#3a3d42'); for (let y = 0.34; y < 1; y += 0.07) line(i, j, 0.1, y, 0.9, y, 'rgba(160,160,160,0.4)', 2); } else { arch(0.1, 0.3, 0.2, 0.4); arch(0.4, 0.3, 0.2, 0.4); arch(0.7, 0.3, 0.2, 0.4); } }
      else if (j === 5) { wall(i, j, '#e9e9e6'); if (blank) continue; R4(i, j, 0, 0.2, 1, 0.56, '#aeb4b8'); for (let x = 0; x < 1; x += 0.25) win(i, j, x + 0.012, 0.22, 0.226, 0.52, { shut: 0, split: 0, frame: '#8e9498' }); R4(i, j, 0, 0.78, 1, 0.03, 'rgba(90,90,90,0.25)'); }
      else if (j === 6) { wall(i, j); if (blank) continue; const s = SHOPS[i % 7]; R4(i, j, 0.03, 0.32, 0.94, 0.68, '#2c3036'); win(i, j, 0.06, 0.36, 0.5, 0.56, { shut: 0, split: 0, frame: '#8a8e92', shop: 1 }); door(i, j, 0.64, 0.26, '#3a4654'); R4(i, j, 0.03, 0.1, 0.94, 0.2, s[1]); R4(i, j, 0.03, 0.1, 0.94, 0.02, 'rgba(255,255,255,0.25)');
        c.save(); c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; let fs = 0.13 * t; c.font = '700 ' + fs + 'px Arial, "Noto Sans Hebrew", "DejaVu Sans", sans-serif'; const tw = c.measureText(s[0]).width; if (tw > 0.86 * t) { fs *= 0.86 * t / tw; c.font = '700 ' + fs + 'px Arial, "Noto Sans Hebrew", "DejaVu Sans", sans-serif'; } c.fillText(s[0], (i + 0.5) * t, (j + 0.205) * t); c.restore(); wins.push([i + 0.03, j + 0.1, 0.94, 0.2, 3]);
        c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect((i + 0.03) * t, (j + 0.3) * t, 0.94 * t, 0.03 * t); }
      else { // the shed wall (upper half) over the strip of roof tiles (lower half)
        R4(i, j, 0, 0, 1, 0.5, '#eceef0'); for (let x = 0; x < 1; x += 0.03125) { c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect((i + x) * t, j * t, 0.008 * t, 0.5 * t); c.fillStyle = 'rgba(70,76,84,0.28)'; c.fillRect((i + x + 0.018) * t, j * t, 0.008 * t, 0.5 * t); }
        R4(i, j, 0, 0.46, 1, 0.04, 'rgba(90,86,80,0.35)'); if (i === 1 || i === 4) { R4(i, j, 0.2, 0.14, 0.6, 0.36, '#8f979e'); for (let y = 0.16; y < 0.5; y += 0.03) line(i, j, 0.2, y, 0.8, y, 'rgba(50,56,62,0.5)', 2); } if (i === 2 || i === 6) { R4(i, j, 0.3, 0.08, 0.4, 0.12, '#33404c'); wins.push([i + 0.3, j + 0.08, 0.4, 0.12, 1]); } if (i === 5) door(i, j, 0.4, 0.2, '#5a6068'), R4(i, j, 0.385, 0.3, 0.23, 0.2, '#5a6068');
        const y0 = (j + 0.5) * t, hh = 0.5 * t, cols = 4, rows = 5; R4(i, j, 0, 0.5, 1, 0.5, '#a8492f');
        for (let rr = 0; rr < rows; rr++) for (let cc = 0; cc < cols; cc++) { const x = (i + cc / cols) * t, y = y0 + rr * hh / rows, w = t / cols, h = hh / rows, sh = 0.82 + r() * 0.3; const g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, 'rgb(' + (120 * sh | 0) + ',' + (50 * sh | 0) + ',' + (32 * sh | 0) + ')'); g.addColorStop(0.5, 'rgb(' + (206 * sh | 0) + ',' + (98 * sh | 0) + ',' + (62 * sh | 0) + ')'); g.addColorStop(1, 'rgb(' + (128 * sh | 0) + ',' + (54 * sh | 0) + ',' + (34 * sh | 0) + ')');
          c.fillStyle = g; c.fillRect(x, y, w, h); c.fillStyle = 'rgba(40,14,8,0.45)'; c.fillRect(x, y + h - Math.max(1, 0.012 * t), w, Math.max(1, 0.012 * t)); } } }
    // what is lit at night: about four windows in ten, the shop fronts and their signs
    if (lit) { const f = LS / 8, L = lit; L.fillStyle = '#000'; L.fillRect(0, 0, LS, LS); const r2 = rng(5); for (const w of wins) { if (w[4] === 1 && r2() > 0.42) continue; L.fillStyle = w[4] === 3 ? '#b8b8b8' : w[4] === 2 ? '#ffe9c0' : ['#ffd49a', '#ffe2b4', '#ffc880', '#cfe0ff'][Math.floor(r2() * 4)]; L.globalAlpha = w[4] === 3 ? 0.55 : 0.5 + r2() * 0.5; L.fillRect(w[0] * f, w[1] * f, w[2] * f, w[3] * f); } L.globalAlpha = 1; }
  }
  // the far picture of a wall: 4 x 4 bays, a plain window in each (some lit at night), white for the building's colour
  function drawFarWalls(c, S, lit) { const t = S / 4, r = rng(3); c.fillStyle = '#f2f0ea'; c.fillRect(0, 0, S, S); lit.fillStyle = '#000'; lit.fillRect(0, 0, S, S);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = (i + 0.24) * t, y = (j + 0.26) * t, w = 0.52 * t, h = 0.44 * t; c.fillStyle = '#d0d0cc'; c.fillRect(x - 1, y - 1, w + 2, h + 2); c.fillStyle = r() < 0.3 ? '#e2dfd6' : '#2a3642'; c.fillRect(x, y, w, h); c.fillStyle = 'rgba(90,84,74,0.16)'; c.fillRect(i * t, (j + 0.96) * t, t, 0.04 * t);
      if (r() < 0.36) { lit.fillStyle = ['#ffd49a', '#ffe2b4', '#ffc880', '#cfe0ff'][Math.floor(r() * 4)]; lit.globalAlpha = 0.5 + r() * 0.5; lit.fillRect(x, y, w, h); lit.globalAlpha = 1; } } }
  // paving stones (2 m a tile): the grey interlocking blocks of an Israeli pavement, a red one here and there
  function drawPave(c, S) { const r = rng(9), n = 10, w = S / n, h = S / (n * 2); c.fillStyle = '#8f8d88'; c.fillRect(0, 0, S, S);
    for (let j = 0; j < n * 2; j++) for (let i = -1; i < n; i++) { const x = i * w + (j & 1 ? w / 2 : 0), y = j * h, v = 150 + r() * 44, red = r() < 0.06; c.fillStyle = red ? 'rgb(' + (v + 10 | 0) + ',' + (v * 0.72 | 0) + ',' + (v * 0.62 | 0) + ')' : 'rgb(' + (v | 0) + ',' + (v * 0.99 | 0) + ',' + (v * 0.95 | 0) + ')'; c.fillRect(x + 1, y + 1, w - 2, h - 2); if (x + w > S) c.fillRect(x - S + 1, y + 1, w - 2, h - 2); } }

  /* ---------------------------------------------------------------- materials */
  const VS_PARS = '#ifndef IL_L2\nattribute vec4 aSpl; varying vec4 vSpl;\n#endif\nvarying vec3 vWp; uniform vec4 uL0; uniform vec4 uL1;\n';
  const DROP1 = '{ float ilD = max( max( uL0.x - ilW.x, ilW.x - uL0.z ), max( uL0.y - ilW.z, ilW.z - uL0.w ) ); transformed.y -= 1.3 * ( 1.0 - smoothstep( 0.0, 48.0, ilD ) ); }\n';
  const VS_MAIN = '#ifndef IL_L2\nvSpl = aSpl;\n#endif\nvec3 ilW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;\n#ifdef IL_L1\n' + DROP1 + '#endif\n#ifdef IL_L2\n{ float ilD = max( max( uL1.x - ilW.x, ilW.x - uL1.z ), max( uL1.y - ilW.z, ilW.z - uL1.w ) ); transformed.y -= 14.0 * ( 1.0 - smoothstep( 0.0, 360.0, ilD ) ); }\n#endif\nvWp = ilW;\n';
  const CUT0 = 'if ( vWp.x > uL0.x && vWp.x < uL0.z && vWp.z > uL0.y && vWp.z < uL0.w ) discard;\n';
  const FS_PARS = 'uniform sampler2D tSat; uniform vec4 uExt; uniform vec4 uL0; uniform vec4 uL1; uniform vec3 uDet; uniform float uGain; varying vec3 vWp;\n#ifdef IL_SAT2\nuniform sampler2D tSat2; uniform vec4 uSat2;\n#endif\n#ifndef IL_L2\nvarying vec4 vSpl;\n#endif\n#ifdef IL_L0\nuniform sampler2D tChap; uniform sampler2D tGrass; uniform sampler2D tRock; uniform sampler2D tPav;\n#endif\n';
  const FS_MAIN = `
#ifdef IL_L1
` + CUT0 + `#endif
#ifdef IL_L2
if ( vWp.x > uL1.x && vWp.x < uL1.z && vWp.z > uL1.y && vWp.z < uL1.w ) discard;
#endif
vec3 ilS = sRGBToLinear( texture2D( tSat, vec2( ( vWp.x - uExt.x ) * uExt.z, 1.0 - ( vWp.z - uExt.y ) * uExt.w ) ) ).rgb;
#ifdef IL_SAT2
{ vec2 ilQ = vec2( ( vWp.x - uSat2.x ) * uSat2.z, 1.0 - ( vWp.z - uSat2.y ) * uSat2.w ); vec2 ilE = min( ilQ, 1.0 - ilQ ); vec3 ilT = sRGBToLinear( texture2D( tSat2, clamp( ilQ, 0.0, 1.0 ) ) ).rgb; ilS = mix( ilS, ilT, smoothstep( 0.0, 0.03, min( ilE.x, ilE.y ) ) ); }
#endif
float ilPv = 0.0, ilWt = 0.0, ilSd = 0.0;
#ifndef IL_L2
ilWt = 1.0 - ( vSpl.x + vSpl.y + vSpl.z + vSpl.w );
ilPv = smoothstep( 0.68, 0.96, vSpl.w / ( vSpl.x + vSpl.y + vSpl.z + vSpl.w + 0.004 ) );
ilSd = smoothstep( 0.72, 0.98, vSpl.z );   // bare stone alone: the class of sand (beach, dunes, breakwaters)
#endif
{ float ilB = dot( ilS, vec3( 0.3, 0.55, 0.15 ) ), ilX = max( ilB - 0.2, 0.0 ); ilS *= ( min( ilB, 0.2 ) + ilX / ( 1.0 + ilX / mix( 0.12, 0.22, ilSd ) ) ) / max( ilB, 0.001 ); }   // a 10 m picture mixes white roofs into the ground of a town: bright ground is held back
{ float ilB = dot( ilS, vec3( 0.3, 0.55, 0.15 ) ), ilM = max( ilS.r, max( ilS.g, ilS.b ) ), ilQs = ( ilM - min( ilS.r, min( ilS.g, ilS.b ) ) ) / max( ilM, 0.001 ), ilWs = smoothstep( 0.2, 0.42, ilQs ) * step( ilS.b, ilS.r ); ilS = mix( ilS, ilB * vec3( 0.88, 1.12, 0.5 ), 0.62 * ilWs * ( 1.0 - ilPv ) * ( 1.0 - ilSd ) ); ilS = mix( ilS, ilB * vec3( 1.03, 1.0, 0.95 ), 0.86 * ilPv ); }   // the picture was taken in the dry season: straw and bare soil lean to the green of the rest of the year
#ifdef IL_L0
{ float ilK = 1.0 - smoothstep( uDet.x, uDet.y, length( vWp - cameraPosition ) ); vec2 ilP = vWp.xz;
  vec3 ilG = sRGBToLinear( texture2D( tGrass, ilP * 0.137 ) ).rgb; float ilA = texture2D( tPav, ilP * 0.19 ).g * 2.0;
  #ifdef IL_LOW
  vec3 ilDt = ilG, ilDm = vec3( 0.361, 0.234, 0.115 ); float ilN = vSpl.x + vSpl.y + vSpl.z + 0.004;
  #else
  vec3 ilC = sRGBToLinear( texture2D( tChap, ilP * 0.091 ) ).rgb, ilR = sRGBToLinear( texture2D( tRock, ilP * 0.071 ) ).rgb; vec3 ilSw = vSpl.xyz + vec3( 0.0, 0.004, 0.0 ); float ilN = ilSw.x + ilSw.y + ilSw.z;
  vec3 ilDt = ( ilC * ilSw.x + ilG * ilSw.y + ilR * ilSw.z ) / ilN, ilDm = ( vec3( 0.190, 0.142, 0.071 ) * ilSw.x + vec3( 0.361, 0.234, 0.115 ) * ilSw.y + vec3( 0.403, 0.257, 0.141 ) * ilSw.z ) / ilN;
  #endif
  ilS *= mix( 1.0, max( 1.0, 0.058 / max( dot( ilS, vec3( 0.3, 0.55, 0.15 ) ), 0.004 ) ), ilK );   // under the trees the picture shows their tops: the floor is lighter
  float ilLs = dot( ilS, vec3( 0.3, 0.55, 0.15 ) ), ilLd = dot( ilDm, vec3( 0.3, 0.55, 0.15 ) );
  vec3 ilNat = mix( ilS * ( ilDt / ilDm ), ilDt * ( ilLs / ilLd ), 0.4 * uDet.z );
  ilS = mix( ilS, mix( ilS * ilA, ilNat, ilN / ( ilN + vSpl.w ) ), ilK ); }
#endif
#ifndef IL_L2
ilS *= 1.0 - 0.5 * smoothstep( 0.12, 0.46, ilWt ); ilWt = smoothstep( 0.46, 0.54, ilWt ); ilS = mix( ilS, vec3( 0.012, 0.024, 0.023 ), ilWt );   // ponds and rivers: a wet bank, then dark water
#endif
diffuseColor.rgb *= ilS * uGain;
`;
  const FS_POND = `if ( ilWt > 0.01 ) { vec2 q = vWp.xz; vec3 w = vec3( sin( q.x * 1.7 + q.y * 0.6 ) + sin( q.x * 0.53 - q.y * 1.1 ) + 0.6 * sin( q.x * 3.9 + q.y * 2.3 ), 0.0, sin( q.y * 1.9 - q.x * 0.4 ) + sin( q.y * 0.47 + q.x * 0.9 ) + 0.6 * sin( q.y * 4.3 - q.x * 1.7 ) ) * 0.011 * ( 1.0 - 0.88 * smoothstep( 0.08, 0.7, length( fwidth( q ) ) ) ); normal = normalize( mix( normal, ( viewMatrix * vec4( normalize( vec3( w.x, 1.0, w.z ) ), 0.0 ) ).xyz, ilWt ) ); }
`;
  // the night: the nearest street lamps and the player's headlights light the ground and the walls inside the material itself (their places are uniforms: no light is ever added to the scene)
  const lampN = () => ({ high: 10, med: 6, low: 3 })[V.q] || 6;
  function night(m, key, leaf) {   // leaf: foliage swallows most of a headlight's beam and a little of a lamp's
    const n = lampN(), b0 = m.onBeforeCompile, fl = v => v.toFixed(2); key = key || m.customProgramCacheKey();
    m.onBeforeCompile = (sh, r) => { if (b0) b0.call(m, sh, r); sh.uniforms.ilLp = V.U.ilLp; sh.uniforms.ilHp = V.U.ilHp; sh.uniforms.ilHd = V.U.ilHd;
      sh.vertexShader = 'varying vec3 vIlP;\n' + sh.vertexShader.replace('#include <project_vertex>', '#ifdef USE_INSTANCING\nvIlP = ( modelMatrix * instanceMatrix * vec4( transformed, 1.0 ) ).xyz;\n#else\nvIlP = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;\n#endif\n#include <project_vertex>');
      sh.fragmentShader = 'varying vec3 vIlP; uniform vec4 ilLp[ ' + n + ' ]; uniform vec4 ilHp; uniform vec4 ilHd;\n' + sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
{ vec3 ilNw = normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz ), ilLt = vec3( 0.0 );
  for ( int i = 0; i < ` + n + `; i ++ ) { vec3 d = ilLp[ i ].xyz - vIlP; float r2 = dot( d, d ); if ( ilLp[ i ].w > 0.001 && r2 < 480.0 ) { float k = 1.0 - r2 / 480.0; ilLt += vec3( 1.0, 0.7, 0.4 ) * ( ` + fl(leaf ? 0.8 : 1) + ` * ilLp[ i ].w * k * k * ( 0.3 + 0.7 * max( dot( ilNw, d ) * inversesqrt( r2 + 0.01 ), 0.0 ) ) * 92.0 / ( r2 + 82.0 ) ); } }
  if ( ilHp.w > 0.001 ) { vec3 d = vIlP - ilHp.xyz; float r = length( d ) + 0.01, c = dot( d, ilHd.xyz ) / r; ilLt += vec3( 1.0, 0.92, 0.78 ) * ( ` + fl(leaf ? 0.26 : 1) + ` * ilHp.w * smoothstep( 0.86, 0.985, c ) * ( 1.0 - smoothstep( 14.0, 62.0, r ) ) / ( 1.0 + r * r / 420.0 ) * ( 0.45 + 0.55 * max( - dot( ilNw, d ) / r, 0.0 ) ) ); }
  reflectedLight.directDiffuse += diffuseColor.rgb * ilLt; }`); };
    m.customProgramCacheKey = () => key + 'n' + n; return m;
  }
  const _lm = { t: 0, l: [], k: [], n: 0 }; HIL.lamps = []; HIL.nightMat = (m, key) => night(m, key);   // a material of the story that takes the light of the lamps too
  function nightTick(dt, cam) {
    const U = V.U.ilLp.value, on = K.U.lamp.value, H0 = V.U.ilHp.value, H1 = V.U.ilHd.value;
    // the headlights of the car being driven
    let c = null; if (on > 0.02 && window.HRide && HRide.active && HIL.headOn !== false) { try { c = HRide.debug().car; } catch (e) { c = null; } } if (c && c.x === c.x) { const fx = Math.sin(c.h), fz = Math.cos(c.h), f = (c.L || 4.5) / 2 - 0.2; H0.set(c.x + fx * f, c.y + 0.75, c.z + fz * f, 1.9 * on); const l = hyp(1, 0.075); H1.set(fx / l, -0.075 / l, fz / l, 0); } else H0.w = 0;
    if (on < 0.02 || !cam) { for (const v of U) v.w = 0; _lm.k.length = 0; return; }
    _lm.t -= dt; if (_lm.t <= 0) { _lm.t = 0.16; const e = cam.matrixWorld.elements, fl = hyp(e[8], e[10]) || 1, x = cam.position.x - e[8] / fl * 26, z = cam.position.z - e[10] / fl * 26, L = _lm.l; L.length = 0; const kind = V.pools ? V.pools.lamp : -1;
      for (const ch of V.c0.values()) { if (!ch.on || !ch.props || ch.ox > x + 115 || ch.ox + TS < x - 115 || ch.oz > z + 115 || ch.oz + TS < z - 115) continue; const p = ch.props; for (let i = 0; i < p.length; i += 7) if (p[i + 3] === kind) { const dx = p[i] - x, dz = p[i + 2] - z, d = dx * dx + dz * dz; if (d < 13225) L.push([d, p[i] + Math.sin(p[i + 5]) * 1.5, p[i + 1] + 7.4, p[i + 2] + Math.cos(p[i + 5]) * 1.5]); } }
      for (const q of HIL.lamps) { const dx = q[0] - x, dz = q[2] - z, d = dx * dx + dz * dz; if (d < 13225) L.push([d, q[0], q[1], q[2], q[3] || 1, q]); }   // the story's own lamps: [x, y, z, power]
      L.sort((a, b) => a[0] - b[0]); if (L.length > U.length) L.length = U.length; const id = q => q[5] ? q[5].id || (q[5].id = 's' + (++_lm.n)) : Math.round(q[1] * 4) + ':' + Math.round(q[3] * 4), want = new Map(L.map(q => [id(q), q]));
      for (let i = 0; i < U.length; i++) { const k = _lm.k[i]; if (k && want.has(k.id)) { k.to = 1; want.delete(k.id); } else if (k) k.to = 0; }
      for (let i = 0; i < U.length && want.size; i++) { if (_lm.k[i] && U[i].w > 0.02) continue; const [d, q] = want.entries().next().value; want.delete(d); _lm.k[i] = { id: d, to: 1, p: q[4] || 1, src: q[5] }; U[i].set(q[1], q[2], q[3], 0.001); } }
    for (let i = 0; i < U.length; i++) { const k = _lm.k[i]; if (!k) { U[i].w = 0; continue; } if (k.src) { U[i].x = k.src[0]; U[i].y = k.src[1]; U[i].z = k.src[2]; } const w = 1.35 * on * k.to * k.p; U[i].w += (w - U[i].w) * Math.min(1, dt * 7); if (!k.to && U[i].w < 0.02) { U[i].w = 0; _lm.k[i] = null; } }
  }
  function terrMat(lod, s2) {
    const m = new T.MeshStandardMaterial({ vertexColors: lod < 2, roughness: 1, metalness: 0 }); m.defines = { LK_AP: '' }; m.defines['IL_L' + lod] = ''; if (s2) m.defines.IL_SAT2 = ''; if (V.q === 'low') m.defines.IL_LOW = ''; m.envMapIntensity = 0.55;
    m.onBeforeCompile = sh => { const u = sh.uniforms, U = V.U; for (const k of ['tSat', 'uExt', 'uL0', 'uL1', 'uDet', 'uGain', 'tChap', 'tGrass', 'tRock', 'tPav']) u[k] = U[k]; if (s2) { u.tSat2 = { value: s2.tex }; u.uSat2 = { value: s2.rect }; }
      sh.vertexShader = VS_PARS + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VS_MAIN); sh.fragmentShader = FS_PARS + sh.fragmentShader.replace('#include <map_fragment>', FS_MAIN); if (lod < 2) sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix( roughnessFactor, 0.1, ilWt );').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + FS_POND); };
    m.customProgramCacheKey = () => 'ilT' + lod + (s2 ? 's' : '') + V.q; if (lod < 2) night(m); V.matl.push(m); return m;
  }
  function terrMatFor(lod, x, z) { const rn = HIL.region(x, z), s2 = rn && V.sat2[rn] ? V.sat2[rn] : null, k = lod + (s2 ? rn : ''); return V.mats['t' + k] || (V.mats['t' + k] = terrMat(lod, s2)); }
  // roads: the kit's asphalt under vertex tones; a vertex colour past 2 is paint or concrete (its own colour, the asphalt's grain over it)
  function roadMat(lod) {
    // the kit's asphalt photo without its pale stains (assets/il/il_road.jpg, made by tools/ilmap/roadtex.py), lifted to the same sun-bleached grey
    const a = K.mat.asphalt, S = V.q === 'high' ? 512 : 256, map = V.roadMap || (V.roadMap = K.ctex(S, S, (c, w, h, im) => { if (im) c.drawImage(im, 0, 0, w, h); c.globalAlpha = im ? 0.66 : 1; c.fillStyle = '#7c7a75'; c.fillRect(0, 0, w, h); c.globalAlpha = 1; }, { tile: 5, file: 'il/il_road.jpg' })), m = new T.MeshStandardMaterial({ map, normalMap: lod ? null : a.normalMap || null, roughness: 0.93, metalness: 0, vertexColors: true }); if (!lod && a.normalMap && a.normalScale) m.normalScale.copy(a.normalScale);
    m.defines = { LK_AP: '' }; if (lod) m.defines.IL_L1 = ''; m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -6;
    m.onBeforeCompile = sh => { sh.uniforms.uL0 = V.U.uL0; sh.uniforms.uMean = V.U.uMean;
      sh.vertexShader = 'varying vec3 vWp; uniform vec4 uL0;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 ilW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;\n#ifdef IL_L1\n' + DROP1 + '#endif\nvWp = ilW;\n');
      sh.fragmentShader = 'varying vec3 vWp; uniform vec4 uL0; uniform float uMean;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#ifdef IL_L1\n' + CUT0 + '#endif\n#include <map_fragment>')
        .replace('#include <color_fragment>', '#ifdef USE_COLOR\nif ( vColor.r > 1.9 ) { float ilG = dot( diffuseColor.rgb, vec3( 0.3333 ) ) / uMean; diffuseColor.rgb = ( vColor.rgb - 2.0 ) * ( 0.72 + 0.28 * clamp( ilG, 0.0, 2.0 ) ); } else diffuseColor.rgb *= vColor;\n#endif'); };
    m.customProgramCacheKey = () => 'ilR' + lod; night(m); V.matl.push(m); return m;
  }
  function paveMat() { const tx = canvasTex(256, 256); drawPave(tx.userData.ctx, 256); tx.repeat.set(0.5, 0.5); tx.needsUpdate = true; const m = new T.MeshStandardMaterial({ map: tx, roughness: 0.9, metalness: 0, vertexColors: true }); m.defines = { LK_AP: '' }; m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -3; m.onBeforeCompile = null; night(m, 'ilP'); V.matl.push(m); return m; }
  const LAMP = sh => { sh.uniforms.lkLamp = K.U.lamp; sh.fragmentShader = 'uniform float lkLamp;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= lkLamp;'); };
  function wallMat() { const S = Q().atlas, LS = 512, a = canvasTex(S, S), l = canvasTex(LS, LS); drawWalls(a.userData.ctx, S, l.userData.ctx, LS); a.needsUpdate = l.needsUpdate = true;
    const m = new T.MeshStandardMaterial({ map: a, emissiveMap: l, emissive: new T.Color(1.6, 1.5, 1.3), roughness: 0.9, metalness: 0, vertexColors: true }); m.defines = { LK_AP: '' }; m.onBeforeCompile = LAMP; m.customProgramCacheKey = () => 'ilW0'; night(m); V.matl.push(m); return m; }
  function farWallMat() { const a = canvasTex(256, 256), l = canvasTex(256, 256); drawFarWalls(a.userData.ctx, 256, l.userData.ctx); a.repeat.set(0.25, 0.25); l.repeat.set(0.25, 0.25); a.needsUpdate = l.needsUpdate = true;
    const m = new T.MeshStandardMaterial({ map: a, emissiveMap: l, emissive: new T.Color(1.6, 1.5, 1.3), roughness: 0.92, metalness: 0, vertexColors: true }); m.defines = { LK_AP: '' };
    m.onBeforeCompile = sh => { LAMP(sh); sh.uniforms.uL0 = V.U.uL0; sh.vertexShader = 'attribute vec2 aCen; uniform vec4 uL0;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n{ vec2 ilC = ( modelMatrix * vec4( aCen.x, 0.0, aCen.y, 1.0 ) ).xz; if ( ilC.x > uL0.x && ilC.x < uL0.z && ilC.y > uL0.y && ilC.y < uL0.w ) gl_Position = vec4( 0.0, 0.0, 2.0, 1.0 ); }'); };
    m.customProgramCacheKey = () => 'ilW1'; V.matl.push(m); return m; }

  /* ---------------------------------------------------------------- meshes from the builders' arrays */
  function sphereOf(g, v, stride, n, size) { let y0 = 1e9, y1 = -1e9; for (let i = 0; i < n; i++) { const y = v[i * stride + 1]; if (y < y0) y0 = y; if (y > y1) y1 = y; } if (!n) { y0 = y1 = 0; } g.boundingSphere = new T.Sphere(new T.Vector3(size / 2, (y0 + y1) / 2, size / 2), hyp(size * 0.76, (y1 - y0) / 2) + 4); }
  function meshMB(mb, mat, ox, oz, size, xn) {
    if (!mb || !mb.nv) return null; const d = mb.done(), st = 11 + (xn || 0), g = new T.BufferGeometry(), ib = new T.InterleavedBuffer(d.v, st);
    g.setAttribute('position', new T.InterleavedBufferAttribute(ib, 3, 0)); g.setAttribute('normal', new T.InterleavedBufferAttribute(ib, 3, 3)); g.setAttribute('uv', new T.InterleavedBufferAttribute(ib, 2, 6)); g.setAttribute('color', new T.InterleavedBufferAttribute(ib, 3, 8)); if (xn) g.setAttribute('aCen', new T.InterleavedBufferAttribute(ib, 2, 11));
    g.setIndex(new T.BufferAttribute(d.i, 1)); sphereOf(g, d.v, st, d.nv, size); const m = new T.Mesh(g, mat); m.position.set(ox, 0, oz); m.matrixAutoUpdate = false; m.updateMatrix(); m.receiveShadow = true; m.visible = false; m.userData.rlSkip = true; V.scene.add(m); return m;
  }
  function meshTerr(t, mat, ox, oz, size) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(t.pos, 3)); g.setAttribute('normal', new T.BufferAttribute(t.nrm, 3)); g.setAttribute('aSpl', new T.BufferAttribute(t.spl, 4, true)); g.setAttribute('color', new T.BufferAttribute(t.col, 3, true)); g.setIndex(new T.BufferAttribute(t.idx, 1));
    sphereOf(g, t.pos, 3, t.nv, size); g.boundingSphere.radius += 30; const m = new T.Mesh(g, mat); m.position.set(ox, 0, oz); m.matrixAutoUpdate = false; m.updateMatrix(); m.receiveShadow = true; m.visible = false; m.userData.rlSkip = true; V.scene.add(m); return m; }
  const drop = m => { if (!m) return; V.scene.remove(m); m.geometry.dispose(); };

  /* ---------------------------------------------------------------- chunks */
  const STEP0 = [
    ch => { ch.terr = meshTerr(G.terrain(ch.ox, ch.oz, 4, 33, 0), terrMatFor(0, ch.ox + 64, ch.oz + 64), ch.ox, ch.oz, TS); },
    ch => { const r = G.roads(ch.ox, ch.oz, TS, 0); ch.road = meshMB(r.road, V.mats.road0, ch.ox, ch.oz, TS); ch.pave = meshMB(r.pave, V.mats.pave, ch.ox, ch.oz, TS); },
    ch => { drop(ch.bld); const b = G.buildings(ch.ox, ch.oz, TS, 0); ch.bld = meshMB(b.wall, V.mats.wall0, ch.ox, ch.oz, TS); if (ch.bld) { ch.bld.castShadow = Q().cast; ch.bld.visible = ch.on; } ch.pv = V.packV; },
    ch => { ch.trees = G.trees(ch.ox, ch.oz, TS, Q().tstep); V.treeDirty = true;
      if (HIL.kitChunk) { try { HIL.kitDrop(ch.sign); ch.sign = null; const k = HIL.kitChunk(ch.ox, ch.oz); ch.props = k.props; if (k.mesh) { k.mesh.visible = ch.on; V.scene.add(k.mesh); ch.sign = k.mesh; } } catch (e) { if (!V.kitErr) { V.kitErr = true; console.error('HIL kit chunk', e); } } } }];
  const STEP1 = [
    ch => { ch.terr = meshTerr(G.terrain(ch.ox, ch.oz, 16, 33, 1), terrMatFor(1, ch.ox + 256, ch.oz + 256), ch.ox, ch.oz, MS); },
    ch => { const r = G.roads(ch.ox, ch.oz, MS, 1); ch.road = meshMB(r.road, V.mats.road1, ch.ox, ch.oz, MS); },
    ch => { drop(ch.bld); const b = G.buildings(ch.ox, ch.oz, MS, 1); ch.bld = meshMB(b.wall, V.mats.wall1, ch.ox, ch.oz, MS, 2); if (ch.bld) ch.bld.visible = ch.on; ch.pv = V.packV; }];
  function newChunk(lv, ci, cj) { const s = lv ? MS : TS; return { lv, ci, cj, ox: ci * s, oz: cj * s, s: 0, n: lv ? 3 : 4, ok: false, on: false, dead: false, terr: null, road: null, pave: null, bld: null, trees: null, props: null, sign: null, pv: -1 }; }
  function dropChunk(ch) { ch.dead = true; drop(ch.terr); drop(ch.road); drop(ch.pave); drop(ch.bld); ch.terr = ch.road = ch.pave = ch.bld = null; if ((ch.trees && ch.trees.length) || (ch.props && ch.props.length)) V.treeDirty = true; ch.trees = ch.props = null; if (ch.sign) { HIL.kitDrop(ch.sign); ch.sign = null; } }
  function show(ch, on) { if (ch.on === on) return; ch.on = on; if (ch.terr) ch.terr.visible = on; if (ch.road) ch.road.visible = on; if (ch.pave) ch.pave.visible = on; if (ch.bld) ch.bld.visible = on; if (ch.sign) ch.sign.visible = on; }
  function plan(lv, ci, cj) {
    const M = lv ? V.c1 : V.c0, r = (lv ? Q().r1 : Q().r0) + 1;
    for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) { const k = key(ci + di, cj + dj); if (!M.has(k)) M.set(k, newChunk(lv, ci + di, cj + dj)); }
    for (const [k, ch] of M) if (Math.max(Math.abs(ch.ci - ci), Math.abs(ch.cj - cj)) > r + 1) { dropChunk(ch); M.delete(k); }
    V.plan = true; V.vis = true;
  }
  function sortPend() { const fx = V.fx, fz = V.fz, a = []; for (const ch of V.c0.values()) if (ch.s < ch.n) { ch.pri = hyp(ch.ox + 64 - fx, ch.oz + 64 - fz); a.push(ch); } for (const ch of V.c1.values()) if (ch.s < ch.n) { ch.pri = hyp(ch.ox + 256 - fx, ch.oz + 256 - fz) - 420; a.push(ch); }
    a.sort((p, q) => p.pri - q.pri); V.pend = a; V.plan = false; }
  // the largest complete square of built chunks round the middle one
  function ringOK(M, ci, cj, rmax) { let rv = -1; for (let r = 0; r <= rmax; r++) { let ok = true; for (let dj = -r; dj <= r && ok; dj++) for (let di = -r; di <= r; di++) { if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue; const ch = M.get(key(ci + di, cj + dj)); if (!ch || !ch.ok) { ok = false; break; } } if (!ok) break; rv = r; } return rv; }
  function visibility() {
    const q = Q(), rv1 = ringOK(V.c1, V.c1i, V.c1j, q.r1), rv0 = rv1 >= 1 ? ringOK(V.c0, V.c0i, V.c0j, q.r0) : -1, U = V.U; V.rv0 = rv0; V.rv1 = rv1;
    if (rv0 >= 0) U.uL0.value.set((V.c0i - rv0) * TS, (V.c0j - rv0) * TS, (V.c0i + rv0 + 1) * TS, (V.c0j + rv0 + 1) * TS); else U.uL0.value.set(1e9, 1e9, -1e9, -1e9);
    if (rv1 >= 0) U.uL1.value.set((V.c1i - rv1) * MS, (V.c1j - rv1) * MS, (V.c1i + rv1 + 1) * MS, (V.c1j + rv1 + 1) * MS); else U.uL1.value.set(1e9, 1e9, -1e9, -1e9);
    const L0 = U.uL0.value;
    for (const ch of V.c0.values()) show(ch, ch.ok && Math.max(Math.abs(ch.ci - V.c0i), Math.abs(ch.cj - V.c0j)) <= rv0);
    for (const ch of V.c1.values()) show(ch, ch.ok && Math.max(Math.abs(ch.ci - V.c1i), Math.abs(ch.cj - V.c1j)) <= rv1 && !(ch.ox >= L0.x && ch.oz >= L0.y && ch.ox + MS <= L0.z && ch.oz + MS <= L0.w));
    V.vis = false; V.treeDirty = true;
  }
  function stream(fx, fz, budget) {
    V.fx = fx; V.fz = fz; const a = Math.floor(fx / TS), b = Math.floor(fz / TS), c = Math.floor(fx / MS), d = Math.floor(fz / MS);
    if (c !== V.c1i || d !== V.c1j) { V.c1i = c; V.c1j = d; plan(1, c, d); } if (a !== V.c0i || b !== V.c0j) { V.c0i = a; V.c0j = b; plan(0, a, b); }
    if (V.plan) sortPend();
    const t0 = performance.now(); let did = false;
    while (V.pend.length && performance.now() - t0 < budget) { const ch = V.pend[0]; if (ch.dead || ch.s >= ch.n) { V.pend.shift(); continue; }
      try { (ch.lv ? STEP1 : STEP0)[ch.s](ch); } catch (e) { console.error('HIL chunk', ch.lv, ch.ci, ch.cj, ch.s, e); } ch.s++; if (ch.s >= ch.n) { V.pend.shift(); if (!ch.ok) { ch.ok = true; did = true; } } }
    if (did) V.vis = true; if (V.vis) visibility();
  }
  const complete = () => V.rv0 >= Q().r0 && V.rv1 >= Q().r1;

  /* ---------------------------------------------------------------- the far ground, the country beyond, the sea */
  // the sea's sheet is a net with small meshes round the player: as one huge rectangle its depth came out wrong by metres near the camera, and the water lay over the beach
  const SEA_UV = '140.0'; V.seaT = { value: 0 };   // metres to one repeat of the sea's photo; the ripples' clock
  const SEA_MEAN = '0.0465, 0.149, 0.1635';   // the photo's mean colour (linear)
  const SEA = [-95000, -40000, -18000, -8000, -4000, -2000, -1000, -500, -250, -120, 0, 120, 250, 500, 1000, 2000, 4000, 8000, 18000, 40000, 95000];
  // a tile of small waves as slopes (r, g = 0.5 + slope): sums of sines that close on themselves
  let _rip = null; function rippleTex() {
    if (_rip) return _rip; const N = 256, D = new Float32Array(N * N * 2), B = new Uint8Array(N * N * 4); let s = 77; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 44; i++) { const k = 3 + Math.pow(r(), 1.6) * 30, a = 0.6 + (r() - 0.5) * 2.3, kx = Math.round(Math.cos(a) * k), ky = Math.round(Math.sin(a) * k), l = Math.hypot(kx, ky) || 1, am = 1 / Math.pow(l, 0.45), f = r() * 6.283; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const c = Math.cos((kx * x + ky * y) / N * 6.28318 + f) * am, o = (y * N + x) * 2; D[o] += c * kx / l; D[o + 1] += c * ky / l; } }
    let m = 0; for (const v of D) m = Math.max(m, Math.abs(v)); for (let i = 0; i < N * N; i++) { B[i * 4] = 127.5 + D[i * 2] / m * 127; B[i * 4 + 1] = 127.5 + D[i * 2 + 1] / m * 127; B[i * 4 + 2] = 128; B[i * 4 + 3] = 255; }
    _rip = new T.DataTexture(B, N, N, T.RGBAFormat); _rip.wrapS = _rip.wrapT = T.RepeatWrapping; _rip.magFilter = T.LinearFilter; _rip.minFilter = T.LinearMipmapLinearFilter; _rip.generateMipmaps = true; _rip.anisotropy = 4; _rip.needsUpdate = true; return _rip;
  }
  function seaAt(x, z) {
    const m = V.sea; if (!m) return; const at = m.userData.at; if (at && Math.abs(at[0] - x) < 90 && Math.abs(at[1] - z) < 90) return; const n = SEA.length, sx = Math.round(x / 140) * 140, sz = Math.round(z / 140) * 140; m.userData.at = [sx, sz];
    const P = m.geometry.attributes.position, U = m.geometry.attributes.uv; for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) { const lz = SEA[j], lx = Math.min(sx + SEA[i], sz + lz < -45900 ? 9400 : 3000) - sx;   // (the bay of Haifa and the mouth of the Kishon reach further east)
      P.setXYZ(k, lx, 0, lz); U.setXY(k, lx / 140, -lz / 140); } P.needsUpdate = true; U.needsUpdate = true; m.position.set(sx, -0.4, sz); m.updateMatrix(); m.matrixWorldNeedsUpdate = true;
  }
  function* buildFar() {
    const E = D.idx.ext, q = Q(), cell = q.cell2, nx = Math.ceil((E[2] - E[0]) / cell) + 1, nz = Math.ceil((E[3] - E[1]) / cell) + 1, hh = new Float32Array(nx * nz), PN = 32, mat = V.mats.terr2 = terrMat(2, null);
    for (let j = 0; j < nz; j++) { const z = Math.min(E[3], E[1] + j * cell); for (let i = 0; i < nx; i++) { const x = Math.min(E[2], E[0] + i * cell); let h = HIL.demH(x, z); if (h < 0.6) h = HIL.shoreY(x, z, h); hh[j * nx + i] = h; } if ((j & 31) === 31) yield 0.2 * j / nz; }
    const H2 = (i, j) => hh[clamp(j, 0, nz - 1) * nx + clamp(i, 0, nx - 1)];
    for (let pj = 0; pj < nz - 1; pj += PN) { for (let pi = 0; pi < nx - 1; pi += PN) { const w = Math.min(PN, nx - 1 - pi) + 1, d = Math.min(PN, nz - 1 - pj) + 1, edge = pi === 0 || pj === 0 || pi + PN >= nx - 1 || pj + PN >= nz - 1, pos = new Float32Array(w * d * 3), nrm = new Float32Array(w * d * 3), idx = new Uint16Array((w - 1) * (d - 1) * 6); let y0 = 1e9, y1 = -1e9, k = 0;
        for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) { const gi = pi + i, gj = pj + j, o = (j * w + i) * 3; let y = H2(gi, gj); if (edge && (gi === 0 || gj === 0 || gi === nx - 1 || gj === nz - 1)) y -= 90; pos[o] = Math.min(E[2], E[0] + gi * cell); pos[o + 1] = y; pos[o + 2] = Math.min(E[3], E[1] + gj * cell);
          const gx = H2(gi + 1, gj) - H2(gi - 1, gj), gz = H2(gi, gj + 1) - H2(gi, gj - 1), l = 1 / hyp(gx, 2 * cell, gz); nrm[o] = -gx * l; nrm[o + 1] = 2 * cell * l; nrm[o + 2] = -gz * l; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        for (let j = 0; j < d - 1; j++) for (let i = 0; i < w - 1; i++) { const o = j * w + i; idx[k++] = o; idx[k++] = o + w; idx[k++] = o + 1; idx[k++] = o + w + 1; idx[k++] = o + 1; idx[k++] = o + w; }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nrm, 3)); g.setIndex(new T.BufferAttribute(idx, 1));
        const cx = (pos[0] + pos[(w * d - 1) * 3]) / 2, cz = (pos[2] + pos[(w * d - 1) * 3 + 2]) / 2; g.boundingSphere = new T.Sphere(new T.Vector3(cx, (y0 + y1) / 2, cz), hyp(w * cell / 2, d * cell / 2, (y1 - y0) / 2) + 20);
        const m = new T.Mesh(g, mat); m.matrixAutoUpdate = false; m.receiveShadow = false; m.userData.rlSkip = true; V.scene.add(m); V.far.push(m); } yield 0.2 + 0.6 * pj / nz; }
    // the country beyond the map: 500 m cells, a muted ground colour by height (it is only ever seen through the haze)
    const F = V.farPack; if (F) { const m3 = F.meta, st = q.far3, fx = Math.floor((m3.nx - 1) / st) + 1, fz = Math.floor((m3.nz - 1) / st) + 1, c3 = m3.cell * st, hA = F.A.h, pos = new Float32Array(fx * fz * 3), col = new Float32Array(fx * fz * 3), ins = new Uint8Array(fx * fz), ix = [];
      for (let j = 0; j < fz; j++) for (let i = 0; i < fx; i++) { const x = m3.x0 + i * c3, z = m3.z0 + j * c3, o = (j * fx + i) * 3; let h = hA[j * st * m3.nx + i * st]; if (h === m3.none) h = 0; const inside = x > E[0] + 1 && x < E[2] - 1 && z > E[1] + 1 && z < E[3] - 1; ins[j * fx + i] = inside ? 1 : 0;
        if (h < 0.6 && x < 6000) h = -4; pos[o] = x; pos[o + 1] = inside ? h - 60 : h; pos[o + 2] = z; const t = clamp(h / 700, 0, 1), dry = clamp((x - 16000) / 30000, 0, 1) * 0.6 + (h < -50 ? 0.4 : 0);
        col[o] = 0.2 - 0.05 * t + 0.14 * dry; col[o + 1] = 0.175 - 0.02 * t + 0.07 * dry; col[o + 2] = 0.1 - 0.02 * t + 0.03 * dry; }
      for (let j = 0; j < fz - 1; j++) for (let i = 0; i < fx - 1; i++) { const o = j * fx + i; if (ins[o] && ins[o + 1] && ins[o + fx] && ins[o + fx + 1]) continue; ix.push(o, o + fx, o + 1, o + fx + 1, o + 1, o + fx); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setIndex(new T.BufferAttribute(new Uint32Array(ix), 1)); g.computeVertexNormals(); g.computeBoundingSphere();
      const mat3 = new T.MeshLambertMaterial({ vertexColors: true }); mat3.defines = { LK_AP: '' }; V.matl.push(mat3); const m = new T.Mesh(g, mat3); m.matrixAutoUpdate = false; m.frustumCulled = false; m.userData.rlSkip = true; V.scene.add(m); V.far.push(m); }
    yield 0.9;
    // the sea: one sheet a little under the shore line, west of the land
    { const n = SEA.length, g = new T.BufferGeometry(), ix = []; g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * n * 3), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(n * n * 3).map((v, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(n * n * 2), 2));
      for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i; ix.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); } g.setIndex(ix);
      const tx = V.tex.sea, mat = new T.MeshStandardMaterial({ map: tx || null, color: new T.Color(0.5, 0.78, 0.95), roughness: 0.22, metalness: 0, envMapIntensity: 1.5 }); mat.defines = { LK_AP: '' };
      // from the air one repeated photo reads as tiles: three turned copies in different sizes, and the ripples calm down with the distance
      mat.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#ifdef USE_MAP
	vec2 sB = vec2( vUv.x * 0.309 - vUv.y * 0.951, vUv.x * 0.951 + vUv.y * 0.309 ) * 0.71 + 0.31, sC = vec2( vUv.y * 0.93 + vUv.x * 0.36, vUv.y * 0.36 - vUv.x * 0.93 ) * 0.117 + 0.57;
	float sF = length( fwidth( vUv ) ), s1 = smoothstep( 0.006, 0.07, sF ), s2 = smoothstep( 0.05, 0.6, sF );
	vec3 sM = vec3( SEA_M ), sa = mapTexelToLinear( texture2D( map, vUv ) ).rgb - sM, sb = mapTexelToLinear( texture2D( map, sB ) ).rgb - sM, sc = mapTexelToLinear( texture2D( map, sC ) ).rgb - sM;
	diffuseColor.rgb *= max( vec3( 0.0 ), sM + mix( sa * 0.78 + sb * 0.5, sb * 0.42 + sc * 0.4, s1 ) * ( 1.0 - 0.72 * s2 ) );
#endif`.replace('SEA_M', SEA_MEAN));
        // small waves in the shading: a low sun breaks into glitter on them (a flat sheet showed it as one white bar)
        if (V.q !== 'low') { sh.uniforms.ilRip = { value: rippleTex() }; sh.uniforms.ilRt = V.seaT; sh.fragmentShader = 'uniform sampler2D ilRip; uniform float ilRt;\n' + sh.fragmentShader.replace('#include <normal_fragment_maps>', `{ vec2 wP = vUv * SEA_U; float wF = length( fwidth( wP ) ), wn = 1.0 - 0.8 * smoothstep( 0.12, 2.6, wF ); vec2 wR = ( texture2D( ilRip, wP / 28.0 + vec2( 0.031, 0.017 ) * ilRt ).rg + texture2D( ilRip, vec2( wP.y, - wP.x ) / 8.75 + vec2( -0.043, 0.052 ) * ilRt ).rg - 1.0 ) * 0.62 * wn;
	normal = normalize( ( viewMatrix * vec4( normalize( vec3( wR.x, 1.0, wR.y ) ), 0.0 ) ).xyz ); roughnessFactor = mix( roughnessFactor, 0.4, smoothstep( 0.1, 1.6, wF ) ); }`.replace('SEA_U', SEA_UV)); } }; mat.customProgramCacheKey = () => 'ilSea' + (V.q !== 'low' ? 'R' : '');
      V.matl.push(mat); const m = new T.Mesh(g, mat); m.matrixAutoUpdate = false; m.frustumCulled = false; m.receiveShadow = false; m.userData.rlSkip = true; m.renderOrder = -5; V.scene.add(m); V.far.push(m); V.sea = m; m.userData.at = null; seaAt(V.fx, V.fz); }
    yield 1;
  }

  /* ---------------------------------------------------------------- the hours over this map: the kit's presets with their own evening (the city's is made for streets between walls: on open hills it went red and black) */
  const LOOKS = {
    golden: { ltE: 24, sunI: 3.1, sunC: '#ffd3a4', fillI: 0.2, hemiI: 0.86, hemiS: '#c6cbdc', hemiG: '#8d7e68', fog: '#d8bda4', tintS: [1.42, 1.07, 0.76], tintA: [0.8, 0.86, 1.02], apGlow: '#ff9d50', glowK: 1.1, rWarm: 0.26 },
    dusk: { sunE: 1.6, ltE: 14, sunI: 1.5, sunC: '#ffb184', fillI: 0.16, hemiI: 0.95, hemiS: '#a3a3c2', hemiG: '#5e5150', fog: '#a98d90', fogK: 1.25, tintS: [2.0, 1.12, 0.64], tintA: [0.62, 0.68, 0.98], disc: 1.0, glare: 0.5, stars: 0.06, lamp: 0.6, exp: 0.86 },
    dawn: { ltE: 13, sunI: 2.3, sunC: '#ffbe88', fillI: 0.16, hemiI: 0.86, hemiS: '#bfbdcc', hemiG: '#7f6e5c', fog: '#c6b0a6', lamp: 0.15, exp: 0.82 },
    // the blue quarter of an hour before the sun is up
    first: { base: 'dawn', sky: 0.42, sunE: -4, ltE: 20, sunI: 0.42, sunC: '#a8b6e0', fillI: 0.12, hemiI: 0.66, hemiS: '#8c9ac6', hemiG: '#3e3c46', zen: '#243c6c', mid: '#6f7aa4', fog: '#7f7f9a', fogK: 1.25, tintS: [1.7, 0.92, 0.62], tintA: [0.56, 0.68, 1.04], apGlow: '#ff8a58', glowK: 0.8, cloudLit: '#b98a94', cloudDark: '#474a62', stars: 0.22, disc: 0, glare: 0.12, lamp: 0.85, exp: 0.86 } };
  const lookName = n => (LOOKS[n] ? 'il_' + n : n);
  function looks() { for (const n in LOOKS) { const k = 'il_' + n; if (!K.PRESETS[k]) { const b = LOOKS[n].base || n; K.PRESETS[k] = Object.assign({}, K.PRESETS[b], LOOKS[n]); K.SKYPH[k] = Object.assign({}, K.SKYPH[b]); if (LOOKS[n].sky) K.SKYPH[k].g *= LOOKS[n].sky; } } }

  /* ---------------------------------------------------------------- the trees round the player: a bark trunk under clumps of leaves that turn to the camera
     (assets/il/il_leaves: eight clumps of this country's trees, modelled and rendered for the map: pine, pine, olive, eucalyptus / citrus, kermes oak,
     ficus, cypress; the palms wear the kit's sheet). Farther off the simple shapes below stand for them */
  const NEAR = { high: { r: 130, cap: 420, n: 1 }, med: { r: 96, cap: 280, n: 0.8 }, low: { r: 48, cap: 90, n: 0.5 } };
  function nearGeo(kind, dens) {
    const tg = K.geo(), cg = K.geo(); let q = 0; const R = () => G.rnd(kind * 41 + 5, q++, 9), TINT = [[1.25, 1.2, 1.25], [1.3, 1.25, 1.25], [1.2, 1.15, 1.15], [0.95, 0.95, 0.95], [1.3, 1.25, 1.2], [1.05, 1.02, 1.0]][kind] || [1.1, 1.1, 1.05];
    const card = (x, y, z, hs, cell, nx, ny, nz, b, sw) => { const l = Math.hypot(nx, ny, nz) || 1, fl = R() < 0.5, u0 = (cell % 4) / 4 + 0.003, u1 = (cell % 4 + 1) / 4 - 0.003, v0 = 1 - (Math.floor(cell / 4) + 1) / 2 + 0.003, v1 = v0 + 0.494, i0 = cg.nv(); cg._c = [TINT[0] * b, TINT[1] * b, TINT[2] * b]; cg.sway(sw, 0.03, x + z);
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { cg.rm(sx, sy, hs, 0); cg.v(x, y, z, nx / l, ny / l, nz / l, (sx < 0) !== fl ? u0 : u1, sy < 0 ? v0 : v1); } cg.i.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3); };
    const dome = (cx, cy, cz, Rh, Rv, hs, n, cells, low, sw) => { const m = Math.max(3, Math.round(n * dens)), big = Math.pow(n / m, 0.4); for (let k = 0; k < m; k++) { const a = k * 2.39996 + R() * 0.6, ct = 1 - (k + 0.5) / m * (low || 1.5), st = Math.sqrt(Math.max(0, 1 - ct * ct)), f = 0.7 + R() * 0.24, x = Math.cos(a) * st * Rh * f, y = ct * Rv * f, z = Math.sin(a) * st * Rh * f;
        card(cx + x, cy + y, cz + z, hs * big * (0.86 + R() * 0.28), cells[k % cells.length], x / Rh, y / Rv + 0.35, z / Rh, (0.9 + R() * 0.2) * clamp(0.78 + y / Rv * 0.3, 0.6, 1.08), sw); }
      for (let k = 0; k < (dens > 0.7 ? 3 : 1); k++) { const a = k * 2.1 + R(); card(cx + Math.cos(a) * Rh * 0.25, cy - Rv * 0.1 + R() * Rv * 0.3, cz + Math.sin(a) * Rh * 0.25, hs * big * 1.15, cells[k % cells.length], Math.cos(a), 0.4, Math.sin(a), 0.5, sw); } };
    const trunk = (P, r0, r1, c, seg) => { tg.sway(null).col(c).rm(0.95, 0).tube(P, k => r0 + (r1 - r0) * Math.pow(k, 0.7), seg || 6, {}); };
    if (kind === 0) { trunk([[0, -0.4, 0], [0.1, 1.8, 0.05], [0.02, 3.8, -0.05], [0.25, 6.4, 0.1]], 0.23, 0.09, '#a3978b'); trunk([[0.05, 3.6, 0], [-0.7, 4.7, 0.4], [-1.2, 5.3, 0.7]], 0.08, 0.04, '#a3978b', 4); trunk([[0.05, 4.3, 0], [0.8, 5.6, -0.5]], 0.08, 0.04, '#a3978b', 4); dome(0.2, 6.7, 0, 2.5, 1.9, 1.5, 17, [0, 1], 1.55, 0.1); dome(-1.2, 5.3, 0.7, 1.1, 0.7, 1.05, 4, [1, 0], 1.3, 0.09); }
    else if (kind === 1) { trunk([[0, -0.4, 0], [0, 2, 0]], 0.16, 0.1, '#7a6656', 5); const n = Math.round(34 * dens); for (let k = 0; k < n; k++) { const u = (k + 0.5) / n, y = 0.7 + u * 8.4, rr = (u < 0.35 ? 0.3 + u * 1.0 : 0.65 * Math.pow((1 - u) / 0.65, 0.75)) * 0.62, a = k * 2.39996; card(Math.cos(a) * rr, y, Math.sin(a) * rr, 1.02 - 0.5 * u, 7, Math.cos(a) * 0.45, 0.6, Math.sin(a) * 0.45, (0.92 + R() * 0.12) * (0.82 + u * 0.24), 0.03 + u * 0.07); } }
    else if (kind === 2) { trunk([[0, -0.4, 0], [0.08, 1.2, 0], [-0.05, 2.7, 0.08]], 0.3, 0.18, '#968b80'); trunk([[0, 2.2, 0], [1.0, 3.6, 0.4]], 0.13, 0.05, '#968b80', 4); trunk([[0, 2.2, 0], [-0.9, 3.7, -0.5]], 0.13, 0.05, '#968b80', 4); dome(0, 4.1, 0, 2.9, 2.1, 1.55, 18, [5], 1.6, 0.08); }
    else if (kind === 3) { trunk([[0, -0.4, 0], [0.12, 0.7, 0.05], [-0.06, 1.5, -0.05], [0.2, 2.4, 0.1]], 0.34, 0.14, '#9a8c7c', 7); trunk([[0, 1.3, 0], [-0.7, 2.5, 0.3]], 0.14, 0.05, '#9a8c7c', 4); trunk([[0, 1.2, 0], [0.6, 2.4, -0.4]], 0.12, 0.05, '#9a8c7c', 4); dome(0, 3.1, 0, 1.95, 1.35, 1.2, 15, [2], 1.55, 0.07); }
    else if (kind === 4) { trunk([[0, -0.3, 0], [0, 1.4, 0]], 0.12, 0.07, '#7d6e5e', 5); dome(0, 2.0, 0, 1.15, 1.15, 0.95, 11, [4], 1.75, 0.04); }
    else if (kind === 5) { trunk([[0, -0.4, 0], [0.15, 3.5, 0], [-0.05, 7.0, 0.1], [0.3, 10.8, 0]], 0.3, 0.1, '#d8cfc0', 7); trunk([[0, 6.2, 0], [-1.2, 8.4, 0.6]], 0.1, 0.04, '#d8cfc0', 4); trunk([[0, 5.6, 0], [1.1, 7.6, -0.8]], 0.1, 0.04, '#d8cfc0', 4); dome(0.3, 11.2, 0, 2.3, 2.2, 1.6, 14, [3], 1.6, 0.17); dome(-1.4, 8.8, 0.7, 1.4, 1.3, 1.25, 6, [3], 1.5, 0.15); dome(1.3, 7.9, -0.9, 1.2, 1.2, 1.15, 5, [3], 1.5, 0.15); }
    else { dome(0, 0.55, 0, 0.8, 0.55, 0.78, 6, [5, 2], 1.2, 0.05); dome(0.6, 0.4, 0.3, 0.45, 0.35, 0.5, 3, [2, 5], 1.1, 0.05); }
    return [tg.i.length ? tg.build() : null, cg.build()];
  }
  function buildNear() {
    const N = NEAR[V.q] || NEAR.high, lo = V.q === 'high' ? '' : '_lo', src = K.mat.leafCard; if (!src || HIL.T && HIL.T.noLeaf) return;
    const mat = (map, alpha, twin) => { const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0, map, alphaMap: alpha, alphaTest: 0.4, side: T.DoubleSide }); m.defines = { LK_AP: '' }; m.envMapIntensity = 1.0; m.onBeforeCompile = (sh, r) => { twin.onBeforeCompile(sh, r); sh.fragmentShader = sh.fragmentShader.replace('normal = normalize( vNormal );', 'normal = normalize( normalize( vNormal ) + vec3( 0.0, 0.0, 0.8 ) );'); }; m.customProgramCacheKey = () => 'ilLeafCard'; m.userData.lkOwn = true; night(m, null, true); V.matl.push(m); return m; };   // (night: the leaves take the light of the lamps as the walls and the ground do)
    const bark = ownMat(K.mat.trunk); if (!bark.userData.ilNight) { bark.userData.ilNight = 1; night(bark); }
    const pool = (geo, m, cap, o) => { const im = new T.InstancedMesh(geo, m, cap); if (o.col) im.instanceColor = new T.BufferAttribute(new Float32Array(cap * 3).fill(1), 3); im.count = 0; im.frustumCulled = false; im.castShadow = !!o.cast; im.receiveShadow = !!o.recv && V.q !== 'low'; im.userData.rlSkip = true; if (o.cast && m.userData.lkDepth) im.customDepthMaterial = m.userData.lkDepth; V.pools.grp.add(im); V.near.im.push(im); return im; };
    Promise.all([loadTex(HIL.DIR + 'il_leaves' + lo + '.jpg', { clamp: true }), loadTex(HIL.DIR + 'il_leaves_a' + lo + '.png', { clamp: true, srgb: false }), loadTex('assets/m4/palms' + lo + '.jpg', { clamp: true }), loadTex('assets/m4/palms_a' + lo + '.png', { clamp: true, srgb: false })]).then(([map, al, pm, pa]) => {
      if (!V.scene || !V.pools || !map || !al) return; V.near = { im: [], k: [], r: N.r, cap: N.cap, x: 1e9, z: 1e9 }; const lm = mat(map, al, src), shade = V.q !== 'low';
      for (let k = 0; k < 8; k++) { let tr = null, cr = null, cm = lm;
        if (k === 6) { if (!pm || !pa) { V.near.k.push(null); continue; } let gr = null; try { gr = K.prop('palmDate', { h: 8.2, lod: 1, cards: 1, seed: 1, shade: false }); } catch (e) { console.error(e); } if (!gr || gr.children.length < 2) { V.near.k.push(null); continue; } const cp = m0 => { const g = new T.BufferGeometry(); for (const a in m0.geometry.attributes) { let at = m0.geometry.attributes[a]; if (a === 'color' && at.array.some(v => v !== v)) { at = at.clone(); const A = at.array, n = at.itemSize, base = [1.12, 1.09, 1.04, 1]; for (let i = 0; i < A.length; i++) if (A[i] !== A[i]) A[i] = base[i % n]; V.palmFix = (V.palmFix || 0) + 1; } g.setAttribute(a, at); } g.setIndex(m0.geometry.index); return g; }; tr = cp(gr.children[0]); cr = cp(gr.children[1]); cm = mat(pm, pa, src); V.palmMat = mat(pm, pa, src); }   // (palmMat: for palms outside these pools, ilmarks.js)
        else [tr, cr] = nearGeo(k, N.n);
        const cap = k === 1 || k === 6 ? Math.ceil(N.cap * 0.4) : N.cap; V.near.k.push({ n: 0, cap, im: [tr ? pool(tr, bark, cap, { recv: true }) : null, pool(cr, cm, cap, { col: true, recv: true }), shade ? pool(V.pools.im[k].geometry.clone(), ownMat(K.mat.leafShade), cap, { cast: true }) : null].filter(Boolean), col: tr ? 1 : 0 }); }
      V.treeDirty = true; }).catch(e => console.error('HIL trees', e));
  }

  /* ---------------------------------------------------------------- trees: one instanced mesh a kind, filled from the chunks that are shown */
  function treeGeo(kind) {
    const g = K.geo(), trunk = (r0, r1, h, c) => { g.sway(null).col(c).rm(0.95, 0).cyl(0, -0.4, 0, r0, r1, h + 0.4, 5, { caps: '' }); },
      blob = (x, y, z, rx, ry, rz, c, seg, rings, sw) => { g.sway(sw === undefined ? 0.1 : sw, 0.02, x * 2 + z).col(c).rm(0.9, 0); const j = g.nv(); g.sph(x, y, z, rx, ry, rz, seg || 6, rings || 4); g.jitter(j, Math.min(rx, ry) * 0.2, 3 + kind); };
    if (kind === 0) { trunk(0.2, 0.12, 5.4, '#5c4836'); blob(0.2, 6.7, 0.1, 2.7, 1.8, 2.5, '#40592f'); blob(-1.0, 5.5, 0.6, 1.7, 1.1, 1.6, '#35502a', 5, 3); blob(1.0, 7.7, -0.4, 1.5, 1.0, 1.5, '#4b6636', 5, 3); }
    else if (kind === 1) { trunk(0.15, 0.1, 1.1, '#5a4a3a'); g.sway(0.05, 0.01, 0).col('#2e4a2c').rm(0.9, 0); g.cyl(0, 0.8, 0, 0.5, 0.78, 2.4, 6, { caps: '' }); g.col('#34522f').cyl(0, 3.2, 0, 0.78, 0.5, 3.0, 6, { caps: '' }); g.col('#3b5a34').cyl(0, 6.2, 0, 0.5, 0.04, 3.4, 6, { caps: '' }); }
    else if (kind === 2) { trunk(0.26, 0.2, 2.6, '#54463a'); blob(0, 4.4, 0, 3.1, 2.3, 3.0, '#4a6230', 7, 4); blob(1.5, 3.6, 0.9, 1.7, 1.2, 1.6, '#3f562a', 5, 3); }
    else if (kind === 3) { trunk(0.3, 0.2, 1.7, '#6a5e52'); blob(-0.5, 3.0, 0.2, 1.9, 1.3, 1.8, '#77845c', 6, 3); blob(0.8, 3.5, -0.3, 1.6, 1.2, 1.6, '#8a9670', 5, 3); }
    else if (kind === 4) { trunk(0.12, 0.1, 1.0, '#4a4034'); blob(0, 2.2, 0, 1.5, 1.4, 1.5, '#2f5a2a', 6, 4, 0.04); }
    else if (kind === 5) { trunk(0.3, 0.16, 9.5, '#b4aa98'); blob(0.4, 11.5, 0, 2.6, 2.4, 2.4, '#5a7046', 6, 3, 0.16); blob(-1.4, 9.0, 0.8, 1.8, 1.7, 1.7, '#4f6640', 5, 3, 0.16); blob(1.3, 8.0, -0.9, 1.5, 1.6, 1.5, '#667c50', 5, 3, 0.16); }
    else if (kind === 6) { trunk(0.24, 0.2, 6.4, '#6e5c44'); g.col('#4c6a30').rm(0.85, 0); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + (i & 1) * 0.3, ca = Math.cos(a), sa = Math.sin(a), up = (i % 3) * 0.35, px = -sa * 0.32, pz = ca * 0.32; const P = [[0, 6.3, 0], [ca * 1.5, 6.9 + up, sa * 1.5], [ca * 2.8, 6.5 + up * 0.5, sa * 2.8], [ca * 3.7, 5.3, sa * 3.7]];
        for (let s = 0; s < 3; s++) { const A = P[s], B = P[s + 1], w0 = s === 0 ? 0.5 : 1, w1 = s === 2 ? 0.25 : 1; g.sway(0.05 + s * 0.09, 0.04, i); g.quad([A[0] - px * w0, A[1], A[2] - pz * w0], [A[0] + px * w0, A[1], A[2] + pz * w0], [B[0] + px * w1, B[1], B[2] + pz * w1], [B[0] - px * w1, B[1], B[2] - pz * w1]); } } }
    else { blob(0, 0.55, 0, 1.1, 0.8, 1.0, '#5d6b3c', 5, 3, 0.05); blob(0.6, 0.4, 0.3, 0.7, 0.55, 0.7, '#77804c', 5, 2, 0.05); }
    return g.build();
  }
  // a kit material of our own: this renderer keeps one program a material, and an instanced mesh without colours next to one that has them breaks it
  function ownMat(src) { if (!src) return src; const c = V.own || (V.own = new Map()); let m = c.get(src); if (m) return m; m = src.clone(); m.defines = Object.assign({}, src.defines); m.onBeforeCompile = src.onBeforeCompile; if (Object.prototype.hasOwnProperty.call(src, 'customProgramCacheKey')) m.customProgramCacheKey = src.customProgramCacheKey; m.userData = Object.assign({}, src.userData, { lkOwn: true }); V.matl.push(m); c.set(src, m); return m; }
  function buildTrees() { const cap = Q().trees, mat = ownMat(K.mat.leaf), grp = new T.Group(); grp.name = 'il-trees'; V.scene.add(grp); const kk = HIL.kitKinds || []; V.pools = { grp, im: [], n: new Int32Array(8 + kk.length), lamp: -1, glow: null, gn: 0 };
    const mk = (geo, m, count, cast) => { const im = new T.InstancedMesh(geo, m, count); im.instanceColor = new T.BufferAttribute(new Float32Array(im.instanceMatrix.count * 3).fill(1), 3); im.count = 0; im.frustumCulled = false; im.castShadow = cast; im.receiveShadow = false; im.userData.rlSkip = true; if (m.userData.lkDepth) im.customDepthMaterial = m.userData.lkDepth; grp.add(im); return im; };
    for (let k = 0; k < 8; k++) V.pools.im.push(mk(treeGeo(k), mat, k === 0 || k === 7 ? cap : Math.ceil(cap * 0.6), V.q === 'high'));
    kk.forEach((kd, i) => { V.pools.im.push(mk(kd.geo(K), ownMat(K.mat.paint), kd.cap[V.q] || kd.cap.med, V.q === 'high' && kd.name !== 'lamp' && kd.name !== 'signal')); if (kd.name === 'lamp') V.pools.lamp = 8 + i; });
    // the light a street lamp throws on the road (not on the low setting: it is a lot of blended area)
    if (V.pools.lamp >= 0 && V.q !== 'low' && K.mat.pool) { const g = new T.BufferGeometry(), Rr = 7.5, c = new T.Color('#ffd9a0').convertSRGBToLinear().multiplyScalar(0.55);
      g.setAttribute('position', new T.Float32BufferAttribute([-Rr, 0, -Rr, -Rr, 0, Rr, Rr, 0, Rr, Rr, 0, -Rr], 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 0, 1, 1, 1, 1, 0], 2)); g.setAttribute('color', new T.Float32BufferAttribute([c.r, c.g, c.b, c.r, c.g, c.b, c.r, c.g, c.b, c.r, c.g, c.b], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
      const pm = K.mat.pool.clone(); pm.uniforms = Object.assign({}, K.mat.pool.uniforms); pm.polygonOffset = true; pm.polygonOffsetFactor = -5; pm.polygonOffsetUnits = -18; pm.vertexShader = pm.vertexShader.replace('p = instanceMatrix * p;', 'p = instanceMatrix * p; vC *= smoothstep( 62.0, 100.0, length( ( modelViewMatrix * vec4( instanceMatrix[ 3 ].xyz, 1.0 ) ).xyz ) );'); V.matl.push(pm);
      const im = new T.InstancedMesh(g, pm, V.pools.im[V.pools.lamp].instanceMatrix.count); im.count = 0; im.frustumCulled = false; im.castShadow = false; im.receiveShadow = false; im.renderOrder = 3; im.userData.rlSkip = true; grp.add(im); V.pools.glow = im; } V.near = null; buildNear(); }
  const _M = { m: null, q: null, s: null, p: null, c: null, up: null, q2: null, e: null };
  function fillTrees(cam) {   // cam: the camera in the map's own frame (a fight's camera lives in the frame of its place)
    const P = V.pools; if (!P) return; if (!_M.m) { _M.m = new T.Matrix4(); _M.q = new T.Quaternion(); _M.s = new T.Vector3(); _M.p = new T.Vector3(); _M.c = new T.Color(); _M.up = new T.Vector3(0, 1, 0); _M.q2 = new T.Quaternion(); _M.e = new T.Euler(0, 0, 0, 'YXZ'); }
    const ax = V.c0i * TS, az = V.c0j * TS; P.grp.position.set(ax, 0, az); P.grp.updateMatrixWorld(true); P.n.fill(0); P.gn = 0; let total = 0; const cm = cam || V.H && V.H.camera, N = V.near && cm && cm.position.y - (HIL.terrainH(cm.position.x, cm.position.z) || 0) < 190 ? V.near : null, nr2 = N ? N.r * N.r : 0; if (V.near) { for (const q of V.near.k) if (q) q.n = 0; V.near.x = cm ? cm.position.x : 0; V.near.z = cm ? cm.position.z : 0; }
    // a grove holds more trees than the pool of its kind: the ring shrinks until it holds them, so the nearest are always the detailed ones
    const nk2 = _M.nk || (_M.nk = new Float64Array(8)); if (N) { nk2.fill(0); for (const ch of V.c0.values()) { if (!ch.on || !ch.trees || Math.max(ch.ox - N.x, N.x - ch.ox - TS) > N.r || Math.max(ch.oz - N.z, N.z - ch.oz - TS) > N.r) continue; const t = ch.trees; for (let i = 0; i < t.length; i += 7) { const dx = t[i] - N.x, dz = t[i + 2] - N.z; if (dx * dx + dz * dz < nr2) nk2[t[i + 3] | 0]++; } } for (let k = 0; k < 8; k++) { const q = N.k[k]; nk2[k] = !q ? 0 : nk2[k] > q.cap ? nr2 * q.cap / nk2[k] * 0.9 : nr2; } }
    for (const ch of V.c0.values()) if (ch.on && ch.trees) total += ch.trees.length / 7; const thin = total > Q().trees ? Q().trees / total : 1;
    for (const ch of V.c0.values()) { if (!ch.on) continue;
      for (let pass = 0; pass < 2; pass++) { const t = pass ? ch.props : ch.trees; if (!t) continue; for (let i = 0; i < t.length; i += 7) { const k = t[i + 3] | 0; if (k < 8 && thin < 1 && G.rnd(Math.round(t[i] * 3), Math.round(t[i + 2] * 3), 21) > thin) continue; const im = P.im[k], n = P.n[k]; if (!im || n >= im.instanceMatrix.count) continue;
          const sc = t[i + 4], tint = t[i + 6]; _M.p.set(t[i] - ax, t[i + 1], t[i + 2] - az); _M.q.setFromAxisAngle(_M.up, t[i + 5]);
          if (k < 8) { _M.s.set(sc, sc * (0.9 + 0.2 * tint), sc); _M.m.compose(_M.p, _M.q, _M.s); _M.c.setRGB(tint, tint * (0.96 + 0.08 * ((k * 7 + (i / 7 | 0)) % 5) / 5), tint * 0.94);
            if (N) { const dx = t[i] - N.x, dz = t[i + 2] - N.z, q = N.k[k]; if (q && q.n < q.cap && dx * dx + dz * dz < nk2[k]) { for (let c = 0; c < q.im.length; c++) { q.im[c].setMatrixAt(q.n, _M.m); if (c === q.col) q.im[c].setColorAt(q.n, _M.c); } q.n++; continue; } }
            im.setMatrixAt(n, _M.m); im.setColorAt(n, _M.c); }
          else { _M.s.set(sc, sc, sc); _M.m.compose(_M.p, _M.q, _M.s); im.setMatrixAt(n, _M.m);
            // a lamp's pool of light lies on the road beside it, tilted to the street's slope (kept in the record's last number)
            if (k === P.lamp && P.glow && P.gn < P.glow.instanceMatrix.count) { const th = t[i + 5], sl = tint - 1; _M.e.set(0, th, Math.atan(sl)); _M.q2.setFromEuler(_M.e); _M.p.set(t[i] - ax + Math.sin(th) * 2.6, t[i + 1] - 0.07, t[i + 2] - az + Math.cos(th) * 2.6); _M.s.set(1, 1, 1); _M.m.compose(_M.p, _M.q2, _M.s); P.glow.setMatrixAt(P.gn++, _M.m); } }
          P.n[k] = n + 1; } } }
    for (let k = 0; k < P.im.length; k++) { const im = P.im[k]; im.count = P.n[k]; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.visible = P.n[k] > 0; }
    if (P.glow) { P.glow.count = P.gn; P.glow.instanceMatrix.needsUpdate = true; }
    if (V.near) for (const q of V.near.k) if (q) for (const im of q.im) { im.count = q.n; im.visible = q.n > 0; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
    V.treeDirty = false; V.treeT = V.t;
  }

  /* ---------------------------------------------------------------- regions: building packs and the sharper aerial picture, when near */
  function askRegion(r) { if (V.asked[r.name]) return V.asked[r.name]; const b = r.box, name = r.name;
    const p1 = HIL.needRegion(name).then(() => { V.packV++; for (const M of [V.c0, V.c1]) for (const ch of M.values()) { const s = ch.lv ? MS : TS; if (ch.ox + s < b[0] || ch.ox > b[2] || ch.oz + s < b[1] || ch.oz > b[3]) continue; if (ch.s > 2) { ch.s = 2; V.plan = true; } } });
    const p2 = loadTex(HIL.DIR + 'il_sat_' + name + '.jpg', { clamp: true }).then(tx => { if (!tx || !V.scene) return; V.sat2[name] = { tex: tx, rect: new T.Vector4(b[0], b[1], 1 / (b[2] - b[0]), 1 / (b[3] - b[1])) };
      for (const M of [V.c0, V.c1]) for (const ch of M.values()) { const s = ch.lv ? MS : TS; if (ch.terr && HIL.region(ch.ox + s / 2, ch.oz + s / 2) === name) ch.terr.material = terrMatFor(ch.lv, ch.ox + s / 2, ch.oz + s / 2); } });
    return V.asked[name] = Promise.all([p1, p2]); }
  function regionsNear(x, z, reach) { const a = []; for (const r of D.regs) { const b = r.box, dx = Math.max(b[0] - x, 0, x - b[2]), dz = Math.max(b[1] - z, 0, z - b[3]); if (hyp(dx, dz) < reach) a.push(askRegion(r)); } return Promise.all(a); }

  /* ---------------------------------------------------------------- the world the engine holds */
  function update(dt, focus, cam) {
    if (!V.scene) return; cam = cam || (V.H && V.H.camera); V.t += dt;
    const fx = focus && focus.x !== undefined ? focus.x : cam ? cam.position.x : V.fx, fz = focus && focus.z !== undefined ? focus.z : cam ? cam.position.z : V.fz, fy = focus && focus.y !== undefined ? focus.y : NaN;
    if (fy === fy) HIL.ref(fx, fy, fz);
    stream(fx, fz, V.rv0 < 1 ? 14 : Q().budget);
    V.regT -= dt; if (V.regT <= 0) { V.regT = 0.5; regionsNear(fx, fz, 2600); if (HIL.onNear) { try { HIL.onNear(V.world, fx, fz); } catch (e) { console.error(e); } } }   // onNear: the story's own houses and places (crewstory8k)
    { const nd = V.near && cam ? hyp(cam.position.x - V.near.x, cam.position.z - V.near.z) : 0; if ((V.t - V.treeT > 0.3 && (V.treeDirty || (V.near && nd > V.near.r * 0.14))) || (V.near && nd > V.near.r)) fillTrees(cam); }
    if (V.pools && V.pools.glow) V.pools.glow.visible = V.pools.gn > 0 && K.U.lamp.value > 0.01;
    if (HIL.plates && K.atlas) { const tx = K.atlas(); if (tx && tx.version !== V.plV) { HIL.plates(true); V.plV = tx.version; } }      // (the kit draws its sign sheet again when its pictures arrive)
    seaAt(fx, fz); nightTick(dt, cam); if (HIL.marks) HIL.marks.tick(dt, cam, fx, fz);
    V.seaT.value = V.t % 600; if (V.tex.sea) { V.tex.sea.offset.x = (V.t * 0.004) % 1; V.tex.sea.offset.y = (V.t * 0.0017) % 1; }
    if (V.meanT >= 0) { V.meanT -= dt; if (V.meanT <= 0) { V.meanT = 1; try { const cv = V.mats.road0.map && V.mats.road0.map.userData && V.mats.road0.map.userData.cv; if (cv) { const c = document.createElement('canvas'); c.width = c.height = 8; const x = c.getContext('2d'); x.drawImage(cv, 0, 0, 8, 8); const d = x.getImageData(0, 0, 8, 8).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += Math.pow((d[i] + d[i + 1] + d[i + 2]) / 765, 2.2); s /= 64; if (s > 0.02) { V.U.uMean.value = s; V.meanT = -1; } } else V.meanT = -1; } catch (e) { V.meanT = -1; } } }
  }
  // builds what surrounds a point (for a cut to it): resolves when both squares are whole
  function warm(x, z) { return regionsNear(x, z, 2600).then(() => new Promise(res => { const t0 = performance.now(), step = () => { if (!V.scene) { res(false); return; } stream(x, z, 24); if (complete() || performance.now() - t0 > 20000) { if (V.treeDirty) fillTrees(); res(complete()); } else setTimeout(step, 0); }; step(); })); }
  function makeWorld(look) {
    const E = D.idx.ext;
    return V.world = { scene: V.scene, view: { near: 1, far: FAR }, il: true, look, lm: {}, mapS: [Math.min(720 / ((E[3] - E[1]) * 1.2), 720 / 68000), 1.4], bounds: { minX: E[0], minZ: E[1], maxX: E[2], maxZ: E[3] }, H: V.H, q: V.q,
      roads: { nodes: [], edges: [], route(ax, az, bx, bz, o) { const r = HIL.route(ax, az, bx, bz, o); return r ? r.pts : null; }, nearest(x, z, o) { return HIL.nearest(x, z, o); } },
      ground(x, z, y) { return HIL.ground(x, z, y); }, solids(x, z, r, out) { return HIL.solids(x, z, r, out); }, ray(o, d, max) { return HIL.ray(o, d, max); },
      minimap(ctx, m) { if (HIL.minimap) HIL.minimap(ctx, m); }, atlas(ctx, m) { return HIL.atlas ? HIL.atlas(ctx, m) : false; },
      speedLimit(x, z, y) { const r = HIL.roadAt(x, z, y, 3, true); if (r) V.lim = D.R.sp[r.e] || 50; return V.lim || 50; },
      // how far right of a road's middle line its right-hand lane runs (the engine's route follows the middle line)
      noStreets: true,   // no cars of the ride's own street grid here: the traffic follows the real roads (traffic8)
      ownAmb: true,      // ...and no Los Angeles in the air: the ride leaves the ambience to the step (amb8)
      laneOff(x, z) { const r = HIL.roadAt(x, z, NaN, 2, true); if (!r) return 1.6; const R = D.R, e = r.e, hw = R.w[e] * 0.125, n = Math.max(1, R.ln[e] || ((R.fl[e] & 3) ? 1 : 2)); return clamp(hw - hw / n, 0, 9); },
      update, warm, setTime: HIL.setTime, complete, dispose() {} };
  }
  HIL.setTime = (preset, sec) => { if (V.look) V.look.set(lookName(preset), sec || 0); V.preset = preset; };
  // a wider ring of the plain (512 m) level, for a view from the air: HIL.wide(r1); 0 puts the quality's own radius back
  HIL.wide = r1 => { const b = QS[V.q] || QS.high, cur = V.qo ? V.qo.r1 : 0; r1 = r1 && r1 > b.r1 ? r1 : 0; if (r1 === cur) return; V.qo = r1 ? Object.assign({}, b, { r1 }) : null; V.c1i = V.c1j = 1e9; V.vis = true; };
  function runGen(gen, budget, tick) { return new Promise((res, rej) => { const step = () => { const t0 = performance.now(); try { while (performance.now() - t0 < budget) { const r = gen.next(); if (r.done) { res(r.value); return; } if (tick) tick(r.value); } } catch (e) { rej(e); return; } setTimeout(step, 0); }; step(); }); }
  HIL.build = function (H, o) {
    o = o || {}; H = H || window.Heist; const P = p => { try { if (o.onProgress) o.onProgress(p); } catch (e) {} }, at = o.at || [10740, -10345];
    if (V.world && V.H === H && V.renderer === H.renderer) { if (o.preset) HIL.setTime(o.preset, 0); HIL.wide(o.r1 || 0); return warm(at[0], at[1]).then(() => { P(1); return V.world; }); }
    if (V.building) return V.building;
    if (V.scene) HIL.stop();
    T = H.T; K = window.HLAKit; V.H = H; V.renderer = H.renderer; V.q = QS[o.q] ? o.q : (QS[H.q] ? H.q : 'high'); V.qo = null; HIL.wide(o.r1 || 0); HIL.phase = HIL.phase === 'data' ? 'data' : 'loading';
    V.building = (async () => {
      await Promise.resolve(K.load ? K.load(H) : null); await HIL.load(p => P(p * 0.3)); HIL.ready();
      const lo = V.q === 'low' ? '_lo' : '', A = 'assets/', [sat, chap, grass, rock, pav, sea, far] = await Promise.all([loadTex(HIL.DIR + 'il_sat.jpg', { clamp: true }), loadTex(A + 'm4/hill_chap' + lo + '.jpg'), loadTex(A + 'm4/hill_grass' + lo + '.jpg'), loadTex(A + 'm4/hill_rock' + lo + '.jpg'), loadTex(A + 'm4/det_asphalt.jpg', { srgb: false }), loadTex(A + 'm4/sea_water' + lo + '.jpg'),
        HIL.pack ? HIL.pack('il_far').catch(() => null) : Promise.resolve(null), HIL.needRegion('road')]);
      P(0.4); V.tex = { sat, chap, grass, rock, pav, sea }; V.farPack = far; const E = D.idx.ext;
      V.U = { tSat: { value: sat }, uExt: { value: new T.Vector4(E[0], E[1], 1 / (E[2] - E[0]), 1 / (E[3] - E[1])) }, uL0: { value: new T.Vector4(1e9, 1e9, -1e9, -1e9) }, uL1: { value: new T.Vector4(1e9, 1e9, -1e9, -1e9) }, uDet: { value: new T.Vector3(30, 230, 1) }, uGain: { value: 1.5 },
        tChap: { value: chap }, tGrass: { value: grass }, tRock: { value: rock }, tPav: { value: pav }, uMean: { value: 0.11 },
        ilLp: { value: Array.from({ length: lampN() }, () => new T.Vector4(0, -999, 0, 0)) }, ilHp: { value: new T.Vector4(0, -999, 0, 0) }, ilHd: { value: new T.Vector4(0, 0, 1, 0) } };
      V.scene = new T.Scene(); V.scene.name = 'il-map'; V.mats = {}; V.mats.road0 = roadMat(0); V.mats.road1 = roadMat(1); V.mats.pave = paveMat(); V.mats.wall0 = wallMat(); V.mats.wall1 = farWallMat(); V.meanT = 0.5;
      await runGen(buildFar(), 9, p => P(0.4 + 0.25 * p)); buildTrees(); if (HIL.kitBuild) { try { HIL.kitBuild(V); } catch (e) { console.error('HIL kit', e); } } if (HIL.marks) { try { HIL.marks.start(V, K, T); } catch (e) { console.error('HIL marks', e); } }
      looks(); const look = V.look = K.look(V.scene, lookName(o.preset || 'golden'), { shadow: { size: 150, depth: 1800, height: 500 }, far: FAR }); V.preset = o.preset || 'golden';
      { const lu = look.update; look.update = function (dt, cam) { lu.call(look, dt, cam); if (V.scene && V.scene.fog) V.scene.fog.density *= VIS; }; }
      makeWorld(look); V.c0i = V.c0j = V.c1i = V.c1j = 1e9; V.rv0 = V.rv1 = -1;
      await warm(at[0], at[1]); P(0.95);
      if (H.extraScenes && H.extraScenes.indexOf(V.scene) < 0) H.extraScenes.push(V.scene); look.sweep();
      try { const cam = H.camera, pn = cam.near, pf = cam.far; cam.near = 1; cam.far = FAR; cam.updateProjectionMatrix(); H.renderer.compile(V.scene, cam); cam.near = pn; cam.far = pf; cam.updateProjectionMatrix(); } catch (e) { console.error('HIL compile', e); }
      V.building = null; HIL.world = V.world; HIL.phase = 'ready'; P(1); return V.world;
    })().catch(e => { V.building = null; HIL.phase = D.R ? 'data' : 'off'; console.error('HIL.build', e); throw e; });
    return V.building;
  };
  HIL.stop = HIL.dispose = function () {
    if (!V.scene) { HIL.world = null; return; }
    try { if (HIL.kitStop) HIL.kitStop(V); } catch (e) { console.error(e); }
    try { if (HIL.marks) HIL.marks.stop(); } catch (e) { console.error(e); }
    for (const M of [V.c0, V.c1]) { for (const ch of M.values()) dropChunk(ch); M.clear(); } V.pend = [];
    for (const m of V.far) { V.scene.remove(m); m.geometry.dispose(); } V.far = []; V.sea = null;
    if (V.near) { for (const im of V.near.im) { try { im.geometry.dispose(); } catch (e) {} } V.near = null; }
    if (V.pools) { for (const im of V.pools.im) { im.geometry.dispose(); } V.scene.remove(V.pools.grp); V.pools = null; }
    if (V.look && V.look.dispose) { try { V.look.dispose(); } catch (e) { console.error(e); } } V.look = null;
    for (const m of V.matl) m.dispose(); V.matl = []; V.own = null; if (V.roadMap) { V.roadMap.dispose(); V.roadMap = null; } for (const t of V.texs) t.dispose(); V.texs = []; V.mats = {}; V.sat2 = {}; V.asked = {}; V.tex = {};
    const H = V.H; if (H && H.extraScenes) { const i = H.extraScenes.indexOf(V.scene); if (i >= 0) H.extraScenes.splice(i, 1); }
    V.scene = null; V.world = null; HIL.world = null; V.c0i = V.c0j = V.c1i = V.c1j = 1e9; V.rv0 = V.rv1 = -1; if (HIL.phase === 'ready') HIL.phase = 'data';
  };
})();
