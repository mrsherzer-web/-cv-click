import * as THREE from 'three';
import { rng, clamp } from '../core/utils.js';
import { fenceRadius, FLATS, STREETS } from './Layout.js';
import { GeoBuilder } from './GeoBuilder.js';
const WALL_COLORS = [15854559, 15392712, 16052714, 14866370, 15525074, 15196630, 15786959];
const TRIM_COLORS = {
  door: [3877922, 2764598, 5913382, 2046538],
  metal: 2961459,
};
export function layoutPlots(hm) {
  let rand = rng(4242);
  let plots = [];
  let occupied = new Uint8Array(230400);
  let visitFootprint = (plot, margin, visit) => {
    let reach = Math.hypot(plot.W, plot.D) / 2 + margin;
    let cos = Math.cos(plot.rot);
    let sin = Math.sin(plot.rot);
    for (let cellZ = Math.floor((plot.z - reach + 480) / 2); cellZ <= Math.floor((plot.z + reach + 480) / 2); cellZ++) {
      for (let cellX = Math.floor((plot.x - reach + 480) / 2); cellX <= Math.floor((plot.x + reach + 480) / 2); cellX++) {
        if (cellX < 0 || cellZ < 0 || cellX >= 480 || cellZ >= 480) {
          continue;
        }
        let dx = -480 + cellX * 2 + 1 - plot.x;
        let dz = -480 + cellZ * 2 + 1 - plot.z;
        let lx = dx * cos - dz * sin;
        let lz = dx * sin + dz * cos;
        if (Math.abs(lx) <= plot.W / 2 + margin && Math.abs(lz) <= plot.D / 2 + margin && visit(cellZ * 480 + cellX) === false) {
          return false;
        }
      }
    }
    return true;
  };
  let plotFits = (plot) => {
    if (Math.hypot(plot.x, plot.z) + Math.max(plot.W, plot.D) / 2 > fenceRadius(Math.atan2(plot.z, plot.x)) - 6) {
      return false;
    }
    for (let flat of FLATS) {
      if (Math.hypot(plot.x - flat.x, plot.z - flat.z) < flat.r + Math.max(plot.W, plot.D) / 2) {
        return false;
      }
    }
    let cos = Math.cos(plot.rot);
    let sin = Math.sin(plot.rot);
    for (let fracX = -1; fracX <= 1.001; fracX += 0.5) {
      for (let fracZ = -1; fracZ <= 1.001; fracZ += 0.5) {
        let lx = (fracX * plot.W) / 2;
        let lz = (fracZ * plot.D) / 2;
        let wx = plot.x + lx * cos + lz * sin;
        let wz = plot.z - lx * sin + lz * cos;
        if (hm.asphaltDist(wx, wz) < 2.15 || hm.pavedDist(wx, wz) < 1) {
          return false;
        }
      }
    }
    return visitFootprint(plot, 0.4, (cell) => occupied[cell] === 0);
  };
  for (let street of STREETS) {
    let path = street.dense;
    for (let side of [-1, 1]) {
      let ptIndex = 3;
      while (ptIndex < path.length - 2) {
        let pt = path[ptIndex];
        let prevPt = path[ptIndex - 1];
        let nextPt = path[ptIndex + 1];
        let tanX = nextPt[0] - prevPt[0];
        let tanZ = nextPt[1] - prevPt[1];
        let tanLen = Math.hypot(tanX, tanZ) || 1;
        tanX /= tanLen;
        tanZ /= tanLen;
        let outX = -tanZ * side;
        let outZ = tanX * side;
        let plotW = rand.range(15.5, 20);
        let plotD = rand.range(17, 21.5);
        let centerDist = street.half + 2.35 + plotD / 2;
        let plot = {
          x: pt[0] + outX * centerDist,
          z: pt[1] + outZ * centerDist,
          W: plotW,
          D: plotD,
          rot: Math.atan2(-outX, -outZ),
          street: street.name,
          seed: Math.floor(rand() * 1000000000),
          front: {
            x: pt[0] + outX * (street.half + 2),
            z: pt[1] + outZ * (street.half + 2),
          },
        };
        if (plotFits(plot)) {
          visitFootprint(plot, 0.4, (cell) => {
            occupied[cell] = 1;
          });
          plots.push(plot);
          ptIndex += Math.max(4, Math.round(plotW / 2));
        } else {
          ptIndex += 1;
        }
      }
    }
  }
  return plots;
}
function windowUV(variant) {
  let u0 = (variant % 2) * 0.5;
  let vTop = 1 - Math.floor(variant / 2) * 0.5;
  return [
    [u0 + 0.01, vTop - 0.49],
    [u0 + 0.49, vTop - 0.49],
    [u0 + 0.49, vTop - 0.01],
    [u0 + 0.01, vTop - 0.01],
  ];
}
export class Houses {
  constructor(mats) {
    this.mats = mats;
    this.b = {
      plaster: new GeoBuilder(),
      stone: new GeoBuilder(),
      roof: new GeoBuilder(),
      concrete: new GeoBuilder(),
      trim: new GeoBuilder(),
      window: new GeoBuilder({
        extra: [
          {
            name: 'aLit',
            size: 1,
          },
        ],
      }),
      bulb: new GeoBuilder(),
    };
    this.porchLights = [];
  }
  setT(x, y, z, rot) {
    for (let name in this.b) {
      this.b[name].setTransform(x, y, z, rot);
    }
  }
  house(plot, groundY, colliders, opts = {}) {
    let rand = rng(plot.seed);
    let builders = this.b;
    this.setT(plot.x, groundY, plot.z, plot.rot);
    let floors = opts.floors ?? (rand.chance(0.56) ? 2 : 1);
    let w = opts.w ?? clamp(plot.W - rand.range(3.6, 6), 9, 14);
    let d = opts.d ?? rand.range(9, 11.8);
    let frontSetback = rand.range(3.4, 5.2);
    let hx = rand.range(-0.8, 0.8);
    let hz = plot.D / 2 - frontSetback - d / 2;
    let houseH = floors * 3 + 0.35;
    let isStone = opts.stone ?? rand.chance(0.3);
    let roofType = opts.roof ?? (rand.chance(0.62) ? 'hip' : rand.chance(0.4) ? 'gable' : 'flat');
    let wallColor = new THREE.Color(rand.pick(WALL_COLORS));
    let wallGeo = isStone ? builders.stone : builders.plaster;
    wallGeo.setColor(isStone ? new THREE.Color(1, 1, 1).multiplyScalar(rand.range(0.92, 1.02)) : wallColor);
    let uvOffsetU = rand.range(0, 10);
    let uvOffsetV = rand.range(0, 10);
    wallGeo.box(hx, houseH / 2, hz, w, houseH, d, {
      uvs: 0.5,
      top: roofType !== 'flat',
      uo: uvOffsetU,
      vo: uvOffsetV,
    });
    builders.stone.setColor(0.78, 0.74, 0.66);
    builders.stone.box(hx, -1.45, hz, w + 0.25, 3.1, d + 0.25, {
      uvs: 0.5,
      top: false,
    });
    if (floors === 2) {
      builders.concrete.setColor(0.86, 0.84, 0.8);
      builders.concrete.box(hx, 3.05, hz, w + 0.12, 0.22, d + 0.12, {
        uvs: 0.5,
      });
    }
    let eave = 0.55;
    if (roofType === 'flat') {
      builders.concrete.setColor(0.83, 0.81, 0.77);
      builders.concrete.box(hx, houseH + 0.06, hz, w, 0.12, d, {
        uvs: 0.4,
      });
      let parapetH = 0.7;
      builders.concrete.setColor(wallColor.clone().multiplyScalar(0.97));
      builders.concrete.box(hx, houseH + parapetH / 2, hz + d / 2 - 0.1, w, parapetH, 0.2, {
        uvs: 0.5,
      });
      builders.concrete.box(hx, houseH + parapetH / 2, hz - d / 2 + 0.1, w, parapetH, 0.2, {
        uvs: 0.5,
      });
      builders.concrete.box(hx + w / 2 - 0.1, houseH + parapetH / 2, hz, 0.2, parapetH, d - 0.4, {
        uvs: 0.5,
      });
      builders.concrete.box(hx - w / 2 + 0.1, houseH + parapetH / 2, hz, 0.2, parapetH, d - 0.4, {
        uvs: 0.5,
      });
      this.solarHeater(hx + rand.range(-w / 4, w / 4), houseH + 0.12, hz + rand.range(-d / 4, 0), rand);
      if (rand.chance(0.6)) {
        builders.trim.setColor(0.92, 0.92, 0.9);
        builders.trim.cylinder(hx - w / 2 + 1.2, houseH + 0.12, hz - d / 2 + 1.2, 0.55, 1.1, 10, {
          top: true,
        });
      }
      if (rand.chance(0.4)) {
        builders.trim.setColor(0.85, 0.85, 0.85);
        builders.trim.boxR(hx + w / 2 - 1, houseH + 1, hz + d / 2 - 1, 0.7, 0.7, 0.06, 0.6);
      }
    } else if (roofType === 'hip') {
      let roofW = w + eave * 2;
      let roofD = d + eave * 2;
      let rise = Math.min(w, d) * rand.range(0.3, 0.38);
      this.hipRoof(hx, houseH, hz, roofW, roofD, rise, rand);
      if (rand.chance(0.65)) {
        let heaterDx = rand.range(-w / 5, w / 5);
        let heaterDz = -d / 4;
        let slope = rise / (Math.min(roofW, roofD) / 2);
        let heaterY = houseH - 0.15 + Math.min((roofW / 2 - Math.abs(heaterDx)) * slope, (roofD / 2 - Math.abs(heaterDz)) * slope, rise);
        this.solarHeater(hx + heaterDx, heaterY - 0.55, hz + heaterDz, rand, true);
      }
    } else {
      let roofD = d + eave * 2;
      let rise = Math.min(w, d) * rand.range(0.32, 0.4);
      this.gableRoof(hx, houseH, hz, w + eave * 2, roofD, rise, wallColor, isStone);
      if (rand.chance(0.5)) {
        let heaterDz = -d / 4;
        let heaterY = houseH - 0.15 + Math.max(0, (roofD / 2 - Math.abs(heaterDz)) * (rise / (roofD / 2)));
        this.solarHeater(hx, heaterY - 0.55, hz + heaterDz, rand, true);
      }
    }
    let litFlag = (probability) => +!!rand.chance(probability);
    let addWindows = (axis, side, span, wallDist) => {
      let columns = Math.max(1, Math.floor((span - 1.4) / (axis === 'x' ? 2.7 : 3.1)));
      for (let floor = 0; floor < floors; floor++) {
        for (let col = 0; col < columns; col++) {
          let along = ((col + 0.5) / columns - 0.5) * (span - 1.4);
          if (axis === 'x' && side > 0 && floor === 0 && Math.abs(along - this._doorX) < 1.6) {
            continue;
          }
          let variant = rand.pick([0, 0, 1, 1, 1, 2, 3, 3]);
          let sillY = floor * 3 + 0.95;
          let topY = sillY + 1.35;
          let halfW = 0.64;
          builders.window.setExtra(0, variant === 0 ? 0 : litFlag(0.42));
          builders.window.setColor(1, 1, 1);
          let uv = windowUV(variant);
          let faceDist = wallDist + 0.03;
          if (axis === 'x') {
            let faceZ = hz + side * faceDist;
            if (side > 0) {
              builders.window.quad(
                [hx + along - halfW, sillY, faceZ],
                [hx + along + halfW, sillY, faceZ],
                [hx + along + halfW, topY, faceZ],
                [hx + along - halfW, topY, faceZ],
                ...uv,
              );
            } else {
              builders.window.quad(
                [hx + along + halfW, sillY, faceZ],
                [hx + along - halfW, sillY, faceZ],
                [hx + along - halfW, topY, faceZ],
                [hx + along + halfW, topY, faceZ],
                ...uv,
              );
            }
            builders.concrete.setColor(0.9, 0.89, 0.86);
            builders.concrete.box(hx + along, sillY - 0.05, faceZ + side * 0.06, 1.48, 0.08, 0.2, {
              uvs: 1,
            });
          } else {
            let faceX = hx + side * faceDist;
            if (side > 0) {
              builders.window.quad(
                [faceX, sillY, hz + along + halfW],
                [faceX, sillY, hz + along - halfW],
                [faceX, topY, hz + along - halfW],
                [faceX, topY, hz + along + halfW],
                ...uv,
              );
            } else {
              builders.window.quad(
                [faceX, sillY, hz + along - halfW],
                [faceX, sillY, hz + along + halfW],
                [faceX, topY, hz + along + halfW],
                [faceX, topY, hz + along - halfW],
                ...uv,
              );
            }
          }
        }
      }
    };
    this._doorX = rand.range(-w / 4, w / 4);
    addWindows('x', 1, w, d / 2);
    addWindows('x', -1, w, d / 2);
    addWindows('z', 1, d, w / 2);
    addWindows('z', -1, d, w / 2);
    let frontZ = hz + d / 2 + 0.02;
    builders.trim.setColor(rand.pick(TRIM_COLORS.door));
    builders.trim.quad(
      [hx + this._doorX - 0.5, 0.02, frontZ],
      [hx + this._doorX + 0.5, 0.02, frontZ],
      [hx + this._doorX + 0.5, 2.15, frontZ],
      [hx + this._doorX - 0.5, 2.15, frontZ],
    );
    builders.concrete.setColor(0.85, 0.84, 0.8);
    builders.concrete.box(hx + this._doorX, 2.45, frontZ + 0.5, 1.9, 0.12, 1, {
      uvs: 1,
    });
    builders.bulb.setColor(1, 0.82, 0.55);
    builders.bulb.box(hx + this._doorX + 0.75, 2.2, frontZ + 0.06, 0.16, 0.16, 0.1);
    let lightPos = builders.bulb.w(hx + this._doorX + 0.75, 2.1, frontZ + 0.5);
    this.porchLights.push({
      x: lightPos[0],
      y: lightPos[1],
      z: lightPos[2],
      lit: rand.chance(0.55),
    });
    builders.stone.setColor(0.86, 0.83, 0.76);
    builders.stone.box(hx + this._doorX, 0.08, frontZ + 0.45, 1.6, 0.16, 0.9, {
      uvs: 0.5,
    });
    if (floors === 2 && rand.chance(0.45)) {
      let balconyW = w * rand.range(0.4, 0.6);
      let balconyX = hx + rand.range(-w / 6, w / 6);
      builders.concrete.setColor(0.88, 0.86, 0.82);
      builders.concrete.box(balconyX, 3.05, hz + d / 2 + 0.7, balconyW, 0.2, 1.4, {
        uvs: 0.5,
      });
      builders.trim.setColor(0.2, 0.22, 0.24);
      builders.trim.box(balconyX, 3.6, hz + d / 2 + 1.37, balconyW, 0.9, 0.05, {
        top: true,
      });
      builders.trim.box(balconyX - balconyW / 2 + 0.03, 3.6, hz + d / 2 + 0.7, 0.05, 0.9, 1.4);
      builders.trim.box(balconyX + balconyW / 2 - 0.03, 3.6, hz + d / 2 + 0.7, 0.05, 0.9, 1.4);
    }
    builders.trim.setColor(0.9, 0.9, 0.88);
    for (let acIndex = 0; acIndex < rand.int(1, 3); acIndex++) {
      let acSide = rand.sign();
      builders.trim.box(hx + acSide * (w / 2 + 0.17), rand.pick([0.6, (floors - 1) * 3.6 + 0.6]), hz + rand.range(-d / 3, d / 3), 0.32, 0.55, 0.8);
    }
    let fenceH = rand.range(0.75, 1.15);
    let fenceZ = plot.D / 2 - 0.2;
    let gateX = this._doorX + hx;
    let driveX = gateX > 0 ? -plot.W / 2 + 3.4 : plot.W / 2 - 3.4;
    let hasDrive = rand.chance(0.7);
    let fenceRuns = [];
    let gaps = [[gateX - 0.65, gateX + 0.65]];
    if (hasDrive) {
      gaps.push([driveX - 1.7, driveX + 1.7]);
    }
    gaps.sort((gapA, gapB) => gapA[0] - gapB[0]);
    let cursor = -plot.W / 2;
    for (let [gapStart, gapEnd] of gaps) {
      if (gapStart > cursor + 0.2) {
        fenceRuns.push([cursor, gapStart]);
      }
      cursor = Math.max(cursor, gapEnd);
    }
    if (plot.W / 2 > cursor + 0.2) {
      fenceRuns.push([cursor, plot.W / 2]);
    }
    let fenceGeo = rand.chance(0.6) ? builders.stone : builders.plaster;
    fenceGeo.setColor(fenceGeo === builders.stone ? new THREE.Color(0.95, 0.93, 0.88) : wallColor);
    for (let [runStart, runEnd] of fenceRuns) {
      fenceGeo.box((runStart + runEnd) / 2, fenceH / 2 - 0.3, fenceZ, runEnd - runStart, fenceH + 0.6, 0.32, {
        uvs: 0.5,
      });
      let rotCos = Math.cos(plot.rot);
      let rotSin = Math.sin(plot.rot);
      let runMidX = (runStart + runEnd) / 2;
      colliders.box(
        plot.x + runMidX * rotCos + fenceZ * rotSin,
        plot.z - runMidX * rotSin + fenceZ * rotCos,
        (runEnd - runStart) / 2,
        0.16,
        plot.rot,
        groundY - 1,
        groundY + fenceH,
        {
          tag: 'wall',
        },
      );
    }
    builders.trim.setColor(TRIM_COLORS.metal);
    builders.trim.box(gateX, fenceH / 2 + 0.1, fenceZ, 1.2, fenceH + 0.2, 0.05);
    builders.concrete.setColor(0.8, 0.78, 0.74);
    for (let side of [-1, 1]) {
      builders.concrete.box(side * (plot.W / 2 - 0.1), 0.45, 0, 0.18, 1.3, plot.D - 0.6, {
        uvs: 0.5,
      });
      let rotCos = Math.cos(plot.rot);
      let rotSin = Math.sin(plot.rot);
      let wallX = side * (plot.W / 2 - 0.1);
      colliders.box(plot.x + wallX * rotCos, plot.z - wallX * rotSin, 0.09, plot.D / 2 - 0.3, plot.rot, groundY - 1, groundY + 1.1, {
        tag: 'wall',
      });
    }
    let cos = Math.cos(plot.rot);
    let sin = Math.sin(plot.rot);
    let bodyWx = plot.x + hx * cos + hz * sin;
    let bodyWz = plot.z - hx * sin + hz * cos;
    colliders.box(bodyWx, bodyWz, w / 2, d / 2, plot.rot, groundY - 4, groundY + houseH + 4, {
      tag: 'house',
    });
    return {
      w: w,
      d: d,
      H: houseH,
      floors: floors,
      hx: hx,
      hz: hz,
      roofType: roofType,
      hasDrive: hasDrive,
      drive: {
        x: plot.x + driveX * cos + (plot.D / 2 - 2.6) * sin,
        z: plot.z - driveX * sin + (plot.D / 2 - 2.6) * cos,
      },
      back: {
        x: plot.x + (-plot.D / 2 + 2.2) * sin,
        z: plot.z + (-plot.D / 2 + 2.2) * cos,
      },
      door: {
        x: plot.x + (hx + this._doorX) * cos + (frontZ + 0.6) * sin,
        z: plot.z - (hx + this._doorX) * sin + (frontZ + 0.6) * cos,
      },
    };
  }
  hipRoof(cx, baseY, cz, w, d, rise, rand) {
    let roof = this.b.roof;
    roof.setColor(new THREE.Color(1, 1, 1).multiplyScalar(rand ? rand.range(0.82, 1) : 1));
    let x0 = cx - w / 2;
    let x1 = cx + w / 2;
    let z0 = cz - d / 2;
    let z1 = cz + d / 2;
    let eaveY = baseY - 0.15;
    let ridgeY = baseY - 0.15 + rise;
    let uvScale = 0.36;
    if (w >= d) {
      let ridgeLeft = [x0 + d / 2, ridgeY, cz];
      let ridgeRight = [x1 - d / 2, ridgeY, cz];
      let slopeLen = Math.hypot(d / 2, rise) * uvScale;
      roof.quad(
        [x0, eaveY, z1],
        [x1, eaveY, z1],
        ridgeRight,
        ridgeLeft,
        [x0 * uvScale, 0],
        [x1 * uvScale, 0],
        [ridgeRight[0] * uvScale, slopeLen],
        [ridgeLeft[0] * uvScale, slopeLen],
      );
      roof.quad(
        [x1, eaveY, z0],
        [x0, eaveY, z0],
        ridgeLeft,
        ridgeRight,
        [-x1 * uvScale, 0],
        [-x0 * uvScale, 0],
        [-ridgeLeft[0] * uvScale, slopeLen],
        [-ridgeRight[0] * uvScale, slopeLen],
      );
      let hipLen = Math.hypot(w / 2 - (ridgeRight[0] - cx), rise) * uvScale;
      roof.tri([x0, eaveY, z0], [x0, eaveY, z1], ridgeLeft, [z0 * uvScale, 0], [z1 * uvScale, 0], [cz * uvScale, hipLen]);
      roof.tri([x1, eaveY, z1], [x1, eaveY, z0], ridgeRight, [-z1 * uvScale, 0], [-z0 * uvScale, 0], [-cz * uvScale, hipLen]);
    } else {
      let ridgeBack = [cx, ridgeY, z0 + w / 2];
      let ridgeFront = [cx, ridgeY, z1 - w / 2];
      let slopeLen = Math.hypot(w / 2, rise) * uvScale;
      roof.quad(
        [x1, eaveY, z1],
        [x1, eaveY, z0],
        ridgeBack,
        ridgeFront,
        [-z1 * uvScale, 0],
        [-z0 * uvScale, 0],
        [-ridgeBack[2] * uvScale, slopeLen],
        [-ridgeFront[2] * uvScale, slopeLen],
      );
      roof.quad(
        [x0, eaveY, z0],
        [x0, eaveY, z1],
        ridgeFront,
        ridgeBack,
        [z0 * uvScale, 0],
        [z1 * uvScale, 0],
        [ridgeFront[2] * uvScale, slopeLen],
        [ridgeBack[2] * uvScale, slopeLen],
      );
      roof.tri([x0, eaveY, z1], [x1, eaveY, z1], ridgeFront, [x0 * uvScale, 0], [x1 * uvScale, 0], [cx * uvScale, slopeLen]);
      roof.tri([x1, eaveY, z0], [x0, eaveY, z0], ridgeBack, [-x1 * uvScale, 0], [-x0 * uvScale, 0], [-cx * uvScale, slopeLen]);
    }
    let soffit = this.b.concrete;
    soffit.setColor(0.7, 0.68, 0.64);
    soffit.quad([x0, eaveY, z0], [x1, eaveY, z0], [x1, eaveY, z1], [x0, eaveY, z1]);
  }
  gableRoof(cx, baseY, cz, w, d, rise, wallColor, isStone) {
    let roof = this.b.roof;
    roof.setColor(1, 1, 1);
    let x0 = cx - w / 2;
    let x1 = cx + w / 2;
    let z0 = cz - d / 2;
    let z1 = cz + d / 2;
    let eaveY = baseY - 0.15;
    let ridgeY = eaveY + rise;
    let uvScale = 0.36;
    let slopeLen = Math.hypot(d / 2, rise) * uvScale;
    roof.quad(
      [x0, eaveY, z1],
      [x1, eaveY, z1],
      [x1, ridgeY, cz],
      [x0, ridgeY, cz],
      [x0 * uvScale, 0],
      [x1 * uvScale, 0],
      [x1 * uvScale, slopeLen],
      [x0 * uvScale, slopeLen],
    );
    roof.quad(
      [x1, eaveY, z0],
      [x0, eaveY, z0],
      [x0, ridgeY, cz],
      [x1, ridgeY, cz],
      [-x1 * uvScale, 0],
      [-x0 * uvScale, 0],
      [-x0 * uvScale, slopeLen],
      [-x1 * uvScale, slopeLen],
    );
    let gableGeo = isStone ? this.b.stone : this.b.plaster;
    gableGeo.setColor(isStone ? new THREE.Color(1, 1, 1) : wallColor);
    let gableX0 = x0 + 0.55;
    let gableX1 = x1 - 0.55;
    gableGeo.tri(
      [gableX0, eaveY, z0 + 0.55],
      [gableX0, eaveY, z1 - 0.55],
      [gableX0, ridgeY - 0.3, cz],
      [z0 * 0.5, eaveY * 0.5],
      [z1 * 0.5, eaveY * 0.5],
      [cz * 0.5, ridgeY * 0.5],
    );
    gableGeo.tri(
      [gableX1, eaveY, z1 - 0.55],
      [gableX1, eaveY, z0 + 0.55],
      [gableX1, ridgeY - 0.3, cz],
      [-z1 * 0.5, eaveY * 0.5],
      [-z0 * 0.5, eaveY * 0.5],
      [-cz * 0.5, ridgeY * 0.5],
    );
    let soffit = this.b.concrete;
    soffit.setColor(0.7, 0.68, 0.64);
    soffit.quad([x0, eaveY, z0], [x1, eaveY, z0], [x1, eaveY, z1], [x0, eaveY, z1]);
  }
  solarHeater(x, y, z, rand, onPitchedRoof = false) {
    let trim = this.b.trim;
    let baseY = y + (onPitchedRoof ? 0.1 : 0);
    trim.setColor(0.12, 0.14, 0.2);
    trim.boxR(x, baseY + 0.75, z + 0.35, 2, 0.08, 1.3, 0);
    trim.setColor(0.16, 0.2, 0.3);
    trim.quad([x - 1, baseY + 0.25, z + 1], [x + 1, baseY + 0.25, z + 1], [x + 1, baseY + 1.25, z - 0.2], [x - 1, baseY + 1.25, z - 0.2]);
    trim.setColor(0.86, 0.86, 0.84);
    trim.cylinderX(x, baseY + 1.45, z - 0.55, 0.32, 1.9, 10);
    trim.setColor(0.5, 0.52, 0.54);
    trim.box(x - 0.85, baseY + 0.6, z - 0.4, 0.06, 1.2, 0.06);
    trim.box(x + 0.85, baseY + 0.6, z - 0.4, 0.06, 1.2, 0.06);
  }
  meshes() {
    let mats = this.mats;
    return {
      meshes: [
        this.b.plaster.mesh(mats.plaster, {
          name: 'houses-plaster',
        }),
        this.b.stone.mesh(mats.stone, {
          name: 'houses-stone',
        }),
        this.b.roof.mesh(mats.roof, {
          name: 'houses-roof',
        }),
        this.b.concrete.mesh(mats.concrete, {
          name: 'houses-concrete',
        }),
        this.b.trim.mesh(mats.trim, {
          name: 'houses-trim',
        }),
        this.b.window.mesh(mats.window, {
          name: 'houses-windows',
          cast: false,
        }),
      ],
      bulbs: this.b.bulb.mesh(mats.bulb, {
        name: 'porch-bulbs',
        cast: false,
        receive: false,
      }),
    };
  }
}
