/* «Ripasso adattato a te»: le date delle flashcard dal calcolo di web/fsrs.js, a giorni interi. Solo logica (test/ripasso.test.js).
   Una carta tiene i campi di sempre (step, due, last: date AAAA-MM-GG) e in più fs: { s: stabilità in giorni, d: difficoltà 1-10, n: ripassi }.
   - Obiettivo: Leggero / Normale / Intenso = 85 / 90 / 95% di probabilità di ricordare al ripasso.
   - Data dell'esame: il ripasso non salta oltre l'appello (cade al più tardi il giorno prima).
   - Dopo l'esame (superato): mantenimento all'80%, ripassi più radi.
   - Limite giornaliero: le carte in più restano nell'arretrato; prima quelle che stai per dimenticare.
   - Migrazione: le carte già ripassate ricevono una stima (stabilità = intervallo che avevano) e tengono la loro data: niente valanga.
   - Intervalli fissi (1, 3, 7, 14, 30, 60 giorni) restano disponibili dalle Impostazioni.
   Nell'app non si nomina l'algoritmo: «Ripasso adattato a te». */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./fsrs'));
  else root.RIPASSO = factory(root.FSRS);
})(typeof self !== 'undefined' ? self : this, function (FSRS) {
  const OBIETTIVI = { leggero: 0.85, normale: 0.9, intenso: 0.95 };
  const NOMI_OB = { leggero: 'Leggero', normale: 'Normale', intenso: 'Intenso' };
  const DOPO = 0.8, IV = [1, 3, 7, 14, 30, 60], LIMITE = 50, LOG_MAX = 3000;
  const RISPOSTE = [[1, 'Non la sapevo'], [2, 'Con fatica'], [3, 'Bene'], [4, 'Facile']];
  const RISPOSTE_TEL = [[1, 'Non la sapevo'], [3, 'La sapevo']];
  const D = /^\d{4}-\d{2}-\d{2}$/;
  const ms = d => Date.parse(d + 'T12:00:00Z');
  const ds = x => new Date(x).toISOString().slice(0, 10);
  const add = (d, n) => ds(ms(d) + n * 864e5);
  const giorni = (a, b) => Math.round((ms(b) - ms(a)) / 864e5);
  const F = FSRS.crea({ passi: [], ripassi: [] });

  function pulisciOpz(o) {
    o = o && typeof o === 'object' ? o : {};
    return { modo: o.modo === 'fissi' ? 'fissi' : 'adattato', obiettivo: OBIETTIVI[o.obiettivo] ? o.obiettivo : 'normale', limite: Math.max(5, Math.min(500, Math.round(+o.limite || LIMITE))), migrato: D.test(o.migrato || '') ? o.migrato : '' };
  }
  const pulisciLog = L => (Array.isArray(L) ? L : []).filter(x => x && typeof x.k === 'string' && D.test(x.d || '') && [1, 2, 3, 4].includes(+x.g)).map(x => ({ k: x.k.slice(0, 40), d: x.d, g: +x.g, iv: Math.max(0, Math.round(+x.iv || 0)), ...(x.fissi ? { fissi: 1 } : {}) })).slice(-LOG_MAX);

  // stima per una carta già ripassata con gli intervalli fissi: la sua data resta quella
  function stima(c) {
    if (!c || !D.test(c.last || '') || !D.test(c.due || '')) return null;
    const s = Math.max(1, giorni(c.last, c.due));
    return { s, d: Math.max(1, Math.min(10, 5.5 - 0.5 * (+c.step || 0))), n: (+c.step || 0) + 1, stimata: 1 };
  }
  function migra(cards) {
    let n = 0; const out = {};
    for (const [k, c] of Object.entries(cards || {})) { if (c && !c.fs && c.last) { const f = stima(c); if (f) { out[k] = Object.assign({}, c, { fs: f }); n++; continue; } } out[k] = c; }
    return { cards: out, n };
  }

  // probabilità di ricordarla oggi (0-1); null se mai ripassata
  function ricordo(c, oggi) {
    const f = c && (c.fs || stima(c)); if (!f || !D.test(c.last || '')) return null;
    return F.R(Math.max(0, giorni(c.last, oggi)), f.s);
  }

  // un ripasso. opz: { modo, obiettivo, esame: data dell'appello o '', dopo: esame già superato }. Restituisce { carta, log }
  function ripassa(c, g, oggi, opz) {
    g = +g; const o = pulisciOpz(opz); c = Object.assign({}, c || {});
    if (o.modo === 'fissi') {
      const ok = g >= 2;
      c.step = ok ? Math.min((+c.step || 0) + 1, IV.length - 1) : 0;
      c.due = add(oggi, ok ? IV[c.step] : 1); c.last = oggi;
      return { carta: c, log: { d: oggi, g, iv: ok ? IV[c.step] : 1, fissi: 1 } };
    }
    const f = c.fs || stima(c);
    const prima = f && D.test(c.last || '') ? { s: f.s, d: f.d, ultimo: ms(c.last), stato: 'ripasso' } : null;
    const rit = opz && opz.dopo ? DOPO : OBIETTIVI[o.obiettivo];
    const x = F.ripassa(prima, g, ms(oggi), rit);
    let iv = Math.max(1, Math.round((x.scade - x.ultimo) / 864e5));
    // mai oltre l'appello: al più tardi il giorno prima (se l'appello è almeno dopodomani)
    // (appello domani: si ripassa domani, il giorno dell'esame)
    if (opz && D.test(opz.esame || '') && !opz.dopo && giorni(oggi, opz.esame) >= 1) iv = Math.min(iv, Math.max(1, giorni(oggi, opz.esame) - 1));
    c.fs = { s: Math.round(x.s * 1e4) / 1e4, d: Math.round(x.d * 1e4) / 1e4, n: ((f && f.n) || 0) + 1 };
    c.step = g >= 2 ? Math.min((+c.step || 0) + 1, IV.length - 1) : 0;
    c.due = add(oggi, iv); c.last = oggi;
    return { carta: c, log: { d: oggi, g, iv } };
  }

  // coda del giorno: scadute, prima quelle che stai per dimenticare; oltre il limite restano nell'arretrato
  function coda(lista, oggi, limite, dueOf) {
    const scadute = lista.filter(([, c]) => (dueOf ? dueOf(c) : c.due) <= oggi);
    const r = c => { const x = ricordo(c, oggi); return x == null ? 1 : x; };
    scadute.sort((a, b) => r(a[1]) - r(b[1]) || String(dueOf ? dueOf(a[1]) : a[1].due).localeCompare(String(dueOf ? dueOf(b[1]) : b[1].due)));
    const L = Math.max(1, +limite || LIMITE);
    return { oggi: scadute.slice(0, L), arretrato: Math.max(0, scadute.length - L) };
  }

  // appello spostato prima: una carta già in calendario oltre il nuovo appello torna il giorno prima (o oggi, se l'appello è domani)
  function limita(due, oggi, esame) {
    if (!D.test(due || '') || !D.test(esame || '') || esame <= oggi || due < esame) return due;
    const prima = add(esame, -1); return prima > oggi ? prima : oggi;
  }

  // quanti giorni dopo con ognuna delle 4 risposte (per mostrarlo sui pulsanti)
  const anteprima = (c, oggi, opz) => RISPOSTE.map(([g]) => ripassa(c, g, oggi, opz).log.iv);

  // unione fra due dispositivi: vince la carta ripassata più di recente; i registri si sommano senza doppioni
  function unisciCarta(a, b) { if (!a) return b; if (!b) return a; return String(b.last || '') > String(a.last || '') ? b : a; }
  function unisciLog(a, b) { const v = new Set(), out = []; for (const x of [...pulisciLog(a), ...pulisciLog(b)]) { const k = x.k + x.d + x.g; if (!v.has(k)) { v.add(k); out.push(x); } } return out.sort((x, y) => x.d.localeCompare(y.d)).slice(-LOG_MAX); }

  return { OBIETTIVI, NOMI_OB, DOPO, IV, LIMITE, RISPOSTE, RISPOSTE_TEL, pulisciOpz, pulisciLog, stima, migra, ricordo, ripassa, coda, limita, anteprima, unisciCarta, unisciLog, add, giorni };
});
