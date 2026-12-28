/* Quiz e banche dati dei concorsi (PLAN-10, punto 6). Modulo puro: si prova con require (test/concorsi.test.js).
   - Un quiz: { k, d (domanda), o (risposte), g (indice della giusta, -1 = «Senza risposta»), m (materia) }.
     La giusta mancante o ambigua resta «Senza risposta»: il quiz si legge ma non entra nelle simulazioni finché
     non la inserisci tu. Mai inventata, né dall'app né dall'IA.
   - Una banca: { id, nome, fonte, data, importato, n, senza, q: [quiz] }: fonte e data sono obbligatorie.
   - Importa da tabella (Excel, CSV) con l'anteprima e il collegamento delle colonne, oppure da testo (PDF, Word,
     incollato) nella forma «1. Domanda / A) … / Risposta: B». Le righe non capite vanno in un elenco a parte.
     I doppioni (stessa domanda e stesse risposte, anche in un'altra banca) si riconoscono e non si aggiungono.
   - Storia dei quiz: { k: { v (volte), ok (giuste), u (ultima: 1 giusta, 0 sbagliata), d } } per «solo gli sbagliati»
     e «mai visti». Pensato per 10000 quiz e oltre: niente cicli annidati sui quiz. */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.CONC_QUIZ = f(); })(typeof self !== 'undefined' ? self : this, function () {
  const str = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n || 2000);
  const D = /^\d{4}-\d{2}-\d{2}$/;
  const LETTERE = 'ABCDEFGHIJ';
  // impronta di una domanda: minuscole, senza accenti né segni; con le risposte in ordine alfabetico (l'ordine non conta)
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
  const impronta = (d, o) => norm(d) + '|' + o.map(norm).sort().join('|');
  const chiave = (d, o) => 'q' + hash(impronta(d, o)) + hash(impronta(d, o).split('').reverse().join('')).slice(0, 3);

  // la risposta giusta da una cella: lettera («B», «b)», «Risposta B»), numero («2») o il testo della risposta.
  // Due risposte, una lettera che non c'è, un testo che non si ritrova: -1 («Senza risposta»).
  function giustaDa(v, o) {
    const s = str(v, 400); if (!s) return -1;
    const L = s.replace(/^(risposta|risp\.?|corretta|esatta|giusta)\s*[:.]?\s*/i, '').trim();
    if (/^[A-J]\s*[).]?$/i.test(L)) { const i = LETTERE.indexOf(L[0].toUpperCase()); return i < o.length ? i : -1; }
    if (/^\d{1,2}$/.test(L)) { const i = +L - 1; return i >= 0 && i < o.length ? i : -1; }
    const n = norm(L), trovate = o.map((x, i) => norm(x) === n ? i : -1).filter(i => i >= 0);
    return trovate.length === 1 ? trovate[0] : -1;
  }
  function quiz(d, o, g, m) {
    const O = (o || []).map(x => str(x, 600)).filter(Boolean).slice(0, 10), q = str(d, 2000);
    if (!q || O.length < 2) return null;
    const gi = Number.isInteger(g) && g >= 0 && g < O.length ? g : -1;
    const x = { k: chiave(q, O), d: q, o: O, g: gi };
    if (str(m, 120)) x.m = str(m, 120);
    return x;
  }

  /* ---------- tabelle (Excel, CSV) ---------- */
  // CSV con virgolette; separatore riconosciuto (punto e virgola, virgola o tabulazione). Errori: { errore }
  function csv(testo) {
    const t = String(testo || '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
    if (!t.trim()) return { errore: 'Il file è vuoto.' };
    if (/[\u0000-\u0008]/.test(t.slice(0, 2000))) return { errore: 'Il file non è un testo: forse è rovinato o non è un CSV.' };
    const prima = t.split('\n')[0], sep = ['\t', ';', ','].map(c => [c, prima.split(c).length]).sort((a, b) => b[1] - a[1])[0][0];
    const righe = []; let r = [], c = '', q = false;
    for (let i = 0; i < t.length; i++) {
      const ch = t[i];
      if (q) { if (ch === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch; continue; }
      if (ch === '"' && c === '') { q = true; continue; }
      if (ch === sep) { r.push(c); c = ''; continue; }
      if (ch === '\n') { r.push(c); righe.push(r); r = []; c = ''; continue; }
      c += ch;
    }
    if (q) return { errore: 'Il file ha delle virgolette non chiuse: forse è rovinato. Le righe lette fino a lì: ' + righe.length + '.', righe };
    if (c !== '' || r.length) { r.push(c); righe.push(r); }
    return { righe: righe.filter(x => x.some(y => String(y).trim())) };
  }
  // colonne riconosciute dall'intestazione (si cambiano nell'anteprima)
  function indovina(intest) {
    const h = (intest || []).map(x => norm(x));
    const trova = re => h.findIndex(x => re.test(x));
    const col = { domanda: trova(/^(domanda|quesito|testo|question)/), giusta: trova(/(risposta )?(esatta|corretta|giusta|soluzione|correct)|^risposta$/), materia: trova(/^(materia|argomento|disciplina|ambito|subject)/), opzioni: [] };
    h.forEach((x, i) => { if (i !== col.giusta && (/^(risposta|opzione|alternativa)\s*[a-j1-9]$/.test(x) || /^[a-j]$/.test(x))) col.opzioni.push(i); });
    if (col.domanda < 0 && h.length >= 3) col.domanda = 0;
    if (!col.opzioni.length && col.domanda >= 0) for (let i = col.domanda + 1; i < h.length; i++) if (i !== col.giusta && i !== col.materia) col.opzioni.push(i);
    const intestazione = h.some(x => /domanda|quesito|risposta|opzione|materia|esatta|corretta/.test(x));
    return Object.assign(col, { intestazione });
  }
  function daTabella(righe, col, opz) {
    const o = opz || {}, out = [], scartate = [];
    const R = Array.isArray(righe) ? righe : [], da = col.intestazione ? 1 : 0;
    for (let i = da; i < R.length; i++) {
      const r = (R[i] || []).map(x => x == null ? '' : String(x));
      const O = col.opzioni.map(j => r[j]).filter(x => str(x));
      const q = quiz(r[col.domanda], O, col.giusta >= 0 ? giustaDa(r[col.giusta], O.map(x => str(x))) : -1, col.materia >= 0 ? r[col.materia] : o.materia);
      if (!q) { scartate.push({ riga: i + 1, testo: str(r.join(' · '), 300), perche: !str(r[col.domanda]) ? 'manca la domanda' : 'servono almeno due risposte' }); continue; }
      out.push(q);
    }
    return { quiz: out, scartate };
  }

  /* ---------- testo (PDF, Word, incollato) ---------- */
  // «1. Domanda» (anche su più righe), «A) risposta» / «a. risposta» / «- risposta», «Risposta: B» oppure «* risposta giusta»
  function daTesto(testo, opz) {
    const o = opz || {}, R = String(testo || '').replace(/\r/g, '').replace(/\f/g, '\n').split('\n'), out = [], scartate = [];
    let cur = null, materia = o.materia || '';
    const chiudi = () => {
      if (!cur) return;
      const segnate = cur.o.map((x, i) => x.giusta ? i : -1).filter(i => i >= 0);
      let g = cur.r != null ? giustaDa(cur.r, cur.o.map(x => x.t)) : segnate.length === 1 ? segnate[0] : -1;
      if (cur.r != null && segnate.length && segnate[0] !== g) g = -1;   // la lettera e il segno dicono cose diverse: ambigua
      const q = quiz(cur.d, cur.o.map(x => x.t), g, cur.m);
      if (q) out.push(q); else scartate.push({ riga: cur.riga, testo: str(cur.d, 300), perche: 'servono almeno due risposte' });
      cur = null;
    };
    R.forEach((riga, i) => {
      const t = riga.trim(); if (!t) return;
      let m;
      if ((m = /^(?:materia|argomento)\s*:\s*(.+)$/i.exec(t))) { chiudi(); materia = m[1]; return; }
      if ((m = /^(?:domanda\s*)?(\d{1,5})\s*[.)]\s+(.+)$/i.exec(t)) && !/^[A-J]\s*[).]/.test(t)) { chiudi(); cur = { d: m[2], o: [], riga: i + 1, m: materia }; return; }
      if (cur && (m = /^(?:risposta(?:\s+(?:esatta|corretta|giusta))?|soluzione|esatta|corretta)\s*[:.]\s*(.+)$/i.exec(t))) { cur.r = m[1]; return; }
      if (cur && (m = /^(\*\s*)?([A-Ja-j])\s*[).]\s*(.+?)(\s*\*|\s*\((?:esatta|corretta|giusta)\))?$/.exec(t))) { cur.o.push({ t: m[3], giusta: !!(m[1] || m[4]) }); return; }
      if (cur && (m = /^(\*\s*)?[-–•]\s+(.+?)(\s*\*)?$/.exec(t))) { cur.o.push({ t: m[2], giusta: !!(m[1] || m[3]) }); return; }
      if (cur && !cur.o.length) { cur.d += ' ' + t; return; }   // la domanda continua sulla riga dopo
      if (cur && cur.o.length && cur.r == null) { cur.o[cur.o.length - 1].t += ' ' + t; return; }
      scartate.push({ riga: i + 1, testo: str(t, 300), perche: 'riga non capita' });
    });
    chiudi();
    return { quiz: out, scartate };
  }

  /* ---------- importazione ---------- */
  // toglie i doppioni (dentro il file e rispetto alle banche che ci sono già)
  function senzaDoppioni(Q, gia) {
    const visti = new Set(gia || []), out = [], doppi = [];
    for (const q of Q) { if (visti.has(q.k)) { doppi.push(q); continue; } visti.add(q.k); out.push(q); }
    return { quiz: out, doppioni: doppi.length };
  }
  function banca(o) {
    const fonte = str(o && o.fonte, 300), data = D.test(o && o.data || '') ? o.data : '';
    if (!fonte || !data) throw new Error('Per ogni banca servono la fonte e la data: da dove viene e quando è stata pubblicata o scaricata.');
    return { id: /^[a-z0-9-]{3,40}$/.test(o.id || '') ? o.id : 'b' + hash(fonte + data + (o.nome || '') + Date.now() + Math.random()), nome: str(o.nome, 160) || fonte, fonte, data, importato: D.test(o.importato || '') ? o.importato : '', q: [] };
  }
  function importa(b, Q, gia) {
    const s = senzaDoppioni(Q, gia);
    const B = Object.assign({}, b, { q: (b.q || []).concat(s.quiz) });
    return { banca: riassumi(B), nuovi: s.quiz.length, doppioni: s.doppioni };
  }
  const riassumi = B => Object.assign(B, { n: B.q.length, senza: B.q.reduce((a, q) => a + (q.g < 0 ? 1 : 0), 0) });
  // l'indice della banca (nel concorso, piccolo): senza i quiz
  const indice = B => ({ id: B.id, nome: B.nome, fonte: B.fonte, data: B.data, importato: B.importato || '', n: B.n, senza: B.senza });
  // la persona inserisce la risposta giusta di un quiz «Senza risposta»
  function inserisciGiusta(B, k, g) {
    const q = B.q.find(x => x.k === k); if (!q || !Number.isInteger(g) || g < 0 || g >= q.o.length) return false;
    q.g = g; riassumi(B); return true;
  }
  // forma compatta per salvare (molti quiz): [k, d, o, g, m]
  const comprimi = B => ({ id: B.id, nome: B.nome, fonte: B.fonte, data: B.data, importato: B.importato, q: B.q.map(q => [q.k, q.d, q.o, q.g, q.m || '']) });
  function espandi(c) {
    if (!c || !Array.isArray(c.q)) return null;
    const B = { id: str(c.id, 40), nome: str(c.nome, 160), fonte: str(c.fonte, 300), data: D.test(c.data || '') ? c.data : '', importato: D.test(c.importato || '') ? c.importato : '', q: [] };
    for (const x of c.q) { if (!Array.isArray(x)) continue; const q = quiz(x[1], x[2], x[3], x[4]); if (q) { q.k = typeof x[0] === 'string' && x[0] ? x[0] : q.k; B.q.push(q); } }
    return riassumi(B);
  }

  /* ---------- studio ---------- */
  function rnd(seme) { let s = (seme >>> 0) || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 1e9) / 1e9; }; }
  function mescola(A, r) { const a = A.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const MODI = { argomento: 'Per argomento', sbagliati: 'Solo gli sbagliati', mai: 'Mai visti', caso: 'A caso' };
  // i quiz da studiare: solo quelli con la risposta giusta; per modo, materia e numero
  function scegli(banche, storia, modo, opz) {
    const o = opz || {}, S = storia || {}, r = rnd(o.seme || Date.now());
    let L = [];
    for (const B of banche || []) for (const q of B.q) if (q.g >= 0) L.push(q);
    if (o.materia) L = L.filter(q => norm(q.m) === norm(o.materia));
    if (modo === 'sbagliati') L = L.filter(q => S[q.k] && S[q.k].u === 0);
    if (modo === 'mai') L = L.filter(q => !S[q.k]);
    return mescola(L, r).slice(0, Math.max(1, Math.min(500, o.n || 20)));
  }
  function materie(banche) {
    const c = new Map();
    for (const B of banche || []) for (const q of B.q) if (q.m) c.set(q.m, (c.get(q.m) || 0) + 1);
    return [...c.entries()].sort((a, b) => b[1] - a[1]).map(([m, n]) => ({ m, n }));
  }
  function segna(storia, k, giusta, oggi) {
    const S = storia || {}, x = S[k] || { v: 0, ok: 0, u: 0, d: '' };
    S[k] = { v: x.v + 1, ok: x.ok + (giusta ? 1 : 0), u: giusta ? 1 : 0, d: oggi || '' };
    return S;
  }
  // due dispositivi: per ogni quiz vince l'ultima volta (data), le volte si tengono al massimo
  function unisciStoria(a, b) {
    const o = Object.assign({}, a || {});
    for (const [k, y] of Object.entries(b || {})) { const x = o[k]; if (!x || (y.d || '') > (x.d || '') || ((y.d || '') === (x.d || '') && (y.v || 0) > (x.v || 0))) o[k] = Object.assign({}, y, { v: Math.max(y.v || 0, x ? x.v || 0 : 0) }); }
    return o;
  }
  // due dispositivi: banche unite per codice, quiz uniti senza doppioni; una banca eliminata (tolte) non ricompare
  function unisciBanche(A, Bv, tolte) {
    const T = tolte || {}, m = new Map();
    for (const b of [...(A || []), ...(Bv || [])]) {
      if (!b || T[b.id]) continue;
      const x = m.get(b.id);
      if (!x) { m.set(b.id, riassumi(Object.assign({}, b, { q: b.q.slice() }))); continue; }
      const ks = new Map(x.q.map(q => [q.k, q]));
      for (const q of b.q) { const p = ks.get(q.k); if (!p) { x.q.push(q); ks.set(q.k, q); } else if (p.g < 0 && q.g >= 0) p.g = q.g; }
      riassumi(x);
    }
    return [...m.values()];
  }
  return { LETTERE, MODI, norm, chiave, giustaDa, quiz, csv, indovina, daTabella, daTesto, senzaDoppioni, banca, importa, riassumi, indice, inserisciGiusta, comprimi, espandi, scegli, materie, segna, unisciStoria, unisciBanche, rnd, mescola };
});
