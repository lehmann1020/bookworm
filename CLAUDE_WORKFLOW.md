# CLAUDE_WORKFLOW.md

How Claude Code was set up for BookWorm. This covers only what is in this repo.

## Subagents

- **rls-auditor**: a read-only check of the database rules. It confirmed RLS was on and that logged-out visitors cannot read `library_items`. It is here so security is checked after every schema change, not assumed.
- **front-end-agent**: built the pages with a limited set of tools. It has no database or Edge Function access. It is here to keep UI work separate from backend work.
- **supabase-agent**: handled the database migrations. It writes migration files and only looks at the live database read-only. It is here so every schema change is a reviewable file.
- **books-api-explorer**: explored the Google Books responses before the Edge Function was written. It is here to keep the large API responses out of the main session.

## Skill

- **new-migration**: the steps for every table change: write the migration file, wait for my approval before applying it, apply it, run the RLS audit, then commit. It is here so nothing changes in the database without my sign-off.

## Supabase connection

The Supabase connection in `.mcp.json` is read-only. The database is only changed through migration files, never through the connection.

## README

The README was written in a fresh session, so the old page-building conversation was not still loaded.
