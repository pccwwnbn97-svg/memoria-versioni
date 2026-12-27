/* Pacchetto «Servizio sociale»: rete dei servizi (mappa) e percorso dalla segnalazione al progetto (passi).
   Ogni scheda ha spiegazione, esempio, domanda d'esame, flashcard e fonte; ogni norma rimanda al testo vigente
   su Normattiva con la data del controllo. Gli esempi sono casi inventati a scopo didattico. */
(function () {
const M = window.MOTORI; if (!M || !window.LAB) return;
const VER = '2026-12-24';
const NT = 'https://www.normattiva.it/uri-res/N2Ls?urn:nir:';
const L328 = a => ({ testo: 'Legge 8 novembre 2000, n. 328, art. ' + a, url: NT + 'stato:legge:2000-11-08;328~art' + a, verificata: VER });
const L184 = a => ({ testo: 'Legge 4 maggio 1983, n. 184, art. ' + a, url: NT + 'stato:legge:1983-05-04;184~art' + a, verificata: VER });
const L104 = a => ({ testo: 'Legge 5 febbraio 1992, n. 104, art. ' + a, url: NT + 'stato:legge:1992-02-05;104~art' + a, verificata: VER });
const L84 = a => ({ testo: 'Legge 23 marzo 1993, n. 84, art. ' + a, url: NT + 'stato:legge:1993-03-23;84~art' + a, verificata: VER });
const ISEE = { testo: 'D.P.C.M. 5 dicembre 2013, n. 159, art. 2', url: NT + 'presidente.consiglio.ministri:decreto:2013-12-05;159~art2', verificata: VER };
const CC403 = { testo: 'Codice civile, art. 403', url: NT + 'stato:regio.decreto:1942-03-16;262:2~art403', verificata: VER };

const RETE = {
  livelli: [['programma', 'Chi programma'], ['servizi', 'Servizi e professione'], ['tutela', 'Tutela dei minori e autorità giudiziaria']],
  nodi: [
    { id: 'sistema', liv: 'programma', nome: 'Sistema integrato', breve: 'Interventi e servizi sociali in rete', lega: ['comuni', 'piano-zona'] },
    { id: 'comuni', liv: 'programma', nome: 'Comuni', breve: 'Titolari delle funzioni sociali locali', lega: ['piano-zona', 'segretariato'] },
    { id: 'piano-zona', liv: 'programma', nome: 'Piano di zona', breve: 'Comuni associati d\'intesa con l\'ASL', lega: ['comuni', 'sistema'] },
    { id: 'isee', liv: 'programma', nome: 'ISEE', breve: 'Accesso alle prestazioni agevolate', lega: ['domiciliare'] },
    { id: 'segretariato', liv: 'servizi', nome: 'Segretariato sociale e servizio sociale professionale', breve: 'Informazione e consulenza', lega: ['assistente-sociale', 'pronto-intervento'] },
    { id: 'pronto-intervento', liv: 'servizi', nome: 'Pronto intervento sociale', breve: 'Emergenze personali e familiari', lega: ['art403'] },
    { id: 'domiciliare', liv: 'servizi', nome: 'Domiciliarità e strutture', breve: 'Assistenza a casa, centri, residenze', lega: ['isee', 'progetto-vita'] },
    { id: 'assistente-sociale', liv: 'servizi', nome: 'Assistente sociale', breve: 'Autonomia tecnico-professionale', lega: ['segretariato', 'affido'] },
    { id: 'progetto-vita', liv: 'servizi', nome: 'Progetto di vita', breve: 'Per le persone con disabilità', lega: ['disabilita', 'domiciliare'] },
    { id: 'disabilita', liv: 'servizi', nome: 'Persona con disabilità', breve: 'Definizione e diritto ai sostegni', lega: ['progetto-vita'] },
    { id: 'affido', liv: 'tutela', nome: 'Affidamento familiare', breve: 'Famiglia temporaneamente non idonea', lega: ['chi-dispone', 'assistente-sociale'] },
    { id: 'chi-dispone', liv: 'tutela', nome: 'Chi dispone l\'affido', breve: 'Servizio sociale, giudice tutelare, tribunale per i minorenni', lega: ['affido'] },
    { id: 'art403', liv: 'tutela', nome: 'Intervento urgente (art. 403 c.c.)', breve: 'Minore in grave pericolo', lega: ['pronto-intervento', 'chi-dispone'] }
  ],
  schede: {
    sistema: {
      titolo: 'Sistema integrato di interventi e servizi sociali',
      spiegazione: 'La legge 328/2000 chiede alla Repubblica di assicurare alle persone e alle famiglie un sistema integrato di interventi e servizi sociali, per prevenire, eliminare o ridurre le condizioni di disabilità, bisogno e disagio dovute a reddito inadeguato, difficoltà sociali e non autonomia, in coerenza con gli articoli 2, 3 e 38 della Costituzione. La programmazione spetta a enti locali, Regioni e Stato.',
      esempio: 'Caso inventato: un anziano solo con una pensione bassa non trova risposta in un unico ufficio, ma nella rete: assistenza domiciliare del Comune, contributo economico valutato con l\'ISEE, collegamento con i servizi sanitari.',
      domanda: 'Quali sono le finalità della legge 328/2000 e a quali articoli della Costituzione si collega?',
      flashcard: ['A quali articoli della Costituzione si richiama la legge 328/2000 (art. 1)?', 'Agli articoli 2, 3 e 38.'],
      fonte: L328(1)
    },
    comuni: {
      titolo: 'I Comuni',
      spiegazione: 'I Comuni sono titolari delle funzioni amministrative sugli interventi sociali svolti a livello locale e concorrono alla programmazione regionale. Programmano e realizzano il sistema locale dei servizi sociali a rete ed erogano servizi e prestazioni (art. 6).',
      esempio: 'Caso inventato: una famiglia chiede un aiuto per la retta di un centro diurno; la domanda va al Comune di residenza, che ne è titolare anche se il servizio è gestito da altri.',
      domanda: 'Quali funzioni attribuisce ai Comuni l\'art. 6 della legge 328/2000?',
      flashcard: ['Chi è titolare delle funzioni amministrative sugli interventi sociali svolti a livello locale (L. 328/2000, art. 6)?', 'I Comuni.'],
      fonte: L328(6)
    },
    'piano-zona': {
      titolo: 'Piano di zona',
      spiegazione: 'I Comuni associati di un ambito territoriale, d\'intesa con le aziende sanitarie locali, definiscono il piano di zona: obiettivi strategici e priorità, modalità organizzative, risorse, rilevazione dei dati e coordinamento con gli altri servizi (art. 19).',
      esempio: 'Caso inventato: i Comuni di un ambito decidono insieme di potenziare l\'assistenza domiciliare per gli anziani e lo scrivono nel piano di zona, con le risorse dedicate.',
      domanda: 'Chi definisce il piano di zona e che cosa individua?',
      flashcard: ['Con chi devono intendersi i Comuni associati per definire il piano di zona (L. 328/2000, art. 19)?', 'Con le aziende unità sanitarie locali.'],
      fonte: L328(19)
    },
    isee: {
      titolo: 'ISEE',
      spiegazione: 'L\'ISEE è lo strumento che valuta, con criteri unificati, la situazione economica di chi chiede prestazioni sociali agevolate. Serve per l\'accesso e per stabilire quanto la persona contribuisce al costo; la sua determinazione è livello essenziale delle prestazioni ai sensi dell\'art. 117, secondo comma, lettera m), della Costituzione (D.P.C.M. 159/2013, art. 2).',
      esempio: 'Caso inventato: due famiglie chiedono lo stesso servizio; la quota a carico di ciascuna cambia in base all\'ISEE presentato.',
      domanda: 'A che cosa serve l\'ISEE nell\'accesso ai servizi sociali?',
      flashcard: ['Che cos\'è l\'ISEE (D.P.C.M. 159/2013, art. 2)?', 'Lo strumento di valutazione, con criteri unificati, della situazione economica di chi chiede prestazioni sociali agevolate.'],
      fonte: ISEE
    },
    segretariato: {
      titolo: 'Segretariato sociale e servizio sociale professionale',
      spiegazione: 'Tra le prestazioni che le leggi regionali devono comunque prevedere in ogni ambito territoriale c\'è il servizio sociale professionale con il segretariato sociale, per informazione e consulenza al singolo e ai nuclei familiari (art. 22, comma 4, lettera a). È di solito la porta di accesso alla rete.',
      esempio: 'Caso inventato: una donna arriva in Comune senza sapere a chi rivolgersi per il padre non più autosufficiente; il segretariato sociale la informa sui servizi e la indirizza.',
      domanda: 'Quali prestazioni devono essere garantite in ogni ambito territoriale secondo l\'art. 22, comma 4, della legge 328/2000?',
      flashcard: ['A che cosa serve il segretariato sociale (L. 328/2000, art. 22, c. 4, lett. a)?', 'All\'informazione e consulenza al singolo e ai nuclei familiari.'],
      fonte: L328(22)
    },
    'pronto-intervento': {
      titolo: 'Pronto intervento sociale',
      spiegazione: 'Ogni ambito territoriale deve garantire un servizio di pronto intervento sociale per le situazioni di emergenza personali e familiari (art. 22, comma 4, lettera b).',
      esempio: 'Caso inventato: di notte una persona senza dimora viene trovata in difficoltà al freddo; il pronto intervento sociale trova una sistemazione d\'emergenza.',
      domanda: 'Per quali situazioni è previsto il pronto intervento sociale?',
      flashcard: ['Per quali situazioni la legge 328/2000 prevede il pronto intervento sociale?', 'Per le situazioni di emergenza personali e familiari (art. 22, c. 4, lett. b).'],
      fonte: L328(22)
    },
    domiciliare: {
      titolo: 'Assistenza domiciliare, centri e strutture',
      spiegazione: 'Tra le prestazioni da garantire in ogni ambito ci sono l\'assistenza domiciliare, le strutture residenziali e semiresidenziali per soggetti con fragilità sociali e i centri di accoglienza residenziali o diurni a carattere comunitario (art. 22, comma 4, lettere c, d, e).',
      esempio: 'Caso inventato: per una persona anziana si sceglie prima l\'assistenza a casa; solo quando non basta più si valuta un centro diurno o una struttura residenziale.',
      domanda: 'Distingua tra assistenza domiciliare, strutture semiresidenziali e strutture residenziali.',
      flashcard: ['Quali lettere dell\'art. 22, c. 4, L. 328/2000 riguardano domicilio e strutture?', 'c) assistenza domiciliare; d) strutture residenziali e semiresidenziali; e) centri di accoglienza residenziali o diurni a carattere comunitario.'],
      fonte: L328(22)
    },
    'assistente-sociale': {
      titolo: 'L\'assistente sociale',
      spiegazione: 'L\'assistente sociale opera con autonomia tecnico-professionale e di giudizio in tutte le fasi dell\'intervento per la prevenzione, il sostegno e il recupero di persone, famiglie, gruppi e comunità in situazioni di bisogno e di disagio. Può gestire, organizzare, coordinare e dirigere servizi. Quando collabora con l\'autorità giudiziaria la sua attività ha esclusivamente funzione tecnico-professionale (L. 84/1993, art. 1).',
      esempio: 'Caso inventato: il tribunale chiede una relazione su una famiglia; l\'assistente sociale riferisce la sua valutazione professionale, ma la decisione resta al giudice.',
      domanda: 'Che cosa significa che l\'assistente sociale opera con autonomia tecnico-professionale e di giudizio?',
      flashcard: ['Che funzione ha l\'attività dell\'assistente sociale quando collabora con l\'autorità giudiziaria (L. 84/1993, art. 1)?', 'Esclusivamente tecnico-professionale.'],
      fonte: L84(1)
    },
    'progetto-vita': {
      titolo: 'Progetto di vita delle persone con disabilità',
      spiegazione: 'Nel testo vigente l\'art. 14 della legge 328/2000 stabilisce che le persone con disabilità di cui alla legge 104/1992 possono richiedere l\'elaborazione del progetto di vita previsto dalla legge 227/2021 (art. 2, comma 2, lettera c). Il vecchio «progetto individuale» è stato sostituito da questo rinvio.',
      esempio: 'Caso inventato: un ragazzo con disabilità che finisce la scuola chiede, con la famiglia, un progetto di vita che tenga insieme lavoro, abitare e tempo libero.',
      domanda: 'Che cosa prevede oggi l\'art. 14 della legge 328/2000?',
      flashcard: ['Che cosa possono richiedere le persone con disabilità secondo l\'art. 14 L. 328/2000 vigente?', 'L\'elaborazione del progetto di vita di cui all\'art. 2, c. 2, lett. c) della L. 227/2021.'],
      fonte: L328(14)
    },
    disabilita: {
      titolo: 'Persona con disabilità',
      spiegazione: 'Nel testo vigente dell\'art. 3 della legge 104/1992 è persona con disabilità chi presenta durature compromissioni fisiche, mentali, intellettive o sensoriali che, in interazione con barriere di diversa natura, possono ostacolare la piena ed effettiva partecipazione su base di uguaglianza con gli altri, accertate con la valutazione di base. Il diritto alle prestazioni dipende dalla necessità di sostegno o di sostegno intensivo, correlata ai domini dell\'ICF dell\'Organizzazione mondiale della sanità.',
      esempio: 'Caso inventato: la stessa compromissione visiva pesa di più in un ufficio senza strumenti accessibili che in uno attrezzato: la definizione guarda all\'interazione con le barriere, non solo alla menomazione.',
      domanda: 'Come definisce la persona con disabilità il testo vigente della legge 104/1992?',
      flashcard: ['A quale classificazione è correlata la necessità di sostegno nella L. 104/1992, art. 3 vigente?', 'Ai domini dell\'ICF (Classificazione internazionale del funzionamento, della disabilità e della salute) dell\'OMS.'],
      fonte: L104(3)
    },
    affido: {
      titolo: 'Affidamento familiare',
      spiegazione: 'Il minore temporaneamente privo di un ambiente familiare idoneo, nonostante gli interventi di sostegno, è affidato a una famiglia, preferibilmente con figli minori, o a una persona singola, in grado di assicurargli mantenimento, educazione, istruzione e relazioni affettive (L. 184/1983, art. 2). Il periodo di presumibile durata non può superare ventiquattro mesi, prorogabile dal tribunale per i minorenni quando la sospensione recherebbe grave pregiudizio al minore (art. 4, comma 4).',
      esempio: 'Caso inventato: una madre attraversa un periodo di grave difficoltà; il figlio vive per un anno con una famiglia affidataria e mantiene i rapporti con lei, mentre i servizi lavorano al rientro.',
      domanda: 'Quali sono i presupposti e la durata dell\'affidamento familiare?',
      flashcard: ['Qual è la durata massima del periodo di presumibile durata dell\'affidamento familiare (L. 184/1983, art. 4)?', 'Ventiquattro mesi, prorogabili dal tribunale per i minorenni se la sospensione recherebbe grave pregiudizio al minore.'],
      fonte: L184(2)
    },
    'chi-dispone': {
      titolo: 'Chi dispone l\'affidamento',
      spiegazione: 'L\'affidamento è disposto dal servizio sociale locale con il consenso dei genitori o del tutore, sentito il minore che ha compiuto dodici anni e anche quello più piccolo se capace di discernimento; il giudice tutelare lo rende esecutivo con decreto. Se manca l\'assenso dei genitori provvede il tribunale per i minorenni. Il provvedimento indica il servizio sociale responsabile del programma, che vigila e presenta una relazione semestrale (L. 184/1983, art. 4).',
      esempio: 'Caso inventato: i genitori sono d\'accordo con l\'affido; il servizio sociale lo dispone e il giudice tutelare lo rende esecutivo. Se i genitori si fossero opposti, avrebbe deciso il tribunale per i minorenni.',
      domanda: 'Chi dispone l\'affidamento consensuale e chi quello senza consenso dei genitori?',
      flashcard: ['Chi rende esecutivo l\'affidamento consensuale disposto dal servizio sociale (L. 184/1983, art. 4)?', 'Il giudice tutelare del luogo dove si trova il minore, con decreto.'],
      fonte: L184(4)
    },
    art403: {
      titolo: 'Intervento urgente della pubblica autorità (art. 403 c.c.)',
      spiegazione: 'Quando il minore è moralmente o materialmente abbandonato o è esposto, nell\'ambiente familiare, a grave pregiudizio e pericolo per la sua incolumità psico-fisica e c\'è emergenza di provvedere, la pubblica autorità, tramite gli organi di protezione dell\'infanzia, lo colloca in luogo sicuro. Ne dà subito avviso orale al pubblico ministero presso il tribunale per i minorenni; entro ventiquattro ore dal collocamento trasmette il provvedimento con una sintetica relazione; il pubblico ministero, entro le successive settantadue ore, se non revoca il collocamento chiede al tribunale la convalida.',
      esempio: 'Caso inventato: di sera un bambino viene trovato solo in casa in condizioni di grave pericolo; viene collocato in una struttura sicura e la catena di avvisi al pubblico ministero parte subito.',
      domanda: 'Descriva presupposti, tempi e controlli dell\'intervento ai sensi dell\'art. 403 c.c.',
      flashcard: ['Entro quanto la pubblica autorità trasmette al pubblico ministero il provvedimento di collocamento ex art. 403 c.c.?', 'Entro le ventiquattro ore successive al collocamento in sicurezza, con documentazione e sintetica relazione.'],
      fonte: CC403
    }
  }
};

const PERCORSO = [
  { nome: 'Accesso o segnalazione', chi: 'La persona stessa, la famiglia, la scuola, i servizi sanitari, le forze dell\'ordine', cosa: 'Una situazione di bisogno arriva ai servizi: per richiesta diretta o per segnalazione di altri. La porta d\'accesso è di solito il segretariato sociale con il servizio sociale professionale, che informa e orienta.', termini: [['Segretariato sociale', 'Servizio di informazione e consulenza al singolo e ai nuclei familiari.']], errori: ['Confondere la segnalazione con una presa in carico già decisa.', 'Dimenticare di informare la persona di che cosa succederà dopo.'], fonte: L328(22) },
  { nome: 'Prima valutazione e urgenze', chi: 'Assistente sociale; nelle urgenze per i minori la pubblica autorità e il pubblico ministero', cosa: 'Si capisce se la situazione è urgente. Per un minore abbandonato o in grave pericolo nell\'ambiente familiare si applica l\'art. 403 c.c.: collocamento in luogo sicuro, avviso orale al pubblico ministero, trasmissione del provvedimento entro ventiquattro ore, richiesta di convalida entro le successive settantadue.', termini: [['Collocamento in luogo sicuro', 'Allontanamento urgente del minore da una situazione di pericolo.']], errori: ['Usare l\'art. 403 senza una vera emergenza: è una misura eccezionale.'], fonte: CC403 },
  { nome: 'Valutazione professionale', chi: 'Assistente sociale, con gli altri servizi coinvolti', cosa: 'L\'assistente sociale valuta la situazione con autonomia tecnico-professionale e di giudizio. Tra gli strumenti di questa fase ci sono il genogramma (le relazioni familiari tra generazioni) e l\'ecomappa (i legami della famiglia con l\'ambiente): li trovi nella pagina «Genogramma ed ecomappa».', termini: [['Genogramma', 'Rappresentazione grafica della famiglia su almeno tre generazioni.'], ['Ecomappa', 'Rappresentazione dei legami del nucleo con persone e istituzioni esterne.']], errori: ['Fermarsi al problema portato senza guardare le risorse della rete familiare e sociale.'], fonte: L84(1) },
  { nome: 'Accesso alle prestazioni', chi: 'Comune, persona e famiglia', cosa: 'Se servono prestazioni sociali agevolate, l\'accesso e la quota a carico della persona si stabiliscono con l\'ISEE.', termini: [['Compartecipazione', 'Parte del costo del servizio pagata da chi lo riceve.']], errori: ['Promettere un servizio prima di aver verificato requisiti e compartecipazione.'], fonte: ISEE },
  { nome: 'Progetto', chi: 'Servizi, persona e famiglia; il giudice quando previsto', cosa: 'Si costruisce il progetto con obiettivi, interventi, tempi e responsabilità. Per le persone con disabilità la legge 328/2000 (art. 14) rinvia al progetto di vita della legge 227/2021. Per un minore in affidamento, il provvedimento indica motivazioni, tempi, rapporti con la famiglia d\'origine, servizio responsabile e durata presumibile (L. 184/1983, art. 4).', termini: [['Progetto di vita', 'Progetto per la persona con disabilità previsto dalla legge 227/2021.']], errori: ['Scrivere un progetto senza la persona interessata.', 'Non indicare tempi e chi è responsabile di cosa.'], fonte: L328(14) },
  { nome: 'Attuazione e verifica', chi: 'Servizio sociale responsabile', cosa: 'Il servizio attua il progetto e lo verifica. Nell\'affidamento familiare il servizio responsabile vigila, riferisce senza indugio ogni evento di particolare rilevanza al giudice tutelare o al tribunale per i minorenni e presenta una relazione semestrale.', termini: [['Relazione semestrale', 'Resoconto ogni sei mesi sull\'andamento del programma di assistenza.']], errori: ['Considerare il progetto chiuso una volta scritto, senza verifiche.'], fonte: L184(4) }
];

M.pagina('rete', {
  eyebrow: 'Servizio sociale', titolo: 'Rete dei servizi',
  sub: 'Chi programma, quali servizi ci sono e come funziona la tutela dei minori: scegli un elemento per aprire la scheda. Le norme rimandano al testo vigente su Normattiva.',
  sezioni: [{ disegna: el => M.mappa(el, RETE) }]
});
M.pagina('presa-in-carico', {
  eyebrow: 'Servizio sociale', titolo: 'Dalla segnalazione al progetto',
  sub: 'Il percorso di presa in carico per fasi: chi fa cosa, i termini da sapere e gli errori tipici.',
  sezioni: [{ disegna: el => M.percorso(el, { fasi: PERCORSO }, { id: 'pic' }) }]
});
window.PACCHETTO_DATI = { rete: RETE, percorso: PERCORSO };
})();
