// Opens the built page in headless Chrome: a wrong PIN must show nothing, the right one must open every item.
//
//   SITE_PIN=.... node site/check.mjs [url]     (default: site/public/index.html, served locally)
import fs from 'node:fs';
import http from 'node:http';
import { openTab } from '../.claude/skills/design-variants/scripts/chrome.mjs';

const PIN = process.env.SITE_PIN ?? '';
if (!/^\d{4}$/.test(PIN)) { console.error('Set SITE_PIN to the 4-digit PIN.'); process.exit(1); }
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const errors = [];
let failed = 0;
const ok = (name, pass, info = '') => { if (!pass) failed++; console.log(pass ? 'ok  ' : 'FAIL', name, info); };

let url = process.argv[2];
let server;
if (!url) {
  server = http.createServer((_, res) => { res.setHeader('content-type', 'text/html'); res.end(fs.readFileSync(new URL('public/index.html', import.meta.url))); }).listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  url = `http://127.0.0.1:${server.address().port}/`;
}
const tab = await openTab({ width: 1440, height: 860, onEvent: (m, p) => { if (m === 'Runtime.exceptionThrown') errors.push(p.exceptionDetails.exception?.description); } });
const until = async (test, ms = 15000) => { for (let t = 0; t < ms; t += 100) { if (await tab.run(`return !!(${test})`)) return true; await wait(100); } return false; };
const type = async (pin) => { for (const text of pin) { await tab.cdp('Input.insertText', { text }); await wait(40); } };
const opened = "typeof DATA!=='undefined'&&document.querySelector('#lock').hidden";

await tab.cdp('Page.navigate', { url });
ok('PIN screen shows', await until("document.querySelector('#lock input')"));
ok('nothing readable before the PIN', await tab.run("return typeof DATA==='undefined'&&!document.documentElement.outerHTML.includes('SKILL.md')"));
await type(PIN === '0000' ? '1111' : '0000');
ok('wrong PIN is refused', (await until("document.querySelector('.no').textContent")) && !(await tab.run(`return ${opened}`)));
await wait(500);
await type(PIN);
ok('right PIN opens', await until(opened));
ok('every item opens, in preview and source', await tab.run(`for(const d of DATA)for(const s of [false,true]){cur=d;file=null;src=s;paint(true);if(!document.querySelector('.view').firstChild)throw Error(d.path)}cur=null;src=false;return true`), await tab.run('return DATA.length'));
ok('all diagrams draw', await until("!document.querySelector('body>[id^=dmm]')&&DATA.filter(d=>d.ext==='mmd').every(d=>d.mm)"));
await tab.cdp('Page.reload');
ok('stays open after a refresh', await until(opened));
ok('no page errors', !errors.length, errors.join('\n'));
await tab.close();
server?.close();
process.exit(failed ? 1 : 0);
