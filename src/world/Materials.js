import * as THREE from 'three';

export class Materials {
  constructor(e) {
    this.tex = e, this.u = {
      uLights: {
        value: 1
      },
      uEmber: {
        value: 1
      },
      uTime: {
        value: 0
      },
      uWind: {
        value: 1
      }
    };
    let t = this.u,
      n = e => new THREE.MeshStandardMaterial({
        roughness: .9,
        metalness: 0,
        ...e
      });
    this.plaster = n({
      map: e.get("plaster"),
      vertexColors: !0,
      roughness: .96
    }), this.stone = n({
      map: e.get("stone"),
      vertexColors: !0,
      roughness: .9
    }), this.roof = n({
      map: e.get("roofTiles"),
      vertexColors: !0,
      roughness: .78
    }), this.concrete = n({
      map: e.get("plaster"),
      vertexColors: !0,
      roughness: .97
    }), this.trim = n({
      vertexColors: !0,
      roughness: .55,
      metalness: .25
    }), this.metal = n({
      map: e.get("metal"),
      vertexColors: !0,
      roughness: .6,
      metalness: .45
    }), this.wood = n({
      map: e.get("wood"),
      vertexColors: !0,
      roughness: .82
    }), this.plain = n({
      vertexColors: !0,
      roughness: .9
    }), this.dark = n({
      color: 0x0b0b0c,
      roughness: 1
    }), this.window = n({
      map: e.get("windows"),
      emissiveMap: e.get("windowsLit"),
      emissive: 0xffffff,
      emissiveIntensity: 2.2,
      roughness: .3,
      metalness: .1,
      vertexColors: !0
    }), this.window.onBeforeCompile = e => {
      e.uniforms.uLights = t.uLights, e.vertexShader = e.vertexShader.replace("#include <common>", `#include <common>
attribute float aLit;
varying float vLit;`).replace("#include <begin_vertex>", `#include <begin_vertex>
vLit = aLit;`), e.fragmentShader = e.fragmentShader.replace("#include <common>", `#include <common>
uniform float uLights;
varying float vLit;`).replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
totalEmissiveRadiance *= vLit * uLights;`);
    }, this.window.customProgramCacheKey = () => "katzir-window", this.bulb = new THREE.MeshBasicMaterial({
      vertexColors: !0,
      toneMapped: !0
    }), this.charred = n({
      map: e.get("charred"),
      emissiveMap: e.get("charredEmissive"),
      emissive: 0xff5a14,
      emissiveIntensity: 1.6,
      roughness: 1,
      vertexColors: !0
    }), this.charred.onBeforeCompile = e => {
      e.uniforms.uEmber = t.uEmber, e.uniforms.uTime = t.uTime, e.vertexShader = e.vertexShader.replace("#include <common>", `#include <common>
varying vec3 vEmberPos;`).replace("#include <worldpos_vertex>", `#include <worldpos_vertex>
vEmberPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`), e.fragmentShader = e.fragmentShader.replace("#include <common>", `#include <common>
uniform float uEmber;
uniform float uTime;
varying vec3 vEmberPos;`).replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
          float flick = 0.55 + 0.45 * sin(uTime * 1.7 + vEmberPos.x * 0.9 + vEmberPos.y * 1.3) * sin(uTime * 0.63 + vEmberPos.z * 0.7);
          totalEmissiveRadiance *= uEmber * flick;`);
    }, this.charred.customProgramCacheKey = () => "katzir-charred", this.foliage = n({
      vertexColors: !0,
      roughness: .85,
      flatShading: !0
    }), this.addWind(this.foliage, .12), this.bark = n({
      map: e.get("bark"),
      vertexColors: !0,
      roughness: .95
    });
  }
  addWind(e, t) {
    let n = this.u;
    e.onBeforeCompile = e => {
      e.uniforms.uTime = n.uTime, e.uniforms.uWind = n.uWind, e.vertexShader = e.vertexShader.replace("#include <common>", `#include <common>
uniform float uTime;
uniform float uWind;`).replace("#include <begin_vertex>", `#include <begin_vertex>
          #ifdef USE_INSTANCING
            vec3 iPos = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
          #else
            vec3 iPos = vec3(0.0);
          #endif
          float sway = max(position.y - 1.0, 0.0) * ${t.toFixed(3)} * uWind;
          transformed.x += sin(uTime * 1.3 + iPos.x * 0.3 + position.y * 0.4) * sway * 0.4;
          transformed.z += cos(uTime * 1.1 + iPos.z * 0.3 + position.x * 0.3) * sway * 0.3;`);
    }, e.customProgramCacheKey = () => "katzir-wind-" + t;
  }
  update(e) {
    this.u.uTime.value = e;
  }
}
