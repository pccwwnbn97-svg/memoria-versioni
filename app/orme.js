/* Le orme (docs/STRUTTURA.md, «Sincronizzazione»): che cosa è cambiato, quando e dove, voce per voce. Modulo puro; lo usa PORTA.unisci.
   I dati si dividono in voci con un percorso: «cards / codice», «miei / scritti / codice»… Ogni voce ha un'orma [volta, ora, dispositivo, impronta, visti, noti]:
   - volta: pari se la voce c'è, dispari se è stata tolta. Cresce a ogni eliminazione e a ogni ritorno: così una voce tolta non torna
     per una modifica fatta altrove senza saperlo, ma torna se la rimetti tu.
   - ora: un orologio che non va mai indietro rispetto a quello che ha già visto; un dispositivo con la data sbagliata non vince per sempre.
   - visti: per i testi, che cosa aveva visto chi ha scritto; noti: che cosa è arrivato dopo (diventa «visti» alla prossima modifica). Se due hanno scritto senza vedersi, resta il più recente e l'altro va in «doppie».
   Vince l'orma più grande. È un ordine unico per tutti: unire in un ordine o in un altro, una volta o due, dà lo stesso risultato. */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(require('./penna')); else root.ORME = f(root.PENNA); })(typeof self !== 'undefined' ? self : this, function (PENNA) {
  const V = 1, SEP = '\n', ogg = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {}), eOgg = x => !!x && typeof x === 'object' && !Array.isArray(x), BRUTTE = new Set(['__proto__', 'constructor', 'prototype']);
  // restano su questo dispositivo: il registro dell'IA della tesi, contatori e la data dell'ultima apertura
  const QUI = new Set(['registroIA', 'last', 'v', 'momenti']);
  // mappe dove la voce tolta resta segnata: se manca del tutto non è un'eliminazione (può averla tagliata un limite o una versione vecchia)
  const SEGNATE = new Set(['miei', 'lavori', 'siti', 'parole', 'fogli', 'fuori', 'scoperte', 'lezioni', 'lezioniMie', 'basi', 'daDove', 'chat', 'penna', 'aula', 'libreria']);
  const DUE = new Set(['miei', 'lettura', 'sedute', 'modo', 'curioso', 'fogli', 'menu', 'aspetto', 'libreria', 'chat', 'profilo']), INTERE = new Set(['sessioni', 'ripasso', 'fuoriSett', 'modi']);
  const LISTE = { eventi: e => e && e.uid, tentativi: t => t && t.id + '|' + t.d, prove: p => p && p.id };   // liste che sono voci con un codice
  const SOMME = new Set(['ripLog', 'prove', 'sim']);   // registri che si sommano e basta

  // testo sempre uguale per lo stesso valore, in qualunque ordine siano i campi
  function canon(v) { if (v === undefined) return 'null'; if (v === null || typeof v !== 'object') return JSON.stringify(v) || 'null'; if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']'; return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}'; }
  function impronta(t) { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); }

  /* ---------- i percorsi dei file non escono ---------- */
  const ASS = /^(?:\/(?!\/)|~\/|[A-Za-z]:[\\/]|\\\\|file:)[^\n]{1,2000}$/, CAMPI = new Set(['path', 'percorso', 'cartella', 'dir']), nomeDi = p => String(p).split(/[\\/]/).filter(Boolean).pop() || '', percorso = s => ASS.test(s) && /[\\/].*[\\/]/.test(s);
  function fuori(v, k) { if (typeof v === 'string') return CAMPI.has(k) ? nomeDi(v) : percorso(v) ? nomeDi(v) : v; if (Array.isArray(v)) return v.map(x => fuori(x)); if (!eOgg(v)) return v; const o = {}; for (const [q, x] of Object.entries(v)) if (!percorso(q.replace(/^[a-z]{2}:/, '')) && !BRUTTE.has(q)) o[q] = fuori(x, q); return o; }
  // arriva una voce senza percorsi: dove qui il percorso c'è già, per lo stesso file, resta quello di qui
  function dentro(n, qui) { if (typeof n === 'string') return typeof qui === 'string' && n !== qui && nomeDi(qui) === n && /[\\/]/.test(qui) ? qui : n; if (Array.isArray(n)) return Array.isArray(qui) ? n.map((x, i) => dentro(x, qui[i])) : n; if (!eOgg(n) || !eOgg(qui)) return n; const o = {}; for (const [k, x] of Object.entries(n)) o[k] = k in qui ? dentro(x, qui[k]) : x; return o; }

  /* ---------- dal piano alle voci e ritorno ---------- */
  function dividi(st) {
    const m = {}, p = (L, v) => { if (v !== undefined && !L.some(k => BRUTTE.has(k) || String(k).includes(SEP))) m[L.join(SEP)] = v; };
    const lista = (L, v, f) => { const n = new Set(); for (const x of v) { const id = f(x); if (id == null || n.has(String(id))) continue; n.add(String(id)); p([...L, '#' + id], x); } };
    const mappa = (L, v, due) => { for (const [k, x] of Object.entries(v)) if (due && eOgg(x) && !+x.via) for (const [q, y] of Object.entries(x)) p([...L, k, q], y); else p([...L, k], x); };
    for (const [k, v0] of Object.entries(ogg(st))) {
      if (QUI.has(k) || v0 === undefined) continue; const v = fuori(v0, k);
      if (Array.isArray(v)) { if (LISTE[k] && !SOMME.has(k)) lista([k], v, LISTE[k]); else p([k], v); continue; }
      if (!eOgg(v) || INTERE.has(k)) { p([k], v); continue; }
      if (k === 'lettura') { mappa([k], { note: ogg(v.note) }, true); if (v.domande !== undefined) p([k, 'domande'], v.domande); continue; }   // le pagine viste sono legate al file di questo computer
      if (k === 'proveEsame') { for (const [e, x] of Object.entries(v)) { lista([k, e, 'prove'], Array.isArray(ogg(x).prove) ? x.prove : [], LISTE.prove); if (Array.isArray(ogg(x).sim)) p([k, e, 'sim'], x.sim); } continue; }
      if (k === 'lavori') { for (const [id, x] of Object.entries(v)) { if (!eOgg(x)) continue; const { dati, ...r } = x; p([k, id, '.'], r); for (const [q, y] of Object.entries(ogg(dati))) if (eOgg(y)) { p([k, id, 'dati', q, '{}'], 1); for (const [z, w] of Object.entries(y)) p([k, id, 'dati', q, z], w); } else p([k, id, 'dati', q], y); } continue; }
      if (k === 'aula') { for (const [id, x] of Object.entries(v)) for (const [q, y] of Object.entries(ogg(x))) if (eOgg(y) && q !== 'tr') mappa([k, id, q], y); else p([k, id, q], y); continue; }
      if (k === 'penna') { mappa([k], v, true); continue; }
      mappa([k], v, DUE.has(k));
    }
    return m;
  }
  const inLista = L => (L.length === 2 && LISTE[L[0]] && !SOMME.has(L[0]) ? LISTE[L[0]] : L.length === 4 && L[0] === 'proveEsame' && L[2] === 'prove' ? LISTE.prove : null);
  // mette (o toglie, se v è undefined) una voce nel piano; tocca solo quella
  function metti(st, per, v) {
    const L = per.split(SEP), f = inLista(L); if (L.some(k => BRUTTE.has(k))) return st; let o = st; const giu = (k, lis) => { if (lis ? !Array.isArray(o[k]) : !eOgg(o[k])) { if (v === undefined) return false; o[k] = lis ? [] : {}; } o = o[k]; return true; };
    if (L[0] === 'lavori') { if (!giu('lavori') || !giu(L[1])) return st; if (L[2] === '.') { if (v === undefined) return st; const dati = o.dati; for (const k of Object.keys(o)) delete o[k]; Object.assign(o, v); if (dati && !+v.del) o.dati = dati; return st; } if (+o.del) return st; for (const k of L.slice(2, L[L.length - 1] === '{}' ? undefined : -1)) { if (k === '{}') return st; if (!giu(k)) return st; } }
    else for (const [i, k] of L.slice(0, -1).entries()) if (!giu(k, f && i === L.length - 2)) return st;
    const u = L[L.length - 1];
    if (f) { const i = o.findIndex(x => '#' + f(x) === u); if (v === undefined) { if (i >= 0) o.splice(i, 1); } else if (i >= 0) o[i] = dentro(v, o[i]); else o.push(v); return st; }
    if (v === undefined) delete o[u]; else o[u] = dentro(v, o[u]); return st;
  }

  /* ---------- le orme ---------- */
  const tolta = v => v === undefined || (eOgg(v) && !!(+v.via || v.del === true || +v.del)), testa = p => p.split(SEP, 1)[0], somma = p => SOMME.has(testa(p)) || p.endsWith(SEP + 'sim'), pagina = p => p.startsWith('penna' + SEP + 'p' + SEP);
  const oreDi = (v, lim) => { let t = 0; for (const k of ['ts', 'mod', 'last', 'at', 'colMod']) { const x = ogg(v)[k], n = typeof x === 'number' ? x : typeof x === 'string' && /^\d{4}-\d\d-\d\d/.test(x) ? Date.parse(x.slice(0, 10) + 'T12:00:00Z') : 0; if (n > t && n <= lim) t = n; } return t; };
  const RANGO = { skip: 1, half: 2, ok: 3 }, prima = (p, v, ora) => oreDi(v, ora) || (testa(p) === 'days' ? RANGO[v] || 0 : 1 + Math.min(900, canon(v).length));
  const LUNGO = 40, daTenere = p => /^(notes|lavori|miei|chat|aula|dubbi|weak|cards|lezioniMie|parole|fuori|scoperte|lettura|fogli|phd|istrEsame)\n/.test(p);
  const testi = (v, L) => { L = L || []; if (typeof v === 'string') { if (v.trim()) L.push(v); } else if (v && typeof v === 'object') for (const x of Object.values(v)) testi(x, L); return L; };
  // che cosa andrebbe perso: un testo di chi perde che chi vince non ha già dentro
  const perso = (p, vince, perde) => { if (!daTenere(p) || tolta(perde) || p.startsWith('doppie')) return false; const W = tolta(vince) ? [] : testi(vince); return testi(perde).some(t => (t.length >= LUNGO || /^(notes|aula)\n/.test(p) && /\s/.test(t)) && !W.some(x => x.includes(t))); };
  const regVuoto = () => ({ o: Object.create(null), max: 0 });
  const daJson = r => { const q = regVuoto(); q.max = +ogg(r).max || 0; for (const [k, x] of Object.entries(ogg(ogg(r).o))) if (Array.isArray(x) && Number.isInteger(x[0]) && x[0] >= 0 && isFinite(x[1]) && typeof x[2] === 'string') q.o[k] = x; return q; };

  const piuVisti = (...L) => { const o = {}; for (const x of L) for (const [d, t] of Object.entries(ogg(x))) if (t > (o[d] || 0)) o[d] = t; return o; };
  // aggiorna le orme guardando com'è adesso il piano. Restituisce { reg, cambiate, sparite }: con «prova» non tocca niente
  function segna(reg, m, ora, disp, opz) {
    const r = { o: Object.assign(Object.create(null), reg.o), max: reg.max || 0 }, O = opz || {}; let cambiate = 0; const sparite = [], t = () => (r.max = Math.max(ora, r.max + 1)), segui = (p, x) => (daTenere(p) ? [piuVisti(x[4], x[5], { [x[2]]: x[1] })] : []);
    for (const [p, v] of Object.entries(m)) {
      const x = r.o[p], h = impronta(canon(v)), via = tolta(v);
      if (!x) { const q = Math.min(prima(p, v, ora), ora); if (q > r.max) r.max = q; r.o[p] = [via ? 1 : 0, q, disp, h]; cambiate++; continue; }
      if (x[3] === h && (x[0] % 2 === 1) === via) continue;
      const e = (x[0] % 2 === 1) === via ? x[0] : x[0] + 1, n = [e, t(), disp, h, ...segui(p, x)]; r.o[p] = n; cambiate++;
    }
    for (const [p, x] of Object.entries(r.o)) if (!(p in m) && x[0] % 2 === 0) {
      const L = p.split(SEP); if (!O.tutte && SEGNATE.has(L[0])) { if (L[0] !== 'lavori' || L[2] === '.' || !(['lavori', L[1], '.'].join(SEP) in m) || tolta(m[['lavori', L[1], '.'].join(SEP)])) continue; }
      if (L[0] === 'lettura' && L[1] !== 'note') continue; sparite.push(p); r.o[p] = [x[0] + 1, t(), disp, '', ...segui(p, x)]; cambiate++;
    }
    return { reg: r, cambiate, sparite };
  }
  // l'ordine unico: volta, ora, dispositivo, e da ultimo il contenuto
  const confronta = (a, va, b, vb) => a[0] - b[0] || a[1] - b[1] || (a[2] < b[2] ? -1 : a[2] > b[2] ? 1 : 0) || (() => { const x = canon(va), y = canon(vb); return x < y ? -1 : x > y ? 1 : 0; })();
  const vistoDa = (a, b) => a[2] === b[2] ? a[1] >= b[1] : (ogg(a[4])[b[2]] || 0) >= b[1];   // chi ha scritto «a» aveva già visto «b»
  const sommate = (a, b) => { const M = new Map(); for (const L of [a, b]) for (const x of Array.isArray(L) ? L : []) { const c = canon(x); if (!M.has(c)) M.set(c, x); } return [...M.entries()].sort(([c, x], [d, y]) => { const p = String(ogg(x).d || ''), q = String(ogg(y).d || ''); return p < q ? -1 : p > q ? 1 : c < d ? -1 : c > d ? 1 : 0; }).map(e => e[1]); };
  // due documenti { v, o: orme, m: voci } → uno. Non cambia quelli che riceve
  function unisci(A, B) {
    const o = Object.create(null), m = Object.create(null), D = []; const conti = { nuovi: 0, aggiornati: 0, tolti: 0, doppie: 0 };
    for (const p of new Set([...Object.keys(A.o), ...Object.keys(B.o)])) {
      const a = A.o[p], b = B.o[p], va = A.m[p], vb = B.m[p];
      if (!a || !b) { o[p] = a || b; const v = a ? va : vb; if (v !== undefined) m[p] = v; if (!a && v !== undefined && !tolta(v)) conti.nuovi++; continue; }
      if (a[3] === b[3] && a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && !a[5] && !b[5]) { o[p] = a; const v = va === undefined ? vb : va; if (v !== undefined) m[p] = v; continue; }
      const c = confronta(a, va, b, vb), w = (c >= 0 ? a : b).slice(), vw = c >= 0 ? va : vb, l = c >= 0 ? b : a, vl = c >= 0 ? vb : va; let v = vw;
      if (somma(p)) v = sommate(va, vb); else if (pagina(p) && PENNA && va && vb) v = pagine(va, vb);
      else if (w[3] !== l[3] && l[0] >= w[0] - 1 && !vistoDa(w, l) && perso(p, vw, vl)) D.push([p, l, vl]);
      if (v !== vw) w[3] = impronta(canon(v));
      if (daTenere(p)) { const q = piuVisti(a[4], a[5], { [a[2]]: a[1] }, b[4], b[5], { [b[2]]: b[1] }); w[4] = ogg(w[4]); if (Object.entries(q).some(([d, t]) => t > (w[4][d] || 0) && !(d === w[2] && t <= w[1]))) w[5] = q; else w.length = Object.keys(w[4]).length ? 5 : 4; } o[p] = w; if (v !== undefined) m[p] = v;
      if (c < 0 && w[3] !== a[3]) { if (tolta(v) && !tolta(va)) conti.tolti++; else if (!tolta(v)) conti.aggiornati++; }
    }
    // le versioni che non hanno vinto restano da parte finché non decidi tu
    for (const [p, l, v] of D) { const k = 'doppie' + SEP + impronta(p + SEP + canon(v)), x = { p, v, t: l[1], d: l[2], ...(Object.keys(ogg(l[4])).length ? { visti: l[4] } : {}) }, n = [0, l[1], l[2], impronta(canon(x))]; if (!o[k]) conti.doppie++; if (!o[k] || confronta(o[k], m[k], n, x) < 0) { o[k] = n; m[k] = x; } }
    // non serve tenere da parte una versione che è solo un passo prima di un'altra, o che un'altra (o quella che ha vinto) contiene già
    const K = Object.keys(m).filter(k => k.startsWith('doppie' + SEP) && ogg(m[k]).p), copre = (q, k) => { const x = m[k], y = m[q]; if (y.p !== x.p) return false; if ((ogg(y.visti)[x.d] || 0) >= x.t) return true; return !perso(x.p, y.v, x.v) && (perso(x.p, x.v, y.v) || confronta(o[q], y, o[k], x) > 0); };
    const inutili = K.filter(k => (!tolta(m[m[k].p]) && !perso(m[k].p, m[m[k].p], m[k].v)) || K.some(q => q !== k && copre(q, k))); for (const k of inutili) { delete m[k]; delete o[k]; }
    // di un lavoro eliminato resta solo il segno, e niente da decidere
    const via = p => { const L = p.split(SEP); return L[0] === 'lavori' && L[2] !== '.' && tolta(m[[L[0], L[1], '.'].join(SEP)]) && !!o[[L[0], L[1], '.'].join(SEP)]; }; for (const p of Object.keys(o)) if (via(p) || p.startsWith('doppie' + SEP) && ogg(m[p]).p && via(m[p].p)) { delete o[p]; delete m[p]; }
    return { doc: { v: V, o, m }, conti };
  }
  // il documento da mandare: le voci che ci sono e i segni di quelle tolte
  const documento = (reg, m) => { const o = Object.create(null), n = Object.create(null); for (const [p, x] of Object.entries(reg.o)) if (p in m || x[0] % 2 === 1) { o[p] = x; if (p in m) n[p] = m[p]; } return { v: V, o, m: n }; };
  function pagine(a, b) { const [x, y] = canon(a) < canon(b) ? [a, b] : [b, a], u = PENNA.unisciPagine(x, y); return u; }
  // le orme dopo che il piano ha ripulito le voci: stesso momento, impronta di com'è qui. Niente falsi cambiamenti
  function riallinea(reg, m) { for (const [p, v] of Object.entries(m)) { const x = reg.o[p]; if (x && (x[0] % 2 === 1) === tolta(v)) { const h = impronta(canon(v)); if (x[3] !== h) { reg.o[p] = x.slice(); reg.o[p][3] = h; } } } return reg; }
  const massimo = o => { let t = 0; for (const x of Object.values(o)) if (x[1] > t) t = x[1]; return t; };
  // un documento arrivato da fuori: solo la forma giusta, niente di più
  function controlla(d) { if (!eOgg(d) || !eOgg(d.o) || !eOgg(d.m)) return null; if (!(Number.isInteger(d.v) && d.v > 0)) return null; if (d.v > V) return { nuova: d.v }; const q = daJson({ o: d.o }), m = Object.create(null); if (Object.keys(q.o).length !== Object.keys(d.o).length) return null; for (const [p, v] of Object.entries(d.m)) { if (!q.o[p] || p.split(SEP).some(k => BRUTTE.has(k))) return null; m[p] = v; } for (const [p, x] of Object.entries(q.o)) if (x[0] % 2 === 0 && !(p in m)) return null; return { v: d.v, o: q.o, m }; }
  return { V, SEP, QUI, canon, impronta, fuori, dentro, dividi, metti, segna, unisci, documento, riallinea, controlla, daJson, regVuoto, massimo, tolta, confronta, pagina, somma };
});
