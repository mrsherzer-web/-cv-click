import '@fontsource/frank-ruhl-libre/hebrew-700.css';
import '@fontsource/frank-ruhl-libre/hebrew-900.css';
import '@fontsource/frank-ruhl-libre/latin-700.css';
import '@fontsource/frank-ruhl-libre/latin-900.css';
import '@fontsource/heebo/hebrew-400.css';
import '@fontsource/heebo/hebrew-500.css';
import '@fontsource/heebo/hebrew-700.css';
import '@fontsource/heebo/hebrew-800.css';
import '@fontsource/heebo/latin-400.css';
import '@fontsource/heebo/latin-700.css';
import '@fontsource/amatic-sc/hebrew-700.css';
import './ui/styles.css';

import { Game } from './game/Game.js';

function boot(e = {}) {
  let t = new Game({
    hotSave: e?.save || null
  });
  window.__game = t, t.start().catch(e => {
    console.error(e);
    let t = document.createElement("pre");
    t.style.cssText = "position:fixed;inset:20px;color:#f88;background:#000c;z-index:99;white-space:pre-wrap;font:14px monospace;padding:20px;pointer-events:auto", t.textContent = `שגיאה בטעינת המשחק:
` + (e && e.stack ? e.stack : e), document.body.appendChild(t);
  });
}

boot();
