/* Ripasso misto: domande di argomenti e materie diverse mescolate, in una sessione da 10, 20 o 30 minuti.
   Solo logica, senza pagina e senza IA (test/misto.test.js); la sessione si vede in web/mistoui.js.
   - Solo argomenti già studiati (spunta o sessione svolta, oppure già messi alla prova); mai argomenti nuovi.
   - Precedenza: argomenti fragili, errori aperti, carte in scadenza; poi le domande delle prove d'esame salvate.
   - Esercizi e casi: prima «Di che tipo di problema si tratta?» (si sceglie l'argomento), poi la soluzione.
   - Ogni domanda porta il codice del suo argomento: la risposta conta per la padronanza.
   - Le carte ripassate oggi (qui o altrove) non tornano nello stesso giorno. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MISTO = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const DURATE = [10, 20, 30];
  const MIN = { carta: 1, errore: 2, prova: 4 };              // minuti stimati per domanda
  const LIV = { fragile: 3, costruzione: 2, pochi: 1, inizio: 0, solido: 0 };
  const VICINI = 35;                                          // giorni entro cui due appelli si dicono «vicini»
  const AVVISO = 'Mescolare argomenti e materie sembra più difficile che ripassarli uno alla volta: è normale. È proprio quella fatica a farti riconoscere le domande all\'esame.';
  const D = /^\d{4}-\d{2}-\d{2}$/;
  const UID = /^a[0-9a-z]{4,14}$/;
  const giorni = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5);
  const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const ESERCIZIO = /\b(esercizio|calcola|calcolare|determina|risolvi|caso|paziente|quanto vale|stima)\b/i;

  // l'argomento di una domanda dal suo testo: almeno due parole lunghe del titolo (o tutte, se sono meno di due)
  function argomentoDi(testo, argomenti) {
    const t = norm(testo);
    let meglio = null, punti = 0;
    for (const a of argomenti || []) {
      const p = norm(a.titolo).split(' ').filter(w => w.length >= 4);
      if (!p.length) continue;
      const n = p.filter(w => t.includes(w)).length;
      if (n >= Math.min(2, p.length) && n > punti) { meglio = a.uid; punti = n; }
    }
    return meglio;
  }

  // una domanda scritta dall'IA nel quiz misto: l'argomento dal numero che ha indicato, altrimenti dal testo
  function uidDomanda(x, elenco) {
    const i = Math.round(+(x && x.arg)) - 1, a = (elenco || [])[i];
    if (a && UID.test(String(a.uid || ''))) return a.uid;
    return argomentoDi(x && x.q, elenco) || '';
  }

  // due appelli vicini: l'app propone di mescolarli, più spazio al più vicino, con il perché
  function proponi(esami, oggi) {
    const L = (esami || []).filter(e => e && D.test(e.data || '') && giorni(oggi, e.data) >= 0 && giorni(oggi, e.data) <= VICINI)
      .sort((a, b) => a.data < b.data ? -1 : a.data > b.data ? 1 : 0).slice(0, 2);
    if (L.length < 2) return null;
    const g = L.map(e => Math.max(1, giorni(oggi, e.data))), w = g.map(x => 1 / x);
    let p0 = Math.round(10 * w[0] / (w[0] + w[1])) / 10; p0 = Math.max(0.3, Math.min(0.7, p0));
    const pesi = { [L[0].ex]: p0, [L[1].ex]: Math.round((1 - p0) * 10) / 10 };
    const quando = (e, n) => n === 0 ? `«${e.nome}» oggi` : n === 1 ? `«${e.nome}» domani` : `«${e.nome}» tra ${n} giorni`;
    const perche = `Hai ${quando(L[0], giorni(oggi, L[0].data))} e ${quando(L[1], giorni(oggi, L[1].data))}: mescolarli ti allena a capire di quale materia è una domanda. ` +
      (p0 > 0.5 ? `Più spazio a «${L[0].nome}», che arriva prima.` : 'Stesso spazio a tutti e due.');
    return { pesi, perche, esami: L.map(e => e.ex), dettaglio: L.map(e => ({ nome: e.nome, giorni: giorni(oggi, e.data) })), piu: p0 > 0.5 };
  }

  // le domande possibili: carte, errori aperti, domande delle prove d'esame salvate; solo esami scelti e argomenti studiati
  function candidati(st, o) {
    const oggi = o.oggi, scelti = new Set(Object.keys(o.pesi || {})), stud = o.studiato || (() => false), liv = o.livello || (() => 'inizio');
    const out = [], ok = (ex, uid) => scelti.has(ex) && UID.test(String(uid || '')) && stud(uid);
    for (const [k, c] of Object.entries(st.cards || {})) {
      if (!c || c.del || !c.q || !ok(c.ex, c.uid) || c.last === oggi || c.occ) continue;
      const scade = !c.due || c.due <= oggi, l = liv(c.uid);
      if (!scade && LIV[l] < 2) continue;                  // le carte non in scadenza solo per gli argomenti deboli
      out.push({ k, tipo: 'carta', ex: c.ex, uid: c.uid, q: c.q, a: c.a || '', pri: LIV[l] + (scade ? 2 : 0), due: c.due || '', min: MIN.carta });
    }
    for (const [k, e] of Object.entries(st.weak || {})) {
      if (!e || e.stato === 'chiuso' || e.done || !ok(e.ex, e.uid) || e.last === oggi) continue;
      const q = e.domanda || e.t; if (!q) continue;
      out.push({ k: 'err:' + k, tipo: 'errore', ex: e.ex, uid: e.uid, q, a: e.giusta || '', perche: e.perche || '', pri: LIV[liv(e.uid)] + 2, due: e.due || '', min: MIN.errore, esercizio: e.da === 'simulazione' || ESERCIZIO.test(q) });
    }
    for (const [ex, v] of Object.entries(st.proveEsame || {})) {
      if (!scelti.has(ex) || !v) continue;
      const arg = (o.argomenti || []).filter(a => a.ex === ex);
      for (const p of v.prove || []) (p.domande || []).forEach((d, i) => {
        if (!d || !d.t || d.illeggibile) return;
        const uid = argomentoDi(d.t, arg);
        if (!uid || !ok(ex, uid)) return;
        out.push({ k: 'pr:' + p.id + ':' + i, tipo: 'prova', ex, uid, q: d.t, a: '', pri: LIV[liv(uid)] + 1, due: '', min: p.tipo === 'multipla' ? 2 : MIN.prova, esercizio: true, fonte: p.data || '' });
      });
    }
    return out;
  }

  // la sessione: tempo diviso fra gli esami secondo la proporzione, le domande più urgenti per prime, poi mescolate
  function componi(cand, o) {
    const pesi = o.pesi || {}, tot = Object.values(pesi).reduce((a, b) => a + (+b || 0), 0) || 1, minuti = +o.minuti || 20;
    const per = {};
    for (const ex of Object.keys(pesi)) {
      const L = cand.filter(c => c.ex === ex).sort((a, b) => (b.pri - a.pri) || (a.due < b.due ? -1 : a.due > b.due ? 1 : 0) || (a.k < b.k ? -1 : 1));
      let budget = minuti * (+pesi[ex] || 0) / tot; const presi = [];
      for (const c of L) { if (budget <= 0) break; presi.push(c); budget -= c.min; }
      per[ex] = { L: presi, quota: (+pesi[ex] || 0) / tot, fatti: 0 };
    }
    // mescola: tocca all'esame più indietro rispetto alla sua quota; mai lo stesso argomento due volte di fila, se si può
    const seq = [], n = Object.values(per).reduce((a, x) => a + x.L.length, 0);
    while (seq.length < n) {
      const prima = seq[seq.length - 1];
      const ordine = Object.entries(per).filter(([, x]) => x.L.length).sort((a, b) => (a[1].fatti / Math.max(1, seq.length) - a[1].quota) - (b[1].fatti / Math.max(1, seq.length) - b[1].quota));
      let scelto = null;
      for (const [, x] of ordine) {
        const i = x.L.findIndex(c => !prima || (c.uid !== prima.uid && c.ex !== prima.ex));
        const j = i >= 0 ? i : x.L.findIndex(c => !prima || c.uid !== prima.uid);
        if (j >= 0) { scelto = x.L.splice(j, 1)[0]; x.fatti++; break; }
      }
      if (!scelto) { const [, x] = ordine[0]; scelto = x.L.shift(); x.fatti++; }
      seq.push(scelto);
    }
    const argomenti = new Set(seq.map(c => c.uid)), esami = new Set(seq.map(c => c.ex));
    return { domande: seq, argomenti: argomenti.size, esami: esami.size, minuti: seq.reduce((a, c) => a + c.min, 0),
      avviso: !seq.length ? 'vuoto' : argomenti.size < 2 ? 'uno' : '' };
  }

  // «Di che tipo di problema si tratta?»: l'argomento giusto e altri argomenti della sessione (al massimo 4 scelte)
  function opzioni(item, argomenti, seme) {
    const giusta = (argomenti || []).find(a => a.uid === item.uid);
    if (!giusta) return [];
    const altri = (argomenti || []).filter(a => a.uid !== item.uid);
    // prima quelli della stessa materia (più difficili da distinguere), ordine fisso ma mescolato col seme
    let h = 0; for (const ch of String(seme || item.k)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const mix = L => L.map((a, i) => [a, (h + i * 2654435761) >>> 0 & 1023]).sort((x, y) => x[1] - y[1]).map(x => x[0]);
    const scelte = [...mix(altri.filter(a => a.ex === item.ex)), ...mix(altri.filter(a => a.ex !== item.ex))].slice(0, 3);
    const tutte = [giusta, ...scelte];
    return mix(tutte);
  }

  // l'esito di una domanda: per la padronanza (st.prove) e, per gli errori, il loro ripasso
  const VOTI = { si: 1, parte: 0.5, no: 0 };
  function prova(item, voto, oggi) {
    if (!UID.test(String(item.uid || '')) || !(voto in VOTI)) return null;
    return { d: oggi, uid: item.uid, ex: item.ex, da: 'misto', ok: VOTI[voto] };
  }

  return { DURATE, MIN, AVVISO, VICINI, VOTI, norm, argomentoDi, uidDomanda, proponi, candidati, componi, opzioni, prova, esercizio: c => !!c.esercizio };
});
