-- Share links: one per report, made by a member, readable by anyone who has the link.
-- The shared page looks a token up on the server with the service role, so signed-out visitors
-- get no access to this table or to reports.

create table public.report_shares (
	report_id uuid primary key references public.reports (id) on delete cascade,
	-- Always made here, never sent by a client, so a link can't be weak or picked.
	token text not null unique default replace(gen_random_uuid()::text, '-', ''),
	created_by uuid default auth.uid() references auth.users (id) on delete set null,
	created_at timestamptz not null default now()
);

alter table public.report_shares enable row level security;

create function public.can_read_report(report uuid) returns boolean
language sql stable security definer set search_path = '' as $$
	select exists (
		select 1 from public.reports r
		join public.workspace_members m on m.workspace_id = r.workspace_id
		where r.id = report and m.user_id = auth.uid()
	);
$$;
revoke execute on function public.can_read_report(uuid) from public, anon;

create policy "members read share links" on public.report_shares
	for select to authenticated using (public.can_read_report(report_id));
create policy "members create share links" on public.report_shares
	for insert to authenticated with check (public.can_read_report(report_id));
create policy "members stop sharing" on public.report_shares
	for delete to authenticated using (public.can_read_report(report_id));

revoke all on public.report_shares from anon, authenticated;
grant select, delete, insert (report_id) on public.report_shares to authenticated;
grant all on public.report_shares to service_role;
