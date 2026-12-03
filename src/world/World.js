import * as THREE from 'three';
import { lerp } from '../core/utils.js';
import { PLACES, STREETS } from './Layout.js';
import { Heightmap } from './Heightmap.js';
import { Terrain } from './Terrain.js';
import { Textures } from './Textures.js';
import { Materials } from './Materials.js';
import { Colliders } from './Colliders.js';
import { BuildCtx } from './BuildCtx.js';
import { layoutPlots, Houses } from './Houses.js';
import { Vegetation } from './Vegetation.js';
import { StreetLights } from './Lights.js';
import { Props } from './Props.js';
import { Landmarks } from './Landmarks.js';
import { Flames } from './Fire.js';
import { YiftachHouse } from './YiftachHouse.js';
import { Sky } from './Sky.js';
import { Particles } from './Particles.js';
import { GroundCover } from './GroundCover.js';
const nextFrame = () => new Promise((e) => requestAnimationFrame(() => e()));
const PRESETS = {
  prologue: {
    fog: 725017,
    density: 0.004,
    hemiSky: 3360106,
    hemiGround: 1709327,
    hemi: 0.95,
    moon: 0.6,
    moonColor: 11715818,
    moonDir: [-0.82, 0.32, 0.3],
    exposure: 1.05,
    stars: 1,
    moonVis: 1,
    farVis: 1,
    redSky: 0,
    zenith: 395796,
    horizon: 1712690,
    west: 3942424,
    east: 2826519,
    saturation: 0.9,
    pastGrade: 0,
    ember: 0.2,
    lights: 1,
    burn: 0,
  },
  past: {
    fog: 1446156,
    density: 0.0034,
    hemiSky: 3816018,
    hemiGround: 1906191,
    hemi: 1,
    moon: 0.6,
    moonColor: 13156576,
    moonDir: [-0.82, 0.32, 0.3],
    exposure: 1.12,
    stars: 1,
    moonVis: 1,
    farVis: 1,
    redSky: 0.25,
    zenith: 461074,
    horizon: 2103834,
    west: 4204570,
    east: 2826519,
    saturation: 0.85,
    pastGrade: 1,
    ember: 0.2,
    lights: 1,
    burn: 0,
  },
  // the blackout after the fire: no lamps, a low moon behind haze — dark, but shapes still read
  present: {
    fog: 0x07090d,
    density: 0.011,
    hemiSky: 0x2a3a5e,
    hemiGround: 0x0d0b0a,
    hemi: 0.95,
    moon: 0.34,
    moonColor: 0x9db4e6,
    moonDir: [-0.3, 0.9, 0.25],
    exposure: 1.22,
    stars: 0.5,
    moonVis: 0,
    farVis: 0.22,
    redSky: 0.55,
    zenith: 263691,
    horizon: 921879,
    west: 1840144,
    east: 1314572,
    saturation: 0.72,
    pastGrade: 0,
    ember: 1,
    lights: 0,
    burn: 1,
  },
  dawn: {
    fog: 7171704,
    density: 0.0028,
    hemiSky: 10466008,
    hemiGround: 4865072,
    hemi: 1.7,
    moon: 2.3,
    moonColor: 16762010,
    moonDir: [0.9, 0.24, -0.2],
    exposure: 1.1,
    stars: 0,
    moonVis: 0,
    farVis: 0.6,
    redSky: 0,
    zenith: 3428478,
    horizon: 12034976,
    west: 8020080,
    east: 14721136,
    saturation: 0.95,
    pastGrade: 0,
    ember: 0.3,
    lights: 0,
    burn: 1,
  },
  // chapter 2 opens a week later at sunset: a low orange sun in the west, long shadows
  dusk: {
    fog: 0x8f6a55,
    density: 0.003,
    hemiSky: 0xa4b0d6,
    hemiGround: 0x6e5443,
    hemi: 1.7,
    moon: 2.6,
    moonColor: 0xffb070,
    moonDir: [-0.9, 0.3, 0.22],
    exposure: 1.05,
    stars: 0,
    moonVis: 0,
    farVis: 0.45,
    redSky: 0,
    zenith: 0x243c74,
    horizon: 0xd88c5c,
    west: 0xff8236,
    east: 0x3b4068,
    saturation: 1,
    pastGrade: 0,
    ember: 0.15,
    lights: 0,
    burn: 0.55, // a week of wind and ash: scorched earth, not the fresh black of that night
  },
};
export class World {
  constructor(e, t, n, r) {
    this.scene = e;
    this.renderer = t;
    this.qualityName = n;
    this.cast = r;
    this.era = null;
    this.dawn = 0;
    this.frozen = false;
    this.time = 0;
  }
  async generate(e = () => {}) {
    let t = this.renderer.q;
    let n = async (t, n) => {
      e(t, n);
      await nextFrame();
    };
    await n('מכין את הגבעה...', 0.02);
    let r = (this.hm = new Heightmap(t.terrainRes));
    await n('סולל את הרחובות של קציר...', 0.08);
    r.buildGroundMap();
    await n('מחלק מגרשים...', 0.2);
    let i = (this.plots = layoutPlots(r));
    for (let e of i) {
      let t = r.smoothAt(e.x, e.z) + 0.1;
      e.h = t;
      r.addPad({
        x: e.x,
        z: e.z,
        w: e.W + 1.2,
        d: e.D + 1.2,
        rot: e.rot,
        h: t,
        fall: 3.5,
      });
      let n = Math.cos(e.rot);
      let i = Math.sin(e.rot);
      let a = -e.D / 4 - 1;
      r.addLawnRect(e.x + a * i, e.z + a * n, e.W - 2, e.D / 2 - 1, e.rot);
    }
    let a = (e, t, n, i, a = 0, o = 0.05, s = 4) =>
      r.addPad({
        x: e,
        z: t,
        w: n,
        d: i,
        rot: a,
        h: r.smoothAt(e, t) + o,
        fall: s,
      });
    for (let e of ['grocery', 'matnas', 'synagogue', 'youthClub']) {
      let t = PLACES[e];
      a(t.x, t.z, t.w + 4, t.d + 4, Math.atan2(t.face[0], t.face[1]));
    }
    a(PLACES.waterTower.x, PLACES.waterTower.z, 12, 12);
    a(PLACES.stoneCircle.x, PLACES.stoneCircle.z, 15, 15, 0, 0.05, 5);
    a(PLACES.shed.x, PLACES.shed.z, 16, 12, 0);
    a(PLACES.playground.x, PLACES.playground.z, 18, 16, 0.4);
    a(PLACES.court.x, PLACES.court.z, 16, 27, -0.38);
    a(PLACES.gate.x, PLACES.gate.z, 22, 12, 0);
    a(PLACES.busStop.x, PLACES.busStop.z, 8, 5, PLACES.busStop.rot);
    {
      let e = PLACES.yiftach;
      let t = Math.atan2(e.face[0], e.face[1]);
      let [n, i] = BuildCtx.local(e.x, e.z, t, 0, -3);
      r.addPad({
        x: n,
        z: i,
        w: 24,
        d: 31,
        rot: t,
        h: r.smoothAt(e.x, e.z),
        fall: 5,
      });
      let [a, o] = BuildCtx.local(e.x, e.z, t, 0, -14);
      r.addLawnRect(a, o, 20, 6, t);
    }
    await n('מעצב את השטח...', 0.3);
    r.finalize();
    await n('צובע אדמה, אספלט ומדרכות...', 0.4);
    let o = (this.tex = new Textures(this.qualityName, Math.min(8, this.renderer.maxAniso)));
    this.terrain = new Terrain(r, o, r.groundTextureData());
    this.scene.add(this.terrain.mesh);
    let s = (this.mats = new Materials(o));
    let c = (this.colliders = new Colliders(8));
    let l = (this.ctx = new BuildCtx(r, s, o, c));
    await n('בונה את הבתים...', 0.5);
    let u = new Houses(s);
    this.plotsInfo = [];
    for (let e of i) {
      this.plotsInfo.push({
        plot: e,
        info: u.house(e, e.h, c),
      });
    }
    let d = u.meshes();
    this.houseMeshes = d.meshes;
    this.porchBulbs = d.bulbs;
    for (let e of d.meshes) {
      this.scene.add(e);
    }
    this.scene.add(d.bulbs);
    this.porchLights = u.porchLights;
    await n('שותל עצי אורן וזיתים...', 0.6);
    let f = (this.streetLights = new StreetLights(r, s, o, c, this.qualityName));
    l.streetLights = f;
    let p = (this.vegetation = new Vegetation(r, s, c, this.qualityName));
    for (let e of this.plotsInfo) {
      p.plantYard(e.plot, e.info);
    }
    p.finish();
    this.scene.add(p.group);
    await n('מציב פנסים, מכוניות ופחים...', 0.68);
    this.props = new Props(l, this.plotsInfo, this.qualityName);
    this.scene.add(this.props.group);
    await n('מקים את המכולת, המגדל והתצפית...', 0.76);
    this.landmarks = new Landmarks(l);
    await n('בונה את הבית של יפתח...', 0.84);
    this.yiftach = new YiftachHouse(l, this.cast);
    let m = null;
    for (let e of this.plotsInfo) {
      if (e.plot.street !== 'רחוב הרימון') {
        continue;
      }
      let t = Math.hypot(e.info.door.x - PLACES.omerGate.x, e.info.door.z - PLACES.omerGate.z);
      if (!m || t < m.d) {
        m = {
          d: t,
          pi: e,
        };
      }
    }
    if (m) {
      let e = m.pi.plot;
      let t = Math.cos(e.rot);
      let n = Math.sin(e.rot);
      let r = m.pi.info.door.x;
      let i = m.pi.info.door.z;
      this.omerGate = {
        x: r - n * 0.6,
        z: i - t * 0.6,
        rot: e.rot,
        y: e.h,
        outward: {
          x: n,
          z: t,
        },
      };
    }
    await n('מדליק את האורות...', 0.9);
    let h = this.porchLights.map((e) => ({
      ...e,
      color: new THREE.Color(16765594),
      intensity: 0.45,
      range: 9,
      era: {
        past: +!!e.lit,
        present: 0,
      },
      level: +!!e.lit,
    }));
    f.finish([...l.emitters, ...h]);
    this.scene.add(f.group);
    this.emitters = [...l.emitters, ...h];
    let g = l.finish();
    this.groups = g;
    for (let e of Object.values(g)) {
      this.scene.add(e);
    }
    this.scene.add(this.yiftach.fireGroup);
    await n('פורש את השמיים מעל ואדי ערה...', 0.95);
    this.sky = new Sky();
    this.scene.add(this.sky.group);
    this.particles = new Particles(o);
    this.scene.add(this.particles.group);
    this.particles.addSource(this.yiftach.smoulder, {
      smoke: 30,
      embers: 60,
      rise: 22,
      era: 'present',
    });
    this.flames = new Flames(320);
    this.scene.add(this.flames.mesh);
    this.smoulderFlames = this.yiftach.smoulder.map((e, t) => this.flames.add(e.x, e.y - 0.1, e.z, 0.5 + (t % 3) * 0.2));
    this.hemi = new THREE.HemisphereLight(3360106, 1709327, 0.55);
    this.scene.add(this.hemi);
    this.moon = new THREE.DirectionalLight(11715818, 0.4);
    this.moon.castShadow = t.shadows;
    this.shadowsBuilt = t.shadows; // the shadow camera exists only if the world was built with shadows
    if (t.shadows) {
      this.moon.shadow.mapSize.set(t.shadowSize, t.shadowSize);
      let e = this.moon.shadow.camera;
      e.left = -70;
      e.right = 70;
      e.top = 70;
      e.bottom = -70;
      e.near = 1;
      e.far = 500;
      this.moon.shadow.bias = -0.0004;
      this.moon.shadow.normalBias = 0.06;
      this.moon.shadow.radius = 2;
    }
    this.scene.add(this.moon, this.moon.target);
    this.moonDir = new THREE.Vector3(-0.82, 0.32, 0.3).normalize();
    this.scene.fog = new THREE.FogExp2(725017, 0.004);
    this.scene.background = null;
    this.ladders = this.landmarks.ladders;
    this.spots = {
      ...this.landmarks.spots,
      ...this.yiftach.spots,
    };
    // Dry weeds around the camera (built last: it asks the finished colliders where it may grow).
    this.groundCover = new GroundCover(
      r,
      c,
      i,
      p.kinds.thistle.map((e) => e.geometry),
      p.material,
      this.qualityName,
    );
    this.scene.add(this.groundCover.group);
    this.setEra('prologue');
    await n('מוכן.', 1);
  }
  setEra(e) {
    this.era = e;
    let t = PRESETS[e];
    this.frozen = e === 'past';
    this.colliders.era = e === 'present' ? 'present' : 'past';
    this.groundCover?.center.set(Infinity, Infinity); // the colliders differ per era: replant
    this.groups.past.visible = e !== 'present';
    this.groups.present.visible = e === 'present';
    this.yiftach.setFrozenExplosion(e === 'past');
    this.streetLights.applyEra(e === 'present' ? 'present' : 'past', true);
    for (let t of this.emitters) {
      t.level = (e === 'present' ? t.era?.present : t.era?.past) ?? 0;
    }
    this.porchBulbs.material.color.setScalar(e === 'present' ? 0.02 : 1);
    this.streetLights.bulbMesh.material.color.setScalar(e === 'present' ? 0.06 : 1);
    this.mats.u.uWind.value = +!this.frozen;
    this.particles.setMode(e);
    for (let e of this.smoulderFlames);
    this.flames.mesh.visible = e === 'present';
    this.applyPreset(t);
    this.mats.charred.color.setScalar(1);
    this.basePreset = t;
    if (this.dawn > 0) {
      this.setDawn(this.dawn, this.dawnTarget);
    }
  }
  applyPreset(e) {
    let t = this.scene.fog;
    t.color.set(e.fog);
    t.density = e.density;
    this.hemi.color.set(e.hemiSky);
    this.hemi.groundColor.set(e.hemiGround);
    this.hemi.intensity = e.hemi;
    this.moon.color.set(e.moonColor);
    this.moon.intensity = e.moon;
    this.moonDir.set(...e.moonDir).normalize();
    let n = this.sky.uniforms;
    n.uZenith.value.set(e.zenith);
    n.uHorizon.value.set(e.horizon);
    n.uWest.value.set(e.west);
    n.uEast.value.set(e.east);
    n.uStars.value = e.stars;
    n.uMoon.value = e.moonVis;
    n.uRedSky.value = e.redSky;
    this.sky.lightUniforms.uVis.value = e.farVis;
    this.renderer.exposure = e.exposure;
    this.renderer.fx.uSaturation.value = e.saturation;
    this.renderer.fx.uPast.value = e.pastGrade;
    this.mats.u.uLights.value = e.lights;
    this.mats.u.uEmber.value = e.ember;
    this.terrain.uniforms.uBurn.value = e.burn;
    this.terrain.uniforms.uBurnCenter.value.set(this.yiftach.x, 0, this.yiftach.z - 4);
  }
  // Blend the current era's look towards daylight: k = 0 (the era as it is) .. 1 (full `target`,
  // 'dawn' or 'dusk'). The frozen second keeps its own look. The original story only ever
  // brightens the burnt present; chapter 2 also lets the sun rise over the night that never burnt.
  setDawn(e, target = 'dawn') {
    this.dawn = e;
    this.dawnTarget = target;
    if (this.era === 'past') {
      return;
    }
    let t = PRESETS[this.era];
    let n = PRESETS[target];
    let r = {};
    let i = new THREE.Color();
    let a = new THREE.Color();
    for (let o of Object.keys(t)) {
      if (
        typeof t[o] == 'number' &&
        (o === 'fog' || o.endsWith('Sky') || o === 'hemiGround' || o === 'moonColor' || ['zenith', 'horizon', 'west', 'east'].includes(o))
      ) {
        r[o] = i.set(t[o]).lerp(a.set(n[o]), e).getHex();
      } else if (Array.isArray(t[o])) {
        r[o] = t[o].map((t, r) => lerp(t, n[o][r], e));
      } else if (typeof t[o] == 'number') {
        r[o] = lerp(t[o], n[o], e);
      }
    }
    r.density = lerp(t.density, n.density, Math.min(1, e * 1.3));
    if (this.era !== 'present') {
      // nothing burnt in this version of the night
      r.burn = t.burn;
      r.ember = t.ember;
    }
    this.applyPreset(r);
    let dusk = target === 'dusk';
    // In daylight charred wood is grey-brown ash, not the pure black it is at night.
    this.mats.charred.color.setScalar(1 + (dusk ? 1.7 : 0.9) * e);
    this.sky.uniforms.uDawn.value = dusk ? e * 0.3 : e;
    this.sky.uniforms.uSun.value = dusk ? e : Math.max(0, (e - 0.75) / 0.25);
    this.sky.uniforms.uSunDir.value.set(dusk ? -0.96 : 0.95, dusk ? 0.085 : 0.04, dusk ? 0.2 : -0.2).normalize();
    this.renderer.fx.uDawn.value = dusk ? e * 0.5 : e;
    this.particles.fieldU.uOpacity.value = (1 - e) * 0.75;
  }
  update(e, t, n, r) {
    if (!this.frozen) {
      this.time += e;
    }
    let i = this.time;
    this.mats.update(i);
    this.sky.update(this.frozen ? this.sky.uniforms.uTime.value : i, n);
    this.streetLights.update(e, t, n.position);
    this.landmarks.update(t);
    this.yiftach.update(t);
    this.flames.update(t);
    this.particles.update(e, t, n.position, this.frozen);
    this.vegetation.updateCulling(n.position, this.renderer.q.drawDist);
    this.groundCover.update(n.position);
    let a = r || n.position;
    if (this.moon.castShadow) {
      let e = 140 / this.renderer.q.shadowSize;
      let t = Math.round(a.x / e) * e;
      let n = Math.round(a.z / e) * e;
      this.moon.target.position.set(t, a.y, n);
      this.moon.position.set(t + this.moonDir.x * 220, a.y + this.moonDir.y * 220, n + this.moonDir.z * 220);
    } else {
      this.moon.target.position.copy(a);
      this.moon.position.copy(a).addScaledVector(this.moonDir, 200);
    }
    let o = this.props.flag;
    if (o && !this.frozen) {
      let e = o.geometry.attributes.position;
      o.userData.base ||= Float32Array.from(e.array);
      let n = o.userData.base;
      for (let r = 0; r < e.count; r++) {
        let i = n[r * 3];
        e.setZ(r, Math.sin(t * 3 + i * 3) * 0.12 * (i + 0.8));
      }
      e.needsUpdate = true;
    }
  }
  groundAt(e, t, n, r = 0.3) {
    let i = this.hm.heightAt(e, t);
    let a = this.colliders.groundAt(e, t, r, n + 0.45);
    return Math.max(i, a);
  }
  streetPoints() {
    return STREETS;
  }
}
