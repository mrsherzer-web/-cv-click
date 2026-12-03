#!/usr/bin/env node
// Renders contact sheets of the cast with the stand-alone character viewer (no world, so a run
// takes seconds instead of minutes).
//
//   npx vite build --config tools/charview/vite.config.js
//   node tools/charview/shoot.cjs --out /tmp/charview [--q low] [--faces drawn] [--size 1600x900] [--sheets sheets.json]
//
// sheets.json: [{ "name": "faces", "eval": "js run in the page; must end by calling V.grid(...)" }].
// Without --sheets a default set is rendered (line-up, faces, head angles, bodies, poses, walk,
// run, echo look on / off, night).
const fs = require('fs');
const path = require('path');
const http = require('http');
const { chromium } = require('playwright');

const arg = (name, def) => { const i = process.argv.indexOf('--' + name); return i > 0 ? process.argv[i + 1] : def; };
const dir = path.resolve(arg('dir', 'dist-charview'));
const out = arg('out', '/tmp/charview');
const [W, H] = arg('size', '1600x900').split('x').map(Number);
const q = arg('q', 'medium');
const faces = arg('faces', 'photo');
const ids = "['gal','omer','yoav','dolev','yiftach']";
// Rows of full-body views of everybody: one row per camera angle.
const rows = (angles, dist = 3.9, fov = 30, ty = 0.9) => `[${angles.join(',')}].flatMap((a)=>${ids}.map((id)=>V.body(id,a,${dist},${fov},${ty})))`;
// V.reset(3, 3) staggers the line-up so that side views show one character at a time.
const DEFAULT = [
  { name: 'lineup', eval: `V.light('day'); V.reset(); V.pose('idle'); V.grid([{from:[0,1.1,7.4],to:[0,0.92,0],fov:28},{from:[0,1.1,-7.4],to:[0,0.92,0],fov:28}],1)` },
  { name: 'faces', eval: `V.reset(3, 3); V.pose('idle'); V.grid(${ids}.map((id)=>V.head(id,0,1.3,36)).concat([V.head('gal',0.75,1),V.head('gal',1.57,1),V.head('gal',2.6,1),V.head('yiftach',-0.8,1),V.head('omer',-1.57,1)]),5)` },
  { name: 'heads-side', eval: `V.light('side'); V.grid(${ids}.map((id)=>V.head(id,0.5,0.8,36)).concat(${ids}.map((id)=>V.head(id,-1.2,0.8,36))),5)` },
  { name: 'bodies', eval: `V.light('day'); V.grid(${rows([0.6, 2.6], 3.4, 30, 0.92)},5)` },
  { name: 'poses', eval: `V.pose({gal:'hold',omer:'sit',yoav:'talk',dolev:'film',yiftach:'scared'}); V.grid(${rows([0.5, -1.5])},5)` },
  { name: 'poses2', eval: `V.pose({gal:'crouch',omer:'dance',yoav:'wave',dolev:'pant',yiftach:'lie'}); V.grid(${rows([0.5, -1.5])},5)` },
  { name: 'poses3', eval: `V.pose({gal:'push',omer:'angry',yoav:'bar',dolev:'sitTalk',yiftach:'film'}); V.grid(${rows([0.5, -1.5])},5)` },
  { name: 'walk', eval: `V.reset(3, 3); V.pose('idle',5); V.walk(1.4,38,1.1); V.grid(${rows([1.3, 0.3], 3.4, 30, 0.92)},5)` },
  { name: 'run', eval: `V.reset(3, 3); V.pose('idle',5); V.walk(4.6,33,1.1); V.grid(${rows([1.3, -0.4], 3.4, 30, 0.92)},5)` },
  { name: 'echo', eval: `V.reset(3, 3); V.pose({gal:'angry',omer:'scared',yoav:'scared',dolev:'film',yiftach:'hold'}); V.light('dusk'); V.echo(true); V.grid(${rows([0.4], 3.4, 30, 0.9)},5)` },
  { name: 'echo-off', eval: `V.echo(false); V.grid(${rows([0.4], 3.4, 30, 0.9)},5)` },
  { name: 'night', eval: `V.reset(); V.pose('idle'); V.light('night'); V.grid([{from:[0,1.5,5.6],to:[0,0.95,0],fov:34},V.head('yoav',0.2,3.2,15),V.head('dolev',-0.3,3.2,15)],3)` },
];
const sheets = arg('sheets') ? JSON.parse(fs.readFileSync(arg('sheets'), 'utf8')) : DEFAULT;

(async () => {
  const srv = await new Promise((res) => {
    const s = http.createServer((req, rsp) => {
      fs.readFile(path.join(dir, 'index.html'), (err, data) => {
        if (err) { rsp.writeHead(404); rsp.end(); return; }
        rsp.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
        rsp.end(data);
      });
    });
    s.listen(0, '127.0.0.1', () => res(s));
  });
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: W, height: H } })).newPage();
  const logs = [];
  page.on('console', (m) => { const s = m.text(); if (!/GPU stall|Automatic fallback|GL Driver Message/.test(s)) logs.push(`[${m.type()}] ${s.slice(0, 800)}`); });
  page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}\n${(e.stack || '').slice(0, 1200)}`));
  await page.goto(`http://127.0.0.1:${srv.address().port}/?q=${q}&faces=${faces}`, { waitUntil: 'load' });
  try {
    await page.waitForFunction('window.V && (V.ready || V.error)', null, { timeout: 120000 });
    console.log('build ms:', await page.evaluate('V.buildMs'), 'stats:', JSON.stringify(await page.evaluate('V.error || V.stats()')));
    for (const s of sheets) {
      const r = await page.evaluate(s.eval);
      const p = path.join(out, s.name + '.png');
      await page.screenshot({ path: p });
      console.log('sheet', p, JSON.stringify(r));
    }
  } catch (e) {
    console.log('[shoot-error]', String(e.message).slice(0, 600));
  }
  if (logs.length) console.log(logs.slice(-20).join('\n'));
  await browser.close();
  srv.close();
  process.exit(logs.some((l) => /pageerror|\[error\]/.test(l)) ? 1 : 0);
})();
