/* Ripasso adattato a te: FSRS-6 (Free Spaced Repetition Scheduler).
   Fonte: open-spaced-repetition, wiki «The Algorithm» (github.com/open-spaced-repetition/awesome-fsrs/wiki/The-Algorithm,
   sezione FSRS-6) e l'implementazione di riferimento py-fsrs (github.com/open-spaced-repetition/py-fsrs, fsrs/scheduler.py),
   licenza MIT, «Copyright (c) 2022 Open Spaced Repetition». Questo file è una riscrittura in JavaScript, senza dipendenze:
   i test (test/fsrs.test.js) rifanno gli esempi ufficiali di py-fsrs (tests/test_basic.py).
   Solo calcoli: nessuna pagina, nessun dato salvato qui. Nell'app non si usa la sigla: «Ripasso adattato a te».

   Risposte: 1 = Non la sapevo (Again), 2 = Con fatica (Hard), 3 = Bene (Good), 4 = Facile (Easy).
   Stato di una carta: { s: stabilità in giorni, d: difficoltà 1-10, stato: 'nuova'|'impara'|'ripasso'|'reimpara', passo, ultimo: ms, scade: ms }.
   L'app usa giorni interi (passi in minuti vuoti): così una carta ripassata oggi non torna oggi. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.FSRS = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  // FSRS-6, parametri predefiniti pubblici (21 valori, w[20] = decadimento)
  const W = Object.freeze([0.212, 1.2931, 2.3065, 8.2956, 6.4133, 0.8334, 3.0194, 0.001, 1.8722, 0.1666, 0.796, 1.4835, 0.0614, 0.2629, 1.6483, 0.6014, 1.8729, 0.5425, 0.0912, 0.0658, 0.1542]);
  const S_MIN = 0.001, GIORNO = 864e5, MIN = 6e4;
  const NOMI = { 1: 'Non la sapevo', 2: 'Con fatica', 3: 'Bene', 4: 'Facile' };

  const clampD = d => Math.min(10, Math.max(1, d));
  // round di Python (alla pari sul .5), come py-fsrs
  function arrotonda(x) { const f = Math.floor(x), r = x - f; if (Math.abs(r - 0.5) < 1e-9) return f % 2 === 0 ? f : f + 1; return Math.round(x); }

  function crea(opz) {
    const o = Object.assign({ w: W, ritenzione: 0.9, massimo: 36500, passi: [], ripassi: [] }, opz || {});
    const w = o.w, DECAY = -w[20], FACTOR = Math.pow(0.9, 1 / DECAY) - 1;
    const R = (giorni, s) => Math.pow(1 + FACTOR * Math.max(0, giorni) / s, DECAY);
    const s0 = g => Math.max(S_MIN, w[g - 1]);
    const d0 = (g, libero) => { const d = w[4] - Math.exp(w[5] * (g - 1)) + 1; return libero ? d : clampD(d); };
    function dopoD(d, g) {
      const delta = -w[6] * (g - 3), damp = (10 - d) * delta / 9;
      return clampD(w[7] * d0(4, true) + (1 - w[7]) * (d + damp));
    }
    function ricordo(d, s, r, g) {
      const hard = g === 2 ? w[15] : 1, easy = g === 4 ? w[16] : 1;
      return Math.max(S_MIN, s * (1 + Math.exp(w[8]) * (11 - d) * Math.pow(s, -w[9]) * (Math.exp((1 - r) * w[10]) - 1) * hard * easy));
    }
    function dimenticata(d, s, r) {
      const lungo = w[11] * Math.pow(d, -w[12]) * (Math.pow(s + 1, w[13]) - 1) * Math.exp((1 - r) * w[14]);
      const breve = s / Math.exp(w[17] * w[18]);
      return Math.max(S_MIN, Math.min(lungo, breve));
    }
    function stessoGiorno(s, g) {
      let inc = Math.exp(w[17] * (g - 3 + w[18])) * Math.pow(s, -w[19]);
      if (g >= 2) inc = Math.max(inc, 1);
      return Math.max(S_MIN, s * inc);
    }
    // giorni fra la data di ritenzione voluta e la stabilità (almeno 1, al massimo «massimo»)
    const intervallo = (s, rit) => Math.min(o.massimo, Math.max(1, arrotonda((s / FACTOR) * (Math.pow(rit || o.ritenzione, 1 / DECAY) - 1))));
    const giorniFra = (a, b) => Math.floor((b - a) / GIORNO);

    // un ripasso: carta (anche vuota) + risposta + quando (ms) → carta nuova; la carta di prima non si tocca
    function ripassa(carta, g, quando, rit) {
      g = +g; if (!(g >= 1 && g <= 4)) throw new Error('risposta 1-4');
      const c = Object.assign({ stato: 'nuova', passo: 0 }, carta || {});
      const dGiorni = c.ultimo != null ? giorniFra(c.ultimo, quando) : null;
      if (c.s == null || c.d == null) { c.s = s0(g); c.d = d0(g); }
      else if (dGiorni != null && dGiorni < 1) { c.s = stessoGiorno(c.s, g); c.d = dopoD(c.d, g); }
      else { const r = R(dGiorni || 0, c.s); c.s = g === 1 ? dimenticata(c.d, c.s, r) : ricordo(c.d, c.s, r, g); c.d = dopoD(c.d, g); }
      let dopo;   // in ms
      const giorni = () => intervallo(c.s, rit) * GIORNO;
      if (c.stato === 'nuova' || c.stato === 'impara' || c.stato === 'reimpara') {
        const P = c.stato === 'reimpara' ? o.ripassi : o.passi;
        if (c.stato === 'nuova') { c.stato = 'impara'; c.passo = 0; }
        if (!P.length || (c.passo >= P.length && g >= 2)) { c.stato = 'ripasso'; c.passo = null; dopo = giorni(); }
        else if (g === 1) { c.passo = 0; dopo = P[0] * MIN; }
        else if (g === 2) dopo = (c.passo === 0 ? (P.length === 1 ? P[0] * 1.5 : (P[0] + P[1]) / 2) : P[c.passo]) * MIN;
        else if (g === 3) { if (c.passo + 1 === P.length) { c.stato = 'ripasso'; c.passo = null; dopo = giorni(); } else { c.passo++; dopo = P[c.passo] * MIN; } }
        else { c.stato = 'ripasso'; c.passo = null; dopo = giorni(); }
      } else {
        if (g === 1 && o.ripassi.length) { c.stato = 'reimpara'; c.passo = 0; dopo = o.ripassi[0] * MIN; }
        else dopo = giorni();
      }
      c.ultimo = quando; c.scade = quando + dopo;
      return c;
    }
    // probabilità di ricordarla adesso (0 per una carta mai vista)
    const ricordabilita = (carta, quando) => (carta && carta.s != null && carta.ultimo != null ? R(giorniFra(carta.ultimo, quando), carta.s) : 0);
    return { W: w, DECAY, FACTOR, R, s0, d0, dopoD, ricordo, dimenticata, stessoGiorno, intervallo, ripassa, ricordabilita };
  }

  return { W, NOMI, GIORNO, arrotonda, crea };
});
