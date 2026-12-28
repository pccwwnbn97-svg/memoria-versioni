/* «Le mie parole» (PLAN-11, punto 2): le parole che non conosci, salvate dal lettore con la frase, il file e la pagina.
   Prima provi tu («Che cosa pensi che voglia dire qui?»), poi la spieghi con parole tue. L'IA spiega solo se lo chiedi,
   e il suo testo resta in un campo a parte (ia), mai mescolato al tuo (mia).
   st.parole = { codice: { p, k, frasi: [{ t, path, nome, pag }], ex, uid, ipotesi, mia, origine, esempio, contrario, altra, ia, lingua, card, at, ts } }
   Una parola tolta resta come { via: data, ts }: dopo l'unione con il telefono non ricompare.
   La stessa parola nello stesso esame è una voce sola (le frasi si sommano); in due esami sono due voci che si vedono insieme.
   Modulo puro: si prova con require. */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.PAROLE = f(); })(typeof self !== 'undefined' ? self : this, function () {
  const ogg = x => (x && typeof x === 'object' && !Array.isArray(x)) ? x : {};
  const txt = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim().slice(0, n);
  const CAMPI = { ipotesi: 600, mia: 1500, origine: 400, esempio: 600, contrario: 200, altra: 400, ia: 2000, app: 600 };   // app: spiegazione già scritta nell'app (parole dei concorsi)
  const LINGUE = ['it', 'en', 'de', 'es', 'pt', 'fr'];
  // chiave di confronto: minuscole, senza segni intorno, accenti tenuti (perché ≠ perche)
  const chiave = p => String(p || '').normalize('NFC').toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '').replace(/\s+/g, ' ').slice(0, 80);
  function pulisciFrase(f) { const o = ogg(f), t = txt(o.t, 500); if (!t) return null; return { t, path: txt(o.path, 600), nome: txt(o.nome, 200), pag: Math.max(0, Math.round(+o.pag || 0)) }; }
  function pulisciVoce(v) {
    const o = ogg(v);
    if (+o.via > 0) return { via: +o.via, ts: Math.max(+o.ts || 0, +o.via) };
    const p = txt(o.p, 80), k = chiave(p); if (!k) return null;
    const r = { p, k, frasi: (Array.isArray(o.frasi) ? o.frasi : []).map(pulisciFrase).filter(Boolean).slice(0, 12), ex: txt(o.ex, 60), uid: txt(o.uid, 40), at: /^\d{4}-\d{2}-\d{2}$/.test(o.at || '') ? o.at : '', ts: +o.ts || 0 };
    for (const [c, n] of Object.entries(CAMPI)) { const t = txt(o[c], n); if (t) r[c] = t; }
    if (LINGUE.includes(o.lingua)) r.lingua = o.lingua;
    if (typeof o.card === 'string' && o.card) r.card = o.card.slice(0, 40);
    if (o.glossario) r.glossario = txt(o.glossario, 40);
    return r;
  }
  function pulisci(m) { const o = {}; for (const [id, v] of Object.entries(ogg(m)).slice(-5000)) { if (!/^[a-z0-9_-]{2,40}$/i.test(id)) continue; const x = pulisciVoce(v); if (x) o[id] = x; } return o; }
  const vive = m => Object.entries(ogg(m)).filter(([, v]) => v && !v.via);
  // la voce già salvata per questa parola in questo esame (o senza esame)
  const trova = (m, p, ex) => vive(m).find(([, v]) => v.k === chiave(p) && (v.ex || '') === (ex || '')) || null;
  /* salva(m, dati, id, ora) → { m, id, nuova }: se la parola c'è già nello stesso esame, aggiunge la frase (senza doppioni)
     e aggiorna solo i campi scritti; altrimenti una voce nuova */
  function salva(m, d, id, ora) {
    const M = Object.assign({}, ogg(m)), ts = ora || Date.now(), g = trova(M, d.p, d.ex);
    const f = pulisciFrase(d.frase || {});
    if (g) {
      const v = Object.assign({}, g[1]); v.frasi = (v.frasi || []).slice();
      if (f && !v.frasi.some(x => x.t === f.t && x.nome === f.nome)) v.frasi.push(f);
      for (const c of Object.keys(CAMPI).concat(['lingua', 'card'])) if (d[c] != null && String(d[c]).trim()) v[c] = d[c];
      v.ts = ts; M[g[0]] = pulisciVoce(v); return { m: M, id: g[0], nuova: false };
    }
    const v = pulisciVoce(Object.assign({}, d, { frasi: f ? [f] : [], ts }));
    if (!v) return { m: M, id: null, nuova: false };
    M[id] = v; return { m: M, id, nuova: true };
  }
  function cambia(m, id, campi, ora) { const M = Object.assign({}, ogg(m)); if (!M[id] || M[id].via) return M; M[id] = pulisciVoce(Object.assign({}, M[id], campi, { ts: ora || Date.now() })); return M; }
  function togli(m, id, ora) { const M = Object.assign({}, ogg(m)), t = ora || Date.now(); if (M[id]) M[id] = { via: t, ts: t }; return M; }
  // unione con il telefono o con una copia: voce per voce vince la modifica più recente; una voce tolta resta tolta
  function unisci(a, b) {
    const A = pulisci(a), B = pulisci(b), c = { nuovi: 0, aggiornati: 0 };
    for (const [id, v] of Object.entries(B)) {
      if (!A[id]) { A[id] = v; c.nuovi++; continue; }
      if ((+v.ts || 0) > (+A[id].ts || 0) || (v.via && !A[id].via && (+v.via) >= (+A[id].ts || 0))) { A[id] = v; c.aggiornati++; }
    }
    return { parole: A, conti: c };
  }
  // la raccolta: per parola, con le voci di ogni esame insieme; ricerca su parola, spiegazione e frasi; filtro per esame
  function raccolta(m, q, ex) {
    const s = chiave(q), L = vive(m).filter(([, v]) => (!ex || v.ex === ex) && (!s || v.k.includes(s) || chiave(v.mia).includes(s) || (v.frasi || []).some(f => chiave(f.t).includes(s))));
    const G = new Map();
    for (const [id, v] of L) { if (!G.has(v.k)) G.set(v.k, []); G.get(v.k).push(Object.assign({ id }, v)); }
    // una parola salvata in due materie si vede insieme anche col filtro per esame
    if (ex) for (const [id, v] of vive(m)) if (G.has(v.k) && v.ex !== ex && !G.get(v.k).some(x => x.id === id)) G.get(v.k).push(Object.assign({ id }, v));
    return [...G.entries()].sort((x, y) => x[0].localeCompare(y[0], 'it')).map(([k, voci]) => ({ k, p: voci[0].p, voci }));
  }
  // file spostato: la frase si ritrova con lo stesso nome del file in un'altra cartella
  function ritrova(f, elenco) {
    const L = Array.isArray(elenco) ? elenco : [];
    if (L.includes(f.path)) return f.path;
    const n = String(f.nome || '').toLowerCase(); if (!n) return '';
    const c = L.filter(p => String(p).split(/[\\/]/).pop().toLowerCase() === n);
    return c.length === 1 ? c[0] : '';
  }
  // flashcard: davanti la frase da cui viene la parola, dietro la tua spiegazione (mai quella dell'IA)
  function carta(v) {
    const f = (v.frasi || [])[0];
    return { q: (f ? '«' + f.t + '»\n\n' : '') + 'Che cosa vuol dire «' + v.p + '»' + (f ? ' qui' : '') + '?', a: v.mia || '' };
  }
  /* vocabolari controllati il 28/12/2026 (si aprono nel browser, l'app non li legge): Treccani per l'italiano
     (le parole con accenti non si aprono: si usa il Wikizionario), Wiktionary per inglese e spagnolo, Duden per il tedesco,
     Priberam per il portoghese, Larousse per il francese. */
  function vocabolario(p, lingua) {
    const w = String(p || '').trim(), e = encodeURIComponent(w), l = LINGUE.includes(lingua) ? lingua : 'it';
    if (!w) return null;
    if (l === 'it') return /[^\x00-\x7f]/.test(w) || /\s/.test(w) ? { nome: 'Wikizionario', url: 'https://it.wiktionary.org/wiki/' + e } : { nome: 'Treccani', url: 'https://www.treccani.it/vocabolario/' + encodeURIComponent(w.toLowerCase()) + '/' };
    if (l === 'en') return { nome: 'Wiktionary', url: 'https://en.wiktionary.org/wiki/' + encodeURIComponent(w.toLowerCase()) };
    if (l === 'es') return { nome: 'Wikcionario', url: 'https://es.wiktionary.org/wiki/' + encodeURIComponent(w.toLowerCase()) };
    if (l === 'de') return { nome: 'Duden', url: 'https://www.duden.de/rechtschreibung/' + e };
    if (l === 'pt') return { nome: 'Priberam', url: 'https://dicionario.priberam.org/' + encodeURIComponent(w.toLowerCase()) };
    return { nome: 'Larousse', url: 'https://www.larousse.fr/dictionnaires/francais/' + encodeURIComponent(w.toLowerCase()) };
  }
  // le parole salvate dentro un altro testo: posizioni [inizio, fine, codice] di parole intere, senza sovrapposizioni
  function inTesto(t, m) {
    const S = String(t || ''), V = vive(m), out = []; if (!S || !V.length) return out;
    const per = new Map(); for (const [id, v] of V) if (v.k.length >= 3 && !per.has(v.k)) per.set(v.k, id);
    const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const keys = [...per.keys()].sort((a, b) => b.length - a.length).slice(0, 400); if (!keys.length) return out;
    const re = new RegExp('(?<![\\p{L}\\p{N}])(' + keys.map(esc).join('|') + ')(?![\\p{L}\\p{N}])', 'giu');
    let x; while ((x = re.exec(S)) && out.length < 2000) out.push([x.index, x.index + x[0].length, per.get(chiave(x[0]))]);
    return out;
  }
  return { pulisci, pulisciVoce, salva, cambia, togli, unisci, raccolta, ritrova, carta, vocabolario, inTesto, chiave, trova, vive, CAMPI, LINGUE };
});
