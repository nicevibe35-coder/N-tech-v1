# N-Tech Architecture

This document describes the implemented system structure and the main architectural decisions.
For setup and operating procedures, see [PROJECT-GUIDE.md](./PROJECT-GUIDE.md).

## 1. Implementation status

The application includes authentication, profiles, courses, practice exercises, community
features, projects, moderation, Nerti AI routes, consent controls, and legal pages.
Supabase RLS and authentication must still be verified against a real Supabase project;
automated unit tests do not exercise database policies.

## 2. Request architecture

```text
Browser
  |
  | Next.js request / Server Action / API route
  v
Next.js server
  |-- middleware refreshes and gates sessions
  |-- server components query public/private data
  |-- server actions validate and mutate data
  |-- API routes validate AI requests
  v
Supabase
  |-- Auth
  |-- Postgres + RLS
  |-- Storage
  |-- RPC functions
  v
Google Gemini (optional)
```

Server Components read data with the visitor's Supabase session. Server Actions and Route
Handlers perform mutations or external provider calls. Client Components are limited to
interactive forms, practice editors, lists, consent UI, and similar behavior.

## 3. Authentication and authorization

Supabase Auth owns the browser session. `src/lib/supabase/middleware.ts` refreshes session
cookies and `src/middleware.ts` redirects signed-out users away from protected routes.
`src/lib/auth.ts` verifies the user with `auth.getUser()` and loads the matching profile.

Route protection is supplemented by:

- Zod validation in actions and API routes.
- Supabase RLS policies for table access.
- Database triggers for ownership and protected fields.
- RPC functions for privileged role changes and quota consumption.

Roles come from `public.profiles.role`, not from browser-controlled metadata or form fields.

## 4. Database boundaries

The consolidated schema defines profiles, tracks, lessons, exercises, lesson progress,
exercise attempts, coach usage, community posts/comments/likes, projects/join requests,
reports, audit entries, roles, enums, and storage policies.

Database responsibilities:

- UUID primary keys and foreign-key cascades.
- Enum and check constraints.
- Public and staff RLS policies.
- `updated_at` triggers.
- Role and authored-content protection triggers.
- Admin role-change and audit function.
- Coach quota function.

Application responsibilities:

- Input shape and length validation.
- Friendly error handling.
- Route and page redirects.
- Display state and user interactions.
- Calling RPC and table operations with the user's or server session.

RLS remains the final database authorization boundary.

## 5. Course architecture

```text
Track
  |
  +-- Lesson 1
  |     +-- Practice Exercise
  |     +-- Optional Project Exercise
  |
  +-- Lesson 2
        +-- Practice Exercise
```

The course seed is separate from the main schema:

1. `supabase-schema-and-rls.sql` creates tables and columns.
2. `courses-curriculum.sql` refreshes track and lesson content.
3. The Google profile migration adds compatibility columns for older databases.

The seed moves existing course lessons out of the active position range before republishing
curriculum rows. It does not reset user progress or attempts.

## 6. AI architecture

The Gemini routes are server-only. They:

1. Verify authentication.
2. Parse JSON and enforce size limits.
3. Load or validate the requested exercise.
4. Consume the shared Supabase-backed account quota.
5. Send the prompt and system instruction to Google Gemini.
6. Return a safe JSON response or a provider-specific HTTP error.

No service-role key is used for these routes. Gemini interactions use `store: false`.
The app does not persist coach messages or project review scores.

## 7. Practice execution

HTML and CSS checks are DOM/CSS assertions. JavaScript output checks execute learner code
in an iframe with a timeout. This is appropriate for ungraded practice, not formal code
grading or secret-answer protection.

The project-review route asks Gemini to score project submissions from 0 to 100. It does
not store the submission or return formal certification.

## 8. Module boundaries

- `src/app`: routes, layouts, metadata, middleware callback handlers, API routes.
- `src/features`: feature UI and feature-specific actions/queries.
- `src/components`: shared layout and form primitives.
- `src/lib`: configuration, auth, Supabase clients, validation, practice logic, helpers.
- `database`: repeatable schema and course seed scripts.
- `docs`: operating, architecture, and security documentation.
- `tests`: pure unit tests for logic that does not require live Supabase infrastructure.

Queries generally belong in `src/features/<feature>/queries.ts`; mutations belong in
`actions.ts`, API routes, or database RPC calls.

## 9. Security decisions

- Browser code cannot read `exercise_checks`, `coach_usage`, or privileged audit data.
- Profile role is protected by triggers and RPC authorization.
- Authored content ownership and `hidden` fields are protected.
- Password and sign-in failures use neutral messages where appropriate.
- Open redirects are blocked by `safeNextPath()`.
- Security response headers are set in `next.config.ts`.
- Avatars are constrained to an image type and size through validation and storage RLS.
- The service-role key is not required and must not be sent to the browser.

## 10. Known design limitations

- Public write endpoints do not have independent application/edge rate limiting.
- `exercise_attempts` is not currently written by the app.
- Browser practice checks are not secure grading.
- Community search and pagination are incomplete.
- The starter curriculum is limited to three tracks.
- AI output is advisory and can be wrong.
- Ads are disabled and contain no real ad-network integration.
- Legal pages are drafts and require professional review.
