import { NextResponse, type NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';

// Routes that need a signed-in user. Pages also check on the server; this is a first gate.
const PROTECTED_PREFIXES = [
  '/courses',
  '/blog',
  '/community',
  '/projects',
  '/admin',
  '/dashboard',
  '/settings',
  '/notifications',
  '/profile',
];

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (path === '/community' || path.startsWith('/community/')) {
    const url = request.nextUrl.clone();
    url.pathname = path.replace(/^\/community(?=\/|$)/, '/blog');
    return NextResponse.redirect(url, 308);
  }

  const { response, user } = await updateSession(request);
  const needsAuth = PROTECTED_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));

  if (needsAuth && !user) {
    const url = request.nextUrl.clone();
    url.pathname = '/sign-in';
    url.search = '';
    url.searchParams.set('next', `${path}${request.nextUrl.search}`);
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
};
