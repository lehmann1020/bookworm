Live site: https://bookworm-deploy.vercel.app

The assignment writeup is in `docs/assignment-requirements.md`.

# BookWorm

BookWorm is a book browsing app. Anyone can search for books or browse them by genre and read other readers' logs. Signed-in readers can build a private library and write logs about what they read.

## Stack

- Vite, React and React Router DOM
- Supabase: Postgres, Auth, PostgREST (through `supabase-js`) and Edge Functions
- Google Books API, called only from a Supabase Edge Function
- Vercel for hosting

## Run it locally

1. Clone the repo and go into the folder.
2. Install the dependencies:

   ```
   npm install
   ```

3. Copy the example env file:

   ```
   cp .env.example .env
   ```

4. Open your Supabase project dashboard and copy two values into `.env`:
   - The project URL goes in `VITE_SUPABASE_URL`. It ends in `supabase.co` and has no `/rest/v1` on the end.
   - The publishable key goes in `VITE_SUPABASE_ANON_KEY`. The variable name says "anon", but this is the publishable key. Do not use the secret key.
5. Start the dev server:

   ```
   npm run dev
   ```

The app will not start without both values in `.env`.

## Where the secrets live

| Secret | Where it lives |
|---|---|
| Google Books API key | Only as a Supabase secret, used by the `books` Edge Function |
| Supabase URL and publishable key | The React app (`.env` locally) and Vercel environment variables |

The Google Books key is never in the React app, in a `VITE_` variable, or in the repo. The React app and Vercel get only the Supabase URL and the publishable key. `.env` is gitignored, and `.env.example` has blank values.

## Who can see what

- Libraries are private. Only the reader who owns a library can read or change it.
- Logs are public. Anyone can read them, but only the author can add, edit or delete them.
- A log has to belong to a book in that reader's library. The database enforces this with a foreign key, so a log can't point at a book the reader hasn't saved. Row Level Security handles who can read and write.

## Sign up

Email confirmation is off. Supabase's built-in email sender is too limited for a grader to sign up, so a new account works right away.

## How the live site was deployed

The class GitHub organization could not connect to the free Vercel plan. So the built files are in a separate repo, `lehmann1020/bookworm-deploy`, and Vercel serves that repo.
