/* Le missioni (PLAN-12, punto 6; docs/GIOCO.md, 12). Tre a settimana nel quaderno dello zaino, prese dal Piano e dagli
   argomenti veri: una breve, una coraggiosa, una gentile («Chiudi prima delle 20 e riposati»). Se ne sceglie una o nessuna.
   - Mai più studio di quello che il Piano chiede già: la breve e la coraggiosa sono sessioni che il Piano ha già messo
     in questa settimana (la più corta; quella con l'argomento più fragile).
   - Senza Piano resta solo la gentile.
   - Niente missioni nuove nei 3 giorni prima di un appello, il giorno della scena 14, nei giorni liberi.
   - Finita: una riga, nessun premio. Non finita: a fine settimana sparisce in silenzio. Niente si conta, niente storico.
   Puro: settimana, proponi, pulisci, unisci si provano con require. */
(function (root, f) { const M = f(); if (typeof module === 'object' && module.exports) module.exports = M; else root.GIOCO_MISSIONI = M; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const D = /^\d{4}-\d{2}-\d{2}$/;
  const pd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const ds = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const piu = (s, n) => { const d = pd(s); d.setDate(d.getDate() + n); return ds(d); };
  const lunedi = oggi => { const d = pd(oggi); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return ds(d); };
  const GENTILE = 'Chiudi prima delle 20 e riposati';
  const FRAGILE = { inizio: 0, pochi: 1, fragile: 2, costruzione: 3, solido: 4 };
  /* blocco: perché oggi non arrivano missioni nuove (null se arrivano) */
  function blocco({ oggi, appelli, quieto, libero }) {
    if (quieto) return 'scena';
    if (libero) return 'libero';
    if ((appelli || []).some(a => D.test(a) && a >= oggi && a <= piu(oggi, 3))) return 'appello';
    return null;
  }
  /* sess: { data: [{ id, ph, u, dur, t (titolo), liv }] } già con titolo e livello; → [{ id, tipo, t, d, ex }] */
  function proponi(o) {
    const oggi = o.oggi, fine = piu(lunedi(oggi), 6), sess = o.sess || {};
    const L = [];
    for (const d of Object.keys(sess).sort()) if (d >= oggi && d <= fine) for (const x of sess[d] || []) if (x && x.t && ['u', 'rec', 'set', 'rip'].includes(x.ph)) L.push(Object.assign({ d }, x));
    const out = [];
    if (L.length) {
      const breve = L.slice().sort((a, b) => (a.dur || 0) - (b.dur || 0) || a.d.localeCompare(b.d))[0];
      out.push({ id: 'breve', tipo: 'breve', t: breve.t, d: breve.d, ex: breve.id });
      const resto = L.filter(x => !(x.d === breve.d && x.t === breve.t));
      const corag = resto.slice().sort((a, b) => (FRAGILE[a.liv] ?? 5) - (FRAGILE[b.liv] ?? 5) || (b.dur || 0) - (a.dur || 0) || a.d.localeCompare(b.d))[0];
      if (corag) out.push({ id: 'coraggiosa', tipo: 'coraggiosa', t: corag.t, d: corag.d, ex: corag.id });
    }
    out.push({ id: 'gentile', tipo: 'gentile', t: GENTILE });
    return out;
  }
  // stato: { sett, M: [proposte], scelta, fatta } solo per la settimana in corso
  function pulisci(m) {
    m = m && typeof m === 'object' && !Array.isArray(m) ? m : {};
    if (!D.test(m.sett || '')) return { sett: '', M: [], scelta: '', fatta: '', mod: 0 };
    const M = (Array.isArray(m.M) ? m.M : []).slice(0, 3).filter(x => x && ['breve', 'coraggiosa', 'gentile'].includes(x.tipo)).map(x => {
      const y = { id: x.tipo, tipo: x.tipo, t: String(x.t || '').slice(0, 200) };
      if (D.test(x.d || '')) y.d = x.d; if (typeof x.ex === 'string') y.ex = x.ex.slice(0, 120);
      return y;
    });
    const scelta = M.some(x => x.id === m.scelta) || m.scelta === 'nessuna' ? m.scelta : '';
    return { sett: m.sett, M, scelta, fatta: scelta && scelta !== 'nessuna' && D.test(m.fatta || '') ? m.fatta : '', mod: +m.mod > 0 ? +m.mod : 0 };
  }
  // la settimana di oggi: quella vecchia sparisce in silenzio
  const diQuesta = (m, oggi) => { const p = pulisci(m); return p.sett === lunedi(oggi) ? p : pulisci(null); };
  // due dispositivi: la settimana più recente; nella stessa, la scelta più recente; «fatta» non torna indietro
  function unisci(a, b) {
    const A = pulisci(a), B = pulisci(b);
    if (A.sett !== B.sett) return A.sett > B.sett ? A : B;
    const N = B.mod > A.mod ? B : A, V = N === A ? B : A;
    if (!N.fatta && V.fatta && V.scelta === N.scelta) N.fatta = V.fatta;
    return N;
  }
  return { GENTILE, lunedi, piu, blocco, proponi, pulisci, diQuesta, unisci };
});
