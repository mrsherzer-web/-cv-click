// Rendering: scene -> bloom (HDR) -> tone mapping (OutputPass) -> camcorder look (LDR).
//
// Quality has two independent parts:
//  - a feature tier (QUALITY below: shadows, bloom, MSAA, world detail), fixed when the world
//    is generated, and
//  - the render resolution, which adapts while playing so the frame rate stays playable.
//    Phones start sharp (up to 2 device pixels per CSS pixel) and only give resolution back
//    when the GPU cannot keep up; if even the lowest resolution is too slow, the "auto" tier
//    also switches the expensive features off.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { CamcorderShader } from './CamcorderShader.js';
import { isTouchDevice } from './utils.js';

// maxPixelRatio: resolution cap (device pixels per CSS pixel); minScale: how far dynamic
// resolution may drop below that cap; detail 0..3: geometry / foliage / texture richness that
// world builders may read; the other fields are consumed where they are named.
export const QUALITY = {
  low: { maxPixelRatio: 1.5, minScale: 0.5, shadows: false, shadowSize: 0, bloom: false, msaa: 0, terrainRes: 4, flashShadow: false, drawDist: 260, grass: 0, detail: 0 },
  medium: { maxPixelRatio: 2, minScale: 0.5, shadows: true, shadowSize: 1024, bloom: true, msaa: 0, terrainRes: 3, flashShadow: false, drawDist: 360, grass: 1, detail: 1 },
  high: { maxPixelRatio: 2, minScale: 0.6, shadows: true, shadowSize: 2048, bloom: true, msaa: 4, terrainRes: 2, flashShadow: true, drawDist: 520, grass: 2, detail: 2 },
  ultra: { maxPixelRatio: 3, minScale: 0.75, shadows: true, shadowSize: 4096, bloom: true, msaa: 4, terrainRes: 2, flashShadow: true, drawDist: 700, grass: 3, detail: 3 },
};
for (const q of Object.values(QUALITY)) q.pixelRatio = q.maxPixelRatio; // older name, still read in places

// 'auto' (the default setting) -> a starting tier for this device. Phones start on medium:
// modern phone GPUs handle it, and the governor steps down if this one does not.
export function resolveTier(setting) {
  if (QUALITY[setting]) return setting;
  if (isTouchDevice()) return 'medium';
  const memory = navigator.deviceMemory || 8;
  const cores = navigator.hardwareConcurrency || 4;
  return memory <= 4 || cores <= 4 ? 'medium' : 'high';
}

const TIER_DOWN = { ultra: 'high', high: 'medium', medium: 'low' };

export class Renderer {
  // options.auto: the tier may be lowered at run time; options.adaptive: dynamic resolution on
  constructor(canvas, qualityName = 'high', { auto = false, adaptive = true } = {}) {
    this.canvas = canvas;
    this.qualityName = QUALITY[qualityName] ? qualityName : 'high';
    this.q = QUALITY[this.qualityName];
    this.auto = auto;
    this.adaptive = adaptive;
    this.scale = 1; // dynamic resolution factor, q.minScale..1
    this.onQualityChange = null; // (q, qualityName) => void, when the governor changes tier
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      powerPreference: 'high-performance',
      stencil: false,
      depth: true,
      preserveDrawingBuffer: false,
    });
    const renderer = this.renderer;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1;
    renderer.shadowMap.enabled = this.q.shadows;
    renderer.shadowMap.type = THREE.PCFShadowMap; // filtered; softness comes from light.shadow.radius
    renderer.setClearColor(0x000000, 1);
    this.maxAniso = renderer.capabilities.getMaxAnisotropy();
    this.exposure = 1;
    this.exposureBoost = 1;
    // frame-time governor state
    this.fps = 60;
    this._lastFrame = 0;
    this._avgMs = 0;
    this._samples = 0;
    this._holdUntil = 0;
    this._ceiling = 1; // do not climb back to a scale that was too slow a moment ago
    this._ceilingUntil = 0;
    this._slowAtMin = 0;
  }

  pixelRatio() {
    return Math.min(window.devicePixelRatio || 1, this.q.maxPixelRatio) * this.scale;
  }

  setup(scene, camera) {
    this.scene = scene;
    this.camera = camera;
    const renderer = this.renderer;
    const width = window.innerWidth;
    const height = window.innerHeight;
    const pr = this.pixelRatio();
    renderer.setPixelRatio(pr);
    renderer.setSize(width, height, false);
    const target = new THREE.WebGLRenderTarget(width * pr, height * pr, { type: THREE.HalfFloatType, samples: this.q.msaa });
    this.composer = new EffectComposer(renderer, target);
    this.composer.setPixelRatio(pr);
    this.composer.setSize(width, height);
    this.renderPass = new RenderPass(scene, camera);
    this.composer.addPass(this.renderPass);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(width, height), 0.55, 0.55, 0.82);
    this.bloom.enabled = this.q.bloom;
    this.composer.addPass(this.bloom);
    this.output = new OutputPass();
    this.composer.addPass(this.output);
    this.cam = new ShaderPass(CamcorderShader);
    this.cam.uniforms.uResolution.value = new THREE.Vector2(width * pr, height * pr);
    this.composer.addPass(this.cam);
    this.fx = this.cam.uniforms;
    window.addEventListener('resize', () => this.resize());
    this.hold(4000);
  }

  resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const pr = this.pixelRatio();
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(width, height, false);
    this.composer.setPixelRatio(pr);
    this.composer.setSize(width, height);
    this.fx.uResolution.value.set(width * pr, height * pr);
    if (this.camera) {
      this.camera.aspect = width / height;
      this.camera.updateProjectionMatrix();
    }
    this.hold(1500);
  }

  // Features of a tier that can change while running (resolution cap, bloom, shadows). World
  // detail baked at generation time (terrain resolution, vegetation density) keeps its level.
  setQuality(name) {
    if (!QUALITY[name]) name = resolveTier(name);
    this.q = QUALITY[name];
    this.qualityName = name;
    this.bloom.enabled = this.q.bloom;
    this.renderer.shadowMap.enabled = this.q.shadows;
    this.scale = Math.max(this.q.minScale, Math.min(1, this.scale));
    this.resize();
    this.onQualityChange?.(this.q, name);
  }

  // pause the governor (loading, cutscene hitches, right after a resolution change)
  hold(ms) {
    this._holdUntil = performance.now() + ms;
    this._samples = 0;
    this._avgMs = 0;
  }

  setScale(scale) {
    scale = Math.round(Math.max(this.q.minScale, Math.min(1, scale)) * 20) / 20;
    if (scale === this.scale) return;
    this.scale = scale;
    this.resize();
  }

  // Dynamic resolution: watch the frame interval and trade pixels for frame rate.
  govern(now) {
    const ms = now - this._lastFrame;
    this._lastFrame = now;
    if (!this.adaptive || ms <= 0 || ms > 400 || now < this._holdUntil) return; // tab switch / hitch / settling
    this._avgMs = this._avgMs ? this._avgMs + (ms - this._avgMs) * 0.1 : ms;
    this.fps = 1000 / this._avgMs;
    if (++this._samples < 40) return;
    this._samples = 0;
    const minScale = this.q.minScale;
    if (this.fps < 31) {
      if (this.scale > minScale + 0.001) {
        // too slow: give up resolution (faster when far off), and remember not to climb back at once
        this._ceiling = this.scale - 0.05;
        this._ceilingUntil = now + 45000;
        this.setScale(this.scale - (this.fps < 20 ? 0.2 : 0.1));
        this._slowAtMin = 0;
      } else if (this.auto && TIER_DOWN[this.qualityName] && ++this._slowAtMin >= 3) {
        // already at the lowest resolution and still slow: drop the expensive features
        this._slowAtMin = 0;
        this.setQuality(TIER_DOWN[this.qualityName]);
        this.hold(3000);
      }
    } else {
      this._slowAtMin = 0;
      if (now > this._ceilingUntil) this._ceiling = 1;
      if (this.fps > 52 && this.scale < 1 && this.scale + 0.05 <= this._ceiling) this.setScale(this.scale + 0.05);
    }
  }

  render(time) {
    this.govern(performance.now());
    this.fx.uTime.value = time;
    this.renderer.toneMappingExposure = this.exposure * this.exposureBoost;
    this.composer.render();
  }
}
