// Assistente Beta: lê pedidos escritos em português e transforma-os num plano de estimação (método, variáveis, papéis,
// opções e o problema a estudar) ou numa dúvida, respondida pela base de conhecimento do Beta. Funciona por regras, sem
// IA, e não toca no ecrã nem no motor: quem executa o plano é app.js.

// ------------------------------------------------------------------ texto
// Texto sem acentos e em minúsculas, com o mapa de cada carácter para o texto original (para citar o pedido tal como foi escrito).
export function normalizar(texto) {
  const orig = String(texto || '').replace(/\s+/g, ' ').trim();
  let txt = '';
  const mapa = [];
  for (let i = 0; i < orig.length; i += 1) {
    const n = orig[i].normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    for (const c of n) { txt += c; mapa.push(i); }
  }
  return { orig, txt, mapa };
}
export const semAcento = (t) => normalizar(t).txt;
const trecho = (N, a, b) => (a >= b ? '' : N.orig.slice(N.mapa[a], N.mapa[b - 1] + 1));
const maiuscula = (t) => (t ? t[0].toUpperCase() + t.slice(1) : t);
// Apaga um trecho (substitui por espaços), mantendo as posições.
const apagar = (t, a, b) => t.slice(0, a) + ' '.repeat(b - a) + t.slice(b);

// ------------------------------------------------------------------ conceitos e séries do catálogo
// Cada conceito: expressões que o reconhecem (texto normalizado) e as séries candidatas, pela ordem de preferência.
// «eua» e «prov» são as alternativas quando o pedido fala dos Estados Unidos ou das províncias de Angola.
const B = {
  PM: 'angola-painel-monetario-mensal', PT: 'angola-pib-trimestral', PA: 'angola-pib-anual', AI: 'angola-indicadores',
  IPC: 'ine-ipc-provincias', LUA: 'ine-ipc-luanda-longo', PET: 'petroleo-mensal', EXT: 'bna-indicadores-externos',
  DEX: 'bna-divida-externa', TJ: 'bna-taxas-juro', AGR: 'bna-agregados-monetarios', RES: 'bna-reservas-internacionais',
  BM: 'bna-base-monetaria', SM: 'bna-sintese-monetaria', CT: 'angola-crescimento-trimestral', CA: 'angola-crescimento-actividade',
  PP: 'ine-pib-provincias-painel', EUA: 'macro-eua', PR: 'ine-pib-trimestral-real', ICD: 'ine-contas-anuais-despesa',
};
const c = (lista) => lista.map((x) => { const [b, v] = x.split(':'); return { id: B[b], v }; });
// «SM:cred_privado» → { id: 'bna-sintese-monetaria', v: 'cred_privado' } (usado pelos problemas de data/problemas.json).
export const candidato = (codigo) => c([codigo])[0];

const SECTORES = [
  ['agropecuaria', 'agropecuari[ao]s?|agricultura|sector agricola', 'Agropecuária e silvicultura'],
  ['pescas', 'pescas?\\b|sector das pescas', 'Pesca e aquicultura'],
  ['diamantes_minerais', 'diamantes?|diamantifer[oa]|mineracao|extraccao mineira', 'Extracção de diamantes e outros minerais'],
  ['industria', 'industria( transformadora)?', 'Indústria transformadora'],
  ['construcao', 'construcao', 'Construção'],
  ['comercio', 'comercio', 'Comércio'],
  ['transportes', 'transportes?\\b', 'Transportes e armazenagem'],
  ['financas', 'intermediacao financeira|sector financeiro|setor financeiro', 'Intermediação financeira e seguros'],
  ['imobiliario', 'imobiliari[oa]', 'Serviços imobiliários'],
  ['alojamento', 'alojamento|restauracao|hotelaria', 'Alojamento e restauração'],
  ['comunicacoes', 'telecomunicacoes|comunicacoes', 'Informação e comunicação'],
];

const CONCEITOS = [
  // preços
  { id: 'inflacao_luanda', rx: 'inflacao (homologa )?(em|de|na cidade de) luanda|ipc de luanda|precos (em|de) luanda', r: 'Inflação homóloga em Luanda', cand: ['IPC:homologa_luanda', 'LUA:homologa'] },
  { id: 'inflacao_mensal', rx: 'inflacao mensal|variacao mensal (do ipc|dos precos)', r: 'Inflação mensal', cand: ['PM:inflacao_mensal', 'IPC:ipc_var_mensal'] },
  { id: 'inflacao_acumulada', rx: 'inflacao acumulada', r: 'Inflação acumulada no ano', cand: ['IPC:ipc_var_acumulada'] },
  { id: 'deflator', rx: '(inflacao (medida )?pelo )?deflator( do pib| implicito)?', r: 'Deflator do PIB (variação)', cand: ['PA:deflator_var', 'AI:inflacao_deflator'] },
  { id: 'inflacao', rx: 'taxas? de inflacao|inflacao( homologa)?( nacional)?|subida (geral )?dos precos|aumento (geral )?dos precos', r: 'Inflação homóloga', cand: ['PM:inflacao_homologa', 'IPC:ipc_homologa', 'AI:inflacao'], eua: ['EUA:infl'], taxa: true },
  { id: 'ipc', rx: '\\bipc\\b|indices? (de|dos) precos( no| ao)?( consumidor)?|nivel (geral )?(de|dos) precos|precos no consumidor', r: 'Índice de preços no consumidor', cand: ['PM:ipc', 'IPC:ipc'], eua: ['EUA:cpi'] },
  // câmbio, moeda e juros
  { id: 'cambio', rx: 'taxas? de cambio|\\bcambio\\b|kwanzas? por dolar|\\bkz ?/ ?usd\\b|kz por usd|(desvalorizacao|depreciacao|valor) (cambial|do kwanza)|preco do dolar|cotacao do dolar', r: 'Taxa de câmbio (Kz por USD)', cand: ['PM:cambio_kz_usd', 'EXT:cambio_medio', 'AI:cambio'] },
  { id: 'm1', rx: '\\bm1\\b', r: 'M1', cand: ['PM:m1', 'AGR:m1'], eua: ['EUA:m1'] },
  { id: 'm3', rx: '\\bm3\\b', r: 'M3', cand: ['PM:m3', 'AGR:m3', 'SM:m3'] },
  { id: 'agregados', rx: 'agregados monetarios', r: 'Agregados monetários', grupo: [['m1', 'M1', 'PM:m1'], ['m2', 'M2', 'PM:m2'], ['m3', 'M3', 'PM:m3']], cand: [] },
  { id: 'm2', rx: '\\bm2\\b|massa monetaria|oferta (de|da) moeda|quantidade de moeda|agregado monetario', r: 'M2', cand: ['PM:m2', 'AGR:m2', 'AI:massa_monetaria'] },
  { id: 'base_monetaria', rx: 'base monetaria', r: 'Base monetária', cand: ['PM:base_monetaria', 'BM:base_monetaria'] },
  { id: 'reservas_obrig', rx: 'reservas obrigatorias', r: 'Reservas obrigatórias', cand: ['BM:reservas_obrigatorias'] },
  { id: 'credito', rx: 'credito (ao|a) (sector|setor) privado|credito privado|credito (a|à) economia|credito bancario|\\bcredito\\b|emprestimos bancarios', r: 'Crédito ao sector privado', cand: ['PM:credito_privado', 'SM:cred_privado'] },
  { id: 'dolarizacao', rx: 'dolarizacao', r: 'Dolarização dos depósitos', cand: ['PM:dolarizacao', 'AGR:dolarizacao'], taxa: true },
  { id: 'luibor_3m', rx: 'luibor (a |de )?3 ?m(eses)?|taxa interbancaria a 3 meses', r: 'LUIBOR a 3 meses', cand: ['PM:luibor_3m', 'TJ:luibor_3m'], taxa: true },
  { id: 'luibor', rx: 'luibor( overnight)?|taxas? interbancarias?|mercado interbancario', r: 'LUIBOR overnight', cand: ['PM:luibor_overnight', 'TJ:luibor_overnight'], taxa: true },
  { id: 'bt', rx: 'bilhetes do tesouro', r: 'Bilhetes do Tesouro a 364 dias', cand: ['TJ:bt_364'], taxa: true },
  { id: 'juro_real', rx: 'taxas? de juro reais?|juros? reais?', r: 'Taxa de juro real', cand: [], eua: ['EUA:realint'],
    sem: 'O catálogo do Beta não tem uma taxa de juro real de Angola; pode calculá-la a partir da taxa básica do BNA e da inflação.' },
  { id: 'juros', rx: 'taxas de juros?\\b(?! (do|da|de) )|\\bjuros\\b(?! (do|da|de) )', r: 'Taxas de juro', grupo: [['taxa_bna', 'Taxa básica do BNA', 'PM:taxa_bna'], ['luibor', 'LUIBOR overnight', 'PM:luibor_overnight'], ['luibor_3m', 'LUIBOR a 3 meses', 'PM:luibor_3m']], cand: [] },
  { id: 'taxa_bna', rx: 'taxa basica|taxa (de juro )?(do )?bna|taxa de politica monetaria|taxa director[a]|taxa diretora|taxa de referencia|taxas? de juros?|\\bjuros?\\b|politica monetaria', r: 'Taxa básica do BNA', cand: ['PM:taxa_bna', 'TJ:taxa_bna'], eua: ['EUA:tbilrate'], taxa: true },
  { id: 'reservas', rx: 'reservas( internacionais| externas| cambiais| liquidas)?', r: 'Reservas internacionais', cand: ['PM:reservas_usd', 'RES:reservas_usd', 'EXT:reservas'] },
  // petróleo e produção
  { id: 'producao_petroleo', rx: 'producao (de |do )?petroleo|producao petrolifera', r: 'Produção de petróleo', cand: ['AI:producao_petroleo'] },
  { id: 'wti', rx: '\\bwti\\b', r: 'Petróleo WTI', cand: ['PET:wti'] },
  { id: 'cresc_nao_petrolifero', rx: 'crescimento( real)?( homologo)? (do |da )?(pib |economia |sector |setor |produto )?nao petrolifer[oa]', r: 'Crescimento do PIB não petrolífero', cand: ['PT:cresc_nao_petrolifero', 'PA:cresc_nao_petrolifero'], taxa: true },
  { id: 'cresc_petrolifero', rx: 'crescimento( real)?( homologo)? (do |da )?(pib |sector |setor |produto )?petrolifer[oa]', r: 'Crescimento do PIB petrolífero', cand: ['PT:cresc_petrolifero', 'PA:cresc_petrolifero'], taxa: true },
  { id: 'pib_nao_petrolifero', rx: '(pib|produto|sector|setor|economia|actividade|atividade) nao petrolifer[oa]', r: 'PIB não petrolífero', cand: ['PT:pib_nao_petrolifero', 'PA:pib_nao_petrolifero'] },
  { id: 'pib_petrolifero', rx: '(pib|produto|sector|setor) petrolifer[oa]', r: 'PIB petrolífero', cand: ['PT:pib_petrolifero', 'PA:pib_petrolifero'] },
  { id: 'brent', rx: '\\bbrent\\b|precos? (do |de |internacionais do )?petroleo|cotacao do petroleo|\\bpetroleo\\b|\\bcrude\\b', r: 'Preço do petróleo Brent', cand: ['PM:brent', 'PET:brent', 'PT:brent', 'AI:brent'] },
  // actividade económica
  { id: 'cresc_pib_pc', rx: 'crescimento( real)? do pib per capita', r: 'Crescimento real do PIB per capita', cand: ['PA:cresc_pib_pc_real'], taxa: true },
  { id: 'pib_pc', rx: 'pib per capita|rendimento per capita|pib por habitante|produto per capita', r: 'PIB per capita', cand: ['PA:pib_pc'], prov: ['PP:pib_pc'] },
  ...SECTORES.map(([v, rx, r]) => ({ id: `cresc_${v}`, rx: `crescimento( real)?( homologo)? (d[aoe]s? )?(${rx})`, r: `Crescimento real: ${r}`, cand: [`CT:${v}`, `CA:${v}`], taxa: true })),
  { id: 'cresc_pib', rx: 'crescimento( real)?( homologo)? (do pib|da economia|do produto|economico)|crescimento economico|taxas? de crescimento (do pib|economico|da economia)|variacao real do pib|\\b(taxa de )?crescimento( real)?\\b(?! (d[aoe]s?|em|no|na|nos|nas) )', r: 'Crescimento real do PIB', cand: ['PT:cresc_pib', 'PA:cresc_pib_real'], prov: ['PP:cresc_real'], taxa: true },
  { id: 'pib_real', rx: 'pib real|pib em volume|produto real|pib a precos constantes|volume do pib', r: 'PIB real (volume, ajustado de sazonalidade)', cand: ['PR:vol_pib'] },
  { id: 'pib', rx: '\\bpib\\b|produto interno bruto|actividade economica|atividade economica', r: 'PIB', cand: ['PT:pib', 'PA:pib', 'AI:pib_usd'], eua: ['EUA:realgdp'], prov: ['PP:pib'] },
  ...SECTORES.map(([v, rx, r]) => ({ id: `sector_${v}`, rx, r, cand: [`PT:${v}`] })),
  { id: 'consumo_publico', rx: 'consumo (publico|do governo|da administracao publica|do estado)|despesa de consumo publico', r: 'Consumo público', cand: ['PA:consumo_publico'], eua: ['EUA:realgovt'] },
  { id: 'consumo', rx: 'consumo (privado|das familias|final das familias|dos particulares)|\\bconsumo\\b(?! (intermedio|de electricidade|de energia))', r: 'Consumo das famílias', cand: ['PA:consumo_familias'], eua: ['EUA:realcons'] },
  { id: 'ide', rx: 'investimento (directo|direto)( estrangeiro)?|\\bide\\b', r: 'Investimento directo estrangeiro líquido (% do PIB)', cand: ['EXT:ide_liquido_pib'], taxa: true },
  { id: 'taxa_investimento', rx: 'taxa de investimento', r: 'Taxa de investimento (FBCF em % do PIB)', cand: ['PA:taxa_investimento'], taxa: true },
  { id: 'investimento', rx: '\\binvestimento\\b( privado| total| bruto)?|\\bfbcf\\b|formacao bruta de capital( fixo)?', r: 'Formação bruta de capital fixo', cand: ['PA:fbcf'], eua: ['EUA:realinv'] },
  { id: 'exportacoes', rx: 'exportac(ao|oes)', r: 'Exportações de bens e serviços', cand: ['PA:exportacoes', 'EXT:export_bs'] },
  { id: 'importacoes', rx: 'importac(ao|oes)', r: 'Importações de bens e serviços', cand: ['PA:importacoes', 'EXT:import_bs'] },
  { id: 'conta_corrente', rx: '(saldo da )?conta corrente|balanca corrente', r: 'Saldo da conta corrente (% do PIB)', cand: ['AI:conta_corrente', 'EXT:conta_corrente_pib'], taxa: true },
  // finanças públicas e dívida
  { id: 'divida_externa', rx: 'divida externa', r: 'Dívida externa total', cand: ['EXT:divida_ext_total', 'DEX:total'] },
  { id: 'divida_publica', rx: 'divida publica|endividamento publico|divida (do estado|do governo|governamental)|\\bdivida\\b', r: 'Dívida pública (% do PIB)', cand: ['AI:divida_publica'], taxa: true },
  { id: 'saldo_orcamental', rx: 'saldo orcamental|defice (orcamental|publico|fiscal)|\\bdefice\\b|\\bdeficit\\b|excedente orcamental|saldo (fiscal|das contas publicas)', r: 'Saldo orçamental (% do PIB)', cand: ['AI:saldo_orcamental'], taxa: true },
  { id: 'receita_publica', rx: 'receitas? (publicas?|fiscal|fiscais|do estado|orcamentais?|das administracoes publicas)', r: 'Receita pública (% do PIB)', cand: ['AI:receita_publica'], taxa: true },
  { id: 'despesa_publica', rx: 'despesas? (publicas?|do estado|orcamentais?|governamentais?|das administracoes publicas)|gastos? (publicos?|do governo|do estado)', r: 'Despesa pública (% do PIB)', cand: ['AI:despesa_publica'], taxa: true },
  // população e outros
  { id: 'populacao', rx: 'populacao|demografi\\w*', r: 'População', cand: ['AI:populacao', 'PA:populacao'], eua: ['EUA:pop'] },
  { id: 'electricidade', rx: 'electricidade|eletricidade|energia electrica|energia eletrica', r: 'Produção de electricidade', cand: ['AI:electricidade'] },
  { id: 'remuneracoes', rx: 'salarios?|remuneracoes|massa salarial', r: 'Remuneração dos empregados', cand: ['PA:remuneracoes'] },
  { id: 'poupanca', rx: 'poupanca', r: 'Poupança bruta (% do PIB)', cand: ['PA:poupanca_pib'], taxa: true },
  { id: 'rendimento_disponivel', rx: 'rendimento disponivel', r: 'Rendimento disponível real', cand: [], eua: ['EUA:realdpi'],
    sem: 'O catálogo do Beta não tem o rendimento disponível de Angola.' },
  { id: 'desemprego', rx: 'desemprego|taxa de emprego|\\bemprego\\b', r: 'Desemprego', cand: [], eua: ['EUA:unemp'], taxa: true,
    sem: 'O catálogo do Beta não tem uma série de desemprego de Angola.' },
].map((x) => ({ ...x, re: new RegExp(x.rx, 'g'), cand: c(x.cand), eua: x.eua ? c(x.eua) : null, prov: x.prov ? c(x.prov) : null,
  grupo: x.grupo ? x.grupo.map(([id, r, k]) => ({ id, r, cand: c([k]) })) : null }));

// Frases de opções que não são variáveis e não devem ser lidas como tal («em taxas de crescimento», «em logaritmos»…).
const FRASES_OPCAO = /\bem (taxas? de crescimento|variacoes|logaritmos?|logs?|niveis|nivel|diferencas|primeiras diferencas)\b|\bsem (as )?transform\w*|\b(tornar|torna|tornando|transformar|transforma) (as )?(series|variaveis) (em )?estacionarias\b/g;

// ------------------------------------------------------------------ métodos
const METODOS_RX = [
  ['vec', /\bvecm?\b|correc?cao (do|de) erros?|modelo (vectorial|vetorial) de correc?cao|cointegra\w*|johansen/],
  ['ardl', /\bn?ardl\b|desfasamentos distribuidos|teste dos limites|bounds test|pesaran/],
  ['var', /\bvar\b|(vector|vetor)(ial)? autorregressiv\w*|autorregressivo (vectorial|vetorial)|auto[- ]?regressao (vectorial|vetorial)|\bgranger\b|impulso[- ]resposta|respostas? a impulsos?|decomposicao da variancia/],
  ['arch', /\bg?arch\b|\bgjr\b|\begarch\b|volatilidade|heterocedasticidade condicional/],
  ['binario', /\blogit\b|\bprobit\b|regressao logistica|modelo binario|escolha binaria|probabilidade de\b/],
  ['painel', /\bpainel\b|efeitos fixos|efeitos aleatorios|\bhausman\b/],
  ['quebras', /quebras? estrutura\w*|\bchow\b|bai[- ]perron|\bcusum\b|mudancas? estrutura\w*/],
  ['ciclo', /\bhiato\b|filtro hp|hodrick|prescott|filtro de hamilton|produto potencial|ciclo economico|tendencia e (o )?ciclo/],
  ['arima', /\bs?arima\b|\barma\b|box[- ]jenkins/],
  ['alisamento', /alisamento|suavizacao exponencial|\bholt\b|winters/],
  ['medias_moveis', /medias? moveis/],
  ['comparar', /compar\w* (os )?metodos|compar\w* (as )?previsoes|melhor metodo de previsao/],
  ['acp', /componentes principais|\bacp\b|\bpca\b|indice composto/],
  ['agrupamentos', /\bagrupamentos?\b|\bclusters?\b|k[- ]?medias|k[- ]?means|tipologia/],
  ['raiz', /raiz(es)? unitaria|estacionari\w*|\badf\b|dickey|\bkpss\b|phillips[- ]perron|ordem de integracao/],
  ['inferencia', /\bteste t\b|testes? de hipoteses?|\banova\b|diferencas? (de|entre) (as )?medias|compar\w* (as )?medias|normalidade|qui[- ]quadrado|wilcoxon|kruskal|correlac?cao (e )?significativa|teste de correlac?cao|teste de (igualdade|diferenca)|\bcorrelac?(cao|oes)\b/],
  ['mqo', /\bmqo\b|\bols\b|minimos quadrados|regress(ao|ar|oes)( linear| multipla| simples)?|modelo linear|elasticidade/],
  ['explorar', /estatisticas? descritivas?|\bdescritiv\w*|resumo estatistico|analise exploratoria|\bexplor(ar|a|e) (os|as) (dados|variaveis)|\bevolucao\b/],
];
export const NOME_METODO = {
  explorar: 'estatística descritiva', inferencia: 'teste de hipóteses', mqo: 'regressão linear (MQO)', raiz: 'teste de raiz unitária',
  arima: 'modelo ARIMA', medias_moveis: 'previsão por médias móveis', alisamento: 'alisamento exponencial', comparar: 'comparação de métodos de previsão',
  var: 'modelo VAR', vec: 'modelo VEC', arch: 'modelo GARCH', binario: 'modelo logit', painel: 'modelo de dados em painel',
  ardl: 'modelo ARDL', quebras: 'procura de quebras estruturais', ciclo: 'filtro HP e hiato', acp: 'análise de componentes principais',
  agrupamentos: 'análise de agrupamentos',
};
// Quantas variáveis pede cada método: [mínimo, máximo].
export const LIMITES = {
  explorar: [1, 12], inferencia: [1, 6], mqo: [2, 12], raiz: [1, 4], arima: [1, 1], medias_moveis: [1, 1], alisamento: [1, 1],
  comparar: [1, 1], var: [2, 6], vec: [2, 5], arch: [1, 1], binario: [2, 12], painel: [2, 12], ardl: [2, 5], quebras: [1, 6],
  ciclo: [1, 1], acp: [2, 12], agrupamentos: [2, 12],
};
const COM_DEPENDENTE = new Set(['mqo', 'binario', 'painel', 'ardl', 'quebras']);

// ------------------------------------------------------------------ intenção
const RX_SAUDACAO = /^(ola|oi|bom dia|boa tarde|boa noite|boas|hey|saudacoes|viva)\b/;
const RX_OBRIGADO = /^(obrigad[oa]|muito obrigad[oa]|obg|valeu|agradeco|perfeito|optimo|otimo|excelente|fixe)\b/;
const RX_AJUDA = /\b(o que (consegues|sabes|podes|pode|consegue|sabe) fazer|como (funcionas|funciona o assistente|te uso|uso o assistente)|que pedidos|exemplos de pedidos)\b|^ajuda\b|^help\b/;
const RX_PERGUNTA = /^(o que|o que e|que e|que sao|como|porque|por que|porqu|qual|quais|quando|onde|para que|quem|sera que|e possivel|e preciso|e necessario|devo|posso|quanto|quantos|quantas|significa|explica|explique|explicar|define|defina|diferenca|qual a diferenca|o significado|preciso de saber|tenho uma duvida|duvida)\b/;
const RX_DUVIDA_DENTRO = /\b(o que e|o que sao|o que significa|que significa|quero saber o que|gostaria de saber o que|queria saber o que|explica-me|explica me|explique-me|diz-me o que|qual e a diferenca|qual a diferenca|como se interpreta|como interpreto|como interpretar|como se le|para que serve|como funciona|o que quer dizer)\b/;
const RX_PEDIDO_EDUCADO = /^(podes|pode|poderias|poderia|consegues|consegue|conseguirias|conseguiria|queres|quer|vamos|bora|faz favor|por favor|se faz favor)\b/;
const RX_ACCAO = /\b(quero|queria|gostaria|preciso|pretendo|desejo|vamos|estima|estime|estimar|estimes|corre|corra|correr|faz|faca|fazer|calcula|calcule|calcular|testa|testar|teste a|teste o|teste se|analisa|analisar|compara|compare|comparar|preve|preveja|prever|projecta|projeta|modela|modele|modelar|aplica|aplique|aplicar|ajusta|ajuste|ajustar|roda|rode|rodar|gera|gere|gerar|mostra|mostre|mostrar|descreve|descreva|resume|resuma|examina|verifica|verifique|explora|explore|procura|procure|separa|separe|agrupa|agrupe|decompoe|estuda|estude|estudar)\b/;
const RX_VALOR = /^(qual|quais|quanto|quantos|quantas)\b.*\b(e|foi|sao|esta|estava|vale|valia|ficou|registou|regista|anda)\b|\b(ultimo valor|ultimos valores|valor mais recente|valor actual|valor atual|ultimos dados|dado mais recente|ultima leitura)\b|^(a|o) (inflacao|cambio|taxa|pib|brent|m2|crescimento)\b.*\b(actual|atual|hoje|agora)\??$/;
// Pedidos sobre o resultado actual, o relatório e a folha.
const RX_RESULTADO = /\b(interpreta|interpretar|interprete|explica|explique|explicar|resume|resuma|resumir|comenta|comente|comentar|le|leia|ler)\b.{0,40}\b(resultado|resultados|modelo|estimacao|analise|regressao|output|saida)\b|\bo que (diz|significa|quer dizer|mostra) (este|esse|o|o ultimo) (resultado|modelo|output)\b/;
const RX_RELATORIO = /\b(gera|gere|gerar|extrai|extraia|extrair|faz|faca|fazer|cria|crie|criar|prepara|prepare|preparar|abre|abrir|quero)\b.{0,30}\brelatorio\b/;
const RX_FOLHA = /\b(acrescenta|acrescente|acrescentar|adiciona|adicione|adicionar|junta|junte|juntar|poe|ponha|por|carrega|carregue|carregar|traz|traga|trazer|mete|meta)\b.{0,60}\b(folha|na folha|a folha)\b/;
const RX_ABRIR = /\b(abre|abra|abrir|carrega|carregue|carregar|mostra|mostre)\s+(a base|o conjunto|a serie|os dados|a folha)\s+(d[eoa]s?\s+|com\s+)?(.{3,})$/;
// Guardar os dados da folha e ver os dados guardados (0.15). «Como guardo os meus dados?» é uma dúvida: responde o glossário.
const RX_VER_GUARDADOS = /\b(os )?(meus )?dados (guardados|salvos|gravados)\b|\bdados que (guardei|salvei|gravei)\b|\bonde (estao|ficam|ficaram|guardei|salvei) os (meus )?dados\b/;
const RX_GUARDAR_DADOS = /^(por favor,? )?(quero |queria |podes |pode |consegues |preciso de |vamos )?(guard(a|e|ar|o)|salv(a|e|ar|o)|grav(a|e|ar|o))\b.{0,40}\b(dados|folha|conjunto|tabela|ficheiro|series?|variaveis)\b/;
const RX_LISTA_PROBLEMAS = /\b(que|quais) (problemas|temas|assuntos|trabalhos|modelos|estudos)\b.{0,40}\b(posso|pode|podemos|da para|consigo|se podem)\b|\b(ideias|sugestoes|temas|exemplos) (de|para) (investigacao|tese|teses|trabalho|trabalhos|monografia|monografias|estudo|estudos|projecto|projectos|projeto|pesquisa)\b|\bque (posso|pode|podemos) (estudar|investigar|analisar)\b|\blista (de|dos) (problemas|temas)\b/;
const RX_EXECUTAR_PROBLEMA = /\b(estima|estime|estimar|corre|corra|correr|faz|faca|fazer|calcula|calcule|testa|teste|testar|aplica|aplique|quero (estimar|testar|um modelo|uma regressao|um var|uma analise|analisar|estudar|medir|ver|perceber)|queria (estimar|testar|um modelo|uma analise|estudar)|preciso de (estimar|um modelo|testar|estudar)|gostaria de (estimar|testar|um modelo|estudar))\b/;
const RX_MODELO_PARA = /\b(modelo|estudo|trabalho|analise|investigacao|tese|monografia|regressao|pesquisa)\b.{0,60}\b(estud\w*|analis\w*|sobre|efeito|efeitos|impacto|impactos|relacao|determinantes|explicar)\b/;
const RX_PREVER = /\bprev(er|e|eja|ejam|isao|isoes)\b|projec?c(ao|oes)|\bprojec?ta(r)?\b|\bforecast/;

const PROPOSITO = /\b(para|de modo a|a fim de|com o (objec?tivo|fim|proposito) de|no sentido de|por forma a)\s+(analisar|estudar|perceber|compreender|avaliar|explicar|ver|medir|testar|verificar|investigar|examinar|entender|responder|identificar|quantificar|saber|mostrar|aferir|determinar|discutir|explorar|captar|descrever|apurar|medirmos|percebermos|analisarmos)\b/;

// ------------------------------------------------------------------ leitura do pedido
// Encontra os conceitos num trecho do texto normalizado, pela ordem em que aparecem; apaga cada achado para que um
// conceito mais geral não volte a apanhar as mesmas palavras.
function acharConceitos(t, desde, ate, contexto) {
  let txt = t.slice(0, ate);
  const achados = [];
  for (const k of CONCEITOS) {
    k.re.lastIndex = 0;
    let m;
    while ((m = k.re.exec(txt))) {
      if (!m[0].trim()) { k.re.lastIndex += 1; continue; }
      const a = m.index, b = m.index + m[0].length;
      if (a < desde) continue;
      achados.push({ k, a, b });
      txt = apagar(txt, a, b);
    }
  }
  achados.sort((x, y) => x.a - y.a);
  const vistos = new Set();
  const out = [];
  for (const h of achados) {
    if (vistos.has(h.k.id)) continue;
    vistos.add(h.k.id);
    if (h.k.grupo) {
      for (const g of h.k.grupo) if (!vistos.has(g.id)) { vistos.add(g.id); out.push({ id: g.id, rotulo: g.r, a: h.a, b: h.b, cand: g.cand, taxa: true, sem: null, grupo: h.k.r }); }
      continue;
    }
    const cand = (contexto.eua && h.k.eua) || (contexto.prov && h.k.prov) || h.k.cand;
    const x = { id: h.k.id, rotulo: h.k.r, a: h.a, b: h.b, cand, taxa: !!h.k.taxa, sem: cand.length ? null : h.k.sem || 'Esta variável não está no catálogo do Beta.' };
    if (h.k.id === 'taxa_bna' && /politica monetaria/.test(t.slice(h.a, h.b))) x.nota = 'Tomei a taxa básica do BNA como medida da política monetária.';
    out.push(x);
  }
  return out;
}

// Colunas da folha activa: o nome escrito tal e qual («cresc_pib_real») ou o mesmo conceito pela origem ou pelo rótulo.
function ligarAFolha(conceitos, N, folha) {
  if (!folha || !folha.colunas || !folha.colunas.length) return conceitos;
  const cols = folha.colunas;
  // conceito a que cada coluna corresponde melhor (o primeiro da lista cujo padrão apanha o nome e o rótulo)
  const melhor = new Map();
  const primeiro = (t) => CONCEITOS.find((x) => { x.re.lastIndex = 0; return x.re.test(t); });
  for (const col of cols) {
    const k = primeiro(semAcento(col.nome.replace(/_/g, ' '))) || primeiro(semAcento(col.rotulo || ''));
    if (k) melhor.set(col.nome, k.id);
  }
  for (const x of conceitos) {
    const pelaOrigem = cols.find((col) => x.cand.some((k) => (folha.id === k.id && col.nome === k.v)
      || (folha.origens && folha.origens[col.nome] && folha.origens[col.nome].conjunto === k.id && folha.origens[col.nome].variavel === k.v)));
    const doCatalogo = (col) => folha.base || (folha.origens && folha.origens[col.nome]);
    const peloRotulo = cols.find((col) => !doCatalogo(col) && melhor.get(col.nome) === x.id);
    const col = pelaOrigem || peloRotulo;
    if (col) x.naFolha = col.nome;
  }
  // nomes de colunas escritos no pedido
  const ja = new Set(conceitos.map((x) => x.naFolha).filter(Boolean));
  for (const col of cols) {
    if (ja.has(col.nome) || col.nome.length < 2) continue;
    const nome = semAcento(col.nome);
    const re = new RegExp(`(^|[^a-z0-9_])${nome.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^a-z0-9_])`);
    const m = re.exec(N.txt);
    if (m && nome.includes('_')) {
      const a = m.index + m[1].length;
      conceitos.push({ id: `col:${col.nome}`, rotulo: col.rotulo || col.nome, a, b: a + nome.length, cand: [], naFolha: col.nome, taxa: false, sem: null });
    }
  }
  conceitos.sort((x, y) => x.a - y.a);
  return conceitos;
}

// Período: «de 2010 a 2020», «entre 2015 e 2024», «desde 2016», «a partir de 2012», «até 2019», «2015T1–2020T4», «nos últimos 10 anos».
function lerPeriodo(t) {
  const P = '((?:19|20)\\d{2})(?:\\s*[tq]([1-4])|-(\\d{1,2}))?';
  const ponto = (m, i) => ({ ano: Number(m[i]), sub: m[i + 1] ? Number(m[i + 1]) : m[i + 2] ? Number(m[i + 2]) : null });
  let m = new RegExp(`\\b(?:de|desde|entre|do ano de|no periodo de|para o periodo)?\\s*${P}\\s*(?:a|ate|e|-|–|—)\\s*${P}\\b`).exec(t);
  if (m) return { ini: ponto(m, 1), fim: ponto(m, 4), texto: m[0].trim() };
  m = new RegExp(`\\b(?:desde|a partir de|depois de|apos)\\s+(?:o ano de |o |)${P}`).exec(t);
  if (m) return { ini: ponto(m, 1), fim: null, texto: m[0] };
  m = new RegExp(`\\b(?:ate|antes de)\\s+(?:o ano de |)${P}`).exec(t);
  if (m) return { ini: null, fim: ponto(m, 1), texto: m[0] };
  m = /\b(?:nos|dos|para os) ultimos (\d{1,2}) anos\b/.exec(t);
  if (m) return { ultimos: Number(m[1]), texto: m[0] };
  return null;
}

function lerOpcoes(t) {
  const o = {};
  let m = /\b(\d{1,2})\s*(desfasamentos?|defasagens?|desfasagens?|lags?|atrasos?)\b/.exec(t) || /\bvar\s*\(\s*(\d{1,2})\s*\)/.exec(t);
  if (m) o.lags = Number(m[1]);
  if (/\bem (logaritmos?|logs?)\b|\blog[- ]log\b|\belasticidades?\b|\blogaritmiz/.test(t)) o.log = true;
  if (/\bem (taxas? de crescimento|variacoes)\b/.test(t)) o.crescimento = true;
  if (/\bem (primeiras )?diferencas\b/.test(t)) o.diferencas = true;
  if (/\bsem (as )?transform\w*|\bem niveis?\b|\bsem tornar\b/.test(t)) o.estacionar = false;
  if (/\bmensa(l|is)\b/.test(t)) o.freq = 'mensal';
  else if (/\btrimestra(l|is)\b/.test(t)) o.freq = 'trimestral';
  else if (/\banua(l|is)\b/.test(t)) o.freq = 'anual';
  m = /\b(?:proxim[oa]s|seguintes)\s+(\d{1,2})\s*(meses|trimestres|anos|periodos)\b/.exec(t)
    || /\b(\d{1,2})\s*(meses|trimestres|anos|periodos|passos)\s*(?:a frente|de horizonte|para a frente|seguintes)\b/.exec(t)
    || /\bhorizonte de (\d{1,2})\s*(meses|trimestres|anos|periodos)?\b/.exec(t)
    || (RX_PREVER.test(t) ? /\b(?:para|em|a)\s+(\d{1,2})\s*(meses|trimestres|anos|periodos)\b/.exec(t) : null);
  if (m) {
    o.passos = Math.min(36, Number(m[1]));
    if (!o.freq && m[2]) o.freq = { meses: 'mensal', trimestres: 'trimestral', anos: 'anual' }[m[2]] || undefined;
    if (!o.freq) delete o.freq;
  }
  if (/\b(bic|schwarz|sbic)\b/.test(t)) o.criterio = 'bic';
  else if (/\b(hqic|hannan)/.test(t)) o.criterio = 'hqic';
  else if (/\baic\b|akaike/.test(t)) o.criterio = 'aic';
  if (/\b(hac|newey)/.test(t)) o.erros = 'HAC';
  else if (/\berros?( padrao)? robustos?\b|\bhc1\b|\bwhite\b/.test(t)) o.erros = 'HC1';
  else if (/\bcluster\b|erros agrupados/.test(t)) o.erros = 'cluster';
  m = /\bs?arima\s*\(\s*(\d)\s*,\s*(\d)\s*,\s*(\d)\s*\)/.exec(t);
  if (m) o.arima = { p: Number(m[1]), d: Number(m[2]), q: Number(m[3]) };
  if (/\bgjr\b/.test(t)) o.modeloArch = 'gjr';
  else if (/\barch\b/.test(t) && !/\bgarch\b/.test(t)) o.modeloArch = 'arch';
  if (/\bt de student\b|distribuicao t\b/.test(t)) o.distribuicao = 't';
  if (/\bprobit\b/.test(t)) o.modeloBinario = 'probit';
  if (/\bcom tendencia\b|\btendencia (linear|deterministica)\b/.test(t)) o.tendencia = true;
  if (/efeitos fixos/.test(t)) o.efeitos = 'fixos';
  else if (/efeitos aleatorios/.test(t)) o.efeitos = 'aleatorios';
  if (/\bnardl\b|assimetri/.test(t)) o.nardl = true;
  // acontecimento dos modelos binários: «inflação acima de 20%», «crescimento negativo», «recessão»
  m = /\b(acima|superior|maior|mais)\s+(?:d[eoa]s?|a|que)?\s*(-?\d+(?:[.,]\d+)?)\s*%?/.exec(t);
  if (m) { o.condicao = '>'; o.valor = Number(m[2].replace(',', '.')); }
  m = /\b(abaixo|inferior|menor|menos)\s+(?:d[eoa]s?|a|que)?\s*(-?\d+(?:[.,]\d+)?)\s*%?/.exec(t);
  if (m) { o.condicao = '<'; o.valor = Number(m[2].replace(',', '.')); }
  if (/\brecess(ao|oes)\b|crescimento negativo|contraccao|contracao/.test(t) && !o.condicao) { o.condicao = '<'; o.valor = 0; o.recessao = true; }
  // testes de hipóteses
  if (/normalidade/.test(t)) o.teste = 'normalidade';
  else if (/correlac?(cao|oes)/.test(t)) o.teste = 'correlacao';
  else if (/\banova\b|grupos/.test(t)) o.teste = 'anova';
  m = /antes e depois d[eo]\s+((?:19|20)\d{2})/.exec(t);
  if (m) { o.teste = 'periodos'; o.corte = Number(m[1]); }
  m = /\b(?:igual|diferente|superior|inferior)\s+(?:a|de)\s+(-?\d+(?:[.,]\d+)?)\b/.exec(t);
  if (m && !o.teste) { o.teste = 'media'; o.valorMedia = Number(m[1].replace(',', '.')); }
  if (/compar\w* (as )?medias|diferencas? (de|entre) (as )?medias|\bteste t\b/.test(t) && !o.teste) o.teste = 'medias';
  m = /\b(?:em|no ano de|na data de|a partir de)\s+((?:19|20)\d{2})\b/.exec(t);
  if (m) { o.dataQuebra = Number(m[1]); o.ano = Number(m[1]); }
  return o;
}

// Que variável é a dependente: «efeito de X sobre Y», «Y em função de X», «explicar Y com X», «X afecta Y»…
function escolherDependente(N, conceitos, inicio, fim) {
  const t = N.txt;
  const vs = conceitos.filter((x) => x.a >= inicio && x.a < fim);
  if (vs.length < 2) return vs.length ? conceitos.indexOf(vs[0]) : null;
  const depois = (pos) => vs.find((x) => x.a >= pos);
  const antes = (pos) => [...vs].reverse().find((x) => x.b <= pos);
  let m = /\b(efeitos?|impactos?|influencias?|contributo|contribuicao|peso|papel|repercussao|reflexo|transmissao|pass[- ]?through|elasticidade|resposta)\b/.exec(t);
  if (m) {
    const re = /\b(sobre|em|no|na|nos|nas|para)\b/g;
    re.lastIndex = m.index + m[0].length;
    let s;
    while ((s = re.exec(t))) {
      const alvo = depois(s.index);
      const origem = vs.find((x) => x.a > m.index && x.a < s.index);
      if (alvo && origem && alvo !== origem) return conceitos.indexOf(alvo);
      if (!alvo) break;
    }
  }
  m = /\bvariavel dependente\b\s*(e|:|=|sera|seja)?\s*/.exec(t);
  if (m && depois(m.index + m[0].length)) return conceitos.indexOf(depois(m.index + m[0].length));
  m = /\b(em funcao d[eoa]s?|depende d[eoa]s?|explicad[oa]s? (por|pel[oa]s?)|determinad[oa]s? (por|pel[oa]s?)|contra)\b/.exec(t);
  if (m && antes(m.index)) return conceitos.indexOf(antes(m.index));
  m = /\b(explica|explicam|afecta|afectam|afeta|afetam|influencia|influenciam|determina|determinam|causa|causam|impulsiona|impulsionam|condiciona|condicionam|reduz|reduzem|aumenta|aumentam|pressiona|pressionam)\b/.exec(t);
  if (m && antes(m.index) && depois(m.index)) return conceitos.indexOf(depois(m.index));
  m = /\b(regredir|regressao|regress\w+|explicar|prever|modelar|determinantes|factores|fatores|causas|probabilidade)\s+(d[eoa]s?\s+|a\s+|o\s+)?/.exec(t);
  if (m && depois(m.index + m[1].length)) return conceitos.indexOf(depois(m.index + m[1].length));
  return conceitos.indexOf(vs[0]);
}

// O problema de investigação: o que vem depois de «para analisar…», tal como foi escrito.
function lerPergunta(N) {
  const m = PROPOSITO.exec(N.txt);
  if (!m) return { inicio: N.txt.length, pergunta: null };
  const verbo = m.index + m[0].length - m[3].length;
  let p = trecho(N, verbo, N.txt.length).replace(/[\s.;:!?]+$/, '');
  if (p.length > 300) p = `${p.slice(0, 297).replace(/\s+\S*$/, '')}…`;
  return { inicio: m.index, pergunta: maiuscula(p) };
}

function detectarMetodo(t, n) {
  for (const [id, re] of METODOS_RX) if (re.test(t)) return id;
  if (RX_PREVER.test(t)) return n >= 2 ? 'var' : 'arima';
  return null;
}

// Lê o pedido. Devolve { tipo, ... }: «estimar» com o plano, «duvida», «saudacao», «obrigado» ou «ajuda».
export function interpretar(texto, { folha = null, pesquisar = null, problemas = [] } = {}) {
  const N = normalizar(texto);
  const t = N.txt;
  if (!t) return { tipo: 'vazio' };
  const palavras = t.split(/\s+/).length;
  if (RX_SAUDACAO.test(t) && palavras <= 6 && !RX_ACCAO.test(t)) return { tipo: 'saudacao' };
  if (RX_OBRIGADO.test(t) && palavras <= 8) return { tipo: 'obrigado' };
  if (RX_AJUDA.test(t)) return { tipo: 'ajuda' };
  if (RX_LISTA_PROBLEMAS.test(t)) return { tipo: 'problemas' };
  if (!/^(como|posso|e possivel|da para|consigo)\b/.test(t)) {
    if (RX_GUARDAR_DADOS.test(t) && !/\b(guardados|salvos|gravados)\b/.test(t)) return { tipo: 'guardar' };
    if (RX_VER_GUARDADOS.test(t) && !detectarMetodo(t, 0)) return { tipo: 'guardados' };
  }

  const contexto = { eua: /\beua\b|estados unidos|norte[- ]americana?o?s?|\bamericana?o?s?\b/.test(t), prov: /\bprovincia/.test(t) };
  const { inicio: iProp, pergunta } = lerPergunta(N);
  let limpo = t;
  FRASES_OPCAO.lastIndex = 0;
  limpo = limpo.replace(FRASES_OPCAO, (s) => ' '.repeat(s.length));
  // datas e números não são variáveis
  limpo = limpo.replace(/\b(19|20)\d{2}(\s*[tq][1-4]|-\d{1,2})?\b/g, (s) => ' '.repeat(s.length));
  let conceitos = acharConceitos(limpo, 0, iProp, contexto);
  const doProposito = acharConceitos(limpo, iProp, limpo.length, contexto).filter((x) => !conceitos.some((y) => y.id === x.id));
  const opcoes = lerOpcoes(t);
  const periodo = lerPeriodo(t);
  let metodo = detectarMetodo(t, conceitos.length + doProposito.length);
  // sem variáveis antes do propósito (ou poucas para o método), usam-se as do propósito
  const minimo = metodo ? LIMITES[metodo][0] : 1;
  const usarProposito = conceitos.filter((x) => !x.sem).length < minimo && doProposito.length;
  if (usarProposito) conceitos = [...conceitos, ...doProposito];
  conceitos = ligarAFolha(conceitos, N, folha);

  // termos que ficaram por reconhecer na lista de variáveis («com os dados de X e Y»)
  const naoEncontradas = [];
  const minimoVars = metodo ? LIMITES[metodo][0] : 1;
  const lista = conceitos.filter((x) => !x.sem || x.naFolha).length >= minimoVars ? null : /\b(?:com|usando|utilizando|a partir d[eoa]s?|entre|sobre|d[aoe]s? variaveis|d[aoe]s? series)\s+(?:os dados d[eoa]s?|as variaveis|as series|os indicadores|a variavel|a serie|os dados|dados d[eoa]s?|informacao sobre|[oa]s?\s)?(.+)$/.exec(limpo.slice(0, iProp));
  if (lista) {
    let resto = lista[1];
    const base = lista.index + lista[0].length - lista[1].length;
    for (const x of conceitos) if (x.a >= base && x.b <= base + resto.length) resto = apagar(resto, x.a - base, x.b - base);
    resto = resto.replace(/\b(de|do|da|dos|das|e|o|a|os|as|um|uma|com|para|em|no|na|nos|nas|entre|sobre|ate|desde|modelo|modelos|dados|serie|series|variavel|variaveis|mensal|mensais|trimestral|trimestrais|anual|anuais|periodo|angola|angolana|angolano|nacional|taxa|taxas|indice|indices|nivel|niveis|evolucao|efeito|efeitos|impacto|impactos|desfasamentos?|lags?|logaritmos?|proximos|meses|anos|trimestres|preco|precos|valor|valores|crescimento|variacao|variacoes|media|medias|total|economia|economica|economico|real|nominal|estimar|estima|quero|modelo|var|vec|mqo|regressao|analisar|previsao|prever|\d+)\b/g, ' ');
    for (const seg of resto.split(/[,;]|\s{2,}/).map((s) => s.trim()).filter((s) => s.length >= 3 && /[a-z]{3}/.test(s))) {
      const achado = pesquisar ? pesquisar(seg) : null;
      if (achado) conceitos.push({ id: `cat:${achado.id}:${achado.v}`, rotulo: achado.rotulo, a: limpo.indexOf(seg), b: limpo.indexOf(seg) + seg.length, cand: [{ id: achado.id, v: achado.v }], taxa: false, sem: null, pesquisado: seg });
      else naoEncontradas.push(seg);
    }
    conceitos.sort((x, y) => x.a - y.a);
  }

  const semDados = conceitos.filter((x) => x.sem && !x.naFolha);
  const vars = conceitos.filter((x) => !x.sem || x.naFolha);
  const pergunta0 = RX_PERGUNTA.test(t) && !RX_PEDIDO_EDUCADO.test(t);
  const interrog = /\?\s*$/.test(N.orig) && !RX_PEDIDO_EDUCADO.test(t) && !RX_ACCAO.test(t.split(/\s+/).slice(0, 3).join(' '));
  const accao = RX_ACCAO.test(t) || RX_PEDIDO_EDUCADO.test(t);
  const comoFazer = /^como\s+(estimo|estimar|faco|fazer|se faz|corro|correr|testo|testar|calculo|calcular|preve|prever|devo estimar)\b/.test(t);

  // método por omissão, quando o pedido não o diz
  let inferido = false;
  if (!metodo && vars.length) {
    const relacao = /\b(efeitos?|impactos?|influencias?|em funcao d|explicar|explica|determinantes|afecta|afeta|relacao entre)\b/.test(t);
    if (relacao && vars.length >= 2) { metodo = 'mqo'; inferido = true; }
    else if (vars.length === 1 && /\b(analisa|analisar|analise|descreve|descrever|resume|resumir|mostra|mostrar|explora|explorar|estatisticas?)\b/.test(t)) { metodo = 'explorar'; inferido = true; }
  }
  const temPedido = (metodo || vars.length || semDados.length) && (accao || metodo);
  const saberSe = /\bsaber se\b/.test(t) && vars.length;
  const duvidaDentro = RX_DUVIDA_DENTRO.test(t) && !saberSe;
  // Um problema de investigação pelo nome, sem as variáveis que o medem: o assistente propõe-nas.
  const problema = acharProblema(t, problemas);
  const minimoPb = metodo ? LIMITES[metodo][0] : 2;
  if (problema && vars.filter((x) => !x.sem).length < minimoPb) {
    const duvida = RX_DUVIDA_DENTRO.test(t) || (RX_PERGUNTA.test(t) && !RX_PEDIDO_EDUCADO.test(t));
    return { tipo: 'problema', problema, metodo, periodo, pergunta, executar: !duvida && RX_EXECUTAR_PROBLEMA.test(t) };
  }
  // Com as variáveis dadas e um problema conhecido, o método vem da proposta principal do problema.
  if (problema && !metodo && vars.length >= 2) {
    const prop = (problema.propostas || []).find((x) => x.metodo);
    metodo = prop ? prop.metodo : 'mqo';
  }
  let tipo;
  const abrir = RX_ABRIR.exec(t);
  if (abrir && !metodo) return { tipo: 'abrir', consulta: trecho(N, abrir.index + abrir[0].length - abrir[4].length, t.length).replace(/[.?!]+$/, ''), plano: null };
  if (RX_RESULTADO.test(t) && !vars.length && !metodo) tipo = 'resultado';
  else if (RX_RELATORIO.test(t) && !vars.length) tipo = 'relatorio';
  else if (RX_FOLHA.test(t) && vars.length && !/\b(estim|regress|testa|teste|prev)/.test(t)) tipo = 'folha';
  else if (RX_VALOR.test(t) && !metodo && vars.length && !RX_DUVIDA_DENTRO.test(t)) tipo = 'valor';
  else if (comoFazer || pergunta0 || duvidaDentro) tipo = 'duvida';
  else if (interrog && !(accao && (metodo || vars.length))) tipo = 'duvida';
  else if (temPedido || vars.length || semDados.length) tipo = 'estimar';
  else tipo = 'duvida';

  if (!vars.length && !metodo && RX_MODELO_PARA.test(t) && (accao || RX_PERGUNTA.test(t))) {
    return { tipo: 'problema-desconhecido', pergunta, tema: N.orig, notas: semDados.map((x) => x.sem) };
  }
  const plano = {
    comoFazer, metodo, inferido, metodoNome: metodo ? NOME_METODO[metodo] : null, variaveis: vars, semDados, naoEncontradas,
    y: null, opcoes, periodo, pergunta, contexto, faltas: [],
  };
  if (metodo && COM_DEPENDENTE.has(metodo)) {
    const iy = escolherDependente(N, vars, 0, N.txt.length);
    plano.y = iy === null || iy < 0 ? 0 : iy;
  }
  // A dependente do problema: a variável do pedido que é dependente numa das propostas do problema.
  if (problema && metodo && COM_DEPENDENTE.has(metodo)) {
    const ys = new Set((problema.propostas || []).flatMap((x) => (x.vars || []).filter((v) => v.papel === 'y').map((v) => v.c)).map((k) => { const q = candidato(k); return `${q.id}:${q.v}`; }));
    const iy = vars.findIndex((x) => x.cand.some((k) => ys.has(`${k.id}:${k.v}`)));
    if (iy >= 0) plano.y = iy;
  }
  if (problema) plano.problema = problema;
  if (metodo === 'binario' && opcoes.recessao) {
    let iCresc = vars.findIndex((x) => /^cresc/.test(x.id));
    if (iCresc < 0) {
      const k = CONCEITOS.find((x) => x.id === 'cresc_pib');
      vars.unshift({ id: k.id, rotulo: k.r, a: -1, b: -1, cand: k.cand, taxa: true, sem: null, implicito: true });
      iCresc = 0;
    }
    plano.y = iCresc;
  }
  if (metodo === 'ciclo' && !vars.length) {
    const k = CONCEITOS.find((x) => x.id === 'pib_real');
    vars.push({ id: k.id, rotulo: k.r, a: -1, b: -1, cand: k.cand, taxa: false, sem: null, implicito: true });
  }
  if (!metodo) plano.faltas.push('metodo');
  if (metodo) {
    const [mn, mx] = LIMITES[metodo];
    if (vars.length < mn) plano.faltas.push('variaveis');
    if (vars.length > mx && !['raiz'].includes(metodo)) plano.excesso = mx;
  } else if (!vars.length) plano.faltas.push('variaveis');
  plano.completo = !plano.faltas.length;
  return { tipo, plano };
}

// ------------------------------------------------------------------ problemas de investigação
// O problema que o texto nomeia (crowding out, pass-through, curva de Phillips…), pelas suas chaves. Uma chave que só
// junta duas variáveis («câmbio e inflação») não chega para ler um problema: «inflação e câmbio» é um par de variáveis,
// não um pedido de investigação. Essa chave só conta com uma intenção de estudo no texto (estudar, efeito, impacto…).
const RX_INTENCAO = /\b(estud\w*|analis\w*|efeitos?|impactos?|test\w*|hipotese|problema|investig\w*|teoria|relacao|explic\w*|determinantes|transmissao|repercussao|influencia)\b/;
export function acharProblema(texto, problemas = []) {
  if (!problemas.length) return null;
  const t = ` ${semAcento(texto).replace(/[^a-z0-9]+/g, ' ')} `;
  const tk = new Set(tokens(texto));
  const intencao = RX_INTENCAO.test(t);
  let melhor = null;
  for (const pb of problemas) {
    let p = 0;
    for (const k of pb.k || []) {
      const kk = ` ${semAcento(k).replace(/[^a-z0-9]+/g, ' ').trim()} `;
      const kt = tokens(k);
      const par = / e /.test(kk);
      if (par && !intencao) continue;
      const achou = t.includes(kk) || (kt.length >= 2 && kt.every((w) => temParecida(tk, w)));
      if (achou) p = Math.max(p, 6 + 2 * (Math.max(kt.length, 1) - 1));
    }
    if (p && (!melhor || p > melhor.p)) melhor = { pb, p };
  }
  return melhor && melhor.p >= 6 ? melhor.pb : null;
}

// ------------------------------------------------------------------ bases e frequências
const RANK = { mensal: 3, trimestral: 2, anual: 1 };
// Decide onde estimar: na folha activa (se tiver tudo, ou se o resto se juntar sem mudar a frequência) ou numa base do
// catálogo que cubra o máximo de variáveis, juntando as restantes. Devolve { modo, base, fontes: [{ i, id, v }] , avisos }.
export function planearBases(vars, { catalogo, folha = null, freqPedida = null }) {
  const freqDe = (id) => (catalogo.find((e) => e.id === id) || {}).frequencia || null;
  const fora = vars.map((x, i) => ({ x, i })).filter(({ x }) => !x.naFolha);
  const folhaServe = folha && (!freqPedida || !folha.frequencia || folha.frequencia === freqPedida);
  if (!fora.length && folhaServe) return { modo: 'folha', base: folha ? folha.id : null, fontes: [], avisos: [] };
  const semCand = fora.filter(({ x }) => !x.cand.length);
  if (semCand.length) return { modo: 'impossivel', faltam: semCand.map(({ x }) => x) };
  const escolherCand = (x, freqAlvo) => {
    const mesma = x.cand.find((k) => freqDe(k.id) === freqAlvo);
    if (mesma) return { ...mesma, conv: null };
    const maior = x.cand.find((k) => (RANK[freqDe(k.id)] || 0) > (RANK[freqAlvo] || 0));
    if (maior) return { ...maior, conv: 'agregar' };
    return { ...x.cand[0], conv: 'folha' };
  };
  const todas = vars.map((x, i) => ({ x, i }));
  if (todas.some(({ x }) => !x.cand.length)) {
    // há variáveis só da folha (ficheiros do utilizador): fica-se na folha e junta-se o resto
    const f = folha && folha.frequencia;
    return { modo: 'folha', base: folha ? folha.id : null, fontes: fora.map(({ x, i }) => ({ i, ...escolherCand(x, f) })), avisos: [] };
  }
  const bases = new Map();
  todas.forEach(({ x, i }) => x.cand.forEach((k, ordem) => {
    const b = bases.get(k.id) || { id: k.id, cobre: new Map(), ordem: 0, freq: freqDe(k.id) };
    if (!b.cobre.has(i)) { b.cobre.set(i, k.v); b.ordem += ordem; }
    bases.set(k.id, b);
  }));
  // Frequência comum: a mais alta que todas as variáveis têm (uma série só anual puxa tudo para anual). Entre bases que
  // cobrem o mesmo número de variáveis, ganha a que já tem essa frequência: junta-se o resto sem converter a folha toda.
  const rankMax = (x) => Math.max(...x.cand.map((k) => RANK[freqDe(k.id)] || 0));
  const comum = Math.min(...todas.map(({ x }) => rankMax(x)));
  const lista = [...bases.values()].sort((a, b) => (b.cobre.size - a.cobre.size)
    || ((b.freq === freqPedida) - (a.freq === freqPedida))
    || (((RANK[b.freq] || 0) === comum) - ((RANK[a.freq] || 0) === comum))
    || ((RANK[b.freq] || 0) - (RANK[a.freq] || 0))
    || (a.ordem - b.ordem));
  // uma base com todas as variáveis ganha à folha com junções; sem ela, a folha activa, se o resto tiver a mesma frequência
  const naFolha = vars.filter((x) => x.naFolha).length;
  if (lista[0].cobre.size < vars.length && folhaServe && naFolha && folha.frequencia
    && fora.every(({ x }) => x.cand.some((k) => freqDe(k.id) === folha.frequencia))) {
    return { modo: 'folha', base: folha.id, fontes: fora.map(({ x, i }) => ({ i, ...escolherCand(x, folha.frequencia) })), avisos: [] };
  }
  const base = lista[0];
  const avisos = [];
  const fontes = [];
  for (const { x, i } of todas) {
    if (base.cobre.has(i)) { fontes.push({ i, id: base.id, v: base.cobre.get(i), conv: null, naBase: true }); continue; }
    const k = escolherCand(x, base.freq);
    if (k.conv === 'folha') avisos.push(`«${x.rotulo}» só existe com frequência ${freqDe(k.id)}: a folha passa a ${freqDe(k.id)}.`);
    fontes.push({ i, ...k });
  }
  return { modo: 'base', base: base.id, freq: base.freq, fontes, avisos };
}

// ------------------------------------------------------------------ período na folha
// Converte o período pedido nos rótulos da folha (o primeiro rótulo desde o início pedido e o último até ao fim pedido).
const chaveRotulo = (r) => {
  const m = String(r).match(/^(\d{4})(?:\s*[TtQq](\d)|-(\d{1,2}))?$/);
  return m ? Number(m[1]) * 100 + Number(m[2] || m[3] || 0) : null;
};
export function amostraNosRotulos(periodo, rotulos) {
  if (!periodo || !rotulos || !rotulos.length) return null;
  const chaves = rotulos.map(chaveRotulo);
  if (chaves.some((k) => k === null)) return null;
  let ini = null, fim = null;
  if (periodo.ultimos) {
    const ultimo = Math.floor(chaves[chaves.length - 1] / 100);
    ini = { ano: ultimo - periodo.ultimos + 1, sub: null };
  } else { ini = periodo.ini; fim = periodo.fim; }
  let i0 = 0, i1 = rotulos.length - 1;
  if (ini) { const alvo = ini.ano * 100 + (ini.sub || 0); i0 = chaves.findIndex((k) => k >= alvo); }
  if (fim) { const alvo = fim.ano * 100 + (fim.sub || 99); i1 = chaves.map((k, i) => [k, i]).filter(([k]) => k <= alvo).map(([, i]) => i).pop() ?? -1; }
  if (i0 < 0 || i1 < 0 || i0 >= i1) return { erro: true };
  const pedidoIni = ini ? ini.ano * 100 + (ini.sub || 0) : null;
  const pedidoFim = fim ? fim.ano * 100 + (fim.sub || 99) : null;
  return {
    inicio: ini ? rotulos[i0] : null, fim: fim ? rotulos[i1] : null,
    cortadoIni: pedidoIni !== null && chaves[i0] > pedidoIni + (ini.sub ? 0 : 12) && i0 === 0,
    cortadoFim: pedidoFim !== null && i1 === rotulos.length - 1 && Math.floor(chaves[i1] / 100) < (fim ? fim.ano : 0),
  };
}

// ------------------------------------------------------------------ dúvidas
const PARAGEM = new Set(('o a os as um uma uns umas de do da dos das e em no na nos nas ao aos à às por para com sem que se é e ser são sao '
  + 'ter tem qual quais como quando onde porque porquê porque por que quem me te lhe nos vos eu tu ele ela isto isso aquilo este esta esse essa '
  + 'mais menos muito muita pouco sobre entre ou mas já ja não nao sim há ha faz fazer serve significa quer dizer explica explique explicar '
  + 'define defina beta modelo modelos dados usar uso posso pode devo deve preciso queria quero gostaria saber sabes segundo segunda '
  + 'o que favor obrigado obrigada dúvida duvida pergunta').split(' ').map(semAcento));

const tokens = (t) => semAcento(t).replace(/²/g, '2').split(/[^a-z0-9]+/).filter((w) => w.length > 1 && !PARAGEM.has(w));
// Duas palavras com a mesma raiz: «acrescento» e «acrescentar», «variável» e «variáveis».
function parecido(a, b) {
  if (a === b) return true;
  if (Math.min(a.length, b.length) <= 5) return a === `${b}s` || b === `${a}s` || a === `${b}es` || b === `${a}es`;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i += 1;
  return i >= 5 && i >= Math.min(a.length, b.length) - 3;
}
const temParecida = (conj, w) => { for (const x of conj) if (parecido(x, w)) return true; return false; };

// Responde a uma dúvida: primeiro a base de conhecimento (glossário e ajuda do Beta), depois a colecção de desafios.
export function responderDuvida(texto, { glossario = [], banco = [] } = {}) {
  const limpo = semAcento(texto).replace(/²/g, '2').replace(/\b(qual (e )?a )?diferencas? (entre|de)\b|\bdiferenca\b(?= (o|a|os|as) )/g, ' compar ');
  const t = ` ${limpo.replace(/[^a-z0-9]+/g, ' ')} `;
  const tk = new Set(tokens(limpo));
  const pontuar = (e) => {
    let p = 0;
    for (const k of e.k) {
      const kk = ` ${semAcento(k).replace(/²/g, '2').replace(/[^a-z0-9]+/g, ' ').trim()} `;
      const kt = tokens(k);
      const achou = kt.length ? kt.every((w) => temParecida(tk, w)) : kk.trim() && t.includes(kk);
      if (achou) p = Math.max(p, 6 + 2 * (Math.max(kt.length, 1) - 1));
    }
    const tit = tokens(e.t);
    for (const w of tit) if (temParecida(tk, w)) p += 1.5;
    let extra = 0;
    const corpo = new Set(tokens(e.x));
    for (const w of tk) if (temParecida(corpo, w)) extra += 0.5;
    return p + Math.min(extra, 2);
  };
  const ordem = glossario.map((e) => ({ e, p: pontuar(e) })).filter((x) => x.p > 0).sort((a, b) => b.p - a.p);
  let melhor = null;
  for (const q of banco) {
    const alvo = new Set(tokens(`${q.p} ${q.o[0]} ${q.e} ${q.c || ''}`));
    let comuns = 0, peso = 0;
    for (const w of tk) if (temParecida(alvo, w)) { comuns += 1; peso += w.length >= 7 ? 1.5 : 1; }
    if (!melhor || peso > melhor.peso) melhor = { q, comuns, peso };
  }
  if (melhor && melhor.comuns >= 4 && melhor.comuns / Math.max(tk.size, 1) >= 0.7) {
    return { tipo: 'banco', pergunta: melhor.q, sugestoes: ordem.slice(0, 3).map((x) => x.e) };
  }
  if (ordem.length && ordem[0].p >= 6) {
    const e = ordem[0].e;
    // «diferença entre A e B»: junta a segunda entrada quando também é citada pelo nome
    const segunda = /compar|versus|\bvs\b|\bou\b/.test(t) && ordem[1] && ordem[1].p >= 6 && ordem[1].e.id !== e.id ? ordem[1].e : null;
    const rel = [...new Set([...(e.r || []), ...(segunda ? segunda.r || [] : [])])].filter((id) => id !== e.id && (!segunda || id !== segunda.id))
      .map((id) => glossario.find((x) => x.id === id)).filter(Boolean).slice(0, 3);
    return { tipo: 'glossario', entradas: segunda ? [e, segunda] : [e], relacionadas: rel };
  }
  // colecção de desafios: a pergunta com mais palavras em comum (pelo menos duas, ou uma rara e longa)
  if (melhor && (melhor.comuns >= 2 || (melhor.comuns === 1 && tk.size <= 2 && melhor.peso >= 1.5))) {
    return { tipo: 'banco', pergunta: melhor.q, sugestoes: ordem.slice(0, 3).map((x) => x.e) };
  }
  return { tipo: 'nada', sugestoes: ordem.slice(0, 3).map((x) => x.e) };
}

export const ENTRADA_METODO = {
  explorar: 'media', inferencia: 'p-valor', mqo: 'mqo', raiz: 'raiz-unitaria', arima: 'arima', medias_moveis: 'medias-moveis',
  alisamento: 'alisamento', comparar: 'erros-previsao', var: 'var', vec: 'vec', arch: 'arch-garch', binario: 'logit-probit',
  painel: 'painel', ardl: 'ardl', quebras: 'quebras', ciclo: 'filtro-hp', acp: 'acp', agrupamentos: 'agrupamentos',
};

// Sugestões de pedidos a partir do catálogo (para o ecrã inicial do assistente).
export const EXEMPLOS = {
  estimar: [
    'Quero um modelo que estude o efeito crowding out',
    'Quero estimar um VAR com a inflação, o câmbio e o M2 para analisar a transmissão cambial aos preços',
    'Estima uma regressão do crescimento do PIB não petrolífero sobre o preço do Brent, de 2010 a 2025',
    'Testa a estacionaridade da inflação homóloga e da taxa de câmbio',
    'Prevê a inflação para os próximos 12 meses',
  ],
  duvidas: ['Que problemas posso estudar?', 'O que é a cointegração?', 'Qual a diferença entre o AIC e o BIC?', 'Como guardo os meus dados?'],
};
