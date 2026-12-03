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
    this.hm = e, this.group = new THREE.Group(), this.group.name = "street-lights", this.lamps = [];
    let a = rng(31337),
      o = new GeoBuilder(),
      s = new GeoBuilder(),
      c = (t, n, i, c, l = {}) => {
        let u = e.heightAt(t, n),
          d = l.h ?? 6.4,
          f = l.arm ?? 1.3,
          p = Math.atan2(i, c);
        o.setTransform(t, u, n, p), s.setTransform(t, u, n, p), o.setColor(l.postColor ?? 0x6c7074), o.cylinder(0, 0, 0, .09, d, 6, {
          r2: .06
        }), o.box(0, d - .05, f / 2, .08, .08, f), o.setColor(0x3a3d40), o.box(0, d - .1, f, .36, .14, .6);
        let m = new THREE.Color(l.color ?? 0xffdcb0);
        s.setColor(m.r * 3, m.g * 3, m.b * 3), s.box(0, d - .18, f, .3, .03, .5, {
          top: !1,
          bottom: !0,
          front: !1,
          back: !1,
          left: !1,
          right: !1
        });
        let h = o.w(0, d - .25, f);
        r.circle(t, n, .14, u - 1, u + d, {
          tag: "pole",
          seeThrough: !0
        });
        let g = {
          x: h[0],
          y: h[1],
          z: h[2],
          groundY: e.heightAt(h[0], h[2]),
          color: m,
          intensity: l.intensity ?? 1,
          range: l.range ?? 24,
          kind: l.kind ?? "street",
          era: {
            past: 1,
            present: 0
          },
          flicker: 0,
          level: 1,
          idx: this.lamps.length,
          real: !1
        };
        return a() < .09 && (g.era.present = .75, g.flicker = 1), this.lamps.push(g), g;
      };
    this.addLamp = c;
    for (let t of STREETS) {
      let n = t.dense,
        r = 1,
        i = a.range(4, 12);
      for (let a = 2; a < n.length - 2; a++) {
        if (i += 2, i < 26) continue;
        i = 0;
        let o = n[a - 1],
          s = n[a + 1],
          l = s[0] - o[0],
          u = s[1] - o[1],
          d = Math.hypot(l, u);
        l /= d, u /= d;
        let f = -u * r,
          p = l * r,
          m = t.half + 1.05,
          h = n[a][0] + f * m,
          g = n[a][1] + p * m;
        if (Math.hypot(h, g) > 330 || e.asphaltDist(h, g) < .6) continue;
        let _ = !1;
        for (let e = this.lamps.length - 1; e >= Math.max(0, this.lamps.length - 40); e--) {
          let t = this.lamps[e];
          if (Math.hypot(t.x - h, t.z - g) < 14) {
            _ = !0;
            break;
          }
        }
        _ || (c(h, g, -f, -p, {
          color: t.main ? 0xffd2a0 : 0xffdcb4
        }), r = -r);
      }
    }
    this.posts = o, this.bulbs = s, this.tex = n, this.mats = t, this.quality = i;
  }
  finish(e = []) {
    let t = this.mats,
      n = this.posts.mesh(t.trim, {
        name: "lamp-posts"
      });
    this.bulbMesh = this.bulbs.mesh(t.bulb, {
      name: "lamp-bulbs",
      cast: !1,
      receive: !1
    }), this.group.add(n, this.bulbMesh);
    let r = this.lamps,
      i = r.length,
      a = new Float32Array(i * 3),
      o = new Float32Array(i),
      s = new Float32Array(i * 3),
      c = new Float32Array(i);
    r.forEach((e, t) => {
      a.set([e.x, e.y - .05, e.z], t * 3), s.set([e.color.r, e.color.g, e.color.b], t * 3), o[t] = 1, c[t] = e.kind === "fence" ? 1.1 : 1.5;
    });
    let l = new THREE.BufferGeometry();
    l.setAttribute("position", new THREE.BufferAttribute(a, 3)), l.setAttribute("aI", new THREE.BufferAttribute(o, 1)), l.setAttribute("aCol", new THREE.BufferAttribute(s, 3)), l.setAttribute("aSize", new THREE.BufferAttribute(c, 1)), this.glowMat = new THREE.ShaderMaterial({
      uniforms: {
        tGlow: {
          value: this.tex.get("glow")
        },
        uScale: {
          value: 300
        }
      },
      vertexShader: glowVS,
      fragmentShader: glowFS,
      transparent: !0,
      depthWrite: !1,
      blending: 2,
      fog: !1
    }), this.glow = new THREE.Points(l, this.glowMat), this.glow.frustumCulled = !1, this.glow.renderOrder = 5, this.group.add(this.glow);
    let u = new THREE.CylinderGeometry(.18, 3.2, 1, 14, 1, !0);
    u.translate(0, -.5, 0);
    let d = [],
      f = [],
      p = [],
      m = [],
      h = [],
      g = u.attributes.position,
      _ = u.attributes.normal,
      v = u.index.array;
    r.forEach(e => {
      let t = Math.max(2, e.y - e.groundY);
      for (let n = 0; n < v.length; n++) {
        let r = v[n],
          i = g.getY(r),
          a = e.kind === "fence" ? .8 : 1;
        d.push(e.x + g.getX(r) * a * (t / 6), e.y + i * t, e.z + g.getZ(r) * a * (t / 6)), f.push(_.getX(r), _.getY(r), _.getZ(r)), p.push(1), m.push(1 + i), h.push(e.color.r, e.color.g, e.color.b);
      }
    });
    let y = new THREE.BufferGeometry();
    y.setAttribute("position", new THREE.Float32BufferAttribute(d, 3)), y.setAttribute("normal", new THREE.Float32BufferAttribute(f, 3)), y.setAttribute("aI", new THREE.Float32BufferAttribute(p, 1)), y.setAttribute("aH", new THREE.Float32BufferAttribute(m, 1)), y.setAttribute("aCol", new THREE.Float32BufferAttribute(h, 3)), this.coneVerts = v.length, this.coneMat = new THREE.ShaderMaterial({
      uniforms: {
        uStrength: {
          value: .07
        }
      },
      vertexShader: coneVS,
      fragmentShader: coneFS,
      transparent: !0,
      depthWrite: !1,
      blending: 2,
      side: 2,
      fog: !1
    }), this.cones = new THREE.Mesh(y, this.coneMat), this.cones.frustumCulled = !1, this.cones.renderOrder = 4, this.group.add(this.cones);
    let b = 7.5,
      x = [],
      S = [],
      C = [],
      w = [];
    r.forEach(e => {
      let t = [];
      for (let n = 0; n <= 7; n++) for (let r = 0; r <= 7; r++) {
        let i = r / 7,
          a = n / 7,
          o = e.x + (i - .5) * 2 * b,
          s = e.z + (a - .5) * 2 * b;
        t.push([o, this.hm.heightAt(o, s) + .07, s, i, a]);
      }
      for (let n = 0; n < 7; n++) for (let r = 0; r < 7; r++) {
        let i = t[n * 8 + r],
          a = t[n * 8 + r + 1],
          o = t[(n + 1) * 8 + r + 1],
          s = t[(n + 1) * 8 + r];
        for (let t of [i, o, a, i, s, o]) x.push(t[0], t[1], t[2]), S.push(t[3], t[4]), C.push(1), w.push(e.color.r, e.color.g, e.color.b);
      }
    }), this.poolVerts = 294;
    let T = new THREE.BufferGeometry();
    T.setAttribute("position", new THREE.Float32BufferAttribute(x, 3)), T.setAttribute("uv", new THREE.Float32BufferAttribute(S, 2)), T.setAttribute("aI", new THREE.Float32BufferAttribute(C, 1)), T.setAttribute("aCol", new THREE.Float32BufferAttribute(w, 3)), this.poolMat = new THREE.ShaderMaterial({
      uniforms: {
        tPool: {
          value: this.tex.get("pool")
        },
        uNearFade: {
          value: 46
        }
      },
      vertexShader: poolVS,
      fragmentShader: poolFS,
      transparent: !0,
      depthWrite: !1,
      blending: 2,
      fog: !1,
      polygonOffset: !0,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    }), this.pools = new THREE.Mesh(T, this.poolMat), this.pools.frustumCulled = !1, this.pools.renderOrder = 3, this.group.add(this.pools), this.emitters = [...r, ...e];
    let E = this.quality === "low" ? 3 : this.quality === "medium" ? 5 : 7;
    this.pool = [];
    for (let e = 0; e < E; e++) {
      let e = new THREE.PointLight(0xffffff, 0, 24, 1.6);
      e.castShadow = !1, this.group.add(e), this.pool.push(e);
    }
    this.era = "past", this._t = 1, this.applyEra("past", !0);
  }
  applyEra(e, t = !1) {
    if (this.era !== e || t) {
      this.era = e;
      for (let t of this.lamps) t.level = t.era[e] ?? 0;
      this._writeLevels(!0);
    }
  }
  _writeLevels(e = !1) {
    let t = this.glow.geometry.attributes.aI,
      n = this.cones.geometry.attributes.aI,
      r = this.pools.geometry.attributes.aI;
    for (let i of this.lamps) {
      if (!e && !i.flicker) continue;
      let a = i.cur ?? i.level;
      t.array[i.idx] = a, n.array.fill(a, i.idx * this.coneVerts, (i.idx + 1) * this.coneVerts), r.array.fill(a, i.idx * this.poolVerts, (i.idx + 1) * this.poolVerts);
    }
    t.needsUpdate = n.needsUpdate = r.needsUpdate = !0;
  }
  update(e, t, n) {
    this._t += e;
    let r = !1;
    for (let e of this.lamps) {
      if (!e.flicker || e.level <= 0) {
        e.cur = e.level;
        continue;
      }
      let n = Math.sin(t * 23 + e.idx * 7.1) * Math.sin(t * 5.3 + e.idx) + Math.sin(t * 61 + e.idx * 3);
      e.cur = n > .6 ? .05 : n < -1.2 ? 0 : e.level * (.85 + .15 * Math.sin(t * 40)), r = !0;
    }
    if (r && this._writeLevels(!1), this._t > .15) {
      this._t = 0;
      let e = [];
      for (let t of this.emitters) {
        let r = t.cur ?? t.level ?? +!!t.on;
        if (r <= .02) continue;
        let i = Math.hypot(t.x - n.x, t.z - n.z, (t.y - n.y) * .5);
        i > 70 || e.push([i / Math.sqrt((t.intensity ?? 1) * r), t]);
      }
      e.sort((e, t) => e[0] - t[0]), this.assigned = e.slice(0, this.pool.length).map(e => e[1]);
    }
    let i = this.assigned || [];
    for (let e = 0; e < this.pool.length; e++) {
      let t = this.pool[e],
        n = i[e];
      if (!n) {
        t.intensity = 0;
        continue;
      }
      let r = n.cur ?? n.level ?? +!!n.on;
      t.position.set(n.x, n.y - .3, n.z), t.color.copy(n.color), t.distance = n.range ?? 20, t.intensity = (n.intensity ?? 1) * r * 22;
    }
    this.glowMat.uniforms.uScale.value = window.innerHeight / (2 * Math.tan(32.5 * Math.PI / 180));
  }
}
