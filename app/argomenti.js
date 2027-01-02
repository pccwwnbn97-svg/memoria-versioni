/* Argomenti degli esami con un codice fisso.
   Ogni argomento di un esame sta in «u» come [titolo, fonte, codice]. Il codice non cambia quando l'elenco
   si riordina, si allunga o un titolo viene corretto: flashcard, sessioni, piano e storico si legano al codice,
   non alla posizione nell'elenco.
   - Un argomento che arriva senza codice (profili di prima, elenchi scritti a mano o proposti dall'IA) riceve
     un codice ricavato dall'esame e dal titolo: così lo stesso profilo dà sempre gli stessi codici, anche prima
     che il server li salvi.
   - Due argomenti con lo stesso titolo ricevono codici diversi (contano le ripetizioni).
   Usato dal server (server/setup.js) e dall'app (window.ARGOMENTI). */
(function () {
  const VALIDO = /^a[0-9a-z]{4,14}$/;
  // FNV-1a a 32 bit, in base 36: corto e stabile
  function hash(s) {
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return h.toString(36);
  }
  const norm = t => String(t == null ? '' : t).trim().toLowerCase().replace(/\s+/g, ' ');
  const codice = (chiave, titolo, n) => 'a' + hash(String(chiave || '') + '|' + norm(titolo) + '|' + (n || 0)).padStart(6, '0');
  // restituisce un nuovo elenco [titolo, fonte, codice] con codici unici; quelli già presenti restano
  function assicura(chiave, u) {
    const L = (Array.isArray(u) ? u : []).filter(Array.isArray);
    const usati = new Set(), visti = {}, out = [];
    for (const t of L) if (VALIDO.test(t[2] || '') && !usati.has(t[2])) usati.add(t[2]);
    const tenuti = new Set();
    for (const t of L) {
      let id = VALIDO.test(t[2] || '') && !tenuti.has(t[2]) ? t[2] : '';
      if (id) tenuti.add(id);
      else {
        const k = norm(t[0]); let n = visti[k] || 0;
        do { id = codice(chiave, t[0], n); n++; } while (usati.has(id));
        visti[k] = n; usati.add(id); tenuti.add(id);
      }
      out.push([t[0], t[1] == null ? '' : t[1], id]);
    }
    return out;
  }
  const trova = (u, id) => (Array.isArray(u) && id ? u.findIndex(t => t && t[2] === id) : -1);
  // la riga che l'app mette da sola in un esame senza argomenti: non è qualcosa da chiedere a chi studia
  const segnaposto = t => /^Argomenti da definire/.test(String(t || ''));
  const api = { assicura, trova, codice, segnaposto, VALIDO };
  if (typeof window !== 'undefined') window.ARGOMENTI = api;
  if (typeof module !== 'undefined') module.exports = api;
})();
