// Server only: reads the collected items and turns them into what each page needs.
import fs from 'node:fs';
import path from 'node:path';

export type Kind = 'skills' | 'research' | 'visuals' | 'designs' | 'docs' | 'workflows' | 'notebooks';
export type Item = {
  kind: Kind; name: string; desc: string; group: string; path: string; when: string;
  files: string[]; text: Record<string, string>; colors?: string[]; thumb?: string; preview?: string;
};
export type Card = {
  id: number; kind: Kind; name: string; desc: string; group: string; path: string; when: string;
  files: number; colors?: string[]; thumb?: string; fresh: boolean; lines?: string[];
  preview?: string; code?: string; long?: string;
};

export const items: Item[] = JSON.parse(fs.readFileSync(path.join(process.cwd(), '.content/items.json'), 'utf8'));

const strip = (s: string) => s.replace(/```[\s\S]*?```/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*_`#>]/g, '').trim().slice(0, 70);
/** what rolls past inside a card on hover: the headings, or the first lines */
function lines(d: Item) {
  if (d.thumb || d.colors?.length || d.preview || d.path.endsWith('.mmd')) return undefined;
  let body = d.text[d.path.split('/').pop()!] ?? '';
  body = body.replace(/^---\n[\s\S]*?\n---\n/, '');
  if (d.kind === 'notebooks') {
    if (d.path.endsWith('.ipynb')) body = (JSON.parse(body || '{"cells":[]}').cells as { source: string | string[] }[]).map((c) => [c.source].flat().join('')).join('\n');
    return body.split('\n').filter((x) => x.trim()).slice(0, 18).map((x) => x.slice(0, 70));
  }
  const heads = [...body.replace(/```[\s\S]*?```/g, '').matchAll(/^#{2,3} (.+)/gm)].map((m) => strip(m[1]));
  return (heads.length > 2 ? heads : body.replace(/```[\s\S]*?```/g, '').split('\n').map(strip).filter((x) => x.length > 12)).slice(0, 14);
}

const newest = Math.max(...items.map((d) => +new Date(d.when)));
export const cards: Card[] = items.map((d, id) => ({
  id, kind: d.kind, name: d.name, desc: d.desc.slice(0, 140), group: d.group, path: d.path, when: d.when,
  files: d.files.length, colors: d.colors, thumb: d.thumb, fresh: newest - +new Date(d.when) < 7 * 864e5, lines: lines(d), preview: d.preview,
  code: d.path.endsWith('.mmd') ? d.text[d.files[0]]?.replace(/^```\w*\n|\n```\s*$/g, '') : undefined,
  long: d.desc.length > 140 ? d.desc.slice(0, 600) : undefined,
}));

/** every file of every item has its own page */
const dirOf = (d: Item) => d.path.replace(/[^/]+$/, '');
export const pages = new Map<string, { id: number; file: string }>();
items.forEach((d, id) => {
  for (const file of d.files) pages.set(d.kind === 'skills' ? dirOf(d) + file : d.path, { id, file });
});
