-- =====================================================================
-- Migração 002 — e-mail na tabela perfis
-- Rode este arquivo no SQL Editor do Supabase depois do schema.sql.
-- O e-mail fica em perfis para a lista de pessoas do administrador não
-- precisar consultar auth.users.
-- =====================================================================

-- 1. Coluna do e-mail. Pode ficar vazia nas linhas antigas.
alter table public.perfis add column if not exists email text;

-- 2. Índice único para impedir dois perfis com o mesmo e-mail.
--    É parcial (where email is not null), por isso vários nulos podem
--    existir ao mesmo tempo. Compara sem diferenciar maiúsculas.
create unique index if not exists perfis_email_unico
  on public.perfis (lower(email))
  where email is not null;

-- 3. Preenche o e-mail de quem já está cadastrado em auth.users.
--    Só toca nas linhas que ainda estão sem e-mail.
update public.perfis p
set email = u.email
from auth.users u
where u.id = p.id
  and p.email is null
  and u.email is not null;
