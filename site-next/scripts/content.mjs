// Collects the site's items from the repo's tracked files. Writes .content/items.json and public/thumbs/*.svg.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { graph, sketch } from './draw.mjs';
import { srcdoc } from '../lib/srcdoc.mjs';

const ROOT = new URL('../../', import.meta.url);
const OUT = new URL('../', import.meta.url);
const at = (p) => new URL(p.split('/').map(encodeURIComponent).join('/'), ROOT);
const read = (p) => fs.readFileSync(at(p), 'utf8').replace(/\r/g, '').replace(/^\uFEFF/, '');
const git = (...args) => execFileSync('git', args, { cwd: ROOT, maxBuffer: 1e8 }).toString();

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
const BINARY = /\.(jpe?g|png|gif|webp|avif|ico|ttf|otf|woff2?|mp3|mp4|webm|mov|wav|ogg|m4a|zip|gz|pdf|pptx|docx|xlsx|wasm|bin|onnx|glb|pyc)$/i;
const MAX_FILE = 24_000; // bundled per skill file; larger ones load from GitHub when opened
const MAX_SKILL = 140_000;

const files = git('ls-files', '-z').split('\0').filter(Boolean);

function split(raw) {
  const m = raw.match(/^---\n([\s\S]*?)\n---\n/);
  return { front: m?.[1] ?? '', body: raw.slice(m?.[0].length ?? 0) };
}
function description(front) {
  const d = front.match(/^description:[ \t]*([\s\S]*?)(?=\n[\w-]+:|$(?![\s\S]))/m)?.[1] ?? '';
  return d.replace(/^[>|][-+]?\s*/, '').replace(/\s+/g, ' ').trim().replace(/^(['"])([\s\S]*)\1$/, '$2').replace(/''/g, "'");
}
const pretty = (s) => s.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').replace(/\s+[0-9a-f]{32}$/, '');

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
    const text = {};
    let size = 0;
    for (const f of list) {
      const bytes = fs.existsSync(at(base + f)) ? fs.statSync(at(base + f)).size : Infinity;
      if (bytes < MAX_FILE && size < MAX_SKILL && !BINARY.test(f)) { text[f] = read(base + f); size += bytes; }
    }
    text['SKILL.md'] ??= read(base + 'SKILL.md');
    out.push({ kind: 'skills', name, desc: description(split(text['SKILL.md']).front), group: groups[name] ?? 'More skills', path: base + 'SKILL.md', files: list, text });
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
    const raw = BINARY.test(file) ? null : read(path);
    const item = { kind, name: pretty(file), desc: `${ext.toUpperCase()} file`, path, files: [file], group: path.split('/').slice(0, 2).filter((x) => !x.includes('.')).join(' / '), text: raw == null ? {} : { [file]: raw } };
    if (kind === 'designs') {
      const n = path.split('/')[1].replace('.md', '');
      item.name = n === 'DESIGN' ? 'House style' : n[0].toUpperCase() + n.slice(1);
      item.colors = [...new Set(((raw ?? '').match(/#[0-9a-fA-F]{6}\b/g) ?? []).map((c) => c.toLowerCase()))].slice(0, 7);
    }
    try {
      if (raw != null) describe(item, ext, raw);
    } catch (e) {
      throw new Error(`${path}: ${e.message}`); // better no build than a site with items missing
    }
    out.push(item);
  }
  return out;
}

function describe(item, ext, raw) {
  if (ext === 'md') {
    const first = split(raw).body.split('\n').find((l) => /^[A-Za-z>*]/.test(l) && l.length > 30) ?? '';
    item.desc = first.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[>*_`[\]]/g, '').slice(0, 180);
  } else if (ext === 'excalidraw') {
    const round = (n) => Math.round(n * 10) / 10;
    item.el = JSON.parse(raw).elements.filter((e) => !e.isDeleted && !/image|freedraw|frame/.test(e.type)).map((e) => ({
      t: e.type, x: round(e.x), y: round(e.y), w: round(e.width), h: round(e.height),
      c: e.strokeColor, f: e.backgroundColor, fs: e.fillStyle, sw: e.strokeWidth, ss: e.strokeStyle, o: e.opacity ?? 100, a: e.angle || 0, rd: !!e.roundness,
      ...(e.points && { p: e.points.map((q) => q.map(round)), h0: e.startArrowhead, h1: e.endArrowhead === undefined && e.type === 'arrow' ? 'arrow' : e.endArrowhead }),
      ...(e.type === 'text' && { tx: e.text ?? e.originalText, z: e.fontSize, al: e.textAlign, lh: e.lineHeight || 1.25, ff: e.fontFamily }),
    }));
    item.desc = `Excalidraw diagram, ${item.el.length} shapes`;
  } else if (ext === 'ipynb') {
    item.desc = `Notebook, ${JSON.parse(raw).cells.length} cells`;
  } else if (ext === 'json') {
    const flow = JSON.parse(raw);
    item.desc = flow.nodes ? `n8n workflow, ${flow.nodes.length} nodes` : 'JSON';
    if (item.kind !== 'workflows' || !flow.nodes) return;
    const index = {};
    item.nodes = flow.nodes.filter((n) => !/sticky/i.test(n.type)).map((n, i) => { index[n.name] = i; return [n.name, ...n.position, n.type.split('.').pop()]; });
    item.links = Object.entries(flow.connections ?? {}).flatMap(([a, o]) => Object.values(o).flat(2).filter(Boolean).map((c) => [index[a], index[c.node]])).filter((l) => l.every((x) => x != null));
  } else if (ext === 'svg') item.desc = 'SVG graphic';
  else if (ext === 'html') item.desc = 'Interactive HTML page';
}

const items = [...skills(), ...documents()];
const thumbs = new URL('public/thumbs/', OUT);
fs.rmSync(thumbs, { recursive: true, force: true });
fs.mkdirSync(thumbs, { recursive: true });
const previews = new URL('public/previews/', OUT);
fs.rmSync(previews, { recursive: true, force: true });
fs.mkdirSync(previews, { recursive: true });
items.forEach((item, i) => {
  // cards of HTML pages show the page itself
  const page = item.kind !== 'skills' && item.path.endsWith('.html') ? Object.values(item.text)[0] : null;
  if (page) { fs.writeFileSync(new URL(`${i}.html`, previews), srcdoc(page, item.path)); item.preview = `/previews/${i}.html`; }
  item.when = git('log', '-1', '--format=%cI', '--', item.kind === 'skills' ? item.path.replace('SKILL.md', '') : item.path).trim();
  const svg = item.path.endsWith('.svg') ? Object.values(item.text)[0] : item.nodes?.length ? graph(item) : item.el?.length ? sketch(item) : '';
  if (svg) { fs.writeFileSync(new URL(`${i}.svg`, thumbs), svg); item.thumb = `/thumbs/${i}.svg`; }
  delete item.el; delete item.nodes; delete item.links; delete item.ar;
});
fs.mkdirSync(new URL('.content/', OUT), { recursive: true });
fs.writeFileSync(new URL('.content/items.json', OUT), JSON.stringify(items));
console.log(`${items.length} items`);
