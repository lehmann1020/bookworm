-- public.rls_auto_enable() is a SECURITY DEFINER event-trigger function that
-- already existed on the project. It was callable through /rest/v1/rpc by
-- anon and authenticated. Event triggers run regardless of EXECUTE grants,
-- so revoking does not change its trigger behavior.

revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
