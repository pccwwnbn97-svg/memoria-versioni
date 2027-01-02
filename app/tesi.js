/* La tesi (PLAN-6, punto 10): un lavoro di tipo «tesi» (web/lavori.js, codici ts-…). Modulo puro (prove: test/tesi.test.js).
   dati della tesi:
     tipoTesi   sperimentale | compilativa | progettuale | giuridica | umanistica
     cfu        CFU della tesi (Studente); se è collegata all'esame «Prova finale» (esame) contano quelli dell'esame, una volta sola
     esame      codice dell'esame del piano collegato (facoltativo)
     file       { percorso } il file Word della tesi: l'app lo apre e lo legge, non lo cambia mai
     capitoli   [{ k, t, stato, nota? }] stato: da iniziare, in scrittura, dal relatore, da correggere, pronto
     fonti      { k: { autori, anno, titolo, dove, url, nota … } } (i campi in più della 1.0.15: web/biblio.js)
     valutatori [{ k, nome, ente }] (PhD)
   Le scadenze della tesi sono scadenze del Piano (st.eventi, tipo «scadenza», lav = codice della tesi); le sessioni di
   scrittura sono impegni del Piano di tipo «scrittura». */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(require('./biblio')); else root.TESI = f(root.BIBLIO); })(typeof self !== 'undefined' ? self : this, function (BI) {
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
      const sk = (Array.isArray(x.sk) ? x.sk : []).filter(y => /^[a-z0-9-]{4,40}$/i.test(y || '')).slice(0, 30); if (sk.length) o.sk = sk; const tb = (Array.isArray(x.tb) ? x.tb : []).filter(y => /^[a-z0-9]{4,24}$/.test(y || '')).slice(0, 30); if (tb.length) o.tb = tb;   // gli schemi del capitolo
      if (['spenta', 'aiuta', 'bozze'].includes(x.ia)) o.ia = x.ia;
      return o;
    });
  }
  function pulisciFonti(F) {
    const o = {};
    for (const [k, x] of Object.entries(ogg(F)).slice(0, 2000)) {
      if (!kOk(k) || !x || !(str(x.titolo, 400) || str(x.autori, 400))) continue;
      const y = { autori: str(x.autori, 4000), anno: /^\d{4}$/.test(String(x.anno || '')) ? String(x.anno) : '', titolo: str(x.titolo, 1000), dove: str(x.dove, 400) };
      if (/^https?:\/\/[^\s<>"]+$/i.test(String(x.url || ''))) y.url = String(x.url).slice(0, 600);
      if (str(x.doi, 120)) y.doi = str(x.doi, 120);
      y.tipo = Object.prototype.hasOwnProperty.call(BI.TIPI, x.tipo) ? x.tipo : (str(x.volume, 20) || str(x.pagine, 30) ? 'articolo' : 'libro');
      for (const c of ['volume', 'numero', 'pagine', 'luogo']) if (str(x[c], 60)) y[c] = str(x[c], 60);
      if (str(x.nota, 4000)) y.nota = str(x.nota, 4000);
      // campi della 1.0.15: si scrivono solo se ci sono, così le fonti di prima restano identiche
      for (const [c, n] of [['editore', 300], ['curatori', 2000], ['collana', 300], ['edizione', 60], ['isbn', 40], ['issn', 12], ['lingua', 40], ['riassunto', 6000], ['chiave', 80]]) if (str(x[c], n)) y[c] = str(x[c], n);
      for (const c of ['data', 'consultato']) if (/^\d{4}-\d{2}(-\d{2})?$/.test(x[c] || '')) y[c] = x[c];
      const et = Array.isArray(x.etichette) ? BI.etichetteDi(x.etichette) : []; if (et.length) y.etichette = et;
      const pi = Object.entries(ogg(x.piu)).filter(([a, b]) => /^[a-z0-9_][a-z0-9_-]{0,39}$/.test(a) && a !== '__proto__' && str(b, 2000)).slice(0, 40).map(([a, b]) => [a, str(b, 2000)]); if (pi.length) y.piu = Object.fromEntries(pi);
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
  const cognome = a => (BI.persone(str(a, 4000))[0] || { c: '' }).c;
  const normC = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]/g, '');
  // le Fonti come le vede l'IA: «(Cognome, anno)» e il titolo; niente altro
  const fontiPerIA = F => Object.values(ogg(F)).filter(f => f && str(f.titolo, 400)).map(f => ({ cita: '(' + (cognome(f.autori) || '[manca]') + ', ' + (f.anno || 's.d.') + ')', titolo: str(f.titolo, 400), dove: str(f.dove, 300) }));
  /* citazioni nella bozza che non sono fra le Fonti: bloccate nel codice, al loro posto [da completare].
     Si accettano solo «(Cognome, anno)», «(Cognome et al., anno)», «Cognome (anno)» con cognome e anno di una Fonte;
     i numeri fra parentesi quadre non vengono dalle Fonti e si tolgono. */
  // come può comparire una fonte fra parentesi: il cognome intero, la sua prima o ultima parola maiuscola («van der Berg» → «Berg»),
  // la sigla di un ente («Organizzazione Mondiale della Sanità» → «OMS»); senza autori i curatori, e se mancano la prima parola del titolo
  function impronteCita(f) {
    const p = BI.persone(f.autori || f.curatori)[0], c = p ? p.c : '', W = String(c || f.titolo || '').match(/\p{Lu}[\p{L}'’-]*/gu) || [], anno = f.anno || 'sd';
    const N = c ? [c, W[0], W[W.length - 1], p.ente && W.length > 1 ? W.map(w => w[0]).join('') : ''] : [W[0]];
    return [...new Set(N.filter(Boolean).map(normC).filter(Boolean))].map(x => x + ' ' + anno).concat(c ? [] : [' ' + anno]);
  }
  function verificaCitazioni(testo, F) {
    const ok = new Set(Object.values(ogg(F)).filter(f => f && f.titolo).flatMap(impronteCita));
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
  const autoriDi = s => BI.persone(s).map(p => ({ c: p.c, n: p.n })), suff = s => BI.persone(s).map(p => (/^(jr|sr|i{2,3}|iv)\.?$/i.test(p.j) ? p.j : ''));
  const iniz = (n, punto) => n.split(/[\s-]+/).filter(Boolean).map(w => w[0].toUpperCase() + (punto ? '.' : '')).join(punto ? ' ' : '');
  const STILI = { apa: 'APA 7', vancouver: 'Vancouver', harvard: 'Harvard' };
  function bibliografia(f, stile) {
    const A = autoriDi(f.autori), anno = f.anno || M, tit = f.titolo || M, dove = f.dove || M, art = f.tipo === 'articolo';
    if (!/^(libro|articolo)$/.test(f.tipo || 'libro') || (f.tipo === 'libro' && !A.length && f.curatori)) { const Q = altriTipi(f, stile); if (f.doi) Q.push({ t: stile === 'vancouver' ? ` doi:${f.doi}` : ` https://doi.org/${f.doi}`, i: false }); return Q; }
    const P = []; const t = x => P.push({ t: x, i: false }), it = x => P.push({ t: x, i: true }), ed = f.edizione && !art ? ORD_EN(f.edizione) : '';
    if (stile === 'vancouver') {
      t((A.length ? A.slice(0, 6).map(a => a.c + (a.n ? ' ' + iniz(a.n, false) : '')).join(', ') + (A.length > 6 ? ', et al' : '') : M) + '. ');
      if (art) t(`${tit}. ${dove}. ${anno}${f.volume ? ';' + f.volume : ''}${f.numero ? '(' + f.numero + ')' : ''}${f.pagine ? ':' + f.pagine : ''}.`);
      else t(`${tit}. ${ed ? ed + ' ' : ''}${f.luogo ? f.luogo + ': ' : ''}${dove}; ${anno}.`);
    } else if (stile === 'harvard') {
      const aut = A.length ? A.map(a => a.c + (a.n ? ', ' + iniz(a.n, true) : '')) : [M];
      t(`${aut.length > 1 ? aut.slice(0, -1).join(', ') + ' and ' + aut[aut.length - 1] : aut[0]} (${anno}) `);
      if (art) { t(`'${tit}', `); it(dove); t(`${f.volume ? ', ' + f.volume : ''}${f.numero ? '(' + f.numero + ')' : ''}${f.pagine ? ', pp. ' + f.pagine : ''}.`); }
      else { it(tit); t(`. ${ed ? ed + ' ' : ''}${f.luogo ? f.luogo + ': ' : ''}${dove}.`); }
    } else {
      const aut = A.length ? A.map(a => a.c + (a.n ? ', ' + iniz(a.n, true) : '')) : [M];
      t(`${aut.length > 1 ? aut.slice(0, -1).join(', ') + ', & ' + aut[aut.length - 1] : aut[0]} (${anno}). `);
      if (art) { t(tit + '. '); it(dove + (f.volume ? ', ' + f.volume : '')); t(`${f.numero ? '(' + f.numero + ')' : ''}${f.pagine ? ', ' + f.pagine : ''}.`); }
      else { it(tit); t(`${ed ? ' (' + ed + ')' : ''}. ${dove}.`); }
    }
    if (f.doi) t(stile === 'vancouver' ? ` doi:${f.doi}` : ` https://doi.org/${f.doi}`);
    return P;
  }
  // i tipi della 1.0.15, nelle stesse tre guide: capitoli, convegni, tesi, rapporti, pagine web, leggi, sentenze, dati
  const ORD_EN = n => (/^\d+$/.test(n) ? n + ([, 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th') + ' ed.' : /ed/i.test(n) ? n : n + ' ed.');
  function altriTipi(f, stile) {
    const A = autoriDi(f.autori), J = suff(f.autori), C = autoriDi(f.curatori), anno = f.anno || M, tit = f.titolo || M, P = [], t = x => P.push({ t: x, i: false }), it = x => P.push({ t: x, i: true }), va = stile === 'vancouver', ha = stile === 'harvard', e = ha ? ' and ' : ', & ';
    const fila = L => (L.length > 1 ? L.slice(0, -1).join(', ') + e + L[L.length - 1] : L[0]), vn = L => L.slice(0, 6).map(a => a.c + (a.n ? ' ' + iniz(a.n, false) : '')).join(', ') + (L.length > 6 ? ', et al' : '');
    const dentro = f.tipo === 'capitolo' || f.tipo === 'convegno', soloCur = !A.length && C.length && !dentro, chi = A.length ? A : soloCur ? C : [], norma = f.tipo === 'legge' || f.tipo === 'sentenza', ed = f.edizione ? ORD_EN(f.edizione) : '', cur = soloCur ? (ha ? ' (ed' + (C.length > 1 ? 's' : '') + '.)' : va ? ', editor' + (C.length > 1 ? 's' : '') : ' (Ed' + (C.length > 1 ? 's' : '') + '.)') : '';
    const altri = BI && f.piu && f.piu[soloCur ? 'altri-curatori' : 'altri-autori'], rete = f.url && !f.doi, pag = f.pagine, NOME = { tesi: 'Tesi', dati: 'Dati', programma: 'Programma' }[f.tipo];
    // senza autori il titolo sta davanti: è la regola delle tre guide, non un dato che manca
    const capo = chi.length ? (va ? vn(chi) + (altri && chi.length <= 6 ? ', et al' : '') : fila(chi.map((a, i) => a.c + (a.n ? ', ' + iniz(a.n, true) : '') + (A.length && J[i] ? ', ' + J[i] : ''))) + (altri ? ', et al.' : '')) + cur : '';
    if (va) {
      if (capo) t(capo.replace(/\.$/, '') + '. '); t(tit + (rete || f.tipo === 'sito' ? ' [Internet]' : '') + (NOME ? ' [' + NOME + ']' : '') + '. '); if (dentro) t('In: ' + (C.length ? vn(C) + ', editor' + (C.length > 1 ? 's' : '') + '. ' : '') + (f.dove || M) + '. '); if (ed) t(ed.replace(/\.$/, '') + '. ');
      const casa = dentro ? f.editore : f.dove; t((f.luogo ? f.luogo + ': ' : '') + (casa ? casa + '; ' : '') + anno + (f.consultato ? ' [cited ' + f.consultato + ']' : '') + '.'); if (f.numero && !dentro) t(' No. ' + f.numero + '.'); if (pag) t(' p. ' + pag + '.'); if (rete) t(' Available from: ' + f.url); return P;
    }
    const data = ha ? ` (${anno}) ` : ` (${anno}). `; if (capo) t((ha ? capo : capo.replace(/\.?$/, '.')) + data); const lib = [!ha && ed, !dentro && f.numero && !norma && 'No. ' + f.numero, !ha && dentro && pag && 'pp. ' + pag].filter(Boolean).join(', ');
    if (dentro) { t(ha ? `'${tit}', in ` : tit + '. In '); if (C.length) t((ha ? fila(C.map(a => a.c + (a.n ? ', ' + iniz(a.n, true) : ''))) : fila(C.map(a => (a.n ? iniz(a.n, true) + ' ' : '') + a.c)).replace(C.length === 2 ? ', & ' : '\u0000', ' & ')) + (ha ? ` (ed${C.length > 1 ? 's' : ''}.) ` : ` (Ed${C.length > 1 ? 's' : ''}.), `)); it(f.dove || M); if (lib) t(` (${lib})`); t('.'); if (ha && ed) t(' ' + ed); if (f.editore) t(' ' + (ha && f.luogo ? f.luogo + ': ' : '') + f.editore + (ha && pag ? '' : '.')); if (ha && pag) t((f.editore ? ', ' : ' ') + 'pp. ' + pag + '.'); }
    else { it(tit); if (lib) t(` (${lib})`); if (NOME) t(ha ? '. ' + NOME : ` [${NOME}${f.tipo === 'tesi' && f.dove ? ', ' + f.dove : ''}]`); if (!capo) t((ha ? '' : '.') + data.replace(/\. $/, '').replace(/ $/, '')); t('.'); if (ha && ed) t(' ' + ed); if (f.dove && !(NOME === 'Tesi' && !ha)) t(' ' + (ha && f.luogo && f.tipo !== 'sito' ? f.luogo + ': ' : '') + f.dove + '.'); if (norma && f.numero) t(' N. ' + f.numero + '.'); if (pag) t(' pp. ' + pag + '.'); }
    if (rete) t(ha ? ` Available at: ${f.url}${f.consultato ? ` (Accessed: ${f.consultato})` : ''}.` : ' ' + f.url); return P;
  }
  const testoBib = P => P.map(p => p.t).join('');
  return { impronteCita, pulisciRegistro, unisciRegistro, vociRegistro, LIVELLI_IA, TIPI_IA, livelloIA, verificaCitazioni, richiestaIA, fontiPerIA, nuovaRiga, STILI, bibliografia, testoBib, autoriDi, TIPI, STATI, BASE, nuovoK, capitoliBase, pulisciCapitoli, pulisciFonti, pulisci, avanzamento, stato, candidati, cfu, perConti };
});
