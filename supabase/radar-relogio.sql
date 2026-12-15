-- theodd radar · relógio: duas vezes por dia manda o GitHub correr o workflow radar.yml
-- (cada corrida só analisa os relatos novos; as ideias renovam-se uma vez por semana).
-- Correr no SQL Editor do projeto Supabase "theodd-news" (xywgqvwuhlgfuzeypbqd), o mesmo das notícias.
-- Usa o segredo github_noticias que já está no Vault (token só para o repo oddwork-site, Actions: Read and write).
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.unschedule(jobname) from cron.job where jobname = 'radar';
select cron.schedule('radar', '22 6,14 * * *', $$
  select net.http_post(
    url := 'https://api.github.com/repos/rubens-vinhos/oddwork-site/actions/workflows/radar.yml/dispatches',
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'github_noticias'),
      'Accept', 'application/vnd.github+json',
      'Content-Type', 'application/json',
      'User-Agent', 'theodd-radar'
    ),
    body := '{"ref":"main"}'::jsonb
  );
$$);

-- Ver se está a funcionar (204 = aceite):
--   select status_code, left(content, 200), created from net._http_response order by created desc limit 5;
-- Parar:
--   select cron.unschedule('radar');
