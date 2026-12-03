import * as THREE from 'three';
import { GeoBuilder } from './GeoBuilder.js';
export class BuildCtx {
  constructor(e, t, n, r) {
    this.hm = e;
    this.mats = t;
    this.tex = n;
    this.colliders = r;
    this.layers = {
      both: {},
      past: {},
      present: {},
    };
    this.meshes = {
      both: [],
      past: [],
      present: [],
    };
    this.emitters = [];
    this.interactSpots = {};
  }
  g(e, t = 'both') {
    let n = this.layers[t];
    n[e] ||= new GeoBuilder(
      e === 'window'
        ? {
            extra: [
              {
                name: 'aLit',
                size: 1,
              },
            ],
          }
        : {},
    );
    return n[e];
  }
  place(e, t, n, r, i = 'both', a = null) {
    let o = a ?? this.hm.heightAt(e, t);
    for (let a of r) {
      this.g(a, i).setTransform(e, o, t, n);
    }
    return o;
  }
  static local(e, t, n, r, i) {
    let a = Math.cos(n);
    let o = Math.sin(n);
    return [e + r * a + i * o, t - r * o + i * a];
  }
  box(e, t, n, r, i, a, o, s) {
    return this.colliders.box(e, t, n, r, i, a, o, s);
  }
  boxLocal(t, n, r, i, a, o, s, c = {}) {
    let [l, u] = BuildCtx.local(t.x, t.z, t.rot, n, r);
    return this.colliders.box(l, u, i / 2, a / 2, t.rot + (c.yaw || 0), t.y + o, t.y + s, c);
  }
  addMesh(e, t = 'both') {
    this.meshes[t].push(e);
    return e;
  }
  emitter(
    e,
    t,
    n,
    r,
    i = 1,
    a = 18,
    o = {
      past: 1,
      present: 0,
    },
    s = {},
  ) {
    let c = {
      x: e,
      y: t,
      z: n,
      color: new THREE.Color(r),
      intensity: i,
      range: a,
      era: o,
      level: o.past,
      ...s,
    };
    this.emitters.push(c);
    return c;
  }
  finish() {
    let e = {};
    for (let t of ['both', 'past', 'present']) {
      let n = new THREE.Group();
      n.name = 'world-' + t;
      for (let [e, r] of Object.entries(this.layers[t])) {
        if (!r.count) {
          continue;
        }
        let i = e === 'bulb' || e === 'window' || e === 'glass';
        let a = r.mesh(this.mats[e], {
          name: `${t}-${e}`,
          cast: !i,
          receive: e !== 'bulb',
        });
        n.add(a);
      }
      for (let e of this.meshes[t]) {
        n.add(e);
      }
      e[t] = n;
    }
    return e;
  }
}
