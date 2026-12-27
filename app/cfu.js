/* CFU a mezzi punti (0,5 - 1 - 1,5 - 2 ...): una sola funzione per leggere, controllare, mostrare e scrivere i CFU.
   - si accettano la virgola e il punto («7,5», "1.5", 6);
   - vuoto vuol dire «non indicato» (null);
   - un valore che non è un multiplo di 0,5 non si arrotonda di nascosto: nella pagina si propone il più vicino
     e si chiede conferma (vedi «Altro valore…» nei menu); il server, che riceve solo valori già confermati,
     tiene il multiplo di 0,5 più vicino;
   - si mostra senza decimali inutili («6», non «6,0») e con il separatore della lingua (virgola in italiano).
   Usato dal server (server/setup.js, server/pianostudi.js, scripts/setup.js) e dall'app (window.CFU). */
(function () {
  // numero letto dal testo, senza arrotondare; null se vuoto o non è un numero
  function leggi(v) {
    if (v == null) return null;
    if (typeof v === 'number') return isFinite(v) ? v : null;
    const s = String(v).trim().replace(/\s*(cfu|ects|crediti)$/i, '').replace(',', '.');
    if (!s || !/^\d+(\.\d+)?$/.test(s)) return null;
    return +s;
  }
  const mezzo = x => Math.round(x * 2) / 2;
  const multiplo = x => x != null && Math.abs(x * 2 - Math.round(x * 2)) < 1e-9;
  // controllo per la pagina: { valore, ok (multiplo di 0,5, tra 0,5 e il massimo), vicino (il multiplo di 0,5 più vicino) }
  function controlla(v, max) {
    const x = leggi(v), m = max || 60;
    if (x == null) return { valore: null, ok: v == null || String(v).trim() === '', vicino: null };
    const vicino = Math.min(m, Math.max(0.5, mezzo(x)));
    return { valore: x, ok: multiplo(x) && x >= 0.5 && x <= m, vicino };
  }
  // per il server: un numero (multiplo di 0,5, tra 0,5 e il massimo) oppure 0 se non indicato
  function pulisci(v, max) {
    const x = leggi(v); if (x == null || x <= 0) return 0;
    return Math.min(max || 60, Math.max(0.5, mezzo(x)));
  }
  const lingua = () => { try { return (typeof document !== 'undefined' && document.documentElement.lang) || 'it'; } catch (e) { return 'it'; } };
  // «6», «1,5» (in inglese «1.5»); stringa vuota se non indicato
  function mostra(v, lang) {
    const x = typeof v === 'number' ? v : leggi(v); if (x == null) return '';
    const l = lang || lingua();
    try { return new Intl.NumberFormat(l, { maximumFractionDigits: 1, minimumFractionDigits: 0, useGrouping: false }).format(x); } catch (e) { return String(x).replace('.', l === 'en' ? '.' : ','); }
  }
  // menu: — , 0,5 … massimo a passi di 0,5, il valore attuale se non è nell'elenco, e «Altro valore…» per scriverlo
  function opzioni(cur, max) {
    const c = leggi(cur), m = max || 30;
    let h = '<option value="">—</option>', trovato = false;
    for (let i = 1; i <= m * 2; i++) { const x = i / 2, on = c != null && Math.abs(c - x) < 1e-9; if (on) trovato = true; h += `<option value="${x}"${on ? ' selected' : ''}>${mostra(x)}</option>`; }
    if (c != null && c > 0 && !trovato) h += `<option value="${c}" selected>${mostra(c)}</option>`;
    return h + '<option value="__altro">Altro valore…</option>';
  }
  const api = { leggi, controlla, pulisci, mostra, opzioni, multiplo, mezzo };
  if (typeof window !== 'undefined') {
    window.CFU = api;
    // «Altro valore…»: si scrive il numero (virgola o punto); se non è un multiplo di 0,5 si propone il più vicino
    if (typeof document !== 'undefined') document.addEventListener('change', ev => {
      const t = ev.target;
      if (!t || t.tagName !== 'SELECT' || t.value !== '__altro') return;
      const prima = t.dataset.cfuPrima || '';
      let r = null;
      try { r = window.prompt('Scrivi i CFU (per esempio 7,5)', ''); } catch (e) { r = null; }
      const k = controlla(r, 60);
      let val = k.valore;
      if (val != null && !k.ok) val = window.confirm(`${mostra(k.valore)} non è un multiplo di 0,5. Uso ${mostra(k.vicino)}?`) ? k.vicino : null;
      if (val == null) { ev.stopImmediatePropagation(); t.value = prima; return; }
      if (![...t.options].some(o => o.value === String(val))) { const o = document.createElement('option'); o.value = String(val); o.textContent = mostra(val); t.insertBefore(o, t.lastElementChild); }
      t.value = String(val);
    }, true);
    // caselle dei CFU (data-cfu): quando si esce dalla casella, un valore che non è un multiplo di 0,5
    // si propone arrotondato e si chiede conferma; un testo che non è un numero si toglie
    if (typeof document !== 'undefined') document.addEventListener('change', ev => {
      const t = ev.target;
      if (!t || t.tagName !== 'INPUT' || !t.hasAttribute('data-cfu')) return;
      const k = controlla(t.value, 60);
      if (k.ok) { if (k.valore != null) t.value = mostra(k.valore); return; }
      if (k.valore == null) { t.value = ''; return; }
      let si = false;
      try { si = window.confirm(`${mostra(k.valore)} non è un multiplo di 0,5. Uso ${mostra(k.vicino)}?`); } catch (e) {}
      t.value = si ? mostra(k.vicino) : '';
    }, true);
    if (typeof document !== 'undefined') document.addEventListener('focusin', ev => { const t = ev.target; if (t && t.tagName === 'SELECT' && t.querySelector('option[value="__altro"]')) t.dataset.cfuPrima = t.value; }, true);
  }
  if (typeof module !== 'undefined') module.exports = api;
})();
