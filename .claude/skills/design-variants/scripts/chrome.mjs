// Headless Chrome over its debugging port, for check.mjs and look.mjs. No dependencies (Node 22+).
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';

/** One fresh tab in its own empty profile. `onEvent(method, params)` gets the tab's events. */
export async function openTab({ width, height, onEvent = () => {} }) {
  const profile = mkdtempSync(join(tmpdir(), 'variants-'));
  const chrome = spawn(findChrome(), ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const ws = new WebSocket(await browserUrl(chrome));
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
  let id = 0;
  const waiting = new Map();
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (!m.id) return onEvent(m.method, m.params);
    const w = waiting.get(m.id);
    waiting.delete(m.id);
    if (m.error) w.no(new Error(m.error.message)); else w.ok(m.result);
  };
  const send = (method, params = {}, sessionId) => new Promise((ok, no) => { waiting.set(++id, { ok, no }); ws.send(JSON.stringify({ id, method, params, sessionId })); });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const cdp = (method, params) => send(method, params, sessionId);
  await cdp('Runtime.enable');
  await cdp('Page.enable');
  await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  return {
    cdp,
    /** Run an async function body in the page and return its value. */
    async run(body) {
      const r = await cdp('Runtime.evaluate', { expression: `(async()=>{${body}})()`, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
      return r.result.value;
    },
    async picture(params = {}) { return Buffer.from((await cdp('Page.captureScreenshot', params)).data, 'base64'); },
    async close() {
      const gone = new Promise((r) => chrome.once('exit', r));
      chrome.kill();
      await gone;
      try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* Chrome may still hold it */ }
    },
  };
}

function browserUrl(chrome) {
  return new Promise((ok, no) => {
    let err = '';
    chrome.stderr.on('data', (d) => { err += d; const m = err.match(/ws:\/\/\S+/); if (m) ok(m[0]); });
    chrome.on('error', no);
    chrome.on('exit', () => no(new Error(`Chrome stopped: ${err.slice(-400)}`)));
    setTimeout(() => no(new Error('Chrome did not start within 20 s')), 20000).unref();
  });
}

function findChrome() {
  const ls = (d) => { try { return readdirSync(d).map((n) => join(d, n)); } catch { return []; } };
  const pw = [process.env.PLAYWRIGHT_BROWSERS_PATH, join(homedir(), '.cache/ms-playwright'), '/opt/pw-browsers'].filter(Boolean)
    .flatMap(ls).flatMap((d) => [join(d, 'chrome-linux/chrome'), join(d, 'chrome-linux64/chrome')]);
  const found = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', ...pw,
  ].find((p) => p && existsSync(p));
  if (!found) { console.error('No Chrome or Chromium found. Set CHROME_PATH.'); process.exit(2); }
  return found;
}
