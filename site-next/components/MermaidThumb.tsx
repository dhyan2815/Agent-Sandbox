'use client';
import { useEffect, useRef } from 'react';
import { draw } from './Mermaid';

/** a Mermaid diagram on a card; the library is only fetched once one comes near the screen */
export default function MermaidThumb({ code }: { code: string }) {
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = box.current!;
    const near = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      near.disconnect();
      draw(code).then((svg) => (el.innerHTML = svg), () => (el.textContent = "This diagram can't be drawn"));
    }, { rootMargin: '200px' });
    near.observe(el);
    return () => near.disconnect();
  }, [code]);
  return <span ref={box} className="mm" />;
}
