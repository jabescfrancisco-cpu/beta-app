// Cliente mínimo do Supabase (autenticação, base de dados e armazenamento), sem bibliotecas externas: pedidos
// directos às APIs REST. A sessão fica no navegador (localStorage) e renova-se antes de expirar.
// A chave usada é a publicável: a protecção dos dados está nas regras da base de dados (supabase/contas.sql).

const CHAVE_SESSAO = 'beta-sessao';

export class ErroContas extends Error {
  constructor(mensagem, { codigo = '', estado = 0, rede = false } = {}) {
    super(mensagem);
    this.codigo = codigo;
    this.estado = estado;
    this.rede = rede;
  }
}

// Mensagens em português para os erros mais comuns da autenticação.
const MENSAGENS = {
  invalid_credentials: 'O e-mail ou a palavra-passe não estão certos.',
  email_not_confirmed: 'Este e-mail ainda não foi confirmado.',
  user_already_exists: 'Já existe uma conta com este e-mail. Entre com a palavra-passe ou peça uma nova.',
  email_exists: 'Já existe uma conta com este e-mail. Entre com a palavra-passe ou peça uma nova.',
  weak_password: 'A palavra-passe é demasiado fraca: use pelo menos 8 caracteres, com letras e números.',
  same_password: 'A nova palavra-passe tem de ser diferente da anterior.',
  over_request_rate_limit: 'Demasiadas tentativas seguidas. Espere um pouco e tente de novo.',
  over_email_send_rate_limit: 'Foram pedidos demasiados e-mails. Espere um pouco e tente de novo.',
  email_address_not_authorized: 'O envio de e-mails para este endereço ainda não está activo. Contacte a Data Kapital em datakapitalz.com.',
  email_address_invalid: 'O endereço de e-mail não é válido.',
  validation_failed: 'Verifique o e-mail e a palavra-passe.',
  signup_disabled: 'Os registos estão fechados de momento.',
  user_banned: 'O acesso desta conta está suspenso.',
  session_not_found: 'A sessão terminou. Entre de novo.',
  refresh_token_not_found: 'A sessão terminou. Entre de novo.',
  refresh_token_already_used: 'A sessão terminou. Entre de novo.',
  otp_expired: 'A ligação expirou ou já foi usada. Peça uma nova.',
};

function mensagemDe(corpo, estado) {
  const codigo = (corpo && (corpo.error_code || corpo.code || corpo.error)) || '';
  if (MENSAGENS[codigo]) return { codigo, texto: MENSAGENS[codigo] };
  const bruto = String((corpo && (corpo.msg || corpo.message || corpo.error_description || corpo.error)) || '');
  if (/already registered|already been registered/i.test(bruto)) return { codigo: 'user_already_exists', texto: MENSAGENS.user_already_exists };
  if (/invalid login credentials/i.test(bruto)) return { codigo: 'invalid_credentials', texto: MENSAGENS.invalid_credentials };
  if (/not authorized/i.test(bruto) && /email/i.test(bruto)) return { codigo: 'email_address_not_authorized', texto: MENSAGENS.email_address_not_authorized };
  if (/password/i.test(bruto) && /(least|weak|short)/i.test(bruto)) return { codigo: 'weak_password', texto: MENSAGENS.weak_password };
  if (estado === 429) return { codigo: 'over_request_rate_limit', texto: MENSAGENS.over_request_rate_limit };
  if (estado === 413 || /exceeded the maximum allowed size|payload too large/i.test(bruto)) {
    return { codigo: 'demasiado_grande', texto: 'O projecto é demasiado grande para guardar no perfil (máximo de 20 MB depois de comprimido).' };
  }
  if (/row-level security|permission denied/i.test(bruto)) return { codigo: 'sem_acesso', texto: 'A sua conta não tem acesso a esta operação.' };
  if (/object not found/i.test(bruto) || (corpo && String(corpo.statusCode) === '404')) {
    return { codigo: 'nao_encontrado', texto: 'O ficheiro do projecto não foi encontrado.' };
  }
  // As funções da base de dados (raise exception) devolvem mensagens já em português.
  if (bruto && (corpo && (corpo.code === 'P0001' || corpo.code === '42501') || /[áéíóúãõçÀ-ÿ]/i.test(bruto))) return { codigo, texto: bruto };
  return { codigo, texto: bruto ? `Erro do servidor das contas: ${bruto}` : `Erro do servidor das contas (${estado}).` };
}

export function criarCliente({ url, chave }) {
  const base = String(url || '').replace(/\/$/, '');
  let sessao = lerSessao();
  let renovacao = null;
  const ouvintes = new Set();

  function lerSessao() {
    try { return JSON.parse(localStorage.getItem(CHAVE_SESSAO) || 'null'); } catch { return null; }
  }
  function gravar(s) {
    sessao = s;
    try { if (s) localStorage.setItem(CHAVE_SESSAO, JSON.stringify(s)); else localStorage.removeItem(CHAVE_SESSAO); } catch { /* sem armazenamento */ }
    for (const f of ouvintes) f(s);
  }
  function deResposta(j) {
    const agora = Math.floor(Date.now() / 1000);
    return { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: j.expires_at || agora + (j.expires_in || 3600),
      user: j.user ? { id: j.user.id, email: j.user.email } : (sessao && sessao.user) || null };
  }

  async function pedir(caminho, { metodo = 'GET', corpo, cabecalhos = {}, token = null, bruto = false, tipo = 'json' } = {}) {
    const h = { apikey: chave, ...cabecalhos };
    if (token) h.Authorization = `Bearer ${token}`;
    let dados = corpo;
    if (corpo !== undefined && !(corpo instanceof Blob) && typeof corpo !== 'string') {
      dados = JSON.stringify(corpo);
      h['Content-Type'] = h['Content-Type'] || 'application/json';
    }
    let r;
    try {
      r = await fetch(`${base}${caminho}`, { method: metodo, headers: h, body: dados, cache: 'no-store' });
    } catch {
      throw new ErroContas('Sem ligação ao servidor das contas. Verifique a Internet.', { rede: true });
    }
    if (!r.ok) {
      let j = null;
      try { j = await r.json(); } catch { j = null; }
      const { codigo, texto } = mensagemDe(j, r.status);
      throw new ErroContas(texto, { codigo, estado: r.status });
    }
    if (bruto) return r;
    if (r.status === 204) return null;
    if (tipo === 'blob') return r.blob();
    const t = await r.text();
    return t ? JSON.parse(t) : null;
  }

  // Token válido para os pedidos autenticados; renova a sessão se faltar menos de um minuto para expirar.
  async function token() {
    if (!sessao) return null;
    if (sessao.expires_at - Math.floor(Date.now() / 1000) > 60) return sessao.access_token;
    return renovar();
  }

  function renovar() {
    if (!sessao) return Promise.resolve(null);
    if (!renovacao) {
      renovacao = pedir('/auth/v1/token?grant_type=refresh_token', { metodo: 'POST', corpo: { refresh_token: sessao.refresh_token } })
        .then((j) => { gravar(deResposta(j)); return sessao.access_token; })
        .catch((e) => { if (!e.rede) gravar(null); throw e; })
        .finally(() => { renovacao = null; });
    }
    return renovacao;
  }

  // Pedido autenticado; se o servidor responder 401, renova uma vez e repete.
  async function autenticado(caminho, opcoes = {}) {
    const t = await token();
    if (!t) throw new ErroContas('A sessão terminou. Entre de novo.', { codigo: 'session_not_found', estado: 401 });
    try {
      return await pedir(caminho, { ...opcoes, token: t });
    } catch (e) {
      if (e.estado !== 401) throw e;
      const t2 = await renovar();
      return pedir(caminho, { ...opcoes, token: t2 });
    }
  }

  return {
    get sessao() { return sessao; },
    aoMudar(f) { ouvintes.add(f); return () => ouvintes.delete(f); },
    recarregarSessao() { sessao = lerSessao(); return sessao; },
    guardarSessaoDoEndereco(p) {
      gravar(deResposta({ access_token: p.access_token, refresh_token: p.refresh_token, expires_at: Number(p.expires_at) || 0,
        expires_in: Number(p.expires_in) || 3600, user: null }));
    },
    renovar,

    async registar({ email, palavraPasse, dados, voltarA }) {
      const j = await pedir(`/auth/v1/signup${voltarA ? `?redirect_to=${encodeURIComponent(voltarA)}` : ''}`,
        { metodo: 'POST', corpo: { email, password: palavraPasse, data: dados } });
      if (j && j.access_token) { gravar(deResposta(j)); return { sessao: true }; }
      return { sessao: false };
    },
    async entrar({ email, palavraPasse }) {
      const j = await pedir('/auth/v1/token?grant_type=password', { metodo: 'POST', corpo: { email, password: palavraPasse } });
      gravar(deResposta(j));
    },
    async sair() {
      const t = sessao && sessao.access_token;
      gravar(null);
      if (t) { try { await pedir('/auth/v1/logout', { metodo: 'POST', token: t }); } catch { /* a sessão local já terminou */ } }
    },
    terminarLocal() { gravar(null); },
    recuperar({ email, voltarA }) {
      return pedir(`/auth/v1/recover${voltarA ? `?redirect_to=${encodeURIComponent(voltarA)}` : ''}`, { metodo: 'POST', corpo: { email } });
    },
    async mudarPalavraPasse(palavraPasse) {
      const j = await autenticado('/auth/v1/user', { metodo: 'PUT', corpo: { password: palavraPasse } });
      if (j && j.email && sessao) gravar({ ...sessao, user: { id: j.id, email: j.email } });
    },
    async utilizador() {
      const j = await autenticado('/auth/v1/user');
      if (j && sessao) gravar({ ...sessao, user: { id: j.id, email: j.email } });
      return j;
    },

    // Base de dados (PostgREST)
    rpc(funcao, args = {}) { return autenticado(`/rest/v1/rpc/${funcao}`, { metodo: 'POST', corpo: args }); },
    selecionar(tabela, consulta) { return autenticado(`/rest/v1/${tabela}?${consulta}`); },
    inserir(tabela, linha) {
      return autenticado(`/rest/v1/${tabela}`, { metodo: 'POST', corpo: linha, cabecalhos: { Prefer: 'return=representation' } });
    },
    actualizar(tabela, filtro, alteracoes) {
      return autenticado(`/rest/v1/${tabela}?${filtro}`, { metodo: 'PATCH', corpo: alteracoes, cabecalhos: { Prefer: 'return=representation' } });
    },
    apagar(tabela, filtro) { return autenticado(`/rest/v1/${tabela}?${filtro}`, { metodo: 'DELETE' }); },

    // Armazenamento (ficheiros privados)
    carregarFicheiro(balde, caminho, blob, tipoConteudo) {
      return autenticado(`/storage/v1/object/${balde}/${caminho}`, { metodo: 'POST', corpo: blob,
        cabecalhos: { 'Content-Type': tipoConteudo, 'x-upsert': 'true', 'cache-control': 'no-cache' } });
    },
    lerFicheiro(balde, caminho) {
      return autenticado(`/storage/v1/object/authenticated/${balde}/${caminho}?v=${Date.now()}`, { tipo: 'blob' });
    },
    apagarFicheiro(balde, caminho) { return autenticado(`/storage/v1/object/${balde}/${caminho}`, { metodo: 'DELETE' }); },
  };
}
