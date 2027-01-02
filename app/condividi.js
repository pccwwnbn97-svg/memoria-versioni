/* Condividere (docs/CONDIVIDERE.md): un documento solo, scritto una volta, esce in tutti i formati.
   Documento = { titolo, sotto, blocchi: [ { h } titolo, { p } testo, { li } punto, { cit } citazione, { tab: [[…]], testa: true } tabella, { img: dataURL, t } ] }
   - testo, html (per la stampa e per incollare), csv, docx (Word), xlsx (Excel), ics (calendario), zip (più file in ordine)
   - memoria(che, nome, testo, dati) e leggiMemoria(testo): il «File di Memoria», con gli stessi controlli della «lezione»
     (web/lezione.js): grandezza, versione, niente codice, solo la forma nota.
   Modulo puro: si prova con require. */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(require('./apkg'), require('./lezione'), require('./matematicafuori')); else root.CONDIVIDERE = f(root.APKG, root.LEZIONE, root.MATEFUORI); })(typeof self !== 'undefined' ? self : this, function (ZIP, LZ, MF) {
  const te = new TextEncoder(), TIPO = 'memoria-lavoro', V = 1, MAX = 5e6;
  const ogg = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {}), S = v => String(v == null ? '' : v);
  const senza = s => S(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g, '');
  const H = v => senza(v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  // le formule: in stampa le disegna il browser (MathML), in Word sono formule vere; negli altri formati resta il testo fra $…$ (web/matematicafuori.js)
  const HM = (v, dopo) => { const f = t => (dopo ? dopo(H(t)) : H(t)); return MF && S(v).includes('$') ? MF.inHtml(S(v), f) : f(v); }, br = t => t.replace(/\n/g, '<br>');
  const nomeFile = (t, est) => (senza(t).replace(/[\\/:*?"<>|\n\r\t]+/g, ' ').replace(/^[. ]+/, '').replace(/\s+/g, ' ').slice(0, 80).replace(/[. ]+$/, '') || 'Memoria') + (est ? '.' + est : '');
  const pieni = D => (D.blocchi || []).filter(b => b && (b.h || b.p || b.li || b.cit || b.img || (b.tab && b.tab.length)));

  function testo(D) {
    const o = [senza(D.titolo)]; if (D.sotto) o.push(senza(D.sotto)); let prima = '';
    for (const b of pieni(D)) { const t = b.h ? 'h' : b.li ? 'li' : b.tab ? 'tab' : 'p'; if (!(t === 'li' && prima === 'li')) o.push('');
      o.push(b.h ? senza(b.h) : b.li ? '- ' + senza(b.li) : b.cit ? '«' + senza(b.cit) + '»' : b.tab ? b.tab.map(r => r.map(c => senza(c).replace(/[\t\r\n]+/g, ' ')).join('\t')).join('\n') : b.img ? '[' + senza(b.t || 'immagine') + ']' : senza(b.p)); prima = t; }
    return o.join('\n') + '\n';
  }
  // solo il corpo: serve anche per l'anteprima e per incollare in Word ed Excel
  function corpo(D) {
    let o = '', ul = false; const chiudi = () => { if (ul) { o += '</ul>'; ul = false; } };
    for (const b of pieni(D)) { if (b.li) { if (!ul) { o += '<ul>'; ul = true; } o += `<li>${HM(b.li)}</li>`; continue; } chiudi();
      if (b.h) o += `<h2>${HM(b.h)}</h2>`; else if (b.cit) o += `<blockquote>${HM(b.cit)}</blockquote>`; else if (b.p) o += S(b.p).split(/\n{2,}/).map(p => `<p>${HM(p, br)}</p>`).join('');
      else if (b.tab) o += `<table border="1">${b.tab.map((r, i) => `<tr>${r.map(c => (b.testa !== false && !i ? `<th>${HM(c)}</th>` : `<td>${HM(c, br)}</td>`)).join('')}</tr>`).join('')}</table>`;
      else if (b.img && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(b.img)) o += `<figure><img src="${b.img}" alt="${H(b.t || '')}"></figure>`; }
    chiudi(); return o;
  }
  const html = (D, lingua) => `<!DOCTYPE html><html lang="${/^[a-z]{2}$/.test(lingua || '') ? lingua : 'it'}"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:"><title>${H(D.titolo)}</title><style>@page{margin:18mm}body{font:12pt/1.5 system-ui,sans-serif;color:#111;max-width:46em;margin:0 auto;overflow-wrap:break-word}h1{font-size:20pt;line-height:1.2}h2{font-size:14pt;margin:1.3em 0 .3em;break-after:avoid}table{border-collapse:collapse;width:100%;font-size:10.5pt;margin:.6em 0}th,td{border:1px solid #999;padding:4px 6px;text-align:left;vertical-align:top}th{background:#eee}tr,img{break-inside:avoid}thead{display:table-header-group}blockquote{margin:.5em 0;padding-left:.8em;border-left:3px solid #999}img{max-width:100%}.s{color:#555}${D.largo ? '@page{size:A4 landscape}body{max-width:none}' : ''}</style></head><body><h1>${H(D.titolo)}</h1>${D.sotto ? `<p class="s">${H(D.sotto)}</p>` : ''}${corpo(D)}</body></html>`;

  /* un testo che comincia con = + - @ nei fogli di calcolo diventa una formula: davanti va un apostrofo, tranne ai numeri */
  const numero = c => typeof c === 'number' ? isFinite(c) : /^-?\d{1,12}([.,]\d{1,6})?$/.test(S(c).trim()) && !/^-?0\d/.test(S(c).trim());
  const sicura = c => { const s = senza(c); return /^[=+\-@\t\r]/.test(s) && !numero(s) ? '\'' + s : s; };
  const tabelle = D => pieni(D).filter(b => b.tab);
  const csv = D => '\ufeff' + tabelle(D).map(b => b.tab.map(r => r.map(c => '"' + sicura(c).replace(/"/g, '""') + '"').join(';')).join('\r\n')).join('\r\n\r\n') + '\r\n';
  const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', file = o => { const u = {}; for (const [k, v] of Object.entries(o)) u[k] = typeof v === 'string' ? te.encode(v) : v; return ZIP.scriviZip(u); };
  const rel = (L, su) => X + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + L.map(([id, t, f]) => `<Relationship Id="${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/${t}" Target="${f}"/>`).join('') + '</Relationships>';
  const tipi = L => X + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/>' + L.map(([p, t]) => `<Override PartName="${p}" ContentType="application/vnd.openxmlformats-officedocument.${t}+xml"/>`).join('') + '</Types>';

  function docx(D) {
    // una formula che non si sa tradurre resta come testo LaTeX: niente sparisce
    const run = (t, pr) => (MF && S(t).includes('$') ? MF.pezzi(S(t)).map(x => (x.t != null ? run0(x.t, pr) : MF.omml(x.f, x.blocco) || run0(S(t).slice(x.da, x.a), pr))).join('') : run0(t, pr));
    const run0 = (t, pr) => S(t).split('\n').map((r, i) => `<w:r>${pr ? `<w:rPr>${pr}</w:rPr>` : ''}${i ? '<w:br/>' : ''}<w:t xml:space="preserve">${H(r)}</w:t></w:r>`).join('');
    const par = (t, st, pr) => `<w:p>${st ? `<w:pPr><w:pStyle w:val="${st}"/></w:pPr>` : ''}${run(t, pr)}</w:p>`;
    const bordi = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(k => `<w:${k} w:val="single" w:sz="4" w:space="0" w:color="999999"/>`).join('');
    const tab = b => { const n = Math.max(1, ...b.tab.map(r => r.length)), l = Math.floor(9600 / n); return `<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/><w:tblBorders>${bordi}</w:tblBorders></w:tblPr><w:tblGrid>${`<w:gridCol w:w="${l}"/>`.repeat(n)}</w:tblGrid>${b.tab.map((r, i) => { const t = b.testa !== false && !i; return `<w:tr>${t ? '<w:trPr><w:tblHeader/></w:trPr>' : ''}${Array.from({ length: n }, (_, j) => `<w:tc><w:tcPr><w:tcW w:w="${l}" w:type="dxa"/></w:tcPr>${par(r[j] == null ? '' : r[j], '', t ? '<w:b/>' : '')}</w:tc>`).join('')}</w:tr>`; }).join('')}</w:tbl><w:p/>`; };
    const im = []; const fig = b => { const d = ZIP.daDataUrl(b.img); if (!d || !/png/.test(d.mime)) return ''; const n = im.push(d.dati), W = 5760000, h = Math.round(W * Math.min(1.6, (b.h0 && b.w0 ? b.h0 / b.w0 : .6))); return `<w:p><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${W}" cy="${h}"/><wp:docPr id="${n}" name="Immagine ${n}" descr="${H(b.t || '')}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${n}" name="i${n}.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIm${n}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${W}" cy="${h}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`; };
    const c = par(D.titolo, 'Title') + (D.sotto ? par(D.sotto, '', '<w:color w:val="555555"/>') : '') + pieni(D).map(b => (b.h ? par(b.h, 'Heading1') : b.li ? par('• ' + b.li, 'Elenco') : b.cit ? par(b.cit, 'Citazione') : b.tab ? tab(b) : b.img ? fig(b) : S(b.p).split(/\n{2,}/).map(p => par(p)).join(''))).join('');
    const sect = `<w:sectPr>${D.largo ? '<w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/>' : '<w:pgSz w:w="11906" w:h="16838"/>'}<w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="700" w:footer="700" w:gutter="0"/></w:sectPr>`;
    const stile = (id, n, pr, pp) => `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${n}"/><w:basedOn w:val="Normal"/>${pp ? `<w:pPr>${pp}</w:pPr>` : ''}${pr ? `<w:rPr>${pr}</w:rPr>` : ''}</w:style>`;
    const f = {
      '[Content_Types].xml': tipi([['/word/document.xml', 'wordprocessingml.document.main'], ['/word/styles.xml', 'wordprocessingml.styles']]),
      '_rels/.rels': rel([['rId1', 'officeDocument', 'word/document.xml']]),
      'word/document.xml': X + `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><w:body>${c}${sect}</w:body></w:document>`,
      'word/styles.xml': X + `<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="23"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>${stile('Title', 'Title', '<w:b/><w:sz w:val="40"/>')}${stile('Heading1', 'heading 1', '<w:b/><w:sz w:val="28"/>', '<w:keepNext/><w:spacing w:before="280" w:after="80"/><w:outlineLvl w:val="0"/>')}${stile('Elenco', 'Elenco Memoria', '', '<w:spacing w:after="40"/><w:ind w:left="360" w:hanging="200"/>')}${stile('Citazione', 'Quote', '<w:i/>', '<w:ind w:left="400"/>')}</w:styles>` };
    im.forEach((d, i) => { f['word/media/i' + (i + 1) + '.png'] = d; });
    f['word/_rels/document.xml.rels'] = rel([['rId1', 'styles', 'styles.xml'], ...im.map((_, i) => ['rIm' + (i + 1), 'image', 'media/i' + (i + 1) + '.png'])]);
    return file(f);
  }
  function xlsx(D) {
    const T = tabelle(D), col = n => { let s = ''; for (n++; n; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + (n - 1) % 26) + s; return s; }, usati = new Set();
    const nomi = T.map((b, i) => { let n = S(b.nome || 'Foglio ' + (i + 1)).replace(/[\\/?*[\]:']/g, ' ').trim().slice(0, 28) || 'Foglio', m = n; for (let j = 2; usati.has(m.toLowerCase()); j++) m = n.slice(0, 26) + ' ' + j; usati.add(m.toLowerCase()); return m; });
    const foglio = b => { const larg = []; b.tab.forEach(r => r.forEach((c, j) => { larg[j] = Math.min(60, Math.max(larg[j] || 8, S(c).length + 2)); }));
      return X + `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cols>${larg.map((w, j) => `<col min="${j + 1}" max="${j + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${b.tab.map((r, i) => `<row r="${i + 1}">${r.map((c, j) => { const a = col(j) + (i + 1), st = b.testa !== false && !i ? ' s="1"' : ''; return numero(c) && !st ? `<c r="${a}"><v>${S(c).trim().replace(',', '.')}</v></c>` : `<c r="${a}"${st} t="inlineStr"><is><t xml:space="preserve">${H(S(c).slice(0, 32000))}</t></is></c>`; }).join('')}</row>`).join('')}</sheetData></worksheet>`; };
    const f = { '[Content_Types].xml': tipi([['/xl/workbook.xml', 'spreadsheetml.sheet.main'], ['/xl/styles.xml', 'spreadsheetml.styles'], ...T.map((_, i) => ['/xl/worksheets/sheet' + (i + 1) + '.xml', 'spreadsheetml.worksheet'])]), '_rels/.rels': rel([['rId1', 'officeDocument', 'xl/workbook.xml']]),
      'xl/workbook.xml': X + `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${nomi.map((n, i) => `<sheet name="${H(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`,
      'xl/styles.xml': X + '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf/><xf fontId="1" applyFont="1"/></cellXfs></styleSheet>',
      'xl/_rels/workbook.xml.rels': rel([...T.map((_, i) => ['rId' + (i + 1), 'worksheet', 'worksheets/sheet' + (i + 1) + '.xml']), ['rIdS', 'styles', 'styles.xml']]) };
    T.forEach((b, i) => { f['xl/worksheets/sheet' + (i + 1) + '.xml'] = foglio(b); }); return file(f);
  }

  /* calendario: [{ uid, t, d, ora?, min?, fine?, nota? }]. Ore locali, così il turno resta alle 8 ovunque lo apri; con «fine» è di più giorni */
  const esc = s => senza(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  const piega = r => { const o = []; let x = '', n = 0; for (const c of r) { const l = te.encode(c).length; if (n + l > 73) { o.push(x); x = ' '; n = 1; } x += c; n += l; } o.push(x); return o.join('\r\n'); };
  const dd = (d, m) => { const x = new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10), 0, m || 0)); return x.toISOString().replace(/[-:]/g, '').slice(0, 15); };
  function ics(L, nome, adesso) {
    const t = new Date(adesso || Date.now()).toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z', r = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Memoria//IT', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:' + esc(nome || 'Memoria')];
    for (const e of L || []) { r.push('BEGIN:VEVENT', 'UID:' + S(e.uid).replace(/[^\w-]/g, '') + '@memoria', 'DTSTAMP:' + t, 'SUMMARY:' + esc(e.t));
      if (e.ora) { const m = +e.ora.slice(0, 2) * 60 + +e.ora.slice(3, 5); r.push('DTSTART:' + dd(e.d, m), 'DTEND:' + dd(e.d, m + (e.min || 60))); } else r.push('DTSTART;VALUE=DATE:' + dd(e.d).slice(0, 8), 'DTEND;VALUE=DATE:' + dd(e.fine || e.d, 1440).slice(0, 8));
      if (e.nota) r.push('DESCRIPTION:' + esc(e.nota)); r.push('END:VEVENT'); }
    return r.concat('END:VCALENDAR').map(piega).join('\r\n') + '\r\n';
  }

  /* ---------- il File di Memoria ---------- */
  const memoria = (che, nome, t, dati) => ({ tipo: TIPO, v: V, che, nome: S(nome).slice(0, 200), testo: S(t), dati: dati == null ? null : dati });
  function leggiMemoria(s) {
    s = S(s).replace(/^\ufeff/, ''); const no = errore => ({ ok: false, errore });
    if (!s.trim()) return no('Il file è vuoto.'); if (s.length > MAX) return no('Il file è troppo grande (più di 5 MB).');
    let o; try { o = JSON.parse(s); } catch (e) { return no('Il file è rovinato o non è un file di Memoria.'); }
    if (!o || typeof o !== 'object' || Array.isArray(o)) return no('Il file è rovinato o non è un file di Memoria.');
    if (o.tipo !== TIPO) return /^memoria-[a-z]+$/.test(o.tipo || '') ? { ok: false, altro: o.tipo, errore: 'È un altro tipo di file di Memoria: aprilo dalla sua pagina.' } : no('Il file è rovinato o non è un file di Memoria.');
    if (!(+o.v >= 1)) return no('Il file è rovinato o non è un file di Memoria.'); if (+o.v > V) return no('Il file è stato fatto con una versione più nuova di Memoria: aggiorna l\'app per aprirlo.');
    let tolto = false; const p = (v, n) => { const r = LZ.pulito(S(v), n); if (r.tolto) tolto = true; return r.t; }, out = { che: /^[a-z]{2}$/.test(o.che || '') ? o.che : 'sc', nome: p(o.nome, 160) || 'Senza titolo', testo: p(o.testo, 200000), carte: [], lezione: null, fogli: null }, avvisi = [];
    if (out.che === 'mz') out.carte = (Array.isArray(o.dati) ? o.dati : []).slice(0, 5000).map(c => ({ q: p(ogg(c).q, 1000), a: p(ogg(c).a, 4000) })).filter(c => c.q && c.a);
    else if (out.che === 'lz') { const r = LZ.leggi(JSON.stringify(ogg(o.dati))); if (!r.ok) return r; out.lezione = r.lezione; avvisi.push(...r.avvisi); }
    else if (out.che === 'sk') { out.schema = ogg(o.dati); if (!Array.isArray(out.schema.L) || !out.schema.L.length) return no('Il file è vuoto.'); }
    else if (out.che === 'tb') { out.tabella = ogg(o.dati); if (!Array.isArray(out.tabella.fogli) || !out.tabella.fogli.length) return no('Il file è vuoto.'); }
    else if (out.che === 'am' || out.che === 'pn') { out.penna = ogg(o.dati); if (!Object.keys(ogg(out.penna.pagine)).length) return no('Il file è vuoto.'); }   // web/pennaesce.js
    else if (out.che === 'fg') { const d = ogg(o.dati); out.fogli = { f: (Array.isArray(d.foglietti) ? d.foglietti : []).slice(0, 3000).map(x => ({ t: p(ogg(x).t, 2000), m: p(ogg(x).m, 120) })).filter(x => x.t) }; }
    if (!out.testo && !out.carte.length && !out.lezione && !out.schema && !out.tabella && !out.penna && !(out.fogli && out.fogli.f.length)) return no('Il file è vuoto.');
    if (tolto) avvisi.push('Nel file c\'era del codice o dei caratteri strani: li ho tolti, resta solo il testo.');
    return { ok: true, lavoro: out, avvisi: [...new Set(avvisi)] };
  }
  // più file in una cartella compressa, in ordine: [{ dir, nome, dati }]; nomi uguali non si coprono
  function zip(L) { const o = {}; for (const x of L) { const d = (x.dir || []).map(p => nomeFile(p)).join('/'), i = x.nome.lastIndexOf('.'), b = nomeFile(i > 0 ? x.nome.slice(0, i) : x.nome), e = i > 0 ? x.nome.slice(i) : ''; let n = (d ? d + '/' : '') + b + e; for (let k = 2; o[n]; k++) n = (d ? d + '/' : '') + b + ' (' + k + ')' + e; o[n] = typeof x.dati === 'string' ? te.encode(x.dati) : x.dati; } return ZIP.scriviZip(o); }
  return { testo, corpo, html, csv, docx, xlsx, ics, zip, memoria, leggiMemoria, nomeFile, tabelle, MAX, V, TIPO };
});
