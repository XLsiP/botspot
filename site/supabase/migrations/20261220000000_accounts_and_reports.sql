-- Accounts, team spaces, billing state, API keys and uploaded reports.
-- Every report belongs to a workspace. Each user gets a personal workspace on sign-up; a Studio
-- plan lets a workspace have up to 5 members. Billing lives on the workspace.
-- Clients (the browser and server components with the user's session) only read what RLS allows.
-- Billing columns and report inserts are written by the server with the service role.

create table public.workspaces (
	id uuid primary key default gen_random_uuid(),
	name text not null check (char_length(name) between 1 and 60),
	personal boolean not null default false,
	created_by uuid not null references auth.users (id) on delete cascade,
	created_at timestamptz not null default now(),
	plan text not null default 'free' check (plan in ('free', 'pro', 'studio')),
	stripe_customer_id text unique,
	stripe_subscription_id text unique,
	subscription_status text,
	current_period_end timestamptz
);

create table public.workspace_members (
	workspace_id uuid not null references public.workspaces (id) on delete cascade,
	user_id uuid not null references auth.users (id) on delete cascade,
	role text not null default 'member' check (role in ('owner', 'member')),
	email text not null check (email = lower(email)),
	joined_at timestamptz not null default now(),
	primary key (workspace_id, user_id)
);
create index workspace_members_user on public.workspace_members (user_id);

create table public.workspace_invites (
	id uuid primary key default gen_random_uuid(),
	workspace_id uuid not null references public.workspaces (id) on delete cascade,
	email text not null check (email = lower(email)),
	invited_by uuid not null references auth.users (id) on delete cascade,
	created_at timestamptz not null default now(),
	unique (workspace_id, email)
);

create table public.api_keys (
	id uuid primary key default gen_random_uuid(),
	workspace_id uuid not null references public.workspaces (id) on delete cascade,
	created_by uuid not null references auth.users (id) on delete cascade,
	name text not null check (char_length(name) between 1 and 60),
	prefix text not null,
	key_hash text not null unique,
	created_at timestamptz not null default now(),
	last_used_at timestamptz,
	revoked_at timestamptz
);
create index api_keys_workspace on public.api_keys (workspace_id);

create table public.reports (
	id uuid primary key default gen_random_uuid(),
	workspace_id uuid not null references public.workspaces (id) on delete cascade,
	uploaded_by uuid references auth.users (id) on delete set null,
	api_key_id uuid references public.api_keys (id) on delete set null,
	platform text not null check (platform in ('roblox', 'web')),
	game text not null check (char_length(game) between 1 and 100),
	format_version int,
	summary jsonb not null,
	raw jsonb not null,
	duration_seconds numeric,
	bot_count int,
	created_at timestamptz not null default now()
);
create index reports_workspace_created on public.reports (workspace_id, created_at desc);
create index reports_workspace_game on public.reports (workspace_id, game, created_at desc);

-- Membership checks used by the policies. security definer so a policy on workspace_members can
-- ask about workspace_members without recursing.
create function public.is_member(ws uuid) returns boolean
language sql stable security definer set search_path = '' as $$
	select exists (
		select 1 from public.workspace_members m where m.workspace_id = ws and m.user_id = auth.uid()
	);
$$;

create function public.is_owner(ws uuid) returns boolean
language sql stable security definer set search_path = '' as $$
	select exists (
		select 1 from public.workspace_members m
		where m.workspace_id = ws and m.user_id = auth.uid() and m.role = 'owner'
	);
$$;

alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.workspace_invites enable row level security;
alter table public.api_keys enable row level security;
alter table public.reports enable row level security;

create policy "members read their workspaces" on public.workspaces
	for select to authenticated using (public.is_member(id));

create policy "members see each other" on public.workspace_members
	for select to authenticated using (public.is_member(workspace_id));
create policy "owners remove members, members leave" on public.workspace_members
	for delete to authenticated
	using ((public.is_owner(workspace_id) and user_id <> auth.uid()) or (user_id = auth.uid() and role <> 'owner'));

create policy "owners read invites" on public.workspace_invites
	for select to authenticated using (public.is_owner(workspace_id));
create policy "owners cancel invites" on public.workspace_invites
	for delete to authenticated using (public.is_owner(workspace_id));
-- Inviting goes through the server (it checks the plan's seat limit), so no insert policy.

create policy "members read keys" on public.api_keys
	for select to authenticated using (public.is_member(workspace_id));
create policy "members create keys" on public.api_keys
	for insert to authenticated with check (public.is_member(workspace_id) and created_by = auth.uid());
create policy "members revoke keys" on public.api_keys
	for update to authenticated using (public.is_member(workspace_id)) with check (public.is_member(workspace_id));

create policy "members read reports" on public.reports
	for select to authenticated using (public.is_member(workspace_id));
create policy "members delete reports" on public.reports
	for delete to authenticated using (public.is_member(workspace_id));

-- Only the revoked_at column of a key can change from a client.
revoke update on public.api_keys from authenticated;
grant update (revoked_at) on public.api_keys to authenticated;

-- A new user gets a personal workspace, and joins every workspace that invited their email.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
	ws uuid;
begin
	insert into public.workspaces (name, personal, created_by)
	values ('Personal', true, new.id)
	returning id into ws;
	insert into public.workspace_members (workspace_id, user_id, role, email)
	values (ws, new.id, 'owner', lower(new.email));
	perform public.accept_invites_for(new.id, new.email);
	return new;
end;
$$;

create function public.accept_invites_for(uid uuid, addr text) returns void
language plpgsql security definer set search_path = '' as $$
begin
	insert into public.workspace_members (workspace_id, user_id, role, email)
	select i.workspace_id, uid, 'member', lower(addr) from public.workspace_invites i where i.email = lower(addr)
	on conflict do nothing;
	delete from public.workspace_invites where email = lower(addr);
end;
$$;
revoke execute on function public.accept_invites_for(uuid, text) from public, anon, authenticated;

-- Existing users accept invites on their next sign-in (the server calls this with their session).
create function public.accept_my_invites() returns void
language sql security definer set search_path = '' as $$
	select public.accept_invites_for(auth.uid(), (select u.email from auth.users u where u.id = auth.uid()));
$$;
revoke execute on function public.accept_my_invites() from public, anon;
grant execute on function public.accept_my_invites() to authenticated;

create trigger on_auth_user_created
	after insert on auth.users
	for each row execute function public.handle_new_user();
