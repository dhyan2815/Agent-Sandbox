// Builds the site: collects items from the repo, then compresses and encrypts everything behind the PIN.
//
//   SITE_PIN=.... node site/build.mjs          (PowerShell: $env:SITE_PIN='....'; node site/build.mjs)
//
// Output: site/public/index.html, one self-contained file. Commit it; GitHub Pages serves that folder.
// The PIN is never written to disk. Needs Node 22+ and git, no packages.
import { execFileSync } from 'node:child_process';
import { webcrypto } from 'node:crypto';
import fs from 'node:fs';
import { gzipSync } from 'node:zlib';

const ROOT = new URL('../', import.meta.url);
const at = (p) => new URL(p.split('/').map(encodeURIComponent).join('/'), ROOT);
const read = (p) => fs.readFileSync(at(p), 'utf8').replace(/\r/g, '').replace(/^\uFEFF/, '');
const git = (...args) => execFileSync('git', args, { cwd: ROOT, maxBuffer: 1e8 }).toString();

const PIN = process.env.SITE_PIN ?? '';
if (!/^\d{4}$/.test(PIN)) {
  console.error('Set SITE_PIN to the 4-digit PIN.');
  process.exit(1);
}

// Tracked files that stay off the site: personal notes, client work, tests.
const HIDE = /^(\.claude\/(memory|context|files)\/|about-me|voice\.md|linkedin-data|docs\/experiments\/apify-lead|visuals\/revenue|architecture\/(Events|Lead_Gen|Loan|LOAN|test_show))|Dhyan Patel GitHub/;
const KINDS = [
  [/^researches\//, 'research'],
  [/^(visuals|architecture)\//, 'visuals'],
  [/^designs\//, 'designs'],
  [/^(docs|content|openwiki)\//, 'docs'],
  [/^n8n-workflows\//, 'workflows'],
  [/^(notebooks|playground)\//, 'notebooks'],
];
const BINARY = /\.(jpg|png|ttf|woff2?|mp3|mp4)$/;
const MAX_FILE = 24_000; // bundled per skill file; larger ones load from GitHub when opened
const MAX_SKILL = 140_000;

function skills() {
  // README headings are the skill groups
  const groups = {};
  let heading = '';
  for (const line of read('README.md').split('\n')) {
    heading = line.match(/^### (.+)/)?.[1].trim() ?? heading;
    const name = line.match(/^\| `([\w-]+)` \|/)?.[1];
    if (name && heading) groups[name] = heading;
  }
  const found = {};
  for (const p of files) {
    const m = p.match(/^\.(claude|agents)\/skills\/([^/]+)\/(.+)$/);
    if (m) ((found[m[2]] ??= {})[m[1]] ??= []).push(m[3]);
  }
  const out = [];
  for (const [name, roots] of Object.entries(found)) {
    const root = roots.claude ? 'claude' : 'agents';
    const list = roots[root];
    if (!list.includes('SKILL.md')) continue;
    const base = `.${root}/skills/${name}/`;
    const raw = read(base + 'SKILL.md');
    const { head, body, front } = split(raw);
    const text = {};
    let size = 0;
    for (const f of list) {
      const bytes = fs.existsSync(at(base + f)) ? fs.statSync(at(base + f)).size : Infinity;
      if (bytes < MAX_FILE && size < MAX_SKILL && !BINARY.test(f)) { text[f] = read(base + f); size += bytes; }
    }
    out.push({ kind: 'skills', name, desc: description(front), group: groups[name] ?? 'More skills', path: base + 'SKILL.md', files: list, body, head, t: text });
  }
  return out;
}

function documents() {
  const out = [];
  for (const path of files) {
    const kind = KINDS.find(([re]) => re.test(path))?.[1];
    if (!kind || HIDE.test(path) || /gitkeep|\.sh$|\.mp4$/.test(path)) continue;
    const file = path.split('/').pop();
    const ext = file.split('.').pop();
    const raw = read(path);
    const item = { kind, name: pretty(file), ext, path, files: [file], group: path.split('/').slice(0, 2).filter((x) => !x.includes('.')).join(' / ') };
    if (kind === 'designs') {
      const n = path.split('/')[1].replace('.md', '');
      item.name = n === 'DESIGN' ? 'House style' : n[0].toUpperCase() + n.slice(1);
      item.colors = [...new Set((raw.match(/#[0-9a-fA-F]{6}\b/g) ?? []).map((c) => c.toLowerCase()))].slice(0, 7);
    }
    try {
      (TYPES[ext] ?? TYPES.other)(item, raw);
    } catch (e) {
      throw new Error(`${path}: ${e.message}`); // better no build than a site with items missing
    }
    out.push(item);
  }
  return out;
}

const TYPES = {
  md(item, raw) {
    Object.assign(item, pick(split(raw), 'head', 'body'));
    const first = item.body.split('\n').find((l) => /^[A-Za-z>*]/.test(l) && l.length > 30) ?? '';
    item.desc = first.replace(/[>*_`[\]]/g, '').slice(0, 180);
    const long = first.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[>*_`[\]]/g, '').trim();
    if (long.length > item.desc.length) item.long = long.length < 700 ? long : long.slice(0, 700).replace(/[^.]*$/, '') || long.slice(0, 700);
  },
  excalidraw(item, raw) {
    const round = (n) => Math.round(n * 10) / 10;
    item.body = raw;
    item.el = JSON.parse(raw).elements.filter((e) => !e.isDeleted && !/image|freedraw|frame/.test(e.type)).map((e) => ({
      t: e.type, x: round(e.x), y: round(e.y), w: round(e.width), h: round(e.height),
      c: e.strokeColor, f: e.backgroundColor, fs: e.fillStyle, sw: e.strokeWidth, ss: e.strokeStyle, o: e.opacity ?? 100, a: e.angle || 0, rd: !!e.roundness,
      ...(e.points && { p: e.points.map((q) => q.map(round)), h0: e.startArrowhead, h1: e.endArrowhead === undefined && e.type === 'arrow' ? 'arrow' : e.endArrowhead }),
      ...(e.type === 'text' && { tx: e.text ?? e.originalText, z: e.fontSize, al: e.textAlign, lh: e.lineHeight || 1.25, ff: e.fontFamily }),
    }));
    item.desc = `Excalidraw diagram, ${item.el.length} shapes`;
  },
  ipynb(item, raw) {
    const cells = JSON.parse(raw).cells;
    item.raw = raw;
    item.body = cells.slice(0, 14).map((c) => { const s = [c.source].flat().join(''); return c.cell_type === 'code' ? fence('python', s) : s; }).join('\n\n').slice(0, 6000);
    item.desc = `Notebook, ${cells.length} cells`;
  },
  json(item, raw) {
    item.body = fence('json', raw);
    const flow = JSON.parse(raw);
    item.desc = flow.nodes ? `n8n workflow, ${flow.nodes.length} nodes` : 'JSON';
    if (item.kind !== 'workflows' || !flow.nodes) return;
    const index = {};
    item.nodes = flow.nodes.filter((n) => !/sticky/i.test(n.type)).map((n, i) => { index[n.name] = i; return [n.name, ...n.position, n.type.split('.').pop()]; });
    item.links = Object.entries(flow.connections ?? {}).flatMap(([a, o]) => Object.values(o).flat(2).filter(Boolean).map((c) => [index[a], index[c.node]])).filter((l) => l.every((x) => x != null));
  },
  svg(item, raw) { item.svg = raw; item.desc = 'SVG graphic'; },
  html(item, raw) { item.html = raw; item.body = fence('html', raw); item.desc = 'Interactive HTML page'; },
  other(item, raw) { item.body = fence('', raw); item.desc = `${item.ext.toUpperCase()} file`; },
};

function pick(o, ...keys) { return Object.fromEntries(keys.map((k) => [k, o[k]])); }
function fence(lang, s) { return `\`\`\`${lang}\n${s}\n\`\`\``; }
function pretty(s) { return s.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').replace(/\s+[0-9a-f]{32}$/, ''); }
function split(raw) {
  const m = raw.match(/^---\n([\s\S]*?)\n---\n/);
  return { front: m?.[1] ?? '', head: m?.[0] ?? '', body: raw.slice(m?.[0].length ?? 0) };
}
function description(front) {
  const d = front.match(/^description:[ \t]*([\s\S]*?)(?=\n[\w-]+:|$(?![\s\S]))/m)?.[1] ?? '';
  return d.replace(/^[>|][-+]?\s*/, '').replace(/\s+/g, ' ').trim().replace(/^(['"])([\s\S]*)\1$/, '$2').replace(/''/g, "'");
}

/** page.html is the shell and the app script. The app and its data are gzipped, then encrypted with a key made from the PIN. */
async function seal(data) {
  const page = read('site/src/page.html');
  const [shell, rest] = page.split('<!--GATE--><script>');
  const app = `window.DATA=${JSON.stringify(data)};\n${rest.slice(0, rest.lastIndexOf('</script>'))}`;
  const { subtle } = webcrypto;
  const salt = webcrypto.getRandomValues(new Uint8Array(16));
  const iv = webcrypto.getRandomValues(new Uint8Array(12));
  const iterations = 600_000;
  const key = await subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, await subtle.importKey('raw', new TextEncoder().encode(PIN), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
  const box = await subtle.encrypt({ name: 'AES-GCM', iv }, key, gzipSync(app, { level: 9 }));
  const b64 = (u) => Buffer.from(u).toString('base64');
  const html = `${shell}<script type="text/plain" id="box">${b64(salt)}.${iterations}.${b64(iv)}.${b64(box)}</script><script>${read('site/src/gate.js')}</script></body></html>\n`;
  fs.mkdirSync(at('site/public'), { recursive: true });
  fs.writeFileSync(at('site/public/index.html'), html);
  console.log(`${data.length} items, ${(html.length / 1e6).toFixed(2)} MB -> site/public/index.html`);
}

const files = git('ls-files', '-z').split('\0').filter(Boolean);
const items = [...skills(), ...documents()];
for (const item of items) item.when = git('log', '-1', '--format=%cI', '--', item.kind === 'skills' ? item.path.replace('SKILL.md', '') : item.path).trim();
await seal(items);
