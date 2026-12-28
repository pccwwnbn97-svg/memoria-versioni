/* Concorsi ed esami di Stato (PLAN-10, punto 1). Modulo puro: si prova con require (test/concorsi.test.js).
   Un concorso è un «lavoro» di web/lavori.js con codice fisso cn-…; le sue parti stanno in dati:
     { tipo: pubblico|scuola|stato|ammissione, bando, prove, documenti, esiti, … } (ogni parte ha il suo modulo).
   Le parole cambiano con il tipo: un esame di Stato non ha una graduatoria, un test di ammissione non ha «vincitori». */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.CONCORSO = f(); })(typeof self !== 'undefined' ? self : this, function () {
  const TIPI = {
    pubblico: { nome: 'Concorso pubblico', graduatoria: true, prove: ['preselettiva', 'scritta', 'orale'],
      stati: ['attesa', 'ammesso_succ', 'idoneo', 'vincitore', 'non_idoneo', 'scorrimento', 'rinuncia'] },
    scuola: { nome: 'Concorso scuola', graduatoria: true, prove: ['scritta', 'orale'],
      stati: ['attesa', 'ammesso_succ', 'idoneo', 'vincitore', 'non_idoneo', 'scorrimento', 'rinuncia'] },
    stato: { nome: 'Esame di Stato o abilitazione', graduatoria: false, prove: ['scritta', 'pratica', 'orale'],
      stati: ['attesa', 'ammesso_succ', 'abilitato', 'ripetere', 'rinuncia'] },
    ammissione: { nome: 'Test di ammissione', graduatoria: true, prove: ['test'],
      stati: ['attesa', 'ammesso', 'scorrimento', 'ripetere', 'rinuncia'] }
  };
  const PRIMO = 'pubblico';
  // stati dopo la prova: mai «bocciato», «fallito», «in ritardo»
  const STATI = { attesa: 'In attesa', ammesso_succ: 'Ammesso alla prova successiva', idoneo: 'Idoneo', vincitore: 'Vincitore', non_idoneo: 'Non idoneo',
    abilitato: 'Abilitato', ripetere: 'Da ripetere', ammesso: 'Ammesso', scorrimento: 'In attesa di scorrimento', rinuncia: 'Rinuncia' };
  const PROVE = { preselettiva: 'Prova preselettiva', scritta: 'Prova scritta', pratica: 'Prova pratica', orale: 'Prova orale', test: 'Test' };
  const tipoValido = t => Object.prototype.hasOwnProperty.call(TIPI, t) ? t : PRIMO;
  const di = t => TIPI[tipoValido(t)];
  // testi che dipendono dal tipo (chiave → testo); quelli che non hanno senso per il tipo tornano vuoti
  function parola(tipo, k) {
    const T = di(tipo), g = T.graduatoria;
    const P = {
      graduatoria: g ? (tipoValido(tipo) === 'ammissione' ? 'Graduatoria di ammissione' : 'Graduatoria') : '',
      posizione: g ? 'Posizione in graduatoria' : '',
      esito: tipoValido(tipo) === 'stato' ? 'Esito dell\'esame' : 'Esito',
      prova: tipoValido(tipo) === 'ammissione' ? 'Test' : 'Prova',
      posti: tipoValido(tipo) === 'stato' ? '' : 'Posti',
      domanda: tipoValido(tipo) === 'ammissione' ? 'Iscrizione al test' : tipoValido(tipo) === 'stato' ? 'Domanda di ammissione all\'esame' : 'Domanda di partecipazione'
    };
    return k in P ? P[k] : k;
  }
  const ogg = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {};
  // i dati di un concorso: il tipo sempre valido; le altre parti le pulisce il loro modulo (qui restano come sono)
  function pulisciDati(d) {
    const o = JSON.parse(JSON.stringify(ogg(d)));
    o.tipo = tipoValido(o.tipo);
    return o;
  }
  // date del concorso già nel Piano (solo quelle confermate arrivano lì: fonte «bando»), dalla più vicina
  function date(eventi, oggi, lav) {
    return (Array.isArray(eventi) ? eventi : []).filter(e => e && e.tipo === 'scadenza' && e.fonte === 'bando' && /^cn-/.test(e.lav || '') && (!lav || e.lav === lav) && !e.fatto && e.d >= oggi)
      .sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : String(a.ora || '') < String(b.ora || '') ? -1 : 1);
  }
  // Home: la prossima prova e la prossima scadenza della domanda
  function prossime(eventi, oggi) {
    const D = date(eventi, oggi);
    return { prova: D.find(e => e.cat === 'prova') || null, domanda: D.find(e => e.cat === 'domanda') || null };
  }
  // le parole dei concorsi: in ogni lingua la parola resta italiana (è quella che si trova nei bandi), la spiegazione si traduce
  const GLOSSARIO = [
    ['bando', 'L\'avviso ufficiale del concorso: requisiti, prove, scadenze e regole. Vale il bando con le sue rettifiche.'],
    ['rettifica', 'Una correzione ufficiale del bando, pubblicata dopo: cambia quello che il bando diceva.'],
    ['preselettiva', 'Una prova iniziale, spesso a quiz, che serve solo a scegliere chi passa alle prove successive.'],
    ['traccia', 'Il testo della domanda o del tema da svolgere in una prova scritta o pratica.'],
    ['titoli', 'Studi, servizio, lingue e corsi che valgono punti, secondo la tabella del bando.'],
    ['graduatoria', 'La classifica ufficiale dei candidati, con i punteggi.'],
    ['vincitore', 'Chi in graduatoria rientra nel numero dei posti.'],
    ['idoneo', 'Chi ha superato le prove ma non rientra nei posti: resta in graduatoria.'],
    ['scorrimento', 'Quando l\'ente chiama, in ordine, altri idonei della graduatoria oltre ai vincitori.'],
    ['accesso agli atti', 'La richiesta di vedere i documenti del concorso, per esempio i propri elaborati e i verbali.'],
    ['ricorso', 'Una contestazione formale di un atto del concorso: i termini cambiano da caso a caso.'],
    ['esame di Stato', 'L\'esame che abilita a una professione: non ha posti né graduatoria.'],
    ['Gazzetta Ufficiale', 'Il giornale ufficiale dello Stato, dove si pubblicano le leggi e molti bandi.'],
    ['estremi', 'Gli elementi che identificano una norma: tipo di atto, data, numero, articolo.']
  ];
  return { TIPI, PRIMO, STATI, PROVE, GLOSSARIO, tipoValido, di, parola, pulisciDati, date, prossime };
});
