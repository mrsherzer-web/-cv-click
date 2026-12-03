import * as THREE from 'three';
import { rng } from '../core/utils.js';
export const NOISE_GLSL = `
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}
float fbm3(vec3 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { s += a * snoise(p); p *= 2.07; a *= 0.5; }
  return s;
}`;
const fireballVS = `
  uniform float uTime;
  uniform float uAmp;
  varying float vN;
  varying vec3 vNormalW;
  varying vec3 vViewDir;
  varying vec3 vLocal;
  ${NOISE_GLSL}
  void main() {
    vec3 p = position;
    float n = fbm3(normalize(position) * 1.7 + vec3(0.0, -uTime * 0.6, uTime * 0.2));
    vN = n;
    p += normal * n * uAmp;
    vLocal = p;
    vec4 wp = modelMatrix * vec4(p, 1.0);
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - wp.xyz);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }`;
const fireballFS = `
  uniform float uTime;
  uniform float uHeat;
  uniform float uOpacity;
  varying float vN;
  varying vec3 vNormalW;
  varying vec3 vViewDir;
  varying vec3 vLocal;
  ${NOISE_GLSL}
  void main() {
    float fres = clamp(dot(normalize(vNormalW), normalize(vViewDir)), 0.0, 1.0);
    float detail = fbm3(vLocal * 0.9 + vec3(0.0, -uTime * 1.3, 0.0));
    // more turbulence, less glare: the frozen ball should read as fire, not as a light
    float t = clamp(fres * 0.72 + detail * 0.62 + vN * 0.45 - 0.06, 0.0, 1.0);
    vec3 smoke = vec3(0.06, 0.04, 0.03);
    vec3 red = vec3(0.75, 0.1, 0.015);
    vec3 orange = vec3(1.7, 0.48, 0.06);
    vec3 yellow = vec3(2.3, 1.25, 0.28);
    vec3 white = vec3(3.0, 2.3, 1.2);
    vec3 col = mix(smoke, red, smoothstep(0.08, 0.32, t));
    col = mix(col, orange, smoothstep(0.32, 0.56, t));
    col = mix(col, yellow, smoothstep(0.58, 0.82, t));
    col = mix(col, white, smoothstep(0.9, 1.0, t));
    col *= uHeat;
    float edge = smoothstep(0.0, 0.25, fres + detail * 0.3);
    float alpha = uOpacity * edge;
    if (!gl_FrontFacing) {
      // Seen from the inside (chapter 2 walks into the fire): a veil of heat with holes in it,
      // so the room stays readable through the flames instead of a flat orange screen.
      float holes = smoothstep(-0.3, 0.5, detail + vN * 0.6);
      col = mix(orange, yellow, holes * 0.6) * uHeat;
      alpha = uOpacity * (0.1 + 0.24 * holes);
    }
    gl_FragColor = vec4(col, alpha);
  }`;
export class Fireball {
  constructor(e = 3.5, t = 4) {
    this.uniforms = {
      uTime: {
        value: 3.7,
      },
      uAmp: {
        value: e * 0.32,
      },
      uHeat: {
        value: 1,
      },
      uOpacity: {
        value: 1,
      },
    };
    this.mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: fireballVS,
      fragmentShader: fireballFS,
      transparent: true,
      depthWrite: true,
      fog: false,
    });
    this.mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(e, t), this.mat);
    this.mesh.frustumCulled = true;
    this.frozen = true;
    this.frozenTime = 3.7;
  }
  update(e) {
    this.uniforms.uTime.value = this.frozen ? this.frozenTime + Math.sin(e * 0.35) * 0.012 : e;
  }
}
const flameVS = `
  attribute vec4 aFlame; // xyz offset, w scale
  attribute float aSeed;
  uniform float uTime;
  uniform float uIntensity;
  varying vec2 vUv;
  varying float vSeed;
  void main() {
    vUv = uv;
    vSeed = aSeed;
    vec3 center = aFlame.xyz;
    float s = aFlame.w * uIntensity;
    vec3 camRight = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
    vec3 up = vec3(0.0, 1.0, 0.0);
    vec3 wp = center + camRight * position.x * s + up * (position.y + 0.5) * s * 1.6;
    gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
  }`;
const flameFS = `
  uniform float uTime;
  varying vec2 vUv;
  varying float vSeed;
  ${NOISE_GLSL}
  void main() {
    vec2 uv = vUv;
    float n = snoise(vec3(uv.x * 3.0, uv.y * 2.4 - uTime * 2.2, vSeed * 7.0)) * 0.5 + 0.5;
    float n2 = snoise(vec3(uv.x * 7.0, uv.y * 6.0 - uTime * 3.7, vSeed * 3.0)) * 0.5 + 0.5;
    float w = (1.0 - uv.y) * 0.5 + 0.08;
    float d = abs(uv.x - 0.5 + (n - 0.5) * 0.25 * uv.y) / w;
    float shape = 1.0 - smoothstep(0.55, 1.0, d + (n2 - 0.5) * 0.5);
    shape *= smoothstep(1.0, 0.45, uv.y + n * 0.2) * smoothstep(0.0, 0.08, uv.y);
    if (shape < 0.02) discard;
    float core = smoothstep(0.35, 0.95, shape) * (1.0 - uv.y);
    vec3 col = mix(vec3(1.6, 0.25, 0.03), vec3(4.0, 2.2, 0.6), core);
    gl_FragColor = vec4(col * shape, shape);
  }`;
export class Flames {
  constructor(e = 256) {
    this.max = e;
    let t = new THREE.InstancedBufferGeometry();
    let n = new THREE.PlaneGeometry(1, 1);
    t.index = n.index;
    t.attributes.position = n.attributes.position;
    t.attributes.uv = n.attributes.uv;
    this.aFlame = new THREE.InstancedBufferAttribute(new Float32Array(e * 4), 4);
    this.aSeed = new THREE.InstancedBufferAttribute(new Float32Array(e), 1);
    t.setAttribute('aFlame', this.aFlame);
    t.setAttribute('aSeed', this.aSeed);
    t.instanceCount = 0;
    this.uniforms = {
      uTime: {
        value: 0,
      },
      uIntensity: {
        value: 1,
      },
    };
    this.mesh = new THREE.Mesh(
      t,
      new THREE.ShaderMaterial({
        uniforms: this.uniforms,
        vertexShader: flameVS,
        fragmentShader: flameFS,
        transparent: true,
        depthWrite: false,
        blending: 2,
        side: 2,
        fog: false,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 6;
    this.count = 0;
    this.R = rng(66);
  }
  add(e, t, n, r) {
    if (this.count >= this.max) {
      return -1;
    }
    let i = this.count++;
    this.aFlame.setXYZW(i, e, t, n, r);
    this.aSeed.setX(i, this.R() * 10);
    this.aFlame.needsUpdate = this.aSeed.needsUpdate = true;
    this.mesh.geometry.instanceCount = this.count;
    return i;
  }
  set(e, t, n, r, i) {
    this.aFlame.setXYZW(e, t, n, r, i);
    this.aFlame.needsUpdate = true;
  }
  clear() {
    this.count = 0;
    this.mesh.geometry.instanceCount = 0;
  }
  update(e) {
    this.uniforms.uTime.value = e;
  }
}
export class Debris {
  constructor(e, t = 220, n = 8) {
    let r = rng(n);
    this.center = e.clone();
    let i = new THREE.BoxGeometry(1, 1, 1);
    let a = new THREE.MeshStandardMaterial({
      vertexColors: false,
      roughness: 0.8,
    });
    this.mesh = new THREE.InstancedMesh(i, a, t);
    this.items = [];
    let o = new THREE.Color();
    for (let e = 0; e < t; e++) {
      let t = r();
      let n = new THREE.Vector3(r.range(-1, 1), r.range(0.1, 1.2), r.range(-1, 1)).normalize();
      let i = r.range(4, 15);
      let a =
        t < 0.4
          ? new THREE.Vector3(0.32, 0.03, 0.42)
          : t < 0.7
            ? new THREE.Vector3(0.12, 0.05, r.range(0.6, 1.8))
            : new THREE.Vector3(r.range(0.15, 0.4), 0.01, r.range(0.15, 0.35));
      this.items.push({
        dir: n,
        speed: i,
        size: a,
        spin: new THREE.Vector3(r.range(-6, 6), r.range(-6, 6), r.range(-6, 6)),
        start: new THREE.Vector3(r.range(-2, 2), r.range(0.5, 4), r.range(-2, 2)),
      });
      if (t < 0.4) {
        o.setRGB(0.6, 0.2, 0.1);
      } else if (t < 0.7) {
        o.setRGB(0.35, 0.24, 0.15);
      } else {
        o.setRGB(0.55, 0.7, 0.8);
      }
      this.mesh.setColorAt(e, o);
    }
    this.mesh.castShadow = true;
    this.mesh.frustumCulled = false;
    this.setProgress(0.35);
  }
  setProgress(e) {
    let t = new THREE.Matrix4();
    let n = new THREE.Quaternion();
    let r = new THREE.Euler();
    let i = new THREE.Vector3();
    let a = e * 1.4;
    this.items.forEach((e, o) => {
      i.copy(e.start).addScaledVector(e.dir, e.speed * a);
      i.y -= a * 4.9 * a * 0.4;
      i.add(this.center);
      r.set(e.spin.x * a, e.spin.y * a, e.spin.z * a);
      n.setFromEuler(r);
      t.compose(i, n, e.size);
      this.mesh.setMatrixAt(o, t);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
