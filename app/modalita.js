/* Modalità di Memoria come dato (PLAN-6, punto 2): un file solo, letto dal browser (window.MODALITA) e dal server
   (require('../web/modalita')). Per aggiungere una modalità basta una voce qui e la sua pagina.
   Ogni voce:
     nome, descr     come si chiama e una riga per la scelta
     terza           la terza voce del menu: a che cosa stai lavorando (k, t, href, pagine che le appartengono)
     inizio          il menu breve di chi comincia da zero: voci principali, oppure pagine sole (codici di web/albero.js); Cerca c'è sempre
     home            che cosa mette in alto la Home
     spente          pagine che in questa modalità non ci sono
     passi           passi della prima configurazione (web/onboarding.js)
     funzioni        funzioni accese di partenza (alcune si accendono dalle Impostazioni)
     parole          testi che cambiano con la modalità (chiave italiana → testo della modalità)
   «nascosta: true» = non compare fra le scelte dell'app (serve per le prove). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MODALITA = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const TUTTE = ['cfu', 'voti', 'media', 'appelli', 'tentativi', 'padronanza', 'simulazioni', 'piano'];
  const M = {
    studente: {
      nome: 'Studente', descr: 'Esami, appelli e planner giornaliero: la struttura completa per arrivare alla laurea.',
      terza: { k: 'esami', t: 'Esami', href: '#dafare', v: ['dafare', 'fatti', 'esame', 'tirocinio'] },
      inizio: ['home', 'piano', 'esami', 'studia/flash', 'studia/sessione'],
      home: 'sessioni',
      spente: ['dottorato', 'scopri', 'lavori'],
      accendibili: [],
      passi: [['tu', 'Tu e il tuo corso'], ['piano', 'Piano di studi'], ['pronto', 'Pronto']],
      funzioni: { cfu: true, voti: true, media: true, appelli: true, tentativi: true, padronanza: true, simulazioni: true, piano: true },
      parole: {}
    },
    phd: {
      nome: 'PhD', breve: 'Dottorato', descr: 'Il percorso di dottorato: tappe di ogni anno, congressi, pubblicazioni, formazione, diario e relazione annuale.',
      terza: { k: 'progetti', t: 'Progetti', href: '#progetti', tipo: 'progetto', v: ['lavori', 'esame'] },
      inizio: ['home', 'piano', 'progetti', 'studia/schemi', 'esplora/articoli'],
      home: 'scadenze',
      spente: ['dafare', 'fatti', 'scopri', 'dottorato'],
      accendibili: [],
      passi: [['tu', 'Tu'], ['pronto', 'Pronto']],
      funzioni: { cfu: false, voti: false, media: false, appelli: false, tentativi: false, padronanza: true, simulazioni: true, piano: true },
      parole: { 'Esame': 'Progetto', 'Esami': 'Progetti', 'Prossimo esame': 'Prossima scadenza', 'Tutti gli esami': 'Tutti i progetti', 'Orale simulato': 'Prova a voce', 'Sessioni e materie insieme': 'Sessioni e progetti insieme' }
    },
    curioso: {
      nome: 'Altro: per i curiosi', breve: 'Curioso', descr: 'Niente esami: una domanda al giorno, percorsi su qualsiasi argomento e tavole da esplorare.',
      terza: { k: 'percorsi', t: 'Percorsi', href: '#miei-percorsi', tipo: 'percorso', v: ['lavori', 'esame'] },
      inizio: ['home', 'percorsi', 'studia/flash', 'studia/parole', 'studia/reel'],
      home: 'domanda',
      spente: ['dafare', 'fatti', 'corso', 'dottorato', 'scopri'],
      accendibili: ['piano', 'padronanza', 'simulazioni'],
      passi: [['tu', 'Tu'], ['pronto', 'Pronto']],
      funzioni: { cfu: false, voti: false, media: false, appelli: false, tentativi: false, padronanza: false, simulazioni: false, piano: false },
      parole: { 'Esame': 'Percorso', 'Esami': 'Percorsi', 'Prossimo esame': 'Prossima tappa', 'Tutti gli esami': 'Tutti i percorsi', 'Orale simulato': 'Prova a voce', 'Sessioni e materie insieme': 'Sessioni e percorsi insieme' }
    },
    // PLAN-10: concorsi pubblici, concorsi scuola, esami di Stato e abilitazioni, test di ammissione
    concorsi: {
      nome: 'Concorsi ed esami di Stato', breve: 'Concorsi', descr: 'Concorsi pubblici, concorsi scuola, esami di Stato e abilitazioni, test di ammissione: bando, quiz, simulazioni con le regole vere ed esiti.',
      terza: { k: 'concorsi', t: 'Concorsi', href: '#concorsi', tipo: 'concorso', v: ['lavori', 'esame'] },
      inizio: ['home', 'piano', 'concorsi', 'studia/flash', 'studia/sessione'],
      home: 'concorsi',
      spente: ['dafare', 'fatti', 'scopri', 'dottorato'],
      accendibili: [],
      passi: [['tu', 'Tu'], ['pronto', 'Pronto']],
      funzioni: { cfu: false, voti: false, media: false, appelli: false, tentativi: false, padronanza: true, simulazioni: true, piano: true },
      parole: { 'Esame': 'Concorso', 'Esami': 'Concorsi', 'Prossimo esame': 'Prossima prova', 'Tutti gli esami': 'Tutti i concorsi', 'Sessioni e materie insieme': 'Sessioni e concorsi insieme' }
    }
  };
  const PRIMA = 'studente';
  const valida = k => Object.prototype.hasOwnProperty.call(M, k) ? k : PRIMA;
  const di = k => M[valida(k)];
  // le modalità che si possono scegliere nell'app (le nascoste servono solo alle prove)
  const elenco = () => Object.keys(M).filter(k => !M[k].nascosta).map(k => Object.assign({ k }, M[k]));
  // funzione accesa? la scelta fatta nelle Impostazioni (acc: { nome: true/false }) vince su quella di partenza
  const accesa = (k, f, acc) => acc && typeof acc[f] === 'boolean' ? acc[f] : !!di(k).funzioni[f];
  // testo adatto alla modalità (se la modalità non lo cambia resta quello di partenza)
  const parola = (k, t) => (di(k).parole || {})[t] || t;
  // solo per le prove: una modalità in più, che l'app non mostra
  function aggiungi(k, def) {
    if (!/^[a-z][a-z0-9-]{1,20}$/.test(k) || M[k]) throw new Error('modalità non valida: ' + k);
    M[k] = Object.assign({ nascosta: true, spente: [], accendibili: [], passi: [['tu', 'Tu'], ['pronto', 'Pronto']], funzioni: {}, parole: {}, home: 'sessioni' }, def);
    return M[k];
  }
  return { M, PRIMA, TUTTE, valida, di, elenco, accesa, parola, aggiungi, chiavi: () => Object.keys(M) };
});
