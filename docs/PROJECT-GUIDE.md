# N-Tech Project Guide

This guide describes the implemented application, its major data flows, local setup,
deployment checklist, database model, and known limitations.

## 1. Product overview

N-Tech is a Next.js learning and community platform. Its implemented areas are:

- Email/password and Google authentication.
- Public and signed-in profiles with avatars.
- Published learning tracks, lessons, quizzes, browser practice exercises, and projects.
- Per-learner lesson progress.
- A community feed with posts, comments, likes, reports, and moderation.
- Project collaboration with join requests.
- Member, moderator, and administrator roles.
- Nerti, an optional Gemini-powered learning coach.
- Consent-aware advertising hooks that are disabled by default.
- Draft legal and privacy pages.

The core principle is defense in depth:

1. The Next.js middleware and server code protect routes.
2. Zod validates user input in actions and API routes.
3. Supabase Row Level Security is the final authorization boundary.
4. Database triggers protect sensitive fields and role changes.

## 2. Technology stack

| Area | Technology |
|---|---|
| Framework | Next.js 15 App Router |
| UI | React 19, TypeScript, Tailwind CSS 4 |
| Authentication | Supabase Auth |
| Database | Supabase Postgres |
| Authorization | Postgres Row Level Security |
| Storage | Supabase Storage |
| Validation | Zod |
| AI provider | Google Gemini through `@google/genai` |
| Unit tests | Vitest, Happy DOM |
| Package manager | npm |
| Hosting target | Vercel or another Node.js host |

## 3. Repository layout

```text
database/
  supabase-schema-and-rls.sql       Tables, enums, functions, triggers, RLS, storage, seed
  courses-curriculum.sql            Complete beginner course seed
  migrations/
    20261227_google_oauth_profile_name.sql

docs/
  PROJECT-GUIDE.md                  This guide
  ARCHITECTURE.md                   System architecture and decisions
  RLS-CHECKLIST.md                  Manual database authorization tests

src/app/
  page.tsx                          Home page
  courses/                          Track and lesson routes
  community/                        Feed and post detail
  projects/                         Project board and project detail
  profile/                          Own and public profiles
  admin/                            Moderation and member management
  auth/callback/                    OAuth, verification, and recovery callback
  api/coach/                        Gemini coach endpoint
  api/courses/project-review/       Gemini project review endpoint
  sign-in/ sign-up/ forgot-password/reset-password/
  legal/                         Draft legal pages
  contact/

src/features/
  auth/ community/ courses/ exercises/ projects/ profile/
  admin/ coach/ ads/ consent/

src/components/
  layout/                        Header, footer, sidebar, navigation
  ui/                            Buttons, fields, cards, alerts

src/lib/
  auth.ts                        Viewer and role helpers
  config.ts                      Environment and site configuration
  validation.ts                  Zod schemas
  practice.ts                    Browser practice-check engine
  supabase/                      Server, browser, and middleware clients

tests/
  Unit tests for validation, consent parsing, and practice checks
```

## 4. Local setup

### 4.1 Prerequisites

- Node.js 20.9 or newer.
- npm.
- A Supabase development project.
- Optional Google Gemini API credentials.

### 4.2 Install

```powershell
npm install
Copy-Item .env.example .env.local
```

Set these public variables:

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase browser/public key. |
| `NEXT_PUBLIC_SITE_URL` | App origin, including scheme and port. |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Contact address shown in the app. |
| `NEXT_PUBLIC_ADS_ENABLED` | `true` only after ad content and consent are configured. |

Set these server variables only in a secure environment:

| Variable | Purpose |
|---|---|
| `GEMINI_API_KEY` | Enables Nerti and project review. |
| `GEMINI_MODEL` | Optional Gemini model override. |
| `SUPABASE_SERVICE_ROLE_KEY` | Not required by the MVP and should never enter browser code. |

Never commit `.env.local`, the service-role key, or a Gemini key.

### 4.3 Database setup

Run the SQL files in this order in the Supabase SQL Editor:

1. `database/supabase-schema-and-rls.sql`
2. `database/courses-curriculum.sql`
3. `database/migrations/20261227_google_oauth_profile_name.sql`
   only for an existing database that needs course fields or Google display names.

The setup script is repeatable. The course seed refreshes curriculum rows and archives
existing rows before restoring their configured positions. Learner progress and
exercise attempts are not deleted. The migration file is safe to rerun.

After any database schema change, refresh PostgREST:

```sql
notify pgrst, 'reload schema';
```

### 4.4 Authentication configuration

In Supabase:

- Set the Site URL to `http://localhost:3000`.
- Add `http://localhost:3000/auth/callback`.
- Enable email/password authentication.
- Keep email confirmation enabled for public use.
- For Google, configure the provider and the exact Supabase OAuth callback URL.
- Add the production callback URL when deploying.

### 4.5 Create the first administrator

1. Sign up and confirm the first account.
2. Run the bootstrap block in the setup SQL, replacing `your_username`.
3. Verify the profile role is `admin`.
4. Manage subsequent role changes through Admin → Manage members.

## 5. Development and verification

```powershell
npm run dev
npm run typecheck
npm run lint
npm test
npm run build
npm start
```

Use [RLS-CHECKLIST.md](./RLS-CHECKLIST.md) for manual database authorization testing.
Automated unit tests do not validate Supabase policies.

## 6. Authentication and routing

`src/lib/supabase/middleware.ts` refreshes a Supabase session on a matching request.
`src/middleware.ts` applies a first authentication gate to profile, courses,
community, projects, and admin routes.

The server-side `getViewer()` function verifies the Supabase user with `getUser()` and
loads the profile. It does not trust browser-provided role claims.

After sign-in, redirects are restricted to relative application paths. Values beginning
with `//`, containing a backslash, or targeting external hosts are rejected.

## 7. Course model

```text
tracks
  1 -> many lessons
    1 -> many exercises
lesson_progress (user_id, lesson_id)
exercise_attempts (user_id, exercise_id)
```

Tracks contain ordered lessons. Lessons contain explanatory sections, a quick quiz,
practice exercises, and optional mini-project exercises.

The beginner curriculum seeds:

- Web Fundamentals
- HTML and CSS
- JavaScript Foundations

The lesson page displays previous/next navigation and requires the learner to mark the
current lesson complete before opening the next lesson. Earlier lessons remain available.

### Practice exercises

HTML, CSS, JavaScript, and code-fragment checks run in the browser. JavaScript is
executed in a sandboxed iframe and is not a secure server-side grader.

Practice checks are useful for feedback but are not formal assessments.

### Mini-project review

A project submission is sent to Google Gemini with the project prompt. The API validates
the submission and exercise, consumes the shared account quota, asks Gemini for a numeric
score, and returns it to the browser. The code and score are not stored locally.

Project submission still unlocks the lesson because it is a private learning aid, not a
formal graded gate.

## 8. Community model

- Posts belong to profiles.
- Comments belong to posts and profiles.
- Likes use a post/user composite primary key.
- Projects belong to owners and contain stack tags.
- Join requests belong to projects and users.
- Reports explicitly target one post, comment, or project.
- Sensitive status and ownership fields are protected by triggers and RLS.

The app uses server actions for mutations. Actions validate IDs and fields, obtain the
authenticated viewer, and rely on RLS for the database authorization result.

## 9. Roles and moderation

Roles are:

- `member`: normal authenticated account.
- `moderator`: can moderate community content and reports.
- `admin`: receives moderator abilities plus member-role management and audit access.

Direct role changes are prevented. Role changes must use `set_member_role()`, which:

- Requires an authenticated administrator.
- Rejects demoting or removing the last administrator.
- Records the action in `audit_log`.

Post, comment, and project authors cannot change authorship or set `hidden`.

## 10. AI and quotas

Nerti and project review share `coach_usage`, with:

- 20 requests per rolling hour.
- 100 requests per rolling 24 hours.

The quota is maintained only through `consume_coach_quota()`. Browser clients cannot
read or modify `coach_usage`. Requests are sent to Google only after authentication,
input validation, API-key validation, and quota consumption.

Gemini interactions use `store: false`. The app does not persist coach messages or
review scores. Account quotas do not prevent abuse by creating multiple accounts.

## 11. Advertising and consent

Advertising is disabled by default. An ad slot is empty unless:

- `NEXT_PUBLIC_ADS_ENABLED=true`.
- The visitor grants advertising consent.
- Ad content is supplied in a later integration.

Consent is stored in a browser cookie. Essential cookies are not gated.

## 12. Deployment

Before production:

1. Run and verify the database scripts in a development project.
2. Complete [RLS-CHECKLIST.md](./RLS-CHECKLIST.md).
3. Add production Supabase redirect URLs.
4. Configure production SMTP for email confirmation and password reset.
5. Set production environment variables without exposing secrets.
6. Set `NEXT_PUBLIC_SITE_URL` to the production origin.
7. Configure Gemini budgets and alerts.
8. Review legal drafts with qualified legal advice.
9. Add provider-supported rate limiting and abuse controls.
10. Run typecheck, lint, tests, and build before deployment.

Example production variables:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=production-anon-public-key
NEXT_PUBLIC_SITE_URL=https://www.example.com
NEXT_PUBLIC_CONTACT_EMAIL=support@example.com
NEXT_PUBLIC_ADS_ENABLED=false
GEMINI_API_KEY=server-only-production-key
GEMINI_MODEL=configured-gemini-model
```

## 13. Known limitations

- Supabase integration must be tested against a real project.
- Public mutation endpoints have no independent edge/application rate limiting.
- Browser practice checks are not formal grades.
- `exercise_attempts` is not currently written by the application.
- Mini-project code and Gemini scores are not stored locally.
- Nerti and project review require a configured Gemini key.
- Community pagination and search are not complete.
- The starter curriculum is limited to three beginner tracks.
- The legal documents are drafts and are not legal advice.
- The default Supabase mailer is intended for testing and may be rate limited.
- The avatar bucket is public; uploads must be appropriate for public display.
