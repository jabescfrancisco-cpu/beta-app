// Livros Excel (.xlsx) com gráficos nativos e editáveis, escritos directamente em OOXML (sem bibliotecas externas).
// Cada gráfico do Beta passa a uma folha com os dados e um gráfico do Excel ligado a esses dados: mudar um valor,
// uma cor, um título ou um eixo faz-se no próprio Excel.

const enc = new TextEncoder();
const MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const CORES = ['007A7A', 'E07B12', '3E5C8A', '9DBDBA', '6B4E9B', 'B23A48', '5A8F29', '8C6D1F'];
const EMU_CM = 360000;

// ------------------------------------------------------------------- ZIP (armazenado, sem compressão)
const TAB_CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(b) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < b.length; i++) c = TAB_CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

function zipArmazenado(ficheiros) {
  const partes = [], central = [];
  let pos = 0;
  for (const f of ficheiros) {
    const nome = enc.encode(f.nome);
    const dados = typeof f.dados === 'string' ? enc.encode(f.dados) : f.dados;
    const crc = crc32(dados);
    const loc = new DataView(new ArrayBuffer(30));
    loc.setUint32(0, 0x04034b50, true); loc.setUint16(4, 20, true); loc.setUint16(6, 0x0800, true); loc.setUint16(8, 0, true);
    loc.setUint16(10, 0, true); loc.setUint16(12, 0x21, true); loc.setUint32(14, crc, true);
    loc.setUint32(18, dados.length, true); loc.setUint32(22, dados.length, true); loc.setUint16(26, nome.length, true); loc.setUint16(28, 0, true);
    partes.push(new Uint8Array(loc.buffer), nome, dados);
    const cen = new DataView(new ArrayBuffer(46));
    cen.setUint32(0, 0x02014b50, true); cen.setUint16(4, 20, true); cen.setUint16(6, 20, true); cen.setUint16(8, 0x0800, true);
    cen.setUint16(10, 0, true); cen.setUint16(12, 0, true); cen.setUint16(14, 0x21, true); cen.setUint32(16, crc, true);
    cen.setUint32(20, dados.length, true); cen.setUint32(24, dados.length, true); cen.setUint16(28, nome.length, true);
    cen.setUint32(42, pos, true);
    central.push(new Uint8Array(cen.buffer), nome);
    pos += 30 + nome.length + dados.length;
  }
  const tam = central.reduce((s, p) => s + p.length, 0);
  const fim = new DataView(new ArrayBuffer(22));
  fim.setUint32(0, 0x06054b50, true); fim.setUint16(8, ficheiros.length, true); fim.setUint16(10, ficheiros.length, true);
  fim.setUint32(12, tam, true); fim.setUint32(16, pos, true);
  return new Blob([...partes, ...central, new Uint8Array(fim.buffer)], { type: MIME });
}

// Arquivo .zip genérico (por exemplo, os quadros em LaTeX na vista de artefacto, que não aceita ficheiros .tex).
export function zipFicheiros(ficheiros) {
  return new Blob([zipArmazenado(ficheiros)], { type: 'application/zip' });
}

// ------------------------------------------------------------------- utilitários
const xml = (s) => String(s ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function coluna(i) { // 0 → A
  let s = '';
  for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
}
const ref = (c, r) => `${coluna(c)}${r + 1}`;
const absRef = (folha, c0, r0, c1 = c0, r1 = r0) => `'${folha.replace(/'/g, "''")}'!$${coluna(c0)}$${r0 + 1}${c1 === c0 && r1 === r0 ? '' : `:$${coluna(c1)}$${r1 + 1}`}`;
const numero = (v) => typeof v === 'number' && Number.isFinite(v);

function nomeFolha(nome, usados) {
  let base = String(nome || 'Folha').replace(/[[\]:*?/\\]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 31) || 'Folha';
  let n = base, k = 2;
  while (usados.has(n.toLowerCase())) { const suf = ` (${k++})`; n = base.slice(0, 31 - suf.length) + suf; }
  usados.add(n.toLowerCase());
  return n;
}

// ------------------------------------------------------------------- folhas
// Estilos: 0 normal; 1 negrito (cabeçalho); 2 título; 3 nota (itálico, cinzento); 4 número com casas; 5 cabeçalho com fundo
const ESTILOS = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.000"/></numFmts>
<fonts count="4"><font><sz val="11"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><name val="Calibri"/><family val="2"/></font>
<font><b/><sz val="14"/><color rgb="FF007A7A"/><name val="Calibri"/><family val="2"/></font><font><i/><sz val="10"/><color rgb="FF595959"/><name val="Calibri"/><family val="2"/></font></fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFE6F2F2"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left/><right/><top/><bottom style="thin"><color rgb="FF007A7A"/></bottom><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="6"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/></cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;

function celula(c, r, v, estilo = 0) {
  if (v === null || v === undefined || v === '') return '';
  const s = estilo ? ` s="${estilo}"` : '';
  if (numero(v)) return `<c r="${ref(c, r)}"${s}><v>${v}</v></c>`;
  return `<c r="${ref(c, r)}" t="inlineStr"${s}><is><t xml:space="preserve">${xml(v)}</t></is></c>`;
}

// linhas: [[valores]]; estilos: matriz paralela (ou função (r, c) → estilo)
function folhaXml({ linhas, estilos, larguras, escalaCor, temDesenho }) {
  const rows = linhas.map((l, r) => {
    const cs = (l || []).map((v, c) => celula(c, r, v, typeof estilos === 'function' ? estilos(r, c, v) : 0)).join('');
    return cs ? `<row r="${r + 1}">${cs}</row>` : '';
  }).join('');
  const cols = (larguras || []).length
    ? `<cols>${larguras.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>` : '';
  const cf = (escalaCor || []).map((e, i) => `<conditionalFormatting sqref="${ref(e.c0, e.r0)}:${ref(e.c1, e.r1)}"><cfRule type="colorScale" priority="${i + 1}"><colorScale>`
    + '<cfvo type="num" val="-1"/><cfvo type="num" val="0"/><cfvo type="num" val="1"/>'
    + '<color rgb="FFE07B12"/><color rgb="FFFFFFFF"/><color rgb="FF007A7A"/></colorScale></cfRule></conditionalFormatting>').join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<sheetViews><sheetView workbookViewId="0" showGridLines="0"/></sheetViews><sheetFormatPr defaultRowHeight="15"/>${cols}<sheetData>${rows}</sheetData>${cf}
<pageMargins left="0.7" right="0.7" top="0.75" bottom="0.75" header="0.3" footer="0.3"/>${temDesenho ? '<drawing r:id="rId1"/>' : ''}</worksheet>`;
}

// ------------------------------------------------------------------- gráficos
const titulo = (t) => (t ? `<c:title><c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="1200" b="1"/></a:pPr><a:r><a:rPr lang="pt-PT" sz="1200" b="1"/><a:t>${xml(t)}</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title><c:autoTitleDeleted val="0"/>` : '<c:autoTitleDeleted val="1"/>');
const tituloEixo = (t) => (t ? `<c:title><c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="900" b="0"/></a:pPr><a:r><a:rPr lang="pt-PT" sz="900" b="0"/><a:t>${xml(t)}</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title>` : '');
const linhaSp = (cor, tracejado, largura = 28575) => `<c:spPr><a:ln w="${largura}" cap="rnd"><a:solidFill><a:srgbClr val="${cor}"/></a:solidFill>${tracejado ? '<a:prstDash val="dash"/>' : ''}<a:round/></a:ln></c:spPr>`;
const grelha = '<c:majorGridlines><c:spPr><a:ln w="6350"><a:solidFill><a:srgbClr val="D9D9D9"/></a:solidFill></a:ln></c:spPr></c:majorGridlines>';
const eixoSp = '<c:spPr><a:ln w="6350"><a:solidFill><a:srgbClr val="8C8C8C"/></a:solidFill></a:ln></c:spPr>';

function eixoCat(id, cruz, pos = 'b', inverso = false, tituloE = '') {
  return `<c:catAx><c:axId val="${id}"/><c:scaling><c:orientation val="${inverso ? 'maxMin' : 'minMax'}"/></c:scaling><c:delete val="0"/><c:axPos val="${pos}"/>${tituloEixo(tituloE)}`
    + `<c:numFmt formatCode="General" sourceLinked="1"/><c:majorTickMark val="out"/><c:minorTickMark val="none"/><c:tickLblPos val="low"/>${eixoSp}`
    + `<c:crossAx val="${cruz}"/><c:crosses val="autoZero"/><c:auto val="1"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/><c:noMultiLvlLbl val="0"/></c:catAx>`;
}
function eixoVal(id, cruz, pos = 'l', { tituloE = '', cruza = 'autoZero', entre = 'between', comGrelha = true } = {}) {
  return `<c:valAx><c:axId val="${id}"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="${pos}"/>${comGrelha ? grelha : ''}${tituloEixo(tituloE)}`
    + `<c:numFmt formatCode="General" sourceLinked="1"/><c:majorTickMark val="out"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/>${eixoSp}`
    + `<c:crossAx val="${cruz}"/><c:crosses val="${cruza}"/><c:crossBetween val="${entre}"/></c:valAx>`;
}

function envolver(tituloG, corpo, legenda = true) {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<c:chartSpace xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<c:roundedCorners val="0"/><c:chart>${titulo(tituloG)}<c:plotArea><c:layout/>${corpo}</c:plotArea>
${legenda ? '<c:legend><c:legendPos val="b"/><c:overlay val="0"/></c:legend>' : ''}<c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart>
<c:spPr><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill><a:ln><a:noFill/></a:ln></c:spPr>
<c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="1000"><a:solidFill><a:srgbClr val="404040"/></a:solidFill><a:latin typeface="Calibri"/></a:defRPr></a:pPr><a:endParaRPr lang="pt-PT"/></a:p></c:txPr>
</c:chartSpace>`;
}

// g: { tipo, titulo, folha, cat: [c, r0, r1], series: [{ nomeRef: [c, r], val: [c, r0, r1], cor, tracejado, fina }], eixoX, eixoY }
function graficoXml(g) {
  const f = g.folha;
  const cat = g.cat ? `<c:cat><c:strRef><c:f>${absRef(f, g.cat[0], g.cat[1], g.cat[0], g.cat[2])}</c:f></c:strRef></c:cat>` : '';
  const tx = (s) => (s.nomeRef ? `<c:tx><c:strRef><c:f>${absRef(f, s.nomeRef[0], s.nomeRef[1])}</c:f></c:strRef></c:tx>` : '');
  const val = (s) => `<c:val><c:numRef><c:f>${absRef(f, s.val[0], s.val[1], s.val[0], s.val[2])}</c:f></c:numRef></c:val>`;
  if (g.tipo === 'linhas') {
    const ser = g.series.map((s, i) => `<c:ser><c:idx val="${i}"/><c:order val="${i}"/>${tx(s)}${linhaSp(s.cor || CORES[i % CORES.length], s.tracejado, s.fina ? 15875 : 28575)}`
      + `<c:marker><c:symbol val="none"/></c:marker>${cat}${val(s)}<c:smooth val="0"/></c:ser>`).join('');
    return envolver(g.titulo, `<c:lineChart><c:grouping val="standard"/><c:varyColors val="0"/>${ser}<c:marker val="1"/><c:axId val="5001"/><c:axId val="5002"/></c:lineChart>`
      + eixoCat(5001, 5002, 'b', false, g.eixoX) + eixoVal(5002, 5001, 'l', { tituloE: g.eixoY }), g.series.length > 1);
  }
  if (g.tipo === 'colunas' || g.tipo === 'barras_h') {
    const horiz = g.tipo === 'barras_h';
    const ser = g.series.map((s, i) => `<c:ser><c:idx val="${i}"/><c:order val="${i}"/>${tx(s)}<c:spPr><a:solidFill><a:srgbClr val="${s.cor || CORES[i % CORES.length]}"/></a:solidFill></c:spPr>`
      + `<c:invertIfNegative val="0"/>${cat}${val(s)}</c:ser>`).join('');
    return envolver(g.titulo, `<c:barChart><c:barDir val="${horiz ? 'bar' : 'col'}"/><c:grouping val="clustered"/><c:varyColors val="0"/>${ser}`
      + `<c:gapWidth val="${g.gap ?? 60}"/><c:axId val="5001"/><c:axId val="5002"/></c:barChart>`
      + eixoCat(5001, 5002, horiz ? 'l' : 'b', horiz, g.eixoX) + eixoVal(5002, 5001, horiz ? 'b' : 'l', { tituloE: g.eixoY, cruza: horiz ? 'max' : 'autoZero' }), g.series.length > 1);
  }
  if (g.tipo === 'dispersao') {
    // uma série por grupo (k-médias) ou uma só série; a recta de tendência só na série única
    const ser = g.series.map((s, i) => `<c:ser><c:idx val="${i}"/><c:order val="${i}"/>${tx(s)}<c:spPr><a:ln w="19050"><a:noFill/></a:ln></c:spPr>`
      + `<c:marker><c:symbol val="circle"/><c:size val="6"/><c:spPr><a:solidFill><a:srgbClr val="${s.cor || CORES[i % CORES.length]}"><a:alpha val="70000"/></a:srgbClr></a:solidFill><a:ln><a:noFill/></a:ln></c:spPr></c:marker>`
      + (g.tendencia && g.series.length === 1 ? `<c:trendline><c:spPr><a:ln w="19050"><a:solidFill><a:srgbClr val="${CORES[1]}"/></a:solidFill></a:ln></c:spPr><c:trendlineType val="linear"/><c:dispRSqr val="1"/><c:dispEq val="1"/></c:trendline>` : '')
      + `<c:xVal><c:numRef><c:f>${absRef(f, s.x[0], s.x[1], s.x[0], s.x[2])}</c:f></c:numRef></c:xVal>`
      + `<c:yVal><c:numRef><c:f>${absRef(f, s.val[0], s.val[1], s.val[0], s.val[2])}</c:f></c:numRef></c:yVal><c:smooth val="0"/></c:ser>`).join('');
    return envolver(g.titulo, `<c:scatterChart><c:scatterStyle val="lineMarker"/><c:varyColors val="0"/>${ser}<c:axId val="5001"/><c:axId val="5002"/></c:scatterChart>`
      + eixoVal(5001, 5002, 'b', { tituloE: g.eixoX, entre: 'midCat', comGrelha: false }) + eixoVal(5002, 5001, 'l', { tituloE: g.eixoY, entre: 'midCat' }), g.series.length > 1);
  }
  return null;
}

function desenhoXml(graficos) {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
${graficos.map((g, i) => `<xdr:oneCellAnchor><xdr:from><xdr:col>${g.ancora[0]}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${g.ancora[1]}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from>`
    + `<xdr:ext cx="${Math.round((g.largura || 17) * EMU_CM)}" cy="${Math.round((g.altura || 9.5) * EMU_CM)}"/><xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="${i + 2}" name="Gráfico ${i + 1}"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr>`
    + '<xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/chart">'
    + `<c:chart xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" r:id="rId${i + 1}"/>`
    + '</a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:oneCellAnchor>').join('')}
</xdr:wsDr>`;
}

// ------------------------------------------------------------------- livro
// folhas: [{ nome, linhas, estilos, larguras, escalaCor, graficos: [{ ...g, ancora: [col, linha], largura, altura }] }]
export function livroExcel(folhas, { titulo: tituloLivro = 'Beta', autor = 'Beta, Data Kapital' } = {}) {
  const usados = new Set();
  const fs = folhas.map((f) => ({ ...f, nome: nomeFolha(f.nome, usados) }));
  const ficheiros = [];
  const tipos = ['<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>', '<Default Extension="xml" ContentType="application/xml"/>',
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>',
    '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>',
    '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>',
    '<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>'];
  let nGraf = 0, nDes = 0;
  fs.forEach((f, i) => {
    const gs = (f.graficos || []).map((g) => ({ ...g, folha: f.nome })).map((g) => ({ g, x: graficoXml(g) })).filter((o) => o.x);
    ficheiros.push({ nome: `xl/worksheets/sheet${i + 1}.xml`, dados: folhaXml({ ...f, temDesenho: gs.length > 0 }) });
    tipos.push(`<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`);
    if (!gs.length) return;
    nDes += 1;
    ficheiros.push({ nome: `xl/worksheets/_rels/sheet${i + 1}.xml.rels`, dados: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing${nDes}.xml"/></Relationships>` });
    ficheiros.push({ nome: `xl/drawings/drawing${nDes}.xml`, dados: desenhoXml(gs.map((o) => o.g)) });
    tipos.push(`<Override PartName="/xl/drawings/drawing${nDes}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>`);
    const rels = gs.map((o, k) => {
      nGraf += 1;
      ficheiros.push({ nome: `xl/charts/chart${nGraf}.xml`, dados: o.x });
      tipos.push(`<Override PartName="/xl/charts/chart${nGraf}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/>`);
      return `<Relationship Id="rId${k + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/chart" Target="../charts/chart${nGraf}.xml"/>`;
    }).join('');
    ficheiros.push({ nome: `xl/drawings/_rels/drawing${nDes}.xml.rels`, dados: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${rels}</Relationships>` });
  });
  const agora = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  ficheiros.unshift(
    { nome: '[Content_Types].xml', dados: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">${tipos.join('')}</Types>` },
    { nome: '_rels/.rels', dados: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>` },
    { nome: 'docProps/core.xml', dados: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
<dc:title>${xml(tituloLivro)}</dc:title><dc:creator>${xml(autor)}</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${agora}</dcterms:created></cp:coreProperties>` },
    { nome: 'docProps/app.xml', dados: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>Beta (Data Kapital)</Application></Properties>` },
    { nome: 'xl/workbook.xml', dados: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<bookViews><workbookView activeTab="0"/></bookViews><sheets>${fs.map((f, i) => `<sheet name="${xml(f.nome)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>` },
    { nome: 'xl/_rels/workbook.xml.rels', dados: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${fs.map((f, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}
<Relationship Id="rId${fs.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>` },
    { nome: 'xl/styles.xml', dados: ESTILOS },
  );
  return zipArmazenado(ficheiros);
}

// ------------------------------------------------------------------- do Beta para o Excel
const NOTA_EDITAR = 'Os gráficos desta folha são gráficos nativos do Excel, ligados aos dados ao lado: pode mudar cores, títulos, eixos e valores.';

function cabecalhoFolha(tituloF, fonte) {
  return [[tituloF], [fonte ? `Fonte: ${fonte}. Cálculos Data Kapital.` : 'Cálculos Data Kapital.'], [NOTA_EDITAR]];
}
const estiloBase = (cab) => (r, c, v) => (r === 0 && c === 0 ? 2 : r === 1 || r === 2 ? 3 : r === cab ? 5
  : r > cab && typeof v === 'number' && !Number.isInteger(v) ? 4 : 0);
const larg = (linhas) => {
  const n = Math.max(...linhas.map((l) => (l || []).length));
  return Array.from({ length: n }, (_, c) => Math.min(42, Math.max(9, ...linhas.slice(3).map((l) => String((l || [])[c] ?? '').length + 2))));
};

// Converte um gráfico do Beta numa folha com dados e gráfico nativo. Devolve null para tipos sem equivalente.
export function folhaDoGrafico(spec, nome) {
  const t = spec.titulo || nome;
  const C = 3; // linha do cabeçalho da tabela (0-based)
  const base = cabecalhoFolha(t, spec.fonte);
  const ancora = (ncol) => [ncol + 1, C];
  if (spec.tipo === 'linhas') {
    const series = (spec.series || []).filter((s) => (s.valores || []).some(numero));
    const linhas = [...base, ['Período', ...series.map((s) => s.nome)], ...spec.x.map((x, i) => [String(x), ...series.map((s) => (numero(s.valores[i]) ? s.valores[i] : null))])];
    const r1 = C + spec.x.length;
    const mk = (ss, k = 0) => ({ tipo: 'linhas', titulo: ss.length === 1 && spec.separar ? ss[0].s.nome : t, cat: [0, C + 1, r1],
      series: ss.map(({ s, j }) => ({ nomeRef: [j + 1, C], val: [j + 1, C + 1, r1], cor: CORES[(spec.separar ? 0 : j) % CORES.length], tracejado: !!s.tracejado })),
      ancora: [series.length + 2, C + k * 21] });
    const graficos = spec.separar ? series.map((s, j) => mk([{ s, j }], j)) : [mk(series.map((s, j) => ({ s, j })))];
    return { nome, linhas, estilos: estiloBase(C), larguras: larg(linhas), graficos };
  }
  if (spec.tipo === 'leque') {
    const nh = spec.historico.length, nf = spec.previsao.length;
    const linhas = [...base, ['Período', 'Histórico', 'Previsão', 'Limite inferior (95%)', 'Limite superior (95%)']];
    spec.x.forEach((x, i) => linhas.push([String(x), spec.historico[i], i === nh - 1 ? spec.historico[i] : null, null, null]));
    spec.x_prev.forEach((x, i) => linhas.push([String(x), null, spec.previsao[i], spec.inf[i], spec.sup[i]]));
    const r1 = C + nh + nf;
    return { nome, linhas, estilos: estiloBase(C), larguras: larg(linhas), graficos: [{ tipo: 'linhas', titulo: t, cat: [0, C + 1, r1], ancora: ancora(5),
      series: [{ nomeRef: [1, C], val: [1, C + 1, r1], cor: CORES[0] }, { nomeRef: [2, C], val: [2, C + 1, r1], cor: CORES[0], tracejado: true },
        { nomeRef: [3, C], val: [3, C + 1, r1], cor: CORES[1], tracejado: true, fina: true }, { nomeRef: [4, C], val: [4, C + 1, r1], cor: CORES[1], tracejado: true, fina: true }] }] };
  }
  if (spec.tipo === 'barras') {
    const linhas = [...base, ['Categoria', 'Valor'], ...spec.x.map((x, i) => [String(x), numero(spec.valores[i]) ? spec.valores[i] : null])];
    const r1 = C + spec.x.length;
    return { nome, linhas, estilos: estiloBase(C), larguras: larg(linhas), graficos: [{ tipo: 'colunas', titulo: t, cat: [0, C + 1, r1], ancora: ancora(2),
      series: [{ nomeRef: [1, C], val: [1, C + 1, r1], cor: CORES[0] }] }] };
  }
  if (spec.tipo === 'ranking') {
    const pares = (spec.categorias || []).map((c, i) => [String(c), spec.valores[i]]).filter(([, v]) => numero(v));
    const linhas = [...base, ['Categoria', 'Valor'], ...pares];
    const r1 = C + pares.length;
    return { nome, linhas, estilos: estiloBase(C), larguras: larg(linhas), graficos: [{ tipo: 'barras_h', titulo: t, cat: [0, C + 1, r1], ancora: ancora(2),
      altura: Math.max(7, Math.min(22, 2 + pares.length * 0.55)), series: [{ nomeRef: [1, C], val: [1, C + 1, r1], cor: CORES[0] }] }] };
  }
  if (spec.tipo === 'histograma') {
    const linhas = [...base, ['Classe', 'Observações'], ...spec.classes.map((k) => [`${fmtCurto(k.de)} a ${fmtCurto(k.ate)}`, k.n])];
    const r1 = C + spec.classes.length;
    return { nome, linhas, estilos: estiloBase(C), larguras: larg(linhas), graficos: [{ tipo: 'colunas', titulo: t, cat: [0, C + 1, r1], gap: 5, ancora: ancora(2),
      series: [{ nomeRef: [1, C], val: [1, C + 1, r1], cor: CORES[0] }] }] };
  }
  if (spec.tipo === 'dispersao' && Array.isArray(spec.grupos) && Array.isArray(spec.nomes_grupos)) {
    const pts = (spec.pontos || []).map((p, i) => [spec.rotulos ? String(spec.rotulos[i]) : String(i + 1), spec.nomes_grupos[spec.grupos[i]], p[0], p[1], spec.grupos[i]])
      .filter((l) => numero(l[2]) && numero(l[3])).sort((a, b) => a[4] - b[4]);
    const linhas = [...base, ['Observação', 'Grupo', spec.x_nome || 'X', spec.y_nome || 'Y'], ...pts.map((l) => l.slice(0, 4))];
    const series = [];
    let ini = 0;
    for (let i = 1; i <= pts.length; i++) {
      if (i === pts.length || pts[i][4] !== pts[ini][4]) {
        series.push({ nomeRef: [1, C + 1 + ini], x: [2, C + 1 + ini, C + i], val: [3, C + 1 + ini, C + i], cor: CORES[pts[ini][4] % CORES.length] });
        ini = i;
      }
    }
    return { nome, linhas, estilos: estiloBase(C), larguras: larg(linhas), graficos: [{ tipo: 'dispersao', titulo: t, ancora: ancora(4),
      eixoX: spec.x_nome, eixoY: spec.y_nome, series }] };
  }
  if (spec.tipo === 'dispersao') {
    const pts = (spec.pontos || []).map((p, i) => [spec.rotulos ? String(spec.rotulos[i]) : String(i + 1), p[0], p[1]]).filter((l) => numero(l[1]) && numero(l[2]));
    const linhas = [...base, ['Observação', spec.x_nome || 'X', spec.y_nome || 'Y'], ...pts];
    const r1 = C + pts.length;
    return { nome, linhas, estilos: estiloBase(C), larguras: larg(linhas), graficos: [{ tipo: 'dispersao', titulo: t, tendencia: !!spec.reta, ancora: ancora(3),
      eixoX: spec.x_nome, eixoY: spec.y_nome, series: [{ nomeRef: [2, C], x: [1, C + 1, r1], val: [2, C + 1, r1] }] }] };
  }
  if (spec.tipo === 'irf') {
    const vs = spec.variaveis || [];
    const h = Math.max(...spec.respostas.map((r) => r.valores.length));
    const pares = spec.respostas;
    const linhas = [...base, ['Horizonte', ...pares.map((r) => `${r.resposta} ← choque em ${r.choque}`)],
      ...Array.from({ length: h }, (_, i) => [String(i), ...pares.map((r) => r.valores[i])])];
    const r1 = C + h;
    const graficos = vs.map((resp, k) => ({ tipo: 'linhas', titulo: `Resposta de ${resp}`, cat: [0, C + 1, r1], ancora: [pares.length + 2, C + k * 21],
      series: pares.map((r, j) => ({ r, j })).filter(({ r }) => r.resposta === resp).map(({ j }, m) => ({ nomeRef: [j + 1, C], val: [j + 1, C + 1, r1], cor: CORES[m % CORES.length] })) }));
    return { nome, linhas, estilos: estiloBase(C), larguras: larg(linhas).map((w, i) => (i ? Math.min(w, 24) : w)), graficos };
  }
  if (spec.tipo === 'matriz') {
    const vs = spec.nomes || spec.variaveis || [];
    const linhas = [...base, ['', ...vs], ...vs.map((v, i) => [v, ...spec.r[i].map((x) => (numero(x) ? x : null))])];
    return { nome, linhas, estilos: (r, c) => (r === 0 && c === 0 ? 2 : r === 1 || r === 2 ? 3 : r === C || (c === 0 && r > C) ? 5 : r > C ? 4 : 0),
      larguras: [Math.min(40, Math.max(12, ...vs.map((v) => String(v).length + 2))), ...vs.map(() => 12)],
      escalaCor: [{ c0: 1, r0: C + 1, c1: vs.length, r1: C + vs.length }], graficos: [] };
  }
  if (spec.tipo === 'caixas') {
    const linhas = [...base, ['Grupo', 'N', 'Mínimo', '1.º quartil', 'Mediana', 'Média', '3.º quartil', 'Máximo'],
      ...(spec.grupos || []).map((g) => [String(g.nome), g.n, g.min, g.q1, g.mediana, g.media, g.q3, g.max])];
    return { nome, linhas, estilos: estiloBase(C), larguras: larg(linhas), graficos: [] };
  }
  return null;
}

function fmtCurto(v) {
  if (!numero(v)) return '';
  const a = Math.abs(v);
  return v.toLocaleString('pt-PT', { maximumFractionDigits: a >= 100 ? 0 : a >= 1 ? 2 : 4 });
}

// Folha com os quadros de um resultado, um por baixo do outro.
export function folhaDosQuadros(quadros, nome = 'Quadros') {
  const linhas = [['Quadros do resultado'], ['Valores tal como o motor os calculou, sem arredondamentos.'], []];
  const estilos = new Map([[0, 2], [1, 3]]);
  const cab = new Set();
  for (const q of quadros) {
    linhas.push([q.titulo]);
    estilos.set(linhas.length - 1, 1);
    linhas.push(q.colunas.map((c) => c || ''));
    cab.add(linhas.length - 1);
    for (const l of q.linhas) linhas.push(l.map((v) => (v === null || v === undefined ? null : v)));
    if (q.notas) { linhas.push([q.notas]); estilos.set(linhas.length - 1, 3); }
    linhas.push([]);
  }
  return { nome, linhas, estilos: (r, c, v) => (cab.has(r) ? 5 : c === 0 && estilos.has(r) ? estilos.get(r) : typeof v === 'number' && !Number.isInteger(v) ? 4 : 0),
    larguras: [34, ...Array.from({ length: 9 }, () => 15)], graficos: [] };
}

// Primeira folha: o que é o ficheiro, de onde vêm os dados e como se edita.
export function folhaResumo({ titulo: t, especificacao, fonte, conjunto, sintese, graficos, comQuadros = true }) {
  const hoje = new Date().toLocaleDateString('pt-PT', { day: 'numeric', month: 'long', year: 'numeric' })
    .replace(/ de ([a-zà-ú])/, (m, l) => ` de ${l.toUpperCase()}`);
  const linhas = [[t], [especificacao || ''], [], ['Conjunto de dados', conjunto || ''], ['Fonte', fonte ? `${fonte}. Cálculos Data Kapital.` : 'Cálculos Data Kapital.'],
    ['Exportado em', hoje], ['Aplicação', 'Beta, Data Kapital (datakapitalz.com)'], []];
  if (sintese) linhas.push(['Síntese', sintese], []);
  linhas.push(['Folhas']);
  (graficos || []).forEach((g) => linhas.push([g.nome, g.titulo || '']));
  if (comQuadros) linhas.push(['Quadros', 'Quadros do resultado, com os valores sem arredondamento']);
  linhas.push([], [NOTA_EDITAR], ['We measure it!']);
  return { nome: 'Resumo', linhas, estilos: (r, c) => (r === 0 ? 2 : r === 1 ? 3 : c === 0 && linhas[r] && linhas[r].length > 1 ? 1 : r >= linhas.length - 2 ? 3 : 0),
    larguras: [22, 110], graficos: [] };
}
