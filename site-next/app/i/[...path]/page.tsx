import fs from 'node:fs';
import path from 'node:path';
import hljs from 'highlight.js';
import { marked } from 'marked';
import sanitize from 'sanitize-html';
import { ViewTransition } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Actions from '@/components/Actions';
import Mermaid from '@/components/Mermaid';
import Stage from '@/components/Stage';
import StepNav from '@/components/StepNav';
import { items, pages, type Item } from '@/lib/items';
import { COLORS, KINDS, PALETTE, day, href, inkOn } from '@/lib/shared';

const RAW = 'https://raw.githubusercontent.com/dhyan2815/Agent-Sandbox/main/';
const CDN = 'https://cdn.jsdelivr.net/gh/dhyan2815/Agent-Sandbox@main/';
const EDIT = 'https://github.com/dhyan2815/Agent-Sandbox/edit/main/';
const HELP = fs.readFileSync(path.join(process.cwd(), 'lib/frame-help.txt'), 'utf8');
const LANG: Record<string, string> = { excalidraw: 'json', ipynb: 'json', svg: 'xml', html: 'xml', mjs: 'javascript', cjs: 'javascript', js: 'javascript', jsx: 'javascript', tsx: 'typescript', ts: 'typescript', py: 'python', md: 'markdown', sh: 'bash', yml: 'yaml', toml: 'ini' };
const enc = (p: string) => p.split('/').map(encodeURIComponent).join('/');

export const dynamicParams = false;
export function generateStaticParams() {
  return [...pages.keys()].map((p) => ({ path: p.split('/') }));
}

marked.use({
  renderer: {
    code({ text, lang }) {
      const l = lang && hljs.getLanguage(lang) ? lang : '';
      return `<pre><code class="hljs">${l ? hljs.highlight(text, { language: l }).value : escape(text)}</code></pre>`;
    },
  },
});
function escape(s: string) {
  return s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
}
function markdown(raw: string, from: string) {
  const html = marked.parse(raw.replace(/^---\n[\s\S]*?\n---\n/, ''), { async: false });
  const dir = from.replace(/[^/]+$/, '');
  const resolve = (u: string) => decodeURIComponent(new URL(u, 'http://x/' + enc(dir)).pathname.slice(1));
  return sanitize(html, {
    allowedTags: sanitize.defaults.allowedTags.concat(['img', 'details', 'summary', 'del', 'input']),
    allowedAttributes: { a: ['href', 'target', 'rel'], img: ['src', 'alt', 'width', 'height'], code: ['class'], span: ['class'], input: ['type', 'checked', 'disabled'], '*': ['align'] },
    transformTags: {
      a: (tag, a) => {
        const h = a.href ?? '';
        if (/^https?:/.test(h)) return { tagName: tag, attribs: { ...a, target: '_blank', rel: 'noreferrer' } };
        if (!h || h.startsWith('#') || h.startsWith('mailto:')) return { tagName: tag, attribs: a };
        const to = resolve(h); // a file that has its own page stays on the site
        return { tagName: tag, attribs: { href: pages.has(to) ? href(to) : EDIT.replace('/edit/', '/blob/') + enc(to) } };
      },
      img: (tag, a) => ({ tagName: tag, attribs: /^(https?|data):/.test(a.src ?? '') || !a.src ? a : { ...a, src: RAW + enc(resolve(a.src)) } }),
    },
  });
}

/** an HTML file runs in its own sealed frame; the helper fills in what sealing removes */
function srcdoc(html: string, file: string) {
  const near = /(?:src|href|data-composition-src)=["'](?!https?:|data:|blob:|#|\/\/|mailto:|javascript:)[^"']/i.test(html);
  const gsap = /\bgsap\b/.test(html) && !/<script[^>]+src=[^>]*gsap/i.test(html) ? '<script src="https://cdn.jsdelivr.net/npm/gsap@3.14.2/dist/gsap.min.js"></script>' : '';
  const add = (near ? `<base href="${CDN}${enc(file.replace(/[^/]+$/, ''))}">` : '') + `<script>(${HELP})()</script>` + gsap;
  const m = html.match(/^(?:\s|<!--[\s\S]*?-->|<!doctype[^>]*>|<(?:html|head)\b(?:"[^"]*"|'[^']*'|[^>"'])*>)*/i)![0];
  return (/<!doctype/i.test(m) ? '' : '<!doctype html>') + m + add + html.slice(m.length);
}

function body(d: Item, full: string, ext: string, text: string | undefined) {
  const name = full.split('/').pop()!;
  const url = RAW + enc(full);
  if (d.thumb && d.path === full) return <Stage src={d.thumb + '#stage'} alt={d.name} dark={d.kind === 'workflows'} />;
  if (/^(png|jpe?g|gif|webp|avif|ico|svg)$/i.test(ext)) return <Stage src={url} alt={name} />;
  if (/^(mp4|webm|mov)$/i.test(ext)) return <video controls src={url} />;
  if (/^(mp3|wav|ogg|m4a)$/i.test(ext)) return <audio controls src={url} />;
  if (text == null) return <p className="md"><a href={url} target="_blank" rel="noreferrer">{name}</a> is not bundled here. Open it on GitHub, or use Download.</p>;
  if (ext === 'mmd') return <Mermaid code={text.replace(/^```\w*\n|\n```\s*$/g, '')} />;
  if (ext === 'html') return <iframe title={d.name} sandbox="allow-scripts allow-forms allow-popups allow-downloads" srcDoc={srcdoc(text, full)} />;
  if (ext === 'ipynb') {
    const cells: { cell_type: string; source: string | string[] }[] = JSON.parse(text).cells;
    const md = cells.map((c) => { const s = [c.source].flat().join(''); return c.cell_type === 'code' ? '```python\n' + s + '\n```' : s; }).join('\n\n');
    return <div className="md" dangerouslySetInnerHTML={{ __html: markdown(md, full) }} />;
  }
  if (ext === 'md') return <div className="md" dangerouslySetInnerHTML={{ __html: markdown(text, full) }} />;
  return source(ext, text);
}

function source(ext: string, text: string) {
  const lang = LANG[ext] ?? ext;
  const code = text.length < 200_000 && hljs.getLanguage(lang) ? hljs.highlight(text, { language: lang }).value : escape(text);
  return <pre className="src"><code className="hljs" dangerouslySetInnerHTML={{ __html: code }} /></pre>;
}

export default async function ItemPage({ params }: { params: Promise<{ path: string[] }> }) {
  const at = (await params).path.map((p) => { try { return decodeURIComponent(p); } catch { return p; } }).join('/');
  const found = pages.get(at);
  if (!found) notFound();
  const d = items[found.id];
  const { file } = found;
  const ext = file.split('.').pop()!;
  const text = d.text[file];
  const dir = d.path.replace(/[^/]+$/, '');
  const groups = [...new Set(items.filter((x) => x.kind === 'skills').map((x) => x.group))];
  const color = d.kind === 'skills' ? PALETTE[groups.indexOf(d.group) % PALETTE.length] : COLORS[d.kind];
  const to = (f: string) => href(d.kind === 'skills' ? dir + f : d.path);
  const folders = Object.entries(Object.groupBy(d.files, (f) => (f.includes('/') ? f.split('/')[0] : '')));
  const list = (fs_: string[]) => fs_.map((f) => (
    <Link key={f} href={to(f)} prefetch={false} aria-current={f === file ? 'page' : undefined}>{f.includes('/') ? f.split('/').slice(1).join('/') : f}</Link>
  ));
  const styled = text != null && (ext === 'md' || ext === 'html' || ext === 'mmd' || ext === 'ipynb' || !!(d.thumb && d.path === at));

  return (
    <ViewTransition name={`item-${found.id}`} share="sheet" default="none">
    <div className="item">
      <aside style={{ '--c': color, '--k': d.kind === 'notebooks' ? '#dff5ea' : '#17181a' } as React.CSSProperties}>
        <Link href="/" className="back">← All</Link>
        <h1>{d.name}</h1>
        <p>{d.desc}</p>
        <small>{KINDS[d.kind]} · Updated {day(d.when)}</small>
        <Actions dir={dir} file={file} files={d.files} name={d.name} text={text} editUrl={EDIT + enc(at)} />
        {d.files.length > 1 && (
          <nav className="tree">
            {folders.map(([folder, fs_]) => folder === '' ? list(fs_!) : (
              <details key={folder} open={file.startsWith(folder + '/')}><summary>{folder} ({fs_!.length})</summary><div>{list(fs_!)}</div></details>
            ))}
          </nav>
        )}
      </aside>
      <main>
        <StepNav current={d.path} />
        {d.colors?.length && file === d.files[0] ? <div className="pal">{d.colors.map((c) => <span key={c} style={{ background: c, color: inkOn(c) }}>{c}</span>)}</div> : null}
        <div className="view">{body(d, at, ext, text)}</div>
        {styled && <details className="source"><summary>Source</summary>{source(ext, text)}</details>}
      </main>
    </div>
    </ViewTransition>
  );
}
