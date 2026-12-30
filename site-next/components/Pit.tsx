'use client';
// One pebble per item shown. Circles with positions corrected by hand (no library).
// It only runs while it is on screen and something moves or the pointer is in it.
import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { calm } from '@/lib/motion';
import { href } from '@/lib/shared';

type Item = { path: string; name: string; files: number; color: string; ink: string };
type Ball = { d: Item; r: number; to: number; x: number; y: number; px: number; py: number; vx: number; vy: number; a: number; look: [number, number]; blink: number; hit: number };
type Point = { x: number; y: number; t: number; vx: number; vy: number };
type Api = { sync: (items: Item[]) => void; pick: () => void; toss: () => void };

function start(F: HTMLElement, C: HTMLCanvasElement, tip: HTMLElement, open: (path: string) => void) {
  const X = C.getContext('2d')!, B = new Map<string, Ball>(), H = 1 / 240, R = Math.random, quiet = calm();
  let W = 0, Hh = 0, L: Ball[] = [], vis = false, raf = 0, still = 0, last = 0, acc = 0, nap = 0, hop = 0, dead = false;
  let P: Point | null = null, held: Ball | null = null, hot: Ball | null = null, going: Ball | null = null;
  let down: { b: Ball; x: number; y: number } | null = null;

  // bigger pebble = more files; all scaled so the pile takes about a third of the box, however many there are
  const base = (d: Item) => 15 + Math.min(15, Math.sqrt(d.files || 1) * 2.2);
  const radii = () => {
    if (!W) return;
    const a = L.reduce((s, b) => s + Math.PI * base(b.d) ** 2, 0), k = Math.min(2.1, Math.sqrt((W * Hh * (W < 600 ? 0.27 : 0.3)) / (a || 1)));
    for (const b of L) { b.to = base(b.d) * k; b.r ||= b.to; }
  };
  const size = () => {
    const w = F.clientWidth, h = F.clientHeight;
    if (!w || (w === W && h === Hh)) return;
    W = w; Hh = h;
    const k = Math.min(2, devicePixelRatio || 1);
    C.width = w * k; C.height = h * k;
    X.setTransform(k, 0, 0, k, 0, 0);
    radii();
  };

  function step() {
    for (const b of L) {
      b.r += (b.to - b.r) * 0.02; b.px = b.x; b.py = b.y;
      if (b === held) { b.x += (P!.x - b.x) * 0.12; b.y += (P!.y - b.y) * 0.12; continue; }
      b.vy += 1500 * H;
      const v = Math.hypot(b.vx, b.vy);
      if (v > 1900) { b.vx *= 1900 / v; b.vy *= 1900 / v; }
      b.x += b.vx * H; b.y += b.vy * H; b.hit = 0;
    }
    let big = 0;
    for (const b of L) if (b.r > big) big = b.r;
    L.sort((a, b) => a.x - b.x);
    for (let n = 0; n < 2; n++) {
      for (let i = 0; i < L.length; i++) {
        const a = L[i];
        for (let j = i + 1; j < L.length; j++) {
          const b = L[j], dx = b.x - a.x, m = a.r + b.r;
          if (dx > a.r + big + 4) break;
          if (dx > m || dx < -m) continue;
          const dy = b.y - a.y, q = dx * dx + dy * dy;
          if (q >= m * m || !q) continue;
          const D = Math.sqrt(q), wa = a === held ? 0 : b === held ? 1 : (b.r * b.r) / (a.r * a.r + b.r * b.r), k = (m - D) / D;
          a.x -= dx * k * wa; a.y -= dy * k * wa; b.x += dx * k * (1 - wa); b.y += dy * k * (1 - wa); a.hit = b.hit = 1;
        }
      }
      for (const b of L) {
        const j = Math.abs(b.vy) > 25 ? R() * 2 : 0;
        if (b.x < b.r) { b.x = b.r + j; b.hit = 1; } else if (b.x > W - b.r) { b.x = W - b.r - j; b.hit = 1; }
        if (b.y > Hh - b.r) { b.y = Hh - b.r; b.hit = 2; }
      }
    }
    let e = 0;
    for (const b of L) {
      const was = b.vy;
      b.vx = (b.x - b.px) / H; b.vy = (b.y - b.py) / H;
      if (b.hit === 2 && was > 220) b.vy = -was * 0.32;
      if (b.hit) { b.vx *= 0.985; if (Math.abs(b.vx) + Math.abs(b.vy) < 9) { b.vx *= 0.6; b.vy *= 0.6; } }
      e = Math.max(e, Math.abs(b.x - b.px) + Math.abs(b.y - b.py));
    }
    return e / H;
  }

  // pebbles sleep, and open their eyes when the pointer comes near
  function draw(dt = 0, t = 0) {
    X.clearRect(0, 0, W, Hh);
    let busy = false;
    for (const b of L) {
      const near = b === going || b === held || (P && Math.hypot(P.x - b.x, P.y - b.y) < 230), go = near ? 1 : 0;
      b.a = quiet ? +(b === hot) : b.a + (go - b.a) * Math.min(1, dt * (go ? 9 : 1.6));
      if (Math.abs(go - b.a) > 0.02) busy = true;
      X.beginPath(); X.arc(b.x, b.y, Math.max(0, b.r - 0.75), 0, 7); X.fillStyle = b.d.color; X.fill();
      X.lineWidth = b === hot ? 3 : 1; X.strokeStyle = b === hot ? '#2f6bff' : '#8885'; X.stroke();
      const ex = b.r * 0.33, ey = -b.r * 0.06, er = b.r * 0.2;
      let lx = 0, ly = 0;
      if (P && b.a > 0.05) { const dx = P.x - b.x, dy = P.y - b.y, D = Math.hypot(dx, dy) || 1, m = Math.min(1, D / b.r) * b.r * 0.13; lx = (dx / D) * m; ly = (dy / D) * m; }
      b.look[0] += (lx - b.look[0]) * 0.25; b.look[1] += (ly - b.look[1]) * 0.25;
      const o = b.a * (near && !quiet && t >= 0 && (t / 1000 + b.blink) % 5 < 0.12 ? 0.1 : 1);
      X.strokeStyle = X.fillStyle = b.d.ink; X.lineWidth = Math.max(1.2, b.r * 0.075); X.lineCap = 'round';
      for (const s of [-1, 1]) {
        const x = b.x + s * ex + b.look[0], y = b.y + ey + b.look[1];
        X.beginPath();
        if (o < 0.18) { X.arc(x, y - er * 0.35, er * 0.8, 0.35, Math.PI - 0.35); X.stroke(); } else { X.ellipse(x, y, er * 0.62, er * o, 0, 0, 7); X.fill(); }
      }
      if (b.a > 0.6) { X.beginPath(); X.arc(b.x + b.look[0] * 0.6, b.y + b.r * 0.2 + b.look[1] * 0.6, b.r * 0.16, 0.3, Math.PI - 0.3); X.stroke(); }
    }
    return busy;
  }

  const at = (x: number, y: number) => {
    let k: Ball | null = null, q = 1e9;
    for (const b of L) { const D = Math.hypot(b.x - x, b.y - y); if (D < b.r + 3 && D < q) { q = D; k = b; } }
    return k;
  };
  function label(b: Ball | null) {
    hot = b;
    C.style.cursor = held ? 'grabbing' : b ? 'pointer' : '';
    tip.classList.toggle('on', !!b);
    if (!b) return;
    tip.textContent = b.d.name;
    const w = tip.offsetWidth;
    tip.style.transform = `translate(${Math.max(8, Math.min(W - w - 8, b.x - w / 2))}px,${Math.max(8, b.y - b.r - 42)}px)`;
  }
  function loop(t: number) {
    raf = 0;
    if (!vis || dead) return;
    const dt = Math.min(0.033, (t - last) / 1000 || 0.016);
    last = t; acc += dt;
    let e = 0;
    while (acc >= H) { acc -= H; e = Math.max(e, step()); }
    if (P || going) label(going || held || at(P!.x, P!.y));
    const busy = draw(dt, t);
    still = e < 14 && !busy && !going && !held ? still + 1 : 0;
    if (still < 30) raf = requestAnimationFrame(loop);
    else { draw(0, -1); if (P) nap = window.setTimeout(() => { kick(); still = 20; }, 1300); }
  }
  function kick() {
    clearTimeout(nap);
    still = 0;
    if (quiet) { if (vis) draw(); return; }
    if (!raf && vis && !dead) { last = performance.now(); acc = 0; raf = requestAnimationFrame(loop); }
  }
  const settle = () => { if (quiet && vis) { for (let i = 0; i < 1400; i++) step(); draw(); } };

  const pt = (e: PointerEvent): Point => { const q = C.getBoundingClientRect(); return { x: e.clientX - q.left, y: e.clientY - q.top, t: e.timeStamp, vx: 0, vy: 0 }; };
  const leave = () => { P = null; label(null); kick(); };
  C.onpointermove = (e) => {
    const n = pt(e), o = P || n, dt = Math.max(4, n.t - o.t) / 1000;
    n.vx = (n.x - o.x) / dt; n.vy = (n.y - o.y) / dt; P = n;
    if (quiet) { label(at(n.x, n.y)); draw(); return; }
    if (!held && Math.hypot(n.vx, n.vy) > 450)
      for (const b of L) {
        const D = Math.hypot(b.x - n.x, b.y - n.y);
        if (D < b.r + 46) { const k = 0.3 * (1 - D / (b.r + 46)); b.vx += Math.max(-1500, Math.min(1500, n.vx)) * k; b.vy += Math.max(-1500, Math.min(1500, n.vy)) * k; }
      }
    kick();
  };
  C.onpointerdown = (e) => {
    if (e.button) return;
    P = pt(e);
    const b = at(P.x, P.y);
    if (!b) return kick();
    down = { b, x: P.x, y: P.y };
    if (!quiet) { held = b; C.setPointerCapture(e.pointerId); }
    kick();
  };
  C.onpointerup = C.onpointercancel = (e) => {
    const g = down, h = held;
    down = held = null;
    if (h) { h.vx *= 0.6; h.vy *= 0.6; }
    if (g && e.type === 'pointerup') {
      const p = pt(e);
      if (Math.hypot(p.x - g.x, p.y - g.y) < 7) { if (h) h.vx = h.vy = 0; leave(); return open(g.b.d.path); }
    }
    if (e.pointerType !== 'mouse') leave();
    kick();
  };
  C.onpointerleave = () => { if (!held) leave(); };
  const seen = new IntersectionObserver(([e]) => { const first = !vis && e.isIntersecting; vis = e.isIntersecting; if (first) { settle(); kick(); } }, { threshold: 0.15 });
  seen.observe(F);
  const sized = new ResizeObserver(() => { size(); kick(); });
  sized.observe(F);

  return {
    sync(items: Item[]) {
      L = items.map((d) => {
        let b = B.get(d.path);
        if (!b) B.set(d.path, (b = { d, r: 0, to: 0, x: -1, y: 0, px: 0, py: 0, vx: 0, vy: 0, a: 0, look: [0, 0], blink: R() * 5, hit: 0 }));
        b.d = d;
        return b;
      });
      const on = new Set(L);
      for (const [k, b] of B) if (!on.has(b)) B.delete(k);
      size(); radii();
      for (const b of L) if (b.x < 0) { b.x = b.r + R() * Math.max(1, W - 2 * b.r); b.y = -b.r - R() * (200 + L.length * 4); }
      settle(); kick();
    },
    // "wake one": it hops out of the pile, then opens
    pick() {
      if (going) return;
      const b = L[(R() * L.length) | 0];
      if (!b) return;
      if (quiet) return open(b.d.path);
      going = b; b.vy = -820; b.vx = (W / 2 - b.x) * 0.6; kick();
      hop = window.setTimeout(() => { going = null; label(null); open(b.d.path); }, 620);
    },
    toss() {
      for (const b of L) { b.vx += (R() - 0.5) * 1300; b.vy -= 500 + R() * 800; }
      kick();
    },
    stop() {
      dead = true;
      cancelAnimationFrame(raf); clearTimeout(nap); clearTimeout(hop);
      seen.disconnect(); sized.disconnect();
    },
  };
}

export default function Pit({ items }: { items: Item[] }) {
  const router = useRouter();
  const box = useRef<HTMLElement>(null), canvas = useRef<HTMLCanvasElement>(null), tip = useRef<HTMLDivElement>(null);
  const api = useRef<Api | null>(null);
  const key = items.map((d) => d.path).join();
  useEffect(() => {
    const pit = start(box.current!, canvas.current!, tip.current!, (p) => router.push(href(p)));
    api.current = pit;
    return pit.stop;
  }, [router]);
  useEffect(() => api.current!.sync(items), [key, router]);
  return (
    <footer ref={box} className="pit" hidden={!items.length}>
      <h2>Ideas sleep until someone picks them up.</h2>
      <p>One pebble for each of the {items.length} thing{items.length === 1 ? '' : 's'} above. Stir them, throw them, or click one to open it.</p>
      <nav>
        <button className="tool" onClick={() => api.current?.pick()}>Wake one for me</button>
        <button className="tool" onClick={() => api.current?.toss()}>Toss them</button>
        <button className="tool" onClick={() => scrollTo({ top: 0, behavior: calm() ? 'instant' : 'smooth' })}>Back to top</button>
      </nav>
      <canvas ref={canvas} aria-hidden="true" />
      <div ref={tip} className="tip" aria-hidden="true" />
    </footer>
  );
}
