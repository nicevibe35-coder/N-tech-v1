'use client';
import { useActionState } from 'react';
import { uploadAvatarAction } from '../actions';
import { initialActionState } from '@/lib/action-state';
import { Button } from '@/components/ui/Button';
import { FormMessage } from '@/components/ui/Alert';

export function AvatarForm() {
  const [state, formAction, pending] = useActionState(uploadAvatarAction, initialActionState);
  return (
    <form action={formAction} className="flex flex-col gap-3">
      <label htmlFor="avatar" className="text-sm font-medium">Profile picture (PNG, JPEG or WebP, up to 2 MB)</label>
      <input id="avatar" name="avatar" type="file" accept="image/png,image/jpeg,image/webp" className="text-sm" />
      <FormMessage state={state} />
      <div>
        <Button type="submit" variant="secondary" disabled={pending}>
          <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-4 w-4">
            <path d="M10 13V3m0 0L6.5 6.5M10 3l3.5 3.5M4 12.5v3A1.5 1.5 0 0 0 5.5 17h9a1.5 1.5 0 0 0 1.5-1.5v-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {pending ? 'Uploading…' : 'Upload picture'}
        </Button>
      </div>
    </form>
  );
}
