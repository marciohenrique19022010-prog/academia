-- =====================================================================
-- Evolution — migração 004: biblioteca de exercícios
-- Rode este arquivo no SQL Editor do Supabase. Não altera o schema.sql.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Colunas novas em exercicios
-- codigo_origem: id do exercício na base pública (free-exercise-db).
--   O índice é único, mas aceita vários nulos (exercícios criados no app
--   não têm código de origem).
-- categoria: força, alongamento, cardio, etc.
-- ativo: ninguém apaga exercícios. Para tirar um do app, use ativo = false.
-- ---------------------------------------------------------------------
alter table public.exercicios
  add column if not exists codigo_origem text,
  add column if not exists categoria text,
  add column if not exists ativo boolean not null default true;

create unique index if not exists exercicios_codigo_origem_idx
  on public.exercicios (codigo_origem);

-- Coluna de busca: nome sem acentos e em minúsculas.
-- O app procura aqui, então "biceps" acha "Bíceps".
-- É gerada pelo banco: nunca precisa ser preenchida pelo app.
alter table public.exercicios
  add column if not exists nome_busca text
  generated always as (
    lower(
      translate(
        nome,
        'áàâãäéèêëíìîïóòôõöúùûüçñÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇÑ',
        'aaaaaeeeeiiiiooooouuuucnaaaaaeeeeiiiiooooouuuucn'
      )
    )
  ) stored;

-- Ajuda a listagem, que sempre filtra por ativo.
create index if not exists exercicios_ativo_idx
  on public.exercicios (ativo);

-- ---------------------------------------------------------------------
-- 2. RLS de exercicios
-- Regras novas:
--   - todo usuário logado lê os exercícios ativos;
--   - o personal também lê os próprios, mesmo inativos (para reativar);
--   - o personal cria só com origem 'proprio' e criado_por = ele mesmo;
--   - o personal altera só os que criou;
--   - o admin faz tudo;
--   - ninguém apaga linhas.
-- Removemos as políticas antigas pelo nome real antes de criar as novas.
-- ---------------------------------------------------------------------
do $$
declare
  politica record;
begin
  for politica in
    select policyname
    from pg_policies
    where schemaname = 'public'
      and tablename = 'exercicios'
  loop
    execute format(
      'drop policy %I on public.exercicios',
      politica.policyname
    );
  end loop;
end $$;

alter table public.exercicios enable row level security;

-- Leitura: só os ativos.
create policy "exercicios: usuario logado le os ativos"
  on public.exercicios for select to authenticated
  using (ativo = true);

-- Leitura extra: o personal vê os próprios exercícios, mesmo inativos.
create policy "exercicios: personal le os proprios"
  on public.exercicios for select to authenticated
  using (public.papel_atual() = 'personal' and criado_por = auth.uid());

-- Criação: o personal cria como 'proprio' e assina a autoria.
create policy "exercicios: personal cria os proprios"
  on public.exercicios for insert to authenticated
  with check (
    public.papel_atual() = 'personal'
    and criado_por = auth.uid()
    and origem = 'proprio'
  );

-- Alteração: o personal altera só os que criou.
create policy "exercicios: personal edita os proprios"
  on public.exercicios for update to authenticated
  using (public.papel_atual() = 'personal' and criado_por = auth.uid())
  with check (
    public.papel_atual() = 'personal'
    and criado_por = auth.uid()
    and origem = 'proprio'
  );

-- O admin faz tudo: vê os inativos, importa o catálogo e edita qualquer um.
create policy "exercicios: admin gerencia"
  on public.exercicios for all to authenticated
  using (public.papel_atual() = 'admin')
  with check (public.papel_atual() = 'admin');

-- Sem política de delete e sem permissão de delete: as linhas ficam.
-- Para "apagar", marque ativo = false.
revoke delete on public.exercicios from authenticated;
