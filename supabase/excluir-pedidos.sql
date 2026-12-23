-- Painel: a equipa pode excluir pedidos e pagamentos (testes, enganos).
-- Só por estas funções: as tabelas continuam sem permissão de apagar.
-- Uma mensalidade ativa no Stripe trava a exclusão, para o cliente não continuar a ser cobrado sem registo.
-- Um link de pagamento ainda aberto também trava: apagado do painel, continuaria a aceitar dinheiro sem registo.
-- (Os links do Stripe duram 24 h.) As linhas ficam bloqueadas durante a verificação.
-- Pode correr-se mais de uma vez.

create or replace function public.excluir_pedido(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.e_equipa() then raise exception 'sem_acesso'; end if;
  perform 1 from public.pedidos where id = p_id for update;
  perform 1 from public.pagamentos where pedido_id = p_id for update;
  if exists (select 1 from public.pagamentos
              where pedido_id = p_id and tipo = 'mensalidade' and estado = 'pago' and stripe_ref like 'sub\_%') then
    raise exception 'mensalidade_ativa';
  end if;
  if exists (select 1 from public.pagamentos
              where pedido_id = p_id and stripe_sessao is not null
                and (estado = 'pendente' or (estado = 'link_criado' and criado > now() - interval '25 hours'))) then
    raise exception 'link_aberto';
  end if;
  delete from public.pagamentos where pedido_id = p_id;
  delete from public.pedidos where id = p_id;
  if not found then raise exception 'nao_encontrado'; end if;
end;
$$;

create or replace function public.excluir_pagamento(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.e_equipa() then raise exception 'sem_acesso'; end if;
  perform 1 from public.pagamentos where id = p_id for update;
  if exists (select 1 from public.pagamentos
              where id = p_id and tipo = 'mensalidade' and estado = 'pago' and stripe_ref like 'sub\_%') then
    raise exception 'mensalidade_ativa';
  end if;
  if exists (select 1 from public.pagamentos
              where id = p_id and stripe_sessao is not null
                and (estado = 'pendente' or (estado = 'link_criado' and criado > now() - interval '25 hours'))) then
    raise exception 'link_aberto';
  end if;
  delete from public.pagamentos where id = p_id;
  if not found then raise exception 'nao_encontrado'; end if;
end;
$$;

revoke all on function public.excluir_pedido(uuid) from public, anon;
revoke all on function public.excluir_pagamento(uuid) from public, anon;
grant execute on function public.excluir_pedido(uuid) to authenticated;
grant execute on function public.excluir_pagamento(uuid) to authenticated;
