/* Le formule delle tabelle (docs/STRUTTURA.md, «Tabelle»). Puro: legge la formula, la trasforma in un albero e la calcola. Mai eval, mai testo eseguito.
   - Nella tabella la formula è scritta sempre allo stesso modo: nomi inglesi, virgola fra gli argomenti, punto per i decimali. A video segue la lingua.
   - Stesse regole di Excel, perché lo stesso file dia gli stessi numeri: -2^2 fa 4, 2^3^2 fa 64, una cella vuota vale zero nelle somme.
   - I valori: numero, testo, vero/falso, null (vuota), { d: giorno } (data, come numero di giorni), { e: codice, q: cella } (errore). */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.FORMULE = f(); })(typeof self !== 'undefined' ? self : this, function () {
  const IT = { SUM: 'SOMMA', AVERAGE: 'MEDIA', MEDIAN: 'MEDIANA', MIN: 'MIN', MAX: 'MAX', COUNT: 'CONTA', COUNTA: 'CONTA.VALORI', COUNTIF: 'CONTA.SE', SUMIF: 'SOMMA.SE', AVERAGEIF: 'MEDIA.SE', ROUND: 'ARROTONDA', ABS: 'ASS', SQRT: 'RADQ', POWER: 'POTENZA', INT: 'INT', EXP: 'EXP', LN: 'LN', LOG10: 'LOG10', PI: 'PI.GRECO', IF: 'SE', IFERROR: 'SE.ERRORE', AND: 'E', OR: 'O', NOT: 'NON', 'STDEV.S': 'DEV.ST.C', 'STDEV.P': 'DEV.ST.P', VLOOKUP: 'CERCA.VERT', CONCATENATE: 'CONCATENA', TODAY: 'OGGI' };
  const ALTRI = { 'DEV.ST': 'STDEV.S', STDEV: 'STDEV.S', STDEVP: 'STDEV.P', 'DEV.ST.POP': 'STDEV.P', CONCAT: 'CONCATENATE', RADICE: 'SQRT', VERO: 'TRUE', FALSO: 'FALSE' }, DA = Object.assign({}, ALTRI); for (const [en, it] of Object.entries(IT)) { DA[it] = en; DA[en] = en; }
  // che cosa fa, in poche parole: per i suggerimenti
  const AIUTO = { SUM: 'Somma i numeri', AVERAGE: 'Media dei numeri', MEDIAN: 'Il valore che sta in mezzo', MIN: 'Il più piccolo', MAX: 'Il più grande', COUNT: 'Quanti numeri ci sono', COUNTA: 'Quante celle non sono vuote', COUNTIF: 'Quante celle rispettano una condizione', SUMIF: 'Somma solo dove vale una condizione', AVERAGEIF: 'Media solo dove vale una condizione', ROUND: 'Arrotonda ai decimali che vuoi', ABS: 'Toglie il segno meno', SQRT: 'Radice quadrata', POWER: 'Un numero elevato a un altro', INT: 'Solo la parte intera, verso il basso', EXP: 'e elevato al numero', LN: 'Logaritmo naturale', LOG10: 'Logaritmo in base 10', PI: 'Pi greco', IF: 'Un valore se è vero, un altro se è falso', IFERROR: 'Un altro valore se la formula non riesce', AND: 'Vero se sono vere tutte', OR: 'Vero se ne è vera almeno una', NOT: 'Il contrario', 'STDEV.S': 'Deviazione standard di un campione (divide per n − 1)', 'STDEV.P': 'Deviazione standard di tutta la popolazione (divide per n)', VLOOKUP: 'Cerca nella prima colonna e dà un\'altra colonna', CONCATENATE: 'Unisce più testi', TODAY: 'La data di oggi' };
  // un esempio per ognuna, scritto come si salva: a video prende la lingua giusta
  const ESEMPI = { SUM: 'SUM(B2:B10)', AVERAGE: 'AVERAGE(B2:B10)', MEDIAN: 'MEDIAN(B2:B10)', MIN: 'MIN(B2:B10)', MAX: 'MAX(B2:B10)', COUNT: 'COUNT(B2:B10)', COUNTA: 'COUNTA(A2:A10)', COUNTIF: 'COUNTIF(B2:B10,">=18")', SUMIF: 'SUMIF(A2:A10,"x",B2:B10)', AVERAGEIF: 'AVERAGEIF(A2:A10,"x",B2:B10)', ROUND: 'ROUND(B2,1)', ABS: 'ABS(B2)', SQRT: 'SQRT(B2)', POWER: 'POWER(B2,3)', INT: 'INT(B2)', EXP: 'EXP(B2)', LN: 'LN(B2)', LOG10: 'LOG10(B2)', PI: 'PI()', IF: 'IF(B2>=18,"ok","no")', IFERROR: 'IFERROR(B2/C2,0)', AND: 'AND(B2>18,C2>0)', OR: 'OR(B2>18,C2>0)', NOT: 'NOT(B2>18)', 'STDEV.S': 'STDEV.S(B2:B10)', 'STDEV.P': 'STDEV.P(B2:B10)', VLOOKUP: 'VLOOKUP("x",A2:C10,2,FALSE)', CONCATENATE: 'CONCATENATE(A2," ",B2)', TODAY: 'TODAY()' };
  const ARG = { SUM: [1, 99], AVERAGE: [1, 99], MEDIAN: [1, 99], MIN: [1, 99], MAX: [1, 99], COUNT: [1, 99], COUNTA: [1, 99], COUNTIF: [2, 2], SUMIF: [2, 3], AVERAGEIF: [2, 3], ROUND: [1, 2], ABS: [1, 1], SQRT: [1, 1], POWER: [2, 2], INT: [1, 1], EXP: [1, 1], LN: [1, 1], LOG10: [1, 1], PI: [0, 0], IF: [2, 3], IFERROR: [2, 2], AND: [1, 99], OR: [1, 99], NOT: [1, 1], 'STDEV.S': [1, 99], 'STDEV.P': [1, 99], VLOOKUP: [3, 4], CONCATENATE: [1, 99], TODAY: [0, 0] };
  const MAXR = 20000, MAXC = 200, err = (e, q) => ({ e, q: q || '' }), eErr = v => !!(v && typeof v === 'object' && v.e), eData = v => !!(v && typeof v === 'object' && typeof v.d === 'number');

  /* ---------- colonne e celle ---------- */
  const lettera = c => { let s = ''; for (c += 1; c > 0; c = Math.floor((c - 1) / 26)) s = String.fromCharCode(65 + (c - 1) % 26) + s; return s; };
  const colonna = s => { let n = 0; for (const x of s.toUpperCase()) n = n * 26 + x.charCodeAt(0) - 64; return n - 1; };
  const nomeCella = (r, c) => lettera(c) + (r + 1);
  const nomeFoglio = f => (/^[A-Za-zÀ-ÿ_][\wÀ-ÿ]*$/.test(f) && !/^[A-Za-z]{1,3}\d+$/.test(f) ? f : '\'' + f.replace(/'/g, '\'\'') + '\'') + '!';

  /* ---------- leggere ---------- */
  const no = (m, q) => { const x = new Error(m); x.formula = 1; x.q = q || ''; throw x; };
  function pezzi(s, virg) {
    const o = []; let i = 0; const num = virg ? /^(?:\d+(?:[.,]\d+)?|[.,]\d+)(?:[eE][+-]?\d+)?/ : /^(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?/;
    while (i < s.length) {
      const x = s.slice(i); let m;
      if ((m = /^\s+/.exec(x))) { i += m[0].length; continue; }
      if (x[0] === '"') { m = /^"((?:[^"]|"")*)"/.exec(x); if (!m) no('Manca la virgoletta che chiude un testo.'); o.push({ k: 's', v: m[1].replace(/""/g, '"') }); i += m[0].length; continue; }
      if ((m = /^#(?:RIF|REF)!/i.exec(x))) { o.push({ k: 'x' }); i += m[0].length; continue; }
      // il foglio: nome!  oppure  'un nome con spazi'!
      let fo = ''; if ((m = /^'((?:[^']|'')+)'!/.exec(x)) || (m = /^([A-Za-zÀ-ÿ_][\wÀ-ÿ.]*)!/.exec(x))) { fo = m[1].replace(/''/g, '\''); i += m[0].length; } const y = s.slice(i);
      if ((m = /^(\$?)([A-Za-z]{1,3})(\$?)(\d{1,6})(?![\w(.À-ÿ])/.exec(y))) { o.push({ k: 'r', f: fo, C: m[1] ? 1 : 0, c: colonna(m[2]), R: m[3] ? 1 : 0, r: +m[4] - 1 }); i += m[0].length; continue; }
      if ((m = /^(\$?)([A-Za-z]{1,3}):(\$?)([A-Za-z]{1,3})(?![\w(.À-ÿ])/.exec(y))) { o.push({ k: 'cc', f: fo, a: colonna(m[2]), A: m[1] ? 1 : 0, b: colonna(m[4]), B: m[3] ? 1 : 0 }); i += m[0].length; continue; }
      if (fo) no('Dopo il nome del foglio serve una cella, per esempio A1.');
      if ((m = /^[A-Za-zÀ-ÿ_][\wÀ-ÿ.]*/.exec(y))) { o.push({ k: 'n', v: m[0] }); i += m[0].length; continue; }
      if ((m = num.exec(y))) { o.push({ k: 'd', v: +m[0].replace(',', '.') }); i += m[0].length; continue; }
      if ((m = /^(<=|>=|<>|[-+*\/^&=<>%(),;:])/.exec(y))) { o.push({ k: m[0] === ',' || m[0] === ';' ? ';' : m[0] }); i += m[0].length; continue; }
      no('Qui c\'è un segno che non capisco: #', y[0]);
    }
    return o;
  }
  // precedenze di Excel: confronti, &, + -, * /, ^, segno, %
  const PREC = { '=': 1, '<>': 1, '<': 1, '>': 1, '<=': 1, '>=': 1, '&': 2, '+': 3, '-': 3, '*': 4, '/': 4, '^': 5 };
  function leggi(testo, o) {
    o = o || {}; const s = String(testo).replace(/^=/, ''), P = pezzi(s, !!o.virgola); let i = 0, prof = 0; if (!P.length) no('La formula è vuota.'); if (s.length > 8000) no('Questa formula è troppo lunga.');
    const q = k => P[i] && P[i].k === k, vai = k => { if (!q(k)) no(k === ')' ? 'Manca una parentesi che chiude.' : 'Qui manca qualcosa.'); return P[i++]; };
    function espr(min) { if (++prof > 200) no('Questa formula ha troppe parentesi una dentro l\'altra.'); let a = segno(); while (P[i] && PREC[P[i].k] >= min) { const k = P[i++].k; a = { t: 'op', k, a, b: espr(PREC[k] + 1) }; } prof--; return a; }
    function segno() { if (q('-') || q('+')) { const k = P[i++].k; if (++prof > 200) no('Questa formula ha troppe parentesi una dentro l\'altra.'); const a = segno(); prof--; return k === '-' ? { t: 'neg', a } : a; } let a = base(); while (q('%')) { i++; a = { t: 'pc', a }; } return a; }
    function base() {
      const p = P[i++]; if (!p) no('La formula non è finita.');
      if (p.k === 'd' || p.k === 's') return { t: 'v', v: p.v }; if (p.k === 'x') return { t: 'x' };
      if (p.k === '(') { const a = espr(1); vai(')'); return { t: 'par', a }; }
      if (p.k === 'cc') { const [a, b] = [p.a, p.b]; if (Math.max(a, b) >= MAXC) no('La colonna # non c\'è.', lettera(Math.max(a, b))); return { t: 'cc', f: p.f, a: Math.min(a, b), b: Math.max(a, b), A: p.A, B: p.B }; }
      if (p.k === 'r') { const a = rif(p); if (q(':')) { i++; const b = vai('r'); return { t: 'rng', f: p.f, a, b: rif(b) }; } return a; }
      if (p.k === 'n') { const N = p.v.toUpperCase(), n = DA[N]; if (!q('(')) { if (N === 'TRUE' || N === 'VERO') return { t: 'v', v: true }; if (N === 'FALSE' || N === 'FALSO') return { t: 'v', v: false }; no('Non conosco «#». I testi vanno fra virgolette.', p.v); } if (!n || !ARG[n]) { if (o.libera) { i++; const A = []; if (!q(')')) { do A.push(espr(1)); while (q(';') && ++i); } vai(')'); return { t: 'fn', n: N, a: A, ignota: 1 }; } no('Non conosco la funzione «#».', p.v); } i++; const A = []; if (!q(')')) for (;;) { A.push(q(';') || q(')') ? { t: 'v', v: null } : espr(1)); if (!q(';')) break; i++; } vai(')'); if (A.length < ARG[n][0]) no('A «#» manca qualcosa fra le parentesi.', p.v); if (A.length > ARG[n][1]) no('In «#» ci sono troppe cose fra le parentesi.', p.v); return { t: 'fn', n, a: A }; }
      return no('Qui manca qualcosa.');
    }
    const rif = p => { if (p.r < 0 || p.r >= MAXR || p.c >= MAXC) no('La cella # non c\'è.', nomeCella(p.r, p.c)); return { t: 'r', f: p.f, r: p.r, c: p.c, R: p.R, C: p.C }; };
    const a = espr(1); if (i < P.length) no('Qui manca qualcosa.'); return a;
  }
  /* ---------- riscrivere ---------- */
  function scrivi(a, o) {
    o = o || {}; const sep = o.virgola ? ';' : ',', it = o.it, num = n => { const t = String(n); return o.virgola ? t.replace('.', ',') : t; }, r = x => (x.C ? '$' : '') + lettera(x.c) + (x.R ? '$' : '') + (x.r + 1), fo = f => (f ? nomeFoglio(f) : '');
    const W = (x, su) => { switch (x.t) {
      case 'v': return x.v === null ? '' : typeof x.v === 'string' ? '"' + x.v.replace(/"/g, '""') + '"' : typeof x.v === 'boolean' ? (it ? (x.v ? 'VERO' : 'FALSO') : x.v ? 'TRUE' : 'FALSE') : num(x.v);
      case 'x': return it ? '#RIF!' : '#REF!'; case 'r': return fo(x.f) + r(x); case 'rng': return fo(x.f) + r(x.a) + ':' + r(x.b); case 'cc': return fo(x.f) + (x.A ? '$' : '') + lettera(x.a) + ':' + (x.B ? '$' : '') + lettera(x.b);
      case 'neg': return '-' + W(x.a, 9); case 'pc': return W(x.a, 9) + '%'; case 'par': return '(' + W(x.a, 0) + ')'; case 'fn': return (it ? IT[x.n] || x.n : x.n) + '(' + x.a.map(y => W(y, 0)).join(sep) + ')';
      case 'op': { const p = PREC[x.k], t = W(x.a, p) + x.k + W(x.b, p + 1); return p < (su || 0) ? '(' + t + ')' : t; } } return ''; };
    return '=' + W(a, 0);
  }
  // un giro su tutte le celle nominate: fn(rif, foglio) dà il rif nuovo, null se la cella non c'è più
  function muta(a, fn) {
    const M = x => { switch (x.t) { case 'r': { const n = fn(x, x.f, 0); return n ? Object.assign({}, x, n) : { t: 'x' }; }
      case 'rng': { const p = fn(x, x.f, 1); return p === null ? { t: 'x' } : p || x; } case 'cc': { const p = fn(x, x.f, 2); return p === null ? { t: 'x' } : p || x; }
      case 'op': return Object.assign({}, x, { a: M(x.a), b: M(x.b) }); case 'neg': case 'pc': case 'par': return Object.assign({}, x, { a: M(x.a) }); case 'fn': return Object.assign({}, x, { a: x.a.map(M) }); default: return x; } }; return M(a);
  }
  // copiata o trascinata di dr righe e dc colonne: si muovono solo i riferimenti senza $
  const sposta = (a, dr, dc) => { const s = x => { const r = x.R ? x.r : x.r + dr, c = x.C ? x.c : x.c + dc; return r < 0 || c < 0 || r >= MAXR || c >= MAXC ? null : Object.assign({}, x, { r, c }); }; return muta(a, (x, f, k) => { if (!k) return s(x); if (k === 2) { const a1 = x.A ? x.a : x.a + dc, b1 = x.B ? x.b : x.b + dc; return a1 < 0 || b1 >= MAXC ? null : Object.assign({}, x, { a: a1, b: b1 }); } const p = s(x.a), q = s(x.b); return p && q ? Object.assign({}, x, { a: p, b: q }) : null; }); };
  // righe (o colonne) aggiunte, tolte o spostate nel foglio «qui»: dove(i) dà il posto nuovo, -1 se tolta
  const struttura = (a, suo, qui, asse, dove) => muta(a, (x, f, k) => {
    if ((f || suo).toLowerCase() !== qui.toLowerCase()) return k ? x : {}; if (!k) { const n = dove(x[asse]); return n < 0 ? null : { [asse]: n }; }
    const due = (p, q) => { let m = -1, M = -1; for (let i = Math.min(p, q), f = Math.max(p, q); i <= f; i++) { const n = dove(i); if (n >= 0) { if (m < 0 || n < m) m = n; if (n > M) M = n; } } return m < 0 ? null : [m, M]; };
    if (k === 2) { if (asse === 'r') return x; const d = due(x.a, x.b); return d && Object.assign({}, x, { a: d[0], b: d[1] }); }
    const d = due(x.a[asse], x.b[asse]); return d && Object.assign({}, x, { a: Object.assign({}, x.a, { [asse]: d[0] }), b: Object.assign({}, x.b, { [asse]: d[1] }) }); });
  const rinominaFoglio = (a, da, n) => { const M = x => { const y = Object.assign({}, x); if (y.f && y.f.toLowerCase() === da.toLowerCase()) y.f = n; if (x.t === 'fn') y.a = x.a.map(M); else if (x.t !== 'rng' && x.t !== 'cc') { if (x.a && typeof x.a === 'object') y.a = M(x.a); if (x.b && typeof x.b === 'object') y.b = M(x.b); } return y; }; return M(a); };

  /* ---------- calcolare ---------- */
  const albero = new Map(), parse = t => { let a = albero.get(t); if (!a) { try { a = leggi(t); } catch (e) { a = { t: 'sbagliata', m: e.message, q: e.q }; } if (albero.size > 60000) albero.clear(); albero.set(t, a); } return a; };
  // B: { n fogli, righe(f), colonne(f), grezzo(f,r,c) → valore già letto oppure { fo: formula }, foglio(nome) → indice o -1, oggi() → giorno }
  function motore(B) {
    const M = new Map(), K = (f, r, c) => (f * MAXR + r) * MAXC + c, st = new Map();
    const quale = (x, f) => (x.f ? B.foglio(x.f) : f);
    function area(x, f) { const g = quale(x, f); if (g < 0) return null; const R = B.righe(g), C = B.colonne(g); if (x.t === 'cc') return { f: g, r1: 0, r2: R - 1, c1: x.a, c2: Math.min(x.b, C - 1), largo: x.b - x.a + 1 }; const r1 = Math.min(x.a.r, x.b.r), r2 = Math.max(x.a.r, x.b.r), c1 = Math.min(x.a.c, x.b.c), c2 = Math.max(x.a.c, x.b.c); return { f: g, r1, r2: Math.min(r2, R - 1), c1, c2: Math.min(c2, C - 1), largo: c2 - c1 + 1 }; }
    function servono(a, f, D) { switch (a.t) { case 'r': { const g = quale(a, f); if (g >= 0) { const q = B.grezzo(g, a.r, a.c); if (q && q.fo) D.push([g, a.r, a.c]); } break; } case 'rng': case 'cc': { const z = area(a, f); if (z) for (let r = z.r1; r <= z.r2; r++) for (let c = z.c1; c <= z.c2; c++) { const q = B.grezzo(z.f, r, c); if (q && q.fo) D.push([z.f, r, c]); } break; } case 'op': servono(a.a, f, D); servono(a.b, f, D); break; case 'neg': case 'pc': case 'par': servono(a.a, f, D); break; case 'fn': for (const x of a.a) servono(x, f, D); } return D; }
    // niente chiamate una dentro l'altra fra celle: una fila di diecimila formule non riempie la memoria
    function val(f, r, c) {
      const q0 = B.grezzo(f, r, c); if (!q0 || !q0.fo) return q0 == null ? null : q0; const k0 = K(f, r, c); if (M.has(k0)) return M.get(k0); const S = [{ f, r, c, k: k0, D: null, i: 0 }]; st.set(k0, 1);
      while (S.length) {
        const s = S[S.length - 1]; if (!s.D) { s.a = parse(B.grezzo(s.f, s.r, s.c).fo); s.D = s.a.t === 'sbagliata' ? [] : servono(s.a, s.f, []); } let giu = false;
        while (s.i < s.D.length) { const [g, y, x] = s.D[s.i++], k = K(g, y, x); if (M.has(k)) continue; if (st.get(k) === 1) { const da = S.findIndex(z => z.k === k); for (let j = da; j < S.length; j++) { M.set(S[j].k, err('ciclo', nomeCella(S[j].r, S[j].c))); } continue; } st.set(k, 1); S.push({ f: g, r: y, c: x, k, D: null, i: 0 }); giu = true; break; }
        if (giu) continue; if (!M.has(s.k)) { let v; try { v = s.a.t === 'sbagliata' ? { e: 'scritta', m: s.a.m, q: s.a.q } : uno(calc(s.a, s.f)); } catch (e) { v = e && e.e ? e : err('val'); } M.set(s.k, v === null ? 0 : v); } st.delete(s.k); S.pop();
      }
      return M.get(k0);
    }
    const leggiCella = (f, r, c) => { const q = B.grezzo(f, r, c); return q && q.fo ? (M.has(K(f, r, c)) ? M.get(K(f, r, c)) : val(f, r, c)) : q == null ? null : q; };
    const uno = v => { if (v && v.z) { const z = v.z; if (z.r1 === z.r2 && z.c1 === z.c2) return leggiCella(z.f, z.r1, z.c1); return err('area'); } if (typeof v === 'number' && !isFinite(v)) return err('num'); return v; };
    const nome = a => (a && a.t === 'par' ? nome(a.a) : a && a.t === 'r' ? (a.f ? nomeFoglio(a.f) : '') + nomeCella(a.r, a.c) : '');
    const testo = v => (v == null ? '' : typeof v === 'boolean' ? (v ? 'TRUE' : 'FALSE') : eData(v) ? iso(v.d) : typeof v === 'number' ? (B.virgola ? String(pulito(v)).replace('.', ',') : String(pulito(v))) : String(v));
    function numero(a, f) { const v = uno(calc(a, f)); return num(v, nome(a)); }
    function num(v, q) { if (eErr(v)) throw v; if (v == null) return 0; if (typeof v === 'number') return v; if (typeof v === 'boolean') return v ? 1 : 0; if (eData(v)) return v.d; if (/^\s*[-+]?\d+([.,]\d+)?\s*$/.test(v)) return +v.replace(',', '.'); throw err('testo', q); }
    function vero(a, f) { const v = uno(calc(a, f)); if (eErr(v)) throw v; if (typeof v === 'string') { if (/^(vero|true)$/i.test(v)) return true; if (/^(falso|false)$/i.test(v)) return false; throw err('logico', nome(a)); } return !!num(v); }
    function gira(a, f, fn) { const v = calc(a, f); if (v && v.z) { const z = v.z; for (let r = z.r1; r <= z.r2; r++) for (let c = z.c1; c <= z.c2; c++) fn(leggiCella(z.f, r, c), r, c, z); } else fn(v, -1, -1, null); }
    // come Excel: dentro un gruppo di celle testi, vuote e sì/no non contano; scritti nella formula sì
    function numeri(A, f) { const N = []; for (const a of A) gira(a, f, (v, r, c, z) => { if (eErr(v)) throw v; if (z || a.t === 'r') { if (typeof v === 'number') N.push(v); else if (eData(v)) N.push(v.d); } else if (v !== null) N.push(num(v, nome(a))); }); return N; }
    const somma = N => { let s = 0, e = 0; for (const n of N) { const y = n - e, t = s + y; e = t - s - y; s = t; } return s; };
    function condizione(x) { if (eErr(x)) throw x; if (typeof x !== 'string') return v => (x === null ? v === null || v === '' : uguale(v, x)); const m = /^(<=|>=|<>|=|<|>)?([\s\S]*)$/.exec(x), k = m[1] || '=', t = m[2], n = /^\s*[-+]?\d+([.,]\d+)?\s*$/.test(t) ? +t.replace(',', '.') : null; if (n !== null) return v => { const y = typeof v === 'number' ? v : eData(v) ? v.d : typeof v === 'string' && v.trim() && +v === n ? n : null; return y === null ? k === '<>' : k === '=' ? y === n : k === '<>' ? y !== n : k === '<' ? y < n : k === '>' ? y > n : k === '<=' ? y <= n : y >= n; };
      const re = new RegExp('^' + t.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[\\s\\S]*').replace(/\?/g, '[\\s\\S]') + '$', 'i'), T = t.toLowerCase(); return v => { const s = typeof v === 'string' ? v : v == null ? '' : typeof v === 'boolean' ? testo(v) : null; if (k === '=' || k === '<>') { const si = s !== null && (t === '' ? s === '' : re.test(s)); return k === '=' ? si : !si; } if (s === null || v == null) return false; const d = s.toLowerCase().localeCompare(T); return k === '<' ? d < 0 : k === '>' ? d > 0 : k === '<=' ? d <= 0 : d >= 0; }; }
    function uguale(a, b) { return confronta(a, b) === 0; }
    function confronta(a, b) { const t = v => (eData(v) ? v.d : v), ord = v => (typeof v === 'number' ? 0 : typeof v === 'string' ? 1 : 2); a = t(a); b = t(b); if (a == null) a = typeof b === 'string' ? '' : typeof b === 'boolean' ? false : 0; if (b == null) b = typeof a === 'string' ? '' : typeof a === 'boolean' ? false : 0; if (ord(a) !== ord(b)) return ord(a) - ord(b); if (typeof a === 'string') return a.toLowerCase().localeCompare(b.toLowerCase()); return a < b ? -1 : a > b ? 1 : 0; }
    const ds = (N, campione) => { if (N.length < (campione ? 2 : 1)) throw err(campione ? 'pochi' : 'vuoto'); const m = somma(N) / N.length; return Math.sqrt(somma(N.map(n => (n - m) * (n - m))) / (N.length - (campione ? 1 : 0))); };
    const tondo = (n, d) => { const p = Math.pow(10, Math.abs(d)), s = n < 0 ? -1 : 1, a = Math.abs(n); if (d < 0) return s * Math.round(a / p) * p; const x = +(a + 'e' + d); return s * (isFinite(x) ? +(Math.round(x + 1e-9 * (x < 1e5 ? 1 : 0)) + 'e-' + d) : Math.round(a * p) / p); };
    // le righe di due aree affiancate: la condizione guarda la prima, si prende la seconda
    function coppie(a, f) { const z = calc(a[0], f), u = a[2] ? calc(a[2], f) : z, si = condizione(uno(calc(a[1], f))), N = []; if (!z || !z.z || !u || !u.z) throw err('area2'); const Z = z.z, U = u.z; for (let r = Z.r1; r <= Z.r2; r++) for (let c = Z.c1; c <= Z.c2; c++) if (si(leggiCella(Z.f, r, c))) { const v = leggiCella(U.f, U.r1 + r - Z.r1, U.c1 + c - Z.c1); if (eErr(v)) throw v; if (typeof v === 'number') N.push(v); else if (eData(v)) N.push(v.d); } return N; }
    const FN = {
      SUM: (a, f) => somma(numeri(a, f)), COUNT: (a, f) => { let n = 0; for (const x of a) gira(x, f, v => { if (typeof v === 'number' || eData(v)) n++; }); return n; }, COUNTA: (a, f) => { let n = 0; for (const x of a) gira(x, f, v => { if (v !== null && v !== '') n++; }); return n; },
      AVERAGE: (a, f) => { const N = numeri(a, f); if (!N.length) throw err('vuoto', a.length === 1 ? nome(a[0]) : ''); return somma(N) / N.length; }, MEDIAN: (a, f) => { const N = numeri(a, f).sort((x, y) => x - y), m = N.length >> 1; if (!N.length) throw err('vuoto'); return N.length % 2 ? N[m] : (N[m - 1] + N[m]) / 2; },
      MIN: (a, f) => numeri(a, f).reduce((m, n) => (m === null || n < m ? n : m), null) || 0, MAX: (a, f) => numeri(a, f).reduce((m, n) => (m === null || n > m ? n : m), null) || 0,
      COUNTIF: (a, f) => { const si = condizione(uno(calc(a[1], f))); let n = 0; gira(a[0], f, v => { if (!eErr(v) && si(v)) n++; }); return n; }, SUMIF: (a, f) => somma(coppie(a, f)), AVERAGEIF: (a, f) => { const N = coppie(a, f); if (!N.length) throw err('vuoto'); return somma(N) / N.length; },
      ROUND: (a, f) => tondo(numero(a[0], f), a[1] ? Math.max(-12, Math.min(12, Math.trunc(numero(a[1], f)))) : 0), ABS: (a, f) => Math.abs(numero(a[0], f)), INT: (a, f) => Math.floor(numero(a[0], f)), EXP: (a, f) => Math.exp(numero(a[0], f)), PI: () => Math.PI,
      SQRT: (a, f) => { const n = numero(a[0], f); if (n < 0) throw err('radice', nome(a[0])); return Math.sqrt(n); }, LN: (a, f) => { const n = numero(a[0], f); if (n <= 0) throw err('log', nome(a[0])); return Math.log(n); }, LOG10: (a, f) => { const n = numero(a[0], f); if (n <= 0) throw err('log', nome(a[0])); return Math.log10(n); },
      POWER: (a, f) => potenza(numero(a[0], f), numero(a[1], f)), IF: (a, f) => (vero(a[0], f) ? uno(calc(a[1], f)) : a[2] ? uno(calc(a[2], f)) : false), NOT: (a, f) => !vero(a[0], f), TODAY: () => ({ d: B.oggi() }),
      IFERROR: (a, f) => { let v; try { v = uno(calc(a[0], f)); } catch (e) { if (!e || !e.e) throw e; v = e; } return eErr(v) ? uno(calc(a[1], f)) : v; },
      AND: (a, f) => logici(a, f).every(Boolean), OR: (a, f) => logici(a, f).some(Boolean), 'STDEV.S': (a, f) => ds(numeri(a, f), 1), 'STDEV.P': (a, f) => ds(numeri(a, f), 0),
      CONCATENATE: (a, f) => { let s = ''; for (const x of a) gira(x, f, v => { if (eErr(v)) throw v; s += testo(v); }); return s; },
      VLOOKUP: (a, f) => { const x = uno(calc(a[0], f)), t = calc(a[1], f), k = Math.trunc(numero(a[2], f)), circa = a[3] ? vero(a[3], f) : true; if (eErr(x)) throw x; if (!t || !t.z) throw err('area2'); const z = t.z; if (k < 1 || k > z.largo) throw err('colonna', String(k)); let ok = -1; if (!circa) { const si = typeof x === 'string' ? condizione(x.replace(/^(?=[<>=])/, '=')) : v => v !== null && uguale(v, x); for (let r = z.r1; r <= z.r2 && ok < 0; r++) if (si(leggiCella(z.f, r, z.c1))) ok = r; } else for (let r = z.r1; r <= z.r2; r++) { const v = leggiCella(z.f, r, z.c1); if (v === null || (typeof v === 'string') !== (typeof x === 'string')) continue; if (confronta(v, x) <= 0) ok = r; else break; } if (ok < 0) throw err('nd', testo(x)); return leggiCella(z.f, ok, z.c1 + k - 1); }
    };
    const logici = (a, f) => { const L = []; for (const x of a) gira(x, f, (v, r, c, z) => { if (eErr(v)) throw v; if (z && (v === null || typeof v === 'string')) return; if (typeof v === 'string') throw err('logico', nome(x)); L.push(!!num(v)); }); if (!L.length) throw err('vuoto'); return L; };
    function potenza(a, b) { if (a === 0 && b < 0) throw err('zero'); const n = Math.pow(a, b); if (Number.isNaN(n) || !isFinite(n)) throw err('num'); return n; }
    function calc(a, f) {
      switch (a.t) {
        case 'v': return a.v; case 'x': throw err('rif'); case 'par': return calc(a.a, f);
        case 'r': { const g = quale(a, f); if (g < 0) throw err('foglio', a.f); return leggiCella(g, a.r, a.c); }
        case 'rng': case 'cc': { const z = area(a, f); if (!z) throw err('foglio', a.f); return { z }; }
        case 'neg': { const v = numero(a.a, f); return v === 0 ? 0 : -v; } case 'pc': return numero(a.a, f) / 100; case 'fn': return FN[a.n](a.a, f);
        case 'op': { const k = a.k; if (k === '&') { const x = uno(calc(a.a, f)), y = uno(calc(a.b, f)); if (eErr(x)) throw x; if (eErr(y)) throw y; return testo(x) + testo(y); }
          if (PREC[k] === 1) { const x = uno(calc(a.a, f)), y = uno(calc(a.b, f)); if (eErr(x)) throw x; if (eErr(y)) throw y; const d = confronta(x, y); return k === '=' ? d === 0 : k === '<>' ? d !== 0 : k === '<' ? d < 0 : k === '>' ? d > 0 : k === '<=' ? d <= 0 : d >= 0; }
          const X = uno(calc(a.a, f)), Y = uno(calc(a.b, f)), x = num(X, nome(a.a)), y = num(Y, nome(a.b)); if (k === '+') return eData(X) !== eData(Y) && (eData(X) || eData(Y)) ? { d: x + y } : x + y; if (k === '-') return eData(X) && !eData(Y) ? { d: x - y } : x - y; if (k === '*') return x * y; if (k === '/') { if (y === 0) throw Y === null && nome(a.b) ? err('vuota', nome(a.b)) : err('zero'); return x / y; } return potenza(x, y); }
      }
      throw err('val');
    }
    return { val };
  }
  // 0,1 + 0,2 non deve mostrare 0,30000000000000004: quindici cifre, come Excel
  const pulito = n => (Number.isInteger(n) ? n : +n.toPrecision(15));
  const G0 = Date.UTC(1899, 11, 30), giorno = (y, m, d) => Math.round((Date.UTC(y, m - 1, d) - G0) / 864e5), iso = n => { const d = new Date(G0 + Math.floor(n) * 864e5); return isNaN(d) ? '' : d.toISOString().slice(0, 10); };
  const giornoDi = s => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s); if (!m) return null; const n = giorno(+m[1], +m[2], +m[3]); return iso(n) === s ? n : null; };
  // gli errori in parole semplici: [frase con #, quello che va al posto di #]
  const FRASI = { zero: 'Stai dividendo per zero.', vuota: 'La cella # è vuota.', ciclo: 'Questa formula dipende da se stessa.', rif: 'Questa formula usava una cella che non c\'è più.', foglio: 'Il foglio «#» non c\'è.', testo: 'Nella cella # c\'è un testo, non un numero.', logico: 'Nella cella # serve vero o falso.', nd: 'Non trovo «#» nella prima colonna.', vuoto: 'Qui non ci sono numeri.', pochi: 'Servono almeno due numeri.', num: 'Il risultato è troppo grande o non esiste.', radice: 'La radice di un numero negativo non esiste.', log: 'Il logaritmo vuole un numero maggiore di zero.', area: 'Qui serve una cella sola, non un gruppo.', area2: 'Qui serve un gruppo di celle, per esempio A1:B5.', colonna: 'La colonna # non fa parte del gruppo di celle.', val: 'Questa formula non si può calcolare.' };
  const SENZA = { testo: 'Qui c\'è un testo, non un numero.', logico: 'Qui serve vero o falso.' };
  const frase = v => { if (v.e === 'scritta') return [v.m, v.q || '']; const t = !v.q && SENZA[v.e] ? SENZA[v.e] : FRASI[v.e] || FRASI.val; return [t, v.q || '']; };
  const SIGLE = { zero: '#DIV/0!', vuota: '#DIV/0!', rif: '#REF!', foglio: '#REF!', nd: '#N/A', num: '#NUM!', radice: '#NUM!', log: '#NUM!', scritta: '#NAME?' }, sigla = v => SIGLE[v.e] || '#VALUE!';
  // cerca una funzione mentre si scrive
  const suggerisci = (t, it) => { const s = t.toUpperCase(); return s ? Object.keys(IT).filter(n => IT[n].startsWith(s) || n.startsWith(s)).sort((a, b) => (it ? IT[a].length - IT[b].length : a.length - b.length)).slice(0, 6).map(n => ({ n, t: it ? IT[n] : n, d: AIUTO[n] })) : []; };
  // la parola che si sta scrivendo, e la funzione fra le cui parentesi si è
  const dentro = (t, p) => { const x = t.slice(0, p).replace(/"(?:[^"]|"")*"/g, m => '_'.repeat(m.length)); if (x[0] !== '=' || /"/.test(x)) return {}; const m = /(?:^=|[=(+\-*/^&<>;,:\s])([A-Za-z][A-Za-z.]*)$/.exec(x), L = []; for (const y of x.matchAll(/([A-Za-z][\w.]*)?\(|\)/g)) { if (y[0] === ')') L.pop(); else L.push(DA[(y[1] || '').toUpperCase()] || ''); } return { parola: m ? m[1] : '', da: m ? p - m[1].length : p, fn: L.filter(Boolean).pop() || '' }; };
  return { IT, AIUTO, ESEMPI, FRASI, SENZA, MAXR, MAXC, leggi, scrivi, sposta, struttura, rinominaFoglio, motore, lettera, colonna, nomeCella, nomeFoglio, frase, sigla, pulito, giorno, giornoDi, iso, eErr, eData, suggerisci, dentro, parse };
});
