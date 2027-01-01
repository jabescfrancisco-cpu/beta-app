// Perguntas de cálculo dos percursos por método. Cada gerador escolhe números novos com o aleatório que recebe,
// calcula a resposta certa e três erradas que resultam de enganos comuns, e explica a conta passo a passo.
// A resposta certa vem sempre em primeiro lugar; o jogo baralha as opções.
import { fmtNum, fmtInt } from './formato.js';

// ------------------------------------------------------------------ distribuições (para os valores críticos)
function lnGama(z) {
  const g = [676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - lnGama(1 - z);
  z -= 1;
  let x = 0.99999999999980993;
  for (let i = 0; i < 8; i += 1) x += g[i] / (z + i + 1);
  const t = z + 7.5;
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
}
// Gama incompleta regularizada inferior, P(a, x).
function gamaP(a, x) {
  if (x <= 0) return 0;
  if (x < a + 1) {
    let soma = 1 / a, termo = soma;
    for (let n = 1; n < 500; n += 1) { termo *= x / (a + n); soma += termo; if (Math.abs(termo) < Math.abs(soma) * 1e-14) break; }
    return soma * Math.exp(-x + a * Math.log(x) - lnGama(a));
  }
  let b = x + 1 - a, c = 1e300, d = 1 / b, h = d;
  for (let i = 1; i < 500; i += 1) {
    const an = -i * (i - a);
    b += 2;
    d = an * d + b; if (Math.abs(d) < 1e-300) d = 1e-300;
    c = b + an / c; if (Math.abs(c) < 1e-300) c = 1e-300;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < 1e-14) break;
  }
  return 1 - Math.exp(-x + a * Math.log(x) - lnGama(a)) * h;
}
// Beta incompleta regularizada, I_x(a, b).
function betaI(x, a, b) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const ln = lnGama(a + b) - lnGama(a) - lnGama(b) + a * Math.log(x) + b * Math.log(1 - x);
  const fc = (xx, aa, bb) => {
    let c = 1, d = 1 - (aa + bb) * xx / (aa + 1);
    if (Math.abs(d) < 1e-300) d = 1e-300;
    d = 1 / d;
    let h = d;
    for (let m = 1; m < 500; m += 1) {
      const m2 = 2 * m;
      let an = m * (bb - m) * xx / ((aa + m2 - 1) * (aa + m2));
      d = 1 + an * d; if (Math.abs(d) < 1e-300) d = 1e-300;
      c = 1 + an / c; if (Math.abs(c) < 1e-300) c = 1e-300;
      d = 1 / d; h *= d * c;
      an = -(aa + m) * (aa + bb + m) * xx / ((aa + m2) * (aa + m2 + 1));
      d = 1 + an * d; if (Math.abs(d) < 1e-300) d = 1e-300;
      c = 1 + an / c; if (Math.abs(c) < 1e-300) c = 1e-300;
      d = 1 / d;
      const del = d * c;
      h *= del;
      if (Math.abs(del - 1) < 1e-14) break;
    }
    return h;
  };
  return x < (a + 1) / (a + b + 2) ? Math.exp(ln) * fc(x, a, b) / a : 1 - Math.exp(ln) * fc(1 - x, b, a) / b;
}
const inverter = (fdist, p, lo, hi) => {
  for (let i = 0; i < 200; i += 1) { const m = (lo + hi) / 2; if (fdist(m) < p) lo = m; else hi = m; }
  return (lo + hi) / 2;
};
export const dist = {
  normal: (z) => 0.5 * (1 + Math.sign(z) * gamaP(0.5, (z * z) / 2)),
  normalInv: (p) => inverter(dist.normal, p, -10, 10),
  t: (t, v) => { const x = v / (v + t * t); const cauda = 0.5 * betaI(x, v / 2, 0.5); return t >= 0 ? 1 - cauda : cauda; },
  tInv: (p, v) => inverter((t) => dist.t(t, v), p, -100, 100),
  qui2: (x, k) => gamaP(k / 2, x / 2),
  qui2Inv: (p, k) => inverter((x) => dist.qui2(x, k), p, 0, 1000),
  f: (x, d1, d2) => (x <= 0 ? 0 : betaI((d1 * x) / (d1 * x + d2), d1 / 2, d2 / 2)),
  fInv: (p, d1, d2) => inverter((x) => dist.f(x, d1, d2), p, 0, 1000),
};
const tCrit = (gl, alfa = 0.05) => dist.tInv(1 - alfa / 2, gl);
const qCrit = (gl, alfa = 0.05) => dist.qui2Inv(1 - alfa, gl);
const fCrit = (d1, d2, alfa = 0.05) => dist.fInv(1 - alfa, d1, d2);

// ------------------------------------------------------------------ utilidades
const N = (v, c = 2) => fmtNum(v, c);
const P = (v, c = 1) => `${fmtNum(v, c)}%`;
const I = (v) => fmtInt(v);
const ra = (rnd, a, b, c = 2) => Number((a + rnd() * (b - a)).toFixed(c));
const ri = (rnd, a, b) => a + Math.floor(rnd() * (b - a + 1));
const um = (rnd, l) => l[Math.floor(rnd() * l.length)];
const soma = (l) => l.reduce((a, b) => a + b, 0);
const media = (l) => soma(l) / l.length;
const lista = (l, f = I) => (l.length < 2 ? l.map(f).join('') : `${l.slice(0, -1).map(f).join('; ')} e ${f(l[l.length - 1])}`);
const sinal = (v, c = 2) => (v < 0 ? `− ${N(-v, c)}` : `+ ${N(v, c)}`);

// Quatro opções numéricas distintas depois de formatadas: a certa, os enganos dados e, se faltar, variações da certa.
export function numericas(certo, erradas, f) {
  const out = [f(certo)];
  const pos = (v) => Number.isFinite(v) && !Object.is(v, -0);
  const nulo = (t) => /^−?0(,0+)?(%| p\.p\.)?$/.test(t) && !/^−?0(,0+)?(%| p\.p\.)?$/.test(out[0]);
  for (const v of erradas) { if (!pos(v)) continue; const t = f(v); if (!out.includes(t) && !nulo(t)) out.push(t); if (out.length === 4) return out; }
  for (const k of [1.25, 0.8, 1.5, 0.6, 1.1, 0.9, 2, 0.5, 1.35, 0.7]) {
    const t = f(certo === 0 ? k : certo * k);
    if (!out.includes(t)) out.push(t);
    if (out.length === 4) return out;
  }
  let d = 1;
  while (out.length < 4 && d < 50) { const t = f(certo + d * (Math.abs(certo) || 1) * 0.07); if (!out.includes(t)) out.push(t); d += 1; }
  return out;
}
const unicas = (o) => new Set(o).size === o.length && o.length === 4;

// ------------------------------------------------------------------ estatística descritiva
const DESCRITIVA = [
  { id: 'd-media', nivel: 2, gerar(rnd) {
    const xs = Array.from({ length: 7 }, () => ri(rnd, 2, 40));
    const m = media(xs), ord = [...xs].sort((a, b) => a - b), med = ord[3];
    return { p: `Qual é a média dos valores ${lista(xs)}?`,
      o: numericas(m, [med, soma(xs) / 6, (ord[0] + ord[6]) / 2], (v) => N(v, 2)),
      e: `A média é a soma dos valores a dividir pelo seu número: ${I(soma(xs))} / 7 = ${N(m, 2)}. A mediana, o valor do meio dos dados ordenados, é ${I(med)}; o ponto médio entre o mínimo e o máximo é ${N((ord[0] + ord[6]) / 2, 1)}.` };
  } },
  { id: 'd-z', nivel: 2, gerar(rnd) {
    const m = ri(rnd, 20, 80), s = ri(rnd, 4, 15), x = m + um(rnd, [-1, 1]) * ra(rnd, 0.6, 2.6, 1) * s;
    const xr = Number(x.toFixed(1)), z = (xr - m) / s;
    return { p: `Numa variável com média ${I(m)} e desvio-padrão ${I(s)}, qual é o valor padronizado (z) da observação ${N(xr, 1)}?`,
      o: numericas(z, [xr - m, (xr - m) / (s * s), -z], (v) => N(v, 2)),
      e: `O valor padronizado mede a distância à média em desvios-padrão: z = (${N(xr, 1)} − ${I(m)}) / ${I(s)} = ${N(z, 2)}. Um z de ${N(Math.abs(z), 2)} indica uma observação ${Math.abs(z) > 2 ? 'invulgarmente afastada' : 'dentro do habitual'} da média.` };
  } },
  { id: 'd-desvio', nivel: 3, gerar(rnd) {
    const xs = Array.from({ length: 5 }, () => ri(rnd, 2, 24));
    if (new Set(xs).size < 3) xs[0] += 7;
    const m = media(xs), ss = soma(xs.map((x) => (x - m) ** 2)), s = Math.sqrt(ss / 4), sp = Math.sqrt(ss / 5);
    return { p: `Qual é o desvio-padrão amostral dos valores ${lista(xs)}?`,
      o: numericas(s, [sp, ss / 4, ss / 5], (v) => N(v, 2)),
      e: `A média é ${N(m, 2)} e a soma dos quadrados dos desvios à média é ${N(ss, 2)}. A variância amostral divide por n − 1 = 4: ${N(ss / 4, 2)}; o desvio-padrão é a raiz quadrada, ${N(s, 2)}. Dividir por n daria o desvio-padrão da população, ${N(sp, 2)}.` };
  } },
  { id: 'd-cv', nivel: 3, gerar(rnd) {
    const m = ri(rnd, 8, 60), s = Number((m * ra(rnd, 0.12, 0.9, 2)).toFixed(1)), cv = (s / m) * 100;
    return { p: `Uma série tem média ${I(m)} e desvio-padrão ${N(s, 1)}. Qual é o coeficiente de variação?`,
      o: numericas(cv, [(m / s) * 100, (s / (m + s)) * 100, (s / m) ** 2 * 100], (v) => P(v, 1)),
      e: `O coeficiente de variação é o desvio-padrão a dividir pela média: ${N(s, 1)} / ${I(m)} = ${N(s / m, 3)}, ou seja, ${P(cv, 1)}. Por não ter unidades, permite comparar a dispersão de séries com escalas diferentes.` };
  } },
  { id: 'd-tukey', nivel: 3, gerar(rnd) {
    const q1 = ri(rnd, 10, 60), iiq = ri(rnd, 4, 30), q3 = q1 + iiq, med = q1 + Math.round(iiq * ra(rnd, 0.35, 0.65, 2));
    return { p: `Numa amostra, o primeiro quartil é ${I(q1)}, a mediana ${I(med)} e o terceiro quartil ${I(q3)}. Pela regra de Tukey, acima de que valor uma observação é atípica?`,
      o: numericas(q3 + 1.5 * iiq, [q3 + iiq, q3 + 3 * iiq, med + 1.5 * iiq], (v) => N(v, 1)),
      e: `A amplitude interquartil é ${I(q3)} − ${I(q1)} = ${I(iiq)}. A barreira superior fica 1,5 vezes essa amplitude acima do terceiro quartil: ${I(q3)} + 1,5 × ${I(iiq)} = ${N(q3 + 1.5 * iiq, 1)}. Com 3 vezes a amplitude obtêm-se os valores extremos.` };
  } },
  { id: 'd-cagr', nivel: 3, gerar(rnd) {
    const n = ri(rnd, 3, 8), v0 = ri(rnd, 200, 900), g = ra(rnd, 0.02, 0.14, 3), v1 = Math.round(v0 * (1 + g) ** n);
    const tx = ((v1 / v0) ** (1 / n) - 1) * 100;
    return { p: `Uma variável passou de ${I(v0)} para ${I(v1)} em ${n} anos. Qual foi a taxa média de crescimento anual?`,
      o: numericas(tx, [((v1 / v0 - 1) / n) * 100, (v1 / v0 - 1) * 100, ((v1 - v0) / v1 / n) * 100], (v) => P(v, 2)),
      e: `A taxa média anual é a taxa constante que leva de ${I(v0)} a ${I(v1)}: (${I(v1)} / ${I(v0)})^(1/${n}) − 1 = ${P(tx, 2)}. Dividir o crescimento total (${P((v1 / v0 - 1) * 100, 1)}) por ${n} ignora o efeito composto e dá ${P(((v1 / v0 - 1) / n) * 100, 2)}.` };
  } },
  { id: 'd-correlacao', nivel: 4, gerar(rnd) {
    const alvo = um(rnd, [-1, 1]) * ra(rnd, 0.3, 0.92, 2), sx = ra(rnd, 1.5, 9, 1), sy = ra(rnd, 2, 14, 1);
    const cov = Number((alvo * sx * sy).toFixed(2)), r = cov / (sx * sy);
    return { p: `A covariância entre X e Y é ${N(cov, 2)}; os desvios-padrão são ${N(sx, 1)} para X e ${N(sy, 1)} para Y. Qual é o coeficiente de correlação de Pearson?`,
      o: numericas(r, [r * Math.abs(r), cov / (sx + sy), cov / (sx * sx * sy)], (v) => N(v, 2)),
      e: `A correlação é a covariância a dividir pelo produto dos desvios-padrão: ${N(cov, 2)} / (${N(sx, 1)} × ${N(sy, 1)}) = ${N(r, 2)}. Ao contrário da covariância, não depende das unidades e fica sempre entre −1 e 1.` };
  } },
];

// ------------------------------------------------------------------ estatística inferencial
const INFERENCIA = [
  { id: 'i-ep', nivel: 2, gerar(rnd) {
    const n = um(rnd, [16, 25, 36, 49, 64, 81, 100, 144]), s = ra(rnd, 2, 30, 1), ep = s / Math.sqrt(n);
    return { p: `Numa amostra de ${I(n)} observações, o desvio-padrão é ${N(s, 1)}. Qual é o erro-padrão da média?`,
      o: numericas(ep, [s / n, (s * s) / n, s / Math.sqrt(n / 2)], (v) => N(v, 2)),
      e: `O erro-padrão da média é s / √n = ${N(s, 1)} / ${I(Math.sqrt(n))} = ${N(ep, 2)}. Mede a incerteza da média amostral, que diminui com a raiz do tamanho da amostra.` };
  } },
  { id: 'i-ic', nivel: 3, gerar(rnd) {
    const n = ri(rnd, 12, 40), m = ra(rnd, 5, 60, 1), s = ra(rnd, 1.5, 12, 1), tc = tCrit(n - 1), ep = s / Math.sqrt(n);
    const iv = (k, e) => `de ${N(m - k * e, 2)} a ${N(m + k * e, 2)}`;
    const o = [iv(tc, ep), iv(tc, s), iv(tc, s / n), iv(1, ep)];
    return { p: `Numa amostra de ${n} observações, a média é ${N(m, 1)} e o desvio-padrão ${N(s, 1)}. Com t(${n - 1}) = ${N(tc, 3)}, qual é o intervalo de confiança a 95% para a média?`,
      o: unicas(o) ? o : numericas(m + tc * ep, [m + tc * s, m + ep], (v) => N(v, 2)),
      e: `O erro-padrão é ${N(s, 1)} / √${n} = ${N(ep, 3)}. O intervalo é a média mais ou menos t × erro-padrão: ${N(m, 1)} ± ${N(tc, 3)} × ${N(ep, 3)}, ou seja, ${iv(tc, ep)}. Usar o desvio-padrão em vez do erro-padrão daria um intervalo largo demais.` };
  } },
  { id: 'i-t', nivel: 3, gerar(rnd) {
    const n = ri(rnd, 16, 60), mu0 = ri(rnd, 10, 50), s = ra(rnd, 2, 10, 1), tc = tCrit(n - 1);
    let tAlvo = um(rnd, [-1, 1]) * ra(rnd, 0.4, 4.2, 2);
    if (Math.abs(Math.abs(tAlvo) - tc) < 0.25) tAlvo += Math.sign(tAlvo) * 0.6;
    const m = Number((mu0 + tAlvo * s / Math.sqrt(n)).toFixed(2)), t = (m - mu0) / (s / Math.sqrt(n)), rej = Math.abs(t) > tc;
    const dec = (r) => (r ? 'rejeita-se H0 a 5%' : 'não se rejeita H0 a 5%');
    const tErr = (m - mu0) / s;
    const o = [`t = ${N(t, 2)}; ${dec(rej)}`, `t = ${N(t, 2)}; ${dec(!rej)}`, `t = ${N(tErr, 2)}; ${dec(Math.abs(tErr) > tc)}`, `t = ${N(t * Math.sqrt(n) / Math.sqrt(n - 1) + Math.sign(t) * 0.5, 2)}; ${dec(!rej)}`];
    return { p: `Testa-se H0: μ = ${I(mu0)} contra uma alternativa bilateral. Numa amostra de ${n} observações, a média é ${N(m, 2)} e o desvio-padrão ${N(s, 1)}. O valor crítico t(${n - 1}) a 5% é ${N(tc, 3)}. Qual é a estatística do teste e a conclusão?`,
      o, e: `t = (${N(m, 2)} − ${I(mu0)}) / (${N(s, 1)} / √${n}) = ${N(t, 2)}. Como |t| ${rej ? 'é maior' : 'é menor'} do que ${N(tc, 3)}, ${dec(rej)}. Dividir pelo desvio-padrão em vez do erro-padrão é o engano mais comum.` };
  } },
  { id: 'i-proporcao', nivel: 3, gerar(rnd) {
    const n = um(rnd, [200, 250, 400, 500, 600, 800, 1000]), k = Math.round(n * ra(rnd, 0.12, 0.7, 2)), p = k / n, ep = Math.sqrt(p * (1 - p) / n);
    const iv = (e, z = 1.96) => `de ${P((p - z * e) * 100, 1)} a ${P((p + z * e) * 100, 1)}`;
    const o = [iv(ep), iv(ep, 1.645), iv(p / Math.sqrt(n)), iv(ep, 1)];
    return { p: `Num inquérito a ${I(n)} pessoas, ${I(k)} dizem usar serviços bancários digitais. Qual é o intervalo de confiança a 95% para a proporção na população (z = 1,96)?`,
      o, e: `A proporção amostral é ${I(k)} / ${I(n)} = ${N(p, 3)}. O erro-padrão é √(p(1 − p)/n) = ${N(ep, 4)}, e o intervalo é p ± 1,96 × ${N(ep, 4)}: ${iv(ep)}.` };
  } },
  { id: 'i-amostra', nivel: 4, gerar(rnd) {
    const sigma = ri(rnd, 4, 30), e = ra(rnd, 0.5, 4, 1), z = 1.96, n = Math.ceil((z * sigma / e) ** 2);
    return { p: `Quer-se estimar uma média com uma margem de erro de ${N(e, 1)}, a 95% de confiança. Se o desvio-padrão da população for ${I(sigma)}, quantas observações são precisas, no mínimo?`,
      o: numericas(n, [Math.ceil(z * sigma / e), Math.ceil((1.645 * sigma / e) ** 2), Math.floor((z * sigma / e) ** 2) - 1], (v) => I(v)),
      e: `n = (z × σ / E)² = (1,96 × ${I(sigma)} / ${N(e, 1)})² = ${N((z * sigma / e) ** 2, 2)}, que se arredonda sempre para cima: ${I(n)}. Com 1,645 obter-se-ia a amostra para 90% de confiança.` };
  } },
  { id: 'i-dif', nivel: 4, gerar(rnd) {
    const n1 = ri(rnd, 20, 60), n2 = ri(rnd, 20, 60), m1 = ra(rnd, 10, 40, 1), m2 = Number((m1 + um(rnd, [-1, 1]) * ra(rnd, 0.8, 6, 1)).toFixed(1));
    const s1 = ra(rnd, 2, 9, 1), s2 = ra(rnd, 2, 9, 1), t = (m1 - m2) / Math.sqrt(s1 * s1 / n1 + s2 * s2 / n2);
    return { p: `Dois grupos independentes: o primeiro tem ${n1} observações, média ${N(m1, 1)} e desvio-padrão ${N(s1, 1)}; o segundo tem ${n2}, média ${N(m2, 1)} e desvio-padrão ${N(s2, 1)}. Qual é a estatística t de Welch para a diferença das médias?`,
      o: numericas(t, [(m1 - m2) / Math.sqrt(s1 * s1 + s2 * s2), (m1 - m2) / (s1 / Math.sqrt(n1) + s2 / Math.sqrt(n2)), (m1 - m2) / Math.sqrt((s1 * s1 + s2 * s2) / (n1 + n2))], (v) => N(v, 2)),
      e: `t = (${N(m1, 1)} − ${N(m2, 1)}) / √(${N(s1, 1)}²/${n1} + ${N(s2, 1)}²/${n2}) = ${N(t, 2)}. O teste de Welch não supõe variâncias iguais nos dois grupos.` };
  } },
  { id: 'i-esperada', nivel: 3, gerar(rnd) {
    const a = ri(rnd, 20, 90), b = ri(rnd, 20, 90), c = ri(rnd, 20, 90), d = ri(rnd, 20, 90), tot = a + b + c + d;
    const esp = ((a + b) * (a + c)) / tot;
    return { p: `Numa tabela de contingência 2 × 2, as frequências observadas são ${a} e ${b} na primeira linha e ${c} e ${d} na segunda. No teste do qui-quadrado de independência, qual é a frequência esperada da primeira célula?`,
      o: numericas(esp, [a, tot / 4, ((a + b) * (b + d)) / tot], (v) => N(v, 2)),
      e: `A frequência esperada é (total da linha × total da coluna) / total geral = (${a + b} × ${a + c}) / ${tot} = ${N(esp, 2)}. O teste compara as frequências observadas com as que se esperariam se as duas variáveis fossem independentes.` };
  } },
];

// ------------------------------------------------------------------ regressão linear
const REGRESSAO = [
  { id: 'r-previsao', nivel: 2, gerar(rnd) {
    const a = ra(rnd, -5, 20, 1), b1 = ra(rnd, 0.2, 3, 2), b2 = um(rnd, [-1, 1]) * ra(rnd, 0.1, 2, 2), x1 = ri(rnd, 2, 20), x2 = ri(rnd, 1, 15);
    const y = a + b1 * x1 + b2 * x2;
    return { p: `A regressão estimada é ŷ = ${N(a, 1)} + ${N(b1, 2)}·X1 ${sinal(b2)}·X2. Qual é o valor previsto de Y para X1 = ${x1} e X2 = ${x2}?`,
      o: numericas(y, [b1 * x1 + b2 * x2, a + b1 * x1 - b2 * x2, a + b1 * x2 + b2 * x1], (v) => N(v, 2)),
      e: `Substituem-se os valores: ${N(a, 1)} + ${N(b1, 2)} × ${x1} ${sinal(b2)} × ${x2} = ${N(y, 2)}. Esquecer a constante é um engano frequente.` };
  } },
  { id: 'r-loglog', nivel: 2, gerar(rnd) {
    const b = ra(rnd, 0.15, 1.6, 2), dx = um(rnd, [5, 10, 20]), dy = b * dx;
    return { p: `Num modelo com as duas variáveis em logaritmos, ln(Y) = a + ${N(b, 2)}·ln(X). Se X aumentar ${dx}%, quanto varia Y, aproximadamente?`,
      o: [`Aumenta cerca de ${P(dy, 1)}`, `Aumenta cerca de ${P(b * 100 * dx / 10, 1)}`, `Aumenta cerca de ${P(b, 2)}`, `Aumenta cerca de ${P(dx + b, 2)}`],
      e: `No modelo logarítmico, o coeficiente é uma elasticidade: ${N(b, 2)} × ${dx}% ≈ ${P(dy, 1)}. A aproximação é boa para variações pequenas.` };
  } },
  { id: 'r-t', nivel: 2, gerar(rnd) {
    const n = ri(rnd, 30, 120), k = ri(rnd, 1, 4), gl = n - k - 1, tc = tCrit(gl), ep = ra(rnd, 0.05, 1.2, 2);
    let tAlvo = um(rnd, [-1, 1]) * ra(rnd, 0.3, 5, 2);
    if (Math.abs(Math.abs(tAlvo) - tc) < 0.3) tAlvo += Math.sign(tAlvo) * 0.7;
    const b = Number((tAlvo * ep).toFixed(3)), t = b / ep, sig = Math.abs(t) > tc;
    const frase = (tt, s) => `t = ${N(tt, 2)}: ${s ? 'significativo' : 'não significativo'} a 5%`;
    return { p: `Numa regressão com ${n} observações e ${k} ${k === 1 ? 'explicativa' : 'explicativas'}, um coeficiente vale ${N(b, 3)}, com erro-padrão ${N(ep, 2)}. O valor crítico t(${gl}) a 5% é ${N(tc, 3)}. Qual é a conclusão?`,
      o: [frase(t, sig), frase(t, !sig), frase(b * ep, Math.abs(b * ep) > tc), frase(ep / b, Math.abs(ep / b) > tc)],
      e: `A estatística t é o coeficiente a dividir pelo erro-padrão: ${N(b, 3)} / ${N(ep, 2)} = ${N(t, 2)}. Como |t| ${sig ? 'excede' : 'não excede'} ${N(tc, 3)}, o coeficiente ${sig ? 'é' : 'não é'} estatisticamente diferente de zero a 5%.` };
  } },
  { id: 'r-r2', nivel: 3, gerar(rnd) {
    const sqt = ri(rnd, 400, 2400), sqr = Math.round(sqt * ra(rnd, 0.1, 0.8, 2)), r2 = 1 - sqr / sqt;
    return { p: `Numa regressão, a soma dos quadrados total é ${I(sqt)} e a soma dos quadrados dos resíduos é ${I(sqr)}. Qual é o R²?`,
      o: numericas(r2, [sqr / sqt, (sqt - sqr) / sqr, 1 - sqr / (sqt + sqr)], (v) => N(v, 3)),
      e: `R² = 1 − SQR / SQT = 1 − ${I(sqr)} / ${I(sqt)} = ${N(r2, 3)}: o modelo explica ${P(r2 * 100, 1)} da variação de Y em torno da média.` };
  } },
  { id: 'r-semilog', nivel: 3, gerar(rnd) {
    const b = ra(rnd, 0.012, 0.09, 3), aprox = b * 100;
    return { p: `No modelo ln(Y) = a + ${N(b, 3)}·X, o que acontece a Y, aproximadamente, quando X aumenta uma unidade?`,
      o: [`Aumenta cerca de ${P(aprox, 1)}`, `Aumenta cerca de ${P(b, 3)}`, `Aumenta cerca de ${P(aprox * 10, 1)}`, `Aumenta cerca de ${N(b, 3)} unidades`],
      e: `Num modelo semilogarítmico, 100 × b dá a variação percentual de Y por unidade de X: 100 × ${N(b, 3)} ≈ ${P(aprox, 1)}. O valor exacto é 100 × (e^b − 1) = ${P((Math.exp(b) - 1) * 100, 2)}.` };
  } },
  { id: 'r-dw', nivel: 3, gerar(rnd) {
    const rho = um(rnd, [-1, 1]) * ra(rnd, 0.2, 0.8, 2), dw = 2 * (1 - rho);
    return { p: `A autocorrelação de primeira ordem dos resíduos de uma regressão é ${N(rho, 2)}. Qual é, aproximadamente, a estatística de Durbin e Watson?`,
      o: numericas(dw, [2 * rho, 1 - rho, 2 + rho], (v) => N(v, 2)),
      e: `DW ≈ 2 × (1 − ρ̂) = 2 × (1 − ${N(rho, 2)}) = ${N(dw, 2)}. Valores perto de 2 indicam ausência de autocorrelação; abaixo de 2, autocorrelação positiva; acima, negativa.` };
  } },
  { id: 'r-r2aj', nivel: 4, gerar(rnd) {
    const n = ri(rnd, 20, 80), k = ri(rnd, 2, 6), r2 = ra(rnd, 0.3, 0.9, 2), aj = 1 - (1 - r2) * (n - 1) / (n - k - 1);
    return { p: `Uma regressão com ${n} observações e ${k} explicativas (além da constante) tem R² = ${N(r2, 2)}. Qual é o R² ajustado?`,
      o: numericas(aj, [(1 - r2) * (n - 1) / (n - k - 1), r2 - k / n, r2 * (n - k - 1) / (n - 1)], (v) => N(v, 3)),
      e: `R² ajustado = 1 − (1 − R²)(n − 1)/(n − k − 1) = 1 − ${N(1 - r2, 2)} × ${n - 1}/${n - k - 1} = ${N(aj, 3)}. Penaliza cada explicativa acrescentada, ao contrário do R².` };
  } },
  { id: 'r-f', nivel: 4, gerar(rnd) {
    const n = ri(rnd, 25, 90), k = ri(rnd, 2, 5), r2 = ra(rnd, 0.15, 0.85, 2), f = (r2 / k) / ((1 - r2) / (n - k - 1));
    return { p: `Numa regressão com ${n} observações, ${k} explicativas e constante, o R² é ${N(r2, 2)}. Qual é a estatística F da significância global?`,
      o: numericas(f, [r2 / (1 - r2), (r2 / k) / ((1 - r2) / n), ((1 - r2) / k) / (r2 / (n - k - 1))], (v) => N(v, 2)),
      e: `F = (R²/k) / ((1 − R²)/(n − k − 1)) = (${N(r2, 2)}/${k}) / (${N(1 - r2, 2)}/${n - k - 1}) = ${N(f, 2)}. Testa se todas as inclinações são nulas ao mesmo tempo.` };
  } },
  { id: 'r-vif', nivel: 4, gerar(rnd) {
    const r2 = um(rnd, [ra(rnd, 0.3, 0.75, 2), ra(rnd, 0.91, 0.97, 2)]), vif = 1 / (1 - r2), grave = vif > 10;
    const f = (v, g) => `VIF = ${N(v, 1)}: ${g ? 'multicolinearidade grave' : 'multicolinearidade aceitável'}`;
    return { p: `Na regressão auxiliar de uma explicativa sobre as restantes, o R² é ${N(r2, 2)}. Qual é o factor de inflação da variância (VIF) e o que indica, pela regra habitual de 10?`,
      o: [f(vif, grave), f(vif, !grave), f(1 - r2, (1 - r2) > 10), f(r2 * 10, r2 * 10 > 10 ? !grave : grave)],
      e: `VIF = 1/(1 − R²) = 1/${N(1 - r2, 2)} = ${N(vif, 1)}. A variância do coeficiente fica ${N(vif, 1)} vezes maior do que seria sem correlação entre as explicativas; acima de 10, a multicolinearidade costuma considerar-se grave.` };
  } },
];

// ------------------------------------------------------------------ logit e probit
const BINARIO = [
  { id: 'b-or', nivel: 2, gerar(rnd) {
    const b = um(rnd, [-1, 1]) * ra(rnd, 0.15, 1.2, 2), or = Math.exp(b);
    return { p: `Num logit, o coeficiente de X é ${N(b, 2)}. Quando X aumenta uma unidade, as chances (odds) do evento ficam multiplicadas por…`,
      o: numericas(or, [b, 1 + b, Math.exp(-b)], (v) => N(v, 2)),
      e: `No logit, e^b é a razão de chances: e^${N(b, 2)} = ${N(or, 2)}. As chances ${or > 1 ? `sobem ${P((or - 1) * 100, 0)}` : `descem ${P((1 - or) * 100, 0)}`} por cada unidade de X.` };
  } },
  { id: 'b-prob', nivel: 3, gerar(rnd) {
    const b0 = ra(rnd, -2, 1, 2), b1 = ra(rnd, 0.1, 0.8, 2), x = ri(rnd, 1, 6), z = b0 + b1 * x;
    if (Math.abs(z) < 0.2) return null;
    const p = 1 / (1 + Math.exp(-z));
    return { p: `Num logit estimado, P(Y = 1) = Λ(${N(b0, 2)} + ${N(b1, 2)}·X), onde Λ é a função logística. Qual é a probabilidade prevista para X = ${x}?`,
      o: numericas(p * 100, [(1 - p) * 100, dist.normal(z) * 100, 100 / (1 + Math.exp(-b1 * x))], (v) => P(v, 1)),
      e: `O índice é ${N(b0, 2)} + ${N(b1, 2)} × ${x} = ${N(z, 2)}, e a probabilidade é 1/(1 + e^(−${N(z, 2)})) = ${P(p * 100, 1)}. Com a normal (probit) e o mesmo índice obter-se-ia ${P(dist.normal(z) * 100, 1)}.` };
  } },
  { id: 'b-confusao', nivel: 3, gerar(rnd) {
    const vp = ri(rnd, 20, 80), fn = ri(rnd, 5, 40), fp = ri(rnd, 5, 40), vn = ri(rnd, 30, 120), tot = vp + fn + fp + vn;
    const qual = um(rnd, ['sensibilidade', 'especificidade', 'exactidão']);
    const vals = { sensibilidade: vp / (vp + fn), especificidade: vn / (vn + fp), exactidão: (vp + vn) / tot };
    const outras = Object.entries(vals).filter(([k]) => k !== qual).map(([, v]) => v * 100);
    return { p: `Um modelo de escolha binária classificou ${vp} positivos correctamente, ${fn} positivos como negativos, ${fp} negativos como positivos e ${vn} negativos correctamente. Qual é a ${qual}?`,
      o: numericas(vals[qual] * 100, [...outras, vp / (vp + fp) * 100], (v) => P(v, 1)),
      e: `A sensibilidade é ${vp}/${vp + fn} = ${P(vals.sensibilidade * 100, 1)} (positivos detectados); a especificidade é ${vn}/${vn + fp} = ${P(vals.especificidade * 100, 1)} (negativos detectados); a exactidão é ${vp + vn}/${tot} = ${P(vals.exactidão * 100, 1)}.` };
  } },
  { id: 'b-em', nivel: 4, gerar(rnd) {
    const b = ra(rnd, 0.2, 1.4, 2), p = ra(rnd, 0.15, 0.85, 2), em = b * p * (1 - p) * 100;
    return { p: `Num logit, o coeficiente de X é ${N(b, 2)} e a probabilidade prevista, na média das explicativas, é ${N(p, 2)}. Qual é o efeito marginal de X nesse ponto, em pontos percentuais?`,
      o: numericas(em, [b * p * 100, b * (1 - p) * 100, b * 100], (v) => `${N(v, 1)} p.p.`),
      e: `No logit, o efeito marginal é b × p × (1 − p) = ${N(b, 2)} × ${N(p, 2)} × ${N(1 - p, 2)} = ${N(em / 100, 3)}, ou seja, ${N(em, 1)} pontos percentuais por unidade de X. É maior quando p está perto de 0,5.` };
  } },
  { id: 'b-mcfadden', nivel: 4, gerar(rnd) {
    const l0 = -ra(rnd, 150, 600, 1), l1 = Number((l0 * ra(rnd, 0.55, 0.92, 2)).toFixed(1)), r2 = 1 - l1 / l0;
    return { p: `O logaritmo da verosimilhança é ${N(l1, 1)} no modelo estimado e ${N(l0, 1)} no modelo só com a constante. Qual é o pseudo-R² de McFadden?`,
      o: numericas(r2, [l1 / l0, 1 - l0 / l1, 2 * r2], (v) => N(v, 3)),
      e: `Pseudo-R² = 1 − lnL / lnL0 = 1 − (${N(l1, 1)}) / (${N(l0, 1)}) = ${N(r2, 3)}. Valores entre 0,2 e 0,4 já indicam um ajustamento bom; não se lê como o R² da regressão linear.` };
  } },
  { id: 'b-lr', nivel: 4, gerar(rnd) {
    const k = ri(rnd, 1, 5), l0 = -ra(rnd, 120, 400, 1), qc = qCrit(k);
    let lr = um(rnd, [ra(rnd, 0.3, 0.8, 2) * qc, ra(rnd, 1.3, 4, 2) * qc]);
    const l1 = Number((l0 + lr / 2).toFixed(1));
    lr = 2 * (l1 - l0);
    const rej = lr > qc;
    const f = (v, r) => `LR = ${N(v, 2)}: ${r ? 'as explicativas são conjuntamente significativas' : 'as explicativas não são conjuntamente significativas'}`;
    return { p: `Um logit com ${k} ${k === 1 ? 'explicativa' : 'explicativas'} tem lnL = ${N(l1, 1)}; o modelo só com a constante tem lnL0 = ${N(l0, 1)}. O valor crítico do qui-quadrado com ${k} ${k === 1 ? 'grau' : 'graus'} de liberdade a 5% é ${N(qc, 2)}. Qual é a conclusão do teste de razão de verosimilhanças?`,
      o: [f(lr, rej), f(lr, !rej), f(lr / 2, lr / 2 > qc), f(l1 / l0, l1 / l0 > qc)],
      e: `LR = 2 × (lnL − lnL0) = 2 × (${N(l1, 1)} − (${N(l0, 1)})) = ${N(lr, 2)}, a comparar com ${N(qc, 2)}: ${rej ? 'rejeita-se' : 'não se rejeita'} a hipótese de que todos os coeficientes das explicativas são nulos.` };
  } },
];

// ------------------------------------------------------------------ dados em painel
const PAINEL = [
  { id: 'p-obs', nivel: 2, gerar(rnd) {
    const n = um(rnd, [18, 21, 10, 12, 30]), t = ri(rnd, 5, 15);
    return { p: `Um painel equilibrado tem ${n} unidades (por exemplo, províncias) observadas durante ${t} anos. Quantas observações tem?`,
      o: numericas(n * t, [n + t, n * (t - 1), t], (v) => I(v)),
      e: `Num painel equilibrado, cada unidade tem um valor em cada período: ${n} × ${t} = ${I(n * t)} observações.` };
  } },
  { id: 'p-dentro', nivel: 3, gerar(rnd) {
    const xs = Array.from({ length: 4 }, () => ra(rnd, 2, 20, 1)), mi = media(xs), j = ri(rnd, 0, 3), geral = Number((mi + ra(rnd, 2, 6, 1)).toFixed(1));
    return { p: `Uma província tem os valores ${lista(xs, (v) => N(v, 1))} em quatro anos seguidos; a média de todas as províncias e anos é ${N(geral, 1)}. Na transformação «dentro» dos efeitos fixos, que valor fica no ano ${j + 1}?`,
      o: numericas(xs[j] - mi, [xs[j] - geral, mi - xs[j], xs[j] / mi], (v) => N(v, 2)),
      e: `A transformação «dentro» subtrai a cada valor a média da própria unidade: a média da província é ${N(mi, 2)}, e no ano ${j + 1} fica ${N(xs[j], 1)} − ${N(mi, 2)} = ${N(xs[j] - mi, 2)}. Assim desaparece tudo o que é fixo na unidade.` };
  } },
  { id: 'p-hausman', nivel: 3, gerar(rnd) {
    const k = ri(rnd, 2, 5), qc = qCrit(k), h = um(rnd, [ra(rnd, 0.2, 0.8, 2) * qc, ra(rnd, 1.3, 3.5, 2) * qc]), rej = h > qc;
    const f = (r) => (r ? 'Rejeita-se H0: preferem-se os efeitos fixos' : 'Não se rejeita H0: servem os efeitos aleatórios');
    const g = (r) => (r ? 'Rejeita-se H0: preferem-se os efeitos aleatórios' : 'Não se rejeita H0: preferem-se os efeitos fixos');
    return { p: `O teste de Hausman, com ${k} coeficientes comparados, dá H = ${N(h, 2)}. O valor crítico do qui-quadrado com ${k} graus de liberdade a 5% é ${N(qc, 2)}. Qual é a conclusão?`,
      o: [f(rej), f(!rej), g(rej), g(!rej)],
      e: `H0 diz que os efeitos individuais não estão correlacionados com as explicativas, e então os efeitos aleatórios são consistentes e mais eficientes. Como H = ${N(h, 2)} ${rej ? '>' : '<'} ${N(qc, 2)}, ${rej ? 'rejeita-se H0 e os efeitos fixos são preferíveis' : 'não se rejeita H0 e os efeitos aleatórios são aceitáveis'}.` };
  } },
  { id: 'p-gl', nivel: 4, gerar(rnd) {
    const n = um(rnd, [18, 21, 12, 15, 30]), t = ri(rnd, 5, 12), k = ri(rnd, 2, 5), gl = n * t - n - k;
    return { p: `Um modelo de efeitos fixos é estimado com ${n} unidades, ${t} períodos (painel equilibrado) e ${k} explicativas. Quantos graus de liberdade tem o resíduo?`,
      o: numericas(gl, [n * t - k - 1, n * (t - 1), n * t - n], (v) => I(v)),
      e: `Há ${I(n * t)} observações; os efeitos fixos consomem ${n} parâmetros, um por unidade, e as explicativas mais ${k}: ${I(n * t)} − ${n} − ${k} = ${I(gl)}. Esquecer os efeitos fixos inflaciona os graus de liberdade e encolhe os erros-padrão.` };
  } },
  { id: 'p-rho', nivel: 4, gerar(rnd) {
    const su = ra(rnd, 0.5, 4, 2), se = ra(rnd, 0.5, 4, 2), rho = su * su / (su * su + se * se);
    return { p: `Num modelo de efeitos aleatórios, o desvio-padrão do efeito individual é ${N(su, 2)} e o do erro idiossincrático é ${N(se, 2)}. Que parte da variância do erro composto se deve ao efeito individual?`,
      o: numericas(rho, [su / (su + se), se * se / (su * su + se * se), (su * su) / (se * se)], (v) => N(v, 3)),
      e: `ρ = σu² / (σu² + σe²) = ${N(su * su, 3)} / (${N(su * su, 3)} + ${N(se * se, 3)}) = ${N(rho, 3)}. Quanto maior, mais as observações da mesma unidade se parecem entre si.` };
  } },
  { id: 'p-lsdv', nivel: 3, gerar(rnd) {
    const n = um(rnd, [12, 15, 18, 21, 30]), t = ri(rnd, 5, 12), k = ri(rnd, 2, 5), certo = n + k;
    return { p: `Estimam-se os efeitos fixos de um painel de ${n} unidades e ${t} períodos com variáveis binárias (LSDV): uma constante, uma binária por unidade excepto a primeira e ${k} explicativas. Quantos coeficientes se estimam?`,
      o: numericas(certo, [n + k + 1, k + 1, n * t - k], (v) => I(v)),
      e: `São 1 constante + ${n - 1} binárias + ${k} explicativas = ${I(certo)} coeficientes. Com as ${n} binárias e a constante, a soma das binárias repetiria a constante: é a armadilha das variáveis binárias, e o modelo não se estima.` };
  } },
  { id: 'p-theta', nivel: 4, gerar(rnd) {
    const t = ri(rnd, 4, 15), su = ra(rnd, 0.5, 3, 2), se = ra(rnd, 0.5, 3, 2);
    const raiz = Math.sqrt(se * se + t * su * su), th = 1 - se / raiz;
    return { p: `Num modelo de efeitos aleatórios com ${t} períodos por unidade, o desvio-padrão do efeito individual é ${N(su, 2)} e o do erro idiossincrático é ${N(se, 2)}. Qual é o factor θ da quase-diferença yᵢₜ − θ·ȳᵢ?`,
      o: numericas(th, [1 - (se * se) / (raiz * raiz), (su * su) / (su * su + se * se), se / raiz], (v) => N(v, 3)),
      e: `θ = 1 − σe / √(σe² + T·σu²) = 1 − ${N(se, 2)} / √(${N(se * se, 3)} + ${t} × ${N(su * su, 3)}) = ${N(th, 3)}. Com θ perto de 1, os efeitos aleatórios aproximam-se dos fixos; com θ = 0, voltam aos mínimos quadrados com todos os dados juntos.` };
  } },
];

// ------------------------------------------------------------------ previsão e ARIMA
const PREVISAO = [
  { id: 'f-mm', nivel: 2, gerar(rnd) {
    const xs = Array.from({ length: 5 }, () => ra(rnd, 10, 60, 1)), prev = media(xs.slice(-3));
    return { p: `Os últimos cinco valores de uma série são ${lista(xs, (v) => N(v, 1))}. Qual é a previsão para o período seguinte com uma média móvel de 3 períodos?`,
      o: numericas(prev, [media(xs), xs[4], media(xs.slice(-2))], (v) => N(v, 2)),
      e: `A média móvel de 3 períodos usa só os três últimos valores: (${lista(xs.slice(-3), (v) => N(v, 1))}) / 3 = ${N(prev, 2)}. Janelas mais curtas reagem mais depressa, mas tremem mais.` };
  } },
  { id: 'f-ses', nivel: 3, gerar(rnd) {
    const a = ra(rnd, 0.1, 0.9, 1), y = ra(rnd, 20, 80, 1), f = Number((y + um(rnd, [-1, 1]) * ra(rnd, 2, 12, 1)).toFixed(1)), prev = a * y + (1 - a) * f;
    return { p: `No alisamento exponencial simples com α = ${N(a, 1)}, o valor observado no último período foi ${N(y, 1)} e a previsão feita para ele era ${N(f, 1)}. Qual é a previsão para o período seguinte?`,
      o: numericas(prev, [(1 - a) * y + a * f, (y + f) / 2, y], (v) => N(v, 2)),
      e: `A previsão nova é α × observado + (1 − α) × previsão anterior = ${N(a, 1)} × ${N(y, 1)} + ${N(1 - a, 1)} × ${N(f, 1)} = ${N(prev, 2)}. Um α alto dá mais peso ao último valor.` };
  } },
  { id: 'f-erros', nivel: 3, gerar(rnd) {
    const y = Array.from({ length: 4 }, () => ri(rnd, 40, 120)), f = y.map((v) => v + um(rnd, [-1, 1]) * ri(rnd, 1, 12));
    const e = y.map((v, i) => v - f[i]);
    const eam = media(e.map(Math.abs)), reqm = Math.sqrt(media(e.map((x) => x * x))), epam = media(e.map((x, i) => Math.abs(x) / y[i])) * 100;
    const qual = um(rnd, ['eam', 'reqm']);
    const nomes = { eam: 'o erro absoluto médio (EAM)', reqm: 'a raiz do erro quadrático médio (REQM)' };
    const certo = qual === 'eam' ? eam : reqm;
    return { p: `Os valores observados foram ${lista(y)} e as previsões ${lista(f)}. Qual é ${nomes[qual]}?`,
      o: numericas(certo, [qual === 'eam' ? reqm : eam, Math.abs(media(e)), epam], (v) => N(v, 2)),
      e: `Os erros são ${lista(e)}. O EAM é a média dos erros em valor absoluto, ${N(eam, 2)}; a REQM é a raiz da média dos quadrados, ${N(reqm, 2)}, e pesa mais os erros grandes. O EPAM, em percentagem do observado, é ${P(epam, 2)}.` };
  } },
  { id: 'f-holt', nivel: 3, gerar(rnd) {
    const l = ra(rnd, 50, 200, 1), b = um(rnd, [-1, 1]) * ra(rnd, 0.5, 6, 1), h = ri(rnd, 2, 6), prev = l + h * b;
    return { p: `No método de Holt, o nível estimado no último período é ${N(l, 1)} e a tendência é ${N(b, 1)} por período. Qual é a previsão a ${h} períodos?`,
      o: numericas(prev, [l + b, l + b / h, l * (1 + b / 100) ** h], (v) => N(v, 1)),
      e: `A previsão a h períodos é nível + h × tendência = ${N(l, 1)} + ${h} × ${N(b, 1)} = ${N(prev, 1)}. Com a tendência amortecida, o acréscimo diminuiria em cada período.` };
  } },
  { id: 'f-dif', nivel: 3, gerar(rnd) {
    const yT = ra(rnd, 100, 400, 1), dT = ra(rnd, -4, 6, 1), c = ra(rnd, 0.2, 2, 1), phi = ra(rnd, 0.2, 0.8, 2), dprev = c + phi * dT, prev = yT + dprev;
    return { p: `Num ARIMA(1,1,0), as diferenças seguem Δyₜ = ${N(c, 1)} + ${N(phi, 2)}·Δyₜ₋₁. O último valor da série é ${N(yT, 1)} e a última diferença ${N(dT, 1)}. Qual é a previsão do nível para o período seguinte?`,
      o: numericas(prev, [dprev, yT + phi * dT, yT], (v) => N(v, 2)),
      e: `Primeiro prevê-se a diferença: ${N(c, 1)} + ${N(phi, 2)} × ${N(dT, 1)} = ${N(dprev, 2)}. Depois soma-se ao último nível: ${N(yT, 1)} + ${N(dprev, 2)} = ${N(prev, 2)}. O «1» do meio do ARIMA quer dizer que o modelo trabalha com as diferenças.` };
  } },
  { id: 'f-ar1', nivel: 4, gerar(rnd) {
    const c = ra(rnd, 1, 8, 1), phi = ra(rnd, 0.3, 0.9, 2), yT = ra(rnd, 5, 40, 1), p1 = c + phi * yT, p2 = c + phi * p1;
    return { p: `Um AR(1) estimado é yₜ = ${N(c, 1)} + ${N(phi, 2)}·yₜ₋₁ + εₜ. Se o último valor observado é ${N(yT, 1)}, qual é a previsão a dois períodos?`,
      o: numericas(p2, [p1, c + phi * phi * yT, c / (1 - phi)], (v) => N(v, 2)),
      e: `A um período: ${N(c, 1)} + ${N(phi, 2)} × ${N(yT, 1)} = ${N(p1, 2)}. A dois, usa-se essa previsão: ${N(c, 1)} + ${N(phi, 2)} × ${N(p1, 2)} = ${N(p2, 2)}. As previsões aproximam-se da média de longo prazo, ${N(c / (1 - phi), 2)}.` };
  } },
  { id: 'f-meia', nivel: 4, gerar(rnd) {
    const phi = ra(rnd, 0.5, 0.95, 2), h = Math.log(0.5) / Math.log(phi);
    return { p: `Num AR(1) com coeficiente ${N(phi, 2)}, ao fim de quantos períodos se dissipa metade de um choque (a meia-vida)?`,
      o: numericas(h, [1 / (1 - phi), h / 2, 1 - phi], (v) => N(v, 1)),
      e: `O efeito de um choque ao fim de h períodos é φ^h. A meia-vida resolve φ^h = 0,5: h = ln(0,5)/ln(${N(phi, 2)}) = ${N(h, 1)} períodos.` };
  } },
];

// ------------------------------------------------------------------ raízes unitárias
const CRIT_ADF = { c: [-3.43, -2.86, -2.57], ct: [-3.96, -3.41, -3.13] };
const RAIZ = [
  { id: 'u-adf', nivel: 2, gerar(rnd) {
    const caso = um(rnd, ['c', 'ct']), cv = CRIT_ADF[caso];
    let tau = ra(rnd, -5, -0.8, 2);
    if (cv.some((x) => Math.abs(x - tau) < 0.12)) tau -= 0.3;
    const nivel = tau < cv[0] ? '1%' : tau < cv[1] ? '5%' : tau < cv[2] ? '10%' : null;
    const rej5 = tau < cv[1];
    const o = [rej5 ? 'Rejeita-se a raiz unitária a 5%: a série é estacionária' : 'Não se rejeita a raiz unitária a 5%: a série não é estacionária',
      rej5 ? 'Não se rejeita a raiz unitária a 5%: a série não é estacionária' : 'Rejeita-se a raiz unitária a 5%: a série é estacionária',
      'Rejeita-se a estacionariedade a 5%: a série tem raiz unitária', 'Nada se conclui: a estatística é negativa'];
    if (!rej5) o[2] = 'A série é estacionária porque a estatística é negativa';
    return { p: `O teste ADF, ${caso === 'c' ? 'com constante' : 'com constante e tendência'}, dá τ = ${N(tau, 2)}. Os valores críticos são ${N(cv[0], 2)} (1%), ${N(cv[1], 2)} (5%) e ${N(cv[2], 2)} (10%). O que se conclui?`,
      o, e: `No ADF, H0 é a raiz unitária e rejeita-se quando τ fica abaixo do valor crítico. τ = ${N(tau, 2)} ${rej5 ? 'é menor' : 'não é menor'} do que ${N(cv[1], 2)}${nivel ? `; rejeita-se até ao nível de ${nivel}` : ''}.` };
  } },
  { id: 'u-kpss', nivel: 3, gerar(rnd) {
    const adf = rnd() < 0.5, kpss = rnd() < 0.5;
    const leit = {
      'true,false': 'A série é estacionária: os dois testes concordam',
      'false,true': 'A série tem raiz unitária: os dois testes concordam',
      'true,true': 'Os testes contradizem-se: há indícios das duas coisas',
      'false,false': 'Nada de seguro: nenhum teste rejeita a sua hipótese nula',
    };
    const certa = leit[`${adf},${kpss}`];
    return { p: `Numa série, o ADF ${adf ? 'rejeita' : 'não rejeita'} a sua hipótese nula e o KPSS ${kpss ? 'rejeita' : 'não rejeita'} a sua, ambos a 5%. Qual é a leitura?`,
      o: [certa, ...Object.values(leit).filter((x) => x !== certa)],
      e: `As hipóteses nulas são opostas: no ADF, H0 é a raiz unitária; no KPSS, H0 é a estacionariedade. Rejeitar no ADF e não rejeitar no KPSS aponta para estacionariedade; o contrário aponta para raiz unitária; rejeitar nos dois ou em nenhum deixa a dúvida (quebras, pouca potência).` };
  } },
  { id: 'u-ordem', nivel: 3, gerar(rnd) {
    const d = um(rnd, [0, 1, 1, 2]);
    const txt = ['O ADF rejeita a raiz unitária logo no nível da série, a 5%.', 'O ADF não rejeita a raiz unitária no nível da série, mas rejeita-a nas primeiras diferenças, a 5%.',
      'O ADF não rejeita a raiz unitária no nível nem nas primeiras diferenças, mas rejeita-a nas segundas diferenças, a 5%.'][d];
    return { p: `${txt} Qual é a ordem de integração?`,
      o: [`I(${d})`, ...[0, 1, 2, 3].filter((x) => x !== d).map((x) => `I(${x})`)].slice(0, 4),
      e: `A ordem de integração é o número de diferenças precisas para a série ficar estacionária. ${d === 0 ? 'A raiz unitária já se rejeita no nível: a série é estacionária, I(0).' : d === 1 ? 'Não se rejeita a raiz unitária no nível, mas rejeita-se nas primeiras diferenças: basta uma diferença, I(1).' : 'Só nas segundas diferenças se rejeita a raiz unitária: são precisas duas diferenças, I(2).'}` };
  } },
  { id: 'u-tau', nivel: 4, gerar(rnd) {
    const g = -ra(rnd, 0.05, 0.6, 3), ep = ra(rnd, 0.03, 0.15, 3), tau = g / ep, cv = -2.86;
    if (Math.abs(tau - cv) < 0.15) return null;
    const rej = tau < cv;
    const f = (v, r) => `τ = ${N(v, 2)}: ${r ? 'rejeita-se a raiz unitária' : 'não se rejeita a raiz unitária'}`;
    return { p: `Na regressão do ADF com constante, Δyₜ = α + γ·yₜ₋₁ + …, estimou-se γ = ${N(g, 3)} com erro-padrão ${N(ep, 3)}. Com o valor crítico de −2,86 a 5%, qual é a conclusão?`,
      o: [f(tau, rej), f(tau, !rej), f(g, false), f(ep / g, false)],
      e: `A estatística é γ̂ / ep = ${N(g, 3)} / ${N(ep, 3)} = ${N(tau, 2)}. Compara-se com −2,86, e não com −1,96: sob a raiz unitária, a distribuição não é a t habitual. ${rej ? 'Fica abaixo: rejeita-se' : 'Não fica abaixo: não se rejeita'} a raiz unitária.` };
  } },
  { id: 'u-ar2', nivel: 4, gerar(rnd) {
    const est = (a, b) => a + b < 1 && b - a < 1 && Math.abs(b) < 1;
    let boa = null; const mas = [];
    for (let i = 0; i < 400 && (!boa || mas.length < 3); i += 1) {
      const a = ra(rnd, -0.6, 1.4, 1), b = ra(rnd, -0.6, 0.7, 1);
      if (Math.abs(a + b - 1) < 0.05 || b === 0) continue;
      if (est(a, b)) { if (!boa) boa = [a, b]; } else if (mas.length < 3 && !mas.some(([x, y]) => x === a && y === b)) mas.push([a, b]);
    }
    if (!boa || mas.length < 3) return null;
    const f = ([a, b]) => `yₜ = ${N(a, 1)}·yₜ₋₁ ${sinal(b, 1)}·yₜ₋₂ + εₜ`;
    return { p: 'Qual destes processos AR(2) é estacionário?', o: [f(boa), ...mas.map(f)],
      e: `Um AR(2) é estacionário quando φ1 + φ2 < 1, φ2 − φ1 < 1 e |φ2| < 1. Só ${f(boa)} cumpre as três: ${N(boa[0] + boa[1], 1)} < 1, ${N(boa[1] - boa[0], 1)} < 1 e |${N(boa[1], 1)}| < 1.` };
  } },
  { id: 'u-rho', nivel: 3, gerar(rnd) {
    const g = -ra(rnd, 0.04, 0.45, 2), rho = 1 + g;
    return { p: `Na regressão do ADF, Δyₜ = α + γ·yₜ₋₁ + εₜ, estimou-se γ = ${N(g, 2)}. Qual é o coeficiente ρ do modelo equivalente yₜ = α + ρ·yₜ₋₁ + εₜ?`,
      o: numericas(rho, [g, -g, 1 - g], (v) => N(v, 2)),
      e: `Subtraindo yₜ₋₁ dos dois lados de yₜ = α + ρ·yₜ₋₁ + εₜ fica Δyₜ = α + (ρ − 1)·yₜ₋₁ + εₜ; logo γ = ρ − 1 e ρ = 1 + (${N(g, 2)}) = ${N(rho, 2)}. Testar γ = 0 é testar ρ = 1, a raiz unitária.` };
  } },
  { id: 'u-passeio', nivel: 4, gerar(rnd) {
    const s = ra(rnd, 0.5, 4, 1), h = um(rnd, [4, 9, 16, 25, 36, 12, 20]), dp = s * Math.sqrt(h);
    return { p: `Num passeio aleatório yₜ = yₜ₋₁ + εₜ, com y₀ conhecido e erros independentes de desvio-padrão ${N(s, 1)}, qual é o desvio-padrão de y ao fim de ${h} períodos?`,
      o: numericas(dp, [s * h, s, s * s * h], (v) => N(v, 2)),
      e: `yₕ = y₀ + ε₁ + … + εₕ, e a variância da soma é h·σ² = ${h} × ${N(s * s, 2)}. O desvio-padrão é σ·√h = ${N(s, 1)} × √${h} = ${N(dp, 2)}: a incerteza cresce sem limite, ao contrário de uma série estacionária.` };
  } },
];

// ------------------------------------------------------------------ VAR e causalidade de Granger
const VAR = [
  { id: 'v-lag', nivel: 2, gerar(rnd) {
    const crit = um(rnd, ['AIC', 'BIC', 'HQ']), base = ra(rnd, -6, 4, 2);
    const vals = [1, 2, 3, 4].map(() => Number((base + ra(rnd, -0.8, 0.8, 2)).toFixed(2)));
    const minI = vals.indexOf(Math.min(...vals)), maxI = vals.indexOf(Math.max(...vals));
    if (new Set(vals).size < 4) return null;
    return { p: `Para escolher os desfasamentos de um VAR, o critério ${crit} deu ${vals.map((v, i) => `${N(v, 2)} com ${i + 1}`).join(', ')}. Quantos desfasamentos se escolhem?`,
      o: [`${minI + 1}`, `${maxI + 1}`, ...[1, 2, 3, 4].filter((x) => x !== minI + 1 && x !== maxI + 1).map(String)].slice(0, 4).map((x) => `${x} ${x === '1' ? 'desfasamento' : 'desfasamentos'}`),
      e: `Os critérios de informação escolhem o modelo com o valor mais baixo: aqui ${N(vals[minI], 2)}, com ${minI + 1}. O BIC penaliza mais os parâmetros e tende a escolher modelos mais curtos do que o AIC.` };
  } },
  { id: 'v-param', nivel: 3, gerar(rnd) {
    const k = ri(rnd, 2, 5), p = ri(rnd, 1, 4), tot = k * (k * p + 1);
    return { p: `Quantos coeficientes tem um VAR com ${k} variáveis, ${p} ${p === 1 ? 'desfasamento' : 'desfasamentos'} e constante em cada equação?`,
      o: numericas(tot, [k * k * p, k * p + 1, k * k * p * 2 + k], (v) => I(v)),
      e: `Cada uma das ${k} equações tem ${k} × ${p} coeficientes dos desfasamentos e uma constante: ${k * p + 1} por equação, ${I(tot)} ao todo. É por isso que um VAR perde graus de liberdade tão depressa.` };
  } },
  { id: 'v-estab', nivel: 3, gerar(rnd) {
    const estavel = rnd() < 0.5;
    const mods = Array.from({ length: 4 }, () => ra(rnd, 0.15, 0.93, 2));
    if (!estavel) mods[ri(rnd, 0, 3)] = ra(rnd, 1.02, 1.3, 2);
    mods.sort((a, b) => b - a);
    const o = estavel ? ['É estável: todos os módulos são menores do que 1', 'Não é estável: há um módulo maior do que 0,5', 'Não é estável: a soma dos módulos passa de 1', 'Nada se conclui sem os valores-p dos coeficientes']
      : ['Não é estável: há um módulo maior do que 1', 'É estável: a maioria dos módulos é menor do que 1', 'É estável: a média dos módulos é menor do que 1', 'Nada se conclui sem os valores-p dos coeficientes'];
    return { p: `Os módulos das raízes do polinómio característico de um VAR são ${lista(mods, (v) => N(v, 2))}. O VAR é estável?`,
      o, e: `Um VAR é estável quando todas as raízes (os valores próprios da matriz companheira) têm módulo menor do que 1. ${estavel ? 'É o caso: os choques dissipam-se e as funções impulso-resposta convergem.' : `O módulo ${N(mods[0], 2)} passa de 1: os choques não se dissipam e as funções impulso-resposta explodem.`}` };
  } },
  { id: 'v-granger', nivel: 4, gerar(rnd) {
    const T = ri(rnd, 60, 160), p = ri(rnd, 2, 4), ku = 2 * p + 1, sqru = ra(rnd, 40, 200, 1), fc = fCrit(p, T - ku);
    const alvoF = um(rnd, [ra(rnd, 0.3, 0.8, 2) * fc, ra(rnd, 1.4, 3.5, 2) * fc]);
    const sqrr = Number((sqru * (1 + alvoF * p / (T - ku))).toFixed(1)), F = ((sqrr - sqru) / p) / (sqru / (T - ku)), rej = F > fc;
    const f = (v, r) => `F = ${N(v, 2)}: ${r ? 'X causa Y à Granger' : 'X não causa Y à Granger'}`;
    return { p: `Para testar se X causa Y à Granger, com ${p} desfasamentos e ${T} observações, a soma dos quadrados dos resíduos é ${N(sqru, 1)} no modelo completo (${ku} coeficientes) e ${N(sqrr, 1)} sem os desfasamentos de X. O valor crítico F(${p}, ${T - ku}) a 5% é ${N(fc, 2)}. Qual é a conclusão?`,
      o: [f(F, rej), f(F, !rej), f((sqrr - sqru) / sqru, (sqrr - sqru) / sqru > fc), f(F * p, F * p > fc ? !rej : rej)],
      e: `F = ((SQRr − SQRu)/q) / (SQRu/(T − k)) = ((${N(sqrr, 1)} − ${N(sqru, 1)})/${p}) / (${N(sqru, 1)}/${T - ku}) = ${N(F, 2)}. ${rej ? 'Excede o valor crítico: os desfasamentos de X ajudam a prever Y' : 'Não excede o valor crítico: os desfasamentos de X não melhoram a previsão de Y'}. Causalidade à Granger é precedência na previsão, não causalidade no sentido económico.` };
  } },
  { id: 'v-obs', nivel: 4, gerar(rnd) {
    const T = ri(rnd, 40, 120), k = ri(rnd, 2, 4), p = ri(rnd, 1, 4), gl = T - p - (k * p + 1);
    return { p: `Estima-se um VAR(${p}) com ${k} variáveis e constante numa amostra de ${T} períodos. Quantos graus de liberdade tem o resíduo de cada equação?`,
      o: numericas(gl, [T - p, T - (k * p + 1), T - p - k * k * p], (v) => I(v)),
      e: `Os primeiros ${p} períodos servem só de desfasamentos, ficando ${T - p} observações; cada equação estima ${k * p + 1} coeficientes. Sobram ${T - p} − ${k * p + 1} = ${I(gl)} graus de liberdade.` };
  } },
  { id: 'v-prev', nivel: 3, gerar(rnd) {
    const c = ra(rnd, 0.2, 2, 1), a11 = ra(rnd, 0.2, 0.8, 2), a12 = um(rnd, [-1, 1]) * ra(rnd, 0.1, 0.6, 2), a21 = ra(rnd, 0.1, 0.5, 2);
    const y = ra(rnd, 1, 9, 1), x = ra(rnd, 1, 9, 1), prev = c + a11 * y + a12 * x;
    return { p: `A equação de y num VAR(1) é yₜ = ${N(c, 1)} + ${N(a11, 2)}·yₜ₋₁ ${sinal(a12, 2)}·xₜ₋₁ + εₜ, e a de x tem ${N(a21, 2)}·yₜ₋₁ entre os seus termos. No último período, y = ${N(y, 1)} e x = ${N(x, 1)}. Qual é a previsão de y para o período seguinte?`,
      o: numericas(prev, [c + a11 * y, c + a11 * y + a21 * x, a11 * y + a12 * x], (v) => N(v, 2)),
      e: `Usa-se só a equação de y: ${N(c, 1)} + ${N(a11, 2)} × ${N(y, 1)} ${sinal(a12, 2)} × ${N(x, 1)} = ${N(prev, 2)}. O coeficiente ${N(a21, 2)} pertence à equação de x e serviria para prever x.` };
  } },
  { id: 'v-impulso', nivel: 4, gerar(rnd) {
    const a11 = ra(rnd, 0.2, 0.8, 2), a12 = ra(rnd, 0.1, 0.6, 2), a22 = ra(rnd, 0.1, 0.8, 2), r1 = a12, r2 = a11 * a12 + a12 * a22;
    return { p: `Num VAR(1) sem efeitos contemporâneos, yₜ = ${N(a11, 2)}·yₜ₋₁ + ${N(a12, 2)}·xₜ₋₁ + uₜ e xₜ = ${N(a22, 2)}·xₜ₋₁ + vₜ. Um choque de uma unidade em x no período 0 tem que efeito em y no período 2?`,
      o: numericas(r2, [r1, a12 * a12, a11 * a12], (v) => N(v, 3)),
      e: `No período 1, y responde ${N(a12, 2)} (pelo xₜ₋₁) e x vale ${N(a22, 2)}. No período 2, y = ${N(a11, 2)} × ${N(r1, 2)} + ${N(a12, 2)} × ${N(a22, 2)} = ${N(r2, 3)}: o choque passa por y e pela persistência do próprio x. É o elemento (y, x) da matriz dos coeficientes ao quadrado.` };
  } },
];

// ------------------------------------------------------------------ cointegração e VEC
const CRIT_TRACO = [29.80, 15.49, 3.84];
const VEC = [
  { id: 'c-tendencias', nivel: 2, gerar(rnd) {
    const k = ri(rnd, 2, 5), r = ri(rnd, 1, k - 1);
    return { p: `Num sistema de ${k} variáveis I(1) há ${r} ${r === 1 ? 'relação' : 'relações'} de cointegração. Quantas tendências estocásticas comuns tem o sistema?`,
      o: numericas(k - r, [r, k, k + r], (v) => I(v)),
      e: `Com k variáveis e r relações de cointegração, sobram k − r tendências estocásticas comuns: ${k} − ${r} = ${k - r}. Com r = 0 não há cointegração; o máximo é k − 1.` };
  } },
  { id: 'c-alfa', nivel: 3, gerar(rnd) {
    const a = -ra(rnd, 0.08, 0.6, 2), pct = -a * 100;
    return { p: `No VEC, o coeficiente de ajustamento da equação de Y ao desvio do equilíbrio é ${N(a, 2)}. O que significa?`,
      o: [`Corrige-se cerca de ${P(pct, 0)} do desvio em cada período`, `Corrige-se cerca de ${P(100 - pct, 0)} do desvio em cada período`, `Corrige-se cerca de ${P(pct / 100, 2)} do desvio em cada período`, 'O desvio aumenta em cada período: não há ajustamento'],
      e: `Um coeficiente negativo puxa Y de volta ao equilíbrio: em cada período corrige-se uma fracção ${N(-a, 2)}, isto é, ${P(pct, 0)}, do desvio do período anterior. Um coeficiente positivo afastaria Y do equilíbrio.` };
  } },
  { id: 'c-traco', nivel: 3, gerar(rnd) {
    const r = um(rnd, [0, 1, 2]);
    const st = CRIT_TRACO.map((c, i) => (i < r ? c * ra(rnd, 1.15, 2.2, 2) : c * ra(rnd, 0.25, 0.85, 2)));
    for (let i = 1; i < 3; i += 1) if (st[i] >= st[i - 1]) st[i] = st[i - 1] * 0.7;
    if (r > 0) for (let i = 0; i < r; i += 1) if (st[i] <= CRIT_TRACO[i]) return null;
    if (r < 3 && st[r] >= CRIT_TRACO[r]) return null;
    return { p: `No teste do traço de Johansen com três variáveis, as estatísticas são ${N(st[0], 2)} para r = 0, ${N(st[1], 2)} para r ≤ 1 e ${N(st[2], 2)} para r ≤ 2; os valores críticos a 5% são ${N(CRIT_TRACO[0], 2)}, ${N(CRIT_TRACO[1], 2)} e ${N(CRIT_TRACO[2], 2)}. Quantas relações de cointegração há?`,
      o: [0, 1, 2, 3].sort((a, b) => (a === r ? -1 : b === r ? 1 : a - b)).map((x) => `${x} ${x === 1 ? 'relação' : 'relações'}`),
      e: `Testa-se em sequência, a começar em r = 0, e pára-se na primeira hipótese que não se rejeita. ${r === 0 ? `Logo em r = 0, ${N(st[0], 2)} < ${N(CRIT_TRACO[0], 2)}: não há cointegração.` : `Rejeita-se até r ≤ ${r - 1}; em r ≤ ${r}, ${N(st[r], 2)} < ${N(CRIT_TRACO[r], 2)}: há ${r} ${r === 1 ? 'relação' : 'relações'}.`}` };
  } },
  { id: 'c-desequilibrio', nivel: 3, gerar(rnd) {
    const b0 = ra(rnd, 0.5, 4, 1), b1 = ra(rnd, 0.4, 1.6, 2), x = ra(rnd, 5, 20, 1), desv = um(rnd, [-1, 1]) * ra(rnd, 0.4, 3, 1);
    const y = Number((b0 + b1 * x + desv).toFixed(1)), e = y - (b0 + b1 * x), a = -ra(rnd, 0.1, 0.5, 2), dy = a * e;
    return { p: `A relação de longo prazo é y = ${N(b0, 1)} + ${N(b1, 2)}·x e o coeficiente de ajustamento de y é ${N(a, 2)}. Se no último período x = ${N(x, 1)} e y = ${N(y, 1)}, qual é a correcção esperada de y no período seguinte, só por via do desequilíbrio?`,
      o: numericas(dy, [-dy, e, a * y], (v) => N(v, 2)),
      e: `O equilíbrio seria ${N(b0 + b1 * x, 2)}; o desvio é ${N(y, 1)} − ${N(b0 + b1 * x, 2)} = ${N(e, 2)}. A correcção é α × desvio = ${N(a, 2)} × ${N(e, 2)} = ${N(dy, 2)}: y ${e > 0 ? 'desce' : 'sobe'} em direcção ao equilíbrio.` };
  } },
  { id: 'c-meia', nivel: 4, gerar(rnd) {
    const a = -ra(rnd, 0.06, 0.5, 2), h = Math.log(0.5) / Math.log(1 + a);
    return { p: `Num modelo de correcção de erros, o coeficiente de ajustamento é ${N(a, 2)}. Qual é a meia-vida de um desvio do equilíbrio, em períodos?`,
      o: numericas(h, [-1 / a, 2 * h, 1 + a], (v) => N(v, 1)),
      e: `Em cada período sobra (1 + α) = ${N(1 + a, 2)} do desvio. A meia-vida resolve (1 + α)^h = 0,5: h = ln(0,5)/ln(${N(1 + a, 2)}) = ${N(h, 1)} períodos.` };
  } },
  { id: 'c-eg', nivel: 4, gerar(rnd) {
    const cv = -3.34;
    let tau = ra(rnd, -5, -1.8, 2);
    if (Math.abs(tau - cv) < 0.12) tau -= 0.3;
    const coint = tau < cv;
    return { p: `No método de Engle e Granger com duas variáveis, o ADF dos resíduos da regressão de longo prazo dá τ = ${N(tau, 2)}. O valor crítico de Engle e Granger a 5% é −3,34 (o do ADF habitual seria −2,86). O que se conclui?`,
      o: coint ? ['Há cointegração: os resíduos são estacionários', 'Não há cointegração: os resíduos têm raiz unitária', 'Não há cointegração: τ é negativo', 'Nada se conclui sem o teste de Johansen']
        : ['Não há cointegração: os resíduos têm raiz unitária', 'Há cointegração: os resíduos são estacionários', 'Há cointegração: τ é menor do que −2,86', 'Nada se conclui sem o teste de Johansen'],
      e: `Os resíduos vêm de uma regressão estimada, que os torna «mais estacionários» do que seriam; por isso usam-se valores críticos mais negativos do que os do ADF. τ = ${N(tau, 2)} ${coint ? 'fica abaixo de −3,34: há cointegração' : 'não fica abaixo de −3,34: não há cointegração'}.` };
  } },
];

// ------------------------------------------------------------------ ARDL e NARDL
const LIMITES = { 1: [4.94, 5.73], 2: [3.79, 4.85], 3: [3.23, 4.35] };
const ARDL = [
  { id: 'a-cp', nivel: 2, gerar(rnd) {
    const a1 = ra(rnd, 0.2, 0.8, 2), b0 = ra(rnd, 0.1, 0.9, 2), b1 = ra(rnd, -0.4, 0.5, 2);
    if (Math.abs(b1) < 0.05) return null;
    return { p: `No ARDL(1,1) yₜ = c + ${N(a1, 2)}·yₜ₋₁ + ${N(b0, 2)}·xₜ ${sinal(b1)}·xₜ₋₁, qual é o efeito de uma subida de uma unidade em x sobre y no próprio período?`,
      o: numericas(b0, [b0 + b1, (b0 + b1) / (1 - a1), b1], (v) => N(v, 2)),
      e: `O multiplicador de impacto é o coeficiente de xₜ: ${N(b0, 2)}. O efeito de longo prazo junta os desfasamentos: (${N(b0, 2)} ${sinal(b1)})/(1 − ${N(a1, 2)}) = ${N((b0 + b1) / (1 - a1), 2)}.` };
  } },
  { id: 'a-lp', nivel: 3, gerar(rnd) {
    const a1 = ra(rnd, 0.2, 0.85, 2), b0 = ra(rnd, 0.1, 0.9, 2), b1 = ra(rnd, -0.3, 0.6, 2), th = (b0 + b1) / (1 - a1);
    if (Math.abs(b0 + b1) < 0.05) return null;
    return { p: `No ARDL(1,1) yₜ = c + ${N(a1, 2)}·yₜ₋₁ + ${N(b0, 2)}·xₜ ${sinal(b1)}·xₜ₋₁ + εₜ, qual é o coeficiente de longo prazo de x?`,
      o: numericas(th, [b0 + b1, b0 / (1 - a1), (b0 + b1) / (1 + a1)], (v) => N(v, 2)),
      e: `No equilíbrio, y e x ficam constantes: y(1 − ${N(a1, 2)}) = c + (${N(b0, 2)} ${sinal(b1)})x. O coeficiente de longo prazo é (b0 + b1)/(1 − a1) = ${N(b0 + b1, 2)}/${N(1 - a1, 2)} = ${N(th, 2)}.` };
  } },
  { id: 'a-ecm', nivel: 3, gerar(rnd) {
    const a1 = ra(rnd, 0.15, 0.9, 2);
    if (Math.abs(a1 - 0.5) < 0.03) return null;
    return { p: `Um ARDL tem como coeficiente de yₜ₋₁ o valor ${N(a1, 2)}. Na forma de correcção de erros, qual é o coeficiente do termo de correcção?`,
      o: numericas(a1 - 1, [1 - a1, a1, a1 + 1], (v) => N(v, 2)),
      e: `Reescrevendo o ARDL em diferenças, o termo de correcção tem coeficiente a1 − 1 = ${N(a1, 2)} − 1 = ${N(a1 - 1, 2)}. Tem de ser negativo (e maior do que −2) para haver regresso ao equilíbrio.` };
  } },
  { id: 'a-limites', nivel: 3, gerar(rnd) {
    const k = ri(rnd, 1, 3), [lo, hi] = LIMITES[k], zona = um(rnd, ['abaixo', 'entre', 'acima']);
    const F = zona === 'abaixo' ? ra(rnd, 0.8, lo - 0.25, 2) : zona === 'entre' ? ra(rnd, lo + 0.1, hi - 0.1, 2) : ra(rnd, hi + 0.25, hi + 6, 2);
    const leit = { acima: 'Há relação de longo prazo, seja a ordem I(0) ou I(1)', abaixo: 'Não há relação de longo prazo', entre: 'Inconclusivo: depende da ordem de integração' };
    return { p: `No teste de limites de Pesaran, Shin e Smith, com ${k} ${k === 1 ? 'explicativa' : 'explicativas'}, F = ${N(F, 2)}. Os valores críticos a 5% são ${N(lo, 2)} para I(0) e ${N(hi, 2)} para I(1). Qual é a conclusão?`,
      o: [leit[zona], ...Object.values(leit).filter((x) => x !== leit[zona]), 'Há relação de longo prazo só se as séries forem I(2)'],
      e: `Acima do limite superior há relação de longo prazo, seja qual for a ordem de integração (até 1); abaixo do inferior, não há; entre os dois, a conclusão depende de as séries serem I(0) ou I(1). F = ${N(F, 2)} fica ${zona === 'acima' ? 'acima de ' + N(hi, 2) : zona === 'abaixo' ? 'abaixo de ' + N(lo, 2) : 'entre os dois limites'}.` };
  } },
  { id: 'a-nardl', nivel: 4, gerar(rnd) {
    const bp = ra(rnd, 0.3, 1.1, 2), bn = ra(rnd, 0.05, 0.9, 2);
    if (Math.abs(bp - bn) < 0.1) return null;
    const d = um(rnd, [5, 10, 20]), efeito = -bn * d;
    return { p: `Num NARDL, o coeficiente de longo prazo das subidas de x é ${N(bp, 2)} e o das descidas é ${N(bn, 2)}, ambos com as variáveis em logaritmos. Qual é o efeito de longo prazo, em y, de uma descida de ${d}% em x?`,
      o: numericas(efeito, [-bp * d, bn * d, -(bp + bn) / 2 * d], (v) => P(v, 1)),
      e: `A descida usa o coeficiente das descidas: ${N(bn, 2)} × (−${d}%) = ${P(efeito, 1)}. Uma subida de ${d}% teria um efeito de ${P(bp * d, 1)}: é esta diferença que o NARDL testa como assimetria.` };
  } },
  { id: 'a-dinamico', nivel: 4, gerar(rnd) {
    const a1 = ra(rnd, 0.2, 0.8, 2), b0 = ra(rnd, 0.1, 0.8, 2), b1 = ra(rnd, -0.3, 0.5, 2), m1 = a1 * b0 + b1, acum = b0 + m1;
    return { p: `No ARDL(1,1) yₜ = c + ${N(a1, 2)}·yₜ₋₁ + ${N(b0, 2)}·xₜ ${sinal(b1)}·xₜ₋₁, x sobe uma unidade de forma permanente. Qual é o efeito acumulado em y ao fim de um período (o do próprio período mais o do seguinte)?`,
      o: numericas(acum, [b0 + b1, b0, (b0 + b1) / (1 - a1)], (v) => N(v, 3)),
      e: `No próprio período, y sobe ${N(b0, 2)}. No seguinte, soma-se a persistência de y, ${N(a1, 2)} × ${N(b0, 2)}, e o efeito desfasado, ${N(b1, 2)}: ${N(m1, 3)}. O acumulado é ${N(b0, 2)} + ${N(m1, 3)} = ${N(acum, 3)}, a caminho do efeito de longo prazo, ${N((b0 + b1) / (1 - a1), 3)}.` };
  } },
];

// ------------------------------------------------------------------ ARCH e GARCH
const ARCH = [
  { id: 'g-pers', nivel: 2, gerar(rnd) {
    const a = ra(rnd, 0.03, 0.2, 2), b = ra(rnd, 0.6, 0.95 - a, 2);
    return { p: `Num GARCH(1,1), σ²ₜ = ω + ${N(a, 2)}·ε²ₜ₋₁ + ${N(b, 2)}·σ²ₜ₋₁. Qual é a persistência da volatilidade?`,
      o: numericas(a + b, [a * b, b - a, 1 - a - b], (v) => N(v, 2)),
      e: `A persistência é α + β = ${N(a, 2)} + ${N(b, 2)} = ${N(a + b, 2)}. Perto de 1, os choques na volatilidade demoram muito a dissipar-se; tem de ser menor do que 1 para a variância de longo prazo existir.` };
  } },
  { id: 'g-lm', nivel: 2, gerar(rnd) {
    const q = ri(rnd, 1, 5), T = ri(rnd, 100, 400), qc = qCrit(q), lmA = um(rnd, [ra(rnd, 0.3, 0.8, 2) * qc, ra(rnd, 1.4, 4, 2) * qc]);
    const r2 = Number((lmA / T).toFixed(3)), lm = T * r2, rej = lm > qc;
    const f = (v, r) => `LM = ${N(v, 2)}: ${r ? 'há efeitos ARCH' : 'não há efeitos ARCH'}`;
    return { p: `No teste ARCH-LM com ${q} ${q === 1 ? 'desfasamento' : 'desfasamentos'}, a regressão auxiliar dos resíduos ao quadrado, com ${T} observações, tem R² = ${N(r2, 3)}. O valor crítico do qui-quadrado com ${q} ${q === 1 ? 'grau' : 'graus'} de liberdade a 5% é ${N(qc, 2)}. Qual é a conclusão?`,
      o: [f(lm, rej), f(lm, !rej), f(r2 * 100, r2 * 100 > qc), f(lm / q, lm / q > qc ? !rej : rej)],
      e: `LM = T × R² = ${T} × ${N(r2, 3)} = ${N(lm, 2)}. ${rej ? 'Excede' : 'Não excede'} o valor crítico: ${rej ? 'a volatilidade agrupa-se no tempo e um modelo ARCH ou GARCH faz sentido' : 'não há sinal de volatilidade condicional'}.` };
  } },
  { id: 'g-incond', nivel: 3, gerar(rnd) {
    const w = ra(rnd, 0.02, 0.4, 2), a = ra(rnd, 0.04, 0.2, 2), b = ra(rnd, 0.55, 0.93 - a, 2), v = w / (1 - a - b);
    return { p: `Num GARCH(1,1) com ω = ${N(w, 2)}, α = ${N(a, 2)} e β = ${N(b, 2)}, qual é a variância de longo prazo (incondicional)?`,
      o: numericas(v, [w / (1 - a), w / (a + b), w * (1 - a - b)], (v2) => N(v2, 3)),
      e: `A variância incondicional é ω / (1 − α − β) = ${N(w, 2)} / ${N(1 - a - b, 2)} = ${N(v, 3)}, o valor para onde a variância condicional tende quando não há choques.` };
  } },
  { id: 'g-cond', nivel: 3, gerar(rnd) {
    const w = ra(rnd, 0.05, 0.5, 2), a = ra(rnd, 0.05, 0.2, 2), b = ra(rnd, 0.6, 0.9 - a, 2), e = um(rnd, [-1, 1]) * ra(rnd, 0.5, 4, 1), s2 = ra(rnd, 0.5, 6, 2);
    const v = w + a * e * e + b * s2;
    return { p: `Num GARCH(1,1), σ²ₜ = ${N(w, 2)} + ${N(a, 2)}·ε²ₜ₋₁ + ${N(b, 2)}·σ²ₜ₋₁. Se ontem o choque foi ε = ${N(e, 1)} e a variância condicional era ${N(s2, 2)}, qual é a variância de hoje?`,
      o: numericas(v, [w + a * e + b * s2, w + a * e * e, w + (a + b) * s2], (v2) => N(v2, 3)),
      e: `σ²ₜ = ${N(w, 2)} + ${N(a, 2)} × ${N(e * e, 2)} + ${N(b, 2)} × ${N(s2, 2)} = ${N(v, 3)}. O choque entra ao quadrado: o sinal não conta no GARCH simétrico.` };
  } },
  { id: 'g-anual', nivel: 3, gerar(rnd) {
    const freq = um(rnd, [['mensal', 12], ['diário', 252]]), s = ra(rnd, freq[1] === 12 ? 1.5 : 0.4, freq[1] === 12 ? 6 : 2.5, 2), an = s * Math.sqrt(freq[1]);
    return { p: `O desvio-padrão ${freq[0]} dos rendimentos de um activo é ${P(s, 2)}. Supondo rendimentos independentes, qual é a volatilidade anualizada${freq[1] === 252 ? ', com 252 dias úteis' : ''}?`,
      o: numericas(an, [s * freq[1], s, s * Math.sqrt(freq[1] / 2)], (v) => P(v, 1)),
      e: `As variâncias somam-se no tempo, por isso o desvio-padrão cresce com a raiz do número de períodos: ${P(s, 2)} × √${freq[1]} = ${P(an, 1)}. Multiplicar por ${freq[1]} seria anualizar a variância, não o desvio-padrão.` };
  } },
  { id: 'g-meia', nivel: 4, gerar(rnd) {
    const p = ra(rnd, 0.8, 0.99, 2), h = Math.log(0.5) / Math.log(p);
    return { p: `Num GARCH(1,1) com persistência α + β = ${N(p, 2)}, qual é a meia-vida de um choque na volatilidade, em períodos?`,
      o: numericas(h, [1 / (1 - p), 2 * h, p], (v) => N(v, 1)),
      e: `O desvio da variância face ao seu valor de longo prazo diminui à razão α + β por período. A meia-vida é ln(0,5)/ln(${N(p, 2)}) = ${N(h, 1)} períodos.` };
  } },
  { id: 'g-gjr', nivel: 4, gerar(rnd) {
    const w = ra(rnd, 0.05, 0.3, 2), a = ra(rnd, 0.02, 0.1, 2), g = ra(rnd, 0.05, 0.2, 2), b = ra(rnd, 0.6, 0.85, 2), e = -ra(rnd, 1, 3.5, 1), s2 = ra(rnd, 0.8, 4, 2);
    const v = w + (a + g) * e * e + b * s2;
    return { p: `Num GJR-GARCH, σ²ₜ = ${N(w, 2)} + (${N(a, 2)} + ${N(g, 2)}·Iₜ₋₁)·ε²ₜ₋₁ + ${N(b, 2)}·σ²ₜ₋₁, onde I vale 1 quando o choque é negativo. Depois de um choque ε = ${N(e, 1)} e com σ²ₜ₋₁ = ${N(s2, 2)}, qual é a variância condicional?`,
      o: numericas(v, [w + a * e * e + b * s2, w + (a + g) * e + b * s2, w + g * e * e + b * s2], (v2) => N(v2, 3)),
      e: `O choque é negativo, por isso I = 1 e o coeficiente é ${N(a, 2)} + ${N(g, 2)} = ${N(a + g, 2)}: σ² = ${N(w, 2)} + ${N(a + g, 2)} × ${N(e * e, 2)} + ${N(b, 2)} × ${N(s2, 2)} = ${N(v, 3)}. Um choque positivo do mesmo tamanho daria ${N(w + a * e * e + b * s2, 3)}: é o efeito de alavanca.` };
  } },
];

// ------------------------------------------------------------------ ciclo, hiato e quebras
const CICLO = [
  { id: 'h-hiato', nivel: 2, gerar(rnd) {
    const yp = ri(rnd, 800, 4000), gap = um(rnd, [-1, 1]) * ra(rnd, 0.5, 6, 1), y = Math.round(yp * (1 + gap / 100)), h = (y - yp) / yp * 100;
    return { p: `O PIB efectivo é ${I(y)} e o PIB potencial estimado é ${I(yp)}, ambos a preços constantes. Qual é o hiato do produto?`,
      o: numericas(h, [(y - yp) / y * 100, (yp - y) / yp * 100, (y - yp) / yp], (v) => P(v, 2)),
      e: `O hiato é a diferença em percentagem do potencial: (${I(y)} − ${I(yp)}) / ${I(yp)} × 100 = ${P(h, 2)}. ${h > 0 ? 'Positivo: a economia produz acima do potencial, com pressão sobre os preços.' : 'Negativo: há capacidade por usar.'}` };
  } },
  { id: 'h-lambda', nivel: 2, gerar(rnd) {
    const [freq, l, outros] = um(rnd, [['anuais', 100, [1600, 14400, 10]], ['trimestrais', 1600, [100, 14400, 400]], ['mensais', 14400, [1600, 100, 6.25]]]);
    const f = (v) => (Number.isInteger(v) ? I(v) : N(v, 2));
    return { p: `Que valor de λ se usa habitualmente no filtro de Hodrick e Prescott para dados ${freq}?`,
      o: [f(l), ...outros.map(f)],
      e: `Os valores habituais são ${I(100)} para dados anuais, ${I(1600)} para trimestrais e ${I(14400)} para mensais. Ravn e Uhlig propuseram ajustar λ à quarta potência da razão das frequências: 6,25 nos anuais e ${I(129600)} nos mensais.` };
  } },
  { id: 'h-potencial', nivel: 3, gerar(rnd) {
    const y = ri(rnd, 900, 4500), gap = um(rnd, [-1, 1]) * ra(rnd, 0.8, 5, 1), yp = y / (1 + gap / 100);
    return { p: `O PIB efectivo é ${I(y)} e o hiato do produto, medido em percentagem do potencial, é ${P(gap, 1)}. Qual é o PIB potencial?`,
      o: numericas(yp, [y / (1 - gap / 100), y + gap, y * (1 + gap / 100)], (v) => N(v, 1)),
      e: `Se o hiato é (Y − Y*)/Y*, então Y = Y* × (1 + hiato) e Y* = ${I(y)} / ${N(1 + gap / 100, 3)} = ${N(yp, 1)}. Dividir por (1 − hiato) trocaria o sinal do hiato.` };
  } },
  { id: 'h-hamilton', nivel: 3, gerar(rnd) {
    const [freq, h, p] = um(rnd, [['trimestrais', 8, 4], ['mensais', 24, 12], ['anuais', 2, 1]]);
    const fs = (hh, pp) => `h = ${hh} e p = ${pp}`;
    const o = [fs(h, p), fs(p, h), fs(h / 2, p), fs(h * 2, p * 2)];
    return { p: `No filtro de Hamilton, a componente cíclica é o erro de prever o valor com dois anos de antecedência, a partir de um ano de valores. Para dados ${freq}, que horizonte h e que número de desfasamentos p se usam?`,
      o, e: freq === 'trimestrais' ? 'Dois anos de antecedência são 8 trimestres e um ano de valores são 4: h = 8 e p = 4, a proposta de Hamilton (2018) para dados trimestrais.'
        : `Hamilton (2018) propôs h = 8 e p = 4 para dados trimestrais. Com dados ${freq}, os mesmos dois anos de antecedência e um ano de valores dão ${fs(h, p)}.` };
  } },
  { id: 'q-aparar', nivel: 3, gerar(rnd) {
    const T = ri(rnd, 40, 160), ap = um(rnd, [0.1, 0.15, 0.2]), min = Math.floor(T * ap);
    return { p: `No teste de quebras de Bai e Perron com ${T} observações, apara-se ${P(ap * 100, 0)} da amostra. Qual é o número mínimo de observações em cada regime?`,
      o: numericas(min, [Math.floor(T * ap / 2), Math.floor(T * ap * 2), Math.round(T / (ap * 100))], (v) => I(v)),
      e: `A parte aparada define o tamanho mínimo de cada regime: ${P(ap * 100, 0)} de ${T} = ${I(min)} observações. Sem esse mínimo, uma quebra perto das pontas seria estimada com muito poucos dados.` };
  } },
  { id: 'q-chow', nivel: 4, gerar(rnd) {
    const n1 = ri(rnd, 15, 50), n2 = ri(rnd, 15, 50), k = ri(rnd, 2, 4), s1 = ra(rnd, 20, 120, 1), s2 = ra(rnd, 20, 120, 1), fc = fCrit(k, n1 + n2 - 2 * k);
    const alvo = um(rnd, [ra(rnd, 0.3, 0.8, 2) * fc, ra(rnd, 1.4, 3.5, 2) * fc]);
    const sr = Number(((s1 + s2) * (1 + alvo * k / (n1 + n2 - 2 * k))).toFixed(1)), F = ((sr - s1 - s2) / k) / ((s1 + s2) / (n1 + n2 - 2 * k)), rej = F > fc;
    const f = (v, r) => `F = ${N(v, 2)}: ${r ? 'há quebra na data testada' : 'não há quebra na data testada'}`;
    return { p: `No teste de Chow, a regressão (${k} coeficientes) na amostra toda tem SQR = ${N(sr, 1)}; antes da data tem SQR = ${N(s1, 1)} com ${n1} observações e depois tem SQR = ${N(s2, 1)} com ${n2}. O valor crítico F(${k}, ${n1 + n2 - 2 * k}) a 5% é ${N(fc, 2)}. Qual é a conclusão?`,
      o: [f(F, rej), f(F, !rej), f((sr - s1 - s2) / (s1 + s2), (sr - s1 - s2) / (s1 + s2) > fc), f(F * k, F * k > fc ? !rej : rej)],
      e: `F = ((SQR − SQR1 − SQR2)/k) / ((SQR1 + SQR2)/(n1 + n2 − 2k)) = ((${N(sr, 1)} − ${N(s1 + s2, 1)})/${k}) / (${N(s1 + s2, 1)}/${n1 + n2 - 2 * k}) = ${N(F, 2)}. ${rej ? 'Excede o valor crítico: os coeficientes mudam na data' : 'Não excede o valor crítico: não há sinal de mudança na data'}.` };
  } },
];

// ------------------------------------------------------------------ componentes principais e agrupamentos
const MULTIVARIADA = [
  { id: 'm-var', nivel: 2, gerar(rnd) {
    const k = ri(rnd, 4, 6), l = Array.from({ length: k }, () => ra(rnd, 0.1, 3, 2)).sort((a, b) => b - a), esc = k / soma(l), lam = l.map((v) => Number((v * esc).toFixed(2)));
    lam[0] = Number((k - soma(lam.slice(1))).toFixed(2));
    if (lam[0] < lam[1]) return null;
    const pc = lam[0] / soma(lam) * 100;
    return { p: `Numa análise de componentes principais com ${k} variáveis padronizadas, os valores próprios são ${lista(lam, (v) => N(v, 2))}. Que percentagem da variância explica a primeira componente?`,
      o: numericas(pc, [lam[0] * 10, (lam[0] + lam[1]) / soma(lam) * 100, lam[0] / k * 50], (v) => P(v, 1)),
      e: `Com variáveis padronizadas, a variância total é o número de variáveis, ${k} (a soma dos valores próprios). A primeira componente explica ${N(lam[0], 2)} / ${k} = ${P(pc, 1)}.` };
  } },
  { id: 'm-kaiser', nivel: 2, gerar(rnd) {
    const k = ri(rnd, 5, 7), l = Array.from({ length: k }, () => ra(rnd, 0.1, 2.6, 2)).sort((a, b) => b - a);
    if (l.some((v) => Math.abs(v - 1) < 0.06)) return null;
    const n = l.filter((v) => v > 1).length;
    if (!n) return null;
    return { p: `Os valores próprios de uma análise de componentes principais com variáveis padronizadas são ${lista(l, (v) => N(v, 2))}. Quantas componentes se retêm pelo critério de Kaiser?`,
      o: numericas(n, [n + 1, Math.max(1, n - 1) === n ? n + 2 : n - 1, k], (v) => I(v)),
      e: `O critério de Kaiser retém as componentes com valor próprio maior do que 1, isto é, as que explicam mais do que uma variável original: ${n}.` };
  } },
  { id: 'm-dist', nivel: 3, gerar(rnd) {
    const a = [ri(rnd, 0, 10), ri(rnd, 0, 10)], b = [ri(rnd, 0, 10), ri(rnd, 0, 10)];
    const dx = a[0] - b[0], dy = a[1] - b[1];
    if (!dx || !dy) return null;
    const d = Math.sqrt(dx * dx + dy * dy);
    return { p: `Qual é a distância euclidiana entre os pontos (${a[0]}; ${a[1]}) e (${b[0]}; ${b[1]})?`,
      o: numericas(d, [Math.abs(dx) + Math.abs(dy), dx * dx + dy * dy, Math.max(Math.abs(dx), Math.abs(dy))], (v) => N(v, 2)),
      e: `d = √((${a[0]} − ${b[0]})² + (${a[1]} − ${b[1]})²) = √${dx * dx + dy * dy} = ${N(d, 2)}. A distância de Manhattan, a soma das diferenças absolutas, seria ${Math.abs(dx) + Math.abs(dy)}.` };
  } },
  { id: 'm-centroide', nivel: 3, gerar(rnd) {
    const pts = Array.from({ length: 3 }, () => [ri(rnd, 0, 12), ri(rnd, 0, 12)]), cx = media(pts.map((p) => p[0])), cy = media(pts.map((p) => p[1]));
    const f = (x, y) => `(${N(x, 2)}; ${N(y, 2)})`;
    const o = [f(cx, cy), f(cy, cx), f(Math.max(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[1]))), f(soma(pts.map((p) => p[0])) / 2, soma(pts.map((p) => p[1])) / 2)];
    if (!unicas(o)) return null;
    return { p: `No algoritmo das k-médias, um grupo ficou com os pontos ${pts.map((p) => `(${p[0]}; ${p[1]})`).join(', ')}. Qual é o novo centróide do grupo?`,
      o, e: `O centróide é a média de cada coordenada: x = ${N(cx, 2)} e y = ${N(cy, 2)}. As k-médias alternam entre atribuir cada ponto ao centróide mais próximo e recalcular os centróides, até nada mudar.` };
  } },
  { id: 'm-silhueta', nivel: 4, gerar(rnd) {
    const a = ra(rnd, 0.5, 4, 2), b = ra(rnd, 0.5, 5, 2);
    if (Math.abs(a - b) < 0.1) return null;
    const s = (b - a) / Math.max(a, b);
    return { p: `Uma observação está, em média, à distância ${N(a, 2)} dos pontos do seu grupo e ${N(b, 2)} dos pontos do grupo vizinho mais próximo. Qual é o seu coeficiente de silhueta?`,
      o: numericas(s, [(a - b) / Math.max(a, b), b - a, a / b], (v) => N(v, 2)),
      e: `s = (b − a) / max(a, b) = (${N(b, 2)} − ${N(a, 2)}) / ${N(Math.max(a, b), 2)} = ${N(s, 2)}. ${s > 0 ? 'Positivo: a observação está mais perto do seu grupo do que do vizinho.' : 'Negativo: a observação estaria melhor no grupo vizinho.'}` };
  } },
  { id: 'm-carga', nivel: 4, gerar(rnd) {
    const lam = ra(rnd, 1.2, 3.5, 2), v = um(rnd, [-1, 1]) * ra(rnd, 0.2, 0.7, 2), c = v * Math.sqrt(lam);
    if (Math.abs(c) >= 1) return null;
    return { p: `A primeira componente principal, de variáveis padronizadas, tem valor próprio ${N(lam, 2)}, e o peso de uma variável no vector próprio é ${N(v, 2)}. Qual é a correlação dessa variável com a componente (a carga)?`,
      o: numericas(c, [v * lam, v / Math.sqrt(lam), v * v * lam], (v2) => N(v2, 3)),
      e: `Com variáveis padronizadas, a carga é o peso do vector próprio vezes a raiz do valor próprio: ${N(v, 2)} × √${N(lam, 2)} = ${N(c, 3)}. O seu quadrado é a parte da variância da variável que a componente explica.` };
  } },
];

export const CALCULOS = {
  descritiva: DESCRITIVA, inferencia: INFERENCIA, regressao: REGRESSAO, binario: BINARIO, painel: PAINEL, previsao: PREVISAO,
  raiz: RAIZ, var: VAR, vec: VEC, ardl: ARDL, arch: ARCH, ciclo: CICLO, multivariada: MULTIVARIADA,
};

// Gera uma pergunta com o gerador «g»; tenta outra vez quando os números sorteados não servem.
// Conceito de cada tipo de cálculo, para o fim do jogo dizer que temas rever; o segundo valor é o manual, quando não é o do percurso.
export const CONCEITOS = {
  'd-media': ["Medidas de tendência central"],
  'd-z': ["Padronização e valores z"],
  'd-desvio': ["Medidas de dispersão"],
  'd-cv': ["Medidas de dispersão"],
  'd-tukey': ["Quartis e valores atípicos"],
  'd-cagr': ["Taxas de crescimento e números-índice"],
  'd-correlacao': ["Correlação"],
  'i-ep': ["Erro-padrão e distribuição amostral"],
  'i-ic': ["Intervalos de confiança"],
  'i-t': ["Teste t"],
  'i-proporcao': ["Proporções"],
  'i-amostra': ["Tamanho da amostra"],
  'i-dif': ["Teste t"],
  'i-esperada': ["Qui-quadrado e independência"],
  'r-previsao': ["Interpretação dos coeficientes"],
  'r-loglog': ["Forma funcional e logaritmos"],
  'r-t': ["Testes t e F dos coeficientes"],
  'r-r2': ["R² e R² ajustado"],
  'r-semilog': ["Forma funcional e logaritmos"],
  'r-dw': ["Autocorrelação dos resíduos"],
  'r-r2aj': ["R² e R² ajustado"],
  'r-f': ["Testes t e F dos coeficientes"],
  'r-vif': ["Multicolinearidade"],
  'b-or': ["Razão de chances"],
  'b-prob': ["Logit e probit: especificação"],
  'b-confusao': ["Avaliação e classificação"],
  'b-em': ["Efeitos marginais"],
  'b-mcfadden': ["Avaliação e classificação"],
  'b-lr': ["Máxima verosimilhança"],
  'p-obs': ["Estrutura dos dados em painel"],
  'p-dentro': ["Efeitos fixos"],
  'p-hausman': ["Teste de Hausman"],
  'p-gl': ["Efeitos fixos"],
  'p-rho': ["Efeitos aleatórios"],
  'p-lsdv': ["Efeitos fixos"],
  'p-theta': ["Efeitos aleatórios"],
  'f-mm': ["Médias móveis", "medias-moveis"],
  'f-ses': ["Alisamento exponencial e Holt-Winters", "alisamento-exponencial"],
  'f-erros': ["Medidas de erro de previsão", "comparar-previsoes"],
  'f-holt': ["Alisamento exponencial e Holt-Winters", "alisamento-exponencial"],
  'f-dif': ["Modelos ARIMA"],
  'f-ar1': ["Modelos ARIMA"],
  'f-meia': ["Modelos ARIMA"],
  'u-adf': ["Teste ADF"],
  'u-kpss': ["Teste KPSS"],
  'u-ordem': ["Ordem de integração"],
  'u-tau': ["Teste ADF"],
  'u-ar2': ["Estacionariedade"],
  'u-rho': ["Teste ADF"],
  'u-passeio': ["Tendência estocástica e determinística"],
  'v-lag': ["Escolha dos desfasamentos"],
  'v-param': ["Especificação e dimensão do VAR"],
  'v-estab': ["Estabilidade do VAR"],
  'v-granger': ["Causalidade de Granger"],
  'v-obs': ["Especificação e dimensão do VAR"],
  'v-prev': ["Especificação e dimensão do VAR"],
  'v-impulso': ["Funções impulso-resposta"],
  'c-tendencias': ["Teste de Johansen"],
  'c-alfa': ["Velocidade de ajustamento"],
  'c-traco': ["Teste de Johansen"],
  'c-desequilibrio': ["Relação de longo prazo"],
  'c-meia': ["Velocidade de ajustamento"],
  'c-eg': ["Método de Engle e Granger"],
  'a-cp': ["Efeitos de curto e de longo prazo"],
  'a-lp': ["Efeitos de curto e de longo prazo"],
  'a-ecm': ["Termo de correcção de erros"],
  'a-limites': ["Teste de limites"],
  'a-nardl': ["NARDL e assimetrias"],
  'a-dinamico': ["Multiplicadores dinâmicos"],
  'g-pers': ["Persistência e meia-vida da volatilidade"],
  'g-lm': ["Efeitos ARCH e testes"],
  'g-incond': ["Variância incondicional"],
  'g-cond': ["Modelo GARCH(1,1)"],
  'g-anual': ["Modelo GARCH(1,1)"],
  'g-meia': ["Persistência e meia-vida da volatilidade"],
  'g-gjr': ["GARCH assimétrico"],
  'h-hiato': ["Hiato do produto e PIB potencial"],
  'h-lambda': ["Filtro de Hodrick e Prescott"],
  'h-potencial': ["Hiato do produto e PIB potencial"],
  'h-hamilton': ["Filtro de Hamilton"],
  'q-aparar': ["Quebras estruturais", "quebras-estruturais"],
  'q-chow': ["Quebras estruturais", "quebras-estruturais"],
  'm-var': ["Valores próprios e variância explicada"],
  'm-kaiser': ["Valores próprios e variância explicada"],
  'm-dist': ["Distâncias e padronização"],
  'm-centroide': ["k-médias"],
  'm-silhueta': ["Escolha do número de grupos"],
  'm-carga': ["Cargas, rotação e scores"],
};

export function gerarCalculo(g, rnd) {
  for (let i = 0; i < 12; i += 1) {
    let q = null;
    try { q = g.gerar(rnd); } catch { q = null; }
    if (q && Array.isArray(q.o) && unicas(q.o) && q.o.every((x) => typeof x === 'string' && x && !/NaN|Infinity|undefined/.test(x)) && !/NaN|Infinity|undefined/.test(q.p + q.e)) {
      const [c, mn] = CONCEITOS[g.id] || [q.c || null, q.mn || null];
      return { ...q, nivel: g.nivel, gid: g.id, c, mn };
    }
  }
  return null;
}
