begin;
create table public.vault_notices (
 id integer primary key,
 title text not null,
 body text not null
);
alter table public.vault_notices enable row level security;
revoke all on public.vault_notices from public, anon, authenticated, service_role;
grant select, update(title,body) on public.vault_notices to service_role;
insert into public.vault_notices values (1,'반 공지','실습 자료는 본인 계정에서만 확인하세요.');
commit;
