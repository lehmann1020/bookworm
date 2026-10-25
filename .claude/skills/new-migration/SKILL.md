---
name: new-migration
description: Use whenever the user adds or changes a table, column, or RLS policy in the BookWorm database. Creates a migration file, shows it for approval, applies it with the Supabase CLI, audits RLS, and commits.
argument-hint: <unique_migration_name>
disable-model-invocation: false
---

Run these steps in order, every time the database changes. The migration file in `supabase/migrations/` is the source of truth. Never change the database any other way: the Supabase MCP is read-only on purpose, and no schema change goes through it.

Migration name: `$ARGUMENTS` (snake_case, e.g. `add_logs_rating`). If it is missing, ask for one. If a file in `supabase/migrations/` already ends in `_<name>.sql`, reject the name and ask for a different one.

## 1. Create the file
Run `supabase migration new <name>`. It creates `supabase/migrations/<timestamp>_<name>.sql`. If the CLI is unavailable, create that file by hand with a UTC `YYYYMMDDHHMMSS` timestamp.

## 2. Write the changes, then show them
Write the table, column, and policy changes in that file. Inspect current state first with `mcp__supabase__list_tables` and the existing migrations so the file builds on what exists. Rules for every migration:
- Every new table gets `alter table ... enable row level security;` and its policies in the same file. No table is ever left without RLS.
- Follow the BookWorm rules: libraries are private (owner-only); logs are publicly readable but only the owner can write them; a log must reference its author's library item through a composite foreign key with `on delete cascade`.
- Use `auth.uid()` for owner checks, and name each policy for its table and command.
- Never put secrets or real user data in a migration.

Show the full file contents to the user.

## 3. Wait for approval
Stop. Do not apply anything until the user says OK. If they ask for changes, edit the same file and show it again.

## 4. Apply the file
After the user says OK, run `supabase db push --dry-run`. Confirm that only the new file is pending (already-applied migrations are skipped automatically), then run `supabase db push`. If the project isn't linked or the CLI needs the database password, tell the user to run `supabase link` or set `SUPABASE_DB_PASSWORD` themselves. Never write that password into any file or prompt. Confirm with `mcp__supabase__list_migrations` that the new version now appears as applied.

## 5. Audit
Run the `rls-auditor` subagent and show the user its full pass/fail report. If any rule is FAIL, stop and ask the user how to proceed before committing.

## 6. Commit
Stage and commit only the new migration file, with a message like `Add migration: <name>`. Do not stage anything else.
