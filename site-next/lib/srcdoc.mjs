// An HTML file runs in its own sealed frame; the helper fills in what sealing removes. Used by item pages and card previews.
import fs from 'node:fs';
import path from 'node:path';

const CDN = 'https://cdn.jsdelivr.net/gh/dhyan2815/Agent-Sandbox@main/';
const HELP = fs.readFileSync(path.join(process.cwd(), 'lib/frame-help.txt'), 'utf8');

export function srcdoc(html, file) {
  const near = /(?:src|href|data-composition-src)=["'](?!https?:|data:|blob:|#|\/\/|mailto:|javascript:)[^"']/i.test(html);
  const gsap = /\bgsap\b/.test(html) && !/<script[^>]+src=[^>]*gsap/i.test(html) ? '<script src="https://cdn.jsdelivr.net/npm/gsap@3.14.2/dist/gsap.min.js"></script>' : '';
  const dir = file.replace(/[^/]+$/, '').split('/').map(encodeURIComponent).join('/');
  const add = (near ? `<base href="${CDN}${dir}">` : '') + `<script>(${HELP})()</script>` + gsap;
  const m = html.match(/^(?:\s|<!--[\s\S]*?-->|<!doctype[^>]*>|<(?:html|head)\b(?:"[^"]*"|'[^']*'|[^>"'])*>)*/i)[0];
  return (/<!doctype/i.test(m) ? '' : '<!doctype html>') + m + add + html.slice(m.length);
}
