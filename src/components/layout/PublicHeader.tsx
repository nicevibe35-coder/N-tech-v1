import Link from 'next/link';
import { siteConfig } from '@/lib/config';
import { buttonClasses } from '@/components/ui/Button';

export function PublicHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-neutral-300 bg-white">
      <div className="flex min-h-16 items-center justify-between gap-3 px-3 sm:px-5">
        <Link href="/" className="text-lg font-bold tracking-tight">
          {siteConfig.name}
        </Link>
        <nav aria-label="Account" className="flex shrink-0 items-center gap-2 text-sm sm:gap-4">
          <Link href="/sign-in" className="whitespace-nowrap hover:underline">
            Sign in
          </Link>
          <Link href="/sign-up" className={buttonClasses('primary', 'whitespace-nowrap px-2 py-1.5 sm:px-4')}>
            Create account
          </Link>
        </nav>
      </div>
    </header>
  );
}
