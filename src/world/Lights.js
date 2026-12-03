import * as THREE from 'three';
import { rng } from '../core/utils.js';
import { STREETS } from './Layout.js';
import { GeoBuilder } from './GeoBuilder.js';
const glowVS = `
  attribute float aI;
  attribute vec3 aCol;
  attribute float aSize;
  varying float vI;
  varying vec3 vCol;
  uniform float uScale;
  void main() {
    vI = aI;
    vCol = aCol;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uScale / max(1.0, -mv.z);
    gl_Position = projectionMatrix * mv;
  }`;
const glowFS = `
  uniform sampler2D tGlow;
  varying float vI;
  varying vec3 vCol;
  void main() {
    if (vI < 0.01) discard;
    float a = texture2D(tGlow, gl_PointCoord).a;
    gl_FragColor = vec4(vCol * a * a * vI * 1.6, 1.0);
  }`;
const coneVS = `
  attribute float aI;
  attribute float aH;
  attribute vec3 aCol;
  varying float vI;
  varying float vH;
  varying vec3 vCol;
  varying vec3 vN;
  varying vec3 vV;
  varying float vDist;
  void main() {
    vI = aI; vH = aH; vCol = aCol;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vN = normalize(mat3(modelMatrix) * normal);
    vV = normalize(cameraPosition - wp.xyz);
    vDist = length(cameraPosition - wp.xyz);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }`;
const coneFS = `
  uniform float uStrength;
  varying float vI;
  varying float vH;
  varying vec3 vCol;
  varying vec3 vN;
  varying vec3 vV;
  varying float vDist;
  void main() {
    if (vI < 0.01) discard;
    float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.6);
    float fade = vH * vH;
    float near = smoothstep(1.5, 9.0, vDist);
    gl_FragColor = vec4(vCol * edge * fade * near * vI * uStrength, 1.0);
  }`;
const poolVS = `
  attribute float aI;
  attribute vec3 aCol;
  varying float vI;
  varying vec3 vCol;
  varying vec2 vUv;
  varying float vDist;
  void main() {
    vI = aI; vCol = aCol; vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vDist = length(cameraPosition - wp.xyz);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }`;
const poolFS = `
  uniform sampler2D tPool;
  uniform float uNearFade;
  varying float vI;
  varying vec3 vCol;
  varying vec2 vUv;
  varying float vDist;
  void main() {
    if (vI < 0.01) discard;
    float a = texture2D(tPool, vUv).a;
    float far = smoothstep(uNearFade * 0.55, uNearFade, vDist);
    gl_FragColor = vec4(vCol * a * a * vI * far * 0.07, 1.0);
  }`;
export class StreetLights {
  constructor(e, t, n, r, i) {
    this.hm = e;
    this.group = new THREE.Group();
    this.group.name = 'street-lights';
    this.lamps = [];
    let a = rng(31337);
    let o = new GeoBuilder();
    let s = new GeoBuilder();
    let c = (t, n, i, c, l = {}) => {
      let u = e.heightAt(t, n);
      let d = l.h ?? 6.4;
      let f = l.arm ?? 1.3;
      let p = Math.atan2(i, c);
      o.setTransform(t, u, n, p);
      s.setTransform(t, u, n, p);
      o.setColor(l.postColor ?? 7106676);
      o.cylinder(0, 0, 0, 0.09, d, 6, {
        r2: 0.06,
      });
      o.box(0, d - 0.05, f / 2, 0.08, 0.08, f);
      o.setColor(3816768);
      o.box(0, d - 0.1, f, 0.36, 0.14, 0.6);
      let m = new THREE.Color(l.color ?? 16768176);
      s.setColor(m.r * 3, m.g * 3, m.b * 3);
      s.box(0, d - 0.18, f, 0.3, 0.03, 0.5, {
        top: false,
        bottom: true,
        front: false,
        back: false,
        left: false,
        right: false,
      });
      let h = o.w(0, d - 0.25, f);
      r.circle(t, n, 0.14, u - 1, u + d, {
        tag: 'pole',
        seeThrough: true,
      });
      let g = {
        x: h[0],
        y: h[1],
        z: h[2],
        groundY: e.heightAt(h[0], h[2]),
        color: m,
        intensity: l.intensity ?? 1,
        range: l.range ?? 24,
        kind: l.kind ?? 'street',
        era: {
          past: 1,
          present: 0,
        },
        flicker: 0,
        level: 1,
        idx: this.lamps.length,
        real: false,
      };
      if (a() < 0.09) {
        g.era.present = 0.75;
        g.flicker = 1;
      }
      this.lamps.push(g);
      return g;
    };
    this.addLamp = c;
    for (let t of STREETS) {
      let n = t.dense;
      let r = 1;
      let i = a.range(4, 12);
      for (let a = 2; a < n.length - 2; a++) {
        i += 2;
        if (i < 26) {
          continue;
        }
        i = 0;
        let o = n[a - 1];
        let s = n[a + 1];
        let l = s[0] - o[0];
        let u = s[1] - o[1];
        let d = Math.hypot(l, u);
        l /= d;
        u /= d;
        let f = -u * r;
        let p = l * r;
        let m = t.half + 1.05;
        let h = n[a][0] + f * m;
        let g = n[a][1] + p * m;
        if (Math.hypot(h, g) > 330 || e.asphaltDist(h, g) < 0.6) {
          continue;
        }
        let _ = false;
        for (let e = this.lamps.length - 1; e >= Math.max(0, this.lamps.length - 40); e--) {
          let t = this.lamps[e];
          if (Math.hypot(t.x - h, t.z - g) < 14) {
            _ = true;
            break;
          }
        }
        if (!_) {
          c(h, g, -f, -p, {
            color: t.main ? 16765600 : 16768180,
          });
          r = -r;
        }
      }
    }
    this.posts = o;
    this.bulbs = s;
    this.tex = n;
    this.mats = t;
    this.quality = i;
  }
  finish(e = []) {
    let t = this.mats;
    let n = this.posts.mesh(t.trim, {
      name: 'lamp-posts',
    });
    this.bulbMesh = this.bulbs.mesh(t.bulb, {
      name: 'lamp-bulbs',
      cast: false,
      receive: false,
    });
    this.group.add(n, this.bulbMesh);
    let r = this.lamps;
    let i = r.length;
    let a = new Float32Array(i * 3);
    let o = new Float32Array(i);
    let s = new Float32Array(i * 3);
    let c = new Float32Array(i);
    r.forEach((e, t) => {
      a.set([e.x, e.y - 0.05, e.z], t * 3);
      s.set([e.color.r, e.color.g, e.color.b], t * 3);
      o[t] = 1;
      c[t] = e.kind === 'fence' ? 1.1 : 1.5;
    });
    let l = new THREE.BufferGeometry();
    l.setAttribute('position', new THREE.BufferAttribute(a, 3));
    l.setAttribute('aI', new THREE.BufferAttribute(o, 1));
    l.setAttribute('aCol', new THREE.BufferAttribute(s, 3));
    l.setAttribute('aSize', new THREE.BufferAttribute(c, 1));
    this.glowMat = new THREE.ShaderMaterial({
      uniforms: {
        tGlow: {
          value: this.tex.get('glow'),
        },
        uScale: {
          value: 300,
        },
      },
      vertexShader: glowVS,
      fragmentShader: glowFS,
      transparent: true,
      depthWrite: false,
      blending: 2,
      fog: false,
    });
    this.glow = new THREE.Points(l, this.glowMat);
    this.glow.frustumCulled = false;
    this.glow.renderOrder = 5;
    this.group.add(this.glow);
    let u = new THREE.CylinderGeometry(0.18, 3.2, 1, 14, 1, true);
    u.translate(0, -0.5, 0);
    let d = [];
    let f = [];
    let p = [];
    let m = [];
    let h = [];
    let g = u.attributes.position;
    let _ = u.attributes.normal;
    let v = u.index.array;
    r.forEach((e) => {
      let t = Math.max(2, e.y - e.groundY);
      for (let n = 0; n < v.length; n++) {
        let r = v[n];
        let i = g.getY(r);
        let a = e.kind === 'fence' ? 0.8 : 1;
        d.push(e.x + g.getX(r) * a * (t / 6), e.y + i * t, e.z + g.getZ(r) * a * (t / 6));
        f.push(_.getX(r), _.getY(r), _.getZ(r));
        p.push(1);
        m.push(1 + i);
        h.push(e.color.r, e.color.g, e.color.b);
      }
    });
    let y = new THREE.BufferGeometry();
    y.setAttribute('position', new THREE.Float32BufferAttribute(d, 3));
    y.setAttribute('normal', new THREE.Float32BufferAttribute(f, 3));
    y.setAttribute('aI', new THREE.Float32BufferAttribute(p, 1));
    y.setAttribute('aH', new THREE.Float32BufferAttribute(m, 1));
    y.setAttribute('aCol', new THREE.Float32BufferAttribute(h, 3));
    this.coneVerts = v.length;
    this.coneMat = new THREE.ShaderMaterial({
      uniforms: {
        uStrength: {
          value: 0.07,
        },
      },
      vertexShader: coneVS,
      fragmentShader: coneFS,
      transparent: true,
      depthWrite: false,
      blending: 2,
      side: 2,
      fog: false,
    });
    this.cones = new THREE.Mesh(y, this.coneMat);
    this.cones.frustumCulled = false;
    this.cones.renderOrder = 4;
    this.group.add(this.cones);
    let b = 7.5;
    let x = [];
    let S = [];
    let C = [];
    let w = [];
    r.forEach((e) => {
      let t = [];
      for (let n = 0; n <= 7; n++) {
        for (let r = 0; r <= 7; r++) {
          let i = r / 7;
          let a = n / 7;
          let o = e.x + (i - 0.5) * 2 * b;
          let s = e.z + (a - 0.5) * 2 * b;
          t.push([o, this.hm.heightAt(o, s) + 0.07, s, i, a]);
        }
      }
      for (let n = 0; n < 7; n++) {
        for (let r = 0; r < 7; r++) {
          let i = t[n * 8 + r];
          let a = t[n * 8 + r + 1];
          let o = t[(n + 1) * 8 + r + 1];
          let s = t[(n + 1) * 8 + r];
          for (let t of [i, o, a, i, s, o]) {
            x.push(t[0], t[1], t[2]);
            S.push(t[3], t[4]);
            C.push(1);
            w.push(e.color.r, e.color.g, e.color.b);
          }
        }
      }
    });
    this.poolVerts = 294;
    let T = new THREE.BufferGeometry();
    T.setAttribute('position', new THREE.Float32BufferAttribute(x, 3));
    T.setAttribute('uv', new THREE.Float32BufferAttribute(S, 2));
    T.setAttribute('aI', new THREE.Float32BufferAttribute(C, 1));
    T.setAttribute('aCol', new THREE.Float32BufferAttribute(w, 3));
    this.poolMat = new THREE.ShaderMaterial({
      uniforms: {
        tPool: {
          value: this.tex.get('pool'),
        },
        uNearFade: {
          value: 46,
        },
      },
      vertexShader: poolVS,
      fragmentShader: poolFS,
      transparent: true,
      depthWrite: false,
      blending: 2,
      fog: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    this.pools = new THREE.Mesh(T, this.poolMat);
    this.pools.frustumCulled = false;
    this.pools.renderOrder = 3;
    this.group.add(this.pools);
    this.emitters = [...r, ...e];
    let E = this.quality === 'low' ? 3 : this.quality === 'medium' ? 5 : 7;
    this.pool = [];
    for (let e = 0; e < E; e++) {
      let e = new THREE.PointLight(16777215, 0, 24, 1.6);
      e.castShadow = false;
      this.group.add(e);
      this.pool.push(e);
    }
    this.era = 'past';
    this._t = 1;
    this.applyEra('past', true);
  }
  applyEra(e, t = false) {
    if (this.era !== e || t) {
      this.era = e;
      for (let t of this.lamps) {
        t.level = t.era[e] ?? 0;
      }
      this._writeLevels(true);
    }
  }
  _writeLevels(e = false) {
    let t = this.glow.geometry.attributes.aI;
    let n = this.cones.geometry.attributes.aI;
    let r = this.pools.geometry.attributes.aI;
    for (let i of this.lamps) {
      if (!e && !i.flicker) {
        continue;
      }
      let a = i.cur ?? i.level;
      t.array[i.idx] = a;
      n.array.fill(a, i.idx * this.coneVerts, (i.idx + 1) * this.coneVerts);
      r.array.fill(a, i.idx * this.poolVerts, (i.idx + 1) * this.poolVerts);
    }
    t.needsUpdate = n.needsUpdate = r.needsUpdate = true;
  }
  update(e, t, n) {
    this._t += e;
    let r = false;
    for (let e of this.lamps) {
      if (!e.flicker || e.level <= 0) {
        e.cur = e.level;
        continue;
      }
      let n = Math.sin(t * 23 + e.idx * 7.1) * Math.sin(t * 5.3 + e.idx) + Math.sin(t * 61 + e.idx * 3);
      e.cur = n > 0.6 ? 0.05 : n < -1.2 ? 0 : e.level * (0.85 + Math.sin(t * 40) * 0.15);
      r = true;
    }
    if (r) {
      this._writeLevels(false);
    }
    if (this._t > 0.15) {
      this._t = 0;
      let e = [];
      for (let t of this.emitters) {
        let r = t.cur ?? t.level ?? +!!t.on;
        if (r <= 0.02) {
          continue;
        }
        let i = Math.hypot(t.x - n.x, t.z - n.z, (t.y - n.y) * 0.5);
        if (!(i > 70)) {
          e.push([i / Math.sqrt((t.intensity ?? 1) * r), t]);
        }
      }
      e.sort((e, t) => e[0] - t[0]);
      this.assigned = e.slice(0, this.pool.length).map((e) => e[1]);
    }
    let i = this.assigned || [];
    for (let e = 0; e < this.pool.length; e++) {
      let t = this.pool[e];
      let n = i[e];
      if (!n) {
        t.intensity = 0;
        continue;
      }
      let r = n.cur ?? n.level ?? +!!n.on;
      t.position.set(n.x, n.y - 0.3, n.z);
      t.color.copy(n.color);
      t.distance = n.range ?? 20;
      t.intensity = (n.intensity ?? 1) * r * 22;
    }
    this.glowMat.uniforms.uScale.value = window.innerHeight / (Math.tan((Math.PI * 32.5) / 180) * 2);
  }
}
