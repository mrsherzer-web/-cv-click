// Foliage toolkit for Vegetation.js: one procedural atlas (needle tufts, leaf sprays, bark, ...),
// the single alpha-tested tree material that samples it, and a small mesh builder for trunks
// (tapered tubes) and leaf cards.
//
// Everything a tree needs lives in ONE texture and ONE material, so a species variant is still a
// single InstancedMesh per chunk (one draw call), exactly like the old flat-shaded blobs:
//  - leaf cards are alpha-TESTED (no blending, no sorting); the mip chain is built by hand so the
//    cut-out keeps its coverage at a distance instead of thinning to nothing;
//  - bark is an opaque strip across the full atlas width, tiled around the trunk in u and mirrored
//    ring by ring in v;
//  - card normals are bent outward from the crown, and the double-sided normal flip is undone in
//    the shader, so a crown shades as a volume and not as a pile of flat quads;
//  - wind is a vertex-shader sway driven by the world's uTime / uWind uniforms (uWind is 0 while
//    the world is frozen, so the frozen night stands perfectly still).
import * as THREE from 'three';
import { rng } from '../core/utils.js';

const TAU = Math.PI * 2;
export const ALPHA_CUT = 0.5;

// ---------------------------------------------------------------------------------------------
// Atlas layout, in fractions of the atlas side: [x, y, w, h] with y measured from the canvas top.
// The DataTexture is uploaded unflipped, so canvas-top is v = 0.
const Q = 0.25;
export const CELLS = {
  pine: [0, 1, 2, 3].map((i) => [i * Q, 0, Q, Q]),
  olive: [0, 1].map((i) => [i * Q, Q, Q, Q]),
  leaf: [[2 * Q, Q, Q, Q]],
  lemon: [[3 * Q, Q, Q, Q]],
  cypress: [0, 1].map((i) => [i * Q, 2 * Q, Q, Q]),
  bougain: [[2 * Q, 2 * Q, Q, Q]],
  oleander: [[3 * Q, 2 * Q, Q, Q]],
  bark: [0, 3 * Q, 1, Q / 2],
  fan: [[0, 3.5 * Q, Q, Q / 2]],
  fanDead: [[Q, 3.5 * Q, Q, Q / 2]],
  thistle: [0, 1].map((i) => [(2 + i * 0.5) * Q, 3.5 * Q, Q / 2, Q / 2]),
  fill: [3 * Q, 3.5 * Q, Q, Q / 2],
};
// Only the middle of the bark strip is sampled, so neighbouring cells never bleed in through mips.
const BARK_V0 = 3 * Q + Q / 8;
const BARK_V1 = 3 * Q + (Q * 3) / 8;
// Colour written under fully transparent texels of each row band (stops dark fringes when the
// sampler blends across a cut-out edge).
const FILL_COLORS = [
  [0, 0.25, [70, 96, 52]],
  [0.25, 0.5, [96, 112, 76]],
  [0.5, 0.75, [56, 82, 52]],
  [0.75, 1, [108, 104, 70]],
];

const css = (c, k = 1) => `rgb(${Math.min(255, c[0] * k) | 0},${Math.min(255, c[1] * k) | 0},${Math.min(255, c[2] * k) | 0})`;
const clamp01 = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const vary = (r, c, amt) => {
  const k = 1 + r.range(-amt, amt);
  return [c[0] * k * (1 + r.range(-amt, amt) * 0.4), c[1] * k, c[2] * k * (1 + r.range(-amt, amt) * 0.6)];
};
const quadPt = (q, t) => {
  const s = 1 - t;
  return [s * s * q.x0 + 2 * s * t * q.cx + t * t * q.x1, s * s * q.y0 + 2 * s * t * q.cy + t * t * q.y1];
};
const quadDir = (q, t) => Math.atan2(2 * (1 - t) * (q.cy - q.y0) + 2 * t * (q.y1 - q.cy), 2 * (1 - t) * (q.cx - q.x0) + 2 * t * (q.x1 - q.cx));

function strokeQuad(ctx, q, width, style) {
  ctx.strokeStyle = style;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(q.x0, q.y0);
  ctx.quadraticCurveTo(q.cx, q.cy, q.x1, q.y1);
  ctx.stroke();
}

// A leaf: pointed oval starting at (x, y), pointing along `ang`.
function leaf(ctx, x, y, ang, len, wid, style, rib) {
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  const mx = x + c * len * 0.45;
  const my = y + s * len * 0.45;
  const tx = x + c * len;
  const ty = y + s * len;
  ctx.fillStyle = style;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(mx - s * wid, my + c * wid, tx, ty);
  ctx.quadraticCurveTo(mx + s * wid, my - c * wid, x, y);
  ctx.fill();
  if (rib) {
    ctx.strokeStyle = rib;
    ctx.lineWidth = wid * 0.16;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + c * len * 0.9, y + s * len * 0.9);
    ctx.stroke();
  }
}

// Long needles in brushes at the twig ends (Aleppo pine).
function paintPine(ctx, r, sparse) {
  const main = { x0: 0.5, y0: 1.03, cx: 0.5 + r.range(-0.1, 0.1), cy: 0.72, x1: 0.5 + r.range(-0.1, 0.1), y1: r.range(0.36, 0.44) };
  const twigs = [main];
  const sides = sparse ? 2 : r.int(3, 4);
  for (let i = 0; i < sides; i++) {
    const t = 0.22 + (0.62 * (i + r())) / sides;
    const [bx, by] = quadPt(main, t);
    const side = i % 2 ? 1 : -1;
    const len = r.range(0.17, 0.26);
    const ang = -Math.PI / 2 + side * r.range(0.55, 1.05);
    twigs.push({
      x0: bx,
      y0: by,
      cx: bx + Math.cos(ang) * len * 0.5,
      cy: by + Math.sin(ang) * len * 0.5 + 0.02,
      x1: bx + Math.cos(ang) * len,
      y1: by + Math.sin(ang) * len - 0.04,
    });
  }
  const shades = [
    [44, 64, 38],
    [74, 102, 54],
    [116, 140, 78],
  ];
  for (let pass = 0; pass < 3; pass++) {
    for (const tw of twigs) {
      const count = pass === 2 ? 24 : sparse ? 34 : 44;
      const dir = quadDir(tw, 1);
      for (let i = 0; i < count; i++) {
        const t = 1 - Math.pow(r(), 1.6) * 0.62;
        const [px, py] = quadPt(tw, t);
        const a = dir + (r() + r() + r() - 1.5) * (1.25 + (1 - t) * 0.8);
        const len = r.range(0.12, 0.2) * (pass === 0 ? 1.08 : 1);
        const bow = r.range(-0.035, 0.035);
        ctx.strokeStyle = css(vary(r, shades[pass], 0.14));
        ctx.lineWidth = r.range(0.0085, 0.0125);
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.quadraticCurveTo(
          px + Math.cos(a) * len * 0.5 - Math.sin(a) * bow,
          py + Math.sin(a) * len * 0.5 + Math.cos(a) * bow,
          px + Math.cos(a) * len,
          py + Math.sin(a) * len,
        );
        ctx.stroke();
      }
    }
    if (pass === 0) {
      twigs.forEach((tw, i) => strokeQuad(ctx, tw, i ? 0.016 : 0.026, css([86, 66, 50])));
    }
  }
  if (sparse) {
    // a couple of cones on the bare twig
    for (let i = 0; i < 2; i++) {
      const [px, py] = quadPt(main, r.range(0.3, 0.6));
      ctx.fillStyle = css(vary(r, [104, 80, 54], 0.1));
      ctx.beginPath();
      ctx.ellipse(px + r.range(-0.04, 0.04), py, 0.03, 0.045, r.range(-0.5, 0.5), 0, TAU);
      ctx.fill();
    }
  }
}

// Generic twig-and-leaf spray growing up from the bottom centre of the cell. Returns the leaf
// nodes and twig tips so flowers / fruit can be hung on them.
function paintSpray(ctx, r, o) {
  const nodes = [];
  const tips = [];
  for (let pass = 0; pass < 2; pass++) {
    const shade = pass ? 1 : o.back;
    const count = r.int(o.twigs[0], o.twigs[1]);
    for (let i = 0; i < count; i++) {
      const f = ((i + 0.5) / count - 0.5) * 2;
      const ang = -Math.PI / 2 + f * o.fan + r.range(-0.12, 0.12);
      // side twigs are shorter so the whole spray (leaves included) stays inside the cell
      const reach = Math.abs(Math.sin(f * o.fan)) * (1 + o.droop * Math.abs(f) * 0.2);
      const len = Math.min(r.range(o.len[0], o.len[1]) * (1 - 0.22 * Math.abs(f)), (0.44 - o.leafLen[1] * 0.75) / Math.max(0.05, reach));
      const tw = {
        x0: 0.5 + f * 0.05,
        y0: 1.03,
        cx: 0.5 + Math.cos(ang) * len * 0.55 + r.range(-0.06, 0.06),
        cy: 1 + Math.sin(ang) * len * 0.55,
        x1: 0.5 + Math.cos(ang) * len * (1 + o.droop * Math.abs(f) * 0.2),
        y1: 1 + Math.sin(ang) * len + o.droop * Math.abs(f) * 0.22,
      };
      strokeQuad(ctx, tw, o.twigW, css(o.twigCol, shade));
      for (let s = o.start; s < 1.02; s += r.range(o.step[0], o.step[1])) {
        const t = Math.min(1, s);
        const [px, py] = quadPt(tw, t);
        const dir = quadDir(tw, t);
        const per = o.whorl || 2;
        for (let k = 0; k < per; k++) {
          const side = per === 2 ? (k ? 1 : -1) : k - (per - 1) / 2;
          const a = dir + side * r.range(o.spread[0], o.spread[1]) * (per === 2 ? 1 : 0.9);
          const base = r() < o.alt ? o.cols[1] : o.cols[0];
          const col = vary(r, base, o.jitter);
          const ll = r.range(o.leafLen[0], o.leafLen[1]) * (0.75 + 0.25 * Math.sin(Math.PI * Math.min(1, t * 1.1)));
          leaf(ctx, px, py, a, ll, r.range(o.leafWid[0], o.leafWid[1]), css(col, shade), o.rib ? css(mix3(col, o.rib, 0.5), shade) : null);
        }
        if (pass) nodes.push([px, py]);
      }
      if (pass) tips.push([tw.x1, tw.y1]);
    }
  }
  return { nodes, tips };
}

function paintOlive(ctx, r) {
  paintSpray(ctx, r, {
    twigs: [6, 8], fan: 1.05, len: [0.66, 0.9], droop: 0.6, twigW: 0.011, twigCol: [112, 104, 88], start: 0.16, step: [0.04, 0.058],
    spread: [0.55, 1.05], leafLen: [0.085, 0.125], leafWid: [0.02, 0.027], cols: [[98, 116, 80], [168, 176, 148]], alt: 0.36, jitter: 0.12, back: 0.62,
  });
}

function paintBroadleaf(ctx, r, dark) {
  return paintSpray(ctx, r, {
    twigs: [5, 6], fan: 1.0, len: [0.6, 0.84], droop: 0.2, twigW: 0.013, twigCol: [84, 72, 52], start: 0.2, step: [0.065, 0.09],
    spread: [0.5, 1.0], leafLen: [0.15, 0.2], leafWid: [0.05, 0.066], cols: dark ? [[52, 96, 44], [74, 122, 54]] : [[66, 110, 48], [98, 142, 62]],
    alt: 0.35, jitter: 0.13, back: 0.58, rib: [150, 180, 110],
  });
}

function paintLemon(ctx, r) {
  const { nodes } = paintBroadleaf(ctx, r, true);
  for (let i = 0; i < 5; i++) {
    const [x, y] = r.pick(nodes);
    const g = ctx.createRadialGradient(x - 0.012, y - 0.015, 0.004, x, y, 0.05);
    g.addColorStop(0, css([250, 226, 96]));
    g.addColorStop(1, css([196, 156, 34]));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y + 0.02, 0.036, 0.046, r.range(-0.5, 0.5), 0, TAU);
    ctx.fill();
  }
}

// Bougainvillea: arching canes, a few leaves and papery magenta bracts in bunches.
function paintBougain(ctx, r) {
  const { nodes, tips } = paintSpray(ctx, r, {
    twigs: [5, 6], fan: 1.1, len: [0.62, 0.88], droop: 0.8, twigW: 0.011, twigCol: [92, 80, 58], start: 0.22, step: [0.09, 0.13],
    spread: [0.6, 1.1], leafLen: [0.1, 0.14], leafWid: [0.04, 0.052], cols: [[60, 104, 50], [84, 130, 60]], alt: 0.4, jitter: 0.12, back: 0.6,
  });
  const bracts = [
    [206, 36, 128],
    [230, 62, 156],
    [176, 22, 104],
    [240, 96, 176],
  ];
  const spots = nodes.concat(tips, tips);
  for (let i = 0; i < 64; i++) {
    const [sx, sy] = r.pick(spots);
    const x = clamp01(sx + r.range(-0.03, 0.03), 0.09, 0.91);
    const y = clamp01(sy + r.range(-0.03, 0.03), 0.09, 0.97);
    const n = r.int(5, 8);
    for (let k = 0; k < n; k++) {
      const a = r() * TAU;
      const d = r.range(0, 0.04);
      leaf(ctx, x + Math.cos(a) * d, y + Math.sin(a) * d, a + r.range(-0.6, 0.6), r.range(0.05, 0.08), r.range(0.026, 0.038), css(vary(r, r.pick(bracts), 0.1)), null);
    }
    ctx.fillStyle = css([246, 236, 214]);
    ctx.fillRect(x - 0.005, y - 0.005, 0.01, 0.01);
  }
}

// Oleander: upright stems, long narrow leaves in whorls, pink flower heads at the tips.
function paintOleander(ctx, r) {
  const { tips, nodes } = paintSpray(ctx, r, {
    twigs: [5, 7], fan: 0.62, len: [0.6, 0.8], droop: 0, twigW: 0.013, twigCol: [96, 104, 70], start: 0.16, step: [0.075, 0.1],
    spread: [0.4, 0.75], leafLen: [0.16, 0.22], leafWid: [0.02, 0.027], cols: [[66, 100, 60], [92, 126, 76]], alt: 0.3, jitter: 0.1, back: 0.6, whorl: 3,
    rib: [150, 176, 120],
  });
  const pinks = [
    [236, 150, 176],
    [246, 190, 204],
    [224, 118, 150],
  ];
  const spots = tips.concat([r.pick(nodes), r.pick(nodes)]);
  for (const [x, y] of spots) {
    if (r() < 0.25) continue;
    const flowers = r.int(3, 6);
    for (let f = 0; f < flowers; f++) {
      const fx = x + r.range(-0.05, 0.05);
      const fy = y + r.range(-0.045, 0.035);
      const col = vary(r, r.pick(pinks), 0.06);
      const rot = r() * TAU;
      for (let p = 0; p < 5; p++) {
        const a = rot + (p / 5) * TAU;
        leaf(ctx, fx, fy, a, 0.034, 0.02, css(col), null);
      }
      ctx.fillStyle = css([250, 226, 150]);
      ctx.fillRect(fx - 0.004, fy - 0.004, 0.008, 0.008);
    }
  }
}

// Cypress: dense ascending scale-leaf plumes over a solid dark body.
function paintCypress(ctx, r) {
  for (let i = 0; i < 16; i++) {
    const y = r.range(0.3, 1);
    ctx.fillStyle = css(vary(r, [34, 54, 36], 0.12));
    ctx.beginPath();
    ctx.ellipse(0.5 + r.range(-0.22, 0.22) * (0.5 + y * 0.5), y, r.range(0.09, 0.15), r.range(0.12, 0.2), 0, 0, TAU);
    ctx.fill();
  }
  const shades = [
    [40, 62, 40],
    [60, 88, 54],
    [88, 116, 72],
  ];
  for (let pass = 0; pass < 3; pass++) {
    const plumes = pass === 2 ? 12 : 18;
    for (let i = 0; i < plumes; i++) {
      const x0 = 0.5 + r.range(-0.25, 0.25);
      const y0 = r.range(0.42, 1.02);
      const height = Math.min(y0 - 0.05, r.range(0.28, 0.5));
      const ang = -Math.PI / 2 + (x0 - 0.5) * 0.7 + r.range(-0.15, 0.15);
      const col = css(vary(r, shades[pass], 0.14));
      ctx.strokeStyle = col;
      for (let s = 0; s < 1; s += 0.07) {
        const px = x0 + Math.cos(ang) * height * s;
        const py = y0 + Math.sin(ang) * height * s;
        const ll = r.range(0.05, 0.085) * (1 - s * 0.55);
        ctx.lineWidth = r.range(0.013, 0.019);
        for (const side of [-1, 1]) {
          const a = ang + side * r.range(0.4, 0.7);
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px + Math.cos(a) * ll, py + Math.sin(a) * ll);
          ctx.stroke();
        }
      }
      ctx.lineWidth = 0.016;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x0 + Math.cos(ang) * height, y0 + Math.sin(ang) * height);
      ctx.stroke();
    }
  }
}

// Fan-palm leaf (cell is 2:1): hub at the bottom centre, blades radiating over the upper half.
function paintFan(ctx, r, dead) {
  const hubX = 1;
  const hubY = 1.0;
  const cols = dead
    ? [
        [150, 120, 78],
        [118, 92, 58],
        [172, 142, 96],
      ]
    : [
        [78, 116, 56],
        [58, 94, 46],
        [104, 140, 70],
      ];
  const blades = dead ? 20 : 30;
  for (let i = 0; i < blades; i++) {
    if (dead && r() < 0.22) continue;
    const f = (i + 0.5) / blades;
    const a = -Math.PI + 0.12 + f * (Math.PI - 0.24) + r.range(-0.03, 0.03);
    const len = (0.74 + 0.2 * Math.sin(f * Math.PI)) * r.range(dead ? 0.6 : 0.88, 1);
    const wid = 0.05 * r.range(0.8, 1.15);
    const c = Math.cos(a);
    const s = Math.sin(a);
    const droop = dead ? r.range(0, 0.1) : r.range(0, 0.04);
    const tx = hubX + c * len;
    const ty = Math.min(0.99, hubY + s * len + droop);
    const mx = hubX + c * len * 0.55;
    const my = hubY + s * len * 0.55;
    ctx.fillStyle = css(vary(r, cols[i % 2], 0.1));
    ctx.beginPath();
    ctx.moveTo(hubX, hubY);
    ctx.quadraticCurveTo(mx - s * wid, my + c * wid, tx, ty);
    ctx.quadraticCurveTo(mx + s * wid, my - c * wid, hubX, hubY);
    ctx.fill();
    ctx.strokeStyle = css(cols[2], 0.9);
    ctx.lineWidth = 0.006;
    ctx.beginPath();
    ctx.moveTo(hubX, hubY);
    ctx.lineTo(hubX + c * len * 0.8, hubY + s * len * 0.8);
    ctx.stroke();
  }
}

// Dry thistle: straw stalks with spiny leaves and globe heads.
function paintThistle(ctx, r) {
  const straw = [
    [168, 146, 96],
    [136, 114, 74],
    [190, 170, 118],
  ];
  const stems = r.int(3, 4);
  for (let i = 0; i < stems; i++) {
    const f = ((i + 0.5) / stems - 0.5) * 2;
    const top = r.range(0.14, 0.4);
    const st = { x0: 0.5 + f * 0.04, y0: 1.03, cx: 0.5 + f * 0.12, cy: 0.6, x1: 0.5 + f * r.range(0.16, 0.34), y1: top };
    const col = vary(r, r.pick(straw), 0.1);
    strokeQuad(ctx, st, 0.026, css(col));
    ctx.lineWidth = 0.016;
    for (let s = 0.15; s < 0.9; s += r.range(0.08, 0.14)) {
      const [px, py] = quadPt(st, s);
      const dir = quadDir(st, s);
      for (const side of [-1, 1]) {
        const a = dir + side * r.range(0.7, 1.3);
        const ll = r.range(0.07, 0.15) * (1 - s * 0.5);
        ctx.strokeStyle = css(col, r.range(0.8, 1.05));
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + Math.cos(a) * ll, py + Math.sin(a) * ll);
        ctx.lineTo(px + Math.cos(a + side * 0.6) * ll * 1.25, py + Math.sin(a + side * 0.6) * ll * 1.25);
        ctx.stroke();
      }
    }
    // spiny globe head
    const hr = r.range(0.05, 0.075);
    ctx.fillStyle = css(mix3(col, [120, 96, 110], 0.25), 0.9);
    ctx.beginPath();
    ctx.arc(st.x1, st.y1, hr, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = css(col, 1.08);
    ctx.lineWidth = 0.012;
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * TAU + r.range(-0.1, 0.1);
      ctx.beginPath();
      ctx.moveTo(st.x1 + Math.cos(a) * hr * 0.6, st.y1 + Math.sin(a) * hr * 0.6);
      ctx.lineTo(st.x1 + Math.cos(a) * hr * 1.7, st.y1 + Math.sin(a) * hr * 1.7);
      ctx.stroke();
    }
  }
}

// Opaque leafy mass (hidden core of dense crowns): a dark base with a scatter of small leaves.
function paintFill(ctx, r, aspect) {
  ctx.fillStyle = css([48, 70, 44]);
  ctx.fillRect(-0.1, -0.1, aspect + 0.2, 1.2);
  for (let i = 0; i < 420; i++) {
    leaf(ctx, r.range(-0.05, aspect), r.range(0, 1.05), r() * TAU, r.range(0.07, 0.13), r.range(0.025, 0.045), css(vary(r, [62, 90, 54], 0.28)), null);
  }
}

// Bark: opaque, tiles horizontally with period 1 (in units of the strip height `aspect` = 4 -> 2
// periods across the atlas), with vertical fissures and plate-to-plate colour variation.
function paintBark(ctx, r, aspect) {
  const period = aspect / 2;
  ctx.fillStyle = css([126, 110, 94]);
  ctx.fillRect(-0.1, -0.1, aspect + 0.2, 1.2);
  const wrapped = (x, draw) => {
    for (let k = -1; k <= 2; k++) draw(x + k * period);
  };
  // plates: soft vertical streaks, lighter and darker
  for (let i = 0; i < 150; i++) {
    const x = r() * period;
    const y = r.range(-0.2, 1);
    const h = r.range(0.2, 0.7);
    const w = r.range(0.012, 0.04);
    const style = css(vary(r, r() < 0.5 ? [144, 127, 108] : [106, 92, 78], 0.1));
    wrapped(x, (xx) => {
      ctx.fillStyle = style;
      ctx.beginPath();
      ctx.ellipse(xx, y + h / 2, w, h / 2, 0, 0, TAU);
      ctx.fill();
    });
  }
  // fissures: dark wandering vertical cracks
  for (let i = 0; i < 130; i++) {
    const x = r() * period;
    const y0 = r.range(-0.3, 0.9);
    const len = r.range(0.3, 1.1);
    const width = r.range(0.008, 0.024);
    const style = css(vary(r, [50, 40, 34], 0.2));
    const wob = [r.range(-0.03, 0.03), r.range(-0.03, 0.03), r.range(-0.03, 0.03)];
    wrapped(x, (xx) => {
      ctx.strokeStyle = style;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(xx, y0);
      ctx.bezierCurveTo(xx + wob[0], y0 + len * 0.33, xx + wob[1], y0 + len * 0.66, xx + wob[2], y0 + len);
      ctx.stroke();
    });
  }
  // fine light flecks (flaking)
  for (let i = 0; i < 260; i++) {
    const x = r() * period;
    const y = r();
    const style = css(vary(r, [164, 148, 128], 0.1));
    const h = r.range(0.02, 0.07);
    wrapped(x, (xx) => {
      ctx.fillStyle = style;
      ctx.fillRect(xx, y, 0.008, h);
    });
  }
}

// Darken the lower (inner) part of a foliage cell: shading baked toward the twig base.
function bakeBaseShade(ctx, strength) {
  const g = ctx.createLinearGradient(0, 1, 0, 0.35);
  g.addColorStop(0, `rgba(8,14,8,${strength})`);
  g.addColorStop(1, 'rgba(8,14,8,0)');
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = g;
  ctx.fillRect(-1, 0, 6, 1.1);
  ctx.globalCompositeOperation = 'source-over';
}

function paintAtlas(size) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // Each painter works in cell units: y in 0..1 (down), x in 0..aspect; (0.5 * aspect, 1) is the base.
  const cell = (rect, seed, paint, shade = 0.42, pad = 2) => {
    const [x, y, w, h] = rect;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x * size + pad, y * size + pad, w * size - pad * 2, h * size - pad * 2);
    ctx.clip();
    ctx.translate(x * size, y * size);
    ctx.scale(h * size, h * size);
    paint(ctx, rng(seed), w / h);
    if (shade) bakeBaseShade(ctx, shade);
    ctx.restore();
  };
  CELLS.pine.forEach((c, i) => cell(c, 11 + i, (g, r) => paintPine(g, r, i === 3)));
  CELLS.olive.forEach((c, i) => cell(c, 21 + i, paintOlive));
  cell(CELLS.leaf[0], 31, (g, r) => paintBroadleaf(g, r, false));
  cell(CELLS.lemon[0], 32, paintLemon);
  CELLS.cypress.forEach((c, i) => cell(c, 41 + i, paintCypress, 0.3));
  cell(CELLS.bougain[0], 51, paintBougain, 0.3);
  cell(CELLS.oleander[0], 52, paintOleander, 0.4);
  cell(CELLS.bark, 61, paintBark, 0, 0);
  cell(CELLS.fan[0], 71, (g, r) => paintFan(g, r, false), 0.35);
  cell(CELLS.fanDead[0], 72, (g, r) => paintFan(g, r, true), 0.3);
  CELLS.thistle.forEach((c, i) => cell(c, 81 + i, paintThistle, 0.25));
  cell(CELLS.fill, 91, paintFill, 0, 0);
  return ctx.getImageData(0, 0, size, size);
}

// Mip chain with preserved cut-out coverage: each level's alpha is scaled so the same fraction of
// foliage texels passes the alpha test as at full resolution (otherwise thin needles fade away and
// distant crowns go bald).
function buildMipChain(base, size) {
  const cut = ALPHA_CUT * 255;
  const foliageRows = (s) => Math.floor(s * 0.75); // bark / fans / fill live below this line
  const coverage = (data, s, scale) => {
    const end = foliageRows(s) * s * 4;
    let n = 0;
    for (let i = 3; i < end; i += 4) if (data[i] * scale >= cut) n++;
    return n / Math.max(1, end / 4);
  };
  const target = coverage(base, size, 1);
  const levels = [{ data: base, width: size, height: size }];
  let prev = base;
  let w = size;
  while (w > 1) {
    const nw = w >> 1;
    const next = new Uint8Array(nw * nw * 4);
    for (let y = 0; y < nw; y++) {
      for (let x = 0; x < nw; x++) {
        const i0 = (y * 2 * w + x * 2) * 4;
        const i1 = i0 + 4;
        const i2 = i0 + w * 4;
        const i3 = i2 + 4;
        const a0 = prev[i0 + 3] + 1;
        const a1 = prev[i1 + 3] + 1;
        const a2 = prev[i2 + 3] + 1;
        const a3 = prev[i3 + 3] + 1;
        const sum = a0 + a1 + a2 + a3;
        const o = (y * nw + x) * 4;
        next[o] = (prev[i0] * a0 + prev[i1] * a1 + prev[i2] * a2 + prev[i3] * a3) / sum;
        next[o + 1] = (prev[i0 + 1] * a0 + prev[i1 + 1] * a1 + prev[i2 + 1] * a2 + prev[i3 + 1] * a3) / sum;
        next[o + 2] = (prev[i0 + 2] * a0 + prev[i1 + 2] * a1 + prev[i2 + 2] * a2 + prev[i3 + 2] * a3) / sum;
        next[o + 3] = (sum - 4) >> 2;
      }
    }
    if (nw >= 4) {
      let lo = 1;
      let hi = 4;
      for (let k = 0; k < 7; k++) {
        const mid = (lo + hi) / 2;
        if (coverage(next, nw, mid) < target) lo = mid;
        else hi = mid;
      }
      const scale = (lo + hi) / 2;
      const end = foliageRows(nw) * nw * 4;
      for (let i = 3; i < end; i += 4) next[i] = Math.min(255, next[i] * scale);
      // rows below the foliage band are opaque strips next to cut-outs: never let them thin out
      for (let i = end + 3; i < next.length; i += 4) next[i] = Math.min(255, next[i] * Math.max(scale, 1.5));
    }
    levels.push({ data: next, width: nw, height: nw });
    prev = next;
    w = nw;
  }
  return levels;
}

export function makeFoliageAtlas(size = 1024, anisotropy = 4) {
  const image = paintAtlas(size);
  const data = new Uint8Array(image.data.buffer);
  // give fully transparent texels the colour of their neighbourhood
  for (const [y0, y1, col] of FILL_COLORS) {
    const end = Math.floor(y1 * size) * size * 4;
    for (let i = Math.floor(y0 * size) * size * 4; i < end; i += 4) {
      if (data[i + 3] < 6) {
        data[i] = col[0];
        data[i + 1] = col[1];
        data[i + 2] = col[2];
      }
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.mipmaps = buildMipChain(data, size);
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping; // bark tiles around the trunk
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.anisotropy = anisotropy;
  tex.name = 'foliageAtlas';
  tex.needsUpdate = true;
  return tex;
}

// ---------------------------------------------------------------------------------------------
// The tree material. `uniforms` is Materials.u (uTime, uWind shared with the rest of the world).
export function makeTreeMaterial(atlas, uniforms, { lambert = false } = {}) {
  const common = { map: atlas, vertexColors: true, alphaTest: ALPHA_CUT, side: THREE.DoubleSide };
  const mat = lambert ? new THREE.MeshLambertMaterial(common) : new THREE.MeshStandardMaterial({ ...common, roughness: 0.92, metalness: 0 });
  mat.name = 'tree';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uWind = uniforms.uWind;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uTime;
uniform float uWind;
attribute vec2 aWind; // x: whole-tree bend weight, y: leaf flutter weight`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
#ifdef USE_INSTANCING
  float wPhase = instanceMatrix[3][0] * 0.31 + instanceMatrix[3][2] * 0.27;
#else
  float wPhase = 0.0;
#endif
float wBend = aWind.x * uWind;
float wFlut = aWind.y * uWind;
float gust = 0.6 + 0.4 * sin(uTime * 0.37 + wPhase * 0.5);
transformed.x += (sin(uTime * 1.13 + wPhase) * wBend + sin(uTime * 2.9 + wPhase + position.y * 1.7 + position.z * 2.3) * wFlut) * gust;
transformed.z += (cos(uTime * 0.91 + wPhase * 1.3) * wBend * 0.8 + cos(uTime * 3.3 + wPhase + position.x * 2.1 + position.y * 1.3) * wFlut) * gust;
transformed.y += sin(uTime * 2.4 + wPhase + position.x * 1.9 + position.z * 1.6) * wFlut * 0.5 * gust;`,
      );
    // Cards carry crown-outward normals on both faces: undo the back-face flip.
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      `#include <normal_fragment_begin>
#ifdef DOUBLE_SIDED
  normal *= faceDirection;
  nonPerturbedNormal = normal;
#endif`,
    );
  };
  mat.customProgramCacheKey = () => 'katzir-tree-' + (lambert ? 'l' : 's');
  return mat;
}

// ---------------------------------------------------------------------------------------------
// Small vector helpers on [x, y, z] arrays (generation time only).
export const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  madd: (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: (a) => Math.hypot(a[0], a[1], a[2]),
  norm: (a) => {
    const l = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  },
  lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
  // uniformly distributed unit vector
  rand: (r) => {
    const y = r.range(-1, 1);
    const a = r() * TAU;
    const s = Math.sqrt(1 - y * y);
    return [Math.cos(a) * s, y, Math.sin(a) * s];
  },
};

// Indexed mesh builder: tapered tubes and textured cards, with per-vertex colour and wind weights.
export class TreeBuilder {
  constructor() {
    this.pos = [];
    this.nrm = [];
    this.uv = [];
    this.col = [];
    this.flutter = [];
    this.idx = [];
  }
  get tris() {
    return this.idx.length / 3;
  }
  get verts() {
    return this.pos.length / 3;
  }
  vert(p, n, u, v, c, flutter = 0) {
    this.pos.push(p[0], p[1], p[2]);
    this.nrm.push(n[0], n[1], n[2]);
    this.uv.push(u, v);
    this.col.push(c[0], c[1], c[2]);
    this.flutter.push(flutter);
    return this.pos.length / 3 - 1;
  }
  // Tube along `pts` with radius `radii[i]` at each point. uv: { rep } wraps the bark strip `rep`
  // times around; { cell } zig-zags inside an atlas cell (opaque fill). colorAt(i) -> [r, g, b].
  tube(pts, radii, sides, uv, colorAt, flutter = 0) {
    const n = pts.length;
    const rings = [];
    let N = null;
    for (let i = 0; i < n; i++) {
      const T = V.norm(V.sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]));
      N = N ? V.madd(N, T, -V.dot(N, T)) : V.cross(T, Math.abs(T[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]);
      N = V.norm(N);
      const B = V.cross(T, N);
      const c = colorAt(i);
      rings.push(this.verts);
      for (let j = 0; j <= sides; j++) {
        const a = (j / sides) * TAU;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        const d = [N[0] * ca + B[0] * sa, N[1] * ca + B[1] * sa, N[2] * ca + B[2] * sa];
        let u;
        let v;
        if (uv.cell) {
          const [cx, cy, cw, ch] = uv.cell;
          u = cx + cw * (j % 2 ? 0.85 : 0.15);
          v = cy + ch * (i % 2 ? 0.8 : 0.2);
        } else {
          u = (j / sides) * (uv.rep || 1) + (uv.off || 0);
          v = i % 2 ? BARK_V1 : BARK_V0;
        }
        this.vert(V.madd(pts[i], d, radii[i]), d, u, v, c, flutter);
      }
    }
    for (let i = 0; i < n - 1; i++) {
      for (let j = 0; j < sides; j++) {
        const a = rings[i] + j;
        const b = rings[i + 1] + j;
        this.idx.push(a, b, b + 1, a, b + 1, a + 1);
      }
    }
  }
  // Textured card standing on `base`: `h` along `axis`, `w` across `right` (centred).
  // shade(p, t) -> [r, g, b] and normal(p) -> [x, y, z] are evaluated per corner (t = 0 base, 1 tip).
  // bend: optional { dir, angle } folds the outer half (palm fronds).
  card(base, axis, right, h, w, cell, shade, normal, { flip = false, flutter = 0.03, bend = null, inset = 0 } = {}) {
    const [cx, cy, cw, ch] = cell;
    const u0 = flip ? cx + cw : cx;
    const u1 = flip ? cx : cx + cw;
    const hw = w / 2;
    const rows = bend ? 3 : 2;
    const first = this.verts;
    let p = V.madd(base, axis, inset);
    let ax = axis;
    for (let k = 0; k < rows; k++) {
      const t = k / (rows - 1);
      if (k > 0) {
        if (bend && k === 2) {
          const c = Math.cos(bend.angle);
          const s = Math.sin(bend.angle);
          ax = V.norm([axis[0] * c + bend.dir[0] * s, axis[1] * c + bend.dir[1] * s, axis[2] * c + bend.dir[2] * s]);
        }
        p = V.madd(p, ax, h / (rows - 1));
      }
      const l = V.madd(p, right, -hw);
      const rr = V.madd(p, right, hw);
      const v = cy + ch * (1 - t);
      const f = flutter * t;
      this.vert(l, normal(l), u0, v, shade(l, t), f);
      this.vert(rr, normal(rr), u1, v, shade(rr, t), f);
    }
    for (let k = 0; k < rows - 1; k++) {
      const a = first + k * 2;
      this.idx.push(a, a + 1, a + 3, a, a + 3, a + 2);
    }
  }
  // Shear the whole mesh sideways as a function of height (a lean / a bent tip).
  shear(fn) {
    for (let i = 0; i < this.pos.length; i += 3) {
      const [dx, dz] = fn(this.pos[i + 1]);
      this.pos[i] += dx;
      this.pos[i + 2] += dz;
    }
  }
  // flex: sideways sway (metres) of the tree top; the bend weight grows with height squared.
  toGeometry(flex = 0.15) {
    const n = this.verts;
    let top = 0.001;
    for (let i = 1; i < this.pos.length; i += 3) top = Math.max(top, this.pos[i]);
    const wind = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      const y = Math.max(0, this.pos[i * 3 + 1]) / top;
      wind[i * 2] = flex * y * y;
      wind[i * 2 + 1] = this.flutter[i];
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('aWind', new THREE.BufferAttribute(wind, 2));
    g.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1));
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return g;
  }
}
