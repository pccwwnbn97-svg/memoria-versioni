/* Atlante › «Apparati del corpo» (sezione dell'atlante, vedi SEZ in atlas.js).
   Tutti gli apparati del corpo umano, ognuno visto a cinque livelli come in un manuale di anatomia:
   anatomia macroscopica (figura con gli organi da toccare), istologia, funzione, sviluppo e clinica.
   Contenuti riscritti da noi; numeri e definizioni controllati su
   Saladin K.S., «Human Anatomy», 5ª ed., McGraw-Hill Education 2017 (capitoli indicati in ogni scheda).
   Le figure sono schemi, non in scala. Il sistema nervoso rimanda alle tavole 3D e 2D dell'atlante. */
(function () {
const $ = id => document.getElementById(id);
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const ST = (() => { let d = {}; try { d = JSON.parse(localStorage.getItem('memoria-corpo') || '{}') || {}; } catch (e) {} return d; })();
const save = () => { try { localStorage.setItem('memoria-corpo', JSON.stringify(ST)); } catch (e) {} };
const BOOK = 'Saladin, Human Anatomy, 5ª ed., McGraw-Hill 2017';
/* figure realistiche a licenza libera (OpenStax, Anatomy & Physiology, da Wikimedia Commons): cartella img-corpo/ accanto a questo file, vedi img-corpo/LEGGIMI.txt */
const IMGB = ((document.currentScript && document.currentScript.src) || '').replace(/[^/]*$/, '') + 'img-corpo/';
const CM = 'https://commons.wikimedia.org/wiki/File:';
const FIG = {
  os1: ['organ_systems_i.jpg', 'Organ_Systems_I.jpg', 'Apparati tegumentario, scheletrico, muscolare, nervoso, endocrino e cardiovascolare', 'CC BY 3.0'],
  os2: ['organ_systems_ii.jpg', 'Organ_Systems_II.jpg', 'Apparati linfatico, respiratorio, digerente, urinario e riproduttivo', 'CC BY 3.0'],
  sch: ['701_axial_skeleton-01.jpg', '701_Axial_Skeleton-01.jpg', 'Scheletro assile (in evidenza) e appendicolare', 'CC BY 3.0'],
  mus: ['1105_anterior_and_posterior_views_of_muscles.jpg', '1105_Anterior_and_Posterior_Views_of_Muscles.jpg', 'I principali muscoli, vista anteriore e posteriore', 'CC BY 4.0'],
  ner: ['1201_overview_of_nervous_system.jpg', '1201_Overview_of_Nervous_System.jpg', 'Sistema nervoso centrale e periferico', 'CC BY 4.0'],
  end: ['1801_the_endocrine_system.jpg', '1801_The_Endocrine_System.jpg', 'Le ghiandole endocrine', 'CC BY 3.0'],
  blood: ['1901_composition_of_blood.jpg', '1901_Composition_of_Blood.jpg', 'Composizione del sangue dopo la centrifugazione', 'CC BY 3.0'],
  lin: ['2201_anatomy_of_the_lymphatic_system.jpg', '2201_Anatomy_of_the_Lymphatic_System.jpg', 'Vasi, linfonodi e organi linfoidi', 'CC BY 3.0'],
  resp: ['2301_major_respiratory_organs.jpg', '2301_Major_Respiratory_Organs.jpg', 'I principali organi respiratori', 'CC BY 3.0'],
  dig: ['2401_components_of_the_digestive_system.jpg', '2401_Components_of_the_Digestive_System.jpg', 'Tubo digerente e ghiandole annesse', 'CC BY 3.0'],
  skin: ['501_structure_of_the_skin.jpg', '501_Structure_of_the_skin.jpg', 'Struttura della cute: epidermide, derma e ipoderma', 'CC BY 3.0'],
  skull: ['703_parts_of_skull-01.jpg', '703_Parts_of_Skull-01.jpg', 'Ossa del cranio: neurocranio e splancnocranio', 'CC BY 3.0'],
  sut: ['901_skull_sutures.jpg', '901_Skull_Sutures.jpg', 'Suture del cranio', 'CC BY 3.0'],
  disk: ['902_intervertebral_disk-02.jpg', '902_Intervertebral_Disk-02.jpg', 'Vertebre e disco intervertebrale', 'CC BY 3.0'],
  app: ['801_appendicular_skeleton.jpg', '801_Appendicular_Skeleton.jpg', 'Scheletro appendicolare: cingoli e arti', 'CC BY 4.0'],
  pect: ['802_pectoral_girdle.jpg', '802_Pectoral_Girdle.jpg', 'Cingolo scapolare: clavicola e scapola', 'CC BY 3.0'],
  heart: ['2101_blood_flow_through_the_heart.jpg', '2101_Blood_Flow_Through_the_Heart.jpg', 'Il cuore e il percorso del sangue', 'CC BY 3.0'],
  artv: ['2102_comparison_of_artery_and_vein.jpg', '2102_Comparison_of_Artery_and_Vein.jpg', 'Parete di un\'arteria e di una vena a confronto', 'CC BY 3.0'],
  mface: ['1106_front_and_side_views_of_the_muscles_of_facial_expressions.jpg', '1106_Front_and_Side_Views_of_the_Muscles_of_Facial_Expressions.jpg', 'Muscoli mimici, vista anteriore e laterale', 'CC BY 4.0'],
  mneck: ['1110_muscle_of_the_anterior_neck.jpg', '1110_Muscle_of_the_Anterior_Neck.jpg', 'Muscoli anteriori del collo', 'CC BY 4.0'],
  mabd: ['1112_muscles_of_the_abdomen.jpg', '1112_Muscles_of_the_Abdomen.jpg', 'Muscoli dell\'addome', 'CC BY 4.0'],
  mback: ['1117_muscles_of_the_neck_and_back.jpg', '1117_Muscles_of_the_Neck_and_Back.jpg', 'Muscoli del collo e del dorso', 'CC BY 4.0'],
  mpect: ['1118_muscles_that_position_the_pectoral_girdle.jpg', '1118_Muscles_that_Position_the_Pectoral_Girdle.jpg', 'Muscoli che muovono il cingolo scapolare', 'CC BY 4.0'],
  mhum: ['1119_muscles_that_move_the_humerus.jpg', '1119_Muscles_that_Move_the_Humerus.jpg', 'Muscoli che muovono l\'omero', 'CC BY 4.0'],
  mfore: ['1120_muscles_that_move_the_forearm.jpg', '1120_Muscles_that_Move_the_Forearm.jpg', 'Muscoli che muovono l\'avambraccio', 'CC BY 4.0'],
  mglut: ['1122_gluteal_muscles_that_move_the_femur.jpg', '1122_Gluteal_Muscles_that_Move_the_Femur.jpg', 'Muscoli glutei e della coscia che muovono il femore', 'CC BY 4.0'],
  mleg: ['1123_muscles_of_the_leg_that_move_the_foot_and_toes.jpg', '1123_Muscles_of_the_Leg_that_Move_the_Foot_and_Toes.jpg', 'Muscoli della gamba che muovono piede e dita', 'CC BY 4.0'],
  arts: ['2120_major_systemic_artery.jpg', '2120_Major_Systemic_Artery.jpg', 'Le principali arterie sistemiche', 'CC BY 3.0'],
  vens: ['2131_major_systematic_veins.jpg', '2131_Major_Systematic_Veins.jpg', 'Le principali vene sistemiche', 'CC BY 3.0']
};
const FIGS = { org: ['os1', 'os2'], teg: ['skin', 'os1'], sch: ['sch', 'app'], mus: ['mus'], ner: ['ner'], end: ['end'], cv: ['heart', 'arts', 'vens', 'blood'], lin: ['lin'], resp: ['resp'], dig: ['dig'], uri: ['os2'], rip: ['os2'] };
/* figure personali: chi usa l'app può ritagliare le figure del proprio libro o delle slide del corso e metterle
   in private/figure/, con l'elenco in private/figure/figure.json (vedi docs/FIGURE.md). Restano sul suo computer
   (private/ è esclusa da git) e compaiono prima di quelle OpenStax, con la citazione della fonte.
   figure.json: { "fonte": "Autore, Titolo, edizione, editore anno", "figure": { "id": ["file.jpg", "didascalia", "fig. 11.3", "fonte diversa (facoltativa)"] },
                  "usa": { "mus": ["id", …], "mus/tc": […], "rip/F": […], "cv/isto": […] } } */
const PERS = { fonte: '', usa: {} };
let ridisegna = null;
const PURL = 'figure/';
if (typeof fetch === 'function' && /^https?:/.test(location.protocol)) {
  fetch(PURL + 'figure.json').then(r => r.ok ? r.json() : null).then(j => {
    if (!j || typeof j.figure !== 'object') return;
    PERS.fonte = String(j.fonte || ''); PERS.usa = j.usa && typeof j.usa === 'object' ? j.usa : {};
    for (const [id, f] of Object.entries(j.figure)) if (Array.isArray(f) && /^[\w.-]+\.(jpe?g|png|webp)$/i.test(f[0])) FIG['p:' + id] = [f[0], '', String(f[1] || ''), String(f[2] || ''), String(f[3] || PERS.fonte)];
    if (ridisegna && document.getElementById('cpBody')) ridisegna();
  }).catch(() => {});
}
const pers = key => (Array.isArray(PERS.usa[key]) ? PERS.usa[key] : []).map(x => FIG['p:' + x]).filter(Boolean);
const src = f => f.length > 4 ? PURL + f[0] : IMGB + f[0];
const credito = f => f.length > 4 ? `${H(f[4] || 'Il tuo libro')}${f[3] ? ', ' + H(f[3]) : ''}. Dalla tua copia, per lo studio personale` : `OpenStax, Anatomy &amp; Physiology, ${f[3]}, da <a href="${CM + f[1]}" target="_blank" rel="noopener">Wikimedia Commons</a>`;
const figsOf = (k, sx) => { const v = FIGS[k]; return pers(k).concat(sx ? pers(k + '/' + sx) : [], (Array.isArray(v) ? v : (v && v[sx || 'F']) || []).map(x => FIG[x]).filter(Boolean)); };
/* figura realistica con miniature per cambiare vista (al posto della sagoma disegnata) */
function figReale(fs, id) {
  if (!fs.length) return '';
  const n = Math.min(ST.fi && ST.fi[id] || 0, fs.length - 1), f = fs[n];
  return `<figure class="cp-rimg" data-fk="${H(id)}"><a href="${src(f)}" target="_blank" rel="noopener" title="Apri l'immagine intera"><img src="${src(f)}" alt="${H(f[2])}"></a>
    <figcaption><b>${H(f[2])}</b><br><span class="mut small">${credito(f)}. Etichette in inglese.</span></figcaption>
    ${fs.length > 1 ? `<div class="cp-th" role="group" aria-label="Altre figure">${fs.map((g, i) => `<button type="button" data-fi="${i}" aria-pressed="${i === n}" title="${H(g[2])}"><img src="${src(g)}" alt=""></button>`).join('')}</div>` : ''}</figure>`;
}
const cap = n => `<span class="ev ev-manuale">Saladin, cap. ${n}</span>`;

/* livelli di lettura: dal corpo intero alla cellula, poi a che cosa serve, come nasce e che cosa succede quando si guasta */
const LIV = [['macro', 'Anatomia macroscopica'], ['isto', 'Istologia'], ['funz', 'Funzione'], ['svil', 'Sviluppo'], ['clin', 'Clinica']];
/* con atlante.approfondisci il pacchetto aggiunge un sesto livello: l'IA dell'utente prepara per ogni apparato
   un approfondimento sul suo campo (la professione o il corso scritto nel profilo), alla stessa profondità di un manuale della professione */
const CFG = () => (window.PACCHETTO && window.PACCHETTO.atlante) || window.ATLANTE_CFG || {};
const LIVS = () => CFG().approfondisci ? LIV.concat([['prof', 'Per la tua professione']]) : LIV;

/* ---------- la sagoma del corpo (vista anteriore; la destra del soggetto è a sinistra di chi guarda) ---------- */
const LIMBS = [['M108 142L86 252L66 370', 22], ['M212 142L234 252L254 370', 22], ['M139 326L133 470L128 616', 32], ['M181 326L187 470L192 616', 32]];
const TORSO = 'M110 132Q160 118 210 132L222 152Q214 240 208 332Q160 352 112 332Q106 240 98 152Z';
/* sagoma: con c2 disegna contorno (c1) e riempimento (c2); senza c2 solo la forma piena in c1 (per evidenziare la pelle) */
const silh = (c1, c2) => {
  const lay = (c, w) => `<g fill="${c}" stroke="${c}" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="160" cy="58" rx="${30 + w}" ry="${38 + w}"/><rect x="${148 - w}" y="90" width="${24 + 2 * w}" height="40" rx="6"/><path d="${TORSO}" stroke-width="${2 * w}"/>${LIMBS.map(([d, sw]) => `<path d="${d}" fill="none" stroke-width="${sw + 2 * w}"/>`).join('')}<ellipse cx="122" cy="624" rx="${15 + w}" ry="${7 + w}"/><ellipse cx="198" cy="624" rx="${15 + w}" ry="${7 + w}"/></g>`;
  return c2 ? lay(c1, 2) + lay(c2, 0) : lay(c1, 0);
};

/* ogni organo: [chiave, nome, nome inglese, forma SVG, dove si trova, com'è fatto, che cosa fa, in clinica] */
const A = {};
A.org = { t: 'Il corpo in generale', c: '1–4', col: '#5c7cfa', fig: false,
  intro: 'Prima degli apparati: come si descrive il corpo (posizione anatomica, piani, regioni, cavità) e di che cosa è fatto, dalle molecole all\'organismo.',
  macro: [
    'Posizione anatomica: in piedi, sguardo avanti, braccia lungo i fianchi con i palmi in avanti. Destra e sinistra sono sempre quelle del soggetto, non di chi guarda.',
    'Piani: sagittale (divide destra e sinistra; mediano se passa nel mezzo), frontale o coronale (davanti e dietro), trasverso (sopra e sotto).',
    'Termini di direzione: anteriore/posteriore (ventrale/dorsale), superiore/inferiore, mediale/laterale, prossimale/distale (negli arti, rispetto alla radice dell\'arto), superficiale/profondo.',
    'Cavità del corpo: dorsale (cranica e vertebrale, con l\'encefalo e il midollo) e ventrale, divisa dal diaframma in toracica (due cavità pleuriche, il mediastino con il pericardio) e addominopelvica (con il peritoneo).',
    'L\'addome si descrive in quattro quadranti (attorno all\'ombelico) o in nove regioni (ipocondri, epigastrio, fianchi, ombelicale, fosse iliache, ipogastrio): servono per dire dove sta un organo o dove fa male.'],
  isto: [
    'Livelli di organizzazione: organismo, apparati, organi, tessuti, cellule, organelli, molecole.',
    'I tessuti fondamentali sono quattro: epiteliale (riveste e secerne), connettivo (sostiene, lega, protegge; include osso, cartilagine, sangue e adiposo), muscolare (scheletrico, cardiaco, liscio), nervoso (neuroni e glia).',
    'Gli epiteli si classificano per numero di strati (semplice, stratificato, pseudostratificato) e forma delle cellule (pavimentoso, cubico, cilindrico); poggiano su una membrana basale e non hanno vasi.',
    'Le membrane del corpo: mucose (rivestono le cavità aperte all\'esterno), sierose (pleura, pericardio, peritoneo), cutanea (la pelle) e sinoviali (nelle articolazioni).'],
  funz: [
    'Ogni apparato contribuisce all\'omeostasi: mantenere stabili temperatura, pH, acqua, sali, glucosio e pressione nonostante i cambiamenti esterni.',
    'Il meccanismo tipico è il feedback negativo (un sensore rileva lo scostamento, un centro di controllo attiva un effettore che lo corregge); il feedback positivo amplifica e serve solo in pochi casi, come il parto o la coagulazione.',
    'Forma e funzione vanno insieme: per esempio, la superficie enorme degli alveoli e dei villi intestinali serve a scambiare e assorbire.'],
  svil: [
    'Dopo la fecondazione lo zigote si divide (morula, blastocisti) e si impianta nell\'utero.',
    'Nella gastrulazione si formano tre foglietti: ectoderma (epidermide, sistema nervoso), mesoderma (muscoli, ossa, cuore e vasi, reni, gonadi) ed endoderma (rivestimento del tubo digerente e delle vie respiratorie, fegato, pancreas).',
    'Periodo embrionale fino all\'8ª settimana (si formano gli organi, è il periodo più sensibile ai teratogeni), poi periodo fetale (crescita e maturazione).'],
  clin: [
    'La terminologia anatomica precisa evita errori nella documentazione clinica e nelle consegne tra professionisti.',
    'Le tecniche di imaging (radiografia, TC, risonanza, ecografia) mostrano il corpo per piani: saper leggere un piano trasverso o sagittale è la base per interpretarle.',
    'Molte malattie si capiscono a livello di tessuto: un tumore epiteliale è un carcinoma, uno connettivale un sarcoma.'],
  num: [['4', 'tessuti fondamentali', '3'], ['3', 'foglietti embrionali', '4'], ['8 settimane', 'fine del periodo embrionale', '4']],
  org: [] };

A.teg = { t: 'Apparato tegumentario', c: 5, col: '#e8a87c',
  intro: 'La pelle e i suoi annessi (peli, unghie, ghiandole). È l\'organo più grande del corpo.',
  org: [
    ['cute', 'Cute', 'Skin', '' + silh('currentColor') + '', 'Riveste tutto il corpo e continua con le mucose agli orifizi.', 'Epidermide (epitelio pavimentoso stratificato cheratinizzato, senza vasi) sopra il derma (connettivo con vasi, nervi, follicoli e ghiandole); sotto c\'è l\'ipoderma, ricco di grasso.', 'Barriera contro acqua, microbi e raggi UV; regola la temperatura col sudore e i vasi; sente tatto, dolore e temperatura; produce vitamina D con il sole.', 'Ustioni (la «regola del nove» stima la superficie coinvolta), lesioni da pressione sulle sporgenze ossee, ferite e loro guarigione.'],
    ['peli', 'Capelli e peli', 'Hair', '<path d="M126 44c4-22 18-30 34-30s30 8 34 30c-10-10-22-14-34-14s-24 4-34 14z"/>', 'Su quasi tutta la pelle, tranne palmi, piante, labbra e parte dei genitali.', 'Fusto di cellule cheratinizzate morte; nasce dal bulbo del follicolo, nel derma. Il muscolo erettore del pelo lo solleva.', 'Protezione (dal sole sul capo, dalla polvere nel naso), sensibilità al tatto leggero.', 'Alopecia; il ciclo del pelo (crescita, involuzione, riposo) spiega la caduta dopo chemioterapia.'],
    ['unghie', 'Unghie', 'Nails', '<circle cx="64" cy="382" r="6"/><circle cx="256" cy="382" r="6"/><circle cx="128" cy="626" r="5"/><circle cx="192" cy="626" r="5"/>', 'Sul dorso delle falangi distali di mani e piedi.', 'Lamina di cheratina dura prodotta dalla matrice ungueale, sotto la lunula.', 'Proteggono la punta delle dita e aiutano a prendere piccoli oggetti.', 'Il loro aspetto aiuta la diagnosi: unghie a cucchiaio nella carenza di ferro, dita a bacchetta di tamburo nell\'ipossia cronica; il tempo di riempimento capillare si valuta sul letto ungueale.'],
    ['mamm', 'Ghiandole mammarie', 'Mammary glands', '<circle cx="132" cy="196" r="13"/><circle cx="188" cy="196" r="13"/>', 'Nella mammella, davanti al muscolo grande pettorale.', 'Ghiandole sudoripare apocrine modificate; nella donna si sviluppano in pubertà e diventano funzionanti con gravidanza e allattamento.', 'Producono il latte.', 'Autopalpazione e screening del tumore della mammella; mastite durante l\'allattamento.']],
  isto: [
    'Cinque tipi di cellule nell\'epidermide: cellule staminali (strato basale), cheratinociti (la grande maggioranza, producono cheratina), melanociti (strato basale, producono melanina), cellule tattili di Merkel (tatto) e cellule dendritiche (difesa immunitaria).',
    'Strati dell\'epidermide dal profondo alla superficie: basale, spinoso, granuloso, lucido (solo nella cute spessa) e corneo. Un cheratinocita nasce nel basale e in qualche settimana arriva in superficie, morto e pieno di cheratina.',
    'Cute spessa (palmi, piante; epidermide di circa 0,5 mm) con cinque strati; cute sottile nel resto del corpo, con quattro strati e con peli.',
    'Derma: strato papillare (connettivo lasso, papille che si incastrano con le creste dell\'epidermide e lasciano le impronte digitali) e reticolare (connettivo denso irregolare, più profondo).',
    'Ghiandole: sudoripare merocrine (in quasi tutto il corpo, sudore acquoso per raffreddare), apocrine (ascelle, inguine; si attivano in pubertà), sebacee (sebo nel follicolo), ceruminose (condotto uditivo).'],
  funz: [
    'Barriera all\'acqua: lo strato granuloso produce lipidi che sigillano gli spazi tra le cellule.',
    'Termoregolazione: sudore che evapora e vasi del derma che si dilatano o si stringono.',
    'Il colore della pelle dipende soprattutto dalla melanina (eumelanina bruno-nera, feomelanina rossastra), poi da carotene ed emoglobina. Cianosi (blu), ittero (giallo), pallore ed eritema sono segni clinici.',
    'Sintesi di vitamina D: inizia nella pelle esposta agli UV e si completa in fegato e reni.'],
  svil: [
    'L\'epidermide nasce dall\'ectoderma, il derma dal mesoderma.',
    'Peli, unghie e ghiandole nascono come gemme dell\'epidermide che si approfondano nel derma.',
    'Il feto è coperto dal lanugo e dalla vernice caseosa (sebo e cellule morte) che lo protegge dal liquido amniotico.',
    'Con l\'età la pelle si assottiglia, perde elasticità, guarisce più lentamente e regola peggio la temperatura; il sole accelera l\'invecchiamento.'],
  clin: [
    'Ustioni: primo grado (solo epidermide, rossore), secondo grado (anche parte del derma, bolle), terzo grado (tutto lo spessore, spesso non dolente perché le terminazioni sono distrutte).',
    'Tumori della pelle: basocellulare (il più comune, raramente metastatizza), squamocellulare e melanoma (dai melanociti, il più pericoloso: regola ABCDE per riconoscere i nei sospetti).',
    'Lesioni da pressione: la compressione prolungata su sacro, talloni, trocanteri riduce il sangue al tessuto. Si prevengono con cambi di posizione e superfici adatte.',
    'Le vie di somministrazione intradermica e sottocutanea si basano sugli strati: intradermica nel derma (per esempio la prova della tubercolina), sottocutanea nell\'ipoderma (per esempio l\'insulina).'],
  num: [['5', 'strati dell\'epidermide nella cute spessa (4 nella sottile)', 5], ['5', 'tipi di cellule dell\'epidermide', 5], ['~0,5 mm', 'epidermide della cute spessa', 5]] };

A.sch = { t: 'Apparato scheletrico e articolazioni', c: '6–9', col: '#adb5bd',
  intro: 'Ossa, cartilagini e articolazioni: sostengono, proteggono, permettono il movimento e conservano calcio e midollo.',
  org: [
    ['cranio', 'Cranio', 'Skull', '<ellipse cx="160" cy="58" rx="30" ry="36"/>', 'Testa.', '22 ossa: 8 del neurocranio (frontale, 2 parietali, 2 temporali, occipitale, sfenoide, etmoide) e 14 della faccia; unite da suture. In più 3 ossicini per orecchio e l\'osso ioide.', 'Protegge encefalo e organi di senso; dà attacco ai muscoli della masticazione e della mimica.', 'Nel neonato le fontanelle (anteriore e posteriore) permettono il passaggio nel parto e la crescita; la fontanella tesa o infossata è un segno clinico.'],
    ['col', 'Colonna vertebrale', 'Vertebral column', '<path d="M160 104v226" stroke-width="7" stroke-dasharray="6 3" fill="none"/>', 'Asse del corpo, dalla testa al bacino.', '7 vertebre cervicali, 12 toraciche, 5 lombari, l\'osso sacro (5 vertebre fuse) e il coccige (circa 4); tra le vertebre i dischi intervertebrali. Quattro curve: cervicale, toracica, lombare, sacrale.', 'Sostiene testa e tronco, protegge il midollo spinale, lascia uscire i nervi spinali dai fori intervertebrali.', 'Ernia del disco (il nucleo polposo esce e comprime una radice nervosa), scoliosi, fratture vertebrali da osteoporosi; la puntura lombare si fa sotto la fine del midollo.'],
    ['gab', 'Gabbia toracica', 'Thoracic cage', '<path d="M128 160c-14 20-16 50-10 80M192 160c14 20 16 50 10 80M132 168c10 6 46 6 56 0M128 186c12 8 52 8 64 0M126 204c14 8 54 8 68 0M126 222c14 8 54 8 68 0" fill="none" stroke-width="3"/><path d="M160 156v62" stroke-width="6"/>', 'Torace.', 'Sterno (manubrio, corpo, processo xifoideo), 12 paia di coste e le vertebre toraciche. Coste vere 1–7 (direttamente allo sterno), false 8–12, fluttuanti 11–12.', 'Protegge cuore e polmoni; si muove con il respiro.', 'Il massaggio cardiaco si fa sulla metà inferiore dello sterno; le fratture costali possono ferire la pleura.'],
    ['arsup', 'Arto superiore', 'Upper limb', '<path d="M106 136l-14 110-20 120M214 136l14 110 20 120" fill="none" stroke-width="6"/><path d="M106 136l52 -4M214 136l-52 -4" stroke-width="4"/>', 'Dalla spalla alla mano.', 'Cingolo scapolare (clavicola e scapola) e 30 ossa per arto: omero, radio, ulna, 8 ossa del carpo, 5 metacarpi, 14 falangi.', 'Libero dal carico, è fatto per afferrare e muovere oggetti con precisione.', 'La frattura di clavicola è frequente nelle cadute; la frattura distale del radio nelle cadute sulla mano tesa.'],
    ['bac', 'Bacino', 'Pelvic girdle', '<path d="M116 304c10-18 30-22 44-14 14-8 34-4 44 14l-10 28c-10-8-24-8-34 0-10-8-24-8-34 0z"/>', 'Base del tronco.', 'Due ossa dell\'anca (ognuna nata da ileo, ischio e pube) unite davanti nella sinfisi pubica e dietro all\'osso sacro.', 'Porta il peso del tronco sugli arti inferiori e protegge gli organi pelvici.', 'Il bacino femminile è più largo e con uno stretto inferiore più ampio, adatto al parto.'],
    ['arinf', 'Arto inferiore', 'Lower limb', '<path d="M136 334l-6 140 -4 140M184 334l6 140 4 140" fill="none" stroke-width="7"/>', 'Dall\'anca al piede.', '30 ossa per arto: femore, rotula, tibia, fibula, 7 ossa del tarso, 5 metatarsi, 14 falangi. Il piede ha tre archi.', 'Regge il peso e permette di stare in piedi e camminare.', 'Frattura del collo del femore nell\'anziano; distorsione della caviglia (soprattutto dei legamenti laterali).']],
  isto: [
    'Il tessuto osseo è un connettivo con matrice mineralizzata (idrossiapatite di calcio) e fibre di collagene: il minerale dà durezza, il collagene flessibilità.',
    'Cellule: osteoprogenitrici (staminali), osteoblasti (formano matrice), osteociti (osteoblasti rimasti chiusi nelle lacune, collegati da canalicoli), osteoclasti (grandi cellule multinucleate che riassorbono l\'osso).',
    'Osso compatto organizzato in osteoni: lamelle concentriche attorno a un canale centrale con vasi e nervi. Osso spugnoso fatto di trabecole, con il midollo rosso negli spazi.',
    'Cartilagine ialina sulle superfici articolari e nelle cartilagini costali; fibrocartilagine nei dischi intervertebrali e nei menischi. Non ha vasi, perciò guarisce poco.',
    'Articolazione sinoviale: capsula articolare foderata da membrana sinoviale, liquido sinoviale, cartilagine articolare; a volte menischi o dischi.'],
  funz: [
    'Sostegno, protezione, movimento (leve per i muscoli), deposito di calcio e fosfato, produzione di cellule del sangue nel midollo rosso.',
    'L\'osso si rinnova di continuo: osteoblasti e osteoclasti rimodellano secondo il carico (per questo il movimento e il carico rinforzano l\'osso).',
    'Articolazioni: fibrose (suture, quasi immobili), cartilaginee (sinfisi pubica, dischi) e sinoviali (mobili). Le sinoviali sono di sei tipi: a sfera (spalla, anca), condiloidea, a sella (base del pollice), a cerniera (gomito), a perno (radio-ulnare prossimale, atlante-epistrofeo), piana.',
    'Movimenti: flessione/estensione, abduzione/adduzione, rotazione, circonduzione, pronazione/supinazione, flessione dorsale e plantare, inversione/eversione.'],
  svil: [
    'Ossificazione intramembranosa (direttamente dal mesenchima: ossa piatte del cranio, gran parte della clavicola) ed endocondrale (prima un modello di cartilagine poi sostituito: la maggior parte delle ossa).',
    'Le ossa lunghe crescono in lunghezza alla cartilagine di accrescimento (placca epifisaria), che si chiude alla fine della crescita.',
    'Il numero di ossa cambia con l\'età: il neonato ne ha di più, che poi si fondono; 206 è il conteggio tipico dell\'adulto.'],
  clin: [
    'Osteoporosi: meno massa ossea, fratture di vertebre, polso e femore. Fattori: età, menopausa, poco movimento, poco calcio e vitamina D.',
    'Artrosi (usura della cartilagine, legata all\'età e al carico) e artrite reumatoide (autoimmune, colpisce la membrana sinoviale, spesso piccole articolazioni delle mani in modo simmetrico).',
    'Ginocchio: menischi e legamenti crociati si lesionano spesso nello sport. Spalla: la più mobile e la più facile da lussare.',
    'La mobilizzazione precoce e la fisioterapia proteggono osso e articolazioni dopo un intervento o un ricovero.'],
  num: [['206', 'ossa nell\'adulto (numero tipico)', 7], ['22', 'ossa del cranio', 7], ['7 · 12 · 5', 'vertebre cervicali, toraciche, lombari', 7], ['30', 'ossa per ogni arto', 8], ['6', 'tipi di articolazioni sinoviali', 9]] };

A.mus = { t: 'Apparato muscolare', c: '10–12', col: '#e03131',
  intro: 'I muscoli scheletrici muovono le ossa, tengono la postura, producono calore e proteggono i visceri.',
  org: [
    ['scm', 'Sternocleidomastoideo', 'Sternocleidomastoid', '<path d="M146 100l8 32M174 100l-8 32" stroke-width="6" fill="none"/>', 'Lato del collo, dal processo mastoideo a sterno e clavicola.', 'Muscolo lungo a due capi.', 'Ruota la testa verso il lato opposto e la flette.', 'Punto di repere per la vena giugulare esterna e per i polsi carotidei, che stanno al suo margine anteriore.'],
    ['delt', 'Deltoide', 'Deltoid', '<ellipse cx="104" cy="150" rx="14" ry="20"/><ellipse cx="216" cy="150" rx="14" ry="20"/>', 'Spalla.', 'Muscolo triangolare che avvolge la spalla.', 'Abduce il braccio (lo alza di lato); le sue parti lo flettono e lo estendono.', 'Sede delle iniezioni intramuscolari di piccolo volume (come i vaccini), sotto l\'acromion, evitando il nervo ascellare.'],
    ['pett', 'Grande pettorale', 'Pectoralis major', '<path d="M124 166c10-8 28-8 34 0v34c-14 4-28 2-36-6zM196 166c-10-8-28-8-34 0v34c14 4 28 2 36-6z"/>', 'Parete anteriore del torace.', 'Muscolo ampio a ventaglio, dallo sterno e dalla clavicola all\'omero.', 'Flette, adduce e ruota medialmente il braccio.', 'Muscolo accessorio della respirazione nella dispnea (il paziente si appoggia sulle braccia per usarlo).'],
    ['bic', 'Bicipite brachiale', 'Biceps brachii', '<ellipse cx="94" cy="210" rx="8" ry="24"/><ellipse cx="226" cy="210" rx="8" ry="24"/>', 'Parte anteriore del braccio.', 'Due capi (lungo e breve) che finiscono sul radio.', 'Flette il gomito e supina l\'avambraccio.', 'Il riflesso bicipitale saggia i segmenti C5–C6.'],
    ['diaf', 'Diaframma', 'Diaphragm', '<path d="M118 244c14-24 70-24 84 0" fill="none" stroke-width="6" stroke-dasharray="7 3"/>', 'Separa torace e addome.', 'Muscolo a cupola con un centro tendineo.', 'Il principale muscolo dell\'inspirazione: contraendosi si abbassa e allarga il torace.', 'Innervato dal nervo frenico (C3–C5): le lesioni cervicali alte bloccano il respiro.'],
    ['retto', 'Retto dell\'addome', 'Rectus abdominis', '<rect x="148" y="232" width="24" height="76" rx="8"/>', 'Parete anteriore dell\'addome.', 'Muscolo diviso da intersezioni tendinee, avvolto dalla guaina dei retti; ai lati obliqui esterno e interno e trasverso.', 'Flette il tronco e comprime i visceri (tosse, defecazione, parto).', 'Diastasi dei retti dopo la gravidanza; la parete addominale è sede di ernie.'],
    ['glut', 'Medio gluteo e regione glutea', 'Gluteus medius', '<ellipse cx="124" cy="318" rx="9" ry="13"/><ellipse cx="196" cy="318" rx="9" ry="13"/>', 'Fianco e natica (qui disegnato di lato).', 'Grande gluteo, medio e piccolo gluteo.', 'Il grande gluteo estende l\'anca (salire le scale); medio e piccolo stabilizzano il bacino quando si sta su un piede.', 'La sede ventroglutea (medio gluteo) è la più sicura per le iniezioni intramuscolari negli adulti perché è lontana dal nervo sciatico.'],
    ['quad', 'Quadricipite femorale', 'Quadriceps femoris', '<ellipse cx="136" cy="400" rx="13" ry="46"/><ellipse cx="184" cy="400" rx="13" ry="46"/>', 'Coscia anteriore.', 'Quattro capi (retto femorale, vasto laterale, mediale, intermedio) che finiscono con il tendine rotuleo sulla tibia.', 'Estende il ginocchio.', 'Riflesso rotuleo (L2–L4); il vasto laterale è la sede intramuscolare dei lattanti.'],
    ['tib', 'Tibiale anteriore e polpaccio', 'Tibialis anterior, triceps surae', '<ellipse cx="131" cy="520" rx="8" ry="40"/><ellipse cx="189" cy="520" rx="8" ry="40"/>', 'Gamba.', 'Davanti il tibiale anteriore; dietro il tricipite della sura (gastrocnemio e soleo) con il tendine d\'Achille.', 'Il tibiale anteriore solleva il piede (flessione dorsale); il polpaccio lo spinge giù (flessione plantare, camminare e saltare).', 'Il «piede cadente» indica una lesione del nervo fibulare; la pompa muscolare del polpaccio aiuta il ritorno venoso (importante nella prevenzione della trombosi).']],
  isto: [
    'Tre tessuti muscolari: scheletrico (fibre lunghe, multinucleate, striate, volontarie), cardiaco (cellule ramificate, striate, unite da dischi intercalari, involontarie) e liscio (cellule fusate, senza striature, nelle pareti dei visceri e dei vasi).',
    'Il muscolo è avvolto da epimisio, i fasci da perimisio, le singole fibre da endomisio; queste guaine continuano nel tendine.',
    'Dentro la fibra ci sono le miofibrille, fatte di sarcomeri in fila: filamenti spessi di miosina e sottili di actina che scorrono gli uni sugli altri.',
    'Giunzione neuromuscolare: il motoneurone libera acetilcolina sulla placca motrice. Un motoneurone con tutte le fibre che innerva è un\'unità motoria.'],
  funz: [
    'Movimento, postura, stabilità delle articolazioni, produzione di calore (il brivido), protezione dei visceri, controllo degli orifizi (sfinteri).',
    'Ogni muscolo ha un\'origine (attacco fisso) e un\'inserzione (attacco mobile); agonisti, antagonisti, sinergisti e fissatori lavorano insieme.',
    'Le ossa fanno da leve, le articolazioni da fulcri: il tipo di leva decide se un muscolo guadagna forza o velocità.',
    'Contrazione: acetilcolina, potenziale d\'azione nella fibra, rilascio di calcio dal reticolo sarcoplasmatico, scorrimento di actina e miosina con consumo di ATP.'],
  svil: [
    'I muscoli scheletrici nascono dal mesoderma dei somiti (miotomi); i mioblasti si fondono e formano fibre multinucleate.',
    'Dopo la nascita le fibre aumentano di dimensione, non di numero; le cellule satelliti permettono una riparazione limitata.',
    'Con l\'età si perde massa e forza (sarcopenia): l\'esercizio la rallenta.'],
  clin: [
    'Sedi delle iniezioni intramuscolari: deltoide (piccoli volumi), ventroglutea (preferita negli adulti), vasto laterale (lattanti). Si scelgono lontano da grandi nervi e vasi.',
    'Distrofie muscolari (ereditarie, degenerazione delle fibre) e miastenia grave (autoimmune, contro i recettori dell\'acetilcolina: debolezza che peggiora con lo sforzo).',
    'Sindrome compartimentale: gonfiore dentro una loggia chiusa dalla fascia che comprime vasi e nervi; è un\'urgenza.',
    'L\'allettamento fa perdere forza in pochi giorni: la riabilitazione precoce limita il danno.'],
  num: [['~600', 'muscoli scheletrici nel corpo', 11], ['3', 'tipi di tessuto muscolare', 10]] };

A.ner = { t: 'Sistema nervoso', c: '13–17', col: '#7048e8',
  intro: 'Encefalo, midollo spinale, nervi e organi di senso. Per questo apparato l\'atlante ha tavole dedicate in 3D e 2D: aprile con i pulsanti qui sotto.',
  link: [['b3', 'Encefalo 3D'], ['s3', 'Midollo e nervi 3D'], ['ans', 'Sistema nervoso autonomo'], ['cn', 'Nervi cranici'], ['n3', 'Neuroni 3D']],
  org: [
    ['enc', 'Encefalo', 'Brain', '<ellipse cx="160" cy="52" rx="26" ry="24"/>', 'Nella cavità cranica.', 'Telencefalo (emisferi), diencefalo, tronco encefalico, cervelletto; avvolto dalle meningi (dura madre, aracnoide, pia madre) e immerso nel liquor.', 'Elabora sensazioni, comanda movimenti, regola funzioni vitali, sede di memoria, emozioni e linguaggio.', 'Ictus (ischemico o emorragico), trauma cranico; la scala di Glasgow valuta il livello di coscienza.'],
    ['mid', 'Midollo spinale', 'Spinal cord', '<path d="M160 100v176" stroke-width="5" fill="none"/>', 'Nel canale vertebrale, fino a circa L1–L2 nell\'adulto.', 'Sostanza grigia a farfalla al centro, sostanza bianca (fasci) attorno; 31 paia di nervi spinali.', 'Porta i segnali tra corpo ed encefalo e gestisce i riflessi.', 'Le lesioni danno deficit sotto il livello colpito; la puntura lombare si fa sotto la fine del midollo.'],
    ['nervi', 'Nervi periferici', 'Peripheral nerves', '<path d="M154 150l-58 80-14 120M166 150l58 80 14 120M150 300l-14 160-6 140M170 300l14 160 6 140" fill="none" stroke-width="2.5"/>', 'In tutto il corpo.', 'Fasci di assoni avvolti da endonevrio, perinevrio, epinevrio; plessi cervicale, brachiale, lombare e sacrale.', 'Portano comandi ai muscoli e alle ghiandole e informazioni sensitive al midollo.', 'Neuropatia diabetica (piede a rischio di ulcere), sindrome del tunnel carpale (nervo mediano).']],
  isto: [
    'Neuroni (corpo cellulare, dendriti, assone) e glia: nel sistema nervoso centrale astrociti, oligodendrociti, microglia, cellule ependimali; nel periferico cellule di Schwann e cellule satelliti.',
    'La mielina (oligodendrociti al centro, cellule di Schwann in periferia) accelera la conduzione; tra un manicotto e l\'altro ci sono i nodi di Ranvier.',
    'Sostanza grigia: corpi cellulari e sinapsi. Sostanza bianca: assoni mielinizzati.'],
  funz: [
    'Funzione sensitiva (raccoglie stimoli), integrativa (li elabora) e motoria (risponde).',
    'Sistema nervoso somatico (muscoli scheletrici, volontario) e autonomo (cuore, muscolatura liscia, ghiandole): simpatico (lotta o fuga) e parasimpatico (riposo e digestione).',
    'Riflesso: recettore, neurone sensitivo, centro nel midollo o nel tronco, neurone motorio, effettore.'],
  svil: [
    'Dal neuroectoderma si forma la piastra neurale, poi il tubo neurale (encefalo e midollo); dalle creste neurali nascono gangli, cellule di Schwann, midollare del surrene, melanociti.',
    'Difetti di chiusura del tubo neurale (spina bifida, anencefalia): l\'acido folico prima del concepimento ne riduce il rischio.'],
  clin: [
    'Valutazione neurologica: coscienza (Glasgow), pupille, forza e sensibilità, riflessi.',
    'Ictus: riconoscerlo presto (viso asimmetrico, braccio debole, parola alterata) cambia la prognosi.',
    'Dolore: la valutazione con scale numeriche o per immagini è parte dell\'assistenza.'],
  num: [['31', 'paia di nervi spinali', 14], ['12', 'paia di nervi cranici', 15]] };

A.end = { t: 'Sistema endocrino', c: 18, col: '#f08c00',
  intro: 'Ghiandole che liberano ormoni nel sangue: regolano metabolismo, crescita, acqua e sali, risposta allo stress e riproduzione.',
  org: [
    ['ipo', 'Ipotalamo e ipofisi', 'Hypothalamus and pituitary', '<circle cx="160" cy="66" r="7"/>', 'Alla base dell\'encefalo; l\'ipofisi sta nella sella turcica dello sfenoide.', 'Adenoipofisi (lobo anteriore, ghiandolare) e neuroipofisi (lobo posteriore, tessuto nervoso collegato all\'ipotalamo).', 'L\'ipotalamo comanda l\'adenoipofisi con ormoni di rilascio; l\'adenoipofisi produce GH, TSH, ACTH, FSH, LH, prolattina; la neuroipofisi libera ADH e ossitocina prodotti dall\'ipotalamo.', 'Tumori ipofisari (possono comprimere il chiasma ottico), diabete insipido (manca ADH: molta urina diluita).'],
    ['pin', 'Ghiandola pineale', 'Pineal gland', '<circle cx="160" cy="48" r="4"/>', 'Nel diencefalo, sopra il tetto del mesencefalo.', 'Piccola ghiandola che con l\'età accumula sali di calcio.', 'Secerne melatonina, soprattutto di notte: partecipa ai ritmi circadiani.', 'Disturbi del ritmo sonno-veglia (turni, jet lag).'],
    ['tir', 'Tiroide', 'Thyroid gland', '<path d="M148 116c4 8 20 8 24 0l-2 10c-6 4-14 4-20 0z"/>', 'Davanti alla trachea, sotto la laringe.', 'Due lobi uniti dall\'istmo; follicoli pieni di colloide (tireoglobulina); cellule C tra i follicoli.', 'Gli ormoni tiroidei (T3, T4, con iodio) alzano il metabolismo; la calcitonina abbassa il calcio nel sangue.', 'Ipotiroidismo (stanchezza, freddo, aumento di peso) e ipertiroidismo; gozzo da carenza di iodio.'],
    ['para', 'Paratiroidi', 'Parathyroid glands', '<circle cx="150" cy="120" r="2.5"/><circle cx="170" cy="120" r="2.5"/><circle cx="151" cy="127" r="2.5"/><circle cx="169" cy="127" r="2.5"/>', 'Sulla faccia posteriore della tiroide.', 'Di solito quattro piccole ghiandole.', 'Il paratormone alza il calcio nel sangue (osso, rene, vitamina D).', 'Se tolte per errore in un intervento alla tiroide: calcio basso, formicolii e crampi (tetania).'],
    ['timo', 'Timo', 'Thymus', '<path d="M152 140h16l-2 22h-12z"/>', 'Nel mediastino, dietro lo sterno.', 'Grande nel bambino, poi sostituito in gran parte da grasso.', 'Ormoni (timosine) e maturazione dei linfociti T.', 'Legato a malattie autoimmuni come la miastenia (talvolta si toglie il timo).'],
    ['surr', 'Ghiandole surrenali', 'Adrenal glands', '<path d="M128 252l8-10 8 10zM176 252l8-10 8 10z"/>', 'Sopra i reni.', 'Corticale (tre zone: glomerulare, fascicolata, reticolare) e midollare (cellule nate dalle creste neurali).', 'Corticale: aldosterone (sodio e potassio), cortisolo (stress, glucosio, infiammazione), androgeni. Midollare: adrenalina e noradrenalina.', 'Morbo di Addison (insufficienza corticale), sindrome di Cushing (eccesso di cortisolo, anche da terapia cortisonica lunga).'],
    ['panc', 'Isole pancreatiche', 'Pancreatic islets', '<path d="M150 262c12-6 34-6 44 0-10 6-32 8-44 0z"/>', 'Disperse nel pancreas, dietro lo stomaco.', 'Isole di Langerhans: cellule alfa (glucagone), beta (insulina), delta (somatostatina).', 'L\'insulina abbassa il glucosio nel sangue, il glucagone lo alza.', 'Diabete mellito tipo 1 (autoimmune, mancano le cellule beta) e tipo 2 (resistenza all\'insulina); ipoglicemia da terapia.'],
    ['gon', 'Gonadi', 'Gonads', '<circle cx="140" cy="318" r="5"/><circle cx="180" cy="318" r="5"/>', 'Ovaie nella pelvi, testicoli nello scroto.', 'Follicoli ovarici; cellule interstiziali di Leydig nel testicolo.', 'Estrogeni e progesterone; testosterone.', 'Menopausa, ipogonadismo, terapie ormonali.']],
  isto: [
    'Ghiandole endocrine: senza dotto, con cellule a contatto con capillari fenestrati in cui versano gli ormoni.',
    'Tiroide: follicoli rivestiti da epitelio cubico che circondano la colloide. Corticale del surrene in tre zone concentriche, midollare al centro.',
    'Neuroipofisi: assoni e terminazioni dei neuroni ipotalamici; adenoipofisi: cordoni di cellule ghiandolari.'],
  funz: [
    'Gli ormoni agiscono a distanza sulle cellule che hanno il recettore giusto: più lenti e duraturi dei segnali nervosi.',
    'Asse ipotalamo-ipofisi-ghiandola con feedback negativo: per esempio il cortisolo alto frena CRH e ACTH.',
    'Ormoni idrosolubili (peptidi, catecolamine) agiscono su recettori di membrana; liposolubili (steroidi, ormoni tiroidei) entrano nella cellula e agiscono sui geni.'],
  svil: [
    'L\'adenoipofisi nasce dal tetto della bocca primitiva (tasca di Rathke), la neuroipofisi dal pavimento del diencefalo.',
    'La tiroide scende dalla base della lingua al collo; residui del percorso possono dare cisti del dotto tireoglosso.',
    'La midollare del surrene nasce dalle creste neurali, la corticale dal mesoderma.'],
  clin: [
    'Gestione del diabete: glicemia capillare, segni di ipoglicemia (sudore, tremore, confusione), cura del piede.',
    'Terapia cortisonica lunga: non va sospesa all\'improvviso perché il surrene si è «spento».',
    'Dopo tiroidectomia: controllo del calcio e della voce (nervo laringeo ricorrente vicino alla tiroide).'],
  num: [['4', 'paratiroidi (di solito)', 18], ['3', 'zone della corticale del surrene', 18]] };

A.cv = { t: 'Apparato cardiovascolare e sangue', c: '19–21', col: '#c92a2a',
  intro: 'Il cuore spinge il sangue in due circuiti: polmonare (verso i polmoni) e sistemico (verso tutto il corpo).',
  org: [
    ['cuore', 'Cuore', 'Heart', '<path d="M158 196c-10-10-28-4-26 12 2 14 18 24 30 34 12-10 26-22 26-36 0-14-18-18-30-10z"/>', 'Nel mediastino, con la punta in basso a sinistra.', 'Quattro cavità (due atri, due ventricoli), quattro valvole (tricuspide, polmonare, mitrale, aortica); parete con endocardio, miocardio, epicardio, avvolto dal pericardio. Circa 300 g.', 'Pompa: il ventricolo destro manda il sangue ai polmoni, il sinistro all\'aorta.', 'Infarto (occlusione di una coronaria), scompenso cardiaco, aritmie; si ascoltano i toni cardiaci e si valuta il polso apicale.'],
    ['aorta', 'Aorta e grandi arterie', 'Aorta and arteries', '<path d="M162 196c0-22 14-24 14-6v120l-20 24M176 300l20 24M170 186l-14-64M168 190l-70 30-22 140M176 190l46 30 22 140M156 334l-20 140-6 130M196 334l-6 140 4 130" fill="none" stroke-width="3"/>', 'Dal ventricolo sinistro in tutto il corpo.', 'Arco aortico con tronco brachiocefalico, carotide comune sinistra e succlavia sinistra; aorta toracica e addominale; poi iliache.', 'Portano sangue ossigenato agli organi.', 'Polsi palpabili: carotideo, radiale, brachiale (per la pressione), femorale, popliteo, pedidio. Aneurisma dell\'aorta addominale.'],
    ['vene', 'Vene cave e vene degli arti', 'Venae cavae and veins', '<path d="M152 196v-60M152 214v100M150 150l-56 70-22 140M150 316l-20 150-6 140" fill="none" stroke-width="3" stroke-dasharray="5 3"/>', 'Riportano il sangue all\'atrio destro.', 'Vena cava superiore e inferiore; vene superficiali (cefalica, basilica, mediana cubitale; grande safena) e profonde. Molte hanno valvole.', 'Riportano il sangue al cuore; contengono la maggior parte del volume di sangue.', 'Prelievo e accesso venoso (spesso la vena mediana cubitale al gomito), trombosi venosa profonda, vene varicose.']],
  isto: [
    'Parete dei vasi in tre tonache: interna o intima (endotelio), media (muscolo liscio ed elastina), esterna o avventizia (connettivo). Le arterie hanno la media più spessa, le vene un lume più ampio e valvole, i capillari solo endotelio e membrana basale.',
    'Miocardio: cellule striate, ramificate, con uno o due nuclei, unite da dischi intercalari con giunzioni comunicanti (passa la corrente) e desmosomi (tengono insieme).',
    'Sangue: plasma (circa 55%), globuli rossi (circa 45%), e meno dell\'1% tra globuli bianchi e piastrine. Il globulo rosso non ha nucleo ed è pieno di emoglobina; vive circa 120 giorni.',
    'Globuli bianchi: neutrofili, eosinofili, basofili (granulociti), linfociti e monociti.'],
  funz: [
    'Sistema di conduzione: nodo senoatriale (il pacemaker) → nodo atrioventricolare → fascio atrioventricolare (di His) → branche → fibre di Purkinje.',
    'Ciclo cardiaco: sistole (contrazione) e diastole (riempimento); i toni cardiaci corrispondono alla chiusura delle valvole.',
    'La pressione arteriosa dipende da gittata cardiaca e resistenze; gli scambi avvengono nei capillari.',
    'Sangue: trasporto di gas, nutrienti, ormoni; difesa; coagulazione; regolazione di pH e temperatura.'],
  svil: [
    'Il cuore nasce da un tubo che si ripiega e si divide; batte già alla fine della terza-quarta settimana.',
    'Nel feto il sangue salta i polmoni attraverso il forame ovale e il dotto arterioso, che si chiudono dopo la nascita.',
    'Difetti congeniti frequenti: difetti del setto interventricolare, pervietà del dotto arterioso.'],
  clin: [
    'Parametri vitali: frequenza e ritmo del polso, pressione arteriosa, tempo di riempimento capillare, saturazione.',
    'Rianimazione cardiopolmonare: compressioni sulla metà inferiore dello sterno, defibrillazione precoce.',
    'Emocromo: numero di globuli rossi, ematocrito, emoglobina, globuli bianchi, piastrine; anemia e infezioni si leggono qui.',
    'Gruppi sanguigni AB0 e Rh: la verifica prima di ogni trasfusione evita reazioni gravi.'],
  num: [['4–6 L', 'sangue in un adulto', 19], ['55% / 45%', 'plasma / globuli rossi', 19], ['120 giorni', 'vita di un globulo rosso', 19], ['7,35–7,45', 'pH del sangue', 19], ['~300 g', 'peso del cuore adulto', 20]] };

A.lin = { t: 'Sistema linfatico e immunitario', c: 22, col: '#2f9e44',
  intro: 'Vasi linfatici, linfonodi e organi linfoidi: riportano al sangue il liquido uscito dai capillari e ospitano le cellule della difesa.',
  org: [
    ['lnf', 'Linfonodi', 'Lymph nodes', '<circle cx="140" cy="112" r="4"/><circle cx="180" cy="112" r="4"/><circle cx="114" cy="168" r="4"/><circle cx="206" cy="168" r="4"/><circle cx="136" cy="330" r="4"/><circle cx="184" cy="330" r="4"/>', 'Lungo i vasi linfatici, raccolti soprattutto in collo, ascelle, inguine, torace e addome.', 'Capsula, corticale con follicoli di linfociti B, paracorticale con linfociti T, midollare; la linfa entra dai vasi afferenti ed esce dall\'ilo.', 'Filtrano la linfa e vi si attiva la risposta immunitaria.', 'Linfonodi ingrossati nelle infezioni e nei tumori; le metastasi viaggiano lungo le vie linfatiche (per questo si studia il linfonodo sentinella).'],
    ['milza', 'Milza', 'Spleen', '<ellipse cx="200" cy="248" rx="9" ry="14"/>', 'Ipocondrio sinistro, dietro lo stomaco.', 'Polpa rossa (sangue, distrugge i globuli rossi vecchi) e polpa bianca (linfociti attorno alle arterie).', 'Filtra il sangue, rimuove i globuli rossi invecchiati, risponde agli antigeni nel sangue.', 'Si rompe facilmente nei traumi; dopo la splenectomia aumenta il rischio di alcune infezioni gravi (si vaccina).'],
    ['dotto', 'Dotto toracico', 'Thoracic duct', '<path d="M162 290v-170l10-6" fill="none" stroke-width="3"/>', 'Dall\'addome (cisterna del chilo) lungo la colonna fino alla base del collo a sinistra.', 'Il vaso linfatico più grande.', 'Raccoglie la linfa di tutto il corpo tranne il quadrante superiore destro (arto superiore destro, lato destro di torace e testa), che drena nel dotto linfatico destro; entrambi sboccano nelle vene succlavie.', 'Le lesioni del dotto toracico portano linfa nella pleura (chilotorace).'],
    ['tons', 'Tonsille', 'Tonsils', '<circle cx="152" cy="86" r="3"/><circle cx="168" cy="86" r="3"/>', 'Nella faringe.', 'Masse di tessuto linfoide non incapsulate (palatine, faringea o adenoidi, linguali).', 'Sorvegliano ciò che entra con aria e cibo.', 'Tonsillite; adenoidi ingrossate nel bambino (respirazione orale, otiti).']],
  isto: [
    'Capillari linfatici a fondo cieco con cellule endoteliali sovrapposte che fanno da valvole; i vasi più grandi hanno valvole come le vene.',
    'Tessuto linfoide diffuso nelle mucose (MALT) e noduli linfoidi; organi linfoidi incapsulati: linfonodi, timo, milza.',
    'Cellule: linfociti T e B, cellule NK, macrofagi, cellule dendritiche che presentano l\'antigene.',
    'Organi linfoidi primari (dove nascono e maturano i linfociti): midollo osseo rosso e timo. Secondari (dove incontrano l\'antigene): linfonodi, milza, tonsille, MALT.'],
  funz: [
    'Ritorno dei liquidi: i capillari perdono più liquido di quanto ne riprendano; i linfatici lo riportano al sangue.',
    'Assorbimento dei grassi dall\'intestino attraverso i vasi chiliferi dei villi.',
    'Difesa: immunità innata (barriere, infiammazione, fagociti) e adattativa (linfociti B con anticorpi, linfociti T citotossici e helper), con memoria immunitaria.'],
  svil: [
    'I vasi linfatici nascono come gemme dalle vene embrionali.',
    'Il timo nasce dalle tasche faringee; è massimo nel bambino e poi involve.'],
  clin: [
    'Linfedema: gonfiore dopo l\'asportazione dei linfonodi (per esempio dell\'ascella nel tumore della mammella); si tratta con drenaggio linfatico e bendaggi.',
    'Vaccinazioni: sfruttano la memoria immunitaria.',
    'Paziente immunodepresso (chemioterapia, trapianto, HIV): attenzione all\'igiene e ai segni di infezione.'],
  num: [['2', 'grandi dotti linfatici (toracico e destro)', 22]] };

A.resp = { t: 'Apparato respiratorio', c: 23, col: '#1c7ed6',
  intro: 'Vie aeree e polmoni: portano l\'aria agli alveoli, dove l\'ossigeno entra nel sangue e l\'anidride carbonica esce.',
  org: [
    ['naso', 'Naso e faringe', 'Nose and pharynx', '<path d="M154 66l6 14 6-14M156 84h8v16h-8z"/>', 'Testa e collo.', 'Cavità nasali con turbinati; faringe in tre parti: nasofaringe, orofaringe, laringofaringe.', 'Riscaldano, umidificano e filtrano l\'aria; la faringe è in comune con il cibo.', 'Epistassi; il sondino nasogastrico passa dal naso alla faringe e poi all\'esofago.'],
    ['lar', 'Laringe e trachea', 'Larynx and trachea', '<rect x="155" y="104" width="10" height="56" rx="4"/>', 'Collo, davanti all\'esofago.', 'Laringe con cartilagini (tiroidea, cricoidea, epiglottide) e corde vocali. Trachea lunga circa 12 cm e larga 2,5 cm, sostenuta da 16–20 anelli di cartilagine a C.', 'Conducono l\'aria; la laringe produce la voce e l\'epiglottide chiude le vie aeree quando si deglutisce.', 'Tracheostomia e intubazione; disfagia e aspirazione nei pazienti con deficit della deglutizione.'],
    ['bron', 'Bronchi', 'Bronchi', '<path d="M160 160l-16 22M160 160l18 20" fill="none" stroke-width="4"/>', 'Nel torace, dall\'ilo dentro i polmoni.', 'Il bronco principale destro è più corto, più largo e più verticale del sinistro (che è lungo circa 5 cm); si dividono in lobari, segmentali, bronchioli.', 'Distribuiscono l\'aria ai lobi e ai segmenti.', 'I corpi estranei inalati finiscono più spesso nel bronco destro. Asma: restringimento dei bronchioli.'],
    ['polm', 'Polmoni', 'Lungs', '<path d="M146 160c-20 4-30 30-30 70 0 12 4 18 14 18 10-2 18-6 22-12v-70z"/><path d="M174 160c20 4 30 30 30 70 0 12-4 18-14 18-10-2-18-6-22-12v-70z"/>', 'Ai lati del mediastino, avvolti dalla pleura.', 'Il polmone destro ha tre lobi (superiore, medio, inferiore), il sinistro due e l\'incisura cardiaca. Ogni polmone ha circa 150 milioni di alveoli.', 'Scambio dei gas con il sangue: circa 70 m² di superficie per polmone.', 'Polmonite, BPCO, pneumotorace; l\'auscultazione si fa lobo per lobo, anche da dietro per i lobi inferiori.']],
  isto: [
    'Le vie di conduzione sono rivestite da epitelio pseudostratificato cilindrico ciliato con cellule caliciformi: il muco cattura le particelle e le ciglia lo spingono verso la gola (scala mobile mucociliare).',
    'Bronchi con anelli o placche di cartilagine; i bronchioli non hanno cartilagine e sono avvolti da muscolo liscio.',
    'Alveoli: cellule alveolari pavimentose (tipo I, sottili, per lo scambio) e grandi cellule alveolari (tipo II, più numerose ma occupano meno superficie: producono il surfattante e riparano l\'epitelio); macrofagi alveolari.',
    'Membrana respiratoria sottilissima: epitelio alveolare, membrane basali fuse, endotelio del capillare.'],
  funz: [
    'Ventilazione: in inspirazione il diaframma e gli intercostali esterni allargano il torace, la pressione negli alveoli scende e l\'aria entra; l\'espirazione a riposo è passiva (ritorno elastico).',
    'Il surfattante riduce la tensione superficiale e impedisce agli alveoli di collassare in espirazione.',
    'Gli scambi avvengono per diffusione secondo le pressioni parziali di ossigeno e anidride carbonica.',
    'Altre funzioni: voce, olfatto, equilibrio acido-base (eliminando CO₂), aiuto alla pressione addominale.'],
  svil: [
    'Le vie aeree nascono da una gemma dell\'intestino anteriore (endoderma) che si ramifica.',
    'Il surfattante si produce in quantità sufficiente solo verso la fine della gravidanza: nei prematuri manca e può dare la sindrome da distress respiratorio (si danno corticosteroidi alla madre e surfattante al neonato).'],
  clin: [
    'Valutazione: frequenza respiratoria, saturazione, uso dei muscoli accessori, auscultazione.',
    'Posizione semiseduta per chi ha dispnea; mobilizzazione ed esercizi respiratori dopo un intervento per prevenire atelettasia e polmonite.',
    'Il fumo paralizza le ciglia e infiamma le vie aeree: è la causa principale di BPCO e tumore del polmone.'],
  num: [['3 / 2', 'lobi del polmone destro / sinistro', 23], ['~150 milioni', 'alveoli per polmone', 23], ['~70 m²', 'superficie di scambio per polmone', 23], ['16–20', 'anelli di cartilagine della trachea', 23]] };

A.dig = { t: 'Apparato digerente', c: 24, col: '#a0522d',
  intro: 'Un tubo dalla bocca all\'ano con le ghiandole annesse (salivari, fegato, pancreas): demolisce il cibo e ne assorbe i nutrienti.',
  org: [
    ['bocca', 'Bocca e denti', 'Mouth and teeth', '<path d="M150 82c6 4 14 4 20 0"/>', 'Testa.', 'Lingua, denti (20 decidui nel bambino, 32 permanenti nell\'adulto), ghiandole salivari (parotidi, sottomandibolari, sottolinguali).', 'Masticazione, inizio della digestione dell\'amido con l\'amilasi salivare, gusto, deglutizione.', 'Igiene orale del paziente allettato; la bocca secca e le lesioni del cavo orale nella chemioterapia.'],
    ['esof', 'Esofago', 'Esophagus', '<path d="M164 100v140" stroke-width="4" fill="none"/>', 'Dietro la trachea, attraversa il diaframma.', 'Tubo muscolare: muscolo scheletrico in alto, liscio in basso; sfintere esofageo inferiore.', 'Porta il cibo allo stomaco con la peristalsi.', 'Malattia da reflusso gastroesofageo; varici esofagee nella cirrosi.'],
    ['stom', 'Stomaco', 'Stomach', '<path d="M174 236c20-6 32 6 28 22-4 14-22 22-38 18-8-2-8-10 0-12 12-2 18-8 14-18z"/>', 'Ipocondrio sinistro ed epigastrio.', 'Cardias, fondo, corpo, antro e piloro; pliche della mucosa; tre strati di muscolo.', 'Deposito del cibo, digestione delle proteine con acido e pepsina, rimescolamento; fattore intrinseco per la vitamina B12.', 'Ulcera peptica (spesso Helicobacter pylori o antinfiammatori), sondino nasogastrico.'],
    ['fegato', 'Fegato e colecisti', 'Liver and gallbladder', '<path d="M118 236c20-10 50-10 68 -2-4 12-22 22-44 26-16 2-26-8-24-24z"/><circle cx="146" cy="262" r="5"/>', 'Ipocondrio destro ed epigastrio, sotto il diaframma.', 'La ghiandola più grande del corpo (circa 1,4 kg); lobuli con lamine di epatociti, sinusoidi e vena centrale; la colecisti conserva e concentra la bile.', 'Produce la bile, elabora i nutrienti, conserva glicogeno, produce proteine del plasma (albumina, fattori della coagulazione), disintossica e metabolizza i farmaci.', 'Ittero, epatiti, cirrosi; i calcoli della colecisti danno colica biliare.'],
    ['pancr', 'Pancreas', 'Pancreas', '<path d="M150 266c12-6 34-6 44 0-10 6-32 8-44 0z"/>', 'Dietro lo stomaco, con la testa nell\'ansa del duodeno.', 'In gran parte ghiandola esocrina (acini con enzimi), con le isole endocrine sparse.', 'Il succo pancreatico con bicarbonato ed enzimi digerisce proteine, grassi, carboidrati nel duodeno.', 'Pancreatite acuta (spesso da calcoli o alcol).'],
    ['tenue', 'Intestino tenue', 'Small intestine', '<path d="M140 280c10-6 30 6 40 0s14 10 4 14-30-6-40 0-14 12-4 16 30-4 40 0" fill="none" stroke-width="5"/>', 'Al centro dell\'addome.', 'Duodeno (primi 25 cm), digiuno e ileo; nel vivente lungo circa 2,7–4,5 m, largo 2,5 cm. Pliche circolari, villi e microvilli moltiplicano la superficie.', 'Quasi tutta la digestione chimica e l\'assorbimento dei nutrienti.', 'Occlusione intestinale, malattia celiaca (atrofia dei villi), morbo di Crohn.'],
    ['crasso', 'Intestino crasso', 'Large intestine', '<path d="M134 320v-50c0-8 6-10 14-10h26c8 0 12 4 12 10v50M186 320c0 8-6 14-14 14" fill="none" stroke-width="7"/>', 'Cornice attorno al tenue: cieco con appendice, colon ascendente, trasverso, discendente, sigma, retto, canale anale.', 'Lungo circa 1,5 m e largo 6,5 cm (misure sul cadavere); tenie, haustra.', 'Assorbe acqua e sali, ospita il microbiota, forma ed elimina le feci.', 'Appendicite, diverticoli, tumore del colon-retto (screening con sangue occulto e colonscopia), stomie.']],
  isto: [
    'La parete del tubo ha quattro tonache: mucosa (epitelio, lamina propria, muscolaris mucosae), sottomucosa (vasi, ghiandole, plesso nervoso sottomucoso), muscolare esterna (circolare interna e longitudinale esterna, con il plesso mienterico) e sierosa o avventizia.',
    'L\'epitelio cambia con la funzione: pavimentoso stratificato in bocca, esofago e canale anale (resiste all\'attrito); cilindrico semplice da stomaco a retto (secerne e assorbe).',
    'Stomaco: ghiandole gastriche con cellule parietali (acido cloridrico e fattore intrinseco), principali (pepsinogeno), mucose ed endocrine.',
    'Tenue: villi con enterociti a orlo a spazzola, cellule caliciformi, cripte; nell\'ileo le placche di Peyer (tessuto linfoide).',
    'Fegato: lobuli esagonali con lamine di epatociti, sinusoidi e macrofagi stellati; ai vertici le triadi portali (arteria, vena porta, dotto biliare).'],
  funz: [
    'Ingestione, digestione meccanica e chimica, assorbimento, compattamento ed eliminazione.',
    'Il sangue dell\'intestino passa prima dal fegato attraverso la vena porta (effetto di primo passaggio per i farmaci presi per bocca).',
    'Il sistema nervoso enterico coordina la peristalsi; il parasimpatico la stimola, il simpatico la rallenta.'],
  svil: [
    'Il tubo digerente nasce dall\'endoderma: intestino anteriore, medio e posteriore. Fegato e pancreas sono gemme dell\'intestino anteriore.',
    'L\'intestino medio cresce fuori dall\'addome nel cordone ombelicale, ruota e rientra: errori di rotazione e chiusura danno onfalocele o volvolo.'],
  clin: [
    'Nutrizione enterale (sondino, PEG) e parenterale; valutazione della deglutizione prima di alimentare per bocca.',
    'Cura delle stomie (colostomia, ileostomia) e della cute intorno.',
    'Stipsi da immobilità e da oppioidi; idratazione e mobilizzazione la prevengono.'],
  num: [['20 / 32', 'denti decidui / permanenti', 24], ['~1,4 kg', 'fegato, la ghiandola più grande', 24], ['2,7–4,5 m', 'intestino tenue nel vivente', 24], ['~1,5 m', 'intestino crasso', 24], ['4', 'tonache della parete', 24]] };

A.uri = { t: 'Apparato urinario', c: 25, col: '#e6a700',
  intro: 'Reni, ureteri, vescica e uretra: filtrano il sangue, regolano acqua, sali, pH e pressione, ed eliminano le scorie con l\'urina.',
  org: [
    ['rene', 'Reni', 'Kidneys', '<path d="M126 262c-8 0-12 10-10 22 2 12 8 20 16 18 6-2 6-10 4-14 4-4 4-12 0-16 0-6-4-10-10-10z"/><path d="M194 262c8 0 12 10 10 22-2 12-8 20-16 18-6-2-6-10-4-14-4-4-4-12 0-16 0-6 4-10 10-10z"/>', 'Dietro il peritoneo (retroperitoneali), ai lati della colonna, all\'altezza delle ultime vertebre toraciche e prime lombari.', 'Circa 150 g e 11 cm ciascuno; corticale, midollare con le piramidi, calici e pelvi renale; circa 1,2 milioni di nefroni per rene.', 'Filtrano il sangue e producono urina; regolano acqua, sodio, potassio, pH e pressione (renina); producono eritropoietina e attivano la vitamina D.', 'Insufficienza renale acuta e cronica, dialisi; il dosaggio di molti farmaci dipende dalla funzione renale.'],
    ['uret', 'Ureteri', 'Ureters', '<path d="M128 302l12 40M192 302l-12 40" fill="none" stroke-width="3"/>', 'Dal rene alla vescica, dietro il peritoneo.', 'Tubi muscolari lunghi circa 25 cm.', 'Portano l\'urina alla vescica con onde peristaltiche.', 'Calcoli: la colica renale è un dolore molto intenso che si irradia all\'inguine.'],
    ['vesc', 'Vescica', 'Urinary bladder', '<ellipse cx="160" cy="342" rx="16" ry="11"/>', 'Nella pelvi, dietro la sinfisi pubica.', 'Muscolo detrusore, epitelio di transizione, trigono; può contenere fino a circa 800 mL.', 'Conserva l\'urina e la svuota nella minzione.', 'Ritenzione urinaria (globo vescicale), incontinenza, cateterismo vescicale.'],
    ['uretra', 'Uretra', 'Urethra', '<path d="M160 352v16" stroke-width="3" fill="none"/>', 'Dalla vescica all\'esterno.', 'Nella donna 3–4 cm; nell\'uomo circa 18 cm, con tratto prostatico, membranoso e spongioso.', 'Porta fuori l\'urina (e nell\'uomo anche lo sperma).', 'L\'uretra breve rende le infezioni urinarie più frequenti nella donna; il cateterismo nell\'uomo segue le curve dell\'uretra lunga.']],
  isto: [
    'Nefrone: corpuscolo renale (glomerulo di capillari dentro la capsula di Bowman, con i podociti) e tubulo renale (contorto prossimale, ansa del nefrone o di Henle, contorto distale), che sbocca nei dotti collettori.',
    'Membrana di filtrazione: endotelio fenestrato, membrana basale, fessure tra i pedicelli dei podociti.',
    'Il tubulo prossimale ha cellule cubiche con orlo a spazzola (riassorbe molto); l\'apparato iuxtaglomerulare produce renina.',
    'Vie urinarie rivestite da epitelio di transizione (urotelio), che si appiattisce quando la vescica si riempie.'],
  funz: [
    'Tre processi: filtrazione glomerulare, riassorbimento tubulare (torna nel sangue quasi tutta l\'acqua e i nutrienti) e secrezione tubulare.',
    'ADH e aldosterone regolano quanta acqua e quanto sodio trattenere.',
    'La minzione è un riflesso del midollo sacrale controllato volontariamente dallo sfintere esterno.'],
  svil: [
    'Tre generazioni di reni nell\'embrione (pronefro, mesonefro, metanefro): il rene definitivo nasce dal metanefro e risale dalla pelvi all\'addome.',
    'Alla nascita ogni rene ha già oltre un milione di nefroni: dopo non se ne formano di nuovi.'],
  clin: [
    'Bilancio idrico: misurare entrate e uscite, diuresi oraria nei pazienti critici, peso giornaliero.',
    'Infezioni urinarie, soprattutto con catetere: asepsi nel posizionamento e rimozione appena possibile.',
    'Esame delle urine e creatinina per valutare la funzione renale.'],
  num: [['~1,2 milioni', 'nefroni per rene', 25], ['~150 g', 'peso di un rene', 25], ['~25 cm', 'lunghezza dell\'uretere', 25], ['3–4 / ~18 cm', 'uretra femminile / maschile', 25], ['fino a ~800 mL', 'capacità della vescica', 25]] };

A.rip = { t: 'Apparato riproduttivo', c: 26, col: '#d6336c',
  intro: 'Gonadi, vie genitali e ghiandole annesse: producono i gameti e gli ormoni sessuali; nella donna ospitano la gravidanza.',
  sesso: true,
  org: [
    ['ova', 'Ovaie', 'Ovaries', '<ellipse cx="138" cy="318" rx="6" ry="4"/><ellipse cx="182" cy="318" rx="6" ry="4"/>', 'Nella pelvi, ai lati dell\'utero.', 'Corticale con i follicoli in vari stadi, midollare con i vasi.', 'Producono gli ovociti ed estrogeni e progesterone.', 'Cisti ovariche, sindrome dell\'ovaio policistico, tumore dell\'ovaio.', 'F'],
    ['tube', 'Tube uterine', 'Uterine tubes', '<path d="M144 316c6-6 10-4 16 2M176 316c-6-6-10-4-16 2" fill="none" stroke-width="3"/>', 'Dall\'utero verso le ovaie.', 'Infundibolo con le fimbrie, ampolla, istmo; epitelio ciliato.', 'Raccolgono l\'ovocita; la fecondazione avviene di solito nell\'ampolla.', 'Gravidanza ectopica (impianto nella tuba).', 'F'],
    ['utero', 'Utero e vagina', 'Uterus and vagina', '<path d="M152 318h16l-2 20h-12z"/><rect x="156" y="338" width="8" height="18" rx="3"/>', 'Nella pelvi, tra vescica e retto.', 'Fondo, corpo, collo (cervice); parete con endometrio, miometrio, perimetrio.', 'Accoglie l\'embrione e il feto; il miometrio si contrae nel parto; l\'endometrio si sfalda nella mestruazione.', 'Pap test e screening del tumore della cervice; emorragia dopo il parto se l\'utero non si contrae.', 'F'],
    ['test', 'Testicoli ed epididimo', 'Testes and epididymis', '<ellipse cx="152" cy="376" rx="6" ry="8"/><ellipse cx="168" cy="376" rx="6" ry="8"/>', 'Nello scroto, fuori dalla cavità addominale (temperatura più bassa).', 'Tubuli seminiferi con cellule della linea germinale e cellule del Sertoli; cellule di Leydig nell\'interstizio; l\'epididimo conserva e fa maturare gli spermatozoi.', 'Producono spermatozoi e testosterone.', 'Criptorchidismo, torsione del testicolo (urgenza), autopalpazione per il tumore del testicolo.', 'M'],
    ['vie', 'Vie spermatiche e ghiandole', 'Ducts and accessory glands', '<path d="M152 368c-10-20-6-40 4-30M168 368c10-20 6-40-4-30" fill="none" stroke-width="2.5"/><ellipse cx="160" cy="348" rx="8" ry="6"/>', 'Dal testicolo all\'uretra, attorno alla vescica.', 'Dotto deferente, vescichette seminali, prostata (sotto la vescica, attorno all\'uretra), ghiandole bulbouretrali.', 'Lo sperma è circa 10% spermatozoi e liquido dei dotti, 30% liquido prostatico, 60% liquido delle vescichette seminali.', 'Ipertrofia prostatica benigna (difficoltà a urinare), tumore della prostata.', 'M']],
  isto: [
    'Ovaio: follicoli primordiali, primari, secondari e maturi; dopo l\'ovulazione il follicolo diventa corpo luteo.',
    'Endometrio: strato funzionale (si sfalda) e basale (lo rigenera).',
    'Testicolo: nei tubuli seminiferi la spermatogenesi va dalla periferia (spermatogoni) al lume (spermatozoi); le cellule del Sertoli nutrono e formano la barriera emato-testicolare.'],
  funz: [
    'Meiosi: da una cellula diploide nascono gameti aploidi; nell\'uomo quattro spermatozoi, nella donna un ovocita e corpi polari.',
    'Ciclo ovarico (follicolare, ovulazione, luteale) e ciclo uterino (mestruale, proliferativo, secretivo) regolati da FSH, LH, estrogeni e progesterone.',
    'Nell\'uomo FSH e LH sostengono spermatogenesi e testosterone.'],
  svil: [
    'Le gonadi sono all\'inizio indifferenti; il gene SRY sul cromosoma Y le fa diventare testicoli.',
    'I testicoli scendono nello scroto di solito prima della nascita.',
    'Pubertà: comparsa dei caratteri sessuali secondari; menopausa intorno ai 50 anni con calo degli estrogeni.'],
  clin: [
    'Ostetricia: assistenza a gravidanza, parto e puerperio; contrazione dell\'utero e perdite dopo il parto.',
    'Screening: Pap test o HPV test, mammografia, autopalpazione del testicolo.',
    'Infezioni sessualmente trasmesse e contraccezione.'],
  num: [['10 · 30 · 60%', 'sperma: spermatozoi e dotti · prostata · vescichette', 26]] };

/* sottosezioni dei sistemi ampi: [id, titolo, figure, capitolo, strutture [id, nome, inglese, dove, com'è, che cosa fa, clinica]] */
A.mus.sub = [
  ['tc', 'Testa e collo', ['mface', 'mneck'], 11, [
    ['m-front', 'Frontale', 'Frontal belly of occipitofrontalis', 'Fronte, sotto la cute.', 'Ventre muscolare sottile unito all\'occipitale dalla galea aponeurotica.', 'Solleva le sopracciglia e corruga la fronte.', 'È un muscolo mimico innervato dal nervo facciale (VII): nella paralisi di Bell la fronte non si corruga dal lato colpito.'],
    ['m-oocchio', 'Orbicolare dell\'occhio', 'Orbicularis oculi', 'Attorno all\'orbita e nelle palpebre.', 'Fibre ad anello.', 'Chiude le palpebre, nell\'ammiccamento e nella chiusura forzata.', 'Se il facciale è paralizzato l\'occhio non si chiude e la cornea rischia di seccarsi: va protetta.'],
    ['m-obocca', 'Orbicolare della bocca', 'Orbicularis oris', 'Attorno alle labbra.', 'Fibre ad anello nelle labbra.', 'Chiude e sporge le labbra: parola, suzione, fischio.', 'Nella paralisi facciale la bocca cade da un lato e i liquidi sfuggono.'],
    ['m-mass', 'Massetere', 'Masseter', 'Dall\'arcata zigomatica alla faccia esterna del ramo della mandibola.', 'Muscolo spesso e quadrangolare, si sente stringendo i denti.', 'Solleva la mandibola: chiude la bocca nella masticazione.', 'Innervato dal nervo trigemino (V3); si ingrossa nel bruxismo; il trisma è la sua contrattura.'],
    ['m-temp', 'Temporale', 'Temporalis', 'Dalla fossa temporale al processo coronoideo della mandibola.', 'Muscolo a ventaglio sulla tempia.', 'Solleva e porta indietro la mandibola.', 'Innervato dal trigemino; dolente nella cefalea di tipo tensivo e nei disturbi dell\'articolazione temporo-mandibolare.'],
    ['m-scm', 'Sternocleidomastoideo', 'Sternocleidomastoid', 'Lato del collo, dal processo mastoideo allo sterno e alla clavicola.', 'Muscolo a due capi, sternale e clavicolare.', 'Da un lato ruota la testa verso il lato opposto e la inclina; insieme flettono il collo; aiutano a inspirare.', 'Nervo accessorio (XI); il torcicollo congenito ne è l\'accorciamento; riferimento per la vena giugulare.'],
    ['m-ioidei', 'Sopraioidei e infraioidei', 'Suprahyoid and infrahyoid muscles', 'Sopra e sotto l\'osso ioide, nella parte anteriore del collo.', 'Gruppi di muscoli sottili (digastrico, miloioideo, sternoioideo, omoioideo…).', 'Sollevano e abbassano ioide e laringe nella deglutizione e nella parola.', 'Coinvolti nella disfagia; si allenano in logopedia.']]],
  ['tr', 'Tronco', ['mabd', 'mback'], 11, [
    ['m-diaf', 'Diaframma', 'Diaphragm', 'Tra torace e addome.', 'Cupola muscolare con un centro tendineo, attraversata da esofago, aorta e vena cava.', 'Principale muscolo dell\'inspirazione: contraendosi si abbassa e allarga il torace.', 'Innervato dal nervo frenico (C3–C5): le lesioni del midollo cervicale alto possono richiedere la ventilazione.'],
    ['m-interc', 'Intercostali esterni e interni', 'External and internal intercostals', 'Tra una costa e l\'altra.', 'Due strati con fibre incrociate.', 'Gli esterni sollevano le coste (inspirazione), gli interni le abbassano (espirazione forzata).', 'Il fascio vascolo-nervoso corre sotto ogni costa: per questo il drenaggio del torace si inserisce sopra il margine della costa inferiore.'],
    ['m-retto', 'Retto dell\'addome', 'Rectus abdominis', 'Parete anteriore dell\'addome, dallo sterno al pube.', 'Muscolo diviso da intersezioni tendinee, chiuso nella guaina del retto.', 'Flette il tronco e comprime l\'addome.', 'La diastasi dei retti (separazione sulla linea alba) è comune dopo la gravidanza.'],
    ['m-obliqui', 'Obliqui e trasverso dell\'addome', 'External and internal obliques, transversus abdominis', 'Parete laterale dell\'addome.', 'Tre strati con fibre in direzioni diverse, come un compensato.', 'Comprimono l\'addome (tosse, espirazione forzata, defecazione, parto) e ruotano o inclinano il tronco.', 'I punti deboli della parete, come il canale inguinale, sono sede di ernie.'],
    ['m-erett', 'Erettore della spina', 'Erector spinae', 'Ai lati della colonna, dal bacino al cranio.', 'Tre colonne di muscoli: ileocostale, lunghissimo e spinale.', 'Estende la colonna e mantiene la postura eretta.', 'Contratture e stiramenti sono tra le cause più comuni di mal di schiena.'],
    ['m-trap', 'Trapezio', 'Trapezius', 'Parte alta della schiena e del collo.', 'Grande muscolo a rombo, dall\'occipite e dalle vertebre a clavicola e scapola.', 'Solleva, avvicina e ruota la scapola; estende la testa.', 'Innervato dal nervo accessorio (XI): se è leso la spalla cade.'],
    ['m-pelv', 'Pavimento pelvico', 'Pelvic floor (levator ani)', 'Chiude in basso il bacino.', 'Soprattutto l\'elevatore dell\'ano, con il coccigeo e i muscoli del perineo.', 'Sostiene i visceri pelvici e aiuta la continenza di urina e feci.', 'Si indebolisce con parto ed età (incontinenza, prolasso); si rinforza con esercizi mirati.']]],
  ['as', 'Arto superiore', ['mpect', 'mhum', 'mfore'], 12, [
    ['m-delt', 'Deltoide', 'Deltoid', 'Spalla.', 'Muscolo triangolare con fibre anteriori, medie e posteriori.', 'Abduce il braccio; le fibre anteriori lo flettono, le posteriori lo estendono.', 'Sede di iniezioni intramuscolari di piccolo volume; il nervo ascellare passa sotto, vicino al collo dell\'omero.'],
    ['m-pett', 'Grande pettorale', 'Pectoralis major', 'Parete anteriore del torace.', 'Ventaglio dalla clavicola e dallo sterno all\'omero.', 'Flette, adduce e ruota all\'interno il braccio.', 'Forma la piega anteriore dell\'ascella; si usa per lembi ricostruttivi.'],
    ['m-dors', 'Gran dorsale', 'Latissimus dorsi', 'Parte bassa e laterale della schiena.', 'Ampio muscolo piatto dalle vertebre e dalla cresta iliaca all\'omero.', 'Estende, adduce e ruota all\'interno il braccio: tirare, arrampicarsi, nuotare.', 'Forma la piega posteriore dell\'ascella; usato in chirurgia ricostruttiva.'],
    ['m-cuffia', 'Cuffia dei rotatori', 'Rotator cuff', 'Attorno alla testa dell\'omero.', 'Quattro muscoli dalla scapola all\'omero: sovraspinato, sottospinato, piccolo rotondo, sottoscapolare.', 'Tengono la testa dell\'omero nella cavità glenoidea e ruotano il braccio.', 'Lesioni frequenti, soprattutto del sovraspinato, con dolore nell\'alzare il braccio.'],
    ['m-bic', 'Bicipite brachiale', 'Biceps brachii', 'Parte anteriore del braccio.', 'Due capi, lungo e corto, con il tendine sul radio.', 'Flette il gomito e supina l\'avambraccio.', 'La rottura del capo lungo fa comparire una «palla» sul braccio.'],
    ['m-tric', 'Tricipite brachiale', 'Triceps brachii', 'Parte posteriore del braccio.', 'Tre capi che si uniscono sull\'olecrano dell\'ulna.', 'Estende il gomito.', 'Innervato dal nervo radiale; il riflesso tricipitale esplora C7.'],
    ['m-flex', 'Flessori dell\'avambraccio', 'Forearm flexors', 'Loggia anteriore dell\'avambraccio, dall\'epicondilo mediale.', 'Strati superficiale, intermedio e profondo, con lunghi tendini verso polso e dita.', 'Flettono polso e dita.', 'I loro tendini passano nel tunnel carpale con il nervo mediano (sindrome del tunnel carpale); epicondilite mediale.'],
    ['m-ext', 'Estensori dell\'avambraccio', 'Forearm extensors', 'Loggia posteriore dell\'avambraccio, dall\'epicondilo laterale.', 'Gruppo di muscoli con tendini verso il dorso della mano.', 'Estendono polso e dita.', 'Innervati dal nervo radiale (lesione: mano cadente); infiammazione all\'origine nel gomito del tennista.']]],
  ['ai', 'Arto inferiore', ['mglut', 'mleg'], 12, [
    ['m-ileo', 'Ileopsoas', 'Iliopsoas', 'Dalle vertebre lombari e dalla fossa iliaca al piccolo trocantere del femore.', 'Unione di psoas e iliaco.', 'Principale flessore dell\'anca.', 'Il dolore alzando la coscia contro resistenza (segno dello psoas) può indicare un\'appendicite retrocecale.'],
    ['m-ggl', 'Grande gluteo', 'Gluteus maximus', 'Natica.', 'Il muscolo più voluminoso del corpo.', 'Estende l\'anca con forza: salire le scale, alzarsi, correre.', 'Il nervo sciatico passa sotto: le iniezioni si fanno lontano da qui.'],
    ['m-mgl', 'Medio gluteo', 'Gluteus medius', 'Parte laterale dell\'anca.', 'Muscolo a ventaglio dall\'ileo al grande trocantere.', 'Abduce la coscia e tiene il bacino orizzontale quando si sta su una gamba.', 'Se è debole il bacino cade dal lato opposto (segno di Trendelenburg); la sede ventroglutea delle iniezioni lo sfrutta.'],
    ['m-quad', 'Quadricipite femorale', 'Quadriceps femoris', 'Coscia anteriore.', 'Quattro capi (retto femorale e tre vasti) con un tendine che contiene la rotula.', 'Estende il ginocchio; il retto femorale flette anche l\'anca.', 'Nervo femorale; il riflesso rotuleo esplora L2–L4; il vasto laterale è sede di iniezioni nei lattanti.'],
    ['m-ischio', 'Ischiocrurali', 'Hamstrings', 'Coscia posteriore.', 'Bicipite femorale, semitendinoso e semimembranoso, dalla tuberosità ischiatica a tibia e fibula.', 'Flettono il ginocchio ed estendono l\'anca.', 'Stiramenti frequenti negli sport con scatti; innervati dal nervo sciatico.'],
    ['m-addut', 'Adduttori', 'Adductors', 'Coscia mediale.', 'Adduttore lungo, breve e grande, gracile, pettineo.', 'Avvicinano la coscia alla linea mediana.', 'Nervo otturatorio; stiramento all\'inguine.'],
    ['m-tibant', 'Tibiale anteriore', 'Tibialis anterior', 'Davanti alla gamba, lungo la tibia.', 'Muscolo della loggia anteriore con il tendine verso il piede.', 'Flette dorsalmente il piede e lo ruota in dentro.', 'Nervo peroneo profondo: se è leso il piede cade e si cammina sollevando molto il ginocchio.'],
    ['m-sura', 'Tricipite della sura', 'Triceps surae', 'Polpaccio.', 'Gastrocnemio e soleo, uniti nel tendine di Achille.', 'Flette il piede verso la pianta: spinta nel cammino e nel salto.', 'Riflesso achilleo (S1); rottura del tendine di Achille; la pompa del polpaccio aiuta il ritorno venoso (rischio di trombosi nell\'immobilità).']]]
];
A.sch.sub = [
  ['cr', 'Cranio', ['skull', 'sut'], 7, [
    ['o-neuro', 'Neurocranio', 'Cranial bones', 'Volta e base del cranio.', 'Otto ossa: frontale, due parietali, due temporali, occipitale, sfenoide, etmoide.', 'Racchiude e protegge l\'encefalo; dà passaggio a nervi e vasi attraverso i fori della base.', 'Le fratture della base possono far uscire liquor da naso o orecchio.'],
    ['o-splanc', 'Splancnocranio', 'Facial bones', 'Volto.', 'Quattordici ossa: mascellari, zigomatiche, nasali, lacrimali, palatine, cornetti inferiori (tutte in coppia), vomere e mandibola.', 'Forma orbite, cavità nasale e bocca; sostiene denti e muscoli della faccia.', 'Le fratture del volto possono coinvolgere orbita e vie aeree.'],
    ['o-mand', 'Mandibola', 'Mandible', 'Mascella inferiore.', 'Corpo a ferro di cavallo con due rami; condili nell\'articolazione temporo-mandibolare.', 'Unico osso mobile del cranio: masticazione e parola.', 'Lussazione e disturbi dell\'articolazione temporo-mandibolare; fratture spesso doppie.'],
    ['o-sut', 'Suture e fontanelle', 'Sutures and fontanelles', 'Tra le ossa della volta.', 'Articolazioni fibrose: coronale, sagittale, lambdoidea, squamosa; nel neonato spazi membranosi (fontanelle).', 'Permettono al cranio di modellarsi nel parto e di crescere con l\'encefalo.', 'Fontanella tesa: pressione intracranica alta; infossata: disidratazione. La chiusura precoce delle suture (craniosinostosi) deforma il cranio.']]],
  ['ct', 'Colonna e torace', ['sch', 'disk'], 7, [
    ['o-col', 'Colonna vertebrale', 'Vertebral column', 'Asse del tronco, dal cranio al bacino.', '7 vertebre cervicali, 12 toraciche, 5 lombari, osso sacro e coccige; curve cervicale e lombare (lordosi), toracica e sacrale (cifosi).', 'Sostiene il peso, protegge il midollo spinale, permette i movimenti del tronco.', 'Scoliosi, cifosi accentuata, osteoporosi con fratture da schiacciamento.'],
    ['o-vert', 'Vertebra tipica e disco', 'Typical vertebra and intervertebral disc', 'Lungo tutta la colonna.', 'Corpo, arco con peduncoli e lamine, processi spinoso, trasversi e articolari; tra i corpi il disco (nucleo polposo dentro l\'anello fibroso).', 'Il canale formato dagli archi contiene il midollo; i dischi ammortizzano.', 'Ernia del disco, che può comprimere una radice nervosa (sciatica).'],
    ['o-c12', 'Atlante ed epistrofeo', 'Atlas (C1) and axis (C2)', 'Prime due vertebre cervicali.', 'L\'atlante è un anello senza corpo; l\'epistrofeo ha il dente, su cui ruota l\'atlante.', 'Sì con la testa tra cranio e atlante, no tra atlante ed epistrofeo.', 'Le fratture del dente nei traumi possono ledere il midollo alto.'],
    ['o-sterno', 'Sterno', 'Sternum', 'Davanti al torace, sulla linea mediana.', 'Manubrio, corpo e processo xifoideo; l\'angolo sternale indica la seconda costa.', 'Chiude davanti la gabbia toracica e dà attacco a coste e muscoli.', 'Le compressioni toraciche della rianimazione si fanno sulla metà inferiore dello sterno, evitando lo xifoide.'],
    ['o-coste', 'Coste', 'Ribs', 'Gabbia toracica.', '12 paia: vere (1–7) unite allo sterno, false (8–12), fluttuanti (11–12); cartilagini costali.', 'Proteggono cuore e polmoni e si muovono nella respirazione.', 'Fratture costali dolorose che riducono il respiro; più coste rotte in due punti fanno muovere una parte del torace al contrario.']]],
  ['as', 'Arto superiore', ['pect', 'app'], 8, [
    ['o-cing', 'Clavicola e scapola', 'Clavicle and scapula', 'Cingolo scapolare.', 'La clavicola a S collega lo sterno alla scapola, osso piatto triangolare sul dorso del torace.', 'Collegano l\'arto al tronco e danno alla spalla grande mobilità.', 'La clavicola è tra le ossa che si rompono più spesso nelle cadute.'],
    ['o-omero', 'Omero', 'Humerus', 'Braccio.', 'Testa, collo anatomico e chirurgico, diafisi con il solco del nervo radiale, epicondili.', 'Fa da leva per i muscoli di spalla e gomito.', 'Fratture del collo chirurgico negli anziani; quelle della diafisi possono ledere il nervo radiale.'],
    ['o-avamb', 'Radio e ulna', 'Radius and ulna', 'Avambraccio.', 'Il radio è dal lato del pollice, l\'ulna dal lato del mignolo con l\'olecrano.', 'Il radio ruota sull\'ulna nella prono-supinazione.', 'Frattura del radio distale cadendo sulla mano tesa.'],
    ['o-mano', 'Ossa della mano', 'Bones of the hand', 'Polso e mano.', '8 ossa carpali, 5 metacarpali, 14 falangi.', 'Presa di forza e di precisione.', 'Frattura dello scafoide (dolore nella tabacchiera anatomica), a rischio di necrosi.']]],
  ['ai', 'Arto inferiore', ['app'], 8, [
    ['o-coxale', 'Osso dell\'anca e bacino', 'Hip bone and pelvis', 'Cingolo pelvico.', 'Ileo, ischio e pube fusi nell\'acetabolo; con il sacro formano il bacino, più largo nella donna.', 'Porta il peso del tronco sugli arti e protegge i visceri pelvici.', 'Cresta iliaca e spina iliaca anteriore superiore sono riferimenti per la puntura lombare e l\'iniezione ventroglutea.'],
    ['o-femore', 'Femore', 'Femur', 'Coscia.', 'L\'osso più lungo e robusto: testa, collo, grande e piccolo trocantere, condili.', 'Porta il peso del corpo dall\'anca al ginocchio.', 'Frattura del collo del femore nell\'anziano con osteoporosi: arto accorciato e ruotato in fuori.'],
    ['o-rotula', 'Rotula', 'Patella', 'Davanti al ginocchio.', 'Osso sesamoide dentro il tendine del quadricipite.', 'Aumenta la leva del quadricipite e protegge il ginocchio.', 'Lussazione e fratture nei traumi diretti.'],
    ['o-gamba', 'Tibia e fibula', 'Tibia and fibula', 'Gamba.', 'La tibia, mediale, porta il peso; la fibula, laterale, è sottile; in basso formano i malleoli.', 'Trasmettono il peso alla caviglia e danno attacco ai muscoli.', 'La tibia è sotto la cute: fratture spesso esposte; distorsioni e fratture della caviglia.'],
    ['o-piede', 'Ossa del piede', 'Bones of the foot', 'Piede.', '7 ossa tarsali (tra cui talo e calcagno), 5 metatarsali, 14 falangi, organizzate in archi.', 'Sostengono il peso e fanno da leva nel cammino.', 'Piede piatto, fratture da stress dei metatarsali.']]]
];
A.cv.sub = [
  ['cuore', 'Cuore', ['heart'], 20, [
    ['c-cav', 'Atri e ventricoli', 'Atria and ventricles', 'Nel mediastino, dietro lo sterno, con la punta a sinistra.', 'Quattro cavità: l\'atrio destro riceve dalle vene cave, il ventricolo destro spinge nell\'arteria polmonare; l\'atrio sinistro riceve dalle vene polmonari, il ventricolo sinistro, con la parete più spessa, spinge nell\'aorta.', 'Due pompe in serie: circolazione polmonare e sistemica.', 'Lo scompenso del ventricolo sinistro dà congestione dei polmoni, quello del destro gonfiore alle gambe.'],
    ['c-valv', 'Valvole', 'Heart valves', 'Tra atri e ventricoli e all\'uscita dei ventricoli.', 'Tricuspide e mitrale (atrioventricolari), polmonare e aortica (semilunari).', 'Fanno scorrere il sangue in un solo verso; la loro chiusura dà i toni cardiaci.', 'Stenosi e insufficienze valvolari producono soffi.'],
    ['c-coron', 'Arterie coronarie', 'Coronary arteries', 'Sulla superficie del cuore.', 'Coronaria destra e sinistra, che si divide in discendente anteriore e circonflessa; nascono alla base dell\'aorta.', 'Portano sangue al muscolo cardiaco.', 'L\'occlusione di una coronaria causa l\'infarto del miocardio.'],
    ['c-cond', 'Sistema di conduzione', 'Cardiac conduction system', 'Nella parete del cuore.', 'Nodo senoatriale, nodo atrioventricolare, fascio di His, branche e fibre di Purkinje.', 'Genera e diffonde l\'impulso che fa contrarre prima gli atri e poi i ventricoli; si registra con l\'ECG.', 'Aritmie e blocchi; il pacemaker artificiale sostituisce un nodo che non funziona.'],
    ['c-peric', 'Pericardio', 'Pericardium', 'Attorno al cuore.', 'Sacco fibroso esterno e doppio foglietto sieroso con un velo di liquido.', 'Protegge il cuore e ne riduce l\'attrito.', 'Pericardite; il tamponamento cardiaco (liquido che comprime il cuore) è un\'urgenza.']]],
  ['vasi', 'Vasi sanguigni', ['arts', 'vens', 'artv'], 21, [
    ['v-art', 'Arterie', 'Arteries', 'Dal cuore verso gli organi.', 'Tre tonache: intima, media muscolare ed elastica, avventizia; arterie elastiche (aorta), muscolari, arteriole.', 'Portano il sangue sotto pressione; le arteriole regolano le resistenze e la distribuzione del flusso.', 'Aterosclerosi, ipertensione, aneurismi; i polsi radiale, carotideo e femorale si palpano dove l\'arteria passa su un piano rigido.'],
    ['v-cap', 'Capillari', 'Capillaries', 'In tutti i tessuti.', 'Un solo strato di endotelio: continui, fenestrati o sinusoidi.', 'Scambi di gas, nutrienti e scorie tra sangue e tessuti.', 'Se la pressione nei capillari sale o le proteine del plasma calano si forma edema.'],
    ['v-vene', 'Vene', 'Veins', 'Dagli organi al cuore.', 'Parete più sottile, lume ampio, valvole negli arti.', 'Riportano il sangue al cuore e ne contengono la maggior parte; la pompa muscolare del polpaccio aiuta il ritorno.', 'Vene varicose, trombosi venosa profonda; le vene del gomito e dell\'avambraccio si usano per prelievi e accessi venosi.'],
    ['v-grandi', 'Grandi vasi', 'Great vessels', 'Torace, addome e collo.', 'Aorta (ascendente, arco, toracica e addominale), vene cave superiore e inferiore, carotidi, giugulari, succlavie.', 'Distribuiscono il sangue a tutto il corpo e lo riportano al cuore.', 'La dissezione aortica è un\'urgenza; i cateteri venosi centrali si mettono nelle vene giugulare o succlavia.'],
    ['v-circ', 'Circolazioni', 'Circulatory routes', 'Tutto il corpo.', 'Sistemica (dal ventricolo sinistro ai tessuti), polmonare (dal ventricolo destro ai polmoni), sistema portale epatico (dall\'intestino al fegato).', 'Ossigenano il sangue e lo distribuiscono; il sistema portale porta i nutrienti al fegato.', 'L\'ipertensione portale nella cirrosi dilata le vene dell\'esofago.']]],
  ['sangue', 'Sangue', ['blood'], 19, [
    ['b-plasma', 'Plasma', 'Plasma', 'Circa il 55% del sangue.', 'Acqua con proteine (albumina, globuline, fibrinogeno), sali, nutrienti, ormoni e scorie.', 'Trasporto, pressione oncotica (albumina), difese (anticorpi), coagulazione.', 'Se l\'albumina cala i liquidi escono dai vasi (edemi).'],
    ['b-rbc', 'Eritrociti', 'Erythrocytes', 'Circa il 45% del sangue (ematocrito).', 'Dischi biconcavi senza nucleo pieni di emoglobina; vivono circa 120 giorni.', 'Trasportano ossigeno e parte dell\'anidride carbonica.', 'Anemia: poca emoglobina, stanchezza e pallore.'],
    ['b-wbc', 'Leucociti', 'Leukocytes', 'Nel sangue e nei tessuti.', 'Neutrofili, linfociti, monociti, eosinofili, basofili.', 'Difese contro infezioni e corpi estranei.', 'Aumentano nelle infezioni (leucocitosi); leucemie.'],
    ['b-plt', 'Piastrine', 'Platelets', 'Nel sangue.', 'Frammenti dei megacariociti del midollo osseo.', 'Formano il tappo piastrinico e avviano la coagulazione.', 'Poche piastrine: sanguinamenti; i farmaci antiaggreganti agiscono qui.'],
    ['b-grp', 'Gruppi sanguigni', 'Blood groups', 'Sulla superficie dei globuli rossi.', 'Antigeni dei sistemi AB0 e Rh.', 'Decidono quali trasfusioni sono compatibili.', 'Una trasfusione incompatibile causa una reazione emolitica; madre Rh negativa con feto Rh positivo: malattia emolitica del neonato.']]]
];

/* stesso formato delle strutture degli apparati (il quarto campo era il disegno sulla sagoma) */
for (const k of ['mus', 'sch', 'cv']) for (const x of A[k].sub) x[4] = x[4].map(o => o.slice(0, 3).concat([''], o.slice(3)));
const KEYS = ['org', 'teg', 'sch', 'mus', 'ner', 'end', 'cv', 'lin', 'resp', 'dig', 'uri', 'rip'];

/* ---------- quiz e flashcard ---------- */
const Q = [
  ['Quanti lobi ha il polmone destro?', ['Due', 'Tre', 'Quattro'], 1, 'Tre: superiore, medio e inferiore. Il sinistro ne ha due, per fare posto al cuore.', 'resp'],
  ['Dove finiscono più spesso i corpi estranei inalati?', ['Nel bronco destro', 'Nel bronco sinistro', 'Nell\'esofago'], 0, 'Il bronco principale destro è più largo, più corto e più verticale.', 'resp'],
  ['Quale strato dell\'epidermide c\'è solo nella cute spessa?', ['Basale', 'Lucido', 'Spinoso'], 1, 'Lo strato lucido si vede solo in palmi e piante.', 'teg'],
  ['Quale vena si usa più spesso per il prelievo al gomito?', ['Mediana cubitale', 'Grande safena', 'Giugulare interna'], 0, 'La mediana cubitale collega cefalica e basilica davanti al gomito.', 'cv'],
  ['Che cosa producono le grandi cellule alveolari (tipo II)?', ['Muco', 'Surfattante', 'Anticorpi'], 1, 'Il surfattante impedisce agli alveoli di collassare; riparano anche l\'epitelio.', 'resp'],
  ['Qual è il pacemaker normale del cuore?', ['Nodo atrioventricolare', 'Fibre di Purkinje', 'Nodo senoatriale'], 2, 'Il nodo senoatriale, nell\'atrio destro, dà il ritmo; il segnale poi passa al nodo atrioventricolare.', 'cv'],
  ['Quale sede intramuscolare è preferita negli adulti per stare lontani dal nervo sciatico?', ['Dorsoglutea', 'Ventroglutea', 'Tricipite'], 1, 'La ventroglutea (medio gluteo) è lontana da sciatico e grossi vasi.', 'mus'],
  ['Il dotto linfatico destro drena…', ['Tutto il lato destro del corpo', 'Arto superiore destro e lato destro di torace e testa', 'Gli arti inferiori'], 1, 'Il resto del corpo drena nel dotto toracico.', 'lin'],
  ['Quante vertebre cervicali ci sono?', ['5', '7', '12'], 1, '7 cervicali, 12 toraciche, 5 lombari.', 'sch'],
  ['Quale ormone produce la neuroipofisi senza sintetizzarlo?', ['ACTH', 'ADH', 'TSH'], 1, 'ADH e ossitocina sono prodotti nell\'ipotalamo e liberati dalla neuroipofisi.', 'end'],
  ['Perché le infezioni urinarie sono più frequenti nella donna?', ['Uretra più corta', 'Vescica più piccola', 'Reni più bassi'], 0, 'L\'uretra femminile è lunga 3–4 cm, quella maschile circa 18.', 'uri'],
  ['Quale tonaca contiene il plesso mienterico?', ['Mucosa', 'Muscolare esterna', 'Sierosa'], 1, 'Il plesso mienterico sta tra lo strato circolare e quello longitudinale della muscolare esterna.', 'dig'],
  ['Quale piano divide il corpo in una parte destra e una sinistra?', ['Frontale', 'Sagittale', 'Trasverso'], 1, 'Il piano sagittale; il frontale separa davanti e dietro, il trasverso sopra e sotto.', 'org'],
  ['Fino a che livello arriva il midollo spinale nell\'adulto?', ['C7', 'L1–L2', 'S5'], 1, 'Circa L1–L2: sotto ci sono solo le radici (cauda equina), per questo la puntura lombare si fa più in basso.', 'ner'],
  ['Quale ghiandola dà la quota maggiore del liquido seminale?', ['Prostata', 'Vescichette seminali', 'Bulbouretrali'], 1, 'Circa il 60% viene dalle vescichette seminali, il 30% dalla prostata.', 'rip']
];
const C = [
  ['How many bones are in the typical adult skeleton?', '206 (the number varies between people and with age).', 'sch'],
  ['List the five strata of thick skin from deep to superficial.', 'Stratum basale, spinosum, granulosum, lucidum, corneum.', 'teg'],
  ['Name the five cell types of the epidermis.', 'Stem cells, keratinocytes, melanocytes, tactile (Merkel) cells, dendritic (Langerhans) cells.', 'teg'],
  ['What is an osteon?', 'The structural unit of compact bone: concentric lamellae around a central (Haversian) canal with vessels and nerves.', 'sch'],
  ['Name the six types of synovial joints with an example each.', 'Ball-and-socket (hip), condylar (metacarpophalangeal), saddle (trapeziometacarpal), hinge (elbow), pivot (atlantoaxial), plane (intercarpal).', 'sch'],
  ['How many vertebrae are in each region of the spine?', '7 cervical, 12 thoracic, 5 lumbar, 5 fused sacral, about 4 coccygeal.', 'sch'],
  ['Which ribs are true, false and floating?', 'True 1–7, false 8–12, floating 11–12.', 'sch'],
  ['What joins cardiac muscle cells end to end?', 'Intercalated discs, with gap junctions (electrical coupling) and desmosomes (mechanical).', 'cv'],
  ['Trace the cardiac conduction system.', 'SA node → AV node → AV bundle → bundle branches → Purkinje fibers.', 'cv'],
  ['Name the three tunics of a blood vessel.', 'Tunica interna (intima), tunica media, tunica externa (adventitia).', 'cv'],
  ['What fraction of whole blood is plasma and what fraction erythrocytes?', 'About 55% plasma, 45% erythrocytes, under 1% buffy coat (leukocytes and platelets).', 'cv'],
  ['How long does an erythrocyte live?', 'About 120 days.', 'cv'],
  ['Which regions drain into the right lymphatic duct?', 'Right upper limb and right side of the thorax and head; everything else drains to the thoracic duct.', 'lin'],
  ['How many lobes does each lung have?', 'Right lung three (superior, middle, inferior); left lung two.', 'resp'],
  ['What do great (type II) alveolar cells do?', 'Secrete pulmonary surfactant and repair the alveolar epithelium.', 'resp'],
  ['How many alveoli does each lung have and what surface do they provide?', 'About 150 million alveoli, about 70 m² per lung.', 'resp'],
  ['Name the four tunics of the digestive tract wall.', 'Mucosa, submucosa, muscularis externa, serosa (or adventitia).', 'dig'],
  ['What is the largest gland of the body?', 'The liver, about 1.4 kg.', 'dig'],
  ['How many nephrons does a kidney contain?', 'About 1.2 million.', 'uri'],
  ['How long are the female and male urethras?', 'Female 3–4 cm; male about 18 cm.', 'uri'],
  ['What fractions of semen come from the seminal vesicles and the prostate?', 'About 60% seminal vesicles, 30% prostate, 10% sperm and duct fluid.', 'rip'],
  ['How many skeletal muscles are there in the body?', 'About 600.', 'mus'],
  ['Name the four primary tissue types.', 'Epithelial, connective, muscular and nervous tissue.', 'org'],
  ['How many pairs of spinal nerves are there?', '31 pairs.', 'ner'],
  ['How many parathyroid glands are usually present, and where?', 'Usually four, on the posterior surface of the thyroid gland.', 'end']
];

/* ---------- figura ---------- */
function figura(k, sid) {
  const a = A[k], sb = sid ? (a.sub || []).find(x => x[0] === sid) : null, sx = a.sesso ? (ST.sesso || 'F') : '';
  const all = sb ? sb[4] : a.org, org = all.filter(o => !sx || !o[8] || o[8] === sx);
  const sel = ST.o && org.some(o => o[0] === ST.o) ? ST.o : (org[0] && org[0][0]);
  const fs = sb ? pers(k + '/' + sid).concat(sb[2].map(x => FIG[x]).filter(Boolean)) : figsOf(k, sx);
  return `<div class="cp-fig cp-fig-r">${figReale(fs, sid ? k + '/' + sid : k + (sx || ''))}
    <div><div class="pills cp-ol" id="cpOl">${org.map(o => `<button type="button" class="pill" data-o="${o[0]}" aria-pressed="${o[0] === sel}">${H(o[1])}</button>`).join('')}</div>
    <div class="cp-card" id="cpCard" aria-live="polite">${sel ? scheda(k, sel, sid) : ''}</div></div></div>
    ${a.sesso && !sid ? `<div class="pills" id="cpSx"><button type="button" class="pill" data-sx="F" aria-pressed="${sx === 'F'}">Femminile</button><button type="button" class="pill" data-sx="M" aria-pressed="${sx === 'M'}">Maschile</button></div>` : ''}`;
}
function scheda(k, id, sid) {
  const sb = sid ? (A[k].sub || []).find(x => x[0] === sid) : null;
  const o = (sb ? sb[4] : A[k].org).find(x => x[0] === id); if (!o) return '';
  return `<h3>${H(o[1])} <small class="mut">${H(o[2])}</small></h3>
    <dl class="cp-dl"><dt>Dove si trova</dt><dd>${H(o[4])}</dd><dt>Com'è fatto</dt><dd>${H(o[5])}</dd><dt>Che cosa fa</dt><dd>${H(o[6])}</dd><dt>In clinica</dt><dd>${H(o[7])}</dd></dl>`;
}
function livello(k, l) {
  const a = A[k];
  if (l === 'macro') {
    const lst = a.macro ? `<ul class="cp-ul">${a.macro.map(x => `<li>${H(x)}</li>`).join('')}</ul>` : '';
    const lk = (a.link || []).filter(([p]) => !window.ATLAS || window.ATLAS.PL.some(x => x.id === p));
    const links = lk.length ? `<p>Tavole dell'atlante per questo apparato:</p><div class="pills">${lk.map(([p, t]) => `<button type="button" class="pill" data-plate="${p}">${H(t)}</button>`).join('')}</div>` : '';
    const subs = a.sub && a.sub.length ? `<h3>Le parti, una per una</h3><div class="pills">${a.sub.map(x => `<button type="button" class="pill" data-plate="sis-${k}-${x[0]}">${H(x[1])}</button>`).join('')}</div>` : '';
    return (a.org.length ? figura(k) : figReale(figsOf(k), k)) + subs + lst + links;
  }
  if (l === 'prof') return profHtml(k);
  /* istologia e gli altri livelli: le figure personali per quel livello (per esempio «cv/isto»), se ci sono */
  return figReale(pers(k + '/' + l), k + '/' + l) + `<ul class="cp-ul">${(a[l] || []).map(x => `<li>${H(x)}</li>`).join('')}</ul>`;
}
function numeri(k) {
  const n = A[k].num || []; if (!n.length) return '';
  return `<section class="card sg-box"><h3>Numeri da ricordare</h3><table class="im-tab"><tbody>${n.map(r => `<tr><th>${H(r[0])}</th><td>${H(r[1])}</td><td>${cap(r[2])}</td></tr>`).join('')}</tbody></table></section>`;
}

/* ---------- esercizi ---------- */
const qOf = f => Q.map((q, i) => [q, i]).filter(([q]) => !f || q[4] === f);
const cOf = f => C.filter(c => !f || c[2] === f);
function quizHtml(f) {
  const qs = qOf(f); if (!qs.length) return '';
  return `<section class="card sg-box"><h2>Mettiti alla prova</h2><ol class="im-quiz" id="cpQuiz">${qs.map(([q, i]) => `<li><p>${H(q[0])}</p><div class="pills">${q[1].map((o, j) => `<button type="button" class="pill" data-q="${i}" data-a="${j}">${H(o)}</button>`).join('')}</div><p class="small" data-r="${i}" aria-live="polite"></p></li>`).join('')}</ol></section>`;
}
const exams = () => { const P = window.PIANO; if (!P || !P.E) return []; return (P.ORDER || Object.keys(P.E)).filter(k => P.E[k]).map(k => [k, P.E[k].n || k]); };
function cardsHtml(f) {
  const ex = exams(), C = cOf(f); if (!C.length) return '';
  return `<section class="card sg-box"><h2>Flashcard</h2><p>${C.length} domande in inglese da ripassare nel planner (ripetizione spaziata).</p>
    ${ex.length ? `<label for="cpEx">Esame</label> <select id="cpEx">${ex.map(([k, n]) => `<option value="${H(k)}" ${ST.ex === k ? 'selected' : ''}>${H(n)}</option>`).join('')}</select> ` : ''}
    <button class="btn" type="button" id="cpFc">Aggiungi le ${C.length} flashcard</button> <span class="small" id="cpFcM" aria-live="polite"></span></section>`;
}
function fontiHtml() {
  return `<details class="sv-prove"><summary>Da dove vengono questi contenuti</summary><ul>
    <li>${H(BOOK)}: cap. 1–4 (organizzazione, cellule, tessuti, sviluppo), 5 (tegumentario), 6–9 (ossa e articolazioni), 10–12 (muscoli), 13–17 (sistema nervoso e sensi), 18 (endocrino), 19–21 (sangue, cuore, vasi), 22 (linfatico), 23 (respiratorio), 24 (digerente), 25 (urinario), 26 (riproduttivo).</li>
    <li>Figure realistiche: OpenStax, «Anatomy &amp; Physiology» (Rice University), licenze CC BY 3.0 e 4.0, copiate da Wikimedia Commons; ogni figura porta il suo link.</li>
    <li>I testi sono scritti da noi; i numeri sono controllati sul libro (capitolo accanto a ogni numero). Le note cliniche sono conoscenze di base: per le procedure seguire sempre i protocolli della propria struttura.</li></ul></details>`;
}

/* ---------- livello «Per la tua professione»: approfondimento preparato dall'IA ---------- */
let PS = null;
const pst = () => { if (!PS && window.LAB && window.LAB.store) PS = window.LAB.store('lab/corpo', () => ({ campo: '', ap: {} })); return PS; };
const NSP = () => window.NS_PROFILE || {};
const campo = () => { const s = pst(); return (s && s.data.campo) || NSP().ambito || NSP().corsoDiLaurea || CFG().campo || ''; };
const pui = { busy: '', err: '', tema: 0, edit: false };
const str = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
const arr = (v, n) => (Array.isArray(v) ? v : []).slice(0, n);
async function profGen(k, re) {
  const s = pst(), c = campo(), a = A[k];
  if (!s || !window.LAB.askJson) { pui.err = 'L\'approfondimento è disponibile nell\'app, con l\'IA collegata.'; re(); return; }
  if (!c) { pui.edit = true; re(); return; }
  pui.busy = k; pui.err = ''; re();
  try {
    /* il materiale del corso di chi usa l'app, se l'ha importato: passaggi su questo apparato */
    const L = window.LAB, ctx = L.corsoCtx ? await L.corsoCtx(`${a.t} ${a.org.map(o => o[1] + ' ' + o[2]).join(' ')}`, 6).catch(() => null) : null;
    const r = await window.LAB.askJson(`Prepara un approfondimento su «${a.t}» per chi studia o lavora in «${c}».
Livello: quello di un manuale universitario della professione. L'anatomia di base è già nota (organi: ${a.org.map(o => o[1]).join(', ') || 'organizzazione generale del corpo'}): non ripeterla, concentrati su ciò che serve davvero in questo campo (a seconda della professione: valutazione e osservazione, procedure e tecniche, segni e sintomi da riconoscere, farmaci o trattamenti, esercizi o interventi, prevenzione, educazione della persona, lavoro in équipe).
Italiano chiaro. Contenuti corretti e prudenti: niente dosaggi di farmaci, per le procedure rimanda ai protocolli locali e alle linee guida; se un punto è incerto dillo.
Rispondi solo con JSON: {"sintesi":"2-3 frasi","temi":[{"titolo":"…","testo":"5-8 frasi","punti":["…"]}],"valutazione":[{"passo":"…","perche":"…"}],"caso":{"situazione":"4-6 frasi","domande":["…"],"discussione":"5-8 frasi"},"errori":["…"],"quiz":[{"domanda":"…","opzioni":["…","…","…","…"],"giusta":0,"spiega":"1-2 frasi"}],"flashcard":[{"q":"in English","a":"in English"}],"fonti":["linee guida, manuali o società scientifiche dove verificare"]}
temi: 5-7, dal generale allo specialistico. valutazione: 4-8 passi in ordine. errori: 3-4. quiz: 4. flashcard: 6. fonti: 2-4.${L.corsoPrompt ? L.corsoPrompt(ctx) : ''}`);
    if (!r || !Array.isArray(r.temi) || !r.temi.length) throw { code: 'invalid_json' };
    s.data.ap[k] = {
      campo: c, sintesi: str(r.sintesi, 800),
      temi: arr(r.temi, 8).map(t => ({ titolo: str(t && t.titolo, 120), testo: str(t && t.testo, 2500), punti: arr(t && t.punti, 8).map(x => str(x, 300)).filter(Boolean) })).filter(t => t.titolo && t.testo),
      valutazione: arr(r.valutazione, 10).map(v => ({ passo: str(v && v.passo, 300), perche: str(v && v.perche, 500) })).filter(v => v.passo),
      caso: r.caso && typeof r.caso === 'object' ? { situazione: str(r.caso.situazione, 1500), domande: arr(r.caso.domande, 5).map(x => str(x, 300)).filter(Boolean), discussione: str(r.caso.discussione, 2500) } : null,
      errori: arr(r.errori, 5).map(x => str(x, 400)).filter(Boolean),
      quiz: arr(r.quiz, 6).filter(q => q && Array.isArray(q.opzioni) && q.opzioni.length >= 2).map(q => ({ d: str(q.domanda, 400), o: q.opzioni.slice(0, 5).map(o => str(o, 300)), g: Math.max(0, Math.min(q.opzioni.length - 1, +q.giusta || 0)), sp: str(q.spiega, 500), r: null })),
      fc: arr(r.flashcard, 10).map(f => ({ q: str(f && f.q, 300), a: str(f && f.a, 600) })).filter(f => f.q && f.a),
      fonti: arr(r.fonti, 5).map(x => str(x, 200)).filter(Boolean),
      corso: ctx && ctx.fonti ? ctx.fonti : [],
      at: new Date().toISOString()
    };
    pui.tema = 0; s.save();
  } catch (e) {
    console.warn(e);
    pui.err = e && e.code === 'no_sample' ? 'Per l\'approfondimento serve l\'IA: collegala dalle Impostazioni.' : 'Non sono riuscito a preparare l\'approfondimento. Riprova tra poco.';
  }
  pui.busy = ''; re();
}
function profHtml(k) {
  const s = pst(), c = campo(), D = s && s.data.ap[k];
  const form = `<form class="cp-campo" data-campo><label for="cpCampo">La tua professione o il tuo corso</label> <input id="cpCampo" value="${H(c)}" placeholder="Es. Infermieristica, Fisioterapia, Ostetricia, Tecniche di radiologia"> <button class="btn" type="submit">Usa questo campo</button></form>`;
  const err = pui.err ? `<p class="msg">${H(pui.err)}</p>` : ''; pui.err = '';
  if (pui.busy === k) return `<p class="mut">Preparo l'approfondimento su ${H(A[k].t.toLowerCase())} per ${H(c)}…</p>`;
  if (!c || pui.edit) return `<p>Scrivi il tuo campo: l'approfondimento di ogni apparato sarà preparato per quello.</p>${form}${err}`;
  if (!D) return `<p>Qui l'IA prepara, per <b>${H(c)}</b>, i temi su ${H(A[k].t.toLowerCase())} che contano nella tua professione: valutazione, procedure, casi, errori da evitare, quiz e flashcard. Se hai importato il materiale del tuo corso, lo usa per seguire il tuo programma. Lo prepara una volta e lo salva.</p>
    <div class="row"><button class="btn pri" type="button" data-pgen>Prepara l'approfondimento</button> <button class="btn" type="button" data-pcampo>Cambia campo</button></div>${err}`;
  const t = D.temi[Math.min(pui.tema, D.temi.length - 1)];
  return `<p class="mut small">Preparato dall'IA per ${H(D.campo)}. Controlla i punti importanti sulle fonti indicate e sui protocolli della tua struttura.</p>
    ${D.sintesi ? `<p class="mz-sint">${H(D.sintesi)}</p>` : ''}
    <h3>Temi</h3><div class="pills" role="tablist">${D.temi.map((x, i) => `<button type="button" class="pill" role="tab" data-ptema="${i}" aria-pressed="${x === t}">${H(x.titolo)}</button>`).join('')}</div>
    <div class="cp-card"><h3>${H(t.titolo)}</h3><p>${H(t.testo)}</p>${t.punti.length ? `<ul class="cp-ul">${t.punti.map(x => `<li>${H(x)}</li>`).join('')}</ul>` : ''}</div>
    ${D.valutazione.length ? `<h3>Valutazione, passo per passo</h3><ol class="cp-ul">${D.valutazione.map(v => `<li><b>${H(v.passo)}</b>${v.perche ? ': ' + H(v.perche) : ''}</li>`).join('')}</ol>` : ''}
    ${D.caso && D.caso.situazione ? `<h3>Un caso</h3><div class="cp-card"><p>${H(D.caso.situazione)}</p>${D.caso.domande.length ? `<ol>${D.caso.domande.map(x => `<li>${H(x)}</li>`).join('')}</ol>` : ''}${D.caso.discussione ? `<details><summary>Discussione</summary><p>${H(D.caso.discussione)}</p></details>` : ''}</div>` : ''}
    ${D.errori.length ? `<h3>Errori da evitare</h3><ul class="cp-ul">${D.errori.map(x => `<li>${H(x)}</li>`).join('')}</ul>` : ''}
    ${D.quiz.length ? `<h3>Mettiti alla prova</h3><ol class="im-quiz">${D.quiz.map((q, i) => `<li><p>${H(q.d)}</p><div class="pills">${q.o.map((o, j) => `<button type="button" class="pill" data-pq="${i}:${j}" aria-pressed="${q.r === j}">${H(o)}</button>`).join('')}</div>${q.r != null ? `<p class="small">${q.r === q.g ? 'Giusto.' : 'No: la risposta è «' + H(q.o[q.g]) + '».'} ${H(q.sp)}</p>` : ''}</li>`).join('')}</ol>` : ''}
    ${D.corso && D.corso.length ? `<h3>Dal tuo materiale del corso</h3><ol class="cp-ul small">${D.corso.map(f => `<li>${H(f.c)} · ${H(f.s)}${f.p ? ', ' + H(f.p) : ''}</li>`).join('')}</ol>` : ''}
    ${D.fonti.length ? `<h3>Dove verificare</h3><ul class="cp-ul">${D.fonti.map(x => `<li>${H(x)}</li>`).join('')}</ul>` : ''}
    <div class="row">${D.fc.length ? `<button class="btn" type="button" data-pfc ${D.fcOk ? 'disabled' : ''}>${D.fcOk ? 'Flashcard aggiunte' : 'Aggiungi ' + D.fc.length + ' flashcard'}</button>` : ''}<button class="btn" type="button" data-pgen>Rigenera</button><button class="btn" type="button" data-pcampo>Cambia campo</button></div>${err}`;
}
function profClick(e, k, re) {
  const s = pst(), D = s && s.data.ap[k];
  if (e.target.closest('[data-pgen]')) { profGen(k, re); return; }
  if (e.target.closest('[data-pcampo]')) { pui.edit = true; re(); return; }
  const tm = e.target.closest('[data-ptema]'); if (tm) { pui.tema = +tm.dataset.ptema; re(); return; }
  const pq = e.target.closest('[data-pq]'); if (pq && D) { const [i, j] = pq.dataset.pq.split(':').map(Number); if (D.quiz[i]) { D.quiz[i].r = j; s.save(); re(); } return; }
  if (e.target.closest('[data-pfc]') && D) {
    const P = window.PIANO, ex = (exams()[0] || [''])[0]; if (!P || !P.addCard || !ex) { pui.err = 'Aggiungi prima un esame nel planner.'; re(); return; }
    D.fc.forEach(f => P.addCard(f.q, f.a, ST.ex || ex, null)); D.fcOk = true; s.save(); re();
  }
}
function profSubmit(e, k, re) {
  const f = e.target.closest('[data-campo]'); if (!f) return; e.preventDefault();
  const s = pst(), v = str($('cpCampo') && $('cpCampo').value, 120); if (!s || !v) return;
  if (v !== s.data.campo) { s.data.campo = v; s.save(); }
  pui.edit = false; re();
}

/* ---------- pagina ---------- */
/* fisso: una sola scheda (pagina «corpo:<chiave>», quando il pacchetto mette ogni apparato in una sezione dell'atlante) */
function renderSub(host, k, sid) {
  const a = A[k], sb = (a.sub || []).find(x => x[0] === sid); if (!sb) { render(host, k); return; }
  host.innerHTML = `<div class="im-page cp-page"><header class="im-h"><h2>${H(a.t)}: ${H(sb[1])} ${cap(sb[3])}</h2><p>Tocca una struttura per leggere dove si trova, com'è fatta, che cosa fa e che cosa conta in clinica.</p></header>
    <section class="card sg-box"><div id="cpBody">${figura(k, sid)}</div></section></div>`;
  wireFig(host, k, sid, () => renderSub(host, k, sid));
}
function wireFig(host, k, sid, re) {
  ridisegna = re;
  const body = $('cpBody');
  const pickO = id => { ST.o = id; save(); $('cpCard').innerHTML = scheda(k, id, sid); body.querySelectorAll('#cpOl [data-o]').forEach(g => g.setAttribute('aria-pressed', String(g.dataset.o === id))); };
  body.onclick = e => {
    const o = e.target.closest('[data-o]'); if (o) { pickO(o.dataset.o); return; }
    const fi = e.target.closest('[data-fi]'); if (fi) { const key = fi.closest('[data-fk]').dataset.fk; ST.fi = ST.fi || {}; ST.fi[key] = +fi.dataset.fi; save(); re(); return; }
    const s = e.target.closest('[data-sx]'); if (s) { ST.sesso = s.dataset.sx; ST.o = null; save(); re(); return; }
    const p = e.target.closest('[data-plate]'); if (p && window.ATLAS) { window.ATLAS.open(p.dataset.plate); return; }
    if (!sid) profClick(e, k, re);
  };
}
function render(host, fisso) {
  if (fisso && fisso.includes('/')) { const [k0, s0] = fisso.split('/'); renderSub(host, k0, s0); return; }
  const k = fisso || (A[ST.k] ? ST.k : (ST.k = 'cv'));
  const l = LIVS().some(x => x[0] === ST.l) ? ST.l : (ST.l = 'macro');
  const a = A[k];
  host.innerHTML = `<div class="im-page cp-page"><header class="im-h">${fisso ? `<h2>${H(a.t)} ${cap(a.c)}</h2><p>${H(a.intro)}</p>` : '<h2>Apparati del corpo</h2><p>Ogni apparato a cinque livelli: dove sono gli organi, come sono fatti al microscopio, a che cosa servono, come si formano e che cosa conta in clinica. Contenuti scritti da noi sul manuale di anatomia di Saladin.</p>'}</header>
    ${fisso ? '' : `<div class="pills im-tabs" role="tablist" id="cpApp">${KEYS.map(x => `<button type="button" class="pill" role="tab" data-k="${x}" aria-selected="${x === k}">${H(A[x].t)}</button>`).join('')}</div>`}
    <section class="card sg-box">${fisso ? '' : `<h2>${H(a.t)} ${cap(a.c)}</h2><p>${H(a.intro)}</p>`}
    <div class="pills im-tabs" role="tablist" id="cpLiv">${LIVS().map(([x, t]) => `<button type="button" class="pill" role="tab" data-l="${x}" aria-selected="${x === l}">${H(t)}</button>`).join('')}</div>
    <div id="cpBody">${livello(k, l)}</div></section>
    ${numeri(k)}${quizHtml(fisso)}${cardsHtml(fisso)}${fontiHtml()}</div>`;
  const re = () => render(host, fisso);
  if ($('cpApp')) $('cpApp').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; ST.k = b.dataset.k; ST.o = null; save(); render(host); };
  $('cpLiv').onclick = e => { const b = e.target.closest('[data-l]'); if (!b) return; ST.l = b.dataset.l; save(); re(); };
  const body = $('cpBody');
  wireFig(host, k, null, re);
  body.onsubmit = e => profSubmit(e, k, re);
  const qz = $('cpQuiz');
  if (qz) qz.onclick = e => {
    const b = e.target.closest('[data-q]'); if (!b) return;
    const q = Q[+b.dataset.q], ok = +b.dataset.a === q[2];
    b.parentElement.querySelectorAll('.pill').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    qz.querySelector(`[data-r="${b.dataset.q}"]`).textContent = (ok ? 'Giusto. ' : 'No. ') + q[3];
  };
  const fb = $('cpFc'), fk = fisso || 'tutti';
  ST.fcs = ST.fcs || {}; if (ST.fc && !fisso) ST.fcs.tutti = true;
  if (fb && ST.fcs[fk]) { fb.disabled = true; $('cpFcM').textContent = 'Già aggiunte.'; }
  if (fb) fb.onclick = () => {
    const P = window.PIANO; if (!P || !P.addCard) { $('cpFcM').textContent = 'Il planner non è disponibile qui.'; return; }
    const sel = $('cpEx'), ex = (sel && sel.value) || (exams()[0] || [''])[0];
    if (!ex) { $('cpFcM').textContent = 'Aggiungi prima un esame nel planner.'; return; }
    const cs = cOf(fisso); cs.forEach(([q, r]) => P.addCard(q, r, ex, null));
    ST.fcs[fk] = true; ST.ex = ex; save(); fb.disabled = true; $('cpFcM').textContent = `${cs.length} flashcard aggiunte: le rivedi da domani.`;
  };
}
const PAG = { corpo: { render: h => render(h) } };
for (const k of KEYS) { PAG['corpo:' + k] = { render: h => render(h, k) }; for (const x of A[k].sub || []) PAG['corpo:' + k + '/' + x[0]] = { render: h => render(h, k + '/' + x[0]) }; }
window.ATLAS_PAGES = Object.assign(window.ATLAS_PAGES || {}, PAG);
window.CORPO = { A, KEYS, LIV, Q, C };
})();
