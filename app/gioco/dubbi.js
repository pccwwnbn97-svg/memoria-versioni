/* I Dubbi (PLAN-7, punto 7; docs/GIOCO.md, 5). Nascono dall'archivio degli errori e dalle carte non sapute; non aggiungono
   niente all'archivio. Una specie per tipo di errore (web/errori.js): nonsapevo → Nebbiolo, confuso → Gemello,
   distrazione → Sbadato, domanda → Girotondo; senza tipo → Nebbiolo. Se cambi il tipo, cambia la specie.
   - Si addomesticano con 3 risposte giuste in giorni diversi (la regola dell'archivio, ERRORI.GIUSTE): diventano amici e
     vanno nel Dubbiario. Chiuso a mano: se ne va in pace, non diventa amico.
   - Un errore e la carta che lo copre fanno un Dubbio solo.
   - Gli amici si salvano nello stato del gioco (il registro dei ripassi non tiene tutto).
   Puro: elenco(…) si prova con require. Disegni originali, fatti a mano. */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.GIOCO_DUBBI = f(); })(typeof self !== 'undefined' ? self : this, function () {
  const SPECIE = { nonsapevo: 'nebbiolo', confuso: 'gemello', distrazione: 'sbadato', domanda: 'girotondo', '': 'nebbiolo' };
  const NOMI = { nebbiolo: 'Nebbiolo', gemello: 'Gemello', sbadato: 'Sbadato', girotondo: 'Girotondo' };
  const GIUSTE = 3;
  const D = /^\d{4}-\d{2}-\d{2}$/;
  const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  // le battute (almeno 8 per specie). La prima è quella del documento del gioco.
  const BATTUTE = {
    nebbiolo: ['Boh… non si vede niente qui.', 'Ero qui prima di te. Credo.', 'Se mi guardi bene, sparisco un po\'.', 'Mi sono perso in una domanda.', 'Qui sotto c\'era qualcosa. Lo sento.', 'Hai una luce? La mia è finita.', 'Non mordo. Sono solo vapore.', 'Ancora una volta e forse mi diradi.'],
    gemello: ['«Sono io quello giusto!» «No, io!»', '«Lui è il sinistro.» «No, sei tu.»', '«Ci somigliamo.» «Per niente!»', '«Prima io.» «Prima tutti e due.»', '«Chi ti ha chiamato?» «Tu!»', '«Siamo due.» «Siamo uno e mezzo.»', '«Guarda le differenze.» «Quali?»', '«Mettici in fila.» «Davanti io.»'],
    sbadato: ['Lo sapevo! Cioè, quasi.', 'Oops. Ho saltato una riga.', 'Corro, corro… e inciampo.', 'Era facile! Per quello l\'ho persa.', 'Avevo fretta. Sempre.', 'Rileggi con me? Piano, però.', 'Ho messo il segno sbagliato.', 'La prossima volta mi fermo un attimo.'],
    girotondo: ['Ma che cosa chiedeva la domanda?', 'Gira, gira… dov\'era l\'inizio?', 'Ho risposto a un\'altra cosa.', 'Leggiamola dalla fine?', 'Una parola mi è sfuggita.', 'Chiedeva il perché, non il come.', 'Giro al contrario, scusa.', 'Sottolinea la domanda, poi rispondi.']
  };
  // disegni: forme diverse per specie (si riconoscono anche senza colori)
  const occhi = (x, y, d) => `<circle cx="${x - d}" cy="${y}" r="1.7" class="gd-occ"/><circle cx="${x + d}" cy="${y}" r="1.7" class="gd-occ"/>`;
  const SVG = {
    nebbiolo: `<path d="M-14 6 a7 7 0 0 1 2-12 a9 9 0 0 1 16-3 a7 7 0 0 1 10 9 a5 5 0 0 1-3 7 Z" class="gd-corpo gd-nebbiolo"/>${occhi(0, 0, 4)}`,
    gemello: `<circle cx="-6" cy="0" r="8" class="gd-corpo gd-gemello"/><circle cx="7" cy="1" r="8" class="gd-corpo gd-gemello2"/>${occhi(-6, -1, 3)}${occhi(7, 0, 3)}<path d="M-1 -9 l3 4 l3 -4" class="gd-tratto"/>`,
    sbadato: `<ellipse cx="0" cy="0" rx="8" ry="10" transform="rotate(18)" class="gd-corpo gd-sbadato"/>${occhi(2, -3, 3)}<path d="M-4 9 l-6 6 M4 9 l6 4" class="gd-tratto"/>`,
    girotondo: `<circle r="10" class="gd-corpo gd-girotondo"/><path d="M0 0 m-6 0 a6 6 0 1 1 6 6 a4 4 0 1 1 -4 -4" class="gd-tratto"/>${occhi(0, -4, 3)}`
  };
  const specieDi = tipo => SPECIE[tipo] || 'nebbiolo';
  const giorniGiusti = L => [...new Set(L.filter(x => x.g >= 2).map(x => x.d))];

  /* elenco({ weak, ripLog, cards, amici, oggi, coperto }) → [{ key, specie, nome, stato: 'aperto'|'amico'|'pace', passi (0-3), ex, q, rif }]
     coperto(voce, cards, k) → chiave della carta che copre l'errore (web/errori.js) */
  function elenco(o) {
    o = o || {};
    const weak = o.weak || {}, cards = o.cards || {}, amici = o.amici || {}, out = [], usate = new Set();
    for (const [k, e] of Object.entries(weak)) {
      if (!e) continue;
      const key = 'e:' + k, ck = o.coperto ? o.coperto(e, cards, k) : '';
      if (ck) usate.add(ck);
      const chiuso = e.stato === 'chiuso' || e.done;
      const giuste = Array.isArray(e.giuste) ? e.giuste.length : 0;
      const stato = amici[key] ? 'amico' : chiuso ? (e.mano ? 'pace' : 'amico') : 'aperto';
      out.push({ key, specie: specieDi(e.tipo), stato, passi: Math.min(GIUSTE, giuste), ex: e.ex || '', q: e.domanda || e.t || '', rif: { err: k, card: ck || '' }, nato: e.at || '' });
    }
    // carte non sapute senza un errore che le copre: un Dubbio (Nebbiolo) per carta
    const per = {};
    for (const x of Array.isArray(o.ripLog) ? o.ripLog : []) if (x && x.k && !String(x.k).startsWith('err:') && D.test(x.d || '')) (per[x.k] = per[x.k] || []).push(x);
    for (const [ck, L] of Object.entries(per)) {
      if (usate.has(ck)) continue;
      let ultimo = -1; L.forEach((x, i) => { if (+x.g === 1) ultimo = i; });
      const key = 'c:' + ck;
      if (ultimo < 0 && !amici[key]) continue;
      const dopo = giorniGiusti(L.slice(ultimo + 1).filter(x => x.d > L[ultimo].d));
      const c = cards[ck] || {};
      const stato = amici[key] || dopo.length >= GIUSTE ? 'amico' : 'aperto';
      out.push({ key, specie: 'nebbiolo', stato, passi: Math.min(GIUSTE, dopo.length), ex: c.ex || '', q: c.q || '', rif: { err: '', card: ck }, nato: ultimo >= 0 ? L[ultimo].d : '' });
    }
    return out;
  }
  // da salvare negli amici dello stato: quelli addomesticati che non ci sono ancora
  const nuoviAmici = (L, amici) => L.filter(d => d.stato === 'amico' && !(amici || {})[d.key]);
  // al massimo 6 sulla mappa: prima i più vicini all'esame che viene, poi i più vecchi
  function perMappa(L, esameVicino) {
    return L.filter(d => d.stato === 'aperto').sort((a, b) => (b.ex === esameVicino) - (a.ex === esameVicino) || String(a.nato).localeCompare(String(b.nato))).slice(0, 6);
  }
  // una battuta, sempre la stessa per quel Dubbio in quel giorno (niente casualità che cambia a ogni apertura)
  // altre: le battute in più del mondo di adesso ({ specie: […] }, web/gioco/mondi.js, «dubbi»)
  function battuta(d, oggi, altre) { const B = (BATTUTE[d.specie] || BATTUTE.nebbiolo).concat((altre && altre[d.specie]) || []); let h = 0; for (const c of d.key + (oggi || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0; return B[h % B.length]; }
  // le battute dei Gemelli hanno già le loro virgolette (anche tradotte: „…“, "…")
  const virgolette = t => /^[«„"“]/.test(t) ? t : '«' + t + '»';
  return { SPECIE, NOMI, BATTUTE, SVG, GIUSTE, virgolette, specieDi, elenco, nuoviAmici, perMappa, battuta, norm };
});
