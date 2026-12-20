// Two screens reached from the start screen and from the pause menu: the settings, and the saves.
// Each takes the place of the screen it was opened from and gives it back on the way out; the game stays
// paused underneath. Every control is a plain button (steppers instead of sliders), so the mouse, a finger,
// the keyboard and a controller all work them the same way.
import { overview, switchTo, restoreBackup, clearPlace, exportText, importText } from '../save/slots.js';

const STEPS = {
  volGame: { min: 0, max: 1, step: 0.1, text: (v) => `${Math.round(v * 100)}%` },
  volMedia: { min: 0, max: 1, step: 0.1, text: (v) => `${Math.round(v * 100)}%` },
  lookSens: { min: 0.4, max: 2, step: 0.2, text: (v) => `×${v.toFixed(1)}` },
};
const WHY = {
  empty: 'אין כאן טקסט של שמירה.',
  big: 'הטקסט גדול מדי בשביל שמירה של המשחק.',
  unreadable: 'אי אפשר לקרוא את זה: זה לא קובץ שמירה תקין.',
  foreign: 'זה לא קובץ שמירה של המשחק הזה. אפשר לטעון רק שמירות שיוצאו מכאן.',
  shape: 'קובץ השמירה פגום: חסרים בו פרטים.',
  storage: 'הדפדפן לא מאפשר לשמור כאן.',
};

const $ = (id) => document.getElementById(id);
const when = (t) => { if (!t) return ''; const d = new Date(t), p = (n) => String(n).padStart(2, '0'); return `${p(d.getDate())}.${p(d.getMonth() + 1)} ${p(d.getHours())}:${p(d.getMinutes())}`; };

// settings: the saved settings object; save(): keeps it; apply(): makes the game follow it;
// beforeReplace(): saves the game in use and stops it from saving again (the page is about to be loaded anew)
export function installMenus({ settings, save, apply, beforeReplace, canLeave = () => true }) {
  const screens = { settings: $('settingsMenu'), saves: $('savesMenu') };
  let open = null, opener = null, armed = null;

  const show = (name, from) => {
    open = screens[name]; opener = from;
    if (from) from.hidden = true;
    open.hidden = false;
    if (name === 'settings') drawSettings(); else drawSaves();
    open.querySelector('.menu-close').focus({ preventScroll: true });
  };
  const close = () => {
    if (!open) return false;
    open.hidden = true;
    if (opener) opener.hidden = false;
    open = opener = armed = null;
    return true;
  };
  for (const b of document.querySelectorAll('[data-open]')) b.addEventListener('click', () => show(b.dataset.open, b.closest('.overlay')));
  for (const b of document.querySelectorAll('.menu-close')) b.addEventListener('click', close);

  // ---------- settings ----------
  function drawSettings() {
    for (const el of document.querySelectorAll('[data-value]')) { const k = el.dataset.value; el.textContent = STEPS[k].text(Number(settings[k])); }
    for (const b of document.querySelectorAll('[data-flag]')) b.setAttribute('aria-pressed', String(!!settings[b.dataset.flag] === (b.dataset.on === '1')));
  }
  for (const b of document.querySelectorAll('[data-step]')) b.addEventListener('click', () => {
    const k = b.dataset.step, S = STEPS[k], dir = Number(b.dataset.dir);
    const v = Math.min(S.max, Math.max(S.min, Math.round((Number(settings[k]) + dir * S.step) * 10) / 10));
    settings[k] = v; save(settings); apply(k); drawSettings();
  });
  for (const b of document.querySelectorAll('[data-flag]')) b.addEventListener('click', () => {
    settings[b.dataset.flag] = b.dataset.on === '1'; save(settings); apply(b.dataset.flag); drawSettings();
  });

  // ---------- saves ----------
  const note = (text, bad = false) => { const n = $('savesNote'); n.textContent = text; n.classList.toggle('bad', bad); };
  const replaced = () => { location.reload(); };
  // a step that cannot be read back by eye is asked twice, on the button itself
  const twice = (btn, text) => {
    if (armed === btn) return true;
    if (armed) armed.textContent = armed.dataset.text;
    armed = btn; btn.dataset.text = btn.textContent; btn.textContent = text;
    return false;
  };
  const button = (text, cls, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = text; b.addEventListener('click', () => fn(b)); return b; };
  const gameLine = (g) => (g ? `${g.finished ? 'הסיפור הושלם · ' : ''}${g.missions} משימות · ₪${g.money.toLocaleString('he-IL')}${g.savedAt ? ` · נשמר ${when(g.savedAt)}` : ''}` : 'ריק');

  function drawSaves() {
    armed = null;
    const o = overview(), rows = $('placeRows'), backs = $('backupRows');
    rows.textContent = '';
    for (const p of o.places) {
      const row = document.createElement('div'); row.className = 'place-row' + (p.active ? ' active' : '');
      const info = document.createElement('div');
      const name = document.createElement('b'); name.textContent = `מקום ${p.n}${p.active ? ' · בשימוש עכשיו' : ''}`;
      const line = document.createElement('div'); line.className = 'fineprint'; line.textContent = gameLine(p.game);
      info.append(name, line); row.append(info);
      if (!p.active) {
        const acts = document.createElement('div'); acts.className = 'place-acts';
        acts.append(button(p.game ? 'לעבור לכאן' : 'משחק חדש כאן', 'buy', () => {
          if (!canLeave()) return note('אי אפשר להחליף מקום באמצע משימה. קודם לסיים או לוותר עליה.', true);
          beforeReplace();
          if (switchTo(p.n)) replaced(); else note(WHY.storage, true);
        }));
        if (p.game) acts.append(button('לרוקן', 'buy quiet', (b) => { if (!twice(b, 'בטוח? עוד לחיצה')) return; clearPlace(p.n); drawSaves(); note(`מקום ${p.n} רוקן.`); }));
        row.append(acts);
      }
      rows.append(row);
    }
    backs.textContent = '';
    if (!o.backups.length) { const e = document.createElement('p'); e.className = 'fineprint'; e.textContent = 'עדיין אין גיבויים. גיבוי נשמר לבד אחרי כל משימה שמסתיימת.'; backs.append(e); }
    for (const b of o.backups) {
      const row = document.createElement('div'); row.className = 'place-row';
      const info = document.createElement('div'); info.className = 'fineprint'; info.textContent = `${when(b.t)} · ${b.missions} משימות`;
      row.append(info, button('לשחזר', 'buy quiet', (btn) => {
        if (!canLeave()) return note('אי אפשר לשחזר גיבוי באמצע משימה. קודם לסיים או לוותר עליה.', true);
        if (!twice(btn, 'בטוח? עוד לחיצה')) return;
        beforeReplace();
        if (restoreBackup(b.i)) replaced(); else note('הגיבוי הזה לא תקין.', true);
      }));
      backs.append(row);
    }
    $('saveText').value = '';
    note('');
  }

  // out: as a file where the page may hand one over, and always also as text that can be copied
  $('exportBtn').addEventListener('click', () => {
    beforeReplace(true);
    const text = exportText();
    if (!text) return note('עדיין אין משחק שמור במקום הזה.', true);
    $('saveText').value = text;
    let file = false;
    try {
      const a = document.createElement('a'), d = new Date(), p = (n) => String(n).padStart(2, '0');
      a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
      a.download = `nehorai-save-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.json`;
      a.hidden = true; document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      file = true;
    } catch { /* a page that may not hand over files */ }
    note(file ? 'השמירה מופיעה למטה כטקסט, ונשלחה גם להורדה כקובץ. אם לא ירד קובץ (יש דפים שחוסמים הורדות), אפשר להעתיק את הטקסט.' : 'השמירה מופיעה למטה כטקסט. אפשר להעתיק אותה.');
  });
  $('copyBtn').addEventListener('click', async () => {
    const t = $('saveText');
    if (!t.value.trim()) return note('אין מה להעתיק: קודם "לייצא את השמירה".', true);
    try { await navigator.clipboard.writeText(t.value); note('הטקסט הועתק.'); }
    catch { t.focus(); t.select(); note('הטקסט מסומן. להעתיק עם Ctrl+C או בלחיצה ארוכה.'); }
  });
  const load = (text) => {
    if (!canLeave()) return note('אי אפשר לטעון שמירה באמצע משימה. קודם לסיים או לוותר עליה.', true);
    beforeReplace();
    const r = importText(text);
    if (r.ok) replaced(); else { note(WHY[r.why] || WHY.unreadable, true); beforeReplace(false, true); }
  };
  $('importBtn').addEventListener('click', (e) => { if (twice(e.currentTarget, 'זה יחליף את המשחק במקום הזה. עוד לחיצה')) { armed.textContent = armed.dataset.text; armed = null; load($('saveText').value); } });
  $('importFileBtn').addEventListener('click', () => $('importFile').click());
  $('importFile').addEventListener('change', async (e) => {
    const f = e.target.files?.[0]; e.target.value = '';
    if (!f) return;
    if (f.size > 400000) return note(WHY.big, true);
    try { $('saveText').value = await f.text(); note('הקובץ נקרא. כדי להחליף בו את המשחק: "לטעון את הטקסט".'); }
    catch { note(WHY.unreadable, true); }
  });

  return { close, get open() { return !!open; } };
}
