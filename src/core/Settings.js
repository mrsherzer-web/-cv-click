import { isTouchDevice, safeStorage } from './utils.js';
const KEY = 'habayit-hasaruf.settings.v1';
function autoQuality() {
  if (isTouchDevice()) {
    return 'low';
  }
  let e = navigator.deviceMemory || 8;
  let t = navigator.hardwareConcurrency || 4;
  if (e <= 4 || t <= 4) {
    return 'medium';
  } else {
    return 'high';
  }
}
const DEFAULTS = {
  quality: null,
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
    this.v.quality ||= autoQuality();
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
