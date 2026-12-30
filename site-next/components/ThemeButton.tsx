'use client';
import { calm } from '@/lib/motion';

export default function ThemeButton() {
  return (
    <button className="tool" onClick={() => {
      const go = () => { localStorage.theme = document.documentElement.classList.toggle('dark') ? 'dark' : 'light'; };
      if (calm() || !document.startViewTransition) go();
      else document.startViewTransition(go); // crossfade
    }}>
      Theme
    </button>
  );
}
