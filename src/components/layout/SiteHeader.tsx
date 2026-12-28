import Link from 'next/link';
import { getViewer } from '@/lib/auth';
import { siteConfig } from '@/lib/config';
import { buttonClasses } from '@/components/ui/Button';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { MobileNavigation } from './MobileNavigation';

export async function SiteHeader() {
  const viewer = await getViewer();
  const admin = viewer?.profile?.role === 'admin';
  const avatarPath = viewer?.profile?.avatar_path;
  const avatarUrl = avatarPath
    ? (await createSupabaseServerClient()).storage.from('avatars').getPublicUrl(avatarPath).data.publicUrl
    : null;

  return (
    <header className="sticky top-0 z-30 border-b border-neutral-300 bg-white">
      <div className="flex min-h-16 items-center justify-between gap-3 px-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <MobileNavigation admin={admin} signedIn={Boolean(viewer)} />
          <Link href="/" className="text-lg font-bold tracking-tight">
            {siteConfig.name}
          </Link>
        </div>
        <nav aria-label="Account" className="flex shrink-0 items-center gap-2 text-sm sm:gap-4">
          {viewer ? (
            <>
              <Link href="/notifications" aria-label="Notifications" className="relative inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-neutral-100">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5">
                  <path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <NotificationCount userId={viewer.userId} />
              </Link>
              <Link href="/profile" className="group flex max-w-40 items-center gap-2 rounded-full pr-2 transition-colors hover:bg-neutral-100 sm:max-w-56">
                {avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- Supabase public avatar URL
                  <img src={avatarUrl} alt="" className="h-9 w-9 shrink-0 rounded-full border border-neutral-300 object-cover transition-transform duration-200 group-hover:scale-105" />
                ) : (
                  <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-neutral-300 transition-colors group-hover:bg-neutral-100">
                    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
                      <circle cx="12" cy="8" r="3.25" stroke="currentColor" strokeWidth="1.6" />
                      <path d="M5.5 20c.5-3.5 2.8-5.3 6.5-5.3s6 1.8 6.5 5.3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                    </svg>
                  </span>
                )}
                <span className="truncate hover:underline">{viewer.profile?.display_name ?? 'Profile'}</span>
              </Link>
            </>
          ) : (
            <>
              <Link href="/sign-in" className="whitespace-nowrap hover:underline">
                Sign in
              </Link>
              <Link href="/sign-up" className={buttonClasses('primary', 'whitespace-nowrap px-2 py-1.5 sm:px-4')}>
                Create account
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

async function NotificationCount({ userId }: { userId: string }) {
  const supabase = await createSupabaseServerClient();
  const { count, error } = await supabase
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('read', false);
  if (error) {
    console.error('[notification-count]', error);
    return null;
  }
  if (!count) return null;
  return (
    <span className="absolute right-0 top-0 min-w-4 rounded-full bg-black px-1 text-center text-[10px] leading-4 text-white">
      {count > 99 ? '99+' : count}
    </span>
  );
}
