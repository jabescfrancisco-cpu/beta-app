-- Testes das regras das contas do Beta. Corre tudo numa transacção que é desfeita no fim (a excepção final
-- leva o resultado e anula as contas de teste): nada fica gravado. O resultado aparece como mensagem de erro.
do $$
declare
  ad uuid := '00000000-0000-4000-8000-0000000000a1';
  pe uuid := '00000000-0000-4000-8000-0000000000a2';
  ap uuid := '00000000-0000-4000-8000-0000000000a3';
  r text := '';
  n bigint;
  pid uuid;
begin
  insert into auth.users (instance_id, id, aud, role, email, raw_user_meta_data, created_at, updated_at)
  values ('00000000-0000-0000-0000-000000000000', ad, 'authenticated', 'authenticated', 'administrador@exemplo.invalid', '{"nome": "Admin de teste"}', now(), now()),
         ('00000000-0000-0000-0000-000000000000', pe, 'authenticated', 'authenticated', 'pendente@teste.invalid', '{"nome": "Pendente", "tipo": "estudante", "instituicao": "Universidade"}', now(), now()),
         ('00000000-0000-0000-0000-000000000000', ap, 'authenticated', 'authenticated', 'aprovado@teste.invalid', '{"nome": "Aprovado", "tipo": "xpto"}', now(), now());

  select count(*) into n from public.perfis where id = ad and papel = 'admin' and estado = 'aprovado';
  r := r || format('1 admin inicial validado: %s; ', n = 1);
  select count(*) into n from public.perfis where id = pe and estado = 'pendente' and papel = 'utilizador' and tipo = 'estudante' and instituicao = 'Universidade';
  r := r || format('2 registo fica pendente com os dados: %s; ', n = 1);
  select count(*) into n from public.perfis where id = ap and tipo = 'outro';
  r := r || format('3 tipo desconhecido passa a outro: %s; ', n = 1);
  select count(*) into n from public.administradores_iniciais;
  r := r || format('4 e-mail do admin sai da lista: %s; ', n = 0);

  -- Conta pendente
  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub', pe, 'role', 'authenticated')::text, true);
  select count(*) into n from public.perfis;
  r := r || format('5 pendente só vê o seu perfil: %s; ', n = 1);
  begin
    insert into public.projectos (titulo) values ('Teste');
    r := r || '6 pendente não cria projectos: false; ';
  exception when others then r := r || '6 pendente não cria projectos: true; ';
  end;
  begin
    perform public.validar_conta(ap, 'aprovado');
    r := r || '7 pendente não valida contas: false; ';
  exception when others then r := r || '7 pendente não valida contas: true; ';
  end;
  begin
    update public.perfis set estado = 'aprovado' where id = pe;
    get diagnostics n = row_count;
    r := r || format('8 pendente não se aprova a si mesmo: %s; ', n = 0);
  exception when others then r := r || '8 pendente não se aprova a si mesmo: true; ';
  end;
  begin
    perform public.lista_contas();
    r := r || '9 pendente não lista contas: false; ';
  exception when others then r := r || '9 pendente não lista contas: true; ';
  end;
  select count(*) into n from public.registar_acesso();
  r := r || format('10 registar_acesso devolve o perfil: %s; ', n = 1);

  -- Administrador
  perform set_config('request.jwt.claims', json_build_object('sub', ad, 'role', 'authenticated')::text, true);
  select count(*) into n from public.lista_contas();
  r := r || format('11 admin lista as contas: %s; ', n >= 3);
  perform public.validar_conta(ap, 'aprovado');
  select count(*) into n from public.perfis where id = ap and estado = 'aprovado' and validado_por = ad;
  r := r || format('12 admin valida uma conta: %s; ', n = 1);
  begin
    perform public.validar_conta(ad, 'bloqueado');
    r := r || '13 admin não se bloqueia: false; ';
  exception when others then r := r || '13 admin não se bloqueia: true; ';
  end;
  insert into public.projectos (titulo, conjunto, n_analises, tamanho) values ('Projecto do admin', 'pib', 2, 1000) returning id into pid;

  -- Conta aprovada
  perform set_config('request.jwt.claims', json_build_object('sub', ap, 'role', 'authenticated')::text, true);
  insert into public.projectos (titulo, conjunto, n_analises, tamanho) values ('Meu projecto', 'ipc', 3, 2000);
  select count(*) into n from public.projectos;
  r := r || format('14 aprovado cria e vê só os seus projectos: %s; ', n = 1);
  update public.projectos set titulo = 'Roubado' where id = pid;
  get diagnostics n = row_count;
  r := r || format('15 aprovado não altera projectos alheios: %s; ', n = 0);
  delete from public.projectos where id = pid;
  get diagnostics n = row_count;
  r := r || format('16 aprovado não apaga projectos alheios: %s; ', n = 0);
  begin
    insert into public.projectos (utilizador, titulo) values (ad, 'Em nome de outro');
    r := r || '17 aprovado não cria em nome de outro: false; ';
  exception when others then r := r || '17 aprovado não cria em nome de outro: true; ';
  end;
  begin
    perform public.definir_papel(ap, 'admin');
    r := r || '18 aprovado não se torna admin: false; ';
  exception when others then r := r || '18 aprovado não se torna admin: true; ';
  end;

  -- Conta bloqueada perde o acesso aos projectos
  perform set_config('request.jwt.claims', json_build_object('sub', ad, 'role', 'authenticated')::text, true);
  perform public.validar_conta(ap, 'bloqueado');
  perform set_config('request.jwt.claims', json_build_object('sub', ap, 'role', 'authenticated')::text, true);
  select count(*) into n from public.projectos;
  r := r || format('19 bloqueado deixa de ver os projectos: %s; ', n = 0);

  -- Visitante sem sessão
  reset role;
  set local role anon;
  perform set_config('request.jwt.claims', '{"role": "anon"}', true);
  select count(*) into n from public.perfis;
  r := r || format('20 visitante não vê perfis: %s', n = 0);
  reset role;
  raise exception 'RESULTADOS: %', r;
end $$;
