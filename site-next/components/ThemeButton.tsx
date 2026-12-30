'use client';

export default function ThemeButton() {
  return (
    <button className="tool" onClick={() => { localStorage.theme = document.documentElement.classList.toggle('dark') ? 'dark' : 'light'; }}>
      Theme
    </button>
  );
}
