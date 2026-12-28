'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireViewer } from '@/lib/auth';
import { readField } from '@/lib/forms';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const idSchema = z.string().uuid();

export async function markNotificationReadAction(formData: FormData): Promise<void> {
  const viewer = await requireViewer('/notifications');
  const id = idSchema.safeParse(readField(formData, 'notificationId'));
  if (!id.success) throw new Error('Invalid notification id.');

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from('notifications').update({ read: true }).eq('id', id.data).eq('user_id', viewer.userId);
  if (error) throw new Error(`markNotificationRead: ${error.message}`);
  revalidatePath('/notifications');
  revalidatePath('/', 'layout');
}

export async function markAllNotificationsReadAction(): Promise<void> {
  const viewer = await requireViewer('/notifications');
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from('notifications').update({ read: true }).eq('user_id', viewer.userId).eq('read', false);
  if (error) throw new Error(`markAllNotificationsRead: ${error.message}`);
  revalidatePath('/notifications');
  revalidatePath('/', 'layout');
}
