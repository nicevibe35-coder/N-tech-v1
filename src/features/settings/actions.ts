'use server';

import { revalidatePath } from 'next/cache';
import type { ActionState } from '@/lib/action-state';
import { getViewer } from '@/lib/auth';
import { failure, friendlyDbMessage } from '@/lib/errors';
import { readField } from '@/lib/forms';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { emailSchema, flattenErrors, passwordSchema } from '@/lib/validation';
import { z } from 'zod';

export async function updateEmailAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const viewer = await getViewer();
  if (!viewer) return failure('Sign in to update your account.');
  const parsed = emailSchema.safeParse(readField(formData, 'email'));
  if (!parsed.success) return failure('Enter a valid email address.', { email: parsed.error.issues[0]?.message ?? 'Enter a valid email address.' });
  if (parsed.data === viewer.email) return failure('That is already your account email.');

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.updateUser({ email: parsed.data });
  if (error) {
    console.error('[updateEmail]', error);
    if (error.code === 'email_exists' || error.code === 'user_already_exists') return failure('That email is already in use.');
    if (error.code === 'over_email_send_rate_limit') return failure('Too many email changes. Wait a little and try again.');
    return failure('Could not update your email. Please try again.');
  }
  revalidatePath('/settings');
  return { status: 'success', message: 'Check your new email for a confirmation link.' };
}

export async function updatePasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const viewer = await getViewer();
  if (!viewer) return failure('Sign in to update your account.');
  const parsed = passwordSchema.safeParse(readField(formData, 'password'));
  if (!parsed.success) return failure('Choose a valid password.', { password: parsed.error.issues[0]?.message ?? 'Choose a valid password.' });

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data });
  if (error) {
    console.error('[updatePassword]', error);
    return failure(error.code === 'weak_password' ? 'Choose a stronger password.' : 'Could not update your password. Please try again.');
  }
  return { status: 'success', message: 'Password updated.' };
}

const preferencesSchema = z.object({
  post_activity: z.boolean(),
  project_updates: z.boolean(),
  course_updates: z.boolean(),
});

export async function updateNotificationPreferencesAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const viewer = await getViewer();
  if (!viewer) return failure('Sign in to update your preferences.');
  const parsed = preferencesSchema.safeParse({
    post_activity: formData.get('post_activity') === 'on',
    project_updates: formData.get('project_updates') === 'on',
    course_updates: formData.get('course_updates') === 'on',
  });
  if (!parsed.success) return failure('Could not save your notification preferences.', flattenErrors(parsed.error));

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from('profiles').update({ notification_preferences: parsed.data }).eq('id', viewer.userId);
  if (error) {
    console.error('[updateNotificationPreferences]', friendlyDbMessage(error));
    return failure('Could not save your notification preferences. Please try again.');
  }
  revalidatePath('/settings');
  return { status: 'success', message: 'Notification preferences saved.' };
}
