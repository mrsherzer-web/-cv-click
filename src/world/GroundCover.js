// Dry weeds on the open ground around the camera.
//
// The hill is far too big to plant everywhere, so one ring of straw tufts follows the camera: the
// ground is cut into a fixed grid, every cell decides from a hash of its own coordinates whether
// it grows a tuft (and where, how big, which colour), and only the cells within `radius` are
// instanced. The same cell always grows the same tuft, so nothing changes when you walk away and
// come back. Tufts reuse the thistle cards and the shared tree material of Vegetation.js (one
// extra draw call per variant, no new textures), sway in the same wind and freeze with it in the
// frozen second.
//
// Nothing grows on roads, pavements, gravel, mown lawns, steep rock, inside house plots, on
// anything you can stand on (decks, floors, walls) or at the story's set pieces.
import * as THREE from 'three';
import { noise2 } from '../core/utils.js';
import { FLATS, PLACES } from './Layout.js';

// radius of the ring and size of a grid cell (metres) per quality tier
const TIERS = {
  low: { radius: 13, cell: 1.5 },
  medium: { radius: 19, cell: 1.1 },
  high: { radius: 25, cell: 0.9 },
  ultra: { radius: 32, cell: 0.8 },
};
// The ring is rebuilt when the camera has moved this far from where it was last built.
const REBUILD_STEP = 2;
// Coarse grid used to find the house plots near a point.
const PLOT_CELL = 32;

const hash = (x, z, k) => {
  const s = Math.sin(x * 127.1 + z * 311.7 + k * 74.7) * 43758.5453;
  return s - Math.floor(s);
};

export class GroundCover {
  /**
   * @param hm          Heightmap (heights and the road / paving / lawn masks)
   * @param colliders   Colliders (to keep tufts off floors, decks and walls)
   * @param plots       house plots [{ x, z, W, D, rot }]
   * @param geometries  tuft shapes (the thistle variants of Vegetation)
   * @param material    the shared tree material
   */
  constructor(hm, colliders, plots, geometries, material, qualityName) {
    this.hm = hm;
    this.colliders = colliders;
    const tier = TIERS[qualityName] || TIERS.high;
    this.radius = tier.radius;
    this.cell = tier.cell;
    this.group = new THREE.Group();
    this.group.name = 'ground-cover';
    const span = Math.ceil(tier.radius / tier.cell);
    const capacity = Math.ceil((Math.PI * span * span) / geometries.length) + 16;
    this.meshes = geometries.map((geometry) => {
      const mesh = new THREE.InstancedMesh(geometry, material, capacity);
      mesh.count = 0;
      mesh.setColorAt(0, new THREE.Color(1, 1, 1)); // allocates instanceColor
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false; // the ring always surrounds the camera
      this.group.add(mesh);
      return mesh;
    });
    this.center = new THREE.Vector2(Infinity, Infinity);

    // No weeds: the story's set pieces (index 0 of FLATS is the whole village centre, which is
    // handled by the surface masks instead) and the public buildings on their pads.
    this.clear = FLATS.slice(1).map((flat) => ({ x: flat.x, z: flat.z, r: flat.r }));
    for (const name of ['grocery', 'matnas', 'synagogue', 'youthClub']) {
      const place = PLACES[name];
      this.clear.push({ x: place.x, z: place.z, r: Math.hypot(place.w, place.d) / 2 + 2.5 });
    }
    this.clear.push({ x: PLACES.waterTower.x, z: PLACES.waterTower.z, r: 7 });
    this.clear.push({ x: PLACES.playground.x, z: PLACES.playground.z, r: 12 });
    this.clear.push({ x: PLACES.court.x, z: PLACES.court.z, r: 16 });

    // House plots (tended yards), bucketed so a point only tests the few plots near it.
    this.plotGrid = new Map();
    for (const plot of plots) {
      const reach = Math.hypot(plot.W, plot.D) / 2 + 1;
      const entry = { x: plot.x, z: plot.z, hx: plot.W / 2 + 0.8, hz: plot.D / 2 + 0.8, cos: Math.cos(plot.rot), sin: Math.sin(plot.rot) };
      for (let gx = Math.floor((plot.x - reach) / PLOT_CELL); gx <= Math.floor((plot.x + reach) / PLOT_CELL); gx++) {
        for (let gz = Math.floor((plot.z - reach) / PLOT_CELL); gz <= Math.floor((plot.z + reach) / PLOT_CELL); gz++) {
          const key = gx + ',' + gz;
          if (!this.plotGrid.has(key)) this.plotGrid.set(key, []);
          this.plotGrid.get(key).push(entry);
        }
      }
    }
  }

  /** May a tuft grow at (x, z)? */
  grows(x, z, y) {
    const hm = this.hm;
    const inTown = Math.hypot(x, z) < 320;
    if (hm.asphaltDist(x, z) < (inTown ? 2.5 : 0.5) || hm.pavedDist(x, z) < 0.5) return false;
    if (hm.surfaceAt(x, z) !== 'dry') return false;
    for (const zone of this.clear) {
      if (Math.hypot(x - zone.x, z - zone.z) < zone.r) return false;
    }
    const near = this.plotGrid.get(Math.floor(x / PLOT_CELL) + ',' + Math.floor(z / PLOT_CELL));
    if (near) {
      for (const plot of near) {
        const dx = x - plot.x;
        const dz = z - plot.z;
        if (Math.abs(dx * plot.cos - dz * plot.sin) < plot.hx && Math.abs(dx * plot.sin + dz * plot.cos) < plot.hz) return false;
      }
    }
    // steep ground is bare rock in the terrain shader
    const slope = Math.hypot(hm.heightAt(x + 0.8, z) - hm.heightAt(x - 0.8, z), hm.heightAt(x, z + 0.8) - hm.heightAt(x, z - 0.8)) / 1.6;
    if (slope > 0.42) return false;
    // something to stand on here (a deck, a floor, a wall, a boulder)
    if (this.colliders.groundAt(x, z, 0.3, y + 50) > y + 0.03) return false;
    return true;
  }

  /** Call every frame with the camera position; rebuilds the ring when the camera has moved. */
  update(cameraPosition) {
    if (Math.hypot(cameraPosition.x - this.center.x, cameraPosition.z - this.center.y) < REBUILD_STEP) return;
    this.center.set(cameraPosition.x, cameraPosition.z);
    const { cell, radius, hm } = this;
    const cx = Math.round(cameraPosition.x / cell);
    const cz = Math.round(cameraPosition.z / cell);
    const span = Math.ceil(radius / cell);
    const counts = this.meshes.map(() => 0);
    for (let iz = cz - span; iz <= cz + span; iz++) {
      for (let ix = cx - span; ix <= cx + span; ix++) {
        // patchy: dense drifts of weeds with barer ground in between
        const patch = noise2(ix * cell * 0.07, iz * cell * 0.07) * 0.5 + 0.5;
        if (hash(ix, iz, 1) > 0.2 + 0.75 * patch) continue;
        const x = (ix + hash(ix, iz, 2) - 0.5) * cell;
        const z = (iz + hash(ix, iz, 3) - 0.5) * cell;
        const dist = Math.hypot(x - cameraPosition.x, z - cameraPosition.z);
        if (dist > radius) continue;
        const variant = Math.floor(hash(ix, iz, 4) * this.meshes.length) % this.meshes.length;
        const mesh = this.meshes[variant];
        if (counts[variant] >= mesh.instanceMatrix.count) continue;
        const y = hm.heightAt(x, z);
        if (!this.grows(x, z, y)) continue;
        // mostly ankle-high, now and then a knee-high one; shrinking into the ground towards
        // the edge of the ring so tufts do not pop in
        const big = hash(ix, iz, 5);
        const fade = Math.min(1, (radius - dist) / (radius * 0.3));
        const size = (0.26 + 0.3 * big * big + (big > 0.93 ? 0.3 : 0)) * (0.35 + 0.65 * fade);
        _euler.set((hash(ix, iz, 6) - 0.5) * 0.3, hash(ix, iz, 7) * Math.PI * 2, (hash(ix, iz, 8) - 0.5) * 0.3);
        _matrix.compose(_position.set(x, y - 0.02, z), _quat.setFromEuler(_euler), _scale.set(size * 1.25, size, size * 1.25));
        mesh.setMatrixAt(counts[variant], _matrix);
        // straw to grey-brown, darker where the patch is thin
        const bright = 0.62 + 0.38 * hash(ix, iz, 9);
        const warm = hash(ix, iz, 10);
        mesh.setColorAt(counts[variant], _color.setRGB(bright * (0.95 + 0.1 * warm), bright * (0.93 + 0.04 * warm), bright * (0.9 - 0.12 * warm)));
        counts[variant]++;
      }
    }
    this.meshes.forEach((mesh, i) => {
      mesh.count = counts[i];
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
    });
  }
}

const _matrix = new THREE.Matrix4();
const _position = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();
