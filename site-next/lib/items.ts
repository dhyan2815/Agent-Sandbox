// Server only: reads the collected items and turns them into what each page needs.
import fs from 'node:fs';
import path from 'node:path';

export type Kind = 'skills' | 'research' | 'visuals' | 'designs' | 'docs' | 'workflows' | 'notebooks';
export type Item = {
  kind: Kind; name: string; desc: string; group: string; path: string; when: string;
  files: string[]; text: Record<string, string>; colors?: string[]; thumb?: string;
};
export type Card = {
  id: number; kind: Kind; name: string; desc: string; group: string; path: string; when: string;
  files: number; colors?: string[]; thumb?: string; fresh: boolean;
};

export const items: Item[] = JSON.parse(fs.readFileSync(path.join(process.cwd(), '.content/items.json'), 'utf8'));

const newest = Math.max(...items.map((d) => +new Date(d.when)));
export const cards: Card[] = items.map((d, id) => ({
  id, kind: d.kind, name: d.name, desc: d.desc.slice(0, 140), group: d.group, path: d.path, when: d.when,
  files: d.files.length, colors: d.colors, thumb: d.thumb, fresh: newest - +new Date(d.when) < 7 * 864e5,
}));

/** every file of every item has its own page */
const dirOf = (d: Item) => d.path.replace(/[^/]+$/, '');
export const pages = new Map<string, { id: number; file: string }>();
items.forEach((d, id) => {
  for (const file of d.files) pages.set(d.kind === 'skills' ? dirOf(d) + file : d.path, { id, file });
});
