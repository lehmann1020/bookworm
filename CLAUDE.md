# CLAUDE.md

## Status

BookWorm is a graded assessment project (see `README.md` and `docs/assignment-requirements.md` for the full spec and rubric). The Vite app has its public pages (Home, Search, Genre, Book, NotFound) and auth (sign up, log in, log out, session kept on refresh) built, with the nav bar, route guards and API service files in place. My Library (`/library`) is built too, so every route has a real page. The database migrations (`profiles`, `library_items`, `logs`, and a revoke on `rls_auto_enable`) and the `books` Edge Function are done. The app is done and live at https://bookworm-deploy.vercel.app.

Planning docs live in `docs/planning/` (user stories, page access table, 8-questions brief, wireframes PNGs). Check them before designing pages or flows.

## Stack

Vite + React + React Router DOM on Vercel; Supabase (Postgres, Auth, PostgREST via `supabase-js`, Edge Functions); Google Books API as the only third-party API. No WebSockets, Realtime, Redis, or caching.

## Commands

- `npm install`: install dependencies.
- `npm run dev`: Vite dev server. Needs `.env` copied from `.env.example` with the public Supabase URL and anon key; `supabase.js` throws without them.
- `npm run build`: production build to `dist/`.
- `npm run preview`: serve the built `dist/`.
- `npm run lint`: `oxlint`. It also scans `supabase/functions`.
- There is no test script yet.
- `supabase migration new <name>`: create a migration file (use the `new-migration` skill).
- `supabase db push --dry-run`, then `supabase db push`: apply migrations after approval. Needs `supabase link` or `SUPABASE_DB_PASSWORD` set by the user, never written to a file.
- `supabase functions deploy books --no-verify-jwt`: deploy the Edge Function (anonymous-callable).

## Layout

- `src/components/`: shared components: `Layout` and `NavBar` (the nav wraps every route), the `RequireAuth` and `RequireGuest` route guards, `BookGrid`, `BookCard`, `BookCover`, `LogList`, `LogForm`, `LibraryControls`, `LibraryCard`, `StatusSelect`, `ConfirmInline` and `FormField`.
- `src/pages/`: one page per route (Home, Search, Genre, Book, Library, Login, Signup, NotFound).
- `src/services/`: API files.
  - `supabase.js`: the Supabase client. Uses only the public URL and anon key.
  - `booksApi.js`: the only file that calls the `books` Edge Function (home, genre, search, book). Works logged out.
  - `bookwormApi.js`: the Supabase table calls. It has `getBookLogs` (`logs` plus `profiles(display_name)`) and `getMyProfile` (own `display_name`). It also has the `library_items` calls (the reader's own row only) and the log writes (add, edit, delete).
- `src/state/`: `AuthContext.jsx`, the session provider with a `loading` flag. Guards wait for it before redirecting.
- `public/`: static assets (favicon).
- `supabase/migrations/`: SQL migrations (profiles, library_items, logs, rls_auto_enable revoke).
- `supabase/functions/books/`: the Edge Function. `index.ts` is the handler, `validate.ts` checks input, `google.ts` calls Google Books, `shape.ts` shapes the response.
- `supabase/config.toml`: Supabase CLI config (`verify_jwt = false` for `books`).

## Architecture constraints (non-negotiable)

- **Google Books is only called from Supabase Edge Functions**, never from the browser. The function must be anonymous-callable, validate input (missing/oversized query, out-of-range page), return a shaped response (https covers, missing cover/description handled), handle upstream errors/429/timeouts with meaningful errors, and set CORS.
- **The Google Books API key lives only in Supabase secrets.** Never in client code, any `VITE_` variable, the repo, git history, prompts, or MCP config. Vercel env holds only the public Supabase URL and anon key. `.env` is gitignored; keep `.env.example` with no real values.
- **Authorization is Row Level Security**, not hidden buttons. Tables: `profiles`, `library_items`, `logs`, all with RLS enabled.
  - `library_items`: owner-only for every command (libraries are private).
  - `logs`: publicly readable (anon + authenticated), writable only by owner. A log must reference its author's library item via a composite foreign key `(user_id, book id)` with `ON DELETE CASCADE`; an RLS subquery alone is not enough.
  - `profiles`: show display name only, never email.
- Book page `/books/:id` must work on direct visit/refresh; Vercel needs a rewrite for React Router deep links.
- Search is by title only. Genres: Adventure, Technology, Horror, Sci-Fi, Fiction, Non-Fiction. Home shows "technology" books. Every book list needs a "Load More" button. Search term and genre stay in the URL.
- Library routes redirect logged-out visitors to login; login/signup are for signed-out users only.

## Database workflow

- Schema changes go through the `new-migration` skill (`.claude/skills/new-migration`): migration file in `supabase/migrations/` → user approval → `supabase db push` → `rls-auditor` subagent → commit. The Supabase MCP (`.mcp.json`) is **read-only by design**; never change schema through it.
- Run the `rls-auditor` subagent after any table, policy, constraint, trigger, or FK change.

## Prompt records and hooks (do not touch)

`.claude/settings.json` wires hooks that write every prompt to `prompt-records/` and append context-window status on Stop (`.claude/hooks/*`). Never edit, disable, delete, or rewrite the hooks, the statusline, or `prompt-records/` (tampering is an automatic fail). Commit `prompt-records/` as-is. Never put secrets in prompts.

## Decisions
These rules are for the Edge Functions.
- Measured with curl `--data-urlencode` (2026-10-25): `intitle:"Dune"` 0, `Dune` 363, `"Dune"` 363; `subject:technology` 0, `technology` 658; `subject:horror` 0, `horror` 356. So neither `intitle:` nor `subject:` is used.
- Title search sends the reader's text as a quoted phrase, `"<what the reader typed>"`, with no `intitle:`. Quotes are stripped from their text first, so they can't close the phrase and add operators like `inauthor:`. Because a plain phrase also matches authors and descriptions, the function then drops every book whose title does not contain the typed text, ignoring capital letters, accents (`pokemon` matches `Pokémon`) and straight vs curly apostrophes. That keeps search title-only.
- Fiction vs Non-Fiction: Google splits "non-fiction" into "non" + "fiction", so plain `fiction` also returns non-fiction books. The function checks each book's Google categories (hyphens and spaces ignored, so "Non-Fiction" = "Nonfiction"): Fiction keeps a book only if a category contains "fiction" but not "nonfiction" (e.g. "Juvenile Fiction"); Non-Fiction drops a book whose category is fiction. Books with no categories are kept on both pages, so a few mismatches can still get through.
- `hasMore` comes from Google's page before these filters, so Load more keeps moving. A search, Fiction, or Non-Fiction page can return `items: []` with `hasMore: true`; the front end must not treat that as "no results" and should still show Load more.
- Genres and Home send plain words, no `subject:`: Adventure `adventure`, Technology `technology`, Horror `horror`, Sci-Fi `"science fiction"`, Fiction `fiction`, Non-Fiction `nonfiction`. Home is `technology`. Tradeoff: a plain word can match a book that only mentions it in the description, so genre pages are looser than a real subject filter. Accepted because `subject:` returns nothing.
- Load more asks for 20 books at a time and stops after page 24.

## Database decisions
- `profiles.id` references `auth.users(id)`. It is readable by everyone and holds only a display name (required, 1–40 characters, trimmed, not unique). A trigger on `auth.users` creates the row from the `display_name` signup metadata and aborts signup if it is missing. The email is never used. The signup form must send `display_name` in `options.data`.
- `library_items` and `logs` reference `profiles(id)` with `on delete cascade`. Primary keys are uuid. `volume_id` is the Google Books id (text).
- `library_items`: `unique (user_id, volume_id)`. Status is `want_to_read`, `reading`, or `finished`. A reader can change only `status` on an existing row. `anon` has no access.
- `logs` (migration 3): composite FK `(user_id, volume_id)` references `library_items (user_id, volume_id)` on delete cascade, plus a separate FK from `logs.user_id` to `profiles(id)` so the book page can embed the display name. A reader can write several logs per book. Only `body` and `rating` (1–5, optional) are editable. Public read, owner-only write.
- The library stores no title or cover. The library page gets them from the Edge Function, loading 20 at a time with at most about 4 requests in flight. A 429 gets one retry in the function, then a per-card "Details unavailable" with Retry.
- `public.rls_auto_enable()` (a project helper) has `EXECUTE` revoked from `public`, `anon` and `authenticated`. Leave it alone.

## Front-end decisions
- `src/hooks/useBookList.js` is the one list hook for Home, Search and Genre: `useBookList(fetchPage, deps, enabled)`. It returns `books, page, hasMore, loading, error, loaded, loadMore, retry`. `src/state/` stays for the login session only.
- Stale responses are ignored with a request counter that is bumped on every fetch, input change and unmount. Load more dedupes by book id.
- The empty state shows only when a page has loaded with no items and `hasMore` is false. An empty page with `hasMore: true` shows a hint and keeps Load more.
- A 429 is detected from `err.code === 'RATE_LIMITED'` (or status 429) and shows "try again in a few seconds". Errors always offer Retry. A 502/504 shows the function's own message; "check your connection" is only for a network failure (`REQUEST_FAILED`).
- `BookGrid` renders the list states and Load more for every page; `BookCard` handles a missing cover or author.
- Styling is plain CSS in `src/index.css`: dark background, covers as the main visual. The wireframe's hand-drawn look is not copied. The nav bar comes after Home.
- Search keeps the term in `?q=` (the URL is the source of truth) and pushes a history entry per search. Empty or whitespace input and terms over 100 characters are blocked in the form with a message and never call the function; there is no `maxLength`, so a long paste gets a message instead of being cut. With no `q` it fetches nothing and shows a prompt. It reuses `useBookList` (deps `[q]`, `enabled`) and `BookGrid`.
- Genres live in `src/genres.js` (slug + name; `findGenre` lowercases the slug, so `/genre/Horror` opens Horror and the lowercased slug is what goes to the function and the hook deps). An unknown genre renders `NotFound` in place with no request and no redirect. The page shows six genre chips with `aria-current` on the current one.
- The book page loads its book (`useBook`, via `booksApi`) and its logs (`useBookLogs`, via `bookwormApi.getBookLogs`: `logs` plus `profiles(display_name)` only, 50 newest) in separate hooks, so a logs failure never hides the book. The logs request starts only after the book has loaded. `NOT_FOUND`/`INVALID_ID` shows "Book not found." with no Retry; other errors use the shared messages in `src/hooks/bookErrors.js` and keep Retry.
- Auth stays in `src/state/AuthContext.jsx` (`session, user, displayName, loading, signUp, signIn, signOut`). The display name is read from the reader's own `profiles` row (`bookwormApi.getMyProfile`), falling back to "Account"; the email is never shown. A signup that returns no session shows "Check your email" and is not treated as logged in; an obfuscated duplicate (`identities: []`) is mapped to "already exists". Error text comes from `src/services/authErrors.js`; raw Supabase messages are never shown.
- `Layout` (skip link + `NavBar`) wraps every route. `RequireAuth` sends `state.from` to `/login`; login, signup and `RequireGuest` all go to that path if it is a same-origin path (one leading "/", not "//" or "/\"), else `/library`. The nav shows no auth links while `loading`, so "Log in" never flashes.
- Library reads and writes are always scoped to the reader's own `user_id` and `volume_id`, and the Book page reads only that one row (`useLibraryItem`, started once the book is loaded and the reader is known; nothing is read when logged out). Updates are pessimistic: the saved value shows only after the server confirms, and a write that changes no rows is reported as an error. Removing a book asks first (inline panel).
- `logs.user_id` has no default, so a new log is inserted with the reader's `user_id`; RLS requires it to equal the signed-in reader. After any log change the list is re-fetched (`useBookLogs` retry), so the cascade after removing a book (only that reader's logs) shows up. Edit and Delete appear only on the reader's own rows: UX only, RLS is the real authorization.
- My Library reads its list (`getMyLibraryPage`: `volume_id, status, created_at`, 20 per page with one extra row to detect more) with no `user_id` filter, because RLS is the authorization; the status change and remove calls stay scoped by `user_id` + `volume_id`. It reuses `useBookList` (with an additive `mutate`); the status filter is server-side and lives in `?status=`. A removed-count ref shifts the next offset so no row is skipped, and a range error past the end counts as an empty page.
- Library details (title, authors, cover) load through `useBookDetails` from the books function: at most 4 in flight, component state only, keyed by volume id. Any failure, including NOT_FOUND, shows "Details unavailable" with Retry on that card; status, Remove and Open book still work. A card leaves only after the server confirms.