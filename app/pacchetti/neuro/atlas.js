{
/* Atlante schematico del sistema nervoso. Tavole disegnate con curve morbide (Catmull-Rom),
   ogni struttura è cliccabile e ha una scheda. Testi scritti da noi: nessun dato esterno. */
const $ = i => document.getElementById(i);
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const W = 820, CX = 410;

/* ---------- geometria ---------- */
function blob(p) {
  const n = p.length; let d = `M${p[0][0]},${p[0][1]}`;
  for (let i = 0; i < n; i++) {
    const a = p[(i - 1 + n) % n], b = p[i], c = p[(i + 1) % n], e = p[(i + 2) % n];
    const c1 = [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6], c2 = [c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6];
    d += `C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${c[0]},${c[1]}`;
  }
  return d + 'Z';
}
function curve(p) {
  let d = `M${p[0][0]},${p[0][1]}`;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], e = p[Math.min(p.length - 1, i + 2)];
    const c1 = [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6], c2 = [c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6];
    d += `C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${c[0]},${c[1]}`;
  }
  return d;
}
const mir = p => p.map(([x, y]) => [2 * CX - x, y]);
const SK = 'stroke="#4a3f63" stroke-width="1.3" stroke-linejoin="round"';
const g = (s, inner) => `<g class="st" data-s="${s}">${inner}</g>`;
const B = (s, p, f, both) => g(s, `<path d="${blob(p)}" fill="${f}" ${SK}/>` + (both ? `<path d="${blob(mir(p))}" fill="${f}" ${SK}/>` : ''));
const E = (s, cx, cy, rx, ry, f, both, rot) => g(s, `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${f}" ${SK}${rot ? ` transform="rotate(${rot} ${cx} ${cy})"` : ''}/>` + (both ? `<ellipse cx="${2 * CX - cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${f}" ${SK}${rot ? ` transform="rotate(${-rot} ${2 * CX - cx} ${cy})"` : ''}/>` : ''));
const Ln = (s, p, col, w, both) => { const one = q => `<path d="${curve(q)}" fill="none" stroke="transparent" stroke-width="${Math.max(16, w + 10)}" stroke-linecap="round"/><path d="${curve(q)}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`; return g(s, one(p) + (both ? one(mir(p)) : '')); };
const deco = (d, f, st) => `<path d="${d}" fill="${f || 'none'}" stroke="${st || '#4a3f63'}" stroke-width="1.2" pointer-events="none"/>`;
const txt = (x, y, t, a) => `<text x="${x}" y="${y}" class="ttl" text-anchor="${a || 'middle'}">${t}</text>`;

/* ---------- strutture: nome, inglese, descrizione, funzione, connessioni, clinica ---------- */
const S = {
  frontal: ['Lobo frontale', 'Frontal lobe', 'Davanti al solco centrale e sopra il solco laterale. Comprende corteccia motoria, premotoria, area di Broca e corteccia prefrontale.', 'Pianificazione ed esecuzione del movimento, funzioni esecutive, memoria di lavoro, decisioni, comportamento sociale, linguaggio espressivo.', 'Con gangli della base e talamo (circuiti cortico-striato-talamo-corticali), con tutti gli altri lobi tramite fasci associativi.', 'Lesioni prefrontali: disinibizione, apatia, deficit esecutivi (caso Phineas Gage). Demenza frontotemporale.'],
  parietal: ['Lobo parietale', 'Parietal lobe', 'Tra solco centrale, solco parieto-occipitale e solco laterale.', 'Somatosensibilità, integrazione multisensoriale, schema corporeo, attenzione spaziale, prassia.', 'Riceve dal talamo (VPL, VPM, pulvinar); invia alla corteccia premotoria (via dorsale "dove/come").', 'Lesione destra: neglect spaziale sinistro. Sinistra: aprassia, sindrome di Gerstmann (giro angolare).'],
  temporal: ['Lobo temporale', 'Temporal lobe', 'Sotto il solco laterale (scissura di Silvio).', 'Udito (corteccia uditiva primaria), comprensione del linguaggio (Wernicke), riconoscimento di oggetti e volti (via ventrale), memoria (parte mediale: ippocampo).', 'Con ippocampo e amigdala nella parte mediale; con il lobo frontale tramite fascicolo uncinato e arcuato.', 'Epilessia del lobo temporale; nell\'Alzheimer la corteccia entorinale è tra le prime colpite.'],
  occipital: ['Lobo occipitale', 'Occipital lobe', 'Polo posteriore dell\'emisfero, dietro il solco parieto-occipitale.', 'Visione: corteccia visiva primaria (V1, area 17) lungo il solco calcarino e aree associative visive.', 'Riceve le radiazioni ottiche dal corpo genicolato laterale; invia alle vie dorsale (parietale) e ventrale (temporale).', 'Lesione di V1: emianopsia omonima controlaterale, spesso con risparmio maculare.'],
  precentral: ['Giro precentrale', 'Precentral gyrus (M1)', 'Davanti al solco centrale: corteccia motoria primaria, area 4 di Brodmann, con l\'homunculus motorio.', 'Comanda i movimenti volontari della metà controlaterale del corpo.', 'Origine di gran parte del fascio corticospinale (cellule di Betz nello strato V) e corticobulbare.', 'Lesione: paresi controlaterale con segni del primo motoneurone (spasticità, Babinski).'],
  postcentral: ['Giro postcentrale', 'Postcentral gyrus (S1)', 'Dietro il solco centrale: corteccia somatosensoriale primaria, aree 3, 1, 2.', 'Tatto, propriocezione, dolore e temperatura della metà controlaterale del corpo (homunculus sensitivo).', 'Riceve dal talamo VPL (corpo) e VPM (faccia).', 'Lesione: perdita della sensibilità discriminativa controlaterale (astereognosia).'],
  broca: ['Area di Broca', 'Broca\'s area (44, 45)', 'Giro frontale inferiore, pars opercularis e triangularis, di solito a sinistra.', 'Produzione del linguaggio, sintassi, programmazione articolatoria.', 'Collegata all\'area di Wernicke dal fascicolo arcuato.', 'Afasia di Broca: eloquio non fluente e telegrafico, comprensione relativamente conservata.'],
  wernicke: ['Area di Wernicke', 'Wernicke\'s area (22)', 'Parte posteriore del giro temporale superiore, di solito a sinistra.', 'Comprensione del linguaggio parlato e scritto.', 'Fascicolo arcuato verso Broca; connessioni con giro angolare e sopramarginale.', 'Afasia di Wernicke: eloquio fluente ma senza senso, comprensione compromessa.'],
  a1: ['Corteccia uditiva primaria', 'Primary auditory cortex (41, 42)', 'Giri temporali trasversi di Heschl, nascosti dentro il solco laterale.', 'Analisi dei suoni con mappa tonotopica.', 'Riceve dal corpo genicolato mediale del talamo.', 'Una lesione unilaterale dà deficit lievi, perché le vie uditive sono bilaterali.'],
  angular: ['Giro angolare', 'Angular gyrus (39)', 'Lobulo parietale inferiore, attorno alla fine del solco temporale superiore.', 'Lettura, calcolo, integrazione semantica e multimodale.', 'Con Wernicke, cortecce visive e prefrontali.', 'Sindrome di Gerstmann: agrafia, acalculia, agnosia digitale, confusione destra-sinistra.'],
  cerebellum: ['Cervelletto', 'Cerebellum', 'Nella fossa cranica posteriore, dietro il tronco, unito a esso dai tre peduncoli cerebellari.', 'Coordinazione, equilibrio, tono, apprendimento motorio; ruolo anche cognitivo.', 'Ingressi da fibre muschiose (ponte, midollo) e rampicanti (oliva inferiore); uscita tramite nuclei profondi verso talamo e nucleo rosso.', 'Atassia omolaterale, dismetria, tremore intenzionale, nistagmo. Atassie spinocerebellari.'],
  pons: ['Ponte', 'Pons', 'Parte del tronco encefalico tra mesencefalo e bulbo.', 'Stazione tra corteccia e cervelletto (nuclei pontini); contiene nuclei dei nervi V, VI, VII, VIII; centri respiratori; locus coeruleus.', 'Peduncolo cerebellare medio verso il cervelletto; vie lunghe ascendenti e discendenti.', 'Mielinolisi pontina centrale; sindrome locked-in da infarto della base del ponte.'],
  medulla: ['Bulbo (midollo allungato)', 'Medulla oblongata', 'Parte più bassa del tronco, continua nel midollo spinale al forame magno.', 'Centri vitali cardiovascolari e respiratori, riflessi di deglutizione, tosse, vomito; nuclei dei nervi IX, X, XI, XII.', 'Piramidi (fascio corticospinale) che si incrociano nella decussazione; olive inferiori verso il cervelletto.', 'Sindrome di Wallenberg (bulbare laterale, arteria PICA).'],
  cord: ['Midollo spinale', 'Spinal cord', 'Dal forame magno a L1-L2 nell\'adulto, poi cauda equina.', 'Conduce le vie ascendenti e discendenti e contiene i circuiti dei riflessi e dei generatori di ritmo locomotorio.', 'Radici dorsali (sensitive) e ventrali (motorie) per 31 paia di nervi spinali.', 'Lesioni midollari, SLA (motoneuroni), sclerosi multipla.'],
  cc: ['Corpo calloso', 'Corpus callosum', 'Grande commessura di sostanza bianca tra i due emisferi: rostro, ginocchio, corpo, splenio.', 'Trasferisce informazioni tra emisferi omologhi.', 'Fibre commissurali tra aree corticali corrispondenti.', 'Callosotomia: sindrome da disconnessione (studi split-brain di Sperry). Agenesia del corpo calloso.'],
  fornix: ['Fornice', 'Fornix', 'Fascio arcuato sotto il corpo calloso, dall\'ippocampo ai corpi mammillari.', 'Principale via di uscita dell\'ippocampo; parte del circuito di Papez per la memoria.', 'Fimbria dell\'ippocampo → crura → corpo → colonne → corpi mammillari e setto.', 'Lesione bilaterale: amnesia anterograda.'],
  septum: ['Setto pellucido', 'Septum pellucidum', 'Sottile lamina tra i corni frontali dei ventricoli laterali, tra corpo calloso e fornice.', 'Struttura di separazione; vicino ai nuclei settali coinvolti nel sistema limbico.', 'Si connette con fornice e corpo calloso.', 'Cavum septi pellucidi; assenza nella displasia setto-ottica.'],
  thalamus: ['Talamo', 'Thalamus', 'Massa ovoidale del diencefalo ai lati del terzo ventricolo.', 'Smista e modula le informazioni verso la corteccia: sensibilità, motricità, vigilanza, attenzione. Il "cancello" della corteccia.', 'Nuclei specifici: VPL/VPM (somatosensoriale), CGL (visione), CGM (udito), VA/VL (motorio, da gangli della base e cervelletto), anteriore (Papez), pulvinar.', 'Ictus talamico: perdita sensitiva controlaterale, dolore talamico (Dejerine-Roussy).'],
  hypothal: ['Ipotalamo', 'Hypothalamus', 'Sotto il talamo, sul pavimento del terzo ventricolo.', 'Omeostasi: temperatura, fame, sete, ritmo circadiano (nucleo soprachiasmatico), controllo endocrino e del sistema nervoso autonomo.', 'Con ipofisi (asse ipotalamo-ipofisi), tronco, sistema limbico.', 'Diabete insipido, disturbi del sonno e dell\'alimentazione, sindromi endocrine.'],
  pituitary: ['Ipofisi', 'Pituitary gland', 'Nella sella turcica, unita all\'ipotalamo dal peduncolo ipofisario.', 'Adenoipofisi: GH, ACTH, TSH, FSH, LH, prolattina. Neuroipofisi: libera ADH e ossitocina prodotte nell\'ipotalamo.', 'Sistema portale ipofisario e tratto ipotalamo-ipofisario.', 'Adenomi ipofisari: possono comprimere il chiasma ottico (emianopsia bitemporale).'],
  chiasm: ['Chiasma ottico', 'Optic chiasm', 'Davanti al peduncolo ipofisario, dove si uniscono i nervi ottici.', 'Le fibre delle emiretine nasali si incrociano: ogni emisfero riceve il campo visivo controlaterale.', 'Nervi ottici → chiasma → tratti ottici → corpo genicolato laterale.', 'Compressione da adenoma ipofisario: emianopsia bitemporale.'],
  mammillary: ['Corpi mammillari', 'Mammillary bodies', 'Due piccole sporgenze nella parte posteriore dell\'ipotalamo.', 'Memoria: stazione del circuito di Papez.', 'Ricevono dal fornice, inviano al nucleo anteriore del talamo (tratto mammillo-talamico).', 'Atrofici nella sindrome di Wernicke-Korsakoff (carenza di tiamina).'],
  pineal: ['Epifisi (ghiandola pineale)', 'Pineal gland', 'Nell\'epitalamo, sopra i collicoli superiori.', 'Secerne melatonina di notte: regola il ritmo sonno-veglia.', 'Controllata dal nucleo soprachiasmatico tramite una via simpatica.', 'Pinealomi: compressione del tetto (sindrome di Parinaud) e idrocefalo.'],
  midbrain: ['Mesencefalo', 'Midbrain', 'Parte superiore del tronco: tetto (dorsale), tegmento, peduncoli cerebrali (ventrali).', 'Riflessi visivi e uditivi, movimenti oculari (nervi III, IV), sostanza nera e nucleo rosso per il movimento.', 'Acquedotto cerebrale al centro; vie lunghe nei peduncoli.', 'Sindrome di Weber (III + emiplegia controlaterale); Parkinson (sostanza nera).'],
  tectum: ['Tetto (collicoli)', 'Tectum (colliculi)', 'Parte dorsale del mesencefalo: due collicoli superiori e due inferiori.', 'Collicoli superiori: orientamento dello sguardo e riflessi visivi. Inferiori: stazione della via uditiva.', 'Superiori: retina e corteccia visiva. Inferiori: dal lemnisco laterale al corpo genicolato mediale.', 'Sindrome di Parinaud (paralisi dello sguardo verticale) da compressione.'],
  aqueduct: ['Acquedotto cerebrale', 'Cerebral aqueduct (Sylvius)', 'Canale stretto nel mesencefalo tra terzo e quarto ventricolo.', 'Fa passare il liquor.', 'Circondato dalla sostanza grigia periacqueduttale.', 'Stenosi: idrocefalo ostruttivo (dilatazione di ventricoli laterali e terzo).'],
  v4: ['Quarto ventricolo', 'Fourth ventricle', 'Tra ponte e bulbo (davanti) e cervelletto (dietro).', 'Raccoglie il liquor dall\'acquedotto e lo invia nello spazio subaracnoideo.', 'Forame di Magendie (mediano) e forami di Luschka (laterali); in basso il canale centrale.', 'Malformazione di Dandy-Walker; tumori della fossa posteriore (medulloblastoma, ependimoma).'],
  cingulate: ['Giro del cingolo', 'Cingulate gyrus', 'Sulla faccia mediale, sopra il corpo calloso.', 'Emozioni, motivazione, monitoraggio dell\'errore e del conflitto (cingolo anteriore), dolore affettivo, memoria (posteriore).', 'Parte del circuito di Papez; riceve dal nucleo anteriore del talamo; cingolo verso il paraippocampo.', 'Alterato in depressione e dolore cronico; bersaglio di neuromodulazione.'],
  v1: ['Corteccia visiva primaria', 'Primary visual cortex (V1, 17)', 'Sui due labbri del solco calcarino, nel lobo occipitale mediale (corteccia striata).', 'Prima analisi corticale di orientamento, contrasto, colore, profondità, con mappa retinotopica.', 'Riceve le radiazioni ottiche dal corpo genicolato laterale; invia a V2 e alle vie dorsale e ventrale.', 'Lesione: emianopsia omonima controlaterale; cecità corticale se bilaterale.'],
  ac: ['Commessura anteriore', 'Anterior commissure', 'Piccolo fascio davanti alle colonne del fornice.', 'Collega i lobi temporali e le strutture olfattive dei due lati.', 'Fibre commissurali.', 'Punto di riferimento (linea AC-PC) negli atlanti di neuroimaging.'],
  cortex: ['Corteccia cerebrale', 'Cerebral cortex', 'Sostanza grigia in superficie, a sei strati (neocorteccia).', 'Funzioni sensitive, motorie e associative superiori.', 'Strati II-III: connessioni cortico-corticali; IV: ingresso dal talamo; V: uscita verso tronco e midollo; VI: verso il talamo.', 'Malformazioni dello sviluppo corticale; demenze.'],
  white: ['Sostanza bianca', 'White matter', 'Assoni mielinizzati sotto la corteccia.', 'Collega le aree tra loro (fibre associative), i due emisferi (commissurali) e la corteccia con le strutture sottostanti (proiezione).', 'Corona radiata, capsula interna, corpo calloso, fascicoli associativi.', 'Sclerosi multipla, leucodistrofie, danno della sostanza bianca nell\'invecchiamento.'],
  latvent: ['Ventricolo laterale', 'Lateral ventricle', 'Cavità a forma di C in ogni emisfero: corno frontale, corpo, atrio, corno occipitale, corno temporale.', 'Contiene liquor prodotto dai plessi corioidei.', 'Comunica con il terzo ventricolo tramite i forami interventricolari di Monro.', 'Dilatazione nell\'idrocefalo e nell\'atrofia cerebrale.'],
  caudate: ['Nucleo caudato', 'Caudate nucleus', 'Nucleo a forma di C lungo la parete del ventricolo laterale: testa, corpo, coda.', 'Parte dello striato: apprendimento di abitudini, controllo cognitivo e motorio.', 'Riceve da corteccia e sostanza nera compatta; invia a globo pallido e sostanza nera reticolata.', 'Atrofia del caudato nella malattia di Huntington.'],
  putamen: ['Putamen', 'Putamen', 'Lateralmente al globo pallido, separato dalla capsula interna rispetto a caudato e talamo.', 'Striato motorio: selezione e avvio dei movimenti.', 'Riceve da corteccia motoria e dopamina dalla sostanza nera compatta; invia al globo pallido.', 'Perdita di dopamina nel putamen: sintomi del Parkinson.'],
  gp: ['Globo pallido', 'Globus pallidus (GPe, GPi)', 'Medialmente al putamen; segmento esterno e interno.', 'GPi: uscita inibitoria dei gangli della base verso il talamo. GPe: nodo della via indiretta.', 'GPi → talamo VA/VL; GPe → nucleo subtalamico.', 'Bersaglio della stimolazione cerebrale profonda (GPi) nel Parkinson e nella distonia.'],
  intcap: ['Capsula interna', 'Internal capsule', 'Sostanza bianca tra caudato e talamo (medialmente) e nucleo lenticolare (lateralmente): braccio anteriore, ginocchio, braccio posteriore.', 'Vi passano le vie tra corteccia e sottocorticali: corticospinale e corticobulbare, radiazioni talamiche.', 'Continua in alto nella corona radiata e in basso nei peduncoli cerebrali.', 'Piccoli infarti lacunari: emiplegia controlaterale pura motoria.'],
  insula: ['Insula', 'Insular cortex', 'Corteccia nascosta in profondità nel solco laterale, coperta dagli opercoli.', 'Interocezione, gusto, consapevolezza corporea, emozioni, dolore.', 'Con amigdala, cingolo anteriore, talamo.', 'Coinvolta nelle dipendenze e nei disturbi d\'ansia.'],
  v3: ['Terzo ventricolo', 'Third ventricle', 'Cavità stretta sulla linea mediana tra i due talami.', 'Contiene liquor; il pavimento è l\'ipotalamo.', 'Dai ventricoli laterali tramite i forami di Monro; verso l\'acquedotto.', 'Cisti colloide del terzo ventricolo: idrocefalo acuto.'],
  hippo: ['Ippocampo', 'Hippocampus', 'Nel lobo temporale mediale, sul pavimento del corno temporale del ventricolo laterale.', 'Formazione di nuove memorie dichiarative, navigazione spaziale (place cells), LTP.', 'Ingresso dalla corteccia entorinale (via perforante); circuito trisinaptico DG → CA3 → CA1; uscita tramite subiculum e fornice.', 'Colpito presto nell\'Alzheimer; sclerosi ippocampale nell\'epilessia; caso H.M.'],
  stn: ['Nucleo subtalamico', 'Subthalamic nucleus', 'Piccolo nucleo sotto il talamo, sopra la sostanza nera.', 'Nodo eccitatorio (glutammatergico) della via indiretta dei gangli della base.', 'Riceve da GPe e corteccia; eccita GPi e sostanza nera reticolata.', 'Lesione: emiballismo controlaterale. Bersaglio principale della DBS nel Parkinson.'],
  peduncle: ['Peduncolo cerebrale', 'Cerebral peduncle (crus)', 'Parte ventrale del mesencefalo.', 'Contiene fibre corticospinali, corticobulbari e corticopontine.', 'Continua la capsula interna verso ponte e piramidi.', 'Sindrome di Weber: lesione del peduncolo e del III nervo.'],
  pyramid: ['Piramide bulbare', 'Medullary pyramid', 'Rilievo sulla faccia anteriore del bulbo, ai lati della fessura mediana.', 'Contiene il fascio corticospinale; in basso circa l\'85-90% delle fibre si incrocia nella decussazione piramidale.', 'Le fibre incrociate formano il corticospinale laterale; quelle dirette il corticospinale anteriore.', 'Una lesione sopra la decussazione dà deficit controlaterale; sotto, omolaterale.'],
  olive: ['Oliva inferiore', 'Inferior olive', 'Rilievo laterale alla piramide nel bulbo.', 'Fonte delle fibre rampicanti verso il cervelletto: segnale di errore per l\'apprendimento motorio.', 'Fibre olivocerebellari attraverso il peduncolo cerebellare inferiore.', 'Ipertrofia olivare dopo lesioni del triangolo di Guillain-Mollaret (tremore palatale).'],
  n1: ['I · Nervo olfattivo', 'Olfactory nerve (CN I)', 'Fila di assoni dall\'epitelio olfattivo attraverso la lamina cribrosa al bulbo olfattivo.', 'Olfatto. Unico senso che arriva alla corteccia senza passare prima dal talamo.', 'Bulbo → tratto olfattivo → corteccia piriforme, amigdala, entorinale.', 'Anosmia dopo traumi; anosmia precoce nel Parkinson e nell\'Alzheimer.'],
  n2: ['II · Nervo ottico', 'Optic nerve (CN II)', 'Assoni delle cellule gangliari retiniche, dal bulbo oculare al chiasma. In realtà è un tratto del sistema nervoso centrale.', 'Visione.', 'Chiasma → tratto ottico → corpo genicolato laterale e collicolo superiore.', 'Neurite ottica (sclerosi multipla); papilledema da ipertensione endocranica.'],
  n3: ['III · Nervo oculomotore', 'Oculomotor nerve (CN III)', 'Esce dalla fossa interpeduncolare del mesencefalo.', 'Muove retto superiore, inferiore, mediale, obliquo inferiore ed elevatore della palpebra; parasimpatico per miosi e accomodazione (ganglio ciliare).', 'Nucleo oculomotore e nucleo di Edinger-Westphal.', 'Paralisi: occhio "in basso e fuori", ptosi, midriasi (aneurisma della comunicante posteriore).'],
  n4: ['IV · Nervo trocleare', 'Trochlear nerve (CN IV)', 'Unico nervo che esce dalla faccia dorsale del tronco, sotto i collicoli inferiori, e si incrocia.', 'Muove l\'obliquo superiore (sguardo in basso e all\'interno).', 'Nucleo trocleare nel mesencefalo.', 'Paralisi: diplopia scendendo le scale, testa inclinata dal lato opposto.'],
  n5: ['V · Nervo trigemino', 'Trigeminal nerve (CN V)', 'Esce dalla faccia laterale del ponte; tre branche: oftalmica, mascellare, mandibolare.', 'Sensibilità della faccia; motorio per i muscoli masticatori.', 'Nuclei sensitivi principale, mesencefalico e spinale; nucleo motorio.', 'Nevralgia del trigemino; riflesso corneale (afferenza V, efferenza VII).'],
  n6: ['VI · Nervo abducente', 'Abducens nerve (CN VI)', 'Esce al solco tra ponte e bulbo, vicino alla linea mediana.', 'Muove il retto laterale (abduzione dell\'occhio).', 'Nucleo nel ponte, sotto il collicolo facciale.', 'Paralisi: occhio deviato all\'interno, spesso falso segno localizzatore nell\'ipertensione endocranica.'],
  n7: ['VII · Nervo faciale', 'Facial nerve (CN VII)', 'Esce all\'angolo ponto-cerebellare.', 'Muscoli mimici, gusto dei 2/3 anteriori della lingua, ghiandole lacrimali e salivari (sottomandibolare, sottolinguale), stapedio.', 'Nucleo motorio del faciale, nucleo salivatorio superiore, nucleo del tratto solitario.', 'Paralisi di Bell (periferica: tutta l\'emifaccia); centrale: risparmia la fronte.'],
  n8: ['VIII · Nervo vestibolococleare', 'Vestibulocochlear nerve (CN VIII)', 'Esce all\'angolo ponto-cerebellare, dietro il VII.', 'Udito (coclea) ed equilibrio (vestibolo e canali semicircolari).', 'Nuclei cocleari e vestibolari tra ponte e bulbo.', 'Schwannoma vestibolare (neurinoma dell\'acustico): ipoacusia, acufeni.'],
  n9: ['IX · Nervo glossofaringeo', 'Glossopharyngeal nerve (CN IX)', 'Esce dal solco dietro l\'oliva, nel bulbo.', 'Gusto e sensibilità del 1/3 posteriore della lingua, faringe, seno carotideo; parotide (parasimpatico).', 'Nucleo ambiguo, salivatorio inferiore, tratto solitario.', 'Riflesso faringeo (afferenza IX, efferenza X).'],
  n10: ['X · Nervo vago', 'Vagus nerve (CN X)', 'Esce dal solco dietro l\'oliva e scende fino all\'addome.', 'Principale nervo parasimpatico: cuore, polmoni, intestino; muscoli di faringe e laringe; sensibilità viscerale.', 'Nucleo motore dorsale del vago, nucleo ambiguo, tratto solitario.', 'Lesione: disfagia, disfonia, ugola deviata verso il lato sano. Stimolazione vagale per epilessia e depressione.'],
  n11: ['XI · Nervo accessorio', 'Accessory nerve (CN XI)', 'Radici spinali dai segmenti C1-C5 che salgono nel cranio e poi escono dal forame giugulare.', 'Muove sternocleidomastoideo e trapezio.', 'Nucleo spinale accessorio nel midollo cervicale.', 'Lesione: difficoltà a ruotare la testa e ad alzare la spalla.'],
  n12: ['XII · Nervo ipoglosso', 'Hypoglossal nerve (CN XII)', 'Esce dal solco tra piramide e oliva.', 'Muscoli della lingua.', 'Nucleo dell\'ipoglosso nel bulbo.', 'Lesione periferica: lingua che devia verso il lato leso, con atrofia e fascicolazioni.'],
  olfbulb: ['Bulbo olfattivo', 'Olfactory bulb', 'Sulla faccia inferiore del lobo frontale, sopra la lamina cribrosa.', 'Prima elaborazione degli odori nei glomeruli; neurogenesi adulta in molti mammiferi.', 'Cellule mitrali → tratto olfattivo.', 'Corpi di Lewy presenti già nelle prime fasi del Parkinson.'],
  dhorn: ['Corno dorsale', 'Dorsal horn', 'Parte posteriore della sostanza grigia: lamine di Rexed I-VI.', 'Riceve ed elabora le informazioni sensitive, soprattutto dolore e temperatura (sostanza gelatinosa, lamina II).', 'Afferenze dalle radici dorsali; origine del sistema anterolaterale.', 'Teoria del cancello del dolore (Melzack e Wall); sensibilizzazione centrale.'],
  vhorn: ['Corno ventrale', 'Ventral horn', 'Parte anteriore della sostanza grigia: lamina IX.', 'Contiene i motoneuroni α e γ che innervano i muscoli scheletrici.', 'Ricevono dal fascio corticospinale e dagli interneuroni; escono nelle radici ventrali.', 'Degenerano nella SLA e nella SMA; colpiti dalla poliomielite.'],
  lhorn: ['Corno laterale', 'Lateral horn (IML)', 'Colonna intermediolaterale, solo nei segmenti T1-L2 (e S2-S4 per il parasimpatico).', 'Neuroni pregangliari del sistema simpatico.', 'Gli assoni escono con le radici ventrali e raggiungono la catena simpatica.', 'Lesioni sopra T6: disreflessia autonomica.'],
  canal: ['Canale centrale', 'Central canal', 'Al centro della sostanza grigia, rivestito di ependima.', 'Continuazione del sistema ventricolare.', 'In alto si apre nel quarto ventricolo.', 'Siringomielia: cavità che distrugge le fibre crociate del dolore (anestesia "a mantellina").'],
  gracilis: ['Fascicolo gracile', 'Fasciculus gracilis', 'Parte mediale delle colonne dorsali.', 'Tatto fine, vibrazione e propriocezione dell\'arto inferiore e del tronco sotto T6.', 'Primo neurone nel ganglio spinale → nucleo gracile del bulbo → lemnisco mediale → talamo VPL.', 'Deficit nella degenerazione combinata (carenza di B12) e nella tabe dorsale.'],
  cuneatus: ['Fascicolo cuneato', 'Fasciculus cuneatus', 'Parte laterale delle colonne dorsali, presente sopra T6.', 'Tatto fine, vibrazione e propriocezione dell\'arto superiore.', 'Nucleo cuneato del bulbo → lemnisco mediale → talamo VPL.', 'Segno di Romberg positivo nelle lesioni delle colonne dorsali.'],
  spthal: ['Sistema anterolaterale (spinotalamico)', 'Anterolateral system', 'Nel funicolo laterale e anteriore.', 'Dolore, temperatura, tatto grossolano del lato opposto.', 'Neuroni del corno dorsale → incrociano nella commessura bianca anteriore → talamo VPL.', 'Sindrome di Brown-Séquard: perdita di dolore e temperatura controlaterale alla lesione.'],
  dscb: ['Fascio spinocerebellare dorsale', 'Dorsal spinocerebellar tract', 'Alla periferia del funicolo laterale, in dietro.', 'Propriocezione inconscia dell\'arto inferiore verso il cervelletto.', 'Nucleo di Clarke (T1-L2) → peduncolo cerebellare inferiore, stesso lato.', 'Coinvolto nell\'atassia di Friedreich.'],
  vscb: ['Fascio spinocerebellare ventrale', 'Ventral spinocerebellar tract', 'Alla periferia del funicolo laterale, in avanti.', 'Informa il cervelletto sull\'attività dei circuiti spinali dell\'arto inferiore.', 'Incrocia due volte; entra dal peduncolo cerebellare superiore.', 'Atassie spinocerebellari.'],
  lcst: ['Fascio corticospinale laterale', 'Lateral corticospinal tract', 'Nel funicolo laterale.', 'Movimenti volontari fini, soprattutto delle parti distali degli arti.', 'Dalla corteccia motoria, incrociato nella decussazione piramidale, ai motoneuroni del corno ventrale.', 'Lesione: paresi omolaterale sotto la lesione midollare, con segni del primo motoneurone.'],
  acst: ['Fascio corticospinale anteriore', 'Anterior corticospinal tract', 'Nel funicolo anteriore, vicino alla fessura mediana.', 'Muscoli assiali e prossimali.', 'Fibre non incrociate nelle piramidi, che si incrociano a livello del segmento di destinazione.', 'Contribuisce al recupero motorio dopo lesioni unilaterali.'],
  rubro: ['Fascio rubrospinale', 'Rubrospinal tract', 'Nel funicolo laterale, davanti al corticospinale laterale.', 'Facilita i flessori dell\'arto superiore.', 'Dal nucleo rosso, incrociato nel mesencefalo.', 'Rigidità decorticata (flessione degli arti superiori) con il nucleo rosso integro.'],
  vestsp: ['Fascio vestibolospinale', 'Vestibulospinal tract', 'Nel funicolo anteriore.', 'Postura ed equilibrio: facilita gli estensori antigravitari.', 'Dai nuclei vestibolari.', 'Rigidità decerebrata (estensione) per lesioni sopra i nuclei vestibolari.'],
  retsp: ['Fasci reticolospinali', 'Reticulospinal tracts', 'Nei funicoli anteriore e laterale.', 'Postura, locomozione, tono muscolare, controllo autonomo.', 'Dalla formazione reticolare del ponte e del bulbo.', 'Importanti nel recupero dopo ictus.'],
  droot: ['Radice dorsale e ganglio', 'Dorsal root and ganglion', 'Radice posteriore con il ganglio spinale, che contiene i corpi dei neuroni sensitivi pseudounipolari.', 'Porta tutte le informazioni sensitive dal corpo al midollo (legge di Bell-Magendie).', 'Neuroni del ganglio → corno dorsale o colonne dorsali.', 'Herpes zoster (latente nel ganglio): eruzione lungo un dermatomero.'],
  vroot: ['Radice ventrale', 'Ventral root', 'Radice anteriore.', 'Porta le fibre motorie (e pregangliari autonome) dal midollo ai muscoli.', 'Assoni dei motoneuroni del corno ventrale e del corno laterale.', 'Radicolopatie da ernia del disco.'],
  symchain: ['Catena simpatica', 'Sympathetic trunk', 'Catena di gangli ai lati della colonna vertebrale, dal collo al coccige.', 'Smista le fibre simpatiche verso vasi, ghiandole sudoripare, cuore, polmoni, testa.', 'Pregangliari dal corno laterale T1-L2 (acetilcolina, recettori nicotinici); postgangliari soprattutto noradrenergiche.', 'Sindrome di Horner (ptosi, miosi, anidrosi) per lesione della via simpatica verso la testa.'],
  prevert: ['Gangli prevertebrali', 'Prevertebral ganglia', 'Davanti all\'aorta: celiaco, mesenterico superiore e inferiore.', 'Simpatico verso i visceri addominali e pelvici: riduce motilità e secrezione, contrae gli sfinteri.', 'Ricevono i nervi splancnici, che attraversano la catena senza fare sinapsi.', 'Blocco del plesso celiaco per il dolore da tumore del pancreas.'],
  adrenal: ['Midollare del surrene', 'Adrenal medulla', 'Parte interna della ghiandola surrenale.', 'Funziona come un ganglio simpatico: le cellule cromaffini liberano adrenalina (circa 80%) e noradrenalina nel sangue.', 'Riceve direttamente fibre pregangliari dai nervi splancnici.', 'Feocromocitoma: crisi ipertensive.'],
  vagusans: ['Nervo vago (parasimpatico)', 'Vagus nerve', 'Fibre parasimpatiche dal nucleo motore dorsale del vago.', 'Rallenta il cuore, restringe i bronchi, aumenta motilità e secrezioni digestive fino alla flessura colica sinistra.', 'Sinapsi in gangli vicini o dentro gli organi; postgangliari colinergiche (recettori muscarinici).', 'Sincope vasovagale; l\'atropina blocca l\'effetto vagale sul cuore.'],
  cranpara: ['Parasimpatico craniale (III, VII, IX)', 'Cranial parasympathetic outflow', 'Fibre dei nervi III, VII e IX.', 'III: miosi e accomodazione (ganglio ciliare). VII: lacrime e saliva (gangli pterigopalatino e sottomandibolare). IX: parotide (ganglio otico).', 'Nuclei di Edinger-Westphal, salivatori superiore e inferiore.', 'Midriasi fissa nella compressione del III; collirio midriatico (antimuscarinico).'],
  sacpara: ['Parasimpatico sacrale (S2-S4)', 'Pelvic splanchnic nerves', 'Nervi splancnici pelvici dai segmenti S2-S4.', 'Svuotamento della vescica (contrae il detrusore), defecazione, erezione.', 'Sinapsi in gangli vicini agli organi pelvici.', 'Lesioni della cauda equina: ritenzione urinaria.'],
  hypans: ['Ipotalamo e controllo autonomo', 'Hypothalamus (autonomic control)', 'Centro di comando del sistema nervoso autonomo.', 'Coordina le risposte simpatiche e parasimpatiche con quelle endocrine e comportamentali.', 'Al tronco (nucleo del tratto solitario, centri bulbari) e al midollo (corno laterale).', 'Disregolazioni autonome nelle lesioni ipotalamiche.'],
  o_eye: ['Occhio (pupilla)', 'Eye (pupil)', 'Muscoli dell\'iride.', 'Simpatico: midriasi (dilatatore, α1). Parasimpatico: miosi e accomodazione (sfintere e muscolo ciliare, M3).', 'Simpatico dal ganglio cervicale superiore; parasimpatico dal ganglio ciliare (III).', 'Sindrome di Horner; pupille puntiformi da oppioidi.'],
  o_heart: ['Cuore', 'Heart', 'Nodo senoatriale, atrioventricolare e miocardio.', 'Simpatico: aumenta frequenza e forza di contrazione (β1). Parasimpatico: riduce la frequenza (M2).', 'Simpatico dai gangli cervicali e toracici alti; vago.', 'Beta-bloccanti; bradicardia da stimolazione vagale.'],
  o_lung: ['Polmoni', 'Lungs', 'Muscolatura liscia dei bronchi e ghiandole.', 'Simpatico: broncodilatazione (β2). Parasimpatico: broncocostrizione e secrezione (M3).', 'Gangli toracici; vago.', 'Agonisti β2 e antimuscarinici nell\'asma e nella BPCO.'],
  o_gut: ['Stomaco e intestino', 'Gastrointestinal tract', 'Muscolatura liscia, ghiandole e sistema nervoso enterico.', 'Parasimpatico: aumenta motilità e secrezioni, rilascia gli sfinteri. Simpatico: il contrario.', 'Vago e parasimpatico sacrale; gangli prevertebrali; plessi mienterico e sottomucoso.', 'Il sistema nervoso enterico è coinvolto presto nel Parkinson (ipotesi di Braak).'],
  o_blad: ['Vescica', 'Urinary bladder', 'Detrusore e sfinteri.', 'Parasimpatico: contrae il detrusore (minzione, M3). Simpatico: rilascia il detrusore (β3) e contrae lo sfintere interno (α1): riempimento.', 'Nervi pelvici (S2-S4) e ipogastrico (simpatico).', 'Vescica neurologica dopo lesione midollare; antimuscarinici per la vescica iperattiva.'],
  o_sal: ['Ghiandole salivari', 'Salivary glands', 'Parotide, sottomandibolare, sottolinguale.', 'Parasimpatico: saliva abbondante e acquosa. Simpatico: saliva scarsa e densa.', 'Parasimpatico da VII e IX; simpatico dal ganglio cervicale superiore.', 'Bocca secca come effetto avverso degli antimuscarinici e degli antidepressivi triciclici.'],
  ica: ['Arteria carotide interna', 'Internal carotid artery', 'Entra nel cranio dal canale carotideo, attraversa il seno cavernoso e si divide in cerebrale anteriore e media.', 'Circolazione anteriore: porta circa l\'80% del sangue all\'encefalo.', 'Rami: oftalmica, comunicante posteriore, corioidea anteriore, cerebrali anteriore e media.', 'Stenosi carotidea: attacchi ischemici transitori e amaurosi fugace.'],
  aca: ['Arteria cerebrale anteriore', 'Anterior cerebral artery', 'Corre sulla faccia mediale dell\'emisfero sopra il corpo calloso.', 'Irrora la faccia mediale dei lobi frontale e parietale (area motoria e sensitiva di gamba e piede).', 'Unita alla controlaterale dalla comunicante anteriore.', 'Ictus: deficit della gamba controlaterale, abulia, incontinenza.'],
  acoa: ['Arteria comunicante anteriore', 'Anterior communicating artery', 'Breve ponte tra le due cerebrali anteriori.', 'Chiude il poligono di Willis in avanti e permette il compenso tra i due lati.', 'Unisce le due ACA.', 'Sede più frequente degli aneurismi a bacca (emorragia subaracnoidea).'],
  mca: ['Arteria cerebrale media', 'Middle cerebral artery', 'Continuazione laterale della carotide interna nel solco laterale.', 'Irrora la faccia laterale dell\'emisfero (faccia e braccio delle aree motoria e sensitiva, aree del linguaggio) e, con le lenticolostriate, gangli della base e capsula interna.', 'Rami lenticolostriati, rami corticali superiore e inferiore.', 'L\'ictus più frequente: emiparesi di faccia e braccio, afasia (a sinistra), neglect (a destra).'],
  pcoa: ['Arteria comunicante posteriore', 'Posterior communicating artery', 'Unisce la carotide interna con la cerebrale posteriore.', 'Collega circolazione anteriore e posteriore.', 'Tra ICA e PCA.', 'Un suo aneurisma può comprimere il III nervo (midriasi).'],
  pca: ['Arteria cerebrale posteriore', 'Posterior cerebral artery', 'Ramo terminale della basilare, gira attorno al mesencefalo.', 'Irrora lobo occipitale, faccia inferiore del temporale, talamo e mesencefalo.', 'Rami talamoperforanti e calcarini.', 'Emianopsia omonima controlaterale con risparmio maculare.'],
  basilar: ['Arteria basilare', 'Basilar artery', 'Nasce dall\'unione delle due vertebrali al confine tra bulbo e ponte e sale davanti al ponte.', 'Irrora ponte, cervelletto, mesencefalo e, con le cerebrali posteriori, lobi occipitali.', 'Rami: AICA, pontini, cerebellare superiore, cerebrali posteriori.', 'Trombosi della basilare: sindrome locked-in, coma.'],
  vert: ['Arteria vertebrale', 'Vertebral artery', 'Sale nei forami trasversari delle vertebre cervicali ed entra dal forame magno.', 'Circolazione posteriore: bulbo, cervelletto, midollo cervicale.', 'Rami: PICA, arterie spinali anteriore e posteriori.', 'Dissezione vertebrale dopo traumi del collo.'],
  pica: ['Arteria cerebellare postero-inferiore', 'Posterior inferior cerebellar artery (PICA)', 'Ramo della vertebrale.', 'Irrora bulbo laterale e faccia inferiore del cervelletto.', 'Dall\'arteria vertebrale.', 'Sindrome di Wallenberg: disfagia, Horner, perdita del dolore sulla faccia dallo stesso lato e sul corpo dal lato opposto.'],
  aica: ['Arteria cerebellare antero-inferiore', 'Anterior inferior cerebellar artery (AICA)', 'Primo grande ramo della basilare.', 'Irrora ponte laterale, cervelletto anteriore, orecchio interno (arteria labirintica).', 'Dalla basilare.', 'Sindrome pontina laterale: paralisi del faciale, sordità, atassia.'],
  sca: ['Arteria cerebellare superiore', 'Superior cerebellar artery', 'Ramo della basilare appena sotto la sua divisione nelle cerebrali posteriori.', 'Irrora la faccia superiore del cervelletto e parte del mesencefalo.', 'Dalla basilare.', 'Può comprimere il trigemino (nevralgia).'],
  monro: ['Forami di Monro', 'Interventricular foramina', 'Aperture tra ciascun ventricolo laterale e il terzo ventricolo.', 'Passaggio del liquor.', 'Uniscono ventricoli laterali e terzo ventricolo.', 'Ostruiti da cisti colloide: idrocefalo dei ventricoli laterali.'],
  choroid: ['Plessi corioidei', 'Choroid plexus', 'Villi vascolari rivestiti da ependima specializzato, nei ventricoli.', 'Producono circa 500 ml di liquor al giorno; barriera sangue-liquor.', 'Presenti nei ventricoli laterali, nel terzo e nel quarto.', 'Papillomi dei plessi corioidei (eccesso di liquor).'],
  arach: ['Granulazioni aracnoidee', 'Arachnoid granulations', 'Estroflessioni dell\'aracnoide nei seni venosi della dura madre, soprattutto il seno sagittale superiore.', 'Riassorbono il liquor nel sangue venoso.', 'Dallo spazio subaracnoideo al seno sagittale superiore.', 'Riassorbimento ridotto: idrocefalo comunicante (per esempio dopo meningite o emorragia).'],
  sas: ['Spazio subaracnoideo', 'Subarachnoid space', 'Tra aracnoide e pia madre, attorno a encefalo e midollo, con le cisterne.', 'Contiene il liquor che protegge e fa galleggiare l\'encefalo; vi corrono le grandi arterie.', 'Riceve il liquor dai forami del quarto ventricolo.', 'Emorragia subaracnoidea; puntura lombare sotto L2.'],
  luschka: ['Forami di Luschka e Magendie', 'Foramina of Luschka and Magendie', 'Aperture del quarto ventricolo: due laterali (Luschka) e una mediana (Magendie).', 'Fanno uscire il liquor nello spazio subaracnoideo.', 'Verso la cisterna magna e le cisterne laterali.', 'Atresia nella malformazione di Dandy-Walker.'],
  bg_ctx: ['Corteccia (ingresso dei gangli della base)', 'Cortex', 'Corteccia motoria, premotoria, prefrontale, limbica.', 'Invia il comando di partenza dei circuiti dei gangli della base.', 'Glutammato verso lo striato (eccitatorio) e il nucleo subtalamico (via iperdiretta).', 'Il circuito torna alla corteccia attraverso il talamo: anello cortico-striato-talamo-corticale.'],
  bg_str1: ['Striato · neuroni D1 (via diretta)', 'Striatum, D1 medium spiny neurons', 'Neuroni spinosi medi GABAergici con recettori D1, che contengono sostanza P e dinorfina.', 'Via diretta: inibiscono GPi e SNr → disinibiscono il talamo → favoriscono il movimento.', 'Corteccia → striato D1 → GPi/SNr.', 'La dopamina eccita i D1: con poca dopamina (Parkinson) la via diretta si indebolisce.'],
  bg_str2: ['Striato · neuroni D2 (via indiretta)', 'Striatum, D2 medium spiny neurons', 'Neuroni spinosi medi GABAergici con recettori D2, che contengono encefalina.', 'Via indiretta: inibiscono GPe → disinibiscono il nucleo subtalamico → più inibizione del talamo → frenano il movimento.', 'Striato D2 → GPe → STN → GPi.', 'La dopamina inibisce i D2. Nell\'Huntington degenerano presto i neuroni D2: corea.'],
  bg_gpe: ['Globo pallido esterno', 'External globus pallidus (GPe)', 'Segmento esterno del pallido.', 'Freno tonico del nucleo subtalamico.', 'Riceve dallo striato D2; inibisce l\'STN e anche il GPi.', 'Attività oscillatoria anomala nel Parkinson.'],
  bg_gpi: ['GPi / sostanza nera reticolata', 'GPi / SNr (output)', 'Nuclei di uscita dei gangli della base.', 'Inibiscono di continuo il talamo motorio: il movimento parte quando questa inibizione si toglie.', 'GABA → talamo VA/VL; la SNr inibisce anche il collicolo superiore (saccadi).', 'DBS del GPi nella distonia e nel Parkinson.'],
  bg_stn: ['Nucleo subtalamico (circuito)', 'Subthalamic nucleus', 'Unico nucleo glutammatergico dei gangli della base.', 'Eccita il GPi: aumenta il freno sul movimento. Via iperdiretta per fermare un\'azione.', 'Riceve da GPe e corteccia; eccita GPi/SNr.', 'Iperattivo nel Parkinson: bersaglio della DBS.'],
  bg_thal: ['Talamo motorio (VA/VL)', 'Motor thalamus (VA/VL)', 'Nuclei ventrale anteriore e ventrale laterale.', 'Eccita la corteccia motoria quando il pallido lo libera dall\'inibizione.', 'Glutammato verso la corteccia.', 'Talamotomia del VIM per il tremore essenziale.'],
  bg_snc: ['Sostanza nera compatta', 'Substantia nigra pars compacta (SNc)', 'Neuroni dopaminergici pigmentati (neuromelanina) nel mesencefalo.', 'Dopamina allo striato: eccita la via diretta (D1) e inibisce l\'indiretta (D2), quindi facilita il movimento.', 'Via nigrostriatale.', 'Nel Parkinson i sintomi compaiono quando nello striato manca già il 70% o più della dopamina.'],
  m_sc: ['Collicolo superiore', 'Superior colliculus', 'Tetto del mesencefalo all\'altezza del III nervo.', 'Orienta gli occhi e la testa verso stimoli visivi, uditivi e tattili (saccadi).', 'Riceve da retina, corteccia visiva e frontale; inibito dalla SNr.', 'Visione cieca (blindsight) attraverso le vie extragenicolate.'],
  m_pag: ['Sostanza grigia periacqueduttale', 'Periaqueductal gray (PAG)', 'Attorno all\'acquedotto cerebrale.', 'Controllo discendente del dolore (analgesia oppioide), risposte di difesa, vocalizzazione.', 'Verso il nucleo del rafe magno e il corno dorsale.', 'Bersaglio degli oppioidi; stimolazione per il dolore refrattario.'],
  m_red: ['Nucleo rosso', 'Red nucleus', 'Nel tegmento mesencefalico, rosato per il ferro.', 'Controllo motorio degli arti superiori; via rubrospinale; circuito con il cervelletto.', 'Riceve dal nucleo dentato del cervelletto; invia al midollo e all\'oliva inferiore.', 'Sindrome di Benedikt (tremore e III nervo).'],
  m_sn: ['Sostanza nera', 'Substantia nigra', 'Tra tegmento e peduncolo: parte compatta (dopaminergica) e reticolata (GABAergica).', 'Compatta: dopamina allo striato. Reticolata: uscita dei gangli della base.', 'Via nigrostriatale; SNr → talamo e collicolo superiore.', 'Degenerazione della parte compatta con corpi di Lewy nel Parkinson.'],
  m_vta: ['Area tegmentale ventrale', 'Ventral tegmental area (VTA)', 'Sulla linea mediana del mesencefalo, accanto alla sostanza nera.', 'Dopamina della ricompensa e della motivazione (errore di predizione della ricompensa).', 'Vie mesolimbica (nucleo accumbens) e mesocorticale (prefrontale).', 'Centrale nelle dipendenze e nella schizofrenia (ipotesi dopaminergica).'],
  m_ml: ['Lemnisco mediale', 'Medial lemniscus', 'Fascio del tegmento.', 'Porta tatto fine e propriocezione al talamo VPL.', 'Dai nuclei gracile e cuneato (incrociato nel bulbo) al talamo.', 'Lesioni mediali del tronco: perdita del tatto fine controlaterale.'],
  m_3n: ['Nucleo oculomotore', 'Oculomotor nucleus', 'Davanti alla sostanza grigia periacqueduttale, all\'altezza del collicolo superiore.', 'Motoneuroni del III nervo e nucleo di Edinger-Westphal (parasimpatico).', 'Le fibre attraversano il tegmento ed escono nella fossa interpeduncolare.', 'Lesione nucleare: ptosi bilaterale.'],
  p_hip: ['Ippocampo (circuito)', 'Hippocampus', 'Lobo temporale mediale.', 'Codifica dei ricordi episodici; consolidamento.', 'Uscita: subiculum → fornice.', 'Amnesia anterograda dopo lesione bilaterale (H.M.).'],
  p_fx: ['Fornice (circuito)', 'Fornix', 'Fascio arcuato.', 'Porta l\'uscita dell\'ippocampo ai corpi mammillari.', 'Ippocampo → corpi mammillari.', 'Lesioni dopo chirurgia del terzo ventricolo: amnesia.'],
  p_mb: ['Corpi mammillari (circuito)', 'Mammillary bodies', 'Ipotalamo posteriore.', 'Stazione di memoria.', 'Tratto mammillo-talamico verso il nucleo anteriore del talamo.', 'Korsakoff.'],
  p_at: ['Nucleo anteriore del talamo', 'Anterior thalamic nucleus', 'Polo anteriore del talamo.', 'Memoria episodica e orientamento spaziale (cellule di direzione della testa).', 'Verso il giro del cingolo.', 'Infarti talamici anteriori: amnesia.'],
  p_cg: ['Giro del cingolo (circuito)', 'Cingulate gyrus', 'Faccia mediale.', 'Unisce emozione e memoria.', 'Cingolo → giro paraippocampale.', 'Cingolotomia (storica) per il dolore e il disturbo ossessivo-compulsivo.'],
  p_ec: ['Corteccia entorinale e paraippocampale', 'Entorhinal / parahippocampal cortex', 'Lobo temporale mediale.', 'Porta d\'ingresso all\'ippocampo; cellule a griglia (grid cells, Nobel 2014).', 'Via perforante verso il giro dentato.', 'Tra le prime aree con grovigli di tau nell\'Alzheimer (stadi di Braak I-II).'],
  p_amy: ['Amigdala', 'Amygdala', 'Davanti all\'ippocampo nel lobo temporale.', 'Paura, valore emotivo degli stimoli, memoria emotiva.', 'Con ipotalamo, PAG, corteccia prefrontale, ippocampo; stria terminale.', 'Sindrome di Klüver-Bucy (bilaterale); iperattiva nei disturbi d\'ansia e nel PTSD.']
};

/* ---------- colori ---------- */
const C = { fr: '#9db8f5', pa: '#f6cd7f', te: '#97d8ad', oc: '#f2a6bb', cb: '#c7adf3', bs: '#e9bf96', sc: '#dfae86', m1: '#6f94ea', s1: '#f0ac4c', ar: '#4f73d6', ar2: '#3aa874', cc: '#f4efe6', gm: '#b9b0c9', dien: '#f3a8c7', vent: '#8fd3f0', bg: '#9ad0c2', lim: '#f5b880', nerve: '#e8c25a', art: '#d9475a', sym: '#e07a3f', par: '#3f8fd9', org: '#efe4f7' };

/* ---------- tavole ---------- */
const PL = [];
/* 1. Vista laterale */
PL.push({ id: 'lat', t: 'Encefalo · vista laterale', sub: 'Emisfero sinistro, davanti a sinistra. Le linee scure sono il solco centrale (verticale) e il solco laterale.', vb: '0 0 820 560', svg: () => [
  B('frontal', [[150, 300], [140, 235], [175, 160], [240, 110], [320, 88], [425, 82], [405, 150], [385, 220], [362, 298], [300, 315], [262, 330], [205, 330], [165, 318]], C.fr),
  B('parietal', [[425, 82], [505, 82], [585, 118], [592, 200], [598, 265], [560, 262], [520, 252], [455, 275], [362, 298], [385, 220], [405, 150]], C.pa),
  B('occipital', [[585, 118], [645, 160], [682, 230], [672, 300], [645, 345], [610, 362], [598, 265], [592, 200]], C.oc),
  B('temporal', [[262, 330], [300, 315], [362, 298], [455, 275], [520, 252], [560, 262], [598, 265], [610, 362], [560, 376], [505, 382], [440, 398], [380, 414], [320, 408], [272, 388], [245, 360]], C.te),
  B('precentral', [[388, 84], [425, 82], [405, 150], [385, 220], [362, 298], [328, 306], [350, 222], [370, 150]], C.m1),
  B('postcentral', [[425, 82], [462, 83], [443, 152], [423, 222], [402, 290], [362, 298], [385, 220], [405, 150]], C.s1),
  E('broca', 282, 296, 30, 17, '#4767c9', false, -12),
  E('angular', 568, 222, 24, 18, '#e39a2e'),
  E('a1', 452, 292, 26, 10, '#58b97c', false, -15),
  E('wernicke', 552, 285, 32, 15, '#2e9e66', false, -8),
  E('v1', 664, 286, 14, 34, '#e0708f'),
  B('cerebellum', [[520, 392], [562, 380], [622, 368], [662, 345], [692, 372], [692, 420], [660, 452], [600, 462], [548, 450], [515, 425]], C.cb),
  deco('M545,410 C590,400 640,392 680,380 M540,430 C590,424 640,415 684,404 M555,448 C600,444 640,434 670,424', 'none', '#7d62b8'),
  B('pons', [[452, 388], [490, 384], [512, 398], [516, 430], [505, 452], [478, 460], [455, 448], [446, 418]], C.bs),
  B('medulla', [[458, 452], [480, 460], [506, 452], [503, 498], [468, 500]], '#e3b07f'),
  B('cord', [[467, 498], [504, 498], [500, 548], [471, 548]], C.sc),
  deco('M425,82 L405,150 L385,220 L362,298', 'none', '#2b2240'), deco('M262,330 C330,305 420,282 520,252', 'none', '#2b2240')
], labels: [['frontal', 230, 190, 90, 150], ['precentral', 392, 150, 300, 40], ['postcentral', 432, 140, 470, 40], ['parietal', 520, 160, 640, 60], ['angular', 568, 222, 760, 175], ['occipital', 650, 250, 760, 250], ['v1', 668, 300, 760, 320], ['broca', 270, 296, 100, 330], ['temporal', 380, 360, 300, 470], ['a1', 452, 292, 110, 400], ['wernicke', 560, 285, 760, 360], ['cerebellum', 640, 430, 760, 470], ['pons', 482, 420, 360, 500], ['medulla', 486, 478, 360, 530], ['cord', 486, 530, 600, 540]] });
/* 2. Sagittale mediana */
PL.push({ id: 'sag', t: 'Sezione sagittale mediana', sub: 'Faccia mediale dell\'emisfero destro, davanti a sinistra.', vb: '0 0 820 560', svg: () => [
  B('cortex', [[140, 290], [130, 215], [180, 130], [280, 88], [400, 72], [520, 82], [620, 130], [680, 210], [684, 290], [660, 335], [615, 355], [560, 360], [520, 365], [470, 370], [420, 362], [360, 352], [300, 342], [240, 336], [180, 322]], '#ddd6ea'),
  B('cingulate', [[252, 238], [246, 196], [280, 160], [350, 142], [440, 138], [520, 150], [568, 186], [578, 220], [556, 224], [530, 192], [470, 168], [390, 166], [318, 176], [282, 204], [276, 236]], C.lim),
  B('cc', [[262, 242], [258, 208], [292, 182], [360, 172], [440, 170], [505, 182], [536, 212], [536, 246], [514, 252], [505, 228], [470, 206], [410, 196], [348, 200], [308, 216], [292, 240], [290, 262], [272, 260]], C.cc),
  B('septum', [[300, 224], [330, 210], [380, 206], [420, 210], [386, 226], [350, 238], [322, 256], [304, 246]], '#eadff6'),
  Ln('fornix', [[505, 252], [470, 236], [410, 228], [360, 240], [332, 262], [332, 296], [384, 330]], '#ffffff', 7),
  E('thalamus', 425, 272, 54, 30, C.dien),
  B('hypothal', [[332, 296], [356, 290], [384, 296], [398, 308], [392, 334], [368, 340], [344, 334], [334, 320]], '#f7c6da'),
  E('ac', 318, 282, 7, 7, '#ffffff'),
  E('chiasm', 320, 342, 14, 7, C.nerve),
  E('mammillary', 394, 340, 9, 9, '#c67aa6'),
  g('pituitary', `<path d="M357,338 L352,360" stroke="#4a3f63" stroke-width="5" stroke-linecap="round"/><ellipse cx="350" cy="370" rx="16" ry="11" fill="#e79bb7" ${SK}/>`),
  E('pineal', 503, 286, 11, 7, '#b38bd0', false, 20),
  B('midbrain', [[430, 302], [470, 298], [502, 304], [506, 360], [478, 366], [446, 360], [432, 340]], C.bs),
  B('tectum', [[504, 300], [524, 296], [538, 312], [532, 326], [542, 340], [534, 356], [508, 362]], '#d99b6a'),
  Ln('aqueduct', [[503, 314], [505, 340], [508, 372]], C.vent, 4),
  B('pons', [[440, 362], [478, 366], [506, 372], [510, 404], [508, 430], [482, 442], [448, 438], [430, 412], [430, 382]], '#e9bf96'),
  B('medulla', [[448, 436], [482, 442], [508, 432], [504, 500], [470, 502]], '#e3b07f'),
  B('cord', [[470, 500], [504, 500], [501, 548], [473, 548]], C.sc),
  B('v4', [[510, 376], [548, 402], [512, 432]], C.vent),
  B('cerebellum', [[516, 372], [560, 352], [622, 356], [654, 388], [664, 428], [645, 462], [600, 474], [556, 468], [524, 446], [520, 410]], C.cb),
  deco('M560,410 L640,380 M560,410 L650,415 M560,410 L630,455 M560,410 L590,365 M520,410 L560,410', 'none', '#f4efe6'),
  E('v1', 640, 262, 16, 40, '#e0708f', false, -25)
], labels: [['cingulate', 340, 150, 200, 50], ['cc', 420, 186, 420, 40], ['fornix', 470, 236, 620, 60], ['thalamus', 440, 268, 760, 130], ['septum', 350, 222, 100, 200], ['ac', 318, 282, 100, 260], ['hypothal', 362, 312, 100, 320], ['chiasm', 318, 342, 100, 375], ['pituitary', 350, 372, 100, 425], ['mammillary', 394, 342, 100, 470], ['pineal', 506, 286, 760, 210], ['v1', 650, 262, 760, 260], ['tectum', 532, 330, 760, 320], ['aqueduct', 506, 350, 760, 360], ['v4', 525, 405, 760, 400], ['cerebellum', 620, 440, 760, 445], ['midbrain', 470, 330, 300, 500], ['pons', 470, 405, 300, 530], ['medulla', 482, 470, 760, 505], ['cord', 488, 530, 760, 535]] });
/* 3. Coronale */
PL.push({ id: 'cor', t: 'Sezione coronale (al livello del talamo)', sub: 'Vista frontale: la metà sinistra del disegno è l\'emisfero destro.', vb: '0 0 820 520', svg: () => [
  B('cortex', [[410, 92], [300, 84], [190, 118], [138, 210], [126, 300], [150, 382], [196, 438], [262, 464], [326, 450], [370, 432], [410, 428], [450, 432], [494, 450], [558, 464], [624, 438], [670, 382], [694, 300], [682, 210], [630, 118], [520, 84]], '#cfc6de'),
  B('white', [[410, 130], [310, 124], [218, 152], [178, 228], [170, 300], [188, 368], [228, 408], [280, 424], [330, 414], [370, 402], [410, 398], [450, 402], [490, 414], [540, 424], [592, 408], [632, 368], [650, 300], [642, 228], [602, 152], [510, 124]], C.cc),
  deco('M410,92 L410,180', 'none', '#2b2240'),
  B('insula', [[226, 238], [238, 262], [240, 310], [228, 332], [214, 300], [214, 262]], '#b9aed0', true),
  B('cc', [[298, 192], [350, 172], [410, 166], [470, 172], [522, 192], [516, 208], [470, 192], [410, 188], [350, 192], [304, 208]], '#f9f5ee'),
  B('latvent', [[332, 210], [370, 202], [402, 208], [404, 232], [380, 238], [352, 232], [336, 224]], C.vent, true),
  E('caudate', 322, 228, 20, 15, C.bg, true),
  E('thalamus', 372, 284, 30, 42, C.dien, true),
  B('v3', [[404, 244], [416, 244], [416, 330], [404, 330]], C.vent),
  B('intcap', [[322, 236], [344, 246], [343, 320], [322, 338], [314, 300]], '#dfe3f2', true),
  E('putamen', 276, 278, 22, 44, '#7fbfae', true),
  E('gp', 305, 284, 11, 30, '#b5ddd2', true),
  B('hypothal', [[394, 332], [426, 332], [420, 362], [400, 362]], '#f7c6da'),
  E('stn', 368, 338, 13, 6, '#e3a356', true, -10),
  E('fornix', 398, 214, 5, 5, '#ffffff'), E('fornix', 422, 214, 5, 5, '#ffffff'),
  B('temporal', [[196, 438], [230, 402], [262, 396], [300, 404], [326, 450], [262, 464]], '#bdd9c6', true),
  E('hippo', 300, 422, 20, 11, C.lim, true, -20)
], labels: [['cortex', 200, 150, 90, 70], ['white', 240, 190, 90, 120], ['cc', 410, 176, 520, 30], ['latvent', 360, 220, 600, 60], ['caudate', 322, 228, 90, 180], ['insula', 225, 290, 90, 270], ['putamen', 276, 270, 90, 320], ['gp', 305, 290, 120, 360], ['intcap', 333, 280, 730, 130], ['thalamus', 452, 284, 730, 200], ['v3', 410, 300, 730, 260], ['stn', 452, 338, 730, 320], ['hypothal', 410, 350, 730, 380], ['hippo', 520, 422, 730, 440], ['temporal', 250, 445, 110, 480], ['fornix', 422, 214, 600, 100]] });
/* 4. Tronco e nervi cranici */
PL.push({ id: 'cn', t: 'Tronco encefalico e nervi cranici', sub: 'Vista ventrale. A destra i numeri romani dei nervi cranici; dal chiasma partono i tratti ottici.', vb: '0 0 820 600', svg: () => {
  const L = [];
  L.push(Ln('n1', [[372, 118], [355, 70], [345, 22]], C.nerve, 6, true));
  L.push(Ln('n2', [[402, 112], [388, 80], [372, 50]], C.nerve, 7, true));
  L.push(E('chiasm', 410, 118, 26, 9, C.nerve));
  L.push(E('olfbulb', 345, 20, 10, 15, '#f0d46b', true));
  L.push(deco('M396,122 C380,132 368,142 360,156 M424,122 C440,132 452,142 460,156', 'none', C.nerve).replace('stroke-width="1.2"', 'stroke-width="6"'));
  L.push(B('peduncle', [[352, 150], [398, 150], [404, 176], [396, 218], [362, 220], [350, 190]], C.bs, true));
  L.push(E('mammillary', 403, 162, 6, 6, '#c67aa6', true));
  L.push(E('pons', 410, 268, 84, 52, '#e9bf96'));
  L.push(B('pyramid', [[388, 320], [406, 320], [404, 440], [394, 440]], '#f2cfa9', true));
  L.push(E('olive', 368, 360, 11, 28, '#e0a16a', true));
  L.push(B('medulla', [[352, 318], [370, 318], [380, 320], [388, 330], [392, 440], [384, 440], [372, 420], [358, 380], [350, 340]], '#e3b07f', true));
  L.push(B('cord', [[384, 440], [436, 440], [432, 572], [388, 572]], C.sc));
  L.push(Ln('n3', [[398, 214], [370, 230], [318, 236]], C.nerve, 6, true));
  L.push(Ln('n4', [[352, 196], [325, 205], [300, 216]], C.nerve, 3, true));
  L.push(Ln('n5', [[334, 262], [300, 260], [262, 262]], C.nerve, 9, true));
  L.push(Ln('n6', [[400, 318], [372, 326], [328, 342]], C.nerve, 4, true));
  L.push(Ln('n7', [[340, 300], [305, 302], [268, 306]], C.nerve, 5, true));
  L.push(Ln('n8', [[346, 312], [312, 322], [272, 334]], C.nerve, 6, true));
  L.push(Ln('n9', [[358, 340], [320, 352], [282, 362]], C.nerve, 4, true));
  L.push(Ln('n10', [[358, 366], [318, 378], [280, 394]], C.nerve, 5, true));
  L.push(Ln('n11', [[384, 520], [372, 470], [360, 420], [330, 412], [292, 420]], C.nerve, 4, true));
  L.push(Ln('n12', [[378, 382], [350, 396], [318, 430]], C.nerve, 4, true));
  const R = [['I', 482, 30], ['II', 456, 54], ['III', 512, 242], ['IV', 530, 216], ['V', 570, 268], ['VI', 498, 358], ['VII', 562, 312], ['VIII', 558, 344], ['IX', 546, 370], ['X', 548, 402], ['XI', 538, 428], ['XII', 506, 446]];
  for (const [r, x, y] of R) L.push(`<text x="${x}" y="${y}" class="ttl" pointer-events="none">${r}</text>`);
  return L;
}, labels: [['olfbulb', 345, 20, 150, 22], ['n1', 355, 70, 150, 62], ['n2', 388, 82, 150, 100], ['chiasm', 410, 118, 640, 110], ['mammillary', 417, 162, 640, 160], ['peduncle', 448, 190, 640, 200], ['n4', 306, 214, 150, 200], ['n3', 330, 234, 150, 238], ['pons', 450, 270, 680, 270], ['n5', 268, 262, 150, 270], ['n7', 274, 306, 150, 302], ['n8', 278, 334, 150, 334], ['n6', 334, 340, 150, 366], ['n9', 286, 362, 150, 398], ['n10', 284, 394, 150, 430], ['n12', 322, 428, 150, 462], ['n11', 298, 420, 150, 494], ['olive', 452, 360, 680, 360], ['pyramid', 420, 400, 680, 420], ['medulla', 440, 360, 680, 470], ['cord', 432, 520, 680, 530]] });
/* 5. Midollo spinale */
PL.push({ id: 'sc', t: 'Midollo spinale · sezione trasversale', sub: 'Segmento toracico. Dorsale in alto. A sinistra le vie ascendenti, a destra le discendenti.', vb: '0 0 820 540', svg: () => [
  g('cord', `<ellipse cx="410" cy="280" rx="230" ry="165" fill="#f4efe6" ${SK}/>`),
  deco('M410,115 L410,170', 'none', '#2b2240'), deco('M410,445 L410,402', 'none', '#2b2240'),
  g('canal', `<rect x="372" y="252" width="76" height="48" rx="10" fill="#c9a6b5"/><circle cx="410" cy="276" r="6" fill="${C.vent}" ${SK}/>`),
  B('dhorn', [[398, 254], [388, 232], [378, 200], [362, 165], [344, 135], [334, 126], [324, 132], [332, 152], [346, 192], [354, 228], [352, 254], [374, 260]], '#c9a6b5', true),
  B('lhorn', [[352, 252], [336, 262], [338, 284], [352, 294], [372, 284], [374, 260]], '#d98aa8', true),
  B('vhorn', [[352, 292], [338, 320], [324, 356], [326, 390], [348, 402], [376, 392], [394, 364], [404, 328], [400, 298], [372, 292]], '#c9a6b5', true),
  B('gracilis', [[408, 116], [408, 238], [398, 244], [393, 190], [392, 120]], '#9ec2f2', true),
  B('cuneatus', [[389, 120], [390, 190], [394, 242], [384, 236], [372, 206], [360, 170], [350, 136], [362, 122]], '#6f9fe8', true),
  B('dscb', [[232, 190], [258, 168], [272, 186], [252, 236], [228, 250], [214, 236]], '#f0b35a'),
  B('vscb', [[212, 262], [232, 262], [248, 300], [236, 338], [214, 318], [206, 290]], '#f5cf8c'),
  B('spthal', [[240, 342], [256, 306], [286, 330], [312, 380], [298, 410], [262, 392]], '#ec7a72'),
  B('lcst', [[592, 178], [616, 210], [618, 252], [596, 270], [568, 250], [566, 208]], '#7f6be0'),
  B('rubro', [[604, 278], [624, 280], [622, 312], [600, 308]], '#c06ad8'),
  B('retsp', [[560, 320], [596, 322], [600, 360], [566, 372], [548, 346]], '#a9a1d6'),
  B('vestsp', [[520, 386], [556, 380], [570, 400], [540, 420], [510, 410]], '#86c6e8'),
  B('acst', [[414, 404], [436, 392], [458, 404], [444, 432], [418, 436]], '#5e8be0'),
  Ln('droot', [[334, 128], [300, 96], [262, 72]], '#9ec2f2', 9),
  g('droot', `<ellipse cx="236" cy="60" rx="30" ry="18" fill="#9ec2f2" ${SK}/>`),
  Ln('vroot', [[346, 418], [316, 458], [290, 500]], '#c98a6a', 9)
], labels: [['gracilis', 400, 150, 470, 40], ['cuneatus', 372, 170, 560, 70], ['dhorn', 338, 150, 140, 150], ['droot', 236, 60, 100, 60], ['dscb', 240, 210, 90, 220, 'Spinocerebellare dorsale'], ['lhorn', 350, 274, 90, 280], ['vscb', 222, 296, 90, 330, 'Spinocerebellare ventrale'], ['spthal', 270, 360, 90, 400, 'Spinotalamico'], ['vhorn', 340, 360, 150, 470], ['vroot', 300, 482, 160, 515], ['canal', 410, 276, 640, 120], ['lcst', 600, 222, 740, 190, 'Corticospinale laterale'], ['rubro', 614, 296, 740, 280, 'Rubrospinale'], ['retsp', 576, 346, 740, 350, 'Reticolospinali'], ['vestsp', 540, 400, 740, 420, 'Vestibolospinale'], ['acst', 436, 418, 600, 500, 'Corticospinale anteriore']] });
/* 6. Mesencefalo */
PL.push({ id: 'mes', t: 'Mesencefalo · sezione trasversale', sub: 'Al livello del collicolo superiore. Dorsale in alto.', vb: '0 0 820 520', svg: () => [
  B('midbrain', [[410, 70], [520, 82], [600, 140], [628, 230], [600, 320], [560, 400], [470, 440], [410, 420], [350, 440], [260, 400], [220, 320], [192, 230], [220, 140], [300, 82]], '#f3e7d8'),
  B('m_sc', [[410, 76], [500, 86], [560, 126], [532, 150], [470, 140], [410, 146], [350, 140], [288, 150], [260, 126], [320, 86]], '#e7b783'),
  E('m_pag', 410, 180, 70, 46, '#d6c3e6'),
  E('aqueduct', 410, 176, 12, 18, C.vent),
  E('m_3n', 410, 236, 26, 12, '#f2a65a'),
  E('m_ml', 312, 262, 44, 14, '#9ec2f2', true, 28),
  E('m_red', 362, 292, 30, 28, '#e57a7a', true),
  E('m_vta', 410, 338, 22, 16, '#f6c15c'),
  B('m_sn', [[262, 330], [300, 320], [360, 334], [396, 360], [372, 378], [316, 366], [272, 356]], '#5c4a63', true),
  B('peduncle', [[236, 350], [270, 360], [330, 376], [386, 386], [380, 420], [330, 436], [272, 410]], '#e9bf96', true),
  Ln('n3', [[408, 250], [396, 320], [400, 410], [404, 470]], C.nerve, 5)
], labels: [['m_sc', 470, 110, 640, 60], ['m_pag', 460, 190, 700, 150], ['aqueduct', 410, 176, 700, 110], ['m_3n', 430, 236, 700, 230], ['m_ml', 500, 262, 700, 280], ['m_red', 458, 292, 700, 330], ['m_vta', 410, 338, 650, 470], ['m_sn', 300, 340, 110, 330], ['peduncle', 300, 400, 110, 420], ['n3', 404, 470, 300, 500], ['midbrain', 230, 220, 110, 200]] });
/* 7. Poligono di Willis */
PL.push({ id: 'wil', t: 'Poligono di Willis e arterie dell\'encefalo', sub: 'Vista ventrale della base dell\'encefalo.', vb: '0 0 820 560', svg: () => [
  deco(blob([[410, 40], [560, 60], [650, 150], [670, 280], [620, 420], [520, 520], [410, 540], [300, 520], [200, 420], [150, 280], [170, 150], [260, 60]]), '#f6f1fa', '#c8bcd9'),
  Ln('vert', [[372, 520], [380, 460], [396, 410], [410, 384]], C.art, 9, true),
  Ln('basilar', [[410, 386], [410, 300], [410, 236]], C.art, 12),
  Ln('pica', [[386, 440], [350, 452], [300, 470]], C.art, 4, true),
  Ln('aica', [[410, 340], [370, 346], [320, 360]], C.art, 4, true),
  Ln('sca', [[410, 250], [370, 252], [318, 262]], C.art, 5, true),
  Ln('pca', [[410, 236], [374, 222], [342, 222], [300, 248], [260, 290]], C.art, 7, true),
  Ln('pcoa', [[352, 220], [352, 180], [354, 150]], C.art, 4, true),
  g('ica', `<circle cx="352" cy="142" r="12" fill="${C.art}" ${SK}/><circle cx="468" cy="142" r="12" fill="${C.art}" ${SK}/>`),
  Ln('mca', [[342, 140], [290, 134], [230, 126], [190, 140]], C.art, 8, true),
  Ln('aca', [[358, 130], [384, 104], [398, 80], [400, 40]], C.art, 6, true),
  Ln('acoa', [[392, 98], [428, 98]], C.art, 4),
  deco('M410,236 C410,236 410,236 410,236', 'none')
], labels: [['aca', 398, 60, 260, 40], ['acoa', 410, 98, 600, 70], ['ica', 352, 142, 140, 100], ['mca', 230, 126, 140, 160], ['pcoa', 352, 185, 140, 210], ['pca', 300, 248, 140, 260], ['sca', 330, 260, 140, 310, 'Cerebellare superiore (SCA)'], ['basilar', 410, 300, 700, 300], ['aica', 330, 358, 140, 360, 'Cerebellare ant.-inf. (AICA)'], ['pica', 310, 466, 140, 450, 'Cerebellare post.-inf. (PICA)'], ['vert', 384, 470, 640, 480]] });
/* 8. Ventricoli e liquor */
PL.push({ id: 'ven', t: 'Ventricoli e circolazione del liquor', sub: 'Vista laterale sinistra, davanti a sinistra.', vb: '0 0 820 560', svg: () => [
  B('sas', [[150, 300], [140, 220], [180, 140], [260, 96], [380, 74], [520, 82], [620, 130], [680, 210], [690, 300], [670, 380], [620, 420], [540, 520], [470, 548], [440, 548], [430, 500], [380, 430], [300, 410], [220, 380], [170, 350]], '#e3f3fb'),
  deco(blob([[170, 300], [162, 225], [198, 156], [268, 116], [382, 96], [512, 104], [604, 148], [658, 220], [666, 296], [644, 360], [590, 395], [520, 400], [460, 410], [400, 412], [320, 396], [240, 366], [190, 340]]), '#f6f1fa', '#c8bcd9'),
  B('latvent', [[250, 230], [268, 196], [330, 172], [430, 168], [520, 186], [570, 226], [586, 280], [560, 296], [540, 262], [520, 250], [520, 300], [510, 352], [470, 376], [430, 370], [452, 340], [470, 300], [470, 254], [430, 232], [340, 228], [300, 246], [270, 256]], C.vent),
  E('monro', 340, 250, 8, 8, '#2a7fb0'),
  B('v3', [[336, 258], [372, 262], [410, 276], [424, 310], [400, 330], [360, 322], [340, 296]], '#6cc2e8'),
  Ln('aqueduct', [[420, 318], [446, 350], [466, 384]], '#4aa8d8', 6),
  B('v4', [[460, 382], [504, 404], [474, 440], [452, 420]], '#6cc2e8'),
  Ln('canal', [[470, 440], [468, 500], [466, 548]], '#4aa8d8', 3),
  E('luschka', 496, 432, 9, 9, '#2a7fb0'),
  g('choroid', `<path d="M300,236 C340,226 400,222 452,232 C480,240 500,252 512,268" fill="none" stroke="#d0569a" stroke-width="5" stroke-dasharray="2 5" stroke-linecap="round"/><path d="M366,288 C380,284 396,292 404,300" stroke="#d0569a" stroke-width="5" stroke-dasharray="2 5" fill="none" stroke-linecap="round"/>`),
  g('arach', `<path d="M300,82 C360,64 460,62 540,74" fill="none" stroke="#7b5ea7" stroke-width="10" stroke-linecap="round"/><circle cx="380" cy="84" r="7" fill="#b9a0de" ${SK}/><circle cx="440" cy="82" r="7" fill="#b9a0de" ${SK}/><circle cx="500" cy="84" r="7" fill="#b9a0de" ${SK}/>`)
], labels: [['arach', 440, 72, 440, 30], ['latvent', 300, 205, 140, 160], ['monro', 340, 250, 140, 240], ['choroid', 450, 232, 720, 130], ['v3', 380, 296, 140, 320], ['aqueduct', 444, 350, 720, 330], ['v4', 480, 410, 720, 400], ['luschka', 496, 432, 720, 450], ['canal', 467, 520, 720, 520], ['sas', 640, 300, 720, 250]] });
/* 9. Sistema nervoso autonomo */
PL.push({ id: 'ans', t: 'Sistema nervoso autonomo', sub: 'Simpatico (arancione, toraco-lombare) e parasimpatico (blu, cranio-sacrale).', vb: '0 0 820 600', svg: () => {
  const L = [];
  L.push(E('hypans', 410, 46, 44, 20, C.dien));
  L.push(B('medulla', [[392, 70], [428, 70], [426, 120], [394, 120]], C.bs));
  L.push(g('cord', `<rect x="396" y="120" width="28" height="420" rx="12" fill="${C.sc}" ${SK}/>`));
  for (const [t, y] of [['C', 150], ['T1', 210], ['L2', 380], ['S2–S4', 470]]) L.push(`<text x="430" y="${y}" class="ttl" text-anchor="start" pointer-events="none">${t}</text>`);
  L.push(g('lhorn', `<rect x="398" y="210" width="24" height="170" rx="6" fill="${C.sym}" opacity=".55"/>`));
  let ch = ''; for (let y = 140; y <= 520; y += 26) ch += `<circle cx="352" cy="${y}" r="7" fill="${C.sym}" ${SK}/>`;
  L.push(g('symchain', `<path d="M352,130 L352,530" stroke="${C.sym}" stroke-width="3"/>` + ch));
  L.push(g('prevert', `<circle cx="300" cy="330" r="12" fill="${C.sym}" ${SK}/><circle cx="292" cy="372" r="10" fill="${C.sym}" ${SK}/><circle cx="290" cy="412" r="9" fill="${C.sym}" ${SK}/><path d="M398,300 C360,300 330,314 300,330 M398,340 C360,350 320,364 292,372" stroke="${C.sym}" stroke-width="2.5" fill="none" stroke-dasharray="6 4"/>`));
  L.push(E('adrenal', 236, 352, 22, 14, '#f3b37a'));
  L.push(Ln('symchain', [[352, 150], [260, 120], [190, 90]], C.sym, 2.5));
  L.push(Ln('symchain', [[352, 176], [270, 150], [190, 132]], C.sym, 2.5));
  L.push(Ln('symchain', [[352, 230], [260, 220], [190, 210]], C.sym, 2.5));
  L.push(Ln('symchain', [[352, 260], [260, 280], [190, 290]], C.sym, 2.5));
  L.push(Ln('prevert', [[300, 330], [240, 400], [190, 410]], C.sym, 2.5));
  L.push(Ln('prevert', [[290, 412], [240, 470], [190, 500]], C.sym, 2.5));
  L.push(Ln('cranpara', [[428, 80], [520, 70], [620, 60]], C.par, 2.5));
  L.push(Ln('cranpara', [[428, 92], [520, 120], [620, 130]], C.par, 2.5));
  L.push(Ln('vagusans', [[428, 104], [470, 160], [520, 220], [620, 210]], C.par, 4));
  L.push(Ln('vagusans', [[520, 220], [560, 280], [620, 290]], C.par, 4));
  L.push(Ln('vagusans', [[540, 250], [580, 360], [620, 400]], C.par, 4));
  L.push(Ln('sacpara', [[424, 470], [520, 490], [620, 500]], C.par, 4));
  const O = [['o_eye', 170, 82, 620, 52], ['o_sal', 170, 132, 620, 130], ['o_heart', 170, 214, 620, 212], ['o_lung', 170, 290, 620, 290], ['o_gut', 170, 410, 620, 400], ['o_blad', 170, 500, 620, 500]];
  for (const [s, x1, y1, x2, y2] of O) L.push(g(s, `<rect x="${x1 - 150}" y="${y1 - 18}" width="170" height="36" rx="18" fill="${C.org}" ${SK}/><rect x="${x2}" y="${y2 - 18}" width="170" height="36" rx="18" fill="${C.org}" ${SK}/><text x="${x1 - 65}" y="${y1 + 5}" class="ttl" text-anchor="middle" style="fill:#1d1533">${H(S[s][0].split(' (')[0])}</text><text x="${x2 + 85}" y="${y2 + 5}" class="ttl" text-anchor="middle" style="fill:#1d1533">${H(S[s][0].split(' (')[0])}</text>`));
  return L;
}, labels: [['hypans', 366, 46, 250, 26], ['symchain', 352, 480, 250, 560], ['lhorn', 410, 300, 520, 330], ['prevert', 300, 330, 260, 250], ['adrenal', 236, 352, 120, 360], ['vagusans', 520, 220, 540, 160], ['cranpara', 520, 70, 560, 20], ['sacpara', 520, 490, 520, 540]] });
/* 10. Gangli della base */
PL.push({ id: 'bg', t: 'Circuiti dei gangli della base', sub: 'Verde = eccitazione (glutammato), rosso = inibizione (GABA), viola = dopamina. Frecce tratteggiate: via indiretta.', vb: '0 0 820 560', svg: () => {
  const box = (s, x, y, w, h, f, t) => g(s, `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="${f}" ${SK}/><text x="${x + w / 2}" y="${y + h / 2 + 5}" text-anchor="middle" class="ttl" style="fill:#1d1533">${H(t || (S[s][0].split(' (')[0].split(' · ')[0] === 'Striato' ? S[s][0].replace('Striato · ', '') : S[s][0].split(' (')[0]))}</text>`);
  const ar = (x1, y1, x2, y2, col, dash) => `<path d="M${x1},${y1} L${x2},${y2}" stroke="${col}" stroke-width="3" fill="none" marker-end="url(#ah-${col.slice(1)})"${dash ? ' stroke-dasharray="7 5"' : ''} pointer-events="none"/>`;
  const G = '#1f9d63', R = '#d64545', D = '#8a4fd6';
  const defs = `<defs>${[G, R, D].map(c => `<marker id="ah-${c.slice(1)}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${c}"/></marker>`).join('')}</defs>`;
  return [defs,
    box('bg_ctx', 290, 30, 240, 54, '#c9d7fb'),
    box('bg_str1', 120, 150, 220, 54, '#bfe3d8'), box('bg_str2', 480, 150, 220, 54, '#bfe3d8'),
    box('bg_snc', 350, 258, 140, 54, '#e1cdf7', 'SN compatta'),
    box('bg_gpe', 500, 260, 180, 50, '#d9ecf5'),
    box('bg_stn', 500, 370, 180, 50, '#f7d9a8'),
    box('bg_gpi', 110, 368, 240, 54, '#f5c8c8', 'GPi / SN reticolata'),
    box('bg_thal', 120, 470, 220, 50, '#f6c6da'),
    ar(340, 84, 252, 148, G), ar(480, 84, 568, 148, G),
    ar(230, 204, 230, 366, R), ar(590, 204, 590, 258, R, true), ar(590, 310, 590, 368, R, true), ar(500, 395, 352, 395, G, true),
    ar(230, 422, 230, 468, R), `<path d="M120,495 C30,495 30,57 288,57" stroke="${G}" stroke-width="3" fill="none" marker-end="url(#ah-${G.slice(1)})" pointer-events="none"/>`,
    `<path d="M532,57 C790,57 790,395 684,395" stroke="${G}" stroke-width="3" fill="none" marker-end="url(#ah-${G.slice(1)})" pointer-events="none"/>`,
    ar(385, 258, 312, 206, D), ar(455, 258, 508, 206, D),
    `<text x="220" y="300" class="ttl" text-anchor="end" pointer-events="none">via diretta</text><text x="580" y="344" class="ttl" text-anchor="end" pointer-events="none">via indiretta</text><text x="610" y="40" class="ttl" text-anchor="start" pointer-events="none">via iperdiretta</text><text x="420" y="545" class="ttl" text-anchor="middle" pointer-events="none">D1 eccita la via diretta (go), D2 inibisce l'indiretta (no-go): la dopamina facilita il movimento</text>`];
}, labels: [] });
/* 11. Circuito di Papez e sistema limbico */
PL.push({ id: 'pap', t: 'Circuito di Papez e sistema limbico', sub: 'Il circuito della memoria episodica, con l\'amigdala per la componente emotiva.', vb: '0 0 820 560', svg: () => {
  const pos = { p_hip: [410, 490], p_fx: [672, 400], p_mb: [672, 230], p_at: [594, 80], p_cg: [226, 80], p_ec: [148, 270] };
  const nm = { p_ec: 'Corteccia entorinale', p_at: 'Talamo anteriore' };
  const W = 108, Hh = 26, cx0 = 410, cy0 = 285;
  const clip = (x, y, dx, dy) => { const t = Math.min(dx ? (W + 6) / Math.abs(dx) : 1e9, dy ? (Hh + 6) / Math.abs(dy) : 1e9); return [x + dx * t, y + dy * t]; };
  const L = [`<defs><marker id="ahp" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#8a4fd6"/></marker></defs>`,
    `<text x="${cx0}" y="${cy0 - 6}" text-anchor="middle" class="ttl" style="font-size:17px" pointer-events="none">Circuito di Papez</text><text x="${cx0}" y="${cy0 + 18}" text-anchor="middle" class="ttl" style="font-size:12px" pointer-events="none">memoria episodica</text>`];
  const order = ['p_hip', 'p_fx', 'p_mb', 'p_at', 'p_cg', 'p_ec', 'p_hip'];
  const lbl = { p_hip: 'subiculum', p_fx: 'fornice postcommissurale', p_mb: 'tratto mammillo-talamico', p_at: 'radiazioni talamiche', p_cg: 'cingolo', p_ec: 'via perforante' };
  for (let i = 0; i < order.length - 1; i++) {
    const [x1, y1] = pos[order[i]], [x2, y2] = pos[order[i + 1]];
    const [ax, ay] = clip(x1, y1, x2 - x1, y2 - y1), [bx, by] = clip(x2, y2, x1 - x2, y1 - y2);
    L.push(`<path d="M${ax},${ay} L${bx},${by}" stroke="#8a4fd6" stroke-width="3" marker-end="url(#ahp)" pointer-events="none"/>`);
    const mx = (ax + bx) / 2, my = (ay + by) / 2, ox = mx - cx0, oy = my - cy0, ol = Math.hypot(ox, oy) || 1;
    const tx = mx + ox / ol * 16, ty = my + oy / ol * 16 + 4, an = Math.abs(ox / ol) < .35 ? 'middle' : ox > 0 ? 'start' : 'end';
    L.push(`<text x="${tx}" y="${ty}" class="ttl" text-anchor="${an}" pointer-events="none" style="font-size:12px">${lbl[order[i]]}</text>`);
  }
  for (const [s, [x, y]] of Object.entries(pos)) L.push(g(s, `<rect x="${x - W}" y="${y - Hh}" width="${2 * W}" height="${2 * Hh}" rx="${Hh}" fill="${C.lim}" ${SK}/><text x="${x}" y="${y + 5}" text-anchor="middle" class="ttl" style="fill:#1d1533">${H(nm[s] || S[s][0].split(' (')[0])}</text>`));
  L.push(g('p_amy', `<rect x="40" y="464" width="180" height="52" rx="26" fill="#f28a8a" ${SK}/><text x="130" y="495" text-anchor="middle" class="ttl" style="fill:#1d1533">Amigdala</text>`));
  L.push('<path d="M222,490 L296,490" stroke="#d64545" stroke-width="3" stroke-dasharray="6 4" pointer-events="none"/><text x="259" y="540" class="ttl" text-anchor="middle" pointer-events="none" style="font-size:12px">tono emotivo dei ricordi</text>');
  return L;
}, labels: [] });

/* ---------- tavole 3D (atlas3d.js) ---------- */
PL.unshift(
  { id: 'b3', three: 'brain', t: 'Encefalo in 3D', sub: 'Modello navigabile. A sinistra l\'albero delle strutture: spunta per mostrare o nascondere, tocca un nome per la scheda. In basso: superficie o vetro, colori, tagli.', vb: '0 0 820 560', svg: () => [], labels: [] },
  { id: 's3', three: 'spine', t: 'Midollo spinale e nervi spinali in 3D', sub: '31 paia di nervi spinali, radici e gangli, cauda equina, plessi e nervi periferici principali, catena simpatica. Tocca un nervo per livello, dermatoma, miotomo e riflesso.', vb: '0 0 820 560', svg: () => [], labels: [] },
  { id: 'n3', three: 'cell:pyr', t: 'Neuroni in 3D', sub: 'Scegli il tipo di neurone a sinistra. Ogni parte è cliccabile; in grigio le cellule con cui interagisce.', vb: '0 0 820 560', svg: () => [], labels: [] },
  { id: 'c3', three: 'conn', t: 'Connettoma: sensi, neurotrasmettitori e circuiti', sub: 'Le vie del segnale sopra l\'encefalo in trasparenza: gli impulsi scorrono nel verso della trasmissione. Dall\'albero accendi i sistemi dei neurotrasmettitori e i circuiti; «🧪 Molecole» mostra recettori e canali, e nella scheda di ogni senso trovi lo schema animato della trasduzione.', vb: '0 0 820 560', svg: () => [], labels: [] },
  { id: 'p3', three: 'conn:psi', t: 'Connettoma della mente: i meccanismi psicologici', sub: 'I circuiti di paura, regolazione delle emozioni, ricompensa, stress, memoria, attenzione, umore, sonno e dolore sopra l\'encefalo in trasparenza. Dall\'albero accendi un meccanismo alla volta; tocca un nucleo o una via per la scheda.', vb: '0 0 820 560', svg: () => [], labels: [] },
  { id: 'g3', three: 'cell:aprot', t: 'Cellule di supporto (glia) in 3D', sub: 'Astrociti, oligodendrociti, Schwann, microglia, ependima, glia radiale, cellule satelliti, NG2. Scegli il tipo a sinistra.', vb: '0 0 820 560', svg: () => [], labels: [] }
);
/* ---------- pagine di imaging (imaging.js): risonanza magnetica e microscopia confocale ---------- */
PL.push(
  { id: 'mri', page: 'mri', t: 'Risonanza magnetica: come nasce e come si legge l\'immagine', sub: '' },
  { id: 'conf', page: 'conf', t: 'Microscopia confocale: sezioni ottiche, marcatori e colocalizzazione', sub: '' }
);
/* ---------- evoluzione dei vertebrati (evoluzione.js), basata sul libro di Watanabe, Hofman e Shimizu ---------- */
PL.push({ id: 'vbe', page: 'evo', t: 'Evoluzione del cervello dei vertebrati', sub: '' });
/* ---------- apparati del corpo (corpo.js, caricato prima di questo file), basati sul manuale di anatomia di Saladin ---------- */
const PKA = (window.PACCHETTO && window.PACCHETTO.atlante) || {};
if (window.ATLAS_PAGES && window.ATLAS_PAGES.corpo) {
  PL.push({ id: 'sis', page: 'corpo', t: 'Apparati del corpo', sub: '' });
  if (PKA.apparati && window.CORPO) for (const k of window.CORPO.KEYS) {
    const a = window.CORPO.A[k];
    PL.push({ id: 'sis-' + k, page: 'corpo:' + k, t: a.t, tn: a.sub && a.sub.length ? 'Panoramica' : '', sub: '' });
    /* sottosezioni dei sistemi ampi (muscoli per regione, parti dello scheletro, cuore e vasi…) */
    for (const x of a.sub || []) PL.push({ id: 'sis-' + k + '-' + x[0], page: 'corpo:' + k + '/' + x[0], t: a.t + ': ' + x[1], tn: x[1], sub: '' });
  }
}
/* sezioni dell'atlante: prima si sceglie la sezione, poi la tavola */
/* il pacchetto può dare le sue sezioni (atlante.sezioni: [[chiave, titolo, [tavole]], …]), per esempio per apparati e sistemi */
const SEZ = Array.isArray(PKA.sezioni) ? PKA.sezioni : [
  ['anat', 'Anatomia 3D', ['b3', 's3']],
  ['cell', 'Cellule', ['n3', 'g3']],
  ['circ', 'Circuiti e connettomi', ['p3', 'c3']],
  ['tav', 'Tavole 2D', ['lat', 'sag', 'cor', 'cn', 'sc', 'mes', 'wil', 'ven', 'ans', 'bg', 'pap']],
  ['corpo', 'Apparati del corpo', ['sis']],
  ['mri', 'Risonanza magnetica', ['mri']],
  ['conf', 'Microscopia confocale', ['conf']],
  ['evo', 'Evoluzione dei vertebrati', ['vbe']]
];
const SEZ0 = SEZ.find(z => z[0] === 'tav') || SEZ[0];
const sezOf = id => (SEZ.find(z => z[2].includes(id)) || SEZ0)[0];
const A3 = () => window.ATLAS3D;
const SP3 = /^(sn_|vertebra$|conus$|cauda$|filum$|cervenl$|lumbenl$|pl_|phrenic$|musculocut$|axillary$|radial$|median$|ulnar$|intercostal$|femoral$|obturator$|sciatic$|tibial$|fibular$|pudendal$|droot$|symchain$)/;

/* ---------- interfaccia ---------- */
let cur = PL[0], sel = null, quiz = null, showLbl = true;
const shortName = s => S[s][0].replace(/ \((confronto|circuito)\)$/, '').replace(/^(I|II|III|IV|V|VI|VII|VIII|IX|X|XI|XII) · Nervo /, (m, r) => r + ' · n. ');
function labelsSvg(p) {
  return p.labels.map(([s, ax, ay, lx, ly, txt0]) => {
    if (!S[s]) return '';
    const a = lx < ax ? 'end' : lx > ax ? 'start' : 'middle', tx = lx + (a === 'end' ? -4 : a === 'start' ? 4 : 0);
    return `<path class="ln" d="M${ax},${ay} L${lx},${ly}"/><circle cx="${ax}" cy="${ay}" r="2.5" fill="currentColor" class="ln" style="fill:var(--mut)"/><text class="lb" x="${tx}" y="${ly + 4}" text-anchor="${a}">${H(txt0 || shortName(s))}</text>`;
  }).join('');
}
function pageHost() {
  let pg = $('aPage');
  if (!pg) { pg = document.createElement('div'); pg.id = 'aPage'; pg.className = 'wrap apage'; $('aInfo').parentElement.after(pg); }
  return pg;
}
function draw() {
  const grid = $('aInfo').parentElement, pg = pageHost();
  grid.hidden = !!cur.page; pg.hidden = !cur.page;
  if (cur.page) {
    if (A3()) A3().hide();
    const P = window.ATLAS_PAGES && window.ATLAS_PAGES[cur.page];
    if (P) P.render(pg); else pg.innerHTML = '<p class="mut">Questa sezione non è disponibile.</p>';
    return;
  }
  grid.classList.toggle('w3', !!cur.three); if (!cur.three) $('aDet').classList.remove('on');
  if (cur.three) {
    $('aSvg').hidden = true; $('a3').hidden = false; $('aZoom').innerHTML = '';
    $('aTitle').textContent = cur.t; $('aSub').textContent = cur.sub;
    const a = A3(); if (!a) return;
    a.show($('a3'), cur.three).then(() => {
      $('aList').innerHTML = quiz ? '' : a.ids().map(s => `<option value="${H(S[s][0])}">`).join('');
      a.labels(showLbl && !quiz);
      if (sel && a.has(sel)) a.select(sel);
    }).catch(e => console.warn(e));
    return;
  }
  $('a3').hidden = true; $('aSvg').hidden = false; if (A3()) A3().hide();
  const svg = cur.svg().join('');
  const [, , vw, vh] = cur.vb.split(' ').map(Number);
  $('aSvg').innerHTML = `<svg viewBox="${cur.labels.length ? `-70 0 ${vw + 250} ${vh}` : cur.vb}" role="img" aria-label="${H(cur.t)}">${svg}<g>${labelsSvg(cur)}</g></svg>`;
  $('aSvg').classList.toggle('nol', !showLbl || !!quiz);
  const Z = window.ZOOM && window.ZOOM.disegno($('aSvg'), $('aSvg').firstElementChild); $('aZoom').innerHTML = Z ? window.ZOOM.barra() : ''; if (Z) Z.mostra();
  const seen = new Set();
  $('aSvg').querySelectorAll('.st').forEach(e => {
    const s = e.dataset.s;
    if (!S[s]) return;
    if (!seen.has(s)) { seen.add(s); e.setAttribute('tabindex', '0'); }
    e.setAttribute('role', 'button'); e.setAttribute('aria-label', S[s][0]);
    const t = document.createElementNS('http://www.w3.org/2000/svg', 'title'); t.textContent = S[s][0]; e.prepend(t);
  });
  $('aTitle').textContent = cur.t; $('aSub').textContent = cur.sub;
  $('aList').innerHTML = [...seen].map(s => `<option value="${H(S[s][0])}">`).join('');
  if (sel && seen.has(sel)) mark(sel);
}
function mark(s) { if (cur.three) { if (A3()) A3().select(s); return; } $('aSvg').querySelectorAll('.st').forEach(e => e.classList.toggle('sel', e.dataset.s === s)); }
const TAVM = { cs_startle: 'startle', cu_pnc: 'startle', cp_startle_pot: 'startle', cp_startle: 'startle', cu_blink: 'startle', cs_eda: 'eda', cu_sweat: 'eda', cp_eda: 'eda', cu_iml: 'eda', cs_vago: 'vago', cu_na: 'vago', cu_heart: 'vago', cp_vago: 'vago', cu_cochlea: 'corti', cs_aud: 'viauditiva', cu_cn: 'viauditiva', cu_soc: 'viauditiva', cu_ic: 'viauditiva', cu_mgn: 'viauditiva', cu_a1: 'viauditiva', cs_his: 'istamina', cu_tmn: 'istamina', cs_5ht: 'serotonina', cu_drn: 'serotonina', cord: 'riflesso', cu_dh: 'riflesso', cs_da: 'dopamina', cu_snc: 'dopamina', cu_vta: 'dopamina', cu_nacc: 'dopamina', cs_ne: 'noradrenalina', cu_lc: 'noradrenalina', cs_ach: 'acetilcolina', cu_nbm: 'acetilcolina', cu_ppn: 'acetilcolina', cu_ms: 'acetilcolina', cs_vis: 'viavisiva', cu_lgn: 'viavisiva', cu_v1: 'viavisiva', cu_sc: 'viavisiva', cu_retina: 'occhio', cs_olf: 'olfatto', cu_obulb: 'olfatto', cu_olfep: 'olfatto', cu_piri: 'olfatto', cs_gus: 'gusto', cu_tongue: 'gusto', cu_nts: 'gusto', cu_vpm: 'gusto', cu_ins: 'gusto', cs_vest: 'labirinto', cu_lab: 'labirinto', cu_vn: 'labirinto', cs_dcml: 'viesomato', cu_dcn: 'viesomato', cu_vpl: 'viesomato', cu_s1: 'viesomato', cu_mech: 'cute', cs_pain: 'mecmol', cu_noci: 'mecmol' };
function detail(s) {
  sel = s; mark(s);
  const [n, en, d, f, c, k] = S[s];
  $('aDet').classList.add('on');
  $('aDet').innerHTML = `<button class="btn sm adx" type="button" id="aDx" aria-label="Chiudi la scheda">✕</button><h3>${H(n)}</h3><p class="lat">${H(en)}</p><h4>Cos'è e dove si trova</h4><p>${H(d)}</p><h4>Funzione</h4><p>${H(f)}</p><h4>Connessioni</h4><p>${H(c)}</p><h4>Clinica</h4><p>${H(k)}</p>${window.ATLAS3D_CONN && window.ATLAS3D_CONN.misura && window.ATLAS3D_CONN.misura[s] ? `<h4>Come si misura</h4><p>${H(window.ATLAS3D_CONN.misura[s])}</p>` : ''}` +
    (window.ATLAS3D_CONN && window.MECP && (window.ATLAS3D_CONN.schemi[s] || []).length ? `<div class="cnmol"><h4>Molecole</h4>${window.ATLAS3D_CONN.mol[s] ? `<p class="small">${H(window.ATLAS3D_CONN.mol[s])}</p>` : ''}<div class="row">${window.ATLAS3D_CONN.schemi[s].map(id => window.MECP.P[id] ? `<button class="btn sm pri" type="button" data-cnm="${id}">▶ ${H(window.MECP.P[id].titolo)}</button>` : '').join('')}</div></div>` : window.ATLAS3D_CONN && window.ATLAS3D_CONN.mol[s] ? `<h4>Molecole</h4><p>${H(window.ATLAS3D_CONN.mol[s])}</p>` : '') +
    `<div class="row" style="margin-top:12px"><button class="btn pri" type="button" id="aCorso">Dove ne parla il corso</button><button class="btn" type="button" id="aCard">Crea flashcard</button>${TAVM[s] && window.MECT ? '<button class="btn" type="button" id="aTav">Tavola illustrata</button>' : ''}</div><p class="msg" id="aDm"></p>`;
  $('aCorso').onclick = () => { const L = window.LAB; if (!L) return; L.go('corso', () => { const sEl = $('cEx'); sEl.value = 'all'; $('cQ').value = en.replace(/\(.*?\)/g, '').trim(); $('cGo').click(); }); };
  if ($('aTav')) $('aTav').onclick = () => { const L = window.LAB; if (L && L.openTav) L.openTav(TAVM[s]); };
  $('aDx').onclick = () => { $('aDet').classList.remove('on'); $('aFind').focus(); };
  $('aDet').querySelectorAll('[data-cnm]').forEach(b => { b.onclick = () => window.ATLAS3D_CONN.openSchema(b.dataset.cnm, b); });
  $('aCard').onclick = () => {
    const P = window.PIANO; if (!P) return;
    P.addCard(`${en}: where is it, what does it do, and why does it matter clinically?`, `${d} ${f} Clinica: ${k}`, 'atl', null);
    P.addCard(`${n}: con cosa è collegata/o?`, c, 'atl', null);
    $('aCard').disabled = true; $('aDm').textContent = '2 flashcard aggiunte: le rivedi da domani nel planner.';
  };
}
$('aSvg').addEventListener('click', e => { const t = e.target.closest('.st'); if (t && S[t.dataset.s]) pick(t.dataset.s); });
$('aSvg').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('.st')) { e.preventDefault(); pick(e.target.closest('.st').dataset.s); } });
function pick(s) {
  if (!quiz) { detail(s); return; }
  if (s === quiz.target) {
    quiz.ok++; if (cur.three) A3().flash(s, true); else $('aSvg').querySelectorAll(`.st[data-s="${s}"]`).forEach(e => e.classList.add('ok'));
    $('aMsg').textContent = `Giusto: ${S[s][0]}. Punteggio ${quiz.ok}/${quiz.n}.`;
    setTimeout(nextQ, 900);
  } else { quiz.miss++; if (cur.three) A3().flash(s, false); $('aMsg').textContent = `No, quella è: ${S[s][0]}. Riprova a trovare: ${S[quiz.target][0]}.`; }
}
function nextQ() {
  const ids = (cur.three ? A3().ids().filter(s => !/^(cell_|gl_|pt_neighbor|body)/.test(s)) : [...new Set([...$('aSvg').querySelectorAll('.st')].map(e => e.dataset.s).filter(s => S[s]))]).filter(s => !quiz.done.includes(s));
  $('aSvg').querySelectorAll('.st.ok').forEach(e => e.classList.remove('ok'));
  if (!ids.length) { $('aMsg').textContent = `Quiz finito: ${quiz.ok} su ${quiz.n} al primo colpo o dopo qualche tentativo, ${quiz.miss} errori.`; endQuiz(); return; }
  quiz.target = ids[Math.floor(Math.random() * ids.length)]; quiz.done.push(quiz.target); quiz.n++;
  $('aMsg').textContent = `Trova: ${S[quiz.target][0]}`;
}
// durante il quiz nessun nome deve essere visibile: etichette, suggerimenti al passaggio del mouse, albero delle strutture, ricerca
function quizMode(on) {
  $('a3').classList.toggle('quiz', on); $('aSvg').classList.toggle('quiz', on);
  $('aFind').disabled = on; if (on) { $('aFind').value = ''; $('aList').innerHTML = ''; $('aDet').classList.remove('on'); }
  if (cur.three && A3()) A3().labels(on ? false : showLbl);
  if (on && !cur.three) $('aSvg').querySelectorAll('.st').forEach(e => { e.querySelectorAll('title').forEach(t => t.remove()); e.setAttribute('aria-label', 'Struttura da riconoscere'); });
}
function endQuiz() { quiz = null; $('aQuiz').textContent = 'Quiz: trova la struttura'; quizMode(false); if (!cur.three) draw(); }
$('aQuiz').onclick = () => {
  if (quiz) { $('aMsg').textContent = `Quiz interrotto: ${quiz.ok} trovate.`; endQuiz(); return; }
  quiz = { ok: 0, n: 0, miss: 0, done: [] }; $('aQuiz').textContent = 'Ferma il quiz'; $('aSvg').classList.add('nol'); quizMode(true); nextQ();
};
$('aLbl').onclick = () => { showLbl = !showLbl; if (cur.three && A3()) A3().labels(showLbl && !quiz); $('aLbl').textContent = showLbl ? 'Nascondi nomi' : 'Mostra nomi'; $('aLbl').setAttribute('aria-pressed', String(!showLbl)); $('aSvg').classList.toggle('nol', !showLbl || !!quiz); };
$('aLbl').textContent = 'Nascondi nomi';
$('aFind').addEventListener('change', () => {
  const v = $('aFind').value.trim().toLowerCase(); if (!v) return;
  const s = Object.keys(S).find(k => S[k][0].toLowerCase() === v) || Object.keys(S).find(k => (S[k][0] + ' ' + S[k][1]).toLowerCase().includes(v));
  if (!s) { $('aMsg').textContent = 'Struttura non trovata.'; return; }
  $('aFind').value = '';
  if (cur.three && A3() && A3().has(s)) { detail(s); A3().select(s, true); return; }
  const p = PL.find(p => !p.three && !p.page && p.svg().join('').includes(`data-s="${s}"`));
  let p3 = null;
  if (!p) p3 = /^c[spu]_/.test(s) ? 'c3' : SP3.test(s) ? 's3' : /^cell_/.test(s) ? 'n3' : /^gl_/.test(s) ? 'g3' : /^pt_/.test(s) ? (cur.id === 'g3' ? 'g3' : 'n3') : 'b3';
  if (p3) { const pl = PL.find(x => x.id === p3); if (/^(cell_|gl_)/.test(s)) pl.three = 'cell:' + s.replace(/^(cell_|gl_)/, ''); sel = s; setPlate(p3); detail(s); return; }
  if (p && p !== cur) setPlate(p.id);
  detail(s);
});
function setPlate(id) {
  if (quiz) endQuiz();
  cur = PL.find(p => p.id === id) || PL[0];
  drawTabs();
  $('aMsg').textContent = ''; draw();
}
const TABN = { sis: 'Apparati del corpo', 'sis-ner': 'Panoramica a cinque livelli', p3: 'Mente 3D', c3: 'Connettoma', b3: 'Encefalo 3D', s3: 'Midollo e nervi 3D', n3: 'Neuroni 3D', g3: 'Glia 3D', lat: 'Vista laterale', sag: 'Sagittale', cor: 'Coronale', mri: 'Risonanza magnetica', conf: 'Microscopia confocale', cn: 'Nervi cranici', sc: 'Midollo spinale', mes: 'Mesencefalo', wil: 'Arterie', ven: 'Ventricoli', ans: 'Autonomo', bg: 'Gangli della base', pap: 'Papez e limbico', vbe: 'Vertebrati' };
/* il pacchetto può scegliere quali tavole mostrare e da quale partire (es. psicologia: prima la mente) */
const TAV = Array.isArray(PKA.tavole) ? PKA.tavole : Array.isArray(PKA.sezioni) ? PKA.sezioni.flatMap(z => z[2]) : null;
if (TAV) for (let i = PL.length - 1; i >= 0; i--) if (!TAV.includes(PL[i].id)) PL.splice(i, 1);
if (TAV) PL.sort((a, b) => TAV.indexOf(a.id) - TAV.indexOf(b.id));
/* barra delle sezioni sopra le tavole; mostra solo le sezioni che hanno tavole nel pacchetto */
const sezVis = SEZ.filter(z => z[2].some(id => PL.some(p => p.id === id)));
if (Array.isArray(PKA.tavole) && !Array.isArray(PKA.sezioni)) sezVis.sort((a, b) => Math.min(...a[2].map(i => PL.findIndex(p => p.id === i)).filter(i => i >= 0)) - Math.min(...b[2].map(i => PL.findIndex(p => p.id === i)).filter(i => i >= 0)));
if (!$('aSez')) { const d = document.createElement('div'); d.id = 'aSez'; d.className = 'asez'; d.setAttribute('role', 'tablist'); d.setAttribute('aria-label', 'Sezioni dell\'atlante'); $('aTabs').before(d); }
$('aSez').innerHTML = sezVis.map(z => `<button class="asz" type="button" role="tab" data-z="${z[0]}" aria-selected="false">${z[1]}</button>`).join('');
/* sottomenu: con atlante.gruppi ([[chiave, titolo, [sezioni]], …]) si sceglie prima il gruppo, poi la sezione */
const GRP = (Array.isArray(PKA.gruppi) ? PKA.gruppi : []).map(g => [g[0], g[1], g[2].filter(z => sezVis.some(v => v[0] === z))]).filter(g => g[2].length);
const grpOf = z => (GRP.find(g => g[2].includes(z)) || [])[0];
if (GRP.length && !$('aGrp')) { const d = document.createElement('div'); d.id = 'aGrp'; d.className = 'asez agrp'; d.setAttribute('role', 'tablist'); d.setAttribute('aria-label', 'Gruppi dell\'atlante'); $('aSez').before(d); }
if (GRP.length) {
  $('aGrp').innerHTML = GRP.map(g => `<button class="asz" type="button" role="tab" data-g="${g[0]}" aria-selected="false">${g[1]} <small>${g[2].length}</small></button>`).join('');
  $('aGrp').onclick = e => {
    const b = e.target.closest('[data-g]'); if (!b) return;
    const g = GRP.find(x => x[0] === b.dataset.g), ids = (SEZ.find(x => x[0] === g[2][0]) || SEZ0)[2], first = PL.find(p => ids.includes(p.id));
    if (first) setPlate(first.id);
  };
}
function drawTabs() {
  const z = sezOf(cur.id), ids = (SEZ.find(x => x[0] === z) || SEZ0)[2], gz = grpOf(z);
  if (GRP.length) $('aGrp').querySelectorAll('[data-g]').forEach(b => { const on = b.dataset.g === gz; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); });
  $('aSez').querySelectorAll('.asz').forEach(b => { const on = b.dataset.z === z; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); if (GRP.length) b.hidden = grpOf(b.dataset.z) !== gz; });
  if (GRP.length) $('aSez').hidden = $('aSez').querySelectorAll('.asz:not([hidden])').length < 2;
  const pl = PL.filter(p => ids.includes(p.id));
  $('aTabs').hidden = pl.length < 2;
  $('aTabs').innerHTML = pl.map(p => `<button class="tab${p.three ? ' t3' : ''}${p.id === cur.id ? ' on' : ''}" type="button" role="tab" data-p="${p.id}" aria-selected="${p.id === cur.id}">${TABN[p.id] || p.tn || p.t}</button>`).join('');
  if (TEND) drawTend(z, gz);
}
/* menu a tendina «Strutture» (atlante.tendina): un solo pulsante con dentro gruppi, sezioni e tavole, al posto dei pulsanti liberi */
const TEND = !!PKA.tendina;
const tn = p => TABN[p.id] || p.tn || p.t;
function tendHtml() {
  const grp = GRP.length ? GRP : [['', '', sezVis.map(z => z[0])]];
  return grp.map(g => `<div class="atd-g">${g[1] ? `<h4>${g[1]}</h4>` : ''}${g[2].map(zk => {
    const z = sezVis.find(v => v[0] === zk), pl = PL.filter(p => z[2].includes(p.id));
    if (pl.length === 1) return `<button type="button" class="atd-i" role="menuitem" data-p="${pl[0].id}">${z[1]}</button>`;
    return `<div class="atd-s"><span class="atd-sh">${z[1]}</span>${pl.map(p => `<button type="button" class="atd-i atd-sub" role="menuitem" data-p="${p.id}">${tn(p)}</button>`).join('')}</div>`;
  }).join('')}</div>`).join('');
}
function drawTend(z, gz) {
  const zz = sezVis.find(v => v[0] === z), g = GRP.find(x => x[0] === gz), n = zz ? PL.filter(p => zz[2].includes(p.id)).length : 0;
  $('aTendC').textContent = [g && g[1], zz && zz[1], n > 1 ? tn(cur) : ''].filter(Boolean).join(' › ');
  $('aTendP').querySelectorAll('[data-p]').forEach(b => b.classList.toggle('on', b.dataset.p === cur.id));
}
if (TEND) {
  const d = document.createElement('div'); d.className = 'atend'; d.id = 'aTend';
  d.innerHTML = `<button type="button" class="atend-b" id="aTendB" aria-haspopup="true" aria-expanded="false" aria-controls="aTendP">Strutture <span aria-hidden="true">▾</span></button><span class="atend-c" id="aTendC"></span><div class="atend-p" id="aTendP" role="menu" hidden>${tendHtml()}</div>`;
  (GRP.length ? $('aGrp') : $('aSez')).before(d);
  [$('aGrp'), $('aSez'), $('aTabs')].forEach(x => { if (x) x.classList.add('atend-off'); });
  const P = $('aTendP'), B = $('aTendB');
  const open = v => { P.hidden = !v; B.setAttribute('aria-expanded', String(v)); if (v) (P.querySelector('.on') || P.querySelector('[data-p]')).focus(); };
  B.onclick = () => open(P.hidden);
  P.onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; open(false); setPlate(b.dataset.p); B.focus(); };
  document.addEventListener('click', e => { if (!P.hidden && !d.contains(e.target)) open(false); });
  d.addEventListener('keydown', e => { if (e.key === 'Escape' && !P.hidden) { open(false); B.focus(); } });
}
$('aSez').onclick = e => {
  const b = e.target.closest('.asz'); if (!b) return;
  const ids = (SEZ.find(x => x[0] === b.dataset.z) || SEZ0)[2], first = PL.find(p => ids.includes(p.id));
  if (first) setPlate(first.id);
};
if (window.ATLAS3D) {
  ATLAS3D.onPick((k) => { if (S[k]) pick(k); });
  ATLAS3D.onScene((id, main) => { if (!cur.three) return; cur.three = id; if (/^cell:/.test(id)) { $('aTitle').textContent = cur.t; if (main && S[main] && !quiz) { sel = null; detail(main); } } });
}
$('aTabs').onclick = e => { const b = e.target.closest('.tab'); if (b) setPlate(b.dataset.p); };
let inited = false, pending = null;
window.ATLAS = {
  init() { if (inited) return; inited = true; setPlate(pending || (PL.some(p => p.id === PKA.prima) ? PKA.prima : PL.some(p => p.id === 'b3') ? 'b3' : PL[0].id)); if (sel && S[sel]) detail(sel); },
  /* apre una tavola (e una struttura) da un'altra pagina: prima di mostrare l'atlante e di nuovo dopo */
  open(id, key) { if (!PL.some(p => p.id === id)) return; if (key && S[key]) sel = key; if (!inited) { pending = id; return; } if (cur.id !== id) setPlate(id); else if (key && cur.three && A3() && A3().has(key)) A3().select(key, true); if (key && S[key]) detail(key); },
  S, PL
};
}
