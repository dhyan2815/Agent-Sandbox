'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { href } from '@/lib/shared';
import { view } from '@/lib/store';
import ThemeButton from './ThemeButton';

/** Prev and Next through whatever the wall was showing */
export default function StepNav({ current }: { current: string }) {
  const router = useRouter();
  const [[prev, next], set] = useState<(string | undefined)[]>([]);
  useEffect(() => {
    const i = view.shown.indexOf(current);
    const around = i < 0 ? [] : [view.shown[i - 1], view.shown[i + 1]];
    set(around);
    around.forEach((p) => p && router.prefetch(href(p)));
    const key = (e: KeyboardEvent) => {
      const to = e.key === 'ArrowLeft' ? around[0] : e.key === 'ArrowRight' ? around[1] : e.key === 'Escape' ? '' : undefined;
      if (to !== undefined) router.push(to ? href(to) : '/');
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [current, router]);
  return (
    <nav className="bar">
      {prev ? <Link className="tool" href={href(prev)}>Prev</Link> : null}
      {next ? <Link className="tool" href={href(next)}>Next</Link> : null}
      <span>{current}</span>
      <ThemeButton />
      <Link className="tool" href="/">Close</Link>
    </nav>
  );
}
