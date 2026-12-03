// Yiftach's house — the hero location the whole story revolves around.
//
// The same plot is built twice into the era layers of the shared BuildCtx:
//   'past'    the intact two-storey house on the night of the party: furniture, lit windows,
//             the deck set up for the party (bar, speaker, barber corner, string lights);
//   'present' the burnt-out shell: jagged wall stumps, a collapsed ceiling slab, charred
//             furniture, smouldering spots and ember lights.
// Besides the static geometry and colliders the house owns the polaroids on the fridge and the
// living-room wall, the named story spots (this.spots) and the "frozen explosion" — fireballs,
// debris and a light that hang over the coffee table while the player walks the frozen past.
//
// Coordinates. Everything is authored in house-local metres (lx, ly, lz):
//   origin  centre of the footprint; ly = 0 is this.y (smoothed terrain + 0.15), the finished
//           floor is at ly = 0.06 and the deck top at ly = 0.45;
//   +lz     the front of the house (direction PLACES.yiftach.face): front door, garden gate;
//   -lz     the back: patio opening, deck, yard;
//   +lx     to the right when looking at the front from the gate (kitchen side); the living
//           room is on the -lx side.
// L() / W3() convert local to world; GeoBuilders get the same frame through set().
import * as THREE from 'three';
import { rng } from '../core/utils.js';
import { PLACES } from './Layout.js';
import { BuildCtx } from './BuildCtx.js';
import { Fireball, Debris } from './Fire.js';

// Footprint of the house body: width along lx, depth along lz, ground-floor wall height.
// (Literals such as -7, -11 / 2 or -14 / 4 further down are -W / 2, -D / 2 and -W / 4.)
const W = 14;
const D = 11;
const FH = 3;

export class YiftachHouse {
  /**
   * @param ctx          shared BuildCtx (era layers, colliders, emitters, heightmap)
   * @param castTextures cast texture set; only `polaroids` (array of textures) is used here
   */
  constructor(ctx, castTextures) {
    this.ctx = ctx;
    const place = PLACES.yiftach;
    // Yaw that turns local +z onto the plot's `face` direction.
    this.rot = Math.atan2(place.face[0], place.face[1]);
    this.x = place.x;
    this.z = place.z;
    this.y = ctx.hm.smoothAt(place.x, place.z) + 0.15;
    // Frame object in the shape BuildCtx.boxLocal expects.
    this.frame = { x: this.x, z: this.z, rot: this.rot, y: this.y };
    // Named world-space positions (THREE.Vector3) for the story: gate, frontDoor, fridge, ...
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

  /** House-local (lx, lz) -> world [wx, wz]. */
  L(lx, lz) {
    return BuildCtx.local(this.x, this.z, this.rot, lx, lz);
  }

  /** House-local point -> world Vector3 (ly is height above the house origin this.y). */
  W3(lx, ly, lz) {
    const [wx, wz] = this.L(lx, lz);
    return new THREE.Vector3(wx, this.y + ly, wz);
  }

  /**
   * Point the given material layers of an era at the house frame. The GeoBuilders are shared
   * with the rest of the world, so this has to run before drawing house-local geometry.
   */
  set(era, layerNames) {
    for (const layerName of layerNames) {
      this.ctx.g(layerName, era).setTransform(this.x, this.y, this.z, this.rot);
    }
  }

  /**
   * Box collider in house-local coordinates: centre (lx, lz), full sizes along x/z, vertical
   * span y0..y1 relative to this.y. opts go straight to the collider (tag, noStand,
   * seeThrough, yaw, ...).
   */
  col(lx, lz, sizeX, sizeZ, y0, y1, era, opts = {}) {
    return this.ctx.boxLocal(this.frame, lx, lz, sizeX, sizeZ, y0, y1, { era, ...opts });
  }

  /**
   * One straight wall with rectangular openings cut out of it.
   *
   * axis 'x': the wall runs along lx at lz = fixedCoord; axis 'z': along lz at lx = fixedCoord.
   * start/end are the extent along the axis, height the wall top. Each opening is
   * { a0, a1, y0, y1 }: a0..a1 along the axis, y0..y1 vertically (y0 = 0 makes a doorway).
   *
   * Options: collide — add colliders for the pieces that reach the floor; jag + R — for the
   * burnt house, break full-height pieces into ~0.9 m chunks whose tops are lowered by up to
   * `jag` metres using the random function R.
   */
  wall(era, layerName, axis, fixedCoord, start, end, height, openings = [], { collide = true, jag = 0, R: rand = null } = {}) {
    const geo = this.ctx.g(layerName, era);
    const thickness = 0.22;
    const sortedOpenings = openings.slice().sort((first, second) => first.a0 - second.a0);
    // Split the wall into solid rectangles [a0, a1, y0, y1]: full-height pieces between the
    // openings, plus a sill below and a lintel above each opening.
    const panels = [];
    let cursor = start;
    for (const opening of sortedOpenings) {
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
    for (const [panelStart, panelEnd, panelY0, panelY1] of panels) {
      const topY = panelY1;
      if (jag && rand && panelY1 >= height - 0.01) {
        // Burnt wall: only pieces that reach the wall top get a broken, uneven upper edge.
        const chunkCount = Math.max(1, Math.round((panelEnd - panelStart) / 0.9));
        for (let chunk = 0; chunk < chunkCount; chunk++) {
          const chunkStart = panelStart + ((panelEnd - panelStart) * chunk) / chunkCount;
          const chunkEnd = panelStart + ((panelEnd - panelStart) * (chunk + 1)) / chunkCount;
          const chunkTop = Math.max(panelY0 + 0.2, height - rand() * jag);
          this._wallBox(geo, axis, fixedCoord, chunkStart, chunkEnd, panelY0, chunkTop, thickness);
        }
      } else {
        this._wallBox(geo, axis, fixedCoord, panelStart, panelEnd, panelY0, topY, thickness);
      }
      // Only pieces standing on the floor block movement (lintels do not); the collider keeps
      // the nominal height even where the visible top is jagged, and sills are at least 1.2 m.
      if (collide && panelY0 < 0.5) {
        const panelMid = (panelStart + panelEnd) / 2;
        const panelLength = panelEnd - panelStart;
        if (axis === 'x') {
          this.col(panelMid, fixedCoord, panelLength, thickness, -1, Math.max(panelY1, 1.2), era, { tag: 'wall' });
        } else {
          this.col(fixedCoord, panelMid, thickness, panelLength, -1, Math.max(panelY1, 1.2), era, { tag: 'wall' });
        }
      }
    }
  }

  /** One wall piece as a box; degenerate pieces (thinner than 1 cm) are skipped. */
  _wallBox(geo, axis, fixedCoord, start, end, y0, y1, thickness) {
    if (!(end - start < 0.01) && !(y1 - y0 < 0.01)) {
      if (axis === 'x') {
        geo.box((start + end) / 2, (y0 + y1) / 2, fixedCoord, end - start, y1 - y0, thickness, { uvs: 0.5 });
      } else {
        geo.box(fixedCoord, (y0 + y1) / 2, (start + end) / 2, thickness, y1 - y0, end - start, { uvs: 0.5 });
      }
    }
  }

  /**
   * Shell, interior, deck and garden walls for one era ('past' = intact, 'present' = burnt).
   * The two eras use different random seeds, so their random details are independent.
   */
  build(era) {
    const ctx = this.ctx;
    const burnt = era === 'present';
    const rand = rng(burnt ? 99 : 98);
    const wallLayer = burnt ? 'charred' : 'plaster';
    this.set(era, ['plaster', 'charred', 'stone', 'concrete', 'roof', 'wood', 'trim', 'plain', 'window', 'bulb', 'dark']);
    const layer = (name) => ctx.g(name, era);

    // --- Foundation and ground floor -------------------------------------------------------
    this.col(0, 0, 13.7, 10.7, -2, 0.06, era, { tag: 'floor', seeThrough: true });
    layer('stone').setColor(0.82, 0.78, 0.7);
    layer('stone').box(0, -1.4, 0, 14.3, 3, 11.3, { top: false });
    layer(burnt ? 'charred' : 'wood').setColor(burnt ? 0.5 : 0.95, burnt ? 0.48 : 0.9, burnt ? 0.46 : 0.85);
    layer(burnt ? 'charred' : 'wood').box(0, 0.03, 0, 13.8, 0.06, 10.8, { uvs: 0.7 });

    // --- Ground-floor walls ----------------------------------------------------------------
    const plasterColor = [0.96, 0.93, 0.86];
    layer(wallLayer).setColor(...(burnt ? [0.9, 0.9, 0.9] : plasterColor));
    const jag = burnt ? 1.3 : 0;
    // Front wall (lz = +D/2): the front door and two windows.
    const frontOpenings = [
      { a0: 1.5, a1: 2.5, y0: 0, y1: 2.2 },
      { a0: -4.7, a1: -3.3, y0: 0.9, y1: 2.3 },
      { a0: 4.4, a1: 5.6, y0: 1, y1: 2.2 },
    ];
    // Back wall (lz = -D/2): the patio opening onto the deck (blown wider by the fire) and the
    // kitchen window.
    const backOpenings = burnt
      ? [
          { a0: -5.6, a1: -0.6, y0: 0, y1: 2.6 },
          { a0: 3.9, a1: 5.1, y0: 1, y1: 2.2 },
        ]
      : [
          { a0: -4.6, a1: -1.4, y0: 0, y1: 2.35 },
          { a0: 3.9, a1: 5.1, y0: 1, y1: 2.2 },
        ];
    this.wall(era, wallLayer, 'x', D / 2, -7, W / 2, FH, frontOpenings, { jag, R: rand });
    this.wall(era, wallLayer, 'x', -11 / 2, -7, W / 2, FH, backOpenings, { jag, R: rand });
    // Side walls: living-room window at lx = -W/2, kitchen window at lx = +W/2.
    this.wall(era, wallLayer, 'z', -7, -11 / 2, D / 2, FH, [{ a0: -2.7, a1: -1.3, y0: 0.9, y1: 2.3 }], { jag, R: rand });
    this.wall(era, wallLayer, 'z', W / 2, -11 / 2, D / 2, FH, [{ a0: -3.2, a1: -1.8, y0: 1, y1: 2.2 }], { jag, R: rand });

    if (burnt) {
      // --- Present: the burnt shell ----------------------------------------------------------
      const charred = layer('charred');
      charred.setColor(0.85, 0.85, 0.85);
      // Surviving stumps of the upper-storey walls.
      charred.box(-6.89, 3.9, 1.5, 0.22, 1.8 + rand() * 0.6, 6, { uvs: 0.5 });
      charred.box(W / 2 - 0.11, 3.6, -1, 0.22, 1.2, 7, { uvs: 0.5 });
      charred.box(2, 3.4, D / 2 - 0.11, 7, 0.8, 0.22, { uvs: 0.5 });
      // Ceiling slab that fell into the living room and leans from the floor by the back wall
      // up to ceiling height; two quads with opposite winding form its top and underside.
      charred.quad([-6.8, 0.25, -4.8], [-1.6, 0.4, -4.4], [-1.2, 2.8, 0.6], [-6.6, 2.9, 0.8]);
      charred.quad([-1.6, 0.25, -4.4], [-6.8, 0.1, -4.8], [-6.6, 2.7, 0.8], [-1.2, 2.6, 0.6]);
      // The part of the upper floor that still hangs over the kitchen / entrance side.
      charred.box(3.2, 3.05, 1.5, 7.5, 0.22, 7.5, { uvs: 0.5 });
      this.col(3.2, 1.5, 7.5, 7.5, 2.94, 3.2, era, { noStand: false });
      // Seven roof beams: about a third have dropped into the rooms, the rest still span above.
      for (let beam = 0; beam < 7; beam++) {
        const beamX = -6 + beam * 2;
        if (rand() < 0.35) {
          charred.boxR(beamX, 1.4 + rand() * 1.2, rand.range(-3, 3), 0.22, 0.22, 7.5, rand.range(-0.4, 0.4), {});
        } else {
          charred.box(beamX, 5.7 - rand() * 1.5, 0, 0.22, 0.24, D - rand() * 3, {});
        }
      }
      // Two fallen beams lying across the floor.
      charred.boxR(-2, 0.9, -1, 0.25, 0.25, 6.5, 0.7);
      charred.boxR(1.5, 0.5, 2.5, 0.22, 0.22, 5, -0.3);
      // Charred remains of the furniture: sofa (two parts), coffee-table top, kitchen counters.
      charred.box(-4, 0.25, -4.3, 3.2, 0.5, 0.8);
      charred.box(-5.9, 0.2, -2.8, 0.8, 0.4, 2.2);
      charred.boxR(-3.2, 0.12, -2.2, 1.6, 0.06, 0.9, 0.3);
      charred.box(6.45, 0.4, -2, 0.9, 0.8, 6);
      charred.box(4.4, 0.4, -4.95, 3.2, 0.8, 0.9);
      this.col(6.45, -2, 0.9, 6, -1, 0.85, era);
      // Blocks the space under the leaning slab.
      this.col(-4, -3.2, 5.6, 3.2, -1, 1.6, era, { noStand: true, tag: 'slab' });
      this.col(4.4, -4.95, 3.2, 0.9, -1, 0.85, era);
      this.col(-4, -4.3, 3.2, 0.8, -1, 0.5, era);
      // The first fallen beam (rotated like its mesh).
      this.col(-2, -1, 0.5, 6.5, -1, 1.2, era, { yaw: 0.7, noStand: true });
      // Rubble scattered over the floor.
      for (let i = 0; i < 26; i++) {
        const rubbleX = rand.range(-6.5, 6.5);
        const rubbleZ = rand.range(-5, 5);
        charred.setColor(0.7 + rand() * 0.3, 0.7, 0.7);
        charred.boxR(rubbleX, 0.1, rubbleZ, rand.range(0.3, 1.2), rand.range(0.08, 0.35), rand.range(0.3, 1.2), rand() * 3, {});
      }
      // Only the lower five of the ten stair treads survive.
      for (let step = 0; step < 5; step++) {
        charred.box(-6.3, 0.15 + step * 0.29, 4.8 - step * 0.32, 1.1, 0.07, 0.32);
      }
      this.col(-6.3, 4.1, 1.2, 1.7, -1, 1.4, era, { noStand: true });
      // Soot layer over the floor.
      layer('plain').setColor(0.16, 0.155, 0.15);
      layer('plain').box(0, 0.075, 0, 13.5, 0.02, 10.5);
      // World positions that still smoulder; World attaches smoke/ember particles and small
      // flames to these.
      this.smoulder = [
        [-4, 0.4, -4],
        [-2, 1, -1],
        [5, 0.6, -2],
        [-6, 0.4, 2],
        [1, 0.3, 3],
        [-1.5, 3.2, -4.5],
      ].map((localPos) => this.W3(...localPos));
      // Flickering ember glow, present era only.
      ctx.emitter(...this.W3(-3, 1, -2).toArray(), 0xff6a2a, 0.85, 12, { past: 0, present: 1 }, { flicker: 1, tag: 'yiftach-embers' });
      ctx.emitter(...this.W3(3.5, 0.6, -0.5).toArray(), 0xff7a30, 0.45, 8, { past: 0, present: 1 }, { flicker: 1, tag: 'yiftach-embers2' });
    } else {
      // --- Past: the intact house ------------------------------------------------------------
      const plaster = layer('plaster');
      plaster.setColor(...plasterColor);
      // Slab between the storeys and the four upper-storey walls (ly 3.2 .. 6.2).
      plaster.box(0, 3.1, 0, W, 0.2, D);
      plaster.box(0, 4.7, D / 2 - 0.11, W, 3, 0.22, { uvs: 0.5 });
      plaster.box(0, 4.7, -5.39, W, 3, 0.22, { uvs: 0.5 });
      plaster.box(-6.89, 4.7, 0, 0.22, 3, 10.56, { uvs: 0.5 });
      plaster.box(W / 2 - 0.11, 4.7, 0, 0.22, 3, 10.56, { uvs: 0.5 });
      // Upper-storey windows are flat quads on the 'window' layer. The window texture is a 2x2
      // atlas; the layer's extra attribute 0 (aLit) switches the emissive "light on" map.
      const upperWindows = layer('window');
      // Bottom-left atlas tile: shutter rolled up.
      const uvOpenShutter = [
        [0.01, 0.01],
        [0.49, 0.01],
        [0.49, 0.49],
        [0.01, 0.49],
      ];
      // Top-left atlas tile: shutter fully down.
      const uvClosedShutter = [
        [0.01, 0.51],
        [0.49, 0.51],
        [0.49, 0.99],
        [0.01, 0.99],
      ];
      for (const [winX, lit] of [
        [-4.5, 1],
        [-0.5, 0],
        [3.8, 1],
      ]) {
        upperWindows.setExtra(0, lit);
        // Front face: a dark window gets the closed shutter.
        upperWindows.quad(
          [winX - 0.7, 4.2, 5.53],
          [winX + 0.7, 4.2, 5.53],
          [winX + 0.7, 5.6, 5.53],
          [winX - 0.7, 5.6, 5.53],
          ...(lit ? uvOpenShutter : uvClosedShutter),
        );
        // Matching window on the back face.
        upperWindows.quad(
          [winX + 0.7, 4.2, -11 / 2 - 0.03],
          [winX - 0.7, 4.2, -11 / 2 - 0.03],
          [winX - 0.7, 5.6, -11 / 2 - 0.03],
          [winX + 0.7, 5.6, -11 / 2 - 0.03],
          ...uvOpenShutter,
        );
      }
      // Hip roof: eaves overhang the walls by 0.55 m at ly 6.25; the ridge runs along lx from
      // -1.5 to +1.5 at ly 9.85. Two trapezoid slopes (front, back) and two triangular hips.
      const roof = layer('roof');
      roof.setColor(1, 1, 1);
      const roofW = 15.1;
      const roofD = 12.1;
      const eaveY = 6.25;
      const roofX0 = -15.1 / 2;
      const roofX1 = roofW / 2;
      const roofZ0 = -12.1 / 2;
      const roofZ1 = roofD / 2;
      const ridgeStart = [-1.5, 9.85, 0];
      const ridgeEnd = [roofX1 - roofD / 2, 9.85, 0];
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
      // Concrete soffit closing the roof from below.
      layer('concrete').setColor(0.7, 0.68, 0.64);
      layer('concrete').quad([roofX0, eaveY, roofZ0], [roofX1, eaveY, roofZ0], [roofX1, eaveY, roofZ1], [roofX0, eaveY, roofZ1]);
      // The upper storey is not enterable: one solid collider from the slab up.
      this.col(0, 0, W, D, 3.1, 10, era, { tag: 'upper' });
      // Ground-floor ceiling (underside of the slab).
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
      // Lit glass in the two ground-floor front windows (bottom-right atlas tile: curtains).
      const groundWindows = layer('window');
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

      const wood = layer('wood');
      const trim = layer('trim');
      const plain = layer('plain');
      // L-shaped sofa in the back corner of the living room, with its backrest.
      plain.setColor(0.32, 0.36, 0.42);
      plain.box(-4, 0.35, -4.4, 3.6, 0.7, 0.9);
      plain.box(-5.9, 0.35, -2.8, 0.9, 0.7, 2.6);
      plain.setColor(0.36, 0.4, 0.46);
      plain.box(-4, 0.85, -4.85, 3.6, 0.6, 0.2);
      this.col(-4, -4.4, 3.6, 0.9, -1, 0.7, era);
      this.col(-5.9, -2.8, 0.9, 2.6, -1, 0.7, era);
      // Coffee table (the explosion is centred above it).
      wood.setColor(0.6, 0.45, 0.3);
      wood.box(-3.2, 0.4, -2.2, 1.6, 0.06, 0.9);
      for (const dx of [-0.7, 0.7]) {
        for (const dz of [-0.38, 0.38]) {
          wood.box(-3.2 + dx, 0.2, -2.2 + dz, 0.05, 0.4, 0.05);
        }
      }
      this.col(-3.2, -2.2, 1.6, 0.9, -1, 0.45, era, { noStand: true });
      // TV screen on its cabinet, facing the sofa.
      trim.setColor(0.05, 0.05, 0.06);
      trim.box(-1.3, 1.4, -0.5, 0.06, 0.75, 1.3);
      wood.setColor(0.4, 0.3, 0.22);
      wood.box(-1.2, 0.35, -0.5, 0.45, 0.7, 1.8);
      this.col(-1.2, -0.5, 0.45, 1.8, -1, 1.8, era);
      // Rug.
      plain.setColor(0.55, 0.2, 0.18);
      plain.box(-3.4, 0.07, -2.4, 3.2, 0.02, 2.4);
      // Kitchen counters along the +lx wall and the back wall, with dark worktops.
      plain.setColor(0.9, 0.88, 0.84);
      plain.box(6.45, 0.45, -2, 0.9, 0.9, 6);
      plain.box(4.4, 0.45, -4.95, 3.2, 0.9, 0.9);
      trim.setColor(0.25, 0.25, 0.26);
      trim.box(6.45, 0.92, -2, 0.95, 0.05, 6.05);
      trim.box(4.4, 0.92, -4.95, 3.25, 0.05, 0.95);
      this.col(6.45, -2, 0.9, 6, -1, 0.95, era);
      this.col(4.4, -4.95, 3.2, 0.9, -1, 0.95, era);
      // Dining table.
      wood.setColor(0.7, 0.55, 0.38);
      wood.box(3, 0.76, -1.4, 1.8, 0.06, 1);
      for (const dx of [-0.8, 0.8]) {
        for (const dz of [-0.42, 0.42]) {
          wood.box(3 + dx, 0.38, -1.4 + dz, 0.06, 0.76, 0.06);
        }
      }
      this.col(3, -1.4, 1.8, 1, -1, 0.8, era, { noStand: true });
      // Staircase along the -lx wall, rising from the front towards the back. It is scenery:
      // one solid collider, the player cannot climb it.
      wood.setColor(0.62, 0.48, 0.34);
      for (let step = 0; step < 10; step++) {
        wood.box(-6.3, 0.15 + step * 0.29, 4.8 - step * 0.32, 1.1, 0.06, 0.32);
      }
      this.col(-6.3, 3.3, 1.2, 3.4, -1, 2.9, era, { noStand: true });
      // Ceiling light panels (only the underside is drawn) and their light emitters.
      const bulb = layer('bulb');
      bulb.setColor(3.2, 2.7, 1.9);
      bulb.box(-3.2, 2.85, -2.2, 0.5, 0.06, 0.5, { top: false, bottom: true, front: false, back: false, left: false, right: false });
      bulb.box(4, 2.85, -2, 0.5, 0.06, 0.5, { top: false, bottom: true, front: false, back: false, left: false, right: false });
      const livingLightPos = this.W3(-3.2, 2.6, -2.2);
      const kitchenLightPos = this.W3(4, 2.6, -2);
      ctx.emitter(livingLightPos.x, livingLightPos.y, livingLightPos.z, 0xffd8a6, 0.7, 10, { past: 1, present: 0 }, { tag: 'yiftach-living' });
      ctx.emitter(kitchenLightPos.x, kitchenLightPos.y, kitchenLightPos.z, 0xfff0d8, 0.6, 9, { past: 1, present: 0 }, { tag: 'yiftach-kitchen' });
      // Front door leaf, standing open into the hall.
      trim.setColor(0.24, 0.17, 0.12);
      trim.boxR(1.55, 1.1, D / 2 - 0.45, 0.06, 2.2, 0.95, 0);
    }
    this.decor(era);

    // --- Deck behind the house (lz -11.1 .. -5.5, top at deckY) --------------------------------
    const deckY = 0.45;
    const deck = layer(burnt ? 'charred' : 'wood');
    deck.setColor(burnt ? 0.8 : 0.85, burnt ? 0.8 : 0.72, burnt ? 0.8 : 0.58);
    if (burnt) {
      // Nine separate planks with two of them burnt away.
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
    // Two steps from the deck down into the yard.
    for (let step = 0; step < 2; step++) {
      deck.box(5, 0.27 - step * 0.15, -11.35 - step * 0.35, 2.4, 0.08, 0.35);
      this.col(5, -11.35 - step * 0.35, 2.4, 0.36, -1, 0.31 - step * 0.15, era, { tag: 'step', seeThrough: true });
    }
    // Low screens closing both ends of the deck.
    const deckTrim = layer('trim');
    deckTrim.setColor(0.2, 0.2, 0.2);
    for (const sideX of [-8, 8]) {
      deckTrim.box(sideX, 0.95, -8.3, 0.05, 1, 5.6);
      this.col(sideX, -8.3, 0.1, 5.6, -0.55, 1.45, era, { noStand: true, seeThrough: true });
    }
    // Three posts on the yard edge of the deck, 2.8 m tall (centre height = deckY + 1.4); the
    // string lights and the hammock hang from them.
    deckTrim.setColor(0.35, 0.28, 0.2);
    for (const [postX, postZ] of [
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
      // Charred tatters of the hammock still hanging by the two posts.
      const charred = layer('charred');
      charred.boxR(-6.9, 1.45, -10.75, 0.06, 1, 0.5, 0.2, {});
      charred.boxR(-3.1, 1.55, -10.75, 0.06, 0.8, 0.4, -0.3, {});
    } else {
      // Striped hammock between the two -lx posts: ten slats along a sagging half sine.
      const hammock = layer('plain');
      for (let slat = 0; slat < 10; slat++) {
        const t = slat / 9;
        const sag = Math.sin(t * Math.PI) * 0.75;
        hammock.setColor(slat % 2 ? 0.75 : 0.55, slat % 2 ? 0.62 : 0.4, slat % 2 ? 0.5 : 0.35);
        hammock.box(-7.4 + t * 4.6, 1.95 - sag, -10.6, 0.48, 0.03, 0.9);
      }
    }

    // --- Garden walls and front path --------------------------------------------------------
    // Back wall of the yard.
    layer('stone').setColor(0.9, 0.86, 0.78);
    layer('stone').box(0, 0.35, -16.5, 22, 0.9, 0.5, { uvs: 0.5 });
    this.col(0, -16.5, 22, 0.5, -1, 0.75, era);
    // Front wall in two parts; the gap between lx -1 and 4.4 is the gate.
    layer('stone').box(-5.5, 0.45, 11, 9, 1, 0.35, { uvs: 0.5 });
    layer('stone').box(7.2, 0.45, 11, 5.6, 1, 0.35, { uvs: 0.5 });
    this.col(-5.5, 11, 9, 0.35, -1, 0.9, era);
    this.col(7.2, 11, 5.6, 0.35, -1, 0.9, era);
    // Paved path from the gate to the front door.
    layer('stone').setColor(0.85, 0.82, 0.76);
    layer('stone').box(2, 0.04, 8.3, 1.4, 0.08, 5.4, { uvs: 0.5 });
  }

  /**
   * Party set dressing that exists only in the past: bar, speaker, barber corner, garden
   * chairs and the string lights over the deck. Also registers most of the story spots.
   */
  party() {
    const ctx = this.ctx;
    const deckY = 0.45;
    this.set('past', ['plain', 'trim', 'wood', 'bulb']);
    const plain = ctx.g('plain', 'past');
    const trim = ctx.g('trim', 'past');
    const wood = ctx.g('wood', 'past');
    const bulb = ctx.g('bulb', 'past');
    // Bar: counter top, front panel and two side panels (centre height = deckY + 0.47).
    wood.setColor(0.72, 0.52, 0.32);
    wood.box(4.6, 1.4, -7.9, 3, 0.08, 0.8, { uvs: 0.6 });
    wood.box(4.6, 0.95, -7.55, 3, 0.9, 0.06, { uvs: 0.6 });
    for (const dx of [-1.4, 1.4]) {
      wood.box(4.6 + dx, 0.9199999999999999, -7.9, 0.08, 0.94, 0.7);
    }
    this.col(4.6, -7.9, 3, 0.8, -0.55, 1.45, 'past', { noStand: true });
    // Three stacks of white plastic cups on the bar: [lx, cups in the stack].
    plain.setColor(0.95, 0.96, 0.97);
    for (const [stackX, cupCount] of [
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
    // A row of bottles on the bar.
    const bottleColors = [
      [0.1, 0.35, 0.12],
      [0.45, 0.25, 0.08],
      [0.85, 0.85, 0.9],
      [0.1, 0.1, 0.12],
    ];
    for (let i = 0; i < 6; i++) {
      plain.setColor(...bottleColors[i % 4]);
      plain.cylinder(4.3 + i * 0.28, 1.45, -7.95, 0.045, 0.32, 6, { top: true });
    }
    // Red cooler box next to the bar.
    plain.setColor(0.75, 0.12, 0.1);
    plain.box(6.4, 0.7, -7.6, 0.7, 0.5, 0.45);
    // Speaker at the -lx end of the deck.
    trim.setColor(0.06, 0.06, 0.07);
    trim.box(-7.2, 1.05, -6.2, 0.55, 1.2, 0.5);
    this.col(-7.2, -6.2, 0.55, 0.5, -0.55, 1.65, 'past');
    this.spots.speaker = this.W3(-7.2, 1.45, -6.2);
    // Barber corner: chair (seat, backrest, four legs) ...
    plain.setColor(0.12, 0.12, 0.12);
    plain.box(6.2, 0.9, -10.1, 0.6, 0.08, 0.6);
    plain.box(6.2, 1.25, -10.38, 0.6, 0.7, 0.06);
    for (const dx of [-0.25, 0.25]) {
      for (const dz of [-0.25, 0.25]) {
        plain.box(6.2 + dx, 0.67, -10.1 + dz, 0.04, 0.45, 0.04);
      }
    }
    // ... and a side table with a towel and the clippers on it.
    wood.setColor(0.7, 0.55, 0.38);
    wood.box(7.2, 1.15, -9.4, 0.7, 0.05, 0.7);
    wood.box(7.2, 0.8, -9.4, 0.06, 0.7, 0.06);
    plain.setColor(0.8, 0.82, 0.85);
    plain.box(7.1, 1.19, -9.5, 0.5, 0.02, 0.4);
    plain.setColor(0.1, 0.1, 0.1);
    plain.box(7.35, 1.21, -9.3, 0.06, 0.05, 0.18);
    this.col(6.2, -10.1, 0.65, 0.65, -0.55, 0.95, 'past', { noStand: true });
    this.col(7.2, -9.4, 0.7, 0.7, -0.55, 1.17, 'past', { noStand: true });
    // Red lamp on the corner post above the barber chair.
    bulb.setColor(5, 0.25, 0.3);
    bulb.box(7.6, 2.85, -10.9, 0.18, 0.18, 0.18);
    const redLightPos = this.W3(7.4, 2.75, -10.6);
    ctx.emitter(redLightPos.x, redLightPos.y, redLightPos.z, 0xff2030, 0.6, 7, { past: 1, present: 0 }, { tag: 'barber-red' });
    this.spots.barberChair = this.W3(6.2, deckY, -10.1);
    this.spots.sparkPlug = this.W3(7, 1.21, -9.55);
    // Seven white plastic chairs (seat + backrest) scattered around the yard.
    plain.setColor(0.95, 0.95, 0.93);
    const rand = rng(12);
    for (let i = 0; i < 7; i++) {
      const chairX = rand.range(-8, 8);
      const chairZ = rand.range(-15.5, -12.2);
      const yaw = rand() * 6;
      const seat = [chairX, chairZ];
      plain.boxR(seat[0], 0.45, seat[1], 0.5, 0.05, 0.5, yaw, {});
      plain.boxR(seat[0] - Math.sin(yaw) * 0.24, 0.78, seat[1] - Math.cos(yaw) * 0.24, 0.5, 0.6, 0.04, yaw, {});
    }
    // String lights: a zig-zag between the deck posts (lz -10.9) and the house wall (lz -5.6).
    // Each anchor is [lx, lz, height above the deck].
    const bulbColors = [
      [1.6, 0.85, 0.25],
      [1.5, 0.15, 0.3],
      [0.7, 0.25, 1.6],
      [1.4, 1, 0.35],
    ];
    const anchors = [
      [-7.6, -10.9, 2.9],
      [-6.5, -5.6, 2.8],
      [-2.6, -10.9, 2.9],
      [0, -5.6, 2.8],
      [2.6, -10.9, 2.6],
      [5, -5.6, 2.8],
      [7.6, -10.9, 2.9],
    ];
    for (let span = 0; span < anchors.length - 1; span++) {
      const from = anchors[span];
      const to = anchors[span + 1];
      // Nine bulbs per span on a straight line that sags by up to 0.45 m (half sine).
      for (let k = 0; k <= 8; k++) {
        const t = k / 8;
        const bulbX = from[0] + (to[0] - from[0]) * t;
        const bulbZ = from[1] + (to[1] - from[1]) * t;
        const bulbY = deckY + from[2] + (to[2] - from[2]) * t - Math.sin(t * Math.PI) * 0.45;
        const color = bulbColors[(span * 9 + k) % bulbColors.length];
        bulb.setColor(...color);
        bulb.box(bulbX, bulbY, bulbZ, 0.045, 0.06, 0.045);
        trim.setColor(0.1, 0.1, 0.1);
        if (k < 8) {
          // Wire to the next bulb: a thin box at the midpoint, yawed along the span.
          const nextX = from[0] + (to[0] - from[0]) * ((k + 1) / 8);
          const nextZ = from[1] + (to[1] - from[1]) * ((k + 1) / 8);
          const nextY = deckY + from[2] + (to[2] - from[2]) * ((k + 1) / 8) - Math.sin(((k + 1) / 8) * Math.PI) * 0.45;
          const midX = (bulbX + nextX) / 2;
          const midZ = (bulbZ + nextZ) / 2;
          const midY = (bulbY + nextY) / 2 + 0.05;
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
      // One real light for every second span, alternating warm orange and violet.
      const lightPos = this.W3((from[0] + to[0]) / 2, 2.75, (from[1] + to[1]) / 2);
      if (span % 2 == 0) {
        ctx.emitter(
          lightPos.x,
          lightPos.y,
          lightPos.z,
          span % 4 == 0 ? 0xffb37a : 0xd29aff,
          0.5,
          8,
          { past: 1, present: 0 },
          { tag: 'string-lights' },
        );
      }
    }
    // Story spots (world space). Deck spots sit on the deck surface, indoor ones on the floor.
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

  /**
   * Small interior props for one era, each with an intact and a burnt variant: wall clock,
   * bookshelf, floor lamp, potted plants, bottles and cups, pizza box, shoes, curtains.
   * Called from build().
   */
  decor(era) {
    const ctx = this.ctx;
    const burnt = era === 'present';
    const layer = (name) => ctx.g(name, era);
    const rand = rng(burnt ? 314 : 313);
    this.set(era, ['trim', 'plain', 'wood', 'bulb', 'charred']);
    const trim = layer('trim');
    const plain = layer('plain');
    const wood = layer('wood');
    const bulb = layer('bulb');
    const charred = layer('charred');
    // Flat disc in the XY plane at depth z, facing +z (triangle fan).
    const disc = (geo, cx, cy, z, radius, segments = 18) => {
      for (let i = 0; i < segments; i++) {
        const angle0 = (i / segments) * Math.PI * 2;
        const angle1 = ((i + 1) / segments) * Math.PI * 2;
        geo.tri(
          [cx, cy, z],
          [cx + Math.cos(angle0) * radius, cy + Math.sin(angle0) * radius, z],
          [cx + Math.cos(angle1) * radius, cy + Math.sin(angle1) * radius, z],
        );
      }
    };
    // Thin bar in the same plane, pointing outwards from (cx, cy). The angle is a clock angle:
    // 0 = twelve o'clock, increasing clockwise as seen from +z. The bar starts 2 cm behind the
    // pivot.
    const radialBar = (geo, cx, cy, z, angle, length, width) => {
      const dirX = Math.sin(angle);
      const dirY = Math.cos(angle);
      const perpX = Math.cos(angle);
      const perpY = -Math.sin(angle);
      geo.quad(
        [cx - (perpX * width) / 2 - dirX * 0.02, cy - (perpY * width) / 2 - dirY * 0.02, z],
        [cx + (perpX * width) / 2 - dirX * 0.02, cy + (perpY * width) / 2 - dirY * 0.02, z],
        [cx + (perpX * width) / 2 + dirX * length, cy + (perpY * width) / 2 + dirY * length, z],
        [cx - (perpX * width) / 2 + dirX * length, cy - (perpY * width) / 2 + dirY * length, z],
      );
    };
    // Wall clock on the inside of the back wall, stopped at 11:58:07 — the moment of the
    // explosion. Built from layered discs and bars a few millimetres apart; in the present it
    // hangs lower and is charred.
    {
      const clockX = 1.2;
      const clockY = burnt ? 1.3 : 2.15;
      const rim = burnt ? charred : trim;
      rim.setColor(...(burnt ? [0.35, 0.33, 0.32] : [0.12, 0.1, 0.09]));
      disc(rim, clockX, clockY, -5.385, 0.23);
      plain.setColor(...(burnt ? [0.3, 0.27, 0.24] : [0.93, 0.91, 0.86]));
      disc(plain, clockX, clockY, -5.379, 0.2);
      // Twelve hour marks, the quarter-hour ones larger.
      trim.setColor(0.05, 0.05, 0.05);
      for (let tick = 0; tick < 12; tick++) {
        const tickAngle = (tick / 12) * Math.PI * 2;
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
      const hourAngle = ((11 + 58 / 60) / 12) * Math.PI * 2;
      const minuteAngle = (58 / 60) * Math.PI * 2;
      const secondAngle = (7 / 60) * Math.PI * 2;
      radialBar(trim, clockX, clockY, -5.373, hourAngle, 0.1, 0.018);
      radialBar(trim, clockX, clockY, -5.3709999999999996, minuteAngle, 0.15, 0.012);
      // Glowing red second hand.
      bulb.setColor(2.2, 0.25, 0.15);
      radialBar(bulb, clockX, clockY, -5.369, secondAngle, 0.16, 0.005);
    }
    // Bookshelf against the inside of the front wall, lx -2.7 .. -0.7 (centre -1.7).
    {
      const shelfZ = D / 2 - 0.29;
      const shelfDepth = 0.32;
      if (burnt) {
        // Toppled carcass and scattered burnt books.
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
        // Two sides, a back panel and five boards.
        wood.setColor(0.42, 0.3, 0.2);
        wood.box(-2.68, 1, shelfZ, 0.04, 2, shelfDepth);
        wood.box(-0.72, 1, shelfZ, 0.04, 2, shelfDepth);
        wood.box(-3.4000000000000004 / 2, 1, 5.36, 2, 2, 0.02);
        for (const boardY of [0.04, 0.52, 1, 1.48, 1.98]) {
          wood.box(-3.4000000000000004 / 2, boardY, shelfZ, 1.94, 0.03, shelfDepth);
        }
        const bookColors = [
          [0.55, 0.12, 0.1],
          [0.1, 0.22, 0.4],
          [0.85, 0.7, 0.3],
          [0.15, 0.35, 0.2],
          [0.9, 0.88, 0.82],
          [0.3, 0.15, 0.35],
          [0.75, 0.35, 0.15],
        ];
        // Fill each of the four shelves left to right with books of random thickness and
        // height; 8% of the steps leave a gap, 6% lay a book flat instead of upright.
        for (const rowY of [0.055, 0.535, 1.015, 1.495]) {
          let bookX = -2.64;
          while (bookX < -0.82) {
            const bookW = rand.range(0.03, 0.07);
            const bookH = rand.range(0.22, 0.4);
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
    // Floor lamp by the living-room window.
    {
      const lampX = -6.4;
      const lampZ = -0.85;
      if (burnt) {
        // Knocked over: the pole on the floor and the crumpled shade beside it.
        charred.setColor(0.45, 0.45, 0.45);
        charred.boxR(-5.9, 0.08, -0.6499999999999999, 1.4, 0.03, 0.03, 0.6, {});
        charred.cylinder(-5.300000000000001, 0.06, -0.25, 0.17, 0.2, 10, { r2: 0.12 });
      } else {
        // Base, pole, tapered shade and the glowing bulb with its emitter.
        trim.setColor(0.08, 0.08, 0.08);
        trim.cylinder(lampX, 0.06, lampZ, 0.15, 0.03, 14);
        trim.cylinder(lampX, 0.09, lampZ, 0.014, 1.45, 6, { top: false });
        plain.setColor(0.95, 0.86, 0.66);
        plain.cylinder(lampX, 1.42, lampZ, 0.2, 0.28, 16, { top: false, r2: 0.13 });
        bulb.setColor(3.2, 2.6, 1.6);
        bulb.cylinder(lampX, 1.45, lampZ, 0.06, 0.08, 8);
        const lampPos = this.W3(lampX, 1.5, lampZ);
        ctx.emitter(lampPos.x, lampPos.y, lampPos.z, 0xffc98a, 0.3, 6, { past: 1, present: 0 }, { tag: 'yiftach-floorlamp' });
      }
    }
    // Two potted plants: by the patio opening and by the front door.
    for (const [potX, potZ] of [
      [-0.95, -5.05],
      [0.95, D / 2 - 0.45],
    ]) {
      plain.setColor(...(burnt ? [0.25, 0.2, 0.17] : [0.68, 0.36, 0.22]));
      plain.cylinder(potX, 0.06, potZ, 0.17, 0.36, 12, { r2: 0.2 });
      if (burnt) {
        // A few charred stalks.
        charred.setColor(0.2, 0.2, 0.2);
        for (let i = 0; i < 4; i++) {
          charred.boxR(potX + rand.range(-0.1, 0.1), 0.5, potZ + rand.range(-0.1, 0.1), 0.015, 0.3, 0.015, rand() * 3, {});
        }
      } else {
        // Nine leaf blades fanned around the pot.
        for (let leaf = 0; leaf < 9; leaf++) {
          const leafYaw = (leaf / 9) * Math.PI * 2 + rand() * 0.4;
          const leafLen = rand.range(0.35, 0.6);
          plain.setColor(0.12 + rand() * 0.08, 0.38 + rand() * 0.15, 0.14);
          plain.boxR(potX + Math.sin(leafYaw) * 0.14, 0.55 + rand() * 0.35, potZ + Math.cos(leafYaw) * 0.14, 0.09, leafLen, 0.02, leafYaw, {});
        }
      }
      this.col(potX, potZ, 0.4, 0.4, -1, 0.5, era, { noStand: true });
    }
    // Beer bottle standing at (lx, ly, lz): body, shoulder, neck. Blackened in the present.
    const bottle = (lx, ly, lz, color) => {
      const geo = burnt ? charred : plain;
      geo.setColor(...(burnt ? [0.18, 0.18, 0.18] : color));
      geo.cylinder(lx, ly, lz, 0.034, 0.19, 8);
      geo.cylinder(lx, ly + 0.19, lz, 0.034, 0.05, 8, { r2: 0.014 });
      geo.cylinder(lx, ly + 0.24, lz, 0.014, 0.05, 6);
    };
    // Red party cup; nothing is left of the cups in the present.
    const cup = (lx, ly, lz) => {
      if (!burnt) {
        plain.setColor(0.85, 0.08, 0.08);
        plain.cylinder(lx, ly, lz, 0.03, 0.1, 10, { r2: 0.042, top: false });
      }
    };
    const bottleColors = [
      [0.12, 0.3, 0.1],
      [0.35, 0.2, 0.08],
      [0.15, 0.25, 0.12],
      [0.75, 0.75, 0.7],
    ];
    // On the coffee table.
    const coffeeTableY = 0.43;
    bottle(-3.85, coffeeTableY, -2, bottleColors[0]);
    bottle(-3.72, coffeeTableY, -2.45, bottleColors[1]);
    bottle(-2.55, coffeeTableY, -2.42, bottleColors[2]);
    cup(-2.62, coffeeTableY, -1.95);
    cup(-3.95, coffeeTableY, -2.48);
    cup(-2.5, coffeeTableY, -2.1);
    // On the dining table.
    const diningTableY = 0.79;
    bottle(3.55, diningTableY, -1.65, bottleColors[3]);
    bottle(3.7, diningTableY, -1.2, bottleColors[0]);
    bottle(2.35, diningTableY, -1.75, bottleColors[1]);
    cup(3.2, diningTableY, -1.75);
    cup(2.5, diningTableY, -1.15);
    cup(3.9, diningTableY, -1.5);
    if (!burnt) {
      // Open pizza box on the dining table: base, raised lid and the pizza.
      plain.setColor(0.86, 0.74, 0.55);
      plain.box(2.75, 0.81, -1.3, 0.42, 0.04, 0.42);
      plain.boxR(2.75, 0.99, -1.53, 0.42, 0.4, 0.015, 0, {});
      plain.setColor(0.85, 0.55, 0.2);
      plain.cylinder(2.75, 0.8300000000000001, -1.3, 0.17, 0.012, 14);
    }
    // A row of bottles on the kitchen counter.
    for (let i = 0; i < 6; i++) {
      bottle(6.45 + rand.range(-0.2, 0.2), 0.945, -3.7 + i * 0.22, rand.pick(bottleColors));
    }
    if (!burnt) {
      // Four pairs of shoes left inside the front door.
      const shoeColors = [
        [0.95, 0.95, 0.95],
        [0.08, 0.08, 0.08],
        [0.95, 0.95, 0.95],
        [0.6, 0.12, 0.1],
      ];
      for (let pair = 0; pair < 4; pair++) {
        plain.setColor(...shoeColors[pair]);
        const shoeX = 3 + pair * 0.32;
        const shoeYaw = rand.range(-0.3, 0.3);
        plain.boxR(shoeX, 0.11, D / 2 - 0.5, 0.1, 0.08, 0.27, shoeYaw, {});
        plain.boxR(shoeX + 0.12, 0.11, D / 2 - 0.45, 0.1, 0.08, 0.27, shoeYaw + 0.15, {});
      }
    }
    // Living-room window (-lx wall): a burnt rag, or two curtains on a rod.
    if (burnt) {
      charred.setColor(0.3, 0.28, 0.27);
      charred.box(-6.85, 1, -3, 0.04, 1.1, 0.3);
    } else {
      plain.setColor(0.42, 0.12, 0.12);
      for (const curtainZ of [-2.98, -1.02]) {
        plain.box(-6.85, 1.6, curtainZ, 0.05, 1.95, 0.45);
      }
      trim.setColor(0.6, 0.55, 0.45);
      trim.box(-6.86, 2.6, -2, 0.03, 0.03, 2.6);
    }
  }

  /**
   * Two large photos on the living-room (-lx) wall, textured with cast polaroids. In the past
   * they hang framed on the wall; in the present they lie darkened on the floor below.
   * Each entry: [polaroid index, lz, ly on the wall, width, height].
   */
  wallPhotos(castTextures) {
    const ctx = this.ctx;
    for (const [photoIndex, lz, ly, width, height] of [
      [4, -4.25, 1.75, 0.62, 0.78],
      [6, 0.35, 1.65, 0.5, 0.64],
    ]) {
      const photoTex = castTextures.polaroids[photoIndex] || castTextures.polaroids[0];
      if (photoTex) {
        for (const era of ['past', 'present']) {
          const burnt = era === 'present';
          const photo = new THREE.Mesh(
            new THREE.PlaneGeometry(width, height),
            new THREE.MeshStandardMaterial({ map: photoTex, roughness: 0.5, color: burnt ? 0x2a1e18 : 0xffffff }),
          );
          if (burnt) {
            // Face up on the floor, each at a slightly different angle.
            photo.position.copy(this.W3(-6.25, 0.1, lz + 0.3));
            photo.rotation.set(-Math.PI / 2, 0, this.rot + 0.5 + lz * 0.1);
          } else {
            // Dark frame on the wall with the photo just in front of it, facing +lx.
            this.set(era, ['trim']);
            const frameGeo = ctx.g('trim', era);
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

  /**
   * The fridge (both eras) with up to seven cast polaroids stuck on the side that faces the
   * room. The past-era photo meshes are kept in this.photoMeshes.
   */
  fridge(castTextures) {
    const ctx = this.ctx;
    for (const era of ['past', 'present']) {
      this.set(era, ['trim', 'charred']);
      const body = era === 'past' ? ctx.g('trim', era) : ctx.g('charred', era);
      body.setColor(...(era === 'past' ? [0.78, 0.8, 0.82] : [0.6, 0.6, 0.6]));
      body.box(6.25, 0.95, 2.1, 0.9, 1.9, 0.85);
      this.col(6.25, 2.1, 0.9, 0.85, -1, 1.9, era);
    }
    const polaroids = castTextures.polaroids;
    // Photo slots on the fridge side at lx = 5.79: [unused, ly, lz].
    const slots = [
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
      const [, ly, lz] = slots[index];
      for (const era of ['past', 'present']) {
        const photo = new THREE.Mesh(
          new THREE.PlaneGeometry(0.22, 0.27),
          new THREE.MeshStandardMaterial({ map: photoTex, roughness: 0.6, color: era === 'past' ? 0xffffff : 0x3a2a20 }),
        );
        const pos = this.W3(5.79, ly, lz);
        photo.position.copy(pos);
        // Facing -lx (into the room); alternately tilted a little, and hanging askew once burnt.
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

  /**
   * Builds the explosion set piece centred above the coffee table: a core fireball, four
   * satellite fireballs bursting through the patio opening, the windows and the ceiling, a
   * debris cloud, a point light and a circular collider. Everything lives in this.fireGroup,
   * which World adds to the scene directly (it is not part of the era groups); it starts
   * hidden with the collider disabled.
   */
  explosion() {
    const center = this.W3(-3.2, 1.3, -2.2);
    this.fireGroup = new THREE.Group();
    this.fireGroup.name = 'frozen-fireball';
    const core = new Fireball(3.2, 4);
    core.mesh.position.copy(center);
    this.fireGroup.add(core.mesh);
    // fireballs[0] is the core; the satellites follow in the order of this table:
    // [lx, ly, lz, radius, vertical scale, horizontal scale].
    this.fireballs = [core];
    for (const [lx, ly, lz, radius, scaleY, scaleXZ] of [
      [-3, 1.3, -6.5, 1.8, 0.95, 1.3],
      [-7.6, 1.6, -2, 1.4, 0.9, 1],
      [-4, 1.6, 6.2, 1.2, 0.8, 1],
      [-3, 4.6, -2, 1.9, 1.3, 1.6],
    ]) {
      const ball = new Fireball(radius, 3);
      ball.mesh.position.copy(this.W3(lx, ly, lz));
      ball.mesh.scale.set(scaleXZ, scaleY, scaleXZ);
      // Each satellite is frozen at its own shader time so they do not look identical.
      ball.frozenTime = 2 + lx;
      this.fireGroup.add(ball.mesh);
      this.fireballs.push(ball);
    }
    this.debris = new Debris(center, 240, 21);
    this.fireGroup.add(this.debris.mesh);
    this.fireLight = new THREE.PointLight(0xff8a3a, 0, 40, 1.4);
    this.fireLight.position.copy(center).add(new THREE.Vector3(0, 1.5, 0));
    this.fireGroup.add(this.fireLight);
    this.fireCenter = center;
    // Keeps the player out of the frozen fireball while it is shown.
    this.fireCollider = this.ctx.colliders.circle(center.x, center.z, 2.2, this.y - 1, this.y + 6, { era: 'past', tag: 'fireball', enabled: false });
  }

  /**
   * Show or hide the explosion as a frozen sculpture (World.setEra shows it in the 'past').
   * Resets the fireballs to their frozen state and scales, and holds the debris at
   * debrisProgress (0 = at the centre, 1 = fully flown out).
   */
  setFrozenExplosion(visible, debrisProgress = 0.35) {
    this.fireGroup.visible = visible;
    this.fireCollider.enabled = visible;
    this.fireLight.intensity = visible ? 34 : 0;
    for (const ball of this.fireballs) {
      ball.frozen = true;
      // undo what setExplosionTime (chapter 2) changed
      if (ball.baseFrozenTime !== undefined) ball.frozenTime = ball.baseFrozenTime;
      ball.mesh.visible = true;
      ball.mat.side = THREE.FrontSide;
    }
    this.fireballs[0].mesh.scale.setScalar(0.62);
    // Same [x, y, z] scales as the satellite table in explosion().
    const sideScales = [
      [1.3, 0.95, 1.3],
      [1, 0.9, 1],
      [1, 0.8, 1],
      [1.6, 1.3, 1.6],
    ];
    this.fireballs.slice(1).forEach((ball, i) => ball.mesh.scale.set(...sideScales[i]));
    this.debris.setProgress(debrisProgress);
  }

  /**
   * Live explosion for the story's detonation beat; call every frame with the seconds elapsed
   * since ignition. The core grows over 1.2 s, the satellites follow after the first 20% of
   * that, the debris flies out over 2.5 s and the light ramps up within a third of a second.
   */
  animateExplosion(elapsed) {
    this.fireGroup.visible = true;
    const growth = Math.min(1, elapsed / 1.2);
    for (const ball of this.fireballs) {
      ball.frozen = false;
    }
    this.fireballs.forEach((ball, i) => {
      const scale = i === 0 ? 0.1 + growth * 1.1 : Math.max(0, (growth - 0.2) * 1.3);
      ball.mesh.scale.setScalar(scale * (i === 0 ? 1 : 1.2));
    });
    this.debris.setProgress(Math.min(1, elapsed / 2.5));
    this.fireLight.intensity = Math.min(1, elapsed * 3) * 150;
  }

  /**
   * The explosion as a function of time, for chapter 2 where the player's own steps move the
   * clock: `tx` = seconds since ignition (0 .. about 3.2). Returns one circle per fireball, in
   * the order of this.fireballs: { x, z } world centre, r = radius of the fire front on the
   * ground (0 = not born yet), ground = false for the jet through the ceiling (no hazard).
   */
  fireZones(tx) {
    const radii = [
      3.2 * Math.min(1.55, 0.2 + 0.42 * tx), // core over the coffee table
      Math.min(9.2, 3.4 * Math.max(0, tx - 0.25)), // out of the patio opening, across the deck
      Math.min(3.2, 1.6 * Math.max(0, tx - 0.3)), // living-room window
      Math.min(2.8, 1.4 * Math.max(0, tx - 0.35)), // front window
      Math.min(4.5, 2.2 * Math.max(0, tx - 0.2)), // through the ceiling
    ];
    return this.fireballs.map((ball, i) => ({ x: ball.mesh.position.x, z: ball.mesh.position.z, r: radii[i], ground: i !== 4 }));
  }

  /** Show the explosion as it is `tx` seconds after ignition (see fireZones). */
  setExplosionTime(tx) {
    this.fireGroup.visible = true;
    this.fireCollider.enabled = false; // chapter 2 tests the fire itself (the lamp lets you in)
    const zones = this.fireZones(tx);
    this.fireballs.forEach((ball, i) => {
      ball.baseFrozenTime ??= ball.frozenTime;
      ball.frozen = true;
      ball.frozenTime = ball.baseFrozenTime + tx * 0.9; // the flames boil forward with the clock
      ball.mat.side = THREE.DoubleSide; // the player may stand inside
      const scale = zones[i].r / ball.mesh.geometry.parameters.radius;
      ball.mesh.visible = scale > 0.02;
      ball.mesh.scale.setScalar(Math.max(0.001, scale));
    });
    this.debris.setProgress(Math.min(1, 0.02 + tx * 0.22));
    this.fireLight.intensity = 24 + Math.min(1, tx * 2) * 50 + tx * 22;
  }

  /** Per-frame update; `time` is the world clock in seconds (drives the fireball shaders). */
  update(time) {
    for (const ball of this.fireballs) {
      ball.update(time);
    }
  }
}
