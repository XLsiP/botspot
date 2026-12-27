-- The report_shares policies call can_read_report as the signed-in user. New Supabase projects don't give
-- API roles access to new functions, so without this grant "Create a link" fails with "permission denied".
-- A file of its own, so it also fixes a project that already ran 20261226000000_report_shares.sql.
grant execute on function public.can_read_report(uuid) to authenticated;
