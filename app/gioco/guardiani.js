/* I Guardiani (PLAN-12, punti 1-3; docs/GIOCO.md, 12). Logica senza pagina: si prova con require.
   - Uno per esame. La famiglia si propone dal nome dell'esame e, se non dice niente, dalla facoltà; si cambia con un clic,
     come il nome (stato del gioco: guardiani { esame: { f, nome } }).
   - Quanto si vede: dall'appello. Senza appello o con un periodo indicativo, solo la sagoma.
   - Maschere: una per l'esame, una per modulo se i moduli hanno appelli separati. Cade solo con l'esame (o il modulo)
     superato davvero e segnato: si calcola dai dati ogni volta, così se l'esito si annulla la maschera torna su.
     Le simulazioni non la toccano.
   - Crepe dorate: una per argomento che è stato Solido, sempre nello stesso punto (dal codice dell'argomento).
     Spessa se è Solido adesso, sottile se lo è stato: non si richiude mai.
   Nessuna IA, nessun dato che esce. */
(function (root, f) { const G = f(); if (typeof module === 'object' && module.exports) module.exports = G; else root.GIOCO_GUARDIANI = G; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const D = /^\d{4}-\d{2}-\d{2}$/;
  // famiglie: nome proposto, di che cosa sono fatti, la frase del documento e quattro frasi nello stesso tono
  const FAMIGLIE = {
    comma: { nome: 'Comma', frasi: ['Leggi bene. Anche la virgola.', 'Una parola diversa cambia tutto.', 'Prima la regola, poi l\'eccezione.', 'Chi lo dice? Dove sta scritto?', 'Rispondi a quello che chiedo, non ad altro.'] },
    radicosta: { nome: 'Radicosta', frasi: ['Ogni cosa è attaccata a un\'altra.', 'Segui il filo fino in fondo.', 'Da dove parte? Dove arriva?', 'Il nome viene dopo. Prima la forma.', 'Se tiri qui, si muove là.'] },
    bullone: { nome: 'Bullone', frasi: ['Se regge, si vede. Se non regge, pure.', 'Rifai il conto. Con calma.', 'Un passaggio saltato pesa.', 'Prima il disegno, poi i numeri.', 'Stringi bene. Poi controlla.'] },
    millefogli: { nome: 'Millefogli', frasi: ['Non l\'ha scritto a caso. Quasi mai.', 'Rileggi la riga prima.', 'Chi parla, qui? E a chi?', 'Ogni pagina ne ricorda un\'altra.', 'Dillo con parole tue.'] },
    bilancino: { nome: 'Bilancino', frasi: ['Ogni cosa costa qualcosa. Anche questa.', 'Che cosa entra? Che cosa esce?', 'Guarda il grafico. Poi guardalo di nuovo.', 'Se sale una cosa, ne scende un\'altra.', 'Fai i conti fino all\'ultima riga.'] },
    ampollo: { nome: 'Ampollo', frasi: ['Se cambia colore, vuol dire qualcosa.', 'Quanto ne metti? Conta.', 'Niente sparisce. Si trasforma.', 'Prima di mescolare, leggi l\'etichetta.', 'Aspetta che si posi. Poi guarda.'] },
    parentesi: { nome: 'Parentesi', frasi: ['Manca qualcosa alla riga sette.', 'Che cosa succede se è vuoto?', 'Un passo alla volta. Nell\'ordine giusto.', 'Funziona? Perché?', 'Ogni cosa aperta va chiusa.'] },
    portaperta: { nome: 'Portaperta', frasi: ['Dimmi. Dall\'inizio.', 'Chi c\'era? Che cosa è successo prima?', 'Ascolta tutta la domanda.', 'Ogni storia ha più di una voce.', 'Siediti. Poi spiegami.'] },
    eco: { nome: 'Eco', frasi: ['Dillo ancora. In un altro modo.', 'Come lo diresti a voce?', 'Una parola sola non basta.', 'Ascolta come suona.', 'Ripeti. Poi cambia una cosa.'] },
    polvere: { nome: 'Polvere', frasi: ['È già successo. Quasi uguale.', 'Prima, che cosa c\'era?', 'Metti le date in fila.', 'Chi l\'ha raccontato? Quando?', 'Ogni cosa ha un prima e un dopo.'] },
    macigno: { nome: 'Macigno', frasi: ['Ho tempo.', 'Non mi sposto per poco.', 'Una cosa alla volta.', 'Torna. Sono qui.', 'Piano. Ma fino in fondo.'] }
  };
  const ORDINE = ['comma', 'radicosta', 'bullone', 'millefogli', 'bilancino', 'ampollo', 'parentesi', 'portaperta', 'eco', 'polvere', 'macigno'];
  // parole che fanno proporre una famiglia (nome dell'esame, poi facoltà). L'ordine conta: «Storia della medicina» è Polvere,
  // «Chimica biologica» è Ampollo, «Psicologia fisiologica» è Portaperta. In italiano e nelle altre lingue dell'app.
  const PAROLE = [
    ['polvere', /\b(stori|histor|geschicht|archeolog|archaeolog|arch[aä]olog|paleograf|medieval|antich)/],
    ['eco', /\b(lingu|inglese|francese|tedesco|spagnolo|portoghese|russo|cinese|arabo|traduz|interpret|mediazione|english|french|german|spanish|language|sprach|idioma|langue|l[ií]ngua)/],
    ['comma', /\b(diritt|giurid|legg[ei]|law|recht|derecho|droit|direito|costituz|penale|procedura civile|processual|amministrativ|giurisprud|jur)/],
    ['portaperta', /\b(servizio social|social|psicolog|psychol|psicol|psychol|educaz|educat|pedagog|p[aä]dagog|sociolog|soziol|formazione|counsel|assistent)/],
    ['ampollo', /\b(chimic|chemi|chem|qu[ií]mic|chimie|biochim|farmaceut|tossicolog)/],
    ['parentesi', /\b(informat|programm|algoritm|algorithm|software|computer|basi di dati|database|reti di calcolat|sistemi operativ|coding|machine learning|intelligenza artificiale)/],
    ['bilancino', /\b(econom|[oö]konom|aziend|finanz|financ|contabil|ragioneria|marketing|bilanci|banc|accounting|business|management|commerc|tribut)/],
    ['radicosta', /\b(anatom|biolog|medic|neuro|fisiolog|physiolog|istolog|histolog|genetic|genetik|patolog|patholog|farmacolog|pharmakolog|clinic|klinik|infermier|nurs|chirurg|surg|embriolog|immunolog|microbiolog|botanic|zoolog|ecolog|veterinar|odontoiat|ostetric)/],
    ['bullone', /\b(ingegn|engineer|ingenier|ing[ée]nier|matemat|mathemat|math|fisic|physi|f[ií]sic|analisi|geometr|meccanic|mechani|statica|costruzion|algebra|calcolo|elettr|electr|termodinam|idraulic|architett|statistic)/],
    ['millefogli', /\b(letter|literat|philolog|filolog|filosof|philosoph|italian|poesia|poetry|latin|greco|griech|retoric|semiotic|teatro|cinema|arte|storia dell'arte)/]
  ];
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  function daParole(testo) {
    const t = ' ' + norm(testo) + ' ';
    for (const [f, re] of PAROLE) if (re.test(t)) return f;
    return '';
  }
  // proposta: prima il nome dell'esame, poi il corso di laurea; altrimenti Macigno
  const proponi = (nomeEsame, corso) => daParole(nomeEsame) || daParole(corso) || 'macigno';
  // la famiglia e il nome di un esame: la scelta salvata, se c'è, altrimenti la proposta
  function di(salvati, k, nomeEsame, corso) {
    const s = (salvati && salvati[k]) || {};
    const f = FAMIGLIE[s.f] ? s.f : proponi(nomeEsame, corso);
    return { f, nome: String(s.nome || '').trim() || FAMIGLIE[f].nome, scelto: !!FAMIGLIE[s.f] };
  }
  // la famiglia dopo questa (il clic «Un altro»)
  const dopo = f => ORDINE[(ORDINE.indexOf(f) + 1) % ORDINE.length];
  // una frase al giorno, sempre la stessa quel giorno (niente caso)
  function frase(f, oggi, k) {
    const F = (FAMIGLIE[f] || FAMIGLIE.macigno).frasi;
    if (!D.test(oggi || '')) return F[0];
    let h = 0; for (const c of String(k || '') + oggi) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return F[h % F.length];
  }
  const giorni = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5);
  /* quanto esce dal buio: 0 solo la sagoma (nessun appello o periodo indicativo), 1 oltre 45 giorni, 2 da 45 a 15,
     3 da 14 a 2, 4 domani, oggi o già passato */
  function luce(appello, oggi) {
    if (!D.test(appello || '') || !D.test(oggi || '')) return 0;
    const n = giorni(oggi, appello);
    return n <= 1 ? 4 : n <= 14 ? 3 : n <= 45 ? 2 : 1;
  }
  /* maschere di un esame: [{ n (modulo o ''), giu }]. e: l'esame del profilo; superato: l'esame è nei superati.
     Moduli con appelli separati (due o più moduli): una maschera per modulo, giù quando il modulo è superato. */
  function maschere(e, superato, MODULI) {
    const M = e && Array.isArray(e.moduli) ? e.moduli.filter(m => m && m.n) : [];
    if (M.length >= 2) {
      const fatto = m => !!(m && (m.sup === true || (MODULI && MODULI.votoNum ? MODULI.votoNum(m.voto) != null : /^(1[89]|2\d|30|30L)$/i.test(String(m.voto || '').trim()))));
      return M.map(m => ({ n: String(m.n), giu: !!superato || fatto(m) }));
    }
    return [{ n: '', giu: !!superato }];
  }
  // un numero fisso da una parola (per il posto delle crepe): sempre lo stesso per lo stesso argomento
  function seme(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; }
  /* crepe: argomenti [{ uid, n, liv: 0-3 adesso }], luceMax { uid: 0-4 } (dallo stato del gioco: 4 = è stato Solido).
     → [{ uid, n, x, y, a (angolo), spessa, aperta }] con x, y fra 0 e 1, sempre gli stessi per lo stesso argomento */
  function crepe(argomenti, luceMax) {
    return (argomenti || []).filter(a => a && a.uid).map(a => {
      const h = seme(a.uid), ora = a.liv === 3, prima = ((luceMax || {})[a.uid] || 0) >= 4;
      return { uid: a.uid, n: a.n, x: 0.18 + ((h & 1023) / 1023) * 0.64, y: 0.22 + (((h >>> 10) & 1023) / 1023) * 0.62, a: ((h >>> 20) & 255) / 255 * Math.PI, spessa: ora, aperta: ora || prima };
    });
  }
  // a che punto sono le crepe: nessun argomento, tutte aperte («Si può andare»), alcune
  function quadro(C) {
    if (!C.length) return 'vuoto';
    return C.every(c => c.aperta) ? 'tutte' : 'alcune';
  }
  function pulisci(x) {
    const o = {};
    for (const [k, v] of Object.entries(x && typeof x === 'object' && !Array.isArray(x) ? x : {})) {
      if (!/^[\w:. -]{1,120}$/.test(k) || !v || typeof v !== 'object') continue;
      const y = {}; if (FAMIGLIE[v.f]) y.f = v.f;
      const n = String(v.nome == null ? '' : v.nome).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 40); if (n) y.nome = n;
      y.mod = +v.mod > 0 ? +v.mod : 0;
      if (y.f || y.nome) o[k] = y;
    }
    return o;
  }
  // due dispositivi: per ogni esame vince la scelta più recente
  function unisci(a, b) {
    const A = pulisci(a), B = pulisci(b);
    for (const [k, v] of Object.entries(B)) if (!A[k] || (v.mod || 0) > (A[k].mod || 0)) A[k] = v;
    return A;
  }
  return { FAMIGLIE, ORDINE, PAROLE, proponi, di, dopo, frase, luce, maschere, crepe, quadro, seme, pulisci, unisci, giorni };
});
