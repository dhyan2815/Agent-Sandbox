'use client';
import Link, { useLinkStatus } from 'next/link';
import { useRouter } from 'next/navigation';
import { useDeferredValue, useEffect, useLayoutEffect, useRef, useState, ViewTransition } from 'react';
import type { Card } from '@/lib/items';
import { COLORS, KINDS, PALETTE, day, href } from '@/lib/shared';
import { view } from '@/lib/store';
import { EASE, calm, rise } from '@/lib/motion';
import Pit from './Pit';
import Art, { Mini, Swatches } from './Art';
import MermaidThumb from './MermaidThumb';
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

  // cards glide from where they were to where they are now; new ones rise in
  const wall = useRef<HTMLElement>(null);
  const was = useRef(new Map<string, [number, number]>());
  const layout = useRef('');
  useLayoutEffect(() => {
    const els = [...wall.current!.children] as HTMLElement[];
    const key = els.map((e) => e.dataset.id).join() + s.list;
    if (key === layout.current) return;
    const first = !layout.current;
    const swapped = !first && layout.current.endsWith(String(!s.list));
    layout.current = key;
    const old = was.current;
    was.current = new Map(els.map((e) => [e.dataset.id!, [e.offsetLeft, e.offsetTop]]));
    const seen = els.filter((e) => { const r = e.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; });
    if (first) {
      if (sessionStorage.unlocked) { delete sessionStorage.unlocked; rise(seen.slice(0, 40), 0, 46, 22); }
    } else if (swapped) rise(seen, s.list ? -10 : 0, s.list ? 0 : 14, 6);
    else if (!calm()) for (const e of seen) {
      const from = old.get(e.dataset.id!);
      const [x, y] = was.current.get(e.dataset.id!)!;
      if (!from) rise([e]);
      else if (from[0] !== x || from[1] !== y) e.animate([{ transform: `translate(${from[0] - x}px,${from[1] - y}px)` }, {}], { duration: 350, easing: EASE });
    }
  });

  const subs = useRef<HTMLDivElement>(null);
  useEffect(() => { if (s.kind === 'skills' && subs.current) rise([...subs.current.children].slice(0, 14), 0, -8, 18); }, [s.kind]);

  /** on hover, a drawing draws itself and the lines inside a card scroll past */
  const enter = (e: React.PointerEvent<HTMLElement>, d: Card) => {
    router.prefetch(href(d.path));
    const img = e.currentTarget.querySelector('img');
    if (img && d.thumb) img.src = d.thumb + '#go';
    const roll = e.currentTarget.querySelector<HTMLElement>('.roll');
    if (roll) {
      const y = Math.min(0, roll.parentElement!.clientHeight - roll.scrollHeight);
      roll.style.setProperty('--y', y + 'px');
      roll.style.setProperty('--d', Math.max(2.5, -y / 38) + 's');
    }
  };
  const leave = (e: React.PointerEvent<HTMLElement>, d: Card) => {
    const img = e.currentTarget.querySelector('img');
    if (img && d.thumb) img.src = d.thumb;
  };

  // the pane beside the list reads about the row you are on
  const [sel, setSel] = useState('');
  const hover = useRef(0);
  const read = (d: Card, wait: number) => { // waiting a moment, so crossing rows on the way to the pane changes nothing
    clearTimeout(hover.current);
    if (s.list) hover.current = window.setTimeout(() => setSel(d.path), wait);
  };
  const arrows = (e: React.KeyboardEvent<HTMLElement>) => {
    const step = s.list ? ({ ArrowDown: 'nextElementSibling', ArrowUp: 'previousElementSibling' } as const)[e.key as 'ArrowDown'] : undefined;
    if (!step) return;
    e.preventDefault();
    (e.currentTarget[step] as HTMLElement | null)?.focus();
  };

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

  const reading = s.list ? (shown.find((d) => d.path === sel) ?? shown[0]) : undefined;
  const news = !s.list && s.kind === 'all' && !q ? [...cards].sort(byDate).slice(0, 4) : null;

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
          <div ref={subs} className="chips sub">
            {groups.map((g, i) => chip(g, count((d) => d.group === g), s.group === g, () => set({ group: s.group === g ? '' : g }), PALETTE[i % PALETTE.length]))}
          </div>
        )}
      </header>
      {!shown.length && <p id="none">Nothing matches &quot;{s.q}&quot;.</p>}
      <div className={s.list ? 'split' : undefined}>
      <main ref={wall} className={s.list ? 'list' : 'wall'}>
        {news && (
          <div data-id="fresh" className="fresh">
            <h1>{cards.length} things you built, saved or figured out.</h1>
            <ul>{news.map((d) => <li key={d.id}><Link href={href(d.path)} prefetch={false}><span>{d.name}</span><span>{day(d.when)}</span></Link></li>)}</ul>
          </div>
        )}
        {shown.map((d) => (
          <ViewTransition key={d.id} name={`item-${d.id}`} share="sheet" default="none">
            <Link data-id={d.id} href={href(d.path)} prefetch={false} onPointerEnter={(e) => { enter(e, d); read(d, 110); }} onPointerLeave={(e) => { leave(e, d); clearTimeout(hover.current); }}
              onFocus={() => read(d, 0)} onKeyDown={arrows} aria-current={reading?.path === d.path || undefined} onPointerDown={() => router.prefetch(href(d.path))}
              className={d.lines?.length ? 'card roller' : 'card'} style={{ '--c': color(d), '--k': d.kind === 'notebooks' ? '#dff5ea' : '#17181a' } as React.CSSProperties}>
              {d.fresh && <span className="new">New</span>}
              {!s.list && d.thumb && <span className="pic"><img src={d.thumb} alt="" loading="lazy" decoding="async" /></span>}
              {!s.list && d.preview && <Mini src={d.preview} />}
              {!s.list && d.code && <span className="pic"><MermaidThumb code={d.code} /></span>}
              {!s.list && d.colors?.length ? <Swatches colors={d.colors} /> : null}
              {s.list && <i className="dot" />}
              <strong>{mark(d.name)}</strong>
              {!s.list && !d.preview && <span className="desc">{d.desc}</span>}
              {!s.list && d.lines?.length ? <span className={d.kind === 'notebooks' ? 'peek code' : 'peek'}><span className="roll">{d.lines.map((l, i) => <span key={i}>{l}</span>)}</span></span> : null}
              <small>{s.list ? day(d.when) : KINDS[d.kind]}</small>
              <Busy />
            </Link>
          </ViewTransition>
        ))}
      </main>
      {reading && (
        <aside className="read" style={{ '--c': color(reading) } as React.CSSProperties}>
          <div key={reading.id}>
            <div className="say">
              <h2>{reading.name}</h2>
              <p>{reading.long ?? reading.desc}</p>
              <dl>
                <dt>Type</dt><dd>{KINDS[reading.kind]}{reading.kind === 'skills' && `, ${reading.group}`}</dd>
                <dt>Files</dt><dd>{reading.files}</dd>
                <dt>Updated</dt><dd>{day(reading.when)}</dd>
              </dl>
              <Link className="tool" href={href(reading.path)}>Open</Link>
            </div>
            <div className="art"><Art d={reading} /></div>
          </div>
        </aside>
      )}
      </div>
      <Pit items={shown.map((d) => ({ path: d.path, name: d.name, files: d.files, color: color(d), ink: d.kind === 'notebooks' ? '#dff5ea' : '#17181a' }))} />
    </>
  );
}
