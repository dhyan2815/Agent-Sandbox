#!/usr/bin/env node
// Build one self-contained HTML page from a mockup folder. No dependencies.
//   node build.mjs <src-dir>/mock.json
// mock.json: { title, root, out, styles[], scripts[], data{}, fonts[] }
//   root, out        relative to mock.json. Never reuse an `out` name: the companion shows the newest file.
//   styles, scripts  relative to mock.json, added after the shell in this order
//   data             { NAME: "path/in/root" } → window.NAME. A .json file as is; a .ts/.js/.mjs file by its exports,
//                    so colours and text come from the app instead of being retyped.
//   fonts            [{ family, weight, file }], file relative to root
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const cfgFile = resolve(process.argv[2] ?? 'mock.json');
const cfg = JSON.parse(readFileSync(cfgFile, 'utf8'));
const here = dirname(cfgFile);
const root = resolve(here, cfg.root ?? '.');
const assets = resolve(dirname(fileURLToPath(import.meta.url)), '../assets');
const text = (...p) => readFileSync(resolve(...p), 'utf8');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
// Inside <script>, a literal "</script" or "<!--" would end or change the block.
const json = (v) => JSON.stringify(v).replace(/</g, '\\u003c');
const code = (s) => s.replace(/<\/(script)/gi, '<\\/$1');

const data = {};
for (const [name, file] of Object.entries(cfg.data ?? {})) {
  const path = resolve(root, file);
  data[name] = file.endsWith('.json') ? JSON.parse(text(path)) : { ...(await import(pathToFileURL(path).href)) };
}
const TYPE = { ttf: 'truetype', otf: 'opentype', woff: 'woff', woff2: 'woff2' };
const fonts = (cfg.fonts ?? []).map(({ family, weight = 400, file }) => {
  const ext = file.split('.').pop();
  return `@font-face{font-family:"${family}";font-weight:${weight};src:url(data:font/${ext};base64,${readFileSync(resolve(root, file)).toString('base64')}) format("${TYPE[ext]}")}`;
});

const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(cfg.title)}</title>
<style>${[...fonts, text(assets, 'shell.css'), ...(cfg.styles ?? []).map((f) => text(here, f))].join('\n')}</style></head>
<body><div id="shell"></div>
<script>${Object.entries(data).map(([k, v]) => `window.${k}=${json(v)};`).join('\n')}</script>
<script>${code(text(assets, 'shell.js'))}</script>
${(cfg.scripts ?? []).map((f) => `<script>${code(text(here, f))}</script>`).join('\n')}
<script>Mock.start(${json(cfg.title)})</script>
</body></html>`;
const out = resolve(here, cfg.out);
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, html);
console.log(`${out} (${(html.length / 1e6).toFixed(1)} MB)`);
