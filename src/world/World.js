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

const nextFrame = () => new Promise(e => requestAnimationFrame(() => e()));

const PRESETS = {
  prologue: {
    fog: 0x0b1019,
    density: .004,
    hemiSky: 0x33456a,
    hemiGround: 0x1a150f,
    hemi: .95,
    moon: .6,
    moonColor: 0xb2c4ea,
    moonDir: [-.82, .32, .3],
    exposure: 1.05,
    stars: 1,
    moonVis: 1,
    farVis: 1,
    redSky: 0,
    zenith: 0x060a14,
    horizon: 0x1a2232,
    west: 0x3c2818,
    east: 0x2b2117,
    saturation: .9,
    pastGrade: 0,
    ember: .2,
    lights: 1,
    burn: 0
  },
  past: {
    fog: 0x16110c,
    density: .0034,
    hemiSky: 0x3a3a52,
    hemiGround: 0x1d160f,
    hemi: 1,
    moon: .6,
    moonColor: 0xc8c0e0,
    moonDir: [-.82, .32, .3],
    exposure: 1.12,
    stars: 1,
    moonVis: 1,
    farVis: 1,
    redSky: .25,
    zenith: 0x070912,
    horizon: 0x201a1a,
    west: 0x40281a,
    east: 0x2b2117,
    saturation: .85,
    pastGrade: 1,
    ember: .2,
    lights: 1,
    burn: 0
  },
  present: {
    fog: 0x07090d,
    density: .02,
    hemiSky: 0x1a2438,
    hemiGround: 0x080706,
    hemi: .5,
    moon: .07,
    moonColor: 0x8a9ac0,
    moonDir: [-.3, .9, .25],
    exposure: 1,
    stars: .5,
    moonVis: 0,
    farVis: .22,
    redSky: .55,
    zenith: 0x04060b,
    horizon: 0x0e1117,
    west: 0x1c1410,
    east: 0x140f0c,
    saturation: .72,
    pastGrade: 0,
    ember: 1,
    lights: 0,
    burn: 1
  },
  dawn: {
    fog: 0x6d6e78,
    density: .0028,
    hemiSky: 0x9fb2d8,
    hemiGround: 0x4a3c30,
    hemi: 1.1,
    moon: .9,
    moonColor: 0xffc49a,
    moonDir: [.9, .12, -.2],
    exposure: 1,
    stars: 0,
    moonVis: 0,
    farVis: .6,
    redSky: 0,
    zenith: 0x34507e,
    horizon: 0xb7a3a0,
    west: 0x7a6070,
    east: 0xe0a070,
    saturation: .95,
    pastGrade: 0,
    ember: .3,
    lights: 0,
    burn: 1
  }
};

export class World {
  constructor(e, t, n, r) {
    this.scene = e, this.renderer = t, this.qualityName = n, this.cast = r, this.era = null, this.dawn = 0, this.frozen = !1, this.time = 0;
  }
  async generate(e = () => {}) {
    let t = this.renderer.q,
      n = async (t, n) => {
        e(t, n), await nextFrame();
      };
    await n("מכין את הגבעה...", .02);
    let r = this.hm = new Heightmap(t.terrainRes);
    await n("סולל את הרחובות של קציר...", .08), r.buildGroundMap(), await n("מחלק מגרשים...", .2);
    let i = this.plots = layoutPlots(r);
    for (let e of i) {
      let t = r.smoothAt(e.x, e.z) + .1;
      e.h = t, r.addPad({
        x: e.x,
        z: e.z,
        w: e.W + 1.2,
        d: e.D + 1.2,
        rot: e.rot,
        h: t,
        fall: 3.5
      });
      let n = Math.cos(e.rot),
        i = Math.sin(e.rot),
        a = -e.D / 4 - 1;
      r.addLawnRect(e.x + a * i, e.z + a * n, e.W - 2, e.D / 2 - 1, e.rot);
    }
    let a = (e, t, n, i, a = 0, o = .05, s = 4) => r.addPad({
      x: e,
      z: t,
      w: n,
      d: i,
      rot: a,
      h: r.smoothAt(e, t) + o,
      fall: s
    });
    for (let e of ["grocery", "matnas", "synagogue", "youthClub"]) {
      let t = PLACES[e];
      a(t.x, t.z, t.w + 4, t.d + 4, Math.atan2(t.face[0], t.face[1]));
    }
    a(PLACES.waterTower.x, PLACES.waterTower.z, 12, 12), a(PLACES.stoneCircle.x, PLACES.stoneCircle.z, 15, 15, 0, .05, 5), a(PLACES.shed.x, PLACES.shed.z, 16, 12, 0), a(PLACES.playground.x, PLACES.playground.z, 18, 16, .4), a(PLACES.court.x, PLACES.court.z, 16, 27, -.38), a(PLACES.gate.x, PLACES.gate.z, 22, 12, 0), a(PLACES.busStop.x, PLACES.busStop.z, 8, 5, PLACES.busStop.rot);
    {
      let e = PLACES.yiftach,
        t = Math.atan2(e.face[0], e.face[1]),
        [n, i] = BuildCtx.local(e.x, e.z, t, 0, -3);
      r.addPad({
        x: n,
        z: i,
        w: 24,
        d: 31,
        rot: t,
        h: r.smoothAt(e.x, e.z),
        fall: 5
      });
      let [a, o] = BuildCtx.local(e.x, e.z, t, 0, -14);
      r.addLawnRect(a, o, 20, 6, t);
    }
    await n("מעצב את השטח...", .3), r.finalize(), await n("צובע אדמה, אספלט ומדרכות...", .4);
    let o = this.tex = new Textures(this.qualityName, Math.min(8, this.renderer.maxAniso));
    this.terrain = new Terrain(r, o, r.groundTextureData()), this.scene.add(this.terrain.mesh);
    let s = this.mats = new Materials(o),
      c = this.colliders = new Colliders(8),
      l = this.ctx = new BuildCtx(r, s, o, c);
    await n("בונה את הבתים...", .5);
    let u = new Houses(s);
    this.plotsInfo = [];
    for (let e of i) this.plotsInfo.push({
      plot: e,
      info: u.house(e, e.h, c)
    });
    let d = u.meshes();
    this.houseMeshes = d.meshes, this.porchBulbs = d.bulbs;
    for (let e of d.meshes) this.scene.add(e);
    this.scene.add(d.bulbs), this.porchLights = u.porchLights, await n("שותל עצי אורן וזיתים...", .6);
    let f = this.streetLights = new StreetLights(r, s, o, c, this.qualityName);
    l.streetLights = f;
    let p = this.vegetation = new Vegetation(r, s, c, this.qualityName);
    for (let e of this.plotsInfo) p.plantYard(e.plot, e.info);
    p.finish(), this.scene.add(p.group), await n("מציב פנסים, מכוניות ופחים...", .68), this.props = new Props(l, this.plotsInfo, this.qualityName), this.scene.add(this.props.group), await n("מקים את המכולת, המגדל והתצפית...", .76), this.landmarks = new Landmarks(l), await n("בונה את הבית של יפתח...", .84), this.yiftach = new YiftachHouse(l, this.cast);
    let m = null;
    for (let e of this.plotsInfo) {
      if (e.plot.street !== "רחוב הרימון") continue;
      let t = Math.hypot(e.info.door.x - PLACES.omerGate.x, e.info.door.z - PLACES.omerGate.z);
      (!m || t < m.d) && (m = {
        d: t,
        pi: e
      });
    }
    if (m) {
      let e = m.pi.plot,
        t = Math.cos(e.rot),
        n = Math.sin(e.rot),
        r = m.pi.info.door.x,
        i = m.pi.info.door.z;
      this.omerGate = {
        x: r - n * .6,
        z: i - t * .6,
        rot: e.rot,
        y: e.h,
        outward: {
          x: n,
          z: t
        }
      };
    }
    await n("מדליק את האורות...", .9);
    let h = this.porchLights.map(e => ({
      ...e,
      color: new THREE.Color(0xffd29a),
      intensity: .45,
      range: 9,
      era: {
        past: +!!e.lit,
        present: 0
      },
      level: +!!e.lit
    }));
    f.finish([...l.emitters, ...h]), this.scene.add(f.group), this.emitters = [...l.emitters, ...h];
    let g = l.finish();
    this.groups = g;
    for (let e of Object.values(g)) this.scene.add(e);
    if (this.scene.add(this.yiftach.fireGroup), await n("פורש את השמיים מעל ואדי ערה...", .95), this.sky = new Sky(), this.scene.add(this.sky.group), this.particles = new Particles(o), this.scene.add(this.particles.group), this.particles.addSource(this.yiftach.smoulder, {
      smoke: 30,
      embers: 60,
      rise: 22,
      era: "present"
    }), this.flames = new Flames(320), this.scene.add(this.flames.mesh), this.smoulderFlames = this.yiftach.smoulder.map((e, t) => this.flames.add(e.x, e.y - .1, e.z, .5 + t % 3 * .2)), this.hemi = new THREE.HemisphereLight(0x33456a, 0x1a150f, .55), this.scene.add(this.hemi), this.moon = new THREE.DirectionalLight(0xb2c4ea, .4), this.moon.castShadow = t.shadows, t.shadows) {
      this.moon.shadow.mapSize.set(t.shadowSize, t.shadowSize);
      let e = this.moon.shadow.camera;
      e.left = -70, e.right = 70, e.top = 70, e.bottom = -70, e.near = 1, e.far = 500, this.moon.shadow.bias = -4e-4, this.moon.shadow.normalBias = .06, this.moon.shadow.radius = 2;
    }
    this.scene.add(this.moon, this.moon.target), this.moonDir = new THREE.Vector3(-.82, .32, .3).normalize(), this.scene.fog = new THREE.FogExp2(0x0b1019, .004), this.scene.background = null, this.ladders = this.landmarks.ladders, this.spots = {
      ...this.landmarks.spots,
      ...this.yiftach.spots
    }, this.setEra("prologue"), await n("מוכן.", 1);
  }
  setEra(e) {
    this.era = e;
    let t = PRESETS[e];
    this.frozen = e === "past", this.colliders.era = e === "present" ? "present" : "past", this.groups.past.visible = e !== "present", this.groups.present.visible = e === "present", this.yiftach.setFrozenExplosion(e === "past"), this.streetLights.applyEra(e === "present" ? "present" : "past", !0);
    for (let t of this.emitters) t.level = (e === "present" ? t.era?.present : t.era?.past) ?? 0;
    this.porchBulbs.material.color.setScalar(e === "present" ? .02 : 1), this.streetLights.bulbMesh.material.color.setScalar(e === "present" ? .06 : 1), this.mats.u.uWind.value = +!this.frozen, this.particles.setMode(e);
    for (let e of this.smoulderFlames);
    this.flames.mesh.visible = e === "present", this.applyPreset(t), this.basePreset = t, this.dawn > 0 && this.setDawn(this.dawn);
  }
  applyPreset(e) {
    let t = this.scene.fog;
    t.color.set(e.fog), t.density = e.density, this.hemi.color.set(e.hemiSky), this.hemi.groundColor.set(e.hemiGround), this.hemi.intensity = e.hemi, this.moon.color.set(e.moonColor), this.moon.intensity = e.moon, this.moonDir.set(...e.moonDir).normalize();
    let n = this.sky.uniforms;
    n.uZenith.value.set(e.zenith), n.uHorizon.value.set(e.horizon), n.uWest.value.set(e.west), n.uEast.value.set(e.east), n.uStars.value = e.stars, n.uMoon.value = e.moonVis, n.uRedSky.value = e.redSky, this.sky.lightUniforms.uVis.value = e.farVis, this.renderer.exposure = e.exposure, this.renderer.fx.uSaturation.value = e.saturation, this.renderer.fx.uPast.value = e.pastGrade, this.mats.u.uLights.value = e.lights, this.mats.u.uEmber.value = e.ember, this.terrain.uniforms.uBurn.value = e.burn, this.terrain.uniforms.uBurnCenter.value.set(this.yiftach.x, 0, this.yiftach.z - 4);
  }
  setDawn(e) {
    if (this.dawn = e, this.era !== "present") return;
    let t = PRESETS.present,
      n = PRESETS.dawn,
      r = {},
      i = new THREE.Color(),
      a = new THREE.Color();
    for (let o of Object.keys(t)) typeof t[o] == "number" && (o === "fog" || o.endsWith("Sky") || o === "hemiGround" || o === "moonColor" || ["zenith", "horizon", "west", "east"].includes(o)) ? r[o] = i.set(t[o]).lerp(a.set(n[o]), e).getHex() : Array.isArray(t[o]) ? r[o] = t[o].map((t, r) => lerp(t, n[o][r], e)) : typeof t[o] == "number" && (r[o] = lerp(t[o], n[o], e));
    r.density = lerp(t.density, n.density, Math.min(1, e * 1.3)), this.applyPreset(r), this.sky.uniforms.uDawn.value = e, this.sky.uniforms.uSun.value = Math.max(0, (e - .75) / .25), this.renderer.fx.uDawn.value = e, this.particles.fieldU.uOpacity.value = .75 * (1 - e);
  }
  update(e, t, n, r) {
    this.frozen || (this.time += e);
    let i = this.time;
    this.mats.update(i), this.sky.update(this.frozen ? this.sky.uniforms.uTime.value : i, n), this.streetLights.update(e, t, n.position), this.landmarks.update(t), this.yiftach.update(t), this.flames.update(t), this.particles.update(e, t, n.position, this.frozen), this.vegetation.updateCulling(n.position, this.renderer.q.drawDist);
    let a = r || n.position;
    if (this.moon.castShadow) {
      let e = 140 / this.renderer.q.shadowSize,
        t = Math.round(a.x / e) * e,
        n = Math.round(a.z / e) * e;
      this.moon.target.position.set(t, a.y, n), this.moon.position.set(t + this.moonDir.x * 220, a.y + this.moonDir.y * 220, n + this.moonDir.z * 220);
    } else this.moon.target.position.copy(a), this.moon.position.copy(a).addScaledVector(this.moonDir, 200);
    let o = this.props.flag;
    if (o && !this.frozen) {
      let e = o.geometry.attributes.position;
      o.userData.base || (o.userData.base = Float32Array.from(e.array));
      let n = o.userData.base;
      for (let r = 0; r < e.count; r++) {
        let i = n[r * 3];
        e.setZ(r, Math.sin(t * 3 + i * 3) * .12 * (i + .8));
      }
      e.needsUpdate = !0;
    }
  }
  groundAt(e, t, n, r = .3) {
    let i = this.hm.heightAt(e, t),
      a = this.colliders.groundAt(e, t, r, n + .45);
    return Math.max(i, a);
  }
  streetPoints() {
    return STREETS;
  }
}
