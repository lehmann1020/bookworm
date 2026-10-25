# CLAUDE.md

## Status

BookWorm is a graded assessment project (see `README.md` and `docs/assignment-requirements.md` for the full spec and rubric). So far the repo contains planning docs and Claude Code config only; there is no app code, `package.json`, or `supabase/` directory yet. Update this file with real build/lint/test commands once the Vite app is scaffolded.

Planning docs live in `docs/planning/` (user stories, page access table, 8-questions brief, wireframes PNGs). Check them before designing pages or flows.

## Stack

Vite + React + React Router DOM on Vercel; Supabase (Postgres, Auth, PostgREST via `supabase-js`, Edge Functions); Google Books API as the only third-party API. No WebSockets, Realtime, Redis, or caching.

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
- Title search is `intitle:"<what the reader typed>"`.
- Genres: Adventure `subject:adventure`, Technology `subject:technology`, Horror `subject:horror`, Sci-Fi `subject:"science fiction"`, Fiction `subject:fiction`, Non-Fiction `subject:nonfiction`. Home is `subject:technology`.
- Load more asks for 20 books at a time and stops after page 24.