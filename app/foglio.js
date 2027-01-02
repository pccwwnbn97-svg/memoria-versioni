/* Il foglio accanto, la parte che si prova senza pagina (docs/STRUTTURA.md, «Il foglio accanto»).
   Un foglio è un appunto di «I miei lavori». «ia» sono i tratti scritti dall'IA, [inizio, fine]: si spostano mentre scrivi e quello che
   aggiungi tu in mezzo resta tuo. Una proposta è fatta di pezzi, accettati o rifiutati uno per uno; se cambi il testo sotto un pezzo, quel pezzo cade. */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.FOGLIO = f(); })(typeof self !== 'undefined' ? self : this, function () {
  const TIPI = { riassunto: 'Riassunto', nota: 'Nota', tesi: 'Pagina di tesi' };
  function tratti(R, max) { const L = (Array.isArray(R) ? R : []).filter(r => Array.isArray(r) && r.length === 2).map(r => [Math.max(0, Math.round(+r[0]) || 0), Math.min(max, Math.round(+r[1]) || 0)]).filter(r => r[1] > r[0]).sort((a, b) => a[0] - b[0]), o = []; for (const r of L) { const u = o[o.length - 1]; if (u && r[0] <= u[1]) u[1] = Math.max(u[1], r[1]); else o.push(r); } return o.slice(0, 2000); }
  // che cosa è cambiato fra due testi: [da, a) tolto, e di quanto si allunga
  function cambio(a, b) { const m = Math.min(a.length, b.length); let p = 0; while (p < m && a[p] === b[p]) p++; let s = 0; while (s < m - p && a[a.length - 1 - s] === b[b.length - 1 - s]) s++; return { da: p, a: a.length - s, d: b.length - a.length }; }
  function sposta(R, a, b) { if (a === b) return tratti(R, b.length); const c = cambio(a, b), o = []; for (const [x, y] of R || []) { if (y <= c.da) o.push([x, y]); else if (x >= c.a) o.push([x + c.d, y + c.d]); else { if (x < c.da) o.push([x, c.da]); if (y > c.a) o.push([c.a + c.d, y + c.d]); } } return tratti(o, b.length); }
  const segna = (R, a, b, max) => tratti((R || []).concat([[a, b]]), max);
  const miei = (testo, R) => { let o = '', i = 0; for (const [a, b] of tratti(R, testo.length)) { o += testo.slice(i, a); i = b; } return o + testo.slice(i); };

  /* ---------- proposte ---------- */
  // frasi e righe, con i loro spazi: rimesse in fila ridanno il testo
  const frasi = t => String(t).match(/[^\n.!?…]*(?:[.!?…]+["»”)\]]*[ \t]*|\n+|$)/g).filter(Boolean);
  function pezzi(vecchio, nuovo, da) {
    const A = frasi(vecchio), B = frasi(nuovo), n = A.length, m = B.length, o = [];
    if (n * m > 4e6) return [{ a: da, b: da + vecchio.length, v: vecchio, n: nuovo, st: '' }];
    const M = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1)), e = (i, j) => A[i].trim() === B[j].trim() && (A[i].trim() !== '' || A[i] === B[j]);
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) M[i][j] = e(i, j) ? M[i + 1][j + 1] + 1 : Math.max(M[i + 1][j], M[i][j + 1]);
    let i = 0, j = 0, p = da, q = null; // tante frasi di prima quante di dopo: si guardano a una a una
    const chiudi = () => { if (q && q.X.length > 1 && q.X.length === q.Y.length) { let k = q.a; q.X.forEach((v, z) => { if (v !== q.Y[z]) o.push({ a: k, b: k + v.length, v, n: q.Y[z], st: '' }); k += v.length; }); } else if (q && q.v !== q.n) { delete q.X; delete q.Y; o.push(q); } q = null; }, apri = () => q || (q = { a: p, b: p, v: '', n: '', st: '', X: [], Y: [] });
    while (i < n || j < m) { if (i < n && j < m && e(i, j)) { chiudi(); p += A[i].length; i++; j++; } else if (j >= m || (i < n && M[i + 1][j] >= M[i][j + 1])) { apri(); q.v += A[i]; q.X.push(A[i]); p += A[i].length; q.b = p; i++; } else { apri(); q.n += B[j]; q.Y.push(B[j]); j++; } }
    chiudi();
    // gli spazi in fondo restano quelli di prima, così le frasi non si attaccano
    for (const x of o) { const s = /\s*$/.exec(x.v)[0]; if (x.v && x.n && s && !/\s$/.test(x.n)) x.n += s; } return o;
  }
  // mentre scrivi: i pezzi si spostano; se tocchi proprio quel testo, il pezzo non vale più
  function muovi(P, a, b) { if (a === b) return P; const c = cambio(a, b); return P.map(x => { const fine = x.st === 'ok' ? x.a + x.n.length : x.b; if (c.da >= fine && !(x.a === fine && c.da === x.a)) return x; if (c.a <= x.a) return Object.assign({}, x, { a: x.a + c.d, b: x.b + c.d }); return Object.assign({}, x, { st: x.st === 'no' ? 'no' : x.st === 'ok' ? 'fisso' : 'persa' }); }); }
  function accetta(F, P, i) { const x = P[i]; if (!x || x.st || F.testo.slice(x.a, x.b) !== x.v) return null; const d = x.n.length - x.v.length, testo = F.testo.slice(0, x.a) + x.n + F.testo.slice(x.b), iaV = (F.ia || []).filter(r => r[1] > x.a && r[0] < x.b).map(r => [Math.max(0, r[0] - x.a), Math.min(x.v.length, r[1] - x.a)]); let ia = []; for (const [p, q] of F.ia || []) { if (q <= x.a) ia.push([p, q]); else if (p >= x.b) ia.push([p + d, q + d]); else { if (p < x.a) ia.push([p, x.a]); if (q > x.b) ia.push([x.b + d, q + d]); } } if (x.n) ia = segna(ia, x.a, x.a + x.n.length, testo.length); ia = tratti(ia, testo.length);
    return { testo, ia, P: P.map((y, k) => (k === i ? Object.assign({}, y, { st: 'ok', b: y.a + y.n.length, iaV }) : y.a >= x.b && k !== i ? Object.assign({}, y, { a: y.a + d, b: y.b + d }) : y)) }; }
  const rifiuta = (P, i) => P.map((x, k) => (k === i && !x.st ? Object.assign({}, x, { st: 'no' }) : x));
  // tornare indietro: un pezzo accettato ridà il testo di prima, uno rifiutato torna in attesa
  function annulla(F, P, i) { const x = P[i]; if (!x) return null; if (x.st === 'no') { const ok = F.testo.slice(x.a, x.b) === x.v; return { testo: F.testo, ia: F.ia, P: P.map((y, k) => (k === i ? Object.assign({}, y, { st: ok ? '' : 'persa' }) : y)) }; } if (x.st !== 'ok' || F.testo.slice(x.a, x.a + x.n.length) !== x.n) return null; const fine = x.a + x.n.length, d = x.v.length - x.n.length, testo = F.testo.slice(0, x.a) + x.v + F.testo.slice(fine); let ia = []; for (const [p, q] of F.ia || []) { if (q <= x.a) ia.push([p, q]); else if (p >= fine) ia.push([p + d, q + d]); else { if (p < x.a) ia.push([p, x.a]); if (q > fine) ia.push([fine + d, q + d]); } } ia = tratti(ia.concat((x.iaV || []).map(r => [r[0] + x.a, r[1] + x.a])), testo.length); return { testo, ia, P: P.map((y, k) => (k === i ? Object.assign({}, y, { st: '', b: y.a + y.v.length }) : y.a >= fine ? Object.assign({}, y, { a: y.a + d, b: y.b + d }) : y)) }; }
  // la frase intorno al cursore, quando non hai scelto niente
  function frase(t, i) { let p = 0; for (const f of frasi(t)) { if (i <= p + f.length && f.trim()) { const s = /^\s*/.exec(f)[0].length, c = f.trim().length; if (i <= p + f.length) return [p + s, p + s + c]; } p += f.length; } return [0, 0]; }

  /* ---------- le risposte dell'IA, pulite ---------- */
  const pulita = t => { let s = String(t == null ? '' : t).replace(/\r/g, '').trim(); const m = /^```[a-z]*\n([\s\S]*?)\n?```$/.exec(s); if (m) s = m[1].trim(); return s.slice(0, 200000); };
  // «È giusto secondo le slide?»: vale solo se indica un passaggio che c'è davvero
  function verdetto(r, hs) { const o = r && typeof r === 'object' ? r : {}, n = Number(o.da), h = Number.isInteger(n) ? hs[n - 1] : null, e = ['giusto', 'sbagliato', 'in_parte'].includes(o.esito) ? o.esito : 'non_trovato'; return h && e !== 'non_trovato' ? { esito: e, h, perche: pulita(o.perche).slice(0, 600), corretta: e === 'giusto' ? '' : pulita(o.corretta).slice(0, 4000) } : { esito: 'non_trovato', h: null, perche: '', corretta: '' }; }
  return { TIPI, tratti, cambio, sposta, segna, miei, frasi, pezzi, muovi, accetta, rifiuta, annulla, frase, pulita, verdetto };
});
