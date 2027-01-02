// Beta, da Data Kapital: interface, motor, leituras dos resultados, estudos sobre o tema, relatório e assistente.
import { CONFIG } from './config.js';
import { esc, fmtNum, fmtP, fmtInt, fmtCel, casasPara, hora, arred } from './formato.js';
import { desenhar, figuraHtml, sparkline } from './charts.js';
import { livroExcel, folhaDoGrafico, folhaDosQuadros, folhaResumo, zipFicheiros } from './xlsx.js';
import { lerXlsx, tabelaDaFolha, tabelaParaCsv } from './lerxlsx.js';
import { criarDashboard } from './dashboard.js';
import { IA, detectarIA, perguntarIA, textoParaHtml } from './ai.js';
import { PEDIDOS, FERRAMENTAS } from './copiloto-regras.js';
import { interpretar, planearBases, amostraNosRotulos, responderDuvida, candidato, NOME_METODO, LIMITES, ENTRADA_METODO, EXEMPLOS } from './assistente.js';
import { LUGARES, lugaresDisponiveis, listarGuardados, guardarDados, lerGuardado, apagarGuardado, ordemLugares } from './dados-guardados.js';
import { contasActivas, iniciarContas, esquecerProjectoDoPerfil } from './contas.js';
import { carregarEstudos, escolherEstudos, temasDe, variaveisDoResultado, htmlEstudos, referenciaApa, citacao, TEMAS } from './estudos.js';
import { iniciarInicio, catalogoPronto, mostrouInicio, renderRecentes } from './inicio.js';
import { iniciarDesafios, mostrouDesafios, renderCartaoDia, jogarDoInicio, emJogo, catalogoDisponivel, abrirPercurso, percursoDoMetodo } from './desafios.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const S = {
  catalogo: [], conjunto: null, entrada: null, csv: null, resumo: null, resumoIA: null,
  metodo: 'explorar', sel: {}, amostra: { inicio: '', fim: '' }, resultado: null, mostrado: null, historico: [],
  modo: 'aprender', detalhe: false, conversa: [], controlador: null, aPedir: false,
  motorPronto: false, motorFalhou: false, downloads: undefined, carregados: 0, combinados: 0, convertidos: 0, folhas: 0, partes: {}, marcar: null, estudos: [], filtro: '',
  operacoes: {}, restaurar: null,
  rel: { titulo: '', autor: '', instituicao: '', objectivo: '', figuras: true, detalhe: false, estudos: true, fora: new Set(), aGerar: false, feito: null },
};

const METODOS = {
  explorar: { nome: 'Descritiva', fn: 'descrever', accao: 'Analisar as variáveis', manual: 'descritiva',
    ajuda: 'Medidas de tendência central e de dispersão, forma da distribuição, matriz de correlação e gráficos, com a leitura da qualidade da amostra. É o primeiro passo de qualquer análise: conhecer as unidades, a escala e a evolução das variáveis antes de testar, prever ou estimar.' },
  inferencia: { nome: 'Inferência', fn: 'inferencia', accao: 'Testar', manual: 'inferencia',
    ajuda: 'Testes de hipóteses: dizem se uma diferença ou uma relação observada na amostra é grande demais para ser obra do acaso.' },
  dashboard: { nome: 'Dashboard', fn: null, accao: 'Actualizar', manual: null,
    ajuda: 'Painel interactivo com as variáveis escolhidas: indicadores-chave, evolução, correlações e dispersão, ligados entre si. Mude as variáveis, o período ou a transformação e todos os gráficos se actualizam.' },
  medias_moveis: { nome: 'Médias móveis', fn: 'medias_moveis', accao: 'Prever', manual: 'medias-moveis',
    ajuda: 'Prevê com a média das últimas observações. É o método de previsão mais simples e uma referência para avaliar os outros; adequa-se a séries sem tendência nem sazonalidade.' },
  alisamento: { nome: 'Alisamento exponencial', fn: 'alisamento', accao: 'Prever', manual: 'alisamento-exponencial',
    ajuda: 'Médias ponderadas em que as observações recentes pesam mais. O alisamento simples estima o nível, o método de Holt acrescenta a tendência e o de Holt-Winters a sazonalidade; a escolha automática compara as variantes pelo AICc.' },
  arima: { nome: 'ARIMA', fn: 'arima', accao: 'Estimar e prever', manual: 'arima',
    ajuda: 'Modela uma série com base no seu próprio passado e produz previsões com intervalos de confiança de 95%.' },
  comparar: { nome: 'Comparar métodos', fn: 'comparar_previsoes', accao: 'Comparar', manual: 'comparar-previsoes',
    ajuda: 'Reserva o fim da série como amostra de teste, prevê-o com cada método (ingénuo, deriva, médias móveis, alisamento exponencial, ARIMA e Theta) e ordena-os pelo erro. O melhor método é depois usado para prever o futuro.' },
  mqo: { nome: 'Regressão linear', fn: 'mqo', accao: 'Estimar', manual: 'regressao-linear',
    ajuda: 'Mede a associação entre a variável dependente e cada explicativa, mantendo as restantes constantes. Use as transformações para estimar elasticidades (logaritmos) ou relações entre taxas de crescimento.' },
  binario: { nome: 'Logit e probit', fn: 'binario', accao: 'Estimar', manual: 'logit-probit',
    ajuda: 'Modela a probabilidade de um acontecimento, como uma recessão ou uma inflação acima da meta. A regressão logística é o modelo logit; o probit usa a distribuição normal. Se a variável não for binária, defina o evento com uma condição.' },
  raiz: { nome: 'Raiz unitária', fn: 'raiz_unitaria', accao: 'Testar', manual: 'raiz-unitaria',
    ajuda: 'Verifica se a série é estacionária. Uma série com raiz unitária pede diferenças ou cointegração; sem isso, a regressão pode ser espúria.' },
  var: { nome: 'VAR e Granger', fn: 'var', accao: 'Estimar', manual: 'var-granger',
    ajuda: 'Modela várias séries em conjunto: cada uma depende do passado de todas. Inclui os testes de causalidade de Granger (par a par, em bloco e, com variáveis não estacionárias, de Toda e Yamamoto), as respostas a impulsos e as previsões.' },
  vec: { nome: 'VEC', fn: 'vec', accao: 'Testar e estimar', manual: 'vec-cointegracao',
    ajuda: 'Testa a cointegração entre séries não estacionárias (Johansen) e, se houver uma relação de longo prazo, estima o modelo vectorial de correcção do erro: o equilíbrio, a velocidade de ajustamento e a dinâmica de curto prazo.' },
  arch: { nome: 'ARCH/GARCH', fn: 'arch', accao: 'Estimar', manual: 'arch-garch',
    ajuda: 'Modela a volatilidade: a variância muda no tempo em função dos choques passados. Aplica-se a rendimentos e taxas de variação de preços, câmbios ou índices, de preferência em dados mensais ou de maior frequência.' },
  painel: { nome: 'Dados em painel', fn: 'painel', accao: 'Estimar', manual: 'dados-em-painel',
    ajuda: 'Para várias unidades observadas em vários períodos, como as províncias ao longo dos anos. Compara o MQO agrupado com os modelos de efeitos fixos e de efeitos aleatórios e escolhe entre eles pelos testes F, LM de Breusch e Pagan e de Hausman.' },
  ardl: { nome: 'ARDL e NARDL', fn: 'ardl', accao: 'Testar e estimar', manual: 'ardl-nardl',
    ajuda: 'Testa se há uma relação de longo prazo entre séries estacionárias ou integradas de ordem 1, pelo teste dos limites de Pesaran, Shin e Smith, e estima os efeitos de longo e de curto prazo e a velocidade de ajustamento. A versão não linear (NARDL) separa o efeito das subidas e o das descidas de uma variável.' },
  quebras: { nome: 'Quebras estruturais', fn: 'quebras', accao: 'Procurar quebras', manual: 'quebras-estruturais',
    ajuda: 'Procura mudanças duradouras no nível de uma série ou no efeito das explicativas: o teste de Chow numa data escolhida, o sup-F para uma data desconhecida, a CUSUM e as datas de várias quebras pelo método de Bai e Perron.' },
  ciclo: { nome: 'Ciclo e hiato', fn: 'ciclo', accao: 'Calcular', manual: 'filtro-hp-hiato',
    ajuda: 'Separa a série numa tendência e num ciclo, pelo filtro de Hodrick e Prescott e pelo de Hamilton. Aplicado ao PIB real, dá o produto potencial e o hiato do produto.' },
  acp: { nome: 'Componentes principais', fn: 'acp', accao: 'Analisar', manual: 'componentes-agrupamentos',
    ajuda: 'Resume várias variáveis correlacionadas em poucos índices independentes, as componentes, e mostra que variáveis pesam em cada um. Serve para construir índices compostos e para ver a estrutura de um conjunto de indicadores.' },
  agrupamentos: { nome: 'Agrupamentos', fn: 'agrupamentos', accao: 'Agrupar', manual: 'componentes-agrupamentos',
    ajuda: 'Junta as observações parecidas em grupos pelo algoritmo das k-médias, com as variáveis padronizadas, e escolhe o número de grupos pela silhueta. Por exemplo, uma tipologia das províncias ou dos municípios.' },
  relatorio: { nome: 'Relatório', fn: null, accao: 'Gerar o relatório em Word', manual: null,
    ajuda: 'Junta as análises desta sessão num documento Word com introdução, aspectos metodológicos, estudos comparativos, apresentação e discussão dos resultados à luz desses estudos e bibliografia, com todas as tabelas e figuras em anexo no formato da APA (7.ª edição).' },
};
const SECOES = [
  { id: 'dados', nome: 'Análise de dados', metodos: ['explorar', 'inferencia', 'acp', 'agrupamentos', 'ciclo'] },
  { id: 'dashboard', nome: 'Dashboards', metodos: ['dashboard'] },
  { id: 'previsao', nome: 'Previsão', metodos: ['medias_moveis', 'alisamento', 'arima', 'comparar'] },
  { id: 'modelos', nome: 'Modelos econométricos', metodos: ['mqo', 'painel', 'binario', 'raiz', 'quebras', 'ardl', 'var', 'vec', 'arch'] },
  { id: 'relatorio', nome: 'Relatório', metodos: ['relatorio'] },
];
const SECAO_DE = Object.fromEntries(SECOES.flatMap((x) => x.metodos.map((m) => [m, x.id])));
const TIPO_METODO = { descrever: 'explorar', inferencia: 'inferencia', mqo: 'mqo', raiz: 'raiz', arima: 'arima', var: 'var',
  medias_moveis: 'medias_moveis', alisamento: 'alisamento', comparar: 'comparar', vec: 'vec', arch: 'arch', binario: 'binario',
  painel: 'painel', ardl: 'ardl', quebras: 'quebras', ciclo: 'ciclo', acp: 'acp', agrupamentos: 'agrupamentos' };
const NOME_TIPO = { descrever: 'Estatística descritiva', inferencia: 'Inferência estatística', mqo: 'Regressão linear', raiz: 'Raiz unitária',
  arima: 'Previsão', var: 'Séries temporais multivariadas', medias_moveis: 'Previsão', alisamento: 'Previsão', comparar: 'Previsão',
  vec: 'Cointegração', arch: 'Volatilidade', binario: 'Escolha binária', painel: 'Dados em painel', ardl: 'Cointegração (ARDL)',
  quebras: 'Quebras estruturais', ciclo: 'Ciclo e tendência', acp: 'Componentes principais', agrupamentos: 'Agrupamentos' };
const TRANSF = [
  ['nivel', 'Nível'], ['log', 'Logaritmo (ln)'], ['dlog', 'Crescimento (Δln × 100)'], ['pct', 'Variação (%)'],
  ['homologa', 'Variação homóloga (%)'], ['diff', 'Diferença (Δ)'], ['diff2', 'Segunda diferença (Δ²)'],
  ['lag:1', 'Desfasada (t−1)'], ['lag:2', 'Desfasada (t−2)'], ['quadrado', 'Quadrado (x²)'], ['raiz', 'Raiz quadrada (√x)'],
  ['inverso', 'Inverso (1/x)'], ['padronizar', 'Padronizada (z)'], ['indice', 'Índice (1.ª observação = 100)'],
  ['hp_ciclo', 'Ciclo (filtro HP)'], ['hp_tendencia', 'Tendência (filtro HP)'], ['hiato', 'Hiato face à tendência (HP, %)'], ['mm:3', 'Média móvel de 3 períodos'],
];
// Tratamento de séries: só no formulário «Criar variáveis», porque pedem um período base ou um deflator.
const TRATAMENTOS = [
  ['sa', 'Dessazonalizada (STL)'], ['interp', 'Valores em falta preenchidos (interpolação)'],
  ['indice_base', 'Índice com um ano base (= 100)'], ['real', 'Deflacionada (a preços constantes)'],
];
const DESCR_TRANSF = {
  log: 'Logaritmo de', dlog: 'Crescimento logarítmico (%) de', pct: 'Variação (%) de', homologa: 'Variação homóloga (%) de',
  diff: 'Diferença de', diff2: 'Segunda diferença de', lag: 'Desfasamento de', quadrado: 'Quadrado de', raiz: 'Raiz quadrada de',
  inverso: 'Inverso de', padronizar: 'Padronização de', indice: 'Índice de', hp_ciclo: 'Ciclo (filtro HP) de',
  hp_tendencia: 'Tendência (filtro HP) de', mm: 'Média móvel de',
};
const TESTES = {
  media: { nome: 'Média de uma variável', ajuda: 'Testa se a média é igual a um valor de referência (t de Student) e, sem supor normalidade, se a mediana o é (Wilcoxon).' },
  periodos: { nome: 'Comparar dois períodos', tempo: true,
    ajuda: 'Testa se a média mudou entre dois períodos, antes e a partir de um corte: por exemplo, o crescimento antes e depois de 2015.' },
  duas_variaveis: { nome: 'Comparar duas variáveis', ajuda: 'Compara as médias de duas variáveis, emparelhadas período a período ou como amostras independentes.' },
  anova: { nome: 'Comparar vários grupos ou períodos', grupos: true,
    ajuda: 'ANOVA, ANOVA de Welch e Kruskal-Wallis; no detalhe, o quadro da ANOVA e as comparações múltiplas de Tukey.' },
  correlacao: { nome: 'Correlação', ajuda: 'Testa se a correlação entre variáveis é diferente de zero: Pearson (linear), Spearman e Kendall (monótona).' },
  normalidade: { nome: 'Normalidade', ajuda: 'Shapiro-Wilk, Jarque-Bera, D’Agostino, Lilliefors e Anderson-Darling, com o gráfico de quantis.' },
  quiquadrado: { nome: 'Independência entre categorias', categoricas: true,
    ajuda: 'Qui-quadrado de Pearson sobre a tabela de contingência, com o V de Cramér.' },
};
const NOMES_TEMPO = ['ano', 'year', 'data', 'date', 'periodo', 'trimestre', 'quarter', 'mes', 'month', 't', 'tempo'];
const PERIODOS_ANO = { anual: 1, trimestral: 4, mensal: 12 };

// ------------------------------------------------------------------ motor
const Motor = {
  worker: null, seq: 0, pendentes: new Map(), pronto: null,
  iniciar() {
    if (!this.pronto) {
      this.pronto = this.arrancar();
      this.pronto.catch((e) => {
        if (!S.motorFalhou) { S.motorFalhou = true; estadoMotor('falha', e && e.message); }
      });
    }
    return this.pronto;
  },
  async arrancar() {
    estadoMotor('a-carregar', 'A preparar o motor', 2);
    let codigo = null;
    for (const url of CONFIG.motor) {
      const r = await fetch(url).catch(() => null);
      if (r && r.ok) { codigo = await r.text(); break; }
    }
    if (!codigo) throw new Error('Não foi possível ler o código do motor.');
    return new Promise((resolver, rejeitar) => {
      const w = new Worker('js/engine-worker.js');
      this.worker = w;
      w.onmessage = (ev) => {
        const m = ev.data || {};
        if (m.tipo === 'progresso') estadoMotor('a-carregar', m.texto, m.pct);
        else if (m.tipo === 'aviso') console.warn('[motor]', m.texto);
        else if (m.tipo === 'pronto') { S.motorPronto = true; S.motorFalhou = false; estadoMotor('pronto'); guardarPythonSemLigacao(m.recursos); resolver(m.versao); }
        else if (m.tipo === 'falha') { S.motorFalhou = true; estadoMotor('falha', m.erro); rejeitar(new Error(m.erro)); }
        else if (m.tipo === 'resposta') {
          const p = this.pendentes.get(m.id);
          if (p) { this.pendentes.delete(m.id); p(m.dados); }
        }
      };
      w.onerror = (e) => { S.motorFalhou = true; estadoMotor('falha', e.message || 'erro no worker'); rejeitar(new Error(e.message || 'erro no worker')); };
      w.postMessage({ tipo: 'iniciar', origens: CONFIG.pyodide, codigo });
    });
  },
  async chamar(fn, args) {
    await this.iniciar();
    const id = ++this.seq;
    const dados = await new Promise((res) => { this.pendentes.set(id, res); this.worker.postMessage({ tipo: 'chamar', id, fn, args }); });
    const r = JSON.parse(dados);
    if (!r.ok) throw new Error(r.erro);
    return r.resultado;
  },
  reiniciar() {
    try { this.worker && this.worker.terminate(); } catch { /* já terminado */ }
    for (const p of this.pendentes.values()) p(JSON.stringify({ ok: false, erro: 'O motor foi reiniciado.' }));
    this.pendentes.clear();
    Object.assign(this, { worker: null, pronto: null });
    S.motorPronto = false;
  },
};

// ------------------------------------------------- modo sem ligação (só no site público)
// Na pré-visualização em claude.ai, ou dentro de outra página, não há service worker.
const SW = { activo: false };
function registarModoSemLigacao() {
  if (!('serviceWorker' in navigator)) return;
  const h = location.hostname;
  let dentro = true;
  try { dentro = window.top !== window; } catch { dentro = true; }
  if (dentro || window.claude || /(^|\.)(claude\.ai|claude\.com|claudeusercontent\.com|claude\.site)$/.test(h)) return;
  if (!(location.protocol === 'https:' || h === 'localhost' || h === '127.0.0.1')) return;
  SW.activo = true;
  navigator.serviceWorker.register('sw.js').catch(() => { SW.activo = false; });
  navigator.serviceWorker.addEventListener('message', (e) => {
    const m = e.data || {};
    // Avisa uma vez, quando o Python ficou guardado ou a cópia do site ficou completa.
    if (m.tipo !== 'guardado' || !(m.novos > 0 || (m.casca && m.ficheiros && m.casca >= m.ficheiros))) return;
    let visto = false;
    try { visto = localStorage.getItem('dk-beta-sem-ligacao') === '1'; localStorage.setItem('dk-beta-sem-ligacao', '1'); } catch { visto = false; }
    if (!visto) aviso('O Beta passa a funcionar sem ligação à Internet neste navegador: a aplicação, os dados e o motor ficaram guardados.');
  });
}

async function guardarPythonSemLigacao(urls) {
  if (!SW.activo || !Array.isArray(urls) || !urls.length) return;
  try {
    const reg = await navigator.serviceWorker.ready;
    (reg.active || navigator.serviceWorker.controller)?.postMessage({ tipo: 'guardar', urls });
  } catch { /* sem service worker */ }
}

function estadoMotor(estado, texto, pct) {
  const el = $('#estadoMotor');
  el.dataset.estado = estado;
  const barra = $('#estadoBarra');
  if (estado === 'a-carregar') {
    $('#estadoTexto').textContent = `${texto} · ${Math.round(pct || 0)}%`;
    barra.hidden = false;
    barra.value = pct || 0;
  } else if (estado === 'pronto') {
    $('#estadoTexto').textContent = 'Motor pronto';
    barra.hidden = true;
  } else {
    $('#estadoTexto').textContent = 'O motor não carregou';
    barra.hidden = true;
  }
  // Nas larguras em que só se vê o ponto, o texto aparece ao passar o rato.
  el.title = estado === 'falha' ? (texto || 'O motor não carregou') : $('#estadoTexto').textContent;
  $('#btRepetirMotor').hidden = estado !== 'falha';
  renderFormulario();
}

// ------------------------------------------------------- utilidades da página
function aviso(texto, tipo = 'info') {
  const el = $('#avisos');
  const p = document.createElement('p');
  p.className = `aviso-geral ${tipo}`;
  p.textContent = texto;
  const fechar = document.createElement('button');
  fechar.type = 'button';
  fechar.className = 'fechar';
  fechar.setAttribute('aria-label', 'Fechar aviso');
  fechar.textContent = '×';
  fechar.onclick = () => p.remove();
  p.append(fechar);
  el.prepend(p);
  while (el.children.length > 3) el.lastElementChild.remove();
  if (tipo !== 'erro') setTimeout(() => p.remove(), 9000);
}

function confirmar(botao, texto) {
  if (!botao) return;
  const antes = botao.dataset.rotulo || botao.textContent;
  botao.dataset.rotulo = antes;
  botao.textContent = texto;
  setTimeout(() => { botao.textContent = antes; }, 1600);
}

async function copiar(texto, botao) {
  try {
    await navigator.clipboard.writeText(texto);
    confirmar(botao, 'Copiado');
  } catch {
    confirmar(botao, 'Não foi possível copiar');
  }
}

async function obterDownloads() {
  if (S.downloads !== undefined) return S.downloads;
  const c = window.claude;
  if (!c || typeof c.use !== 'function') { S.downloads = 'navegador'; return S.downloads; }
  try { S.downloads = (await c.use('downloads')) || null; } catch { S.downloads = null; }
  return S.downloads;
}

// nome: ficheiro final; alternativo: nome com extensão aceite pela vista de artefacto (ex.: .txt em vez de .py).
async function descarregar({ nome, alternativo, dados, mime, botao }) {
  const d = await obterDownloads();
  if (d === 'navegador') {
    const url = URL.createObjectURL(dados instanceof Blob ? dados : new Blob([dados], { type: mime }));
    const a = document.createElement('a');
    a.href = url;
    a.download = nome;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    confirmar(botao, 'Descarregado');
    return true;
  }
  if (!d) { aviso('Esta vista não permite descarregar ficheiros. Abra o Beta num navegador para guardar o ficheiro.'); return false; }
  try {
    await d.save({ filename: alternativo || nome, data: dados });
    confirmar(botao, 'Descarregado');
    return true;
  } catch (e) {
    const code = e && e.code;
    if (code === 'declined') return false;
    if (code === 'rate_limited') aviso('Já há um pedido de descarga aberto. Aguarde um momento.');
    else if (code === 'extension_not_enabled' || code === 'rejected_extension') aviso('Esta vista não permite guardar ficheiros deste formato. Abra o Beta num navegador para o descarregar.', 'erro');
    else if (code === 'host_unavailable') aviso('Esta aplicação não consegue guardar ficheiros. Abra o Beta num navegador ou num computador.', 'erro');
    else aviso('Não foi possível descarregar o ficheiro nesta vista.', 'erro');
    return false;
  }
}

function nomeFicheiro(base, ext) {
  const limpo = String(base || 'Beta').normalize('NFC').replace(/[^\p{L}\p{N} ._-]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 90);
  return `${limpo || 'Beta'}.${ext}`;
}

async function exportarExcelResultado(r, botao) {
  try {
    const folhas = [];
    (r.graficos || []).forEach((g, i) => {
      const f = folhaDoGrafico(g, `Gráfico ${i + 1}`);
      if (f) folhas.push({ ...f, titulo: g.titulo });
    });
    const resumo = folhaResumo({ titulo: r.titulo, especificacao: linhaEspec(r), fonte: (r.graficos[0] || {}).fonte || (S.resumo && S.resumo.fonte),
      conjunto: S.entrada && S.entrada.titulo, sintese: r.leitura && r.leitura.sintese, graficos: folhas.map((f) => ({ nome: f.nome, titulo: f.titulo })) });
    const blob = livroExcel([resumo, ...folhas, folhaDosQuadros(r.quadros || [])], { titulo: r.titulo });
    await descarregar({ nome: nomeFicheiro(`Beta - ${r.titulo}`, 'xlsx'), dados: blob, mime: blob.type, botao });
  } catch (e) {
    aviso(`Não foi possível criar o ficheiro Excel: ${e.message}`, 'erro');
  }
}

async function descarregarManual(slug, botao) {
  const m = Object.values(METODOS).find((x) => x.manual === slug);
  try {
    const r = await fetch(`assets/manuais/${slug}.pdf`);
    if (!r.ok) throw new Error(String(r.status));
    const dados = await r.blob();
    await descarregar({ nome: `Manual Beta - ${m ? m.nome.replace('/', ' e ') : slug}.pdf`, dados, mime: 'application/pdf', botao });
  } catch {
    aviso('Não foi possível obter o manual. Verifique a ligação e tente de novo.', 'erro');
  }
}

function numSemGrupo(v, f) {
  if (v === null || v === undefined) return '';
  if (typeof v !== 'number') return String(v);
  if (f === 'p') return v < 0.001 ? '< 0,001' : v.toFixed(3).replace('.', ',');
  if (f === 'int' || (f === 'txt' && Number.isInteger(v))) return String(Math.round(v));
  const d = casasPara(v);
  if (d === null) return v.toExponential(3).replace('.', ',');
  return v.toFixed(d).replace('.', ',');
}

const fmtValor = (v) => (typeof v === 'number' ? (Number.isInteger(v) ? fmtInt(v) : fmtNum(v)) : String(v ?? '—'));

function rotuloVariavel(nome) {
  const col = S.resumo && S.resumo.colunas.find((c) => c.nome === nome);
  const cat = S.entrada && S.entrada.variaveis && S.entrada.variaveis[nome];
  if (cat) return cat;
  if (col && col.origem) {
    const o = col.origem;
    if (o.tipo === 'tendencia') return 'Tendência linear (1, 2, 3, …)';
    if (o.tipo === 'dummy') {
      if (o.inicio === o.fim && S.resumo && !S.resumo.tempo) return `Variável binária: 1 em ${o.inicio}, 0 nas outras observações`;
      return o.inicio === o.fim ? `Variável binária: 1 em ${o.inicio}, 0 nos outros períodos` : `Variável binária: 1 de ${o.inicio} a ${o.fim}, 0 nos outros períodos`;
    }
    if (o.tipo === 'sazonal') return 'Variável binária sazonal';
    const base = (S.entrada && S.entrada.variaveis && S.entrada.variaveis[o.de]) || o.de;
    const { nome: bn, unidade: bu } = partirRotulo(base);
    const un = bu ? ` (${bu})` : '';
    if (o.tipo === 'sa') return `«${bn || o.de}», dessazonalizada${un}`;
    if (o.tipo === 'interp') return `«${bn || o.de}», com valores em falta preenchidos${un}`;
    if (o.tipo === 'indice_base') return `Índice de «${bn || o.de}» (${o.base} = 100)`;
    if (o.tipo === 'real') return `«${bn || o.de}», a preços ${o.base ? `de ${o.base}` : 'constantes'}${un}`;
    if (o.tipo === 'hiato') return `Hiato de «${bn || o.de}» face à tendência (%)`;
    const extra = o.tipo === 'lag' ? ` (${o.lag} período${o.lag > 1 ? 's' : ''})` : o.tipo === 'mm' ? ` (${o.lag} períodos)` : '';
    // A unidade só se mantém nas transformações que não a mudam (desfasamentos, médias móveis, diferenças, filtro HP).
    const mesma = ['lag', 'mm', 'diff', 'diff2', 'hp_tendencia', 'hp_ciclo'].includes(o.tipo) && bu ? ` (${bu})` : '';
    return `${DESCR_TRANSF[o.tipo] || ''} «${bn || o.de}»${extra}${mesma}`.trim();
  }
  return '';
}

function variaveisTexto(maximo = 25) {
  return S.resumo ? S.resumo.colunas.filter((c) => c.tipo === 'texto' && !c.identificador && c.categorias >= 2 && c.categorias <= maximo) : [];
}

// Métodos que pedem uma série ordenada no tempo; ficam indisponíveis num corte transversal ou num painel.
const SO_TEMPO = new Set(['raiz', 'arima', 'var', 'medias_moveis', 'alisamento', 'comparar', 'vec', 'arch', 'ardl', 'quebras', 'ciclo']);
const semPainel = () => !!(S.resumo && S.resumo.estrutura !== 'painel');
const semTempo = () => !!(S.resumo && !S.resumo.local && !S.resumo.tempo);

function estruturaTexto() {
  const r = S.resumo, u = (S.entrada && S.entrada.unidade) || {};
  if (!r) return '';
  if (r.estrutura === 'painel' && r.painel) return `um painel de ${fmtInt(r.painel.unidades)} ${u.entidades || 'unidades'} entre ${r.painel.inicio} e ${r.painel.fim}`;
  if (r.estrutura === 'seccional') return `um corte transversal de ${fmtInt(r.linhas)} ${u.plural || 'observações'}`;
  return 'um conjunto sem coluna de tempo';
}

// ---------------------------------------------------------------- dados
// Operações que mudam os dados de um conjunto (variáveis criadas, transformações, fonte): ficam registadas e repetem-se
// sempre que o conjunto volta a ser carregado, ao regressar a ele ou ao abrir um projecto, para que nada se perca.
async function alterar(fn, args) {
  const id = S.conjunto;
  const r = await Motor.chamar(fn, { nome: id, ...args });
  const ops = S.operacoes[id] || (S.operacoes[id] = []);
  const op = { fn, args };
  const chave = JSON.stringify(op);
  const cria = r && (r.criada ? [r.criada] : Array.isArray(r.criadas) ? r.criadas : null);
  if (!ops.some((o) => JSON.stringify({ fn: o.fn, args: o.args }) === chave)) ops.push(cria && cria.length ? { ...op, cria } : op);
  // Uma variável criada de novo deixa de estar entre as retiradas da folha.
  if (cria && cria.length) {
    for (const o of ops) if (o.fn === 'retirar_variaveis') o.args.variaveis = (o.args.variaveis || []).filter((v) => !cria.includes(v));
    S.operacoes[id] = ops.filter((o) => o.fn !== 'retirar_variaveis' || o.args.variaveis.length);
  }
  return r;
}

async function carregarCatalogo() {
  const r = await fetch('data/catalogo.json');
  S.catalogo = await r.json();
}

// ---------------------------------------------------------------- catálogo de dados
// Só as classes principais e, por baixo, a lista dos conjuntos. A pesquisa procura no nome do conjunto, na fonte e no
// nome de cada variável, e mostra as variáveis encontradas, que se abrem já marcadas para a análise.
const MEUS_DADOS = 'Os meus dados';
const CAT = { classe: 'todas', consulta: '', abertos: new Set(), fechados: new Set(), todas: new Set(), pergunta: null };
const GRUPO_FOLHAS = 'Folhas de trabalho';
const CLASSE_CASOS = 'Casos prontos';
// Perguntas da economia angolana prontas a correr com os dados do Beta: cada caso escolhe o conjunto, junta dados de outro
// conjunto quando é preciso, cria as variáveis e corre o método, com uma introdução à pergunta por cima do resultado.
const CASOS = [
  { id: 'cambio-precos', titulo: 'A passagem do câmbio para os preços', metodo: 'ardl', conjunto: 'angola-painel-monetario-mensal',
    pergunta: 'Quanto de uma depreciação do kwanza passa para os preços no consumidor, e a que ritmo?',
    texto: 'Com os dados mensais do INE e do BNA desde 2014, o modelo ARDL testa se o índice de preços e o câmbio partilham uma relação de longo prazo e mede a elasticidade dos preços ao câmbio. Depois, marque o câmbio em «Separar subidas e descidas» para comparar o efeito das depreciações com o das apreciações.',
    sel: { y: 'ipc', xs: ['cambio_kz_usd'], assimetricas: [], caso: '5', criterio: 'aic', max_lags: '', transf: { ipc: 'log', cambio_kz_usd: 'log' } } },
  { id: 'phillips', titulo: 'A curva de Phillips com o hiato do produto', metodo: 'mqo', conjunto: 'ine-pib-trimestral-real',
    juntar: { conjunto: 'angola-painel-monetario-mensal', variaveis: ['inflacao_homologa'], agregacao: 'media' },
    criar: [{ fn: 'preparar', args: { pedidos: [{ variavel: 'vol_pib', transf: 'hiato' }, { variavel: 'inflacao_homologa', transf: 'lag:1' }] } }],
    pergunta: 'A inflação sobe quando a economia produz acima do potencial?',
    texto: 'O caso junta ao PIB trimestral em volume a inflação homóloga do INE, em média de cada trimestre, e relaciona-a com o hiato do produto, medido pelo filtro de Hodrick e Prescott, e com a inflação do trimestre anterior. Na versão clássica da curva, o coeficiente do hiato é positivo.',
    sel: { y: 'inflacao_homologa', xs: ['hiato_vol_pib', 'inflacao_homologa_l1'], constante: true, erros: 'HAC', transf: {} } },
  { id: 'procura-moeda', titulo: 'A procura de moeda', metodo: 'ardl', conjunto: 'ine-pib-trimestral-real',
    juntar: { conjunto: 'angola-painel-monetario-mensal', variaveis: ['m2', 'ipc', 'taxa_bna'], agregacao: 'media' },
    criar: [{ fn: 'transformar', args: { variavel: 'm2', tipo: 'real', deflator: 'ipc', base: '2020' } }],
    pergunta: 'Como responde a procura de moeda real ao rendimento e à taxa de juro?',
    texto: 'O caso junta ao PIB trimestral em volume o M2, o índice de preços e a taxa básica do BNA, deflaciona o M2 a preços de 2020 e testa uma relação de longo prazo entre a moeda real, o PIB real e a taxa de juro. Na teoria, a procura de moeda sobe com o rendimento e desce com a taxa de juro.',
    sel: { y: 'real_m2', xs: ['vol_pib', 'taxa_bna'], assimetricas: [], caso: '3', criterio: 'aic', max_lags: '', transf: { real_m2: 'log', vol_pib: 'log' } } },
  { id: 'petroleo-crescimento', titulo: 'O petróleo e o crescimento', metodo: 'var', conjunto: 'angola-pib-trimestral',
    pergunta: 'As variações do preço do petróleo antecipam o crescimento do PIB angolano?',
    texto: 'Com dados trimestrais desde 2002, um VAR relaciona a variação homóloga do Brent com o crescimento real homólogo do PIB e testa a causalidade de Granger nos dois sentidos; as respostas a impulsos mostram o efeito de um choque no preço do petróleo ao longo do tempo.',
    sel: { variaveis: ['brent', 'cresc_pib'], criterio: 'aic', max_lags: '', passos: 8, transf: { brent: 'homologa' } } },
  { id: 'hiato-produto', titulo: 'O hiato do produto', metodo: 'ciclo', conjunto: 'ine-pib-trimestral-real',
    pergunta: 'A economia angolana está a produzir acima ou abaixo do seu potencial?',
    texto: 'Os filtros de Hodrick e Prescott e de Hamilton separam o PIB trimestral em volume numa tendência, o produto potencial, e num ciclo, o hiato do produto.',
    sel: { variavel: 'vol_pib', metodo: 'ambos', lamb: '', log: 'auto', transf: {} } },
  { id: 'quebra-crescimento', titulo: 'O crescimento mudou de patamar?', metodo: 'quebras', conjunto: 'angola-pib-trimestral',
    pergunta: 'Quando mudou o ritmo médio de crescimento do PIB angolano, e quanto?',
    texto: 'O sup-F, a CUSUM e o método de Bai e Perron procuram as datas em que o crescimento real homólogo do PIB trimestral mudou de nível médio.',
    sel: { y: 'cresc_pib', xs: [], data: '', aparar: '0.15', max_quebras: '5', transf: {} } },
  { id: 'provincias-estrutura', titulo: 'A estrutura produtiva das províncias', metodo: 'painel', conjunto: 'ine-pib-provincias-painel',
    pergunta: 'As províncias que ganham peso na indústria e nos serviços nacionais ficam com um PIB per capita mais alto?',
    texto: 'Com as 18 províncias de 2015 a 2025, um modelo de dados em painel com efeitos de tempo compara cada província consigo mesma ao longo do tempo e escolhe entre efeitos fixos e aleatórios pelos testes.',
    sel: { y: 'pib_pc', xs: ['peso_industria_nacional', 'peso_servicos_nacional'], efeitos: 'auto', tempo: true, erros: 'cluster', transf: { pib_pc: 'log' } } },
  { id: 'provincias-tipologia', titulo: 'Uma tipologia das províncias', metodo: 'agrupamentos', conjunto: 'ine-censo-2024-provincias',
    pergunta: 'Que províncias se parecem na urbanização, na educação e no acesso a serviços?',
    texto: 'Com cinco indicadores do Censo 2024, o algoritmo das k-médias junta as províncias parecidas e escolhe o número de grupos pela silhueta. Corra depois as Componentes principais com as mesmas variáveis para ver o índice que as resume.',
    sel: { vars: ['pct_urbana', 'taxa_alfabetizacao', 'pct_electricidade_rede', 'pct_ensino_superior', 'pct_0_14'], k: 'auto', transf: {} } },
];

function itemCaso(c, termos) {
  const ent = S.catalogo.find((e) => e.id === c.conjunto);
  const meta = [METODOS[c.metodo].nome, ent ? ent.titulo : ''].filter(Boolean);
  return `<li class="cat-item caso"><button type="button" class="cat-abrir" data-caso="${esc(c.id)}">
    <span class="cat-titulo">${realcar(c.titulo, termos)}</span>
    <span class="cat-pergunta">${realcar(c.pergunta, termos)}</span>
    <span class="cat-meta">${meta.map((m) => `<span>${esc(m)}</span>`).join(' ')}</span></button></li>`;
}

function pesquisarCasos(consulta) {
  const termos = termosDe(consulta);
  if (!termos.length) return CASOS;
  return CASOS.filter((c) => { const t = semAcentos(`${c.titulo} ${c.pergunta} ${c.texto} ${METODOS[c.metodo].nome}`); return termos.every((x) => temTermo(t, x)); });
}
const classeDe = (e) => (e.guardado || [GRUPO_FOLHAS, 'Conjuntos combinados', 'Ficheiros carregados', 'Conjuntos convertidos'].includes(e.grupo) ? MEUS_DADOS : e.grupo || 'Outros');
const termosDe = (t) => semAcentos(t).split(/[^a-z0-9]+/).filter(Boolean);
// Um termo corresponde se aparecer no texto, também sem o plural (juros, taxas, reservas).
const temTermo = (texto, t) => texto.includes(t) || (t.length > 3 && t.endsWith('s') && texto.includes(t.slice(0, -1)));

function fonteCurta(e) {
  const f = String(e.fonte || '');
  if (e.grupo === 'Ficheiros carregados') return 'Ficheiro carregado';
  const curto = (x) => x.split(',')[0].replace('Banco Nacional de Angola', 'BNA').replace(/U\.S\. Energy Information Administration( \(EIA\))?/, 'EIA (EUA)')
    .replace('Federal Reserve Bank of St. Louis', 'Reserva Federal (EUA)').trim();
  return [...new Set(f.split(';').map(curto).filter(Boolean))].slice(0, 3).join('; ') || 'Fonte por indicar';
}

function nVariaveis(e) {
  return Object.keys(e.variaveis || {}).filter((n) => !NOMES_TEMPO.includes(n.toLowerCase()) && !/^(provincia|municipio|regiao|unidade|pais)$/i.test(n)).length;
}

function pesquisarCatalogo(consulta) {
  const termos = termosDe(consulta);
  const lista = S.catalogo;
  if (!termos.length) return lista.map((e) => ({ e, vars: [], pontos: 0 }));
  const todos = (texto) => { const t = semAcentos(texto); return termos.every((x) => temTermo(t, x)); };
  const achados = [];
  for (const e of lista) {
    const apelidos = `${e.titulo} ${classeDe(e)} ${e.fonte || ''} ${/Banco Nacional de Angola/.test(e.fonte || '') ? 'BNA' : ''}`;
    const vs = variaveisDoConjunto(e).map((v) => [v.nome, v.rotulo]);
    if (!todos(`${apelidos} ${vs.map(([n, r]) => `${n} ${r}`).join(' ')}`)) continue;
    const vars = vs.filter(([n, r]) => !NOMES_TEMPO.includes(n.toLowerCase()) && todos(`${n} ${r}`)).map(([nome, rotulo]) => ({ nome, rotulo }));
    const pontos = (todos(e.titulo) ? 100 : 0) + (todos(apelidos) ? 30 : 0) + Math.min(vars.length, 20);
    achados.push({ e, vars, pontos });
  }
  return achados.sort((a, b) => b.pontos - a.pontos);
}

// Realça os termos pesquisados no texto original, com ou sem acentos.
function realcar(texto, termos) {
  const orig = [...String(texto || '')];
  if (!termos.length) return esc(orig.join(''));
  const mapa = [];
  let plano = '';
  orig.forEach((ch, i) => { for (const c of semAcentos(ch)) { plano += c; mapa.push(i); } });
  const marca = new Array(orig.length).fill(false);
  for (const t of termos) {
    const alvos = [t, t.length > 3 && t.endsWith('s') ? t.slice(0, -1) : null].filter(Boolean);
    for (const a of alvos) {
      for (let k = plano.indexOf(a); k >= 0; k = plano.indexOf(a, k + a.length)) for (let j = k; j < k + a.length; j += 1) marca[mapa[j]] = true;
    }
  }
  let html = '', aberto = false;
  orig.forEach((ch, i) => {
    if (marca[i] !== aberto) { html += marca[i] ? '<mark>' : '</mark>'; aberto = marca[i]; }
    html += esc(ch);
  });
  return aberto ? `${html}</mark>` : html;
}

const MESES_CURTOS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const fmtPeriodo = (r) => { const m = /^(\d{4})-(\d{1,2})$/.exec(String(r || '')); return m ? `${MESES_CURTOS[Number(m[2]) - 1]} ${m[1]}` : String(r || ''); };
// Intervalo de uma série: «2002–2025», «2002T1–2026T3», «Dez 2014 – Out 2026».
function textoIntervalo(per) {
  if (!per || !per[0]) return '';
  const [a, b] = per.map(fmtPeriodo);
  if (a === b) return a;
  return a.includes(' ') || b.includes(' ') ? `${a} – ${b}` : `${a}–${b}`;
}

// Colunas e período com valores de cada variável de um conjunto do utilizador (ficheiro, folha), lidos do texto.
function periodosDoTexto(e) {
  if (e._periodos) return e._periodos;
  const linhas = String(e.texto || '').replace(/\r/g, '').split('\n').filter((l) => l.trim());
  const out = { colunas: [], periodos: {}, estrutura: 'seccional' };
  if (!linhas.length) return out;
  const sep = [';', '\t', ',', '|'].reduce((a, b) => (linhas[0].split(b).length > linhas[0].split(a).length ? b : a), ',');
  const partir = (l) => {
    const cel = []; let atual = '', aspas = false;
    for (let i = 0; i < l.length; i += 1) {
      const ch = l[i];
      if (ch === '"') { if (aspas && l[i + 1] === '"') { atual += '"'; i += 1; } else aspas = !aspas; } else if (ch === sep && !aspas) { cel.push(atual.trim()); atual = ''; } else atual += ch;
    }
    cel.push(atual.trim());
    return cel;
  };
  const cab = partir(linhas[0]);
  const corpo = linhas.slice(1, 5001).map(partir);
  const perRe = /^\d{4}(\.0)?(\s*[TtQq]\d|-\d{1,2})?$/;
  let j = cab.findIndex((c) => NOMES_TEMPO.includes(c.toLowerCase()));
  if (j < 0) j = [0, 1].find((k) => k < cab.length && corpo.length && corpo.slice(0, 24).every((l) => perRe.test(l[k] || '')));
  out.colunas = cab;
  if (j === undefined || j < 0) { e._periodos = out; return out; }
  const tempos = corpo.map((l) => String(l[j] || '').replace(/\.0$/, ''));
  out.estrutura = new Set(tempos.filter(Boolean)).size === tempos.filter(Boolean).length ? 'temporal' : 'painel';
  out.tempo = cab[j];
  const chave = (r) => { const m = /^(\d{4})(?:\s*[TtQq](\d)|-(\d{1,2}))?$/.exec(r); return m ? Number(m[1]) * 100 + Number(m[2] || m[3] || 0) : null; };
  cab.forEach((nome, k) => {
    if (k === j) return;
    const com = tempos.filter((t, i) => chave(t) !== null && !['', '-', '..', '…'].includes(String(corpo[i][k] ?? '').trim()));
    if (!com.length) return;
    const ord = com.slice().sort((x, y) => chave(x) - chave(y));
    out.periodos[nome] = [ord[0], ord[ord.length - 1]];
  });
  e._periodos = out;
  return out;
}

// Variáveis de um conjunto do catálogo ou do utilizador: nome, rótulo e período com valores.
function variaveisDoConjunto(e) {
  const fora = (n) => NOMES_TEMPO.includes(String(n).toLowerCase()) || /^(provincia|municipio|regiao|unidade|pais)$/i.test(n);
  if (e.texto && !e.periodos) {
    const p = periodosDoTexto(e);
    return p.colunas.filter((n) => n !== p.tempo && !fora(n) && (p.periodos[n] || p.estrutura === 'seccional'))
      .map((nome) => ({ nome, rotulo: (e.variaveis || {})[nome] || nome, periodo: p.periodos[nome] || null }));
  }
  return Object.entries(e.variaveis || {}).filter(([n]) => !fora(n))
    .map(([nome, rotulo]) => ({ nome, rotulo, periodo: (e.periodos || {})[nome] || null }));
}

function estruturaDe(e) {
  if (e.estrutura) return e.estrutura;
  if (e.texto) return periodosDoTexto(e).estrutura;
  return e.frequencia ? 'temporal' : 'seccional';
}

// A variável «v» do conjunto «id» já está na folha activa?
function estaNaFolha(id, v) {
  const e = S.entrada;
  if (!e || !S.resumo) return null;
  const existe = (n) => S.resumo.colunas.some((c) => c.nome === n && c.tipo === 'numérica');
  if (e.id === id) return existe(v) ? v : null;
  const achada = Object.entries(e.origens || {}).find(([col, o]) => o && o.conjunto === id && o.variavel === v && existe(col));
  return achada ? achada[0] : null;
}

function textoPerguntaFreq(a, b, ent) {
  const ordem = { anual: 1, trimestral: 2, mensal: 3 };
  const per = { anual: 'ano', trimestral: 'trimestre', mensal: 'mês' };
  if (a.estrutura === 'painel') return `A série é ${b.frequencia} e o painel é anual: entra no painel com um valor por ano.`;
  if (ordem[b.frequencia] > ordem[a.frequencia]) return `A série é ${b.frequencia} e a folha é ${a.frequencia}: entra na folha com um valor por ${per[a.frequencia]}.`;
  return `A série é ${b.frequencia} e a folha é ${a.frequencia}: para a juntar, a folha inteira passa a ${b.frequencia}, com um valor por ${per[b.frequencia]}.`;
}

function linhaVariavel(e, v, termos) {
  const col = estaNaFolha(e.id, v.nome);
  const { nome, unidade } = partirRotulo(v.rotulo);
  const est = estruturaDe(e);
  const per = v.periodo ? textoIntervalo(v.periodo) + (est === 'painel' ? ', painel' : '')
    : est === 'seccional' ? `corte transversal${e.unidade && e.unidade.plural ? `, ${e.unidade.plural}` : ''}` : '';
  const chave = `${e.id}|${v.nome}`;
  const q = CAT.pergunta && CAT.pergunta.chave === chave ? CAT.pergunta : null;
  return `<li class="cat-v${col ? ' na-folha' : ''}">
    <div class="cat-v-texto"><span class="cat-v-nome">${realcar(nome || v.nome, termos)}</span>
      ${per ? `<span class="cat-v-per">${esc(per)}</span>` : ''}
      <span class="cat-v-cod">${esc([v.nome, unidade].filter(Boolean).join(' · '))}</span></div>
    ${col ? '<span class="cat-v-ok">Na folha</span>'
      : `<button type="button" class="cat-var" data-conjunto="${esc(e.id)}" data-variavel="${esc(v.nome)}" aria-label="Acrescentar «${esc(nome || v.nome)}» à folha"${q ? ' aria-expanded="true"' : ''}>Acrescentar</button>`}
    ${q ? `<div class="cat-v-pergunta" role="group" aria-label="Frequências diferentes">
      <p>${esc(q.texto)}</p>
      <label class="rot">Valor de cada período<select data-agreg>
        <option value="media"${q.agreg === 'media' ? ' selected' : ''}>a média (taxas, índices, preços)</option>
        <option value="fim"${q.agreg === 'fim' ? ' selected' : ''}>o valor do fim (saldos: moeda, reservas)</option>
        <option value="soma"${q.agreg === 'soma' ? ' selected' : ''}>a soma (fluxos: exportações)</option>
      </select></label>
      <div class="linha-accoes"><button type="button" class="mini primario" data-agreg-ok="${esc(chave)}">Acrescentar</button><button type="button" class="ligacao" data-agreg-nao>Cancelar</button></div>
    </div>` : ''}
  </li>`;
}

function itemCatalogo({ e, vars }, termos) {
  const freq = e.frequencia ? e.frequencia[0].toUpperCase() + e.frequencia.slice(1) : '';
  const todas = variaveisDoConjunto(e);
  const n = todas.length || nVariaveis(e);
  const meta = [fonteCurta(e), freq, n ? `${fmtInt(n)} ${n === 1 ? 'variável' : 'variáveis'}` : '', e.ultimo ? `último dado: ${e.ultimo}` : '',
    e.guardado && LUGARES[e.guardado.lugar] ? `guardados ${LUGARES[e.guardado.lugar].texto}` : ''].filter(Boolean);
  const actual = e.id === S.conjunto;
  const aberto = CAT.abertos.has(e.id) || (termos.length > 0 && vars.length > 0 && !CAT.fechados.has(e.id));
  let corpo = '';
  if (aberto) {
    const soEncontradas = termos.length > 0 && vars.length > 0 && !CAT.todas.has(e.id);
    const lista = soEncontradas ? todas.filter((v) => vars.some((x) => x.nome === v.nome)) : todas;
    corpo = `<div class="cat-detalhe">
      <ul class="cat-vlista">${lista.map((v) => linhaVariavel(e, v, termos)).join('') || '<li class="cat-vazio">Este conjunto não tem variáveis numéricas.</li>'}</ul>
      ${soEncontradas && lista.length < todas.length ? `<button type="button" class="ligacao cat-todas" data-todas="${esc(e.id)}">Mostrar as ${fmtInt(todas.length)} variáveis</button>` : ''}
      ${actual ? '<p class="cat-detalhe-accoes"><span>É o conjunto aberto na folha.</span></p>'
        : `<p class="cat-detalhe-accoes"><button type="button" class="ligacao" data-abrir-conjunto="${esc(e.id)}">Abrir só este conjunto</button>
        <span>a folha passa a ter apenas as variáveis deste conjunto</span></p>`}
    </div>`;
  }
  return `<li class="cat-item${actual ? ' actual' : ''}${aberto ? ' aberto' : ''}">
    <button type="button" class="cat-abrir" data-conjunto="${esc(e.id)}" aria-expanded="${aberto}">
      <span class="cat-titulo">${realcar(e.titulo, termos)}${actual ? ' <span class="cat-uso">na folha</span>' : ''}</span>
      <span class="cat-meta">${meta.map((m) => `<span>${esc(m)}</span>`).join(' ')}</span>
    </button>${corpo}
  </li>`;
}

function renderCatalogo() {
  const termos = termosDe(CAT.consulta);
  const achados = pesquisarCatalogo(CAT.consulta);
  const classes = [...new Set(S.catalogo.map(classeDe))];
  const conta = (c) => achados.filter((a) => c === 'todas' || classeDe(a.e) === c).length;
  const casos = pesquisarCasos(CAT.consulta);
  const comCasos = true;
  if (CAT.classe !== 'todas' && !classes.includes(CAT.classe) && !(comCasos && CAT.classe === CLASSE_CASOS)) CAT.classe = 'todas';
  $('#catClasses').innerHTML = [['todas', 'Todos os dados'], ...(comCasos ? [[CLASSE_CASOS, CLASSE_CASOS]] : []), ...classes.map((c) => [c, c])].map(([id, nome]) => {
    const n = id === CLASSE_CASOS ? casos.length : conta(id);
    return `<li><button type="button" data-classe="${esc(id)}" aria-pressed="${CAT.classe === id}"${n ? '' : ' disabled'}><span>${esc(nome)}</span><span class="n">${fmtInt(n)}</span></button></li>`;
  }).join('');
  if (CAT.classe === CLASSE_CASOS) {
    $('#catResumo').textContent = `${fmtInt(casos.length)} ${casos.length === 1 ? 'caso pronto' : 'casos prontos'}: escolha um e o Beta prepara os dados e corre a análise`;
    $('#catLista').innerHTML = casos.length ? `<ul class="cat-itens">${casos.map((c) => itemCaso(c, termos)).join('')}</ul>`
      : `<p class="cat-vazio">Nenhum caso pronto tem «${esc(CAT.consulta.trim())}».</p>`;
    return;
  }
  const visiveis = achados.filter((a) => CAT.classe === 'todas' || classeDe(a.e) === CAT.classe);
  const total = visiveis.length;
  // Na pesquisa, os casos prontos que correspondem vêm depois dos conjuntos de dados (Enter continua a abrir o primeiro conjunto).
  const casosPesquisa = termos.length && CAT.classe === 'todas' ? casos : [];
  const q = CAT.consulta.trim();
  $('#catResumo').textContent = termos.length
    ? (total ? `${fmtInt(total)} ${total === 1 ? 'conjunto contém' : 'conjuntos contêm'} «${q}»`
      : casosPesquisa.length ? `Nenhum conjunto contém «${q}»; ${casosPesquisa.length === 1 ? 'um caso pronto corresponde' : `${fmtInt(casosPesquisa.length)} casos prontos correspondem`}` : '')
    : `${fmtInt(total)} ${total === 1 ? 'conjunto' : 'conjuntos'}${CAT.classe === 'todas' ? '' : ` em ${CAT.classe}`}: abra um e acrescente as variáveis à folha`;
  if (!total && !casosPesquisa.length) {
    $('#catLista').innerHTML = `<p class="cat-vazio">Nenhuma base tem «${esc(q)}» no nome ou nas variáveis. Experimente outra palavra, como inflação, câmbio, crédito ou exportações, ou importe o seu ficheiro.</p>`;
    return;
  }
  if (termos.length || CAT.classe !== 'todas') {
    const lista = total ? `<ul class="cat-itens">${visiveis.map((a) => itemCatalogo(a, termos)).join('')}</ul>` : '';
    const grupoCasos = casosPesquisa.length ? `<h3 class="cat-grupo">${CLASSE_CASOS}</h3><ul class="cat-itens">${casosPesquisa.map((c) => itemCaso(c, termos)).join('')}</ul>` : '';
    $('#catLista').innerHTML = grupoCasos ? `${total ? `<h3 class="cat-grupo">Conjuntos de dados</h3>${lista}` : ''}${grupoCasos}` : lista;
    return;
  }
  $('#catLista').innerHTML = classes.map((c) => {
    const doGrupo = visiveis.filter((a) => classeDe(a.e) === c);
    return doGrupo.length ? `<h3 class="cat-grupo">${esc(c)}</h3><ul class="cat-itens">${doGrupo.map((a) => itemCatalogo(a, termos)).join('')}</ul>` : '';
  }).join('');
}

function abrirCatalogo({ consulta = '' } = {}) {
  if (!S.catalogo.length) return;
  const d = $('#dlgCatalogo');
  const jaAberto = d.open;
  if (!jaAberto || consulta) {
    CAT.consulta = consulta;
    CAT.classe = 'todas';
    CAT.pergunta = null;
    CAT.fechados.clear();
    $('#inCatalogo').value = consulta;
  }
  renderCatalogo();
  // Gaveta ao lado da folha, sem a tapar: as variáveis acrescentadas aparecem logo na lista do painel de dados.
  if (!jaAberto) d.show();
  document.body.classList.add('com-bases');
  actualizarRodapeBases();
  if (!jaAberto) $('#catLista').scrollTop = 0;
  const i = $('#inCatalogo');
  i.focus();
  i.setSelectionRange(i.value.length, i.value.length);
}

function fecharCatalogo() {
  const d = $('#dlgCatalogo');
  if (d.open) d.close();
}

function actualizarRodapeBases() {
  const r = S.resumo;
  const n = r ? r.colunas.filter((c) => c.tipo === 'numérica').length : 0;
  const ultima = S.ultimaAcrescentada ? `${esc(S.ultimaAcrescentada)} está na folha. ` : '';
  S.ultimaAcrescentada = null;
  $('#catFolha').innerHTML = r && S.entrada ? `${ultima}<strong>${esc(S.entrada.titulo)}</strong>: ${n === 1 ? '1 variável' : `${fmtInt(n)} variáveis`}` : '';
}

// Re-desenha a lista das bases e devolve o foco ao mesmo controlo (o re-desenho substitui os elementos).
function redesenharBases(alvo) {
  const lista = $('#catLista');
  const topo = lista.scrollTop;
  renderCatalogo();
  lista.scrollTop = topo;
  actualizarRodapeBases();
  if (alvo) {
    const el = $(alvo, lista);
    if (el) {
      el.focus({ preventScroll: true });
      const caixa = el.closest('.cat-v') || el;
      caixa.scrollIntoView({ block: 'nearest' });
    }
  }
}

function escolherDoCatalogo(id, variavel) {
  fecharCatalogo();
  if (id === S.conjunto) { if (variavel) destacarVariavel(variavel); return; }
  S.marcar = variavel || null;
  abrirConjunto(id);
}

function abrirConjunto(id) {
  const ent = S.catalogo.find((x) => x.id === id);
  if (!ent) return;
  // Conjunto guardado ainda por ler: lê-se do sítio onde está guardado e abre-se a seguir.
  if (ent.guardado && !ent.texto) {
    materializarGuardado(ent).then(() => { if (ent.texto) abrirConjunto(id); }).catch((e) => aviso(e.message, 'erro'));
    return;
  }
  if (ent.texto) {
    S.conjunto = ent.id;
    S.entrada = { ...ent };
    S.resultado = null;
    carregarNoMotor(ent.id, { texto: ent.texto, fonte: ent.fonte, ficheiro: ent.ficheiroBase });
  } else escolherConjunto(id);
}

// Variável escolhida na pesquisa: fica marcada para a descritiva e passa a ser a série dos métodos de uma variável.
function aplicarMarcacao() {
  const v = S.marcar;
  S.marcar = null;
  const pend = S.papelPendente;
  S.papelPendente = null;
  if (pend && v && pend.variavel === v) {
    aplicarMarcacaoSimples(v);
    // A escolha explícita vence a sugestão da base: se a variável era a dependente sugerida, a dependente passa a ser outra.
    const s = S.sel[pend.metodo];
    let troca = '';
    if (s && pend.papel === 'xs' && s.y === v && S.resumo) {
      const outra = S.resumo.colunas.find((c) => c.tipo === 'numérica' && c.nome !== v && !(s.xs || []).includes(c.nome));
      if (outra) { s.y = outra.nome; troca = ` A variável dependente passou a ser «${nomeEcodigo(outra.nome).nome}».`; }
    }
    const motivo = atribuirPapel(pend.metodo, pend.papel, v);
    aviso(motivo || `«${nomeEcodigo(v).nome}» é agora ${textoPapel(pend.papel)}, na folha desta base.${troca}`);
    return;
  }
  aplicarMarcacaoSimples(v);
}

function aplicarMarcacaoSimples(v) {
  if (!v || !S.resumo || !S.resumo.colunas.some((c) => c.nome === v && c.tipo === 'numérica')) return;
  S.sel.explorar.vars = [v];
  for (const m of ['raiz', 'arima', 'medias_moveis', 'alisamento', 'comparar']) if (S.sel[m]) { S.sel[m].variavel = v; S.sel[m].transf = {}; }
  if (S.sel.inferencia) { S.sel.inferencia.variavel = v; S.sel.inferencia.transf = {}; }
}

function destacarVariavel(v) {
  if (!S.resumo || !S.resumo.colunas.some((c) => c.nome === v && c.tipo === 'numérica')) return;
  S.filtro = '';
  $('#inFiltro').value = '';
  renderListaVariaveis();
  marcarVariavel(v, true);
  mostrarVista('dados');
  const alvo = $$('#listaVariaveis input').find((i) => i.value === v);
  if (alvo) alvo.closest('li').scrollIntoView({ block: 'center' });
}

function resumoLocal(texto, ent) {
  const linhas = texto.replace(/\r/g, '').trim().split('\n');
  const sep = [';', '\t', ','].reduce((a, b) => (linhas[0].split(b).length > linhas[0].split(a).length ? b : a), ',');
  const cab = linhas[0].split(sep).map((s) => s.trim());
  const dados = linhas.slice(1).map((l) => l.split(sep).map((s) => s.trim()));
  let tempo = cab.find((c) => NOMES_TEMPO.includes(c.toLowerCase())) || null;
  if (tempo) {
    const j = cab.indexOf(tempo), vals = dados.map((l) => l[j]);
    if (new Set(vals).size < vals.length) tempo = null;
  }
  const colunas = cab.map((c, j) => {
    const brutos = dados.map((l) => (l[j] === undefined || l[j] === '' ? null : l[j]));
    const nums = brutos.map((v) => (v === null ? null : Number(v)));
    const validos = nums.filter((v) => v !== null && Number.isFinite(v));
    const numerica = validos.length > 0 && validos.length === brutos.filter((v) => v !== null).length;
    const info = { nome: c, tipo: c === tempo ? 'tempo' : numerica ? 'numérica' : 'texto', n: brutos.filter((v) => v !== null).length,
      em_falta: brutos.filter((v) => v === null).length, numerica, valores: numerica ? nums : brutos };
    if (numerica && c !== tempo) {
      const m = validos.reduce((a, b) => a + b, 0) / validos.length;
      Object.assign(info, { media: m, min: Math.min(...validos), max: Math.max(...validos),
        dp: Math.sqrt(validos.reduce((a, b) => a + (b - m) ** 2, 0) / Math.max(1, validos.length - 1)) });
      // O período de cada variável vem do catálogo enquanto o motor não está pronto.
      if (ent && ent.periodos && ent.periodos[c]) info.periodo = ent.periodos[c];
    }
    return info;
  });
  const rot = tempo ? colunas.find((c) => c.nome === tempo).valores.map(String) : dados.map((_, i) => String(i + 1));
  let estrutura = tempo ? 'temporal' : 'seccional', painel = null;
  const tCol = colunas.find((c) => NOMES_TEMPO.includes(c.nome.toLowerCase()));
  const idCol = colunas.find((c) => c.tipo === 'texto');
  if (!tempo && tCol && idCol) {
    const ts = tCol.valores.filter((v) => v !== null).map(String).sort();
    estrutura = 'painel';
    painel = { id: idCol.nome, tempo: tCol.nome, unidades: new Set(idCol.valores).size, periodos: new Set(ts).size, inicio: ts[0], fim: ts[ts.length - 1] };
    tCol.tipo = 'tempo';
  }
  return { nome: ent.id, linhas: dados.length, colunas, tempo, inicio: rot[0], fim: rot[rot.length - 1], fonte: ent.fonte,
    rotulos: rot, local: true, estrutura, painel,
    previa: { colunas: cab, linhas: dados.slice(0, 40).map((l) => l.map((v, j) => (colunas[j].numerica && v !== '' ? Number(v) : v || null))) } };
}

function sugestoesPadrao() {
  const sug = (S.entrada && S.entrada.sugestoes) || {};
  const series = variaveisSeries().map((c) => c.nome);
  const regress = variaveisRegressao().map((c) => c.nome);
  const existe = (v) => series.includes(v) || regress.includes(v);
  const filtra = (l) => (l || []).filter(existe);
  const uma = (x, padrao) => {
    const o = typeof x === 'string' ? { variavel: x } : x || {};
    const v = existe(o.variavel) ? o.variavel : padrao;
    return { variavel: v, transf: o.transf && v === o.variavel ? { [v]: o.transf } : {} };
  };
  const explorar = filtra(sug.explorar).length ? filtra(sug.explorar) : series.slice(0, 3);
  const m = sug.mqo || {};
  const y = existe(m.y) ? m.y : series[0];
  const xs = filtra(m.xs).filter((v) => v !== y);
  const vv = Array.isArray(sug.var) ? { variaveis: sug.var } : sug.var || {};
  const varv = filtra(vv.variaveis).length >= 2 ? filtra(vv.variaveis) : series.slice(0, 2);
  const inf = sug.inferencia || {};
  const r = uma(sug.raiz, series[0]), a = uma(sug.arima, series[0]);
  const infv = uma({ variavel: inf.variavel, transf: inf.transf }, series[0]);
  const rot = (S.resumo && S.resumo.rotulos) || [];
  const corte = (inf.cortes || [])[0] || (rot.length ? rot[Math.floor(rot.length / 2)] : '');
  const infVars = filtra(inf.variaveis).length >= 2 ? filtra(inf.variaveis) : series.slice(0, 2);
  S.amostra = { inicio: '', fim: '' };
  S.sel = {
    explorar: { vars: explorar, transf: {} },
    inferencia: { teste: TESTES[inf.teste] ? inf.teste : 'media', variavel: infv.variavel, transf: { ...infv.transf },
      variaveis: infVars, valor: inf.valor ?? 0, cortes: [corte, ...(inf.cortes || []).slice(1), '', ''].slice(0, 3),
      grupo: variaveisTexto().some((c) => c.nome === inf.grupo) ? inf.grupo : '',
      emparelhado: !!inf.emparelhado, alternativa: 'bilateral', alfa: '0.05',
      categoricas: variaveisTexto(12).slice(0, 2).map((c) => c.nome) },
    mqo: { y, xs: xs.length ? xs : series.filter((v) => v !== y).slice(0, 1), constante: true,
      erros: S.resumo && S.resumo.estrutura === 'painel' ? 'cluster' : 'HC1', transf: { ...(m.transf || {}) } },
    raiz: { variavel: r.variavel, regressao: 'c', transf: r.transf },
    arima: { variavel: a.variavel, automatico: true, p: 1, d: '', q: 0, passos: 8, transf: a.transf },
    var: { variaveis: varv, criterio: 'aic', max_lags: '', passos: 8, estacionar: true, transf: { ...(vv.transf || {}) } },
    medias_moveis: { variavel: a.variavel, janela: 'auto', ponderada: false, passos: 8, transf: { ...a.transf } },
    alisamento: { variavel: a.variavel, metodo: 'auto', fixar: false, alpha: '0.3', beta: '0.1', gamma: '0.1', phi: '0.9', passos: 8, transf: { ...a.transf } },
    comparar: { variavel: a.variavel, teste: '', passos: 8, transf: { ...a.transf } },
    vec: { ...vecInicial(series, vv, varv), deterministico: 'co', rank: '', criterio: 'aic', max_lags: '', passos: 8 },
    arch: archInicial(series),
    binario: { y, xs: xs.length ? xs : series.filter((v) => v !== y).slice(0, 1), modelo: 'logit', condicao: '>', valor: '', transf: {} },
    painel: painelInicial(y, xs, series, m),
    ardl: ardlInicial(series, vv, varv, y, xs, m),
    quebras: { y: r.variavel, xs: [], data: '', aparar: '0.15', max_quebras: '5', transf: { ...r.transf } },
    ciclo: cicloInicial(series),
    acp: { vars: multiInicial(series, explorar), componentes: 'auto', transf: {} },
    agrupamentos: { vars: multiInicial(series, explorar), k: 'auto', transf: {} },
  };
}

// Painel: a regressão sugerida, sem a coluna de tempo, que os efeitos de tempo tratam melhor.
function painelInicial(y, xs, series, m) {
  const t = S.resumo && S.resumo.painel ? S.resumo.painel.tempo : null;
  const ok = xs.filter((x) => x !== t && x !== y);
  return { y, xs: ok.length ? ok : series.filter((v) => v !== y && v !== t).slice(0, 1), efeitos: 'auto', tempo: false, erros: 'cluster',
    transf: { ...(m.transf || {}) } };
}

// ARDL: a regressão sugerida, quando está em logaritmos (por exemplo, preços e câmbio); senão, as variáveis em nível do VEC.
function ardlInicial(series, vv, varv, y, xs, m) {
  const tr = m.transf || {};
  if (y && xs.length && tr[y] === 'log') {
    return { y, xs: xs.slice(0, 4), assimetricas: [], caso: '3', criterio: 'aic', max_lags: '', transf: { ...tr } };
  }
  const v = vecInicial(series, vv, varv);
  if (v.variaveis.length >= 2 && Object.values(v.transf || {}).some((t) => t === 'log')) {
    return { y: v.variaveis[0], xs: v.variaveis.slice(1, 5), assimetricas: [], caso: '3', criterio: 'aic', max_lags: '', transf: { ...v.transf } };
  }
  return { y, xs: (xs.length ? xs : series.filter((n) => n !== y).slice(0, 1)).slice(0, 4), assimetricas: [], caso: '3', criterio: 'aic', max_lags: '',
    transf: { ...(m.transf || {}) } };
}

// Ciclo: o PIB real (em volume) quando existe; depois, qualquer PIB ou produto; por fim, a primeira série.
function cicloInicial(series) {
  const rot = (n) => `${n} ${rotuloVariavel(n)}`;
  const ePib = (n) => /(^|[^a-z])pib|gdp|produto interno/i.test(rot(n)) && !/cresc|varia|taxa|_pct|homolog|peso|per capita|_pc\b|deflator|petrol|não petrol|nao_petrol/i.test(rot(n));
  const real = series.find((n) => ePib(n) && /real|volume|constantes/i.test(rot(n)));
  const pib = series.find((n) => n === 'pib') || series.find(ePib);
  return { variavel: real || pib || series[0], metodo: 'ambos', lamb: '', log: 'auto', transf: {} };
}

// Componentes e agrupamentos: as variáveis sugeridas para a descritiva, completadas até seis.
function multiInicial(series, explorar) {
  const base = explorar.filter((v) => series.includes(v));
  // completa de preferência com taxas e percentagens, comparáveis entre unidades; as contagens absolutas ficam para o fim
  const absoluta = (v) => /popula|agregados|^n_|total|_abs/i.test(v);
  const ordem = [...series.filter((v) => !absoluta(v)), ...series.filter(absoluta)];
  for (const v of ordem) { if (base.length >= 6) break; if (!base.includes(v)) base.push(v); }
  return base.slice(0, 6);
}

// VEC: variáveis em nível positivas e com tendência (candidatas a I(1)), em logaritmo; as taxas ficam de fora.
function vecInicial(series, vv, varv) {
  const cols = (S.resumo && S.resumo.colunas) || [];
  const col = (n) => cols.find((c) => c.nome === n) || {};
  const taxa = (n) => /(_pct|pct_|cresc|infla|taxa|var_|homologa|luibor|juro|spread|dolariza|rate|racio|rácio)/i.test(n);
  const nivel = (n) => col(n).min > 0 && !col(n).derivada && !taxa(n);
  const tendencia = (n) => {
    const v = (col(n).spark || []).filter((x) => x !== null && x !== undefined);
    const k = v.length;
    if (k < 8) return 0;
    const mx = (k - 1) / 2, my = v.reduce((a, b) => a + b, 0) / k;
    let sxy = 0, sxx = 0, syy = 0;
    v.forEach((y, i) => { sxy += (i - mx) * (y - my); sxx += (i - mx) ** 2; syy += (y - my) ** 2; });
    return syy ? Math.abs(sxy / Math.sqrt(sxx * syy)) : 0;
  };
  const daVar = (vv.variaveis || []).filter((n) => series.includes(n) && nivel(n));
  const outras = series.filter((n) => nivel(n) && !daVar.includes(n)).map((n) => [n, tendencia(n)])
    .filter(([, r]) => r >= 0.7).sort((a, b) => b[1] - a[1]).map(([n]) => n);
  const escolhidas = [...daVar, ...outras].slice(0, 3);
  if (escolhidas.length < 2) return { variaveis: varv.slice(0, 5), transf: { ...(vv.transf || {}) } };
  return { variaveis: escolhidas, transf: Object.fromEntries(escolhidas.map((n) => [n, 'log'])) };
}

// ARCH: série de preços ou índices positivos entra como crescimento logarítmico (rendimentos); taxas ficam em nível.
function archInicial(series) {
  const cols = (S.resumo && S.resumo.colunas) || [];
  const col = (n) => cols.find((c) => c.nome === n) || {};
  const precos = series.filter((n) => /brent|wti|petr|cambio|câmbio|ipc|preco|preço|indice|índice/i.test(n) && col(n).min > 0 && !col(n).derivada);
  const v = precos[0] || series[0];
  const c = col(v);
  const nivelPositivo = c.min > 0 && !c.derivada && !/(_pct|cresc|infla|taxa|var_|homologa)/i.test(v);
  return { variavel: v, modelo: 'garch', q: 1, distribuicao: 'normal', media: 'constante', passos: 10, transf: nivelPositivo ? { [v]: 'dlog' } : {} };
}

async function escolherConjunto(id) {
  const ent = S.catalogo.find((e) => e.id === id);
  if (!ent) return;
  S.conjunto = id;
  S.entrada = { ...ent, origem: 'catálogo', ficheiroBase: ent.ficheiro.split('/').pop() };
  S.resultado = null;
  let texto;
  try {
    texto = await (await fetch(ent.ficheiro)).text();
  } catch {
    aviso('Não foi possível ler o conjunto de dados.', 'erro');
    return;
  }
  if (S.conjunto !== id) return;
  S.csv = texto;
  if (!S.motorPronto) {
    S.resumo = resumoLocal(texto, ent);
    sugestoesPadrao();
    renderDados();
    renderFormulario();
    mostrarPreviaLocal();
  }
  await carregarNoMotor(id, { texto, fonte: ent.fonte, ficheiro: S.entrada.ficheiroBase });
}

async function carregarNoMotor(id, { texto, fonte, ficheiro }, opcoes = {}) {
  const manter = opcoes.manter ? { sel: JSON.parse(JSON.stringify(S.sel || {})), metodo: S.metodo, amostra: { ...S.amostra } } : null;
  try {
    let resumo = await Motor.chamar('carregar_csv', { nome: id, texto, fonte, ficheiro });
    if (S.conjunto !== id) return;
    if (resumo.rotulos_lidos) {
      // Quadro com os períodos nas colunas: o motor pô-los nas linhas e deu nomes curtos às variáveis.
      const ent = S.catalogo.find((x) => x.id === id);
      for (const alvo of [ent, S.entrada]) if (alvo) alvo.variaveis = { ...resumo.rotulos_lidos, ...(alvo.variaveis || {}) };
      if (resumo.transposto && !opcoes.manter) aviso('O quadro tinha os períodos nas colunas: o Beta passou-os para as linhas, uma variável por coluna.');
    }
    const ops = S.operacoes[id] || [];
    let falhas = 0;
    for (const op of ops) {
      try { await Motor.chamar(op.fn, { nome: id, ...op.args }); } catch { falhas += 1; }
    }
    if (ops.length) resumo = await Motor.chamar('resumo', { nome: id });
    if (S.conjunto !== id) return;
    const e = S.entrada || {};
    // Rótulos, país, mudanças de série e dados preliminares: alimentam as leituras do motor.
    await Motor.chamar('definir_contexto', { nome: id, rotulos: e.variaveis || {}, pais: e.pais || null, quebra: e.quebra || null,
      preliminar: e.preliminar || null, titulo: e.titulo || null, unidade: e.unidade || null }).catch(() => null);
    const rest = S.restaurar && S.restaurar.id === id ? S.restaurar : null;
    S.restaurar = null;
    await aplicarResumo(resumo);
    sugestoesPadrao();
    if (manter) manterSelecao(manter, opcoes.marcar || [], opcoes.retiradas || []);
    else if (rest) restaurarSelecao(rest); else aplicarMarcacao();
    renderListaVariaveis();
    renderSelecao();
    renderFormulario();
    $('#btGuardarProjecto').disabled = false;
    const anterior = rest && S.historico.find((h) => h.conjunto === id);
    if (manter) {
      if (falhas) aviso(`${falhas === 1 ? 'Uma variável criada antes não pôde' : `${falhas} variáveis criadas antes não puderam`} ser recriada${falhas === 1 ? '' : 's'} na folha.`);
      return;
    }
    if (anterior) {
      S.resultado = anterior.resultado;
      sincronizar(anterior.metodo, anterior.args);
      mostrarResultado(anterior.resultado, true);
    } else if (!S.semArranque) await executarMetodo('explorar', { variaveis: S.sel.explorar.vars }, { origem: 'arranque' });
    if (rest) {
      const n = S.historico.length;
      aviso(`Projecto aberto: ${e.titulo || id}, com ${n === 1 ? '1 análise' : `${fmtInt(n)} análises`} no registo.`
        + (falhas ? ` ${falhas === 1 ? 'Uma operação sobre os dados não pôde' : `${falhas} operações sobre os dados não puderam`} ser repetida${falhas === 1 ? '' : 's'}.` : ''));
    } else if (falhas) aviso(`${falhas === 1 ? 'Uma variável criada antes não pôde' : `${falhas} variáveis criadas antes não puderam`} ser recriada${falhas === 1 ? '' : 's'}.`);
  } catch (e) {
    if (S.conjunto !== id) return;
    if (S.motorFalhou) mostrarFalhaMotor(e.message);
    else aviso(e.message, 'erro');
  }
}

// Nomes de variáveis referidos nas escolhas de um método.
function variaveisDaEscolha(o) {
  if (!o || typeof o !== 'object') return [];
  const out = [];
  for (const k of ['variavel', 'y', 'grupo']) if (typeof o[k] === 'string' && o[k]) out.push(o[k]);
  for (const k of ['vars', 'variaveis', 'xs', 'categoricas', 'assimetricas']) if (Array.isArray(o[k])) out.push(...o[k].filter((x) => typeof x === 'string' && x));
  return out;
}

// Depois de mudar a folha: as escolhas dos formulários ficam, salvo as que usam variáveis que saíram; as variáveis
// acrescentadas ficam marcadas para a descritiva.
function manterSelecao(m, marcar, retiradas) {
  const cols = S.resumo.colunas;
  const nomes = new Set(cols.map((c) => c.nome));
  const numerica = (x) => (cols.find((c) => c.nome === x) || {}).tipo === 'numérica';
  for (const [k, v] of Object.entries(m.sel || {})) {
    if (v && typeof v === 'object' && variaveisDaEscolha(v).every((x) => nomes.has(x))) S.sel[k] = v;
  }
  if (METODOS[m.metodo]) S.metodo = m.metodo;
  const rot = S.resumo.rotulos || [];
  const ok = (x) => !x || rot.includes(x);
  if (m.amostra && ok(m.amostra.inicio) && ok(m.amostra.fim)) S.amostra = m.amostra;
  const antes = (m.sel.explorar && m.sel.explorar.vars) || [];
  const ex = S.sel.explorar || (S.sel.explorar = { vars: [], transf: {} });
  ex.vars = [...new Set([...antes, ...marcar])].filter((x) => numerica(x) && !retiradas.includes(x));
}

async function aplicarResumo(resumo) {
  S.resumo = resumo;
  try { S.resumoIA = await Motor.chamar('resumo_ia', { nome: S.conjunto }); } catch { S.resumoIA = null; }
  renderDados();
}

async function carregarFicheiro(ficheiro) {
  if (!ficheiro) return;
  if (ficheiro.size > CONFIG.tamanhoMaximoFicheiro) {
    aviso(`O ficheiro tem ${fmtNum(ficheiro.size / 1048576, 1)} MB; o limite desta versão é de 5 MB.`, 'erro');
    return;
  }
  const nome = ficheiro.name;
  if (/\.xls[xm]?$/i.test(nome)) {
    let folhas;
    try {
      if (/\.xls$/i.test(nome)) {
        // Livros antigos (Excel 97-2003): lê-os o motor, com um leitor que só se descarrega quando é preciso.
        if (!S.motorPronto) { aviso('Os livros .xls lêem-se com o motor de cálculo: espere que fique pronto e volte a importar o ficheiro.', 'erro'); return; }
        await prepararLeitorXls();
        folhas = (await Motor.chamar('ler_xls', { dados: emBase64(await ficheiro.arrayBuffer()) })).folhas;
      } else folhas = await lerXlsx(await ficheiro.arrayBuffer());
    } catch (err) { aviso(err.message || 'Não foi possível ler o livro Excel.', 'erro'); return; }
    const tabelas = folhas.map((f) => ({ nome: f.nome, t: tabelaDaFolha(f) })).filter((x) => x.t);
    if (!tabelas.length) { aviso('Nenhuma folha do livro tem uma tabela com cabeçalho e pelo menos três linhas de dados.', 'erro'); return; }
    const escolhida = tabelas.length === 1 ? tabelas[0] : await escolherFolha(tabelas, nome);
    if (!escolhida) return;
    const base = nome.replace(/\.xls[xm]?$/i, '');
    const titulo = tabelas.length > 1 ? `${base}, folha «${escolhida.nome}»` : base;
    await importarTabela(tabelaParaCsv(escolhida.t), { titulo, ficheiro: nome });
    return;
  }
  const buf = await ficheiro.arrayBuffer();
  let texto = new TextDecoder('utf-8').decode(buf);
  if (texto.includes('�')) texto = new TextDecoder('windows-1252').decode(buf);
  await importarTabela(texto, { titulo: nome, ficheiro: nome });
}

function emBase64(buf) {
  const b = new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < b.length; i += 0x8000) bin += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
  return btoa(bin);
}

async function prepararLeitorXls() {
  if (S.leitorXls) return S.leitorXls;
  S.leitorXls = (async () => {
    const r = await fetch('py/xlrd.json');
    if (!r.ok) throw new Error('Não foi possível obter o leitor de livros .xls.');
    await Motor.chamar('instalar_modulos', { ficheiros: (await r.json()).ficheiros });
    return true;
  })();
  S.leitorXls.catch(() => { S.leitorXls = null; });
  return S.leitorXls;
}

// Um conjunto vindo do utilizador (ficheiro CSV ou Excel, ou dados colados) entra em «Os meus dados» e abre-se.
async function carregarTexto(texto, { titulo, ficheiro, fonte }) {
  S.carregados += 1;
  const id = `ficheiro-${S.carregados}`;
  fonte = fonte || `Ficheiro «${ficheiro}», fornecido pelo utilizador`;
  S.conjunto = id;
  S.entrada = { id, titulo, fonte, origem: 'ficheiro', ficheiroBase: ficheiro, variaveis: {}, sugestoes: null, nota: null };
  S.resultado = null;
  S.catalogo.push({ ...S.entrada, ficheiro: null, grupo: 'Ficheiros carregados', texto });
  if (!S.motorPronto) aviso('Os dados serão lidos assim que o motor estiver pronto.');
  await carregarNoMotor(id, { texto, fonte, ficheiro });
  mostrarVista('analise');
}

// Livro com várias folhas: pergunta qual se quer analisar.
function escolherFolha(tabelas, nome) {
  return new Promise((resolver) => {
    const dlg = $('#dlgFolha');
    $('#folhaLivro').textContent = nome;
    $('#listaFolhas').innerHTML = tabelas.map((x, i) => `<li><button type="button" class="cat-abrir" data-i="${i}">
      <span class="cat-titulo">${esc(x.nome)}</span>
      <span class="cat-meta"><span>${fmtInt(x.t.linhas.length)} linhas</span> <span>${fmtInt(x.t.colunas.length)} colunas</span> <span>${esc(x.t.colunas.slice(0, 4).join(', '))}${x.t.colunas.length > 4 ? '…' : ''}</span></span></button></li>`).join('');
    let escolha = null;
    const clique = (e) => { const b = e.target.closest('[data-i]'); if (b) { escolha = tabelas[Number(b.dataset.i)]; dlg.close(); } };
    $('#listaFolhas').addEventListener('click', clique);
    dlg.addEventListener('close', () => { $('#listaFolhas').removeEventListener('click', clique); resolver(escolha); }, { once: true });
    dlg.showModal();
  });
}

// ---------------------------------------------------------------- dados guardados
// Os conjuntos que a pessoa introduz (ficheiros, dados colados ou escritos, folhas de trabalho) guardam-se no perfil da
// conta, na conta da página ou no navegador (dados-guardados.js). Os guardados entram no catálogo, em «Os meus dados»,
// antes de serem lidos (só com o resumo); ao abrir um, lê-se o conteúdo e repetem-se as operações sobre os dados. Um
// conjunto aberto de lá fica ligado ao que está guardado: «Guardar alterações» substitui a versão guardada.
const GUARD = { lugares: null, itens: new Map(), ocupado: false };
const eDadosDoUtilizador = (e) => !!(e && e.texto && (e.guardado || classeDe(e) === MEUS_DADOS));
const opsTexto = (id) => JSON.stringify(S.operacoes[id] || []);
const idGuardado = (lugar, id) => `guardado-${lugar[0]}-${String(id).replace(/[^A-Za-z0-9]/g, '').slice(0, 12)}`;
const ligadoA = (lugar, id) => S.catalogo.find((e) => e.guardado && e.guardado.lugar === lugar && e.guardado.id === id) || null;

function dataHoraCurta(iso) {
  const d = new Date(iso || '');
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getDate()} de ${MESES_NOME[d.getMonth()]} de ${d.getFullYear()}, ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function tamanhoLegivel(b) {
  if (!b) return '';
  if (b < 1024 * 1024) return `${fmtInt(Math.max(1, Math.round(b / 1024)))} kB`;
  return `${fmtNum(b / 1024 / 1024, 1)} MB`;
}

// 'nao' (não guardado), 'guardado' (igual ao que está guardado) ou 'alterado'.
function estadoGuardado(ent) {
  const g = ent && ent.guardado;
  if (!g) return 'nao';
  if (!ent.texto) return 'guardado';
  return g.texto === ent.texto && g.ops === opsTexto(ent.id) ? 'guardado' : 'alterado';
}

// Por baixo do nome do conjunto, no painel «Dados».
function htmlGuardarConjunto(e) {
  const ent = S.catalogo.find((x) => x.id === e.id) || e;
  if (!eDadosDoUtilizador(ent)) return '';
  const est = estadoGuardado(ent);
  if (est === 'nao') {
    return `<div class="conj-guardar"><p>Estes dados só existem nesta sessão.</p><button type="button" class="secundario mini" data-guardar-dados>Guardar dados</button></div>`;
  }
  const g = ent.guardado;
  const onde = (LUGARES[g.lugar] || {}).texto || '';
  if (est === 'alterado') {
    return `<div class="conj-guardar alterado"><p>Tem alterações por guardar ${esc(onde)}.</p><button type="button" class="primario mini" data-guardar-dados>Guardar alterações</button></div>`;
  }
  const quando = dataHoraCurta(g.em);
  return `<div class="conj-guardar guardado"><p>Guardados ${esc(onde)}${quando ? `, em ${esc(quando)}` : ''}.</p><button type="button" class="ligacao" data-ver-guardados>Dados guardados</button></div>`;
}

// Resumo que acompanha cada conjunto guardado: deixa listá-lo e pesquisá-lo no catálogo antes de o ler.
function resumoDados(ent) {
  const vs = variaveisDoConjunto(ent).slice(0, 300);
  const variaveis = {}, periodos = {};
  for (const v of vs) {
    variaveis[v.nome] = String(v.rotulo || v.nome).slice(0, 120);
    if (v.periodo) periodos[v.nome] = v.periodo;
  }
  const activo = S.conjunto === ent.id && S.resumo;
  let r = { frequencia: ent.frequencia || (activo ? S.resumo.frequencia : null) || null,
    fonte: String((activo && S.entrada.fonte) || ent.fonte || '').slice(0, 300), variaveis, periodos };
  if (JSON.stringify(r).length > 50000) r = { ...r, periodos: {} };
  if (JSON.stringify(r).length > 50000) r = { ...r, variaveis: {} };
  return r;
}

function conteudoDados(ent, { titulo, descricao }) {
  const { _periodos, guardado, periodos, id, ...resto } = ent;
  const act = S.entrada && S.entrada.id === ent.id ? S.entrada : {};
  const conjunto = { ...resto, titulo, fonte: act.fonte || ent.fonte || '', variaveis: { ...(ent.variaveis || {}), ...(act.variaveis || {}) } };
  const activo = S.conjunto === ent.id && S.resumo;
  const nNum = activo ? S.resumo.colunas.filter((c) => c.tipo === 'numérica').length : variaveisDoConjunto(ent).length;
  const nLin = activo ? S.resumo.linhas : Math.max(0, ent.texto.split('\n').filter((l) => l.trim()).length - 1);
  return {
    conteudo: { formato: 'beta-dados', versao: 1, app: CONFIG.versao, guardado: new Date().toISOString(), titulo, descricao, conjunto,
      operacoes: JSON.parse(JSON.stringify(S.operacoes[ent.id] || [])) },
    meta: { titulo, descricao, n_variaveis: nNum, n_linhas: nLin, resumo: resumoDados(ent) },
  };
}

// Entrada do catálogo de um conjunto guardado que ainda não foi lido.
function marcadorGuardado(item) {
  const r = item.resumo || {};
  return { id: idGuardado(item.lugar, item.id), titulo: item.titulo, grupo: 'Dados guardados', origem: 'guardado', texto: null, ficheiro: null,
    fonte: r.fonte || 'Dados guardados pelo utilizador', variaveis: r.variaveis || {}, periodos: r.periodos || {}, frequencia: r.frequencia || null,
    nota: item.descricao || null, guardado: { lugar: item.lugar, id: item.id, em: item.actualizado || null, descricao: item.descricao || '' } };
}

// Acerta o catálogo com a lista de um lugar: entram os que faltam, saem os marcadores dos que já não estão guardados.
function juntarGuardadosAoCatalogo(lugar, itens) {
  const vistos = new Set(itens.map((x) => x.id));
  S.catalogo = S.catalogo.filter((e) => !(e.guardado && e.guardado.lugar === lugar && !e.texto && !vistos.has(e.guardado.id)));
  for (const e of S.catalogo) {
    if (e.guardado && e.guardado.lugar === lugar && e.texto && !vistos.has(e.guardado.id)) {
      delete e.guardado;
      if (S.entrada && S.entrada.id === e.id) delete S.entrada.guardado;
    }
  }
  for (const it of itens) {
    const ja = ligadoA(lugar, it.id);
    if (!ja) { S.catalogo.push(marcadorGuardado({ ...it, lugar })); continue; }
    if (!ja.texto) { const id = ja.id; Object.assign(ja, marcadorGuardado({ ...it, lugar }), { id }); }
  }
}

async function recarregarLugar(lugar) {
  try {
    const itens = await listarGuardados(lugar);
    GUARD.itens.set(lugar, itens);
    juntarGuardadosAoCatalogo(lugar, itens);
  } catch (e) {
    console.warn(e);
    return e;
  }
  return null;
}

// Arranque e mudança de conta: lista os dados guardados em cada lugar que esta vista consegue ler.
async function carregarGuardados() {
  const lugares = await lugaresDisponiveis({ espera: 60000, paraLer: true });
  GUARD.lugares = lugares.filter((l) => l !== 'navegador' || !lugares.includes('conta'));
  for (const l of lugares) await recarregarLugar(l);
  actualizarNotaDados();
  if ($('#dlgCatalogo').open) redesenharBases();
  if ($('#dlgGuardados').open) renderListaGuardados(false);
  if (S.resumo && S.entrada) renderDados();
}

// O texto do painel «Dados» diz para onde podem ir os dados, conforme a vista.
function actualizarNotaDados() {
  const el = $('#notaDadosPrivacidade');
  if (!el) return;
  const l = GUARD.lugares || [];
  const fora = l.includes('perfil') ? 'no seu perfil' : l.includes('conta') ? 'na sua conta' : null;
  el.textContent = `Junte aqui variáveis de várias bases, uma a uma. Os ficheiros CSV ou Excel, também arrastados para este painel, são lidos neste navegador${fora ? ` e só saem dele se os guardar ${fora}` : ' e não saem dele'}.`;
}

// Lê o conteúdo de um conjunto guardado e prepara a entrada do catálogo para abrir (com as operações sobre os dados).
async function materializarGuardado(ent) {
  if (ent.texto) return ent;
  const g = ent.guardado;
  if (!g) throw new Error('Estes dados não estão guardados.');
  if (!ent.aLer) {
    ent.aLer = (async () => {
      const c = await lerGuardado(g.lugar, g.id);
      const base = c.conjunto;
      const ops = Array.isArray(c.operacoes) ? c.operacoes : [];
      const id = ent.id;
      for (const k of Object.keys(ent)) delete ent[k];
      Object.assign(ent, { ...base, id, titulo: c.titulo || base.titulo || 'Dados guardados', ficheiro: null, ficheiroBase: base.ficheiroBase || `${id}.csv` });
      if (!ent.grupo || ent.grupo === 'Dados guardados') ent.grupo = 'Ficheiros carregados';
      S.operacoes[id] = JSON.parse(JSON.stringify(ops));
      ent.guardado = { lugar: g.lugar, id: g.id, em: g.em || c.guardado || null, descricao: c.descricao || '', texto: ent.texto, ops: opsTexto(id) };
      delete S.partes[id];
      return ent;
    })();
  }
  const p = ent.aLer;
  try { return await p; } finally { if (ent.aLer === p) delete ent.aLer; }
}

// Abre um conjunto do catálogo e espera que fique na folha.
async function abrirConjuntoEsperar(id) {
  const ent = S.catalogo.find((x) => x.id === id);
  if (!ent) return;
  if (ent.guardado && !ent.texto) await materializarGuardado(ent);
  if (ent.texto) {
    S.conjunto = ent.id;
    S.entrada = { ...ent };
    S.resultado = null;
    await carregarNoMotor(ent.id, { texto: ent.texto, fonte: ent.fonte, ficheiro: ent.ficheiroBase });
  } else await escolherConjunto(id);
}

async function guardarConjunto(ent, { titulo, descricao = '', lugar, id = null }) {
  if (GUARD.ocupado) throw new Error('Já está a guardar dados. Espere um momento.');
  GUARD.ocupado = true;
  try {
    const texto = ent.texto;
    const ops = opsTexto(ent.id);
    const { conteudo, meta } = conteudoDados(ent, { titulo, descricao });
    const item = await guardarDados(lugar, { id, conteudo, meta });
    ent.titulo = titulo;
    ent.guardado = { lugar, id: item.id, em: item.actualizado || new Date().toISOString(), descricao, texto, ops };
    if (S.entrada && S.entrada.id === ent.id) { S.entrada.titulo = titulo; S.entrada.guardado = ent.guardado; }
    return item;
  } finally {
    GUARD.ocupado = false;
  }
}

// «Guardar dados» (primeira vez: pergunta o nome e o lugar) ou «Guardar alterações» (substitui a versão guardada).
async function guardarDadosActivos(botao = null) {
  const ent = S.catalogo.find((e) => e.id === S.conjunto);
  if (!eDadosDoUtilizador(ent)) { abrirGuardados(); return null; }
  if (estadoGuardado(ent) !== 'alterado') { abrirGuardados({ guardar: true }); return null; }
  const g = ent.guardado;
  const antes = botao ? botao.textContent : '';
  if (botao) { botao.disabled = true; botao.textContent = 'A guardar…'; }
  try {
    const item = await guardarConjunto(ent, { titulo: ent.titulo, descricao: g.descricao || '', lugar: g.lugar, id: g.id });
    aviso(`Alterações guardadas ${LUGARES[g.lugar].texto}: «${ent.titulo}».`);
    await recarregarLugar(g.lugar);
    return item;
  } catch (e) {
    aviso(e.message, 'erro');
    return null;
  } finally {
    if (botao && botao.isConnected) { botao.disabled = false; botao.textContent = antes; }
    renderDados();
  }
}

async function abrirGuardados({ guardar = false } = {}) {
  const dlg = $('#dlgGuardados');
  if (!dlg.open) dlg.showModal();
  const pronto = prepararFormGuardados();
  renderListaGuardados(true);
  await pronto;
  const f = $('#fGuardarDados');
  if (guardar && !$('#guardarDadosCampos').hidden) { f.elements.titulo.focus(); f.elements.titulo.select(); }
}

async function prepararFormGuardados() {
  const f = $('#fGuardarDados');
  const campos = $('#guardarDadosCampos');
  const info = $('#guardarDadosInfo');
  const ent = S.catalogo.find((e) => e.id === S.conjunto);
  $('#guardarDadosErro').hidden = true;
  if (!eDadosDoUtilizador(ent)) {
    campos.hidden = true;
    info.textContent = ent
      ? `«${ent.titulo}» é uma base do catálogo, sempre disponível no Beta. Guardam-se os dados que introduz: ficheiros importados, dados colados ou escritos e folhas de trabalho, onde pode juntar variáveis de várias bases.`
      : 'Abra ou introduza dados para os guardar.';
    return;
  }
  const g = ent.guardado;
  campos.hidden = false;
  // Um ficheiro importado sugere o nome sem a extensão («inquerito.csv» → «inquerito»).
  f.elements.titulo.value = g ? ent.titulo || '' : String(ent.titulo || '').replace(/\.(csv|tsv|txt|xlsx|xlsm|xls)$/i, '');
  f.elements.descricao.value = g ? g.descricao || '' : '';
  $('#guardarOnde').hidden = true;
  $('#btGuardarDadosAgora').textContent = g ? 'Guardar alterações' : 'Guardar dados';
  $('#btGuardarDadosNovo').hidden = !g;
  info.textContent = 'A verificar onde pode guardar…';
  const lugares = await lugaresDisponiveis();
  GUARD.lugares = lugares;
  if (!lugares.length && !g) {
    campos.hidden = true;
    info.textContent = 'Esta vista não permite guardar dados. Guarde um projecto em ficheiro, no menu «Projecto», para levar os dados consigo.';
    return;
  }
  if (g) {
    const quando = dataHoraCurta(g.em);
    info.textContent = `Estes dados estão guardados ${LUGARES[g.lugar].texto}${quando ? ` desde ${quando}` : ''}. «Guardar alterações» substitui a versão guardada; «Guardar como novos» deixa-a como está.`;
    return;
  }
  $('#guardarOndeOpcoes').innerHTML = lugares.map((l, i) => `<label class="opcao-lugar"><input type="radio" name="lugar" value="${esc(l)}"${i === 0 ? ' checked' : ''}>
    <span><strong>${esc(LUGARES[l].nome)}</strong><span>${esc(LUGARES[l].desc)}</span></span></label>`).join('');
  $('#guardarOnde').hidden = lugares.length < 2;
  info.textContent = lugares.length === 1
    ? `Dê um nome aos dados. Guardam-se ${LUGARES[lugares[0]].texto}, com as variáveis criadas e a fonte indicada. ${LUGARES[lugares[0]].desc}`
    : 'Dê um nome aos dados e escolha onde os guardar. Guardam-se com as variáveis criadas e a fonte indicada.';
}

async function enviarGuardarDados(novo) {
  const f = $('#fGuardarDados');
  const ent = S.catalogo.find((x) => x.id === S.conjunto);
  if (!eDadosDoUtilizador(ent)) return;
  const titulo = f.elements.titulo.value.trim().slice(0, 160);
  if (!titulo) { f.elements.titulo.focus(); return; }
  const descricao = f.elements.descricao.value.trim().slice(0, 300);
  const g = ent.guardado;
  const escolhido = (f.querySelector('input[name=lugar]:checked') || {}).value || (GUARD.lugares || [])[0];
  const lugar = g ? g.lugar : escolhido;
  if (!lugar) return;
  const b = novo ? $('#btGuardarDadosNovo') : $('#btGuardarDadosAgora');
  const antes = b.textContent;
  b.disabled = true;
  b.textContent = 'A guardar…';
  $('#guardarDadosErro').hidden = true;
  try {
    await guardarConjunto(ent, { titulo, descricao, lugar, id: g && !novo ? g.id : null });
    aviso(`Dados «${titulo}» ${g && !novo ? 'actualizados' : 'guardados'} ${LUGARES[lugar].texto}.`);
    renderDados();
    await recarregarLugar(lugar);
    if ($('#dlgCatalogo').open) redesenharBases();
    await prepararFormGuardados();
    await renderListaGuardados(false);
  } catch (err) {
    const el = $('#guardarDadosErro');
    el.textContent = err.message || 'Não foi possível guardar os dados.';
    el.hidden = false;
  } finally {
    b.disabled = false;
    if (b.textContent === 'A guardar…') b.textContent = antes;
  }
}

function itemGuardadoHtml(lugar, it) {
  const ent = ligadoA(lugar, it.id);
  const aberto = !!ent && ent.id === S.conjunto;
  const alterado = !!ent && estadoGuardado(ent) === 'alterado';
  const nv = Number(it.n_variaveis) || 0, nl = Number(it.n_linhas) || 0;
  const freq = it.resumo && it.resumo.frequencia;
  const meta = [nv ? `${fmtInt(nv)} ${nv === 1 ? 'variável' : 'variáveis'}` : '', nl ? `${fmtInt(nl)} ${nl === 1 ? 'observação' : 'observações'}` : '',
    freq ? maiuscula(freq) : '', tamanhoLegivel(it.tamanho)].filter(Boolean);
  const quando = dataHoraCurta(it.actualizado);
  return `<li class="proj-item${aberto ? ' actual' : ''}">
    <div class="proj-texto"><h3>${esc(it.titulo)}${aberto ? ' <span class="proj-aberto">na folha</span>' : ''}${alterado ? ' <span class="proj-aberto alterado">com alterações</span>' : ''}</h3>
      ${it.descricao ? `<p class="guard-desc">${esc(it.descricao)}</p>` : ''}
      <p class="proj-meta">${meta.map((m) => `<span>${esc(m)}</span>`).join('')}</p>
      ${quando ? `<p class="proj-datas">Guardados em ${esc(quando)}</p>` : ''}</div>
    <div class="proj-accoes">${aberto ? '' : `<button type="button" class="secundario" data-abrir-guardado="${esc(it.id)}" data-lugar="${esc(lugar)}">Abrir</button>`}
      <button type="button" class="mini perigo" data-apagar-guardado="${esc(it.id)}" data-lugar="${esc(lugar)}">Apagar</button></div></li>`;
}

async function renderListaGuardados(recarregar = true) {
  const caixa = $('#listaGuardados');
  const erros = [];
  if (recarregar) {
    caixa.innerHTML = '<p class="ajuda">A carregar os dados guardados…</p>';
    const lugares = await lugaresDisponiveis({ paraLer: true });
    for (const l of lugares) {
      const e = await recarregarLugar(l);
      if (e) erros.push(`${LUGARES[l].nome}: ${e.message}`);
    }
    if ($('#dlgCatalogo').open) redesenharBases();
  }
  const grupos = [...GUARD.itens.entries()].filter(([, l]) => l.length).sort(([a], [b]) => ordemLugares(a, b));
  const errosHtml = erros.map((t) => `<p class="guardar-erro">${esc(t)}</p>`).join('');
  if (!grupos.length) {
    caixa.innerHTML = `${errosHtml}<p class="vazio-projectos">Ainda não guardou dados. Importe um ficheiro, cole ou escreva dados e use «Guardar dados», no painel «Dados», para os voltar a abrir noutra sessão.</p>`;
    return;
  }
  const total = grupos.reduce((s, [, l]) => s + l.length, 0);
  caixa.innerHTML = `${errosHtml}<p class="proj-total">${total === 1 ? 'Um conjunto de dados guardado' : `${fmtInt(total)} conjuntos de dados guardados`}</p>
    ${grupos.map(([lugar, itens]) => `${grupos.length > 1 ? `<h3 class="guard-lugar">${esc(LUGARES[lugar].nome)}</h3>` : ''}<ul class="proj-lista">${itens.map((it) => itemGuardadoHtml(lugar, it)).join('')}</ul>`).join('')}`;
}

async function abrirItemGuardado(lugar, id, botao) {
  let ent = ligadoA(lugar, id);
  if (!ent) {
    const it = (GUARD.itens.get(lugar) || []).find((x) => x.id === id);
    if (!it) return;
    ent = marcadorGuardado({ ...it, lugar });
    S.catalogo.push(ent);
  }
  if (botao) { botao.disabled = true; botao.textContent = 'A abrir…'; }
  try {
    await materializarGuardado(ent);
    $('#dlgGuardados').close();
    fecharCatalogo();
    mostrarArea('analise');
    mostrarVista('dados');
    if (S.conjunto !== ent.id) await abrirConjuntoEsperar(ent.id);
    aviso(`Dados «${ent.titulo}» abertos, com ${S.resumo ? fmtInt(S.resumo.colunas.filter((c) => c.tipo === 'numérica').length) : '0'} variáveis.`);
  } catch (e) {
    aviso(e.message, 'erro');
    if (botao && botao.isConnected) { botao.disabled = false; botao.textContent = 'Abrir'; }
  }
}

async function apagarItemGuardado(lugar, id) {
  await apagarGuardado(lugar, id);
  const ent = ligadoA(lugar, id);
  if (ent) {
    if (!ent.texto) S.catalogo = S.catalogo.filter((e) => e !== ent);
    else {
      delete ent.guardado;
      if (S.entrada && S.entrada.id === ent.id) delete S.entrada.guardado;
    }
  }
  GUARD.itens.set(lugar, (GUARD.itens.get(lugar) || []).filter((x) => x.id !== id));
  if (S.resumo && S.entrada) renderDados();
  if ($('#dlgCatalogo').open) redesenharBases();
}

function ligarGuardados() {
  $('#infoConjunto').addEventListener('click', (e) => {
    const g = e.target.closest('[data-guardar-dados]');
    if (g) { guardarDadosActivos(g); return; }
    if (e.target.closest('[data-ver-guardados]')) abrirGuardados();
  });
  $('#btGuardados').addEventListener('click', () => abrirGuardados());
  const bc = $('#btContaGuardados');
  if (bc) bc.addEventListener('click', () => { $('#menuConta').open = false; abrirGuardados(); });
  $('#fGuardarDados').addEventListener('submit', (e) => { e.preventDefault(); enviarGuardarDados(false); });
  $('#btGuardarDadosNovo').addEventListener('click', () => enviarGuardarDados(true));
  $('#listaGuardados').addEventListener('click', async (e) => {
    const ab = e.target.closest('[data-abrir-guardado]');
    if (ab) { abrirItemGuardado(ab.dataset.lugar, ab.dataset.abrirGuardado, ab); return; }
    const ap = e.target.closest('[data-apagar-guardado]');
    if (!ap) return;
    if (ap.dataset.confirmar !== '1') {
      ap.dataset.confirmar = '1';
      ap.textContent = 'Apagar de vez?';
      ap.classList.add('confirmar');
      setTimeout(() => { if (ap.isConnected) { ap.dataset.confirmar = ''; ap.textContent = 'Apagar'; ap.classList.remove('confirmar'); } }, 4000);
      return;
    }
    ap.disabled = true;
    ap.textContent = 'A apagar…';
    try {
      await apagarItemGuardado(ap.dataset.lugar, ap.dataset.apagarGuardado);
      aviso('Dados guardados apagados.');
      await prepararFormGuardados();
      await renderListaGuardados(false);
    } catch (err) {
      aviso(err.message, 'erro');
      ap.disabled = false;
      ap.textContent = 'Apagar';
      ap.dataset.confirmar = '';
      ap.classList.remove('confirmar');
    }
  });
  // Entrar noutra conta, ou sair, muda os dados guardados no perfil.
  window.addEventListener('beta:conta', (e) => {
    if (e.detail && e.detail.id) carregarGuardados();
    else { GUARD.itens.delete('perfil'); juntarGuardadosAoCatalogo('perfil', []); }
  });
}

// ---------------------------------------------------------------- projectos
// Um projecto guarda os dados do utilizador, as operações sobre os dados, as escolhas dos formulários, o registo das
// análises (com os resultados) e os campos do relatório, num ficheiro que se volta a abrir aqui ou noutro computador.
function projectoActual() {
  const R = S.rel;
  return {
    formato: 'beta-projecto', versao: 1, app: CONFIG.versao, guardado: new Date().toISOString(),
    activo: S.conjunto, titulo: S.entrada ? S.entrada.titulo : '',
    conjuntos: S.catalogo.filter((e) => e.texto).map(({ _periodos, guardado, ...resto }) => resto),
    operacoes: S.operacoes, sel: S.sel, metodo: S.metodo, ultimo: S.ultimo || null, amostra: S.amostra,
    historico: S.historico,
    rel: { titulo: R.titulo, autor: R.autor, instituicao: R.instituicao, objectivo: R.objectivo, figuras: R.figuras, detalhe: R.detalhe, estudos: R.estudos, fora: [...R.fora] },
  };
}

async function guardarProjecto(botao) {
  if (!S.entrada) return;
  const texto = JSON.stringify(projectoActual());
  await descarregar({ nome: nomeFicheiro(`Projecto Beta - ${S.entrada.titulo}`, 'json'), dados: texto, mime: 'application/json', botao });
}

async function abrirProjecto(ficheiro) {
  if (!ficheiro) return;
  let p;
  try { p = JSON.parse(await ficheiro.text()); } catch { p = null; }
  if (!p || p.formato !== 'beta-projecto' || !p.activo) { aviso('Este ficheiro não é um projecto do Beta.', 'erro'); return; }
  esquecerProjectoDoPerfil();
  try { await abrirProjectoObjecto(p); } catch (e) { aviso(e.message, 'erro'); }
}

// Abre um projecto já lido (de um ficheiro ou do perfil da conta).
async function abrirProjectoObjecto(p) {
  if (!p || p.formato !== 'beta-projecto' || !p.activo) throw new Error('O conteúdo guardado não é um projecto do Beta.');
  if (!S.motorPronto) throw new Error('Espere que o motor fique pronto e volte a abrir o projecto.');
  // Os conjuntos do utilizador ganham um nome novo se já houver outro igual nesta sessão.
  const mapa = {};
  for (const c of p.conjuntos || []) {
    if (!c || !c.id || !c.texto) continue;
    let id = c.id;
    while (S.catalogo.some((e) => e.id === id)) id = `${c.id}-${Math.random().toString(36).slice(2, 6)}`;
    mapa[c.id] = id;
    S.catalogo.push({ ...c, id });
  }
  const id = mapa[p.activo] || p.activo;
  const ent = S.catalogo.find((e) => e.id === id);
  if (!ent) throw new Error('O conjunto de dados deste projecto não existe nesta versão do Beta.');
  S.historico = (Array.isArray(p.historico) ? p.historico : []).map((h) => ({ ...h, conjunto: mapa[h.conjunto] || h.conjunto }));
  S.operacoes = { ...S.operacoes };
  for (const [k, v] of Object.entries(p.operacoes || {})) if (Array.isArray(v)) S.operacoes[mapa[k] || k] = v;
  const rel = p.rel || {};
  Object.assign(S.rel, { titulo: rel.titulo || '', autor: rel.autor || '', instituicao: rel.instituicao || '', objectivo: rel.objectivo || '',
    figuras: rel.figuras !== false, detalhe: !!rel.detalhe, estudos: rel.estudos !== false, fora: new Set(rel.fora || []), aGerar: false, feito: null });
  if (p.amostra) S.amostra = { inicio: p.amostra.inicio || '', fim: p.amostra.fim || '' };
  S.restaurar = { id, sel: p.sel || {}, metodo: p.metodo, ultimo: p.ultimo || null };
  renderRegisto();
  abrirConjunto(id);
}

function restaurarSelecao(rest) {
  for (const [m, v] of Object.entries(rest.sel || {})) if (v && typeof v === 'object') S.sel[m] = { ...(S.sel[m] || {}), ...v };
  if (rest.ultimo) S.ultimo = { ...(S.ultimo || {}), ...rest.ultimo };
  if (rest.metodo && METODOS[rest.metodo]) S.metodo = rest.metodo;
}

function renderDados() {
  const r = S.resumo, e = S.entrada;
  if (!r || !e) return;
  const nNum = r.colunas.filter((c) => c.tipo === 'numérica').length;
  const u = e.unidade || {};
  let ficha;
  if (r.estrutura === 'painel' && r.painel) {
    ficha = [['Estrutura', `Painel de ${fmtInt(r.painel.unidades)} ${u.entidades || 'unidades'}`], ['Período', `${r.painel.inicio} a ${r.painel.fim}`],
      ['Observações', fmtInt(r.linhas)], ['Variáveis numéricas', fmtInt(nNum)]];
  } else if (r.estrutura === 'seccional' || (!r.tempo && u.plural)) {
    ficha = [['Estrutura', 'Corte transversal'], ['Unidades', `${fmtInt(r.linhas)} ${u.plural || 'observações'}`], ['Variáveis numéricas', fmtInt(nNum)]];
  } else {
    ficha = [
      ['Período', r.inicio && r.fim ? `${r.inicio} a ${r.fim}` : '—'],
      ['Frequência', e.frequencia || r.frequencia || 'não indicada'],
      ['Observações', fmtInt(r.linhas)],
      ['Variáveis numéricas', fmtInt(nNum)],
    ];
  }
  $('#infoConjunto').innerHTML = `
    <h3 class="conj-titulo">${esc(e.titulo)}</h3>
    ${htmlGuardarConjunto(e)}
    <dl class="ficha">${ficha.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>
    ${htmlFontes(r.fonte || e.fonte || 'por indicar')}
    ${e.nota ? `<details class="conj-nota"><summary>Notas sobre os dados</summary><p>${esc(e.nota)}</p></details>` : ''}
    ${e.origem === 'ficheiro' ? `<form class="form-fonte" id="fFonte"><label for="inFonte">Indique a fonte dos dados</label>
      <div class="linha"><input id="inFonte" name="fonte" maxlength="300" placeholder="Instituição, publicação, quadro" value="${esc(r.fonte && !r.fonte.startsWith('Ficheiro «') ? r.fonte : '')}">
      <button type="submit" class="secundario">Registar</button></div></form>` : ''}`;
  renderListaVariaveis();
  const series = variaveisSeries();
  const fc = $('#fCriar');
  const escolhida = fc.variavel.value;
  fc.variavel.innerHTML = series.map((c) => `<option${c.nome === escolhida ? ' selected' : ''}>${esc(c.nome)}</option>`).join('');
  const tipo = fc.tipo.value;
  fc.tipo.innerHTML = opcoesCriar(tipo);
  camposCriar();
  const fv = $('#fConverter');
  const freqAct = r.tempo ? r.frequencia : null;
  fv.hidden = !['mensal', 'trimestral'].includes(freqAct);
  if (!fv.hidden) {
    const para = fv.para.value;
    fv.para.innerHTML = (freqAct === 'mensal' ? [['trimestral', 'Trimestral'], ['anual', 'Anual']] : [['anual', 'Anual']])
      .map(([v, t]) => `<option value="${v}"${v === para ? ' selected' : ''}>${t}</option>`).join('');
  }
  const rot = r.rotulos || [];
  $('#blocoDummy').hidden = !rot.length;
  if ($('#dlgCatalogo').open) redesenharBases();
  $('#btTendencia').hidden = !r.tempo && !r.local;
  $('#btSazonais').hidden = !['trimestral', 'mensal'].includes(r.frequencia);
  const opc = (sel) => rot.map((x) => `<option${x === sel ? ' selected' : ''}>${esc(x)}</option>`).join('');
  const fd = $('#fDummy');
  fd.inicio.innerHTML = opc(fd.inicio.value || rot[Math.floor(rot.length / 2)]);
  fd.fim.innerHTML = opc(fd.fim.value || rot[rot.length - 1]);
  $$('#pDados .precisa-motor').forEach((b) => { b.disabled = !S.motorPronto || !!r.local; });
  renderSelecao();
}

// Fonte do conjunto; numa folha com várias bases, a lista recolhe-se para a folha de variáveis ficar à vista.
function htmlFontes(fonte) {
  const partes = String(fonte).split(';').map((x) => x.trim()).filter(Boolean);
  if (partes.length <= 2) return `<p class="conj-fonte"><span>Fonte</span>${esc(fonte)}</p>`;
  return `<details class="conj-fonte conj-fontes"><summary><span>Fontes</span>${esc(partes[0])} e mais ${fmtInt(partes.length - 1)}</summary>
    <ul>${partes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>`;
}

// Mostra na folha as variáveis acabadas de acrescentar: a lista desliza até elas e realça-as por momentos.
function mostrarNaFolha(nomes) {
  const itens = $$('#listaVariaveis input').filter((i) => nomes.includes(i.value)).map((i) => i.closest('li'));
  if (!itens.length) return;
  itens[itens.length - 1].scrollIntoView({ block: 'nearest' });
  for (const li of itens) {
    li.classList.remove('acabada');
    void li.offsetWidth;
    li.classList.add('acabada');
    setTimeout(() => li.classList.remove('acabada'), 2600);
  }
}

// Lista de variáveis do painel de dados: cada série numérica pode ser marcada para a análise descritiva.
function partirRotulo(rot) {
  const m = /^(.*?)\s*\(([^()]*)\)\s*$/.exec(rot || '');
  return m ? { nome: m[1], unidade: m[2] } : { nome: rot || '', unidade: '' };
}

const semAcentos = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

function renderListaVariaveis() {
  const r = S.resumo;
  if (!r) return;
  const marcadas = (S.sel.explorar && S.sel.explorar.vars) || [];
  const filtro = semAcentos(S.filtro);
  const itens = r.colunas.filter((c) => !filtro || semAcentos(`${c.nome} ${rotuloVariavel(c.nome)}`).includes(filtro));
  $('#listaVariaveis').innerHTML = itens.map((c) => {
    const rot = rotuloVariavel(c.nome);
    const { nome, unidade } = partirRotulo(rot);
    if (c.tipo !== 'numérica') {
      const etq = c.tipo === 'tempo' ? 'tempo' : c.identificador ? 'identificador' : `texto${c.categorias ? `, ${fmtInt(c.categorias)} categorias` : ''}`;
      const cod = nome && semAcentos(nome) !== semAcentos(c.nome) ? ` <span class="v-cod">${esc(c.nome)}</span>` : '';
      return `<li><div class="v-item fixa"><span class="v-nome">${esc(nome || c.nome)}${cod}</span><span class="etq">${esc(etq)}</span></div></li>`;
    }
    const on = marcadas.includes(c.nome);
    const escrita = !!(((S.entrada && S.entrada.origens) || {})[c.nome] || {}).escrita;
    const intervalo = c.periodo ? textoIntervalo(c.periodo) : '';
    const detalhe = [c.nome, unidade, c.em_falta ? `${fmtInt(c.em_falta)} em falta` : ''].filter(Boolean).join(' · ');
    const etq = c.derivada ? ' <span class="etq nova">criada</span>' : escrita ? ' <span class="etq nova">escrita</span>' : '';
    const titulo = nome || c.nome;
    return `<li class="v-linha"><label class="v-item${on ? ' on' : ''}"><input type="checkbox" value="${esc(c.nome)}"${on ? ' checked' : ''}>`
      + `<span class="v-nome">${esc(titulo)}${etq}</span>`
      + `<span class="v-spark">${sparkline(c.spark || c.valores || [])}</span>`
      + (intervalo ? `<span class="v-periodo">${esc(intervalo)}<span class="oculto">: período com valores</span></span>` : '')
      + `<span class="v-cod">${esc(detalhe)}</span></label>`
      + (r.local ? '' : `<button type="button" class="v-retirar" data-retirar="${esc(c.nome)}" aria-label="Retirar «${esc(titulo)}» da folha" title="Retirar da folha">×</button>`)
      + '</li>';
  }).join('') || '<li class="vazio">Nenhuma variável corresponde à procura.</li>';
  renderSelecao();
}

function renderSelecao() {
  const vars = (S.sel.explorar && S.sel.explorar.vars) || [];
  const barra = $('#barraSel');
  barra.hidden = !vars.length || !S.resumo;
  const n = vars.length;
  $('#nSel').innerHTML = n === 1 ? '<strong>1 variável</strong> marcada' : `<strong>${n} variáveis</strong> marcadas`;
  $('#nSel').title = n === 1 ? 'Estatística descritiva, gráficos e leitura da amostra' : 'Estatística descritiva, matriz de correlação, gráficos e leitura da amostra';
  $('#btAnalisarSel').disabled = !S.motorPronto || !!(S.resumo && S.resumo.local);
}

function marcarVariavel(nome, on) {
  const s = S.sel.explorar || (S.sel.explorar = { vars: [], transf: {} });
  s.vars = on ? [...s.vars.filter((v) => v !== nome), nome] : s.vars.filter((v) => v !== nome);
  const li = $(`#listaVariaveis input[value="${CSS.escape(nome)}"]`);
  if (li) li.closest('.v-item').classList.toggle('on', on);
  renderSelecao();
  if (S.metodo === 'explorar') renderFormulario();
}

function opcoesTransf(atual, comNivel = true) {
  const freq = S.resumo && S.resumo.frequencia;
  return TRANSF.filter(([v]) => (comNivel || v !== 'nivel') && (v !== 'homologa' || freq === 'trimestral' || freq === 'mensal'))
    .map(([v, t]) => `<option value="${v}"${v === (atual || (comNivel ? 'nivel' : 'log')) ? ' selected' : ''}>${esc(t)}</option>`).join('');
}

function opcoesCriar(atual) {
  const r = S.resumo;
  const trat = r && r.tempo ? TRATAMENTOS.filter(([v]) => v !== 'sa' || ['trimestral', 'mensal'].includes(r.frequencia)) : [];
  const opt = ([v, t]) => `<option value="${v}"${v === atual ? ' selected' : ''}>${esc(t)}</option>`;
  return `<optgroup label="Transformações">${opcoesTransf(TRATAMENTOS.some(([v]) => v === atual) ? '' : atual, false)}</optgroup>`
    + (trat.length ? `<optgroup label="Tratamento de séries">${trat.map(opt).join('')}</optgroup>` : '');
}

// Campos extra do tratamento de séries: ano base (índice e deflação) e deflator.
function camposCriar() {
  const fc = $('#fCriar');
  const tipo = fc.tipo.value;
  const r = S.resumo;
  const precisaBase = tipo === 'indice_base' || tipo === 'real';
  $('#criarBase').hidden = !precisaBase;
  $('#criarDeflator').hidden = tipo !== 'real';
  if (precisaBase && r) {
    const rot = r.rotulos || [];
    const anos = [...new Set(rot.map((x) => String(x).slice(0, 4)).filter((a) => /^\d{4}$/.test(a)))];
    const porAno = PERIODOS_ANO[r.frequencia] || 1;
    const completos = anos.filter((a) => rot.filter((x) => String(x).startsWith(a)).length >= porAno);
    const actual = fc.base.value;
    const padrao = actual || (completos.length ? completos[completos.length - 1] : anos[anos.length - 1]);
    const infra = porAno > 1;
    fc.base.innerHTML = (tipo === 'real' ? `<option value=""${!actual ? ' selected' : ''}>Base do próprio índice</option>` : '')
      + anos.map((a) => `<option value="${a}"${a === (tipo === 'real' ? actual : padrao) ? ' selected' : ''}>${a}${infra ? ' (média do ano)' : ''}</option>`).join('');
  }
  if (tipo === 'real' && r) {
    const v = fc.variavel.value;
    const candidatas = variaveisSeries().filter((c) => c.nome !== v);
    const actual = fc.deflator.value;
    const sugerida = candidatas.find((c) => /ipc|deflator|pre[cç]o|cpi|indice_precos/i.test(`${c.nome} ${rotuloVariavel(c.nome)}`));
    const esc0 = actual && candidatas.some((c) => c.nome === actual) ? actual : sugerida ? sugerida.nome : (candidatas[0] || {}).nome;
    fc.deflator.innerHTML = candidatas.map((c) => `<option value="${esc(c.nome)}"${c.nome === esc0 ? ' selected' : ''}>${esc(c.nome)}</option>`).join('');
  }
}

function variaveisSeries() {
  return S.resumo ? S.resumo.colunas.filter((c) => c.tipo === 'numérica') : [];
}
function variaveisRegressao() {
  return S.resumo ? S.resumo.colunas.filter((c) => c.tipo === 'numérica' || (c.tipo === 'tempo' && c.numerica)) : [];
}

function mostrarPreviaLocal() {
  const r = S.resumo;
  if (!r || !r.local) return;
  const vars = (S.sel.explorar && S.sel.explorar.vars) || [];
  let spec = { tipo: 'linhas', titulo: 'Evolução das variáveis', x: r.rotulos, separar: vars.length > 1, fonte: S.entrada.fonte,
    series: vars.map((v) => ({ nome: v, valores: r.colunas.find((c) => c.nome === v).valores })) };
  const id = r.colunas.find((c) => c.tipo === 'texto');
  if (!r.tempo && vars.length && id) {
    const vals = r.colunas.find((c) => c.nome === vars[0]).valores;
    const pares = id.valores.map((n, i) => [String(n), vals[i]]).filter(([, v]) => Number.isFinite(v)).sort((a, b) => b[1] - a[1]).slice(0, 30);
    spec = { tipo: 'ranking', titulo: `${vars[0]}: valores por unidade`, categorias: pares.map((p) => p[0]), valores: pares.map((p) => p[1]),
      fonte: S.entrada.fonte, nota: id.valores.length > 30 ? 'Os 30 valores mais altos.' : null };
  }
  S.mostrado = null;
  $('#resultado').innerHTML = `<article class="cartao-res">
    <header class="res-topo"><div><h2>${esc(S.entrada.titulo)}</h2>
    <p class="res-espec">O motor está a carregar no seu navegador. Os cálculos ficam disponíveis dentro de momentos; a primeira abertura é a mais demorada.</p></div></header>
    ${vars.length ? figuraHtml(spec, 0) : ''}</article>`;
  const fig = $('#resultado .figura');
  if (fig) desenhar(fig, spec);
}

function mostrarFalhaMotor(msg) {
  $('#resultado').innerHTML = `<article class="cartao-res falha"><header class="res-topo"><div>
    <h2>O motor econométrico não carregou</h2><p class="res-espec">O motor corre no seu navegador e precisa de descarregar os seus componentes na primeira abertura. Verifique a ligação à internet e tente de novo.</p></div></header>
    <p class="detalhe-erro">${esc(msg || '')}</p><button type="button" class="primario" data-acao="repetir-motor">Tentar de novo</button></article>`;
}

function mostrarDadosBrutos() {
  const r = S.resumo;
  if (!r) return;
  const tipos = Object.fromEntries(r.colunas.map((c) => [c.nome, c.tipo]));
  const cel = (v, col) => {
    if (v === null || v === undefined || v === '') return '<td class="vazio">—</td>';
    if (typeof v !== 'number') return `<td>${esc(v)}</td>`;
    if (tipos[col] === 'tempo' || Number.isInteger(v)) return `<td class="num">${esc(tipos[col] === 'tempo' ? String(v) : fmtInt(v))}</td>`;
    return `<td class="num">${esc(fmtNum(v))}</td>`;
  };
  const cols = r.previa.colunas;
  S.mostrado = null;
  $('#resultado').innerHTML = `<article class="cartao-res"><header class="res-topo"><div>
    <h2>${esc(S.entrada.titulo)}</h2><p class="res-espec">${r.linhas > 40 ? `Primeiras 40 de ${fmtInt(r.linhas)} linhas.` : `${fmtInt(r.linhas)} linhas.`} As variáveis criadas aparecem no fim.</p></div></header>
    <div class="scroll"><table class="quadro dados"><thead><tr>${cols.map((c) => `<th scope="col">${esc(c)}</th>`).join('')}</tr></thead>
    <tbody>${r.previa.linhas.map((l) => `<tr>${l.map((v, j) => cel(v, cols[j])).join('')}</tr>`).join('')}</tbody></table></div>
    <p class="q-fonte">Fonte: ${esc(r.fonte || S.entrada.fonte || 'por indicar')}.</p></article>`;
  mostrarVista('analise');
}

// ------------------------------------------------------------ formulários
// Nome legível de uma variável, quando o rótulo diz mais do que o código («Brent» para «brent» não diz).
function nomeLegivel(cod) {
  const { nome } = partirRotulo(rotuloVariavel(cod));
  return nome && semAcentos(nome) !== semAcentos(cod) ? nome : '';
}
// O que mostrar de uma variável: o rótulo (ou o código, se não houver) e o código à parte, quando difere.
function nomeEcodigo(cod) {
  const { nome } = partirRotulo(rotuloVariavel(cod));
  const mostrar = nome || cod;
  return { nome: mostrar, cod: semAcentos(mostrar) !== semAcentos(cod) ? cod : '' };
}

function opcoes(lista, escolhida) {
  return lista.map((c) => {
    const { nome, cod } = nomeEcodigo(c.nome);
    return `<option value="${esc(c.nome)}"${c.nome === escolhida ? ' selected' : ''}>${esc(cod ? `${nome} (${cod})` : nome)}</option>`;
  }).join('');
}

const ICO_LUPA = '<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><circle cx="8.5" cy="8.5" r="5.6" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12.7 12.7 17 17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>';
const ICO_MAIS = '<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M10 4v12M4 10h12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';

// Caixas das variáveis de um papel com várias escolhas: o nome legível, o código por baixo e, no fim, o botão que
// procura noutras bases («outras» é o nome do papel, para o título da janela de escolha).
function chips(nome, lista, marcadas, ordem = false, outras = null) {
  return `<div class="chips com-nomes" role="group">${lista.map((c) => {
    const i = marcadas.indexOf(c.nome);
    const nc = nomeEcodigo(c.nome);
    return `<label class="chip${i >= 0 ? ' on' : ''}" title="${esc(rotuloVariavel(c.nome))}"><input type="checkbox" name="${nome}" value="${esc(c.nome)}"${i >= 0 ? ' checked' : ''}>`
      + `<span class="chip-nome">${esc(nc.nome)}</span>${nc.cod ? `<span class="chip-cod">${esc(nc.cod)}</span>` : ''}`
      + `${ordem && i >= 0 ? `<b class="ordem" aria-label="posição ${i + 1}">${i + 1}</b>` : ''}</label>`;
  }).join('')}${outras ? `<button type="button" class="bt-outras" data-outras="${nome}" data-rotulo="${esc(outras)}">${ICO_MAIS} Acrescentar de outra base</button>` : ''}</div>`;
}

function selTransf(v, atual) {
  return `<select class="transf" data-var="${esc(v)}">${opcoesTransf(atual)}</select>`;
}

// Um papel de uma só variável: a lista da folha e o botão que procura em todas as bases.
function campoVar(rotulo, nome, lista, valor, transf) {
  const id = `campo-${nome}`;
  return `<div class="campo-var"><div class="campo-papel"><label class="rot-papel" for="${id}">${esc(rotulo)}</label>
    <div class="papel-linha"><select id="${id}" name="${nome}">${opcoes(lista, valor)}</select>
    <button type="button" class="bt-outras" data-outras="${nome}" data-rotulo="${esc(rotulo)}" aria-label="${esc(rotulo)}: procurar em todas as bases">${ICO_LUPA} Todas as bases</button></div></div>
    <label>Transformação${selTransf(valor, (transf || {})[valor])}</label></div>`;
}

function linhasTransf(vars, transf) {
  if (!vars.length) return '';
  return `<div class="transf-lista"><p class="transf-titulo">Transformações</p>${vars.map((v) => {
    const nome = partirRotulo(rotuloVariavel(v)).nome;
    return `<label class="transf-linha"><span>${nome ? `<span class="t-nome">${esc(nome)}</span><span class="t-cod">${esc(v)}</span>` : `<span class="t-nome">${esc(v)}</span>`}</span>${selTransf(v, (transf || {})[v])}</label>`;
  }).join('')}</div>`;
}

function campoAmostra() {
  const rot = S.resumo && S.resumo.rotulos;
  if (!rot || !rot.length) return '';
  const op = (sel, padrao) => rot.map((r) => `<option${r === (sel || padrao) ? ' selected' : ''}>${esc(r)}</option>`).join('');
  return `<div class="campos amostra"><label>Amostra: início<select name="amostra_inicio">${op(S.amostra.inicio, rot[0])}</select></label>
    <label>Amostra: fim<select name="amostra_fim">${op(S.amostra.fim, rot[rot.length - 1])}</select></label></div>`;
}

function testesDisponiveis() {
  const temTempo = !!(S.resumo && S.resumo.rotulos && S.resumo.rotulos.length);
  const nTexto = variaveisTexto().length, nCat = variaveisTexto(12).length;
  return Object.entries(TESTES).filter(([, t]) => (!t.tempo || temTempo) && (!t.categoricas || nCat >= 2) && (!t.grupos || temTempo || nTexto >= 1));
}

function formInferencia(s, series) {
  const testes = testesDisponiveis();
  if (!testes.some(([k]) => k === s.teste)) s.teste = 'media';
  const texto = variaveisTexto();
  const rot = (S.resumo && S.resumo.rotulos) || [];
  const alt = `<label>Hipótese alternativa<select name="alternativa">${[['bilateral', 'Diferente (bilateral)'], ['maior', 'Maior (unilateral)'], ['menor', 'Menor (unilateral)']]
    .map(([v, t]) => `<option value="${v}"${s.alternativa === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`;
  const alfa = `<label>Nível de significância<select name="alfa">${[['0.01', '1%'], ['0.05', '5%'], ['0.1', '10%']]
    .map(([v, t]) => `<option value="${v}"${s.alfa === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`;
  const corte = (i, rotulo) => `<label>${rotulo}<select name="corte${i}"><option value="">—</option>${rot.slice(1)
    .map((r) => `<option${s.cortes[i] === r ? ' selected' : ''}>${esc(r)}</option>`).join('')}</select></label>`;
  let campos = '';
  if (s.teste === 'media') {
    campos = campoVar('Variável', 'variavel', series, s.variavel, s.transf) +
      `<div class="campos"><label>Valor de referência (μ0)<input type="number" step="any" name="valor" value="${esc(s.valor)}" inputmode="decimal"></label>${alt}${alfa}</div>`;
  } else if (s.teste === 'periodos') {
    campos = campoVar('Variável', 'variavel', series, s.variavel, s.transf) + `<div class="campos">${corte(0, 'O 2.º período começa em')}${alt}${alfa}</div>`;
  } else if (s.teste === 'duas_variaveis') {
    campos = campoVar('Variável A', 'var_a', series, s.variaveis[0], s.transf) + campoVar('Variável B', 'var_b', series, s.variaveis[1], s.transf) +
      `<label class="caixa"><input type="checkbox" name="emparelhado"${s.emparelhado ? ' checked' : ''}> Emparelhar por período (as duas variáveis referem-se aos mesmos períodos)</label>
      <div class="campos">${alt}${alfa}</div>`;
  } else if (s.teste === 'anova') {
    const porPeriodos = !s.grupo && rot.length;
    campos = campoVar('Variável', 'variavel', series, s.variavel, s.transf) +
      (texto.length ? `<div class="campos"><label>Grupos<select name="grupo">${rot.length ? '<option value="">Períodos, definidos pelos cortes</option>' : ''}${texto
        .map((c) => `<option${s.grupo === c.nome ? ' selected' : ''}>${esc(c.nome)}</option>`).join('')}</select></label></div>` : '') +
      (porPeriodos ? `<div class="campos">${corte(0, 'O 2.º período começa em')}${corte(1, 'O 3.º período começa em')}${corte(2, 'O 4.º período começa em')}</div>` : '') +
      `<div class="campos">${alfa}</div>`;
  } else if (s.teste === 'correlacao') {
    campos = `<fieldset><legend>Variáveis (duas ou mais)</legend>${chips('variaveis', series, s.variaveis, false, 'variáveis')}</fieldset>${linhasTransf(s.variaveis, s.transf)}<div class="campos">${alfa}</div>`;
  } else if (s.teste === 'normalidade') {
    campos = campoVar('Variável', 'variavel', series, s.variavel, s.transf);
  } else if (s.teste === 'quiquadrado') {
    const cat = variaveisTexto(12);
    campos = `<div class="campos"><label>Variável A<select name="cat_a">${opcoes(cat, s.categoricas[0])}</select></label>
      <label>Variável B<select name="cat_b">${opcoes(cat, s.categoricas[1])}</select></label>${alfa}</div>`;
  }
  return `<div class="campos"><label>Teste<select name="teste">${testes.map(([k, t]) => `<option value="${k}"${k === s.teste ? ' selected' : ''}>${esc(t.nome)}</option>`).join('')}</select></label></div>
    <p class="ajuda-metodo ajuda-teste">${esc(TESTES[s.teste].ajuda)}</p>${campos}`;
}

// Duas camadas de navegação: as secções do Beta e, dentro de cada uma, os métodos.
function renderNavegacao() {
  const sec = SECAO_DE[S.metodo] || 'dados';
  S.ultimo = { ...(S.ultimo || {}), [sec]: S.metodo };
  $$('#seccoes [role=tab]').forEach((b) => {
    const on = b.dataset.seccao === sec;
    b.setAttribute('aria-selected', String(on));
    b.tabIndex = on ? 0 : -1;
  });
  document.body.dataset.seccao = sec;
  const pills = $('#metodos');
  const grupo = SECOES.find((x) => x.id === sec);
  if (!grupo || grupo.metodos.length < 2) { pills.hidden = true; pills.innerHTML = ''; marcarCiclo(); return; }
  const indisp = semTempo();
  pills.hidden = false;
  pills.setAttribute('aria-label', `Métodos: ${grupo.nome}`);
  pills.innerHTML = grupo.metodos.map((m) => {
    const on = m === S.metodo, fora = indisp && SO_TEMPO.has(m), foraP = m === 'painel' && semPainel();
    return `<button type="button" role="tab" data-metodo="${m}" aria-controls="fMetodo" aria-selected="${on}" tabindex="${on ? 0 : -1}"`
      + `${fora ? ' data-indisponivel title="Só para séries temporais"' : foraP ? ' data-indisponivel title="Só para dados em painel"' : ''}>${esc(METODOS[m].nome)}</button>`;
  }).join('');
  marcarCiclo();
}

function irPara(metodo) {
  S.metodo = metodo;
  renderFormulario();
}

// O dashboard é criado na primeira utilização, quando o motor e o estado já existem.
let Dash = null;
function dash() {
  if (!Dash) Dash = criarDashboard({ S, Motor, aviso, descarregar, nomeFicheiro, chips, cabecaMetodo, campoAmostra, variaveisSeries });
  return Dash;
}
function formDashboard() {
  setTimeout(() => dash().render(), 0);
  return dash().form();
}

const ICO_TACA = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 4.5h8v4.2a4 4 0 0 1-8 0z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M8 6.5H5.2a2.6 2.6 0 0 0 2.9 3.4M16 6.5h2.8a2.6 2.6 0 0 1-2.9 3.4M12 12.7v3.3M8.5 19.5h7M9.8 16h4.4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';

// Cabeça do método: a explicação, o manual e o percurso do método nos Desafios.
function cabecaMetodo(m) {
  const man = m.manual ? `<button type="button" class="ligacao manual" data-acao="manual" data-manual="${m.manual}">Manual de apoio (PDF)</button>` : '';
  const pc = percursoDoMetodo(S.metodo);
  const quiz = pc ? `<button type="button" class="ir-percurso" data-percurso="${pc}" title="Abre nos Desafios o percurso deste método">${ICO_TACA} Testar conhecimentos</button>` : '';
  return `<div class="cabeca-metodo"><p class="ajuda-metodo">${esc(m.ajuda)}</p>${man || quiz ? `<span class="cabeca-ligacoes">${man}${quiz}</span>` : ''}</div>`;
}

function renderFormulario() {
  const f = $('#fMetodo');
  if (!f) return;
  const indisp = semTempo();
  renderNavegacao();
  document.body.classList.toggle('em-dashboard', S.metodo === 'dashboard');
  if (!S.resumo || !S.sel.mqo) { f.innerHTML = ''; return; }
  if (S.metodo === 'relatorio') { f.innerHTML = formRelatorio(); return; }
  if (S.metodo === 'dashboard') { f.innerHTML = formDashboard(); return; }
  if (indisp && SO_TEMPO.has(S.metodo)) {
    f.innerHTML = `${cabecaMetodo(METODOS[S.metodo])}
      <div class="aviso-metodo" role="note"><p><strong>Este passo não se aplica a este conjunto.</strong> ${esc(METODOS[S.metodo].nome)} trabalha com séries
      ordenadas no tempo, e «${esc(S.entrada ? S.entrada.titulo : '')}» é ${esc(estruturaTexto())}. Use a Descritiva, a Inferência e a Regressão, ou escolha
      um conjunto com uma coluna de tempo (ano, trimestre ou mês).</p></div>`;
    return;
  }
  if (S.metodo === 'painel' && semPainel()) {
    f.innerHTML = `${cabecaMetodo(METODOS.painel)}
      <div class="aviso-metodo" role="note"><p><strong>Este passo pede dados em painel.</strong> Os modelos de painel trabalham com várias unidades
      observadas em vários períodos, e «${esc(S.entrada ? S.entrada.titulo : '')}» é ${esc(S.resumo.estrutura === 'temporal' ? 'uma série temporal' : estruturaTexto())}.
      Escolha um conjunto em painel, como o PIB por província de 2015 a 2025, ou use a regressão linear.</p></div>`;
    return;
  }
  const m = METODOS[S.metodo], sel = S.sel;
  const series = variaveisSeries(), regress = variaveisRegressao();
  let corpo = '';
  if (S.metodo === 'explorar') {
    const s = sel.explorar;
    if (S.chipsAbertos === undefined) S.chipsAbertos = series.length <= 12;
    corpo = `<details class="escolha-vars"${S.chipsAbertos ? ' open' : ''}><summary>Variáveis: <strong>${s.vars.length} de ${series.length}</strong> marcadas`
      + `<span class="oculto"> (também pode marcá-las na lista do painel de dados)</span></summary>${chips('variaveis', series, s.vars, false, 'variáveis')}</details>${linhasTransf(s.vars, s.transf)}`;
  } else if (S.metodo === 'inferencia') {
    corpo = formInferencia(sel.inferencia, series);
  } else if (S.metodo === 'mqo') {
    const s = sel.mqo;
    corpo = `${campoVar('Variável dependente', 'y', series, s.y, s.transf)}
      <fieldset><legend>Variáveis explicativas</legend>${chips('xs', regress.filter((c) => c.nome !== s.y), s.xs, false, 'variáveis explicativas')}</fieldset>
      ${linhasTransf(s.xs, s.transf)}
      <div class="campos"><label>Erros-padrão<select name="erros">
        <option value="HC1"${s.erros === 'HC1' ? ' selected' : ''}>Robustos à heterocedasticidade (HC1)</option>
        ${S.resumo.estrutura === 'painel' ? `<option value="cluster"${s.erros === 'cluster' ? ' selected' : ''}>Agrupados por unidade (painel)</option>` : ''}
        ${!S.resumo.estrutura || S.resumo.estrutura === 'temporal' ? `<option value="HAC"${s.erros === 'HAC' ? ' selected' : ''}>Robustos também à autocorrelação (HAC)</option>` : ''}
        <option value="nonrobust"${s.erros === 'nonrobust' ? ' selected' : ''}>Habituais</option></select></label></div>
      <label class="caixa"><input type="checkbox" name="constante"${s.constante ? ' checked' : ''}> Incluir constante</label>`;
  } else if (S.metodo === 'raiz') {
    const s = sel.raiz;
    corpo = `${campoVar('Série', 'variavel', series, s.variavel, s.transf)}
      <div class="campos"><label>Termos determinísticos<select name="regressao"><option value="c"${s.regressao === 'c' ? ' selected' : ''}>Constante</option>
      <option value="ct"${s.regressao === 'ct' ? ' selected' : ''}>Constante e tendência</option></select></label></div>`;
  } else if (S.metodo === 'arima') {
    const s = sel.arima;
    corpo = `${campoVar('Série', 'variavel', series, s.variavel, s.transf)}
      <div class="campos"><label>Períodos a prever<input type="number" name="passos" min="1" max="24" value="${esc(s.passos)}" inputmode="numeric"></label></div>
      <label class="caixa"><input type="checkbox" name="automatico"${s.automatico ? ' checked' : ''}> Escolher a ordem automaticamente (testes de raiz unitária e AIC)</label>
      <div class="campos ordem-arima"${s.automatico ? ' hidden' : ''}>
        <label>p (AR)<input type="number" name="p" min="0" max="4" value="${esc(s.p)}" inputmode="numeric"></label>
        <label>d (diferenças)<input type="number" name="d" min="0" max="2" value="${esc(s.d)}" placeholder="pelos testes" inputmode="numeric"></label>
        <label>q (MA)<input type="number" name="q" min="0" max="4" value="${esc(s.q)}" inputmode="numeric"></label></div>`;
  } else if (S.metodo === 'var') {
    const s = sel.var;
    corpo = `<fieldset><legend>Variáveis, pela ordem de entrada (a ordem define a identificação dos choques)</legend>${chips('variaveis', series, s.variaveis, true, 'variáveis')}</fieldset>
      <label class="caixa caixa-destaque"><input type="checkbox" name="estacionar"${s.estacionar !== false ? ' checked' : ''}> <span><strong>Tornar as séries estacionárias automaticamente</strong>
        <span class="ajuda-linha">Testa cada série (ADF e KPSS) e usa a taxa de crescimento ou as diferenças quando há raiz unitária. O relatório diz o que foi feito a cada uma.</span></span></label>
      ${linhasTransf(s.variaveis, s.transf)}
      <div class="campos"><label>Critério para os desfasamentos<select name="criterio">
        ${['aic', 'bic', 'hqic'].map((c) => `<option value="${c}"${s.criterio === c ? ' selected' : ''}>${c.toUpperCase()}</option>`).join('')}</select></label>
      <label>Máximo de desfasamentos<input type="number" name="max_lags" min="1" max="12" value="${esc(s.max_lags)}" placeholder="automático" inputmode="numeric"></label>
      <label>Períodos a prever<input type="number" name="passos" min="1" max="24" value="${esc(s.passos)}" inputmode="numeric"></label></div>`;
  } else if (S.metodo === 'medias_moveis') {
    const s = sel.medias_moveis;
    corpo = `${campoVar('Série', 'variavel', series, s.variavel, s.transf)}
      <div class="campos"><label>Janela (períodos)<select name="janela"><option value="auto"${s.janela === 'auto' ? ' selected' : ''}>Automática (menor erro a um passo)</option>
        ${[2, 3, 4, 5, 6, 8, 12].map((k) => `<option value="${k}"${String(s.janela) === String(k) ? ' selected' : ''}>${k}</option>`).join('')}</select></label>
      <label>Períodos a prever<input type="number" name="passos" min="1" max="24" value="${esc(s.passos)}" inputmode="numeric"></label></div>
      <label class="caixa"><input type="checkbox" name="ponderada"${s.ponderada ? ' checked' : ''}> Média ponderada (mais peso às observações recentes)</label>`;
  } else if (S.metodo === 'alisamento') {
    const s = sel.alisamento;
    const saz = ['mensal', 'trimestral'].includes(S.resumo.frequencia);
    const ops = [['auto', 'Escolha automática (menor AICc)'], ['simples', 'Alisamento exponencial simples'], ['holt', 'Holt (nível e tendência)'],
      ['holt_amortecido', 'Holt com tendência amortecida'], ...(saz ? [['hw_aditivo', 'Holt-Winters aditivo'], ['hw_multiplicativo', 'Holt-Winters multiplicativo']] : [])];
    if (!ops.some(([v]) => v === s.metodo)) s.metodo = 'auto';
    const tend = ['holt', 'holt_amortecido', 'hw_aditivo', 'hw_multiplicativo'].includes(s.metodo);
    const num = (nome, rot, v, min) => `<label>${rot}<input type="number" name="${nome}" min="${min}" max="0.99" step="0.01" value="${esc(v)}" inputmode="decimal"></label>`;
    corpo = `${campoVar('Série', 'variavel', series, s.variavel, s.transf)}
      <div class="campos"><label>Método<select name="metodo">${ops.map(([v, t]) => `<option value="${v}"${s.metodo === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
      <label>Períodos a prever<input type="number" name="passos" min="1" max="24" value="${esc(s.passos)}" inputmode="numeric"></label></div>
      ${s.metodo === 'auto' ? '' : `<label class="caixa"><input type="checkbox" name="fixar"${s.fixar ? ' checked' : ''}> Fixar os parâmetros de alisamento, em vez de os estimar</label>
      ${s.fixar ? `<div class="campos parametros">${num('alpha', 'α (nível)', s.alpha, 0.01)}${tend ? num('beta', 'β (tendência)', s.beta, 0) : ''}${s.metodo === 'holt_amortecido' ? num('phi', 'φ (amortecimento)', s.phi, 0.5) : ''}${s.metodo.startsWith('hw_') ? num('gamma', 'γ (sazonalidade)', s.gamma, 0) : ''}</div>` : ''}`}`;
  } else if (S.metodo === 'comparar') {
    const s = sel.comparar;
    corpo = `${campoVar('Série', 'variavel', series, s.variavel, s.transf)}
      <div class="campos"><label>Períodos de teste<input type="number" name="teste" min="2" max="60" value="${esc(s.teste)}" placeholder="automático" inputmode="numeric"></label>
      <label>Períodos a prever<input type="number" name="passos" min="1" max="24" value="${esc(s.passos)}" inputmode="numeric"></label></div>`;
  } else if (S.metodo === 'vec') {
    const s = sel.vec;
    const k = s.variaveis.length;
    corpo = `<fieldset><legend>Variáveis (de 2 a 5), pela ordem de entrada: a primeira normaliza a relação de longo prazo</legend>${chips('variaveis', series, s.variaveis, true, 'variáveis')}</fieldset>
      ${linhasTransf(s.variaveis, s.transf)}
      <div class="campos"><label>Termos determinísticos<select name="deterministico">
        ${[['co', 'Constante não restrita (dados com tendência)'], ['ci', 'Constante na relação de longo prazo'], ['coli', 'Constante não restrita e tendência na relação de longo prazo']]
          .map(([v, t]) => `<option value="${v}"${s.deterministico === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
      <label>Relações de cointegração<select name="rank"><option value="">Pelo teste de Johansen</option>
        ${Array.from({ length: Math.max(0, k - 1) }, (_, i) => i + 1).map((r) => `<option value="${r}"${String(s.rank) === String(r) ? ' selected' : ''}>${r}</option>`).join('')}</select></label></div>
      <div class="campos"><label>Critério para os desfasamentos<select name="criterio">
        ${['aic', 'bic', 'hqic'].map((c) => `<option value="${c}"${s.criterio === c ? ' selected' : ''}>${c.toUpperCase()}</option>`).join('')}</select></label>
      <label>Máximo de desfasamentos<input type="number" name="max_lags" min="1" max="12" value="${esc(s.max_lags)}" placeholder="automático" inputmode="numeric"></label>
      <label>Períodos a prever<input type="number" name="passos" min="1" max="24" value="${esc(s.passos)}" inputmode="numeric"></label></div>`;
  } else if (S.metodo === 'arch') {
    const s = sel.arch;
    corpo = `${campoVar('Série (rendimentos ou taxas de variação)', 'variavel', series, s.variavel, s.transf)}
      <div class="campos"><label>Modelo<select name="modelo">${[['garch', 'GARCH(1,1)'], ['gjr', 'GJR-GARCH(1,1), assimétrico'], ['arch', 'ARCH(q)']]
        .map(([v, t]) => `<option value="${v}"${s.modelo === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
      ${s.modelo === 'arch' ? `<label>Ordem q<input type="number" name="q" min="1" max="4" value="${esc(s.q)}" inputmode="numeric"></label>` : ''}
      <label>Distribuição dos choques<select name="distribuicao">${[['normal', 'Normal'], ['t', 't de Student']]
        .map(([v, t]) => `<option value="${v}"${s.distribuicao === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
      <label>Equação da média<select name="media">${[['constante', 'Constante'], ['ar1', 'Constante e AR(1)'], ['zero', 'Sem constante']]
        .map(([v, t]) => `<option value="${v}"${s.media === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
      <label>Períodos a prever<input type="number" name="passos" min="1" max="36" value="${esc(s.passos)}" inputmode="numeric"></label></div>`;
  } else if (S.metodo === 'binario') {
    const s = sel.binario;
    const col = S.resumo.colunas.find((c) => c.nome === s.y) || {};
    const binaria = col.min === 0 && col.max === 1 && (col.spark || []).every((v) => v === null || v === 0 || v === 1) && !(s.transf || {})[s.y];
    corpo = `${campoVar('Variável dependente', 'y', series, s.y, s.transf)}
      ${binaria ? '<p class="ajuda">A variável já é binária (0 ou 1) e entra directamente no modelo.</p>' : `<div class="campos evento">
        <label>O evento ocorre quando a variável é<select name="condicao">${[['>', 'maior do que'], ['>=', 'maior ou igual a'], ['<', 'menor do que'], ['<=', 'menor ou igual a'], ['==', 'igual a']]
          .map(([v, t]) => `<option value="${v}"${s.condicao === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
        <label>Valor de referência<input type="text" name="valor" value="${esc(s.valor)}" placeholder="mediana" inputmode="decimal"></label></div>`}
      <fieldset><legend>Variáveis explicativas</legend>${chips('xs', regress.filter((c) => c.nome !== s.y), s.xs, false, 'variáveis explicativas')}</fieldset>
      ${linhasTransf(s.xs, s.transf)}
      <div class="campos"><label>Modelo<select name="modelo">${[['logit', 'Logit (regressão logística)'], ['probit', 'Probit']]
        .map(([v, t]) => `<option value="${v}"${s.modelo === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label></div>`;
  } else if (S.metodo === 'painel') {
    const s = sel.painel;
    corpo = `${campoVar('Variável dependente', 'y', series, s.y, s.transf)}
      <fieldset><legend>Variáveis explicativas</legend>${chips('xs', regress.filter((c) => c.nome !== s.y), s.xs, false, 'variáveis explicativas')}</fieldset>
      ${linhasTransf(s.xs, s.transf)}
      <div class="campos"><label>Modelo<select name="efeitos">${[['auto', 'Escolher pelos testes (recomendado)'], ['fixos', 'Efeitos fixos'], ['aleatorios', 'Efeitos aleatórios'], ['agrupado', 'MQO agrupado']]
        .map(([v, t]) => `<option value="${v}"${s.efeitos === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
      <label>Erros-padrão<select name="erros"><option value="cluster"${s.erros !== 'habituais' ? ' selected' : ''}>Agrupados por unidade</option>
        <option value="habituais"${s.erros === 'habituais' ? ' selected' : ''}>Habituais</option></select></label></div>
      <label class="caixa"><input type="checkbox" name="tempo"${s.tempo ? ' checked' : ''}> Incluir efeitos de tempo (um por período)</label>`;
  } else if (S.metodo === 'ardl') {
    const s = sel.ardl;
    const marcadasA = s.xs.filter((x) => (s.assimetricas || []).includes(x));
    corpo = `${campoVar('Variável dependente', 'y', series, s.y, s.transf)}
      <fieldset><legend>Variáveis explicativas (até quatro)</legend>${chips('xs', series.filter((c) => c.nome !== s.y), s.xs, false, 'variáveis explicativas')}</fieldset>
      ${linhasTransf(s.xs, s.transf)}
      ${s.xs.length ? `<fieldset><legend>Separar subidas e descidas (NARDL)</legend>${chips('assim', s.xs.map((x) => ({ nome: x })), marcadasA)}
        <p class="ajuda">As variáveis marcadas entram divididas nas subidas e nas descidas acumuladas, para testar se têm efeitos diferentes.</p></fieldset>` : ''}
      <div class="campos"><label>Termos determinísticos<select name="caso"><option value="3"${String(s.caso) !== '5' ? ' selected' : ''}>Constante (caso III)</option>
        <option value="5"${String(s.caso) === '5' ? ' selected' : ''}>Constante e tendência (caso V)</option></select></label>
      <label>Critério para os desfasamentos<select name="criterio">${['aic', 'bic'].map((c) => `<option value="${c}"${s.criterio === c ? ' selected' : ''}>${c.toUpperCase()}</option>`).join('')}</select></label>
      <label>Máximo de desfasamentos<input type="number" name="max_lags" min="1" max="8" value="${esc(s.max_lags)}" placeholder="automático" inputmode="numeric"></label></div>`;
  } else if (S.metodo === 'quebras') {
    const s = sel.quebras;
    const rot = S.resumo.rotulos || [];
    corpo = `${campoVar('Variável', 'y', series, s.y, s.transf)}
      <fieldset><legend>Explicativas (opcional; sem elas, procuram-se mudanças no nível médio)</legend>${chips('xs', series.filter((c) => c.nome !== s.y), s.xs, false, 'variáveis explicativas')}</fieldset>
      ${linhasTransf(s.xs, s.transf)}
      <div class="campos"><label>Testar uma data (Chow)<select name="data"><option value="">Nenhuma</option>${rot.map((r) => `<option${r === s.data ? ' selected' : ''}>${esc(r)}</option>`).join('')}</select></label>
      <label>Parte aparada em cada ponta<select name="aparar">${[['0.1', '10%'], ['0.15', '15%'], ['0.2', '20%'], ['0.25', '25%']].map(([v, t]) => `<option value="${v}"${String(s.aparar) === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
      <label>Máximo de quebras<select name="max_quebras">${[1, 2, 3, 4, 5].map((k) => `<option${String(s.max_quebras) === String(k) ? ' selected' : ''}>${k}</option>`).join('')}</select></label></div>`;
  } else if (S.metodo === 'ciclo') {
    const s = sel.ciclo;
    const lambdas = { anual: [['', '100 (habitual)'], ['6.25', '6,25 (Ravn e Uhlig)']], trimestral: [['', '1 600 (habitual)']],
      mensal: [['', '14 400 (habitual)'], ['129600', '129 600 (Ravn e Uhlig)']] }[S.resumo.frequencia] || [['', 'Habitual para a frequência']];
    corpo = `${campoVar('Série', 'variavel', series, s.variavel, s.transf)}
      <div class="campos"><label>Filtros<select name="metodo">${[['ambos', 'Hodrick e Prescott e Hamilton'], ['hp', 'Só Hodrick e Prescott'], ['hamilton', 'Só Hamilton']]
        .map(([v, t]) => `<option value="${v}"${s.metodo === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
      <label>λ (suavização)<select name="lamb">${lambdas.map(([v, t]) => `<option value="${v}"${String(s.lamb) === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
      <label>Desvio medido em<select name="log">${[['auto', 'Escolha automática'], ['true', 'Percentagem (logaritmo)'], ['false', 'Unidade da série']]
        .map(([v, t]) => `<option value="${v}"${String(s.log) === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label></div>`;
  } else if (S.metodo === 'acp' || S.metodo === 'agrupamentos') {
    const s = sel[S.metodo];
    const extra = S.metodo === 'acp'
      ? `<label>Componentes a reter<select name="componentes"><option value="auto"${s.componentes === 'auto' ? ' selected' : ''}>Pelo critério de Kaiser</option>${[1, 2, 3, 4, 5, 6].map((k) => `<option${String(s.componentes) === String(k) ? ' selected' : ''}>${k}</option>`).join('')}</select></label>`
      : `<label>Número de grupos<select name="k"><option value="auto"${s.k === 'auto' ? ' selected' : ''}>Pela silhueta</option>${[2, 3, 4, 5, 6, 7, 8].map((k) => `<option${String(s.k) === String(k) ? ' selected' : ''}>${k}</option>`).join('')}</select></label>`;
    corpo = `<details class="escolha-vars" open><summary>Variáveis: <strong>${s.vars.length} de ${series.length}</strong> marcadas</summary>${chips('variaveis', series, s.vars, false, 'variáveis')}</details>
      ${linhasTransf(s.vars, s.transf)}<div class="campos">${extra}</div>`;
  }
  const pronto = S.motorPronto;
  f.innerHTML = `${cabecaMetodo(m)}${corpo}${campoAmostra()}
    <div class="linha-accoes"><button type="submit" class="primario" ${pronto ? '' : 'disabled'}>${pronto ? esc(m.accao) : S.motorFalhou ? 'Motor indisponível' : 'A preparar o motor…'}</button></div>`;
}

function lerFormulario(alvo) {
  const f = $('#fMetodo'), sel = S.sel;
  if (S.metodo === 'relatorio') { lerRelatorio(); return; }
  const marcados = (n) => $$(`input[name="${n}"]:checked`, f).map((i) => i.value);
  const val = (n) => { const el = f.elements[n]; return el ? el.value : ''; };
  const transf = {};
  $$('select.transf', f).forEach((s) => { transf[s.dataset.var] = s.value; });
  if (f.elements.amostra_inicio && S.resumo && S.resumo.rotulos) {
    const rot = S.resumo.rotulos;
    const ini = val('amostra_inicio'), fim = val('amostra_fim');
    S.amostra = { inicio: ini === rot[0] ? '' : ini, fim: fim === rot[rot.length - 1] ? '' : fim };
  }
  if (S.metodo === 'dashboard') {
    const redesenhar = dash().ler(f, alvo);
    if (redesenhar) {
      const v = alvo.value;
      renderFormulario();
      const el = $(`#fMetodo input[name="dvars"][value="${CSS.escape(v)}"]`);
      if (el) el.focus();
    } else dash().render();
    return;
  }
  if (S.metodo === 'explorar') {
    sel.explorar = { vars: ordenarPorClique(sel.explorar.vars, marcados('variaveis')), transf: { ...sel.explorar.transf, ...transf } };
    renderListaVariaveis();
  } else if (S.metodo === 'inferencia') {
    const s = sel.inferencia;
    const n = { ...s, teste: val('teste') || s.teste, transf: { ...s.transf, ...transf } };
    if (f.elements.variavel) n.variavel = val('variavel');
    if (f.elements.var_a) n.variaveis = [val('var_a'), val('var_b')];
    if (s.teste === 'correlacao' && f.querySelector('input[name="variaveis"]')) n.variaveis = ordenarPorClique(s.variaveis, marcados('variaveis'));
    if (f.elements.valor) n.valor = val('valor');
    if (f.elements.alternativa) n.alternativa = val('alternativa');
    if (f.elements.alfa) n.alfa = val('alfa');
    if (f.elements.emparelhado) n.emparelhado = f.elements.emparelhado.checked;
    if (f.elements.grupo) n.grupo = val('grupo');
    if (f.elements.corte0) n.cortes = [0, 1, 2].map((i) => (f.elements[`corte${i}`] ? val(`corte${i}`) : s.cortes[i] || ''));
    if (f.elements.cat_a) n.categoricas = [val('cat_a'), val('cat_b')];
    sel.inferencia = n;
  } else if (S.metodo === 'mqo') {
    const y = val('y');
    sel.mqo = { y, xs: ordenarPorClique(sel.mqo.xs, marcados('xs')).filter((v) => v !== y), constante: f.elements.constante.checked,
      erros: val('erros'), transf: { ...sel.mqo.transf, ...transf } };
  } else if (S.metodo === 'raiz') {
    sel.raiz = { variavel: val('variavel'), regressao: val('regressao'), transf: { ...sel.raiz.transf, ...transf } };
  } else if (S.metodo === 'arima') {
    sel.arima = { variavel: val('variavel'), automatico: f.elements.automatico.checked, p: val('p'), d: val('d'), q: val('q'),
      passos: val('passos'), transf: { ...sel.arima.transf, ...transf } };
  } else if (S.metodo === 'var') {
    sel.var = { variaveis: ordenarPorClique(sel.var.variaveis, marcados('variaveis')), criterio: val('criterio'), max_lags: val('max_lags'),
      passos: val('passos'), estacionar: f.elements.estacionar ? f.elements.estacionar.checked : true, transf: { ...sel.var.transf, ...transf } };
  } else if (S.metodo === 'medias_moveis') {
    sel.medias_moveis = { variavel: val('variavel'), janela: val('janela'), ponderada: f.elements.ponderada.checked, passos: val('passos'),
      transf: { ...sel.medias_moveis.transf, ...transf } };
  } else if (S.metodo === 'alisamento') {
    const a = sel.alisamento;
    sel.alisamento = { ...a, variavel: val('variavel'), metodo: val('metodo'), passos: val('passos'), transf: { ...a.transf, ...transf } };
    if (f.elements.fixar) sel.alisamento.fixar = f.elements.fixar.checked;
    for (const k of ['alpha', 'beta', 'gamma', 'phi']) if (f.elements[k]) sel.alisamento[k] = val(k);
  } else if (S.metodo === 'comparar') {
    sel.comparar = { variavel: val('variavel'), teste: val('teste'), passos: val('passos'), transf: { ...sel.comparar.transf, ...transf } };
  } else if (S.metodo === 'vec') {
    sel.vec = { variaveis: ordenarPorClique(sel.vec.variaveis, marcados('variaveis')).slice(0, 5), deterministico: val('deterministico'), rank: val('rank'),
      criterio: val('criterio'), max_lags: val('max_lags'), passos: val('passos'), transf: { ...sel.vec.transf, ...transf } };
  } else if (S.metodo === 'arch') {
    sel.arch = { variavel: val('variavel'), modelo: val('modelo'), q: f.elements.q ? val('q') : sel.arch.q, distribuicao: val('distribuicao'),
      media: val('media'), passos: val('passos'), transf: { ...sel.arch.transf, ...transf } };
  } else if (S.metodo === 'binario') {
    const y = val('y');
    sel.binario = { ...sel.binario, y, xs: ordenarPorClique(sel.binario.xs, marcados('xs')).filter((v) => v !== y), modelo: val('modelo'),
      transf: { ...sel.binario.transf, ...transf } };
    if (f.elements.condicao) { sel.binario.condicao = val('condicao'); sel.binario.valor = val('valor'); }
  } else if (S.metodo === 'painel') {
    const y = val('y');
    sel.painel = { y, xs: ordenarPorClique(sel.painel.xs, marcados('xs')).filter((v) => v !== y), efeitos: val('efeitos'), erros: val('erros'),
      tempo: f.elements.tempo.checked, transf: { ...sel.painel.transf, ...transf } };
  } else if (S.metodo === 'ardl') {
    const y = val('y');
    const xs = ordenarPorClique(sel.ardl.xs, marcados('xs')).filter((v) => v !== y).slice(0, 4);
    const assim = f.querySelector('input[name="assim"]') ? marcados('assim') : (sel.ardl.assimetricas || []);
    sel.ardl = { y, xs, assimetricas: assim.filter((x) => xs.includes(x)), caso: val('caso'), criterio: val('criterio'), max_lags: val('max_lags'),
      transf: { ...sel.ardl.transf, ...transf } };
  } else if (S.metodo === 'quebras') {
    const y = val('y');
    sel.quebras = { y, xs: ordenarPorClique(sel.quebras.xs, marcados('xs')).filter((v) => v !== y).slice(0, 4), data: val('data'), aparar: val('aparar'),
      max_quebras: val('max_quebras'), transf: { ...sel.quebras.transf, ...transf } };
  } else if (S.metodo === 'ciclo') {
    sel.ciclo = { variavel: val('variavel'), metodo: val('metodo'), lamb: val('lamb'), log: val('log'), transf: { ...sel.ciclo.transf, ...transf } };
  } else if (S.metodo === 'acp' || S.metodo === 'agrupamentos') {
    const s = sel[S.metodo];
    sel[S.metodo] = { ...s, vars: ordenarPorClique(s.vars, marcados('variaveis')), transf: { ...s.transf, ...transf },
      ...(f.elements.componentes ? { componentes: val('componentes') } : {}), ...(f.elements.k ? { k: val('k') } : {}) };
  }
  const redesenhar = alvo && (alvo.type === 'checkbox' || ['y', 'variavel', 'var_a', 'var_b', 'teste', 'grupo', 'automatico', 'metodo', 'modelo'].includes(alvo.name)
    || (alvo.classList && alvo.classList.contains('transf') && S.metodo === 'binario'));
  if (redesenhar) {
    const chave = alvo.name, valor = alvo.value;
    renderFormulario();
    const el = $(`#fMetodo input[name="${chave}"][value="${CSS.escape(valor)}"]`) || $(`#fMetodo [name="${chave}"]`);
    if (el) el.focus();
  }
}
function ordenarPorClique(antes, marcadas) {
  const fica = antes.filter((v) => marcadas.includes(v));
  return [...fica, ...marcadas.filter((v) => !fica.includes(v))];
}

const inteiro = (v, padrao) => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : padrao; };

function argumentos(metodo) {
  const s = S.sel[metodo];
  const am = S.amostra.inicio || S.amostra.fim ? { amostra: { inicio: S.amostra.inicio || null, fim: S.amostra.fim || null } } : {};
  if (metodo === 'explorar') return { variaveis: s.vars, ...am };
  if (metodo === 'inferencia') {
    const base = { teste: s.teste, alternativa: s.alternativa, alfa: Number(s.alfa) || 0.05, ...am };
    const valor = Number(String(s.valor).replace(',', '.'));
    switch (s.teste) {
      case 'media': return { ...base, variavel: s.variavel, valor: Number.isFinite(valor) ? valor : 0 };
      case 'periodos': return { ...base, variavel: s.variavel, cortes: s.cortes.slice(0, 1).filter(Boolean) };
      case 'duas_variaveis': return { ...base, variaveis: s.variaveis.slice(0, 2), emparelhado: !!s.emparelhado };
      case 'anova': return { ...base, variavel: s.variavel, grupo: s.grupo || null, cortes: s.cortes.filter(Boolean) };
      case 'correlacao': return { ...base, variaveis: s.variaveis };
      case 'normalidade': return { ...base, variavel: s.variavel };
      default: return { ...base, variaveis: s.categoricas.slice(0, 2) };
    }
  }
  if (metodo === 'mqo') return { y: s.y, xs: s.xs, constante: s.constante, erros: s.erros, ...am };
  if (metodo === 'raiz') return { variavel: s.variavel, regressao: s.regressao, ...am };
  if (metodo === 'arima') {
    const passos = Math.min(24, Math.max(1, inteiro(s.passos, 8)));
    return s.automatico ? { variavel: s.variavel, automatico: true, passos, ...am }
      : { variavel: s.variavel, automatico: false, p: inteiro(s.p, 1), d: s.d === '' ? null : inteiro(s.d, null), q: inteiro(s.q, 0), passos, ...am };
  }
  const passos = (max = 24, padrao = 8) => Math.min(max, Math.max(1, inteiro(s.passos, padrao)));
  if (metodo === 'medias_moveis') return { variavel: s.variavel, janela: s.janela === 'auto' ? 'auto' : inteiro(s.janela, 3), ponderada: !!s.ponderada, passos: passos(), ...am };
  if (metodo === 'alisamento') {
    const base = { variavel: s.variavel, metodo: s.metodo || 'auto', passos: passos(), ...am };
    if (!s.fixar || base.metodo === 'auto') return base;
    const n = (v) => Number(String(v).replace(',', '.'));
    return { ...base, fixar: true, alpha: n(s.alpha), beta: n(s.beta), gamma: n(s.gamma), phi: n(s.phi) };
  }
  if (metodo === 'comparar') return { variavel: s.variavel, teste: s.teste === '' ? null : inteiro(s.teste, null), passos: passos(), ...am };
  if (metodo === 'vec') return { variaveis: s.variaveis, deterministico: s.deterministico || 'co', rank: s.rank === '' ? null : inteiro(s.rank, null),
    criterio: s.criterio, max_lags: s.max_lags === '' ? null : inteiro(s.max_lags, null), passos: passos(), ...am };
  if (metodo === 'arch') return { variavel: s.variavel, modelo: s.modelo, q: inteiro(s.q, 1), distribuicao: s.distribuicao, media: s.media, passos: passos(36, 10), ...am };
  if (metodo === 'binario') {
    const v = String(s.valor ?? '').trim().replace(',', '.');
    return { y: s.y, xs: s.xs, modelo: s.modelo, condicao: s.condicao, valor: v === '' || !Number.isFinite(Number(v)) ? null : Number(v), ...am };
  }
  if (metodo === 'painel') return { y: s.y, xs: s.xs, efeitos: s.efeitos || 'auto', tempo: !!s.tempo, erros: s.erros || 'cluster' };
  if (metodo === 'ardl') return { y: s.y, xs: s.xs, assimetricas: (s.assimetricas || []).filter((x) => s.xs.includes(x)), caso: Number(s.caso) || 3,
    criterio: s.criterio || 'aic', max_lags: s.max_lags === '' || s.max_lags == null ? null : inteiro(s.max_lags, null), ...am };
  if (metodo === 'quebras') return { y: s.y, xs: s.xs || [], data: s.data || null, aparar: Number(s.aparar) || 0.15, max_quebras: inteiro(s.max_quebras, 5), ...am };
  if (metodo === 'ciclo') return { variavel: s.variavel, metodo: s.metodo || 'ambos', lamb: s.lamb === '' || s.lamb == null ? null : Number(s.lamb),
    log: s.log === 'true' ? true : s.log === 'false' ? false : null, ...am };
  if (metodo === 'acp') return { variaveis: s.vars, componentes: s.componentes === 'auto' ? null : inteiro(s.componentes, null), ...am };
  if (metodo === 'agrupamentos') return { variaveis: s.vars, k: s.k === 'auto' ? null : inteiro(s.k, null), ...am };
  return { variaveis: s.variaveis, criterio: s.criterio, max_lags: s.max_lags === '' ? null : inteiro(s.max_lags, null),
    passos: passos(), estacionar: s.estacionar !== false, ...am };
}

function variaveisDe(metodo, a) {
  if (['explorar', 'var', 'vec', 'acp', 'agrupamentos'].includes(metodo)) return [...a.variaveis];
  if (['mqo', 'binario', 'painel', 'ardl', 'quebras'].includes(metodo)) return [a.y, ...(a.xs || [])];
  if (metodo === 'inferencia') return a.teste === 'quiquadrado' ? [] : [...(a.variavel ? [a.variavel] : []), ...(a.variaveis || [])];
  return [a.variavel];
}

function substituir(a, mapa) {
  const t = (v) => mapa[v] || v;
  const b = { ...a };
  if (b.variaveis && b.teste !== 'quiquadrado') b.variaveis = b.variaveis.map(t);
  if (b.variavel) b.variavel = t(b.variavel);
  if (b.y) b.y = t(b.y);
  if (b.xs) b.xs = b.xs.map(t);
  if (b.assimetricas) b.assimetricas = b.assimetricas.map(t);
  return b;
}

// Cria (ou reutiliza) as variáveis transformadas escolhidas no formulário e devolve os argumentos com os seus nomes.
async function prepararArgs(metodo, args) {
  const transf = (S.sel[metodo] && S.sel[metodo].transf) || {};
  const pedidos = [...new Set(variaveisDe(metodo, args))].filter((v) => transf[v] && transf[v] !== 'nivel')
    .map((v) => ({ variavel: v, transf: transf[v] }));
  if (!pedidos.length) return args;
  const r = await alterar('preparar', { pedidos });
  await aplicarResumo(r);
  return substituir(args, Object.fromEntries(pedidos.map((p, i) => [p.variavel, r.nomes[i]])));
}
function sincronizar(metodo, a) {
  S.metodo = metodo;
  const s = S.sel;
  if (metodo === 'explorar') s.explorar = { vars: [...a.variaveis], transf: {} };
  if (metodo === 'inferencia') {
    const i = s.inferencia;
    s.inferencia = { ...i, teste: a.teste, transf: {}, variavel: a.variavel || i.variavel,
      variaveis: a.teste === 'quiquadrado' ? i.variaveis : (a.variaveis || i.variaveis),
      categoricas: a.teste === 'quiquadrado' ? a.variaveis : i.categoricas, valor: a.valor ?? i.valor,
      cortes: [...(a.cortes || []), '', '', ''].slice(0, 3), grupo: a.grupo || '', emparelhado: !!a.emparelhado,
      alternativa: a.alternativa || 'bilateral', alfa: String(a.alfa || '0.05') };
  }
  if (metodo === 'mqo') s.mqo = { y: a.y, xs: [...a.xs], constante: a.constante !== false, erros: a.erros || 'HC1', transf: {} };
  if (metodo === 'raiz') s.raiz = { variavel: a.variavel, regressao: a.regressao || 'c', transf: {} };
  if (metodo === 'arima') s.arima = { variavel: a.variavel, automatico: a.automatico !== false, p: a.p ?? 1, d: a.d ?? '', q: a.q ?? 0, passos: a.passos ?? 8, transf: {} };
  if (metodo === 'var') s.var = { variaveis: [...a.variaveis], criterio: a.criterio || 'aic', max_lags: a.max_lags ?? '', passos: a.passos ?? 8, estacionar: a.estacionar !== false, transf: {} };
  if (metodo === 'medias_moveis') s.medias_moveis = { variavel: a.variavel, janela: a.janela ?? 'auto', ponderada: !!a.ponderada, passos: a.passos ?? 8, transf: {} };
  if (metodo === 'alisamento') s.alisamento = { ...s.alisamento, variavel: a.variavel, metodo: a.metodo || 'auto', fixar: !!a.fixar, passos: a.passos ?? 8, transf: {},
    ...Object.fromEntries(['alpha', 'beta', 'gamma', 'phi'].filter((k) => a[k] !== undefined && a[k] !== null).map((k) => [k, String(a[k])])) };
  if (metodo === 'comparar') s.comparar = { variavel: a.variavel, teste: a.teste ?? '', passos: a.passos ?? 8, transf: {} };
  if (metodo === 'vec') s.vec = { variaveis: [...a.variaveis], deterministico: a.deterministico || 'co', rank: a.rank ?? '', criterio: a.criterio || 'aic',
    max_lags: a.max_lags ?? '', passos: a.passos ?? 8, transf: {} };
  if (metodo === 'arch') s.arch = { variavel: a.variavel, modelo: a.modelo || 'garch', q: a.q ?? 1, distribuicao: a.distribuicao || 'normal', media: a.media || 'constante',
    passos: a.passos ?? 10, transf: {} };
  if (metodo === 'binario') s.binario = { y: a.y, xs: [...a.xs], modelo: a.modelo || 'logit', condicao: a.condicao || '>', valor: a.valor ?? '', transf: {} };
  if (metodo === 'painel') s.painel = { y: a.y, xs: [...a.xs], efeitos: a.efeitos || 'auto', tempo: !!a.tempo, erros: a.erros || 'cluster', transf: {} };
  if (metodo === 'ardl') s.ardl = { y: a.y, xs: [...a.xs], assimetricas: [...(a.assimetricas || [])], caso: String(a.caso || 3), criterio: a.criterio || 'aic',
    max_lags: a.max_lags ?? '', transf: {} };
  if (metodo === 'quebras') s.quebras = { y: a.y, xs: [...(a.xs || [])], data: a.data || '', aparar: String(a.aparar ?? '0.15'), max_quebras: String(a.max_quebras ?? 5), transf: {} };
  if (metodo === 'ciclo') s.ciclo = { variavel: a.variavel, metodo: a.metodo || 'ambos', lamb: a.lamb == null ? '' : String(a.lamb),
    log: a.log == null ? 'auto' : String(a.log), transf: {} };
  if (metodo === 'acp') s.acp = { vars: [...a.variaveis], componentes: a.componentes == null ? 'auto' : String(a.componentes), transf: {} };
  if (metodo === 'agrupamentos') s.agrupamentos = { vars: [...a.variaveis], k: a.k == null ? 'auto' : String(a.k), transf: {} };
  S.amostra = a.amostra ? { inicio: a.amostra.inicio || '', fim: a.amostra.fim || '' } : { inicio: '', fim: '' };
  renderFormulario();
}

// -------------------------------------------------------------- estimação
async function executarMetodo(metodo, args, { origem = 'utilizador', nota = '' } = {}) {
  const area = $('#resultado');
  area.setAttribute('aria-busy', 'true');
  const marca = document.createElement('div');
  marca.className = 'a-calcular';
  marca.textContent = 'A calcular…';
  area.prepend(marca);
  try {
    const manual = origem === 'utilizador' || origem === 'correccao' || origem === 'caso';
    const a = manual ? await prepararArgs(metodo, args) : args;
    // No VAR, a opção automática testa e transforma as séries antes da estimação.
    const { estacionar, ...motorArgs } = metodo === 'var' && a.estacionar ? await estacionarVar(a) : a;
    const r = await Motor.chamar(METODOS[metodo].fn, { nome: S.conjunto, ...motorArgs });
    S.resultado = r;
    mostrarResultado(r, manual, true);
    registar(r, metodo, a, origem, nota);
    return r;
  } catch (e) {
    if (origem === 'utilizador' || origem === 'correccao') aviso(e.message, 'erro');
    throw e;
  } finally {
    marca.remove();
    area.removeAttribute('aria-busy');
  }
}

// Testa a estacionariedade das variáveis do VAR e cria as transformações propostas pelo motor (taxa de crescimento ou
// diferenças), pela ordem indicada; devolve os argumentos com as variáveis transformadas e o relato da preparação.
async function estacionarVar(a) {
  const prep = await Motor.chamar('estacionaridade', { nome: S.conjunto, variaveis: a.variaveis, amostra: a.amostra || null });
  const nomes = {};
  for (const x of prep.variaveis) {
    let atual = x.variavel;
    for (const passo of x.passos) {
      const r = await alterar('preparar', { pedidos: [{ variavel: atual, transf: passo }] });
      await aplicarResumo(r);
      atual = r.nomes[0];
    }
    nomes[x.variavel] = atual;
    x.nome_novo = atual;
  }
  return { ...a, variaveis: a.variaveis.map((v) => nomes[v] || v), preparacao: prep };
}

function linhaEspec(r) {
  const e = r.especificacao || {};
  const n = e.n !== undefined ? ` · N = ${fmtInt(e.n)}` : '';
  const am = e.amostra && e.amostra[0] ? ` · amostra ${e.amostra[0]} a ${e.amostra[1]}` : '';
  switch (r.tipo) {
    case 'mqo': return `${e.y} = f(${(e.xs || []).join(', ')}) · ${e.constante ? 'com constante' : 'sem constante'} · erros-padrão ${({ HC1: 'robustos (HC1)', HAC: 'HAC', nonrobust: 'habituais' })[e.erros] || e.erros}${am}${n}`;
    case 'raiz': return `${e.variavel} · termos determinísticos: ${e.regressao === 'ct' ? 'constante e tendência' : 'constante'}${am}${n}`;
    case 'arima': return `${e.variavel} · ordem escolhida ${e.automatico ? 'pelos testes e pelo AIC' : 'pelo utilizador'} · previsão a ${e.passos} períodos${am}${n}`;
    case 'var': return `${(e.variaveis || []).join(', ')} · desfasamentos pelo ${String(e.criterio || '').toUpperCase()}${e.automatico ? ' · séries tornadas estacionárias automaticamente' : ''}${am}${n}`;
    case 'medias_moveis': return `${e.variavel} · janela de ${e.janela} períodos${e.automatico ? ' (automática)' : ''}${e.ponderada ? ' · ponderada' : ''} · previsão a ${e.passos} períodos${am}${n}`;
    case 'alisamento': return `${e.variavel} · ${e.ets}${e.automatico ? ' escolhido pelo AICc' : ''}${e.fixar ? ' · parâmetros fixados' : ''} · previsão a ${e.passos} períodos${am}${n}`;
    case 'comparar': return `${e.variavel} · ${e.metodos} métodos · treino de ${e.treino} e teste de ${e.teste} períodos${am}${n}`;
    case 'vec': return `${(e.variaveis || []).join(', ')} · ${e.rank} ${e.rank === 1 ? 'relação' : 'relações'} de cointegração${e.rank_auto ? ' (Johansen)' : ''} · ${e.k_ar_diff} ${e.k_ar_diff === 1 ? 'desfasamento' : 'desfasamentos'} das diferenças${am}${n}`;
    case 'arch': return `${e.variavel} · distribuição ${e.distribuicao === 't' ? 't de Student' : 'normal'} · média ${({ constante: 'constante', ar1: 'AR(1)', zero: 'nula' })[e.media] || e.media}${am}${n}`;
    case 'binario': return `${e.y}${e.evento ? ` ${e.evento.op} ${fmtNum(e.evento.valor)}` : ''} = f(${(e.xs || []).join(', ')}) · ${e.modelo === 'probit' ? 'probit' : 'logit'} · ${e.eventos} eventos${am}${n}`;
    case 'inferencia': return `${TESTES[e.teste] ? TESTES[e.teste].nome : e.teste} · nível de significância ${String((e.alfa || 0.05) * 100).replace('.', ',')}%${e.alternativa && e.alternativa !== 'bilateral' ? ` · alternativa unilateral (${e.alternativa})` : ''}${am}`;
    case 'descrever': return `${(e.variaveis || []).join(', ')}${am}`;
    case 'painel': return `${e.y} = f(${(e.xs || []).join(', ')}) · ${({ fixos: 'efeitos fixos', aleatorios: 'efeitos aleatórios', agrupado: 'MQO agrupado' })[e.efeitos] || e.efeitos}`
      + `${e.pedido === 'auto' ? ' (pelos testes)' : ''}${e.tempo ? ' · efeitos de tempo' : ''} · erros-padrão ${e.erros === 'cluster' ? 'agrupados por unidade' : 'habituais'}`
      + ` · ${e.unidades} unidades, ${e.inicio} a ${e.fim}${n}`;
    case 'ardl': return `${e.y} = f(${(e.xs || []).join(', ')})${(e.assimetricas || []).length ? ` · subidas e descidas de ${e.assimetricas.join(', ')}` : ''} · ${e.ordem} pelo ${String(e.criterio || '').toUpperCase()} · caso ${e.caso === 5 ? 'V' : 'III'}${am}${n}`;
    case 'quebras': return `${e.y}${(e.xs || []).length ? ` = f(${e.xs.join(', ')})` : ' (nível médio)'} · até ${e.max_quebras} quebras, ${Math.round((e.aparar || 0.15) * 100)}% aparado em cada ponta${e.data ? ` · Chow em ${e.data}` : ''}${am}${n}`;
    case 'ciclo': return `${e.variavel} · filtro${e.metodo === 'ambos' ? 's de Hodrick e Prescott e de Hamilton' : e.metodo === 'hamilton' ? ' de Hamilton' : ' de Hodrick e Prescott'} · λ = ${Number.isInteger(e.lambda) ? fmtInt(e.lambda) : fmtNum(e.lambda)}${e.log ? ' · em logaritmo' : ''}${am}${n}`;
    case 'acp': return `${(e.variaveis || []).join(', ')} · ${e.retidas} ${e.retidas === 1 ? 'componente retida' : 'componentes retidas'}${am}${n}`;
    case 'agrupamentos': return `${(e.variaveis || []).join(', ')} · ${e.k} grupos${e.automatico ? ' (pela silhueta)' : ''}${am}${n}`;
    default: return '';
  }
}
function casasColunas(q) {
  const f = q.formatos || [];
  return q.colunas.map((_, j) => {
    if (f[j] !== 'num') return null;
    const abs = q.linhas.filter((_, i) => !(q.formatos_linhas && q.formatos_linhas[i]))
      .map((l) => l[j]).filter((v) => typeof v === 'number' && Number.isFinite(v) && v !== 0).map(Math.abs);
    if (abs.length < 2) return null;
    const mx = Math.max(...abs), mn = Math.min(...abs);
    if (mx >= 100000 || mn < 0.001 || mx / mn > 10) return null;
    return casasPara(mn);
  });
}

function formatoCelula(q, i, j) {
  const fl = q.formatos_linhas && q.formatos_linhas[i];
  return j > 0 && fl ? fl : (q.formatos || [])[j] || 'txt';
}

function celula(v, f, casas) {
  if (typeof v === 'number' && f === 'num' && casas !== null && casas !== undefined) return fmtNum(v, casas);
  return fmtCel(v, f);
}

const ehVariavel = (t) => /_/.test(t) && !/\s/.test(t) || !!(S.resumo && S.resumo.colunas.some((c) => c.nome === t));

function htmlQuadro(q, i, fonte) {
  const f = q.formatos || [];
  const casas = casasColunas(q);
  const cab = q.colunas.map((c, j) => `<th scope="col"${f[j] && f[j] !== 'txt' ? ' class="num"' : ''}>${esc(c)}</th>`).join('');
  const linhas = q.linhas.map((l, li) => `<tr>${l.map((v, j) => {
    const fc = formatoCelula(q, li, j);
    const t = celula(v, fc, casas[j]);
    if (j === 0) return `<th scope="row"${ehVariavel(t) ? ' class="var"' : ''}>${esc(t)}</th>`;
    return `<td${fc !== 'txt' ? ' class="num"' : ''}>${esc(t)}</td>`;
  }).join('')}</tr>`).join('');
  const corpo = `<div class="scroll"><table class="quadro"><thead><tr>${cab}</tr></thead><tbody>${linhas}</tbody></table></div>
    ${q.notas ? `<p class="q-notas">${esc(q.notas)}</p>` : ''}
    <p class="q-fonte">${fonte ? `Fonte: ${esc(fonte)}. ` : ''}Cálculos Data Kapital.</p>`;
  const titulo = `<span>${esc(q.titulo)}</span><button type="button" class="mini" data-acao="copiar-quadro" data-q="${i}">Copiar quadro</button>`;
  if (q.recolhido) return `<details class="quadro-bloco"${S.detalhe ? ' open' : ''}><summary class="q-titulo">${titulo}</summary>${corpo}</details>`;
  return `<section class="quadro-bloco"><h3 class="q-titulo">${titulo}</h3>${corpo}</section>`;
}

function htmlSecao(s, i, fonte) {
  if (s.tipo === 'lista') {
    return `<section class="det-sec"><h4 class="det-sub">${esc(s.titulo)}</h4><dl class="lista-det">${(s.itens || [])
      .map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl></section>`;
  }
  if (s.tipo === 'quadro') return htmlQuadro({ titulo: s.titulo, ...s.quadro }, `d${i}`, fonte);
  if (s.tipo === 'texto') {
    return `<section class="det-sec"><h4 class="q-titulo"><span>${esc(s.titulo)}</span><button type="button" class="mini" data-acao="copiar-texto" data-i="${i}">Copiar</button></h4>
      <pre class="saida">${esc(s.texto)}</pre>${s.nota ? `<p class="q-notas">${esc(s.nota)}</p>` : ''}</section>`;
  }
  if (s.tipo === 'nota') return `<section class="det-sec nota-det"><h4 class="det-sub">${esc(s.titulo)}</h4>${(s.paragrafos || []).map((p) => `<p>${esc(p)}</p>`).join('')}</section>`;
  if (s.tipo === 'grafico' && s.grafico) return figuraHtml(s.grafico, `d${i}`, false, true);
  return '';
}

function htmlDetalhe(r, fonte) {
  if (!r.detalhe || !r.detalhe.length) return '';
  const figs = [], resto = [];
  r.detalhe.forEach((s, i) => (s.tipo === 'grafico' ? figs : resto).push(htmlSecao(s, i, fonte)));
  const diag = leituraValida(r) ? htmlDiagnosticos(r.diagnosticos) : '';
  return `<section class="detalhe" aria-label="Detalhe estatístico"><h3 class="det-titulo">Detalhe estatístico</h3>${diag}${resto.join('')}
    ${figs.length ? `<div class="figs-grade${figs.length > 1 ? ' duas' : ''}">${figs.join('')}</div>` : ''}</section>`;
}

function htmlDiagnosticos(lista) {
  if (!lista || !lista.length) return '';
  const ROT = { ok: 'Sem problema', atencao: 'Atenção', info: 'Nota' };
  return `<section class="diagnosticos"><h3 class="q-titulo"><span>Diagnósticos, teste a teste</span></h3><ul>${lista.map((d) => {
    const est = d.estatistica !== null && d.estatistica !== undefined ? `<span class="diag-num">${typeof d.estatistica === 'number' ? 'estatística ' : ''}${esc(fmtValor(d.estatistica))}</span>` : '';
    const p = d.p !== null && d.p !== undefined ? `<span class="diag-num">p ${d.p < 0.001 ? '&lt; 0,001' : '= ' + esc(fmtP(d.p))}</span>` : '';
    return `<li class="diag ${esc(d.estado)}"><span class="estado">${ROT[d.estado] || ''}</span><div><p class="diag-nome"><strong>${esc(d.nome)}</strong>${est}${p}</p><p>${esc(d.texto)}</p></div></li>`;
  }).join('')}</ul></section>`;
}

const NIVEL = { problema: 'Problema', atencao: 'Atenção', info: 'Nota', ok: 'Sem problema' };

const leituraValida = (r) => !!(r && r.leitura && !r.leitura.erro && (r.leitura.sintese || (r.leitura.seccoes || []).length));

// Interpretação em texto corrido, escrita pelo motor a partir dos números do resultado.
function htmlLeitura(L) {
  const secs = (L.seccoes || []).filter((x) => x && (x.paragrafos || []).length);
  if (!secs.length) return '';
  const sec = (x) => `<section class="l-sec"><h4>${esc(x.titulo)}</h4>${x.paragrafos.map((p) => `<p>${esc(p)}</p>`).join('')}</section>`;
  const visiveis = S.modo === 'profissional' ? 1 : 3;
  const prim = secs.slice(0, visiveis), resto = secs.slice(visiveis);
  const rotMais = resto.length === 1 ? `Continuar a leitura: ${resto[0].titulo}` : `Continuar a leitura (mais ${resto.length} secções)`;
  return `<section class="leitura" aria-labelledby="tLeitura"><h3 id="tLeitura" class="l-titulo">Leitura dos resultados</h3>
    ${prim.map(sec).join('')}
    ${resto.length ? `<details class="l-mais"><summary>${esc(rotMais)}</summary>${resto.map(sec).join('')}</details>` : ''}</section>`;
}

// Qualidade da amostra e dos pressupostos: causas, consequências e, quando possível, a correcção a um clique.
function htmlQualidade(L, r) {
  const itens = L.qualidade || [];
  if (!itens.length) return '';
  const sub = r.tipo === 'descrever'
    ? 'O que pode afectar as conclusões tiradas desta amostra, porque acontece e como corrigir.'
    : 'Os pressupostos do método, verificados nesta amostra: o que falha, porque falha e como corrigir.';
  return `<section class="qualidade" aria-labelledby="tQual"><h3 id="tQual" class="l-titulo">Qualidade da amostra e dos pressupostos</h3>
    <p class="qualidade-sub">${esc(sub)}</p>
    ${itens.map((q, i) => `<div class="q-item ${esc(q.nivel)}"><p><span class="q-nivel">${esc(NIVEL[q.nivel] || 'Nota')}</span><strong>${esc(q.titulo)}.</strong> ${esc(q.texto)}</p>
      ${q.accao && (q.accao.passos || []).length && r === S.resultado ? `<button type="button" class="secundario corrigir" data-acao="corrigir" data-q="${i}">${esc(q.accao.rotulo)}</button>` : ''}</div>`).join('')}
  </section>`;
}

function estudosDe(r) {
  if (!S.estudos.length || !S.resumo) return { escolhidos: [], temas: [] };
  const rotulos = {};
  for (const c of S.resumo.colunas) { const x = rotuloVariavel(c.nome); if (x) rotulos[c.nome] = x; }
  const temas = temasDe(variaveisDoResultado(r), S.resumo.colunas, rotulos);
  return { temas, escolhidos: escolherEstudos(S.estudos, { temas, metodo: r.tipo, pais: S.entrada && S.entrada.pais, maximo: 10 }) };
}

function htmlResultado(r, novo = false) {
  const fonte = (r.graficos && r.graficos[0] && r.graficos[0].fonte) || (S.resumo && S.resumo.fonte);
  const espec = linhaEspec(r);
  const metricas = (r.metricas || []).map((m) => `<div class="metrica${m.fmt === 'txt' ? ' txt' : ''}"><dt>${esc(m.nome)}</dt><dd>${esc(fmtCel(m.valor, m.fmt))}</dd></div>`).join('');
  const avisos = (r.avisos || []).map((a) => `<p class="aviso-res">${esc(a)}</p>`).join('');
  const [q0, ...qs] = r.quadros || [];
  const [g0, ...gs] = r.graficos || [];
  const temDetalhe = !!(r.detalhe && r.detalhe.length);
  const L = leituraValida(r) ? r.leitura : null;
  const { escolhidos, temas } = estudosDe(r);
  S.estudosMostrados = escolhidos;
  const vista = temDetalhe ? `<div class="vista-res" role="group" aria-label="Nível de detalhe">
      <button type="button" data-acao="vista" data-v="resumo" aria-pressed="${!S.detalhe}">Resumo</button>
      <button type="button" data-acao="vista" data-v="detalhe" aria-pressed="${S.detalhe}">Detalhe estatístico</button></div>` : '';
  const largas = gs.filter((g) => g.tipo === 'matriz' || (g.tipo === 'linhas' && g.separar));
  const outras = gs.filter((g) => !largas.includes(g));
  const idx = (g) => r.graficos.indexOf(g);
  return `<article class="cartao-res${novo ? ' novo' : ''}" data-tipo="${esc(r.tipo)}">
    <header class="res-topo"><div><h2>${esc(r.titulo)}</h2>${espec ? `<p class="res-espec">${espec.split(' · ').map((x) => `<span>${esc(x)}</span>`).join(' ')}</p>` : ''}</div>
      <div class="res-accoes">${vista}${(r.graficos || []).length ? '<button type="button" class="secundario" data-acao="excel" title="Gráficos nativos do Excel, com os dados, para editar e personalizar">Gráficos em Excel</button>' : ''}${temQuadros(r) ? '<button type="button" class="secundario" data-acao="latex" title="Quadros no formato booktabs, para artigos e teses">Quadros em LaTeX</button>' : ''}${IA.provedor ? '<button type="button" class="secundario" data-acao="interpretar">Pedir ao assistente Beta</button>' : ''}</div></header>
    ${htmlCaso(r)}
    ${metricas ? `<dl class="metricas">${metricas}</dl>` : ''}${avisos}
    ${L && L.sintese ? `<p class="sintese">${esc(L.sintese)}</p>` : ''}
    ${q0 ? htmlQuadro(q0, 0, fonte) : ''}
    ${g0 ? figuraHtml(g0, 0, false, true) : ''}
    ${L ? htmlLeitura(L) + htmlQualidade(L, r) : htmlDiagnosticos(r.diagnosticos)}
    ${largas.map((g) => figuraHtml(g, idx(g), false, true)).join('')}
    ${outras.length ? `<div class="figs-grade${outras.length > 1 ? ' duas' : ''}">${outras.map((g) => figuraHtml(g, idx(g), false, true)).join('')}</div>` : ''}
    ${qs.map((q, i) => htmlQuadro(q, i + 1, fonte)).join('')}
    ${htmlEstudos(escolhidos, temas)}
    ${S.detalhe ? htmlDetalhe(r, fonte) : temDetalhe ? `<button type="button" class="ver-detalhe" data-acao="vista" data-v="detalhe" data-rolar="1">Ver o detalhe estatístico: hipóteses, valores críticos, diagnósticos teste a teste, quadros completos e a saída do estimador</button>` : ''}
    ${r.codigo ? `<details class="codigo"><summary>Código para reproduzir (Python)</summary><pre><code>${esc(r.codigo)}</code></pre>
      <div class="linha-accoes"><button type="button" class="mini" data-acao="copiar-codigo">Copiar código</button>
      <button type="button" class="mini" data-acao="descarregar-codigo">Descarregar código</button></div>
      <p class="ajuda">O código lê o ficheiro obtido com «Descarregar CSV», no painel de dados, e recria as variáveis desta sessão.</p></details>` : ''}
  </article>`;
}

const temQuadros = (r) => (r.quadros || []).some((q) => q && q.linhas && q.linhas.length)
  || (r.detalhe || []).some((x) => x && x.tipo === 'quadro' && x.quadro && (x.quadro.linhas || []).length);

function specGrafico(r, id) {
  if (String(id).startsWith('d')) {
    const s = r.detalhe && r.detalhe[Number(String(id).slice(1))];
    return s && s.grafico;
  }
  return r.graficos && r.graficos[Number(id)];
}

function quadroPorId(r, id) {
  if (String(id).startsWith('d')) {
    const s = r.detalhe && r.detalhe[Number(String(id).slice(1))];
    return s && s.quadro ? { titulo: s.titulo, ...s.quadro } : null;
  }
  return r.quadros && r.quadros[Number(id)];
}

function mostrarResultado(r, rolar = false, novo = false) {
  const el = $('#resultado');
  S.mostrado = r;
  el.innerHTML = htmlResultado(r, novo);
  $$('.figura', el).forEach((f) => {
    const spec = specGrafico(r, f.dataset.graf);
    if (spec) desenhar(f, spec);
  });
  if (rolar) {
    const topo = el.getBoundingClientRect().top;
    if (topo < 0 || topo > window.innerHeight * 0.6) el.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
}

function registar(r, metodo, args, origem, nota = '') {
  S.historico.unshift({ n: S.historico.length + 1, hora: hora(), metodo, args, origem, nota, conjunto: S.conjunto,
    conjuntoTitulo: S.entrada ? S.entrada.titulo : '', titulo: r.titulo, espec: linhaEspec(r), resultado: r });
  S.rel.feito = null;
  renderRegisto();
  marcarCiclo();
}

const ORIGEM = { copiloto: 'pedido pelo assistente Beta', assistente: 'pedido escrito ao assistente Beta', arranque: 'análise inicial', correccao: 'correcção', caso: 'caso pronto' };

function reabrirHistorico(i) {
  const h = S.historico[i];
  if (!h) return;
  S.resultado = h.resultado;
  if (h.conjunto === S.conjunto) sincronizar(h.metodo, h.args);
  mostrarResultado(h.resultado, true);
  if (h.conjunto !== S.conjunto) aviso(`Este modelo foi estimado com outro conjunto de dados (${h.conjuntoTitulo}).`);
}

function marcarCiclo() {
  const feitos = new Set(S.historico.filter((h) => h.conjunto === S.conjunto).map((h) => h.metodo));
  if (S.rel && S.rel.feito) feitos.add('relatorio');
  if (S.dashFeito) feitos.add('dashboard');
  $$('#metodos [role=tab]').forEach((b) => { if (feitos.has(b.dataset.metodo)) b.dataset.feito = ''; else delete b.dataset.feito; });
  $$('#seccoes [role=tab]').forEach((b) => {
    const g = SECOES.find((x) => x.id === b.dataset.seccao);
    if (g && g.metodos.some((m) => feitos.has(m))) b.dataset.feito = ''; else delete b.dataset.feito;
  });
}

function renderRegisto() {
  $('#nRegisto').textContent = String(S.historico.length);
  $('#listaRegisto').innerHTML = S.historico.map((h, i) => `<li><button type="button" data-acao="reabrir" data-i="${i}">
    <span class="h-hora">${esc(h.hora)}</span><span class="h-titulo">${esc(h.titulo)}</span>
    <span class="h-espec">${esc(h.espec)}${ORIGEM[h.origem] ? ` · ${ORIGEM[h.origem]}${h.nota ? `: ${esc(h.nota)}` : ''}` : ''}</span></button></li>`).join('')
    || '<li class="vazio">Ainda não há análises nesta sessão.</li>';
  $('#btExportarRegisto').disabled = !S.historico.length;
  renderRecentes();
}

function registoCsv() {
  const q = (s) => `"${String(s ?? '').replace(/"/g, '""')}"`;
  const linhas = [['N.º', 'Hora', 'Conjunto de dados', 'Análise', 'Especificação', 'Principais medidas', 'Origem'].map(q).join(';')];
  for (const h of [...S.historico].reverse()) {
    const medidas = (h.resultado.metricas || []).map((m) => `${m.nome}: ${numSemGrupo(m.valor, m.fmt)}`).join('; ');
    linhas.push([h.n, h.hora, h.conjuntoTitulo, h.titulo, h.espec, medidas, ORIGEM[h.origem] || 'utilizador'].map(q).join(';'));
  }
  return '﻿' + linhas.join('\r\n');
}

function quadroTsv(q) {
  const casas = casasColunas(q);
  return [q.colunas.join('\t'), ...q.linhas.map((l, i) => l.map((v, j) => {
    const fc = formatoCelula(q, i, j);
    if (typeof v === 'number' && fc === 'num' && casas[j] !== null) return v.toFixed(casas[j]).replace('.', ',');
    return numSemGrupo(v, fc);
  }).join('\t'))].join('\n');
}

// --------------------------------------------------------- correcções a um clique
// Cada ponto de qualidade pode trazer uma acção: passos simples que mudam a amostra, as transformações ou
// a especificação e voltam a correr a análise. «$dummy» e «$criada» referem-se às variáveis criadas nos passos anteriores.
function origemDireta(v) {
  const c = S.resumo && S.resumo.colunas.find((x) => x.nome === v);
  return c && c.origem && c.origem.de ? { de: c.origem.de, tipo: c.origem.tipo } : null;
}

function variaveisSel(metodo) {
  const s = S.sel[metodo];
  if (!s) return [];
  if (metodo === 'explorar') return s.vars;
  if (metodo === 'var') return s.variaveis;
  if (['mqo', 'binario', 'painel', 'ardl', 'quebras'].includes(metodo)) return [s.y, ...(s.xs || [])];
  if (metodo === 'vec') return s.variaveis;
  if (metodo === 'acp' || metodo === 'agrupamentos') return s.vars;
  if (metodo === 'inferencia') return [s.variavel, ...(s.variaveis || [])];
  return [s.variavel];
}

function trocarNaSel(metodo, antiga, nova) {
  const s = S.sel[metodo];
  const t = (v) => (v === antiga ? nova : v);
  if (metodo === 'explorar') s.vars = [...new Set(s.vars.map(t))];
  else if (metodo === 'var') s.variaveis = [...new Set(s.variaveis.map(t))];
  else if (['mqo', 'binario', 'painel', 'ardl', 'quebras'].includes(metodo)) {
    s.y = t(s.y); s.xs = [...new Set((s.xs || []).map(t))].filter((x) => x !== s.y);
    if (s.assimetricas) s.assimetricas = s.assimetricas.map(t);
  } else if (metodo === 'vec') s.variaveis = [...new Set(s.variaveis.map(t))];
  else if (metodo === 'acp' || metodo === 'agrupamentos') s.vars = [...new Set(s.vars.map(t))];
  else if (metodo === 'inferencia') { s.variavel = t(s.variavel); s.variaveis = (s.variaveis || []).map(t); }
  else s.variavel = t(s.variavel);
}

async function aplicarAccao(accao) {
  const passos = accao.passos || [];
  const criadas = {};
  const sub = (v) => (typeof v === 'string' && v.startsWith('$') ? criadas[v] || v : Array.isArray(v) ? v.map(sub) : v);
  let metodo = TIPO_METODO[(S.resultado || {}).tipo] || S.metodo;
  let correr = false;
  for (const p of passos) {
    if (p.tipo === 'amostra') {
      S.amostra = { inicio: p.inicio || '', fim: p.fim || '' };
      correr = true;
    } else if (p.tipo === 'criar_dummy') {
      const r = await alterar('criar_especial', { tipo: 'dummy', inicio: p.inicio, fim: p.fim });
      await aplicarResumo(r);
      criadas.$dummy = (r.criadas || [])[0];
    } else if (p.tipo === 'criar_transf') {
      const r = await alterar('preparar', { pedidos: [{ variavel: p.variavel, transf: p.transf }] });
      await aplicarResumo(r);
      criadas.$criada = (r.nomes || [])[0];
    } else if (p.tipo === 'metodo') {
      metodo = p.metodo;
    } else if (p.tipo === 'transf') {
      metodo = p.metodo;
      const s = S.sel[metodo];
      s.transf = { ...(s.transf || {}) };
      for (const [orig, tipo] of Object.entries(p.variaveis || {})) {
        // uma variável criada a partir de orig (por exemplo, log_pib) dá lugar à original, com a nova transformação
        for (const v of variaveisSel(metodo)) {
          const o = origemDireta(v);
          if (v !== orig && o && o.de === orig && o.tipo !== 'lag' && !variaveisSel(metodo).includes(orig)) trocarNaSel(metodo, v, orig);
        }
        s.transf[orig] = tipo;
      }
      correr = true;
    } else if (p.tipo === 'sel') {
      metodo = p.metodo;
      const v = Object.fromEntries(Object.entries(p.valores || {}).map(([k, x]) => [k, sub(x)]));
      const s = S.sel[metodo];
      Object.assign(s, v);
      if (metodo === 'mqo') {
        if (v.y) s.transf = Object.fromEntries(Object.entries(s.transf || {}).filter(([k]) => k !== v.y));
        s.xs = (s.xs || []).filter((x) => x && x !== s.y);
      }
      correr = true;
    } else if (p.tipo === 'add_x') {
      metodo = p.metodo;
      const x = sub(p.variavel);
      if (x && !S.sel.mqo.xs.includes(x) && x !== S.sel.mqo.y) S.sel.mqo.xs = [...S.sel.mqo.xs, x];
      correr = true;
    } else if (p.tipo === 'remover_x') {
      metodo = p.metodo;
      const x = p.variavel;
      const s = S.sel.mqo;
      // a variável tal como está no formulário ou, se o formulário tem a versão transformada, essa versão
      s.xs = s.xs.includes(x) ? s.xs.filter((v) => v !== x) : s.xs.filter((v) => (origemDireta(v) || {}).de !== x);
      if (s.transf) delete s.transf[x];
      correr = true;
    }
  }
  if (S.sel.explorar && metodo === 'explorar') renderListaVariaveis();
  S.metodo = metodo;
  renderFormulario();
  if (!correr) {
    const nova = criadas.$dummy || criadas.$criada;
    if (nova) aviso(`Criada a variável ${nova}. Pode usá-la na regressão ou noutros testes.`);
    return;
  }
  await executarMetodo(metodo, argumentos(metodo), { origem: 'correccao', nota: accao.rotulo });
}

// ------------------------------------------------------------------ relatório
function analisesRelatorio() {
  return [...S.historico].reverse().filter((h) => h.conjunto === S.conjunto);
}

function formRelatorio() {
  const R = S.rel;
  const todas = analisesRelatorio();
  const outras = S.historico.length - todas.length;
  const escolhidas = todas.filter((h) => !R.fora.has(h.n));
  const lista = todas.length
    ? `<fieldset><legend>Análises a incluir, pela ordem em que foram feitas</legend><ul class="rel-lista">${todas.map((h) => `<li><label>
        <input type="checkbox" name="rel_analise" value="${h.n}"${R.fora.has(h.n) ? '' : ' checked'}><strong>${esc(h.titulo)}</strong>
        <span>${esc(h.espec)} · ${esc(h.hora)}${ORIGEM[h.origem] ? ` · ${esc(ORIGEM[h.origem])}` : ''}</span></label></li>`).join('')}</ul></fieldset>`
    : '<p class="ajuda">Ainda não há análises deste conjunto de dados. Faça pelo menos uma análise nas secções Análise de dados, Previsão ou Modelos econométricos; cada resultado entra no relatório.</p>';
  const caixa = (nome, on, texto) => `<label class="caixa"><input type="checkbox" name="${nome}"${on ? ' checked' : ''}> ${texto}</label>`;
  const feito = R.feito ? `<p class="rel-feito" role="status">${esc(R.feito.texto)}${R.feito.guardado ? '' : ' <button type="button" class="mini" data-acao="rel-descarregar">Descarregar de novo</button>'}</p>` : '';
  return `<p class="ajuda-metodo">${esc(METODOS.relatorio.ajuda)}</p>
    <div class="campos"><label class="largo">Título<input type="text" name="rel_titulo" maxlength="160" value="${esc(R.titulo)}" placeholder="${esc(`Relatório de análise: ${S.entrada ? S.entrada.titulo : ''}`)}"></label></div>
    <div class="campos"><label>Autor<input type="text" name="rel_autor" maxlength="120" value="${esc(R.autor)}" placeholder="Nome de quem assina"></label>
      <label>Instituição<input type="text" name="rel_instituicao" maxlength="160" value="${esc(R.instituicao)}" placeholder="Opcional"></label></div>
    <div class="campos"><label class="largo">Objectivo do estudo (opcional, entra na introdução)<textarea name="rel_objectivo" rows="2" maxlength="600" placeholder="Ex.: avaliar se a depreciação do kwanza explica a inflação em Angola depois de 2015">${esc(R.objectivo || '')}</textarea></label></div>
    ${lista}
    ${outras > 0 ? `<p class="ajuda">${outras === 1 ? 'Uma análise feita com outro conjunto de dados fica' : `${outras} análises feitas com outros conjuntos de dados ficam`} de fora; escolha esse conjunto no painel de dados para as incluir.</p>` : ''}
    <div class="rel-opcoes">
      ${caixa('rel_figuras', R.figuras, 'Incluir as figuras (Anexo B)')}
      ${caixa('rel_detalhe', R.detalhe, 'Incluir no Anexo A os quadros do detalhe estatístico')}
      ${caixa('rel_estudos', R.estudos, 'Incluir os estudos comparativos e confrontar os resultados com eles')}
    </div>
    <ol class="rel-plano">
      <li>Folha de rosto, com o logótipo da Data Kapital</li>
      <li>Introdução: contexto, objectivo e estrutura do relatório</li>
      <li>Aspectos metodológicos: dados e métodos, com as citações de cada teste e estimador</li>
      ${R.estudos ? '<li>Estudos comparativos: o que a literatura encontrou sobre os mesmos temas</li>' : ''}
      <li>Apresentação e discussão dos resultados${R.estudos ? ', com a indicação de se se verificou a mesma situação dos estudos' : ''}</li>
      <li>Bibliografia, no formato da APA</li>
      <li>Anexo A: tabelas${R.figuras ? '; Anexo B: figuras' : ''}</li>
    </ol>
    ${feito}
    <p id="relEstado" class="ajuda" role="status" aria-live="polite">${R.aGerar ? 'A preparar o relatório…' : ''}</p>
    <div class="linha-accoes"><button type="submit" class="primario"${!escolhidas.length || R.aGerar ? ' disabled' : ''}>${R.aGerar ? 'A gerar o relatório…' : esc(METODOS.relatorio.accao)}</button>
      <button type="button" class="secundario" data-acao="rel-pptx"${!escolhidas.length || R.aGerar ? ' disabled' : ''}>${R.aGerar === 'pptx' ? 'A preparar a apresentação…' : 'Apresentação em PowerPoint'}</button></div>
    <p class="ajuda">A apresentação usa as mesmas análises, o título e o autor: uma capa, um diapositivo por análise, com os indicadores, a leitura e o gráfico principal, e uma nota final com a fonte dos dados.</p>`;
}

function lerRelatorio() {
  const f = $('#fMetodo');
  const R = S.rel;
  const val = (n) => (f.elements[n] ? f.elements[n].value.trim() : '');
  const marcado = (n) => !!(f.elements[n] && f.elements[n].checked);
  if (!f.elements.rel_titulo) return;
  Object.assign(R, { titulo: val('rel_titulo'), autor: val('rel_autor'), instituicao: val('rel_instituicao'), objectivo: val('rel_objectivo'),
    figuras: marcado('rel_figuras'), detalhe: marcado('rel_detalhe'), estudos: marcado('rel_estudos') });
  for (const i of $$('input[name="rel_analise"]', f)) {
    const n = Number(i.value);
    if (i.checked) R.fora.delete(n); else R.fora.add(n);
  }
  const nenhuma = !analisesRelatorio().some((h) => !R.fora.has(h.n));
  if (!R.aGerar) for (const b of $$('button[type=submit], button[data-acao="rel-pptx"]', f)) b.disabled = nenhuma;
}

function rotulosConjunto() {
  const rot = {};
  if (S.resumo) for (const c of S.resumo.colunas) { const r = rotuloVariavel(c.nome); if (r) rot[c.nome] = r; }
  return rot;
}

const nomeRelatorio = () => `Relatório Beta ${new Date().toLocaleDateString('sv-SE')}.docx`;
const MIME_DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

async function gerarRelatorioWord(botao) {
  lerRelatorio();
  const R = S.rel;
  const analises = analisesRelatorio().filter((h) => !R.fora.has(h.n));
  if (!analises.length) { aviso('Escolha pelo menos uma análise para o relatório.'); return; }
  R.aGerar = true;
  R.feito = null;
  renderFormulario();
  const progresso = (t) => { const el = $('#relEstado'); if (el) el.textContent = t; };
  try {
    const { gerarRelatorio } = await import('./relatorio.js');
    const logotipo = await fetch('assets/dk-logo-claro.png').then((r) => (r.ok ? r.arrayBuffer() : null)).then((b) => (b ? new Uint8Array(b) : null)).catch(() => null);
    const out = await gerarRelatorio({ analises, entrada: S.entrada, resumo: S.resumo, estudos: S.estudos, rotulos: rotulosConjunto(), logotipo, progresso,
      opcoes: { titulo: R.titulo, autor: R.autor, instituicao: R.instituicao, objectivo: R.objectivo, figuras: R.figuras, detalhe: R.detalhe, estudos: R.estudos } });
    R.ultimo = out;
    progresso('A guardar o ficheiro');
    const guardado = await descarregar({ nome: nomeRelatorio(), dados: out.blob, mime: MIME_DOCX, botao });
    const partes = [`${out.tabelas} ${out.tabelas === 1 ? 'tabela' : 'tabelas'} no Anexo A`];
    if (out.figuras) partes.push(`${out.figuras} ${out.figuras === 1 ? 'figura' : 'figuras'} no Anexo B`);
    partes.push(`${out.referencias} ${out.referencias === 1 ? 'referência' : 'referências'}`);
    R.feito = { guardado, texto: `Relatório gerado com ${analises.length === 1 ? 'uma análise' : `${analises.length} análises`}: ${partes.slice(0, -1).join(', ')} e ${partes[partes.length - 1]}.${guardado ? '' : ' O ficheiro ainda não foi guardado.'}` };
  } catch (e) {
    aviso(`Não foi possível gerar o relatório: ${(e && e.message) || e}`, 'erro');
  } finally {
    R.aGerar = false;
    if (S.metodo === 'relatorio') renderFormulario(); else marcarCiclo();
  }
}

// ------------------------------------------------------------------ partilha: apresentação, LaTeX e imagens
const MIME_PPTX = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const dataExtenso = (d = new Date()) => `${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}`;
let partilhaMod = null;
const partilha = async () => (partilhaMod ||= await import('./partilha.js'));

async function gerarApresentacao(botao) {
  lerRelatorio();
  const R = S.rel;
  const analises = analisesRelatorio().filter((h) => !R.fora.has(h.n));
  if (!analises.length) { aviso('Escolha pelo menos uma análise para a apresentação.'); return; }
  R.aGerar = 'pptx';
  renderFormulario();
  const progresso = (t) => { const el = $('#relEstado'); if (el) el.textContent = t; };
  progresso('A preparar a apresentação…');
  try {
    const P = await partilha();
    const blob = await P.apresentacaoPptx({ analises: analises.map((h) => ({ resultado: h.resultado, espec: h.espec })),
      titulo: R.titulo || `Análise de dados: ${S.entrada ? S.entrada.titulo : ''}`.replace(/: $/, ''),
      subtitulo: R.objectivo || (S.entrada ? S.entrada.titulo : ''), autor: [R.autor, R.instituicao].filter(Boolean).join(', '),
      fonte: S.resumo && S.resumo.fonte, data: dataExtenso() });
    progresso('A guardar o ficheiro');
    const ok = await descarregar({ nome: `Apresentação Beta ${new Date().toLocaleDateString('sv-SE')}.pptx`, dados: blob, mime: MIME_PPTX, botao });
    R.feito = { guardado: true, texto: `Apresentação ${ok ? 'gerada' : 'preparada, mas ainda não guardada,'} com ${analises.length === 1 ? 'uma análise' : `${analises.length} análises`} e ${analises.length + 2} diapositivos.` };
  } catch (e) {
    aviso(`Não foi possível gerar a apresentação: ${(e && e.message) || e}`, 'erro');
  } finally {
    R.aGerar = false;
    if (S.metodo === 'relatorio') renderFormulario(); else marcarCiclo();
  }
}

const LAT = { r: null, texto: '' };
async function abrirLatex(r) {
  const P = await partilha();
  const fonte = (r.graficos && r.graficos[0] && r.graficos[0].fonte) || (S.resumo && S.resumo.fonte) || '';
  LAT.r = r;
  LAT.texto = P.resultadoLatex(r, { fonte, conjunto: S.entrada && S.entrada.titulo, data: dataExtenso() });
  const n = P.quadrosDoResultado(r).length;
  const pacotes = LAT.texto.includes('\\begin{longtable}') ? '\\usepackage{booktabs} e \\usepackage{longtable}' : '\\usepackage{booktabs}';
  $('#latexInfo').textContent = `${n === 1 ? 'Um quadro' : `${n} quadros`} de «${r.titulo}», com título, rótulo e nota com a fonte. Cole o código no documento e acrescente ${pacotes} ao preâmbulo.`;
  $('#latexCodigo').value = LAT.texto;
  $('#dlgLatex').showModal();
  $('#latexCodigo').scrollTop = 0;
}

async function descarregarLatex(botao) {
  if (!LAT.r) return;
  const nome = nomeFicheiro(`Quadros ${LAT.r.titulo}`, 'tex');
  if ((await obterDownloads()) === 'navegador') { await descarregar({ nome, dados: LAT.texto, mime: 'application/x-tex', botao }); return; }
  const zip = zipFicheiros([{ nome, dados: LAT.texto }]);
  await descarregar({ nome: nome.replace(/\.tex$/, '.zip'), dados: zip, mime: 'application/zip', botao });
}

const IMG = { spec: null, url: null, blob: null, vez: 0, temporizador: null };
function abrirImagem(r, id) {
  const spec = specGrafico(r, id);
  if (!spec) return;
  IMG.spec = spec;
  const f = $('#fImagem');
  f.elements.img_titulo.value = spec.titulo || r.titulo;
  f.elements.img_sub.value = spec.titulo && spec.titulo !== r.titulo ? r.titulo : (S.entrada ? S.entrada.titulo : '');
  f.elements.img_fonte.value = String(spec.fonte || (S.resumo && S.resumo.fonte) || '').replace(/\.$/, '');
  $('#dlgImagem').showModal();
  desenharImagem();
}

function linhaFonteImagem(f) {
  const fonte = f.elements.img_fonte.value.trim().replace(/\.$/, '');
  return `${fonte ? `Fonte: ${fonte}. ` : ''}Cálculos Data Kapital.`;
}

async function desenharImagem() {
  const f = $('#fImagem');
  const vez = ++IMG.vez;
  const bt = $('#btImagem');
  bt.disabled = true;
  $('#imgEstado').textContent = 'A preparar a imagem…';
  try {
    const P = await partilha();
    const formato = f.elements.img_formato.value;
    const blob = await P.cartaoPng(IMG.spec, { formato, titulo: f.elements.img_titulo.value.trim(), subtitulo: f.elements.img_sub.value.trim(), fonte: linhaFonteImagem(f) });
    if (vez !== IMG.vez) return false;
    if (IMG.url) URL.revokeObjectURL(IMG.url);
    IMG.blob = blob;
    IMG.url = URL.createObjectURL(blob);
    const img = $('#imgPrevia');
    img.src = IMG.url;
    img.dataset.formato = formato;
    $('#imgEstado').textContent = formato === 'quadrado' ? 'Quadrada, 1080 × 1080 píxeis.' : 'Horizontal, 1600 × 900 píxeis.';
    bt.disabled = false;
    return true;
  } catch (e) {
    if (vez === IMG.vez) $('#imgEstado').textContent = `Não foi possível preparar a imagem: ${(e && e.message) || e}`;
    return false;
  }
}

function irParaRelatorio() {
  S.metodo = 'relatorio';
  renderFormulario();
  mostrarVista('analise');
  const f = $('#fMetodo');
  f.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  $('#seccoes [data-seccao="relatorio"]').focus({ preventScroll: true });
}

// ------------------------------------------------------------------ tema
// Em claude.ai, o tema vem do visualizador (data-theme na raiz) e o botão fica escondido; no site, o botão alterna e guarda a escolha.
function aplicarTema(tema) {
  const raiz = document.documentElement;
  if (tema === 'dark' || tema === 'light') raiz.dataset.theme = tema;
  const escuro = (raiz.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) === 'dark';
  const b = $('#btTema');
  b.setAttribute('aria-label', escuro ? 'Mudar para o tema claro' : 'Mudar para o tema escuro');
  b.title = b.getAttribute('aria-label');
}

// ---------------------------------------------------------------- copiloto
function renderCopEstado() {
  const el = $('#copEstado');
  const activo = !!IA.provedor;
  const ocupado = S.aPedir || S.aExecutar;
  $$('#pCopiloto [data-tarefa]').forEach((b) => { b.disabled = !activo || ocupado; });
  $$('#fChat textarea, #fChat button[type=submit], #pCopiloto [data-ass]').forEach((b) => { b.disabled = ocupado || b.classList.contains('escolhido'); });
  $('#btParar').hidden = !S.aPedir;
  $('#copTarefasIA').hidden = !activo;
  $('#pCopiloto').dataset.ia = activo ? 'sim' : 'nao';
  if (IA.estado === 'a-ligar') el.textContent = 'A ligar a IA do assistente…';
  else if (S.aExecutar) el.textContent = 'A preparar e a estimar o seu pedido…';
  else if (activo) el.textContent = 'Estima o que escreve e responde às suas dúvidas, agora também com IA.';
  else el.textContent = 'Estima o que escreve e responde às suas dúvidas sobre o Beta, a estatística e a econometria.';
  $('#copNota').textContent = activo
    ? 'As estimações correm no motor do Beta, neste navegador. A IA vê os resultados, não os dados, e os números que cita são conferidos.'
    : 'O pedido é lido com as regras do Beta e tudo corre neste navegador.';
  $$('[data-acao="interpretar"]').forEach((b) => { b.hidden = !activo; });
}

function contextoIA() {
  const partes = [];
  const rot = {};
  if (S.resumo) for (const c of S.resumo.colunas) { const r = rotuloVariavel(c.nome); if (r) rot[c.nome] = r; }
  partes.push(`CONJUNTO DE DADOS ACTIVO: ${S.entrada ? S.entrada.titulo : 'nenhum'}${S.entrada && S.entrada.frequencia ? ` (frequência ${S.entrada.frequencia})` : ''}.`);
  if (semTempo()) partes.push(`ESTRUTURA: ${estruturaTexto()}. Não há coluna de tempo: a raiz unitária, o ARIMA e o VAR não se aplicam a este conjunto.`);
  if (S.resumoIA) partes.push('RESUMO DO CONJUNTO (sem valores individuais):\n' + JSON.stringify(arredondar(S.resumoIA)));
  if (Object.keys(rot).length) partes.push('SIGNIFICADO DAS VARIÁVEIS:\n' + JSON.stringify(rot));
  if (S.entrada && S.entrada.nota) partes.push('NOTA SOBRE OS DADOS: ' + S.entrada.nota);
  partes.push(S.resultado ? 'RESULTADOS DO MOTOR (resultado actual, com a leitura e a avaliação da qualidade escritas pelo motor):\n' + JSON.stringify(compacto(S.resultado, 40000)) : 'Ainda não há resultados nesta sessão.');
  const est = (S.estudosMostrados || []).slice(0, 8).map(({ e }) => ({ citacao: citacao(e, true), regiao: e.regiao, geografia: e.geografia, periodo: e.periodo,
    tipologia: e.tipologia, conclusao: e.conclusao }));
  partes.push(est.length
    ? 'ESTUDOS SOBRE O TEMA (base verificada do Beta, mostrada ao utilizador; são os únicos estudos que podes citar, no formato autor-data):\n' + JSON.stringify(est)
    : 'Não há estudos da base do Beta para o tema do resultado actual: não cites estudos.');
  partes.push(IA.ferramentas
    ? 'Tens ferramentas que correm o motor da DK no navegador do utilizador; cada análise aparece no ecrã dele. Usa-as quando precisares de números que não tens. Não repitas análises já feitas.'
    : 'Não tens ferramentas nesta vista: diz ao utilizador que análise fazer e com que opções, nas secções Análise de dados, Previsão e Modelos econométricos, onde também pode transformar as variáveis e escolher a amostra.');
  return partes.join('\n\n');
}

function arredondar(o) {
  if (typeof o === 'number') return arred(o, 6);
  if (Array.isArray(o)) return o.map(arredondar);
  if (o && typeof o === 'object') return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, arredondar(v)]));
  return o;
}

// Resultado sem gráficos nem código, com números arredondados, abaixo de um limite de caracteres.
function compacto(r, limite = 28000) {
  const L = leituraValida(r) ? r.leitura : null;
  const base = {
    modelo: r.titulo, especificacao: r.especificacao,
    metricas: (r.metricas || []).map((m) => [m.nome, m.valor]),
    leitura: L ? { sintese: L.sintese, seccoes: L.seccoes, qualidade: (L.qualidade || []).map((q) => ({ nivel: q.nivel, titulo: q.titulo, texto: q.texto, correccao: q.accao ? q.accao.rotulo : null })) } : null,
    diagnosticos: (r.diagnosticos || []).map((d) => ({ nome: d.nome, estatistica: d.estatistica, p: d.p, estado: d.estado, leitura: d.texto })),
    avisos: r.avisos || [],
  };
  let quadros = (r.quadros || []).map((q) => ({ titulo: q.titulo, colunas: q.colunas, linhas: q.linhas, notas: q.notas, recolhido: !!q.recolhido }));
  const medir = () => JSON.stringify(arredondar({ ...base, quadros })).length;
  if (medir() > limite) quadros = quadros.map((q) => ({ ...q, linhas: q.linhas.slice(0, 24) }));
  while (medir() > limite && quadros.some((q) => q.recolhido)) quadros.splice(quadros.findLastIndex((q) => q.recolhido), 1);
  while (medir() > limite && quadros.length > 1) quadros.pop();
  return arredondar({ ...base, quadros: quadros.map(({ recolhido, ...q }) => q) });
}

function semGraficos(r) {
  if (!r || typeof r !== 'object') return r;
  const { graficos, codigo, ...resto } = r;
  return resto;
}

function coletar(o, conj) {
  if (o === null || o === undefined) return;
  if (typeof o === 'number') { if (Number.isFinite(o)) { conj.add(o); conj.add(arred(o, 6)); } return; }
  if (typeof o === 'string') { for (const m of o.matchAll(/\d+(?:[.,]\d+)?/g)) conj.add(Number(m[0].replace(',', '.'))); return; }
  if (Array.isArray(o)) { for (const v of o) coletar(v, conj); return; }
  if (typeof o === 'object') for (const v of Object.values(o)) coletar(v, conj);
}

function numerosPermitidos(pedido) {
  const conj = new Set();
  coletar(S.resumoIA, conj);
  coletar(semGraficos(S.resultado), conj);
  if (S.resumo) { coletar([S.resumo.inicio, S.resumo.fim, S.resumo.linhas], conj); coletar(S.resumo.colunas, conj); }
  if (S.entrada) coletar([S.entrada.titulo, S.entrada.fonte, S.entrada.nota], conj);
  coletar((S.estudosMostrados || []).map(({ e }) => [e.ano, e.periodo, e.titulo, e.conclusao, e.revista, e.volume, e.numero, e.paginas, e.nota]), conj);
  coletar(pedido, conj);
  return conj;
}

const lista = (v) => (Array.isArray(v) ? v.map(String) : typeof v === 'string' ? v.split(/[,;]\s*/).filter(Boolean) : []);

function ferramentas(permitidos, bolha) {
  const corre = async (metodo, args) => {
    const r = await executarMetodo(metodo, args, { origem: 'copiloto' });
    sincronizar(metodo, args);
    coletar(semGraficos(r), permitidos);
    actividade(bolha, `Fez: ${r.titulo}`, true);
    return compacto(r);
  };
  const exec = {
    resumo_dados: async () => S.resumoIA || Motor.chamar('resumo_ia', { nome: S.conjunto }),
    criar_variavel: async (i) => {
      const r = await alterar('transformar', { variavel: String(i.variavel), tipo: String(i.tipo), lag: inteiro(i.lag, 1) });
      await aplicarResumo(r);
      renderFormulario();
      const nova = r.colunas.find((c) => c.nome === r.criada);
      actividade(bolha, `Criou a variável ${r.criada}`);
      return { criada: r.criada, observacoes: nova ? nova.n : null };
    },
    teste_inferencial: (i) => {
      const testes = ['media', 'periodos', 'duas_variaveis', 'anova', 'correlacao', 'normalidade'];
      const teste = testes.includes(i.teste) ? i.teste : 'media';
      return corre('inferencia', { teste, variavel: i.variavel ? String(i.variavel) : null, variaveis: lista(i.variaveis),
        valor: Number(i.valor) || 0, cortes: lista(i.cortes), emparelhado: !!i.emparelhado,
        alternativa: ['bilateral', 'maior', 'menor'].includes(i.alternativa) ? i.alternativa : 'bilateral', alfa: 0.05 });
    },
    estatisticas_descritivas: (i) => corre('explorar', { variaveis: lista(i.variaveis) }),
    estimar_mqo: (i) => corre('mqo', { y: String(i.y), xs: lista(i.xs), constante: true,
      erros: ['HC1', 'HAC', 'nonrobust', 'cluster'].includes(i.erros) ? i.erros : (S.resumo && S.resumo.estrutura === 'painel' ? 'cluster' : 'HC1') }),
    testar_raiz_unitaria: (i) => corre('raiz', { variavel: String(i.variavel), regressao: i.regressao === 'ct' ? 'ct' : 'c' }),
    estimar_arima: (i) => {
      const passos = Math.min(24, Math.max(1, inteiro(i.passos, 8)));
      const manual = i.automatico === false || (i.automatico === undefined && (i.p !== undefined || i.q !== undefined));
      return corre('arima', manual
        ? { variavel: String(i.variavel), automatico: false, p: inteiro(i.p, 1), d: i.d === undefined || i.d === null ? null : inteiro(i.d, null), q: inteiro(i.q, 0), passos }
        : { variavel: String(i.variavel), automatico: true, passos });
    },
    estudos_relacionados: async (i) => {
      const temas = lista(i.temas).filter((t) => TEMAS[t]);
      const escolhidos = temas.length
        ? escolherEstudos(S.estudos, { temas, metodo: (S.resultado || {}).tipo, pais: S.entrada && S.entrada.pais, maximo: 10 })
        : (S.estudosMostrados && S.estudosMostrados.length ? S.estudosMostrados : estudosDe(S.resultado || {}).escolhidos);
      for (const { e } of escolhidos) coletar([e.ano, e.periodo, e.titulo, e.conclusao, e.volume, e.numero, e.paginas], permitidos);
      return { estudos: escolhidos.map(({ e }) => ({ citacao: citacao(e, true), referencia_apa: referenciaApa(e).map((x) => x.t).join(''),
        regiao: e.regiao, geografia: e.geografia, periodo: e.periodo, frequencia: e.frequencia, metodo: e.metodo, tipologia: e.tipologia, conclusao: e.conclusao })) };
    },
    prever_alisamento: (i) => corre('alisamento', { variavel: String(i.variavel),
      metodo: ['auto', 'simples', 'holt', 'holt_amortecido', 'hw_aditivo', 'hw_multiplicativo'].includes(i.metodo) ? i.metodo : 'auto',
      passos: Math.min(24, Math.max(1, inteiro(i.passos, 8))) }),
    prever_medias_moveis: (i) => corre('medias_moveis', { variavel: String(i.variavel), janela: i.janela ? inteiro(i.janela, 3) : 'auto', ponderada: false,
      passos: Math.min(24, Math.max(1, inteiro(i.passos, 8))) }),
    comparar_previsoes: (i) => corre('comparar', { variavel: String(i.variavel), teste: i.teste ? inteiro(i.teste, null) : null,
      passos: Math.min(24, Math.max(1, inteiro(i.passos, 8))) }),
    estimar_vec: (i) => corre('vec', { variaveis: lista(i.variaveis).slice(0, 5), deterministico: ['co', 'ci', 'coli'].includes(i.deterministico) ? i.deterministico : 'co',
      rank: null, criterio: 'aic', max_lags: null, passos: Math.min(24, Math.max(1, inteiro(i.passos, 8))) }),
    estimar_arch: (i) => corre('arch', { variavel: String(i.variavel), modelo: ['garch', 'gjr', 'arch'].includes(i.modelo) ? i.modelo : 'garch',
      q: Math.min(4, Math.max(1, inteiro(i.q, 1))), distribuicao: i.distribuicao === 't' ? 't' : 'normal', media: 'constante', passos: 10 }),
    estimar_logit_probit: (i) => corre('binario', { y: String(i.y), xs: lista(i.xs), modelo: i.modelo === 'probit' ? 'probit' : 'logit',
      condicao: ['>', '>=', '<', '<=', '=='].includes(i.condicao) ? i.condicao : '>', valor: Number.isFinite(Number(i.valor)) && i.valor !== null && i.valor !== undefined ? Number(i.valor) : null }),
    estimar_var: (i) => corre('var', { variaveis: lista(i.variaveis), criterio: ['aic', 'bic', 'hqic'].includes(i.criterio) ? i.criterio : 'aic', max_lags: null, passos: Math.min(24, Math.max(1, inteiro(i.passos, 8))), estacionar: i.estacionar !== false }),
  };
  return FERRAMENTAS.map((f) => ({
    ...f,
    execute: async (input, ctx) => {
      if (ctx && ctx.signal && ctx.signal.aborted) throw new Error('Pedido interrompido.');
      try {
        const out = await exec[f.name](input || {});
        const txt = JSON.stringify(out);
        return txt.length > 30000 ? JSON.stringify(compactoMinimo(out)) : out;
      } catch (e) {
        actividade(bolha, `O motor recusou: ${e.message}`);
        throw new Error(e.message);
      }
    },
  }));
}

function compactoMinimo(o) {
  return { ...o, quadros: (o.quadros || []).slice(0, 1).map((q) => ({ ...q, linhas: q.linhas.slice(0, 12) })) };
}

function adicionarMsg(quem, texto) {
  const div = document.createElement('div');
  div.className = `msg ${quem}`;
  if (quem === 'eu') div.textContent = texto;
  else div.innerHTML = '<ul class="msg-actividade" hidden></ul><div class="msg-corpo"><p class="a-pensar">A pensar…</p></div><div class="msg-rodape" hidden></div>';
  $('#conversa').append(div);
  $('#copBoasVindas').hidden = true;
  rolarConversa();
  $('#btLimpar').hidden = false;
  return div;
}

function actividade(bolha, texto, verAnalise = false) {
  const ul = $('.msg-actividade', bolha);
  if (!ul) return;
  ul.hidden = false;
  const li = document.createElement('li');
  li.textContent = texto;
  if (verAnalise) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'ligacao';
    b.textContent = 'Ver no painel de análise';
    b.onclick = () => { fecharAssistente(false); mostrarVista('analise'); $('#resultado').scrollIntoView({ block: 'start' }); };
    li.append(' ', b);
  }
  ul.append(li);
}

function pintar(bolha, texto) {
  const corpo = $('.msg-corpo', bolha);
  corpo.innerHTML = textoParaHtml(texto, null).html;
  const c = $('#copCorpo');
  if (c && c.scrollHeight - c.scrollTop - c.clientHeight < 120) c.scrollTop = c.scrollHeight;
}

function textoLimpo(t) {
  return t.replace(/\*\*([^*]+)\*\*/g, '$1').replace(/^#{1,6}\s+/gm, '').replace(/^[-*]\s+/gm, '• ');
}

function finalizar(bolha, texto, permitidos, nota) {
  const corpo = $('.msg-corpo', bolha);
  const rodape = $('.msg-rodape', bolha);
  if (!texto) {
    corpo.innerHTML = '';
  } else {
    const v = textoParaHtml(texto, [...permitidos]);
    corpo.innerHTML = v.html;
    const selo = v.total === 0 ? '<span class="selo neutro">Sem números a conferir</span>'
      : v.suspeitos === 0 ? `<span class="selo ok">${v.total === 1 ? 'O número citado consta' : `Os ${v.total} números citados constam`} dos resultados do motor</span>`
        : `<span class="selo atencao">${v.suspeitos} de ${v.total} números sem correspondência nos resultados: confirme-os</span>`;
    rodape.innerHTML = `${selo}<button type="button" class="mini" data-acao="copiar-msg">Copiar texto</button>`;
    rodape.hidden = false;
    bolha.dataset.texto = textoLimpo(texto);
  }
  if (nota) {
    const p = document.createElement('p');
    p.className = 'msg-nota';
    p.textContent = nota;
    corpo.append(p);
  }
}

const ERROS_IA = {
  rate_limited: 'Atingiu o limite de pedidos ao assistente Beta por agora. Tente de novo mais tarde.',
  session_expired: 'A sessão expirou. Volte a entrar na sua conta e repita o pedido.',
  prompt_too_large: 'O pedido ficou demasiado grande. Limpe a conversa e tente de novo.',
  empty_completion: 'O assistente Beta não produziu resposta. Reformule ou simplifique o pedido.',
  refused: 'O assistente Beta não respondeu a este pedido. Reformule-o.',
  limite: `Atingiu o limite de ${CONFIG.limitePedidosSessao} pedidos ao assistente Beta nesta sessão. Recarregue a página para continuar.`,
  tools_unavailable: 'Nesta vista o assistente Beta não pode correr o motor. Repita o pedido: a resposta usará os resultados já obtidos.',
};
const ERROS_FIM = ['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed', 'indisponivel'];

async function pedirCopiloto(tarefa, textoLivre) {
  if (S.aPedir || !IA.provedor) return;
  if ((tarefa === 'interpretar' || tarefa === 'redigir') && !S.resultado) {
    aviso('Faça primeiro uma análise; depois peça ao assistente Beta que a interprete.');
    return;
  }
  const pergunta = $('#inPergunta').value.trim();
  const pedido = tarefa === 'chat' ? textoLivre : PEDIDOS[tarefa](pergunta);
  const rotulo = tarefa === 'chat' ? textoLivre
    : { sugerir: 'Sugerir a próxima análise', interpretar: `Interpretar: ${S.resultado ? S.resultado.titulo : ''}`, redigir: `Redigir para o relatório: ${S.resultado ? S.resultado.titulo : ''}` }[tarefa]
      + (tarefa === 'sugerir' && pergunta ? ` para «${pergunta}»` : '');
  abrirAssistente();
  adicionarMsg('eu', rotulo);
  const bolha = adicionarMsg('ia', '');
  const permitidos = numerosPermitidos(pedido);
  const ctl = new AbortController();
  S.controlador = ctl;
  S.aPedir = true;
  renderCopEstado();
  const historico = S.conversa.slice(-8);
  while (historico.length && historico[0].role !== 'user') historico.shift();
  try {
    const { texto, cortado } = await perguntarIA({
      modo: S.modo, tarefa, contexto: contextoIA(), signal: ctl.signal,
      turnos: [...historico, { role: 'user', content: pedido }],
      ferramentas: IA.ferramentas ? ferramentas(permitidos, bolha) : [],
      onTexto: (t) => pintar(bolha, t),
    });
    S.conversa.push({ role: 'user', content: pedido }, { role: 'assistant', content: texto });
    finalizar(bolha, texto, permitidos, cortado ? 'A resposta ficou incompleta. Peça menos de cada vez.' : '');
  } catch (e) {
    const code = (e && e.code) || 'upstream_error';
    const parcial = e && e.text;
    if (ERROS_FIM.includes(code)) {
      bolha.remove();
      IA.provedor = null;
      IA.motivo = code === 'not_granted' ? 'A IA do assistente não foi autorizada nesta vista. O assistente continua a estimar o que escreve e a responder com a base de conhecimento do Beta.'
        : 'A IA do assistente não está disponível nesta conta ou vista. O assistente continua a estimar o que escreve e a responder com a base de conhecimento do Beta.';
      aviso(IA.motivo);
      // A dúvida não fica sem resposta: responde a base de conhecimento do Beta.
      if (tarefa === 'chat' && textoLivre) responderDuvidaLocal(textoLivre, null, adicionarMsg('ia', '')).catch(() => null);
    } else {
      if (code === 'tools_unavailable') IA.ferramentas = false;
      const nota = code === 'cancelled' ? 'Pedido interrompido.' : ERROS_IA[code] || 'A ligação ao assistente Beta falhou. Pode repetir o pedido.';
      finalizar(bolha, code === 'refused' ? '' : parcial || '', permitidos, nota);
      if (parcial && code !== 'refused') S.conversa.push({ role: 'user', content: pedido }, { role: 'assistant', content: parcial });
    }
  } finally {
    S.aPedir = false;
    S.controlador = null;
    renderCopEstado();
  }
}

// ---------------------------------------------------------------- assistente: pedidos escritos
// O assistente lê o pedido (assistente.js), monta a folha com as variáveis do catálogo, corre o método no motor e resume
// o resultado na conversa. As dúvidas respondem-se pela base de conhecimento do Beta ou, quando existe, pela IA.
const ASS = { glossario: null, banco: null, problemas: null, planos: new Map(), n: 0 };
const rolarConversa = () => { const c = $('#copCorpo'); if (c) c.scrollTop = c.scrollHeight; };
const MESES_NOME = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const periodoExtenso = (r) => {
  const s = String(r || '');
  let m = /^(\d{4})-(\d{1,2})$/.exec(s);
  if (m) return `${MESES_NOME[Number(m[2]) - 1]} de ${m[1]}`;
  m = /^(\d{4})\s*[TtQq](\d)$/.exec(s);
  if (m) return `${m[2]}.º trimestre de ${m[1]}`;
  return s;
};

async function baseConhecimento() {
  if (!ASS.glossario) {
    try { ASS.glossario = (await (await fetch('data/glossario.json')).json()).entradas || []; } catch { ASS.glossario = null; }
  }
  if (!ASS.banco) {
    try { ASS.banco = (await (await fetch('data/desafios.json')).json()).perguntas || []; } catch { ASS.banco = null; }
  }
  return { glossario: ASS.glossario || [], banco: ASS.banco || [] };
}

// Problemas de investigação que o assistente reconhece pelo nome (crowding out, pass-through…), com as propostas de
// variáveis e de modelo feitas com as séries do catálogo (data/problemas.json).
async function problemasConhecidos() {
  if (!ASS.problemas) {
    try { ASS.problemas = (await (await fetch('data/problemas.json')).json()).problemas || []; } catch { ASS.problemas = null; }
  }
  return ASS.problemas || [];
}

// A folha activa, como o assistente a vê: colunas numéricas com os rótulos e a origem de cada uma.
function folhaParaAssistente() {
  if (!S.resumo || !S.entrada) return null;
  const e = S.entrada;
  const base = S.catalogo.some((x) => x.id === e.id && x.ficheiro);
  return { id: e.id, base, frequencia: S.resumo.frequencia || e.frequencia || null, origens: e.origens || {},
    colunas: S.resumo.colunas.filter((c) => c.tipo === 'numérica').map((c) => ({ nome: c.nome, rotulo: rotuloVariavel(c.nome) || '' })) };
}

// Procura no catálogo um termo que o assistente não reconheceu (só bases do catálogo, não as folhas do utilizador).
function pesquisarParaAssistente(termo) {
  for (const { e, vars } of pesquisarCatalogo(termo)) {
    if (!e.ficheiro || classeDe(e) === MEUS_DADOS || ['macro-eua', 'longley'].includes(e.id) || !vars.length) continue;
    return { id: e.id, v: vars[0].nome, rotulo: partirRotulo(vars[0].rotulo).nome || vars[0].rotulo };
  }
  return null;
}

function esperarMotor(limite = 120000) {
  if (S.motorPronto) return Promise.resolve();
  return new Promise((ok, falha) => {
    const t0 = Date.now();
    const id = setInterval(() => {
      if (S.motorPronto) { clearInterval(id); ok(); } else if (S.motorFalhou || Date.now() - t0 > limite) {
        clearInterval(id);
        falha(new Error(S.motorFalhou ? 'O motor de cálculo não arrancou. Recarregue a página e repita o pedido.' : 'O motor de cálculo ainda não está pronto. Repita o pedido dentro de momentos.'));
      }
    }, 250);
  });
}

// Escreve na bolha: o corpo (HTML já escapado) e, por baixo, os botões de acção.
function escreverBolha(bolha, html, accoes = []) {
  const corpo = $('.msg-corpo', bolha);
  corpo.innerHTML = html;
  let caixa = $('.msg-accoes', bolha);
  if (!caixa) { caixa = document.createElement('div'); caixa.className = 'msg-accoes'; bolha.append(caixa); }
  caixa.innerHTML = accoes.map((a) => `<button type="button" class="${a.principal ? 'primario' : 'secundario'} mini-acc" data-ass="${esc(a.ass)}"${Object.entries(a.dados || {})
    .map(([k, v]) => ` data-${k}="${esc(v)}"`).join('')}>${esc(a.rotulo)}</button>`).join('');
  caixa.hidden = !accoes.length;
  bolha.dataset.texto = corpo.textContent.trim();
  rolarConversa();
}
const chipsHtml = (lista, titulo = '') => (lista.length ? `${titulo ? `<p class="msg-sub">${esc(titulo)}</p>` : ''}<div class="cop-chips">${lista.map((x) => `<button type="button" class="cop-chip" data-ass="${esc(x.ass || 'perguntar')}"${Object.entries(x.dados || {}).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('')}>${esc(x.rotulo)}</button>`).join('')}</div>` : '');
const guardarPlano = (p) => { ASS.n += 1; const id = `p${ASS.n}`; ASS.planos.set(id, p); return id; };
const listaPt = (l) => (l.length <= 1 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l[l.length - 1]}`);

async function tratarMensagem(texto) {
  if (S.aPedir || S.aExecutar) return;
  const problemas = await problemasConhecidos();
  let r;
  try { r = interpretar(texto, { folha: folhaParaAssistente(), pesquisar: pesquisarParaAssistente, problemas }); } catch (e) { console.error(e); r = { tipo: 'duvida', plano: null }; }
  const p = r.plano;
  const propor = p && p.completo && p.variaveis.length && p.metodo;
  // Com IA, as dúvidas que não são um pedido de estimação vão para ela; a interpretação do resultado também.
  if (IA.provedor && r.tipo === 'duvida' && !propor) { pedirCopiloto('chat', texto); return; }
  if (IA.provedor && r.tipo === 'resultado' && S.resultado) { pedirCopiloto('interpretar'); return; }
  // Um problema que a base do Beta não conhece: com IA, ela propõe as variáveis; sem IA, a lista dos problemas conhecidos.
  if (IA.provedor && r.tipo === 'problema-desconhecido') { pedirCopiloto('chat', texto); return; }
  abrirAssistente();
  adicionarMsg('eu', texto);
  const bolha = adicionarMsg('ia', '');
  try {
    if (r.tipo === 'estimar') await executarPedido(p, bolha);
    else if (r.tipo === 'valor') await responderValor(p, bolha);
    else if (r.tipo === 'resultado') responderResultado(bolha);
    else if (r.tipo === 'relatorio') escreverBolha(bolha, `<p>O relatório junta as análises desta sessão${S.historico.length ? ` (${S.historico.length === 1 ? 'uma análise' : `${S.historico.length} análises`} no registo)` : ''} num documento Word, no formato da APA. Antes de gerar, escolhe o título, o autor, o objectivo e as análises que entram.</p>`,
      [{ ass: 'relatorio', rotulo: 'Abrir o relatório', principal: true }]);
    else if (r.tipo === 'folha') await acrescentarPedido(p, bolha);
    else if (r.tipo === 'abrir') await abrirBasePedido(r.consulta, bolha);
    else if (r.tipo === 'problema') await responderProblema(r, bolha);
    else if (r.tipo === 'problemas') responderListaProblemas(bolha, problemas);
    else if (r.tipo === 'problema-desconhecido') responderProblemaDesconhecido(bolha, problemas, r.notas || []);
    else if (r.tipo === 'guardar') await responderGuardar(bolha);
    else if (r.tipo === 'guardados') await responderGuardados(bolha);
    else if (r.tipo === 'saudacao' || r.tipo === 'ajuda') responderAjuda(bolha, r.tipo);
    else if (r.tipo === 'obrigado') escreverBolha(bolha, '<p>Às ordens. Quando quiser, escreva o próximo pedido ou a próxima dúvida.</p>');
    else await responderDuvidaLocal(texto, p, bolha);
  } catch (e) {
    escreverBolha(bolha, `<p>${esc(e.message || 'Não foi possível tratar o pedido.')}</p>`);
  }
}

function responderAjuda(bolha, tipo) {
  const ola = tipo === 'saudacao' ? '<p>Olá. ' : '<p>';
  escreverBolha(bolha, `${ola}Posso estimar o que me escrever e responder às suas dúvidas.</p>
    <p>Para estimar, diga o método, as variáveis e, se quiser, o período e o problema que quer estudar. Eu procuro as variáveis no catálogo, monto a folha, corro o modelo e resumo aqui o resultado.</p>
    <p>Se não souber que variáveis usar, escreva só o problema, por exemplo «quero um modelo que estude o efeito crowding out»: explico a teoria, proponho as variáveis e o modelo e estimo a proposta principal.</p>
    ${chipsHtml(EXEMPLOS.estimar.map((t) => ({ rotulo: t, dados: { texto: t } })), 'Experimente, por exemplo')}
    ${chipsHtml(EXEMPLOS.duvidas.map((t) => ({ rotulo: t, dados: { texto: t } })), 'Ou pergunte')}`);
}

// Descrição curta do plano: método, variáveis e período.
function descreverPlano(p) {
  const nomes = p.variaveis.map((x) => x.rotulo);
  const dep = p.y !== null && p.y !== undefined && p.variaveis[p.y] ? p.variaveis[p.y].rotulo : null;
  const outras = dep ? p.variaveis.filter((_, i) => i !== p.y).map((x) => x.rotulo) : nomes;
  const corpo = dep ? `${NOME_METODO[p.metodo]} de «${dep}» com ${listaPt(outras.map((n) => `«${n}»`))}` : `${NOME_METODO[p.metodo]} com ${listaPt(nomes.map((n) => `«${n}»`))}`;
  return `${corpo}${p.periodo ? `, ${p.periodo.texto}` : ''}`;
}

// Executa um plano de estimação completo, ou pergunta o que falta.
// extra: { antes, sucesso, leitura, depois } — HTML posto à volta do resultado (propostas dos problemas de investigação).
async function executarPedido(p, bolha, extra = {}) {
  const notas = [];
  for (const x of p.semDados) notas.push(x.sem);
  if (p.naoEncontradas.length) notas.push(`Não encontrei no catálogo ${listaPt(p.naoEncontradas.map((t) => `«${t}»`))}.`);
  const notasHtml = notas.length ? `<p class="msg-aviso">${esc(notas.join(' '))}</p>` : '';
  if (p.faltas.includes('metodo') && p.variaveis.length) {
    const id = guardarPlano(p);
    const n = p.variaveis.length;
    const opcoes = n === 1 ? ['explorar', 'raiz', 'arima', 'ciclo'] : ['explorar', 'mqo', 'var', 'inferencia'];
    escreverBolha(bolha, `${notasHtml}<p>Reconheci ${listaPt(p.variaveis.map((x) => `«${x.rotulo}»`))}. Que análise quer fazer?</p>
      ${chipsHtml(opcoes.map((m) => ({ ass: 'metodo-plano', rotulo: maiuscula(NOME_METODO[m] === 'teste de hipóteses' ? 'correlação e testes de hipóteses' : NOME_METODO[m]), dados: { plano: id, metodo: m } })))}`);
    return;
  }
  if (p.faltas.includes('variaveis') || !p.variaveis.length) {
    const [mn] = p.metodo ? LIMITES[p.metodo] : [1];
    const tem = p.variaveis.length ? ` Reconheci ${listaPt(p.variaveis.map((x) => `«${x.rotulo}»`))}.` : '';
    const precisa = p.metodo ? ` ${maiuscula(NOME_METODO[p.metodo])} precisa de ${mn === 1 ? 'uma variável' : `pelo menos ${mn} variáveis`}${COM_Y.has(p.metodo) ? ', a dependente primeiro' : ''}.` : '';
    const sugestao = sugestoesVariaveis(p);
    escreverBolha(bolha, `${notasHtml}<p>Falta-me saber com que variáveis.${esc(tem)}${esc(precisa)}</p>
      <p>Escreva o pedido com as variáveis, por exemplo: «${esc(exemploPara(p.metodo))}».</p>${sugestao}`);
    return;
  }
  S.aExecutar = true;
  renderCopEstado();
  const passo = (t) => actividade(bolha, t);
  try {
    $('.msg-corpo', bolha).innerHTML = `<p class="a-pensar">A preparar: ${esc(descreverPlano(p))}…</p>`;
    await esperarMotor();
    const plano = planearBases(p.variaveis, { catalogo: S.catalogo, folha: folhaParaAssistente(), freqPedida: p.opcoes.freq || null });
    if (plano.modo === 'impossivel') throw new Error(`Não encontrei ${listaPt(plano.faltam.map((x) => `«${x.rotulo}»`))} no catálogo nem na folha.`);
    S.aMudarFolha = true;
    // 1) a base onde se estima
    if (plano.modo === 'base' && plano.base !== S.conjunto) {
      const ent = S.catalogo.find((e) => e.id === plano.base);
      S.semArranque = true;
      try { await escolherConjunto(plano.base); } finally { S.semArranque = false; }
      if (S.conjunto !== plano.base || !S.resumo) throw new Error(`Não foi possível abrir a base «${ent ? ent.titulo : plano.base}».`);
      passo(`Abri a base «${ent.titulo}» (${fonteCurta(ent)}).`);
    }
    // 2) as colunas de cada variável: já na folha, na base aberta, ou juntadas de outra base
    const cols = p.variaveis.map((x) => (plano.modo === 'folha' && x.naFolha ? x.naFolha : null));
    const existe = (n) => S.resumo.colunas.some((c) => c.nome === n);
    for (const f of plano.fontes) {
      if (f.naBase && existe(f.v)) { cols[f.i] = f.v; continue; }
      const ent = S.catalogo.find((e) => e.id === f.id);
      const j = estaNaFolha(f.id, f.v);
      if (j) { cols[f.i] = j; continue; }
      const rot = (ent && ent.variaveis && ent.variaveis[f.v]) || f.v;
      const r = await juntarNaFolha(f.id, f.v, agregacaoProvavel(rot, f.v));
      if (!r || !r.novas || !r.novas.length) throw new Error(`Não foi possível acrescentar «${p.variaveis[f.i].rotulo}» à folha.`);
      cols[f.i] = r.novas[0];
      passo(`Acrescentei à folha «${partirRotulo(rot).nome || rot}», de «${ent ? ent.titulo : f.id}»${f.conv === 'agregar' ? ', convertida para a frequência da folha' : ''}.`);
    }
    for (const a of plano.avisos || []) passo(a);
    if (cols.some((c) => !c || !existe(c))) throw new Error('Uma das variáveis pedidas não ficou disponível na folha.');
    // 3) o período pedido, nos rótulos da folha
    let amostra = null;
    if (p.periodo) {
      const am = amostraNosRotulos(p.periodo, S.resumo.rotulos);
      if (!am || am.erro) passo(`O período pedido (${p.periodo.texto}) não cabe nas datas da folha: usei a amostra toda.`);
      else {
        amostra = { inicio: am.inicio, fim: am.fim };
        const txt = [am.inicio ? `de ${periodoExtenso(am.inicio)}` : 'desde o início', am.fim ? `a ${periodoExtenso(am.fim)}` : 'até ao fim da série'].join(' ');
        passo(`Amostra: ${txt}${am.cortadoIni || am.cortadoFim ? ', ajustada às datas disponíveis' : ''}.`);
      }
    }
    // 4) transformações pedidas (logaritmos, taxas de crescimento, diferenças)
    const nomes = await transformacoesDoPedido(p, cols, passo);
    // 5) o problema de investigação
    if (p.pergunta) {
      $('#inPergunta').value = p.pergunta;
      if (!S.rel.objectivo) { S.rel.objectivo = p.pergunta; passo('Registei o problema como objectivo do relatório.'); }
    }
    for (const x of p.variaveis) if (x.nota) passo(x.nota);
    // 6) estimar
    mostrarArea('analise');
    const pedidos = argumentosDoPedido(p, nomes, amostra);
    const resultados = [];
    for (const { metodo, args, nota } of pedidos) {
      if (nota) passo(nota);
      const r = await executarMetodo(metodo, args, { origem: 'assistente' });
      sincronizar(metodo, args);
      resultados.push(r);
      passo(`Fiz: ${r.titulo}.`);
    }
    const veredicto = extra.veredicto ? extra.veredicto(resultados, nomes, p) : '';
    escreverBolha(bolha, `${notasHtml}${extra.antes || ''}${extra.sucesso || ''}${resultados.map((r) => resumoNaConversa(r)).join('')}${veredicto}${extra.leitura || ''}${extra.depois || ''}`, [
      { ass: 'ver-resultado', rotulo: 'Ver o resultado completo', principal: true },
      { ass: 'relatorio', rotulo: 'Extrair relatório' },
      ...(IA.provedor ? [{ ass: 'interpretar', rotulo: 'Interpretar com IA' }] : []),
    ]);
  } catch (e) {
    escreverBolha(bolha, `${notasHtml}${extra.antes || ''}<p>Não consegui concluir o pedido: ${esc(e.message || 'erro desconhecido')}</p>
      <p>Pode reformular, por exemplo com outras variáveis ou outro período, ou abrir o método no painel de análise.</p>${extra.depois || ''}`,
    p.metodo ? [{ ass: 'abrir-metodo', rotulo: `Abrir ${METODOS[p.metodo] ? METODOS[p.metodo].nome : 'o método'}`, dados: { metodo: p.metodo } }] : []);
  } finally {
    S.aMudarFolha = false;
    S.aExecutar = false;
    renderCopEstado();
  }
}
const COM_Y = new Set(['mqo', 'binario', 'painel', 'ardl', 'quebras']);
const maiuscula = (t) => (t ? t[0].toUpperCase() + t.slice(1) : t);

function exemploPara(metodo) {
  return {
    var: 'Quero estimar um VAR com a inflação, o câmbio e o M2', vec: 'Estima um VEC com o IPC e a taxa de câmbio em logaritmos',
    ardl: 'Estima um ARDL do IPC com o câmbio e o M2', mqo: 'Regressão da inflação sobre o M2 e o câmbio',
    binario: 'Logit da probabilidade de recessão em função do preço do Brent', painel: 'Painel do PIB per capita das províncias com o peso da indústria',
    acp: 'Componentes principais das taxas de juro', agrupamentos: 'Agrupamentos das províncias pelo PIB per capita e pelo crescimento',
    inferencia: 'Testa a correlação entre a inflação e a taxa básica do BNA',
  }[metodo] || 'Testa a estacionaridade da inflação e do câmbio';
}

// Variáveis da base das variáveis já reconhecidas, para completar o pedido com um clique.
function sugestoesVariaveis(p) {
  const x0 = p.variaveis[0];
  const base = x0 && x0.cand[0] ? S.catalogo.find((e) => e.id === x0.cand[0].id) : null;
  if (!base) return '';
  const ja = new Set(p.variaveis.map((x) => x.cand[0] && x.cand[0].v));
  const id = guardarPlano(p);
  const lista = variaveisDoConjunto(base).filter((v) => !ja.has(v.nome)).slice(0, 8)
    .map((v) => ({ ass: 'acrescentar-var', rotulo: partirRotulo(v.rotulo).nome || v.rotulo, dados: { plano: id, base: base.id, v: v.nome } }));
  return chipsHtml(lista, `Variáveis de «${base.titulo}» que pode juntar`);
}

// Logaritmos, taxas de crescimento ou diferenças pedidos no texto; só em séries positivas que não são taxas.
const NOME_TRANSF_PEDIDO = { log: 'em logaritmo', dlog: 'em taxa de crescimento (Δln × 100)', diff: 'em primeiras diferenças',
  homologa: 'em variação homóloga (%)', hiato: 'em hiato do produto (filtro HP)' };
async function transformacoesDoPedido(p, cols, passo) {
  if (p.variaveis.some((x) => x.transf)) return transformacoesProprias(p, cols, passo);
  const o = p.opcoes;
  const tipo = o.log ? 'log' : o.crescimento ? 'dlog' : o.diferencas ? 'diff' : null;
  if (!tipo || p.metodo === 'var') return cols;
  const col = (n) => S.resumo.colunas.find((c) => c.nome === n) || {};
  const alvo = cols.map((n, i) => ({ n, i })).filter(({ n, i }) => {
    const x = p.variaveis[i];
    if (tipo === 'diff') return true;
    return col(n).min > 0 && !x.taxa && !/(_pct|pct_|cresc|infla|taxa|var_|homologa|luibor|juro|dolariza|racio|_pib$)/i.test(n);
  });
  if (!alvo.length) return cols;
  const r = await alterar('preparar', { pedidos: alvo.map(({ n }) => ({ variavel: n, transf: tipo })) });
  await aplicarResumo(r);
  const out = [...cols];
  alvo.forEach(({ i }, k) => { out[i] = r.nomes[k]; });
  const nome = { log: 'em logaritmo', dlog: 'em taxa de crescimento (Δln × 100)', diff: 'em primeiras diferenças' }[tipo];
  passo(`Usei ${listaPt(alvo.map(({ i }) => `«${p.variaveis[i].rotulo}»`))} ${nome}.`);
  const fora = cols.filter((_, i) => !alvo.some((a) => a.i === i));
  if (fora.length && tipo !== 'diff') passo(`${listaPt(fora.map((n) => `«${rotuloVariavel(n) || n}»`))} ${fora.length === 1 ? 'fica' : 'ficam'} em nível, por ${fora.length === 1 ? 'ser uma taxa' : 'serem taxas'} ou ter valores não positivos.`);
  return out;
}

// Cada variável com a sua transformação (as propostas dos problemas dizem-na): logaritmos só em séries positivas.
async function transformacoesProprias(p, cols, passo) {
  const col = (n) => S.resumo.colunas.find((c) => c.nome === n) || {};
  const alvo = cols.map((n, i) => ({ n, i, t: p.variaveis[i].transf })).filter((a) => a.t && NOME_TRANSF_PEDIDO[a.t]);
  const validos = alvo.filter(({ n, t }) => !['log', 'dlog'].includes(t) || col(n).min > 0);
  const fora = alvo.filter((a) => !validos.includes(a));
  const out = [...cols];
  if (validos.length) {
    const r = await alterar('preparar', { pedidos: validos.map(({ n, t }) => ({ variavel: n, transf: t })) });
    await aplicarResumo(r);
    validos.forEach(({ i }, k) => { out[i] = r.nomes[k]; });
    const grupos = new Map();
    for (const a of validos) grupos.set(a.t, [...(grupos.get(a.t) || []), a.i]);
    for (const [t, is] of grupos) passo(`Usei ${listaPt(is.map((i) => `«${p.variaveis[i].rotulo}»`))} ${NOME_TRANSF_PEDIDO[t]}.`);
  }
  if (fora.length) passo(`${listaPt(fora.map(({ i }) => `«${p.variaveis[i].rotulo}»`))} ${fora.length === 1 ? 'fica' : 'ficam'} em nível, por ter valores não positivos.`);
  return out;
}

// Argumentos do motor para cada método; alguns métodos correm várias vezes (raiz unitária de cada série).
function argumentosDoPedido(p, nomes, amostra) {
  const o = p.opcoes;
  const am = amostra ? { amostra } : {};
  const m = p.metodo;
  const [, mx] = LIMITES[m];
  const y = COM_Y.has(m) ? nomes[p.y || 0] : null;
  const xs = COM_Y.has(m) ? nomes.filter((_, i) => i !== (p.y || 0)) : [];
  const passos = Math.min(36, Math.max(1, o.passos || 8));
  const unica = nomes[0];
  const sobra = (n) => (nomes.length > n ? `Usei só ${n === 1 ? 'a primeira variável' : `as primeiras ${n}`}: ${NOME_METODO[m]} aceita ${n === 1 ? 'uma' : `até ${n}`}.` : null);
  switch (m) {
    case 'explorar': return [{ metodo: m, args: { variaveis: nomes.slice(0, mx), ...am } }];
    case 'raiz': return nomes.slice(0, mx).map((v, i) => ({ metodo: m, args: { variavel: v, regressao: o.tendencia ? 'ct' : 'c', ...am }, nota: i === 0 ? sobra(mx) : null }));
    case 'arima': return [{ metodo: m, nota: sobra(1), args: o.arima ? { variavel: unica, automatico: false, p: o.arima.p, d: o.arima.d, q: o.arima.q, passos, ...am } : { variavel: unica, automatico: true, passos, ...am } }];
    case 'medias_moveis': return [{ metodo: m, nota: sobra(1), args: { variavel: unica, janela: 'auto', ponderada: false, passos, ...am } }];
    case 'alisamento': return [{ metodo: m, nota: sobra(1), args: { variavel: unica, metodo: 'auto', passos, ...am } }];
    case 'comparar': return [{ metodo: m, nota: sobra(1), args: { variavel: unica, teste: null, passos, ...am } }];
    case 'ciclo': return [{ metodo: m, nota: sobra(1), args: { variavel: unica, metodo: 'ambos', lamb: null, log: null, ...am } }];
    case 'arch': return [{ metodo: m, nota: sobra(1), args: { variavel: unica, modelo: o.modeloArch || 'garch', q: 1, distribuicao: o.distribuicao || 'normal', media: 'constante', passos: 10, ...am } }];
    case 'var': return [{ metodo: m, nota: sobra(mx), args: { variaveis: nomes.slice(0, mx), criterio: o.criterio || 'aic', max_lags: o.lags || null, passos, estacionar: o.estacionar !== false, ...am } }];
    case 'vec': return [{ metodo: m, nota: sobra(mx), args: { variaveis: nomes.slice(0, mx), deterministico: 'co', rank: null, criterio: o.criterio || 'aic', max_lags: o.lags || null, passos, ...am } }];
    case 'mqo': return [{ metodo: m, args: { y, xs, constante: true, erros: o.erros || (S.resumo.estrutura === 'painel' ? 'cluster' : 'HC1'), ...am } }];
    case 'binario': return [{ metodo: m, args: { y, xs, modelo: o.modeloBinario || 'logit', condicao: o.condicao || null, valor: o.valor ?? null, ...am } }];
    case 'painel': return [{ metodo: m, args: { y, xs, efeitos: o.efeitos || 'auto', tempo: false, erros: 'cluster' } }];
    case 'ardl': return [{ metodo: m, nota: xs.length > 4 ? 'Usei as primeiras quatro explicativas.' : null, args: { y, xs: xs.slice(0, 4), assimetricas: o.nardl ? xs.slice(0, 1) : [], caso: 3, criterio: o.criterio || 'aic', max_lags: o.lags || null, ...am } }];
    case 'quebras': {
      const rot = S.resumo.rotulos || [];
      const data = o.dataQuebra ? rot.find((r) => String(r).startsWith(String(o.dataQuebra))) || null : null;
      return [{ metodo: m, args: { y: y || unica, xs: y ? xs : [], data, aparar: 0.15, max_quebras: 5, ...am } }];
    }
    case 'acp': return [{ metodo: m, args: { variaveis: nomes, componentes: null, ...am } }];
    case 'agrupamentos': return [{ metodo: m, args: { variaveis: nomes, k: null, ...am } }];
    case 'inferencia': {
      const base = { alternativa: 'bilateral', alfa: 0.05, ...am };
      if (o.teste === 'normalidade') return [{ metodo: m, args: { ...base, teste: 'normalidade', variavel: unica } }];
      if (o.teste === 'periodos' && o.corte) {
        const rot = S.resumo.rotulos || [];
        const corte = rot.find((r) => String(r).startsWith(String(o.corte))) || String(o.corte);
        return [{ metodo: m, args: { ...base, teste: 'periodos', variavel: unica, cortes: [corte] } }];
      }
      if (nomes.length >= 2 && o.teste === 'medias') return [{ metodo: m, args: { ...base, teste: 'duas_variaveis', variaveis: nomes.slice(0, 2), emparelhado: true } }];
      if (nomes.length >= 2) return [{ metodo: m, args: { ...base, teste: 'correlacao', variaveis: nomes } }];
      if (o.teste === 'media') return [{ metodo: m, args: { ...base, teste: 'media', variavel: unica, valor: o.valorMedia || 0 } }];
      return [{ metodo: m, args: { ...base, teste: 'normalidade', variavel: unica } }];
    }
    default: return [{ metodo: 'explorar', args: { variaveis: nomes, ...am } }];
  }
}

// O resultado em poucas linhas: título, especificação, medidas principais, síntese e o primeiro problema de qualidade.
function resumoNaConversa(r) {
  const L = leituraValida(r) ? r.leitura : null;
  const esp = linhaEspec(r);
  const met = (r.metricas || []).slice(0, 4).map((m) => `<div><dt>${esc(m.nome)}</dt><dd>${esc(fmtCel(m.valor, m.fmt))}</dd></div>`).join('');
  const prep = L && (L.seccoes || []).find((x) => /^Preparação das séries/.test(x.titulo || ''));
  const prob = L && (L.qualidade || []).find((q) => q.nivel === 'problema');
  return `<section class="msg-res"><p class="msg-res-tit">${esc(r.titulo)}</p>${esp ? `<p class="msg-res-esp">${esc(esp)}</p>` : ''}
    ${met ? `<dl class="msg-metricas">${met}</dl>` : ''}
    ${L && L.sintese ? `<p>${esc(L.sintese)}</p>` : ''}
    ${prep && (prep.paragrafos || []).length ? `<p class="msg-prep">${esc(prep.paragrafos[0])}</p>` : ''}
    ${prob ? `<p class="msg-aviso"><strong>${esc(prob.titulo)}.</strong> ${esc(prob.texto || '')}</p>` : ''}</section>`;
}

// «Explica o resultado»: sem IA, a síntese e a leitura escritas pelo motor para o resultado actual.
function responderResultado(bolha) {
  const r = S.resultado;
  if (!r) { escreverBolha(bolha, '<p>Ainda não há um resultado nesta sessão. Peça uma estimação, por exemplo «Quero estimar um VAR com a inflação e o câmbio».</p>'); return; }
  const L = leituraValida(r) ? r.leitura : null;
  const secs = L ? (L.seccoes || []).filter((x) => x && (x.paragrafos || []).length).slice(0, 2) : [];
  escreverBolha(bolha, `${resumoNaConversa(r)}${secs.map((x) => `<p class="msg-sub">${esc(x.titulo)}</p>${x.paragrafos.slice(0, 2).map((t) => `<p>${esc(t)}</p>`).join('')}`).join('')}
    <p class="msg-fonte">Leitura escrita pelo motor do Beta a partir dos resultados.</p>`, [{ ass: 'ver-resultado', rotulo: 'Ver o resultado completo', principal: true }]);
}

// «Acrescenta o Brent à folha»: junta as variáveis à folha activa, sem estimar.
async function acrescentarPedido(p, bolha) {
  if (S.aExecutar) return;
  S.aExecutar = true;
  renderCopEstado();
  try {
    await esperarMotor();
    if (!S.resumo) throw new Error('Abra primeiro um conjunto de dados.');
    S.aMudarFolha = true;
    const feitas = [], ja = [];
    for (const x of p.variaveis) {
      if (x.naFolha) { ja.push(x.rotulo); continue; }
      const f = S.resumo.frequencia;
      const freqDe = (k) => (S.catalogo.find((e) => e.id === k.id) || {}).frequencia;
      const k = x.cand.find((c) => freqDe(c) === f) || x.cand[0];
      if (!k) continue;
      const existe = estaNaFolha(k.id, k.v);
      if (existe) { ja.push(x.rotulo); continue; }
      const ent = S.catalogo.find((e) => e.id === k.id);
      const rot = (ent && ent.variaveis && ent.variaveis[k.v]) || k.v;
      const r = await juntarNaFolha(k.id, k.v, agregacaoProvavel(rot, k.v));
      if (r && r.novas && r.novas.length) { feitas.push(`«${partirRotulo(rot).nome || rot}», de «${ent.titulo}»`); actividade(bolha, `Acrescentei à folha «${partirRotulo(rot).nome || rot}».`); }
    }
    mostrarArea('analise');
    const sem = p.semDados.map((x) => x.sem).join(' ');
    escreverBolha(bolha, `${feitas.length ? `<p>Acrescentei à folha ${listaPt(feitas)}.</p>` : ''}${ja.length ? `<p>${esc(listaPt(ja.map((n) => `«${n}»`)))} já ${ja.length === 1 ? 'estava' : 'estavam'} na folha.</p>` : ''}${sem ? `<p class="msg-aviso">${esc(sem)}</p>` : ''}
      <p>Diga agora o que quer estimar com estas variáveis.</p>`, [{ ass: 'ver-folha', rotulo: 'Ver a folha' }]);
  } catch (e) {
    escreverBolha(bolha, `<p>Não consegui acrescentar as variáveis: ${esc(e.message)}</p>`);
  } finally {
    S.aMudarFolha = false;
    S.aExecutar = false;
    renderCopEstado();
  }
}

// «Abre a base do PIB trimestral»: procura no catálogo e abre a base, como no painel «Dados».
async function abrirBasePedido(consulta, bolha) {
  const achados = pesquisarCatalogo(consulta).filter(({ e }) => e.ficheiro || e.texto || e.guardado);
  if (!achados.length) {
    escreverBolha(bolha, `<p>Não encontrei no catálogo uma base para «${esc(consulta)}».</p>`, [{ ass: 'catalogo', rotulo: 'Abrir o catálogo', dados: { consulta } }]);
    return;
  }
  const { e } = achados[0];
  await esperarMotor();
  mostrarArea('analise');
  if (S.conjunto !== e.id) await abrirConjuntoEsperar(e.id);
  const outras = achados.slice(1, 4).map(({ e: x }) => ({ ass: 'abrir-base', rotulo: x.titulo, dados: { id: x.id } }));
  escreverBolha(bolha, `<p>Abri «${esc(e.titulo)}» (${esc(fonteCurta(e))}), com ${nVariaveis(e)} variáveis.</p>
    ${chipsHtml(outras, 'Outras bases com esse nome')}<p>Diga agora o que quer estimar.</p>`, [{ ass: 'ver-folha', rotulo: 'Ver a folha' }]);
}

// «Qual é a inflação?»: o último valor da série (ou o do ano pedido), com a fonte.
async function responderValor(p, bolha) {
  const x = p.variaveis[0];
  const ano = p.opcoes.ano || null;
  const cands = x.cand.length ? x.cand : [];
  const freq = (k) => (S.catalogo.find((e) => e.id === k.id) || {}).frequencia;
  const ordem = [...cands].sort((a, b) => (ano ? (freq(b) === 'anual') - (freq(a) === 'anual') : 0));
  const k = ordem[0];
  const ent = k && S.catalogo.find((e) => e.id === k.id);
  if (!ent) { escreverBolha(bolha, `<p>${esc(x.sem || 'Não encontrei esta série no catálogo.')}</p>`); return; }
  const texto = await textoConjunto(ent);
  const linhas = texto.split(/\r?\n/).filter((l) => l.trim());
  const cab = linhas[0].split(',').map((c) => c.replace(/^"|"$/g, '').trim());
  const iv = cab.indexOf(k.v), it = 0;
  let achado = null;
  for (let i = linhas.length - 1; i > 0; i -= 1) {
    const cel = linhas[i].split(',');
    const per = (cel[it] || '').replace(/^"|"$/g, '').trim();
    const v = Number(cel[iv]);
    if (cel[iv] === undefined || cel[iv] === '' || !Number.isFinite(v)) continue;
    if (ano && !per.startsWith(String(ano))) continue;
    achado = { per, v };
    break;
  }
  const rotulo = ent.variaveis[k.v] || x.rotulo;
  const { nome, unidade } = partirRotulo(rotulo);
  if (!achado) { escreverBolha(bolha, `<p>Não há valor de «${esc(nome || rotulo)}»${ano ? ` em ${ano}` : ''} em «${esc(ent.titulo)}».</p>`); return; }
  const u = String(unidade || '').split(';')[0].trim();
  const casas = /^%/.test(u) ? 1 : Math.min(2, casasPara(achado.v) ?? 2);
  const valor = `${fmtNum(achado.v, casas)}${/^%/.test(u) ? u : u ? ` ${u}` : ''}`;
  const id = guardarPlano({ ...p, metodo: 'explorar', metodoNome: NOME_METODO.explorar, faltas: [], completo: true, variaveis: [x] });
  escreverBolha(bolha, `<p><strong>${esc(nome || rotulo)}</strong>: ${esc(valor)} em ${esc(periodoExtenso(achado.per))}.</p>
    <p class="msg-fonte">Fonte: ${esc(fonteCurta(ent))}, em «${esc(ent.titulo)}».${ent.preliminar ? ' Os dados mais recentes podem ser preliminares.' : ''}</p>`, [
    { ass: 'estimar', rotulo: 'Analisar a série', dados: { plano: id } },
    { ass: 'estimar', rotulo: 'Prever', dados: { plano: guardarPlano({ ...p, metodo: 'arima', metodoNome: NOME_METODO.arima, faltas: [], completo: true, variaveis: [x] }) } },
  ]);
}

// Dúvidas sem IA: pedido de estimação em forma de pergunta (proposta), glossário, colecção de desafios.
async function responderDuvidaLocal(texto, p, bolha) {
  const { glossario, banco } = await baseConhecimento();
  const botoesEntrada = (e) => [
    ...(e.m && METODOS[e.m] ? [{ ass: 'abrir-metodo', rotulo: `Abrir ${METODOS[e.m].nome}`, dados: { metodo: e.m } }] : []),
    ...(e.mn ? [{ ass: 'manual', rotulo: 'Manual em PDF', dados: { manual: e.mn } }] : []),
    ...(e.pc ? [{ ass: 'percurso', rotulo: 'Treinar nos Desafios', dados: { pc: e.pc } }] : []),
  ];
  if (p && p.completo && p.variaveis.length && p.metodo) {
    const id = guardarPlano(p);
    const entrada = p.comoFazer ? glossario.find((e) => e.id === ENTRADA_METODO[p.metodo]) : null;
    const alternativas = p.inferido && p.metodo === 'mqo' && p.variaveis.length >= 2
      ? [{ ass: 'metodo-plano', rotulo: 'Com um VAR', dados: { plano: guardarPlano({ ...p }), metodo: 'var' } },
        { ass: 'metodo-plano', rotulo: 'Com um ARDL', dados: { plano: guardarPlano({ ...p }), metodo: 'ardl' } }] : [];
    escreverBolha(bolha, `${entrada ? `<p>${esc(entrada.x)}</p>` : ''}
      <p>${entrada ? 'Se quiser, faço-o já' : 'Posso responder com os dados do Beta'}: ${esc(descreverPlano(p))}.</p>`, [
      { ass: 'estimar', rotulo: 'Estimar agora', principal: true, dados: { plano: id } }, ...alternativas]);
    return;
  }
  const d = responderDuvida(texto, { glossario, banco });
  if (d.tipo === 'glossario') {
    const [e] = d.entradas;
    escreverBolha(bolha, `${d.entradas.map((x) => `<p class="msg-res-tit">${esc(x.t)}</p><p>${esc(x.x)}</p>`).join('')}
      <p class="msg-fonte">Da base de conhecimento do Beta.</p>
      ${chipsHtml(d.relacionadas.map((x) => ({ ass: 'entrada', rotulo: x.t, dados: { id: x.id } })), 'Ver também')}`, botoesEntrada(e));
    return;
  }
  if (d.tipo === 'banco') {
    const q = d.pergunta;
    const pc = q.pc;
    escreverBolha(bolha, `<p class="msg-res-tit">${esc(q.p)}</p><p><strong>Resposta:</strong> ${esc(q.o[0])}</p><p>${esc(q.e)}</p>
      <p class="msg-fonte">Da colecção de perguntas dos Desafios do Beta${q.c ? `, tema «${esc(q.c)}»` : ''}.</p>
      ${chipsHtml(d.sugestoes.map((x) => ({ ass: 'entrada', rotulo: x.t, dados: { id: x.id } })), 'Talvez também lhe interesse')}`,
    [...(pc ? [{ ass: 'percurso', rotulo: 'Treinar nos Desafios', dados: { pc } }] : []), ...(q.mn ? [{ ass: 'manual', rotulo: 'Manual em PDF', dados: { manual: q.mn } }] : [])]);
    return;
  }
  escreverBolha(bolha, `<p>Não encontrei esta dúvida na base de conhecimento do Beta.</p>
    <p>Experimente escrever o nome do conceito, por exemplo «o que é a cointegração?», ou peça uma estimação com as variáveis.</p>
    ${chipsHtml(d.sugestoes.map((x) => ({ ass: 'entrada', rotulo: x.t, dados: { id: x.id } })), 'Conceitos próximos')}`);
}

// ---------------------------------------------------------------- assistente: problemas de investigação
// «Quero um modelo que estude o efeito crowding out»: o assistente explica o problema, propõe as variáveis e o modelo com
// as séries do catálogo e, num pedido (não numa pergunta), estima logo a proposta principal.
const rotuloVar = (v) => {
  const k = candidato(v.c);
  const ent = S.catalogo.find((e) => e.id === k.id);
  const rot = (ent && ent.variaveis && ent.variaveis[k.v]) || v.r || k.v;
  return { k, ent, nome: v.r || partirRotulo(rot).nome || rot };
};
const NOME_T = { log: 'em logaritmo', dlog: 'em taxa de crescimento', diff: 'em diferenças', homologa: 'em variação homóloga', hiato: 'em hiato' };

function htmlPropostas(pb) {
  return `<ol class="msg-propostas">${(pb.propostas || []).map((pr) => {
    let vars = '';
    if (pr.vars) {
      const y = pr.vars.find((v) => v.papel === 'y');
      const nomes = (lista) => lista.map((v) => `${rotuloVar(v).nome}${v.t && NOME_T[v.t] ? ` (${NOME_T[v.t]})` : ''}`);
      const xs = pr.vars.filter((v) => v !== y);
      const fontes = [...new Set(pr.vars.map((v) => rotuloVar(v).ent).filter(Boolean).map((e) => fonteCurta(e)))];
      vars = `<span class="msg-vars">${y ? `Dependente: ${esc(nomes([y])[0])}. ${xs.length ? `Explicativas: ${esc(listaPt(nomes(xs)))}.` : ''}` : `Variáveis: ${esc(listaPt(nomes(xs)))}.`} Fonte: ${esc(listaPt(fontes))}.</span>`;
    }
    const caso = pr.caso ? CASOS.find((c) => c.id === pr.caso) : null;
    const metodo = caso ? (METODOS[caso.metodo] || {}).nome || '' : NOME_METODO[pr.metodo] || pr.metodo;
    return `<li><strong>${esc(pr.rotulo)}</strong> <span class="msg-metodo">${esc(metodo)}</span><span class="msg-desc">${esc(maiuscula(pr.desc))}.</span>${vars}</li>`;
  }).join('')}</ol>`;
}

function planoDaProposta(pb, pr, periodo = null) {
  const variaveis = pr.vars.map((v) => {
    const { k, ent, nome } = rotuloVar(v);
    return { id: `pb:${v.c}`, rotulo: nome, cand: ent ? [k] : [], taxa: false, sem: null, transf: v.t || null };
  });
  const iy = pr.vars.findIndex((v) => v.papel === 'y');
  return { comoFazer: false, metodo: pr.metodo, inferido: false, metodoNome: NOME_METODO[pr.metodo], variaveis, semDados: [], naoEncontradas: [],
    y: COM_Y.has(pr.metodo) ? Math.max(0, iy) : null, opcoes: { ...(pr.op || {}) }, periodo, pergunta: pb.q || pb.t, contexto: null,
    faltas: [], completo: true, problema: pb };
}

function textosProblema(pb, i) {
  const alternativas = (pb.propostas || []).map((x, k) => ({ x, k })).filter(({ k }) => k !== i);
  return {
    antes: `<p class="msg-res-tit">${esc(pb.t)}</p><p>${esc(pb.x)}</p>`,
    leitura: `<p class="msg-sub">Como ler o resultado</p><p>${esc(pb.sinal)}</p>`,
    depois: chipsHtml(alternativas.map(({ x, k }) => ({ ass: 'proposta', rotulo: x.rotulo, dados: { pb: pb.id, i: k } })), 'Outras formas de estudar este problema'),
  };
}

// O que o resultado diz da hipótese: o coeficiente de cada variável-chave da proposta, o sinal e a significância a 5%.
function veredictoProposta(pr, resultados, nomes, p) {
  const r = resultados[0];
  if (!r || !r.factos || !Array.isArray(pr.chave)) return '';
  const linhas = [];
  for (const ch of pr.chave) {
    const i = pr.vars.findIndex((v) => v.c === ch.c);
    const nome = i >= 0 ? nomes[i] : null;
    const coef = nome ? r.factos[`coef.${nome}`] : undefined;
    const pv = nome ? r.factos[`p.${nome}`] : undefined;
    if (!Number.isFinite(coef) || !Number.isFinite(pv)) continue;
    const esperado = ch.s === '-' ? coef < 0 : coef > 0;
    const sig = pv < 0.05;
    linhas.push({ apoia: esperado && sig, html: `<li><strong>${esc(p.variaveis[i].rotulo)}</strong>: coeficiente de ${esc(fmtNum(coef))} (p\u00a0=\u00a0${esc(fmtP(pv))}), ${esperado ? 'com o sinal esperado' : 'com o sinal contrário ao esperado'}${sig ? ' e significativo a 5%' : esperado ? ', mas sem significância a 5%' : ' e sem significância a 5%'}.</li>` });
  }
  if (!linhas.length) return '';
  const todos = linhas.every((x) => x.apoia), nenhum = !linhas.some((x) => x.apoia);
  const conclusao = todos ? 'Nesta especificação, os resultados são compatíveis com a hipótese.'
    : nenhum ? 'Nesta especificação, os resultados não confirmam a hipótese.' : 'Nesta especificação, os resultados apoiam a hipótese só em parte.';
  return `<p class="msg-sub">O que o resultado diz</p><ul class="msg-veredicto">${linhas.map((x) => x.html).join('')}</ul>
    <p><strong>${conclusao}</strong> Uma só regressão não prova a relação: compare com as outras propostas e veja a avaliação da qualidade no resultado completo.</p>`;
}

async function executarProposta(pb, i, bolha, { periodo = null, nota = '' } = {}) {
  const pr = (pb.propostas || [])[i];
  if (!pr) return;
  const t = textosProblema(pb, i);
  const sucesso = `<p>${nota ? `${esc(nota)} ` : ''}Estimei ${i === 0 ? 'a proposta principal' : `a proposta «${esc(pr.rotulo)}»`}: ${esc(pr.desc)}.</p>`;
  if (pr.caso) { await executarCasoDoProblema(pb, pr, bolha, { ...t, sucesso }); return; }
  await executarPedido(planoDaProposta(pb, pr, periodo), bolha, { ...t, sucesso, veredicto: (res, nomes, p) => veredictoProposta(pr, res, nomes, p) });
}

async function executarCasoDoProblema(pb, pr, bolha, extra) {
  const caso = CASOS.find((c) => c.id === pr.caso);
  if (!caso) { escreverBolha(bolha, `${extra.antes}<p>O caso pronto desta proposta não existe nesta versão do Beta.</p>${extra.depois}`); return; }
  S.aExecutar = true;
  renderCopEstado();
  try {
    $('.msg-corpo', bolha).innerHTML = `<p class="a-pensar">A preparar o caso pronto «${esc(caso.titulo)}»…</p>`;
    await esperarMotor();
    mostrarArea('analise');
    const antes = S.resultado;
    S.aMudarFolha = true;
    try { await abrirCaso(caso.id); } finally { S.aMudarFolha = false; }
    const r = S.resultado;
    if (!r || r === antes) throw new Error('o caso pronto não chegou ao resultado.');
    if (!S.rel.objectivo && pb.q) S.rel.objectivo = pb.q;
    escreverBolha(bolha, `${extra.antes}${extra.sucesso}${resumoNaConversa(r)}${extra.leitura}${extra.depois}`, [
      { ass: 'ver-resultado', rotulo: 'Ver o resultado completo', principal: true },
      { ass: 'relatorio', rotulo: 'Extrair relatório' },
      ...(IA.provedor ? [{ ass: 'interpretar', rotulo: 'Interpretar com IA' }] : []),
    ]);
  } catch (e) {
    escreverBolha(bolha, `${extra.antes}<p>Não consegui concluir o caso pronto: ${esc(e.message || 'erro desconhecido')}</p>${extra.depois}`);
  } finally {
    S.aExecutar = false;
    renderCopEstado();
  }
}

async function responderProblema(r, bolha) {
  const pb = r.problema;
  const props = pb.propostas || [];
  let i0 = 0;
  let nota = '';
  if (r.metodo) {
    const k = props.findIndex((x) => x.metodo === r.metodo);
    if (k >= 0) i0 = k;
    else nota = `Para este problema não tenho uma proposta com ${NOME_METODO[r.metodo] || 'esse método'}.`;
  }
  if (!r.executar) {
    escreverBolha(bolha, `<p class="msg-res-tit">${esc(pb.t)}</p><p>${esc(pb.x)}</p><p><strong>O que procurar.</strong> ${esc(pb.sinal)}</p>
      <p class="msg-sub">Como estudar com os dados do Beta</p>${htmlPropostas(pb)}${nota ? `<p class="msg-aviso">${esc(nota)}</p>` : ''}`,
    props.map((pr, i) => ({ ass: 'proposta', rotulo: i === i0 ? `Estimar: ${pr.rotulo}` : pr.rotulo, principal: i === i0, dados: { pb: pb.id, i } })));
    return;
  }
  await executarProposta(pb, i0, bolha, { periodo: r.periodo || null, nota });
}

function responderListaProblemas(bolha, problemas) {
  if (!problemas.length) { escreverBolha(bolha, '<p>Não consegui ler a lista de problemas do Beta. Recarregue a página e tente de novo.</p>'); return; }
  const grupos = new Map();
  for (const pb of problemas) grupos.set(pb.g || 'Outros', [...(grupos.get(pb.g || 'Outros') || []), pb]);
  escreverBolha(bolha, `<p>Estes são os problemas de investigação que sei montar com os dados do Beta. Escolha um: explico a teoria, proponho as variáveis e o modelo e estimo quando quiser.</p>
    ${[...grupos].map(([g, l]) => chipsHtml(l.map((pb) => ({ ass: 'problema', rotulo: pb.t, dados: { pb: pb.id } })), g)).join('')}
    <p class="msg-fonte">Também pode escrever o problema por palavras suas, por exemplo «quero um modelo que estude o efeito crowding out».</p>`);
}

function responderProblemaDesconhecido(bolha, problemas, notas = []) {
  const sugeridos = problemas.slice(0, 10).map((pb) => ({ ass: 'problema', rotulo: pb.t, dados: { pb: pb.id } }));
  escreverBolha(bolha, `${notas.length ? `<p class="msg-aviso">${esc(notas.join(' '))}</p>` : ''}<p>Ainda não conheço esse problema pelo nome, por isso não sei que variáveis propor.</p>
    <p>Se souber as variáveis, escreva-as no pedido, por exemplo «Regressão da inflação sobre o M2 e o câmbio». Ou escolha um dos problemas que sei montar com os dados do Beta:</p>
    ${chipsHtml(sugeridos)}`, [{ ass: 'perguntar', rotulo: 'Ver todos os problemas', dados: { texto: 'Que problemas posso estudar?' } }]);
}

// «Guarda os dados»: guarda (ou pede o nome e o lugar) os dados da folha activa.
async function responderGuardar(bolha) {
  const ent = S.catalogo.find((e) => e.id === S.conjunto);
  if (!eDadosDoUtilizador(ent)) {
    escreverBolha(bolha, `<p>${ent ? `«${esc(ent.titulo)}» é uma base do catálogo, sempre disponível no Beta: não precisa de a guardar.` : 'Ainda não há dados abertos.'} Guardam-se os dados que introduz: ficheiros importados, dados colados ou escritos e folhas de trabalho.</p>`,
      [{ ass: 'ver-guardados', rotulo: 'Ver os dados guardados' }]);
    return;
  }
  const est = estadoGuardado(ent);
  if (est === 'guardado') {
    escreverBolha(bolha, `<p>«${esc(ent.titulo)}» já está guardado ${esc(LUGARES[ent.guardado.lugar].texto)}, sem alterações por guardar.</p>`, [{ ass: 'ver-guardados', rotulo: 'Ver os dados guardados' }]);
    return;
  }
  if (est === 'alterado') {
    const item = await guardarDadosActivos();
    escreverBolha(bolha, item ? `<p>Guardei as alterações de «${esc(ent.titulo)}» ${esc(LUGARES[ent.guardado.lugar].texto)}.</p>` : '<p>Não consegui guardar as alterações. Veja o aviso no fundo da página.</p>',
      [{ ass: 'ver-guardados', rotulo: 'Ver os dados guardados' }]);
    return;
  }
  fecharAssistente(false);
  await abrirGuardados({ guardar: true });
  escreverBolha(bolha, `<p>Abri «Dados guardados» com «${esc(ent.titulo)}»: dê um nome aos dados${(GUARD.lugares || []).length > 1 ? ', escolha onde ficam' : ''} e carregue em «Guardar dados».</p>`);
}

async function responderGuardados(bolha) {
  fecharAssistente(false);
  await abrirGuardados();
  const n = [...GUARD.itens.values()].reduce((s, l) => s + l.length, 0);
  escreverBolha(bolha, n ? `<p>Abri «Dados guardados»: ${n === 1 ? 'tem um conjunto de dados guardado' : `tem ${fmtInt(n)} conjuntos de dados guardados`}. Também os encontra no catálogo, em «Os meus dados».</p>`
    : '<p>Abri «Dados guardados». Ainda não guardou dados: importe um ficheiro, cole ou escreva dados e use «Guardar dados», no painel «Dados».</p>');
}

// Botões e sugestões da conversa.
async function accaoAssistente(b) {
  const a = b.dataset.ass;
  if (a === 'perguntar') { tratarMensagem(b.dataset.texto || b.textContent.trim()); return; }
  if (a === 'proposta' || a === 'problema') {
    if (S.aPedir || S.aExecutar) return;
    const pb = (await problemasConhecidos()).find((x) => x.id === b.dataset.pb);
    if (!pb) return;
    abrirAssistente();
    adicionarMsg('eu', b.textContent.trim());
    const bolha = adicionarMsg('ia', '');
    if (a === 'problema') await responderProblema({ problema: pb, executar: false, metodo: null }, bolha);
    else await executarProposta(pb, Number(b.dataset.i) || 0, bolha);
    return;
  }
  if (a === 'ver-guardados') { fecharAssistente(false); abrirGuardados(); return; }
  if (a === 'entrada') {
    const { glossario } = await baseConhecimento();
    const e = glossario.find((x) => x.id === b.dataset.id);
    if (e) tratarMensagem(`O que é: ${e.t}?`);
    return;
  }
  if (['estimar', 'metodo-plano', 'acrescentar-var'].includes(a)) {
    if (S.aPedir || S.aExecutar) return;
    const p0 = ASS.planos.get(b.dataset.plano);
    if (!p0) return;
    const p = { ...p0, variaveis: [...p0.variaveis], faltas: [...p0.faltas] };
    if (a === 'metodo-plano') {
      p.metodo = b.dataset.metodo;
      p.metodoNome = NOME_METODO[p.metodo];
      p.faltas = p.faltas.filter((x) => x !== 'metodo');
      if (COM_Y.has(p.metodo) && (p.y === null || p.y === undefined)) p.y = 0;
      if (p.variaveis.length < LIMITES[p.metodo][0] && !p.faltas.includes('variaveis')) p.faltas.push('variaveis');
    }
    if (a === 'acrescentar-var') {
      const ent = S.catalogo.find((e) => e.id === b.dataset.base);
      const rot = ent && ent.variaveis ? ent.variaveis[b.dataset.v] : b.dataset.v;
      p.variaveis.push({ id: `cat:${b.dataset.base}:${b.dataset.v}`, rotulo: partirRotulo(rot).nome || rot, cand: [{ id: b.dataset.base, v: b.dataset.v }], taxa: false, sem: null });
      if (p.metodo && p.variaveis.length >= LIMITES[p.metodo][0]) p.faltas = p.faltas.filter((x) => x !== 'variaveis');
      if (p.metodo && COM_Y.has(p.metodo) && (p.y === null || p.y === undefined)) p.y = 0;
      ASS.planos.set(b.dataset.plano, p);
      if (p.faltas.length) {
        b.disabled = true;
        b.classList.add('escolhido');
        return;
      }
    }
    p.completo = !p.faltas.length;
    adicionarMsg('eu', b.textContent.trim());
    const bolha = adicionarMsg('ia', '');
    await executarPedido(p, bolha);
    return;
  }
  if (a === 'ver-resultado') {
    fecharAssistente(false);
    mostrarArea('analise');
    mostrarVista('analise');
    $('#resultado').scrollIntoView({ block: 'start' });
  } else if (a === 'relatorio') { fecharAssistente(false); mostrarArea('analise'); irParaRelatorio(); }
  else if (a === 'abrir-base') { tratarMensagem(`Abre a base ${b.textContent.trim()}`); }
  else if (a === 'catalogo') { fecharAssistente(false); mostrarArea('analise'); abrirCatalogo({ consulta: b.dataset.consulta || '' }); }
  else if (a === 'ver-folha') { fecharAssistente(false); mostrarArea('analise'); mostrarVista('dados'); $('#pDados').scrollIntoView({ block: 'start' }); }
  else if (a === 'interpretar') pedirCopiloto('interpretar');
  else if (a === 'abrir-metodo') {
    fecharAssistente(false);
    mostrarArea('analise');
    if (METODOS[b.dataset.metodo]) { irPara(b.dataset.metodo); mostrarVista('analise'); $('#fMetodo').scrollIntoView({ block: 'start' }); }
  } else if (a === 'manual') descarregarManual(b.dataset.manual, b);
  else if (a === 'percurso') { fecharAssistente(false); abrirPercurso(b.dataset.pc); }
}

// ------------------------------------------------------------ disposição
// O assistente abre-se numa gaveta lateral, fechada por omissão; não ocupa espaço no ecrã enquanto não é pedido.
function abrirAssistente({ focarEscrita = false } = {}) {
  const g = $('#pCopiloto');
  if (g.hidden) {
    g.hidden = false;
    $$('#btAssistente, #btAssistenteBarra').forEach((b) => b.setAttribute('aria-expanded', 'true'));
    if (focarEscrita && !S.aPedir && !S.aExecutar) $('#inChat').focus({ preventScroll: true });
    else $('#tCopiloto').focus({ preventScroll: true });
  }
}

function fecharAssistente(devolverFoco = true) {
  const g = $('#pCopiloto');
  if (g.hidden) return;
  const tinhaFoco = g.contains(document.activeElement);
  g.hidden = true;
  $$('#btAssistente, #btAssistenteBarra').forEach((b) => b.setAttribute('aria-expanded', 'false'));
  if (devolverFoco && tinhaFoco) {
    const b = [$('#btAssistente'), $('#btAssistenteBarra')].find((x) => x && x.getClientRects().length);
    if (b) b.focus();
  }
}

// ------------------------------------------------------------------ áreas: Início, Análise e Desafios
const AREAS = { inicio: 'pInicio', analise: 'pTrabalho', desafios: 'pDesafios' };
function mostrarArea(area, { inicial = false, focar = false } = {}) {
  if (!AREAS[area]) area = 'inicio';
  const antes = S.area;
  S.area = area;
  document.body.dataset.area = area;
  for (const [a, id] of Object.entries(AREAS)) $(`#${id}`).hidden = a !== area;
  $$('#areas [data-area]').forEach((b) => { if (b.dataset.area === area) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  $('.saltar').setAttribute('href', `#${AREAS[area]}`);
  try {
    const u = new URL(location.href);
    if (area === 'inicio') u.searchParams.delete('area'); else u.searchParams.set('area', area);
    if (u.href !== location.href) history.replaceState(history.state, '', u.href);
  } catch { /* endereço sem histórico */ }
  window.dispatchEvent(new CustomEvent('beta:area', { detail: area }));
  if (area !== 'analise') { const d = $('#dlgCatalogo'); if (d.open) d.close(); }
  if (area === 'inicio') mostrouInicio();
  if (area === 'desafios') mostrouDesafios();
  if (!inicial && antes !== area) {
    window.scrollTo({ top: 0, behavior: 'auto' });
    if (focar) $(`#${AREAS[area]}`).focus({ preventScroll: true });
  }
}

const API = {
  catalogo: () => S.catalogo,
  casos: () => CASOS.map((c) => ({ id: c.id, titulo: c.titulo, pergunta: c.pergunta, metodo: METODOS[c.metodo].nome,
    conjunto: (S.catalogo.find((e) => e.id === c.conjunto) || {}).titulo || '' })),
  nMetodos: () => Object.keys(METODOS).filter((m) => !['dashboard', 'relatorio'].includes(m)).length,
  historico: () => S.historico.map((h, i) => ({ i, titulo: h.titulo, metodo: (METODOS[h.metodo] || {}).nome || h.metodo, hora: h.hora, conjunto: h.conjuntoTitulo })),
  mostrarArea: (a) => mostrarArea(a, { focar: true }),
  abrirBases: () => { mostrarArea('analise'); mostrarVista('dados'); abrirCatalogo(); },
  analisarSerie: (id, v) => { mostrarArea('analise'); escolherDoCatalogo(id, v); },
  abrirCaso: (id) => { mostrarArea('analise'); abrirCaso(id); },
  reabrir: (i) => { mostrarArea('analise'); mostrarVista('analise'); reabrirHistorico(i); },
  importar: () => { mostrarArea('analise'); mostrarVista('dados'); $('#inFicheiro').click(); },
  escrever: () => { mostrarArea('analise'); mostrarVista('dados'); $('#btEscrever').click(); },
  relatorio: () => { mostrarArea('analise'); irParaRelatorio(); },
  assistente: () => abrirAssistente({ focarEscrita: true }),
  irPara: (metodo) => { mostrarArea('analise'); if (METODOS[metodo]) { irPara(metodo); mostrarVista('analise'); } },
  cartaoDia: (el) => renderCartaoDia(el),
  jogarDesafio: (qual) => jogarDoInicio(qual),
};

function mostrarVista(v) {
  document.body.dataset.vista = v;
  $$('#vistas button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.vista === v)));
}

function aplicarModo(modo) {
  S.modo = modo === 'profissional' ? 'profissional' : 'aprender';
  document.body.dataset.modo = S.modo;
  $$('#modo button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.modo === S.modo)));
  try { localStorage.setItem('dk-lab-modo', S.modo); } catch { /* sem armazenamento */ }
  if (S.mostrado) mostrarResultado(S.mostrado);
}


// ---------------------------------------------------------------- juntar dados de vários conjuntos
const ESTRUTURA_TXT = { temporal: 'série temporal', seccional: 'corte transversal', painel: 'painel', simples: 'conjunto sem tempo nem identificador' };

function descreverEstrutura(r, ent) {
  if (!r) return '';
  const u = (ent && ent.unidade) || {};
  if (r.estrutura === 'temporal') return `série ${r.frequencia || 'temporal'}, de ${r.inicio} a ${r.fim}`;
  if (r.estrutura === 'painel' && r.painel) return `painel de ${fmtInt(r.painel.unidades)} ${u.entidades || 'unidades'}, de ${r.painel.inicio} a ${r.painel.fim}`;
  if (r.estrutura === 'seccional') return `corte transversal de ${fmtInt(r.linhas)} ${u.plural || 'observações'}`;
  return ESTRUTURA_TXT[r.estrutura] || 'conjunto';
}

async function textoConjunto(ent) {
  if (ent.guardado && !ent.texto) await materializarGuardado(ent);
  if (ent.texto) return ent.texto;
  return (await fetch(ent.ficheiro)).text();
}

// Carrega outro conjunto no motor, com um nome próprio, para o juntar ao conjunto activo.
async function carregarParte(id) {
  const ent = S.catalogo.find((e) => e.id === id);
  if (!ent) throw new Error('O conjunto a juntar não está no catálogo.');
  // Cada base lê-se uma vez por sessão (os conjuntos do utilizador podem mudar e voltam a ler-se).
  const guardada = S.partes[id];
  if (guardada && !ent.texto) return guardada;
  const texto = await textoConjunto(ent);
  const nome = `parte__${id}`;
  const resumo = await Motor.chamar('carregar_csv', { nome, texto, fonte: ent.fonte || null, ficheiro: `${id}.csv` });
  S.partes[id] = { id, nome, ent, resumo };
  return S.partes[id];
}

// Junta as variáveis escolhidas de J ao conjunto activo num conjunto novo, que passa a ser o activo.
async function combinarCom(J, variaveis, agregacao, antesDeCarregar = null) {
  const base = S.entrada;
  S.combinados += 1;
  const id = `combinado-${S.combinados}`;
  try {
    const res = await Motor.chamar('combinar', { nome: id, base: S.conjunto, parte: J.nome, variaveis, agregacao,
      unidades: [(base.unidade || {}).singular || null, (J.ent.unidade || {}).singular || null] });
    const rotulos = { ...(base.variaveis || {}) };
    for (const v of variaveis) {
      const novo = res.renomeadas[v] || v;
      const r0 = (J.ent.variaveis || {})[v] || v;
      rotulos[novo] = res.renomeadas[v] ? r0.replace(/^(.*?)(\s*\([^()]*\))?$/, (m, n, u) => `${n}, de «${J.ent.titulo}»${u || ''}`) : r0;
    }
    const sb = base.sugestoes || {};
    const y = (sb.explorar || [])[0] || (sb.mqo && sb.mqo.y) || (S.resumo.colunas.find((c) => c.tipo === 'numérica') || {}).nome;
    const acr = res.acrescentadas;
    const titulo = `${base.titulo} + ${J.ent.titulo}`;
    const ent = {
      id, titulo, grupo: 'Conjuntos combinados', texto: res.texto, ficheiro: null, ficheiroBase: `${id}.csv`,
      fonte: [base.fonte, J.ent.fonte].filter(Boolean).join('; '), variaveis: rotulos, unidade: base.unidade || null,
      pais: base.pais || J.ent.pais || null, quebra: base.quebra || null, preliminar: null,
      nota: [`Combina «${base.titulo}» com ${variaveis.length === 1 ? 'uma variável' : `${variaveis.length} variáveis`} de «${J.ent.titulo}».`, ...res.notas].join(' '),
      partes: [...new Set([...(base.partes || [base.id]), ...(J.ent.partes || [J.ent.id])])],
      sugestoes: { explorar: [y, ...acr].filter(Boolean).slice(0, 4), mqo: { y, xs: acr.slice(0, 2) }, var: { variaveis: [y, acr[0]].filter(Boolean) },
        inferencia: { teste: 'correlacao', variaveis: [y, acr[0]].filter(Boolean) } },
    };
    S.catalogo.push(ent);
    if (antesDeCarregar) antesDeCarregar();
    S.conjunto = id;
    S.entrada = { ...ent, origem: 'combinação' };
    S.resultado = null;
    S.csv = res.texto;
    await carregarNoMotor(id, { texto: res.texto, fonte: ent.fonte, ficheiro: `${id}.csv` });
  } catch (e) {
    S.combinados -= 1;
    throw e;
  }
}

// ------------------------------------------------------------------ folha de trabalho
// A folha é o conjunto activo. Acrescentar, escrever ou retirar variáveis cria uma «Folha de trabalho» em «Os meus
// dados» (na primeira mudança, a partir do conjunto aberto) e actualiza-a nas seguintes, sem perder as escolhas dos
// formulários nem as variáveis criadas, que se recriam pelas operações registadas.
const juntarFontes = (a, b) => [...new Set([...String(a || '').split(';'), ...String(b || '').split(';')].map((x) => x.trim()).filter(Boolean))].join('; ');

// Número da próxima folha de trabalho, sem repetir as que vieram de um projecto aberto.
function proximoNumeroFolha() {
  let n = S.folhas + 1;
  while (S.catalogo.some((e) => e.id === `folha-${n}`)) n += 1;
  return n;
}

function origensIniciais(base) {
  const out = {};
  for (const c of S.resumo.colunas) if (c.tipo === 'numérica' && !c.derivada) out[c.nome] = { conjunto: base.id, variavel: c.nome };
  return out;
}

async function mudarFolha(fazer, { acrescentar = null, escrever = null, retirar = null, ajustarOps = null } = {}) {
  const base = S.entrada;
  if (!base || !S.resumo) throw new Error('Abra primeiro um conjunto de dados.');
  const eFolha = (base.grupo === GRUPO_FOLHAS || !!base.guardado) && S.catalogo.some((e) => e.id === base.id);
  const guardadoAntes = eFolha ? (S.catalogo.find((e) => e.id === base.id) || {}).guardado || null : null;
  const numero = eFolha ? null : proximoNumeroFolha();
  const destino = eFolha ? base.id : `folha-${numero}`;
  const res = await fazer(destino);
  if (!eFolha) S.folhas = numero;
  const rotulos = { ...(base.variaveis || {}) };
  const origens = eFolha ? (base.grupo === GRUPO_FOLHAS ? { ...(base.origens || {}) } : { ...origensIniciais(base), ...(base.origens || {}) }) : origensIniciais(base);
  let fonte = base.fonte || '';
  let partes = [...(base.partes || [base.id])];
  let nota = eFolha ? (base.nota || '') : `Folha de trabalho que começou com «${base.titulo}».`;
  const novas = [];
  if (acrescentar) {
    const { ent, conjunto } = acrescentar;
    for (const v of acrescentar.variaveis) {
      const novo = (res.renomeadas || {})[v] || v;
      const r0 = (ent.variaveis || {})[v] || v;
      rotulos[novo] = novo !== v ? r0.replace(/^(.*?)(\s*\([^()]*\))?$/, (m, n, u) => `${n}, de «${ent.titulo}»${u || ''}`) : r0;
      origens[novo] = { conjunto, variavel: v };
      novas.push(novo);
    }
    fonte = juntarFontes(fonte, ent.fonte);
    if (ent.id) partes = [...new Set([...partes, ...(ent.partes || [ent.id])])];
    for (const x of (res.notas || []).filter((t) => !/^O período comum/.test(t))) if (!nota.includes(x)) nota = `${nota} ${x}`.trim();
  }
  if (escrever) {
    rotulos[escrever.variavel] = escrever.rotulo || (base.variaveis || {})[escrever.variavel] || escrever.variavel;
    origens[escrever.variavel] = { escrita: true };
    fonte = juntarFontes(fonte, 'Dados escritos pelo utilizador');
    novas.push(escrever.variavel);
  }
  for (const v of retirar || []) { delete rotulos[v]; delete origens[v]; }
  const ent = {
    id: destino, titulo: eFolha ? base.titulo : `Folha de trabalho ${numero}`, grupo: GRUPO_FOLHAS, origem: 'folha',
    texto: res.texto, ficheiro: null, ficheiroBase: `${destino}.csv`, fonte, variaveis: rotulos, origens,
    unidade: base.unidade || null, pais: base.pais || null, quebra: base.quebra || null, preliminar: base.preliminar || null,
    frequencia: (res.resumo && res.resumo.frequencia) || null, partes, nota, sugestoes: base.sugestoes || null,
    ...(guardadoAntes ? { guardado: guardadoAntes } : {}),
  };
  const antiga = S.catalogo.find((e) => e.id === destino);
  if (antiga) { for (const k of Object.keys(antiga)) delete antiga[k]; Object.assign(antiga, ent); } else S.catalogo.push(ent);
  if (!eFolha) S.operacoes[destino] = (S.operacoes[base.id] || []).map((o) => JSON.parse(JSON.stringify(o)));
  if (ajustarOps) S.operacoes[destino] = ajustarOps(S.operacoes[destino] || []);
  S.conjunto = destino;
  S.entrada = { ...ent };
  S.csv = res.texto;
  await carregarNoMotor(destino, { texto: res.texto, fonte: ent.fonte, ficheiro: ent.ficheiroBase }, { manter: true, marcar: novas, retiradas: retirar || [] });
  return { res, destino, novas };
}

// Conversão de frequências mais provável para uma série: taxas e preços pela média, saldos pelo fim do período,
// fluxos pela soma. É só a sugestão; a pessoa escolhe.
function agregacaoProvavel(rotulo, nome) {
  const t = semAcentos(`${rotulo} ${nome}`);
  if (/(taxa|cresc|varia|infla|indice|ipc|preco|cambio|juro|racio|%|percent|homolog|deflator|spread|brent|wti)/.test(t)) return 'media';
  if (/(reserva|saldo|stock|divida|moeda|base monetaria|\bm[123]\b|deposito|credito|activo|passivo|populacao|carteira)/.test(t)) return 'fim';
  if (/(exporta|importa|receita|despesa|fluxo|compra|venda|producao|investimento|consumo|pib|valor acrescentado|remessa)/.test(t)) return 'soma';
  return 'media';
}

// Junta a variável «v» do conjunto «id» à folha. Devolve { pergunta } quando as frequências diferem e falta escolher
// como converter, ou { novas, rotulo } depois de a juntar. Quem chama trata do estado S.aMudarFolha.
async function juntarNaFolha(id, v, agregacao = null) {
  const J = await carregarParte(id);
  const a = S.resumo, b = J.resumo;
  const freqs = a.estrutura === 'temporal' && b.estrutura === 'temporal' && a.frequencia && b.frequencia && a.frequencia !== b.frequencia;
  const painelSerie = a.estrutura === 'painel' && b.estrutura === 'temporal' && b.frequencia && b.frequencia !== 'anual';
  const rotulo = (J.ent.variaveis || {})[v] || v;
  if ((freqs || painelSerie) && !agregacao) return { pergunta: { texto: textoPerguntaFreq(a, b), agreg: agregacaoProvavel(rotulo, v), freq: b.frequencia || '' } };
  const { novas } = await mudarFolha((destino) => Motor.chamar('combinar', { nome: destino, base: S.conjunto, parte: J.nome, variaveis: [v],
    agregacao: agregacao || 'media', unidades: [(S.entrada.unidade || {}).singular || null, (J.ent.unidade || {}).singular || null] }),
  { acrescentar: { conjunto: id, ent: J.ent, variaveis: [v] } });
  return { novas, rotulo };
}

async function acrescentarVariavel(id, v, agregacao = null) {
  if (!S.motorPronto) { aviso('O motor ainda está a preparar-se. Tente dentro de momentos.'); return; }
  if (!S.resumo || !S.entrada || S.aMudarFolha) return;
  const chave = `${id}|${v}`;
  const botoes = $$('#catLista .cat-var');
  const posicao = botoes.findIndex((b) => b.dataset.conjunto === id && b.dataset.variavel === v);
  const botao = botoes[posicao];
  S.aMudarFolha = true;
  if (botao) { botao.disabled = true; botao.textContent = 'A acrescentar…'; }
  let foco = null;
  try {
    const r = await juntarNaFolha(id, v, agregacao);
    if (r.pergunta) {
      CAT.pergunta = { chave, texto: r.pergunta.texto, agreg: r.pergunta.agreg };
      foco = '[data-agreg]';
      return;
    }
    CAT.pergunta = null;
    S.ultimaAcrescentada = `«${partirRotulo(r.rotulo).nome || v}»${r.novas[0] && r.novas[0] !== v ? ` (como ${r.novas[0]})` : ''}`;
    foco = posicao >= 0 ? posicao : null;
    S.ultimasNovas = r.novas;
    mostrarNaFolha(r.novas);
  } catch (e) {
    CAT.pergunta = null;
    aviso(e.message, 'erro');
  } finally {
    S.aMudarFolha = false;
    if ($('#dlgCatalogo').open) {
      redesenharBases(typeof foco === 'string' ? foco : null);
      if (typeof foco === 'number') {
        const bs = $$('#catLista .cat-var');
        const alvo = bs[Math.min(foco, bs.length - 1)] || $(`#catLista .cat-abrir[data-conjunto="${CSS.escape(id)}"]`);
        if (alvo) alvo.focus({ preventScroll: true });
      }
    }
  }
}

// ------------------------------------------------------------ escolher variáveis de qualquer base
// Nos formulários, cada papel (dependente, explicativas, séries) aceita variáveis da folha e de todas as bases do
// catálogo. Uma variável de outra base entra na folha, com a pergunta das frequências quando é preciso, e fica logo
// escolhida no papel. Nos papéis de várias variáveis, a janela fica aberta para escolher mais.
const ESCV = { papel: null, rotulo: '', metodo: null, multi: false, consulta: '', filtro: 'todas', pergunta: null, ocupado: null, nota: '', abertas: new Set() };
const PAPEIS_MULTI = new Set(['xs', 'variaveis']);
const MAX_ESC = 150;
const partirChave = (k) => [k.slice(0, k.lastIndexOf('|')), k.slice(k.lastIndexOf('|') + 1)];

function tituloEscolha(papel, rotulo) {
  if (papel === 'xs') return 'Acrescentar variáveis explicativas';
  if (papel === 'variaveis') return 'Acrescentar variáveis';
  const t = String(rotulo || 'Variável').split(' (')[0];
  return `Escolher a ${t.charAt(0).toLowerCase()}${t.slice(1)}`;
}

function textoPapel(papel) {
  return { y: 'a variável dependente', var_a: 'a variável A', var_b: 'a variável B', xs: 'uma das explicativas', variaveis: 'uma das variáveis escolhidas' }[papel] || 'a série escolhida';
}

function chaveVariaveis(metodo) { return ['explorar', 'acp', 'agrupamentos'].includes(metodo) ? 'vars' : 'variaveis'; }

function escolhidasNoPapel() {
  const s = S.sel[ESCV.metodo] || {};
  const p = ESCV.papel;
  if (p === 'xs') return s.xs || [];
  if (p === 'variaveis') return s[chaveVariaveis(ESCV.metodo)] || [];
  if (p === 'var_a') return [(s.variaveis || [])[0]].filter(Boolean);
  if (p === 'var_b') return [(s.variaveis || [])[1]].filter(Boolean);
  return [s[p]].filter(Boolean);
}

function abrirEscolha(papel, rotulo) {
  if (!S.resumo || !S.sel[S.metodo] || !S.catalogo.length) return;
  Object.assign(ESCV, { papel, rotulo, metodo: S.metodo, multi: PAPEIS_MULTI.has(papel), consulta: '', filtro: 'todas', pergunta: null, ocupado: null, nota: '' });
  ESCV.abertas.clear();
  $('#tEscolher').textContent = tituloEscolha(papel, rotulo);
  $('#escSub').textContent = `${METODOS[S.metodo].nome}. As variáveis de outras bases entram na folha quando as escolhe.`;
  $('#inEscolher').value = '';
  renderEscolha();
  const d = $('#dlgEscolher');
  if (!d.open) d.showModal();
  $('#escLista').scrollTop = 0;
  $('#inEscolher').focus();
}

// Põe a coluna «col» da folha no papel em escolha. Devolve o motivo, quando não a pode pôr.
function atribuirPapel(metodo, papel, col) {
  const s = S.sel[metodo];
  if (!s || !S.resumo || !S.resumo.colunas.some((c) => c.nome === col && c.tipo === 'numérica')) return 'Essa variável não está na folha.';
  const lim = { ardl: 4, quebras: 4, vec: 5 }[metodo];
  if (papel === 'xs') {
    if (col === s.y) return 'Essa é a variável dependente: escolha outra para explicativa.';
    if (!s.xs.includes(col)) {
      if (lim && s.xs.length >= lim) return `Este método aceita até ${lim === 4 ? 'quatro' : lim} variáveis explicativas.`;
      s.xs = [...s.xs, col];
    }
  } else if (papel === 'variaveis') {
    const k = chaveVariaveis(metodo);
    if (!(s[k] || []).includes(col)) {
      if (lim && s[k].length >= lim) return `Este método aceita até ${lim === 5 ? 'cinco' : lim} variáveis.`;
      s[k] = [...(s[k] || []), col];
    }
  } else if (papel === 'var_a' || papel === 'var_b') {
    const v = [...(s.variaveis || [])];
    v[papel === 'var_a' ? 0 : 1] = col;
    s.variaveis = v;
  } else if (papel === 'y') {
    s.y = col;
    if (Array.isArray(s.xs)) s.xs = s.xs.filter((x) => x !== col);
    if (Array.isArray(s.assimetricas)) s.assimetricas = s.assimetricas.filter((x) => x !== col);
  } else s[papel] = col;
  return null;
}

function escolherNaFolha(col, entrou = false) {
  const motivo = atribuirPapel(ESCV.metodo, ESCV.papel, col);
  if (motivo) { ESCV.nota = motivo; renderEscolha(); return; }
  if (ESCV.metodo === S.metodo) renderFormulario();
  if (ESCV.metodo === 'explorar') renderListaVariaveis();
  const nome = nomeEcodigo(col).nome;
  if (!ESCV.multi) {
    $('#dlgEscolher').close();
    if (entrou) aviso(`«${nome}» entrou na folha e é agora ${textoPapel(ESCV.papel)}.`);
    const alvo = $(`#fMetodo [data-outras="${CSS.escape(ESCV.papel)}"]`);
    if (alvo) alvo.focus({ preventScroll: true });
    return;
  }
  ESCV.nota = entrou ? `«${nome}» entrou na folha e foi escolhida.` : `«${nome}» foi escolhida.`;
  renderEscolha();
}

async function escolherDaBase(id, v, agregacao = null) {
  if (ESCV.ocupado || S.aMudarFolha) return;
  const col = estaNaFolha(id, v);
  if (col) { escolherNaFolha(col); return; }
  if (!S.motorPronto) { ESCV.nota = 'O motor ainda está a preparar-se. Tente dentro de momentos.'; renderEscolha(); return; }
  const chave = `${id}|${v}`;
  ESCV.ocupado = chave;
  ESCV.pergunta = null;
  ESCV.nota = '';
  renderEscolha();
  S.aMudarFolha = true;
  let feito = false;
  try {
    const r = await juntarNaFolha(id, v, agregacao);
    if (r.pergunta) { ESCV.pergunta = { chave, ...r.pergunta }; return; }
    S.ultimasNovas = r.novas;
    mostrarNaFolha(r.novas);
    feito = r.novas[0];
  } catch (e) {
    ESCV.nota = e.message;
  } finally {
    S.aMudarFolha = false;
    ESCV.ocupado = null;
    if (feito) escolherNaFolha(feito, true);
    else if ($('#dlgEscolher').open) {
      renderEscolha();
      const sel = $('#escLista [data-esc-agreg]');
      if (sel) sel.focus();
    }
  }
}

// Em vez de juntar, abre só a base da variável (a folha passa a ser essa base) e põe a variável no papel.
function abrirSoBase(id, v) {
  S.papelPendente = { metodo: ESCV.metodo, papel: ESCV.papel, variavel: v };
  $('#dlgEscolher').close();
  S.marcar = v;
  abrirConjunto(id);
}

function linhaEscolha({ nome, meta, botao, escolhida = false, pergunta = '' }) {
  return `<li class="esc-v${escolhida ? ' escolhida' : ''}"><div class="esc-v-texto"><span class="esc-v-nome">${nome}</span><span class="esc-v-meta">${meta}</span></div>${botao}${pergunta}</li>`;
}

function perguntaEscolha(e, chave) {
  const q = ESCV.pergunta;
  if (!q || q.chave !== chave) return '';
  return `<div class="esc-pergunta" role="group" aria-label="Frequências diferentes"><p>${esc(q.texto)}</p>
    <label class="rot">Valor de cada período<select data-esc-agreg>
      <option value="media"${q.agreg === 'media' ? ' selected' : ''}>a média (taxas, índices, preços)</option>
      <option value="fim"${q.agreg === 'fim' ? ' selected' : ''}>o valor do fim (saldos: moeda, reservas)</option>
      <option value="soma"${q.agreg === 'soma' ? ' selected' : ''}>a soma (fluxos: exportações)</option></select></label>
    <div class="linha-accoes"><button type="button" class="mini primario" data-esc-agreg-ok="${esc(chave)}">Acrescentar à folha</button>
      <button type="button" class="ligacao" data-esc-abrir="${esc(chave)}">Abrir só esta base${q.freq ? `, ${esc(q.freq)}` : ''}</button>
      <button type="button" class="ligacao" data-esc-nao>Cancelar</button></div>
    <p class="ajuda">Ao abrir só esta base, a folha passa a ter apenas as variáveis dela.</p></div>`;
}

function renderEscolha() {
  if (!S.resumo) return;
  const termos = termosDe(ESCV.consulta);
  const bate = (txt) => !termos.length || termos.every((t) => temTermo(semAcentos(txt), t));
  const ja = new Set(escolhidasNoPapel());
  const verbo = ESCV.multi ? 'Acrescentar' : 'Escolher';
  const classes = [...new Set(S.catalogo.filter((e) => e.id !== S.conjunto).map(classeDe))];
  if (ESCV.filtro !== 'todas' && ESCV.filtro !== 'folha' && !classes.includes(ESCV.filtro)) ESCV.filtro = 'todas';
  $('#escFiltros').innerHTML = [['todas', 'Todas as bases'], ['folha', 'Na folha'], ...classes.map((c) => [c, c])]
    .map(([id, t]) => `<button type="button" data-esc-filtro="${esc(id)}" aria-pressed="${ESCV.filtro === id}">${esc(t)}</button>`).join('');
  let html = '';
  // A folha activa.
  if (ESCV.filtro === 'todas' || ESCV.filtro === 'folha') {
    const folha = S.resumo.colunas.filter((c) => c.tipo === 'numérica' && bate(`${c.nome} ${rotuloVariavel(c.nome)}`));
    if (folha.length) {
      html += `<h3 class="esc-grupo"><span class="esc-g-t">Na folha</span><span class="esc-g-m">${esc(S.entrada ? S.entrada.titulo : '')}</span></h3><ul class="esc-vs">${folha.map((c) => {
        const nome = nomeEcodigo(c.nome).nome;
        const { unidade } = partirRotulo(rotuloVariavel(c.nome));
        const per = c.periodo ? textoIntervalo(c.periodo) : '';
        const escolhida = ja.has(c.nome);
        return linhaEscolha({ nome: realcar(nome || c.nome, termos), escolhida,
          meta: `${per ? `<b>${esc(per)}</b>, ` : ''}${esc([c.nome, unidade].filter(Boolean).join(', '))}`,
          botao: escolhida ? `<button type="button" class="mini feito" disabled>Escolhida</button>`
            : `<button type="button" class="mini" data-esc-folha="${esc(c.nome)}">${verbo}</button>` });
      }).join('')}</ul>`;
    } else if (ESCV.filtro === 'folha') html += `<p class="esc-vazio">Nenhuma variável da folha tem «${esc(ESCV.consulta.trim())}».</p>`;
  }
  // As outras bases do catálogo.
  if (ESCV.filtro !== 'folha') {
    const linhaBase = (e, v) => {
      const chave = `${e.id}|${v.nome}`;
      const col = estaNaFolha(e.id, v.nome);
      const { nome, unidade } = partirRotulo(v.rotulo);
      const est = estruturaDe(e);
      const per = v.periodo ? textoIntervalo(v.periodo) : est === 'seccional' ? 'corte transversal' : '';
      const extras = [e.frequencia && est !== 'seccional' ? e.frequencia : '', est === 'painel' ? 'painel' : '', [v.nome, unidade].filter(Boolean).join(', ')].filter(Boolean).join(', ');
      const escolhida = col && ja.has(col);
      let botao;
      if (ESCV.ocupado === chave) botao = '<button type="button" class="mini" disabled>A acrescentar…</button>';
      else if (escolhida) botao = '<button type="button" class="mini feito" disabled>Escolhida</button>';
      else if (col) botao = `<button type="button" class="mini" data-esc-folha="${esc(col)}">${verbo}</button>`;
      else botao = `<button type="button" class="mini" data-esc-conj="${esc(e.id)}" data-esc-var="${esc(v.nome)}"${ESCV.ocupado ? ' disabled' : ''}>${verbo}</button>`;
      return linhaEscolha({ nome: realcar(nome || v.nome, termos), escolhida, meta: `${per ? `<b>${esc(per)}</b>, ` : ''}${esc(extras)}${col ? ', na folha' : ''}`, botao, pergunta: perguntaEscolha(e, chave) });
    };
    const bases = S.catalogo.filter((e) => e.id !== S.conjunto && (ESCV.filtro === 'todas' || classeDe(e) === ESCV.filtro));
    if (termos.length) {
      const ids = new Set(bases.map((e) => e.id));
      const achados = pesquisarCatalogo(ESCV.consulta).filter((a) => ids.has(a.e.id) && a.vars.length);
      let n = 0;
      const grupos = [];
      for (const { e, vars } of achados) {
        if (n >= MAX_ESC) break;
        const todas = variaveisDoConjunto(e);
        const lista = todas.filter((v) => vars.some((x) => x.nome === v.nome)).slice(0, MAX_ESC - n);
        n += lista.length;
        if (lista.length) grupos.push(`<h3 class="esc-grupo"><span class="esc-g-t">${realcar(e.titulo, termos)}</span><span class="esc-g-m">${esc(fonteCurta(e))}</span></h3><ul class="esc-vs">${lista.map((v) => linhaBase(e, v)).join('')}</ul>`);
      }
      html += grupos.join('');
      if (n >= MAX_ESC) html += `<p class="esc-vazio">Há mais variáveis com «${esc(ESCV.consulta.trim())}». Escreva mais uma palavra para as encontrar.</p>`;
      if (!grupos.length && !html) html = `<p class="esc-vazio">Nenhuma variável tem «${esc(ESCV.consulta.trim())}» no nome. Experimente outra palavra, como inflação, câmbio, crédito ou exportações.</p>`;
    } else {
      html += bases.length ? `<h3 class="esc-grupo"><span class="esc-g-t">Noutras bases</span><span class="esc-g-m">abra uma base ou escreva o nome da variável</span></h3>${bases.map((e) => {
        const todas = variaveisDoConjunto(e);
        if (!todas.length) return '';
        const aberta = ESCV.abertas.has(e.id) || (ESCV.pergunta && ESCV.pergunta.chave.startsWith(`${e.id}|`));
        const meta = [fonteCurta(e), e.frequencia || (estruturaDe(e) === 'seccional' ? 'corte transversal' : ''), `${fmtInt(todas.length)} ${todas.length === 1 ? 'variável' : 'variáveis'}`].filter(Boolean).join(', ');
        return `<details class="esc-base" data-esc-base="${esc(e.id)}"${aberta ? ' open' : ''}><summary><span>${esc(e.titulo)}</span><span class="esc-base-meta">${esc(meta)}</span></summary>
          <ul class="esc-vs">${aberta ? todas.map((v) => linhaBase(e, v)).join('') : ''}</ul></details>`;
      }).join('')}` : '';
    }
  }
  $('#escLista').innerHTML = html || '<p class="esc-vazio">Não há variáveis para mostrar.</p>';
  const n = escolhidasNoPapel().length;
  const estado = ESCV.ocupado ? 'A acrescentar a variável à folha…'
    : ESCV.nota || (ESCV.multi ? `${n === 1 ? '1 variável escolhida' : `${fmtInt(n)} variáveis escolhidas`} neste papel.` : '');
  $('#escEstado').textContent = estado;
}
async function retirarVariavel(nome) {
  const col = S.resumo && S.resumo.colunas.find((c) => c.nome === nome);
  if (!col || S.aMudarFolha) return;
  if (!S.motorPronto) { aviso('O motor ainda está a preparar-se. Tente dentro de momentos.'); return; }
  S.aMudarFolha = true;
  try {
    // Uma variável criada deixa de se recriar: sai a operação que a criou ou regista-se que foi retirada.
    const ajustarOps = col.derivada ? (ops) => {
      const k = ops.findIndex((o) => Array.isArray(o.cria) && o.cria.length === 1 && o.cria[0] === nome);
      if (k >= 0) ops.splice(k, 1);
      else ops.push({ fn: 'retirar_variaveis', args: { variaveis: [nome] } });
      return ops;
    } : null;
    await mudarFolha((destino) => Motor.chamar('editar_folha', { nome: destino, base: S.conjunto, retirar: col.derivada ? [] : [nome] }),
      { retirar: [nome], ajustarOps });
    aviso(`«${partirRotulo(rotuloVariavel(nome) || nome).nome || nome}» saiu da folha.`);
  } catch (e) {
    aviso(e.message, 'erro');
  } finally {
    S.aMudarFolha = false;
    if ($('#dlgCatalogo').open) redesenharBases();
  }
}

// ---------------------------------------------------------- escrever dados, período a período
const ESC = { linhas: [], freq: null, estrutura: null };
const NOME_TEMPO_FREQ = { anual: 'ano', trimestral: 'trimestre', mensal: 'mes' };
const EXEMPLO_FREQ = { anual: '2015', trimestral: '2015T1', mensal: '2015-01' };

function proximoRotulo(r, freq) {
  let m;
  if (freq === 'anual' && (m = /^(\d{4})$/.exec(r))) return String(Number(m[1]) + 1);
  if (freq === 'trimestral' && (m = /^(\d{4})T([1-4])$/.exec(r))) return m[2] === '4' ? `${Number(m[1]) + 1}T1` : `${m[1]}T${Number(m[2]) + 1}`;
  if (freq === 'mensal' && (m = /^(\d{4})-(\d{2})$/.exec(r))) return m[2] === '12' ? `${Number(m[1]) + 1}-01` : `${m[1]}-${String(Number(m[2]) + 1).padStart(2, '0')}`;
  return null;
}

function normalizarRotulo(t, freq) {
  const x = String(t || '').trim().toUpperCase().replace(/\s+/g, '');
  let m;
  if (freq === 'anual') return /^\d{4}$/.test(x) ? x : null;
  if (freq === 'trimestral') {
    m = /^(\d{4})[TQ]([1-4])$/.exec(x);
    if (m) return `${m[1]}T${m[2]}`;
    m = /^([1-4])[TQ](\d{4})$/.exec(x);
    return m ? `${m[2]}T${m[1]}` : null;
  }
  m = /^(\d{4})[-/.]?(\d{1,2})$/.exec(x);
  return m && Number(m[2]) >= 1 && Number(m[2]) <= 12 ? `${m[1]}-${m[2].padStart(2, '0')}` : null;
}

function gerarRotulos(freq, ini, fim) {
  const a = normalizarRotulo(ini, freq), b = normalizarRotulo(fim, freq);
  if (!a || !b) return null;
  const out = [a];
  while (out[out.length - 1] !== b && out.length <= 1200) out.push(proximoRotulo(out[out.length - 1], freq));
  return out[out.length - 1] === b ? out : null;
}

// «1 234,5», «1.234,5», «1234.5», «12,3 %»: números escritos à portuguesa ou à inglesa.
function lerNumero(t) {
  let x = String(t || '').trim().replace(/[\s\u00a0%]/g, '');
  if (!x) return null;
  if (/^[-+]?\d{1,3}(\.\d{3})+(,\d+)?$/.test(x)) x = x.replace(/\./g, '').replace(',', '.');
  else if (/^[-+]?\d{1,3}(,\d{3})+(\.\d+)?$/.test(x)) x = x.replace(/,/g, '');
  else x = x.replace(',', '.');
  return /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(x) ? Number(x) : NaN;
}
const mostrarNumero = (v) => (typeof v === 'string' ? v : v === null || v === undefined || !Number.isFinite(v) ? '' : String(v).replace('.', ','));

function modoEscrita() { return ($('#fEscrever input[name=onde]:checked') || {}).value || 'folha'; }

async function abrirEscrever() {
  if (!S.motorPronto) { aviso('O motor ainda está a preparar-se. Tente dentro de momentos.'); return; }
  const f = $('#fEscrever');
  const r = S.resumo;
  const podeFolha = !!(r && S.entrada && !r.local && r.estrutura !== 'painel');
  const radios = $$('#fEscrever input[name=onde]');
  radios.find((i) => i.value === 'folha').disabled = !podeFolha;
  radios.find((i) => i.value === (podeFolha ? 'folha' : 'nova')).checked = true;
  const editaveis = r ? r.colunas.filter((c) => c.tipo === 'numérica' && !c.derivada) : [];
  f.qual.innerHTML = '<option value="">Variável nova</option>' + editaveis.map((c) => `<option value="${esc(c.nome)}">${esc(partirRotulo(rotuloVariavel(c.nome)).nome || c.nome)} (${esc(c.nome)})</option>`).join('');
  f.qual.value = '';
  f.nome.value = '';
  f.rotulo.value = '';
  const freq = r && r.frequencia ? r.frequencia : 'anual';
  f.freq.value = freq;
  f.inicio.value = '';
  f.fim.value = '';
  $('#escErro').hidden = true;
  ESC.linhas = [];
  await prepararGrelha();
  $('#dlgEscrever').showModal();
  (modoEscrita() === 'nova' ? f.inicio : f.nome).focus();
}

async function prepararGrelha() {
  const f = $('#fEscrever');
  const modo = modoEscrita();
  const nova = modo === 'nova';
  $('#escNova').hidden = !nova;
  $('#escQual').hidden = nova;
  const qual = nova ? '' : f.qual.value;
  $('#escNome').hidden = !!qual;
  f.rotulo.value = qual ? (S.entrada.variaveis || {})[qual] || '' : f.rotulo.value;
  $('#escErro').hidden = true;
  const anteriores = new Map(ESC.linhas.map((l) => [l.rot, l.valor]));
  if (nova) {
    const freq = f.freq.value;
    f.inicio.placeholder = EXEMPLO_FREQ[freq];
    f.fim.placeholder = { anual: '2025', trimestral: '2025T4', mensal: '2025-12' }[freq];
    ESC.freq = freq;
    ESC.estrutura = 'temporal';
    const rots = f.inicio.value.trim() && f.fim.value.trim() ? gerarRotulos(freq, f.inicio.value, f.fim.value) : null;
    ESC.linhas = (rots || []).map((rot) => ({ rot, valor: anteriores.get(rot) ?? null }));
    $('#escCabeca').textContent = 'Período';
    if (f.inicio.value.trim() && f.fim.value.trim() && !rots) mostrarErroEscrita(`Escreva o primeiro e o último período no formato ${EXEMPLO_FREQ[freq]}, com o último depois do primeiro.`);
  } else {
    let d;
    try { d = await Motor.chamar('dados_variavel', { nome: S.conjunto, variavel: qual || null }); } catch (e) { mostrarErroEscrita(e.message); return; }
    ESC.freq = d.frequencia;
    ESC.estrutura = d.estrutura;
    ESC.linhas = d.rotulos.map((rot, i) => ({ rot, valor: qual ? d.valores[i] : anteriores.get(rot) ?? null }));
    $('#escCabeca').textContent = d.estrutura === 'temporal' ? 'Período' : 'Observação';
  }
  $('#btEscMais').hidden = !(ESC.estrutura === 'temporal' && ESC.freq && ESC.linhas.length);
  $('#btEscGuardar').textContent = nova ? 'Criar a folha' : 'Guardar na folha';
  renderGrelha();
}

function renderGrelha() {
  const corpo = $('#escLinhas');
  corpo.innerHTML = ESC.linhas.length ? ESC.linhas.map((l, i) => `<tr><th scope="row">${esc(ESC.estrutura === 'temporal' ? fmtPeriodo(l.rot) : l.rot)}</th>
    <td><input type="text" inputmode="decimal" autocomplete="off" data-i="${i}" value="${esc(mostrarNumero(l.valor))}" aria-label="Valor de ${esc(l.rot)}"></td></tr>`).join('')
    : `<tr><td colspan="2" class="esc-vazio">${modoEscrita() === 'nova' ? 'Escolha a frequência e escreva o primeiro e o último período: aparecem aqui as linhas para os valores.' : 'A folha não tem linhas.'}</td></tr>`;
  contarEscrita();
}

function contarEscrita() {
  const n = ESC.linhas.filter((l) => l.valor !== null && l.valor !== '' && l.valor !== undefined).length;
  $('#escConta').textContent = ESC.linhas.length ? `${fmtInt(n)} de ${fmtInt(ESC.linhas.length)} ${ESC.estrutura === 'temporal' ? 'períodos' : 'linhas'} com valor` : '';
}

function mostrarErroEscrita(texto) {
  const p = $('#escErro');
  p.textContent = texto;
  p.hidden = !texto;
}

async function guardarEscrita(e) {
  e.preventDefault();
  const f = e.target;
  const nova = modoEscrita() === 'nova';
  const qual = nova ? '' : f.qual.value;
  const variavel = qual || f.nome.value.trim();
  const rotulo = f.rotulo.value.trim();
  mostrarErroEscrita('');
  if (!ESC.linhas.length) { mostrarErroEscrita(nova ? 'Escreva o primeiro e o último período da folha nova.' : 'A folha não tem linhas.'); return; }
  if (!/^[A-Za-z][A-Za-z0-9_]{0,59}$/.test(variavel)) {
    mostrarErroEscrita('Dê um nome à variável: começa por uma letra e tem só letras sem acentos, algarismos e _ (por exemplo, inflacao_luanda).');
    f.nome.focus();
    return;
  }
  if (!qual && !nova && S.resumo.colunas.some((c) => c.nome === variavel)) {
    mostrarErroEscrita(`Já existe na folha uma variável chamada «${variavel}». Escolha-a em «Variável» para mudar os valores, ou use outro nome.`);
    f.nome.focus();
    return;
  }
  const entradas = $$('#escLinhas input');
  const valores = [];
  const maus = [];
  entradas.forEach((inp, i) => {
    const n = lerNumero(inp.value);
    inp.removeAttribute('aria-invalid');
    if (Number.isNaN(n)) { maus.push(i); inp.setAttribute('aria-invalid', 'true'); }
    valores.push(n);
  });
  if (maus.length) {
    mostrarErroEscrita(`${maus.length === 1 ? 'Este valor não é um número' : 'Estes valores não são números'}: ${maus.slice(0, 6).map((i) => ESC.linhas[i].rot).join(', ')}${maus.length > 6 ? '…' : ''}.`);
    entradas[maus[0]].focus();
    return;
  }
  if (!valores.some((v) => v !== null)) { mostrarErroEscrita('Escreva pelo menos um valor.'); return; }
  if (nova && ESC.linhas.length < 3) { mostrarErroEscrita('Uma folha nova precisa de pelo menos três períodos.'); return; }
  const rotulos = ESC.linhas.map((l) => l.rot);
  const botao = $('#btEscGuardar');
  botao.disabled = true;
  try {
    if (nova) await novaFolhaEscrita({ freq: ESC.freq, rotulos, variavel, valores, rotulo });
    else {
      await mudarFolha((destino) => Motor.chamar('editar_folha', { nome: destino, base: S.conjunto, escrever: { variavel, rotulos, valores } }),
        { escrever: { variavel, rotulo } });
    }
    $('#dlgEscrever').close();
    mostrarNaFolha([variavel]);
    const n = valores.filter((v) => v !== null).length;
    aviso(`${qual ? 'Valores actualizados' : 'Variável criada'}: ${variavel}, com ${n === 1 ? '1 valor' : `${fmtInt(n)} valores`}.`);
    if ($('#dlgCatalogo').open) redesenharBases();
  } catch (err) {
    mostrarErroEscrita(err.message);
  } finally {
    botao.disabled = false;
  }
}

async function novaFolhaEscrita({ freq, rotulos, variavel, valores, rotulo }) {
  const tempo = NOME_TEMPO_FREQ[freq] || 'periodo';
  if (variavel === tempo) throw new Error(`«${tempo}» é o nome da coluna dos períodos. Escolha outro nome para a variável.`);
  const texto = [`${tempo},${variavel}`, ...rotulos.map((r, i) => `${r},${valores[i] === null ? '' : valores[i]}`)].join('\n');
  S.folhas = proximoNumeroFolha();
  const id = `folha-${S.folhas}`;
  const ent = { id, titulo: `Folha de trabalho ${S.folhas}`, grupo: GRUPO_FOLHAS, origem: 'folha', texto, ficheiro: null, ficheiroBase: `${id}.csv`,
    fonte: 'Dados escritos pelo utilizador', variaveis: { [variavel]: rotulo || variavel }, origens: { [variavel]: { escrita: true } },
    frequencia: freq, partes: [id], nota: 'Folha de trabalho com dados escritos pelo utilizador.', sugestoes: null, unidade: null, pais: null };
  S.catalogo.push(ent);
  S.conjunto = id;
  S.entrada = { ...ent };
  S.resultado = null;
  S.csv = texto;
  await carregarNoMotor(id, { texto, fonte: ent.fonte, ficheiro: ent.ficheiroBase });
}

// Colar uma coluna numa célula preenche as linhas seguintes; com duas colunas (período e valor), fica o valor.
function colarNaGrelha(e) {
  const inp = e.target.closest('#escLinhas input');
  if (!inp) return;
  const texto = (e.clipboardData || window.clipboardData).getData('text');
  const linhas = texto.replace(/\r/g, '').split('\n');
  while (linhas.length && !linhas[linhas.length - 1].trim()) linhas.pop();
  if (linhas.length < 2 && !linhas[0]?.includes('\t')) return;
  e.preventDefault();
  const i0 = Number(inp.dataset.i);
  const entradas = $$('#escLinhas input');
  linhas.forEach((l, k) => {
    const alvo = entradas[i0 + k];
    if (!alvo) return;
    const cel = l.split('\t');
    alvo.value = (cel.length > 1 ? cel[cel.length - 1] : cel[0]).trim();
    ESC.linhas[i0 + k].valor = alvo.value;
  });
  contarEscrita();
  const fim = entradas[Math.min(i0 + linhas.length, entradas.length - 1)];
  if (fim) fim.focus();
}

// ---------------------------------------------------------------- importar para a folha
const IMP = { texto: null, titulo: '', ficheiro: '', fonte: '', parte: null, n: 0 };

async function importarTabela(texto, { titulo, ficheiro, fonte }) {
  if (!S.motorPronto || !S.resumo || !S.entrada || S.resumo.local) { await carregarTexto(texto, { titulo, ficheiro, fonte }); return; }
  Object.assign(IMP, { texto, titulo, ficheiro, fonte: fonte || `Ficheiro «${ficheiro}», fornecido pelo utilizador`, parte: null });
  $('#impInfo').innerHTML = `<strong>${esc(titulo)}</strong>. Pode abri-lo numa folha nova ou acrescentar as suas variáveis à folha actual, <strong>${esc(S.entrada.titulo)}</strong>.`;
  $$('#fImportar input[name=destino]').find((i) => i.value === 'nova').checked = true;
  $('#impVarsCaixa').hidden = true;
  $('#impErro').hidden = true;
  $('#impOk').textContent = 'Abrir';
  $('#impOk').disabled = false;
  $('#dlgImportar').showModal();
}

async function prepararImportacao() {
  const folha = ($('#fImportar input[name=destino]:checked') || {}).value === 'folha';
  $('#impOk').textContent = folha ? 'Acrescentar à folha' : 'Abrir';
  $('#impErro').hidden = true;
  $('#impVarsCaixa').hidden = !folha;
  if (!folha || IMP.parte) return;
  $('#impAviso').textContent = 'A ler o ficheiro…';
  $('#impVars').innerHTML = '';
  $('#impOk').disabled = true;
  try {
    IMP.n += 1;
    const nome = `parte__importado-${IMP.n}`;
    const resumo = await Motor.chamar('carregar_csv', { nome, texto: IMP.texto, fonte: IMP.fonte, ficheiro: IMP.ficheiro });
    IMP.parte = { nome, resumo, ent: { id: null, titulo: IMP.titulo, fonte: IMP.fonte, variaveis: resumo.rotulos_lidos || {} } };
    const a = S.resumo, b = resumo;
    const freqs = a.estrutura === 'temporal' && b.estrutura === 'temporal' && a.frequencia && b.frequencia && a.frequencia !== b.frequencia;
    const painelSerie = a.estrutura === 'painel' && b.estrutura === 'temporal' && b.frequencia && b.frequencia !== 'anual';
    $('#impAviso').textContent = `${descreverEstrutura(b, null)[0].toUpperCase()}${descreverEstrutura(b, null).slice(1)}.${b.transposto ? ' O quadro tinha os períodos nas colunas e passou a tê-los nas linhas.' : ''}${freqs || painelSerie ? ` ${textoPerguntaFreq(a, b)}` : ''}`;
    $('#impAgregCaixa').hidden = !(freqs || painelSerie);
    const vars = b.colunas.filter((c) => c.tipo === 'numérica');
    $('#impVars').innerHTML = vars.map((c) => {
      const { nome: n, unidade: u } = partirRotulo(IMP.parte.ent.variaveis[c.nome] || c.nome);
      return `<label><input type="checkbox" value="${esc(c.nome)}" checked><span>${esc(n)}</span><small>${esc([c.periodo ? textoIntervalo(c.periodo) : '', c.nome, u].filter(Boolean).join(' · '))}</small></label>`;
    }).join('') || '<p class="ajuda">O ficheiro não tem variáveis numéricas.</p>';
    if (vars.length && (freqs || painelSerie)) $('#impAgreg').value = agregacaoProvavel(IMP.parte.ent.variaveis[vars[0].nome] || vars[0].nome, vars[0].nome);
    $('#impTodas').textContent = 'Desmarcar todas';
    $('#impOk').disabled = !vars.length;
  } catch (e) {
    $('#impAviso').textContent = '';
    $('#impErro').textContent = e.message;
    $('#impErro').hidden = false;
  }
}

async function confirmarImportacao() {
  const folha = ($('#fImportar input[name=destino]:checked') || {}).value === 'folha';
  if (!folha) {
    $('#dlgImportar').close();
    await carregarTexto(IMP.texto, { titulo: IMP.titulo, ficheiro: IMP.ficheiro, fonte: IMP.fonte });
    return;
  }
  const J = IMP.parte;
  const variaveis = $$('#impVars input:checked').map((i) => i.value);
  if (!J || !variaveis.length) { $('#impErro').textContent = 'Marque pelo menos uma variável.'; $('#impErro').hidden = false; return; }
  $('#impOk').disabled = true;
  try {
    const { novas } = await mudarFolha((destino) => Motor.chamar('combinar', { nome: destino, base: S.conjunto, parte: J.nome, variaveis,
      agregacao: $('#impAgregCaixa').hidden ? 'media' : $('#impAgreg').value, unidades: [(S.entrada.unidade || {}).singular || null, null] }),
    { acrescentar: { conjunto: `ficheiro:${IMP.ficheiro}`, ent: J.ent, variaveis } });
    $('#dlgImportar').close();
    mostrarNaFolha(novas);
    aviso(`${novas.length === 1 ? 'Acrescentada 1 variável' : `Acrescentadas ${fmtInt(novas.length)} variáveis`} de «${IMP.titulo}» à folha.`);
    if ($('#dlgCatalogo').open) redesenharBases();
  } catch (e) {
    $('#impErro').textContent = e.message;
    $('#impErro').hidden = false;
    $('#impOk').disabled = false;
  }
}

// ------------------------------------------------------------------ casos prontos
async function abrirCaso(id) {
  const caso = CASOS.find((c) => c.id === id);
  if (!caso) return;
  if (!S.motorPronto) { aviso('O motor ainda está a preparar-se. Tente dentro de momentos.'); return; }
  $('#dlgCatalogo').close();
  mostrarVista('analise');
  S.semArranque = true;
  try {
    await escolherConjunto(caso.conjunto);
    if (S.conjunto !== caso.conjunto || !S.resumo) return;
    if (caso.juntar) {
      const J = await carregarParte(caso.juntar.conjunto);
      await combinarCom(J, caso.juntar.variaveis, caso.juntar.agregacao || 'media');
    }
    for (const c of caso.criar || []) {
      const r = await alterar(c.fn, c.args);
      await aplicarResumo(r);
    }
    sugestoesPadrao();
    S.sel[caso.metodo] = { ...(S.sel[caso.metodo] || {}), ...JSON.parse(JSON.stringify(caso.sel)) };
    S.metodo = caso.metodo;
    renderListaVariaveis();
    renderSelecao();
    renderFormulario();
    // O primeiro resultado mostrado a seguir é o do caso: htmlCaso liga-o à apresentação do caso.
    S.casoActivo = { caso, resultado: null };
    await executarMetodo(caso.metodo, argumentos(caso.metodo), { origem: 'caso', nota: caso.titulo });
  } catch (e) {
    if (S.casoActivo && S.casoActivo.resultado === null) S.casoActivo = null;
    aviso(e.message, 'erro');
  } finally {
    S.semArranque = false;
  }
}

function htmlCaso(r) {
  const c = S.casoActivo;
  if (!c) return '';
  if (c.resultado === null) c.resultado = r;
  if (c.resultado !== r) return '';
  return `<aside class="caso-intro" aria-label="Caso pronto"><p class="caso-tit">Caso pronto: ${esc(c.caso.titulo)}</p>
    <p><strong>${esc(c.caso.pergunta)}</strong> ${esc(c.caso.texto)}</p></aside>`;
}

function ligarEventos() {
  $('#btCatalogo').addEventListener('click', () => abrirCatalogo());
  // Escrever com o botão em foco abre o catálogo já com a pesquisa começada.
  $('#btCatalogo').addEventListener('keydown', (e) => {
    if (e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); abrirCatalogo({ consulta: e.key }); }
  });
  document.addEventListener('keydown', (e) => {
    const t = e.target;
    const escrita = t && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName));
    if (e.key === '/' && !escrita && !e.ctrlKey && !e.metaKey && !e.altKey && !document.querySelector('dialog[open]')) {
      if (S.area === 'desafios' && emJogo()) return;
      e.preventDefault();
      mostrarArea('analise');
      abrirCatalogo();
    }
  });
  $('#inCatalogo').addEventListener('input', (e) => {
    CAT.consulta = e.target.value; CAT.classe = 'todas'; CAT.pergunta = null; CAT.fechados.clear(); CAT.todas.clear();
    renderCatalogo();
    $('#catLista').scrollTop = 0;
  });
  $('#inCatalogo').addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); const b = $('#catLista button'); if (b) b.focus(); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      const v = $('#catLista .cat-var');
      if (v) v.focus(); else { const b = $('#catLista .cat-abrir'); if (b) b.click(); }
    }
  });
  $('#catClasses').addEventListener('click', (e) => {
    const b = e.target.closest('[data-classe]');
    if (!b || b.disabled) return;
    CAT.classe = b.dataset.classe;
    renderCatalogo();
    $('#catLista').scrollTop = 0;
  });
  $('#catLista').addEventListener('click', (e) => {
    const c = e.target.closest('[data-caso]');
    if (c) { abrirCaso(c.dataset.caso); return; }
    const mais = e.target.closest('.cat-var');
    if (mais) { acrescentarVariavel(mais.dataset.conjunto, mais.dataset.variavel); return; }
    const ok = e.target.closest('[data-agreg-ok]');
    if (ok) {
      const [id, v] = [ok.dataset.agregOk.slice(0, ok.dataset.agregOk.lastIndexOf('|')), ok.dataset.agregOk.slice(ok.dataset.agregOk.lastIndexOf('|') + 1)];
      const sel = ok.closest('.cat-v-pergunta').querySelector('[data-agreg]');
      acrescentarVariavel(id, v, sel ? sel.value : 'media');
      return;
    }
    if (e.target.closest('[data-agreg-nao]')) { const ch = CAT.pergunta && CAT.pergunta.chave; CAT.pergunta = null; redesenharBases(ch ? `.cat-var[data-conjunto="${CSS.escape(ch.slice(0, ch.lastIndexOf('|')))}"][data-variavel="${CSS.escape(ch.slice(ch.lastIndexOf('|') + 1))}"]` : null); return; }
    const todas = e.target.closest('[data-todas]');
    if (todas) { CAT.todas.add(todas.dataset.todas); redesenharBases(); return; }
    const abrir = e.target.closest('[data-abrir-conjunto]');
    if (abrir) { escolherDoCatalogo(abrir.dataset.abrirConjunto, null); return; }
    const b = e.target.closest('.cat-abrir[data-conjunto]');
    if (b) {
      const id = b.dataset.conjunto;
      if (b.getAttribute('aria-expanded') === 'true') { CAT.abertos.delete(id); CAT.fechados.add(id); } else { CAT.abertos.add(id); CAT.fechados.delete(id); }
      redesenharBases(`.cat-abrir[data-conjunto="${CSS.escape(id)}"]`);
    }
  });
  $('#catLista').addEventListener('change', (e) => { if (e.target.matches('[data-agreg]') && CAT.pergunta) CAT.pergunta.agreg = e.target.value; });
  $('#dlgCatalogo').addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.isComposing) { e.preventDefault(); fecharCatalogo(); $('#btCatalogo').focus(); } });
  $('#dlgCatalogo').addEventListener('close', () => { document.body.classList.remove('com-bases'); CAT.pergunta = null; });
  $('#btVerFolha').addEventListener('click', () => {
    fecharCatalogo();
    mostrarVista('dados');
    if (S.ultimasNovas && S.ultimasNovas.length) mostrarNaFolha(S.ultimasNovas); else $('#listaVariaveis').scrollIntoView({ block: 'nearest' });
  });
  // Setas para percorrer a lista; para cima, a partir do primeiro, volta à pesquisa.
  $('#catLista').addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const bs = $$('#catLista button');
    const k = bs.indexOf(document.activeElement);
    if (k < 0) return;
    e.preventDefault();
    if (e.key === 'ArrowUp' && k === 0) $('#inCatalogo').focus();
    else (bs[Math.max(0, Math.min(bs.length - 1, k + (e.key === 'ArrowDown' ? 1 : -1)))]).focus();
  });
  $('#btFecharCatalogo').addEventListener('click', () => { fecharCatalogo(); $('#btCatalogo').focus(); });
  $('#inFicheiro').addEventListener('change', (e) => { carregarFicheiro(e.target.files[0]); e.target.value = ''; });
  $('#inFicheiroCat').addEventListener('change', (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) carregarFicheiro(f); });
  // Folha: retirar uma variável pede um segundo clique, para não se perder uma variável por engano.
  $('#listaVariaveis').addEventListener('click', (e) => {
    const b = e.target.closest('[data-retirar]');
    if (!b) return;
    e.preventDefault();
    if (b.classList.contains('confirmar')) { clearTimeout(Number(b.dataset.temporizador)); retirarVariavel(b.dataset.retirar); return; }
    b.classList.add('confirmar');
    b.textContent = 'Retirar';
    b.dataset.temporizador = String(setTimeout(() => { b.classList.remove('confirmar'); b.textContent = '×'; }, 4000));
  });
  // Escrever dados período a período.
  $('#btEscrever').addEventListener('click', abrirEscrever);
  $('#btEscreverCat').addEventListener('click', abrirEscrever);
  const fe = $('#fEscrever');
  fe.addEventListener('change', (e) => {
    if (e.target.name === 'onde' || e.target.name === 'qual' || e.target.name === 'freq' || e.target.name === 'inicio' || e.target.name === 'fim') prepararGrelha();
  });
  fe.addEventListener('input', (e) => {
    const inp = e.target.closest('#escLinhas input');
    if (inp) { ESC.linhas[Number(inp.dataset.i)].valor = inp.value; inp.removeAttribute('aria-invalid'); contarEscrita(); }
  });
  fe.addEventListener('paste', colarNaGrelha);
  fe.addEventListener('keydown', (e) => {
    const inp = e.target.closest('#escLinhas input');
    if (!inp) { if (e.key === 'Enter' && e.target.matches('input[name=inicio], input[name=fim]')) { e.preventDefault(); prepararGrelha(); } return; }
    if (!['Enter', 'ArrowDown', 'ArrowUp'].includes(e.key)) return;
    e.preventDefault();
    const entradas = $$('#escLinhas input');
    const i = Number(inp.dataset.i) + (e.key === 'ArrowUp' ? -1 : 1);
    if (entradas[i]) { entradas[i].focus(); entradas[i].select(); }
  });
  fe.addEventListener('submit', guardarEscrita);
  $('#btEscMais').addEventListener('click', () => {
    const ultimo = ESC.linhas[ESC.linhas.length - 1];
    const prox = ultimo && proximoRotulo(ultimo.rot, ESC.freq);
    if (!prox) return;
    ESC.linhas.push({ rot: prox, valor: null });
    renderGrelha();
    const entradas = $$('#escLinhas input');
    entradas[entradas.length - 1].focus();
  });
  // Importar um ficheiro para uma folha nova ou para a folha actual.
  $('#fImportar').addEventListener('change', (e) => { if (e.target.name === 'destino') prepararImportacao(); });
  $('#impTodas').addEventListener('click', () => {
    const caixas = $$('#impVars input');
    const todas = caixas.every((i) => i.checked);
    caixas.forEach((i) => { i.checked = !todas; });
    $('#impTodas').textContent = todas ? 'Marcar todas' : 'Desmarcar todas';
  });
  $('#impOk').addEventListener('click', confirmarImportacao);
  const zona = $('#pDados');
  zona.addEventListener('dragover', (e) => { e.preventDefault(); zona.classList.add('a-largar'); });
  zona.addEventListener('dragleave', () => zona.classList.remove('a-largar'));
  zona.addEventListener('drop', (e) => {
    e.preventDefault();
    zona.classList.remove('a-largar');
    if (e.dataTransfer.files[0]) carregarFicheiro(e.dataTransfer.files[0]);
  });
  $('#infoConjunto').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fonte = $('#inFonte').value.trim();
    try {
      const r = await alterar('definir_fonte', { fonte: fonte || S.entrada.fonte });
      if (fonte) S.entrada.fonte = fonte;
      await aplicarResumo(r);
      aviso('Fonte registada. Os gráficos e quadros seguintes passam a indicá-la.');
    } catch (err) { aviso(err.message, 'erro'); }
  });
  $('#fCriar').addEventListener('change', (e) => { if (e.target.name === 'tipo' || e.target.name === 'variavel') camposCriar(); });
  $('#fCriar').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    const [tipo, k] = f.tipo.value.split(':');
    const extra = {};
    if (tipo === 'indice_base' || tipo === 'real') extra.base = f.base.value || null;
    if (tipo === 'real') extra.deflator = f.deflator.value;
    try {
      const r = await alterar('transformar', { variavel: f.variavel.value, tipo, lag: inteiro(k, 1), ...extra });
      await aplicarResumo(r);
      renderFormulario();
      const o = (r.colunas.find((c) => c.nome === r.criada) || {}).origem || {};
      const nota = tipo === 'sa' ? (o.modelo === 'multiplicativo' ? ' Ajuste multiplicativo, sobre o logaritmo, porque a série é sempre positiva.' : ' Ajuste aditivo.')
        : tipo === 'interp' ? ` Foram preenchidos ${fmtInt(o.preenchidos || 0)} valores.` : '';
      aviso(`Criada a variável ${r.criada}.${nota}`);
    } catch (err) { aviso(err.message, 'erro'); }
  });
  $('#fConverter').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    try {
      const res = await Motor.chamar('converter_frequencia', { nome: S.conjunto, para: f.para.value, metodo: f.metodo.value });
      const base = S.entrada;
      S.convertidos += 1;
      const id = `convertido-${S.convertidos}`;
      const titulo = `${base.titulo.replace(/\s*\((mensal|trimestral)\)\s*$/i, '')} (${res.para}, ${res.descricao})`;
      const rot = Object.fromEntries(res.variaveis.map((v) => [v, rotuloVariavel(v)]).filter(([, x]) => x));
      const ent = { id, titulo, fonte: base.fonte, grupo: 'Conjuntos convertidos', origem: 'convertido', frequencia: res.para, variaveis: rot,
        unidade: base.unidade || null, pais: base.pais || null, texto: res.texto, ficheiroBase: nomeFicheiro(titulo, 'csv'),
        nota: `Conjunto convertido de ${res.de} para ${res.para}, com as ${res.descricao}, a partir de «${base.titulo}».`
          + (res.incompletos ? ` Ficaram de fora ${res.incompletos === 1 ? 'um período incompleto' : `${res.incompletos} períodos incompletos`}.` : '') };
      S.catalogo.push(ent);
      S.conjunto = id;
      S.entrada = { ...ent };
      S.resultado = null;
      await carregarNoMotor(id, { texto: res.texto, fonte: ent.fonte, ficheiro: ent.ficheiroBase });
      aviso(`Criado o conjunto «${titulo}», com ${fmtInt(res.periodos)} períodos, em «Os meus dados».`);
    } catch (err) { aviso(err.message, 'erro'); }
  });
  // Dados colados de uma folha de cálculo.
  const abrirColar = () => { $('#inColar').value = ''; $('#dlgColar').showModal(); $('#inColar').focus(); };
  $('#btColar').addEventListener('click', abrirColar);
  $('#btColarCat').addEventListener('click', abrirColar);
  $('#fColar').addEventListener('submit', async (e) => {
    e.preventDefault();
    const texto = $('#inColar').value;
    if (!texto.trim()) { aviso('Cole primeiro os dados no campo.', 'erro'); return; }
    $('#dlgColar').close();
    S.colados = (S.colados || 0) + 1;
    await importarTabela(texto, { titulo: `Dados colados ${S.colados}`, ficheiro: `dados-colados-${S.colados}.csv`, fonte: 'Dados colados pelo utilizador' });
  });
  // Botões de fechar dos diálogos.
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-fechar]'); if (b) b.closest('dialog')?.close(); });
  // Escolher variáveis de qualquer base, a partir dos formulários dos métodos.
  $('#fMetodo').addEventListener('click', (e) => {
    const b = e.target.closest('[data-outras]');
    if (b) { e.preventDefault(); abrirEscolha(b.dataset.outras, b.dataset.rotulo); return; }
    const pc = e.target.closest('[data-percurso]');
    if (pc) { e.preventDefault(); abrirPercurso(pc.dataset.percurso); }
  });
  $('#inEscolher').addEventListener('input', (e) => { ESCV.consulta = e.target.value; ESCV.pergunta = null; ESCV.nota = ''; renderEscolha(); $('#escLista').scrollTop = 0; });
  $('#inEscolher').addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const b = $('#escLista .esc-v .mini:not(:disabled)');
    if (b) b.click();
  });
  $('#escFiltros').addEventListener('click', (e) => {
    const b = e.target.closest('[data-esc-filtro]');
    if (!b) return;
    ESCV.filtro = b.dataset.escFiltro;
    ESCV.pergunta = null;
    renderEscolha();
    $('#escLista').scrollTop = 0;
  });
  $('#escLista').addEventListener('click', (e) => {
    const f = e.target.closest('[data-esc-folha]');
    if (f && !f.disabled) { ESCV.nota = ''; escolherNaFolha(f.dataset.escFolha); return; }
    const b = e.target.closest('[data-esc-conj]');
    if (b && !b.disabled) { escolherDaBase(b.dataset.escConj, b.dataset.escVar); return; }
    const ok = e.target.closest('[data-esc-agreg-ok]');
    if (ok) {
      const [id, v] = partirChave(ok.dataset.escAgregOk);
      const sel = ok.closest('.esc-pergunta').querySelector('[data-esc-agreg]');
      escolherDaBase(id, v, sel ? sel.value : 'media');
      return;
    }
    const ab = e.target.closest('[data-esc-abrir]');
    if (ab) { const [id, v] = partirChave(ab.dataset.escAbrir); abrirSoBase(id, v); return; }
    if (e.target.closest('[data-esc-nao]')) { ESCV.pergunta = null; renderEscolha(); }
  });
  // As bases abrem-se uma a uma (as variáveis só se desenham quando a base abre).
  $('#escLista').addEventListener('toggle', (e) => {
    const d = e.target;
    if (!d.matches || !d.matches('details[data-esc-base]')) return;
    const id = d.dataset.escBase;
    if (d.open && !ESCV.abertas.has(id)) {
      ESCV.abertas.add(id);
      const lista = $('#escLista'), topo = lista.scrollTop;
      renderEscolha();
      lista.scrollTop = topo;
      const nova = $(`#escLista details[data-esc-base="${CSS.escape(id)}"] .mini:not(:disabled)`);
      if (nova && document.activeElement === document.body) nova.focus({ preventScroll: true });
    } else if (!d.open) ESCV.abertas.delete(id);
  }, true);
  // Imagem para partilhar: a pré-visualização segue o formato e os textos; o botão descarrega o PNG.
  const fImg = $('#fImagem');
  fImg.addEventListener('change', (e) => { if (e.target.name === 'img_formato') desenharImagem(); });
  fImg.addEventListener('input', (e) => {
    if (!/^img_(titulo|sub|fonte)$/.test(e.target.name)) return;
    clearTimeout(IMG.temporizador);
    IMG.temporizador = setTimeout(desenharImagem, 450);
  });
  fImg.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearTimeout(IMG.temporizador);
    // Desenha de novo com os textos actuais, para o ficheiro ser sempre igual ao que está escrito no formulário.
    if (!(await desenharImagem())) return;
    const formato = fImg.elements.img_formato.value;
    const titulo = fImg.elements.img_titulo.value.trim() || 'Gráfico';
    await descarregar({ nome: nomeFicheiro(`${titulo} ${formato === 'quadrado' ? '1080x1080' : '1600x900'}`, 'png'), dados: IMG.blob, mime: 'image/png', botao: $('#btImagem') });
  });
  $('#dlgImagem').addEventListener('close', () => { IMG.vez++; });
  $('#btLatexCopiar').addEventListener('click', async (e) => {
    const b = e.currentTarget;
    try {
      await navigator.clipboard.writeText(LAT.texto);
      confirmar(b, 'Copiado');
    } catch {
      // Algumas vistas não dão acesso à área de transferência: fica o texto seleccionado para copiar com o teclado.
      const t = $('#latexCodigo');
      t.focus();
      t.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch { ok = false; }
      confirmar(b, ok ? 'Copiado' : 'Seleccionado: use Ctrl+C');
    }
  });
  $('#btLatexDesc').addEventListener('click', (e) => descarregarLatex(e.currentTarget));
  // Projectos.
  const menuProjecto = $('#menuProjecto');
  const fecharMenuProjecto = (foco = false) => { if (!menuProjecto.open) return; menuProjecto.open = false; if (foco) menuProjecto.querySelector('summary').focus(); };
  $('#btGuardarProjecto').addEventListener('click', () => { fecharMenuProjecto(true); guardarProjecto($('#menuProjecto summary')); });
  $('#inProjecto').addEventListener('change', (e) => { const f = e.target.files[0]; e.target.value = ''; fecharMenuProjecto(); if (f) abrirProjecto(f); });
  document.addEventListener('click', (e) => { if (!menuProjecto.contains(e.target)) fecharMenuProjecto(); });
  menuProjecto.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); fecharMenuProjecto(true); } });
  const especial = async (args, msg) => {
    try {
      const r = await alterar('criar_especial', { ...args });
      await aplicarResumo(r);
      renderFormulario();
      aviso(msg(r.criadas || []));
    } catch (err) { aviso(err.message, 'erro'); }
  };
  $('#btTendencia').addEventListener('click', () => especial({ tipo: 'tendencia' }, (c) => `Criada a variável ${c.join(', ')}.`));
  $('#btSazonais').addEventListener('click', () => especial({ tipo: 'sazonal' }, (c) => `Criadas as variáveis ${c.join(', ')}; o primeiro período do ano fica como base.`));
  $('#fDummy').addEventListener('submit', (e) => {
    e.preventDefault();
    especial({ tipo: 'dummy', inicio: e.target.inicio.value, fim: e.target.fim.value }, (c) => `Criada a variável ${c.join(', ')}.`);
  });
  $('#listaVariaveis').addEventListener('change', (e) => {
    const i = e.target.closest('input[type=checkbox]');
    if (i) marcarVariavel(i.value, i.checked);
  });
  $('#inFiltro').addEventListener('input', (e) => { S.filtro = e.target.value; renderListaVariaveis(); });
  $('#btAnalisarSel').addEventListener('click', () => {
    if (!S.sel.explorar || !S.sel.explorar.vars.length) return;
    S.metodo = 'explorar';
    renderFormulario();
    mostrarVista('analise');
    executarMetodo('explorar', argumentos('explorar')).catch(() => {});
  });
  $('#btLimparSel').addEventListener('click', () => {
    if (!S.sel.explorar) return;
    S.sel.explorar.vars = [];
    renderListaVariaveis();
    if (S.metodo === 'explorar') renderFormulario();
  });
  $('#btTema').addEventListener('click', () => {
    const atual = document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    const novo = atual === 'dark' ? 'light' : 'dark';
    aplicarTema(novo);
    try { localStorage.setItem('beta-tema', novo); } catch { /* sem armazenamento */ }
  });
  $('#btRelatorioTopo').addEventListener('click', irParaRelatorio);
  $('#btVerDados').addEventListener('click', mostrarDadosBrutos);
  $('#btExportarCsv').addEventListener('click', async (e) => {
    const b = e.currentTarget;
    try {
      const { csv } = await Motor.chamar('exportar_csv', { nome: S.conjunto });
      const nome = /\.csv$/i.test(S.entrada.ficheiroBase || '') ? S.entrada.ficheiroBase : `${S.entrada.ficheiroBase || 'dados'}.csv`;
      await descarregar({ nome, dados: csv, mime: 'text/csv', botao: b });
    } catch (err) { aviso(err.message, 'erro'); }
  });

  const seccoes = $('#seccoes');
  const abrirSeccao = (id) => {
    const g = SECOES.find((x) => x.id === id);
    if (!g) return;
    irPara((S.ultimo && S.ultimo[id]) || g.metodos[0]);
  };
  seccoes.addEventListener('click', (e) => {
    const b = e.target.closest('[role=tab]');
    if (b) abrirSeccao(b.dataset.seccao);
  });
  const passoTecla = (e, lista, actual) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return null;
    e.preventDefault();
    let i = lista.indexOf(actual);
    i = e.key === 'Home' ? 0 : e.key === 'End' ? lista.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + lista.length) % lista.length;
    return lista[i];
  };
  seccoes.addEventListener('keydown', (e) => {
    const id = passoTecla(e, SECOES.map((x) => x.id), SECAO_DE[S.metodo]);
    if (!id) return;
    abrirSeccao(id);
    $(`#seccoes [data-seccao="${id}"]`).focus();
  });
  const tabs = $('#metodos');
  tabs.addEventListener('click', (e) => {
    const b = e.target.closest('[role=tab]');
    if (b) irPara(b.dataset.metodo);
  });
  tabs.addEventListener('keydown', (e) => {
    const g = SECOES.find((x) => x.id === SECAO_DE[S.metodo]);
    const m = g && passoTecla(e, g.metodos, S.metodo);
    if (!m) return;
    irPara(m);
    $(`#metodos [data-metodo="${m}"]`).focus();
  });
  const f = $('#fMetodo');
  f.addEventListener('toggle', (e) => { if (e.target.classList && e.target.classList.contains('escolha-vars')) S.chipsAbertos = e.target.open; }, true);
  f.addEventListener('change', (e) => lerFormulario(e.target));
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    lerFormulario();
    if (S.metodo === 'relatorio') { gerarRelatorioWord(e.submitter || $('button[type=submit]', f)); return; }
    if (S.metodo === 'dashboard') { dash().render(); return; }
    executarMetodo(S.metodo, argumentos(S.metodo)).catch(() => {});
  });

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-acao]');
    if (!b) return;
    const acao = b.dataset.acao;
    if (acao === 'excel-dash') {
      e.preventDefault();
      dash().exportar(b).catch((err) => aviso(`Não foi possível criar o ficheiro Excel: ${err.message}`, 'erro'));
      return;
    }
    if (acao === 'excel' && S.mostrado) {
      e.preventDefault();
      exportarExcelResultado(S.mostrado, b);
      return;
    }
    if (acao === 'latex' && S.mostrado) {
      e.preventDefault();
      abrirLatex(S.mostrado).catch((err) => aviso(`Não foi possível preparar os quadros: ${err.message}`, 'erro'));
      return;
    }
    if (acao === 'imagem' && S.mostrado) {
      e.preventDefault();
      abrirImagem(S.mostrado, b.dataset.graf);
      return;
    }
    if (acao === 'rel-pptx') {
      e.preventDefault();
      if (!b.disabled && !S.rel.aGerar) gerarApresentacao(b);
      return;
    }
    if (acao === 'manual') {
      e.preventDefault();
      descarregarManual(b.dataset.manual, b);
      return;
    }
    if (acao === 'copiar-quadro') {
      e.preventDefault();
      const q = S.mostrado && quadroPorId(S.mostrado, b.dataset.q);
      if (q) copiar(quadroTsv(q), b);
    } else if (acao === 'copiar-texto' && S.mostrado) {
      const sec = S.mostrado.detalhe && S.mostrado.detalhe[Number(b.dataset.i)];
      if (sec) copiar(sec.texto, b);
    } else if (acao === 'vista' && S.mostrado) {
      S.detalhe = b.dataset.v === 'detalhe';
      try { localStorage.setItem('dk-lab-detalhe', S.detalhe ? '1' : '0'); } catch { /* sem armazenamento */ }
      const y = window.scrollY;
      mostrarResultado(S.mostrado);
      if (b.dataset.rolar && S.detalhe) $('#resultado .detalhe')?.scrollIntoView({ block: 'start' });
      else window.scrollTo(0, y);
      $(`#resultado [data-acao="vista"][data-v="${S.detalhe ? 'detalhe' : 'resumo'}"]`)?.focus();
    } else if (acao === 'copiar-codigo' && S.mostrado) copiar(S.mostrado.codigo, b);
    else if (acao === 'descarregar-codigo' && S.mostrado) {
      const base = `dk-${S.mostrado.tipo}-${(S.conjunto || 'dados').replace(/[^\w-]/g, '')}`;
      descarregar({ nome: `${base}.py`, alternativo: `${base}.txt`, dados: S.mostrado.codigo, mime: 'text/x-python', botao: b });
    } else if (acao === 'interpretar') pedirCopiloto('interpretar');
    else if (acao === 'reabrir') reabrirHistorico(Number(b.dataset.i));
    else if (acao === 'corrigir') {
      const q = S.resultado && S.resultado.leitura && (S.resultado.leitura.qualidade || [])[Number(b.dataset.q)];
      if (!q || !q.accao || b.disabled) return;
      b.disabled = true;
      b.textContent = 'A corrigir…';
      aplicarAccao(q.accao).catch((err) => { aviso(err.message, 'erro'); b.disabled = false; b.textContent = q.accao.rotulo; });
    } else if (acao === 'rel-descarregar' && S.rel.ultimo) {
      descarregar({ nome: nomeRelatorio(), dados: S.rel.ultimo.blob, mime: MIME_DOCX, botao: b }).then((ok) => {
        if (ok && S.rel.feito) { S.rel.feito = { ...S.rel.feito, guardado: true, texto: S.rel.feito.texto.replace(' O ficheiro ainda não foi guardado.', '') }; renderFormulario(); }
      });
    } else if (acao === 'copiar-msg') copiar(b.closest('.msg').dataset.texto || '', b);
    else if (acao === 'repetir-motor') repetirMotor();
  });
  $('#btRepetirMotor').addEventListener('click', repetirMotor);
  $('#btExportarRegisto').addEventListener('click', (e) => descarregar({ nome: 'registo-de-modelos-dk.csv', dados: registoCsv(), mime: 'text/csv', botao: e.currentTarget }));

  $$('#pCopiloto [data-tarefa]').forEach((b) => b.addEventListener('click', () => pedirCopiloto(b.dataset.tarefa)));
  $('#fChat').addEventListener('submit', (e) => {
    e.preventDefault();
    const t = $('#inChat').value.trim();
    if (!t || S.aPedir || S.aExecutar) return;
    $('#inChat').value = '';
    tratarMensagem(t);
  });
  $('#pCopiloto').addEventListener('click', (e) => {
    const b = e.target.closest('[data-ass]');
    if (b && !b.disabled) accaoAssistente(b);
  });
  $('#inChat').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('#fChat').requestSubmit(); }
  });
  $('#btParar').addEventListener('click', () => S.controlador && S.controlador.abort());
  $('#btLimpar').addEventListener('click', () => {
    if (S.aPedir || S.aExecutar) return;
    S.conversa = [];
    ASS.planos.clear();
    $('#conversa').innerHTML = '';
    $('#btLimpar').hidden = true;
    $('#copBoasVindas').hidden = false;
    $('#inChat').focus();
  });

  $$('#btAssistente, #btAssistenteBarra').forEach((b) => b.addEventListener('click', () => ($('#pCopiloto').hidden ? abrirAssistente({ focarEscrita: true }) : fecharAssistente())));
  $('#btFecharAssistente').addEventListener('click', () => fecharAssistente());
  $('#pCopiloto').addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.isComposing) { e.stopPropagation(); fecharAssistente(); } });

  $$('#vistas button').forEach((b) => b.addEventListener('click', () => mostrarVista(b.dataset.vista)));
  $$('#modo button').forEach((b) => b.addEventListener('click', () => aplicarModo(b.dataset.modo)));
}

function repetirMotor() {
  Motor.reiniciar();
  S.motorFalhou = false;
  const ent = S.catalogo.find((x) => x.id === S.conjunto);
  if (ent && ent.texto) carregarNoMotor(ent.id, { texto: ent.texto, fonte: ent.fonte, ficheiro: ent.ficheiroBase });
  else escolherConjunto(S.conjunto || CONFIG.conjuntoInicial);
}

function medirTopo() {
  const topo = $('.topo');
  const fixar = () => document.documentElement.style.setProperty('--alto-topo', `${Math.ceil(topo.getBoundingClientRect().height)}px`);
  fixar();
  new ResizeObserver(fixar).observe(topo);
}

async function arrancar() {
  medirTopo();
  let modo = 'aprender', tema = null;
  try {
    modo = localStorage.getItem('dk-lab-modo') || modo;
    S.detalhe = localStorage.getItem('dk-lab-detalhe') === '1';
    tema = localStorage.getItem('beta-tema');
  } catch { /* sem armazenamento */ }
  if (window.claude) $('#btTema').hidden = true; else aplicarTema(tema);
  aplicarModo(modo);
  carregarEstudos().then((l) => {
    S.estudos = l || [];
    if (S.mostrado && S.estudos.length) mostrarResultado(S.mostrado);
  });
  mostrarVista('analise');
  ligarEventos();
  ligarGuardados();
  iniciarDesafios(API);
  iniciarInicio(API);
  $$('#areas [data-area]').forEach((b) => b.addEventListener('click', () => mostrarArea(b.dataset.area)));
  let area = 'inicio';
  try { area = new URLSearchParams(location.search).get('area') || 'inicio'; } catch { /* endereço sem parâmetros */ }
  mostrarArea(area, { inicial: true });
  registarModoSemLigacao();
  if (contasActivas()) {
    iniciarContas({
      projectoActual: () => (S.entrada ? projectoActual() : null),
      abrirProjectoObjecto,
      temProjecto: () => !!S.entrada,
      tituloSugerido: () => (S.entrada ? S.entrada.titulo : ''),
      aviso,
    });
  }
  renderRegisto();
  IA.estado = 'a-ligar';
  renderCopEstado();
  Motor.iniciar().catch((e) => { if (!S.resumo || S.resumo.local) mostrarFalhaMotor(e.message); });
  obterDownloads();
  detectarIA().then(() => { IA.estado = 'pronto'; renderCopEstado(); }).catch(() => { IA.estado = 'pronto'; renderCopEstado(); });
  try {
    await carregarCatalogo();
  } catch {
    aviso('Não foi possível ler o catálogo de dados.', 'erro');
    return;
  }
  catalogoPronto();
  catalogoDisponivel();
  // Os dados guardados entram no catálogo quando a lista chega (sem atrasar o primeiro conjunto).
  carregarGuardados().catch((e) => console.warn(e));
  await escolherConjunto(CONFIG.conjuntoInicial);
}

arrancar();
