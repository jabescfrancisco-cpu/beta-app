// Apresentações PowerPoint (.pptx) escritas directamente em OOXML (PresentationML), sem bibliotecas externas,
// como os livros Excel de xlsx.js. Cada diapositivo é uma lista de formas: caixas de texto, rectângulos e imagens PNG.
import { zipFicheiros } from './xlsx.js';

const EMU = 914400; // por polegada
const L = 12192000 / EMU, A = 7.5; // diapositivo 16:9 (33,867 cm × 19,05 cm), em polegadas
const NS = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"';
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const CAB = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
export const MIME_PPTX = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';

const xml = (s) => String(s ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const emu = (pol) => Math.round(pol * EMU);
const cor = (c) => String(c || '000000').replace('#', '').toUpperCase();

const XFRM = (f) => `<a:xfrm><a:off x="${emu(f.x)}" y="${emu(f.y)}"/><a:ext cx="${emu(f.w)}" cy="${emu(f.h)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom>`;

function run(r) {
  return `<a:r><a:rPr lang="pt-PT" sz="${Math.round((r.tam || 14) * 100)}" b="${r.negrito ? 1 : 0}" i="${r.italico ? 1 : 0}" dirty="0">`
    + `<a:solidFill><a:srgbClr val="${cor(r.cor)}"/></a:solidFill><a:latin typeface="Calibri"/><a:cs typeface="Calibri"/></a:rPr>`
    + `<a:t>${xml(r.texto)}</a:t></a:r>`;
}

// f.paragrafos: [{ alinh: 'l' | 'ctr' | 'r', depois (pt), runs: [{ texto, tam, negrito, italico, cor }] }]
function formaTexto(f, id) {
  const pars = (f.paragrafos || []).map((p) => {
    const tam = Math.round(((p.runs[0] && p.runs[0].tam) || 14) * 100);
    return `<a:p><a:pPr algn="${p.alinh || 'l'}">${p.depois ? `<a:spcAft><a:spcPts val="${Math.round(p.depois * 100)}"/></a:spcAft>` : ''}</a:pPr>`
      + `${p.runs.map(run).join('')}<a:endParaRPr lang="pt-PT" sz="${tam}" dirty="0"/></a:p>`;
  }).join('');
  const ins = emu(f.margem || 0);
  return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="Texto ${id}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>`
    + `<p:spPr>${XFRM(f)}${f.fundo ? `<a:solidFill><a:srgbClr val="${cor(f.fundo)}"/></a:solidFill>` : '<a:noFill/>'}<a:ln><a:noFill/></a:ln></p:spPr>`
    + `<p:txBody><a:bodyPr wrap="square" lIns="${ins}" tIns="${ins}" rIns="${ins}" bIns="${ins}" anchor="${f.ancora || 't'}" rtlCol="0"><a:noAutofit/></a:bodyPr>`
    + `<a:lstStyle/>${pars || '<a:p><a:endParaRPr lang="pt-PT" dirty="0"/></a:p>'}</p:txBody></p:sp>`;
}

function formaRect(f, id) {
  return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="Rectângulo ${id}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>`
    + `<p:spPr>${XFRM(f)}<a:solidFill><a:srgbClr val="${cor(f.fundo)}"/></a:solidFill><a:ln><a:noFill/></a:ln></p:spPr></p:sp>`;
}

function formaImagem(f, id, rid) {
  return `<p:pic><p:nvPicPr><p:cNvPr id="${id}" name="Imagem ${id}" descr="${xml(f.descricao || '')}"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr>`
    + `<p:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr>${XFRM(f)}</p:spPr></p:pic>`;
}

const ARVORE = '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>'
  + '<p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>';

const TEMA = `${CAB}<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Data Kapital"><a:themeElements>`
  + '<a:clrScheme name="Data Kapital"><a:dk1><a:srgbClr val="10201F"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1>'
  + '<a:dk2><a:srgbClr val="0F2624"/></a:dk2><a:lt2><a:srgbClr val="E8EFEE"/></a:lt2>'
  + '<a:accent1><a:srgbClr val="007A7A"/></a:accent1><a:accent2><a:srgbClr val="E07B12"/></a:accent2><a:accent3><a:srgbClr val="3E5C8A"/></a:accent3>'
  + '<a:accent4><a:srgbClr val="9DBDBA"/></a:accent4><a:accent5><a:srgbClr val="6B4E9B"/></a:accent5><a:accent6><a:srgbClr val="3EF0D4"/></a:accent6>'
  + '<a:hlink><a:srgbClr val="006666"/></a:hlink><a:folHlink><a:srgbClr val="41504E"/></a:folHlink></a:clrScheme>'
  + '<a:fontScheme name="Data Kapital"><a:majorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont>'
  + '<a:minorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont></a:fontScheme>'
  + '<a:fmtScheme name="Data Kapital"><a:fillStyleLst>' + '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>'.repeat(3) + '</a:fillStyleLst>'
  + '<a:lnStyleLst>' + '<a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln>'.repeat(3) + '</a:lnStyleLst>'
  + '<a:effectStyleLst>' + '<a:effectStyle><a:effectLst/></a:effectStyle>'.repeat(3) + '</a:effectStyleLst>'
  + '<a:bgFillStyleLst>' + '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>'.repeat(3) + '</a:bgFillStyleLst></a:fmtScheme>'
  + '</a:themeElements><a:objectDefaults/><a:extraClrSchemeLst/></a:theme>';

const ESTILO_TEXTO = (sz) => `<a:lvl1pPr><a:defRPr sz="${sz}"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:latin typeface="+mn-lt"/><a:cs typeface="+mn-cs"/></a:defRPr></a:lvl1pPr>`;
const MESTRE = `${CAB}<p:sldMaster ${NS}><p:cSld><p:bg><p:bgRef idx="1001"><a:schemeClr val="bg1"/></p:bgRef></p:bg><p:spTree>${ARVORE}</p:spTree></p:cSld>`
  + '<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>'
  + '<p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst>'
  + `<p:txStyles><p:titleStyle>${ESTILO_TEXTO(3200)}</p:titleStyle><p:bodyStyle>${ESTILO_TEXTO(1800)}</p:bodyStyle><p:otherStyle>${ESTILO_TEXTO(1800)}</p:otherStyle></p:txStyles></p:sldMaster>`;
const ESQUEMA = `${CAB}<p:sldLayout ${NS} type="blank" preserve="1"><p:cSld name="Em branco"><p:spTree>${ARVORE}</p:spTree></p:cSld>`
  + '<p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>';

const rels = (lista) => `${CAB}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${lista
  .map(([id, tipo, alvo]) => `<Relationship Id="${id}" Type="${tipo}" Target="${alvo}"/>`).join('')}</Relationships>`;

// slides: [{ fundo, formas: [{ tipo: 'texto' | 'rect' | 'imagem', x, y, w, h, ... }] }]; imagens: { dados: Uint8Array }
// (o mesmo objecto de imagem em vários diapositivos é guardado uma só vez).
export function escreverPptx({ titulo = 'Apresentação', autor = 'Beta, Data Kapital', slides }) {
  const media = new Map();
  const ficheiros = [];
  const ficheirosSlides = slides.map((sl, k) => {
    const relsSlide = [['rId1', `${REL}/slideLayout`, '../slideLayouts/slideLayout1.xml']];
    let id = 2;
    const formas = sl.formas.map((f) => {
      if (f.tipo === 'texto') return formaTexto(f, id++);
      if (f.tipo === 'rect') return formaRect(f, id++);
      if (f.tipo === 'imagem' && f.imagem && f.imagem.dados) {
        if (!media.has(f.imagem)) media.set(f.imagem, `image${media.size + 1}.png`);
        const rid = `rId${relsSlide.length + 1}`;
        relsSlide.push([rid, `${REL}/image`, `../media/${media.get(f.imagem)}`]);
        return formaImagem(f, id++, rid);
      }
      return '';
    }).join('');
    const fundo = sl.fundo ? `<p:bg><p:bgPr><a:solidFill><a:srgbClr val="${cor(sl.fundo)}"/></a:solidFill><a:effectLst/></p:bgPr></p:bg>` : '';
    return {
      xml: `${CAB}<p:sld ${NS}><p:cSld>${fundo}<p:spTree>${ARVORE}${formas}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`,
      rels: rels(relsSlide), n: k + 1,
    };
  });
  const n = ficheirosSlides.length;
  const agora = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  ficheiros.push({ nome: '[Content_Types].xml', dados: `${CAB}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">`
    + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'
    + '<Default Extension="png" ContentType="image/png"/>'
    + '<Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>'
    + '<Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>'
    + '<Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>'
    + '<Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>'
    + '<Override PartName="/ppt/presProps.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presProps+xml"/>'
    + '<Override PartName="/ppt/viewProps.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.viewProps+xml"/>'
    + '<Override PartName="/ppt/tableStyles.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.tableStyles+xml"/>'
    + ficheirosSlides.map((s) => `<Override PartName="/ppt/slides/slide${s.n}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`).join('')
    + '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>'
    + '<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>' });
  ficheiros.push({ nome: '_rels/.rels', dados: rels([['rId1', `${REL}/officeDocument`, 'ppt/presentation.xml'],
    ['rId2', 'http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties', 'docProps/core.xml'],
    ['rId3', `${REL}/extended-properties`, 'docProps/app.xml']]) });
  ficheiros.push({ nome: 'docProps/core.xml', dados: `${CAB}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">`
    + `<dc:title>${xml(titulo)}</dc:title><dc:creator>${xml(autor)}</dc:creator><cp:lastModifiedBy>Beta, Data Kapital</cp:lastModifiedBy>`
    + `<dcterms:created xsi:type="dcterms:W3CDTF">${agora}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${agora}</dcterms:modified></cp:coreProperties>` });
  ficheiros.push({ nome: 'docProps/app.xml', dados: `${CAB}<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes">`
    + `<Application>Beta, Data Kapital</Application><Slides>${n}</Slides><Company>Data Kapital</Company></Properties>` });
  ficheiros.push({ nome: 'ppt/presentation.xml', dados: `${CAB}<p:presentation ${NS} saveSubsetFonts="1">`
    + '<p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>'
    + `<p:sldIdLst>${ficheirosSlides.map((s) => `<p:sldId id="${255 + s.n}" r:id="rId${s.n + 1}"/>`).join('')}</p:sldIdLst>`
    + `<p:sldSz cx="${emu(L)}" cy="${emu(A)}"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>` });
  ficheiros.push({ nome: 'ppt/_rels/presentation.xml.rels', dados: rels([
    ['rId1', `${REL}/slideMaster`, 'slideMasters/slideMaster1.xml'],
    ...ficheirosSlides.map((s) => [`rId${s.n + 1}`, `${REL}/slide`, `slides/slide${s.n}.xml`]),
    [`rId${n + 2}`, `${REL}/presProps`, 'presProps.xml'], [`rId${n + 3}`, `${REL}/viewProps`, 'viewProps.xml'],
    [`rId${n + 4}`, `${REL}/theme`, 'theme/theme1.xml'], [`rId${n + 5}`, `${REL}/tableStyles`, 'tableStyles.xml']]) });
  ficheiros.push({ nome: 'ppt/presProps.xml', dados: `${CAB}<p:presentationPr ${NS}/>` });
  ficheiros.push({ nome: 'ppt/viewProps.xml', dados: `${CAB}<p:viewPr ${NS}><p:normalViewPr><p:restoredLeft sz="15620"/><p:restoredTop sz="94660"/></p:normalViewPr><p:gridSpacing cx="76200" cy="76200"/></p:viewPr>` });
  ficheiros.push({ nome: 'ppt/tableStyles.xml', dados: `${CAB}<a:tblStyleLst xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" def="{5C22544A-7EE6-4342-B048-85BDC9FD1C3A}"/>` });
  ficheiros.push({ nome: 'ppt/theme/theme1.xml', dados: TEMA });
  ficheiros.push({ nome: 'ppt/slideMasters/slideMaster1.xml', dados: MESTRE });
  ficheiros.push({ nome: 'ppt/slideMasters/_rels/slideMaster1.xml.rels', dados: rels([['rId1', `${REL}/slideLayout`, '../slideLayouts/slideLayout1.xml'], ['rId2', `${REL}/theme`, '../theme/theme1.xml']]) });
  ficheiros.push({ nome: 'ppt/slideLayouts/slideLayout1.xml', dados: ESQUEMA });
  ficheiros.push({ nome: 'ppt/slideLayouts/_rels/slideLayout1.xml.rels', dados: rels([['rId1', `${REL}/slideMaster`, '../slideMasters/slideMaster1.xml']]) });
  for (const s of ficheirosSlides) {
    ficheiros.push({ nome: `ppt/slides/slide${s.n}.xml`, dados: s.xml });
    ficheiros.push({ nome: `ppt/slides/_rels/slide${s.n}.xml.rels`, dados: s.rels });
  }
  for (const [img, nome] of media) ficheiros.push({ nome: `ppt/media/${nome}`, dados: img.dados });
  return new Blob([zipFicheiros(ficheiros)], { type: MIME_PPTX });
}

export const LARGURA_SLIDE = L;
export const ALTURA_SLIDE = A;
