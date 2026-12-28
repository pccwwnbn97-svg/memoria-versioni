/* «Parti diverse a chi è diverso» (PLAN-11, punto 5): da dove parti per ogni esame e che cosa ti serve prima di un argomento.
   - st.daDove = { esame: { v: 'basi'|'poco'|'zero', passi, ts } }: facoltativo, privato, si cambia quando vuoi.
     Non va mai all'IA, nelle immagini o nelle lezioni; «passi» (più passaggi ed esempi, sessioni più corte) lo scegli tu
     e vale per chiunque lo accenda: l'app non deduce niente da te.
   - st.basi = { argomento: { prima: [argomenti], ts } }: gli argomenti da sapere prima. Li segni tu, o li propone l'IA e li confermi.
     Un anello (A serve a B e B serve ad A, anche passando da altri) non si salva: l'app dice quale giro chiuderebbe.
     Un argomento tolto dal corso sparisce dalle basi degli altri.
   Modulo puro: si prova con require. */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.BASI = f(); })(typeof self !== 'undefined' ? self : this, function () {
  const ogg = x => (x && typeof x === 'object' && !Array.isArray(x)) ? x : {};
  const UID = /^a[0-9a-z]{4,14}$/;
  const LIVELLI = { basi: 'Conosco le basi', poco: 'Ne so poco', zero: 'Parto da zero' };
  function pulisciDaDove(m) {
    const o = {};
    for (const [k, v] of Object.entries(ogg(m)).slice(0, 300)) {
      if (typeof k !== 'string' || k.length > 60) continue; const x = ogg(v);
      const r = { ts: +x.ts || 0 }; if (LIVELLI[x.v]) r.v = x.v; if (x.passi) r.passi = true;
      if (r.v || r.passi || r.ts) o[k] = r;
    }
    return o;
  }
  // validi: insieme degli argomenti che esistono ancora (se dato, quelli tolti spariscono)
  function pulisci(m, validi) {
    const o = {}, V = validi ? new Set(validi) : null;
    for (const [u, v] of Object.entries(ogg(m)).slice(0, 5000)) {
      if (!UID.test(u) || (V && !V.has(u))) continue;
      const p = [...new Set((Array.isArray(ogg(v).prima) ? v.prima : []).filter(x => UID.test(x) && x !== u && (!V || V.has(x))))].slice(0, 20);
      o[u] = { prima: p, ts: +ogg(v).ts || 0 };
    }
    return o;
  }
  // tutti gli argomenti che servono prima di u (anche indiretti), dal più lontano al più vicino
  function catena(m, u) {
    const out = [], vis = new Set([u]);
    const giu = x => { for (const p of (ogg(m[x]).prima || [])) if (!vis.has(p)) { vis.add(p); giu(p); out.push(p); } };
    giu(u); return out;
  }
  // c'è un giro se da «base» si arriva a «u» seguendo le basi: restituisce il giro [u, base, …, u]
  function anello(m, u, base) {
    if (u === base) return [u, u];
    const prec = new Map([[base, null]]), coda = [base];
    while (coda.length) { const x = coda.shift(); for (const p of (ogg(m[x]).prima || [])) if (!prec.has(p)) { prec.set(p, x); if (p === u) { const via = []; let y = p; while (y != null) { via.unshift(y); y = prec.get(y); } return [u].concat(via); } coda.push(p); } }
    return null;
  }
  // aggiungi(m, u, base) → { ok, m, anello? }
  function aggiungi(m, u, base, ora) {
    const M = pulisci(m); if (!UID.test(u) || !UID.test(base)) return { ok: false, m: M };
    const g = anello(M, u, base); if (g) return { ok: false, m: M, anello: g };
    const x = M[u] || { prima: [], ts: 0 }; if (!x.prima.includes(base)) x.prima = x.prima.concat(base);
    x.ts = ora || Date.now(); M[u] = x; return { ok: true, m: M };
  }
  function togli(m, u, base, ora) { const M = pulisci(m); if (M[u]) { M[u] = { prima: M[u].prima.filter(x => x !== base), ts: ora || Date.now() }; } return M; }
  // le basi proposte dall'IA: si tengono solo argomenti veri del corso e senza anelli; quelle scartate si dicono
  function proposte(m, u, L, validi) {
    const V = new Set(validi || []), ok = [], no = [];
    let M = pulisci(m);
    for (const b of Array.isArray(L) ? L : []) { if (!V.has(b) || b === u) { no.push(b); continue; } const r = aggiungi(M, u, b, 1); if (r.ok) { M = r.m; ok.push(b); } else no.push(b); }
    return { ok, no };
  }
  // unione: per argomento vince la scelta più recente (anche una lista svuotata); i giri che ne nascessero si tolgono
  function unisci(a, b) {
    const A = pulisci(a), B = pulisci(b), c = { nuovi: 0, aggiornati: 0 };
    for (const [u, v] of Object.entries(B)) { if (!A[u]) { A[u] = v; c.nuovi++; } else if ((+v.ts || 0) > (+A[u].ts || 0)) { A[u] = v; c.aggiornati++; } }
    // dopo l'unione, un giro fra le due parti: si toglie il collegamento più recente
    for (const u of Object.keys(A)) for (const p of A[u].prima.slice()) { const altro = Object.assign({}, A, { [u]: { prima: A[u].prima.filter(x => x !== p), ts: A[u].ts } }); if (anello(altro, u, p)) A[u] = { prima: A[u].prima.filter(x => x !== p), ts: A[u].ts }; }
    return { basi: A, conti: c };
  }
  function unisciDaDove(a, b) { const A = pulisciDaDove(a); for (const [k, v] of Object.entries(pulisciDaDove(b))) if (!A[k] || (+v.ts || 0) > (+A[k].ts || 0)) A[k] = v; return A; }
  // le basi fragili di un argomento (livello: funzione uid → 'fragile'|…): quelle da ripassare prima di andare avanti
  function fragili(m, u, livello) { return catena(pulisci(m), u).filter(x => livello(x) === 'fragile'); }
  return { LIVELLI, pulisci, pulisciDaDove, catena, anello, aggiungi, togli, proposte, unisci, unisciDaDove, fragili };
});
