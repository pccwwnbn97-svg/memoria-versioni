/* I video della Guida: solo dati (docs/STRUTTURA.md, «I video della Guida»). Li legge web/guida-video/motore.js, i pezzi stanno in pezzi.js.
   { id, t: titolo, g: gruppo, per: modalità che lo vedono (senza = tutte), q: quando serve, va: dove porta «Provalo adesso» (testo, o uno per
     modalità), pag: pagine che spiega (indirizzi senza #; con /* anche quelle sotto), se: 'sincro' = solo se c'è, scene }
   Una scena: { t: la riga di testo, d: durata minima in ms, q: pezzi (senza q continua quella prima), m: mosse }. */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.GUIDAVIDEO = f(); })(typeof self !== 'undefined' ? self : this, function () {
  const ANA = '#3b6fe0', CHI = '#c2541f', STA = '#23875a';
  const GRUPPI = [['inizio', 'Per cominciare'], ['studio', 'Studiare e ricordare'], ['crea', 'Raccogliere e creare'], ['resto', 'Il resto']];
  const ESAMI = [['esame', { t: 'Anatomia umana', s: '14 gen', c: ANA, p: 40, g: 'e1', n: '2/5 argomenti' }], ['esame', { t: 'Chimica', s: '27 gen', c: CHI, p: 10, g: 'e2', n: '1/8 argomenti' }], ['esame', { t: 'Statistica', s: '11 feb', c: STA, p: 0, g: 'e3', n: '0/6 argomenti' }]];
  const PAG = { t: 'La cellula', a: 'Ogni cellula è chiusa da una membrana.', b: 'La membrana separa due ambienti', c: 'e lascia passare solo alcune sostanze.' };
  const fas = (t, c) => ['fascia', { c: (t ? [['titolo', { t }]] : []).concat(c) }], sc = (...c) => ['scheda', { c }];
  const ANIMA = { 6: ['Anatomia', ANA], 7: ['Anatomia', ANA], 8: ['Chimica', CHI], 9: ['Anatomia', ANA], 11: ['Chimica', CHI], 12: ['Anatomia', ANA], 14: ['Anatomia', ANA, 1] };
  const VIDEO = [
    // ---------- per cominciare
    { id: 'menu', t: 'Menu e comandi rapidi', g: 'inizio', q: 'Quando cerchi una pagina e non ricordi dov\'è.', va: '#cerca', pag: ['cerca', 'studio', 'esplora', 'profilo/*', 'impostazioni/*'], scene: [
      { t: 'Il menu è corto: solo le voci di ogni giorno.', q: [fas('', [['due', { c: [[['menu', { su: 'home' }]], [['testo', { t: 'Studia, per esempio, si apre in tre gruppi: Ripassa, Crea, Organizza.', g: 'x', no: 1 }]]] }]])], m: [[600, 'va', 'v-home'], [1600, 'va', 'v-studia'], [2100, 'mostra', 'x']] },
      { t: 'Tutto il resto si trova con Cerca, o con la scorciatoia da tastiera.', q: [fas('Cerca', [['cerca', { chiuso: 1, r: [['Tabelle', 'r1'], ['Apri un foglio', 'r2'], ['Mostra tutto nel menu', 'r3']] }]])], m: [[500, 'clic', 'cq'], [1100, 'scrivi', 'cq', 'tabe'], [1900, 'mostra', 'ris']] },
      { t: 'Scrivi due lettere, scegli, e sei lì. Una voce che usi spesso entra nel menu da sola.', m: [[600, 'va', 'r1'], [1600, 'clic', 'r1']] }
    ] },
    { id: 'file', t: 'Comincia da un file', g: 'inizio', per: ['studente'], q: 'La prima volta, o quando hai cinque minuti e un PDF.', va: '#corso', scene: [
      { t: 'Scegli un PDF, delle slide o i tuoi appunti.', d: 3200, q: [fas('', [['strade', {}]])], m: [[900, 'clic', 'file']] },
      { t: 'Leggi una pagina. Poi, senza guardare, scrivi che cosa ricordi.', q: [fas('', [['due', { c: [[['pagina', PAG]], [['campo', { t: 'Che cosa ti ricordi?', g: 'r', righe: 3 }]]] }]])], m: [[500, 'va', 'doc'], [1900, 'va', 'r'], [2300, 'scrivi', 'r', 'La membrana separa il dentro dal fuori']] },
      { t: 'Confronta, e tieni quello che conta in una flashcard.', q: [fas('La tua prima flashcard', [sc(['campo', { t: 'Domanda', v: 'Che cosa fa la membrana?' }], ['campo', { t: 'Risposta', v: 'Separa due ambienti' }], ['bot', { t: 'Salva la flashcard', g: 's', pri: 1 }])])], m: [[1700, 'clic', 's']] }
    ] },
    { id: 'esame', t: 'Aggiungere un esame e i moduli', g: 'inizio', per: ['studente'], q: 'All\'inizio, e ogni volta che il piano di studi cambia.', va: '#dafare', pag: ['dafare', 'fatti', 'esame/*', 'argomenti', 'prepara'], scene: [
      { t: 'Scrivi il nome dell\'esame, o carica il piano di studi intero.', q: [fas('Esami da fare', [sc(['campo', { t: 'Nome', g: 'n' }], ['bot', { t: 'Aggiungi un esame', g: 'agg', pri: 1 }]), ['esame', { t: 'Chimica', s: '27 gen', c: CHI, g: 'e', no: 1, n: '0/3 argomenti' }]])], m: [[400, 'clic', 'n'], [800, 'scrivi', 'n', 'Chimica'], [1900, 'clic', 'agg'], [2300, 'mostra', 'e']] },
      { t: 'Se ha più moduli, ognuno ha il suo voto e la sua data.', q: [['testa', { t: 'Chimica' }], fas('Moduli', [['lista', { r: [['Chimica organica', '27 gen', 'm1', 1], ['Laboratorio', '3 feb', 'm2', 1]] }]])], m: [[700, 'mostra', 'm1'], [1500, 'mostra', 'm2']] },
      { t: 'Poi gli argomenti: li scrivi tu, o incolli l\'elenco del programma.', q: [['testa', { t: 'Chimica' }], fas('Argomenti', [['argomenti', { r: [['Alcani', 'a1', 1], ['Alcoli', 'a2', 1], ['Reazioni', 'a3', 1]] }]])], m: [[600, 'mostra', 'a1'], [1200, 'mostra', 'a2'], [1800, 'mostra', 'a3']] }
    ] },
    { id: 'piano', t: 'Piano e appelli', g: 'inizio', per: ['studente', 'phd', 'concorsi'], q: 'Quando hai una data e vuoi sapere che cosa fare oggi.', va: '#piano', pag: ['piano', 'cal', 'organizza', 'esami', 'home', 'home/oggi'], scene: [
      { t: 'Dai una data: il Piano divide gli argomenti nei giorni.', d: 4200, q: [fas('Gennaio', [['cal', { g1: ANIMA, oggi: 5 }]])], m: [[700, 'va', 'd14'], [1800, 'va', 'd6'], [2500, 'va', 'd9'], [3200, 'va', 'd12']] },
      { t: 'Tocca un giorno per vedere che cosa c\'è da fare, o per spostarlo.', q: [fas('Gennaio', [['cal', { g1: ANIMA, oggi: 5, n: 7 }], ['scheda', { g: 'g', no: 1, c: [['testo', { t: 'Anatomia umana: la membrana' }], ['riga', { c: [['bot', { t: 'Inizia', pri: 1 }], ['bot', { t: 'Sposta' }]] }]] }]])], m: [[600, 'clic', 'd7'], [1100, 'classe', 'd7', 'sel'], [1200, 'mostra', 'g']] },
      { t: 'Gli appelli si aggiungono quando escono. Se cambi data, il piano si rifà.', q: [fas('Esami', [['esame', { t: 'Anatomia umana', s: 'tra 12 giorni', c: ANA, p: 40, g: 'e', n: '2/5 argomenti', app: [['14 gen', 'x1'], ['4 feb', 'x2', 1]] }]])], m: [[700, 'va', 'x1'], [1700, 'mostra', 'x2'], [1900, 'va', 'x2']] }
    ] },
    // ---------- studiare e ricordare
    { id: 'leggere', t: 'Leggere e annotare', g: 'studio', q: 'Quando apri un PDF, delle slide o una sbobina.', va: { '': '#corso', curioso: '#miei-percorsi' }, pag: ['corso'], scene: [
      { t: 'Apri un tuo file: si legge qui dentro.', d: 3000, q: [['testa', { t: 'Materiale del corso' }], fas('', [['pagina', Object.assign({ barra: 1 }, PAG)]])], m: [[600, 'va', 'doc']] },
      { t: 'Scegli una frase con il mouse o con il dito: compare la barra.', m: [[500, 'va', 'sel'], [1200, 'classe', 'sel', 'g-sel'], [1700, 'mostra', 'barra']] },
      { t: 'Un colore per evidenziare. Il file originale non cambia.', m: [[500, 'clic', 'ev-giallo'], [1200, 'noclasse', 'sel', 'g-sel'], [1200, 'classe', 'sel', 'hl hl-giallo']] },
      { t: 'Oppure una nota, una flashcard, o «Non l\'ho capito»: lo ritrovi fra i dubbi.', m: [[500, 'va', 'b-nota'], [1500, 'va', 'b-fc'], [2500, 'clic', 'b-dubbio']] }
    ] },
    { id: 'formule', t: 'Formule', g: 'studio', q: 'Per scrivere una frazione o un integrale in una carta o in un appunto.', va: '#flash', scene: [
      { t: 'In una flashcard o in un appunto premi «Formula».', d: 2800, q: [fas('Nuova flashcard', [sc(['campo', { t: 'Domanda', v: 'Che cosa vuol dire la media?' }], ['riga', { c: [['bot', { t: 'Formula', g: 'f', sm: 1 }]] }])])], m: [[900, 'clic', 'f']] },
      { t: 'Componi con i tasti. Sotto vedi subito com\'è.', q: [fas('Formula', [sc(['formule', { f: [['\\bar{x}=', 'p1', 1], ['\\bar{x}=\\frac{1}{n}', 'p2', 1], ['\\bar{x}=\\frac{1}{n}\\sum_{i=1}^{n}x_i', 'p3', 1]] }], ['riga', { c: [['bot', { t: 'Inserisci', g: 'ok', pri: 1 }]] }])])], m: [[500, 'clic', 'k6'], [800, 'mostra', 'p1'], [1500, 'clic', 'k1'], [1900, 'togli', 'p1'], [1900, 'mostra', 'p2'], [2700, 'clic', 'k5'], [3100, 'togli', 'p2'], [3100, 'mostra', 'p3'], [4200, 'clic', 'ok']] },
      { t: 'La formula si vede disegnata nella carta, e resta modificabile.', q: [fas('Flashcard', [['carta', { tg: 'Statistica', q: 'Come si calcola la media?', fa: '\\bar{x}=\\frac{1}{n}\\sum_{i=1}^{n}x_i', su: 1 }]])], m: [[700, 'va', 'ret']] }
    ] },
    { id: 'penna', t: 'Penna', g: 'studio', q: 'Per scrivere a mano su un PDF o su un foglio.', va: '#mano', pag: ['mano'], scene: [
      { t: 'Apri un foglio, o un PDF, e scegli la penna.', d: 2600, q: [fas('Appunti a mano', [['penna', { su: '' }], ['tratti', { r: ['t1', 't2', 't3', 't4', 't5', 't6'] }]])], m: [[700, 'clic', 'p-penna'], [900, 'premi', 'p-penna']] },
      { t: 'Scrivi con la penna, con il dito o con il mouse.', m: [[300, 'va', 'foglio'], [500, 'classe', 't1', 'g-su'], [1500, 'classe', 't2', 'g-su'], [2500, 'classe', 't4', 'g-su'], [3200, 'classe', 't5', 'g-su']] },
      { t: 'Evidenzia, cancella, annulla.', m: [[400, 'clic', 'p-ev'], [500, 'premi', 'p-penna', false], [500, 'premi', 'p-ev'], [1000, 'classe', 't3', 'g-su']] },
      { t: 'Con Selezione cerchi un pezzo e ne fai una flashcard.', m: [[400, 'clic', 'p-sel'], [500, 'premi', 'p-ev', false], [500, 'premi', 'p-sel'], [1000, 'classe', 't6', 'g-su']] }
    ] },
    { id: 'flash', t: 'Flashcard', g: 'studio', q: 'Per ricordare una cosa fra un mese, non solo domani.', va: '#flash', pag: ['flash', 'home/memoria', 'metodo'], scene: [
      { t: 'Una domanda e una risposta, con parole tue.', d: 3500, q: [fas('Nuova flashcard', [sc(['campo', { t: 'Domanda', g: 'd' }], ['campo', { t: 'Risposta', g: 'r' }], ['riga', { c: [['bot', { t: 'Aggiungi', g: 'agg', pri: 1 }]] }])])], m: [[400, 'va', 'd'], [800, 'scrivi', 'd', 'Che cosa fa la membrana?'], [2400, 'va', 'r'], [2700, 'scrivi', 'r', 'Separa due ambienti'], [4400, 'clic', 'agg']] },
      { t: 'Quando torna, prima rispondi a mente. Poi guarda.', q: [fas('Flashcard da ripassare', [sc(['carta', { q: 'Che cosa fa la membrana?', a: 'Separa due ambienti' }], ['giudizi', {}])])], m: [[1700, 'clic', 'mostra'], [2100, 'mostra', 'ret'], [2100, 'togli', 'mostra'], [2100, 'mostra', 'gr']] },
      { t: 'Di\' com\'è andata: la carta torna prima se era difficile, più tardi se la sapevi.', m: [[700, 'va', 'g1'], [1800, 'va', 'g3'], [2600, 'clic', 'g3']] }
    ] },
    { id: 'errori', t: 'Errori e padronanza', g: 'studio', q: 'Per sapere che cosa ripassare prima.', va: '#deboli', pag: ['deboli', 'padronanza'], scene: [
      { t: 'Una risposta sbagliata non si perde: entra nell\'archivio, con quella giusta.', q: [fas('Errori e dubbi', [['errore', { g: 'er', q: 'Dove sta il DNA nella cellula?', s: 'Anatomia umana · aperto', mia: 'Nella membrana', giu: 'Nel nucleo' }]])], m: [[700, 'clic', 'er'], [1100, 'apri', 'erd']] },
      { t: 'Torna qualche giorno dopo. Si chiude con tre risposte giuste, in giorni diversi.', d: 4200, q: [fas('Gennaio', [['cal', { n: 14, oggi: 5, g1: { 5: ['Errore', CHI], 8: ['Ripasso', STA], 12: ['Ripasso', STA], 17: ['Ripasso', STA] } }]])], m: [[500, 'va', 'd5'], [1400, 'va', 'd8'], [2300, 'va', 'd12'], [3200, 'va', 'd17']] },
      { t: 'La Padronanza dice quanto sai ogni argomento, dalle tue risposte. Leggere non basta.', q: [fas('Padronanza', [['padronanza', { r: [['La membrana', 'solido', 'p1'], ['Il nucleo', 'fragile', 'p2'], ['I tessuti', 'costruzione', 'p3'], ['Le ossa', 'inizio', 'p4']] }]])], m: [[700, 'va', 'p1'], [1700, 'va', 'p2']] }
    ] },
    { id: 'sessione', t: 'Sessione guidata', g: 'studio', q: 'Quando ti siedi a studiare e vuoi solo seguire i passi.', va: '#sessione', pag: ['sessione', 'libero'], scene: [
      { t: 'Premi «Comincia»: la Home propone che cosa fare, e dice perché.', d: 3200, q: [fas('Buongiorno', [['oggi', { t: 'Anatomia umana', s: 'È la data più vicina.' }]])], m: [[1200, 'clic', 'inizia']] },
      { t: 'Cinque fasi con il timer: prima ricordi, poi studi, fai una pausa, riprendi, chiudi.', d: 4500, q: [fas('Sessione guidata', [['fasi', { ora: '15:00', i: 0 }], ['testo', { t: 'Ogni fase ti dice che cosa fare.' }]])], m: [[1200, 'classe', 'f0', 'done'], [1200, 'noclasse', 'f0', 'on'], [1200, 'classe', 'f1', 'on'], [1200, 'testo', 'ora', '50:00'], [2400, 'classe', 'f1', 'done'], [2400, 'noclasse', 'f1', 'on'], [2400, 'classe', 'f2', 'on'], [2400, 'testo', 'ora', '10:00'], [3400, 'classe', 'f2', 'done'], [3400, 'noclasse', 'f2', 'on'], [3400, 'classe', 'f3', 'on'], [3400, 'testo', 'ora', '50:00']] },
      { t: 'Alla fine scrivi due flashcard e chiudi. Puoi fermarti quando vuoi: resta tutto.', q: [fas('Fine', [['lista', { r: [['Argomento fatto', 'La membrana', 'l1', 1], ['Due flashcard nuove', 'Tornano fra qualche giorno', 'l2', 1]] }]])], m: [[600, 'mostra', 'l1'], [1500, 'mostra', 'l2']] }
    ] },
    { id: 'orale', t: 'Orale a voce e simulazioni', g: 'studio', q: 'Prima di un esame, per provare a dirlo ad alta voce.', va: '#orale', pag: ['orale'], scene: [
      { t: 'L\'app fa una domanda. Tu rispondi a voce, oppure scrivendo.', q: [fas('Orale a voce', [['orale', { q: 'Parlami della membrana.', v: 'La membrana è il confine della cellula…' }]])], m: [[1300, 'clic', 'parla'], [1800, 'togli', 'parla'], [1800, 'mostra', 'finito']] },
      { t: 'Poi riascolti, rileggi e confronti con la traccia.', m: [[500, 'clic', 'finito'], [1000, 'mostra', 'detto'], [1000, 'scrivi', 'detto', 'La membrana è il confine della cellula…']] },
      { t: 'Scegli tu che cosa è mancato: diventa un errore da ripassare.', q: [fas('La traccia', [sc(['spunta', { t: 'Separa due ambienti', v: 1 }], ['spunta', { t: 'Lascia passare solo alcune sostanze', g: 'k' }], ['bot', { t: 'Metti fra gli errori', g: 'e', pri: 1 }])])], m: [[700, 'va', 'k'], [1900, 'clic', 'e']] }
    ] },
    // ---------- raccogliere e creare
    { id: 'aula', t: 'Sono a lezione', g: 'crea', q: 'In aula, se il docente è d\'accordo.', va: '#aula', pag: ['aula'], scene: [
      { t: 'Registra, e intanto scrivi solo quello che conta.', q: [fas('Sono a lezione', [['aula', { ora: '12:04', r: [['0:40', 'Il tema di oggi: la membrana', 'r1'], ['12:04', '', 'r2', 1]] }]])], m: [[500, 'mostra', 'r2'], [700, 'scrivi', 'r2t', 'Due strati, lo chiede all\'esame'], [2400, 'testo', 'ora', '12:31']] },
      { t: 'Un tocco segna quello che è importante, o che non hai capito.', m: [[700, 'clic', 'imp'], [1100, 'mostra', 'r2k'], [1100, 'classe', 'r2', 'imp']] },
      { t: 'Dopo, tocchi una riga e risenti quel momento.', q: [fas('La cellula', [['aula', { dopo: 1, ora: '0:00', r: [['0:40', 'Il tema di oggi: la membrana', 'r1'], ['12:04', 'Due strati, lo chiede all\'esame', 'r2', 0, 'imp']] }]])], m: [[800, 'clic', 'r2'], [1200, 'classe', 'r2', 'g-luce'], [1200, 'testo', 'ora', '11:59'], [2200, 'testo', 'ora', '12:00'], [3200, 'testo', 'ora', '12:01']] }
    ] },
    { id: 'parole', t: 'Le mie parole e Spiegalo a qualcuno', g: 'crea', q: 'Quando trovi una parola che non conosci, o vuoi capire se hai capito.', va: '#parole', pag: ['parole', 'spiega', 'foglietti'], scene: [
      { t: 'Nel lettore scegli una parola e premi «Non la conosco».', q: [fas('', [['pagina', { t: 'La cellula', a: 'La membrana è', b: 'semipermeabile', c: ': lascia passare solo alcune sostanze.', barra: 1 }]])], m: [[500, 'va', 'sel'], [1000, 'classe', 'sel', 'g-sel'], [1300, 'mostra', 'barra'], [2100, 'clic', 'b-parola']] },
      { t: 'La spieghi con parole tue. Resta con la frase in cui l\'hai trovata.', q: [fas('Le mie parole', [['parola', { p: 'semipermeabile' }]])], m: [[700, 'scrivi', 'mia', 'Che lascia passare qualcosa e qualcosa no']] },
      { t: 'Con «Spiegalo a qualcuno» prepari una lezione e la mandi tu a chi vuoi.', q: [fas('Spiegalo a qualcuno', [['riga', { c: [['bot', { t: 'Prepara una lezione', g: 'p', pri: 1 }]] }], ['lista', { r: [['La membrana, per chi parte da zero', 'Chi la riceve può dirti dove non ha capito', 'l', 1]] }]])], m: [[700, 'clic', 'p'], [1400, 'mostra', 'l']] }
    ] },
    { id: 'schemi', t: 'Schemi', g: 'crea', q: 'Per vedere come si legano le idee.', va: '#schemi', pag: ['schemi'], scene: [
      { t: 'Un clic mette una forma, una freccia le collega.', q: [fas('Schemi', [['schema', {}]])], m: [[400, 'mostra', 'n1'], [1100, 'mostra', 'f1'], [1400, 'mostra', 'n2'], [2100, 'mostra', 'f2'], [2400, 'mostra', 'n3']] },
      { t: 'Poi «Ricostruisci»: l\'app nasconde dei pezzi e li rimetti tu.', q: [fas('Ricostruisci', [['schema', { su: ['n1', 'n2', 'n3', 'f1', 'f2'], vuoti: ['n2', 'n3'] }]])], m: [[1200, 'clic', 'n2r'], [1900, 'testo', 'n2t', 'Membrana'], [2700, 'clic', 'n3r'], [3400, 'testo', 'n3t', 'Nucleo']] }
    ] },
    { id: 'tabelle', t: 'Tabelle', g: 'crea', q: 'Per confrontare, o per fare i conti di un laboratorio.', va: '#tabelle', pag: ['tabelle'], scene: [
      { t: 'Scrivi, o incolla da Excel. Le formule cominciano con =', q: [fas('Tabelle', [['tabella', { f: '', r: [['Prova', 'Misura'], ['Prima', 12], ['Seconda', 14], ['Media', '']] }]])], m: [[500, 'clic', 'cb4'], [800, 'classe', 'cb4', 'tbs tba'], [1100, 'scrivi', 'fx', '=MEDIA(B2:B3)'], [2900, 'testo', 'cb4', '13']] },
      { t: 'Cambi un numero e il conto si aggiorna.', m: [[500, 'clic', 'cb3'], [1100, 'testo', 'cb3', '18'], [1500, 'testo', 'cb4', '15'], [1700, 'va', 'cb4']] },
      { t: 'Da una tabella nascono un grafico, o delle flashcard, riga per riga.', q: [fas('', [['tabella', { r: [['Farmaco', 'Classe'], ['Alfa', 'Prima'], ['Beta', 'Seconda']] }], ['riga', { c: [['bot', { t: 'Flashcard', g: 'f' }], ['bot', { t: 'Grafico' }]] }], ['lista', { r: [['Alfa: classe?', 'Prima', 'l', 1]] }]])], m: [[900, 'clic', 'f'], [1500, 'mostra', 'l']] }
    ] },
    { id: 'chat', t: 'Chat e foglio accanto', g: 'crea', q: 'Quando una cosa non ti torna e vuoi chiederla.', va: '#conversazioni', pag: ['conversazioni'], scene: [
      { t: 'Chiedi all\'IA che hai collegato. Parte solo quando premi tu.', q: [fas('', [['due', { c: [[['chat', { r: [[1, 'Perché la membrana ha due strati?', 'd', 1], [0, 'Perché una parte cerca l\'acqua e l\'altra la evita.', 'a', 1]] }]], [['foglio', { t: 'Nota', no: 1 }]]] }]])], m: [[500, 'mostra', 'd'], [1700, 'mostra', 'a']] },
      { t: 'Accanto apri un foglio tuo e scrivi con parole tue quello che hai capito.', m: [[400, 'mostra', 'fg'], [900, 'va', 'fgt'], [1200, 'scrivi', 'fgt', 'Due strati: fuori l\'acqua, in mezzo no']] },
      { t: 'L\'IA può sbagliare: confronta sempre con il tuo materiale. L\'app funziona anche senza.', d: 3500, m: [[600, 'va', 'a']] }
    ] },
    { id: 'condividi', t: 'Cartelle e Condividi', g: 'crea', q: 'Per ritrovare quello che fai, e per mandarlo a qualcuno.', va: '#profilo/galleria', pag: ['profilo/galleria'], scene: [
      { t: 'Quello che crei finisce in «I miei lavori». Le cartelle le fai tu.', q: [fas('Tutti i miei lavori', [['cartella', { t: 'Da ripassare', r: [['La cellula', 'Schema', 'k1'], ['La media', 'Tabella', 'k2', 1], ['Appunti di lunedì', 'Appunto', 'k3', 1]] }]])], m: [[900, 'mostra', 'k2'], [1700, 'mostra', 'k3']] },
      { t: '«Condividi» è uguale ovunque. Vedi prima che cosa c\'è dentro.', q: [fas('', [['condividi', {}]])], m: [[900, 'va', 'priv']] },
      { t: 'Voti, note private e diario restano fuori, se non li accendi tu.', m: [[500, 'va', 'priv'], [1800, 'clic', 'scarica']] }
    ] },
    // ---------- il resto
    { id: 'ore', t: 'Ore e turni', g: 'resto', per: ['studente', 'phd', 'concorsi'], q: 'Se hai un tirocinio, un lavoro o un corso che si conta a ore.', va: '#tirocinio', pag: ['tirocinio/*'], scene: [
      { t: 'Scegli un turno pronto e tocca i giorni.', q: [fas('Ore e turni', [['turni', { v: [], f: [] }]])], m: [[500, 'clic', 'pronto'], [1300, 'clic', 't12'], [1600, 'mostra', 'u12'], [2200, 'clic', 't14'], [2500, 'mostra', 'u14']] },
      { t: 'Dopo il turno confermi: le ore si sommano da sole.', q: [fas('Ore e turni', [['turni', { v: [12, 14], f: [] }], ['ore', { t: '84 / 150', p: 56 }]])], m: [[700, 'clic', 'u12'], [1100, 'classe', 'u12', 'st-f'], [1300, 'testo', 'oren', '90 / 150'], [1300, 'stile', 'orep', ['width', '60%']]] }
    ] },
    { id: 'tesi', t: 'Tesi e bibliografia', g: 'resto', per: ['studente', 'phd'], q: 'Dalla prima fonte all\'ultima citazione.', va: { '': '#dafare', phd: '#progetti' }, pag: ['tesi/*', 'articoli', 'articoli/siti'], scene: [
      { t: 'Importa le fonti da Zotero o scrivile. Prima di salvare vedi l\'anteprima.', q: [fas('Fonti', [['riga', { c: [['bot', { t: 'Importa', g: 'i', pri: 1 }]] }], ['lista', { r: [['Manuale di esempio', 'Rossi · 2021', 'f1', 1], ['Articolo di esempio', 'Bianchi · 2023', 'f2', 1]] }]])], m: [[600, 'clic', 'i'], [1200, 'mostra', 'f1'], [1800, 'mostra', 'f2']] },
      { t: 'Mentre scrivi, «Cita» mette la fonte nel punto giusto.', q: [fas('Capitolo 1', [['campo', { t: 'Testo', v: 'La membrana separa due ambienti', g: 'x', righe: 3 }], ['riga', { c: [['bot', { t: 'Cita', g: 'c' }]] }]])], m: [[800, 'clic', 'c'], [1500, 'testo', 'x', 'La membrana separa due ambienti (Rossi, 2021)']] },
      { t: 'La bibliografia si compone da sola, nello stile che ti chiedono.', q: [fas('Bibliografia', [['lista', { r: [['Bianchi, B. (2023). Articolo di esempio.', '', 'b1', 1], ['Rossi, A. (2021). Manuale di esempio.', '', 'b2', 1]] }]])], m: [[600, 'mostra', 'b1'], [1100, 'mostra', 'b2']] }
    ] },
    { id: 'progetti', t: 'Progetti', g: 'resto', per: ['phd', 'studente'], q: 'Per una ricerca: una domanda alla volta.', va: { '': '#dafare', phd: '#progetti' }, pag: ['progetti', 'progetto/*', 'dottorato', 'lavori'], scene: [
      { t: 'Scrivi la domanda e che cosa ti aspetti, prima di cominciare.', q: [fas('Diario delle domande', [['progetto', { q: 'La luce cambia la crescita?', e: 'In corso', r: [['Atteso', 'Crescita più rapida', 'r1', 1], ['Trovato', 'Nessuna differenza', 'r2', 1], ['Cosa cambia', 'Provo con più campioni', 'r3', 1]] }]])], m: [[900, 'mostra', 'r1']] },
      { t: 'Poi quello che hai trovato. Anche un risultato negativo resta, e si ritrova.', m: [[600, 'mostra', 'r2'], [900, 'testo', 'esito', 'Negativo'], [1900, 'mostra', 'r3']] }
    ] },
    { id: 'concorsi', t: 'Concorsi', g: 'resto', per: ['concorsi'], q: 'Quando esce un bando.', va: '#concorsi', pag: ['concorsi', 'concorso/*', 'lavori', 'home', 'home/*'], scene: [
      { t: 'Crei il concorso e carichi il bando. L\'app legge date, prove e programma.', q: [fas('Il bando', [['bando', { r: [['Scadenza della domanda', '14 febbraio', 'b1'], ['Prova scritta', '20 marzo', 'b2']] }]])], m: [[700, 'va', 'b1c'], [1700, 'va', 'b2c']] },
      { t: 'Ogni dato lo confermi tu. Solo allora entra nel Piano.', m: [[600, 'clic', 'b1'], [1000, 'testo', 'b1c', 'Confermato'], [1000, 'classe', 'b1c', 'cnst-confermata'], [1900, 'clic', 'b2'], [2300, 'testo', 'b2c', 'Confermato'], [2300, 'classe', 'b2c', 'cnst-confermata']] },
      { t: 'Poi quiz e simulazioni, con i punti del tuo bando. Vale sempre il bando ufficiale.', q: [fas('Simulazione', [sc(['testo', { t: 'Quante sono le prove?' }], ['spunta', { t: 'Una' }], ['spunta', { t: 'Due', gi: 'ok', g: 'due' }]), ['testo', { t: 'Risposta giusta: +1', g: 'p', no: 1 }]])], m: [[800, 'clic', 'due'], [1100, 'spunta', 'ok'], [1600, 'mostra', 'p']] }
    ] },
    { id: 'percorsi', t: 'Percorsi dei curiosi', g: 'resto', per: ['curioso'], q: 'Quando un argomento ti incuriosisce e basta.', va: '#miei-percorsi', pag: ['miei-percorsi', 'percorso/*', 'lavori', 'home', 'home/*', 'scopri'], scene: [
      { t: 'Scrivi che cosa vuoi scoprire.', d: 3000, q: [fas('Percorsi', [['campo', { t: 'Che cosa vuoi scoprire?', g: 'n' }], ['bot', { t: 'Nuovo percorso', g: 'b', pri: 1 }]])], m: [[500, 'scrivi', 'n', 'Perché il cielo è blu'], [2300, 'clic', 'b']] },
      { t: 'Aggiungi le tappe: un video, una pagina, un libro. Niente voti, niente scadenze.', q: [fas('Perché il cielo è blu', [['tappe', { r: [['La luce è fatta di colori', 't1', 1], ['Che cosa fa l\'aria alla luce', 't2', 1], ['Perché il tramonto è rosso', 't3', 1]] }]])], m: [[500, 'mostra', 't1'], [1100, 'mostra', 't2'], [1700, 'mostra', 't3'], [2900, 'va', 't1']] }
    ] },
    { id: 'aspetto', t: 'Aspetto e lettura facile', g: 'resto', q: 'Se leggi meglio con altri colori, o con caratteri più grandi.', va: '#impostazioni/aspetto', pag: ['impostazioni/aspetto'], scene: [
      { t: 'Scegli un aspetto pronto: cambia tutta l\'app, e si torna indietro.', q: [fas('Aspetto', [['aspetto', { su: 'a1' }], ['carta', { q: 'Che cosa fa la membrana?', a: 'Separa due ambienti', su: 1 }]])], m: [[900, 'clic', 'a4'], [1300, 'premi', 'a1', false], [1300, 'premi', 'a4'], [1300, 'tema', 'dark']] },
      { t: 'Poi carattere, spazio fra le righe, e una riga alla volta per chi si perde nel testo.', q: [fas('Lettura facile', [['pagina', PAG]])], m: [[700, 'stile', 'doc', ['font-size', '18px']], [1500, 'stile', 'doc', ['line-height', '2.1']], [2300, 'stile', 'doc', ['letter-spacing', '.04em']]] }
    ] },
    { id: 'sincro', t: 'Sincronizzazione', g: 'resto', se: 'sincro', q: 'Se usi Memoria sul computer e sul telefono.', va: '#impostazioni/telefono', pag: ['impostazioni/telefono'], scene: [
      { t: 'Si accende in Impostazioni, con il tuo Google Drive. I file partono già cifrati.', q: [fas('Sincronizza i tuoi dispositivi', [sc(['testo', { t: 'Spenta' }], ['bot', { t: 'Collega Google', g: 'c', pri: 1 }])])], m: [[1100, 'clic', 'c']] },
      { t: 'Scrivi su carta la frase che ti mostra. Senza la frase nessuno apre i dati, nemmeno noi.', q: [fas('La tua frase', [['lista', { r: [['quercia', '', 'q1', 1], ['lampada', '', 'q2', 1], ['fiume', '', 'q3', 1]] }]])], m: [[500, 'mostra', 'q1'], [1000, 'mostra', 'q2'], [1500, 'mostra', 'q3']] },
      { t: 'Sull\'altro dispositivo scrivi la stessa frase, e ritrovi tutto.', q: [fas('', [['lista', { r: [['Flashcard', 'Sono arrivate', 'a', 1], ['Note', 'Sono arrivate', 'b', 1]] }]])], m: [[700, 'mostra', 'a'], [1300, 'mostra', 'b']] }
    ] },
    { id: 'montagna', t: 'La montagna', g: 'resto', per: ['studente', 'phd', 'curioso'], q: 'Se ti va un po\' di compagnia mentre studi.', va: '#home/mappa', pag: ['home/mappa'], scene: [
      { t: 'Ogni argomento che impari accende una finestra.', d: 4000, q: [fas('', [['monte', { su: ['h0'] }]])], m: [[1200, 'classe', 'h1', 'l3'], [1200, 'noclasse', 'h1', 'l0'], [2400, 'classe', 'j0', 'l3'], [2400, 'noclasse', 'j0', 'l0']] },
      { t: 'Si accende dalla Home e si spegne quando vuoi, in Impostazioni. Lo studio non cambia.', q: [fas('Menu, gioco e movimenti', [sc(['spunta', { t: 'Il gioco è acceso', v: 1, gi: 'g', g: 'gg' }], ['testo', { t: 'Spento, tutto il resto resta uguale.', mut: 1, sm: 1 }])])], m: [[1300, 'clic', 'gg'], [1700, 'spunta', 'g', false]] }
    ] },
    { id: 'deserto', t: 'Il deserto', g: 'resto', per: ['concorsi'], q: 'Se ti va un po\' di compagnia mentre studi.', va: '#home/mappa', pag: ['home/mappa'], scene: [
      { t: 'Ogni argomento che impari accende una finestra.', d: 4000, q: [fas('', [['monte', { su: ['h0'], sabbia: 1 }]])], m: [[1200, 'classe', 'h1', 'l3'], [1200, 'noclasse', 'h1', 'l0'], [2400, 'classe', 'j0', 'l3'], [2400, 'noclasse', 'j0', 'l0']] },
      { t: 'Si accende dalla Home e si spegne quando vuoi, in Impostazioni. Lo studio non cambia.', q: [fas('Menu, gioco e movimenti', [sc(['spunta', { t: 'Il gioco è acceso', v: 1, gi: 'g', g: 'gg' }], ['testo', { t: 'Spento, tutto il resto resta uguale.', mut: 1, sm: 1 }])])], m: [[1300, 'clic', 'gg'], [1700, 'spunta', 'g', false]] }
    ] }
  ];

  /* il video iniziale: sette scene uguali nella forma, con le cose di ogni modalità */
  const CARTA = d => ({ t: 'Leggi, sottolinei, e da una frase nasce una flashcard.', d: 9000, q: [fas('', [['due', { c: [[['pagina', d]], [['carta', { tg: d.tg, q: d.dom, a: d.ris, su: 1, g: 'fc' }]]] }]])], m: [[10, 'togli', 'fc'], [900, 'va', 'sel'], [1700, 'classe', 'sel', 'hl hl-giallo'], [3600, 'mostra', 'fc']] });
  const PROVA = d => [{ t: 'Prima prova tu.', d: 5200, q: [fas('', [sc(['carta', { tg: d.tg, q: d.dom, a: d.ris }], ['giudizi', {}])])], m: [[2400, 'clic', 'mostra'], [2800, 'mostra', 'ret'], [2800, 'togli', 'mostra'], [2800, 'mostra', 'gr'], [4000, 'clic', 'g1']] },
    { t: 'Un errore torna qualche giorno dopo, finché non lo sai.', d: 6000, q: [fas('', [['cal', { n: 14, oggi: 5, g1: { 5: ['Errore', CHI], 7: ['Ripasso', STA], 11: ['Ripasso', STA], 17: ['Ripasso', STA] } }]])], m: [[700, 'va', 'd5'], [2000, 'va', 'd7'], [3300, 'va', 'd11'], [4600, 'va', 'd17']] }];
  const LUCE = s => ({ t: '', l: 'Una finestra si accende sulla montagna.', d: 6500, q: [fas('', [['monte', { su: [], sabbia: s }]])], m: [[2600, 'classe', 'h0', 'l3'], [2600, 'noclasse', 'h0', 'l0']] });
  const RESTO = { t: 'Il resto lo scopri quando ti serve.', d: 4500, q: [['testa', { t: 'Memoria' }], fas('', [['riga', { c: [['bot', { t: '?', g: 'q', pri: 1 }], ['testo', { t: 'Il «?» in alto spiega la pagina in cui sei.' }]] }]])] };
  const MEMB = Object.assign({ tg: 'Anatomia umana', dom: 'Che cosa fa la membrana?', ris: 'Separa due ambienti' }, PAG);
  const BLU = { tg: 'Perché il cielo è blu', dom: 'Perché il cielo è blu?', ris: 'L\'aria sparge di più la luce blu', t: 'La luce', a: 'La luce del sole contiene tutti i colori.', b: 'L\'aria sparge di più la luce blu', c: 'e la vediamo arrivare da ogni parte.' };
  const PROVE = { tg: 'Il mio concorso', dom: 'Chi nomina la commissione?', ris: 'L\'ente che fa il concorso', t: 'La commissione', a: 'Ogni concorso ha una commissione.', b: 'La nomina l\'ente che fa il concorso', c: 'prima delle prove.' };
  const ini = (k, s1, s2, s3, d) => ({ id: 'inizio' + (k === 'studente' ? '' : '-' + k), t: 'Questa è Memoria', g: 'inizio', per: [k], q: 'Un minuto, per capire come gira.', va: '#home', inizio: 1, scene: [Object.assign({ t: 'Questa è Memoria.', d: 7500 }, s1), Object.assign({ d: 7000 }, s2)].concat(s3 || [], CARTA(d), PROVA(d), LUCE(k === 'concorsi'), RESTO) });
  const nas = L => L.map(x => [x[0], Object.assign({}, x[1], { no: 1 })]);
  const INIZI = [
    ini('studente', { q: [['testa', { t: 'Esami' }], fas('', nas(ESAMI))], m: [[900, 'mostra', 'e1'], [1900, 'mostra', 'e2'], [2900, 'mostra', 'e3']] },
      { t: 'Ogni esame ha i suoi argomenti, il suo materiale e la sua data.', q: [['testa', { t: 'Anatomia umana', s: '14 gen' }], fas('Argomenti', [['argomenti', { r: [['La membrana', 'a1', 1, 1], ['Il nucleo', 'a2', 1], ['I tessuti', 'a3', 1]] }]])], m: [[700, 'mostra', 'a1'], [1400, 'mostra', 'a2'], [2100, 'mostra', 'a3']] },
      { t: 'Il Piano divide lo studio nei giorni.', d: 6500, q: [fas('Piano', [['cal', { g1: ANIMA, oggi: 5 }]])], m: [[900, 'va', 'd6'], [1900, 'va', 'd8'], [2900, 'va', 'd11'], [4200, 'va', 'd14']] }, MEMB),
    ini('phd', { q: [['testa', { t: 'Progetti' }], fas('', [['lista', { r: [['La luce cambia la crescita?', 'In corso', 'p1', 1], ['Secondo studio', 'Da cominciare', 'p2', 1]] }]])], m: [[900, 'mostra', 'p1'], [1900, 'mostra', 'p2']] },
      { t: 'Ogni progetto tiene le sue domande, le letture e le scadenze.', q: [['testa', { t: 'Progetti' }], fas('', [['progetto', { q: 'La luce cambia la crescita?', e: 'In corso', r: [['Atteso', 'Crescita più rapida', 'r1', 1], ['Trovato', 'Nessuna differenza', 'r2', 1]] }]])], m: [[900, 'mostra', 'r1'], [2200, 'mostra', 'r2']] },
      { t: 'Il Piano mette nei giorni il lavoro e le scadenze.', d: 6500, q: [fas('Piano', [['cal', { g1: { 6: ['Letture', ANA], 7: ['Progetto', STA], 9: ['Progetto', STA], 12: ['Scrittura', CHI], 15: ['Scadenza', CHI, 1] }, oggi: 5 }]])], m: [[900, 'va', 'd6'], [1900, 'va', 'd9'], [3300, 'va', 'd15']] }, MEMB),
    ini('curioso', { q: [['testa', { t: 'Percorsi' }], fas('', [['lista', { r: [['Perché il cielo è blu', 'Tre tappe', 'p1', 1], ['La storia delle mappe', 'Cinque tappe', 'p2', 1]] }]])], m: [[900, 'mostra', 'p1'], [1900, 'mostra', 'p2']] },
      { t: 'Un percorso è fatto di tappe: un video, una pagina, un libro.', d: 8000, q: [['testa', { t: 'Perché il cielo è blu' }], fas('', [['tappe', { r: [['La luce è fatta di colori', 't1', 1], ['Che cosa fa l\'aria alla luce', 't2', 1], ['Perché il tramonto è rosso', 't3', 1]] }]])], m: [[700, 'mostra', 't1'], [1500, 'mostra', 't2'], [2300, 'mostra', 't3']] },
      { t: 'Niente voti e niente scadenze: vai quando ti va.', d: 6500, q: [fas('Percorsi', [['tappe', { r: [['La luce è fatta di colori', 't1', 0, 1], ['Che cosa fa l\'aria alla luce', 't2']] }]])], m: [[1200, 'va', 't2']] }, BLU),
    ini('concorsi', { q: [['testa', { t: 'Concorsi' }], fas('', [['lista', { r: [['Il mio concorso', 'Domanda entro il 14 febbraio', 'p1', 1]] }]])], m: [[1100, 'mostra', 'p1']] },
      { t: 'Carichi il bando e confermi tu ogni data.', q: [fas('Il bando', [['bando', { r: [['Scadenza della domanda', '14 febbraio', 'b1'], ['Prova scritta', '20 marzo', 'b2']] }]])], m: [[1200, 'clic', 'b1'], [1600, 'testo', 'b1c', 'Confermato'], [1600, 'classe', 'b1c', 'cnst-confermata'], [3000, 'clic', 'b2'], [3400, 'testo', 'b2c', 'Confermato'], [3400, 'classe', 'b2c', 'cnst-confermata']] },
      { t: 'Il Piano divide lo studio nei giorni.', d: 6500, q: [fas('Piano', [['cal', { g1: { 6: ['Diritto', ANA], 7: ['Diritto', ANA], 9: ['Quiz', STA], 11: ['Diritto', ANA], 13: ['Quiz', STA], 16: ['Prova', CHI, 1] }, oggi: 5 }]])], m: [[900, 'va', 'd6'], [1900, 'va', 'd9'], [3300, 'va', 'd16']] }, PROVE)
  ];

  /* pagine senza un video, e perché. «?» lì apre la Guida intera */
  const SENZA = { articoli: 'Letture proposte: si sceglie e si legge.', 'home/novita': 'Si legge e basta: curiosità e notizie.', reel: 'Sono già dei video.', atlante: 'Contenuto da esplorare: si spiega da solo.', meccanismi: 'Contenuto da esplorare: si spiega da solo.', molecole: 'Contenuto da esplorare: si spiega da solo.', bio: 'Contenuto da esplorare: si spiega da solo.', guida: 'È la Guida.' };
  // le pagine dei pacchetti di disciplina: sono contenuto, non comandi da imparare
  for (const p of ['concetti', 'genogramma', 'ordinamento', 'percorsi', 'presa-in-carico', 'procedure', 'psimec', 'rete', 'segnali', 'sviluppo']) SENZA[p] = 'Pagina della disciplina: contenuto da leggere, si spiega da sola.';
  const tutti = VIDEO.concat(INIZI), di = id => tutti.find(v => v.id === id) || null;
  const per = (v, mod) => !v.per || v.per.includes(mod);
  const va = (v, mod) => (typeof v.va === 'string' ? v.va : v.va[mod] || v.va['']);
  const inizio = mod => INIZI.find(v => per(v, mod)) || INIZI[0];
  // il video di una pagina: prima l'indirizzo esatto, poi quello che lo contiene
  function dellaPagina(h, mod, c) {
    const L = VIDEO.filter(v => per(v, mod) && (!v.se || (c && c[v.se]))), p = String(h || 'home'); let m = L.find(v => (v.pag || []).includes(p)); if (m) return m;
    let b = -1; for (const v of L) for (const x of v.pag || []) if (x.endsWith('/*') && (p === x.slice(0, -2) || p.startsWith(x.slice(0, -1))) && x.length > b) { b = x.length; m = v; } return m || null;
  }
  const elenco = (mod, c) => { const L = VIDEO.filter(v => !v.se || (c && c[v.se])), mio = L.filter(v => per(v, mod)); return { miei: [inizio(mod)].concat(mio), altri: L.filter(v => !per(v, mod)) }; };
  return { VIDEO, INIZI, GRUPPI, SENZA, tutti, di, per, va, inizio, dellaPagina, elenco };
});
