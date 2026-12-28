import Link from 'next/link';
import { getViewer } from '@/lib/auth';
import { siteNavigationLinks } from './site-navigation-links';
import { signOutAction } from '@/features/auth/actions';
import { ConfirmButton } from '@/components/ui/ConfirmButton';

export async function SiteSidebar() {
  const viewer = await getViewer();
  const admin = viewer?.profile?.role === 'admin';
  const signOut = async () => {
    'use server';
    await signOutAction();
  };

  return (
    <aside className="sticky top-16 hidden h-[calc(100dvh-4rem)] w-60 shrink-0 flex-col border-r border-neutral-300 bg-white px-3 py-6 lg:flex">
      <nav aria-label="Main" className="flex flex-1 flex-col gap-1">
        {siteNavigationLinks.map((link) => (
          <Link key={link.href} href={link.href} className="rounded-md px-3 py-2.5 text-sm font-medium hover:bg-neutral-100">
            {link.label}
          </Link>
        ))}
        {admin ? (
          <section aria-label="Admin" className="mt-5 border-t border-neutral-200 pt-4">
            <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wide text-neutral-500">Admin</p>
            <div className="flex flex-col gap-1">
              <Link href="/admin/courses" className="rounded-md px-3 py-2 text-sm hover:bg-neutral-100">Manage courses</Link>
              <Link href="/admin/members" className="rounded-md px-3 py-2 text-sm hover:bg-neutral-100">Manage users</Link>
              <Link href="/admin" className="rounded-md px-3 py-2 text-sm hover:bg-neutral-100">Moderation / reports</Link>
            </div>
          </section>
        ) : null}
      </nav>
      {viewer ? (
        <form action={signOut} className="mt-6 border-t border-neutral-200 pt-4">
          <ConfirmButton message="You will be signed out of your N-Tech account." variant="ghost">Sign out</ConfirmButton>
        </form>
      ) : null}
    </aside>
  );
}
