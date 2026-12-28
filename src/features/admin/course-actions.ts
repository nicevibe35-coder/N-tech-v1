'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import type { ActionState } from '@/lib/action-state';
import { getViewer } from '@/lib/auth';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { flattenErrors } from '@/lib/validation';

const uuid = z.string().uuid();
const status = z.enum(['draft', 'published', 'archived']);
const position = z.coerce.number().int().min(0).max(100000);

async function requireAdmin() {
  const viewer = await getViewer();
  if (!viewer) redirect('/sign-in?next=/admin/courses');
  if (viewer.profile?.role !== 'admin') redirect('/');
  return viewer;
}

function field(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === 'string' ? value.trim() : '';
}

function actionFailure(message: string, fieldErrors?: Record<string, string>): ActionState {
  return { status: 'error', message, fieldErrors };
}

async function saveRow(
  table: 'tracks' | 'lessons' | 'exercises',
  id: string,
  values: Record<string, unknown>,
  label: string,
): Promise<ActionState> {
  const supabase = await createSupabaseServerClient();
  const result = id
    ? await supabase.from(table).update(values).eq('id', id).select('id').maybeSingle()
    : await supabase.from(table).insert(values).select('id').single();
  if (result.error) {
    console.error(`[admin:${table}:save]`, result.error);
    return actionFailure(`Could not save ${label}. Check that the slug and position are unique.`);
  }
  if (!result.data) return actionFailure(`Could not save ${label}; it may have been removed or access was denied.`);
  revalidatePath('/admin/courses');
  revalidatePath('/courses');
  return { status: 'success', message: `${label} saved.` };
}

async function removeRow(
  table: 'tracks' | 'lessons' | 'exercises',
  idValue: string,
  label: string,
): Promise<ActionState> {
  const id = uuid.safeParse(idValue);
  if (!id.success) return actionFailure(`Invalid ${label} id.`);
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from(table).delete().eq('id', id.data).select('id').maybeSingle();
  if (error) {
    console.error(`[admin:${table}:delete]`, error);
    return actionFailure(`Could not delete ${label}.`);
  }
  if (!data) return actionFailure(`Could not delete ${label}; it may have been removed or access was denied.`);
  revalidatePath('/admin/courses');
  revalidatePath('/courses');
  return { status: 'success', message: `${label} deleted.` };
}

export async function saveTrackAction(_previous: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = z.object({
    id: z.union([z.literal(''), uuid]),
    slug: z.string().trim().regex(/^[a-z0-9-]{2,60}$/),
    title: z.string().trim().min(1).max(120),
    summary: z.string().trim().max(2000),
    level: z.enum(['beginner', 'intermediate', 'advanced']),
    position,
    status,
  }).safeParse({
    id: field(formData, 'id'),
    slug: field(formData, 'slug'),
    title: field(formData, 'title'),
    summary: field(formData, 'summary'),
    level: field(formData, 'level'),
    position: field(formData, 'position'),
    status: field(formData, 'status'),
  });
  if (!parsed.success) return actionFailure('Check the track fields and try again.', flattenErrors(parsed.error));
  const { id, ...values } = parsed.data;
  return saveRow('tracks', id, values, 'Track');
}

export async function deleteTrackAction(_previous: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  return removeRow('tracks', field(formData, 'id'), 'track');
}

export async function saveLessonAction(_previous: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const options = field(formData, 'quiz_options').split('\n').map((item) => item.trim()).filter(Boolean);
  const parsed = z.object({
    id: z.union([z.literal(''), uuid]),
    track_id: uuid,
    slug: z.string().trim().regex(/^[a-z0-9-]{2,80}$/),
    title: z.string().trim().min(1).max(160),
    explanation: z.string().max(100000),
    why_needed: z.string().max(100000),
    code_example: z.string().max(100000),
    how_used: z.string().max(100000),
    quiz_question: z.string().max(2000),
    quiz_options: z.array(z.string().max(1000)).max(20),
    quiz_answer: z.coerce.number().int().min(0).max(19),
    minutes: z.coerce.number().int().min(1).max(240),
    position,
    status,
  }).safeParse({
    id: field(formData, 'id'),
    track_id: field(formData, 'track_id'),
    slug: field(formData, 'slug'),
    title: field(formData, 'title'),
    explanation: field(formData, 'explanation'),
    why_needed: field(formData, 'why_needed'),
    code_example: field(formData, 'code_example'),
    how_used: field(formData, 'how_used'),
    quiz_question: field(formData, 'quiz_question'),
    quiz_options: options,
    quiz_answer: field(formData, 'quiz_answer'),
    minutes: field(formData, 'minutes'),
    position: field(formData, 'position'),
    status: field(formData, 'status'),
  });
  if (!parsed.success) return actionFailure('Check the lesson fields and try again.', flattenErrors(parsed.error));
  const { id, ...values } = parsed.data;
  return saveRow('lessons', id, values, 'Lesson');
}

export async function deleteLessonAction(_previous: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  return removeRow('lessons', field(formData, 'id'), 'lesson');
}

export async function saveExerciseAction(_previous: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  let practiceCheck: unknown;
  try {
    practiceCheck = JSON.parse(field(formData, 'practice_check'));
  } catch {
    return actionFailure('Practice check must be valid JSON.', { practice_check: 'Enter valid JSON.' });
  }
  const parsed = z.object({
    id: z.union([z.literal(''), uuid]),
    lesson_id: uuid,
    title: z.string().trim().min(1).max(160),
    prompt_md: z.string().max(100000),
    starter_code: z.string().max(20000),
    language: z.enum(['html', 'css', 'javascript']),
    position,
    is_project: z.boolean(),
    practice_check: z.record(z.unknown()),
  }).safeParse({
    id: field(formData, 'id'),
    lesson_id: field(formData, 'lesson_id'),
    title: field(formData, 'title'),
    prompt_md: field(formData, 'prompt_md'),
    starter_code: field(formData, 'starter_code'),
    language: field(formData, 'language'),
    position: field(formData, 'position'),
    is_project: formData.get('is_project') === 'on',
    practice_check: practiceCheck,
  });
  if (!parsed.success) return actionFailure('Check the exercise fields and try again.', flattenErrors(parsed.error));
  const { id, ...values } = parsed.data;
  return saveRow('exercises', id, values, 'Exercise');
}

export async function deleteExerciseAction(_previous: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  return removeRow('exercises', field(formData, 'id'), 'exercise');
}
