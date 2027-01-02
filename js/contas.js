// Contas do Beta (só no site público): entrada com e-mail e palavra-passe, validação de cada conta pelo administrador,
// projectos guardados no perfil e painel de administração. Na pré-visualização em claude.ai não há contas.
import { CONFIG } from './config.js';
import { criarCliente, ErroContas } from './supabase.js';
import { esc, fmtInt } from './formato.js';
import { registarPerfil } from './dados-guardados.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const BALDE = 'projectos';
const CHAVE_PERFIL = 'beta-perfil';
const ENDERECO = () => `${location.origin}${location.pathname}`;
const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
export const TIPOS = { estudante: 'Estudante', investigador: 'Investigador', empresa: 'Empresa', banca: 'Banca',
  instituicao_publica: 'Instituição pública', outro: 'Outro' };
const ESTADOS = { pendente: 'Pendente', aprovado: 'Validada', bloqueado: 'Bloqueada' };

let cli = null;
let app = null;
let perfil = null;
let actual = null; // projecto do perfil aberto ou guardado nesta sessão: { id, titulo }
let contas = [];
let filtroAdmin = 'pendente';

// Contas activas só no site público (https, fora do claude.ai) ou num teste local com ?contas.
export function contasActivas() {
  if (!CONFIG.supabase || !CONFIG.supabase.url || !CONFIG.supabase.chave) return false;
  let dentro = true;
  try { dentro = window.top !== window; } catch { dentro = true; }
  if (dentro || window.claude || /(^|\.)(claude\.ai|claude\.com|claudeusercontent\.com|claude\.site)$/.test(location.hostname)) return false;
  return location.protocol === 'https:' || new URLSearchParams(location.search).has('contas');
}

export const sessaoActiva = () => !!(perfil && perfil.estado === 'aprovado');
export function esquecerProjectoDoPerfil() { actual = null; }

function dataHora(iso, comHora = true) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  const base = `${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}`;
  return comHora ? `${base}, ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` : base;
}

function tamanhoTexto(b) {
  if (!b) return '0 kB';
  if (b < 1024 * 1024) return `${fmtInt(Math.max(1, Math.round(b / 1024)))} kB`;
  return `${(b / 1024 / 1024).toLocaleString('pt-PT', { maximumFractionDigits: 1 })} MB`;
}

// «2 projectos e 1 conjunto de dados, 1,2 MB» (o espaço soma projectos e dados guardados).
function guardadoNoPerfil(c) {
  const np = Number(c.n_projectos) || 0, nd = Number(c.n_dados) || 0, esp = Number(c.espaco) || 0;
  const partes = [np === 1 ? '1 projecto' : `${fmtInt(np)} projectos`];
  if (nd) partes.push(nd === 1 ? '1 conjunto de dados' : `${fmtInt(nd)} conjuntos de dados`);
  return `${partes.join(' e ')}${esp ? `, ${tamanhoTexto(esp)}` : ''}`;
}

function iniciais(p) {
  const nome = (p && (p.nome || p.email)) || '';
  const partes = nome.replace(/@.*/, '').split(/[\s._-]+/).filter(Boolean);
  return ((partes[0] || '?')[0] + (partes.length > 1 ? partes[partes.length - 1][0] : '')).toUpperCase();
}

// Avatar: a fotografia do perfil, se houver, ou as iniciais.
function pintarAvatar(el, p) {
  if (!el) return;
  const foto = p && p.foto;
  el.classList.toggle('com-foto', !!foto);
  el.style.backgroundImage = foto ? `url("${foto}")` : '';
  el.textContent = foto ? '' : iniciais(p);
}

// Recorta ao centro, reduz a 256 × 256 e comprime (WebP, ou JPEG onde o navegador não escreve WebP), abaixo de 150 KB.
async function prepararFoto(ficheiro) {
  if (!/^image\/(png|jpeg|webp)$/.test(ficheiro.type)) throw new Error('Escolha uma imagem PNG, JPEG ou WebP.');
  if (ficheiro.size > 15 * 1024 * 1024) throw new Error('A imagem tem mais de 15 MB. Escolha uma mais pequena.');
  const url = URL.createObjectURL(ficheiro);
  try {
    const img = await new Promise((ok, falha) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => falha(new Error('Não foi possível ler a imagem.')); i.src = url; });
    const lado = Math.min(img.naturalWidth, img.naturalHeight);
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const g = c.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, (img.naturalWidth - lado) / 2, (img.naturalHeight - lado) / 2, lado, lado, 0, 0, 256, 256);
    for (const [tipo, qualidade] of [['image/webp', 0.86], ['image/webp', 0.7], ['image/jpeg', 0.86], ['image/jpeg', 0.7]]) {
      const dados = c.toDataURL(tipo, qualidade);
      if (dados.startsWith(`data:${tipo};`) && dados.length <= 150000) return dados;
    }
    throw new Error('Não foi possível reduzir a imagem o suficiente. Experimente outra.');
  } finally { URL.revokeObjectURL(url); }
}

function guardarPerfilLocal(p) {
  try { if (p) localStorage.setItem(CHAVE_PERFIL, JSON.stringify({ ...p, guardado: Date.now() })); else localStorage.removeItem(CHAVE_PERFIL); } catch { /* sem armazenamento */ }
}
function perfilLocal() {
  try { return JSON.parse(localStorage.getItem(CHAVE_PERFIL) || 'null'); } catch { return null; }
}

// ------------------------------------------------------------------ porta de entrada
function trancar(sim) {
  const porta = $('#porta');
  porta.hidden = !sim;
  document.body.classList.toggle('com-porta', sim);
  for (const el of document.body.children) {
    if (el === porta || el.tagName === 'SCRIPT' || el.tagName === 'DIALOG') continue;
    el.inert = sim;
  }
}

function mensagemPorta(texto = '', tipo = 'erro') {
  const m = $('#portaMensagem');
  m.textContent = texto;
  m.dataset.tipo = tipo;
  m.hidden = !texto;
}

function mostrarPainel(nome, { texto = '', tipo = 'erro' } = {}) {
  trancar(true);
  const porta = $('#porta');
  porta.dataset.painel = nome;
  for (const p of $$('[data-painel-porta]', porta)) p.hidden = p.dataset.painelPorta !== nome;
  const abas = $('#portaAbas');
  abas.hidden = !['entrar', 'registar'].includes(nome);
  // Cabeça do cartão: visível na entrada e no registo; nos outros painéis, o título de cada um basta.
  const cab = { entrar: ['Entrar no Beta', 'Use o e-mail e a palavra-passe da sua conta.'],
    registar: ['Criar uma conta', 'A Data Kapital valida cada conta antes do primeiro acesso.'] }[nome];
  $('#portaCab').classList.toggle('oculto', !cab);
  $('#tPorta').textContent = cab ? cab[0] : 'Entrar no Beta';
  $('#portaSub').textContent = cab ? cab[1] : '';
  for (const b of $$('[data-aba]', abas)) b.setAttribute('aria-selected', String(b.dataset.aba === nome));
  if (nome === 'pendente' || nome === 'bloqueado') {
    $$(`[data-painel-porta="${nome}"] [data-nome]`, porta).forEach((el) => { el.textContent = (perfil && (perfil.nome || perfil.email)) || ''; });
  }
  mensagemPorta(texto, tipo);
  const foco = $(`[data-painel-porta="${nome}"] input:not([type=checkbox]), [data-painel-porta="${nome}"] button`, porta);
  if (foco) setTimeout(() => foco.focus(), 30);
}

function ocupado(form, sim, rotulo) {
  const b = $('button[type=submit]', form);
  if (!b) return;
  if (sim) { b.dataset.rotulo = b.textContent; b.textContent = rotulo; b.disabled = true; } else { b.textContent = b.dataset.rotulo || b.textContent; b.disabled = false; }
}

// Lê o perfil (e regista o acesso) e decide: entra, espera validação ou fica bloqueado.
async function verificar({ silencioso = false } = {}) {
  if (!cli.sessao) { perfil = null; mostrarPainel('entrar'); return; }
  let lista;
  try {
    lista = await cli.rpc('registar_acesso');
  } catch (e) {
    if (e.rede) {
      const local = perfilLocal();
      const uid = cli.sessao && cli.sessao.user && cli.sessao.user.id;
      if (local && local.estado === 'aprovado' && (!uid || local.id === uid)) {
        perfil = local;
        libertar({ semRede: true });
        return;
      }
      mostrarPainel('entrar', { texto: 'Sem ligação ao servidor das contas. É preciso Internet para entrar.' });
      return;
    }
    cli.terminarLocal();
    perfil = null;
    mostrarPainel('entrar', { texto: e.message });
    return;
  }
  perfil = Array.isArray(lista) ? lista[0] : lista;
  if (!perfil) { mostrarPainel('entrar', { texto: 'Esta conta não tem perfil no Beta. Contacte a Data Kapital em datakapitalz.com.' }); return; }
  guardarPerfilLocal(perfil);
  if (perfil.estado === 'aprovado') libertar();
  else if (!silencioso || $('#porta').dataset.painel !== perfil.estado) mostrarPainel(perfil.estado === 'bloqueado' ? 'bloqueado' : 'pendente');
}

function libertar({ semRede = false } = {}) {
  trancar(false);
  renderMenuConta();
  if (semRede) app.aviso('Sem ligação: está a usar o Beta com a última sessão guardada neste navegador. Os projectos do perfil voltam quando houver Internet.');
  if (perfil.papel === 'admin' && !semRede) actualizarPendentes();
  // Uma conta criada no painel do Supabase chega sem nome: o Beta pede-o uma vez.
  if (!semRede && !perfil.nome) abrirDados({ completar: true });
  if (app.aoEntrar) app.aoEntrar(perfil);
}

function lerHash() {
  if (!location.hash || location.hash.length < 2) return null;
  const p = new URLSearchParams(location.hash.slice(1));
  if (!p.get('access_token') && !p.get('error') && !p.get('error_code')) return null;
  history.replaceState(null, '', location.pathname + location.search);
  return p;
}

function ligarPorta() {
  const porta = $('#porta');
  porta.addEventListener('click', (e) => {
    const aba = e.target.closest('[data-aba]');
    if (aba) { mostrarPainel(aba.dataset.aba); return; }
    const ir = e.target.closest('[data-ir]');
    if (ir) { e.preventDefault(); mostrarPainel(ir.dataset.ir); return; }
    const ver = e.target.closest('[data-ver-senha]');
    if (ver) {
      const inp = $(`#${ver.dataset.verSenha}`);
      const mostrar = inp.type === 'password';
      inp.type = mostrar ? 'text' : 'password';
      ver.textContent = mostrar ? 'Esconder' : 'Mostrar';
      ver.setAttribute('aria-pressed', String(mostrar));
    }
  });
  $('#fEntrar').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.currentTarget;
    mensagemPorta('');
    ocupado(f, true, 'A entrar…');
    try {
      await cli.entrar({ email: f.elements.email.value.trim(), palavraPasse: f.elements.senha.value });
      f.elements.senha.value = '';
      await verificar();
    } catch (err) {
      mensagemPorta(err.message);
    } finally { ocupado(f, false); }
  });
  $('#fRegistar').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.currentTarget;
    mensagemPorta('');
    const senha = f.elements.senha.value;
    if (senha.length < 8 || !/[a-zA-Z]/.test(senha) || !/\d/.test(senha)) { mensagemPorta('A palavra-passe precisa de pelo menos 8 caracteres, com letras e números.'); return; }
    if (!f.elements.consentimento.checked) { mensagemPorta('Para criar a conta, confirme que leu o aviso de privacidade.'); return; }
    ocupado(f, true, 'A criar a conta…');
    try {
      const r = await cli.registar({ email: f.elements.email.value.trim(), palavraPasse: senha, voltarA: ENDERECO(),
        dados: { nome: f.elements.nome.value.trim(), instituicao: f.elements.instituicao.value.trim(), tipo: f.elements.tipo.value } });
      f.elements.senha.value = '';
      if (r.sessao) await verificar();
      else mostrarPainel('entrar', { texto: 'Conta criada. Confirme o endereço com a ligação que enviámos por e-mail e depois entre.', tipo: 'info' });
    } catch (err) {
      mensagemPorta(err.message);
    } finally { ocupado(f, false); }
  });
  $('#fRecuperar').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.currentTarget;
    mensagemPorta('');
    ocupado(f, true, 'A enviar…');
    try {
      await cli.recuperar({ email: f.elements.email.value.trim(), voltarA: ENDERECO() });
      mostrarPainel('entrar', { texto: 'Se houver uma conta com este e-mail, enviámos uma ligação para definir uma nova palavra-passe.', tipo: 'info' });
    } catch (err) {
      mensagemPorta(err.message);
    } finally { ocupado(f, false); }
  });
  $('#fNovaSenha').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.currentTarget;
    const senha = f.elements.senha.value;
    if (senha.length < 8 || !/[a-zA-Z]/.test(senha) || !/\d/.test(senha)) { mensagemPorta('A palavra-passe precisa de pelo menos 8 caracteres, com letras e números.'); return; }
    ocupado(f, true, 'A guardar…');
    try {
      await cli.mudarPalavraPasse(senha);
      f.elements.senha.value = '';
      await verificar();
      app.aviso('A palavra-passe foi alterada.');
    } catch (err) {
      mensagemPorta(err.message);
    } finally { ocupado(f, false); }
  });
  $('#btVerificarConta').addEventListener('click', async (e) => {
    const b = e.currentTarget;
    b.disabled = true;
    await verificar();
    b.disabled = false;
    if (perfil && perfil.estado === 'pendente') mensagemPorta('A conta continua a aguardar validação.', 'info');
  });
  for (const b of $$('[data-sair]', porta)) b.addEventListener('click', sair);
  window.addEventListener('focus', () => { if (!$('#porta').hidden && perfil && perfil.estado === 'pendente') verificar({ silencioso: true }); });
}

async function sair() {
  await cli.sair();
  guardarPerfilLocal(null);
  // Recarregar limpa da memória as análises desta sessão antes de outra pessoa entrar neste navegador.
  location.reload();
}

// ------------------------------------------------------------------ menu da conta
function renderMenuConta() {
  const m = $('#menuConta');
  m.hidden = !perfil;
  // O Início e os Desafios ouvem este aviso: a saudação e o progresso dos desafios são de cada conta.
  window.dispatchEvent(new CustomEvent('beta:conta', { detail: perfil ? { id: perfil.id, nome: perfil.nome || '' } : null }));
  if (!perfil) return;
  pintarAvatar($('#contaIniciais'), perfil);
  pintarAvatar($('#contaFichaFoto'), perfil);
  $('#contaNomeCurto').textContent = (perfil.nome || perfil.email || '').split(/\s+/)[0];
  $('#contaNome').textContent = perfil.nome || 'Sem nome';
  $('#contaEmail').textContent = perfil.email || '';
  $('#contaPapel').textContent = perfil.papel === 'admin' ? 'Administrador' : (TIPOS[perfil.tipo] || '');
  $('#btAdminContas').hidden = perfil.papel !== 'admin';
  for (const id of ['btGuardarPerfil', 'btMeusProjectos']) { const b = $(`#${id}`); if (b) b.hidden = false; }
  $('#notaProjectoPerfil').hidden = false;
}

// ------------------------------------------------------------------ dados do perfil
export function abrirDados({ completar = false } = {}) {
  const d = $('#dlgDados');
  if (!perfil || !d || d.open) return;
  const f = $('#fDados');
  f.elements.nome.value = perfil.nome || '';
  f.elements.instituicao.value = perfil.instituicao || '';
  f.elements.tipo.value = TIPOS[perfil.tipo] ? perfil.tipo : 'outro';
  $('#dadosTexto').textContent = completar
    ? `Falta o seu nome no perfil da conta ${perfil.email}. Indique-o para completar o perfil.`
    : `Conta ${perfil.email}. O nome, a instituição e o perfil ajudam a Data Kapital a validar e gerir o seu acesso.`;
  $('#dadosInfo').textContent = '';
  fotoNova = undefined;
  mostrarFotoPrevia(perfil.foto || null);
  d.showModal();
  f.elements.nome.focus();
}

// undefined: a fotografia não mudou; null: retirar; texto: a nova imagem.
let fotoNova;
function mostrarFotoPrevia(foto) {
  pintarAvatar($('#fotoPrevia'), { ...perfil, foto });
  $('#btRetirarFoto').hidden = !foto;
}

function ligarDados() {
  $('#inFoto').addEventListener('change', async (e) => {
    const f = e.currentTarget.files && e.currentTarget.files[0];
    e.currentTarget.value = '';
    if (!f) return;
    try {
      fotoNova = await prepararFoto(f);
      mostrarFotoPrevia(fotoNova);
      $('#dadosInfo').textContent = 'Fotografia pronta. Guarde os dados para a aplicar.';
    } catch (err) { $('#dadosInfo').textContent = err.message; }
  });
  $('#btRetirarFoto').addEventListener('click', () => {
    fotoNova = null;
    mostrarFotoPrevia(null);
    $('#dadosInfo').textContent = 'A fotografia sai quando guardar os dados.';
  });
  $('#fDados').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.currentTarget;
    const dados = { novo_nome: f.elements.nome.value.trim(), nova_instituicao: f.elements.instituicao.value.trim(), novo_tipo: f.elements.tipo.value };
    if (!dados.novo_nome) { $('#dadosInfo').textContent = 'Indique o seu nome.'; f.elements.nome.focus(); return; }
    ocupado(f, true, 'A guardar…');
    try {
      await cli.rpc('actualizar_perfil', dados);
      if (fotoNova !== undefined) await cli.rpc('actualizar_foto', { nova_foto: fotoNova });
      perfil = { ...perfil, nome: dados.novo_nome, instituicao: dados.nova_instituicao, tipo: dados.novo_tipo, ...(fotoNova !== undefined ? { foto: fotoNova } : {}) };
      fotoNova = undefined;
      guardarPerfilLocal(perfil);
      renderMenuConta();
      $('#dlgDados').close();
      app.aviso('Os seus dados foram actualizados.');
    } catch (err) {
      $('#dadosInfo').textContent = err.message;
    } finally { ocupado(f, false); }
  });
}

async function actualizarPendentes() {
  try {
    contas = await cli.rpc('lista_contas');
  } catch { return; }
  const n = contas.filter((c) => c.estado === 'pendente').length;
  for (const el of $$('[data-pendentes]')) { el.textContent = String(n); el.hidden = n === 0; }
  $('#contaResumo').setAttribute('aria-label', n ? `Conta e administração: ${n === 1 ? 'uma conta pendente' : `${n} contas pendentes`}` : 'Conta');
}

// ------------------------------------------------------------------ projectos no perfil
async function comprimir(texto) {
  const corrente = new Blob([texto]).stream().pipeThrough(new CompressionStream('gzip'));
  const b = await new Response(corrente).blob();
  return new Blob([b], { type: 'application/gzip' });
}
async function descomprimir(blob) {
  const inicio = new Uint8Array(await blob.slice(0, 2).arrayBuffer());
  if (inicio[0] !== 0x1f || inicio[1] !== 0x8b) return blob.text();
  return new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).text();
}

const caminho = (id) => `${perfil.id}/${id}.json.gz`;

async function guardarNoPerfil({ titulo, novo = false }) {
  if (typeof CompressionStream === 'undefined') throw new ErroContas('Este navegador não consegue guardar projectos no perfil. Actualize-o para a versão mais recente.');
  const p = app.projectoActual();
  if (!p) throw new ErroContas('Abra um conjunto de dados antes de guardar o projecto.');
  const blob = await comprimir(JSON.stringify(p));
  if (blob.size > 20 * 1024 * 1024) throw new ErroContas('O projecto é demasiado grande para guardar no perfil (máximo de 20 MB depois de comprimido).');
  const meta = { titulo: titulo.slice(0, 160), conjunto: String(p.titulo || '').slice(0, 300), n_analises: (p.historico || []).length, tamanho: blob.size };
  if (actual && !novo) {
    await cli.carregarFicheiro(BALDE, caminho(actual.id), blob, 'application/gzip');
    await cli.actualizar('projectos', `id=eq.${actual.id}`, meta);
    actual = { id: actual.id, titulo: meta.titulo };
    return { novo: false };
  }
  const [linha] = await cli.inserir('projectos', meta);
  try {
    await cli.carregarFicheiro(BALDE, caminho(linha.id), blob, 'application/gzip');
  } catch (e) {
    try { await cli.apagar('projectos', `id=eq.${linha.id}`); } catch { /* fica para limpar */ }
    throw e;
  }
  actual = { id: linha.id, titulo: meta.titulo };
  return { novo: true };
}

async function abrirDoPerfil(id, titulo) {
  const blob = await cli.lerFicheiro(BALDE, caminho(id));
  const p = JSON.parse(await descomprimir(blob));
  actual = { id, titulo };
  await app.abrirProjectoObjecto(p);
}

async function apagarDoPerfil(id) {
  try { await cli.apagarFicheiro(BALDE, caminho(id)); } catch (e) { if (e.codigo !== 'nao_encontrado' && e.estado !== 404 && e.estado !== 400) throw e; }
  await cli.apagar('projectos', `id=eq.${id}`);
  if (actual && actual.id === id) actual = null;
}

// ------------------------------------------------------------------ dados guardados no perfil (0.15)
// Cada conjunto de dados guardado tem uma linha na tabela «dados» e o conteúdo, comprimido, no armazenamento privado,
// em <id da conta>/dados/<id>.json.gz (as regras de acesso dos projectos valem para esta pasta).
const caminhoDados = (id) => `${perfil.id}/dados/${id}.json.gz`;
const linhaDados = (d) => ({ ...d, criado: d.criado_em, actualizado: d.actualizado_em });

const dadosNoPerfil = {
  activo: () => !!(cli && sessaoActiva()),
  async listar() {
    const l = await cli.selecionar('dados', 'select=id,titulo,descricao,n_variaveis,n_linhas,tamanho,resumo,criado_em,actualizado_em&order=actualizado_em.desc');
    return (l || []).map(linhaDados);
  },
  async guardar({ id, meta, blob }) {
    const linha = { titulo: String(meta.titulo || '').slice(0, 160), descricao: String(meta.descricao || '').slice(0, 300),
      n_variaveis: meta.n_variaveis || 0, n_linhas: meta.n_linhas || 0, tamanho: blob.size, resumo: meta.resumo || {} };
    const tipo = blob.type || 'application/gzip';
    if (id) {
      await cli.carregarFicheiro(BALDE, caminhoDados(id), blob, tipo);
      const [l] = await cli.actualizar('dados', `id=eq.${id}`, linha);
      if (!l) throw new ErroContas('Estes dados já não estão no seu perfil. Guarde-os como novos.');
      return linhaDados(l);
    }
    const [l] = await cli.inserir('dados', linha);
    try {
      await cli.carregarFicheiro(BALDE, caminhoDados(l.id), blob, tipo);
    } catch (e) {
      try { await cli.apagar('dados', `id=eq.${l.id}`); } catch { /* fica para limpar */ }
      throw e;
    }
    return linhaDados(l);
  },
  ler(id) { return cli.lerFicheiro(BALDE, caminhoDados(id)); },
  async apagar(id) {
    try { await cli.apagarFicheiro(BALDE, caminhoDados(id)); } catch (e) { if (e.codigo !== 'nao_encontrado' && e.estado !== 404 && e.estado !== 400) throw e; }
    await cli.apagar('dados', `id=eq.${id}`);
  },
};

function prepararGuardar() {
  const f = $('#fGuardarPerfil');
  const temDados = app.temProjecto();
  f.elements.titulo.value = actual ? actual.titulo : (temDados ? app.tituloSugerido() : '');
  f.elements.titulo.disabled = !temDados;
  $('#btGuardarPerfilAgora').disabled = !temDados;
  $('#btGuardarPerfilAgora').textContent = actual ? 'Guardar alterações' : 'Guardar no perfil';
  $('#btGuardarComoNovo').hidden = !actual;
  $('#guardarPerfilInfo').textContent = !temDados ? 'Abra um conjunto de dados para guardar o projecto.'
    : actual ? `Está a trabalhar no projecto «${actual.titulo}», do seu perfil. «Guardar alterações» substitui a versão guardada.`
      : 'Guarda os seus dados, as variáveis criadas, o registo das análises e o relatório. Fica disponível em qualquer computador onde entre com esta conta.';
}

async function listarProjectos() {
  const caixa = $('#listaProjectos');
  caixa.innerHTML = '<p class="ajuda">A carregar os projectos…</p>';
  let lista;
  try {
    lista = await cli.selecionar('projectos', 'select=id,titulo,conjunto,n_analises,tamanho,criado_em,actualizado_em&order=actualizado_em.desc');
  } catch (e) {
    caixa.innerHTML = `<p class="aviso-geral erro">${esc(e.message)}</p>`;
    return;
  }
  if (!lista.length) {
    caixa.innerHTML = '<p class="vazio-projectos">Ainda não guardou nenhum projecto no perfil. Abra um conjunto de dados, faça as suas análises e guarde aqui o projecto para o retomar mais tarde.</p>';
    return;
  }
  const total = lista.reduce((s, p) => s + (p.tamanho || 0), 0);
  caixa.innerHTML = `<p class="proj-total">${lista.length === 1 ? 'Um projecto' : `${fmtInt(lista.length)} projectos`}, ${tamanhoTexto(total)} no total</p>
    <ul class="proj-lista">${lista.map((p) => `<li class="proj-item${actual && actual.id === p.id ? ' actual' : ''}" data-id="${esc(p.id)}">
      <div class="proj-texto"><h3>${esc(p.titulo)}${actual && actual.id === p.id ? ' <span class="proj-aberto">aberto</span>' : ''}</h3>
        <p class="proj-meta"><span>${esc(p.conjunto || 'Sem conjunto')}</span><span>${p.n_analises === 1 ? 'uma análise' : `${fmtInt(p.n_analises)} análises`}</span><span>${tamanhoTexto(p.tamanho)}</span></p>
        <p class="proj-datas">Guardado em ${esc(dataHora(p.actualizado_em))}${p.criado_em && p.actualizado_em && Math.abs(new Date(p.actualizado_em) - new Date(p.criado_em)) > 60000 ? `; criado em ${esc(dataHora(p.criado_em, false))}` : ''}</p></div>
      <div class="proj-accoes"><button type="button" class="secundario" data-abrir-proj="${esc(p.id)}" data-titulo="${esc(p.titulo)}">Abrir</button>
        <button type="button" class="mini perigo" data-apagar-proj="${esc(p.id)}">Apagar</button></div></li>`).join('')}</ul>`;
}

export async function abrirMeusProjectos() {
  if (!sessaoActiva()) return;
  prepararGuardar();
  $('#dlgProjectos').showModal();
  await listarProjectos();
}

export async function guardarRapido(botao) {
  if (!sessaoActiva()) return;
  if (!actual) { abrirMeusProjectos(); return; }
  try {
    if (botao) botao.disabled = true;
    await guardarNoPerfil({ titulo: actual.titulo });
    app.aviso(`Projecto «${actual.titulo}» guardado no seu perfil.`);
  } catch (e) {
    app.aviso(e.message, 'erro');
  } finally { if (botao) botao.disabled = false; }
}

function ligarProjectos() {
  const dlg = $('#dlgProjectos');
  const enviar = async (novo) => {
    const f = $('#fGuardarPerfil');
    const titulo = f.elements.titulo.value.trim();
    if (!titulo) { f.elements.titulo.focus(); return; }
    const b = novo ? $('#btGuardarComoNovo') : $('#btGuardarPerfilAgora');
    const antes = b.textContent;
    b.disabled = true;
    b.textContent = 'A guardar…';
    try {
      const r = await guardarNoPerfil({ titulo, novo });
      app.aviso(`Projecto «${actual.titulo}» ${r.novo ? 'guardado' : 'actualizado'} no seu perfil.`);
      prepararGuardar();
      await listarProjectos();
    } catch (e) {
      $('#guardarPerfilInfo').textContent = e.message;
    } finally {
      b.disabled = false;
      if (b.textContent === 'A guardar…') b.textContent = antes;
      prepararGuardar();
    }
  };
  $('#fGuardarPerfil').addEventListener('submit', (e) => { e.preventDefault(); enviar(false); });
  $('#btGuardarComoNovo').addEventListener('click', () => enviar(true));
  $('#listaProjectos').addEventListener('click', async (e) => {
    const ab = e.target.closest('[data-abrir-proj]');
    if (ab) {
      ab.disabled = true;
      ab.textContent = 'A abrir…';
      try {
        await abrirDoPerfil(ab.dataset.abrirProj, ab.dataset.titulo);
        dlg.close();
        app.aviso(`Projecto «${ab.dataset.titulo}» aberto do seu perfil.`);
      } catch (err) {
        app.aviso(err.message, 'erro');
        ab.disabled = false;
        ab.textContent = 'Abrir';
      }
      return;
    }
    const ap = e.target.closest('[data-apagar-proj]');
    if (ap) {
      if (ap.dataset.confirmar !== '1') {
        ap.dataset.confirmar = '1';
        ap.textContent = 'Apagar de vez?';
        ap.classList.add('confirmar');
        setTimeout(() => { if (ap.isConnected) { ap.dataset.confirmar = ''; ap.textContent = 'Apagar'; ap.classList.remove('confirmar'); } }, 4000);
        return;
      }
      ap.disabled = true;
      try {
        await apagarDoPerfil(ap.dataset.apagarProj);
        prepararGuardar();
        await listarProjectos();
      } catch (err) { app.aviso(err.message, 'erro'); ap.disabled = false; }
    }
  });
}

// ------------------------------------------------------------------ administração
function renderAdmin() {
  const q = $('#adminPesquisa').value.trim().toLowerCase();
  const n = { pendente: 0, aprovado: 0, bloqueado: 0 };
  for (const c of contas) n[c.estado] = (n[c.estado] || 0) + 1;
  for (const b of $$('#adminFiltros [data-filtro]')) {
    const f = b.dataset.filtro;
    b.setAttribute('aria-pressed', String(f === filtroAdmin));
    const cont = $('.cont', b);
    if (cont) cont.textContent = f === 'todas' ? String(contas.length) : String(n[f] || 0);
  }
  const vis = contas.filter((c) => (filtroAdmin === 'todas' || c.estado === filtroAdmin)
    && (!q || `${c.nome} ${c.email} ${c.instituicao}`.toLowerCase().includes(q)));
  const caixa = $('#adminLista');
  if (!vis.length) {
    caixa.innerHTML = `<p class="vazio-projectos">${filtroAdmin === 'pendente' && !q ? 'Não há contas à espera de validação.' : 'Nenhuma conta corresponde a este filtro.'}</p>`;
    return;
  }
  const eu = perfil && perfil.id;
  caixa.innerHTML = `<ul class="admin-contas">${vis.map((c) => {
    const proprio = c.id === eu;
    const accoes = proprio ? '<span class="conta-propria">A sua conta</span>' : [
      c.estado !== 'aprovado' ? `<button type="button" class="primario" data-estado="aprovado" data-conta="${esc(c.id)}">Validar</button>` : '',
      c.estado !== 'bloqueado' ? `<button type="button" class="mini perigo" data-estado="bloqueado" data-conta="${esc(c.id)}">Bloquear</button>` : '',
      c.estado !== 'pendente' ? `<button type="button" class="mini" data-estado="pendente" data-conta="${esc(c.id)}">Repor como pendente</button>` : '',
      c.estado === 'aprovado' ? `<button type="button" class="mini" data-papel="${c.papel === 'admin' ? 'utilizador' : 'admin'}" data-conta="${esc(c.id)}">${c.papel === 'admin' ? 'Retirar administrador' : 'Tornar administrador'}</button>` : '',
    ].join('');
    return `<li class="admin-conta" data-estado-conta="${esc(c.estado)}">
      <div class="admin-ident"><h3>${esc(c.nome || 'Sem nome')}${c.papel === 'admin' ? ' <span class="selo">Administrador</span>' : ''}</h3>
        <p class="admin-email">${esc(c.email)}</p>
        <p class="admin-meta"><span>${esc(TIPOS[c.tipo] || 'Outro')}</span>${c.instituicao ? `<span>${esc(c.instituicao)}</span>` : ''}</p></div>
      <dl class="admin-dados"><div><dt>Estado</dt><dd><span class="estado-conta" data-estado="${esc(c.estado)}">${esc(ESTADOS[c.estado] || c.estado)}</span></dd></div>
        <div><dt>Registo</dt><dd>${esc(dataHora(c.criado_em, false))}</dd></div>
        <div><dt>Último acesso</dt><dd>${esc(c.ultimo_acesso ? dataHora(c.ultimo_acesso) : 'nunca entrou')}</dd></div>
        <div><dt>No perfil</dt><dd>${esc(guardadoNoPerfil(c))}</dd></div></dl>
      <div class="admin-accoes">${accoes}</div></li>`;
  }).join('')}</ul>`;
}

export async function abrirAdmin() {
  if (!perfil || perfil.papel !== 'admin') return;
  $('#dlgAdmin').showModal();
  $('#adminLista').innerHTML = '<p class="ajuda">A carregar as contas…</p>';
  await actualizarPendentes();
  if (filtroAdmin === 'pendente' && !contas.some((c) => c.estado === 'pendente')) filtroAdmin = 'todas';
  renderAdmin();
}

function ligarAdmin() {
  $('#adminFiltros').addEventListener('click', (e) => {
    const b = e.target.closest('[data-filtro]');
    if (!b) return;
    filtroAdmin = b.dataset.filtro;
    renderAdmin();
  });
  $('#adminPesquisa').addEventListener('input', renderAdmin);
  $('#adminLista').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-conta]');
    if (!b) return;
    b.disabled = true;
    try {
      if (b.dataset.estado) await cli.rpc('validar_conta', { conta: b.dataset.conta, novo_estado: b.dataset.estado });
      else if (b.dataset.papel) await cli.rpc('definir_papel', { conta: b.dataset.conta, novo_papel: b.dataset.papel });
      await actualizarPendentes();
      renderAdmin();
    } catch (err) {
      app.aviso(err.message, 'erro');
      b.disabled = false;
    }
  });
  $('#btActualizarContas').addEventListener('click', async () => { await actualizarPendentes(); renderAdmin(); });
}

// ------------------------------------------------------------------ arranque
// api: { projectoActual(), abrirProjectoObjecto(p), temProjecto(), tituloSugerido(), aviso(texto, tipo), aoEntrar(perfil) }
export async function iniciarContas(api) {
  app = api;
  cli = criarCliente(CONFIG.supabase);
  registarPerfil(dadosNoPerfil);
  document.body.classList.add('contas-activas');
  ligarPorta();
  ligarProjectos();
  ligarAdmin();
  ligarDados();
  $('#btContaDados').addEventListener('click', () => { $('#menuConta').open = false; abrirDados(); });
  $('#btMeusProjectos').addEventListener('click', () => { $('#menuProjecto').open = false; abrirMeusProjectos(); });
  $('#btGuardarPerfil').addEventListener('click', (e) => { $('#menuProjecto').open = false; guardarRapido(e.currentTarget); });
  $('#btContaProjectos').addEventListener('click', () => { $('#menuConta').open = false; abrirMeusProjectos(); });
  $('#btAdminContas').addEventListener('click', () => { $('#menuConta').open = false; abrirAdmin(); });
  $('#btSair').addEventListener('click', sair);
  // Outro separador entrou ou saiu: volta a decidir.
  window.addEventListener('storage', (e) => {
    if (e.key !== 'beta-sessao') return;
    const antes = perfil && perfil.id;
    cli.recarregarSessao();
    const depois = cli.sessao && cli.sessao.user && cli.sessao.user.id;
    if (antes && antes !== depois) location.reload();
    else if (!antes && depois) verificar();
  });
  trancar(true);
  // Ligações dos e-mails (recuperação da palavra-passe) chegam com a sessão no fragmento do endereço.
  window.addEventListener('hashchange', () => { const h = lerHash(); if (h) tratarHash(h); });
  const h = lerHash();
  if (h && await tratarHash(h)) return;
  mostrarPainel('a-verificar');
  await verificar();
}

async function tratarHash(h) {
  if (h.get('error') || h.get('error_code')) {
    const codigo = h.get('error_code');
    mostrarPainel('entrar', { texto: codigo === 'otp_expired' ? 'A ligação expirou ou já foi usada. Peça uma nova.' : (h.get('error_description') || 'Não foi possível concluir o pedido.').replace(/\+/g, ' ') });
    return true;
  }
  if (!h.get('access_token')) return false;
  cli.guardarSessaoDoEndereco(Object.fromEntries(h.entries()));
  try { await cli.utilizador(); } catch { /* a verificação seguinte trata do erro */ }
  if (h.get('type') === 'recovery') { mostrarPainel('nova'); return true; }
  mostrarPainel('a-verificar');
  await verificar();
  return true;
}
