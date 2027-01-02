/* Motore comune (PLAN-6, punto 3): esame, progetto e percorso sono per l'app la stessa cosa. Un «lavoro» ha
   un nome, argomenti, materiale, note, errori, flashcard, sessioni e a volte una data.
   - Gli esami restano salvati come sono (profilo, NS_PROFILE.esami). Progetti, percorsi e tesi stanno nel piano
     (st.lavori), quindi entrano nella copia dei dati e in «Porta sul telefono».
   - Codici fissi, senza conflitti con gli esami (che sono solo lettere e cifre): pj-… progetto, pc-… percorso,
     ts-… tesi, cn-… concorso. Rinominare cambia solo il nome: flashcard, note ed errori restano legati al codice.
   - Eliminare non cancella la voce: la segna con la data (del), così l'unione di due dispositivi non la fa
     ricomparire; vince la modifica più recente (mod).
   - Le schede della pagina comune (web/esame.js) cambiano con il tipo.
   Modulo puro: si prova con require. */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.LAVORI = f(); })(typeof self !== 'undefined' ? self : this, function () {
  const PREF = { progetto: 'pj', percorso: 'pc', tesi: 'ts', concorso: 'cn' };
  const TIPI = ['esame', 'progetto', 'percorso', 'tesi', 'concorso'];
  const SCHEDE = {
    esame: [['panoramica', 'Panoramica'], ['argomenti', 'Argomenti'], ['materiale', 'Materiale'], ['miei', 'I miei lavori'], ['conversazioni', 'Conversazioni'], ['progetti', 'Progetti'], ['errori', 'Errori e dubbi'], ['tentativi', 'Tentativi'], ['prove', 'Prove'], ['dati', 'Dati']],
    progetto: [['panoramica', 'Panoramica'], ['domande', 'Domande e prove'], ['articoli', 'Articoli e dati'], ['dubbi', 'Dubbi e risultati negativi'], ['pubblicazioni', 'Pubblicazioni'], ['persone', 'Persone e scadenze'], ['diario', 'Diario'], ['foglietti', 'Foglietti'], ['miei', 'I miei lavori'], ['conversazioni', 'Conversazioni']],
    percorso: [['panoramica', 'Panoramica'], ['tappe', 'Tappe'], ['risorse', 'Libri video e link'], ['riprendere', 'Da riprendere'], ['miei', 'I miei lavori'], ['conversazioni', 'Conversazioni'], ['dati', 'Dati']],
    tesi: [['panoramica', 'Panoramica'], ['capitoli', 'Capitoli'], ['fonti', 'Fonti'], ['guida', 'Come si scrive'], ['regolamento', 'Regolamento'], ['controllo', 'Controllo del file'], ['ia', 'IA e registro'], ['relatore', 'Relatore'], ['consegna', 'Consegna e discussione'], ['foglietti', 'Foglietti'], ['miei', 'I miei lavori'], ['conversazioni', 'Conversazioni']],
    // concorsi (PLAN-10): Argomenti ed Errori sono le schede dell'esame (web/esame.js), le altre le registra web/concorsi/ui.js
    concorso: [['panoramica', 'Panoramica'], ['bando', 'Bando'], ['argomenti', 'Argomenti'], ['quiz', 'Quiz e simulazioni'], ['scritti', 'Scritti e orale'], ['norme', 'Norme'], ['errori', 'Errori e dubbi'], ['domanda', 'Domanda e titoli'], ['esiti', 'Esiti'], ['miei', 'I miei lavori'], ['conversazioni', 'Conversazioni']]
  };
  // indirizzo della pagina comune: #esame/<codice>, #progetto/<codice>, #percorso/<codice>, #tesi/<codice>
  const RADICI = { esame: 'esame', progetto: 'progetto', percorso: 'percorso', tesi: 'tesi', concorso: 'concorso' };
  const COLORI = ['#3d6fe0', '#2f9e44', '#d9480f', '#7048e8', '#0c8599', '#c2255c', '#e67700', '#5c940d'];

  const tipoDi = id => { const m = /^(pj|pc|ts|cn)-/.exec(String(id || '')); return m ? { pj: 'progetto', pc: 'percorso', ts: 'tesi', cn: 'concorso' }[m[1]] : 'esame'; };
  const valido = id => /^(pj|pc|ts|cn)-[a-z0-9]{4,16}$/.test(String(id || ''));
  // codice di un lavoro (per chi lo controlla da fuori: eventi, collegamenti)
  const RE = /^(pj|pc|ts|cn)-[a-z0-9]{4,16}$/;
  function codice(tipo, esistenti, caso) {
    const p = PREF[tipo]; if (!p) throw new Error('tipo senza codice: ' + tipo);
    const rnd = caso || (() => Math.random());
    for (let i = 0; i < 50; i++) {
      const c = p + '-' + Math.floor(rnd() * 36 ** 6).toString(36).padStart(6, '0').slice(0, 6);
      if (!esistenti || !(c in esistenti)) return c;
    }
    throw new Error('codice non trovato');
  }
  const str = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
  const ymd = v => /^\d{4}-\d{2}-\d{2}$/.test(v || '') ? v : '';
  // un lavoro salvato nel piano: solo i campi conosciuti; le parti proprie del tipo (capitoli, tappe, prove…) in «dati»
  function pulisci(id, v) {
    if (!valido(id) || !v || typeof v !== 'object') return null;
    const o = { tipo: tipoDi(id), mod: +v.mod || 0 };
    if (+v.del) { o.del = +v.del; return o; }
    o.n = str(v.n, 120) || 'Senza titolo';
    o.k = str(v.k, 24) || o.n.slice(0, 24);
    o.c = /^#[0-9a-f]{6}$/i.test(v.c || '') ? v.c : COLORI[0];
    o.u = (Array.isArray(v.u) ? v.u : []).filter(Array.isArray).map(t => [str(t[0], 200), str(t[1], 300), str(t[2], 20)]).filter(t => t[0] && t[2]).slice(0, 300);
    o.stato = str(v.stato, 20);
    o.data = ymd(v.data);
    o.creato = +v.creato || o.mod;
    if (v.dati && typeof v.dati === 'object' && !Array.isArray(v.dati)) o.dati = JSON.parse(JSON.stringify(v.dati));
    return o;
  }
  function pulisciTutti(L) {
    const out = {};
    for (const [id, v] of Object.entries(L && typeof L === 'object' ? L : {})) { const o = pulisci(id, v); if (o) out[id] = o; }
    return out;
  }
  // unione di due dispositivi: per ogni codice vince la modifica più recente, eliminazioni comprese
  function unisci(a, b) {
    const out = pulisciTutti(a), B = pulisciTutti(b);
    let nuovi = 0, aggiornati = 0;
    for (const [id, v] of Object.entries(B)) {
      if (!out[id]) { out[id] = v; nuovi++; continue; }
      if ((v.mod || 0) > (out[id].mod || 0)) { out[id] = v; aggiornati++; }
    }
    return { lavori: out, nuovi, aggiornati };
  }
  // operazioni sul piano (st.lavori): ora = Date.now() salvo nelle prove
  function crea(L, tipo, campi, ora, caso) {
    const id = codice(tipo, L, caso), t = ora || Date.now();
    L[id] = pulisci(id, Object.assign({ c: COLORI[Object.keys(L).length % COLORI.length] }, campi, { mod: t, creato: t }));
    return id;
  }
  function cambia(L, id, campi, ora) {
    if (!L[id] || L[id].del) return false;
    L[id] = pulisci(id, Object.assign({}, L[id], campi, { mod: ora || Date.now() }));
    return true;
  }
  function elimina(L, id, ora) { if (!L[id]) return false; const t = ora || Date.now(); L[id] = { tipo: tipoDi(id), mod: t, del: t }; return true; }
  const vivi = (L, tipo) => Object.entries(L || {}).filter(([, v]) => v && !v.del && (!tipo || v.tipo === tipo)).map(([id, v]) => Object.assign({ id }, v));
  // lettura comune: esami del profilo e lavori del piano, nello stesso formato
  function tutti(esami, L) {
    const out = [];
    for (const [id, e] of Object.entries(esami || {})) out.push({ id, tipo: 'esame', n: e.n || id, k: e.k || e.n || id, c: e.c || COLORI[0], u: e.u || [], data: e.exam || '' });
    for (const v of vivi(L)) out.push({ id: v.id, tipo: v.tipo, n: v.n, k: v.k, c: v.c, u: v.u, data: v.data, stato: v.stato });
    return out;
  }
  const schede = tipo => SCHEDE[TIPI.includes(tipo) ? tipo : 'esame'];
  const href = (id, s) => '#' + RADICI[tipoDi(id)] + '/' + encodeURIComponent(id) + (s && s !== 'panoramica' ? '/' + s : '');
  return { RE, TIPI, SCHEDE, RADICI, COLORI, tipoDi, valido, codice, pulisci, pulisciTutti, unisci, crea, cambia, elimina, vivi, tutti, schede, href };
});
