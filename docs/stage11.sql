begin;
create schema vault_devices;
revoke all on schema vault_devices from public,anon,authenticated,service_role;
create table vault_devices.requests(owner_id uuid references auth.users on delete cascade, fingerprint text, status text not null default 'pending' check(status in ('pending','approved','revoked')), expires timestamptz not null default now()+interval '1 hour', primary key(owner_id,fingerprint));
create table vault_devices.used(nonce uuid primary key, used_at timestamptz default now());
alter table vault_devices.requests enable row level security;
alter table vault_devices.used enable row level security;
create function public.check_device(p_owner uuid,p_key text,p_nonce uuid,p_enroll boolean) returns text language plpgsql security definer set search_path=pg_catalog as $$
declare result text;
begin
 if p_key !~ '^[0-9a-f]{64}$' then return 'invalid'; end if;
 delete from vault_devices.used where used_at < now()-interval '5 minutes';
 insert into vault_devices.used(nonce) values(p_nonce) on conflict do nothing;
 if not found then return 'replay'; end if;
 if p_enroll then insert into vault_devices.requests(owner_id,fingerprint) values(p_owner,p_key) on conflict do nothing; end if;
 select status into result from vault_devices.requests where owner_id=p_owner and fingerprint=p_key and expires>now();
 return coalesce(result,'expired');
end; $$;
revoke all on function public.check_device(uuid,text,uuid,boolean) from public,anon,authenticated;
grant execute on function public.check_device(uuid,text,uuid,boolean) to service_role;
commit;
