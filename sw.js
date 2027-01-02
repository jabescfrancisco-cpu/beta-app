/* Modo sem ligação do Beta no site público. Gerado por ferramentas/gerar_sw.py: não editar à mão. */
const VERSAO = '0.15.0-229077cb98';
const CASCA = 'beta-casca-' + VERSAO;
const PYTHON = 'beta-python-0.29.5';
const FICHEIROS = [
  "index.html",
  "manifest.json",
  "css/app.css",
  "js/ai.js",
  "js/app.js",
  "js/assistente.js",
  "js/calculos.js",
  "js/charts.js",
  "js/comparacao.js",
  "js/config.js",
  "js/contas.js",
  "js/copiloto-regras.js",
  "js/csv.js",
  "js/dados-guardados.js",
  "js/dashboard.js",
  "js/desafios.js",
  "js/engine-worker.js",
  "js/estudos.js",
  "js/formato.js",
  "js/inicio.js",
  "js/lerxlsx.js",
  "js/partilha.js",
  "js/pptx.js",
  "js/referencias.js",
  "js/relatorio.js",
  "js/supabase.js",
  "js/xlsx.js",
  "js/vendor/docx.js",
  "py/dk_engine.py",
  "py/xlrd.json",
  "data/angola-crescimento-actividade.csv",
  "data/angola-crescimento-trimestral.csv",
  "data/angola-estrutura-pib.csv",
  "data/angola-indicadores.csv",
  "data/angola-painel-monetario-mensal.csv",
  "data/angola-pib-anual.csv",
  "data/angola-pib-trimestral.csv",
  "data/banca-angola-2007-2025.csv",
  "data/bna-agregados-monetarios.csv",
  "data/bna-base-monetaria.csv",
  "data/bna-compra-divisas.csv",
  "data/bna-credito-sectores-rev1.csv",
  "data/bna-credito-sectores-rev2.csv",
  "data/bna-divida-externa.csv",
  "data/bna-exportacoes-petroleo-destino.csv",
  "data/bna-indicadores-externos.csv",
  "data/bna-investimento-directo.csv",
  "data/bna-reservas-internacionais.csv",
  "data/bna-sintese-bna.csv",
  "data/bna-sintese-financeira.csv",
  "data/bna-sintese-monetaria.csv",
  "data/bna-taxas-juro.csv",
  "data/ine-censo-2024-municipios.csv",
  "data/ine-censo-2024-provincias.csv",
  "data/ine-contas-anuais-despesa.csv",
  "data/ine-contribuicoes-actividade.csv",
  "data/ine-ipc-luanda-longo.csv",
  "data/ine-ipc-provincias.csv",
  "data/ine-pib-provincias-2025.csv",
  "data/ine-pib-provincias-painel.csv",
  "data/ine-pib-trimestral-real.csv",
  "data/longley-nist.csv",
  "data/macro-eua-1959-2009.csv",
  "data/petroleo-mensal.csv",
  "data/catalogo.json",
  "data/desafios.json",
  "data/estudos.json",
  "data/glossario.json",
  "data/problemas.json",
  "assets/dk-logo-claro.png",
  "assets/dk-logo-escuro.png",
  "assets/icone-192.png",
  "assets/icone-512.png",
  "assets/icone-mascara-512.png",
  "assets/beta-emblema.svg",
  "assets/fontes/carlito-greek-400-italic.woff2",
  "assets/fontes/carlito-greek-400-normal.woff2",
  "assets/fontes/carlito-greek-700-italic.woff2",
  "assets/fontes/carlito-greek-700-normal.woff2",
  "assets/fontes/carlito-latin-400-italic.woff2",
  "assets/fontes/carlito-latin-400-normal.woff2",
  "assets/fontes/carlito-latin-700-italic.woff2",
  "assets/fontes/carlito-latin-700-normal.woff2",
  "assets/fontes/onest-latin-ext-wght-normal.woff2",
  "assets/fontes/onest-latin-wght-normal.woff2"
];
const CDN_PY = 'https://cdn.jsdelivr.net/pyodide/v0.29.5/full/';
const LOCAL_PY = new URL('pyodide/', self.registration.scope).href;
const ePython = (url) => url.startsWith(CDN_PY) || url.startsWith(LOCAL_PY);

// Guarda os ficheiros do site que ainda não estão guardados (seis pedidos de cada vez). Corre na instalação e
// sempre que o motor fica pronto, para completar uma instalação interrompida (por exemplo, sem rede a meio).
async function encherCasca() {
  const c = await caches.open(CASCA);
  const faltam = [];
  for (const f of ['./', ...FICHEIROS]) if (!(await c.match(f, { ignoreVary: true }))) faltam.push(f);
  for (let i = 0; i < faltam.length; i += 6) {
    await Promise.all(faltam.slice(i, i + 6).map(async (f) => {
      try {
        const r = await fetch(new Request(f, { cache: 'reload' }));
        if (r.ok) await c.put(f, r);
      } catch (err) { /* sem ligação: fica para a próxima vez */ }
    }));
  }
  return (await c.keys()).length;
}

self.addEventListener('install', (e) => {
  e.waitUntil(encherCasca().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('beta-') && k !== CASCA && k !== PYTHON) await caches.delete(k);
    await self.clients.claim();
  })());
});

// O Python vem numa versão fixa: a cópia guardada serve sempre. Pede-se em modo CORS para guardar uma resposta legível.
async function primeiroGuardado(req) {
  const c = await caches.open(PYTHON);
  const guardada = await c.match(req.url, { ignoreVary: true });
  if (guardada) return guardada;
  const r = await fetch(new Request(req.url, { mode: 'cors', credentials: 'omit' }));
  if (r.ok) c.put(req.url, r.clone()).catch(() => {});
  return r;
}

// O resto do site: primeiro a rede, para ter sempre a versão mais recente; sem ligação, a cópia guardada.
async function primeiroRede(req) {
  const c = await caches.open(CASCA);
  try {
    const r = await fetch(req);
    if (r.ok && r.type === 'basic') c.put(req, r.clone()).catch(() => {});
    return r;
  } catch (err) {
    const guardada = (await c.match(req, { ignoreSearch: true, ignoreVary: true }))
      || (req.mode === 'navigate' ? (await c.match('index.html')) || (await c.match('./')) : null);
    if (guardada) return guardada;
    throw err;
  }
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (ePython(req.url)) { e.respondWith(primeiroGuardado(req)); return; }
  if (new URL(req.url).origin === self.location.origin) e.respondWith(primeiroRede(req));
});

// Quando o motor fica pronto, a página envia os endereços dos ficheiros do Python que usou; aproveita-se para
// completar a cópia do site e, se a página ainda não estiver controlada, tomar conta dela.
self.addEventListener('message', (e) => {
  const m = e.data || {};
  if (m.tipo !== 'guardar' || !Array.isArray(m.urls)) return;
  e.waitUntil((async () => {
    const c = await caches.open(PYTHON);
    let novos = 0;
    for (const u of [...new Set(m.urls)].filter((x) => typeof x === 'string' && ePython(x))) {
      if (await c.match(u, { ignoreVary: true })) continue;
      try {
        const r = await fetch(new Request(u, { mode: 'cors', credentials: 'omit' }));
        if (r.ok) { await c.put(u, r); novos += 1; }
      } catch (err) { /* sem ligação */ }
    }
    const casca = await encherCasca();
    await self.clients.claim();
    const total = (await c.keys()).length;
    if (e.source) e.source.postMessage({ tipo: 'guardado', novos, total, casca, ficheiros: FICHEIROS.length + 1 });
  })());
});
