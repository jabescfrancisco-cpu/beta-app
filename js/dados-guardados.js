// Dados guardados: os conjuntos que a pessoa introduz no Beta (ficheiros, dados colados ou escritos, folhas de trabalho)
// guardam-se para os voltar a abrir noutra sessão. Há três lugares, conforme a vista:
//   perfil     o perfil da conta, no site público (o módulo das contas regista-o quando a sessão está aberta);
//   conta      a conta de quem usa o Beta como página partilhada no Claude, nos dados privados de cada pessoa;
//   navegador  o próprio navegador (IndexedDB), só neste computador.
// Cada conjunto guarda-se comprimido, com as operações sobre os dados (variáveis criadas, fonte indicada), e com um
// resumo (frequência, fonte, variáveis) que deixa listá-lo e pesquisá-lo no catálogo antes de o abrir.

export const LUGARES = {
  perfil: { nome: 'No meu perfil', texto: 'no seu perfil', desc: 'Ficam disponíveis em qualquer computador onde entre com a sua conta.' },
  conta: { nome: 'Na minha conta', texto: 'na sua conta', desc: 'Ficam disponíveis sempre que abrir esta página com a sua conta, em qualquer dispositivo.' },
  navegador: { nome: 'Neste navegador', texto: 'neste navegador', desc: 'Ficam só neste computador e neste navegador: limpar os dados de navegação apaga-os.' },
};
const ORDEM = ['perfil', 'conta', 'navegador'];
const MAX_BYTES = { perfil: 20 * 1024 * 1024, conta: 4 * 1024 * 1024, navegador: 50 * 1024 * 1024 };
const MB = (b) => `${(b / 1024 / 1024).toLocaleString('pt-PT', { maximumFractionDigits: 1 })} MB`;

const idAleatorio = () => {
  try { if (crypto.randomUUID) return crypto.randomUUID(); } catch { /* sem crypto.randomUUID */ }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}${Math.random().toString(36).slice(2, 10)}`;
};

function comLimite(promessa, ms, mensagem) {
  let t;
  return Promise.race([promessa, new Promise((_, falha) => { t = setTimeout(() => falha(new Error(mensagem)), ms); })]).finally(() => clearTimeout(t));
}

// ---------------------------------------------------------------- compressão
export async function comprimir(texto) {
  if (typeof CompressionStream === 'undefined') return new Blob([texto], { type: 'application/json' });
  const corrente = new Blob([texto]).stream().pipeThrough(new CompressionStream('gzip'));
  const b = await new Response(corrente).blob();
  return new Blob([b], { type: 'application/gzip' });
}

export async function descomprimir(blob) {
  const inicio = new Uint8Array(await blob.slice(0, 2).arrayBuffer());
  if (inicio[0] !== 0x1f || inicio[1] !== 0x8b) return blob.text();
  if (typeof DecompressionStream === 'undefined') throw new Error('Este navegador não consegue abrir dados comprimidos. Actualize-o para a versão mais recente.');
  return new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).text();
}

async function paraBase64(blob) {
  const b = new Uint8Array(await blob.arrayBuffer());
  let bin = '';
  for (let i = 0; i < b.length; i += 0x8000) bin += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
  return btoa(bin);
}

function deBase64(b64, tipo) {
  const bin = atob(b64);
  const b = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) b[i] = bin.charCodeAt(i);
  return new Blob([b], { type: tipo });
}

// ---------------------------------------------------------------- navegador (IndexedDB)
// Duas lojas: «conjuntos», com o que se lista, e «conteudos», com os bytes, para a lista não ler o conteúdo todo.
const BD = 'beta-dados';
let bdPromessa = null;

function abrirBD() {
  if (bdPromessa) return bdPromessa;
  bdPromessa = new Promise((ok, falha) => {
    let pedido;
    try { pedido = indexedDB.open(BD, 1); } catch (e) { falha(e); return; }
    pedido.onupgradeneeded = () => {
      const bd = pedido.result;
      if (!bd.objectStoreNames.contains('conjuntos')) bd.createObjectStore('conjuntos', { keyPath: 'id' });
      if (!bd.objectStoreNames.contains('conteudos')) bd.createObjectStore('conteudos', { keyPath: 'id' });
    };
    pedido.onsuccess = () => ok(pedido.result);
    pedido.onerror = () => falha(pedido.error || new Error('O armazenamento do navegador não está disponível.'));
    pedido.onblocked = () => falha(new Error('O armazenamento do navegador está ocupado noutro separador.'));
  });
  bdPromessa.catch(() => { bdPromessa = null; });
  return bdPromessa;
}

function transaccao(lojas, modo, fazer) {
  return abrirBD().then((bd) => new Promise((ok, falha) => {
    let tx;
    try { tx = bd.transaction(lojas, modo); } catch (e) { falha(e); return; }
    const res = {};
    fazer(tx, res);
    tx.oncomplete = () => ok(res.valor);
    tx.onerror = () => falha(tx.error || new Error('O navegador recusou a operação.'));
    tx.onabort = () => falha(tx.error || new Error('O navegador cancelou a operação.'));
  }));
}

const navegador = {
  async disponivel() {
    try { if (typeof indexedDB === 'undefined') return false; await comLimite(abrirBD(), 4000, 'sem resposta'); return true; } catch { return false; }
  },
  listar() {
    return transaccao(['conjuntos'], 'readonly', (tx, res) => {
      const p = tx.objectStore('conjuntos').getAll();
      p.onsuccess = () => { res.valor = p.result || []; };
    });
  },
  async guardar({ id, meta, blob }) {
    const agora = new Date().toISOString();
    const antes = id ? await transaccao(['conjuntos'], 'readonly', (tx, res) => {
      const p = tx.objectStore('conjuntos').get(id);
      p.onsuccess = () => { res.valor = p.result || null; };
    }) : null;
    const chave = id || idAleatorio();
    const linha = { ...meta, id: chave, tamanho: blob.size, tipo: blob.type, criado: (antes && antes.criado) || agora, actualizado: agora };
    const bytes = await blob.arrayBuffer();
    await transaccao(['conjuntos', 'conteudos'], 'readwrite', (tx) => {
      tx.objectStore('conteudos').put({ id: chave, bytes, tipo: blob.type });
      tx.objectStore('conjuntos').put(linha);
    });
    return linha;
  },
  async ler(id) {
    const c = await transaccao(['conteudos'], 'readonly', (tx, res) => {
      const p = tx.objectStore('conteudos').get(id);
      p.onsuccess = () => { res.valor = p.result || null; };
    });
    if (!c) throw new Error('Estes dados já não estão guardados neste navegador.');
    return new Blob([c.bytes], { type: c.tipo || 'application/gzip' });
  },
  apagar(id) {
    return transaccao(['conjuntos', 'conteudos'], 'readwrite', (tx) => {
      tx.objectStore('conteudos').delete(id);
      tx.objectStore('conjuntos').delete(id);
    });
  },
};

// ---------------------------------------------------------------- conta (dados privados de cada pessoa na página)
// data/users/<id>/beta/dados/<conjunto>: o que se lista; .../<conjunto>/partes/<versão>-<k>: o conteúdo, em base64,
// em partes de 200 000 caracteres (cada documento aceita 256 KiB). Uma gravação escreve as partes de uma versão nova e
// só depois a ficha; as partes da versão anterior apagam-se no fim, para uma falha a meio não estragar o que estava.
const PARTE = 200000;
let contaPromessa = null;

function ligarConta() {
  if (contaPromessa) return contaPromessa;
  contaPromessa = (async () => {
    const c = typeof window !== 'undefined' ? window.claude : null;
    if (!c || typeof c.use !== 'function') return null;
    const [db, user] = await Promise.all([c.use('db').catch(() => null), c.use('user').catch(() => null)]);
    if (!db || !user || typeof user.id !== 'function') return null;
    let uid = null;
    try { uid = await user.id(); } catch { uid = null; }
    if (!uid) return null;
    return { db, raiz: `data/users/${uid}/beta/dados` };
  })();
  return contaPromessa;
}

function erroConta(e) {
  const c = e && e.code;
  if (c === 'quota_exceeded') return new Error('O espaço dos dados guardados está cheio. Apague dados guardados que já não usa e tente de novo.');
  if (c === 'invalid_argument') return new Error('Esta vista não permite guardar dados na sua conta.');
  if (c === 'resource_exhausted') return new Error('Demasiados pedidos seguidos. Espere um momento e tente de novo.');
  if (e instanceof Error && !c) return e;
  return new Error('Não foi possível ligar aos dados guardados. Tente de novo dentro de momentos.');
}

async function naConta(fazer) {
  const ligacao = await ligarConta();
  if (!ligacao) throw new Error('Os dados guardados na conta não estão disponíveis nesta vista.');
  const tentar = () => comLimite(fazer(ligacao), 30000, 'A ligação aos dados guardados demorou demasiado. Tente de novo.');
  try {
    return await tentar();
  } catch (e) {
    if (e && e.code === 'unavailable') {
      await new Promise((ok) => { setTimeout(ok, 300 + Math.random() * 500); });
      try { return await tentar(); } catch (e2) { throw erroConta(e2); }
    }
    throw erroConta(e);
  }
}

const conta = {
  async disponivel(espera = 8000) {
    try { return !!(await comLimite(ligarConta(), espera, 'sem resposta')); } catch { return false; }
  },
  listar() {
    return naConta(async ({ db, raiz }) => {
      const snap = await db.collection(raiz).get();
      return snap.docs.filter((d) => d.exists).map((d) => ({ ...d.data(), id: d.id }));
    });
  },
  guardar({ id, meta, blob }) {
    return naConta(async ({ db, raiz }) => {
      const b64 = await paraBase64(blob);
      const partes = [];
      for (let i = 0; i < b64.length; i += PARTE) partes.push(b64.slice(i, i + PARTE));
      const chave = id || idAleatorio();
      const ref = db.collection(raiz).doc(chave);
      const antes = id ? await ref.get() : null;
      const velho = antes && antes.exists ? antes.data() : null;
      const versao = Math.random().toString(36).slice(2, 10);
      for (let k = 0; k < partes.length; k += 1) await ref.collection('partes').doc(`${versao}-${k}`).set({ d: partes[k] });
      const agora = new Date().toISOString();
      const linha = { ...meta, tamanho: blob.size, tipo: blob.type, versao, partes: partes.length, criado: (velho && velho.criado) || agora, actualizado: agora };
      await ref.set(linha);
      if (velho && velho.versao && velho.versao !== versao) {
        for (let k = 0; k < (velho.partes || 0); k += 1) {
          try { await ref.collection('partes').doc(`${velho.versao}-${k}`).delete(); } catch { /* fica por apagar */ }
        }
      }
      return { ...linha, id: chave };
    });
  },
  ler(id) {
    return naConta(async ({ db, raiz }) => {
      const ref = db.collection(raiz).doc(id);
      const s = await ref.get();
      if (!s.exists) throw new Error('Estes dados já não estão guardados na sua conta.');
      const f = s.data();
      const bocados = [];
      for (let k = 0; k < (f.partes || 0); k += 1) {
        const p = await ref.collection('partes').doc(`${f.versao}-${k}`).get();
        if (!p.exists) throw new Error('Os dados guardados estão incompletos. Guarde-os de novo a partir de um ficheiro.');
        bocados.push(p.data().d || '');
      }
      return deBase64(bocados.join(''), f.tipo || 'application/gzip');
    });
  },
  apagar(id) {
    return naConta(async ({ db, raiz }) => {
      const ref = db.collection(raiz).doc(id);
      const s = await ref.get();
      const f = s.exists ? s.data() : null;
      await ref.delete();
      if (f && f.versao) {
        for (let k = 0; k < (f.partes || 0); k += 1) {
          try { await ref.collection('partes').doc(`${f.versao}-${k}`).delete(); } catch { /* fica por apagar */ }
        }
      }
    });
  },
};

// ---------------------------------------------------------------- perfil (registado pelo módulo das contas)
// api: { activo(), listar(), guardar({ id, meta, blob }), ler(id) → Blob, apagar(id) }
let perfil = null;
export function registarPerfil(api) { perfil = api; }

const LOJAS = { perfil: () => perfil, conta: () => conta, navegador: () => navegador };

// ---------------------------------------------------------------- operações
// Lugares onde esta vista pode guardar agora, pela ordem em que se propõem. Numa página com a conta disponível, o
// navegador não se propõe para guardar (aí os dados do navegador podem desaparecer), mas lê-se o que lá estiver.
export async function lugaresDisponiveis({ espera = 8000, paraLer = false } = {}) {
  const [c, n] = await Promise.all([conta.disponivel(espera), navegador.disponivel()]);
  const out = [];
  if (perfil && perfil.activo()) out.push('perfil');
  if (c) out.push('conta');
  if (n && (!c || paraLer)) out.push('navegador');
  return out;
}

export async function listarGuardados(lugar) {
  const loja = LOJAS[lugar] && LOJAS[lugar]();
  if (!loja) return [];
  const lista = await loja.listar();
  return lista.map((x) => ({ ...x, lugar })).sort((a, b) => String(b.actualizado || '').localeCompare(String(a.actualizado || '')));
}

// conteudo: o objecto a guardar (formato «beta-dados»); meta: { titulo, descricao, n_variaveis, n_linhas, resumo }.
export async function guardarDados(lugar, { id = null, conteudo, meta }) {
  const loja = LOJAS[lugar] && LOJAS[lugar]();
  if (!loja) throw new Error('Este lugar para guardar dados não está disponível.');
  const blob = await comprimir(JSON.stringify(conteudo));
  if (blob.size > MAX_BYTES[lugar]) {
    throw new Error(`Estes dados ocupam ${MB(blob.size)} depois de comprimidos; ${LUGARES[lugar].texto} cabem até ${MB(MAX_BYTES[lugar])}. Guarde-os num projecto, em ficheiro, no menu «Projecto».`);
  }
  const item = await loja.guardar({ id, meta, blob });
  return { ...item, lugar };
}

export async function lerGuardado(lugar, id) {
  const loja = LOJAS[lugar] && LOJAS[lugar]();
  if (!loja) throw new Error('Este lugar dos dados guardados não está disponível nesta vista.');
  const blob = await loja.ler(id);
  let c;
  try { c = JSON.parse(await descomprimir(blob)); } catch { c = null; }
  if (!c || c.formato !== 'beta-dados' || !c.conjunto || typeof c.conjunto.texto !== 'string') throw new Error('O conteúdo guardado não é um conjunto de dados do Beta.');
  return c;
}

export async function apagarGuardado(lugar, id) {
  const loja = LOJAS[lugar] && LOJAS[lugar]();
  if (!loja) throw new Error('Este lugar dos dados guardados não está disponível nesta vista.');
  await loja.apagar(id);
}

export const ordemLugares = (a, b) => ORDEM.indexOf(a) - ORDEM.indexOf(b);
