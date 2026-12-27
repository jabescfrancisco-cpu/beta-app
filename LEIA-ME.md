# Beta · Data Kapital — site para o GitHub Pages

Esta pasta é o site do Beta 0.9.0: a página (`index.html`), os estilos, o código, os dados de Angola, os
manuais de apoio e o motor de cálculo. Os cálculos correm no navegador de quem visita; os dados não saem
dele. Na primeira visita, o ambiente de cálculo em Python vem da CDN oficial do Pyodide.

## Sem ligação

O `sw.js` guarda o site, os dados e o motor na primeira visita e o ambiente de cálculo quando o motor fica
pronto. A partir daí, o Beta abre e calcula sem Internet no mesmo navegador. O site também pode ser instalado
como aplicação (o navegador oferece a opção «Instalar»), com o nome, as cores e os ícones do `manifest.json`.

Sempre que mudar algum ficheiro, gere de novo o `sw.js` com `python3 ferramentas/gerar_sw.py` (no código
completo) antes de o carregar: é a impressão digital nele escrita que diz aos navegadores que há uma versão
nova para guardar.

## Publicar

1. Crie um repositório no GitHub (por exemplo, `beta-app`).
2. Carregue **o conteúdo desta pasta** para a raiz do repositório, incluindo o ficheiro `.nojekyll`
   (se usar o carregamento pelo navegador, arraste os ficheiros e pastas em vários lotes de até 100 ficheiros).
3. Em *Settings → Pages*, escolha *Deploy from a branch*, o ramo `main` e a pasta `/ (root)`.
4. Ao fim de um ou dois minutos o site fica em `https://<utilizador>.github.io/beta-app/`.

O `index.html` sozinho não funciona: precisa das pastas ao lado dele. Abrir o ficheiro com um duplo clique
também não funciona, porque o navegador bloqueia a leitura de ficheiros locais; use o endereço do GitHub Pages
(ou um servidor local).

## Assistente Beta

No GitHub Pages o assistente fica inactivo até ligar o servidor da DK: publique `server/copiloto-worker.js`
(no ficheiro do código completo) como Worker da Cloudflare, com a chave guardada só no Worker, e indique o
endereço em `js/config.js`, no campo `copilotoEndpoint`. Todo o resto (motor, leituras, estudos, casos prontos,
relatório, apresentação, imagens, quadros em LaTeX e junção de conjuntos) funciona sem servidor.
