/* Versioni dei lavori fatti nell'app (docs/STRUTTURA.md, «Versioni»): la logica, senza pagina. Mai il materiale di chi studia.
   Una versione = { t, da: 'io' | 'ia' | 'torna', s: la fotografia del lavoro (testo JSON) }. Codici come in web/miei.js, più
   lv:<lavoro> per i testi di un progetto, percorso, concorso o tesi.
   foto(st, id) legge, rimetti(st, id, s, ora) rimette al posto del lavoro di adesso. Modulo puro: si prova con require. */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.VERSIONI = f(); })(typeof self !== 'undefined' ? self : this, function () {
  const ogg = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {}), cp = x => JSON.parse(JSON.stringify(x)), vivo = v => v && typeof v === 'object' && !v.via && !v.del;
  const PIENE = 30, TETTO = 3e6, G = 864e5;
  // le date di modifica non sono contenuto: senza, due fotografie uguali si riconoscono
  const senza = v => { const o = Object.assign({}, v); delete o.ts; delete o.mod; return o; }, scegli = (M, f) => { const o = {}; for (const k of Object.keys(ogg(M)).sort()) if (vivo(M[k]) && f(M[k], k)) o[k] = senza(M[k]); return o; };
  const carte = (st, k) => scegli(st.cards, c => c.q && (c.ex || 'senza') === k), FUORI = ['diario'];
  function foto(st, id) {
    const t = String(id).slice(0, 2), k = String(id).slice(3); let d = null;
    if (t === 'sc') { const x = ogg(ogg(st.miei).scritti)[k]; if (vivo(x)) d = Object.assign({ n: x.n, testo: x.testo }, x.all && x.all.length ? { all: x.all } : {}, x.ia && x.ia.length ? { ia: x.ia } : {}); }
    else if (t === 'sk') { const x = ogg(ogg(st.miei).schemi)[k]; if (vivo(x) && (x.L || []).length) { d = senza(x); delete d.at; } }
    else if (t === 'tb') { const x = ogg(ogg(st.miei).tabelle)[k]; if (vivo(x) && (x.fogli || []).some(f => f && f.d)) { d = senza(x); delete d.at; } }
    else if (t === 'lz') { const x = ogg(st.lezioniMie)[k]; if (vivo(x)) d = senza(x); }
    else if (t === 'fg') { const F = ogg(st.fogli), f = scegli(F.f, v => v.tav === k); if (Object.keys(f).length) d = { f, m: scegli(F.m, v => v.tav === k) }; }
    else if (t === 'nt') { const n = scegli(ogg(st.lettura).note, v => v.path === k); if (Object.keys(n).length) d = { n }; }
    else if (t === 'di') { const x = ogg(st.lavori)[k], r = vivo(x) ? scegli(ogg(x.dati).diario, v => v.testo) : {}; if (Object.keys(r).length) d = { r }; }
    else if (t === 'mz') { const c = {}; for (const [i, v] of Object.entries(carte(st, k))) c[i] = { q: v.q, a: v.a }; if (Object.keys(c).length) d = { c }; }
    else if (t === 'lv') { const x = ogg(st.lavori)[k]; if (vivo(x)) { const y = cp(ogg(x.dati)); for (const z of FUORI) delete y[z]; d = { n: x.n, dati: y }; } }
    return d ? JSON.stringify(d) : '';
  }
  // tutto quello che ha versioni, adesso
  function tutti(st) {
    const o = [], piu = (p, L) => { for (const k of new Set(L)) if (k) o.push(p + ':' + k); }, K = M => Object.keys(ogg(M)).filter(k => vivo(M[k]));
    piu('sc', K(ogg(st.miei).scritti)); piu('sk', K(ogg(st.miei).schemi)); piu('tb', K(ogg(st.miei).tabelle)); piu('lz', K(st.lezioniMie)); piu('fg', Object.values(ogg(ogg(st.fogli).f)).filter(vivo).map(v => v.tav)); piu('nt', Object.values(ogg(ogg(st.lettura).note)).filter(vivo).map(v => v.path));
    piu('di', K(st.lavori)); piu('lv', K(st.lavori)); piu('mz', Object.values(ogg(st.cards)).filter(c => vivo(c) && c.q).map(c => c.ex || 'senza')); return o;
  }
  // rimette una fotografia. Le voci nate dopo si tolgono con la loro data (così non tornano dal telefono); le flashcard nate dopo restano
  function sopra(M, V, mio, ora) { for (const [k, v] of Object.entries(M)) if (vivo(v) && mio(v) && !V[k]) M[k] = { via: ora, ts: ora }; for (const [k, v] of Object.entries(V)) M[k] = Object.assign({}, v, { ts: ora }); }
  function rimetti(st, id, s, ora) {
    const t = String(id).slice(0, 2), k = String(id).slice(3), d = JSON.parse(s);
    if (t === 'sc') { const x = ogg(ogg(st.miei).scritti)[k]; if (!vivo(x)) return false; delete x.all; delete x.ia; Object.assign(x, d, { ts: ora }); }
    else if (t === 'sk') { const S = ogg(ogg(st.miei).schemi); if (!vivo(S[k])) return false; S[k] = Object.assign({ at: S[k].at }, d, { ts: ora }); }
    else if (t === 'tb') { const S = ogg(ogg(st.miei).tabelle); if (!vivo(S[k])) return false; S[k] = Object.assign({ at: S[k].at }, d, { ts: ora }); }
    else if (t === 'lz') { st.lezioniMie = ogg(st.lezioniMie); st.lezioniMie[k] = Object.assign({}, d, { ts: ora }); }
    else if (t === 'fg') { const F = st.fogli = ogg(st.fogli); F.f = ogg(F.f); F.m = ogg(F.m); sopra(F.f, ogg(d.f), v => v.tav === k, ora); sopra(F.m, ogg(d.m), v => v.tav === k, ora); }
    else if (t === 'nt') { const L = st.lettura = ogg(st.lettura); L.note = ogg(L.note); for (const [i, v] of Object.entries(L.note)) if (vivo(v) && v.path === k && !ogg(d.n)[i]) delete L.note[i]; for (const [i, v] of Object.entries(ogg(d.n))) L.note[i] = Object.assign({}, v, { ts: ora }); }
    else if (t === 'di') { const x = ogg(st.lavori)[k]; if (!vivo(x)) return false; x.dati = ogg(x.dati); const r = {}; for (const [i, v] of Object.entries(ogg(d.r))) r[i] = Object.assign({}, v); x.dati.diario = r; x.mod = ora; }
    else if (t === 'mz') { st.cards = ogg(st.cards); for (const [i, v] of Object.entries(ogg(d.c))) { const c = st.cards[i]; if (vivo(c)) { c.q = v.q; c.a = v.a; c.ts = ora; } else st.cards[i] = { q: v.q, a: v.a, ex: k === 'senza' ? '' : k, u: null, at: new Date(ora).toISOString().slice(0, 10), nuova: 1 }; } }
    else if (t === 'lv') { const x = ogg(st.lavori)[k]; if (!vivo(x)) return false; const y = cp(ogg(d.dati)); for (const z of FUORI) if (ogg(x.dati)[z]) y[z] = x.dati[z]; x.n = d.n || x.n; x.dati = y; x.mod = ora; }
    else return false; return true;
  }
  // tutte le ultime, poi l'ultima di ogni giorno per un mese, poi l'ultima di ogni settimana; e mai più di tanto spazio
  function sfoltisci(L, ora) {
    const S = [...L].sort((a, b) => b.t - a.t), o = [], visti = new Set(); S.forEach((v, i) => { if (i < PIENE) { o.push(v); return; } const g = Math.floor(v.t / G), k = ora - v.t < 30 * G ? 'g' + g : 's' + Math.floor((g + 3) / 7); if (!visti.has(k)) { visti.add(k); o.push(v); } });
    let n = 0; return o.filter((v, i) => { n += v.s.length; return i < 2 || n <= TETTO; }).reverse();
  }
  function aggiungi(L, v) { const u = L[L.length - 1]; if (!v.s || (u && u.s === v.s)) return L; return sfoltisci(L.concat([v]), v.t); }
  const unisci = (a, b, ora) => { const m = new Map(); for (const v of [...(a || []), ...(b || [])]) if (v && +v.t && typeof v.s === 'string' && v.s.length < TETTO) m.set(v.t + v.s.length, { t: +v.t, da: ['ia', 'torna'].includes(v.da) ? v.da : 'io', s: v.s }); return sfoltisci([...m.values()], ora); };
  const peso = L => L.reduce((n, v) => n + v.s.length, 0);
  // confronto riga per riga: [segno, testo] con '-' tolta, '+' aggiunta, ' ' uguale
  function confronta(a, b) {
    let A = String(a).split('\n'), B = String(b).split('\n'), i = 0; const capo = [], coda = []; while (i < A.length && i < B.length && A[i] === B[i]) capo.push([' ', A[i++]]); A = A.slice(i); B = B.slice(i); while (A.length && B.length && A[A.length - 1] === B[B.length - 1]) { coda.unshift([' ', A.pop()]); B.pop(); }
    const o = []; if (A.length * B.length > 4e6) { for (const x of A) o.push(['-', x]); for (const x of B) o.push(['+', x]); return capo.concat(o, coda); }
    const W = B.length + 1, T = new Uint32Array((A.length + 1) * W); for (let x = A.length - 1; x >= 0; x--) for (let y = B.length - 1; y >= 0; y--) T[x * W + y] = A[x] === B[y] ? T[(x + 1) * W + y + 1] + 1 : Math.max(T[(x + 1) * W + y], T[x * W + y + 1]);
    let x = 0, y = 0; while (x < A.length || y < B.length) { if (x < A.length && y < B.length && A[x] === B[y]) { o.push([' ', A[x]]); x++; y++; } else if (y >= B.length || (x < A.length && T[(x + 1) * W + y] >= T[x * W + y + 1])) o.push(['-', A[x++]]); else o.push(['+', B[y++]]); } return capo.concat(o, coda);
  }
  // la fotografia in parole, senza codici
  const NO = /^(p|k|id|uid|tav|path|pag|ord|x|y|w|h|c|colore|ex|at|d|ts|mod|a|i|j|box|versioni|ia|livello)$/;
  function parole(s) { const o = [], giro = (v, l) => { if (v == null || typeof v === 'boolean' || l > 8) return; if (typeof v === 'string' || typeof v === 'number') { if (String(v).trim()) o.push(...String(v).split('\n')); return; } for (const [k, x] of Object.entries(v)) { if (l && NO.test(k) && !(k === 'a' && (typeof x === 'string') && v.q)) continue; giro(x, l + 1); } }; try { giro(JSON.parse(s), 0); } catch (e) { return ''; } return o.join('\n'); }
  return { PIENE, TETTO, foto, tutti, rimetti, sfoltisci, aggiungi, unisci, peso, confronta, parole };
});
