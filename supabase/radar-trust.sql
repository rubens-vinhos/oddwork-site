-- theodd radar · dados do TrustMRR, privados (só a equipa com sessão iniciada lê).
-- Correr no SQL Editor do projeto Supabase PRINCIPAL da Oddwork (ydikcvrdpziwtgjabhnx), o mesmo do painel.
--
-- Antes, uma única vez:
--   1. Criar uma chave da API em trustmrr.com (developer dashboard). Começa por tmrr_.
--   2. Guardá-la no Vault (Dashboard > Integrations > Vault) com o nome: trustmrr
--   Nunca escrever a chave neste ficheiro: o repositório é público.
--
-- Como funciona: de 15 em 15 minutos o Postgres pede ao TrustMRR no máximo 8 coisas (o limite da API são 10
-- por minuto). Uma vez por dia atualiza a lista; aos poucos vai buscar o detalhe de cada startup (canais de
-- marketing, problema que resolve, preço). Os dados ficam só aqui, nunca no GitHub.
create extension if not exists pg_cron;
create extension if not exists pg_net;

create table if not exists public.radar_trust (
  slug text primary key check (slug ~ '^[a-z0-9-]{1,120}$'),
  lista jsonb not null,
  detalhe jsonb,
  atualizado timestamptz not null default now(),
  detalhe_em timestamptz
);
alter table public.radar_trust enable row level security;
revoke all on public.radar_trust from anon, authenticated;
grant select on public.radar_trust to authenticated;
drop policy if exists "equipa le trust" on public.radar_trust;
create policy "equipa le trust" on public.radar_trust
  for select to authenticated using (public.e_equipa());

create table if not exists public.radar_trust_pedidos (
  id bigint primary key,
  tipo text not null check (tipo in ('lista', 'detalhe')),
  slug text,
  criado timestamptz not null default now()
);
alter table public.radar_trust_pedidos enable row level security;
revoke all on public.radar_trust_pedidos from anon, authenticated;

-- Faz os pedidos (no máximo 8 de cada vez).
create or replace function public.radar_trust_pedir()
returns void language plpgsql security definer set search_path = '' as $$
declare
  chave text := (select decrypted_secret from vault.decrypted_secrets where name = 'trustmrr' limit 1);
  cab jsonb;
  base text := 'https://trustmrr.com/api/v1/startups';
  usados int := 0;
  s text;
  pagina int;
begin
  if chave is null then return; end if;
  cab := jsonb_build_object('Authorization', 'Bearer ' || chave, 'Accept', 'application/json', 'User-Agent', 'theodd-radar');
  -- Lista: uma vez por dia, 3 páginas de projetos sem investidores até 30 000 $/mês, dos que faturam mais.
  if coalesce((select max(atualizado) from public.radar_trust), 'epoch') < now() - interval '20 hours'
     and not exists (select 1 from public.radar_trust_pedidos where tipo = 'lista' and criado > now() - interval '1 hour') then
    for pagina in 1..3 loop
      insert into public.radar_trust_pedidos (id, tipo)
      values (net.http_get(base || '?fundingStatus=bootstrapped&maxRevenue=3000000&sort=revenue-desc&limit=10&page=' || pagina,
                           headers := cab, timeout_milliseconds := 20000), 'lista');
      usados := usados + 1;
    end loop;
  end if;
  -- Detalhe: os que ainda não têm ou têm há mais de 7 dias.
  for s in
    select t.slug from public.radar_trust t
    where t.atualizado > now() - interval '3 days'
      and (t.detalhe_em is null or t.detalhe_em < now() - interval '7 days')
      and not exists (select 1 from public.radar_trust_pedidos p where p.slug = t.slug)
    order by t.detalhe_em nulls first, (t.lista #>> '{revenue,last30Days}')::numeric desc nulls last
    limit 8 - usados
  loop
    insert into public.radar_trust_pedidos (id, tipo, slug)
    values (net.http_get(base || '/' || s, headers := cab, timeout_milliseconds := 20000), 'detalhe', s);
  end loop;
end $$;

-- Guarda as respostas que já chegaram.
create or replace function public.radar_trust_recolher()
returns void language plpgsql security definer set search_path = '' as $$
declare
  r record;
  dados jsonb;
  item jsonb;
begin
  for r in
    select p.id, p.tipo, p.slug, x.status_code, x.content
    from public.radar_trust_pedidos p join net._http_response x on x.id = p.id
  loop
    if r.status_code = 200 then
      begin
        dados := r.content::jsonb -> 'data';
      exception when others then dados := null;
      end;
      if r.tipo = 'lista' and jsonb_typeof(dados) = 'array' then
        for item in select * from jsonb_array_elements(dados) loop
          if coalesce(item ->> 'slug', '') ~ '^[a-z0-9-]{1,120}$' then
            insert into public.radar_trust (slug, lista, atualizado) values (item ->> 'slug', item, now())
            on conflict (slug) do update set lista = excluded.lista, atualizado = now();
          end if;
        end loop;
      elsif r.tipo = 'detalhe' and jsonb_typeof(dados) = 'object' then
        update public.radar_trust set detalhe = dados, detalhe_em = now() where slug = r.slug;
      end if;
    end if;
    delete from public.radar_trust_pedidos where id = r.id;
  end loop;
  delete from public.radar_trust_pedidos where criado < now() - interval '2 hours';
  delete from public.radar_trust where atualizado < now() - interval '30 days';
end $$;

revoke all on function public.radar_trust_pedir() from public, anon, authenticated;
revoke all on function public.radar_trust_recolher() from public, anon, authenticated;

select cron.unschedule(jobname) from cron.job where jobname in ('radar-trust-pedir', 'radar-trust-recolher');
select cron.schedule('radar-trust-pedir', '*/15 * * * *', 'select public.radar_trust_pedir()');
select cron.schedule('radar-trust-recolher', '3,18,33,48 * * * *', 'select public.radar_trust_recolher()');

-- Ver se está a funcionar (depois de ~20 minutos):
--   select count(*), count(detalhe) from public.radar_trust;
--   select status_code, left(content, 200), created from net._http_response order by created desc limit 5;
-- Parar e apagar tudo:
--   select cron.unschedule('radar-trust-pedir'); select cron.unschedule('radar-trust-recolher');
--   drop table public.radar_trust_pedidos; drop table public.radar_trust;
