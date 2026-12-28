# Set up Supabase for N-Tech
grt
This is the manual Supabase setup for the app. Use a new development Supabase project
first. Do not paste the service-role key into the app or into any `NEXT_PUBLIC_` variable.

## 1. Create the project and run the database script

1. Create a project at [supabase.com](https://supabase.com) and wait until its database is ready.
2. Open that project's **SQL Editor** and create a new query.
3. Open `database/supabase-schema-and-rls.sql` from this project, copy the entire file,
   paste it into the SQL Editor, and run it.
4. Confirm the query completes successfully. The script creates the tables, indexes,
   security functions, triggers, RLS policies, public `avatars` bucket, and starter courses.
   It ends by asking PostgREST to reload its schema.
5. Run `database/courses-curriculum.sql` to add the complete beginner curriculum:
   Web Fundamentals, HTML and CSS, and JavaScript Foundations.
6. For an existing database, run
   `database/migrations/20261227_google_oauth_profile_name.sql` once. This migration also
   adds missing course lesson/project columns and refreshes the schema cache. It is safe
   to rerun.
7. Run `database/migrations/20261228_notifications.sql` once to add notification
   preferences, notifications, and the like/comment/project/course notification triggers.

The script is designed to be safe to run again: it guards enum/table/index creation,
replaces functions, recreates its policies and triggers, and inserts seed rows only when
they do not already exist. This does not make arbitrary manual schema edits migratable:
back up production data and test any schema changes on a development project first.
Never run an unreviewed schema change on production.

If a successful run is followed by a “table not found in schema cache” error, first
confirm that the app's project URL points to this same Supabase project. Then run this in
that project's SQL Editor:

```sql
notify pgrst, 'reload schema';
```

## 2. Configure Supabase Auth

In **Authentication → URL Configuration**:

- Set **Site URL** to `http://localhost:3000` for local development.
- Add `http://localhost:3000/auth/callback` to **Redirect URLs**.
- Before deployment, add `https://YOUR_DOMAIN/auth/callback` (replace `YOUR_DOMAIN`
  with your actual host). Keep the localhost URL for local testing.

Keep email confirmation enabled for a public launch. Sign-up and password reset rely on
the `/auth/callback` route. Configure a production SMTP provider under Supabase Auth
email settings before launch; Supabase's default mailer is intended for testing and may
be rate limited. Test confirmation and password-reset links from both local and deployed
hosts.

### Enable Google sign-in

Google sign-in is handled by Supabase Auth and does not require OAuth-specific SQL.

1. In [Google Cloud Console](https://console.cloud.google.com/), create/select a project,
   configure the OAuth consent screen, and create an OAuth client ID for a **Web
   application**.
2. In that OAuth client's **Authorized redirect URIs**, add the Supabase callback URL
   shown in **Supabase → Authentication → Sign In / Providers → Google**. It has this
   form: `https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback`. Use the exact value
   shown by your Supabase project.
3. Copy the Google client ID and client secret into the Google provider settings in
   Supabase and enable Google.
4. In Supabase **Authentication → URL Configuration → Redirect URLs**, allow
   `http://localhost:3000/auth/callback` and `https://YOUR_DOMAIN/auth/callback` for
   production. The production URL must use your real host.
5. Test both **Continue with Google** buttons (sign-in and create account), including
   return-to-page redirects and the deployed domain. If Google shows an app verification
   warning, complete the OAuth consent screen's required publishing/verification steps
   for your intended audience.

Google-created profiles use Google's name metadata when available. If this project was
set up using an earlier schema, run
`database/migrations/20261227_google_oauth_profile_name.sql` once in that project's SQL
Editor to enable that profile-name behavior. Existing profiles are not modified.

## 3. Configure the app environment

From the app folder, copy `.env.example` to `.env.local`. On Windows PowerShell:

```powershell
Copy-Item .env.example .env.local
```

In the Supabase dashboard, open **Project Settings → API** (or **API Keys**) and copy
the project URL and the **anon/public** key into `.env.local`:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_ANON_PUBLIC_KEY
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_CONTACT_EMAIL=you@example.com
NEXT_PUBLIC_ADS_ENABLED=false
```

Replace the example values; do not include quotes unless required by the value. The
anon/public key is intended for browser use because database access is controlled by
RLS. Never use `service_role`/secret keys as the anon key or expose them to the browser.
This app does not require a service-role key.

N-Tech AI uses Google Gemini. To enable it, add `GEMINI_API_KEY` as a server-only
environment variable in `.env.local` and in Vercel under **Project Settings → Environment
Variables** for each deployment environment. Obtain the key from Google AI Studio; never
prefix it with `NEXT_PUBLIC_`. `GEMINI_MODEL` is optional and defaults to
`gemini-2.5-flash`; set it to a model available to your Google project if needed. Without
the key, the rest of the app works and N-Tech AI returns a configuration message.

For the deployed environment, set the same variables in the hosting provider, changing
`NEXT_PUBLIC_SITE_URL` to `https://YOUR_DOMAIN`. Redeploy after changing environment
variables.

## 4. Create the first administrator

1. Start the app and sign up using the account that should own the site.
2. Confirm the email and sign in once so the profile trigger creates the profile row.
3. In the Supabase SQL Editor, run the commented bootstrap block from the bottom of
   `database/supabase-schema-and-rls.sql` as a separate query. Replace `your_username`
   with that account's exact username.
4. Verify that the profile now has `role = 'admin'`. The block fails instead of silently
   succeeding if it does not match exactly one profile.

The normal application cannot promote itself using this bootstrap mechanism. Afterward,
manage roles in **Admin → Manage members**; the database function prevents demoting the
last administrator and records role changes.

## 5. Verify the integration

Run from the project folder:

```powershell
npm run typecheck
npm run lint
npm test
npm run build
npm run dev
```

Visit `http://localhost:3000`, then test sign-up (email and Google), confirmation, sign-in,
password reset, avatar upload, lesson completion, a blog post/comment/like/report, project
creation and join requests, and admin moderation. Use a second test account to verify
that one member cannot access another member's private actions. Also complete
`docs/RLS-CHECKLIST.md`; automated unit tests do not exercise Supabase RLS.

## Before opening the site to the public

- Replace the Supabase default test email sender with production SMTP and verify delivery.
- Configure production Auth site/redirect URLs and production environment variables.
- Review `docs/RLS-CHECKLIST.md` against the live project with test accounts.
- Review and complete the draft legal pages with qualified legal advice.
- Add rate limiting before enabling public user-generated content.
- Keep ads disabled until actual ad code and consent handling have been configured.
- Set provider budgets/alerts and monitor Gemini usage. Per-account quotas are enabled,
  but they do not prevent abuse via multiple accounts. Exercise checks are practice-only,
  and the starter course catalog is limited. See **Known limitations** in `README.md`.
