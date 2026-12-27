'use client';
import { useActionState } from 'react';
import Link from 'next/link';
import { initialActionState, type ActionState } from '@/lib/action-state';
import { Field, TextInput } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';
import { FormMessage } from '@/components/ui/Alert';

type FormAction = (prev: ActionState, formData: FormData) => Promise<ActionState>;

function useForm(action: FormAction) {
  return useActionState(action, initialActionState);
}

export function SignInForm({ action, next }: { action: FormAction; next: string }) {
  const [state, formAction, pending] = useForm(action);
  const errors = state.status === 'error' ? state.fieldErrors ?? {} : {};
  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="next" value={next} />
      <Field id="email" label="Email" error={errors.email}>
        <TextInput id="email" name="email" type="email" autoComplete="email" required aria-invalid={Boolean(errors.email)} />
      </Field>
      <Field id="password" label="Password" error={errors.password}>
        <TextInput id="password" name="password" type="password" autoComplete="current-password" required aria-invalid={Boolean(errors.password)} />
      </Field>
      <FormMessage state={state} />
      <Button type="submit" disabled={pending}>{pending ? 'Signing in…' : 'Sign in'}</Button>
      <p className="text-sm">
        <Link href="/forgot-password" className="underline">Forgot your password?</Link>
      </p>
    </form>
  );
}

export function GoogleSignInForm({
  action,
  next = '/profile',
}: {
  action: (formData: FormData) => Promise<void>;
  next?: string;
}) {
  return (
    <div className="flex flex-col gap-4">
      <form action={action}>
        <input type="hidden" name="next" value={next} />
        <Button type="submit" variant="secondary" className="w-full">
          <svg aria-hidden="true" viewBox="0 0 20 20" className="h-5 w-5">
            <path fill="#4285F4" d="M19.6 10.23c0-.68-.06-1.36-.18-2.02H10v3.83h5.39a4.62 4.62 0 0 1-2 3.03v2.48h3.24c1.9-1.75 2.97-4.34 2.97-7.32Z" />
            <path fill="#34A853" d="M10 20c2.7 0 4.97-.9 6.63-2.45l-3.24-2.48c-.9.61-2.04.97-3.39.97-2.6 0-4.8-1.76-5.59-4.13H1.06v2.56A10 10 0 0 0 10 20Z" />
            <path fill="#FBBC05" d="M4.41 11.91a6.01 6.01 0 0 1 0-3.82V5.53H1.06a10 10 0 0 0 0 8.94l3.35-2.56Z" />
            <path fill="#EA4335" d="M10 3.96c1.47 0 2.78.5 3.82 1.52l2.87-2.87A9.58 9.58 0 0 0 10 0a10 10 0 0 0-8.94 5.53l3.35 2.56C5.2 5.72 7.4 3.96 10 3.96Z" />
          </svg>
          Continue with Google
        </Button>
      </form>
      <div className="flex items-center gap-3 text-xs text-neutral-500" aria-hidden="true">
        <span className="h-px flex-1 bg-neutral-200" />
        <span>or continue with email</span>
        <span className="h-px flex-1 bg-neutral-200" />
      </div>
    </div>
  );
}

export function SignUpForm({ action }: { action: FormAction }) {
  const [state, formAction, pending] = useForm(action);
  const errors = state.status === 'error' ? state.fieldErrors ?? {} : {};
  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      <Field id="displayName" label="Display name" error={errors.displayName}>
        <TextInput id="displayName" name="displayName" autoComplete="name" required maxLength={60} aria-invalid={Boolean(errors.displayName)} aria-describedby={errors.displayName ? 'displayName-error' : undefined} />
      </Field>
      <Field id="username" label="Username" hint="3 to 30 letters, numbers or underscores." error={errors.username}>
        <TextInput id="username" name="username" autoComplete="username" required maxLength={30} aria-invalid={Boolean(errors.username)} aria-describedby={['username-hint', errors.username ? 'username-error' : undefined].filter(Boolean).join(' ')} />
      </Field>
      <Field id="email" label="Email" error={errors.email}>
        <TextInput id="email" name="email" type="email" autoComplete="email" required aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'email-error' : undefined} />
      </Field>
      <Field id="password" label="Password" hint="At least 8 characters." error={errors.password}>
        <TextInput id="password" name="password" type="password" autoComplete="new-password" required minLength={8} aria-invalid={Boolean(errors.password)} aria-describedby={['password-hint', errors.password ? 'password-error' : undefined].filter(Boolean).join(' ')} />
      </Field>
      <FormMessage state={state} />
      <Button type="submit" disabled={pending}>{pending ? 'Creating account…' : 'Create account'}</Button>
    </form>
  );
}

export function ForgotPasswordForm({ action }: { action: FormAction }) {
  const [state, formAction, pending] = useForm(action);
  const errors = state.status === 'error' ? state.fieldErrors ?? {} : {};
  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      <Field id="email" label="Email" error={errors.email}>
        <TextInput id="email" name="email" type="email" autoComplete="email" required aria-invalid={Boolean(errors.email)} />
      </Field>
      <FormMessage state={state} />
      <Button type="submit" disabled={pending}>{pending ? 'Sending…' : 'Send reset link'}</Button>
    </form>
  );
}

export function ResetPasswordForm({ action }: { action: FormAction }) {
  const [state, formAction, pending] = useForm(action);
  const errors = state.status === 'error' ? state.fieldErrors ?? {} : {};
  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      <Field id="password" label="New password" hint="At least 8 characters." error={errors.password}>
        <TextInput id="password" name="password" type="password" autoComplete="new-password" required minLength={8} aria-invalid={Boolean(errors.password)} />
      </Field>
      <Field id="confirm" label="Confirm new password" error={errors.confirm}>
        <TextInput id="confirm" name="confirm" type="password" autoComplete="new-password" required aria-invalid={Boolean(errors.confirm)} />
      </Field>
      <FormMessage state={state} />
      <Button type="submit" disabled={pending}>{pending ? 'Saving…' : 'Save new password'}</Button>
    </form>
  );
}
