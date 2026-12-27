import Link from 'next/link';
import { getViewer, isStaff } from '@/lib/auth';
import { siteConfig } from '@/lib/config';
import { signOutAction } from '@/features/auth/actions';
import { buttonClasses } from '@/components/ui/Button';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { MobileNavigation } from './MobileNavigation';

export async function SiteHeader() {
  const viewer = await getViewer();
  const staff = isStaff(viewer?.profile?.role);
  const avatarPath = viewer?.profile?.avatar_path;
  const avatarUrl = avatarPath
    ? (await createSupabaseServerClient()).storage.from('avatars').getPublicUrl(avatarPath).data.publicUrl
    : null;

  return (
    <header className="sticky top-0 z-30 border-b border-neutral-300 bg-white">
      <div className="flex min-h-16 items-center justify-between gap-3 px-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <MobileNavigation staff={staff} />
          <Link href="/" className="text-lg font-bold tracking-tight">
            {siteConfig.name}
          </Link>
        </div>
        <nav aria-label="Account" className="flex shrink-0 items-center gap-2 text-sm sm:gap-4">
          {viewer ? (
            <>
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
              <form action={signOutAction}>
                <button type="submit" className={buttonClasses('ghost', 'px-1 py-1 sm:px-2')}>
                  <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-4 w-4">
                    <path d="M8 3H4.5A1.5 1.5 0 0 0 3 4.5v11A1.5 1.5 0 0 0 4.5 17H8m3-3 4-4-4-4m4 4H7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  Sign out
                </button>
              </form>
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
