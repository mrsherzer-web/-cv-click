// Places to save in, backups, and a save carried out of the browser as a file or as text.
//
// The game itself keeps reading and writing one save (progress.js, the key below): that is the place in use.
// Around it:
//   places     three of them. The ones not in use wait in the record kept here; changing place puts the game in
//              use away into its place and brings the other one out (the page is then loaded again by the caller)
//   backups    of the place in use, the newest first, up to five: one is taken whenever a save has a different
//              number of finished missions than the last backup (so after every mission), and one before a
//              backup or a file replaces the game in use, so that step can be taken back
//   a file     the game in use as a small JSON text with this game's own mark on it; reading one back checks
//              the mark and the shape before anything is replaced
// Every read and write is guarded: with storage blocked the game still runs, it just has one unsaved place.
const KEY = 'nehorai-game:save:v1';
const META = 'nehorai-game:slots:v1';
export const PLACES = [1, 2, 3];
export const MAX_BACKUPS = 5;
const MARK = 'nehorai-farhi-game';
const MAX_TEXT = 400000;

const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); return true; } catch { return false; } };

function meta() {
  let m = null;
  try { m = JSON.parse(get(META) || 'null'); } catch { /* unreadable: a fresh record */ }
  if (!m || typeof m !== 'object') m = {};
  const out = { active: PLACES.includes(m.active) ? m.active : 1, slots: {}, backups: {} };
  for (const n of PLACES) {
    out.slots[n] = typeof m.slots?.[n] === 'string' ? m.slots[n] : null;
    out.backups[n] = Array.isArray(m.backups?.[n]) ? m.backups[n].filter((b) => b && typeof b.data === 'string' && Number.isFinite(b.t)).slice(0, MAX_BACKUPS) : [];
  }
  return out;
}
const put = (m) => set(META, JSON.stringify(m));

// a save's text read as a game, or null when it is not one
function parse(text) {
  try {
    const p = JSON.parse(text);
    return p && p.v === 1 && Array.isArray(p.done) && p.done.every((d) => typeof d === 'string') ? p : null;
  } catch { return null; }
}
const brief = (text) => { const p = text && parse(text); return p ? { missions: p.done.length, money: Number(p.money) || 0, savedAt: Number(p.savedAt) || 0, finished: p.finished === true } : null; };

export const activePlace = () => meta().active;

// what the saves screen shows: each place, and the backups of the one in use
export function overview() {
  const m = meta(), live = get(KEY);
  return {
    active: m.active,
    places: PLACES.map((n) => ({ n, active: n === m.active, game: brief(n === m.active ? live : m.slots[n]) })),
    backups: m.backups[m.active].map((b, i) => ({ i, t: b.t, missions: brief(b.data)?.missions ?? 0 })),
  };
}

// called on every save of the game (progress.js): a backup when the story has moved on since the last one
export function noteSave(text) {
  const p = parse(text); if (!p || !p.done.length) return;
  const m = meta(), list = m.backups[m.active];
  if (list.length && brief(list[0].data)?.missions === p.done.length) return;
  pushBackup(m, text);
  put(m);
}
function pushBackup(m, text) {
  const list = m.backups[m.active];
  if (list.length && list[0].data === text) return;
  list.unshift({ t: Date.now(), data: text });
  list.length = Math.min(list.length, MAX_BACKUPS);
}

// The three below replace the game in use; the caller stops the game from saving first and loads the page again after.
export function switchTo(n) {
  const m = meta();
  if (!PLACES.includes(n) || n === m.active) return false;
  m.slots[m.active] = get(KEY);
  const next = m.slots[n];
  m.slots[n] = null; m.active = n;
  return put(m) && set(KEY, next);
}

export function restoreBackup(i) {
  const m = meta(), b = m.backups[m.active][i];
  if (!b || !parse(b.data)) return false;
  const live = get(KEY);
  const data = b.data;
  if (live && parse(live)) pushBackup(m, live); // the step can be taken back
  return put(m) && set(KEY, data);
}

// a place that is not in use, emptied (its backups with it)
export function clearPlace(n) {
  const m = meta();
  if (!PLACES.includes(n) || n === m.active) return false;
  m.slots[n] = null; m.backups[n] = [];
  return put(m);
}

// the game in use as a text to keep outside the browser; null when there is no game to give
export function exportText() {
  const live = get(KEY), p = live && parse(live);
  if (!p) return null;
  return JSON.stringify({ game: MARK, kind: 'save', version: 1, place: meta().active, exported: new Date().toISOString(), progress: p });
}

// a text from exportText read back into the place in use. Returns { ok } or { ok: false, why }
export function importText(text) {
  if (typeof text !== 'string' || !text.trim()) return { ok: false, why: 'empty' };
  if (text.length > MAX_TEXT) return { ok: false, why: 'big' };
  let o = null;
  try { o = JSON.parse(text); } catch { return { ok: false, why: 'unreadable' }; }
  if (!o || o.game !== MARK || o.kind !== 'save') return { ok: false, why: 'foreign' };
  const data = JSON.stringify(o.progress ?? null);
  if (!parse(data)) return { ok: false, why: 'shape' };
  const m = meta(), live = get(KEY);
  if (live && parse(live)) pushBackup(m, live);
  return put(m) && set(KEY, data) ? { ok: true, missions: o.progress.done.length } : { ok: false, why: 'storage' };
}
