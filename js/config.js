// Configuração da instalação. Para ligar o assistente Beta num site próprio (GitHub Pages ou outro),
// indique em copilotoEndpoint o endereço do Worker da DK (server/copiloto-worker.js).
export const CONFIG = {
  versao: '0.11.0',
  // Origens do Python, por ordem: a cópia servida com a app (se existir; ver ferramentas/preparar_pyodide.py)
  // e a CDN oficial.
  pyodide: [
    { base: new URL('pyodide/', location.href).href, stdlib: 'python_stdlib.wasm' },
    { base: 'https://cdn.jsdelivr.net/pyodide/v0.29.5/full/' },
  ],
  // O motor em Python. A pré-visualização em claude.ai não entrega ficheiros .py e usa a cópia .txt.
  motor: typeof window !== 'undefined' && window.claude ? ['py/dk_engine.txt', 'py/dk_engine.py'] : ['py/dk_engine.py', 'py/dk_engine.txt'],
  copilotoEndpoint: '',
  // Contas (só no site público): projecto Supabase da Data Kapital. A chave é a publicável, feita para estar no
  // navegador; a protecção dos dados está nas regras da base de dados (supabase/contas.sql).
  supabase: { url: 'https://mbkiyxlrszefxhwpkgst.supabase.co', chave: 'sb_publishable_ZDT9FUCG1Xe4S7yg2myX8A_ZhUMtoxb' },
  conjuntoInicial: 'angola-pib-anual',
  limitePedidosSessao: 40,
  tamanhoMaximoFicheiro: 5 * 1024 * 1024,
};
