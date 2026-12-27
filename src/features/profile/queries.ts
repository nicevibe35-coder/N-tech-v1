import 'server-only';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { Profile, Track } from '@/lib/types';

export type PublicProfile = Pick<
  Profile,
  'id' | 'username' | 'display_name' | 'bio' | 'website' | 'avatar_path' | 'created_at'
>;

export async function getPublicProfile(username: string): Promise<PublicProfile | null> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from('profiles')
    .select('id, username, display_name, bio, website, avatar_path, created_at')
    .eq('username', username)
    .maybeSingle();
  if (error) throw new Error(`getPublicProfile: ${error.message}`);
  return (data as PublicProfile | null) ?? null;
}

export async function listCompletedTracks(userId: string): Promise<Track[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc('completed_track_ids', { profile_id: userId });
  if (error) throw new Error(`listCompletedTracks ids: ${error.message}`);

  const trackIds = ((data ?? []) as { track_id: string }[]).map((row) => row.track_id);
  if (trackIds.length === 0) return [];

  const { data: tracks, error: tracksError } = await supabase
    .from('tracks')
    .select('id, slug, title, summary, level, position, status')
    .in('id', trackIds)
    .order('position', { ascending: true });
  if (tracksError) throw new Error(`listCompletedTracks tracks: ${tracksError.message}`);
  return (tracks ?? []) as Track[];
}
