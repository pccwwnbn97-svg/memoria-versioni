/* Pacchetto «Giurisprudenza»: contenuti della mappa dell'ordinamento e dei percorsi a passi.
   Regole: ogni scheda ha spiegazione, esempio, domanda d'esame, flashcard e fonte; ogni norma cita legge e articolo
   con il link a Normattiva e la data in cui il testo vigente è stato letto. Quello che non si è potuto verificare
   non è qui (vedi docs/PACCHETTI.md). Gli esempi sono casi inventati a scopo didattico. */
(function () {
const M = window.MOTORI; if (!M || !window.LAB) return;
const VER = '2026-12-24';
const NT = 'https://www.normattiva.it/uri-res/N2Ls?urn:nir:';
const COST = a => ({ testo: 'Costituzione, art. ' + a, url: NT + 'stato:costituzione:1947-12-27~art' + a, verificata: VER });
const CPC = (a, t) => ({ testo: 'Codice di procedura civile (R.D. 28 ottobre 1940, n. 1443), art. ' + (t || a), url: NT + 'stato:regio.decreto:1940-10-28;1443:1~art' + a, verificata: VER });
const CPP = (a, t) => ({ testo: 'Codice di procedura penale (D.P.R. 22 settembre 1988, n. 447), art. ' + (t || a), url: NT + 'stato:decreto.presidente.repubblica:1988-09-22;447~art' + a, verificata: VER });

const ORD = {
  livelli: [['fonti', 'Fonti del diritto'], ['organi', 'Organi costituzionali'], ['corti', 'Giudici e corti']],
  nodi: [
    { id: 'costituzione', liv: 'fonti', nome: 'Costituzione e leggi costituzionali', breve: 'Al vertice; si cambia con l\'art. 138', lega: ['corte-cost', 'parlamento'] },
    { id: 'legge', liv: 'fonti', nome: 'Legge ordinaria', breve: 'La fanno le due Camere insieme', lega: ['parlamento', 'presidente'] },
    { id: 'decreto-legge', liv: 'fonti', nome: 'Decreto-legge', breve: 'Del Governo, da convertire in 60 giorni', lega: ['governo', 'parlamento'] },
    { id: 'decreto-legislativo', liv: 'fonti', nome: 'Decreto legislativo', breve: 'Del Governo, su delega delle Camere', lega: ['governo', 'parlamento'] },
    { id: 'legge-regionale', liv: 'fonti', nome: 'Legge regionale', breve: 'Materie concorrenti e residuali', lega: ['corte-cost'] },
    { id: 'referendum', liv: 'fonti', nome: 'Referendum abrogativo', breve: 'Il popolo cancella una legge', lega: ['legge', 'presidente'] },
    { id: 'parlamento', liv: 'organi', nome: 'Parlamento', breve: 'Camera dei deputati e Senato', lega: ['legge', 'decreto-legge', 'decreto-legislativo'] },
    { id: 'presidente', liv: 'organi', nome: 'Presidente della Repubblica', breve: 'Capo dello Stato; promulga le leggi', lega: ['legge', 'governo'] },
    { id: 'governo', liv: 'organi', nome: 'Governo', breve: 'Presidente del Consiglio e ministri', lega: ['decreto-legge', 'decreto-legislativo'] },
    { id: 'corte-cost', liv: 'corti', nome: 'Corte costituzionale', breve: 'Giudica le leggi', lega: ['costituzione', 'legge', 'legge-regionale'] },
    { id: 'giudici', liv: 'corti', nome: 'Giudici e giusto processo', breve: 'Soggetti soltanto alla legge', lega: ['cassazione'] },
    { id: 'cassazione', liv: 'corti', nome: 'Corte di cassazione', breve: 'Ricorso per violazione di legge', lega: ['giudici'] }
  ],
  schede: {
    costituzione: {
      titolo: 'Costituzione e leggi costituzionali',
      spiegazione: 'La Costituzione sta al vertice delle fonti: una legge ordinaria che la contraddice può essere dichiarata illegittima dalla Corte costituzionale. Per cambiarla serve il procedimento aggravato dell\'art. 138: ogni Camera vota due volte, a distanza di almeno tre mesi, e nella seconda votazione serve la maggioranza assoluta dei componenti.',
      esempio: 'Una legge di revisione passa in seconda votazione con la maggioranza assoluta ma non con i due terzi: entro tre mesi dalla pubblicazione un quinto dei membri di una Camera, cinquecentomila elettori o cinque Consigli regionali possono chiedere il referendum. Se la legge fosse passata con i due terzi in entrambe le Camere, il referendum non sarebbe possibile.',
      domanda: 'Descriva il procedimento di revisione costituzionale e spieghi quando si può chiedere il referendum.',
      flashcard: ['Quando non si fa luogo al referendum su una legge di revisione costituzionale (art. 138 Cost.)?', 'Quando la legge è approvata nella seconda votazione da ciascuna Camera a maggioranza di due terzi dei componenti.'],
      fonte: COST(138)
    },
    legge: {
      titolo: 'Legge ordinaria',
      spiegazione: 'La funzione legislativa è esercitata collettivamente dalle due Camere (art. 70): lo stesso testo deve essere approvato da entrambe. Ogni disegno di legge è esaminato da una commissione e poi dalla Camera, che lo approva articolo per articolo e con votazione finale (art. 72). La legge è promulgata dal Presidente della Repubblica entro un mese dall\'approvazione ed entra in vigore, salvo termine diverso, il quindicesimo giorno dopo la pubblicazione (art. 73).',
      esempio: 'Una legge pubblicata in Gazzetta Ufficiale il 1° marzo, senza un termine proprio, entra in vigore il 16 marzo: i quindici giorni di attesa servono perché tutti possano conoscerla.',
      domanda: 'Che cosa significa che la funzione legislativa è esercitata «collettivamente» dalle due Camere?',
      flashcard: ['Quando entra in vigore una legge che non stabilisce un termine proprio (art. 73 Cost.)?', 'Il quindicesimo giorno successivo alla sua pubblicazione.'],
      fonte: COST(73)
    },
    'decreto-legge': {
      titolo: 'Decreto-legge',
      spiegazione: 'In casi straordinari di necessità e d\'urgenza il Governo può adottare provvedimenti provvisori con forza di legge. Il giorno stesso deve presentarli alle Camere per la conversione; se non sono convertiti in legge entro sessanta giorni dalla pubblicazione perdono efficacia sin dall\'inizio (art. 77). Le Camere possono regolare con legge i rapporti sorti sulla base dei decreti non convertiti.',
      esempio: 'Un decreto-legge pubblicato il 10 gennaio non viene convertito entro il 60° giorno: decade come se non fosse mai esistito, e il Parlamento può approvare una legge per sistemare gli effetti prodotti nel frattempo.',
      domanda: 'Quali sono i presupposti del decreto-legge e che cosa accade se non viene convertito?',
      flashcard: ['Entro quanto va convertito un decreto-legge e che cosa succede se non lo è (art. 77 Cost.)?', 'Entro sessanta giorni dalla pubblicazione; altrimenti perde efficacia sin dall\'inizio.'],
      fonte: COST(77)
    },
    'decreto-legislativo': {
      titolo: 'Decreto legislativo (delegato)',
      spiegazione: 'Le Camere possono delegare al Governo l\'esercizio della funzione legislativa, ma solo con una legge di delega che fissi principi e criteri direttivi, per un tempo limitato e per oggetti definiti (art. 76). Senza delega il Governo non può emanare decreti con valore di legge ordinaria (art. 77, primo comma).',
      esempio: 'Una legge delega chiede al Governo di riscrivere le norme su una materia entro un anno, indicando i criteri da seguire: il decreto legislativo che esce dopo diciotto mesi, o che va oltre l\'oggetto della delega, è esposto a un giudizio di illegittimità costituzionale.',
      domanda: 'Che differenza c\'è tra decreto-legge e decreto legislativo?',
      flashcard: ['Quali tre limiti deve contenere la legge di delega (art. 76 Cost.)?', 'Principi e criteri direttivi, tempo limitato, oggetti definiti.'],
      fonte: COST(76)
    },
    'legge-regionale': {
      titolo: 'Legge regionale e riparto delle competenze',
      spiegazione: 'Stato e Regioni hanno entrambi potestà legislativa, nel rispetto della Costituzione, dei vincoli dell\'ordinamento comunitario e degli obblighi internazionali (art. 117, primo comma). Ci sono materie di legislazione esclusiva dello Stato, materie concorrenti, dove lo Stato fissa i principi fondamentali e la Regione il resto, e una competenza residuale delle Regioni su ogni materia non riservata espressamente allo Stato.',
      esempio: 'L\'immigrazione è materia esclusiva dello Stato (art. 117, secondo comma, lettera b): una legge regionale che la disciplinasse invaderebbe la competenza statale.',
      domanda: 'Spieghi i tre tipi di competenza legislativa previsti dall\'art. 117 della Costituzione.',
      flashcard: ['Nelle materie di legislazione concorrente, che cosa spetta allo Stato (art. 117 Cost.)?', 'La determinazione dei principi fondamentali; il resto della potestà legislativa spetta alle Regioni.'],
      fonte: COST(117)
    },
    referendum: {
      titolo: 'Referendum abrogativo',
      spiegazione: 'Con il referendum il popolo può abrogare, in tutto o in parte, una legge o un atto con valore di legge. Lo chiedono cinquecentomila elettori o cinque Consigli regionali. Non è ammesso per le leggi tributarie e di bilancio, di amnistia e di indulto, di autorizzazione a ratificare trattati internazionali. La proposta è approvata se vota la maggioranza degli aventi diritto e se ottiene la maggioranza dei voti validi (art. 75).',
      esempio: 'Su un quesito vota il 40% degli aventi diritto e il «sì» vince con l\'80%: la legge resta in vigore, perché non è stato raggiunto il quorum di partecipazione.',
      domanda: 'Quali leggi non possono essere sottoposte a referendum abrogativo?',
      flashcard: ['Quali due maggioranze servono perché il referendum abrogativo sia approvato (art. 75 Cost.)?', 'Deve votare la maggioranza degli aventi diritto e il sì deve avere la maggioranza dei voti validamente espressi.'],
      fonte: COST(75)
    },
    parlamento: {
      titolo: 'Parlamento',
      spiegazione: 'Il Parlamento si compone della Camera dei deputati e del Senato della Repubblica (art. 55). Si riunisce in seduta comune solo nei casi stabiliti dalla Costituzione. Le due Camere esercitano insieme la funzione legislativa (art. 70).',
      esempio: 'L\'elezione del Presidente della Repubblica avviene in seduta comune; l\'approvazione di una legge ordinaria invece richiede due voti separati, uno per Camera, sullo stesso testo.',
      domanda: 'Da quali organi è composto il Parlamento e quando si riunisce in seduta comune?',
      flashcard: ['Quando si riunisce il Parlamento in seduta comune (art. 55 Cost.)?', 'Nei soli casi stabiliti dalla Costituzione.'],
      fonte: COST(55)
    },
    presidente: {
      titolo: 'Presidente della Repubblica',
      spiegazione: 'È il capo dello Stato e rappresenta l\'unità nazionale (art. 87). Promulga le leggi ed emana i decreti con valore di legge e i regolamenti; indice le elezioni e il referendum. Prima di promulgare una legge può chiedere alle Camere, con messaggio motivato, una nuova deliberazione; se le Camere la approvano di nuovo, deve promulgarla (art. 74).',
      esempio: 'Il Presidente rinvia una legge segnalando un dubbio di copertura finanziaria; le Camere la riapprovano identica: a quel punto la promulgazione è obbligatoria.',
      domanda: 'In che cosa consiste il potere di rinvio delle leggi del Presidente della Repubblica?',
      flashcard: ['Che cosa accade se le Camere riapprovano una legge rinviata dal Presidente (art. 74 Cost.)?', 'La legge deve essere promulgata.'],
      fonte: COST(74)
    },
    governo: {
      titolo: 'Governo',
      spiegazione: 'Il Governo è composto dal Presidente del Consiglio e dai ministri, che insieme formano il Consiglio dei ministri. Il Presidente della Repubblica nomina il Presidente del Consiglio e, su sua proposta, i ministri (art. 92). Il Governo partecipa alla produzione delle norme con i decreti-legge (art. 77) e, su delega, con i decreti legislativi (art. 76).',
      esempio: 'Dopo le elezioni il Presidente della Repubblica nomina il Presidente del Consiglio; è questi a proporre i nomi dei ministri, che il Capo dello Stato poi nomina.',
      domanda: 'Come è composto il Governo e chi ne nomina i membri?',
      flashcard: ['Chi nomina i ministri (art. 92 Cost.)?', 'Il Presidente della Repubblica, su proposta del Presidente del Consiglio dei ministri.'],
      fonte: COST(92)
    },
    'corte-cost': {
      titolo: 'Corte costituzionale',
      spiegazione: 'Giudica sulla legittimità costituzionale delle leggi e degli atti con forza di legge dello Stato e delle Regioni, sui conflitti di attribuzione tra i poteri dello Stato e tra Stato e Regioni e tra Regioni, e sulle accuse promosse contro il Presidente della Repubblica (art. 134). Quando dichiara illegittima una norma, questa cessa di avere efficacia dal giorno successivo alla pubblicazione della decisione (art. 136).',
      esempio: 'La Corte dichiara illegittimo un articolo di legge; la sentenza è pubblicata il 5 giugno: dal 6 giugno nessun giudice può più applicare quella norma.',
      domanda: 'Quali sono le competenze della Corte costituzionale e quali effetti ha una sentenza di illegittimità?',
      flashcard: ['Da quando cessa di avere efficacia una norma dichiarata illegittima dalla Corte costituzionale (art. 136 Cost.)?', 'Dal giorno successivo alla pubblicazione della decisione.'],
      fonte: COST(136)
    },
    giudici: {
      titolo: 'Giudici e giusto processo',
      spiegazione: 'La giustizia è amministrata in nome del popolo e i giudici sono soggetti soltanto alla legge (art. 101). La giurisdizione si attua mediante il giusto processo regolato dalla legge: contraddittorio tra le parti in condizioni di parità, davanti a un giudice terzo e imparziale, con ragionevole durata (art. 111).',
      esempio: 'Un giudice decide una causa senza aver dato a una delle parti la possibilità di replicare a un documento nuovo: è leso il contraddittorio, cioè uno dei principi del giusto processo.',
      domanda: 'Quali sono gli elementi del giusto processo secondo l\'art. 111 della Costituzione?',
      flashcard: ['A che cosa sono soggetti i giudici (art. 101 Cost.)?', 'Soltanto alla legge.'],
      fonte: COST(111)
    },
    cassazione: {
      titolo: 'Corte di cassazione',
      spiegazione: 'Contro le sentenze e i provvedimenti sulla libertà personale è sempre ammesso ricorso in Cassazione per violazione di legge (art. 111, settimo comma). Nel processo civile i motivi sono elencati dall\'art. 360 c.p.c.: giurisdizione, competenza, violazione o falsa applicazione di norme di diritto, nullità della sentenza o del procedimento, omesso esame di un fatto decisivo discusso tra le parti.',
      esempio: 'Una corte d\'appello applica una norma abrogata: la parte soccombente può ricorrere in Cassazione per violazione di norme di diritto (art. 360, n. 3, c.p.c.).',
      domanda: 'Per quali motivi si può ricorrere in Cassazione nel processo civile?',
      flashcard: ['Contro quali provvedimenti è sempre ammesso ricorso in Cassazione per violazione di legge (art. 111 Cost.)?', 'Contro le sentenze e i provvedimenti sulla libertà personale.'],
      fonte: CPC(360)
    }
  }
};

const PERCORSI = [
  ['legge', 'Formazione di una legge', 'Dall\'iniziativa all\'entrata in vigore: che cosa fanno Parlamento, Governo e Presidente della Repubblica.', [
    { nome: 'Iniziativa', chi: 'Governo, ciascun parlamentare, enti con iniziativa per legge costituzionale, il popolo', cosa: 'Si presenta un progetto di legge a una delle due Camere. Il popolo può farlo con la proposta di almeno cinquantamila elettori, redatta in articoli.', termini: [['Disegno di legge', 'Progetto di legge presentato a una Camera.']], errori: ['Pensare che solo il Governo possa proporre leggi.', 'Dimenticare che la proposta popolare deve essere già scritta in articoli.'], fonte: COST(71) },
    { nome: 'Esame in commissione e in aula', chi: 'Commissione parlamentare, poi l\'assemblea della Camera', cosa: 'Il disegno di legge è esaminato da una commissione e poi dalla Camera, che lo approva articolo per articolo e con votazione finale. Per le leggi in materia costituzionale ed elettorale, di delega, di autorizzazione a ratificare trattati e di approvazione dei bilanci si segue sempre la procedura normale, con approvazione diretta della Camera.', termini: [['Votazione finale', 'Voto sull\'intero testo dopo quello sui singoli articoli.']], errori: ['Credere che una commissione possa approvare da sola anche le leggi elettorali.'], fonte: COST(72) },
    { nome: 'Approvazione dell\'altra Camera', chi: 'Camera dei deputati e Senato', cosa: 'La funzione legislativa è esercitata collettivamente: lo stesso testo deve essere approvato da entrambe le Camere. Se la seconda Camera lo modifica, il testo torna alla prima.', termini: [['Bicameralismo', 'Le due Camere hanno lo stesso potere sulle leggi.']], errori: ['Considerare approvata una legge votata da una sola Camera.'], fonte: COST(70) },
    { nome: 'Promulgazione (o rinvio)', chi: 'Presidente della Repubblica', cosa: 'Il Presidente promulga la legge entro un mese dall\'approvazione. Prima può chiedere, con messaggio motivato, una nuova deliberazione; se le Camere riapprovano la legge, deve promulgarla.', termini: [['Promulgazione', 'Atto con cui il Presidente dichiara che la legge è stata approvata e ne ordina l\'osservanza.'], ['Rinvio', 'Richiesta motivata di una nuova deliberazione.']], errori: ['Pensare che il Presidente possa rinviare la stessa legge all\'infinito.'], fonte: COST(74) },
    { nome: 'Pubblicazione e vacatio legis', chi: 'Gazzetta Ufficiale', cosa: 'La legge è pubblicata subito dopo la promulgazione ed entra in vigore il quindicesimo giorno successivo, salvo che stabilisca un termine diverso.', termini: [['Vacatio legis', 'Periodo tra pubblicazione ed entrata in vigore.']], errori: ['Contare i quindici giorni dall\'approvazione invece che dalla pubblicazione.'], fonte: COST(73) }
  ]],
  ['civile', 'Processo civile di cognizione davanti al tribunale', 'Dalla citazione alla sentenza e alle impugnazioni, secondo il testo vigente del codice di procedura civile.', [
    { nome: 'Atto di citazione', chi: 'Attore, tramite avvocato', cosa: 'La domanda si propone con citazione a comparire a udienza fissa: l\'atto indica, tra l\'altro, il tribunale, le parti, la cosa oggetto della domanda, i fatti e gli elementi di diritto che ne sono le ragioni, i mezzi di prova (art. 163). Tra notificazione e udienza devono passare almeno centoventi giorni liberi (centocinquanta se si notifica all\'estero).', termini: [['Attore', 'Chi propone la domanda.'], ['Termini liberi', 'Non si contano né il giorno iniziale né quello finale.']], errori: ['Confondere il termine per comparire (art. 163-bis) con quello di costituzione del convenuto.'], fonte: CPC('163bis', '163-bis') },
    { nome: 'Costituzione del convenuto', chi: 'Convenuto, tramite avvocato', cosa: 'Il convenuto si costituisce almeno settanta giorni prima dell\'udienza depositando la comparsa di risposta. Lì prende posizione in modo chiaro e specifico sui fatti e propone, a pena di decadenza, le domande riconvenzionali e le eccezioni non rilevabili d\'ufficio.', termini: [['Comparsa di risposta', 'Primo atto difensivo del convenuto.'], ['Domanda riconvenzionale', 'Domanda del convenuto contro l\'attore nello stesso processo.']], errori: ['Rinviare la domanda riconvenzionale a un atto successivo: si decade.'], fonte: CPC(167) },
    { nome: 'Verifiche preliminari e memorie integrative', chi: 'Giudice istruttore; poi le parti', cosa: 'Scaduto il termine per la costituzione, entro quindici giorni il giudice verifica d\'ufficio la regolarità del contraddittorio (art. 171-bis). Poi le parti depositano tre memorie integrative: almeno quaranta, venti e dieci giorni prima della prima udienza (art. 171-ter).', termini: [['Contraddittorio', 'Ogni parte può conoscere e contestare quello che dice l\'altra.']], errori: ['Pensare che le memorie si depositino dopo la prima udienza: nel rito attuale la precedono.'], fonte: CPC('171ter', '171-ter') },
    { nome: 'Prima udienza di comparizione e trattazione', chi: 'Giudice istruttore e parti', cosa: 'Le parti devono comparire personalmente; la mancata comparizione senza giustificato motivo è un comportamento che il giudice può valutare. Il giudice interroga liberamente le parti, chiede chiarimenti e tenta la conciliazione.', termini: [['Interrogatorio libero', 'Domande del giudice alle parti per avere chiarimenti sui fatti allegati.']], errori: ['Dimenticare l\'obbligo di comparire personalmente.'], fonte: CPC(183) },
    { nome: 'Rimessione al collegio e decisione', chi: 'Giudice istruttore, collegio', cosa: 'Quando la causa è matura il giudice istruttore fissa l\'udienza di rimessione al collegio e assegna i termini per precisare le conclusioni e per le comparse conclusionali (art. 189). La sentenza è depositata entro sessanta giorni da quell\'udienza (art. 275).', termini: [['Collegio', 'Giudice composto da più magistrati.'], ['Comparsa conclusionale', 'Atto finale in cui ogni parte illustra le proprie ragioni.']], errori: ['Introdurre conclusioni nuove nella precisazione: si resta nei limiti degli atti introduttivi e delle memorie.'], fonte: CPC(189) },
    { nome: 'Impugnazioni', chi: 'Parte soccombente', cosa: 'Le sentenze di primo grado si impugnano con l\'appello (art. 339). Le sentenze d\'appello o in unico grado si impugnano con ricorso per cassazione, per i motivi dell\'art. 360. Il termine è di trenta giorni per l\'appello e di sessanta per il ricorso per cassazione (art. 325).', termini: [['Appello', 'Nuovo giudizio di merito davanti al giudice superiore.'], ['Ricorso per cassazione', 'Giudizio di legittimità: si contestano errori di diritto, non si rivalutano i fatti.']], errori: ['Chiedere alla Cassazione di rivalutare le prove come un terzo grado di merito.'], fonte: CPC(325) }
  ]],
  ['penale', 'Processo penale', 'Dalla notizia di reato alla sentenza e alle impugnazioni, secondo il testo vigente del codice di procedura penale.', [
    { nome: 'Notizia di reato e iscrizione', chi: 'Pubblico ministero e polizia giudiziaria', cosa: 'Pubblico ministero e polizia giudiziaria prendono notizia dei reati di propria iniziativa e ricevono le notizie presentate da altri (art. 330). Il pubblico ministero iscrive immediatamente nel registro ogni notizia di reato che rappresenti un fatto determinato e non inverosimile (art. 335).', termini: [['Notizia di reato', 'Informazione su un fatto che può costituire reato.']], errori: ['Pensare che serva sempre una denuncia: la notizia può essere acquisita d\'ufficio.'], fonte: CPP(335) },
    { nome: 'Indagini preliminari', chi: 'Pubblico ministero e polizia giudiziaria', cosa: 'Svolgono le indagini necessarie per decidere se esercitare l\'azione penale (art. 326). Di regola le indagini si concludono entro un anno dall\'iscrizione del nome dell\'indagato: sei mesi per le contravvenzioni, un anno e sei mesi per i delitti dell\'art. 407, comma 2 (art. 405, comma 2).', termini: [['Indagato', 'Persona sottoposta alle indagini; diventa imputato, tra l\'altro, con la richiesta di rinvio a giudizio (art. 60 c.p.p.).']], errori: ['Chiamare «imputato» chi è ancora nella fase delle indagini.'], fonte: CPP(405) },
    { nome: 'Archiviazione o avviso di conclusione', chi: 'Pubblico ministero, giudice per le indagini preliminari', cosa: 'Se gli elementi raccolti non consentono una ragionevole previsione di condanna, il pubblico ministero chiede al giudice l\'archiviazione (art. 408). Se invece intende procedere, prima della scadenza del termine notifica all\'indagato e al difensore l\'avviso di conclusione delle indagini (art. 415-bis).', termini: [['Archiviazione', 'Chiusura del procedimento senza processo, decisa dal giudice su richiesta del pubblico ministero.']], errori: ['Pensare che il pubblico ministero archivi da solo: decide il giudice.'], fonte: CPP(408) },
    { nome: 'Richiesta di rinvio a giudizio e udienza preliminare', chi: 'Pubblico ministero, giudice dell\'udienza preliminare', cosa: 'Il pubblico ministero deposita la richiesta di rinvio a giudizio, nulla se non è preceduta dall\'avviso dell\'art. 415-bis (art. 416). Chiusa la discussione, il giudice pronuncia sentenza di non luogo a procedere o decreto che dispone il giudizio (art. 424).', termini: [['Decreto che dispone il giudizio', 'Atto che manda l\'imputato a dibattimento.']], errori: ['Confondere la sentenza di non luogo a procedere con un\'assoluzione dopo il dibattimento.'], fonte: CPP(424) },
    { nome: 'Dibattimento e sentenza', chi: 'Giudice del dibattimento, pubblico ministero, imputato e difensore', cosa: 'Il giudice pronuncia sentenza di condanna se l\'imputato risulta colpevole del reato contestato al di là di ogni ragionevole dubbio; con la sentenza applica la pena e le eventuali misure di sicurezza (art. 533).', termini: [['Ragionevole dubbio', 'Criterio di giudizio: se resta un dubbio ragionevole sulla colpevolezza, non si condanna.']], errori: ['Ritenere che basti una probabilità di colpevolezza per condannare.'], fonte: CPP(533) },
    { nome: 'Impugnazioni', chi: 'Imputato, pubblico ministero', cosa: 'L\'imputato può appellare le sentenze di condanna; il pubblico ministero può appellarle solo nei casi indicati dall\'art. 593. Il ricorso per cassazione si propone per i motivi dell\'art. 606, tra cui l\'inosservanza o l\'erronea applicazione della legge penale.', termini: [['Appello', 'Nuovo esame del merito davanti alla corte d\'appello.']], errori: ['Pensare che il pubblico ministero possa appellare qualunque sentenza di condanna.'], fonte: CPP(593) }
  ]]
];

M.pagina('ordinamento', {
  eyebrow: 'Giurisprudenza', titolo: 'Mappa dell\'ordinamento',
  sub: 'Fonti del diritto, organi costituzionali e corti: scegli un elemento per aprire la scheda con spiegazione, esempio, domanda d\'esame e flashcard. Le norme rimandano al testo vigente su Normattiva.',
  sezioni: [{ disegna: el => M.mappa(el, ORD) }]
});
M.pagina('percorsi', {
  eyebrow: 'Giurisprudenza', titolo: 'Percorsi: processi e leggi',
  sub: 'Ogni percorso va per fasi: chi fa cosa, i termini da sapere e gli errori tipici all\'esame.',
  sezioni: PERCORSI.map(([id, t, intro, fasi]) => ({ titolo: t, intro, disegna: el => M.percorso(el, { fasi }, { id }) }))
});
window.PACCHETTO_DATI = { ordinamento: ORD, percorsi: PERCORSI };
})();
