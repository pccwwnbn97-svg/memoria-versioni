/* Curiosi (PLAN-6, punto 8): da «Scopri» ai Percorsi. Modulo puro (prove con require: test/curioso.test.js).
   - migra(lab/scopri, piano): ogni percorso di prima diventa un Percorso (st.lavori), con le sue 5 tappe e le risposte date;
     il diario delle scoperte passa in st.scoperte (stessi codici). Si può ripetere: i codici nuovi restano in st.curioso.da.
     L'archivio lab/scopri non si cancella (giorni di fila compresi: non si mostrano più, ma restano).
   - tappe di un percorso (dati.tappe): { k, tipo: tappa|libro|video|link|file, t, url, nota, testo, fatto, domanda?: { d, o, g, r } }
     senza IA si scrivono a mano; con l'IA arrivano 5 tappe da correggere. Una domanda facoltativa per tappa.
   - scoperte: { t, d, data, mod, del? }: per il telefono vince la modifica più recente e una scoperta eliminata resta eliminata.
   - ricordo(scoperte, oggi): una scoperta salvata un mese, tre mesi o un anno fa («Tre mesi fa…»). */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(require('./lavori')); else root.CURIOSO = f(root.LAVORI); })(typeof self !== 'undefined' ? self : this, function (LV) {
  const D = /^\d{4}-\d{2}-\d{2}$/;
  const str = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').trim().slice(0, n);
  const ogg = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {};
  const TIPI = { tappa: 'Tappa', libro: 'Libro', video: 'Video', link: 'Link', file: 'File' };
  const RISORSE = ['libro', 'video', 'link', 'file'];
  const urlOk = u => /^https?:\/\/[^\s<>"]+$/i.test(String(u || ''));
  const kOk = k => /^[a-z0-9_-]{1,40}$/i.test(String(k || ''));
  let n = 0; const nuovoK = () => 's' + Date.now().toString(36).slice(-5) + (n++).toString(36) + Math.random().toString(36).slice(2, 5);

  function pulisciDomanda(q) {
    if (!q || !str(q.d, 300)) return null;
    const o = (Array.isArray(q.o) ? q.o : []).map(x => str(x, 200)).filter(Boolean).slice(0, 4);
    if (o.length < 2) return { d: str(q.d, 300), o: [], g: 0, r: null, aperta: true, risposta: str(q.risposta, 600) };
    const g = Math.max(0, Math.min(o.length - 1, +q.g || 0));
    return { d: str(q.d, 300), o, g, r: q.r == null || q.r === '' ? null : Math.max(0, Math.min(o.length - 1, +q.r)) };
  }
  function pulisciTappa(x) {
    if (!x || !str(x.t, 200)) return null;
    const o = { k: kOk(x.k) ? x.k : nuovoK(), tipo: TIPI[x.tipo] ? x.tipo : 'tappa', t: str(x.t, 200), fatto: !!x.fatto };
    if (urlOk(x.url)) o.url = String(x.url).slice(0, 600);
    for (const c of ['nota', 'testo', 'curiosita']) if (str(x[c], 3000)) o[c] = str(x[c], 3000);
    if (o.tipo === 'file' && str(x.percorso, 600)) o.percorso = str(x.percorso, 600);
    const q = pulisciDomanda(x.domanda); if (q) o.domanda = q;
    return o;
  }
  const pulisciTappe = L => (Array.isArray(L) ? L : []).map(pulisciTappa).filter(Boolean).slice(0, 200);

  // tappe dall'IA: 5 al massimo, ognuna con una domanda (facoltativa)
  const daIA = r => pulisciTappe((r && Array.isArray(r.tappe) ? r.tappe : []).slice(0, 5).map(t => ({
    tipo: 'tappa', t: t && t.titolo, testo: t && t.testo, curiosita: t && t.curiosita,
    domanda: t && t.domanda ? { d: t.domanda, o: t.opzioni, g: t.giusta } : null })));

  // il passaggio da lab/scopri
  function migra(vecchio, st, ora) {
    const V = ogg(vecchio), t = ora || Date.now(), conti = { percorsi: 0, scoperte: 0 };
    st.lavori = ogg(st.lavori); st.scoperte = ogg(st.scoperte);
    st.curioso = Object.assign({ da: {} }, ogg(st.curioso)); st.curioso.da = ogg(st.curioso.da);
    if (!st.curioso.interessi && Array.isArray(V.interessi) && V.interessi.length) st.curioso.interessi = V.interessi.map(x => str(x, 60)).filter(Boolean).slice(0, 24);
    if (!st.curioso.ambito && str(V.ambito, 120)) st.curioso.ambito = str(V.ambito, 120);
    for (const [k, p] of Object.entries(ogg(V.percorsi))) {
      if (!p || st.curioso.da[k]) continue;
      const tappe = (Array.isArray(p.tappe) ? p.tappe : []).map(x => pulisciTappa({ tipo: 'tappa', t: x && x.titolo, testo: x && x.testo, curiosita: x && x.curiosita, fatto: x && x.r != null,
        domanda: x && x.domanda ? { d: x.domanda, o: x.opzioni, g: x.g, r: x.r } : null })).filter(Boolean);
      const id = LV.crea(st.lavori, 'percorso', { n: str(p.titolo || p.tema, 120) || 'Percorso', stato: 'attivo' }, t);
      LV.cambia(st.lavori, id, { dati: { tappe, tema: str(p.tema, 200), cur: Math.max(0, +p.cur || 0) } }, t);
      st.curioso.da[k] = id; conti.percorsi++;
    }
    for (const [k, x] of Object.entries(ogg(V.diario))) {
      if (!x || !str(x.t, 600) || st.scoperte[k]) continue;
      st.scoperte[k] = { t: str(x.t, 600), d: str(x.d, 300), data: D.test(x.data || '') ? x.data : '', mod: t }; conti.scoperte++;
    }
    st.curioso.migrato = st.curioso.migrato || t;
    return conti;
  }
  function pulisciScoperte(S) {
    const o = {};
    for (const [k, x] of Object.entries(ogg(S)).slice(-3000)) {
      if (!kOk(k) || !x) continue;
      if (+x.del) { o[k] = { del: +x.del, mod: +x.mod || +x.del }; continue; }
      if (!str(x.t, 600)) continue;
      o[k] = { t: str(x.t, 600), d: str(x.d, 300), data: D.test(x.data || '') ? x.data : '', mod: +x.mod || 0 };
      if (str(x.spieg, 2000)) o[k].spieg = str(x.spieg, 2000);
      if (str(x.col, 80)) o[k].col = str(x.col, 80);
      if (/^https:\/\/[^\s<>"']{1,600}$/i.test(String(x.url || ''))) o[k].url = String(x.url);   // «Leggi anche»: la pagina salvata   // «Collega a…» un esame o un lavoro
    }
    return o;
  }
  // unione con il telefono: vince la modifica più recente (anche l'eliminazione, che ha la sua data)
  function unisciScoperte(a, b) {
    const A = pulisciScoperte(a), B = pulisciScoperte(b), c = { nuovi: 0, aggiornati: 0 };
    for (const [k, x] of Object.entries(B)) { if (!A[k]) { A[k] = x; c.nuovi++; } else if ((x.mod || 0) > (A[k].mod || 0)) { A[k] = x; c.aggiornati++; } }
    return { scoperte: A, conti: c };
  }
  const vive = S => Object.entries(ogg(S)).filter(([, x]) => x && !x.del).map(([k, x]) => Object.assign({ k }, x)).sort((p, q) => String(q.data).localeCompare(String(p.data)));
  // un ricordo per oggi: una scoperta di un mese, tre mesi o un anno fa (finestra di qualche giorno, la più vecchia vince)
  const FIN = [[365, 372, 'Un anno fa'], [90, 96, 'Tre mesi fa'], [30, 33, 'Un mese fa']];
  function ricordo(S, oggi) {
    const g = d => Math.round((new Date(oggi + 'T12:00') - new Date(d + 'T12:00')) / 864e5);
    for (const [a, b, quando] of FIN) { const x = vive(S).find(s => s.data && g(s.data) >= a && g(s.data) <= b); if (x) return { quando, x }; }
    return null;
  }
  return { TIPI, RISORSE, urlOk, nuovoK, pulisciTappa, pulisciTappe, pulisciDomanda, daIA, migra, pulisciScoperte, unisciScoperte, vive, ricordo };
});
