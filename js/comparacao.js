// Comparação dos resultados com os estudos da base: cada resultado dá relações direccionais entre temas
// (de → para, com sinal), que se confrontam com o campo «relacoes» dos estudos (data/estudos.json).
// Serve a secção «Apresentação e discussão dos resultados» do relatório.
import { temasDe, citacao } from './estudos.js';

const ALFA = 0.05;
const ONDE = {
  Angola: 'para Angola', 'África Subsariana': 'para a África Subsariana', 'Exportadores de petróleo': 'para países exportadores de petróleo',
  'Economias avançadas': 'para economias avançadas', Global: 'numa amostra internacional', Teoria: 'no plano teórico',
  'Países em desenvolvimento': 'para países em desenvolvimento', África: 'para países africanos',
};
export const ondeEstudo = (e) => ONDE[e.regiao] || (e.geografia ? `para ${e.geografia}` : '');

function lista(itens, conj = 'e') {
  const a = itens.filter(Boolean);
  if (a.length <= 1) return a.join('');
  return `${a.slice(0, -1).join(a.some((x) => x.includes(',')) ? '; ' : ', ')}${a.some((x) => x.includes(',')) ? ';' : ''} ${conj} ${a[a.length - 1]}`;
}

// Relações estimadas num resultado. nomeVar(v) dá o nome legível; textoVar(v) o nome e o rótulo, para as expressões regulares.
export function achadosDoResultado(r, colunas, rotulos) {
  const e = r.especificacao || {};
  const f = r.factos || {};
  const out = [];
  const temas = (v) => temasDe([v], colunas, rotulos);
  const add = (vDe, vPara, sinal, tipo, p, extra = {}) => {
    for (const a of temas(vDe)) for (const b of temas(vPara)) if (a !== b) out.push({ de: a, para: b, sinal, tipo, p, vDe, vPara, ...extra });
  };
  const sinal = (c, p) => (p < ALFA ? (c > 0 ? '+' : '-') : '0');
  if (r.tipo === 'mqo' || r.tipo === 'painel') {
    for (const x of e.xs || []) {
      const c = f[`coef.${x}`], p = f[`p.${x}`];
      if (typeof c === 'number' && typeof p === 'number') add(x, e.y, sinal(c, p), 'efeito', p);
    }
  } else if (r.tipo === 'binario') {
    const inv = e.evento && ['<', '<='].includes(e.evento.op) ? -1 : 1;
    for (const x of e.xs || []) {
      const c = f[`efeito_marginal.${x}`], p = f[`efeito_marginal_p.${x}`];
      if (typeof c === 'number' && typeof p === 'number') add(x, e.y, sinal(c * inv, p), 'efeito', p);
    }
  } else if (r.tipo === 'var' || r.tipo === 'vec') {
    const vs = e.variaveis || [];
    for (const c of vs) for (const ef of vs) {
      if (c === ef) continue;
      const ty = f[`granger_ty_p.${c}.${ef}`];
      const p = typeof ty === 'number' ? ty : f[`granger_p.${c}.${ef}`];
      if (typeof p === 'number') add(c, ef, p < ALFA ? 'causa' : '0', 'causalidade', p, { ty: typeof ty === 'number' });
    }
    if (r.tipo === 'vec' && vs.length) {
      for (const v of vs.slice(1)) {
        const b = f[`beta.1.${v}`], p = f[`beta_p.1.${v}`];
        if (typeof b === 'number' && typeof p === 'number') add(v, vs[0], sinal(-b, p), 'longo_prazo', p);
      }
    }
  } else if (r.tipo === 'ardl' && e.decisao !== 'sem') {
    // relação de longo prazo do ARDL; numa variável assimétrica, conta o efeito das subidas
    for (const x of e.xs || []) {
      const c = typeof f[`lr.${x}`] === 'number' ? f[`lr.${x}`] : f[`lr.${x}⁺`];
      const p = typeof f[`lr_p.${x}`] === 'number' ? f[`lr_p.${x}`] : f[`lr_p.${x}⁺`];
      if (typeof c === 'number' && typeof p === 'number') add(x, e.y, sinal(c, p), 'longo_prazo', p);
    }
  }
  // As correlações da estatística descritiva ficam de fora: misturam níveis e taxas e não controlam outras variáveis,
  // pelo que a comparação com as conclusões de modelos seria enganadora.
  // uma relação por par de temas e tipo: fica a mais significativa
  const chave = (a) => `${a.de}|${a.para}|${a.tipo}`;
  const melhor = new Map();
  for (const a of out) if (!melhor.has(chave(a)) || a.p < melhor.get(chave(a)).p) melhor.set(chave(a), a);
  return [...melhor.values()];
}

function compativel(rel, a, textoVar) {
  const mesmo = rel.de === a.de && rel.para === a.para;
  const simetrico = rel.tipo === 'associacao' || a.tipo === 'associacao';
  const inverso = simetrico && rel.de === a.para && rel.para === a.de;
  if (!mesmo && !inverso) return false;
  const vDe = mesmo ? a.vDe : a.vPara, vPara = mesmo ? a.vPara : a.vDe;
  if (rel.re_de && !new RegExp(rel.re_de, 'i').test(textoVar(vDe))) return false;
  if (rel.re_para && !new RegExp(rel.re_para, 'i').test(textoVar(vPara))) return false;
  // índices de câmbio efectivo sobem quando a moeda se aprecia: o sinal não é comparável com o câmbio em moeda nacional por divisa
  const vCambio = rel.de === 'cambio' ? vDe : rel.para === 'cambio' ? vPara : null;
  if (vCambio && /efectiv|effective|reer|itcer/i.test(textoVar(vCambio))) return false;
  return true;
}

function veredicto(rel, a) {
  if (a.tipo === 'causalidade') {
    if (a.sinal === 'causa') return rel.sinal === '0' ? 'diverge' : 'confirma';
    return rel.sinal === '0' ? 'confirma' : 'nao_confirma';
  }
  if (rel.sinal === 'nl') return a.sinal === '0' ? 'nao_confirma' : 'matiza';
  if (a.sinal === '0') return rel.sinal === '0' ? 'confirma' : 'nao_confirma';
  if (rel.sinal === '0') return 'diverge';
  return rel.sinal === a.sinal ? 'confirma' : 'contraria';
}

// Para cada relação estimada, os estudos que estudaram a mesma relação e o veredicto da comparação.
export function compararComEstudos(achados, estudos, textoVar) {
  const out = [];
  for (const a of achados) {
    const casos = [];
    for (const e of estudos) {
      for (const rel of e.relacoes || []) {
        if (compativel(rel, a, textoVar)) { casos.push({ e, rel, v: veredicto(rel, a) }); break; }
      }
    }
    if (casos.length) {
      const peso = (c) => (c.e.regiao === 'Angola' ? 0 : ['África Subsariana', 'Exportadores de petróleo', 'África', 'Países em desenvolvimento'].includes(c.e.regiao) ? 1 : 2);
      casos.sort((x, y) => peso(x) - peso(y) || y.e.ano - x.e.ano);
      out.push({ a, casos: casos.slice(0, 5) });
    }
  }
  return out;
}

const SIN = { '+': 'positivo', '-': 'negativo' };
const CONTR = { de: { o: 'do', a: 'da', os: 'dos', as: 'das' } };
function descreverAchado(a, nomeVar) {
  const de = nomeVar(a.vDe), para = nomeVar(a.vPara);
  const contr = (prep, n) => {
    const m = /^(o|a|os|as) (.*)$/.exec(n);
    return m && CONTR[prep] ? `${CONTR[prep][m[1]]} ${m[2]}` : `${prep} ${n}`;
  };
  if (a.tipo === 'causalidade') {
    return a.sinal === 'causa'
      ? `o passado ${contr('de', de)} ajuda a prever ${para} (causalidade de Granger${a.ty ? ', pelo procedimento de Toda e Yamamoto' : ''})`
      : `o passado ${contr('de', de)} não ajuda a prever ${para} (sem causalidade de Granger a 5%)`;
  }
  if (a.tipo === 'associacao') {
    return a.sinal === '0' ? `a correlação entre ${de} e ${para} não é significativa` : `a correlação entre ${de} e ${para} é ${SIN[a.sinal] === 'positivo' ? 'positiva' : 'negativa'} e significativa`;
  }
  if (a.tipo === 'longo_prazo') {
    return a.sinal === '0' ? `a relação de longo prazo ${contr('de', de)} com ${para} não é significativa`
      : `a relação de longo prazo entre ${de} e ${para} é ${SIN[a.sinal] === 'positivo' ? 'positiva' : 'negativa'} e significativa`;
  }
  return a.sinal === '0' ? `o efeito ${contr('de', de)} sobre ${para} não é significativo a 5%`
    : `o efeito ${contr('de', de)} sobre ${para} é ${SIN[a.sinal]} e significativo`;
}

const TIPOLOGIA = { 'VAR / SVAR': 'modelos VAR', 'VECM / cointegração': 'modelos de cointegração', 'ARDL / NARDL': 'modelos ARDL', Painel: 'dados em painel',
  'Regressão (MQO)': 'regressões por MQO', 'Análise descritiva': 'análise descritiva', 'Modelo teórico': 'modelos teóricos', 'Limiar / não linear': 'modelos não lineares',
  'Variáveis instrumentais': 'variáveis instrumentais', Causalidade: 'testes de causalidade' };
const plural = (casos) => casos.length > 1 || (casos[0] && (casos[0].e.autores || []).length > 1);

// Parágrafos da discussão de um resultado. Devolve também os estudos citados e a contagem dos veredictos.
// jaCitados: estudos já apresentados noutra análise do relatório, que passam a ser citados sem a nota.
// Devolve os parágrafos, os estudos citados e o veredicto dominante de cada relação comparada.
export function discussaoResultado(r, comparacoes, nomeVar, metodoTexto, jaCitados = new Set()) {
  const paragrafos = [];
  const citados = new Map();
  const conta = { confirma: 0, diverge: 0, misto: 0, matiza: 0 };
  const ref = (c) => {
    const nota = !jaCitados.has(c.e.id) && c.rel.nota ? ` (${c.rel.nota})` : '';
    jaCitados.add(c.e.id);
    return `${citacao(c.e, true)}, ${ondeEstudo(c.e)}${nota}`;
  };
  for (const { a, casos } of comparacoes) {
    const g = (v) => casos.filter((c) => c.v === v);
    casos.forEach((c) => citados.set(c.e.id, c.e));
    let p = `Nesta análise, ${descreverAchado(a, nomeVar)}. `;
    const conf = g('confirma'), contra = g('contraria'), naoc = g('nao_confirma'), div = g('diverge'), mat = g('matiza');
    if (conf.length) p += `Verifica-se a mesma situação em ${lista(conf.map(ref))}. `;
    if (contra.length) p += `Não se verifica, porém, o que ${plural(contra) ? 'encontraram' : 'encontrou'} ${lista(contra.map(ref))}: o sinal estimado aqui é o oposto. `;
    if (naoc.length) p += `Ao contrário do que ${plural(naoc) ? 'concluíram' : 'concluiu'} ${lista(naoc.map(ref))}, a relação não é significativa nesta amostra. `;
    if (div.length) p += `${lista(div.map(ref))} não ${plural(div) ? 'encontraram' : 'encontrou'} esta relação, que nesta amostra é significativa. `;
    if (mat.length) p += `${lista(mat.map(ref))} ${plural(mat) ? 'mostram' : 'mostra'} que a relação não é linear, pelo que um efeito médio pode esconder diferenças entre níveis ou períodos. `;
    const desv = [...contra, ...naoc, ...div];
    if (desv.length) {
      const tipos = [...new Set(desv.map((c) => TIPOLOGIA[c.e.tipologia]).filter(Boolean))].slice(0, 3);
      p += `A divergência pode dever-se às diferenças de geografia e de período, ao método${tipos.length ? ` (${desv.length === 1 ? 'o estudo usa' : 'os estudos usam'} ${lista(tipos)}, contra ${metodoTexto} nesta análise)` : ''} e à dimensão da amostra.`;
      if (a.tipo === 'efeito' && desv.some((c) => c.rel.tipo === 'longo_prazo')) {
        p += ' Parte da literatura mede uma relação de longo prazo, que uma especificação só com variáveis contemporâneas não capta: '
          + 'acrescentar desfasamentos ou testar a cointegração (método VEC) aproximaria a análise do desenho desses estudos.';
      }
    }
    const vs = new Set(casos.map((c) => c.v));
    const dom = [...vs].every((v) => v === 'confirma') ? 'confirma' : [...vs].every((v) => ['contraria', 'nao_confirma', 'diverge'].includes(v)) ? 'diverge'
      : [...vs].every((v) => v === 'matiza') ? 'matiza' : 'misto';
    conta[dom] += 1;
    paragrafos.push(p.trim());
  }
  return { paragrafos, citados: [...citados.values()], conta };
}
