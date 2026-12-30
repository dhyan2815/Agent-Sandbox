'use client';
import Link, { useLinkStatus } from 'next/link';
import { useRouter } from 'next/navigation';
import { useDeferredValue, useEffect, useRef, useState } from 'react';
import type { Card } from '@/lib/items';
import { COLORS, KINDS, PALETTE, day, href, inkOn } from '@/lib/shared';
import { view } from '@/lib/store';
import ThemeButton from './ThemeButton';

const byName = (a: Card, b: Card) => a.name.localeCompare(b.name);
const byDate = (a: Card, b: Card) => b.when.localeCompare(a.when);

/** new things first, then the kinds taking turns */
function mix(list: Card[]) {
  const piles = Object.keys(KINDS).map((k) => list.filter((d) => d.kind === k && !d.fresh));
  const out = list.filter((d) => d.fresh);
  for (let i = 0; piles.some((p) => i < p.length); i++) for (const p of piles) if (p[i]) out.push(p[i]);
  return out;
}

function Busy() {
  const { pending } = useLinkStatus();
  return pending ? <i className="busy" aria-label="Opening" /> : null;
}

export default function Wall({ cards }: { cards: Card[] }) {
  const router = useRouter();
  const [s, setS] = useState(() => ({ ...view }));
  const set = (part: Partial<typeof view>) => setS((old) => Object.assign(view, old, part) && { ...view });
  const [full, setFull] = useState<string[] | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const q = useDeferredValue(s.q.trim().toLowerCase());

  const loadText = () => {
    if (!full) fetch('/search.json').then((r) => r.json()).then(setFull, () => {});
  };
  useEffect(() => {
    if (view.q) loadText();
    const key = (e: KeyboardEvent) => {
      if (e.key === '/' && document.activeElement !== input.current) { e.preventDefault(); input.current?.focus(); }
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, []);

  const count = (f: (d: Card) => boolean) => cards.filter(f).length;
  const groups = [...new Set(cards.filter((d) => d.kind === 'skills').map((d) => d.group))].sort((a, b) => count((d) => d.group === b) - count((d) => d.group === a));
  const color = (d: Card) => (d.kind === 'skills' ? PALETTE[groups.indexOf(d.group) % PALETTE.length] : COLORS[d.kind]);

  let shown = cards.filter((d) => (s.kind === 'all' || d.kind === s.kind) && (!s.group || d.group === s.group));
  if (q) {
    const rank = (d: Card) => {
      const n = d.name.toLowerCase();
      return n.startsWith(q) ? 0 : n.includes(q) ? 1 : `${d.desc} ${d.path}`.toLowerCase().includes(q) ? 2 : full?.[d.id].includes(q) ? 3 : 9;
    };
    shown = shown.map((d) => [rank(d), d] as const).filter(([r]) => r < 9).sort((a, b) => a[0] - b[0]).map(([, d]) => d);
  } else shown = s.sort === 'new' ? shown.sort(byDate) : s.sort === 'az' ? shown.sort(byName) : mix(shown);
  view.shown = shown.map((d) => d.path);

  const mark = (name: string) => {
    const i = q ? name.toLowerCase().indexOf(q) : -1;
    return i < 0 ? name : <>{name.slice(0, i)}<mark>{name.slice(i, i + q.length)}</mark>{name.slice(i + q.length)}</>;
  };
  const chip = (label: string, n: number, on: boolean, click: () => void, dot?: string) => (
    <button key={label} className="chip" aria-pressed={on} onClick={click}>
      {dot && <i style={{ background: dot }} />}{label}<small>{n}</small>
    </button>
  );

  return (
    <>
      <header className="top">
        <div className="r1">
          <b>Agent Sandbox <span>by Dhyan</span></b>
          <div className="sb">
            <input ref={input} type="search" aria-label="Search" placeholder="Search names and contents" autoComplete="off" value={s.q} onFocus={loadText}
              onChange={(e) => set({ q: e.target.value })}
              onKeyDown={(e) => e.key === 'Enter' && shown[0] && router.push(href(shown[0].path))} />
          </div>
          <select className="tool" aria-label="Sort" value={s.sort} onChange={(e) => set({ sort: e.target.value })}>
            <option value="mix">Mixed</option><option value="new">Newest</option><option value="az">A to Z</option>
          </select>
          <button className="tool" onClick={() => set({ list: !s.list })}>{s.list ? 'Wall' : 'List'}</button>
          <ThemeButton />
          <button className="tool" onClick={() => fetch('/api/login', { method: 'DELETE' }).then(() => location.assign('/login'))}>Lock</button>
        </div>
        <div className="chips">
          {chip('Everything', cards.length, s.kind === 'all', () => set({ kind: 'all', group: '' }))}
          {Object.entries(KINDS).map(([k, l]) => chip(l, count((d) => d.kind === k), s.kind === k, () => set({ kind: k, group: '' })))}
        </div>
        {s.kind === 'skills' && (
          <div className="chips sub">
            {groups.map((g, i) => chip(g, count((d) => d.group === g), s.group === g, () => set({ group: s.group === g ? '' : g }), PALETTE[i % PALETTE.length]))}
          </div>
        )}
      </header>
      {!shown.length && <p id="none">Nothing matches &quot;{s.q}&quot;.</p>}
      <main className={s.list ? 'list' : 'wall'}>
        {shown.map((d) => (
          <Link key={d.id} href={href(d.path)} prefetch={false} onPointerEnter={() => router.prefetch(href(d.path))} onPointerDown={() => router.prefetch(href(d.path))}
            className="card" style={{ '--c': color(d), '--k': d.kind === 'notebooks' ? '#dff5ea' : '#17181a' } as React.CSSProperties}>
            {d.fresh && <span className="new">New</span>}
            {!s.list && d.thumb && <span className="pic"><img src={d.thumb} alt="" loading="lazy" decoding="async" /></span>}
            {!s.list && d.colors?.length ? <span className="sw">{d.colors.map((c) => <i key={c} style={{ background: c, color: inkOn(c) }} />)}</span> : null}
            {s.list && <i className="dot" />}
            <strong>{mark(d.name)}</strong>
            {!s.list && <span className="desc">{d.desc}</span>}
            <small>{s.list ? day(d.when) : KINDS[d.kind]}</small>
            <Busy />
          </Link>
        ))}
      </main>
    </>
  );
}
