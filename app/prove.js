/* Prove d'esame vere: logica senza pagina (provata in test/prove.test.js); la scheda «Prove» della pagina dell'esame è web/proveui.js.
   Una prova: { id, ex, data?, tipo, durata (minuti), punti (massimo), soglia?, penalita?, consentito?, provenienza, domande: [{ t, illeggibile?, punti?, tipo? }], note?, creata }.
   Le prove stanno in private/ (private/db/prove/<esame>.json): mai nel repository, mai nelle ricerche in rete.
   Riguardano solo la prova: nessun campo per giudizi sulla persona del docente. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PROVE = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const TIPI = [['multipla', 'Scritto a risposta multipla'], ['aperta', 'Scritto a domande aperte'], ['esercizi', 'Esercizi'], ['orale', 'Orale'], ['pratico', 'Pratico']];
  const PROVENIENZE = [['ufficiale', 'Ufficiale'], ['compagni', 'Da compagni'], ['ricordo', 'Ricordo mio']];
  const MIN_FREQ = 3;   // sotto 3 prove niente frequenze
  const D = /^\d{4}-\d{2}-\d{2}$/;
  const str = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, n);
  const num = (v, a, b) => { if (v == null || String(v).trim() === '') return null; const x = +v; return isFinite(x) && x >= a && x <= b ? x : null; };
  const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();

  // una riga non leggibile: troppi segni strani, caratteri rotti o troppo corta (resta segnata, non si inventa)
  function illeggibile(t) {
    const s = String(t || '').trim();
    if (s.length < 6 || /\uFFFD|\[illeggibile\]/i.test(s)) return true;
    const lettere = (s.match(/[\p{L}\p{N}]/gu) || []).length;
    return lettere / s.length < 0.6;
  }
  // dal testo (incollato, letto da un file o da una foto) alle domande: numerate, «Domanda N», oppure righe che finiscono con «?»
  function domandeDa(testo) {
    const righe = String(testo || '').replace(/\r/g, '').split('\n').map(r => r.trim()).filter(Boolean);
    const INIZIO = /^(?:(?:domanda|esercizio|quesito|question|q)\s*\d+[.):]?|\d{1,2}\s*[.)]|[a-z]\))\s*/i;
    const out = []; let cur = null;
    for (const r of righe) {
      if (INIZIO.test(r)) { if (cur) out.push(cur); cur = r.replace(INIZIO, ''); }
      else if (cur != null && !/\?\s*$/.test(cur)) cur += ' ' + r;
      else if (/\?\s*$/.test(r)) { if (cur) out.push(cur); cur = r; }
      else if (cur != null) cur += ' ' + r;
      else cur = r;
    }
    if (cur) out.push(cur);
    // con domande numerate, le righe iniziali senza numero né «?» sono il titolo della prova: non sono domande
    const numerate = righe.some(r => INIZIO.test(r));
    if (numerate) { const primo = righe.findIndex(r => INIZIO.test(r)); const titolo = righe.slice(0, primo).filter(r => !/\?\s*$/.test(r)).join(' '); if (titolo && out[0] && out[0].startsWith(titolo)) { const resto = out[0].slice(titolo.length).trim(); if (resto) out[0] = resto; else out.shift(); } }
    return out.map(t => str(t, 2000)).filter(Boolean).map(t => illeggibile(t) ? { t, illeggibile: true } : { t });
  }

  function pulisci(p, ex) {
    if (!p || typeof p !== 'object') return null;
    const o = {
      id: str(p.id, 40) || 'p' + Math.random().toString(36).slice(2, 10),
      ex: str(p.ex || ex, 80),
      data: D.test(p.data || '') ? p.data : '',
      tipo: TIPI.some(t => t[0] === p.tipo) ? p.tipo : 'aperta',
      durata: num(p.durata, 1, 600),
      punti: num(p.punti, 1, 1000),
      soglia: num(p.soglia, 0, 1000),
      penalita: str(p.penalita, 200),
      consentito: str(p.consentito, 200),
      provenienza: PROVENIENZE.some(t => t[0] === p.provenienza) ? p.provenienza : 'ricordo',
      domande: (Array.isArray(p.domande) ? p.domande : []).slice(0, 200).map(q => {
        const x = { t: str(q && q.t, 2000) }; if (!x.t) return null;
        if (q.illeggibile) x.illeggibile = true;
        const pt = num(q.punti, 0, 1000); if (pt != null) x.punti = pt;
        if (q.nuova) x.nuova = true;
        if (q.fonte) x.fonte = str(q.fonte, 200);
        return x;
      }).filter(Boolean),
      note: str(p.note, 1000),
      creata: D.test(p.creata || '') ? p.creata : ''
    };
    return o.domande.length ? o : null;
  }

  // «Com'è l'esame»: formato, durata, soglia, penalità, cosa si può usare, argomenti più frequenti (solo da 3 prove)
  function comeEsame(prove, argomenti) {
    const L = (prove || []).filter(Boolean), n = L.length;
    const conta = k => { const c = {}; for (const p of L) if (p[k] != null && p[k] !== '') c[p[k]] = (c[p[k]] || 0) + 1; const e = Object.entries(c).sort((a, b) => b[1] - a[1]); return e.length ? e[0][0] : null; };
    const recente = L.slice().sort((a, b) => String(b.data || b.creata).localeCompare(String(a.data || a.creata)))[0] || {};
    const durate = L.map(p => p.durata).filter(x => x != null);
    const out = {
      prove: n,
      formato: conta('tipo'),
      durata: durate.length ? Math.round(durate.reduce((a, b) => a + b, 0) / durate.length) : null,
      domande: n ? Math.round(L.reduce((a, p) => a + p.domande.length, 0) / n) : null,
      soglia: recente.soglia != null ? recente.soglia : null,
      penalita: recente.penalita || '',
      consentito: recente.consentito || '',
      insufficienti: n < MIN_FREQ,
      frequenti: []
    };
    if (out.insufficienti) return out;
    for (const [titolo, uid] of argomenti || []) {
      const parole = norm(titolo).split(' ').filter(w => w.length >= 4);
      if (!parole.length) continue;
      const volte = L.filter(p => p.domande.some(q => { const t = norm(q.t); return parole.filter(w => t.includes(w)).length >= Math.min(2, parole.length); })).length;
      if (volte) out.frequenti.push({ titolo, uid, volte, su: n });
    }
    out.frequenti.sort((a, b) => b.volte - a.volte);
    return out;
  }

  // simulazione: prova vera non ancora fatta (le vere già fatte non tornano come nuove), nuova (dall'IA, segnata) o mista
  function scegliVera(prove, fatte) {
    const F = new Set(fatte || []);
    const L = (prove || []).filter(p => !F.has(p.id));
    return L[0] || null;
  }
  function simulazione(prove, modo, fatte, nuove) {
    const vera = scegliVera(prove, fatte), stile = vera || (prove || [])[0] || null;
    if (!stile) return null;
    const N = stile.domande.length;
    const ia = (nuove || []).map(q => Object.assign({}, q, { nuova: true }));
    let domande;
    if (modo === 'vera') { if (!vera) return { esaurite: true }; domande = vera.domande.map(q => Object.assign({}, q)); }
    else if (modo === 'nuova') domande = ia.slice(0, N);
    else { const meta = Math.ceil(N / 2); domande = (vera ? vera.domande.slice(0, meta) : []).concat(ia.slice(0, N - Math.min(meta, vera ? vera.domande.length : 0))); }
    return { modo, da: modo === 'nuova' ? null : vera && vera.id, tipo: stile.tipo, durata: stile.durata, punti: stile.punti, domande, n: N };
  }

  // tempo di una simulazione: pause segnate; si riprende da dove era
  function avvia(sim, ora) { return Object.assign({}, sim, { inizio: ora, pause: [], risposte: {}, fine: null }); }
  function pausa(s, ora) { const x = Object.assign({}, s, { pause: (s.pause || []).slice() }); const u = x.pause[x.pause.length - 1]; if (!u || u.a) x.pause.push({ da: ora }); return x; }
  function riprendi(s, ora) { const x = Object.assign({}, s, { pause: (s.pause || []).map(p => Object.assign({}, p)) }); const u = x.pause[x.pause.length - 1]; if (u && !u.a) u.a = ora; return x; }
  const inPausa = s => { const u = (s.pause || [])[(s.pause || []).length - 1]; return !!(u && !u.a); };
  function usato(s, ora) {
    const fine = s.fine || ora;
    let p = 0; for (const x of s.pause || []) p += (x.a || fine) - x.da;
    return Math.max(0, fine - s.inizio - p);
  }
  const restante = (s, ora) => (s.durata ? Math.max(0, s.durata * 60000 - usato(s, ora)) : null);

  // correzione: punti per domanda (modificabili), totale e intervallo indicativo (non è una previsione del voto)
  function correzione(sim, punteggi) {
    const L = sim.domande.map((q, i) => { const max = q.punti != null ? q.punti : (sim.punti ? sim.punti / sim.domande.length : 1); const v = punteggi && punteggi[i] != null ? Math.max(0, Math.min(max, +punteggi[i] || 0)) : 0; return { max, v }; });
    const max = L.reduce((a, x) => a + x.max, 0), tot = L.reduce((a, x) => a + x.v, 0);
    const margine = Math.max(1, Math.round(max * 0.1));
    const quota = max ? tot / max : 0;
    return { tot, max, quota, da: Math.max(0, Math.round(tot - margine)), a: Math.min(max, Math.round(tot + margine)), domande: L, nota: 'Intervallo indicativo: non è una previsione del voto.' };
  }

  // il piano propone una simulazione 7-10 giorni prima e una 2-3 giorni prima, se c'è tempo
  const add = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  function proposte(appello, oggi) {
    if (!D.test(appello || '') || !D.test(oggi || '')) return [];
    const out = [];
    for (const [a, b, perche] of [[10, 7, 'Una simulazione completa 7-10 giorni prima: c\'è ancora tempo per ripassare quello che manca.'], [3, 2, 'Una simulazione 2-3 giorni prima, per abituarti al tempo e al formato.']]) {
      for (let g = b; g <= a; g++) { const d = add(appello, -g); if (d > oggi) { out.push({ d, perche }); break; } }
    }
    return out;
  }

  return { TIPI, PROVENIENZE, MIN_FREQ, norm, illeggibile, domandeDa, pulisci, comeEsame, scegliVera, simulazione, avvia, pausa, riprendi, inPausa, usato, restante, correzione, proposte };
});
