import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { CamcorderShader } from './CamcorderShader.js';

export const QUALITY = {
  low: {
    pixelRatio: .75,
    shadows: !1,
    shadowSize: 0,
    bloom: !1,
    msaa: 0,
    terrainRes: 4,
    flashShadow: !1,
    drawDist: 260,
    grass: 0
  },
  medium: {
    pixelRatio: 1,
    shadows: !0,
    shadowSize: 1024,
    bloom: !0,
    msaa: 0,
    terrainRes: 3,
    flashShadow: !1,
    drawDist: 360,
    grass: 1
  },
  high: {
    pixelRatio: 1.25,
    shadows: !0,
    shadowSize: 2048,
    bloom: !0,
    msaa: 4,
    terrainRes: 2,
    flashShadow: !0,
    drawDist: 520,
    grass: 2
  },
  ultra: {
    pixelRatio: 2,
    shadows: !0,
    shadowSize: 4096,
    bloom: !0,
    msaa: 4,
    terrainRes: 2,
    flashShadow: !0,
    drawDist: 700,
    grass: 3
  }
};

export class Renderer {
  constructor(e, t = "high") {
    this.canvas = e, this.q = QUALITY[t] || QUALITY.high, this.qualityName = t, this.renderer = new THREE.WebGLRenderer({
      canvas: e,
      antialias: !1,
      powerPreference: "high-performance",
      stencil: !1,
      depth: !0,
      preserveDrawingBuffer: !1
    });
    let n = this.renderer;
    n.outputColorSpace = THREE.SRGBColorSpace, n.toneMapping = 4, n.toneMappingExposure = 1, n.shadowMap.enabled = this.q.shadows, n.shadowMap.type = 1, n.setClearColor(0, 1), this.maxAniso = n.capabilities.getMaxAnisotropy(), this.exposure = 1, this.exposureBoost = 1;
  }
  setup(e, t) {
    this.scene = e, this.camera = t;
    let n = this.renderer,
      r = window.innerWidth,
      i = window.innerHeight,
      a = Math.min(window.devicePixelRatio || 1, this.q.pixelRatio);
    n.setPixelRatio(a), n.setSize(r, i, !1);
    let o = new THREE.WebGLRenderTarget(r * a, i * a, {
      type: THREE.HalfFloatType,
      samples: this.q.msaa
    });
    this.composer = new EffectComposer(n, o), this.composer.setPixelRatio(a), this.composer.setSize(r, i), this.renderPass = new RenderPass(e, t), this.composer.addPass(this.renderPass), this.bloom = new UnrealBloomPass(new THREE.Vector2(r, i), .55, .55, .82), this.bloom.enabled = this.q.bloom, this.composer.addPass(this.bloom), this.output = new OutputPass(), this.composer.addPass(this.output), this.cam = new ShaderPass(CamcorderShader), this.cam.uniforms.uResolution.value = new THREE.Vector2(r * a, i * a), this.composer.addPass(this.cam), this.fx = this.cam.uniforms, window.addEventListener("resize", () => this.resize());
  }
  resize() {
    let e = window.innerWidth,
      t = window.innerHeight,
      n = Math.min(window.devicePixelRatio || 1, this.q.pixelRatio);
    this.renderer.setPixelRatio(n), this.renderer.setSize(e, t, !1), this.composer.setPixelRatio(n), this.composer.setSize(e, t), this.fx.uResolution.value.set(e * n, t * n), this.camera && (this.camera.aspect = e / t, this.camera.updateProjectionMatrix());
  }
  setQuality(e) {
    this.q = QUALITY[e] || this.q, this.qualityName = e, this.bloom.enabled = this.q.bloom, this.renderer.shadowMap.enabled = this.q.shadows, this.resize();
  }
  render(e) {
    this.fx.uTime.value = e, this.renderer.toneMappingExposure = this.exposure * this.exposureBoost, this.composer.render();
  }
}
