/* Il menu laterale, i dati che restano (st.menu, nel piano: copia dei dati e telefono): cose fissate, ultime cinque cose
   su cui hai lavorato, che cosa mostrare. Modulo puro (prove in test/notte01-albero.test.js); il disegno è in web/albero.js.
   { fissati: { codice: { mod, del? } }, recenti: [[codice, quando]], voti, conFissati, conRecenti, mod, breve?, aperte? }
   Il menu breve (1.0.15) è solo per chi comincia da zero. breve: { v: 1 breve | 0 tutto, mod }: 1 = messo dall'app a chi comincia,
   2 = chi aveva già dei dati (tutto, come prima), una data = scelto a mano. Fra due dispositivi vince il numero più alto: la scelta a mano
   batte tutto, e i dati di prima battono un inizio vuoto. aperte: quante volte hai aperto una pagina che il menu breve non mostra. */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.MENUSTATO = f(); })(typeof self !== 'undefined' ? self : this, function () {
  const ID = /^[\w:/.#-]{1,120}$/, MAX = 5, ogg = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
  function pulisci(m) {
    const x = ogg(m), o = { fissati: {}, recenti: [] };
    for (const [k, v] of Object.entries(ogg(x.fissati)).slice(0, 200)) if (ID.test(k) && +ogg(v).mod > 0) o.fissati[k] = +v.del ? { mod: +v.mod, del: 1 } : { mod: +v.mod };
    const visti = new Set();
    for (const r of (Array.isArray(x.recenti) ? x.recenti : []).filter(r => Array.isArray(r) && ID.test(r[0]) && +r[1] > 0).sort((a, b) => b[1] - a[1])) if (!visti.has(r[0]) && visti.size < MAX) { visti.add(r[0]); o.recenti.push([r[0], +r[1]]); }
    for (const k of ['voti', 'conFissati', 'conRecenti']) o[k] = x[k] !== false;
    o.mod = +x.mod || 0;
    if (x.breve && +ogg(x.breve).mod > 0) o.breve = { v: +x.breve.v ? 1 : 0, mod: +x.breve.mod };
    const A = {}; for (const [k, n] of Object.entries(ogg(x.aperte)).slice(0, 60)) if (ID.test(k) && +n > 0) A[k] = Math.min(2, Math.round(+n)); if (Object.keys(A).length) o.aperte = A;
    return o;
  }
  const fissato = (m, k) => { const v = ogg(ogg(m).fissati)[k]; return !!(v && !v.del); };
  const fissati = m => Object.entries(ogg(ogg(m).fissati)).filter(([, v]) => !v.del).sort((a, b) => a[1].mod - b[1].mod).map(x => x[0]);
  function fissa(m, k, si, ora) { const o = pulisci(m); if (ID.test(k)) o.fissati[k] = si ? { mod: ora || Date.now() } : { mod: ora || Date.now(), del: 1 }; return o; }
  function tocca(m, k, ora) { const o = pulisci(m); if (ID.test(k)) o.recenti = pulisci({ recenti: [[k, ora || Date.now()], ...o.recenti.filter(r => r[0] !== k)] }).recenti; return o; }
  // un codice che cambia (esame che diventa tirocinio): fissati e recenti lo seguono
  function rinomina(m, a, b) { const o = pulisci(m); if (o.fissati[a]) { o.fissati[b] = o.fissati[a]; delete o.fissati[a]; } o.recenti = o.recenti.map(r => (r[0] === a ? [b, r[1]] : r)); return o; }
  // due dispositivi: per ogni cosa fissata vince la scelta più recente, anche quella di toglierla; le ultime cinque insieme
  function unisci(a, b) {
    const x = pulisci(a), y = pulisci(b), o = pulisci(y.mod > x.mod ? Object.assign({}, x, { voti: y.voti, conFissati: y.conFissati, conRecenti: y.conRecenti, mod: y.mod }) : x);
    for (const [k, v] of Object.entries(y.fissati)) if (!o.fissati[k] || v.mod > o.fissati[k].mod) o.fissati[k] = v;
    o.recenti = pulisci({ recenti: x.recenti.concat(y.recenti) }).recenti;
    const B = [x.breve, y.breve].filter(Boolean).sort((p, q) => q.mod - p.mod || p.v - q.v)[0]; if (B) o.breve = B; else delete o.breve;
    const A = Object.assign({}, x.aperte); for (const [k, n] of Object.entries(y.aperte || {})) A[k] = Math.max(A[k] || 0, n); if (Object.keys(A).length) o.aperte = A;
    return o;
  }
  /* ---------- il menu breve ---------- */
  const DATI = ['cards', 'days', 'sedute', 'free', 'weak', 'lavori', 'exams'], pieno = v => !!v && typeof v === 'object' && Object.keys(v).length > 0;
  // qualcosa di studiato, scritto o creato: chi ce l'ha vede il menu di sempre
  const haDati = st => { const s = ogg(st); return DATI.some(k => pieno(s[k])) || ['scritti', 'schemi', 'tabelle', 'mano', 'aula'].some(k => pieno(ogg(s.miei)[k])); };
  const eBreve = m => !!(ogg(ogg(m).breve).v);
  // un piano senza la scelta: se ha dei dati, è di prima
  function diPrima(st) { const s = ogg(st); if (!ogg(s.menu).breve && haDati(s)) s.menu = Object.assign(pulisci(s.menu), { breve: { v: 0, mod: 2 } }); return s; }
  const comincia = m => { const o = pulisci(m); if (!o.breve) o.breve = { v: 1, mod: 1 }; return o; };
  const scegli = (m, si, ora) => { const o = pulisci(m); o.breve = { v: si ? 1 : 0, mod: ora || Date.now() }; if (si) delete o.aperte; return o; };
  const apre = (m, k) => { const o = pulisci(m); if (ID.test(k)) o.aperte = Object.assign({}, o.aperte, { [k]: Math.min(2, ((o.aperte || {})[k] || 0) + 1) }); return o; };
  const aggiunte = m => Object.entries(ogg(ogg(m).aperte)).filter(x => x[1] >= 2).map(x => x[0]);
  return { pulisci, fissato, fissati, fissa, tocca, rinomina, unisci, MAX, haDati, eBreve, diPrima, comincia, scegli, apre, aggiunte };
});
