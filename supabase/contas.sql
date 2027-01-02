-- Beta · Data Kapital: contas, validação do acesso pelo administrador, projectos e dados guardados no perfil.
-- Corre-se no editor SQL do Supabase. Pode correr-se de novo: não apaga dados e repõe as regras.
--
-- Modelo:
--   perfis           uma linha por conta (criada automaticamente no registo), com o estado do acesso
--                    (pendente, aprovado ou bloqueado) e o papel (utilizador ou admin);
--   projectos        os projectos que cada pessoa guarda no seu perfil (o conteúdo, comprimido,
--                    fica no armazenamento privado «projectos», na pasta com o id da conta);
--   dados            os conjuntos de dados que cada pessoa guarda no perfil (o conteúdo, comprimido, fica no
--                    mesmo armazenamento, na subpasta «dados» da pasta da conta);
--   administradores_iniciais
--                    e-mails que entram logo como administradores validados (o primeiro administrador).
-- Só contas aprovadas guardam e abrem projectos e dados; só administradores vêem as contas e mudam o seu estado.

-- 1. Perfis ------------------------------------------------------------------------------------------
create table if not exists public.perfis (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null default '',
  nome text not null default '',
  instituicao text not null default '',
  tipo text not null default 'outro',
  estado text not null default 'pendente',
  papel text not null default 'utilizador',
  criado_em timestamptz not null default now(),
  validado_em timestamptz,
  validado_por uuid references auth.users (id) on delete set null,
  ultimo_acesso timestamptz,
  constraint perfis_tipo_ck check (tipo in ('estudante', 'investigador', 'empresa', 'banca', 'instituicao_publica', 'outro')),
  constraint perfis_estado_ck check (estado in ('pendente', 'aprovado', 'bloqueado')),
  constraint perfis_papel_ck check (papel in ('utilizador', 'admin')),
  constraint perfis_nome_ck check (char_length(nome) <= 120),
  constraint perfis_instituicao_ck check (char_length(instituicao) <= 160)
);
alter table public.perfis enable row level security;
revoke insert, update, delete on public.perfis from anon, authenticated;

create table if not exists public.administradores_iniciais (email text primary key);
alter table public.administradores_iniciais enable row level security;
revoke all on public.administradores_iniciais from anon, authenticated;
-- Antes de correr num projecto novo, troque o e-mail pelo do primeiro administrador.
insert into public.administradores_iniciais (email) values ('administrador@exemplo.invalid') on conflict do nothing;

-- 2. Funções de apoio às regras (security definer: lêem os perfis sem depender das próprias regras) -----
create or replace function public.e_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.perfis p where p.id = (select auth.uid()) and p.papel = 'admin' and p.estado = 'aprovado');
$$;

create or replace function public.e_aprovado() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.perfis p where p.id = (select auth.uid()) and p.estado = 'aprovado');
$$;

-- 3. Perfil criado no registo; os e-mails de administradores_iniciais entram validados e saem da lista ----
create or replace function public.criar_perfil() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  dados jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  admin boolean := exists (select 1 from public.administradores_iniciais a where lower(a.email) = lower(coalesce(new.email, '')));
  t text := coalesce(dados ->> 'tipo', 'outro');
begin
  if t not in ('estudante', 'investigador', 'empresa', 'banca', 'instituicao_publica', 'outro') then t := 'outro'; end if;
  insert into public.perfis (id, email, nome, instituicao, tipo, estado, papel, validado_em)
  values (new.id, coalesce(new.email, ''), left(btrim(coalesce(dados ->> 'nome', '')), 120),
          left(btrim(coalesce(dados ->> 'instituicao', '')), 160), t,
          case when admin then 'aprovado' else 'pendente' end,
          case when admin then 'admin' else 'utilizador' end,
          case when admin then now() end)
  on conflict (id) do nothing;
  if admin then delete from public.administradores_iniciais a where lower(a.email) = lower(new.email); end if;
  return new;
end $$;

drop trigger if exists ao_criar_utilizador on auth.users;
create trigger ao_criar_utilizador after insert on auth.users for each row execute function public.criar_perfil();

-- 4. Regras dos perfis: cada pessoa vê o seu; o administrador vê todos. As alterações passam por funções. --
drop policy if exists "perfis: o proprio ou um administrador" on public.perfis;
create policy "perfis: o proprio ou um administrador" on public.perfis for select to authenticated
  using (id = (select auth.uid()) or public.e_admin());

-- Regista o acesso e devolve o perfil (chamada ao entrar no Beta).
create or replace function public.registar_acesso() returns setof public.perfis
language sql volatile security definer set search_path = '' as $$
  update public.perfis set ultimo_acesso = now() where id = (select auth.uid()) returning *;
$$;

create or replace function public.actualizar_perfil(novo_nome text, nova_instituicao text, novo_tipo text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if novo_tipo not in ('estudante', 'investigador', 'empresa', 'banca', 'instituicao_publica', 'outro') then
    raise exception 'Perfil desconhecido.';
  end if;
  update public.perfis set nome = left(btrim(coalesce(novo_nome, '')), 120), instituicao = left(btrim(coalesce(nova_instituicao, '')), 160),
    tipo = novo_tipo where id = (select auth.uid());
end $$;

-- 5. Administração das contas ----------------------------------------------------------------------------
create or replace function public.validar_conta(conta uuid, novo_estado text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.e_admin() then raise exception 'Só um administrador pode mudar o acesso das contas.' using errcode = '42501'; end if;
  if novo_estado not in ('pendente', 'aprovado', 'bloqueado') then raise exception 'Estado desconhecido.'; end if;
  if conta = (select auth.uid()) then raise exception 'Não pode mudar o acesso da sua própria conta.'; end if;
  update public.perfis set estado = novo_estado, validado_por = (select auth.uid()),
    validado_em = case when novo_estado = 'aprovado' then now() else validado_em end
  where id = conta;
  if not found then raise exception 'Conta não encontrada.'; end if;
end $$;

create or replace function public.definir_papel(conta uuid, novo_papel text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.e_admin() then raise exception 'Só um administrador pode mudar o papel das contas.' using errcode = '42501'; end if;
  if novo_papel not in ('utilizador', 'admin') then raise exception 'Papel desconhecido.'; end if;
  if conta = (select auth.uid()) then raise exception 'Não pode mudar o papel da sua própria conta.'; end if;
  update public.perfis set papel = novo_papel where id = conta;
  if not found then raise exception 'Conta não encontrada.'; end if;
end $$;

-- 6. Projectos guardados no perfil ------------------------------------------------------------------------
create table if not exists public.projectos (
  id uuid primary key default gen_random_uuid(),
  utilizador uuid not null default auth.uid() references auth.users (id) on delete cascade,
  titulo text not null,
  conjunto text not null default '',
  n_analises integer not null default 0,
  tamanho integer not null default 0,
  criado_em timestamptz not null default now(),
  actualizado_em timestamptz not null default now(),
  constraint projectos_titulo_ck check (char_length(btrim(titulo)) between 1 and 160),
  constraint projectos_conjunto_ck check (char_length(conjunto) <= 300),
  constraint projectos_tamanho_ck check (tamanho between 0 and 20971520)
);
create index if not exists projectos_utilizador_idx on public.projectos (utilizador, actualizado_em desc);
alter table public.projectos enable row level security;

create or replace function public.projectos_antes() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.criado_em := now();
    new.actualizado_em := now();
    if (select count(*) from public.projectos p where p.utilizador = new.utilizador) >= 100 then
      raise exception 'Chegou ao limite de 100 projectos guardados. Apague algum para guardar outro.';
    end if;
  else
    new.utilizador := old.utilizador;
    new.criado_em := old.criado_em;
    new.actualizado_em := now();
  end if;
  return new;
end $$;
drop trigger if exists projectos_antes on public.projectos;
create trigger projectos_antes before insert or update on public.projectos for each row execute function public.projectos_antes();

drop policy if exists "projectos: ver os proprios" on public.projectos;
drop policy if exists "projectos: criar" on public.projectos;
drop policy if exists "projectos: alterar os proprios" on public.projectos;
drop policy if exists "projectos: apagar os proprios" on public.projectos;
create policy "projectos: ver os proprios" on public.projectos for select to authenticated
  using (utilizador = (select auth.uid()) and public.e_aprovado());
create policy "projectos: criar" on public.projectos for insert to authenticated
  with check (utilizador = (select auth.uid()) and public.e_aprovado());
create policy "projectos: alterar os proprios" on public.projectos for update to authenticated
  using (utilizador = (select auth.uid()) and public.e_aprovado())
  with check (utilizador = (select auth.uid()));
create policy "projectos: apagar os proprios" on public.projectos for delete to authenticated
  using (utilizador = (select auth.uid()) and public.e_aprovado());

-- Lista das contas para o painel do administrador, com o número de projectos e o espaço ocupado.
-- (Em 0.15 a função ganha uma coluna: apaga-se antes de a criar, para o guião poder correr de novo.)
drop function if exists public.lista_contas();
create function public.lista_contas() returns table (
  id uuid, email text, nome text, instituicao text, tipo text, estado text, papel text,
  criado_em timestamptz, validado_em timestamptz, ultimo_acesso timestamptz, n_projectos bigint, espaco bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.e_admin() then raise exception 'Só um administrador pode ver as contas.' using errcode = '42501'; end if;
  return query
    select p.id, p.email, p.nome, p.instituicao, p.tipo, p.estado, p.papel, p.criado_em, p.validado_em, p.ultimo_acesso,
           count(j.id), coalesce(sum(j.tamanho), 0)::bigint
    from public.perfis p left join public.projectos j on j.utilizador = p.id
    group by p.id
    order by (p.estado = 'pendente') desc, p.criado_em desc;
end $$;

revoke all on function public.validar_conta(uuid, text), public.definir_papel(uuid, text), public.lista_contas(),
  public.registar_acesso(), public.actualizar_perfil(text, text, text) from anon, public;
grant execute on function public.validar_conta(uuid, text), public.definir_papel(uuid, text), public.lista_contas(),
  public.registar_acesso(), public.actualizar_perfil(text, text, text) to authenticated;

-- A função do gatilho só corre quando se cria uma conta: ninguém a chama pela API.
revoke execute on function public.criar_perfil() from public, anon, authenticated;
grant execute on function public.criar_perfil() to supabase_auth_admin;
-- As verificações usadas nas regras de acesso só fazem sentido com sessão iniciada.
revoke execute on function public.e_admin(), public.e_aprovado() from public, anon;
grant execute on function public.e_admin(), public.e_aprovado() to authenticated;

-- 7. Armazenamento privado do conteúdo dos projectos: <id da conta>/<id do projecto>.json.gz -----------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('projectos', 'projectos', false, 20971520, array['application/gzip', 'application/json'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "projectos: ler os proprios ficheiros" on storage.objects;
drop policy if exists "projectos: carregar ficheiros" on storage.objects;
drop policy if exists "projectos: substituir ficheiros" on storage.objects;
drop policy if exists "projectos: apagar ficheiros" on storage.objects;
create policy "projectos: ler os proprios ficheiros" on storage.objects for select to authenticated
  using (bucket_id = 'projectos' and (storage.foldername(name))[1] = (select auth.uid())::text and public.e_aprovado());
create policy "projectos: carregar ficheiros" on storage.objects for insert to authenticated
  with check (bucket_id = 'projectos' and (storage.foldername(name))[1] = (select auth.uid())::text and public.e_aprovado());
create policy "projectos: substituir ficheiros" on storage.objects for update to authenticated
  using (bucket_id = 'projectos' and (storage.foldername(name))[1] = (select auth.uid())::text and public.e_aprovado())
  with check (bucket_id = 'projectos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "projectos: apagar ficheiros" on storage.objects for delete to authenticated
  using (bucket_id = 'projectos' and (storage.foldername(name))[1] = (select auth.uid())::text and public.e_aprovado());

-- 0.14: fotografia de perfil. Fica na própria linha do perfil, como imagem WebP, JPEG ou PNG em data URL com menos de
-- 150 KB (o Beta recorta-a e reduz-a a 256 × 256 no navegador). Só o titular a altera, pela função abaixo; a leitura segue
-- a regra dos perfis (o próprio ou um administrador).
alter table public.perfis add column if not exists foto text
  check (foto is null or (octet_length(foto) <= 150000 and foto ~ '^data:image/(webp|jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$'));
create or replace function public.actualizar_foto(nova_foto text) returns void
language plpgsql security definer set search_path to '' as $$
begin
  if nova_foto is not null and (octet_length(nova_foto) > 150000 or nova_foto !~ '^data:image/(webp|jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$') then
    raise exception 'A fotografia tem de ser uma imagem WebP, JPEG ou PNG com menos de 150 KB.';
  end if;
  update public.perfis set foto = nova_foto where id = (select auth.uid());
end $$;
revoke all on function public.actualizar_foto(text) from public, anon;
grant execute on function public.actualizar_foto(text) to authenticated;

-- 0.15: dados guardados no perfil. Os conjuntos que a pessoa introduz (ficheiros, dados colados ou escritos, folhas de
-- trabalho) guardam-se à parte dos projectos, para voltarem a aparecer no catálogo em «Os meus dados». O conteúdo,
-- comprimido, fica no armazenamento privado «projectos», em <id da conta>/dados/<id>.json.gz, com as regras de acesso
-- dos projectos (a primeira pasta é a da conta). «resumo» guarda a frequência, a fonte e os nomes das variáveis.
create table if not exists public.dados (
  id uuid primary key default gen_random_uuid(),
  utilizador uuid not null default auth.uid() references auth.users (id) on delete cascade,
  titulo text not null,
  descricao text not null default '',
  n_variaveis integer not null default 0,
  n_linhas integer not null default 0,
  tamanho integer not null default 0,
  resumo jsonb not null default '{}'::jsonb,
  criado_em timestamptz not null default now(),
  actualizado_em timestamptz not null default now(),
  constraint dados_titulo_ck check (char_length(btrim(titulo)) between 1 and 160),
  constraint dados_descricao_ck check (char_length(descricao) <= 300),
  constraint dados_contagens_ck check (n_variaveis between 0 and 100000 and n_linhas between 0 and 10000000),
  constraint dados_tamanho_ck check (tamanho between 0 and 20971520),
  constraint dados_resumo_ck check (jsonb_typeof(resumo) = 'object' and octet_length(resumo::text) <= 60000)
);
create index if not exists dados_utilizador_idx on public.dados (utilizador, actualizado_em desc);
alter table public.dados enable row level security;

create or replace function public.dados_antes() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.criado_em := now();
    new.actualizado_em := now();
    if (select count(*) from public.dados d where d.utilizador = new.utilizador) >= 200 then
      raise exception 'Chegou ao limite de 200 conjuntos de dados guardados. Apague algum para guardar outro.';
    end if;
  else
    new.utilizador := old.utilizador;
    new.criado_em := old.criado_em;
    new.actualizado_em := now();
  end if;
  return new;
end $$;
drop trigger if exists dados_antes on public.dados;
create trigger dados_antes before insert or update on public.dados for each row execute function public.dados_antes();

drop policy if exists "dados: ver os proprios" on public.dados;
drop policy if exists "dados: criar" on public.dados;
drop policy if exists "dados: alterar os proprios" on public.dados;
drop policy if exists "dados: apagar os proprios" on public.dados;
create policy "dados: ver os proprios" on public.dados for select to authenticated
  using (utilizador = (select auth.uid()) and public.e_aprovado());
create policy "dados: criar" on public.dados for insert to authenticated
  with check (utilizador = (select auth.uid()) and public.e_aprovado());
create policy "dados: alterar os proprios" on public.dados for update to authenticated
  using (utilizador = (select auth.uid()) and public.e_aprovado())
  with check (utilizador = (select auth.uid()));
create policy "dados: apagar os proprios" on public.dados for delete to authenticated
  using (utilizador = (select auth.uid()) and public.e_aprovado());

-- A lista das contas passa a contar também os conjuntos de dados guardados; o espaço soma projectos e dados.
drop function if exists public.lista_contas();
create function public.lista_contas() returns table (
  id uuid, email text, nome text, instituicao text, tipo text, estado text, papel text,
  criado_em timestamptz, validado_em timestamptz, ultimo_acesso timestamptz, n_projectos bigint, espaco bigint, n_dados bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.e_admin() then raise exception 'Só um administrador pode ver as contas.' using errcode = '42501'; end if;
  return query
    select p.id, p.email, p.nome, p.instituicao, p.tipo, p.estado, p.papel, p.criado_em, p.validado_em, p.ultimo_acesso,
           (select count(*) from public.projectos j where j.utilizador = p.id),
           ((select coalesce(sum(j.tamanho), 0) from public.projectos j where j.utilizador = p.id)
             + (select coalesce(sum(d.tamanho), 0) from public.dados d where d.utilizador = p.id))::bigint,
           (select count(*) from public.dados d where d.utilizador = p.id)
    from public.perfis p
    order by (p.estado = 'pendente') desc, p.criado_em desc;
end $$;
revoke all on function public.lista_contas() from anon, public;
grant execute on function public.lista_contas() to authenticated;

-- Verificação final: tabelas, funções e regras criadas.
select 'perfis' as objecto, count(*)::text as linhas from public.perfis
union all select 'projectos', count(*)::text from public.projectos
union all select 'dados', count(*)::text from public.dados
union all select 'administradores_iniciais', count(*)::text from public.administradores_iniciais
union all select 'regras', count(*)::text from pg_policies where (schemaname = 'public' and tablename in ('perfis', 'projectos', 'dados'))
  or (schemaname = 'storage' and tablename = 'objects' and policyname like 'projectos:%');
