import { isTouchDevice, safeStorage } from './utils.js';

const KEY = "habayit-hasaruf.settings.v1";

function autoQuality() {
  if (isTouchDevice()) return "low";
  let e = navigator.deviceMemory || 8,
    t = navigator.hardwareConcurrency || 4;
  return e <= 4 || t <= 4 ? "medium" : "high";
}

const DEFAULTS = {
  quality: null,
  sensitivity: 1,
  invertY: !1,
  master: .85,
  music: .7,
  sfx: .9,
  fov: 72,
  vibration: !0,
  markers: !0,
  subtitles: "medium",
  camera: "first",
  narration: !1,
  grain: 1
};

export class Settings {
  constructor() {
    this.store = safeStorage();
    let e = {};
    try {
      e = JSON.parse(this.store?.getItem(KEY) || "{}");
    } catch {
      e = {};
    }
    this.v = {
      ...DEFAULTS,
      ...e
    }, this.v.quality || (this.v.quality = autoQuality()), this.listeners = [];
  }
  get(e) {
    return this.v[e];
  }
  set(e, t) {
    this.v[e] = t;
    try {
      this.store?.setItem(KEY, JSON.stringify(this.v));
    } catch {}
    for (let n of this.listeners) n(e, t);
  }
  onChange(e) {
    this.listeners.push(e);
  }
}
