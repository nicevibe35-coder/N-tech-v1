'use client';

import { useActionState } from 'react';
import { Button } from '@/components/ui/Button';
import { ConfirmButton } from '@/components/ui/ConfirmButton';
import { Field, TextArea, TextInput } from '@/components/ui/Field';
import { FormMessage } from '@/components/ui/Alert';
import { ToastOnState } from '@/components/ui/ToastProvider';
import { initialActionState, type ActionState } from '@/lib/action-state';

type EditorAction = (previous: ActionState, formData: FormData) => Promise<ActionState>;
type FieldSpec = {
  name: string;
  label: string;
  type?: 'text' | 'number' | 'textarea' | 'select' | 'checkbox';
  options?: string[];
  rows?: number;
  required?: boolean;
};

export function AdminEditor({
  title,
  action,
  deleteAction,
  values,
  hidden = [],
  fields,
}: {
  title: string;
  action: EditorAction;
  deleteAction?: EditorAction;
  values: Record<string, string | number | boolean | null>;
  hidden?: string[];
  fields: FieldSpec[];
}) {
  const [state, formAction, pending] = useActionState(action, initialActionState);
  const [deleteState, deleteFormAction, deleting] = useActionState(deleteAction ?? action, initialActionState);
  const errors = state.status === 'error' ? state.fieldErrors ?? {} : {};
  const id = typeof values.id === 'string' ? values.id : '';

  return (
    <div className="rounded-lg border border-neutral-300 p-4">
      <form action={formAction} className="flex flex-col gap-4">
        <h3 className="font-semibold">{title}</h3>
        {id ? <input type="hidden" name="id" value={id} /> : null}
        {hidden.map((name) => <input key={name} type="hidden" name={name} value={String(values[name] ?? '')} />)}
        {fields.map((field) => {
          const value = values[field.name];
          const error = errors[field.name];
          if (field.type === 'checkbox') {
            return (
              <label key={field.name} className="flex items-center gap-2 text-sm">
                <input type="checkbox" name={field.name} defaultChecked={value === true} className="h-4 w-4" />
                {field.label}
              </label>
            );
          }
          if (field.type === 'select') {
            return (
              <Field key={field.name} id={`${id || 'new'}-${field.name}`} label={field.label} error={error}>
                <select id={`${id || 'new'}-${field.name}`} name={field.name} defaultValue={String(value ?? '')} className="min-h-11 rounded-md border border-neutral-400 bg-white px-3" required={field.required}>
                  {(field.options ?? []).map((option) => <option key={option} value={option}>{option}</option>)}
                </select>
              </Field>
            );
          }
          if (field.type === 'textarea') {
            return (
              <Field key={field.name} id={`${id || 'new'}-${field.name}`} label={field.label} error={error}>
                <TextArea id={`${id || 'new'}-${field.name}`} name={field.name} rows={field.rows ?? 3} defaultValue={String(value ?? '')} required={field.required} />
              </Field>
            );
          }
          return (
            <Field key={field.name} id={`${id || 'new'}-${field.name}`} label={field.label} error={error}>
              <TextInput id={`${id || 'new'}-${field.name}`} name={field.name} type={field.type === 'number' ? 'number' : 'text'} defaultValue={String(value ?? '')} required={field.required} />
            </Field>
          );
        })}
        <FormMessage state={state} />
        <ToastOnState status={state.status} message={state.status === 'idle' ? undefined : state.message} />
        <Button type="submit" disabled={pending}>{pending ? 'Saving…' : 'Save'}</Button>
      </form>
      {deleteAction && id ? (
        <form action={deleteFormAction} className="mt-3 border-t border-neutral-200 pt-3">
          <input type="hidden" name="id" value={id} />
          <FormMessage state={deleteState} />
          <ToastOnState status={deleteState.status} message={deleteState.status === 'idle' ? undefined : deleteState.message} />
          <ConfirmButton message={`Delete this ${title.toLowerCase()}? This also deletes its nested content and cannot be undone.`} disabled={deleting} variant="ghost">
            {deleting ? 'Deleting…' : 'Delete'}
          </ConfirmButton>
        </form>
      ) : null}
    </div>
  );
}
