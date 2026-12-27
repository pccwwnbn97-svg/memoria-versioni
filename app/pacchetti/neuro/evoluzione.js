/* Atlante › «Evoluzione dei vertebrati» (sezione dell'atlante, vedi SEZ in atlas.js).
   Contenuti riscritti da noi a partire da: Watanabe S., Hofman M.A., Shimizu T. (a cura di),
   «Evolution of the Brain, Cognition, and Emotion in Vertebrates», Springer Japan 2017
   (doi 10.1007/978-4-431-56559-8), capitolo per capitolo, più gli articoli originali che il libro
   cita, controllati su PubMed (elenco FONTI). I disegni sono schemi, non in scala.
   Schede: albero e cervelli, pallio, sviluppo, tempi profondi, mammiferi, dimensioni e neuroni,
   cognizione, concetti d'esame; quiz, flashcard e fonti. */
(function () {
const $ = id => document.getElementById(id);
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const EX = () => window.EVO_EX || 'vbe';
const ST = (() => { let d = {}; try { d = JSON.parse(localStorage.getItem('memoria-evoluzione') || '{}') || {}; } catch (e) {} return d; })();
const save = () => { try { localStorage.setItem('memoria-evoluzione', JSON.stringify(ST)); } catch (e) {} };
const def = (k, v) => { if (ST[k] == null) ST[k] = v; return ST[k]; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmt = n => String(n).replace('.', ',');
const BOOK = 'Watanabe, Hofman, Shimizu (a cura di), Evolution of the Brain, Cognition, and Emotion in Vertebrates, Springer 2017';
const cap = n => `<span class="ev ev-manuale">Libro, cap. ${n}</span>`;

/* ---------- fonti ---------- */
const SPN = { uomo: 'Uomo', topo: 'Topo', ratto: 'Ratto', scimmia: 'Scimmia', uccelli: 'Uccelli', pesci: 'Pesci', fossili: 'Fossili', mammiferi: 'Mammiferi', manuale: 'Rassegna o metodo' };
const CAPS = [
  ['1', 'Panoramica: pesci a pinne lobate e a pinne raggiate', 'Yamamoto & Bloch'],
  ['2', 'Le origini del cervello degli uccelli: più ondate di espansione', 'Shimizu, Shinozuka, Uysal, Kellogg'],
  ['3', 'Dai primi mammiferi ai primati di oggi', 'Kaas'],
  ['4', 'Sequenze di sviluppo e connettività', 'Charvet, Sherwood, Takahashi'],
  ['5', 'Cervelli cognitivi nei non mammiferi', 'Iwaniuk'],
  ['6', 'Cervelli cognitivi: mammiferi', 'Roth & Dicke'],
  ['7', 'Complessità neurale e dinamica del cervello umano', 'Hofman'],
  ['8', 'Uso di strumenti: cambiamenti nel comportamento e nei neuroni', 'Yamazaki & Iriki'],
  ['9', 'Attenzione sociale nelle grandi scimmie', 'Kano & Call'],
  ['10', 'Dalla chiamata animale al linguaggio', 'Okanoya'],
  ['11', 'Ipotesi dell\'integrazione e origine del linguaggio', 'Miyagawa'],
  ['12', 'Evoluzione del cervello emotivo', 'Rolls'],
  ['13', 'Origine dell\'empatia e dell\'avversione all\'iniquità', 'Watanabe & Kosaki']
];
const FONTI = [
  ['Il genoma della lampreda: ciclostomi e gnatostomi separati da circa 500 milioni di anni; due duplicazioni del genoma prima della separazione', 'pesci', 'Smith et al., Nat Genet 2013', '23435085', '10.1038/ng.2568'],
  ['Pesce zebra: il pallio laterale nasce tardi dal bordo del tetto del telencefalo (mette in dubbio la teoria classica dell\'eversione)', 'pesci', 'Dirian et al., Dev Cell 2014', '25017692', '10.1016/j.devcel.2014.05.012'],
  ['Pesce zebra: la regione del recesso ottico come terza unità del prosencefalo secondario', 'pesci', 'Affaticati et al., Sci Rep 2015', '25736911', '10.1038/srep08738'],
  ['Nuova nomenclatura del cervello degli uccelli (pallio e subpallio)', 'uccelli', 'Jarvis et al., Nat Rev Neurosci 2005', '15685220', '10.1038/nrn1606'],
  ['Endocasti con tomografia: il cervello «da uccello» compare già nei maniraptori', 'fossili', 'Balanoff et al., Nature 2013', '23903660', '10.1038/nature12424'],
  ['Miniaturizzazione continua dei dinosauri antenati degli uccelli', 'fossili', 'Lee et al., Science 2014', '25082702', '10.1126/science.1252243'],
  ['Genomi di 48 specie: radiazione rapida degli uccelli moderni dopo il limite Cretaceo-Paleogene', 'uccelli', 'Jarvis et al., Science 2014', '25504713', '10.1126/science.1253451'],
  ['Pappagalli e passeriformi hanno nel prosencefalo un numero di neuroni da primate', 'uccelli', 'Olkowicz et al., PNAS 2016', '27298365', '10.1073/pnas.1517131113'],
  ['Regolarità tra sviluppo ed evoluzione: le strutture che nascono tardi crescono di più (131 specie)', 'mammiferi', 'Finlay & Darlington, Science 1995', '7777856', '10.1126/science.7777856'],
  ['Modello delle sequenze di sviluppo in 18 specie di mammiferi', 'mammiferi', 'Workman et al., J Neurosci 2013', '23616543', '10.1523/JNEUROSCI.5746-12.2013'],
  ['Regole di scala cellulari nei primati: il numero di neuroni cresce quasi in proporzione al volume', 'scimmia', 'Herculano-Houzel et al., PNAS 2007', '17360682', '10.1073/pnas.0611396104'],
  ['L\'elefante africano: encefalo 3 volte il nostro, ma meno neuroni nella corteccia', 'mammiferi', 'Herculano-Houzel et al., Front Neuroanat 2014', '24971054', '10.3389/fnana.2014.00046'],
  ['Guppy selezionati per encefalo grande: più bravi in un compito numerico, intestino più piccolo, meno figli', 'pesci', 'Kotrschal et al., Curr Biol 2013', '23290552', '10.1016/j.cub.2012.11.058'],
  ['Uccelli con encefalo più grande sopravvivono meglio quando sono introdotti in ambienti nuovi', 'uccelli', 'Sol et al., PNAS 2005', '15784743', '10.1073/pnas.0408145102'],
  ['Corvi della Nuova Caledonia: aree associative del pallio più grandi', 'uccelli', 'Mehlhorn et al., Brain Behav Evol 2010', '20215728', '10.1159/000295151'],
  ['Legame sociale e cognizione negli uccelli', 'uccelli', 'Emery et al., Philos Trans R Soc B 2007', '17255008', '10.1098/rstb.2006.1991'],
  ['Carnivori: l\'encefalo relativo predice la soluzione della scatola-problema', 'mammiferi', 'Benson-Amram et al., PNAS 2016', '26811470', '10.1073/pnas.1505913113'],
  ['La gazza si riconosce allo specchio', 'uccelli', 'Prior et al., PLoS Biol 2008', '18715117', '10.1371/journal.pbio.0060202'],
  ['Neuroni bimodali: durante l\'uso del rastrello il campo visivo si estende allo strumento', 'scimmia', 'Iriki et al., Neuroreport 1996', '8951846', '10.1097/00001756-199610020-00010'],
  ['Ratti che liberano un compagno intrappolato', 'ratto', 'Ben-Ami Bartal et al., Science 2011', '22158823', '10.1126/science.1210789']
];
function fontiHtml() {
  return `<details class="sv-prove"><summary>Da dove vengono questi contenuti: il libro e gli articoli (PubMed)</summary>
    <p class="small">Testo scritto da noi sul libro ${H(BOOK)} (<a href="https://doi.org/10.1007/978-4-431-56559-8" target="_blank" rel="noopener">doi 10.1007/978-4-431-56559-8</a>). Ogni scheda indica il capitolo. I numeri vengono dal libro; gli articoli originali più citati sono stati controllati su PubMed.</p>
    <ul>${CAPS.map(([n, t, a]) => `<li>${cap(n)} ${H(t)}. <span class="mut">${H(a)} · <a href="https://doi.org/10.1007/978-4-431-56559-8_${n}" target="_blank" rel="noopener">DOI</a></span></li>`).join('')}</ul>
    <ul>${FONTI.map(([t, sp, src, pm, doi]) => `<li><span class="ev ev-${sp === 'manuale' ? 'manuale' : 'stima'}">${H(SPN[sp])}</span> ${H(t)}. <span class="mut">${H(src)} · <a href="https://pubmed.ncbi.nlm.nih.gov/${pm}/" target="_blank" rel="noopener">PubMed ${pm}</a> · <a href="https://doi.org/${H(doi)}" target="_blank" rel="noopener">DOI</a></span></li>`).join('')}</ul></details>`;
}
function tabs(id, list, curK) {
  return `<div class="pills im-tabs" role="tablist" id="${id}">${list.map(([k, t]) => `<button type="button" class="pill" role="tab" data-k="${k}" aria-selected="${k === curK}">${H(t)}</button>`).join('')}</div>`;
}
const pills = (id, list, cur, attr) => `<div class="pills" id="${id}">${list.map(([k, t]) => `<button type="button" class="pill" data-${attr}="${k}" aria-pressed="${k === cur}">${H(t)}</button>`).join('')}</div>`;
const press = (id, attr, cur) => document.querySelectorAll(`#${id} [data-${attr}]`).forEach(b => b.setAttribute('aria-pressed', String(b.dataset[attr] === cur)));

/* =====================================================================
   1. ALBERO E CERVELLI
   ===================================================================== */
/* parti del cervello in vista laterale: bulbo olfattivo, telencefalo, tetto/mesencefalo, cervelletto, tronco */
const PARTS = [
  ['ob', 'Bulbo olfattivo', '#f0d46b'], ['tel', 'Telencefalo (cervello)', '#9db8f5'], ['tect', 'Tetto ottico (mesencefalo)', '#ee8a6a'],
  ['cb', 'Cervelletto', '#c7adf3'], ['med', 'Tronco encefalico', '#d9b892']
];
const PART_TXT = {
  ob: 'Estremità rostrale del telencefalo. Nei primi mammiferi bulbi e corteccia olfattiva erano grandi (cap. 3); negli uccelli e già in Archaeopteryx sono ridotti (cap. 2).',
  tel: 'La parte che varia di più. Uccelli e mammiferi hanno un cervello almeno 10 volte più grande di rettili e pesci della stessa taglia (cap. 2). Le specie con capacità cognitive superiori hanno un pallio grande in ogni gruppo: primati, corvidi, labridi (cap. 1).',
  tect: 'Il tetto del mesencefalo riceve la retina. È molto sviluppato in uccelli e teleostei (negli uccelli ha almeno 15 strati); nei mammiferi è il collicolo superiore, piccolo e coperto dal cervello: gli antenati dei mammiferi erano notturni e usavano soprattutto l\'olfatto (cap. 1, 2, 3).',
  cb: 'Coordinazione e movimenti rapidi. Nei mormiridi (pesci elettrici) copre quasi tutto il cervello e serve all\'elettrorecezione. Lamelle (folia) in uccelli, mammiferi e alcuni elasmobranchi; liscio nei rettili (cap. 1, 2). Nei mammiferi occupa circa il 10-15% della massa dell\'encefalo, costante tra ordini (cap. 7).',
  med: 'Contiene i centri dei nervi cranici e delle funzioni vitali (respiro, cuore). È la parte più conservata per dimensioni, struttura e funzione tra uccelli, mammiferi e rettili (cap. 2). Nel pesce rosso c\'è un rigonfiamento in più, il lobo vagale, per il gusto (cap. 1).'
};
/* gruppi dell'albero: forma (cx, rx, ry, dy per ogni parte) e schede */
const GR = {
  cicl: { n: 'Ciclostomi', es: 'lampreda, missina', sh: [[70, 16, 11], [118, 26, 18], [182, 30, 20], [228, 9, 7], [320, 82, 15]],
    f: ['Unici vertebrati senza mascelle oggi viventi: circa 100 specie, contro circa 55.000 di gnatostomi (cap. 1).', 'Dal genoma della lampreda: le due duplicazioni dell\'intero genoma («2R») sono avvenute prima della separazione tra ciclostomi e gnatostomi, circa 500 milioni di anni fa (Smith 2013).', 'Hanno già i gangli della base con le vie diretta e indiretta: per questo il circuito è considerato antico e conservato (cap. 1).', 'Nell\'ipotalamo abbondano le cellule a contatto con il liquor, come nei pesci (cap. 1).'] },
  cond: { n: 'Condritti', es: 'squali, razze, chimere', sh: [[60, 18, 12], [130, 40, 26], [222, 34, 22], [282, 30, 22], [370, 80, 16]],
    f: ['Circa 1000 specie (cap. 1).', 'Alcuni elasmobranchi hanno un cervelletto con lamelle, come uccelli e mammiferi; i rettili no (cap. 2).', 'Ipotalamo ricco di cellule a contatto con il liquor (cap. 1).', 'Gli alberi «centrati sui mammiferi» li mettono in un angolo: il libro mostra che lo stesso albero si può disegnare mettendo in evidenza i condritti (cap. 1).'] },
  tele: { n: 'Teleostei', es: 'pesce zebra, pesce rosso, ciclidi, labridi', sh: [[56, 12, 8], [122, 36, 24], [214, 44, 32], [298, 36, 28], [390, 80, 16]],
    f: ['Pesci a pinne raggiate (attinopterigi, circa 27.000 specie). Non sono gli antenati dei mammiferi: sono l\'altro ramo dei pesci ossei (cap. 1).', 'Il telencefalo si forma per eversione: il tetto del tubo neurale si allunga verso l\'esterno e non ci sono ventricoli laterali (scheda «Il pallio»).', 'Gli input sensoriali arrivano al pallio passando per il nucleo preglomerulare, non per il talamo dorsale (cap. 1).', 'Niente neuroni dopaminergici nel mesencefalo (A9/A10): ci sono invece neuroni dopaminergici nel telencefalo (cap. 1).', 'Una terza duplicazione del genoma, propria dei teleostei: molti geni in doppia copia (cap. 1).', 'Labridi e ciclidi hanno un pallio grande e capacità notevoli: comportamento simile all\'uso di strumenti nel labride Thalassoma hardwicke, inferenza transitiva nel ciclide Astatotilapia burtoni (cap. 1).'] },
  sarc: { n: 'Pesci polmonati e celacanto', es: 'sarcopterigi acquatici', sh: [[62, 16, 10], [140, 46, 22], [232, 30, 20], [282, 12, 10], [370, 80, 15]],
    f: ['Pesci a pinne lobate: sono più vicini ai tetrapodi che ai teleostei. I tetrapodi sono «pesci a pinne lobate» adattati alla terra (cap. 1).', 'Hanno un pallio a tubo semplice, simile a quello degli anfibi: probabilmente è la condizione dei sarcopterigi ancestrali (cap. 1).', 'Il telencefalo si forma per evaginazione, con due ventricoli laterali, come in tutti i tetrapodi.'] },
  anf: { n: 'Anfibi', es: 'rana, salamandra', sh: [[64, 16, 11], [150, 58, 22], [252, 32, 24], [298, 13, 11], [386, 78, 14]],
    f: ['Pallio a tubo, diviso in pallio mediale, dorsale e laterale; nessuna specie nota con capacità cognitive superiori (cap. 1).', 'La maggior parte degli input sensoriali arriva allo striato (subpallio), non al pallio: l\'integrazione sensorimotoria avviene forse lì (cap. 1).', 'Gangli della base e aree dopaminergiche del mesencefalo piccoli; l\'uscita motoria principale è il tetto (cap. 2).', 'Pochi dati: dimensioni dell\'encefalo note per 20 su 655 specie di tritoni e salamandre e 24 su 4800 di rane e rospi (cap. 5).'] },
  rett: { n: 'Rettili', es: 'lucertola, tartaruga, coccodrillo', sh: [[64, 16, 11], [160, 64, 30], [268, 30, 24], [322, 20, 18], [410, 76, 14]],
    f: ['Il prosencefalo è circa 1-2 volte quello di anfibi della stessa taglia, soprattutto per la cresta ventricolare dorsale (DVR) (cap. 2).', 'La corteccia dorsale è sottile: probabilmente un solo strato di neuroni piramidali; è omologa alla neocorteccia dei mammiferi (cap. 3).', 'Gangli della base grandi e divisi in striato e pallido, con substantia nigra e area tegmentale ventrale (cap. 2).', 'Cervelletto liscio, senza lamelle (cap. 2). Ectotermi: la temperatura viene dall\'esterno.', 'Pochi dati: encefalo misurato in 6 su 300 specie di tartarughe e in 4 su 24 di coccodrilli (cap. 5).'] },
  ucc: { n: 'Uccelli', es: 'piccione, corvo, pappagallo', sh: [[58, 9, 7], [170, 88, 46], [262, 32, 22, 30], [330, 42, 40], [420, 72, 14]],
    f: ['Il cervello si è ingrandito in tre ondate: con i primi amnioti (oltre 300 milioni di anni fa), con i dinosauri teropodi e soprattutto dopo 66 milioni di anni fa negli uccelli moderni (cap. 2).', 'Si sono espansi soprattutto la DVR (mesopallio e nidopallio) e il Wulst; i gangli della base sono simili a quelli dei rettili (cap. 2).', 'Tetto ottico con almeno 15 strati; due vie visive: tettofugale (verso la DVR) e talamofugale (verso il Wulst) (cap. 2).', 'Pappagalli e corvidi hanno nel prosencefalo più neuroni di primati con cervello della stessa massa (Olkowicz 2016).', 'Corvidi e pappagalli: uso e costruzione di strumenti, inganno, memoria simile a quella episodica (cap. 5); la gazza si riconosce allo specchio (Prior 2008).'] },
  mamm: { n: 'Mammiferi', es: 'topo, gatto, scimmia, uomo', sh: [[50, 16, 11], [200, 126, 60], [300, 18, 11, -20], [352, 46, 34, 16], [430, 66, 13, 14]],
    f: ['La neocorteccia a sei strati nasce dalla corteccia dorsale degli amnioti; i neuroni si dispongono «dall\'interno all\'esterno», uno schema assente in rettili e uccelli (cap. 3, 4).', 'I primi mammiferi avevano circa 20 aree corticali; i primi primati 40-50; l\'uomo probabilmente più di 200 (cap. 3).', 'Solo i placentati hanno il corpo calloso e una corteccia motoria primaria (M1) (cap. 3).', 'Nell\'uomo la neocorteccia è circa l\'80% della massa dell\'encefalo, con circa 16 miliardi di neuroni (cap. 3).', 'I mammiferi placentati hanno perso le cellule a contatto con il liquor dell\'ipotalamo e molti geni della dopamina (cap. 1).'] }
};
const LEAVES = ['cicl', 'cond', 'tele', 'sarc', 'anf', 'rett', 'ucc', 'mamm'];
/* nodi: [x, figli (indici foglie o nodi), nome, nota] */
const NODES = [
  [40, ['cicl', 1], 'Vertebrati', 'Due duplicazioni del genoma (2R) prima di questa biforcazione (Smith 2013).'],
  [92, ['cond', 2], 'Gnatostomi (con mascelle)', 'Circa 55.000 specie viventi.'],
  [144, ['tele', 3], 'Osteitti (pesci ossei)', 'Si dividono in pinne raggiate (attinopterigi) e pinne lobate (sarcopterigi), circa 27.000 specie ciascuno.'],
  [196, ['sarc', 4], 'Sarcopterigi', 'Telencefalo per evaginazione, con ventricoli laterali.'],
  [248, ['anf', 5], 'Tetrapodi', 'Pallio dei tetrapodi: input dal talamo dorsale.'],
  [300, [6, 'mamm'], 'Amnioti (oltre 300 milioni di anni fa)', 'L\'amnios permette di deporre le uova sulla terra; prima ondata di espansione del cervello (cap. 2).'],
  [352, ['rett', 'ucc'], 'Sauropsidi', 'Rettili e uccelli. La linea degli uccelli si separa circa 200 milioni di anni fa (cap. 2).']
];
function treeSvg(sel) {
  const ly = i => 26 + i * 34, LX = 404, pos = {};
  LEAVES.forEach((k, i) => { pos[k] = [LX, ly(i)]; });
  const nodeY = i => { const ys = NODES[i][1].map(c => typeof c === 'number' ? nodeY(c) : pos[c][1]); return (Math.min(...ys) + Math.max(...ys)) / 2; };
  const L = [];
  for (let i = NODES.length - 1; i >= 0; i--) pos['n' + i] = [NODES[i][0], nodeY(i)];
  NODES.forEach(([x, ch, n], i) => {
    const y = pos['n' + i][1], cs = ch.map(c => typeof c === 'number' ? pos['n' + c] : pos[c]);
    L.push(`<path class="ev-br" d="M${x},${Math.min(...cs.map(c => c[1]))} V${Math.max(...cs.map(c => c[1]))}"/>`);
    cs.forEach(c => L.push(`<path class="ev-br" d="M${x},${c[1]} H${c[0]}"/>`));
    L.push(`<circle cx="${x}" cy="${y}" r="5" class="ev-node" data-node="${i}" tabindex="0" role="button" aria-label="${H(n)}"/>`);
  });
  L.push(`<path class="ev-br" d="M14,${pos.n0[1]} H40"/>`);
  /* duplicazioni del genoma */
  L.push(`<text x="20" y="${pos.n0[1] - 8}" class="ev-wgd">2R</text><text x="${(144 + LX) / 2}" y="${ly(2) - 6}" class="ev-wgd">3R</text>`);
  LEAVES.forEach((k, i) => {
    const on = k === sel;
    L.push(`<g class="ev-leaf${on ? ' on' : ''}" data-g="${k}" tabindex="0" role="button" aria-pressed="${on}"><rect x="${LX + 4}" y="${ly(i) - 14}" width="196" height="28" rx="14"/><text x="${LX + 16}" y="${ly(i) + 5}">${H(GR[k].n)}</text></g>`);
  });
  return `<svg viewBox="0 0 610 ${ly(7) + 24}" class="asvg ev-tree" role="group" aria-label="Albero dei vertebrati">${L.join('')}</svg>`;
}
function brainSvg(k, selPart) {
  const g = GR[k], y = 92, L = [];
  for (const i of [4, 3, 2, 1, 0]) {
    const [cx, rx, ry, dy] = g.sh[i], p = PARTS[i], on = p[0] === selPart;
    L.push(`<ellipse cx="${cx}" cy="${y + (dy || 0)}" rx="${rx}" ry="${ry}" fill="${p[2]}" class="ev-part${on ? ' on' : ''}" data-part="${p[0]}" tabindex="0" role="button" aria-label="${H(p[1])}"/>`);
  }
  if (k === 'tele') L.push(`<ellipse cx="350" cy="${y - 16}" rx="16" ry="10" fill="#ffd8a8" class="ev-extra"/><text x="350" y="${y - 32}" text-anchor="middle" class="lb">lobo vagale (pesce rosso)</text>`);
  return `<svg viewBox="0 0 520 170" class="asvg ev-brain" role="group" aria-label="Encefalo di ${H(g.n)} in vista laterale">${L.join('')}<text x="10" y="162" class="ttl" style="font-size:12px">rostrale ←  schema laterale, non in scala  → caudale</text></svg>`;
}
function vAlbero() {
  const k = def('gr', 'tele'), p = def('part', 'tel');
  return `<section class="card sg-box"><h2>Albero dei vertebrati e cervelli a confronto</h2>
    <p>Tocca un gruppo dell'albero per vederne l'encefalo e le caratteristiche; tocca un nodo per sapere cosa accomuna i rami. «2R» e «3R» segnano le duplicazioni del genoma. ${cap(1)} ${cap(2)} ${cap(3)}</p>
    <div class="ev-two"><div id="evTree">${treeSvg(k)}</div><div><div id="evBrain">${brainSvg(k, p)}</div>
      <div class="pills ev-leg">${PARTS.map(([id, n, c]) => `<button type="button" class="pill" data-part="${id}" aria-pressed="${id === p}"><i class="ev-dot" style="background:${c}"></i>${H(n)}</button>`).join('')}</div>
      <p class="small" id="evPartTxt"></p></div></div>
    <div class="sg-card" id="evGrCard" aria-live="polite"></div>
    <p class="small mut" id="evNodeTxt">Il libro mette in guardia: i teleostei non sono «mammiferi primitivi» e un pesce non è un antenato dell'uomo. Gli alberi vanno letti come rami paralleli, non come una scala che sale verso di noi (scala naturae) (cap. 1).</p>
    <div class="sg-body">
      <div class="sg-card"><h3>Specializzazioni estreme</h3><p>Ogni gruppo ingrandisce le parti che gli servono. Mormiridi: cervelletto enorme per l'elettrorecezione. Piccione: tetto ottico grande, vista acuta. Pesce rosso: lobo vagale stratificato per smistare il cibo nella bocca. Uomo: emisferi che coprono quasi tutto il resto (cap. 1).</p></div>
      <div class="sg-card"><h3>Geni duplicati e perduti: la dopamina</h3><p>I pesci ossei ancestrali avevano 4 recettori della famiglia D1 (D1, D5, D6, D7) e 5 della famiglia D2 (D2, D3, D4, D8, D9). I mammiferi ne hanno persi quasi la metà (restano D1-D5); i placentati hanno perso anche una delle due tirosina idrossilasi (TH2). Il pesce zebra, al contrario, ha copie in più per la terza duplicazione (cap. 1).</p></div>
      <div class="sg-card"><h3>Simile non vuol dire ereditato</h3><p>La funzione esecutiva degli uccelli sta nel nidopallio caudolaterale (NCL), quella dei mammiferi nella corteccia prefrontale: strutture probabilmente evolute in modo indipendente. Anche il controllo della riproduzione da parte della dopamina è comparso più volte. Il libro conclude che la convergenza è più frequente di quanto si pensasse (cap. 1).</p></div>
    </div></section>`;
}
function bAlbero() {
  const upd = () => {
    const k = ST.gr, g = GR[k], p = ST.part;
    $('evTree').innerHTML = treeSvg(k); $('evBrain').innerHTML = brainSvg(k, p);
    document.querySelectorAll('.ev-leg [data-part]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.part === p)));
    $('evGrCard').innerHTML = `<h3>${H(g.n)} <span class="mut small">(${H(g.es)})</span></h3><ul>${g.f.map(x => `<li>${H(x)}</li>`).join('')}</ul>`;
    $('evPartTxt').textContent = PART_TXT[p];
  };
  const pick = e => {
    const lf = e.target.closest('[data-g]'), pt = e.target.closest('[data-part]'), nd = e.target.closest('[data-node]');
    if (lf) { ST.gr = lf.dataset.g; save(); upd(); }
    else if (pt) { ST.part = pt.dataset.part; save(); upd(); }
    else if (nd) { const n = NODES[+nd.dataset.node]; $('evNodeTxt').textContent = `${n[2]}: ${n[3]}`; }
  };
  const host = $('evBody'); host.onclick = pick;
  host.onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('[data-g],[data-part],[data-node]')) { e.preventDefault(); pick(e); } };
  upd();
}

/* =====================================================================
   2. IL PALLIO
   ===================================================================== */
/* classi dell'ipotesi classica (Holmgren; pallio ventrale aggiunto da Puelles) e classi di funzione */
const CLS = { MP: ['Pallio mediale (ippocampale)', '#9db8f5'], DP: ['Pallio dorsale (generale)', '#8ce99a'], LP: ['Pallio laterale (piriforme)', '#ffe066'], VP: ['Pallio ventrale', '#ffa94d'], SP: ['Subpallio (striato, pallido, setto)', '#ced4da'], DUB: ['Omologia incerta', '#f1f3f5'] };
const FUN = { hip: ['Simile all\'ippocampo (memoria spaziale)', '#9db8f5'], sen: ['Sensoriale o «corticale»', '#8ce99a'], olf: ['Olfattivo', '#ffe066'], amy: ['Simile all\'amigdala (emozione, apprendimento avversivo)', '#ffa94d'], exe: ['Esecutivo', '#e599f7'], mot: ['Motorio e ricompensa (gangli della base)', '#ced4da'], unk: ['Funzione poco nota', '#f1f3f5'] };
const arc = (cx, cy, ro, ri, a0, a1, k) => {
  const p = (r, a) => { const t = a * Math.PI / 180; return [cx + r * k * Math.cos(t), cy + r * Math.sin(t)]; };
  const [x0, y0] = p(ro, a0), [x1, y1] = p(ro, a1), [x2, y2] = p(ri, a1), [x3, y3] = p(ri, a0), lg = (a1 - a0) > 180 ? 1 : 0;
  return `M${x0.toFixed(1)},${y0.toFixed(1)} A${ro * k},${ro} 0 ${lg} 1 ${x1.toFixed(1)},${y1.toFixed(1)} L${x2.toFixed(1)},${y2.toFixed(1)} A${ri * k},${ri} 0 ${lg} 0 ${x3.toFixed(1)},${y3.toFixed(1)} Z`;
};
const el = (cx, cy, rx, ry) => `M${cx - rx},${cy} a${rx},${ry} 0 1 0 ${2 * rx},0 a${rx},${ry} 0 1 0 ${-2 * rx},0 Z`;
/* sezioni frontali di un emisfero (linea mediana a sinistra). Regione: [id, nome, path, classe classica, funzione, testo, [lx, ly] etichetta] */
const PAL = {
  mamm: { n: 'Mammifero (topo, uomo)', out: el(220, 150, 160, 128), ven: el(168, 128, 12, 46), r: [
    ['hp', 'Ippocampo', arc(220, 150, 160, 128, 182, 222, 1), 'MP', 'hip', 'Corteccia a tre strati, all\'estremità dorsomediale. Riconosciuto come pallio mediale grazie a connessioni (setto, ipotalamo), potenziamento a lungo termine e ruolo nella memoria spaziale, come negli uccelli (cap. 1).', [70, 110]],
    ['ctx', 'Neocorteccia (isocorteccia)', arc(220, 150, 160, 128, 222, 335, 1), 'DP', 'sen', 'Sei strati. Riceve dal talamo le informazioni di ogni senso tranne l\'olfatto. È omologa alla corteccia dorsale dei rettili e al Wulst degli uccelli (cap. 3). La parte prefrontale è il centro delle funzioni esecutive.', [220, 14]],
    ['pir', 'Corteccia piriforme', arc(220, 150, 160, 128, 335, 380, 1), 'LP', 'olf', 'Corteccia olfattiva a tre strati: riceve direttamente dal bulbo olfattivo, senza passare per il talamo (cap. 1).', [390, 200]],
    ['amy', 'Claustro e amigdala', el(318, 214, 34, 22), 'VP', 'amy', 'Nuclei senza strati. Nel topo il pallio ventrale (povero di Emx1) comprende buona parte dei nuclei dell\'amigdala e la parte ventrale della piriforme (cap. 1). L\'amigdala serve al condizionamento della paura.', [330, 262]],
    ['str', 'Striato e pallido', el(222, 206, 70, 44), 'SP', 'mot', 'Subpallio: gangli della base. Via diretta (neuroni con sostanza P e recettore D1) e indiretta (encefalina e D2); il nucleo subtalamico è l\'unico glutammatergico del circuito (cap. 1).', [200, 280]]
  ] },
  ucc: { n: 'Uccello (piccione, corvo)', out: el(220, 150, 160, 128), ven: arc(220, 150, 132, 126, 200, 340, 1), r: [
    ['hpb', 'Ippocampo', arc(220, 150, 160, 120, 182, 222, 1), 'MP', 'hip', 'Estremità dorsomediale del pallio, come nei mammiferi: connessioni con setto e ipotalamo, potenziamento a lungo termine, memoria spaziale (cap. 1). Negli uccelli che nascondono il cibo e nei colibrì è relativamente grande (cap. 5).', [60, 104]],
    ['wul', 'Wulst (iperpallio)', el(232, 52, 92, 30), 'DP', 'sen', 'Riceve la via visiva talamofugale (retina → talamo → Wulst). È omologo alla neocorteccia (cap. 3) e si è espanso molto negli uccelli moderni (cap. 2). Nei fossili lo segnala la vallecula, già accennata in Archaeopteryx.', [232, 16]],
    ['mes', 'Mesopallio', el(252, 104, 112, 26), 'DUB', 'sen', 'Parte della DVR. Area associativa: più grande nelle specie che inventano nuovi modi di nutrirsi e nel corvo della Nuova Caledonia, che costruisce strumenti (cap. 5; Mehlhorn 2010). L\'assegnazione a pallio dorsale o laterale cambia con gli autori.', [390, 92]],
    ['nid', 'Nidopallio', el(258, 160, 114, 34), 'VP', 'sen', 'Parte della DVR: riceve la via tettofugale (retina → tetto → talamo). Funziona come la neocorteccia ma non esprime Emx1, come il pallio ventrale: è il cuore della controversia sull\'omologia (cap. 1). Correlato all\'uso di veri strumenti (cap. 5).', [395, 160]],
    ['ncl', 'NCL (nidopallio caudolaterale)', el(350, 186, 34, 18), 'VP', 'exe', 'Area esecutiva collegata a sensoriale, limbica e motoria, con molta dopamina: fa ciò che fa la prefrontale, ma probabilmente si è evoluta in modo indipendente (cap. 1).', [380, 222]],
    ['arc', 'Arcopallio e nucleo amigdaloide', el(300, 222, 40, 20), 'VP', 'amy', 'Area simile all\'amigdala; l\'omologia è discussa (cap. 1).', [300, 258]],
    ['strb', 'Striato e pallido', el(196, 222, 74, 28), 'SP', 'mot', 'Gangli della base: volume simile a quello dei rettili; non è questa la parte che si è espansa (cap. 2).', [150, 270]]
  ] },
  rett: { n: 'Rettile (lucertola, tartaruga)', out: el(220, 150, 150, 124), ven: el(196, 132, 26, 70), r: [
    ['mc', 'Corteccia mediale', arc(220, 150, 150, 132, 182, 230, 1), 'MP', 'hip', 'Pallio mediale, a strati. Lesioni in lucertole e tartarughe danno deficit di memoria spaziale (cap. 5).', [70, 104]],
    ['dc', 'Corteccia dorsale', arc(220, 150, 150, 132, 230, 300, 1), 'DP', 'sen', 'Sottile, probabilmente un solo strato di piramidali con pochi interneuroni. È l\'omologo della neocorteccia: nei mammiferi è diventata spessa e a sei strati, negli uccelli il Wulst (cap. 3).', [190, 16]],
    ['lc', 'Corteccia laterale', arc(220, 150, 150, 132, 300, 352, 1), 'LP', 'olf', 'Corteccia olfattiva.', [380, 70]],
    ['dvr', 'Cresta ventricolare dorsale (DVR)', el(276, 150, 72, 52), 'VP', 'sen', 'Massa di nuclei che sporge nel ventricolo: riceve input sensoriali dal talamo. La sua espansione spiega perché il prosencefalo dei rettili è più grande di quello degli anfibi (cap. 2).', [370, 150]],
    ['strr', 'Striato e pallido', el(226, 224, 66, 28), 'SP', 'mot', 'Gangli della base grandi e differenziati, con dopamina dalla substantia nigra e dall\'area tegmentale ventrale (cap. 2).', [200, 272]]
  ] },
  anf: { n: 'Anfibio (rana)', out: el(210, 150, 112, 122), ven: el(206, 150, 54, 78), r: [
    ['mp', 'Pallio mediale', arc(210, 150, 112, 64, 190, 245, 1), 'MP', 'hip', 'Riceve dal talamo e ha proiezioni lontane «da corteccia» più del pallio dorsale: per questo il libro lo considera omologo a pallio mediale e dorsale dei mammiferi insieme (Bruce & Braford, cap. 1).', [60, 90]],
    ['dp', 'Pallio dorsale', arc(210, 150, 112, 64, 245, 300, 1), 'DUB', 'olf', 'Riceve anche proiezioni olfattive: la corrispondenza uno a uno con il pallio dorsale dei mammiferi non regge (cap. 1).', [200, 14]],
    ['lp', 'Pallio laterale', arc(210, 150, 112, 64, 300, 355, 1), 'LP', 'olf', 'Insieme al dorsale sarebbe omologo al pallio laterale dei mammiferi (cap. 1).', [340, 70]],
    ['stra', 'Striato', arc(210, 150, 112, 64, 355, 430, 1), 'SP', 'mot', 'Qui arriva la maggior parte degli input sensoriali: l\'integrazione sensorimotoria degli anfibi forse avviene nello striato più che nel pallio (cap. 1).', [330, 250]],
    ['set', 'Setto', arc(210, 150, 112, 64, 120, 190, 1), 'SP', 'unk', 'Parte mediale del subpallio.', [70, 250]]
  ] },
  tele: { n: 'Teleosteo (pesce zebra, pesce rosso)', out: 'M70,72 Q220,20 380,80 Q420,150 360,230 Q220,290 90,240 Q40,160 70,72 Z', ven: 'M70,70 Q220,14 382,78', r: [
    ['dm', 'Dm (zona mediale)', el(132, 112, 50, 42), 'VP', 'amy', 'Riceve input uditivi; nel pesce rosso serve all\'apprendimento avversivo, come l\'amigdala (Portavella 2004, cap. 1). Proposta come pallio ventrale, ma non ci sono prove dall\'espressione di emx1.', [80, 54]],
    ['dd', 'Dd (zona dorsale)', el(232, 80, 52, 24), 'DUB', 'unk', 'Zona dorsale; omologia incerta (cap. 1).', [232, 42]],
    ['dl', 'Dl (zona laterale)', el(318, 112, 48, 40), 'MP', 'hip', 'Riceve input visivi; nel pesce rosso serve all\'apprendimento spaziale come l\'ippocampo (Rodriguez 2002). Per la teoria dell\'eversione sarebbe il pallio mediale «rovesciato» (cap. 1).', [400, 96]],
    ['dc2', 'Dc (zona centrale)', el(226, 148, 56, 34), 'DUB', 'sen', 'Zona centrale, con neuroni che proiettano fuori dal telencefalo.', [226, 190]],
    ['dp2', 'Dp (zona posteriore)', el(330, 186, 40, 28), 'LP', 'olf', 'Area olfattiva primaria. Se fosse omologa alla piriforme dovrebbe nascere vicino al subpallio; invece nasce tardi dalla punta dorsale del pallio (Dirian 2014): la teoria dell\'eversione va rivista (cap. 1).', [392, 214]],
    ['vv', 'Subpallio (Vd, Vv)', el(120, 206, 44, 34), 'SP', 'mot', 'Area ventrale del telencefalo, omologa a striato e setto.', [90, 264]]
  ] }
};
function palSvg(k, mode, sel) {
  const P = PAL[k], key = mode === 'fun' ? 4 : 3, col = id => (mode === 'fun' ? FUN : CLS)[id][1];
  const L = [`<path d="${P.out}" class="ev-out"/>`];
  P.r.forEach(r => L.push(`<path d="${r[2]}" fill="${col(r[key])}" class="ev-reg${r[0] === sel ? ' on' : ''}" data-reg="${r[0]}" tabindex="0" role="button" aria-label="${H(r[1])}"/>`));
  L.push(`<path d="${P.ven}" class="${k === 'tele' ? 'ev-tela' : k === 'ucc' ? 'ev-venl' : 'ev-ven'}"/>`);
  P.r.forEach(r => L.push(`<text x="${r[6][0]}" y="${r[6][1]}" text-anchor="middle" class="lb">${H(r[1].split(' (')[0])}</text>`));
  L.push(`<path d="M${k === 'tele' ? 70 : 52},20 V290" class="ev-mid"/><text x="56" y="298" class="ttl" style="font-size:11px">linea mediana</text>`);
  if (k === 'tele') L.push(`<text x="226" y="14" text-anchor="middle" class="ttl" style="font-size:11px">tela coroidea: il ventricolo è un velo sopra il pallio</text>`);
  return `<svg viewBox="0 0 460 306" class="asvg ev-pal" role="group" aria-label="Sezione frontale del telencefalo: ${H(P.n)}">${L.join('')}</svg>`;
}
function vPallio() {
  const k = def('pal', 'ucc'), m = def('palm', 'cls');
  return `<section class="card sg-box"><h2>Il pallio: chi corrisponde a chi?</h2>
    <p>Sezioni frontali schematiche di un emisfero, con la linea mediana a sinistra. Colora le regioni secondo l'<b>ipotesi classica</b> di omologia oppure secondo la <b>funzione</b> misurata con esperimenti di lesione e connessioni: dove i colori non coincidono, l'omologia è discussa. ${cap(1)} ${cap(2)} ${cap(3)}</p>
    ${pills('palK', Object.entries(PAL).map(([id, p]) => [id, p.n.split(' (')[0]]), k, 'pk')}
    ${pills('palM', [['cls', 'Colori: ipotesi classica'], ['fun', 'Colori: funzione']], m, 'pm')}
    <div class="ev-two"><div id="palSvg"></div><div><div id="palLeg" class="ev-legl"></div><div class="sg-card" id="palTxt" aria-live="polite"></div></div></div>
    <div class="sg-body">
      <div class="sg-card"><h3>Evaginazione ed eversione</h3><svg viewBox="0 0 300 120" class="asvg" role="img" aria-label="Evaginazione a sinistra, eversione a destra"><path d="M30,100 Q20,30 75,24 Q130,30 120,100 Z" fill="#9db8f5"/><ellipse cx="62" cy="62" rx="12" ry="26" fill="var(--card)"/><ellipse cx="88" cy="62" rx="12" ry="26" fill="var(--card)"/><path d="M180,96 Q170,50 200,40 Q230,58 240,40 Q272,50 262,96 Z" fill="#8ce99a"/><path d="M176,44 Q221,8 266,44" fill="none" stroke="var(--mut)" stroke-dasharray="4 3"/><text x="75" y="116" text-anchor="middle" class="lb">evaginazione</text><text x="221" y="116" text-anchor="middle" class="lb">eversione</text></svg>
        <p>Nei sarcopterigi (e quindi in tutti i tetrapodi) il lume del tubo neurale si allarga in due ventricoli laterali: evaginazione. Nei pesci a pinne raggiate il tetto si allunga verso l'esterno e copre il pallio come un velo, senza ventricoli laterali: eversione. Secondo la teoria classica il pallio dei teleostei sarebbe quindi «rovesciato» rispetto al nostro (cap. 1).</p></div>
      <div class="sg-card"><h3>Le quattro suddivisioni</h3><p>Holmgren (1922-1925) riconobbe tre parti del pallio: ippocampale, generale e piriforme, oggi chiamate pallio mediale, dorsale e laterale. Più tardi si è aggiunto il pallio ventrale, definito dall'assenza (o scarsità) del fattore di trascrizione Emx1 (Puelles 2000). Le quattro parti sono considerate il «morfotipo» del vertebrato ancestrale (cap. 1).</p></div>
      <div class="sg-card"><h3>Perché il libro dubita</h3><p>Il pallio ventrale non ha un marcatore comune a tutti i gruppi; l'espressione di Emx1 è un gradiente; nel pesce zebra conta di più emx3, perso in molti tetrapodi. Il nidopallio funziona come una corteccia ma è povero di Emx1. Gli autori propongono che non esistano confini fissi: qualunque parte del pallio potrebbe evolvere proprietà da ippocampo, corteccia, piriforme o amigdala (cap. 1).</p></div>
      <div class="sg-card"><h3>Corteccia a strati e nuclei</h3><p>La neocorteccia è a strati, il pallio degli uccelli è organizzato in nuclei; eppure le connessioni (input sensoriali dal talamo, aree associative, area esecutiva) sono simili. Corvidi e pappagalli risolvono compiti da primate senza una corteccia a sei strati (cap. 1, 2).</p></div>
    </div></section>`;
}
function bPallio() {
  const upd = () => {
    const k = ST.pal, m = ST.palm, P = PAL[k]; let s = ST.palr && P.r.find(r => r[0] === ST.palr); if (!s) s = P.r[0];
    $('palSvg').innerHTML = palSvg(k, m, s[0]);
    press('palK', 'pk', k); press('palM', 'pm', m);
    const used = [...new Set(P.r.map(r => r[m === 'fun' ? 4 : 3]))], D = m === 'fun' ? FUN : CLS;
    $('palLeg').innerHTML = used.map(c => `<span><i class="ev-dot" style="background:${D[c][1]}"></i>${H(D[c][0])}</span>`).join('');
    $('palTxt').innerHTML = `<h3>${H(s[1])}</h3><p class="small"><b>Ipotesi classica:</b> ${H(CLS[s[3]][0])}. <b>Funzione:</b> ${H(FUN[s[4]][0])}.</p><p>${H(s[5])}</p>`;
  };
  const host = $('evBody');
  const pick = e => {
    const a = e.target.closest('[data-pk]'), b = e.target.closest('[data-pm]'), r = e.target.closest('[data-reg]');
    if (a) { ST.pal = a.dataset.pk; ST.palr = null; } else if (b) ST.palm = b.dataset.pm; else if (r) ST.palr = r.dataset.reg; else return;
    save(); upd();
  };
  host.onclick = pick;
  host.onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('[data-reg]')) { e.preventDefault(); pick(e); } };
  upd();
}

/* =====================================================================
   3. SVILUPPO
   ===================================================================== */
const VES = {
  tre: [['Prosencefalo', '#9db8f5', 40, 190], ['Mesencefalo', '#ee8a6a', 190, 280], ['Rombencefalo', '#d9b892', 280, 470]],
  cinque: [['Telencefalo', '#9db8f5', 40, 120], ['Diencefalo', '#b5c8f8', 120, 190], ['Mesencefalo', '#ee8a6a', 190, 280], ['Metencefalo', '#c7adf3', 280, 360], ['Mielencefalo', '#d9b892', 360, 470]],
  proso: [['Prosencefalo secondario (telencefalo + ipotalamo)', '#9db8f5', 40, 120, 'Pros. sec.'], ['p3 pretalamo', '#cfdcfb', 120, 143], ['p2 talamo', '#b5c8f8', 143, 167], ['p1 pretetto', '#a5b8f0', 167, 190], ['Mesencefalo', '#ee8a6a', 190, 280], ['r1 (cervelletto)', '#c7adf3', 280, 312], ['r2-r8', '#d9b892', 312, 470]]
};
const VES_TXT = {
  Telencefalo: 'Pallio (dorsale) e subpallio (ventrale). Dà il cervello: corteccia, ippocampo, gangli della base.',
  Diencefalo: 'Talamo dorsale e ipotalamo nel modello classico «a colonne».',
  Mesencefalo: 'Tetto (tetto ottico, nei mammiferi collicolo superiore), torus semicircularis (collicolo inferiore) e tegmento.',
  Metencefalo: 'Cervelletto e ponte.',
  Mielencefalo: 'Bulbo (midollo allungato), che continua nel midollo spinale.',
  Prosencefalo: 'Si divide in telencefalo e diencefalo.',
  Rombencefalo: 'Si divide in metencefalo e mielencefalo; durante lo sviluppo è segmentato in rombomeri.',
  'Prosencefalo secondario (telencefalo + ipotalamo)': 'Nel modello prosomerico (Puelles e Rubenstein) l\'ipotalamo non è sotto il talamo ma è la parte ventrale del prosencefalo secondario, la più rostrale del tubo neurale. Nel pesce zebra si aggiunge una terza unità, la regione del recesso ottico, con le cellule neuroendocrine Otp (Affaticati 2015).',
  'p3 pretalamo': 'Il «talamo ventrale» dei vecchi testi.', 'p2 talamo': 'Il talamo dorsale: negli amnioti è enorme e spinge il p3 in basso.', 'p1 pretetto': 'Confine con il mesencefalo.',
  'r1 (cervelletto)': 'Il cervelletto è un rigonfiamento del tetto del primo rombomero.', 'r2-r8': 'Rombomeri: segmenti ben visibili, con i nuclei dei nervi cranici disposti in ordine.'
};
const ORG = [
  ['IsO', 'Organizzatore istmico', 'FGF8 e Wnt', 190, 'Segna il confine tra mesencefalo e rombencefalo; la sua posizione dipende da Otx (davanti) e Gbx (dietro).'],
  ['ZLI', 'Zona limitans intrathalamica', 'Shh', 143, 'Tra talamo e pretalamo; posizionata da Fezf2 e Irx.'],
  ['ANR', 'Cresta neurale anteriore', 'Fgf8 e antagonisti di Wnt', 40, 'All\'estremità rostrale: organizza il telencefalo.']
];
function tubeSvg(mode, sel) {
  const V = VES[mode], L = [];
  V.forEach(([n, c, a, b]) => L.push(`<path d="M${a},50 H${b} V130 H${a} Z" fill="${c}" class="ev-ves${n === sel ? ' on' : ''}" data-ves="${H(n)}" tabindex="0" role="button" aria-label="${H(n)}"/>`));
  L.push('<path d="M40,50 H470 M40,130 H470" class="ev-tube"/><path d="M40,90 H470" class="ev-sulc"/>');
  L.push('<text x="476" y="74" class="lb">placca alare (BMP dal tetto)</text><text x="476" y="118" class="lb">placca basale (Shh dal pavimento)</text>');
  ORG.forEach(([k, n, m, x]) => L.push(`<g class="ev-org" data-org="${k}" tabindex="0" role="button" aria-label="${H(n)}"><circle cx="${x}" cy="40" r="9"/><text x="${x}" y="22" text-anchor="middle" class="lb">${k}</text></g>`));
  L.push(`<text x="40" y="150" class="lb" style="font-size:11.5px">${ORG.map(o => o[0] + ': ' + H(o[2])).join('  ·  ')}</text>`);
  V.forEach(([n, , a, b, sh]) => { if (b - a > 40) L.push(`<text x="${(a + b) / 2}" y="94" text-anchor="middle" class="lb" style="font-size:11.5px">${H(sh || n.split(' (')[0])}</text>`); });
  return `<svg viewBox="0 0 690 160" class="asvg" role="group" aria-label="Tubo neurale in vista laterale, rostrale a sinistra">${L.join('')}</svg>`;
}
function vSvil() {
  const m = def('ves', 'cinque');
  return `<section class="card sg-box"><h2>Dal tubo neurale alle vescicole</h2>
    <p>In tutti i vertebrati l'encefalo nasce da un tubo neurale. Le molecole segnale (morfogeni) danno gli assi: BMP dal tetto rende dorsale la placca alare, Shh dal pavimento rende ventrale la placca basale. Organizzatori secondari rifiniscono il disegno lungo l'asse. Tocca vescicole e organizzatori. ${cap(1)}</p>
    ${pills('vesM', [['tre', '3 vescicole primarie'], ['cinque', '5 vescicole secondarie'], ['proso', 'Modello prosomerico']], m, 'vm')}
    <div id="vesSvg"></div><div class="sg-card" id="vesTxt" aria-live="polite"></div></section>
  <section class="card sg-box"><h2>«Tardi è grande»: i tempi dello sviluppo</h2>
    <p>L'ordine in cui nascono i tipi di neuroni è conservato in tutti i mammiferi; cambia la durata. Ciò che nasce per ultimo diventa sproporzionatamente numeroso quando lo sviluppo si allunga (Finlay & Darlington 1995). Neocorteccia e cervelletto hanno una neurogenesi lunga; talamo e bulbo corta. ${cap(4)}</p>
    <label class="im-sl">Durata della neurogenesi rispetto a un roditore: <b id="lelV"></b><input type="range" id="lel" min="1" max="4" step="0.1"></label>
    <div id="lelSvg"></div>
    <p class="small mut">Modello illustrativo in unità arbitrarie: ogni ciclo in più raddoppia i progenitori, e le popolazioni che nascono tardi ne accumulano di più. Serve a capire la direzione dell'effetto, non i numeri. I dati veri sono qui sotto.</p>
    <div class="sg-body">
      <div class="sg-card"><h3>Corteccia: dall'interno all'esterno</h3><p>Nella V1 del macaco gli strati profondi nascono tra il 40° e il 60° giorno embrionale, lo strato IV tra il 60° e l'80°, gli strati superficiali tra l'85° e il 90° (Rakic). Gli strati superficiali (II-IV, connessioni tra aree corticali) crescono più dei profondi (V-VI, verso il midollo e il tronco) quando l'encefalo è più grande. Questo schema non esiste nel pallio di rettili e uccelli (cap. 4).</p></div>
      <div class="sg-card"><h3>Cervelletto: dall'esterno all'interno</h3><p>Nel macaco le cellule di Purkinje nascono in circa 5 giorni, i granuli per oltre 140, anche dopo la nascita. Il rapporto granuli/Purkinje è sotto 500 nel ratto e circa 3500 nell'uomo. Lo stesso schema c'è in pollo e quaglia (cap. 4).</p></div>
      <div class="sg-card"><h3>Ritardi selettivi</h3><p>Specie notturne lontane tra loro (gatto, scimmia notturna) ritardano la neurogenesi della retina e hanno più bastoncelli, che nascono tardi. Pappagalli e passeriformi ritardano la neurogenesi del telencefalo rispetto ai galliformi. I primati ritardano quella della neocorteccia rispetto ai roditori (Workman 2013) (cap. 4).</p></div>
      <div class="sg-card"><h3>Il messaggio</h3><p>Più l'encefalo è grande, più i neuroni si connettono dentro la propria regione (corteccia con corteccia, granuli con Purkinje). Un ritardo che riguarda tutto l'encefalo dà un'evoluzione «concertata»; un ritardo solo in una regione dà un'evoluzione «a mosaico» (cap. 4).</p></div>
    </div></section>`;
}
function lelSvg(D) {
  /* modello: popolazione nata alla frazione t del periodo di neurogenesi ∝ 2^(g·D·t); normalizzato al roditore (D = 1) */
  const g = 2.2, rel = t => Math.pow(2, g * (D - 1) * t);
  const rows = [['Strati profondi V-VI (nascono prima)', 0.25, '#9db8f5'], ['Strati superficiali II-IV (nascono dopo)', 0.85, '#8ce99a'], ['Cellule di Purkinje (prima)', 0.1, '#c7adf3'], ['Granuli del cervelletto (dopo)', 1, '#ffd43b']];
  const vals = rows.map(r => rel(r[1])), mx = Math.max(...vals), W = 320;
  return `<svg viewBox="0 0 620 ${rows.length * 40 + 20}" class="asvg" role="img" aria-label="Crescita relativa delle popolazioni di neuroni">${rows.map((r, i) => {
    const w = Math.max(3, vals[i] / mx * W), y = 14 + i * 40;
    return `<text x="8" y="${y + 17}" class="lb">${H(r[0])}</text><rect x="240" y="${y + 4}" width="${w.toFixed(1)}" height="18" rx="4" fill="${r[2]}"/><text x="${246 + w}" y="${y + 18}" class="lb">× ${vals[i] < 10 ? vals[i].toFixed(1).replace('.', ',') : Math.round(vals[i])}</text>`;
  }).join('')}</svg>`;
}
function bSvil() {
  const upd = () => {
    const m = ST.ves, V = VES[m]; let s = ST.vsel && V.find(v => v[0] === ST.vsel); if (!s) s = V[0];
    press('vesM', 'vm', m); $('vesSvg').innerHTML = tubeSvg(m, s[0]);
    const o = ST.osel && ORG.find(x => x[0] === ST.osel);
    $('vesTxt').innerHTML = o ? `<h3>${H(o[1])} (${o[0]})</h3><p>Secerne ${H(o[2])}. ${H(o[4])}</p>` : `<h3>${H(s[0])}</h3><p>${H(VES_TXT[s[0]] || '')}</p>`;
  };
  const lel = () => { const D = +def('lel', 2.5); $('lel').value = D; $('lelV').textContent = '× ' + fmt(D.toFixed(1)); $('lelSvg').innerHTML = lelSvg(D); };
  const host = $('evBody');
  const pick = e => {
    const a = e.target.closest('[data-vm]'), v = e.target.closest('[data-ves]'), o = e.target.closest('[data-org]');
    if (a) { ST.ves = a.dataset.vm; ST.vsel = null; ST.osel = null; } else if (v) { ST.vsel = v.dataset.ves; ST.osel = null; } else if (o) ST.osel = o.dataset.org; else return;
    save(); upd();
  };
  host.onclick = pick;
  host.onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('[data-ves],[data-org]')) { e.preventDefault(); pick(e); } };
  $('lel').oninput = () => { ST.lel = +$('lel').value; save(); lel(); };
  upd(); lel();
}

/* =====================================================================
   4. TEMPI PROFONDI
   ===================================================================== */
/* [milioni di anni fa, testo, linea: v vertebrati, u uccelli, m mammiferi, h uomo, capitolo] */
const EVT = [
  [500, 'Separazione tra ciclostomi e gnatostomi (circa 500 milioni di anni fa)', 'v', 'Smith 2013'],
  [310, 'Primi amnioti (Carbonifero, oltre 300 milioni di anni fa): Hylonomus e Paleothyris, piccoli insettivori agili. Prima ondata di espansione del prosencefalo', 'u', '2'],
  [281, 'Diadectes (Permiano inferiore, 290-272): cervello piccolo e allungato, ancora da anfibio', 'u', '2'],
  [225, 'Primi dinosauri (Triassico superiore); antenati dei mammiferi (circa 224)', 'm', '2, 6'],
  [198, 'Inizia la miniaturizzazione nella linea degli uccelli: tetanuri di circa 163 kg', 'u', '2'],
  [170, 'Celurosauri e maniraptori: seconda ondata di espansione del cervello (dopo circa 180-160)', 'u', '2'],
  [165, 'Si separano i monotremi (165 secondo Kaas; 150 secondo Roth e Dicke)', 'm', '3, 6'],
  [150, 'Archaeopteryx: encefalo circa 3 volte quello di un rettile della stessa taglia', 'u', '2'],
  [140, 'Si separano marsupiali e placentati (130-150)', 'm', '3'],
  [100, 'I quattro superordini dei placentati; la linea dei primati si separa', 'm', '3'],
  [80, 'Ultimo antenato comune dei primati di oggi (80 o più; fossili da 55)', 'm', '3'],
  [66, 'Estinzione di fine Cretaceo. Gli uccelli moderni si diversificano in fretta (36 linee in 10-15 milioni di anni): terza e maggiore ondata di espansione del cervello', 'u', '2'],
  [60, 'Aplorini («naso secco»): linea di tarsi e scimmie', 'm', '3'],
  [28, 'Prime antropomorfe in Africa orientale (25-30)', 'h', '3'],
  [8, 'Si separa la linea dei gorilla (8 o più)', 'h', '3'],
  [6, 'Bipedismo nella linea umana; encefalo ancora 400-500 cm³', 'h', '3'],
  [2, 'L\'encefalo cresce: in Homo erectus è più del doppio di quello di un\'australopitecina. Cottura del cibo (1,5-2)', 'h', '3'],
  [0.2, 'Homo sapiens (circa 200.000 anni fa), encefalo di circa 1400 cm³', 'h', '3'],
  [0.1, 'Linguaggio sintattico (circa 100.000 anni fa), «amplificatore di intelligenza»', 'h', '6'],
  [0.005, 'Scrittura (circa 5000 anni fa)', 'h', '6']
];
const LN = { v: ['Vertebrati', 'var(--mut)'], u: ['Linea degli uccelli', 'var(--ev-s1)'], m: ['Linea dei mammiferi', 'var(--ev-s2)'], h: ['Primati e uomo', 'var(--ev-s3)'] };
const MINI = [['Tetanuri', 163, 198], ['Celurosauri', 27, 173], ['Maniraptori', 10, 170], ['Paraves', 3, 167.5], ['Avialae', 0.8, 163]];
function timeSvg(zoom, sel) {
  const T0 = zoom ? 10 : 520, W = 640, x = t => 30 + (1 - t / T0) * (W - 60), rows = { v: 0, u: 1, m: 2, h: 3 }, L = [];
  Object.entries(rows).forEach(([k, r]) => L.push(`<circle cx="12" cy="${32 + r * 34}" r="5" fill="${LN[k][1]}"/><text x="22" y="${36 + r * 34}" class="lb">${H(LN[k][0])}</text><path d="M30,${44 + r * 34} H${W - 30}" class="ev-axis2"/>`));
  const ticks = zoom ? [10, 8, 6, 4, 2, 0] : [500, 400, 300, 200, 100, 0];
  ticks.forEach(t => L.push(`<path d="M${x(t)},176 V182" class="ev-axis"/><text x="${x(t)}" y="196" text-anchor="middle" class="lb">${t}</text>`));
  L.push(`<path d="M30,176 H${W - 30}" class="ev-axis"/><text x="${W - 30}" y="212" text-anchor="end" class="ttl" style="font-size:11.5px">milioni di anni fa</text>`);
  EVT.forEach((e, i) => { if (e[0] > T0) return; const r = rows[e[2]], on = i === sel; L.push(`<circle cx="${x(e[0]).toFixed(1)}" cy="${44 + r * 34}" r="${on ? 9 : 7}" fill="${LN[e[2]][1]}" class="ev-evt${on ? ' on' : ''}" data-evt="${i}" tabindex="0" role="button" aria-label="${H(e[1])}"/>`); });
  return `<svg viewBox="0 0 ${W} 218" class="asvg" role="group" aria-label="Linea del tempo">${L.join('')}</svg>`;
}
function miniSvg() {
  const lg = v => Math.log10(v), x0 = 150, W = 380, a = lg(0.5), b = lg(200), X = v => x0 + (lg(v) - a) / (b - a) * W;
  const L = MINI.map(([n, kg, ma], i) => { const y = 14 + i * 34; return `<text x="8" y="${y + 16}" class="lb">${H(n)} <tspan class="mut">(${fmt(ma)})</tspan></text><rect x="${x0}" y="${y + 3}" width="${(X(kg) - x0).toFixed(1)}" height="18" rx="4" fill="var(--ev-s1)"/><text x="${X(kg) + 6}" y="${y + 17}" class="lb">${fmt(kg)} kg</text>`; });
  [1, 10, 100].forEach(v => L.unshift(`<path d="M${X(v)},10 V${MINI.length * 34 + 12}" class="ev-grid"/><text x="${X(v)}" y="${MINI.length * 34 + 26}" text-anchor="middle" class="lb">${v} kg</text>`));
  return `<svg viewBox="0 0 600 ${MINI.length * 34 + 32}" class="asvg" role="img" aria-label="Massa corporea lungo la linea degli uccelli, scala logaritmica">${L.join('')}</svg>`;
}
function vTempo() {
  def('tz', 0); def('te', 11);
  return `<section class="card sg-box"><h2>Tempi profondi</h2>
    <p>Gli eventi principali del libro su un'unica linea del tempo. Tocca un punto. ${cap(2)} ${cap(3)} ${cap(6)}</p>
    ${pills('tZ', [['0', 'Ultimi 520 milioni di anni'], ['1', 'Ultimi 10 milioni di anni']], String(ST.tz), 'tz')}
    <div id="tSvg"></div><div class="sg-card" id="tTxt" aria-live="polite"></div>
    <h3>Dinosauri sempre più piccoli</h3>
    <p>Nella linea che porta agli uccelli il corpo si è ridotto da circa 163 kg a meno di 1 kg in circa 35 milioni di anni; negli altri dinosauri no. Animali più piccoli: metabolismo più alto, piume, occhi e cervello più grandi (Lee 2014, cap. 2). Tra parentesi, milioni di anni fa.</p>
    <div id="tMini">${miniSvg()}</div>
    <div class="sg-body">
      <div class="sg-card"><h3>Perché il cervello degli uccelli è cresciuto</h3><p>Prima ondata: vita sulla terra e più cure ai piccoli (fecondazione interna, meno uova). Seconda: predatori agili e corpo sempre più piccolo. Terza: volo battuto e endotermia. Il volo a lunga distanza ha bisogno di metabolismo aerobico; l'endotermia dà la resistenza e il tempo per corteggiamenti, cure parentali e comportamenti complessi. Gli pterosauri volavano ma senza un cervello grande (cap. 2).</p></div>
      <div class="sg-card"><h3>Come si studia un cervello estinto</h3><p>Con gli endocasti: calchi naturali o digitali (tomografia) della cavità cranica. Danno forma e volume, ma includono il liquor e non dicono quanti neuroni ci sono né come sono collegati (cap. 2; Balanoff 2013).</p></div>
      <div class="sg-card"><h3>Endotermia</h3><p>Solo uccelli e mammiferi regolano la temperatura dall'interno, e ci sono arrivati in modo indipendente. La prova nei fossili sono i turbinati nasali respiratori, che recuperano acqua e calore: assenti nei teropodi e in Archaeopteryx, presenti negli Ornithurae del Cretaceo (cap. 2).</p></div>
    </div></section>`;
}
function bTempo() {
  const upd = () => { press('tZ', 'tz', String(ST.tz)); $('tSvg').innerHTML = timeSvg(+ST.tz, ST.te); const e = EVT[ST.te]; $('tTxt').innerHTML = e ? `<h3>${e[0] >= 1 ? fmt(e[0]) + ' milioni di anni fa' : Math.round(e[0] * 1e6).toLocaleString('it-IT') + ' anni fa'}</h3><p>${H(e[1])}. <span class="mut small">${/^\d/.test(e[3]) ? 'Libro, cap. ' + e[3] : e[3]}</span></p>` : ''; };
  const host = $('evBody');
  const pick = e => { const z = e.target.closest('[data-tz]'), v = e.target.closest('[data-evt]'); if (z) { ST.tz = +z.dataset.tz; if (EVT[ST.te][0] > (ST.tz ? 10 : 520)) ST.te = 15; } else if (v) ST.te = +v.dataset.evt; else return; save(); upd(); };
  host.onclick = pick;
  host.onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('[data-evt]')) { e.preventDefault(); pick(e); } };
  upd();
}

/* =====================================================================
   5. MAMMIFERI E CORTECCIA
   ===================================================================== */
const MN = [
  ['m0', 'Primi mammiferi', 'Piccoli (come un ratto o meno), notturni, insettivori. Neocorteccia piccola che non copre il mesencefalo; bulbi olfattivi e corteccia piriforme grandi. Circa 20 aree: somatosensoriali (S1, S2, PV, RS, CS), forse gustativa, visive (V1, V2, prostriata, temporale), prefrontali mediale e orbitale, cingolo, retrospleniale. Niente corteccia motoria, niente corpo calloso. Adattamenti: udito ad alte frequenze, vibrisse, olfatto dominante.'],
  ['m1', 'Placentati', 'La placenta allunga lo sviluppo prenatale del cervello. Due novità: il corpo calloso (prima affianca, poi sostituisce la commissura anteriore) e la corteccia motoria primaria con una premotoria. Nei monotremi e nei marsupiali i movimenti dipendono dalla corteccia somatosensoriale.'],
  ['m2', 'Primi primati', 'Mani prensili con unghie, occhi frontali, predazione visiva sui rami. 40-50 aree. Nuove aree visive (V3, DL/V4, DM, MT e aree vicine); V1 con «blob»; collicolo superiore che rappresenta l\'emicampo con entrambi gli occhi; genicolato con strati M, P e K. Parietale posteriore grande con circa otto «domini» di movimenti complessi (afferrare, portare alla bocca, difendersi) collegati a domini della corteccia motoria. Corteccia prefrontale granulare: innovazione dei primati.'],
  ['m3', 'Scimmie (antropoidi)', 'Diurne e sociali: si espande la via ventrale per riconoscere oggetti e facce; l\'80% delle cellule gangliari retiniche va agli strati parvocellulari, circa il 10% ai magnocellulari. Visione a tre colori evoluta in modo indipendente nel Vecchio e nel Nuovo Mondo. Il macaco ha circa 140 aree (forse una sottostima).'],
  ['m4', 'Antropomorfe e uomo', 'Antropomorfe da 25-30 milioni di anni fa. Bipedismo circa 6 milioni di anni fa, senza crescita dell\'encefalo fino a circa 2 milioni di anni fa; poi da 400 a circa 1400 cm³. Neocorteccia: circa 80% dell\'encefalo, circa 16 miliardi di neuroni, probabilmente più di 200 aree (circa 4 volte i primi primati). Più specializzazione dei due emisferi; lo scimpanzé è già destrimane e asimmetrico.']
];
const AREAS = [['Primi mammiferi', 20, 'circa 20'], ['Primi primati', 50, '40-50'], ['Uistitì (atlante)', 100, 'oltre 100'], ['Macaco', 140, 'circa 140'], ['Uomo', 200, 'oltre 200']];
function areasSvg() {
  const W = 380, X = v => 150 + v / 220 * W;
  return `<svg viewBox="0 0 600 ${AREAS.length * 34 + 24}" class="asvg" role="img" aria-label="Numero stimato di aree corticali">${AREAS.map(([n, a, b], i) => {
    const y = 10 + i * 34;
    return `<text x="8" y="${y + 17}" class="lb">${H(n)}</text><rect x="150" y="${y + 4}" width="${(X(a) - 150).toFixed(1)}" height="18" rx="4" fill="var(--ev-s2)"/><text x="${X(a) + 6}" y="${y + 18}" class="lb">${H(b)}</text>`;
  }).join('')}</svg>`;
}
function vMamm() {
  const s = def('mn', 'm0');
  return `<section class="card sg-box"><h2>Mammiferi: la corteccia si divide in più aree</h2>
    <p>Kaas segue una sola linea, dai primi mammiferi all'uomo. Tocca una tappa. ${cap(3)}</p>
    ${pills('mnP', MN.map(m => [m[0], m[1]]), s, 'mn')}
    <div class="sg-card" id="mnTxt" aria-live="polite"></div>
    <h3>Quante aree corticali?</h3><p>Stime del libro: più l'encefalo è grande, più la corteccia si divide in aree specializzate (parcellizzazione). Le stime dipendono dai criteri: per l'uistitì l'atlante ne conta poco più di 100, forse troppe.</p>
    <div id="mnAreas">${areasSvg()}</div>
    <div class="sg-body">
      <div class="sg-card"><h3>Più neuroni, non solo più volume</h3><p>Nei primati la densità dei neuroni resta alta anche quando l'encefalo cresce, negli altri mammiferi cala. L'elefante ha un encefalo circa 3 volte il nostro ma 5,6 miliardi di neuroni corticali contro i nostri 16: la maggior parte dei suoi neuroni sta nel cervelletto (cap. 3; Herculano-Houzel 2014).</p></div>
      <div class="sg-card"><h3>Sostanza grigia e bianca</h3><p>Nei primati la grigia cresce in proporzione all'encefalo; la bianca (assoni lunghi) cresce di più: dal 9% dell'uistitì pigmeo a circa il 35% dell'uomo. La corteccia nel suo insieme passa dal 40% dell'encefalo nel topo all'80% nell'uomo; il cervelletto resta al 10-15% (cap. 7).</p></div>
      <div class="sg-card"><h3>Perché la corteccia si ripiega</h3><p>Sopra i 3-4 cm³ di encefalo la corteccia cresce quasi solo in superficie, non in spessore: deve piegarsi. La crescita avviene aggiungendo colonne radiali (ipotesi dell'unità radiale di Rakic). Una proposta: a piegarla è la tensione delle fibre della sostanza bianca (cap. 7).</p></div>
      <div class="sg-card"><h3>Meno connessioni per neurone</h3><p>Se ogni neurone restasse collegato alla stessa frazione degli altri, gli assoni riempirebbero il cervello e rallenterebbero tutto. Negli encefali grandi ogni neurone parla con una frazione più piccola: più aree, reti «small-world» e lateralizzazione, come per il linguaggio (cap. 7).</p></div>
    </div></section>`;
}
function bMamm() {
  const upd = () => { press('mnP', 'mn', ST.mn); const m = MN.find(x => x[0] === ST.mn) || MN[0]; $('mnTxt').innerHTML = `<h3>${H(m[1])}</h3><p>${H(m[2])}</p>`; };
  $('evBody').onclick = e => { const b = e.target.closest('[data-mn]'); if (b) { ST.mn = b.dataset.mn; save(); upd(); } };
  upd();
}

/* =====================================================================
   6. DIMENSIONI, NEURONI, INTELLIGENZA (tabella 6.1 del libro)
   ===================================================================== */
/* [nome, gruppo, peso min, max (g), EQ min, max, neuroni corticali (milioni) Roth & Dicke, altra stima] */
const TB = [
  ['Capodoglio', 'gig', 8183, 8183, 0.45, 0.45, null, null], ['Elefante africano', 'gig', 4200, 7500, 1.3, 2.4, 11000, 5600],
  ['Orca', 'gig', 4779, 5059, 2.57, 5.55, null, null], ['Falsa orca', 'gig', 3650, 3650, 4.03, 4.03, 10500, null],
  ['Balenottera azzurra', 'gig', 3636, 3636, 0.21, 0.21, null, null], ['Uomo', 'pri', 1250, 1450, 7.4, 7.8, 15000, 16000],
  ['Tursiope', 'gig', 1350, 1350, 3.61, 5.3, 5800, null], ['Tricheco', 'alt', 1130, 1130, 1.2, 1.2, null, null],
  ['Cammello', 'alt', 520, 762, 0.6, 1.2, 1700, null], ['Bue', 'alt', 490, 490, 0.5, 0.8, null, null], ['Cavallo', 'alt', 510, 600, 0.9, 0.9, 1200, null],
  ['Gorilla', 'pri', 570, 570, 1.5, 1.8, 4300, 9000], ['Scimpanzé', 'pri', 430, 430, 2.2, 2.5, 6200, null], ['Tigre', 'alt', 279, 279, 0.78, 0.78, null, null],
  ['Leone', 'alt', 260, 260, 0.6, 0.6, null, null], ['Pecora', 'alt', 140, 140, 0.8, 0.8, null, null], ['Macaco rhesus', 'pri', 88, 88, 2.1, 2.1, 840, 1710],
  ['Gibbone', 'pri', 88, 105, 1.9, 2.7, null, null], ['Cebo dalla fronte bianca', 'pri', 57, 57, 4.8, 4.8, 720, 1140], ['Cane', 'alt', 64, 135, 0.7, 1.6, 160, null],
  ['Volpe', 'alt', 43, 53, 0.9, 1.6, null, null], ['Gatto', 'alt', 25, 37, 1, 1, 300, null], ['Scimmia scoiattolo', 'pri', 23, 23, 2.3, 2.3, 450, 1340],
  ['Coniglio', 'alt', 11, 11, 0.4, 0.4, null, null], ['Uistitì', 'pri', 7, 7, 1.7, 1.7, null, null], ['Opossum', 'alt', 7.6, 7.6, 0.2, 0.2, 27, null],
  ['Scoiattolo', 'alt', 7, 7, 1.1, 1.1, null, null], ['Riccio', 'alt', 3.3, 3.3, 0.3, 0.3, 24, null], ['Ratto', 'alt', 2, 2, 0.4, 0.4, 21, 31], ['Topo', 'alt', 0.3, 0.3, 0.5, 0.5, 5, 13.6]
];
const GRP = { pri: ['Primati', 'var(--ev-s1)'], gig: ['Cetacei ed elefante', 'var(--ev-s2)'], alt: ['Altri mammiferi', 'var(--ev-s3)'] };
const mid = (a, b) => Math.sqrt(a * b);
function scatSvg(y, sel) {
  const W = 620, Hh = 330, l = 58, r = 20, t = 16, b = 46, lg = Math.log10;
  const xA = lg(0.2), xB = lg(12000), X = v => l + (lg(v) - xA) / (xB - xA) * (W - l - r);
  const yr = y === 'eq' ? [0, 8.5] : [lg(3), lg(30000)], Y = v => (Hh - b) - ((y === 'eq' ? v : lg(v)) - yr[0]) / (yr[1] - yr[0]) * (Hh - b - t);
  const L = [];
  const yt = y === 'eq' ? [0, 2, 4, 6, 8] : [10, 100, 1000, 10000];
  yt.forEach(v => L.push(`<path d="M${l},${Y(v).toFixed(1)} H${W - r}" class="ev-grid"/><text x="${l - 6}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end" class="lb">${y === 'eq' ? v : v.toLocaleString('it-IT')}</text>`));
  [1, 10, 100, 1000, 10000].forEach(v => L.push(`<path d="M${X(v).toFixed(1)},${Hh - b} V${Hh - b + 5}" class="ev-axis"/><text x="${X(v).toFixed(1)}" y="${Hh - b + 18}" text-anchor="middle" class="lb">${v.toLocaleString('it-IT')} g</text>`));
  L.push(`<path d="M${l},${Hh - b} H${W - r}" class="ev-axis"/><text x="${(l + W - r) / 2}" y="${Hh - 6}" text-anchor="middle" class="ttl" style="font-size:12px">peso dell'encefalo (scala logaritmica)</text>`);
  L.push(`<text x="14" y="${(t + Hh - b) / 2}" transform="rotate(-90 14 ${(t + Hh - b) / 2})" text-anchor="middle" class="ttl" style="font-size:12px">${y === 'eq' ? 'quoziente di encefalizzazione (EQ)' : 'neuroni corticali, milioni (log)'}</text>`);
  if (y === 'eq') L.push(`<path d="M${l},${Y(1).toFixed(1)} H${W - r}" class="ev-ref"/>`);
  const LAB = y === 'eq'
    ? { 'Uomo': [-10, 4, 1], 'Elefante africano': [-9, -9, 1, 'Elefante'], 'Tursiope': [9, -4, 0], 'Scimpanzé': [-9, -6, 1], 'Capodoglio': [-9, -8, 1], 'Cebo dalla fronte bianca': [-9, -8, 1], 'Gorilla': [9, 5, 0], 'Topo': [0, -10, 2] }
    : { 'Uomo': [-10, 4, 1], 'Elefante africano': [-4, -10, 2, 'Elefante'], 'Tursiope': [9, 13, 0], 'Scimpanzé': [-9, -6, 1], 'Cebo dalla fronte bianca': [-9, -8, 1], 'Gorilla': [-9, 7, 1], 'Topo': [0, -10, 2] };
  TB.forEach((d, i) => {
    const v = y === 'eq' ? (d[4] + d[5]) / 2 : d[6]; if (v == null) return;
    const cx = X(mid(d[2], d[3])), cy = Y(v), on = i === sel;
    L.push(`<g class="ev-pt${on ? ' on' : ''}" data-pt="${i}" tabindex="0" role="button" aria-label="${H(d[0])}"><circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="14" fill="transparent"/><circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${on ? 7 : 5}" fill="${GRP[d[1]][1]}" class="ev-dotm"/></g>`);
    if (LAB[d[0]] || on) { const [dx, dy, an, nm] = LAB[d[0]] || [9, -8, cx > W - 150 ? 1 : 0]; L.push(`<text x="${(cx + dx).toFixed(1)}" y="${(cy + dy).toFixed(1)}" text-anchor="${['start', 'end', 'middle'][an]}" class="lb">${H(nm || d[0])}</text>`); }
  });
  return `<svg viewBox="0 0 ${W} ${Hh}" class="asvg ev-scat" role="group" aria-label="Encefalo e ${y === 'eq' ? 'quoziente di encefalizzazione' : 'neuroni corticali'} nei mammiferi">${L.join('')}</svg>`;
}
const PRED = {
  peso: ['Peso assoluto', d => mid(d[2], d[3]), 'In cima capodoglio, elefante e orca: il peso assoluto non mette i primati davanti. Funziona al più dentro un ordine (carnivori, artiodattili), non tra ordini (cap. 6).'],
  eq: ['Quoziente di encefalizzazione (EQ)', d => (d[4] + d[5]) / 2, 'L\'uomo è primo, ma il cebo (4,8) e i delfini superano scimpanzé (2,2-2,5) e gorilla (1,5-1,8), che sono più capaci in quasi tutti i test. Neanche l\'EQ toglie le incongruenze (cap. 6).'],
  neu: ['Neuroni corticali', d => d[6], 'L\'ordine migliora: carnivori sopra ungulati, primati in ordine. Resta il paradosso: elefante e cetacei hanno miliardi di neuroni corticali come le grandi scimmie ma un\'intelligenza più modesta (cap. 6).']
};
function vScala() {
  def('sy', 'eq'); def('sp', 5); def('pr', 'neu');
  return `<section class="card sg-box"><h2>Dimensioni, neuroni e intelligenza</h2>
    <p>Dati della tabella 6.1 del libro (pesi di Haug, Jerison e Russel; EQ rispetto al gatto; neuroni corticali stimati da Roth e Dicke, con le stime di Herculano-Houzel quando diverse). Tocca un punto. ${cap(6)}</p>
    ${pills('sY', [['eq', 'Asse verticale: EQ'], ['neu', 'Asse verticale: neuroni corticali']], ST.sy, 'sy')}
    <div class="ev-legl">${Object.values(GRP).map(g => `<span><i class="ev-dot" style="background:${g[1]}"></i>${H(g[0])}</span>`).join('')}<span class="mut" id="sRefL">Linea tratteggiata: EQ 1, encefalo come previsto per la taglia (riferimento: il gatto)</span></div>
    <div id="sSvg" class="ev-viz"></div><div class="sg-card" id="sTxt" aria-live="polite"></div>
    <details><summary>Tabella dei dati</summary><div class="ev-tw"><table class="ev-tab"><thead><tr><th>Specie</th><th>Encefalo (g)</th><th>EQ</th><th>Neuroni corticali (milioni)</th></tr></thead><tbody>${TB.map(d => `<tr><td>${H(d[0])}</td><td>${d[2] === d[3] ? fmt(d[2]) : fmt(d[2]) + '-' + fmt(d[3])}</td><td>${d[4] === d[5] ? fmt(d[4]) : fmt(d[4]) + '-' + fmt(d[5])}</td><td>${d[6] == null ? '' : d[6].toLocaleString('it-IT') + (d[7] ? ' (altra stima ' + d[7].toLocaleString('it-IT') + ')' : '')}</td></tr>`).join('')}</tbody></table></div>
      <p class="small mut">Per il tursiope il libro riporta l'intervallo con un refuso: usiamo 1350 g.</p></details>
    <h3>Quale misura spiega meglio l'intelligenza?</h3>
    ${pills('sP', Object.entries(PRED).map(([k, p]) => [k, p[0]]), ST.pr, 'pr')}
    <div class="ev-two"><ol class="ev-rank" id="sRank"></ol><div class="sg-card" id="sPtxt" aria-live="polite"></div></div>
    <div class="sg-body">
      <div class="sg-card"><h3>Allometria negativa</h3><p>L'encefalo cresce meno del corpo: dal 10-12% del peso corporeo nei toporagni al 2% circa nell'uomo, fino a meno dello 0,005% nella balenottera azzurra. Per questo il peso relativo dà una classifica quasi rovesciata (cap. 6).</p></div>
      <div class="sg-card"><h3>Densità e velocità</h3><p>Neuroni per mm³ di corteccia: 75.000 in microcebo e uistitì, 25-30.000 in gorilla e uomo, 6-7000 in balene ed elefanti (Haug). La mielina è più spessa nei primati e più sottile in elefanti e cetacei. La capacità di elaborare informazione dipende da numero di neuroni, distanza tra loro e velocità di conduzione: qui i primati eccellono (cap. 6).</p></div>
      <div class="sg-card"><h3>Superficie e spessore</h3><p>Superficie corticale (due emisferi): toporagno 0,8 cm² o meno, ratto 6, gatto 83, uomo circa 2400, elefante 6300, grandi cetacei fino a 7400. Lo spessore cresce poco: 0,4 mm nel topo, 2-4 mm in uomo e antropomorfe, 1,2-1,8 mm nei cetacei, 1,9 mm nell'elefante (cap. 6).</p></div>
      <div class="sg-card"><h3>Uccelli: piccoli ma densi</h3><p>Il pallio di pappagalli e corvidi ha più neuroni di quello di primati con un cervello della stessa massa (Olkowicz 2016). Un cervello piccolo non è per forza un cervello con poca capacità (cap. 2, 5).</p></div>
    </div></section>`;
}
function bScala() {
  const upd = () => {
    press('sY', 'sy', ST.sy); press('sP', 'pr', ST.pr); $('sRefL').hidden = ST.sy !== 'eq';
    $('sSvg').innerHTML = scatSvg(ST.sy, ST.sp);
    const d = TB[ST.sp];
    $('sTxt').innerHTML = d ? `<h3>${H(d[0])} <span class="small mut">${H(GRP[d[1]][0])}</span></h3><p>Encefalo ${d[2] === d[3] ? fmt(d[2]) : fmt(d[2]) + '-' + fmt(d[3])} g · EQ ${d[4] === d[5] ? fmt(d[4]) : fmt(d[4]) + '-' + fmt(d[5])}${d[6] != null ? ` · neuroni corticali ${d[6].toLocaleString('it-IT')} milioni${d[7] ? ` (altra stima: ${d[7].toLocaleString('it-IT')})` : ''}` : ' · neuroni corticali non riportati nella tabella'}.</p>` : '';
    const P = PRED[ST.pr], rk = TB.filter(x => P[1](x) != null).sort((a, b) => P[1](b) - P[1](a)).slice(0, 8);
    $('sRank').innerHTML = rk.map(x => `<li><i class="ev-dot" style="background:${GRP[x[1]][1]}"></i>${H(x[0])} <span class="mut small">${ST.pr === 'peso' ? fmt(Math.round(P[1](x))) + ' g' : ST.pr === 'eq' ? fmt(P[1](x).toFixed(2)) : P[1](x).toLocaleString('it-IT') + ' M'}</span></li>`).join('');
    $('sPtxt').innerHTML = `<p>${H(P[2])}</p>${ST.pr === 'neu' ? '<p class="small"><b>La risposta del libro:</b> conviene unire il numero di neuroni corticali con la loro densità e la velocità di conduzione (capacità di elaborare informazione). Così si spiega anche perché un cebo, con poco più di un miliardo di neuroni corticali, in alcuni test vale uno scimpanzé.</p>' : ''}`;
  };
  const host = $('evBody');
  const pick = e => { const a = e.target.closest('[data-sy]'), b = e.target.closest('[data-pt]'), c = e.target.closest('[data-pr]'); if (a) ST.sy = a.dataset.sy; else if (b) ST.sp = +b.dataset.pt; else if (c) ST.pr = c.dataset.pr; else return; save(); upd(); };
  host.onclick = pick;
  host.onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('[data-pt]')) { e.preventDefault(); pick(e); } };
  upd();
}

/* =====================================================================
   7. COGNIZIONE
   ===================================================================== */
/* capacità × gruppi: 2 dimostrata, 1 incerta o limitata, 0 non dimostrata o non studiata */
const CG = ['Grandi scimmie', 'Scimmie', 'Delfini', 'Elefanti', 'Cani e lupi', 'Roditori', 'Corvidi e pappagalli', 'Pesci'];
const AB = [
  ['strum', 'Uso di strumenti', [2, 1, 1, 1, 1, 1, 2, 1], 'Scimpanzé e corvidi li costruiscono abitualmente. Lontre marine (sasso sul petto), manguste (incudini), degu addestrati con un rastrello, delfini con spugne; elefanti con bastoni ma poca comprensione del meccanismo (cap. 6). Macachi giapponesi e uistitì imparano con l\'addestramento, i macachi in poche settimane (cap. 8). Labridi: comportamento simile (cap. 1). Negli uccelli i veri utilizzatori hanno un nidopallio più grande e un cervelletto più ripiegato (cap. 5).'],
  ['corde', 'Tirare la corda giusta', [2, 2, 0, 1, 1, 0, 1, 0], 'Scimmie, antropomorfe e bambini dai 3,5 anni riescono nella versione standard; con le parti utili coperte solo i bambini dai 5,5 anni. Cani: riescono solo se la vicinanza non inganna. Elefanti: per prove ed errori. Il corvo della Nuova Caledonia sbaglia se non vede la corda: condizionamento più che comprensione (cap. 6).'],
  ['specchio', 'Riconoscersi allo specchio', [2, 0, 1, 1, 0, 0, 1, 0], 'Scimpanzé (Gallup 1970), oranghi, bonobo e, con fatica, un gorilla; spesso meno della metà degli individui. Tursiopi (Reiss e Marino 2001); un elefante su tre; la gazza (Prior 2008). Diverso dall\'usare lo specchio per trovare oggetti, che riesce a macachi, cercocebi e maiali (cap. 6).'],
  ['sguardo', 'Seguire lo sguardo', [2, 2, 0, 0, 2, 0, 0, 0], 'Lemuri, macachi, cebi, atele, uistitì; le antropomorfe seguono lo sguardo anche dietro una barriera. Cani; lupi allevati a mano: dipende molto dall\'addestramento con l\'uomo (cap. 6). Bonobo guardano di più gli occhi, scimpanzé bocca e oggetti (cap. 9).'],
  ['imit', 'Imitazione', [2, 2, 2, 1, 1, 1, 0, 0], 'I delfini imitano spontaneamente e a richiesta: i migliori tra i non umani. I lupi imitano un compagno che apre una scatola, i cani no. Topi e ratti imparano osservando (cap. 6).'],
  ['meta', 'Metacognizione', [2, 2, 2, 0, 0, 1, 0, 0], 'Compiti con stimoli sempre più difficili e la possibilità di «passare»: macachi, scimpanzé e delfini passano nei punti in cui esita anche l\'uomo; ratti in un compito di durata. I cebi falliscono (cap. 6).'],
  ['tom', 'Teoria della mente', [1, 1, 0, 0, 1, 0, 1, 0], 'Scimpanzé e macachi capiscono obiettivi, percezioni e conoscenze altrui ma non le false credenze; ghiandaie e corvi imperiali simili. Per cani e lupi le prove sono incerte (cap. 6).'],
  ['tempo', 'Viaggio mentale nel tempo', [2, 2, 0, 0, 0, 2, 2, 0], 'Memoria di cosa, dove e quando diffusa in uccelli e mammiferi. Attesa per una ricompensa migliore: ratti fino a 30 minuti, scimpanzé e oranghi 3-8 minuti, scimmie 15 (cap. 6).'],
  ['innov', 'Innovazione', [2, 2, 0, 0, 0, 0, 2, 1], 'Negli uccelli le specie che inventano nuovi modi di nutrirsi hanno encefalo e pallio (soprattutto mesopallio) più grandi (Lefebvre). Le innovazioni tecniche contano più delle altre (cap. 5).']
];
const SYM = ['–', '?', '✓'], SYMN = ['non dimostrata o poco studiata', 'incerta o limitata', 'dimostrata'];
function vCogn() {
  def('ca', 'specchio');
  return `<section class="card sg-box"><h2>Chi sa fare cosa</h2>
    <p>Sintesi dei capitoli sulla cognizione. «–» non vuol dire «incapace»: spesso il gruppo non è stato studiato. Tocca una riga. ${cap(5)} ${cap(6)}</p>
    <div class="ev-tw"><table class="ev-tab ev-mat"><thead><tr><th>Capacità</th>${CG.map(g => `<th>${H(g)}</th>`).join('')}</tr></thead><tbody>${AB.map(a => `<tr data-ab="${a[0]}" tabindex="0" role="button"><th>${H(a[1])}</th>${a[2].map((v, j) => `<td class="ev-c${v}" title="${H(CG[j] + ': ' + SYMN[v])}">${SYM[v]}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    <p class="small mut">✓ dimostrata · ? incerta o limitata · – non dimostrata o poco studiata. Le celle sono una nostra sintesi del testo.</p>
    <div class="sg-card" id="cTxt" aria-live="polite"></div>
    <div class="sg-body">
      <div class="sg-card"><h3>Cos'è l'intelligenza animale</h3><p>Flessibilità mentale o comportamentale: risolvere problemi dell'ambiente naturale e sociale trovando soluzioni che non fanno parte del repertorio abituale. Si distinguono intelligenza ecologica, sociale, generale e fisica (strumenti, problemi «tecnici») (cap. 6).</p></div>
      <div class="sg-card"><h3>Il guppy che diventa più bravo</h3><p>Selezionando per alcune generazioni guppy con encefalo grande o piccolo: le femmine con encefalo grande sono più brave a distinguere 2 da 4 oggetti, i maschi trovano la femmina nel labirinto quasi due volte più in fretta, le femmine sopravvivono il 15% in più al predatore (cap. 5). Lo stesso esperimento mostra il costo: intestino più piccolo e meno figli (Kotrschal 2013).</p></div>
      <div class="sg-card"><h3>Ipotesi del cuscinetto cognitivo</h3><p>Un cervello grande rende flessibili e protegge dai cambiamenti dell'ambiente: uccelli, rettili e anfibi con encefalo più grande attecchiscono meglio quando sono introdotti in un ambiente nuovo (Sol 2005, cap. 5).</p></div>
      <div class="sg-card"><h3>Ipotesi del cervello sociale</h3><p>Gruppi sociali complessi richiederebbero una neocorteccia più grande (Dunbar). Regge bene nei primati, molto meno altrove: nei ciclidi del Tanganica, nei Corvoidea e nei limicoli i risultati sono contrastanti (cap. 5).</p></div>
      <div class="sg-card"><h3>Ippocampo e spazio</h3><p>Lesioni dell'ippocampo danno deficit spaziali in uccelli, lucertole, tartarughe e teleostei. Ma il volume non basta: nelle cince del nord la memoria migliore va con più neuroni e più neurogenesi, non con un ippocampo più grande; la nocciolaia di Clark ha più neuroni e la memoria migliore tra i corvidi; i colibrì hanno l'ippocampo relativo più grande tra gli uccelli (cap. 5).</p></div>
      <div class="sg-card"><h3>Strumenti nel cervello</h3><p>Nel solco intraparietale del macaco i neuroni bimodali (tatto e vista della mano) allargano il campo visivo a tutto il rastrello quando l'animale lo usa (Iriki 1996). Dopo l'addestramento la sostanza grigia aumenta di oltre il 10% in SII, solco intraparietale e solco temporale superiore (cap. 8).</p></div>
      <div class="sg-card"><h3>Emozioni</h3><p>Nei primati la corteccia orbitofrontale granulare rappresenta il valore delle ricompense e in molte funzioni supera l'amigdala; nei roditori forse non ha un vero omologo e il valore è già nel nucleo del tratto solitario (cap. 12). Contagio emotivo in ratti, piccioni e topi; ratti che liberano un compagno intrappolato (cap. 13; Ben-Ami Bartal 2011).</p></div>
      <div class="sg-card"><h3>Voce e linguaggio</h3><p>Il canto costa, quindi è un segnale onesto di vigore. Nel passero del Bengala, forma domestica del munia, il canto è diventato più complesso (cap. 10). L'ipotesi dell'integrazione: il linguaggio unisce un sistema «lessicale» (le chiamate d'allarme dei cercopitechi verdi per leopardo, rapace e serpente) e un sistema «espressivo» (la struttura del canto degli uccelli) (cap. 11).</p></div>
    </div></section>`;
}
function bCogn() {
  const upd = () => { const a = AB.find(x => x[0] === ST.ca) || AB[0]; document.querySelectorAll('[data-ab]').forEach(r => r.classList.toggle('on', r.dataset.ab === a[0])); $('cTxt').innerHTML = `<h3>${H(a[1])}</h3><p>${H(a[3])}</p>`; };
  const host = $('evBody');
  const pick = e => { const r = e.target.closest('[data-ab]'); if (r) { ST.ca = r.dataset.ab; save(); upd(); } };
  host.onclick = pick; host.onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('[data-ab]')) { e.preventDefault(); pick(e); } };
  upd();
}

/* =====================================================================
   8. CONCETTI E DOMANDE D'ESAME
   ===================================================================== */
const CONC = [
  ['Evoluzione concertata', 'Le regioni dell\'encefalo crescono insieme, in proporzioni prevedibili dalla dimensione totale: un unico cambiamento nei tempi di sviluppo le allunga tutte. Lo mostrano le regolarità in 131 specie (Finlay & Darlington 1995; cap. 4, 7).'],
  ['Evoluzione a mosaico', 'Singole regioni cambiano in modo indipendente per pressioni specifiche: il lobo vagale del pesce rosso, il cervelletto dei mormiridi, il mesopallio del corvo della Nuova Caledonia (cap. 1, 5). Nel cervello coesistono: scala concertata con deviazioni a mosaico (cap. 7).'],
  ['Tardi è grande', 'Se lo sviluppo si allunga, le popolazioni che nascono per ultime crescono di più: strati corticali superficiali, granuli del cervelletto, bastoncelli nei notturni (cap. 4).'],
  ['Omologia e analogia', 'Omologia: stessa origine in un antenato comune (la neocorteccia e il Wulst derivano dal pallio dorsale). Analogia: funzione simile con origine diversa (NCL degli uccelli e prefrontale dei mammiferi) (cap. 1, 3).'],
  ['Conversione, segregazione, aggiunta', 'Una struttura può trasformarsi (la corteccia dorsale a uno strato diventa la neocorteccia a sei, cap. 3), dividersi in parti specializzate (parcellizzazione in nuove aree, cap. 3, 7) o comparire da zero (aree visive nuove dei primati, cap. 3). Spesso agiscono insieme.'],
  ['Parcellizzazione', 'Con più neuroni la corteccia si divide in più aree: circa 20 nei primi mammiferi, 40-50 nei primi primati, oltre 200 nell\'uomo. Le connessioni non possono crescere in proporzione: la rete diventa modulare e più locale (cap. 3, 7).'],
  ['Massa appropriata', 'La massa di tessuto che controlla una funzione è proporzionale all\'informazione da elaborare (Jerison 1973). Esempio: la rappresentazione corticale enorme del muso della talpa dal muso stellato (cap. 5).'],
  ['Quoziente di encefalizzazione', 'Rapporto tra l\'encefalo di una specie e quello atteso per il suo peso corporeo. Corregge l\'allometria, ma mette i delfini sopra gli scimpanzé (cap. 6).'],
  ['Costo del cervello', 'Un cervello grande costa energia e tempo di sviluppo. Nei guppy selezionati per encefalo grande l\'intestino si riduce e nascono meno figli (Kotrschal 2013, ipotesi del tessuto costoso). Nell\'uomo il costo è stato pagato con cibo cotto o lavorato, già 1,5-2 milioni di anni fa (cap. 3).'],
  ['Convergenza', 'Funzioni simili costruite più volte con circuiti diversi: endotermia in uccelli e mammiferi, visione a tre colori nelle scimmie del Vecchio e Nuovo Mondo, funzione esecutiva in NCL e prefrontale (cap. 1, 2, 3).']
];
const EXQ = [
  ['Elenca le 5 vescicole encefaliche secondarie', 'Telencefalo e diencefalo (dal prosencefalo), mesencefalo, metencefalo e mielencefalo (dal rombencefalo). Il telencefalo dà pallio e subpallio; il metencefalo cervelletto e ponte; il mielencefalo il bulbo (cap. 1).', 1],
  ['Quali processi evolutivi hanno fatto crescere il cervello?', 'Allungamento della neurogenesi (concertato) e ritardi selettivi in una regione (mosaico); aggiunta di colonne radiali e di nuove aree; ondate di espansione legate a nuove nicchie: amnioti sulla terra, predatori piccoli e agili, volo ed endotermia negli uccelli; placenta e sviluppo prenatale lungo nei mammiferi (cap. 2, 3, 4, 7).', 1],
  ['Che differenza c\'è tra intelligenza ecologica e fisica?', 'Ecologica: affrontare le sfide dell\'ambiente (trovare cibo, orientarsi). Fisica (Byrne e Bates 2011): uso e costruzione di strumenti e soluzione di problemi «tecnici», come la scatola-problema; per alcuni autori fa parte di quella ecologica (cap. 6).', 1],
  ['L\'intelligenza si può misurare e confrontare tra specie?', 'Solo in parte: i test verbali non si possono usare e sensi e comportamenti diversi impediscono di usare la stessa prova per tutti. Si usano indici (innovazioni, strumenti), compiti comuni (corde, specchio, metacognizione) e misure del cervello, ognuna con limiti: peso, EQ e neuroni corticali danno classifiche diverse (cap. 5, 6).', 1],
  ['Cos\'è la teoria della mente?', 'Capire intenzioni, conoscenze e credenze altrui per prevederne il comportamento (Premack e Woodruff 1978). Scimpanzé e macachi comprendono obiettivi, percezioni e conoscenze ma non le false credenze; prove simili in ghiandaie e corvi; incerte in cani e lupi (cap. 6).', 1],
  ['Cos\'è l\'evoluzione? Quali sono i processi principali?', 'Il libro non la definisce in generale: vedi le lezioni del corso. Nel libro: selezione naturale e sessuale, convergenza, duplicazione e perdita di geni (neofunzionalizzazione, sottofunzionalizzazione), cambiamenti nei tempi di sviluppo (cap. 1, 4, 10).', 0],
  ['Sinapomorfie dei vertebrati, stadio faringula, allostasi, nucleo soprachiasmatico', 'Non trattati nel libro: vedi le lezioni del corso.', 0]
];
function vConc() {
  return `<section class="card sg-box"><h2>Concetti da saper spiegare</h2><div class="sg-body">${CONC.map(c => `<div class="sg-card"><h3>${H(c[0])}</h3><p>${H(c[1])}</p></div>`).join('')}</div></section>
  <section class="card sg-box"><h2>Domande d'esame</h2><p>Le domande del file d'esame del corso: prova a rispondere, poi apri la traccia. Dove il libro non basta lo diciamo.</p>
    ${EXQ.map(q => `<details class="ev-q"><summary>${H(q[0])}${q[2] ? '' : ' <span class="ev ev-manuale">fuori dal libro</span>'}</summary><p>${H(q[1])}</p></details>`).join('')}</section>`;
}

/* ---------- quiz e flashcard ---------- */
const Q = [
  ['Il telencefalo dei teleostei si forma per…', ['evaginazione, con due ventricoli laterali', 'eversione, senza ventricoli laterali', 'fusione dei due emisferi'], 1, 'Nei pesci a pinne raggiate il tetto si allunga verso l\'esterno e copre il pallio come un velo (cap. 1).'],
  ['Quale struttura degli uccelli è omologa alla neocorteccia secondo Kaas?', ['Il Wulst', 'Lo striato', 'Il tetto ottico'], 0, 'Neocorteccia, corteccia dorsale dei rettili e Wulst derivano dal pallio dorsale (cap. 3).'],
  ['Il nidopallio degli uccelli è al centro di una controversia perché…', ['non ha neuroni', 'funziona come una corteccia ma è povero di Emx1, come il pallio ventrale', 'riceve solo input olfattivi'], 1, 'Funzione da pallio dorsale, espressione genica da pallio ventrale (cap. 1).'],
  ['Secondo Shimizu, il fattore più importante per la grande espansione del cervello negli uccelli moderni è…', ['la vita in acqua', 'l\'endotermia legata al volo a lunga distanza', 'la perdita dei denti'], 1, 'L\'endotermia dà resistenza e tempo per comportamenti complessi (cap. 2).'],
  ['Solo i mammiferi placentati hanno…', ['la neocorteccia', 'il corpo calloso e una corteccia motoria primaria', 'l\'ippocampo'], 1, 'Monotremi e marsupiali non hanno corpo calloso né M1 (cap. 3).'],
  ['«Tardi è grande» significa che, se la neurogenesi si allunga…', ['crescono di più le popolazioni nate per ultime', 'crescono di più le popolazioni nate per prime', 'tutte crescono uguale'], 0, 'Per questo crescono strati superficiali e granuli del cervelletto (cap. 4).'],
  ['Rapporto granuli/Purkinje nell\'uomo secondo il libro:', ['circa 50', 'circa 500', 'circa 3500'], 2, 'Nel ratto è sotto 500 (cap. 4).'],
  ['Quale misura mette i delfini sopra scimpanzé e gorilla?', ['Il quoziente di encefalizzazione', 'Il numero di neuroni corticali', 'Lo spessore della corteccia'], 0, 'Tursiope 3,6-5,3 contro scimpanzé 2,2-2,5 (cap. 6).'],
  ['Perché un elefante ha meno neuroni corticali dell\'uomo con un encefalo 3 volte più grande?', ['Densità neuronale bassa e molti neuroni nel cervelletto', 'Non ha corteccia', 'Ha neuroni più piccoli'], 0, 'Corteccia poco densa; la maggior parte dei neuroni nel cervelletto (cap. 3, 6).'],
  ['Nei teleostei gli input sensoriali arrivano al pallio soprattutto attraverso…', ['il talamo dorsale', 'il nucleo preglomerulare', 'il cervelletto'], 1, 'Una differenza importante dai tetrapodi (cap. 1).'],
  ['Le due duplicazioni del genoma (2R) sono avvenute…', ['solo nei mammiferi', 'prima della separazione tra ciclostomi e gnatostomi', 'solo nei teleostei'], 1, 'I teleostei ne hanno avuta una terza (cap. 1; Smith 2013).'],
  ['Quale animale non primate si riconosce allo specchio secondo il libro?', ['La gazza', 'Il maiale', 'Il cane'], 0, 'Il maiale usa lo specchio per trovare il cibo, ma non si riconosce (cap. 6; Prior 2008).']
];
const C = [
  ['What is the difference between evagination and eversion of the telencephalon?', 'Evagination (lobe-finned fish and tetrapods): the lumen expands into two lateral ventricles. Eversion (ray-finned fish): the roof elongates outward and covers the pallium as a thin membrane, with no lateral ventricles.'],
  ['What are the classical subdivisions of the vertebrate pallium?', 'Medial (hippocampal), dorsal (general) and lateral (piriform) pallium (Holmgren), plus the ventral pallium defined by low Emx1 expression (Puelles 2000).'],
  ['Which structures are homologous to the mammalian neocortex?', 'The dorsal cortex of reptiles and the Wulst (hyperpallium) of birds, all derived from the dorsal pallium.'],
  ['Why is the homology of the avian nidopallium debated?', 'It works like neocortex (DP-like connectivity and function) but lacks Emx1 expression, like the ventral pallium.'],
  ['What are the three pulses of brain expansion in the bird lineage?', 'Early amniotes (>300 Mya), coelurosaur/maniraptoran theropods (Mesozoic), and modern birds after 66 Mya, linked to powered flight and endothermy.'],
  ['What did early mammals\' neocortex look like?', 'Small, not covering the midbrain, about 20 areas, no motor cortex and no corpus callosum; large olfactory bulbs and piriform cortex.'],
  ['Which brain innovations are unique to placental mammals?', 'The corpus callosum and a primary motor cortex (M1) with premotor cortex.'],
  ['Which cortical features are primate innovations?', 'New visual areas (V3, MT, DM, DL/V4), granular prefrontal cortex, an enlarged posterior parietal cortex with action domains, M/P/K layers in the LGN.'],
  ['State the "late equals large" rule.', 'When neurogenesis is prolonged, cell populations born late become disproportionately numerous (upper cortical layers, cerebellar granule cells, rods in nocturnal species).'],
  ['Granule-to-Purkinje cell ratio in rat vs human?', 'Less than 500 in rats, about 3500 in humans.'],
  ['Concerted vs mosaic brain evolution?', 'Concerted: regions scale together with total brain size via shared developmental timing. Mosaic: single regions change independently under specific pressures. They coexist.'],
  ['Why are EQ and brain size poor predictors of intelligence?', 'Large-brained whales and elephants outrank apes; EQ puts dolphins and capuchins above chimpanzees and gorillas.'],
  ['What predicts mammalian intelligence best according to Roth & Dicke?', 'Number of cortical neurons combined with information processing capacity: neuron packing density (interneuronal distance) and axonal conduction velocity.'],
  ['Human vs elephant cortical neurons?', 'About 16 billion in humans vs about 5.6 billion in the African elephant, despite an elephant brain about three times larger.'],
  ['What did the guppy selection experiment show?', 'Large-brained females learned a numerical task better and survived predators better, but large-brained lines had smaller guts and fewer offspring.'],
  ['What is the cognitive buffer hypothesis?', 'Large brains buffer environmental change through behavioural flexibility; large-brained birds succeed more often when introduced to new environments.']
];
function quizHtml() {
  return `<section class="card sg-box"><h2>Mettiti alla prova</h2><ol class="im-quiz" id="evQuiz">${Q.map((q, i) => `<li><p>${H(q[0])}</p><div class="pills">${q[1].map((o, j) => `<button type="button" class="pill" data-q="${i}" data-o="${j}">${H(o)}</button>`).join('')}</div><p class="small" data-r="${i}" aria-live="polite"></p></li>`).join('')}</ol></section>`;
}
function bindQuiz() {
  const el = $('evQuiz'); if (!el) return;
  el.onclick = e => {
    const b = e.target.closest('[data-q]'); if (!b) return;
    const q = Q[+b.dataset.q], ok = +b.dataset.o === q[2];
    b.parentElement.querySelectorAll('.pill').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    el.querySelector(`[data-r="${b.dataset.q}"]`).textContent = (ok ? 'Giusto. ' : 'No. ') + q[3];
  };
}
function cardsHtml() {
  return `<section class="card sg-box"><h2>Flashcard</h2><p>${C.length} domande in inglese da ripassare nel planner (ripetizione spaziata).</p><button class="btn" type="button" id="evFc">Aggiungi le ${C.length} flashcard</button> <span class="small" id="evFcM" aria-live="polite"></span></section>`;
}
function bindCards() {
  const b = $('evFc'); if (!b) return;
  if (ST.fc) { b.disabled = true; $('evFcM').textContent = 'Già aggiunte.'; }
  b.onclick = () => {
    const P = window.PIANO; if (!P || !P.addCard) { $('evFcM').textContent = 'Il planner non è disponibile qui.'; return; }
    C.forEach(([q, a]) => P.addCard(q, a, EX(), null));
    ST.fc = true; save(); b.disabled = true; $('evFcM').textContent = `${C.length} flashcard aggiunte: le rivedi da domani.`;
  };
}

/* ---------- pagina ---------- */
const TABS = [['albero', 'Albero e cervelli'], ['pallio', 'Il pallio'], ['svil', 'Sviluppo'], ['tempo', 'Tempi profondi'], ['mamm', 'Mammiferi'], ['scala', 'Dimensioni e neuroni'], ['cogn', 'Cognizione'], ['conc', 'Concetti ed esame']];
const REND = { albero: [vAlbero, bAlbero], pallio: [vPallio, bPallio], svil: [vSvil, bSvil], tempo: [vTempo, bTempo], mamm: [vMamm, bMamm], scala: [vScala, bScala], cogn: [vCogn, bCogn], conc: [vConc, null] };
function render(host) {
  const t = REND[def('t', 'albero')] ? ST.t : (ST.t = 'albero');
  host.innerHTML = `<div class="im-page ev-page"><header class="im-h"><h2>Evoluzione del cervello dei vertebrati</h2><p>Come cambiano encefalo, pallio e neuroni dai pesci all'uomo, e cosa c'entra con la cognizione. Contenuti scritti da noi sul libro di Watanabe, Hofman e Shimizu (2017): ogni scheda indica il capitolo.</p></header>
    ${tabs('evTabs', TABS, t)}<div id="evBody">${REND[t][0]()}</div>
    ${quizHtml()}${cardsHtml()}${fontiHtml()}</div>`;
  $('evTabs').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; ST.t = b.dataset.k; save(); render(host); };
  bindQuiz(); bindCards();
  try { if (REND[t][1]) REND[t][1](); } catch (e) { console.warn(e); }
}
window.ATLAS_PAGES = Object.assign(window.ATLAS_PAGES || {}, { evo: { render } });
window.EVOLUZIONE = { GR, PAL, TB, EVT, AB, Q, C, FONTI, CAPS };
if (window.ATLAS && document.getElementById('aPage') && !document.getElementById('aPage').hidden) { const p = document.querySelector('#aTabs .tab.on, #aSez .asz.on'); if (p) p.click(); }
})();
