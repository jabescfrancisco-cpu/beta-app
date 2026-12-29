// Leitura dos ficheiros CSV do catálogo no navegador, para o Início e para os Desafios, com uma cópia em memória por ficheiro.
// A primeira coluna de cada ficheiro é o período (ano, trimestre ou mês) ou a unidade (província, município).
const CACHE = new Map();

export const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
export const MESES_CURTOS = ['Jan.', 'Fev.', 'Mar.', 'Abr.', 'Mai.', 'Jun.', 'Jul.', 'Ago.', 'Set.', 'Out.', 'Nov.', 'Dez.'];

export function lerCsv(ficheiro) {
  if (!CACHE.has(ficheiro)) {
    const p = fetch(ficheiro)
      .then((r) => { if (!r.ok) throw new Error(`Não foi possível ler ${ficheiro} (${r.status}).`); return r.text(); })
      .then(analisar);
    p.catch(() => CACHE.delete(ficheiro));
    CACHE.set(ficheiro, p);
  }
  return CACHE.get(ficheiro);
}

function partir(linha) {
  const out = [];
  let cur = '';
  let aspas = false;
  for (let i = 0; i < linha.length; i += 1) {
    const c = linha[i];
    if (aspas) {
      if (c === '"') { if (linha[i + 1] === '"') { cur += '"'; i += 1; } else aspas = false; } else cur += c;
    } else if (c === '"') aspas = true;
    else if (c === ',') { out.push(cur); cur = ''; } else cur += c;
  }
  out.push(cur);
  return out;
}

function analisar(texto) {
  const linhas = texto.replace(/^\uFEFF/, '').replace(/\r/g, '').split('\n').filter((l) => l.trim());
  const cab = partir(linhas[0] || '').map((s) => s.trim());
  return { cab, dados: linhas.slice(1).map(partir) };
}

export function numero(x) {
  if (x === null || x === undefined) return null;
  const s = String(x).trim();
  if (!s) return null;
  const v = Number(s);
  return Number.isFinite(v) ? v : null;
}

// Pares [período ou unidade, valor] de uma coluna, sem os valores em falta.
export function serie(t, nome) {
  const i = t.cab.indexOf(nome);
  if (i < 0) return [];
  return t.dados.map((l) => [l[0], numero(l[i])]).filter(([, v]) => v !== null);
}

export function periodoLongo(p) {
  const s = String(p);
  let m = s.match(/^(\d{4})-(\d{2})$/);
  if (m) return `${MESES[Number(m[2]) - 1]} de ${m[1]}`;
  m = s.match(/^(\d{4})T([1-4])$/);
  if (m) return `${m[2]}.º trimestre de ${m[1]}`;
  return s;
}

export function periodoCurto(p) {
  const s = String(p);
  let m = s.match(/^(\d{4})-(\d{2})$/);
  if (m) return `${MESES_CURTOS[Number(m[2]) - 1]} ${m[1]}`;
  m = s.match(/^(\d{4})T([1-4])$/);
  if (m) return `${m[2]}.º trim. ${m[1]}`;
  return s;
}

export const anoDe = (p) => String(p).slice(0, 4);
