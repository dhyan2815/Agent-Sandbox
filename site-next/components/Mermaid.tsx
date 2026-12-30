'use client';
import { useEffect, useState } from 'react';
import Stage from './Stage';

const done = new Map<string, Promise<string>>();
let n = 0;
/** draws once per diagram; cards, the reading pane and the item page share the result */
export function draw(code: string) {
  let svg = done.get(code);
  if (!svg) {
    svg = import('mermaid').then(async ({ default: m }) => {
      m.initialize({ startOnLoad: false, suppressErrorRendering: true, theme: 'neutral' });
      return (await m.render('mm' + n++, code)).svg;
    });
    done.set(code, svg);
  }
  return svg;
}

export default function Mermaid({ code }: { code: string }) {
  const [out, set] = useState<{ svg?: string; error?: string }>({});
  useEffect(() => { draw(code).then((svg) => set({ svg }), (e: Error) => set({ error: e.message })); }, [code]);
  if (out.error) return <p className="md">This diagram can&apos;t be drawn: {out.error}</p>;
  return <Stage><div className="mm" dangerouslySetInnerHTML={{ __html: out.svg ?? '' }} /></Stage>;
}
