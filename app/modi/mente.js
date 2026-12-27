/* Due pagine sulla mente e sullo sviluppo (gruppo Impara del menu):
   - «Sviluppo»: una barra dell'età con due punti di vista, che si scelgono in cima alla pagina:
     biologia del sistema nervoso (dalla fecondazione all'invecchiamento) e psicologia (dalla nascita
     alla vecchiaia). Cambiando punto di vista l'età resta la stessa, per confrontare cervello e comportamento;
   - «Meccanismi psicologici»: apprendimento, memoria, attenzione, emozioni, decisioni, relazioni,
     con collegamenti alle tavole e al «Connettoma della mente» dell'atlante.
   Le curve sono andamenti qualitativi per orientarsi, non dati misurati: lo dice anche la pagina.
   Attive solo se esistono le viste v-sviluppo e v-psimec (le crea il pacchetto con «pagine» o l'index).
   I vecchi indirizzi #svbio e #svpsi portano a Sviluppo con il punto di vista giusto. */
(function () {
const L = window.LAB;
if (!L) return;
const $ = id => document.getElementById(id);
const H = L.H || (v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'));
const S = L.store ? L.store('lab/mente', () => ({ eta: {}, mec: '', fatte: {}, sv: 'bio', anni: null })) : { data: { eta: {}, mec: '', fatte: {}, sv: 'bio', anni: null }, save() {} };
const W = w => (w - 38) / 52.18; // settimane dal concepimento → anni rispetto alla nascita (nascita = 38 settimane)

/* ---------- barra dell'età: scala a tratti (più spazio ai periodi in cui cambia di più) ---------- */
function scala(anchors) {
  const toY = p => { for (let i = 1; i < anchors.length; i++) { const [p0, y0] = anchors[i - 1], [p1, y1] = anchors[i]; if (p <= p1) return y0 + (y1 - y0) * (p - p0) / (p1 - p0); } return anchors[anchors.length - 1][1]; };
  const toP = y => { for (let i = 1; i < anchors.length; i++) { const [p0, y0] = anchors[i - 1], [p1, y1] = anchors[i]; if (y <= y1) return p0 + (p1 - p0) * (y - y0) / (y1 - y0); } return 1000; };
  return { toY, toP };
}
function fmtEta(y) {
  if (y < 0) { const w = Math.max(0, Math.round(38 + y * 52.18)); return w < 1 ? 'Concepimento' : `Settimana ${w} dal concepimento`; }
  if (y < 1 / 24) return 'Nascita';
  if (y < 2) { const m = Math.max(1, Math.round(y * 12)); return m === 1 ? '1 mese' : `${m} mesi`; }
  const a = Math.floor(y); return `${a} anni`;
}
const smooth = t => (1 - Math.cos(Math.PI * t)) / 2;
function valore(pts, y, sc) {
  const p = sc.toP(y);
  if (y <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    const [y0, v0] = pts[i - 1], [y1, v1] = pts[i];
    if (y <= y1) { const a = sc.toP(y0), b = sc.toP(y1); return v0 + (v1 - v0) * smooth(b > a ? (p - a) / (b - a) : 1); }
  }
  return pts[pts.length - 1][1];
}
const livello = v => v < 0.12 ? 'assente o minima' : v < 0.35 ? 'bassa' : v < 0.6 ? 'media' : v < 0.85 ? 'alta' : 'al massimo';

/* =====================================================================
   1. BIOLOGIA DELLO SVILUPPO
   ===================================================================== */
const BIO = {
  id: 'svbio', titolo: 'Biologia dello sviluppo', sotto: 'Come si costruisce il sistema nervoso, dalla fecondazione all\'invecchiamento. Sposta la barra dell\'età: le curve e le schede sotto cambiano.',
  anchors: [[0, W(0)], [120, W(4)], [260, W(16)], [350, 0], [500, 2], [620, 12], [720, 25], [1000, 95]],
  curve: [
    { n: 'Nascita di neuroni', c: '#e8590c', pts: [[W(4), 0], [W(6), 0.3], [W(10), 1], [W(16), 0.9], [W(24), 0.15], [0, 0.03], [2, 0.01], [95, 0.01]] },
    { n: 'Migrazione', c: '#7048e8', pts: [[W(7), 0], [W(12), 0.5], [W(18), 1], [W(24), 0.6], [W(32), 0.15], [0.5, 0.02], [95, 0]] },
    { n: 'Densità delle sinapsi', c: '#1c7ed6', pts: [[W(16), 0], [W(26), 0.2], [0, 0.45], [0.7, 0.85], [2, 1], [4, 0.95], [10, 0.8], [20, 0.65], [60, 0.6], [95, 0.45]] },
    { n: 'Mielina', c: '#2f9e44', pts: [[W(28), 0], [0, 0.08], [1, 0.35], [2, 0.5], [6, 0.65], [12, 0.75], [20, 0.88], [30, 0.97], [45, 1], [70, 0.82], [95, 0.68]] },
    { n: 'Volume del cervello', c: '#495057', pts: [[W(4), 0], [W(20), 0.05], [0, 0.27], [1, 0.6], [2, 0.78], [6, 0.92], [12, 0.98], [20, 1], [40, 0.99], [60, 0.95], [80, 0.86], [95, 0.8]] }
  ],
  stadi: [
    { da: W(0), a: W(2), t: 'Dalla fecondazione all\'impianto', sintesi: 'Lo zigote si divide (segmentazione) fino a diventare una blastocisti, che si annida nell\'utero tra il sesto e il decimo giorno.',
      sez: [['Che cosa succede', ['Zigote → morula (16-32 cellule) → blastocisti.', 'Massa cellulare interna: diventerà l\'embrione (cellule staminali pluripotenti).', 'Trofoblasto: diventerà la parte fetale della placenta.', 'Impianto nella parete dell\'utero tra il 6° e il 10° giorno.']],
        ['Molecole e concetti', ['Totipotenza (fino a circa 4-8 cellule) e pluripotenza (massa interna).', 'Oct4, Sox2 e Nanog mantengono la pluripotenza.', 'Oct4 e Sox2, insieme a Klf4 e c-Myc, sono i fattori con cui Yamanaka ha riprogrammato cellule adulte in staminali (iPSC): prima nel topo (2006), poi nell\'uomo (2007).']]],
      parole: ['zigote', 'blastocisti', 'pluripotenza', 'impianto'], clinica: 'Molti embrioni con anomalie cromosomiche si fermano qui, spesso prima che la gravidanza sia nota.',
      quiz: { q: 'Da quale parte della blastocisti nasce l\'embrione?', o: ['Trofoblasto', 'Massa cellulare interna', 'Zona pellucida'], g: 1, s: 'La massa cellulare interna; il trofoblasto forma la placenta.' } },
    { da: W(2), a: W(3.5), t: 'Gastrulazione e induzione neurale', sintesi: 'Si formano i tre foglietti embrionali. La notocorda «induce» l\'ectoderma sovrastante a diventare placca neurale.',
      sez: [['Che cosa succede', ['Linea primitiva e gastrulazione: ectoderma, mesoderma, endoderma.', 'La notocorda (mesoderma) si forma lungo la linea mediana.', 'Verso il 18° giorno compaiono la doccia e le pieghe neurali (O\'Rahilly e Müller, embrioni umani).']],
        ['Molecole e concetti', ['Ipotesi di default: l\'ectoderma diventa neurale se nessuno gli dice di diventare epidermide.', 'La BMP spinge verso l\'epidermide; noggin, cordina e follistatina, dall\'organizzatore (Spemann e Mangold), la bloccano.']]],
      parole: ['foglietti embrionali', 'notocorda', 'placca neurale', 'BMP', 'noggin e cordina'], clinica: 'Errori di gastrulazione possono causare gravi malformazioni della linea mediana.',
      quiz: { q: 'Che cosa fanno noggin e cordina nell\'induzione neurale?', o: ['Attivano la BMP', 'Bloccano la BMP', 'Producono acido retinoico'], g: 1, s: 'Bloccano la BMP: senza il suo segnale l\'ectoderma diventa tessuto nervoso.' } },
    { da: W(3.5), a: W(4.5), t: 'Neurulazione: il tubo neurale', sintesi: 'La placca si piega in una doccia che si chiude in un tubo: diventerà encefalo e midollo spinale. Ai lati si stacca la cresta neurale.',
      sez: [['Che cosa succede', ['Pieghe neurali → doccia neurale → tubo neurale.', 'La fusione inizia verso il 22° giorno al confine tra encefalo e midollo; il neuroporo anteriore si chiude verso il 24° giorno, il posteriore verso il 26°; a 4 settimane il tubo è chiuso (embrioni umani).', 'Il canale interno diventerà ventricoli e canale centrale.']],
        ['Cresta neurale', ['Cellule che migrano in tutto il corpo: gangli sensitivi e autonomi, cellule di Schwann, melanociti, midollare del surrene, parte del cranio e del viso.']]],
      parole: ['tubo neurale', 'neuropori', 'cresta neurale'], clinica: 'Difetti di chiusura: anencefalia (anteriore), spina bifida (posteriore). L\'acido folico da prima del concepimento ne riduce il rischio: nello studio randomizzato MRC del 1991 (donne che avevano già avuto una gravidanza colpita, 4 mg al giorno) del 72%. Per tutte le donne che cercano una gravidanza si raccomandano 0,4 mg al giorno.',
      quiz: { q: 'Se il neuroporo posteriore non si chiude si ha…', o: ['Anencefalia', 'Spina bifida', 'Lissencefalia'], g: 1, s: 'Spina bifida; il mancato chiudersi di quello anteriore dà anencefalia.' } },
    { da: W(4.5), a: W(6), t: 'Vescicole e assi del sistema nervoso', sintesi: 'Il tubo si gonfia in tre e poi cinque vescicole. Gradienti di molecole dicono a ogni cellula dove si trova: davanti o dietro, sopra o sotto.',
      sez: [['Vescicole', ['Le tre divisioni principali dell\'encefalo si riconoscono già verso il 20° giorno, a doccia ancora aperta; nei manuali si descrivono tre vescicole primarie nella 4ª settimana: prosencefalo, mesencefalo, rombencefalo.', '5ª settimana: telencefalo e diencefalo; mesencefalo; metencefalo (ponte e cervelletto) e mielencefalo (bulbo).']],
        ['Assi', ['Ventrale: Sonic hedgehog (SHH) da notocorda e placca del pavimento → motoneuroni.', 'Dorsale: BMP e Wnt dalla placca del tetto → neuroni sensitivi.', 'Antero-posteriore: acido retinoico, FGF8 (istmo), geni Hox nei rombomeri.']]],
      parole: ['vescicole', 'SHH', 'geni Hox', 'rombomeri', 'morfogeni'], clinica: 'Oloprosencefalia: i due emisferi non si separano (mutazioni di SHH, ma anche alcol o diabete materno).',
      quiz: { q: 'Quale segnale rende ventrale il tubo neurale?', o: ['SHH', 'BMP', 'Wnt'], g: 0, s: 'Sonic hedgehog dalla notocorda e dalla placca del pavimento.' } },
    { da: W(6), a: W(16), t: 'Neurogenesi', sintesi: 'Nella zona ventricolare le cellule progenitrici si moltiplicano e poi producono neuroni a un ritmo altissimo.',
      sez: [['Che cosa succede', ['Prima divisioni simmetriche (più progenitori), poi asimmetriche (un progenitore + un neurone).', 'La glia radiale è insieme cellula staminale e binario per la migrazione.', 'Nei primati una zona subventricolare esterna molto grande spiega una corteccia più estesa.']],
        ['Numeri', ['Si cita spesso la cifra di 250.000 nuovi neuroni al minuto: è una stima calcolata dividendo il numero di neuroni per la durata della gravidanza (Cowan, 1979), non una misura.', 'Prima nascono i neuroni degli strati profondi, poi quelli superficiali.']]],
      parole: ['zona ventricolare', 'glia radiale', 'divisione asimmetrica'], clinica: 'Microcefalia: troppo pochi neuroni (geni come ASPM e MCPH1, infezione da virus Zika).',
      quiz: { q: 'Quale cellula fa da staminale e da binario per i neuroni?', o: ['Microglia', 'Glia radiale', 'Oligodendrocita'], g: 1, s: 'La glia radiale.' } },
    { da: W(16), a: W(24), t: 'Migrazione', sintesi: 'I neuroni viaggiano fino al loro posto. La corteccia si costruisce dall\'interno verso l\'esterno.',
      sez: [['Due modi di migrare', ['Radiale: i neuroni eccitatori salgono lungo la glia radiale; ogni nuova ondata supera la precedente (inside-out).', 'Tangenziale: gli interneuroni GABAergici arrivano dall\'eminenza gangliare, sotto la corteccia.']],
        ['Molecole', ['La reelina, prodotta dalle cellule di Cajal-Retzius in superficie, dice ai neuroni dove fermarsi.', 'LIS1 e doublecortina (DCX) servono al movimento del nucleo e dei microtubuli.']]],
      parole: ['migrazione radiale', 'inside-out', 'reelina', 'eminenza gangliare'], clinica: 'Lissencefalia (cervello liscio, LIS1, DCX), eterotopie (neuroni fermi a metà strada): epilessia e disabilità intellettiva.',
      quiz: { q: 'Nella corteccia quali neuroni arrivano per primi al loro posto?', o: ['Quelli degli strati superficiali', 'Quelli degli strati profondi', 'Arrivano tutti insieme'], g: 1, s: 'Gli strati profondi: lo sviluppo va dall\'interno verso l\'esterno.' } },
    { da: W(24), a: 0, t: 'Giri, assoni e prime sinapsi', sintesi: 'La corteccia si ripiega in giri e solchi, gli assoni trovano la strada e nascono le prime sinapsi. Molti neuroni in eccesso muoiono.',
      sez: [['Che cosa succede', ['Girificazione: la maggior parte di giri e solchi compare nel terzo trimestre.', 'Il cono di crescita guida l\'assone con segnali attrattivi e repulsivi: netrine, slit/robo, semaforine, efrine.', 'Inizia la sinaptogenesi.']],
        ['Selezione', ['Morte cellulare programmata: in molte popolazioni studiate (soprattutto nel pollo e nei roditori) muore circa la metà dei neuroni prodotti (Oppenheim, 1991).', 'Sopravvivono quelli che ricevono abbastanza neurotrofine dal bersaglio (NGF, scoperto da Rita Levi-Montalcini).']]],
      parole: ['cono di crescita', 'guida assonale', 'apoptosi', 'neurotrofine'], clinica: 'Nascita molto prematura (leucomalacia periventricolare), alcol in gravidanza (disturbi dello spettro feto-alcolico).',
      quiz: { q: 'Chi scoprì il fattore di crescita nervoso (NGF)?', o: ['Rita Levi-Montalcini', 'Santiago Ramón y Cajal', 'Camillo Golgi'], g: 0, s: 'Rita Levi-Montalcini, Nobel nel 1986 con Stanley Cohen.' } },
    { da: 0, a: 1, t: 'Il primo anno', sintesi: 'Nel primo anno il volume del cervello raddoppia (+101%, risonanza magnetica su neonati); il peso quadruplica entro i 3 anni. Le sinapsi aumentano rapidissimamente e l\'esperienza le seleziona.',
      sez: [['Cervello', ['Nella corteccia uditiva il massimo di sinapsi arriva verso i 3 mesi; nella visiva le sinapsi crescono più in fretta tra 2 e 4 mesi e sono al massimo verso gli 8 mesi, poi se ne perde circa il 40% entro gli 11 anni (Huttenlocher, tessuto umano).', 'Mielinizzazione dalle aree sensoriali e motorie verso quelle associative.']],
        ['Periodi critici', ['Visione binoculare: chiudendo un occhio a gattini nelle prime settimane, quell\'occhio perde le sue connessioni in corteccia (Wiesel e Hubel, 1963, nel gatto). Nell\'uomo è la base dell\'ambliopia: per questo una cataratta congenita va operata presto.', 'Suoni del linguaggio: verso i 10-12 mesi i bambini smettono di distinguere i suoni che la propria lingua non usa (Werker e Tees, 1984, bambini).']]],
      parole: ['sinaptogenesi', 'periodo critico', 'plasticità dipendente dall\'esperienza'], clinica: 'Lo screening della vista e dell\'udito alla nascita serve proprio a non perdere i periodi critici.',
      quiz: { q: 'Perché una cataratta congenita va operata presto?', o: ['Per motivi estetici', 'Per non perdere il periodo critico della visione', 'Perché peggiora la mielina'], g: 1, s: 'Senza stimoli visivi nel periodo critico la corteccia perde le connessioni di quell\'occhio.' } },
    { da: 1, a: 6, t: 'Infanzia: crescita e prime potature', sintesi: 'Verso i 6 anni il cervello ha già circa il 90-95% del suo volume massimo. Le sinapsi in eccesso vengono potate: si tiene ciò che si usa.',
      sez: [['Cervello', ['Nella prefrontale (giro frontale medio) il massimo di sinapsi arriva solo dopo i 15 mesi e la potatura continua fino a metà adolescenza; nella corteccia uditiva finisce verso i 12 anni (Huttenlocher e Dabholkar, 1997).', 'Le aree sensoriali vengono potate prima di quelle associative.', 'Cresce la mielina del corpo calloso: i due emisferi collaborano meglio.']],
        ['Plasticità', ['Recupero notevole dopo lesioni precoci: bambini operati di emisferectomia possono recuperare il linguaggio (casi clinici).']]],
      parole: ['potatura sinaptica', 'mielinizzazione', 'corpo calloso'], clinica: 'Disturbi del neurosviluppo (spettro autistico, disabilità intellettiva) diventano riconoscibili in questi anni.',
      quiz: { q: 'Che cos\'è la potatura sinaptica?', o: ['La nascita di nuove sinapsi', 'L\'eliminazione delle sinapsi poco usate', 'La perdita di mielina'], g: 1, s: 'Si eliminano le sinapsi meno usate; la microglia e il complemento partecipano.' } },
    { da: 6, a: 12, t: 'Età scolare', sintesi: 'La sostanza grigia raggiunge il massimo nelle aree frontali e parietali verso gli 11-12 anni, prima nelle ragazze, poi inizia ad assottigliarsi.',
      sez: [['Cervello', ['Crescono i fasci di sostanza bianca che collegano aree lontane (fascicolo arcuato, longitudinale superiore).', 'La velocità di trasmissione aumenta con la mielina: pensiero più rapido.']],
        ['Che cosa cambia', ['Memoria di lavoro e attenzione migliorano anno dopo anno, insieme alla rete frontoparietale.']]],
      parole: ['sostanza grigia', 'sostanza bianca', 'rete frontoparietale'], clinica: 'Disturbi specifici dell\'apprendimento (dislessia) e ADHD vengono spesso riconosciuti a scuola.',
      quiz: { q: 'Che cosa rende il pensiero più veloce durante l\'infanzia?', o: ['Più neuroni', 'Più mielina', 'Più liquor'], g: 1, s: 'La mielina aumenta la velocità di conduzione.' } },
    { da: 12, a: 20, t: 'Adolescenza', sintesi: 'Secondo il modello del doppio sistema (studi di risonanza e di comportamento su adolescenti) la ricompensa matura prima del controllo prefrontale: più ricerca di novità e di rischio, soprattutto davanti ai coetanei.',
      sez: [['Cervello', ['Potatura nella prefrontale e corteccia più sottile; la sostanza bianca continua a crescere.', 'Striato ventrale molto reattivo alla ricompensa; prefrontale ancora in costruzione (modello del doppio sistema).', 'Gli ormoni della pubertà rimodellano amigdala e ippocampo.', 'Il ritmo circadiano si sposta più tardi: sonno e risveglio più tardivi.']],
        ['Che cosa significa', ['Più sensibilità alle ricompense e al giudizio dei pari; grande capacità di imparare.']]],
      parole: ['doppio sistema', 'striato ventrale', 'pubertà', 'ritmo circadiano'], clinica: 'In un grande campione statunitense metà dei disturbi mentali era comparsa entro i 14 anni e tre quarti entro i 24 (Kessler, 2005): ansia, depressione, disturbi alimentari, uso di sostanze; la schizofrenia esordisce soprattutto a fine adolescenza.',
      quiz: { q: 'Secondo il modello del doppio sistema, in adolescenza…', o: ['la prefrontale matura prima della ricompensa', 'la ricompensa matura prima del controllo prefrontale', 'maturano insieme'], g: 1, s: 'Il sistema della ricompensa è maturo prima del controllo prefrontale.' } },
    { da: 20, a: 30, t: 'Il cervello adulto si completa', sintesi: 'La sostanza bianca continua a maturare oltre i 20 anni: i fasci tra lobo frontale e temporale sono gli ultimi. La plasticità continua per tutta la vita.',
      sez: [['Cervello', ['L\'integrità della sostanza bianca raggiunge il massimo tra i 20 e i 42 anni, a seconda del fascio: corpo calloso e fornice prima, cingolo, uncinato e longitudinale superiore dopo (Lebel, 2012, 403 persone).', 'Neurogenesi adulta nel giro dentato: dimostrata nei roditori; nell\'uomo adulto è discussa (nel 2018 uno studio non l\'ha trovata, un altro sì).']]],
      parole: ['maturazione prefrontale', 'neurogenesi adulta', 'plasticità'], clinica: 'Le sostanze (alcol, cannabis ad alte dosi) hanno più effetti su un cervello che sta ancora maturando.',
      quiz: { q: 'Quando raggiunge il massimo l\'integrità della sostanza bianca?', o: ['verso i 12 anni', 'tra i 20 e i 42 anni', 'dopo i 60 anni'], g: 1, s: 'Tra i 20 e i 42 anni, a seconda del fascio.' } },
    { da: 30, a: 60, t: 'Età adulta', sintesi: 'Il volume resta stabile a lungo, poi inizia un calo lento. Istruzione, lavoro e relazioni costruiscono la riserva cognitiva.',
      sez: [['Cervello', ['Dai 45-50 anni il peso del cervello comincia a diminuire lentamente (Dekaban, 1978, oltre 4.700 autopsie).', 'Cala prima la prefrontale; la corteccia sensoriale resta più stabile.']],
        ['Riserva cognitiva', ['Persone con lo stesso danno cerebrale possono avere sintomi diversi: chi ha più «riserva» compensa più a lungo.']]],
      parole: ['riserva cognitiva', 'sostanza bianca'], clinica: 'Pressione alta, diabete, fumo, sedentarietà, perdita dell\'udito non corretta e isolamento sociale in età adulta aumentano il rischio di demenza.',
      quiz: { q: 'Che cos\'è la riserva cognitiva?', o: ['Il numero di neuroni alla nascita', 'La capacità di compensare un danno grazie a esperienze e istruzione', 'Una zona del cervello'], g: 1, s: 'È la capacità di compensare un danno, costruita con istruzione, lavoro e attività.' } },
    { da: 60, a: 96, t: 'Invecchiamento', sintesi: 'Il cervello perde volume, soprattutto prefrontale e ippocampo, e più sinapsi che neuroni. Spesso compensa usando aree in più.',
      sez: [['Cervello', ['Il calo accelera con l\'età: dopo gli 86 anni il peso medio è circa l\'11% più basso del massimo raggiunto verso i 19 anni (Dekaban, 1978).', 'Lesioni della sostanza bianca legate ai piccoli vasi.', 'Compensazione: negli anziani compiti svolti da un emisfero ne coinvolgono spesso due (modello HAROLD, Cabeza).']],
        ['Che cosa protegge', ['Attività fisica, sonno, relazioni, stimoli cognitivi, controllo di pressione e udito. Secondo la Lancet Commission del 2024 quasi la metà dei casi di demenza (circa il 45%) è attribuibile a 14 fattori modificabili: è una stima calcolata su studi di popolazione, non un esperimento.']]],
      parole: ['atrofia', 'compensazione', 'neurodegenerazione'], clinica: 'Alzheimer, Parkinson, demenza vascolare, ictus. Dimenticanze che interferiscono con la vita di tutti i giorni vanno valutate.',
      quiz: { q: 'Con l\'invecchiamento normale si perdono soprattutto…', o: ['neuroni in tutta la corteccia', 'sinapsi e sostanza bianca', 'cellule gliali'], g: 1, s: 'Più sinapsi e sostanza bianca che neuroni.' } }
  ]
};

/* =====================================================================
   2. PSICOLOGIA DELLO SVILUPPO
   ===================================================================== */
const PSI = {
  id: 'svpsi', titolo: 'Psicologia dello sviluppo', sotto: 'Come cambiano pensiero, linguaggio, emozioni e relazioni dalla nascita alla vecchiaia. Sposta la barra dell\'età: le schede sotto cambiano. Le età sono medie: tra un bambino e l\'altro le differenze sono ampie e normali.',
  anchors: [[0, 0], [150, 1], [300, 4], [420, 8], [560, 14], [680, 20], [800, 40], [1000, 95]],
  curve: [
    { n: 'Intelligenza fluida', c: '#1c7ed6', pts: [[0, 0.05], [6, 0.4], [12, 0.7], [20, 0.97], [25, 1], [40, 0.88], [60, 0.72], [75, 0.55], [95, 0.38]] },
    { n: 'Intelligenza cristallizzata', c: '#e8590c', pts: [[0, 0.02], [6, 0.2], [12, 0.4], [20, 0.6], [40, 0.85], [60, 0.95], [70, 0.93], [80, 0.85], [95, 0.7]] },
    { n: 'Funzioni esecutive', c: '#7048e8', pts: [[0, 0.02], [3, 0.15], [6, 0.4], [12, 0.65], [18, 0.8], [25, 0.95], [30, 1], [50, 0.88], [70, 0.68], [95, 0.45]] },
    { n: 'Regolazione delle emozioni', c: '#2f9e44', pts: [[0, 0.05], [3, 0.25], [6, 0.45], [12, 0.55], [15, 0.5], [20, 0.65], [40, 0.8], [70, 0.92], [95, 0.85]] }
  ],
  stadi: [
    { da: 0, a: 0.25, t: 'Neonato', sintesi: 'Riflessi, preferenza per i volti e per la voce della madre: il neonato è già pronto a imparare dalle persone.',
      sez: [['Pensiero', ['Piaget, stadio sensomotorio: riflessi e prime reazioni circolari primarie (ripetere un\'azione sul proprio corpo, come succhiarsi il pollice).', 'Vede bene a 20-30 cm, la distanza del viso di chi lo tiene in braccio.']],
        ['Relazioni ed emozioni', ['Sorriso sociale verso le 6-8 settimane.', 'Bowlby: fase di pre-attaccamento, segnali (pianto, sguardo) che avvicinano l\'adulto.']],
        ['Linguaggio e corpo', ['Pianto differenziato, vocalizzi («cooing») verso i 2 mesi.', 'Riflessi di suzione, prensione, Moro; comincia a tenere su la testa.']],
        ['Teorie', ['Erikson: fiducia o sfiducia (primo anno e mezzo).']]],
      parole: ['riflessi', 'sensomotorio', 'sorriso sociale', 'fiducia di base'],
      quiz: { q: 'Verso quando compare il sorriso sociale?', o: ['Alla nascita', '6-8 settimane', '6 mesi'], g: 1, s: 'Verso le 6-8 settimane.' } },
    { da: 0.25, a: 0.67, t: 'Lattante', sintesi: 'Esplora il mondo con mani e bocca, inizia la lallazione e riconosce le persone familiari.',
      sez: [['Pensiero', ['Reazioni circolari secondarie: ripete azioni che hanno effetti sul mondo (scuotere un sonaglio).']],
        ['Relazioni ed emozioni', ['Emozioni di base riconoscibili: gioia, rabbia, paura, tristezza.', 'Temperamento (Thomas e Chess): facile, difficile, lento a scaldarsi.']],
        ['Linguaggio e corpo', ['Lallazione canonica («ba-ba-ba») verso i 6-7 mesi.', 'Sta seduto da solo verso i 6 mesi.']]],
      parole: ['reazioni circolari secondarie', 'lallazione', 'temperamento'],
      quiz: { q: 'Che cos\'è la lallazione canonica?', o: ['Il primo pianto', 'Sillabe ripetute come «ba-ba»', 'Le prime parole'], g: 1, s: 'Sillabe consonante-vocale ripetute, verso i 6-7 mesi.' } },
    { da: 0.67, a: 1, t: 'Verso il primo compleanno', sintesi: 'L\'oggetto esiste anche quando non si vede, compare la paura dell\'estraneo e il bambino condivide l\'attenzione indicando.',
      sez: [['Pensiero', ['Permanenza dell\'oggetto: cerca un oggetto nascosto (con l\'errore «A non B» verso gli 8-12 mesi).']],
        ['Relazioni ed emozioni', ['Angoscia dell\'estraneo verso gli 8 mesi e protesta alla separazione: attaccamento specifico.', 'Attenzione condivisa e gesto di indicare (9-12 mesi).', 'Ainsworth, Strange Situation: attaccamento sicuro, insicuro-evitante, insicuro-ambivalente; Main aggiunge il disorganizzato.']],
        ['Linguaggio e corpo', ['Prime parole verso i 12 mesi.', 'Gattona, si alza, primi passi intorno all\'anno.']]],
      parole: ['permanenza dell\'oggetto', 'angoscia dell\'estraneo', 'attenzione condivisa', 'Strange Situation'],
      segnali: 'Nessun gesto di indicare o di saluto verso i 12 mesi è un motivo per parlarne con il pediatra.',
      quiz: { q: 'Nella Strange Situation, il bambino con attaccamento sicuro…', o: ['ignora la madre al ritorno', 'protesta alla separazione e si consola al ritorno', 'resta inconsolabile al ritorno'], g: 1, s: 'Protesta alla separazione, si consola e torna a esplorare quando la madre torna.' } },
    { da: 1, a: 2, t: 'Primi passi e prime parole', sintesi: 'Arrivano la rappresentazione mentale, l\'esplosione del vocabolario e la consapevolezza di sé.',
      sez: [['Pensiero', ['Reazioni circolari terziarie: sperimenta variando le azioni.', 'Verso i 18-24 mesi: rappresentazione mentale, imitazione differita, inizio del gioco simbolico.']],
        ['Relazioni ed emozioni', ['Si riconosce allo specchio verso i 18 mesi (test della macchia).', 'Emozioni autoconsapevoli: imbarazzo, orgoglio.', 'Erikson: autonomia o vergogna e dubbio.']],
        ['Linguaggio e corpo', ['Esplosione del vocabolario dopo le prime 50 parole circa (18 mesi).', 'Frasi di due parole verso i 24 mesi.', 'Cammina con sicurezza, corre.']]],
      parole: ['rappresentazione', 'esplosione del vocabolario', 'autoriconoscimento'],
      segnali: 'Nessuna parola a 16 mesi, nessuna frase di due parole a 24 mesi o perdita di abilità già acquisite vanno valutate (per esempio per lo spettro autistico).',
      quiz: { q: 'Verso quando un bambino si riconosce allo specchio?', o: ['6 mesi', '18 mesi', '4 anni'], g: 1, s: 'Verso i 18 mesi (test della macchia rossa sul naso).' } },
    { da: 2, a: 4, t: 'Prima infanzia', sintesi: 'Pensiero simbolico ma egocentrico: gioca a far finta, parla tantissimo e fa fatica a mettersi nei panni degli altri.',
      sez: [['Pensiero', ['Piaget, stadio preoperatorio: gioco simbolico, animismo, centrazione, egocentrismo (compito delle tre montagne).', 'Vygotskij: zona di sviluppo prossimale, ciò che si fa con un aiuto oggi si fa da soli domani; linguaggio privato.']],
        ['Relazioni ed emozioni', ['Dal gioco parallelo al gioco associativo.', 'Capricci: regola le emozioni con l\'aiuto dell\'adulto.']],
        ['Linguaggio', ['Grammatica in rapida crescita, ipergeneralizzazioni («aprito» invece di «aperto»): segno che sta imparando regole.']]],
      parole: ['preoperatorio', 'egocentrismo', 'zona di sviluppo prossimale', 'gioco simbolico'],
      quiz: { q: 'Perché un bambino dice «aprito»?', o: ['Perché non ha sentito la parola giusta', 'Perché applica una regola anche dove non vale', 'Per un disturbo del linguaggio'], g: 1, s: 'È un\'ipergeneralizzazione: ha imparato la regola dei participi.' } },
    { da: 4, a: 6, t: 'Età prescolare', sintesi: 'Capisce che gli altri possono credere cose false: nasce la teoria della mente. Crescono autocontrollo e funzioni esecutive.',
      sez: [['Pensiero', ['Teoria della mente: supera il compito della falsa credenza verso i 4 anni (Wimmer e Perner, 1983, con la storia di Maxi; la versione di Sally e Anne è di Baron-Cohen, Leslie e Frith, 1985).', 'Funzioni esecutive: inibizione, memoria di lavoro e flessibilità migliorano molto.']],
        ['Relazioni ed emozioni', ['Ritardo della gratificazione (test del marshmallow, Mischel). Uno studio di replica più ampio (Watts, 2018) ha trovato un legame con il successo futuro molto più debole dell\'originale.', 'Erikson: iniziativa o senso di colpa.', 'Identità di genere stabile.']],
        ['Morale', ['Kohlberg, livello preconvenzionale: giusto è ciò che evita la punizione o porta un vantaggio.']]],
      parole: ['teoria della mente', 'falsa credenza', 'funzioni esecutive'],
      quiz: { q: 'Il compito di Sally e Anne misura…', o: ['la memoria', 'la teoria della mente', 'la conservazione'], g: 1, s: 'La comprensione della falsa credenza, cioè la teoria della mente (Baron-Cohen, Leslie e Frith, 1985).' } },
    { da: 6, a: 11, t: 'Età scolare', sintesi: 'Pensiero logico sul concreto, strategie per ricordare, amicizie basate sulla fiducia.',
      sez: [['Pensiero', ['Piaget, operatorio concreto: conservazione (stessa acqua in un bicchiere più alto), classificazione, seriazione, reversibilità.', 'Strategie di memoria (ripetere, organizzare) e metacognizione: sapere come si impara.']],
        ['Relazioni ed emozioni', ['Erikson: industriosità o inferiorità.', 'Autostima più articolata (scuola, sport, amici); confronto sociale.']],
        ['Morale', ['Kohlberg, livello convenzionale: approvazione degli altri, rispetto delle regole.']]],
      parole: ['conservazione', 'operatorio concreto', 'metacognizione', 'industriosità'],
      segnali: 'Difficoltà persistenti a leggere, scrivere o fare calcoli nonostante l\'impegno: si può trattare di un disturbo specifico dell\'apprendimento.',
      quiz: { q: 'Un bambino capisce che l\'acqua versata in un bicchiere più alto è la stessa: ha acquisito…', o: ['la permanenza dell\'oggetto', 'la conservazione', 'la teoria della mente'], g: 1, s: 'La conservazione, tipica dello stadio operatorio concreto.' } },
    { da: 11, a: 18, t: 'Adolescenza', sintesi: 'Pensiero astratto, ricerca dell\'identità, grande peso dei coetanei e del rischio.',
      sez: [['Pensiero', ['Piaget, operatorio formale: ipotesi, ragionamento astratto e deduttivo (non tutti lo raggiungono in ogni campo).', 'Egocentrismo adolescenziale (Elkind): pubblico immaginario e favola personale.']],
        ['Identità', ['Erikson: identità o confusione dei ruoli.', 'Marcia: diffusione, blocco (preclusione), moratoria, identità raggiunta.']],
        ['Relazioni ed emozioni', ['Il gruppo dei pari aumenta la ricerca del rischio (Steinberg).', 'Emozioni più intense, regolazione ancora in costruzione.']]],
      parole: ['operatorio formale', 'identità', 'stati dell\'identità', 'pubblico immaginario'],
      segnali: 'Ritiro, cambi duraturi di sonno e alimentazione, autolesionismo: chiedere aiuto presto fa la differenza.',
      quiz: { q: 'Secondo Marcia, chi esplora alternative senza essersi ancora impegnato è in…', o: ['preclusione', 'moratoria', 'diffusione'], g: 1, s: 'Moratoria: esplorazione senza impegno.' } },
    { da: 18, a: 25, t: 'Adultità emergente', sintesi: 'Tra adolescenza ed età adulta: esplorazione dell\'identità, instabilità e tante possibilità (Arnett).',
      sez: [['Pensiero', ['Pensiero post-formale: si accetta che le risposte dipendano dal contesto; il ragionamento diventa più dialettico.', 'Velocità di elaborazione e intelligenza fluida vicine al massimo.']],
        ['Relazioni', ['Erikson: intimità o isolamento.', 'Arnett: esplorazione dell\'identità, instabilità, attenzione a sé, sentirsi «a metà», possibilità.']]],
      parole: ['adultità emergente', 'pensiero post-formale', 'intimità'],
      quiz: { q: 'Chi ha proposto il concetto di adultità emergente?', o: ['Erikson', 'Arnett', 'Piaget'], g: 1, s: 'Jeffrey Arnett, nel 2000.' } },
    { da: 25, a: 40, t: 'Giovane adulto', sintesi: 'Relazioni stabili, lavoro, spesso figli. L\'intelligenza fluida comincia lentamente a calare, quella cristallizzata cresce.',
      sez: [['Relazioni', ['L\'attaccamento infantile si riflette in quello romantico adulto (Hazan e Shaver): sicuro, ansioso, evitante.', 'Diventare genitori cambia ruoli, sonno e priorità.']],
        ['Pensiero', ['Intelligenza fluida (risolvere problemi nuovi) e cristallizzata (conoscenze) seguono strade diverse (Cattell e Horn).']]],
      parole: ['attaccamento adulto', 'intelligenza fluida', 'intelligenza cristallizzata'],
      quiz: { q: 'Quale intelligenza cresce di più in età adulta?', o: ['Fluida', 'Cristallizzata', 'Nessuna'], g: 1, s: 'La cristallizzata: conoscenze e vocabolario.' } },
    { da: 40, a: 65, t: 'Mezza età', sintesi: 'Si diventa esperti; la preoccupazione si sposta su ciò che si lascia alle generazioni successive.',
      sez: [['Pensiero', ['Studio longitudinale di Seattle (Schaie): molte abilità restano stabili fino a 60 anni circa.', 'Competenza (expertise): l\'esperienza compensa la minore velocità.']],
        ['Identità', ['Erikson: generatività o stagnazione.', 'La «crisi di mezza età» è molto meno frequente di quanto si creda.']]],
      parole: ['generatività', 'expertise', 'studi longitudinali'],
      quiz: { q: 'Il compito di questa fase secondo Erikson è…', o: ['identità', 'generatività', 'integrità'], g: 1, s: 'Generatività o stagnazione.' } },
    { da: 65, a: 96, t: 'Terza e quarta età', sintesi: 'Più lenta la mente, più ricca la conoscenza. Relazioni meno numerose ma più significative ed emozioni spesso più positive.',
      sez: [['Pensiero', ['Calano velocità di elaborazione, memoria di lavoro ed episodica; restano memoria semantica e procedurale.', 'Baltes, modello SOC: selezione, ottimizzazione e compensazione.']],
        ['Emozioni e relazioni', ['Carstensen, teoria della selettività socioemotiva: con un orizzonte di tempo più breve si scelgono relazioni significative; effetto positività.', 'Erikson: integrità o disperazione.']]],
      parole: ['selettività socioemotiva', 'effetto positività', 'SOC', 'integrità'],
      segnali: 'Dimenticanze che interferiscono con la vita di tutti i giorni o disorientamento vanno valutati (deterioramento cognitivo lieve, demenza). Anche la depressione nell\'anziano è spesso non riconosciuta.',
      quiz: { q: 'Secondo Carstensen, invecchiando le persone…', o: ['cercano più conoscenze nuove', 'scelgono relazioni emotivamente significative', 'diventano più ansiose'], g: 1, s: 'Con un orizzonte temporale più breve si privilegiano relazioni significative.' } }
  ]
};


/* =====================================================================
   DA DOVE VENGONO I DATI: per ogni fase e meccanismo, su chi è stato studiato e la fonte.
   pm: PMID verificato su PubMed (link), altrimenti solo la citazione (libri, riviste non indicizzate).
   Tipi: uomo, topo, ratto, scimmia, gatto, cane, pollo, rana, stima (calcolo o modello), manuale (sintesi didattica).
   ===================================================================== */
const SP = { uomo: 'Uomo', topo: 'Topo', ratto: 'Ratto', scimmia: 'Scimmia', gatto: 'Gatto', cane: 'Cane', pollo: 'Pollo', rana: 'Rana e tritone', stima: 'Stima o modello', manuale: 'Manuale' };
const PROVE = {
  'Dalla fecondazione all\'impianto': [['Fasi e tempi dello sviluppo precoce', 'manuale', 'Manuali di embriologia umana'], ['Riprogrammazione con Oct4, Sox2, Klf4, c-Myc', 'topo', 'Takahashi e Yamanaka, Cell 2006'], ['La stessa riprogrammazione in cellule umane', 'uomo', 'Takahashi et al., Cell 2007']],
  'Gastrulazione e induzione neurale': [['Comparsa di doccia e pieghe neurali verso il 18° giorno', 'uomo', 'O\'Rahilly e Müller 1994', '8005032'], ['L\'organizzatore induce il sistema nervoso', 'rana', 'Spemann e Mangold 1924 (tritone)'], ['Noggin, cordina e blocco della BMP', 'rana', 'Studi su Xenopus, anni Novanta']],
  'Neurulazione: il tubo neurale': [['Tempi di chiusura dei neuropori (24 e 26 giorni)', 'uomo', 'O\'Rahilly e Müller 1994', '8005032'], ['Acido folico: −72% dei difetti del tubo neurale', 'uomo', 'MRC Vitamin Study 1991, studio randomizzato', '1677062']],
  'Vescicole e assi del sistema nervoso': [['Tre divisioni dell\'encefalo verso il 20° giorno', 'uomo', 'O\'Rahilly e Müller 1994', '8005032'], ['Ruolo di SHH, BMP, Wnt, Hox nella formazione degli assi', 'pollo', 'Esperimenti su pollo e topo'], ['Vescicole primarie e secondarie', 'manuale', 'Manuali di embriologia']],
  'Neurogenesi': [['250.000 neuroni al minuto', 'stima', 'Cowan, Scientific American 1979: calcolo, non misura'], ['Glia radiale come progenitore', 'ratto', 'Studi su embrioni di roditore'], ['Zona subventricolare esterna nei primati', 'uomo', 'Tessuto fetale umano']],
  'Migrazione': [['Costruzione dall\'interno verso l\'esterno', 'scimmia', 'Rakic 1974 (scimmia); Angevine e Sidman 1961 (topo)'], ['Reelina', 'topo', 'Topo mutante «reeler»'], ['Lissencefalia da LIS1 e DCX', 'uomo', 'Genetica clinica']],
  'Giri, assoni e prime sinapsi': [['Muore circa la metà dei neuroni prodotti', 'pollo', 'Oppenheim 1991, revisione (pollo e roditori)', '2031577'], ['Scoperta dell\'NGF', 'pollo', 'Levi-Montalcini, embrioni di pollo']],
  'Il primo anno': [['Volume del cervello +101% nel primo anno', 'uomo', 'Knickmeyer 2008, risonanza su 98 bambini', '19020011'], ['Peso quadruplicato nei primi 3 anni', 'uomo', 'Dekaban 1978, autopsie', '727739'], ['Sinapsi della corteccia visiva: picco a 8 mesi, −40% entro 11 anni', 'uomo', 'Huttenlocher e de Courten 1987, tessuto umano', '3583840'], ['Periodo critico della visione binoculare', 'gatto', 'Wiesel e Hubel 1963, gattini', '14084161'], ['Perdita dei suoni non nativi a 10-12 mesi', 'uomo', 'Werker e Tees 1984, Infant Behavior and Development']],
  'Infanzia: crescita e prime potature': [['Picco delle sinapsi prefrontali dopo i 15 mesi', 'uomo', 'Huttenlocher e Dabholkar 1997, tessuto umano', '9336221'], ['90-95% del volume verso i 6 anni', 'uomo', 'Lenroot e Giedd 2006, revisione di studi di risonanza', '16887188'], ['Microglia e complemento nella potatura', 'topo', 'Studi nel topo (Stevens 2007; Schafer 2012)']],
  'Età scolare': [['Picco della sostanza grigia frontale e parietale a 10-12 anni', 'uomo', 'Giedd 1999, risonanza longitudinale', '10491603']],
  'Adolescenza': [['Metà dei disturbi entro i 14 anni, tre quarti entro i 24', 'uomo', 'Kessler 2005, 9.282 adulti negli Stati Uniti', '15939837'], ['Modello del doppio sistema', 'uomo', 'Casey, Steinberg: risonanza e comportamento in adolescenti'], ['Sostanza grigia a U rovesciata', 'uomo', 'Lenroot e Giedd 2006', '16887188']],
  'Il cervello adulto si completa': [['Massimo della sostanza bianca tra 20 e 42 anni', 'uomo', 'Lebel 2012, DTI su 403 persone', '22178809'], ['Neurogenesi adulta assente nell\'uomo', 'uomo', 'Sorrells 2018', '29513649'], ['Neurogenesi adulta presente nell\'uomo', 'uomo', 'Boldrini 2018', '29625071']],
  'Età adulta': [['Il peso inizia a calare a 45-50 anni', 'uomo', 'Dekaban 1978', '727739'], ['Fattori di rischio modificabili', 'stima', 'Lancet Commission 2024 (stima su studi di popolazione)', '39096926']],
  'Invecchiamento': [['−11% di peso dopo gli 86 anni', 'uomo', 'Dekaban 1978', '727739'], ['45% delle demenze legato a 14 fattori', 'stima', 'Lancet Commission 2024', '39096926'], ['Modello HAROLD', 'uomo', 'Cabeza 2002, revisione di neuroimmagini', '11931290']],
  /* psicologia dello sviluppo: tutti studi su bambini e adulti; età medie con grande variabilità */
  'Neonato': [['Stadi sensomotori', 'uomo', 'Piaget, osservazioni sui figli (anni Trenta-Cinquanta)'], ['Fasi dell\'attaccamento', 'uomo', 'Bowlby 1969, teoria basata su osservazioni']],
  'Lattante': [['Temperamento', 'uomo', 'Thomas e Chess, New York Longitudinal Study']],
  'Verso il primo compleanno': [['Strange Situation', 'uomo', 'Ainsworth 1978, osservazione di laboratorio'], ['Attaccamento disorganizzato', 'uomo', 'Main e Solomon 1990']],
  'Primi passi e prime parole': [['Autoriconoscimento allo specchio', 'uomo', 'Amsterdam 1972; Lewis e Brooks-Gunn 1979']],
  'Prima infanzia': [['Stadio preoperatorio', 'uomo', 'Piaget e Inhelder'], ['Zona di sviluppo prossimale', 'manuale', 'Vygotskij, teoria']],
  'Età prescolare': [['Falsa credenza (Maxi)', 'uomo', 'Wimmer e Perner 1983, Cognition'], ['Falsa credenza (Sally e Anne)', 'uomo', 'Baron-Cohen, Leslie e Frith 1985', '2934210'], ['Test del marshmallow e sua replica', 'uomo', 'Mischel, anni Settanta; Watts 2018, Psychological Science']],
  'Età scolare_psi': [['Conservazione e operazioni concrete', 'uomo', 'Piaget']],
  'Adolescenza_psi': [['Stati dell\'identità', 'uomo', 'Marcia 1966, interviste'], ['Rischio in presenza dei pari', 'uomo', 'Gardner e Steinberg 2005, esperimento di guida simulata']],
  'Adultità emergente': [['Concetto di adultità emergente', 'uomo', 'Arnett 2000, American Psychologist']],
  'Giovane adulto': [['Attaccamento romantico', 'uomo', 'Hazan e Shaver 1987, questionari'], ['Intelligenza fluida e cristallizzata', 'uomo', 'Cattell e Horn, test psicometrici']],
  'Mezza età': [['Stabilità delle abilità fino a 60 anni', 'uomo', 'Schaie, Seattle Longitudinal Study']],
  'Terza e quarta età': [['Selettività socioemotiva', 'uomo', 'Carstensen 1999'], ['Modello SOC', 'manuale', 'Baltes, teoria']],
  /* meccanismi psicologici */
  pavlov: [['Riflesso condizionato', 'cane', 'Pavlov, 1897-1927'], ['Blocking', 'ratto', 'Kamin 1969'], ['Modello matematico', 'stima', 'Rescorla e Wagner 1972'], ['La paura condizionata cambia i neuroni dell\'amigdala laterale (latenza < 15 ms)', 'ratto', 'Quirk, Repa e LeDoux 1995', '7576647'], ['Senza amigdala non c\'è paura', 'uomo', 'Feinstein 2011, paziente S.M.', '21167712']],
  skinner: [['Legge dell\'effetto', 'gatto', 'Thorndike 1898, gabbie-problema'], ['Rinforzo e programmi di rinforzo', 'ratto', 'Skinner, ratti e piccioni']],
  bandura: [['Bambola Bobo', 'uomo', 'Bandura, Ross e Ross 1961, bambini']],
  wm: [['Modello a componenti', 'uomo', 'Baddeley e Hitch 1974; Baddeley 2000'], ['Capacità di circa 4 elementi', 'uomo', 'Cowan 2001, Behavioral and Brain Sciences'], ['Neuroni prefrontali attivi nel ritardo', 'scimmia', 'Funahashi e Goldman-Rakic 1989']],
  lungo: [['Livelli di elaborazione', 'uomo', 'Craik e Lockhart 1972'], ['Effetto del test', 'uomo', 'Roediger e Karpicke 2006'], ['Curva dell\'oblio', 'uomo', 'Ebbinghaus 1885, su se stesso']],
  att: [['Tre reti dell\'attenzione', 'uomo', 'Posner e Petersen 1990'], ['Cecità attentiva (il gorilla)', 'uomo', 'Simons e Chabris 1999, Perception'], ['Locus coeruleus e allerta', 'scimmia', 'Aston-Jones, registrazioni in scimmie e ratti']],
  emo: [['Teoria dei due fattori', 'uomo', 'Schachter e Singer 1962'], ['Ponte sospeso', 'uomo', 'Dutton e Aron 1974'], ['Decisioni dopo lesioni prefrontali', 'uomo', 'Bechara e Damasio, pazienti']],
  reg: [['Modello di processo; rivalutazione e soppressione', 'uomo', 'Gross 1998-2002, esperimenti di laboratorio'], ['La rivalutazione attiva la prefrontale e riduce l\'amigdala', 'uomo', 'Ochsner 2002, risonanza funzionale']],
  stress: [['Sindrome generale di adattamento', 'ratto', 'Selye 1936, Nature'], ['Il cortisolo sale di più con stress incontrollabile e giudizio sociale', 'uomo', 'Dickerson e Kemeny 2004, meta-analisi di 208 studi', '15122924'], ['Stress cronico e dendriti di CA3', 'ratto', 'Watanabe, Gould e McEwen 1992', '1393587'], ['Valutazione primaria e secondaria', 'manuale', 'Lazarus e Folkman 1984, teoria']],
  motiv: [['Errore di predizione della dopamina', 'scimmia', 'Schultz, Dayan e Montague 1997', '9054347'], ['Volere e piacere', 'ratto', 'Berridge e Robinson 1998', '9858756'], ['Sovragiustificazione', 'uomo', 'Lepper, Greene e Nisbett 1973, bambini'], ['Autodeterminazione', 'uomo', 'Deci e Ryan']],
  helpless: [['Impotenza appresa', 'cane', 'Seligman e Maier 1967'], ['La passività è la risposta di base; il controllo passa dalla prefrontale', 'ratto', 'Maier e Seligman 2016, revisione', '27337390']],
  bias: [['Euristiche e bias', 'uomo', 'Tversky e Kahneman 1974, Science'], ['Avversione alla perdita', 'uomo', 'Kahneman e Tversky 1979']],
  dissonanza: [['Esperimento da 1 e 20 dollari', 'uomo', 'Festinger e Carlsmith 1959, studenti']],
  attrib: [['Errore fondamentale di attribuzione', 'uomo', 'Jones e Harris 1967; Ross 1977']],
  sociale: [['Conformità', 'uomo', 'Asch 1951-1956'], ['Obbedienza', 'uomo', 'Milgram 1963 (metodo e interpretazione oggi discussi)'], ['Effetto spettatore', 'uomo', 'Darley e Latané 1968']],
  attacc: [['Madre di stoffa e madre di filo', 'scimmia', 'Harlow 1958, macachi'], ['Strange Situation', 'uomo', 'Ainsworth 1978'], ['Attaccamento adulto', 'uomo', 'Hazan e Shaver 1987']]
};
function proveHtml(key) {
  const l = PROVE[key]; if (!l || !l.length) return '';
  return `<details class="sv-prove"><summary>Da dove vengono questi dati: su chi sono stati studiati e le fonti</summary><ul>${l.map(([t, sp, src, pm]) => `<li><span class="ev ev-${sp}">${H(SP[sp] || sp)}</span> ${H(t)}. <span class="mut">${pm ? `<a href="https://pubmed.ncbi.nlm.nih.gov/${pm}/" target="_blank" rel="noopener">${H(src)}</a>` : H(src)}</span></li>`).join('')}</ul></details>`;
}
/* ---------- pagina con barra dell'età ---------- */
const playTok = {};
function etaPage(D, host, sopra) {
  const el = host || $('v-' + D.id); if (!el) return;
  const sc = scala(D.anchors);
  const pos0 = S.data.eta[D.id] != null ? S.data.eta[D.id] : sc.toP(D.stadi[0].da) + 1;
  el.innerHTML = `<header class="band top"><div class="wrap">${sopra || ''}<h1>${H(D.titolo)}</h1><p class="sub">${H(D.sotto)}</p></div></header>
    <section class="band"><div class="wrap"><section class="card sv-bar">
      <div class="sv-now"><b id="${D.id}Eta"></b><span id="${D.id}Fase" class="mut"></span></div>
      <input type="range" min="0" max="1000" step="1" id="${D.id}R" value="${pos0}" aria-label="Età">
      <div class="sv-strip" id="${D.id}Strip"></div>
      <div class="row sv-ctl"><button class="btn sm" type="button" data-sv="prev">‹ Fase prima</button><button class="btn sm pri" type="button" data-sv="play">▶ Scorri la vita</button><button class="btn sm" type="button" data-sv="next">Fase dopo ›</button></div>
      <svg class="sv-graph" id="${D.id}G" viewBox="0 0 1000 190" preserveAspectRatio="none" role="img" aria-label="Andamento qualitativo"></svg>
      <div class="sv-leg" id="${D.id}Leg"></div>
      <p class="small mut">Le curve sono andamenti qualitativi, per orientarsi: non sono dati misurati.</p>
    </section>
    <section class="card sv-info" id="${D.id}Info" aria-live="polite"></section></div></section>`;
  const R = $(D.id + 'R');
  /* fasce delle fasi sotto la barra */
  $(D.id + 'Strip').innerHTML = D.stadi.map((s, i) => { const a = sc.toP(s.da) / 10, b = sc.toP(s.a) / 10; return `<button type="button" data-st="${i}" style="left:${a}%;width:${Math.max(0.6, Math.min(100, b) - a)}%" title="${H(s.t)}"><span>${H(s.t)}</span></button>`; }).join('');
  /* curve */
  const path = c => { let d = ''; for (let p = 0; p <= 1000; p += 5) { const v = valore(c.pts, sc.toY(p), sc); d += (p ? 'L' : 'M') + p + ' ' + (178 - v * 165).toFixed(1); } return d; };
  const nascita = sc.toP(0);
  $(D.id + 'G').innerHTML = `${nascita > 1 ? `<path d="M${nascita} 4V186" stroke="#adb5bd" stroke-dasharray="4 4"/><text x="${nascita + 6}" y="16" class="sv-t">nascita</text>` : ''}${D.curve.map(c => `<path d="${path(c)}" stroke="${c.c}" stroke-width="2.4" fill="none" vector-effect="non-scaling-stroke"/>`).join('')}<path id="${D.id}Cur" d="M0 0V190" stroke="#c2410c" stroke-width="2" vector-effect="non-scaling-stroke"/>`;
  let curSt = -1;
  const stOf = y => { const i = D.stadi.findIndex(s => y >= s.da && y < s.a); return i < 0 ? (y < D.stadi[0].da ? 0 : D.stadi.length - 1) : i; };
  const info = i => {
    const s = D.stadi[i], k = D.id + ':' + i, fatta = S.data.fatte[k];
    $(D.id + 'Info').innerHTML = `<p class="small mut">${H(fmtEta(Math.max(D.stadi[0].da, s.da)))} → ${H(s.a >= 95 ? 'oltre' : fmtEta(s.a))}</p>
      <h2>${H(s.t)}</h2><p class="sv-sint">${H(s.sintesi)}</p>
      <div class="sv-grid">${s.sez.map(([t, l]) => `<div><h3>${H(t)}</h3><ul>${l.map(x => `<li>${H(x)}</li>`).join('')}</ul></div>`).join('')}</div>
      ${s.parole ? `<p class="sv-chips">${s.parole.map(w => `<span class="chip">${H(w)}</span>`).join('')}</p>` : ''}
      ${s.clinica ? `<p class="sv-clin"><b>In clinica.</b> ${H(s.clinica)}</p>` : ''}${s.segnali ? `<p class="sv-clin"><b>Segnali d'attenzione.</b> ${H(s.segnali)}</p>` : ''}
      ${proveHtml(PROVE[s.t + '_' + (D.id === 'svpsi' ? 'psi' : 'bio')] ? s.t + '_' + (D.id === 'svpsi' ? 'psi' : 'bio') : s.t)}
      ${s.quiz ? `<div class="sv-quiz"><p><b>Verifica.</b> ${H(s.quiz.q)}</p><div class="row">${s.quiz.o.map((o, j) => `<button class="btn sm" type="button" data-q="${j}">${H(o)}</button>`).join('')}</div><p class="small" data-qs hidden></p></div>` : ''}
      <div class="row"><button class="btn sm" type="button" data-sv="say">🔊 Ascolta</button><button class="btn sm" type="button" data-sv="fc"${fatta ? ' disabled' : ''}>${fatta ? 'Flashcard create' : 'Crea flashcard'}</button></div>`;
  };
  const upd = (p, fromUser) => {
    const y = sc.toY(p);
    $(D.id + 'Eta').textContent = fmtEta(y);
    $(D.id + 'Cur').setAttribute('d', `M${p} 0V190`);
    R.setAttribute('aria-valuetext', fmtEta(y));
    $(D.id + 'Leg').innerHTML = D.curve.map(c => `<span><i style="background:${c.c}"></i>${H(c.n)}: <b>${livello(valore(c.pts, y, sc))}</b></span>`).join('');
    const i = stOf(y);
    $(D.id + 'Fase').textContent = D.stadi[i].t;
    if (i !== curSt) { curSt = i; info(i); $(D.id + 'Strip').querySelectorAll('[data-st]').forEach(b => b.classList.toggle('on', +b.dataset.st === i)); }
    if (fromUser) { S.data.eta[D.id] = p; S.data.anni = y; S.save(); }
  };
  const goSt = i => { i = Math.max(0, Math.min(D.stadi.length - 1, i)); const s = D.stadi[i], p = Math.round((sc.toP(s.da) + Math.min(1000, sc.toP(s.a))) / 2); R.value = p; upd(p, true); };
  const stop = () => { playTok[D.id] = (playTok[D.id] || 0) + 1; const b = el.querySelector('[data-sv="play"]'); if (b) b.textContent = '▶ Scorri la vita'; };
  R.addEventListener('input', () => { stop(); upd(+R.value, true); });
  el.onclick = e => {
    const st = e.target.closest('[data-st]'); if (st) { stop(); goSt(+st.dataset.st); return; }
    const q = e.target.closest('[data-q]');
    if (q) { const s = D.stadi[curSt].quiz, j = +q.dataset.q, box = q.closest('.sv-quiz'); box.querySelectorAll('[data-q]').forEach(b => { b.classList.toggle('ok', +b.dataset.q === s.g); b.classList.toggle('ko', b === q && j !== s.g); }); const p = box.querySelector('[data-qs]'); p.hidden = false; p.textContent = (j === s.g ? 'Giusto. ' : 'Non proprio. ') + s.s; return; }
    const b = e.target.closest('[data-sv]'); if (!b) return;
    const a = b.dataset.sv;
    if (a === 'prev') { stop(); goSt(curSt - 1); }
    else if (a === 'next') { stop(); goSt(curSt + 1); }
    else if (a === 'play') {
      if (b.textContent.includes('Ferma')) { stop(); return; }
      const tok = ++playTok[D.id] || (playTok[D.id] = 1); b.textContent = '❚❚ Ferma';
      let p = +R.value >= 995 ? 0 : +R.value;
      const step = () => { if (tok !== playTok[D.id] || !document.body.contains(R)) return; p = Math.min(1000, p + 4); R.value = p; upd(p, true); if (p < 1000) setTimeout(step, 60); else stop(); };
      step();
    } else if (a === 'say') {
      const s = D.stadi[curSt], txt = `${s.t}. ${s.sintesi} ${s.sez.map(([t, l]) => t + ': ' + l.join(' ')).join(' ')}`;
      const c = window.claude; if (c && c.use) Promise.resolve(c.use('tts')).then(t => t && t.speak(txt, { language: 'it' })).catch(() => {});
    } else if (a === 'fc') {
      const s = D.stadi[curSt], P = window.PIANO;
      if (!P || !P.addCard) { b.textContent = 'Flashcard non disponibili qui'; return; }
      P.addCard(`${D.titolo} – ${s.t}: che cosa succede?`, s.sintesi + ' ' + s.sez.map(([t, l]) => t + ': ' + l.join(' ')).join(' '), 'svil', null);
      if (s.quiz) P.addCard(s.quiz.q, s.quiz.s, 'svil', null);
      S.data.fatte[D.id + ':' + curSt] = 1; S.save(); b.disabled = true; b.textContent = 'Flashcard create';
    }
  };
  upd(+R.value);
}

/* =====================================================================
   3. MECCANISMI PSICOLOGICI
   ===================================================================== */
const MEC = [
  { id: 'pavlov', g: 'Apprendimento', t: 'Condizionamento classico', sint: 'Uno stimolo neutro, associato più volte a uno che provoca una risposta automatica, finisce per provocarla da solo (Pavlov).',
    passi: ['Stimolo incondizionato (cibo, scossa) → risposta incondizionata (salivazione, paura).', 'Uno stimolo neutro (un suono) viene presentato poco prima, più volte: acquisizione.', 'Il suono da solo provoca la risposta: è diventato stimolo condizionato.', 'Se il suono si ripete senza cibo la risposta si spegne (estinzione), ma può tornare (recupero spontaneo).', 'Rescorla e Wagner: si impara quanto lo stimolo è sorprendente. Se un altro segnale predice già tutto, il nuovo non si impara (blocking, Kamin).'],
    es: 'Il cuore che accelera al suono della campanella prima di un esame, o la nausea all\'odore di un cibo che una volta ha fatto stare male.', err: 'Pensare che l\'estinzione cancelli il ricordo: si impara un nuovo ricordo che compete con quello vecchio.',
    cervello: [['Amigdala (paura)', 'cu_amy'], ['Circuito della paura', 'cs_fear']], tav: 'paura', sim: 'rw',
    quiz: { q: 'Dopo l\'estinzione la paura torna in un nuovo giorno senza nuovo apprendimento: è…', o: ['generalizzazione', 'recupero spontaneo', 'blocking'], g: 1, s: 'Recupero spontaneo: il ricordo originale non era stato cancellato.' } },
  { id: 'skinner', g: 'Apprendimento', t: 'Condizionamento operante', sint: 'Si ripetono i comportamenti seguiti da conseguenze piacevoli e si abbandonano quelli seguiti da conseguenze spiacevoli (Thorndike, Skinner).',
    passi: ['Legge dell\'effetto (Thorndike): le conseguenze cambiano la probabilità di un comportamento.', 'Rinforzo positivo: si aggiunge qualcosa di piacevole. Rinforzo negativo: si toglie qualcosa di spiacevole. Entrambi aumentano il comportamento.', 'Punizione positiva: si aggiunge qualcosa di spiacevole. Punizione negativa: si toglie qualcosa di piacevole. Entrambe lo riducono.', 'Programmi di rinforzo: a rapporto o a intervallo, fisso o variabile. Il rapporto variabile dà risposte rapide e molto resistenti all\'estinzione.', 'Modellamento (shaping): si rinforzano passi sempre più vicini al comportamento finale.'],
    es: 'Le slot machine e le notifiche usano un rinforzo a rapporto variabile: non sai quando arriverà la ricompensa, quindi continui a controllare.', err: '«Rinforzo negativo» non vuol dire punizione: toglie qualcosa di spiacevole e rende il comportamento più frequente (prendere un analgesico per il mal di testa).',
    cervello: [['Ricompensa e motivazione', 'cs_rew'], ['Nucleo accumbens', 'cu_nacc']], tav: 'ricompensa',
    quiz: { q: 'Allacciare la cintura per far smettere il cicalino è un esempio di…', o: ['rinforzo positivo', 'rinforzo negativo', 'punizione negativa'], g: 1, s: 'Rinforzo negativo: si toglie uno stimolo spiacevole e il comportamento aumenta.' } },
  { id: 'bandura', g: 'Apprendimento', t: 'Apprendimento per osservazione', sint: 'Si impara guardando gli altri e le conseguenze delle loro azioni, senza bisogno di provare (Bandura).',
    passi: ['Esperimento della bambola Bobo (1961): i bambini che vedevano un adulto aggressivo lo imitavano.', 'Quattro processi: attenzione, memorizzazione, riproduzione, motivazione.', 'Rinforzo vicario: vedere un altro premiato o punito cambia il proprio comportamento.', 'Autoefficacia: la fiducia di saper fare una cosa influenza se ci si prova e quanto si persiste.'],
    es: 'Imparare una tecnica di laboratorio guardando un collega o un video di un protocollo.', err: 'Credere che basti vedere: senza motivazione e possibilità di riprodurre, l\'apprendimento non si traduce in azione.',
    cervello: [['Corteccia parietale posteriore', 'cu_ppc']],
    quiz: { q: 'Quale concetto di Bandura indica la fiducia nelle proprie capacità?', o: ['autostima', 'autoefficacia', 'locus of control'], g: 1, s: 'Autoefficacia.' } },
  { id: 'wm', g: 'Memoria', t: 'Memoria di lavoro', sint: 'Il «banco di lavoro» della mente: tiene e manipola poche informazioni per pochi secondi (Baddeley e Hitch).',
    passi: ['Esecutivo centrale: dirige l\'attenzione e coordina.', 'Ciclo fonologico: ripete parole e numeri nella mente.', 'Taccuino visuospaziale: immagini e posizioni.', 'Buffer episodico (aggiunto nel 2000): unisce le informazioni e le collega alla memoria a lungo termine.', 'Capacità limitata: circa 4 elementi (Cowan); il «7 più o meno 2» di Miller è una stima storica. Raggruppare (chunking) aiuta.'],
    es: 'Tenere a mente un numero di telefono il tempo di digitarlo; fare un calcolo a mente.', err: 'Confonderla con la memoria a breve termine: la memoria di lavoro non solo conserva, ma elabora.',
    cervello: [['Prefrontale dorsolaterale', 'cu_dlpfc'], ['Rete frontoparietale', 'cs_fp']], sim: 'span',
    quiz: { q: 'Quale componente ripete mentalmente parole e numeri?', o: ['taccuino visuospaziale', 'ciclo fonologico', 'buffer episodico'], g: 1, s: 'Il ciclo fonologico.' } },
  { id: 'lungo', g: 'Memoria', t: 'Codificare, consolidare, ricordare', sint: 'Un ricordo si forma (codifica), si stabilizza nel tempo e nel sonno (consolidamento) e si rafforza ogni volta che lo si recupera.',
    passi: ['Livelli di elaborazione (Craik e Lockhart): ciò che si elabora nel significato si ricorda meglio di ciò che si ripete a pappagallo.', 'L\'ippocampo lega gli elementi di un evento; con il consolidamento il ricordo passa alla corteccia, anche durante il sonno.', 'Effetto del test: richiamare un ricordo lo rafforza più che rileggerlo.', 'Ripetizione spaziata: ripassare a intervalli crescenti batte lo studio concentrato.', 'Si dimentica soprattutto all\'inizio (curva dell\'oblio, Ebbinghaus) e per interferenza tra ricordi simili.'],
    es: 'Le flashcard dell\'app usano proprio l\'effetto del test e la ripetizione spaziata.', err: 'Rileggere e sottolineare danno un\'illusione di competenza: sembra di sapere perché il testo è familiare.',
    cervello: [['Memoria dichiarativa', 'cs_mem'], ['Ippocampo', 'cu_hip']],
    quiz: { q: 'Quale strategia rafforza di più un ricordo?', o: ['rileggere', 'interrogarsi', 'sottolineare'], g: 1, s: 'Interrogarsi (retrieval practice).' } },
  { id: 'att', g: 'Attenzione e controllo', t: 'Attenzione', sint: 'La mente seleziona una piccola parte di ciò che arriva ai sensi: tre reti per allerta, orientamento e controllo (Posner).',
    passi: ['Allerta: essere pronti (sistema della noradrenalina, locus coeruleus).', 'Orientamento: spostare l\'attenzione verso un punto (parietale e campi oculari frontali).', 'Controllo esecutivo: risolvere i conflitti, come nel test di Stroop (cingolo anteriore, prefrontale).', 'Attenzione selettiva: effetto cocktail party, il proprio nome emerge anche se non si ascolta.', 'Cecità attentiva: chi conta i passaggi non vede il gorilla (Simons e Chabris, 1999).'],
    es: 'Il multitasking è in realtà un rapido passaggio da un compito all\'altro, con un costo in tempo ed errori.', err: 'Pensare di vedere tutto ciò che ci sta davanti: senza attenzione molte cose non entrano nella coscienza.',
    cervello: [['Rete frontoparietale', 'cs_fp'], ['Rete della salienza', 'cs_sal'], ['Locus coeruleus', 'cu_lc']],
    quiz: { q: 'Il test di Stroop misura soprattutto…', o: ['l\'allerta', 'il controllo esecutivo', 'la memoria a lungo termine'], g: 1, s: 'Il controllo esecutivo: bisogna inibire la lettura automatica.' } },
  { id: 'emo', g: 'Emozioni e motivazione', t: 'Emozioni', sint: 'Le emozioni sono risposte rapide che coinvolgono corpo, valutazione e azione. Le teorie discutono che cosa venga prima.',
    passi: ['James-Lange: prima il corpo (tremo), poi l\'emozione (ho paura).', 'Cannon-Bard: corpo ed emozione nascono insieme dal talamo.', 'Schachter e Singer, due fattori: attivazione del corpo più un\'etichetta data dal contesto.', 'Lazarus: conta la valutazione cognitiva della situazione.', 'Ekman: emozioni di base riconoscibili nei volti in molte culture; Barrett: le emozioni si costruiscono a partire da concetti appresi.'],
    es: 'Sul ponte sospeso di Dutton e Aron l\'agitazione veniva scambiata per attrazione.', err: 'Considerare le emozioni il contrario della razionalità: senza segnali emotivi si decide peggio (pazienti con lesioni della prefrontale ventromediale).',
    cervello: [['Amigdala', 'cu_amy'], ['Insula', 'cu_ins'], ['Cingolo anteriore', 'cu_acc']], tav: 'paura',
    quiz: { q: 'Per la teoria dei due fattori, un\'emozione nasce da…', o: ['solo il corpo', 'attivazione del corpo più interpretazione', 'solo il pensiero'], g: 1, s: 'Attivazione fisiologica più un\'etichetta cognitiva.' } },
  { id: 'reg', g: 'Emozioni e motivazione', t: 'Regolazione delle emozioni', sint: 'Possiamo cambiare quali emozioni proviamo, quando e quanto: alcune strategie funzionano meglio di altre (Gross).',
    passi: ['Modello di processo di Gross: si può intervenire scegliendo o modificando la situazione, spostando l\'attenzione, cambiando il significato o modificando la risposta.', 'Rivalutazione cognitiva: dare un altro significato («è una sfida, non una minaccia»). Usa la prefrontale per calmare l\'amigdala.', 'Soppressione espressiva: nascondere l\'emozione. Riduce l\'espressione ma non quello che si prova, e affatica.', 'Si sviluppa dall\'infanzia (con l\'adulto) all\'età adulta (da soli).'],
    es: 'Prima di un esame, interpretare il battito accelerato come energia invece che come pericolo migliora la prestazione.', err: 'Credere che regolare significhi reprimere: la rivalutazione cambia l\'emozione, la soppressione la nasconde soltanto.',
    cervello: [['Regolazione delle emozioni', 'cs_reg'], ['Freno prefrontale sull\'amigdala', 'cp_pfc_amy']],
    quiz: { q: 'Quale strategia riduce davvero l\'emozione provata?', o: ['soppressione', 'rivalutazione', 'nessuna delle due'], g: 1, s: 'La rivalutazione cognitiva.' } },
  { id: 'stress', g: 'Emozioni e motivazione', t: 'Stress e coping', sint: 'Lo stress nasce quando le richieste superano le risorse che crediamo di avere. Corpo e mente rispondono insieme.',
    passi: ['Lazarus e Folkman: valutazione primaria (è una minaccia?) e secondaria (ce la posso fare?).', 'Coping centrato sul problema (agire) o sull\'emozione (calmarsi); funziona meglio quello adatto alla situazione.', 'Selye (esperimenti nel ratto, 1936): allarme, resistenza, esaurimento.', 'Il corpo: braccio rapido (adrenalina) e asse ipotalamo-ipofisi-surrene (cortisolo). In una meta-analisi di 208 studi sull\'uomo il cortisolo sale di più quando lo stress è incontrollabile e c\'è il giudizio degli altri (Dickerson e Kemeny, 2004).', 'Carico allostatico (McEwen): lo stress cronico consuma il corpo e il cervello; nel ratto 21 giorni di stress accorciano i dendriti dei neuroni CA3 dell\'ippocampo.'],
    es: 'Due studenti davanti allo stesso esame: uno lo vede come una sfida, l\'altro come una minaccia, e il corpo risponde in modo diverso.', err: 'Considerare ogni stress dannoso: lo stress breve e controllabile migliora attenzione e memoria.',
    cervello: [['Asse dello stress', 'cs_hpa'], ['Nucleo paraventricolare', 'cu_pvn']], tav: 'stress',
    quiz: { q: 'Chiedersi «ho le risorse per affrontarlo?» è la valutazione…', o: ['primaria', 'secondaria', 'terziaria'], g: 1, s: 'Secondaria.' } },
  { id: 'motiv', g: 'Emozioni e motivazione', t: 'Motivazione e ricompensa', sint: 'Cerchiamo ciò che il cervello prevede come ricompensa; la dopamina segnala le sorprese. Ma non tutta la motivazione è esterna.',
    passi: ['Errore di predizione: la dopamina sale quando va meglio del previsto, scende quando va peggio (Schultz, registrazioni nelle scimmie).', 'Volere e piacere sono distinti: ratti senza dopamina nell\'accumbens mostrano ancora il piacere per lo zucchero, ma non lo cercano più (Berridge e Robinson, 1998).', 'Motivazione intrinseca (per il piacere di farlo) ed estrinseca (per un premio).', 'Teoria dell\'autodeterminazione (Deci e Ryan): autonomia, competenza e relazione nutrono la motivazione intrinseca.', 'Effetto di sovragiustificazione: premiare un\'attività già piacevole può ridurne l\'interesse.'],
    es: 'Studiare solo per il voto può spegnere la curiosità per la materia; scegliere come studiare la riaccende.', err: 'Pensare che la dopamina sia «la molecola del piacere»: segnala soprattutto previsione e motivazione.',
    cervello: [['Ricompensa e motivazione', 'cs_rew'], ['Area tegmentale ventrale', 'cu_vta']], tav: 'ricompensa',
    quiz: { q: 'Quali bisogni nutrono la motivazione intrinseca secondo Deci e Ryan?', o: ['denaro, sicurezza, cibo', 'autonomia, competenza, relazione', 'potere, successo, fama'], g: 1, s: 'Autonomia, competenza e relazione.' } },
  { id: 'helpless', g: 'Emozioni e motivazione', t: 'Impotenza appresa', sint: 'Dopo eventi negativi incontrollabili si smette di provare anche quando si potrebbe agire (Seligman). È uno dei modelli della depressione.',
    passi: ['Esperimenti del 1967 sui cani: quelli esposti a scosse inevitabili poi non fuggivano più, anche quando potevano.', 'Stile attributivo pessimista: spiegare i fallimenti come interni, stabili e globali («sono io, sarà sempre così, in tutto»).', 'Revisione del 2016 (Maier e Seligman, esperimenti nel ratto): la passività è la risposta di base, mediata dalla serotonina del nucleo del rafe dorsale; quello che si impara è il controllo, grazie alla corteccia prefrontale mediale.'],
    es: 'Dopo alcuni esami andati male nonostante l\'impegno, smettere di studiare pensando che sia inutile.', err: 'Considerarla una scelta o pigrizia: è un apprendimento, e come tale si può modificare.',
    cervello: [['Prefrontale ventromediale', 'cu_vmpfc'], ['Nuclei del rafe (serotonina)', 'cs_5ht']],
    quiz: { q: 'Uno stile attributivo pessimista spiega i fallimenti come…', o: ['esterni, instabili, specifici', 'interni, stabili, globali', 'casuali'], g: 1, s: 'Interni, stabili e globali.' } },
  { id: 'bias', g: 'Pensiero e decisione', t: 'Euristiche e bias', sint: 'Per decidere in fretta usiamo scorciatoie mentali che di solito funzionano, ma producono errori sistematici (Kahneman e Tversky).',
    passi: ['Due modi di pensare: veloce e intuitivo (sistema 1), lento e controllato (sistema 2).', 'Disponibilità: giudichiamo frequente ciò che ricordiamo facilmente.', 'Rappresentatività: giudichiamo per somiglianza a uno stereotipo, ignorando le probabilità di base.', 'Ancoraggio: un numero iniziale, anche casuale, influenza la stima.', 'Effetto cornice e avversione alla perdita: perdere 100 euro pesa più che guadagnarne 100.'],
    es: 'Dopo aver visto notizie di incidenti aerei si sovrastima il rischio di volare (disponibilità).', err: 'Credere che basti conoscere i bias per evitarli: aiutano di più procedure e liste di controllo.',
    cervello: [['Prefrontale dorsolaterale', 'cu_dlpfc'], ['Prefrontale ventromediale', 'cu_vmpfc']],
    quiz: { q: 'Sovrastimare un rischio perché se ne parla molto è l\'euristica della…', o: ['rappresentatività', 'disponibilità', 'ancoraggio'], g: 1, s: 'Disponibilità.' } },
  { id: 'dissonanza', g: 'Pensiero e decisione', t: 'Dissonanza cognitiva', sint: 'Quando comportamento e convinzioni non coincidono proviamo disagio, e spesso cambiamo le convinzioni (Festinger).',
    passi: ['Festinger e Carlsmith (1959): chi era pagato 1 dollaro per dire che un compito noioso era interessante finiva per crederci più di chi era pagato 20.', 'Con 20 dollari c\'era una giustificazione esterna; con 1 dollaro bisognava giustificarsi cambiando opinione.', 'Dopo una scelta difficile si valuta meglio l\'opzione scelta e peggio quella scartata.'],
    es: 'Un fumatore che sa che il fumo fa male si dice «tanto di qualcosa si deve morire».', err: 'Pensare che più premi producano più convinzione: spesso vale il contrario.',
    cervello: [['Cingolo anteriore (conflitto)', 'cu_acc']],
    quiz: { q: 'Nell\'esperimento di Festinger chi cambiò di più opinione?', o: ['chi ricevette 20 dollari', 'chi ricevette 1 dollaro', 'nessuno'], g: 1, s: 'Chi ricevette 1 dollaro: aveva meno giustificazioni esterne.' } },
  { id: 'attrib', g: 'Sé e relazioni', t: 'Attribuzioni', sint: 'Spieghiamo il comportamento degli altri e il nostro con cause interne o esterne, e in modo sistematicamente sbilanciato.',
    passi: ['Errore fondamentale di attribuzione: per gli altri sopravvalutiamo il carattere e sottovalutiamo la situazione.', 'Differenza attore-osservatore: per noi stessi pensiamo di più alla situazione.', 'Bias di autoservizio: i successi sono merito nostro, i fallimenti colpa delle circostanze.'],
    es: 'Un collega arriva in ritardo: «è disorganizzato». Arriviamo noi in ritardo: «c\'era traffico».', err: 'Credere di giudicare gli altri in modo neutrale.',
    cervello: [['Rete di default (pensare agli altri)', 'cs_dmn']],
    quiz: { q: 'Attribuire il ritardo di un altro al suo carattere è…', o: ['errore fondamentale di attribuzione', 'bias di autoservizio', 'dissonanza'], g: 0, s: 'L\'errore fondamentale di attribuzione.' } },
  { id: 'sociale', g: 'Sé e relazioni', t: 'Influenza sociale', sint: 'La presenza e le richieste degli altri cambiano ciò che vediamo, diciamo e facciamo.',
    passi: ['Conformità (Asch): molti davano una risposta palesemente sbagliata sulla lunghezza di linee pur di non andare contro il gruppo.', 'Obbedienza (Milgram): molti partecipanti somministrarono scosse che credevano pericolose su richiesta di un\'autorità.', 'Effetto spettatore (Darley e Latané): più persone sono presenti, meno è probabile che qualcuno aiuti (diffusione di responsabilità).'],
    es: 'In un\'emergenza conviene rivolgersi a una persona precisa: «tu, chiama il 112».', err: 'Pensare «io non l\'avrei fatto»: la forza della situazione è spesso sottovalutata.',
    cervello: [['Rete della salienza', 'cs_sal']],
    quiz: { q: 'Perché in tanti si aiuta meno?', o: ['per cattiveria', 'per diffusione di responsabilità', 'per stanchezza'], g: 1, s: 'Diffusione di responsabilità: ciascuno pensa che interverrà un altro.' } },
  { id: 'attacc', g: 'Sé e relazioni', t: 'Attaccamento', sint: 'Il legame con chi si prende cura di noi diventa un modello per le relazioni future (Bowlby, Ainsworth).',
    passi: ['Bowlby: l\'attaccamento è un sistema biologico che tiene vicino il bambino a chi lo protegge.', 'Ainsworth, Strange Situation: sicuro, insicuro-evitante, insicuro-ambivalente; Main aggiunge il disorganizzato.', 'Modelli operativi interni: aspettative su sé e sugli altri.', 'Nell\'adulto si ritrovano stili simili nelle relazioni di coppia (Hazan e Shaver).'],
    es: 'Le scimmie di Harlow preferivano una «madre» di stoffa a una di filo che dava il latte: conta il conforto, non solo il cibo.', err: 'Credere che lo stile di attaccamento sia un destino: cambia con le relazioni successive.',
    cervello: [['Ricompensa (legame)', 'cs_rew'], ['Asse dello stress', 'cs_hpa']],
    quiz: { q: 'Gli esperimenti di Harlow mostrarono che l\'attaccamento dipende soprattutto da…', o: ['il cibo', 'il conforto del contatto', 'la somiglianza'], g: 1, s: 'Dal conforto del contatto.' } }
];

/* simulazione di Rescorla-Wagner: ΔV = αβ(λ − V) */
function rwHtml() {
  return `<div class="sv-sim" id="rwSim"><h3>Prova tu: il modello di Rescorla-Wagner</h3>
    <p class="small mut">Ogni prova aggiorna la forza dell'associazione: ΔV = α·β·(λ − V). Con la scossa λ = 1, senza λ = 0. Si impara molto quando il risultato sorprende.</p>
    <div class="row"><button class="btn sm pri" type="button" data-rw="1">Tono + scossa</button><button class="btn sm" type="button" data-rw="0">Solo tono</button><button class="btn sm" type="button" data-rw="r">Ricomincia</button><label class="small">Velocità d'apprendimento <input type="range" min="0.05" max="0.6" step="0.05" value="0.3" id="rwA"></label></div>
    <svg viewBox="0 0 600 160" class="sv-graph" id="rwG" role="img" aria-label="Forza dell'associazione nelle prove"></svg><p class="small" id="rwT"></p></div>`;
}
function rwWire(box) {
  let V = [0];
  const draw = () => {
    const n = Math.max(10, V.length - 1), x = i => 20 + i * 560 / n, y = v => 140 - v * 120;
    box.querySelector('#rwG').innerHTML = `<path d="M20 20V140H580" stroke="#adb5bd" fill="none"/><text x="24" y="16" class="sv-t">V (paura del tono)</text><text x="580" y="156" class="sv-t" text-anchor="end">prove</text><path d="M20 ${y(1)}H580" stroke="#dee2e6" stroke-dasharray="4 4"/><path d="${V.map((v, i) => (i ? 'L' : 'M') + x(i) + ' ' + y(v)).join('')}" stroke="#c92a2a" stroke-width="2.4" fill="none"/>${V.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="3" fill="#c92a2a"/>`).join('')}`;
    const v = V[V.length - 1];
    box.querySelector('#rwT').textContent = `Prova ${V.length - 1}: forza dell'associazione ${v.toFixed(2)}. ${v > 0.8 ? 'Il tono da solo ormai fa paura.' : v > 0.3 ? 'L\'associazione si sta formando.' : 'Il tono è quasi neutro.'}`;
  };
  box.onclick = e => {
    const b = e.target.closest('[data-rw]'); if (!b) return;
    if (b.dataset.rw === 'r') V = [0];
    else { const a = +box.querySelector('#rwA').value, l = +b.dataset.rw, v = V[V.length - 1]; V.push(v + a * (l - v)); if (V.length > 41) V.shift(); }
    draw();
  };
  draw();
}
/* span di cifre per la memoria di lavoro */
function spanHtml() {
  return `<div class="sv-sim" id="spSim"><h3>Prova tu: quanto tiene la tua memoria di lavoro?</h3>
    <p class="small mut">Compaiono alcune cifre, una alla volta. Poi scrivile nello stesso ordine. Se le indovini, la volta dopo ce n'è una in più.</p>
    <div class="sp-show" id="spShow" aria-live="polite">–</div>
    <form class="row" id="spF"><button class="btn sm pri" type="button" data-sp="go">Inizia</button><input id="spIn" inputmode="numeric" autocomplete="off" placeholder="Le cifre, senza spazi" aria-label="Cifre ricordate" disabled><button class="btn sm" type="submit" disabled id="spOk">Controlla</button></form><p class="small" id="spT"></p></div>`;
}
function spanWire(box) {
  let n = 3, seq = '', tok = 0, best = 0;
  const show = $('spShow'), inp = $('spIn'), ok = $('spOk');
  box.querySelector('[data-sp="go"]').onclick = () => {
    const t = ++tok; seq = Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join('');
    inp.value = ''; inp.disabled = true; ok.disabled = true; $('spT').textContent = `${n} cifre.`;
    let i = 0; const next = () => { if (t !== tok || !document.body.contains(show)) return; if (i < seq.length) { show.textContent = seq[i++]; setTimeout(() => { if (t === tok) { show.textContent = ' '; setTimeout(next, 220); } }, 800); } else { show.textContent = '?'; inp.disabled = false; ok.disabled = false; inp.focus(); } };
    next();
  };
  $('spF').onsubmit = e => {
    e.preventDefault(); if (!seq) return;
    const g = inp.value.replace(/\D/g, ''), right = g === seq;
    if (right) { best = Math.max(best, n); n++; } else n = Math.max(2, n - 1);
    $('spT').textContent = right ? `Giusto. Il tuo span migliore finora: ${best}. Ora ${n} cifre.` : `Era ${seq}. Si riparte da ${n} cifre.`;
    show.textContent = right ? '✓' : '✗'; inp.disabled = true; ok.disabled = true; seq = '';
    if (best >= 7) $('spT').textContent += ' Molti adulti ricordano circa 6-7 cifre in avanti, con molta variabilità; raggruppandole si va oltre.';
  };
}
function apriAtlante(key) {
  const A = window.ATLAS; if (!A || !A.open || !A.PL.some(p => p.id === 'p3')) return false;
  A.open('p3', key); L.go('atlante', () => A.open('p3', key)); return true;
}
function mecPage() {
  const el = $('v-psimec'); if (!el) return;
  const hasTav = id => window.MECT && window.MECT.F && window.MECT.F[id];
  const hasAtl = !!(window.ATLAS && window.ATLAS.PL && window.ATLAS.PL.some(p => p.id === 'p3'));
  const gruppi = [...new Set(MEC.map(m => m.g))];
  el.innerHTML = `<header class="band top"><div class="wrap"><h1>Meccanismi psicologici</h1><p class="sub">Apprendimento, memoria, attenzione, emozioni, decisioni e relazioni: come funzionano, un esempio, l'errore da non fare e dove sono nel cervello.</p>
    ${hasAtl ? '<div class="row"><button class="btn sm pri" type="button" data-pm="atl">Apri il Connettoma della mente in 3D</button></div>' : ''}</div></header>
    <section class="band"><div class="wrap"><div class="pm-wrap"><nav class="card pm-list" aria-label="Meccanismi">${gruppi.map(g => `<h3>${H(g)}</h3>${MEC.filter(m => m.g === g).map(m => `<button type="button" class="pm-it" data-m="${m.id}">${H(m.t)}</button>`).join('')}`).join('')}</nav>
    <article class="card pm-det" id="pmDet" aria-live="polite"></article></div></div></section>`;
  const show = id => {
    const m = MEC.find(x => x.id === id) || MEC[0]; S.data.mec = m.id; S.save();
    el.querySelectorAll('.pm-it').forEach(b => b.classList.toggle('on', b.dataset.m === m.id));
    const fatta = S.data.fatte['mec:' + m.id];
    $('pmDet').innerHTML = `<p class="small mut">${H(m.g)}</p><h2>${H(m.t)}</h2><p class="sv-sint">${H(m.sint)}</p>
      <h3>Come funziona</h3><ol class="pm-passi">${m.passi.map(p => `<li>${H(p)}</li>`).join('')}</ol>
      <div class="sv-grid"><div><h3>Un esempio</h3><p>${H(m.es)}</p></div><div><h3>L'errore da non fare</h3><p>${H(m.err)}</p></div></div>
      ${m.sim === 'rw' ? rwHtml() : m.sim === 'span' ? spanHtml() : ''}
      <h3>Nel cervello</h3><p class="sv-chips">${m.cervello.map(([n, k]) => hasAtl ? `<button type="button" class="chip" data-atl="${k}">${H(n)} →</button>` : `<span class="chip">${H(n)}</span>`).join('')}</p>
      ${m.tav && hasTav(m.tav) ? `<p><button class="btn sm" type="button" data-pm="tav" data-tav="${m.tav}">Apri la tavola: ${H(window.MECT.F[m.tav].titolo)}</button></p>` : ''}
      ${proveHtml(m.id)}
      <div class="sv-quiz"><p><b>Verifica.</b> ${H(m.quiz.q)}</p><div class="row">${m.quiz.o.map((o, j) => `<button class="btn sm" type="button" data-q="${j}">${H(o)}</button>`).join('')}</div><p class="small" data-qs hidden></p></div>
      <div class="row"><button class="btn sm" type="button" data-pm="say">🔊 Ascolta</button><button class="btn sm" type="button" data-pm="fc"${fatta ? ' disabled' : ''}>${fatta ? 'Flashcard create' : 'Crea flashcard'}</button></div>`;
    if (m.sim === 'rw') rwWire($('rwSim'));
    if (m.sim === 'span') spanWire($('spSim'));
  };
  el.onclick = e => {
    const it = e.target.closest('[data-m]'); if (it) { show(it.dataset.m); if (window.matchMedia && window.matchMedia('(max-width: 760px)').matches) $('pmDet').scrollIntoView({ behavior: 'smooth' }); return; }
    const at = e.target.closest('[data-atl]'); if (at) { apriAtlante(at.dataset.atl); return; }
    const m = MEC.find(x => x.id === S.data.mec) || MEC[0];
    const q = e.target.closest('[data-q]');
    if (q) { const s = m.quiz, j = +q.dataset.q, box = q.closest('.sv-quiz'); box.querySelectorAll('[data-q]').forEach(b => { b.classList.toggle('ok', +b.dataset.q === s.g); b.classList.toggle('ko', b === q && j !== s.g); }); const p = box.querySelector('[data-qs]'); p.hidden = false; p.textContent = (j === s.g ? 'Giusto. ' : 'Non proprio. ') + s.s; return; }
    const b = e.target.closest('[data-pm]'); if (!b) return;
    const a = b.dataset.pm;
    if (a === 'atl') apriAtlante('cs_fear');
    else if (a === 'tav' && L.openTav) L.openTav(b.dataset.tav);
    else if (a === 'say') { const c = window.claude; if (c && c.use) Promise.resolve(c.use('tts')).then(t => t && t.speak(`${m.t}. ${m.sint} ${m.passi.join(' ')} Esempio: ${m.es}`, { language: 'it' })).catch(() => {}); }
    else if (a === 'fc') {
      const P = window.PIANO; if (!P || !P.addCard) { b.textContent = 'Flashcard non disponibili qui'; return; }
      P.addCard(`${m.t}: che cos'è e come funziona?`, m.sint + ' ' + m.passi.join(' '), 'psi', null);
      P.addCard(m.quiz.q, m.quiz.s, 'psi', null);
      S.data.fatte['mec:' + m.id] = 1; S.save(); b.disabled = true; b.textContent = 'Flashcard create';
    }
  };
  show(S.data.mec);
}

/* ---------- Sviluppo: biologia e psicologia sulla stessa barra dell'età ---------- */
const SVD = { bio: BIO, psi: PSI };
function svPage() {
  const el = $('v-sviluppo'); if (!el) return;
  const k = SVD[S.data.sv] ? S.data.sv : 'bio', D = SVD[k];
  /* l'ultima età scelta vale per entrambi i punti di vista (la psicologia parte dalla nascita) */
  if (S.data.anni != null) { const sc = scala(D.anchors); S.data.eta[D.id] = Math.round(Math.max(0, Math.min(1000, sc.toP(Math.max(D.stadi[0].da, S.data.anni))))); }
  const tabs = `<div class="pills sv-tabs" role="tablist" aria-label="Punto di vista">${[['bio', 'Biologia del sistema nervoso'], ['psi', 'Psicologia']].map(([x, t]) => `<button class="pill" type="button" role="tab" data-svk="${x}" aria-selected="${x === k}" aria-pressed="${x === k}">${t}</button>`).join('')}</div>`;
  etaPage(D, el, tabs);
  if (!el.dataset.svw) {
    el.dataset.svw = '1';
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-svk]'); if (!b || b.dataset.svk === S.data.sv) return;
      for (const d of Object.values(SVD)) playTok[d.id] = (playTok[d.id] || 0) + 1;
      S.data.sv = b.dataset.svk; S.save(); svPage();
      const nb = el.querySelector(`[data-svk="${S.data.sv}"]`); if (nb) nb.focus();
    });
  }
}
L.show_sviluppo = svPage;
L.show_svbio = () => etaPage(BIO);
L.show_svpsi = () => etaPage(PSI);
L.show_psimec = mecPage;
L.MENTE = { BIO, PSI, MEC, scala, fmtEta };
const vecchi = () => { const h = location.hash.slice(1); if ((h === 'svbio' || h === 'svpsi') && !$('v-' + h) && $('v-sviluppo')) { S.data.sv = h === 'svpsi' ? 'psi' : 'bio'; S.save(); location.replace('#sviluppo'); return true; } };
window.addEventListener('hashchange', vecchi);
/* se l'app si apre già su una di queste pagine (lab.js è partito prima di questo file) */
if (!vecchi()) { const h = location.hash.slice(1); if (L['show_' + h] && ['sviluppo', 'svbio', 'svpsi', 'psimec'].includes(h)) L['show_' + h](); }
})();
