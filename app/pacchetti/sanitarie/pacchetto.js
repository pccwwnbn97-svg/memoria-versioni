/* Pacchetto «Professioni sanitarie» (infermieristica, fisioterapia, ostetricia, tecniche di laboratorio e di radiologia,
   logopedia, dietistica, prevenzione e le altre lauree sanitarie).
   Tutti gli apparati allo stesso livello (anche il sistema nervoso è uno degli apparati, senza le tavole specialistiche
   del pacchetto di neuroscienze). La profondità viene dal proprio campo:
   - l'atlante (corpo.js) ha per ogni apparato cinque livelli scritti a mano e un sesto, «Per la tua professione»,
     che l'IA dell'utente prepara per il corso o la professione del profilo;
   - al posto dei «Meccanismi» del neuroscienziato, la pagina «Procedure e meccanismi» (misura.js) prepara con l'IA
     le procedure della professione e i meccanismi biologici di base che servono per capirle;
   - la pagina «Concetti chiave della professione» (misura.js) prepara le aree e i concetti della professione. */
window.MISURA_PAGINE = [
  {
    view: 'procedure', store: 'lab/procedure', px: 'mp', titolo: 'Procedure e meccanismi', eyebrow: 'Professioni sanitarie', cosa: 'procedure e meccanismi biologici di base',
    sub: 'Le procedure della tua professione e i meccanismi biologici di base che servono per capirle e farle in sicurezza, preparati dalla tua IA: ogni voce diventa una scheda passo per passo.',
    catalogo: 'Organizza in 5-7 aree, ognuna con 5-8 voci: le procedure e le tecniche che questa professione esegue o a cui partecipa (a seconda della professione: valutazione e parametri, somministrazione, medicazioni, prelievi, mobilizzazione, esercizi, esami strumentali, assistenza al parto) e i meccanismi biologici di base che servono per capirle (per esempio omeostasi, liquidi ed elettroliti, coagulazione, guarigione delle ferite, infiammazione e infezione, assorbimento ed effetto dei farmaci). Niente meccanismi molecolari da specialista: il livello di chi lavora con le persone assistite.',
    scheda: 'Se la voce è una procedura: i passi sono le fasi in ordine (indicazioni e preparazione, esecuzione, controlli e documentazione dopo); le parti sono materiali, principi e meccanismi biologici che la spiegano; gli errori sono quelli che mettono a rischio la persona assistita. Niente dosaggi di farmaci; ricorda che valgono i protocolli della struttura. Se la voce è un meccanismo biologico: spiegalo dal corpo alla cellula, con le ricadute pratiche nella professione.',
    h: ['Passo per passo', 'Materiali, principi e meccanismi', 'Un caso concreto']
  },
  { view: 'concetti', titolo: 'Concetti chiave della professione', eyebrow: 'Professioni sanitarie' }
];
window.PACCHETTO = {
  id: 'sanitarie',
  nome: 'Professioni sanitarie',
  viste: { atlante: true, meccanismi: false, articoli: true, molecole: true, bio: false },
  etichette: { atlante: 'Atlante del corpo' },
  /* «Procedure e meccanismi» prende il posto dei Meccanismi */
  pagine: [{ id: 'procedure', titolo: 'Procedure e meccanismi', gruppo: 'impara' }, { id: 'concetti', titolo: 'Concetti chiave della professione', gruppo: 'impara' }],
  /* atlante: un sottomenu con le parti di un manuale di anatomia, poi gli apparati di ogni parte */
  atlante: {
    prima: 'sis-org',
    apparati: true,
    approfondisci: true,
    /* un solo menu a tendina «Strutture» con parti, apparati e sottosezioni, al posto delle file di pulsanti */
    tendina: true,
    gruppi: [
      ['parte1', 'Organizzazione del corpo', ['org']],
      ['parte2', 'Sostegno e movimento', ['teg', 'sch', 'mus']],
      ['parte3', 'Integrazione e controllo', ['ner', 'end']],
      ['parte4', 'Mantenimento', ['cv', 'lin', 'resp', 'dig', 'uri']],
      ['parte5', 'Riproduzione', ['rip']]
    ],
    sezioni: [
      ['org', 'Il corpo in generale', ['sis-org']],
      ['teg', 'Tegumentario', ['sis-teg']],
      ['sch', 'Scheletro e articolazioni', ['sis-sch', 'sis-sch-cr', 'sis-sch-ct', 'sis-sch-as', 'sis-sch-ai']],
      ['mus', 'Muscolare', ['sis-mus', 'sis-mus-tc', 'sis-mus-tr', 'sis-mus-as', 'sis-mus-ai']],
      ['ner', 'Sistema nervoso', ['sis-ner']],
      ['end', 'Endocrino', ['sis-end']],
      ['cv', 'Cardiovascolare e sangue', ['sis-cv', 'sis-cv-cuore', 'sis-cv-vasi', 'sis-cv-sangue']],
      ['lin', 'Linfatico e immunitario', ['sis-lin']],
      ['resp', 'Respiratorio', ['sis-resp']],
      ['dig', 'Digerente', ['sis-dig']],
      ['uri', 'Urinario', ['sis-uri']],
      ['rip', 'Riproduttivo', ['sis-rip']]
    ]
  },
  meccanismi: { costruisci: false, molecole: true },
  catalogo: [], livelli: {}, nomiBrevi: {}
};
