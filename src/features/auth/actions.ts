'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import type { ActionState } from '@/lib/action-state';
import { failure, genericFailure, logServerError } from '@/lib/errors';
import { flattenErrors, forgotPasswordSchema, resetPasswordSchema, signInSchema, signUpSchema } from '@/lib/validation';
import { readField } from '@/lib/forms';
import { siteConfig } from '@/lib/config';
import { safeNextPath } from '@/lib/auth';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function signUpAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = signUpSchema.safeParse({
    email: readField(formData, 'email'),
    password: readField(formData, 'password'),
    username: readField(formData, 'username'),
    displayName: readField(formData, 'displayName'),
  });
  if (!parsed.success) {
    return failure('Check the highlighted fields and try again.', flattenErrors(parsed.error));
  }
  const { email, password, username, displayName } = parsed.data;
  let hasSession = false;

  try {
    const supabase = await createSupabaseServerClient();

    // Friendly pre-check. The database trigger still guards against races.
    const { data: taken, error: usernameCheckError } = await supabase
      .from('profiles')
      .select('id')
      .eq('username', username)
      .maybeSingle();
    if (usernameCheckError) {
      return genericFailure('signUp.usernameCheck', usernameCheckError);
    }
    if (taken) {
      return failure('Please fix the highlighted fields.', { username: 'That username is taken' });
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${siteConfig.url}/auth/callback?next=/profile`,
        data: { username, display_name: displayName },
      },
    });

    if (error) {
      console.error('[signUp] Supabase sign-up failed:', error);
      const code = error.code?.toLowerCase();
      const messages: Record<string, string> = {
        weak_password: 'Choose a stronger password. Use at least 8 characters and avoid common passwords.',
        over_email_send_rate_limit: 'Too many confirmation emails have been requested. Wait a little and try again.',
        signup_disabled: 'New account registration is currently disabled.',
        user_already_exists: 'An account with this email already exists. Try signing in.',
        email_exists: 'An account with this email already exists. Try signing in.',
      };
      return failure(messages[code ?? ''] ?? 'We could not create your account. Please try again later.');
    }

    hasSession = Boolean(data.session);
  } catch (error) {
    return genericFailure('signUp', error);
  }

  // Redirect outside try/catch: redirect() works by throwing and must not be caught here.
  // With email confirmation on, there is no session yet.
  if (hasSession) redirect('/profile');
  return { status: 'success', message: 'Check your email to confirm your account, then sign in.' };
}

export async function signInAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = signInSchema.safeParse({
    email: readField(formData, 'email'),
    password: readField(formData, 'password'),
  });
  if (!parsed.success) {
    return failure('Please fix the highlighted fields.', flattenErrors(parsed.error));
  }
  const next = safeNextPath(readField(formData, 'next'), '/profile');

  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.signInWithPassword(parsed.data);
    if (error) {
      // Same message for unknown email and wrong password, so accounts cannot be guessed.
      return failure('Email or password is incorrect.');
    }
  } catch (error) {
    return genericFailure('signIn', error);
  }
  redirect(next);
}

export async function signInWithGoogleAction(formData: FormData): Promise<void> {
  const next = safeNextPath(readField(formData, 'next'), '/profile');
  let authorizationUrl: string | null = null;

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${siteConfig.url}/auth/callback?next=${encodeURIComponent(next)}`,
      },
    });

    if (error) {
      logServerError('signInWithGoogle', error);
    } else {
      authorizationUrl = data.url;
    }
  } catch (error) {
    logServerError('signInWithGoogle', error);
  }

  if (!authorizationUrl) redirect('/sign-in?error=oauth');
  redirect(authorizationUrl);
}

export async function signOutAction(): Promise<void> {
  try {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  } finally {
    revalidatePath('/', 'layout');
    redirect('/');
  }
}

export async function forgotPasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = forgotPasswordSchema.safeParse({ email: readField(formData, 'email') });
  if (!parsed.success) {
    return failure('Please fix the highlighted fields.', flattenErrors(parsed.error));
  }
  try {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.resetPasswordForEmail(parsed.data.email, {
      redirectTo: `${siteConfig.url}/auth/callback?next=/reset-password`,
    });
  } catch (error) {
    return genericFailure('forgotPassword', error);
  }
  // Always the same answer, so the form cannot reveal which emails have accounts.
  return { status: 'success', message: 'If an account exists for that email, a reset link is on its way.' };
}

export async function resetPasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = resetPasswordSchema.safeParse({
    password: readField(formData, 'password'),
    confirm: readField(formData, 'confirm'),
  });
  if (!parsed.success) {
    return failure('Please fix the highlighted fields.', flattenErrors(parsed.error));
  }
  try {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase.auth.getUser();
    if (!data.user) {
      return failure('This reset link has expired. Request a new one.');
    }
    const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
    if (error) {
      return failure('Could not update your password. Request a new link and try again.');
    }
  } catch (error) {
    return genericFailure('resetPassword', error);
  }
  redirect('/profile');
}
