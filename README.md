# TeamSync — Project Teammate Matcher

**Tagline:** Find Your Team. Build Your Ideas. Grow Together.

## Setup & Local Execution

```bash
npm install
npm run dev
```

## Cloud Configuration (Optional)

Copy `.env.example` to `.env.local` and set your Supabase project credentials. Vite does not load `.env.example` directly:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-publishable-or-anon-key
```

Use the project root URL, not a PostgREST URL ending in `/rest/v1/`. Only a publishable/anon key belongs in a `VITE_` variable; never use a service-role/secret key in the browser. `.env.local` is ignored by Git. After changing env values, restart Vite. The sign-in page distinguishes missing/invalid environment settings from a configured Supabase connection or database/auth error.

Run the SQL files in `supabase/migrations/` in filename order inside the Supabase SQL Editor. The auth profile trigger creates a `profiles` row using the Auth user's UUID; it creates a `student_profiles` row for password signup when the required academic fields are present. Phone OTP users receive a base profile and are prompted to complete those fields in My Profile. Their Auth phone is accepted without an email address. Auth, profile, and skill records are persisted to Supabase (`profiles`, `student_profiles`, and `student_skills`). Other workspace state such as projects, applications, teams, tasks, and messages still uses browser local storage.

To enable phone OTP, enable **Authentication → Providers → Phone** in Supabase and configure an SMS provider (for example Twilio, MessageBird, Vonage, or TextLocal). The app sends codes over SMS by default and verifies the 6-digit code against the phone number in E.164 format, including its country code.

To load the reusable sample dataset, first create Auth users for `aarav.sharma@example.edu`, `priya.nair@example.edu`, `rohan.verma@example.edu`, and `ananya.rao@example.edu`, then run `supabase/seed.sql` in the SQL Editor. Seeded records appear under **Table Editor** in `profiles`, `student_profiles`, `student_skills`, `projects`, `tasks`, and `task_assignments`. Auth identities themselves appear under **Authentication → Users**; the seed does not create Auth users or passwords.

For server-side Gemini AI matching, deploy `supabase/functions/ai-match/index.ts` and set `GEMINI_API_KEY` via `supabase secrets set GEMINI_API_KEY=...`.
