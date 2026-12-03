// הבית השרוף של יפתח — entry point.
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
import { installDebug } from './game/Debug.js';

function boot(data = {}) {
  const game = new Game({ hotSave: data?.save || null });
  window.__game = game;
  if (/[?&](autostart|debug)\b/.test(location.search)) installDebug(game);
  game.start().catch((e) => {
    console.error(e);
    const el = document.createElement('pre');
    el.style.cssText = 'position:fixed;inset:20px;color:#f88;background:#000c;z-index:99;white-space:pre-wrap;font:14px monospace;padding:20px;pointer-events:auto';
    el.textContent = 'שגיאה בטעינת המשחק:\n' + (e && e.stack ? e.stack : e);
    document.body.appendChild(el);
  });
}

boot();
