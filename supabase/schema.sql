-- Unigrade: sincronização do backup do aluno.
-- Cole no Supabase: SQL Editor -> New query -> Run.
-- Uma linha por usuário, com o mesmo JSON do "Fazer backup" do app.

create table if not exists public.backups (
  user_id       uuid primary key references auth.users(id) on delete cascade,
  dados         jsonb       not null,
  atualizado_em timestamptz not null default now()
);

alter table public.backups enable row level security;

-- Cada usuário só enxerga e altera a própria linha.
create policy "backups_select_proprio" on public.backups
  for select using (auth.uid() = user_id);
create policy "backups_insert_proprio" on public.backups
  for insert with check (auth.uid() = user_id);
create policy "backups_update_proprio" on public.backups
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "backups_delete_proprio" on public.backups
  for delete using (auth.uid() = user_id);

-- Mantém atualizado_em correto a cada gravação.
create or replace function public.tocar_atualizado_em() returns trigger
language plpgsql as $$
begin new.atualizado_em = now(); return new; end $$;

drop trigger if exists backups_atualizado_em on public.backups;
create trigger backups_atualizado_em before update on public.backups
  for each row execute function public.tocar_atualizado_em();

-- Permissão de tabela só para quem está logado (o RLS acima restringe às próprias linhas).
-- O papel anon (visitante sem login) fica sem acesso nenhum.
grant select, insert, update, delete on public.backups to authenticated;
