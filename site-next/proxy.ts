import { NextResponse, type NextRequest } from 'next/server';
import { COOKIE, token } from './lib/auth';

export async function proxy(req: NextRequest) {
  if (req.cookies.get(COOKIE)?.value === (await token())) return NextResponse.next();
  return new NextResponse(null, { status: 401 });
}

// Closed unless listed: only the app's own code and the lock screen (no content in any of them) are open.
export const config = { matcher: ['/((?!$|index\\.html$|app\\.js$|gate\\.js$|icon\\.svg$|api/login$).*)'] };
