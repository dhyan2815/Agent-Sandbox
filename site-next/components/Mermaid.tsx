'use client';
import { useEffect, useId, useState } from 'react';
import Stage from './Stage';

export default function Mermaid({ code }: { code: string }) {
  const id = 'm' + useId().replace(/\W/g, '');
  const [out, set] = useState<{ svg?: string; error?: string }>({});
  useEffect(() => {
    import('mermaid')
      .then(async ({ default: m }) => {
        m.initialize({ startOnLoad: false, suppressErrorRendering: true, theme: 'neutral' });
        set(await m.render(id, code));
      })
      .catch((e: Error) => set({ error: e.message }));
  }, [code, id]);
  if (out.error) return <p className="md">This diagram can&apos;t be drawn: {out.error}</p>;
  return <Stage><div className="mm" dangerouslySetInnerHTML={{ __html: out.svg ?? '' }} /></Stage>;
}
