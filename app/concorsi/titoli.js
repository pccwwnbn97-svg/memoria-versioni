/* Domanda e titoli (PLAN-10, punto 3). Modulo puro (test/concorsi.test.js).
   - tabella(righe): la tabella dei titoli del bando confermato, una voce per riga: { voce, cat, punti, per ('anno'|'mese'|''), max }.
     Una riga che non si capisce resta, con punti null, e si segna «da verificare»: si corregge a mano.
   - Archivio dei titoli (riusabile in tutti i concorsi): { id, cat: studio|servizio|lingue|corsi, nome, d, da, a, mod }.
   - stima(tabella, titoli): il punteggio dei titoli, sempre «stimato», spiegato riga per riga; i casi dubbi si segnano:
     voce che non si trova, due voci possibili, mesi di servizio in più, stessa voce contata più volte, riga non capita.
   - documenti(allegati, mano, scadenza): l'elenco di cosa serve per la domanda, cosa manca, entro quando.
   Ricevute, numeri di pratica e documenti dei titoli: web/concorsi/privati.js (solo sul computer). */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.CONC_TITOLI = f(); })(typeof self !== 'undefined' ? self : this, function () {
  const CAT = { studio: 'Titoli di studio', servizio: 'Servizio', lingue: 'Lingue', corsi: 'Corsi e formazione' };
  const PAROLE = {
    studio: /\b(laurea|diploma|dottorato|master|specializzazion|abilitazion|maturit)/i,
    servizio: /\b(servizio|servizi|esperienz|lavor|incaric|contratt|anni di|anzianit)/i,
    lingue: /\b(lingua|lingue|inglese|francese|tedesco|spagnolo|certificazion\w* linguistic|livello [abc][12])/i,
    corsi: /\b(corso|corsi|formazion|aggiornament|attestat)/i
  };
  const catDi = t => { for (const k of ['servizio', 'lingue', 'studio', 'corsi']) if (PAROLE[k].test(t)) return k; return ''; };
  const num = s => { const x = Number(String(s).replace(',', '.')); return isFinite(x) ? x : null; };
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const VUOTE = new Set('il lo la i gli le di del della dei degli delle in a da con per su e o presso un una'.split(' '));
  const parole = s => [...new Set(norm(s).split(' ').filter(w => w.length > 1 && !VUOTE.has(w)).map(w => w.slice(0, 6)))];
  const simili = (a, b) => { const A = parole(a), B = new Set(parole(b)); if (!A.length || !B.size) return 0; const c = A.filter(w => B.has(w)).length; return c / Math.min(A.length, B.size); };
  function tabella(righe) {
    const L = Array.isArray(righe) ? righe : String(righe || '').split(/\n|;/);
    const out = [];
    for (const r0 of L) {
      const r = String(r0 || '').replace(/\s+/g, ' ').trim().replace(/[;.]+$/, '');
      if (r.length < 3) continue;
      const m = /^(.*?)[:–-]\s*(.*)$/.exec(r), voce = (m ? m[1] : r).trim(), resto = m ? m[2] : r;
      const p = /(\d+(?:[.,]\d+)?)\s*punt[oi]/i.exec(resto) || /punt[oi]\s*(\d+(?:[.,]\d+)?)/i.exec(resto);
      const per = /per (?:ogni |ciascun )?(anno|mese|semestre)/i.exec(resto), mx = /(?:massimo|max\.?)\s*(?:di\s*)?(\d+(?:[.,]\d+)?)/i.exec(resto);
      out.push({ voce: voce.slice(0, 200), cat: catDi(voce) || catDi(resto), punti: p ? num(p[1]) : null, per: per ? per[1].toLowerCase() : '', max: mx ? num(mx[1]) : null, riga: r.slice(0, 300) });
    }
    return out;
  }
  const D = /^\d{4}-\d{2}-\d{2}$/;
  const str = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
  function pulisciTitolo(x) {
    if (!x || !/^[\w-]{4,40}$/.test(x.id || '')) return null;
    const o = { id: x.id, cat: CAT[x.cat] ? x.cat : 'studio', nome: str(x.nome, 200), d: D.test(x.d || '') ? x.d : '', mod: +x.mod || 0 };
    if (!o.nome) return null;
    if (o.cat === 'servizio') { o.da = D.test(x.da || '') ? x.da : ''; o.a = D.test(x.a || '') ? x.a : ''; }
    return o;
  }
  // mesi interi fra due date (servizio)
  function mesi(da, a) {
    if (!D.test(da || '') || !D.test(a || '') || a < da) return 0;
    const [y1, m1, g1] = da.split('-').map(Number), [y2, m2, g2] = a.split('-').map(Number);
    return Math.max(0, (y2 - y1) * 12 + (m2 - m1) - (g2 < g1 ? 1 : 0));
  }
  const f2 = x => String(Math.round(x * 1000) / 1000).replace('.', ',');
  function stima(tab, titoli, t) {
    const tr = (s, ...a) => a.reduce((x, v) => x.replace('#', v), (t || (z => z))(s));
    const righe = [], usata = new Map(), perVoce = new Map();
    for (const ti of titoli || []) {
      const C = (tab || []).map((r, i) => ({ r, i, s: (r.cat === ti.cat ? 0.25 : 0) + simili(ti.nome, r.voce) })).filter(x => x.s >= 0.5).sort((a, b) => b.s - a.s);
      const riga = { id: ti.id, titolo: ti.nome, voce: '', punti: 0, conto: '', dubbi: [] };
      if (!C.length) { riga.dubbi.push(tr('Nessuna voce della tabella sembra adatta: controlla sul bando.')); righe.push(riga); continue; }
      if (C.length > 1 && C[1].s >= C[0].s - 0.1) riga.dubbi.push(tr('Potrebbe valere anche come «#»: controlla sul bando.', C[1].r.voce));
      const { r, i } = C[0];
      riga.voce = r.voce;
      if (r.punti == null) { riga.dubbi.push(tr('Questa riga del bando non si legge bene: scrivi tu i punti.')); righe.push(riga); continue; }
      if (r.per) {
        const m = mesi(ti.da, ti.a), q = r.per === 'mese' ? m : r.per === 'semestre' ? Math.floor(m / 6) : Math.floor(m / 12), avanzo = r.per === 'anno' ? m % 12 : r.per === 'semestre' ? m % 6 : 0;
        if (!m) riga.dubbi.push(tr('Mancano le date di inizio e fine del servizio.'));
        riga.punti = q * r.punti;
        riga.conto = tr('# × # punti per # = #', q, f2(r.punti), tr(r.per), f2(riga.punti));
        if (avanzo) riga.dubbi.push(tr('# mesi in più: contano solo se il bando lo dice (per esempio le frazioni oltre i sei mesi).', avanzo));
      } else {
        if (usata.has(i)) { riga.dubbi.push(tr('La stessa voce è già contata per «#»: di solito si conta una volta, salvo diversa indicazione del bando.', usata.get(i))); righe.push(riga); continue; }
        riga.punti = r.punti; riga.conto = r.punti === 1 ? tr('1 punto') : tr('# punti', f2(r.punti));
      }
      usata.set(i, ti.nome);
      // massimo della voce
      const gia = perVoce.get(i) || 0;
      if (r.max != null && gia + riga.punti > r.max) { const prima = riga.punti; riga.punti = Math.max(0, r.max - gia); riga.conto += ' ' + tr('(massimo # per questa voce: contati #)', f2(r.max), f2(riga.punti)); if (!prima) riga.punti = 0; }
      perVoce.set(i, gia + riga.punti);
      righe.push(riga);
    }
    const totale = Math.round(righe.reduce((a, x) => a + x.punti, 0) * 1000) / 1000;
    return { righe, totale, stimato: true, dubbi: righe.filter(x => x.dubbi.length).length, nonLette: (tab || []).filter(r => r.punti == null).length };
  }
  // cosa serve per la domanda: allegati del bando confermato e voci scritte a mano, con lo stato e la scadenza
  function documenti(allegati, mano, fatti) {
    const F = fatti || {}, out = [];
    for (const a of allegati || []) { const n = str(a, 200).replace(/[;.]+$/, ''); if (n) out.push({ k: 'b:' + norm(n).slice(0, 60), n, fonte: 'bando', fatto: !!F['b:' + norm(n).slice(0, 60)] }); }
    for (const m of mano || []) if (m && m.k && m.n) out.push({ k: m.k, n: str(m.n, 200), fonte: 'tu', fatto: !!F[m.k] });
    return { L: out, mancano: out.filter(x => !x.fatto).length };
  }
  return { CAT, catDi, tabella, pulisciTitolo, mesi, stima, documenti, simili };
});
