/* Dati di un progetto di ricerca (PLAN-6, punto 7): stanno in dati del lavoro (web/lavori.js), quindi nella copia
   dei dati e in «Porta sul telefono». Modulo puro: si prova con require.
   - domande: { k: { domanda, attesa, fatto, trovato, cambia, esito, d } }; esito 'negativo' = risultato negativo (resta e si cerca)
   - letture (articoli da leggere): { k: { titolo, autori, link, stato: da_leggere|letto, nota, d } }
   - datiRicerca: { k: { nome, dove, versione, note, d } } — solo dove stanno i file: i file restano al loro posto
   - dubbi: { k: { testo, risposta, risolto, d } }
   - persone: { k: { nome, ruolo, contatto } }
   - incontri (col supervisore o il relatore, web/incontri.js): { k: { d, chi, chiedere, deciso, fare: [{ t, entro }] } }
   - pubblicazioni[k].revisori: { k: { testo, risposta, stato: da_rispondere|risposto|non_accolto, giro } }
   - domandeDifesa: { k: { q, a } } — le domande che ti aspetti alla discussione, per provarle in Studia senza IA
   Stato del progetto (idea, attivo, in pausa, concluso) e luogo (laboratorio, archivio, biblioteca, campo) stanno nel lavoro. */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(require('./tesi')); else root.PROGETTO = f(root.TESI); })(typeof self !== 'undefined' ? self : this, function (TS) {
  const ogg = x => (x && typeof x === 'object' && !Array.isArray(x)) ? x : {};
  const str = (s, n) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
  const txt = (s, n) => String(s == null ? '' : s).replace(/\r/g, '').trim().slice(0, n);
  const D = /^\d{4}-\d{2}-\d{2}$/;
  const kOk = k => /^[a-z0-9_-]{1,40}$/i.test(String(k || ''));
  const STATI = { idea: 'Idea', attivo: 'Attivo', pausa: 'In pausa', concluso: 'Concluso' };
  const LUOGHI = { laboratorio: 'Laboratorio', archivio: 'Archivio', biblioteca: 'Biblioteca', campo: 'Sul campo', altro: 'Altro' };
  const ESITI = { in_corso: 'In corso', confermata: 'Confermata', negativo: 'Risultato negativo', cambiata: 'Domanda cambiata' };
  const LETTURA = { da_leggere: 'Da leggere', letto: 'Letto' };
  const REVISORE = { da_rispondere: 'Da rispondere', risposto: 'Risposto', non_accolto: 'Non accolto, con motivo' };
  const mappa = (M, n, f) => { const o = {}; for (const [k, v] of Object.entries(ogg(M)).slice(-n)) { if (!kOk(k) || !v || typeof v !== 'object') continue; const x = f(v); if (x) o[k] = x; } return o; };
  const data = v => D.test(v || '') ? v : '';
  // i dati completi di una fonte importata o corretta (web/biblio.js); quelle di prima restano come sono
  const fonte = v => { const f = v.fonte && TS ? Object.values(TS.pulisciFonti({ x: v.fonte }))[0] : null; return f ? { fonte: f } : {}; };
  function pulisci(d) {
    const o = Object.assign({}, ogg(d));
    o.domande = mappa(o.domande, 1000, v => str(v.domanda, 500) ? { domanda: str(v.domanda, 500), attesa: txt(v.attesa, 2000), fatto: txt(v.fatto, 4000), trovato: txt(v.trovato, 4000), cambia: txt(v.cambia, 2000), esito: ESITI[v.esito] ? v.esito : 'in_corso', d: data(v.d) } : null);
    o.letture = mappa(o.letture, 2000, v => str(v.titolo, 400) ? { titolo: str(v.titolo, 400), autori: str(v.autori, 300), link: /^(https?:\/\/|doi:|10\.)/i.test(str(v.link, 600)) ? str(v.link, 600) : '', stato: LETTURA[v.stato] ? v.stato : 'da_leggere', nota: txt(v.nota, 4000), d: data(v.d), ...fonte(v) } : null);
    o.datiRicerca = mappa(o.datiRicerca, 500, v => str(v.nome, 200) ? { nome: str(v.nome, 200), dove: str(v.dove, 1000), versione: str(v.versione, 60), note: txt(v.note, 2000), d: data(v.d) } : null);
    o.dubbi = mappa(o.dubbi, 1000, v => str(v.testo, 1000) ? { testo: str(v.testo, 1000), risposta: txt(v.risposta, 2000), risolto: !!v.risolto, d: data(v.d) } : null);
    o.persone = mappa(o.persone, 200, v => str(v.nome, 120) ? { nome: str(v.nome, 120), ruolo: str(v.ruolo, 120), contatto: str(v.contatto, 200) } : null);
    o.incontri = pulisciIncontri(o.incontri);
    o.domandeDifesa = mappa(o.domandeDifesa, 300, v => str(v.q, 400) ? { q: str(v.q, 400), a: txt(v.a, 3000) } : null);
    if (o.pubblicazioni) o.pubblicazioni = mappa(o.pubblicazioni, 300, p => Object.assign({}, p, { revisori: mappa(p.revisori, 300, r => str(r.testo, 3000) ? { testo: txt(r.testo, 3000), risposta: txt(r.risposta, 3000), stato: REVISORE[r.stato] ? r.stato : 'da_rispondere', giro: Math.max(1, Math.min(20, +r.giro || 1)) } : null) }));
    return o;
  }
  const pulisciIncontri = M => mappa(M, 500, v => D.test(v.d || '') ? { d: v.d, chi: str(v.chi, 120), chiedere: txt(v.chiedere, 3000), deciso: txt(v.deciso, 3000), fare: (Array.isArray(v.fare) ? v.fare : []).filter(x => x && str(x.t, 200)).slice(0, 30).map(x => ({ t: str(x.t, 200), entro: data(x.entro) })) } : null);
  // le cose «da fare entro» di un incontro diventano scadenze del calendario comune (una per voce, codice fisso)
  function scadenzeIncontro(k, inc, lav, ora) {
    return (inc.fare || []).filter(x => x.entro).map((x, i) => ({ uid: 'inc-' + k + '-' + i, titolo: str(x.t, 120), tipo: 'scadenza', d: x.entro, rip: 'no', effetto: 'niente', fatto: false, cat: 'incontro', lav, mod: ora || Date.now() }));
  }
  // nel calendario: tolte le scadenze vecchie dell'incontro (che non erano ancora fatte), messe quelle nuove; le fatte restano fatte
  function aggiornaScadenze(eventi, k, inc, lav, ora) {
    const E = Array.isArray(eventi) ? eventi : [], pre = 'inc-' + k + '-';
    const prima = new Map(E.filter(e => String(e.uid).startsWith(pre)).map(e => [e.uid, e]));
    const nuove = inc ? scadenzeIncontro(k, inc, lav, ora).map(e => { const p = prima.get(e.uid); return p && p.titolo === e.titolo && p.d === e.d ? Object.assign({}, e, { fatto: !!p.fatto }) : e; }) : [];
    return E.filter(e => !String(e.uid).startsWith(pre)).concat(nuove);
  }
  // ricerca nei risultati negativi, nelle domande e nei dubbi (parole tutte presenti, senza accenti)
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  function cerca(d, q) {
    const P = pulisci(d), parole = norm(q).split(/\s+/).filter(x => x.length > 1);
    const ha = t => parole.length && parole.every(p => norm(t).includes(p));
    const out = [];
    for (const [k, v] of Object.entries(P.domande)) { const t = [v.domanda, v.attesa, v.fatto, v.trovato, v.cambia].join(' '); if (!parole.length ? v.esito === 'negativo' : ha(t)) out.push({ tipo: v.esito === 'negativo' ? 'negativo' : 'domanda', k, testo: v.domanda, dettaglio: v.trovato, d: v.d }); }
    for (const [k, v] of Object.entries(P.dubbi)) { const t = v.testo + ' ' + v.risposta; if (!parole.length ? !v.risolto : ha(t)) out.push({ tipo: 'dubbio', k, testo: v.testo, dettaglio: v.risposta, d: v.d }); }
    return out.sort((a, b) => String(b.d).localeCompare(String(a.d)));
  }
  // Home: scadenze dei prossimi 7 giorni dei progetti e l'ultima riga del diario
  function settimana(eventi, lavori, oggi) {
    const fine = new Date(oggi + 'T12:00'); fine.setDate(fine.getDate() + 7);
    const f = fine.toISOString().slice(0, 10), ids = new Set(Object.keys(ogg(lavori)).filter(id => /^(pj|ts)-/.test(id) && !ogg(lavori)[id].del));
    const scad = (Array.isArray(eventi) ? eventi : []).filter(e => e.tipo === 'scadenza' && !e.fatto && e.d >= oggi).sort((a, b) => a.d.localeCompare(b.d));
    let diario = null;
    for (const id of ids) for (const x of Object.values(ogg(ogg(ogg(lavori)[id].dati).diario))) if (x && x.testo && (!diario || String(x.d) > String(diario.d))) diario = { d: x.d, testo: x.testo, lav: id };
    return { settimana: scad.filter(e => e.d <= f), prossima: scad[0] || null, diario };
  }
  return { STATI, LUOGHI, ESITI, LETTURA, REVISORE, pulisci, pulisciIncontri, scadenzeIncontro, aggiornaScadenze, cerca, settimana };
});
