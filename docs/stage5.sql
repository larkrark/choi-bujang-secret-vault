begin;
revoke all on table public.vault_notes from public, anon, authenticated;
grant select, insert, update, delete on table public.vault_notes to service_role;
commit;
