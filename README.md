# N-Tech

A learning and community site: free courses (HTML, CSS, JavaScript, React and more), browser-side practice
exercises, a community feed, a projects board with join requests, and a moderation area.

Built with Next.js 15 (App Router), React 19, TypeScript (strict), Tailwind CSS v4, Supabase (Auth, Postgres
with Row Level Security, Storage) and Zod. Authentication supports email/password and Google OAuth. The design
is black and white with greys.

> **Status:** Setup and local checks are documented below. The SQL still needs to be run
> and verified in your own Supabase project; complete the manual RLS checklist before launch.

## 1. Requirements

- Node.js 20.9 or newer (Next.js 15 requires it). Check with `node -v`.
- npm (comes with Node).
- A Supabase project (free tier is fine). Use a **development** project first.
- Optional: a Git repository and a Vercel account for deployment.

## 2. Install

```bash
cd ntech-next
npm install
cp .env.example .env.local
```

Open `.env.local` and fill in:

| Variable | Where to find it | Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API | Public, safe for the browser. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Project Settings → API | Public anon key. Not the service-role key. |
| `NEXT_PUBLIC_SITE_URL` | Your address | `http://localhost:3000` locally; your real domain in production. |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Your choice | Shown on the contact page. |
| `NEXT_PUBLIC_ADS_ENABLED` | Your choice | Keep `false`. Ads only show when true and the visitor allows advertising cookies. |
| `GEMINI_API_KEY` | Google AI Studio | Server-only Gemini API key used by N-Tech AI. Never add a `NEXT_PUBLIC_` prefix; add it to Vercel Environment Variables for deployments. |
| `GEMINI_MODEL` | Gemini model name | Defaults to `gemini-2.5-flash`; set a model enabled for your Google project if needed. |

Never put `SUPABASE_SERVICE_ROLE_KEY` in a `NEXT_PUBLIC_` variable. This project does not use it.

## 3. Set up Supabase

For a step-by-step checklist of the dashboard settings, environment variables, admin
bootstrap and launch checks, see [SUPABASE-SETUP.md](./SUPABASE-SETUP.md).

### 3a. Create the database

1. In Supabase, open **SQL Editor**, create a new query.
2. Paste the whole of `database/supabase-schema-and-rls.sql` and run it.
3. The script is designed to be safe to re-run.
   This also adds the `posts.title` column used by community post titles; existing posts remain
   readable and will show a short title derived from their first body line until edited.
   The script also asks PostgREST to reload its schema cache. If the app still reports that a table
   such as `tracks`, `projects` or `posts` is missing from the schema cache, verify the SQL editor
   ran successfully against the same Supabase project configured in `.env.local`, then run
   `NOTIFY pgrst, 'reload schema';` in that project's SQL Editor.
4. Run `database/migrations/20261228_notifications.sql` for notifications and account preferences.

This creates the tables, Row Level Security policies, helper functions, the `avatars` storage bucket and
starter course content.

### 3a.1. Load the complete beginner curriculum

After the schema finishes, run `database/courses-curriculum.sql` in the same Supabase SQL Editor.
It adds the structured lesson template, quizzes, coding exercises, and required mini-projects for
Web Fundamentals, HTML/CSS, and JavaScript. Re-run it safely to refresh those course lessons.
Project submissions are sent to Google Gemini for a private score; configure `GEMINI_API_KEY`.

### 3b. Configure Auth

In **Authentication → URL Configuration**:

- **Site URL:** `http://localhost:3000` for development (your domain later).
- **Redirect URLs:** add `http://localhost:3000/auth/callback` and, for production,
  `https://your-domain/auth/callback`.

Email confirmation is on by default in Supabase. Keep it on for real users. Sign-up sends a confirmation
email; password reset emails link to `/auth/callback`.

### 3c. Create the first admin

1. Sign up through the site with your account, and confirm the email.
2. In the SQL Editor, run the block at the bottom of the schema file, replacing `your_username`:

```sql
begin;
select set_config('app.allow_role_change', 'on', true);
update public.profiles set role = 'admin' where username = 'your_username';
commit;
```

Only run this manually. Do not expose it to the app. Later admins can be set from **Manage members**.

## 4. Check the code

Run these in order from the project folder. Fix anything that fails before continuing.

```bash
npm run typecheck   # TypeScript, strict mode
npm run lint        # ESLint (Next.js rules)
npm test            # Vitest unit tests (validation, practice checks, consent)
npm run build       # production build
npm run dev         # local server at http://localhost:3000
```

Then work through `docs/RLS-CHECKLIST.md` by hand in your development Supabase project. The unit tests do not
test Row Level Security.

## 5. Use it locally

1. Open `http://localhost:3000`.
2. Create an account, confirm the email, and sign in.
3. Signed-out visitors who open **Courses**, **Blog**, **Projects** or **Profile** are redirected to sign in and returned to their requested page afterward.
4. Open **Courses**, complete the quiz and coding work in a lesson, and submit its required project
   when shown to unlock the next lesson. Earlier lessons remain available.
5. Post in **Blog**, create a project, request to join from a second account.
6. As the admin, open **Manage courses**, **Moderation / reports**, and **Manage users**.

## 6. Deploy

1. Push the project to GitHub.
2. Import it in Vercel. Add the same environment variables (with your production `NEXT_PUBLIC_SITE_URL`).
3. In Supabase, add the production redirect URL (section 3b).
4. Redeploy and test sign-up, password reset and sign-in on the live address.

## 7. Project layout

```
database/supabase-schema-and-rls.sql   Schema, RLS, functions, storage, starter seed data
database/courses-curriculum.sql        Web fundamentals, HTML/CSS, JavaScript lessons and projects
docs/ARCHITECTURE.md                   Decisions, phases and open questions
docs/RLS-CHECKLIST.md                  Manual security checks for the database
database/migrations/                   Incremental database migrations
src/app/                               Routes (pages, layouts, auth callback, legal pages)
src/features/                          auth, courses, exercises, community, projects,
                                       profile, admin, consent, ads
src/components/                        Shared UI and layout
src/lib/                               Config, validation, Supabase clients, auth helpers,
                                       practice checks, consent parsing
tests/                                 Vitest unit tests
```

## 8. Security notes

- Every server action checks the signed-in user, validates input with Zod, and relies on RLS as the final check.
- Roles are changed only through `set_member_role()`, which checks admin rights, protects the last admin and writes the audit log.
- Post, comment and project authors cannot change who wrote them or set `hidden`; only staff can.
- Redirects after sign-in accept only relative paths on this site.
- Sign-in and password-reset messages do not reveal whether an email has an account.
- Security headers are set in `next.config.ts`.
- The browser code-running exercise (JavaScript) runs in a sandboxed iframe with no access to the site. It is for practice only and is **not** a secure grader.

## 9. Known limitations

- **Supabase integration not verified here.** Run the SQL and complete the manual RLS
  checks against your own development project before launch.
- **Rate limiting for public user-generated content is not implemented.** N-Tech AI has a Supabase-backed per-account quota, but add broader abuse controls before public launch.
- **Course content currently covers beginner Web Fundamentals, HTML/CSS, and JavaScript.** React, Vue, Angular, Node, Next, Firebase, deployment, and Three.js are not included in this curriculum.
- **Practice checks are not graded.** Graded checks would need a server-side sandbox; answer keys are stored in `exercise_checks`, which the browser cannot read.
- **Mini-project scores are private, score-only Gemini reviews, not secure formal grades.** The learner's code is sent to Google for review and is not stored by the app. A submitted project unlocks its lesson regardless of score.
- **`exercise_attempts` is not written** by any code yet.
- **Blog pagination** is not yet added.
- **N-Tech AI coach and project reviews:** signed-in learners can use Gemini through server-side routes. Messages, recent chat context, and submitted project code are sent to Google for inference; the app does not store these interactions or project scores. N-Tech AI and project reviews share a Supabase-backed account quota of up to 20 requests per hour and 100 per 24 hours. Configure provider budgets and monitor usage; account quotas do not prevent abuse via multiple accounts.
- **Ads:** `AdSlot` is ready but not placed on any page, and it renders nothing without ad code and consent.
- **Legal pages are drafts.** They are not reviewed or certified. A qualified legal professional must review and complete them (placeholders are marked in square brackets).
- **Email delivery** depends on your Supabase email settings. The default Supabase mailer is for testing only and is rate-limited.
- **Avatars** are stored in a public bucket so the public image URL works. Do not upload anything you would not publish.

## 10. Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm start` | Run the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript without emitting files |
| `npm test` | Unit tests once |

## 11. Detailed documentation

- [Project guide](./docs/PROJECT-GUIDE.md) - setup, architecture, data flows, deployment, and limitations.
- [Architecture](./docs/ARCHITECTURE.md) - implementation decisions and module boundaries.
- [Supabase setup](./SUPABASE-SETUP.md) - dashboard, Auth, database, and first-admin setup.
- [RLS checklist](./docs/RLS-CHECKLIST.md) - manual security verification with test accounts.
