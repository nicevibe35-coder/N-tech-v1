import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteSidebar } from '@/components/layout/SiteSidebar';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { NertiCoach } from '@/features/coach/components/NertiCoach';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export default async function AuthenticatedLayout({ children }: { children: ReactNode }) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    redirect('/sign-in');
  }

  return (
    <>
      <SiteHeader />
      <div className="flex flex-1">
        <SiteSidebar />
        <main id="main" className="min-w-0 flex-1">
          {children}
        </main>
      </div>
      <SiteFooter />
      <NertiCoach />
    </>
  );
}
