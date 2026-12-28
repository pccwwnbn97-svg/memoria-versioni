/* I fatti dello studio per il gioco (web/gioco/stato.js), letti dai dati veri e mai cambiati.
   - esami superati, CFU, esami da fare, laurea: gli stessi dati della mappa (web/mappaui.js dati(), web/mappa.js)
   - tentativi: st.tentativi; sessioni finite e ore: st.sedute (esito ok o half, minuti veri)
   - errori chiusi: archivio degli errori (st.weak, web/errori.js)
   - argomenti e livelli: PIANO.E[esame].u e web/padronanza.js
   - flashcard scritte da te: le carte del piano che non vengono dal pacchetto del corso e non sono fatte dall'IA
   - simulazioni: st.prove con da = simulazione
   - giorni di studio: sedute, registro dei ripassi (st.ripLog), prove
   - ripassi di un esame superato da almeno un anno: st.ripLog e l'esame della carta
   fatti(oggi) → oggetto per GIOCO_STATO.traguardi. Funziona solo nel browser (legge window). */
(function (root) {
  'use strict';
  const D = /^\d{4}-\d{2}-\d{2}$/;
  const giorni = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5);
  function fatti(oggi) {
    const PI = root.PIANO, st = (PI && PI.st) || {};
    const MU = root.MAPPAUI, M = root.MAPPA, ER = root.ERRORI, PD = root.PADRONANZA;
    const md = MU && MU.dati ? MU.dati() : { superati: [], esami: {}, ordine: [], attivita: [], cfuTotali: 0 };
    const superati = (md.superati || []).filter(x => x && x.k).map(x => ({ k: x.k, d: D.test(x.d || '') ? x.d : '', cfu: +x.cfu || 0 }));
    const fatti0 = new Set(superati.map(x => x.k));
    let laurea = false;
    try { if (M && superati.length) { const T = M.tappe(md, { oggi }); const u = T.find(t => t.tipo === 'universita'); laurea = !!(u && u.fatto); } } catch (e) { /* senza mappa niente laurea */ }
    const sessioni = [], attivita = new Set();
    let minuti = 0;
    for (const [d, R] of Object.entries(st.sedute || {})) for (const r of Object.values(R || {})) if (r && D.test(d) && (r.esito === 'ok' || r.esito === 'half')) { sessioni.push(d); attivita.add(d); minuti += +r.min || +r.dur || 0; }
    for (const x of Array.isArray(st.ripLog) ? st.ripLog : []) if (x && D.test(x.d)) attivita.add(x.d);
    for (const p of Array.isArray(st.prove) ? st.prove : []) if (p && D.test(p.d)) attivita.add(p.d);
    let erroriChiusi = 0;
    for (const w of Object.values(st.weak || {})) { const v = ER && ER.pulisciVoce ? ER.pulisciVoce(w, oggi) : w; if (v && (v.stato === 'chiuso' || v.done)) erroriChiusi++; }
    const argomenti = [], E = (PI && PI.E) || {};
    for (const [k, e] of Object.entries(E)) for (const t of (e && e.u) || []) if (t && t[2] && PD) { try { argomenti.push({ uid: t[2], ex: k, liv: PD.livello(st, t[2], oggi).liv }); } catch (er) { /* argomento senza dati */ } }
    const esami = Object.keys(md.esami || {}).filter(k => !fatti0.has(k));
    let carteMie = 0; const ex = {};
    const tutte = PI && PI.cardsAll ? PI.cardsAll() : {};
    for (const [k, c] of Object.entries(st.cards || {})) if (c && c.q && !c.del && !c.ia && !c.gen && !c.auto) carteMie++;
    for (const [k, c] of Object.entries(tutte)) if (c && c.ex) ex[k] = c.ex;
    const simulazioni = (Array.isArray(st.prove) ? st.prove : []).filter(p => p && p.da === 'simulazione' && D.test(p.d)).map(p => p.d);
    const quando = {}; for (const s of superati) if (s.d) quando[s.k] = s.d;
    const ripassiVecchi = [];
    for (const x of Array.isArray(st.ripLog) ? st.ripLog : []) { const e = x && ex[x.k], q = e && quando[e]; if (q && D.test(x.d) && giorni(q, x.d) >= 365) ripassiVecchi.push(x.d); }
    return { superati, tentativi: Array.isArray(st.tentativi) ? st.tentativi : [], laurea, sessioni, ore: Math.floor(minuti / 60), erroriChiusi, argomenti, esami, carteMie, simulazioni, attivita: [...attivita].filter(d => d <= oggi), ripassiVecchi, cfuTotali: +md.cfuTotali || 0, oggi };
  }
  root.GIOCO_FATTI = { fatti };
})(typeof window !== 'undefined' ? window : globalThis);
