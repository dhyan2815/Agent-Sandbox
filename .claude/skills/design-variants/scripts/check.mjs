#!/usr/bin/env node
// Look at a built page the way the user will: every toggle combination, every variant, in headless Chrome.
//   node check.mjs <page.html or URL> <shots-dir> [--eval test.js]
// Saves one screenshot per combination and prints page errors, text that is cut off, and anything sticking out of a phone.
// --eval runs a script in the page afterwards: an async function body. Throw when something is wrong, return a value to
// print it, and call `await shot("name")` to save a picture of a deeper state (open sheet, sub-page) and scan it too.
// Exit code 1 when something is wrong. Chrome is found in the usual places, or set CHROME_PATH.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { openTab } from './chrome.mjs';

const [page, shots, flag, evalFile] = process.argv.slice(2);
if (!page || !shots) { console.error('usage: check.mjs <page.html> <shots-dir> [--eval test.js]'); process.exit(2); }
mkdirSync(shots, { recursive: true });
const problems = [];
const { cdp, run, picture, close } = await openTab({ width: 1320, height: 1000, onEvent: (method, p) => {
  if (method === 'Runtime.bindingCalled') look(p.payload).then(() => run('window.shotDone()'));
  if (method === 'Runtime.exceptionThrown') problems.push(`page error: ${p.exceptionDetails.exception?.description ?? p.exceptionDetails.text}`);
  if (method === 'Runtime.consoleAPICalled' && p.type === 'error') problems.push(`console.error: ${p.args.map((a) => a.value ?? a.description).join(' ')}`);
} });
/** Scan the page as it is now, and save a picture. */
const look = async (name) => {
  await run('await document.fonts.ready; await new Promise(r=>setTimeout(r,450))');
  for (const p of await run(`return (${scan})()`)) problems.push(`${name}: ${p}`);
  writeFileSync(join(shots, `${name}.png`), await picture({ captureBeyondViewport: true }));
};
try {
  await cdp('Page.navigate', { url: /^https?:/.test(page) ? page : pathToFileURL(resolve(page)).href });
  for (let i = 0; i < 100 && !(await run(`return document.readyState==='complete' && !!document.querySelector('.phone')`)); i++) await new Promise((r) => setTimeout(r, 100));
  await run('await document.fonts.ready');

  const { toggles, views } = await run(`return {toggles:Mock.toggles.map(t=>({key:t.key,values:t.options.map(o=>o[0])})),views:['all',...Mock.variants.filter(v=>v.baseline).map(v=>v.id)]}`);
  const combos = toggles.reduce((all, t) => all.flatMap((c) => t.values.map((v) => ({ ...c, [t.key]: v }))), [{}]);
  const press = (kind, v) => run(`document.querySelector('[data-sh="${kind}"][data-v="${v}"]').click()`);
  for (const view of views) {
    await press('view', view);
    for (const combo of combos) {
      for (const [k, v] of Object.entries(combo)) await press(`t:${k}`, v);
      await look([view, ...Object.values(combo)].join('-'));
    }
  }
  if (flag === '--eval') {
    await cdp('Runtime.addBinding', { name: 'shotRequest' });
    await run(`window.shot = (name) => new Promise((ok) => { window.shotDone = ok; shotRequest(name); })`);
    try { console.log('eval:', JSON.stringify(await run(readFileSync(evalFile, 'utf8')))); }
    catch (e) { problems.push(`eval failed: ${e.message}`); }
  }
} finally { await close(); }
const unique = [...new Set(problems)];
console.log(unique.length ? unique.join('\n') : 'no problems found');
console.log(`screenshots: ${resolve(shots)}`);
process.exit(unique.length ? 1 : 0);

/** Runs in the page. Things that scroll sideways on purpose, or are marked data-clip, are left alone. */
function scan() {
  const out = [];
  for (const phone of document.querySelectorAll('.phone')) {
    const box = phone.getBoundingClientRect();
    for (const el of phone.querySelectorAll('*')) {
      if (el.closest('[data-clip],svg') || !el.checkVisibility({ visibilityProperty: true })) continue;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const label = `${phone.dataset.variant} <${el.tagName.toLowerCase()} class="${el.className}"> "${el.textContent.trim().slice(0, 40)}"`;
      let p = el.parentElement, scrolls = false;
      while (p && p !== phone) { if (/auto|scroll/.test(getComputedStyle(p).overflowX) && p.scrollWidth > p.clientWidth + 1) scrolls = true; p = p.parentElement; }
      if (!scrolls && (r.right > box.right + 1 || r.left < box.left - 1)) out.push(`outside the phone: ${label}`);
      const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim());
      if (hasText && getComputedStyle(el).overflowX !== 'visible' && el.scrollWidth > el.clientWidth + 1) out.push(`text cut off: ${label}`);
    }
  }
  return out;
}
