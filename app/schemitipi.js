/* I tipi pronti di schema (docs/STRUTTURA.md, «Schemi»): come si dispone da solo ogni tipo. Modulo puro, tranne pezzi di testo.
   Due famiglie di struttura:
   - GRAFO (mappa concettuale, schema a blocchi): conta chi è collegato con le frecce; le forme si mettono a strati.
   - le altre: conta «su» (da chi dipende una forma) e «o» (l'ordine fra sorelle). Le linee si rifanno da sole e sono segnate con «au»:
     conservano colore e parola che gli hai dato.
   disponi(s, mis) rimette tutto a posto e non sposta la prima forma. Immagini e disegni a mano restano dove sono.
   «Sblocca» toglie solo la disposizione automatica: prepara(s, tipo) dice se si può tornare, e che cosa cambierebbe. */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(require('./schemi')); else root.SCHEMITIPI = f(root.SCHEMI); })(typeof self !== 'undefined' ? self : this, function (SC) {
  const r1 = n => Math.round(n * 10) / 10, nodo = e => e.k === 'f' && e.f !== 'img' && e.f !== 'mano', con = (e, p) => Object.assign({}, e, p), T = t => (typeof window !== 'undefined' && window.I18N && window.I18N.t ? window.I18N.t(t) : t);
  const QUANDO = { libero: 'Da zero, senza regole.', conc: 'Idee collegate fra loro, con una parola su ogni freccia.', ment: 'Un tema al centro e i suoi rami: per raccogliere le idee.', bloc: 'Passi e decisioni, dall\'inizio alla fine.', tempo: 'Fatti in ordine, ognuno con la sua data.', albero: 'Una cosa che si divide in parti: classificazioni, gerarchie.', causa: 'Un effetto e le sue cause, raggruppate.', conf: 'Due o più cose a confronto, e che cosa hanno in comune.', ciclo: 'Passi che tornano al punto di partenza.', tab: 'Righe e colonne, per mettere in ordine.' };
  const GRAFO = new Set(['conc', 'bloc']), FILA = new Set(['tempo', 'ciclo']), DIR = new Set(['conc', 'bloc', 'albero', 'tempo']);
  const LARGO = { conc: 160, ment: 150, bloc: 170, tempo: 170, albero: 160, causa: 160, conf: 200, ciclo: 150, tab: 160 }, BASSO = { conc: 48, ment: 40, bloc: 54, tempo: 54, albero: 48, causa: 36, conf: 42, ciclo: 56, tab: 42 };
  const ord = (a, b) => (a.o == null ? 1e9 : a.o) - (b.o == null ? 1e9 : b.o);
  // misura di una forma: larga come dice il tipo, alta quanto chiede il testo
  function misura(e, tipo, mis) { const gr = (e.c && e.c.gr) || SC.GR, lun = e.f === 'testo' && e.t ? Math.max(...e.t.split('\n').map(r => (mis || SC.stima)(r, SC.car(e)))) + 12 : 1e9, w = Math.min(Math.max(50, lun), Math.round(LARGO[tipo] * Math.max(1, gr / 18)) * (e.f === 'rombo' ? 1.15 : 1)), h = e.f === 'cerchio' ? w * .7 : e.f === 'rombo' ? 84 : BASSO[tipo]; return SC.adatta(con(e, { w: r1(w), h }), mis); }

  /* ---------- la struttura ---------- */
  function figli(N) { const C = new Map(), R = [], M = new Map(N.map(e => [e.id, e])); for (const e of N) { if (e.su && M.has(e.su)) { if (!C.has(e.su)) C.set(e.su, []); C.get(e.su).push(e); } else R.push(e); } R.sort(ord); for (const v of C.values()) v.sort(ord); return { R, di: id => C.get(id) || [], tutti: N }; }
  // le linee automatiche: stesso codice, stesso stile e stessa parola di prima
  function linea(vecchie, id, da, a, piu, c) { const v = vecchie.get(id), o = Object.assign({ id, k: 'l', da, a, li: 'd', pu: 0, au: 1 }, piu); if (v) { if (v.c) o.c = v.c; if (v.t) o.t = v.t; } else if (c) o.c = c; return o; }

  /* ---------- disposizioni: dicono solo { id: [centro x, centro y] } ---------- */
  // posizioni volute, senza sovrapporsi e più vicine possibile a dove vorrebbero stare
  function affianca(voluti, larghi, sp) {
    const off = [0]; for (let i = 1; i < larghi.length; i++) off[i] = off[i - 1] + (larghi[i - 1] + larghi[i]) / 2 + sp; const B = [];
    voluti.forEach((v, i) => { B.push({ s: v - off[i], n: 1 }); while (B.length > 1 && B[B.length - 2].s / B[B.length - 2].n > B[B.length - 1].s / B[B.length - 1].n) { const b = B.pop(), a = B[B.length - 1]; a.s += b.s; a.n += b.n; } });
    const o = []; for (const b of B) for (let i = 0; i < b.n; i++) o.push(b.s / b.n + off[o.length]); return o;
  }
  // a strati (Sugiyama in piccolo): chi viene prima sta sopra; poi si riduce il numero di incroci
  function strati(N, E, or) {
    const idx = new Map(N.map((e, i) => [e.id, i])), V = N.map(() => []), P = N.map(() => []), W = e => (or ? e.h : e.w), Hh = e => (or ? e.w : e.h); for (const l of E) { const a = idx.get(l.da), b = idx.get(l.a); if (a != null && b != null) V[a].push(b); }
    const st = N.map(() => 0), indietro = new Set(), topo = [], entra = N.map(() => 0); for (const L of V) for (const b of L) entra[b]++;
    const giro = s => { const pila = [[s, 0]]; st[s] = 1; while (pila.length) { const q = pila[pila.length - 1]; if (q[1] < V[q[0]].length) { const b = V[q[0]][q[1]++]; if (st[b] === 1) indietro.add(q[0] + '>' + b); else if (!st[b]) { st[b] = 1; pila.push([b, 0]); } } else { st[q[0]] = 2; topo.unshift(q[0]); pila.pop(); } } };
    N.forEach((_, i) => { if (!entra[i] && !st[i]) giro(i); }); N.forEach((_, i) => { if (!st[i]) giro(i); });
    const liv = N.map(() => 0); for (const a of topo) for (const b of V[a]) if (!indietro.has(a + '>' + b)) { liv[b] = Math.max(liv[b], liv[a] + 1); P[b].push(a); }
    const F = V.map((L, a) => L.filter(b => !indietro.has(a + '>' + b))), S = []; topo.forEach(i => { (S[liv[i]] = S[liv[i]] || []).push(i); }); for (const r of S) r.sort((a, b) => ord(N[a], N[b]) || a - b);
    const incroci = Q => { let n = 0; const pos = []; Q.forEach(r => r.forEach((i, j) => { pos[i] = j; })); for (const r of Q) { const e = r.flatMap(a => F[a].filter(b => liv[b] === liv[a] + 1).map(b => [pos[a], pos[b]])); for (let i = 0; i < e.length; i++) for (let j = i + 1; j < e.length; j++) if ((e[i][0] - e[j][0]) * (e[i][1] - e[j][1]) < 0) n++; } return n; };
    let best = S.map(r => r.slice()), nb = incroci(best); if (nb && N.length < 400) { let Q = best.map(r => r.slice()); for (let g = 0; g < 8 && nb; g++) { const pos = []; Q.forEach(r => r.forEach((i, j) => { pos[i] = j; })); const su = g % 2 === 0, vicini = su ? P : F; for (const r of su ? Q : [...Q].reverse()) { const b = new Map(r.map(i => [i, vicini[i].length ? vicini[i].reduce((s, z) => s + pos[z], 0) / vicini[i].length : pos[i]])); r.sort((x, y) => b.get(x) - b.get(y)); r.forEach((i, j) => { pos[i] = j; }); } const n = incroci(Q); if (n < nb) { nb = n; best = Q.map(r => r.slice()); } } }
    const x = []; best.forEach(r => { const a = affianca(r.map(() => 0), r.map(i => W(N[i])), 40), m = (a[0] + a[a.length - 1]) / 2; r.forEach((i, j) => { x[i] = a[j] - m; }); });
    for (let g = 0; g < 6; g++) for (const r of g % 2 ? [...best].reverse() : best) { const vic = g % 2 ? F : P, a = affianca(r.map(i => (vic[i].length ? vic[i].reduce((s, z) => s + x[z], 0) / vic[i].length : x[i])), r.map(i => W(N[i])), 40); r.forEach((i, j) => { x[i] = a[j]; }); }
    const o = new Map(); let y = 0; for (const r of best) { const h = Math.max(...r.map(i => Hh(N[i]))); for (const i of r) o.set(N[i].id, or ? [y + h / 2, x[i]] : [x[i], y + h / 2]); y += h + 70; } return { P: o, liv: new Map(N.map((e, i) => [e.id, liv[i]])) };
  }
  // un albero: ogni ramo prende lo spazio dei suoi, chi sta sopra sta al centro
  function ramo(e, K, or, sp, salto) {
    const A = or ? e.h : e.w, D = or ? e.w : e.h, C = K(e.id).map(c => ramo(c, K, or, sp, salto)), tot = C.reduce((n, c) => n + c.A, 0) + Math.max(0, C.length - 1) * sp, o = { A: Math.max(A, tot), P: [] }; let a = (o.A - tot) / 2;
    const cen = []; for (const c of C) { for (const [id, x, y] of c.P) o.P.push([id, a + x, D + salto + y]); cen.push(a + c.c); a += c.A + sp; } o.c = C.length ? (cen[0] + cen[cen.length - 1]) / 2 : o.A / 2; if (o.c - A / 2 < 0) { const d = A / 2 - o.c; o.P.forEach(p => { p[1] += d; }); o.c += d; o.A += d; } o.A = Math.max(o.A, o.c + A / 2); o.P.push([e.id, o.c, D / 2]); return o;
  }

  const TIPI = {
    conc(N, x) { return grafo(N, x, 'd'); }, bloc(N, x) { return grafo(N, x, 'a'); },
    albero(N, x) { const K = figli(N), or = x.s.dir, P = new Map(), L = []; let a = 0; for (const r of K.R) { const q = ramo(r, K.di, or, 24, 56); for (const [id, u, v] of q.P) P.set(id, or ? [v, a + u] : [a + u, v]); a += q.A + 60; } for (const e of N) if (x.M.has(e.su)) L.push(linea(x.V, 'z' + e.id, e.su, e.id, { li: 'a', vs: or ? 'o' : 'v' })); return { P, L }; },
    ment(N, x) {
      const K = figli(una(N)), r = K.R[0], P = new Map([[r.id, [0, 0]]]), L = [], C = K.di(r.id), M = C.map(c => ramo(c, K.di, 1, 14, 60)), tot = M.reduce((n, m) => n + m.A + 26, 0); let n = 0, dx = [], sx = []; C.forEach((c, i) => { if (n < tot / 2 || !dx.length) { dx.push(M[i]); n += M[i].A + 26; } else sx.push(M[i]); });
      for (const [Q, s] of [[dx, 1], [sx, -1]]) { let a = -(Q.reduce((z, m) => z + m.A, 0) + Math.max(0, Q.length - 1) * 26) / 2; for (const m of Q) { for (const [id, u, v] of m.P) P.set(id, [s * (r.w / 2 + 70 + v), a + u]); a += m.A + 26; } }
      for (const e of K.tutti) if (e.su) L.push(linea(x.V, 'z' + e.id, e.su, e.id, { li: 'c', vs: 'o' }, { s: e.su === r.id ? 2.6 : 1.8, ...(e.c && /^p\d$/.test(e.c.f || '') ? { b: e.c.f } : {}) })); return { P, L, N: K.tutti };
    },
    tempo(N, x) { const Q = [...N].sort(ord), v = x.s.dir, P = new Map(), L = []; let a = 0; Q.forEach((e, i) => { const su = i % 2 ? 1 : -1, d = (v ? e.w : e.h) / 2 + 36, c = v ? i * 84 : i * 104; P.set(e.id, v ? [su * d, c] : [c, su * d]); L.push(linea(x.V, 'z' + e.id, e.id, v ? [0, c] : [c, 0], { pu: 0 }, { tr: 2 })); a = c; }); if (Q.length) L.unshift(linea(x.V, 'zasse', v ? [0, -60] : [-110, 0], v ? [0, a + 60] : [a + 120, 0], { pu: 1 }, { s: 3, b: 'p1' })); return { P, L }; },
    ciclo(N, x) { const Q = [...N].sort(ord), n = Q.length, P = new Map(), L = [], lato = Math.max(...Q.map(e => Math.hypot(e.w, e.h))) + 46, R = n < 2 ? 0 : n === 2 ? lato * .7 : Math.max(120, lato / (2 * Math.sin(Math.PI / n))); Q.forEach((e, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; P.set(e.id, n === 2 ? [i ? R : -R, 0] : [Math.cos(a) * R, Math.sin(a) * R]); if (n > 1) L.push(linea(x.V, 'z' + e.id, e.id, Q[(i + 1) % n].id, { pu: 1 }, { s: 2.2 })); }); return { P, L }; },
    causa(N, x) {   // la lisca di pesce: l'effetto a destra, i gruppi di cause sopra e sotto
      const K = figli(una(N)), r = K.R[0], P = new Map([[r.id, [0, 0]]]), L = [], C = K.di(r.id); let px = -r.w / 2 - 60; const tutti = id => K.di(id).flatMap(e => [e, ...tutti(e.id)]);
      for (let i = 0; i < C.length; i += 2) { let larg = 0; const qui = C.slice(i, i + 2).map((c, j) => { const F = tutti(c.id), alto = F.reduce((n, e) => n + e.h + 12, 0) + 56, inc = alto * .35; larg = Math.max(larg, LARGO.causa + 30 + inc + 30, c.w + 20); return { c, F, alto, inc, su: j ? 1 : -1 }; });
        for (const q of qui) { const X = px, cima = [X - q.inc, q.su * (q.alto + q.c.h / 2)]; P.set(q.c.id, cima); L.push(linea(x.V, 'z' + q.c.id, q.c.id, [r1(X), 0], { pu: 0 }, { s: 2.4, ...(q.c.c && /^p\d$/.test(q.c.c.f || '') ? { b: q.c.c.f } : {}) })); let y = 34; for (const e of q.F) { const yy = q.su * (y + e.h / 2), rx = X - q.inc * (y + e.h / 2) / (q.alto + q.c.h / 2); P.set(e.id, [rx - 22 - e.w / 2, yy]); L.push(linea(x.V, 'z' + e.id, e.id, [r1(rx), r1(yy)], { pu: 1 }, { s: 1.4 })); y += e.h + 12; } } px -= larg + 20; }
      L.unshift(linea(x.V, 'zasse', [r1(Math.min(px + 20, -r.w / 2 - 120)), 0], r.id, { pu: 1 }, { s: 3.4 })); return { P, L, N: K.tutti };
    },
    conf(N, x) {
      const K = figli(N), P = new Map(), cose = K.R.filter(e => !e.com), com = K.R.find(e => e.com); let R = K.R, cam = new Map();
      if (x.s.cer && cose.length === 2) { const righe = e => (e ? K.di(e.id) : []), alte = e => righe(e).reduce((n, c) => n + c.h + 10, 0), D = Math.max(420, ...cose.map(e => alte(e) + 230), alte(com) * 1.25 + 230), d = D * .6, cx = [0, d];
        cose.forEach((e, i) => { cam.set(e.id, con(e, { f: 'cerchio', la: 1, w: D, h: D })); P.set(e.id, [cx[i], 0]); }); const zone = [[cose[0], -D * .2], [com, d / 2], [cose[1], d + D * .2]]; if (com) { cam.set(com.id, misura(con(com, { f: 'testo', c: { gra: 1 } }), 'conf', x.mis)); P.set(com.id, [d / 2, -D * .5 * .62]); }
        for (const [e, X] of zone) { let y = -alte(e) / 2 + 14; for (const c of righe(e)) { const w = Math.min(c.w, D * .36), q = SC.adatta(con(c, { w, h: BASSO.conf }), x.mis); cam.set(c.id, q); P.set(c.id, [X, y + q.h / 2]); y += q.h + 10; } } return { P, L: [], cam, dietro: new Set(cose.map(e => e.id)) }; }
      let X = 0; for (const e of R) { const m = e.la || e.f === 'testo' && e.com ? misura((({ la, ...r }) => r)(con(e, Object.assign({ f: 'rett' }, e.com ? { c: { f: 'p8', gra: 1 } } : {}))), 'conf', x.mis) : e; if (m !== e) cam.set(e.id, m); P.set(e.id, [X + 100, m.h / 2]); let y = Math.max(...R.map(z => z.la ? 42 : z.h), m.h) + 14; for (const c of K.di(e.id)) { P.set(c.id, [X + 100, y + c.h / 2]); y += c.h + 10; } X += 224; } return { P, L: [], cam };
    },
    tab(N, x) {
      const K = figli(N), P = new Map(), cam = new Map(), righe = K.R.map(r => [r, ...K.di(r.id)]), L = []; let y = 0;
      for (const r of righe) { const h = Math.max(...r.map(e => e.h)); r.forEach((e, j) => { cam.set(e.id, con(e, { h, w: LARGO.tab })); P.set(e.id, [LARGO.tab * (j + .5), y + h / 2]); }); y += h; } return { P, L, cam };
    }
  };
  function grafo(N, x, li) { const E = x.s.L.filter(l => l.k === 'l' && x.M.has(l.da) && x.M.has(l.a)), or = x.s.dir, g = strati(N, E, or), P = g.P, L = new Map(); for (const l of E) { const d = g.liv.get(l.a) - g.liv.get(l.da), vs = d > 0 ? (or ? 'o' : 'v') : d === 0 ? (or ? 'v' : 'o') : 'r', n = con(l, { vs, li: d < 0 ? 'c' : l.li === 'c' && l.vs === 'r' ? li : l.li }); delete n.au; L.set(l.id, n); } return { P, L: [], frecce: L }; }
  // una radice sola: le altre vanno sotto la prima
  function una(N) { const K = figli(N), r = K.R[0], o = N.map(e => (!K.R.includes(e) || e === r ? e : con(e, { su: r.id, o: 1e6 + K.R.indexOf(e) }))); return o; }

  function disponi(s, mis) {
    const f = TIPI[s.tipo]; if (!f) return s.L; let N = s.L.filter(nodo); if (!N.length) return s.L.filter(e => !e.au);
    // «1914: scoppia la guerra» nella linea del tempo: la data si mette da sola al suo posto
    if (s.tipo === 'tempo') N = N.map(e => { const m = !e.d && /^(\d{1,4}[^:\n]{0,20}|[IVXLC]+ sec[^:\n]{0,16}):\s*(\S[\s\S]*)$/.exec(e.t || ''); return m ? con(e, { d: m[1].trim(), t: m[2] }) : e; });
    N = N.map(e => (e.la ? e : misura(e, s.tipo, mis))); const prima = N[0], S2 = Object.assign({}, s, { L: s.L }), x = { s: S2, mis, M: new Map(N.map(e => [e.id, e])), V: new Map(s.L.filter(e => e.k === 'l' && e.au).map(e => [e.id, e])) }, r = f(N, x);
    const F = new Map((r.N || N).map(e => [e.id, (r.cam && r.cam.get(e.id)) || e])), a = F.get(prima.id), pa = r.P.get(prima.id), v = s.L.find(e => e.id === prima.id), dx = r1(v.x + v.w / 2 - pa[0]), dy = r1(v.y + (s.tipo === 'tab' || s.tipo === 'conf' ? 0 : v.h / 2) - (s.tipo === 'tab' || s.tipo === 'conf' ? pa[1] - a.h / 2 : pa[1]));
    for (const [id, e] of F) { const p = r.P.get(id); if (p) F.set(id, con(e, { x: r1(p[0] + dx - e.w / 2), y: r1(p[1] + dy - e.h / 2) })); }
    const sp = p => (Array.isArray(p) ? [r1(p[0] + dx), r1(p[1] + dy)] : p), L = r.L.map(l => con(l, { da: sp(l.da), a: sp(l.a) })), o = []; if (r.dietro) for (const id of r.dietro) o.push(F.get(id)); for (const e of s.L) { if (e.k === 'l') { if (e.au && !r.frecce) continue; o.push((r.frecce && r.frecce.get(e.id)) || e); } else if (!(r.dietro && r.dietro.has(e.id))) o.push(F.get(e.id) || e); } return L.concat(o);
  }

  /* ---------- aggiungere, spostare, togliere ---------- */
  const COL = ['p1', 'p3', 'p4', 'p5', 'p6', 'p7', 'p2', 'p8'], sorelle = (L, e) => L.filter(x => nodo(x) && (x.su || '') === (e.su || '')).sort(ord), rinumera = (L, Q) => { const M = new Map(Q.map((e, i) => [e.id, i])); return L.map(e => (M.has(e.id) && e.o !== M.get(e.id) ? con(e, { o: M.get(e.id) }) : e)); };
  const sotto = (L, id, su) => { const M = new Map(L.map(e => [e.id, e])); let e = M.get(su), n = 0; while (e && n++ < 3000) { if (e.id === id) return true; e = M.get(e.su); } return false; };
  const profondo = (L, e) => { const M = new Map(L.map(x => [x.id, x])); let n = 0; while (e && e.su && M.has(e.su) && n < 50) { e = M.get(e.su); n++; } return n; };
  function vesti(L, tipo, n) {   // l'aspetto di una forma nuova
    const p = n.su && L.find(e => e.id === n.su), liv = p ? profondo(L, p) + 1 : 0, c = {}; if (tipo === 'ment') { if (!liv) Object.assign(c, { f: 'p1', gra: 1, gr: 18 }); else c.f = liv === 1 ? COL[L.filter(e => e.su === n.su).length % 8] : (p.c && p.c.f) || ''; n.f = liv > 1 ? 'testo' : 'tondo'; if (liv > 1) delete c.f; if (liv > 1 && p.c && p.c.b) c.b = p.c.b; }
    else if (tipo === 'albero') { c.f = ['p1', 'p3', 'p4', 'p8'][Math.min(3, liv)]; if (!liv) c.gra = 1; n.f = 'tondo'; } else if (tipo === 'causa') { if (!liv) Object.assign(c, { f: 'p2', gra: 1 }); else if (liv === 1) Object.assign(c, { f: COL[(L.filter(e => e.su === n.su).length + 1) % 8], gra: 1 }); n.f = liv > 1 ? 'testo' : 'tondo'; } else if (tipo === 'conf') { if (!liv) Object.assign(c, { f: COL[L.filter(e => nodo(e) && !e.su).length % 8], gra: 1 }); n.f = 'rett'; }
    else if (tipo === 'tempo' || tipo === 'ciclo') { c.f = COL[L.filter(nodo).length % 8]; n.f = 'tondo'; } else if (tipo === 'conc') { n.f = 'tondo'; if (!L.some(nodo)) Object.assign(c, { f: 'p1', gra: 1 }); } else if (tipo === 'bloc') { n.f = n.f || 'rett'; if (!L.some(nodo)) c.f = 'p1'; } else if (tipo === 'tab') n.f = 'rett';
    for (const k in c) if (!c[k]) delete c[k]; if (Object.keys(c).length) n.c = c; else delete n.c; if (tipo === 'tab') n.c = Object.assign(!n.o && !n.su || n.testa ? { f: 'p1', gra: 1 } : {}, { an: 0 }); delete n.testa; return n;
  }
  const arco = (tipo, nid, da, a, t) => Object.assign({ id: nid(), k: 'l', da, a, li: tipo === 'bloc' ? 'a' : 'd', pu: 1 }, t ? { t } : {});
  // la prossima forma: Invio = sorella, Tab = figlia. Dice { L, id } oppure { vai: id } se la casella c'è già
  function cresce(s, da, figlia, nid, f) {
    const L = s.L, e = L.find(x => x.id === da), t = s.tipo, id = nid(); if (!e || !nodo(e)) return null; const nuovo = p => vesti(L, t, Object.assign({ id, k: 'f', f: f || (t === 'bloc' ? 'rett' : 'tondo'), x: e.x, y: e.y, w: LARGO[t], h: BASSO[t] }, p));
    if (GRAFO.has(t)) { const su = figlia ? da : (L.find(l => l.k === 'l' && l.a === da && typeof l.da === 'string') || {}).da, n = nuovo({ o: (e.o || 0) + .5 }); if (!f && e.f !== 'rombo') n.f = t === 'conc' ? e.f : 'rett'; if (t === 'conc' && su) { let k = 1, x = su, q; while (k < 4 && (q = L.find(l => l.k === 'l' && l.a === x && typeof l.da === 'string'))) { x = q.da; k++; } if (k < 3) n.c = { f: k === 1 ? 'p3' : 'p4' }; } const L2 = L.concat([n]); if (su) { const p = L.find(x => x.id === su), usate = L.filter(l => l.k === 'l' && l.da === su).length; L2.push(arco(t, nid, su, id, p.f === 'rombo' && usate < 2 ? [T('Sì'), T('No')][usate] : '')); } return { L: L2, id }; }
    if (t === 'tab') { const r = e.su ? L.find(x => x.id === e.su) : e, K = figli(L.filter(nodo)), R = K.R, righe = R.map(z => [z, ...K.di(z.id)]), i = R.indexOf(r), j = righe[i].indexOf(e), col = righe[0].length; if (figlia) { if (j + 1 < righe[i].length) return { vai: righe[i][j + 1].id }; if (!i) { let Q = L; righe.forEach((z, q) => { const c = vesti(Q, t, { id: q ? nid() : id, k: 'f', f: 'rett', su: z[0].id, o: col, x: 0, y: 0, w: LARGO.tab, h: BASSO.tab, testa: q === 0 }); Q = Q.concat([c]); }); return { L: Q, id }; } if (righe[i + 1]) return { vai: righe[i + 1][0].id }; }
      const n = []; for (let q = 0; q < col; q++) n.push(vesti(L, t, Object.assign({ id: q ? nid() : id, k: 'f', f: 'rett', x: 0, y: 0, w: LARGO.tab, h: BASSO.tab, o: q || i + 1.5 }, q ? { su: id } : {}))); n[0].c = { an: 0 }; const L2 = rinumera(L.concat(n), [...R, n[0]].sort(ord).sort((a, b) => (a === n[0] ? i + .5 : R.indexOf(a)) - (b === n[0] ? i + .5 : R.indexOf(b)))); return { L: L2, id }; }
    const radice = !e.su; let su; if (FILA.has(t)) su = ''; else if (t === 'conf') su = figlia || !radice ? (radice ? da : e.su) : ''; else if (t === 'causa') su = figlia && profondo(L, e) < 2 ? da : radice ? da : e.su; else su = figlia || (radice && t === 'ment') ? da : e.su || ''; const come = su === (e.su || ''), n = nuovo(Object.assign(su ? { su } : {}, { o: 0 })); const Q = sorelle(L, { su }), at = come ? Q.findIndex(x => x.id === da) + 1 : Q.length; Q.splice(at, 0, n); return { L: rinumera(L.concat([n]), Q), id };
  }
  function aggiungi(A, da, figlia, _n, o) { const r = cresce(A.s, da, figlia, o.nid); if (!r) return null; if (r.vai) { A.sel = new Set([r.vai]); o.scrivi(r.vai); return r.vai; } o.fai(r.L, { sel: [r.id] }); o.scrivi(r.id); return r.id; }
  // un clic sul foglio o uno strumento: dipende dalla forma scelta, se ce n'è una
  function nuova(A, f, x, y, o) { const S = A.s.L.filter(e => A.sel.has(e.id) && nodo(e)), da = S[0] || null, N = A.s.L.filter(nodo); if (!N.length) { const n = vesti([], A.s.tipo, { id: o.nid(), k: 'f', f: f || 'tondo', x: x - 80, y: y - 30, w: 160, h: 50, o: 0 }); if (GRAFO.has(A.s.tipo) && f) n.f = f; o.fai(A.s.L.concat([n]), { sel: [n.id] }); return n.id; } const r = cresce(A.s, (da || (FILA.has(A.s.tipo) ? [...N].sort(ord).pop() : N[0])).id, true, o.nid, GRAFO.has(A.s.tipo) ? f : ''); if (!r) return null; if (r.vai) { A.sel = new Set([r.vai]); return r.vai; } o.fai(r.L, { sel: [r.id] }); return r.id; }
  // trascinata sopra un'altra: diventa sua; lasciata altrove: cambia posto fra le sorelle
  function trascina(s, ids, su, L0) {
    const L = L0, M = new Map(s.L.map(e => [e.id, e])), Q = L.filter(e => ids.has(e.id) && nodo(e)); if (!Q.length) return L0.map(e => (ids.has(e.id) && !nodo(e) ? M.get(e.id) : e)); const t = s.tipo;
    if (su && !FILA.has(t) && t !== 'tab') { const p = L.find(e => e.id === su); if (!p || !nodo(p)) return L0; if (GRAFO.has(t)) { let o = L; for (const e of Q) { const v = o.filter(l => l.k === 'l' && l.a === e.id && typeof l.da === 'string'); if (v.some(l => l.da === su)) continue; if (v.length) o = o.map(l => (l === v[0] ? con(l, { da: su }) : l)); else o = o.concat([arco(t, () => 'z' + e.id + 'g', su, e.id)]); } return o; }
      let o = L; const dest = t === 'conf' && p.su ? p.su : t === 'causa' && profondo(L, p) > 1 ? p.su : su; for (const e of Q) { if (e.id === dest || sotto(o, e.id, dest) || (t === 'conf' && !e.su)) continue; o = o.map(x => (x.id === e.id ? con(x, { su: dest, o: 1e5 }) : x)); o = rinumera(o, sorelle(o, { su: dest })); } return o; }
    const e = Q[0], S = sorelle(L, e), c = x => { const q = M.get(x.id), a = SC.cen(q); if (t === 'ciclo') { const C = S.map(z => SC.cen(L.find(w => w.id === z.id))), mx = C.reduce((n, z) => n + z[0], 0) / C.length, my = C.reduce((n, z) => n + z[1], 0) / C.length; return (Math.atan2(a[1] - my, a[0] - mx) + Math.PI * 2.5 + .001) % (Math.PI * 2); } const vert = t === 'ment' || t === 'causa' ? true : t === 'conf' ? !!e.su : t === 'tab' ? !e.su : !!s.dir; return vert ? a[1] : a[0]; };
    if (t === 'tab' && !e.su && S[0].id === e.id) return L0; const pos = new Map(S.map(x => [x.id, c(x)])); return rinumera(L, [...S].sort((a, b) => pos.get(a.id) - pos.get(b.id)));
  }
  function ordina(s, id, k) { const e = s.L.find(x => x.id === id); if (!e || !nodo(e)) return null; const S = sorelle(s.L, e), i = S.findIndex(x => x.id === id), j = i + (k === 'ArrowLeft' || k === 'ArrowUp' ? -1 : 1); if (j < 0 || j >= S.length) return null; [S[i], S[j]] = [S[j], S[i]]; return rinumera(s.L, S); }
  function lega(s, da, a, nid, pu) { const L = s.L; if (GRAFO.has(s.tipo)) { if (L.some(l => l.k === 'l' && l.da === da && l.a === a)) return null; const l = con(arco(s.tipo, nid, da, a), { pu }); return { L: L.concat([l]), id: l.id }; } if (FILA.has(s.tipo) || s.tipo === 'tab' || sotto(L, a, da)) return null; if (s.tipo === 'conf' && (!L.find(e => e.id === a).su || L.find(e => e.id === da).su)) return null; const o = L.map(e => (e.id === a ? con(e, { su: da, o: 1e5 }) : e)); return { L: rinumera(o, sorelle(o, { su: da })), id: a }; }
  // in una tabella: la prima casella toglie la riga, quella in alto la colonna, le altre si svuotano
  function togli(s, ids) {
    if (s.tipo !== 'tab') return SC.togli(s.L, ids); const K = figli(s.L.filter(nodo)), R = K.R.map(z => [z, ...K.di(z.id)]), via = new Set(), vuota = new Set(); R.forEach((r, i) => r.forEach((e, j) => { if (!ids.has(e.id)) return; if (i && !j) r.forEach(x => via.add(x.id)); else if (!i && j) R.forEach(q => q[j] && via.add(q[j].id)); else vuota.add(e.id); }));
    for (const e of s.L) if (ids.has(e.id) && !nodo(e)) via.add(e.id); return s.L.filter(e => !via.has(e.id)).map(e => (vuota.has(e.id) ? (({ t, ...r }) => r)(e) : e));
  }

  /* ---------- tornare alla disposizione automatica, o cambiare tipo ---------- */
  // { s, sole: forme senza collegamento, ferme: immagini e disegni che restano dove sono, tolte: frecce che non si possono tenere }
  function prepara(s, tipo, nid) {
    tipo = tipo || s.tipo; const M = new Map(s.L.filter(nodo).map(e => [e.id, e])); let L = s.L.map(e => e), sole = 0, tolte = 0; const fre = L.filter(l => l.k === 'l' && M.has(l.da) && M.has(l.a)), pulite = L.filter(e => !(e.k === 'l' && e.au));
    if (GRAFO.has(tipo)) { L = pulite.slice(); const ha = new Set(fre.filter(l => !l.au).map(l => l.da + '>' + l.a)); for (const l of fre) if (l.au && !ha.has(l.da + '>' + l.a)) { const { au, vs, ...r } = l; L.push(Object.assign(r, { id: nid(), pu: 1, li: tipo === 'bloc' ? 'a' : 'd' })); ha.add(l.da + '>' + l.a); } for (const e of M.values()) if (e.su && M.has(e.su) && !ha.has(e.su + '>' + e.id)) { L.push(arco(tipo, nid, e.su, e.id)); ha.add(e.su + '>' + e.id); } L = L.map(e => (M.has(e.id) && e.su ? (({ su, ...r }) => r)(e) : e)); sole = [...M.values()].filter(e => M.size > 1 && !L.some(l => l.k === 'l' && (l.da === e.id || l.a === e.id))).length; }
    else {
      const su = new Map([...M.values()].map(e => [e.id, FILA.has(tipo) ? '' : e.su && M.has(e.su) ? e.su : ''])), giro = (id, p) => { let n = 0; while (p && n++ < 3000) { if (p === id) return true; p = su.get(p); } return false; };
      if (!FILA.has(tipo)) for (const l of fre) { if (l.au) continue; if (!su.get(l.a) && !giro(l.a, l.da)) su.set(l.a, l.da); } const usate = l => su.get(l.a) === l.da; tolte = fre.filter(l => !l.au && !usate(l) && !FILA.has(tipo)).length; const vieni = [...M.values()].sort((a, b) => (FILA.has(tipo) ? (a.o != null && b.o != null ? a.o - b.o : 0) : 0) || a.y - b.y || a.x - b.x), no = new Map(vieni.map((e, i) => [e.id, i]));
      if (tipo === 'conf' || tipo === 'tab') for (const id of su.keys()) { let p = su.get(id), n = 0; while (p && su.get(p) && n++ < 3000) p = su.get(p); su.set(id, p || ''); }
      if (tipo === 'tab' && ![...su.values()].some(Boolean)) { /* una colonna sola: ogni forma è una riga */ }
      L = s.L.filter(e => !(e.k === 'l' && M.has(e.da) && M.has(e.a)) && !(e.k === 'l' && e.au)).map(e => { if (!M.has(e.id)) return e; const n = con(e, { o: e.o != null && s.tipo === tipo ? e.o : no.get(e.id) }), p = su.get(e.id); if (p) n.su = p; else delete n.su; return n; }); const R = L.filter(e => nodo(e) && !e.su); sole = ['ment', 'causa', 'albero'].includes(tipo) ? Math.max(0, R.length - 1) : 0;
      if (tipo === 'tab') { const K = figli(L.filter(nodo)), col = Math.max(1, ...K.R.map(r => K.di(r.id).length + 1)); K.R.forEach((r, i) => { for (let j = K.di(r.id).length + 1; j < col; j++) L.push(vesti(L, 'tab', { id: nid(), k: 'f', f: 'rett', x: 0, y: 0, w: 160, h: 42, su: r.id, o: 1000 + j, testa: !i })); }); }
    }
    return { s: Object.assign({}, s, { tipo, auto: 1, L }), sole, tolte, ferme: s.L.filter(e => e.k === 'f' && !nodo(e)).length };
  }
  const anno = d => { const m = /(\d+)/.exec(d || ''), rom = /^([IVXLC]+)\b/.exec(d || ''); let n = m ? +m[1] : 1e9; if (rom && !m) { const V = { I: 1, V: 5, X: 10, L: 50, C: 100 }; n = [...rom[1]].reduce((s, c, i, a) => s + (V[c] < (V[a[i + 1]] || 0) ? -V[c] : V[c]), 0) * 100 - 50; } const g = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/.exec(d || ''); if (g) n = +g[3] + +g[2] / 13 + +g[1] / 400; return /a\.?\s*C|BC|v\.\s*Chr|av\.?\s*J/i.test(d || '') ? -n : n; };
  const perData = s => rinumera(s.L, s.L.filter(nodo).map((e, i) => [e, anno(e.d), e.o == null ? i : e.o]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map(x => x[0]));

  /* ---------- da dove si parte ---------- */
  function parti(k, nid, miei) {
    if (/^mio:/.test(k)) { const v = miei && miei[k.slice(4)]; if (v) { const ids = new Set(v.L.map(e => e.id)), b = SC.copia(v.L, ids, nid, 0, 0); return { n: v.n, tipo: v.tipo, auto: v.auto, dir: v.dir, cer: v.cer, gri: v.gri, L: b }; } k = 'libero'; }
    if (k === 'libero' || !TIPI[k]) return { tipo: 'libero', L: [] }; const L = [], piu = (t, p) => { const n = vesti(L, k, Object.assign({ id: nid(), k: 'f', f: 'tondo', x: 0, y: 0, w: LARGO[k], h: BASSO[k], o: L.filter(e => !e.su).length }, p)); if (t) n.t = t; L.push(n); return n; };
    if (k === 'conf') { piu(T('Prima cosa')); piu(T('In comune'), { com: 1 }).c = { f: 'p8', gra: 1 }; piu(T('Seconda cosa')); } else if (k === 'tab') { for (let r = 0; r < 3; r++) { const a = piu('', { o: r, testa: !r }); for (let c = 1; c < 3; c++) piu('', { su: a.id, o: c, testa: !r }); if (r) a.c = { an: 0 }; } } else piu(k === 'bloc' ? T('Inizio') : ''); return { tipo: k, auto: 1, L: disponi({ tipo: k, auto: 1, L }) };
  }
  // un piccolo esempio per il pulsante: disegnato dalla stessa disposizione
  const ES = new Map(); function esempio(k) { if (ES.has(k)) return ES.get(k); let n = 0; const nid = () => 'e' + n++, s = parti(k, nid); if (s.tipo === 'libero') { s.L = [['rett', 0, 10], ['cerchio', 230, 0], ['rombo', 110, 110]].map(([f, x, y], i) => ({ id: 'e' + i, k: 'f', f, x, y, w: 130, h: 70, c: { f: COL[i * 2] } })).concat([{ id: 'f1', k: 'l', da: 'e0', a: 'e1', li: 'd', pu: 1 }, { id: 'f2', k: 'l', da: 'e0', a: 'e2', li: 'c', pu: 1 }]); } else { const piu = (da, fg, t) => { const r = cresce(s, da, fg, nid); if (r.L) { s.L = disponi(Object.assign({}, s, { L: r.L })); } return r.id || r.vai; }, r = s.L.find(nodo).id; if (k === 'conf') { const R = s.L.filter(nodo); for (const e of R) { piu(e.id, true); piu(e.id, true); } } else if (k === 'bloc') { const a = piu(r, true); s.L = s.L.map(e => (e.id === a ? con(e, { f: 'rombo' }) : e)); piu(a, true); piu(a, true); } else if (k === 'tempo' || k === 'ciclo') { let a = r; for (let i = 0; i < (k === 'ciclo' ? 3 : 4); i++) a = piu(a, false); } else if (k !== 'tab') { const a = piu(r, true), b = piu(r, true); piu(a, true); piu(a, true); piu(b, true); if (k !== 'conc') piu(r, true); } s.L = s.L.map(e => { const { t, ...q } = e; return q; }); } ES.set(k, s); return s; }
  const icona = (k, o) => (/^mio:/.test(k) ? '' : SC.svg(Object.assign({}, esempio(k), { n: '' }), Object.assign({ sfondo: false, margine: 14 }, o)).replace('role="img"', 'aria-hidden="true"').replace('<title></title>', ''));
  return { QUANDO, DIR, GRAFO, FILA, nodo, disponi, cresce, aggiungi, nuova, trascina, ordina, lega, togli, prepara, perData, parti, esempio, icona, strati, affianca };
});
