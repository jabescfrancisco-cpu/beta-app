// Partilha dos resultados: imagens com a marca Data Kapital para as redes sociais, quadros em LaTeX e apresentação em PowerPoint.
import { esc, fmtCel, fmtNum, casasPara } from './formato.js';
import { graficoPng } from './charts.js';

const NOITE = '#0F2624', MENTA = '#3EF0D4', CINZA = '#C5D3D2';

// ------------------------------------------------------------------ imagens
let logos = null;
async function carregarLogos() {
  if (logos) return logos;
  const ler = async (url) => {
    try {
      const b = await (await fetch(url)).blob();
      const img = await createImageBitmap(b);
      return { img, bytes: new Uint8Array(await b.arrayBuffer()), largura: img.width, altura: img.height };
    } catch { return null; }
  };
  logos = { escuro: await ler('assets/dk-logo-escuro.png'), claro: await ler('assets/dk-logo-claro.png') };
  return logos;
}

function quebrar(ctx, texto, largura, maxLinhas) {
  const palavras = String(texto || '').split(/\s+/).filter(Boolean);
  const linhas = [];
  let atual = '';
  for (const p of palavras) {
    const t = atual ? `${atual} ${p}` : p;
    if (ctx.measureText(t).width <= largura || !atual) atual = t;
    else { linhas.push(atual); atual = p; }
  }
  if (atual) linhas.push(atual);
  if (linhas.length > maxLinhas) {
    const fica = linhas.slice(0, maxLinhas);
    let ult = fica[maxLinhas - 1];
    while (ult.length > 1 && ctx.measureText(`${ult}…`).width > largura) ult = ult.slice(0, -1);
    fica[maxLinhas - 1] = `${ult.replace(/[\s,;:]+$/, '')}…`;
    return fica;
  }
  return linhas;
}

// Cartão para partilhar: fundo escuro da DK, título, o gráfico num painel claro, a fonte e a assinatura «We measure it!».
export async function cartaoPng(spec, { formato = 'paisagem', titulo = '', subtitulo = '', fonte = '' } = {}) {
  const [W, H] = formato === 'quadrado' ? [1080, 1080] : [1600, 900];
  await (document.fonts && document.fonts.ready);
  const { escuro } = await carregarLogos();
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = NOITE;
  ctx.fillRect(0, 0, W, H);
  const m = Math.round(W * 0.045);
  const logoH = formato === 'quadrado' ? 60 : 66;
  const logoW = escuro ? Math.round(escuro.largura * logoH / escuro.altura) : 0;
  if (escuro) ctx.drawImage(escuro.img, W - m - logoW, m, logoW, logoH);
  const tTam = formato === 'quadrado' ? 46 : 48;
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 ${tTam}px Calibri, Carlito, sans-serif`;
  let y = m - 4;
  for (const l of quebrar(ctx, titulo, W - 2 * m - logoW - 40, 3)) { ctx.fillText(l, m, y); y += Math.round(tTam * 1.16); }
  if (subtitulo) {
    ctx.fillStyle = CINZA;
    ctx.font = `400 ${formato === 'quadrado' ? 24 : 26}px Calibri, Carlito, sans-serif`;
    for (const l of quebrar(ctx, subtitulo, W - 2 * m - logoW - 40, 2)) { ctx.fillText(l, m, y + 4); y += 32; }
  }
  // Rodapé: a fonte dos dados por inteiro (até três linhas; se for preciso, em letra mais pequena) e a assinatura.
  const assin = 'We measure it!';
  ctx.font = `italic 700 ${formato === 'quadrado' ? 24 : 26}px Calibri, Carlito, sans-serif`;
  const aw = ctx.measureText(assin).width;
  const largF = W - 2 * m - aw - 40;
  let fTam = formato === 'quadrado' ? 19 : 20;
  ctx.font = `400 ${fTam}px Calibri, Carlito, sans-serif`;
  let linhasF = quebrar(ctx, fonte, largF, 99);
  if (linhasF.length > 3) {
    fTam -= 3;
    ctx.font = `400 ${fTam}px Calibri, Carlito, sans-serif`;
    linhasF = quebrar(ctx, fonte, largF, 4);
  }
  const passoF = Math.round(fTam * 1.25);
  const rodapeH = Math.max(1, linhasF.length) * passoF + 22;
  const py0 = Math.max(y + 22, m + logoH + 22);
  const ph = H - py0 - m - rodapeH;
  ctx.fillStyle = '#FFFFFF';
  const r = 10;
  ctx.beginPath();
  ctx.moveTo(m + r, py0);
  ctx.arcTo(W - m, py0, W - m, py0 + ph, r);
  ctx.arcTo(W - m, py0 + ph, m, py0 + ph, r);
  ctx.arcTo(m, py0 + ph, m, py0, r);
  ctx.arcTo(m, py0, W - m, py0, r);
  ctx.closePath();
  ctx.fill();
  const pad = 28;
  const alvoW = W - 2 * m - 2 * pad, alvoH = ph - 2 * pad;
  // O gráfico é desenhado com a proporção do painel (nos tipos de altura fixa) e depois ampliado, para as letras ficarem legíveis num telemóvel.
  const largR = formato === 'quadrado' ? 660 : 960;
  const altR = Math.max(220, Math.min(1100, Math.round(largR * alvoH / alvoW)));
  let g = await graficoPng({ ...spec, _altura: altR }, largR, 2.5);
  if (g && g.altura > alvoH * largR / alvoW * 1.25) {
    // gráficos altos (ordenações, matrizes): mais largura para não ficarem estreitos no painel
    const larg = Math.round(Math.min(1500, g.altura * alvoW / alvoH));
    if (larg > largR) g = (await graficoPng({ ...spec, _altura: altR }, larg, 2.5)) || g;
  }
  if (g) {
    const bmp = await createImageBitmap(new Blob([g.dados], { type: 'image/png' }));
    const k = Math.min(alvoW / g.largura, alvoH / g.altura);
    const w = g.largura * k, h = g.altura * k;
    ctx.drawImage(bmp, m + pad + (alvoW - w) / 2, py0 + pad + (alvoH - h) / 2, w, h);
  }
  ctx.textBaseline = 'alphabetic';
  ctx.save();
  ctx.font = `italic 700 ${formato === 'quadrado' ? 24 : 26}px Calibri, Carlito, sans-serif`;
  ctx.fillStyle = MENTA;
  ctx.fillText(assin, W - m - aw, H - m + 4);
  ctx.restore();
  ctx.fillStyle = CINZA;
  ctx.font = `400 ${fTam}px Calibri, Carlito, sans-serif`;
  linhasF.forEach((l, i) => ctx.fillText(l, m, H - m + 4 - (linhasF.length - 1 - i) * passoF));
  const blob = await new Promise((ok) => c.toBlob(ok, 'image/png'));
  return blob;
}

// ------------------------------------------------------------------ LaTeX
const LATEX_MAPA = {
  '\\': '\\textbackslash{}', '{': '\\{', '}': '\\}', $: '\\$', '&': '\\&', '#': '\\#', '^': '\\^{}', _: '\\_', '%': '\\%', '~': '\\~{}',
  '−': '$-$', '–': '--', '—': '---', '×': '$\\times$', '≥': '$\\geq$', '≤': '$\\leq$', '±': '$\\pm$', '√': '$\\surd$', '…': '\\ldots{}',
  α: '$\\alpha$', β: '$\\beta$', γ: '$\\gamma$', δ: '$\\delta$', ε: '$\\varepsilon$', θ: '$\\theta$', λ: '$\\lambda$', μ: '$\\mu$', ν: '$\\nu$',
  π: '$\\pi$', ρ: '$\\rho$', σ: '$\\sigma$', φ: '$\\phi$', χ: '$\\chi$', ω: '$\\omega$', Δ: '$\\Delta$', Σ: '$\\Sigma$', Λ: '$\\Lambda$',
  '²': '\\textsuperscript{2}', '³': '\\textsuperscript{3}', '⁺': '\\textsuperscript{+}', '⁻': '\\textsuperscript{$-$}', '′': '$^\\prime$',
  '₀': '\\textsubscript{0}', '₁': '\\textsubscript{1}', '₂': '\\textsubscript{2}', '₃': '\\textsubscript{3}', '₄': '\\textsubscript{4}',
  '₅': '\\textsubscript{5}', '₆': '\\textsubscript{6}', '₇': '\\textsubscript{7}', '₈': '\\textsubscript{8}', '₉': '\\textsubscript{9}',
  'ₜ': '\\textsubscript{t}', 'ᵢ': '\\textsubscript{i}', 'ᵤ': '\\textsubscript{u}', 'ₑ': '\\textsubscript{e}', 'ⱼ': '\\textsubscript{j}',
  'ₖ': '\\textsubscript{k}', 'ₚ': '\\textsubscript{p}', 'ₕ': '\\textsubscript{h}', '₋': '\\textsubscript{$-$}', '₊': '\\textsubscript{+}',
  '«': '\\guillemotleft{}', '»': '\\guillemotright{}', '\u00a0': '\\,', '\u202f': '\\,', '<': '$<$', '>': '$>$',
};
export const latexEsc = (t) => [...String(t ?? '')].map((ch) => LATEX_MAPA[ch] ?? ch).join('');

function casasDasColunas(q) {
  const f = q.formatos || [];
  return q.colunas.map((_, j) => {
    if (f[j] !== 'num') return null;
    const abs = q.linhas.filter((_, i) => !(q.formatos_linhas && q.formatos_linhas[i])).map((l) => l[j])
      .filter((v) => typeof v === 'number' && Number.isFinite(v) && v !== 0).map(Math.abs);
    if (abs.length < 2) return null;
    const mx = Math.max(...abs), mn = Math.min(...abs);
    if (mx >= 100000 || mn < 0.001 || mx / mn > 10) return null;
    return casasPara(mn);
  });
}

export const LINHAS_LONGTABLE = 35;

export function quadroLatex(q, n, fonte, prefixo = 'beta') {
  const f = q.formatos || q.colunas.map(() => 'txt');
  const casas = casasDasColunas(q);
  const cel = (v, i, j) => {
    const fl = q.formatos_linhas && q.formatos_linhas[i];
    const fmt = fl && j > 0 && f[j] === 'num' ? fl : f[j];
    if (v === null || v === undefined || v === '') return '';
    if (typeof v !== 'number') return String(v);
    return fmt === 'num' && casas[j] !== null && casas[j] !== undefined ? fmtNum(v, casas[j]) : fmtCel(v, fmt);
  };
  const corpo = q.linhas.map((l, i) => l.map((v, j) => cel(v, i, j)));
  // Largura: estima-se a de cada coluna (em pontos, para um texto com cerca de 15 cm) e ajusta-se o quadro para caber:
  // cabeçalhos compridos das colunas numéricas em duas linhas, colunas de texto compridas em parágrafo e, se ainda
  // for preciso, letra mais pequena.
  const CAR = { normal: 5.4, small: 4.9, footnotesize: 4.4 }, SEP = 12, LARG = 415, MIN_P = 72;
  const valMax = q.colunas.map((_, j) => Math.max(0, ...corpo.map((l) => String(l[j] ?? '').length)));
  const partir = (t) => {
    const i = [...t.matchAll(/ /g)].map((m) => m.index).sort((x, y) => Math.abs(x - t.length / 2) - Math.abs(y - t.length / 2))[0];
    return i === undefined ? [t] : [t.slice(0, i), t.slice(i + 1)];
  };
  const cab = q.colunas.map((c, j) => {
    const t = String(c);
    return j > 0 && f[j] !== 'txt' && t.length > valMax[j] + 3 && t.includes(' ') ? partir(t) : [t];
  });
  const compr = q.colunas.map((_, j) => Math.max(valMax[j], ...cab[j].map((x) => x.length)));
  const candidatas = compr.map((c, j) => ((f[j] === 'txt' || j === 0) && c > 16 ? j : -1)).filter((j) => j >= 0);
  // a palavra mais comprida de cada coluna (nomes de variáveis não se partem) dá a largura mínima do parágrafo
  const palavra = q.colunas.map((c, j) => Math.max(...[String(c), ...corpo.map((l) => String(l[j] ?? ''))].flatMap((x) => x.split(/\s+/)).map((x) => x.length)));
  let tam = 'normal', larguraP = {};
  for (const t of ['normal', 'small', 'footnotesize']) {
    tam = t;
    larguraP = {};
    const w = compr.map((c) => c * CAR[t] + SEP);
    if (w.reduce((x, y) => x + y, 0) <= LARG) break;
    const fixo = w.reduce((x, y, j) => x + (candidatas.includes(j) ? 0 : y), 0);
    const livre = LARG - fixo - SEP * candidatas.length;
    // primeiro o mínimo de cada coluna (a palavra mais comprida); o resto do espaço livre vai para quem precisa de mais
    const minimo = Object.fromEntries(candidatas.map((j) => [j, Math.max(MIN_P, palavra[j] * CAR[t] + 6)]));
    const falta = Object.fromEntries(candidatas.map((j) => [j, Math.max(0, compr[j] * CAR[t] - minimo[j])]));
    const somaMin = candidatas.reduce((x, j) => x + minimo[j], 0);
    const somaFalta = candidatas.reduce((x, j) => x + falta[j], 0);
    const resto = Math.max(0, livre - somaMin);
    candidatas.forEach((j) => { larguraP[j] = minimo[j] + (somaFalta ? Math.min(falta[j], resto * falta[j] / somaFalta) : 0); });
    if (candidatas.length && somaMin <= livre) break;
  }
  const longas = q.colunas.map((_, j) => larguraP[j] !== undefined);
  const espec = f.map((x, j) => (longas[j] ? `p{${(larguraP[j] / LARG).toFixed(2)}\\linewidth}` : j === 0 || x === 'txt' ? 'l' : 'r'));
  const alinh = espec.map((e) => e[0]);
  const celCab = (j) => {
    const t = cab[j].map(latexEsc);
    if (j === 0 || longas[j]) return t.join(' ');
    return `\\multicolumn{1}{${alinh[j]}}{${t.length > 1 ? `\\shortstack[${alinh[j]}]{${t.join(' \\\\ ')}}` : t[0]}}`;
  };
  const pequeno = tam !== 'normal';
  const cabecalho = `${q.colunas.map((_, j) => celCab(j)).join(' & ')} \\tabularnewline`;
  // Nas colunas em parágrafo, texto alinhado à esquerda sem pacotes extra: \\raggedright em cada célula e as linhas
  // terminadas com \\tabularnewline (o \\raggedright muda o significado de \\\\).
  const fimLinha = longas.some(Boolean) ? ' \\tabularnewline' : ' \\\\';
  const linhasCorpo = corpo.map((l) => `    ${l.map((v, j) => (longas[j] && v !== '' ? `\\raggedright ${latexEsc(v)}` : latexEsc(v))).join(' & ')}${fimLinha}`);
  const titulo = latexEsc(q.titulo || `Quadro ${n}`);
  const nota = [q.notas, fonte ? `Fonte: ${fonte.replace(/\.$/, '')}. Cálculos Data Kapital.` : 'Cálculos Data Kapital.'].filter(Boolean).join(' ');
  const notaTex = `{\\footnotesize \\textit{Nota.} ${latexEsc(nota)}}`;
  if (q.linhas.length > LINHAS_LONGTABLE) {
    // Quadros compridos (por exemplo, todos os períodos de uma série): longtable, que continua nas páginas seguintes.
    return [
      ...(pequeno ? [`{\\${tam}`] : []),
      `\\begin{longtable}{${espec.join('')}}`, `  \\caption{${titulo}}\\label{tab:${prefixo}-${n}} \\\\`,
      '  \\toprule', `  ${cabecalho}`, '  \\midrule', '  \\endfirsthead',
      `  \\multicolumn{${q.colunas.length}}{l}{\\footnotesize\\textit{${titulo} (continuação)}} \\tabularnewline`,
      '  \\toprule', `  ${cabecalho}`, '  \\midrule', '  \\endhead',
      '  \\bottomrule', '  \\endlastfoot',
      ...linhasCorpo, '\\end{longtable}',
      ...(pequeno ? ['}'] : []),
      `\\par\\noindent${notaTex}\\par\\bigskip`,
    ].join('\n');
  }
  return [
    '\\begin{table}[htbp]', '  \\centering', `  \\caption{${titulo}}`, `  \\label{tab:${prefixo}-${n}}`,
    ...(pequeno ? [`  \\${tam}`] : []),
    `  \\begin{tabular}{${espec.join('')}}`, '    \\toprule', `    ${cabecalho}`, '    \\midrule',
    ...linhasCorpo,
    '    \\bottomrule', '  \\end{tabular}',
    '  \\par\\smallskip', `  \\parbox{\\linewidth}${notaTex}`, '\\end{table}',
  ].join('\n');
}

export function quadrosDoResultado(r) {
  const det = (r.detalhe || []).filter((x) => x && x.tipo === 'quadro' && x.quadro).map((x) => ({ titulo: x.titulo, ...x.quadro }));
  return [...(r.quadros || []), ...det].filter((q) => q && q.colunas && q.linhas && q.linhas.length);
}

export function resultadoLatex(r, { fonte = '', conjunto = '', data = '' } = {}) {
  const qs = quadrosDoResultado(r);
  const longos = qs.some((q) => q.linhas.length > LINHAS_LONGTABLE);
  const cab = [`% ${r.titulo}`, `% Quadros gerados pelo Beta, da Data Kapital${conjunto ? `, com o conjunto «${conjunto}»` : ''}${data ? `, em ${data}` : ''}.`,
    `% Requer \\usepackage{booktabs}${longos ? ' e \\usepackage{longtable}' : ''} no preâmbulo; com pdfLaTeX, use também \\usepackage[T1]{fontenc} e \\usepackage[utf8]{inputenc}.`,
    '% Os números seguem a vírgula decimal, como no Beta.', ''];
  // Rótulos únicos por análise (tipo e uma impressão curta do título), para juntar quadros de várias análises no mesmo documento.
  let h = 0;
  for (const ch of `${r.titulo}|${JSON.stringify(r.especificacao || {})}`) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  const prefixo = `beta-${String(r.tipo || 'analise').replace(/[^a-z0-9]/gi, '')}-${h.toString(36).slice(0, 4)}`;
  return `${cab.join('\n')}${qs.map((q, i) => quadroLatex(q, i + 1, fonte, prefixo)).join('\n\n')}\n`;
}

// ------------------------------------------------------------------ PowerPoint
function resumirTexto(t, max = 720) {
  const txt = String(t || '').replace(/\s+/g, ' ').trim();
  if (txt.length <= max) return txt;
  const corte = txt.slice(0, max);
  const fim = Math.max(corte.lastIndexOf('. '), corte.lastIndexOf('; '));
  return fim > max * 0.5 ? corte.slice(0, fim + 1) : `${corte.replace(/\s+\S*$/, '')}…`;
}

const texto = (x, y, w, h, paragrafos, extra = {}) => ({ tipo: 'texto', x, y, w, h, paragrafos, ...extra });
const par = (t, run, extra = {}) => ({ runs: [{ texto: t, ...run }], ...extra });

// analises: [{ resultado, espec }]. Uma capa, um diapositivo por análise (indicadores, leitura e o gráfico principal)
// e uma nota final. O ficheiro é escrito por pptx.js, directamente em OOXML.
export async function apresentacaoPptx({ analises, titulo, subtitulo = '', autor = '', fonte = '', data = '' }) {
  const { escreverPptx, LARGURA_SLIDE: W, ALTURA_SLIDE: H } = await import('./pptx.js');
  const { escuro, claro } = await carregarLogos();
  const logoEsc = escuro && { dados: escuro.bytes };
  const logoClaro = claro && { dados: claro.bytes };
  const slides = [];
  // Faixa inferior de todos os diapositivos de conteúdo: logótipo, número e assinatura.
  const faixa = (n) => [
    { tipo: 'rect', x: 0, y: 7.05, w: W, h: 0.45, fundo: '0F2624' },
    ...(logoEsc ? [{ tipo: 'imagem', imagem: logoEsc, x: 0.45, y: 7.1, h: 0.34, w: 0.34 * escuro.largura / escuro.altura, descricao: 'Data Kapital' }] : []),
    texto(W / 2 - 0.4, 7.1, 0.8, 0.35, [par(String(n), { tam: 10, cor: 'C5D3D2' }, { alinh: 'ctr' })], { ancora: 'ctr' }),
    texto(W - 3.2, 7.1, 2.8, 0.35, [par('We measure it!', { tam: 12, negrito: true, italico: true, cor: '3EF0D4' }, { alinh: 'r' })], { ancora: 'ctr' }),
  ];
  // Capa
  const tamCapa = titulo.length > 110 ? 24 : titulo.length > 70 ? 30 : 40;
  slides.push({ fundo: '0F2624', formas: [
    ...(logoEsc ? [{ tipo: 'imagem', imagem: logoEsc, x: 0.7, y: 0.6, h: 0.62, w: 0.62 * escuro.largura / escuro.altura, descricao: 'Data Kapital' }] : []),
    texto(0.7, 2.0, 6, 0.5, [par('Beta', { tam: 20, negrito: true, cor: '3EF0D4' })]),
    texto(0.7, 2.5, 11.6, 1.9, [par(titulo, { tam: tamCapa, negrito: true, cor: 'FFFFFF' })]),
    ...(subtitulo ? [texto(0.7, 4.5, 11.6, 1.2, [par(resumirTexto(subtitulo, 260), { tam: 20, cor: 'C5D3D2' })])] : []),
    texto(0.7, 6.3, 8, 0.4, [par([autor, data].filter(Boolean).join(' · '), { tam: 14, cor: '8FA9A7' })]),
    texto(W - 4.2, 6.3, 3.5, 0.4, [par('We measure it!', { tam: 16, negrito: true, italico: true, cor: '3EF0D4' }, { alinh: 'r' })]),
  ] });
  for (const { resultado: r, espec } of analises) {
    const formas = [];
    // Título: letra mais pequena nos títulos compridos; com duas linhas, o resto do diapositivo desce.
    const tl = String(r.titulo || '').length;
    const tTam = tl > 80 ? 20 : tl > 62 ? 22 : 26;
    const duas = tl * tTam * 0.44 / 72 > 12.1;
    const dy = duas ? 0.34 : 0;
    formas.push(texto(0.5, 0.3, 12.3, 0.75 + dy, [par(r.titulo, { tam: tTam, negrito: true, cor: '10201F' })]));
    if (espec) formas.push(texto(0.5, 1.02 + dy, 12.3, 0.4, [par(espec.replace(/ · /g, '; '), { tam: 11, cor: '5F6E6C' })]));
    const metricas = (r.metricas || []).slice(0, 4);
    const y0 = 1.55 + dy;
    metricas.forEach((mt, i) => {
      const x = 0.5 + i * 1.5;
      const valor = String(fmtCel(mt.valor, mt.fmt));
      formas.push({ tipo: 'rect', x, y: y0, w: 1.38, h: 0.95, fundo: 'E8EFEE' });
      formas.push(texto(x + 0.1, y0 + 0.06, 1.2, 0.46, [par(valor, { tam: valor.length > 10 ? 12 : valor.length > 7 ? 15 : 18, negrito: true, cor: '006666' })], { ancora: 'ctr' }));
      formas.push(texto(x + 0.1, y0 + 0.53, 1.2, 0.38, [par(mt.nome, { tam: 9, cor: '41504E' })]));
    });
    const L = r.leitura || {};
    const p1 = ((L.seccoes || []).find((x) => !/^Como ler$/.test(x.titulo)) || {}).paragrafos || [];
    // A síntese que remete para a secção de qualidade da aplicação dá lugar aos pontos de atenção, pelo título.
    const minuscula = (t) => (/^[A-ZÀ-Ý][a-zà-ÿ]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t);
    const atencao = (L.qualidade || []).map((q) => q.titulo).filter(Boolean).map((t) => minuscula(String(t).replace(/\.$/, '')));
    const sintese = L.sintese && !/abaixo/.test(L.sintese) ? L.sintese : '';
    const blocos = [sintese, resumirTexto(p1.join(' '), metricas.length ? 600 : 780),
      atencao.length ? `${atencao.length === 1 ? 'Ponto de atenção' : 'Pontos de atenção'}: ${atencao.join('; ')}.` : ''].filter(Boolean);
    const ty = metricas.length ? y0 + 1.15 : y0;
    formas.push(texto(0.5, ty, 5.9, 6.5 - ty, blocos.map((t) => par(t, { tam: 13, cor: '10201F' }, { depois: 8 }))));
    const g0 = (r.graficos || [])[0];
    const altMax = 6.5 - (y0 + 0.5);
    const png = g0 ? await graficoPng({ ...g0, _altura: Math.round(640 * altMax / 6.3) }, 640, 2.5) : null;
    if (png) {
      const larg = 6.3;
      const alt = Math.min(altMax, larg * png.altura / png.largura);
      const lw = alt * png.largura / png.altura;
      formas.push(texto(6.75, y0, 6.1, 0.45, [par(g0.titulo || '', { tam: 12, negrito: true, cor: '10201F' })]));
      formas.push({ tipo: 'imagem', imagem: { dados: png.dados }, x: 6.75 + (larg - lw) / 2, y: y0 + 0.5, w: lw, h: alt, descricao: g0.titulo || 'Gráfico' });
    }
    const fonteG = (g0 && g0.fonte) || fonte;
    formas.push(texto(0.5, 6.62, 12.3, 0.35, [par(`Fonte: ${fonteG ? `${String(fonteG).replace(/\.$/, '')}. ` : ''}Cálculos Data Kapital.`, { tam: 9, cor: '5F6E6C' })]));
    formas.push(...faixa(slides.length + 1));
    slides.push({ fundo: 'FFFFFF', formas });
  }
  // Nota final
  slides.push({ fundo: 'FFFFFF', formas: [
    texto(0.5, 0.4, 12, 0.7, [par('Notas', { tam: 26, negrito: true, cor: '10201F' })]),
    texto(0.5, 1.3, 12.2, 3.5, [
      par(`Dados: ${fonte ? String(fonte).replace(/\.$/, '') : 'conjunto fornecido pelo autor'}.`, { tam: 15, cor: '10201F' }, { depois: 10 }),
      par('Os números e as leituras foram calculados pelo Beta, a aplicação de análise de dados da Data Kapital. A versão completa de cada análise, com os quadros, os diagnósticos e as referências, está no relatório do Beta.', { tam: 15, cor: '10201F' }, { depois: 10 }),
    ]),
    ...(logoClaro ? [{ tipo: 'imagem', imagem: logoClaro, x: 0.5, y: 5.6, h: 0.55, w: 0.55 * claro.largura / claro.altura, descricao: 'Data Kapital' }] : []),
    ...faixa(slides.length + 1),
  ] });
  return escreverPptx({ titulo, autor: autor || 'Beta, Data Kapital', slides });
}

export const escHtml = esc;
