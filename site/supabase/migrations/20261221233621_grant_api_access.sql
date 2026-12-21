-- New Supabase projects no longer give the API roles access to tables in public, so grant exactly
-- what the app uses. Row-level security still decides which rows a signed-in user can touch.
-- Signed-out visitors (anon) get nothing.

grant usage on schema public to authenticated, service_role;

grant select on public.workspaces to authenticated;
grant select, delete on public.workspace_members to authenticated;
grant select, delete on public.workspace_invites to authenticated;
grant select, insert on public.api_keys to authenticated; -- update (revoked_at) is granted already
grant select, delete on public.reports to authenticated;

-- The policies call these as the signed-in user.
grant execute on function public.is_member(uuid), public.is_owner(uuid) to authenticated;

-- The server (upload API, Stripe webhook, invites, new team spaces).
grant select, insert, update, delete on
	public.workspaces, public.workspace_members, public.workspace_invites, public.api_keys, public.reports
	to service_role;
