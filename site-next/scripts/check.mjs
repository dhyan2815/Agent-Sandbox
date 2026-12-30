// Starts the built app and tests the PIN gate, every item, and the main flows in headless Chrome.
//   npm run build && npm run check            (add a folder to also save screenshots: node scripts/check.mjs shots)
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { openTab } from '../../.claude/skills/design-variants/scripts/chrome.mjs';

const PIN = '4821'; // test values for this run only
const port = 3123;
const base = `http://127.0.0.1:${port}`;
const env = { ...process.env, SITE_PIN: PIN, SITE_SECRET: 'check-only', NODE_ENV: 'production' };
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', String(port)], { env, stdio: ['ignore', 'ignore', 'inherit'] });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0;
const ok = (name, pass, info = '') => { if (!pass) failed++; console.log(pass ? 'ok  ' : 'FAIL', name, info); };
const items = JSON.parse(fs.readFileSync('public/data/index.json', 'utf8'));
const shots = process.argv[2];
let tab;

try {
  for (let i = 0; i < 100 && !(await fetch(base + '/').catch(() => null)); i++) await wait(200);
  for (const u of ['/data/index.json', '/data/0.json', '/data/search.json', `/data/${items.length - 1}.json`]) {
    const r = await fetch(base + u, { redirect: 'manual' });
    ok('blocked without cookie ' + u, r.status === 401 && !(await r.text()), r.status);
  }
  const open = (await Promise.all(['/', '/app.js', '/gate.js'].map(async (u) => (await fetch(base + u)).text()))).join();
  ok('the open files hold no content', !items.some((d) => open.includes(d.path)));
  const login = (pin) => fetch(base + '/api/login', { method: 'POST', body: new URLSearchParams({ pin }) });
  ok('wrong PIN sets no cookie', !(await login('0000')).headers.get('set-cookie'));
  const cookie = (await login(PIN)).headers.get('set-cookie')?.split(';')[0];
  ok('right PIN sets a cookie', !!cookie);
  ok('forged cookie is refused', (await fetch(base + '/data/index.json', { headers: { cookie: 'gate=nope' } })).status === 401);
  const bad = [];
  for (let i = 0; i < items.length; i++) if ((await fetch(`${base}/data/${i}.json`, { headers: { cookie } })).status !== 200) bad.push(i);
  ok(`every item's content is served (${items.length})`, !bad.length, bad.slice(0, 5).join());

  const errors = [];
  tab = await openTab({ width: 1440, height: 860, onEvent: (m, p) => { if (m === 'Runtime.exceptionThrown') errors.push(p.exceptionDetails.exception?.description); } });
  const run = (js) => tab.run(js);
  const until = async (test, ms = 15000) => { for (let t = 0; t < ms; t += 50) { if (await run(`return !!(${test})`).catch(() => false)) return true; await wait(50); } return false; };
  const shot = async (n) => shots && fs.writeFileSync(`${shots}/${n}.png`, Buffer.from((await tab.cdp('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  const type = async (pin) => { for (const text of pin) { await tab.cdp('Input.insertText', { text }); await wait(40); } };
  const opened = "typeof DATA!=='undefined'&&document.querySelector('#lock').hidden";

  await tab.cdp('Page.navigate', { url: base + '/' });
  ok('PIN screen shows', await until("document.querySelector('#lock input')"));
  await wait(600); await shot('1-lock');
  await type('0000');
  ok('wrong PIN is refused', await until("document.querySelector('.no').textContent"));
  await wait(500);
  await type(PIN);
  ok('right PIN opens the wall', await until(opened));
  await wait(2500); await shot('2-wall');

  const tap = await run("const t=performance.now();document.querySelector('#wall .t:not(#fresh) .in').click();return await new Promise(r=>{const f=()=>document.querySelector('#dlg[open] .view')?r(performance.now()-t):requestAnimationFrame(f);f()})");
  ok('a tap opens the item', tap < 500, `${tap.toFixed(0)} ms`);
  await wait(1000); await shot('3-item');
  await run("document.querySelector('[data-a=next]').click()"); await wait(600);
  ok('Next moves on', await run("return location.hash.length>1"));
  await run('history.back()');
  ok('Back closes the item', await until("!document.querySelector('#dlg').open"));
  await run('history.forward()');
  ok('Forward opens it again', await until("document.querySelector('#dlg').open"));
  await run("document.querySelector('[data-a=close]').click()");
  ok('Close returns to the wall', await until("!document.querySelector('#dlg').open&&!location.hash"));

  ok('every item opens, in preview and source', await run(`for(const d of DATA){await need(d);for(const s of [false,true]){cur=d;file=null;src=s;paint(true);if(!d.ok||!document.querySelector('.view').firstChild)throw Error(d.path)}}cur=null;src=false;return true`), items.length);
  ok('all diagrams draw', await until("DATA.filter(d=>d.ext==='mmd').every(d=>d.mm)"));
  // live Mermaid SVG on the page made every repaint take seconds in desktop Chrome (headless does not show it)
  ok('diagrams are flat images that load', await run("const a=DATA.filter(d=>d.ext==='mmd');for(const d of a){const i=d.t_.querySelector('.pic img');if(!i)return false;await i.decode()}return !document.querySelector('#wall svg[id^=mm]')"));
  await run("document.querySelector('#lay').click()"); await wait(900); await shot('4-list');
  const search = (q) => run(`scrollTo(0,1500);const q=document.querySelector('#q');q.value=${JSON.stringify(q)};q.dispatchEvent(new Event('input'))`);
  await search('zzqx'); await wait(400);
  ok('no matches hides the reading pane', await run("return !document.querySelector('#read').offsetParent"));
  await search('skill'); await wait(400);
  ok('a search starts at the top and counts', await run("return scrollY===0&&/match/.test(document.querySelector('#count').textContent)"));
  await search(''); await wait(400);
  ok('list view has the reading pane', await run("return !!document.querySelector('#read h2')"));
  await run("document.querySelector('#lay').click()"); await wait(900);
  await run("scrollTo(0,document.body.scrollHeight)"); await wait(2500); await shot('5-pit');
  ok('back to top appears', await run("return document.querySelector('#up').classList.contains('on')"));
  await run("document.querySelector('#up').click()");
  ok('and goes there', await until('scrollY===0'));
  await run("const d=DATA.find(d=>/```/.test(d.body||'')&&d.kind==='skills')||DATA[0];open(d)"); await wait(1200);
  ok('item shows its position', await run("return /^\\d+ of \\d+$/.test(document.querySelector('.pos').textContent)"));
  ok('code blocks can be copied', await run("return document.querySelectorAll('.md pre').length===document.querySelectorAll('[data-cp]').length"));
  await run("shut()"); await wait(700);
  await tab.cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 800, deviceScaleFactor: 1, mobile: true });
  await tab.cdp('Page.reload');
  ok('stays open after a refresh', await until(opened));
  await wait(1500); await shot('6-phone');
  await tab.cdp('Emulation.setTouchEmulationEnabled', { enabled: true });
  const touch = (type, x, y) => tab.cdp('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const swipe = async (x, y, dx, dy) => { await touch('touchStart', x, y); for (let i = 1; i <= 6; i++) { await touch('touchMove', x + (dx * i) / 6, y + (dy * i) / 6); await wait(16); } await touch('touchEnd'); await wait(800); };
  await run("open(shown[0])"); await wait(1200); await shot('7-phone-item');
  const before = await run('return location.hash');
  await swipe(300, 600, -220, 0);
  ok('swipe left opens the next one', await run('return location.hash') !== before);
  await swipe(200, 150, 0, 400);
  ok('pull down closes it', await until("!document.querySelector('#dlg').open"));
  await run("document.querySelector('#lk').click()");
  ok('Lock shows the PIN screen again', await until("document.querySelector('#lock input')"));
  ok('no page errors', !errors.length, errors.slice(0, 3).join('\n'));
} finally {
  await tab?.close();
  server.kill();
}
process.exit(failed ? 1 : 0);
