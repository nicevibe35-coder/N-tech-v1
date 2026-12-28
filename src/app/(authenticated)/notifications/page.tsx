import type { Metadata } from 'next';
import Link from 'next/link';
import { Container } from '@/components/layout/Container';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { markAllNotificationsReadAction, markNotificationReadAction } from '@/features/notifications/actions';
import { requireViewer } from '@/lib/auth';
import { formatDate } from '@/lib/format';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Notifications' };

export default async function NotificationsPage() {
  const viewer = await requireViewer('/notifications');
  const supabase = await createSupabaseServerClient();
  const { data: notifications, error } = await supabase
    .from('notifications')
    .select('id, type, title, body, link, read, created_at')
    .eq('user_id', viewer.userId)
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw new Error(`notifications: ${error.message}`);

  const rows = notifications ?? [];
  const unread = rows.some((item) => !item.read);
  return (
    <Container className="max-w-3xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Notifications</h1>
          <p className="mt-2 text-neutral-700">Updates about your posts, projects, and courses.</p>
        </div>
        {unread ? <form action={markAllNotificationsReadAction}><Button type="submit" variant="secondary">Mark all as read</Button></form> : null}
      </div>
      <section aria-label="Your notifications" className="mt-8 flex flex-col gap-3">
        {rows.length === 0 ? <EmptyState title="You’re all caught up.">New activity will appear here.</EmptyState> : null}
        {rows.map((item) => (
          <Card key={item.id} className={`flex flex-wrap items-start justify-between gap-4 ${item.read ? '' : 'border-black'}`}>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{item.title}</p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-neutral-700">{item.body}</p>
              <time className="mt-2 block text-xs text-neutral-500" dateTime={item.created_at}>{formatDate(item.created_at)}</time>
              {item.link ? <Link className="mt-2 inline-block text-sm underline" href={item.link}>View update</Link> : null}
            </div>
            {!item.read ? (
              <form action={markNotificationReadAction}>
                <input type="hidden" name="notificationId" value={item.id} />
                <Button type="submit" variant="ghost">Mark as read</Button>
              </form>
            ) : <span className="text-xs text-neutral-500">Read</span>}
          </Card>
        ))}
      </section>
    </Container>
  );
}
