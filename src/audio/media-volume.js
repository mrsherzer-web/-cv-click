// One volume for everything played through <audio> and <video>: music, recorded voices, films.
// Those elements are made in several places (the radio here, and the game's asset layer when it is present),
// each setting its own volume. So the setting is applied underneath them: every element keeps the volume it
// was asked for, and what is really played is that volume times the player's setting.
let factor = 1, installed = false, real = null;
const wanted = new WeakMap();
const known = new Set(); // WeakRefs, so elements that are gone are forgotten

const clamp = (v) => Math.min(1, Math.max(0, Number(v) || 0));
function track(el) { for (const r of known) if (r.deref() === el) return; known.add(new WeakRef(el)); }
function apply(el) {
  if (!wanted.has(el)) wanted.set(el, real.get.call(el));
  track(el);
  real.set.call(el, clamp(wanted.get(el) * factor));
}

export function installMediaVolume(f = 1) {
  factor = clamp(f);
  if (installed || typeof HTMLMediaElement === 'undefined' || typeof WeakRef === 'undefined') return;
  const proto = HTMLMediaElement.prototype;
  real = Object.getOwnPropertyDescriptor(proto, 'volume');
  if (!real?.get || !real?.set) { real = null; return; }
  installed = true;
  Object.defineProperty(proto, 'volume', {
    configurable: true, enumerable: real.enumerable,
    get() { return wanted.has(this) ? wanted.get(this) : real.get.call(this); },
    set(v) { wanted.set(this, clamp(v)); apply(this); },
  });
  const play = proto.play;
  proto.play = function () { apply(this); return play.apply(this, arguments); };
}

export function setMediaVolume(f) {
  factor = clamp(f);
  if (!installed) return;
  for (const r of known) { const el = r.deref(); if (el) apply(el); else known.delete(r); }
  document.querySelectorAll('audio, video').forEach(apply);
}
