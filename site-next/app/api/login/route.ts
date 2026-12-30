import { NextResponse, type NextRequest } from 'next/server';
import { COOKIE, token } from '@/lib/auth';

// Attempts are rate-limited by a Vercel Firewall rule on this path (see README).
export async function POST(req: NextRequest) {
  const pin = String((await req.formData()).get('pin') ?? '');
  const ok = pin === process.env.SITE_PIN;
  // the PIN screen asks for JSON so it can animate the answer; a plain form post still gets the redirect
  const res = req.headers.get('accept') === 'application/json'
    ? new NextResponse(null, { status: ok ? 204 : 401 })
    : new NextResponse(null, { status: 303, headers: { location: ok ? '/' : '/login?wrong=1' } });
  if (ok) res.cookies.set(COOKIE, await token(), { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 30 });
  return res;
}

export async function DELETE() {
  const res = new NextResponse(null, { status: 204 });
  res.cookies.delete(COOKIE);
  return res;
}
