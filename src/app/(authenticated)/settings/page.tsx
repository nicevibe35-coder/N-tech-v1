import type { Metadata } from 'next';
import { Container } from '@/components/layout/Container';
import { requireViewer } from '@/lib/auth';
import { AccountSettings } from '@/features/settings/components/AccountSettings';

export const metadata: Metadata = { title: 'Settings' };

export default async function SettingsPage() {
  const viewer = await requireViewer('/settings');
  if (!viewer.profile) throw new Error('Your profile could not be loaded.');
  return (
    <Container className="max-w-3xl">
      <h1 className="text-3xl font-bold">Settings</h1>
      <p className="mt-2 text-neutral-700">Manage your account and notification preferences.</p>
      <AccountSettings email={viewer.email} profile={viewer.profile} />
    </Container>
  );
}
