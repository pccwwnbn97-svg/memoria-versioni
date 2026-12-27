/* Promemoria in un solo modulo: cosa dire nella notifica del giorno.
   - Niente sensi di colpa: non si parla mai di giorni saltati o da recuperare, niente serie di giorni «di fila».
   - Tipi, ognuno si spegne a parte (st.remindTipi): oggi (le sessioni del giorno), esami (14, 7 e 1 giorno prima e il giorno stesso),
     esiti («Com'è andata?» dopo un appello), scadenze (la data di fine percorso: 60, 30 e 7 giorni prima).
   - In Autonomo solo esami, scadenze ed esiti: niente sessione del giorno.
   Funzione pura testi(c) → elenco di frasi, così si prova senza pagina. Usabile anche con require. */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.PROMEMORIA = f(); })(typeof self !== 'undefined' ? self : this, function () {
  const TIPI = { oggi: 'Le sessioni di oggi', esami: 'Esami in arrivo', esiti: 'Com\'è andato un appello', scadenze: 'Fine del percorso' };
  const ON = { oggi: true, esami: true, esiti: true, scadenze: true };
  const giorni = (a, b) => Math.round((Date.parse(b + 'T12:00:00') - Date.parse(a + 'T12:00:00')) / 864e5);
  // c: { oggi, autonomo, sessioni: [{ esame, argomento, fatta }], esami: [{ n, d, superato }], esiti: [n], scadenza, tipi }
  function testi(c) {
    const T = Object.assign({}, ON, c.tipi || {}), out = [];
    const oggiEsame = (c.esami || []).filter(e => !e.superato && e.d === c.oggi);
    if (T.esami && oggiEsame.length) out.push('Oggi esame: ' + oggiEsame.map(e => e.n).join(', ') + '. In bocca al lupo!');
    else if (T.oggi && !c.autonomo) {
      const L = (c.sessioni || []).filter(s => !s.fatta);
      if (L.length === 1) out.push('Oggi ' + L[0].esame + ': ' + L[0].argomento + '.');
      else if (L.length > 1) out.push('Oggi ' + L.length + ' sessioni: ' + L.map(s => s.esame).filter((x, i, a) => a.indexOf(x) === i).join(' e ') + '.');
    }
    if (T.esami) for (const e of c.esami || []) {
      if (e.superato || !e.d) continue;
      const n = giorni(c.oggi, e.d);
      if (n === 14 || n === 7 || n === 1) out.push('Esame di ' + e.n + ' tra ' + n + (n === 1 ? ' giorno.' : ' giorni.'));
    }
    if (T.esiti && (c.esiti || []).length) out.push('Com\'è andato l\'appello di ' + c.esiti[0] + '? Puoi segnarlo nel planner.');
    if (T.scadenze && c.scadenza) { const n = giorni(c.oggi, c.scadenza); if (n === 60 || n === 30 || n === 7) out.push('Mancano ' + n + ' giorni alla fine del percorso.'); }
    return out;
  }
  return { testi, TIPI, ON };
});
