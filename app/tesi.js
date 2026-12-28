/* La tesi (PLAN-6, punto 10): un lavoro di tipo «tesi» (web/lavori.js, codici ts-…). Modulo puro (prove: test/tesi.test.js).
   dati della tesi:
     tipoTesi   sperimentale | compilativa | progettuale | giuridica | umanistica
     cfu        CFU della tesi (Studente); se è collegata all'esame «Prova finale» (esame) contano quelli dell'esame, una volta sola
     esame      codice dell'esame del piano collegato (facoltativo)
     file       { percorso } il file Word della tesi: l'app lo apre e lo legge, non lo cambia mai
     capitoli   [{ k, t, stato, nota? }] stato: da iniziare, in scrittura, dal relatore, da correggere, pronto
     fonti      { k: { autori, anno, titolo, dove, url, nota } }
     valutatori [{ k, nome, ente }] (PhD)
   Le scadenze della tesi sono scadenze del Piano (st.eventi, tipo «scadenza», lav = codice della tesi); le sessioni di
   scrittura sono impegni del Piano di tipo «scrittura». */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.TESI = f(); })(typeof self !== 'undefined' ? self : this, function () {
  const str = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').trim().slice(0, n);
  const ogg = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {};
  const kOk = k => /^[a-z0-9_-]{1,40}$/i.test(String(k || ''));
  let n = 0; const nuovoK = () => 'c' + Date.now().toString(36).slice(-5) + (n++).toString(36) + Math.random().toString(36).slice(2, 5);
  const TIPI = { sperimentale: 'Sperimentale', compilativa: 'Compilativa', progettuale: 'Progettuale', giuridica: 'Giuridica', umanistica: 'Umanistica' };
  const STATI = [['da_iniziare', 'Da iniziare', 0], ['scrittura', 'In scrittura', 0.35], ['relatore', 'Dal relatore', 0.65], ['correggere', 'Da correggere', 0.8], ['pronto', 'Pronto', 1]];
  // capitoli di partenza per tipo: si cambiano, si spostano e si tolgono
  const BASE = {
    sperimentale: ['Introduzione', 'Materiali e metodi', 'Risultati', 'Discussione', 'Conclusioni'],
    compilativa: ['Introduzione', 'Stato dell\'arte', 'Analisi critica', 'Conclusioni'],
    progettuale: ['Introduzione', 'Analisi del problema', 'Progetto', 'Realizzazione e verifica', 'Conclusioni'],
    giuridica: ['Introduzione', 'Quadro normativo', 'Dottrina e giurisprudenza', 'Analisi del caso', 'Conclusioni'],
    umanistica: ['Introduzione', 'Contesto', 'Analisi dei testi', 'Interpretazione', 'Conclusioni']
  };
  const capitoliBase = tipo => (BASE[tipo] || BASE.compilativa).map(t => ({ k: nuovoK(), t, stato: 'da_iniziare' }));
  function pulisciCapitoli(L) {
    const visti = new Set();
    return (Array.isArray(L) ? L : []).filter(x => x && str(x.t, 200)).slice(0, 60).map(x => {
      let k = kOk(x.k) && !visti.has(x.k) ? x.k : nuovoK(); visti.add(k);
      const o = { k, t: str(x.t, 200), stato: STATI.some(s => s[0] === x.stato) ? x.stato : 'da_iniziare' };
      if (str(x.nota, 2000)) o.nota = str(x.nota, 2000);
      if (['spenta', 'aiuta', 'bozze'].includes(x.ia)) o.ia = x.ia;
      return o;
    });
  }
  function pulisciFonti(F) {
    const o = {};
    for (const [k, x] of Object.entries(ogg(F)).slice(0, 2000)) {
      if (!kOk(k) || !x || !(str(x.titolo, 400) || str(x.autori, 400))) continue;
      const y = { autori: str(x.autori, 400), anno: /^\d{4}$/.test(String(x.anno || '')) ? String(x.anno) : '', titolo: str(x.titolo, 400), dove: str(x.dove, 300) };
      if (/^https?:\/\/[^\s<>"]+$/i.test(String(x.url || ''))) y.url = String(x.url).slice(0, 600);
      if (str(x.doi, 120)) y.doi = str(x.doi, 120);
      y.tipo = x.tipo === 'libro' ? 'libro' : x.tipo === 'articolo' ? 'articolo' : (str(x.volume, 20) || str(x.pagine, 30) ? 'articolo' : 'libro');
      for (const c of ['volume', 'numero', 'pagine', 'luogo']) if (str(x[c], 60)) y[c] = str(x[c], 60);
      if (str(x.nota, 1000)) y.nota = str(x.nota, 1000);
      o[k] = y;
    }
    return o;
  }
  // nuova riga: la precedente va fra le versioni (se diversa)
  function nuovaRiga(d, testo, oggi) {
    const r = d.riga || { testo: '', versioni: [] }, t = str(testo, 400);
    if (r.testo && r.testo !== t) r.versioni = (r.versioni || []).concat([{ testo: r.testo, data: r.data || oggi }]).slice(-30);
    d.riga = { testo: t, data: oggi, versioni: r.versioni || [] };
    return d;
  }
  /* ---------- IA nella tesi (PLAN-6, punto 14) ---------- */
  const LIVELLI_IA = [['spenta', 'Spenta'], ['aiuta', 'Mi aiuta'], ['bozze', 'Scrive bozze']];
  const TIPI_IA = { scaletta: 'Scaletta proposta', bozza: 'Bozza scritta', spiega: 'Spiegazione' };
  // il livello di un capitolo: il suo, altrimenti quello della tesi
  const livelloIA = (d, k) => { const c = (ogg(d).capitoli || []).find(x => x && x.k === k); return c && c.ia ? c.ia : (ogg(d).ia || 'aiuta'); };
  const cognome = a => (str(a, 400).split(';')[0].split(',')[0] || '').trim();
  const normC = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]/g, '');
  // le Fonti come le vede l'IA: «(Cognome, anno)» e il titolo; niente altro
  const fontiPerIA = F => Object.values(ogg(F)).filter(f => f && str(f.titolo, 400)).map(f => ({ cita: '(' + (cognome(f.autori) || '[manca]') + ', ' + (f.anno || 's.d.') + ')', titolo: str(f.titolo, 400), dove: str(f.dove, 300) }));
  /* citazioni nella bozza che non sono fra le Fonti: bloccate nel codice, al loro posto [da completare].
     Si accettano solo «(Cognome, anno)», «(Cognome et al., anno)», «Cognome (anno)» con cognome e anno di una Fonte;
     i numeri fra parentesi quadre non vengono dalle Fonti e si tolgono. */
  function verificaCitazioni(testo, F) {
    const ok = new Set(Object.values(ogg(F)).filter(f => f && f.titolo).map(f => normC(cognome(f.autori)) + ' ' + (f.anno || 'sd')));
    const bloccate = [];
    const prova = (aut, anno, orig) => { const k = normC(aut) + ' ' + (/^s\.?\s*d\.?$/i.test(anno) ? 'sd' : anno.replace(/[a-z]$/, '')); if (ok.has(k)) return orig; bloccate.push(orig); return '[da completare: fonte non nelle Fonti]'; };
    let t = String(testo || '');
    t = t.replace(/\[(\d+(?:\s*[-–,]\s*\d+)*)\]/g, m => { bloccate.push(m); return '[da completare: fonte non nelle Fonti]'; });
    // fra parentesi: anche più citazioni separate da «;»
    t = t.replace(/\(([^()]*?\b(?:1[5-9]\d\d|20\d\d)[a-z]?|[^()]*?s\.\s?d\.)\)/g, (m, dentro) => {
      if (!/\p{Lu}/u.test(dentro)) return m;
      const pezzi = dentro.split(';').map(pz => { const a = /(\p{Lu}[\p{L}'’-]+)/u.exec(pz), y = /\b(1[5-9]\d\d|20\d\d)[a-z]?\b|s\.\s?d\./.exec(pz); return a && y ? prova(a[1], y[0], pz.trim()) : pz.trim(); });
      return pezzi.every(p => p.startsWith('[da completare')) ? pezzi.join('; ') : '(' + pezzi.join('; ') + ')';
    });
    t = t.replace(/\b(\p{Lu}[\p{L}'’-]+)(\s+(?:et al\.|e coll\.))?\s*\((1[5-9]\d\d|20\d\d)[a-z]?\)/gu, (m, a, x, y) => { const r = prova(a, y, m); return r === m ? m : a + (x || '') + ' [da completare: fonte non nelle Fonti]'; });
    return { testo: t, bloccate };
  }
  // la richiesta per una bozza o una scaletta: solo titolo, note del capitolo e Fonti; cosa manca → [da completare]
  function richiestaIA(d, k, tipo, note) {
    const D = ogg(d), c = (D.capitoli || []).find(x => x && x.k === k) || { t: '' }, F = fontiPerIA(D.fonti);
    const tipoT = TIPI[D.tipoTesi] || 'tesi';
    const regole = tipo === 'bozza'
      ? 'Scrivi una bozza in prosa del capitolo, nella lingua delle note. Usa SOLO le informazioni nelle note e le fonti elencate. Cita solo con la forma indicata accanto a ogni fonte, per esempio (Rossi, 2020). Non citare altre fonti, non inventare dati, numeri, risultati o citazioni. Dove manca un\'informazione scrivi [da completare] e vai avanti.'
      : 'Proponi una scaletta del capitolo: solo punti brevi, niente prosa. Usa le note e le fonti elencate. Dove manca qualcosa scrivi [da completare]. Non inventare fonti.';
    const system = 'Aiuti una persona a scrivere la sua ' + tipoT + '. ' + regole;
    const user = 'Capitolo: ' + (c.t || '[da completare]') + '\n\nNote della persona:\n' + (str(note, 8000) || '[nessuna nota]') + '\n\nFonti (le sole che puoi citare):\n' + (F.length ? F.map(f => '- ' + f.cita + ' ' + f.titolo + (f.dove ? '. ' + f.dove : '')).join('\n') : '[nessuna fonte: non citare niente]');
    return { system, user, manda: { capitolo: c.t, note: !!str(note, 8000), fonti: F.length } };
  }
  /* registro dell'uso dell'IA: nel piano (st.registroIA = { id della tesi: { k: voce } }), fuori dai dati della tesi,
     così si unisce voce per voce: vince la modifica più recente e una voce tolta ha la sua data (del) e non torna. */
  function pulisciRegistro(R) {
    const o = {};
    for (const [id, V] of Object.entries(ogg(R)).slice(0, 200)) {
      if (!/^ts-[a-z0-9]{1,12}$/.test(id)) continue;
      const m = {};
      for (const [k, v] of Object.entries(ogg(V)).slice(-2000)) {
        if (!kOk(k) || !v) continue;
        const mod = +v.mod > 0 ? +v.mod : 0;
        if (v.del) { m[k] = { mod, del: +v.del || mod }; continue; }
        if (!/^\d{4}-\d{2}-\d{2}/.test(v.data || '') || !TIPI_IA[v.tipo]) continue;
        m[k] = { data: String(v.data).slice(0, 16), capitolo: str(v.capitolo, 200), tipo: v.tipo, servizio: str(v.servizio, 80), mod };
      }
      if (Object.keys(m).length) o[id] = m;
    }
    return o;
  }
  function unisciRegistro(a, b) {
    const A = pulisciRegistro(a), B = pulisciRegistro(b);
    let nuovi = 0;
    for (const [id, V] of Object.entries(B)) {
      const M = A[id] = A[id] || {};
      for (const [k, v] of Object.entries(V)) if (!M[k] || (v.mod || 0) > (M[k].mod || 0)) { if (!M[k]) nuovi++; M[k] = v; }
    }
    return { registro: A, nuovi };
  }
  // le voci vive di una tesi, dalla più vecchia
  const vociRegistro = (R, id) => Object.entries(ogg(ogg(R)[id])).filter(([, v]) => v && !v.del).map(([k, v]) => Object.assign({ k }, v)).sort((x, y) => String(x.data).localeCompare(String(y.data)));
  function pulisci(d) {
    const D = ogg(d), o = Object.assign({}, D);
    o.tipoTesi = TIPI[D.tipoTesi] ? D.tipoTesi : '';
    o.cfu = Math.max(0, Math.min(60, Math.round((+String(D.cfu || 0).replace(',', '.') || 0) * 2) / 2));
    o.esame = /^[a-z0-9]{1,12}$/.test(D.esame || '') ? D.esame : '';
    o.file = D.file && str(D.file.percorso, 1000) ? { percorso: str(D.file.percorso, 1000) } : null;
    o.capitoli = pulisciCapitoli(D.capitoli);
    o.fonti = pulisciFonti(D.fonti);
    // la tesi in una riga, per chi non studia la materia: con le versioni di prima
    { const r = ogg(D.riga); o.riga = { testo: str(r.testo, 400), data: /^\d{4}-\d{2}-\d{2}$/.test(r.data || '') ? r.data : '', versioni: (Array.isArray(r.versioni) ? r.versioni : []).filter(v => v && str(v.testo, 400)).slice(-30).map(v => ({ testo: str(v.testo, 400), data: /^\d{4}-\d{2}-\d{2}$/.test(v.data || '') ? v.data : '' })) }; }
    o.stile = STILI_OK.includes(D.stile) ? D.stile : 'apa';
    // controllo del file Word (punto 13): gli avvisi ignorati non tornano
    // IA (punto 14): livello per la tesi (i capitoli possono averne uno proprio), avviso visto, registro d'uso
    o.ia = LIVELLI_IA.some(l => l[0] === D.ia) ? D.ia : 'aiuta';
    o.iaAvviso = /^\d{4}-\d{2}-\d{2}$/.test(D.iaAvviso || '') ? D.iaAvviso : '';
    o.ignorati = [...new Set((Array.isArray(D.ignorati) ? D.ignorati : []).filter(x => typeof x === 'string' && /^[a-z]{3,14}-[a-z0-9]{1,8}$/.test(x)))].slice(-3000);
    o.valutatori = (Array.isArray(D.valutatori) ? D.valutatori : []).filter(x => x && str(x.nome, 120)).slice(0, 10).map(x => ({ k: kOk(x.k) ? x.k : nuovoK(), nome: str(x.nome, 120), ente: str(x.ente, 160) }));
    return o;
  }
  // avanzamento: media dei capitoli secondo lo stato (pronto = 1)
  function avanzamento(d) {
    const C = pulisciCapitoli(ogg(d).capitoli); if (!C.length) return 0;
    return Math.round(C.reduce((s, c) => s + STATI.find(x => x[0] === c.stato)[2], 0) / C.length * 100);
  }
  const stato = d => { const C = pulisciCapitoli(ogg(d).capitoli); if (!C.length) return 'Da impostare'; if (C.every(c => c.stato === 'pronto')) return 'Pronta'; if (C.some(c => c.stato !== 'da_iniziare')) return 'In scrittura'; return 'Da iniziare'; };
  // esami del piano che sembrano la prova finale: da proporre come collegamento (mai in automatico)
  const RX = /prova\s+finale|\btesi\b|elaborato\s+finale|final\s+(exam|thesis|dissertation)|\bthesis\b|dissertation|abschlussarbeit|trabajo\s+fin|travail\s+de\s+fin|m[ée]moire/i;
  const candidati = esami => Object.entries(ogg(esami)).filter(([, e]) => e && RX.test(String(e.n || ''))).map(([k, e]) => ({ k, n: e.n, cfu: +e.cfu || 0 }));
  // CFU della tesi una volta sola: collegata all'esame → quelli dell'esame (che contano già con l'esame), la tesi 0 in più
  function cfu(d, esami) {
    const D = ogg(d), e = D.esame && ogg(esami)[D.esame];
    if (e) return { cfu: +e.cfu || 0, daEsame: true, inPiu: 0 };
    const c = +D.cfu || 0; return { cfu: c, daEsame: false, inPiu: c };
  }
  // per la mappa e i conti: le tesi da aggiungere alle attività (solo quelle non collegate, con CFU propri)
  const perConti = (lavori, esami) => Object.entries(ogg(lavori)).filter(([id, v]) => v && !v.del && v.tipo === 'tesi').map(([id, v]) => {
    const c = cfu(v.dati, esami); return { id, n: v.n, cfu: c.inPiu, collegata: c.daEsame, completato: v.stato === 'concluso' || stato(v.dati) === 'Pronta' };
  });
  /* bibliografia in tre stili, controllati su fonti aperte il 2026-12-27 (docs/TESI-FONTI.md):
     APA 7 (Purdue OWL), Vancouver (NLM, «Samples of Formatted References»), Harvard (UCD Library).
     Dove manca un dato si scrive [manca]: niente si inventa. Restituisce parti { t, i } (i = corsivo). */
  const M = '[manca]';
  const STILI_OK = ['apa', 'vancouver', 'harvard'];
  const autoriDi = s => String(s || '').split(';').map(x => x.trim()).filter(Boolean).map(x => { const [c, n] = x.split(',').map(y => (y || '').trim()); return { c, n: n || '' }; });
  const iniz = (n, punto) => n.split(/[\s-]+/).filter(Boolean).map(w => w[0].toUpperCase() + (punto ? '.' : '')).join(punto ? ' ' : '');
  const STILI = { apa: 'APA 7', vancouver: 'Vancouver', harvard: 'Harvard' };
  function bibliografia(f, stile) {
    const A = autoriDi(f.autori), anno = f.anno || M, tit = f.titolo || M, dove = f.dove || M, art = f.tipo === 'articolo';
    const P = []; const t = x => P.push({ t: x, i: false }), it = x => P.push({ t: x, i: true });
    if (stile === 'vancouver') {
      t((A.length ? A.slice(0, 6).map(a => a.c + (a.n ? ' ' + iniz(a.n, false) : '')).join(', ') + (A.length > 6 ? ', et al' : '') : M) + '. ');
      if (art) t(`${tit}. ${dove}. ${anno}${f.volume ? ';' + f.volume : ''}${f.numero ? '(' + f.numero + ')' : ''}${f.pagine ? ':' + f.pagine : ''}.`);
      else t(`${tit}. ${f.luogo ? f.luogo + ': ' : ''}${dove}; ${anno}.`);
    } else if (stile === 'harvard') {
      const aut = A.length ? A.map(a => a.c + (a.n ? ', ' + iniz(a.n, true) : '')) : [M];
      t(`${aut.length > 1 ? aut.slice(0, -1).join(', ') + ' and ' + aut[aut.length - 1] : aut[0]} (${anno}) `);
      if (art) { t(`'${tit}', `); it(dove); t(`${f.volume ? ', ' + f.volume : ''}${f.numero ? '(' + f.numero + ')' : ''}${f.pagine ? ', pp. ' + f.pagine : ''}.`); }
      else { it(tit); t(`. ${f.luogo ? f.luogo + ': ' : ''}${dove}.`); }
    } else {
      const aut = A.length ? A.map(a => a.c + (a.n ? ', ' + iniz(a.n, true) : '')) : [M];
      t(`${aut.length > 1 ? aut.slice(0, -1).join(', ') + ', & ' + aut[aut.length - 1] : aut[0]} (${anno}). `);
      if (art) { t(tit + '. '); it(dove + (f.volume ? ', ' + f.volume : '')); t(`${f.numero ? '(' + f.numero + ')' : ''}${f.pagine ? ', ' + f.pagine : ''}.`); }
      else { it(tit); t(`. ${dove}.`); }
    }
    if (f.doi) t(stile === 'vancouver' ? ` doi:${f.doi}` : ` https://doi.org/${f.doi}`);
    return P;
  }
  const testoBib = P => P.map(p => p.t).join('');
  return { pulisciRegistro, unisciRegistro, vociRegistro, LIVELLI_IA, TIPI_IA, livelloIA, verificaCitazioni, richiestaIA, fontiPerIA, nuovaRiga, STILI, bibliografia, testoBib, autoriDi, TIPI, STATI, BASE, nuovoK, capitoliBase, pulisciCapitoli, pulisciFonti, pulisci, avanzamento, stato, candidati, cfu, perConti };
});
