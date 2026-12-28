import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { safeNextPath } from '@/lib/auth';
import { logServerError } from '@/lib/errors';
import { supabaseConfig } from '@/lib/config';

// Receives the link from confirmation and password-reset emails and exchanges it for a session.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const next = safeNextPath(searchParams.get('next'), '/profile');
  const oauthError = searchParams.get('error');

  if (oauthError) {
    return NextResponse.redirect(new URL('/sign-in?error=oauth', origin));
  }

  if (!code) {
    return NextResponse.redirect(new URL('/sign-in?error=link', origin));
  }

  const response = NextResponse.redirect(new URL(next, origin));
  const supabase = createServerClient(supabaseConfig.url(), supabaseConfig.anonKey(), {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    logServerError('authCallback.exchangeCodeForSession', error);
    return NextResponse.redirect(new URL('/sign-in?error=link', origin));
  }
  return response;
}
