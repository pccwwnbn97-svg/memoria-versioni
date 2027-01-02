/* «I miei lavori» (docs/STRUTTURA.md): l'elenco unico di quello che una persona produce nell'app, e le sue cartelle.
   I dati restano dove sono (lezioni, foglietti, flashcard, note…): qui c'è solo dove li hai messi. In più gli appunti scritti qui.
   st.miei = { cart: { id: { n, c, su, ex, ts } | { via, ts } },        cartelle: nome, colore, cartella che la contiene, esame ('' = fuori)
               posto: { lavoro: { c, l: [cartelle], ts } },             dove sta e dove compare anche, come collegamento
               scritti: { id: { n, testo, ex, uid, at, ts } | { via, ts } },
               schemi: { id: schema (web/schemi.js) | { via, ts } },
               tabelle: { id: tabella (web/tabelle.js) | { via, ts } },
               mano: { id: { n, ex, uid, carta, mis, at, ts } | { via, ts } }, i segni sono a parte (web/pennadati.js); ultima: cartella usata per ultima }
   Codici dei lavori: sc:<id> appunto, sk:<id> schema, tb:<id> tabella, am:<id> appunti a mano, rl:<id> «Sono a lezione» (web/auladati.js), lz: lezione, fg: tavolo di foglietti, mz:<esame> mazzo, nt:<percorso> note di un file,
   di:<progetto> diario, sm:<esame> simulazioni, me: meccanismo, nf: file salvato dalla chat o da una sessione.
   Modulo puro: si prova con require. */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(require('./schemi'), require('./foglio'), require('./tabelle')); else root.MIEI = f(root.SCHEMI, root.FOGLIO, root.TABELLE); })(typeof self !== 'undefined' ? self : this, function (SCH, FOG, TAB) {
  const ogg = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {}), S = (v, n) => String(v == null ? '' : v).slice(0, n);
  const ID = /^[a-z0-9]{4,24}$/, COL = /^#[0-9a-f]{6}$/i, D = /^\d{4}-\d{2}-\d{2}$/, MAXT = 200000;
  const TIPI = { sc: 'Appunto', sk: 'Schema', tb: 'Tabella', am: 'Appunti a mano', rl: 'Lezione registrata', lz: 'Lezione', fg: 'Foglietti', mz: 'Flashcard', nt: 'Note di lettura', di: 'Diario', sm: 'Simulazioni', me: 'Meccanismo', nf: 'Dalla chat e dalle sessioni' };
  const GRUPPI = { sc: 'Appunti', sk: 'Schemi', tb: 'Tabelle', lz: 'Lezioni', fg: 'Foglietti', mz: 'Flashcard', nt: 'Note di lettura', di: 'Diario', sm: 'Simulazioni', me: 'Meccanismi' };   // sottocartelle di «Memoria»; nf è già un file
  // un foglio (web/foglio.js): di che tipo è, il capitolo della tesi, i tratti scritti dall'IA
  const foglio = v => { const o = {}; if (['riassunto', 'nota', 'tesi'].includes(v.f)) o.f = v.f; if (v.cap) o.cap = S(v.cap, 40); const tb = (Array.isArray(v.tb) ? v.tb : []).filter(x => ID.test(x)).slice(0, 30); if (tb.length) o.tb = tb; const ia = FOG ? FOG.tratti(v.ia, S(v.testo, MAXT).length) : v.ia || []; if (ia.length) o.ia = ia; return o; };
  const vuoto = () => ({ cart: {}, posto: {}, scritti: {}, schemi: {}, tabelle: {}, mano: {}, aula: {}, ultima: '' });
  const via = v => (v && +v.via ? { via: +v.via, ts: +v.ts || +v.via } : null);
  function pulisci(M) {
    const A = ogg(M), o = vuoto();
    for (const [id, v] of Object.entries(ogg(A.cart)).slice(0, 1000)) if (ID.test(id) && v) o.cart[id] = via(v) || { n: S(v.n, 80).trim() || 'Cartella', c: COL.test(v.c || '') ? v.c : '', su: ID.test(v.su || '') ? v.su : '', ex: S(v.ex, 60), ts: +v.ts || 0 };
    // una cartella dentro se stessa (anche a giri lunghi) torna in cima
    for (const id of Object.keys(o.cart)) { const visti = new Set([id]); let x = o.cart[id]; while (x && x.su) { if (visti.has(x.su) || !o.cart[x.su] || o.cart[x.su].via) { x.su = ''; break; } visti.add(x.su); x = o.cart[x.su]; } }
    for (const [id, v] of Object.entries(ogg(A.posto)).slice(0, 20000)) if (/^[a-z]{2}:/.test(id) && id.length < 700 && v) o.posto[id] = { c: ID.test(v.c || '') ? v.c : '', l: [...new Set((Array.isArray(v.l) ? v.l : []).filter(x => ID.test(x)))].slice(0, 50), ts: +v.ts || 0 };
    for (const [id, v] of Object.entries(ogg(A.scritti)).slice(0, 5000)) if (ID.test(id) && v) o.scritti[id] = via(v) || { n: S(v.n, 160).trim() || 'Appunto', testo: S(v.testo, MAXT), ex: S(v.ex, 60), uid: S(v.uid, 20), at: D.test(v.at || '') ? v.at : '', ts: +v.ts || 0, ...foglio(v), ...(Array.isArray(v.all) && v.all.length ? { all: v.all.filter(x => x && x.p).slice(0, 200).map(x => ({ n: S(x.n, 200), p: S(x.p, 1000) })) } : {}) };
    for (const [id, v] of Object.entries(ogg(A.schemi)).slice(0, 2000)) if (ID.test(id) && v) o.schemi[id] = via(v) || (SCH ? SCH.pulisci(v) : v);
    for (const [id, v] of Object.entries(ogg(A.tabelle)).slice(0, 2000)) if (ID.test(id) && v) o.tabelle[id] = via(v) || (TAB ? TAB.pulisci(v) : v);
    for (const [id, v] of Object.entries(ogg(A.mano)).slice(0, 5000)) if (ID.test(id) && v) o.mano[id] = via(v) || { n: S(v.n, 160).trim() || 'Appunti a mano', ex: S(v.ex, 60), uid: S(v.uid, 20), carta: ['bianca', 'righe', 'quadretti', 'puntini'].includes(v.carta) ? v.carta : 'righe', mis: v.mis === 'lunga' ? 'lunga' : 'a4', at: D.test(v.at || '') ? v.at : '', ts: +v.ts || 0 };
    for (const [id, v] of Object.entries(ogg(A.aula)).slice(0, 5000)) if (ID.test(id) && v) o.aula[id] = via(v) || { n: S(v.n, 160).trim() || 'Lezione', ex: S(v.ex, 60), uid: S(v.uid, 20), at: D.test(v.at || '') ? v.at : '', ts: +v.ts || 0, dur: Math.max(0, +v.dur || 0), b: Math.max(0, +v.b || 0), ...(ID.test(v.mano || '') ? { mano: v.mano } : {}) };
    o.ultima = ID.test(A.ultima || '') ? A.ultima : ''; return o;
  }
  function unisci(a, b) {
    const x = pulisci(a), y = pulisci(b), conti = { nuovi: 0, aggiornati: 0 };
    for (const k of ['cart', 'posto', 'scritti', 'schemi', 'tabelle', 'mano', 'aula']) for (const [id, v] of Object.entries(y[k])) { const p = x[k][id]; if (!p) { x[k][id] = v; if (!v.via) conti.nuovi++; } else if (v.ts > p.ts) { x[k][id] = v; conti.aggiornati++; } }
    x.ultima = x.ultima || y.ultima; return { miei: pulisci(x), conti };
  }

  /* ---------- l'elenco: { id, tipo, n, ex, at, ts } ---------- */
  const giorno = ts => (+ts ? new Date(+ts).toISOString().slice(0, 10) : ''), base = p => String(p || '').split(/[\\/]/).pop();
  const max = (L, f) => L.reduce((m, x) => Math.max(m, +f(x) || 0), 0);
  function elenco(st, altro) {
    const o = [], A = ogg(altro), M = ogg(st.miei), padre = A.padre || (k => k), nome = A.nome || (k => k);
    const met = (id, n, ex, at, ts) => o.push({ id, tipo: id.slice(0, 2), n: S(n, 200) || TIPI[id.slice(0, 2)], ex: ex ? padre(ex) : '', at: at || giorno(ts), ts: +ts || 0 });
    for (const [id, v] of Object.entries(ogg(M.scritti))) if (v && !v.via) met('sc:' + id, v.n, v.ex, v.at, v.ts);
    for (const [id, v] of Object.entries(ogg(M.schemi))) if (v && !v.via && (v.L || []).length) met('sk:' + id, v.n, v.ex, v.at, v.ts);
    for (const [id, v] of Object.entries(ogg(M.tabelle))) if (v && !v.via && (!TAB || TAB.piena(v))) met('tb:' + id, v.n, v.ex, v.at, v.ts);
    for (const [id, v] of Object.entries(ogg(M.mano))) if (v && !v.via) met('am:' + id, v.n, v.ex, v.at, v.ts);
    for (const [id, v] of Object.entries(ogg(M.aula))) if (v && !v.via) met('rl:' + id, v.n, v.ex, v.at, v.ts);
    for (const [id, v] of Object.entries(ogg(st.lezioniMie))) if (v && !v.via) met('lz:' + id, v.titolo, v.ex, v.at, v.ts);
    const F = ogg(st.fogli), pieni = {}; for (const v of Object.values(ogg(F.f))) if (v && !v.via) (pieni[v.tav] = pieni[v.tav] || []).push(v);
    for (const [id, v] of Object.entries(ogg(F.t))) if (v && !v.via && pieni[id]) met('fg:' + id, v.nome, v.lav, '', max(pieni[id], x => x.ts));
    const C = {}; for (const c of Object.values(ogg(st.cards))) if (c && !c.del && c.q) { const k = c.ex ? padre(c.ex) : ''; (C[k] = C[k] || []).push(c); }
    for (const [k, L] of Object.entries(C)) met('mz:' + (k || 'senza'), k ? nome(k) : '', k, '', max(L, c => c.ts || c.mod || (D.test(c.at || '') ? Date.parse(c.at) : 0)));
    const N = {}; for (const n of Object.values(ogg(ogg(st.lettura).note))) if (n && n.path && !n.via && !n.del) (N[n.path] = N[n.path] || []).push(n);
    for (const [p, L] of Object.entries(N)) met('nt:' + p, base(p), L.map(n => n.ex).find(Boolean) || '', '', max(L, n => n.ts || n.mod || (D.test(n.at || '') ? Date.parse(n.at) : 0)));
    for (const [id, l] of Object.entries(ogg(st.lavori))) { const R = Object.values(ogg(ogg(l && l.dati).diario)).filter(x => x && x.testo && !x.via); if (l && !l.del && !l.via && R.length) met('di:' + id, l.n, id, R.map(x => x.d).sort().pop(), max(R, x => x.ts || x.mod)); }
    for (const [k, v] of Object.entries(ogg(st.proveEsame))) if (v && (v.sim || []).length) met('sm:' + k, nome(k), k, v.sim.map(x => x.d).sort().pop(), 0);
    for (const [id, v] of Object.entries(ogg(A.meccanismi))) if (v && v.q) met('me:' + id, v.q, '', v.at, 0);
    for (const f of A.file || []) if (f && f.name) o.push({ id: 'nf:' + (f.path || f.id), tipo: 'nf', n: f.name.replace(/^\d{4}-\d\d-\d\d - /, '').replace(/\.md$/i, ''), ex: f.ex || '', at: S(f.at, 10), ts: Date.parse(f.at) || 0, file: f });
    return o.sort((a, b) => String(b.at).localeCompare(String(a.at)) || b.ts - a.ts || a.n.localeCompare(b.n, 'it'));
  }

  /* ---------- le cartelle ---------- */
  const viva = (M, id) => { const c = ogg(M.cart)[id]; return c && !c.via ? c : null; };
  const figlie = (M, su, ex) => Object.entries(ogg(M.cart)).filter(([, c]) => c && !c.via && (su ? c.su === su : !c.su && (ex == null || c.ex === ex))).map(([id, c]) => Object.assign({ id }, c)).sort((a, b) => a.n.localeCompare(b.n, 'it', { numeric: true }));
  const postoDi = (M, id) => { const p = ogg(M.posto)[id] || {}; return { c: viva(M, p.c) ? p.c : '', l: (p.l || []).filter(x => x !== p.c && viva(M, x)) }; };
  const dentro = (M, cart, L) => L.filter(x => { const p = postoDi(M, x.id); return p.c === cart || p.l.includes(cart); });
  // senza cartella: quelli dell'esame che non stanno in nessuna
  const sparsi = (M, L) => L.filter(x => !postoDi(M, x.id).c);
  const strada = (M, id) => { const o = []; let c = viva(M, id), n = 0; while (c && n++ < 50) { o.unshift(c.n); c = viva(M, c.su); } return o.join(' › '); };
  function nuovaCartella(M, x, id, ora) { M.cart[id] = { n: S(x.n, 80).trim() || 'Cartella', c: COL.test(x.c || '') ? x.c : '', su: viva(M, x.su) ? x.su : '', ex: S(viva(M, x.su) ? M.cart[x.su].ex : x.ex, 60), ts: ora }; return id; }
  function spostaCartella(M, id, su, ora) { let c = viva(M, su), n = 0; if (id === su || !viva(M, id)) return false; while (c && n++ < 60) { if (c.su === id) return false; c = viva(M, c.su); } M.cart[id].su = viva(M, su) ? su : ''; M.cart[id].ts = ora; return true; }
  // togliere una cartella non toglie i lavori: tornano senza cartella. Le sottocartelle vanno via con lei
  function togliCartella(M, id, ora) { const L = [id]; for (let i = 0; i < L.length; i++) for (const [k, c] of Object.entries(M.cart)) if (c && !c.via && c.su === L[i]) L.push(k); for (const k of L) M.cart[k] = { via: ora, ts: ora }; if (L.includes(M.ultima)) M.ultima = ''; return L.length; }
  function metti(M, lav, cart, ora, anche) { const p = postoDi(M, lav); if (anche) { if (cart !== p.c && !p.l.includes(cart)) p.l.push(cart); } else { p.c = viva(M, cart) ? cart : ''; p.l = p.l.filter(x => x !== cart); if (p.c) M.ultima = p.c; } M.posto[lav] = { c: p.c, l: p.l, ts: ora }; }
  function togliDa(M, lav, cart, ora) { const p = postoDi(M, lav); M.posto[lav] = { c: p.c === cart ? '' : p.c, l: p.l.filter(x => x !== cart), ts: ora }; }

  /* ---------- il testo che va nel file, leggibile ovunque ---------- */
  const riga = t => String(t || '').replace(/[\t\r\n]+/g, ' ').trim();
  function testo(st, x, altro) {
    const id = x.id.slice(3), A = ogg(altro), padre = A.padre || (k => k), T = A.t || (s => s), capo = [x.n, ''];
    if (x.tipo === 'sc') return (ogg(ogg(st.miei).scritti)[id] || {}).testo || '';
    if (x.tipo === 'sk') return SCH ? SCH.testo(ogg(ogg(st.miei).schemi)[id] || {}) : '';
    if (x.tipo === 'tb') return TAB ? TAB.testo(ogg(ogg(st.miei).tabelle)[id] || {}, { virgola: A.virgola !== false, it: A.it !== false }) : '';
    if (x.tipo === 'lz') { const l = ogg(st.lezioniMie)[id] || {}; return capo.concat([l.testo || '', ''], (l.domande || []).length ? [T('Domande'), ...l.domande.map(d => '- ' + riga(d.q) + (d.a ? ' → ' + riga(d.a) : ''))] : []).join('\n').trim() + '\n'; }
    if (x.tipo === 'fg') { const F = ogg(st.fogli), f = Object.values(ogg(F.f)).filter(v => v && !v.via && v.tav === id).sort((a, b) => a.ord - b.ord), m = Object.entries(ogg(F.m)).filter(([, v]) => v && !v.via && v.tav === id).sort((a, b) => a[1].ord - b[1].ord), o = capo.slice(); for (const [mi, mv] of m.concat([['', { nome: T('Ancora sparsi') }]])) { const L = f.filter(v => v.m === mi || (!mi && !m.some(z => z[0] === v.m))); if (L.length) o.push(mv.nome, ...L.map(v => '- ' + riga(v.t) + (v.chi ? ' (' + v.chi + ')' : '')), ''); } return o.join('\n'); }
    if (x.tipo === 'mz') return Object.values(ogg(st.cards)).filter(c => c && !c.del && c.q && (c.ex ? padre(c.ex) : 'senza') === id).map(c => riga(c.q) + '\t' + riga(c.a)).join('\n') + '\n';
    if (x.tipo === 'nt') return capo.concat(Object.values(ogg(ogg(st.lettura).note)).filter(n => n && n.path === id && !n.via && !n.del).sort((a, b) => (a.pag || 0) - (b.pag || 0)).flatMap(n => [(n.pag ? T('Pagina') + ' ' + n.pag : '') + (n.a && n.a.exact ? (n.pag ? ': ' : '') + '«' + riga(n.a.exact) + '»' : ''), n.t || n.testo || '', ''])).filter((r, i, L) => r || L[i - 1]).join('\n');
    if (x.tipo === 'di') return capo.concat(Object.values(ogg(ogg((ogg(st.lavori)[id] || {}).dati).diario)).filter(r => r && r.testo && !r.via).sort((a, b) => String(a.d).localeCompare(String(b.d))).flatMap(r => [r.d || '', r.testo, ''])).join('\n');
    if (x.tipo === 'sm') return capo.concat(((ogg(st.proveEsame)[id] || {}).sim || []).map(s => `${s.d}\t${s.tot}/${s.max}`)).join('\n') + '\n';
    if (x.tipo === 'me') { const m = ogg(A.meccanismi)[id] || {}; return x.n + '\n\n' + piano(m.r) + '\n'; }
    return '';
  }
  // una struttura qualsiasi (la risposta di un meccanismo) in righe
  function piano(v, l) { l = l || 0; if (v == null || typeof v === 'boolean' || l > 5) return ''; if (typeof v !== 'object') return String(v); return Object.entries(v).map(([k, x]) => { const t = piano(x, l + 1); return t && (Array.isArray(v) ? '- ' + t : typeof x === 'object' ? k + '\n' + t : k + ': ' + t); }).filter(Boolean).join('\n'); }
  return { TIPI, GRUPPI, MAXT, vuoto, pulisci, unisci, elenco, viva, figlie, postoDi, dentro, sparsi, strada, nuovaCartella, spostaCartella, togliCartella, metti, togliDa, testo, piano };
});
