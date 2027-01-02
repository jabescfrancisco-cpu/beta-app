# Beta · Data Kapital — site para o GitHub Pages

Esta pasta é o site do Beta 0.15.0: a página (`index.html`), os estilos, o código, os dados de Angola, os
manuais de apoio e o motor de cálculo. Os cálculos correm no navegador de quem visita; os dados só saem dele
quando a pessoa guarda os seus dados ou um projecto no seu perfil. Na primeira visita, o ambiente de cálculo em Python vem da CDN
oficial do Pyodide.

## Início, Análise e Desafios

O Beta abre no Início, com os últimos dados de Angola em cartões e num gráfico interactivo; um clique num cartão
abre a série na Análise. A Análise é a área de trabalho de sempre: folha de variáveis, métodos, resultados e
relatório. Os Desafios têm um percurso para cada método do Beta («Teste o seu conhecimento por método»), mais a
história da estatística e da econometria e a economia de Angola. Cada percurso tem cinco níveis, do Iniciante
(10 perguntas) ao Mestre (30), cada vez mais técnicos, e inclui perguntas de cálculo com números novos em cada jogo
(`js/calculos.js`). Há ainda o percurso geral, o desafio do dia, o contra-relógio, a sobrevivência, pontos,
sequências de acertos e conquistas. As perguntas fixas estão em `data/desafios.json`; as que usam números de Angola
são geradas no navegador a partir dos ficheiros de dados e citam a fonte. O progresso fica no navegador de cada
pessoa. Quando se erra, o jogo mostra a resposta certa e explica porquê; no fim, diz que temas rever.

A área aberta fica no endereço: `?area=analise` abre directamente a Análise e `?area=desafios` os Desafios.

As letras Onest e Carlito, servidas com o site em `assets/fontes/`, têm a licença SIL OFL (ficheiros
`LICENCA-*.txt` na mesma pasta).

## Folha de variáveis

O painel de dados mostra a folha de variáveis, com o período de cada série por baixo do nome. «Acrescentar
variáveis» abre as bases numa gaveta ao lado da folha: cada base mostra as suas variáveis e cada uma entra na
folha com um clique, uma a uma, mesmo vindas de bases e frequências diferentes. Na mesma folha podem escrever-se
dados período a período e importar-se ficheiros CSV ou Excel, incluindo os livros .xls antigos (o leitor,
`py/xlrd.json`, tem a licença em `py/LICENCA-xlrd.txt`).

Nos formulários dos modelos, a variável dependente e as explicativas também se escolhem de todas as bases: os
botões «Todas as bases» e «Acrescentar de outra base» abrem uma pesquisa em todo o catálogo, e a variável
escolhida entra na folha e fica logo no seu papel.

Os dados que a pessoa introduz (ficheiros importados, dados colados ou escritos e folhas de trabalho) guardam-se
com «Guardar dados», por baixo do nome do conjunto, no perfil da conta ou só no navegador, com as variáveis
criadas e a fonte indicada. Voltam a aparecer no catálogo, em «Os meus dados», e em «Dados guardados»; depois de
mudar um conjunto guardado, «Guardar alterações» substitui a versão guardada (`js/dados-guardados.js`).

## Contas

Neste site, o Beta pede uma conta: entrada com e-mail e palavra-passe, registo e recuperação da palavra-passe.
Cada conta nova fica pendente até um administrador a validar no menu da conta, em «Validação das contas». Com a
conta validada, a pessoa guarda projectos e conjuntos de dados no perfil e volta a abri-los noutro computador. Em «Os meus dados» pode
pôr uma fotografia no perfil, que o Beta recorta e reduz a 256 × 256 píxeis no navegador antes de a guardar.

As contas, os projectos e os dados guardados ficam no Supabase. A pasta `supabase/` tem as regras da base de dados (`contas.sql`,
que corre uma vez no editor SQL do projecto) e os testes dessas regras (`testes.sql`, que desfaz tudo no fim).
Nestes ficheiros, o e-mail do primeiro administrador está substituído por um exemplo: troque-o antes de os correr
num projecto novo.
O endereço do projecto e a chave publicável estão em `js/config.js`, no campo `supabase`; a chave publicável
pode estar no código, porque a protecção está nas regras. A chave secreta nunca vai para este repositório.

O envio de e-mails do Supabase, sem um servidor de e-mail próprio, só chega aos membros da equipa do projecto.
Para que a recuperação da palavra-passe funcione para todos, configure um servidor SMTP próprio em
*Authentication → SMTP Settings*.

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

O assistente está sempre activo, também sem servidor: estima a partir do que se escreve (por exemplo, «Quero
estimar um VAR com a inflação, o câmbio e o M2 de 2016 a 2025 para analisar a transmissão cambial»). Reconhece o
método, as variáveis do catálogo, a variável dependente, o período e o problema a estudar, monta a folha, corre o
modelo no motor e resume o resultado na conversa. Responde também a dúvidas pontuais com a base de conhecimento do
Beta (`data/glossario.json`) e as perguntas explicadas dos Desafios. As regras estão em `js/assistente.js` e tudo
corre no navegador.

Quem não sabe que variáveis usar pode escrever só o problema (por exemplo, «quero um modelo que estude o efeito
crowding out»). O assistente conhece 27 problemas da economia angolana (`data/problemas.json`): explica a teoria,
propõe as variáveis e o modelo com as séries do catálogo, estima a proposta principal e diz o que o resultado
mostra sobre a hipótese. «Que problemas posso estudar?» lista-os.

Para juntar uma IA às respostas, ligue o servidor da DK: publique `server/copiloto-worker.js` (no ficheiro do
código completo) como Worker da Cloudflare, com a chave guardada só no Worker, e indique o endereço em
`js/config.js`, no campo `copilotoEndpoint`. Com a IA ligada, as dúvidas vão para ela e os pedidos de estimação
continuam no motor.
