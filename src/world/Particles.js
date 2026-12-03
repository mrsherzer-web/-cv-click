import * as THREE from 'three';
import { rng } from '../core/utils.js';
const fieldVS = `
  attribute float aSeed;
  uniform float uTime;
  uniform vec3 uCam;
  uniform float uSize;
  uniform float uBox;
  uniform float uFall;
  uniform float uScale;
  varying float vSeed;
  varying float vFade;
  void main() {
    vSeed = aSeed;
    vec3 p = position;
    p.y -= uTime * uFall * (0.6 + aSeed * 0.8);
    p.x += sin(uTime * 0.3 + aSeed * 40.0) * 1.5 + uTime * 0.25;
    p.z += cos(uTime * 0.27 + aSeed * 31.0) * 1.5;
    vec3 rel = mod(p - uCam + uBox * 0.5, uBox) - uBox * 0.5;
    vec3 wp = uCam + rel;
    vec4 mv = viewMatrix * vec4(wp, 1.0);
    vFade = 1.0 - smoothstep(uBox * 0.3, uBox * 0.5, length(rel));
    gl_PointSize = uSize * uScale * (0.6 + aSeed) / max(0.5, -mv.z);
    gl_Position = projectionMatrix * mv;
  }`;
const fieldFS = `
  uniform sampler2D tTex;
  uniform vec3 uColor;
  uniform float uOpacity;
  uniform float uGlint;
  uniform float uTime;
  varying float vSeed;
  varying float vFade;
  void main() {
    float a = texture2D(tTex, gl_PointCoord).a;
    float glint = 1.0 + uGlint * pow(0.5 + 0.5 * sin(uTime * 3.0 + vSeed * 50.0), 8.0) * 4.0;
    gl_FragColor = vec4(uColor * glint, a * uOpacity * vFade);
  }`;
const riseVS = `
  attribute vec3 aOrigin;
  attribute float aSeed;
  uniform float uTime;
  uniform float uLife;
  uniform float uRise;
  uniform float uSpread;
  uniform float uSize;
  uniform float uScale;
  varying float vT;
  varying float vSeed;
  void main() {
    float t = fract(uTime / uLife + aSeed);
    vT = t;
    vSeed = aSeed;
    vec3 p = aOrigin;
    p.y += t * uRise;
    p.x += sin(aSeed * 91.0 + t * 6.0) * uSpread * t + t * uSpread * 0.6;
    p.z += cos(aSeed * 57.0 + t * 5.0) * uSpread * t;
    vec4 mv = viewMatrix * vec4(p, 1.0);
    gl_PointSize = uSize * uScale * (0.4 + t * 1.2) / max(0.5, -mv.z);
    gl_Position = projectionMatrix * mv;
  }`;
const smokeFS = `
  uniform sampler2D tTex;
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vT;
  varying float vSeed;
  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float a0 = vSeed * 6.28;
    uv = mat2(cos(a0), -sin(a0), sin(a0), cos(a0)) * uv + 0.5;
    float a = texture2D(tTex, uv).a;
    float life = smoothstep(0.0, 0.15, vT) * (1.0 - smoothstep(0.55, 1.0, vT));
    gl_FragColor = vec4(uColor, a * life * uOpacity);
  }`;
const emberFS = `
  uniform sampler2D tTex;
  varying float vT;
  varying float vSeed;
  void main() {
    float a = texture2D(tTex, gl_PointCoord).a;
    float life = (1.0 - vT) * smoothstep(0.0, 0.05, vT);
    float flick = 0.6 + 0.4 * sin(vT * 60.0 + vSeed * 30.0);
    gl_FragColor = vec4(vec3(3.2, 1.1, 0.25) * a * life * flick, 1.0);
  }`;
export class Particles {
  constructor(e) {
    this.group = new THREE.Group();
    this.group.name = 'particles';
    let t = rng(17);
    let n = 1600;
    let r = new Float32Array(n * 3);
    let i = new Float32Array(n);
    for (let e = 0; e < n; e++) {
      r[e * 3] = t() * 50;
      r[e * 3 + 1] = t() * 50;
      r[e * 3 + 2] = t() * 50;
      i[e] = t();
    }
    let a = new THREE.BufferGeometry();
    a.setAttribute('position', new THREE.BufferAttribute(r, 3));
    a.setAttribute('aSeed', new THREE.BufferAttribute(i, 1));
    this.fieldU = {
      uTime: {
        value: 0,
      },
      uCam: {
        value: new THREE.Vector3(),
      },
      uSize: {
        value: 14,
      },
      uBox: {
        value: 50,
      },
      uFall: {
        value: 0.6,
      },
      uScale: {
        value: 1,
      },
      tTex: {
        value: e.get('ash'),
      },
      uColor: {
        value: new THREE.Color(0.75, 0.74, 0.72),
      },
      uOpacity: {
        value: 0.7,
      },
      uGlint: {
        value: 0,
      },
    };
    this.field = new THREE.Points(
      a,
      new THREE.ShaderMaterial({
        uniforms: this.fieldU,
        vertexShader: fieldVS,
        fragmentShader: fieldFS,
        transparent: true,
        depthWrite: false,
        fog: false,
      }),
    );
    this.field.frustumCulled = false;
    this.group.add(this.field);
    this.fieldTime = 0;
    this.smokes = [];
    this.embers = [];
    this.tex = e;
    this.mode = 'present';
  }
  addSource(e, { smoke: t = 26, embers: n = 40, rise: r = 18, color: i = 1841689, opacity: a = 0.55, era: o = 'present' } = {}) {
    let s = rng(e.length * 13 + 5);
    let c = (t, n, r, i) => {
      let a = new Float32Array(t * 3);
      let c = new Float32Array(t);
      for (let n = 0; n < t; n++) {
        let t = e[n % e.length];
        a[n * 3] = t.x + s.range(-0.6, 0.6);
        a[n * 3 + 1] = t.y;
        a[n * 3 + 2] = t.z + s.range(-0.6, 0.6);
        c[n] = s();
      }
      let l = new THREE.BufferGeometry();
      l.setAttribute('position', new THREE.BufferAttribute(new Float32Array(t * 3), 3));
      l.setAttribute('aOrigin', new THREE.BufferAttribute(a, 3));
      l.setAttribute('aSeed', new THREE.BufferAttribute(c, 1));
      let u = new THREE.Points(
        l,
        new THREE.ShaderMaterial({
          uniforms: r,
          vertexShader: riseVS,
          fragmentShader: n,
          transparent: true,
          depthWrite: false,
          fog: false,
          ...i,
        }),
      );
      u.frustumCulled = false;
      u.userData.era = o;
      this.group.add(u);
      return u;
    };
    let l = {
      uTime: {
        value: 0,
      },
      uLife: {
        value: 9,
      },
      uRise: {
        value: r,
      },
      uSpread: {
        value: 4,
      },
      uSize: {
        value: 420,
      },
      uScale: {
        value: 1,
      },
      tTex: {
        value: this.tex.get('smoke'),
      },
      uColor: {
        value: new THREE.Color(i),
      },
      uOpacity: {
        value: a,
      },
    };
    let u = {
      uTime: {
        value: 0,
      },
      uLife: {
        value: 3.2,
      },
      uRise: {
        value: r * 0.6,
      },
      uSpread: {
        value: 2.5,
      },
      uSize: {
        value: 9,
      },
      uScale: {
        value: 1,
      },
      tTex: {
        value: this.tex.get('spark'),
      },
    };
    if (t) {
      this.smokes.push(c(t, smokeFS, l, {}));
    }
    if (n) {
      this.embers.push(
        c(n, emberFS, u, {
          blending: 2,
        }),
      );
    }
  }
  setMode(e) {
    this.mode = e;
    let t = this.fieldU;
    if (e === 'present') {
      t.uColor.value.setRGB(0.62, 0.6, 0.58);
      t.uOpacity.value = 0.75;
      t.uSize.value = 15;
      t.uFall.value = 0.55;
      t.uGlint.value = 0;
      t.tTex.value = this.tex.get('ash');
    } else if (e === 'past') {
      t.uColor.value.setRGB(1, 0.85, 0.6);
      t.uOpacity.value = 0.55;
      t.uSize.value = 6;
      t.uFall.value = 0;
      t.uGlint.value = 1;
      t.tTex.value = this.tex.get('spark');
    } else {
      t.uColor.value.setRGB(0.9, 0.85, 0.75);
      t.uOpacity.value = 0.25;
      t.uSize.value = 4;
      t.uFall.value = 0.05;
      t.uGlint.value = 0.4;
      t.tTex.value = this.tex.get('spark');
    }
    for (let t of [...this.smokes, ...this.embers]) {
      t.visible = t.userData.era === e || t.userData.era === 'all';
    }
  }
  update(e, t, n, r) {
    if (!r) {
      this.fieldTime += e;
    }
    let i = this.fieldU;
    i.uTime.value = this.fieldTime;
    i.uCam.value.copy(n);
    let a = window.innerHeight / 800;
    i.uScale.value = a;
    for (let e of [...this.smokes, ...this.embers]) {
      e.material.uniforms.uTime.value = r ? e.material.uniforms.uTime.value : t;
      e.material.uniforms.uScale.value = a;
    }
  }
}
