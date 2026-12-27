/* Tavole dei meccanismi psicologici: paura e condizionamento, ricompensa ed errore di predizione, stress;
   e «dal cervello al corpo» (psicofisiologia): trasalimento, conduttanza cutanea, cuore e vago.
   Si aggiungono a quelle di neuroscienze (window.MECT) e usano lo stesso motore (web/tavole.js):
   racconto a passi, quiz «trova la struttura», schede delle parti, video nella sezione Video. */
(function () {
if (!window.MECT || !window.MECT.F) return;
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
/* primitive di disegno (stesso stile di mectav.js) */
function L(k, ax, ay, lx, ly, txt, anc) {
  const a = anc || (lx < ax - 2 ? 'end' : lx > ax + 2 ? 'start' : 'middle');
  const tx = lx + (a === 'end' ? -4 : a === 'start' ? 4 : 0), lines = String(txt).split('\n');
  const ty = ly + 4 - (lines.length - 1) * 7;
  return `<g class="tl" data-p="${k}"><path d="M${ax} ${ay}L${lx} ${ly}"/><circle cx="${ax}" cy="${ay}" r="1.6"/><text x="${tx}" y="${ty}" text-anchor="${a}">${lines.map((t, i) => `<tspan x="${tx}" dy="${i ? 14 : 0}">${H(t)}</tspan>`).join('')}</text></g>`;
}
function LT(k, x, y, txt, anc = 'middle', cls = '') {
  const lines = String(txt).split('\n'), ty = y + 4 - (lines.length - 1) * 7;
  return `<g class="tl nl ${cls}" data-p="${k}"><text x="${x}" y="${ty}" text-anchor="${anc}">${lines.map((t, i) => `<tspan x="${x}" dy="${i ? 14 : 0}">${H(t)}</tspan>`).join('')}</text></g>`;
}
const P = (k, inner) => `<g class="tp" data-p="${k}">${inner}</g>`;
const T = (x, y, t, a = 'middle', cls = 'tt') => `<text class="${cls}" x="${x}" y="${y}" text-anchor="${a}">${H(t)}</text>`;
const defs = `<defs><marker id="psA" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker><marker id="psT" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M5 0V10" stroke="context-stroke" stroke-width="2.5"/></marker></defs>`;
const box = (x, y, w, h, f, s, txt, cls = 'tt') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="${f}" stroke="${s}" stroke-width="1.4"/>${String(txt).split('\n').map((t, i, a) => T(x + w / 2, y + h / 2 + 4 + (i - (a.length - 1) / 2) * 14, t, 'middle', cls)).join('')}`;
const arrow = (d, c, w = 2.4, extra = '') => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" marker-end="url(#psA)" ${extra}/>`;
const inhib = (d, c) => `<path d="${d}" stroke="${c}" stroke-width="2.4" fill="none" stroke-dasharray="7 4" marker-end="url(#psT)"/>`;

const F = {};

/* ---------- PAURA ---------- */
F.paura = {
  titolo: 'Il circuito della paura: via breve, via lunga e condizionamento', gruppo: 'Meccanismi psicologici', w: 900, h: 580,
  didascalia: '(A) Uno stimolo minaccioso arriva al talamo sensoriale e da lì all\'amigdala per due strade: la via breve, diretta, veloce e grossolana, e la via lunga che passa per la corteccia, più lenta e precisa (LeDoux; circuito descritto nel ratto, confermato nelle linee generali nell\'uomo). L\'ippocampo aggiunge il contesto, la corteccia prefrontale ventromediale frena la risposta. (B) Il nucleo centrale dell\'amigdala attiva in parallelo le risposte del corpo. (C) Il condizionamento alla paura: un tono neutro associato a una scossa diventa da solo capace di scatenare la paura.',
  svg() {
    let s = defs + T(20, 30, 'A', 'start', 'pan') + T(740, 230, 'B', 'start', 'pan') + T(20, 470, 'C', 'start', 'pan');
    s += P('stim', `<circle cx="70" cy="170" r="38" fill="#fff4e6" stroke="#d9480f" stroke-width="1.4"/><path d="M42 182c8-16 18 10 28-4s18 10 26-6" stroke="#2b8a3e" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="96" cy="171" r="3" fill="#2b8a3e"/>`) + L('stim', 70, 132, 70, 96, 'Stimolo\n(un serpente)', 'middle');
    s += P('tal', box(210, 145, 120, 50, '#e7f5ff', '#1971c2', 'Talamo\nsensoriale', 'sm')) + L('tal', 270, 195, 230, 236, 'Talamo', 'end');
    s += P('ctx', box(380, 40, 170, 50, '#f3f0ff', '#6741d9', 'Corteccia sensoriale', 'sm')) + L('ctx', 550, 60, 600, 46, 'Corteccia sensoriale', 'start');
    s += P('amy', `<ellipse cx="520" cy="300" rx="100" ry="62" fill="#fff5f5" stroke="#c92a2a" stroke-width="1.6"/>`) + L('amy', 470, 355, 440, 380, 'Amigdala', 'end');
    s += P('la', `<ellipse cx="482" cy="290" rx="40" ry="27" fill="#ffc9c9" stroke="#e03131"/>${T(482, 294, 'LA', 'middle', 'dn')}`);
    s += P('cea', `<ellipse cx="566" cy="316" rx="36" ry="25" fill="#ffa8a8" stroke="#c92a2a"/>${T(566, 320, 'CeA', 'middle', 'dn')}`);
    s += `<path d="M520 296L532 306" stroke="#c92a2a" stroke-width="2" marker-end="url(#psA)"/>`;
    s += P('hip', `<path d="M250 410c20-30 60-34 90-20s50 10 62-6" stroke="#e8590c" stroke-width="14" fill="none" stroke-linecap="round" opacity=".55"/>`) + L('hip', 300, 396, 240, 440, 'Ippocampo (contesto)', 'end');
    s += P('vm', box(620, 120, 160, 50, '#ebfbee', '#2f9e44', 'Prefrontale\nventromediale', 'sm')) + L('vm', 780, 145, 820, 120, 'vmPFC', 'start');
    s += P('low', arrow('M110 170L208 170M300 196C340 250 400 284 440 290', '#e03131', 3));
    s += P('high', arrow('M270 144C290 100 330 70 378 66M465 92C470 160 476 220 480 262', '#6741d9', 2.4));
    s += P('hipa', arrow('M402 384C430 366 452 342 468 318', '#e8590c', 2.2));
    s += P('pfci', inhib('M690 172C650 220 616 262 600 292', '#2f9e44'));
    s += L('low', 360, 254, 330, 290, 'Via breve\n(< 15 ms nel ratto)', 'end') + L('high', 470, 150, 420, 160, 'Via lunga\n(più lenta)', 'end');
    const outs = [['lh', 'Ipotalamo laterale', 'Battito e pressione ↑'], ['pvn', 'Nucleo paraventricolare', 'Cortisolo ↑'], ['pag', 'Grigio periacqueduttale', 'Immobilità (freezing)'], ['lc', 'Locus coeruleus', 'Allerta, pupille dilatate'], ['pb', 'Nucleo parabrachiale', 'Respiro più veloce']];
    outs.forEach(([k, a, b], i) => {
      const y = 250 + i * 62;
      s += P(k, `<rect x="745" y="${y - 22}" width="145" height="46" rx="10" fill="#fff9db" stroke="#e67700"/>${T(817, y - 4, a, 'middle', 'sm')}${T(817, y + 13, b, 'middle', 'lev')}`);
      s += P('out', arrow(`M602 ${318 + i * 2}C660 ${318 + i * 2} 690 ${y} 742 ${y}`, '#c92a2a', 1.8));
    });
    const cx = [30, 265, 500];
    const cond = [['c1', 'Prima', 'Tono → nessuna paura'], ['c2', 'Condizionamento', 'Tono + scossa, più volte'], ['c3', 'Dopo', 'Solo tono → freezing']];
    cond.forEach(([k, a, b], i) => {
      s += P(k, `<rect x="${cx[i]}" y="485" width="215" height="80" rx="12" fill="${i === 2 ? '#fff5f5' : '#f8f9fa'}" stroke="#868e96"/>${T(cx[i] + 107, 508, a, 'middle', 'dn')}${T(cx[i] + 107, 530, b, 'middle', 'sm')}<path d="M${cx[i] + 30} 550h${i === 1 ? 70 : 40}" stroke="#1971c2" stroke-width="5"/>${i === 1 ? `<path d="M${cx[i] + 90} 540l8 10-8 10" stroke="#e03131" stroke-width="3" fill="none"/>` : ''}${i === 2 ? T(cx[i] + 150, 556, 'paura ↑', 'middle', 'pot') : ''}`);
      if (i < 2) s += arrow(`M${cx[i] + 217} 525L${cx[i + 1] - 4} 525`, '#495057', 1.6);
    });
    s += `<path id="pf-low" d="M110 170L270 170C340 250 400 284 440 290" fill="none" stroke="none"/><path id="pf-high" d="M270 144C290 100 330 70 378 66L465 66C470 160 476 220 480 262" fill="none" stroke="none"/>`;
    s += `<path id="pf-out" d="M602 318C660 318 690 374 742 374" fill="none" stroke="none"/><path id="pf-out2" d="M602 316C660 316 690 250 742 250" fill="none" stroke="none"/><path id="pf-hip" d="M402 384C430 366 452 342 468 318" fill="none" stroke="none"/><path id="pf-pfc" d="M690 172C650 220 616 262 600 292" fill="none" stroke="none"/>`;
    return s;
  },
  parts: {
    stim: ['Stimolo minaccioso', 'Qualcosa che il cervello ha imparato a temere (o che teme per natura, come un movimento improvviso o la forma di un serpente). Prima ancora di sapere che cos\'è, il cervello ha già preparato il corpo.'],
    tal: ['Talamo sensoriale', 'Stazione di passaggio dei sensi (corpo genicolato mediale per l\'udito, laterale per la vista). Manda il segnale in due direzioni: direttamente all\'amigdala e alla corteccia.'],
    ctx: ['Corteccia sensoriale', 'Analizza lo stimolo nei dettagli: è davvero un serpente o un bastone? La sua risposta arriva all\'amigdala qualche decina di millisecondi dopo.'],
    low: ['Via breve (talamo → amigdala)', '«Quick and dirty»: veloce ma grossolana. Nel ratto, le risposte dei neuroni dell\'amigdala laterale a meno di 15 ms dal suono sono quelle che il condizionamento cambia di più (Quirk, Repa e LeDoux, 1995). Fa scattare l\'allarme anche per un bastone che sembra un serpente.'],
    high: ['Via lunga (talamo → corteccia → amigdala)', 'Più lenta ma precisa: conferma o spegne l\'allarme partito dalla via breve. Per questo si sobbalza e subito dopo ci si calma.'],
    amy: ['Amigdala', 'Gruppo di nuclei nel lobo temporale mediale, davanti all\'ippocampo. Dà valore emotivo agli stimoli, soprattutto di minaccia. Nell\'uomo, la paziente S.M., con lesioni di entrambe le amigdale (sindrome di Urbach-Wiethe), non prova paura né davanti a serpenti né in una casa stregata (Feinstein, 2011).'],
    la: ['Nucleo laterale (LA)', 'Porta d\'ingresso: qui convergono lo stimolo (il tono) e la punizione (la scossa). La loro associazione rafforza le sinapsi con un meccanismo simile alla LTP (recettori NMDA): dimostrato nel ratto e nel topo.'],
    cea: ['Nucleo centrale (CeA)', 'Porta d\'uscita: con neuroni GABAergici comanda le risposte di paura del corpo, mandando segnali in parallelo a ipotalamo e tronco encefalico.'],
    hip: ['Ippocampo', 'Aggiunge il contesto: il leone allo zoo non fa paura, quello in strada sì. Nel disturbo post-traumatico il contesto «sicuro» non riesce a frenare la paura.'],
    hipa: ['Ippocampo → amigdala', 'Informazione di contesto: dove e quando succede. Serve al condizionamento al contesto e a capire quando la paura non è più giustificata.'],
    vm: ['Corteccia prefrontale ventromediale', 'Frena l\'amigdala (attraverso le cellule intercalate GABAergiche). È fondamentale nell\'estinzione: si impara che lo stimolo non è più pericoloso, ma il ricordo originale resta.'],
    pfci: ['Freno prefrontale', 'Inibizione dall\'alto: la rivalutazione («è solo un film») e l\'estinzione usano questa via. È più debole nei disturbi d\'ansia e nel PTSD.'],
    out: ['Uscite del nucleo centrale', 'Un solo segnale, molte risposte in parallelo: per questo la paura è un\'esperienza di tutto il corpo.'],
    lh: ['Ipotalamo laterale', 'Attiva il sistema nervoso simpatico: battito, pressione, sudorazione, sangue ai muscoli.'],
    pvn: ['Nucleo paraventricolare', 'Avvia l\'asse dello stress (CRH → ACTH → cortisolo): vedi la tavola sullo stress.'],
    pag: ['Grigio periacqueduttale', 'Comanda l\'immobilità (freezing) e, se il pericolo è vicino, la fuga o la lotta. Attiva anche l\'analgesia da stress.'],
    lc: ['Locus coeruleus', 'Libera noradrenalina in tutto il cervello: attenzione e vigilanza al massimo, ricordi emotivi più forti.'],
    pb: ['Nucleo parabrachiale', 'Aumenta la frequenza del respiro.'],
    c1: ['Prima del condizionamento', 'Il tono è uno stimolo neutro: non provoca paura.'],
    c2: ['Condizionamento', 'Tono (stimolo condizionato) e scossa (stimolo incondizionato) arrivano insieme più volte al nucleo laterale: le sinapsi del tono si rafforzano.'],
    c3: ['Dopo il condizionamento', 'Il tono da solo provoca la risposta di paura (risposta condizionata): immobilità, battito alto. Con molte presentazioni del tono senza scossa arriva l\'estinzione, ma la paura può tornare (recupero spontaneo, rinnovo nel contesto originale).']
  },
  passi: [
    { testo: 'Uno stimolo minaccioso, per esempio qualcosa che sembra un serpente, arriva prima al talamo sensoriale.', parts: ['stim', 'tal'] },
    { testo: 'Dal talamo parte la via breve, diretta all\'amigdala: nel ratto il segnale arriva in meno di quindici millisecondi, ma è grossolano. Fa scattare l\'allarme prima ancora di sapere che cosa abbiamo visto.', parts: ['tal', 'low', 'la'], pulse: ['pf-low'] },
    { testo: 'In parallelo la via lunga passa per la corteccia sensoriale, più lenta, che riconosce lo stimolo con precisione e conferma o spegne l\'allarme.', parts: ['ctx', 'high', 'la'], pulse: ['pf-high'] },
    { testo: 'Nell\'amigdala il nucleo laterale riceve lo stimolo, il nucleo centrale comanda le risposte. L\'ippocampo aggiunge il contesto: dove siamo e se il pericolo è reale.', parts: ['la', 'cea', 'hip', 'hipa'], pulse: ['pf-hip'] },
    { testo: 'Il nucleo centrale attiva tutto il corpo in parallelo: battito e pressione, cortisolo, immobilità, vigilanza, respiro.', parts: ['cea', 'out', 'lh', 'pvn', 'pag', 'lc', 'pb'], pulse: ['pf-out', 'pf-out2'] },
    { testo: 'Condizionamento alla paura: un tono neutro presentato più volte insieme a una scossa rafforza le sinapsi del nucleo laterale. Da quel momento il tono da solo provoca paura.', parts: ['c1', 'c2', 'c3', 'la'] },
    { testo: 'La corteccia prefrontale ventromediale frena l\'amigdala. È così che funzionano l\'estinzione e la terapia di esposizione: si impara un nuovo ricordo di sicurezza, che compete con quello di paura.', parts: ['vm', 'pfci', 'amy'], pulse: ['pf-pfc'] }
  ]
};

/* ---------- RICOMPENSA ---------- */
function raster(y, burstAt, dipAt) {
  let s = '', x = 486, seed = y;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  while (x < 870) {
    const inB = burstAt.some(b => x > b && x < b + 34), inD = dipAt && x > dipAt && x < dipAt + 46;
    if (!inD) s += `<path d="M${x.toFixed(1)} ${y - 12}V${y + 12}" stroke="#1f1a15" stroke-width="1.6"/>`;
    x += inB ? 4 + rnd() * 3 : 16 + rnd() * 22;
  }
  return s;
}
F.ricompensa = {
  titolo: 'La ricompensa e l\'errore di predizione della dopamina', gruppo: 'Meccanismi psicologici', w: 900, h: 560,
  didascalia: '(A) La via mesolimbica: i neuroni dopaminergici dell\'area tegmentale ventrale proiettano al nucleo accumbens e alla corteccia prefrontale. (B) Registrazioni schematiche di un neurone dopaminergico (esperimenti di Schultz su scimmie macaco, Science 1997): la dopamina non segnala il piacere in sé ma l\'errore di predizione, cioè la differenza tra la ricompensa ricevuta e quella attesa (δ = ricevuta − attesa).',
  svg() {
    let s = defs + T(20, 30, 'A', 'start', 'pan') + T(450, 30, 'B', 'start', 'pan');
    s += P('brain', `<path d="M70 300C40 200 110 80 250 70C380 62 440 160 430 250C424 320 380 360 320 370C300 420 250 440 210 420C170 400 160 360 120 350C90 342 78 322 70 300Z" fill="#fdf6ee" stroke="#a08e6c" stroke-width="1.4"/>`) + L('brain', 120, 120, 70, 90, 'Cervello\n(schema sagittale)', 'end');
    s += P('pfc', `<circle cx="150" cy="170" r="34" fill="#e5dbff" stroke="#6741d9"/>${T(150, 174, 'PFC', 'middle', 'dn')}`) + L('pfc', 128, 196, 96, 236, 'Corteccia\nprefrontale', 'end');
    s += P('nac', `<circle cx="190" cy="285" r="26" fill="#fff3bf" stroke="#e67700"/>${T(190, 289, 'NAc', 'middle', 'dn')}`) + L('nac', 170, 302, 130, 330, 'Nucleo\naccumbens', 'end');
    s += P('vta', `<circle cx="320" cy="330" r="24" fill="#ffd43b" stroke="#a8560f"/>${T(320, 334, 'VTA', 'middle', 'dn')}`) + L('vta', 340, 348, 380, 400, 'Area tegmentale\nventrale', 'start');
    s += P('meso', arrow('M298 322C260 310 236 298 218 290', '#e67700', 3)) + L('meso', 258, 308, 268, 260, 'Via\nmesolimbica', 'start');
    s += P('mesoc', arrow('M310 308C290 230 230 190 184 176', '#6741d9', 2.4)) + L('mesoc', 270, 222, 310, 190, 'Via\nmesocorticale', 'start');
    s += P('glu', `<path d="M160 204C170 230 178 250 184 260" stroke="#2f9e44" stroke-width="2" stroke-dasharray="5 3" fill="none" marker-end="url(#psA)"/>`) + L('glu', 172, 232, 216, 230, 'Glutammato', 'start');
    s += `<path id="pr-meso" d="M298 322C260 310 236 298 218 290" fill="none" stroke="none"/><path id="pr-mc" d="M310 308C290 230 230 190 184 176" fill="none" stroke="none"/>`;
    /* B: tre righe di potenziali d'azione */
    const rows = [['r1', 'Ricompensa inattesa', 110, [760], null, 'δ > 0 alla ricompensa'], ['r2', 'Dopo l\'apprendimento', 260, [560], null, 'la scarica si sposta sullo stimolo'], ['r3', 'Ricompensa che manca', 410, [560], 760, 'δ < 0: pausa nella scarica']];
    rows.forEach(([k, t, y, b, d, note]) => {
      s += P(k, `<rect x="474" y="${y - 52}" width="410" height="112" rx="10" fill="#fff" stroke="#dee2e6"/>${T(486, y - 30, t, 'start', 'dn')}${T(876, y - 30, note, 'end', 'lev')}${raster(y + 10, b, d)}`);
    });
    s += P('cue', `<path d="M560 70V470" stroke="#1971c2" stroke-width="1.4" stroke-dasharray="4 4"/>${T(560, 62, 'Stimolo (luce)', 'middle', 'sm')}`);
    s += P('rew', `<path d="M760 70V470" stroke="#e03131" stroke-width="1.4" stroke-dasharray="4 4"/>${T(760, 62, 'Ricompensa (succo)', 'middle', 'sm')}`);
    s += P('form', `<rect x="474" y="500" width="410" height="44" rx="10" fill="#fff9db" stroke="#e67700"/>${T(679, 527, 'Errore di predizione: δ = ricompensa ricevuta − ricompensa attesa', 'middle', 'sm')}`);
    s += P('want', `<rect x="40" y="462" width="390" height="82" rx="12" fill="#f8f9fa" stroke="#868e96"/>${T(235, 486, 'Volere (wanting) ≠ piacere (liking)', 'middle', 'dn')}${T(235, 508, 'La dopamina spinge a cercare la ricompensa;', 'middle', 'sm')}${T(235, 526, 'il piacere dipende soprattutto da oppioidi ed endocannabinoidi.', 'middle', 'sm')}`);
    return s;
  },
  parts: {
    brain: ['Schema sagittale', 'Cervello visto di lato, molto semplificato: davanti la corteccia prefrontale, in profondità il nucleo accumbens, nel mesencefalo l\'area tegmentale ventrale.'],
    vta: ['Area tegmentale ventrale (VTA)', 'Nel mesencefalo, accanto alla substantia nigra. I suoi neuroni dopaminergici scaricano in modo regolare (tonico) e con brevi raffiche (fasiche) quando qualcosa va meglio del previsto.'],
    nac: ['Nucleo accumbens', 'Parte dello striato ventrale: trasforma la motivazione in azione. Qui agiscono, per vie diverse, quasi tutte le sostanze che danno dipendenza.'],
    pfc: ['Corteccia prefrontale', 'Valuta le opzioni, pianifica e controlla gli impulsi. Manda glutammato all\'accumbens e riceve dopamina dalla VTA.'],
    meso: ['Via mesolimbica', 'VTA → nucleo accumbens (e amigdala, ippocampo). È la via della motivazione e dell\'apprendimento per rinforzo.'],
    mesoc: ['Via mesocorticale', 'VTA → corteccia prefrontale: memoria di lavoro, attenzione, flessibilità. Ipofunzionante nei sintomi negativi e cognitivi della schizofrenia.'],
    glu: ['Ingresso glutammatergico', 'La prefrontale (con amigdala e ippocampo) dice all\'accumbens che cosa conta nel contesto.'],
    r1: ['Ricompensa inattesa', 'All\'inizio dell\'apprendimento il succo arriva senza preavviso: il neurone fa una raffica alla ricompensa. Errore di predizione positivo.'],
    r2: ['Dopo l\'apprendimento', 'Quando la luce predice il succo, la raffica si sposta sulla luce. Alla ricompensa, ormai attesa, il neurone non cambia: errore zero.'],
    r3: ['Ricompensa omessa', 'Se dopo la luce il succo non arriva, nel momento in cui era atteso il neurone smette di scaricare per un attimo: errore di predizione negativo.'],
    cue: ['Stimolo predittivo', 'Una luce o un suono che annuncia la ricompensa. Diventa esso stesso motivante (rinforzo secondario: il suono di una notifica).'],
    rew: ['Ricompensa', 'Un po\' di succo nell\'esperimento; nella vita cibo, denaro, approvazione sociale, una notifica.'],
    form: ['Errore di predizione', 'È il segnale di insegnamento del modello di Rescorla-Wagner e dell\'apprendimento per rinforzo (temporal difference learning): si impara solo quando qualcosa sorprende.'],
    want: ['Volere e piacere', 'Berridge e Robinson (1998): ratti a cui è stata tolta quasi tutta la dopamina dell\'accumbens mostrano ancora piacere per lo zucchero, ma non lo cercano. La dopamina regola il «volere», non il «piacere». Nella dipendenza il volere cresce anche quando il piacere diminuisce (teoria basata soprattutto su studi nel ratto).']
  },
  passi: [
    { testo: 'I neuroni dopaminergici dell\'area tegmentale ventrale proiettano al nucleo accumbens, la via mesolimbica, e alla corteccia prefrontale, la via mesocorticale.', parts: ['vta', 'meso', 'nac', 'mesoc', 'pfc'], pulse: ['pr-meso', 'pr-mc'] },
    { testo: 'Esperimento: una scimmia vede una luce e dopo un secondo riceve un po\' di succo. Si registra un neurone dopaminergico.', parts: ['cue', 'rew'] },
    { testo: 'All\'inizio il succo arriva inatteso: il neurone fa una raffica proprio alla ricompensa. È un errore di predizione positivo: è andata meglio del previsto.', parts: ['r1', 'rew'] },
    { testo: 'Dopo l\'apprendimento la raffica si sposta sulla luce, che ora predice il succo. Alla ricompensa ormai attesa il neurone non cambia.', parts: ['r2', 'cue'] },
    { testo: 'Se la luce compare ma il succo non arriva, al momento atteso la scarica si interrompe: errore di predizione negativo.', parts: ['r3', 'rew'] },
    { testo: 'La dopamina quindi segnala la sorpresa: delta uguale ricompensa ricevuta meno ricompensa attesa. È il segnale che insegna al cervello che cosa vale la pena cercare.', parts: ['form'] },
    { testo: 'Attenzione: la dopamina regola il volere, non il piacere. Nelle dipendenze gli stimoli legati alla sostanza diventano sempre più desiderati, anche quando danno meno piacere.', parts: ['want', 'nac'] }
  ]
};

/* ---------- STRESS ---------- */
F.stress = {
  titolo: 'Lo stress: asse ipotalamo-ipofisi-surrene e cortisolo', gruppo: 'Meccanismi psicologici', w: 900, h: 560,
  didascalia: '(A) Due bracci: quello rapido (simpatico → midollare del surrene → adrenalina, in secondi) e quello lento, l\'asse HPA (CRH → ACTH → cortisolo, in minuti). Il cortisolo spegne l\'asse con un feedback negativo su ippocampo, prefrontale, ipotalamo e ipofisi. (B) Andamento qualitativo del cortisolo: nello stress acuto sale e torna alla base; nello stress cronico il feedback si indebolisce e i livelli restano alti.',
  svg() {
    let s = defs + T(20, 30, 'A', 'start', 'pan') + T(480, 30, 'B', 'start', 'pan');
    s += P('amy', box(40, 60, 150, 46, '#fff5f5', '#c92a2a', 'Amigdala', 'dn'));
    s += P('hip', box(220, 60, 150, 46, '#fff4e6', '#e8590c', 'Ippocampo e PFC', 'dn'));
    s += P('pvn', box(130, 160, 170, 52, '#fff9db', '#e67700', 'Ipotalamo (PVN)\nCRH · vasopressina', 'sm'));
    s += P('pit', box(130, 262, 170, 52, '#e7f5ff', '#1971c2', 'Ipofisi anteriore\nACTH', 'sm'));
    s += P('adr', box(130, 364, 170, 52, '#ebfbee', '#2f9e44', 'Corticale del surrene\ncortisolo', 'sm'));
    s += P('symp', box(330, 262, 120, 52, '#f3f0ff', '#6741d9', 'Simpatico →\nadrenalina', 'sm'));
    s += P('ax', arrow('M115 108L190 158', '#c92a2a') + arrow('M215 214V258', '#e67700') + arrow('M215 316V360', '#1971c2'));
    s += P('fast', arrow('M300 190C350 210 380 230 388 258', '#6741d9', 2));
    s += P('fb', inhib('M302 392C400 380 420 200 330 120', '#2f9e44') + inhib('M128 392C60 380 50 270 126 200', '#2f9e44') + inhib('M128 400C80 420 70 330 126 300', '#2f9e44'));
    s += L('fb', 380, 300, 410, 350, 'Feedback negativo\n(recettori GR e MR)', 'start');
    s += L('ax', 222, 236, 330, 226, 'Asse HPA', 'start');
    s += `<path id="ps-hpa" d="M115 108L190 158L215 214V258V316V360" fill="none" stroke="none"/><path id="ps-fb" d="M302 392C400 380 420 200 330 120" fill="none" stroke="none"/><path id="ps-fast" d="M300 190C350 210 380 230 388 258" fill="none" stroke="none"/>`;
    s += P('eff', `<rect x="40" y="446" width="410" height="98" rx="12" fill="#f8f9fa" stroke="#868e96"/>${T(245, 470, 'Effetti del cortisolo', 'middle', 'dn')}${T(245, 492, 'Breve: glucosio, attenzione, memoria dell\'evento ↑', 'middle', 'sm')}${T(245, 512, 'Cronico (nel ratto): dendriti dell\'ippocampo più corti,', 'middle', 'sm')}${T(245, 530, 'amigdala più reattiva, difese immunitarie ↓', 'middle', 'sm')}`);
    /* B: grafico */
    s += P('graph', `<path d="M520 90V420H880" stroke="#555" fill="none"/>${T(512, 100, 'Cortisolo', 'end', 'sm')}${T(880, 440, 'Tempo', 'end', 'sm')}<path d="M520 370H880" stroke="#adb5bd" stroke-dasharray="4 3"/>${T(884, 374, 'base', 'start', 'lev')}`);
    s += P('acuto', `<path d="M520 370H580C600 370 610 180 640 180C680 180 700 360 760 368H880" stroke="#1971c2" stroke-width="2.6" fill="none"/>${T(640, 170, 'Stress acuto', 'middle', 'sm')}`);
    s += P('cronico', `<path d="M520 372H580C600 372 612 210 640 210C670 210 680 250 700 230C720 212 740 250 760 226C790 200 820 246 880 228" stroke="#e03131" stroke-width="2.6" fill="none" stroke-dasharray="7 4"/>${T(820, 210, 'Stress cronico', 'middle', 'sm')}`);
    s += P('ev', `<path d="M590 420V440" stroke="#1f1a15" stroke-width="2" marker-end="url(#psA)" transform="rotate(180 590 430)"/>${T(590, 458, 'evento stressante', 'middle', 'lev')}`);
    s += P('yd', `<rect x="500" y="478" width="380" height="66" rx="12" fill="#fff9db" stroke="#e67700"/>${T(690, 502, 'Un po\' di stress aiuta, troppo peggiora', 'middle', 'dn')}${T(690, 524, 'prestazione a U rovesciata (legge di Yerkes-Dodson)', 'middle', 'sm')}`);
    return s;
  },
  parts: {
    amy: ['Amigdala', 'Valuta la minaccia e attiva l\'asse dello stress (vedi la tavola sulla paura).'],
    hip: ['Ippocampo e corteccia prefrontale', 'Hanno molti recettori per il cortisolo e frenano l\'asse. Lo stress cronico li danneggia, e così il freno si indebolisce: un circolo vizioso.'],
    pvn: ['Nucleo paraventricolare', 'Neuroni dell\'ipotalamo che liberano CRH e vasopressina nel sistema portale dell\'ipofisi.'],
    pit: ['Ipofisi anteriore', 'Le cellule corticotrope rispondono al CRH liberando ACTH (dalla proopiomelanocortina) nel sangue.'],
    adr: ['Corticale del surrene', 'La zona fascicolata produce cortisolo, che nell\'uomo raggiunge il picco circa 20-40 minuti dopo l\'inizio dello stress. Ha anche un ritmo giornaliero, alto al risveglio.'],
    symp: ['Braccio rapido', 'Sistema simpatico e midollare del surrene: adrenalina e noradrenalina in pochi secondi (lotta o fuga).'],
    fast: ['Via simpatica', 'Dall\'ipotalamo al tronco encefalico e al midollo: cuore, respiro, pupille, glucosio.'],
    ax: ['Asse HPA', 'Ipotalamo → ipofisi → surrene: una catena di ormoni in cui ogni passo amplifica il precedente.'],
    fb: ['Feedback negativo', 'Il cortisolo, legandosi ai recettori GR e MR su ippocampo, prefrontale, ipotalamo e ipofisi, spegne l\'asse. Nella depressione questo freno funziona male (test al desametasone alterato).'],
    eff: ['Effetti del cortisolo', 'A breve termine mobilita energia e fissa i ricordi dell\'evento. Nel ratto, 21 giorni di stress accorciano i dendriti dei neuroni CA3 dell\'ippocampo (Watanabe, Gould e McEwen, 1992); effetti simili su prefrontale e amigdala sono stati visti negli animali, nell\'uomo ci sono indizi da studi di risonanza.'],
    graph: ['Andamento del cortisolo', 'Schema qualitativo, non dati misurati.'],
    acuto: ['Stress acuto', 'Sale e torna alla base: è una risposta utile e reversibile.'],
    cronico: ['Stress cronico', 'Resta alto e oscilla, perché il feedback si è indebolito: carico allostatico (McEwen).'],
    ev: ['Evento stressante', 'Un esame, un pericolo, un conflitto. In una meta-analisi di 208 studi sull\'uomo il cortisolo sale di più quando la situazione è incontrollabile e si è giudicati dagli altri (Dickerson e Kemeny, 2004).'],
    yd: ['Yerkes-Dodson', 'L\'esperimento originale (1908) era sui topi: imparavano a distinguere due scatole ricevendo scosse di diversa intensità. Dopo è stato generalizzato all\'uomo come «attivazione media, prestazione migliore», ma la curva a U rovesciata è più un principio che una legge misurata.']
  },
  passi: [
    { testo: 'Quando l\'amigdala valuta una situazione come minacciosa, attiva l\'ipotalamo.', parts: ['amy', 'pvn'] },
    { testo: 'Il braccio rapido passa dal sistema simpatico e libera adrenalina in pochi secondi: cuore veloce, energia, attenzione.', parts: ['symp', 'fast'], pulse: ['ps-fast'] },
    { testo: 'Il braccio lento è l\'asse ipotalamo-ipofisi-surrene: il CRH stimola l\'ACTH, che stimola il cortisolo. Il picco arriva circa venti-quaranta minuti dopo l\'inizio dello stress.', parts: ['pvn', 'pit', 'adr', 'ax'], pulse: ['ps-hpa'] },
    { testo: 'Il cortisolo spegne l\'asse da solo, con un feedback negativo su ippocampo, prefrontale, ipotalamo e ipofisi.', parts: ['fb', 'hip'], pulse: ['ps-fb'] },
    { testo: 'Nello stress acuto il cortisolo sale e torna alla base. Nello stress cronico il freno si indebolisce e i livelli restano alti.', parts: ['graph', 'acuto', 'cronico', 'ev'] },
    { testo: 'Un po\' di stress migliora la prestazione, troppo la peggiora. E se dura a lungo cambia il cervello: ippocampo e prefrontale si indeboliscono, l\'amigdala diventa più reattiva.', parts: ['yd', 'eff'] }
  ]
};


/* ---------- DAL CERVELLO AL CORPO (psicofisiologia) ---------- */
F.startle = {
  titolo: 'Il riflesso di trasalimento e la paura', gruppo: 'Dal cervello al corpo', w: 900, h: 560,
  didascalia: '(A) Via di base del riflesso: un suono forte e improvviso va dal nucleo cocleare al nucleo reticolare caudale del ponte e da lì ai motoneuroni: chiusura delle palpebre. Il nucleo centrale dell\'amigdala si innesta su questa via e la rende più forte durante la paura. Circuito descritto nel ratto. (B) Nell\'uomo l\'ammiccamento cambia con l\'emozione: più forte con immagini spiacevoli, più debole con quelle piacevoli. Schema qualitativo.',
  svg() {
    let s = defs + T(20, 30, 'A', 'start', 'pan') + T(520, 30, 'B', 'start', 'pan');
    s += P('suono', box(30, 70, 150, 50, '#f1f3f5', '#495057', 'Suono improvviso\n(sonda acustica)', 'sm'));
    s += P('cn', box(30, 190, 150, 46, '#e7f5ff', '#1971c2', 'Nucleo cocleare', 'dn'));
    s += P('pnc', box(220, 190, 170, 52, '#fff5f5', '#c92a2a', 'Ponte: nucleo\nreticolare caudale', 'sm'));
    s += P('vii', box(220, 300, 170, 46, '#fff0f6', '#c2255c', 'Nucleo del facciale', 'dn'));
    s += P('occhio', box(220, 400, 170, 52, '#fff0f6', '#c2255c', 'Orbicolare dell\'occhio\n→ ammiccamento', 'sm'));
    s += P('amy', box(260, 70, 190, 52, '#fff5f5', '#c92a2a', 'Amigdala\n(nucleo centrale)', 'sm'));
    s += P('cs', box(30, 300, 160, 64, '#fff9db', '#e67700', 'Luce già associata\na una scossa\n(stimolo condizionato)', 'sm'));
    s += P('via', arrow('M105 122V186', '#495057') + arrow('M180 213H216', '#1971c2') + arrow('M305 242V296', '#c92a2a') + arrow('M305 346V396', '#c2255c'));
    s += P('pot', arrow('M355 122V186', '#c92a2a', 3, 'stroke-dasharray="7 4"'));
    s += P('csamy', arrow('M150 300C170 200 220 120 256 104', '#e67700', 2));
    s += L('pot', 355, 154, 420, 160, 'potenzia', 'start');
    s += `<path id="ps-st" d="M105 122V186L180 213H216L305 242V296V346V396" fill="none" stroke="none"/><path id="ps-pot" d="M355 122V186" fill="none" stroke="none"/><path id="ps-cs" d="M150 300C170 200 220 120 256 104" fill="none" stroke="none"/>`;
    s += P('lesione', `<rect x="30" y="480" width="420" height="64" rx="12" fill="#f8f9fa" stroke="#868e96"/>${T(240, 504, 'Nel ratto la lesione del nucleo centrale', 'middle', 'sm')}${T(240, 524, 'toglie il potenziamento, non il riflesso di base', 'middle', 'sm')}`);
    /* B: grafico a barre qualitativo */
    s += P('graph', `<path d="M560 90V420H880" stroke="#555" fill="none"/>${T(552, 100, 'Ammiccamento', 'end', 'sm')}${T(720, 450, 'Immagine guardata mentre arriva il suono', 'middle', 'sm')}`);
    s += P('piac', `<rect x="590" y="330" width="70" height="90" rx="6" fill="#51cf66"/>${T(625, 440, 'piacevole', 'middle', 'lev')}`);
    s += P('neut', `<rect x="685" y="260" width="70" height="160" rx="6" fill="#adb5bd"/>${T(720, 440, 'neutra', 'middle', 'lev')}`);
    s += P('spiac', `<rect x="780" y="160" width="70" height="260" rx="6" fill="#ff6b6b"/>${T(815, 440, 'spiacevole', 'middle', 'lev')}`);
    s += P('uomo', `<rect x="540" y="476" width="350" height="68" rx="12" fill="#fff9db" stroke="#e67700"/>${T(715, 500, 'Nell\'uomo: Lang 1990; dopo il condizionamento', 'middle', 'sm')}${T(715, 520, 'cresce davanti allo stimolo associato alla scossa (Hamm 1993)', 'middle', 'sm')}`);
    return s;
  },
  parts: {
    suono: ['Sonda acustica', 'Un breve rumore forte (di solito poche decine di millisecondi) dato in cuffia mentre la persona guarda un\'immagine: serve solo a far partire il riflesso.'],
    cn: ['Nucleo cocleare', 'Primo nucleo della via uditiva nel tronco encefalico: invia subito il segnale al ponte.'],
    pnc: ['Nucleo reticolare caudale del ponte', 'Il centro del riflesso. Pochi neuroni tra orecchio e muscoli: per questo il riflesso è così rapido (Koch, 1999, revisione su studi nel ratto).'],
    vii: ['Nucleo del facciale', 'Motoneuroni dei muscoli della faccia.'],
    occhio: ['Muscolo orbicolare dell\'occhio', 'Nell\'uomo si misura con due elettrodi sotto l\'occhio (elettromiografia): l\'ampiezza dell\'ammiccamento è il dato.'],
    amy: ['Amigdala, nucleo centrale', 'Riceve dal nucleo laterale, dove si impara che un segnale predice il pericolo, e invia al ponte: così il riflesso diventa più forte quando abbiamo paura.'],
    cs: ['Stimolo condizionato', 'Una luce associata più volte a una scossa. Nel ratto, dopo l\'apprendimento, il trasalimento è più forte quando la luce è accesa (trasalimento potenziato dalla paura, Davis).'],
    via: ['Via di base', 'Orecchio → nucleo cocleare → ponte → nucleo del facciale → muscolo: è il riflesso obbligato, che dipende solo da intensità e rapidità del suono.'],
    pot: ['Potenziamento', 'L\'ingresso dell\'amigdala alza la risposta del ponte: lo stesso suono provoca un ammiccamento più grande.'],
    csamy: ['Apprendimento', 'Il segnale arriva all\'amigdala laterale (vedi la tavola sulla paura).'],
    lesione: ['Prova sperimentale', 'Nel ratto la lesione del nucleo centrale dell\'amigdala toglie il trasalimento potenziato dalla paura ma non il riflesso di base (Hitchcock e Davis, 1986). Nell\'uomo un paziente con lesione dell\'amigdala destra non mostrava il potenziamento davanti a immagini spiacevoli (Angrilli, 1996).'],
    graph: ['Ammiccamento e immagini', 'Schema qualitativo: le altezze mostrano l\'ordine, non valori misurati.'],
    piac: ['Immagini piacevoli', 'Il riflesso (che è difensivo) è più piccolo: un\'emozione piacevole lo inibisce.'],
    neut: ['Immagini neutre', 'Valore di riferimento.'],
    spiac: ['Immagini spiacevoli', 'Il riflesso è più grande: un\'emozione difensiva lo potenzia. Il trasalimento segue la valenza (piacevole o no), mentre la conduttanza segue l\'attivazione.'],
    uomo: ['Nell\'uomo', 'Lang, Bradley e Cuthbert (1990): i riflessi con la stessa valenza dell\'emozione in corso sono potenziati, quelli opposti inibiti. Hamm (1993): dopo il condizionamento con la scossa l\'ammiccamento cresce davanti all\'immagine associata.']
  },
  passi: [
    { testo: 'Un suono forte e improvviso arriva al nucleo cocleare.', parts: ['suono', 'cn'] },
    { testo: 'In pochi passaggi il segnale va al nucleo reticolare caudale del ponte, poi al nucleo del facciale, e le palpebre si chiudono: è il riflesso di trasalimento.', parts: ['pnc', 'vii', 'occhio', 'via'], pulse: ['ps-st'] },
    { testo: 'Se prima abbiamo imparato che una luce annuncia una scossa, la luce attiva l\'amigdala.', parts: ['cs', 'csamy', 'amy'], pulse: ['ps-cs'] },
    { testo: 'Il nucleo centrale dell\'amigdala invia al ponte e potenzia il riflesso: lo stesso suono provoca un ammiccamento più forte. Questo circuito è stato descritto nel ratto.', parts: ['amy', 'pot', 'pnc'], pulse: ['ps-pot'] },
    { testo: 'Nel ratto, togliendo il nucleo centrale dell\'amigdala il potenziamento sparisce ma il riflesso di base resta.', parts: ['lesione'] },
    { testo: 'Nell\'uomo l\'ammiccamento è più forte con immagini spiacevoli e più debole con quelle piacevoli: misura la valenza delle emozioni.', parts: ['graph', 'piac', 'neut', 'spiac', 'uomo'] }
  ]
};

F.eda = {
  titolo: 'Il sistema elettrodermico: la conduttanza della pelle', gruppo: 'Dal cervello al corpo', w: 900, h: 560,
  didascalia: '(A) Ipotalamo e amigdala attivano, attraverso il tronco encefalico e la colonna intermediolaterale del midollo, le fibre simpatiche che arrivano alle ghiandole sudoripare; la prefrontale le frena. (B) Il sudore che sale nei dotti fa condurre di più la pelle: un livello lento (tonico) e risposte rapide (fasiche) dopo ogni stimolo. Valori tipici dal Handbook of Psychophysiology (Dawson, Schell e Filion).',
  svg() {
    let s = defs + T(20, 30, 'A', 'start', 'pan') + T(470, 30, 'B', 'start', 'pan');
    s += P('ipo', box(30, 60, 170, 52, '#fff9db', '#e67700', 'Ipotalamo\ne amigdala', 'sm'));
    s += P('pfc', box(230, 60, 190, 52, '#ebfbee', '#2f9e44', 'Prefrontale mediale,\norbitofrontale, insula', 'sm'));
    s += P('tronco', box(30, 160, 170, 46, '#f3f0ff', '#6741d9', 'Tronco encefalico', 'dn'));
    s += P('iml', box(30, 250, 170, 52, '#fff0f6', '#c2255c', 'Midollo: colonna\nintermediolaterale', 'sm'));
    s += P('gang', box(30, 340, 170, 46, '#fff0f6', '#c2255c', 'Ganglio simpatico', 'dn'));
    s += P('ghiand', box(30, 430, 170, 60, '#e7f5ff', '#1971c2', 'Ghiandola sudoripara\n(acetilcolina)', 'sm'));
    s += P('vie', arrow('M115 112V156', '#e67700') + arrow('M115 206V246', '#6741d9') + arrow('M115 302V336', '#c2255c') + arrow('M115 386V426', '#c2255c'));
    s += P('freno', inhib('M300 112C300 150 240 170 204 180', '#2f9e44'));
    s += `<path id="ps-eda" d="M115 112V156V206V246V302V336V386V426" fill="none" stroke="none"/>`;
    s += P('dotti', `<g transform="translate(250 300)"><rect x="0" y="0" width="190" height="190" rx="12" fill="#f8f9fa" stroke="#868e96"/>${[30, 75, 120, 160].map((x, i) => `<path d="M${x} 170V40" stroke="#1971c2" stroke-width="10" stroke-linecap="round" opacity=".25"/><path d="M${x} 170V${150 - i * 30}" stroke="#1971c2" stroke-width="10" stroke-linecap="round"/>`).join('')}${T(95, 24, 'Dotti come resistenze in parallelo', 'middle', 'lev')}</g>`);
    s += L('dotti', 330, 400, 330, 512, 'Più sudore nei dotti = più conduttanza', 'middle');
    /* B: traccia */
    s += P('graph', `<path d="M500 90V420H880" stroke="#555" fill="none"/>${T(492, 100, 'µS', 'end', 'sm')}${T(880, 440, 'Tempo (s)', 'end', 'sm')}`);
    s += P('tonico', `<path d="M500 360C600 352 700 345 880 336" stroke="#868e96" stroke-width="2" stroke-dasharray="6 4" fill="none"/>${T(870, 326, 'livello tonico (SCL)', 'end', 'lev')}`);
    s += P('scr', `<path d="M500 360H560L590 358C610 300 625 250 640 250C660 250 690 320 760 344C800 350 840 340 880 336" stroke="#1971c2" stroke-width="2.8" fill="none"/>`);
    s += P('stim', `<path d="M560 420V380" stroke="#e03131" stroke-width="2.4"/>${T(560, 458, 'stimolo', 'middle', 'lev')}`);
    s += P('lat', `<path d="M560 395H590" stroke="#e67700" stroke-width="2"/>${T(575, 410, 'latenza 1-3 s', 'middle', 'lev')}`);
    s += P('amp', `<path d="M650 250V355" stroke="#6741d9" stroke-width="2" stroke-dasharray="4 3"/>${T(660, 300, 'ampiezza 0,1-1 µS', 'start', 'lev')}`);
    s += P('rec', `<path d="M640 240H730" stroke="#2f9e44" stroke-width="2"/>${T(690, 230, 'recupero a metà 2-10 s', 'middle', 'lev')}`);
    s += P('uso', `<rect x="480" y="476" width="410" height="68" rx="12" fill="#fff9db" stroke="#e67700"/>${T(685, 500, 'Misura l\'attivazione, non la valenza:', 'middle', 'sm')}${T(685, 520, 'sale sia con la paura sia con la gioia intensa', 'middle', 'sm')}`);
    return s;
  },
  parts: {
    ipo: ['Ipotalamo e amigdala', 'Attivano il simpatico quando qualcosa è nuovo, importante o minaccioso.'],
    pfc: ['Prefrontale, orbitofrontale e insula', 'Nell\'uomo la loro attività va insieme alle risposte di conduttanza (Critchley, 2000, risonanza funzionale). La prefrontale ha anche effetti di freno.'],
    tronco: ['Tronco encefalico', 'Formazione reticolare: passa il comando verso il midollo.'],
    iml: ['Colonna intermediolaterale', 'Neuroni pregangliari del simpatico nel midollo toracico.'],
    gang: ['Ganglio simpatico', 'Da qui partono le fibre postgangliari per la pelle.'],
    ghiand: ['Ghiandola sudoripara eccrina', 'Molto fitte su palmi e piante. Particolarità: la fibra è simpatica ma il mediatore è l\'acetilcolina. Non ricevono il parasimpatico, quindi l\'attività elettrodermica riflette solo il simpatico.'],
    vie: ['Via simpatica', 'Dal cervello alla pelle in quattro tappe.'],
    freno: ['Freno corticale', 'La prefrontale può ridurre la risposta.'],
    dotti: ['Perché la pelle conduce', 'Il modello di Edelberg: i dotti sudoripari sono come resistenze in parallelo. Più dotti si riempiono di sudore, più la corrente passa: la conduttanza sale.'],
    graph: ['Registrazione', 'Due elettrodi sul palmo o sulle dita, una piccola tensione costante, e si misura la conduttanza in microsiemens (µS).'],
    tonico: ['Livello tonico (SCL)', 'Cambia lentamente, nell\'arco di minuti: indica l\'attivazione di fondo. Ci sono anche 1-3 risposte al minuto senza uno stimolo evidente (risposte spontanee).'],
    scr: ['Risposta fasica (SCR)', 'Un aumento rapido dopo uno stimolo, che poi torna giù.'],
    stim: ['Stimolo', 'Un suono, un\'immagine, una domanda, una sorpresa.'],
    lat: ['Latenza', 'La risposta inizia di solito 1-3 secondi dopo lo stimolo: per questo si usa una «finestra» di 1-3 o 1-4 s per attribuirla allo stimolo.'],
    amp: ['Ampiezza', 'Di solito tra 0,1 e 1 microsiemens. Ripetendo lo stesso stimolo diminuisce: abituazione (spesso dopo 2-8 presentazioni).'],
    rec: ['Recupero', 'Il tempo per tornare a metà dell\'ampiezza: circa 2-10 secondi. La salita dura 1-3 secondi.'],
    uso: ['A che cosa serve', 'Misura l\'attivazione (arousal) e la risposta di orientamento verso le novità; nel condizionamento della paura cresce davanti allo stimolo associato alla scossa (Hamm, 1993). Non distingue emozioni piacevoli da spiacevoli: per quello serve il trasalimento.']
  },
  passi: [
    { testo: 'Uno stimolo nuovo o emotivo attiva ipotalamo e amigdala.', parts: ['ipo', 'stim'] },
    { testo: 'Il comando scende nel tronco encefalico, poi alla colonna intermediolaterale del midollo e ai gangli simpatici.', parts: ['tronco', 'iml', 'gang', 'vie'], pulse: ['ps-eda'] },
    { testo: 'Le fibre simpatiche liberano acetilcolina sulle ghiandole sudoripare: il sudore sale nei dotti.', parts: ['ghiand', 'dotti'] },
    { testo: 'Più dotti pieni di sudore significano più conduttanza: dopo uno-tre secondi la curva sale. È la risposta di conduttanza.', parts: ['graph', 'scr', 'lat', 'amp'] },
    { testo: 'Poi torna giù in alcuni secondi, sopra un livello di fondo che cambia lentamente.', parts: ['rec', 'tonico'] },
    { testo: 'La conduttanza misura l\'attivazione, non se l\'emozione è piacevole o spiacevole. La prefrontale può frenarla.', parts: ['uso', 'freno', 'pfc'] }
  ]
};

F.vago = {
  titolo: 'Il cuore tra freno vagale e acceleratore simpatico', gruppo: 'Dal cervello al corpo', w: 900, h: 560,
  didascalia: '(A) Il vago (nucleo ambiguo e nucleo motore dorsale) rallenta il cuore con l\'acetilcolina; il simpatico lo accelera con la noradrenalina. La prefrontale mediale regola entrambi attraverso amigdala e ipotalamo. (B) Respirando, il cuore accelera in inspirazione e rallenta in espirazione: è l\'aritmia sinusale respiratoria, un indice del freno vagale. Schema qualitativo.',
  svg() {
    let s = defs + T(20, 30, 'A', 'start', 'pan') + T(470, 30, 'B', 'start', 'pan');
    s += P('vmpfc', box(30, 60, 180, 52, '#ebfbee', '#2f9e44', 'Prefrontale\nventromediale', 'sm'));
    s += P('amy', box(250, 60, 170, 52, '#fff5f5', '#c92a2a', 'Amigdala\ne ipotalamo', 'sm'));
    s += P('nts', box(250, 160, 170, 52, '#f3f0ff', '#6741d9', 'Nucleo del tratto\nsolitario', 'sm'));
    s += P('na', box(30, 160, 180, 52, '#ebfbee', '#2f9e44', 'Nucleo ambiguo e\nmotore dorsale del vago', 'sm'));
    s += P('iml', box(250, 270, 170, 52, '#fff0f6', '#c2255c', 'Simpatico\n(midollo toracico)', 'sm'));
    s += P('cuore', `<path d="M120 330C80 290 30 320 50 370C70 410 120 440 120 460C120 440 170 410 190 370C210 320 160 290 120 330Z" fill="#ffe3e3" stroke="#e03131" stroke-width="2"/>${T(120, 395, 'Nodo del seno', 'middle', 'sm')}`);
    s += P('vago', inhib('M120 212V318', '#2f9e44'));
    s += P('symp', arrow('M300 322C280 380 230 390 196 380', '#c2255c'));
    s += P('reg', inhib('M210 86H246', '#2f9e44') + arrow('M335 112V156', '#6741d9') + arrow('M248 186H214', '#6741d9'));
    s += L('vago', 120, 260, 60, 260, 'vago: ACh\n(rallenta)', 'end');
    s += L('symp', 270, 370, 300, 420, 'noradrenalina\n(accelera)', 'start');
    s += `<path id="ps-vago" d="M120 212V318" fill="none" stroke="none"/><path id="ps-symp" d="M300 322C280 380 230 390 196 380" fill="none" stroke="none"/><path id="ps-reg" d="M210 86H246" fill="none" stroke="none"/>`;
    s += P('tempi', `<rect x="30" y="480" width="400" height="64" rx="12" fill="#f8f9fa" stroke="#868e96"/>${T(230, 504, 'Il vago agisce da un battito all\'altro,', 'middle', 'sm')}${T(230, 524, 'il simpatico in alcuni secondi', 'middle', 'sm')}`);
    /* B: respiro e intervalli tra battiti */
    s += P('resp', `<path d="M500 120C540 70 580 70 620 120S700 170 740 120S820 70 860 120" stroke="#4dabf7" stroke-width="2.6" fill="none"/>${T(500, 60, 'Respiro', 'start', 'sm')}${T(560, 70, 'inspirazione', 'middle', 'lev')}${T(680, 175, 'espirazione', 'middle', 'lev')}`);
    let x = 500; const rr = [44, 38, 34, 34, 40, 48, 54, 52, 44, 38, 34]; let ecg = 'M500 260';
    for (const d of rr) { ecg += `H${x + d - 10}L${x + d - 6} 210L${x + d - 2} 280L${x + d} 260`; x += d; }
    s += P('ecg', `<path d="${ecg}H880" stroke="#e03131" stroke-width="2" fill="none"/>${T(500, 200, 'Elettrocardiogramma', 'start', 'sm')}`);
    s += P('rsa', `${T(560, 310, 'battiti più vicini', 'middle', 'lev')}${T(700, 310, 'battiti più distanti', 'middle', 'lev')}<path d="M520 330H880" stroke="#adb5bd"/>${T(690, 350, 'aritmia sinusale respiratoria (banda 0,15-0,4 Hz)', 'middle', 'lev')}`);
    s += P('hrv', `<rect x="480" y="400" width="410" height="144" rx="12" fill="#fff9db" stroke="#e67700"/>${T(685, 426, 'Variabilità della frequenza cardiaca', 'middle', 'dn')}${T(685, 450, 'più alta: freno vagale efficiente', 'middle', 'sm')}${T(685, 472, 'Nell\'uomo va con una prefrontale più efficiente', 'middle', 'sm')}${T(685, 494, 'e un migliore autocontrollo (Thayer 2009):', 'middle', 'sm')}${T(685, 516, 'sono correlazioni, non prove di causa', 'middle', 'sm')}`);
    return s;
  },
  parts: {
    vmpfc: ['Prefrontale ventromediale', 'Frena l\'amigdala e così, indirettamente, lascia lavorare il freno vagale. È il cuore del modello dell\'integrazione neuroviscerale (Thayer).'],
    amy: ['Amigdala e ipotalamo', 'Nella minaccia riducono il vago e attivano il simpatico: il cuore accelera.'],
    nts: ['Nucleo del tratto solitario', 'Riceve dai recettori della pressione (barocettori) e dai recettori di stiramento dei polmoni, e regola i nuclei del vago.'],
    na: ['Nuclei del vago', 'Nucleo ambiguo e nucleo motore dorsale nel bulbo: origine delle fibre del vago per il cuore.'],
    iml: ['Simpatico', 'Neuroni pregangliari del midollo toracico, poi gangli cervicali e toracici, poi il cuore.'],
    cuore: ['Nodo del seno', 'Il segnapassi naturale del cuore. Da solo batterebbe più veloce di quanto fa a riposo: a riposo prevale il freno vagale.'],
    vago: ['Freno vagale', 'L\'acetilcolina sui recettori muscarinici rallenta il nodo del seno.'],
    symp: ['Acceleratore simpatico', 'La noradrenalina sui recettori beta-1 accelera il cuore e ne aumenta la forza. I beta-bloccanti agiscono qui.'],
    reg: ['Regolazione dall\'alto', 'La prefrontale frena l\'amigdala; il nucleo del tratto solitario regola il vago.'],
    tempi: ['Velocità diverse', 'L\'effetto del vago è rapido (da un battito all\'altro), quello del simpatico più lento (secondi): per questo le oscillazioni veloci del battito riflettono soprattutto il vago.'],
    resp: ['Respiro', 'In inspirazione i recettori di stiramento dei polmoni, attraverso il nucleo del tratto solitario, riducono il vago: il cuore accelera. In espirazione il freno torna.'],
    ecg: ['Elettrocardiogramma', 'Si misura la distanza tra un battito e l\'altro (intervallo R-R).'],
    rsa: ['Aritmia sinusale respiratoria', 'L\'oscillazione del battito con il respiro, nella banda di frequenza alta (circa 0,15-0,4 Hz negli adulti): è l\'indice più usato del freno vagale. Va interpretata tenendo conto della frequenza del respiro.'],
    hrv: ['Variabilità della frequenza cardiaca', 'Un cuore sano non batte come un metronomo. Nell\'uomo una variabilità più alta a riposo si associa a migliori prestazioni nelle funzioni esecutive e a più attività prefrontale (Thayer, 2009): sono correlazioni.']
  },
  passi: [
    { testo: 'Il cuore ha un segnapassi, il nodo del seno, e due comandi: un freno e un acceleratore.', parts: ['cuore'] },
    { testo: 'Il freno è il vago: dai suoi nuclei nel bulbo l\'acetilcolina rallenta il cuore, e lo fa da un battito all\'altro.', parts: ['na', 'vago'], pulse: ['ps-vago'] },
    { testo: 'L\'acceleratore è il simpatico: la noradrenalina accelera il cuore e lo rende più forte, in alcuni secondi.', parts: ['iml', 'symp', 'tempi'], pulse: ['ps-symp'] },
    { testo: 'Dall\'alto, la prefrontale ventromediale frena l\'amigdala: quando la minaccia cala, il freno vagale riprende.', parts: ['vmpfc', 'amy', 'nts', 'reg'], pulse: ['ps-reg'] },
    { testo: 'Respirando, il cuore accelera in inspirazione e rallenta in espirazione: è l\'aritmia sinusale respiratoria.', parts: ['resp', 'ecg', 'rsa'] },
    { testo: 'La variabilità del battito è un indice del freno vagale. Nell\'uomo è più alta in chi regola meglio emozioni e attenzione, ma si tratta di correlazioni.', parts: ['hrv'] }
  ]
};

F.paura.breve = 'Circuito della paura'; F.ricompensa.breve = 'Ricompensa e dopamina'; F.stress.breve = 'Stress e cortisolo'; F.startle.breve = 'Trasalimento e paura'; F.eda.breve = 'Conduttanza cutanea'; F.vago.breve = 'Cuore e vago';
const M = window.MECT, nuove = Object.keys(F).filter(k => !M.LIST.includes(k));
if (window.TAVOLE && window.TAVOLE.crea) window.MECT = window.TAVOLE.crea(Object.assign(M.F, F), M.LIST.concat(nuove));
else { /* motore incorporato in mectav.js (versioni senza tavole.js): si aggiungono le figure al catalogo esistente */
  Object.assign(M.F, F); M.LIST.push(...nuove);
  if (Array.isArray(M.GROUPS)) for (const g of [...new Set(nuove.map(k => F[k].gruppo))]) M.GROUPS.push([g, nuove.filter(k => F[k].gruppo === g)]);
}
})();
