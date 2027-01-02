/* Dopo la prova (PLAN-10, punto 11). Modulo puro (test/concorsi.test.js).
   - esito: { prova, stato, d (data dell'esito), punti, su, posizione, totale, fonte (dove l'hai letto), nota }.
     Punteggio e posizione sono facoltativi; la data e la fonte dicono da dove viene il dato. Gli stati dipendono dal tipo
     (web/concorsi/concorso.js): un esame di Stato non ha graduatoria.
   - graduatoria: { voci: [{ d, posizione, totale, fonte }] }, aggiornata dalla persona; i promemoria per ricontrollarla
     sono impegni del Piano (ogni settimana o ogni mese), facoltativi.
   - Accesso agli atti e ricorsi: solo un promemoria, con la frase fissa sui termini.
   - Se è andata male: quali argomenti servono già ad altri concorsi (in comune) e quali sono già fatti. */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.CONC_ESITI = f(); })(typeof self !== 'undefined' ? self : this, function () {
  const C = (typeof module === 'object' && module.exports) ? require('./concorso') : (typeof self !== 'undefined' ? self.CONCORSO : null);
  const D = /^\d{4}-\d{2}-\d{2}$/;
  const str = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
  const num = v => { if (v === '' || v == null) return null; const x = Number(String(v).replace(',', '.')); return isFinite(x) ? x : null; };
  const RICORSI = 'I termini cambiano da caso a caso: senti un avvocato o un sindacato.';
  const MALE = ['non_idoneo', 'ripetere'];
  const AVANTI = ['ammesso_succ'];
  function pulisciEsito(e, tipo) {
    const x = e || {}, T = C.di(tipo);
    const o = { prova: Object.prototype.hasOwnProperty.call(C.PROVE, x.prova) ? x.prova : (T.prove[0]), stato: T.stati.includes(x.stato) ? x.stato : 'attesa',
      d: D.test(x.d || '') ? x.d : '', punti: num(x.punti), su: num(x.su), fonte: str(x.fonte, 300), nota: str(x.nota, 1000) };
    if (T.graduatoria) { o.posizione = num(x.posizione); o.totale = num(x.totale); if (o.posizione != null && (o.posizione < 1 || !Number.isInteger(o.posizione))) o.posizione = null; }
    return o;
  }
  function pulisci(d, tipo) {
    const x = d || {}, T = C.di(tipo), out = { esiti: [], graduatoria: { voci: [] } };
    for (const e of Array.isArray(x.esiti) ? x.esiti.slice(-100) : []) out.esiti.push(pulisciEsito(e, tipo));
    if (T.graduatoria) for (const v of ((x.graduatoria || {}).voci || []).slice(-200)) { const p = num(v.posizione); if (D.test(v.d || '') && p != null && p >= 1) out.graduatoria.voci.push({ d: v.d, posizione: p, totale: num(v.totale), fonte: str(v.fonte, 300) }); }
    out.graduatoria.voci.sort((a, b) => a.d.localeCompare(b.d));
    return out;
  }
  // la prova che viene dopo, nell'ordine del bando (o del tipo), dopo l'ultimo «Ammesso alla prova successiva»
  function prossima(prove, esiti, tipo) {
    const P = (Array.isArray(prove) && prove.length ? prove : C.di(tipo).prove).filter(k => C.PROVE[k]);
    const ultimo = (esiti || []).filter(e => AVANTI.includes(e.stato)).map(e => P.indexOf(e.prova)).reduce((a, b) => Math.max(a, b), -1);
    return ultimo >= 0 && ultimo < P.length - 1 ? P[ultimo + 1] : '';
  }
  // com'è andata, in una parola (il gioco: web/gioco/mondi/deserto.js, web/gioco/lettere.js): '' finché non è finita
  const portaDi = st => ['vincitore', 'abilitato', 'ammesso'].includes(st) ? 'aperta' : ['idoneo', 'scorrimento'].includes(st) ? 'socchiusa' : MALE.includes(st) ? 'chiusa' : '';
  const inOrdine = L => L.map((e, i) => Object.assign({ i }, e)).sort((a, z) => a.d && z.d && a.d !== z.d ? a.d.localeCompare(z.d) : a.i - z.i);
  const ultimo = L => inOrdine(L).filter(e => e.stato !== 'attesa').pop() || null;
  const porta = d => { const u = ultimo(pulisci(d, (d || {}).tipo).esiti); return u ? portaDi(u.stato) : ''; };
  const male = e => !!e && MALE.includes(e.stato);
  // argomenti di questo concorso che servono già altrove: in comune con altri concorsi (stesso codice) o esami; e quelli fatti
  function utili(mio, altri, fatto) {
    const per = new Map();
    for (const a of altri || []) for (const u of a.u || []) { if (!per.has(u[2])) per.set(u[2], []); if (!per.get(u[2]).includes(a.n)) per.get(u[2]).push(a.n); }
    const L = (mio.u || []).map(u => ({ uid: u[2], t: u[0], altrove: per.get(u[2]) || [], fatto: !!(fatto && fatto(u[2])) }));
    return { inComune: L.filter(x => x.altrove.length), fatti: L.filter(x => x.fatto).length, tutti: L.length };
  }
  // un promemoria come impegno del Piano (web/eventi.js): ricontrollare la graduatoria, accesso agli atti, ricorso
  function promemoria(lav, cat, titolo, d, rip, ora) {
    return { uid: 'esito-' + lav + '-' + cat + '-' + d, titolo: str(titolo, 120), tipo: 'scadenza', d, rip: ['settimana', 'mese'].includes(rip) ? rip : 'no', effetto: 'niente', fatto: false, cat, lav, fonte: 'mano', mod: ora || Date.now() };
  }
  return { RICORSI, MALE, AVANTI, pulisciEsito, pulisci, prossima, portaDi, inOrdine, ultimo, porta, male, utili, promemoria };
});
