'use client';
import { useEffect, useRef } from 'react';

/** pan and zoom; writes the transform straight to the element, so dragging never re-renders */
export default function Stage({ src, alt, dark, children }: { src?: string; alt?: string; dark?: boolean; children?: React.ReactNode }) {
  const stage = useRef<HTMLDivElement>(null);
  const pan = useRef<HTMLDivElement>(null);
  const at = useRef({ k: 1, x: 0, y: 0, from: null as null | [number, number] });
  const draw = () => { const { k, x, y } = at.current; pan.current!.style.transform = `translate(${x}px,${y}px) scale(${k})`; };
  const zoom = (f: number, cx = stage.current!.clientWidth / 2, cy = stage.current!.clientHeight / 2, glide = true) => {
    pan.current!.style.transition = glide ? 'transform .45s var(--ease)' : 'none';
    const a = at.current;
    if (!f) Object.assign(a, { k: 1, x: 0, y: 0 });
    else {
      const k = Math.min(8, Math.max(0.5, a.k * f));
      Object.assign(a, { k, x: cx - ((cx - a.x) * k) / a.k, y: cy - ((cy - a.y) * k) / a.k });
    }
    draw();
  };
  useEffect(() => {
    const el = stage.current!;
    const wheel = (e: WheelEvent) => { // React's wheel listener is passive, so it can't stop the page scrolling
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoom(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top, false);
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, []);
  return (
    <div ref={stage} className={dark ? 'stage dk' : 'stage'}
      onPointerDown={(e) => { if ((e.target as Element).closest('button')) return; pan.current!.style.transition = 'none'; at.current.from = [e.clientX - at.current.x, e.clientY - at.current.y]; e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerMove={(e) => { const a = at.current; if (a.from) { a.x = e.clientX - a.from[0]; a.y = e.clientY - a.from[1]; draw(); } }}
      onPointerUp={() => (at.current.from = null)} onPointerCancel={() => (at.current.from = null)}>
      <div ref={pan} className="pz">{src ? <img src={src} alt={alt} draggable={false} /> : children}</div>
      <div className="zm"><button onClick={() => zoom(1.35)}>Zoom in</button><button onClick={() => zoom(0.74)}>Zoom out</button><button onClick={() => zoom(0)}>Fit</button></div>
    </div>
  );
}
