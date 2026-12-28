import type { Metadata } from 'next';
import Link from 'next/link';
import { Container } from '@/components/layout/Container';
import { Card } from '@/components/ui/Card';
import { requireViewer } from '@/lib/auth';
import { listTracks } from '@/features/courses/queries';
import { completedLessonIds } from '@/features/courses/queries';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Overview' };

export default async function DashboardPage() {
  const viewer = await requireViewer('/dashboard');
  const [tracks, completed, supabase] = await Promise.all([
    listTracks(),
    completedLessonIds(viewer.userId),
    createSupabaseServerClient(),
  ]);
  const { count, error } = await supabase.from('notifications').select('id', { count: 'exact', head: true }).eq('user_id', viewer.userId).eq('read', false);
  if (error) throw new Error(`dashboard notifications: ${error.message}`);

  return (
    <Container>
      <h1 className="text-3xl font-bold">Welcome back{viewer.profile?.display_name ? `, ${viewer.profile.display_name}` : ''}</h1>
      <p className="mt-2 text-neutral-700">Your learning and activity at a glance.</p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <h2 className="font-semibold">Learning progress</h2>
          <p className="mt-2 text-sm text-neutral-700">{completed.size} lessons completed across {tracks.length} tracks.</p>
          <Link className="mt-4 inline-block text-sm underline" href="/courses">Continue learning</Link>
        </Card>
        <Card>
          <h2 className="font-semibold">Blog</h2>
          <p className="mt-2 text-sm text-neutral-700">Share what you’re learning and join the conversation.</p>
          <Link className="mt-4 inline-block text-sm underline" href="/blog">Visit the blog</Link>
        </Card>
        <Card>
          <h2 className="font-semibold">Notifications{count ? ` (${count})` : ''}</h2>
          <p className="mt-2 text-sm text-neutral-700">{count ? 'You have unread updates.' : 'You’re all caught up.'}</p>
          <Link className="mt-4 inline-block text-sm underline" href="/notifications">View notifications</Link>
        </Card>
      </div>
    </Container>
  );
}
