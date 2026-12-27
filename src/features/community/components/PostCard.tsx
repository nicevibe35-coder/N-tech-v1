import Link from 'next/link';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { formatDate, pluralise } from '@/lib/format';
import type { Post } from '@/lib/types';
import { toggleLikeAction } from '../actions';

// Server component. Likes are a plain form, so the card works without client JavaScript.
export function PostCard({ post, viewerId }: { post: Post; viewerId: string | null }) {
  const authorName = post.author?.display_name ?? 'Former member';
  return (
    <Card className="flex flex-col gap-3 transition-[box-shadow,transform] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md motion-reduce:transform-none">
      <header className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
        {post.author ? (
          <Link href={`/profile/${post.author.username}`} className="font-semibold hover:underline">
            {authorName}<span className="font-normal text-neutral-600"> @{post.author.username}</span>
          </Link>
        ) : (
          <span className="font-semibold">{authorName}</span>
        )}
        <time dateTime={post.created_at} className="text-neutral-600">{formatDate(post.created_at)}</time>
      </header>
      <h2 className="text-lg font-semibold">
        <Link href={`/community/posts/${post.id}`} className="hover:underline">{post.title}</Link>
      </h2>
      <p className="whitespace-pre-wrap leading-relaxed">{post.body}</p>
      {post.code ? (
        <pre className="overflow-x-auto rounded-md border border-neutral-300 bg-neutral-50 p-3 text-sm">
          <code>{post.code}</code>
        </pre>
      ) : null}
      <footer className="flex flex-wrap items-center gap-4 text-sm">
        {viewerId ? (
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
        ) : (
          <span>{pluralise(post.like_count, 'like')}</span>
        )}
        <Link href={`/community/posts/${post.id}`} className="inline-flex items-center gap-1.5 underline transition-colors hover:text-neutral-600">
          <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-4 w-4">
            <path d="M3 4.5A1.5 1.5 0 0 1 4.5 3h11A1.5 1.5 0 0 1 17 4.5v8a1.5 1.5 0 0 1-1.5 1.5H9l-4.5 3v-3A1.5 1.5 0 0 1 3 12.5v-8Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          </svg>
          View discussion
        </Link>
      </footer>
    </Card>
  );
}
