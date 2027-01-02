/* Archivio degli errori: un solo elenco al posto dei «punti deboli» (st.weak, stesse chiavi).
   Ogni voce: domanda, mia risposta, risposta giusta, perché, argomento, esame, provenienza, file e pagina, tipo di errore.
   Torna con lo stesso ritmo delle flashcard nello stesso ripasso del giorno; si chiude dopo 3 risposte giuste in giorni diversi
   (o a mano) e resta nello storico. Tutto senza IA. I campi di prima (t, done, at) restano, così il resto dell'app li legge. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ERRORI = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const DA = ['quiz', 'orale', 'flashcard', 'simulazione', 'lettura', 'pagina bianca', 'tutor', 'schema', 'tabella', 'a mano'];
  const TIPI = [['', 'Tipo non indicato'], ['nonsapevo', 'Non lo sapevo'], ['confuso', 'Confuso con altro'], ['distrazione', 'Distrazione'], ['domanda', 'Capita male la domanda']];
  const IV = [1, 3, 7, 14, 30, 60];          // come le flashcard
  const GIUSTE = 3;                           // risposte giuste in giorni diversi per chiudere
  const LIMITE = 15;                          // errori al giorno nel ripasso, di partenza
  const s = (v, n) => String(v == null ? '' : v).slice(0, n);
  const data = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : '';
  const add = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
  const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

  // una voce di prima ({t, ex, done, at}) o di ora: sempre la forma completa
  function pulisciVoce(e, oggi) {
    if (!e || typeof e !== 'object') return null;
    const domanda = s(e.domanda != null ? e.domanda : e.t, 1000).trim();
    if (!domanda) return null;
    const at = data(e.at) || oggi || '';
    const stato = e.stato === 'chiuso' || e.stato === 'aperto' ? e.stato : (e.done ? 'chiuso' : 'aperto');
    const giuste = Array.isArray(e.giuste) ? [...new Set(e.giuste.map(data).filter(Boolean))].sort().slice(-10) : [];
    const v = {
      t: domanda, domanda, mia: s(e.mia, 2000), giusta: s(e.giusta, 3000), perche: s(e.perche, 1000),
      ex: s(e.ex, 60), uid: /^a[0-9a-z]{4,14}$/.test(String(e.uid || '')) ? e.uid : '',
      da: DA.includes(e.da) ? e.da : 'a mano', tipo: TIPI.some(x => x[0] === e.tipo) ? e.tipo : '',
      path: s(e.path, 600), pag: Math.max(0, Math.round(+e.pag || 0)),
      at, stato, done: stato === 'chiuso', chiuso: stato === 'chiuso' ? (data(e.chiuso) || at) : '',
      step: Math.max(0, Math.min(IV.length - 1, Math.round(+e.step || 0))), due: data(e.due) || (at ? add(at, 1) : ''), last: data(e.last), giuste,
      riform: s(e.riform, 1000), card: s(e.card, 40)
    };
    if (e.mano) v.mano = 1;    // chiuso o riaperto a mano
    if (+e.colMod > 0) v.colMod = Math.round(+e.colMod);   // «Collega a…»: quando è stato cambiato l'esame (con il telefono vince il più recente)
    return v;
  }
  function pulisci(weak, oggi) {
    const out = {};
    for (const [k, e] of Object.entries(weak && typeof weak === 'object' ? weak : {})) { const v = pulisciVoce(e, oggi); if (v) out[k] = v; }
    return out;
  }
  // un errore uguale e ancora aperto (stessa domanda, stesso esame) non si duplica
  function doppione(weak, voce) {
    const q = norm(voce.domanda || voce.t);
    for (const [k, e] of Object.entries(weak || {})) if (e && e.stato !== 'chiuso' && !e.done && e.ex === voce.ex && norm(e.domanda || e.t) === q) return k;
    return '';
  }
  // c'è già una flashcard che copre l'errore? (stessa domanda, o creata dall'errore)
  function coperto(e, cards, k) {
    const q = norm(e.domanda);
    for (const [ck, c] of Object.entries(cards || {})) { if (!c || c.del) continue; if ((k && c.err === k) || (e.card && ck === e.card) || (q && norm(c.q) === q)) return ck; }
    return '';
  }
  // una risposta nel ripasso: giusta → intervallo più lungo e un giorno in più verso la chiusura; sbagliata → domani
  function ripassa(e, ok, oggi) {
    const v = Object.assign({}, e);
    if (ok) {
      v.step = Math.min((v.step || 0) + 1, IV.length - 1); v.due = add(oggi, IV[v.step]);
      v.giuste = [...new Set([...(v.giuste || []), oggi])].sort();
      if (v.giuste.length >= GIUSTE) { v.stato = 'chiuso'; v.done = true; v.chiuso = oggi; }
    } else { v.step = 0; v.due = add(oggi, 1); }
    v.last = oggi;
    return v;
  }
  function chiudi(e, oggi) { return Object.assign({}, e, { stato: 'chiuso', done: true, chiuso: oggi, mano: 1 }); }
  function riapri(e, oggi) { return Object.assign({}, e, { stato: 'aperto', done: false, chiuso: '', mano: 1, due: oggi, step: 0 }); }
  // il ripasso di oggi: aperti, in scadenza, non coperti da una carta; prima l'esame più vicino, poi i più vecchi; fino al limite
  function daRipassare(weak, cards, oggi, o) {
    o = o || {};
    const appello = o.appello || {}, lim = o.limite == null ? LIMITE : o.limite;
    const L = Object.entries(weak || {}).filter(([k, e]) => e && e.stato !== 'chiuso' && !e.done && (!o.ex || e.ex === o.ex) && (e.due || oggi) <= oggi && !coperto(e, cards, k));
    const ap = e => appello[e.ex] || '9999-12-31';
    L.sort((a, b) => ap(a[1]) < ap(b[1]) ? -1 : ap(a[1]) > ap(b[1]) ? 1 : ((a[1].due || '') < (b[1].due || '') ? -1 : (a[1].due || '') > (b[1].due || '') ? 1 : (a[1].at < b[1].at ? -1 : 1)));
    return L.slice(0, Math.max(0, lim));
  }
  function filtra(weak, f) {
    f = f || {}; const q = norm(f.q);
    return Object.entries(weak || {}).filter(([, e]) => e && (!f.ex || e.ex === f.ex) && (!f.da || e.da === f.da) && (f.tipo == null || f.tipo === '*' || e.tipo === f.tipo)
      && (!f.stato || (f.stato === 'chiuso') === (e.stato === 'chiuso')) && (!q || norm([e.domanda, e.mia, e.giusta, e.perche].join(' ')).includes(q)))
      .sort((a, b) => ((a[1].stato === 'chiuso') - (b[1].stato === 'chiuso')) || (a[1].at < b[1].at ? 1 : a[1].at > b[1].at ? -1 : 0));
  }
  // quiz e simulazioni: le risposte sotto la sufficienza (meno di 6 su 10) diventano errori
  function daQuiz(domande, risposte, correzione, o) {
    o = o || {}; const out = [];
    (domande || []).forEach((q, i) => {
      const r = (correzione || [])[i]; if (!r || !q) return;
      const p = Number(r.punti); if (!(p < 6)) return;
      const manca = Array.isArray(r.mancava) ? r.mancava.filter(Boolean).join('; ') : '';
      out.push({ domanda: String(q.q || q), mia: String((risposte || [])[i] || ''), giusta: manca || (Array.isArray(q.p) ? q.p.join('; ') : ''), perche: String(r.commento || ''), ex: o.ex || '', uid: o.uid || '', da: o.da || 'quiz' });
    });
    return out;
  }
  return { DA, TIPI, IV, GIUSTE, LIMITE, norm, pulisciVoce, pulisci, doppione, coperto, ripassa, chiudi, riapri, daRipassare, filtra, daQuiz };
});
