-- theodd news · relógio: de 30 em 30 minutos manda o GitHub correr o workflow noticias.yml.
-- Correr no SQL Editor do projeto Supabase "theodd-news" (xywgqvwuhlgfuzeypbqd).
--
-- Antes, uma única vez: guardar no Vault (Dashboard > Integrations > Vault) um segredo com o nome
-- github_noticias. É um fine-grained token do GitHub, só para o repo oddwork-site e só com
-- "Actions: Read and write". Nunca escrever o token neste ficheiro: o repositório é público.
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule('noticias', '7,37 * * * *', $$
  select net.http_post(
    url := 'https://api.github.com/repos/rubens-vinhos/oddwork-site/actions/workflows/noticias.yml/dispatches',
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'github_noticias'),
      'Accept', 'application/vnd.github+json',
      'Content-Type', 'application/json',
      'User-Agent', 'theodd-news'
    ),
    body := '{"ref":"main"}'::jsonb
  );
$$);

-- Ver se está a funcionar (204 = aceite):
--   select status_code, left(content, 200), created from net._http_response order by created desc limit 5;
-- Parar:
--   select cron.unschedule('noticias');
