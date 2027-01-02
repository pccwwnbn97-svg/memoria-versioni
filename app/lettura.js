/* Lettura attiva: la parte senza schermo, provata a parte (test/lettura.test.js).
   - ancora / ritrova: una nota ricorda il testo scelto con qualche parola prima e dopo; se il file cambia,
     il punto si ritrova dal testo (anche su un'altra pagina). Se non si ritrova, la nota resta «da ricollegare».
   - strato: posizione di ogni pezzo di testo di una pagina PDF sopra l'immagine, per qualunque ingrandimento.
   - vicine: le pagine da disegnare intorno a quella che si legge (file lunghi).
   - tempo: il tempo di lettura si ferma dopo 3 minuti senza attività e non si conta se c'è già una sessione in corso.
   - pulisci: forma sicura dei dati nel piano (st.lettura, st.dubbi), anche per i dati che arrivano dal telefono.
   Le note stanno nel piano: entrano nella copia su disco e in «Porta sul telefono». I file originali non si toccano mai. */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.LETTURA = f(); })(typeof self !== 'undefined' ? self : this, function () {
  const PAUSA = 3 * 60 * 1000;
  // quattro evidenziatori con un nome: il colore non è mai l'unico segno
  const COLORI = [['giallo', 'Importante'], ['verde', 'Definizione'], ['blu', 'Esempio'], ['rosa', 'Da rivedere']];
  const NCOL = COLORI.map(c => c[0]);

  // testo con gli spazi ridotti a uno, e per ogni carattere la sua posizione nel testo originale
  function compatto(t) {
    const s = [], map = []; let sp = false;
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (/\s/.test(c)) { if (!sp && s.length) { s.push(' '); map.push(i); } sp = true; } else { s.push(c); map.push(i); sp = false; }
    }
    return { s: s.join(''), map };
  }
  const piano = t => compatto(String(t == null ? '' : t)).s.trim();

  function ancora(testo, i, j, n) {
    const T = String(testo || ''), k = n || 40;
    return { exact: T.slice(i, j), prefix: T.slice(Math.max(0, i - k), i), suffix: T.slice(j, j + k), pos: i };
  }
  // quanto coincide la fine di a con la fine di b (per il prima) o l'inizio (per il dopo)
  const fine = (a, b) => { let n = 0; while (n < a.length && n < b.length && a[a.length - 1 - n] === b[b.length - 1 - n]) n++; return n; };
  const inizio = (a, b) => { let n = 0; while (n < a.length && n < b.length && a[n] === b[n]) n++; return n; };

  // il punto della nota nel testo (indici nel testo dato), oppure null
  function ritrova(testo, a) {
    if (!a || !piano(a.exact)) return null;
    const T = String(testo || ''), C = compatto(T), ex = piano(a.exact), pre = piano(a.prefix), suf = piano(a.suffix);
    const hit = []; let k = C.s.indexOf(ex);
    while (k >= 0) { hit.push(k); k = C.s.indexOf(ex, k + 1); }
    if (!hit.length) {
      // testo cambiato di poco: si cerca senza maiuscole e punteggiatura
      const sem = s => s.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, '');
      const L = sem(C.s), e2 = sem(ex);
      if (e2.length < 4) return null;
      const q = L.indexOf(e2); if (q < 0 || L.indexOf(e2, q + 1) >= 0) return null;
      // riporta la posizione: conta i caratteri tenuti
      let n = -1, i0 = -1, i1 = -1;
      for (let i = 0; i < C.s.length; i++) { if (/[\p{L}\p{N} ]/u.test(C.s[i])) n++; if (n === q && i0 < 0) i0 = i; if (n === q + e2.length - 1) { i1 = i + 1; break; } }
      if (i0 < 0 || i1 < 0) return null;
      return { i: C.map[i0], j: C.map[i1 - 1] + 1, cambiato: true };
    }
    // più punti con lo stesso testo: vince quello con prima e dopo uguali, poi il più vicino alla posizione di prima
    let best = hit[0], bs = -1;
    for (const h of hit) {
      const s = fine(C.s.slice(0, h).trimEnd(), pre) * 2 + inizio(C.s.slice(h + ex.length).trimStart(), suf) * 2 - Math.abs((C.map[h] || 0) - (+a.pos || 0)) / 1000;
      if (s > bs) { bs = s; best = h; }
    }
    return { i: C.map[best], j: C.map[best + ex.length - 1] + 1 };
  }
  // in un file a pagine: prima la pagina di prima, poi le altre. → { pag, i, j } o null
  function ritrovaNelFile(pagine, nota) {
    const P = Array.isArray(pagine) ? pagine : [], p0 = Math.max(1, +nota.pag || 1);
    const ordine = [p0, ...P.map((_, i) => i + 1).filter(n => n !== p0).sort((a, b) => Math.abs(a - p0) - Math.abs(b - p0))];
    for (const p of ordine) { if (P[p - 1] == null) continue; const r = ritrova(P[p - 1], nota.a); if (r) return Object.assign({ pag: p }, r); }
    return null;
  }
  // ricontrolla le note di un file dopo che il file è stato riaperto: aggiorna pagina e posizione, oppure «da ricollegare»
  function ricollega(note, pagine) {
    const conti = { ok: 0, spostate: 0, daRicollegare: 0 };
    for (const n of note) {
      if (!n.a || n.box || n.sec != null) continue;   // riquadri e minuti non dipendono dal testo
      const r = ritrovaNelFile(pagine, n);
      if (!r) { n.stato = 'ricollegare'; conti.daRicollegare++; continue; }
      if (r.pag !== n.pag || r.i !== n.a.pos) conti.spostate++; else conti.ok++;
      n.pag = r.pag; n.a.pos = r.i; n.stato = 'ok';
    }
    return conti;
  }

  // strato di testo di una pagina PDF: items come li dà pdf.js (str, transform, width), alto della pagina a scala 1
  function strato(items, alto, scala) {
    const out = [];
    for (const it of items || []) {
      if (!it || !it.str || !it.str.trim() || !Array.isArray(it.transform)) continue;
      const [a, b, c, d, e, f] = it.transform, h = Math.hypot(c, d) || Math.hypot(a, b) || 10;
      out.push({ t: it.str, left: e * scala, top: (alto - f - h * 0.8) * scala, width: Math.max(1, (+it.width || it.str.length * h * 0.5) * scala), height: h * scala, size: h * scala });
    }
    return out;
  }
  // pagine da disegnare: quella che si legge e qualcuna intorno
  function vicine(cur, tot, r) {
    const R = r == null ? 2 : r, a = Math.max(1, cur - R), b = Math.min(tot, cur + R), out = [];
    for (let i = a; i <= b; i++) out.push(i);
    return out;
  }

  // tempo di lettura: ogni segno di attività (scorrere, selezionare, scrivere) aggiunge il tempo dal segno di prima,
  // se sono passati meno di 3 minuti. Con una sessione in corso il tempo è già contato dalla sessione: qui no.
  function tempo(stato, ora, sessione) {
    const s = stato || { ms: 0, ultimo: null }, prima = s.ultimo == null ? null : +s.ultimo;
    const gap = prima == null ? 0 : ora - prima;
    const conta = !sessione && prima != null && gap > 0 && gap <= PAUSA;
    return { ms: (s.ms || 0) + (conta ? gap : 0), ultimo: ora, aggiunto: conta ? gap : 0 };
  }

  const str = (v, n) => String(v == null ? '' : v).slice(0, n);
  const data = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : '';
  function pulisciNota(n) {
    if (!n || typeof n !== 'object' || !str(n.path, 600)) return null;
    const o = { path: str(n.path, 600), nome: str(n.nome, 200), tipo: n.tipo === 'nota' ? 'nota' : 'evid', colore: NCOL.includes(n.colore) ? n.colore : 'giallo',
      testo: str(n.testo, 3000), ex: str(n.ex, 60), uid: str(n.uid, 20), at: data(n.at), ts: +n.ts || 0, stato: n.stato === 'ricollegare' ? 'ricollegare' : 'ok' };
    if (+n.pag > 0) o.pag = Math.round(+n.pag);
    if (n.a && typeof n.a === 'object') o.a = { exact: str(n.a.exact, 2000), prefix: str(n.a.prefix, 120), suffix: str(n.a.suffix, 120), pos: Math.max(0, Math.round(+n.a.pos || 0)) };
    if (n.box && typeof n.box === 'object') { const q = v => Math.max(0, Math.min(1, +v || 0)); o.box = { x: q(n.box.x), y: q(n.box.y), w: q(n.box.w), h: q(n.box.h) }; }
    if (n.sec != null && isFinite(+n.sec)) o.sec = Math.max(0, Math.round(+n.sec));
    if (n.card) o.card = str(n.card, 40);
    if (n.dubbio) o.dubbio = str(n.dubbio, 40);
    return o;
  }
  function pulisci(L) {
    const s = L && typeof L === 'object' ? L : {};
    const out = { note: {}, file: {}, domande: { ogni: ['spente', '5', 'capitolo'].includes(s.domande && s.domande.ogni) ? s.domande.ogni : 'spente' } };
    for (const [id, n] of Object.entries(s.note || {}).slice(-3000)) { const o = pulisciNota(n); if (o) out.note[id] = o; }
    for (const [p, f] of Object.entries(s.file || {}).slice(-400)) {
      if (!f || typeof f !== 'object') continue;
      out.file[str(p, 600)] = { pagine: (Array.isArray(f.pagine) ? f.pagine : []).map(n => Math.round(+n)).filter(n => n > 0).slice(0, 5000), tot: Math.max(0, Math.round(+f.tot || 0)), ms: Math.max(0, +f.ms || 0), pag: Math.max(0, Math.round(+f.pag || 0)) };
    }
    return out;
  }
  function pulisciDubbi(D) {
    const out = {};
    for (const [id, d] of Object.entries(D && typeof D === 'object' ? D : {}).slice(-2000)) {
      if (!d || !str(d.t, 1000).trim()) continue;
      out[id] = { t: str(d.t, 1000), ex: str(d.ex, 60), uid: str(d.uid, 20), path: str(d.path, 600), pag: +d.pag > 0 ? Math.round(+d.pag) : 0, at: data(d.at), chiuso: data(d.chiuso), nota: str(d.nota, 40), ...(/^[a-z0-9]{4,24}$/.test(d.aula || '') ? { aula: d.aula, s: Math.max(0, +d.s || 0) } : {}) };
    }
    return out;
  }
  // dubbi ancora aperti di un argomento: tornano nella sessione dopo
  const dubbiAperti = (D, uid) => Object.entries(D || {}).filter(([, d]) => d && !d.chiuso && (!uid || d.uid === uid));
  // esporta le note di un file come testo semplice
  function testoNote(note, nomeFile) {
    const nome = c => (COLORI.find(x => x[0] === c) || COLORI[0])[1];
    const righe = note.slice().sort((a, b) => (a.pag || 0) - (b.pag || 0) || (a.sec || 0) - (b.sec || 0) || ((a.a && a.a.pos) || 0) - ((b.a && b.a.pos) || 0)).map(n => {
      const dove = n.sec != null ? `[${Math.floor(n.sec / 60)}:${String(n.sec % 60).padStart(2, '0')}]` : n.pag ? `[p. ${n.pag}]` : '';
      const cosa = n.box ? '(riquadro su pagina senza testo)' : n.a && n.a.exact ? `«${piano(n.a.exact)}»` : '';
      return `${dove} ${n.tipo === 'evid' ? nome(n.colore) + ': ' : 'Nota: '}${cosa}${n.testo ? (cosa ? ' — ' : '') + n.testo : ''}${n.stato === 'ricollegare' ? ' (da ricollegare)' : ''}`.trim();
    });
    return `Note ed evidenziazioni · ${nomeFile}\n\n` + righe.join('\n') + '\n';
  }
  return { ancora, ritrova, ritrovaNelFile, ricollega, strato, vicine, tempo, pulisci, pulisciNota, pulisciDubbi, dubbiAperti, testoNote, piano, COLORI, PAUSA };
});
