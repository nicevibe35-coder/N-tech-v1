// Central configuration. Read environment variables here only.

function requiredEnv(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(`Missing environment variable ${name}. Copy .env.example to .env.local.`);
  }
  return value;
}

function getSiteUrl(): string {
  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL;
  const vercelHost =
    process.env.VERCEL_ENV === 'production'
      ? process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL
      : process.env.VERCEL_URL;

  if (configuredUrl) {
    const isLocalhostOnVercel = process.env.VERCEL === '1' && new URL(configuredUrl).hostname === 'localhost';
    if (!isLocalhostOnVercel) return configuredUrl;
  }

  if (vercelHost) return `https://${vercelHost}`;
  return configuredUrl ?? 'http://localhost:3000';
}

export const siteConfig = {
  name: 'N-Tech',
  description: 'Learn web development step by step, practise in the browser, and build with other developers.',
  url: getSiteUrl(),
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? '',
} as const;

export const supabaseConfig = {
  url: (): string => requiredEnv('NEXT_PUBLIC_SUPABASE_URL', process.env.NEXT_PUBLIC_SUPABASE_URL),
  anonKey: (): string => requiredEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
} as const;

export const featureFlags = {
  // Advertising stays off unless explicitly enabled. Even then, ads need consent.
  adsEnabled: process.env.NEXT_PUBLIC_ADS_ENABLED === 'true',
} as const;

export const limits = {
  postTitle: 120,
  postBody: 1000,
  postCode: 3000,
  commentBody: 500,
  projectTitle: 120,
  projectSummary: 800,
  projectStackItems: 12,
  joinMessage: 500,
  reportReason: 500,
  avatarBytes: 2 * 1024 * 1024,
  avatarTypes: ['image/png', 'image/jpeg', 'image/webp'] as const,
  pageSize: 20,
} as const;
