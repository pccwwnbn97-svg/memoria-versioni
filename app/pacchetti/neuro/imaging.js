/* Atlante › «Risonanza magnetica» e «Microscopia confocale» (sezioni dell'atlante, vedi SEZ in atlas.js).
   Risonanza: simulatore delle sequenze (T1, T2, densità protonica, FLAIR) con le equazioni del segnale,
   diffusione e tensore (DWI, ADC, FA), fMRI con la risposta emodinamica, segni clinici.
   Confocale: foro (pinhole) e sezione ottica, campione virtuale a più canali con pila z e proiezione,
   colocalizzazione con i coefficienti calcolati sui pixel, marcatori, tecniche oltre il confocale.
   I tempi di rilassamento e i fatti clinici vengono da articoli controllati su PubMed (elenco FONTI);
   i valori che servono solo a far funzionare la simulazione sono dichiarati come tali nella pagina.
   Testi scritti da noi. */
(function () {
const $ = id => document.getElementById(id);
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const EX = () => window.IMAGING_EX || 'imaging';
/* immagini reali dell'Allen Institute: cartella allen/ accanto a questo file (vedi allen/LEGGIMI.txt) */
const BASE = ((document.currentScript && document.currentScript.src) || '').replace(/[^/]*$/, '') + 'allen/';
const API = 'https://api.brain-map.org/api/v2/well_known_file_download/';
const CRED = {
  hba: `Image credit: Allen Institute. Allen Human Brain Atlas, risonanza del donatore H372.0006 (<a href="${API}157724115" target="_blank" rel="noopener">T1</a>, <a href="${API}157724117" target="_blank" rel="noopener">T2</a>, <a href="${API}4199" target="_blank" rel="noopener">DTI</a>; <a href="https://human.brain-map.org/mri_viewers/data" target="_blank" rel="noopener">human.brain-map.org</a>). Sezioni ritagliate e riordinate da noi; mappe ADC e FA calcolate da noi dai dati grezzi.`,
  gbm: `Image credit: Allen Institute. <a href="https://glioblastoma.alleninstitute.org" target="_blank" rel="noopener">Ivy Glioblastoma Atlas Project</a>, risonanze cliniche dei pazienti (codici anonimi W…).`,
  conn: `Image credit: Allen Institute. <a href="https://connectivity.brain-map.org/projection/experiment/126862385" target="_blank" rel="noopener">Allen Mouse Brain Connectivity Atlas, esperimento 126862385</a>: AAV-EGFP iniettato nella corteccia visiva primaria di un topo C57BL/6J; tomografia seriale a due fotoni.`
};
const credit = k => `<p class="small im-cred">${CRED[k]}</p>`;
/* griglie di sezioni: colonne, righe, larghezza e altezza di una sezione in pixel */
const SHEETS = {
  t1: { ax: [6, 4, 185, 192], cor: [6, 4, 185, 180], sag: [6, 4, 192, 180] },
  t2: { ax: [6, 4, 185, 192], cor: [6, 4, 185, 180], sag: [6, 4, 192, 180] },
  b0: { ax: [6, 4, 128, 128] }, dwi: { ax: [6, 4, 128, 128] }, adc: { ax: [6, 4, 128, 128] }, fa: { ax: [6, 4, 128, 128] }, cfa: { ax: [6, 4, 128, 128] }
};
const SEQN = { t1: 'T1', t2: 'T2', b0: 'Diffusione b = 0 (pesata in T2)', dwi: 'Diffusione b = 1000 (media delle 64 direzioni)', adc: 'Mappa ADC (diffusività media)', fa: 'Mappa FA', cfa: 'FA a colori (direzione delle fibre)' };
const FILE = (q, pl) => BASE + (/^t[12]$/.test(q) ? `mri_${q}_${pl}.jpg` : `dti_${q}.jpg`);
function tile(q, pl, i) {
  const [c, r, w, h] = SHEETS[q][pl], n = c * r, k = clamp(i, 0, n - 1), x = k % c, y = Math.floor(k / c);
  return `<div class="im-tile" style="aspect-ratio:${w}/${h};background-image:url('${FILE(q, pl)}');background-size:${c * 100}% ${r * 100}%;background-position:${c > 1 ? x / (c - 1) * 100 : 0}% ${r > 1 ? y / (r - 1) * 100 : 0}%" role="img" aria-label="${H(SEQN[q])}, sezione ${k + 1} di ${n}"></div>`;
}
const ORI = { ax: ['A', 'P', 'D', 'S'], cor: ['Su', 'Giù', 'D', 'S'], sag: ['Su', 'Giù', 'A', 'P'] };
const ST = (() => { let d = {}; try { d = JSON.parse(localStorage.getItem('memoria-imaging') || '{}') || {}; } catch (e) {} return d; })();
const save = () => { try { localStorage.setItem('memoria-imaging', JSON.stringify(ST)); } catch (e) {} };
const def = (k, v) => { if (ST[k] == null) ST[k] = v; return ST[k]; };
function rng(seed) { let x = seed >>> 0 || 1; return () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; }; }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- fonti (tutte controllate su PubMed) ---------- */
const SPN = { uomo: 'Uomo', ratto: 'Ratto', topo: 'Topo', gatto: 'Gatto', scimmia: 'Scimmia', cellule: 'Cellule', manuale: 'Rassegna o metodo', stima: 'Valore per la simulazione' };
const FONTI = {
  mri: [
    ['T1 a 3 T: sostanza grigia 1331 ms, sostanza bianca 832 ms', 'uomo', 'Wansapura et al., J Magn Reson Imaging 1999', '10232510', '10.1002/(sici)1522-2586(199904)9:4<531::aid-jmri4>3.0.co;2-l'],
    ['A 3 T il T1 è più lungo (14-30%) e il T2 un po\' più corto (12-19%) che a 1,5 T', 'uomo', 'Lu et al., J Magn Reson Imaging 2005', '15971174', '10.1002/jmri.20356'],
    ['Il T1 di tutti i tessuti cresce con il campo; il T2 cambia poco', 'manuale', 'Stanisz et al., Magn Reson Med 2005 (tessuti di topo, ratto, bovino; sangue umano)', '16086319', '10.1002/mrm.20605'],
    ['Liquor a 3 T: T1 circa 4,4 s; T2 dei ventricoli circa 2 s; T2 della sostanza grigia circa 90 ms', 'uomo', 'Spijkerman et al., MAGMA 2018', '29110239', '10.1007/s10334-017-0659-3'],
    ['T2 della sostanza bianca densa circa 73 ms a 3 T (misurato nel midollo cervicale, simile al corpo calloso)', 'uomo', 'Smith et al., Magn Reson Med 2008', '18581383', '10.1002/mrm.21596'],
    ['FLAIR: un tempo di inversione lungo annulla il liquor; lesioni vicino ai ventricoli più evidenti che in T2', 'uomo', 'Hajnal et al., J Comput Assist Tomogr 1992', '1430427', '10.1097/00004728-199211000-00001'],
    ['Ischemia: la diffusione è iperintensa dopo 45 minuti, il T2 solo dopo 2-3 ore', 'gatto', 'Moseley et al., Magn Reson Med 1990', '2345513', '10.1002/mrm.1910140218'],
    ['Tensore di diffusione: autovettori = direzione delle fibre, autovalori = diffusività', 'gatto', 'Basser et al., Biophys J 1994 (metodo; prove su tessuto di gatto)', '8130344', '10.1016/S0006-3495(94)80775-1'],
    ['Traccia del tensore circa 2100×10⁻⁶ mm²/s in tutto il parenchima; anisotropia alta in corpo calloso e vie piramidali, bassa nel centro semiovale', 'uomo', 'Pierpaoli et al., Radiology 1996', '8939209', '10.1148/radiology.201.3.8939209'],
    ['Segnale BOLD: la deossiemoglobina è un mezzo di contrasto naturale', 'ratto', 'Ogawa et al., PNAS 1990', '2124706', '10.1073/pnas.87.24.9868'],
    ['Il BOLD segue meglio i potenziali di campo locali (ingresso e elaborazione) che gli spike in uscita', 'scimmia', 'Logothetis et al., Nature 2001', '11449264', '10.1038/35084005'],
    ['Il BOLD si comporta in modo quasi lineare: la risposta a stimoli lunghi si prevede da quella a stimoli brevi', 'uomo', 'Boynton et al., J Neurosci 1996', '8753882', '10.1523/JNEUROSCI.16-13-04207.1996'],
    ['La linearità vale se gli stimoli distano almeno 4 s; con stimoli lunghi la risposta non è lineare', 'uomo', 'Glover, NeuroImage 1999', '10191170', '10.1006/nimg.1998.0419'],
    ['La forma della risposta emodinamica varia molto tra persone, poco nella stessa persona', 'uomo', 'Aguirre et al., NeuroImage 1998', '9811554', '10.1006/nimg.1998.0369'],
    ['Connettività funzionale a riposo: fluttuazioni lente (sotto 0,1 Hz) correlate tra aree motorie', 'uomo', 'Biswal et al., Magn Reson Med 1995', '8524021', '10.1002/mrm.1910340409'],
    ['La risonanza con eco di gradiente vede l\'emorragia acuta come la TC e le microemorragie croniche meglio della TC', 'uomo', 'Kidwell et al., JAMA 2004', '15494579', '10.1001/jama.292.15.1823'],
    ['Imaging pesato in suscettibilità (SWI): contrasto dalla suscettibilità magnetica, utile per ferro e sangue', 'manuale', 'Haacke et al., AJNR 2009', '19039041', '10.3174/ajnr.A1400'],
    ['Allen Human Brain Atlas: atlante del cervello adulto con risonanza dei donatori', 'uomo', 'Hawrylycz et al., Nature 2012', '22996553', '10.1038/nature11405'],
    ['Ivy Glioblastoma Atlas: istologia, geni e dati clinici di glioblastomi', 'uomo', 'Puchalski et al., Science 2018', '29748285', '10.1126/science.aaf2666'],
    ['Glioblastoma: le sequenze di base sono T1, T1 con contrasto, T2 e FLAIR', 'uomo', 'Shukla et al., Chin Clin Oncol 2017', '28841802', '10.21037/cco.2017.06.28'],
    ['Protocollo standard di risonanza per i tumori cerebrali negli studi clinici', 'uomo', 'Ellingson et al., Neuro Oncol 2015', '26250565', '10.1093/neuonc/nov095'],
    ['Sclerosi multipla, criteri di McDonald 2017: bande oligoclonali al posto della disseminazione nel tempo; contano anche le lesioni sintomatiche e quelle corticali', 'uomo', 'Thompson et al., Lancet Neurol 2018', '29275977', '10.1016/S1474-4422(17)30470-2']
  ],
  conf: [
    ['Storia: la scansione del raggio laser e il foro davanti al rivelatore', 'manuale', 'Amos & White, Biol Cell 2003', '14519550', '10.1016/s0248-4900(03)00078-9'],
    ['Principi del microscopio confocale a scansione laser e uso con più marcatori', 'manuale', 'Paddock, BioTechniques 1999', '10572648', '10.2144/99275ov01'],
    ['Eccitazione, emissione e funzionamento dei microscopi a fluorescenza', 'manuale', 'Lichtman & Conchello, Nat Methods 2005', '16299476', '10.1038/nmeth817'],
    ['Misurare la colocalizzazione: coefficiente di Pearson e coefficienti di Manders', 'manuale', 'Dunn et al., Am J Physiol Cell Physiol 2011', '21209361', '10.1152/ajpcell.00462.2010'],
    ['I coefficienti di Manders: la frazione di ciascun canale che si sovrappone all\'altro; diafonia e rumore da correggere', 'manuale', 'Manders et al., J Microsc 1993', '33930978', '10.1111/j.1365-2818.1993.tb03313.x'],
    ['NeuN: proteina nucleare dei neuroni; mancano Purkinje del cervelletto, cellule mitrali del bulbo olfattivo, fotorecettori', 'topo', 'Mullen et al., Development 1992', '1483388', '10.1242/dev.116.1.201'],
    ['GFAP: filamento intermedio degli astrociti maturi; aumenta molto nell\'astrogliosi', 'manuale', 'Eng et al., Neurochem Res 2000', '11059815', '10.1023/a:1007677003387'],
    ['Astrociti reattivi: niente divisione in «buoni e cattivi» (A1/A2); servono più marcatori e misure funzionali', 'manuale', 'Escartin et al., Nat Neurosci 2021', '33589835', '10.1038/s41593-020-00783-4'],
    ['Iba1: solo nella microglia; aumenta nella microglia attivata con picco a 7 giorni dopo assotomia del faciale', 'ratto', 'Ito et al., Mol Brain Res 1998', '9630473', '10.1016/s0169-328x(98)00040-0'],
    ['Doublecortina (DCX): espressa per poco nei neuroblasti nati da adulti, sparisce quando maturano; meno cellule con l\'età', 'ratto', 'Brown et al., J Comp Neurol 2003', '14574675', '10.1002/cne.10874'],
    ['c-Fos: nei nuclei dei neuroni attivati, visibile 3 ore dopo lo stimolo; serve a mappare le vie attive', 'ratto', 'Sagar et al., Science 1988', '3131879', '10.1126/science.3131879'],
    ['Varianti della GFP con colori diversi; la più spostata verso il rosso ha picchi a 504/514 nm', 'cellule', 'Heim & Tsien, Curr Biol 1996', '8673464', '10.1016/s0960-9822(02)00450-5'],
    ['Due fotoni: l\'eccitazione avviene solo nel piano focale, utile in profondità e nel vivo', 'cellule', 'Denk et al., Science 1990', '2321027', '10.1126/science.2321027'],
    ['CLARITY: cervello intero reso trasparente e marcabile', 'topo', 'Chung et al., Nature 2013 (anche tessuto umano)', '23575631', '10.1038/nature12107'],
    ['Atlante delle connessioni del topo: virus AAV con EGFP e tomografia seriale a due fotoni', 'topo', 'Oh et al., Nature 2014', '24695228', '10.1038/nature13186'],
    ['Tomografia seriale a due fotoni: imaging automatico del cervello intero alternando taglio e microscopia', 'topo', 'Ragan et al., Nat Methods 2012', '22245809', '10.1038/nmeth.1854'],
    ['Microscopia di espansione: risoluzione apparente di circa 70 nm con un confocale normale', 'topo', 'Chen et al., Science 2015 (cellule e ippocampo di topo)', '25592419', '10.1126/science.1260088']
  ]
};
function fontiHtml(k, extra) {
  return `<details class="sv-prove"><summary>Da dove vengono questi dati: specie studiata e fonti (PubMed)</summary>${extra ? `<p class="small">${extra}</p>` : ''}<ul>${FONTI[k].map(([t, sp, src, pm, doi]) =>
    `<li><span class="ev ev-${sp === 'cellule' || sp === 'stima' ? 'stima' : sp}">${H(SPN[sp])}</span> ${H(t)}. <span class="mut">${H(src)} · <a href="https://pubmed.ncbi.nlm.nih.gov/${pm}/" target="_blank" rel="noopener">PubMed ${pm}</a> · <a href="https://doi.org/${H(doi)}" target="_blank" rel="noopener">DOI</a></span></li>`).join('')}</ul></details>`;
}
function tabs(id, list, curK) {
  return `<div class="pills im-tabs" role="tablist" id="${id}">${list.map(([k, t]) => `<button type="button" class="pill" role="tab" data-k="${k}" aria-selected="${k === curK}">${H(t)}</button>`).join('')}</div>`;
}
function quizHtml(id, Q) {
  return `<section class="card sg-box"><h2>Mettiti alla prova</h2><ol class="im-quiz" id="${id}">${Q.map((q, i) => `<li><p>${H(q[0])}</p><div class="pills">${q[1].map((o, j) => `<button type="button" class="pill" data-q="${i}" data-o="${j}">${H(o)}</button>`).join('')}</div><p class="small" data-r="${i}" aria-live="polite"></p></li>`).join('')}</ol></section>`;
}
function bindQuiz(id, Q) {
  const el = $(id); if (!el) return;
  el.onclick = e => {
    const b = e.target.closest('[data-q]'); if (!b) return;
    const q = Q[+b.dataset.q], ok = +b.dataset.o === q[2];
    b.parentElement.querySelectorAll('.pill').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    el.querySelector(`[data-r="${b.dataset.q}"]`).textContent = (ok ? 'Giusto. ' : 'No. ') + q[3];
  };
}
function cardsHtml(id, n) {
  return `<section class="card sg-box"><h2>Flashcard</h2><p>${n} domande in inglese da ripassare nel planner (ripetizione spaziata).</p><button class="btn" type="button" id="${id}">Aggiungi le ${n} flashcard</button> <span class="small" id="${id}M" aria-live="polite"></span></section>`;
}
function bindCards(id, C, key) {
  const b = $(id); if (!b) return;
  if (ST[key]) { b.disabled = true; $(id + 'M').textContent = 'Già aggiunte.'; }
  b.onclick = () => {
    const P = window.PIANO; if (!P || !P.addCard) { $(id + 'M').textContent = 'Il planner non è disponibile qui.'; return; }
    C.forEach(([q, a]) => P.addCard(q, a, EX(), null));
    ST[key] = true; save(); b.disabled = true; $(id + 'M').textContent = `${C.length} flashcard aggiunte: le rivedi da domani.`;
  };
}

/* =====================================================================
   RISONANZA MAGNETICA
   ===================================================================== */
/* tessuti a 3 T. T1/T2 dalle fonti; PD (acqua relativa) e lesioni sono valori per la simulazione */
const TIS = {
  gm: { n: 'Sostanza grigia', T1: 1331, T2: 90, PD: 0.8, ADC: 0.8, src: 'T1 Wansapura 1999; T2 Spijkerman 2018' },
  wm: { n: 'Sostanza bianca', T1: 832, T2: 73, PD: 0.7, ADC: 0.7, src: 'T1 Wansapura 1999; T2 Smith 2008' },
  csf: { n: 'Liquor', T1: 4400, T2: 2000, PD: 1, ADC: 3.0, src: 'Spijkerman 2018' },
  les: { n: 'Lesione con edema o demielinizzazione', T1: 1400, T2: 160, PD: 0.86, ADC: 1.0, sim: true },
  isc: { n: 'Infarto acuto (prime ore)', T1: 1331, T2: 90, PD: 0.8, ADC: 0.35, sim: true }
};
const SEQ = {
  t1: { t: 'T1-pesata', TR: 500, TE: 10, ir: false, d: 'TR e TE brevi: conta quanto in fretta i tessuti recuperano la magnetizzazione (T1). Sostanza bianca chiara, grigia più scura, liquor nero: sembra un pezzo di anatomia.' },
  t2: { t: 'T2-pesata', TR: 4000, TE: 100, ir: false, d: 'TR e TE lunghi: conta quanto dura il segnale (T2). Liquor e acqua bianchi, sostanza bianca più scura della grigia. Edema e lesioni sono chiari.' },
  pd: { t: 'Densità protonica', TR: 4000, TE: 10, ir: false, d: 'TR lungo e TE breve: annulla quasi del tutto l\'effetto di T1 e T2 e resta la quantità di acqua.' },
  flair: { t: 'FLAIR', TR: 9000, TE: 120, ir: true, d: 'Un impulso di inversione con TI scelto per annullare il liquor, poi una pesatura T2: le lesioni vicino ai ventricoli e alla corteccia risaltano (Hajnal 1992).' }
};
const tiNull = (T1, TR) => Math.round(T1 * Math.log(2 / (1 + Math.exp(-TR / T1))));
function sig(t, TR, TE, ir, TI) {
  const e2 = Math.exp(-TE / t.T2);
  if (!ir) return t.PD * (1 - Math.exp(-TR / t.T1)) * e2;
  return t.PD * Math.abs(1 - 2 * Math.exp(-TI / t.T1) + Math.exp(-TR / t.T1)) * e2;
}
/* sezione assiale schematica: ogni regione ha un tessuto */
function wavy(cx, cy, rx, ry, a, n, ph) {
  let d = ''; for (let i = 0; i <= 180; i++) { const t = i / 180 * Math.PI * 2, k = 1 + a * Math.sin(n * t + ph); d += (i ? 'L' : 'M') + (cx + rx * k * Math.cos(t)).toFixed(1) + ',' + (cy + ry * k * Math.sin(t)).toFixed(1); }
  return d + 'Z';
}
function slice(fill, opt) {
  const o = opt || {}, g = k => fill[k];
  const les = o.les ? `<ellipse cx="176" cy="178" rx="13" ry="9" fill="${g('les')}"/><ellipse cx="236" cy="246" rx="10" ry="8" fill="${g('les')}"/><ellipse cx="150" cy="262" rx="7" ry="6" fill="${g('les')}"/>` : '';
  const isc = o.isc ? `<path d="M276,150 C318,168 330,214 322,262 C300,258 282,236 270,214 C262,190 262,166 276,150Z" fill="${g('isc')}"/>` : '';
  return `<svg viewBox="0 0 400 420" class="im-mri" role="img" aria-label="Sezione assiale schematica dell'encefalo">
    <rect width="400" height="420" fill="#000"/>
    <ellipse cx="200" cy="210" rx="176" ry="196" fill="${o.scalp || '#555'}"/>
    <ellipse cx="200" cy="210" rx="166" ry="186" fill="#060606"/>
    <ellipse cx="200" cy="210" rx="158" ry="178" fill="${g('csf')}"/>
    <path d="${wavy(200, 210, 150, 170, 0.035, 22, 0.4)}" fill="${g('gm')}"/>
    <path d="${wavy(200, 210, 132, 152, 0.05, 22, 0.4)}" fill="${g('wm')}"/>
    <path d="M200,40 L200,380" stroke="${g('csf')}" stroke-width="5"/>
    <path d="M188,150 C170,170 168,205 176,232 C182,246 190,246 192,232 C190,205 192,175 196,155Z" fill="${g('csf')}"/>
    <path d="M212,150 C230,170 232,205 224,232 C218,246 210,246 208,232 C210,205 208,175 204,155Z" fill="${g('csf')}"/>
    <ellipse cx="160" cy="200" rx="14" ry="30" fill="${g('gm')}"/><ellipse cx="240" cy="200" rx="14" ry="30" fill="${g('gm')}"/>
    <ellipse cx="185" cy="268" rx="18" ry="16" fill="${g('gm')}"/><ellipse cx="215" cy="268" rx="18" ry="16" fill="${g('gm')}"/>
    ${les}${isc}
  </svg>`;
}
const gray = v => { const c = Math.round(255 * Math.pow(clamp(v, 0, 1), 1.4)); return `rgb(${c},${c},${c})`; };

const MR_TABS = [['real', 'Immagini reali'], ['seq', 'Sequenze: T1, T2, FLAIR'], ['dif', 'Diffusione e trattografia'], ['fmri', 'fMRI e segnale BOLD'], ['cli', 'In clinica'], ['fisica', 'Il principio fisico']];
const MR_Q = [
  ['In una T1-pesata il liquor appare…', ['bianco', 'nero', 'grigio come la corteccia'], 1, 'Il liquor ha un T1 lunghissimo (circa 4,4 s a 3 T): con TR breve non fa in tempo a recuperare magnetizzazione.'],
  ['Perché nella FLAIR il liquor è nero?', ['perché si usa un TE breve', 'perché il tempo di inversione lo annulla', 'perché si inietta gadolinio'], 1, 'Il TI viene scelto quando la magnetizzazione longitudinale del liquor passa per lo zero.'],
  ['Ischemia acuta: quale sequenza diventa positiva per prima?', ['T2', 'Diffusione (DWI)', 'T1'], 1, 'Nei gatti la DWI era iperintensa già dopo 45 minuti, la T2 solo dopo 2-3 ore (Moseley 1990).'],
  ['Nella mappa a colori del tensore, il rosso indica fibre…', ['destra-sinistra', 'avanti-indietro', 'alto-basso'], 0, 'Convenzione: rosso destra-sinistra (corpo calloso), verde antero-posteriore, blu cranio-caudale (vie piramidali).'],
  ['Il segnale BOLD riflette soprattutto…', ['gli spike in uscita da un\'area', 'i potenziali di campo locali: ingresso ed elaborazione', 'il consumo di glucosio misurato direttamente'], 1, 'Registrazioni simultanee nella scimmia: i potenziali di campo locali predicono il BOLD meglio degli spike (Logothetis 2001).'],
  ['Criteri di McDonald 2017: cosa può sostituire la disseminazione nel tempo?', ['le bande oligoclonali nel liquor', 'una TC', 'i potenziali evocati visivi'], 0, 'Con una sindrome tipica e disseminazione nello spazio, le bande oligoclonali specifiche del liquor permettono la diagnosi (Thompson 2018).']
];
const MR_C = [
  ['MRI: what does T1 describe, and how does it change with field strength?', 'Longitudinal (spin-lattice) recovery time. It gets longer at higher field: at 3 T, T1 is roughly 14-30% longer than at 1.5 T (Lu 2005). Human 3 T: grey matter ~1331 ms, white matter ~832 ms (Wansapura 1999).'],
  ['MRI: which TR/TE give T1-, T2- and proton-density weighting?', 'T1: short TR, short TE. T2: long TR, long TE. PD: long TR, short TE.'],
  ['T1-weighted vs T2-weighted brain: how do WM, GM and CSF look?', 'T1: WM brighter than GM, CSF dark. T2: CSF bright, GM brighter than WM.'],
  ['What is FLAIR and why is it useful?', 'Inversion recovery with a long TI that nulls CSF, plus heavy T2 weighting: lesions next to CSF (periventricular, juxtacortical) stand out (Hajnal 1992).'],
  ['How is the CSF null inversion time computed?', 'TI = T1 · ln[2 / (1 + e^(−TR/T1))]; for TR much longer than T1 it tends to T1 · ln2.'],
  ['Why is DWI positive early in ischaemic stroke?', 'Cytotoxic oedema restricts water diffusion: ADC falls and DWI turns bright within ~45 min in cats, while T2 changes only after 2-3 h (Moseley 1990).'],
  ['DTI: what do eigenvectors, MD and FA represent?', 'Principal eigenvector = main fibre direction; MD = mean of the eigenvalues (trace/3); FA = 0 for isotropic diffusion, close to 1 for strongly oriented tracts (Basser 1994; Pierpaoli 1996).'],
  ['What is the physiological origin of the BOLD signal?', 'Deoxyhaemoglobin is paramagnetic (Ogawa 1990, rats); BOLD correlates best with local field potentials, i.e. input and local processing (Logothetis 2001, macaques).'],
  ['Event-related fMRI: when does the linear model hold?', 'Responses add approximately linearly (Boynton 1996) when events are at least ~4 s apart; long stimuli show non-linear responses (Glover 1999). HRF shape varies between subjects more than within (Aguirre 1998).'],
  ['MRI vs CT for intracerebral haemorrhage?', 'Gradient-echo MRI matched CT for acute haemorrhage and detected chronic microbleeds that CT missed (Kidwell 2004). SWI exploits magnetic susceptibility (Haacke 2009).'],
  ['McDonald 2017: key changes?', 'CSF-specific oligoclonal bands can substitute for dissemination in time; symptomatic lesions and cortical lesions now count for dissemination in space (Thompson 2018).'],
  ['What is resting-state functional connectivity?', 'Correlated slow (<0.1 Hz) BOLD fluctuations between functionally related regions at rest, first shown in the motor cortex (Biswal 1995).']
];

function mriSeq() {
  const s = def('seq', { TR: 500, TE: 10, TI: 2500, ir: false, les: true, pre: 't1' });
  return `<section class="card sg-box"><h2>Scegli la sequenza e guarda come cambia l'immagine</h2>
    <p>Ogni tessuto ha due tempi propri: <b>T1</b> (quanto in fretta torna la magnetizzazione) e <b>T2</b> (quanto dura il segnale). Con il <b>TR</b> (tempo tra un impulso e l'altro) e il <b>TE</b> (quando si ascolta l'eco) decidi quale dei due pesa di più.</p>
    <div class="pills" id="mrPre">${Object.entries(SEQ).map(([k, q]) => `<button type="button" class="pill" data-pre="${k}" aria-pressed="${s.pre === k}">${q.t}</button>`).join('')}</div>
    <div class="im-two"><div id="mrImg"></div>
      <div><label class="im-sl">TR <b id="mrTRv"></b><input type="range" id="mrTR" min="200" max="12000" step="100" value="${s.TR}"></label>
        <label class="im-sl">TE <b id="mrTEv"></b><input type="range" id="mrTE" min="5" max="250" step="1" value="${s.TE}"></label>
        <label class="im-ck"><input type="checkbox" id="mrIR" ${s.ir ? 'checked' : ''}> Impulso di inversione (FLAIR)</label>
        <label class="im-sl" id="mrTIw">TI <b id="mrTIv"></b><input type="range" id="mrTI" min="100" max="4000" step="10" value="${s.TI}"></label>
        <button class="btn sm" type="button" id="mrNull">Annulla il liquor</button>
        <label class="im-ck"><input type="checkbox" id="mrLes" ${s.les ? 'checked' : ''}> Mostra tre lesioni della sostanza bianca</label>
        <p class="small" id="mrDesc"></p>
        <table class="im-tab"><thead><tr><th>Tessuto</th><th>T1</th><th>T2</th><th>Segnale</th></tr></thead><tbody id="mrTab"></tbody></table>
        <p class="small mut">Tempi a 3 T dalle fonti. Il contenuto d'acqua (densità protonica) e i valori delle lesioni sono approssimati per la simulazione. Segnale calcolato con S = PD·(1−e<sup>−TR/T1</sup>)·e<sup>−TE/T2</sup> (spin-eco) o con il termine di inversione per la FLAIR.</p>
      </div></div>
    <h3>Le curve dietro l'immagine</h3>
    <div class="im-two"><svg viewBox="0 0 420 220" class="im-plot" id="mrT1c"></svg><svg viewBox="0 0 420 220" class="im-plot" id="mrT2c"></svg></div>
    <p class="small">A sinistra il recupero longitudinale (T1) con la riga del TR; a destra il decadimento trasversale (T2) con la riga del TE. Dove le curve sono più distanti alla riga, il contrasto è maggiore.</p></section>`;
}
function curve(svgId, f, xmax, mark, lab, inv) {
  const el = $(svgId); if (!el) return;
  const X = t => 40 + t / xmax * 360, Y = v => 190 - (inv ? (v + 1) / 2 : v) * 170;
  const cols = { gm: '#868e96', wm: '#1971c2', csf: '#e03131' };
  let o = `<line x1="40" y1="190" x2="400" y2="190" stroke="#adb5bd"/><line x1="40" y1="20" x2="40" y2="190" stroke="#adb5bd"/>`;
  if (inv) o += `<line x1="40" y1="${Y(0)}" x2="400" y2="${Y(0)}" stroke="#dee2e6" stroke-dasharray="3 3"/>`;
  for (const k of ['gm', 'wm', 'csf']) { let d = ''; for (let i = 0; i <= 120; i++) { const t = i / 120 * xmax; d += (i ? 'L' : 'M') + X(t).toFixed(1) + ',' + Y(f(TIS[k], t)).toFixed(1); } o += `<path d="${d}" fill="none" stroke="${cols[k]}" stroke-width="2"/>`; }
  const mx = X(Math.min(mark, xmax));
  o += `<line x1="${mx}" y1="20" x2="${mx}" y2="190" stroke="#212529" stroke-dasharray="4 3"/><text x="${mx + 4}" y="32" class="sg-t">${lab}</text>`;
  o += `<text x="40" y="210" class="sg-t">0</text><text x="370" y="210" class="sg-t">${xmax >= 1000 ? (xmax / 1000) + ' s' : xmax + ' ms'}</text>`;
  o += `<g class="sg-t"><rect x="250" y="40" width="10" height="10" fill="#868e96"/><text x="264" y="49">grigia</text><rect x="250" y="56" width="10" height="10" fill="#1971c2"/><text x="264" y="65">bianca</text><rect x="250" y="72" width="10" height="10" fill="#e03131"/><text x="264" y="81">liquor</text></g>`;
  el.innerHTML = o;
}
function mriSeqUpd() {
  const s = ST.seq; save();
  $('mrTRv').textContent = s.TR + ' ms'; $('mrTEv').textContent = s.TE + ' ms'; $('mrTIv').textContent = s.TI + ' ms';
  $('mrTIw').hidden = $('mrNull').hidden = !s.ir;
  const ks = ['gm', 'wm', 'csf', 'les'], v = {}; ks.forEach(k => { v[k] = sig(TIS[k], s.TR, s.TE, s.ir, s.TI); });
  const mx = Math.max(...ks.map(k => v[k])) || 1, fill = {}; ks.forEach(k => { fill[k] = gray(v[k] / mx); });
  $('mrImg').innerHTML = slice(fill, { les: s.les });
  $('mrTab').innerHTML = ks.filter(k => k !== 'les' || s.les).map(k => `<tr><td>${H(TIS[k].n)}${TIS[k].sim ? ' *' : ''}</td><td>${TIS[k].T1} ms</td><td>${TIS[k].T2} ms</td><td><span class="im-sw" style="background:${fill[k]}"></span> ${Math.round(v[k] / mx * 100)}%</td></tr>`).join('');
  const pre = SEQ[s.pre]; $('mrDesc').innerHTML = (pre ? `<b>${pre.t}.</b> ${H(pre.d)} ` : '<b>Parametri tuoi.</b> ') + (s.ir ? `TI che annulla il liquor con questo TR: <b>${tiNull(TIS.csf.T1, s.TR)} ms</b>.` : '');
  curve('mrT1c', s.ir ? (t, x) => 1 - 2 * Math.exp(-x / t.T1) : (t, x) => 1 - Math.exp(-x / t.T1), s.ir ? 6000 : 6000, s.ir ? s.TI : s.TR, s.ir ? 'TI' : 'TR', s.ir);
  curve('mrT2c', (t, x) => Math.exp(-x / t.T2), 300, s.TE, 'TE');
  document.querySelectorAll('#mrPre .pill').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.pre === s.pre)));
}
function mriSeqBind() {
  const s = ST.seq;
  $('mrPre').onclick = e => { const b = e.target.closest('[data-pre]'); if (!b) return; const q = SEQ[b.dataset.pre]; Object.assign(s, { TR: q.TR, TE: q.TE, ir: q.ir, pre: b.dataset.pre }); if (q.ir) s.TI = tiNull(TIS.csf.T1, q.TR); $('mrTR').value = s.TR; $('mrTE').value = s.TE; $('mrTI').value = s.TI; $('mrIR').checked = s.ir; mriSeqUpd(); };
  $('mrTR').oninput = () => { s.TR = +$('mrTR').value; s.pre = null; mriSeqUpd(); };
  $('mrTE').oninput = () => { s.TE = +$('mrTE').value; s.pre = null; mriSeqUpd(); };
  $('mrTI').oninput = () => { s.TI = +$('mrTI').value; s.pre = null; mriSeqUpd(); };
  $('mrIR').onchange = () => { s.ir = $('mrIR').checked; s.pre = null; mriSeqUpd(); };
  $('mrNull').onclick = () => { s.TI = tiNull(TIS.csf.T1, s.TR); $('mrTI').value = s.TI; mriSeqUpd(); };
  $('mrLes').onchange = () => { s.les = $('mrLes').checked; mriSeqUpd(); };
  mriSeqUpd();
}

/* immagini reali: due riquadri affiancati sulla stessa sezione */
function mriReal() {
  def('real', { l: 't1', r: 't2', pl: 'ax', i: 13 });
  const opt = sel => Object.keys(SEQN).map(k => `<option value="${k}"${k === sel ? ' selected' : ''}>${H(SEQN[k])}</option>`).join('');
  return `<section class="card sg-box"><h2>Risonanza vera di un cervello umano</h2>
    <p>Un cervello adulto dell'Allen Human Brain Atlas acquisito in T1, in T2 e in diffusione (64 direzioni). Scegli il piano, scorri le sezioni e confronta due sequenze affiancate: è lo stesso tessuto, cambia solo quale proprietà pesa nel segnale.</p>
    <div class="pills" id="rlPl"><button type="button" class="pill" data-pl="ax">Assiale</button><button type="button" class="pill" data-pl="cor">Coronale</button><button type="button" class="pill" data-pl="sag">Sagittale</button></div>
    <label class="im-sl">Sezione <b id="rlIv"></b><input type="range" id="rlI" min="0" max="23" step="1"></label>
    <div class="im-two im-real"><div><select id="rlL" aria-label="Sequenza a sinistra">${opt(ST.real.l)}</select><div id="rlLv" class="im-view"></div></div>
      <div><select id="rlR" aria-label="Sequenza a destra">${opt(ST.real.r)}</select><div id="rlRv" class="im-view"></div></div></div>
    <p class="small" id="rlTxt"></p>
    <div class="sg-body">
      <div class="sg-card"><h3>Cosa guardare in T1 e T2</h3><p>In T1 la sostanza bianca è più chiara della grigia e i ventricoli sono neri; in T2 si inverte e il liquor è bianco. Confronta sulla stessa sezione: nastro della corteccia, nuclei della base, ventricoli, cervelletto.</p></div>
      <div class="sg-card"><h3>Cosa guardare in diffusione</h3><p>FA a colori: rosso destra-sinistra (corpo calloso), verde avanti-indietro (fasci associativi, radiazioni ottiche), blu alto-basso (vie corticospinali nella capsula interna). L'ADC è alto nel liquor e basso nella sostanza bianca. Le mappe le abbiamo calcolate noi dai dati grezzi.</p></div>
      <div class="sg-card"><h3>Un dato da notare</h3><p>La diffusività media che otteniamo nel parenchima (circa 0,4×10⁻³ mm²/s) è più bassa dei circa 0,7 misurati nel cervello vivo (Pierpaoli 1996). La scheda Allen non dice in quali condizioni è stato acquisito l'esame; la diffusività cala anche nel tessuto post mortem, quindi non confrontare questi numeri con quelli clinici.</p></div>
    </div>${credit('hba')}</section>`;
}
function mriRealUpd() {
  const s = ST.real; save();
  const plOk = q => SHEETS[q][s.pl] ? s.pl : 'ax';
  if (!['t1', 't2'].includes(s.l) || !['t1', 't2'].includes(s.r)) { if (s.pl !== 'ax') { s.pl = 'ax'; } }
  document.querySelectorAll('#rlPl .pill').forEach(b => { b.setAttribute('aria-pressed', String(b.dataset.pl === s.pl)); b.disabled = b.dataset.pl !== 'ax' && !(['t1', 't2'].includes(s.l) && ['t1', 't2'].includes(s.r)); });
  $('rlI').value = s.i; $('rlIv').textContent = `${s.i + 1} di 24`;
  const view = q => { const pl = plOk(q), o = ORI[pl]; return `${tile(q, pl, s.i)}<span class="im-o t">${o[0]}</span><span class="im-o b">${o[1]}</span>${/^t[12]$/.test(q) ? `<span class="im-o l">${o[2]}</span><span class="im-o r">${o[3]}</span>` : ''}<span class="im-lab">${H(SEQN[q])}</span>`; };
  $('rlLv').innerHTML = view(s.l); $('rlRv').innerHTML = view(s.r);
  $('rlTxt').textContent = s.pl === 'ax' ? 'Assiale: in alto la parte anteriore. Convenzione radiologica: la destra del paziente (D) sta a sinistra dello schermo. Le sequenze di diffusione hanno solo il piano assiale e sono un\'acquisizione a parte, con sezioni più spesse: lo stesso numero di sezione non corrisponde allo stesso livello di T1 e T2.' : s.pl === 'cor' ? 'Coronale: si va dalla fronte alla nuca. D = destra del paziente.' : 'Sagittale: si va da un lato all\'altro; anteriore a sinistra.';
}
function mriRealBind() {
  const s = ST.real;
  $('rlPl').onclick = e => { const b = e.target.closest('[data-pl]'); if (b && !b.disabled) { s.pl = b.dataset.pl; mriRealUpd(); } };
  $('rlI').oninput = () => { s.i = +$('rlI').value; mriRealUpd(); };
  $('rlL').onchange = () => { s.l = $('rlL').value; mriRealUpd(); };
  $('rlR').onchange = () => { s.r = $('rlR').value; mriRealUpd(); };
  mriRealUpd();
}

/* diffusione */
const DTI_PRE = {
  cc: ['Corpo calloso', [1.75, 0.18, 0.17], 'lr'],
  pir: ['Via piramidale (capsula interna)', [1.7, 0.2, 0.2], 'si'],
  cso: ['Centro semiovale (fibre che si incrociano)', [1.0, 0.6, 0.5], 'ap'],
  gm: ['Sostanza grigia', [0.75, 0.7, 0.65], 'ap'],
  csf: ['Liquor', [3, 3, 3], 'lr']
};
const famd = l => { const md = (l[0] + l[1] + l[2]) / 3, n = Math.sqrt(l.reduce((a, x) => a + (x - md) ** 2, 0)), d = Math.sqrt(l.reduce((a, x) => a + x * x, 0)); return { md, fa: d ? Math.sqrt(1.5) * n / d : 0 }; };
function mriDif() {
  const s = def('dif', { b: 1000, mode: 'dwi', dti: 'cc', l: [1.75, 0.18, 0.17], dir: 'lr' });
  return `<section class="card sg-box"><h2>Immagini pesate in diffusione (DWI) e mappa ADC</h2>
    <p>Gradienti forti rendono il segnale sensibile al movimento casuale dell'acqua. Il valore <b>b</b> dice quanto: il segnale scende come e<sup>−b·ADC</sup>. Dove l'acqua si muove poco (edema citotossico dell'infarto acuto) il segnale resta alto in DWI e l'<b>ADC</b> è basso.</p>
    <div class="im-two"><div id="dwImg"></div><div>
      <div class="pills" id="dwMode"><button type="button" class="pill" data-m="dwi">Immagine DWI</button><button type="button" class="pill" data-m="adc">Mappa ADC</button></div>
      <label class="im-sl">valore b <b id="dwBv"></b><input type="range" id="dwB" min="0" max="2000" step="50" value="${s.b}"></label>
      <p class="small" id="dwTxt"></p>
      <p class="small mut">Diffusività in 10⁻³ mm²/s: parenchima 0,7 (traccia di circa 2,1 divisa per 3, Pierpaoli 1996), un po' più alta nella corteccia (0,8 qui). Liquor 3,0 e infarto 0,35 sono valori approssimati per la simulazione. A b = 0 l'immagine è pesata in T2: nelle prime ore l'infarto non si vede, come negli esperimenti di Moseley (1990) sul gatto.</p>
    </div></div></section>
    <section class="card sg-box"><h2>Il tensore di diffusione (DTI)</h2>
    <p>In ogni voxel si misura la diffusione in almeno sei direzioni e si ottiene un ellissoide: l'asse lungo indica la direzione delle fibre (autovettore principale), la lunghezza degli assi le diffusività (autovalori λ1, λ2, λ3). Da questi si calcolano <b>MD</b> (diffusività media) e <b>FA</b> (anisotropia frazionaria, da 0 a 1).</p>
    <div class="pills" id="dtPre">${Object.entries(DTI_PRE).map(([k, p]) => `<button type="button" class="pill" data-d="${k}">${H(p[0])}</button>`).join('')}</div>
    <div class="im-two"><svg viewBox="0 0 320 240" class="im-plot" id="dtSvg"></svg><div>
      ${[0, 1, 2].map(i => `<label class="im-sl">λ${i + 1} <b id="dtL${i}v"></b><input type="range" id="dtL${i}" min="0.05" max="3" step="0.05" value="${s.l[i]}"></label>`).join('')}
      <label class="im-sl">Direzione dell'asse lungo <select id="dtDir"><option value="lr">destra-sinistra (rosso)</option><option value="ap">avanti-indietro (verde)</option><option value="si">alto-basso (blu)</option></select></label>
      <dl class="sg-dl"><dt>MD</dt><dd id="dtMD"></dd><dt>FA</dt><dd id="dtFA"></dd></dl>
      <p class="small" id="dtTxt"></p>
      <p class="small mut">Formula: FA = √(3/2) · √Σ(λi − MD)² / √Σλi². I valori dei preset sono scelti per avere la MD del parenchima (Pierpaoli 1996) e mostrare alta e bassa anisotropia; non sono misure di un singolo studio.</p>
    </div></div>
    <p>La <b>trattografia</b> segue l'autovettore principale da un voxel all'altro e ricostruisce i fasci. Dove le fibre si incrociano (centro semiovale) l'ellissoide diventa rotondo e il tracciamento sbaglia più facilmente: per questo la FA bassa non vuol dire sempre danno.</p></section>`;
}
function mriDifUpd() {
  const s = ST.dif; save();
  const ks = ['gm', 'wm', 'csf', 'isc'], v = {};
  $('dwBv').textContent = s.b + ' s/mm²';
  ks.forEach(k => { const t = TIS[k], s0 = sig(t, 4000, 100, false, 0); v[k] = s.mode === 'adc' ? t.ADC / 3 : s0 * Math.exp(-s.b * t.ADC * 1e-3); });
  const mx = Math.max(...ks.map(k => v[k])) || 1, fill = {}; ks.forEach(k => { fill[k] = gray(v[k] / mx); });
  $('dwImg').innerHTML = slice(fill, { isc: true, scalp: s.mode === 'adc' ? '#000' : '#555' });
  document.querySelectorAll('#dwMode .pill').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.m === s.mode)));
  const c = v.isc / v.gm;
  $('dwTxt').innerHTML = s.mode === 'adc' ? 'Mappa ADC: l\'infarto acuto è <b>scuro</b> (diffusione ridotta), il liquor bianco. Serve a confermare che la luce in DWI sia vera restrizione.'
    : `Rapporto infarto / corteccia sana: <b>${c.toFixed(2)}</b>. ${s.b === 0 ? 'Con b = 0 l\'infarto acuto non si distingue.' : c > 1.3 ? 'L\'infarto è chiaro: la diffusione ridotta trattiene il segnale; il liquor, che diffonde molto, è scuro.' : 'Aumenta b per far risaltare l\'infarto.'}`;
  const l = s.l, r = famd(l);
  for (let i = 0; i < 3; i++) $('dtL' + i + 'v').textContent = l[i].toFixed(2) + ' ×10⁻³ mm²/s';
  $('dtMD').textContent = r.md.toFixed(2) + ' ×10⁻³ mm²/s'; $('dtFA').textContent = r.fa.toFixed(2);
  $('dtDir').value = s.dir;
  const col = { lr: [224, 49, 49], ap: [47, 158, 68], si: [25, 113, 194] }[s.dir], cc = `rgb(${col.map(x => Math.round(80 + (x - 80) * r.fa)).join(',')})`;
  const sx = 30 + 30 * l[0], sy = 30 + 30 * Math.max(l[1], l[2]), sy2 = 30 + 30 * Math.min(l[1], l[2]);
  const ax = s.dir === 'lr' ? 0 : s.dir === 'si' ? 90 : 35;
  $('dtSvg').innerHTML = `<rect width="320" height="240" fill="#fff"/><g transform="translate(160,120) rotate(${-ax})"><ellipse rx="${Math.min(sx, 140)}" ry="${Math.min(sy, 100)}" fill="${cc}" fill-opacity=".85" stroke="#343a40"/><ellipse rx="${Math.min(sx, 140)}" ry="${Math.min(sy2, 100) * 0.35}" fill="none" stroke="#343a40" stroke-dasharray="3 3"/><line x1="${-Math.min(sx, 140)}" x2="${Math.min(sx, 140)}" stroke="#212529" stroke-width="1.5"/></g><text x="10" y="20" class="sg-t">colore = direzione, intensità = FA</text>`;
  $('dtTxt').textContent = r.fa > 0.6 ? 'Anisotropia alta: fibre parallele e compatte, l\'acqua si muove soprattutto lungo gli assoni.' : r.fa > 0.25 ? 'Anisotropia intermedia: fibre meno ordinate o che si incrociano.' : 'Diffusione quasi uguale in tutte le direzioni (isotropa): sostanza grigia o liquor.';
}
function mriDifBind() {
  const s = ST.dif;
  $('dwMode').onclick = e => { const b = e.target.closest('[data-m]'); if (b) { s.mode = b.dataset.m; mriDifUpd(); } };
  $('dwB').oninput = () => { s.b = +$('dwB').value; mriDifUpd(); };
  $('dtPre').onclick = e => { const b = e.target.closest('[data-d]'); if (!b) return; const p = DTI_PRE[b.dataset.d]; s.l = p[1].slice(); s.dir = p[2]; for (let i = 0; i < 3; i++) $('dtL' + i).value = s.l[i]; mriDifUpd(); };
  for (let i = 0; i < 3; i++) $('dtL' + i).oninput = () => { s.l[i] = +$('dtL' + i).value; mriDifUpd(); };
  $('dtDir').onchange = () => { s.dir = $('dtDir').value; mriDifUpd(); };
  mriDifUpd();
}

/* fMRI: risposta canonica a due gamma (forma usata dai programmi di analisi, non una misura) */
const gam = (t, k) => { if (t <= 0) return 0; let f = 1; for (let i = 2; i < k; i++) f *= i; return Math.pow(t, k - 1) * Math.exp(-t) / f; };
const hrf = t => gam(t, 6) - gam(t, 16) / 6;
function mriFmri() {
  def('fm', { n: 1, isi: 12, dur: 1 });
  return `<section class="card sg-box"><h2>Dalla scarica dei neuroni al segnale BOLD</h2>
    <p>Quando un'area lavora arriva più sangue ossigenato di quanto ne serva: la <b>deossiemoglobina</b>, che è paramagnetica e spegne il segnale, si diluisce e il segnale T2* sale (Ogawa 1990, nel ratto). La risposta è lenta: sale dopo un paio di secondi, raggiunge il massimo diversi secondi dopo e poi scende sotto la linea di base.</p>
    <div class="im-two"><svg viewBox="0 0 440 230" class="im-plot" id="fmSvg"></svg><div>
      <label class="im-sl">Numero di stimoli <b id="fmNv"></b><input type="range" id="fmN" min="1" max="8" step="1"></label>
      <label class="im-sl">Distanza tra gli stimoli <b id="fmIv"></b><input type="range" id="fmI" min="1" max="20" step="1"></label>
      <label class="im-sl">Durata di ogni stimolo <b id="fmDv"></b><input type="range" id="fmD" min="1" max="16" step="1"></label>
      <p class="small" id="fmTxt"></p>
      <p class="small mut">Curva rossa = somma lineare della risposta canonica (modello a due funzioni gamma dei programmi di analisi). È un modello, non un dato: la forma vera cambia molto tra persone (Aguirre 1998).</p>
    </div></div>
    <div class="sg-body">
      <div class="sg-card"><h3>Cosa misura davvero</h3><p>Nella corteccia visiva della scimmia il BOLD segue i potenziali di campo locali meglio degli spike: riflette l'ingresso e l'elaborazione locale più che l'uscita (Logothetis 2001).</p></div>
      <div class="sg-card"><h3>Disegni a blocchi ed eventi</h3><p>Le risposte si sommano quasi linearmente (Boynton 1996), quindi da eventi brevi si ricostruisce la risposta. Funziona se gli eventi distano almeno circa 4 s; con stimoli lunghi la risposta non è più lineare (Glover 1999).</p></div>
      <div class="sg-card"><h3>Connettività a riposo</h3><p>Anche a riposo il segnale oscilla lentamente (sotto 0,1 Hz) e le oscillazioni sono correlate tra aree che lavorano insieme, come le due cortecce motorie (Biswal 1995). Da qui le reti come quella di default: aprile nel <button class="btn sm" type="button" data-atl="cs_dmn">Connettoma della mente</button>.</p></div>
    </div></section>`;
}
function mriFmriUpd() {
  const s = ST.fm; save();
  $('fmNv').textContent = s.n; $('fmIv').textContent = s.isi + ' s'; $('fmDv').textContent = s.dur + ' s';
  $('fmN').value = s.n; $('fmI').value = s.isi; $('fmD').value = s.dur;
  const T = Math.max(30, s.n * s.isi + s.dur + 24), dt = 0.25, N = Math.round(T / dt), y = new Float64Array(N + 1), st = new Uint8Array(N + 1);
  for (let k = 0; k < s.n; k++) for (let u = 0; u < s.dur; u += dt) { const i = Math.round((k * s.isi + u) / dt); if (i <= N) st[i] = 1; }
  for (let i = 0; i <= N; i++) if (st[i]) for (let j = i; j <= N; j++) y[j] += hrf((j - i) * dt) * dt;
  const mx = Math.max(0.05, ...y), mn = Math.min(0, ...y), X = t => 40 + t / T * 390, Y = v => 180 - (v - mn) / (mx - mn) * 150;
  let d = ''; for (let i = 0; i <= N; i++) d += (i ? 'L' : 'M') + X(i * dt).toFixed(1) + ',' + Y(y[i]).toFixed(1);
  let bars = ''; for (let k = 0; k < s.n; k++) bars += `<rect x="${X(k * s.isi)}" y="190" width="${Math.max(2, X(s.dur) - 40)}" height="10" fill="#1971c2"/>`;
  $('fmSvg').innerHTML = `<rect width="440" height="230" fill="#fff"/><line x1="40" y1="${Y(0)}" x2="430" y2="${Y(0)}" stroke="#adb5bd"/>${bars}<path d="${d}" fill="none" stroke="#e03131" stroke-width="2.2"/><text x="40" y="222" class="sg-t">0 s</text><text x="390" y="222" class="sg-t">${Math.round(T)} s</text><text x="44" y="24" class="sg-t">segnale BOLD previsto</text><text x="44" y="186" class="sg-t" fill="#1971c2">stimoli</text>`;
  let pk = 0; for (let i = 0; i <= N; i++) if (y[i] > y[pk]) pk = i;
  $('fmTxt').innerHTML = `Massimo previsto a <b>${(pk * dt).toFixed(1)} s</b> dall'inizio. ` + (s.n > 1 && s.isi < 4 ? 'Stimoli a meno di 4 s: le risposte si fondono e il modello lineare diventa poco affidabile (Glover 1999).' : s.dur >= 8 ? 'Stimolo lungo: si forma un plateau (disegno a blocchi); nella realtà qui la risposta smette di essere lineare.' : 'Stimoli ben separati: ogni risposta si vede da sola (disegno a eventi).');
}
function mriFmriBind() {
  const s = ST.fm;
  $('fmN').oninput = () => { s.n = +$('fmN').value; mriFmriUpd(); };
  $('fmI').oninput = () => { s.isi = +$('fmI').value; mriFmriUpd(); };
  $('fmD').oninput = () => { s.dur = +$('fmD').value; mriFmriUpd(); };
  mriFmriUpd();
}
function mriCli() {
  const C = [
    ['Ictus ischemico acuto', 'DWI chiara e ADC scuro già nei primi minuti-ore; T2 e FLAIR diventano positive più tardi. Negli esperimenti sul gatto: DWI a 45 minuti, T2 dopo 2-3 ore (Moseley 1990).', 'DWI + mappa ADC', 'gatto'],
    ['Emorragia intracerebrale', 'Le sequenze con eco di gradiente (T2*) e la SWI sentono il ferro del sangue. In uno studio su 200 pazienti con sintomi da ictus entro 6 ore la risonanza vedeva l\'emorragia acuta come la TC e in più le microemorragie croniche (Kidwell 2004).', 'T2* con eco di gradiente o SWI', 'uomo'],
    ['Sclerosi multipla', 'Lesioni ovali della sostanza bianca chiare in T2 e FLAIR. Per la diagnosi servono la disseminazione nello spazio (aree tipiche: periventricolare, corticale o iuxtacorticale, sottotentoriale, midollo) e nel tempo (lesioni che prendono e non prendono il gadolinio insieme, o lesioni nuove). Dal 2017 le bande oligoclonali possono sostituire la disseminazione nel tempo e contano anche le lesioni corticali e quelle sintomatiche (Thompson 2018).', 'FLAIR, T2, T1 con gadolinio, midollo', 'uomo'],
    ['Lesioni vicino al liquor', 'Con la FLAIR il liquor è nero e scompaiono gli artefatti del suo flusso: lesioni vicino ai ventricoli e alla corteccia si vedono meglio che in T2 (Hajnal 1992).', 'FLAIR', 'uomo'],
    ['Fasci di sostanza bianca', 'La trattografia ricostruisce fasci come il corticospinale prima di un intervento. Attenzione agli incroci di fibre, dove la FA è bassa anche nel tessuto sano (Pierpaoli 1996).', 'DTI', 'uomo'],
    ['Mappare una funzione', 'La fMRI localizza aree motorie o del linguaggio; misura una risposta del sangue lenta e indiretta, non l\'attività elettrica.', 'fMRI BOLD', 'uomo']
  ];
  const G = [
    ['w4', 'T1 spin-eco', 'Massa nell\'emisfero destro con bordo irregolare e centro disomogeneo; il ventricolo vicino è schiacciato.'],
    ['w1', 'T1 dopo contrasto', 'Il bordo della lesione si colora con il gadolinio: lì la barriera emato-encefalica è rotta. Il centro resta scuro.'],
    ['w42', 'T1 spin-eco con gadolinio', 'Piccola zona che prende contrasto vicino a una cavità scura piena di liquido.'],
    ['w20', 'T2', 'Grande lesione destra: tutto attorno il tessuto è chiaro, cioè ricco di acqua (edema o infiltrazione del tumore). La linea mediana è spostata.'],
    ['w27', 'FLAIR', 'Il liquor è nero, ma l\'area attorno alla lesione resta chiara: la FLAIR mostra l\'acqua del tessuto senza confonderla con quella dei ventricoli.'],
    ['w31', 'T2 FLAIR (strati di 3 mm)', 'Lesione sinistra ben delimitata e chiara, con un centro più scuro.'],
    ['w6', 'T2* eco di gradiente', 'Area molto scura e allargata nella parte posteriore: le sequenze T2* sono sensibili alla suscettibilità magnetica, come quella del sangue (Kidwell 2004; Haacke 2009).']
  ];
  return `<section class="card sg-box"><h2>Casi veri: glioblastoma</h2><p>Risonanze cliniche dell'Ivy Glioblastoma Atlas Project (Puchalski 2018). Le sequenze base di ogni esame per glioblastoma sono T1 prima e dopo il mezzo di contrasto, T2 e FLAIR (Shukla 2017; protocollo standard in Ellingson 2015). Le immagini sono di pazienti diversi: guarda che cosa cambia da una sequenza all'altra.</p>
    <div class="im-gal">${G.map(g => `<figure><img src="${BASE}gbm_${g[0]}.jpg" alt="Risonanza ${H(g[1])} di un paziente con glioblastoma" loading="lazy"><figcaption><b>${H(g[1])}.</b> ${H(g[2])}</figcaption></figure>`).join('')}</div>
    <p class="small mut">Le descrizioni dicono cosa si vede e perché la sequenza lo mostra; non sono referti.</p>${credit('gbm')}</section>
  <section class="card sg-box"><h2>Che sequenza chiedere e cosa cercare</h2><div class="sg-body">${C.map(c => `<div class="sg-card"><h3>${H(c[0])}</h3><p>${H(c[1])}</p><p class="small"><b>Sequenze:</b> ${H(c[2])} <span class="ev ev-${c[3]}">${SPN[c[3]]}</span></p></div>`).join('')}</div></section>`;
}
function mriFis() {
  return `<section class="card sg-box"><h2>Il principio in sei passi</h2><ol class="im-steps">
    <li><b>Protoni come piccoli magneti.</b> I nuclei di idrogeno dell'acqua e dei grassi hanno uno spin; nel campo statico B0 si orientano in media lungo il campo e creano una magnetizzazione netta.</li>
    <li><b>Precessione.</b> Ruotano attorno a B0 alla frequenza di Larmor, proporzionale al campo: circa 42,58 MHz per tesla, quindi circa 64 MHz a 1,5 T e 128 MHz a 3 T.</li>
    <li><b>Impulso a radiofrequenza.</b> Un impulso alla frequenza di Larmor ribalta la magnetizzazione nel piano trasversale, dove una bobina la può misurare.</li>
    <li><b>Rilassamento.</b> La componente longitudinale ricresce con il tempo T1; quella trasversale si spegne con il tempo T2 (T2* se si aggiungono le disomogeneità del campo).</li>
    <li><b>Codifica spaziale.</b> Gradienti di campo fanno cambiare frequenza e fase con la posizione; la trasformata di Fourier ricostruisce l'immagine.</li>
    <li><b>Contrasto.</b> TR, TE e TI scelgono quale proprietà pesa: T1, T2, densità protonica, diffusione, suscettibilità o ossigenazione del sangue.</li></ol>
    <p class="small mut">Fisica di base dei manuali di risonanza; i numeri sui tessuti sono nelle fonti qui sotto. A 3 T il T1 si allunga e il T2 si accorcia un poco rispetto a 1,5 T (Lu 2005; Stanisz 2005): per questo i parametri delle sequenze vanno adattati al campo.</p></section>`;
}
const MR_REND = { real: [mriReal, mriRealBind], seq: [mriSeq, mriSeqBind], dif: [mriDif, mriDifBind], fmri: [mriFmri, mriFmriBind], cli: [mriCli, null], fisica: [mriFis, null] };
function renderMri(host) {
  const t = MR_REND[def('mt', 'real')] ? ST.mt : (ST.mt = 'real');
  host.innerHTML = `<div class="im-page"><header class="im-h"><h2>Risonanza magnetica</h2><p>Come si forma il contrasto, come si legge l'immagine e cosa mostra nelle malattie. Muovi i parametri: le immagini sono calcolate con le equazioni del segnale e i tempi di rilassamento misurati a 3 T.</p></header>
    ${tabs('mrTabs', MR_TABS, t)}<div id="mrBody">${MR_REND[t][0]()}</div>
    ${quizHtml('mrQuiz', MR_Q)}${cardsHtml('mrFc', MR_C.length)}${fontiHtml('mri', 'Specie: le misure dei tempi di rilassamento, della diffusione nel cervello sano, della linearità del BOLD e i dati clinici sono sull\'uomo; il primo BOLD è nel ratto; il vantaggio precoce della DWI nell\'ischemia e il metodo del tensore su tessuto di gatto; il legame BOLD-potenziali di campo nella scimmia.')}</div>`;
  $('mrTabs').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; ST.mt = b.dataset.k; save(); renderMri(host); };
  host.querySelectorAll('[data-atl]').forEach(b => { b.onclick = () => { if (window.ATLAS) window.ATLAS.open('p3', b.dataset.atl); }; });
  bindQuiz('mrQuiz', MR_Q); bindCards('mrFc', MR_C, 'mrFc');
  try { if (MR_REND[t][1]) MR_REND[t][1](); } catch (e) { console.warn(e); }
}

/* =====================================================================
   MICROSCOPIA CONFOCALE
   ===================================================================== */
const CF_TABS = [['real', 'Immagini reali'], ['pin', 'Il foro e la sezione ottica'], ['camp', 'Campione virtuale'], ['col', 'Colocalizzazione'], ['mark', 'Marcatori e fluorofori'], ['oltre', 'Oltre il confocale']];
const MARK = {
  dapi: ['DAPI', 'Nuclei di tutte le cellule (si lega al DNA)', '#4dabf7'],
  neun: ['NeuN', 'Nuclei dei neuroni maturi', '#51cf66'],
  gfap: ['GFAP', 'Filamenti degli astrociti', '#ff6b6b'],
  iba1: ['Iba1', 'Microglia', '#f783ac'],
  dcx: ['DCX', 'Neuroblasti, neuroni appena nati', '#ffd43b'],
  fos: ['c-Fos', 'Nuclei dei neuroni attivati da poco', '#ffffff']
};
const CF_Q = [
  ['A cosa serve il foro (pinhole) davanti al rivelatore?', ['ad aumentare la luce raccolta', 'a scartare la luce che viene da fuori fuoco', 'a scegliere il colore'], 1, 'Solo la luce dal piano focale passa dal foro: così si ottiene una sezione ottica.'],
  ['Allargando molto il foro, l\'immagine…', ['diventa più nitida in profondità', 'si avvicina a quella di un microscopio a campo largo, con più alone', 'perde i colori'], 1, 'Più luce ma meno capacità di scartare il fuori fuoco.'],
  ['Quale marcatore NON colora le cellule di Purkinje?', ['NeuN', 'DAPI', 'Iba1'], 0, 'NeuN manca in Purkinje, cellule mitrali e fotorecettori (Mullen 1992, topo).'],
  ['Un coefficiente di Pearson vicino a 0 significa…', ['canali perfettamente sovrapposti', 'nessuna relazione lineare tra le intensità dei due canali', 'immagine saturata'], 1, 'Pearson va da −1 a +1; 0 = nessuna correlazione (Dunn 2011).'],
  ['Il passaggio di luce verde nel canale rosso (diafonia) fa…', ['sembrare maggiore la colocalizzazione', 'sparire il segnale', 'nulla'], 0, 'La diafonia crea una falsa sovrapposizione: va corretta o evitata con acquisizioni sequenziali (Manders 1993).'],
  ['Per vedere neuroni nati nell\'adulto si usa spesso…', ['GFAP', 'doublecortina (DCX)', 'MBP'], 1, 'DCX è espressa per poco nei neuroblasti e sparisce quando maturano (Brown 2003, ratto).']
];
const CF_C = [
  ['Confocal microscopy: what does the pinhole do?', 'It sits in a plane conjugate to the focal point and rejects out-of-focus light, so each image is an optical section; a larger pinhole gives more signal but thicker sections.'],
  ['Confocal vs widefield fluorescence?', 'Widefield collects light from all depths (haze); confocal scans a focused laser point and uses a pinhole, enabling z-stacks and 3D reconstruction (Amos & White 2003; Paddock 1999).'],
  ['What is a z-stack and a maximum-intensity projection?', 'A series of optical sections at different depths; the MIP keeps, for each pixel, the brightest value across the stack, giving a 2D overview while losing depth information.'],
  ['Pearson vs Manders colocalisation coefficients?', 'Pearson (−1 to +1) measures linear correlation of intensities; Manders M1/M2 give the fraction of each channel\'s signal overlapping the other above threshold (Manders 1993; Dunn 2011).'],
  ['Name two artefacts that inflate colocalisation.', 'Spectral bleed-through (cross-talk) between channels and low resolution / thick optical sections; also saturation. Use sequential acquisition and controls.'],
  ['NeuN: what does it label and where does it fail?', 'Neuronal nuclei in most neurons (mouse, cross-reactive in rat, chick, human); absent in cerebellar Purkinje cells, olfactory mitral cells and photoreceptors (Mullen 1992).'],
  ['GFAP: what does it label?', 'Main intermediate filament of mature astrocytes; strongly up-regulated in reactive astrogliosis (Eng 2000). Reactive states are not a simple A1/A2 split (Escartin 2021).'],
  ['Iba1: what does it label?', 'Microglia specifically (rat); up-regulated in activated microglia, peaking 7 days after facial nerve axotomy (Ito 1998).'],
  ['Doublecortin (DCX) as a marker?', 'Transiently expressed in neuroblasts / newborn neurons of the adult dentate gyrus and SVZ, lost as they mature; DCX+ cells decline with age (Brown 2003, rat).'],
  ['c-Fos immunostaining shows what?', 'Nuclei of recently activated neurons (visible ~3 h after stimulation in rat); used to map functional pathways (Sagar 1988).'],
  ['Why two-photon microscopy for deep or in vivo imaging?', 'Excitation only at the focal point (needs two photons at once), so no pinhole is needed and out-of-focus bleaching is avoided; infrared light penetrates deeper (Denk 1990).'],
  ['CLARITY and expansion microscopy in one line each?', 'CLARITY: tissue-hydrogel hybrid made transparent and antibody-permeable, whole mouse brain imaging (Chung 2013). ExM: swellable polymer physically enlarges the sample, ~70 nm effective resolution on a normal confocal (Chen 2015).']
];
/* campione virtuale: giro dentato schematico (campo 160 µm, profondità 30 µm) */
const N = 220;
let SAMPLE = null;
function buildSample() {
  const r = rng(7), O = [];
  for (let i = 0; i < 520; i++) {
    const x = r() * N, y = r() * N, inBand = Math.abs(y - (0.42 * N + 18 * Math.sin(x / 40))) < 22;
    if (!inBand && r() < 0.86) continue;
    const z = r() * 30, neu = inBand ? r() < 0.9 : r() < 0.25;
    O.push({ t: 'nuc', x, y, z, rx: 4 + r() * 1.5, ry: 3.2 + r() * 1.2, neu, fos: neu && r() < 0.12 });
  }
  for (let i = 0; i < 9; i++) { const x = r() * N, y = r() * N, z = r() * 30, br = []; for (let j = 0; j < 7; j++) br.push([r() * Math.PI * 2, 14 + r() * 18]); O.push({ t: 'ast', x, y, z, br }); }
  for (let i = 0; i < 8; i++) { const x = r() * N, y = r() * N, z = r() * 30, br = []; for (let j = 0; j < 5; j++) br.push([r() * Math.PI * 2, 10 + r() * 12, r() * 1.4 - 0.7]); O.push({ t: 'mic', x, y, z, br }); }
  for (let i = 0; i < 6; i++) { const x = 20 + r() * (N - 40), y0 = 0.42 * N + 18 * Math.sin(x / 40) + 24, z = r() * 30; O.push({ t: 'dcx', x, y: y0, z, len: 22 + r() * 16 }); }
  return O;
}
function splat(buf, x, y, rad, a) {
  const R = Math.ceil(rad * 2), s2 = 2 * rad * rad;
  for (let j = Math.max(0, Math.floor(y - R)); j <= Math.min(N - 1, Math.ceil(y + R)); j++)
    for (let i = Math.max(0, Math.floor(x - R)); i <= Math.min(N - 1, Math.ceil(x + R)); i++) { const d = (i - x) ** 2 + (j - y) ** 2; buf[j * N + i] += a * Math.exp(-d / s2); }
}
function line(buf, x, y, ang, len, w, a, bend) {
  let px = x, py = y, an = ang; const n = Math.ceil(len / 1.2);
  for (let k = 0; k < n; k++) { splat(buf, px, py, w, a * (1 - k / n * 0.5)); an += (bend || 0) / n; px += Math.cos(an) * 1.2; py += Math.sin(an) * 1.2; }
}
/* contributo di un oggetto alla profondità z: sezione ottica (confocale) o campo largo */
function weight(dz, mode, pin) {
  const zc = 1.2 + 1.6 * pin;
  if (mode === 'wf') return { a: 1 / (1 + Math.abs(dz) / 6), blur: 1 + Math.abs(dz) * 0.45 };
  return { a: Math.exp(-(dz * dz) / (2 * zc * zc)), blur: 1 + Math.abs(dz) * 0.15 };
}
function renderChannels(z, mode, pin) {
  const C = {}; for (const k in MARK) C[k] = new Float32Array(N * N);
  const planes = mode === 'mip' ? [3, 7, 11, 15, 19, 23, 27] : [z];
  const tmp = {}; for (const k in MARK) tmp[k] = new Float32Array(N * N);
  for (const zz of planes) {
    for (const k in MARK) tmp[k].fill(0);
    for (const o of SAMPLE) {
      const w = weight(o.z - zz, mode === 'mip' ? 'conf' : mode, pin); if (w.a < 0.02) continue;
      if (o.t === 'nuc') {
        const rr = (o.rx + o.ry) / 2 * w.blur, a = w.a / (w.blur * w.blur);
        splat(tmp.dapi, o.x, o.y, rr * 0.7, a);
        if (o.neu) splat(tmp.neun, o.x, o.y, rr * 0.8, a * 0.9);
        if (o.fos) splat(tmp.fos, o.x, o.y, rr * 0.55, a * 1.1);
      } else if (o.t === 'ast') {
        splat(tmp.gfap, o.x, o.y, 2.4 * w.blur, w.a); splat(tmp.dapi, o.x, o.y, 2.6 * w.blur, w.a * 0.8);
        o.br.forEach(([an, l]) => line(tmp.gfap, o.x, o.y, an, l, 0.9 * w.blur, w.a * 0.7 / w.blur, 0.4));
      } else if (o.t === 'mic') {
        splat(tmp.iba1, o.x, o.y, 2 * w.blur, w.a); splat(tmp.dapi, o.x, o.y, 2.2 * w.blur, w.a * 0.8);
        o.br.forEach(([an, l, b]) => line(tmp.iba1, o.x, o.y, an, l, 0.7 * w.blur, w.a * 0.6 / w.blur, b));
      } else if (o.t === 'dcx') {
        splat(tmp.dcx, o.x, o.y, 3 * w.blur, w.a); splat(tmp.dapi, o.x, o.y, 2.6 * w.blur, w.a * 0.8);
        line(tmp.dcx, o.x, o.y, -Math.PI / 2, o.len, 0.9 * w.blur, w.a * 0.7 / w.blur, 0.3);
      }
    }
    for (const k in MARK) { const c = C[k], t = tmp[k]; if (mode === 'mip') { for (let i = 0; i < c.length; i++) if (t[i] > c[i]) c[i] = t[i]; } else c.set(t); }
  }
  return C;
}
function cfCamp() {
  def('cf', { z: 15, mode: 'conf', pin: 1, gain: 1, on: { dapi: true, neun: true, gfap: true, iba1: false, dcx: false, fos: false }, hilo: false, bleach: 0 });
  return `<section class="card sg-box"><h2>Il campione virtuale: giro dentato dell'ippocampo</h2>
    <p>Una fetta spessa 30 µm, campo di circa 160 µm, marcata con sei colori. Accendi i canali, scendi in profondità con la sezione ottica, confronta con il campo largo e con la proiezione di massima intensità. Campione disegnato al computer per spiegare il metodo, non un'immagine vera.</p>
    <div class="im-two"><div><canvas id="cfCv" width="${N}" height="${N}" class="im-cv" aria-label="Immagine confocale simulata"></canvas><p class="small" id="cfInfo"></p></div><div>
      <div class="pills" id="cfMode"><button type="button" class="pill" data-m="conf">Sezione confocale</button><button type="button" class="pill" data-m="wf">Campo largo</button><button type="button" class="pill" data-m="mip">Proiezione (MIP)</button></div>
      <label class="im-sl">Profondità z <b id="cfZv"></b><input type="range" id="cfZ" min="0" max="30" step="0.5"></label>
      <label class="im-sl">Apertura del foro <b id="cfPv"></b><input type="range" id="cfP" min="0.3" max="5" step="0.1"></label>
      <label class="im-sl">Guadagno del rivelatore <b id="cfGv"></b><input type="range" id="cfG" min="0.3" max="4" step="0.1"></label>
      <label class="im-ck"><input type="checkbox" id="cfHL"> Tabella colori «hi-lo»: blu = zero, rosso = saturato</label>
      <button class="btn sm" type="button" id="cfBl">Scansiona 10 volte (fotosbiancamento)</button> <button class="btn sm" type="button" id="cfBr">Campione nuovo</button>
      <div class="im-ch" id="cfCh">${Object.entries(MARK).map(([k, m]) => `<label class="im-ck"><input type="checkbox" data-ch="${k}"> <i style="background:${m[2]}"></i><b>${m[0]}</b> <span class="small">${m[1]}</span></label>`).join('')}</div>
    </div></div>
    <p class="small" id="cfTxt"></p></section>`;
}
function cfCampUpd() {
  const s = ST.cf; save(); if (!SAMPLE) SAMPLE = buildSample();
  $('cfZ').value = s.z; $('cfP').value = s.pin; $('cfG').value = s.gain; $('cfHL').checked = s.hilo;
  $('cfZv').textContent = s.z + ' µm'; $('cfPv').textContent = s.pin.toFixed(1) + ' unità di Airy'; $('cfGv').textContent = '×' + s.gain.toFixed(1);
  $('cfZ').disabled = s.mode === 'mip'; $('cfP').disabled = s.mode === 'wf';
  document.querySelectorAll('#cfMode .pill').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.m === s.mode)));
  document.querySelectorAll('#cfCh [data-ch]').forEach(c => { c.checked = !!s.on[c.dataset.ch]; });
  const C = renderChannels(s.z, s.mode, s.pin), cv = $('cfCv'), ctx = cv.getContext ? cv.getContext('2d') : null, im0 = ctx && ctx.createImageData ? ctx.createImageData(N, N) : null, im = im0 && im0.data ? im0 : { data: new Uint8ClampedArray(N * N * 4) };
  const bl = Math.pow(0.93, s.bleach), noise = rng(11 + Math.round(s.z * 2)), lum = s.mode === 'conf' ? 0.6 + 0.25 * s.pin : 1;
  let sat = 0, tot = 0;
  for (let i = 0; i < N * N; i++) {
    let r = 0, g = 0, b = 0, mx = 0;
    for (const k in MARK) { if (!s.on[k]) continue; const v = C[k][i] * s.gain * bl * lum + (noise() - 0.5) * 0.04; const col = MARK[k][2]; const cr = parseInt(col.slice(1, 3), 16) / 255, cg = parseInt(col.slice(3, 5), 16) / 255, cb = parseInt(col.slice(5, 7), 16) / 255; const vv = Math.max(0, v); r += vv * cr; g += vv * cg; b += vv * cb; if (vv > mx) mx = vv; }
    if (mx > 0.02) { tot++; if (mx >= 1) sat++; }
    const p = i * 4;
    if (s.hilo) { const v = Math.min(1, mx); if (mx >= 1) { im.data[p] = 255; im.data[p + 1] = 0; im.data[p + 2] = 0; } else if (mx <= 0.01) { im.data[p] = 0; im.data[p + 1] = 0; im.data[p + 2] = 255; } else { const c = Math.round(v * 255); im.data[p] = im.data[p + 1] = im.data[p + 2] = c; } }
    else { im.data[p] = Math.min(255, r * 255); im.data[p + 1] = Math.min(255, g * 255); im.data[p + 2] = Math.min(255, b * 255); }
    im.data[p + 3] = 255;
  }
  if (im0 && im0.data) ctx.putImageData(im, 0, 0);
  const pct = tot ? sat / tot * 100 : 0;
  $('cfInfo').textContent = `Pixel saturati: ${pct.toFixed(1)}% del segnale.${s.bleach ? ` Fotosbiancamento: intensità al ${Math.round(bl * 100)}%.` : ''}`;
  $('cfTxt').innerHTML = s.mode === 'wf' ? '<b>Campo largo:</b> arriva luce da tutto lo spessore, le cellule sopra e sotto il fuoco fanno un alone che copre i dettagli.'
    : s.mode === 'mip' ? '<b>Proiezione di massima intensità:</b> per ogni pixel il valore più alto della pila. Bella panoramica, ma si perde la profondità: due cellule una sopra l\'altra sembrano toccarsi.'
      : `<b>Sezione ottica a ${s.z} µm:</b> ${s.pin <= 1.2 ? 'foro stretto, sezione sottile e pulita, ma meno luce (aumenta il guadagno o il rumore cresce).' : 'foro largo: più luce ma la sezione si ispessisce e torna un po\' di alone.'}` + (pct > 1 ? ' <b>Attenzione alla saturazione:</b> le intensità sopra il massimo sono perse e falsano misure e colocalizzazione.' : '');
}
function cfCampBind() {
  const s = ST.cf;
  $('cfMode').onclick = e => { const b = e.target.closest('[data-m]'); if (b) { s.mode = b.dataset.m; cfCampUpd(); } };
  $('cfZ').oninput = () => { s.z = +$('cfZ').value; cfCampUpd(); };
  $('cfP').oninput = () => { s.pin = +$('cfP').value; cfCampUpd(); };
  $('cfG').oninput = () => { s.gain = +$('cfG').value; cfCampUpd(); };
  $('cfHL').onchange = () => { s.hilo = $('cfHL').checked; cfCampUpd(); };
  $('cfBl').onclick = () => { s.bleach += 10; cfCampUpd(); };
  $('cfBr').onclick = () => { s.bleach = 0; cfCampUpd(); };
  $('cfCh').onchange = e => { const c = e.target.closest('[data-ch]'); if (c) { s.on[c.dataset.ch] = c.checked; cfCampUpd(); } };
  cfCampUpd();
}
/* foro e sezione ottica: schema ottico + profilo assiale */
function cfPin() {
  def('pin', { pin: 1, lam: 520, na: 1.4, n: 1.515 });
  return `<section class="card sg-box"><h2>Perché si chiama confocale</h2>
    <p>Un laser viene focalizzato in un punto del campione e la luce emessa torna indietro attraverso l'obiettivo. Davanti al rivelatore c'è un <b>foro</b> nello stesso piano coniugato del fuoco (con-focale): la luce che parte dal punto a fuoco converge nel foro e passa, quella che parte da sopra o sotto arriva sfocata e viene quasi tutta fermata. Il raggio scorre punto per punto (scansione) e il computer ricompone l'immagine.</p>
    <div class="im-two"><svg viewBox="0 0 420 300" class="im-plot" id="pnSvg"></svg><div>
      <label class="im-sl">Apertura del foro <b id="pnPv"></b><input type="range" id="pnP" min="0.3" max="5" step="0.1"></label>
      <label class="im-sl">Lunghezza d'onda di emissione <b id="pnLv"></b><input type="range" id="pnL" min="420" max="700" step="10"></label>
      <label class="im-sl">Apertura numerica dell'obiettivo <b id="pnNv"></b><input type="range" id="pnN" min="0.3" max="1.45" step="0.05"></label>
      <dl class="sg-dl"><dt>Risoluzione laterale</dt><dd id="pnRl"></dd><dt>Risoluzione assiale</dt><dd id="pnRa"></dd><dt>Luce raccolta</dt><dd id="pnLu"></dd></dl>
      <p class="small mut">Stime da manuale di ottica: laterale ≈ 0,61·λ/NA (criterio di Rayleigh, foro grande) che scende verso ≈ 0,4·λ/NA con foro molto piccolo; assiale ≈ 1,4·λ·n/NA² (olio n = 1,515 se NA &gt; 1, altrimenti aria o acqua). Ordini di grandezza, non valori di un microscopio preciso.</p>
    </div></div>
    <div class="sg-body">
      <div class="sg-card"><h3>Unità di Airy</h3><p>Il foro si misura in unità di Airy, cioè il diametro del disco di diffrazione di un punto. Un'unità è il compromesso usuale: quasi tutta la luce a fuoco passa, molto fuori fuoco viene scartato.</p></div>
      <div class="sg-card"><h3>Pila z</h3><p>Spostando il fuoco di poco alla volta si ottengono sezioni ottiche in serie: la pila z. Da lì si ricostruisce il volume in 3D o si fa una proiezione.</p></div>
      <div class="sg-card"><h3>Limiti</h3><p>La luce si disperde nel tessuto: oltre alcune decine di micrometri il segnale cala. Il laser sbianca i fluorofori e può danneggiare cellule vive. Il fuori fuoco viene comunque eccitato (e sbiancato), anche se non raccolto.</p></div>
    </div></section>`;
}
function cfPinUpd() {
  const s = ST.pin; save();
  $('pnP').value = s.pin; $('pnL').value = s.lam; $('pnN').value = s.na;
  $('pnPv').textContent = s.pin.toFixed(1) + ' unità di Airy'; $('pnLv').textContent = s.lam + ' nm'; $('pnNv').textContent = s.na.toFixed(2);
  const n = s.na > 1 ? 1.515 : s.na > 0.95 ? 1.33 : 1, f = clamp((s.pin - 0.3) / 1.2, 0, 1);
  const rl = (0.4 + 0.21 * f) * s.lam / s.na, ra = 1.4 * s.lam * n / (s.na * s.na) * (s.pin <= 1 ? 1 : 1 + 0.35 * (s.pin - 1));
  const luce = Math.round(100 * (1 - Math.exp(-1.6 * s.pin * s.pin)));
  $('pnRl').textContent = '≈ ' + Math.round(rl) + ' nm'; $('pnRa').textContent = '≈ ' + (ra / 1000).toFixed(2) + ' µm'; $('pnLu').textContent = luce + '% della luce a fuoco';
  const hw = 4 + s.pin * 6, out = clamp(s.pin / 5, 0.05, 1);
  $('pnSvg').innerHTML = `<rect width="420" height="300" fill="#fff"/>
    <rect x="20" y="240" width="380" height="40" fill="#e7f5ff" stroke="#74c0fc"/><text x="26" y="296" class="sg-t">campione</text>
    <line x1="20" y1="260" x2="400" y2="260" stroke="#1971c2" stroke-dasharray="4 3"/><text x="300" y="256" class="sg-t">piano focale</text>
    <ellipse cx="210" cy="200" rx="90" ry="10" fill="#dee2e6" stroke="#868e96"/><text x="306" y="204" class="sg-t">obiettivo</text>
    <path d="M210,260 L140,200 L210,60 M210,260 L280,200 L210,60" fill="none" stroke="#2f9e44" stroke-width="2"/>
    <path d="M150,248 L120,200 L${210 - 40},40 M270,248 L300,200 L${210 + 40},40" fill="none" stroke="#e03131" stroke-width="1.5" stroke-dasharray="5 3" opacity="${0.35 + 0.65 * out}"/>
    <rect x="20" y="56" width="${190 - hw}" height="8" fill="#343a40"/><rect x="${210 + hw}" y="56" width="${190 - hw}" height="8" fill="#343a40"/><text x="24" y="50" class="sg-t">foro (pinhole)</text>
    <rect x="160" y="14" width="100" height="22" rx="4" fill="#495057"/><text x="176" y="29" class="sg-t" fill="#fff">rivelatore</text>
    <text x="26" y="120" class="sg-t" fill="#2f9e44">luce dal fuoco: passa</text><text x="26" y="138" class="sg-t" fill="#e03131">luce fuori fuoco: ${out < 0.3 ? 'fermata' : out < 0.6 ? 'in parte passa' : 'passa quasi tutta'}</text>`;
}
function cfPinBind() {
  const s = ST.pin;
  $('pnP').oninput = () => { s.pin = +$('pnP').value; cfPinUpd(); };
  $('pnL').oninput = () => { s.lam = +$('pnL').value; cfPinUpd(); };
  $('pnN').oninput = () => { s.na = +$('pnN').value; cfPinUpd(); };
  cfPinUpd();
}
/* colocalizzazione: coefficienti calcolati sui pixel */
const CN = 140;
function cfCol() {
  def('col', { f: 0.5, bt: 0, thr: 0.15 });
  return `<section class="card sg-box"><h2>Due proteine sono nello stesso posto?</h2>
    <p>Due canali: verde (proteina A) e magenta (proteina B). Scegli quanta parte dei punti di B sta sugli stessi punti di A, aggiungi la diafonia (luce del verde che finisce nel canale magenta) e guarda come cambiano i coefficienti, calcolati davvero sui pixel dell'immagine.</p>
    <div class="im-two"><div class="im-cc"><canvas id="clCv" width="${CN}" height="${CN}" class="im-cv"></canvas><canvas id="clSc" width="128" height="128" class="im-cv" aria-label="Diagramma di dispersione delle intensità"></canvas></div><div>
      <label class="im-sl">Punti di B sovrapposti ad A <b id="clFv"></b><input type="range" id="clF" min="0" max="1" step="0.05"></label>
      <label class="im-sl">Diafonia dal verde al magenta <b id="clBv"></b><input type="range" id="clB" min="0" max="0.6" step="0.02"></label>
      <label class="im-sl">Soglia per Manders <b id="clTv"></b><input type="range" id="clT" min="0.02" max="0.5" step="0.01"></label>
      <dl class="sg-dl"><dt>Pearson (r)</dt><dd id="clR"></dd><dt>Manders M1</dt><dd id="clM1"></dd><dt>Manders M2</dt><dd id="clM2"></dd></dl>
      <p class="small" id="clTxt"></p>
      <p class="small mut">Pearson: correlazione delle intensità, da −1 a +1, senza soglia. M1: frazione del segnale verde che cade dove il magenta supera la soglia; M2 il contrario (Manders 1993; Dunn 2011). A destra il diagramma di dispersione: ogni pixel è un punto (verde sull'asse x, magenta sull'asse y).</p>
    </div></div></section>`;
}
function cfColUpd() {
  const s = ST.col; save();
  $('clF').value = s.f; $('clB').value = s.bt; $('clT').value = s.thr;
  $('clFv').textContent = Math.round(s.f * 100) + '%'; $('clBv').textContent = Math.round(s.bt * 100) + '%'; $('clTv').textContent = s.thr.toFixed(2);
  const r = rng(3), A = new Float32Array(CN * CN), B = new Float32Array(CN * CN), sp = (buf, x, y, a) => { for (let j = Math.max(0, Math.floor(y - 5)); j < Math.min(CN, y + 5); j++) for (let i = Math.max(0, Math.floor(x - 5)); i < Math.min(CN, x + 5); i++) buf[j * CN + i] += a * Math.exp(-((i - x) ** 2 + (j - y) ** 2) / 5); };
  const pts = []; for (let k = 0; k < 70; k++) pts.push([4 + r() * (CN - 8), 4 + r() * (CN - 8), 0.6 + r() * 0.4, r()]);
  for (const [x, y, a, u] of pts) { sp(A, x, y, a); if (u < s.f) sp(B, x + (r() - 0.5), y + (r() - 0.5), 0.5 + r() * 0.5); else sp(B, 4 + r() * (CN - 8), 4 + r() * (CN - 8), 0.5 + r() * 0.5); }
  const nz = rng(5);
  for (let i = 0; i < A.length; i++) { A[i] = clamp(A[i] + (nz() - 0.5) * 0.06, 0, 1.2); B[i] = clamp(B[i] + s.bt * A[i] + (nz() - 0.5) * 0.06, 0, 1.2); }
  let ma = 0, mb = 0; for (let i = 0; i < A.length; i++) { ma += A[i]; mb += B[i]; } ma /= A.length; mb /= A.length;
  let sab = 0, saa = 0, sbb = 0, m1n = 0, m1d = 0, m2n = 0, m2d = 0;
  for (let i = 0; i < A.length; i++) { const a = A[i] - ma, b = B[i] - mb; sab += a * b; saa += a * a; sbb += b * b; if (A[i] > s.thr) { m1d += A[i]; if (B[i] > s.thr) m1n += A[i]; } if (B[i] > s.thr) { m2d += B[i]; if (A[i] > s.thr) m2n += B[i]; } }
  const pr = sab / Math.sqrt(saa * sbb), M1 = m1d ? m1n / m1d : 0, M2 = m2d ? m2n / m2d : 0;
  $('clR').textContent = pr.toFixed(2); $('clM1').textContent = M1.toFixed(2); $('clM2').textContent = M2.toFixed(2);
  const ctx = $('clCv').getContext ? $('clCv').getContext('2d') : null;
  if (ctx && ctx.createImageData && ctx.createImageData(1, 1).data) {
  const im = ctx.createImageData(CN, CN);
  for (let i = 0; i < A.length; i++) { const a = Math.min(1, A[i]), b = Math.min(1, B[i]), p = i * 4; im.data[p] = b * 255; im.data[p + 1] = a * 255; im.data[p + 2] = b * 255; im.data[p + 3] = 255; }
  ctx.putImageData(im, 0, 0);
  const sc = $('clSc').getContext('2d'), hs = new Float32Array(128 * 128);
  for (let i = 0; i < A.length; i++) { const x = Math.min(127, Math.floor(A[i] / 1.2 * 127)), y = 127 - Math.min(127, Math.floor(B[i] / 1.2 * 127)); hs[y * 128 + x]++; }
  const si = sc.createImageData(128, 128);
  for (let i = 0; i < hs.length; i++) { const v = hs[i] ? Math.min(255, 60 + Math.log(1 + hs[i]) * 45) : 0, p = i * 4; si.data[p] = v; si.data[p + 1] = v; si.data[p + 2] = v; si.data[p + 3] = 255; }
  sc.putImageData(si, 0, 0);
  }
  $('clTxt').innerHTML = s.bt > 0.2 && s.f < 0.3 ? '<b>Falsa colocalizzazione:</b> le proteine sono in posti diversi ma la diafonia porta il verde nel canale magenta e i coefficienti salgono. Controllo: acquisire i canali uno alla volta (sequenziale) e usare campioni con un solo marcatore.'
    : pr > 0.6 ? 'Forte relazione: nel diagramma i punti si allineano su una diagonale.' : pr > 0.25 ? 'Sovrapposizione parziale: nel diagramma si vedono due bracci lungo gli assi e una diagonale.' : 'Poca sovrapposizione: i punti stanno lungo gli assi, ogni canale brilla dove l\'altro è spento.';
}
function cfColBind() {
  const s = ST.col;
  $('clF').oninput = () => { s.f = +$('clF').value; cfColUpd(); };
  $('clB').oninput = () => { s.bt = +$('clB').value; cfColUpd(); };
  $('clT').oninput = () => { s.thr = +$('clT').value; cfColUpd(); };
  cfColUpd();
}
function cfMark() {
  const M = [
    ['NeuN', 'Nuclei (e un po\' di citoplasma) di quasi tutti i neuroni maturi', 'Compare quando il neurone smette di dividersi. Manca in cellule di Purkinje, cellule mitrali del bulbo olfattivo e fotorecettori: non usarlo per contarle.', 'topo', 'Mullen 1992'],
    ['GFAP', 'Filamenti intermedi degli astrociti', 'Aumenta molto nell\'astrogliosi reattiva. Non colora tutto l\'astrocita (le ramificazioni fini restano scure) e non tutti gli astrociti a riposo. Gli stati reattivi non si dividono in A1 e A2.', 'manuale', 'Eng 2000; Escartin 2021'],
    ['Iba1', 'Microglia (corpo e ramificazioni)', 'Specifico della microglia tra le cellule del cervello; aumenta nella microglia attivata (picco a 7 giorni dopo il taglio del nervo faciale).', 'ratto', 'Ito 1998'],
    ['Doublecortina (DCX)', 'Neuroblasti e neuroni appena nati', 'Espressa per poco: sparisce quando il neurone matura. Nel ratto le cellule DCX+ del giro dentato calano con l\'età.', 'ratto', 'Brown 2003'],
    ['c-Fos', 'Nuclei dei neuroni attivati', 'Proteina di un gene precoce: si vede alcune ore dopo l\'attività (3 ore nel lavoro originale). Mappa quali vie si sono accese, non quando di preciso.', 'ratto', 'Sagar 1988'],
    ['DAPI', 'DNA di tutti i nuclei', 'Colorante, non anticorpo: serve a contare le cellule e a capire la struttura degli strati.', 'manuale', 'Lichtman & Conchello 2005'],
    ['GFP e varianti', 'Proteine espresse dalle cellule stesse (topi transgenici, virus)', 'Diversi colori si distinguono con i filtri giusti; la variante più spostata verso il rosso del lavoro del 1996 ha picchi a 504/514 nm.', 'cellule', 'Heim & Tsien 1996']
  ];
  return `<section class="card sg-box"><h2>Cosa colora cosa</h2><div class="im-tw"><table class="im-tab"><thead><tr><th>Marcatore</th><th>Colora</th><th>Da sapere</th><th>Fonte</th></tr></thead><tbody>${M.map(m => `<tr><td><b>${H(m[0])}</b></td><td>${H(m[1])}</td><td>${H(m[2])}</td><td><span class="ev ev-${m[3] === 'cellule' ? 'stima' : m[3]}">${SPN[m[3]]}</span> ${H(m[4])}</td></tr>`).join('')}</tbody></table></div></section>
  <section class="card sg-box"><h2>Più colori insieme</h2><ul class="im-steps">
    <li><b>Ogni fluoroforo ha uno spettro</b>: si eccita con una luce e ne emette una di lunghezza d'onda maggiore. Si scelgono colori con spettri ben separati e si abbinano alle righe dei laser del microscopio (comunemente blu-viola, blu, verde-giallo e rosso).</li>
    <li><b>Anticorpi primari di specie diverse</b> (per esempio coniglio e topo) e secondari coniugati a colori diversi: così ogni proteina ha il suo colore.</li>
    <li><b>Acquisizione sequenziale</b>: un laser e un canale alla volta per ridurre la diafonia.</li>
    <li><b>Controlli</b>: senza anticorpo primario (fondo aspecifico), un solo marcatore per volta (diafonia), stesse impostazioni di guadagno e laser per tutte le immagini da confrontare, niente pixel saturati.</li></ul>
    <p class="small mut">Principi da Paddock 1999 e Lichtman & Conchello 2005. Le lunghezze d'onda esatte dipendono dal fluoroforo e dal microscopio: si leggono nelle schede del produttore.</p></section>`;
}
function cfOltre() {
  const O = [
    ['Microscopio a due fotoni', 'La molecola si eccita solo assorbendo due fotoni infrarossi insieme, cosa che succede solo nel punto di fuoco: niente foro, meno sbiancamento fuori fuoco, più profondità. È lo strumento per guardare neuroni e dendriti nel cervello vivo.', 'Denk 1990', 'cellule'],
    ['CLARITY e tessuti trasparenti', 'Il tessuto viene legato a un gel e privato dei lipidi: diventa trasparente e gli anticorpi entrano in profondità. Si fotografa un cervello di topo intero senza tagliarlo; funziona anche su tessuto umano.', 'Chung 2013', 'topo'],
    ['Microscopia di espansione', 'Un polimero che si gonfia allarga fisicamente il campione in modo uniforme: con un confocale normale si arriva a circa 70 nm di risoluzione apparente.', 'Chen 2015', 'topo'],
    ['Come è nato il confocale', 'L\'idea vincente fu far scorrere il raggio laser sul campione invece di muovere il campione, con un ingrandimento alto davanti al rivelatore per poter usare un foro macroscopico.', 'Amos & White 2003', 'manuale']
  ];
  return `<section class="card sg-box"><h2>Oltre il confocale</h2><div class="sg-body">${O.map(o => `<div class="sg-card"><h3>${H(o[0])}</h3><p>${H(o[1])}</p><p class="small"><span class="ev ev-${o[3] === 'cellule' ? 'stima' : o[3]}">${SPN[o[3]]}</span> ${H(o[2])}</p></div>`).join('')}</div>
  <p>Dal confocale al connettoma: le stesse idee (sezioni ottiche, più colori, ricostruzione 3D) servono a seguire gli assoni da un'area all'altra. Le vie ricostruite le trovi nel <button class="btn sm" type="button" data-atl3="c3">Connettoma</button>.</p></section>`;
}
/* immagini reali di fluorescenza (Allen Mouse Brain Connectivity Atlas) */
const SEZ_N = [126, 118, 110, 102, 94, 86, 78, 70, 62, 54, 46, 38, 30, 22, 14, 6];
const ZOOM = {
  inj: ['conn_iniezione.jpg', 'Sito di iniezione nella corteccia visiva', 1.4 * 1600 / 1200, 'Al centro i neuroni infettati dal virus sono così tanti e luminosi che il rivelatore satura (accendi «hi-lo»): le misure di intensità lì non valgono. Ai bordi si distinguono i singoli assoni.'],
  thal: ['conn_talamo.jpg', 'Assoni che arrivano nel talamo', 1.4 * 1600 / 1200, 'Gli assoni della corteccia scendono in fasci e formano grappoli di terminazioni in nuclei del talamo: è una proiezione cortico-talamica vista direttamente.'],
  cell: ['conn_cellule.jpg', 'Dettaglio alla risoluzione piena', 0.35, 'Fibre sottili marcate in verde che corrono parallele; i corpi cellulari non marcati restano come ombre scure nel fondo rosso. Un pixel originale = 0,35 µm.']
};
function cfReal() {
  def('creal', { s: 10, z: 'inj', ch: 'both', hl: false });
  return `<section class="card sg-box"><h2>Fluorescenza vera: un assone alla volta</h2>
    <p>Un virus (AAV) che fa produrre la proteina fluorescente verde EGFP è stato iniettato nella corteccia visiva di un topo; i neuroni infettati si riempiono di verde fino alla punta degli assoni. Il cervello intero è stato fotografato alternando un taglio e una scansione al microscopio a due fotoni (tomografia seriale, Ragan 2012; Oh 2014). Il rosso è il fondo: l'autofluorescenza del tessuto.</p>
    <p class="small mut">L'Allen Institute non mette a disposizione in questo modo tessuto cerebrale fotografato al confocale: queste immagini sono a due fotoni, che dà anch'esso sezioni ottiche (vedi «Oltre il confocale»). Canali, saturazione e scala si leggono allo stesso modo.</p>
    <h3>Il cervello in 16 sezioni coronali</h3>
    <label class="im-sl">Dalla fronte alla nuca: sezione <b id="crSv"></b><input type="range" id="crS" min="0" max="15" step="1"></label>
    <div class="im-tile im-conn" id="crSez" role="img" aria-label="Sezione coronale di cervello di topo in fluorescenza"></div>
    <p class="small" id="crSt"></p>
    <h3>Ingrandimenti</h3>
    <div class="pills" id="crZ">${Object.entries(ZOOM).map(([k, z]) => `<button type="button" class="pill" data-z="${k}">${H(z[1])}</button>`).join('')}</div>
    <div class="pills" id="crCh"><button type="button" class="pill" data-ch="both">Due canali</button><button type="button" class="pill" data-ch="g">Solo verde (EGFP)</button><button type="button" class="pill" data-ch="r">Solo rosso (fondo)</button></div>
    <label class="im-ck"><input type="checkbox" id="crHL"> Tabella colori «hi-lo» sul verde: rosso = saturato, blu = zero</label>
    <div class="im-zoom"><canvas id="crCv" class="im-cv im-big" aria-label="Ingrandimento di fluorescenza"></canvas><div class="im-bar" id="crBar"></div></div>
    <p class="small" id="crTxt"></p>${credit('conn')}</section>`;
}
let crImg = null, crKey = '';
function cfRealUpd() {
  const s = ST.creal; save();
  $('crS').value = s.s; $('crSv').textContent = `${s.s + 1} di 16`;
  const c = 4, x = s.s % c, y = Math.floor(s.s / c);
  Object.assign($('crSez').style, { aspectRatio: '500/375', backgroundImage: `url('${BASE}conn_sezioni.jpg')`, backgroundSize: '400% 400%', backgroundPosition: `${x / 3 * 100}% ${y / 3 * 100}%` });
  const n = SEZ_N[s.s];
  $('crSt').textContent = n > 78 ? 'Parte anteriore: niente verde, la corteccia visiva non proietta qui in modo visibile a questo ingrandimento.' : n >= 38 ? 'Qui c\'è il verde: il sito di iniezione nella corteccia posteriore e gli assoni che scendono verso talamo e mesencefalo.' : 'Parte più posteriore: cervelletto e tronco, poco o nessun segnale.';
  document.querySelectorAll('#crZ .pill').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.z === s.z)));
  document.querySelectorAll('#crCh .pill').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.ch === s.ch)));
  $('crHL').checked = s.hl;
  const z = ZOOM[s.z], um = s.z === 'cell' ? 50 : 200, px = um / z[2], cv = $('crCv');
  $('crBar').innerHTML = `<i style="width:${(px / (s.z === 'cell' ? 1400 : 1200) * 100).toFixed(2)}%"></i><span>${um} µm</span>`;
  $('crTxt').textContent = z[3];
  const draw = () => {
    if (!crImg || !crImg.complete || !crImg.naturalWidth) return;
    cv.width = crImg.naturalWidth; cv.height = crImg.naturalHeight;
    const ctx = cv.getContext ? cv.getContext('2d') : null; if (!ctx || !ctx.drawImage) return;
    ctx.drawImage(crImg, 0, 0);
    if (s.ch === 'both' && !s.hl) return;
    let im; try { im = ctx.getImageData(0, 0, cv.width, cv.height); } catch (e) { return; }
    if (!im || !im.data) return;
    const d = im.data; let sat = 0;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i + 1];
      if (s.hl) { if (g >= 250) { d[i] = 255; d[i + 1] = 0; d[i + 2] = 0; sat++; } else if (g <= 8) { d[i] = 0; d[i + 1] = 0; d[i + 2] = 255; } else { d[i] = d[i + 1] = d[i + 2] = g; } }
      else if (s.ch === 'g') { d[i] = 0; d[i + 2] = 0; } else if (s.ch === 'r') { d[i + 1] = 0; d[i + 2] = 0; }
    }
    ctx.putImageData(im, 0, 0);
    if (s.hl) $('crTxt').textContent = `${z[3]} Pixel verdi saturati: ${(sat / (d.length / 4) * 100).toFixed(1)}%.`;
  };
  if (crKey !== s.z) { crKey = s.z; crImg = new Image(); crImg.onload = draw; crImg.src = BASE + z[0]; } else draw();
}
function cfRealBind() {
  const s = ST.creal;
  $('crS').oninput = () => { s.s = +$('crS').value; cfRealUpd(); };
  $('crZ').onclick = e => { const b = e.target.closest('[data-z]'); if (b) { s.z = b.dataset.z; cfRealUpd(); } };
  $('crCh').onclick = e => { const b = e.target.closest('[data-ch]'); if (b) { s.ch = b.dataset.ch; cfRealUpd(); } };
  $('crHL').onchange = () => { s.hl = $('crHL').checked; cfRealUpd(); };
  crKey = ''; cfRealUpd();
}
const CF_REND = { real: [cfReal, cfRealBind], pin: [cfPin, cfPinBind], camp: [cfCamp, cfCampBind], col: [cfCol, cfColBind], mark: [cfMark, null], oltre: [cfOltre, null] };
function renderConf(host) {
  const t = CF_REND[def('ct', 'real')] ? ST.ct : (ST.ct = 'real');
  host.innerHTML = `<div class="im-page"><header class="im-h"><h2>Microscopia confocale</h2><p>Come si ottiene una sezione ottica, come si legge un'immagine a più colori del tessuto nervoso e come si misura se due proteine stanno insieme. Le immagini sono simulate per spiegare il metodo; i fatti sui marcatori vengono dagli articoli originali.</p></header>
    ${tabs('cfTabs', CF_TABS, t)}<div id="cfBody">${CF_REND[t][0]()}</div>
    ${quizHtml('cfQuiz', CF_Q)}${cardsHtml('cfFc', CF_C.length)}${fontiHtml('conf', 'Specie: NeuN caratterizzato nel topo (riconosce anche ratto, pollo, uomo); Iba1, doublecortina e c-Fos nel ratto; CLARITY e espansione su cervello di topo; due fotoni su cellule in coltura. Le rassegne di metodo valgono per qualsiasi campione.')}</div>`;
  $('cfTabs').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; ST.ct = b.dataset.k; save(); renderConf(host); };
  host.querySelectorAll('[data-atl3]').forEach(b => { b.onclick = () => { if (window.ATLAS) window.ATLAS.open(b.dataset.atl3); }; });
  bindQuiz('cfQuiz', CF_Q); bindCards('cfFc', CF_C, 'cfFc');
  try { if (CF_REND[t][1]) CF_REND[t][1](); } catch (e) { console.warn(e); }
}

window.ATLAS_PAGES = Object.assign(window.ATLAS_PAGES || {}, {
  mri: { render: renderMri }, conf: { render: renderConf }
});
window.IMAGING = { TIS, SEQ, sig, tiNull, famd, hrf, FONTI, MR_C, CF_C, MR_Q, CF_Q };
/* se l'atlante è già aperto su una di queste sezioni, ridisegna */
if (window.ATLAS && document.getElementById('aPage') && !document.getElementById('aPage').hidden) { const p = document.querySelector('#aTabs .tab.on, #aSez .asz.on'); if (p) p.click(); }
})();
