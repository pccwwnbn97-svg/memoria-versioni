/* Controllo della tesi senza IA (PLAN-6, punto 13). Lo stesso file serve al server (legge il .docx, server/leggifile.js)
   e alla pagina (mostra «Da guardare»). Il file Word non si cambia mai: qui arriva solo il testo.
   paragrafi(xml)  → [{ n, testo, livello }] da word/document.xml (livello 1-9 per i titoli, 0 per il testo)
   controlla(P)    → { avvisi: [{ id, tipo, dove, perche, estratto }], stile, capitoli, parole }
   Non dà voti: elenca cose da guardare, con il posto e il motivo. Ogni avviso ha un codice fisso (id): se lo ignori
   non torna al controllo dopo, finché il testo di quel punto non cambia. */
(function (root, factory) {
  const M = factory();
  if (typeof module === 'object' && module.exports) module.exports = M;
  else root.CONTROLLO_TESI = M;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
  const ent = s => String(s).replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e) => e[0] === '#' ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : +e.slice(1)) : (ENT[e] != null ? ENT[e] : m));

  // livello del titolo: stile «Heading N», «Titolo N», «Title», o livello di struttura del paragrafo
  function livelloDi(pPr) {
    const st = /<w:pStyle w:val="([^"]+)"/.exec(pPr || '');
    if (st) {
      const v = st[1].toLowerCase().replace(/[\s_-]/g, '');
      const m = /^(heading|titolo|berschrift|überschrift|titre|título|titulo|kop)(\d)$/.exec(v);
      if (m) return +m[2];
      if (v === 'title' || v === 'titolo') return 1;
    }
    const o = /<w:outlineLvl w:val="(\d)"/.exec(pPr || '');
    return o && +o[1] < 9 ? +o[1] + 1 : 0;
  }
  function paragrafi(xml) {
    const out = [], body = String(xml || '');
    const re = /<w:p[ >][\s\S]*?<\/w:p>|<w:p\/>/g;
    let m, n = 0;
    while ((m = re.exec(body))) {
      const p = m[0], pPr = (/<w:pPr>[\s\S]*?<\/w:pPr>/.exec(p) || [''])[0];
      const testo = ent(p.replace(/<w:pPr>[\s\S]*?<\/w:pPr>/, '').replace(/<w:tab\/>/g, ' ').replace(/<w:br\/>/g, ' ').replace(/<w:delText[^>]*>[\s\S]*?<\/w:delText>/g, '').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
      n++;
      out.push({ n, testo, livello: livelloDi(pPr) });
    }
    return out;
  }

  // codice fisso di un avviso: tipo + testo del punto (cambia solo se cambia il testo)
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
  const corto = (s, n) => { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
  const parole = s => (String(s).match(/[\p{L}\p{N}'’-]+/gu) || []);

  const BIB = /^(bibliografia|riferimenti( bibliografici)?|references|bibliography|literatur(verzeichnis)?|bibliograf[ií]a|r[ée]f[ée]rences( bibliographiques)?|referências|sitografia|fonti)$/i;
  const DID = /^(fig(ura|ure)?\.?|tab(ella|le|elle|la)?\.?|abb(ildung)?\.?|tabla)\s*(\d+(?:[.,]\d+)?)/i;
  const tipoDid = w => /^(fig|abb)/i.test(w) ? 'figura' : 'tabella';
  const ROMANI = /^(?=[IVXLCDM]+$)M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/;
  // sigle che di solito non si spiegano (unità, stati, sigle di uso comune)
  const NOTE = new Set(['OK', 'TV', 'PC', 'USA', 'UE', 'EU', 'UK', 'ONU', 'PDF', 'DNA', 'RNA', 'CFU', 'ECTS', 'ISBN', 'ISSN', 'DOI', 'URL', 'HTML', 'PIL', 'GDP', 'IVA', 'VAT', 'SPA', 'SRL', 'AA', 'NB', 'PS', 'CV', 'ID']);
  const VUOTE = new Set(('della delle degli dello dalla dalle dagli nella nelle negli sulla sulle sugli come anche sono essere stato stata stati state questo questa questi queste quello quella quelli quelle loro dove quando perché però quindi mentre ogni altri altre altro altra della that this with from have were which their there these those been being would could should about other while where after before between under into than then they them also only such more most some very what when your will shall each both like just over ').split(' '));

  function controlla(P) {
    P = (P || []).filter(p => p && typeof p.testo === 'string');
    const avvisi = [];
    let tot = 0;
    // il capitolo (titolo di primo livello) di ogni paragrafo, per dire dove sta un avviso
    const capDi = {}; let c0 = '';
    for (const p of P) { if (p.livello === 1 || (p.livello && !c0)) c0 = corto(p.testo, 60); capDi[p.n] = p.livello ? '' : c0; }
    const dove = p => (capDi[p.n] ? capDi[p.n] + ' · ' : '') + 'paragrafo ' + p.n;
    // il motivo: modello con i posti da riempire (si traduce il modello) e il testo già riempito in italiano
    const avv = (tipo, p, m, estratto, chiave) => avvisi.push({ id: tipo + '-' + hash(chiave || estratto || p.testo), tipo, dove: dove(p), cap: capDi[p.n] || '', n: p.n, perche: riempi(m.m, m.v), modello: m.m, valori: m.v, estratto: corto(estratto || p.testo, 160) });

    // dove inizia la bibliografia: il titolo (o un paragrafo breve) che la nomina
    const iBib = P.findIndex(p => BIB.test(p.testo.replace(/[:.]$/, '').trim()));
    const corpo = iBib < 0 ? P : P.slice(0, iBib), bib = iBib < 0 ? [] : P.slice(iBib + 1).filter(p => p.testo && !p.livello);

    // titoli: livelli saltati, capitoli vuoti
    let prima = 0;
    const capitoli = [];
    corpo.forEach((p, i) => {
      if (p.livello) {
        if (prima && p.livello > prima + 1) avv('livello', p, M('Titolo di livello {a} subito dopo uno di livello {b}: manca il livello {c}.', { a: p.livello, b: prima, c: prima + 1 }), p.testo);
        prima = p.livello;
        // vuoto: niente testo fino al titolo dopo dello stesso livello o più alto (un sottotitolo con testo basta)
        let parole0 = 0;
        for (let j = i + 1; j < corpo.length && !(corpo[j].livello && corpo[j].livello <= p.livello); j++) if (!corpo[j].livello) parole0 += parole(corpo[j].testo).length;
        if (!parole0) avv('vuoto', p, M('Il capitolo non ha ancora testo.'), p.testo);
        capitoli.push({ n: p.n, titolo: p.testo, livello: p.livello, parole: parole0 });
      }
    });
    if (iBib >= 0 && !bib.length) avv('vuoto', P[iBib], M('La bibliografia è vuota.'), P[iBib].testo, 'bib-vuota');

    // didascalie e rimandi a figure e tabelle
    const didascalie = [], rimandi = new Set();
    for (const p of corpo) {
      if (p.livello || !p.testo) continue;
      const d = DID.exec(p.testo);
      // una didascalia: comincia con «Figura 2» ed è breve, o ha i due punti / il punto subito dopo il numero
      if (d && (p.testo.length < 300 && /^[^\s]+\s*\d+(?:[.,]\d+)?\s*[:.–—-]/.test(p.testo) || p.testo.length < 120)) didascalie.push({ p, tipo: tipoDid(d[1]), num: d[5].replace(',', '.') });
      const testo = d ? p.testo.slice(d[0].length) : p.testo;
      const re = /\b(fig(?:ura|ure|s)?\.?|tab(?:ella|elle|le|la|s)?\.?|abb(?:ildung)?\.?)\s*(\d+(?:[.,]\d+)?)(?:\s*(?:[-–]|e|and|und|y|et)\s*(\d+(?:[.,]\d+)?))?/gi;
      let r; while ((r = re.exec(testo))) { rimandi.add(tipoDid(r[1]) + ' ' + r[2].replace(',', '.')); if (r[3]) rimandi.add(tipoDid(r[1]) + ' ' + r[3].replace(',', '.')); }
    }
    for (const d of didascalie) if (!rimandi.has(d.tipo + ' ' + d.num)) avv('rimando', d.p, M(d.tipo === 'figura' ? 'La figura {a} non è citata nel testo.' : 'La tabella {a} non è citata nel testo.', { a: d.num }), d.p.testo);

    // frasi lunghe, sigle non spiegate, parole ripetute vicine
    const spiegate = new Set(), viste = new Set();
    for (const p of corpo) {
      if (!p.testo) continue;
      if (p.livello) continue;
      tot += parole(p.testo).length;
      // sigle spiegate: «(ABC)» dopo le parole, oppure «ABC (parole per intero)»
      for (const m of p.testo.matchAll(/\(([A-Z][A-Z0-9]{1,7}s?)\)/g)) spiegate.add(m[1].replace(/s$/, ''));
      for (const m of p.testo.matchAll(/\b([A-Z][A-Z0-9]{1,7})\s*\(\s*[a-zà-ü]/gi)) if (/^[A-Z][A-Z0-9]+$/.test(m[1])) spiegate.add(m[1]);
      for (const m of p.testo.matchAll(/\b([A-Z][A-Z0-9]*[A-Z][A-Z0-9]*)s?\b/g)) {
        const s = m[1];
        if (s.length < 2 || s.length > 8 || ROMANI.test(s) || NOTE.has(s) || /^\d/.test(s) || viste.has(s)) continue;
        viste.add(s);
        // è spiegata qui o prima?
        if (spiegate.has(s) || /\(\s*$/.test(p.testo.slice(0, m.index)) && /^\s*\)/.test(p.testo.slice(m.index + s.length)) || /^\S*\s*\(/.test(p.testo.slice(m.index + s.length))) { spiegate.add(s); continue; }
        avv('sigla', p, M('La sigla «{a}» compare qui per la prima volta senza la forma per intero.', { a: s }), frase(p.testo, m.index), 'sigla ' + s);
      }
      for (const f of frasi(p.testo)) {
        const np = parole(f.t).length;
        if (np > 40) avv('frase', p, M('Frase di {a} parole: si legge meglio divisa.', { a: np }), f.t);
        const w = parole(f.t).map(x => x.toLowerCase());
        for (let i = 1; i < w.length; i++) {
          if (w[i] === w[i - 1] && w[i].length > 1 && !/^\d+$/.test(w[i])) { avv('ripetuta', p, M('«{a} {a}»: parola scritta due volte di seguito.', { a: w[i] }), f.t, 'doppia ' + f.t); break; }
          if (w[i].length < 6 || VUOTE.has(w[i])) continue;
          const j = w.lastIndexOf(w[i], i - 1);
          if (j >= 0 && i - j <= 8) { avv('ripetuta', p, M('«{a}» ripetuta a {b} parole di distanza.', { a: w[i], b: i - j }), f.t, 'vicina ' + w[i] + ' ' + f.t); break; }
        }
      }
    }

    // citazioni nel testo e bibliografia
    const testo = corpo.filter(p => !p.livello).map(p => p.testo).join('\n');
    const num = [...testo.matchAll(/\[(\d+(?:\s*[-–,]\s*\d+)*)\]/g)];
    const ay = [...testo.matchAll(/\(([^()]*?\b(1[5-9]\d\d|20\d\d)[a-z]?(?:[,:;][^()]*)?)\)/g)].filter(m => /\p{Lu}\p{L}+/u.test(m[1]));
    const ayNarr = [...testo.matchAll(/\b(\p{Lu}[\p{L}'’-]+)(?:\s+(?:et al\.|e coll\.|e|and|&)\s*(?:\p{Lu}[\p{L}'’-]+)?)?\s*\((1[5-9]\d\d|20\d\d)[a-z]?\)/gu)];
    let stile = null;
    if (num.length >= 3 && num.length >= ay.length + ayNarr.length) stile = 'numerico';
    else if (ay.length + ayNarr.length >= 3) stile = 'autore-anno';
    else if (num.length || ay.length || ayNarr.length) stile = num.length > ay.length + ayNarr.length ? 'numerico' : 'autore-anno';
    const P0 = iBib >= 0 ? P[iBib] : (P[P.length - 1] || { n: 0, testo: '' });
    if (stile && iBib < 0) avv('bibliografia', P0, M('Ci sono citazioni nel testo ma non trovo il titolo della bibliografia («Bibliografia», «Riferimenti bibliografici», «References»).'), '', 'bib-manca');
    if (stile === 'numerico' && bib.length) {
      const citati = new Set();
      for (const m of num) for (const pz of m[1].split(',')) { const r = pz.split(/[-–]/).map(x => +x.trim()); if (r.length === 2 && r[1] >= r[0] && r[1] - r[0] < 200) for (let k = r[0]; k <= r[1]; k++) citati.add(k); else citati.add(r[0]); }
      for (const k of [...citati].sort((a, b) => a - b)) if (k > bib.length) avv('citazione', P0, M('Nel testo c\'è [{a}] ma la bibliografia ha {b} voci.', { a: k, b: bib.length }), '[' + k + ']', 'num-oltre ' + k);
      bib.forEach((b, i) => { if (!citati.has(i + 1)) avv('citazione', b, M('La voce {a} della bibliografia non è citata nel testo.', { a: i + 1 }), b.testo); });
    } else if (stile === 'autore-anno' && bib.length) {
      const chiave = (a, y) => a.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') + ' ' + y;
      const voci = bib.map(b => { const a = /^\s*(?:\p{Lu}\.\s*)*([\p{L}'’-]+)/u.exec(b.testo), y = /\b(1[5-9]\d\d|20\d\d)[a-z]?\b/.exec(b.testo); return { b, k: a && y ? chiave(a[1], y[1]) : '' }; });
      // «van der Berg, J. (2020)» si cita «(Berg, 2020)»: se la voce comincia con una particella vale anche la prima parola maiuscola
      for (const v of voci) { const a = /^\s*\p{Ll}[\p{L}'’-]*(?:\s+\p{Ll}[\p{L}'’-]*)*\s+(\p{Lu}[\p{L}'’-]+)/u.exec(v.b.testo), y = /\b(1[5-9]\d\d|20\d\d)[a-z]?\b/.exec(v.b.testo); if (a && y) v.k2 = chiave(a[1], y[1]); }
      const inBib = new Set(voci.flatMap(v => [v.k, v.k2]).filter(Boolean)), citate = new Set();
      const cita = (a, y, dove0) => { const k = chiave(a, y); citate.add(k); if (!inBib.has(k)) avv('citazione', dove0, M('«{a}, {b}» è citato nel testo ma non c\'è in bibliografia.', { a, b: y }), a + ' ' + y, 'ay ' + k); };
      const dove0 = t => corpo.find(p => p.testo.includes(t)) || P0;
      for (const m of ay) for (const pz of m[1].split(';')) { const a = /(\p{Lu}[\p{L}'’-]+)/u.exec(pz.replace(/^\s*(?:cfr\.|vedi|see|vgl\.|e\.g\.,?)\s*/i, '')), y = /\b(1[5-9]\d\d|20\d\d)/.exec(pz); if (a && y) cita(a[1], y[1], dove0(m[0])); }
      for (const m of ayNarr) cita(m[1], m[2], dove0(m[0]));
      for (const v of voci) if (v.k && !citate.has(v.k) && !(v.k2 && citate.has(v.k2))) avv('citazione', v.b, M('Questa voce della bibliografia non è citata nel testo.'), v.b.testo);
    }
    // le citazioni autore e anno trovate nel testo: servono per il confronto con le Fonti della tesi (confrontaFonti)
    const citazioni = []; if (stile === 'autore-anno') { const gia = new Set(), m1 = (a, b) => { if (!gia.has(a + b) && citazioni.length < 2000) { gia.add(a + b); citazioni.push([a, b]); } }; for (const m of ay) for (const pz of m[1].split(';')) { const a = /(\p{Lu}[\p{L}'’-]+)/u.exec(pz.replace(/^\s*(?:cfr\.|vedi|see|vgl\.|e\.g\.,?)\s*/i, '')), y = /\b(1[5-9]\d\d|20\d\d)/.exec(pz); if (a && y) m1(a[1], y[1]); } for (const m of ayNarr) m1(m[1], m[2]); }
    // gli avvisi uguali (stesso codice) una volta sola, in ordine di posto
    const visti = new Set();
    const finali = avvisi.filter(a => !visti.has(a.id) && visti.add(a.id)).sort((a, b) => a.n - b.n);
    return { avvisi: finali, citazioni, stile, stileRiconosciuto: !!stile || !bib.length, capitoli, parole: tot, bibliografia: bib.length };
  }
  const M = (m, v) => ({ m, v: v || {} });
  const riempi = (m, v) => String(m).replace(/\{(\w)\}/g, (x, k) => v && v[k] != null ? v[k] : x);
  // la frase intorno a una posizione
  function frase(t, i) { const a = t.lastIndexOf('. ', i), b = t.indexOf('. ', i); return t.slice(a < 0 ? 0 : a + 2, b < 0 ? t.length : b + 1); }
  // frasi: si divide dopo . ? ! seguiti da spazio e maiuscola (non dopo «et al.», «p.», iniziali)
  function frasi(t) {
    const out = []; let s = 0;
    const re = /[.?!]["»”)]?\s+(?=["«“(]?\p{Lu})/gu; let m;
    while ((m = re.exec(t))) {
      const prima = t.slice(Math.max(s, m.index - 6), m.index + 1);
      if (/\b(al|p|pp|vol|n|cfr|ed|eds|fig|tab|ca|es|ecc|etc|vs|dr|prof|\p{Lu})\.$/iu.test(prima)) continue;
      out.push({ t: t.slice(s, m.index + 1).trim() }); s = m.index + m[0].length;
    }
    if (s < t.length) out.push({ t: t.slice(s).trim() });
    return out.filter(f => f.t);
  }
  // citazioni del file e Fonti della tesi: impronte(f) dice come può comparire una fonte (web/tesi.js, impronteCita). Con i numeri non si può dire
  function confrontaFonti(R, fonti, impronte) {
    const F = Object.values(fonti || {}), C = (R && R.citazioni) || []; if (!F.length || !C.length) return null; const n = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]/g, ''), M = new Map(), usate = new Set(); F.forEach((f, i) => impronte(f).forEach(k => M.set(k, (M.get(k) || []).concat(i))));
    const mancano = C.filter(([a, y]) => { const L = M.get(n(a) + ' ' + y); if (L) L.forEach(i => usate.add(i)); return !L; }); return { mancano, mai: F.filter((f, i) => !usate.has(i)) };
  }
  // avvisi ancora da guardare: senza quelli ignorati
  const daGuardare = (R, ignorati) => (R && R.avvisi || []).filter(a => !(ignorati || []).includes(a.id));
  const TIPI = { frase: 'Frase lunga', sigla: 'Sigla non spiegata', rimando: 'Figura o tabella non citata', citazione: 'Citazioni e bibliografia', bibliografia: 'Citazioni e bibliografia', vuoto: 'Capitolo vuoto', ripetuta: 'Parola ripetuta', livello: 'Titolo che salta un livello' };
  return { paragrafi, controlla, confrontaFonti, daGuardare, frasi, TIPI, hash, riempi };
});
