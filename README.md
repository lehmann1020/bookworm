# BookWorm

BookWorm is a book browsing app. Anyone can search for books, browse by genre and read other readers' logs. Signed-in readers can build a private library and write logs about what they read.

![BookWorm home page](./docs/screenshot.png)

**Live site:** https://bookworm-deploy.vercel.app

## Features

- Search books and browse by genre (data from the Google Books API)
- Sign up and log in with email
- A private library per reader, with a reading status for each book
- Public logs: readers write, edit and delete logs on books in their library, and anyone can read them
- Signed-in-only and guest-only routes, plus a 404 page

## Tech stack

- **Front end:** Vite, React 19, React Router
- **Back end:** Supabase (Postgres, Auth, auto-generated REST API through `supabase-js`, Edge Functions)
- **External API:** Google Books, called only from a Supabase Edge Function (`supabase/functions/books`), so the API key never reaches the browser
- **Hosting:** Vercel

## Who can see what

- Libraries are private. Only the reader who owns a library can read or change it.
- Logs are public to read, but only the author can add, edit or delete them.
- A log must belong to a book in that reader's library, enforced by a foreign key. Row Level Security policies control who can read and write each table.

## Run it locally

1. Clone the repo and install dependencies:

   ```sh
   npm install
   ```

2. Copy the example env file and fill in your own Supabase project's values:

   ```sh
   cp .env.example .env
   ```

   - `VITE_SUPABASE_URL`: the project URL (ends in `supabase.co`, no `/rest/v1`)
   - `VITE_SUPABASE_ANON_KEY`: the publishable key (never the secret key)

3. Start the dev server:

   ```sh
   npm run dev
   ```

The database schema is in `supabase/migrations`. The Google Books key lives only as a Supabase secret used by the `books` Edge Function.

## Deployment

The app is deployed on Vercel. The built files are served from a separate repo, `lehmann1020/bookworm-deploy`, because the class GitHub organization couldn't connect to the free Vercel plan.

## About this project

Built as an assessment project for Code Platoon's software engineering program. Planning notes are in `docs/`.
