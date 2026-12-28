import { redirect } from 'next/navigation';

export default async function LegacyCommunityPostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/blog/posts/${id}`);
}
