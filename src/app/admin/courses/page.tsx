import type { Metadata } from 'next';
import { Container } from '@/components/layout/Container';
import { requireRole } from '@/lib/auth';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { AdminEditor } from '@/features/admin/components/AdminEditor';
import {
  deleteExerciseAction,
  deleteLessonAction,
  deleteTrackAction,
  saveExerciseAction,
  saveLessonAction,
  saveTrackAction,
} from '@/features/admin/course-actions';

export const metadata: Metadata = { title: 'Manage courses' };

type TrackRow = { id: string; slug: string; title: string; summary: string; level: string; position: number; status: string };
type LessonRow = {
  id: string; track_id: string; slug: string; title: string; explanation: string; why_needed: string;
  code_example: string; how_used: string; quiz_question: string; quiz_options: string[]; quiz_answer: number;
  minutes: number; position: number; status: string;
};
type ExerciseRow = {
  id: string; lesson_id: string; title: string; prompt_md: string; starter_code: string;
  language: string; position: number; is_project: boolean; practice_check: Record<string, unknown>;
};

const trackFields = [
  { name: 'slug', label: 'Slug', required: true },
  { name: 'title', label: 'Title', required: true },
  { name: 'summary', label: 'Summary', type: 'textarea' as const },
  { name: 'level', label: 'Level', type: 'select' as const, options: ['beginner', 'intermediate', 'advanced'] },
  { name: 'position', label: 'Position', type: 'number' as const, required: true },
  { name: 'status', label: 'Status', type: 'select' as const, options: ['draft', 'published', 'archived'] },
];
const lessonFields = [
  { name: 'slug', label: 'Slug', required: true },
  { name: 'title', label: 'Title', required: true },
  { name: 'explanation', label: 'Explanation', type: 'textarea' as const, rows: 5 },
  { name: 'why_needed', label: 'Why it is needed', type: 'textarea' as const },
  { name: 'code_example', label: 'Code example', type: 'textarea' as const, rows: 5 },
  { name: 'how_used', label: 'How it is used', type: 'textarea' as const },
  { name: 'quiz_question', label: 'Quiz question', type: 'textarea' as const },
  { name: 'quiz_options', label: 'Quiz options (one per line)', type: 'textarea' as const },
  { name: 'quiz_answer', label: 'Correct option index (0-based)', type: 'number' as const },
  { name: 'minutes', label: 'Minutes', type: 'number' as const, required: true },
  { name: 'position', label: 'Position', type: 'number' as const, required: true },
  { name: 'status', label: 'Status', type: 'select' as const, options: ['draft', 'published', 'archived'] },
];
const exerciseFields = [
  { name: 'title', label: 'Title', required: true },
  { name: 'prompt_md', label: 'Prompt (Markdown)', type: 'textarea' as const, rows: 4 },
  { name: 'starter_code', label: 'Starter code', type: 'textarea' as const, rows: 6 },
  { name: 'language', label: 'Language', type: 'select' as const, options: ['html', 'css', 'javascript'] },
  { name: 'position', label: 'Position', type: 'number' as const, required: true },
  { name: 'is_project', label: 'Project exercise', type: 'checkbox' as const },
  { name: 'practice_check', label: 'Practice check (JSON object)', type: 'textarea' as const, rows: 4 },
];

export default async function ManageCoursesPage() {
  await requireRole(['admin'], '/admin/courses');
  const supabase = await createSupabaseServerClient();
  const { data: trackData, error: trackError } = await supabase
    .from('tracks')
    .select('id, slug, title, summary, level, position, status')
    .order('position');
  if (trackError) throw new Error(`admin tracks: ${trackError.message}`);
  const tracks = (trackData ?? []) as TrackRow[];
  const trackIds = tracks.map((track) => track.id);

  let lessons: LessonRow[] = [];
  if (trackIds.length) {
    const { data, error } = await supabase
      .from('lessons')
      .select('id, track_id, slug, title, explanation, why_needed, code_example, how_used, quiz_question, quiz_options, quiz_answer, minutes, position, status')
      .in('track_id', trackIds)
      .order('position');
    if (error) throw new Error(`admin lessons: ${error.message}`);
    lessons = (data ?? []) as LessonRow[];
  }
  const lessonIds = lessons.map((lesson) => lesson.id);
  let exercises: ExerciseRow[] = [];
  if (lessonIds.length) {
    const { data, error } = await supabase
      .from('exercises')
      .select('id, lesson_id, title, prompt_md, starter_code, language, position, is_project, practice_check')
      .in('lesson_id', lessonIds)
      .order('position');
    if (error) throw new Error(`admin exercises: ${error.message}`);
    exercises = (data ?? []) as ExerciseRow[];
  }

  return (
    <Container>
      <h1 className="text-3xl font-bold">Manage courses</h1>
      <p className="mt-2 max-w-3xl text-neutral-700">Create and maintain tracks, lessons, and exercises. Draft content stays hidden from learners until published.</p>
      <section aria-label="Create track" className="mt-8">
        <AdminEditor title="New track" action={saveTrackAction} values={{ slug: '', title: '', summary: '', level: 'beginner', position: tracks.length, status: 'draft' }} fields={trackFields} />
      </section>
      <div className="mt-8 flex flex-col gap-6">
        {tracks.map((track) => (
          <section key={track.id} className="rounded-xl border border-neutral-300 p-5">
            <AdminEditor title={`Track: ${track.title}`} action={saveTrackAction} deleteAction={deleteTrackAction} values={track} fields={trackFields} />
            <div className="ml-3 mt-6 flex flex-col gap-5 border-l-2 border-neutral-200 pl-4">
              {lessons.filter((lesson) => lesson.track_id === track.id).map((lesson) => {
                const lessonValues = { ...lesson, track_id: lesson.track_id, quiz_options: lesson.quiz_options.join('\n') };
                return (
                  <section key={lesson.id} className="flex flex-col gap-4">
                    <AdminEditor title={`Lesson: ${lesson.title}`} action={saveLessonAction} deleteAction={deleteLessonAction} values={lessonValues} hidden={['track_id']} fields={lessonFields} />
                    <div className="ml-3 flex flex-col gap-3 border-l-2 border-neutral-200 pl-4">
                      {exercises.filter((exercise) => exercise.lesson_id === lesson.id).map((exercise) => (
                        <AdminEditor
                          key={exercise.id}
                          title={`Exercise: ${exercise.title}`}
                          action={saveExerciseAction}
                          deleteAction={deleteExerciseAction}
                          values={{ ...exercise, practice_check: JSON.stringify(exercise.practice_check, null, 2) }}
                          hidden={['lesson_id']}
                          fields={exerciseFields}
                        />
                      ))}
                      <AdminEditor
                        title="New exercise"
                        action={saveExerciseAction}
                        values={{ lesson_id: lesson.id, title: '', prompt_md: '', starter_code: '', language: 'html', position: 0, is_project: false, practice_check: '{}' }}
                        hidden={['lesson_id']}
                        fields={exerciseFields}
                      />
                    </div>
                  </section>
                );
              })}
              <AdminEditor
                title="New lesson"
                action={saveLessonAction}
                values={{ track_id: track.id, slug: '', title: '', explanation: '', why_needed: '', code_example: '', how_used: '', quiz_question: '', quiz_options: '', quiz_answer: 0, minutes: 5, position: lessons.filter((lesson) => lesson.track_id === track.id).length, status: 'draft' }}
                hidden={['track_id']}
                fields={lessonFields}
              />
            </div>
          </section>
        ))}
      </div>
    </Container>
  );
}
