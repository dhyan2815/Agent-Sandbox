'use client';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

// an idea in the sand: asleep while the page is locked or out of sight, awake when you are here
const icon = (up: boolean) => {
  const eyes = up
    ? "<ellipse cx='24' cy='27' rx='4.2' ry='5.8'/><ellipse cx='40' cy='27' rx='4.2' ry='5.8'/>"
    : "<path d='M18.5 29q5 5 10 0M35.5 29q5 5 10 0' fill='none' stroke='#17181a' stroke-width='3.6' stroke-linecap='round'/>";
  return 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><clipPath id='c'><rect width='64' height='64' rx='15'/></clipPath><g clip-path='url(#c)'><rect width='64' height='64' fill='#2b2550'/><g transform='translate(0 ${up ? 0 : 7})'><circle cx='32' cy='30' r='21' fill='#ffd84d'/>${eyes}</g><path d='M0 45C12 37 24 50 38 45S56 39 64 43V64H0Z' fill='#f3e3c3'/><path d='M0 55C16 49 30 60 46 54S60 52 64 53V64H0Z' fill='#dcc190'/></g></svg>`);
};

export default function TabIcon() {
  const path = usePathname();
  useEffect(() => {
    const face = () => document.querySelectorAll<HTMLLinkElement>('link[rel=icon]').forEach((l) => (l.href = icon(path !== '/login' && !document.hidden)));
    face();
    document.addEventListener('visibilitychange', face);
    return () => document.removeEventListener('visibilitychange', face);
  }, [path]);
  return null;
}
