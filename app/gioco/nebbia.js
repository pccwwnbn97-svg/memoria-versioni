/* La nebbia (PLAN-12, punto 4; docs/GIOCO.md, 12). Un velo leggero sulle tappe non ancora studiate.
   - Un batuffolo per argomento, intorno alla tappa del suo esame. Se ne va quando sull'argomento c'è almeno una risposta
     vera (flashcard, quiz, simulazione, orale…: il conteggio di web/padronanza.js), non quando lo si legge o lo si segna a mano.
   - Non torna più: gli argomenti aperti restano nello stato del gioco (nebbia { argomento: data }).
   - Non copre mai nomi, date o pulsanti: sta sotto le tappe e non si tocca (pointer-events: none). Non blocca niente.
   - Esami superati e tappe già passate: niente nebbia (chi arriva con esami già dati la trova aperta fin lì).
   - Esami senza argomenti: niente nebbia (non si aprirebbe mai).
   Puro dove si può: aperti, batuffoli si provano con require. */
(function (root, f) { const N = f(); if (typeof module === 'object' && module.exports) module.exports = N; else root.GIOCO_NEBBIA = N; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const D = /^\d{4}-\d{2}-\d{2}$/;
  function seme(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; }
  /* argomenti [{ uid, n: risposte date }], salvati { uid: data } → salvati con i nuovi aperti (mai tolti) */
  function aperti(argomenti, salvati, oggi) {
    const o = Object.assign({}, salvati || {});
    for (const a of argomenti || []) if (a && a.uid && (+a.n || 0) > 0 && !o[a.uid]) o[a.uid] = D.test(oggi || '') ? oggi : '';
    return o;
  }
  /* i batuffoli di una tappa: uno per argomento ancora chiuso, sempre nello stesso posto intorno alla tappa */
  function batuffoli(argomenti, salvati) {
    return (argomenti || []).filter(a => a && a.uid && !(salvati || {})[a.uid] && !((+a.n || 0) > 0)).slice(0, 12).map(a => {
      const h = seme(a.uid), ang = ((h & 1023) / 1023) * Math.PI * 2, r = 22 + ((h >>> 10) & 31);
      return { uid: a.uid, dx: Math.round(Math.cos(ang) * r), dy: Math.round(Math.sin(ang) * r * 0.6) - 18, rx: 13 + ((h >>> 15) & 7) };
    });
  }
  function pulisci(x) {
    const o = {};
    for (const [k, v] of Object.entries(x && typeof x === 'object' && !Array.isArray(x) ? x : {}).slice(0, 20000)) if (/^[\w:.-]{1,80}$/.test(k)) o[k] = D.test(v || '') ? v : '';
    return o;
  }
  // due dispositivi: si sommano, vince la data più vecchia (la nebbia aperta non torna)
  function unisci(a, b) {
    const A = pulisci(a), B = pulisci(b);
    for (const [k, v] of Object.entries(B)) if (!(k in A) || (v && (!A[k] || v < A[k]))) A[k] = v;
    return A;
  }
  /* sulla mappa (solo nel browser): L dalla montagna, qui = indice dell'ultima tappa fatta */
  function sullaMappa(L, qui, G) {
    const R = typeof window !== 'undefined' ? window : {}, PI = R.PIANO, PD = R.PADRONANZA; if (!PI || !PD || !G) return '';
    const oggi = G.oggi(), st = PI.st, E = PI.E || {}, s = G.stato();
    let salvati = s.nebbia || {}, tutti = [], h = '';
    L.P.forEach((p, i) => {
      const t = p.t; if (!t.k || t.fatto || i <= qui || t.tipo === 'tentativo' || t.tipo === 'universita') return;
      const A = ((E[t.k] && E[t.k].u) || []).filter(u => u && u[2] && !/^Argomenti da definire/.test(u[0] || '')).map(u => { let n = 0; try { n = PD.livello(st, u[2], oggi).n || 0; } catch (e) { n = 0; } return { uid: u[2], n }; });
      tutti = tutti.concat(A);
      for (const b of batuffoli(A, salvati)) h += `<ellipse cx="${p.x + b.dx}" cy="${p.y + b.dy}" rx="${b.rx}" ry="${Math.round(b.rx * .55)}" class="gn-velo"/>`;
    });
    // anche gli argomenti degli esami già passati contano: aperti per sempre
    const nuovi = aperti(tutti, salvati, oggi);
    if (Object.keys(nuovi).length !== Object.keys(salvati).length) G.cambia(x => { x.nebbia = Object.assign({}, x.nebbia, nuovi); return x; });
    return h ? `<g class="gi gn" aria-hidden="true">${h}</g>` : '';
  }
  return { aperti, batuffoli, pulisci, unisci, sullaMappa, seme };
});
