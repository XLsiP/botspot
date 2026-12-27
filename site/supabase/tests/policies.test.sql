-- Run: see site/supabase/tests/run.sh. Each check raises if the policy is wrong.
\set ON_ERROR_STOP 1
insert into auth.users values
	('00000000-0000-0000-0000-00000000000a', 'Ana@Example.com'),
	('00000000-0000-0000-0000-00000000000b', 'bo@example.com');

-- Ana owns a team; invite Cy before Cy signs up, and Bo (already a user).
do $$ declare ws uuid; begin
	insert into public.workspaces (name, created_by, plan) values ('Ana Studio', '00000000-0000-0000-0000-00000000000a', 'studio') returning id into ws;
	insert into public.workspace_members values (ws, '00000000-0000-0000-0000-00000000000a', 'owner', 'ana@example.com');
	insert into public.workspace_invites (workspace_id, email, invited_by) values (ws, 'cy@example.com', '00000000-0000-0000-0000-00000000000a');
	insert into public.workspace_invites (workspace_id, email, invited_by) values (ws, 'bo@example.com', '00000000-0000-0000-0000-00000000000a');
	insert into public.reports (workspace_id, platform, game, summary, raw) values (ws, 'roblox', 'Obby', '["a"]', '{}');
end $$;
insert into auth.users values ('00000000-0000-0000-0000-00000000000c', 'CY@example.com');

create function pg_temp.check(ok boolean, what text) returns void language plpgsql as $$
begin if not ok then raise exception 'FAIL: %', what; end if; raise notice 'ok: %', what; end $$;
grant execute on function pg_temp.check(boolean, text) to public;

select pg_temp.check((select count(*) from public.workspaces where personal) = 3, 'every new user gets a personal workspace');
select pg_temp.check((select count(*) from public.workspace_members m join public.workspaces w on w.id = m.workspace_id
	where w.name = 'Ana Studio' and m.user_id = '00000000-0000-0000-0000-00000000000c') = 1, 'a pending invite is accepted at sign-up');

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
select pg_temp.check((select count(*) from public.workspaces) = 1, 'Bo sees only his personal workspace before accepting');
select pg_temp.check((select count(*) from public.reports) = 0, 'Bo cannot read the team report');
select public.accept_my_invites();
select pg_temp.check((select count(*) from public.workspaces) = 2, 'Bo joins the team on sign-in');
select pg_temp.check((select count(*) from public.reports) = 1, 'Bo now reads the team report');
select pg_temp.check((select count(*) from public.workspace_invites) = 0, 'members cannot read invites');

do $$ begin
	insert into public.reports (workspace_id, platform, game, summary, raw)
	select id, 'web', 'x', '[]', '{}' from public.workspaces limit 1;
	raise exception 'FAIL: a client inserted a report';
exception when insufficient_privilege then raise notice 'ok: clients cannot insert reports';
end $$;

-- Share links. Bo is in the team here, so he can share its report; what he can't do is pick the link.
insert into public.report_shares (report_id) select id from public.reports;
select pg_temp.check((select token ~ '^[0-9a-f]{32}$' and created_by = auth.uid() from public.report_shares), 'members share a report, and the database makes the link');
do $$ begin
	insert into public.report_shares (report_id, token) select id, 'guessme' from public.reports;
	raise exception 'FAIL: a client picked its own link';
exception when insufficient_privilege then raise notice 'ok: clients cannot pick a link';
end $$;
do $$ begin
	update public.report_shares set token = 'guessme';
	raise exception 'FAIL: a client changed a link';
exception when insufficient_privilege then raise notice 'ok: clients cannot change a link';
end $$;

do $$ begin
	update public.workspaces set plan = 'studio';
	if exists (select 1 from public.workspaces where personal and plan = 'studio') then
		raise exception 'FAIL: a client changed its plan';
	end if;
	raise notice 'ok: clients cannot change their plan';
exception when insufficient_privilege then raise notice 'ok: clients cannot change their plan';
end $$;

do $$ declare ws uuid; begin
	select id into ws from public.workspaces where personal;
	insert into public.api_keys (workspace_id, created_by, name, prefix, key_hash)
	values (ws, '00000000-0000-0000-0000-00000000000b', 'laptop', 'apt_abcd', 'h1');
	raise notice 'ok: members create keys';
end $$;
do $$ begin
	update public.api_keys set key_hash = 'stolen';
	raise exception 'FAIL: a client changed a key hash';
exception when insufficient_privilege then raise notice 'ok: only revoked_at can change on a key';
end $$;
update public.api_keys set revoked_at = now();

-- Bo cannot remove the owner; Ana can remove Bo.
delete from public.workspace_members where user_id = '00000000-0000-0000-0000-00000000000a';
reset role;
select pg_temp.check((select count(*) from public.workspace_members where user_id = '00000000-0000-0000-0000-00000000000a' and role = 'owner') = 2, 'members cannot remove the owner');

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
delete from public.workspace_members where user_id = '00000000-0000-0000-0000-00000000000b'
	and workspace_id = (select id from public.workspaces where name = 'Ana Studio');
select pg_temp.check((select count(*) from public.workspace_members where user_id = '00000000-0000-0000-0000-00000000000b') = 0, 'owners remove members');
select pg_temp.check((select count(*) from public.workspace_invites) = 0, 'owner reads invites (none left)');
-- Bo has left the team: its links are out of reach, by reading, removing or making one.
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
select pg_temp.check((select count(*) from public.report_shares) = 0, 'other people cannot read share links');
delete from public.report_shares;
reset role;
select pg_temp.check((select count(*) from public.report_shares) = 1, 'other people cannot stop sharing');
create temp table ids as select id from public.reports;
grant select on ids to authenticated;
set role authenticated;
do $$ begin
	insert into public.report_shares (report_id) select id from ids;
	raise exception 'FAIL: someone outside the team shared its report';
exception when insufficient_privilege then raise notice 'ok: other people cannot share a report';
end $$;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
create temp table old_link as select token from public.report_shares;
delete from public.report_shares;
insert into public.report_shares (report_id) select id from public.reports;
select pg_temp.check((select s.token <> o.token from public.report_shares s, old_link o), 'sharing again makes a different link');
delete from public.workspace_members where user_id = '00000000-0000-0000-0000-00000000000a';
reset role;
select pg_temp.check((select count(*) from public.workspace_members where user_id = '00000000-0000-0000-0000-00000000000a') = 2, 'owners cannot remove themselves');

set role anon;
select set_config('request.jwt.claim.sub', '', false);
select pg_temp.check((select count(*) from public.reports) = 0, 'signed-out visitors read nothing');
do $$ begin
	perform 1 from public.report_shares;
	raise exception 'FAIL: a signed-out visitor listed share links';
exception when insufficient_privilege then raise notice 'ok: signed-out visitors cannot list share links';
end $$;
reset role;
delete from public.reports;
select pg_temp.check((select count(*) from public.report_shares) = 0, 'deleting a report ends its link');

do $$ begin
	perform 1 from public.reports;
	raise exception 'FAIL: a signed-out visitor could query reports';
exception when insufficient_privilege then raise notice 'ok: signed-out visitors read nothing';
end $$;

-- The server role can do what the upload API and Stripe webhook need.
reset role;
set role service_role;
insert into public.reports (workspace_id, platform, game, summary, raw)
	select id, 'web', 'Server', '[]', '{}' from public.workspaces limit 1;
update public.workspaces set plan = 'pro' where personal;
do $$ begin
	if (select count(*) from public.reports where game = 'Server') <> 1 then raise exception 'FAIL: server insert'; end if;
	raise notice 'ok: the server inserts reports and updates plans';
end $$;
