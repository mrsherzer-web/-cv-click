#!/usr/bin/env node
// Headless play-test harness. Serves a built folder, opens the game in Chromium (software
// WebGL), runs scripted steps and saves screenshots.
//
//   node tools/play.cjs --dir dist-test --query 'autostart=jump&to=open&q=low&fastdt' \
//        --steps steps.json --out /tmp/shots/run1 [--size 960x540] [--mobile] [--file index.html]
//
// steps.json: an array of
//   {"wait": ms} | {"until": "js expr", "timeout": ms} | {"eval": "js expr"} (result is printed)
//   {"shot": "name"} | {"press": "KeyE"} | {"key": "KeyW", "ms": 2000} | {"click": "css selector"}
// The game exposes window.__game and (with ?autostart=...) the helpers in window.__dbg — see
// src/game/Debug.js. At most two browsers run at a time across all callers (they queue).
const fs = require('fs');
const path = require('path');
const http = require('http');
const { chromium } = require('playwright');

const arg = (name, def) => { const i = process.argv.indexOf('--' + name); return i > 0 ? process.argv[i + 1] : def; };
const flag = (name) => process.argv.includes('--' + name);
const dir = path.resolve(arg('dir', 'dist-test'));
const file = arg('file', 'index.html');
const query = arg('query', '');
const out = arg('out', '/tmp/shots');
const [W, H] = arg('size', '960x540').split('x').map(Number);
const steps = JSON.parse(fs.readFileSync(arg('steps'), 'utf8'));
const SLOTS = Number(process.env.PLAY_SLOTS || 2);

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2' };
function serve() {
  return new Promise((res) => {
    const srv = http.createServer((req, rsp) => {
      const p = path.join(dir, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || file);
      fs.readFile(p, (err, data) => {
        if (err) { rsp.writeHead(404); rsp.end('not found'); return; }
        rsp.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' });
        rsp.end(data);
      });
    });
    srv.listen(0, '127.0.0.1', () => res(srv));
  });
}
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return false; } };
async function acquire() {
  for (;;) {
    for (let i = 0; i < SLOTS; i++) {
      const d = `/tmp/hb-play-slot-${i}`;
      try { fs.mkdirSync(d); fs.writeFileSync(d + '/pid', String(process.pid)); return d; } catch (e) {
        try { const pid = Number(fs.readFileSync(d + '/pid', 'utf8')); if (!alive(pid)) fs.rmSync(d, { recursive: true, force: true }); } catch (e2) { /* being created */ }
      }
    }
    await new Promise((r) => setTimeout(r, 1500 + Math.random() * 1000));
  }
}

(async () => {
  const slot = await acquire();
  const release = () => { try { fs.rmSync(slot, { recursive: true, force: true }); } catch (e) { /* gone */ } };
  process.on('exit', release);
  process.on('SIGINT', () => process.exit(130));
  process.on('SIGTERM', () => process.exit(143));
  fs.mkdirSync(out, { recursive: true });
  const srv = await serve();
  const url = `http://127.0.0.1:${srv.address().port}/${file}${query ? '?' + query : ''}`;
  const browser = await chromium.launch({ headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext(flag('mobile') ? { viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : { viewport: { width: W, height: H } });
  const page = await ctx.newPage();
  const logs = [];
  page.on('console', (m) => { const s = m.text(); if (!/willReadFrequently|GPU stall|Automatic fallback|GL Driver Message/.test(s)) logs.push(`[${m.type()}] ${s.slice(0, 600)}`); });
  page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}\n${(e.stack || '').slice(0, 900)}`));
  await page.goto(url, { waitUntil: 'load' });
  const t0 = Date.now();
  let failed = 0;
  for (const s of steps) {
    try {
      if (s.wait) await page.waitForTimeout(s.wait);
      if (s.until) await page.waitForFunction(s.until, null, { timeout: s.timeout || 180000, polling: 250 });
      if (s.key) { await page.keyboard.down(s.key); await page.waitForTimeout(s.ms || 500); await page.keyboard.up(s.key); }
      if (s.press) await page.keyboard.press(s.press);
      if (s.click) await page.click(s.click, { timeout: 20000 });
      if (s.eval) { const r = await page.evaluate(s.eval); if (r !== undefined) console.log('eval:', JSON.stringify(r).slice(0, 1500)); }
      if (s.shot) { const p = path.join(out, s.shot + '.png'); await page.screenshot({ path: p, timeout: 240000 }); console.log('shot', p, ((Date.now() - t0) / 1000).toFixed(1) + 's'); }
    } catch (e) { failed++; console.log('[step-error]', JSON.stringify(s).slice(0, 140), String(e.message).slice(0, 300)); }
  }
  const errs = logs.filter((l) => /pageerror|\[error\]/.test(l));
  if (logs.length) console.log(logs.slice(-25).join('\n'));
  console.log(`done: ${steps.length} steps, ${failed} step errors, ${errs.length} page errors`);
  await browser.close();
  srv.close();
  release();
  process.exit(failed || errs.length ? 1 : 0);
})();
