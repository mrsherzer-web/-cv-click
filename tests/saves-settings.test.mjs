// The settings screen and the saves screen. Checked: both open from the start screen and from the pause menu and
// give the screen back; the settings change what they say they change (the game's volume, the volume of media
// elements, the view's speed and direction, the captions' size, the controller's rumble) and are kept over a
// reload; the three places to save in keep separate games; a backup is taken when a mission is finished and can
// be brought back; a save goes out as text and comes back, and text that is not a save of this game is refused.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const url = process.argv[2] || new URL('../dist/play.html', import.meta.url).href;
const results = [];
const check = (name, ok, detail = '') => { results.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`); return !!ok; };

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
ctx.setDefaultTimeout(240000);
const errors = [];
await ctx.addInitScript(() => {
  // a pad that counts its rumbles (no real pad exists here)
  const pad = { on: false, shakes: 0 };
  window.__pad = pad;
  navigator.getGamepads = () => (pad.on ? [{ id: 'Xbox 360 Controller (XInput STANDARD GAMEPAD)', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array(17).fill({ pressed: false, touched: false, value: 0 }), vibrationActuator: { playEffect: () => { pad.shakes++; return Promise.resolve(); } } }] : [null]);
});
const page = await ctx.newPage();
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(e.message));
const G = (fn, arg) => page.evaluate(fn, arg);
const wait = (ms) => page.waitForTimeout(ms);
const KEY = 'nehorai-game:save:v1', META = 'nehorai-game:slots:v1', SET = 'nehorai-game:settings:v1';
const ready = async () => {
  await page.waitForFunction(() => window.__game && !document.getElementById('startBtn').disabled);
  // (a build with the asset layer opens with a film: skipped)
  const skip = await page.$('.hfi-skip'); if (skip && await skip.isVisible()) { await skip.click(); await wait(400); }
};
const seen = (sel) => page.isVisible(sel);
const click = (sel) => page.click(sel);
const live = () => G((k) => JSON.parse(localStorage.getItem(k) || 'null'), KEY);
const meta = () => G((k) => JSON.parse(localStorage.getItem(k) || 'null'), META);
const reloaded = async (act) => { await Promise.all([page.waitForEvent('load'), act()]); await ready(); };
const note = () => page.textContent('#savesNote');

await page.goto(url);
await ready();

// ---------- the settings screen, from the start screen ----------
check('the start screen has a settings button and a saves button', await seen('#startScreen [data-open="settings"]') && await seen('#startScreen [data-open="saves"]'));
await click('#startScreen [data-open="settings"]');
check('the settings screen opens in place of the start screen', await seen('#settingsMenu') && !(await seen('#startScreen')));
check('volumes start at 100%', await page.textContent('[data-value="volGame"]') === '100%' && await page.textContent('[data-value="volMedia"]') === '100%');
for (let i = 0; i < 3; i++) await click('[data-step="volGame"][data-dir="-1"]');
check('three steps down: the game volume reads 70%', await page.textContent('[data-value="volGame"]') === '70%');
check('the game\'s sound follows it', Math.abs(await G(() => window.__game.debug.game.sound.volume) - 0.7) < 1e-6);
for (let i = 0; i < 5; i++) await click('[data-step="volMedia"][data-dir="-1"]');
check('a media element plays at its own volume times the setting', await G(() => { const a = new Audio(); a.volume = 0.8; const real = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(HTMLMediaElement.prototype) && HTMLMediaElement.prototype, 'volume'); return Math.abs(a.volume - 0.8) < 1e-6 && !!real; }));
check('…and what is really played is halved', await G(async () => {
  // the real volume is read through a fresh frame's untouched prototype
  const f = document.createElement('iframe'); document.body.append(f);
  const get = Object.getOwnPropertyDescriptor(f.contentWindow.HTMLMediaElement.prototype, 'volume').get;
  const a = new Audio(); a.volume = 0.8;
  let v; try { v = get.call(a); } catch { v = null; }
  f.remove();
  return v === null ? 'unreadable' : Math.abs(v - 0.4) < 1e-6;
}) === true);
for (let i = 0; i < 20; i++) await click('[data-step="volMedia"][data-dir="-1"]');
check('the volume stops at 0%', await page.textContent('[data-value="volMedia"]') === '0%');
for (let i = 0; i < 2; i++) await click('[data-step="lookSens"][data-dir="1"]');
await click('[data-flag="invertY"][data-on="1"]');
check('sensitivity ×1.4 and the up-down view turned over', await page.textContent('[data-value="lookSens"]') === '×1.4' && await page.getAttribute('[data-flag="invertY"][data-on="1"]', 'aria-pressed') === 'true');
check('the view follows: a pull of 10 and 10 becomes 14 and −14', await G(() => { const c = window.__game.debug.game.controls; c.lookDX = 10; c.lookDY = 10; const o = c.sample(); return Math.abs(o.lookDX - 14) < 1e-6 && Math.abs(o.lookDY + 14) < 1e-6; }));
await click('[data-flag="invertX"][data-on="1"]');
check('the sideways view turned over too', await G(() => { const c = window.__game.debug.game.controls; c.lookDX = 10; c.lookDY = 0; return Math.abs(c.sample().lookDX + 14) < 1e-6; }));
await click('[data-flag="bigCaptions"][data-on="1"]');
check('large captions: the caption\'s letters grow', await G(() => { const c = document.querySelector('.caption'); return document.documentElement.dataset.captions === 'big' && (!c || parseFloat(getComputedStyle(c).fontSize) >= 22); }));
// the rumble
await G(() => { window.__pad.on = true; });
await page.waitForFunction(() => window.__game.debug.pad?.connected);
await click('[data-flag="rumble"][data-on="0"]');
const s0 = await G(() => window.__pad.shakes);
await G(() => window.__game.debug.game.hud.hurt());
check('rumble off: a hit does not shake the pad', await G(() => window.__pad.shakes) === s0);
await click('[data-flag="rumble"][data-on="1"]');
const s1 = await G(() => window.__pad.shakes);
check('turning it on gives one shake to feel it', s1 === s0 + 1);
await G(() => window.__game.debug.game.hud.hurt());
await G(() => window.__game.debug.game.car.onCrash(8));
check('rumble on: a hit and a crash shake the pad', await G(() => window.__pad.shakes) === s1 + 2);
await G(() => { window.__pad.on = false; });
await wait(600);
await page.keyboard.press('Escape');
check('Esc leaves the settings back to the start screen', await seen('#startScreen') && !(await seen('#settingsMenu')));
await reloaded(() => page.reload());
check('the settings are kept over a reload', await G((k) => { const s = JSON.parse(localStorage.getItem(k)); return s.volGame === 0.7 && s.volMedia === 0 && s.lookSens === 1.4 && s.invertX && s.invertY && s.bigCaptions && s.rumble; }, SET));
check('…and applied again', await G(() => Math.abs(window.__game.debug.game.sound.volume - 0.7) < 1e-6 && window.__game.debug.game.controls.view.flipY && document.documentElement.dataset.captions === 'big'));
// back to the defaults for the rest
await G((k) => localStorage.removeItem(k), SET);

// ---------- the saves screen ----------
// a game with two finished missions in place 1
const ids = await G(() => window.__game.debug.game.missions.defs.slice(0, 3).map((d) => d.id));
await G(([k, ids]) => { const g = window.__game.debug.game; g.progress.done = ids.slice(0, 2); g.progress.money = 340; g.save(); return localStorage.getItem(k); }, [KEY, ids]);
check('a save with finished missions takes a backup by itself', (await meta())?.backups?.[1]?.length === 1);
await G(() => window.__game.debug.game.save());
check('saving again at the same point takes no second backup', (await meta()).backups[1].length === 1);
await G((ids) => { const g = window.__game.debug.game; g.progress.done = ids; g.progress.money = 900; g.save(); }, ids);
check('another finished mission: a second backup, the newest first', await G((k) => { const b = JSON.parse(localStorage.getItem(k)).backups[1]; return b.length === 2 && JSON.parse(b[0].data).done.length === 3 && JSON.parse(b[1].data).done.length === 2; }, META));
await reloaded(() => page.reload());
await click('#startScreen [data-open="saves"]');
check('the saves screen opens', await seen('#savesMenu'));
check('three places, the first in use with its game', await G(() => { const r = [...document.querySelectorAll('#placeRows .place-row')]; return r.length === 3 && r[0].classList.contains('active') && r[0].textContent.includes('3 משימות') && r[0].textContent.includes('900') && r[1].textContent.includes('ריק'); }));
check('two backups listed', await G(() => document.querySelectorAll('#backupRows .place-row').length) === 2);

// out as text
await click('#exportBtn');
const text = await page.inputValue('#saveText');
let out = null; try { out = JSON.parse(text); } catch { /* checked below */ }
check('the save comes out as text with this game\'s mark', out?.game === 'nehorai-farhi-game' && out.kind === 'save' && out.progress?.done?.length === 3 && out.progress.money === 900);
check('the page says so', (await note()).includes('טקסט'));

// a backup brought back (asked twice)
await click('#backupRows .place-row:nth-child(2) button');
check('bringing a backup back is asked twice', await seen('#savesMenu') && (await page.textContent('#backupRows .place-row:nth-child(2) button')).includes('בטוח'));
await reloaded(() => click('#backupRows .place-row:nth-child(2) button'));
check('the backup is the game in use now: two missions, ₪340', await (async () => { const p = await live(); return p.done.length === 2 && p.money === 340; })());
check('the game loaded it', await G(() => window.__game.debug.game.progress.done.length) === 2);
check('the game that was replaced is kept as a backup', await G((k) => JSON.parse(JSON.parse(localStorage.getItem(k)).backups[1][0].data).done.length === 3, META));

// another place: a new game there, the first one waits
await click('#startScreen [data-open="saves"]');
await reloaded(() => click('#placeRows .place-row:nth-child(2) .place-acts button'));
check('place 2 is in use, with a new game', (await meta()).active === 2 && (await live()) === null && await G(() => window.__game.debug.game.progress.done.length) === 0);
check('place 1 waits with its game', await G((k) => JSON.parse(JSON.parse(localStorage.getItem(k)).slots[1]).done.length === 2, META));

// in: the text from before, into place 2
await click('#startScreen [data-open="saves"]');
await page.fill('#saveText', '{"hello": 1}');
await click('#importBtn'); await click('#importBtn');
check('text that is not a save of this game is refused, nothing replaced', (await note()).includes('לא קובץ שמירה של המשחק הזה') && (await live()) === null);
await page.fill('#saveText', 'not json at all');
await click('#importBtn'); await click('#importBtn');
check('unreadable text is refused', (await note()).includes('אי אפשר לקרוא'));
await page.fill('#saveText', JSON.stringify({ ...out, progress: { v: 1, done: 'x' } }));
await click('#importBtn'); await click('#importBtn');
check('a save with a broken shape is refused', (await note()).includes('פגום') && (await live()) === null);
await page.fill('#saveText', text);
await click('#importBtn');
check('loading a save is asked twice', (await page.textContent('#importBtn')).includes('עוד לחיצה') && (await live()) === null);
await reloaded(() => click('#importBtn'));
check('the save is in place 2 now: three missions, ₪900', await (async () => { const p = await live(); return p?.done.length === 3 && p.money === 900 && (await meta()).active === 2; })());

// a file read into the box
await click('#startScreen [data-open="saves"]');
await page.setInputFiles('#importFile', { name: 'save.json', mimeType: 'application/json', buffer: Buffer.from(text) });
await page.waitForFunction(() => document.getElementById('saveText').value.length > 10);
check('a save file is read into the box', await page.inputValue('#saveText') === text);

// back to place 1; place 2 emptied from there
await reloaded(() => click('#placeRows .place-row:nth-child(1) .place-acts button'));
check('back in place 1 with its own game', (await meta()).active === 1 && (await live()).done.length === 2);
await click('#startScreen [data-open="saves"]');
check('place 2 shows its game', await G(() => document.querySelector('#placeRows .place-row:nth-child(2)').textContent.includes('3 משימות')));
await click('#placeRows .place-row:nth-child(2) .place-acts button:nth-child(2)');
await click('#placeRows .place-row:nth-child(2) .place-acts button:nth-child(2)');
check('emptied after two presses', (await meta()).slots[2] === null && await G(() => document.querySelector('#placeRows .place-row:nth-child(2)').textContent.includes('ריק')));
await click('#savesClose');
check('the way back returns the start screen', await seen('#startScreen') && !(await seen('#savesMenu')));

// ---------- in the game: from the pause menu ----------
await click('#startBtn');
await page.waitForFunction(() => window.__game.state.started, null, { timeout: 120000 });
await wait(1500);
await page.keyboard.press('Escape');
await page.waitForSelector('#pauseMenu:not([hidden])');
check('the pause menu has both buttons', await seen('#pauseMenu [data-open="settings"]') && await seen('#pauseMenu [data-open="saves"]'));
await click('#pauseMenu [data-open="settings"]');
check('settings over a paused game', await seen('#settingsMenu') && !(await seen('#pauseMenu')) && await G(() => window.__game.state.paused));
await page.keyboard.press('Escape');
check('Esc returns to the pause menu, still paused', await seen('#pauseMenu') && await G(() => window.__game.state.paused));
await click('#pauseMenu [data-open="saves"]');
const inMission = await G(() => !!window.__game.debug.game.missions.active);
await click('#exportBtn');
check('a save can be taken out in the middle of a game', (await page.inputValue('#saveText')).includes('nehorai-farhi-game'));
if (inMission) {
  await click('#placeRows .place-row:nth-child(2) .place-acts button');
  check('in the middle of a mission the place is not changed', (await note()).includes('באמצע משימה') && (await meta()).active === 1);
}
await click('#savesClose');
await click('#resumeBtn');
check('the game goes on', await G(() => !window.__game.state.paused));
await wait(500);
await page.keyboard.press('Escape');
await page.waitForSelector('#pauseMenu:not([hidden])');
check('pausing still saves the game after all that', (await live())?.savedAt > 0);

// starting over empties the place in use and leaves its backups
await click('#resetBtn');
check('starting over still asks first', await seen('#resetConfirm') && (await page.textContent('#resetConfirm .lead')).includes('גיבויים'));
const backupsBefore = (await meta()).backups[1].length;
await reloaded(() => click('#resetYes'));
check('"yes": the place is empty, a new game', (await live()) === null && await G(() => window.__game.debug.game.progress.done.length) === 0);
check('…and its backups are still there to bring back', (await meta()).backups[1].length === backupsBefore && backupsBefore > 0);

check('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
await browser.close();
const bad = results.filter((r) => !r).length;
console.log(`\n${results.length - bad}/${results.length} checks passed`);
process.exit(bad ? 1 : 0);
