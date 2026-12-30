import { items } from '@/lib/items';

// Full text for search, fetched the first time the search box is used.
export const dynamic = 'force-static';
export function GET() {
  return Response.json(items.map((d) => Object.values(d.text).join('\n').toLowerCase()));
}
