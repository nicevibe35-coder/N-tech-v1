import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Container } from '@/components/layout/Container';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ConfirmButton } from '@/components/ui/ConfirmButton';
import { requireViewer, isStaff } from '@/lib/auth';
import { formatDate, pluralise } from '@/lib/format';
import { getPost } from '@/features/community/queries';
import { deletePostAction, toggleLikeAction } from '@/features/community/actions';
import { CommentForm } from '@/features/community/components/CommentForm';
import { ReportForm } from '@/features/community/components/ReportForm';

export const metadata: Metadata = { title: 'Discussion' };

export default async function PostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const viewer = await requireViewer(`/community/posts/${id}`);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const found = await getPost(id, viewer.userId);
  if (!found) notFound();
  const { post, comments } = found;
  const canDelete = viewer.userId === post.author_id || isStaff(viewer.profile?.role);

  return (
    <Container className="max-w-3xl py-8 sm:py-12">
      <p className="text-sm">
        <Link href="/community" className="inline-flex items-center gap-1 underline transition-colors hover:text-neutral-600">
          <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-4 w-4">
            <path d="M16 10H4m0 0 5-5m-5 5 5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Back to community
        </Link>
      </p>
      <div className="mt-4 flex flex-col gap-6">
        <article className="rounded-xl border border-neutral-300 bg-white px-5 py-8 shadow-sm sm:px-10 sm:py-12">
          <header className="border-b border-neutral-200 pb-6 text-center">
            <h1 className="mx-auto max-w-2xl break-words text-3xl font-semibold tracking-tight sm:text-4xl">
              {post.title.slice(0, 120)}
            </h1>
            <p className="mt-4 text-sm text-neutral-600">
              {post.author ? (
                <Link href={`/profile/${post.author.username}`} className="font-medium text-neutral-900 hover:underline">
                  {post.author.display_name} · @{post.author.username}
                </Link>
              ) : (
                <span className="font-medium text-neutral-900">Former member</span>
              )}
              {' · '}
              <time dateTime={post.created_at}>{formatDate(post.created_at)}</time>
            </p>
          </header>
          <div className="mx-auto max-w-2xl py-7">
            <p className="whitespace-pre-wrap text-base leading-8 text-neutral-800">{post.body}</p>
            {post.code ? (
              <pre className="mt-6 overflow-x-auto rounded-md border border-neutral-300 bg-neutral-50 p-4 text-sm">
                <code>{post.code}</code>
              </pre>
            ) : null}
          </div>
          <footer className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-4 border-t border-neutral-200 pt-5 text-sm">
            <form action={toggleLikeAction}>
              <input type="hidden" name="postId" value={post.id} />
              <input type="hidden" name="liked" value={post.liked_by_me ? 'yes' : 'no'} />
              <Button
                type="submit"
                variant="secondary"
                aria-pressed={post.liked_by_me}
                aria-label={`${post.liked_by_me ? 'Unlike' : 'Like'} post, ${pluralise(post.like_count, 'like')}`}
                className="gap-1.5"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" className={`h-5 w-5 transition-transform duration-200 ${post.liked_by_me ? 'scale-110 fill-current' : 'scale-100 fill-none'}`}>
                  <path d="M20.8 8.7c0 5.1-8.8 10-8.8 10s-8.8-4.9-8.8-10a4.7 4.7 0 0 1 8.8-2.2 4.7 4.7 0 0 1 8.8 2.2Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
                </svg>
                <span aria-hidden="true">{post.like_count}</span>
              </Button>
            </form>
            {canDelete ? (
              <form action={deletePostAction}>
                <input type="hidden" name="postId" value={post.id} />
                <ConfirmButton message="This removes the post and its comments. This cannot be undone.">Delete post</ConfirmButton>
              </form>
            ) : null}
          </footer>
        </article>

        <details className="rounded-lg border border-neutral-300 p-4">
          <summary className="cursor-pointer text-sm font-medium">Report this post</summary>
          <div className="mt-4">
            <ReportForm kind="post" targetId={post.id} />
          </div>
        </details>

        <section aria-labelledby="comments-heading" className="flex flex-col gap-4">
          <h2 id="comments-heading" className="flex items-center gap-2 text-xl font-semibold">
            <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-5 w-5">
              <path d="M3 4.5A1.5 1.5 0 0 1 4.5 3h11A1.5 1.5 0 0 1 17 4.5v8a1.5 1.5 0 0 1-1.5 1.5H9l-4.5 3v-3A1.5 1.5 0 0 1 3 12.5v-8Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
            </svg>
            Comments ({comments.length})
          </h2>
          {comments.length === 0 ? <p className="text-sm text-neutral-700">No comments yet.</p> : null}
          {comments.map((comment) => (
            <Card key={comment.id} className="flex flex-col gap-2">
              <p className="text-sm">
                {comment.author ? (
                  <Link href={`/profile/${comment.author.username}`} className="font-semibold hover:underline">
                    {comment.author.display_name} @{comment.author.username}
                  </Link>
                ) : (
                  <span className="font-semibold">Former member</span>
                )}{' '}
                <time dateTime={comment.created_at} className="text-neutral-600">{formatDate(comment.created_at)}</time>
              </p>
              <p className="whitespace-pre-wrap">{comment.body}</p>
              <details>
                <summary className="cursor-pointer text-xs underline">Report comment</summary>
                <div className="mt-3"><ReportForm kind="comment" targetId={comment.id} /></div>
              </details>
            </Card>
          ))}
          <CommentForm postId={post.id} />
        </section>
      </div>
    </Container>
  );
}
