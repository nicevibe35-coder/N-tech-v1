'use client';

import { useState } from 'react';
import type { Exercise, Lesson } from '@/lib/types';
import { Button } from '@/components/ui/Button';
import { setLessonCompletionAction } from '@/features/courses/actions';
import { PracticeExercise } from '@/features/exercises/components/PracticeExercise';
import { QuickQuiz } from './QuickQuiz';
import Link from 'next/link';

export function LessonTasks({
  lesson,
  exercises,
  trackSlug,
  isDone,
  canSave,
}: {
  lesson: Lesson;
  exercises: Exercise[];
  trackSlug: string;
  isDone: boolean;
  canSave: boolean;
}) {
  const [completedExerciseIds, setCompletedExerciseIds] = useState<Set<string>>(new Set());
  const [quizComplete, setQuizComplete] = useState(false);
  const allExercisesComplete = exercises.every((exercise) => completedExerciseIds.has(exercise.id));
  const canComplete = allExercisesComplete && quizComplete;

  return (
    <>
      {exercises.length > 0 ? (
        <section aria-labelledby="exercises-heading" className="mt-10 flex flex-col gap-6">
          <h2 id="exercises-heading" className="text-2xl font-semibold">Practice and projects</h2>
          {exercises.map((exercise) => (
            <article key={exercise.id} className="flex flex-col gap-4 rounded-xl border border-neutral-300 p-5">
              <div>
                <h3 className="text-lg font-semibold">
                  {exercise.is_project ? `Required mini-project: ${exercise.title}` : exercise.title}
                </h3>
                <p className="mt-1 whitespace-pre-line text-sm text-neutral-700">{exercise.prompt_md}</p>
              </div>
              <PracticeExercise
                exercise={exercise}
                onComplete={() => setCompletedExerciseIds((current) => new Set(current).add(exercise.id))}
              />
            </article>
          ))}
        </section>
      ) : null}

      <div className="mt-10 rounded-xl border border-neutral-300 p-5">
        <QuickQuiz
          question={lesson.quiz_question}
          options={lesson.quiz_options}
          answer={lesson.quiz_answer}
          onCorrect={() => setQuizComplete(true)}
        />
      </div>

      {canSave ? (
        <form action={setLessonCompletionAction} className="mt-6 flex flex-wrap items-center gap-3">
          <input type="hidden" name="lessonId" value={lesson.id} />
          <input type="hidden" name="trackSlug" value={trackSlug} />
          <input type="hidden" name="lessonSlug" value={lesson.slug} />
          <input type="hidden" name="completed" value="yes" />
          <Button type="submit" disabled={!isDone && !canComplete}>
            {isDone ? 'Lesson complete' : 'Complete lesson'}
          </Button>
          <span className="text-sm">
            {isDone
              ? 'Your completion is saved.'
              : canComplete
                ? 'Your quiz and required coding work are complete.'
                : 'Pass the quiz and finish every required coding task to continue.'}
          </span>
        </form>
      ) : (
        <p className="mt-6 text-sm">
          <Link className="underline" href={`/sign-in?next=/courses/${trackSlug}/${lesson.slug}`}>Sign in</Link> to save your completion and unlock the next lesson.
        </p>
      )}
    </>
  );
}
