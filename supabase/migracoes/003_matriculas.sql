-- =====================================================================
-- Evolution — migração 003: matrículas e mensalidades
-- Rode este arquivo no SQL Editor do Supabase. Não altera o schema.sql.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Status das mensalidades: inclui 'cancelada'
-- O status é um CHECK (texto), não um enum. Removemos o CHECK antigo
-- procurando o nome real da restrição e criamos um novo com os quatro
-- valores.
-- ---------------------------------------------------------------------
do $$
declare
  restricao record;
begin
  for restricao in
    select c.conname
    from pg_constraint c
    where c.conrelid = 'public.mensalidades'::regclass
      and c.contype = 'c'
      and pg_get_constraintdef(c.oid) like '%status%'
  loop
    execute format(
      'alter table public.mensalidades drop constraint %I',
      restricao.conname
    );
  end loop;
end $$;

alter table public.mensalidades
  add constraint mensalidades_status_check
  check (status in ('pendente', 'paga', 'atrasada', 'cancelada'));

-- ---------------------------------------------------------------------
-- 2. Criar matrícula com as mensalidades do período
-- Numa única transação (a função inteira é uma transação):
--   - confere que a pessoa é aluna;
--   - confere que o plano existe e está ativo;
--   - recusa sobreposição com outra matrícula ativa;
--   - grava a matrícula (fim = início + duração do plano);
--   - grava uma mensalidade por mês de duração.
-- security invoker: vale a RLS de quem chamou, então só o admin executa.
-- ---------------------------------------------------------------------
create or replace function public.criar_matricula(
  p_aluno uuid,
  p_plano uuid,
  p_inicio date,
  p_valor_mensal numeric,
  p_dia_vencimento int
)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_papel text;
  v_plano public.planos;
  v_inicio date;
  v_fim date;
  v_dia int;
  v_matricula uuid;
  v_mes_inicio date;
  v_mes_fim date;
  v_vencimento date;
  v_indice int;
begin
  if p_aluno is null or p_plano is null then
    raise exception 'Informe o aluno e o plano da matrícula.';
  end if;

  -- A pessoa precisa existir e ter o papel 'aluno'.
  select papel into v_papel from public.perfis where id = p_aluno;

  if v_papel is null then
    raise exception 'Aluno não encontrado.';
  end if;

  if v_papel <> 'aluno' then
    raise exception 'Só é possível matricular uma pessoa com papel de aluno.';
  end if;

  -- O plano precisa existir e estar ativo.
  select * into v_plano from public.planos where id = p_plano;

  if not found then
    raise exception 'Plano não encontrado.';
  end if;

  if not v_plano.ativo then
    raise exception 'Este plano está inativo. Ative o plano ou escolha outro.';
  end if;

  if p_valor_mensal is null or p_valor_mensal < 0 then
    raise exception 'Informe o valor da mensalidade.';
  end if;

  -- Data de início: a informada ou hoje no fuso da academia.
  v_inicio := coalesce(p_inicio, (now() at time zone 'America/Sao_Paulo')::date);

  -- Dia de vencimento: o informado ou o dia do início.
  v_dia := coalesce(p_dia_vencimento, extract(day from v_inicio)::int);

  if v_dia < 1 or v_dia > 31 then
    raise exception 'O dia de vencimento deve ficar entre 1 e 31.';
  end if;

  -- Fim do período: início + duração em meses do plano.
  v_fim := (v_inicio + make_interval(months => v_plano.duracao_meses))::date;

  -- Não permite duas matrículas ativas no mesmo período.
  if exists (
    select 1
    from public.matriculas m
    where m.aluno_id = p_aluno
      and m.status = 'ativa'
      and m.inicio < v_fim
      and coalesce(m.fim, 'infinity'::date) > v_inicio
  ) then
    raise exception 'Este aluno já tem uma matrícula ativa nesse período.';
  end if;

  insert into public.matriculas (aluno_id, plano_id, inicio, fim, status)
  values (p_aluno, p_plano, v_inicio, v_fim, 'ativa')
  returning id into v_matricula;

  -- Uma mensalidade por mês de duração, começando no mês do início.
  for v_indice in 0 .. v_plano.duracao_meses - 1 loop
    v_mes_inicio := (date_trunc('month', v_inicio) + make_interval(months => v_indice))::date;
    v_mes_fim := (date_trunc('month', v_inicio) + make_interval(months => v_indice + 1) - interval '1 day')::date;

    -- Dia escolhido ou o último dia do mês, quando o mês é mais curto.
    v_vencimento := v_mes_inicio + (least(v_dia, extract(day from v_mes_fim)::int) - 1);

    -- Na primeira mensalidade, nunca antes do início da matrícula.
    if v_indice = 0 and v_vencimento < v_inicio then
      v_vencimento := v_inicio;
    end if;

    insert into public.mensalidades (matricula_id, aluno_id, vencimento, valor, status)
    values (v_matricula, p_aluno, v_vencimento, p_valor_mensal, 'pendente');
  end loop;

  return v_matricula;
end;
$$;

-- ---------------------------------------------------------------------
-- 3. Cancelar matrícula
-- Marca a matrícula como 'cancelada' e cancela só as mensalidades
-- pendentes. As pagas continuam como estão.
-- ---------------------------------------------------------------------
create or replace function public.cancelar_matricula(p_matricula uuid)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_status text;
begin
  if p_matricula is null then
    raise exception 'Informe a matrícula.';
  end if;

  select status into v_status from public.matriculas where id = p_matricula;

  if v_status is null then
    raise exception 'Matrícula não encontrada.';
  end if;

  if v_status = 'cancelada' then
    raise exception 'Esta matrícula já está cancelada.';
  end if;

  update public.matriculas
  set status = 'cancelada'
  where id = p_matricula;

  update public.mensalidades
  set status = 'cancelada'
  where matricula_id = p_matricula
    and status = 'pendente';
end;
$$;
