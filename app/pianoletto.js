/* Dal piano di studi letto (server/pianostudi.js) alle voci del percorso: regole pure, provate da sole.
   Le usano la prima configurazione e «Ricarica il piano di studi» delle Impostazioni (web/onboarding.js).
   - prepara(esami, P): un elenco da confermare. Ogni voce ha nome, anno, CFU e tipo, «tieni» e «sup» (già superata).
     Le voci che ci sono già nel percorso portano «gia» (il loro codice): non diventano un doppione.
   - applica(P, voci): un profilo nuovo con le voci scelte. Voti, date, appelli, cartelle e argomenti che ci sono già non
     cambiano mai: una voce già presente prende solo CFU, anno e moduli, e solo se mancano.
   - daNomi(testo): una voce per riga, per chi scrive o incolla solo i nomi («Istologia, 6»). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./cfu'));
  else root.PIANOLETTO = factory(root.CFU);
})(typeof self !== 'undefined' ? self : this, function (CFU) {
  const COLORI = ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef', '#eb6263', '#0b7285', '#b8731a'];
  const TIPI = [['esame', 'Esame'], ['tirocinio', 'Tirocinio'], ['attivita', 'Attività'], ['tesi', 'Tesi']];
  const MASSIMO = 60;   // quante voci per elenco tiene il profilo (server/setup.js)
  const cp = x => JSON.parse(JSON.stringify(x));
  const nc = v => (CFU ? CFU.leggi(v) : +v) || 0;
  const basso = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
  const slug = (s, used) => { const b = basso(s).replace(/[^a-z0-9]+/g, '').slice(0, 6) || 'ex'; let k = b, i = 2; while (used.has(k)) k = b.slice(0, 5) + i++; used.add(k); return k; };
  const parole = s => new Set(basso(s).split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 2 && !/^(del|della|dei|delle|degli|and|the|for|con|per|alla|allo|nel|nella|of|generale|general|introduzione|introduction|principi|principles|fondamenti|elementi|avanzat[ao]|advanced|applicat[ao]|corso|course|esame|esami|modulo|module|lab|laboratorio|ii|iii)$/.test(w)));
  const numeri = s => (basso(s).match(/\b(\d+|i{1,3}|iv|vi{0,3}|ix|x)\b/g) || []).sort().join(',');

  // anno in corso utile per proporre i superati: 0 se non si sa, 99 fuori corso
  const annoCorr = P => +P.anno === 7 ? 99 : Math.min(+P.anno || 0, +P.durata || 7);

  /* La voce che c'è già nel percorso con lo stesso nome, o con un nome molto simile. Numeri diversi («Fisica I» e «Fisica II»)
     sono esami diversi, e così lo stesso nome in due anni diversi. «Simile» vuol dire: il nome che c'è sta tutto in quello
     del piano («Neuropathology» in «Neuropathology and laboratory»), oppure quello del piano sta tutto nel nome che c'è e in
     più ci sono solo cognomi di docenti («Neurobiologia · Rossi»). */
  function giaIn(P, nome, tipo, anno, presi) {
    const usati = presi || new Set(), L = [];
    if (tipo === 'esame') for (const [k, x] of Object.entries(P.esami || {})) L.push({ forma: 'esame', k, x });
    for (const x of P.superati || []) L.push({ forma: 'sup', k: x.k, x });
    if (tipo !== 'esame') (P.attivita || []).forEach((x, i) => L.push({ forma: 'att', k: x.id || 'n' + i, x }));
    const liberi = L.filter(v => !usati.has(v.k) && !(anno && +v.x.anno && +v.x.anno !== +anno));
    const uguale = liberi.find(v => basso(v.x.n) === basso(nome)); if (uguale) return uguale;
    const a = parole(nome); if (!a.size || tipo !== 'esame') return null;
    const doc = new Set(Object.keys(P.docenti || {}).map(basso));
    let best = null, bs = 0;
    for (const v of liberi) {
      if (numeri(v.x.n) !== numeri(nome)) continue;
      const b = parole(v.x.n); if (!b.size) continue;
      const dentro = [...b].every(w => a.has(w)), fuori = [...a].every(w => b.has(w)) && [...b].filter(w => !a.has(w)).every(w => doc.has(w));
      if (!dentro && !fuori) continue;
      const com = [...a].filter(w => b.has(w)).length;
      if (com > bs) { bs = com; best = v; }
    }
    return best;
  }

  function prepara(esami, P) {
    const L = (esami || []).filter(x => x && String(x.nome || '').trim()).map(cp), conta = {}, presi = new Set();
    for (const x of L) { x.nome = String(x.nome).trim(); conta[basso(x.nome)] = (conta[basso(x.nome)] || 0) + 1; }
    const carriera = L.some(x => x.stato === 'sup'), a = annoCorr(P);
    const voci = L.map(x => {
      const tipo = x.tipo === 'altro' ? (x.genere || 'attivita') : 'esame';
      // due insegnamenti con lo stesso nome in anni diversi: l'anno li distingue
      const nome = conta[basso(x.nome)] > 1 && +x.anno ? `${x.nome} (${x.anno}° anno)` : x.nome;
      const g = giaIn(P, x.nome, tipo, +x.anno, presi) || (nome !== x.nome ? giaIn(P, nome, tipo, +x.anno, presi) : null);
      if (g) presi.add(g.k);
      const v = { nome, anno: +x.anno || 0, cfu: nc(x.cfu), tipo, tieni: true, scelta: x.tipo === 'scelta', gia: g ? { forma: g.forma, k: g.k, n: g.x.n } : null,
        // dal libretto si sa che cosa è superato; dal piano lo si propone per gli anni prima di quello in corso
        sup: x.stato === 'sup' || (!carriera && !!a && !!+x.anno && +x.anno < a) };
      if (x.dubbio) v.dubbio = true;
      if ((x.moduli || []).length) v.moduli = x.moduli;
      for (const k of ['voto', 'data', 'docente', 'fmt']) if (x[k]) v[k] = x[k];
      return v;
    });
    // più insegnamenti a scelta di quanti ne entrano nel percorso: si propongono senza spunta, si tengono quelli presi davvero
    const tot = voci.reduce((n, v) => n + v.cfu, 0), max = nc(P.cfuTotali);
    if (max && tot > max) for (const v of voci) if (v.scelta && !v.sup) v.tieni = false;
    return voci;
  }

  const moduliDi = v => (v.moduli || []).filter(m => m && String(m.nome || m.n || '').trim()).map(m => Object.assign({ n: String(m.nome || m.n).trim(), cfu: nc(m.cfu) }, m.sup ? { sup: true } : {}, m.voto ? { voto: m.voto } : {}, m.d ? { d: m.d } : {}));
  function applica(P0, voci) {
    const P = cp(P0); P.esami = P.esami || {}; P.superati = P.superati || []; P.attivita = P.attivita || []; P.docenti = P.docenti || {};
    const usati = new Set([...Object.keys(P.esami), ...P.superati.map(f => f.k)]), r = { esami: 0, superati: 0, attivita: 0, completati: 0 };
    const attDi = (g) => P.attivita.find((a, i) => (a.id || 'n' + i) === g.k);
    for (const v of voci || []) {
      const mod = moduliDi(v), x = v.gia && (v.gia.forma === 'esame' ? P.esami[v.gia.k] : v.gia.forma === 'sup' ? P.superati.find(f => f.k === v.gia.k) : attDi(v.gia));
      if (x) {
        let c = false;
        if (!nc(x.cfu) && v.cfu) { x.cfu = v.cfu; c = true; }
        if (!+x.anno && v.anno) { x.anno = v.anno; c = true; }
        // i moduli di un esame già superato non si toccano: cambierebbero il voto
        if (v.gia.forma === 'esame' && !(x.moduli || []).length && mod.length) { x.moduli = mod; c = true; }
        if (c) r.completati++;
        continue;
      }
      if (!v.tieni || !String(v.nome || '').trim()) continue;
      const nome = String(v.nome).trim().slice(0, 120);
      if (v.tipo === 'esame' && !v.sup) {
        const k = slug(nome, usati), e = P.esami[k] = { n: nome, k: nome.slice(0, 18), c: COLORI[Object.keys(P.esami).length % COLORI.length], fmt: v.fmt || '', exam: '', appelli: [], cartella: '', rip: '', u: [] };
        if (v.cfu) e.cfu = v.cfu; if (v.anno) e.anno = v.anno; if (mod.length) e.moduli = mod;
        for (const d of String(v.docente || '').split(/[,;/]| e /)) { const c = d.trim().split(/\s+/).pop().toLowerCase(); if (c && c.length > 2 && !P.docenti[c]) P.docenti[c] = k; }
        r.esami++;
      } else if (v.sup) {
        const f = { k: slug('sup' + (P.superati.length + 1), usati), n: nome, cfu: v.cfu, voto: v.voto || '', d: v.data || '' };
        if (v.anno) f.anno = v.anno; if (v.tipo !== 'esame') f.idoneita = true; if (mod.length) f.moduli = mod;
        P.superati.push(f); r.superati++;
      } else { P.attivita.push({ n: nome, cfu: v.cfu, anno: v.anno, tipo: v.tipo }); r.attivita++; }
    }
    P.ordine = [...new Set((P.ordine || []).concat(Object.keys(P.esami)))].filter(k => P.esami[k]);
    return Object.assign({ P }, r);
  }
  // se una scelta non entra nel profilo lo si dice prima di salvare, invece di perdere voci in silenzio
  function troppe(P, voci) {
    const n = (forma, f) => (voci || []).filter(v => !v.gia && v.tieni && f(v)).length + forma;
    return n(Object.keys(P.esami || {}).length, v => v.tipo === 'esame' && !v.sup) > MASSIMO || n((P.attivita || []).length, v => v.tipo !== 'esame' && !v.sup) > MASSIMO;
  }

  // una riga, una voce: «Istologia, 6» · «Istologia 6 CFU» · «Istologia». Un numero da solo in fondo è parte del nome («Analisi 1»).
  function daNomi(testo) {
    let anno = 0; const out = [];
    for (const r0 of String(testo || '').split(/\r?\n/)) {
      const r = r0.replace(/^\s*(?:[-–•·*▪]|\d{1,2}[.)])\s+/, '').trim(); if (!r) continue;
      const an = /^(?:anno\s*([1-6])|([1-6])\s*[°ºa]?\s*anno|(primo|secondo|terzo|quarto|quinto|sesto)\s+anno|year\s*([1-6]))\s*:?$/i.exec(r);
      if (an) { anno = +(an[1] || an[2] || an[4]) || ['primo', 'secondo', 'terzo', 'quarto', 'quinto', 'sesto'].indexOf(String(an[3]).toLowerCase()) + 1; continue; }
      const m = /^(.*?\S)\s*(?:[,;\t–—-]\s*(\d{1,2}(?:[.,]5)?)\s*(?:cfu|ects|crediti|credits)?|\s\(?(\d{1,2}(?:[.,]5)?)\s*(?:cfu|ects|crediti|credits)\)?)$/i.exec(r);
      const nome = (m ? m[1] : r).replace(/[,;:\s]+$/, '').slice(0, 120); if (!/\p{L}{2}/u.test(nome)) continue;
      const x = { nome, cfu: m ? nc(m[2] || m[3]) : 0, anno, tipo: 'obbligatorio' };
      if (/tirocin|internship|\bstage\b|practicum/i.test(nome)) { x.tipo = 'altro'; x.genere = 'tirocinio'; } else if (/(\btesi\b|thesis|prova finale)/i.test(nome)) { x.tipo = 'altro'; x.genere = 'tesi'; }
      out.push(x);
    }
    return out;
  }
  return { TIPI, prepara, applica, giaIn, daNomi, troppe, annoCorr, parole, slug, COLORI };
});
