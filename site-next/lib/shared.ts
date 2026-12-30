export const KINDS = { skills: 'Skills', research: 'Research', visuals: 'Visuals', designs: 'Design systems', docs: 'Docs and content', workflows: 'Workflows', notebooks: 'Notebooks' } as const;
export const PALETTE = ['#bfe3ff', '#c9f0c4', '#ffc9dc', '#d5dade', '#ddd0ff', '#f3e3c3', '#a9ece0'];
export const COLORS: Record<string, string> = { research: '#ffd84d', docs: '#e4e4e8', visuals: '#fff', designs: '#fff', workflows: '#ff9b7a', notebooks: '#1c2b27' };
export const href = (p: string) => '/i/' + p.split('/').map(encodeURIComponent).join('/');
export const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });
export const inkOn = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  return 0.3 * r + 0.59 * g + 0.11 * b > 0.55 ? '#17181a' : '#fff';
};
