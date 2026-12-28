'use client';

import { useActionState } from 'react';
import { Button } from '@/components/ui/Button';
import { Field, TextInput } from '@/components/ui/Field';
import { FormMessage } from '@/components/ui/Alert';
import { ToastOnState } from '@/components/ui/ToastProvider';
import { initialActionState } from '@/lib/action-state';
import type { Profile } from '@/lib/types';
import {
  updateEmailAction,
  updateNotificationPreferencesAction,
  updatePasswordAction,
} from '../actions';

export function AccountSettings({
  email,
  profile,
}: {
  email: string | undefined;
  profile: Profile;
}) {
  const [emailState, emailAction, emailPending] = useActionState(updateEmailAction, initialActionState);
  const [passwordState, passwordAction, passwordPending] = useActionState(updatePasswordAction, initialActionState);
  const [preferencesState, preferencesAction, preferencesPending] = useActionState(
    updateNotificationPreferencesAction,
    initialActionState,
  );
  const preferences = profile.notification_preferences ?? {};

  return (
    <div className="mt-8 grid gap-6">
      <section className="rounded-xl border border-neutral-300 p-5">
        <h2 className="text-lg font-semibold">Email address</h2>
        <p className="mt-1 text-sm text-neutral-600">Supabase will send a confirmation link to a new address.</p>
        <form action={emailAction} className="mt-4 flex max-w-xl flex-col gap-4">
          <Field id="email" label="Email">
            <TextInput id="email" name="email" type="email" defaultValue={email ?? ''} autoComplete="email" required />
          </Field>
          <FormMessage state={emailState} />
          <ToastOnState status={emailState.status} message={emailState.status === 'idle' ? undefined : emailState.message} />
          <Button type="submit" disabled={emailPending}>{emailPending ? 'Saving…' : 'Update email'}</Button>
        </form>
      </section>

      <section className="rounded-xl border border-neutral-300 p-5">
        <h2 className="text-lg font-semibold">Password</h2>
        <form action={passwordAction} className="mt-4 flex max-w-xl flex-col gap-4">
          <Field id="password" label="New password" hint="At least 8 characters.">
            <TextInput id="password" name="password" type="password" autoComplete="new-password" minLength={8} required />
          </Field>
          <FormMessage state={passwordState} />
          <ToastOnState status={passwordState.status} message={passwordState.status === 'idle' ? undefined : passwordState.message} />
          <Button type="submit" disabled={passwordPending}>{passwordPending ? 'Saving…' : 'Change password'}</Button>
        </form>
      </section>

      <section className="rounded-xl border border-neutral-300 p-5">
        <h2 className="text-lg font-semibold">Notification preferences</h2>
        <form action={preferencesAction} className="mt-4 flex flex-col gap-4">
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" name="post_activity" defaultChecked={preferences.post_activity !== false} className="mt-1 h-4 w-4" />
            <span>Likes and comments on my blog posts</span>
          </label>
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" name="project_updates" defaultChecked={preferences.project_updates !== false} className="mt-1 h-4 w-4" />
            <span>Updates to my project join requests</span>
          </label>
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" name="course_updates" defaultChecked={preferences.course_updates !== false} className="mt-1 h-4 w-4" />
            <span>Newly published courses</span>
          </label>
          <FormMessage state={preferencesState} />
          <ToastOnState status={preferencesState.status} message={preferencesState.status === 'idle' ? undefined : preferencesState.message} />
          <Button type="submit" variant="secondary" disabled={preferencesPending}>{preferencesPending ? 'Saving…' : 'Save preferences'}</Button>
        </form>
      </section>
    </div>
  );
}
