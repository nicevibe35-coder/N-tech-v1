import type { ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'secondary' | 'ghost';

const variants: Record<Variant, string> = {
  primary: 'bg-black text-white border-black hover:bg-neutral-800',
  secondary: 'bg-white text-black border-black hover:bg-neutral-100',
  ghost: 'bg-transparent text-black border-transparent hover:underline',
};

export function buttonClasses(variant: Variant = 'primary', extra = ''): string {
  return [
    'inline-flex items-center justify-center gap-2 rounded-md border px-4 py-2 text-sm font-medium',
    'transition-[color,background-color,border-color,box-shadow,transform] duration-200 ease-out',
    'active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:transform-none',
    variants[variant],
    extra,
  ].join(' ');
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
}

export function Button({ variant = 'primary', className = '', type = 'button', ...props }: ButtonProps) {
  return <button type={type} className={buttonClasses(variant, className)} {...props} />;
}
