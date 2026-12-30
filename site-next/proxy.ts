import { NextResponse, type NextRequest } from 'next/server';
import { COOKIE, token } from './lib/auth';

export async function proxy(req: NextRequest) {
  if (req.cookies.get(COOKIE)?.value === (await token())) return NextResponse.next();
  return NextResponse.redirect(new URL('/login', req.url));
}

// Everything except the app's own code (which holds no content), the icon and the PIN screen.
export const config = { matcher: ['/((?!_next/static|icon\\.svg|login$|api/login$).*)'] };
