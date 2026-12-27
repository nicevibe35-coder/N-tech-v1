import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Container } from '@/components/layout/Container';
import { Card } from '@/components/ui/Card';
import { CompletedCourses } from '@/features/profile/components/CompletedCourses';
import { getPublicProfile, listCompletedTracks } from '@/features/profile/queries';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Member profile' };

export default async function MemberProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  if (!/^[a-z0-9_]{3,30}$/.test(username)) notFound();

  const profile = await getPublicProfile(username);
  if (!profile) notFound();

  const [completedTracks, supabase] = await Promise.all([
    listCompletedTracks(profile.id),
    createSupabaseServerClient(),
  ]);
  const avatarUrl = profile.avatar_path
    ? supabase.storage.from('avatars').getPublicUrl(profile.avatar_path).data.publicUrl
    : null;

  return (
    <Container className="max-w-3xl">
      <Link href="/community" className="text-sm underline hover:text-neutral-600">Back to community</Link>
      <h1 className="mt-4 text-3xl font-bold">{profile.display_name}&apos;s profile</h1>

      <Card className="mt-8">
        <div className="flex items-center gap-4">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- public Supabase Storage URL, size set in CSS
            <img src={avatarUrl} alt="" className="h-20 w-20 rounded-full border border-neutral-300 object-cover" />
          ) : (
            <div aria-hidden="true" className="flex h-20 w-20 items-center justify-center rounded-full border border-neutral-300 text-2xl">
              {profile.display_name.slice(0, 1).toUpperCase()}
            </div>
          )}
          <div>
            <p className="font-semibold">{profile.display_name}</p>
            <p className="text-sm text-neutral-600">@{profile.username}</p>
          </div>
        </div>
        {profile.bio ? <p className="mt-5 whitespace-pre-wrap text-neutral-700">{profile.bio}</p> : null}
        {profile.website ? (
          <p className="mt-3 text-sm">
            <a href={profile.website} rel="noreferrer" className="underline hover:text-neutral-600">{profile.website}</a>
          </p>
        ) : null}
      </Card>

      <CompletedCourses tracks={completedTracks} />
    </Container>
  );
}
