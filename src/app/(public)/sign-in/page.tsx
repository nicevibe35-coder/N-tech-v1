import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Container } from '@/components/layout/Container';
import { Card } from '@/components/ui/Card';
import { Notice } from '@/components/ui/Alert';
import { getViewer, safeNextPath } from '@/lib/auth';
import { signInAction, signInWithGoogleAction } from '@/features/auth/actions';
import { GoogleSignInForm, SignInForm } from '@/features/auth/components/AuthForms';

export const metadata: Metadata = { title: 'Sign in' };

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const params = await searchParams;
  const next = safeNextPath(params.next, '/profile');
  if (await getViewer()) redirect(next);

  return (
    <Container className="max-w-md">
      <h1 className="text-3xl font-bold">Sign in</h1>
      <div className="mt-6 flex flex-col gap-4">
        {params.error === 'link' ? <Notice tone="strong">That link is invalid or has expired. Request a new one.</Notice> : null}
        {params.error === 'oauth' ? <Notice tone="strong">Google sign-in could not be completed. Please try again or use your email.</Notice> : null}
        <Card>
          <div className="flex flex-col gap-4">
            <GoogleSignInForm action={signInWithGoogleAction} next={next} />
            <SignInForm action={signInAction} next={next} />
          </div>
        </Card>
        <p className="text-sm">
          New here? <Link href="/sign-up" className="underline">Create an account</Link>
        </p>
      </div>
    </Container>
  );
}
