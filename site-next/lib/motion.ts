// The few scripted animations; everything else is CSS. Only opacity and translate, so nothing is re-laid out.
export const EASE = 'cubic-bezier(.22,1,.36,1)';
export const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
export function rise(els: Element[], x = 0, y = 10, gap = 0) {
  if (calm()) return;
  els.forEach((e, i) => e.animate([{ opacity: 0, translate: `${x}px ${y}px` }, {}], { duration: 200, delay: i * gap, easing: EASE, fill: 'backwards' }));
}
