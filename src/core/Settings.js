import { safeStorage } from './utils.js';
const KEY = 'habayit-hasaruf.settings.v1';
const DEFAULTS = {
  quality: 'auto', // 'auto' | 'low' | 'medium' | 'high' | 'ultra' (see Renderer.resolveTier)
  qualityRev: 2,
  sensitivity: 1,
  invertY: false,
  master: 0.85,
  music: 0.7,
  sfx: 0.9,
  fov: 72,
  vibration: true,
  markers: true,
  subtitles: 'medium',
  camera: 'first',
  narration: false,
  grain: 1,
};
export class Settings {
  constructor() {
    this.store = safeStorage();
    let e = {};
    try {
      e = JSON.parse(this.store?.getItem(KEY) || '{}');
    } catch {
      e = {};
    }
    this.v = {
      ...DEFAULTS,
      ...e,
    };
    // settings saved before adaptive quality existed carry a pinned tier (phones: 'low'):
    // move them to 'auto' once
    if (e.qualityRev !== 2) {
      this.v.quality = 'auto';
      this.v.qualityRev = 2;
    }
    this.v.quality ||= 'auto';
    this.listeners = [];
  }
  get(e) {
    return this.v[e];
  }
  set(e, t) {
    this.v[e] = t;
    try {
      this.store?.setItem(KEY, JSON.stringify(this.v));
    } catch {}
    for (let n of this.listeners) {
      n(e, t);
    }
  }
  onChange(e) {
    this.listeners.push(e);
  }
}
