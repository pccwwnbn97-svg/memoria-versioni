/* Tutor «Prima provo io»: la chat fa provare prima di spiegare.
   Solo logica, provata in test/tutor.test.js; l'aggancio alla chat è in web/tutorui.js.

   Due modi, sempre visibili sopra il campo della chat:
   - «Prima provo io» (prova): a. chiede che cosa so già (una domanda breve); b. valuta la mia risposta: che cosa è giusto
     e che cosa manca, senza svelarlo; c. un indizio alla volta, dal più vago al più preciso, al massimo tre; d. spiega in modo
     completo con file e pagina; e. chiude con una domanda nuova sullo stesso concetto.
   - «Dimmelo e basta» (diretto): risponde subito, come la chat di prima.
   Guidato parte da «prova», Autonomo da «diretto», Misto lo chiede la prima volta e poi ricorda la scelta.
   Date, traduzioni, sigle, uso dell'app, dove si trova una cosa nel file: risponde e basta, in tutti e due i modi.
   L'IA chiude ogni valutazione con una riga [[esito: giusto|parziale|sbagliato|fuori]] che l'app toglie dal testo. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TUTOR = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const MAX_INDIZI = 3;
  const ESITI = ['giusto', 'parziale', 'sbagliato', 'fuori'];
  const VALORE = { giusto: 1, parziale: 0.5, sbagliato: 0 };
  const SCONTO = 0.25;   // ogni indizio usato toglie un quarto alla prova

  // modo con cui parte la chat: Guidato → prova, Autonomo → diretto, Misto → quello scelto l'ultima volta (null: lo chiedo)
  function modoIniziale(lavoro, salvato) {
    if (lavoro === 'guidato') return 'prova';
    if (lavoro === 'autonomo') return 'diretto';
    return salvato === 'prova' || salvato === 'diretto' ? salvato : null;
  }

  // domande a cui si risponde e basta: date, traduzioni, sigle, uso dell'app, dove si trova una cosa
  const DIRETTE = [
    /\b(quando|in che anno|che giorno|che data|data (di|del|della|dell))\b/i,
    /\b(tradu\w*|come si dice|in inglese|in italiano|in tedesco|in francese|in spagnolo|translate)\b/i,
    /\b(sigla|acronimo|abbreviazione|cosa significa (la sigla|l'acronimo)|per cosa sta|sta per)\b/i,
    /\b[A-Z]{2,6}\b\s*(\?|$)/,
    /\b(come (si )?(fa|faccio|uso|usa|apro|salvo|cambio|aggiungo|tolgo|imposto)|dove (trovo|si trova|sta|si imposta)|in che pagina|a che pagina|quale pagina|in quale (file|slide)|nell'app|di memoria)\b/i
  ];
  function diretta(testo) {
    const t = String(testo || '').trim();
    if (!t) return false;
    return DIRETTE.some(r => r.test(t));
  }

  function nuovo(tema, modo) { return { modo: modo === 'diretto' ? 'diretto' : 'prova', fase: 'chiedi', indizi: 0, tema: String(tema || '').slice(0, 200), svelata: false, tentativi: 0 }; }

  // un passo della conversazione: azione = 'risposta' (scrivo io), 'indizio', 'svela', 'cambia', 'esito' (con l'esito letto)
  function passo(s, azione, esito) {
    const x = Object.assign({}, s);
    if (azione === 'cambia') return nuovo('', s.modo);
    if (s.modo !== 'prova') return x;
    if (azione === 'chiesto') { if (x.fase === 'chiedi') x.fase = 'prima'; }           // l'IA ha chiesto che cosa so: aspetta la mia risposta
    else if (azione === 'spiegato') { if (x.fase === 'spiega') x.fase = 'nuova'; }      // spiegato, con la domanda nuova
    else if (azione === 'risposta') { x.tentativi++; x.fase = x.indizi >= MAX_INDIZI ? 'attesa-risposta' : 'valuta'; }
    else if (azione === 'indizio') { if (x.indizi < MAX_INDIZI && x.fase !== 'spiega') { x.indizi++; x.fase = 'indizio'; } }
    else if (azione === 'svela') { x.fase = 'spiega'; x.svelata = true; }
    else if (azione === 'esito') {
      if (esito === 'giusto') x.fase = 'nuova';                        // confermato e completato: domanda nuova
      else if (esito === 'fuori') x.fase = 'spiega';
      else if (esito === 'parziale' || esito === 'sbagliato') x.fase = x.indizi >= MAX_INDIZI ? 'attesa-risposta' : 'attesa';
    }
    return x;
  }
  const puoIndizio = s => s.modo === 'prova' && s.indizi < MAX_INDIZI && s.fase !== 'spiega' && s.fase !== 'nuova';

  const COMUNI = `Regole di forma: al massimo cinque frasi e una sola domanda per volta. Feedback onesto: niente complimenti automatici; se la risposta è sbagliata dillo con chiarezza e rispetto. Se non sei sicuro o se il materiale dello studente non copre l'argomento, dillo. Nessun rimprovero se chiede la risposta.`;
  const LIVELLO = ['', 'vago: indica solo la direzione', 'medio: nomina il concetto chiave senza la risposta', 'preciso: quasi la risposta, lascia a lui l\'ultimo passo'];

  // istruzioni per la prossima risposta dell'IA, dal modo e dalla fase (si aggiungono alle regole della chat)
  function istruzioni(s, testoUtente) {
    if (!s || s.modo !== 'prova' || diretta(testoUtente)) return s && s.modo === 'prova' ? `\n\nModo «Prima provo io», ma questa è una domanda pratica (data, traduzione, sigla, uso dell'app o dove si trova una cosa): rispondi e basta, in breve. ${COMUNI}` : '';
    const tema = s.tema ? ` L'argomento è «${s.tema}».` : '';
    const esito = 'Chiudi con una riga a parte, esattamente: [[esito: giusto]] oppure [[esito: parziale]] oppure [[esito: sbagliato]] oppure [[esito: fuori]] (fuori = il materiale non copre l\'argomento o non sei sicuro).';
    const f = {
      chiedi: `Modo «Prima provo io».${tema} Non spiegare ancora: chiedi che cosa sa già, con una sola domanda breve.`,
      valuta: `Modo «Prima provo io».${tema} Valuta la sua risposta: di' che cosa è giusto e che cosa manca, senza svelare la parte mancante. Se è giusta e completa, confermalo in una frase, aggiungi solo ciò che completa con file e pagina se li hai, poi fai una domanda nuova sullo stesso concetto. ${esito}`,
      indizio: `Modo «Prima provo io».${tema} Dai l'indizio ${s.indizi} di ${MAX_INDIZI}, ${LIVELLO[s.indizi] || LIVELLO[3]}. Non dare la risposta. Poi aspetta che riprovi.`,
      spiega: `Modo «Prima provo io».${tema} Ora spiega in modo completo, indicando file e pagina del suo materiale se li hai (altrimenti dillo). Poi chiudi con una domanda nuova sullo stesso concetto.`,
      nuova: `Modo «Prima provo io».${tema} Valuta la risposta alla domanda nuova come prima. ${esito}`,
      attesa: `Modo «Prima provo io».${tema} Valuta di nuovo la sua risposta, senza svelare. ${esito}`,
      'attesa-risposta': `Modo «Prima provo io».${tema} Valuta la risposta; gli indizi sono finiti: se manca ancora qualcosa, spiega in modo completo con file e pagina e chiudi con una domanda nuova. ${esito}`
    }[s.fase] || '';
    return `\n\n${f} ${COMUNI}`;
  }

  // l'esito scritto dall'IA: si toglie dal testo e si legge
  function leggiEsito(testo) {
    const t = String(testo || '');
    const m = t.match(/\[\[\s*esito\s*:\s*([a-zà]+)\s*\]\]/i);
    const pulito = t.replace(/\n?\s*\[\[\s*esito\s*:[^\]]*\]\]\s*/gi, '\n').replace(/\n{3,}/g, '\n\n').trim();
    const e = m ? m[1].toLowerCase() : null;
    return { testo: pulito, esito: ESITI.includes(e) ? e : null };
  }

  // quanto vale la prova per la padronanza (fra 0 e 1): meno con gli indizi, zero se la risposta è stata svelata
  function valore(esito, indizi, svelata) {
    if (svelata || !(esito in VALORE)) return svelata ? 0 : null;
    return Math.max(0, VALORE[esito] * (1 - SCONTO * Math.min(MAX_INDIZI, Math.max(0, +indizi || 0))));
  }
  // la risposta va proposta per l'archivio degli errori?
  const daArchiviare = esito => esito === 'sbagliato' || esito === 'parziale';

  // senza IA: «Spiegalo a parole tue», tre domande fisse e autovalutazione
  const SENZA_IA = ['Che cos\'è, in una frase?', 'Come funziona o perché succede?', 'Un esempio, o un errore tipico da evitare?'];
  const AUTO = [['giusto', 'Ho detto tutto'], ['parziale', 'Mi manca qualcosa'], ['sbagliato', 'Non l\'avevo capito']];

  return { MAX_INDIZI, ESITI, VALORE, SCONTO, modoIniziale, diretta, nuovo, passo, puoIndizio, istruzioni, leggiEsito, valore, daArchiviare, SENZA_IA, AUTO };
});
