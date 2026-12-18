// A game controller, with a pad the test puts in the browser's hands (navigator.getGamepads is replaced: no real
// pad exists here). Checked: the pad is found and picks its kind (Xbox, PlayStation), the setting shows and is
// kept, the menus are walked and pressed with it, and in the game the sticks, the buttons and the triggers do
// what the keyboard does. The keyboard keeps working with a pad connected.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const url = process.argv[2] || new URL('../dist/play.html', import.meta.url).href;
const results = [];
const check = (name, ok, detail = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`); return ok; };

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
ctx.setDefaultTimeout(240000);
const errors = [];
await ctx.addInitScript(() => {
  const pad = { id: 'Xbox 360 Controller (XInput STANDARD GAMEPAD)', on: false, b: Array(17).fill(0), a: [0, 0, 0, 0] };
  window.__pad = pad;
  navigator.getGamepads = () => (pad.on ? [{ id: pad.id, index: 0, connected: true, mapping: 'standard', axes: pad.a.slice(), buttons: pad.b.map((v) => ({ pressed: v > 0.5, touched: v > 0, value: v })) }] : [null]);
});
const page = await ctx.newPage();
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(e.message));
const G = (fn, arg) => page.evaluate(fn, arg);
const wait = (ms) => page.waitForTimeout(ms);
const until = async (fn, arg, ms = 60000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await G(fn, arg)) return true; await wait(150); } return false; };
// a button of the pad pressed and let go (long enough for a few frames to see it, slow renderer included)
const down = (i, v = 1) => G(([i, v]) => { window.__pad.b[i] = v; }, [i, v]);
const tap = async (i, ms = 700) => { await down(i); await wait(ms); await down(i, 0); await wait(ms); };
const stick = (a) => G((a) => { window.__pad.a = a; }, a);
const focusId = () => G(() => document.querySelector('.pad-focus')?.id || document.querySelector('.pad-focus')?.dataset.device || document.querySelector('.pad-focus')?.textContent.trim().slice(0, 20) || null);
const device = () => G(() => document.documentElement.dataset.device);

await page.goto(url);
await page.waitForFunction(() => window.__game && !document.getElementById('startBtn').disabled);

// ---------- no pad: the keyboard's names ----------
check('without a pad the setting says keyboard and mouse', await device() === 'keys');
check('the setting is on the start screen, three choices', await G(() => document.querySelectorAll('#startScreen [data-device]').length) === 3);
check('the status line says no pad is connected', (await page.textContent('#startScreen .pad-status')).includes('אין שלט'));
check('the how-to names the keyboard', (await page.textContent('#startScreen .howto')).includes('Shift'));

// ---------- a pad connects ----------
await G(() => { window.__pad.on = true; });
check('the pad is found', await until(() => window.__game.debug.pad?.connected));
check('an Xbox pad picks the Xbox names by itself', await device() === 'xbox');
check('the how-to names the pad', await G(() => { const t = document.querySelector('#startScreen .howto').textContent; return t.includes('המקל השמאלי') && t.includes('RT') && !t.includes('Shift'); }));
check('the status line says a pad is connected', (await page.textContent('#startScreen .pad-status')).includes('שלט מחובר'));
check('the start button is highlighted for the pad', await until(() => document.querySelector('.pad-focus')?.id === 'startBtn'), String(await focusId()));

// the menu walked: down to the setting, the PlayStation choice pressed
let reached = false;
for (let i = 0; i < 8 && !reached; i++) { await tap(13, 450); reached = await G(() => !!document.querySelector('.pad-focus')?.dataset.device); }
check('the d-pad walks down to the setting', reached, String(await focusId()));
for (let i = 0; i < 4 && await focusId() !== 'ps'; i++) await tap(14, 450);
if (await focusId() !== 'ps') for (let i = 0; i < 4 && await focusId() !== 'ps'; i++) await tap(15, 450);
check('the d-pad reaches the PlayStation choice', await focusId() === 'ps', String(await focusId()));
await tap(0);
check('A presses it: the PlayStation names', await device() === 'ps');
check('the how-to shows the shapes', await G(() => { const t = document.querySelector('#startScreen .howto').textContent; return t.includes('✕') && t.includes('R2') && !t.includes('RT'); }));
check('the choice is saved', await G(() => { const s = JSON.parse(localStorage.getItem('nehorai-game:settings:v1')); return s.device === 'ps' && s.deviceChosen === true; }));
await page.click('#startScreen [data-device="keys"]');
check('a click on keyboard and mouse brings the keys back', await device() === 'keys' && (await page.textContent('#startScreen .howto')).includes('Shift'));
await page.click('#startScreen [data-device="xbox"]');
check('and a click on Xbox the letters', await device() === 'xbox');

// ---------- start with the pad ----------
for (let i = 0; i < 10 && await focusId() !== 'startBtn'; i++) await tap(12, 450);
check('back up to the start button', await focusId() === 'startBtn', String(await focusId()));
await tap(0);
// (a build with the asset layer plays the opening film first: its skip button is highlighted, A skips it)
if (await until(() => window.__game.state.started || !!document.querySelector('.hfi-skip.pad-focus'), null, 20000) && !(await G(() => window.__game.state.started))) {
  check('the opening film\'s skip button is highlighted for the pad', true);
  await tap(0);
}
check('A starts the game', await until(() => window.__game.state.started));
// whatever opens the story (a film, lines): the test goes to the open world
await G(() => { const g = window.__game.debug.game; g.missions.stop?.(); g.missions.quit?.(); g.cutscene = false; g.setPopulation?.({ traffic: 0, people: 0 }); });
await until(() => !window.__game.debug.game.cutscene && window.__game.debug.game.controls.enabled && !window.__game.debug.pad.ui, null, 30000);
check('in the game the pad is the game\'s (no menu holds it)', await G(() => !window.__game.debug.pad.ui && window.__game.debug.game.controls.enabled), JSON.stringify(await G(() => ({ ui: window.__game.debug.pad.ui, items: window.__game.debug.pad.items.map((e) => e.id || e.className).slice(0, 6), en: window.__game.debug.game.controls.enabled }))));
check('the buttons carry the pad\'s names', await G(() => document.querySelector('#btnRun .keyhint')?.textContent === 'L3' && document.querySelector('#pauseBtn .keyhint')?.textContent === 'Menu'));

// ---------- walking and looking ----------
const pos = () => G(() => { const s = window.__game.state; return { x: s.player.x, z: s.player.z, yaw: window.__game.debug.game.follow.yaw, run: s.player.running, mode: s.mode }; });
let a = await pos();
await stick([0, -1, 0, 0]); await wait(2500);
let b = await pos();
check('the left stick walks', Math.hypot(b.x - a.x, b.z - a.z) > 0.8, `${Math.hypot(b.x - a.x, b.z - a.z).toFixed(2)} m`);
await down(0); await wait(2500);
check('holding A runs', (await pos()).run === true);
await down(0, 0); await stick([0, 0, 0, 0]); await wait(600);
a = await pos(); await wait(800); b = await pos();
check('the stick let go: standing', Math.hypot(b.x - a.x, b.z - a.z) < 0.15);
await stick([0, 0, 1, 0]); await wait(1500); await stick([0, 0, 0, 0]);
check('the right stick turns the view', Math.abs((await pos()).yaw - a.yaw) > 0.3, `${((await pos()).yaw - a.yaw).toFixed(2)} rad`);
await tap(10);
check('a press on the left stick turns running on', await G(() => document.getElementById('btnRun').getAttribute('aria-pressed') === 'true'));
await tap(10);
check('and off again', await G(() => document.getElementById('btnRun').getAttribute('aria-pressed') === 'false'));

// ---------- the buttons reach the game's actions ----------
const calls = await G(() => {
  const C = window.__game.debug.game.controls, n = (window.__calls = {});
  for (const k of ['onInteract', 'onExit', 'onPunch', 'onHeavy', 'onShove', 'onSpecial', 'onDodge', 'onFire', 'onReload', 'onMark']) { const was = C[k]; C[k] = () => { n[k] = (n[k] || 0) + 1; }; C[`__${k}`] = was; }
  // the buttons of a fist fight and of the action, on the screen
  for (const id of ['combatActions', 'btnHeavy', 'btnShove', 'btnSpecial', 'btnInteract']) document.getElementById(id).hidden = false;
  return true;
});
for (const [i, name] of [[0, 'onInteract'], [1, 'onDodge'], [2, 'onPunch'], [3, 'onHeavy'], [4, 'onShove'], [5, 'onSpecial']]) {
  await tap(i);
  check(`button ${i} is ${name}`, await G((name) => window.__calls[name] === 1, name), JSON.stringify(await G(() => window.__calls)));
}
await down(6); await wait(600);
check('LT held is the block', await G(() => window.__game.debug.game.controls.sample().block === true));
await down(6, 0); await wait(600);
check('LT let go: no block', await G(() => window.__game.debug.game.controls.sample().block === false));
await tap(7);
check('RT is a punch too', await G(() => window.__calls.onPunch === 2));
// a paintball marker in the hand
// (the game's own loop is held from here: it would put its own buttons back; the pad is still read every frame)
await G(() => { window.__game.debug.game.hold = true; document.getElementById('combatActions').hidden = true; document.getElementById('gunActions').hidden = false; for (const k of Object.keys(window.__calls)) delete window.__calls[k]; });
await tap(7); await tap(2); await tap(6);
check('with a marker: RT fires, X reloads, LT marks', await G(() => window.__calls.onFire === 1 && window.__calls.onReload === 1 && window.__calls.onMark === 1), JSON.stringify(await G(() => window.__calls)));
// the car
await G(() => { document.getElementById('gunActions').hidden = true; document.getElementById('btnInteract').hidden = true; window.__game.debug.game.controls.mode = 'car'; for (const k of Object.keys(window.__calls)) delete window.__calls[k]; });
await down(7, 0.8); await down(6, 0.4); await down(5); await stick([0.9, 0, 0, 0]); await wait(600);
const car = await G(() => { const s = window.__game.debug.game.controls.sample(); return { t: s.throttle, b: s.brake, h: s.handbrake, steer: s.steer }; });
check('in the car the triggers are the pedals, RB the handbrake, the stick steers', Math.abs(car.t - 0.8) < 0.01 && Math.abs(car.b - 0.4) < 0.01 && car.h === true && car.steer > 0.8 && car.steer < 1, JSON.stringify(car));
await down(7, 0); await down(6, 0); await down(5, 0); await stick([0, 0, 0, 0]);
await tap(3);
check('Y gets out of the car', await G(() => window.__calls.onExit === 1));
await G(() => { const C = window.__game.debug.game.controls; window.__game.debug.game.hold = false; C.mode = 'foot'; for (const k of Object.keys(C)) if (k.startsWith('__on')) { C[k.slice(2)] = C[k]; delete C[k]; } });

// ---------- the keyboard beside the pad ----------
a = await pos();
await page.keyboard.down('KeyW'); await wait(2000); await page.keyboard.up('KeyW');
b = await pos();
check('the keyboard still walks with a pad connected', Math.hypot(b.x - a.x, b.z - a.z) > 0.6);

// ---------- pause, the menu, the setting in it ----------
await tap(9);
check('Menu pauses', await G(() => window.__game.state.paused && !document.getElementById('pauseMenu').hidden));
check('the pause menu has the setting', await G(() => document.querySelectorAll('#pauseMenu [data-device]').length === 3));
check('"continue" is highlighted', await until(() => document.querySelector('.pad-focus')?.id === 'resumeBtn'), String(await focusId()));
await tap(13, 450);
check('down moves the highlight', await focusId() !== 'resumeBtn', String(await focusId()));
await tap(1);
check('B goes back to the game', await G(() => !window.__game.state.paused));
await tap(9); await tap(9);
check('Menu twice: paused and back', await G(() => !window.__game.state.paused));

// ---------- the pad leaves ----------
await G(() => { window.__pad.on = false; });
check('the pad gone: the game pauses', await until(() => window.__game.state.paused));
check('the choice stays (it was made in the settings)', await device() === 'xbox');
await page.keyboard.press('Escape');
check('Esc goes on with the keyboard', await until(() => !window.__game.state.paused));

// ---------- a PlayStation pad on a fresh page picks the shapes ----------
const page2 = await ctx.newPage();
page2.on('pageerror', (e) => errors.push(e.message));
await page2.goto(url);
await page2.evaluate(() => { localStorage.removeItem('nehorai-game:settings:v1'); });
await page2.reload();
await page2.waitForFunction(() => window.__game && !document.getElementById('startBtn').disabled);
await page2.evaluate(() => { window.__pad.id = 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)'; window.__pad.on = true; });
await page2.waitForFunction(() => document.documentElement.dataset.device === 'ps', null, { timeout: 60000 }).catch(() => {});
check('a PlayStation pad picks the PlayStation names by itself', await page2.evaluate(() => document.documentElement.dataset.device) === 'ps');
await page2.screenshot({ path: process.env.SHOT || 'test-results/gamepad-start-ps.png' }).catch(() => {});

check('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
await browser.close();
const bad = results.filter((r) => !r).length;
console.log(`\n${results.length - bad}/${results.length} checks passed`);
process.exit(bad ? 1 : 0);
