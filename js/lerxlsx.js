// Leitura de livros Excel (.xlsx e .xlsm) no navegador, sem bibliotecas externas.
// Um .xlsx é um arquivo ZIP de ficheiros XML: lê-se o índice do arquivo, descomprime-se cada parte com o
// descompressor do próprio navegador e interpretam-se as folhas, os textos partilhados e os formatos de data.

const DATAS_EMBUTIDAS = new Set([14, 15, 16, 17, 18, 19, 20, 21, 22, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 45, 46, 47, 50, 51, 52, 53, 54, 55, 56, 57, 58]);

function u16(v, o) { return v.getUint16(o, true); }
function u32(v, o) { return v.getUint32(o, true); }

// Índice do arquivo ZIP: nome → { metodo, tamanho comprimido, posição do cabeçalho local }.
function indiceZip(buf) {
  const v = new DataView(buf);
  let fim = -1;
  for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 66000); i -= 1) {
    if (u32(v, i) === 0x06054b50) { fim = i; break; }
  }
  if (fim < 0) throw new Error('O ficheiro não é um livro Excel válido (.xlsx).');
  const n = u16(v, fim + 10);
  let p = u32(v, fim + 16);
  const dec = new TextDecoder('utf-8');
  const ent = new Map();
  for (let k = 0; k < n; k += 1) {
    if (u32(v, p) !== 0x02014b50) break;
    const metodo = u16(v, p + 10), comp = u32(v, p + 20), lenNome = u16(v, p + 28), lenExtra = u16(v, p + 30), lenCom = u16(v, p + 32), local = u32(v, p + 42);
    const nome = dec.decode(new Uint8Array(buf, p + 46, lenNome));
    ent.set(nome, { metodo, comp, local });
    p += 46 + lenNome + lenExtra + lenCom;
  }
  return ent;
}

async function lerParte(buf, ent, nome) {
  const e = ent.get(nome) || ent.get(nome.replace(/^\//, ''));
  if (!e) return null;
  const v = new DataView(buf);
  if (u32(v, e.local) !== 0x04034b50) throw new Error('O arquivo do livro está danificado.');
  const ini = e.local + 30 + u16(v, e.local + 26) + u16(v, e.local + 28);
  const dados = new Uint8Array(buf, ini, e.comp);
  if (e.metodo === 0) return new TextDecoder('utf-8').decode(dados);
  if (e.metodo !== 8) throw new Error('O livro usa uma compressão que esta versão não lê.');
  if (typeof DecompressionStream === 'undefined') throw new Error('Este navegador não consegue abrir ficheiros Excel. Guarde a folha como CSV e carregue-a.');
  const s = new Blob([dados]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Response(s).text();
}

const xml = (t) => new DOMParser().parseFromString(t, 'application/xml');
const filhos = (el, nome) => [...el.getElementsByTagName(nome)];

function colunaIndice(ref) {
  const m = /^([A-Z]+)/.exec(ref || '');
  if (!m) return null;
  let n = 0;
  for (const ch of m[1]) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

function formatoDeData(codigo) {
  const c = String(codigo || '').replace(/"[^"]*"/g, '').replace(/\[[^\]]*\]/g, '').replace(/\\./g, '');
  return /[dmyhs]/i.test(c) && !/^[#0.,%E+-]+$/.test(c);
}

function serialParaData(n, de1904) {
  const ms = Math.round((n - (de1904 ? 24107 : 25569)) * 86400000);
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return String(n);
  const iso = d.toISOString();
  return iso.slice(11, 19) === '00:00:00' ? iso.slice(0, 10) : `${iso.slice(0, 10)} ${iso.slice(11, 16)}`;
}

// Lê o livro e devolve as folhas com as linhas (listas de células: texto, número ou null).
export async function lerXlsx(buf) {
  const ent = indiceZip(buf);
  const livro = await lerParte(buf, ent, 'xl/workbook.xml');
  if (!livro) throw new Error('O ficheiro não tem folhas de cálculo reconhecíveis.');
  const wb = xml(livro);
  const de1904 = filhos(wb, 'workbookPr').some((e) => ['1', 'true'].includes(e.getAttribute('date1904')));
  const relsTxt = await lerParte(buf, ent, 'xl/_rels/workbook.xml.rels');
  const rels = new Map(relsTxt ? filhos(xml(relsTxt), 'Relationship').map((r) => [r.getAttribute('Id'), r.getAttribute('Target')]) : []);
  const ssTxt = await lerParte(buf, ent, 'xl/sharedStrings.xml');
  const partilhados = ssTxt ? filhos(xml(ssTxt), 'si').map((si) => filhos(si, 't').filter((t) => t.parentNode.nodeName !== 'rPh').map((t) => t.textContent).join('')) : [];
  const stTxt = await lerParte(buf, ent, 'xl/styles.xml');
  let ehData = [];
  if (stTxt) {
    const st = xml(stTxt);
    const custom = new Map(filhos(st, 'numFmt').map((f) => [Number(f.getAttribute('numFmtId')), f.getAttribute('formatCode')]));
    const xfs = filhos(st, 'cellXfs')[0];
    ehData = xfs ? filhos(xfs, 'xf').map((x) => {
      const id = Number(x.getAttribute('numFmtId') || 0);
      return DATAS_EMBUTIDAS.has(id) || (custom.has(id) && formatoDeData(custom.get(id)));
    }) : [];
  }
  const folhas = [];
  for (const sh of filhos(wb, 'sheet')) {
    const rid = sh.getAttribute('r:id') || sh.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
    let alvo = rels.get(rid);
    if (!alvo) continue;
    alvo = alvo.startsWith('/') ? alvo.slice(1) : `xl/${alvo.replace(/^\.\//, '')}`;
    const txt = await lerParte(buf, ent, alvo);
    if (!txt) continue;
    const linhas = [];
    for (const row of filhos(xml(txt), 'row')) {
      const r = Number(row.getAttribute('r') || linhas.length + 1) - 1;
      const lin = [];
      let j = 0;
      for (const c of filhos(row, 'c')) {
        const ci = colunaIndice(c.getAttribute('r'));
        if (ci !== null) j = ci;
        const t = c.getAttribute('t');
        const vEl = c.getElementsByTagName('v')[0];
        let val = null;
        if (t === 's') val = vEl ? partilhados[Number(vEl.textContent)] ?? null : null;
        else if (t === 'inlineStr') val = filhos(c, 't').map((x) => x.textContent).join('');
        else if (t === 'str') val = vEl ? vEl.textContent : null;
        else if (t === 'b') val = vEl ? (vEl.textContent === '1' ? 'VERDADEIRO' : 'FALSO') : null;
        else if (t === 'e') val = null;
        else if (vEl && vEl.textContent !== '') {
          const n = Number(vEl.textContent);
          val = Number.isFinite(n) ? (ehData[Number(c.getAttribute('s') || 0)] ? serialParaData(n, de1904) : n) : vEl.textContent;
        }
        lin[j] = typeof val === 'string' ? val.trim() || null : val;
        j += 1;
      }
      linhas[r] = lin;
    }
    folhas.push({ nome: sh.getAttribute('name') || `Folha ${folhas.length + 1}`, linhas: [...linhas].map((l) => l || []) });
  }
  return folhas;
}

// Recorta a tabela útil de uma folha: a primeira linha com pelo menos dois valores é o cabeçalho;
// saem as colunas e as linhas vazias. Devolve null quando a folha não tem uma tabela.
export function tabelaDaFolha(folha) {
  const cheias = (l) => l.filter((v) => v !== null && v !== undefined && v !== '').length;
  const i0 = folha.linhas.findIndex((l) => cheias(l) >= 2);
  if (i0 < 0) return null;
  const corpo = folha.linhas.slice(i0).filter((l) => cheias(l) > 0);
  const largura = Math.max(...corpo.map((l) => l.length));
  const usadas = [...Array(largura).keys()].filter((j) => corpo.some((l) => l[j] !== null && l[j] !== undefined && l[j] !== ''));
  const vistos = new Map();
  const cab = usadas.map((j, k) => {
    const v = corpo[0][j];
    let nome = v === null || v === undefined || v === '' ? `coluna_${k + 1}` : String(v).replace(/\s+/g, ' ').trim();
    const n = (vistos.get(nome) || 0) + 1;
    vistos.set(nome, n);
    if (n > 1) nome = `${nome}_${n}`;
    return nome;
  });
  const linhas = corpo.slice(1).map((l) => usadas.map((j) => (l[j] === undefined ? null : l[j])));
  if (linhas.length < 3) return null;
  normalizarDatas(linhas);
  return { colunas: cab, linhas };
}

// Datas mensais ou trimestrais guardadas como dias (1 de cada mês, ou o último dia) passam a 2024-01 ou 2024T1,
// a forma que o Beta reconhece como série mensal ou trimestral.
function normalizarDatas(linhas) {
  const largura = linhas[0].length;
  for (let j = 0; j < largura; j += 1) {
    const vals = linhas.map((l) => l[j]).filter((v) => v !== null && v !== '');
    if (vals.length < 3 || !vals.every((v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v))) continue;
    const partes = vals.map((v) => v.split('-').map(Number));
    const ultimoDia = (a, m) => new Date(Date.UTC(a, m, 0)).getUTCDate();
    const inicio = partes.every(([, , d]) => d === 1);
    const fim = partes.every(([a, m, d]) => d === ultimoDia(a, m));
    if (!inicio && !fim) continue;
    const meses = partes.map(([a, m]) => a * 12 + m);
    const passos = new Set(meses.slice(1).map((x, k) => x - meses[k]));
    const trimestral = passos.size === 1 && passos.has(3) && partes.every(([, m]) => (inicio ? [1, 4, 7, 10] : [3, 6, 9, 12]).includes(m));
    for (const l of linhas) {
      const v = l[j];
      if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) continue;
      const [a, m] = v.split('-').map(Number);
      l[j] = trimestral ? `${a}T${Math.ceil(m / 3)}` : `${a}-${String(m).padStart(2, '0')}`;
    }
  }
}

// Converte a tabela para CSV com vírgulas e ponto decimal, que o motor lê directamente.
export function tabelaParaCsv(t) {
  const campo = (v) => {
    if (v === null || v === undefined) return '';
    const s = typeof v === 'number' ? String(v) : String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [t.colunas, ...t.linhas].map((l) => l.map(campo).join(',')).join('\n');
}
