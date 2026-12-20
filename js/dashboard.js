// Dashboard interactivo do Beta: indicadores-chave, evolução com um cursor partilhado por todos os painéis,
// correlações, dispersão e ranking, calculados na página a partir dos valores que o motor devolve.
import { esc, fmtNum, fmtInt } from './formato.js';
import { desenhar, figuraHtml, sparkline, auxiliar as G } from './charts.js';
import { livroExcel, folhaDoGrafico, folhaResumo } from './xlsx.js';

const { escala, valido, limites, marcas, margemEsq, caminho, eixoX, grelhaY, COR } = G;
const TRANSF = [['nivel', 'Nível'], ['variacao', 'Variação face ao período anterior (%)'], ['homologa', 'Variação homóloga (%)'], ['indice', 'Índice (início do período = 100)']];
const LAG_HOM = { mensal: 12, trimestral: 4, anual: 1 };
const MAX_VARS = 8;

function comUnidade(v, u) {
  if (!valido(v)) return '—';
  if (!u) return fmtNum(v);
  return u.startsWith('%') ? `${fmtNum(v)}${u}` : `${fmtNum(v)} ${u}`;
}

function transformar(vals, tipo, lagHom) {
  if (tipo === 'nivel') return vals.slice();
  if (tipo === 'indice') {
    const i0 = vals.findIndex(valido);
    const b = i0 >= 0 ? vals[i0] : null;
    return vals.map((v) => (valido(v) && b ? (100 * v) / b : null));
  }
  const L = tipo === 'homologa' ? lagHom : 1;
  return vals.map((v, i) => (i >= L && valido(v) && valido(vals[i - L]) && vals[i - L] !== 0 ? 100 * (v / vals[i - L] - 1) : null));
}

function pearson(a, b) {
  const pares = a.map((x, i) => [x, b[i]]).filter(([x, y]) => valido(x) && valido(y));
  const n = pares.length;
  if (n < 3) return { r: null, n };
  const mx = pares.reduce((s, p) => s + p[0], 0) / n, my = pares.reduce((s, p) => s + p[1], 0) / n;
  let sxy = 0, sxx = 0, syy = 0;
  for (const [x, y] of pares) { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; syy += (y - my) ** 2; }
  if (!sxx || !syy) return { r: null, n };
  return { r: sxy / Math.sqrt(sxx * syy), n, b: sxy / sxx, a: my - (sxy / sxx) * mx };
}

function ultimoValido(vals) {
  for (let i = vals.length - 1; i >= 0; i--) if (valido(vals[i])) return i;
  return -1;
}

function quantil(ordenados, q) {
  if (!ordenados.length) return null;
  const p = (ordenados.length - 1) * q, i = Math.floor(p);
  return ordenados[i] + (ordenados[Math.min(i + 1, ordenados.length - 1)] - ordenados[i]) * (p - i);
}

export function criarDashboard(dep) {
  const { S, Motor, aviso, descarregar, nomeFicheiro, chips, cabecaMetodo, campoAmostra, variaveisSeries } = dep;

  function estado() {
    const series = variaveisSeries().map((c) => c.nome);
    if (!S.dash || S.dash.conjunto !== S.conjunto) {
      const base = ((S.sel.explorar && S.sel.explorar.vars) || []).filter((v) => series.includes(v));
      const vars = (base.length >= 2 ? base : series.slice(0, 4)).slice(0, 6);
      S.dash = { conjunto: S.conjunto, vars, transf: 'nivel', vista: 'auto', x: vars[0], y: vars[1] || vars[0], periodo: '', foco: null,
        destaque: null, rankVar: vars[0], dados: null, chave: '' };
    }
    S.dash.vars = S.dash.vars.filter((v) => series.includes(v));
    return S.dash;
  }

  function form() {
    const d = estado();
    const series = variaveisSeries();
    const temp = S.resumo.estrutura === 'temporal';
    const painel = S.resumo.estrutura === 'painel';
    const op = (lista, sel) => lista.map(([v, t]) => `<option value="${v}"${sel === v ? ' selected' : ''}>${esc(t)}</option>`).join('');
    const periodos = (d.dados && d.dados.periodos) || [];
    return `${cabecaMetodo({ ajuda: 'Painel interactivo com as variáveis escolhidas: indicadores-chave, evolução, correlações, dispersão e ranking, ligados entre si. Passe o cursor sobre a evolução para ver os valores de cada período em todos os painéis; clique numa variável da legenda para a destacar.' })}
      <details class="escolha-vars" open><summary>Variáveis do dashboard: <strong>${d.vars.length}</strong> (até ${MAX_VARS})</summary>${chips('dvars', series, d.vars)}</details>
      <div class="campos">
        ${temp ? `<label>Mostrar<select name="dtransf">${op(TRANSF.filter(([v]) => v !== 'homologa' || ['mensal', 'trimestral'].includes(S.resumo.frequencia)), d.transf)}</select></label>
        <label>Vista da evolução<select name="dvista">${op([['auto', 'Automática'], ['juntas', 'Linhas no mesmo gráfico'], ['paineis', 'Um painel por variável']], d.vista)}</select></label>` : ''}
        ${painel && periodos.length ? `<label>Período<select name="dperiodo">${op(periodos.map((p) => [p, p]), d.periodo || periodos[periodos.length - 1])}</select></label>` : ''}
      </div>
      ${temp ? campoAmostra() : ''}
      <div class="linha-accoes"><button type="button" class="secundario" data-acao="excel-dash"${d.vars.length ? '' : ' disabled'}>Dashboard em Excel</button></div>`;
  }

  function ler(f, alvo) {
    const d = estado();
    const marcadas = [...f.querySelectorAll('input[name="dvars"]:checked')].map((i) => i.value);
    const antes = d.vars.filter((v) => marcadas.includes(v));
    d.vars = [...antes, ...marcadas.filter((v) => !antes.includes(v))].slice(0, MAX_VARS);
    if (f.elements.dtransf) d.transf = f.elements.dtransf.value;
    if (f.elements.dvista) d.vista = f.elements.dvista.value;
    if (f.elements.dperiodo) d.periodo = f.elements.dperiodo.value;
    if (!d.vars.includes(d.x)) d.x = d.vars[0];
    if (!d.vars.includes(d.y)) d.y = d.vars[1] || d.vars[0];
    if (!d.vars.includes(d.rankVar)) d.rankVar = d.vars[0];
    if (!d.vars.includes(d.destaque)) d.destaque = null;
    if (alvo && alvo.name === 'dvars' && marcadas.length > MAX_VARS) aviso(`O dashboard mostra no máximo ${MAX_VARS} variáveis.`);
    return alvo && (alvo.name === 'dvars');
  }

  async function obterDados() {
    const d = estado();
    const am = S.amostra.inicio || S.amostra.fim ? { inicio: S.amostra.inicio || null, fim: S.amostra.fim || null } : null;
    const chave = JSON.stringify([S.conjunto, d.vars, am, d.periodo, S.resumo && S.resumo.colunas.length]);
    if (d.dados && d.chave === chave) return d.dados;
    d.dados = await Motor.chamar('dados_dashboard', { nome: S.conjunto, variaveis: d.vars, amostra: am, periodo: d.periodo || null });
    d.chave = chave;
    d.foco = null;
    return d.dados;
  }

  function preparar(dados) {
    const d = estado();
    const temp = !!dados.tempo;
    const lag = LAG_HOM[dados.frequencia] || 1;
    const tr = temp ? d.transf : 'nivel';
    const vs = dados.variaveis;
    const val = Object.fromEntries(vs.map((v) => [v, transformar(dados.series[v], tr, lag)]));
    const uni = Object.fromEntries(vs.map((v) => [v, tr === 'nivel' ? dados.unidades[v] : tr === 'indice' ? null : '%']));
    return { temp, tr, vs, val, uni, rot: dados.rotulos, nomes: dados.nomes, brutos: dados.series, unidadesBrutas: dados.unidades };
  }

  // ------------------------------------------------------------- indicadores-chave
  function cartaoKpi(P, v, k) {
    const vals = P.val[v];
    const nome = P.nomes[v] || v;
    if (P.temp) {
      const i = ultimoValido(vals);
      const ok = vals.filter(valido);
      const iMin = vals.indexOf(Math.min(...ok)), iMax = vals.indexOf(Math.max(...ok));
      return `<button type="button" class="kpi" data-var="${esc(v)}" style="--kpi-cor:${COR[k % COR.length]}" aria-pressed="${S.dash.destaque === v}">
        <span class="kpi-nome" title="${esc(nome)}">${esc(nome)}</span>
        <span class="kpi-valor">${esc(comUnidade(vals[i], P.uni[v]))}</span>
        <span class="kpi-periodo">${i >= 0 ? `em ${esc(P.rot[i])}` : ''}</span>
        <span class="kpi-var">${esc(variacaoTexto(P, v, i))}</span>
        <span class="kpi-ext">Mín. ${esc(comUnidade(vals[iMin], P.uni[v]))} (${esc(P.rot[iMin] || '')}) · Máx. ${esc(comUnidade(vals[iMax], P.uni[v]))} (${esc(P.rot[iMax] || '')})</span>
        <span class="kpi-spark">${sparkline(vals.slice(-72), 150, 28)}</span></button>`;
    }
    const ord = vals.filter(valido).sort((a, b) => a - b);
    const media = ord.reduce((s, x) => s + x, 0) / (ord.length || 1);
    return `<button type="button" class="kpi" data-var="${esc(v)}" style="--kpi-cor:${COR[k % COR.length]}" aria-pressed="${S.dash.destaque === v}">
      <span class="kpi-nome" title="${esc(nome)}">${esc(nome)}</span>
      <span class="kpi-valor">${esc(comUnidade(media, P.uni[v]))}</span><span class="kpi-periodo">média de ${fmtInt(ord.length)} unidades</span>
      <span class="kpi-var">Mediana: ${esc(comUnidade(quantil(ord, 0.5), P.uni[v]))}</span>
      <span class="kpi-ext">Mín. ${esc(comUnidade(ord[0], P.uni[v]))} · Máx. ${esc(comUnidade(ord[ord.length - 1], P.uni[v]))}</span></button>`;
  }

  function variacaoTexto(P, v, i) {
    const vals = P.val[v];
    if (i < 1 || !valido(vals[i]) || !valido(vals[i - 1])) return '';
    const u = P.uni[v];
    const d = vals[i] - vals[i - 1];
    if ((u && u.startsWith('%')) || vals[i - 1] <= 0) {
      const pp = u && u.startsWith('%');
      return `${d >= 0 ? '+' : '−'}${fmtNum(Math.abs(d))}${pp ? ' p.p.' : ''} face a ${P.rot[i - 1]}`;
    }
    const pct = 100 * (vals[i] / vals[i - 1] - 1);
    return `${pct >= 0 ? '+' : '−'}${fmtNum(Math.abs(pct), 1)}% face a ${P.rot[i - 1]}`;
  }

  // ------------------------------------------------------------- evolução com cursor partilhado
  function vistaPaineis(P) {
    const d = S.dash;
    if (d.vista === 'juntas') return false;
    if (d.vista === 'paineis') return P.vs.length > 1;
    if (P.vs.length < 2) return false;
    if (P.tr !== 'nivel') return P.vs.length > 4;
    const amp = P.vs.map((v) => { const ok = P.val[v].filter(valido); return Math.max(...ok.map(Math.abs)) || 1; });
    return Math.max(...amp) / Math.min(...amp) > 8 || new Set(P.vs.map((v) => P.uni[v] || '')).size > 1;
  }

  function evolucaoSvg(P, W) {
    const n = P.rot.length;
    const paineis = vistaPaineis(P);
    const destaque = S.dash.destaque;
    const grupos = paineis ? P.vs.map((v) => [v]) : [P.vs];
    const hp = paineis ? 118 : (W < 520 ? 250 : 300), gap = paineis ? 14 : 0;
    const todas = P.vs.map((v) => P.val[v]);
    const tkx = marcas(...limites(todas), 4);
    const ml = Math.max(...grupos.map((g) => margemEsq(marcas(...limites(g.map((v) => P.val[v])), paineis ? 3 : 5))), margemEsq(tkx));
    const m = { l: ml, r: Math.max(18, Math.round(String(P.rot[n - 1] || '').length * G.LARG_DIGITO / 2) + 8), t: paineis ? 20 : 12, b: 28 };
    const px = escala(0, Math.max(1, n - 1), m.l, W - m.r);
    let s = '', y0 = 0;
    const geo = [];
    grupos.forEach((g, k) => {
      const top = y0 + m.t, bot = y0 + hp - (paineis && k < grupos.length - 1 ? 6 : m.b);
      const tk = marcas(...limites(g.map((v) => P.val[v])), paineis ? 3 : 5);
      const py = escala(tk.valores[0], tk.valores[tk.valores.length - 1], bot, top);
      if (paineis) s += `<text x="${m.l}" y="${y0 + 13}" class="g-titulo-painel">${esc(P.nomes[g[0]] || g[0])}${P.uni[g[0]] ? ` (${esc(P.uni[g[0]])})` : ''}</text>`;
      s += grelhaY(tk, py, m.l, W - m.r);
      if (!paineis || k === grupos.length - 1) s += eixoX(P.rot, px, bot + 20, W - m.l - m.r);
      g.forEach((v) => {
        const j = P.vs.indexOf(v);
        const cor = COR[j % COR.length];
        const fraco = destaque && destaque !== v;
        s += `<path d="${caminho(px, py, P.val[v])}" fill="none" style="stroke:${cor}" stroke-width="${destaque === v ? 3.2 : 2.2}" stroke-linejoin="round"${fraco ? ' opacity="0.28"' : ''}/>`;
      });
      geo.push({ g, py, top, bot });
      y0 += hp + gap;
    });
    const H = y0 - gap + (paineis ? 8 : 0);
    s += `<line class="dash-cursor" x1="0" x2="0" y1="${m.t}" y2="${H - m.b + (paineis ? 6 : 0)}" visibility="hidden"/>`;
    s += '<g class="dash-pontos"></g>';
    s += `<rect class="dash-alvo" x="${m.l}" y="0" width="${W - m.l - m.r}" height="${H}" fill="transparent"/>`;
    return { svg: s, H, px, geo, m, n };
  }

  // ------------------------------------------------------------- dispersão
  function dispersaoSvg(P, W) {
    const d = S.dash;
    const xs = P.val[d.x], ys = P.val[d.y];
    const H = W < 520 ? 250 : 280;
    const tkx = marcas(...limites([xs]), W < 520 ? 4 : 5), tky = marcas(...limites([ys]), 5);
    const m = { l: margemEsq(tky), r: 16, t: 14, b: 40 };
    const px = escala(tkx.valores[0], tkx.valores[tkx.valores.length - 1], m.l, W - m.r);
    const py = escala(tky.valores[0], tky.valores[tky.valores.length - 1], H - m.b, m.t);
    let s = grelhaY(tky, py, m.l, W - m.r);
    tkx.valores.forEach((v) => { s += `<text x="${px(v).toFixed(1)}" y="${H - 22}" text-anchor="middle" class="g-eixo">${esc(G.fmtEixo(v, tkx.casas))}</text>`; });
    s += `<text x="${((m.l + W - m.r) / 2).toFixed(1)}" y="${H - 5}" text-anchor="middle" class="g-eixo">${esc(P.nomes[d.x] || d.x)}</text>`;
    const c = pearson(xs, ys);
    if (valido(c.b)) {
      const x0 = tkx.valores[0], x1 = tkx.valores[tkx.valores.length - 1];
      const f = (x) => c.a + c.b * x;
      s += `<clipPath id="dashClip"><rect x="${m.l}" y="${m.t}" width="${W - m.l - m.r}" height="${H - m.t - m.b}"/></clipPath>`;
      s += `<line clip-path="url(#dashClip)" x1="${px(x0).toFixed(1)}" x2="${px(x1).toFixed(1)}" y1="${py(f(x0)).toFixed(1)}" y2="${py(f(x1)).toFixed(1)}" style="stroke:var(--c-contraste)" stroke-width="2"/>`;
    }
    xs.forEach((x, i) => {
      if (!valido(x) || !valido(ys[i])) return;
      s += `<circle data-i="${i}" cx="${px(x).toFixed(1)}" cy="${py(ys[i]).toFixed(1)}" r="3.8" style="fill:var(--c-foco)" fill-opacity="0.6"><title>${esc(`${P.rot[i]}: ${fmtNum(x)}; ${fmtNum(ys[i])}`)}</title></circle>`;
    });
    return { svg: s, H, c };
  }

  // ------------------------------------------------------------- ranking
  // Variação entre o primeiro e o último valor do período: em % para níveis positivos, em pontos percentuais para taxas.
  function variacoes(P, dados) {
    return P.vs.map((v) => {
      const b = dados.series[v];
      const i0 = b.findIndex(valido), i1 = ultimoValido(b);
      if (i0 < 0 || i1 <= i0) return null;
      const u = dados.unidades[v];
      const taxa = !!(u && u.startsWith('%'));
      const pct = !taxa && b.every((x) => !valido(x) || x > 0);
      const dif = b[i1] - b[i0];
      return { v, nome: P.nomes[v] || v, u, i0, i1, a: b[i0], b: b[i1], pct: pct ? 100 * (b[i1] / b[i0] - 1) : null,
        txt: pct ? `${b[i1] >= b[i0] ? '+' : '−'}${fmtNum(Math.abs(100 * (b[i1] / b[i0] - 1)), 1)}%`
          : `${dif >= 0 ? '+' : '−'}${fmtNum(Math.abs(dif))}${taxa ? ' p.p.' : u ? ` ${u}` : ''}` };
    }).filter(Boolean);
  }

  function rankingSpec(P, dados) {
    const d = S.dash;
    if (P.temp) {
      const vs = variacoes(P, dados).filter((x) => x.pct !== null).sort((a, b) => b.pct - a.pct);
      const i0 = P.rot[0], i1 = P.rot[P.rot.length - 1];
      return { spec: vs.length >= 2 ? { tipo: 'ranking', titulo: `Variação entre ${i0} e ${i1} (%)`, categorias: vs.map((x) => x.nome), valores: vs.map((x) => x.pct),
        fonte: dados.fonte } : null };
    }
    const v = d.rankVar;
    const pares = P.rot.map((r, i) => [r, P.val[v][i]]).filter(([, x]) => valido(x)).sort((a, b) => b[1] - a[1]);
    const top = pares.length > 20 ? [...pares.slice(0, 10), ['…', null], ...pares.slice(-10)] : pares;
    return { spec: { tipo: 'ranking', titulo: `${P.nomes[v] || v}${P.uni[v] ? ` (${P.uni[v]})` : ''}: ${pares.length > 20 ? 'as dez maiores e as dez menores' : 'todas as unidades'}`,
      categorias: top.map((p) => p[0]), valores: top.map((p) => p[1]), fonte: dados.fonte } };
  }

  // ------------------------------------------------------------- composição
  async function render() {
    const alvo = document.getElementById('dashboard');
    if (!alvo) return;
    const d = estado();
    if (!d.vars.length) { alvo.innerHTML = '<p class="vazio-res">Escolha pelo menos uma variável para construir o dashboard.</p>'; return; }
    alvo.setAttribute('aria-busy', 'true');
    let dados;
    try {
      dados = await obterDados();
    } catch (e) {
      alvo.innerHTML = `<p class="vazio-res">${esc(e.message)}</p>`;
      alvo.removeAttribute('aria-busy');
      return;
    }
    S.dashFeito = true;
    const P = preparar(dados);
    S.dash.P = P;
    const opV = (sel) => P.vs.map((v) => `<option value="${esc(v)}"${v === sel ? ' selected' : ''}>${esc(P.nomes[v] || v)}</option>`).join('');
    const corr = P.vs.length >= 2 ? { tipo: 'matriz', titulo: 'Correlações de Pearson', variaveis: P.vs, nomes: P.vs.map((v) => P.nomes[v] || v),
      r: P.vs.map((a) => P.vs.map((b) => (a === b ? 1 : pearson(P.val[a], P.val[b]).r))), fonte: dados.fonte } : null;
    const rk = rankingSpec(P, dados);
    const subTr = TRANSF.find(([v]) => v === P.tr)[1];
    alvo.innerHTML = `<div class="dash">
      <div class="dash-kpis">${P.vs.map((v, k) => cartaoKpi(P, v, k)).join('')}</div>
      ${P.temp ? `<section class="dash-cartao dash-evolucao"><header><h3>Evolução</h3><p class="dash-sub">${esc(subTr)}, de ${esc(P.rot[0])} a ${esc(P.rot[P.rot.length - 1])}. Passe o cursor, ou use as setas, para ver os valores de cada período.</p></header>
        <div class="dash-graf" tabindex="0" role="application" aria-label="Evolução das variáveis; use as setas para percorrer os períodos"><div class="dash-svg"></div><div class="dash-dica" hidden></div></div>
        <div class="dash-legenda">${P.vs.map((v, k) => `<button type="button" class="dash-leg" data-var="${esc(v)}" aria-pressed="${S.dash.destaque === v}" style="--kpi-cor:${COR[k % COR.length]}">${esc(P.nomes[v] || v)}</button>`).join('')}</div></section>` : ''}
      <div class="dash-dupla">
        ${corr ? `<section class="dash-cartao"><header><h3>Correlações</h3><p class="dash-sub">${P.temp ? esc(subTr) : 'Entre unidades'}; verde-petróleo para relações positivas e laranja para negativas.</p></header>${figuraHtml(corr, 'dm')}</section>` : ''}
        ${P.vs.length >= 2 ? `<section class="dash-cartao dash-cartao-disp"><header><h3>Dispersão</h3>
          <div class="dash-xy"><label>Eixo horizontal<select data-dash="x">${opV(d.x)}</select></label><label>Eixo vertical<select data-dash="y">${opV(d.y)}</select></label></div></header>
          <div class="dash-disp"></div><p class="dash-nota" id="dashNotaDisp"></p></section>` : ''}
      </div>
      ${P.temp ? cartaoVariacao(P, dados, rk.spec) : rk.spec ? `<section class="dash-cartao"><header><h3>Ranking das unidades</h3>
        ${P.vs.length > 1 ? `<div class="dash-xy"><label>Variável<select data-dash="rank">${opV(d.rankVar)}</select></label></div>` : ''}</header>${figuraHtml(rk.spec, 'dr')}</section>` : ''}
      <p class="dash-fonte">${dados.fonte ? `Fonte: ${esc(dados.fonte)}. ` : ''}Cálculos Data Kapital. <em>We measure it!</em></p></div>`;
    alvo.removeAttribute('aria-busy');
    if (corr) desenhar(alvo.querySelector('[data-graf="dm"]'), corr);
    if (rk.spec) desenhar(alvo.querySelector('[data-graf="dr"]'), rk.spec);
    pintarEvolucao(alvo, P);
    pintarDispersao(alvo, P);
    ligar(alvo, P);
  }

  function cartaoVariacao(P, dados, spec) {
    const vs = variacoes(P, dados);
    if (!vs.length) return '';
    const cel = (x, val, i) => `${esc(comUnidade(val, x.u))}${i !== (i === x.i0 ? 0 : P.rot.length - 1) ? ` <span class="dash-per">(${esc(P.rot[i])})</span>` : ''}`;
    return `<section class="dash-cartao"><header><h3>Variação no período</h3><p class="dash-sub">Do primeiro ao último valor disponível: em percentagem para os níveis e em pontos percentuais (p.p.) para as taxas.</p></header>
      ${spec ? figuraHtml(spec, 'dr') : ''}
      <div class="tabela-rolar"><table class="dash-tab"><thead><tr><th scope="col">Variável</th><th scope="col">${esc(P.rot[0])}</th><th scope="col">${esc(P.rot[P.rot.length - 1])}</th><th scope="col">Variação</th></tr></thead>
      <tbody>${vs.map((x) => `<tr><th scope="row">${esc(x.nome)}</th><td>${cel(x, x.a, x.i0)}</td><td>${cel(x, x.b, x.i1)}</td><td class="${(x.pct ?? x.b - x.a) >= 0 ? 'sobe' : 'desce'}">${esc(x.txt)}</td></tr>`).join('')}</tbody></table></div></section>`;
  }

  function pintarEvolucao(alvo, P) {
    const caixa = alvo.querySelector('.dash-svg');
    if (!caixa) return;
    const pintar = () => {
      const W = Math.max(300, Math.round(caixa.clientWidth || 700));
      const g = evolucaoSvg(P, W);
      caixa.innerHTML = `<svg viewBox="0 0 ${W} ${g.H}" width="${W}" height="${g.H}" aria-hidden="true">${g.svg}</svg>`;
      caixa._geo = { ...g, W };
      if (S.dash.foco !== null) focar(alvo, P, S.dash.foco);
    };
    pintar();
    if (caixa._ro) caixa._ro.disconnect();
    let ult = caixa.clientWidth;
    caixa._ro = new ResizeObserver(() => { if (Math.abs(caixa.clientWidth - ult) > 4) { ult = caixa.clientWidth; pintar(); } });
    caixa._ro.observe(caixa);
  }

  function pintarDispersao(alvo, P) {
    const caixa = alvo.querySelector('.dash-disp');
    if (!caixa) return;
    const W = Math.max(280, Math.round(caixa.clientWidth || 420));
    const g = dispersaoSvg(P, W);
    caixa.innerHTML = `<svg viewBox="0 0 ${W} ${g.H}" width="${W}" height="${g.H}" role="img" aria-label="Dispersão entre ${esc(P.nomes[S.dash.x] || S.dash.x)} e ${esc(P.nomes[S.dash.y] || S.dash.y)}">${g.svg}</svg>`;
    const nota = alvo.querySelector('#dashNotaDisp');
    if (nota) {
      nota.textContent = valido(g.c.r)
        ? `r = ${fmtNum(g.c.r, 3)}; R² = ${fmtNum(g.c.r ** 2, 3)}; ${fmtInt(g.c.n)} observações. A recta é o ajustamento por mínimos quadrados; correlação não implica causalidade.`
        : 'Observações insuficientes para calcular a correlação.';
    }
    if (S.dash.foco !== null) marcarPonto(alvo, S.dash.foco);
  }

  function marcarPonto(alvo, i) {
    alvo.querySelectorAll('.dash-disp circle.foco').forEach((c) => { c.classList.remove('foco'); c.setAttribute('r', '3.8'); });
    const c = i === null ? null : alvo.querySelector(`.dash-disp circle[data-i="${i}"]`);
    if (c) { c.classList.add('foco'); c.setAttribute('r', '7'); c.parentNode.append(c); }
  }

  function focar(alvo, P, i) {
    const caixa = alvo.querySelector('.dash-svg');
    const geo = caixa && caixa._geo;
    if (!geo) return;
    S.dash.foco = i;
    const svg = caixa.querySelector('svg');
    const cur = svg.querySelector('.dash-cursor');
    const pts = svg.querySelector('.dash-pontos');
    const dica = alvo.querySelector('.dash-dica');
    if (i === null) {
      cur.setAttribute('visibility', 'hidden');
      pts.innerHTML = '';
      dica.hidden = true;
      atualizarKpis(alvo, P, null);
      marcarPonto(alvo, null);
      return;
    }
    const x = geo.px(i);
    cur.setAttribute('x1', x.toFixed(1)); cur.setAttribute('x2', x.toFixed(1)); cur.setAttribute('visibility', 'visible');
    let circ = '';
    geo.geo.forEach(({ g, py }) => g.forEach((v) => {
      const y = P.val[v][i];
      if (valido(y)) circ += `<circle cx="${x.toFixed(1)}" cy="${py(y).toFixed(1)}" r="4.5" style="fill:${COR[P.vs.indexOf(v) % COR.length]}" stroke="var(--folha)" stroke-width="1.5"/>`;
    }));
    pts.innerHTML = circ;
    dica.innerHTML = `<strong>${esc(P.rot[i])}</strong>${P.vs.map((v, k) => `<span><i style="background:${COR[k % COR.length]}"></i>${esc(P.nomes[v] || v)}: <b>${esc(comUnidade(P.val[v][i], P.uni[v]))}</b></span>`).join('')}`;
    dica.hidden = false;
    const larguraVisivel = caixa.clientWidth || geo.W;
    const xs = (x / geo.W) * larguraVisivel;
    dica.style.left = `${Math.round(xs > larguraVisivel * 0.6 ? xs - dica.offsetWidth - 14 : xs + 14)}px`;
    atualizarKpis(alvo, P, i);
    marcarPonto(alvo, i);
  }

  function atualizarKpis(alvo, P, i) {
    alvo.querySelectorAll('.kpi').forEach((k) => {
      const v = k.dataset.var;
      const vals = P.val[v];
      if (!vals || !P.temp) return;
      const j = i === null ? ultimoValido(vals) : i;
      k.querySelector('.kpi-valor').textContent = comUnidade(vals[j], P.uni[v]);
      k.querySelector('.kpi-periodo').textContent = j >= 0 ? `em ${P.rot[j]}` : '';
      k.querySelector('.kpi-var').textContent = variacaoTexto(P, v, j);
    });
  }

  function ligar(alvo, P) {
    const graf = alvo.querySelector('.dash-graf');
    if (graf) {
      const indice = (ev) => {
        const caixa = alvo.querySelector('.dash-svg');
        const geo = caixa._geo;
        const r = caixa.getBoundingClientRect();
        const x = ((ev.clientX - r.left) / r.width) * geo.W;
        const t = (x - geo.m.l) / (geo.W - geo.m.l - geo.m.r);
        return Math.max(0, Math.min(geo.n - 1, Math.round(t * (geo.n - 1))));
      };
      graf.addEventListener('pointermove', (ev) => focar(alvo, P, indice(ev)));
      graf.addEventListener('pointerdown', (ev) => focar(alvo, P, indice(ev)));
      graf.addEventListener('pointerleave', (ev) => { if (ev.pointerType === 'mouse') focar(alvo, P, null); });
      graf.addEventListener('keydown', (ev) => {
        const n = P.rot.length;
        let i = S.dash.foco === null ? n - 1 : S.dash.foco;
        if (ev.key === 'ArrowLeft') i = Math.max(0, i - 1);
        else if (ev.key === 'ArrowRight') i = Math.min(n - 1, i + 1);
        else if (ev.key === 'Home') i = 0;
        else if (ev.key === 'End') i = n - 1;
        else if (ev.key === 'Escape') { focar(alvo, P, null); return; } else return;
        ev.preventDefault();
        focar(alvo, P, i);
      });
    }
    alvo.querySelectorAll('.kpi, .dash-leg').forEach((b) => b.addEventListener('click', () => {
      S.dash.destaque = S.dash.destaque === b.dataset.var ? null : b.dataset.var;
      alvo.querySelectorAll('.kpi, .dash-leg').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.var === S.dash.destaque)));
      pintarEvolucao(alvo, P);
    }));
    alvo.querySelectorAll('select[data-dash]').forEach((sel) => sel.addEventListener('change', () => {
      const k = sel.dataset.dash;
      if (k === 'rank') { S.dash.rankVar = sel.value; render(); return; }
      S.dash[k] = sel.value;
      pintarDispersao(alvo, P);
    }));
  }

  // ------------------------------------------------------------- exportação
  async function exportar(botao) {
    const d = estado();
    const P = d.P;
    if (!P) return;
    const dados = d.dados;
    const folhas = [];
    if (P.temp) {
      folhas.push(folhaDoGrafico({ tipo: 'linhas', titulo: `Evolução: ${TRANSF.find(([v]) => v === P.tr)[1].toLowerCase()}`, x: P.rot,
        series: P.vs.map((v) => ({ nome: P.nomes[v] || v, valores: P.val[v] })), separar: vistaPaineis(P), fonte: dados.fonte }, 'Evolução'));
    } else {
      folhas.push(folhaDoGrafico(rankingSpec(P, dados).spec, 'Ranking'));
    }
    if (P.vs.length >= 2) {
      folhas.push(folhaDoGrafico({ tipo: 'matriz', titulo: 'Correlações de Pearson', variaveis: P.vs, nomes: P.vs.map((v) => P.nomes[v] || v),
        r: P.vs.map((a) => P.vs.map((b) => (a === b ? 1 : pearson(P.val[a], P.val[b]).r))), fonte: dados.fonte }, 'Correlações'));
      const c = pearson(P.val[d.x], P.val[d.y]);
      folhas.push(folhaDoGrafico({ tipo: 'dispersao', titulo: `${P.nomes[d.y] || d.y} contra ${P.nomes[d.x] || d.x}`, x_nome: P.nomes[d.x] || d.x, y_nome: P.nomes[d.y] || d.y,
        pontos: P.val[d.x].map((x, i) => [x, P.val[d.y][i]]), rotulos: P.rot, reta: valido(c.b) ? { a: c.a, b: c.b } : null, fonte: dados.fonte }, 'Dispersão'));
    }
    if (P.temp) {
      const rk = rankingSpec(P, dados).spec;
      if (rk) folhas.push(folhaDoGrafico(rk, 'Variação'));
    }
    const resumo = folhaResumo({ titulo: 'Dashboard do Beta', especificacao: `${P.vs.length} variáveis: ${P.vs.map((v) => P.nomes[v] || v).join('; ')}`,
      fonte: dados.fonte, conjunto: S.entrada && S.entrada.titulo, graficos: folhas.filter(Boolean).map((f) => ({ nome: f.nome, titulo: f.linhas[0][0] })), comQuadros: false });
    const blob = livroExcel([resumo, ...folhas.filter(Boolean)], { titulo: 'Dashboard do Beta' });
    await descarregar({ nome: nomeFicheiro(`Beta - Dashboard - ${S.entrada ? S.entrada.titulo : ''}`, 'xlsx'), dados: blob, mime: blob.type, botao });
  }

  return { form, ler, render, exportar };
}
