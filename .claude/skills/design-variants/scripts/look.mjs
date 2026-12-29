#!/usr/bin/env node
// Take pictures of public reference pages, so the designs on them can be looked at and not only read about.
//   node look.mjs <refs-dir> <url> [url...]
// Saves one picture per page (1320 px wide, up to 3 screens tall) and prints its title. A page that
// refuses automated visits is reported and left alone. Look at each picture: a gallery may blur its designs for visitors. Exit code 1 when no page could be opened.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { openTab } from './chrome.mjs';

const [dir, ...urls] = process.argv.slice(2);
if (!dir || !urls.length || !urls.every((u) => /^https?:\/\//.test(u))) { console.error('usage: look.mjs <refs-dir> <https://...> [more urls]'); process.exit(2); }
mkdirSync(dir, { recursive: true });
const W = 1320, H = 1000, SCREENS = 3;
let status = 0, saved = 0;
const tab = await openTab({ width: W, height: H, onEvent: (m, p) => { if (m === 'Network.responseReceived' && p.type === 'Document') status ||= p.response.status; } });
try {
  await tab.cdp('Network.enable');
  for (const url of urls) {
    status = 0;
    try {
      const nav = await tab.cdp('Page.navigate', { url });
      if (nav.errorText) throw new Error(nav.errorText);
      await new Promise((r) => setTimeout(r, 2500));
      // Scroll through once so lazy pictures load.
      for (let y = 0; y <= SCREENS * H; y += H / 2) { await tab.run(`scrollTo(0, ${y})`); await new Promise((r) => setTimeout(r, 700)); }
      await tab.run('scrollTo(0, 0); await new Promise((r) => setTimeout(r, 500))');
      const { title, height } = await tab.run('return { title: document.title, height: document.documentElement.scrollHeight }');
      if (status >= 400) throw new Error(`HTTP ${status}`);
      const file = join(dir, `${url.replace(/^https?:\/\/(www\.)?/, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').slice(0, 80)}.jpg`);
      writeFileSync(file, await tab.picture({ format: 'jpeg', quality: 75, captureBeyondViewport: true, clip: { x: 0, y: 0, width: W, height: Math.min(Math.max(height, H), SCREENS * H), scale: 1 } }));
      saved++;
      console.log(`${resolve(file)}\n  ${title}`);
    } catch (e) { console.log(`SKIPPED ${url}: ${e.message}`); }
  }
} finally { await tab.close(); }
process.exit(saved ? 0 : 1);
