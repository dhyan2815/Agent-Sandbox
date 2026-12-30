'use client';
import { calm } from '@/lib/motion';

const COLORS = ['#1e3a5f', '#1f4e5a', '#2b3440', '#3a414b', '#24496e', '#1b4d46', '#33415c', '#4a5562', '#8a6a2f'];

/* hover: the tile rings like a Chladni plate. Sand shakes off the moving parts and settles on the still lines, a different figure per tile */
function ring(t: HTMLElement, i: number) {
  const n = 1 + (i % 4), m = n + 1 + ((i * 7) % 3);
  const f = (x: number, y: number) => Math.cos(n * Math.PI * x) * Math.cos(m * Math.PI * y) - Math.cos(m * Math.PI * x) * Math.cos(n * Math.PI * y);
  t.querySelector('canvas')?.remove();
  const c = document.createElement('canvas');
  const d = devicePixelRatio || 1, W = (c.width = t.clientWidth * d), H = (c.height = t.clientHeight * d), X = c.getContext('2d')!;
  const sand = Array.from({ length: 1100 }, () => [Math.random(), Math.random()]);
  t.append(c);
  X.fillStyle = '#f3e3c3';
  const shake = (a: number) => sand.forEach((p) => {
    const k = Math.abs(f(p[0], p[1])) * a;
    for (let j = 0; j < 2; j++) p[j] = Math.min(1, Math.max(0, p[j] + (Math.random() - 0.5) * k));
  });
  const draw = () => { X.clearRect(0, 0, W, H); sand.forEach((p) => X.fillRect(p[0] * W, p[1] * H, 1.6 * d, 1.6 * d)); };
  if (calm()) { for (let s = 0; s < 120; s++) shake(0.07); return draw(); }
  let s = 0;
  const loop = () => { if (!c.isConnected || c.style.opacity) return; shake(0.12 * (1 - s / 230)); draw(); if (++s < 220) requestAnimationFrame(loop); };
  loop();
  // the neighbours hum, weaker and later the further they are
  for (const o of t.parentElement!.children as HTMLCollectionOf<HTMLElement>) {
    const r = Math.hypot(o.offsetLeft - t.offsetLeft, o.offsetTop - t.offsetTop) / t.offsetWidth;
    if (o !== t && r < 2.3) o.animate({ translate: ['0', `0 ${-5 / r}px`, `0 ${3 / r}px`, `0 ${-1.5 / r}px`, '0'] }, { duration: 520, delay: r * 90, easing: 'ease-out' });
  }
}
function still(t: HTMLElement) {
  const c = t.querySelector('canvas');
  if (!c) return;
  c.style.opacity = '0';
  setTimeout(() => c.remove(), 600);
}

export default function Tiles() {
  return (
    <div className="bk" aria-hidden="true">
      {Array.from({ length: 40 }, (_, i) => {
        const x = (i % 8) - 3.5, y = Math.floor(i / 8) - 2, order = (i * 17) % 40;
        const style = { '--c': COLORS[(i * 7) % 9], '--n': order, '--fx': `${x * 60}vw`, '--fy': `${(y || 0.4) * 70}vh`, '--fr': `${x * 9}deg`, animationDelay: `${order * -1.37}s` };
        return <i key={i} style={style as React.CSSProperties} onPointerEnter={(e) => ring(e.currentTarget, i)} onPointerLeave={(e) => still(e.currentTarget)} />;
      })}
    </div>
  );
}
