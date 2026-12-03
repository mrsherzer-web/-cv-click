import * as THREE from 'three';
import { rng } from '../core/utils.js';
import { PLACES } from './Layout.js';
import { BuildCtx } from './BuildCtx.js';
import { Fireball, Debris } from './Fire.js';
const W = 14;
const D = 11;
const FH = 3;
export class YiftachHouse {
  constructor(ctx, castTextures) {
    this.ctx = ctx;
    let place = PLACES.yiftach;
    this.rot = Math.atan2(place.face[0], place.face[1]);
    this.x = place.x;
    this.z = place.z;
    this.y = ctx.hm.smoothAt(place.x, place.z) + 0.15;
    this.frame = { x: this.x, z: this.z, rot: this.rot, y: this.y };
    this.spots = {};
    this.interactables = [];
    this.stringLights = [];
    this.castTextures = castTextures;
    this.build('past');
    this.build('present');
    this.party();
    this.fridge(castTextures);
    this.wallPhotos(castTextures);
    this.explosion();
  }
  L(lx, lz) {
    return BuildCtx.local(this.x, this.z, this.rot, lx, lz);
  }
  W3(lx, ly, lz) {
    let [wx, wz] = this.L(lx, lz);
    return new THREE.Vector3(wx, this.y + ly, wz);
  }
  set(era, layerNames) {
    for (let layerName of layerNames) {
      this.ctx.g(layerName, era).setTransform(this.x, this.y, this.z, this.rot);
    }
  }
  col(lx, lz, sizeX, sizeZ, y0, y1, era, opts = {}) {
    return this.ctx.boxLocal(this.frame, lx, lz, sizeX, sizeZ, y0, y1, { era: era, ...opts });
  }
  wall(era, layerName, axis, fixedCoord, start, end, height, openings = [], { collide = true, jag = 0, R: rand = null } = {}) {
    let geo = this.ctx.g(layerName, era);
    let thickness = 0.22;
    let sortedOpenings = openings.slice().sort((first, second) => first.a0 - second.a0);
    let panels = [];
    let cursor = start;
    for (let opening of sortedOpenings) {
      if (opening.a0 > cursor) {
        panels.push([cursor, opening.a0, 0, height]);
      }
      if (opening.y0 > 0) {
        panels.push([opening.a0, opening.a1, 0, opening.y0]);
      }
      if (opening.y1 < height) {
        panels.push([opening.a0, opening.a1, opening.y1, height]);
      }
      cursor = Math.max(cursor, opening.a1);
    }
    if (cursor < end) {
      panels.push([cursor, end, 0, height]);
    }
    for (let [panelStart, panelEnd, panelY0, panelY1] of panels) {
      let topY = panelY1;
      if (jag && rand && panelY1 >= height - 0.01) {
        let chunkCount = Math.max(1, Math.round((panelEnd - panelStart) / 0.9));
        for (let chunk = 0; chunk < chunkCount; chunk++) {
          let chunkStart = panelStart + ((panelEnd - panelStart) * chunk) / chunkCount;
          let chunkEnd = panelStart + ((panelEnd - panelStart) * (chunk + 1)) / chunkCount;
          let chunkTop = Math.max(panelY0 + 0.2, height - rand() * jag);
          this._wallBox(geo, axis, fixedCoord, chunkStart, chunkEnd, panelY0, chunkTop, thickness);
        }
      } else {
        this._wallBox(geo, axis, fixedCoord, panelStart, panelEnd, panelY0, topY, thickness);
      }
      if (collide && panelY0 < 0.5) {
        let panelMid = (panelStart + panelEnd) / 2;
        let panelLength = panelEnd - panelStart;
        if (axis === 'x') {
          this.col(panelMid, fixedCoord, panelLength, thickness, -1, Math.max(panelY1, 1.2), era, { tag: 'wall' });
        } else {
          this.col(fixedCoord, panelMid, thickness, panelLength, -1, Math.max(panelY1, 1.2), era, { tag: 'wall' });
        }
      }
    }
  }
  _wallBox(geo, axis, fixedCoord, start, end, y0, y1, thickness) {
    if (!(end - start < 0.01) && !(y1 - y0 < 0.01)) {
      if (axis === 'x') {
        geo.box((start + end) / 2, (y0 + y1) / 2, fixedCoord, end - start, y1 - y0, thickness, { uvs: 0.5 });
      } else {
        geo.box(fixedCoord, (y0 + y1) / 2, (start + end) / 2, thickness, y1 - y0, end - start, { uvs: 0.5 });
      }
    }
  }
  build(era) {
    let ctx = this.ctx;
    let burnt = era === 'present';
    let rand = rng(burnt ? 99 : 98);
    let wallLayer = burnt ? 'charred' : 'plaster';
    this.set(era, ['plaster', 'charred', 'stone', 'concrete', 'roof', 'wood', 'trim', 'plain', 'window', 'bulb', 'dark']);
    let layer = (name) => ctx.g(name, era);
    this.col(0, 0, 13.7, 10.7, -2, 0.06, era, { tag: 'floor', seeThrough: true });
    layer('stone').setColor(0.82, 0.78, 0.7);
    layer('stone').box(0, -1.4, 0, 14.3, 3, 11.3, { top: false });
    layer(burnt ? 'charred' : 'wood').setColor(burnt ? 0.5 : 0.95, burnt ? 0.48 : 0.9, burnt ? 0.46 : 0.85);
    layer(burnt ? 'charred' : 'wood').box(0, 0.03, 0, 13.8, 0.06, 10.8, { uvs: 0.7 });
    let plasterColor = [0.96, 0.93, 0.86];
    layer(wallLayer).setColor(...(burnt ? [0.9, 0.9, 0.9] : plasterColor));
    let jag = burnt ? 1.3 : 0;
    let frontOpenings = [
      { a0: 1.5, a1: 2.5, y0: 0, y1: 2.2 },
      { a0: -4.7, a1: -3.3, y0: 0.9, y1: 2.3 },
      { a0: 4.4, a1: 5.6, y0: 1, y1: 2.2 },
    ];
    let backOpenings = burnt
      ? [
          { a0: -5.6, a1: -0.6, y0: 0, y1: 2.6 },
          { a0: 3.9, a1: 5.1, y0: 1, y1: 2.2 },
        ]
      : [
          { a0: -4.6, a1: -1.4, y0: 0, y1: 2.35 },
          { a0: 3.9, a1: 5.1, y0: 1, y1: 2.2 },
        ];
    this.wall(era, wallLayer, 'x', D / 2, -7, W / 2, FH, frontOpenings, { jag: jag, R: rand });
    this.wall(era, wallLayer, 'x', -11 / 2, -7, W / 2, FH, backOpenings, { jag: jag, R: rand });
    this.wall(era, wallLayer, 'z', -7, -11 / 2, D / 2, FH, [{ a0: -2.7, a1: -1.3, y0: 0.9, y1: 2.3 }], { jag: jag, R: rand });
    this.wall(era, wallLayer, 'z', W / 2, -11 / 2, D / 2, FH, [{ a0: -3.2, a1: -1.8, y0: 1, y1: 2.2 }], { jag: jag, R: rand });
    if (burnt) {
      let charred = layer('charred');
      charred.setColor(0.85, 0.85, 0.85);
      charred.box(-6.89, 3.9, 1.5, 0.22, 1.8 + rand() * 0.6, 6, { uvs: 0.5 });
      charred.box(W / 2 - 0.11, 3.6, -1, 0.22, 1.2, 7, { uvs: 0.5 });
      charred.box(2, 3.4, D / 2 - 0.11, 7, 0.8, 0.22, { uvs: 0.5 });
      charred.quad([-6.8, 0.25, -4.8], [-1.6, 0.4, -4.4], [-1.2, 2.8, 0.6], [-6.6, 2.9, 0.8]);
      charred.quad([-1.6, 0.25, -4.4], [-6.8, 0.1, -4.8], [-6.6, 2.7, 0.8], [-1.2, 2.6, 0.6]);
      charred.box(3.2, 3.05, 1.5, 7.5, 0.22, 7.5, { uvs: 0.5 });
      this.col(3.2, 1.5, 7.5, 7.5, 2.94, 3.2, era, { noStand: false });
      for (let beam = 0; beam < 7; beam++) {
        let beamX = -6 + beam * 2;
        if (rand() < 0.35) {
          charred.boxR(beamX, 1.4 + rand() * 1.2, rand.range(-3, 3), 0.22, 0.22, 7.5, rand.range(-0.4, 0.4), {});
        } else {
          charred.box(beamX, 5.7 - rand() * 1.5, 0, 0.22, 0.24, D - rand() * 3, {});
        }
      }
      charred.boxR(-2, 0.9, -1, 0.25, 0.25, 6.5, 0.7);
      charred.boxR(1.5, 0.5, 2.5, 0.22, 0.22, 5, -0.3);
      charred.box(-4, 0.25, -4.3, 3.2, 0.5, 0.8);
      charred.box(-5.9, 0.2, -2.8, 0.8, 0.4, 2.2);
      charred.boxR(-3.2, 0.12, -2.2, 1.6, 0.06, 0.9, 0.3);
      charred.box(6.45, 0.4, -2, 0.9, 0.8, 6);
      charred.box(4.4, 0.4, -4.95, 3.2, 0.8, 0.9);
      this.col(6.45, -2, 0.9, 6, -1, 0.85, era);
      this.col(-4, -3.2, 5.6, 3.2, -1, 1.6, era, { noStand: true, tag: 'slab' });
      this.col(4.4, -4.95, 3.2, 0.9, -1, 0.85, era);
      this.col(-4, -4.3, 3.2, 0.8, -1, 0.5, era);
      this.col(-2, -1, 0.5, 6.5, -1, 1.2, era, { yaw: 0.7, noStand: true });
      for (let i = 0; i < 26; i++) {
        let rubbleX = rand.range(-6.5, 6.5);
        let rubbleZ = rand.range(-5, 5);
        charred.setColor(0.7 + rand() * 0.3, 0.7, 0.7);
        charred.boxR(rubbleX, 0.1, rubbleZ, rand.range(0.3, 1.2), rand.range(0.08, 0.35), rand.range(0.3, 1.2), rand() * 3, {});
      }
      for (let step = 0; step < 5; step++) {
        charred.box(-6.3, 0.15 + step * 0.29, 4.8 - step * 0.32, 1.1, 0.07, 0.32);
      }
      this.col(-6.3, 4.1, 1.2, 1.7, -1, 1.4, era, { noStand: true });
      layer('plain').setColor(0.16, 0.155, 0.15);
      layer('plain').box(0, 0.075, 0, 13.5, 0.02, 10.5);
      this.smoulder = [
        [-4, 0.4, -4],
        [-2, 1, -1],
        [5, 0.6, -2],
        [-6, 0.4, 2],
        [1, 0.3, 3],
        [-1.5, 3.2, -4.5],
      ].map((localPos) => this.W3(...localPos));
      ctx.emitter(...this.W3(-3, 1, -2).toArray(), 16738858, 0.85, 12, { past: 0, present: 1 }, { flicker: 1, tag: 'yiftach-embers' });
      ctx.emitter(...this.W3(3.5, 0.6, -0.5).toArray(), 16742960, 0.45, 8, { past: 0, present: 1 }, { flicker: 1, tag: 'yiftach-embers2' });
    } else {
      let plaster = layer('plaster');
      plaster.setColor(...plasterColor);
      plaster.box(0, 3.1, 0, W, 0.2, D);
      plaster.box(0, 4.7, D / 2 - 0.11, W, 3, 0.22, { uvs: 0.5 });
      plaster.box(0, 4.7, -5.39, W, 3, 0.22, { uvs: 0.5 });
      plaster.box(-6.89, 4.7, 0, 0.22, 3, 10.56, { uvs: 0.5 });
      plaster.box(W / 2 - 0.11, 4.7, 0, 0.22, 3, 10.56, { uvs: 0.5 });
      let upperWindows = layer('window');
      let uvOpenShutter = [
        [0.01, 0.01],
        [0.49, 0.01],
        [0.49, 0.49],
        [0.01, 0.49],
      ];
      let uvClosedShutter = [
        [0.01, 0.51],
        [0.49, 0.51],
        [0.49, 0.99],
        [0.01, 0.99],
      ];
      for (let [winX, lit] of [
        [-4.5, 1],
        [-0.5, 0],
        [3.8, 1],
      ]) {
        upperWindows.setExtra(0, lit);
        upperWindows.quad(
          [winX - 0.7, 4.2, 5.53],
          [winX + 0.7, 4.2, 5.53],
          [winX + 0.7, 5.6, 5.53],
          [winX - 0.7, 5.6, 5.53],
          ...(lit ? uvOpenShutter : uvClosedShutter),
        );
        upperWindows.quad(
          [winX + 0.7, 4.2, -11 / 2 - 0.03],
          [winX - 0.7, 4.2, -11 / 2 - 0.03],
          [winX - 0.7, 5.6, -11 / 2 - 0.03],
          [winX + 0.7, 5.6, -11 / 2 - 0.03],
          ...uvOpenShutter,
        );
      }
      let roof = layer('roof');
      roof.setColor(1, 1, 1);
      let roofW = 15.1;
      let roofD = 12.1;
      let eaveY = 6.25;
      let roofX0 = -15.1 / 2;
      let roofX1 = roofW / 2;
      let roofZ0 = -12.1 / 2;
      let roofZ1 = roofD / 2;
      let ridgeStart = [-1.5, 9.85, 0];
      let ridgeEnd = [roofX1 - roofD / 2, 9.85, 0];
      roof.quad(
        [roofX0, eaveY, roofZ1],
        [roofX1, eaveY, roofZ1],
        ridgeEnd,
        ridgeStart,
        [0, 0],
        [roofW * 0.36, 0],
        [(roofW - roofD / 2) * 0.36, 2.2],
        [roofD * 0.18, 2.2],
      );
      roof.quad(
        [roofX1, eaveY, roofZ0],
        [roofX0, eaveY, roofZ0],
        ridgeStart,
        ridgeEnd,
        [0, 0],
        [roofW * 0.36, 0],
        [(roofW - roofD / 2) * 0.36, 2.2],
        [roofD * 0.18, 2.2],
      );
      roof.tri([roofX0, eaveY, roofZ0], [roofX0, eaveY, roofZ1], ridgeStart, [0, 0], [roofD * 0.36, 0], [roofD * 0.18, 2.2]);
      roof.tri([roofX1, eaveY, roofZ1], [roofX1, eaveY, roofZ0], ridgeEnd, [0, 0], [roofD * 0.36, 0], [roofD * 0.18, 2.2]);
      layer('concrete').setColor(0.7, 0.68, 0.64);
      layer('concrete').quad([roofX0, eaveY, roofZ0], [roofX1, eaveY, roofZ0], [roofX1, eaveY, roofZ1], [roofX0, eaveY, roofZ1]);
      this.col(0, 0, W, D, 3.1, 10, era, { tag: 'upper' });
      layer('plaster').quad(
        [-7, 2.99, -11 / 2],
        [W / 2, 2.99, -11 / 2],
        [W / 2, 2.99, D / 2],
        [-7, 2.99, D / 2],
        [-14 / 4, -11 / 4],
        [W / 4, -11 / 4],
        [W / 4, D / 4],
        [-14 / 4, D / 4],
      );
      let groundWindows = layer('window');
      groundWindows.setExtra(0, 1);
      groundWindows.quad(
        [-4.7, 0.9, 5.62],
        [-3.3, 0.9, 5.62],
        [-3.3, 2.3, 5.62],
        [-4.7, 2.3, 5.62],
        [0.51, 0.01],
        [0.99, 0.01],
        [0.99, 0.49],
        [0.51, 0.49],
      );
      groundWindows.quad([5.6, 1, 5.62], [4.4, 1, 5.62], [4.4, 2.2, 5.62], [5.6, 2.2, 5.62], [0.51, 0.01], [0.99, 0.01], [0.99, 0.49], [0.51, 0.49]);
      let wood = layer('wood');
      let trim = layer('trim');
      let plain = layer('plain');
      plain.setColor(0.32, 0.36, 0.42);
      plain.box(-4, 0.35, -4.4, 3.6, 0.7, 0.9);
      plain.box(-5.9, 0.35, -2.8, 0.9, 0.7, 2.6);
      plain.setColor(0.36, 0.4, 0.46);
      plain.box(-4, 0.85, -4.85, 3.6, 0.6, 0.2);
      this.col(-4, -4.4, 3.6, 0.9, -1, 0.7, era);
      this.col(-5.9, -2.8, 0.9, 2.6, -1, 0.7, era);
      wood.setColor(0.6, 0.45, 0.3);
      wood.box(-3.2, 0.4, -2.2, 1.6, 0.06, 0.9);
      for (let dx of [-0.7, 0.7]) {
        for (let dz of [-0.38, 0.38]) {
          wood.box(-3.2 + dx, 0.2, -2.2 + dz, 0.05, 0.4, 0.05);
        }
      }
      this.col(-3.2, -2.2, 1.6, 0.9, -1, 0.45, era, { noStand: true });
      trim.setColor(0.05, 0.05, 0.06);
      trim.box(-1.3, 1.4, -0.5, 0.06, 0.75, 1.3);
      wood.setColor(0.4, 0.3, 0.22);
      wood.box(-1.2, 0.35, -0.5, 0.45, 0.7, 1.8);
      this.col(-1.2, -0.5, 0.45, 1.8, -1, 1.8, era);
      plain.setColor(0.55, 0.2, 0.18);
      plain.box(-3.4, 0.07, -2.4, 3.2, 0.02, 2.4);
      plain.setColor(0.9, 0.88, 0.84);
      plain.box(6.45, 0.45, -2, 0.9, 0.9, 6);
      plain.box(4.4, 0.45, -4.95, 3.2, 0.9, 0.9);
      trim.setColor(0.25, 0.25, 0.26);
      trim.box(6.45, 0.92, -2, 0.95, 0.05, 6.05);
      trim.box(4.4, 0.92, -4.95, 3.25, 0.05, 0.95);
      this.col(6.45, -2, 0.9, 6, -1, 0.95, era);
      this.col(4.4, -4.95, 3.2, 0.9, -1, 0.95, era);
      wood.setColor(0.7, 0.55, 0.38);
      wood.box(3, 0.76, -1.4, 1.8, 0.06, 1);
      for (let dx of [-0.8, 0.8]) {
        for (let dz of [-0.42, 0.42]) {
          wood.box(3 + dx, 0.38, -1.4 + dz, 0.06, 0.76, 0.06);
        }
      }
      this.col(3, -1.4, 1.8, 1, -1, 0.8, era, { noStand: true });
      wood.setColor(0.62, 0.48, 0.34);
      for (let step = 0; step < 10; step++) {
        wood.box(-6.3, 0.15 + step * 0.29, 4.8 - step * 0.32, 1.1, 0.06, 0.32);
      }
      this.col(-6.3, 3.3, 1.2, 3.4, -1, 2.9, era, { noStand: true });
      let bulb = layer('bulb');
      bulb.setColor(3.2, 2.7, 1.9);
      bulb.box(-3.2, 2.85, -2.2, 0.5, 0.06, 0.5, { top: false, bottom: true, front: false, back: false, left: false, right: false });
      bulb.box(4, 2.85, -2, 0.5, 0.06, 0.5, { top: false, bottom: true, front: false, back: false, left: false, right: false });
      let livingLightPos = this.W3(-3.2, 2.6, -2.2);
      let kitchenLightPos = this.W3(4, 2.6, -2);
      ctx.emitter(livingLightPos.x, livingLightPos.y, livingLightPos.z, 16767142, 0.7, 10, { past: 1, present: 0 }, { tag: 'yiftach-living' });
      ctx.emitter(kitchenLightPos.x, kitchenLightPos.y, kitchenLightPos.z, 16773336, 0.6, 9, { past: 1, present: 0 }, { tag: 'yiftach-kitchen' });
      trim.setColor(0.24, 0.17, 0.12);
      trim.boxR(1.55, 1.1, D / 2 - 0.45, 0.06, 2.2, 0.95, 0);
    }
    this.decor(era);
    let deckY = 0.45;
    let deck = layer(burnt ? 'charred' : 'wood');
    deck.setColor(burnt ? 0.8 : 0.85, burnt ? 0.8 : 0.72, burnt ? 0.8 : 0.58);
    if (burnt) {
      for (let plank = 0; plank < 9; plank++) {
        if (plank !== 3 && plank !== 6) {
          deck.box(-8 + plank * 2 + 1, 0.39, -8.3, 1.9, 0.1, 5.6, { uvs: 0.6 });
        }
      }
    } else {
      deck.box(0, 0.39, -8.3, 16, 0.12, 5.6, { uvs: 0.6 });
    }
    layer('stone').setColor(0.75, 0.72, 0.66);
    layer('stone').box(0, deckY / 2 - 0.4, -8.3, 16, 1.25, 5.4, { top: false });
    this.col(0, -8.3, 16, 5.6, -1, deckY, era, { tag: 'deck' });
    for (let step = 0; step < 2; step++) {
      deck.box(5, 0.27 - step * 0.15, -11.35 - step * 0.35, 2.4, 0.08, 0.35);
      this.col(5, -11.35 - step * 0.35, 2.4, 0.36, -1, 0.31 - step * 0.15, era, { tag: 'step', seeThrough: true });
    }
    let deckTrim = layer('trim');
    deckTrim.setColor(0.2, 0.2, 0.2);
    for (let sideX of [-8, 8]) {
      deckTrim.box(sideX, 0.95, -8.3, 0.05, 1, 5.6);
      this.col(sideX, -8.3, 0.1, 5.6, -0.55, 1.45, era, { noStand: true, seeThrough: true });
    }
    deckTrim.setColor(0.35, 0.28, 0.2);
    for (let [postX, postZ] of [
      [-7.6, -10.9],
      [7.6, -10.9],
      [-2.6, -10.9],
    ]) {
      deckTrim.box(postX, 1.8499999999999999, postZ, 0.12, 2.8, 0.12);
    }
    this.col(-7.6, -10.9, 0.15, 0.15, -0.55, 3.25, era);
    this.col(7.6, -10.9, 0.15, 0.15, -0.55, 3.25, era);
    this.col(-2.6, -10.9, 0.15, 0.15, -0.55, 3.25, era);
    if (burnt) {
      let charred = layer('charred');
      charred.boxR(-6.9, 1.45, -10.75, 0.06, 1, 0.5, 0.2, {});
      charred.boxR(-3.1, 1.55, -10.75, 0.06, 0.8, 0.4, -0.3, {});
    } else {
      let awning = layer('plain');
      for (let slat = 0; slat < 10; slat++) {
        let t = slat / 9;
        let sag = Math.sin(t * Math.PI) * 0.75;
        awning.setColor(slat % 2 ? 0.75 : 0.55, slat % 2 ? 0.62 : 0.4, slat % 2 ? 0.5 : 0.35);
        awning.box(-7.4 + t * 4.6, 1.95 - sag, -10.6, 0.48, 0.03, 0.9);
      }
    }
    layer('stone').setColor(0.9, 0.86, 0.78);
    layer('stone').box(0, 0.35, -16.5, 22, 0.9, 0.5, { uvs: 0.5 });
    this.col(0, -16.5, 22, 0.5, -1, 0.75, era);
    layer('stone').box(-5.5, 0.45, 11, 9, 1, 0.35, { uvs: 0.5 });
    layer('stone').box(7.2, 0.45, 11, 5.6, 1, 0.35, { uvs: 0.5 });
    this.col(-5.5, 11, 9, 0.35, -1, 0.9, era);
    this.col(7.2, 11, 5.6, 0.35, -1, 0.9, era);
    layer('stone').setColor(0.85, 0.82, 0.76);
    layer('stone').box(2, 0.04, 8.3, 1.4, 0.08, 5.4, { uvs: 0.5 });
  }
  party() {
    let ctx = this.ctx;
    let deckY = 0.45;
    this.set('past', ['plain', 'trim', 'wood', 'bulb']);
    let plain = ctx.g('plain', 'past');
    let trim = ctx.g('trim', 'past');
    let wood = ctx.g('wood', 'past');
    let bulb = ctx.g('bulb', 'past');
    wood.setColor(0.72, 0.52, 0.32);
    wood.box(4.6, 1.4, -7.9, 3, 0.08, 0.8, { uvs: 0.6 });
    wood.box(4.6, 0.95, -7.55, 3, 0.9, 0.06, { uvs: 0.6 });
    for (let dx of [-1.4, 1.4]) {
      wood.box(4.6 + dx, 0.9199999999999999, -7.9, 0.08, 0.94, 0.7);
    }
    this.col(4.6, -7.9, 3, 0.8, -0.55, 1.45, 'past', { noStand: true });
    plain.setColor(0.95, 0.96, 0.97);
    for (let [stackX, cupCount] of [
      [3.5, 9],
      [3.75, 7],
      [3.6, 8],
    ]) {
      for (let cup = 0; cup < cupCount; cup++) {
        plain.cylinder(
          stackX + (cup % 2) * 0.002,
          1.45 + cup * 0.035,
          -8.05 + (cupCount === 7 ? 0.14 : cupCount === 8 ? -0.12 : 0),
          0.05 + cup * 0.0005,
          0.12,
          8,
          { top: cup === cupCount - 1 },
        );
      }
    }
    let bottleColors = [
      [0.1, 0.35, 0.12],
      [0.45, 0.25, 0.08],
      [0.85, 0.85, 0.9],
      [0.1, 0.1, 0.12],
    ];
    for (let i = 0; i < 6; i++) {
      plain.setColor(...bottleColors[i % 4]);
      plain.cylinder(4.3 + i * 0.28, 1.45, -7.95, 0.045, 0.32, 6, { top: true });
    }
    plain.setColor(0.75, 0.12, 0.1);
    plain.box(6.4, 0.7, -7.6, 0.7, 0.5, 0.45);
    trim.setColor(0.06, 0.06, 0.07);
    trim.box(-7.2, 1.05, -6.2, 0.55, 1.2, 0.5);
    this.col(-7.2, -6.2, 0.55, 0.5, -0.55, 1.65, 'past');
    this.spots.speaker = this.W3(-7.2, 1.45, -6.2);
    plain.setColor(0.12, 0.12, 0.12);
    plain.box(6.2, 0.9, -10.1, 0.6, 0.08, 0.6);
    plain.box(6.2, 1.25, -10.38, 0.6, 0.7, 0.06);
    for (let dx of [-0.25, 0.25]) {
      for (let dz of [-0.25, 0.25]) {
        plain.box(6.2 + dx, 0.67, -10.1 + dz, 0.04, 0.45, 0.04);
      }
    }
    wood.setColor(0.7, 0.55, 0.38);
    wood.box(7.2, 1.15, -9.4, 0.7, 0.05, 0.7);
    wood.box(7.2, 0.8, -9.4, 0.06, 0.7, 0.06);
    plain.setColor(0.8, 0.82, 0.85);
    plain.box(7.1, 1.19, -9.5, 0.5, 0.02, 0.4);
    plain.setColor(0.1, 0.1, 0.1);
    plain.box(7.35, 1.21, -9.3, 0.06, 0.05, 0.18);
    this.col(6.2, -10.1, 0.65, 0.65, -0.55, 0.95, 'past', { noStand: true });
    this.col(7.2, -9.4, 0.7, 0.7, -0.55, 1.17, 'past', { noStand: true });
    bulb.setColor(5, 0.25, 0.3);
    bulb.box(7.6, 2.85, -10.9, 0.18, 0.18, 0.18);
    let redLightPos = this.W3(7.4, 2.75, -10.6);
    ctx.emitter(redLightPos.x, redLightPos.y, redLightPos.z, 16719920, 0.6, 7, { past: 1, present: 0 }, { tag: 'barber-red' });
    this.spots.barberChair = this.W3(6.2, deckY, -10.1);
    this.spots.sparkPlug = this.W3(7, 1.21, -9.55);
    plain.setColor(0.95, 0.95, 0.93);
    let rand = rng(12);
    for (let i = 0; i < 7; i++) {
      let chairX = rand.range(-8, 8);
      let chairZ = rand.range(-15.5, -12.2);
      let yaw = rand() * 6;
      let seat = [chairX, chairZ];
      plain.boxR(seat[0], 0.45, seat[1], 0.5, 0.05, 0.5, yaw, {});
      plain.boxR(seat[0] - Math.sin(yaw) * 0.24, 0.78, seat[1] - Math.cos(yaw) * 0.24, 0.5, 0.6, 0.04, yaw, {});
    }
    let bulbColors = [
      [1.6, 0.85, 0.25],
      [1.5, 0.15, 0.3],
      [0.7, 0.25, 1.6],
      [1.4, 1, 0.35],
    ];
    let anchors = [
      [-7.6, -10.9, 2.9],
      [-6.5, -5.6, 2.8],
      [-2.6, -10.9, 2.9],
      [0, -5.6, 2.8],
      [2.6, -10.9, 2.6],
      [5, -5.6, 2.8],
      [7.6, -10.9, 2.9],
    ];
    for (let span = 0; span < anchors.length - 1; span++) {
      let from = anchors[span];
      let to = anchors[span + 1];
      for (let k = 0; k <= 8; k++) {
        let t = k / 8;
        let bulbX = from[0] + (to[0] - from[0]) * t;
        let bulbZ = from[1] + (to[1] - from[1]) * t;
        let bulbY = deckY + from[2] + (to[2] - from[2]) * t - Math.sin(t * Math.PI) * 0.45;
        let color = bulbColors[(span * 9 + k) % bulbColors.length];
        bulb.setColor(...color);
        bulb.box(bulbX, bulbY, bulbZ, 0.045, 0.06, 0.045);
        trim.setColor(0.1, 0.1, 0.1);
        if (k < 8) {
          let nextX = from[0] + (to[0] - from[0]) * ((k + 1) / 8);
          let nextZ = from[1] + (to[1] - from[1]) * ((k + 1) / 8);
          let nextY = deckY + from[2] + (to[2] - from[2]) * ((k + 1) / 8) - Math.sin(((k + 1) / 8) * Math.PI) * 0.45;
          let midX = (bulbX + nextX) / 2;
          let midZ = (bulbZ + nextZ) / 2;
          let midY = (bulbY + nextY) / 2 + 0.05;
          trim.boxR(
            midX,
            midY,
            midZ,
            0.01,
            0.01,
            Math.hypot(nextX - bulbX, nextZ - bulbZ, nextY - bulbY),
            Math.atan2(nextX - bulbX, nextZ - bulbZ),
            {},
          );
        }
      }
      let lightPos = this.W3((from[0] + to[0]) / 2, 2.75, (from[1] + to[1]) / 2);
      if (span % 2 == 0) {
        ctx.emitter(
          lightPos.x,
          lightPos.y,
          lightPos.z,
          span % 4 == 0 ? 16757626 : 13802239,
          0.5,
          8,
          { past: 1, present: 0 },
          { tag: 'string-lights' },
        );
      }
    }
    this.spots.yoavBar = this.W3(4.6, deckY, -7);
    this.spots.dolevDance = this.W3(0.5, deckY, -9.6);
    this.spots.omerBarber = this.W3(5.4, deckY, -10.5);
    this.spots.galEnter = this.W3(2, 0, 13.5);
    this.spots.gate = this.W3(2, 0, 11.5);
    this.spots.coffeeTable = this.W3(-3.2, 0.45, -2.2);
    this.spots.livingRoom = this.W3(-3, 0.06, -0.8);
    this.spots.frontDoor = this.W3(2, 0.06, 6.6);
    this.spots.deckCenter = this.W3(-0.5, deckY, -8);
    this.spots.wakeUp = this.W3(1.2, 0.06, -3);
    this.spots.yardView = this.W3(-1, 0, -14.5);
  }
  decor(era) {
    let ctx = this.ctx;
    let burnt = era === 'present';
    let layer = (name) => ctx.g(name, era);
    let rand = rng(burnt ? 314 : 313);
    this.set(era, ['trim', 'plain', 'wood', 'bulb', 'charred']);
    let trim = layer('trim');
    let plain = layer('plain');
    let wood = layer('wood');
    let bulb = layer('bulb');
    let charred = layer('charred');
    let disc = (geo, cx, cy, z, radius, segments = 18) => {
      for (let i = 0; i < segments; i++) {
        let angle0 = (i / segments) * Math.PI * 2;
        let angle1 = ((i + 1) / segments) * Math.PI * 2;
        geo.tri(
          [cx, cy, z],
          [cx + Math.cos(angle0) * radius, cy + Math.sin(angle0) * radius, z],
          [cx + Math.cos(angle1) * radius, cy + Math.sin(angle1) * radius, z],
        );
      }
    };
    let radialBar = (geo, cx, cy, z, angle, length, width) => {
      let dirX = Math.sin(angle);
      let dirY = Math.cos(angle);
      let perpX = Math.cos(angle);
      let perpY = -Math.sin(angle);
      geo.quad(
        [cx - (perpX * width) / 2 - dirX * 0.02, cy - (perpY * width) / 2 - dirY * 0.02, z],
        [cx + (perpX * width) / 2 - dirX * 0.02, cy + (perpY * width) / 2 - dirY * 0.02, z],
        [cx + (perpX * width) / 2 + dirX * length, cy + (perpY * width) / 2 + dirY * length, z],
        [cx - (perpX * width) / 2 + dirX * length, cy - (perpY * width) / 2 + dirY * length, z],
      );
    };
    {
      let clockX = 1.2;
      let clockY = burnt ? 1.3 : 2.15;
      let rim = burnt ? charred : trim;
      rim.setColor(...(burnt ? [0.35, 0.33, 0.32] : [0.12, 0.1, 0.09]));
      disc(rim, clockX, clockY, -5.385, 0.23);
      plain.setColor(...(burnt ? [0.3, 0.27, 0.24] : [0.93, 0.91, 0.86]));
      disc(plain, clockX, clockY, -5.379, 0.2);
      trim.setColor(0.05, 0.05, 0.05);
      for (let tick = 0; tick < 12; tick++) {
        let tickAngle = (tick / 12) * Math.PI * 2;
        radialBar(
          trim,
          clockX + Math.sin(tickAngle) * 0.165,
          clockY + Math.cos(tickAngle) * 0.165,
          -5.3759999999999994,
          tickAngle,
          tick % 3 ? 0.012 : 0.025,
          tick % 3 ? 0.008 : 0.014,
        );
      }
      let hourAngle = ((11 + 58 / 60) / 12) * Math.PI * 2;
      let minuteAngle = (58 / 60) * Math.PI * 2;
      let secondAngle = (7 / 60) * Math.PI * 2;
      radialBar(trim, clockX, clockY, -5.373, hourAngle, 0.1, 0.018);
      radialBar(trim, clockX, clockY, -5.3709999999999996, minuteAngle, 0.15, 0.012);
      bulb.setColor(2.2, 0.25, 0.15);
      radialBar(bulb, clockX, clockY, -5.369, secondAngle, 0.16, 0.005);
    }
    {
      let shelfZ = D / 2 - 0.29;
      let shelfDepth = 0.32;
      if (burnt) {
        charred.setColor(0.55, 0.53, 0.5);
        charred.boxR(-3.4000000000000004 / 2, 0.18, 4.71, 2, 0.3, shelfDepth, 0.25, {});
        for (let i = 0; i < 14; i++) {
          charred.setColor(0.3 + rand() * 0.2, 0.28, 0.26);
          charred.boxR(
            rand.range(-2.7, -0.7),
            0.1,
            shelfZ - rand.range(0.2, 1.4),
            rand.range(0.12, 0.24),
            0.04,
            rand.range(0.16, 0.22),
            rand() * 3,
            {},
          );
        }
      } else {
        wood.setColor(0.42, 0.3, 0.2);
        wood.box(-2.68, 1, shelfZ, 0.04, 2, shelfDepth);
        wood.box(-0.72, 1, shelfZ, 0.04, 2, shelfDepth);
        wood.box(-3.4000000000000004 / 2, 1, 5.36, 2, 2, 0.02);
        for (let boardY of [0.04, 0.52, 1, 1.48, 1.98]) {
          wood.box(-3.4000000000000004 / 2, boardY, shelfZ, 1.94, 0.03, shelfDepth);
        }
        let bookColors = [
          [0.55, 0.12, 0.1],
          [0.1, 0.22, 0.4],
          [0.85, 0.7, 0.3],
          [0.15, 0.35, 0.2],
          [0.9, 0.88, 0.82],
          [0.3, 0.15, 0.35],
          [0.75, 0.35, 0.15],
        ];
        for (let rowY of [0.055, 0.535, 1.015, 1.495]) {
          let bookX = -2.64;
          while (bookX < -0.82) {
            let bookW = rand.range(0.03, 0.07);
            let bookH = rand.range(0.22, 0.4);
            if (rand() < 0.08) {
              bookX += rand.range(0.1, 0.25);
              continue;
            }
            plain.setColor(...rand.pick(bookColors));
            if (rand() < 0.06) {
              plain.boxR(bookX + 0.05, rowY + 0.04, 5.19, 0.24, 0.05, 0.18, Math.PI / 2, {});
            } else {
              plain.box(bookX + bookW / 2, rowY + bookH / 2, 5.19, bookW, bookH, 0.22);
            }
            bookX += bookW + 0.004;
          }
        }
      }
      this.col(-3.4000000000000004 / 2, shelfZ, 2, 0.36, -1, burnt ? 0.4 : 2, era, { noStand: true });
    }
    {
      let lampX = -6.4;
      let lampZ = -0.85;
      if (burnt) {
        charred.setColor(0.45, 0.45, 0.45);
        charred.boxR(-5.9, 0.08, -0.6499999999999999, 1.4, 0.03, 0.03, 0.6, {});
        charred.cylinder(-5.300000000000001, 0.06, -0.25, 0.17, 0.2, 10, { r2: 0.12 });
      } else {
        trim.setColor(0.08, 0.08, 0.08);
        trim.cylinder(lampX, 0.06, lampZ, 0.15, 0.03, 14);
        trim.cylinder(lampX, 0.09, lampZ, 0.014, 1.45, 6, { top: false });
        plain.setColor(0.95, 0.86, 0.66);
        plain.cylinder(lampX, 1.42, lampZ, 0.2, 0.28, 16, { top: false, r2: 0.13 });
        bulb.setColor(3.2, 2.6, 1.6);
        bulb.cylinder(lampX, 1.45, lampZ, 0.06, 0.08, 8);
        let lampPos = this.W3(lampX, 1.5, lampZ);
        ctx.emitter(lampPos.x, lampPos.y, lampPos.z, 16763274, 0.3, 6, { past: 1, present: 0 }, { tag: 'yiftach-floorlamp' });
      }
    }
    for (let [potX, potZ] of [
      [-0.95, -5.05],
      [0.95, D / 2 - 0.45],
    ]) {
      plain.setColor(...(burnt ? [0.25, 0.2, 0.17] : [0.68, 0.36, 0.22]));
      plain.cylinder(potX, 0.06, potZ, 0.17, 0.36, 12, { r2: 0.2 });
      if (burnt) {
        charred.setColor(0.2, 0.2, 0.2);
        for (let i = 0; i < 4; i++) {
          charred.boxR(potX + rand.range(-0.1, 0.1), 0.5, potZ + rand.range(-0.1, 0.1), 0.015, 0.3, 0.015, rand() * 3, {});
        }
      } else {
        for (let leaf = 0; leaf < 9; leaf++) {
          let leafYaw = (leaf / 9) * Math.PI * 2 + rand() * 0.4;
          let leafLen = rand.range(0.35, 0.6);
          plain.setColor(0.12 + rand() * 0.08, 0.38 + rand() * 0.15, 0.14);
          plain.boxR(potX + Math.sin(leafYaw) * 0.14, 0.55 + rand() * 0.35, potZ + Math.cos(leafYaw) * 0.14, 0.09, leafLen, 0.02, leafYaw, {});
        }
      }
      this.col(potX, potZ, 0.4, 0.4, -1, 0.5, era, { noStand: true });
    }
    let bottle = (lx, ly, lz, color) => {
      let geo = burnt ? charred : plain;
      geo.setColor(...(burnt ? [0.18, 0.18, 0.18] : color));
      geo.cylinder(lx, ly, lz, 0.034, 0.19, 8);
      geo.cylinder(lx, ly + 0.19, lz, 0.034, 0.05, 8, { r2: 0.014 });
      geo.cylinder(lx, ly + 0.24, lz, 0.014, 0.05, 6);
    };
    let cup = (lx, ly, lz) => {
      if (!burnt) {
        plain.setColor(0.85, 0.08, 0.08);
        plain.cylinder(lx, ly, lz, 0.03, 0.1, 10, { r2: 0.042, top: false });
      }
    };
    let bottleColors = [
      [0.12, 0.3, 0.1],
      [0.35, 0.2, 0.08],
      [0.15, 0.25, 0.12],
      [0.75, 0.75, 0.7],
    ];
    let coffeeTableY = 0.43;
    bottle(-3.85, coffeeTableY, -2, bottleColors[0]);
    bottle(-3.72, coffeeTableY, -2.45, bottleColors[1]);
    bottle(-2.55, coffeeTableY, -2.42, bottleColors[2]);
    cup(-2.62, coffeeTableY, -1.95);
    cup(-3.95, coffeeTableY, -2.48);
    cup(-2.5, coffeeTableY, -2.1);
    let diningTableY = 0.79;
    bottle(3.55, diningTableY, -1.65, bottleColors[3]);
    bottle(3.7, diningTableY, -1.2, bottleColors[0]);
    bottle(2.35, diningTableY, -1.75, bottleColors[1]);
    cup(3.2, diningTableY, -1.75);
    cup(2.5, diningTableY, -1.15);
    cup(3.9, diningTableY, -1.5);
    if (!burnt) {
      plain.setColor(0.86, 0.74, 0.55);
      plain.box(2.75, 0.81, -1.3, 0.42, 0.04, 0.42);
      plain.boxR(2.75, 0.99, -1.53, 0.42, 0.4, 0.015, 0, {});
      plain.setColor(0.85, 0.55, 0.2);
      plain.cylinder(2.75, 0.8300000000000001, -1.3, 0.17, 0.012, 14);
    }
    for (let i = 0; i < 6; i++) {
      bottle(6.45 + rand.range(-0.2, 0.2), 0.945, -3.7 + i * 0.22, rand.pick(bottleColors));
    }
    if (!burnt) {
      let shoeColors = [
        [0.95, 0.95, 0.95],
        [0.08, 0.08, 0.08],
        [0.95, 0.95, 0.95],
        [0.6, 0.12, 0.1],
      ];
      for (let pair = 0; pair < 4; pair++) {
        plain.setColor(...shoeColors[pair]);
        let shoeX = 3 + pair * 0.32;
        let shoeYaw = rand.range(-0.3, 0.3);
        plain.boxR(shoeX, 0.11, D / 2 - 0.5, 0.1, 0.08, 0.27, shoeYaw, {});
        plain.boxR(shoeX + 0.12, 0.11, D / 2 - 0.45, 0.1, 0.08, 0.27, shoeYaw + 0.15, {});
      }
    }
    if (burnt) {
      charred.setColor(0.3, 0.28, 0.27);
      charred.box(-6.85, 1, -3, 0.04, 1.1, 0.3);
    } else {
      plain.setColor(0.42, 0.12, 0.12);
      for (let curtainZ of [-2.98, -1.02]) {
        plain.box(-6.85, 1.6, curtainZ, 0.05, 1.95, 0.45);
      }
      trim.setColor(0.6, 0.55, 0.45);
      trim.box(-6.86, 2.6, -2, 0.03, 0.03, 2.6);
    }
  }
  wallPhotos(castTextures) {
    let ctx = this.ctx;
    for (let [photoIndex, lz, ly, width, height] of [
      [4, -4.25, 1.75, 0.62, 0.78],
      [6, 0.35, 1.65, 0.5, 0.64],
    ]) {
      let photoTex = castTextures.polaroids[photoIndex] || castTextures.polaroids[0];
      if (photoTex) {
        for (let era of ['past', 'present']) {
          let burnt = era === 'present';
          let photo = new THREE.Mesh(
            new THREE.PlaneGeometry(width, height),
            new THREE.MeshStandardMaterial({ map: photoTex, roughness: 0.5, color: burnt ? 2760216 : 16777215 }),
          );
          if (burnt) {
            photo.position.copy(this.W3(-6.25, 0.1, lz + 0.3));
            photo.rotation.set(-Math.PI / 2, 0, this.rot + 0.5 + lz * 0.1);
          } else {
            this.set(era, ['trim']);
            let frameGeo = ctx.g('trim', era);
            frameGeo.setColor(0.1, 0.08, 0.06);
            frameGeo.box(-6.87, ly, lz, 0.04, height + 0.08, width + 0.08);
            photo.position.copy(this.W3(-6.845, ly, lz));
            photo.rotation.y = this.rot + Math.PI / 2;
          }
          ctx.addMesh(photo, era);
        }
      }
    }
  }
  fridge(castTextures) {
    let ctx = this.ctx;
    for (let era of ['past', 'present']) {
      this.set(era, ['trim', 'charred']);
      let body = era === 'past' ? ctx.g('trim', era) : ctx.g('charred', era);
      body.setColor(...(era === 'past' ? [0.78, 0.8, 0.82] : [0.6, 0.6, 0.6]));
      body.box(6.25, 0.95, 2.1, 0.9, 1.9, 0.85);
      this.col(6.25, 2.1, 0.9, 0.85, -1, 1.9, era);
    }
    let polaroids = castTextures.polaroids;
    let slots = [
      [0.35, 1.45, 1.8],
      [0.75, 1.5, 2.15],
      [1.15, 1.42, 1.85],
      [1.55, 1.48, 2.3],
      [0.55, 1.05, 2.4],
      [0.95, 1, 1.95],
      [1.35, 1.06, 2.25],
    ];
    this.photoMeshes = [];
    polaroids.slice(0, slots.length).forEach((photoTex, index) => {
      let [, ly, lz] = slots[index];
      for (let era of ['past', 'present']) {
        let photo = new THREE.Mesh(
          new THREE.PlaneGeometry(0.22, 0.27),
          new THREE.MeshStandardMaterial({ map: photoTex, roughness: 0.6, color: era === 'past' ? 16777215 : 3811872 }),
        );
        let pos = this.W3(5.79, ly, lz);
        photo.position.copy(pos);
        photo.rotation.y = this.rot - Math.PI / 2;
        photo.rotation.z = (index % 2 ? 1 : -1) * 0.06 + (era === 'present' ? 0.3 : 0);
        ctx.addMesh(photo, era);
        if (era === 'past') {
          this.photoMeshes.push(photo);
        }
      }
    });
    this.spots.fridge = this.W3(5.2, 0.06, 2.1);
  }
  explosion() {
    let center = this.W3(-3.2, 1.3, -2.2);
    this.fireGroup = new THREE.Group();
    this.fireGroup.name = 'frozen-fireball';
    let core = new Fireball(3.2, 4);
    core.mesh.position.copy(center);
    this.fireGroup.add(core.mesh);
    this.fireballs = [core];
    for (let [lx, ly, lz, radius, scaleY, scaleXZ] of [
      [-3, 1.3, -6.5, 1.8, 0.95, 1.3],
      [-7.6, 1.6, -2, 1.4, 0.9, 1],
      [-4, 1.6, 6.2, 1.2, 0.8, 1],
      [-3, 4.6, -2, 1.9, 1.3, 1.6],
    ]) {
      let ball = new Fireball(radius, 3);
      ball.mesh.position.copy(this.W3(lx, ly, lz));
      ball.mesh.scale.set(scaleXZ, scaleY, scaleXZ);
      ball.frozenTime = 2 + lx;
      this.fireGroup.add(ball.mesh);
      this.fireballs.push(ball);
    }
    this.debris = new Debris(center, 240, 21);
    this.fireGroup.add(this.debris.mesh);
    this.fireLight = new THREE.PointLight(16747066, 0, 40, 1.4);
    this.fireLight.position.copy(center).add(new THREE.Vector3(0, 1.5, 0));
    this.fireGroup.add(this.fireLight);
    this.fireCenter = center;
    this.fireCollider = this.ctx.colliders.circle(center.x, center.z, 2.2, this.y - 1, this.y + 6, { era: 'past', tag: 'fireball', enabled: false });
  }
  setFrozenExplosion(visible, debrisProgress = 0.35) {
    this.fireGroup.visible = visible;
    this.fireCollider.enabled = visible;
    this.fireLight.intensity = visible ? 34 : 0;
    for (let ball of this.fireballs) {
      ball.frozen = true;
    }
    this.fireballs[0].mesh.scale.setScalar(0.62);
    let sideScales = [
      [1.3, 0.95, 1.3],
      [1, 0.9, 1],
      [1, 0.8, 1],
      [1.6, 1.3, 1.6],
    ];
    this.fireballs.slice(1).forEach((ball, i) => ball.mesh.scale.set(...sideScales[i]));
    this.debris.setProgress(debrisProgress);
  }
  animateExplosion(elapsed) {
    this.fireGroup.visible = true;
    let growth = Math.min(1, elapsed / 1.2);
    for (let ball of this.fireballs) {
      ball.frozen = false;
    }
    this.fireballs.forEach((ball, i) => {
      let scale = i === 0 ? 0.1 + growth * 1.1 : Math.max(0, (growth - 0.2) * 1.3);
      ball.mesh.scale.setScalar(scale * (i === 0 ? 1 : 1.2));
    });
    this.debris.setProgress(Math.min(1, elapsed / 2.5));
    this.fireLight.intensity = Math.min(1, elapsed * 3) * 150;
  }
  update(time) {
    for (let ball of this.fireballs) {
      ball.update(time);
    }
  }
}
