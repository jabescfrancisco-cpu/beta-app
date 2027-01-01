// Desafios do Beta: perguntas de escolha múltipla sobre os métodos do Beta, a história da estatística e da econometria
// e a economia de Angola, com pontos, sequências de acertos, vidas, tempo e a explicação de cada resposta.
// Há um percurso por método, com cinco níveis cada vez mais técnicos; as perguntas de cálculo vêm de js/calculos.js,
// com números novos em cada jogo. As perguntas sobre os dados de Angola são geradas aqui, a partir dos ficheiros do
// catálogo, e citam a fonte.
// O progresso fica neste navegador, à parte para cada conta.
import { esc, fmtNum, fmtInt } from './formato.js';
import { lerCsv, serie, periodoLongo, anoDe } from './csv.js';
import { CALCULOS, gerarCalculo, numericas } from './calculos.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const menosMovimento = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export const TEMAS = {
  descritiva: { nome: 'Estatística descritiva', curto: 'Descritiva', metodo: 'explorar' },
  inferencia: { nome: 'Inferência e testes', curto: 'Inferência', metodo: 'inferencia' },
  regressao: { nome: 'Regressão e modelos', curto: 'Regressão', metodo: 'mqo' },
  series: { nome: 'Séries temporais e previsão', curto: 'Previsão', metodo: 'arima' },
  econometria: { nome: 'Econometria das séries', curto: 'Econometria', metodo: 'var' },
  multivariada: { nome: 'Componentes e agrupamentos', curto: 'Multivariada', metodo: 'acp' },
  historia: { nome: 'História da estatística e da econometria', curto: 'História', metodo: null },
  angola: { nome: 'Economia e dados de Angola', curto: 'Angola', metodo: null },
};

// Percursos por método: as perguntas de um método do Beta (campo «pc» do banco) e os cálculos com números novos do
// mesmo método (js/calculos.js), em cinco níveis cada vez mais técnicos.
export const PERCURSOS = [
  { id: 'descritiva', nome: 'Estatística descritiva', texto: 'Medidas de posição e de dispersão, gráficos, correlação e transformações.', metodo: 'explorar', tema: 'descritiva' },
  { id: 'inferencia', nome: 'Estatística inferencial', texto: 'Testes de hipóteses, intervalos de confiança, valores-p e os dois tipos de erro.', metodo: 'inferencia', tema: 'inferencia' },
  { id: 'regressao', nome: 'Regressão linear', texto: 'Mínimos quadrados, leitura dos coeficientes, pressupostos e diagnósticos.', metodo: 'mqo', tema: 'regressao' },
  { id: 'binario', nome: 'Logit e probit', texto: 'Variáveis dependentes binárias, razões de chances, efeitos marginais e ajustamento.', metodo: 'binario', tema: 'regressao' },
  { id: 'painel', nome: 'Dados em painel', texto: 'Efeitos fixos e aleatórios, teste de Hausman e erros agrupados.', metodo: 'painel', tema: 'regressao' },
  { id: 'previsao', nome: 'Previsão e ARIMA', texto: 'Médias móveis, alisamento exponencial, modelos ARIMA e avaliação das previsões.', metodo: 'arima', tema: 'series' },
  { id: 'raiz', nome: 'Raízes unitárias', texto: 'Estacionariedade, testes ADF e KPSS, ordem de integração e regressões espúrias.', metodo: 'raiz', tema: 'series' },
  { id: 'var', nome: 'VAR e causalidade de Granger', texto: 'Desfasamentos, estabilidade, funções impulso-resposta e decomposição da variância.', metodo: 'var', tema: 'econometria' },
  { id: 'vec', nome: 'Cointegração e VEC', texto: 'Engle e Granger, teste de Johansen, relações de longo prazo e ajustamento.', metodo: 'vec', tema: 'econometria' },
  { id: 'ardl', nome: 'ARDL e NARDL', texto: 'Desfasamentos distribuídos, teste de limites, multiplicadores e assimetrias.', metodo: 'ardl', tema: 'econometria' },
  { id: 'arch', nome: 'ARCH e GARCH', texto: 'Volatilidade condicional, persistência, assimetria e previsão da variância.', metodo: 'arch', tema: 'econometria' },
  { id: 'ciclo', nome: 'Ciclo, hiato e quebras', texto: 'Filtros de Hodrick e Prescott e de Hamilton, hiato do produto e quebras estruturais.', metodo: 'ciclo', tema: 'econometria' },
  { id: 'multivariada', nome: 'Componentes e agrupamentos', texto: 'Componentes principais, valores próprios, k-médias e silhueta.', metodo: 'acp', tema: 'multivariada' },
  { id: 'historia', nome: 'História da estatística e da econometria', texto: 'As pessoas, as datas e as ideias que fizeram as duas disciplinas.', metodo: null, tema: 'historia' },
  { id: 'angola', nome: 'Economia de Angola', texto: 'Os números do INE e do BNA: preços, crescimento, câmbio, petróleo e censo.', metodo: null, tema: 'angola' },
];
const METODO_PERCURSO = { explorar: 'descritiva', inferencia: 'inferencia', mqo: 'regressao', binario: 'binario', painel: 'painel', arima: 'previsao', alisamento: 'previsao',
  medias_moveis: 'previsao', comparar: 'previsao', raiz: 'raiz', var: 'var', vec: 'vec', ardl: 'ardl', arch: 'arch', ciclo: 'ciclo', quebras: 'ciclo', acp: 'multivariada', agrupamentos: 'multivariada' };
export const percursoDoMetodo = (m) => METODO_PERCURSO[m] || null;
const PC = Object.fromEntries(PERCURSOS.map((x) => [x.id, x]));
// Percurso de uma pergunta do banco, quando o ficheiro ainda não o traz.
function pcDe(q) {
  if (q.pc) return q.pc;
  if (q.tema === 'historia' || q.tema === 'angola') return q.tema;
  if (q.m && METODO_PERCURSO[q.m]) return METODO_PERCURSO[q.m];
  return { descritiva: 'descritiva', inferencia: 'inferencia', regressao: 'regressao', series: 'previsao', multivariada: 'multivariada' }[q.tema] || null;
}
// Os níveis de cada percurso: mais perguntas e mais técnicas a cada nível. «calc» é o número de perguntas de cálculo.
const NIVEIS_PC = [
  { id: 'iniciante', nome: 'Iniciante', n: 10, quotas: { 1: 10 }, calc: 0, difCalc: [], tempo: 0, ajudas: 3, vidas: 0, abre: null, texto: 'Conceitos e definições, sem limite de tempo.' },
  { id: 'intermedio', nome: 'Intermédio', n: 15, quotas: { 1: 5, 2: 10 }, calc: 2, difCalc: [2], tempo: 40, ajudas: 2, vidas: 0, abre: 0.7, texto: 'Ler e interpretar resultados, com as primeiras contas.' },
  { id: 'avancado', nome: 'Avançado', n: 20, quotas: { 2: 8, 3: 12 }, calc: 5, difCalc: [2, 3], tempo: 45, ajudas: 2, vidas: 0, abre: 0.7, texto: 'Pressupostos, testes e diagnósticos, com cálculos.' },
  { id: 'especialista', nome: 'Especialista', n: 25, quotas: { 3: 16, 4: 9 }, calc: 8, difCalc: [3, 4], tempo: 45, ajudas: 1, vidas: 3, abre: 0.7, texto: 'Cálculos e casos aplicados, com três vidas.' },
  { id: 'mestre', nome: 'Mestre', n: 30, quotas: { 3: 10, 4: 20 }, calc: 11, difCalc: [4, 3], tempo: 40, ajudas: 0, vidas: 2, abre: 0.8, texto: 'As perguntas mais técnicas, sem ajudas e com duas vidas.' },
];

// O percurso geral: cada nível abre com uma taxa de acerto mínima no anterior.
const NIVEIS = [
  { id: 'iniciante', nome: 'Iniciante', n: 20, dif: [1], tempo: 0, ajudas: 3, vidas: 0, abre: null,
    texto: 'Os conceitos de base, sem pressa: médias, gráficos, testes e a economia de Angola.' },
  { id: 'intermedio', nome: 'Intermédio', n: 20, dif: [1, 2], tempo: 30, ajudas: 3, vidas: 0, abre: { nivel: 'iniciante', min: 0.7 },
    texto: 'Interpretar resultados: coeficientes, valores-p, previsões e transformações.' },
  { id: 'avancado', nome: 'Avançado', n: 20, dif: [2, 3], tempo: 25, ajudas: 2, vidas: 0, abre: { nivel: 'intermedio', min: 0.7 },
    texto: 'Pressupostos, diagnósticos e a escolha do método certo para cada pergunta.' },
  { id: 'especialista', nome: 'Especialista', n: 25, dif: [3, 4], tempo: 20, ajudas: 1, vidas: 3, abre: { nivel: 'avancado', min: 0.7 },
    texto: 'Cointegração, volatilidade, quebras e as datas que fizeram a história da disciplina. Três vidas.' },
  { id: 'mestre', nome: 'Mestre', n: 30, dif: [4], tempo: 15, ajudas: 0, vidas: 2, abre: { nivel: 'especialista', min: 0.8 },
    texto: 'Só perguntas do nível mais difícil, 15 segundos cada, sem ajudas e com duas vidas.' },
];
const BASE = { 1: 100, 2: 150, 3: 200, 4: 300 };
const TITULOS = [[0, 'Curioso'], [1500, 'Aprendiz'], [5000, 'Analista'], [12000, 'Investigador'], [25000, 'Econometrista'], [50000, 'Mestre dos dados']];
const CONQUISTAS = [
  { id: 'primeiro', nome: 'Primeiro passo', texto: 'Terminar o primeiro desafio.' },
  { id: 'seq5', nome: 'Em série', texto: 'Acertar 5 perguntas seguidas.' },
  { id: 'seq10', nome: 'Imparável', texto: 'Acertar 10 perguntas seguidas.' },
  { id: 'perfeito', nome: 'Sem falhas', texto: 'Terminar um desafio de 20 ou mais perguntas sem errar.' },
  { id: 'rapido', nome: 'Relâmpago', texto: 'Acertar 10 perguntas num desafio, cada uma em menos de 5 segundos.' },
  { id: 'historiador', nome: 'Historiador', texto: 'Acertar 20 perguntas de História.' },
  { id: 'angola', nome: 'Angola em números', texto: 'Acertar 20 perguntas sobre a economia e os dados de Angola.' },
  { id: 'econometrista', nome: 'Econometrista', texto: 'Acertar 25 perguntas de Regressão e de Econometria.' },
  { id: 'avancado3', nome: 'Três estrelas', texto: 'Ganhar 3 estrelas no nível Avançado.' },
  { id: 'mestre', nome: 'Porta do Mestre', texto: 'Abrir o nível Mestre.' },
  { id: 'lenda', nome: 'Lenda', texto: 'Acertar 80% das perguntas no nível Mestre.' },
  { id: 'sete', nome: 'Constância', texto: 'Fazer o desafio do dia 7 dias seguidos.' },
  { id: 'sobrevivente', nome: 'Sobrevivente', texto: 'Acertar 25 perguntas no modo Sobrevivência.' },
  { id: 'relogio', nome: 'Contra o tempo', texto: 'Acertar 15 perguntas no Contra-relógio.' },
  { id: 'explorador', nome: 'Explorador', texto: 'Responder a perguntas de todos os temas.' },
  { id: 'dezmil', nome: 'Dez mil', texto: 'Juntar 10 000 pontos.' },
  { id: 'calculo', nome: 'Contas certas', texto: 'Acertar 25 perguntas de cálculo nos percursos por método.' },
  { id: 'polivalente', nome: 'Polivalente', texto: 'Abrir o nível Avançado em cinco percursos por método.' },
  { id: 'dominio', nome: 'Domínio de um método', texto: 'Acertar 80% das perguntas no nível Mestre de um percurso por método.' },
];
const CERTO = ['Certo!', 'Exactamente.', 'Muito bem!', 'Isso mesmo.', 'Boa resposta.'];
const ERRADO = ['Não desta vez.', 'Quase.', 'Resposta errada.', 'Não é essa.'];
const LETRAS = ['A', 'B', 'C', 'D'];
// Manual de apoio de cada percurso (assets/manuais/), para os temas a rever no fim do jogo.
const MANUAL_PC = { descritiva: 'descritiva', inferencia: 'inferencia', regressao: 'regressao-linear', binario: 'logit-probit', painel: 'dados-em-painel',
  previsao: 'arima', raiz: 'raiz-unitaria', var: 'var-granger', vec: 'vec-cointegracao', ardl: 'ardl-nardl', arch: 'arch-garch', ciclo: 'filtro-hp-hiato',
  multivariada: 'componentes-agrupamentos' };
// Conceito das perguntas geradas com os dados de Angola e dos cálculos do percurso de Angola.
const CONC_ANGOLA = { 'g-brent-max': 'Petróleo e sector externo', 'g-export-destino': 'Petróleo e sector externo', 'g-dolarizacao': 'Moeda, juros e câmbio',
  'g-reservas-max': 'Moeda, juros e câmbio', 'g-taxa-bna': 'Moeda, juros e câmbio', 'g-inflacao-max': 'Preços e inflação', 'g-inflacao-ultima': 'Preços e inflação',
  'g-luanda-max': 'Preços e inflação', 'g-estrutura-max': 'Contas nacionais e crescimento', 'g-pib-anual-max': 'Contas nacionais e crescimento',
  'g-pib-pc': 'Contas nacionais e crescimento', 'g-pib-queda': 'Contas nacionais e crescimento', 'g-pib-provincia': 'Contas nacionais e crescimento',
  'g-provincia-max': 'Contas nacionais e crescimento', 'g-provincia-min': 'Contas nacionais e crescimento', 'g-censo-alfabetizacao': 'População e censo',
  'g-censo-municipio': 'População e censo', 'g-censo-segunda': 'População e censo', 'g-censo-urbana': 'População e censo',
  'a-taxa-pp': 'Moeda, juros e câmbio', 'a-inflacao-media': 'Preços e inflação', 'a-brent-variacao': 'Petróleo e sector externo', 'a-m2-homologo': 'Moeda, juros e câmbio',
  'a-deflator': 'Preços e inflação', 'a-taxa-real': 'Moeda, juros e câmbio', 'a-luanda-acumulada': 'Preços e inflação' };

const ICO = {
  estrela: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
  coracao: '<path d="M12 20.3s-7.3-4.5-7.3-10.3A4.2 4.2 0 0 1 12 7.4a4.2 4.2 0 0 1 7.3 2.6c0 5.8-7.3 10.3-7.3 10.3z"/>',
  raio: '<path d="M13.2 2.8 5 13.6h6.1L10.3 21.2l8.2-10.8h-6.1z"/>',
  certo: '<path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
  errado: '<path d="M7 7l10 10M17 7 7 17" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  cadeado: '<rect x="5.5" y="10.5" width="13" height="9.5" rx="2.2" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" fill="none" stroke="currentColor" stroke-width="1.9"/>',
  relogio: '<circle cx="12" cy="13" r="7.5" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M12 9.5V13l2.5 2M9.5 3h5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
  medalha: '<path d="M8 2.8h8l-2.2 5.4h-3.6z" fill="currentColor" opacity="0.55"/><circle cx="12" cy="14.5" r="6.2" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M12 11.3l1 2.1 2.3.3-1.7 1.6.4 2.3-2-1.1-2 1.1.4-2.3-1.7-1.6 2.3-.3z" fill="currentColor"/>',
  calendario: '<rect x="4" y="5.5" width="16" height="14.5" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><circle cx="12" cy="15" r="1.6" fill="currentColor"/>',
};
const svg = (nome, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICO[nome]}</svg>`;

let api = null;
let banco = null;
let aCarregar = null;
let geradas = [];
let aGerar = null;
let E = null;
let chave = 'beta-desafios';
let J = null;
let vistaPc = null;

// ------------------------------------------------------------------ aleatório com semente (o desafio do dia é igual para todos)
function semente(texto) {
  let h = 2166136261;
  for (const c of String(texto)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function gerador(s) {
  let a = s >>> 0 || 1;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function baralhar(lista, rnd = Math.random) {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i -= 1) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const escolherUm = (lista, rnd = Math.random) => lista[Math.floor(rnd() * lista.length)];
function hojeTexto(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function ontemTexto() { const d = new Date(); d.setDate(d.getDate() - 1); return hojeTexto(d); }

// ------------------------------------------------------------------ progresso guardado neste navegador
function vazio() {
  return { v: 1, pontos: 0, jogos: 0, certas: 0, respondidas: 0, melhorSeq: 0, niveis: {}, temas: {}, modos: {}, percursos: {}, calcCertas: 0,
    dia: { ultimo: '', sequencia: 0, melhorSequencia: 0, hoje: null }, conquistas: {}, vistas: [], historico: [], semTempo: false };
}
function ler(k = chave) {
  try {
    const o = JSON.parse(localStorage.getItem(k) || 'null');
    if (o && o.v === 1) { const b = vazio(); return { ...b, ...o, dia: { ...b.dia, ...(o.dia || {}) } }; }
  } catch { /* sem armazenamento */ }
  return vazio();
}
function guardar() {
  try { localStorage.setItem(chave, JSON.stringify(E)); } catch { /* sem armazenamento */ }
  actualizarPonto();
  window.dispatchEvent(new CustomEvent('beta:desafios'));
}
function mudarConta(id) {
  const nova = id ? `beta-desafios:${id}` : 'beta-desafios';
  if (nova === chave) return;
  try {
    if (id && !localStorage.getItem(nova) && localStorage.getItem('beta-desafios')) localStorage.setItem(nova, localStorage.getItem('beta-desafios'));
  } catch { /* sem armazenamento */ }
  chave = nova;
  E = ler();
  actualizarPonto();
  if (!J && $('#desLobby') && !$('#pDesafios').hidden) renderLobby();
  window.dispatchEvent(new CustomEvent('beta:desafios'));
}

const titulo = (pontos) => {
  let i = 0;
  TITULOS.forEach(([min], k) => { if (pontos >= min) i = k; });
  const prox = TITULOS[i + 1] || null;
  return { nome: TITULOS[i][1], min: TITULOS[i][0], prox };
};
const sequenciaDia = () => (E.dia.ultimo === hojeTexto() || E.dia.ultimo === ontemTexto() ? E.dia.sequencia : 0);
const feitoHoje = () => E.dia.ultimo === hojeTexto() && E.dia.hoje && E.dia.hoje.data === hojeTexto();
const nivelAberto = (nv) => !nv.abre || ((E.niveis[nv.abre.nivel] || {}).taxa || 0) >= nv.abre.min;
const resultadosPc = (pc) => ((E.percursos || {})[pc] || {}).niveis || {};
const nivelAbertoPc = (pc, i) => i === 0 || ((resultadosPc(pc)[NIVEIS_PC[i - 1].id] || {}).taxa || 0) >= NIVEIS_PC[i].abre;
// Um nível conta como concluído com a taxa que abre o seguinte (80% no Mestre).
const nivelFeitoPc = (pc, i) => ((resultadosPc(pc)[NIVEIS_PC[i].id] || {}).taxa || 0) >= (NIVEIS_PC[i + 1] ? NIVEIS_PC[i + 1].abre : 0.8);

function actualizarPonto() {
  const p = $('#pontoDesafio');
  if (p && E) p.hidden = !!feitoHoje();
}

// ------------------------------------------------------------------ banco de perguntas
function carregarBanco() {
  if (!aCarregar) {
    aCarregar = fetch('data/desafios.json')
      .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then((b) => { banco = (b.perguntas || []).map((q) => ({ ...q, pc: pcDe(q) })); return banco; })
      .catch((e) => { aCarregar = null; throw e; });
  }
  return aCarregar;
}

const pct = (v, casas = 2) => `${fmtNum(v, casas)}%`;
const prelim = (e, p) => (e && e.preliminar && String(p) >= String(e.preliminar) ? ' Os valores deste período são preliminares.' : '');
const maximo = (s) => s.reduce((a, b) => (b[1] > a[1] ? b : a));
const minimo = (s) => s.reduce((a, b) => (b[1] < a[1] ? b : a));
const unicos = (l) => [...new Set(l)];
function outros(lista, certo, n, rnd) {
  return baralhar(unicos(lista).filter((x) => x !== certo), rnd).slice(0, n);
}
function rotulo(e, v, padrao) {
  const t = (e && e.variaveis && e.variaveis[v]) || padrao || v;
  return t;
}
function numerosParecidos(v, casas, rnd, unidade = '%') {
  const passos = [-0.45, -0.3, 0.3, 0.5, 0.75, -0.6];
  const cands = baralhar(passos, rnd).map((k) => v * (1 + k)).filter((x) => x > 0 && Math.abs(x - v) > Math.max(0.6, v * 0.12));
  const fmt = (x) => `${fmtNum(x, casas)}${unidade}`;
  const out = [];
  for (const c of cands) { const t = fmt(c); if (!out.includes(t) && t !== fmt(v)) out.push(t); if (out.length === 3) break; }
  return [fmt(v), ...out];
}

// Cada gerador devolve uma pergunta a partir dos dados, ou null se os dados não chegarem.
const GERADORES = [
  async (c) => {
    const { s, e } = await c.serie('ine-ipc-provincias', 'ipc_homologa');
    const [pm, vm] = maximo(s);
    const u = s[s.length - 1];
    return { id: 'g-inflacao-max', nivel: 2, fonte: e.fonte,
      p: `Desde ${periodoLongo(s[0][0])}, em que ano a inflação homóloga nacional atingiu o valor mais alto?`,
      o: [anoDe(pm), ...outros(s.map(([p]) => anoDe(p)), anoDe(pm), 3, c.rnd)],
      e: `O máximo foi de ${pct(vm)}, em ${periodoLongo(pm)}. Em ${periodoLongo(u[0])}, a inflação homóloga foi de ${pct(u[1])}.` };
  },
  async (c) => {
    const { s, e } = await c.serie('ine-ipc-provincias', 'ipc_homologa');
    const u = s[s.length - 1];
    return { id: 'g-inflacao-ultima', nivel: 1, fonte: e.fonte,
      p: `Qual foi a inflação homóloga nacional em ${periodoLongo(u[0])}, segundo o INE?`,
      o: numerosParecidos(u[1], 2, c.rnd),
      e: `Os preços no consumidor subiram ${pct(u[1])} face a ${periodoLongo(`${Number(anoDe(u[0])) - 1}${String(u[0]).slice(4)}`)}. A inflação homóloga compara cada mês com o mesmo mês do ano anterior.` };
  },
  async (c) => {
    const { t, e } = await c.tabela('ine-ipc-provincias');
    const ult = t.dados[t.dados.length - 1];
    const provs = t.cab.map((col, i) => [col, i]).filter(([col]) => col.startsWith('homologa_'))
      .map(([col, i]) => [String(rotulo(e, col)).replace(/^Inflação homóloga em /, '').replace(/ \(%\)$/, ''), Number(ult[i])])
      .filter(([, v]) => Number.isFinite(v));
    if (provs.length < 4) return null;
    const [nm, vm] = maximo(provs);
    const nac = Number(ult[t.cab.indexOf('ipc_homologa')]);
    return { id: 'g-provincia-max', nivel: 2, fonte: e.fonte,
      p: `Em ${periodoLongo(ult[0])}, que província teve a inflação homóloga mais alta?`,
      o: [nm, ...outros(provs.map(([n]) => n), nm, 3, c.rnd)],
      e: `${nm} registou ${pct(vm)}, contra ${pct(nac)} no conjunto do país. O INE calcula o IPC de cada província e o nacional.` };
  },
  async (c) => {
    const { t, e } = await c.tabela('ine-ipc-provincias');
    const ult = t.dados[t.dados.length - 1];
    const provs = t.cab.map((col, i) => [col, i]).filter(([col]) => col.startsWith('homologa_'))
      .map(([col, i]) => [String(rotulo(e, col)).replace(/^Inflação homóloga em /, '').replace(/ \(%\)$/, ''), Number(ult[i])])
      .filter(([, v]) => Number.isFinite(v));
    if (provs.length < 4) return null;
    const [nm, vm] = minimo(provs);
    return { id: 'g-provincia-min', nivel: 3, fonte: e.fonte,
      p: `Em ${periodoLongo(ult[0])}, que província teve a inflação homóloga mais baixa?`,
      o: [nm, ...outros(provs.map(([n]) => n), nm, 3, c.rnd)],
      e: `${nm} registou ${pct(vm)}, o valor mais baixo das ${provs.length} províncias com IPC publicado.` };
  },
  async (c) => {
    const { s, e } = await c.serie('ine-ipc-luanda-longo', 'homologa');
    const [pm, vm] = maximo(s);
    return { id: 'g-luanda-max', nivel: 3, fonte: e.fonte,
      p: `Desde ${anoDe(s[0][0])}, em que ano a inflação homóloga em Luanda atingiu o valor mais alto?`,
      o: [anoDe(pm), ...outros(s.map(([p]) => anoDe(p)).filter((a) => a < '2010'), anoDe(pm), 3, c.rnd)],
      e: `Em ${periodoLongo(pm)}, os preços em Luanda eram ${fmtNum(vm / 100 + 1, 0)} vezes os do mesmo mês do ano anterior: uma inflação homóloga de ${fmtNum(vm, 0)}%.` };
  },
  async (c) => {
    const { s, e } = await c.serie('petroleo-mensal', 'brent');
    const anos = {};
    s.forEach(([p, v]) => { const a = anoDe(p); if (a >= '2015') (anos[a] = anos[a] || []).push(v); });
    const medias = Object.entries(anos).filter(([, v]) => v.length === 12).map(([a, v]) => [a, v.reduce((x, y) => x + y, 0) / 12]);
    if (medias.length < 4) return null;
    const [am, vm] = maximo(medias);
    return { id: 'g-brent-max', nivel: 2, fonte: e.fonte,
      p: `Desde 2015, em que ano o preço médio do petróleo Brent foi mais alto?`,
      o: [am, ...outros(medias.map(([a]) => a), am, 3, c.rnd)],
      e: `Em ${am}, o Brent custou em média ${fmtNum(vm, 2)} dólares por barril. O petróleo é a principal exportação de Angola, pelo que o seu preço pesa nas receitas externas e do Estado.` };
  },
  async (c) => {
    const { s, e } = await c.serie('angola-crescimento-trimestral', 'pib');
    const [pm, vm] = minimo(s);
    return { id: 'g-pib-queda', nivel: 2, fonte: e.fonte,
      p: `Desde ${periodoLongo(s[0][0])}, em que trimestre o PIB real de Angola mais caiu face ao mesmo trimestre do ano anterior?`,
      o: [periodoLongo(pm), ...outros(s.filter(([, v]) => v < 2).map(([p]) => periodoLongo(p)), periodoLongo(pm), 3, c.rnd)],
      e: `No ${periodoLongo(pm)}, o PIB real caiu ${fmtNum(Math.abs(vm), 2)}% face ao mesmo trimestre do ano anterior, a maior queda da série.` };
  },
  async (c) => {
    const { s, e } = await c.serie('angola-pib-anual', 'cresc_pib_real');
    const [am, vm] = maximo(s);
    return { id: 'g-pib-anual-max', nivel: 2, fonte: e.fonte,
      p: `Desde ${s[0][0]}, em que ano o PIB real de Angola mais cresceu?`,
      o: [am, ...outros(s.map(([a]) => a), am, 3, c.rnd)],
      e: `Em ${am}, o PIB real cresceu ${pct(vm)}, o maior crescimento anual da série. Até 2014, as contas nacionais têm 2002 como ano de referência; a partir de 2015, têm 2015.${prelim(e, s[s.length - 1][0]) ? ` Os valores de ${s[s.length - 1][0]} são preliminares.` : ''}` };
  },
  async (c) => {
    const { t, e } = await c.tabela('angola-estrutura-pib');
    const ult = t.dados[t.dados.length - 1];
    const sect = ['agropecuaria', 'pescas', 'petroleo', 'diamantes_minerais', 'industria', 'electricidade_agua', 'construcao', 'comercio', 'alojamento',
      'transportes', 'comunicacoes', 'financas', 'adm_publica', 'imobiliario', 'outros_servicos'];
    const l = sect.filter((x) => t.cab.includes(x)).map((x) => [String(rotulo(e, x)).replace(/ \(% do PIB\)$/, ''), Number(ult[t.cab.indexOf(x)])]).filter(([, v]) => Number.isFinite(v));
    if (l.length < 4) return null;
    const [nm, vm] = maximo(l);
    const top = [...l].sort((a, b) => b[1] - a[1]);
    return { id: 'g-estrutura-max', nivel: 3, fonte: e.fonte,
      p: `Segundo as contas nacionais do INE, que actividade teve o maior peso no PIB de Angola em ${ult[0]}?`,
      o: [nm, ...outros(top.slice(1, 7).map(([n]) => n), nm, 3, c.rnd)],
      e: `${nm} representou ${pct(vm)} do PIB, seguida de ${top[1][0].toLowerCase()} (${pct(top[1][1])}) e de ${top[2][0].toLowerCase()} (${pct(top[2][1])}).${prelim(e, ult[0])}` };
  },
  async (c) => {
    const { t, e } = await c.tabela('ine-censo-2024-provincias');
    const l = t.dados.map((r) => [r[0], Number(r[t.cab.indexOf('populacao')])]).filter(([, v]) => Number.isFinite(v)).sort((a, b) => b[1] - a[1]);
    if (l.length < 5) return null;
    return { id: 'g-censo-segunda', nivel: 2, fonte: e.fonte,
      p: `Depois de ${l[0][0]}, qual é a província mais populosa de Angola no Censo 2024?`,
      o: [l[1][0], ...outros(l.slice(2, 10).map(([n]) => n), l[1][0], 3, c.rnd)],
      e: `${l[1][0]} tem ${fmtInt(l[1][1])} residentes, contra ${fmtInt(l[0][1])} em ${l[0][0]}. Seguem-se ${l[2][0]} e ${l[3][0]}.` };
  },
  async (c) => {
    const { t, e } = await c.tabela('ine-censo-2024-provincias');
    const i = t.cab.indexOf('taxa_alfabetizacao');
    const l = t.dados.map((r) => [r[0], Number(r[i])]).filter(([, v]) => Number.isFinite(v));
    if (l.length < 5) return null;
    const [nm, vm] = minimo(l);
    const [nx, vx] = maximo(l);
    return { id: 'g-censo-alfabetizacao', nivel: 3, fonte: e.fonte,
      p: 'No Censo 2024, que província tem a taxa de alfabetização mais baixa entre as pessoas com 15 ou mais anos?',
      o: [nm, ...outros(l.map(([n]) => n), nm, 3, c.rnd)],
      e: `${nm} tem ${pct(vm, 1)} de alfabetização, contra ${pct(vx, 1)} em ${nx}, a província com a taxa mais alta.` };
  },
  async (c) => {
    const { t, e } = await c.tabela('ine-censo-2024-provincias');
    const i = t.cab.indexOf('pct_urbana');
    const l = t.dados.map((r) => [r[0], Number(r[i])]).filter(([, v]) => Number.isFinite(v));
    if (l.length < 5) return null;
    const [nm, vm] = minimo(l);
    return { id: 'g-censo-urbana', nivel: 3, fonte: e.fonte,
      p: 'No Censo 2024, que província tem a menor percentagem da população a viver em áreas urbanas?',
      o: [nm, ...outros(l.map(([n]) => n), nm, 3, c.rnd)],
      e: `Em ${nm}, só ${pct(vm, 1)} da população vive em área urbana. Em Luanda, a percentagem é de ${pct((l.find(([n]) => n === 'Luanda') || [0, NaN])[1], 1)}.` };
  },
  async (c) => {
    const { t, e } = await c.tabela('ine-censo-2024-municipios');
    const i = t.cab.indexOf('populacao');
    const l = t.dados.map((r) => [`${r[1]} (${r[0]})`, Number(r[i])]).filter(([, v]) => Number.isFinite(v)).sort((a, b) => b[1] - a[1]);
    if (l.length < 8) return null;
    return { id: 'g-censo-municipio', nivel: 3, fonte: e.fonte,
      p: 'Qual é o município mais populoso de Angola no Censo 2024?',
      o: [l[0][0], ...outros(l.slice(1, 12).map(([n]) => n), l[0][0], 3, c.rnd)],
      e: `${l[0][0]} tem ${fmtInt(l[0][1])} residentes. O Censo 2024 publica a população dos ${fmtInt(l.length)} municípios.` };
  },
  async (c) => {
    const { t, e } = await c.tabela('bna-exportacoes-petroleo-destino');
    // O ano marcado como preliminar só tem parte dos trimestres: usa-se o último ano completo.
    const completos = t.dados.filter((r) => !e.preliminar || String(r[0]) < String(e.preliminar));
    const ult = completos[completos.length - 1];
    if (!ult) return null;
    const l = t.cab.map((col, i) => [col, i]).filter(([col]) => !['ano', 'total', 'outros'].includes(col))
      .map(([col, i]) => [String(rotulo(e, col)).replace(/^Exportações de petróleo bruto para /, '').replace(/ \(milhões de USD\)$/, ''), Number(ult[i])])
      .filter(([, v]) => Number.isFinite(v)).sort((a, b) => b[1] - a[1]);
    if (l.length < 5) return null;
    const total = Number(ult[t.cab.indexOf('total')]);
    return { id: 'g-export-destino', nivel: 2, fonte: e.fonte,
      p: `Em ${ult[0]}, qual foi o principal destino das exportações de petróleo bruto de Angola?`,
      o: [l[0][0], ...outros(l.slice(1, 8).map(([n]) => n), l[0][0], 3, c.rnd)],
      e: `Destino principal: ${l[0][0]}, com ${fmtNum(l[0][1] / 1000, 2)} mil milhões de dólares${Number.isFinite(total) && total > 0 ? ` (${pct((l[0][1] / total) * 100, 1)} do total)` : ''}. Segundo destino: ${l[1][0]}, com ${fmtNum(l[1][1] / 1000, 2)} mil milhões.` };
  },
  async (c) => {
    const { s, e } = await c.serie('bna-reservas-internacionais', 'reservas_usd');
    const [pm, vm] = maximo(s);
    const u = s[s.length - 1];
    return { id: 'g-reservas-max', nivel: 3, fonte: e.fonte,
      p: `Desde ${anoDe(s[0][0])}, em que ano as reservas internacionais de Angola atingiram o valor mais alto?`,
      o: [anoDe(pm), ...outros(s.map(([p]) => anoDe(p)), anoDe(pm), 3, c.rnd)],
      e: `Em ${periodoLongo(pm)}, as reservas chegaram a ${fmtNum(vm / 1000, 2)} mil milhões de dólares. Em ${periodoLongo(u[0])}, estavam em ${fmtNum(u[1] / 1000, 2)} mil milhões. Desde Janeiro de 2022, o BNA exclui destas reservas os títulos dados em garantia de financiamentos.` };
  },
  async (c) => {
    const { t, e } = await c.tabela('ine-pib-provincias-2025');
    const i = t.cab.indexOf('pib');
    const l = t.dados.map((r) => [r[0], Number(r[i])]).filter(([, v]) => Number.isFinite(v)).sort((a, b) => b[1] - a[1]);
    if (l.length < 5) return null;
    const ip = t.cab.indexOf('peso_nacional');
    const peso = (n) => Number((t.dados.find((r) => r[0] === n) || [])[ip]);
    return { id: 'g-pib-provincia', nivel: 3, fonte: e.fonte,
      p: `Depois de ${l[0][0]}, que província tem o maior PIB de Angola, nas contas por província de 2025?`,
      o: [l[1][0], ...outros(l.slice(2, 10).map(([n]) => n), l[1][0], 3, c.rnd)],
      e: `${l[1][0]} gerou ${pct(peso(l[1][0]), 1)} do PIB nacional, contra ${pct(peso(l[0][0]), 1)} em ${l[0][0]}. São valores preliminares de 2025, nas 18 províncias da divisão anterior a 2024.` };
  },
  async (c) => {
    const { t, e } = await c.tabela('ine-pib-provincias-2025');
    const i = t.cab.indexOf('pib_pc');
    const l = t.dados.map((r) => [r[0], Number(r[i])]).filter(([, v]) => Number.isFinite(v)).sort((a, b) => b[1] - a[1]);
    if (l.length < 5) return null;
    return { id: 'g-pib-pc', nivel: 3, fonte: e.fonte,
      p: 'Que província tem o PIB por habitante mais alto de Angola, nas contas por província de 2025?',
      o: [l[0][0], ...outros(l.slice(1, 10).map(([n]) => n), l[0][0], 3, c.rnd)],
      e: `${l[0][0]} tem um PIB de ${fmtInt(l[0][1])} mil kwanzas por habitante, seguida de ${l[1][0]} (${fmtInt(l[1][1])} mil kwanzas). O PIB por habitante divide a produção da província pela população; os valores de 2025 são preliminares.` };
  },
  async (c) => {
    const { s, e } = await c.serie('angola-painel-monetario-mensal', 'dolarizacao');
    const [pm, vm] = maximo(s);
    const u = s[s.length - 1];
    return { id: 'g-dolarizacao', nivel: 3, fonte: e.fonte,
      p: `Desde ${anoDe(s[0][0])}, em que ano a dolarização dos depósitos em Angola atingiu o máximo?`,
      o: [anoDe(pm), ...outros(s.map(([p]) => anoDe(p)), anoDe(pm), 3, c.rnd)],
      e: `Em ${periodoLongo(pm)}, ${pct(vm, 1)} dos depósitos estavam em moeda estrangeira. Em ${periodoLongo(u[0])}, a percentagem era de ${pct(u[1], 1)}.` };
  },
  async (c) => {
    const { s, e } = await c.serie('bna-taxas-juro', 'taxa_bna');
    const u = s[s.length - 1];
    return { id: 'g-taxa-bna', nivel: 1, fonte: e.fonte,
      p: `Qual era a taxa básica do BNA em ${periodoLongo(u[0])}?`,
      o: numerosParecidos(u[1], 2, c.rnd),
      e: `A taxa básica estava em ${pct(u[1])} ao ano. É a taxa de referência da política monetária, decidida pelo Comité de Política Monetária do BNA.` };
  },
];

// ------------------------------------------------------------------ cálculos com os dados de Angola
// Perguntas de cálculo do percurso de Angola: cada jogo sorteia o ano ou o mês e faz a conta com os valores publicados
// pelo INE, pelo BNA e pela EIA. A pergunta mostra os valores arredondados e a resposta certa usa esses valores.
let dadosAngola = null;
const fixo = (v, c) => Number(v.toFixed(c));
const mapaDe = (s) => new Map(s.map(([p, v]) => [String(p), v]));
function mesAntes(p, k) {
  const [a, m] = String(p).split('-').map(Number);
  const t = a * 12 + (m - 1) - k;
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`;
}
const sorteio = (rnd, l) => l[Math.floor(rnd() * l.length)];
const pctS = (v, c = 2) => `${v < 0 ? '−' : ''}${fmtNum(Math.abs(v), c)}%`;
function mediasAnuais(s, desde = '0000') {
  const anos = {};
  s.forEach(([p, v]) => { const a = anoDe(p); if (a >= desde) (anos[a] = anos[a] || []).push([p, v]); });
  return Object.entries(anos).filter(([, l]) => l.length === 12);
}
const CALC_ANGOLA = [
  { id: 'a-taxa-pp', nivel: 2, gerar(rnd) {
    const d = dadosAngola.taxa;
    if (!d) return null;
    const m = mapaDe(d.s);
    const cands = d.s.filter(([p, v]) => m.has(mesAntes(p, 12)) && Math.abs(v - m.get(mesAntes(p, 12))) >= 0.5);
    if (!cands.length) return null;
    const [p1, x1] = sorteio(rnd, cands), p0 = mesAntes(p1, 12), v0 = fixo(m.get(p0), 2), v1 = fixo(x1, 2), dif = v1 - v0, rel = (v1 / v0 - 1) * 100;
    const pp = (x) => `${x > 0 ? '+' : x < 0 ? '−' : ''}${fmtNum(Math.abs(x), 2)} p.p.`;
    return { fonte: d.e.fonte,
      p: `A taxa básica do BNA estava em ${pct(v0)} em ${periodoLongo(p0)} e em ${pct(v1)} em ${periodoLongo(p1)}. Qual foi a variação, em pontos percentuais?`,
      o: [pp(dif), `${rel > 0 ? '+' : '−'}${fmtNum(Math.abs(rel), 2)}%`, pp(-dif), pp(rel)],
      e: `A diferença entre duas taxas mede-se em pontos percentuais: ${fmtNum(v1, 2)} − ${fmtNum(v0, 2)} = ${pp(dif)}. Em termos relativos, a taxa ${dif > 0 ? 'subiu' : 'desceu'} ${fmtNum(Math.abs(rel), 2)}%, outra medida, que não se deve confundir com a primeira.` };
  } },
  { id: 'a-inflacao-media', nivel: 3, gerar(rnd) {
    const d = dadosAngola.ipc;
    if (!d) return null;
    const anos = mediasAnuais(d.s);
    if (!anos.length) return null;
    const [ano, l] = sorteio(rnd, anos);
    const vals = l.map(([, v]) => fixo(v, 2)), media = vals.reduce((a, b) => a + b, 0) / 12, dez = vals[11];
    return { fonte: d.e.fonte,
      p: `Qual é a média das doze taxas de inflação homóloga nacional publicadas pelo INE para os meses de ${ano}?`,
      o: numericas(media, [dez, (vals[0] + dez) / 2, Math.max(...vals)], (v) => pct(v)),
      e: `Somam-se as doze taxas, de ${pct(vals[0])} em Janeiro a ${pct(dez)} em Dezembro, e divide-se por 12: ${pct(media)}. A taxa de Dezembro mede a subida dos preços nos doze meses até ao fim do ano. A taxa média anual que o INE publica compara os níveis médios de preços de dois anos seguidos e dá um valor próximo, mas não igual.` };
  } },
  { id: 'a-brent-variacao', nivel: 3, gerar(rnd) {
    const d = dadosAngola.brent;
    if (!d) return null;
    const medias = mediasAnuais(d.s, '2000').map(([a, l]) => [a, fixo(l.reduce((x, [, v]) => x + v, 0) / 12, 2)]);
    const pares = medias.slice(1).map((x, i) => [medias[i], x]).filter(([a, b]) => Number(b[0]) === Number(a[0]) + 1 && Math.abs(b[1] / a[1] - 1) > 0.03);
    if (!pares.length) return null;
    const [[a0, m0], [a1, m1]] = sorteio(rnd, pares), v = (m1 / m0 - 1) * 100;
    return { fonte: d.e.fonte,
      p: `O preço médio do petróleo Brent foi de ${fmtNum(m0, 2)} dólares por barril em ${a0} e de ${fmtNum(m1, 2)} em ${a1}. Qual foi a variação percentual?`,
      o: numericas(v, [(m1 - m0) / m1 * 100, (m0 / m1 - 1) * 100, m1 - m0], (x) => pctS(x, 1)),
      e: `Divide-se a diferença pelo valor de partida: (${fmtNum(m1, 2)} − ${fmtNum(m0, 2)}) / ${fmtNum(m0, 2)} = ${pctS(v, 1)}. Dividir pelo valor de chegada, ${fmtNum(m1, 2)}, daria ${pctS((m1 - m0) / m1 * 100, 1)}, uma conta errada. As médias anuais calculam-se com os doze preços mensais.` };
  } },
  { id: 'a-m2-homologo', nivel: 3, gerar(rnd) {
    const d = dadosAngola.m2;
    if (!d) return null;
    const m = mapaDe(d.s);
    const cands = d.s.filter(([p]) => m.has(mesAntes(p, 12)));
    if (!cands.length) return null;
    const [p1, x1] = sorteio(rnd, cands), p0 = mesAntes(p1, 12), b = fixo(m.get(p0) / 1000, 1), a = fixo(x1 / 1000, 1), v = (a / b - 1) * 100;
    return { fonte: d.e.fonte,
      p: `O agregado monetário M2 era de ${fmtNum(a, 1)} mil milhões de kwanzas em ${periodoLongo(p1)} e de ${fmtNum(b, 1)} mil milhões em ${periodoLongo(p0)}. Qual foi o crescimento homólogo do M2?`,
      o: numericas(v, [(a - b) / a * 100, ((a / b) ** (1 / 12) - 1) * 100, (a / b) * 100], (x) => pctS(x, 1)),
      e: `O crescimento homólogo compara com o mesmo mês do ano anterior: ${fmtNum(a, 1)} / ${fmtNum(b, 1)} − 1 = ${pctS(v, 1)}. A média por mês seria de ${pctS(((a / b) ** (1 / 12) - 1) * 100, 1)}, em capitalização composta.${d.e.preliminar && p1 >= d.e.preliminar ? ' O valor do último mês é provisório.' : ''}` };
  } },
  { id: 'a-deflator', nivel: 4, gerar(rnd) {
    const dn = dadosAngola.pib, dr = dadosAngola.real;
    if (!dn || !dr) return null;
    const nom = mapaDe(dn.s), real = mapaDe(dr.s);
    // Desde 2016, para as duas pontas da conta estarem na mesma base das contas nacionais (2015).
    const anos = dn.s.map(([p]) => String(p)).filter((a) => a >= '2016' && nom.has(String(a - 1)) && real.has(a));
    if (!anos.length) return null;
    const ano = sorteio(rnd, anos), n = fixo((nom.get(ano) / nom.get(String(ano - 1)) - 1) * 100, 1), r = fixo(real.get(ano), 1);
    const def = ((1 + n / 100) / (1 + r / 100) - 1) * 100;
    return { fonte: dn.e.fonte,
      p: `Em ${ano}, o PIB de Angola a preços correntes cresceu ${pct(n, 1)} e o PIB real ${pct(r, 1)}. Qual foi a variação implícita do deflator do PIB, pela conta exacta?`,
      o: numericas(def, [n - r, n + r, ((1 + r / 100) / (1 + n / 100) - 1) * 100], (x) => pctS(x, 1)),
      e: `O crescimento nominal junta o dos volumes e o dos preços: (1 + nominal) = (1 + real) × (1 + deflator). Logo, (1 + ${fmtNum(n / 100, 3)}) / (1 + ${fmtNum(r / 100, 3)}) − 1 = ${pctS(def, 1)}. A subtracção ${fmtNum(n, 1)} − ${fmtNum(r, 1)} só é uma boa aproximação com taxas pequenas.${dn.e.preliminar && ano >= String(dn.e.preliminar) ? ` Os valores de ${ano} são preliminares.` : ''}` };
  } },
  { id: 'a-taxa-real', nivel: 4, gerar(rnd) {
    const dt = dadosAngola.taxa, di = dadosAngola.ipc;
    if (!dt || !di) return null;
    const inf = mapaDe(di.s);
    const cands = dt.s.filter(([p]) => inf.has(String(p)));
    if (!cands.length) return null;
    const [mes, x] = sorteio(rnd, cands), i = fixo(x, 2), pi = fixo(inf.get(String(mes)), 2), r = ((1 + i / 100) / (1 + pi / 100) - 1) * 100;
    return { fonte: `${dt.e.fonte}; ${di.e.fonte}`,
      p: `Em ${periodoLongo(mes)}, a taxa básica do BNA era de ${pct(i)} e a inflação homóloga de ${pct(pi)}. Qual era a taxa de juro real ex post, pela relação exacta de Fisher?`,
      o: numericas(r, [i - pi, ((1 + pi / 100) / (1 + i / 100) - 1) * 100, (i - pi) / (1 + i / 100)], (v) => pctS(v)),
      e: `Pela relação de Fisher, (1 + nominal) = (1 + real) × (1 + inflação): (1 + ${fmtNum(i / 100, 4)}) / (1 + ${fmtNum(pi / 100, 4)}) − 1 = ${pctS(r)}. A diferença simples, ${pctS(i - pi)}, afasta-se da conta exacta quando a inflação é alta. ${r < 0 ? 'Uma taxa real negativa quer dizer que a inflação come o juro.' : 'Uma taxa real positiva quer dizer que o juro ganha à inflação.'}` };
  } },
  { id: 'a-luanda-acumulada', nivel: 4, gerar(rnd) {
    const d = dadosAngola.luanda;
    if (!d) return null;
    const m = mapaDe(d.s);
    const anos = d.s.map(([p]) => String(p)).filter((p) => /-12$/.test(p) && p >= '2004' && m.has(`${Number(anoDe(p)) - 1}-12`));
    if (!anos.length) return null;
    const p1 = sorteio(rnd, anos), a1 = anoDe(p1), a0 = String(a1 - 1), x0 = fixo(m.get(`${a0}-12`), 1), x1 = fixo(m.get(p1), 1);
    const ac = ((1 + x0 / 100) * (1 + x1 / 100) - 1) * 100;
    return { fonte: d.e.fonte,
      p: `Em Luanda, a inflação homóloga foi de ${pct(x0, 1)} em Dezembro de ${a0} e de ${pct(x1, 1)} em Dezembro de ${a1}. Quanto subiram os preços, ao todo, de Dezembro de ${a0 - 1} a Dezembro de ${a1}?`,
      o: numericas(ac, [x0 + x1, (x0 + x1) / 2, x0 * x1 / 100], (v) => pct(v, 1)),
      e: `As taxas compõem-se, não se somam: (1 + ${fmtNum(x0 / 100, 3)}) × (1 + ${fmtNum(x1 / 100, 3)}) − 1 = ${pct(ac, 1)}. A soma, ${pct(x0 + x1, 1)}, esquece que a subida do segundo ano incide sobre preços que já tinham subido.` };
  } },
];
function geradoresDe(pc) {
  if (pc === 'angola') return dadosAngola ? CALC_ANGOLA : [];
  return CALCULOS[pc] || [];
}
async function lerDadosAngola(ctx) {
  const ler = (id, v) => ctx.serie(id, v).catch(() => null);
  const [ipc, luanda, brent, pib, real, m2, taxa] = await Promise.all([
    ler('ine-ipc-provincias', 'ipc_homologa'), ler('ine-ipc-luanda-longo', 'homologa'), ler('petroleo-mensal', 'brent'), ler('angola-pib-anual', 'pib'),
    ler('angola-pib-anual', 'cresc_pib_real'), ler('bna-agregados-monetarios', 'm2'), ler('bna-taxas-juro', 'taxa_bna')]);
  dadosAngola = { ipc, luanda, brent, pib, real, m2, taxa };
}

function gerarDados() {
  if (aGerar) return aGerar;
  // Sem catálogo ainda (o arranque abriu os Desafios antes de o ler), não se guarda o resultado: tenta-se de novo depois.
  if (!(api.catalogo() || []).length) return Promise.resolve([]);
  const rnd = gerador(semente('beta-dados'));
  const cache = {};
  const entrada = (id) => (api.catalogo() || []).find((x) => x.id === id);
  const ctx = {
    rnd,
    async tabela(id) {
      const e = entrada(id);
      if (!e || !e.ficheiro) throw new Error(id);
      cache[id] = cache[id] || lerCsv(e.ficheiro);
      return { t: await cache[id], e };
    },
    async serie(id, v) {
      const { t, e } = await ctx.tabela(id);
      const s = serie(t, v);
      if (s.length < 4) throw new Error(`${id}.${v}`);
      return { s, e };
    },
  };
  aGerar = (async () => {
    const out = [];
    for (const g of GERADORES) {
      try {
        const q = await g(ctx);
        if (q && q.o && q.o.length === 4 && new Set(q.o).size === 4) out.push({ tema: 'angola', pc: 'angola', gerada: true, c: CONC_ANGOLA[q.id] || 'Economia de Angola', ...q, e: `${q.e} Fonte: ${q.fonte}.` });
      } catch { /* conjunto em falta: a pergunta fica de fora */ }
    }
    geradas = out;
    try { await lerDadosAngola(ctx); } catch { /* sem os dados, o percurso de Angola fica só com as perguntas fixas */ }
    return out;
  })();
  aGerar.catch(() => { aGerar = null; });
  return aGerar;
}

const todas = () => [...(banco || []), ...geradas];

// ------------------------------------------------------------------ escolha das perguntas
function intercalar(lista) {
  // Dentro de cada nível, alterna os temas para o jogo não ter várias perguntas seguidas do mesmo assunto.
  const porNivel = {};
  lista.forEach((q) => { (porNivel[q.nivel] = porNivel[q.nivel] || []).push(q); });
  const out = [];
  Object.keys(porNivel).sort().forEach((n) => {
    const grupos = {};
    porNivel[n].forEach((q) => { (grupos[q.tema] = grupos[q.tema] || []).push(q); });
    const filas = Object.values(grupos);
    while (filas.some((f) => f.length)) filas.forEach((f) => { if (f.length) out.push(f.shift()); });
  });
  return out;
}

function escolher({ n, quotas, tema, pc, rnd = Math.random, preferirNovas = true, soBanco = false }) {
  const vistas = new Set(preferirNovas ? E.vistas : []);
  const base = (soBanco ? banco || [] : todas()).filter((q) => (!tema || q.tema === tema) && (!pc || q.pc === pc));
  const porNivel = (nv) => {
    const l = baralhar(base.filter((q) => q.nivel === nv), rnd);
    return [...l.filter((q) => !vistas.has(q.id)), ...l.filter((q) => vistas.has(q.id))];
  };
  const usadas = new Set();
  const out = [];
  const tirar = (nv, k) => {
    for (const q of porNivel(nv)) { if (k <= 0) break; if (!usadas.has(q.id)) { usadas.add(q.id); out.push(q); k -= 1; } }
    return k;
  };
  const quota = quotas;
  let falta = 0;
  Object.entries(quota).forEach(([nv, k]) => { falta += tirar(Number(nv), k); });
  // Quando um nível não tem perguntas que cheguem, completa-se com os níveis vizinhos.
  const ordem = [...new Set([...Object.keys(quota).map(Number), 2, 3, 1, 4])];
  for (const nv of ordem) { if (falta <= 0) break; falta = tirar(nv, falta); }
  for (const nv of [1, 2, 3, 4]) { if (falta <= 0) break; falta = tirar(nv, falta); }
  return intercalar(baralhar(out, rnd)).slice(0, n);
}

// Reparte «total» perguntas pelas dificuldades, na proporção das quotas do nível.
function escalar(quotas, total) {
  const ks = Object.keys(quotas), soma = ks.reduce((a, k) => a + quotas[k], 0);
  const out = {};
  let dados = 0;
  ks.forEach((k, i) => { out[k] = i === ks.length - 1 ? total - dados : Math.round(quotas[k] * total / soma); dados += out[k]; });
  return out;
}

// Perguntas de cálculo de um percurso: cada gerador entra uma vez (duas nos níveis mais altos), com números novos.
function calculosPara(pc, n, dif, rnd = Math.random, usos = 1) {
  const gens = geradoresDe(pc);
  if (!n || !gens.length) return [];
  const pref = baralhar(gens.filter((g) => dif.includes(g.nivel)), rnd).sort((a, b) => dif.indexOf(a.nivel) - dif.indexOf(b.nivel));
  // Quando faltam geradores da dificuldade pedida, usam-se os das dificuldades mais próximas.
  const longe = (g) => Math.min(...dif.map((d) => Math.abs(d - g.nivel)));
  const resto = baralhar(gens.filter((g) => !dif.includes(g.nivel)), rnd).sort((a, b) => longe(a) - longe(b));
  const fila = [...pref, ...resto];
  const out = [], textos = new Set();
  for (let volta = 0; volta < usos && out.length < n; volta += 1) {
    for (const g of fila) {
      if (out.length >= n) break;
      const q = gerarCalculo(g, rnd);
      if (!q || textos.has(q.p + q.o.join('|'))) continue;
      textos.add(q.p + q.o.join('|'));
      out.push({ id: `calc-${g.id}-${volta}-${Math.floor(rnd() * 1e9)}`, tema: PC[pc].tema, pc, nivel: q.nivel, p: q.p, o: q.o, m: PC[pc].metodo, calc: true,
        c: q.c || CONC_ANGOLA[g.id] || PC[pc].nome, mn: q.mn || MANUAL_PC[pc] || null,
        e: q.fonte ? `${q.e} Fonte: ${q.fonte}.` : q.e, gerada: !!q.fonte });
    }
  }
  return out;
}

// Junta as perguntas fixas e as de cálculo, da mais fácil à mais difícil, sem dois cálculos seguidos quando dá.
function misturar(est, calc) {
  const niveis = [...new Set([...est, ...calc].map((q) => q.nivel))].sort();
  const out = [];
  for (const nv of niveis) {
    const a = est.filter((q) => q.nivel === nv), b = calc.filter((q) => q.nivel === nv);
    while (a.length || b.length) { if (a.length) out.push(a.shift()); if (b.length) out.push(b.shift()); }
  }
  return out;
}

function filaPercurso(pc, nv, rnd = Math.random) {
  const usos = ['especialista', 'mestre'].includes(nv.id) ? 2 : 1;
  const calc = calculosPara(pc, nv.calc, nv.difCalc, rnd, usos);
  const resto = nv.n - calc.length;
  const est = escolher({ n: resto, quotas: escalar(nv.quotas, resto), pc, rnd });
  return misturar(est, calc).slice(0, nv.n);
}

function proximaDinamica() {
  // Sobrevivência e contra-relógio: a dificuldade sobe com as respostas certas.
  const passo = J.modo === 'relogio' ? 4 : 5;
  const nivel = Math.min(4, 1 + Math.floor(J.certas / passo));
  const vistas = new Set(E.vistas);
  for (const nv of [nivel, nivel - 1, nivel + 1, 1, 2, 3, 4]) {
    const l = todas().filter((q) => q.nivel === nv && !J.usadas.has(q.id));
    if (l.length) {
      const novas = l.filter((q) => !vistas.has(q.id));
      return escolherUm(novas.length ? novas : l);
    }
  }
  return null;
}

// ------------------------------------------------------------------ lobby
function estrelas(n, total = 3) {
  return `<span class="d-estrelas" aria-label="${n} de ${total} estrelas">${Array.from({ length: total }, (_, i) => svg('estrela', i < n ? 'on' : '')).join('')}</span>`;
}
function estrelasDe(taxa) { return taxa >= 0.95 ? 3 : taxa >= 0.8 ? 2 : taxa >= 0.6 ? 1 : 0; }

// Cinco segmentos com o estado dos níveis de um percurso.
function barraPc(id) {
  const topo = NIVEIS_PC.reduce((a, _, i) => (nivelAbertoPc(id, i) ? i : a), 0);
  return { topo, html: NIVEIS_PC.map((_, i) => `<i class="${nivelFeitoPc(id, i) ? 'feito' : i === topo ? 'actual' : ''}"></i>`).join('') };
}
const contagemPc = (id) => todas().filter((q) => q.pc === id).length;

function renderPercurso(id) {
  const L = $('#desLobby');
  const pc = PC[id];
  if (!L || !pc) return;
  const r = resultadosPc(id), treino = ((E.percursos || {})[id] || {}).treino || null;
  const { html: barra } = barraPc(id);
  const feitos = NIVEIS_PC.filter((_, i) => nivelFeitoPc(id, i)).length;
  const n = contagemPc(id), nc = geradoresDe(id).length;
  const niveis = NIVEIS_PC.map((nv, i) => {
    const res = r[nv.id] || null, aberto = nivelAbertoPc(id, i), feito = nivelFeitoPc(id, i);
    const regras = [`${nv.n} perguntas`, nv.tempo && !E.semTempo ? `${nv.tempo} s cada${nv.calc ? ' (o dobro nos cálculos)' : ''}` : 'sem tempo',
      nv.ajudas ? `${nv.ajudas} ${nv.ajudas === 1 ? 'ajuda' : 'ajudas'}` : 'sem ajudas', nv.vidas ? `${nv.vidas} vidas` : ''].filter(Boolean).join(', ');
    return `<li class="dp-nivel" data-estado="${!aberto ? 'fechado' : feito ? 'feito' : 'aberto'}">
      <span class="dp-n" aria-hidden="true">${aberto ? i + 1 : svg('cadeado')}</span>
      <div><h3>${esc(nv.nome)} <span>${esc(regras)}</span></h3><p>${esc(nv.texto)}</p>
        ${res ? `<p class="dl-melhor">${estrelas(res.estrelas || 0)} Melhor: ${fmtInt(res.melhor)} pontos, ${fmtInt(Math.round((res.taxa || 0) * 100))}% certas</p>` : ''}</div>
      ${aberto ? `<button type="button" class="${res ? 'secundario' : 'primario'}" data-jogar="metodo" data-percurso="${id}" data-nivel="${nv.id}">${res ? 'Jogar de novo' : 'Jogar'}</button>`
        : `<p class="dl-cadeado">Abre com ${fmtInt(nv.abre * 100)}% de respostas certas no nível ${esc(NIVEIS_PC[i - 1].nome)}.</p>`}
    </li>`;
  }).join('');
  L.innerHTML = `<div class="dp">
    <button type="button" class="ligacao dp-voltar" data-accao="percursos">Voltar a todos os desafios</button>
    <section class="dp-cabeca" aria-labelledby="tPc">
      <h2 id="tPc" tabindex="-1">${esc(pc.nome)}</h2>
      <p>${esc(pc.texto)} ${fmtInt(n)} perguntas fixas${nc ? ` e ${nc} tipos de cálculo, com números novos em cada jogo` : ''}.</p>
      <div class="dp-progresso"><span class="dl-pc-barra" aria-hidden="true">${barra}</span><span>${feitos === 1 ? '1 nível concluído' : `${feitos} níveis concluídos`} de 5${treino ? `. No treino livre, o melhor foi ${fmtInt(Math.round(treino.taxa * 100))}% certas` : ''}.</span></div>
      <div class="dp-accoes">
        <button type="button" class="secundario" data-jogar="treino" data-percurso="${id}">Treino livre: 20 perguntas</button>
        ${pc.metodo ? `<button type="button" class="secundario" data-accao="metodo" data-metodo="${pc.metodo}">Abrir o método no Beta</button>` : ''}
      </div>
    </section>
    <ol class="dp-niveis">${niveis}</ol>
  </div>`;
}

function renderLobby() {
  const L = $('#desLobby');
  if (!L) return;
  if (vistaPc && PC[vistaPc]) { renderPercurso(vistaPc); return; }
  vistaPc = null;
  const t = titulo(E.pontos);
  const taxa = E.respondidas ? E.certas / E.respondidas : 0;
  const prog = t.prox ? Math.min(1, (E.pontos - t.min) / (t.prox[0] - t.min)) : 1;
  const seqDia = sequenciaDia();
  const hoje = feitoHoje() ? E.dia.hoje : null;
  const niveisHtml = NIVEIS.map((nv, i) => {
    const r = E.niveis[nv.id] || null;
    const aberto = nivelAberto(nv);
    const ant = nv.abre ? NIVEIS.find((x) => x.id === nv.abre.nivel) : null;
    const regras = [`${nv.n} perguntas`, nv.tempo && !E.semTempo ? `${nv.tempo} s cada` : 'sem tempo', nv.ajudas ? `${nv.ajudas} ${nv.ajudas === 1 ? 'ajuda' : 'ajudas'}` : 'sem ajudas', nv.vidas ? `${nv.vidas} vidas` : ''].filter(Boolean);
    return `<li class="dl-nivel" data-estado="${!aberto ? 'fechado' : r && r.taxa >= 0.7 ? 'feito' : 'aberto'}" style="--ordem: ${i}">
      <span class="dl-n" aria-hidden="true">${aberto ? i + 1 : svg('cadeado')}</span>
      <div class="dl-nivel-corpo">
        <h3>${esc(nv.nome)}</h3>
        <p class="dl-regras">${regras.map((x) => `<span>${esc(x)}</span>`).join('')}</p>
        <p class="dl-texto">${esc(nv.texto)}</p>
        ${r ? `<p class="dl-melhor">${estrelas(r.estrelas || 0)} Melhor: ${fmtInt(r.melhor)} pontos, ${fmtInt(Math.round((r.taxa || 0) * 100))}% certas</p>` : ''}
      </div>
      ${aberto ? `<button type="button" class="${r ? 'secundario' : 'primario'}" data-jogar="percurso" data-nivel="${nv.id}">${r ? 'Jogar de novo' : 'Jogar'}</button>`
        : `<p class="dl-cadeado">Abre com ${fmtInt(nv.abre.min * 100)}% de respostas certas no nível ${esc(ant.nome)}.</p>`}
    </li>`;
  }).join('');
  const percursosHtml = PERCURSOS.map((pc) => {
    const { topo, html } = barraPc(pc.id);
    const n = contagemPc(pc.id), nc = geradoresDe(pc.id).length;
    const melhor = Math.max(0, ...Object.values(resultadosPc(pc.id)).map((x) => x.taxa || 0));
    return `<button type="button" class="dl-pc" data-percurso-abrir="${pc.id}">
      <span class="dl-pc-topo"><strong>${esc(pc.nome)}</strong><span class="dl-pc-nivel">Nível ${topo + 1} de 5</span></span>
      <span class="dl-pc-texto">${esc(pc.texto)}</span>
      <span class="dl-pc-barra" aria-hidden="true">${html}</span>
      <span class="dl-pc-rodape">${fmtInt(n)} perguntas${nc ? ` e ${nc} tipos de cálculo` : ''}${melhor ? `; melhor resultado: ${fmtInt(Math.round(melhor * 100))}%` : ''}</span>
    </button>`;
  }).join('');
  const medalhas = CONQUISTAS.map((c) => {
    const quando = E.conquistas[c.id];
    return `<li class="dl-medalha${quando ? ' ganha' : ''}">${svg('medalha')}<span><strong>${esc(c.nome)}</strong><span>${esc(c.texto)}</span></span></li>`;
  }).join('');
  const nGanhas = CONQUISTAS.filter((c) => E.conquistas[c.id]).length;
  const relogio = E.modos.relogio || null;
  const sobre = E.modos.sobrevivencia || null;
  L.innerHTML = `
  <section class="dl-topo">
    <div class="dl-perfil">
      <p class="dl-sobre">O seu percurso nos Desafios</p>
      <h2 class="dl-titulo">${esc(t.nome)}</h2>
      <p class="dl-pontos"><strong>${fmtInt(E.pontos)}</strong> pontos${t.prox ? `. Faltam ${fmtInt(t.prox[0] - E.pontos)} para ${esc(t.prox[1])}.` : '. Chegou ao título mais alto.'}</p>
      <div class="dl-barra" role="progressbar" aria-label="Progresso para o próximo título" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(prog * 100)}"><span style="--p: ${prog}"></span></div>
      <dl class="dl-stats">
        <div><dt>Desafios</dt><dd>${fmtInt(E.jogos)}</dd></div>
        <div><dt>Respostas certas</dt><dd>${E.respondidas ? `${fmtInt(Math.round(taxa * 100))}%` : '—'}</dd></div>
        <div><dt>Melhor sequência</dt><dd>${fmtInt(E.melhorSeq)}</dd></div>
        <div><dt>Conquistas</dt><dd>${fmtInt(nGanhas)} de ${CONQUISTAS.length}</dd></div>
      </dl>
      <label class="caixa dl-sem-tempo"><input type="checkbox" id="desSemTempo"${E.semTempo ? ' checked' : ''}> Jogar sem limite de tempo (sem o bónus de rapidez)</label>
    </div>
    <div class="dl-dia" data-feito="${hoje ? 'sim' : 'nao'}">
      <div class="dl-dia-fundo" aria-hidden="true"></div>
      <p class="dl-dia-rotulo">${svg('calendario')} Desafio do dia</p>
      <h2>${hoje ? 'Feito hoje' : '20 perguntas para hoje'}</h2>
      <p class="dl-dia-texto">${hoje ? `Acertou ${fmtInt(hoje.certas)} de ${fmtInt(hoje.n)} e fez ${fmtInt(hoje.pontos)} pontos. Volte amanhã para um desafio novo.`
        : 'Métodos, história e economia de Angola, do fácil ao difícil. As mesmas perguntas para todos, hoje; amanhã há outras.'}</p>
      <p class="dl-dia-seq">${seqDia ? `<strong>${fmtInt(seqDia)}</strong> ${seqDia === 1 ? 'dia seguido' : 'dias seguidos'}` : 'Comece hoje uma sequência de dias.'}${E.dia.melhorSequencia ? `<span>Melhor: ${fmtInt(E.dia.melhorSequencia)} ${E.dia.melhorSequencia === 1 ? 'dia' : 'dias'}</span>` : ''}</p>
      <button type="button" class="dl-dia-jogar" data-jogar="dia">${hoje ? 'Jogar outra vez' : 'Jogar agora'}</button>
    </div>
  </section>

  <section class="dl-bloco" aria-labelledby="tPercursos">
    <header class="dl-cabeca"><h2 id="tPercursos">Teste o seu conhecimento por método</h2><p>Um percurso para cada método do Beta, com cinco níveis: das 10 perguntas sobre conceitos do Iniciante às 30 perguntas técnicas do Mestre, com cálculos de números novos em cada jogo.</p></header>
    <div class="dl-percursos">${percursosHtml}</div>
  </section>

  <section class="dl-bloco" aria-labelledby="tPercurso">
    <header class="dl-cabeca"><h2 id="tPercurso">Percurso geral</h2><p>Cinco níveis que misturam todos os temas, do Iniciante ao Mestre. Cada nível abre quando acerta 70% das perguntas do anterior; o Mestre pede 80% no Especialista.</p></header>
    <ol class="dl-niveis">${niveisHtml}</ol>
  </section>

  <section class="dl-bloco" aria-labelledby="tModos">
    <header class="dl-cabeca"><h2 id="tModos">Modos rápidos</h2><p>Para treinar a rapidez e a resistência. As perguntas ficam mais difíceis à medida que acerta.</p></header>
    <div class="dl-modos">
      <article class="dl-modo">
        <span class="dl-modo-ico">${svg('relogio')}</span>
        <h3>Contra-relógio</h3>
        <p>Dois minutos para responder ao maior número de perguntas. Cada erro tira 5 segundos.</p>
        <p class="dl-melhor">${relogio ? `Melhor: ${fmtInt(relogio.certas)} certas, ${fmtInt(relogio.melhor)} pontos` : 'Ainda não jogou.'}</p>
        <button type="button" class="secundario" data-jogar="relogio"${E.semTempo ? ' disabled title="Este modo precisa de tempo"' : ''}>Jogar</button>
      </article>
      <article class="dl-modo">
        <span class="dl-modo-ico">${svg('coracao')}</span>
        <h3>Sobrevivência</h3>
        <p>Três vidas e perguntas sem fim, cada vez mais difíceis. Até onde consegue ir?</p>
        <p class="dl-melhor">${sobre ? `Melhor: ${fmtInt(sobre.certas)} certas, ${fmtInt(sobre.melhor)} pontos` : 'Ainda não jogou.'}</p>
        <button type="button" class="secundario" data-jogar="sobrevivencia">Jogar</button>
      </article>
    </div>
  </section>

  <section class="dl-bloco" aria-labelledby="tConquistas">
    <header class="dl-cabeca"><h2 id="tConquistas">Conquistas</h2><p>${fmtInt(nGanhas)} de ${CONQUISTAS.length} conquistas.</p></header>
    <ul class="dl-medalhas">${medalhas}</ul>
  </section>`;
}

// ------------------------------------------------------------------ jogo
function novoJogo(modo, opcoes = {}) {
  const semTempo = !!E.semTempo;
  const base = { modo, i: -1, pontos: 0, seq: 0, melhorSeq: 0, certas: 0, respostas: [], usadas: new Set(), rapidas: 0, pausa: null, aceitar: false };
  if (modo === 'percurso') {
    const nv = NIVEIS.find((x) => x.id === opcoes.nivel);
    if (!nv || !nivelAberto(nv)) return null;
    const quotas = nv.dif.length === 1 ? { [nv.dif[0]]: nv.n } : { [nv.dif[0]]: Math.floor(nv.n / 2), [nv.dif[1]]: Math.ceil(nv.n / 2) };
    return { ...base, nivel: nv, titulo: `Nível ${nv.nome}`, fila: escolher({ n: nv.n, quotas }), limite: semTempo ? 0 : nv.tempo, ajudas: nv.ajudas, vidas: nv.vidas || null };
  }
  if (modo === 'dia') {
    // Só o banco fixo: o desafio fica igual para todos, mesmo para quem ainda não leu os dados que geram as outras perguntas.
    const rnd = gerador(semente(`dia-${hojeTexto()}`));
    return { ...base, titulo: 'Desafio do dia', fila: escolher({ n: 20, quotas: { 1: 6, 2: 6, 3: 5, 4: 3 }, rnd, preferirNovas: false, soBanco: true }), limite: semTempo ? 0 : 25, ajudas: 2, vidas: null };
  }
  if (modo === 'tema') {
    const tm = TEMAS[opcoes.tema];
    if (!tm) return null;
    const fila = escolher({ n: 20, quotas: { 1: 6, 2: 6, 3: 5, 4: 3 }, tema: opcoes.tema });
    return { ...base, tema: opcoes.tema, titulo: tm.nome, fila, limite: semTempo ? 0 : 30, ajudas: 2, vidas: null };
  }
  if (modo === 'metodo') {
    const pc = PC[opcoes.percurso], i = NIVEIS_PC.findIndex((x) => x.id === opcoes.nivel);
    if (!pc || i < 0 || !nivelAbertoPc(pc.id, i)) return null;
    const nv = NIVEIS_PC[i];
    return { ...base, percurso: pc.id, nivelPc: nv, titulo: `${pc.nome}, nível ${nv.nome}`, fila: filaPercurso(pc.id, nv), limite: semTempo ? 0 : nv.tempo, ajudas: nv.ajudas, vidas: nv.vidas || null };
  }
  if (modo === 'treino') {
    const pc = PC[opcoes.percurso];
    if (!pc) return null;
    const calc = calculosPara(pc.id, 4, [2, 3, 4]);
    const est = escolher({ n: 20 - calc.length, quotas: escalar({ 1: 6, 2: 6, 3: 5, 4: 3 }, 20 - calc.length), pc: pc.id });
    return { ...base, percurso: pc.id, tema: pc.tema, titulo: `${pc.nome}, treino livre`, fila: misturar(est, calc), limite: semTempo ? 0 : 30, ajudas: 2, vidas: null };
  }
  if (modo === 'relogio') {
    if (semTempo) return null;
    return { ...base, titulo: 'Contra-relógio', fila: null, limite: 0, global: 120, ajudas: 0, vidas: null };
  }
  if (modo === 'sobrevivencia') return { ...base, titulo: 'Sobrevivência', fila: null, limite: semTempo ? 0 : 20, ajudas: 1, vidas: 3 };
  return null;
}

async function comecar(modo, opcoes) {
  try {
    await carregarBanco();
  } catch {
    aviso('Não foi possível ler as perguntas. Verifique a ligação e tente de novo.');
    return;
  }
  await Promise.race([gerarDados().catch(() => []), new Promise((r) => setTimeout(r, 2500))]);
  const j = novoJogo(modo, opcoes);
  if (!j) return;
  if (j.fila && !j.fila.length) { aviso('Não há perguntas suficientes para este desafio.'); return; }
  J = j;
  if (J.global) J.fimGlobal = performance.now() + J.global * 1000;
  $('#desLobby').hidden = true;
  $('#desFim').hidden = true;
  const jogo = $('#desJogo');
  jogo.hidden = false;
  jogo.innerHTML = estruturaJogo();
  proxima();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function aviso(texto) {
  const L = $('#desLobby');
  let a = $('.dl-aviso', L);
  if (!a) { a = document.createElement('p'); a.className = 'dl-aviso'; a.setAttribute('role', 'alert'); L.prepend(a); }
  a.textContent = texto;
}

function estruturaJogo() {
  return `<header class="dj-topo">
      <button type="button" class="dj-sair" data-accao="sair">Desistir</button>
      <div class="dj-titulo"><strong>${esc(J.titulo)}</strong><span id="djConta"></span></div>
      <div class="dj-marcador">
        <span class="dj-pontos" aria-label="Pontos"><span id="djPontos">0</span> pontos</span>
        <span id="djSeq" class="dj-seq" hidden>${svg('raio')}<span></span></span>
        ${J.vidas ? `<span id="djVidas" class="dj-vidas" aria-label="${J.vidas} vidas">${Array.from({ length: J.vidas }, () => svg('coracao')).join('')}</span>` : ''}
      </div>
    </header>
    <div class="dj-progresso" aria-hidden="true"><span id="djBarra"></span></div>
    <article id="djCartao" class="dj-cartao"></article>
    <div id="djMensagem" class="dj-mensagem" aria-hidden="true"></div>`;
}

function proxima() {
  pararRelogio();
  J.i += 1;
  let q = null;
  if (J.fila) q = J.fila[J.i] || null;
  else q = proximaDinamica();
  if (!q || (J.vidas !== null && J.vidas <= 0)) { terminar(); return; }
  J.q = q;
  J.lim = J.limite ? J.limite * (q.calc ? 2 : 1) : 0;
  J.usadas.add(q.id);
  J.ordem = baralhar([0, 1, 2, 3]);
  J.apagadas = new Set();
  J.ajudaUsada = false;
  const tm = TEMAS[q.tema] || { curto: q.tema };
  const total = J.fila ? J.fila.length : null;
  $('#djConta').textContent = total ? `Pergunta ${J.i + 1} de ${total}` : `Pergunta ${J.i + 1}`;
  $('#djBarra').style.setProperty('--p', total ? String(J.i / total) : '0');
  const tempo = J.limite || J.global;
  $('#djCartao').innerHTML = `
    <div class="dj-meta">
      <span class="dj-chip" data-tema="${esc(q.tema)}">${esc(tm.curto)}</span>
      <span class="dj-chip dj-dificuldade" data-nivel="${q.nivel}">${['', 'Fácil', 'Médio', 'Difícil', 'Muito difícil'][q.nivel] || ''}</span>
      ${q.gerada ? '<span class="dj-chip dj-dados">Com dados do Beta</span>' : ''}${q.calc ? '<span class="dj-chip dj-calc">Cálculo, com o dobro do tempo</span>' : ''}
      ${tempo ? `<span class="dj-tempo" id="djTempo" aria-hidden="true"><svg viewBox="0 0 48 48"><circle class="dj-tempo-fundo" cx="24" cy="24" r="20"/><circle class="dj-tempo-arco" cx="24" cy="24" r="20" pathLength="100"/></svg><span></span></span>` : ''}
    </div>
    <h2 class="dj-pergunta" id="djPergunta" tabindex="-1">${esc(q.p)}</h2>
    <div class="dj-opcoes" role="group" aria-labelledby="djPergunta">
      ${J.ordem.map((o, k) => `<button type="button" class="dj-opcao" data-o="${o}" style="--k: ${k}"><span class="dj-letra" aria-hidden="true">${LETRAS[k]}</span><span class="dj-texto">${esc(q.o[o])}</span><span class="dj-sinal" aria-hidden="true"></span></button>`).join('')}
    </div>
    <div class="dj-rodape">
      ${J.ajudas ? `<button type="button" class="mini dj-ajuda" data-accao="5050">Eliminar duas respostas <span>(${J.ajudas})</span></button>` : '<span></span>'}
      <span class="dj-teclas">Teclas 1 a 4 para responder</span>
    </div>
    <div id="djRetorno" class="dj-retorno" hidden></div>`;
  J.aceitar = true;
  J.t0 = performance.now();
  $('#djPergunta').focus({ preventScroll: true });
  anunciar(`Pergunta ${J.i + 1}. ${q.p}`);
  if (J.limite || J.global) iniciarRelogio();
}

// ------------------------------------------------------------------ tempo
function iniciarRelogio() {
  const passo = () => {
    if (!J || J.pausa) return;
    const agora = performance.now();
    if (J.global) {
      const rest = Math.max(0, (J.fimGlobal - agora) / 1000);
      desenharTempo(rest, J.global);
      if (rest <= 0) { J.aceitar = false; terminar(); return; }
    } else if (J.lim && J.aceitar) {
      const rest = Math.max(0, J.lim - (agora - J.t0) / 1000);
      desenharTempo(rest, J.lim);
      if (rest <= 0) { responder(null); return; }
    }
    J.raf = requestAnimationFrame(passo);
  };
  J.raf = requestAnimationFrame(passo);
}
function pararRelogio() { if (J && J.raf) cancelAnimationFrame(J.raf); if (J) J.raf = null; }
function desenharTempo(rest, total) {
  const el = $('#djTempo');
  if (!el) return;
  const p = Math.max(0, Math.min(1, rest / total));
  $('.dj-tempo-arco', el).style.strokeDashoffset = String(100 * (1 - p));
  $('span', el).textContent = String(Math.ceil(rest));
  el.dataset.nivel = p < 0.2 ? 'critico' : p < 0.4 ? 'alerta' : '';
}
function pausar() {
  if (!J || J.pausa || J.estado === 'fim') return;
  J.pausa = performance.now();
  pararRelogio();
}
function retomar() {
  if (!J || !J.pausa) return;
  const d = performance.now() - J.pausa;
  J.pausa = null;
  J.t0 += d;
  if (J.fimGlobal) J.fimGlobal += d;
  if ((J.limite && J.aceitar) || J.global) iniciarRelogio();
}

// ------------------------------------------------------------------ respostas
function multiplicador(seq) { return seq >= 10 ? 2 : seq >= 5 ? 1.5 : seq >= 3 ? 1.2 : 1; }

function responder(escolha) {
  if (!J || !J.aceitar) return;
  J.aceitar = false;
  const q = J.q;
  const segundos = (performance.now() - J.t0) / 1000;
  const certa = escolha === 0;
  let pontos = 0;
  if (certa) {
    J.seq += 1;
    J.melhorSeq = Math.max(J.melhorSeq, J.seq);
    J.certas += 1;
    if (segundos < 5) J.rapidas += 1;
    const bonus = J.lim ? 0.5 * Math.max(0, 1 - segundos / J.lim) : 0;
    pontos = Math.round(BASE[q.nivel] * (1 + bonus) * multiplicador(J.seq) * (J.ajudaUsada ? 0.5 : 1));
    J.pontos += pontos;
  } else {
    J.seq = 0;
    if (J.vidas !== null) J.vidas -= 1;
    if (J.global) J.fimGlobal -= 5000;
  }
  J.respostas.push({ q, escolha, certa, pontos, segundos, ajuda: J.ajudaUsada });
  if (certa && q.calc) J.calcCertas = (J.calcCertas || 0) + 1;
  if (!J.global) pararRelogio();
  // Marca as opções: a certa a verde, a escolhida errada a vermelho.
  $$('#djCartao .dj-opcao').forEach((b) => {
    const o = Number(b.dataset.o);
    b.disabled = true;
    if (o === 0) { b.classList.add('certa'); b.querySelector('.dj-sinal').innerHTML = svg('certo'); }
    else if (o === escolha) { b.classList.add('errada'); b.querySelector('.dj-sinal').innerHTML = svg('errado'); }
    else b.classList.add('apagada');
  });
  const aj = $('#djCartao .dj-ajuda');
  if (aj) aj.disabled = true;
  $('#djCartao').classList.add(certa ? 'acertou' : 'errou');
  actualizarMarcador(certa, pontos);
  const veredicto = escolha === null ? 'O tempo acabou.' : certa ? escolherUm(CERTO) : escolherUm(ERRADO);
  const letraCerta = LETRAS[J.ordem.indexOf(0)];
  const letraSua = escolha === null ? null : LETRAS[J.ordem.indexOf(escolha)];
  anunciar(`${veredicto} ${certa ? `Mais ${pontos} pontos.` : `A resposta certa é a ${letraCerta}: ${q.o[0]}.`}`);
  if (J.global) {
    // No contra-relógio, um erro mostra a resposta certa por um momento; a explicação fica na revisão, no fim.
    if (!certa) {
      const faixa = document.createElement('p');
      faixa.className = 'dj-faixa-certa';
      faixa.innerHTML = `${svg('certo')}<span>A certa é a <strong>${letraCerta}</strong>: ${esc(q.o[0])}</span>`;
      $('#djCartao').append(faixa);
    }
    setTimeout(() => { if (J && J.modo === 'relogio' && J.estado !== 'fim') proxima(); }, certa ? 550 : 1800);
    return;
  }
  const ultima = (J.fila && J.i >= J.fila.length - 1) || (J.vidas !== null && J.vidas <= 0);
  const r = $('#djRetorno');
  r.hidden = false;
  r.dataset.certa = String(certa);
  const sua = escolha === null ? '<p class="dj-sua">O tempo acabou antes de responder.</p>'
    : certa ? '' : `<p class="dj-sua">A sua resposta, a <strong>${letraSua}</strong> («${esc(q.o[escolha])}»), não é a certa.</p>`;
  r.innerHTML = `<p class="dj-veredicto">${svg(certa ? 'certo' : 'errado')}<strong>${esc(veredicto)}</strong>${certa ? `<span class="dj-ganho">+${fmtInt(pontos)}</span>` : ''}</p>
    ${certa ? '' : `<div class="dj-resposta-certa"><span class="dj-rc-rotulo">A resposta certa é a ${letraCerta}</span><p>${esc(q.o[0])}</p></div>`}
    ${sua}
    <div class="dj-porque"><h3>${certa ? 'Porquê' : 'Porque é esta a resposta certa'}</h3><p class="dj-explicacao">${esc(q.e)}</p></div>
    ${!certa && q.c ? `<p class="dj-tema-q">Tema a rever: <strong>${esc(q.c)}</strong></p>` : ''}
    <button type="button" class="primario dj-seguinte" data-accao="seguinte">${ultima ? (J.vidas !== null && J.vidas <= 0 ? 'Sem vidas: ver os resultados' : 'Ver os resultados') : 'Seguinte'}</button>`;
  $('.dj-seguinte', r).focus({ preventScroll: true });
  r.scrollIntoView({ block: 'nearest', behavior: menosMovimento() ? 'auto' : 'smooth' });
}

function actualizarMarcador(certa, pontos) {
  const p = $('#djPontos');
  const antes = Number(p.dataset.v || 0);
  p.dataset.v = String(J.pontos);
  animarNumero(p, antes, J.pontos, 500);
  const sq = $('#djSeq');
  sq.hidden = J.seq < 2;
  $('span', sq).textContent = `${J.seq} seguidas${multiplicador(J.seq) > 1 ? `, pontos ×${fmtNum(multiplicador(J.seq), 1)}` : ''}`;
  if (certa && [3, 5, 10].includes(J.seq)) mensagem(`${J.seq} seguidas: pontos ×${fmtNum(multiplicador(J.seq), 1)}`);
  if (J.vidas !== null) {
    const v = $('#djVidas');
    $$('svg', v).forEach((s, i) => s.classList.toggle('perdida', i >= J.vidas));
    v.setAttribute('aria-label', `${J.vidas} ${J.vidas === 1 ? 'vida' : 'vidas'}`);
  }
}

function mensagem(texto) {
  const m = $('#djMensagem');
  m.textContent = texto;
  m.classList.remove('ver');
  void m.offsetWidth;
  m.classList.add('ver');
}

function animarNumero(el, de, para, ms = 900) {
  if (menosMovimento()) { el.textContent = fmtInt(para); return; }
  const t0 = performance.now();
  const passo = (t) => {
    const k = Math.min(1, (t - t0) / ms);
    el.textContent = fmtInt(de + (para - de) * (1 - (1 - k) ** 3));
    if (k < 1) requestAnimationFrame(passo);
  };
  requestAnimationFrame(passo);
}

function anunciar(t) {
  const a = $('#desAnuncio');
  if (!a) return;
  a.textContent = '';
  setTimeout(() => { a.textContent = t; }, 30);
}

function usarAjuda() {
  if (!J || !J.aceitar || !J.ajudas || J.ajudaUsada) return;
  J.ajudas -= 1;
  J.ajudaUsada = true;
  const erradas = baralhar([1, 2, 3]).slice(0, 2);
  $$('#djCartao .dj-opcao').forEach((b) => { if (erradas.includes(Number(b.dataset.o))) { b.disabled = true; b.classList.add('eliminada'); } });
  const aj = $('#djCartao .dj-ajuda');
  if (aj) { aj.disabled = true; $('span', aj).textContent = `(${J.ajudas})`; }
  anunciar('Duas respostas erradas foram eliminadas. Esta pergunta vale metade dos pontos.');
}

// ------------------------------------------------------------------ fim do jogo
function terminar() {
  if (!J || J.estado === 'fim') return;
  J.estado = 'fim';
  pararRelogio();
  const n = J.fila ? J.fila.length : J.respostas.length;
  const taxa = n ? J.certas / n : 0;
  const est = estrelasDe(taxa);
  const antes = { titulo: titulo(E.pontos).nome, abertos: NIVEIS.filter(nivelAberto).map((x) => x.id), conquistas: new Set(Object.keys(E.conquistas)) };
  // Progresso guardado.
  E.pontos += J.pontos;
  E.jogos += 1;
  E.certas += J.certas;
  E.respondidas += J.respostas.length;
  E.melhorSeq = Math.max(E.melhorSeq, J.melhorSeq);
  J.respostas.forEach((r) => {
    const t = (E.temas[r.q.tema] = E.temas[r.q.tema] || { r: 0, c: 0 });
    t.r += 1;
    if (r.certa) t.c += 1;
  });
  E.vistas = [...J.respostas.filter((r) => !r.q.calc).map((r) => r.q.id), ...E.vistas.filter((id) => !J.usadas.has(id))].slice(0, 200);
  E.calcCertas = (E.calcCertas || 0) + (J.calcCertas || 0);
  const antesPc = J.percurso ? NIVEIS_PC.map((_, i) => nivelAbertoPc(J.percurso, i)) : null;
  let notaDia = '';
  if (J.modo === 'percurso') {
    const r = E.niveis[J.nivel.id] || { melhor: 0, taxa: 0, estrelas: 0, jogos: 0 };
    E.niveis[J.nivel.id] = { melhor: Math.max(r.melhor, J.pontos), taxa: Math.max(r.taxa, taxa), estrelas: Math.max(r.estrelas || 0, est), jogos: (r.jogos || 0) + 1 };
  } else if (J.modo === 'metodo' || J.modo === 'treino') {
    E.percursos = E.percursos || {};
    const reg = (E.percursos[J.percurso] = E.percursos[J.percurso] || { niveis: {}, treino: null });
    reg.niveis = reg.niveis || {};
    if (J.modo === 'metodo') {
      const r = reg.niveis[J.nivelPc.id] || { melhor: 0, taxa: 0, estrelas: 0, jogos: 0 };
      reg.niveis[J.nivelPc.id] = { melhor: Math.max(r.melhor, J.pontos), taxa: Math.max(r.taxa, taxa), estrelas: Math.max(r.estrelas || 0, est), jogos: (r.jogos || 0) + 1 };
    } else {
      const r = reg.treino || { melhor: 0, taxa: 0, jogos: 0 };
      reg.treino = { melhor: Math.max(r.melhor, J.pontos), taxa: Math.max(r.taxa, taxa), jogos: (r.jogos || 0) + 1 };
    }
  } else if (J.modo === 'relogio' || J.modo === 'sobrevivencia') {
    const r = E.modos[J.modo] || { melhor: 0, certas: 0 };
    E.modos[J.modo] = { melhor: Math.max(r.melhor, J.pontos), certas: Math.max(r.certas, J.certas) };
  } else if (J.modo === 'dia') {
    const hoje = hojeTexto();
    if (E.dia.ultimo === hoje) notaDia = 'Já tinha feito o desafio de hoje: este resultado não muda a sequência de dias.';
    else {
      E.dia.sequencia = E.dia.ultimo === ontemTexto() ? E.dia.sequencia + 1 : 1;
      E.dia.ultimo = hoje;
      E.dia.melhorSequencia = Math.max(E.dia.melhorSequencia || 0, E.dia.sequencia);
      E.dia.hoje = { data: hoje, pontos: J.pontos, certas: J.certas, n };
    }
  }
  E.historico = [{ data: new Date().toISOString(), modo: J.modo, nivel: J.nivel ? J.nivel.id : J.nivelPc ? J.nivelPc.id : null, tema: J.tema || null, percurso: J.percurso || null, pontos: J.pontos, certas: J.certas, n }, ...E.historico].slice(0, 12);
  verificarConquistas(taxa, n);
  E.semTempo = !!E.semTempo;
  guardar();
  const depois = { titulo: titulo(E.pontos).nome, abertos: NIVEIS.filter(nivelAberto).map((x) => x.id) };
  const novasConq = CONQUISTAS.filter((c) => E.conquistas[c.id] && !antes.conquistas.has(c.id));
  const novosNiveis = depois.abertos.filter((id) => !antes.abertos.includes(id)).map((id) => NIVEIS.find((x) => x.id === id));
  if (antesPc) NIVEIS_PC.forEach((nv, i) => { if (!antesPc[i] && nivelAbertoPc(J.percurso, i)) novosNiveis.push({ ...nv, doPercurso: true }); });
  renderFim({ n, taxa, est, novasConq, novosNiveis, novoTitulo: depois.titulo !== antes.titulo ? depois.titulo : null, notaDia });
}

function verificarConquistas(taxa, n) {
  const ganhar = (id) => { if (!E.conquistas[id]) E.conquistas[id] = new Date().toISOString(); };
  const certasTema = (...ids) => ids.reduce((a, id) => a + ((E.temas[id] || {}).c || 0), 0);
  ganhar('primeiro');
  if (J.melhorSeq >= 5) ganhar('seq5');
  if (J.melhorSeq >= 10) ganhar('seq10');
  if (n >= 20 && J.certas === n) ganhar('perfeito');
  if (J.rapidas >= 10) ganhar('rapido');
  if (certasTema('historia') >= 20) ganhar('historiador');
  if (certasTema('angola') >= 20) ganhar('angola');
  if (certasTema('regressao', 'econometria') >= 25) ganhar('econometrista');
  if ((E.niveis.avancado || {}).estrelas >= 3) ganhar('avancado3');
  if (nivelAberto(NIVEIS[4])) ganhar('mestre');
  if (J.modo === 'percurso' && J.nivel.id === 'mestre' && taxa >= 0.8) ganhar('lenda');
  if ((E.dia.sequencia || 0) >= 7 && E.dia.ultimo === hojeTexto()) ganhar('sete');
  if (J.modo === 'sobrevivencia' && J.certas >= 25) ganhar('sobrevivente');
  if (J.modo === 'relogio' && J.certas >= 15) ganhar('relogio');
  if (Object.keys(TEMAS).every((t) => (E.temas[t] || {}).r > 0)) ganhar('explorador');
  if (E.pontos >= 10000) ganhar('dezmil');
  if ((E.calcCertas || 0) >= 25) ganhar('calculo');
  if (PERCURSOS.filter((pc) => nivelAbertoPc(pc.id, 2)).length >= 5) ganhar('polivalente');
  if (J.modo === 'metodo' && J.nivelPc.id === 'mestre' && taxa >= 0.8) ganhar('dominio');
}

function renderFim({ n, taxa, est, novasConq, novosNiveis, novoTitulo, notaDia }) {
  $('#desJogo').hidden = true;
  const F = $('#desFim');
  F.hidden = false;
  const frase = est === 3 ? 'Excelente!' : est === 2 ? 'Muito bem!' : est === 1 ? 'Bom trabalho.' : 'Continue a praticar.';
  const proximo = J.modo === 'percurso' ? NIVEIS[NIVEIS.indexOf(J.nivel) + 1] : null;
  const proxAberto = proximo && nivelAberto(proximo);
  const iPc = J.modo === 'metodo' ? NIVEIS_PC.indexOf(J.nivelPc) : -1;
  const proxPc = iPc >= 0 ? NIVEIS_PC[iPc + 1] : null;
  const proxPcNovo = proxPc && novosNiveis.some((x) => x.doPercurso && x.id === proxPc.id);
  const tempoMedio = J.respostas.length ? J.respostas.reduce((a, r) => a + r.segundos, 0) / J.respostas.length : 0;
  const novidades = [
    ...novosNiveis.map((nv) => `<li class="df-novo">${svg('estrela')}<span><strong>Nível ${esc(nv.nome)} aberto${nv.doPercurso ? ` em ${esc(PC[J.percurso].nome)}` : ''}.</strong> ${esc(nv.texto)}</span></li>`),
    ...(novoTitulo ? [`<li class="df-novo">${svg('medalha')}<span><strong>Novo título: ${esc(novoTitulo)}.</strong> Juntou ${fmtInt(E.pontos)} pontos nos Desafios.</span></li>`] : []),
    ...novasConq.map((c) => `<li class="df-novo">${svg('medalha')}<span><strong>Conquista: ${esc(c.nome)}.</strong> ${esc(c.texto)}</span></li>`),
  ];
  const temas = temasARever(J.respostas);
  const revisao = J.respostas.map((r, k) => {
    const met = r.q.m || (TEMAS[r.q.tema] || {}).metodo;
    const escolhida = r.escolha === null ? 'Sem resposta: o tempo acabou.' : r.q.o[r.escolha];
    return `<li class="df-item" data-certa="${r.certa}">
      <details${r.certa ? '' : ' open'}>
        <summary><span class="df-sinal">${svg(r.certa ? 'certo' : 'errado')}</span><span class="df-q"><span class="df-n">${k + 1}.</span> ${esc(r.q.p)}${r.q.c ? `<span class="df-conceito">${esc(r.q.c)}</span>` : ''}</span>${r.certa ? `<span class="df-pts">+${fmtInt(r.pontos)}</span>` : ''}</summary>
        <div class="df-corpo">
          ${r.certa ? '' : `<p class="df-sua">A sua resposta: ${esc(escolhida)}</p>`}
          <p class="df-boa">Resposta certa: <strong>${esc(r.q.o[0])}</strong></p>
          <p class="df-exp">${esc(r.q.e)}</p>
          ${met ? `<button type="button" class="ligacao" data-accao="metodo" data-metodo="${esc(met)}">Experimentar no Beta</button>` : ''}
        </div>
      </details></li>`;
  }).join('');
  F.innerHTML = `
    <div class="df-cartao" data-estrelas="${est}">
      <p class="df-modo">${esc(J.titulo)}</p>
      <div class="df-estrelas">${estrelas(est)}</div>
      <h2 id="tDesFim">${esc(frase)}</h2>
      <p class="df-pontos"><span id="dfPontos">${fmtInt(J.pontos)}</span> pontos</p>
      <p class="df-resumo">Acertou ${fmtInt(J.certas)} de ${fmtInt(n)} perguntas${J.modo === 'relogio' ? ' em dois minutos' : ''}.</p>
      <dl class="df-stats">
        <div class="df-anel" style="--p: ${taxa}"><dt>Respostas certas</dt><dd>${fmtInt(Math.round(taxa * 100))}%</dd></div>
        <div><dt>Melhor sequência</dt><dd>${fmtInt(J.melhorSeq)}</dd></div>
        <div><dt>Tempo médio</dt><dd>${fmtNum(tempoMedio, 1)} s</dd></div>
        <div><dt>Pontos totais</dt><dd>${fmtInt(E.pontos)}</dd></div>
      </dl>
      ${notaDia ? `<p class="df-nota">${esc(notaDia)}</p>` : ''}
      <div class="df-accoes">
        ${proxAberto && proximo.id !== J.nivel.id && novosNiveis.includes(proximo) ? `<button type="button" class="primario" data-jogar="percurso" data-nivel="${proximo.id}">Jogar o nível ${esc(proximo.nome)}</button>` : ''}
        ${proxPcNovo ? `<button type="button" class="primario" data-jogar="metodo" data-percurso="${J.percurso}" data-nivel="${proxPc.id}">Jogar o nível ${esc(proxPc.nome)}</button>` : ''}
        <button type="button" class="${(proxAberto && novosNiveis.includes(proximo)) || proxPcNovo ? 'secundario' : 'primario'}" data-accao="repetir">Jogar de novo</button>
        ${J.percurso ? `<button type="button" class="secundario" data-accao="percurso" data-percurso="${J.percurso}">Voltar ao percurso</button>` : ''}
        <button type="button" class="secundario" data-accao="lobby">Voltar aos desafios</button>
      </div>
      ${novidades.length ? `<ul class="df-novidades">${novidades.join('')}</ul>` : ''}
    </div>
    ${renderTemas(temas, J.respostas.length)}
    <section class="df-revisao" aria-labelledby="tRevisao">
      <h3 id="tRevisao">Revisão das respostas</h3>
      <p class="df-rev-sub">Cada pergunta traz a explicação. As erradas ficam abertas.</p>
      <ol class="df-lista">${revisao}</ol>
    </section>`;
  $('#tDesFim').setAttribute('tabindex', '-1');
  $('#tDesFim').focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: 'auto' });
  J.repetir = { modo: J.modo, opcoes: { nivel: J.nivel ? J.nivel.id : J.nivelPc ? J.nivelPc.id : undefined, tema: J.tema, percurso: J.percurso } };
}

// Temas a rever: os conceitos das perguntas erradas, com quantos erros e quantas perguntas de cada um saíram no jogo.
function temasARever(respostas) {
  const mapa = new Map();
  for (const r of respostas) {
    const c = r.q.c || (PC[r.q.pc] || {}).nome || (TEMAS[r.q.tema] || {}).curto || 'Outros temas';
    const t = mapa.get(c) || { conceito: c, pc: r.q.pc, manual: r.q.mn || MANUAL_PC[r.q.pc] || null, erros: 0, total: 0 };
    t.total += 1;
    if (!r.certa) t.erros += 1;
    mapa.set(c, t);
  }
  return [...mapa.values()].filter((t) => t.erros > 0).sort((a, b) => b.erros - a.erros || b.erros / b.total - a.erros / a.total);
}

function renderTemas(temas, n) {
  if (!n) return '';
  if (!temas.length) {
    return `<section class="df-temas df-temas-vazio" aria-labelledby="tTemas"><h3 id="tTemas">Temas a rever</h3>
      <p class="df-temas-sub">Acertou todas as perguntas: não há temas a rever neste jogo. Experimente um nível mais técnico.</p></section>`;
  }
  const principais = temas.slice(0, 3).map((t) => t.conceito);
  const lista = temas.slice(0, 6);
  const itens = lista.map((t) => `<li class="df-tema">
      <div class="df-tema-txt"><strong>${esc(t.conceito)}</strong><span>${t.erros} ${t.erros === 1 ? 'erro' : 'erros'} em ${t.total} ${t.total === 1 ? 'pergunta' : 'perguntas'}${PC[t.pc] ? ` · ${esc(PC[t.pc].nome)}` : ''}</span></div>
      ${t.manual ? `<a class="ligacao" href="assets/manuais/${esc(t.manual)}.pdf" target="_blank" rel="noopener">Manual de apoio (PDF)</a>` : ''}
    </li>`).join('');
  // As acções de treino e de abrir o método aparecem uma vez por percurso.
  const pcs = [...new Set(lista.map((t) => t.pc))].filter((id) => PC[id]).slice(0, 3);
  const accoes = pcs.map((id) => `<div class="df-temas-pc"><span>${esc(PC[id].nome)}</span>
      <button type="button" class="mini" data-jogar="treino" data-percurso="${esc(id)}">Treinar este percurso</button>
      ${PC[id].metodo ? `<button type="button" class="mini" data-accao="metodo" data-metodo="${esc(PC[id].metodo)}">Abrir o método no Beta</button>` : ''}</div>`).join('');
  return `<section class="df-temas" aria-labelledby="tTemas">
    <h3 id="tTemas">Temas a rever</h3>
    <p class="df-temas-sub">A partir das perguntas que errou, reveja sobretudo ${esc(listaPt(principais))}.</p>
    <ul class="df-temas-lista">${itens}</ul>
    ${accoes ? `<div class="df-temas-accoes">${accoes}</div>` : ''}
  </section>`;
}

const listaPt = (xs) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} e ${xs[xs.length - 1]}`);

function sairDoJogo() {
  pararRelogio();
  J = null;
  $('#desJogo').hidden = true;
  $('#desJogo').innerHTML = '';
  $('#desFim').hidden = true;
  $('#desFim').innerHTML = '';
  $('#desLobby').hidden = false;
  renderLobby();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

export const emJogo = () => !!(J && J.estado !== 'fim');
// Só de leitura: as perguntas geradas a partir dos dados, para as verificações automáticas.
export const perguntasGeradas = () => geradas.map((q) => ({ id: q.id, nivel: q.nivel, p: q.p, certa: q.o[0], o: [...q.o], e: q.e }));
// Só para as verificações automáticas: a fila de um nível de um percurso, sem começar o jogo.
// Para os testes: algumas perguntas de cada cálculo com os dados de Angola, com o identificador do gerador.
export async function calculosAngolaDeTeste(k = 6) {
  await carregarBanco();
  await gerarDados().catch(() => []);
  if (!dadosAngola) return [];
  const rnd = gerador(semente('teste-angola'));
  return CALC_ANGOLA.flatMap((g) => Array.from({ length: k }, () => gerarCalculo(g, rnd)).filter(Boolean)
    .map((q) => ({ gid: g.id, nivel: g.nivel, p: q.p, o: [...q.o], e: q.e, fonte: q.fonte })));
}

export async function filaDeTeste(pc, nivel) {
  await carregarBanco();
  await gerarDados().catch(() => []);
  const nv = NIVEIS_PC.find((x) => x.id === nivel);
  return nv && PC[pc] ? filaPercurso(pc, nv).map((q) => ({ id: q.id, nivel: q.nivel, calc: !!q.calc, pc: q.pc, p: q.p, o: [...q.o] })) : [];
}

// ------------------------------------------------------------------ cartão do Início
export function renderCartaoDia(el) {
  if (!el || !E) return;
  const hoje = feitoHoje() ? E.dia.hoje : null;
  const seq = sequenciaDia();
  el.dataset.feito = hoje ? 'sim' : 'nao';
  el.innerHTML = `<div class="idd-fundo" aria-hidden="true"></div>
    <p class="idd-rotulo">${svg('calendario')} Desafio do dia</p>
    <h2 id="tDesafioDia">${hoje ? 'Feito hoje. Volte amanhã.' : 'Teste o que sabe em 20 perguntas.'}</h2>
    <p class="idd-texto">${hoje ? `Acertou ${fmtInt(hoje.certas)} de ${fmtInt(hoje.n)} e fez ${fmtInt(hoje.pontos)} pontos.`
      : 'Estatística, econometria, história e economia de Angola, do fácil ao difícil, com a explicação de cada resposta.'}</p>
    <p class="idd-seq">${seq ? `<strong>${fmtInt(seq)}</strong> ${seq === 1 ? 'dia seguido' : 'dias seguidos'}` : 'Comece hoje uma sequência de dias.'}${E.pontos ? `<span>${fmtInt(E.pontos)} pontos no total</span>` : ''}</p>
    <button type="button" class="idd-jogar" data-desafio="${hoje ? 'lobby' : 'dia'}">${hoje ? 'Ver os desafios' : 'Jogar agora'}</button>`;
}

function mostrarPercurso(id) {
  if (!PC[id]) return;
  vistaPc = id;
  renderLobby();
  window.scrollTo({ top: 0, behavior: 'auto' });
  const h = $('#tPc');
  if (h) h.focus({ preventScroll: true });
}

// Abre o percurso de um método (a partir da Análise). Com um jogo a decorrer, só se volta ao jogo.
export function abrirPercurso(id) {
  if (!PC[id]) return;
  const aJogar = J && J.estado !== 'fim';
  if (!aJogar && J) {
    J = null;
    $('#desJogo').hidden = true; $('#desJogo').innerHTML = '';
    $('#desFim').hidden = true; $('#desFim').innerHTML = '';
    $('#desLobby').hidden = false;
  }
  if (!aJogar) vistaPc = id;
  api.mostrarArea('desafios');
  if (!aJogar) mostrarPercurso(id);
}

export function jogarDoInicio(qual) {
  api.mostrarArea('desafios');
  if (qual === 'dia') comecar('dia');
}

// ------------------------------------------------------------------ arranque
export function mostrouDesafios() {
  if (J && J.estado !== 'fim') { retomar(); return; }
  if (!$('#desFim').hidden) return;
  renderLobby();
  carregarBanco().then(() => { if (!J) renderLobby(); }).catch(() => aviso('Não foi possível ler as perguntas. Verifique a ligação e volte a abrir os Desafios.'));
  gerarDados().then(() => { if (!J && !$('#desLobby').hidden) renderLobby(); }).catch(() => {});
}

// Chamado quando o catálogo fica disponível: gera as perguntas com os dados e actualiza o lobby, se estiver à vista.
export function catalogoDisponivel() {
  gerarDados().then(() => { if (!J && !$('#pDesafios').hidden && !$('#desLobby').hidden) renderLobby(); }).catch(() => {});
}

export function iniciarDesafios(a) {
  api = a;
  E = ler();
  actualizarPonto();
  const raiz = $('#pDesafios');
  raiz.addEventListener('click', (e) => {
    const j = e.target.closest('[data-jogar]');
    if (j && !j.disabled) { comecar(j.dataset.jogar, { nivel: j.dataset.nivel, tema: j.dataset.tema, percurso: j.dataset.percurso }); return; }
    const abrir = e.target.closest('[data-percurso-abrir]');
    if (abrir) { mostrarPercurso(abrir.dataset.percursoAbrir); return; }
    const opc = e.target.closest('.dj-opcao');
    if (opc && !opc.disabled) { responder(Number(opc.dataset.o)); return; }
    const b = e.target.closest('[data-accao]');
    if (!b) return;
    const accao = b.dataset.accao;
    if (accao === '5050') usarAjuda();
    else if (accao === 'seguinte') proxima();
    else if (accao === 'sair') {
      if (b.dataset.confirmar) { sairDoJogo(); return; }
      b.dataset.confirmar = '1';
      b.textContent = 'Sair sem guardar?';
      setTimeout(() => { if (b.isConnected) { delete b.dataset.confirmar; b.textContent = 'Desistir'; } }, 3500);
    } else if (accao === 'repetir' && J && J.repetir) { const r = J.repetir; J = null; comecar(r.modo, r.opcoes); }
    else if (accao === 'lobby') { vistaPc = null; sairDoJogo(); }
    else if (accao === 'percurso') { vistaPc = b.dataset.percurso; sairDoJogo(); const h = $('#tPc'); if (h) h.focus({ preventScroll: true }); }
    else if (accao === 'percursos') {
      const de = vistaPc;
      vistaPc = null;
      renderLobby();
      const cartao = de && $(`[data-percurso-abrir="${CSS.escape(de)}"]`);
      if (cartao) { cartao.focus({ preventScroll: true }); cartao.scrollIntoView({ block: 'center' }); } else window.scrollTo({ top: 0 });
    }
    else if (accao === 'metodo') api.irPara(b.dataset.metodo);
  });
  raiz.addEventListener('change', (e) => {
    if (e.target.id === 'desSemTempo') { E.semTempo = e.target.checked; guardar(); renderLobby(); $('#desSemTempo').focus(); }
  });
  document.addEventListener('keydown', (e) => {
    if (!J || raiz.hidden || $('#desJogo').hidden || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.closest('input, textarea, select')) return;
    const k = e.key.toLowerCase();
    const idx = ['1', '2', '3', '4'].indexOf(k) >= 0 ? ['1', '2', '3', '4'].indexOf(k) : ['a', 'b', 'c', 'd'].indexOf(k);
    if (J.aceitar && idx >= 0) {
      const b = $$('#djCartao .dj-opcao')[idx];
      if (b && !b.disabled) { e.preventDefault(); responder(Number(b.dataset.o)); }
    }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pausar(); else if (!raiz.hidden) retomar(); });
  window.addEventListener('beta:area', (e) => { if (e.detail !== 'desafios') pausar(); });
  window.addEventListener('beta:conta', (e) => mudarConta(e.detail && e.detail.id));
}
