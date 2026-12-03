import { noise2, resamplePolyline } from '../core/utils.js';
export const WORLD_SIZE = 4200;
function ringRadius(e, t, n, r) {
  return e + t * noise2(Math.cos(r) * 1.25 + n, Math.sin(r) * 1.25 - n);
}
function ringPoints(e, t, n, r = 20) {
  let i = [];
  for (let a = 0; a < r; a++) {
    let o = (a / r) * Math.PI * 2;
    let s = ringRadius(e, t, n, o);
    i.push([Math.cos(o) * s, Math.sin(o) * s * 0.94]);
  }
  return i;
}
const polar = (e, t, n, r) => {
  let i = (r * Math.PI) / 180;
  let a = ringRadius(e, t, n, i);
  return [Math.cos(i) * a, Math.sin(i) * a * 0.94];
};
const RING_INNER = [105, 9, 3.1];
const RING_OUTER = [200, 12, 7.7];
const spoke = (e, t, n) => {
  let r = polar(...RING_OUTER, e);
  let i = Math.hypot(r[0], r[1]);
  let a = r[0] / i;
  let o = r[1] / i;
  return {
    id: t,
    name: n,
    width: 6,
    turn: true,
    pts: [r, [a * (i + 22), o * (i + 22)], [a * (i + 46), o * (i + 46)]],
  };
};
export function fenceRadius(e) {
  let t = 300 + noise2(Math.cos(e) * 1.7 + 11, Math.sin(e) * 1.7 - 4) * 9;
  let n = (t, n, r) => {
    let i = e - (t * Math.PI) / 180;
    while (i > Math.PI) {
      i -= Math.PI * 2;
    }
    while (i < -Math.PI) {
      i += Math.PI * 2;
    }
    return n * Math.exp(-(i * i) / (r * r));
  };
  t += n(180, 22, 0.22) + n(170, 10, 0.12) + n(99, 14, 0.12) + n(-82, 10, 0.12);
  return t;
}
export const STREETS = [
  {
    id: 'katzir',
    name: 'דרך הקציר',
    width: 8,
    main: true,
    pts: [
      [470, 382],
      [404, 322],
      [336, 268],
      [282, 230],
      [236, 196],
      [196, 163],
      [154, 128],
      [114, 94],
      [80, 64],
      [46, 36],
      [16, 12],
    ],
  },
  {
    id: 'zayit',
    name: 'רחוב הזית',
    width: 6.5,
    closed: true,
    pts: ringPoints(...RING_INNER),
  },
  {
    id: 'gefen',
    name: 'רחוב הגפן',
    width: 6.5,
    closed: true,
    pts: ringPoints(...RING_OUTER, 24),
  },
  {
    id: 'rimon',
    name: 'רחוב הרימון',
    width: 6.5,
    turn: true,
    pts: [
      [-2, 18],
      [-7, 60],
      [-11, 104],
      [-18, 150],
      [-27, 197],
      [-33, 224],
      [-37, 244],
    ],
  },
  {
    id: 'tamar',
    name: 'רחוב התמר',
    width: 6.5,
    pts: [
      [-18, 0],
      [-60, -2],
      [-105, -3],
      [-152, -1],
      [-199, 2],
      [-232, 6],
      [-264, 10],
    ],
  },
  {
    id: 'teena',
    name: 'רחוב התאנה',
    width: 6.5,
    pts: [
      [2, -18],
      [3, -60],
      [4, -98],
      [6, -150],
      [8, -188],
      [12, -226],
      [22, -246],
    ],
  },
  {
    id: 'hita',
    name: 'רחוב החיטה',
    width: 6,
    pts: [
      [14, -14],
      [44, -44],
      [72, -72],
      [106, -106],
      [140, -138],
    ],
  },
  {
    id: 'seora',
    name: 'רחוב השעורה',
    width: 6,
    pts: [
      [-14, -14],
      [-44, -44],
      [-73, -71],
      [-107, -104],
      [-141, -136],
    ],
  },
  {
    id: 'dagan',
    name: 'רחוב הדגן',
    width: 6,
    pts: [
      [-14, 14],
      [-44, 44],
      [-74, 70],
      [-107, 102],
      [-141, 133],
    ],
  },
  spoke(66, 'shaked', 'סמטת השקד'),
  spoke(158, 'ela', 'סמטת האלה'),
  spoke(-112, 'harov', 'סמטת החרוב'),
  spoke(-18, 'rakefet', 'סמטת הרקפת'),
  spoke(-158, 'dekel', 'סמטת הדקל'),
];
for (let e of STREETS) {
  e.dense = resamplePolyline(e.pts, 2, !!e.closed);
  e.half = e.width / 2;
}
export const PLACES = {
  plaza: {
    x: 0,
    z: 0,
    r: 19,
  },
  grocery: {
    x: -38,
    z: -17,
    w: 15,
    d: 10,
    face: [1, 0.45],
  },
  matnas: {
    x: 54,
    z: -4,
    w: 18,
    d: 12,
    face: [-1, 0.1],
  },
  synagogue: {
    x: 22,
    z: -48,
    w: 13,
    d: 10,
    face: [-0.3, 1],
  },
  waterTower: {
    x: -20,
    z: -56,
  },
  youthClub: {
    x: 16,
    z: 50,
    w: 14,
    d: 8,
    face: [-0.35, -1],
  },
  court: {
    x: 33,
    z: 79,
    w: 13,
    d: 24,
  },
  playground: {
    x: -31,
    z: 46,
    r: 12,
  },
  park: {
    x: -58,
    z: 22,
    r: 18,
  },
  yiftach: {
    x: -42,
    z: 271,
    face: [0.15, -1],
  },
  lookout: {
    x: -285,
    z: 12,
    r: 13,
  },
  stoneCircle: {
    x: -298,
    z: 30,
    r: 7,
  },
  fenceGap: {
    x: -312,
    z: 46,
  },
  ruins: {
    x: -352,
    z: 66,
  },
  shed: {
    x: 42,
    z: -272,
  },
  omerGate: {
    x: -24,
    z: 132,
  },
};
export const FENCE_GATE = (() => {
  let e = STREETS[0];
  let t = null;
  for (let n = 0; n < e.dense.length; n++) {
    let [r, i] = e.dense[n];
    let a = Math.hypot(r, i);
    let o = fenceRadius(Math.atan2(i, r));
    let s = Math.abs(a - o);
    if (!t || s < t.d) {
      t = {
        d: s,
        x: r,
        z: i,
        i: n,
      };
    }
  }
  let n = e.dense[Math.max(0, t.i - 2)];
  let r = e.dense[Math.min(e.dense.length - 1, t.i + 2)];
  return {
    x: t.x,
    z: t.z,
    dir: Math.atan2(r[1] - n[1], r[0] - n[0]),
  };
})();
PLACES.gate = {
  x: FENCE_GATE.x,
  z: FENCE_GATE.z,
};
{
  let e = Math.cos(FENCE_GATE.dir);
  let t = Math.sin(FENCE_GATE.dir);
  PLACES.busStop = {
    x: FENCE_GATE.x - e * 40 - t * 7.5,
    z: FENCE_GATE.z - t * 40 + e * 7.5,
    rot: Math.atan2(t, -e),
  };
}
export const PAVED = [
  {
    type: 'circle',
    x: 0,
    z: 0,
    r: 19,
  },
  {
    type: 'circle',
    x: PLACES.lookout.x,
    z: PLACES.lookout.z,
    r: 13,
  },
  {
    type: 'rect',
    x: -36,
    z: -6,
    w: 26,
    d: 14,
    rot: 0,
  },
  {
    type: 'rect',
    x: 44,
    z: -4,
    w: 10,
    d: 16,
    rot: 0,
  },
  {
    type: 'rect',
    x: PLACES.court.x,
    z: PLACES.court.z,
    w: 15,
    d: 26,
    rot: -0.38,
  },
  {
    type: 'rect',
    x: 18,
    z: 40,
    w: 16,
    d: 6,
    rot: -0.33,
  },
];
export const TRAILS = [
  {
    pts: [
      [-268, 12],
      [-292, 24],
      [-305, 38],
      [-318, 50],
      [-336, 58],
      [-352, 66],
    ],
    w: 2.2,
  },
  {
    pts: [
      [22, -246],
      [32, -258],
      [42, -272],
    ],
    w: 3.2,
  },
  {
    pts: [
      [-270, 6],
      [-300, -30],
      [-330, -80],
      [-348, -150],
    ],
    w: 1.6,
  },
  {
    pts: [
      [12, -232],
      [-40, -276],
      [-110, -300],
      [-190, -330],
    ],
    w: 1.6,
  },
  {
    pts: [
      [150, -142],
      [210, -200],
      [248, -262],
      [260, -330],
    ],
    w: 1.6,
  },
];
for (let e of TRAILS) {
  e.dense = resamplePolyline(e.pts, 2, false);
}
export const CLEARINGS = [
  {
    x: PLACES.shed.x,
    z: PLACES.shed.z,
    r: 15,
  },
  {
    x: PLACES.stoneCircle.x,
    z: PLACES.stoneCircle.z,
    r: 8,
  },
  {
    x: PLACES.ruins.x,
    z: PLACES.ruins.z,
    r: 16,
  },
  {
    x: PLACES.waterTower.x,
    z: PLACES.waterTower.z,
    r: 9,
  },
  {
    x: PLACES.playground.x,
    z: PLACES.playground.z,
    r: 12,
  },
];
export const LAWNS = [
  {
    x: PLACES.park.x,
    z: PLACES.park.z,
    r: 20,
  },
  {
    x: -12,
    z: -30,
    r: 10,
  },
  {
    x: 30,
    z: 12,
    r: 10,
  },
  {
    x: PLACES.yiftach.x,
    z: PLACES.yiftach.z + 4,
    r: 13,
  },
];
export const FLATS = [
  {
    x: 0,
    z: 0,
    r: 98,
  },
  {
    x: PLACES.yiftach.x,
    z: PLACES.yiftach.z - 4,
    r: 26,
  },
  {
    x: PLACES.lookout.x,
    z: PLACES.lookout.z,
    r: 30,
  },
  {
    x: PLACES.stoneCircle.x,
    z: PLACES.stoneCircle.z,
    r: 14,
  },
  {
    x: PLACES.shed.x,
    z: PLACES.shed.z,
    r: 22,
  },
  {
    x: PLACES.omerGate.x - 10,
    z: PLACES.omerGate.z,
    r: 4,
  },
  {
    x: FENCE_GATE.x,
    z: FENCE_GATE.z,
    r: 18,
  },
];
{
  let e = Math.atan2(46, -312);
  let t = fenceRadius(e);
  PLACES.fenceGap = {
    x: Math.cos(e) * t,
    z: Math.sin(e) * t,
  };
}
export const insideFence = (e, t, n = 0.5) => Math.hypot(e, t) < fenceRadius(Math.atan2(t, e)) - n;
