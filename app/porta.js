/* «Porta sul telefono»: il piano in un file, e l'unione di due piani senza perdere niente.
   - esporta(st, profilo) → { tipo: 'memoria-piano', v: 1, creato, piano, profilo }: il profilo (corso, esami, sessioni) serve al telefono,
     che non ha le Impostazioni; le cartelle del computer restano fuori. leggiProfilo(testo) lo restituisce (o null).
   - unisci(qui, la) → { piano, conti }: tutto quello che c'è da una parte sola entra; quando c'è da tutte e due:
     sessioni, tentativi e schede: vince il più recente (ts); note dello stesso giorno diverse: si tengono tutte e due;
     impegni per uid; punti deboli: «fatto» vince; scelte e impostazioni: restano quelle di questo dispositivo.
   Modulo puro: si prova con require. Nessun dato lascia il computer se non scarichi tu il file. */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.PORTA = f(); })(typeof self !== 'undefined' ? self : this, function () {
  const TIPO = 'memoria-piano';
  // motore comune dei lavori: nel browser è window.LAVORI, con require si carica il file
  const LAVORI_MOD = typeof module === 'object' && module.exports ? require('./lavori') : (typeof self !== 'undefined' ? self.LAVORI : null);
  const CURIOSO_MOD = typeof module === 'object' && module.exports ? require('./curioso') : (typeof self !== 'undefined' ? self.CURIOSO : null);
  const TESI_MOD = typeof module === 'object' && module.exports ? require('./tesi') : (typeof self !== 'undefined' ? self.TESI : null);
  const PAROLE_MOD = typeof module === 'object' && module.exports ? require('./parole') : (typeof self !== 'undefined' ? self.PAROLE : null);
  const MIEI_MOD = typeof module === 'object' && module.exports ? require('./miei') : (typeof self !== 'undefined' ? self.MIEI : null);
  const LEZIONE_MOD = typeof module === 'object' && module.exports ? require('./lezione') : (typeof self !== 'undefined' ? self.LEZIONE : null);
  const BASI_MOD = typeof module === 'object' && module.exports ? require('./basi') : (typeof self !== 'undefined' ? self.BASI : null);
  const FUORI_MOD = typeof module === 'object' && module.exports ? require('./fuori') : (typeof self !== 'undefined' ? self.FUORI : null);
  const ACHI_MOD = typeof module === 'object' && module.exports ? require('./achiserve') : (typeof self !== 'undefined' ? self.ACHISERVE : null);
  const FOGLI_MOD = typeof module === 'object' && module.exports ? require('./foglietti') : (typeof self !== 'undefined' ? self.FOGLIETTI : null);
  const SITI_MOD = typeof module === 'object' && module.exports ? require('./miei-siti') : (typeof self !== 'undefined' ? self.MIEISITI : null);
  const ASP_MOD = typeof module === 'object' && module.exports ? require('./aspetto') : (typeof self !== 'undefined' ? self.ASPETTO : null);
  const MATE_MOD = typeof module === 'object' && module.exports ? require('./matematica') : (typeof self !== 'undefined' ? self.MATEMATICA : null);
  const MENU_MOD = typeof module === 'object' && module.exports ? require('./menustato') : (typeof self !== 'undefined' ? self.MENUSTATO : null);
  const ORME_MOD = () => (typeof module === 'object' && module.exports ? require('./orme') : typeof self !== 'undefined' ? self.ORME : null);   // nel browser arriva dopo questo file
  const copia = x => JSON.parse(JSON.stringify(x == null ? null : x));
  const ogg = x => (x && typeof x === 'object' && !Array.isArray(x)) ? x : {};
  function senzaCartelle(p) { const o = copia(ogg(p)); delete o.cartelle; return o; }
  // il registro dell'uso dell'IA nella tesi resta sul computer (PLAN-6, punto 16): non entra nel file
  function esporta(st, profilo) { const o = { tipo: TIPO, v: 1, creato: new Date().toISOString(), piano: copia(st) }; if (o.piano && o.piano.registroIA) delete o.piano.registroIA; if (profilo && Object.keys(ogg(profilo)).length) o.profilo = senzaCartelle(profilo); return o; }
  function leggiProfilo(testo) { let o; try { o = JSON.parse(testo); } catch (e) { return null; } return o && o.tipo === TIPO && o.profilo && typeof o.profilo === 'object' && !Array.isArray(o.profilo) ? senzaCartelle(o.profilo) : null; }
  function leggi(testo) {
    let o; try { o = JSON.parse(testo); } catch (e) { throw new Error('Il file non è un piano di Memoria.'); }
    if (!o || o.tipo !== TIPO || !o.piano || typeof o.piano !== 'object') throw new Error('Il file non è un piano di Memoria.');
    return o.piano;
  }
  function unisci(qui, la) {
    // con le orme (sincronizzazione, web/orme.js) l'ordine dell'unione non conta; senza, è il file portato a mano
    if (ORME_MOD() && ogg(qui).o && ogg(la).o && ogg(qui).m) { const r = ORME_MOD().unisci(qui, la); return { piano: r.doc, conti: r.conti }; }
    const a = copia(qui) || {}, b = ogg(la), c = { nuovi: 0, aggiornati: 0, tenutiEntrambi: 0 };
    const mappa = (k, scegli) => {
      const A = a[k] = ogg(a[k]);
      for (const [id, v] of Object.entries(ogg(b[k]))) {
        if (!(id in A)) { A[id] = copia(v); c.nuovi++; continue; }
        const r = scegli ? scegli(A[id], v) : A[id];
        if (JSON.stringify(r) !== JSON.stringify(A[id])) { A[id] = copia(r); c.aggiornati++; }
      }
    };
    // sessioni: giorno → sessione; vince la più recente
    a.sedute = ogg(a.sedute);
    for (const [d, L] of Object.entries(ogg(b.sedute))) {
      const A = a.sedute[d] = ogg(a.sedute[d]);
      for (const [sid, r] of Object.entries(ogg(L))) {
        if (!(sid in A)) { A[sid] = copia(r); c.nuovi++; }
        else if ((+r.ts || 0) > (+A[sid].ts || 0)) { A[sid] = copia(r); c.aggiornati++; }
      }
    }
    const rank = { skip: 1, half: 2, ok: 3 };
    mappa('days', (x, y) => (rank[y] || 0) > (rank[x] || 0) ? y : x);
    // note dello stesso giorno: se diverse, si tengono tutte e due
    mappa('notes', (x, y) => { if (x === y || !y) return x; if (!x) return y; if (String(x).includes(y)) return x; c.tenutiEntrambi++; return x + '\n— dal telefono —\n' + y; });
    // flashcard: vince quella ripassata più di recente (stesso esito su computer e telefono)
    mappa('cards', (x, y) => (x && x.del) ? x : (y && y.del) ? y : String((y && y.last) || '') > String((x && x.last) || '') ? y : x); mappa('free');
    // immagini delle flashcard coperte: vince la versione modificata più di recente
    mappa('occImg', (x, y) => (+(y && y.ts) || 0) > (+(x && x.ts) || 0) ? y : x);
    // istruzioni per l'IA: vince la modifica più recente, anche se le ha tolte
    mappa('istrEsame', (x, y) => (+(y && y.ts) || 0) > (+(x && x.ts) || 0) ? y : x);
    // prove d'esame: per esame, prove per codice e simulazioni senza doppioni
    { const A = a.proveEsame = ogg(a.proveEsame); for (const [k, v] of Object.entries(ogg(b.proveEsame))) { const x = A[k] = { prove: Array.isArray(ogg(A[k]).prove) ? A[k].prove : [], sim: Array.isArray(ogg(A[k]).sim) ? A[k].sim : [] }; const ids = new Set(x.prove.map(p => p && p.id)); for (const p of Array.isArray(v && v.prove) ? v.prove : []) if (p && !ids.has(p.id)) { x.prove.push(copia(p)); ids.add(p.id); c.nuovi++; } const sk = s => [s.d, s.modo, s.da, s.tot, s.max].join('|'), vs = new Set(x.sim.map(sk)); for (const s of Array.isArray(v && v.sim) ? v.sim : []) if (s && !vs.has(sk(s))) { x.sim.push(copia(s)); vs.add(sk(s)); c.nuovi++; } } }
    // registro dei ripassi: si sommano, senza doppioni
    if (Array.isArray(b.ripLog)) { const v = new Set((Array.isArray(a.ripLog) ? a.ripLog : []).map(x => x.k + x.d + x.g)); a.ripLog = (Array.isArray(a.ripLog) ? a.ripLog : []).concat(b.ripLog.filter(x => x && !v.has(x.k + x.d + x.g) && (v.add(x.k + x.d + x.g), true))).sort((x, y) => String(x.d).localeCompare(String(y.d))); } mappa('rifiuti'); mappa('avvisi'); mappa('alias'); if (b.doppie) mappa('doppie'); mappa('giorni'); mappa('argFatti'); mappa('exams');
    // errori: vince la voce ripassata più di recente; le risposte giuste si uniscono; chiuso vince (e resta nello storico)
    // progetti, percorsi e tesi (web/lavori.js): vince la modifica più recente; una voce eliminata resta eliminata
    { const LV = typeof LAVORI_MOD !== 'undefined' ? LAVORI_MOD : null; if (LV && (a.lavori || b.lavori)) { const r = LV.unisci(a.lavori, b.lavori); a.lavori = r.lavori; c.nuovi += r.nuovi; c.aggiornati += r.aggiornati; } }
    mappa('weak', (x, y) => {
      if (!y) return x; if (!x) return y;
      const z = Object.assign({}, (y.last || '') > (x.last || '') ? y : x);
      const g = [...new Set([...(x.giuste || []), ...(y.giuste || [])])].sort(); if (g.length) z.giuste = g;
      // «Collega a…»: vince il collegamento cambiato più di recente
      if ((x.colMod || y.colMod) && (y.colMod || 0) !== (x.colMod || 0)) { const w = (y.colMod || 0) > (x.colMod || 0) ? y : x; z.ex = w.ex; z.colMod = w.colMod; if (w.uid) z.uid = w.uid; else delete z.uid; }
      if ((y.done || y.stato === 'chiuso') && !(x.done || x.stato === 'chiuso')) Object.assign(z, { done: true, stato: 'chiuso', chiuso: y.chiuso || x.chiuso || '' });
      return z;
    });
    mappa('padronanza', (x, y) => (y && (y.at || '') > ((x && x.at) || '')) ? y : x);
    if (Array.isArray(b.prove)) { const visti = new Set((a.prove || []).map(p => JSON.stringify(p))); a.prove = (a.prove || []).slice(); for (const p of b.prove) if (!visti.has(JSON.stringify(p))) { a.prove.push(p); c.nuovi++; } }
    mappa('schede', (x, y) => (+ogg(y).ts || 0) > (+ogg(x).ts || 0) ? y : x);
    // tentativi d'esame: per esame e data, vince il più recente
    const T = new Map((Array.isArray(a.tentativi) ? a.tentativi : []).map(t => [t.id + '|' + t.d, t]));
    for (const t of Array.isArray(b.tentativi) ? b.tentativi : []) {
      const k = t.id + '|' + t.d, x = T.get(k);
      if (!x) { T.set(k, copia(t)); c.nuovi++; } else if ((+t.ts || 0) > (+x.ts || 0)) { T.set(k, copia(t)); c.aggiornati++; }
    }
    a.tentativi = [...T.values()];
    // impegni: per uid
    const U = new Set((Array.isArray(a.eventi) ? a.eventi : []).map(e => e.uid));
    a.eventi = Array.isArray(a.eventi) ? a.eventi : [];
    for (const e of Array.isArray(b.eventi) ? b.eventi : []) if (e && !U.has(e.uid)) { a.eventi.push(copia(e)); U.add(e.uid); c.nuovi++; }
      // scadenze (dato nuovo, PLAN-6): vince la modifica più recente; una scadenza tolta resta tolta, salvo una modifica più nuova
      else if (e && e.tipo === 'scadenza') { const i = a.eventi.findIndex(x => x.uid === e.uid); if (i >= 0 && (+e.mod || 0) > (+a.eventi[i].mod || 0)) { a.eventi[i] = copia(e); c.aggiornati++; } }
    // registro dell'IA della tesi: voce per voce, vince la più recente, le voci tolte restano tolte
    if (TESI_MOD && (a.registroIA || b.registroIA)) { const r = TESI_MOD.unisciRegistro(a.registroIA, b.registroIA); a.registroIA = r.registro; c.nuovi += r.nuovi; }
    // menu laterale (web/menustato.js): cose fissate e tolte una per una, le ultime cinque insieme
    if (MENU_MOD) {
      MENU_MOD.diPrima(a); const mb = MENU_MOD.diPrima(Object.assign({}, b)).menu;   // dati di una versione di prima: il menu resta intero
      if (a.menu || mb) a.menu = MENU_MOD.unisci(a.menu, mb);
    }
    // formule scritte prima della 1.0.15: restano testo finché non si confermano (web/matematica.js)
    // il primo video è già partito su uno dei due (web/guida-video/ui.js): non riparte
    if (+b.guida) a.guida = Math.max(+a.guida || 0, +b.guida);
    if (MATE_MOD) { MATE_MOD.diPrima(a); a.formule = MATE_MOD.unisci(a.formule, MATE_MOD.diPrima(Object.assign({}, b))); }
    // altre modalità accese (web/duemodi.js): vince la scelta più recente
    if (b.modi && typeof b.modi === 'object' && (+b.modi.mod || 0) > (+(a.modi && a.modi.mod) || 0)) a.modi = copia(b.modi);
    // scoperte dei Curiosi (web/curioso.js): vince la modifica più recente; un'eliminazione ha la sua data e resta
    { const CU = typeof CURIOSO_MOD !== 'undefined' ? CURIOSO_MOD : null; if (CU && (a.scoperte || b.scoperte)) { const r = CU.unisciScoperte(a.scoperte, b.scoperte); a.scoperte = r.scoperte; c.nuovi += r.conti.nuovi; c.aggiornati += r.conti.aggiornati; } }
    // «I miei siti» (web/miei-siti.js): sito per sito vince la modifica più recente; un sito tolto resta tolto. La scelta della Home resta di qui.
    if (SITI_MOD && (a.siti || b.siti)) { const r = SITI_MOD.unisci(a.siti, b.siti); a.siti = r.siti; c.nuovi += r.conti.nuovi; c.aggiornati += r.conti.aggiornati; }
    // Curiosi: interessi e percorsi di prima già passati (codici): quelli di qui, più quelli che mancano
    if (b.curioso && typeof b.curioso === 'object') { a.curioso = Object.assign({}, b.curioso, ogg(a.curioso)); a.curioso.da = Object.assign({}, ogg(b.curioso.da), ogg(ogg(a.curioso).da)); }
    // dati del dottorato: quelli di qui; se qui non ce ne sono, quelli dell'altra parte
    if (!Object.keys(ogg(a.phd)).length && Object.keys(ogg(b.phd)).length) { a.phd = copia(b.phd); c.nuovi++; }
    { const TA = ogg(a.tolti), TB = ogg(b.tolti); for (const [k, t] of Object.entries(TB)) if ((+t || 0) > (+TA[k] || 0)) TA[k] = +t; a.tolti = TA;
      a.eventi = a.eventi.filter(e => !(e && e.tipo === 'scadenza' && TA[e.uid] && TA[e.uid] >= (+e.mod || 0))); }
    if ((!Array.isArray(a.metodo) || !a.metodo.length) && Array.isArray(b.metodo) && b.metodo.length) { a.metodo = copia(b.metodo); c.nuovi++; }
    // lettura attiva: note per codice (vince la più recente), pagine viste unite, tempo il più lungo; dubbi: «chiuso» vince
    const LA = a.lettura = ogg(a.lettura), LB = ogg(b.lettura);
    LA.note = ogg(LA.note); LA.file = ogg(LA.file);
    for (const [id, n] of Object.entries(ogg(LB.note))) {
      if (!(id in LA.note)) { LA.note[id] = copia(n); c.nuovi++; } else if ((+ogg(n).ts || 0) > (+ogg(LA.note[id]).ts || 0)) { LA.note[id] = copia(n); c.aggiornati++; }
    }
    for (const [p, f] of Object.entries(ogg(LB.file))) {
      const x = LA.file[p]; if (!x) { LA.file[p] = copia(f); c.nuovi++; continue; }
      const pg = [...new Set([...(x.pagine || []), ...(ogg(f).pagine || [])])].sort((m, n) => m - n);
      if (pg.length !== (x.pagine || []).length || (+f.ms || 0) > (+x.ms || 0)) { LA.file[p] = Object.assign({}, x, { pagine: pg, ms: Math.max(+x.ms || 0, +f.ms || 0), tot: Math.max(+x.tot || 0, +f.tot || 0) }); c.aggiornati++; }
    }
    if (!LA.domande && LB.domande) LA.domande = copia(LB.domande);
    mappa('dubbi', (x, y) => (y && y.chiuso && !(x && x.chiuso)) ? Object.assign({}, x, { chiuso: y.chiuso }) : x);
    // «Le mie parole» (PLAN-11): voce per voce vince la più recente; una parola tolta resta tolta e la sua flashcard non torna
    // «Spiegalo a qualcuno»: lezioni tue e ricevute, vince la più recente, una lezione tolta resta tolta
    if (LEZIONE_MOD) for (const k of ['lezioniMie', 'lezioni']) if (a[k] || b[k]) { const r = LEZIONE_MOD.unisci(a[k], b[k]); a[k] = r.m; c.nuovi += r.conti.nuovi; c.aggiornati += r.conti.aggiornati; }
    // «Parti diverse»: basi per argomento e «Da dove parto» per esame, vince la scelta più recente; punto da cui riprendere: il più recente
    if (BASI_MOD) { if (a.basi || b.basi) { const r = BASI_MOD.unisci(a.basi, b.basi); a.basi = r.basi; c.nuovi += r.conti.nuovi; c.aggiornati += r.conti.aggiornati; } if (a.daDove || b.daDove) a.daDove = BASI_MOD.unisciDaDove(a.daDove, b.daDove); }
    { const R = a.riprendi = ogg(a.riprendi); for (const [k, v] of Object.entries(ogg(b.riprendi))) if (!R[k] || (+ogg(v).ts || 0) > (+R[k].ts || 0)) R[k] = copia(v); }
    // «Fuori dai libri»: vince la versione più recente, un collegamento tolto resta tolto; la scelta della lettura a settimana è una sola
    if (FUORI_MOD && (a.fuori || b.fuori)) { const r = FUORI_MOD.unisci(a.fuori, b.fuori); a.fuori = r.fuori; c.nuovi += r.conti.nuovi; c.aggiornati += r.conti.aggiornati; }
    if (FUORI_MOD && (a.fuoriSett || b.fuoriSett)) a.fuoriSett = FUORI_MOD.unisciSett(a.fuoriSett, b.fuoriSett);
    // l'aspetto (web/aspetto.js): il più recente, e tutti i temi con un nome
    if (ASP_MOD && (a.aspetto || b.aspetto)) a.aspetto = ASP_MOD.unisci(a.aspetto, b.aspetto);
    // le righe di «A chi serve» (funzione tolta): non si vedono più, ma nella copia e nell'unione restano
    if (ACHI_MOD && (a.aChi || b.aChi)) { const r = ACHI_MOD.unisci(a.aChi, b.aChi); a.aChi = r.aChi; c.nuovi += r.conti.nuovi; c.aggiornati += r.conti.aggiornati; }
    // «I foglietti»: voce per voce vince la più recente; un foglietto tagliato resta tagliato
    // «I miei lavori»: cartelle, posti e appunti; vince la modifica più recente, ciò che è tolto non torna
    if (MIEI_MOD && (a.miei || b.miei)) { const r = MIEI_MOD.unisci(a.miei, b.miei); a.miei = r.miei; c.nuovi += r.conti.nuovi; c.aggiornati += r.conti.aggiornati; }
    if (FOGLI_MOD && (a.fogli || b.fogli)) { const r = FOGLI_MOD.unisci(a.fogli, b.fogli); a.fogli = r.fogli; c.nuovi += r.conti.nuovi; c.aggiornati += r.conti.aggiornati; }
    if (PAROLE_MOD && (a.parole || b.parole)) { const r = PAROLE_MOD.unisci(a.parole, b.parole); a.parole = r.parole; c.nuovi += r.conti.nuovi; c.aggiornati += r.conti.aggiornati;
      for (const v of Object.values(a.parole)) if (v && v.via) for (const [k, x] of Object.entries(ogg(a.cards))) if (x && x.parola && a.parole[x.parola] === v) a.cards[k] = { del: 1 }; }
    return { piano: a, conti: c };
  }
  return { esporta, leggi, leggiProfilo, unisci, TIPO };
});
