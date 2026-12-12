-- =====================================================================
-- Evolution — esquema do banco (Supabase / Postgres)
-- Rode este arquivo no SQL Editor do Supabase, de uma vez.
-- Todas as tabelas têm RLS ligado. As regras usam a função papel_atual().
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Perfis
-- id = auth.users.id. O papel começa como 'aluno' e só o admin troca.
-- ---------------------------------------------------------------------
create table if not exists public.perfis (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text not null,
  telefone text,
  papel text not null default 'aluno' check (papel in ('aluno', 'personal', 'admin')),
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 2. Configuração da academia (uma linha só)
-- ---------------------------------------------------------------------
create table if not exists public.config_academia (
  id smallint primary key default 1 check (id = 1),
  nome text not null default 'Evolution',
  whatsapp text,
  chave_pix text,
  texto_pix text
);

-- ---------------------------------------------------------------------
-- 3. Planos
-- ---------------------------------------------------------------------
create table if not exists public.planos (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  valor numeric(10, 2) not null check (valor >= 0),
  duracao_meses integer not null check (duracao_meses > 0),
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 4. Matrículas
-- ---------------------------------------------------------------------
create table if not exists public.matriculas (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null references public.perfis (id) on delete cascade,
  plano_id uuid references public.planos (id) on delete set null,
  inicio date not null default current_date,
  fim date,
  status text not null default 'ativa' check (status in ('ativa', 'vencida', 'cancelada')),
  criado_em timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 5. Mensalidades
-- ---------------------------------------------------------------------
create table if not exists public.mensalidades (
  id uuid primary key default gen_random_uuid(),
  matricula_id uuid not null references public.matriculas (id) on delete cascade,
  aluno_id uuid not null references public.perfis (id) on delete cascade,
  vencimento date not null,
  valor numeric(10, 2) not null check (valor >= 0),
  status text not null default 'pendente' check (status in ('pendente', 'paga', 'atrasada')),
  pago_em timestamptz,
  forma_pagamento text,
  criado_em timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 6. Exercícios
-- origem = 'banco' (catálogo geral) ou 'proprio' (criado pelo personal)
-- ---------------------------------------------------------------------
create table if not exists public.exercicios (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  musculos_principais text[] not null default '{}',
  musculos_secundarios text[] not null default '{}',
  equipamento text,
  nivel text,
  instrucoes text,
  imagens text[] not null default '{}',
  video_url text,
  origem text not null default 'proprio' check (origem in ('banco', 'proprio')),
  criado_por uuid references public.perfis (id) on delete set null,
  criado_em timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 7. Fichas de treino
-- aluno_id vazio = ficha modelo (e_modelo = true)
-- ---------------------------------------------------------------------
create table if not exists public.fichas (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid references public.perfis (id) on delete cascade,
  criado_por uuid references public.perfis (id) on delete set null,
  nome text not null,
  e_modelo boolean not null default false,
  validade date,
  criado_em timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 8. Exercícios da ficha
-- ---------------------------------------------------------------------
create table if not exists public.ficha_exercicios (
  id uuid primary key default gen_random_uuid(),
  ficha_id uuid not null references public.fichas (id) on delete cascade,
  exercicio_id uuid not null references public.exercicios (id) on delete restrict,
  ordem integer not null default 1,
  series integer,
  repeticoes text,
  carga_sugerida numeric(6, 2),
  descanso_segundos integer,
  observacao text
);

-- ---------------------------------------------------------------------
-- 9. Treinos (sessões feitas pelo aluno)
-- ---------------------------------------------------------------------
create table if not exists public.treinos (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null references public.perfis (id) on delete cascade,
  ficha_id uuid references public.fichas (id) on delete set null,
  iniciado_em timestamptz not null default now(),
  finalizado_em timestamptz
);

-- ---------------------------------------------------------------------
-- 10. Séries registradas
-- ---------------------------------------------------------------------
create table if not exists public.series_registradas (
  id uuid primary key default gen_random_uuid(),
  treino_id uuid not null references public.treinos (id) on delete cascade,
  ficha_exercicio_id uuid not null references public.ficha_exercicios (id) on delete cascade,
  numero_serie integer not null default 1,
  repeticoes integer,
  carga numeric(6, 2),
  feito_em timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 11. Avaliações físicas
-- ---------------------------------------------------------------------
create table if not exists public.avaliacoes (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null references public.perfis (id) on delete cascade,
  data date not null default current_date,
  peso numeric(5, 2),
  altura numeric(5, 2),
  percentual_gordura numeric(4, 1),
  medidas jsonb not null default '{}',
  observacoes text,
  criado_por uuid references public.perfis (id) on delete set null,
  criado_em timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 12. Fotos de progresso
-- caminho_storage guarda o caminho dentro do bucket: {aluno_id}/foto.jpg
-- ---------------------------------------------------------------------
create table if not exists public.fotos_progresso (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null references public.perfis (id) on delete cascade,
  data date not null default current_date,
  caminho_storage text not null,
  criado_em timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Índices para as consultas mais comuns
-- ---------------------------------------------------------------------
create index if not exists matriculas_aluno_idx on public.matriculas (aluno_id);
create index if not exists mensalidades_aluno_idx on public.mensalidades (aluno_id);
create index if not exists mensalidades_matricula_idx on public.mensalidades (matricula_id);
create index if not exists fichas_aluno_idx on public.fichas (aluno_id);
create index if not exists ficha_exercicios_ficha_idx on public.ficha_exercicios (ficha_id);
create index if not exists treinos_aluno_idx on public.treinos (aluno_id);
create index if not exists series_registradas_treino_idx on public.series_registradas (treino_id);
create index if not exists avaliacoes_aluno_idx on public.avaliacoes (aluno_id);
create index if not exists fotos_progresso_aluno_idx on public.fotos_progresso (aluno_id);

-- ---------------------------------------------------------------------
-- Função auxiliar: papel do usuário logado
-- SECURITY DEFINER: lê perfis sem passar pela RLS (evita recursão).
-- ---------------------------------------------------------------------
create or replace function public.papel_atual()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select papel from public.perfis where id = auth.uid();
$$;

-- ---------------------------------------------------------------------
-- Permissões básicas: só usuário logado acessa. A RLS faz o resto.
-- ---------------------------------------------------------------------
revoke all on all tables in schema public from anon;
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;

-- =====================================================================
-- RLS — perfis
-- =====================================================================
alter table public.perfis enable row level security;

-- Cada um vê o próprio perfil.
create policy "perfis: ver o proprio"
  on public.perfis for select to authenticated
  using (id = auth.uid());

-- Personal vê todos os alunos.
create policy "perfis: personal ve os alunos"
  on public.perfis for select to authenticated
  using (public.papel_atual() = 'personal' and papel = 'aluno');

-- Cada um edita nome e telefone. Não pode trocar o próprio papel.
create policy "perfis: editar o proprio sem trocar papel"
  on public.perfis for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid() and papel = public.papel_atual());

-- Admin tem acesso total (inclusive trocar o papel de alguém).
create policy "perfis: admin acesso total"
  on public.perfis for all to authenticated
  using (public.papel_atual() = 'admin')
  with check (public.papel_atual() = 'admin');

-- =====================================================================
-- RLS — config_academia
-- Qualquer usuário logado lê. Só o admin edita.
-- =====================================================================
alter table public.config_academia enable row level security;

create policy "config: qualquer usuario logado le"
  on public.config_academia for select to authenticated
  using (true);

create policy "config: admin gerencia"
  on public.config_academia for all to authenticated
  using (public.papel_atual() = 'admin')
  with check (public.papel_atual() = 'admin');

-- =====================================================================
-- RLS — planos
-- Aluno vê os planos para saber o que tem. Só o admin edita.
-- =====================================================================
alter table public.planos enable row level security;

create policy "planos: usuario logado le"
  on public.planos for select to authenticated
  using (true);

create policy "planos: admin gerencia"
  on public.planos for all to authenticated
  using (public.papel_atual() = 'admin')
  with check (public.papel_atual() = 'admin');

-- =====================================================================
-- RLS — matriculas
-- Aluno lê só a própria. Admin total.
-- =====================================================================
alter table public.matriculas enable row level security;

create policy "matriculas: aluno ve a propria"
  on public.matriculas for select to authenticated
  using (aluno_id = auth.uid());

create policy "matriculas: admin gerencia"
  on public.matriculas for all to authenticated
  using (public.papel_atual() = 'admin')
  with check (public.papel_atual() = 'admin');

-- =====================================================================
-- RLS — mensalidades
-- Aluno lê só as próprias. Admin total.
-- =====================================================================
alter table public.mensalidades enable row level security;

create policy "mensalidades: aluno ve as proprias"
  on public.mensalidades for select to authenticated
  using (aluno_id = auth.uid());

create policy "mensalidades: admin gerencia"
  on public.mensalidades for all to authenticated
  using (public.papel_atual() = 'admin')
  with check (public.papel_atual() = 'admin');

-- =====================================================================
-- RLS — exercicios
-- Todo usuário logado lê. Personal cria e edita os próprios.
-- Só o admin edita exercícios do catálogo ('banco').
-- =====================================================================
alter table public.exercicios enable row level security;

create policy "exercicios: usuario logado le"
  on public.exercicios for select to authenticated
  using (true);

create policy "exercicios: personal cria os proprios"
  on public.exercicios for insert to authenticated
  with check (public.papel_atual() = 'personal' and criado_por = auth.uid());

create policy "exercicios: personal edita os proprios"
  on public.exercicios for update to authenticated
  using (public.papel_atual() = 'personal' and criado_por = auth.uid())
  with check (public.papel_atual() = 'personal' and criado_por = auth.uid());

create policy "exercicios: personal apaga os proprios"
  on public.exercicios for delete to authenticated
  using (public.papel_atual() = 'personal' and criado_por = auth.uid());

create policy "exercicios: admin gerencia"
  on public.exercicios for all to authenticated
  using (public.papel_atual() = 'admin')
  with check (public.papel_atual() = 'admin');

-- =====================================================================
-- RLS — fichas
-- Aluno lê a própria ficha. Personal cria e edita as que criou. Admin total.
-- =====================================================================
alter table public.fichas enable row level security;

create policy "fichas: aluno ve a propria"
  on public.fichas for select to authenticated
  using (aluno_id = auth.uid());

create policy "fichas: personal ve as que criou"
  on public.fichas for select to authenticated
  using (public.papel_atual() = 'personal' and criado_por = auth.uid());

create policy "fichas: personal cria"
  on public.fichas for insert to authenticated
  with check (public.papel_atual() = 'personal' and criado_por = auth.uid());

create policy "fichas: personal edita as que criou"
  on public.fichas for update to authenticated
  using (public.papel_atual() = 'personal' and criado_por = auth.uid())
  with check (public.papel_atual() = 'personal' and criado_por = auth.uid());

create policy "fichas: personal apaga as que criou"
  on public.fichas for delete to authenticated
  using (public.papel_atual() = 'personal' and criado_por = auth.uid());

create policy "fichas: admin gerencia"
  on public.fichas for all to authenticated
  using (public.papel_atual() = 'admin')
  with check (public.papel_atual() = 'admin');

-- =====================================================================
-- RLS — ficha_exercicios
-- O aluno lê os itens da própria ficha. Personal edita nas fichas que criou.
-- =====================================================================
alter table public.ficha_exercicios enable row level security;

create policy "ficha_exercicios: aluno ve os da propria ficha"
  on public.ficha_exercicios for select to authenticated
  using (
    exists (
      select 1 from public.fichas f
      where f.id = ficha_exercicios.ficha_id
        and f.aluno_id = auth.uid()
    )
  );

create policy "ficha_exercicios: personal ve os das fichas que criou"
  on public.ficha_exercicios for select to authenticated
  using (
    public.papel_atual() = 'personal'
    and exists (
      select 1 from public.fichas f
      where f.id = ficha_exercicios.ficha_id
        and f.criado_por = auth.uid()
    )
  );

create policy "ficha_exercicios: personal gerencia nas fichas que criou"
  on public.ficha_exercicios for all to authenticated
  using (
    public.papel_atual() = 'personal'
    and exists (
      select 1 from public.fichas f
      where f.id = ficha_exercicios.ficha_id
        and f.criado_por = auth.uid()
    )
  )
  with check (
    public.papel_atual() = 'personal'
    and exists (
      select 1 from public.fichas f
      where f.id = ficha_exercicios.ficha_id
        and f.criado_por = auth.uid()
    )
  );

create policy "ficha_exercicios: admin gerencia"
  on public.ficha_exercicios for all to authenticated
  using (public.papel_atual() = 'admin')
  with check (public.papel_atual() = 'admin');

-- =====================================================================
-- RLS — treinos
-- Aluno vê e registra só os próprios. Admin total.
-- =====================================================================
alter table public.treinos enable row level security;

create policy "treinos: aluno ve os proprios"
  on public.treinos for select to authenticated
  using (aluno_id = auth.uid());

create policy "treinos: aluno cria os proprios"
  on public.treinos for insert to authenticated
  with check (aluno_id = auth.uid());

create policy "treinos: aluno edita os proprios"
  on public.treinos for update to authenticated
  using (aluno_id = auth.uid())
  with check (aluno_id = auth.uid());

create policy "treinos: aluno apaga os proprios"
  on public.treinos for delete to authenticated
  using (aluno_id = auth.uid());

create policy "treinos: admin gerencia"
  on public.treinos for all to authenticated
  using (public.papel_atual() = 'admin')
  with check (public.papel_atual() = 'admin');

-- =====================================================================
-- RLS — series_registradas
-- O aluno mexe só nas séries dos próprios treinos. Admin total.
-- =====================================================================
alter table public.series_registradas enable row level security;

create policy "series: aluno ve as proprias"
  on public.series_registradas for select to authenticated
  using (
    exists (
      select 1 from public.treinos t
      where t.id = series_registradas.treino_id
        and t.aluno_id = auth.uid()
    )
  );

create policy "series: aluno registra nas proprias"
  on public.series_registradas for insert to authenticated
  with check (
    exists (
      select 1 from public.treinos t
      where t.id = series_registradas.treino_id
        and t.aluno_id = auth.uid()
    )
  );

create policy "series: aluno edita as proprias"
  on public.series_registradas for update to authenticated
  using (
    exists (
      select 1 from public.treinos t
      where t.id = series_registradas.treino_id
        and t.aluno_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.treinos t
      where t.id = series_registradas.treino_id
        and t.aluno_id = auth.uid()
    )
  );

create policy "series: aluno apaga as proprias"
  on public.series_registradas for delete to authenticated
  using (
    exists (
      select 1 from public.treinos t
      where t.id = series_registradas.treino_id
        and t.aluno_id = auth.uid()
    )
  );

create policy "series: admin gerencia"
  on public.series_registradas for all to authenticated
  using (public.papel_atual() = 'admin')
  with check (public.papel_atual() = 'admin');

-- =====================================================================
-- RLS — avaliacoes
-- Aluno lê as próprias. Personal cria e edita. Admin total.
-- =====================================================================
alter table public.avaliacoes enable row level security;

create policy "avaliacoes: aluno ve as proprias"
  on public.avaliacoes for select to authenticated
  using (aluno_id = auth.uid());

create policy "avaliacoes: personal ve e registra"
  on public.avaliacoes for select to authenticated
  using (public.papel_atual() = 'personal');

create policy "avaliacoes: personal cria"
  on public.avaliacoes for insert to authenticated
  with check (public.papel_atual() = 'personal' and criado_por = auth.uid());

create policy "avaliacoes: personal edita"
  on public.avaliacoes for update to authenticated
  using (public.papel_atual() = 'personal')
  with check (public.papel_atual() = 'personal');

create policy "avaliacoes: admin gerencia"
  on public.avaliacoes for all to authenticated
  using (public.papel_atual() = 'admin')
  with check (public.papel_atual() = 'admin');

-- =====================================================================
-- RLS — fotos_progresso
-- Aluno mexe só nas próprias. Personal vê todas. Admin total.
-- =====================================================================
alter table public.fotos_progresso enable row level security;

create policy "fotos: aluno ve as proprias"
  on public.fotos_progresso for select to authenticated
  using (aluno_id = auth.uid());

create policy "fotos: aluno registra as proprias"
  on public.fotos_progresso for insert to authenticated
  with check (aluno_id = auth.uid());

create policy "fotos: aluno apaga as proprias"
  on public.fotos_progresso for delete to authenticated
  using (aluno_id = auth.uid());

create policy "fotos: personal ve todas"
  on public.fotos_progresso for select to authenticated
  using (public.papel_atual() = 'personal');

create policy "fotos: admin gerencia"
  on public.fotos_progresso for all to authenticated
  using (public.papel_atual() = 'admin')
  with check (public.papel_atual() = 'admin');

-- =====================================================================
-- Gatilho: cria o perfil quando nasce um usuário em auth.users
-- O papel é sempre 'aluno'. Só o admin troca depois.
-- =====================================================================
create or replace function public.criar_perfil_do_usuario()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.perfis (id, nome, telefone, papel)
  values (
    new.id,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'nome', ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      'Aluno'
    ),
    new.raw_user_meta_data ->> 'telefone',
    'aluno'
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists ao_criar_usuario on auth.users;

create trigger ao_criar_usuario
  after insert on auth.users
  for each row execute function public.criar_perfil_do_usuario();

-- =====================================================================
-- Storage: bucket privado 'fotos-progresso'
-- Caminho dos arquivos: {aluno_id}/nome-do-arquivo.jpg
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit)
values ('fotos-progresso', 'fotos-progresso', false, 10485760)
on conflict (id) do nothing;

-- Aluno: só a pasta com o próprio id.
drop policy if exists "fotos storage: aluno le a propria pasta" on storage.objects;
create policy "fotos storage: aluno le a propria pasta"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'fotos-progresso'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "fotos storage: aluno envia na propria pasta" on storage.objects;
create policy "fotos storage: aluno envia na propria pasta"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'fotos-progresso'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "fotos storage: aluno troca na propria pasta" on storage.objects;
create policy "fotos storage: aluno troca na propria pasta"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'fotos-progresso'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'fotos-progresso'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "fotos storage: aluno apaga na propria pasta" on storage.objects;
create policy "fotos storage: aluno apaga na propria pasta"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'fotos-progresso'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Personal e admin: leem todas as fotos do bucket.
drop policy if exists "fotos storage: equipe le todas" on storage.objects;
create policy "fotos storage: equipe le todas"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'fotos-progresso'
    and public.papel_atual() in ('personal', 'admin')
  );

-- =====================================================================
-- Fim.
-- Depois de rodar: crie o primeiro usuário em Authentication > Users e
-- depois troque o papel dele com:
--   update public.perfis set papel = 'admin' where id = '<uuid do usuário>';
-- =====================================================================
