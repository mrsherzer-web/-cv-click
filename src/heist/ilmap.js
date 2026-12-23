/* HIL (the 2D half) — the navigation map of Israel, drawn from the same road graph the 3D world is built from, so what the map shows is
   what the car drives on.
   HIL.minimap(ctx, { x, z, r, heading, size })   the round map of a drive (the engine's convention: heading up, or north up with null)
   HIL.atlas(ctx, { x, z, s, w, h }) -> true      the big map: centre (x, z), s pixels a metre, a w x h canvas; north is up
   HIL.placeAt(x, z) -> { he, en, d } | null      the named place a point belongs to (for the "you are in ..." line and the signs)
   The base of both is the aerial picture (Copernicus Sentinel-2), darkened; roads by class and width; names of towns, junctions and,
   close in, streets. The big map carries the required credits. */
(function () {
  'use strict';
  const HIL = window.HIL, D = HIL.D, hyp = Math.hypot, PI = Math.PI, TAU = PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const M = HIL.M = { img: null, reg: {}, main: null, font: "'Secular One','Heebo','Arial Hebrew',Arial,sans-serif" };
  const HE = () => { try { return document.documentElement.lang !== 'en' && document.dir !== 'ltr'; } catch (e) { return true; } };
  function baseImg() { if (M.img) return M.img.complete && M.img.naturalWidth ? M.img : null; const V = HIL.V, t = V && V.tex && V.tex.sat; if (t && t.image) { M.img = t.image; return M.img; } const im = new Image(); im.src = HIL.DIR + 'il_sat.jpg'; M.img = im; return null; }
  function regImg(name) { const V = HIL.V, s = V && V.sat2 && V.sat2[name]; return s && s.tex && s.tex.image ? s.tex.image : null; }
  // the main roads once, as one list (the big map at a low zoom draws only these)
  function mainRoads() { if (M.main) return M.main; const R = D.R, a = []; for (let e = 0; e < R.nE; e++) { if (R.cls[e] > 3) continue; const p0 = R.p0[e], n = R.pn[e], px = R.px; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let i = 0; i < n; i++) { const x = px[(p0 + i) * 3], z = px[(p0 + i) * 3 + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; } a.push({ e, x0, z0, x1, z1, c: R.cls[e] }); } return M.main = a; }
  // every road segment of the 64 m grid cells in a box, class by class: f(cls, ax, az, bx, bz, e)
  function scan(x0, z0, x1, z1, maxCls, f) {
    const R = D.R, G = R.G, px = R.px, pe = R.pe, q = ++R.q, i0 = clamp(Math.floor((x0 - G.x0) / G.s), 0, G.nx - 1), i1 = clamp(Math.floor((x1 - G.x0) / G.s), 0, G.nx - 1), j0 = clamp(Math.floor((z0 - G.z0) / G.s), 0, G.nz - 1), j1 = clamp(Math.floor((z1 - G.z0) / G.s), 0, G.nz - 1);
    for (let cj = j0; cj <= j1; cj++) for (let ci = i0; ci <= i1; ci++) { const c = cj * G.nx + ci; for (let s = G.st[c]; s < G.st[c + 1]; s++) { const p = G.it[s]; if (R.stamp[p] === q) continue; R.stamp[p] = q; const e = pe[p], cl = R.cls[e]; if (cl > maxCls) continue; const o = p * 3; f(cl, px[o], px[o + 2], px[o + 3], px[o + 5], e); } }
  }
  const COL = ['#f2a84a', '#f2c15a', '#f4dc8a', '#ffffff', '#f0f2f4', '#dfe5ea', '#dfe5ea', '#c8d0d6', '#b9a988', '#a8b4ac', '#a8b4ac'];

  HIL.minimap = function (g, m) {
    if (!D.R) return; const k = m.size / (2 * m.r), E = D.idx.ext, im = baseImg(), r = m.r * 1.5;
    g.save(); g.translate(m.size / 2, m.size / 2); if (m.heading != null) g.rotate(m.heading + PI); g.scale(k, k); g.translate(-m.x, -m.z);
    g.fillStyle = '#26302a'; g.fillRect(m.x - r * 1.2, m.z - r * 1.2, r * 2.4, r * 2.4);
    if (im) { try { g.globalAlpha = 0.85; g.drawImage(im, E[0], E[1], E[2] - E[0], E[3] - E[1]); const rn = HIL.region(m.x, m.z), ri = rn && regImg(rn); if (ri) { const b = D.idx.regions[rn].box; g.drawImage(ri, b[0], b[1], b[2] - b[0], b[3] - b[1]); } g.globalAlpha = 1; } catch (e) { g.globalAlpha = 1; } }
    g.fillStyle = 'rgba(10,16,20,0.42)'; g.fillRect(m.x - r * 1.2, m.z - r * 1.2, r * 2.4, r * 2.4);
    const P = [new Path2D(), new Path2D(), new Path2D()], R = D.R;
    scan(m.x - r, m.z - r, m.x + r, m.z + r, 8, (cl, ax, az, bx, bz) => { const p = P[cl <= 3 ? 0 : cl <= 6 ? 1 : 2]; p.moveTo(ax, az); p.lineTo(bx, bz); });
    g.lineCap = 'round'; g.strokeStyle = 'rgba(205,214,220,0.5)'; g.lineWidth = Math.max(3, 1.2 / k); g.stroke(P[2]);
    g.strokeStyle = 'rgba(10,14,18,0.75)'; g.lineWidth = Math.max(9, 4.2 / k); g.stroke(P[1]); g.lineWidth = Math.max(14, 6 / k); g.stroke(P[0]);
    g.strokeStyle = '#eef2f5'; g.lineWidth = Math.max(6, 2.6 / k); g.stroke(P[1]); g.strokeStyle = '#f4cf6a'; g.lineWidth = Math.max(10, 4 / k); g.stroke(P[0]);
    g.restore();
  };

  HIL.placeAt = function (x, z) { const P = D.idx.places; let b = null, bd = 1e18; for (const p of P) { const d = hyp(p[2] - x, p[3] - z), reach = p[4] === 'city' ? 4500 : p[4] === 'town' ? 2600 : 1500; if (d < reach && d / reach < bd) { bd = d / reach; b = p; } } return b ? { he: b[0], en: b[1] || b[0], d: hyp(b[2] - x, b[3] - z) } : null; };

  HIL.atlas = function (g, m) {
    if (!D.R) return false; const E = D.idx.ext, s = m.s, w = m.w, h = m.h, X = x => w / 2 + (x - m.x) * s, Z = z => h / 2 + (z - m.z) * s, he = HE(), im = baseImg(), R = D.R;
    const x0 = m.x - w / 2 / s, x1 = m.x + w / 2 / s, z0 = m.z - h / 2 / s, z1 = m.z + h / 2 / s, u = clamp(Math.min(w, h) / 720, 0.8, 2);
    g.save(); g.fillStyle = '#0d2230'; g.fillRect(0, 0, w, h);
    if (im) { try { g.drawImage(im, X(E[0]), Z(E[1]), (E[2] - E[0]) * s, (E[3] - E[1]) * s); if (s > 0.045) for (const rn in D.idx.regions) { const b = D.idx.regions[rn].box, ri = regImg(rn); if (!ri || b[2] < x0 || b[0] > x1 || b[3] < z0 || b[1] > z1) continue; g.drawImage(ri, X(b[0]), Z(b[1]), (b[2] - b[0]) * s, (b[3] - b[1]) * s); } } catch (e) {} }
    g.fillStyle = 'rgba(8,16,22,0.5)'; g.fillRect(0, 0, w, h);
    // the frame of the mapped country
    g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 1.5; g.strokeRect(X(E[0]), Z(E[1]), (E[2] - E[0]) * s, (E[3] - E[1]) * s);
    // roads: by class, widths true to scale once they are wider than a hair
    const maxCls = s > 0.55 ? 10 : s > 0.22 ? 7 : s > 0.085 ? 5 : s > 0.04 ? 4 : 3, P = []; for (let i = 0; i < 11; i++) P.push(new Path2D());
    const cells = ((x1 - x0) / 64) * ((z1 - z0) / 64), named = s > 0.5 ? new Map() : null;
    if (cells < 26000) scan(x0 - 80, z0 - 80, x1 + 80, z1 + 80, maxCls, (cl, ax, az, bx, bz, e) => { const p = P[cl]; p.moveTo(X(ax), Z(az)); p.lineTo(X(bx), Z(bz)); if (named && cl <= 6 && R.nm[e]) { const l = hyp(bx - ax, bz - az), q = named.get(R.nm[e]); if (!q || l > q.l) named.set(R.nm[e], { l, ax, az, bx, bz, cl }); } });
    else for (const q of mainRoads()) { if (q.c > maxCls || q.x1 < x0 || q.x0 > x1 || q.z1 < z0 || q.z0 > z1) continue; const p = P[q.c], p0 = R.p0[q.e], n = R.pn[q.e], px = R.px, st = s < 0.02 ? 3 : 1; p.moveTo(X(px[p0 * 3]), Z(px[p0 * 3 + 2])); for (let i = st; i < n - 1; i += st) p.lineTo(X(px[(p0 + i) * 3]), Z(px[(p0 + i) * 3 + 2])); p.lineTo(X(px[(p0 + n - 1) * 3]), Z(px[(p0 + n - 1) * 3 + 2])); }
    g.lineCap = 'round'; g.lineJoin = 'round'; const WM = [15, 12, 10, 8, 7, 6, 5, 4, 3, 2, 2], WP = [3.2, 2.8, 2.3, 1.7, 1.3, 1, 1, 0.8, 0.7, 0.6, 0.6];
    for (let pass = 0; pass < 2; pass++) for (let c = maxCls; c >= 0; c--) { if (c > 7 && !pass) continue; const lw = Math.max(WP[c] * u, WM[c] * s); g.lineWidth = pass ? lw : lw + 2.2 * u; g.strokeStyle = pass ? COL[c] : 'rgba(8,12,16,0.8)'; if (c > 7) { g.setLineDash([4 * u, 4 * u]); g.globalAlpha = 0.7; } g.stroke(P[c]); if (c > 7) { g.setLineDash([]); g.globalAlpha = 1; } }
    // words: towns by their size, junctions from a middle zoom, streets close in
    const boxes = [], free = (x, y, bw, bh) => { if (x < bw / 2 || x > w - bw / 2 || y < bh || y > h - bh) return false; for (const b of boxes) if (Math.abs(b[0] - x) < (b[2] + bw) / 2 && Math.abs(b[1] - y) < (b[3] + bh) / 2) return false; boxes.push([x, y, bw, bh]); return true; };
    const text = (str, x, y, px, col, wt, ang) => { g.font = (wt || 700) + ' ' + px + 'px ' + M.font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = Math.max(2.5, px * 0.28); g.strokeStyle = 'rgba(6,10,14,0.88)'; if (ang) { g.save(); g.translate(x, y); g.rotate(ang); g.strokeText(str, 0, 0); g.fillStyle = col; g.fillText(str, 0, 0); g.restore(); } else { g.strokeText(str, x, y); g.fillStyle = col; g.fillText(str, x, y); } };
    const PL = D.idx.places.slice().sort((a, b) => (b[5] || 0) - (a[5] || 0));
    for (const p of PL) { const c = p[4], pop = p[5] || 0, show = c === 'city' || (c === 'town' && s > 0.012) || (pop > 4000 && s > 0.02) || (c === 'village' && s > 0.035) || s > 0.11; if (!show || p[2] < x0 || p[2] > x1 || p[3] < z0 || p[3] > z1) continue;
      const str = he ? p[0] : (p[1] || p[0]), px = (c === 'city' ? 19 : c === 'town' ? 15.5 : c === 'village' ? 13 : 11.5) * u; g.font = '700 ' + px + 'px ' + M.font; const bw = g.measureText(str).width + 10; if (!free(X(p[2]), Z(p[3]), bw, px * 1.3)) continue;
      text(str, X(p[2]), Z(p[3]), px, c === 'city' ? '#ffffff' : c === 'town' ? '#f1f4f6' : '#d5dde2', c === 'city' ? 800 : 700); }
    if (s > 0.06) for (const j of D.idx.junctions) { if (j[1] < x0 || j[1] > x1 || j[2] < z0 || j[2] > z1) continue; const px = 11 * u; g.font = '700 ' + px + 'px ' + M.font; const bw = g.measureText(j[0]).width + 8; if (!free(X(j[1]), Z(j[2]) - 10 * u, bw, px * 1.3)) continue; g.fillStyle = '#ffd23a'; g.beginPath(); g.arc(X(j[1]), Z(j[2]), 2.6 * u, 0, TAU); g.fill(); text(j[0], X(j[1]), Z(j[2]) - 10 * u, px, '#ffe08a', 700); }
    if (named) { const L = [...named.entries()].sort((a, b) => a[1].cl - b[1].cl || b[1].l - a[1].l).slice(0, 70); for (const [nm, q] of L) { const nmS = R.names[nm]; if (!nmS) continue; const str = he ? nmS[0] : (nmS[1] || nmS[0]); if (!str) continue; const x = X((q.ax + q.bx) / 2), y = Z((q.az + q.bz) / 2), px = 10.5 * u; g.font = '600 ' + px + 'px ' + M.font; const bw = g.measureText(str).width + 8; if (q.l * s < bw * 0.35 && q.cl > 4) continue; if (!free(x, y, bw * 0.8, bw * 0.5)) continue;
        let a = Math.atan2(q.bz - q.az, q.bx - q.ax); if (a > PI / 2) a -= PI; else if (a < -PI / 2) a += PI; text(str, x, y, px, '#eaf0f3', 600, a); } }
    // the special spots the story verified (and the one it could not)
    for (const k in D.idx.spots) { const sp = D.idx.spots[k]; if (sp.x < x0 || sp.x > x1 || sp.z < z0 || sp.z > z1 || s < 0.05) continue; g.fillStyle = sp.verified ? '#7fe0a0' : '#ffb36a'; g.beginPath(); g.arc(X(sp.x), Z(sp.z), 3.4 * u, 0, TAU); g.fill(); }
    // north, a scale bar, the credits the data asks for
    { const bx = he ? w - 56 * u : 56 * u, by = h - 120 * u; g.fillStyle = 'rgba(8,12,16,0.8)'; g.beginPath(); g.arc(bx, by, 17 * u, 0, TAU); g.fill(); g.fillStyle = '#ff6b5c'; g.beginPath(); g.moveTo(bx, by - 13 * u); g.lineTo(bx + 5 * u, by + 2 * u); g.lineTo(bx - 5 * u, by + 2 * u); g.closePath(); g.fill(); text(he ? 'צ' : 'N', bx, by + 9 * u, 9.5 * u, '#fff', 800);
      const nice = [50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000], want = 130 * u / s; let len = nice[0]; for (const v of nice) if (v <= want) len = v; const lx = he ? w - 230 * u : 100 * u, ly = h - 62 * u; g.strokeStyle = '#fff'; g.lineWidth = 2 * u; g.beginPath(); g.moveTo(lx, ly - 4 * u); g.lineTo(lx, ly); g.lineTo(lx + len * s, ly); g.lineTo(lx + len * s, ly - 4 * u); g.stroke();
      text(len >= 1000 ? (len / 1000) + (he ? ' ק״מ' : ' km') : len + (he ? ' מ׳' : ' m'), lx + len * s / 2, ly - 10 * u, 10.5 * u, '#fff', 700);
      g.font = '500 ' + (9 * u) + 'px Arial, sans-serif'; g.textAlign = he ? 'left' : 'right'; g.textBaseline = 'alphabetic'; g.fillStyle = 'rgba(255,255,255,0.72)'; g.fillText('© OpenStreetMap contributors (ODbL) · Overture Maps Foundation · Copernicus DEM / Sentinel-2', he ? 10 * u : w - 10 * u, h - 6 * u); }
    g.restore(); return true;
  };
})();
