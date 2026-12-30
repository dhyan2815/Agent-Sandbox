// Starts the built app and tests the PIN gate, the item count, every page, and the main flows in headless Chrome.
//   npm run build && npm run check
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { gzipSync } from 'node:zlib';
import { openTab } from '../../.claude/skills/design-variants/scripts/chrome.mjs';

const PIN = '4821'; // test values for this run only
const port = 3123;
const base = `http://127.0.0.1:${port}`;
const env = { ...process.env, SITE_PIN: PIN, SITE_SECRET: 'check-only', NODE_ENV: 'production' };
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', String(port)], { env, stdio: ['ignore', 'ignore', 'inherit'] });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0;
const ok = (name, pass, info = '') => { if (!pass) failed++; console.log(pass ? 'ok  ' : 'FAIL', name, info); };
const items = JSON.parse(fs.readFileSync('.content/items.json', 'utf8'));
const urls = items.flatMap((d) => (d.kind === 'skills' ? d.files.map((f) => d.path.replace(/[^/]+$/, '') + f) : [d.path]))
  .map((p) => '/i/' + p.split('/').map(encodeURIComponent).join('/'));
let tab;

try {
  for (let i = 0; i < 100 && !(await fetch(base + '/login').catch(() => null)); i++) await wait(200);
  for (const u of ['/', '/search.json', urls[0], urls.at(-1), '/thumbs/' + items.findIndex((d) => d.thumb) + '.svg']) {
    const r = await fetch(base + u, { redirect: 'manual', headers: u === urls[0] ? { rsc: '1' } : {} });
    ok('blocked without cookie ' + u.slice(0, 50), r.status === 307 && !(await r.text()).includes('SKILL'), r.status);
  }
  const login = (pin) => fetch(base + '/api/login', { method: 'POST', redirect: 'manual', body: new URLSearchParams({ pin }) });
  ok('wrong PIN sets no cookie', !(await login('0000')).headers.get('set-cookie'));
  const cookie = (await login(PIN)).headers.get('set-cookie')?.split(';')[0];
  ok('right PIN sets a cookie', !!cookie);
  const get = (u) => fetch(base + u, { redirect: 'manual', headers: { cookie } });
  ok('forged cookie is refused', (await fetch(base + '/', { redirect: 'manual', headers: { cookie: 'gate=nope' } })).status === 307);

  const todo = [...urls], bad = [];
  await Promise.all(Array.from({ length: 16 }, async () => { for (let u; (u = todo.pop()); ) { const r = await get(u); if (r.status !== 200) bad.push(`${r.status} ${u}`); await r.arrayBuffer(); } }));
  ok(`every page opens (${urls.length})`, !bad.length, bad.slice(0, 5).join('\n'));

  const home = await (await get('/')).text();
  let bytes = gzipSync(home).length;
  for (const m of new Set(home.match(/\/_next\/static\/[^"\\ ]+\.(js|css)/g))) bytes += gzipSync(await (await get(m)).text()).length;
  console.log(`     ${items.length} items; first load without fonts and images, gzipped: ${(bytes / 1000).toFixed(0)} KB`);

  const errors = [];
  tab = await openTab({ width: 390, height: 800, onEvent: (m, p) => { if (m === 'Runtime.exceptionThrown') errors.push(p.exceptionDetails.exception?.description); if (m === 'Runtime.consoleAPICalled' && p.type === 'error') errors.push(p.args.map((a) => a.value ?? a.description).join(' ')); } });
  const until = async (test, ms = 15000) => { for (let t = 0; t < ms; t += 100) { if (await tab.run(`return !!(${test})`).catch(() => false)) return true; await wait(100); } return false; };
  const goto = async (u) => { await tab.cdp('Page.navigate', { url: base + u }); await wait(300); };
  await goto('/');
  ok('browser lands on the PIN screen', await until("document.querySelector('.lock input')"));
  await wait(800);
  await tab.run("document.querySelector('.lock input').focus()");
  for (const text of PIN) { await tab.cdp('Input.insertText', { text }); await wait(50); }
  ok('PIN opens the wall', await until("document.querySelectorAll('.wall .card').length"), await tab.run("return document.querySelectorAll('.card').length"));
  await wait(1500);
  const first = await tab.run("return performance.getEntriesByType('resource').concat(performance.getEntriesByType('navigation')).reduce((a,e)=>a+e.transferSize,0)");
  console.log(`     transferred on the wall, all resources: ${(first / 1000).toFixed(0)} KB`);
  await tab.run("window.t0=performance.now();document.querySelector('.wall .card').click()");
  ok('tap opens an item', await until("document.querySelector('.item h1')"), `${(await tab.run('return performance.now()-t0')).toFixed(0)} ms`);
  await tab.run("document.querySelector('.back').click()");
  ok('back returns to the wall', await until("document.querySelector('.wall .card')"));
  const diagram = items.find((d) => d.path.endsWith('.mmd'));
  if (diagram) {
    await goto('/i/' + diagram.path.split('/').map(encodeURIComponent).join('/'));
    ok('mermaid draws', await until("document.querySelector('.mm svg')"), diagram.path);
  }
  ok('no page errors', !errors.length, errors.slice(0, 3).join('\n'));
} finally {
  await tab?.close();
  server.kill();
}
process.exit(failed ? 1 : 0);
