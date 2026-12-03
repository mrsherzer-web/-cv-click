import * as THREE from 'three';
import { WORLD_SIZE } from './Layout.js';
import { baseHeight } from './Heightmap.js';
const RINGS = [4, 10, 20, 36, 60, 95, 145, 215, 310, 440, 620, 860, 1180, 1600, 2150, 2850, WORLD_SIZE - 480];
export class Terrain {
  constructor(e, t, n) {
    this.hm = e;
    let r = e.half;
    let i = e.n;
    let a = [];
    for (let t = 0; t < i; t++) {
      a.push(-r + t * e.res);
    }
    let o = [
      ...RINGS.slice()
        .reverse()
        .map((e) => -r - e),
      ...a,
      ...RINGS.map((e) => r + e),
    ];
    let s = o.length;
    let c = RINGS.length;
    let l = new Float32Array(s * s * 3);
    for (let t = 0; t < s; t++) {
      let n = o[t];
      for (let r = 0; r < s; r++) {
        let a = o[r];
        let u = r - c;
        let d = t - c;
        let f = u >= 0 && u < i && d >= 0 && d < i ? e.grid[d * i + u] : baseHeight(a, n);
        let p = (t * s + r) * 3;
        l[p] = a;
        l[p + 1] = f;
        l[p + 2] = n;
      }
    }
    let u = new Uint32Array((s - 1) * (s - 1) * 6);
    let d = 0;
    for (let e = 0; e < s - 1; e++) {
      for (let t = 0; t < s - 1; t++) {
        let n = e * s + t;
        let r = n + 1;
        let i = n + s;
        let a = i + 1;
        u[d++] = n;
        u[d++] = a;
        u[d++] = r;
        u[d++] = n;
        u[d++] = i;
        u[d++] = a;
      }
    }
    let f = new THREE.BufferGeometry();
    f.setAttribute('position', new THREE.BufferAttribute(l, 3));
    f.setIndex(new THREE.BufferAttribute(u, 1));
    f.computeVertexNormals();
    f.computeBoundingSphere();
    let p = new THREE.DataTexture(n.data, n.size, n.size, THREE.RGBAFormat);
    p.colorSpace = '';
    p.magFilter = THREE.LinearFilter;
    p.minFilter = THREE.LinearMipmapLinearFilter;
    p.generateMipmaps = true;
    p.needsUpdate = true;
    this.uniforms = {
      uGround: {
        value: p,
      },
      uGroundHalf: {
        value: n.half,
      },
      tDry: {
        value: t.get('dryGrass'),
      },
      tLawn: {
        value: t.get('lawn'),
      },
      tRock: {
        value: t.get('rock'),
      },
      tDirt: {
        value: t.get('dirt'),
      },
      tAsphalt: {
        value: t.get('asphalt'),
      },
      tPavers: {
        value: t.get('pavers'),
      },
      tNoise: {
        value: t.get('noise'),
      },
      uBurnCenter: {
        value: new THREE.Vector3(),
      },
      uBurnRadius: {
        value: 26,
      },
      uBurn: {
        value: 0,
      },
      uDawn: {
        value: 0,
      },
    };
    let m = new THREE.MeshStandardMaterial({
      color: 16777215,
      roughness: 0.93,
      metalness: 0,
    });
    let g = this.uniforms;
    m.onBeforeCompile = (e) => {
      Object.assign(e.uniforms, g);
      e.vertexShader = e.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
varying vec3 vWPos;
varying vec3 vWNrm;`,
        )
        .replace(
          '#include <worldpos_vertex>',
          `#include <worldpos_vertex>
vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
vWNrm = normalize(mat3(modelMatrix) * objectNormal);`,
        );
      e.fragmentShader = e.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
varying vec3 vWPos;
varying vec3 vWNrm;
uniform sampler2D uGround, tDry, tLawn, tRock, tDirt, tAsphalt, tPavers, tNoise;
uniform float uGroundHalf, uBurnRadius, uBurn;
uniform vec3 uBurnCenter;
float gRough = 0.93;
float gHeight = 0.0;`,
        )
        .replace(
          '#include <map_fragment>',
          `
  vec2 gUv = (vWPos.xz + uGroundHalf) / (2.0 * uGroundHalf);
  vec4 gm = texture2D(uGround, gUv);
  float insideMap = step(abs(vWPos.x), uGroundHalf - 2.0) * step(abs(vWPos.z), uGroundHalf - 2.0);
  float sa = mix(10.0, gm.r * 16.0 - 6.0, insideMap);
  float sp = mix(10.0, gm.g * 16.0 - 6.0, insideMap);
  float dirtM = gm.b * insideMap;
  float lawnM = gm.a * insideMap;
  vec4 nz = texture2D(tNoise, vWPos.xz * 0.0035);
  vec4 nz2 = texture2D(tNoise, vWPos.xz * 0.031);
  float slope = 1.0 - clamp(vWNrm.y, 0.0, 1.0);
  vec3 dry = texture2D(tDry, vWPos.xz * 0.23).rgb;
  vec3 dry2 = texture2D(tDry, vWPos.xz * 0.057 + 0.37).rgb;
  dry = mix(dry, dry2, 0.4) * (0.78 + 0.42 * nz.r);
  vec3 rockC = texture2D(tRock, vWPos.xz * 0.11 + vec2(0.0, vWPos.y * 0.11)).rgb;
  vec3 dirtC = texture2D(tDirt, vWPos.xz * 0.28).rgb;
  vec3 lawnC = texture2D(tLawn, vWPos.xz * 0.33).rgb * (0.85 + 0.3 * nz2.r);
  float rockM = smoothstep(0.26, 0.48, slope + (nz.g - 0.5) * 0.35);
  rockM = max(rockM, smoothstep(0.66, 0.82, nz2.a) * 0.85 * (1.0 - lawnM));
  vec3 col = mix(dry, rockC, rockM);
  col = mix(col, dirtC, clamp(dirtM + smoothstep(0.66, 0.86, nz.a) * 0.45 * (1.0 - lawnM), 0.0, 1.0));
  col = mix(col, lawnC, lawnM);
  float town = 1.0 - smoothstep(300.0, 318.0, length(vWPos.xz));
  float aa = fwidth(sa) * 1.3 + 0.015;
  float aa2 = fwidth(sp) * 1.3 + 0.015;
  float asphaltM = 1.0 - smoothstep(-aa, aa, sa);
  float curbM = (1.0 - asphaltM) * (1.0 - smoothstep(0.26 - aa, 0.26 + aa, sa)) * town;
  float walkM = (1.0 - asphaltM) * (1.0 - curbM) * (1.0 - smoothstep(1.95 - aa, 1.95 + aa, sa)) * town;
  float plazaM = 1.0 - smoothstep(-aa2, aa2, sp);
  vec3 asph = texture2D(tAsphalt, vWPos.xz * 0.21).rgb * (0.86 + 0.26 * nz.r);
  vec3 pav = texture2D(tPavers, vWPos.xz * 0.5).rgb * (0.9 + 0.15 * nz.b);
  // red-white painted curb segments near the centre, plain concrete elsewhere
  float stripe = step(0.5, fract((vWPos.x + vWPos.z) * 0.5));
  float painted = step(length(vWPos.xz), 60.0);
  vec3 curbC = mix(vec3(0.6, 0.59, 0.56), mix(vec3(0.62, 0.08, 0.06), vec3(0.85, 0.85, 0.82), stripe), painted);
  col = mix(col, pav, clamp(max(walkM, plazaM), 0.0, 1.0));
  col = mix(col, curbC * (0.9 + 0.1 * nz2.b), curbM);
  col = mix(col, asph, asphaltM);
  gRough = mix(0.93, 0.72, asphaltM);
  gRough = mix(gRough, 0.82, max(walkM, plazaM));
  float bd = length(vWPos.xz - uBurnCenter.xz) + (nz2.r - 0.5) * 9.0;
  float burnM = uBurn * (1.0 - smoothstep(uBurnRadius * 0.55, uBurnRadius, bd));
  // Relief: the brightness of the blended ground doubles as a height field (see the normal
  // perturbation below). Asphalt is flatter than soil, stones and pavers.
  // Fades out with distance: far away one pixel covers many stones and the relief would shimmer.
  gHeight = dot(col, vec3(0.35, 0.5, 0.15)) * mix(2.4, 1.2, asphaltM) * (1.0 - smoothstep(14.0, 55.0, length(vViewPosition)));
  col = mix(col, col * vec3(0.10, 0.09, 0.085) + vec3(0.012, 0.011, 0.01), burnM);
  diffuseColor.rgb *= col;
`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
  {
    // Screen-space bump from gHeight (same construction as three's bump mapping, without a
    // texture): grass tufts, stones and paver joints catch the light of the moon and the lamp.
    vec3 bSx = normalize(dFdx(-vViewPosition));
    vec3 bSy = normalize(dFdy(-vViewPosition));
    vec3 bR1 = cross(bSy, normal);
    vec3 bR2 = cross(normal, bSx);
    float bDet = dot(bSx, bR1);
    vec3 bGrad = sign(bDet) * (dFdx(gHeight) * bR1 + dFdy(gHeight) * bR2);
    normal = normalize(abs(bDet) * normal - bGrad);
  }`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
roughnessFactor = gRough;`,
        );
    };
    m.customProgramCacheKey = () => 'katzir-terrain-v2';
    this.material = m;
    this.mesh = new THREE.Mesh(f, m);
    this.mesh.receiveShadow = true;
    this.mesh.castShadow = false;
    this.mesh.frustumCulled = false;
    this.mesh.name = 'terrain';
  }
}
