import { NextResponse, type NextRequest } from 'next/server';

/**
 * Edge middleware: route-level auth gate.
 *
 * Reads the non-sensitive `findit-session` presence cookie (set by the client
 * auth store). The cookie contains no token — it is a routing hint only. Real
 * authorisation still happens on the API with the Bearer token.
 *
 * Rules:
 *   - Logged-in visitors are bounced off /login, /register, /forgot-password
 *     straight to /dashboard.
 *   - Logged-out visitors hitting a private route are bounced to
 *     /login?next=<original-path>.
 *   - Everyone else (landing, /how-it-works, static assets) passes through.
 */

const SESSION_COOKIE = 'findit-session';

const AUTH_ONLY_ROUTES = new Set<string>(['/login', '/register', '/forgot-password']);

const PROTECTED_PREFIXES = [
  '/dashboard',
  '/search',
  '/reports',
  '/report',
  '/claims',
  '/matches',
  '/notifications',
  '/profile',
  '/admin',
];

function isProtected(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + '/'));
}

export function middleware(req: NextRequest) {
  const hasSession = req.cookies.get(SESSION_COOKIE)?.value === '1';
  const { pathname } = req.nextUrl;

  // Logged in → keep them out of auth-only pages.
  if (hasSession && AUTH_ONLY_ROUTES.has(pathname)) {
    const url = req.nextUrl.clone();
    url.pathname = '/dashboard';
    url.search = '';
    return NextResponse.redirect(url);
  }

  // Logged out → keep them out of private pages. Preserve intended destination.
  if (!hasSession && isProtected(pathname)) {
    const url = req.nextUrl.clone();
    url.pathname = '/login';
    url.search = `?next=${encodeURIComponent(pathname + req.nextUrl.search)}`;
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  // Match everything EXCEPT:
  //   - /api/* (dev-mode rewrites to the backend)
  //   - /_next/static, /_next/image (Next's own assets)
  //   - favicon.ico and any file with an extension (static assets like .svg, .png)
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)'],
};
