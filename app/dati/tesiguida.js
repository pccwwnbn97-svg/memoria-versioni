/* «Come si scrive» (PLAN-6, punto 11): la guida della tesi, per tipo e per capitolo.
   Consigli generali di scrittura: non sostituiscono il regolamento del corso, che vale sempre.
   Tutti gli esempi sono INVENTATI, da materie diverse, e lo dicono. Fonti e date di controllo: docs/TESI-FONTI.md.
   completa: true = guida intera; false = guida di base, e la pagina dice che è ancora corta. */
window.TESI_GUIDA = {
  tipi: {
    sperimentale: {
      completa: true,
      che: 'Racconti una ricerca che hai fatto tu: una domanda, un metodo, i dati raccolti e che cosa significano.',
      adatta: 'Se hai lavorato in laboratorio, sul campo, con questionari, misure o simulazioni.',
      capitoli: {
        'Introduzione': { come: ['Parti dal problema generale e restringi fino alla tua domanda, in 2-4 pagine.', 'Dì perché la domanda conta e che cosa manca nelle conoscenze di oggi, con le fonti.', 'Chiudi con l\'obiettivo preciso e, se c\'è, l\'ipotesi.'], esempio: { materia: 'Agraria', testo: 'Le colture di pomodoro in serra perdono resa con l\'aumento delle temperature estive. Pochi studi hanno confrontato le varietà locali in serra non riscaldata. Obiettivo di questa tesi è misurare la resa di tre varietà locali in due stagioni.' } },
        'Materiali e metodi': { come: ['Scrivi abbastanza perché un\'altra persona possa rifare il lavoro.', 'Ordine tipico: campione o materiali, procedura, misure, analisi dei dati (con il programma e la versione).', 'Al passato e in forma impersonale, se il tuo corso usa così.'], esempio: { materia: 'Psicologia', testo: 'Hanno partecipato 48 studenti volontari (dati inventati). Ognuno ha svolto un compito di memoria di 20 parole in due condizioni, in ordine bilanciato. Le risposte corrette sono state confrontate con un test t per campioni appaiati.' } },
        'Risultati': { come: ['Solo quello che hai trovato, senza commenti: i commenti vanno nella Discussione.', 'Ogni figura e tabella va citata nel testo («Figura 2») e ha una didascalia che si capisce da sola.', 'Riporta anche i risultati che non confermano l\'ipotesi.'], esempio: { materia: 'Ingegneria civile', testo: 'La resistenza media dei provini con fibre è stata di 41 MPa contro 37 MPa dei provini di controllo (Tabella 3; dati inventati). In due provini su dodici la rottura è avvenuta prima del carico previsto.' } },
        'Discussione': { come: ['Rispondi alla domanda dell\'Introduzione: che cosa dicono i risultati?', 'Confronta con gli altri studi: dove sei d\'accordo, dove no e perché potrebbe essere.', 'Dì con onestà i limiti del lavoro e che cosa si potrebbe fare dopo.'], esempio: { materia: 'Biologia', testo: 'La crescita più lenta osservata a 30 °C è in linea con quanto descritto per altri ceppi (fonte da citare). Il numero ridotto di repliche, però, non permette di escludere un effetto del terreno usato.' } },
        'Conclusioni': { come: ['Poche righe: che cosa hai mostrato, a che cosa serve, che cosa resta aperto.', 'Niente risultati nuovi e niente citazioni nuove.'], esempio: { materia: 'Economia', testo: 'Il lavoro mostra che, nel campione studiato, gli sconti a tempo aumentano gli acquisti solo nei primi due giorni (risultato inventato). Resta da verificare se l\'effetto vale anche per i negozi online.' } }
      }
    },
    compilativa: {
      completa: true,
      che: 'Raccogli, ordini e confronti quello che altri hanno scritto su un tema, con un tuo punto di vista critico.',
      adatta: 'Se il tuo lavoro è leggere, confrontare e mettere in ordine le fonti, senza dati raccolti da te.',
      capitoli: {
        'Introduzione': { come: ['Presenta il tema e delimitalo: che cosa tratti e che cosa lasci fuori.', 'Spiega come hai cercato le fonti (banche dati, parole, anni).', 'Annuncia come è fatto il resto della tesi, capitolo per capitolo.'], esempio: { materia: 'Scienze dell\'educazione', testo: 'Questa tesi esamina gli studi sull\'uso dei giochi da tavolo nella scuola primaria pubblicati tra il 2010 e il 2024 (intervallo inventato per l\'esempio), escludendo i giochi digitali.' } },
        'Stato dell\'arte': { come: ['Ordina le fonti per temi o per scuole di pensiero, non una dopo l\'altra.', 'Per ogni tema: che cosa si sa, chi lo dice, su quali prove.', 'Distingui i fatti condivisi dalle ipotesi ancora discusse.'], esempio: { materia: 'Medicina', testo: 'Tre gruppi di studi descrivono l\'effetto dell\'attività fisica sul sonno: studi brevi in laboratorio, studi osservazionali e studi controllati. I primi mostrano effetti rapidi, gli altri sono meno concordi (sintesi inventata per l\'esempio).' } },
        'Analisi critica': { come: ['Qui si vede il tuo lavoro: confronta, trova contraddizioni e lacune.', 'Valuta la qualità delle prove: quanti partecipanti, che metodo, chi ha finanziato.', 'Ogni giudizio va motivato con le fonti.'], esempio: { materia: 'Storia', testo: 'Le due cronache concordano sulla data dell\'assedio ma non sul numero dei difensori: la seconda fu scritta trent\'anni dopo e da un autore vicino ai vincitori (caso inventato).' } },
        'Conclusioni': { come: ['Riassumi che cosa emerge dal confronto e che cosa resta aperto.', 'Proponi domande per studi futuri.'], esempio: { materia: 'Architettura', testo: 'Dagli studi esaminati emerge che i tetti verdi riducono il calore estivo degli edifici bassi; mancano invece dati sugli edifici alti (conclusione inventata).' } }
      }
    },
    progettuale: {
      completa: false,
      che: 'Progetti e realizzi qualcosa (un prodotto, un programma, un edificio, un servizio) e verifichi se funziona.',
      adatta: 'Se il cuore del lavoro è un progetto con requisiti, scelte e una verifica finale.',
      capitoli: {
        'Analisi del problema': { come: ['Chi userà il progetto e che cosa gli serve: scrivi i requisiti.', 'Che cosa esiste già e perché non basta.'], esempio: { materia: 'Informatica', testo: 'La biblioteca di quartiere (esempio inventato) registra i prestiti su carta. Requisiti: cercare un libro in meno di 10 secondi e funzionare anche senza internet.' } },
        'Progetto': { come: ['Le scelte che hai fatto e le alternative scartate, con il motivo.'], esempio: { materia: 'Design', testo: 'Per la maniglia si è scelto il legno di faggio invece della plastica, per la presa e per il costo (scelta inventata).' } },
        'Realizzazione e verifica': { come: ['Come l\'hai realizzato e come hai controllato che rispetti i requisiti.'], esempio: { materia: 'Ingegneria elettronica', testo: 'Il prototipo ha funzionato per 72 ore senza interruzioni; in 3 prove su 20 il sensore ha dato letture fuori scala (dati inventati).' } }
      }
    },
    giuridica: {
      completa: false,
      che: 'Analizzi un istituto, una norma o un caso alla luce delle leggi, della dottrina e delle sentenze.',
      adatta: 'Se lavori su fonti normative, giurisprudenza e dottrina.',
      capitoli: {
        'Quadro normativo': { come: ['Le norme che contano, citate con precisione (articolo, comma, legge e anno).', 'Come sono cambiate nel tempo, se serve per capire il problema.'], esempio: { materia: 'Diritto', testo: 'La disciplina dell\'istituto si trova nell\'articolo immaginario 12 della legge inventata n. 1/2000, modificato nel 2010 (esempio inventato).' } },
        'Dottrina e giurisprudenza': { come: ['Le posizioni degli autori e delle corti, messe a confronto.', 'Cita le sentenze con autorità, data e numero.'], esempio: { materia: 'Diritto', testo: 'Una parte della dottrina ritiene sufficiente l\'accordo verbale; la giurisprudenza più recente richiede invece la forma scritta (contrasto inventato per l\'esempio).' } }
      }
    },
    umanistica: {
      completa: false,
      che: 'Interpreti testi, opere, documenti o fenomeni culturali, dentro il loro contesto.',
      adatta: 'Se lavori su letteratura, filosofia, arte, storia delle idee, lingue.',
      capitoli: {
        'Contesto': { come: ['Il tempo, il luogo e le persone che servono per capire i testi che analizzi.'], esempio: { materia: 'Letteratura', testo: 'Il romanzo uscì a puntate su un giornale di provincia, per un pubblico di lettori operai (contesto inventato).' } },
        'Analisi dei testi': { come: ['Cita i passi su cui ragioni e commentali; ogni citazione con la sua fonte precisa.'], esempio: { materia: 'Filosofia', testo: 'Nel secondo dialogo l\'autore usa la parola «misura» in due sensi diversi: prima come quantità, poi come virtù (lettura inventata per l\'esempio).' } }
      }
    }
  },
  stile: [
    'Frasi brevi: una idea per frase. Se una frase supera le tre righe, di solito si può spezzare.',
    'Ogni sigla si scrive per intero la prima volta, con la sigla tra parentesi.',
    'Lo stesso termine per la stessa cosa: in una tesi i sinonimi confondono.',
    'Ogni figura e tabella è citata nel testo prima di comparire.',
    'Tempo e persona come chiede il tuo corso: spesso passato e forma impersonale per metodi e risultati.',
    'Dove ti manca un dato, scrivi [manca] e vai avanti: lo cerchi dopo, e non resta nascosto.'
  ],
  citazioni: [
    'Ogni idea, dato o frase presa da altri ha la sua citazione, anche se la riscrivi con parole tue.',
    'Le citazioni nel testo e la bibliografia devono corrispondere: nessuna fonte citata senza voce in bibliografia, e viceversa.',
    'Usa uno stile solo, dall\'inizio alla fine. Se il corso ne indica uno, vale quello.',
    'Leggi la fonte che citi: citare una fonte vista solo dentro un altro testo si dichiara («citato in»).'
  ],
  riga: 'Scrivi in una riga di che cosa parla la tua tesi, per una persona che non studia la tua materia. Se non ci riesci, di solito la domanda non è ancora chiara.'
};
