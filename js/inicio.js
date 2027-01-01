// Início do Beta: a economia de Angola em cartões vivos, os atalhos para pôr dados na folha, o desafio do dia, os casos
// prontos e as análises da sessão. Os números vêm dos ficheiros do catálogo, lidos neste navegador; nenhum é escrito à mão.
import { esc, fmtNum, fmtInt } from './formato.js';
import { lerCsv, serie, periodoLongo, periodoCurto, anoDe } from './csv.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const menosMovimento = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const ICONES = {
  precos: '<path d="M4 7.5 12 4l8 3.5-8 3.5z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M4 12l8 3.5 8-3.5M4 16.5 12 20l8-3.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>',
  pib: '<path d="M4 19.5h16" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><rect x="5.5" y="11" width="3" height="6" rx="1" fill="currentColor"/><rect x="10.5" y="7.5" width="3" height="9.5" rx="1" fill="currentColor"/><rect x="15.5" y="4.5" width="3" height="12.5" rx="1" fill="currentColor"/>',
  juro: '<circle cx="7.5" cy="7.5" r="2.6" fill="none" stroke="currentColor" stroke-width="1.9"/><circle cx="16.5" cy="16.5" r="2.6" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M18 6 6 18" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
  cambio: '<path d="M5 9h12.5l-3-3M19 15H6.5l3 3" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
  barril: '<path d="M7 4h10c.8 2.5 1.2 5.2 1.2 8s-.4 5.5-1.2 8H7c-.8-2.5-1.2-5.2-1.2-8S6.2 6.5 7 4z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M6.3 8.5h11.4M6.3 15.5h11.4" stroke="currentColor" stroke-width="1.9"/>',
  reservas: '<path d="M4 9.5 12 5l8 4.5M5.5 10v7M10 10v7M14 10v7M18.5 10v7M4 19.5h16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
};

// Séries do gráfico do topo: mensais, desde 2016, para se verem os anos do choque cambial e da descida da inflação.
const SERIES_TOPO = [
  { id: 'inflacao', rotulo: 'Inflação', titulo: 'Inflação homóloga nacional', conjunto: 'ine-ipc-provincias', variavel: 'ipc_homologa',
    unidade: '%', colado: true, casas: 2, desde: '2016-01', fonte: 'INE Angola, Índice de Preços no Consumidor Nacional', cor: 'var(--petroleo)' },
  { id: 'cambio', rotulo: 'Câmbio', titulo: 'Kwanzas por dólar, implícito nas reservas do BNA', conjunto: 'angola-painel-monetario-mensal', variavel: 'cambio_kz_usd',
    unidade: 'Kz', casas: 1, desde: '2016-01', fonte: 'Banco Nacional de Angola; cálculo da Data Kapital', cor: 'var(--petroleo)' },
  { id: 'brent', rotulo: 'Petróleo', titulo: 'Preço do petróleo Brent, em dólares por barril', conjunto: 'petroleo-mensal', variavel: 'brent',
    unidade: 'USD', casas: 2, desde: '2016-01', fonte: 'U.S. Energy Information Administration (EIA), preço spot', cor: 'var(--petroleo)' },
];

// Cartões de «Angola em números». variacao: 'pp' para taxas (pontos percentuais), 'pct' para níveis (variação relativa).
const INDICADORES = [
  { conjunto: 'ine-ipc-provincias', variavel: 'ipc_homologa', nome: 'Inflação homóloga', sub: 'IPC nacional', unidade: '%', colado: true, casas: 2,
    variacao: 'pp', fonte: 'INE Angola', cor: 'var(--petroleo)', icone: 'precos' },
  { conjunto: 'angola-crescimento-trimestral', variavel: 'pib', nome: 'Crescimento real do PIB', sub: 'face ao mesmo trimestre do ano anterior', unidade: '%', colado: true, casas: 2,
    variacao: 'pp', fonte: 'INE Angola, Contas Nacionais', cor: 'var(--petroleo)', icone: 'pib' },
  { conjunto: 'bna-taxas-juro', variavel: 'taxa_bna', nome: 'Taxa básica do BNA', sub: 'ao ano', unidade: '%', colado: true, casas: 2,
    variacao: 'pp', fonte: 'Banco Nacional de Angola', cor: 'var(--petroleo)', icone: 'juro' },
  { conjunto: 'angola-painel-monetario-mensal', variavel: 'cambio_kz_usd', nome: 'Kwanzas por dólar', sub: 'implícito nas reservas', unidade: 'Kz', casas: 1,
    variacao: 'pct', fonte: 'BNA; cálculo da Data Kapital', cor: 'var(--petroleo)', icone: 'cambio' },
  { conjunto: 'petroleo-mensal', variavel: 'brent', nome: 'Petróleo Brent', sub: 'dólares por barril', unidade: 'USD', casas: 2,
    variacao: 'pct', fonte: 'EIA, preço spot', cor: 'var(--petroleo)', icone: 'barril' },
  { conjunto: 'bna-reservas-internacionais', variavel: 'reservas_usd', nome: 'Reservas internacionais', sub: 'em dólares, no fim do mês', unidade: 'mil milhões de USD', escala: 0.001, casas: 2,
    variacao: 'pct', fonte: 'Banco Nacional de Angola', cor: 'var(--petroleo)', icone: 'reservas' },
];

let api = null;
let topoActual = 'inflacao';
let topoDados = null;

const comUnidade = (v, d, casas = d.casas) => `${fmtNum(v, casas)}${d.unidade ? (d.colado ? d.unidade : `\u00a0${d.unidade}`) : ''}`;

function entradaDe(id) {
  return (api.catalogo() || []).find((e) => e.id === id) || null;
}

async function lerSerie(d) {
  const e = entradaDe(d.conjunto);
  if (!e || !e.ficheiro) throw new Error('Conjunto não encontrado no catálogo.');
  const t = await lerCsv(e.ficheiro);
  const s = serie(t, d.variavel).map(([p, v]) => [p, d.escala ? v * d.escala : v]);
  if (!s.length) throw new Error('Série vazia.');
  return { s, e };
}

// ------------------------------------------------------------------ saudação
function saudacao(nome) {
  const h = new Date().getHours();
  const base = h >= 5 && h < 12 ? 'Bom dia' : h >= 12 && h < 20 ? 'Boa tarde' : 'Boa noite';
  const primeiro = String(nome || '').trim().split(/\s+/)[0];
  $('#iniSaudacao').textContent = primeiro ? `${base}, ${primeiro}` : `${base}. Bem-vindo ao Beta`;
}

// ------------------------------------------------------------------ gráfico do topo
function escalaNice(min, max, n = 4) {
  const amp = max - min || Math.abs(max) || 1;
  const bruto = amp / n;
  const pot = 10 ** Math.floor(Math.log10(bruto));
  const passo = [1, 2, 2.5, 5, 10].map((m) => m * pot).find((x) => x >= bruto) || bruto;
  const ini = Math.floor(min / passo) * passo;
  const fim = Math.ceil(max / passo) * passo;
  const marcas = [];
  for (let v = ini; v <= fim + passo / 2; v += passo) marcas.push(Number(v.toFixed(10)));
  return { ini, fim, marcas, passo };
}

function desenharTopo(d, dados) {
  const W = 640, H = 250, ml = 46, mr = 18, mt = 18, mb = 30;
  const s = dados.filter(([p]) => p >= d.desde);
  const vals = s.map(([, v]) => v);
  const esc0 = escalaNice(Math.min(...vals), Math.max(...vals));
  const x = (i) => ml + (i / Math.max(1, s.length - 1)) * (W - ml - mr);
  const y = (v) => mt + (1 - (v - esc0.ini) / (esc0.fim - esc0.ini || 1)) * (H - mt - mb);
  const pontos = s.map(([, v], i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`);
  const linha = `M${pontos.join('L')}`;
  const area = `${linha}L${x(s.length - 1).toFixed(1)},${(H - mb).toFixed(1)}L${x(0).toFixed(1)},${(H - mb).toFixed(1)}Z`;
  const grelha = esc0.marcas.map((v) => `<line class="ih-grelha" x1="${ml}" x2="${W - mr}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/>`
    + `<text class="ih-eixo" x="${ml - 8}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end">${esc(fmtNum(v, esc0.passo < 1 ? 1 : 0))}</text>`).join('');
  const anos = [];
  s.forEach(([p], i) => { if (/-01$/.test(p) && Number(anoDe(p)) % 2 === 0) anos.push(`<text class="ih-eixo" x="${x(i).toFixed(1)}" y="${H - 9}" text-anchor="middle">${anoDe(p)}</text>`); });
  const iMax = vals.indexOf(Math.max(...vals));
  const iFim = s.length - 1;
  const maxTxt = comUnidade(vals[iMax], d);
  const rotMaxX = Math.min(Math.max(x(iMax), ml + 40), W - mr - 40);
  const svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(`${d.titulo}, de ${periodoLongo(s[0][0])} a ${periodoLongo(s[iFim][0])}. Máximo de ${maxTxt} em ${periodoLongo(s[iMax][0])}; último valor ${comUnidade(vals[iFim], d)}.`)}" style="--cor-serie: ${d.cor}">
    ${grelha}${anos.join('')}
    <path class="ih-area" d="${area}" fill="currentColor" fill-opacity="0.07"/>
    <path class="ih-linha" d="${linha}" pathLength="1"/>
    <circle class="ih-max" cx="${x(iMax).toFixed(1)}" cy="${y(vals[iMax]).toFixed(1)}" r="4"/>
    <text class="ih-rotulo" x="${rotMaxX.toFixed(1)}" y="${Math.max(12, y(vals[iMax]) - 10).toFixed(1)}" text-anchor="middle">Máximo: ${esc(maxTxt)}</text>
    <circle class="ih-pulso" cx="${x(iFim).toFixed(1)}" cy="${y(vals[iFim]).toFixed(1)}" r="5"/>
    <circle class="ih-fim" cx="${x(iFim).toFixed(1)}" cy="${y(vals[iFim]).toFixed(1)}" r="4.5"/>
    <g class="ih-cursor" hidden><line class="ih-guia" y1="${mt}" y2="${H - mb}"/><circle class="ih-ponto" r="5"/></g>
    <rect class="ih-toque" x="${ml}" y="${mt}" width="${W - ml - mr}" height="${H - mt - mb}" fill="transparent"/>
  </svg>`;
  const caixa = $('#iniHeroSvg');
  caixa.innerHTML = svg;
  caixa.dataset.desenhado = '';
  caixa.classList.remove('a-tracar');
  void caixa.offsetWidth;
  caixa.classList.add('a-tracar');
  $('#iniHeroLeg').innerHTML = `${esc(d.titulo)}, mensal, de ${esc(periodoLongo(s[0][0]))} a ${esc(periodoLongo(s[iFim][0]))}. Fonte: ${esc(d.fonte)}.`;
  topoDados = { d, s, x, y, W, ml, mr, iFim };
  mostrarValorTopo(iFim);
}

function mostrarValorTopo(i) {
  if (!topoDados) return;
  const { d, s, iFim } = topoDados;
  const [p, v] = s[i];
  const ref = i >= 12 ? s[i - 12] : null;
  let varTxt = '';
  if (ref) {
    const dif = d.unidade === '%' ? v - ref[1] : (v / ref[1] - 1) * 100;
    const sinal = dif > 0 ? '+' : dif < 0 ? '−' : '';
    varTxt = d.unidade === '%'
      ? `${sinal}${fmtNum(Math.abs(dif), 2)} p.p. num ano`
      : `${sinal}${fmtNum(Math.abs(dif), 1)}% num ano`;
  }
  $('#iniHeroValor').innerHTML = `<p class="ihv-nome">${esc(d.titulo)}</p>
    <p class="ihv-num">${esc(comUnidade(v, d))}</p>
    <p class="ihv-per">${esc(periodoLongo(p))}${i === iFim ? ', último dado' : ''}${varTxt ? `<span class="ihv-var">${esc(varTxt)}</span>` : ''}</p>`;
}

function ligarCursorTopo() {
  const caixa = $('#iniHeroSvg');
  const mover = (cx) => {
    if (!topoDados) return;
    const svg = $('svg', caixa);
    const r = svg.getBoundingClientRect();
    const { s, x, W, ml, mr } = topoDados;
    const vx = ((cx - r.left) / r.width) * W;
    const i = Math.max(0, Math.min(s.length - 1, Math.round(((vx - ml) / (W - ml - mr)) * (s.length - 1))));
    marcarTopo(i);
  };
  caixa.addEventListener('pointermove', (e) => mover(e.clientX));
  caixa.addEventListener('pointerdown', (e) => mover(e.clientX));
  caixa.addEventListener('pointerleave', () => soltarTopo());
  caixa.addEventListener('keydown', (e) => {
    if (!topoDados) return;
    const g = $('.ih-cursor', caixa);
    const atual = g && !g.hidden ? Number(g.dataset.i) : topoDados.iFim;
    let i = atual;
    if (e.key === 'ArrowLeft') i -= 1; else if (e.key === 'ArrowRight') i += 1;
    else if (e.key === 'Home') i = 0; else if (e.key === 'End') i = topoDados.iFim;
    else if (e.key === 'Escape') { soltarTopo(); return; } else return;
    e.preventDefault();
    marcarTopo(Math.max(0, Math.min(topoDados.iFim, i)));
  });
  caixa.addEventListener('blur', () => soltarTopo());
}

function marcarTopo(i) {
  const { s, x, y } = topoDados;
  const g = $('#iniHeroSvg .ih-cursor');
  if (!g) return;
  g.hidden = false;
  g.dataset.i = String(i);
  const cx = x(i).toFixed(1);
  $('.ih-guia', g).setAttribute('x1', cx);
  $('.ih-guia', g).setAttribute('x2', cx);
  const c = $('.ih-ponto', g);
  c.setAttribute('cx', cx);
  c.setAttribute('cy', y(s[i][1]).toFixed(1));
  mostrarValorTopo(i);
}

function soltarTopo() {
  const g = $('#iniHeroSvg .ih-cursor');
  if (g) g.hidden = true;
  if (topoDados) mostrarValorTopo(topoDados.iFim);
}

async function mudarTopo(id) {
  topoActual = id;
  $$('#iniHeroSeries button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.serie === id)));
  const d = SERIES_TOPO.find((x) => x.id === id);
  try {
    const { s } = await lerSerie(d);
    if (topoActual !== id) return;
    desenharTopo(d, s);
  } catch {
    $('#iniHeroSvg').innerHTML = '<p class="ini-falha">Não foi possível ler esta série. Verifique a ligação e volte a abrir o Início.</p>';
  }
}

function renderSeriesTopo() {
  $('#iniHeroSeries').innerHTML = SERIES_TOPO.map((d) => `<button type="button" role="radio" data-serie="${d.id}" aria-checked="${d.id === topoActual}" style="--cor-serie: ${d.cor}">${esc(d.rotulo)}</button>`).join('');
}

// ------------------------------------------------------------------ Angola em números
function spark(s, n, i) {
  const u = s.slice(-n);
  const W = 220, H = 48;
  const vals = u.map(([, v]) => v);
  const mn = Math.min(...vals), mx = Math.max(...vals);
  const x = (k) => 2 + (k / Math.max(1, u.length - 1)) * (W - 8);
  const y = (v) => 4 + (1 - (v - mn) / (mx - mn || 1)) * (H - 10);
  const linha = `M${u.map(([, v], k) => `${x(k).toFixed(1)},${y(v).toFixed(1)}`).join('L')}`;
  const area = `${linha}L${x(u.length - 1).toFixed(1)},${H}L${x(0).toFixed(1)},${H}Z`;
  const f = u.length - 1;
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <path d="${area}" fill="currentColor" fill-opacity="0.07"/><path class="ind-linha" d="${linha}" vector-effect="non-scaling-stroke"/>
    <circle cx="${x(f).toFixed(1)}" cy="${y(u[f][1]).toFixed(1)}" r="3"/></svg>`;
}

function textoVariacao(d, s) {
  if (s.length < 2) return { txt: '', dir: 0 };
  const [p1, v1] = s[s.length - 1];
  const [p0, v0] = s[s.length - 2];
  const dif = d.variacao === 'pp' ? v1 - v0 : (v1 / v0 - 1) * 100;
  const casas = d.variacao === 'pp' ? 2 : 1;
  const arred = Number(dif.toFixed(casas));
  const dir = arred > 0 ? 1 : arred < 0 ? -1 : 0;
  const quando = `face a ${periodoLongo(p0)}`;
  if (!dir) return { txt: `Sem variação ${quando}`, dir, p1 };
  const valor = `${dir > 0 ? '+' : '−'}${fmtNum(Math.abs(dif), casas)}${d.variacao === 'pp' ? ' p.p.' : '%'}`;
  return { txt: `${valor} ${quando}`, dir, p1 };
}

const SETA = { 1: '<path d="M6 14l6-6 6 6" />', '-1': '<path d="M6 10l6 6 6-6" />', 0: '<path d="M5 12h14" />' };

async function renderIndicadores() {
  const caixa = $('#iniIndicadores');
  caixa.setAttribute('aria-busy', 'true');
  caixa.innerHTML = INDICADORES.map(() => '<div class="ind ind-esqueleto" aria-hidden="true"><span></span><span></span><span></span></div>').join('');
  const res = await Promise.allSettled(INDICADORES.map((d) => lerSerie(d)));
  const html = res.map((r, i) => {
    const d = INDICADORES[i];
    if (r.status !== 'fulfilled') return '';
    const { s, e } = r.value;
    const [p1, v1] = s[s.length - 1];
    const vr = textoVariacao(d, s);
    const prelim = e.preliminar && String(p1) >= String(e.preliminar);
    const n = /T/.test(p1) ? 20 : /-/.test(p1) ? 36 : 15;
    return `<button type="button" class="ind" data-conjunto="${esc(d.conjunto)}" data-variavel="${esc(d.variavel)}" style="--cor: ${d.cor}; --ordem: ${i}"
      aria-label="${esc(`${d.nome}: ${comUnidade(v1, d)} em ${periodoLongo(p1)}. ${vr.txt}. Abrir na análise.`)}">
      <span class="ind-topo"><span class="ind-ico"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONES[d.icone]}</svg></span>
        <span class="ind-nomes"><span class="ind-nome">${esc(d.nome)}</span><span class="ind-sub">${esc(d.sub)}</span></span></span>
      <span class="ind-valor"><span class="ind-num" data-valor="${v1}">${esc(d.colado ? comUnidade(v1, d) : fmtNum(v1, d.casas))}</span>${!d.colado && d.unidade ? `<small>${esc(d.unidade)}</small>` : ''}</span>
      <span class="ind-var" data-dir="${vr.dir}"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${SETA[vr.dir]}</svg>${esc(vr.txt)}</span>
      <span class="ind-spark">${spark(s, n, i)}</span>
      <span class="ind-rodape"><span>${esc(periodoLongo(p1))}${prelim ? ', preliminar' : ''}</span><span>${esc(d.fonte)}</span></span>
    </button>`;
  }).join('');
  caixa.innerHTML = html || '<p class="ini-falha">Não foi possível ler os dados. Verifique a ligação e volte a abrir o Início.</p>';
  caixa.setAttribute('aria-busy', 'false');
}

// ------------------------------------------------------------------ casos prontos e análises da sessão
function renderCasos() {
  const casos = api.casos();
  $('#iniCasos').innerHTML = casos.map((c, i) => `<button type="button" class="ini-caso" data-caso="${esc(c.id)}" style="--ordem: ${i}">
      <span class="ini-caso-met">${esc(c.metodo)}</span>
      <strong>${esc(c.titulo)}</strong>
      <span class="ini-caso-perg">${esc(c.pergunta)}</span>
      <span class="ini-caso-dados">${esc(c.conjunto)}</span>
    </button>`).join('');
}

export function renderRecentes() {
  const caixa = $('#iniRecentes');
  if (!caixa || !api) return;
  const h = api.historico();
  if (!h.length) {
    caixa.innerHTML = `<div class="ini-vazio"><p><strong>Ainda não há análises nesta sessão.</strong> Escolha variáveis nas bases ou corra um caso pronto: cada resultado fica aqui, para o reabrir.</p>
      <button type="button" class="secundario" data-inicio="bases">Escolher variáveis</button></div>`;
    return;
  }
  caixa.innerHTML = `<ol class="ini-lista">${h.slice(0, 6).map((x) => `<li><button type="button" data-reabrir="${x.i}">
      <span class="ini-l-met">${esc(x.metodo)}</span>
      <span class="ini-l-texto"><strong>${esc(x.titulo)}</strong><span>${esc(x.conjunto)}</span></span>
      <span class="ini-l-hora">${esc(x.hora)}</span></button></li>`).join('')}</ol>`;
}

// ------------------------------------------------------------------ arranque
export function iniciarInicio(a) {
  api = a;
  saudacao('');
  renderSeriesTopo();
  ligarCursorTopo();
  $('#iniHeroSvg').tabIndex = 0;
  $('#iniHeroSvg').setAttribute('aria-describedby', 'iniHeroLeg');
  $('#iniHeroSvg').title = 'Use as setas para percorrer os meses';
  $('#iniHeroSeries').addEventListener('click', (e) => {
    const b = e.target.closest('[data-serie]');
    if (b && b.dataset.serie !== topoActual) mudarTopo(b.dataset.serie);
  });
  $('#iniHeroSeries').addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    const i = SERIES_TOPO.findIndex((x) => x.id === topoActual);
    const j = (i + (e.key === 'ArrowRight' ? 1 : -1) + SERIES_TOPO.length) % SERIES_TOPO.length;
    mudarTopo(SERIES_TOPO[j].id).then(() => $(`#iniHeroSeries [data-serie="${SERIES_TOPO[j].id}"]`).focus());
  });
  $('#pInicio').addEventListener('click', (e) => {
    const ind = e.target.closest('.ind[data-conjunto]');
    if (ind) { api.analisarSerie(ind.dataset.conjunto, ind.dataset.variavel); return; }
    const caso = e.target.closest('[data-caso]');
    if (caso) { api.abrirCaso(caso.dataset.caso); return; }
    const re = e.target.closest('[data-reabrir]');
    if (re) { api.reabrir(Number(re.dataset.reabrir)); return; }
    const des = e.target.closest('[data-desafio]');
    if (des) { api.jogarDesafio(des.dataset.desafio); return; }
    const area = e.target.closest('[data-ir-area]');
    if (area) { api.mostrarArea(area.dataset.irArea); return; }
    const b = e.target.closest('[data-inicio]');
    if (!b) return;
    const accao = b.dataset.inicio;
    if (accao === 'assistente') api.assistente();
    else if (accao === 'bases') api.abrirBases();
    else if (accao === 'importar') api.importar();
    else if (accao === 'escrever') api.escrever();
    else if (accao === 'relatorio') api.relatorio();
  });
  window.addEventListener('beta:conta', (e) => saudacao(e.detail && e.detail.nome));
  window.addEventListener('beta:desafios', () => api.cartaoDia($('#iniDesafio')));
  api.cartaoDia($('#iniDesafio'));
}

// Chamado quando o catálogo fica disponível: lê as séries e desenha o Início.
export function catalogoPronto() {
  const cat = api.catalogo() || [];
  const n = cat.filter((e) => e.ficheiro).length;
  const casos = api.casos().length;
  $('#iniNumeros').textContent = `${fmtInt(n)} bases de dados, ${fmtInt(casos)} casos prontos e ${fmtInt(api.nMetodos())} métodos, da estatística descritiva aos modelos VEC.`;
  $('#iniNBases').textContent = `Pesquise ${fmtInt(n)} bases do INE, do BNA e internacionais pelo nome da variável.`;
  renderCasos();
  renderRecentes();
  mudarTopo(topoActual);
  renderIndicadores();
}

export function mostrouInicio() {
  renderRecentes();
  api.cartaoDia($('#iniDesafio'));
}
