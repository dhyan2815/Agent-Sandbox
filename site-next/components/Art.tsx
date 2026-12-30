'use client';
import type { Card } from '@/lib/items';
import { inkOn } from '@/lib/shared';
import MermaidThumb from './MermaidThumb';

/** a whole page, shrunk; sealed off from this one */
export const Mini = ({ src }: { src: string }) => <span className="mini"><iframe src={src} sandbox="allow-scripts" loading="lazy" tabIndex={-1} aria-hidden="true" /></span>;

export const Swatches = ({ colors }: { colors: string[] }) => <span className="sw">{colors.map((c) => <i key={c} style={{ background: c, color: inkOn(c) }}><span>{c}</span></i>)}</span>;

/** a small screen in that design system's own colours */
function roles(colors: string[]) {
  const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const sat = (h: string) => Math.max(...rgb(h)) - Math.min(...rgb(h));
  const lum = (h: string) => { const [r, g, b] = rgb(h); return (0.3 * r + 0.59 * g + 0.11 * b) / 255; };
  const top = [...colors].sort((a, b) => sat(b) - sat(a))[0];
  const bg = colors.find((x) => sat(x) < 30) || colors[0];
  const accent = top !== bg && sat(top) > 40 ? top : colors.find((x) => Math.abs(lum(x) - lum(bg)) > 0.5) || inkOn(bg);
  return { background: bg, color: inkOn(bg), '--u2': accent, '--u3': inkOn(accent) } as React.CSSProperties;
}

/** the picture half of the reading pane */
export default function Art({ d }: { d: Card }) {
  if (d.colors?.length) return <><div className="ui" style={roles(d.colors)}><strong>{d.name}</strong><span>Design system</span><em>Button</em></div><Swatches colors={d.colors} /></>;
  if (d.preview) return <Mini src={d.preview} />;
  if (d.thumb) return <span className="pic"><img src={d.thumb + '#stage'} alt="" /></span>;
  if (d.code) return <span className="pic"><MermaidThumb key={d.id} code={d.code} /></span>;
  if (d.kind === 'notebooks') return <div className="peek code">{d.lines?.join('\n') || 'This notebook is empty'}</div>;
  return <ol>{d.lines?.map((l, i) => <li key={i}>{l}</li>)}</ol>;
}
