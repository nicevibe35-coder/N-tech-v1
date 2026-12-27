import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Container } from '@/components/layout/Container';
import { buttonClasses } from '@/components/ui/Button';
import { requireViewer } from '@/lib/auth';
import { getLessonPage, completedLessonIds } from '@/features/courses/queries';
import { LessonBody } from '@/features/courses/components/LessonBody';
import { LessonTasks } from '@/features/courses/components/LessonTasks';

type Params = { track: string; lesson: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { track, lesson } = await params;
  await requireViewer(`/courses/${track}/${lesson}`);
  const page = await getLessonPage(track, lesson);
  return { title: page?.lesson.title ?? 'Lesson' };
}

export default async function LessonPage({ params }: { params: Promise<Params> }) {
  const { track, lesson } = await params;
  const viewer = await requireViewer(`/courses/${track}/${lesson}`);
  const page = await getLessonPage(track, lesson);
  if (!page) notFound();

  const done = await completedLessonIds(viewer?.userId ?? null);
  const isDone = done.has(page.lesson.id);

  return (
    <Container className="max-w-3xl">
      <p className="text-sm">
        <Link href={`/courses/${page.track.slug}`} className="underline">{page.track.title}</Link>
      </p>
      <h1 className="mt-2 text-3xl font-bold">{page.lesson.title}</h1>
      <p className="mt-1 text-sm text-neutral-600">{page.lesson.minutes} min read</p>

      <div className="mt-6">
        <LessonBody lesson={page.lesson} />
      </div>

      <LessonTasks
        lesson={page.lesson}
        exercises={page.exercises}
        trackSlug={page.track.slug}
        isDone={isDone}
        canSave={Boolean(viewer)}
      />

      <nav aria-label="Lesson navigation" className="mt-10 flex flex-wrap justify-between gap-3 border-t border-neutral-300 pt-6">
        {page.previous ? (
          <Link href={`/courses/${page.track.slug}/${page.previous.slug}`} className={buttonClasses('secondary')}>
            ← {page.previous.title}
          </Link>
        ) : <span />}
        {page.next ? (
          isDone ? (
            <Link href={`/courses/${page.track.slug}/${page.next.slug}`} className={buttonClasses('primary')}>
              {page.next.title} →
            </Link>
          ) : (
            <span className="self-center text-sm text-neutral-600">Complete this lesson to unlock the next one.</span>
          )
        ) : null}
      </nav>
    </Container>
  );
}
