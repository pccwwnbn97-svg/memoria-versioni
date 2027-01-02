/* Stato del gioco «La montagna che ricordava» (docs/GIOCO.md; PLAN-7, punto 5). Nessuna pagina: si prova con require.
   Il gioco legge i dati dello studio e non li cambia mai. Qui si salva solo quello che non si ricalcola:
     pers      personaggio { tipo, nome, colore, mod }
     oggetti   { id: { d: data in cui è arrivato, liv } }: gli oggetti trovati
     attesa    { id: d }: traguardi già raggiunti ma non ancora consegnati (al massimo uno al giorno). Si salvano subito
               perché alcuni vengono dal registro dei ripassi, che tiene solo le ultime 3000 righe.
     amici     { chiave del Dubbio: { nome, d } }: i Dubbi addomesticati
     luce      { argomento: livello più alto raggiunto (0-4) }
     conti     { pause, voce, misti }: conteggi che nei dati non c'erano e partono dal giorno in cui c'è il gioco (conti.da)
     partenza  da dove si è cominciato: prato, meta, poco, ritorno, altra, magistrale (deciso una volta, dai dati)
     scena     vero quando la scena di partenza e il biglietto sono stati chiusi
     vetta     la vetta (punto 6): { d, i (dove riprendere), ids (ordine fissato all'arrivo), gia (già aperte prima), visto, fatto }
     fogli     le pagine trovate (PLAN-8, punto 3): { a-e: { d, come: sentiero|zaino|vetta, k, letto } }
     scene     le scene viste o saltate (PLAN-8, punto 4): { chiave: { n, d, v, s: 'vista'|'saltata', c: chiusa, m: mondo, se non è la montagna } }, laurea: giorno in cui si è vista
     guardiani { esame: { f famiglia, nome, mod } }: la scelta fatta per un Guardiano (PLAN-12, punto 1)
     missioni { sett, M, scelta, fatta, mod }: le missioni di questa settimana, niente storico (PLAN-12, punto 6)
     nebbia { argomento: data }: dove la nebbia si è aperta, per sempre (PLAN-12, punto 4)
     campo { pos: { pezzo: [x, y] }, mod }: l'arredo del campo (PLAN-12, punto 7)
     on, suoni, invito, inizio, ultimo
   fatti(…) arriva dai dati veri (web/gioco/fatti.js nel browser); qui si decide che cosa è guadagnato. */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.GIOCO_STATO = f(); })(typeof self !== 'undefined' ? self : this, function () {
  const D = /^\d{4}-\d{2}-\d{2}$/;
  const ogg = x => (x && typeof x === 'object' && !Array.isArray(x)) ? x : {};
  const str = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
  const int = (v, max) => Math.max(0, Math.min(max || 1e6, Math.floor(+v || 0)));
  const ms = d => Date.parse(d + 'T12:00:00Z');
  const giorni = (a, b) => Math.round((ms(b) - ms(a)) / 864e5);
  const PERS = ['neurone', 'gufo', 'volpe', 'robot', 'gatto', 'cane', 'panda', 'rana', 'polpo', 'pinguino'];
  // i 16 oggetti del prompt B, nell'ordine del documento
  const OGGETTI = ['sasso', 'scarponi', 'sciarpa', 'zaino', 'borraccia', 'lanterna', 'occhiali', 'taccuino', 'bussola', 'flauto', 'barca', 'corda', 'mantello', 'uovo', 'chiave', 'tocco', 'guanti', 'sabbia'];
  const PARTENZE = ['prato', 'meta', 'poco', 'ritorno', 'altra', 'magistrale'];
  const SOGLIE = { zaino: 30, borraccia: 10, lanterna: [10, 50, 100], taccuino: 100, flauto: 10, barca: 10, corda: 14, chiave: 365 };

  function vuoto() { return { v: 1, guardiani: {}, nebbia: {}, campo: { pos: {}, mod: 0 }, missioni: { sett: '', M: [], scelta: '', fatta: '', mod: 0 }, pers: { tipo: 'neurone', nome: '', colore: '', mod: 0 }, oggetti: {}, attesa: {}, amici: {}, luce: {}, conti: { pause: 0, voce: 0, misti: 0, da: '' }, on: null, suoni: false, invito: '', inizio: '', ultimo: '' }; }
  function pulisci(s) {
    s = ogg(s); const o = vuoto();
    const p = ogg(s.pers);
    o.pers = { tipo: PERS.includes(p.tipo) ? p.tipo : 'neurone', nome: str(p.nome, 40), colore: /^#[0-9a-f]{6}$/i.test(p.colore || '') ? p.colore : '', mod: +p.mod || 0 };
    for (const [k, x] of Object.entries(ogg(s.oggetti))) if (OGGETTI.includes(k) && D.test(ogg(x).d || '')) o.oggetti[k] = { d: x.d, liv: int(x.liv, 1000) };
    for (const [k, d] of Object.entries(ogg(s.attesa))) if (OGGETTI.includes(k) && !o.oggetti[k] && D.test(d || '')) o.attesa[k] = d;
    for (const [k, x] of Object.entries(ogg(s.amici))) if (/^[\w:.-]{1,120}$/.test(k) && D.test(ogg(x).d || '')) o.amici[k] = { nome: str(x.nome, 40), d: x.d };
    for (const [k, v] of Object.entries(ogg(s.luce))) if (/^[\w:.-]{1,80}$/.test(k)) o.luce[k] = int(v, 4);
    const c = ogg(s.conti); o.conti = { pause: int(c.pause), voce: int(c.voce), misti: int(c.misti), da: D.test(c.da || '') ? c.da : '' };
    o.on = s.on === true ? true : s.on === false ? false : null;
    o.suoni = s.suoni === true;
    o.semplice = s.semplice === true;   // fino alla 1.0.14: adesso è la vista «Semplice» (web/gioco/avvio.js, unisci)
    o.partenza = PARTENZE.includes(s.partenza) ? s.partenza : '';
    o.scena = !!(o.partenza && s.scena);   // la scena di partenza è stata chiusa (se no, al ritorno riparte)
    for (const k of ['invito', 'inizio', 'ultimo']) o[k] = D.test(s[k] || '') ? s[k] : '';
    const sc = ogg(s.scene); o.scene = {};
    for (const [k, x] of Object.entries(sc)) {
      const y = ogg(x), n = int(y.n, 99);
      if (/^\d{1,2}(:[\w:.-]{1,100})?$/.test(k) && n >= 1 && n <= 24 && D.test(y.d || '')) o.scene[k] = { n, d: y.d, v: int(y.v, 9), s: y.s === 'saltata' ? 'saltata' : 'vista', c: !!y.c };
      // gli altri mondi (web/gioco/mondi.js): il nome del mondo e della scena, in parole
      else if (/^[a-z]{2,20}$/.test(y.m || '') && /^[a-z]{2,20}$/.test(y.n || '') && D.test(y.d || '') && new RegExp('^' + y.m + ':' + y.n + '(:[\\w:.-]{1,100})?$').test(k)) o.scene[k] = { n: y.n, d: y.d, v: int(y.v, 9), s: y.s === 'saltata' ? 'saltata' : 'vista', c: !!y.c, m: y.m };
    }
    if (Object.keys(o.scene).length > 3000) o.scene = Object.fromEntries(Object.entries(o.scene).sort((a, b) => a[1].d.localeCompare(b[1].d)).slice(-3000));
    o.laurea = D.test(s.laurea || '') ? s.laurea : '';
    const v = ogg(s.vetta), ids = Array.isArray(v.ids) ? v.ids.filter(x => typeof x === 'string' && /^[\w-]{4,40}$/.test(x)).slice(0, 500) : null;
    o.vetta = D.test(v.d || '') && ids ? { d: v.d, i: int(v.i, 500), ids, gia: (Array.isArray(v.gia) ? v.gia : []).filter(x => typeof x === 'string').slice(0, 500), visto: !!v.visto, fatto: !!v.fatto } : null;
    o.fogli = {};
    for (const [k, x] of Object.entries(ogg(s.fogli))) { const y = ogg(x); if (/^[a-e]$/.test(k) && D.test(y.d || '')) o.fogli[k] = { d: y.d, come: ['sentiero', 'zaino', 'vetta'].includes(y.come) ? y.come : 'zaino', k: str(y.k, 60), letto: !!y.letto }; }
    { const c = ogg(s.campo), pos = {}; for (const [k, v] of Object.entries(ogg(c.pos)).slice(0, 200)) if (/^[oabc]:[\w:.-]{1,120}$/.test(k) && Array.isArray(v) && v.length === 2) pos[k] = [Math.max(14, Math.min(346, Math.round(+v[0] || 0))), Math.max(36, Math.min(200, Math.round(+v[1] || 0)))]; o.campo = { pos, mod: +c.mod > 0 ? +c.mod : 0 }; }
    { // missioni della settimana (PLAN-12, punto 6; stesse regole di web/gioco/missioni.js)
      const m = ogg(s.missioni), T3 = ['breve', 'coraggiosa', 'gentile'];
      const M = (Array.isArray(m.M) ? m.M : []).slice(0, 3).filter(x => x && T3.includes(x.tipo)).map(x => { const y = { id: x.tipo, tipo: x.tipo, t: str(x.t, 200) }; if (D.test(x.d || '')) y.d = x.d; if (typeof x.ex === 'string') y.ex = x.ex.slice(0, 120); return y; });
      const scelta = M.some(x => x.id === m.scelta) || m.scelta === 'nessuna' ? m.scelta : '';
      o.missioni = D.test(m.sett || '') ? { sett: m.sett, M, scelta, fatta: scelta && scelta !== 'nessuna' && D.test(m.fatta || '') ? m.fatta : '', mod: +m.mod > 0 ? +m.mod : 0 } : { sett: '', M: [], scelta: '', fatta: '', mod: 0 };
    }
    o.nebbia = {};
    for (const [k, v] of Object.entries(ogg(s.nebbia)).slice(0, 20000)) if (/^[\w:.-]{1,80}$/.test(k)) o.nebbia[k] = D.test(v || '') ? v : '';
    o.guardiani = {};
    for (const [k, x] of Object.entries(ogg(s.guardiani))) { const y = ogg(x); if (!/^[\w:. -]{1,120}$/.test(k)) continue; const z = {}; if (/^[a-z]{2,20}$/.test(y.f || '')) z.f = y.f; const n = str(y.nome, 40); if (n) z.nome = n; z.mod = +y.mod > 0 ? +y.mod : 0; if (z.f || z.nome) o.guardiani[k] = z; }
    return o;
  }

  /* fatti: {
       superati: [{k, d, cfu}], tentativi: [{id, d, esito}], laurea: bool,
       sessioni: [date di sessioni finite], ore: ore di studio nelle sessioni,
       erroriChiusi: n, argomenti: [{uid, ex, liv: 'inizio'|'pochi'|'fragile'|'costruzione'|'solido'}],
       esami: [k degli esami da preparare], carteMie: n, simulazioni: [date], attivita: [date in cui si è studiato],
       ripassiVecchi: [date in cui si è ripassato un esame superato da almeno un anno] }
     conti del gioco: pause, voce, misti */
  const LIV = { inizio: 0, pochi: 0, fragile: 1, costruzione: 2, solido: 3 };
  function traguardi(F, conti) {
    F = ogg(F); const c = ogg(conti), T = {};
    const sup = (Array.isArray(F.superati) ? F.superati : []).filter(x => x && x.k).slice().sort((a, b) => String(a.d || '9').localeCompare(String(b.d || '9')));
    const dd = x => D.test(x || '') ? x : '';
    T.sasso = { d: '' };
    const ses = (F.sessioni || []).filter(x => D.test(x)).sort();
    if (ses.length) T.scarponi = { d: ses[0], liv: int(F.ore) };
    if (sup.length) T.sciarpa = { d: dd(sup[0].d), liv: sup.length };
    let cum = 0; for (const x of sup) { cum += +x.cfu || 0; if (cum >= SOGLIE.zaino) { T.zaino = { d: dd(x.d) }; break; } }
    if (int(c.pause) >= SOGLIE.borraccia) T.borraccia = { d: '' };
    // dal deserto (web/gioco/mondi/deserto.js, fatti): la borraccia si riempie alla prima oasi; la sabbia, alla prima porta
    if (F.acqua) T.borraccia = { d: '', liv: 1 };
    if (dd(F.soglia)) T.sabbia = { d: F.soglia };
    const ch = int(F.erroriChiusi);
    if (ch >= SOGLIE.lanterna[0]) T.lanterna = { d: '', liv: SOGLIE.lanterna.filter(n => ch >= n).length };
    const A = Array.isArray(F.argomenti) ? F.argomenti : [];
    if (A.some(a => a && a.liv === 'solido')) T.occhiali = { d: '' };
    if (int(F.carteMie) >= SOGLIE.taccuino) T.taccuino = { d: '' };
    const sim = (F.simulazioni || []).filter(x => D.test(x)).sort();
    if (sim.length) T.bussola = { d: sim[0] };
    if (int(c.voce) >= SOGLIE.flauto) T.flauto = { d: '', liv: Math.floor(int(c.voce) / 10) };
    if (int(c.misti) >= SOGLIE.barca) T.barca = { d: '' };
    // corda: si torna dopo almeno 14 giorni senza studiare; la data è quella del ritorno
    const at = [...new Set((F.attivita || []).filter(x => D.test(x)))].sort();
    for (let i = 1; i < at.length; i++) if (giorni(at[i - 1], at[i]) >= SOGLIE.corda) { T.corda = { d: at[i] }; break; }
    // si torna oggi dopo una lunga pausa: la corda c'è subito
    if (!T.corda && at.length && D.test(F.oggi || '') && giorni(at[at.length - 1], F.oggi) >= SOGLIE.corda) T.corda = { d: F.oggi };
    // mantello: un esame superato dopo un tentativo non andato; una toppa per ogni tentativo prima
    const tent = (F.tentativi || []).filter(t => t && t.esito === 'non_superato');
    const toppe = sup.map(x => ({ x, n: tent.filter(t => t.id === x.k && (!x.d || !t.d || t.d < x.d)).length })).filter(y => y.n);
    if (toppe.length) T.mantello = { d: dd(toppe[0].x.d), liv: toppe.reduce((s, y) => s + y.n, 0) };
    // uovo: c'è dal primo esame da preparare; si schiude (liv 1) con un esame che ha tutti gli argomenti Solidi
    if ((F.esami || []).length || sup.length) {
      const per = {}; for (const a of A) if (a && a.ex) (per[a.ex] = per[a.ex] || []).push(a.liv);
      // liv: quanti esami hanno tutti gli argomenti Solidi (0 = ancora uovo; poi il draghetto cresce, e non torna indietro)
      const solidi = Object.values(per).filter(L => L.length && L.every(l => l === 'solido')).length;
      T.uovo = { d: '', liv: solidi };
    }
    const vecchi = (F.ripassiVecchi || []).filter(x => D.test(x)).sort();
    if (vecchi.length) T.chiave = { d: vecchi[0] };
    if (F.laurea) T.tocco = { d: sup.length ? dd(sup[sup.length - 1].d) : '' };
    return T;
  }

  /* aggiorna(salvato, fatti, oggi, { inSessione }) → { stato, nuovo, primi }
     - prima apertura: arrivano insieme tutti gli oggetti già guadagnati, senza feste (primi)
     - poi: al massimo un oggetto al giorno, mai durante una sessione; gli altri aspettano (attesa, salvata subito)
     - i livelli degli oggetti (righe della sciarpa, toppe, luce della lanterna) crescono e non calano */
  function aggiorna(salvato, F, oggi, opz) {
    if (!D.test(oggi || '')) throw new Error('data non valida');
    const s = pulisci(salvato), T = traguardi(F, s.conti), out = { stato: s, nuovo: null, primi: [] };
    if (!s.conti.da) s.conti.da = oggi;
    for (const [k, t] of Object.entries(T)) {
      if (s.oggetti[k]) { s.oggetti[k].liv = Math.max(s.oggetti[k].liv || 0, int(t.liv, 1000)); continue; }
      if (!s.attesa[k]) s.attesa[k] = t.d && t.d <= oggi ? t.d : oggi;
    }
    if (F && F.soglia === '') delete s.attesa.sabbia;   // un esito segnato per sbaglio e poi tolto
    if (!s.inizio) {
      s.inizio = oggi;
      for (const [k, d] of Object.entries(s.attesa)) { s.oggetti[k] = { d, liv: int(T[k] && T[k].liv, 1000) }; out.primi.push(k); }
      s.attesa = {};
      return out;
    }
    if (opz && (opz.inSessione || opz.quieto)) return out;   // quieto: il giorno della scena 14 o 16, niente altro
    if (s.ultimo === oggi) return out;
    const prossimo = Object.entries(s.attesa).sort((a, b) => a[1].localeCompare(b[1]) || OGGETTI.indexOf(a[0]) - OGGETTI.indexOf(b[0]))[0];
    if (prossimo) {
      const k = prossimo[0];
      s.oggetti[k] = { d: oggi, liv: int(T[k] && T[k].liv, 1000) }; delete s.attesa[k]; s.ultimo = oggi; out.nuovo = k;
    }
    return out;
  }
  /* da dove si comincia (docs/GIOCO.md, 3): deciso dai dati veri, una volta. risposta: la domanda saltabile
     «Vieni da un'altra montagna?» ('altra' | 'magistrale' | ''), fatta solo a chi ha già esami superati.
     F: superati, attivita, cfuTotali, oggi */
  const RITORNO = 180;   // giorni senza studiare: «riprende dopo tanto»
  function partenza(F, risposta) {
    F = ogg(F);
    const sup = (F.superati || []).filter(x => x && x.k), at = (F.attivita || []).filter(x => D.test(x) && (!F.oggi || x < F.oggi)).sort();
    const cfu = sup.reduce((n, x) => n + (+x.cfu || 0), 0), tot = +F.cfuTotali || 0;
    if (at.length && D.test(F.oggi || '') && giorni(at[at.length - 1], F.oggi) >= RITORNO) return 'ritorno';
    if (!sup.length) return 'prato';
    if (tot > 0 && cfu >= tot * 0.85) return 'poco';
    if (risposta === 'altra' || risposta === 'magistrale') return risposta;
    return 'meta';
  }
  // un conteggio che parte ora (pausa rispettata, risposta a voce, ripasso misto finito)
  function conta(salvato, quale, n) {
    const s = pulisci(salvato);
    if (['pause', 'voce', 'misti'].includes(quale)) s.conti[quale] += Math.max(1, int(n || 1, 100));
    return s;
  }
  // luce più alta raggiunta da un argomento (0-4): sale e non scende
  function luci(salvato, argomenti) {
    const s = pulisci(salvato);
    for (const a of Array.isArray(argomenti) ? argomenti : []) if (a && a.uid && LIV[a.liv] != null) s.luce[a.uid] = Math.max(s.luce[a.uid] || 0, LIV[a.liv] + 1);
    return s;
  }
  function addomestica(salvato, chiave, nome, oggi) {
    const s = pulisci(salvato);
    if (!s.amici[chiave]) s.amici[chiave] = { nome: str(nome, 40), d: oggi };
    else if (nome != null) s.amici[chiave].nome = str(nome, 40);
    return pulisci(s);
  }
  /* telefono e copia: oggetti, amici e attesa uniti (vince la data più vecchia, nessun doppione, livello più alto),
     luce più alta, conti più alti (non si sommano: lo stesso gesto non conta due volte), personaggio più recente;
     on, suoni e invito restano quelli di questo dispositivo. */
  function unisci(a, b) {
    const A = pulisci(a), B = pulisci(b);
    for (const [k, x] of Object.entries(B.oggetti)) { const y = A.oggetti[k]; A.oggetti[k] = !y ? x : { d: x.d < y.d ? x.d : y.d, liv: Math.max(x.liv, y.liv) }; delete A.attesa[k]; }
    for (const [k, d] of Object.entries(B.attesa)) if (!A.oggetti[k] && (!A.attesa[k] || d < A.attesa[k])) A.attesa[k] = d;
    for (const [k, x] of Object.entries(B.amici)) { const y = A.amici[k]; if (!y || x.d < y.d) A.amici[k] = { nome: (y && y.nome) || x.nome, d: x.d }; }
    for (const [k, v] of Object.entries(B.luce)) A.luce[k] = Math.max(A.luce[k] || 0, v);
    for (const k of ['pause', 'voce', 'misti']) A.conti[k] = Math.max(A.conti[k], B.conti[k]);
    if (B.conti.da && (!A.conti.da || B.conti.da < A.conti.da)) A.conti.da = B.conti.da;
    if (B.pers.mod > A.pers.mod) A.pers = B.pers;
    for (const k of ['inizio']) if (B[k] && (!A[k] || B[k] < A[k])) A[k] = B[k];
    if (!A.partenza && B.partenza) A.partenza = B.partenza;
    A.scena = !!(A.partenza && (A.scena || B.scena));
    if (B.ultimo > A.ultimo) A.ultimo = B.ultimo;
    for (const [k, x] of Object.entries(B.scene)) { const y = A.scene[k]; A.scene[k] = !y ? x : Object.assign({}, x.d < y.d ? x : y, { c: x.c || y.c }); }
    if (B.laurea && (!A.laurea || B.laurea < A.laurea)) A.laurea = B.laurea;
    if (B.vetta && (!A.vetta || B.vetta.i > A.vetta.i || (B.vetta.fatto && !A.vetta.fatto))) A.vetta = B.vetta;
    if (B.campo.mod > A.campo.mod) A.campo = B.campo;
    { const a = A.missioni, b = B.missioni; if (a.sett !== b.sett) A.missioni = a.sett > b.sett ? a : b; else { const N = b.mod > a.mod ? b : a, V = N === a ? b : a; if (!N.fatta && V.fatta && V.scelta === N.scelta) N.fatta = V.fatta; A.missioni = N; } }
    for (const [k, v] of Object.entries(B.nebbia)) if (!(k in A.nebbia) || (v && (!A.nebbia[k] || v < A.nebbia[k]))) A.nebbia[k] = v;
    for (const [k, x] of Object.entries(B.guardiani)) if (!A.guardiani[k] || x.mod > A.guardiani[k].mod) A.guardiani[k] = x;
    for (const [k, x] of Object.entries(B.fogli)) { const y = A.fogli[k]; A.fogli[k] = !y ? x : Object.assign({}, x.d < y.d ? x : y, { letto: x.letto || y.letto }); }
    return A;
  }
  return { PERS, OGGETTI, SOGLIE, LIV, PARTENZE, RITORNO, partenza, vuoto, pulisci, traguardi, aggiorna, conta, luci, addomestica, unisci, giorni };
});
