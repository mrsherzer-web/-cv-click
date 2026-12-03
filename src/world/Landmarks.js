/**
 * Landmarks: the village's public buildings and points of interest outside
 * the residential plots. Grocery, community centre (matnas), synagogue, youth
 * club, water tower with a climbable ladder, the western lookout, the stone
 * circle with its fire pit, the old ruins with a cistern, and the tin shed
 * with two rusty scooter wrecks.
 *
 * Everything is emitted once, in the constructor, into the shared BuildCtx:
 * static geometry goes into the per-material GeoBuilders (ctx.g(mat, era)),
 * one-off textured meshes through ctx.addMesh, collision into ctx.colliders
 * and light sources through ctx.emitter. Nothing is rebuilt at runtime;
 * update() only blinks the water-tower beacon.
 *
 * Conventions
 *  - Sites come from PLACES (Layout.js): world metres on the x/z plane, y up.
 *  - A "frame" is {x, z, rot, y}: world origin, yaw and floor height of a
 *    structure. Frame-local coords are lx (along the front), ly (up) and lz
 *    (out of the front: the door side of a building is +lz).
 *    BuildCtx.local(x, z, rot, lx, lz) converts them to world [wx, wz], and a
 *    GeoBuilder aimed with setTransform(x, y, z, rot) takes them directly.
 *  - Era layers: 'both' is always visible, 'past' is shown in the prologue
 *    and the past, 'present' only in the present.
 *  - setColor takes RGB multipliers. On the unlit "bulb" material values
 *    above 1 are HDR glow and values near 0 read as an unlit pane.
 *  - Each rng(seed) is deterministic and the order of its calls is part of
 *    the look, so statements that draw random numbers must keep their order.
 */
import * as THREE from 'three';
import { rng } from '../core/utils.js';
import { PLACES } from './Layout.js';
import { BuildCtx } from './BuildCtx.js';

// Yaw that points a structure's local +z (its front) along a PLACES 'face' direction [dx, dz].
const faceYaw = (dir) => Math.atan2(dir[0], dir[1]);

export class Landmarks {
  /**
   * Builds every landmark straight into the shared build context.
   * @param {BuildCtx} ctx  heightmap, geometry builders, textures and colliders of the world being built
   */
  constructor(ctx) {
    this.ctx = ctx;
    // Climbable ladders, read by Player (record shape: see waterTower()).
    this.ladders = [];
    // Named world positions {x, z, y?, rot?} for Story and Game; World merges them into world.spots.
    this.spots = {};
    // Per-frame callbacks (time in seconds), run by update().
    this.animated = [];
    this.grocery();
    this.matnas();
    this.synagogue();
    this.youthClub();
    this.waterTower();
    this.lookout();
    this.stoneCircle();
    this.ruins();
    this.shed();
  }

  /**
   * Generic flat-roofed public building: wall block, stone plinth, roof
   * parapet, optional window grid, and on the front (+lz) face a door with a
   * canopy and a porch light. Adds one box collider for the whole volume.
   *
   * @param place  PLACES entry {x, z, w, d, face}: centre, footprint width (along lx) and depth (along lz), facing direction
   * @param opts   h: wall height in metres; mat: wall material name; tint: wall colour;
   *               windows: add the window grid; floors: number of window rows (3.2 m apart);
   *               doorAt: lx of the door centre on the front wall;
   *               name: collider tag, and key of the spot registered 1 m in front of the door
   * @returns the building frame plus its size: {x, z, rot, y, W, D, h}
   */
  building(place, { h: height = 4, mat: wallMat = 'plaster', tint = [0.93, 0.9, 0.84], windows = true, floors = 1, doorAt = 0, name = '' } = {}) {
    const ctx = this.ctx;
    const rot = faceYaw(place.face);
    const frame = {
      x: place.x,
      z: place.z,
      rot,
    };
    // Floor level is 5 cm above the ground at the centre. ctx.place() aims the
    // builders at ground level, so they are re-aimed at the floor right after.
    frame.y = ctx.place(place.x, place.z, rot, [wallMat, 'concrete', 'window', 'trim', 'stone', 'bulb']) + 0.05;
    for (const matName of [wallMat, 'concrete', 'window', 'trim', 'stone', 'bulb']) {
      ctx.g(matName).setTransform(place.x, frame.y, place.z, rot);
    }
    const width = place.w;
    const depth = place.d;
    // Wall block.
    const wallGeo = ctx.g(wallMat);
    wallGeo.setColor(...tint);
    wallGeo.box(0, height / 2, 0, width, height, depth, {
      uvs: 0.5,
    });
    // Stone plinth reaching 2.9 m below the floor, so the building never floats on sloping ground.
    const stoneGeo = ctx.g('stone');
    stoneGeo.setColor(0.8, 0.76, 0.68);
    stoneGeo.box(0, -1.4, 0, width + 0.3, 3, depth + 0.3, {
      top: false,
    });
    // Roof parapet: four strips, 0.6 m high, along the wall tops.
    const concreteGeo = ctx.g('concrete');
    concreteGeo.setColor(0.86, 0.85, 0.82);
    concreteGeo.box(0, height + 0.3, depth / 2 - 0.1, width, 0.6, 0.2);
    concreteGeo.box(0, height + 0.3, -depth / 2 + 0.1, width, 0.6, 0.2);
    concreteGeo.box(width / 2 - 0.1, height + 0.3, 0, 0.2, 0.6, depth - 0.4);
    concreteGeo.box(-width / 2 + 0.1, height + 0.3, 0, 0.2, 0.6, depth - 0.4);
    if (windows) {
      // Window grid. Each pane is a 1.4 x 1.4 m quad 3 cm proud of the wall, with a
      // random lit flag (the aLit vertex attribute) and one of two quadrants of the
      // window atlas. The rng is seeded from the site position, so the pattern is stable.
      const windowGeo = ctx.g('window');
      windowGeo.setColor(1, 1, 1);
      const rand = rng(Math.floor(place.x * 13 + place.z * 7));
      // One window per 3 m of wall, after reserving 1 m at each corner.
      const windowsAlong = (wallLen) => Math.max(1, Math.floor((wallLen - 2) / 3));
      for (let floor = 0; floor < floors; floor++) {
        // Bottom and top edge of this row of panes.
        const sillY = floor * 3.2 + 1;
        const headY = sillY + 1.4;
        // [axis the wall runs along, side of the centre it is on, its length, its distance from the centre]
        for (const [axis, side, wallLen, wallDist] of [
          ['x', 1, width, depth / 2],
          ['x', -1, width, depth / 2],
          ['z', 1, depth, width / 2],
          ['z', -1, depth, width / 2],
        ]) {
          const count = windowsAlong(wallLen);
          for (let i = 0; i < count; i++) {
            const along = ((i + 0.5) / count - 0.5) * (wallLen - 2);
            // Keep the ground floor of the front wall clear around the door.
            if (axis === 'x' && side > 0 && floor === 0 && Math.abs(along - doorAt) < 1.8) {
              continue;
            }
            windowGeo.setExtra(0, +!!rand.chance(0.5));
            const atlasUvs = rand.chance(0.5)
              ? [
                  [0.01, 0.01],
                  [0.49, 0.01],
                  [0.49, 0.49],
                  [0.01, 0.49],
                ]
              : [
                  [0.51, 0.51],
                  [0.99, 0.51],
                  [0.99, 0.99],
                  [0.51, 0.99],
                ];
            const paneDist = wallDist + 0.03;
            // Vertex order flips with the side so that every pane faces outwards.
            if (axis === 'x') {
              const paneZ = side * paneDist;
              if (side > 0) {
                windowGeo.quad(
                  [along - 0.7, sillY, paneZ],
                  [along + 0.7, sillY, paneZ],
                  [along + 0.7, headY, paneZ],
                  [along - 0.7, headY, paneZ],
                  ...atlasUvs,
                );
              } else {
                windowGeo.quad(
                  [along + 0.7, sillY, paneZ],
                  [along - 0.7, sillY, paneZ],
                  [along - 0.7, headY, paneZ],
                  [along + 0.7, headY, paneZ],
                  ...atlasUvs,
                );
              }
            } else {
              const paneX = side * paneDist;
              if (side > 0) {
                windowGeo.quad(
                  [paneX, sillY, along + 0.7],
                  [paneX, sillY, along - 0.7],
                  [paneX, headY, along - 0.7],
                  [paneX, headY, along + 0.7],
                  ...atlasUvs,
                );
              } else {
                windowGeo.quad(
                  [paneX, sillY, along - 0.7],
                  [paneX, sillY, along + 0.7],
                  [paneX, headY, along + 0.7],
                  [paneX, headY, along - 0.7],
                  ...atlasUvs,
                );
              }
            }
          }
        }
      }
    }
    // Door: a dark 1.8 x 2.3 m panel on the front wall.
    const trimGeo = ctx.g('trim');
    trimGeo.setColor(0.18, 0.2, 0.22);
    trimGeo.quad(
      [doorAt - 0.9, 0.02, depth / 2 + 0.02],
      [doorAt + 0.9, 0.02, depth / 2 + 0.02],
      [doorAt + 0.9, 2.3, depth / 2 + 0.02],
      [doorAt - 0.9, 2.3, depth / 2 + 0.02],
    );
    // Concrete canopy over the door.
    concreteGeo.setColor(0.8, 0.79, 0.76);
    concreteGeo.box(doorAt, 2.6, depth / 2 + 0.7, 3, 0.15, 1.4);
    // Light fitting under the canopy (only its underside is emitted) and the light
    // source 1 m in front of the door. With the default emitter eras it is lit in
    // the past and off in the present.
    const bulbGeo = ctx.g('bulb');
    bulbGeo.setColor(3, 2.7, 2.2);
    bulbGeo.box(doorAt, 2.5, depth / 2 + 0.9, 0.5, 0.04, 0.2, {
      top: false,
      bottom: true,
      front: false,
      back: false,
      left: false,
      right: false,
    });
    const [doorWx, doorWz] = BuildCtx.local(place.x, place.z, rot, doorAt, depth / 2 + 1);
    ctx.emitter(doorWx, frame.y + 2.4, doorWz, 0xffe2b8, 0.8, 14);
    // One solid box (half extents) for the whole building, up to the top of the parapet.
    ctx.colliders.box(place.x, place.z, width / 2, depth / 2, rot, frame.y - 3, frame.y + height + 0.6, {
      tag: name || 'building',
    });
    // Story spot: the point 1 m in front of the door.
    if (name) {
      this.spots[name] = {
        x: doorWx,
        z: doorWz,
        y: frame.y,
        rot,
      };
    }
    return {
      ...frame,
      W: width,
      D: depth,
      h: height,
    };
  }

  /**
   * Hangs a text sign: a width x height metre plane at frame-local (lx, ly, lz),
   * facing the frame's +lz. `opts` is passed to ctx.tex.sign (w, h, bg, fg,
   * border, size, ...) and may also carry glow (emissive intensity, makes the
   * sign self-lit) and flip (face -lz instead). Returns the mesh.
   */
  sign(frame, lx, ly, lz, text, opts = {}, width = 3, height = 0.75, era = 'both') {
    const ctx = this.ctx;
    const tex = ctx.tex.sign(text, opts);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.6,
      emissive: 0xffffff,
      emissiveMap: tex,
      emissiveIntensity: opts.glow ?? 0,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
    const [wx, wz] = BuildCtx.local(frame.x, frame.z, frame.rot, lx, lz);
    mesh.position.set(wx, frame.y + ly, wz);
    mesh.rotation.y = frame.rot + (opts.flip ? Math.PI : 0);
    ctx.addMesh(mesh, era);
    return mesh;
  }

  /** Grocery ("מכולת קציר"): lit shopfront in the past, dark and shuttered in the present. */
  grocery() {
    const place = PLACES.grocery;
    const frame = this.building(place, {
      h: 4.2,
      tint: [0.95, 0.93, 0.88],
      windows: false,
      doorAt: 3.5,
      name: 'grocery',
    });
    const ctx = this.ctx;
    // Shop window, 8 x 2.4 m, left of the door: glowing cool white in the past, near black in the present.
    for (const era of ['past', 'present']) {
      const shopWindowGeo = ctx.g('bulb', era);
      shopWindowGeo.setTransform(frame.x, frame.y, frame.z, frame.rot);
      shopWindowGeo.setColor(...(era === 'past' ? [2.2, 2.35, 2.3] : [0.015, 0.016, 0.02]));
      shopWindowGeo.quad(
        [-6.2, 0.5, place.d / 2 + 0.02],
        [1.8, 0.5, place.d / 2 + 0.02],
        [1.8, 2.9, place.d / 2 + 0.02],
        [-6.2, 2.9, place.d / 2 + 0.02],
      );
    }
    // Window frame: five mullions and a head rail.
    const trimGeo = ctx.g('trim');
    trimGeo.setTransform(frame.x, frame.y, frame.z, frame.rot);
    trimGeo.setColor(0.25, 0.27, 0.3);
    for (let i = 0; i <= 4; i++) {
      trimGeo.box(-6.2 + i * 2, 1.7, place.d / 2 + 0.06, 0.08, 2.5, 0.08);
    }
    trimGeo.box(-2.2, 2.95, place.d / 2 + 0.06, 8.2, 0.1, 0.1);
    // Present only: roller shutter pulled half-way down over the window.
    const shutterGeo = ctx.g('metal', 'present');
    shutterGeo.setTransform(frame.x, frame.y, frame.z, frame.rot);
    shutterGeo.setColor(0.8, 0.8, 0.8);
    shutterGeo.quad([-6.2, 1.4, place.d / 2 + 0.1], [1.8, 1.4, place.d / 2 + 0.1], [1.8, 3, place.d / 2 + 0.1], [-6.2, 3, place.d / 2 + 0.1]);
    this.sign(
      frame,
      -2,
      3.55,
      place.d / 2 + 0.05,
      'מכולת קציר',
      {
        w: 512,
        h: 112,
        bg: '#fbfaf5',
        fg: '#c0251c',
        border: '#c0251c',
        size: 70,
        glow: 0.35,
      },
      5,
      1.1,
    );
    // Forecourt furniture: three white plastic chairs (seat, backrest, four legs) around a table.
    const plainGeo = ctx.g('plain');
    plainGeo.setTransform(frame.x, frame.y, frame.z, frame.rot);
    plainGeo.setColor(0.94, 0.94, 0.92);
    for (const [chairX, chairZ] of [
      [4.6, 7.4],
      [6.2, 7],
      [5.4, 8.6],
    ]) {
      plainGeo.box(chairX, 0.45, chairZ, 0.5, 0.05, 0.5);
      plainGeo.box(chairX, 0.75, chairZ - 0.24, 0.5, 0.55, 0.04);
      for (const legDx of [-0.22, 0.22]) {
        for (const legDz of [-0.22, 0.22]) {
          plainGeo.box(chairX + legDx, 0.22, chairZ + legDz, 0.04, 0.45, 0.04);
        }
      }
    }
    // Table top and its single leg.
    plainGeo.box(5.4, 0.72, 7.8, 0.9, 0.04, 0.9);
    plainGeo.box(5.4, 0.36, 7.8, 0.06, 0.72, 0.06);
    // Red drinks fridge standing left of the shop window.
    plainGeo.setColor(0.7, 0.08, 0.08);
    plainGeo.box(-6.9, 0.95, place.d / 2 + 0.5, 0.8, 1.9, 0.7);
    const [coolerX, coolerZ] = BuildCtx.local(frame.x, frame.z, frame.rot, -6.9, place.d / 2 + 0.5);
    ctx.colliders.box(coolerX, coolerZ, 0.4, 0.35, frame.rot, frame.y - 1, frame.y + 1.9);
    const [tableX, tableZ] = BuildCtx.local(frame.x, frame.z, frame.rot, 5.4, 7.8);
    ctx.colliders.circle(tableX, tableZ, 0.75, frame.y - 1, frame.y + 0.75, {
      noStand: true,
    });
    // Standing point 1.4 m in front of the door. The reduce turns [wx, wz] into {x, z}.
    this.spots.groceryDoor = {
      ...BuildCtx.local(frame.x, frame.z, frame.rot, 3.5, place.d / 2 + 1.4).reduce((spot, coord, i) => {
        spot[i ? 'z' : 'x'] = coord;
        return spot;
      }, {}),
      y: frame.y,
      rot: frame.rot,
    };
  }

  /** Community centre ("מתנ״ס קציר"): two-storey block with a painted mural on one side wall. */
  matnas() {
    const place = PLACES.matnas;
    const frame = this.building(place, {
      h: 7,
      floors: 2,
      tint: [0.96, 0.9, 0.74],
      doorAt: 0,
      name: 'matnas',
    });
    this.sign(
      frame,
      0,
      6.2,
      place.d / 2 + 0.05,
      'מתנ״ס קציר',
      {
        w: 512,
        h: 112,
        bg: '#2a5aa8',
        fg: '#ffffff',
        border: '#ffffff',
        size: 64,
      },
      4.4,
      0.95,
    );
    // Mural texture: coloured circles on cream with the word "ביחד" ("together").
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const g = canvas.getContext('2d');
    const rand = rng(55);
    g.fillStyle = '#f3e6c4';
    g.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 26; i++) {
      g.fillStyle = rand.pick(['#e2533a', '#f2a93b', '#3a9ad9', '#58a55c', '#8e5bb5', '#f7d14c']);
      g.beginPath();
      g.arc(rand() * 512, rand() * 256, 20 + rand() * 60, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = 'rgba(30,30,40,0.85)';
    g.font = '700 86px Heebo, Arial';
    g.textAlign = 'center';
    g.direction = 'rtl';
    g.fillText('ביחד', 256, 160);
    const muralTex = this.ctx.tex.canvasTexture(canvas);
    const mural = new THREE.Mesh(
      new THREE.PlaneGeometry(10, 5),
      new THREE.MeshStandardMaterial({
        map: muralTex,
        roughness: 0.9,
      }),
    );
    // 10 x 5 m plane on the +lx side wall, turned to face outwards.
    const [muralX, muralZ] = BuildCtx.local(frame.x, frame.z, frame.rot, place.w / 2 + 0.04, 0);
    mural.position.set(muralX, frame.y + 3.4, muralZ);
    mural.rotation.y = frame.rot + Math.PI / 2;
    this.ctx.addMesh(mural);
  }

  /** Synagogue ("בית כנסת"): stone hall with a gabled roof, tall side windows and a Star of David over the door. */
  synagogue() {
    const place = PLACES.synagogue;
    const frame = this.building(place, {
      h: 6,
      mat: 'stone',
      tint: [1, 0.97, 0.9],
      windows: false,
      doorAt: 0,
      name: 'synagogue',
    });
    const ctx = this.ctx;
    // Gabled roof: two slopes rising from the eaves (0.5 m overhang) to a ridge that runs along lx.
    const roofGeo = ctx.g('roof');
    roofGeo.setTransform(frame.x, frame.y, frame.z, frame.rot);
    roofGeo.setColor(0.9, 0.9, 0.9);
    const roofW = place.w + 1;
    const roofD = place.d + 1;
    const eaveY = 6.2;
    roofGeo.quad(
      [-roofW / 2, eaveY, roofD / 2],
      [roofW / 2, eaveY, roofD / 2],
      [roofW / 2, 8.8, 0],
      [-roofW / 2, 8.8, 0],
      [0, 0],
      [roofW * 0.36, 0],
      [roofW * 0.36, 2],
      [0, 2],
    );
    roofGeo.quad(
      [roofW / 2, eaveY, -roofD / 2],
      [-roofW / 2, eaveY, -roofD / 2],
      [-roofW / 2, 8.8, 0],
      [roofW / 2, 8.8, 0],
      [0, 0],
      [roofW * 0.36, 0],
      [roofW * 0.36, 2],
      [0, 2],
    );
    // Stone gable triangles closing both ends under the roof.
    const stoneGeo = ctx.g('stone');
    stoneGeo.setTransform(frame.x, frame.y, frame.z, frame.rot);
    stoneGeo.setColor(1, 0.97, 0.9);
    stoneGeo.tri([-place.w / 2, 6, -place.d / 2], [-place.w / 2, 6, place.d / 2], [-place.w / 2, 8.6, 0]);
    stoneGeo.tri([place.w / 2, 6, place.d / 2], [place.w / 2, 6, -place.d / 2], [place.w / 2, 8.6, 0]);
    // Three tall windows in each side wall: warm glow in the past, dark in the present.
    for (const era of ['past', 'present']) {
      const litGeo = ctx.g('bulb', era);
      litGeo.setTransform(frame.x, frame.y, frame.z, frame.rot);
      litGeo.setColor(...(era === 'past' ? [2, 1.4, 0.7] : [0.02, 0.015, 0.01]));
      for (const side of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          const lz = -place.d / 2 + 2 + i * 3;
          const lx = side * (place.w / 2 + 0.02);
          if (side > 0) {
            litGeo.quad([lx, 1.2, lz + 0.5], [lx, 1.2, lz - 0.5], [lx, 4.2, lz - 0.5], [lx, 4.2, lz + 0.5]);
          } else {
            litGeo.quad([lx, 1.2, lz - 0.5], [lx, 1.2, lz + 0.5], [lx, 4.2, lz + 0.5], [lx, 4.2, lz - 0.5]);
          }
        }
      }
    }
    // No effect: this Shape is created and dropped.
    new THREE.Shape();
    // Equilateral triangle (circumradius 0.9 m) with its first corner at startAngle.
    const triangleShape = (startAngle) => {
      const shape = new THREE.Shape();
      for (let i = 0; i < 3; i++) {
        const angle = startAngle + (i * 2 * Math.PI) / 3;
        if (i) {
          shape.lineTo(Math.cos(angle) * 0.9, Math.sin(angle) * 0.9);
        } else {
          shape.moveTo(Math.cos(angle) * 0.9, Math.sin(angle) * 0.9);
        }
      }
      return shape;
    };
    // Star of David above the door: an upward and a downward triangle overlaid. Glowing (HDR colour), past layer only.
    const starMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(2.2, 1.6, 0.7),
      side: THREE.DoubleSide,
    });
    for (const startAngle of [Math.PI / 2, -Math.PI / 2]) {
      const triangle = new THREE.Mesh(new THREE.ShapeGeometry(triangleShape(startAngle)), starMat);
      const [starX, starZ] = BuildCtx.local(frame.x, frame.z, frame.rot, 0, place.d / 2 + 0.03);
      triangle.position.set(starX, frame.y + 4.6, starZ);
      triangle.rotation.y = frame.rot;
      ctx.addMesh(triangle, 'past');
    }
    this.sign(
      frame,
      0,
      3.1,
      place.d / 2 + 0.05,
      'בית כנסת',
      {
        w: 512,
        h: 112,
        bg: '#e9dcc0',
        fg: '#3b2a14',
        border: '#3b2a14',
        size: 64,
      },
      2.6,
      0.6,
    );
  }

  /** Youth club ("מועדון הנוער"): low blue building with a graffiti banner on the front wall. */
  youthClub() {
    const place = PLACES.youthClub;
    const frame = this.building(place, {
      h: 3.6,
      tint: [0.42, 0.62, 0.78],
      doorAt: -3,
      name: 'youthClub',
    });
    // Graffiti texture: random spray-paint curves under an outlined yellow title.
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 160;
    const g = canvas.getContext('2d');
    const rand = rng(77);
    g.fillStyle = '#5d93b8';
    g.fillRect(0, 0, 512, 160);
    for (let i = 0; i < 14; i++) {
      g.strokeStyle = rand.pick(['#ff4f8b', '#ffe14d', '#38e0a5', '#ffffff', '#ff8c2b']);
      g.lineWidth = 6 + rand() * 10;
      g.beginPath();
      g.moveTo(rand() * 512, rand() * 160);
      g.bezierCurveTo(rand() * 512, rand() * 160, rand() * 512, rand() * 160, rand() * 512, rand() * 160);
      g.stroke();
    }
    g.font = '900 64px Heebo, Arial';
    g.textAlign = 'center';
    g.direction = 'rtl';
    g.lineWidth = 8;
    g.strokeStyle = '#111';
    g.strokeText('מועדון הנוער', 256, 100);
    g.fillStyle = '#ffe14d';
    g.fillText('מועדון הנוער', 256, 100);
    const graffitiTex = this.ctx.tex.canvasTexture(canvas);
    const graffiti = new THREE.Mesh(
      new THREE.PlaneGeometry(9, 2.8),
      new THREE.MeshStandardMaterial({
        map: graffitiTex,
        roughness: 0.9,
      }),
    );
    // 9 x 2.8 m plane on the front wall, right of the door.
    const [graffitiX, graffitiZ] = BuildCtx.local(frame.x, frame.z, frame.rot, 2.2, place.d / 2 + 0.04);
    graffiti.position.set(graffitiX, frame.y + 1.9, graffitiZ);
    graffiti.rotation.y = frame.rot;
    this.ctx.addMesh(graffiti);
    // Replaces the door-front spot that building() registered with the building centre.
    this.spots.youthClub = {
      x: frame.x,
      z: frame.z,
      y: frame.y,
      rot: frame.rot,
    };
  }

  /**
   * Water tower: a 24 m concrete shaft with a railed roof deck, two antenna
   * masts, a blinking red beacon and a caged ladder on its +z side. In the
   * present the lowest 5.6 m of the ladder has broken off, so it cannot be
   * grabbed from the ground. The tower is not rotated: local axes are world axes.
   */
  waterTower() {
    const ctx = this.ctx;
    const place = PLACES.waterTower;
    const baseY = ctx.hm.heightAt(place.x, place.z) + 0.1;
    // Shaft radius at the ground; it tapers to 3.35 m at the top.
    const radius = 3.6;
    const concreteGeo = ctx.g('concrete');
    concreteGeo.setTransform(place.x, baseY, place.z, 0);
    concreteGeo.setColor(0.8, 0.79, 0.76);
    // Footing collar (radius + 0.2), sunk 2 m into the ground.
    concreteGeo.cylinder(0, -2, 0, 3.8000000000000003, 2.2, 20, {
      top: false,
      uvs: 0.4,
    });
    // Main shaft. Its top cap, 24 m up, is the roof deck.
    concreteGeo.cylinder(0, 0, 0, radius, 24, 20, {
      top: true,
      uvs: 0.4,
      r2: 3.35,
    });
    // Darker band below the rim.
    concreteGeo.setColor(0.7, 0.69, 0.66);
    concreteGeo.cylinder(0, 22.4, 0, 3.75, 0.3, 20, {
      top: true,
      uvs: 0.4,
    });
    const trimGeo = ctx.g('trim');
    trimGeo.setTransform(place.x, baseY, place.z, 0);
    trimGeo.setColor(0.35, 0.37, 0.4);
    // Deck railing: 24 posts joined by a top rail. Each rail piece is a box that
    // is long in z, yawed to lie along the tangent at its segment's mid angle.
    const railR = 3.2;
    for (let i = 0; i < 24; i++) {
      const a0 = (i / 24) * Math.PI * 2;
      trimGeo.box(Math.cos(a0) * railR, 24.55, Math.sin(a0) * railR, 0.05, 1.1, 0.05);
      const a1 = ((i + 1) / 24) * Math.PI * 2;
      const midX = Math.cos((a0 + a1) / 2) * railR;
      const midZ = Math.sin((a0 + a1) / 2) * railR;
      trimGeo.boxR(midX, 25.08, midZ, 0.05, 0.05, railR * 0.27, -(a0 + a1) / 2);
      // Every segment collides except the one that starts at +z (angle PI/2), above the ladder.
      if (!(Math.abs(Math.atan2(Math.sin(a0 - Math.PI / 2), Math.cos(a0 - Math.PI / 2))) < 0.2)) {
        ctx.colliders.box(place.x + midX, place.z + midZ, 0.04, railR * 0.14, -(a0 + a1) / 2, baseY + 24 - 0.2, baseY + 24 + 1.1, {
          tag: 'railing',
          noStand: true,
        });
      }
    }
    // Two antenna masts on the deck; the taller one carries a panel antenna.
    trimGeo.setColor(0.6, 0.6, 0.62);
    trimGeo.box(1.2, 26, -1.2, 0.08, 4, 0.08);
    trimGeo.box(-1.4, 25.5, 0.6, 0.08, 3, 0.08);
    trimGeo.setColor(0.85, 0.85, 0.85);
    trimGeo.box(1.2, 27.2, -1.05, 0.25, 1.2, 0.12);
    // Red aircraft-warning beacon on top of the tall mast (HDR colour).
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 8, 6),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(6, 0.3, 0.2),
      }),
    );
    beacon.position.set(place.x + 1.2, baseY + 24 + 4.1, place.z - 1.2);
    beacon.userData.blink = true;
    ctx.addMesh(beacon);
    // Blink: on for about 40% of a 2.9 s cycle.
    this.animated.push((time) => {
      beacon.visible = Math.sin(time * 2.2) > 0.3;
    });
    // Ladder on the +z face, built once per era. ladderZ is the local z of its stiles, just outside the shaft.
    const ladderZ = 3.72;
    for (const era of ['past', 'present']) {
      const ladderGeo = ctx.g('trim', era);
      ladderGeo.setTransform(place.x, baseY, place.z, 0);
      ladderGeo.setColor(0.45, 0.42, 0.38);
      // Height at which the surviving ladder starts.
      const bottomY = era === 'past' ? 0 : 5.6;
      // Two stiles ending 1 m above the deck, then a rung every 32 cm.
      ladderGeo.box(-0.28, (bottomY + 24) / 2 + 0.5, ladderZ, 0.05, 24 - bottomY + 1, 0.05);
      ladderGeo.box(0.28, (bottomY + 24) / 2 + 0.5, ladderZ, 0.05, 24 - bottomY + 1, 0.05);
      for (let rungY = bottomY + 0.3; rungY < 25; rungY += 0.32) {
        ladderGeo.box(0, rungY, ladderZ, 0.56, 0.035, 0.035);
      }
      // A snapped stile and a dangling rung just below the break.
      if (era === 'present') {
        ladderGeo.boxR(-0.4, 4.8, 3.97, 0.05, 1.6, 0.05, 0.5);
        ladderGeo.boxR(0.1, 4.6, 4.07, 0.56, 0.035, 0.035, -0.6);
      }
      // Safety-cage hoops every 2.5 m from 8 m up: half rings of small blocks bulging away from the shaft.
      for (let hoopY = 8; hoopY < 24; hoopY += 2.5) {
        if (era !== 'present' || !(hoopY < 6)) {
          for (let i = 0; i < 8; i++) {
            const angle = (i / 8) * Math.PI;
            ladderGeo.box(Math.cos(angle) * 0.45, hoopY, 3.77 + Math.sin(angle) * 0.45, 0.04, 0.04, 0.04);
          }
        }
      }
    }
    // The shaft is one solid cylinder; its top is the deck the player stands on.
    ctx.colliders.circle(place.x, place.z, radius, baseY - 3, baseY + 24, {
      tag: 'waterTower',
    });
    // Ladder record read by Player. (x, z): where the climber hangs. (nx, nz):
    // outward normal; the player must face against it to grab on and is pushed
    // along it when stepping or jumping off. y0: lowest climbable height per era.
    // base / top: ground and deck heights. topExit: point on the deck the player
    // is moved to on reaching the top.
    this.ladders.push({
      x: place.x,
      z: place.z + ladderZ + 0.42,
      nx: 0,
      nz: 1,
      y0: {
        past: baseY,
        present: baseY + 5.6,
      },
      base: baseY,
      top: baseY + 24,
      topExit: {
        x: place.x,
        z: place.z + radius - 1.4,
      },
    });
    this.spots.waterTowerTop = {
      x: place.x - 0.8,
      z: place.z - 0.6,
      y: baseY + 24,
    };
    this.spots.waterTowerBase = {
      x: place.x,
      z: place.z + radius + 2,
      y: baseY,
    };
    // "No entry" plate at the foot of the tower, beside the ladder.
    const signTex = ctx.tex.sign('הכניסה אסורה', {
      w: 512,
      h: 128,
      bg: '#ffffff',
      fg: '#c01818',
      border: '#c01818',
      size: 64,
    });
    const signMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.2, 0.3),
      new THREE.MeshStandardMaterial({
        map: signTex,
      }),
    );
    signMesh.position.set(place.x + 0.9, baseY + 1.8, place.z + radius + 0.03);
    ctx.addMesh(signMesh);
  }

  /** Western lookout: curved railing, two benches, an orientation board and a binocular viewer. */
  lookout() {
    const ctx = this.ctx;
    const place = PLACES.lookout;
    const groundY = ctx.hm.heightAt(place.x, place.z);
    const trimGeo = ctx.g('trim');
    trimGeo.setTransform(place.x, groundY, place.z, 0);
    trimGeo.setColor(0.32, 0.34, 0.36);
    // Railing along a 137 degree arc centred on -x (the view side), in 18
    // segments. Posts follow the terrain; a segment's two rails sit at the height
    // of its first post.
    const railR = place.r - 0.4;
    for (let i = 0; i <= 18; i++) {
      const a0 = Math.PI * 0.62 + (i / 18) * Math.PI * 0.76;
      const postX = Math.cos(a0) * railR;
      const postZ = Math.sin(a0) * railR;
      // Ground height at the post, relative to the lookout centre.
      const postDy = ctx.hm.heightAt(place.x + postX, place.z + postZ) - groundY;
      trimGeo.box(postX, postDy + 0.55, postZ, 0.06, 1.1, 0.06);
      if (i < 18) {
        const a1 = Math.PI * 0.62 + ((i + 1) / 18) * Math.PI * 0.76;
        const midX = Math.cos((a0 + a1) / 2) * railR;
        const midZ = Math.sin((a0 + a1) / 2) * railR;
        // Straight-line distance between two neighbouring posts.
        const chord = railR * 2 * Math.sin((a1 - a0) / 2);
        trimGeo.boxR(midX, postDy + 1.08, midZ, 0.05, 0.05, chord, -(a0 + a1) / 2);
        trimGeo.boxR(midX, postDy + 0.6, midZ, 0.04, 0.04, chord, -(a0 + a1) / 2);
        ctx.colliders.box(place.x + midX, place.z + midZ, 0.05, chord / 2, -(a0 + a1) / 2, groundY + postDy - 1, groundY + postDy + 1.1, {
          tag: 'railing',
          seeThrough: true,
          noStand: true,
        });
      }
    }
    // Two benches facing the view (-x): seat, backrest and two legs each.
    const woodGeo = ctx.g('wood');
    for (const dz of [-4, 4]) {
      const benchX = place.x + 3;
      const benchZ = place.z + dz;
      const benchY = ctx.place(benchX, benchZ, -Math.PI / 2, ['wood', 'trim']);
      woodGeo.setColor(0.8, 0.68, 0.5);
      woodGeo.box(0, 0.45, 0, 1.9, 0.07, 0.46);
      woodGeo.box(0, 0.76, -0.25, 1.9, 0.32, 0.05);
      trimGeo.setColor(0.2, 0.2, 0.22);
      for (const legX of [-0.8, 0.8]) {
        trimGeo.box(legX, 0.22, 0, 0.07, 0.45, 0.42);
      }
      ctx.colliders.box(benchX, benchZ, 0.95, 0.28, -Math.PI / 2, benchY - 1, benchY + 0.5);
    }
    // Orientation board texture: sky gradient, a line of hills, a strip of sea and
    // the names of what can be seen (the Mediterranean, Hadera, Caesarea, Harish,
    // Ramat Menashe, the Orot Rabin power station).
    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 256;
    const g = canvas.getContext('2d');
    const gradient = g.createLinearGradient(0, 0, 0, 256);
    gradient.addColorStop(0, '#cfe1ec');
    gradient.addColorStop(0.55, '#f2e9d2');
    gradient.addColorStop(1, '#c7b98f');
    g.fillStyle = gradient;
    g.fillRect(0, 0, 768, 256);
    g.fillStyle = '#7f9a6b';
    g.beginPath();
    g.moveTo(0, 180);
    for (let x = 0; x <= 768; x += 32) {
      g.lineTo(x, 170 + Math.sin(x * 0.02) * 12 + Math.sin(x * 0.07) * 5);
    }
    g.lineTo(768, 256);
    g.lineTo(0, 256);
    g.fill();
    g.fillStyle = '#3f6c8f';
    g.fillRect(0, 128, 768, 10);
    g.fillStyle = '#1d2b36';
    g.font = '700 30px Heebo, Arial';
    g.textAlign = 'center';
    g.direction = 'rtl';
    g.fillText('תצפית קציר', 384, 40);
    g.font = '500 20px Heebo, Arial';
    // Place names, each with a small tick below it.
    for (const [label, x, y] of [
      ['הים התיכון', 384, 118],
      ['חדרה', 200, 160],
      ['קיסריה', 560, 150],
      ['חריש', 300, 200],
      ['רמת מנשה', 680, 200],
      ['אורות רבין', 110, 118],
    ]) {
      g.fillText(label, x, y);
      g.fillRect(x - 1, y + 6, 2, 14);
    }
    const panelTex = ctx.tex.canvasTexture(canvas);
    // The board on its two posts. The plane is turned PI relative to the yaw used for the posts.
    const panelX = place.x - 6;
    const panelZ = place.z - 9.5;
    const panelY = ctx.place(panelX, panelZ, -Math.PI / 2 - 0.4, ['trim']);
    trimGeo.setColor(0.3, 0.32, 0.34);
    trimGeo.box(-1.4, 0.7, 0, 0.08, 1.4, 0.08);
    trimGeo.box(1.4, 0.7, 0, 0.08, 1.4, 0.08);
    const panel = new THREE.Mesh(
      new THREE.PlaneGeometry(3, 1),
      new THREE.MeshStandardMaterial({
        map: panelTex,
        roughness: 0.7,
      }),
    );
    panel.position.set(panelX, panelY + 1.35, panelZ);
    panel.rotation.y = -Math.PI / 2 - 0.4 + Math.PI;
    panel.rotation.x = 0;
    ctx.addMesh(panel);
    ctx.colliders.box(panelX, panelZ, 1.5, 0.1, -Math.PI / 2 - 0.4, panelY - 1, panelY + 1.9);
    // Binocular viewer: green post and head with two dark lens barrels pointing at the view.
    const [binoX, binoZ] = [place.x - 10.5, place.z + 1];
    const binoY = ctx.place(binoX, binoZ, -Math.PI / 2, ['trim']);
    trimGeo.setColor(0.15, 0.4, 0.3);
    trimGeo.cylinder(0, 0, 0, 0.1, 1.1, 8);
    trimGeo.box(0, 1.25, 0, 0.5, 0.3, 0.35);
    trimGeo.setColor(0.1, 0.1, 0.1);
    trimGeo.box(-0.12, 1.28, 0.2, 0.12, 0.12, 0.15);
    trimGeo.box(0.12, 1.28, 0.2, 0.12, 0.12, 0.15);
    ctx.colliders.circle(binoX, binoZ, 0.3, binoY - 1, binoY + 1.4, {
      noStand: true,
    });
    this.spots.binoculars = {
      x: binoX,
      z: binoZ,
      y: binoY,
    };
    this.spots.lookout = {
      x: place.x,
      z: place.z,
      y: groundY,
    };
  }

  /** Stone circle: nine stone seats around a fire pit, with three low dry-stone wall fragments nearby. */
  stoneCircle() {
    const ctx = this.ctx;
    const place = PLACES.stoneCircle;
    const groundY = ctx.hm.heightAt(place.x, place.z);
    const stoneGeo = ctx.g('stone');
    const rand = rng(1982);
    // Sitting positions for the Story characters: {x, z, y: seat-top height, face: polar angle (atan2(dz, dx) style) towards the pit}.
    this.seats = [];
    // Seats on a 5.2 m ring, long side tangent to the circle: a block with a thinner cap slab.
    for (let i = 0; i < 9; i++) {
      const angle = (i / 9) * Math.PI * 2 + 0.2;
      const seatX = place.x + Math.cos(angle) * 5.2;
      const seatZ = place.z + Math.sin(angle) * 5.2;
      const rot = -angle - Math.PI / 2;
      const seatY = ctx.place(seatX, seatZ, rot, ['stone']);
      stoneGeo.setColor(1, 0.97, 0.9);
      const seatW = rand.range(1.4, 2.1);
      stoneGeo.box(0, 0.25, 0, seatW, 0.75, 0.9, {
        uvs: 0.35,
      });
      stoneGeo.box(0, 0.66, 0, seatW - 0.2, 0.1, 0.75, {
        uvs: 0.35,
      });
      ctx.colliders.box(seatX, seatZ, seatW / 2, 0.45, rot, seatY - 1, seatY + 0.62, {
        tag: 'seat',
      });
      this.seats.push({
        x: seatX - Math.cos(angle) * 0.05,
        z: seatZ - Math.sin(angle) * 0.05,
        y: seatY + 0.62,
        face: angle + Math.PI,
      });
    }
    // Fire pit: a ring of 14 small stones around a disc of ash.
    for (let i = 0; i < 14; i++) {
      const angle = (i / 14) * Math.PI * 2;
      const stoneX = place.x + Math.cos(angle) * 1.1;
      const stoneZ = place.z + Math.sin(angle) * 1.1;
      ctx.place(stoneX, stoneZ, -angle, ['stone']);
      stoneGeo.setColor(0.7, 0.66, 0.6);
      stoneGeo.box(0, 0.12, 0, 0.45, 0.3, 0.35, {
        uvs: 0.35,
      });
    }
    const plainGeo = ctx.g('plain');
    plainGeo.setTransform(place.x, groundY, place.z, 0);
    plainGeo.setColor(0.05, 0.045, 0.04);
    plainGeo.cylinder(0, 0, 0, 0.95, 0.08, 12, {
      top: true,
    });
    // Wall fragments as [offset x, offset z, length, yaw], made of 0.8 m blocks of random height.
    for (const [dx, dz, length, rot] of [
      [-9, 2, 6, 0.3],
      [-10, -3, 4, 1.7],
      [6, 9, 5, 0.9],
    ]) {
      const wallX = place.x + dx;
      const wallZ = place.z + dz;
      const wallY = ctx.place(wallX, wallZ, rot, ['stone']);
      for (let i = 0; i < length / 0.8; i++) {
        stoneGeo.setColor(rand.range(0.85, 1) * 0.9, rand.range(0.85, 1) * 0.85, rand.range(0.85, 1) * 0.76);
        const blockH = rand.range(0.3, 0.9);
        stoneGeo.box(-length / 2 + i * 0.8 + 0.4, blockH / 2 - 0.1, rand.range(-0.08, 0.08), 0.75, blockH, 0.6, {
          uvs: 0.35,
        });
      }
      ctx.colliders.box(wallX, wallZ, length / 2, 0.3, rot, wallY - 1, wallY + 0.7);
    }
    this.spots.firePit = {
      x: place.x,
      z: place.z,
      y: groundY,
    };
  }

  /** Old ruins: broken wall runs of a house footprint, a free-standing arch, a cistern and scattered rubble. */
  ruins() {
    const ctx = this.ctx;
    const place = PLACES.ruins;
    const rand = rng(333);
    const stoneGeo = ctx.g('stone');
    // Lays a row of roughly 0.9 m stone blocks from (x0, z0) to (x1, z1), given as
    // offsets from the site centre. Each block is seated on the terrain, gets a
    // random height in [minH, maxH] and its own collider.
    const wallRun = (x0, z0, x1, z1, minH, maxH) => {
      const length = Math.hypot(x1 - x0, z1 - z0);
      // Yaw that lays local +x along the run.
      const rot = Math.atan2(-(z1 - z0), x1 - x0);
      const segments = Math.max(1, Math.round(length / 0.9));
      for (let i = 0; i < segments; i++) {
        const t = (i + 0.5) / segments;
        const wx = place.x + x0 + (x1 - x0) * t;
        const wz = place.z + z0 + (z1 - z0) * t;
        const groundY = ctx.place(wx, wz, rot, ['stone']);
        const blockH = rand.range(minH, maxH);
        stoneGeo.setColor(rand.range(0.8, 1) * 0.86, rand.range(0.8, 1) * 0.8, rand.range(0.8, 1) * 0.7);
        stoneGeo.box(0, blockH / 2 - 0.2, 0, length / segments + 0.05, blockH + 0.2, 0.75, {
          uvs: 0.35,
        });
        ctx.colliders.box(wx, wz, length / segments / 2 + 0.02, 0.38, rot, groundY - 1, groundY + blockH - 0.2, {
          tag: 'ruin',
        });
      }
    };
    // Footprint: the long -z wall, a +x stub, the -x wall, half of the +z wall, an outer spur and an inner partition.
    wallRun(-7, -6, 5, -6, 0.6, 2.6);
    wallRun(5, -6, 5, -2.6, 0.5, 2.2);
    wallRun(-7, -6, -7, 6, 0.4, 1.8);
    wallRun(-7, 6, -1, 6, 0.3, 1.4);
    wallRun(5, 3, 9, 3, 0.3, 1);
    wallRun(-1, -6, -1, -1.8, 0.4, 1.6);
    // Rubble where the +x wall has collapsed (decorative, no colliders).
    for (let i = 0; i < 9; i++) {
      const dz = -2.4 + i * 0.62;
      const dx = 5 + rand.range(-0.8, 0.9);
      const wx = place.x + dx;
      const wz = place.z + dz;
      ctx.place(wx, wz, rand() * 3, ['stone']);
      stoneGeo.setColor(rand.range(0.85, 1) * 0.8, rand.range(0.85, 1) * 0.75, rand.range(0.85, 1) * 0.66);
      stoneGeo.box(0, 0.08, 0, rand.range(0.3, 0.6), rand.range(0.12, 0.28), rand.range(0.3, 0.55), {
        uvs: 0.35,
      });
    }
    // Arch standing in the line of the +z wall: two jambs and eleven voussoirs on a
    // 1.4 m semicircle. Only the jambs collide, so it can be walked through.
    const archX = place.x + 2;
    const archZ = place.z + 6;
    const archY = ctx.place(archX, archZ, 0, ['stone']);
    for (let i = 0; i <= 10; i++) {
      const angle = (i / 10) * Math.PI;
      stoneGeo.setColor(0.9, 0.84, 0.72);
      stoneGeo.boxR(Math.cos(angle) * 1.4, 2 + Math.sin(angle) * 1.4, 0, 0.45, 0.45, 0.7, 0, {
        uvs: 0.35,
      });
    }
    stoneGeo.box(-1.4, 1, 0, 0.6, 2, 0.75, {
      uvs: 0.35,
    });
    stoneGeo.box(1.4, 1, 0, 0.6, 2, 0.75, {
      uvs: 0.35,
    });
    ctx.colliders.box(archX - 1.4, archZ, 0.3, 0.38, 0, archY - 1, archY + 3.5);
    ctx.colliders.box(archX + 1.4, archZ, 0.3, 0.38, 0, archY - 1, archY + 3.5);
    // Cistern inside the footprint: stone rim, a black disc for the shaft and a plank lying across it.
    const cisternX = place.x - 3;
    const cisternZ = place.z + 1;
    const cisternY = ctx.place(cisternX, cisternZ, 0, ['stone', 'plain', 'wood']);
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2;
      stoneGeo.setColor(0.8, 0.76, 0.68);
      stoneGeo.boxR(Math.cos(angle) * 1.05, 0.2, Math.sin(angle) * 1.05, 0.6, 0.45, 0.35, -angle, {
        uvs: 0.35,
      });
    }
    const plainGeo = ctx.g('plain');
    plainGeo.setColor(0, 0, 0);
    plainGeo.cylinder(0, 0.03, 0, 0.85, 0.02, 12, {
      top: true,
    });
    const woodGeo = ctx.g('wood');
    woodGeo.setColor(0.55, 0.45, 0.32);
    woodGeo.boxR(0.5, 0.48, 0.2, 1.4, 0.06, 0.7, 0.4);
    ctx.colliders.circle(cisternX, cisternZ, 1.25, cisternY - 1, cisternY + 0.45, {
      tag: 'cistern',
      noStand: true,
    });
    this.spots.cistern = {
      x: cisternX,
      z: cisternZ,
      y: cisternY,
    };
    this.spots.ruins = {
      x: place.x,
      z: place.z,
      y: ctx.hm.heightAt(place.x, place.z),
    };
    // Loose field stones scattered around the site (no colliders).
    for (let i = 0; i < 18; i++) {
      const wx = place.x + rand.range(-12, 12);
      const wz = place.z + rand.range(-10, 12);
      ctx.place(wx, wz, rand() * 3, ['stone']);
      stoneGeo.setColor(0.85, 0.8, 0.7);
      stoneGeo.box(0, 0.15, 0, rand.range(0.4, 0.9), rand.range(0.25, 0.5), rand.range(0.3, 0.6), {
        uvs: 0.35,
      });
    }
  }

  /**
   * Tin shed where Omer hangs out: open-fronted lean-to with a workbench and a
   * bare bulb, barrels and tyres beside it, a tall hedge behind and two scooter
   * wrecks in front. Not rotated: local axes are world axes, the open side is +z.
   */
  shed() {
    const ctx = this.ctx;
    const place = PLACES.shed;
    const groundY = ctx.place(place.x, place.z, 0, ['metal', 'trim', 'wood', 'plain', 'concrete', 'bulb']);
    const metalGeo = ctx.g('metal');
    const trimGeo = ctx.g('trim');
    const woodGeo = ctx.g('wood');
    const plainGeo = ctx.g('plain');
    const concreteGeo = ctx.g('concrete');
    const wallH = 3.2;
    // Concrete floor slab.
    concreteGeo.setColor(0.6, 0.58, 0.55);
    concreteGeo.box(0, 0.05, 0, 8.4, 0.14, 6.4);
    // Sheet-metal back and side walls.
    metalGeo.setColor(0.75, 0.78, 0.74);
    metalGeo.box(0, wallH / 2, -3, 8, wallH, 0.06, {
      uvs: 0.4,
    });
    metalGeo.box(-4, wallH / 2, 0, 0.06, wallH, 6, {
      uvs: 0.4,
    });
    metalGeo.box(4, wallH / 2, 0, 0.06, wallH, 6, {
      uvs: 0.4,
    });
    // Mono-pitch roof sloping down to the back; the second quad is its underside.
    metalGeo.quad([-4.3, 3.7, 3.4], [4.3, 3.7, 3.4], [4.3, 3.1, -3.3], [-4.3, 3.1, -3.3]);
    metalGeo.quad([4.3, 3.68, 3.4], [-4.3, 3.68, 3.4], [-4.3, 3.08, -3.3], [4.3, 3.08, -3.3]);
    // Front corner posts.
    trimGeo.setColor(0.3, 0.3, 0.3);
    for (const postX of [-4, 4]) {
      trimGeo.box(postX, 1.8, 3, 0.12, 3.6, 0.12);
    }
    // Workbench along the back wall, two shelves beside it and a box on each shelf.
    woodGeo.setColor(0.7, 0.58, 0.42);
    woodGeo.box(-1.5, 0.9, -2.5, 3.2, 0.08, 0.8);
    for (const legX of [-3, 0]) {
      woodGeo.box(legX, 0.45, -2.5, 0.08, 0.9, 0.7);
    }
    woodGeo.box(2.8, 1.2, -2.65, 1.8, 0.05, 0.4);
    woodGeo.box(2.8, 1.9, -2.65, 1.8, 0.05, 0.4);
    plainGeo.setColor(0.6, 0.3, 0.15);
    plainGeo.box(2.4, 1.38, -2.65, 0.4, 0.3, 0.3);
    plainGeo.setColor(0.15, 0.3, 0.6);
    plainGeo.box(3.2, 2.05, -2.65, 0.5, 0.25, 0.3);
    // Bare bulb hanging on a wire; its light stays on in both eras (slightly dimmer in the present).
    const bulbGeo = ctx.g('bulb');
    bulbGeo.setColor(3, 2.4, 1.4);
    bulbGeo.box(0, 2.6, 0, 0.12, 0.16, 0.12);
    trimGeo.box(0, 2.9000000000000004, 0, 0.01, 0.5, 0.01);
    const [lampX, lampZ] = BuildCtx.local(place.x, place.z, 0, 0, 0);
    ctx.emitter(lampX, groundY + wallH - 0.7, lampZ, 0xffc98a, 0.9, 12, {
      past: 1,
      present: 0.8,
    });
    // Three blue barrels beside the shed.
    for (const [lx, lz] of [
      [5.5, 2.5],
      [6.3, 1.4],
      [5.2, 0.9],
    ]) {
      plainGeo.setColor(0.12, 0.3, 0.75);
      plainGeo.cylinder(lx, 0, lz, 0.32, 0.92, 12, {
        top: true,
      });
      const [barrelX, barrelZ] = BuildCtx.local(place.x, place.z, 0, lx, lz);
      ctx.colliders.circle(barrelX, barrelZ, 0.34, groundY - 1, groundY + 0.92);
    }
    // Stack of four tyres.
    plainGeo.setColor(0.04, 0.04, 0.04);
    for (let i = 0; i < 4; i++) {
      plainGeo.box(-5.2, 0.12 + i * 0.22, 2.2, 0.75, 0.2, 0.75);
    }
    // Overgrown hedge behind the shed: 90 random leafy blocks along z = -4.6, about
    // one in eight a pink blossom, behind a single 24 m long collider.
    const rand = rng(64);
    const hedgeGeo = ctx.g('plain');
    for (let i = 0; i < 90; i++) {
      const lx = rand.range(-12, 12);
      const ly = rand.range(0.2, 4.2);
      const lz = -4.6 + rand.range(-0.3, 0.3);
      const isFlower = rand.chance(0.12);
      hedgeGeo.setColor(...(isFlower ? [0.8, 0.2, 0.5] : [0.13 + rand() * 0.08, 0.25 + rand() * 0.12, 0.1 + rand() * 0.05]));
      hedgeGeo.boxR(lx, ly, lz, rand.range(0.6, 1.4), rand.range(0.5, 1.2), rand.range(0.3, 0.7), rand.range(-0.5, 0.5));
    }
    const [hedgeX, hedgeZ] = BuildCtx.local(place.x, place.z, 0, 0, -4.6);
    ctx.colliders.box(hedgeX, hedgeZ, 12, 0.6, 0, groundY - 1, groundY + 4.5);
    // Colliders for the three walls and the workbench. boxLocal takes the full width and depth and y offsets from the floor.
    const frame = {
      x: place.x,
      z: place.z,
      rot: 0,
      y: groundY,
    };
    ctx.boxLocal(frame, 0, -3, 8, 0.2, -1, wallH);
    ctx.boxLocal(frame, -4, 0, 0.2, 6, -1, wallH);
    ctx.boxLocal(frame, 4, 0, 0.2, 6, -1, wallH);
    ctx.boxLocal(frame, -1.5, -2.5, 3.2, 0.8, -1, 0.95);
    // Two scooter wrecks in front of the shed.
    this.rustyVespa(...BuildCtx.local(place.x, place.z, 0, -3.8, 4.2), 0.6);
    this.rustyVespa(...BuildCtx.local(place.x, place.z, 0, -6.3, 3), -0.3, true);
    this.spots.shed = {
      x: place.x,
      z: place.z,
      y: groundY,
      rot: 0,
    };
    // Omer's sitting spot beside the shed, at barrel-top height.
    this.spots.omerSeat = {
      ...BuildCtx.local(place.x, place.z, 0, 4.4, 1.6).reduce((spot, coord, i) => {
        spot[i ? 'z' : 'x'] = coord;
        return spot;
      }, {}),
      y: groundY + 0.92,
    };
    // Spawn pose of the rideable Vespa (entities/Vespa.js): position and yaw only, no y.
    this.spots.vespa = {
      ...BuildCtx.local(place.x, place.z, 0, 1.2, 4.6).reduce((spot, coord, i) => {
        spot[i ? 'z' : 'x'] = coord;
        return spot;
      }, {}),
      rot: 1.2,
    };
  }

  /**
   * Static scooter wreck at world (wx, wz) with yaw rot: body, leg shield,
   * floorboard, two wheels and a seat, plus a box collider. `variant` is
   * accepted but never read, so both wrecks come out identical.
   */
  rustyVespa(wx, wz, rot, variant = false) {
    const ctx = this.ctx;
    const groundY = ctx.place(wx, wz, rot, ['metal', 'plain']);
    const metalGeo = ctx.g('metal');
    const plainGeo = ctx.g('plain');
    metalGeo.setColor(0.72, 0.62, 0.52);
    metalGeo.boxR(0, 0.55, -0.2, 0.55, 0.6, 1, 0, {});
    metalGeo.boxR(0, 0.9, 0.55, 0.42, 0.9, 0.12, 0);
    metalGeo.box(0, 0.42, 0.25, 0.4, 0.12, 0.7);
    plainGeo.setColor(0.05, 0.05, 0.05);
    plainGeo.box(0, 0.22, 0.75, 0.12, 0.44, 0.44);
    plainGeo.box(0, 0.22, -0.55, 0.14, 0.44, 0.44);
    plainGeo.setColor(0.15, 0.13, 0.12);
    plainGeo.box(0, 0.88, -0.25, 0.32, 0.1, 0.6);
    ctx.colliders.box(wx, wz, 0.35, 0.9, rot, groundY - 1, groundY + 1);
  }

  /** Runs the per-frame animations. @param {number} time  elapsed game time in seconds */
  update(time) {
    for (const animate of this.animated) {
      animate(time);
    }
  }
}
