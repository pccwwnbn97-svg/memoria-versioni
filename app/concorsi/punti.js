/* Simulazioni con le regole vere e «rispondere o lasciare in bianco» (PLAN-10, punti 7 e 8). Modulo puro (test/concorsi.test.js).
   - Regole di una prova a quiz: domande, durata (minuti), giusta, sbagliata, bianca (punti), alternative, soglia { punti, su },
     scala (come si confronta una soglia data su un'altra base: 'proporzione' | 'diretta'), materie [{ m, n }] o distribuzione 'caso'.
     Valgono solo i dati del bando confermati (o corretti); quello che manca lo scrive la persona (fonte «tu»): niente si suppone.
   - I conti si arrotondano al milionesimo: 0,1 + 0,2 fa 0,3 e sei risposte sbagliate da un terzo di punto fanno 2.
   - convenienza(R): con quante alternative escluse conviene in media rispondere, con il conto in parole.
   - consiglio(segni, R): solo dopo almeno 30 risposte segnate «Indeciso», con quante ne hai indovinate e quanto è incerto
     quel numero (intervallo di Wilson al 95%). Prima: «Servono ancora N risposte». Mai durante la simulazione. */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.CONC_PUNTI = f(); })(typeof self !== 'undefined' ? self : this, function () {
  // conti senza i resti della virgola mobile: si arrotonda al milionesimo (0,1 + 0,2 = 0,3; 20 − 6 × un terzo = 18)
  const r6 = x => Math.round(x * 1e6) / 1e6;
  const fmt = (x, segno) => { const r = Math.round(x * 1000) / 1000, s = String(Math.abs(r)).replace('.', ','); return (r < 0 ? '−' : segno && r > 0 ? '+' : '') + s; };
  const NECESSARIE = ['domande', 'durata', 'giusta', 'sbagliata', 'bianca', 'alternative', 'soglia', 'materie'];
  const NOMI = { domande: 'Numero di domande', durata: 'Durata della prova', giusta: 'Punti per risposta esatta', sbagliata: 'Penalità per risposta sbagliata', bianca: 'Punti per risposta non data',
    alternative: 'Risposte per domanda', soglia: 'Soglia per superare la prova', scala: 'Come si confronta la soglia', materie: 'Domande per materia' };
  const ok = (x, k) => x != null && (k === 'soglia' ? (x === 'nessuna' || (typeof x === 'object' && isFinite(x.punti))) : k === 'materie' ? (x === 'caso' || (Array.isArray(x) && x.length && x.every(y => y && y.m && y.n > 0))) : k === 'scala' ? /^(proporzione|diretta)$/.test(x) : isFinite(x));
  // regole della prova: dal bando confermato (B: valore(k) di web/concorsi/bando.js) e, per quello che manca, dalla persona (P)
  function regole(valore, P) {
    const R = {}, fonte = {}, p = P || {};
    const map = { domande: 'domande', durata: 'durata', giusta: 'giusta', sbagliata: 'sbagliata', bianca: 'bianca', alternative: 'alternative', soglia: 'soglia' };
    for (const [k, kb] of Object.entries(map)) {
      const v = valore ? valore(kb) : null;
      if (ok(v, k)) { R[k] = v; fonte[k] = 'bando'; } else if (ok(p[k], k)) { R[k] = p[k]; fonte[k] = 'tu'; }
    }
    // le penalità si scrivono con il segno meno; un valore positivo per una risposta sbagliata è un errore di battitura
    if (R.sbagliata > 0) R.sbagliata = -R.sbagliata;
    for (const k of ['materie', 'scala']) if (ok(p[k], k)) { R[k] = p[k]; fonte[k] = 'tu'; }
    return { R, fonte };
  }
  const max = R => R.domande * R.giusta;
  // le regole che mancano: si chiedono alla persona (la scala solo se la soglia è data su una base diversa dal massimo)
  function mancanti(R) {
    const m = NECESSARIE.filter(k => !ok(R[k], k));
    if (ok(R.soglia, 'soglia') && R.soglia !== 'nessuna' && R.soglia.su && ok(R.domande, 'domande') && ok(R.giusta, 'giusta') && r6(R.soglia.su) !== r6(max(R)) && !ok(R.scala, 'scala')) m.push('scala');
    if (ok(R.materie, 'materie') && Array.isArray(R.materie) && ok(R.domande, 'domande') && R.materie.reduce((a, x) => a + x.n, 0) !== R.domande) m.push('materie');
    return [...new Set(m)];
  }

  /* ---------- scegliere le domande ---------- */
  // per materia (quante ne dice la regola) o a caso fra tutte; solo quiz con la risposta giusta
  function domande(banche, R, rnd, norm) {
    const n = norm || (s => String(s || '').toLowerCase().trim()), r = rnd || Math.random;
    const L = []; for (const B of banche || []) for (const q of B.q) if (q.g >= 0) L.push(q);
    const mesc = A => { const a = A.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const avvisi = [];
    let out = [];
    if (R.materie === 'caso') out = mesc(L).slice(0, R.domande);
    else for (const x of R.materie) {
      const Lm = mesc(L.filter(q => n(q.m) === n(x.m)));
      if (Lm.length < x.n) avvisi.push({ m: x.m, ci: Lm.length, servono: x.n });
      out = out.concat(Lm.slice(0, x.n));
    }
    if (out.length < R.domande && R.materie === 'caso') avvisi.push({ m: '', ci: out.length, servono: R.domande });
    return { domande: out.map(q => ({ k: q.k, d: q.d, o: q.o, g: q.g, m: q.m || '' })), avvisi };
  }

  /* ---------- correzione ---------- */
  // risposte: { k: indice | null }; tempi: { k: ms }
  function correggi(R, D, risposte, tempi, t) {
    const A = risposte || {}, Tm = tempi || {};
    let gi = 0, sb = 0, bi = 0;
    const per = {};
    for (const q of D) {
      const a = A[q.k], m = q.m || '—', x = per[m] = per[m] || { giuste: 0, sbagliate: 0, bianche: 0, punti: 0 };
      if (a == null || a < 0) { bi++; x.bianche++; } else if (a === q.g) { gi++; x.giuste++; } else { sb++; x.sbagliate++; }
    }
    for (const x of Object.values(per)) x.punti = r6(x.giuste * R.giusta + x.sbagliate * R.sbagliata + x.bianche * R.bianca);
    const punti = r6(gi * R.giusta + sb * R.sbagliata + bi * R.bianca), mx = r6(max(R));
    const conto = [
      tr(t, gi === 1 ? '# giusta × # = #' : '# giuste × # = #', gi, fmt(R.giusta, true), fmt(r6(gi * R.giusta), true)),
      tr(t, sb === 1 ? '# sbagliata × # = #' : '# sbagliate × # = #', sb, fmt(R.sbagliata, true), fmt(r6(sb * R.sbagliata))),
      tr(t, '# in bianco × # = #', bi, fmt(R.bianca, true), fmt(r6(bi * R.bianca))),
      tr(t, 'Totale: # su #', fmt(punti), fmt(mx))
    ];
    let soglia = null;
    if (R.soglia && R.soglia !== 'nessuna') {
      // la soglia data su un'altra base si confronta come ha scritto la persona: in proporzione o con i punti così come sono
      const prop = R.soglia.su && r6(R.soglia.su) !== mx && R.scala === 'proporzione';
      const valore = prop ? r6(punti * R.soglia.su / mx) : punti;
      const sp = r6(valore - R.soglia.punti);
      soglia = { raggiunta: sp >= 0, margine: Math.abs(sp), valore, punti: R.soglia.punti, su: R.soglia.su || 0, proporzione: !!prop };
      if (prop) conto.push(tr(t, 'In proporzione: # su # = # su #', fmt(punti), fmt(mx), fmt(valore), R.soglia.su));
      const sg = fmt(R.soglia.punti) + (R.soglia.su ? '/' + R.soglia.su : '');
      conto.push(!soglia.raggiunta ? tr(t, 'Soglia #: non raggiunta, per #', sg, fmt(-sp)) : sp ? tr(t, 'Soglia #: raggiunta, con # in più', sg, fmt(sp)) : tr(t, 'Soglia #: raggiunta, esatta', sg));
    }
    const ms = D.map(q => +Tm[q.k] || 0), tot = ms.reduce((a, b) => a + b, 0);
    return { giuste: gi, sbagliate: sb, bianche: bi, punti, max: mx, conto, soglia, perMateria: per,
      tempo: { totale: tot, medio: D.length ? Math.round(tot / D.length) : 0, lunghe: D.map((q, i) => ({ k: q.k, ms: ms[i] })).filter(x => x.ms > 0).sort((a, b) => b.ms - a.ms).slice(0, 3) } };
  }

  /* ---------- rispondere o lasciare in bianco (punto 8) ---------- */
  // pareggio: la probabilità di indovinare oltre la quale, in media, rispondere vale più del bianco
  const pareggio = R => (R.bianca - R.sbagliata) / (R.giusta - R.sbagliata);
  // valore medio di una risposta tirata a caso fra quelle rimaste (n - k), confrontato con il bianco
  function convenienza(R, t) {
    const n = Math.max(2, Math.round(R.alternative || 0)), p0 = pareggio(R), righe = [];
    for (let k = 0; k <= n - 1; k++) {
      const p = 1 / (n - k), media = r6(p * R.giusta + (1 - p) * R.sbagliata), diff = r6(media - R.bianca);
      righe.push({ escluse: k, restano: n - k, media, vsBianco: diff, conviene: diff > 0 ? 'rispondi' : diff < 0 ? 'bianco' : 'pari' });
    }
    const primo = righe.find(r => r.conviene === 'rispondi');
    const testo = [tr(t, 'Con questo bando: risposta esatta #, sbagliata #, in bianco #.', fmt(R.giusta, true), fmt(R.sbagliata, true), fmt(R.bianca, true))];
    for (const r of righe) testo.push(tr(t, r.escluse === 0 ? 'Se non escludi nessuna risposta e scegli a caso fra #: in media # per domanda,' : r.escluse === 1 ? 'Se escludi 1 risposta e scegli a caso fra #: in media # per domanda,' : 'Se escludi # risposte e scegli a caso fra #: in media # per domanda,', ...(r.escluse > 1 ? [r.escluse] : []), r.restano, fmt(r.media, true)) + ' '
      + tr(t, r.conviene === 'rispondi' ? 'più del bianco (#).' : r.conviene === 'bianco' ? 'meno del bianco (#).' : 'come il bianco (#).', fmt(R.bianca, true)));
    testo.push(!primo ? tr(t, 'Rispondere a caso non conviene mai in media: rispondi solo quando sei sicuro.') : primo.escluse === 0 ? tr(t, 'In media conviene sempre rispondere, anche tirando a caso.') : primo.escluse === 1 ? tr(t, 'In media conviene rispondere se escludi almeno 1 risposta.') : tr(t, 'In media conviene rispondere se escludi almeno # risposte.', primo.escluse));
    return { pareggio: Math.round(p0 * 10000) / 10000, righe, minimeEscluse: primo ? primo.escluse : null, testo };
  }
  // intervallo di Wilson al 95%: quanto è incerto «x su n»
  function wilson(x, n) {
    if (!n) return [0, 1];
    const z = 1.96, p = x / n, d = 1 + z * z / n, c = p + z * z / (2 * n), s = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n));
    return [Math.max(0, (c - s) / d), Math.min(1, (c + s) / d)];
  }
  const MINIMO = 30;
  const pc = x => Math.round(x * 100) + '%';
  // i testi sono modelli con «#» al posto dei numeri: t (facoltativo) li traduce, poi si riempiono
  const tr = (t, s, ...a) => a.reduce((x, v) => x.replace('#', v), (t || (z => z))(s));
  // segni: [{ s: 'sicuro'|'indeciso'|'caso', ok: true|false }] (solo le risposte date, non i bianchi)
  function consiglio(segni, R, t) {
    const I = (segni || []).filter(x => x && x.s === 'indeciso' && typeof x.ok === 'boolean');
    if (I.length < MINIMO) { const m = MINIMO - I.length; return { pronto: false, servono: m, testo: tr(t, m === 1 ? 'Servono ancora # risposta segnata «Indeciso» per un consiglio tuo.' : 'Servono ancora # risposte segnate «Indeciso» per un consiglio tuo.', m) }; }
    const x = I.filter(y => y.ok).length, n = I.length, [lo, hi] = wilson(x, n), p0 = pareggio(R);
    const esito = lo > p0 ? 'rispondi' : hi < p0 ? 'bianco' : 'incerto';
    const testo = [tr(t, 'Quando eri indeciso hai indovinato # volte su # (#). Con così poche risposte il valore vero sta probabilmente fra # e #.', x, n, pc(x / n), pc(lo), pc(hi)),
      tr(t, 'Con le regole di questo bando rispondere conviene in media se indovini più del # delle volte.', pc(p0)),
      tr(t, esito === 'rispondi' ? 'In media, quando sei indeciso ti conviene rispondere.' : esito === 'bianco' ? 'In media, quando sei indeciso ti conviene lasciare in bianco.' : 'Per ora non si può dire: il tuo valore è troppo vicino al pareggio. Continua a segnare le risposte.'),
      tr(t, 'È una media, non una garanzia: vale su tante domande, non su una sola. Vicino alla soglia può convenire altro, per esempio rischiare meno se sei già sopra o di più se ti mancano pochi punti.')];
    return { pronto: true, indovinate: x, n, quota: x / n, intervallo: [lo, hi], pareggio: p0, esito, testo };
  }
  return { NECESSARIE, NOMI, regole, mancanti, max, domande, correggi, pareggio, convenienza, wilson, consiglio, MINIMO, fmt, ok };
});
