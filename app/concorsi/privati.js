/* Ricevute, numeri di pratica, titoli e documenti dei titoli dei concorsi (PLAN-10, punto 3): solo su questo computer.
   - Un file suo nella cartella dati (server/privato.js, cartella concorsi-privato), con scrittura sicura e la versione di prima.
   - Mai sul telefono: non va nel file «Porta sul telefono» e, se un file arriva su un dispositivo senza computer, si ignora.
   - Mai all'IA, nei log, nelle immagini, nella ricerca: nessun modulo li legge per mandarli fuori.
   - Nella copia dei dati sì (data-porta-box), e l'app lo dice nel messaggio della copia.
   - Ogni voce ha id e mod: unendo vince la più recente; le cancellate (via) non tornano. */
(function (root, f) { const P = f(); if (typeof module === 'object' && module.exports) module.exports = P; else root.CONC_PRIVATI = P; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const TI = (typeof module === 'object' && module.exports) ? require('./titoli') : self.CONC_TITOLI;
  const TIPI = { ricevuta: 'Ricevuta di pagamento', invio: 'Ricevuta di invio della domanda', pratica: 'Numero di pratica o protocollo', titolo: 'Documento di un titolo', altro: 'Altro documento' };
  const D = /^\d{4}-\d{2}-\d{2}$/;
  const str = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
  const vuoto = () => ({ v: 1, mod: 0, titoli: [], ricevute: [], via: {} });
  function pulisciRicevuta(x) {
    if (!x || !/^[\w-]{4,40}$/.test(x.id || '')) return null;
    const o = { id: x.id, lav: /^cn-[a-z0-9]{4,16}$/.test(x.lav || '') ? x.lav : '', tipo: TIPI[x.tipo] ? x.tipo : 'altro', testo: str(x.testo, 300), file: str(x.file, 1000), d: D.test(x.d || '') ? x.d : '', ref: /^[\w-]{4,40}$/.test(x.ref || '') ? x.ref : '', mod: +x.mod || 0 };
    return o.testo || o.file ? o : null;
  }
  function pulisci(a) {
    const o = vuoto(); if (!a || typeof a !== 'object') return o;
    o.mod = +a.mod || 0;
    const via = a.via && typeof a.via === 'object' && !Array.isArray(a.via) ? a.via : {};
    for (const [id, t] of Object.entries(via).slice(-2000)) if (/^[\w-]{4,40}$/.test(id)) o.via[id] = +t || 1;
    const visti = new Set();
    o.titoli = (Array.isArray(a.titoli) ? a.titoli : []).map(TI.pulisciTitolo).filter(x => x && !o.via[x.id] && !visti.has(x.id) && visti.add(x.id)).slice(0, 500);
    o.ricevute = (Array.isArray(a.ricevute) ? a.ricevute : []).map(pulisciRicevuta).filter(x => x && !o.via[x.id] && !visti.has(x.id) && visti.add(x.id)).slice(0, 2000);
    return o;
  }
  function unisci(a, b) {
    const A = pulisci(a), B = pulisci(b);
    for (const [id, t] of Object.entries(B.via)) A.via[id] = Math.max(A.via[id] || 0, t);
    for (const r of ['titoli', 'ricevute']) {
      const m = new Map(A[r].map(x => [x.id, x]));
      for (const x of B[r]) { const y = m.get(x.id); if (!y || x.mod > y.mod) m.set(x.id, x); }
      A[r] = [...m.values()].filter(x => !A.via[x.id]);
    }
    A.mod = Math.max(A.mod, B.mod);
    return A;
  }
  const api = { TIPI, vuoto, pulisci, unisci, pulisciRicevuta };
  if (typeof window === 'undefined' || !window.document) return api;

  /* ---------- nel browser: solo con il computer ---------- */
  const sulComputer = () => !!(window.NS && window.NS.api) && !window.PRIVATO_SOLO_APP && !(window.NS_INFO && window.NS_INFO.isExample);
  let dati = vuoto(), pronto = false, coda = Promise.resolve();
  const avvisa = () => window.dispatchEvent(new Event('memoria-concorsi-privati'));
  async function carica() {
    if (!sulComputer()) { pronto = true; return dati; }
    try { const r = await window.NS.api('concorsi/privato/leggi', {}); dati = pulisci(r && r.data); } catch (e) { dati = vuoto(); }
    pronto = true; avvisa(); return dati;
  }
  const inizio = carica();
  function salva() {
    if (!sulComputer()) return Promise.resolve(false);
    const da = JSON.parse(JSON.stringify(dati));
    coda = coda.then(() => window.NS.api('concorsi/privato/scrivi', { data: da }).then(() => true, () => false));
    return coda;
  }
  async function cambia(fn) {
    if (!sulComputer()) return false;
    await inizio;
    fn(dati); dati = pulisci(dati); dati.mod = Date.now(); avvisa();
    return salva();
  }
  const nuovoId = () => 'cp' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  // copia e telefono (web/scelte.js, PORTA_EXTRA): nella copia sì, nel file del telefono mai
  const porta = {
    esporta(o, copia) {
      delete o.concorsiPrivati;
      if (!copia || !sulComputer() || (!dati.titoli.length && !dati.ricevute.length)) return '';
      o.concorsiPrivati = JSON.parse(JSON.stringify(dati));
      return (window.I18N && window.I18N.t ? window.I18N.t : (x => x))('Nella copia ci sono anche titoli, ricevute e numeri di pratica dei concorsi: tienila al sicuro.');
    },
    importa(f) { if (!f || !f.concorsiPrivati || !sulComputer()) return; const u = unisci(dati, f.concorsiPrivati); if (JSON.stringify(u) !== JSON.stringify(dati)) { dati = u; dati.mod = Math.max(dati.mod, Date.now()); avvisa(); salva(); } }
  };
  window.PORTA_EXTRA = (window.PORTA_EXTRA || []).concat([porta]);
  return Object.assign(api, { sulComputer, inizio, dati: () => dati, pronto: () => pronto, cambia, nuovoId, porta, attendi: () => coda });
});
