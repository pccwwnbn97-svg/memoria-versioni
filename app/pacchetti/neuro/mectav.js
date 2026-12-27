/* Tavole illustrate in stile libro di testo: figure disegnate a mano in SVG, con nomi a richiamo,
   didascalia, racconto passo per passo (con animazioni), quiz «trova la struttura» e schede per ogni parte.
   Contenuti del pacchetto di neuroscienze; il motore che le mostra è in web/tavole.js. */
window.MECT = (function () {
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const C = {
  tis: '#f8dcbc', tis2: '#fcebd8', tis3: '#efc597', out: '#6b4f3a', red: '#d8443c', blu: '#cfe8f5', blu2: '#86c2e0',
  hel: '#f3b43f', helo: '#93660f', grn: '#a9d6a1', grno: '#4c8a45', pnk: '#d867a6', pnko: '#8e2f66', bone: '#f1e6cf', boneo: '#a08e6c',
  mus: '#e7a39b', muso: '#a3544b', or: '#f08c2e', oro: '#a8560f', teal: '#5aa9a9', hair: '#c8925f', hairo: '#7a4f2a', gel: '#d3ead0'
};
/* ---------- primitive di disegno ---------- */
function L(k, ax, ay, lx, ly, txt, anc) {
  const a = anc || (lx < ax - 2 ? 'end' : lx > ax + 2 ? 'start' : 'middle');
  const tx = lx + (a === 'end' ? -4 : a === 'start' ? 4 : 0), lines = String(txt).split('\n');
  const ty = ly + 4 - (lines.length - 1) * 7;
  return `<g class="tl" data-p="${k}"><path d="M${ax} ${ay}L${lx} ${ly}"/><circle cx="${ax}" cy="${ay}" r="1.6"/><text x="${tx}" y="${ty}" text-anchor="${a}">${lines.map((t, i) => `<tspan x="${tx}" dy="${i ? 14 : 0}">${t}</tspan>`).join('')}</text></g>`;
}
function LT(k, x, y, txt, anc = 'middle', cls = '') {
  const lines = String(txt).split('\n'), ty = y + 4 - (lines.length - 1) * 7;
  return `<g class="tl nl ${cls}" data-p="${k}"><text x="${x}" y="${ty}" text-anchor="${anc}">${lines.map((t, i) => `<tspan x="${x}" dy="${i ? 14 : 0}">${t}</tspan>`).join('')}</text></g>`;
}
const P = (k, inner, attrs = '') => `<g class="tp" data-p="${k}" ${attrs}>${inner}</g>`;
const T = (x, y, t, a = 'middle', cls = 'tt') => `<text class="${cls}" x="${x}" y="${y}" text-anchor="${a}">${t}</text>`;
const hx = (x, y, w, h, f = C.hel, s = C.helo, lab = '') => `<rect x="${x - w / 2}" y="${y}" width="${w}" height="${h}" rx="${w / 2}" fill="${f}" stroke="${s}" stroke-width="1.2"/><rect x="${x - w / 2 + 2.5}" y="${y + 4}" width="${w / 4}" height="${h - 8}" rx="${w / 8}" fill="#fff" opacity=".35"/>${lab ? `<text class="hl" x="${x}" y="${y + h / 2 + 4}" text-anchor="middle">${lab}</text>` : ''}`;
const arrowDefs = `<defs><marker id="tvA" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker><marker id="tvT" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M5 0V10" stroke="context-stroke" stroke-width="2.5"/></marker></defs>`;
const ion = (x, y, t, f = '#f6d54a', cls = '') => `<g class="${cls}"><circle cx="${x}" cy="${y}" r="9" fill="${f}" stroke="#8a6d0b" stroke-width="1"/><text class="ion" x="${x}" y="${y + 3.5}" text-anchor="middle">${t}</text></g>`;
/* membrana a doppio strato: teste e code dei fosfolipidi */
function bilayer(x0, x1, yTop, yBot, gaps = []) {
  let s = '';
  for (let x = x0; x <= x1; x += 15) {
    if (gaps.some(([a, b]) => x > a && x < b)) continue;
    s += `<path d="M${x - 2} ${yTop + 6}q-3 10 0 20q3 10 0 18M${x + 2} ${yTop + 6}q3 10 0 20q-3 10 0 18M${x - 2} ${yBot - 6}q-3 -10 0 -20q3 -10 0 -18M${x + 2} ${yBot - 6}q3 -10 0 -20q-3 -10 0 -18" stroke="#7fb3cc" stroke-width="1" fill="none"/>`;
    s += `<circle cx="${x}" cy="${yTop}" r="6.5" fill="${C.blu}" stroke="#4d8db0" stroke-width="1.1"/><circle cx="${x}" cy="${yBot}" r="6.5" fill="${C.blu}" stroke="#4d8db0" stroke-width="1.1"/>`;
  }
  return s;
}
/* ramificazione di assoni (alberino deterministico) */
function tuft(x, y, ang, len, depth, out) {
  const r = ang * Math.PI / 180, x2 = x + Math.cos(r) * len, y2 = y + Math.sin(r) * len;
  out.push(`M${x.toFixed(1)} ${y.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`);
  if (depth > 0) { tuft(x2, y2, ang - 28, len * 0.68, depth - 1, out); tuft(x2, y2, ang + 24, len * 0.62, depth - 1, out); }
  return out;
}
const tufts = (list, d = 2) => list.map(([x, y, a, l]) => tuft(x, y, a, l, d, []).join('')).join('');

/* ---------- encefalo sagittale (base comune per i sistemi di trasmettitori) ---------- */
const REG = {
  cx: ['Corteccia cerebrale', 'Manto di sostanza grigia del telencefalo.'],
  hip: ['Ippocampo', 'Memoria dichiarativa e spaziale; regolazione dello stress e dell\'umore.'],
  str: ['Striato (caudato-putamen)', 'Nucleo della base: selezione delle azioni, abitudini, ricompensa.'],
  thal: ['Talamo', 'Stazione di relè e di filtro verso la corteccia.'],
  hyp: ['Ipotalamo', 'Omeostasi: fame, sete, temperatura, ormoni, ritmi.'],
  scn: ['Nucleo soprachiasmatico', 'Orologio circadiano principale.'],
  amy: ['Amigdala', 'Paura, valore emotivo degli stimoli.'],
  sept: ['Setto', 'Collegato a ippocampo e ipotalamo: ritmo theta, motivazione.'],
  ob: ['Bulbo olfattivo', 'Prima stazione della via olfattiva.'],
  cb: ['Cervelletto', 'Coordinazione motoria e apprendimento motorio.'],
  cord: ['Midollo spinale', 'Vie discendenti e ascendenti; corna dorsali (sensibilità) e ventrali (motorie).'],
  bs: ['Tronco encefalico', 'Mesencefalo, ponte e bulbo: nuclei dei nervi cranici, formazione reticolare.']
};
function brainSag(roles = {}) {
  const rg = (k, shape) => P(k, shape);
  return `<g class="brain">
  <path d="M110 215C140 140 260 70 400 70C480 70 540 105 555 150C560 120 600 95 640 105C700 120 720 180 690 225C730 235 790 240 880 250L880 285C790 285 720 290 660 300C600 320 540 330 500 322C470 318 440 300 400 305C370 330 330 330 310 300C260 290 180 290 140 270C120 262 110 250 110 240Z" fill="${C.tis}" stroke="${C.out}" stroke-width="1.6"/>
  ${rg('ob', `<ellipse cx="96" cy="238" rx="32" ry="23" fill="${C.tis}" stroke="${C.out}" stroke-width="1.6"/>`)}
  ${rg('cx', `<path d="M128 218C158 142 270 82 400 82C472 82 528 112 546 152L528 162C508 128 462 104 400 104C292 104 194 152 158 222Z" fill="${C.tis3}" opacity=".75"/>`)}
  <path d="M215 192C290 142 420 137 482 178" stroke="#fff6e4" stroke-width="9" fill="none" stroke-linecap="round"/>
  ${rg('hip', `<path d="M412 162C452 150 502 170 508 206C496 200 472 182 422 180Z" fill="#efbf8c" stroke="${C.out}" stroke-width=".9"/>`)}
  ${rg('str', `<ellipse cx="265" cy="216" rx="42" ry="25" fill="#f2c99a" stroke="${C.out}" stroke-width=".9"/>`)}
  ${rg('thal', `<ellipse cx="395" cy="217" rx="40" ry="22" fill="#f2c99a" stroke="${C.out}" stroke-width=".9"/>`)}
  ${rg('hyp', `<ellipse cx="350" cy="282" rx="34" ry="15" fill="#f2c99a" stroke="${C.out}" stroke-width=".9"/>`)}
  ${rg('sept', `<ellipse cx="222" cy="238" rx="14" ry="10" fill="#f2c99a" stroke="${C.out}" stroke-width=".9"/>`)}
  ${rg('amy', `<circle cx="292" cy="262" r="11" fill="#f2c99a" stroke="${C.out}" stroke-width=".9"/>`)}
  ${rg('scn', `<circle cx="318" cy="296" r="5" fill="#e9a86b" stroke="${C.out}" stroke-width=".8"/>`)}
  ${rg('cb', `<path d="M560 150C590 110 660 105 690 150C705 185 690 215 670 225C630 235 580 220 560 195Z" fill="#f3cda0" stroke="${C.out}" stroke-width=".9"/><path d="M575 175C600 140 650 135 675 165M582 195C610 165 650 160 672 190M598 213C620 195 650 192 665 207M600 150C625 125 655 128 672 145" stroke="#b98a5a" stroke-width=".9" fill="none"/>`)}
  ${rg('bs', `<path d="M455 240C500 232 560 240 600 262C640 272 680 272 700 262L700 296C660 302 610 318 560 322C520 326 480 318 455 300Z" fill="#f5d4ad" opacity=".9"/>`)}
  ${rg('cord', `<path d="M700 262C760 255 820 255 880 258L880 282C820 284 760 290 700 296Z" fill="#f5d4ad" opacity=".9"/>`)}
  </g>`;
}

/* =====================================================================
   FIGURE
   ===================================================================== */
const F = {};

/* ---------- 1. arco riflesso ---------- */
F.riflesso = {
  titolo: 'Arco riflesso di retrazione', gruppo: 'Eccitabilità e canali', w: 900, h: 520, corso: 'nb',
  didascalia: 'Percorso dell\'eccitazione in un riflesso spinale semplificato che fa ritrarre la gamba da uno stimolo doloroso. In ognuno dei tre neuroni e nel muscolo l\'eccitazione comincia con un potenziale lento e locale e viaggia come potenziale d\'azione (a.p.): potenziale generatore (g.p.) nel recettore, potenziali postsinaptici eccitatori (e.p.s.p.) in interneurone e motoneurone, potenziale di placca (e.p.p.) nella giunzione neuromuscolare. Ogni neurone ha anche altre connessioni non mostrate.',
  svg() {
    let hairs = ''; for (let x = 82; x < 262; x += 30) hairs += `<path d="M${x} 152C${x - 2} 120 ${x + 4} 80 ${x + 10} 52" stroke="#5b3a22" stroke-width="2" fill="none"/><ellipse cx="${x}" cy="153" rx="4" ry="7" fill="#e8a48d" stroke="#8b5a44" stroke-width=".8"/>`;
    const cx = 700, cy = 195, half = `M0 -18C-18 -26 -38 -60 -58 -72C-70 -76 -72 -64 -60 -50C-48 -38 -48 -22 -55 -8C-75 10 -95 35 -88 58C-80 74 -55 66 -40 48C-28 34 -15 24 0 22Z`;
    return `${arrowDefs}
    ${P('skin', `<rect x="60" y="100" width="210" height="76" fill="#f6d6c4" stroke="#a4705a" stroke-width="1.2"/><path d="M60 100Q75 90 90 100T120 100T150 100T180 100T210 100T240 100T270 100L270 112L60 112Z" fill="#eeb39d" stroke="#a4705a" stroke-width="1"/>${hairs}<path d="M165 168L160 140L150 116M160 140L168 114M165 150L182 118" stroke="${C.red}" stroke-width="1.6" fill="none"/>`)}
    ${P('cord', `<ellipse cx="${cx}" cy="${cy}" rx="150" ry="92" fill="#f7e3bd" stroke="${C.out}" stroke-width="1.6"/><g transform="translate(${cx} ${cy})"><path d="${half}" fill="#f1c27f" stroke="#b07b35" stroke-width="1.2"/><g transform="scale(-1 1)"><path d="${half}" fill="#f1c27f" stroke="#b07b35" stroke-width="1.2"/></g><circle r="3.5" fill="#fff" stroke="#b07b35"/></g><path d="M${cx} ${cy - 92}L${cx} ${cy - 70}" stroke="${C.out}"/>`)}
    ${P('drg', `<ellipse cx="520" cy="176" rx="24" ry="15" fill="${C.tis3}" stroke="${C.out}" stroke-width="1.2"/><circle cx="520" cy="168" r="6" fill="${C.red}"/><path d="M520 174V180" stroke="${C.red}" stroke-width="2"/>`)}
    ${P('bone', `<path d="M480 296L298 448" stroke="${C.boneo}" stroke-width="40" stroke-linecap="round"/><path d="M480 296L298 448" stroke="${C.bone}" stroke-width="36" stroke-linecap="round"/><circle cx="296" cy="456" r="28" fill="${C.bone}" stroke="${C.boneo}" stroke-width="1.5"/><path d="M290 470L298 520" stroke="${C.boneo}" stroke-width="38"/><path d="M290 470L298 520" stroke="${C.bone}" stroke-width="34"/><ellipse cx="266" cy="436" rx="11" ry="17" transform="rotate(-30 266 436)" fill="#f6eedd" stroke="${C.boneo}"/>`)}
    ${P('musc', `<g transform="rotate(-41 369 346)"><g class="mfib"><ellipse cx="369" cy="346" rx="100" ry="21" fill="${C.mus}" stroke="${C.muso}" stroke-width="1.3"/><path d="M290 340H448M282 347H456M292 354H446" stroke="${C.muso}" stroke-width=".6" opacity=".6"/></g></g>`)}
    ${P('aff', `<path id="rf-a" d="M165 168C175 232 262 252 362 246C432 242 470 206 520 178L600 150C625 140 640 140 652 148" stroke="${C.red}" stroke-width="2.6" fill="none"/><circle cx="652" cy="148" r="3.5" fill="${C.red}"/>`)}
    ${P('inter', `<circle cx="668" cy="172" r="7" fill="${C.red}"/><path id="rf-i" d="M668 172C662 198 644 220 634 242" stroke="${C.red}" stroke-width="2.2" fill="none"/>`)}
    ${P('moto', `<path d="M620 240L640 244L632 262Z" fill="${C.red}"/><path id="rf-m" d="M630 252C602 264 576 270 556 272C482 278 420 300 376 330C364 338 356 344 352 350" stroke="${C.red}" stroke-width="2.6" fill="none"/>`)}
    ${P('npl', `<path d="M344 344q8 4 14 14" stroke="${C.oro}" stroke-width="4" fill="none" stroke-linecap="round"/>`)}
    ${P('gp', T(292, 142, 'g.p.', 'start', 'pot'))}
    ${P('ap', `${T(300, 232, 'a.p.', 'middle', 'pot')}<path d="M282 238l24 6" stroke="#222" stroke-width="1.2" marker-end="url(#tvA)"/>${T(585, 136, 'a.p.', 'middle', 'pot')}${T(478, 262, 'a.p.', 'middle', 'pot')}<path d="M500 274l-24 8" stroke="#222" stroke-width="1.2" marker-end="url(#tvA)"/>`)}
    ${P('epsp', `${T(690, 140, 'e.p.s.p.', 'start', 'pot')}${T(606, 232, 'e.p.s.p.', 'end', 'pot')}`)}
    ${P('epp', T(330, 378, 'e.p.p.', 'end', 'pot'))}
    ${L('skin', 240, 108, 300, 72, 'Recettore cutaneo')}
    ${L('aff', 230, 246, 160, 292, 'Neurone afferente')}
    ${L('drg', 520, 161, 520, 96, 'Ganglio della\nradice dorsale', 'middle')}
    ${L('inter', 674, 168, 760, 88, 'Interneurone')}
    ${L('cord', 810, 250, 800, 330, 'Midollo spinale', 'middle')}
    ${L('moto', 626, 256, 600, 330, 'Motoneurone', 'middle')}
    ${L('musc', 300, 395, 200, 360, 'Muscolo')}
    ${L('npl', 356, 354, 430, 420, 'Placca motrice')}
    ${L('bone', 298, 470, 200, 470, 'Ginocchio')}
    `;
  },
  parts: {
    skin: ['Recettore cutaneo', 'Terminazione nervosa libera (nocicettore) nella cute. Lo stimolo apre canali (TRPV1, Piezo, ASIC) e genera un potenziale generatore graduato, proporzionale all\'intensità.'],
    aff: ['Neurone afferente', 'Neurone sensitivo pseudounipolare (fibre Aδ e C per il dolore): porta i potenziali d\'azione dalla periferia al midollo; l\'impulso non passa dal soma.'],
    drg: ['Ganglio della radice dorsale', 'Contiene i corpi cellulari dei neuroni sensitivi; l\'assone centrale entra nel midollo dalla radice dorsale.'],
    inter: ['Interneurone', 'Nella sostanza grigia del corno dorsale/zona intermedia: riceve l\'afferente ed eccita i motoneuroni dei flessori. Altri interneuroni inibitori bloccano gli estensori (innervazione reciproca).'],
    cord: ['Midollo spinale', 'Sostanza grigia a farfalla (corna dorsali sensitive, ventrali motorie) circondata dalla sostanza bianca dei fasci.'],
    moto: ['Motoneurone α', 'Nel corno ventrale. Somma gli e.p.s.p.; se il segmento iniziale dell\'assone raggiunge la soglia parte il potenziale d\'azione, che esce dalla radice ventrale.'],
    musc: ['Muscolo', 'Il potenziale d\'azione della fibra muscolare corre nei tubuli T, libera Ca²⁺ dal reticolo sarcoplasmatico e fa contrarre la fibra.'],
    npl: ['Placca motrice', 'Giunzione neuromuscolare: l\'ACh rilasciata apre i recettori nicotinici e genera il potenziale di placca (e.p.p.), sempre sopra soglia. Bersaglio di curaro e tossina botulinica; colpita nella miastenia grave.'],
    bone: ['Ginocchio', 'Femore, rotula e tibia: il muscolo che si contrae muove l\'articolazione.'],
    gp: ['g.p. · potenziale generatore', 'Potenziale lento, graduato e locale nel recettore sensoriale: più forte lo stimolo, più grande il potenziale e più alta la frequenza di scarica.'],
    ap: ['a.p. · potenziale d\'azione', 'Tutto o nulla: si propaga senza perdere ampiezza lungo l\'assone (canali Na⁺ e K⁺ voltaggio-dipendenti).'],
    epsp: ['e.p.s.p. · potenziale postsinaptico eccitatorio', 'Graduato, dura pochi millisecondi; si somma nel tempo e nello spazio fino a raggiungere la soglia.'],
    epp: ['e.p.p. · potenziale di placca', 'Grande potenziale postsinaptico della fibra muscolare, con un ampio margine di sicurezza.']
  },
  passi: [
    { testo: 'Lo stimolo doloroso deforma o scalda la cute: nel recettore si apre una corrente e nasce un potenziale generatore (g.p.), lento e graduato.', parts: ['skin', 'gp'] },
    { testo: 'Se il g.p. supera la soglia nel primo nodo, parte una serie di potenziali d\'azione lungo il neurone afferente, che ha il corpo nel ganglio della radice dorsale.', parts: ['aff', 'drg', 'ap'], pulse: ['rf-a'] },
    { testo: 'Nel corno dorsale l\'afferente rilascia glutammato: nell\'interneurone nascono e.p.s.p. che, sommati, fanno partire un potenziale d\'azione.', parts: ['inter', 'epsp', 'cord'], pulse: ['rf-i'] },
    { testo: 'Il motoneurone α del corno ventrale somma gli e.p.s.p.; il potenziale d\'azione esce dalla radice ventrale e corre lungo il nervo fino al muscolo.', parts: ['moto', 'ap'], pulse: ['rf-m'] },
    { testo: 'Alla placca motrice l\'acetilcolina genera il potenziale di placca (e.p.p.); il potenziale d\'azione muscolare fa contrarre il muscolo e la gamba si ritrae.', parts: ['npl', 'epp', 'musc'], cls: 'contr' },
    { testo: 'In sintesi: in ogni cellula un potenziale locale e graduato (g.p., e.p.s.p., e.p.p.) si trasforma in un potenziale d\'azione che si propaga. Il riflesso usa almeno due sinapsi (polisinaptico).', parts: ['gp', 'epsp', 'epp', 'ap'], pulse: ['rf-a', 'rf-i', 'rf-m'] }
  ]
};

/* ---------- 2. canale Na+ voltaggio-dipendente: unità funzionali ---------- */
F.canale = {
  titolo: 'Unità funzionali di un canale Na⁺ voltaggio-dipendente', gruppo: 'Eccitabilità e canali', w: 900, h: 500, corso: 'nb',
  didascalia: 'Schema delle parti funzionali di un canale ionico voltaggio-dipendente (le forme sono di fantasia, le dimensioni indicative). Con «Siti di farmaci e tossine» compaiono i siti di legame ipotizzati sul canale Na⁺: TTX, tetrodotossina e saxitossina; ScTx, tossine di scorpione e di anemone; BTX, batracotossina, aconitina, veratridina; LA, anestetici locali; Ca²⁺, ioni bivalenti che schermano le cariche negative di superficie.',
  toggles: [['tox', 'Siti di farmaci e tossine']],
  svg() {
    const half = `<path d="M438 150C420 136 340 132 312 158C296 175 304 196 322 206L322 318C300 332 296 360 318 378C340 396 410 394 430 372L432 352L428 300L428 252L443 218L432 182Z" fill="${C.tis}" stroke="${C.out}" stroke-width="1.5"/>`;
    const s4 = `<g class="s4m" style="transform-box:fill-box;transition:transform .5s">${hx(352, 226, 20, 74, C.grn, C.grno)}<text class="pl" x="352" y="244" text-anchor="middle">+</text><text class="pl" x="352" y="262" text-anchor="middle">+</text><text class="pl" x="352" y="280" text-anchor="middle">+</text></g>`;
    const filt = `<g><circle cx="436" cy="210" r="5" fill="#fff" stroke="${C.out}"/><text class="mn" x="436" y="213" text-anchor="middle">−</text><circle cx="433" cy="226" r="5" fill="#fff" stroke="${C.out}"/><text class="mn" x="433" y="229" text-anchor="middle">−</text></g>`;
    const gate = `<path class="gatef" d="M430 338L452 344L430 352Z" fill="#d9a46d" stroke="${C.out}" style="transform-box:view-box;transform-origin:430px 345px;transition:transform .45s"/>`;
    const sideL = `${P('half', half)}${P('s4', s4)}${P('filtro', filt)}${P('gate', gate)}`;
    return `${arrowDefs}
    ${T(70, 120, 'Esterno', 'start', 'side')}${T(70, 440, 'Interno', 'start', 'side')}
    ${P('memb', bilayer(40, 860, 196, 326, [[300, 600], [690, 712]]))}
    ${sideL}
    <g transform="translate(900 0) scale(-1 1)">${sideL}</g>
    ${P('poro', `<path d="M445 165L455 165L457 330L443 330Z" fill="#fff8ec" opacity=".01"/>`)}
    ${P('glico', `<path d="M360 136V112M360 120l-9 -8M360 120l9 -8M354 110l-4 -6M366 110l4 -6M540 136V114M540 122l-9 -8M540 122l9 -8" stroke="#6f8f3a" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="351" cy="111" r="3" fill="#9cc25a"/><circle cx="369" cy="111" r="3" fill="#9cc25a"/><circle cx="531" cy="113" r="3" fill="#9cc25a"/><circle cx="549" cy="113" r="3" fill="#9cc25a"/>`)}
    ${P('fosfo', `<circle cx="332" cy="396" r="9" fill="#fff3c4" stroke="#a07a10"/><text class="ion" x="332" y="400" text-anchor="middle">P</text><circle cx="584" cy="390" r="9" fill="#fff3c4" stroke="#a07a10"/><text class="ion" x="584" y="394" text-anchor="middle">P</text><circle cx="604" cy="372" r="9" fill="#fff3c4" stroke="#a07a10"/><text class="ion" x="604" y="376" text-anchor="middle">P</text>`)}
    ${P('anc', `<path d="M318 380C300 400 312 420 292 440C280 452 262 452 250 462" stroke="${C.or}" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M582 380C600 400 588 420 608 440C620 452 638 452 650 462" stroke="${C.or}" stroke-width="7" fill="none" stroke-linecap="round"/>`)}
    ${P('inact', `<path id="cn-chain" d="M470 380Q492 410 505 418" stroke="${C.out}" stroke-width="2.5" fill="none"/><circle id="cn-ball" cx="505" cy="418" r="11" fill="#c98b4e" stroke="${C.out}" stroke-width="1.3"/><text id="cn-ifm" class="ion" x="505" y="421" text-anchor="middle">IFM</text>`)}
    ${P('beta', `${hx(700, 192, 18, 140, '#e9cf9c', C.helo)}<path d="M700 192C700 160 670 140 680 115C690 92 730 92 738 115C746 140 715 160 712 192" fill="#f6e3bd" stroke="${C.helo}" stroke-width="1.3"/><path d="M700 332C700 360 720 372 730 390" stroke="${C.helo}" stroke-width="2.5" fill="none"/>`)}
    <g class="ions">${ion(450, 70, 'Na⁺', '#f6d54a', 'ionf i1')}${ion(450, 70, 'Na⁺', '#f6d54a', 'ionf i2')}${ion(450, 70, 'Na⁺', '#f6d54a', 'ionf i3')}${ion(410, 92, 'Na⁺')}${ion(492, 86, 'Na⁺')}${ion(380, 70, 'Na⁺')}</g>
    <g class="toxg">
      ${P('ttx', `<path d="M432 160C428 140 472 140 468 160C466 172 434 172 432 160Z" fill="${C.pnk}" stroke="${C.pnko}"/><text class="tox" x="450" y="163" text-anchor="middle">TTX</text>`)}
      ${P('sctx', `<path d="M300 190C282 170 300 150 322 158C342 166 336 196 318 200C310 202 304 196 300 190Z" fill="${C.pnk}" stroke="${C.pnko}"/><text class="tox" x="316" y="183" text-anchor="middle">ScTx</text>`)}
      ${P('btx', `<path d="M440 262C436 248 464 248 462 262L462 290C462 300 440 300 440 290Z" fill="${C.pnk}" stroke="${C.pnko}"/><text class="tox" x="451" y="279" text-anchor="middle">BTX</text>`)}
      ${P('la', `<ellipse cx="451" cy="318" rx="13" ry="10" fill="${C.pnk}" stroke="${C.pnko}"/><text class="tox" x="451" y="322" text-anchor="middle">LA</text>`)}
      ${P('ca', `${ion(294, 228, 'Ca²⁺', '#f3a6cf')}${ion(608, 232, 'Ca²⁺', '#f3a6cf')}`)}
    </g>
    ${L('filtro', 436, 218, 230, 150, 'Filtro di selettività')}
    ${L('poro', 450, 284, 640, 270, 'Poro')}
    ${L('s4', 548, 240, 640, 225, 'Sensore di voltaggio (S4)')}
    ${L('gate', 462, 345, 640, 330, 'Cancello di attivazione')}
    ${L('inact', 482, 392, 640, 440, 'Cancello di inattivazione\n(motivo IFM, ansa III–IV)')}
    ${L('glico', 360, 112, 250, 86, 'Glicosilazione')}
    ${L('fosfo', 330, 404, 180, 410, 'Fosforilazione\n(PKA, PKC)')}
    ${L('anc', 262, 455, 190, 486, 'Proteina di ancoraggio (anchirina)', 'middle')}
    ${L('beta', 732, 110, 770, 80, 'Subunità β')}
    ${L('memb', 120, 212, 90, 270, 'Doppio strato\nlipidico', 'middle')}
    ${L('half', 310, 300, 230, 300, 'Subunità α')}
    `;
  },
  parts: {
    filtro: ['Filtro di selettività', 'Punto più stretto del poro, formato dalle anse P dei 4 domini. Nel canale Na⁺ l\'anello DEKA (Asp, Glu, Lys, Ala) riconosce Na⁺ parzialmente idratato; nel canale K⁺ la sequenza TVGYG coordina K⁺ disidratato.'],
    poro: ['Poro', 'Via d\'acqua attraverso la membrana, rivestita dai segmenti S5–S6 e dalle anse P. Lascia passare ~10⁷ ioni al secondo.'],
    s4: ['Sensore di voltaggio (S4)', 'Elica S4 con un\'arginina o una lisina ogni tre residui. La depolarizzazione la spinge verso l\'esterno (corrente di gating) e il movimento apre il cancello tramite il linker S4–S5.'],
    gate: ['Cancello di attivazione', 'Incrocio delle eliche S6 all\'imbocco interno del poro: si apre quando i sensori di voltaggio si spostano.'],
    inact: ['Cancello di inattivazione', 'Nei canali Na⁺ l\'ansa intracellulare tra i domini III e IV porta il motivo IFM (Ile-Phe-Met), che entro ~1 ms tappa il poro aperto («palla e catena»). Nei canali K⁺ di tipo Shaker lo fa la palla N-terminale.'],
    glico: ['Glicosilazione', 'Catene di zuccheri (molto acido sialico) sulle anse extracellulari: aggiungono cariche negative e servono al ripiegamento e al traffico del canale.'],
    fosfo: ['Siti di fosforilazione', 'PKA e PKC fosforilano le anse intracellulari (soprattutto I–II) e riducono la corrente Na⁺: così i neuromodulatori regolano l\'eccitabilità.'],
    anc: ['Proteina di ancoraggio', 'L\'anchirina G lega il canale (ansa II–III) al citoscheletro di spettrina e lo concentra nel segmento iniziale dell\'assone e nei nodi di Ranvier.'],
    beta: ['Subunità β', 'Proteina con un solo passaggio transmembrana e un dominio extracellulare tipo immunoglobulina (β1–β4): modula il gating e funziona da molecola di adesione. Mutazioni di SCN1B: epilessia GEFS+.'],
    memb: ['Doppio strato lipidico', 'Fosfolipidi con testa polare verso l\'acqua e code idrofobe all\'interno: impermeabile agli ioni senza canali.'],
    half: ['Subunità α', 'Una catena di ~2000 aminoacidi con 4 domini omologhi (I–IV) di 6 eliche: da sola forma il poro e il sensore di voltaggio.'],
    ttx: ['TTX e STX', 'Tetrodotossina (pesce palla) e saxitossina (dinoflagellati): tappano l\'imbocco esterno del poro (sito 1) con il gruppo guanidinio. Paralisi, ma il canale cardiaco NaV1.5 è poco sensibile.'],
    sctx: ['Tossine di scorpione e di anemone', 'Tossine α (sito 3) rallentano l\'inattivazione; tossine β (sito 4) intrappolano il sensore S4 del dominio II e spostano l\'attivazione a potenziali più negativi.'],
    btx: ['Batracotossina e simili', 'Batracotossina, veratridina, aconitina e grayanotossina sono liposolubili: si legano nel poro (sito 2), tengono il canale aperto e aboliscono l\'inattivazione.'],
    la: ['Anestetici locali', 'Lidocaina e simili entrano dal lato interno, dal poro aperto, e si legano alla S6 del dominio IV: il blocco è uso-dipendente, più forte nelle fibre che scaricano spesso. Usati anche come antiaritmici di classe Ib.'],
    ca: ['Ca²⁺ di superficie', 'Gli ioni bivalenti schermano le cariche negative di superficie: con poco Ca²⁺ extracellulare il canale si apre più facilmente (tetania da ipocalcemia).']
  },
  state(svg, st) {
    const up = st === 'open' || st === 'inact';
    svg.querySelectorAll('.s4m').forEach(e => { e.style.transform = up ? 'translateY(-16px)' : ''; });
    svg.querySelectorAll('.gatef').forEach(e => { e.style.transform = up ? 'rotate(70deg)' : ''; });
    svg.classList.toggle('flow', st === 'open');
    const to = st === 'inact' ? [451, 350] : [505, 418];
    const b = svg.querySelector('#cn-ball'), t = svg.querySelector('#cn-ifm'), c = svg.querySelector('#cn-chain');
    const from = [+b.getAttribute('cx'), +b.getAttribute('cy')], t0 = performance.now();
    const step = now => {
      const k = Math.min(1, (now - t0) / 450), e = k * (2 - k), x = from[0] + (to[0] - from[0]) * e, y = from[1] + (to[1] - from[1]) * e;
      b.setAttribute('cx', x); b.setAttribute('cy', y); t.setAttribute('x', x); t.setAttribute('y', y + 3);
      c.setAttribute('d', `M470 380Q${(470 + x) / 2 + 18} ${(380 + y) / 2 + 22} ${x} ${y}`);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  },
  passi: [
    { testo: 'A riposo (circa −70 mV) i sensori di voltaggio S4 sono spinti verso l\'interno dal campo elettrico e il cancello di attivazione è chiuso.', parts: ['s4', 'gate'], st: 'rest' },
    { testo: 'Il filtro di selettività, formato dalle anse P dei quattro domini, sceglie lo ione: nel canale Na⁺ l\'anello DEKA preferisce Na⁺ a K⁺ di 10–20 volte.', parts: ['filtro', 'poro'], st: 'rest' },
    { testo: 'La depolarizzazione spinge fuori le cariche positive delle S4 (corrente di gating): il linker S4–S5 tira le S6 e il cancello si apre. Na⁺ entra seguendo il gradiente elettrochimico.', parts: ['s4', 'gate', 'poro'], st: 'open' },
    { testo: 'Dopo circa 1 ms il motivo IFM dell\'ansa III–IV tappa il poro dall\'interno: il canale è inattivato anche se la membrana resta depolarizzata.', parts: ['inact'], st: 'inact' },
    { testo: 'Con la ripolarizzazione le S4 tornano giù, l\'IFM si stacca e il canale torna chiudibile: è il periodo refrattario.', parts: ['s4', 'inact'], st: 'rest' },
    { testo: 'Anchirina, fosforilazione e subunità β decidono dove si trova il canale e quanto è eccitabile.', parts: ['anc', 'fosfo', 'beta', 'glico'], st: 'rest' },
    { testo: 'Farmaci e tossine: TTX/STX tappano il poro da fuori; tossine di scorpione alterano S4 e inattivazione; BTX e veratridina tengono il canale aperto; gli anestetici locali lo bloccano da dentro, di più quando scarica spesso.', parts: ['ttx', 'sctx', 'btx', 'la', 'ca'], cls: 'tox', st: 'rest' }
  ]
};

/* ---------- 3. topologia dei canali voltaggio-dipendenti ---------- */
function dom6(x0, y0, opt = {}) {
  const hxw = 12, hh = 64, xs = [0, 1, 2, 3, 4, 5].map(j => x0 + j * 17 + (j >= 4 ? 8 : 0));
  let s = '';
  const top = (a, b) => `<path d="M${a} ${y0}C${a} ${y0 - 26} ${b} ${y0 - 26} ${b} ${y0}" class="lp"/>`;
  const bot = (a, b) => `<path d="M${a} ${y0 + hh}C${a} ${y0 + hh + 24} ${b} ${y0 + hh + 24} ${b} ${y0 + hh}" class="lp"/>`;
  s += top(xs[0], xs[1]) + bot(xs[1], xs[2]) + top(xs[2], xs[3]) + bot(xs[3], xs[4]);
  const m = (xs[4] + xs[5]) / 2;
  const pl = `<path d="M${xs[4]} ${y0}C${xs[4]} ${y0 - 34} ${m - 7} ${y0 - 34} ${m - 4} ${y0 + 22}C${m - 2} ${y0 + 32} ${m + 2} ${y0 + 32} ${m + 4} ${y0 + 22}C${m + 7} ${y0 - 34} ${xs[5]} ${y0 - 34} ${xs[5]} ${y0}" class="lp pl2"/>`;
  xs.forEach((x, j) => {
    const h = hx(x, y0 - 2, hxw, hh + 4, j === 3 ? C.grn : C.hel, j === 3 ? C.grno : C.helo);
    const lab = `<text class="hn" x="${x}" y="${y0 + 36}" text-anchor="middle">${j + 1}</text>` + (j === 3 ? `<text class="pl" x="${x}" y="${y0 + 18}" text-anchor="middle">+</text><text class="pl" x="${x}" y="${y0 + 56}" text-anchor="middle">+</text>` : '');
    s += j === 3 && opt.s4 ? P(opt.s4, h + lab) : h + lab;
  });
  s += opt.pk ? P(opt.pk, pl) : pl;
  return { s, first: xs[0], last: xs[5] };
}
F.topologia = {
  titolo: 'Organizzazione transmembrana dei canali voltaggio-dipendenti', gruppo: 'Eccitabilità e canali', w: 900, h: 620, corso: 'nb',
  didascalia: '(A) Subunità α dei canali Na⁺ e Ca²⁺: quattro domini omologhi (I–IV) di sei eliche, con S4 (verde) sensore di voltaggio e l\'ansa P tra S5 e S6 che rientra nella membrana e forma il filtro. Accanto le subunità accessorie β e α2δ. (B) Famiglia dei canali K⁺ e parenti: ogni subunità corrisponde a un solo dominio e ne servono quattro per fare un canale. Kv, canale K⁺ voltaggio-dipendente; KCa, attivato dal Ca²⁺ (BK); CNG, attivato da nucleotidi ciclici; Kir, rettificatore entrante. Cilindri = eliche; linee = anse, lunghezze indicative.',
  svg() {
    const y0 = 196, xs0 = [70, 248, 426, 604];
    let s = `${T(26, 40, 'A', 'start', 'pan')}${T(26, 360, 'B', 'start', 'pan')}`;
    s += `<rect x="30" y="${y0}" width="840" height="60" fill="${C.blu}" stroke="${C.blu2}"/>`;
    s += `<rect x="30" y="430" width="840" height="60" fill="${C.blu}" stroke="${C.blu2}"/>`;
    s += T(40, y0 - 64, 'Esterno', 'start', 'side') + T(870, y0 + 150, 'Interno', 'end', 'side');
    const ds = xs0.map((x, i) => dom6(x, y0, { pk: 'ploop', s4: 's4' }));
    const nm = ['I', 'II', 'III', 'IV'];
    ds.forEach((d, i) => { s += P('d' + (i + 1), `<rect x="${d.first - 10}" y="${y0 - 40}" width="${d.last - d.first + 20}" height="130" fill="transparent"/>${d.s}`); s += T((d.first + d.last) / 2, y0 - 50, nm[i], 'middle', 'dn'); });
    s += P('nter', `<path d="M${ds[0].first} ${y0 + 64}C${ds[0].first} ${y0 + 100} 50 ${y0 + 96} 40 ${y0 + 116}" class="lp"/>${T(40, y0 + 134, 'H₃N⁺', 'middle', 'tt')}`);
    for (let i = 0; i < 3; i++) {
      const a = ds[i].last, b = ds[i + 1].first, deep = i === 2 ? 40 : 78;
      const path = `<path d="M${a} ${y0 + 64}C${a} ${y0 + 64 + deep} ${b} ${y0 + 64 + deep} ${b} ${y0 + 64}" class="lp"/>`;
      if (i === 2) s += P('ifm', path + `<circle cx="${(a + b) / 2}" cy="${y0 + 94}" r="8" fill="${C.red}"/><text class="ion" x="${(a + b) / 2}" y="${y0 + 97.5}" text-anchor="middle" fill="#fff">IFM</text>`);
      else s += path;
    }
    s += P('cter', `<path d="M${ds[3].last} ${y0 + 64}C${ds[3].last} ${y0 + 110} 740 ${y0 + 90} 760 ${y0 + 120}" class="lp"/>${T(764, y0 + 138, 'COO⁻', 'middle', 'tt')}`);
    s += P('beta', `${hx(812, y0 - 2, 12, 68, '#e9cf9c', C.helo)}<path d="M812 ${y0}C812 ${y0 - 30} 790 ${y0 - 40} 796 ${y0 - 64}C802 ${y0 - 86} 836 ${y0 - 84} 836 ${y0 - 60}C836 ${y0 - 40} 812 ${y0 - 28} 812 ${y0 - 4}" class="lp"/><path d="M812 ${y0 + 64}C812 ${y0 + 84} 826 ${y0 + 92} 832 ${y0 + 108}" class="lp"/>`);
    s += P('a2d', `${hx(720, y0 - 2, 12, 68, '#e9cf9c', C.helo)}<path d="M720 ${y0 - 2}V${y0 - 30}" class="lp"/><path d="M690 ${y0 - 30}C690 ${y0 - 70} 760 ${y0 - 70} 760 ${y0 - 30}C760 ${y0 - 14} 690 ${y0 - 14} 690 ${y0 - 30}Z" fill="#f6e3bd" stroke="${C.helo}" stroke-width="1.2"/>${T(725, y0 - 38, 'α2', 'middle', 'hn')}${T(732, y0 + 34, 'δ', 'start', 'hn')}`);
    const yb = 430;
    const kv = dom6(70, yb, { s4: 's4', pk: 'ploop' });
    s += P('kv', `<rect x="40" y="${yb - 40}" width="140" height="140" fill="transparent"/>${kv.s}<path d="M70 ${yb + 64}C70 ${yb + 100} 50 ${yb + 96} 44 ${yb + 112}" class="lp"/>${T(44, yb + 128, 'H₃N⁺', 'middle', 'tt')}<path d="M${kv.last} ${yb + 64}C${kv.last} ${yb + 100} 175 ${yb + 100} 180 ${yb + 116}" class="lp"/>${T(184, yb + 130, 'COO⁻', 'middle', 'tt')}`);
    const kca = dom6(300, yb, { s4: 's4', pk: 'ploop' });
    s += P('kca', `<rect x="250" y="${yb - 40}" width="180" height="150" fill="transparent"/>${hx(274, yb - 2, 12, 68)}<text class="hn" x="274" y="${yb + 36}" text-anchor="middle">0</text><path d="M274 ${yb + 64}C274 ${yb + 90} 300 ${yb + 90} 300 ${yb + 64}" class="lp"/><path d="M274 ${yb - 2}C274 ${yb - 28} 256 ${yb - 30} 254 ${yb - 50}" class="lp"/>${kca.s}<path d="M${kca.last} ${yb + 64}C${kca.last} ${yb + 90} 380 ${yb + 100} 392 ${yb + 104}" class="lp"/><ellipse cx="408" cy="${yb + 112}" rx="20" ry="12" fill="#f6e3bd" stroke="${C.helo}"/><ellipse cx="408" cy="${yb + 138}" rx="20" ry="12" fill="#f6e3bd" stroke="${C.helo}"/>${T(434, yb + 128, 'RCK', 'start', 'tt')}`);
    const cng = dom6(510, yb, { s4: 's4', pk: 'ploop' });
    s += P('cng', `<rect x="480" y="${yb - 40}" width="160" height="150" fill="transparent"/>${cng.s}<path d="M510 ${yb + 64}C510 ${yb + 96} 494 ${yb + 100} 490 ${yb + 112}" class="lp"/><path d="M${cng.last} ${yb + 64}C${cng.last} ${yb + 94} 610 ${yb + 100} 614 ${yb + 106}" class="lp"/><circle cx="624" cy="${yb + 120}" r="16" fill="#f6e3bd" stroke="${C.helo}"/>${T(624, yb + 124, 'CNBD', 'middle', 'hn')}`);
    const kx = [750, 784];
    s += P('kir', `<rect x="720" y="${yb - 40}" width="100" height="150" fill="transparent"/><path d="M750 ${yb}C750 ${yb - 34} 760 ${yb - 34} 763 ${yb + 22}C765 ${yb + 32} 769 ${yb + 32} 771 ${yb + 22}C774 ${yb - 34} 784 ${yb - 34} 784 ${yb}" class="lp pl2"/>${hx(kx[0], yb - 2, 12, 68)}${hx(kx[1], yb - 2, 12, 68)}<text class="hn" x="750" y="${yb + 36}" text-anchor="middle">M1</text><text class="hn" x="784" y="${yb + 36}" text-anchor="middle">M2</text><path d="M750 ${yb + 64}C750 ${yb + 94} 732 ${yb + 98} 728 ${yb + 110}" class="lp"/><path d="M784 ${yb + 64}C784 ${yb + 96} 800 ${yb + 100} 806 ${yb + 112}" class="lp"/>`);
    [['Kv', 110], ['KCa', 350], ['CNG', 560], ['Kir', 767]].forEach(([t, x]) => { s += `<path d="M${x - 50} 590H${x + 50}" stroke="#444" stroke-width="1"/>` + T(x, 584, t, 'middle', 'dn'); });
    s += L('s4', ds[1].first + 51, y0 + 20, 300, 110, 'S4: sensore di voltaggio');
    s += L('ploop', ds[2].first + 84, y0 + 18, 520, 110, 'Ansa P (filtro)');
    s += L('ifm', 515, y0 + 100, 520, y0 + 150, 'Ansa III–IV con IFM\n(inattivazione)', 'middle');
    s += L('nter', 40, y0 + 120, 90, y0 + 155, 'N-terminale');
    s += L('cter', 764, y0 + 120, 700, y0 + 160, 'C-terminale');
    s += L('beta', 836, y0 - 60, 870, y0 - 120, 'Subunità β', 'end');
    s += L('a2d', 690, y0 - 30, 620, y0 - 110, 'Subunità α2δ');
    return s;
  },
  parts: {
    d1: ['Dominio I', 'Primo dei quattro domini omologhi della subunità α (S1–S6). Nel canale Na⁺ l\'ansa I–II porta i siti di fosforilazione per PKA.'],
    d2: ['Dominio II', 'Secondo dominio; l\'ansa II–III lega l\'anchirina (canali Na⁺) o, nei canali CaV1.1 del muscolo, il recettore della rianodina (accoppiamento eccitazione-contrazione).'],
    d3: ['Dominio III', 'Terzo dominio; l\'ansa III–IV che segue porta il motivo IFM dell\'inattivazione rapida.'],
    d4: ['Dominio IV', 'Il suo S4 è il più lento e controlla l\'inattivazione; la S6 lega gli anestetici locali.'],
    s4: ['Segmento S4', 'Elica con un residuo carico positivamente (Arg/Lys) ogni tre: sente il campo elettrico e si sposta con la depolarizzazione. Mutazioni delle arginine: canalopatie (paralisi periodica, epilessie).'],
    ploop: ['Ansa P', 'Ansa tra S5 e S6 che rientra parzialmente nella membrana: le quattro anse P rivestono il filtro di selettività.'],
    ifm: ['Ansa III–IV', 'Contiene Ile-Phe-Met: si piega sull\'imbocco interno del poro e inattiva il canale. Mutazioni qui (SCN4A, SCN5A) causano miotonie e sindrome del QT lungo di tipo 3.'],
    nter: ['N-terminale', 'Inizio della catena polipeptidica, nel citoplasma.'],
    cter: ['C-terminale', 'Coda citoplasmatica: lega calmodulina e proteine di impalcatura.'],
    beta: ['Subunità β', 'Un passaggio transmembrana e un dominio Ig extracellulare (canali Na⁺: β1–β4). Nei canali Ca²⁺ la subunità β è invece intracellulare.'],
    a2d: ['Subunità α2δ', 'Dei canali Ca²⁺: α2 extracellulare unita da un ponte disolfuro a δ, ancorata alla membrana. Bersaglio di gabapentin e pregabalin (dolore neuropatico).'],
    kv: ['Kv', 'Canale K⁺ voltaggio-dipendente: sei eliche come un dominio del canale Na⁺; quattro subunità formano il canale (tetramero). Shaker, KCNQ, hERG.'],
    kca: ['KCa (BK)', 'Canale K⁺ a grande conduttanza attivato da Ca²⁺ e voltaggio: ha un\'elica S0 in più e una lunga coda con i domini RCK che legano il Ca²⁺.'],
    cng: ['CNG', 'Canale attivato da nucleotidi ciclici (cGMP nei fotorecettori, cAMP nell\'olfatto): S4 poco sensibile al voltaggio, dominio CNBD nella coda.'],
    kir: ['Kir', 'Rettificatore entrante: solo due eliche (M1, M2) e l\'ansa P. Il blocco da Mg²⁺ e poliammine interne fa passare più corrente in entrata. GIRK (attivati da Gβγ), KATP (Kir6.2, cellule β).']
  },
  passi: [
    { testo: 'La subunità α dei canali Na⁺ e Ca²⁺ è una sola lunga catena con quattro domini omologhi (I–IV) uniti da anse intracellulari.', parts: ['d1', 'd2', 'd3', 'd4'] },
    { testo: 'Ogni dominio ha sei eliche transmembrana (S1–S6). S1–S4 formano il modulo sensore di voltaggio, S5–S6 il modulo del poro.', parts: ['d1'] },
    { testo: 'S4 porta una carica positiva ogni tre residui: è il sensore di voltaggio.', parts: ['s4'] },
    { testo: 'Le anse P tra S5 e S6 rientrano nella membrana: le quattro anse insieme formano il filtro di selettività.', parts: ['ploop'] },
    { testo: 'L\'ansa tra III e IV, con il motivo IFM, inattiva il canale.', parts: ['ifm'] },
    { testo: 'Subunità accessorie: β (Na⁺) e α2δ (Ca²⁺, bersaglio di gabapentin e pregabalin) regolano traffico e gating.', parts: ['beta', 'a2d'] },
    { testo: 'I canali K⁺ sono fatti da quattro subunità separate, ognuna simile a un dominio: Kv (6 eliche), KCa con S0 e domini RCK, CNG con il sito per i nucleotidi ciclici, Kir con sole due eliche.', parts: ['kv', 'kca', 'cng', 'kir'] },
    { testo: 'Evoluzione: dal canale a due eliche (tipo Kir) si è arrivati al dominio di sei eliche e poi, per duplicazione genica, alla catena con quattro domini dei canali Ca²⁺ e Na⁺.', parts: ['kir', 'kv', 'd1', 'd2', 'd3', 'd4'] }
  ]
};

/* ---------- 4. stati del canale ---------- */
function chanIcon(x, y, n, kind) {
  const sq = (dx, dy, mv) => `<rect x="${x + dx}" y="${y + dy}" width="24" height="24" rx="3" fill="${mv ? '#ffd27a' : C.hel}" stroke="${C.helo}" stroke-width="1.3"/>${mv ? `<rect x="${x + dx + 6}" y="${y + dy + (dy < 0 ? -5 : 24)}" width="12" height="5" fill="${C.grn}" stroke="${C.grno}"/>` : ''}`;
  const g = kind === 'C' ? 1 : 6;
  const pos = [[-24 - g, -24 - g], [g, -24 - g], [-24 - g, g], [g, g]];
  let s = pos.map((p, i) => sq(p[0], p[1], i < n)).join('');
  if (kind !== 'C') s += `<path d="M${x} ${y - 30}V${y + 30}" stroke="#1971c2" stroke-width="2.2" marker-end="url(#tvA)"/>`;
  if (kind === 'I') s += `<circle cx="${x}" cy="${y + 36}" r="8" fill="#c98b4e" stroke="${C.out}"/>`;
  return s;
}
F.stati = {
  titolo: 'Stati del canale: chiuso, aperto, inattivato', gruppo: 'Eccitabilità e canali', w: 900, h: 400, corso: 'nb',
  didascalia: 'Schema cinetico di un canale voltaggio-dipendente con quattro sensori. Ogni sensore che si sposta (verde) trasferisce carica (ΔQ, corrente di gating) e porta a uno stato chiuso successivo; quando tutti e quattro si sono spostati il canale si apre. Dall\'aperto l\'inattivazione è rapida, dagli stati chiusi è lenta; per tornare disponibile il canale deve ripolarizzarsi.',
  svg() {
    const xs = [90, 230, 370, 510, 680], y = 120;
    let s = arrowDefs + T(90, 50, 'Chiuso', 'middle', 'dn') + T(680, 50, 'Aperto', 'middle', 'dn');
    for (let i = 0; i < 4; i++) {
      s += P('c' + i, `<rect x="${xs[i] - 45}" y="${y - 45}" width="90" height="90" fill="transparent"/>${chanIcon(xs[i], y, i, 'C')}`);
      const a = xs[i] + 40, b = xs[i + 1] - 40;
      s += P('dq', `<path d="M${a} ${y - 6}H${b}" stroke="${C.red}" stroke-width="1.6" marker-end="url(#tvA)"/><path d="M${b} ${y + 6}H${a}" stroke="#999" stroke-width="1.2" marker-end="url(#tvA)"/>${T((a + b) / 2, y - 14, 'ΔQ', 'middle', 'tt')}${T((a + b) / 2, y + 22, '+1 S4', 'middle', 'sm')}`);
    }
    s += P('o', `<rect x="635" y="75" width="90" height="90" fill="transparent"/>${chanIcon(680, y, 4, 'O')}${T(720, y + 4, 'Na⁺', 'start', 'tt')}`);
    s += P('i', `<rect x="545" y="245" width="90" height="100" fill="transparent"/>${chanIcon(590, 290, 4, 'I')}`);
    s += T(590, 380, 'Inattivato', 'middle', 'dn');
    s += P('fast', `<path d="M660 165L612 240" stroke="${C.red}" stroke-width="1.6" marker-end="url(#tvA)"/>${T(650, 212, 'Veloce', 'start', 'tt')}`);
    s += P('slow', `<path d="M520 165L568 240" stroke="#666" stroke-width="1.4" stroke-dasharray="5 4" marker-end="url(#tvA)"/>${T(520, 212, 'Lenta', 'end', 'tt')}`);
    s += P('rec', `<path d="M545 300C380 340 120 330 80 185" stroke="#1971c2" stroke-width="1.4" fill="none" stroke-dasharray="2 4" marker-end="url(#tvA)"/>${T(300, 340, 'Recupero (ripolarizzazione)', 'middle', 'sm')}`);
    s += P('hb', `<path d="M60 236V246H520V236" stroke="#444" fill="none"/>${T(290, 263, 'h: inattivazione possibile anche dagli stati chiusi', 'middle', 'sm')}`);
    return s +
      LT('c0', 90, 175, 'C0') + LT('c1', 230, 175, 'C1') + LT('c2', 370, 175, 'C2') + LT('c3', 510, 175, 'C3') + LT('o', 680, 185, 'O') + LT('i', 650, 300, 'I', 'start');
  },
  parts: {
    c0: ['C0 · chiuso a riposo', 'Nessun sensore spostato: a −70 mV quasi tutti i canali sono qui.'],
    c1: ['C1', 'Un sensore S4 si è spostato verso l\'esterno: è passata una piccola carica (corrente di gating), ma il poro è ancora chiuso.'],
    c2: ['C2', 'Due sensori spostati. Le transizioni tra stati chiusi dipendono dal voltaggio.'],
    c3: ['C3', 'Tre sensori spostati: il canale è «pronto» e da qui può anche inattivarsi lentamente senza aprirsi.'],
    o: ['O · aperto', 'Quando tutti e quattro i sensori sono fuori, un passaggio finale concertato apre il poro: passa la corrente ionica.'],
    i: ['I · inattivato', 'Poro tappato (IFM nei canali Na⁺). È refrattario: non si riapre finché la membrana non si ripolarizza.'],
    dq: ['ΔQ · carica di gating', 'Ogni spostamento di un S4 sposta ~3 cariche elementari nel campo: si misura come corrente di gating, prima della corrente ionica.'],
    fast: ['Inattivazione rapida', 'Dallo stato aperto, in circa 1 ms: chiude il potenziale d\'azione del Na⁺.'],
    slow: ['Inattivazione dagli stati chiusi', 'Più lenta: spiega perché una depolarizzazione lenta e prolungata riduce i canali disponibili (accomodazione).'],
    rec: ['Recupero', 'La ripolarizzazione riporta i canali inattivati nello stato chiuso: definisce il periodo refrattario.'],
    hb: ['h (variabile di inattivazione)', 'Nel modello di Hodgkin e Huxley: probabilità che il cancello di inattivazione sia aperto.']
  },
  passi: [
    { testo: 'A riposo il canale è nello stato chiuso C0: tutti i sensori sono «giù».', parts: ['c0'] },
    { testo: 'La depolarizzazione sposta i sensori uno alla volta: ogni passo trasferisce carica (ΔQ) ed è reversibile.', parts: ['c1', 'c2', 'c3', 'dq'] },
    { testo: 'Quando tutti e quattro si sono spostati, un ultimo passaggio concertato apre il poro: il canale è aperto (O).', parts: ['o'] },
    { testo: 'Dall\'aperto il canale si inattiva in fretta (I): è la fine del potenziale d\'azione del Na⁺.', parts: ['fast', 'i'] },
    { testo: 'Il canale può inattivarsi anche senza aprirsi, dagli stati chiusi, più lentamente.', parts: ['slow', 'hb'] },
    { testo: 'Solo la ripolarizzazione lo riporta a C0 (recupero): fino ad allora la cellula è refrattaria.', parts: ['rec', 'c0'] }
  ]
};

/* ---------- 5. sistema serotoninergico ---------- */
F.serotonina = {
  titolo: 'Il sistema serotoninergico', gruppo: 'Sistemi di neurotrasmettitori', w: 900, h: 470, corso: 'nb',
  didascalia: 'Sezione sagittale schematica (roditore): gruppi di corpi cellulari serotoninergici B1–B9 (Dahlström e Fuxe) lungo la linea mediana del tronco encefalico e loro proiezioni principali. Con «Fibre D e M» compare il doppio sistema che innerva il prosencefalo: fibre D sottili e varicose dal rafe dorsale, fibre M spesse con grandi bottoni dal rafe mediano.',
  toggles: [['dm', 'Fibre D e M']],
  svg() {
    const nuc = [['b9', 'B9', 476, 268], ['dr', 'B7', 486, 240], ['dr', 'B6', 512, 254], ['mr', 'B8', 503, 274], ['mr', 'B5', 534, 276], ['b4', 'B4', 578, 256], ['b13', 'B3', 604, 288], ['b13', 'B2', 642, 274], ['b13', 'B1', 668, 286]];
    const asc = 'M492 254C440 272 390 278 344 272M344 272C300 266 250 252 222 238M344 272C270 262 180 252 112 240M222 238C200 190 260 112 400 96C470 92 520 118 540 150M486 240C455 226 425 220 400 217M503 270C478 220 470 200 462 182M344 272C330 280 322 290 318 296M300 262C320 266 335 270 344 272M265 216C280 230 300 245 344 272';
    const tf = tufts([[300, 112, -70, 26], [380, 98, -80, 22], [450, 100, -60, 22], [520, 122, -40, 20], [240, 160, -100, 24], [265, 214, 200, 18], [395, 215, -90, 14], [462, 180, -120, 16], [112, 240, 180, 14]]);
    const desc = 'M604 288C690 290 790 280 880 270M578 256C592 232 610 210 628 190M642 274C700 274 780 266 880 262';
    const tf2 = tufts([[628, 190, -110, 16], [620, 205, -60, 14]], 1);
    return `${arrowDefs}${brainSag()}
    ${P('asc', `<path d="${asc}" class="ax5"/><path d="${tf}" class="ax5 thin"/>`)}
    ${P('desc', `<path d="${desc}" class="ax5"/><path d="${tf2}" class="ax5 thin"/>`)}
    <g class="dmg">
      ${P('dfib', `<path d="M486 240C440 200 420 160 390 120M486 240C420 220 330 210 270 214M390 120C360 110 330 112 300 118" stroke="#2f9e44" stroke-width="1.6" stroke-dasharray="1.5 4" fill="none" stroke-linecap="round"/>`)}
      ${P('mfib', `<path d="M503 274C485 230 470 200 450 176M503 274C470 240 400 160 340 120" stroke="${C.red}" stroke-width="3" fill="none"/>${[[470, 196], [452, 178], [440, 170], [380, 150], [356, 130]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.5" fill="${C.red}"/>`).join('')}`)}
      <g transform="translate(40 330)"><rect width="250" height="66" rx="8" fill="#fff" stroke="#ccc"/><path d="M14 22H60" stroke="#2f9e44" stroke-width="1.6" stroke-dasharray="1.5 4"/><text class="sm" x="70" y="26">Fibre D (rafe dorsale): sottili, varicose</text><path d="M14 46H60" stroke="${C.red}" stroke-width="3"/><circle cx="37" cy="46" r="4.5" fill="${C.red}"/><text class="sm" x="70" y="50">Fibre M (rafe mediano): bottoni grandi</text></g>
    </g>
    ${nuc.map(([k, t, x, y]) => P(k, `<circle cx="${x}" cy="${y}" r="10" fill="#fff6d8" stroke="${C.oro}" stroke-width="1.2" stroke-dasharray="3 2"/><text class="bn" x="${x}" y="${y + 3.5}" text-anchor="middle">${t}</text>`)).join('')}
    ${L('cx', 330, 92, 330, 40, 'Corteccia')}
    ${L('hip', 470, 172, 520, 52, 'Ippocampo')}
    ${L('str', 250, 206, 200, 120, 'Striato (C. Put)')}
    ${L('thal', 395, 217, 430, 380, 'Talamo')}
    ${L('hyp', 352, 290, 360, 395, 'Ipotalamo')}
    ${L('scn', 318, 299, 340, 410, 'N. soprachiasmatico', 'middle')}
    ${L('amy', 290, 270, 230, 320, 'Amigdala', 'end')}
    ${L('sept', 214, 242, 160, 190, 'Setto')}
    ${L('ob', 80, 250, 60, 300, 'Bulbo olfattivo', 'middle')}
    ${L('cb', 660, 140, 700, 70, 'Cervelletto')}
    ${L('cord', 820, 270, 820, 330, 'Midollo spinale', 'middle')}
    ` +
    L('dr', 492, 232, 540, 190, 'Rafe dorsale (B6–B7)') + L('mr', 520, 282, 520, 360, 'Rafe mediano (B5, B8)', 'middle') + L('b13', 640, 290, 680, 360, 'Rafe magno, oscuro,\npallido (B1–B3)', 'middle') + L('b4', 582, 250, 620, 228, 'B4') + L('b9', 470, 274, 430, 330, 'B9', 'end');
  },
  parts: Object.assign({}, REG, {
    dr: ['Nucleo del rafe dorsale (B6–B7)', 'Il gruppo serotoninergico più grande: proietta a corteccia, striato, talamo, amigdala. Origina le fibre D (sottili, molto ramificate, con varicosità piccole: trasmissione di volume). Gli autorecettori 5-HT1A somatodendritici frenano la scarica: per questo gli SSRI agiscono dopo settimane.'],
    mr: ['Nucleo del rafe mediano (B5, B8)', 'Proietta soprattutto a ippocampo, setto e ipotalamo. Origina le fibre M: spesse, poco ramificate, con grandi bottoni rotondi che fanno sinapsi vere (es. sugli interneuroni a canestro del giro dentato).'],
    b9: ['Gruppo B9', 'Cellule nel tegmento sopra il lemnisco mediale; si uniscono alle proiezioni ascendenti.'],
    b13: ['Rafe magno, oscuro e pallido (B1–B3)', 'Proiezioni discendenti al midollo: controllo del dolore nel corno dorsale (via discendente PAG → rafe magno), eccitabilità dei motoneuroni, funzioni autonomiche.'],
    b4: ['Gruppo B4', 'Piccolo gruppo nel ponte, vicino ai nuclei vestibolari; proietta al cervelletto e al tronco.'],
    asc: ['Proiezioni ascendenti', 'Dai gruppi rostrali (B5–B9), lungo il fascio prosencefalico mediale, a quasi tutto il prosencefalo: umore, ansia, sonno, appetito, impulsività.'],
    desc: ['Proiezioni discendenti', 'Dai gruppi caudali (B1–B4) al midollo spinale e al cervelletto.'],
    dfib: ['Fibre D', 'Dal rafe dorsale: sottili e molto ramificate, con piccole varicosità fusiformi; la serotonina diffonde senza sinapsi definite. Più sensibili alla neurotossicità dell\'MDMA e della p-cloroamfetamina.'],
    mfib: ['Fibre M', 'Dal rafe mediano: spesse, non varicose, con grandi bottoni rotondi che formano sinapsi ben definite.']
  }),
  passi: [
    { testo: 'La serotonina si sintetizza nei neuroni del rafe: triptofano → 5-idrossitriptofano (triptofano idrossilasi 2, con BH₄; tappa limitante) → serotonina (decarbossilasi degli L-aminoacidi aromatici, con PLP).', parts: ['dr', 'mr'] },
    { testo: 'I corpi cellulari formano i gruppi B1–B9 lungo la linea mediana del tronco encefalico, dal mesencefalo al bulbo.', parts: ['dr', 'mr', 'b9', 'b4', 'b13'] },
    { testo: 'I gruppi rostrali (rafe dorsale e mediano, B9) mandano assoni lungo il fascio prosencefalico mediale a corteccia, ippocampo, striato, talamo, ipotalamo, setto, amigdala e bulbo olfattivo.', parts: ['dr', 'mr', 'b9', 'asc', 'cx', 'hip', 'str', 'thal', 'hyp', 'sept', 'amy', 'ob'] },
    { testo: 'I gruppi caudali (B1–B4) proiettano a cervelletto e midollo spinale: modulano dolore, tono motorio e funzioni autonomiche.', parts: ['b13', 'b4', 'desc', 'cord', 'cb'] },
    { testo: 'Il prosencefalo riceve due sistemi di fibre: D, sottili e varicose, dal rafe dorsale; M, spesse con grandi bottoni, dal rafe mediano.', parts: ['dfib', 'mfib', 'dr', 'mr'], cls: 'dm' },
    { testo: 'Fine del segnale: ricaptazione dal trasportatore SERT (bersaglio degli SSRI) e degradazione da MAO-A ad acido 5-idrossindolacetico (5-HIAA). Farmaci: triptani (5-HT1B/1D), ondansetron (5-HT3), antipsicotici atipici (5-HT2A), buspirone (5-HT1A).', parts: ['dr', 'mr', 'asc'] }
  ]
};

/* ---------- 6. sistema istaminergico ---------- */
F.istamina = {
  titolo: 'Il sistema istaminergico', gruppo: 'Sistemi di neurotrasmettitori', w: 900, h: 470, corso: 'nb',
  didascalia: 'Sezione sagittale schematica: i neuroni istaminergici stanno solo nel nucleo tuberomammillare (TMN, sottogruppi E1–E5) dell\'ipotalamo posteriore, ma proiettano a quasi tutto il sistema nervoso centrale con vie ascendenti e discendenti.',
  svg() {
    const tmn = [[358, 292], [368, 286], [378, 294], [388, 288], [372, 300], [362, 300], [384, 300], [394, 296], [352, 286], [376, 280]];
    const asc = [[112, 240, 'M370 290C300 280 200 255 116 242'], [0, 0, 'M370 290C250 250 210 140 330 98'], [0, 0, 'M372 288C370 200 420 120 480 108'], [0, 0, 'M374 288C420 230 470 200 500 196'], [0, 0, 'M370 288C330 260 300 236 272 222'], [0, 0, 'M376 286C385 260 392 240 395 228'], [0, 0, 'M364 292C340 286 316 276 300 266'], [0, 0, 'M366 288C320 270 260 250 230 240'], [0, 0, 'M372 288C430 170 520 110 545 140']];
    const desc = ['M386 296C480 270 560 230 620 200', 'M390 298C470 300 560 290 650 284', 'M392 300C520 300 700 280 876 268', 'M384 294C430 280 460 260 486 246'];
    return `${arrowDefs}${brainSag()}
    ${P('asc', asc.map(a => `<path d="${a[2]}" class="ax6" marker-end="url(#tvA)"/>`).join(''))}
    ${P('desc', desc.map(d => `<path d="${d}" class="ax6" marker-end="url(#tvA)"/>`).join(''))}
    ${P('tmn', `<ellipse cx="374" cy="292" rx="30" ry="15" fill="#fde2dc" stroke="${C.red}" stroke-dasharray="3 2"/>${tmn.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.6" fill="${C.red}"/>`).join('')}`)}
    ${L('tmn', 368, 304, 300, 412, 'Nucleo tuberomammillare\n(TMN, E1–E5)', 'middle')}
    ${L('cx', 330, 92, 330, 40, 'Corteccia')}
    ${L('hip', 470, 172, 520, 52, 'Ippocampo')}
    ${L('str', 250, 206, 200, 120, 'Striato')}
    ` +
    L('thal', 412, 226, 480, 432, 'Talamo', 'middle') + L('amy', 290, 270, 230, 320, 'Amigdala', 'end') + L('sept', 214, 242, 160, 190, 'Setto') + L('ob', 80, 250, 60, 300, 'Bulbo olfattivo', 'middle') + L('cb', 660, 140, 700, 70, 'Cervelletto') + L('bs', 580, 300, 680, 400, 'Tronco encefalico\n(rafe, locus coeruleus, n. tratto solitario)', 'middle') + L('cord', 820, 270, 820, 330, 'Midollo spinale', 'middle');
  },
  parts: Object.assign({}, REG, {
    tmn: ['Nucleo tuberomammillare (TMN)', 'Unica sede dei neuroni istaminergici del cervello (~64 000 nell\'uomo), divisi nei sottogruppi E1–E5. Scaricano lenti e regolari durante la veglia e tacciono nel sonno REM: sono attivati dall\'orexina e inibiti dal GABA del nucleo preottico ventrolaterale.'],
    asc: ['Proiezioni ascendenti', 'Una via ventrale (fascio prosencefalico mediale) e una dorsale portano l\'istamina a corteccia, ippocampo, striato, talamo, setto, amigdala, bulbo olfattivo e ipotalamo.'],
    desc: ['Proiezioni discendenti', 'Al tronco encefalico (rafe, locus coeruleus, nucleo del tratto solitario), al cervelletto e al midollo spinale.']
  }),
  passi: [
    { testo: 'I neuroni istaminergici stanno solo nel nucleo tuberomammillare dell\'ipotalamo posteriore, nei sottogruppi E1–E5.', parts: ['tmn', 'hyp'] },
    { testo: 'Sintesi in un solo passaggio: L-istidina → istamina, con la L-istidina decarbossilasi (HDC, dipendente dal PLP). Il trasportatore VMAT2 la carica nelle vescicole.', parts: ['tmn'] },
    { testo: 'Le vie ascendenti, ventrale e dorsale, innervano quasi tutto il prosencefalo.', parts: ['asc', 'cx', 'hip', 'str', 'thal', 'amy', 'sept', 'ob'] },
    { testo: 'Le vie discendenti raggiungono tronco encefalico, cervelletto e midollo spinale.', parts: ['desc', 'bs', 'cb', 'cord'] },
    { testo: 'Funzioni: veglia e attenzione (gli antistaminici H1 che passano la barriera danno sonnolenza; il pitolisant, agonista inverso H3, si usa nella narcolessia), appetito, termoregolazione, ormoni ipofisari.', parts: ['tmn', 'cx', 'hyp'] },
    { testo: 'Inattivazione: nei neuroni non c\'è un trasportatore di ricaptazione dedicato. L\'istamina N-metiltransferasi (HNMT) la trasforma in tele-metilistamina, poi ossidata da MAO-B; in periferia agisce soprattutto la diammina ossidasi (DAO).', parts: ['tmn', 'asc'] }
  ]
};

/* ---------- regioni aggiuntive per i sistemi monoaminergici e colinergici ---------- */
const XR = {
  pfc: ['Corteccia prefrontale', 'Funzioni esecutive, memoria di lavoro, controllo degli impulsi.'],
  nacc: ['Nucleo accumbens', 'Striato ventrale: motivazione, ricompensa, apprendimento per rinforzo.'],
  pit: ['Ipofisi', 'Ghiandola endocrina sotto l\'ipotalamo; l\'adenoipofisi produce prolattina, GH, ACTH, TSH, gonadotropine.'],
  vta: ['Area tegmentale ventrale (A10)', 'Neuroni dopaminergici del mesencefalo mediale: origine delle vie mesolimbica e mesocorticale. Scaricano con l\'errore di previsione della ricompensa.'],
  snc: ['Substantia nigra pars compacta (A9)', 'Neuroni dopaminergici pigmentati (neuromelanina): origine della via nigrostriatale. Muoiono nella malattia di Parkinson; i sintomi motori compaiono quando nello striato manca già il 70% o più della dopamina.'],
  arc: ['Nucleo arcuato (A12)', 'Neuroni dopaminergici dell\'ipotalamo: origine della via tuberoinfundibolare.']
};
const xreg = {
  pfc: `<path d="M140 196C150 160 175 134 205 120L222 148C200 160 182 180 172 204Z" fill="#e8b07c" opacity=".85" stroke="${C.out}" stroke-width=".8"/>`,
  nacc: `<ellipse cx="256" cy="252" rx="18" ry="10" fill="#f2c99a" stroke="${C.out}" stroke-width=".9"/>`,
  pit: `<path d="M352 322V330" stroke="${C.out}"/><ellipse cx="352" cy="338" rx="15" ry="9" fill="${C.tis}" stroke="${C.out}" stroke-width="1.2"/>`
};
const DAG = (k, x, y, t) => P(k, `<circle cx="${x}" cy="${y}" r="10" fill="#fff6d8" stroke="${C.oro}" stroke-width="1.2" stroke-dasharray="3 2"/><text class="bn" x="${x}" y="${y + 3.5}" text-anchor="middle">${t}</text>`);
const legend = (x, y, rows) => `<g transform="translate(${x} ${y})"><rect width="230" height="${rows.length * 20 + 12}" rx="8" fill="#fff" stroke="#ccc"/>${rows.map(([c, t, d], i) => `<path d="M12 ${18 + i * 20}H48" stroke="${c}" stroke-width="2.6"${d ? ` stroke-dasharray="${d}"` : ''}/><text class="sm" x="56" y="${22 + i * 20}">${t}</text>`).join('')}</g>`;
const vpath = (d, c, extra = '') => `<path d="${d}" stroke="${c}" stroke-width="2.2" fill="none" stroke-linecap="round" ${extra}/>`;
const vtuft = (list, c, d = 2) => `<path d="${tufts(list, d)}" stroke="${c}" stroke-width="1.1" fill="none" stroke-linecap="round"/>`;

/* ---------- 11. sistema dopaminergico ---------- */
F.dopamina = {
  titolo: 'Il sistema dopaminergico', gruppo: 'Sistemi di neurotrasmettitori', w: 900, h: 470, corso: 'nb',
  didascalia: 'Sezione sagittale schematica (roditore) con le quattro vie dopaminergiche principali: nigrostriatale dalla substantia nigra pars compacta (A9) allo striato dorsale; mesolimbica dall\'area tegmentale ventrale (A10) a nucleo accumbens, amigdala e ippocampo; mesocorticale dall\'A10 alla corteccia prefrontale; tuberoinfundibolare dal nucleo arcuato (A12) all\'eminenza mediana, dove la dopamina inibisce la prolattina.',
  svg() {
    const cN = '#1971c2', cL = C.red, cC = '#2f9e44', cT = '#7048e8';
    return `${arrowDefs}${brainSag()}${P('pfc', xreg.pfc)}${P('nacc', xreg.nacc)}${P('pit', xreg.pit)}
    ${P('nigro', vpath('M454 272C400 252 330 232 292 222', cN) + vtuft([[292, 222, 200, 16], [286, 218, -150, 14], [270, 214, 160, 12]], cN))}
    ${P('meso', vpath('M470 286C400 288 320 272 262 254', cL) + vpath('M410 288C370 286 330 278 300 266', cL) + vpath('M470 284C484 246 476 214 466 190', cL) + vtuft([[262, 254, 190, 12], [300, 266, 200, 10], [466, 190, -120, 12]], cL, 1))}
    ${P('mesoc', vpath('M466 282C380 262 250 236 196 194C182 180 180 166 184 152', cC) + vtuft([[184, 152, -100, 16], [196, 168, 220, 12], [300, 112, -80, 14]], cC, 1))}
    ${P('tubero', vpath('M362 298C358 308 354 318 352 330', cT, 'marker-end="url(#tvA)"'))}
    ${DAG('snc', 452, 270, 'A9')}${DAG('vta', 474, 288, 'A10')}${DAG('a8', 432, 262, 'A8')}${DAG('arc', 364, 298, 'A12')}
    ${legend(640, 340, [[cN, 'Nigrostriatale'], [cL, 'Mesolimbica'], [cC, 'Mesocorticale'], [cT, 'Tuberoinfundibolare']])}
    ${L('pfc', 182, 150, 120, 66, 'Corteccia prefrontale', 'middle')}
    ${L('str', 270, 206, 300, 40, 'Striato dorsale (C. Put)', 'middle')}
    ${L('nacc', 250, 258, 180, 320, 'Nucleo accumbens', 'end')}
    ${L('amy', 296, 270, 260, 360, 'Amigdala', 'end')}
    ${L('hip', 470, 172, 520, 52, 'Ippocampo')}
    ${L('pit', 352, 346, 352, 420, 'Ipofisi', 'middle')}
    ${L('arc', 368, 306, 430, 400, 'Nucleo arcuato (A12)', 'middle')}
    ${L('vta', 478, 296, 540, 360, 'Area tegmentale\nventrale (A10)', 'middle')}
    ${L('snc', 456, 262, 560, 200, 'Substantia nigra\npars compacta (A9)')}
    ${L('a8', 430, 256, 410, 140, 'Campo retrorubrale (A8)', 'middle')}
    ${L('cb', 660, 140, 700, 70, 'Cervelletto')}`;
  },
  parts: Object.assign({}, REG, XR, {
    str: ['Striato dorsale', 'Caudato-putamen: bersaglio della via nigrostriatale. D1 (via diretta, facilita il movimento) e D2 (via indiretta, la frena) sui neuroni spinosi medi.'],
    a8: ['Campo retrorubrale (A8)', 'Gruppo dopaminergico caudale alla substantia nigra, si unisce alle proiezioni nigrostriatali e mesolimbiche.'],
    nigro: ['Via nigrostriatale', 'Da A9 allo striato dorsale (~80% della dopamina cerebrale): avvio e scelta dei movimenti, abitudini. La sua degenerazione dà il Parkinson; il blocco D2 da antipsicotici dà sintomi extrapiramidali.'],
    meso: ['Via mesolimbica', 'Da A10 a nucleo accumbens, amigdala, ippocampo, tubercolo olfattivo: ricompensa e motivazione. Bersaglio di tutte le droghe d\'abuso; iperattiva nei sintomi positivi della schizofrenia.'],
    mesoc: ['Via mesocorticale', 'Da A10 alla corteccia prefrontale e cingolata: memoria di lavoro, attenzione. Ipoattiva nei sintomi negativi e cognitivi della schizofrenia.'],
    tubero: ['Via tuberoinfundibolare', 'Dal nucleo arcuato all\'eminenza mediana: la dopamina nel sangue portale inibisce la secrezione di prolattina (D2). Gli antagonisti D2 danno iperprolattinemia; la bromocriptina e la cabergolina la curano.']
  }),
  passi: [
    { testo: 'Sintesi: tirosina → L-DOPA (tirosina idrossilasi, con BH₄: tappa limitante, inibita dalla dopamina stessa e attivata dalla fosforilazione) → dopamina (decarbossilasi degli L-aminoacidi aromatici). VMAT2 la porta nelle vescicole.', parts: ['snc', 'vta'] },
    { testo: 'Via nigrostriatale: dalla substantia nigra pars compacta (A9) allo striato dorsale. Controlla l\'avvio dei movimenti; si perde nel Parkinson (terapia: L-DOPA con carbidopa, agonisti D2, inibitori di MAO-B e COMT).', parts: ['snc', 'nigro', 'str'] },
    { testo: 'Via mesolimbica: dall\'area tegmentale ventrale (A10) a nucleo accumbens, amigdala e ippocampo. Codifica l\'errore di previsione della ricompensa; è il bersaglio comune delle droghe d\'abuso.', parts: ['vta', 'meso', 'nacc', 'amy', 'hip'] },
    { testo: 'Via mesocorticale: dall\'A10 alla corteccia prefrontale, per memoria di lavoro e attenzione. Ipotesi dopaminergica della schizofrenia: troppa dopamina mesolimbica (sintomi positivi), troppo poca mesocorticale (negativi).', parts: ['vta', 'mesoc', 'pfc'] },
    { testo: 'Via tuberoinfundibolare: dal nucleo arcuato (A12) all\'eminenza mediana; la dopamina inibisce la prolattina tramite i recettori D2 dell\'ipofisi.', parts: ['arc', 'tubero', 'pit', 'hyp'] },
    { testo: 'Recettori: D1 e D5 (Gs, aumentano cAMP), D2, D3 e D4 (Gi/o, lo riducono; D2 anche autorecettore). Fine segnale: ricaptazione dal DAT (bersaglio di cocaina e metilfenidato; l\'amfetamina lo inverte), degradazione da MAO-B e COMT ad acido omovanillico (HVA).', parts: ['nigro', 'meso', 'mesoc', 'tubero'] }
  ]
};

/* ---------- 12. sistema noradrenergico ---------- */
F.noradrenalina = {
  titolo: 'Il sistema noradrenergico', gruppo: 'Sistemi di neurotrasmettitori', w: 900, h: 470, corso: 'nb',
  didascalia: 'Sezione sagittale schematica (roditore). Il locus coeruleus (A6), nel ponte dorsale, manda il fascio noradrenergico dorsale a tutta la corteccia, all\'ippocampo, al talamo e all\'amigdala, e proietta anche a cervelletto e midollo spinale. I gruppi tegmentali laterali (A1, A2, A5, A7) formano il fascio ventrale verso ipotalamo e prosencefalo basale.',
  svg() {
    const cD = C.red, cV = '#1971c2';
    const ctx = [[300, 106, -80, 20], [380, 96, -85, 20], [450, 100, -60, 18], [520, 122, -40, 18], [240, 140, -110, 20], [190, 180, -130, 18]];
    return `${arrowDefs}${brainSag()}
    ${P('dnb', vpath('M566 240C520 226 470 212 430 204C340 186 262 164 222 148C200 140 186 160 180 182', cD) + vtuft(ctx, cD, 2) + vpath('M470 212C468 200 466 194 464 186', cD) + vpath('M430 204C415 210 405 214 398 217', cD) + vpath('M440 208C380 230 320 250 296 262', cD) + vtuft([[464, 186, -120, 12], [398, 217, 180, 10], [296, 262, 200, 8]], cD, 1))}
    ${P('cbp', vpath('M570 236C590 214 608 196 628 180', cD) + vtuft([[628, 180, -100, 14], [612, 194, -40, 12]], cD, 1))}
    ${P('desc', vpath('M572 246C640 256 760 262 880 262', cD) + vpath('M594 292C660 292 780 278 880 272', cV))}
    ${P('vnb', vpath('M652 270C600 292 520 302 420 296C390 294 370 290 352 284', cV) + vpath('M420 296C380 280 300 260 240 248', cV) + vtuft([[352, 284, 180, 12], [240, 248, 200, 10]], cV, 1))}
    ${P('lc', `<ellipse cx="566" cy="240" rx="16" ry="9" fill="#dfe8ff" stroke="#3b5bdb" stroke-dasharray="3 2"/>${[[556, 240], [564, 236], [572, 242], [578, 238]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#3b5bdb"/>`).join('')}`)}
    ${DAG('ltg', 652, 270, 'A2')}${DAG('ltg', 676, 290, 'A1')}${DAG('ltg', 594, 292, 'A5')}${DAG('ltg', 540, 278, 'A7')}
    ${legend(40, 360, [[cD, 'Locus coeruleus (fascio dorsale)'], [cV, 'Gruppi laterali (fascio ventrale)']])}
    ` +
    L('lc', 566, 232, 560, 160, 'Locus coeruleus (A6)', 'middle') + L('ltg', 660, 282, 700, 360, 'Gruppi tegmentali laterali\n(A1, A2, A5, A7)', 'middle') +
    L('cx', 330, 92, 330, 40, 'Corteccia') + L('hip', 470, 172, 470, 60, 'Ippocampo', 'middle') + L('thal', 395, 220, 420, 400, 'Talamo', 'middle') + L('amy', 292, 270, 330, 420, 'Amigdala', 'middle') + L('hyp', 352, 288, 360, 380, 'Ipotalamo', 'middle') + L('cb', 668, 150, 720, 80, 'Cervelletto') + L('cord', 820, 266, 820, 330, 'Midollo spinale', 'middle') + L('ob', 80, 250, 60, 300, 'Bulbo olfattivo', 'middle');
  },
  parts: Object.assign({}, REG, {
    lc: ['Locus coeruleus (A6)', 'Circa 1500 neuroni per lato nel roditore (nell\'uomo circa 35 000 in tutto, cioè circa 17 000 per lato) nel ponte dorsale, sotto il pavimento del IV ventricolo, con assoni ramificatissimi verso quasi tutto il SNC. Scarica di più in veglia attiva e con stimoli nuovi, quasi niente nel sonno REM. Degenera presto in Alzheimer e Parkinson.'],
    ltg: ['Gruppi tegmentali laterali (A1, A2, A5, A7)', 'A1 nel bulbo ventrolaterale, A2 nel nucleo del tratto solitario, A5 e A7 nel ponte. Proiettano soprattutto a ipotalamo e prosencefalo basale (fascio ventrale) e al midollo: controllo autonomico, cardiovascolare e neuroendocrino. Vicino ci sono i gruppi adrenergici C1–C3.'],
    dnb: ['Fascio noradrenergico dorsale', 'Dal locus coeruleus a neocorteccia, ippocampo, talamo, amigdala: vigilanza, attenzione, consolidamento delle memorie emotive.'],
    vnb: ['Fascio noradrenergico ventrale', 'Dai gruppi laterali a ipotalamo, setto e prosencefalo basale: risposta allo stress (CRH), assunzione di cibo, regolazione endocrina.'],
    cbp: ['Proiezioni al cervelletto', 'Dal locus coeruleus alla corteccia cerebellare, sulle cellule di Purkinje.'],
    desc: ['Proiezioni discendenti', 'Al corno dorsale (analgesia tramite recettori α2) e al corno ventrale e intermediolaterale (motoneuroni e simpatico).']
  }),
  passi: [
    { testo: 'Sintesi: tirosina → L-DOPA (tirosina idrossilasi) → dopamina (AADC); nelle vescicole la dopamina β-idrossilasi (con rame e ascorbato) la trasforma in noradrenalina. Nei gruppi C1–C3 e nella midollare del surrene la PNMT produce adrenalina.', parts: ['lc', 'ltg'] },
    { testo: 'Il locus coeruleus (A6), nel ponte dorsale, è piccolo ma ha assoni ramificati verso quasi tutto il cervello.', parts: ['lc'] },
    { testo: 'Il fascio dorsale porta la noradrenalina a tutta la corteccia, all\'ippocampo, al talamo e all\'amigdala: vigilanza, attenzione, memoria emotiva.', parts: ['lc', 'dnb', 'cx', 'hip', 'thal', 'amy'] },
    { testo: 'Il locus coeruleus proietta anche al cervelletto e al midollo spinale, dove la noradrenalina riduce il dolore (α2).', parts: ['lc', 'cbp', 'desc', 'cb', 'cord'] },
    { testo: 'I gruppi tegmentali laterali (A1, A2, A5, A7) formano il fascio ventrale verso l\'ipotalamo: stress, pressione, appetito.', parts: ['ltg', 'vnb', 'hyp'] },
    { testo: 'Recettori: α1 (Gq), α2 (Gi, anche autorecettore: clonidina, dexmedetomidina), β1–β3 (Gs). Fine segnale: ricaptazione dal NET (bersaglio di SNRI, atomoxetina, triciclici, cocaina), degradazione da MAO-A e COMT a MHPG.', parts: ['dnb', 'vnb', 'desc'] }
  ]
};

/* ---------- 13. sistema colinergico ---------- */
F.acetilcolina = {
  titolo: 'Il sistema colinergico centrale', gruppo: 'Sistemi di neurotrasmettitori', w: 900, h: 470, corso: 'nb',
  didascalia: 'Sezione sagittale schematica (roditore) con i gruppi colinergici Ch1–Ch6. Prosencefalo basale: setto mediale (Ch1) e banda diagonale (Ch2, Ch3) verso ippocampo e bulbo olfattivo; nucleo basale di Meynert (Ch4) verso tutta la corteccia e l\'amigdala. Tronco: nuclei peduncolopontino (Ch5) e laterodorsale tegmentale (Ch6) verso talamo, mesencefalo e tronco. In più gli interneuroni colinergici dello striato e la via abenulo-interpeduncolare.',
  svg() {
    const cB = '#7048e8', cP = '#e8590c', cH = '#2f9e44';
    return `${arrowDefs}${brainSag()}
    ${P('sh', vpath('M224 236C250 190 350 160 420 168C450 172 474 182 492 192', cB) + vtuft([[460, 176, -130, 12], [492, 192, -60, 12]], cB, 1))}
    ${P('ob3', vpath('M206 262C170 256 140 248 112 242', cB) + vtuft([[112, 242, 180, 12]], cB, 1))}
    ${P('bf', vpath('M312 254C262 222 204 192 172 160', cB) + vpath('M312 254C300 190 330 130 382 100', cB) + vpath('M312 254C340 186 440 122 506 118', cB) + vpath('M312 254L298 262', cB) + vtuft([[172, 160, -120, 16], [382, 100, -80, 16], [506, 118, -40, 16], [260, 210, -110, 12]], cB, 2))}
    ${P('pt', vpath('M528 256C484 240 444 228 406 220', cP) + vpath('M526 262C506 272 488 280 472 286', cP) + vpath('M540 252C600 268 650 278 700 282', cP) + vpath('M520 254C480 270 420 284 380 290', cP) + vtuft([[406, 220, 190, 12]], cP, 1))}
    ${P('fr', vpath('M430 196C458 238 478 268 490 290', cH, 'stroke-dasharray="6 4"'))}
    ${P('sint', [[250, 210], [270, 222], [282, 206], [258, 226], [276, 214]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="${cB}" stroke="#fff" stroke-width=".8"/>`).join(''))}
    ${P('hab', `<circle cx="430" cy="196" r="7" fill="#d3f9d8" stroke="${cH}"/>`)}${P('ipn', `<circle cx="492" cy="292" r="6" fill="#d3f9d8" stroke="${cH}"/>`)}
    ${DAG('ch12', 224, 236, 'Ch1')}${DAG('ch12', 238, 258, 'Ch2')}${DAG('ch3', 206, 262, 'Ch3')}${DAG('ch4', 312, 254, 'Ch4')}${DAG('ppn', 526, 258, 'Ch5')}${DAG('ppn', 548, 246, 'Ch6')}
    ${legend(640, 360, [[cB, 'Prosencefalo basale (Ch1–Ch4)'], [cP, 'Tronco (Ch5–Ch6)'], [cH, 'Abenula → interpeduncolare', '6 4']])}
    ${L('ch12', 226, 228, 168, 190, 'Setto mediale,\nbanda diag. (Ch1–2)', 'end')}
    ${L('ch3', 200, 270, 140, 330, 'Banda diagonale,\nbraccio orizzontale (Ch3)', 'middle')}
    ${L('ch4', 316, 262, 300, 400, 'Nucleo basale\ndi Meynert (Ch4)', 'middle')}
    ${L('ppn', 540, 260, 560, 380, 'Peduncolopontino (Ch5)\nlaterodorsale tegmentale (Ch6)', 'middle')}
    ${L('sint', 268, 210, 270, 40, 'Interneuroni colinergici dello striato', 'middle')}
    ${L('hip', 480, 186, 540, 110, 'Ippocampo')}
    ${L('hab', 430, 189, 440, 130, 'Abenula mediale', 'middle')}
    ${L('ipn', 496, 298, 440, 400, 'N. interpeduncolare', 'middle')}
    ${L('thal', 395, 224, 400, 330, 'Talamo', 'middle')}
    ` +
    L('cx', 520, 120, 620, 60, 'Corteccia') + L('amy', 292, 270, 230, 352, 'Amigdala', 'end') + L('ob', 80, 250, 60, 300, 'Bulbo olfattivo', 'middle');
  },
  parts: Object.assign({}, REG, {
    ch12: ['Setto mediale e banda diagonale verticale (Ch1–Ch2)', 'Proiettano all\'ippocampo attraverso la fimbria-fornice (via setto-ippocampale): generano il ritmo theta e favoriscono la codifica delle memorie.'],
    ch3: ['Banda diagonale, braccio orizzontale (Ch3)', 'Proietta al bulbo olfattivo e alla corteccia piriforme.'],
    ch4: ['Nucleo basale di Meynert (Ch4)', 'Grandi neuroni colinergici del prosencefalo basale che innervano tutta la neocorteccia e l\'amigdala: attenzione, plasticità corticale. Degenerano presto nella malattia di Alzheimer (ipotesi colinergica).'],
    ppn: ['Peduncolopontino (Ch5) e laterodorsale tegmentale (Ch6)', 'Nel tegmento ponto-mesencefalico: proiettano a talamo (attivazione corticale, sonno REM), substantia nigra e area tegmentale ventrale, tronco e midollo. Il peduncolopontino è coinvolto anche nella locomozione.'],
    sint: ['Interneuroni colinergici dello striato', 'Grandi interneuroni tonicamente attivi (TAN), solo locali: regolano i neuroni spinosi e il rilascio di dopamina. Nel Parkinson diventano relativamente iperattivi: per questo aiutano gli anticolinergici.'],
    hab: ['Abenula mediale', 'Neuroni colinergici (e glutammatergici) dell\'epitalamo; ricchi di recettori nicotinici α3β4 e α5.'],
    ipn: ['Nucleo interpeduncolare', 'Riceve l\'abenula mediale: la via è legata all\'avversione e all\'astinenza da nicotina.'],
    fr: ['Fascicolo retroflesso', 'Via dall\'abenula mediale al nucleo interpeduncolare.'],
    sh: ['Via setto-ippocampale', 'Da Ch1–Ch2 all\'ippocampo attraverso il fornice.'],
    ob3: ['Proiezione al bulbo olfattivo', 'Da Ch3 al bulbo olfattivo.'],
    bf: ['Proiezioni corticali del prosencefalo basale', 'Da Ch4 a tutta la neocorteccia e all\'amigdala: l\'ACh aumenta il rapporto segnale/rumore e la plasticità.'],
    pt: ['Proiezioni del tronco', 'Da Ch5–Ch6 a talamo, mesencefalo (SNc, VTA) e tronco encefalico.']
  }),
  passi: [
    { testo: 'Sintesi: acetil-CoA + colina → acetilcolina (colina acetiltransferasi, ChAT) nel terminale. La tappa limitante è la ricaptazione della colina dal trasportatore CHT1 (bloccato dall\'emicolinio). VAChT la porta nelle vescicole (bloccato dal vesamicolo).', parts: ['ch4', 'ch12', 'ppn'] },
    { testo: 'Prosencefalo basale: setto mediale e banda diagonale (Ch1–Ch2) innervano l\'ippocampo; il braccio orizzontale (Ch3) il bulbo olfattivo.', parts: ['ch12', 'ch3', 'sh', 'ob3', 'hip', 'ob'] },
    { testo: 'Il nucleo basale di Meynert (Ch4) innerva tutta la neocorteccia e l\'amigdala: attenzione e plasticità. La sua degenerazione nell\'Alzheimer spiega l\'uso degli inibitori dell\'acetilcolinesterasi (donepezil, rivastigmina, galantamina).', parts: ['ch4', 'bf', 'cx', 'amy'] },
    { testo: 'Nel tronco, i nuclei peduncolopontino e laterodorsale tegmentale (Ch5–Ch6) proiettano a talamo, mesencefalo e tronco: attivazione corticale, sonno REM, locomozione.', parts: ['ppn', 'pt', 'thal'] },
    { testo: 'Sistemi locali: gli interneuroni colinergici dello striato e la via dall\'abenula mediale al nucleo interpeduncolare (nicotina, avversione).', parts: ['sint', 'str', 'hab', 'ipn', 'fr'] },
    { testo: 'Recettori: nicotinici, canali cationici pentamerici (α4β2 ad alta affinità, α7 molto permeabile al Ca²⁺); muscarinici, GPCR (M1, M3, M5 su Gq; M2, M4 su Gi). Fine segnale: l\'acetilcolinesterasi idrolizza l\'ACh nella fessura in colina e acetato in meno di un millisecondo.', parts: ['bf', 'sh', 'pt'] }
  ]
};

/* ---------- 7. recettori dell'istamina ---------- */
function gpcr(x0, y0) {
  const xs = [0, 1, 2, 3, 4, 5, 6].map(j => x0 + j * 15 + (j >= 5 ? 8 : 0));
  let s = `<path d="M${xs[0]} ${y0}C${xs[0] - 6} ${y0 - 26} ${xs[0] - 26} ${y0 - 30} ${xs[0] - 30} ${y0 - 16}" class="lp"/>`;
  for (let j = 0; j < 6; j++) {
    const a = xs[j], b = xs[j + 1], up = j % 2 === 1;
    s += up ? `<path d="M${a} ${y0}C${a} ${y0 - 20} ${b} ${y0 - 20} ${b} ${y0}" class="lp"/>` : `<path d="M${a} ${y0 + 46}C${a} ${y0 + 64} ${b} ${y0 + 64} ${b} ${y0 + 46}" class="lp"/>`;
  }
  s += `<path d="M${xs[6]} ${y0 + 46}C${xs[6]} ${y0 + 76} ${xs[6] + 20} ${y0 + 80} ${xs[6] + 26} ${y0 + 66}" class="lp"/>`;
  xs.forEach(x => { s += hx(x, y0 - 2, 10, 50); });
  return s;
}
F.istaR = {
  titolo: 'Vie di segnalazione dei recettori dell\'istamina', gruppo: 'Sistemi di neurotrasmettitori', w: 900, h: 560, corso: 'nb',
  didascalia: 'L\'istamina agisce su quattro recettori accoppiati a proteine G. H1 attiva Gq/11 e il turnover dei fosfoinositidi; H2 stimola l\'adenilato ciclasi tramite Gs; H3 e H4 la inibiscono tramite Gi/o. Altre vie non sono mostrate. PIP₂, fosfatidilinositolo 4,5-bisfosfato; PLC, fosfolipasi C; AC, adenilato ciclasi; DAG, diacilglicerolo; InsP₃, inositolo trisfosfato; PKC/PKA, proteine chinasi C e A.',
  svg() {
    const xr = [150, 350, 550, 750], ym = 220;
    let s = arrowDefs;
    s += P('ha', `<path d="M432 66L450 52L468 66L461 88L439 88Z" fill="#fff" stroke="#333" stroke-width="1.6"/><path d="M468 66L492 58L510 40" stroke="#333" stroke-width="1.6" fill="none"/>${T(522, 38, 'NH₂', 'start', 'tt')}${T(424, 86, 'HN', 'end', 'tt')}${T(472, 92, 'N', 'start', 'tt')}`) + LT('ha', 380, 50, 'Istamina', 'end');
    s += `<path d="M450 90V112M${xr[0] + 45} 112H${xr[3] + 45}" stroke="#222" stroke-width="2" fill="none"/>`;
    xr.forEach(x => { s += `<path d="M${x + 45} 112V150" stroke="#222" stroke-width="2" marker-end="url(#tvA)"/>`; });
    s += `<rect x="30" y="${ym}" width="840" height="46" fill="${C.blu}" stroke="${C.blu2}"/>`;
    const gn = [['Gα', 'q/11'], ['Gα', 's'], ['Gα', 'i'], ['Gα', 'i']];
    xr.forEach((x, i) => {
      s += P('h' + (i + 1), `<rect x="${x - 34}" y="160" width="130" height="130" fill="transparent"/>${gpcr(x, ym)}`) + LT('h' + (i + 1), x + 45, 168, 'H' + (i + 1));
      s += P('g' + (i + 1), `<ellipse cx="${x + 34}" cy="${ym + 104}" rx="26" ry="16" fill="${C.or}" stroke="${C.oro}"/><text class="hn" x="${x + 34}" y="${ym + 108}" text-anchor="middle">${gn[i][0]}<tspan font-size="9" dy="3">${gn[i][1]}</tspan></text><ellipse cx="${x + 78}" cy="${ym + 106}" rx="18" ry="14" fill="#fbe2bd" stroke="${C.oro}"/><text class="hn" x="${x + 78}" y="${ym + 110}" text-anchor="middle">βγ</text>`);
    });
    s += P('plc', `<ellipse cx="300" cy="420" rx="22" ry="14" fill="#fff36b" stroke="#a69400"/>`) + LT('plc', 300, 421, 'PLC');
    s += P('ac', `<ellipse cx="600" cy="420" rx="22" ry="14" fill="#fff36b" stroke="#a69400"/>`) + LT('ac', 600, 421, 'AC');
    s += `<path d="M192 340L284 404" stroke="#222" stroke-width="1.5" marker-end="url(#tvA)"/>${T(232, 382, '+', 'middle', 'tt')}`;
    s += `<path d="M396 340L582 404" stroke="#222" stroke-width="1.5" marker-end="url(#tvA)"/>${T(500, 382, '+', 'middle', 'tt')}`;
    s += `<path d="M584 340L598 402" stroke="#222" stroke-width="1.5" marker-end="url(#tvT)"/>${T(580, 380, '−', 'end', 'tt')}`;
    s += `<path d="M780 340L618 404" stroke="#222" stroke-width="1.5" marker-end="url(#tvT)"/>${T(700, 380, '−', 'middle', 'tt')}`;
    s += P('dag', `<path d="M222 446H300V474" stroke="#222" stroke-width="1.5" fill="none" marker-end="url(#tvA)"/>${T(216, 450, 'PIP₂', 'end', 'tt')}${T(300, 494, 'DAG + InsP₃', 'middle', 'tt')}<path d="M272 504V528" stroke="#222" stroke-width="1.5" marker-end="url(#tvA)"/><path d="M330 504V528" stroke="#222" stroke-width="1.5" marker-end="url(#tvA)"/>${T(270, 548, 'PKC', 'middle', 'tt')}${T(332, 548, 'Ca²⁺', 'middle', 'tt')}`);
    s += P('camp', `<path d="M680 446H600V474" stroke="#222" stroke-width="1.5" fill="none" marker-end="url(#tvA)"/>${T(686, 450, 'ATP', 'start', 'tt')}${T(600, 494, 'cAMP', 'middle', 'tt')}<path d="M600 504V528" stroke="#222" stroke-width="1.5" marker-end="url(#tvA)"/>${T(600, 548, 'PKA', 'middle', 'tt')}`);
    s += LT('memb', 36, 210, 'Membrana', 'start', 'sm');
    return s;
  },
  parts: {
    ha: ['Istamina', 'Ammina con anello imidazolico, da L-istidina (HDC). Nel cervello è un neurotrasmettitore del TMN; in periferia viene da mastociti e cellule enterocromaffini-simili dello stomaco.'],
    h1: ['Recettore H1', 'Gq/11 → PLC. Nel SNC: veglia, attenzione, appetito. In periferia: contrazione della muscolatura liscia bronchiale, vasodilatazione e permeabilità, prurito. Antagonisti: difenidramina, prometazina (sedativi); cetirizina, loratadina (poco centrali).'],
    h2: ['Recettore H2', 'Gs → AC → cAMP. Secrezione acida gastrica (cellule parietali), cuore. Nel SNC rinforza l\'eccitabilità neuronale bloccando correnti K⁺ attivate da Ca²⁺. Antagonisti: famotidina, cimetidina.'],
    h3: ['Recettore H3', 'Gi/o → inibisce AC e i canali Ca²⁺. Autorecettore presinaptico sui neuroni istaminergici ed eterorecettore su terminali di altri trasmettitori (ACh, NA, DA, 5-HT). Alta attività costitutiva; molte isoforme da splicing alternativo. Pitolisant (agonista inverso): narcolessia.'],
    h4: ['Recettore H4', 'Gi/o. Soprattutto su cellule immunitarie (mastociti, eosinofili, cellule dendritiche): chemiotassi, infiammazione, prurito.'],
    g1: ['Gαq/11 + βγ', 'Attiva la fosfolipasi Cβ.'],
    g2: ['Gαs + βγ', 'Attiva l\'adenilato ciclasi.'],
    g3: ['Gαi + βγ', 'Inibisce l\'adenilato ciclasi; Gβγ apre i canali GIRK e chiude i canali Ca²⁺ presinaptici.'],
    g4: ['Gαi + βγ', 'Inibisce l\'adenilato ciclasi; nelle cellule immunitarie mobilita Ca²⁺ tramite Gβγ.'],
    plc: ['Fosfolipasi C (PLCβ)', 'Taglia il PIP₂ in DAG (resta nella membrana, attiva PKC) e InsP₃ (libera Ca²⁺ dal reticolo endoplasmatico).'],
    ac: ['Adenilato ciclasi', 'Produce cAMP da ATP: stimolata da Gαs (H2), inibita da Gαi (H3, H4).'],
    dag: ['DAG, InsP₃, PKC, Ca²⁺', 'Ramo del fosfoinositide: Ca²⁺ e PKC fosforilano canali ed enzimi.'],
    camp: ['cAMP e PKA', 'Il cAMP libera le subunità catalitiche di PKA, che fosforilano canali, enzimi e CREB.'],
    memb: ['Membrana plasmatica', 'I recettori hanno sette eliche transmembrana (GPCR di classe A).']
  },
  passi: [
    { testo: 'L\'istamina può legare quattro recettori diversi, tutti a sette eliche transmembrana accoppiati a proteine G.', parts: ['ha', 'h1', 'h2', 'h3', 'h4'] },
    { testo: 'H1 → Gq/11 → fosfolipasi C: il PIP₂ diventa DAG (attiva PKC) e InsP₃ (libera Ca²⁺).', parts: ['h1', 'g1', 'plc', 'dag'] },
    { testo: 'H2 → Gs → adenilato ciclasi stimolata → più cAMP → PKA.', parts: ['h2', 'g2', 'ac', 'camp'] },
    { testo: 'H3 e H4 → Gi/o → adenilato ciclasi inibita → meno cAMP. H3 presinaptico frena il rilascio di istamina e di altri trasmettitori.', parts: ['h3', 'h4', 'g3', 'g4', 'ac'] },
    { testo: 'Farmaci: antagonisti H1 per le allergie (quelli di prima generazione sedano), H2 per l\'acidità gastrica, pitolisant (H3) per la narcolessia; gli antagonisti H4 sono in studio per prurito e infiammazione.', parts: ['h1', 'h2', 'h3', 'h4'] }
  ]
};

/* ---------- 8. organo del Corti ---------- */
F.corti = {
  titolo: 'La coclea e l\'organo del Corti', gruppo: 'Udito', w: 900, h: 590, corso: 'nb',
  didascalia: '(A) Sezione di un giro della coclea: scala vestibolare e timpanica piene di perilinfa, scala media piena di endolinfa; l\'organo del Corti poggia sulla membrana basilare. (B) Ingrandimento dell\'organo del Corti: una fila di cellule ciliate interne e tre di cellule ciliate esterne, sostenute da cellule pilastro e di Deiters, con le stereociglia sotto la membrana tettoria. Con «Fai vibrare» la membrana basilare oscilla e le stereociglia si piegano.',
  toggles: [['vib', 'Fai vibrare']],
  svg() {
    let s = arrowDefs + T(20, 40, 'A', 'start', 'pan') + T(452, 40, 'B', 'start', 'pan');
    /* (A) sezione di un giro della coclea, come nel Kandel (fig. 30-4A) */
    s += P('bone', `<path d="M40 110C60 70 200 60 300 66C390 72 440 120 440 200V380C440 460 380 500 280 500C170 500 50 470 40 400Z" fill="#e7e0d0" stroke="${C.boneo}" stroke-width="1.5"/>`);
    s += P('sv', `<path d="M110 268C108 170 180 108 266 106C350 104 404 150 410 196L250 262Z" fill="#fbf4e4" stroke="#b9a988"/>`);
    s += P('lig', `<path d="M410 190C426 210 430 260 426 310L414 312V196Z" fill="#f0d9c2" stroke="#b08a66"/>`);
    s += P('stria', `<path d="M408 200C414 230 416 270 414 300" stroke="#d9534f" stroke-width="7" fill="none"/>`);
    s += P('sm', `<path d="M250 262L408 198C414 230 416 270 412 300H262Z" fill="#d5edf7" stroke="#7fb3cc"/>`);
    s += P('st', `<path d="M110 306H412C410 400 350 456 262 458C176 460 112 410 110 306Z" fill="#fbf4e4" stroke="#b9a988"/>`);
    s += P('lam', `<path d="M96 268L250 262L262 300L262 306H96Z" fill="#e7e0d0" stroke="${C.boneo}"/><path d="M110 290C160 290 220 292 266 294" stroke="#c2661f" stroke-width="1.4" fill="none" stroke-dasharray="3 2"/>`);
    s += P('mod', `<path d="M40 230H100V340H40Z" fill="#dcd3be" stroke="${C.boneo}"/>`);
    s += P('sg', `<ellipse cx="78" cy="292" rx="22" ry="17" fill="#f3d7b0" stroke="${C.out}"/>${[[68, 286], [80, 290], [90, 298], [72, 300], [86, 282]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#b8764a"/>`).join('')}<path d="M70 308C64 360 58 420 52 470M80 308C76 360 72 420 66 470" stroke="#c2661f" stroke-width="2" fill="none"/>`);
    s += P('bm', `<path d="M262 302H412" stroke="${C.teal}" stroke-width="4"/>`);
    s += P('reiss', `<path d="M250 262L408 198" stroke="#7fb3cc" stroke-width="1.8"/>`);
    s += P('corti', `<path d="M282 300C290 280 330 276 350 300Z" fill="#e3b48a" stroke="${C.out}"/>`);
    s += P('tm', `<path d="M246 266C276 262 320 268 344 280C330 284 296 280 262 276Z" fill="${C.gel}" stroke="#6a9a62"/>`);
    s += `<rect x="266" y="254" width="100" height="56" fill="none" stroke="#333" stroke-dasharray="4 3"/><path d="M366 254L462 70M366 310L462 540" stroke="#333" stroke-dasharray="4 3"/>`;
    s += LT('sv', 250, 168, 'Scala vestibolare') + LT('st', 262, 400, 'Scala timpanica') + LT('sm', 380, 236, 'Scala\nmedia', 'middle', 'sm');
    s += L('reiss', 330, 230, 330, 132, 'Membrana\ndi Reissner', 'middle');
    s += L('stria', 414, 280, 436, 522, 'Stria\nvascolare', 'end');
    s += L('lig', 424, 220, 440, 90, 'Legamento\nspirale', 'end');
    s += L('bm', 300, 303, 300, 524, 'Membrana basilare', 'middle');
    s += L('corti', 300, 286, 180, 236, 'Organo\ndel Corti', 'end');
    s += L('lam', 180, 300, 175, 524, 'Lamina spirale\nossea', 'middle');
    s += L('sg', 64, 300, 60, 524, 'Ganglio\nspirale', 'middle');
    s += L('mod', 50, 240, 60, 82, 'Modiolo', 'middle');
    /* pannello B */
    s += `<rect x="462" y="70" width="430" height="470" fill="#fffdf8" stroke="#333"/>`;
    s += `<rect x="463" y="71" width="428" height="230" fill="#e6f4fa"/>`;
    s += LT('endo', 476, 92, 'Endolinfa (K⁺ alto, +80 mV)', 'start', 'sm');
    const ohc = [690, 738, 786];
    let org = '';
    org += P('pil', `<path d="M600 505L642 316M700 505L656 316" stroke="#e8cf9c" stroke-width="11" stroke-linecap="round"/><path d="M600 505L642 316M700 505L656 316" stroke="${C.out}" stroke-width="1" fill="none" opacity=".5"/>`);
    org += P('tun', `<path d="M612 500L646 336L690 500Z" fill="#f8f3ea"/>`);
    org += P('sup', `<path d="M470 505C470 420 500 330 540 306L548 440C530 470 520 490 520 505Z" fill="#f2dfc2" stroke="#a88b63"/><path d="M800 505C800 400 820 330 860 316C885 320 890 360 890 400V505Z" fill="#f2dfc2" stroke="#a88b63"/><path d="M820 505C822 420 840 360 868 336" stroke="#a88b63" fill="none"/>`);
    org += P('deit', ohc.map(x => `<path d="M${x - 16} 505L${x - 14} 412C${x - 10} 400 ${x + 10} 400 ${x + 14} 412L${x + 16} 505Z" fill="#f6e6cd" stroke="#a88b63"/><path d="M${x - 10} 412L${x - 30} 304" stroke="#a88b63" stroke-width="1.5"/>`).join(''));
    const bundleO = x => `<g class="hb" style="transform-box:fill-box;transform-origin:50% 100%"><path d="M${x - 8} 304L${x - 10} 286M${x - 3} 304L${x - 3} 280M${x + 3} 304L${x + 4} 280M${x + 8} 304L${x + 11} 286" stroke="${C.hairo}" stroke-width="2.2" stroke-linecap="round"/></g>`;
    org += P('ohc', ohc.map(x => `<path d="M${x - 11} 304H${x + 11}V392C${x + 11} 408 ${x - 11} 408 ${x - 11} 392Z" fill="${C.hair}" stroke="${C.hairo}"/><circle cx="${x}" cy="380" r="6" fill="#8a5a33"/>${bundleO(x)}`).join(''));
    org += P('ihc', `<path d="M548 304L580 304C592 340 594 400 564 440C536 400 538 340 548 304Z" fill="${C.hair}" stroke="${C.hairo}"/><circle cx="564" cy="400" r="8" fill="#8a5a33"/><g class="hb" style="transform-box:fill-box;transform-origin:50% 100%"><path d="M552 304L550 290M558 304L558 284M564 304L565 278M570 304L572 284M576 304L579 290" stroke="${C.hairo}" stroke-width="2.4" stroke-linecap="round"/></g>`);
    org += P('aff', `<path d="M564 440C556 470 520 485 470 500M560 444C548 474 512 494 470 510M566 442C560 476 530 498 476 520" stroke="#c2661f" stroke-width="2" fill="none"/>`);
    org += P('eff', ohc.map(x => `<path d="M${x} 406C${x - 30} 440 ${x - 60} 470 ${x - 120} 492" stroke="#7048e8" stroke-width="1.2" stroke-dasharray="4 3" fill="none"/>`).join(''));
    org += `<path d="M540 304H820" stroke="#7a6346" stroke-width="2"/>`;
    org += P('bm', `<rect x="470" y="505" width="420" height="14" fill="${C.teal}" stroke="#2f7373"/>`);
    s += `<g class="orgB">${org}</g>`;
    s += `<g class="tmB">${P('tm', `<path d="M470 236C600 232 760 252 836 264C840 276 830 282 812 281C710 274 600 273 470 270Z" fill="${C.gel}" stroke="#6a9a62" opacity=".95"/>`)}</g>`;
    s += L('ihc', 564, 350, 520, 150, 'Cellula ciliata\ninterna', 'middle');
    s += L('tm', 650, 262, 650, 190, 'Membrana tettoria', 'middle');
    s += L('ohc', 738, 340, 800, 150, 'Cellule ciliate\nesterne', 'middle');
    s += L('pil', 612, 450, 600, 560, 'Cellula pilastro', 'middle');
    s += L('bm', 700, 512, 720, 560, 'Membrana basilare', 'middle');
    s += L('deit', 786, 470, 840, 575, 'Cellule di Deiters', 'middle');
    s += L('aff', 500, 500, 470, 575, 'Fibre afferenti', 'middle');
    return s + LT('tun', 651, 470, 'galleria', 'middle', 'sm');
  },
  parts: {
    sv: ['Scala vestibolare', 'Parte dalla finestra ovale (staffa); contiene perilinfa, simile al liquido extracellulare (Na⁺ alto). Comunica con la scala timpanica all\'apice (elicotrema).'],
    st: ['Scala timpanica', 'Perilinfa; termina alla finestra rotonda, che scarica la pressione.'],
    sm: ['Scala media (dotto cocleare)', 'Endolinfa ricca di K⁺ (~150 mM) e povera di Ca²⁺, a +80 mV rispetto alla perilinfa (potenziale endococleare): la differenza di potenziale che spinge il K⁺ nelle cellule ciliate.'],
    stria: ['Stria vascolare', 'Epitelio vascolarizzato della parete laterale: pompa K⁺ nell\'endolinfa (Na⁺/K⁺-ATPasi, NKCC1, canali KCNJ10) e genera il potenziale endococleare.'],
    reiss: ['Membrana di Reissner', 'Separa scala vestibolare e scala media: tiene separate perilinfa ed endolinfa.'],
    bm: ['Membrana basilare', 'Vibra con il suono come un\'onda viaggiante. Alla base è stretta e rigida (frequenze acute), all\'apice larga e flessibile (gravi): è la tonotopia.'],
    corti: ['Organo del Corti', 'Epitelio sensoriale sulla membrana basilare: ~16 000 cellule ciliate per coclea e circa 30 000 fibre afferenti che formano il nervo cocleare.'],
    tm: ['Membrana tettoria', 'Gelatina (collageni, α- e β-tectorina) sopra le cellule ciliate: le stereociglia delle cellule esterne vi sono infisse. Quando la membrana basilare sale e scende, scorre rispetto ad essa e piega le stereociglia.'],
    sg: ['Ganglio spirale', 'Corpi dei neuroni bipolari del nervo cocleare (VIII), nel modiolo.'],
    bone: ['Capsula ossea', 'La coclea è scavata nella rocca petrosa del temporale: un canale osseo di circa 33 mm avvolto per due giri e tre quarti.'],
    lig: ['Legamento spirale', 'Tessuto connettivo della parete esterna: ancora la membrana basilare e porta la stria vascolare. I fibrociti riciclano il K⁺.'],
    lam: ['Lamina spirale ossea', 'Mensola d\'osso che parte dal modiolo: sostiene il limbo e fa passare le fibre del nervo cocleare verso l\'organo del Corti.'],
    mod: ['Modiolo', 'Asse osseo centrale attorno a cui la coclea si avvolge: contiene il ganglio spirale e il nervo cocleare.'],
    ihc: ['Cellula ciliata interna', 'Una fila, ~3500 cellule: i veri recettori. Ricevono oltre il 90% delle fibre afferenti (tipo I, in media circa 10 per cellula) e liberano glutammato da una sinapsi a nastro.'],
    ohc: ['Cellule ciliate esterne', 'Tre file, ~12 000 cellule: amplificatore cocleare. La prestina nella membrana laterale le fa accorciare e allungare con il potenziale (elettromotilità), aumentando sensibilità e selettività. Sono le prime a morire con rumore e farmaci ototossici; producono le otoemissioni.'],
    pil: ['Cellule pilastro', 'Interne ed esterne: formano la galleria di Corti e trasmettono il movimento della membrana basilare alla lamina reticolare.'],
    tun: ['Galleria di Corti', 'Spazio triangolare pieno di cortilinfa (simile alla perilinfa) tra le cellule pilastro.'],
    deit: ['Cellule di Deiters (falangee)', 'Sostengono le cellule ciliate esterne a coppa e mandano un processo falangeo alla lamina reticolare.'],
    sup: ['Cellule di sostegno', 'Cellule falangee interne, del bordo e di Hensen: mantengono la struttura e riciclano il K⁺.'],
    aff: ['Fibre afferenti', 'Tipo I (mielinizzate) dalle cellule interne; tipo II (sottili, poche) dalle esterne. Portano il segnale al ganglio spirale.'],
    eff: ['Fibre efferenti', 'Dal complesso olivare superiore (fascio olivococleare mediale): ACh sui recettori α9α10 delle cellule esterne riduce l\'amplificazione.'],
    endo: ['Endolinfa', 'Liquido della scala media: K⁺ alto, Na⁺ e Ca²⁺ bassi, +80 mV.']
  },
  passi: [
    { testo: 'La coclea è un canale osseo avvolto attorno al modiolo, dove sta il ganglio spirale. In sezione si vedono tre scale: vestibolare e timpanica con perilinfa (Na⁺ alto), media con endolinfa (K⁺ alto), separate dalla membrana di Reissner e dalla membrana basilare.', parts: ['bone', 'mod', 'sg', 'sv', 'st', 'sm', 'reiss', 'lam'] },
    { testo: 'La stria vascolare, sul legamento spirale della parete esterna, pompa K⁺ nell\'endolinfa e crea il potenziale endococleare di +80 mV.', parts: ['stria', 'lig', 'sm'] },
    { testo: 'L\'organo del Corti poggia sulla membrana basilare, tra scala media e scala timpanica; sopra c\'è la membrana tettoria.', parts: ['corti', 'bm', 'tm'] },
    { testo: 'Una fila di cellule ciliate interne (i recettori veri) e tre file di cellule ciliate esterne (l\'amplificatore), separate dalla galleria di Corti.', parts: ['ihc', 'ohc', 'pil', 'tun'] },
    { testo: 'Il suono crea un\'onda viaggiante: la membrana basilare sale e scende, scorre rispetto alla membrana tettoria e le stereociglia si piegano. Si aprono i canali di meccanotrasduzione.', parts: ['bm', 'tm', 'ihc', 'ohc'], cls: 'vib' },
    { testo: 'Le cellule ciliate esterne si accorciano e si allungano a ogni ciclo (prestina): amplificano il movimento fino a 100 volte e affinano la selettività in frequenza.', parts: ['ohc', 'deit', 'eff'], cls: 'vib' },
    { testo: 'Le cellule interne liberano glutammato sulle fibre afferenti di tipo I; i corpi cellulari sono nel ganglio spirale e gli assoni formano il nervo cocleare.', parts: ['ihc', 'aff', 'sg'] }
  ]
};

/* ---------- 9. trasduzione nella cellula ciliata ---------- */
F.ciliata = {
  titolo: 'Meccanotrasduzione nella cellula ciliata', gruppo: 'Udito', w: 900, h: 560, corso: 'nb',
  didascalia: 'A sinistra: correnti ioniche di una cellula ciliata. Il K⁺ dell\'endolinfa entra dai canali di meccanotrasduzione (MET) in cima alle stereociglia; la depolarizzazione apre i canali Ca²⁺ basolaterali e libera glutammato; il K⁺ esce verso la perilinfa da canali K⁺ attivati dal Ca²⁺ e dal voltaggio, mentre una pompa estrude il Ca²⁺. A destra: il tip link tira il cancello del canale MET quando il fascio si piega verso lo stereociglio più alto. Usa il cursore per piegare il fascio.',
  controls: true,
  svg() {
    const rods = [[205, 50], [225, 70], [245, 90], [265, 110], [285, 130]];
    let bundle = rods.map(([x, h]) => `<rect x="${x - 6}" y="${200 - h}" width="12" height="${h + 2}" rx="6" fill="${C.hair}" stroke="${C.hairo}"/>`).join('');
    bundle += `<rect x="298" y="50" width="10" height="152" rx="5" fill="#d9a878" stroke="${C.hairo}"/><circle cx="303" cy="50" r="8" fill="#d9a878" stroke="${C.hairo}"/>`;
    const links = rods.slice(0, 4).map(([x, h], i) => `<path d="M${x + 4} ${200 - h + 3}L${rods[i + 1][0] - 5} ${200 - h - 9}" stroke="#333" stroke-width="1.2"/><rect x="${x - 4}" y="${200 - h - 3}" width="8" height="6" rx="2" fill="${C.grn}" stroke="${C.grno}"/>`).join('');
    let s = arrowDefs;
    s += T(30, 40, 'Endolinfa (K⁺ alto)', 'start', 'side') + T(30, 540, 'Perilinfa (K⁺ basso)', 'start', 'side');
    s += P('body', `<path d="M190 200L320 200C335 260 335 380 300 450C285 480 225 480 210 450C175 380 175 260 190 200Z" fill="${C.hair}" stroke="${C.hairo}" stroke-width="1.5"/><rect x="190" y="200" width="130" height="12" fill="#a8703f"/>${T(255, 330, '[Ca²⁺]ᵢ', 'middle', 'tt')}`);
    s += P('bundle', `<g id="cc-b" style="transform-origin:255px 202px;transition:transform .25s">${bundle}${links}</g>`);
    s += P('met', `<g id="cc-k" opacity=".12"><path d="M232 56L240 104" stroke="#1971c2" stroke-width="2.2" marker-end="url(#tvA)"/>${T(226, 52, 'K⁺, Ca²⁺', 'end', 'tt')}</g>`);
    s += P('vgcc', `<rect x="316" y="292" width="14" height="22" rx="3" fill="${C.grn}" stroke="${C.grno}" transform="rotate(-10 323 303)"/><g id="cc-ca" opacity=".2"><path d="M390 290L304 312" stroke="#c2255c" stroke-width="2" marker-end="url(#tvA)"/>${T(394, 288, 'Ca²⁺', 'start', 'tt')}</g>`);
    s += P('bk', `<rect x="306" y="386" width="14" height="22" rx="3" fill="${C.grn}" stroke="${C.grno}" transform="rotate(20 313 397)"/><path d="M268 350L304 390" stroke="#c2255c" stroke-width="1.3" marker-end="url(#tvA)" stroke-dasharray="3 3"/><g id="cc-bk" opacity=".2"><path d="M316 402L388 422" stroke="#1971c2" stroke-width="2" marker-end="url(#tvA)"/>${T(392, 428, 'K⁺', 'start', 'tt')}</g>`);
    s += P('kv', `<rect x="196" y="410" width="14" height="22" rx="3" fill="${C.grn}" stroke="${C.grno}" transform="rotate(-25 203 421)"/><g id="cc-kv" opacity=".2"><path d="M200 424L140 450" stroke="#1971c2" stroke-width="2" marker-end="url(#tvA)"/>${T(136, 456, 'K⁺', 'end', 'tt')}</g>`);
    s += P('pmca', `<circle cx="184" cy="300" r="11" fill="${C.or}" stroke="${C.oro}"/><path d="M180 300L120 290" stroke="#c2255c" stroke-width="2" marker-end="url(#tvA)"/>${T(116, 288, 'Ca²⁺', 'end', 'tt')}`);
    s += P('ribbon', `<rect x="248" y="440" width="14" height="26" rx="5" fill="#5c3a1e"/>${[[238, 446], [272, 446], [236, 462], [274, 462], [255, 432]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#fff6d8" stroke="#a07a10"/>`).join('')}<g id="cc-glu" opacity=".15">${[[245, 482], [258, 486], [268, 480], [252, 490]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.2" fill="#e8590c"/>`).join('')}</g>`);
    s += P('aff', `<path d="M222 494C232 486 278 486 288 494L284 506C270 500 240 500 226 506Z" fill="#f3d1a0" stroke="#a37a3a"/><path d="M255 504V550" stroke="#c2661f" stroke-width="3"/>`);
    s += L('bundle', 245, 120, 120, 120, 'Stereociglia');
    s += L('met', 226, 82, 120, 160, 'Canale MET\n(punta)');
    s += L('vgcc', 328, 300, 440, 330, 'Canale Ca²⁺\n(CaV1.3)');
    s += L('bk', 318, 396, 440, 380, 'Canale K⁺ (BK)\nattivato da Ca²⁺');
    s += L('kv', 200, 430, 120, 500, 'Canale K⁺ voltaggio-\ndipendente (KCNQ4)', 'middle');
    s += L('pmca', 184, 312, 150, 352, 'Pompa Ca²⁺\n(PMCA)', 'end');
    s += L('ribbon', 262, 452, 330, 480, 'Sinapsi a nastro');
    s += L('aff', 285, 500, 330, 530, 'Fibra afferente');
    /* zoom: due stereociglia */
    s += `<rect x="560" y="60" width="330" height="420" rx="10" fill="#fffdf8" stroke="#bbb"/>`;
    s += P('zoom', `<g id="cc-z" style="transform-origin:690px 440px;transition:transform .25s"><rect x="580" y="250" width="44" height="200" rx="22" fill="${C.hair}" stroke="${C.hairo}"/><rect x="690" y="150" width="44" height="300" rx="22" fill="${C.hair}" stroke="${C.hairo}"/><path id="cc-tl" d="" stroke="#333" stroke-width="2" fill="none"/><g id="cc-gate"><rect x="590" y="244" width="24" height="14" rx="3" fill="${C.grn}" stroke="${C.grno}"/><path id="cc-lid" d="M592 244h20" stroke="${C.grno}" stroke-width="4" stroke-linecap="round"/></g><g id="cc-zk" opacity=".1"><path d="M588 204L598 240" stroke="#1971c2" stroke-width="2.4" marker-end="url(#tvA)"/>${T(588, 196, 'K⁺  Ca²⁺', 'middle', 'tt')}</g></g>`);
    s += L('zoom', 650, 228, 760, 150, 'Tip link');
    s += LT('gatez', 600, 290, 'cancello\nMET', 'middle', 'sm');
    s += `<text id="cc-dir" class="sm" x="725" y="470" text-anchor="middle"></text>`;
    s += `<g transform="translate(580 82)"><text id="cc-vm" class="tt" x="0" y="14"></text><text id="cc-po" class="sm" x="0" y="32"></text><text id="cc-rel" class="sm" x="0" y="48"></text></g>`;
    return s;
  },
  parts: {
    body: ['Corpo della cellula ciliata', 'Cellula epiteliale senza assone. Il potenziale di riposo è circa −60 mV; risponde con potenziali graduati, non con potenziali d\'azione.'],
    bundle: ['Fascio di stereociglia', 'Microvilli rigidi di actina disposti a canne d\'organo. Il chinociglio (bulbo in cima) indica il polo positivo; nelle cellule cocleari adulte sparisce.'],
    met: ['Canale di meccanotrasduzione (MET)', 'In cima agli stereociglia più corti; poro formato da TMC1/TMC2 con TMIE e LHFPL5. Non selettivo per i cationi: entra soprattutto K⁺, perché l\'endolinfa ne è ricca e il gradiente elettrico è enorme (~140 mV). Si apre in microsecondi: niente secondi messaggeri.'],
    vgcc: ['Canale Ca²⁺ CaV1.3', 'Di tipo L, sul polo basale: si apre con la depolarizzazione e fa entrare il Ca²⁺ che scatena l\'esocitosi alla sinapsi a nastro. Mutazioni di CACNA1D: sordità e bradicardia.'],
    bk: ['Canale BK', 'K⁺ a grande conduttanza attivato da Ca²⁺ e voltaggio: ripolarizza la cellula; in alcuni animali crea una risonanza elettrica sintonizzata in frequenza.'],
    kv: ['Canale KCNQ4 (Kv7.4)', 'Corrente K⁺ voltaggio-dipendente delle cellule esterne; mutazioni causano sordità progressiva DFNA2. Il K⁺ uscito viene riciclato verso la stria tramite le cellule di sostegno (connessine 26 e 30).'],
    pmca: ['Pompa PMCA2', 'Ca²⁺-ATPasi di membrana: estrude il Ca²⁺ entrato (anche dagli stereociglia) e mantiene basso il Ca²⁺ dell\'endolinfa.'],
    ribbon: ['Sinapsi a nastro', 'Corpo denso che lega centinaia di vescicole per un rilascio di glutammato continuo e graduato; il sensore del Ca²⁺ è l\'otoferlina (mutata nella sordità DFNB9). Il glutammato arriva alla fibra afferente su recettori AMPA.'],
    aff: ['Fibra afferente', 'Terminale della fibra di tipo I: trasforma il rilascio graduato in potenziali d\'azione, sincronizzati con la fase del suono a bassa frequenza (phase locking).'],
    zoom: ['Tip link', 'Filamento extracellulare tra la punta di uno stereociglio e il fianco del vicino più alto: cadherina-23 in alto, protocadherina-15 in basso. Agisce come una molla che tira il cancello del canale MET (mutazioni: sindrome di Usher di tipo 1).'],
    gatez: ['Cancello del canale MET', 'Si apre quando il tip link è in tensione. A riposo circa il 10% dei canali è aperto: la cellula risponde in entrambe le direzioni.']
  },
  controls(ctl, svg) {
    ctl.innerHTML = `<label class="tavsl">Piega il fascio <span class="mut small">verso il più basso</span><input type="range" min="-1" max="1" step="0.05" value="0" aria-label="Deflessione del fascio di stereociglia"><span class="mut small">verso il più alto</span></label>`;
    const inp = ctl.querySelector('input');
    const set = v => {
      v = Math.max(-1, Math.min(1, +v)); inp.value = v;
      const P = 1 / (1 + Math.exp(-(v - 0.3) / 0.15)), vm = -60 + 40 * (P - 0.12) / 0.88, rel = 1 / (1 + Math.exp(-(vm + 45) / 5));
      svg.querySelector('#cc-b').style.transform = `rotate(${(v * 12).toFixed(1)}deg)`;
      svg.querySelector('#cc-z').style.transform = `rotate(${(v * 8).toFixed(1)}deg)`;
      const ex = 690, ey = 222 - 26 * v;
      svg.querySelector('#cc-tl').setAttribute('d', (() => { const x0 = 612, y0 = 246, n = 7; let d = `M${x0} ${y0}`; for (let i = 1; i <= n; i++) { const t = i / n, x = x0 + (ex - x0) * t, y = y0 + (ey - y0) * t, o = i === n ? 0 : (i % 2 ? 1 : -1) * (5 - 3 * Math.max(0, v)); d += `L${(x + o).toFixed(1)} ${(y - o).toFixed(1)}`; } return d; })());
      svg.querySelector('#cc-lid').setAttribute('transform', `rotate(${(-P * 70).toFixed(0)} 612 244)`);
      svg.querySelector('#cc-zk').setAttribute('opacity', (0.08 + 0.92 * P).toFixed(2));
      svg.querySelector('#cc-k').setAttribute('opacity', (0.08 + 0.92 * P).toFixed(2));
      svg.querySelector('#cc-ca').setAttribute('opacity', (0.1 + 0.9 * rel).toFixed(2));
      svg.querySelector('#cc-bk').setAttribute('opacity', (0.15 + 0.85 * rel).toFixed(2));
      svg.querySelector('#cc-kv').setAttribute('opacity', (0.15 + 0.85 * Math.max(0, (vm + 62) / 40)).toFixed(2));
      svg.querySelector('#cc-glu').setAttribute('opacity', (0.1 + 0.9 * rel).toFixed(2));
      svg.querySelector('#cc-vm').textContent = `Potenziale di membrana: ${vm.toFixed(0).replace('-', '−')} mV`;
      svg.querySelector('#cc-po').textContent = `Canali MET aperti: ${(P * 100).toFixed(0)}%`;
      svg.querySelector('#cc-rel').textContent = `Rilascio di glutammato: ${rel < 0.15 ? 'basso' : rel < 0.6 ? 'medio' : 'alto'}`;
      svg.querySelector('#cc-dir').textContent = v > 0.15 ? 'Tip link teso: canale aperto, depolarizzazione' : v < -0.15 ? 'Tip link allentato: canale chiuso, iperpolarizzazione' : 'A riposo: circa 1 canale su 10 è aperto';
    };
    inp.oninput = () => set(inp.value);
    set(0);
    return set;
  },
  passi: [
    { testo: 'Il fascio di stereociglia è a canne d\'organo; ogni stereociglio è unito al vicino più alto da un tip link (cadherina-23 + protocadherina-15).', parts: ['bundle', 'zoom'], val: 0 },
    { testo: 'A riposo circa il 10% dei canali MET è aperto: entra un po\' di K⁺ e la sinapsi rilascia glutammato in modo tonico.', parts: ['met', 'gatez'], val: 0 },
    { testo: 'Piegando il fascio verso lo stereociglio più alto il tip link si tende e apre i canali MET: entra K⁺ dall\'endolinfa (+80 mV, K⁺ alto) e la cellula si depolarizza.', parts: ['met', 'zoom', 'gatez'], val: 1 },
    { testo: 'La depolarizzazione apre i canali Ca²⁺ CaV1.3 basolaterali: il Ca²⁺ fa fondere le vescicole della sinapsi a nastro (otoferlina) e il glutammato eccita la fibra afferente.', parts: ['vgcc', 'ribbon', 'aff'], val: 1 },
    { testo: 'Ripolarizzazione: il K⁺ esce verso la perilinfa (povera di K⁺) dai canali BK, attivati dal Ca²⁺, e KCNQ4; la pompa PMCA estrude il Ca²⁺. Sia l\'ingresso sia l\'uscita del K⁺ sono «in discesa»: la cellula risparmia energia.', parts: ['bk', 'kv', 'pmca'], val: 1 },
    { testo: 'Piegando il fascio nella direzione opposta il tip link si allenta, anche i canali aperti a riposo si chiudono e la cellula si iperpolarizza: il rilascio diminuisce.', parts: ['bundle', 'zoom'], val: -1 },
    { testo: 'Adattamento: con una deflessione prolungata il punto di ancoraggio del tip link scivola (miosina-1c) e il Ca²⁺ che entra dal canale ne accelera la chiusura, così la cellula resta sensibile a stimoli nuovi.', parts: ['met', 'zoom'], val: 0.5 }
  ]
};

/* ---------- 10. via uditiva centrale ---------- */
F.viauditiva = {
  titolo: 'La via uditiva centrale', gruppo: 'Udito', w: 900, h: 660, corso: 'nb',
  didascalia: 'Dalla coclea alla corteccia: nuclei cocleari nel bulbo, complesso olivare superiore nel ponte (con l\'incrocio nel corpo trapezoide), lemnisco laterale, collicolo inferiore nel mesencefalo, corpo genicolato mediale nel talamo e corteccia uditiva primaria nel lobo temporale. In arancione la via che parte dall\'orecchio sinistro: già dal ponte raggiunge entrambi i lati.',
  svg() {
    const sec = (y, h, w) => `<path d="M${450 - w / 2} ${y + h / 2}C${450 - w / 2} ${y} ${450 + w / 2} ${y} ${450 + w / 2} ${y + h / 2}C${450 + w / 2} ${y + h} ${450 + 30} ${y + h} 450 ${y + h - 8}C${450 - 30} ${y + h} ${450 - w / 2} ${y + h} ${450 - w / 2} ${y + h / 2}Z" fill="${C.tis}" stroke="${C.out}" stroke-width="1.3"/>`;
    const nu = (k, pts, r = 11) => P(k, pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#f9b46a" stroke="${C.oro}"/>`).join(''));
    let s = arrowDefs;
    s += P('ctx', `<path d="M450 40C380 15 300 30 285 90C275 130 300 160 330 170C360 175 400 160 430 165L450 175L470 165C500 160 540 175 570 170C600 160 625 130 615 90C600 30 520 15 450 40Z" fill="#f6d2cf" stroke="${C.out}" stroke-width="1.3"/><path d="M450 40V175M300 118C330 112 360 116 380 128M600 118C570 112 540 116 520 128M340 70C370 60 400 70 420 85M560 70C530 60 500 70 480 85" stroke="#b07a74" fill="none"/>`);
    s += nu('a1', [[318, 124], [582, 124]], 9);
    s += P('lth', sec(200, 60, 200)); s += nu('mgn', [[382, 232], [518, 232]]);
    s += P('lmb', sec(280, 66, 170)); s += nu('ic', [[412, 300], [488, 300]], 12);
    s += P('lpr', sec(368, 58, 190)); s += nu('nll', [[396, 396], [504, 396]], 9);
    s += P('lpc', sec(446, 62, 210)); s += nu('soc', [[412, 478], [488, 478]], 10);
    s += P('lmd', sec(528, 66, 230)); s += nu('cn', [[350, 548], [550, 548]], 12);
    s += P('trap', `<path d="M352 552C400 498 500 494 488 482" stroke="#d9480f" stroke-width="1" fill="none" opacity=".001"/><path d="M380 496H520" stroke="#b07a40" stroke-width="5" stroke-dasharray="2 3"/>`);
    s += P('coch', `<path d="M130 612m-26 0a26 26 0 1 0 52 0a20 20 0 1 0 -40 0a14 14 0 1 0 28 0a8 8 0 1 0 -16 0" fill="none" stroke="${C.out}" stroke-width="5" stroke-linecap="round"/><path d="M130 612m-26 0a26 26 0 1 0 52 0a20 20 0 1 0 -40 0a14 14 0 1 0 28 0a8 8 0 1 0 -16 0" fill="none" stroke="#f3e2c3" stroke-width="3" stroke-linecap="round"/><path d="M104 600C90 590 76 592 66 600" stroke="${C.out}" stroke-width="2" fill="none"/>`);
    const paths = {
      'va-1': 'M156 604C220 590 300 562 350 548',
      'va-2a': 'M350 548C362 520 396 498 412 478', 'va-2b': 'M352 552C400 504 470 498 488 478',
      'va-3a': 'M412 478C398 450 396 424 396 396C398 360 406 322 412 300', 'va-3b': 'M488 478C502 450 504 424 504 396C502 360 494 322 488 300',
      'va-4a': 'M412 300C398 280 388 258 382 232', 'va-4b': 'M488 300C502 280 512 258 518 232',
      'va-5a': 'M382 232C344 206 324 170 318 124', 'va-5b': 'M518 232C556 206 576 170 582 124',
      'va-d': 'M350 548C330 470 420 430 504 396'
    };
    s += P('nerve', `<path id="va-1" d="${paths['va-1']}" class="ax7"/>`);
    s += P('path', Object.entries(paths).filter(([k]) => k !== 'va-1').map(([k, d]) => `<path id="${k}" d="${d}" class="ax7${k === 'va-d' ? ' dsh' : ''}"/>`).join(''));
    [['Telencefalo', 110], ['Talamo', 232], ['Mesencefalo', 312], ['Ponte', 398], ['Ponte', 478], ['Bulbo', 560]].forEach(([t, y]) => { s += T(250, y + 4, t, 'end', 'lev'); });
    s += L('a1', 582, 124, 650, 104, 'Corteccia uditiva primaria\n(giro di Heschl, aree 41–42)');
    s += L('mgn', 518, 232, 650, 226, 'Corpo genicolato mediale');
    s += L('ic', 488, 300, 650, 300, 'Collicolo inferiore');
    s += L('nll', 504, 396, 650, 384, 'Nucleo del lemnisco laterale');
    s += L('path', 503, 430, 650, 420, 'Lemnisco laterale');
    s += L('soc', 488, 478, 650, 466, 'Complesso olivare superiore');
    s += L('trap', 470, 496, 650, 506, 'Corpo trapezoide');
    s += L('cn', 550, 548, 650, 552, 'Nuclei cocleari\n(dorsale e ventrale)');
    s += L('nerve', 250, 575, 230, 640, 'Nervo cocleare (VIII)', 'middle');
    s += L('coch', 104, 600, 70, 560, 'Coclea', 'middle');
    return s;
  },
  parts: {
    coch: ['Coclea', 'Trasforma il suono in segnali elettrici con una mappa tonotopica: acuti alla base, gravi all\'apice.'],
    nerve: ['Nervo cocleare (VIII)', 'Assoni dei neuroni del ganglio spirale; entrano nel tronco alla giunzione bulbo-pontina.'],
    cn: ['Nuclei cocleari', 'Ventrale e dorsale, solo ipsilaterali: la prima sinapsi. Il ventrale (cellule a cespuglio con i calici di Held) conserva i tempi; il dorsale analizza lo spettro (localizzazione verticale).'],
    soc: ['Complesso olivare superiore', 'Primo punto in cui convergono le due orecchie. Oliva superiore mediale: differenze di tempo interaurali (frequenze basse). Laterale, con il nucleo del corpo trapezoide (glicina): differenze di intensità (frequenze alte). Origina anche il fascio olivococleare efferente.'],
    trap: ['Corpo trapezoide', 'Fibre che incrociano la linea mediana nel ponte, dal nucleo cocleare ventrale al complesso olivare controlaterale.'],
    path: ['Lemnisco laterale', 'Fascio ascendente che porta i segnali da nuclei cocleari e olive al collicolo inferiore. In tratteggio la stria acustica dorsale, che va direttamente al lato opposto.'],
    nll: ['Nucleo del lemnisco laterale', 'Gruppi di neuroni lungo il lemnisco (dorsale e ventrale), soprattutto inibitori (GABA): analizzano i tempi del suono.'],
    ic: ['Collicolo inferiore', 'Stazione obbligata nel mesencefalo: integra le informazioni di tutti i nuclei inferiori, mappa lo spazio sonoro, riflessi di orientamento.'],
    mgn: ['Corpo genicolato mediale', 'Nucleo talamico uditivo; la parte ventrale è tonotopica e proietta ad A1.'],
    a1: ['Corteccia uditiva primaria (A1)', 'Giro temporale trasverso di Heschl (aree 41–42), nascosto nella scissura laterale; mappa tonotopica. Ogni emisfero riceve da entrambe le orecchie.'],
    ctx: ['Telencefalo', 'Sezione coronale del cervello a livello della corteccia uditiva.'],
    lth: ['Talamo', 'Livello del corpo genicolato mediale.'], lmb: ['Mesencefalo', 'Livello del collicolo inferiore.'],
    lpr: ['Ponte rostrale', 'Livello dei nuclei del lemnisco laterale.'], lpc: ['Ponte caudale', 'Livello del complesso olivare superiore.'], lmd: ['Bulbo', 'Livello dei nuclei cocleari.']
  },
  passi: [
    { testo: 'Le fibre del nervo cocleare (VIII) entrano nel tronco e fanno sinapsi nei nuclei cocleari ventrale e dorsale dello stesso lato; la tonotopia viene mantenuta.', parts: ['coch', 'nerve', 'cn'], pulse: ['va-1'] },
    { testo: 'Dal nucleo cocleare ventrale si va al complesso olivare superiore di entrambi i lati, incrociando nel corpo trapezoide: qui si confrontano le due orecchie per localizzare il suono.', parts: ['soc', 'trap'], pulse: ['va-2a', 'va-2b'] },
    { testo: 'Il lemnisco laterale, con i suoi nuclei, porta tutto al collicolo inferiore; dal nucleo cocleare dorsale la stria acustica dorsale va direttamente al lato opposto.', parts: ['path', 'nll', 'ic'], pulse: ['va-3a', 'va-3b', 'va-d'] },
    { testo: 'Dal collicolo inferiore, attraverso il suo braccio, al corpo genicolato mediale del talamo.', parts: ['ic', 'mgn'], pulse: ['va-4a', 'va-4b'] },
    { testo: 'La radiazione acustica arriva alla corteccia uditiva primaria nel giro di Heschl, organizzata in modo tonotopico.', parts: ['mgn', 'a1'], pulse: ['va-5a', 'va-5b'] },
    { testo: 'Dal ponte in su ogni orecchio è rappresentato in entrambi gli emisferi: una lesione centrale di un lato non rende sordo un orecchio. La sordità monolaterale indica un danno a coclea, nervo o nuclei cocleari.', parts: ['cn', 'soc', 'a1'], pulse: ['va-1', 'va-2a', 'va-2b', 'va-3a', 'va-3b', 'va-4a', 'va-4b', 'va-5a', 'va-5b'] }
  ]
};

/* =====================================================================
   SENSI: vista, olfatto, gusto, equilibrio, tatto (ispirate alle slide di Fisiologia)
   ===================================================================== */
const secShape = (y, h, w, cx = 450, fill = C.tis) => `<path d="M${cx - w / 2} ${y + h / 2}C${cx - w / 2} ${y} ${cx + w / 2} ${y} ${cx + w / 2} ${y + h / 2}C${cx + w / 2} ${y + h} ${cx + 30} ${y + h} ${cx} ${y + h - 8}C${cx - 30} ${y + h} ${cx - w / 2} ${y + h} ${cx - w / 2} ${y + h / 2}Z" fill="${fill}" stroke="${C.out}" stroke-width="1.3"/>`;
const box = (x, y, w, h, t, f = '#fff', s = '#999') => `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="6" fill="${f}" stroke="${s}"/><text class="sm" x="${x}" y="${y + 4}" text-anchor="middle">${t}</text>`;
const arr = (x1, y1, x2, y2, c = '#333', w = 1.5, extra = '') => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${c}" stroke-width="${w}" marker-end="url(#tvA)" ${extra}/>`;

/* ---------- VISTA 1: occhio e retina ---------- */
F.occhio = {
  titolo: 'L\'occhio e gli strati della retina', gruppo: 'Vista', w: 900, h: 560, corso: 'nb',
  didascalia: '(A) Sezione orizzontale dell\'occhio: cornea e cristallino mettono a fuoco l\'immagine sulla retina; nella fovea c\'è la massima acuità, nel disco ottico escono le fibre del nervo ottico (punto cieco). (B) Ingrandimento della retina: la luce (dall\'alto) attraversa tutti gli strati prima di raggiungere coni e bastoncelli, appoggiati all\'epitelio pigmentato. La via verticale va da fotorecettori a bipolari a gangliari; cellule orizzontali e amacrine collegano in orizzontale.',
  toggles: [['raggi', 'Raggi di luce']],
  svg() {
    const cx = 230, cy = 280;
    let s = arrowDefs + T(20, 40, 'A', 'start', 'pan') + T(470, 40, 'B', 'start', 'pan');
    s += P('sclera', `<circle cx="${cx}" cy="${cy}" r="153" fill="#fbf6ee" stroke="${C.boneo}" stroke-width="2"/>`);
    s += `<circle cx="${cx}" cy="${cy}" r="144" fill="#f3f9fb"/>`;
    s += P('coroide', `<path d="M147.3 159.6A147 147 0 1 1 147.3 400.4" stroke="#8a3b2a" stroke-width="4" fill="none"/>`);
    s += P('retina', `<path d="M148.6 163.7A142 142 0 1 1 148.6 396.3" stroke="#e9a07a" stroke-width="7" fill="none"/>`);
    s += P('cornea', `<path d="M96 212C58 240 58 320 96 348" stroke="#7fb3cc" stroke-width="4" fill="#eef7fb"/>`);
    s += P('iride', `<path d="M104 220L110 258M104 340L110 302" stroke="#6b3f22" stroke-width="7" stroke-linecap="round"/>`);
    s += P('cil', `<path d="M112 206L132 214L116 228ZM112 354L132 346L116 332Z" fill="#c7826b" stroke="#8a3b2a"/>`);
    s += P('lente', `<ellipse cx="124" cy="280" rx="18" ry="46" fill="#cfe5f7" stroke="#5c8fb8" stroke-width="1.4"/>`);
    s += P('fovea', `<ellipse cx="368" cy="276" rx="7" ry="12" fill="#f5d061" stroke="#b0891f"/>`);
    s += P('disco', `<ellipse cx="362" cy="330" rx="7" ry="11" fill="#fff" stroke="#b07a4a"/>`);
    s += P('nervo', `<path d="M358 322L432 344L428 372L352 344Z" fill="#f2dfbf" stroke="${C.boneo}"/>`);
    s += `<g class="ray">${arr(20, 236, 120, 252, '#e0a800', 1.4, 'stroke-dasharray="5 4"')}${arr(20, 324, 120, 308, '#e0a800', 1.4, 'stroke-dasharray="5 4"')}<path d="M124 252L364 278M124 308L364 278" stroke="#e0a800" stroke-width="1.4" stroke-dasharray="5 4"/></g>`;
    s += LT('vitreo', 240, 280, 'Umor vitreo', 'middle', 'sm');
    s += `<rect x="340" y="214" width="40" height="36" fill="none" stroke="#333" stroke-dasharray="4 3"/><path d="M380 214L462 66M380 250L462 520" stroke="#333" stroke-dasharray="4 3"/>`;
    s += L('cornea', 62, 280, 40, 190, 'Cornea', 'middle');
    s += L('iride', 106, 226, 80, 140, 'Iride', 'middle');
    s += L('cil', 120, 350, 70, 420, 'Corpo ciliare', 'middle');
    s += L('lente', 128, 316, 150, 460, 'Cristallino', 'middle');
    s += L('retina', 230, 138, 230, 108, 'Retina', 'middle');
    s += L('coroide', 300, 152, 320, 96, 'Coroide', 'middle');
    s += L('sclera', 160, 146, 140, 96, 'Sclera', 'middle');
    s += L('fovea', 372, 276, 420, 280, 'Fovea', 'start');
    s += L('disco', 360, 338, 300, 470, 'Disco ottico', 'middle');
    s += L('nervo', 420, 360, 400, 500, 'Nervo ottico', 'middle');
    /* pannello B: strati della retina */
    s += `<rect x="462" y="66" width="428" height="454" fill="#fffdf8" stroke="#333"/>`;
    s += `<g>${arr(690, 72, 690, 90, '#e0a800', 2)}${T(700, 84, 'Luce', 'start', 'sm')}</g>`;
    s += `<path d="M470 92H756" stroke="#9c8f7c" stroke-width="2"/>`;
    const xs = []; for (let x = 492; x <= 744; x += 21) xs.push(x);
    const cones = [534, 618, 702];
    let pr = '', pc = '';
    xs.forEach(x => {
      const cone = cones.includes(x);
      const sh = `<path d="M${x} 288V300" stroke="#8a5a33" stroke-width="2"/><circle cx="${x}" cy="286" r="4" fill="#8a5a33"/><ellipse cx="${x}" cy="312" rx="6" ry="9" fill="#b88a5a" stroke="#7a4f2a"/><rect x="${x - (cone ? 7 : 5)}" y="326" width="${cone ? 14 : 10}" height="52" rx="4" fill="${cone ? '#e7b6c8' : '#c7b5e6'}" stroke="#7a5a8a"/>`;
      const os = cone ? `<path d="M${x - 7} 380L${x + 7} 380L${x + 3} 430L${x - 3} 430Z" fill="#d97aa0" stroke="#8a3b62"/>` : `<rect x="${x - 5}" y="380" width="10" height="76" rx="3" fill="#9a7fd1" stroke="#5f3dc4"/>${[392, 404, 416, 428, 440].map(y => `<path d="M${x - 4} ${y}h8" stroke="#ece4ff" stroke-width="1"/>`).join('')}`;
      if (cone) pc += sh + os; else pr += sh + os;
    });
    s += P('rods', pr) + P('cones', pc);
    s += P('rpe', `${[0, 1, 2, 3, 4, 5].map(i => `<rect x="${470 + i * 48}" y="458" width="46" height="30" rx="4" fill="#7a4a2a" stroke="#4a2a14"/>${[8, 20, 32].map(d => `<circle cx="${478 + i * 48 + d}" cy="${470 + (d % 3) * 4}" r="2.2" fill="#2b170a"/>`).join('')}`).join('')}`);
    s += P('coroideB', `<rect x="463" y="488" width="290" height="31" fill="#d98a7c" opacity=".8"/>`);
    s += P('horiz', `<path d="M496 272H744" stroke="#2b8a3e" stroke-width="2.2"/>${[576, 682].map(x => `<ellipse cx="${x}" cy="262" rx="13" ry="6" fill="#b2f2bb" stroke="#2b8a3e"/>`).join('')}`);
    s += P('bip', cones.map(x => `<path d="M${x} 290V236M${x} 214V148" stroke="#1971c2" stroke-width="2"/><path d="M${x} 236L${x - 21} 286M${x} 236L${x + 21} 286" stroke="#1971c2" stroke-width="1.2"/><ellipse cx="${x}" cy="225" rx="7" ry="11" fill="#a5d8ff" stroke="#1971c2"/>`).join(''));
    s += P('amac', `<path d="M520 172H730" stroke="#ae3ec9" stroke-width="2"/>${[576, 668].map(x => `<ellipse cx="${x}" cy="196" rx="10" ry="7" fill="#eebefa" stroke="#ae3ec9"/><path d="M${x} 189V172" stroke="#ae3ec9" stroke-width="1.6"/>`).join('')}`);
    s += P('gang', cones.map(x => `<circle cx="${x}" cy="128" r="11" fill="#ffc9a8" stroke="#d9480f"/><path d="M${x} 139V150" stroke="#d9480f" stroke-width="2"/><path d="M${x} 117V102H470" stroke="#d9480f" stroke-width="1.6" fill="none"/>`).join(''));
    s += P('muller', `<path d="M752 92C760 92 762 120 758 180C756 230 760 300 756 330C754 340 748 340 748 330C744 300 748 230 746 180C742 120 744 92 752 92Z" fill="#f3e9c9" stroke="#b9a066"/>`);
    s += `<path id="rt-v" d="M618 430V300V286L618 240V214V150V128V102H470" fill="none" stroke="none"/>`;
    s += L('gang', 702, 128, 772, 120, 'Cellule\ngangliari');
    s += L('amac', 668, 196, 772, 176, 'Cellule amacrine');
    s += L('bip', 702, 225, 772, 220, 'Cellule bipolari');
    s += L('horiz', 682, 262, 772, 262, 'Cellule orizzontali');
    s += L('muller', 756, 300, 772, 300, 'Cellula di Müller');
    s += L('cones', 702, 405, 772, 380, 'Coni');
    s += L('rods', 744, 420, 772, 420, 'Bastoncelli');
    s += L('rpe', 740, 474, 772, 466, 'Epitelio\npigmentato');
    s += L('coroideB', 740, 504, 772, 506, 'Coroide');
    s += LT('fibre', 480, 84, 'Fibre del nervo ottico', 'start', 'sm');
    return s;
  },
  parts: {
    cornea: ['Cornea', 'Lente fissa trasparente e avascolare: dà circa due terzi del potere diottrico dell\'occhio (~43 diottrie).'],
    iride: ['Iride e pupilla', 'Muscolo sfintere (parasimpatico, III nervo) e dilatatore (simpatico) regolano il diametro della pupilla: profondità di campo e quantità di luce.'],
    cil: ['Corpo ciliare', 'Il muscolo ciliare, contraendosi, rilascia le fibre della zonula e il cristallino si arrotonda: accomodazione per vicino. L\'epitelio ciliare produce l\'umor acqueo.'],
    lente: ['Cristallino', 'Lente biconvessa elastica e a fuoco variabile. Con l\'età perde elasticità (presbiopia) e trasparenza (cataratta).'],
    vitreo: ['Umor vitreo', 'Gel trasparente che riempie la cavità posteriore e mantiene la forma del bulbo.'],
    retina: ['Retina', 'Tessuto nervoso, parte del sistema nervoso centrale: cinque classi di neuroni in strati ordinati. Trasforma la luce in segnali elettrici e li elabora prima di mandarli al cervello.'],
    coroide: ['Coroide', 'Strato vascolare che nutre i fotorecettori e l\'epitelio pigmentato.'],
    coroideB: ['Coroide', 'Strato vascolare che nutre i fotorecettori e l\'epitelio pigmentato.'],
    sclera: ['Sclera', 'Tonaca fibrosa esterna, bianca, che protegge il bulbo.'],
    fovea: ['Fovea', 'Fossetta al centro della macula: solo coni, molto fitti, e gli strati interni spostati di lato perché la luce arrivi senza ostacoli. Massima acuità; per questo muoviamo continuamente gli occhi. Si danneggia nella degenerazione maculare.'],
    disco: ['Disco ottico', 'Punto in cui gli assoni delle cellule gangliari escono dall\'occhio ed entrano i vasi: senza fotorecettori, è il punto cieco.'],
    nervo: ['Nervo ottico', 'Oltre un milione di assoni delle cellule gangliari (il nervo acustico ne ha circa 30 000), mielinizzati da oligodendrociti dopo il disco: è un tratto del SNC.'],
    rods: ['Bastoncelli', 'Circa 100 milioni, soprattutto in periferia: rodopsina, molto sensibili (anche un singolo fotone), visione notturna in bianco e nero (scotopica). Molti convergono su una bipolare: sensibilità alta, acuità bassa.'],
    cones: ['Coni', 'Circa 6 milioni, concentrati nella fovea: tre opsine (S, M, L) per la visione dei colori alla luce del giorno (fotopica), risposte rapide e alta acuità.'],
    rpe: ['Epitelio pigmentato', 'Cellule piene di melanina che assorbono la luce non catturata, fagocitano le punte dei segmenti esterni e rigenerano l\'11-cis-retinale (RPE65): il ciclo visivo.'],
    horiz: ['Cellule orizzontali', 'Ricevono dai fotorecettori e rimandano un segnale opposto ai fotorecettori vicini: inibizione laterale, che crea l\'antagonismo centro-periferia.'],
    bip: ['Cellule bipolari', 'Collegano fotorecettori e gangliari. Le bipolari ON hanno recettori metabotropici mGluR6 (la luce le depolarizza); le OFF hanno recettori ionotropici AMPA/kainato (la luce le iperpolarizza).'],
    amac: ['Cellule amacrine', 'Interneuroni inibitori (GABA, glicina) dello strato plessiforme interno: oltre 30 tipi. Trasmettono il segnale dei bastoncelli alle gangliari e calcolano, per esempio, la direzione del movimento.'],
    gang: ['Cellule gangliari', 'Unica uscita della retina: trasformano potenziali graduati in potenziali d\'azione. Campo recettivo centro-periferia, ON od OFF; tipi M (magnocellulari) e P (parvocellulari); le gangliari intrinsecamente fotosensibili (melanopsina) regolano pupilla e ritmo circadiano.'],
    muller: ['Cellula di Müller', 'Glia radiale che attraversa tutta la retina: forma le membrane limitanti, ricapta K⁺ e glutammato, ricicla i pigmenti dei coni. Nella retina ci sono anche astrociti (attorno ai vasi) e microglia.'],
    fibre: ['Strato delle fibre del nervo ottico', 'Assoni delle gangliari che corrono verso il disco ottico, non ancora mielinizzati.']
  },
  passi: [
    { testo: 'Cornea e cristallino mettono a fuoco sulla retina un\'immagine capovolta. L\'iride regola la pupilla; il corpo ciliare cambia la curvatura del cristallino per vedere da vicino (accomodazione).', parts: ['cornea', 'lente', 'iride', 'cil'], cls: 'raggi' },
    { testo: 'Al centro c\'è la fovea, con soli coni e gli strati interni spostati di lato: massima acuità. Nel disco ottico escono gli assoni e mancano i fotorecettori: è il punto cieco.', parts: ['fovea', 'disco', 'nervo'] },
    { testo: 'La retina è sistema nervoso centrale. La luce la attraversa tutta prima di arrivare a coni e bastoncelli, appoggiati all\'epitelio pigmentato che assorbe la luce in eccesso e rigenera il retinale.', parts: ['rods', 'cones', 'rpe', 'retina'] },
    { testo: 'Via verticale: fotorecettori → cellule bipolari → cellule gangliari, tutte con il glutammato. Nella fovea un cono parla con una bipolare (acuità); molti bastoncelli convergono su una bipolare (sensibilità).', parts: ['cones', 'rods', 'bip', 'gang'], pulse: ['rt-v'] },
    { testo: 'Via laterale: le cellule orizzontali fanno inibizione laterale tra fotorecettori (centro-periferia, contrasto); le amacrine collegano bipolari e gangliari e analizzano il movimento.', parts: ['horiz', 'amac'] },
    { testo: 'Le cellule di Müller sostengono tutta la retina; c\'è una barriera emato-retinica simile a quella emato-encefalica.', parts: ['muller'] },
    { testo: 'Le cellule gangliari sono l\'unica uscita: i loro assoni corrono sulla superficie interna fino al disco ottico e formano il nervo ottico, con oltre un milione di fibre.', parts: ['gang', 'fibre', 'disco', 'nervo'], pulse: ['rt-v'] }
  ]
};

/* ---------- VISTA 2: fotorecettore e fototrasduzione ---------- */
F.fotorec = {
  titolo: 'Il bastoncello e la fototrasduzione', gruppo: 'Vista', w: 900, h: 560, corso: 'nb',
  didascalia: 'A sinistra: bastoncello con la corrente di buio. Al buio i canali CNG del segmento esterno sono tenuti aperti dal cGMP e fanno entrare Na⁺ e Ca²⁺; il K⁺ esce dal segmento interno; la pompa Na⁺/K⁺ mantiene i gradienti. La cellula è depolarizzata (−40 mV) e libera glutammato di continuo. A destra: la cascata sul disco. Usa il cursore per accendere la luce.',
  controls(ctl, svg) {
    ctl.innerHTML = `<label class="tavsl">Luce <span class="mut small">buio</span><input type="range" min="0" max="1" step="0.05" value="0" aria-label="Intensità della luce"><span class="mut small">luce intensa</span></label>`;
    const inp = ctl.querySelector('input');
    const set = v => {
      v = Math.max(0, Math.min(1, +v)); inp.value = v;
      const c = 1 / (1 + 9 * v), Pc = Math.pow(c, 2.5), vm = -40 - 30 * (1 - Pc), rel = (vm + 70) / 30;
      const q = s => svg.querySelector(s);
      q('#fr-ph').setAttribute('opacity', (v * 0.95 + 0.05).toFixed(2));
      q('#fr-rh').setAttribute('fill', v > 0.02 ? '#7048e8' : '#b197fc');
      q('#fr-gt').setAttribute('opacity', (0.3 + 0.7 * Math.min(1, v * 3)).toFixed(2));
      q('#fr-pde').setAttribute('opacity', (0.3 + 0.7 * Math.min(1, v * 3)).toFixed(2));
      svg.querySelectorAll('.cg').forEach((e, i) => { e.style.opacity = i < Math.round(12 * c) ? 1 : 0.08; });
      ['#fr-cng1', '#fr-cng2', '#fr-cngR'].forEach(id => { const e = q(id); if (e) e.setAttribute('opacity', (0.1 + 0.9 * Pc).toFixed(2)); });
      q('#fr-dark').setAttribute('opacity', (0.1 + 0.9 * Pc).toFixed(2));
      q('#fr-gate').setAttribute('transform', `translate(${(-10 * (1 - Pc)).toFixed(1)} 0)`);
      q('#fr-gate2').setAttribute('transform', `translate(${(10 * (1 - Pc)).toFixed(1)} 0)`);
      q('#fr-glu').setAttribute('opacity', (0.1 + 0.9 * rel).toFixed(2));
      q('#fr-vm').textContent = `Potenziale di membrana: ${vm.toFixed(0).replace('-', '−')} mV`;
      q('#fr-c').textContent = `cGMP: ${(c * 100).toFixed(0)}% del buio · canali CNG aperti: ${(Pc * 100).toFixed(0)}%`;
      q('#fr-r').textContent = `Rilascio di glutammato: ${rel > 0.66 ? 'alto' : rel > 0.25 ? 'medio' : 'basso'}`;
    };
    inp.oninput = () => set(inp.value); set(0); return set;
  },
  svg() {
    let s = arrowDefs;
    s += '<g transform="translate(50 0)">';
    let discs = ''; for (let y = 70; y < 240; y += 9) discs += `<ellipse cx="210" cy="${y}" rx="26" ry="3" fill="#cdbdf5" stroke="#7048e8" stroke-width=".6"/>`;
    s += P('os', `<rect x="180" y="60" width="60" height="190" rx="12" fill="#efe9ff" stroke="#5f3dc4" stroke-width="1.4"/>${discs}`);
    s += P('cil', `<rect x="205" y="250" width="10" height="20" fill="#d0bfff" stroke="#5f3dc4"/>`);
    s += P('is', `<rect x="175" y="270" width="70" height="92" rx="10" fill="#f3d9fa" stroke="#9c36b5"/>${[[195, 295], [222, 305], [200, 330], [226, 340]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="10" ry="5" fill="#ffd8a8" stroke="#d9480f" stroke-width=".7"/>`).join('')}`);
    s += P('nuc', `<path d="M180 362H240V420C240 440 180 440 180 420Z" fill="#f3d9fa" stroke="#9c36b5"/><ellipse cx="210" cy="395" rx="20" ry="22" fill="#d0bfff" stroke="#5f3dc4"/>`);
    s += P('term', `<path d="M205 438V470" stroke="#9c36b5" stroke-width="6"/><path d="M180 470C180 500 240 500 240 470Z" fill="#f3d9fa" stroke="#9c36b5"/><rect x="206" y="474" width="8" height="18" rx="3" fill="#5c3a1e"/>${[[196, 480], [224, 480], [198, 492], [222, 492]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.5" fill="#fff6d8" stroke="#a07a10"/>`).join('')}<g id="fr-glu">${[[204, 508], [214, 512], [222, 506]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.2" fill="#e8590c"/>`).join('')}</g><path d="M190 520C200 512 220 512 230 520" stroke="#1971c2" stroke-width="3" fill="none"/>`);
    s += P('cngL', `<g id="fr-cng1"><rect x="174" y="118" width="10" height="18" fill="${C.grn}" stroke="${C.grno}"/><rect x="236" y="168" width="10" height="18" fill="${C.grn}" stroke="${C.grno}"/></g>`);
    s += P('dark', `<g id="fr-dark">${arr(130, 120, 172, 127, '#1971c2', 2)}${T(126, 118, 'Na⁺, Ca²⁺', 'end', 'tt')}${arr(290, 176, 248, 177, '#1971c2', 2)}${arr(247, 315, 292, 318, '#c2255c', 2)}${T(296, 322, 'K⁺', 'start', 'tt')}<path d="M300 300C360 260 360 150 296 120" stroke="#1971c2" stroke-width="1.4" stroke-dasharray="5 4" fill="none" marker-end="url(#tvA)"/>${T(126, 134, 'corrente di buio', 'end', 'sm')}</g>`);
    s += P('pump', `<circle cx="174" cy="330" r="10" fill="${C.or}" stroke="${C.oro}"/>${T(160, 334, '3Na⁺ / 2K⁺', 'end', 'sm')}`);
    s += L('os', 182, 90, 90, 60, 'Segmento esterno\n(dischi)', 'middle');
    s += L('cil', 205, 260, 110, 262, 'Ciglio di connessione', 'end');
    s += L('is', 178, 296, 110, 300, 'Segmento interno', 'end');
    s += L('nuc', 190, 400, 110, 400, 'Nucleo', 'end');
    s += L('term', 182, 480, 110, 482, 'Terminale sinaptico', 'end');
    s += L('pump', 166, 336, 110, 350, 'Pompa Na⁺/K⁺', 'end') + '</g>';
    /* pannello: cascata sul disco */
    s += `<rect x="420" y="40" width="470" height="500" rx="10" fill="#fffdf8" stroke="#bbb"/>`;
    s += `<g transform="translate(610 64)"><text id="fr-vm" class="tt" x="0" y="0"></text><text id="fr-c" class="sm" x="0" y="17"></text><text id="fr-r" class="sm" x="0" y="33"></text></g>`;
    s += `<rect x="430" y="150" width="450" height="40" fill="#e6dcff" stroke="#9775fa"/>${T(872, 146, 'Membrana del disco', 'end', 'sm')}`;
    s += P('photon', `<path id="fr-ph" d="M470 104q6 -8 12 0t12 0t12 0t12 0" stroke="#f08c00" stroke-width="2.4" fill="none"/>${T(500, 98, 'fotone', 'middle', 'sm')}`);
    let rh = ''; for (let j = 0; j < 7; j++) rh += `<rect x="${492 + j * 9}" y="146" width="7" height="48" rx="3.5" fill="#b197fc" stroke="#5f3dc4"/>`;
    s += P('rh', `<g id="fr-rhg">${rh}</g><rect id="fr-rh" x="512" y="164" width="16" height="8" rx="3" fill="#b197fc"/>`);
    s += P('gt', `<g id="fr-gt"><ellipse cx="610" cy="214" rx="24" ry="14" fill="#e64980" stroke="#a61e4d"/><text class="hn" x="610" y="218" text-anchor="middle">Gαt</text><ellipse cx="646" cy="212" rx="14" ry="11" fill="#fcc2d7" stroke="#a61e4d"/><text class="hn" x="646" y="216" text-anchor="middle">βγ</text></g>`);
    s += P('pde', `<g id="fr-pde"><ellipse cx="740" cy="214" rx="34" ry="15" fill="#69db7c" stroke="#2b8a3e"/><text class="hn" x="740" y="218" text-anchor="middle">PDE6</text></g>`);
    s += P('gc', `<rect x="828" y="146" width="22" height="48" rx="6" fill="#ffe066" stroke="#a69400"/><text class="hn" x="839" y="210" text-anchor="middle">GC</text>`);
    s += arr(540, 210, 584, 214, '#2f9e44', 1.8) + arr(662, 214, 704, 214, '#2f9e44', 1.8);
    const cg = [[470, 290], [510, 300], [550, 286], [600, 300], [640, 292], [690, 302], [730, 288], [780, 300], [820, 290], [500, 330], [620, 334], [760, 332]];
    s += P('cgmp', cg.map(([x, y]) => `<g class="cg" style="transition:opacity .3s"><path d="M${x - 7} ${y}l3.5 -6h7l3.5 6l-3.5 6h-7z" fill="#ffa94d" stroke="#d9480f"/></g>`).join('') + T(452, 318, 'cGMP', 'start', 'sm'));
    s += `<path d="M740 232C740 260 720 280 700 290" stroke="#e03131" stroke-width="1.6" marker-end="url(#tvA)" fill="none"/>${T(748, 260, 'cGMP → 5′-GMP', 'start', 'sm')}`;
    s += `<path d="M839 196C840 240 830 270 820 286" stroke="#2f9e44" stroke-width="1.4" marker-end="url(#tvA)" fill="none"/>${T(846, 244, 'GTP', 'start', 'sm')}`;
    s += `<rect x="430" y="420" width="450" height="40" fill="#f3d9fa" stroke="#cc5de8"/>${T(872, 474, 'Membrana plasmatica', 'end', 'sm')}`;
    s += P('cng', `<g id="fr-gate"><rect x="634" y="414" width="18" height="52" rx="5" fill="${C.grn}" stroke="${C.grno}"/></g><g id="fr-gate2"><rect x="656" y="414" width="18" height="52" rx="5" fill="${C.grn}" stroke="${C.grno}"/></g><g id="fr-cngR">${arr(654, 500, 654, 404, '#1971c2', 2.2)}${T(680, 510, 'Na⁺, Ca²⁺', 'start', 'tt')}</g>`);
    s += `<path d="M640 340C646 370 650 390 652 408" stroke="#d9480f" stroke-width="1.4" stroke-dasharray="4 3" fill="none" marker-end="url(#tvA)"/>`;
    s += P('grk', `<ellipse cx="500" cy="380" rx="34" ry="13" fill="#d8f5a2" stroke="#5c940d"/><text class="hn" x="500" y="384" text-anchor="middle">GRK1</text>`);
    s += P('arr', `<ellipse cx="560" cy="248" rx="26" ry="11" fill="#a5d8ff" stroke="#1971c2"/><text class="hn" x="560" y="252" text-anchor="middle">Arrestina</text>`);
    s += P('gcap', `<ellipse cx="800" cy="380" rx="34" ry="13" fill="#fff3bf" stroke="#a69400"/><text class="hn" x="800" y="384" text-anchor="middle">GCAP</text>`);
    s += `<path d="M800 366C806 300 820 230 830 200" stroke="#a69400" stroke-width="1.2" stroke-dasharray="3 3" fill="none" marker-end="url(#tvA)"/>`;
    s += L('rh', 520, 146, 530, 128, 'Rodopsina', 'start');
    s += LT('gt', 628, 246, 'Trasducina', 'middle', 'sm') + LT('pde', 740, 196, 'Fosfodiesterasi', 'middle', 'sm');
    return s;
  },
  parts: {
    os: ['Segmento esterno', 'Pila di circa 1000 dischi di membrana carichi di rodopsina (nei coni sono pieghe della membrana). Le punte vengono fagocitate ogni giorno dall\'epitelio pigmentato.'],
    cil: ['Ciglio di connessione', 'Ciglio modificato che collega segmento interno ed esterno: ci passano tutte le proteine del segmento esterno. Mutazioni delle proteine ciliari causano retinite pigmentosa e sindrome di Usher.'],
    is: ['Segmento interno', 'Mitocondri, sintesi proteica, pompe Na⁺/K⁺ e canali K⁺ non regolati da cui esce la corrente di buio.'],
    nuc: ['Nucleo', 'Nello strato nucleare esterno.'],
    term: ['Terminale sinaptico (sferula)', 'Sinapsi a nastro: rilascia glutammato in modo continuo e graduato al buio, meno con la luce. Comunica con bipolari e orizzontali.'],
    pump: ['Pompa Na⁺/K⁺', 'Nel segmento interno: mantiene i gradienti consumando molta energia. Al buio il fotorecettore consuma più di quasi ogni altra cellula.'],
    cngL: ['Canali CNG del segmento esterno', 'Canali cationici aperti dal cGMP (CNGA1/CNGB1 nei bastoncelli): fanno entrare la corrente di buio.'],
    dark: ['Corrente di buio', 'Al buio entra Na⁺ (e Ca²⁺) nel segmento esterno ed esce K⁺ dal segmento interno: la cellula sta a circa −40 mV e rilascia glutammato.'],
    photon: ['Fotone', 'Un fotone di circa 500 nm può attivare una sola rodopsina: il bastoncello risponde anche a un singolo fotone.'],
    rh: ['Rodopsina', 'Opsina (GPCR di 348 aminoacidi, 7 eliche) legata all\'11-cis-retinale. La luce isomerizza il retinale a tutto-trans e si forma la metarodopsina II attiva. Mutazioni: retinite pigmentosa autosomica dominante.'],
    gt: ['Trasducina (Gt)', 'Proteina G dei fotorecettori: una rodopsina attiva ne accende centinaia (scambio GDP → GTP); Gαt-GTP si stacca da βγ e attiva la PDE6.'],
    pde: ['Fosfodiesterasi PDE6', 'Gαt-GTP rimuove le subunità inibitorie γ: la PDE6 idrolizza il cGMP a velocità vicina al limite di diffusione. Mutazioni di PDE6B: retinite pigmentosa.'],
    cgmp: ['cGMP', 'Secondo messaggero che tiene aperti i canali CNG. La luce lo fa scendere in pochi millisecondi.'],
    cng: ['Canale CNG', 'Con meno cGMP si chiude: entra meno Na⁺ e Ca²⁺ e la cellula si iperpolarizza fino a circa −70 mV. Il fotorecettore risponde alla luce iperpolarizzandosi, al contrario di quasi tutti gli altri recettori.'],
    grk: ['Rodopsina chinasi (GRK1)', 'Fosforila la rodopsina attiva: primo passo dello spegnimento.'],
    arr: ['Arrestina', 'Si lega alla rodopsina fosforilata e la blocca del tutto. In più, RGS9 accelera l\'idrolisi del GTP sulla Gαt.'],
    gc: ['Guanilato ciclasi (GC)', 'Sintetizza cGMP da GTP nella membrana del disco.'],
    gcap: ['GCAP', 'Proteine attivatrici della guanilato ciclasi: quando il Ca²⁺ cala (canali chiusi) attivano la GC e il cGMP torna su. È la base dell\'adattamento alla luce.']
  },
  passi: [
    { testo: 'Al buio il cGMP è alto e i canali CNG del segmento esterno sono aperti: entra la corrente di buio (Na⁺, Ca²⁺), il K⁺ esce dal segmento interno. La cellula sta a circa −40 mV e libera glutammato di continuo.', parts: ['dark', 'cngL', 'pump', 'term'], val: 0 },
    { testo: 'Un fotone isomerizza l\'11-cis-retinale a tutto-trans: la rodopsina diventa metarodopsina II, attiva.', parts: ['photon', 'rh'], val: 0.25 },
    { testo: 'La rodopsina attiva accende centinaia di trasducine (GDP → GTP); Gαt-GTP attiva la fosfodiesterasi PDE6. È la prima amplificazione.', parts: ['rh', 'gt', 'pde'], val: 0.5 },
    { testo: 'La PDE6 idrolizza il cGMP: i canali CNG si chiudono, la corrente di buio cala, la cellula si iperpolarizza fino a circa −70 mV e libera meno glutammato.', parts: ['pde', 'cgmp', 'cng', 'term'], val: 1 },
    { testo: 'Spegnimento: GRK1 fosforila la rodopsina e l\'arrestina la blocca; RGS9 spegne la Gαt. Il Ca²⁺ che scende attiva le GCAP e la guanilato ciclasi risintetizza il cGMP: è l\'adattamento alla luce.', parts: ['grk', 'arr', 'gc', 'gcap'], val: 0.4 },
    { testo: 'Il tutto-trans-retinale va all\'epitelio pigmentato, dove RPE65 lo riporta a 11-cis (ciclo visivo; la vitamina A è il precursore). I coni hanno tre opsine (S, M, L) per i colori. Mutazioni di rodopsina, PDE6, CNG o RPE65 causano retinite pigmentosa o amaurosi congenita di Leber.', parts: ['rh', 'os'], val: 0 }
  ]
};

/* ---------- VISTA 3: via visiva ---------- */
F.viavisiva = {
  titolo: 'La via visiva: dalla retina alla corteccia', gruppo: 'Vista', w: 900, h: 620, corso: 'nb',
  didascalia: 'Visione dall\'alto. L\'emicampo visivo destro (rosso) cade sulle emiretine di sinistra: temporale dell\'occhio sinistro e nasale dell\'occhio destro. Nel chiasma ottico incrociano solo le fibre nasali, così ogni tratto ottico porta l\'emicampo opposto. Il corpo genicolato laterale del talamo proietta con la radiazione ottica alla corteccia visiva primaria (V1); rami collaterali vanno all\'area pretettale (riflesso pupillare) e al collicolo superiore (movimenti oculari).',
  svg() {
    let s = arrowDefs;
    const R = '#e03131', B = '#1c7ed6';
    s += P('campoS', `<path d="M450 150L320 150A130 130 0 0 1 450 20Z" fill="#d0ebff" stroke="#74c0fc"/>`) + P('campoD', `<path d="M450 150L450 20A130 130 0 0 1 580 150Z" fill="#ffe3e3" stroke="#ffa8a8"/>`);
    s += LT('campoS', 395, 100, 'Emicampo\nsinistro', 'middle', 'sm') + LT('campoD', 505, 100, 'Emicampo\ndestro', 'middle', 'sm');
    s += `<path d="M450 245C330 245 235 300 228 400C222 500 300 600 450 605C600 600 678 500 672 400C665 300 570 245 450 245Z" fill="${C.tis2}" stroke="${C.out}" stroke-width="1.4"/><path d="M450 250V600" stroke="#d6b48a" stroke-dasharray="3 4"/>`;
    const eye = (cx, cy) => `<circle cx="${cx}" cy="${cy}" r="32" fill="#fbf6ee" stroke="${C.boneo}" stroke-width="1.6"/><ellipse cx="${cx}" cy="${cy - 24}" rx="12" ry="5" fill="#cfe5f7" stroke="#5c8fb8"/>`;
    s += eye(380, 195) + eye(520, 195);
    const hr = (cx, cy) => `<path d="M${cx - 32} ${cy}A32 32 0 0 0 ${cx} ${cy + 32}" stroke="${R}" stroke-width="5" fill="none"/><path d="M${cx} ${cy + 32}A32 32 0 0 0 ${cx + 32} ${cy}" stroke="${B}" stroke-width="5" fill="none"/>`;
    s += P('temp', `<path d="M348 195A32 32 0 0 0 380 227" stroke="${R}" stroke-width="5" fill="none"/><path d="M520 227A32 32 0 0 0 552 195" stroke="${B}" stroke-width="5" fill="none"/>`);
    s += P('nasal', `<path d="M380 227A32 32 0 0 0 412 195" stroke="${B}" stroke-width="5" fill="none"/><path d="M488 195A32 32 0 0 0 520 227" stroke="${R}" stroke-width="5" fill="none"/>`);
    const N = { n1: ['M364 224C380 260 425 280 438 292', R], n2: ['M396 226C415 255 440 278 450 290', B], n3: ['M504 226C485 255 460 278 450 290', R], n4: ['M536 224C520 260 475 280 462 292', B] };
    const Tt = { t1: ['M438 292C410 320 370 360 345 392', R], t2: ['M450 290C470 310 520 360 555 392', B], t3: ['M450 290C430 310 380 360 345 392', R], t4: ['M462 292C490 320 530 360 555 392', B] };
    s += P('on', Object.entries(N).map(([k, [d, c]]) => `<path id="vv-${k}" d="${d}" stroke="${c}" stroke-width="3" fill="none"/>`).join(''));
    s += P('ot', Object.entries(Tt).map(([k, [d, c]]) => `<path id="vv-${k}" d="${d}" stroke="${c}" stroke-width="3" fill="none"/>`).join(''));
    s += P('chiasm', `<ellipse cx="450" cy="291" rx="22" ry="9" fill="#fff" fill-opacity=".01" stroke="#555" stroke-dasharray="2 3"/>`);
    s += P('pret', `<path id="vv-b1" d="M392 340C410 360 425 375 440 385" stroke="${R}" stroke-width="1.5" fill="none"/><path id="vv-b2" d="M508 340C490 360 475 375 460 385" stroke="${B}" stroke-width="1.5" fill="none"/><circle cx="440" cy="385" r="6" fill="#fff3bf" stroke="#a69400"/><circle cx="460" cy="385" r="6" fill="#fff3bf" stroke="#a69400"/>`);
    s += P('sc', `<path id="vv-b3" d="M378 352C400 390 420 412 438 425" stroke="${R}" stroke-width="1.5" fill="none"/><path id="vv-b4" d="M522 352C500 390 480 412 462 425" stroke="${B}" stroke-width="1.5" fill="none"/><circle cx="438" cy="427" r="8" fill="#e9fac8" stroke="#5c940d"/><circle cx="462" cy="427" r="8" fill="#e9fac8" stroke="#5c940d"/>`);
    s += P('lgn', `${[340, 560].map((x, i) => `<ellipse cx="${x}" cy="402" rx="24" ry="14" fill="${i ? '#d0ebff' : '#ffe3e3'}" stroke="${i ? B : R}"/>${[-8, -4, 0, 4, 8].map(d => `<path d="M${x - 18} ${402 + d}H${x + 18}" stroke="${i ? B : R}" stroke-width=".5" opacity=".6"/>`).join('')}`).join('')}`);
    s += P('rad', `<path id="vv-r1" d="M342 416C334 470 344 520 400 560" stroke="${R}" stroke-width="3" fill="none"/><path id="vv-r2" d="M558 416C566 470 556 520 500 560" stroke="${B}" stroke-width="3" fill="none"/>`);
    s += P('meyer', `<path d="M330 414C270 430 262 500 396 556" stroke="${R}" stroke-width="2" stroke-dasharray="6 4" fill="none"/><path d="M570 414C630 430 638 500 504 556" stroke="${B}" stroke-width="2" stroke-dasharray="6 4" fill="none"/>`);
    s += P('v1', `<ellipse cx="410" cy="568" rx="34" ry="17" fill="#ffe3e3" stroke="${R}"/><ellipse cx="490" cy="568" rx="34" ry="17" fill="#d0ebff" stroke="${B}"/>`);
    s += L('temp', 352, 212, 250, 205, 'Emiretina\ntemporale', 'end');
    s += L('nasal', 404, 214, 450, 236, 'Emiretine nasali', 'middle');
    s += L('on', 420, 272, 280, 280, 'Nervo ottico', 'end');
    s += L('chiasm', 472, 291, 640, 290, 'Chiasma ottico');
    s += L('ot', 520, 360, 640, 330, 'Tratto ottico');
    s += L('pret', 466, 385, 640, 365, 'Area pretettale');
    s += L('lgn', 584, 402, 690, 402, 'Corpo genicolato\nlaterale (talamo)');
    s += L('sc', 470, 427, 640, 440, 'Collicolo superiore');
    s += L('rad', 562, 480, 690, 490, 'Radiazione ottica');
    s += L('meyer', 274, 470, 200, 470, 'Ansa di Meyer\n(lobo temporale)', 'end');
    s += L('v1', 520, 575, 640, 590, 'Corteccia visiva primaria (V1)');
    return s;
  },
  parts: {
    campoS: ['Emicampo visivo sinistro', 'Cade sulle emiretine di destra (nasale dell\'occhio sinistro, temporale del destro) e arriva all\'emisfero destro.'],
    campoD: ['Emicampo visivo destro', 'Cade sulle emiretine di sinistra e arriva all\'emisfero sinistro. Al centro c\'è la zona binoculare; ai lati due mezzelune monoculari.'],
    temp: ['Emiretine temporali', 'Le fibre restano dallo stesso lato nel chiasma.'],
    nasal: ['Emiretine nasali', 'Le fibre incrociano nel chiasma verso il tratto opposto.'],
    on: ['Nervo ottico', 'Assoni delle cellule gangliari di un occhio. Lesione: cecità di quell\'occhio.'],
    chiasm: ['Chiasma ottico', 'Incrocio parziale: passano dall\'altra parte solo le fibre nasali. Una lesione centrale (adenoma dell\'ipofisi) dà emianopsia bitemporale.'],
    ot: ['Tratto ottico', 'Porta l\'intero emicampo controlaterale da entrambi gli occhi. Lesione: emianopsia omonima controlaterale.'],
    pret: ['Area pretettale', 'Riflesso pupillare alla luce: pretetto → nucleo di Edinger-Westphal (bilaterale) → III nervo → ganglio ciliare → muscolo sfintere della pupilla. Per questo la luce in un occhio stringe entrambe le pupille (riflesso consensuale).'],
    sc: ['Collicolo superiore', 'Mappa visiva del mesencefalo che orienta occhi e testa verso gli stimoli (saccadi).'],
    lgn: ['Corpo genicolato laterale', 'Sei strati: 1–2 magnocellulari (cellule M: movimento, contrasto basso, niente colore), 3–6 parvocellulari (cellule P: colore e dettaglio), più strati koniocellulari. Strati 1, 4, 6 dall\'occhio controlaterale; 2, 3, 5 dall\'ipsilaterale. Campi recettivi centro-periferia come in retina. Una lesione degli strati P toglie la visione dei colori.'],
    rad: ['Radiazione ottica', 'Dal corpo genicolato laterale alla corteccia occipitale attraverso il lobo parietale (campo inferiore).'],
    meyer: ['Ansa di Meyer', 'Parte della radiazione che gira nel lobo temporale e porta il quadrante visivo superiore: una lesione temporale dà quadrantanopsia superiore («torta nel cielo»).'],
    v1: ['Corteccia visiva primaria (V1)', 'Area 17 di Brodmann, attorno alla scissura calcarina. Mappa retinotopica in cui la fovea occupa moltissimo spazio; neuroni sensibili all\'orientamento (Hubel e Wiesel), colonne di dominanza oculare. Una lesione dà emianopsia omonima con risparmio maculare.']
  },
  passi: [
    { testo: 'Ogni emicampo visivo cade sulle emiretine opposte: il campo destro (rosso) sull\'emiretina temporale dell\'occhio sinistro e sull\'emiretina nasale dell\'occhio destro.', parts: ['campoD', 'campoS', 'temp', 'nasal'] },
    { testo: 'Gli assoni delle cellule gangliari formano i nervi ottici, con oltre un milione di fibre ciascuno.', parts: ['on'], pulse: ['vv-n1', 'vv-n2', 'vv-n3', 'vv-n4'] },
    { testo: 'Nel chiasma incrociano solo le fibre nasali: ogni tratto ottico porta così l\'emicampo opposto, da entrambi gli occhi.', parts: ['chiasm', 'ot'], pulse: ['vv-t1', 'vv-t2', 'vv-t3', 'vv-t4'] },
    { testo: 'Rami collaterali: all\'area pretettale per il riflesso pupillare (diretto e consensuale) e al collicolo superiore per i movimenti degli occhi. Altre fibre (gangliari con melanopsina) vanno al nucleo soprachiasmatico.', parts: ['pret', 'sc'], pulse: ['vv-b1', 'vv-b2', 'vv-b3', 'vv-b4'] },
    { testo: 'Il corpo genicolato laterale ha sei strati: 1–2 magnocellulari (movimento), 3–6 parvocellulari (colore e dettaglio). Gli occhi restano separati: 1, 4, 6 controlaterale; 2, 3, 5 ipsilaterale.', parts: ['lgn'] },
    { testo: 'La radiazione ottica arriva a V1 attorno alla scissura calcarina; la parte che porta il campo superiore passa nel lobo temporale (ansa di Meyer).', parts: ['rad', 'meyer', 'v1'], pulse: ['vv-r1', 'vv-r2'] },
    { testo: 'Lesioni: nervo ottico → cecità monoculare; chiasma → emianopsia bitemporale; tratto o radiazione → emianopsia omonima controlaterale; ansa di Meyer → quadrantanopsia superiore; V1 → emianopsia omonima con risparmio maculare.', parts: ['on', 'chiasm', 'ot', 'meyer', 'v1'] }
  ]
};

/* ---------- OLFATTO 1: epitelio, bulbo e vie centrali ---------- */
F.olfatto = {
  titolo: 'Olfatto: epitelio, bulbo olfattivo e vie centrali', gruppo: 'Olfatto', w: 900, h: 560, corso: 'nb',
  didascalia: '(A) Epitelio olfattivo e bulbo. Ogni neurone sensoriale esprime un solo recettore (qui tre colori) e tutti i neuroni con lo stesso recettore convergono su uno o due glomeruli. Nel glomerulo contattano i dendriti delle cellule mitrali e a pennacchio; cellule periglomerulari e granulari fanno inibizione laterale. (B) Il tratto olfattivo raggiunge direttamente la corteccia olfattiva senza passare dal talamo; da lì l\'informazione va ad amigdala, corteccia entorinale e ippocampo, e attraverso il talamo alla corteccia orbitofrontale.',
  svg() {
    const col = ['#e03131', '#1c7ed6', '#2f9e44'];
    let s = arrowDefs + T(20, 34, 'A', 'start', 'pan') + T(640, 34, 'B', 'start', 'pan');
    s += P('muco', `<rect x="40" y="470" width="470" height="26" fill="#e3f2fd" stroke="#90caf9"/>`);
    s += P('epit', `<rect x="40" y="380" width="470" height="90" fill="${C.tis2}" stroke="${C.out}"/>`);
    s += P('lam', `<rect x="40" y="352" width="470" height="28" fill="${C.bone}" stroke="${C.boneo}"/>${[90, 170, 250, 330, 410, 470].map(x => `<rect x="${x}" y="352" width="12" height="28" fill="#fff" stroke="${C.boneo}"/>`).join('')}`);
    s += P('sost', [60, 120, 180, 240, 300, 360, 420, 480].map(x => `<rect x="${x - 7}" y="384" width="14" height="84" rx="5" fill="#fdf3e4" stroke="#c9a77c"/>`).join(''));
    s += P('basal', [80, 200, 320, 440].map(x => `<ellipse cx="${x}" cy="386" rx="11" ry="5" fill="#e9d8fd" stroke="#7048e8"/>`).join(''));
    const orn = [[90, 0], [150, 1], [210, 2], [270, 0], [330, 1], [390, 2], [450, 0], [130, 2], [370, 0]];
    const tgt = [140, 270, 400];
    let o = '';
    orn.forEach(([x, c], i) => {
      const cy = 430 + (i % 2) * 10, cc = col[c];
      o += `<path d="M${x} ${cy + 10}V470" stroke="${cc}" stroke-width="1.6"/>${[-10, -4, 4, 10].map(d => `<path d="M${x} 470L${x + d} 488" stroke="${cc}" stroke-width="1"/>`).join('')}<circle cx="${x}" cy="470" r="2.5" fill="${cc}"/>`;
      o += `<ellipse cx="${x}" cy="${cy}" rx="7" ry="10" fill="#fff" stroke="${cc}" stroke-width="1.6"/>`;
      o += `<path d="M${x} ${cy - 10}C${x} 360 ${tgt[c]} 330 ${tgt[c]} 300" stroke="${cc}" stroke-width="1.2" fill="none"/>`;
    });
    s += P('orn', o);
    s += `<path id="olf-p1" d="M270 440V360C270 340 270 320 270 300V262" fill="none"/>`;
    s += P('bulbo', `<path d="M40 330C40 120 510 120 510 330Z" fill="${C.tis}" stroke="${C.out}" stroke-width="1.3"/>`);
    s += P('glom', tgt.map((x, i) => `<circle cx="${x}" cy="290" r="24" fill="${col[i]}" fill-opacity=".14" stroke="${col[i]}" stroke-dasharray="3 2"/>`).join(''));
    s += P('mitr', tgt.map((x, i) => `<path d="M${x} 270V240" stroke="#5f3dc4" stroke-width="2"/>${[-12, -5, 4, 12].map(d => `<path d="M${x} 270L${x + d} 296" stroke="#5f3dc4" stroke-width="1"/>`).join('')}<path d="M${x - 10} 232L${x} 224L${x + 10} 232L${x + 6} 246H${x - 6}Z" fill="#d0bfff" stroke="#5f3dc4"/><path d="M${x - 10} 232C${x - 40} 228 ${x - 60} 230 ${x - 70} 236M${x + 10} 232C${x + 40} 228 ${x + 60} 230 ${x + 70} 236" stroke="#5f3dc4" fill="none"/><path d="M${x} 224V150" stroke="#5f3dc4" stroke-width="1.8"/>`).join('') + `<path d="M140 150C200 140 300 140 400 150" stroke="#5f3dc4" stroke-width="2" fill="none"/><path id="olf-p2" d="M270 262V150C360 140 470 140 540 140" stroke="#5f3dc4" stroke-width="2.4" fill="none" marker-end="url(#tvA)"/>`);
    s += P('peri', [205, 335].map(x => `<circle cx="${x}" cy="300" r="7" fill="#c3fae8" stroke="#0ca678"/><path d="M${x - 7} 298L${x - 30} 292M${x + 7} 298L${x + 30} 292" stroke="#0ca678"/>`).join(''));
    s += P('gran', [120, 200, 340, 420].map(x => `<circle cx="${x}" cy="196" r="7" fill="#fff3bf" stroke="#a69400"/><path d="M${x} 203V226" stroke="#a69400"/>`).join(''));
    s += L('muco', 500, 486, 530, 506, 'Muco', 'start');
    s += L('orn', 450, 432, 530, 450, 'Neuroni\nolfattivi', 'start');
    s += L('sost', 480, 404, 530, 410, 'Cellule di\nsostegno', 'start');
    s += L('basal', 440, 386, 530, 372, 'Cellule basali', 'start');
    s += L('lam', 490, 362, 530, 340, 'Lamina\ncribrosa', 'start');
    s += L('glom', 422, 284, 460, 280, 'Glomeruli', 'start');
    s += L('peri', 340, 306, 380, 336, 'Cellule\nperiglomerulari', 'start');
    s += L('mitr', 410, 236, 470, 230, 'Cellule mitrali', 'start');
    s += L('gran', 420, 190, 460, 196, 'Cellule granulari', 'start');
    s += L('bulbo', 90, 250, 50, 180, 'Bulbo\nolfattivo', 'middle');
    /* pannello B */
    s += `<rect x="640" y="50" width="250" height="490" rx="10" fill="#fffdf8" stroke="#bbb"/>`;
    const bx = (k, x, y, w, t, f = '#fff', st = '#999') => P(k, `<rect x="${x - w / 2}" y="${y - 18}" width="${w}" height="36" rx="8" fill="${f}" stroke="${st}"/>`) + LT(k, x, y, t, 'middle', 'sm');
    s += `<path d="M540 140H650" stroke="#5f3dc4" stroke-width="2.4" marker-end="url(#tvA)"/>`;
    s += bx('tratto', 710, 140, 110, 'Tratto\nolfattivo', '#efe9ff', '#7048e8');
    s += bx('piri', 830, 140, 110, 'Corteccia\npiriforme', '#ffe8cc', '#e8590c');
    s += bx('amyO', 710, 230, 110, 'Amigdala', '#ffe3e3', '#e03131');
    s += bx('ento', 830, 230, 110, 'Corteccia\nentorinale', '#e7f5ff', '#1c7ed6');
    s += bx('hypO', 710, 320, 110, 'Ipotalamo', '#f3d9fa', '#ae3ec9');
    s += bx('hipO', 830, 320, 110, 'Ippocampo', '#e7f5ff', '#1c7ed6');
    s += bx('mdt', 770, 410, 130, 'Talamo\ndorsomediale', '#f1f3f5', '#868e96');
    s += bx('ofc', 770, 490, 220, 'Corteccia orbitofrontale\n(percezione cosciente)', '#fff3bf', '#a69400');
    s += ['M765 140H772', 'M800 158L740 210', 'M835 158V210', 'M830 248V300', 'M710 248V300', 'M770 158V390', 'M770 428V470', 'M885 150C898 300 898 420 870 470', 'M676 194L698 210'].map(d => `<path d="${d}" stroke="#555" stroke-width="1.4" fill="none" marker-end="url(#tvA)"/>`).join('');
    s += P('aob', `<ellipse cx="668" cy="186" rx="16" ry="8" fill="#e6fcf5" stroke="#0ca678"/>${T(688, 190, 'AOB', 'start', 'sm')}`);
    return s;
  },
  parts: {
    muco: ['Muco', 'Prodotto dalle cellule di sostegno e dalle ghiandole di Bowman: scioglie gli odoranti e contiene proteine leganti gli odoranti (OBP) che li portano ai recettori.'],
    epit: ['Epitelio olfattivo', 'Neuroepitelio di pochi cm² nella parte alta della cavità nasale, con milioni di neuroni sensoriali.'],
    orn: ['Neuroni sensoriali olfattivi', 'Neuroni bipolari: un dendrite termina con una vescicola e 10–20 ciglia immerse nel muco, dove stanno i recettori; l\'assone amielinico attraversa la lamina cribrosa. Ognuno esprime un solo gene recettore su circa 350 nell\'uomo (~1000 nel topo). Vivono 30–60 giorni e vengono rimpiazzati.'],
    sost: ['Cellule di sostegno', 'Cellule simili alla glia: producono muco, isolano i neuroni, metabolizzano gli xenobiotici (citocromi P450). Esprimono ACE2: il bersaglio di SARS-CoV-2 nell\'anosmia da COVID.'],
    basal: ['Cellule basali', 'Staminali (orizzontali e globose) che rigenerano per tutta la vita i neuroni olfattivi: un raro caso di neurogenesi continua.'],
    lam: ['Lamina cribrosa dell\'etmoide', 'Osso forato attraversato dagli assoni (nervo olfattivo, I). Un trauma cranico può tranciarli: anosmia permanente.'],
    bulbo: ['Bulbo olfattivo', 'Prima stazione centrale, strati: nervo olfattivo, glomerulare, plessiforme esterno, cellule mitrali, granulare. Funziona da filtro e amplificatore del segnale.'],
    glom: ['Glomeruli', 'Circa 2000 sfere di neuropilo. Tutti i neuroni con lo stesso recettore convergono su uno o due glomeruli per lato: il bulbo ha una mappa dei recettori. Ogni odore attiva un insieme di glomeruli (codice combinatorio).'],
    mitr: ['Cellule mitrali e a pennacchio', 'Neuroni di proiezione glutammatergici: il dendrite primario entra in un solo glomerulo; i dendriti secondari corrono nello strato plessiforme esterno. Gli assoni formano il tratto olfattivo laterale.'],
    peri: ['Cellule periglomerulari', 'Interneuroni GABAergici e dopaminergici attorno ai glomeruli: sinapsi dendrodendritiche inibitorie con le mitrali, anche dei glomeruli vicini.'],
    gran: ['Cellule granulari', 'Interneuroni GABAergici senza assone: sinapsi dendrodendritiche reciproche con i dendriti secondari delle mitrali. Fanno inibizione laterale e affinano il contrasto tra odori. Ricevono nuovi neuroni dalla zona subventricolare (flusso migratorio rostrale).'],
    tratto: ['Tratto olfattivo laterale', 'Assoni delle cellule mitrali e a pennacchio.'],
    piri: ['Corteccia piriforme', 'Corteccia olfattiva primaria (paleocorteccia a tre strati). Ci arriva l\'olfatto direttamente, senza passare dal talamo: l\'unico senso che lo fa. Insieme a nucleo olfattivo anteriore e tubercolo olfattivo.'],
    amyO: ['Amigdala', 'Valore emotivo degli odori; l\'amigdala mediale riceve anche i feromoni dal bulbo accessorio.'],
    ento: ['Corteccia entorinale', 'Porta di ingresso all\'ippocampo: per questo gli odori evocano ricordi così vividi.'],
    hipO: ['Ippocampo', 'Memoria episodica associata agli odori.'],
    mdt: ['Talamo dorsomediale', 'Stazione della via indiretta verso la corteccia orbitofrontale.'],
    ofc: ['Corteccia orbitofrontale', 'Discriminazione e percezione cosciente degli odori; integra olfatto e gusto (sapore).'],
    hypO: ['Ipotalamo', 'Risposte autonome e comportamentali a odori e feromoni (cibo, riproduzione).'],
    aob: ['Bulbo olfattivo accessorio', 'Riceve dall\'organo vomeronasale (recettori V1R, V2R, canale TRPC2) e proietta all\'amigdala mediale: feromoni e comportamento sessuale, soprattutto negli animali.']
  },
  passi: [
    { testo: 'Gli odoranti si sciolgono nel muco e raggiungono le ciglia dei neuroni sensoriali olfattivi, neuroni bipolari sostenuti dalle cellule di sostegno e rinnovati dalle cellule basali.', parts: ['muco', 'orn', 'sost', 'basal'] },
    { testo: 'Ogni neurone esprime un solo recettore su circa 350. Gli assoni attraversano la lamina cribrosa e tutti quelli con lo stesso recettore convergono sullo stesso glomerulo.', parts: ['orn', 'lam', 'glom'], pulse: ['olf-p1'] },
    { testo: 'Nel glomerulo contattano le cellule mitrali e a pennacchio. Cellule periglomerulari e granulari fanno inibizione laterale e rendono più netta la differenza tra odori simili.', parts: ['glom', 'mitr', 'peri', 'gran'] },
    { testo: 'Gli assoni delle mitrali formano il tratto olfattivo e arrivano direttamente alla corteccia piriforme: l\'olfatto è l\'unico senso che non passa prima dal talamo.', parts: ['mitr', 'tratto', 'piri'], pulse: ['olf-p2'] },
    { testo: 'Dalla corteccia olfattiva: amigdala (emozioni), corteccia entorinale e ippocampo (ricordi), ipotalamo (risposte autonome); attraverso il talamo dorsomediale alla corteccia orbitofrontale (percezione cosciente).', parts: ['amyO', 'ento', 'hipO', 'mdt', 'ofc', 'hypO'] },
    { testo: 'Il bulbo accessorio riceve dall\'organo vomeronasale e manda all\'amigdala i segnali dei feromoni. Clinica: anosmia (totale) e iposmia (ridotta), da infezioni, traumi (lamina cribrosa) o neurodegenerazione: l\'iposmia è un segno precoce di Parkinson e Alzheimer.', parts: ['aob', 'amyO', 'lam'] }
  ]
};

/* ---------- OLFATTO 2: trasduzione nel ciglio ---------- */
F.olfmol = {
  titolo: 'La trasduzione olfattiva nel ciglio', gruppo: 'Olfatto', w: 900, h: 520, corso: 'nb',
  didascalia: 'Membrana di un ciglio olfattivo. L\'odorante lega il recettore (GPCR a 7 eliche), che attiva la proteina Golf; la Gαolf stimola l\'adenilato ciclasi III e il cAMP apre i canali CNG. Entrano Na⁺ e Ca²⁺; il Ca²⁺ apre il canale del cloro ANO2 e, poiché nel ciglio il Cl⁻ è alto, il Cl⁻ esce e amplifica la depolarizzazione. Il Ca²⁺ con la calmodulina chiude poi la risposta (adattamento).',
  svg() {
    let s = arrowDefs;
    const y = 220;
    s += T(30, 40, 'Muco (esterno)', 'start', 'pan') + T(30, 480, 'Citoplasma del ciglio', 'start', 'pan');
    s += `<rect x="20" y="${y}" width="860" height="60" fill="#f3d9fa" stroke="#cc5de8"/>`;
    for (let x = 24; x < 880; x += 9) s += `<circle cx="${x}" cy="${y + 4}" r="3.2" fill="#e599f7"/><circle cx="${x}" cy="${y + 56}" r="3.2" fill="#e599f7"/>`;
    s += P('odor', `<g transform="translate(120 120)"><path d="M0 0l10 -6l10 6v12l-10 6l-10 -6z" fill="#ffd43b" stroke="#e67700"/><path d="M20 6h14" stroke="#e67700" stroke-width="2"/><circle cx="38" cy="6" r="4" fill="#ff922b"/></g>`);
    s += P('obp', `<ellipse cx="80" cy="150" rx="24" ry="14" fill="#fff9db" stroke="#e67700"/>${T(80, 154, 'OBP', 'middle', 'hn')}`);
    let r = ''; for (let j = 0; j < 7; j++) r += hx(140 + j * 10, y - 6, 9, 72, '#91a7ff', '#3b5bdb');
    s += P('or', r);
    s += P('golf', `<ellipse cx="250" cy="${y + 96}" rx="26" ry="15" fill="#e64980" stroke="#a61e4d"/>${T(250, y + 100, 'Gαolf', 'middle', 'hn')}<ellipse cx="290" cy="${y + 90}" rx="15" ry="11" fill="#fcc2d7" stroke="#a61e4d"/>${T(290, y + 94, 'βγ', 'middle', 'hn')}`);
    let ac = ''; for (let j = 0; j < 6; j++) ac += hx(360 + j * 9, y - 4, 8, 68, '#ffe066', '#a69400');
    s += P('ac', ac + `<ellipse cx="383" cy="${y + 92}" rx="36" ry="16" fill="#ffe066" stroke="#a69400"/>${T(383, y + 96, 'AC III', 'middle', 'hn')}`);
    const cm = [[430, 330], [470, 350], [510, 326], [455, 372], [520, 362]];
    s += P('camp', cm.map(([x, yy]) => `<path d="M${x - 7} ${yy}l3.5 -6h7l3.5 6l-3.5 6h-7z" fill="#ffa94d" stroke="#d9480f"/>`).join('') + T(486, 400, 'cAMP', 'middle', 'sm'));
    s += `<path d="M406 ${y + 96}C430 320 440 324 446 328" stroke="#2f9e44" stroke-width="1.4" fill="none" marker-end="url(#tvA)"/>${T(400, y + 128, 'ATP →', 'end', 'sm')}`;
    s += P('cng', `${hx(588, y - 8, 16, 76, C.grn, C.grno)}${hx(608, y - 8, 16, 76, C.grn, C.grno)}${T(578, y - 14, 'CNG', 'end', 'hn')}`);
    s += `<g class="flowin">${arr(598, 150, 598, 205, '#1971c2', 2.4)}${T(612, 170, 'Na⁺, Ca²⁺', 'start', 'tt')}</g>`;
    s += `<path d="M524 350C560 340 580 320 592 296" stroke="#d9480f" stroke-width="1.4" stroke-dasharray="4 3" fill="none" marker-end="url(#tvA)"/>`;
    s += P('ca', [[620, 320], [640, 340], [660, 316]].map(([x, yy]) => `<circle cx="${x}" cy="${yy}" r="5" fill="#74c0fc" stroke="#1864ab"/>`).join('') + T(640, 370, 'Ca²⁺', 'middle', 'sm'));
    s += P('ano', `${hx(728, y - 8, 16, 76, '#99e9f2', '#0b7285')}${hx(748, y - 8, 16, 76, '#99e9f2', '#0b7285')}${T(718, y - 14, 'ANO2', 'end', 'hn')}`);
    s += `<path d="M670 326C700 320 716 306 728 296" stroke="#1864ab" stroke-width="1.4" fill="none" marker-end="url(#tvA)"/>`;
    s += `${arr(738, 300, 738, 160, '#0b7285', 2.4)}${T(752, 176, 'Cl⁻ esce', 'start', 'tt')}`;
    s += P('cam', `<ellipse cx="560" cy="420" rx="40" ry="15" fill="#d3f9d8" stroke="#2b8a3e"/>${T(560, 424, 'Ca²⁺-CaM', 'middle', 'hn')}`) + `<path d="M560 404C580 360 590 330 594 300" stroke="#e03131" stroke-width="1.4" fill="none" marker-end="url(#tvT)"/>`;
    s += P('pde1', `<ellipse cx="440" cy="440" rx="36" ry="14" fill="#69db7c" stroke="#2b8a3e"/>${T(440, 444, 'PDE1C', 'middle', 'hn')}`) + `<path d="M454 426L470 384" stroke="#e03131" stroke-width="1.4" marker-end="url(#tvA)"/>`;
    s += P('grk', `<ellipse cx="170" cy="400" rx="44" ry="14" fill="#d8f5a2" stroke="#5c940d"/>${T(170, 404, 'GRK3, arrestina', 'middle', 'hn')}`) + `<path d="M170 386V296" stroke="#e03131" stroke-width="1.4" marker-end="url(#tvT)"/>`;
    s += P('ncx', `${hx(830, y - 4, 14, 68, '#ffc9c9', '#c92a2a')}${T(842, y - 14, 'NCKX4', 'start', 'hn')}`) + `${arr(830, 300, 830, 200, '#1864ab', 1.6)}`;
    s += `<path id="om-p" d="M132 132L160 214L170 300L250 316L383 312L450 330L598 300L640 330L738 300L738 160" fill="none"/>`;
    s += arr(180, 290, 226, 306, '#2f9e44', 1.8) + arr(276, 312, 344, 314, '#2f9e44', 1.8);
    s += L('odor', 130, 118, 160, 80, 'Odorante', 'start');
    s += L('or', 170, 214, 200, 140, 'Recettore olfattivo (GPCR)', 'start');
    s += L('obp', 60, 162, 40, 196, 'Proteina legante', 'start');
    return s;
  },
  parts: {
    odor: ['Odorante', 'Molecola piccola e volatile. Un odorante attiva più recettori e un recettore riconosce più odoranti: l\'odore è codificato dalla combinazione di recettori attivati.'],
    obp: ['Proteine leganti gli odoranti (OBP)', 'Lipocaline del muco che trasportano gli odoranti idrofobici verso i recettori.'],
    or: ['Recettore olfattivo', 'GPCR di classe A, la famiglia genica più grande dei mammiferi (circa 350 geni funzionanti nell\'uomo, Buck e Axel, Nobel 2004). Ogni neurone ne esprime uno solo, con scelta monoallelica.'],
    golf: ['Proteina Golf', 'Gαolf (gene GNAL) attivata dal recettore scambia GDP con GTP e stimola l\'adenilato ciclasi.'],
    ac: ['Adenilato ciclasi III', 'Converte ATP in cAMP nelle ciglia: forte amplificazione. Topi senza ACIII sono anosmici.'],
    camp: ['cAMP', 'Secondo messaggero che apre i canali CNG.'],
    cng: ['Canale CNG olfattivo', 'CNGA2/CNGA4/CNGB1b: aperto dal cAMP, lascia entrare Na⁺ e Ca²⁺ e dà la prima depolarizzazione.'],
    ca: ['Ca²⁺', 'Entra dal CNG e fa due cose opposte: apre ANO2 (amplifica) e, legato alla calmodulina, spegne la risposta.'],
    ano: ['Canale del cloro ANO2 (TMEM16B)', 'Attivato dal Ca²⁺. Il ciglio accumula Cl⁻ (cotrasportatore NKCC1), quindi il Cl⁻ esce e depolarizza ancora: fino all\'80% della corrente del recettore.'],
    cam: ['Ca²⁺-calmodulina', 'Riduce l\'affinità del CNG per il cAMP: adattamento rapido a un odore continuo.'],
    pde1: ['Fosfodiesterasi PDE1C', 'Attivata da Ca²⁺-calmodulina, degrada il cAMP.'],
    grk: ['GRK3 e arrestina', 'Fosforilano e bloccano il recettore attivo: desensibilizzazione.'],
    ncx: ['Scambiatore NCKX4', 'Porta fuori il Ca²⁺ e chiude la risposta; senza di lui l\'adattamento si altera.']
  },
  passi: [
    { testo: 'L\'odorante, sciolto nel muco e a volte portato da una proteina legante, raggiunge il recettore olfattivo sulla membrana del ciglio.', parts: ['odor', 'obp', 'or'] },
    { testo: 'Il recettore attiva la proteina Golf; la Gαolf stimola l\'adenilato ciclasi III, che produce cAMP.', parts: ['or', 'golf', 'ac', 'camp'], pulse: ['om-p'] },
    { testo: 'Il cAMP apre i canali CNG: entrano Na⁺ e Ca²⁺ e il ciglio si depolarizza.', parts: ['camp', 'cng', 'ca'] },
    { testo: 'Il Ca²⁺ apre il canale ANO2. Il ciglio ha molto Cl⁻ interno, quindi il Cl⁻ esce e amplifica la depolarizzazione: il potenziale di recettore genera potenziali d\'azione nell\'assone.', parts: ['ca', 'ano'] },
    { testo: 'Spegnimento e adattamento: Ca²⁺-calmodulina riduce la sensibilità del CNG al cAMP, PDE1C degrada il cAMP, GRK3 e arrestina bloccano il recettore, NCKX4 porta fuori il Ca²⁺.', parts: ['cam', 'pde1', 'grk', 'ncx'] }
  ]
};

/* ---------- GUSTO 1: lingua, bottone gustativo, via gustativa ---------- */
F.gusto = {
  titolo: 'Gusto: lingua, bottone gustativo e via centrale', gruppo: 'Gusto', w: 900, h: 560, corso: 'nb',
  didascalia: '(A) Lingua con i tre tipi di papille gustative: fungiformi davanti (nervo faciale, VII, corda del timpano), foliate ai lati e circumvallate dietro (glossofaringeo, IX); epiglottide e faringe (vago, X). (B) Bottone gustativo: 50–100 cellule di tipo I, II e III attorno al poro gustativo, rinnovate dalle cellule basali ogni 1–2 settimane. (C) Le fibre arrivano alla parte rostrale del nucleo del tratto solitario, poi al nucleo ventrale posteriore mediale del talamo e alla corteccia gustativa (insula e opercolo frontale).',
  svg() {
    let s = arrowDefs + T(20, 34, 'A', 'start', 'pan') + T(310, 34, 'B', 'start', 'pan') + T(664, 34, 'C', 'start', 'pan');
    s += '<g transform="translate(10 40) scale(0.7)">';
    s += P('lingua', `<path d="M60 90C60 60 240 60 240 90L236 360C230 470 70 470 64 360Z" fill="#f4a6a6" stroke="#b5463b" stroke-width="1.4"/><path d="M150 100V430" stroke="#c9564a" stroke-dasharray="4 4"/>`);
    s += P('epig', `<path d="M110 72C110 40 190 40 190 72Z" fill="#f8c9c0" stroke="#b5463b"/>`);
    s += P('circ', [[100, 120], [125, 104], [150, 98], [175, 104], [200, 120]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="#fff0f0" stroke="#a61e4d" stroke-width="1.6"/><circle cx="${x}" cy="${y}" r="4" fill="#f783ac"/>`).join(''));
    s += P('fol', `${[160, 176, 192, 208].map(y => `<path d="M64 ${y}h14M222 ${y}h14" stroke="#a61e4d" stroke-width="2"/>`).join('')}`);
    let fu = ''; for (let i = 0; i < 28; i++) { const r = Math.floor(i / 7), x = 92 + (i % 7) * 19 + (r % 2) * 9 + ((i * 7) % 5), y = 250 + r * 42 + ((i * 5) % 11); fu += `<circle cx="${x}" cy="${y}" r="4" fill="#ffdeeb" stroke="#d6336c"/>`; }
    s += P('fung', fu);
    s += '</g>';
    s += L('epig', 140, 82, 190, 66, 'Epiglottide (X)', 'start');
    s += L('circ', 150, 124, 190, 112, 'Circumvallate\n(IX)', 'start');
    s += L('fol', 175, 169, 190, 172, 'Foliate (IX)', 'start');
    s += L('fung', 150, 271, 190, 280, 'Fungiformi\n(VII)', 'start');
    /* B: bottone gustativo */
    s += '<g transform="translate(70 30) scale(0.8)">' + `<rect x="300" y="50" width="300" height="410" fill="${C.tis2}" stroke="${C.out}"/>`;
    s += P('poro', `<path d="M430 60C440 80 460 80 470 60" stroke="${C.out}" stroke-width="2" fill="#fff"/>`);
    s += P('saliva', `<rect x="300" y="44" width="300" height="12" fill="#e3f2fd"/>`);
    s += `<path d="M370 440C340 300 380 120 440 80H460C520 120 560 300 530 440Z" fill="#fff4e6" stroke="#d9480f" stroke-width="1.4"/>`;
    const cell = (k, x, w, f, st) => P(k, `<path d="M${x} 430C${x - w} 300 ${x - w / 2} 140 ${x + (450 - x) * 0.9} 84" stroke="${st}" stroke-width="${w}" stroke-linecap="round" fill="none" opacity=".9"/><path d="M${x} 430C${x - w} 300 ${x - w / 2} 140 ${x + (450 - x) * 0.9} 84" stroke="${f}" stroke-width="${w - 3}" stroke-linecap="round" fill="none"/>`);
    s += cell('t1', 392, 14, '#e9ecef', '#868e96') + cell('t1', 508, 14, '#e9ecef', '#868e96');
    s += cell('t2', 420, 16, '#d0ebff', '#1c7ed6') + cell('t2', 478, 16, '#d0ebff', '#1c7ed6');
    s += cell('t3', 450, 16, '#ffe8cc', '#e8590c');
    s += P('bas', `<ellipse cx="410" cy="440" rx="12" ry="7" fill="#e5dbff" stroke="#7048e8"/><ellipse cx="496" cy="440" rx="12" ry="7" fill="#e5dbff" stroke="#7048e8"/>`);
    s += P('aff', `<path d="M380 500C410 470 430 450 440 380M520 500C490 470 470 440 466 380M450 500V420" stroke="#f08c00" stroke-width="2.4" fill="none"/>`);
    s += '</g>' + `<path id="gu-p" d="M430 86V430C520 440 600 470 672 470" fill="none"/>`;
    s += L('poro', 440, 83, 560, 72, 'Poro gustativo', 'start');
    s += L('t1', 476, 238, 560, 244, 'Tipo I\n(sostegno)', 'start');
    s += L('t2', 456, 190, 560, 180, 'Tipo II (dolce,\namaro, umami)', 'start');
    s += L('t3', 435, 270, 560, 300, 'Tipo III\n(acido)', 'start');
    s += L('bas', 468, 387, 560, 380, 'Cellule\nbasali', 'start');
    s += L('aff', 376, 427, 400, 470, 'Fibre afferenti', 'middle');
    /* C: via centrale */
    s += `<rect x="660" y="50" width="230" height="490" rx="10" fill="#fffdf8" stroke="#bbb"/>`;
    const bx = (k, x, y, w, t, f, st) => P(k, `<rect x="${x - w / 2}" y="${y - 18}" width="${w}" height="36" rx="8" fill="${f}" stroke="${st}"/>`) + LT(k, x, y, t, 'middle', 'sm');
    s += bx('nervi', 775, 470, 200, 'Nervi VII, IX, X', '#fff4e6', '#f08c00');
    s += bx('nts', 775, 380, 200, 'Nucleo del tratto solitario\n(parte rostrale, bulbo)', '#e7f5ff', '#1c7ed6');
    s += bx('vpm', 775, 280, 200, 'Talamo: nucleo ventrale\nposteriore mediale (VPM)', '#f1f3f5', '#868e96');
    s += bx('ins', 775, 180, 200, 'Corteccia gustativa primaria\n(insula, opercolo frontale)', '#ffe8cc', '#e8590c');
    s += bx('ofcG', 775, 90, 200, 'Corteccia orbitofrontale\n(sapore = gusto + olfatto)', '#fff3bf', '#a69400');
    s += ['M775 452V402', 'M775 358V302', 'M775 258V202', 'M775 162V112', 'M715 362V352'].map(d => `<path d="${d}" stroke="#555" stroke-width="1.6" marker-end="url(#tvA)"/>`).join('');
    s += bx('hypG', 715, 330, 80, 'Ipotalamo,\namigdala', '#f3d9fa', '#ae3ec9');
    return s;
  },
  parts: {
    lingua: ['Lingua', 'Tutte le zone sentono tutti i gusti: la «mappa della lingua» è un mito. Cambiano solo nervi e tipi di papille.'],
    epig: ['Epiglottide e faringe', 'Bottoni gustativi innervati dal vago (X).'],
    circ: ['Papille circumvallate', 'Da 8 a 12 a V sul fondo della lingua, ognuna con centinaia di bottoni nei solchi: glossofaringeo (IX).'],
    fol: ['Papille foliate', 'Pieghe sui bordi posteriori: glossofaringeo (IX) e in parte corda del timpano.'],
    fung: ['Papille fungiformi', 'Due terzi anteriori, pochi bottoni ciascuna: corda del timpano (nervo faciale, VII), che passa nell\'orecchio medio.'],
    saliva: ['Saliva', 'Scioglie le sostanze sapide e le porta al poro.'],
    poro: ['Poro gustativo', 'Apertura dove i microvilli delle cellule gustative toccano la saliva.'],
    t1: ['Cellule di tipo I', 'Simili alla glia: le più numerose. Degradano l\'ATP (NTPDase2) e ricaptano il glutammato; forse mediano parte del salato.'],
    t2: ['Cellule di tipo II (recettrici)', 'Hanno i GPCR del dolce (T1R2+T1R3), dell\'umami (T1R1+T1R3) e dell\'amaro (T2R, circa 30). Non hanno sinapsi classiche: liberano ATP attraverso il canale CALHM1/3.'],
    t3: ['Cellule di tipo III (presinaptiche)', 'Rilevano l\'acido con il canale protonico OTOP1; hanno sinapsi vere e liberano serotonina e GABA.'],
    bas: ['Cellule basali', 'Staminali che rinnovano di continuo le cellule gustative (emivita media 8–12 giorni; le cellule di tipo III circa 22).'],
    aff: ['Fibre afferenti', 'Ogni fibra contatta più cellule e ogni cellula più fibre. Le fibre rispondono a più gusti ma con preferenze diverse (risposte della corda del timpano a NaCl, HCl, saccarosio).'],
    nervi: ['Nervi cranici VII, IX, X', 'Corda del timpano (VII) per i due terzi anteriori; glossofaringeo (IX) per il terzo posteriore; vago (X) per epiglottide e faringe.'],
    nts: ['Nucleo del tratto solitario', 'Prima sinapsi centrale, nel bulbo: la parte rostrale è gustativa, la caudale riceve i visceri. Collega gusto e riflessi (salivazione, deglutizione, vomito).'],
    vpm: ['Talamo (VPM)', 'Parte parvocellulare del nucleo ventrale posteriore mediale: il secondo neurone arriva qui (via ipsilaterale).'],
    ins: ['Corteccia gustativa primaria', 'Insula anteriore e opercolo frontale: qualità, intensità e piacevolezza del gusto.'],
    ofcG: ['Corteccia orbitofrontale', 'Unisce gusto, olfatto e consistenza nel sapore; il valore cala con la sazietà (sazietà sensoriale specifica).'],
    hypG: ['Ipotalamo e amigdala', 'Valore e motivazione legati al cibo.']
  },
  passi: [
    { testo: 'Le sostanze sciolte nella saliva vengono riconosciute nei bottoni gustativi delle papille: fungiformi davanti, foliate ai lati, circumvallate dietro; anche epiglottide e faringe.', parts: ['lingua', 'fung', 'fol', 'circ', 'epig'] },
    { testo: 'Il bottone gustativo ha 50–100 cellule attorno al poro. Tipo I di sostegno; tipo II per dolce, amaro e umami (GPCR); tipo III per l\'acido, con vere sinapsi. Le cellule basali le rinnovano.', parts: ['poro', 't1', 't2', 't3', 'bas'] },
    { testo: 'Cinque gusti di base: dolce, salato, acido, amaro e umami (glutammato). Ogni gusto ha un suo meccanismo di trasduzione (vedi la tavola molecolare).', parts: ['t2', 't3'] },
    { testo: 'Le fibre afferenti portano il segnale attraverso i nervi VII (corda del timpano), IX e X al nucleo del tratto solitario nel bulbo.', parts: ['aff', 'nervi', 'nts'], pulse: ['gu-p'] },
    { testo: 'Dal nucleo del tratto solitario al talamo (VPM) e poi alla corteccia gustativa primaria nell\'insula e nell\'opercolo frontale; la corteccia orbitofrontale unisce gusto e olfatto nel sapore.', parts: ['nts', 'vpm', 'ins', 'ofcG', 'hypG'] }
  ]
};

/* ---------- EQUILIBRIO 1: labirinto e riflesso vestibolo-oculare ---------- */
F.labirinto = {
  titolo: 'Il labirinto vestibolare e il riflesso vestibolo-oculare', gruppo: 'Equilibrio', w: 900, h: 560, corso: 'nb',
  didascalia: '(A) Labirinto membranoso pieno di endolinfa: tre canali semicircolari ortogonali, ognuno con un\'ampolla che contiene la cresta ampollare, e i due organi otolitici, utricolo e sacculo. Le fibre del ganglio vestibolare (di Scarpa) formano il nervo vestibolare, che con il cocleare forma l\'VIII nervo cranico. (B) Riflesso vestibolo-oculare orizzontale: girando la testa a sinistra, il canale orizzontale sinistro eccita il nucleo vestibolare mediale, che attiva il nucleo dell\'abducente opposto (retto laterale destro) e, attraverso il fascicolo longitudinale mediale, il nucleo oculomotore sinistro (retto mediale sinistro). Gli occhi ruotano a destra e l\'immagine resta ferma.',
  toggles: [['rot', 'Gira la testa']],
  svg() {
    let s = arrowDefs + T(20, 34, 'A', 'start', 'pan') + T(470, 34, 'B', 'start', 'pan');
    s += `<rect x="20" y="50" width="430" height="490" rx="10" fill="${C.bone}" opacity=".45"/>`;
    const can = (k, d, amp) => P(k, `<path d="${d}" stroke="${C.boneo}" stroke-width="16" fill="none" stroke-linecap="round"/><path d="${d}" stroke="#d0ebff" stroke-width="9" fill="none" stroke-linecap="round"/>${amp}`);
    s += can('cAnt', 'M210 280C170 180 190 90 260 90C320 90 330 170 300 230', `<ellipse cx="206" cy="262" rx="14" ry="18" fill="#a5d8ff" stroke="#1864ab"/>`);
    s += can('cPost', 'M300 230C350 180 420 210 410 280C400 350 330 360 300 320', `<ellipse cx="388" cy="214" rx="14" ry="18" fill="#a5d8ff" stroke="#1864ab"/>`);
    s += can('cLat', 'M222 300C180 330 190 400 250 400C300 400 320 360 300 330', `<ellipse cx="222" cy="306" rx="18" ry="13" fill="#a5d8ff" stroke="#1864ab"/>`);
    s += P('ampolla', `<ellipse cx="206" cy="262" rx="14" ry="18" fill="#74c0fc" stroke="#1864ab" stroke-width="1.6"/><ellipse cx="388" cy="214" rx="14" ry="18" fill="#74c0fc" stroke="#1864ab" stroke-width="1.6"/><ellipse cx="222" cy="306" rx="18" ry="13" fill="#74c0fc" stroke="#1864ab" stroke-width="1.6"/>`);
    s += P('utr', `<ellipse cx="270" cy="300" rx="34" ry="22" fill="#d3f9d8" stroke="#2b8a3e" stroke-width="1.6"/>`);
    s += P('sac', `<ellipse cx="262" cy="350" rx="24" ry="18" fill="#fff3bf" stroke="#a69400" stroke-width="1.6"/>`);
    s += P('coclea', `<path d="M240 370C200 400 180 450 220 480C260 510 310 480 300 440C292 410 260 410 254 440C250 460 270 466 276 452" stroke="${C.boneo}" stroke-width="14" fill="none" stroke-linecap="round"/><path d="M240 370C200 400 180 450 220 480C260 510 310 480 300 440C292 410 260 410 254 440C250 460 270 466 276 452" stroke="#ffe8cc" stroke-width="7" fill="none" stroke-linecap="round"/>`);
    s += P('scarpa', `<ellipse cx="150" cy="330" rx="22" ry="14" fill="#fff4e6" stroke="#e8590c"/>${[140, 150, 160].map(x => `<circle cx="${x}" cy="330" r="3" fill="#e8590c"/>`).join('')}<path d="M206 280L168 322M240 300L172 330M240 350L170 336" stroke="#e8590c" stroke-width="1.4"/>`);
    s += P('n8', `<path d="M128 332C100 336 70 340 40 344" stroke="#e8590c" stroke-width="5"/><path d="M200 470C150 440 100 380 40 352" stroke="#f08c00" stroke-width="3" fill="none"/>`);
    s += L('cAnt', 240, 92, 260, 66, 'Canale anteriore', 'start');
    s += LT('cPost', 362, 272, 'Canale\nposteriore', 'middle', 'sm');
    s += L('cLat', 250, 400, 330, 420, 'Canale laterale\n(orizzontale)', 'start');
    s += L('ampolla', 198, 252, 110, 200, 'Ampolle\n(creste)', 'middle');
    s += LT('utr', 270, 300, 'Utricolo', 'middle', 'sm');
    s += LT('sac', 262, 350, 'Sacculo', 'middle', 'sm');
    s += L('coclea', 296, 470, 340, 500, 'Coclea', 'start');
    s += L('scarpa', 146, 318, 90, 280, 'Ganglio\ndi Scarpa', 'middle');
    s += L('n8', 60, 342, 60, 400, 'VIII nervo', 'middle');
    /* B: VOR */
    s += `<rect x="470" y="50" width="420" height="490" rx="10" fill="#fffdf8" stroke="#bbb"/>`;
    const eye = (cx, k) => `<circle cx="${cx}" cy="110" r="32" fill="#fff" stroke="#555" stroke-width="1.4"/><g class="eyeball"><circle cx="${cx}" cy="96" r="12" fill="#4dabf7"/><circle cx="${cx}" cy="96" r="5" fill="#111"/></g>`;
    s += eye(600) + eye(760);
    s += T(600, 62, 'Occhio sinistro', 'middle', 'sm') + T(760, 62, 'Occhio destro', 'middle', 'sm');
    s += P('mr', `<rect x="626" y="100" width="26" height="14" rx="6" fill="#ffc9c9" stroke="#c92a2a"/>`);
    s += P('lr', `<rect x="790" y="100" width="26" height="14" rx="6" fill="#ffc9c9" stroke="#c92a2a"/>`);
    s += `<path d="M560 110H572M708 110H732" stroke="#c92a2a" stroke-width="3" opacity=".35"/>`;
    s += `<path d="M680 160V520" stroke="#adb5bd" stroke-dasharray="5 5"/>${T(684, 530, 'linea mediana', 'start', 'sm')}`;
    s += P('n3', `<circle cx="620" cy="200" r="16" fill="#e7f5ff" stroke="#1c7ed6"/>${T(620, 204, 'III', 'middle', 'hn')}`);
    s += P('n6', `<circle cx="740" cy="320" r="16" fill="#e7f5ff" stroke="#1c7ed6"/>${T(740, 324, 'VI', 'middle', 'hn')}`);
    s += P('vn', `<circle cx="600" cy="420" r="18" fill="#fff4e6" stroke="#e8590c"/>${T(600, 424, 'VN', 'middle', 'hn')}`);
    s += P('hc', `<ellipse cx="520" cy="470" rx="34" ry="20" fill="none" stroke="#1864ab" stroke-width="6"/><ellipse cx="520" cy="470" rx="34" ry="20" fill="none" stroke="#a5d8ff" stroke-width="3"/>`);
    s += P('mlf', `<path id="vor-3" d="M740 320C700 300 640 280 626 216" stroke="#2f9e44" stroke-width="2.4" fill="none" marker-end="url(#tvA)"/>`);
    s += `<path id="vor-1" d="M548 462C566 450 578 436 584 430" stroke="#e8590c" stroke-width="2.4" fill="none" marker-end="url(#tvA)"/>`;
    s += `<path id="vor-2" d="M618 414C660 380 700 350 726 330" stroke="#e8590c" stroke-width="2.4" fill="none" marker-end="url(#tvA)"/>`;
    s += `<path id="vor-4" d="M752 306C790 240 806 160 806 118" stroke="#1c7ed6" stroke-width="2.4" fill="none" marker-end="url(#tvA)"/><path id="vor-5" d="M620 184C628 150 636 130 640 118" stroke="#1c7ed6" stroke-width="2.4" fill="none" marker-end="url(#tvA)"/>`;
    s += `<g class="rotg">${arr(540, 380, 500, 380, '#e03131', 3)}${T(520, 370, 'Testa a sinistra', 'middle', 'sm')}${arr(660, 92, 700, 92, '#2f9e44', 3)}${T(680, 80, 'Occhi a destra', 'middle', 'sm')}</g>`;
    s += L('hc', 500, 452, 500, 410, 'Canale orizzontale\nsinistro', 'middle');
    s += L('vn', 614, 430, 640, 476, 'Nucleo vestibolare\nmediale', 'start');
    s += L('n6', 756, 320, 790, 330, 'Nucleo\ndell\'abducente', 'start');
    s += L('n3', 604, 200, 590, 240, 'Nucleo\noculomotore', 'end');
    s += L('mlf', 664, 272, 590, 320, 'Fascicolo\nlongitudinale\nmediale', 'end');
    s += L('mr', 639, 116, 640, 150, 'Retto mediale', 'middle');
    s += L('lr', 803, 116, 830, 160, 'Retto laterale', 'middle');
    return s;
  },
  parts: {
    cAnt: ['Canale semicircolare anteriore', 'Verticale: sente le rotazioni sul piano sagittale (annuire), in coppia con il canale posteriore opposto.'],
    cPost: ['Canale semicircolare posteriore', 'Verticale: in coppia con l\'anteriore controlaterale. È il canale più colpito dalla vertigine parossistica posizionale (otoconi staccati), curata con la manovra di Epley.'],
    cLat: ['Canale semicircolare laterale', 'Orizzontale: sente le rotazioni della testa sul piano orizzontale (dire di no). I due canali laterali lavorano in coppia push-pull.'],
    ampolla: ['Ampolla e cresta ampollare', 'Allargamento di ogni canale con una cresta di cellule ciliate coperte dalla cupola gelatinosa. Con una rotazione l\'endolinfa resta indietro per inerzia, spinge la cupola e piega le ciglia: accelerazioni angolari.'],
    utr: ['Utricolo', 'Organo otolitico con macula quasi orizzontale: accelerazioni lineari orizzontali e inclinazione della testa.'],
    sac: ['Sacculo', 'Organo otolitico con macula verticale: accelerazioni verticali e gravità.'],
    coclea: ['Coclea', 'Organo dell\'udito, in continuità con il labirinto vestibolare (stessa endolinfa).'],
    scarpa: ['Ganglio vestibolare (di Scarpa)', 'Neuroni bipolari che portano il segnale delle cellule ciliate. Hanno una scarica a riposo (~90 spikes/s) che aumenta o diminuisce secondo la direzione del movimento.'],
    n8: ['Nervo vestibolococleare (VIII)', 'Parte vestibolare e parte cocleare. Va ai nuclei vestibolari del tronco (superiore, mediale, laterale di Deiters, inferiore) e al cervelletto (flocculo-nodulo).'],
    hc: ['Canale orizzontale sinistro', 'Girando la testa a sinistra le sue cellule ciliate vengono eccitate (il destro viene inibito).'],
    vn: ['Nucleo vestibolare mediale', 'Riceve dal canale orizzontale e proietta al nucleo dell\'abducente controlaterale (eccitazione) e, tramite interneuroni inibitori, all\'abducente ipsilaterale.'],
    n6: ['Nucleo dell\'abducente (VI)', 'Motoneuroni del retto laterale e interneuroni internucleari che salgono nel fascicolo longitudinale mediale verso il nucleo oculomotore opposto.'],
    n3: ['Nucleo oculomotore (III)', 'Motoneuroni del retto mediale (e degli altri muscoli estrinseci tranne obliquo superiore e retto laterale).'],
    mlf: ['Fascicolo longitudinale mediale', 'Fascio del tronco che coordina i movimenti coniugati degli occhi. Una lesione (sclerosi multipla) dà oftalmoplegia internucleare.'],
    mr: ['Retto mediale', 'Porta l\'occhio verso il naso (adduzione); innervato dal III nervo.'],
    lr: ['Retto laterale', 'Porta l\'occhio verso l\'esterno (abduzione); innervato dal VI nervo.']
  },
  passi: [
    { testo: 'Il labirinto vestibolare contiene endolinfa e cellule ciliate: tre canali semicircolari ortogonali come gli assi x, y, z, e due organi otolitici, utricolo e sacculo.', parts: ['cAnt', 'cPost', 'cLat', 'utr', 'sac'] },
    { testo: 'I canali sentono le rotazioni (accelerazioni angolari) con la cresta dell\'ampolla; utricolo e sacculo sentono gravità e accelerazioni lineari grazie agli otoliti.', parts: ['ampolla', 'utr', 'sac'] },
    { testo: 'Il ganglio di Scarpa ha una scarica a riposo che aumenta o diminuisce con la direzione del movimento; il nervo vestibolare si unisce al cocleare nell\'VIII nervo.', parts: ['scarpa', 'n8'] },
    { testo: 'Riflesso vestibolo-oculare: la testa gira a sinistra, il canale orizzontale sinistro viene eccitato e attiva il nucleo vestibolare mediale.', parts: ['hc', 'vn'], cls: 'rot', pulse: ['vor-1'] },
    { testo: 'Il nucleo vestibolare attiva l\'abducente destro (retto laterale destro) e, attraverso il fascicolo longitudinale mediale, l\'oculomotore sinistro (retto mediale sinistro). Gli occhi ruotano a destra, opposti alla testa.', parts: ['vn', 'n6', 'mlf', 'n3', 'lr', 'mr'], cls: 'rot', pulse: ['vor-2', 'vor-3', 'vor-4', 'vor-5'] },
    { testo: 'Con una rotazione continua gli occhi alternano una fase lenta (riflesso) e una fase rapida di ritorno: il nistagmo. Un nistagmo spontaneo a riposo indica una lesione vestibolare.', parts: ['hc', 'vn', 'n6', 'n3'], cls: 'rot' }
  ]
};

/* ---------- EQUILIBRIO 2: macula otolitica e cresta ---------- */
F.otoliti = {
  titolo: 'La macula otolitica: come sentiamo la gravità', gruppo: 'Equilibrio', w: 900, h: 520, corso: 'nb',
  didascalia: 'Sezione della macula dell\'utricolo. Le cellule ciliate (tipo I a fiasco con terminale a calice, tipo II cilindriche con bottoni) hanno le ciglia immerse in uno strato gelatinoso coperto da otoconi di carbonato di calcio. Gli otoconi sono più densi dell\'endolinfa: inclinando la testa scivolano, piegano le ciglia e cambiano la frequenza di scarica delle fibre. Lungo la striola la polarità delle cellule si inverte. Usa il cursore per inclinare la testa.',
  controls(ctl, svg) {
    ctl.innerHTML = `<label class="tavsl">Inclina la testa <span class="mut small">indietro</span><input type="range" min="-1" max="1" step="0.05" value="0" aria-label="Inclinazione della testa"><span class="mut small">in avanti</span></label>`;
    const inp = ctl.querySelector('input');
    const set = v => {
      v = Math.max(-1, Math.min(1, +v)); inp.value = v;
      svg.querySelector('#ot-mem').setAttribute('transform', `translate(${(v * 18).toFixed(1)} 0)`);
      svg.querySelectorAll('.otb').forEach(b => { const pol = +b.dataset.pol; b.setAttribute('transform', `rotate(${(v * 16).toFixed(1)} ${b.dataset.x} 300)`); b.dataset.d = (v * pol).toFixed(2); });
      const rL = Math.round(90 * (1 + 0.8 * v)), rR = Math.round(90 * (1 - 0.8 * v));
      svg.querySelector('#ot-fl').textContent = `Lato sinistro della striola: ${rL} spikes/s`;
      svg.querySelector('#ot-fr').textContent = `Lato destro della striola: ${rR} spikes/s`;
      svg.querySelector('#ot-h').setAttribute('transform', `rotate(${(v * 25).toFixed(1)} 800 110)`);
      const tr = (g, r) => { const n = Math.max(2, Math.round(r / 18)); g.innerHTML = Array.from({ length: n }, (_, i) => `<path d="M${(i + 0.5) * (180 / n)} 0v-12" stroke="#111" stroke-width="1.6"/>`).join(''); };
      tr(svg.querySelector('#ot-sl'), rL); tr(svg.querySelector('#ot-sr'), rR);
    };
    inp.oninput = () => set(inp.value); set(0); return set;
  },
  svg() {
    let s = arrowDefs;
    s += `<g id="ot-h"><circle cx="800" cy="110" r="40" fill="${C.tis}" stroke="${C.out}"/><circle cx="820" cy="100" r="4" fill="#333"/><path d="M836 116l8 6" stroke="${C.out}" stroke-width="2"/></g>${T(800, 172, 'Testa', 'middle', 'sm')}`;
    s += `<rect x="30" y="60" width="700" height="80" fill="#e7f5ff"/>${T(40, 80, 'Endolinfa', 'start', 'sm')}`;
    s += P('oto', `<g id="ot-mem">${Array.from({ length: 60 }, (_, i) => { const x = 60 + (i * 11.3) % 640, y = 150 + (i * 7) % 26; return `<path d="M${x} ${y}l6 -4l6 4l-2 7h-8z" fill="#fff" stroke="#868e96"/>`; }).join('')}</g>`);
    s += P('gel', `<rect x="40" y="180" width="680" height="70" fill="${C.gel}" stroke="#8fbf8a" opacity=".9"/>`);
    s += `<g id="ot-gel2"></g>`;
    let hc = '';
    const xs = [100, 180, 260, 340, 440, 520, 600, 680];
    xs.forEach((x, i) => {
      const pol = i < 4 ? 1 : -1, t1 = i % 2 === 0;
      const kin = pol > 0 ? x + 12 : x - 12;
      const st = [-10, -6, -2, 2, 6, 10].map((d, j) => { const h = 34 + (pol > 0 ? j : 5 - j) * 5; return `<path d="M${x + d} 300V${300 - h}" stroke="${C.hairo}" stroke-width="2"/>`; }).join('') + `<path d="M${kin} 300V${300 - 64}" stroke="#c92a2a" stroke-width="2.4"/>`;
      hc += `<g class="otb" data-x="${x}" data-pol="${pol}">${st}</g>`;
      hc += t1 ? `<path d="M${x - 14} 300C${x - 18} 340 ${x - 26} 370 ${x} 400C${x + 26} 370 ${x + 18} 340 ${x + 14} 300Z" fill="${C.hair}" stroke="${C.hairo}"/><path d="M${x - 22} 340C${x - 30} 390 ${x} 430 ${x} 440C${x} 430 ${x + 30} 390 ${x + 22} 340" stroke="#e8590c" stroke-width="3" fill="none"/>` : `<rect x="${x - 13}" y="300" width="26" height="80" rx="8" fill="#e3b98a" stroke="${C.hairo}"/><circle cx="${x}" cy="384" r="5" fill="#e8590c"/>`;
    });
    s += P('hc1', hc.split('<g class="otb"').filter((_, i) => i).map(p => '<g class="otb"' + p).filter((p, i) => i % 2 === 0).join(''));
    s += P('hc2', hc.split('<g class="otb"').filter((_, i) => i).map(p => '<g class="otb"' + p).filter((p, i) => i % 2 === 1).join(''));
    s += P('sost', `<rect x="40" y="300" width="680" height="110" fill="#fdf3e4" opacity=".5"/>`);
    s += P('striola', `<path d="M390 140V420" stroke="#e03131" stroke-width="2" stroke-dasharray="6 4"/>`);
    s += P('aff', `<path d="M40 450H720" stroke="#e8590c" stroke-width="4"/>`);
    s += `<g transform="translate(60 488)"><text id="ot-fl" class="sm" x="0" y="0"></text><g id="ot-sl" transform="translate(0 24)"></g></g><g transform="translate(440 488)"><text id="ot-fr" class="sm" x="0" y="0"></text><g id="ot-sr" transform="translate(0 24)"></g></g>`;
    s += P('kino', `<rect x="740" y="210" width="150" height="70" rx="8" fill="#fff" stroke="#ccc"/><path d="M760 262V232" stroke="#c92a2a" stroke-width="2.4"/>${T(772, 240, 'chinociglio', 'start', 'sm')}${T(772, 256, 'verso: depolarizza', 'start', 'sm')}${T(772, 272, 'opposto: iperpol.', 'start', 'sm')}`);
    s += P('cresta', `<rect x="740" y="300" width="150" height="150" rx="8" fill="#fff" stroke="#ccc"/><path d="M760 430C760 380 870 380 870 430Z" fill="${C.hair}" stroke="${C.hairo}"/><path d="M770 404C780 340 800 320 815 318C830 320 850 340 860 404" fill="${C.gel}" stroke="#8fbf8a"/>${T(815, 316, 'Cupola', 'middle', 'sm')}${T(815, 444, 'Cresta ampollare', 'middle', 'sm')}`);
    s += L('oto', 640, 160, 650, 50, 'Otoconi (CaCO₃)', 'start');
    s += L('gel', 700, 220, 730, 196, 'Membrana\notolitica', 'start');
    s += L('hc1', 100, 380, 60, 430, 'Tipo I (calice)', 'middle');
    s += L('hc2', 180, 360, 220, 430, 'Tipo II', 'middle');
    s += L('striola', 390, 140, 420, 120, 'Striola', 'start');
    s += L('aff', 300, 450, 300, 470, 'Fibre afferenti', 'middle');
    return s;
  },
  parts: {
    oto: ['Otoconi', 'Cristalli di carbonato di calcio (calcite) su una matrice proteica (otoconina-90): tre volte più densi dell\'endolinfa. Se si staccano e finiscono nei canali causano la vertigine parossistica posizionale benigna.'],
    gel: ['Membrana otolitica', 'Strato gelatinoso in cui sono immerse le ciglia: si sposta con gli otoconi.'],
    hc1: ['Cellule ciliate di tipo I', 'A fiasco, avvolte da un terminale afferente a calice: segnali rapidi e regolari. Presenti solo negli amnioti.'],
    hc2: ['Cellule ciliate di tipo II', 'Cilindriche, con terminali a bottone afferenti ed efferenti.'],
    sost: ['Cellule di sostegno', 'Tra le cellule ciliate; negli uccelli possono rigenerarle, nei mammiferi quasi no.'],
    striola: ['Striola', 'Linea curva al centro della macula dove la polarità delle cellule si inverte: così una macula sente ogni direzione nel suo piano.'],
    aff: ['Fibre afferenti vestibolari', 'Alta scarica a riposo: l\'inclinazione la aumenta da un lato e la riduce dall\'altro.'],
    kino: ['Chinociglio e polarità', 'Il chinociglio è il ciglio più alto. Piegare le stereociglia verso di lui apre i canali MET e depolarizza; piegarle all\'opposto li chiude e iperpolarizza (stesso meccanismo delle cellule ciliate cocleari).'],
    cresta: ['Cresta ampollare e cupola', 'Nei canali semicircolari non ci sono otoconi: la cupola gelatinosa ha la stessa densità dell\'endolinfa e la sente spingere durante le rotazioni, ma non sente la gravità.']
  },
  passi: [
    { testo: 'La macula è coperta da una membrana gelatinosa con sopra gli otoconi, cristalli di carbonato di calcio più densi dell\'endolinfa.', parts: ['oto', 'gel'], val: 0 },
    { testo: 'Sotto ci sono le cellule ciliate di tipo I (a calice) e di tipo II, con le ciglia immerse nel gel.', parts: ['hc1', 'hc2', 'sost'], val: 0 },
    { testo: 'Inclinando la testa in avanti, la gravità fa scivolare gli otoconi: le ciglia si piegano e cambia la scarica delle fibre.', parts: ['oto', 'gel', 'aff'], val: 0.8 },
    { testo: 'Polarità: piegare verso il chinociglio depolarizza, all\'opposto iperpolarizza. Alla striola la polarità si inverte: un lato aumenta la scarica, l\'altro la riduce.', parts: ['kino', 'striola'], val: -0.8 },
    { testo: 'Nei canali semicircolari non ci sono otoconi: la cupola della cresta ha la densità dell\'endolinfa e sente solo le rotazioni.', parts: ['cresta'], val: 0 }
  ]
};

/* ---------- TATTO 1: vie somatosensoriali ---------- */
F.viesomato = {
  titolo: 'Le vie somatosensoriali: colonne dorsali e via spinotalamica', gruppo: 'Tatto e dolore', w: 900, h: 620, corso: 'nb',
  didascalia: 'Sezioni dal midollo spinale alla corteccia. In blu la via delle colonne dorsali e del lemnisco mediale (tatto fine, vibrazione, propriocezione): sale dallo stesso lato fino ai nuclei gracile e cuneato del bulbo, incrocia e raggiunge il talamo (VPL). In rosso la via spinotalamica, o anterolaterale (dolore, temperatura, tatto grossolano): sinapsi nel corno dorsale, incrocio subito nella commessura bianca anteriore e salita fino al talamo. Dal talamo entrambe arrivano alla corteccia somatosensoriale primaria (giro postcentrale).',
  svg() {
    let s = arrowDefs;
    const B = '#1c7ed6', R = '#e03131';
    s += P('s1', `<path d="M250 90C250 40 650 40 650 90V130H250Z" fill="${C.tis}" stroke="${C.out}"/><path d="M450 40V130" stroke="${C.out}" stroke-dasharray="3 3"/><path d="M456 54C490 52 560 58 610 76" stroke="#c2255c" stroke-width="5" fill="none"/>`);
    s += P('vpl', `<ellipse cx="500" cy="200" rx="40" ry="22" fill="#f1f3f5" stroke="#868e96"/>${T(500, 204, 'VPL', 'middle', 'hn')}`);
    s += `<path d="M330 260H570V310H330Z" fill="${C.tis2}" stroke="${C.out}" rx="10"/>${T(580, 290, 'Mesencefalo', 'start', 'sm')}`;
    s += `<path d="M320 350C320 330 580 330 580 350V420C580 440 320 440 320 420Z" fill="${C.tis2}" stroke="${C.out}"/>${T(590, 390, 'Bulbo', 'start', 'sm')}`;
    s += P('gc', `<circle cx="430" cy="380" r="10" fill="#d0ebff" stroke="${B}"/><circle cx="410" cy="384" r="10" fill="#d0ebff" stroke="${B}"/>`);
    s += `<path d="M320 490C320 470 580 470 580 490V570C580 590 320 590 320 570Z" fill="${C.tis2}" stroke="${C.out}"/>${T(590, 530, 'Midollo spinale', 'start', 'sm')}`;
    s += `<path d="M450 480V590" stroke="${C.out}" stroke-dasharray="2 3"/><path d="M420 500C400 520 400 540 420 556M480 500C500 520 500 540 480 556" stroke="#adb5bd" stroke-width="10" fill="none" stroke-linecap="round"/>`;
    s += P('dc', `<rect x="380" y="478" width="30" height="18" fill="#d0ebff" opacity=".8"/>`);
    s += P('dh', `<circle cx="430" cy="508" r="8" fill="#ffe3e3" stroke="${R}"/>`);
    s += P('drg', `<ellipse cx="190" cy="510" rx="20" ry="13" fill="#fff4e6" stroke="#e8590c"/><circle cx="190" cy="510" r="5" fill="#e8590c"/>`);
    s += P('skin', `<path d="M30 560H120" stroke="${C.tis3}" stroke-width="14"/><path d="M40 554l6 -10l6 10M90 554l6 -10l6 10" stroke="#c2255c" fill="none"/>`);
    s += P('dcml', `<path id="vs-b" d="M50 552C120 540 160 520 172 512M208 510C260 505 360 500 395 494V470L395 400C395 392 405 388 412 386" stroke="${B}" stroke-width="3" fill="none"/><path id="vs-b2" d="M418 392C440 400 460 410 470 400L478 330L484 260L488 222" stroke="${B}" stroke-width="3" fill="none"/>`);
    s += P('ml', `<path d="M470 360L472 340" stroke="${B}" stroke-width="5" opacity=".4"/>`);
    s += P('stt', `<path id="vs-r" d="M100 552C140 545 165 525 172 516M208 514C300 512 400 510 424 508M430 516C440 535 460 550 486 545L494 470L500 330L506 260L510 222" stroke="${R}" stroke-width="3" fill="none"/>`);
    s += P('awc', `<path d="M436 518C445 535 462 545 482 545" stroke="${R}" stroke-width="6" opacity=".35" fill="none"/>`);
    s += `<path id="vs-t" d="M500 180C520 150 540 110 552 74" stroke="#7048e8" stroke-width="3" fill="none" marker-end="url(#tvA)"/><path d="M480 182C496 150 512 110 520 70" stroke="#7048e8" stroke-width="2" fill="none" opacity=".6"/>`;
    s += P('caps', `<path d="M518 160C526 145 534 130 538 116" stroke="#7048e8" stroke-width="8" opacity=".25"/>`);
    s += legend(40, 230, [[B, 'Colonne dorsali–lemnisco'], [R, 'Spinotalamica']]);
    s += L('s1', 580, 64, 640, 60, 'Corteccia somatosensoriale\nprimaria (S1)', 'start');
    s += L('caps', 534, 126, 640, 130, 'Capsula interna', 'start');
    s += L('vpl', 540, 200, 640, 200, 'Talamo: nucleo ventrale\nposteriore laterale', 'start');
    s += L('ml', 474, 350, 640, 340, 'Lemnisco mediale', 'start');
    s += L('gc', 400, 384, 230, 380, 'Nuclei gracile e cuneato', 'end');
    s += L('dc', 380, 486, 230, 460, 'Colonne dorsali', 'end');
    s += L('dh', 436, 504, 640, 500, 'Corno dorsale', 'start');
    s += L('awc', 440, 546, 640, 570, 'Commessura bianca\nanteriore', 'start');
    s += L('drg', 190, 524, 190, 590, 'Ganglio della radice dorsale', 'middle');
    s += L('skin', 50, 556, 40, 520, 'Recettori cutanei', 'start');
    return s;
  },
  parts: {
    skin: ['Recettori cutanei', 'Meccanocettori (fibre Aβ), termocettori e nocicettori (Aδ e C). Vedi la tavola della cute.'],
    drg: ['Ganglio della radice dorsale', 'Primo neurone: pseudounipolare, con un ramo periferico (il terminale è l\'unica parte sensibile agli stimoli) e un ramo centrale nel midollo.'],
    dc: ['Colonne dorsali', 'Fascicolo gracile (arti inferiori, mediale) e cuneato (arti superiori, laterale, sopra T6). Salgono dallo stesso lato senza sinapsi.'],
    gc: ['Nuclei gracile e cuneato', 'Secondo neurone, nel bulbo. Con inibizione laterale e a feedforward aumentano il contrasto tra stimoli vicini. Gli assoni incrociano (fibre arcuate interne).'],
    ml: ['Lemnisco mediale', 'Fascio di assoni incrociati che sale nel tronco fino al talamo.'],
    dh: ['Corno dorsale', 'Lamine I–V: le fibre Aδ e C fanno qui la prima sinapsi della via del dolore e della temperatura, modulata da interneuroni (teoria del cancello) e dalle vie discendenti.'],
    awc: ['Commessura bianca anteriore', 'Gli assoni spinotalamici incrociano nello stesso segmento (o 1–2 più su) e salgono nel quadrante anterolaterale controlaterale.'],
    stt: ['Via spinotalamica', 'Dolore, temperatura, tatto grossolano. Incrocia subito nel midollo. Rami collaterali alla formazione reticolare (allerta) e al grigio periacqueduttale.'],
    dcml: ['Via delle colonne dorsali e del lemnisco mediale', 'Tatto fine, vibrazione, propriocezione cosciente: fibre grandi e mielinizzate (Aβ). Incrocia nel bulbo.'],
    vpl: ['Talamo (VPL)', 'Nucleo ventrale posteriore laterale: terzo neurone per corpo e arti (la faccia va al VPM attraverso il trigemino).'],
    caps: ['Capsula interna', 'Braccio posteriore, attraversato dalle radiazioni talamocorticali.'],
    s1: ['Corteccia somatosensoriale primaria', 'Giro postcentrale (aree 3a, 3b, 1, 2) con l\'homunculus: la rappresentazione è proporzionale alla densità di recettori (mani e labbra enormi). Colonne per modalità.']
  },
  passi: [
    { testo: 'Il primo neurone sta nel ganglio della radice dorsale: il suo terminale periferico nella cute fa da recettore, il ramo centrale entra nel midollo.', parts: ['skin', 'drg'] },
    { testo: 'Tatto fine, vibrazione e propriocezione (fibre Aβ) salgono nelle colonne dorsali dello stesso lato fino ai nuclei gracile e cuneato del bulbo.', parts: ['dcml', 'dc', 'gc'], pulse: ['vs-b'] },
    { testo: 'Nel bulbo il secondo neurone incrocia e sale nel lemnisco mediale fino al talamo (VPL).', parts: ['gc', 'ml', 'vpl'], pulse: ['vs-b2'] },
    { testo: 'Dolore e temperatura (fibre Aδ e C) fanno sinapsi subito nel corno dorsale; il secondo neurone incrocia nella commessura bianca anteriore e sale nella via spinotalamica fino al talamo.', parts: ['dh', 'awc', 'stt', 'vpl'], pulse: ['vs-r'] },
    { testo: 'Dal talamo, attraverso la capsula interna, alla corteccia somatosensoriale primaria del giro postcentrale (homunculus).', parts: ['vpl', 'caps', 's1'], pulse: ['vs-t'] },
    { testo: 'Clinica: per una emisezione del midollo (sindrome di Brown-Séquard) sotto la lesione si perdono tatto fine e propriocezione dallo stesso lato e dolore e temperatura dal lato opposto, perché le due vie incrociano a livelli diversi.', parts: ['dc', 'awc', 'stt', 'dcml'] }
  ]
};

/* ---------- TATTO 2: la cute e i meccanocettori ---------- */
F.cute = {
  titolo: 'La cute glabra e i suoi recettori', gruppo: 'Tatto e dolore', w: 900, h: 560, corso: 'nb',
  didascalia: 'Sezione di cute glabra (polpastrello). Superficiali: corpuscoli di Meissner (adattamento rapido, RA1) nelle papille dermiche e dischi di Merkel (adattamento lento, SA1) alla base dell\'epidermide, con campi recettivi piccoli. Profondi: corpuscoli di Pacini (RA2, vibrazione) e terminazioni di Ruffini (SA2, stiramento), con campi grandi. Terminazioni libere di fibre Aδ e C per temperatura e dolore. Attiva le risposte per vedere come si adatta ciascun recettore a una pressione mantenuta.',
  toggles: [['adapt', 'Risposte a una pressione']],
  svg() {
    let s = arrowDefs;
    let ridge = 'M20 90'; for (let x = 20; x <= 620; x += 40) ridge += `Q${x + 20} 70 ${x + 40} 90`;
    s += P('epid', `<path d="${ridge}V180Q600 200 580 180Q560 160 540 180Q520 200 500 180Q480 160 460 180Q440 200 420 180Q400 160 380 180Q360 200 340 180Q320 160 300 180Q280 200 260 180Q240 160 220 180Q200 200 180 180Q160 160 140 180Q120 200 100 180Q80 160 60 180Q40 200 20 180Z" fill="#f8e0c8" stroke="${C.out}"/>`);
    s += P('derm', `<rect x="20" y="180" width="640" height="200" fill="${C.tis2}" opacity=".6"/>`);
    s += P('ipod', `<rect x="20" y="380" width="640" height="150" fill="#fff3bf" opacity=".6"/>${[60, 140, 220, 520, 600].map(x => `<circle cx="${x}" cy="${430 + (x % 3) * 20}" r="20" fill="#fff9db" stroke="#e9d38c"/>`).join('')}`);
    s += P('meis', `<ellipse cx="180" cy="172" rx="9" ry="20" fill="#d0bfff" stroke="#7048e8"/>${[160, 166, 172, 178, 184].map(y => `<path d="M173 ${y}h14" stroke="#7048e8"/>`).join('')}<path d="M180 192C190 250 200 300 210 520" stroke="#7048e8" stroke-width="2" fill="none"/>`);
    s += P('merk', `${[296, 312, 328].map(x => `<ellipse cx="${x}" cy="176" rx="6" ry="4" fill="#ffc078" stroke="#e8590c"/><path d="M${x - 6} 182h12" stroke="#e8590c" stroke-width="2"/>`).join('')}<path d="M296 184C300 200 312 190 312 184M312 186V200C320 200 328 190 328 184M312 200C310 260 300 330 290 520" stroke="#e8590c" stroke-width="2" fill="none"/>`);
    s += P('pac', `${[30, 24, 18, 12, 6].map((r, i) => `<ellipse cx="420" cy="450" rx="${r * 0.8}" ry="${r * 1.4}" fill="${i % 2 ? '#e7f5ff' : '#d0ebff'}" stroke="#1c7ed6" stroke-width=".8"/>`).join('')}<path d="M420 410V492M420 492C422 505 430 515 440 520" stroke="#1864ab" stroke-width="2" fill="none"/>`);
    s += P('ruff', `<ellipse cx="540" cy="300" rx="40" ry="12" fill="#e6fcf5" stroke="#0ca678"/>${[510, 525, 540, 555, 570].map(x => `<path d="M${x} 296l6 8" stroke="#0ca678"/>`).join('')}<path d="M540 312C545 360 550 440 560 520" stroke="#0ca678" stroke-width="2" fill="none"/>`);
    s += P('free', `<path d="M90 130C92 160 95 220 100 520M90 130l-8 -14M90 130l6 -16M94 150l10 -10" stroke="#e03131" stroke-width="1.6" fill="none"/><path d="M620 140C618 200 612 300 610 520M620 140l-6 -14M620 140l8 -12" stroke="#c2255c" stroke-width="1.2" fill="none" stroke-dasharray="3 2"/>`);
    s += L('epid', 40, 120, 40, 40, 'Epidermide', 'middle');
    s += L('derm', 60, 260, 40, 300, 'Derma', 'start');
    s += L('ipod', 360, 480, 360, 516, 'Ipoderma', 'middle');
    s += L('meis', 186, 164, 210, 40, 'Corpuscolo di Meissner', 'middle');
    s += L('merk', 330, 172, 380, 40, 'Dischi di Merkel', 'middle');
    s += L('free', 96, 240, 130, 250, 'Terminazioni\nlibere', 'start');
    s += L('ruff', 520, 296, 480, 250, 'Terminazione\ndi Ruffini', 'middle');
    s += L('pac', 398, 450, 340, 470, 'Corpuscolo\ndi Pacini', 'end');
    /* risposte */
    s += `<rect x="680" y="40" width="210" height="500" rx="10" fill="#fffdf8" stroke="#bbb"/>${T(785, 64, 'Pressione mantenuta', 'middle', 'sm')}<path d="M700 84H720V74H850V84H870" stroke="#555" stroke-width="1.6" fill="none"/>`;
    const row = (y, nm, sp) => `${T(700, y - 18, nm, 'start', 'sm')}<path d="M700 ${y}H870" stroke="#ccc"/><g class="adg">${sp.map(x => `<path d="M${x} ${y}V${y - 12}" stroke="#111" stroke-width="1.4"/>`).join('')}</g>`;
    const rng = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1));
    s += `<g class="adgrp">${row(140, 'Meissner (RA1)', [722, 728, 734, 850, 856])}${row(210, 'Merkel (SA1)', [722, 727, 732, 738, ...rng(746, 848, 12)])}${row(280, 'Pacini (RA2)', [721, 852])}${row(350, 'Ruffini (SA2)', rng(724, 848, 16))}${T(785, 400, 'Rapidi: solo inizio e fine', 'middle', 'sm')}${T(785, 418, 'Lenti: per tutta la durata', 'middle', 'sm')}</g>`;
    s += `<g class="adgoff">${T(785, 220, 'Premi «Risposte a una', 'middle', 'sm')}${T(785, 236, 'pressione» per vedere', 'middle', 'sm')}${T(785, 252, 'come si adattano', 'middle', 'sm')}</g>`;
    s += P('fib', `${T(700, 460, 'Aβ: 35–75 m/s', 'start', 'sm')}${T(700, 478, 'Aδ: 5–30 m/s', 'start', 'sm')}${T(700, 496, 'C: 0,5–2 m/s', 'start', 'sm')}`) + LT('fib', 785, 440, 'Fibre afferenti', 'middle', 'sm');
    return s;
  },
  parts: {
    epid: ['Epidermide', 'Nella cute glabra forma creste (impronte digitali) che aumentano la sensibilità alle trame.'],
    derm: ['Derma', 'Tessuto connettivo con le papille dermiche, i vasi e la maggior parte dei recettori.'],
    ipod: ['Ipoderma', 'Tessuto adiposo sottocutaneo dove stanno i corpuscoli di Pacini.'],
    meis: ['Corpuscolo di Meissner (RA1)', 'Nelle papille dermiche, adattamento rapido, campo recettivo di 2–3 mm sui polpastrelli: movimento sulla pelle, presa degli oggetti, vibrazione a bassa frequenza (flutter).'],
    merk: ['Dischi di Merkel (SA1)', 'Cellule di Merkel alla base dell\'epidermide con le terminazioni afferenti. Adattamento lento, campo piccolo: forma, bordi, lettere Braille. Le cellule di Merkel hanno Piezo2.'],
    pac: ['Corpuscolo di Pacini (RA2)', 'Capsula a lamelle concentriche piene di liquido: filtra la pressione costante e risponde solo all\'inizio e alla fine. Vibrazioni ad alta frequenza (~250 Hz), campo enorme (anche un dito intero).'],
    ruff: ['Terminazione di Ruffini (SA2)', 'Fusiforme, nel derma profondo, adattamento lento: stiramento della pelle e posizione delle dita.'],
    free: ['Terminazioni nervose libere', 'Fibre Aδ (mielinizzate sottili: dolore acuto, freddo) e C (amieliniche: dolore sordo, caldo, prurito). Esprimono i canali TRP.'],
    fib: ['Tipi di fibre', 'Aβ grandi e mielinizzate per i meccanocettori; Aδ sottili e mielinizzate; C amieliniche e lente.']
  },
  passi: [
    { testo: 'La cute glabra ha quattro meccanocettori a bassa soglia, innervati da fibre Aβ, più le terminazioni libere per temperatura e dolore.', parts: ['meis', 'merk', 'pac', 'ruff', 'free'] },
    { testo: 'Superficiali, con campo recettivo piccolo: Meissner (adattamento rapido) e Merkel (adattamento lento). Servono a riconoscere forme e trame.', parts: ['meis', 'merk', 'epid'], cls: 'adapt' },
    { testo: 'Profondi, con campo recettivo grande: Pacini (rapido, vibrazione; la capsula filtra la pressione costante) e Ruffini (lento, stiramento).', parts: ['pac', 'ruff', 'ipod'], cls: 'adapt' },
    { testo: 'Adattamento: i recettori lenti scaricano per tutta la durata dello stimolo (codificano intensità e durata); i rapidi solo all\'inizio e alla fine (codificano il cambiamento).', parts: ['meis', 'merk', 'pac', 'ruff'], cls: 'adapt' },
    { testo: 'Le terminazioni libere delle fibre Aδ e C sentono temperatura e dolore: vedi la tavola dei canali.', parts: ['free', 'fib'] }
  ]
};

/* ---------- TATTO 3: canali di meccanocezione, temperatura e dolore ---------- */
F.mecmol = {
  titolo: 'I canali del tatto, della temperatura e del dolore', gruppo: 'Tatto e dolore', w: 900, h: 520, corso: 'nb',
  didascalia: 'Membrana di una terminazione sensoriale. Piezo2 trasforma la deformazione meccanica in corrente (tatto e propriocezione). I canali TRP sono termometri molecolari: TRPM8 si apre col freddo (e il mentolo), TRPV1 col caldo nocivo (e la capsaicina, i protoni), TRPA1 con gli irritanti. Il potenziale di recettore fa partire i potenziali d\'azione grazie a Nav1.7 e Nav1.8. Usa il cursore per cambiare la temperatura della pelle.',
  controls(ctl, svg) {
    ctl.innerHTML = `<label class="tavsl">Temperatura <span class="mut small">5 °C</span><input type="range" min="5" max="55" step="1" value="33" aria-label="Temperatura della pelle in gradi"><span class="mut small">55 °C</span></label>`;
    const inp = ctl.querySelector('input');
    const set = v => {
      v = Math.max(5, Math.min(55, +v)); inp.value = v;
      const m8 = 1 / (1 + Math.exp((v - 22) / 2.5)), v1 = 1 / (1 + Math.exp(-(v - 44) / 1.8)), a1 = 1 / (1 + Math.exp((v - 14) / 2));
      const op = (id, p) => { const g = svg.querySelector(id); g.querySelector('.flowi').setAttribute('opacity', p.toFixed(2)); g.querySelector('.gate').setAttribute('transform', `translate(0 ${(-14 * p).toFixed(1)})`); };
      op('#mm-m8', m8); op('#mm-v1', v1); op('#mm-a1', a1);
      const sens = v1 > 0.5 ? 'calore che brucia (dolore)' : m8 > 0.5 && a1 > 0.5 ? 'freddo pungente (dolore)' : m8 > 0.5 ? 'fresco o freddo' : v > 36 ? 'caldo piacevole (TRPV3, TRPV4)' : 'neutro';
      svg.querySelector('#mm-t').textContent = `${v} °C: ${sens}`;
      svg.querySelector('#mm-th').setAttribute('height', (v - 5) * 3.2);
      svg.querySelector('#mm-th').setAttribute('y', 470 - (v - 5) * 3.2);
    };
    inp.oninput = () => set(inp.value); set(33); return set;
  },
  svg() {
    let s = arrowDefs;
    const y = 220;
    s += T(30, 40, 'Esterno', 'start', 'pan') + T(30, 470, 'Interno della terminazione', 'start', 'pan');
    s += `<rect x="20" y="${y}" width="780" height="56" fill="#f3d9fa" stroke="#cc5de8"/>`;
    for (let x = 24; x < 800; x += 9) s += `<circle cx="${x}" cy="${y + 4}" r="3.2" fill="#e599f7"/><circle cx="${x}" cy="${y + 52}" r="3.2" fill="#e599f7"/>`;
    s += P('piezo', `<path d="M60 ${y + 28}C60 160 90 140 110 150M160 ${y + 28}C160 160 130 140 110 150M80 ${y + 28}C70 120 50 120 40 130M140 ${y + 28}C150 120 170 120 180 130" stroke="#5f3dc4" stroke-width="7" fill="none" stroke-linecap="round"/>${hx(100, y - 8, 14, 72, '#b197fc', '#5f3dc4')}${hx(120, y - 8, 14, 72, '#b197fc', '#5f3dc4')}${arr(110, 100, 110, 200, '#1971c2', 2)}${T(124, 110, 'Na⁺, Ca²⁺', 'start', 'tt')}${T(110, y + 90, 'Piezo2', 'middle', 'hn')}`);
    const trp = (id, k, x, c, st, lab, ion) => P(k, `<g id="${id}"><g class="gate">${[0, 1, 2, 3].map(j => hx(x + j * 13, y - 8, 12, 72, c, st)).join('')}</g><g class="flowi">${arr(x + 20, 120, x + 20, 200, '#1971c2', 2.4)}${T(x + 34, 130, ion, 'start', 'tt')}</g>${T(x + 20, y + 90, lab, 'middle', 'hn')}</g>`);
    s += trp('mm-m8', 'm8', 230, '#a5d8ff', '#1864ab', 'TRPM8', 'Na⁺, Ca²⁺');
    s += trp('mm-a1', 'a1', 360, '#ffe066', '#a69400', 'TRPA1', 'Na⁺, Ca²⁺');
    s += trp('mm-v1', 'v1', 490, '#ffa8a8', '#c92a2a', 'TRPV1', 'Na⁺, Ca²⁺');
    s += P('nav', `${[0, 1, 2, 3].map(j => hx(630 + j * 13, y - 8, 12, 72, C.hel, C.helo)).join('')}${T(650, y + 90, 'Nav1.7, Nav1.8', 'middle', 'hn')}`);
    s += P('ligands', `${T(250, 90, 'mentolo', 'middle', 'sm')}${T(380, 90, 'senape, aglio', 'middle', 'sm')}${T(510, 90, 'capsaicina, H⁺', 'middle', 'sm')}`);
    s += `<path d="M180 360C300 380 520 380 640 330" stroke="#555" stroke-width="1.4" stroke-dasharray="5 4" fill="none" marker-end="url(#tvA)"/>${T(410, 400, 'potenziale di recettore → potenziali d\'azione', 'middle', 'sm')}`;
    s += `<rect x="820" y="150" width="22" height="320" rx="11" fill="#fff" stroke="#555"/><rect id="mm-th" x="824" width="14" fill="#e03131" rx="7"/><circle cx="831" cy="480" r="16" fill="#e03131"/>`;
    s += `<text id="mm-t" class="tt" x="410" y="450" text-anchor="middle"></text>`;
    s += L('piezo', 50, 130, 40, 70, 'Lame meccanosensibili', 'start');
    return s;
  },
  parts: {
    piezo: ['Piezo2', 'Grande canale meccanosensibile a forma di elica a tre pale che curvano la membrana: lo stiramento lo apre. Serve a tatto fine e propriocezione (Patapoutian, Nobel 2021). Mutazioni con perdita di funzione: grave deficit di tatto e propriocezione.'],
    m8: ['TRPM8', 'Sensore del freddo: si apre sotto circa 25 °C; anche il mentolo e l\'eucaliptolo lo attivano (sensazione di fresco).'],
    a1: ['TRPA1', 'Sensore degli irritanti (isotiocianati della senape e del wasabi, allicina dell\'aglio, acroleina) e del freddo intenso; spesso nelle stesse fibre di TRPV1. Media il dolore infiammatorio.'],
    v1: ['TRPV1', 'Recettore della capsaicina: si apre sopra circa 43 °C, con i protoni (acidosi dei tessuti) e la capsaicina (Julius, Nobel 2021). Le sostanze infiammatorie (bradichinina, PGE₂, NGF) ne abbassano la soglia: iperalgesia. Bersaglio dei cerotti di capsaicina ad alta dose.'],
    nav: ['Nav1.7 e Nav1.8', 'Canali del sodio dei nocicettori. Nav1.7 amplifica il potenziale di recettore: mutazioni che lo spengono danno insensibilità congenita al dolore; quelle che lo attivano danno eritromelalgia. Nav1.8 è resistente alla TTX e regge la scarica.'],
    ligands: ['Molecole che imitano la temperatura', 'Mentolo (freddo, TRPM8), senape e aglio (TRPA1), capsaicina del peperoncino (caldo, TRPV1).']
  },
  passi: [
    { testo: 'Il tatto inizia da Piezo2: la deformazione della membrana tende le sue pale e apre il canale; entrano Na⁺ e Ca²⁺.', parts: ['piezo'], val: 33 },
    { testo: 'Freddo: sotto circa 25 °C si apre TRPM8, lo stesso canale attivato dal mentolo.', parts: ['m8', 'ligands'], val: 15 },
    { testo: 'Freddo intenso e irritanti chimici aprono TRPA1: freddo che fa male.', parts: ['a1', 'm8'], val: 8 },
    { testo: 'Caldo nocivo: sopra circa 43 °C si apre TRPV1, lo stesso canale della capsaicina e dei protoni. L\'infiammazione ne abbassa la soglia (iperalgesia).', parts: ['v1', 'ligands'], val: 48 },
    { testo: 'Il potenziale di recettore fa partire i potenziali d\'azione grazie a Nav1.7 e Nav1.8: senza Nav1.7 funzionante non si sente dolore.', parts: ['nav'], val: 33 }
  ]
};


/* =====================================================================
   RECETTORI FONDAMENTALI
   ===================================================================== */
const memb = (x0, x1, y, h = 50) => { let s = `<rect x="${x0}" y="${y}" width="${x1 - x0}" height="${h}" fill="#f3d9fa" stroke="#cc5de8"/>`; for (let x = x0 + 4; x < x1; x += 9) s += `<circle cx="${x}" cy="${y + 4}" r="3" fill="#e599f7"/><circle cx="${x}" cy="${y + h - 4}" r="3" fill="#e599f7"/>`; return s; };
const ell = (x, y, rx, ry, f, st, t, cls = 'hn') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" stroke="${st}"/>${t ? T(x, y + 4, t, 'middle', cls) : ''}`;

/* ---------- R1: le quattro famiglie ---------- */
F.recfam = {
  titolo: 'Le quattro famiglie di recettori', gruppo: 'Recettori fondamentali', w: 900, h: 520, corso: 'nb',
  didascalia: 'Da sinistra a destra, sempre più lenti e sempre più amplificati. Ionotropici: il ligando apre direttamente un canale (millisecondi). Accoppiati a proteine G (metabotropici): 7 eliche, attivano proteine G e secondi messaggeri (da centinaia di millisecondi a secondi). Tirosin-chinasi: dimerizzano e si autofosforilano, avviano cascate di chinasi e trascrizione (minuti). Nucleari: ligandi liposolubili entrano nella cellula e il recettore agisce come fattore di trascrizione (ore).',
  svg() {
    let s = arrowDefs + memb(20, 880, 150);
    s += T(30, 40, 'Esterno', 'start', 'pan') + T(30, 506, 'Citoplasma', 'start', 'pan');
    s += `<path d="M60 474H860" stroke="#555" stroke-width="1.6" marker-end="url(#tvA)"/>${T(60, 466, 'millisecondi', 'start', 'sm')}${T(300, 466, 'secondi', 'middle', 'sm')}${T(520, 466, 'minuti', 'middle', 'sm')}${T(850, 466, 'ore', 'end', 'sm')}`;
    /* ionotropico */
    s += P('iono', `${[0, 1, 2, 3, 4].map(j => hx(84 + j * 15, 128, 14, 94, j === 2 ? '#a9e34b' : C.grn, C.grno)).join('')}<circle cx="96" cy="118" r="6" fill="#ff922b" stroke="#d9480f"/><circle cx="132" cy="118" r="6" fill="#ff922b" stroke="#d9480f"/>${arr(114, 80, 114, 240, '#1971c2', 2.4)}${T(130, 90, 'ioni', 'start', 'tt')}`);
    /* GPCR */
    let g = ''; for (let j = 0; j < 7; j++) g += hx(272 + j * 11, 136, 10, 78, '#91a7ff', '#3b5bdb');
    s += P('gpcrR', g + `<path d="M300 118l8 -10l8 10z" fill="#ff922b" stroke="#d9480f"/>`);
    s += P('gprot', ell(318, 248, 22, 14, '#e64980', '#a61e4d', 'α') + ell(352, 244, 14, 11, '#fcc2d7', '#a61e4d', 'βγ'));
    s += P('eff', ell(360, 320, 34, 14, '#ffe066', '#a69400', 'effettore') + ell(414, 370, 40, 12, '#ffa94d', '#d9480f', 'cAMP, IP₃'));
    s += arr(318, 262, 346, 306, '#2f9e44', 1.6) + arr(372, 334, 398, 358, '#2f9e44', 1.6);
    /* RTK */
    const rtk = x => `<rect x="${x - 10}" y="60" width="20" height="88" rx="8" fill="#ffd8a8" stroke="#e8590c"/>${hx(x, 150, 9, 50, '#ffa94d', '#e8590c')}<rect x="${x - 14}" y="200" width="28" height="56" rx="8" fill="#ffc078" stroke="#e8590c"/>`;
    s += P('rtk', rtk(540) + rtk(574) + `<circle cx="557" cy="54" r="8" fill="#69db7c" stroke="#2b8a3e"/>${T(557, 44, 'fattore di crescita', 'middle', 'sm')}${[0, 1].map(j => `<circle cx="${528 + j * 58}" cy="${226 + j * 10}" r="7" fill="#ffe066" stroke="#a69400"/><text class="hn" x="${528 + j * 58}" y="${230 + j * 10}" text-anchor="middle">P</text>`).join('')}`);
    s += P('casc', ell(557, 310, 44, 14, '#d8f5a2', '#5c940d', 'Ras → MAPK') + ell(557, 360, 44, 14, '#d0ebff', '#1c7ed6', 'PI3K → Akt'));
    s += arr(557, 260, 557, 294, '#2f9e44', 1.6);
    /* nucleare */
    s += P('lig', `<path d="M740 90l10 -6l10 6v12l-10 6l-10 -6z" fill="#ffe066" stroke="#a69400"/>${T(750, 74, 'steroide', 'middle', 'sm')}`) + `<path d="M750 112V250" stroke="#a69400" stroke-width="1.4" stroke-dasharray="4 3" marker-end="url(#tvA)"/>`;
    s += P('nuc', `<ellipse cx="780" cy="360" rx="90" ry="52" fill="#e5dbff" stroke="#7048e8"/>${T(810, 330, 'Nucleo', 'middle', 'sm')}<path d="M710 380C740 360 760 400 790 380C820 360 840 400 860 380" stroke="#5f3dc4" stroke-width="3" fill="none"/>`);
    s += P('nr', ell(750, 266, 26, 13, '#b197fc', '#5f3dc4', 'NR') + ell(770, 370, 26, 13, '#b197fc', '#5f3dc4', 'NR'));
    s += arr(756, 280, 766, 352, '#7048e8', 1.6);
    s += LT('iono', 114, 290, 'Ionotropici\n(canali)', 'middle', 'tt') + LT('gpcrR', 300, 410, 'Accoppiati a\nproteine G', 'middle', 'tt') + LT('rtk', 557, 410, 'Tirosin-chinasi', 'middle', 'tt') + LT('nr', 780, 440, 'Nucleari', 'middle', 'tt');
    return s;
  },
  parts: {
    iono: ['Recettori ionotropici', 'Canali aperti dal ligando, 4 o 5 subunità attorno a un poro. Famiglie: Cys-loop (nicotinico, GABA-A, glicina, 5-HT3), glutammatergici (AMPA, NMDA, kainato), P2X (ATP). Trasmissione rapida punto a punto.'],
    gpcrR: ['Recettori accoppiati a proteine G', 'Sette eliche transmembrana, la famiglia più grande del genoma e il bersaglio di circa un terzo dei farmaci: muscarinici, adrenergici, dopaminergici, la maggior parte dei serotoninergici, mGluR, GABA-B, oppioidi, olfattivi, rodopsina.'],
    gprot: ['Proteina G eterotrimerica', 'Subunità α (lega GDP/GTP) e dimero βγ. Famiglie Gs, Gi/o, Gq/11, G12/13.'],
    eff: ['Effettori e secondi messaggeri', 'Adenilato ciclasi (cAMP), fosfolipasi C (IP₃, DAG, Ca²⁺), canali ionici (GIRK, canali Ca²⁺). Ogni passaggio amplifica.'],
    rtk: ['Recettori tirosin-chinasi', 'Una sola elica transmembrana: il ligando (NGF, BDNF, insulina, EGF) li fa dimerizzare e la chinasi interna fosforila tirosine dell\'altra subunità. Nel cervello: Trk (TrkA, TrkB, TrkC) per le neurotrofine.'],
    casc: ['Cascate delle chinasi', 'Le fosfotirosine richiamano proteine adattatrici: Ras-MAPK/ERK (crescita, plasticità), PI3K-Akt (sopravvivenza), PLCγ (Ca²⁺).'],
    lig: ['Ligandi liposolubili', 'Ormoni steroidei, tiroidei, acido retinoico, vitamina D: attraversano la membrana.'],
    nr: ['Recettori nucleari', 'Nel citoplasma o già nel nucleo: legato l\'ormone, si legano al DNA (elementi di risposta) e regolano la trascrizione. Esempi: glucocorticoidi (stress, ippocampo), estrogeni, ormoni tiroidei.'],
    nuc: ['Nucleo', 'Sede della trascrizione genica: effetti lenti e duraturi.']
  },
  passi: [
    { testo: 'Ionotropici: il ligando apre direttamente un canale. Risposta in millisecondi: la trasmissione sinaptica rapida.', parts: ['iono'] },
    { testo: 'Accoppiati a proteine G: il recettore attiva una proteina G, che regola enzimi e canali. Più lenti, ma amplificano e modulano.', parts: ['gpcrR', 'gprot', 'eff'] },
    { testo: 'Tirosin-chinasi: il fattore di crescita fa dimerizzare il recettore, che si autofosforila e avvia le cascate Ras-MAPK e PI3K-Akt. Minuti, spesso fino al nucleo.', parts: ['rtk', 'casc'] },
    { testo: 'Nucleari: steroidi e ormoni tiroidei entrano nella cellula; il recettore porta l\'ormone sul DNA e cambia la trascrizione. Ore o giorni.', parts: ['lig', 'nr', 'nuc'] }
  ]
};

/* ---------- R2: recettore nicotinico (Cys-loop) ---------- */
F.nachr = {
  titolo: 'Il recettore nicotinico: un canale Cys-loop', gruppo: 'Recettori fondamentali', w: 900, h: 540, corso: 'nb',
  didascalia: '(A) Vista dall\'alto del recettore muscolare: cinque subunità (2α, β, γ o ε, δ) attorno a un poro centrale; le due acetilcoline si legano alle interfacce α-γ e α-δ. (B) Vista laterale: grande dominio extracellulare con i siti di legame, quattro eliche transmembrana per subunità (M1–M4) di cui M2 riveste il poro, anse intracellulari. Il legame di due ACh ruota le subunità e apre il cancello idrofobico: entrano Na⁺ (e un po\' di Ca²⁺) ed esce K⁺. Con l\'esposizione prolungata il recettore si desensibilizza.',
  state(svg, st) {
    svg.classList.toggle('open', st === 'open'); svg.classList.toggle('desens', st === 'desens');
    const t = svg.querySelector('#na-st'); if (t) t.textContent = st === 'open' ? 'Stato: aperto' : st === 'desens' ? 'Stato: desensibilizzato (ACh legata, poro chiuso)' : 'Stato: chiuso a riposo';
  },
  svg() {
    let s = arrowDefs + T(20, 34, 'A', 'start', 'pan') + T(330, 34, 'B', 'start', 'pan');
    const sub = [['α', '#ffc9c9', '#c92a2a', 'alfa'], ['γ', '#d0ebff', '#1c7ed6', 'gam'], ['α', '#ffc9c9', '#c92a2a', 'alfa'], ['δ', '#fff3bf', '#a69400', 'delta'], ['β', '#d3f9d8', '#2b8a3e', 'beta']];
    const cx = 160, cy = 220;
    sub.forEach(([n, f, st, k], i) => {
      const a = -Math.PI / 2 + i * 2 * Math.PI / 5, x = cx + 70 * Math.cos(a), y = cy + 70 * Math.sin(a);
      s += P(k, `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="40" fill="${f}" stroke="${st}" stroke-width="1.6"/><text class="tt" x="${x.toFixed(1)}" y="${(y + 6).toFixed(1)}" text-anchor="middle">${n}</text>`);
    });
    s += P('pore', `<circle cx="${cx}" cy="${cy}" r="18" fill="#fff" stroke="#555"/><circle class="porehole" cx="${cx}" cy="${cy}" r="5" fill="#1971c2"/>`);
    const site = i => { const a = -Math.PI / 2 + (i + 0.5) * 2 * Math.PI / 5; return [cx + 92 * Math.cos(a), cy + 92 * Math.sin(a)]; };
    const [s1x, s1y] = site(0), [s2x, s2y] = site(2);
    s += P('sito', `<circle cx="${s1x.toFixed(1)}" cy="${s1y.toFixed(1)}" r="9" fill="#ff922b" stroke="#d9480f"/><circle cx="${s2x.toFixed(1)}" cy="${s2y.toFixed(1)}" r="9" fill="#ff922b" stroke="#d9480f"/>`);
    s += L('sito', s1x + 8, s1y - 4, 300, 110, 'Siti dell\'ACh\n(interfacce α-γ, α-δ)', 'end');
    s += L('pore', cx + 16, cy + 6, 300, 250, 'Poro', 'start');
    s += L('alfa', 126, 132, 62, 100, 'Subunità α', 'middle');
    /* B: vista laterale */
    s += memb(330, 880, 250, 70);
    s += T(340, 242, 'Esterno', 'start', 'sm') + T(340, 340, 'Interno', 'start', 'sm');
    s += P('ecd', `<path d="M480 250C460 200 470 120 520 100H660C710 120 720 200 700 250Z" fill="#ffe3e3" stroke="#c92a2a"/><path d="M590 250C580 200 584 140 590 104" stroke="#c92a2a" stroke-dasharray="3 3"/>`);
    s += P('sito', `<circle cx="530" cy="190" r="10" fill="#ff922b" stroke="#d9480f"/><circle cx="650" cy="190" r="10" fill="#ff922b" stroke="#d9480f"/>`);
    s += P('ach', `<g class="achg"><circle cx="530" cy="190" r="6" fill="#e8590c"/><circle cx="650" cy="190" r="6" fill="#e8590c"/></g>`);
    s += P('m2', `<g class="gL">${hx(560, 246, 16, 78, '#ffa8a8', '#c92a2a')}</g><g class="gR">${hx(620, 246, 16, 78, '#ffa8a8', '#c92a2a')}</g>`);
    s += P('tm', `${[500, 524, 656, 680].map(x => hx(x, 246, 16, 78, '#ffe3e3', '#c92a2a')).join('')}`);
    s += P('icd', `<path d="M500 324C490 370 540 400 560 360M680 324C690 370 640 400 620 360" stroke="#c92a2a" stroke-width="3" fill="none"/><path d="M560 360H620" stroke="#c92a2a" stroke-width="2" stroke-dasharray="3 3"/>`);
    s += P('gate', `<rect x="578" y="280" width="24" height="6" rx="3" fill="#495057" class="gatebar"/>`);
    s += `<g class="flowNa">${arr(590, 70, 590, 400, '#1971c2', 2.6)}${T(604, 84, 'Na⁺ (Ca²⁺)', 'start', 'tt')}${arr(740, 400, 740, 200, '#c2255c', 2)}${T(752, 220, 'K⁺', 'start', 'tt')}</g>`;
    s += `<text id="na-st" class="tt" x="600" y="460" text-anchor="middle"></text>`;
    s += P('toxN', `<g transform="translate(400 120)"><path d="M0 0l8 -14l8 14z" fill="#212529"/></g>`) + LT('toxN', 408, 146, 'α-bungarotossina,\ncurare', 'middle', 'sm');
    s += L('ecd', 680, 130, 760, 110, 'Dominio\nextracellulare', 'start');
    s += L('m2', 620, 270, 780, 290, 'M2 (poro)', 'start');
    s += L('tm', 680, 300, 780, 330, 'M1, M3, M4', 'start');
    s += L('icd', 676, 360, 780, 390, 'Ansa\nintracellulare', 'start');
    s += L('gate', 590, 286, 470, 400, 'Cancello idrofobico', 'end');
    return s;
  },
  parts: {
    alfa: ['Subunità α', 'Portano il sito dell\'ACh con i cisteine adiacenti (ansa C) e il residuo triptofano che lega l\'ammonio quaternario (interazione catione-π).'],
    gam: ['Subunità γ / ε', 'γ nel recettore fetale, ε nell\'adulto (canale più breve e più conduttivo).'],
    beta: ['Subunità β', 'Strutturale, senza sito di legame.'],
    delta: ['Subunità δ', 'Forma il secondo sito con α.'],
    pore: ['Poro', 'Canale cationico non selettivo (~0,6 nm nel punto stretto). Inverso a circa 0 mV.'],
    sito: ['Siti dell\'acetilcolina', 'Nelle interfacce α-γ (o α-ε) e α-δ: servono due ACh per aprire (cooperatività). Il curare e l\'α-bungarotossina li occupano senza aprire.'],
    ach: ['Acetilcolina', 'Rilasciata dal motoneurone; l\'acetilcolinesterasi la idrolizza in meno di un millisecondo.'],
    ecd: ['Dominio extracellulare', 'Foglietti β con l\'ansa Cys (due cisteine unite da ponte disolfuro), firma della famiglia Cys-loop insieme a GABA-A, glicina e 5-HT3.'],
    tm: ['Eliche M1, M3, M4', 'Circondano M2 verso i lipidi; M4 è la più esterna e sente i lipidi di membrana (colesterolo).'],
    m2: ['Elica M2', 'Riveste il poro: anelli di residui carichi negativi selezionano i cationi; residui idrofobici (leucina 9′) formano il cancello.'],
    icd: ['Ansa intracellulare M3-M4', 'Lunga ansa che lega rapsina (raggruppamento alla placca) e viene fosforilata.'],
    gate: ['Cancello idrofobico', 'Al centro di M2: chiuso a riposo; il legame di due ACh ruota le subunità e lo allarga.'],
    toxN: ['Tossine e farmaci', 'Antagonisti: curare (d-tubocurarina), α-bungarotossina, rocuronio. Bloccante depolarizzante: succinilcolina. Autoanticorpi contro le subunità α: miastenia gravis.']
  },
  passi: [
    { testo: 'Cinque subunità attorno a un poro centrale: nel muscolo adulto 2α, β, ε, δ; nei neuroni combinazioni di α e β (α4β2) o omomeri α7.', parts: ['alfa', 'gam', 'beta', 'delta', 'pore'], st: 'rest' },
    { testo: 'Ogni subunità ha un grande dominio extracellulare, quattro eliche transmembrana (M1–M4) e un\'ansa intracellulare. M2 riveste il poro.', parts: ['ecd', 'tm', 'm2', 'icd'], st: 'rest' },
    { testo: 'Due acetilcoline si legano alle interfacce α-γ e α-δ: il dominio extracellulare ruota e trascina M2, il cancello idrofobico si apre.', parts: ['sito', 'ach', 'gate'], st: 'open' },
    { testo: 'Entrano Na⁺ (e Ca²⁺) ed esce K⁺: il potenziale di placca depolarizza la fibra muscolare fino alla soglia.', parts: ['pore', 'm2'], st: 'open' },
    { testo: 'Se l\'ACh resta legata a lungo il recettore si desensibilizza: poro chiuso con agonista ancora legato. È il meccanismo della succinilcolina e degli inibitori irreversibili delle colinesterasi.', parts: ['sito', 'gate'], st: 'desens' },
    { testo: 'Farmacologia: curare e α-bungarotossina bloccano i siti; la miastenia gravis è dovuta ad autoanticorpi contro il recettore (terapia con piridostigmina).', parts: ['toxN', 'sito'], st: 'rest' }
  ]
};

/* ---------- R3: AMPA e NMDA ---------- */
F.glur = {
  titolo: 'AMPA e NMDA: il recettore che fa da rilevatore di coincidenze', gruppo: 'Recettori fondamentali', w: 900, h: 560, corso: 'nb',
  didascalia: 'Spina dendritica con due recettori del glutammato. L\'AMPA si apre con il solo glutammato e fa entrare Na⁺. L\'NMDA ha bisogno di glutammato, glicina (o D-serina) e di una depolarizzazione che espella il Mg²⁺ dal poro: solo allora entra Ca²⁺. Il Ca²⁺ attiva la CaMKII, che fosforila gli AMPA e ne inserisce di nuovi nella membrana: è l\'inizio del potenziamento a lungo termine (LTP). Usa il cursore per cambiare il potenziale della spina.',
  controls(ctl, svg) {
    ctl.innerHTML = `<label class="tavsl">Potenziale della spina <span class="mut small">−80 mV</span><input type="range" min="-80" max="0" step="5" value="-70" aria-label="Potenziale di membrana in millivolt"><span class="mut small">0 mV</span></label>`;
    const inp = ctl.querySelector('input');
    const set = v => {
      v = Math.max(-80, Math.min(0, +v)); inp.value = v;
      const g = V => 1 / (1 + Math.exp(-0.062 * V) / 3.57), free = Math.min(1, g(v) / g(0)), block = 1 - free;
      svg.querySelector('#gl-mg').setAttribute('transform', `translate(0 ${(-70 * free).toFixed(1)})`);
      svg.querySelector('#gl-mg').setAttribute('opacity', (0.25 + 0.75 * block).toFixed(2));
      svg.querySelector('#gl-ca').setAttribute('opacity', free.toFixed(2));
      svg.querySelector('#gl-ck').setAttribute('opacity', (0.25 + 0.75 * Math.min(1, free * 1.6)).toFixed(2));
      svg.querySelector('#gl-v').textContent = `${String(v).replace('-', '−')} mV · Mg²⁺ ${free < 0.2 ? 'blocca il poro NMDA' : free < 0.6 ? 'esce in parte' : 'espulso'} · Ca²⁺ ${free > 0.5 ? 'entra' : 'quasi assente'}`;
    };
    inp.oninput = () => set(inp.value); set(-70); return set;
  },
  svg() {
    let s = arrowDefs;
    s += P('pre', `<path d="M40 40H860V120C860 150 40 150 40 120Z" fill="#fff4e6" stroke="#e8590c"/>${[[200, 100], [260, 90], [600, 96], [660, 104]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13" fill="#fff9db" stroke="#e67700"/>${[0, 1, 2].map(j => `<circle cx="${x - 5 + j * 5}" cy="${y}" r="2" fill="#e8590c"/>`).join('')}`).join('')}${T(60, 70, 'Terminale presinaptico', 'start', 'sm')}`);
    s += P('glu', [[300, 170], [330, 186], [480, 176], [510, 168], [560, 186], [400, 180]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#e8590c"/>`).join(''));
    s += memb(40, 860, 210, 60);
    s += T(850, 196, 'Fessura sinaptica', 'end', 'sm');
    const four = (x, f, st) => [0, 1, 2, 3].map(j => hx(x + j * 15, 204, 14, 72, f, st)).join('');
    s += P('ampa', four(250, '#a5d8ff', '#1864ab') + `<path d="M250 204C250 170 290 160 296 170M290 204C292 176 330 170 336 180" stroke="#1864ab" stroke-width="3" fill="none"/>${T(272, 302, 'AMPA', 'middle', 'tt')}` + `<g>${arr(272, 150, 272, 330, '#1971c2', 2.2)}${T(286, 330, 'Na⁺', 'start', 'tt')}</g>`);
    s += P('nmda', four(530, '#ffc9c9', '#c92a2a') + `<path d="M530 204C530 170 570 160 576 170M570 204C572 176 610 170 616 180" stroke="#c92a2a" stroke-width="3" fill="none"/>${T(552, 302, 'NMDA', 'middle', 'tt')}`);
    s += P('gly', `<circle cx="600" cy="190" r="6" fill="#69db7c" stroke="#2b8a3e"/>`) + LT('gly', 640, 180, 'glicina /\nD-serina', 'start', 'sm');
    s += P('mg', `<g id="gl-mg"><circle cx="552" cy="250" r="9" fill="#868e96" stroke="#343a40"/><text class="hn" x="552" y="254" text-anchor="middle" fill="#fff">Mg</text></g>`);
    s += P('ca', `<g id="gl-ca">${arr(560, 150, 560, 340, '#c92a2a', 2.4)}${T(574, 336, 'Ca²⁺ (e Na⁺)', 'start', 'tt')}</g>`);
    s += P('spine', `<path d="M40 270H860V300C700 330 600 360 520 420C480 450 470 500 470 540H400C400 500 390 450 350 420C270 360 170 330 40 300Z" fill="#e7f5ff" opacity=".5"/>`);
    s += P('cam', `<g id="gl-ck"><ellipse cx="560" cy="400" rx="50" ry="18" fill="#ffe066" stroke="#a69400"/>${T(560, 404, 'CaMKII', 'middle', 'hn')}</g>`) + `<path d="M560 350V380" stroke="#c92a2a" stroke-width="1.6" marker-end="url(#tvA)"/>`;
    s += P('psd', `<rect x="230" y="274" width="420" height="10" rx="4" fill="#495057" opacity=".55"/>`);
    s += P('ins', `<path d="M512 410C440 430 360 400 320 340" stroke="#2f9e44" stroke-width="1.6" stroke-dasharray="5 4" fill="none" marker-end="url(#tvA)"/><circle cx="380" cy="440" r="14" fill="#fff" stroke="#1864ab"/>${[0, 1, 2, 3].map(j => `<rect x="${372 + (j % 2) * 8}" y="${432 + Math.floor(j / 2) * 8}" width="6" height="6" fill="#a5d8ff" stroke="#1864ab"/>`).join('')}`);
    s += `<text id="gl-v" class="tt" x="450" y="520" text-anchor="middle"></text>`;
    s += L('glu', 330, 186, 360, 160, 'Glutammato', 'start');
    s += L('psd', 240, 280, 160, 350, 'Densità postsinaptica\n(PSD-95)', 'middle');
    s += L('ins', 366, 440, 240, 470, 'Endosomi con AMPA\n(inserimento: LTP)', 'middle');
    s += L('spine', 480, 470, 640, 470, 'Spina dendritica', 'start');
    return s;
  },
  parts: {
    pre: ['Terminale presinaptico', 'Libera glutammato da vescicole caricate da VGLUT.'],
    glu: ['Glutammato', 'Principale neurotrasmettitore eccitatorio; viene ricaptato da trasportatori EAAT gliali e neuronali (eccesso → eccitotossicità).'],
    ampa: ['Recettore AMPA', 'Tetramero GluA1–4: si apre in meno di un millisecondo con il glutammato e fa entrare Na⁺ (gli AMPA senza GluA2 editata lasciano passare anche Ca²⁺). Produce la maggior parte dell\'EPSP rapido.'],
    nmda: ['Recettore NMDA', 'Tetramero di 2 GluN1 e 2 GluN2 (A–D). Apertura lenta, alta permeabilità al Ca²⁺. Bloccato da ketamina, fenciclidina, memantina (nel poro) e da antagonisti competitivi.'],
    gly: ['Coagonista glicina / D-serina', 'Si lega alla subunità GluN1: senza coagonista l\'NMDA non si apre.'],
    mg: ['Blocco da Mg²⁺', 'A riposo il Mg²⁺ extracellulare è attratto nel poro e lo tappa. La depolarizzazione lo respinge: l\'NMDA si apre solo se pre e post sono attivi insieme (rilevatore di coincidenze, regola di Hebb).'],
    ca: ['Ingresso di Ca²⁺', 'Il Ca²⁺ che entra dagli NMDA è il segnale della plasticità: molto e rapido → LTP (chinasi), poco e lento → LTD (fosfatasi, calcineurina).'],
    cam: ['CaMKII', 'Chinasi attivata da Ca²⁺-calmodulina, abbondantissima nella PSD; si autofosforila (Thr286) e resta attiva: fosforila GluA1 (Ser831) e favorisce l\'inserimento di nuovi AMPA.'],
    psd: ['Densità postsinaptica', 'Impalcatura proteica (PSD-95, SAP, Shank, Homer) che ancora recettori ed enzimi sotto la sinapsi.'],
    ins: ['Inserimento di AMPA', 'Nell\'LTP endosomi con AMPA vengono portati alla membrana della spina: più AMPA, sinapsi più forte. Nell\'LTD vengono internalizzati.'],
    spine: ['Spina dendritica', 'Compartimento che isola il Ca²⁺. Con l\'LTP si ingrandisce.']
  },
  passi: [
    { testo: 'Il glutammato liberato dal terminale lega sia gli AMPA sia gli NMDA.', parts: ['pre', 'glu', 'ampa', 'nmda'], val: -70 },
    { testo: 'L\'AMPA si apre subito: entra Na⁺ e la spina si depolarizza (EPSP). A −70 mV l\'NMDA, anche con glutammato e glicina legati, resta tappato dal Mg²⁺.', parts: ['ampa', 'mg', 'gly'], val: -70 },
    { testo: 'Se la spina si depolarizza abbastanza (molti input insieme, o un potenziale d\'azione che torna indietro), il Mg²⁺ viene respinto e attraverso l\'NMDA entra Ca²⁺.', parts: ['mg', 'ca', 'nmda'], val: -20 },
    { testo: 'Il Ca²⁺ attiva la CaMKII, che fosforila gli AMPA e porta nuovi AMPA nella membrana: la sinapsi diventa più forte (LTP).', parts: ['ca', 'cam', 'ins', 'psd'], val: -10 },
    { testo: 'Clinica: troppo Ca²⁺ attraverso gli NMDA porta a eccitotossicità (ictus, neurodegenerazione); la memantina (Alzheimer) e la ketamina (anestesia, depressione) bloccano il poro.', parts: ['nmda', 'ca'], val: -30 }
  ]
};

/* ---------- R4: GABA-A e GABA-B ---------- */
F.gaba = {
  titolo: 'I recettori del GABA e i loro farmaci', gruppo: 'Recettori fondamentali', w: 900, h: 520, corso: 'nb',
  didascalia: 'A sinistra il GABA-A, canale Cys-loop per il cloro (di solito 2α, 2β, γ). Il GABA si lega tra α e β; altri siti allosterici legano benzodiazepine (tra α e γ), barbiturici, neurosteroidi, anestetici ed etanolo, che aumentano la corrente. Il Cl⁻ entra e iperpolarizza (IPSP rapido). A destra il GABA-B, un GPCR dimerico (GABA-B1 + B2) accoppiato a Gi/o: il βγ apre i canali K⁺ GIRK e chiude i canali Ca²⁺ presinaptici (IPSP lento, meno rilascio).',
  toggles: [['drug', 'Siti dei farmaci']],
  svg() {
    let s = arrowDefs + memb(20, 880, 210, 60);
    s += T(30, 40, 'Esterno', 'start', 'pan') + T(30, 500, 'Interno', 'start', 'pan');
    const subs = [['α', '#ffc9c9', '#c92a2a'], ['γ', '#d0ebff', '#1c7ed6'], ['β', '#d3f9d8', '#2b8a3e'], ['α', '#ffc9c9', '#c92a2a'], ['β', '#d3f9d8', '#2b8a3e']];
    s += P('gabaA', subs.map(([n, f, st], i) => `<path d="M${120 + i * 44} 280V210C${120 + i * 44} 160 ${150 + i * 44} 130 ${150 + i * 44} 130C${150 + i * 44} 130 ${160 + i * 44} 160 ${158 + i * 44} 210V280C${158 + i * 44} 310 ${120 + i * 44} 310 ${120 + i * 44} 280Z" fill="${f}" stroke="${st}"/><text class="tt" x="${139 + i * 44}" y="180" text-anchor="middle">${n}</text>`).join(''));
    s += P('gab', `<circle cx="250" cy="156" r="8" fill="#7048e8"/><circle cx="294" cy="156" r="8" fill="#7048e8"/>`) + LT('gab', 272, 92, 'GABA (siti α-β)', 'middle', 'sm');
    s += `<path d="M252 148L266 100M292 148L278 100" stroke="#7048e8" stroke-width="1"/>`;
    s += P('bzd', `<g class="drugg"><rect x="153" y="140" width="16" height="16" rx="3" fill="#f08c00" stroke="#a8560f"/></g>`) ;
    s += P('barb', `<g class="drugg"><rect x="200" y="230" width="16" height="16" rx="3" fill="#e64980" stroke="#a61e4d"/></g>`);
    s += P('ster', `<g class="drugg"><path d="M330 236l8 -8l8 8l-8 8z" fill="#20c997" stroke="#087f5b"/></g>`);
    s += `<g class="drugg">${T(190, 238, 'barb.', 'end', 'hn')}${T(352, 260, 'neurosteroidi', 'start', 'hn')}</g>`;
    s += `${arr(228, 60, 228, 360, '#2f9e44', 2.6)}${T(240, 380, 'Cl⁻ entra → iperpolarizza', 'start', 'tt')}`;
    /* GABA-B */
    let r1 = '', r2 = ''; for (let j = 0; j < 7; j++) { r1 += hx(520 + j * 10, 206, 9, 68, '#d0bfff', '#5f3dc4'); r2 += hx(600 + j * 10, 206, 9, 68, '#b197fc', '#5f3dc4'); }
    s += P('gabaB', r1 + r2 + `<path d="M530 206C510 150 540 110 560 110C580 110 590 150 570 206" fill="#e5dbff" stroke="#5f3dc4"/><circle cx="555" cy="140" r="8" fill="#7048e8"/>${T(550, 300, 'B1', 'middle', 'hn')}${T(630, 300, 'B2', 'middle', 'hn')}`);
    s += P('gio', ell(650, 330, 24, 13, '#e64980', '#a61e4d', 'Gαi/o') + ell(706, 320, 18, 11, '#fcc2d7', '#a61e4d', 'βγ'));
    s += P('girk', [0, 1, 2, 3].map(j => hx(770 + j * 13, 206, 12, 68, '#ffc9c9', '#c92a2a')).join('') + `${arr(790, 300, 790, 150, '#c2255c', 2.4)}${T(804, 160, 'K⁺ esce', 'start', 'tt')}${T(812, 300, 'GIRK', 'start', 'hn')}`);
    s += `<path d="M722 318C740 310 756 296 766 284" stroke="#2f9e44" stroke-width="1.6" fill="none" marker-end="url(#tvA)"/>`;
    s += P('acB', ell(640, 410, 50, 14, '#ffe066', '#a69400', 'adenilato ciclasi')) + `<path d="M648 344L644 392" stroke="#e03131" stroke-width="1.6" marker-end="url(#tvT)"/>`;
    s += L('gabaA', 120, 280, 80, 340, 'GABA-A\n(canale del Cl⁻)', 'middle');
    s += L('gabaB', 590, 120, 640, 70, 'GABA-B (GPCR dimerico)', 'start');
    s += L('bzd', 158, 140, 110, 100, 'Benzodiazepine\n(α-γ)', 'middle');
    return s;
  },
  parts: {
    gabaA: ['Recettore GABA-A', 'Pentamero (tipicamente 2α1, 2β2, γ2) che forma un canale per il Cl⁻. Sinaptico (inibizione fasica) o extrasinaptico con subunità δ (inibizione tonica, sensibile a neurosteroidi ed etanolo). Nei neuroni immaturi il Cl⁻ interno è alto (NKCC1) e il GABA depolarizza.'],
    gab: ['Siti del GABA', 'Alle due interfacce β-α: servono due GABA per l\'apertura massima. Agonista: muscimolo; antagonisti: bicucullina (competitiva), picrotossina (nel poro).'],
    bzd: ['Sito delle benzodiazepine', 'All\'interfaccia α-γ: diazepam, lorazepam, midazolam aumentano la frequenza di apertura (solo se c\'è GABA). Antagonista: flumazenil. Z-drugs (zolpidem) preferiscono α1. Gli α4/α6 sono insensibili.'],
    barb: ['Sito dei barbiturici', 'Nelle eliche transmembrana: aumentano la durata dell\'apertura; ad alte dosi aprono il canale da soli (più pericolosi in sovradosaggio). Anche propofol ed etomidato agiscono qui.'],
    ster: ['Neurosteroidi', 'Allopregnanolone e ganaxolone: potenti modulatori positivi, soprattutto dei recettori extrasinaptici δ (brexanolone per la depressione post-partum).'],
    gabaB: ['Recettore GABA-B', 'GPCR di classe C, eterodimero obbligato: B1 lega il GABA, B2 attiva la proteina G. Agonista: baclofen (spasticità).'],
    gio: ['Proteina Gi/o', 'Il βγ apre i GIRK e chiude i canali Ca²⁺ presinaptici; la Gαi inibisce l\'adenilato ciclasi.'],
    girk: ['Canali GIRK', 'Canali K⁺ a rettificazione entrante attivati dal βγ: il K⁺ esce e la cellula si iperpolarizza lentamente (IPSP lento).'],
    acB: ['Adenilato ciclasi', 'Inibita dalla Gαi: meno cAMP e meno PKA.']
  },
  passi: [
    { testo: 'Il GABA-A è un canale Cys-loop di cinque subunità (2α, 2β, γ). Due GABA si legano tra α e β e il canale fa entrare Cl⁻: iperpolarizzazione rapida.', parts: ['gabaA', 'gab'] },
    { testo: 'Le benzodiazepine si legano tra α e γ e aumentano la frequenza di apertura, ma solo in presenza di GABA: sono più sicure dei barbiturici.', parts: ['bzd'], cls: 'drug' },
    { testo: 'Barbiturici, propofol, neurosteroidi, anestetici volatili ed etanolo legano siti nelle eliche e aumentano la corrente di Cl⁻.', parts: ['barb', 'ster'], cls: 'drug' },
    { testo: 'Il GABA-B è un GPCR dimerico: B1 lega il GABA, B2 attiva la proteina Gi/o.', parts: ['gabaB', 'gio'] },
    { testo: 'Il βγ apre i canali GIRK (esce K⁺, IPSP lento) e nel terminale chiude i canali Ca²⁺ (meno rilascio); la Gαi inibisce l\'adenilato ciclasi. Baclofen è un agonista GABA-B.', parts: ['gio', 'girk', 'acB'] }
  ]
};

/* ---------- R5: ciclo della proteina G ---------- */
F.gciclo = {
  titolo: 'Il ciclo della proteina G e le tre vie principali', gruppo: 'Recettori fondamentali', w: 900, h: 560, corso: 'nb',
  didascalia: 'In alto il ciclo: a riposo la Gα lega GDP ed è unita a βγ. Il recettore attivato dal ligando fa da GEF: la Gα scambia GDP con GTP e si separa da βγ. Gα-GTP e βγ regolano i loro effettori finché la Gα idrolizza il GTP (accelerata dalle proteine RGS) e si riassocia. In basso le tre vie: Gs attiva l\'adenilato ciclasi (cAMP → PKA), Gi la inibisce (e il βγ apre i GIRK), Gq attiva la fosfolipasi Cβ (IP₃ → Ca²⁺, DAG → PKC).',
  svg() {
    let s = arrowDefs + memb(20, 880, 120, 50);
    s += T(30, 40, 'Esterno', 'start', 'pan');
    let r = ''; for (let j = 0; j < 7; j++) r += hx(90 + j * 11, 114, 10, 62, '#91a7ff', '#3b5bdb');
    s += P('rec', r + `<path d="M118 100l8 -10l8 10z" fill="#ff922b" stroke="#d9480f"/>`);
    s += P('lgd', `<path d="M118 70l8 -10l8 10z" fill="#ff922b" stroke="#d9480f"/>${T(146, 72, 'ligando', 'start', 'sm')}`) + `<path d="M126 74V88" stroke="#d9480f" marker-end="url(#tvA)"/>`;
    const tri = (x, lab) => ell(x, 200, 22, 13, '#e64980', '#a61e4d', lab) + ell(x + 34, 196, 14, 10, '#fcc2d7', '#a61e4d', 'βγ');
    s += P('rest', tri(160, 'GDP'));
    s += P('gtp', ell(330, 204, 26, 13, '#e64980', '#a61e4d', 'GTP') + ell(400, 186, 16, 11, '#fcc2d7', '#a61e4d', 'βγ'));
    s += P('rgs', ell(520, 250, 30, 12, '#d8f5a2', '#5c940d', 'RGS')) + `<path d="M500 240C440 250 380 240 350 220" stroke="#5c940d" stroke-width="1.4" fill="none" marker-end="url(#tvA)"/>`;
    s += `<path id="gc-1" d="M186 210C230 240 280 230 306 214" stroke="#2f9e44" stroke-width="2" fill="none" marker-end="url(#tvA)"/>${T(240, 248, 'GDP → GTP', 'middle', 'sm')}`;
    s += `<path id="gc-2" d="M340 190C420 140 560 150 620 190C650 220 600 280 520 290C380 300 260 290 190 222" stroke="#868e96" stroke-width="1.4" stroke-dasharray="5 4" fill="none" marker-end="url(#tvA)"/>${T(640, 230, 'idrolisi del GTP,', 'start', 'sm')}${T(640, 244, 'riassociazione', 'start', 'sm')}`;
    /* tre vie */
    const col = (x, k, t) => `<rect x="${x}" y="320" width="270" height="220" rx="10" fill="#fffdf8" stroke="#ccc"/>` + T(x + 135, 342, t, 'middle', 'tt');
    s += col(20, 'gs', 'Gs') + col(315, 'gi', 'Gi/o') + col(610, 'gq', 'Gq/11');
    s += P('gs', ell(80, 380, 24, 12, '#e64980', '#a61e4d', 'αs') + ell(200, 380, 50, 14, '#ffe066', '#a69400', 'adenilato ciclasi') + ell(200, 430, 30, 12, '#ffa94d', '#d9480f', 'cAMP') + ell(200, 480, 30, 12, '#d0ebff', '#1c7ed6', 'PKA') + arr(106, 380, 146, 380, '#2f9e44', 1.6) + arr(200, 394, 200, 414, '#2f9e44', 1.4) + arr(200, 444, 200, 464, '#2f9e44', 1.4) + T(155, 520, 'β1, D1, 5-HT4, H2, A2A', 'middle', 'sm'));
    s += P('gi', ell(375, 380, 24, 12, '#e64980', '#a61e4d', 'αi') + ell(500, 380, 50, 14, '#ffe066', '#a69400', 'adenilato ciclasi') + `<path d="M401 380H446" stroke="#e03131" stroke-width="1.6" marker-end="url(#tvT)"/>` + ell(375, 440, 18, 11, '#fcc2d7', '#a61e4d', 'βγ') + ell(500, 440, 40, 12, '#ffc9c9', '#c92a2a', 'GIRK, CaV') + arr(395, 440, 456, 440, '#2f9e44', 1.6) + T(450, 520, 'α2, D2, M2, μ, GABA-B, 5-HT1A', 'middle', 'sm'));
    s += P('gq', ell(670, 380, 24, 12, '#e64980', '#a61e4d', 'αq') + ell(790, 380, 34, 14, '#ffe066', '#a69400', 'PLCβ') + ell(730, 440, 22, 11, '#fff3bf', '#a69400', 'IP₃') + ell(840, 440, 24, 11, '#fff3bf', '#a69400', 'DAG') + ell(730, 486, 30, 11, '#a5d8ff', '#1864ab', 'Ca²⁺') + ell(840, 486, 24, 11, '#d0ebff', '#1c7ed6', 'PKC') + arr(696, 380, 752, 380, '#2f9e44', 1.6) + arr(778, 394, 740, 426, '#2f9e44', 1.4) + arr(802, 394, 832, 426, '#2f9e44', 1.4) + arr(730, 452, 730, 472, '#2f9e44', 1.4) + arr(840, 452, 840, 472, '#2f9e44', 1.4) + T(745, 520, 'α1, M1, M3, H1, 5-HT2A, mGluR1/5', 'middle', 'sm'));
    s += L('rec', 156, 140, 230, 96, 'Recettore (GEF)', 'start');
    s += L('rest', 160, 213, 110, 260, 'Gαβγ a riposo', 'middle');
    s += L('gtp', 352, 210, 380, 260, 'Gα-GTP + βγ attivi', 'start');
    return s;
  },
  parts: {
    rec: ['Recettore accoppiato a proteine G', 'Il ligando stabilizza la conformazione attiva (TM6 si sposta in fuori) e il recettore catalizza lo scambio GDP/GTP sulla Gα: funziona da GEF.'],
    lgd: ['Ligando', 'Agonista pieno, parziale, inverso; antagonista neutro.'],
    rest: ['Eterotrimero a riposo', 'Gα-GDP legata a βγ, ancorata alla membrana da lipidi.'],
    gtp: ['Gα-GTP e βγ', 'Separati, regolano ciascuno i propri effettori. Un recettore attiva molte proteine G: amplificazione.'],
    rgs: ['Proteine RGS', 'Accelerano l\'attività GTPasica della Gα e spengono il segnale (RGS9 nella retina, RGS4 nel cervello). La tossina colerica blocca l\'idrolisi di Gαs (sempre attiva); la tossina della pertosse blocca l\'accoppiamento di Gαi.'],
    gs: ['Via Gs', 'Gαs attiva l\'adenilato ciclasi: cAMP → PKA → fosforilazione di canali, enzimi e CREB (trascrizione). Il cAMP è degradato dalle fosfodiesterasi.'],
    gi: ['Via Gi/o', 'Gαi inibisce l\'adenilato ciclasi; il βγ apre i GIRK (iperpolarizzazione) e chiude i canali Ca²⁺ (meno rilascio). Tipica degli autorecettori e degli oppioidi.'],
    gq: ['Via Gq/11', 'Gαq attiva la PLCβ che taglia il PIP₂ in IP₃ (libera Ca²⁺ dal reticolo) e DAG (attiva la PKC con il Ca²⁺).']
  },
  passi: [
    { testo: 'A riposo la Gα lega GDP ed è unita al dimero βγ.', parts: ['rest'] },
    { testo: 'Il ligando attiva il recettore, che fa da GEF: la Gα rilascia il GDP e lega il GTP.', parts: ['lgd', 'rec', 'rest'], pulse: ['gc-1'] },
    { testo: 'Gα-GTP e βγ si separano e regolano i loro effettori. Un recettore attiva molte proteine G: amplificazione.', parts: ['gtp'] },
    { testo: 'La Gα idrolizza il GTP (le RGS accelerano) e torna a riunirsi con βγ: il segnale si spegne. Poi GRK e arrestina desensibilizzano il recettore.', parts: ['rgs', 'gtp', 'rest'], pulse: ['gc-2'] },
    { testo: 'Gs attiva l\'adenilato ciclasi: cAMP → PKA (β1, D1, 5-HT4, H2).', parts: ['gs'] },
    { testo: 'Gi/o inibisce l\'adenilato ciclasi e con il βγ apre i GIRK e chiude i canali Ca²⁺ (α2, D2, M2, oppioidi, GABA-B).', parts: ['gi'] },
    { testo: 'Gq attiva la PLCβ: IP₃ libera Ca²⁺, DAG attiva la PKC (α1, M1, M3, H1, 5-HT2A, mGluR1/5).', parts: ['gq'] }
  ]
};

/* ---------- simulazione Hodgkin-Huxley (assone gigante di calamaro, riposo −65 mV) ---------- */
function hhSim(o = {}) {
  const gNa0 = o.ttx ? 0 : 120, gK0 = o.tea ? 3.6 : 36, gL = 0.3, ENa = 50, EK = -77, EL = -54.387, dt = 0.01, Tm = 14;
  const pulses = o.pulses || [[1, 0.5, 40]];
  const an = V => Math.abs(V + 55) < 1e-6 ? 0.1 : 0.01 * (V + 55) / (1 - Math.exp(-(V + 55) / 10)), bn = V => 0.125 * Math.exp(-(V + 65) / 80);
  const am = V => Math.abs(V + 40) < 1e-6 ? 1 : 0.1 * (V + 40) / (1 - Math.exp(-(V + 40) / 10)), bm = V => 4 * Math.exp(-(V + 65) / 18);
  const ah = V => 0.07 * Math.exp(-(V + 65) / 20), bh = V => 1 / (1 + Math.exp(-(V + 35) / 10));
  let V = -65, m = am(V) / (am(V) + bm(V)), h = ah(V) / (ah(V) + bh(V)), n = an(V) / (an(V) + bn(V));
  const out = [];
  for (let i = 0; i <= Tm / dt; i++) {
    const t = i * dt, I = pulses.reduce((s, [t0, d, a]) => s + (t >= t0 && t < t0 + d ? a : 0), 0);
    const gNa = gNa0 * m * m * m * h, gK = gK0 * n * n * n * n;
    if (i % 5 === 0) out.push({ t, V, m, h, n, gNa, gK, I });
    const dV = I - gNa * (V - ENa) - gK * (V - EK) - gL * (V - EL);
    m += dt * (am(V) * (1 - m) - bm(V) * m); h += dt * (ah(V) * (1 - h) - bh(V) * h); n += dt * (an(V) * (1 - n) - bn(V) * n); V += dt * dV;
  }
  return out;
}
/* colore approssimato di una lunghezza d'onda (380–700 nm) */
function wl2rgb(l) {
  let r = 0, g = 0, b = 0;
  if (l < 440) { r = (440 - l) / 60; b = 1; } else if (l < 490) { g = (l - 440) / 50; b = 1; } else if (l < 510) { g = 1; b = (510 - l) / 20; }
  else if (l < 580) { r = (l - 510) / 70; g = 1; } else if (l < 645) { r = 1; g = (645 - l) / 65; } else r = 1;
  const f = l < 420 ? 0.3 + 0.7 * (l - 380) / 40 : l > 680 ? 0.3 + 0.7 * (700 - l) / 20 : 1;
  const c = v => Math.round(255 * Math.pow(Math.max(0, v * f), 0.8));
  return `rgb(${c(r)},${c(g)},${c(b)})`;
}

/* ---------- UDITO 2: orecchio e coclea srotolata ---------- */
F.orecchio = {
  titolo: 'L\'orecchio e la coclea: dal suono all\'onda viaggiante', gruppo: 'Udito', w: 900, h: 600, corso: 'nb',
  didascalia: '(A) Orecchio esterno, medio e interno, con la coclea disegnata srotolata: la staffa spinge la finestra ovale, l\'onda di pressione corre nella scala vestibolare, gira all\'elicotrema e scarica sulla finestra rotonda. (B) La differenza di pressione tra le scale fa vibrare la membrana basilare con un\'onda viaggiante che ha il massimo in un punto preciso: acuti alla base, gravi all\'apice (tonotopia). Usa il cursore della frequenza.',
  controls(ctl, svg) {
    ctl.innerHTML = `<label class="tavsl">Frequenza <span class="mut small">20 Hz</span><input type="range" min="0" max="1" step="0.005" value="0.6" aria-label="Frequenza del suono"><span class="mut small">20 kHz</span></label>`;
    const inp = ctl.querySelector('input'), x0 = 380, x1 = 860, base = 430;
    const fOf = u => 20 * Math.pow(1000, u), uOf = f => Math.log(f / 20) / Math.log(1000);
    const pos = f => { const xa = Math.log10(f / 165.4 + 0.88) / 2.1; return x1 - Math.max(0, Math.min(1, xa)) * (x1 - x0); };
    const set = v => {
      const f = typeof v === 'number' && v > 1 ? v : fOf(+v); inp.value = uOf(f).toFixed(3);
      const p = pos(f); let d = '', e1 = '', e2 = '';
      for (let x = x0; x <= x1; x += 2) {
        const sg = x < p ? 110 : 22, e = 46 * Math.exp(-Math.pow((x - p) / sg, 2)), ph = 2 * Math.PI * 3.5 * Math.pow(Math.max(0, x - x0) / Math.max(30, p - x0), 1.4);
        d += `${x === x0 ? 'M' : 'L'}${x} ${(base - e * Math.sin(ph)).toFixed(1)}`; e1 += `${x === x0 ? 'M' : 'L'}${x} ${(base - e).toFixed(1)}`; e2 += `${x === x0 ? 'M' : 'L'}${x} ${(base + e).toFixed(1)}`;
      }
      const q = s => svg.querySelector(s);
      q('#or-wave').setAttribute('d', d); q('#or-e1').setAttribute('d', e1); q('#or-e2').setAttribute('d', e2);
      q('#or-mk').setAttribute('transform', `translate(${(p - x0).toFixed(1)} 0)`);
      const mm = 35 * (p - x0) / (x1 - x0);
      q('#or-f').textContent = `Frequenza: ${f >= 1000 ? (f / 1000).toFixed(1).replace('.', ',') + ' kHz' : Math.round(f) + ' Hz'}`;
      q('#or-x').textContent = `Massimo a ${mm.toFixed(0)} mm dalla base (su 35)`;
      q('#or-z').textContent = `Zona attivata: ${mm < 10 ? 'base, stretta e rigida' : mm < 24 ? 'giro medio' : 'apice, largo e flessibile'}`;
    };
    inp.oninput = () => set(+inp.value); set(1000); return set;
  },
  svg() {
    let s = arrowDefs + T(20, 34, 'A', 'start', 'pan') + T(20, 344, 'B', 'start', 'pan');
    /* orecchio esterno */
    s += P('pinna', `<path d="M70 96C30 100 18 150 30 196C40 240 60 262 82 262C92 240 76 226 78 206C60 196 54 160 66 140C74 126 88 132 90 150L92 150C96 112 92 94 70 96Z" fill="${C.tis}" stroke="${C.out}" stroke-width="1.4"/>`);
    s += P('cae', `<path d="M86 150H232V178H86Z" fill="${C.tis2}" stroke="${C.out}" stroke-width="1.2"/>`);
    s += P('timp', `<path d="M232 128L244 200" stroke="#c0392b" stroke-width="4" stroke-linecap="round"/>`);
    /* orecchio medio */
    s += `<rect x="236" y="96" width="126" height="154" rx="18" fill="#eef6fb" stroke="#9fb7c6" stroke-dasharray="5 4"/>`;
    s += P('mart', `<path d="M240 164L266 116" stroke="#a08e6c" stroke-width="6" stroke-linecap="round"/><circle cx="270" cy="110" r="10" fill="${C.bone}" stroke="${C.boneo}" stroke-width="1.4"/>`);
    s += P('inc', `<path d="M284 104C296 98 306 102 306 112L300 150" stroke="#a08e6c" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="290" cy="106" r="9" fill="${C.bone}" stroke="${C.boneo}" stroke-width="1.4"/>`);
    s += P('staf', `<path d="M300 150L346 134M300 152L346 160" stroke="#a08e6c" stroke-width="4" stroke-linecap="round"/><rect x="346" y="128" width="8" height="38" rx="2" fill="${C.bone}" stroke="${C.boneo}"/>`);
    s += P('tuba', `<path d="M290 250L318 304L336 300L312 250Z" fill="#eef6fb" stroke="#9fb7c6"/>`);
    /* coclea srotolata */
    s += `<rect x="356" y="100" width="512" height="140" rx="14" fill="#e7e0d0" stroke="${C.boneo}" stroke-width="1.4"/>`;
    s += P('sv', `<path d="M362 108H850C858 108 862 112 862 120V160H838V162H362Z" fill="#fbf4e4" stroke="#b9a988"/>`);
    s += P('sm', `<path d="M362 162H838V178H362Z" fill="#d5edf7" stroke="#7fb3cc"/>`);
    s += P('st', `<path d="M362 178H838V176H862V220C862 228 858 232 850 232H362Z" fill="#fbf4e4" stroke="#b9a988"/>`);
    s += P('heli', `<path d="M838 160H862V180H838Z" fill="#fbf4e4"/><path d="M846 150C856 160 856 180 846 190" stroke="#8a7a5c" stroke-width="1.4" fill="none" marker-end="url(#tvA)"/>`);
    s += P('bmA', `<path d="M362 178H838" stroke="${C.teal}" stroke-width="3"/>`);
    s += P('ow', `<path d="M358 124V166" stroke="#1971c2" stroke-width="4"/>`);
    s += P('rw', `<path d="M360 192C352 200 352 216 360 224" stroke="#1971c2" stroke-width="3" fill="none"/>`);
    s += `<path d="M420 134H800" stroke="#c2410c" stroke-width="1.4" stroke-dasharray="6 4" marker-end="url(#tvA)"/><path d="M800 206H420" stroke="#c2410c" stroke-width="1.4" stroke-dasharray="6 4" marker-end="url(#tvA)"/>`;
    s += LT('sv', 600, 124, 'Scala vestibolare (perilinfa)', 'middle', 'sm') + LT('sm', 600, 170, 'Scala media (endolinfa)', 'middle', 'sm') + LT('st', 600, 220, 'Scala timpanica (perilinfa)', 'middle', 'sm');
    s += `<path id="or-p1" d="M40 164H232L266 116L292 106L300 150L350 147" fill="none" stroke="none"/><path id="or-p2" d="M366 132H840C856 132 856 204 840 204H366" fill="none" stroke="none"/>`;
    s += L('pinna', 46, 120, 40, 62, 'Padiglione', 'middle');
    s += L('cae', 150, 178, 150, 244, 'Canale uditivo\nesterno', 'middle');
    s += L('timp', 240, 196, 246, 290, 'Membrana\ntimpanica', 'middle');
    s += L('mart', 266, 104, 226, 52, 'Martello', 'end');
    s += L('inc', 292, 98, 296, 52, 'Incudine', 'middle');
    s += L('staf', 326, 144, 344, 76, 'Staffa', 'middle');
    s += L('ow', 358, 128, 392, 82, 'Finestra ovale', 'start');
    s += L('rw', 356, 216, 392, 272, 'Finestra rotonda', 'start');
    s += L('tuba', 326, 298, 346, 306, 'Tuba di Eustachio', 'start');
    s += L('heli', 852, 150, 852, 74, 'Elicotrema', 'middle');
    s += L('bmA', 700, 178, 700, 272, 'Membrana basilare', 'middle');
    s += T(420, 256, 'base', 'start', 'side') + T(856, 256, 'apice', 'end', 'side');
    /* pannello B */
    s += `<path d="M20 322H880" stroke="#ccc"/>`;
    s += `<g transform="translate(40 372)"><rect width="300" height="110" rx="10" fill="#fffdf8" stroke="#ccc"/><text id="or-f" class="dn" x="16" y="30"></text><text id="or-x" class="tt" x="16" y="58"></text><text id="or-z" class="tt" x="16" y="84"></text></g>`;
    s += T(40, 516, 'Ogni punto della membrana risponde meglio a una', 'start', 'sm') + T(40, 532, 'frequenza: la mappa (tonotopia) resta fino ad A1.', 'start', 'sm');
    s += T(380, 356, 'Onda viaggiante sulla membrana basilare (vista di lato)', 'start', 'tt');
    s += `<path d="M380 430H860" stroke="#bbb"/>`;
    s += P('wave', `<path id="or-e1" d="" stroke="#868e96" stroke-dasharray="3 3" fill="none"/><path id="or-e2" d="" stroke="#868e96" stroke-dasharray="3 3" fill="none"/><path id="or-wave" d="" stroke="${C.teal}" stroke-width="2.4" fill="none"/>`);
    s += P('bmw', `<path d="M380 506L860 490V546L380 518Z" fill="#c3e6e6" stroke="#2f7373"/>`);
    s += `<g id="or-mk"><path d="M380 384V550" stroke="#c2410c" stroke-width="1.4" stroke-dasharray="5 3"/></g>`;
    const xs = f => { const xa = Math.log10(f / 165.4 + 0.88) / 2.1; return 860 - xa * 480; };
    s += P('tono', [[16000, '16 kHz'], [4000, '4 kHz'], [1000, '1 kHz'], [250, '250 Hz'], [50, '50 Hz']].map(([f, t]) => `<path d="M${xs(f).toFixed(1)} 550V558" stroke="#555"/>${T(xs(f).toFixed(1), 574, t, 'middle', 'sm')}`).join(''));
    s += L('bmw', 600, 512, 560, 470, 'Membrana basilare\n(vista dall\'alto)', 'end');
    return s;
  },
  parts: {
    pinna: ['Padiglione auricolare', 'Raccoglie il suono e, con le sue pieghe, filtra le frequenze in modo diverso secondo la direzione: aiuta a localizzare il suono in elevazione.'],
    cae: ['Canale uditivo esterno', 'Tubo di circa 2,5 cm che risuona tra 2 e 5 kHz: amplifica le frequenze della voce.'],
    timp: ['Membrana timpanica', 'Vibra con le onde di pressione dell\'aria e trasmette il movimento al martello.'],
    mart: ['Martello', 'Primo ossicino, attaccato al timpano. Il muscolo tensore del timpano (V nervo cranico) lo irrigidisce.'],
    inc: ['Incudine', 'Ossicino intermedio: con il martello fa da leva (guadagno circa 1,3).'],
    staf: ['Staffa', 'Ultimo ossicino: la sua platina spinge la finestra ovale. Il muscolo stapedio (VII) la frena con i suoni forti (riflesso stapediale). Nell\'otosclerosi si fissa e l\'udito cala.'],
    tuba: ['Tuba di Eustachio', 'Collega l\'orecchio medio alla faringe: equilibra la pressione dell\'aria ai due lati del timpano.'],
    ow: ['Finestra ovale', 'Membrana tra orecchio medio e scala vestibolare. Il timpano è circa 17 volte più grande: con la leva degli ossicini la pressione aumenta di circa 20 volte. Compensa il passaggio dall\'aria al liquido (adattamento di impedenza).'],
    rw: ['Finestra rotonda', 'Membrana alla fine della scala timpanica: si gonfia verso l\'orecchio medio quando la staffa spinge, perché il liquido non si comprime.'],
    sv: ['Scala vestibolare', 'Perilinfa (Na⁺ alto, come il liquido extracellulare). Riceve l\'onda di pressione dalla finestra ovale.'],
    sm: ['Scala media', 'Endolinfa ricca di K⁺, a +80 mV. Contiene l\'organo del Corti sulla membrana basilare.'],
    st: ['Scala timpanica', 'Perilinfa: riporta l\'onda di pressione alla finestra rotonda.'],
    heli: ['Elicotrema', 'Passaggio all\'apice della coclea in cui scala vestibolare e scala timpanica comunicano.'],
    bmA: ['Membrana basilare', 'Separa scala media e timpanica: la differenza di pressione tra le scale la fa vibrare.'],
    wave: ['Onda viaggiante', 'Scoperta da von Békésy: parte dalla base, cresce fino al punto in cui la rigidità della membrana è adatta alla frequenza, poi si spegne di colpo. Le cellule ciliate esterne affinano e amplificano il picco.'],
    bmw: ['Membrana basilare (vista dall\'alto)', 'Alla base è stretta (circa 0,1 mm) e rigida, all\'apice larga (circa 0,5 mm) e flessibile: per questo gli acuti hanno il massimo vicino alla base e i gravi vicino all\'apice.'],
    tono: ['Mappa tonotopica', 'Ogni posizione corrisponde a una frequenza caratteristica (funzione di Greenwood). La mappa si conserva nel nucleo cocleare, nel collicolo inferiore, nel genicolato mediale e nella corteccia uditiva primaria.']
  },
  passi: [
    { testo: 'Il padiglione e il canale uditivo convogliano il suono sulla membrana timpanica, che vibra.', parts: ['pinna', 'cae', 'timp'], pulse: ['or-p1'] },
    { testo: 'Martello, incudine e staffa portano la vibrazione alla finestra ovale. Dato che il timpano è più grande della finestra ovale e gli ossicini fanno da leva, la pressione aumenta di circa 20 volte: così il suono passa dall\'aria al liquido senza perdersi.', parts: ['mart', 'inc', 'staf', 'ow'], pulse: ['or-p1'] },
    { testo: 'La staffa spinge la perilinfa della scala vestibolare. L\'onda di pressione arriva all\'elicotrema, torna nella scala timpanica e fa gonfiare la finestra rotonda.', parts: ['ow', 'sv', 'heli', 'st', 'rw'], pulse: ['or-p2'] },
    { testo: 'La differenza di pressione tra le scale fa vibrare la membrana basilare: un\'onda viaggiante che cresce fino a un punto preciso e poi si spegne. Con 1 kHz il massimo è a metà della coclea.', parts: ['bmA', 'wave', 'bmw'], val: 1000 },
    { testo: 'I suoni acuti hanno il massimo alla base, dove la membrana è stretta e rigida.', parts: ['wave', 'bmw', 'tono'], val: 8000 },
    { testo: 'I suoni gravi viaggiano fino all\'apice, dove la membrana è larga e flessibile. È la tonotopia, che si conserva fino alla corteccia uditiva.', parts: ['wave', 'bmw', 'tono'], val: 150 },
    { testo: 'La tuba di Eustachio equilibra la pressione dell\'orecchio medio (per esempio in aereo). Se l\'orecchio medio non trasmette (otite, otosclerosi) la sordità è di trasmissione; se il danno è nella coclea o nel nervo è neurosensoriale.', parts: ['tuba', 'staf'] }
  ]
};

/* ---------- VISTA: coni e visione dei colori ---------- */
F.coni = {
  titolo: 'I coni e la visione dei colori', gruppo: 'Vista', w: 900, h: 560, corso: 'nb',
  didascalia: 'A sinistra i tre tipi di coni (S, M, L): il segmento esterno è fatto di pieghe della membrana, non di dischi separati. A destra la sensibilità spettrale delle tre opsine (la linea tratteggiata è il bastoncello). Ogni lunghezza d\'onda attiva i tre coni in un rapporto diverso: il cervello confronta le risposte (canali opponenti) e ne ricava il colore. Usa il cursore o simula la deuteranopia.',
  controls(ctl, svg) {
    ctl.innerHTML = `<label class="tavsl">Lunghezza d'onda <span class="mut small">400 nm</span><input type="range" min="400" max="700" step="2" value="580" aria-label="Lunghezza d'onda"><span class="mut small">700 nm</span></label><label class="chk"><input type="checkbox"> Deuteranopia (manca il cono M)</label>`;
    const inp = ctl.querySelector('input[type=range]'), dt = ctl.querySelector('input[type=checkbox]');
    const S = l => Math.exp(-Math.pow((l - 420) / 32, 2) / 2), M = l => Math.exp(-Math.pow((l - 530) / 42, 2) / 2), Lc = l => Math.exp(-Math.pow((l - 560) / 46, 2) / 2);
    const nm = l => l < 450 ? 'viola' : l < 490 ? 'blu' : l < 510 ? 'ciano' : l < 565 ? 'verde' : l < 590 ? 'giallo' : l < 620 ? 'arancione' : 'rosso';
    const set = v => {
      const l = Math.max(400, Math.min(700, +v)); inp.value = l; const de = dt.checked;
      const s = S(l), m = de ? 0 : M(l), L = Lc(l), q = id => svg.querySelector(id), X = 360 + (l - 400) / 300 * 500;
      q('#co-cur').setAttribute('transform', `translate(${(X - 360).toFixed(1)} 0)`);
      [['S', s, '#co-dS'], ['M', m, '#co-dM'], ['L', L, '#co-dL']].forEach(([k, a, id]) => { q(id).setAttribute('cx', X.toFixed(1)); q(id).setAttribute('cy', (370 - a * 250).toFixed(1)); q('#co-b' + k).setAttribute('width', (60 * a).toFixed(1)); q('#co-o' + k).setAttribute('fill-opacity', (0.15 + 0.85 * a).toFixed(2)); });
      q('#co-dM').style.display = de ? 'none' : ''; q('#co-cM').style.opacity = de ? 0.15 : 1; q('#co-gM').style.opacity = de ? 0.2 : 1;
      q('#co-sw').setAttribute('fill', wl2rgb(l));
      q('#co-lam').textContent = `λ = ${l} nm`;
      q('#co-act').textContent = `Risposta dei coni: S ${s.toFixed(2)} · M ${m.toFixed(2)} · L ${L.toFixed(2)}`;
      const rg = L - m, by = s - (L + m) / 2;
      q('#co-opp').textContent = de ? `Rosso-verde (L−M): canale assente · blu-giallo: ${by >= 0 ? '+' : '−'}${Math.abs(by).toFixed(2)}` : `Rosso-verde (L−M): ${rg >= 0 ? '+' : '−'}${Math.abs(rg).toFixed(2)} · blu-giallo (S−(L+M)/2): ${by >= 0 ? '+' : '−'}${Math.abs(by).toFixed(2)}`;
      q('#co-per').textContent = 'Si vede: ' + (de ? (l < 490 ? 'blu' : l < 500 ? 'grigio (punto neutro)' : 'giallo, più o meno luminoso') : nm(l));
    };
    inp.oninput = () => set(inp.value); dt.onchange = () => set(inp.value); set(580); return set;
  },
  svg() {
    let s = arrowDefs + T(20, 34, 'A', 'start', 'pan') + T(330, 34, 'B', 'start', 'pan');
    const cone = (x, col, dark, k, id) => {
      let f = ''; for (let y = 118; y < 206; y += 7) { const hw = 4 + (y - 110) * 0.11; f += `<path d="M${x - hw} ${y}H${x + hw - 3}" stroke="${dark}" stroke-width=".8"/>`; }
      return P(k, `<g id="co-c${id}"><path id="co-o${id}" d="M${x - 4} 110H${x + 4}L${x + 15} 210H${x - 15}Z" fill="${col}" stroke="${dark}" stroke-width="1.3"/>${f}<rect x="${x - 3}" y="210" width="6" height="12" fill="#e9ecef" stroke="${dark}"/><path d="M${x - 17} 222H${x + 17}C${x + 22} 250 ${x + 18} 280 ${x + 12} 292H${x - 12}C${x - 18} 280 ${x - 22} 250 ${x - 17} 222Z" fill="#f3d9fa" stroke="#9c36b5"/>${[[x - 7, 240], [x + 6, 250], [x - 4, 266], [x + 6, 276]].map(([a, b]) => `<ellipse cx="${a}" cy="${b}" rx="6" ry="3.5" fill="#ffd8a8" stroke="#d9480f" stroke-width=".6"/>`).join('')}<path d="M${x - 12} 292H${x + 12}V336C${x + 12} 350 ${x - 12} 350 ${x - 12} 336Z" fill="#f3d9fa" stroke="#9c36b5"/><ellipse cx="${x}" cy="318" rx="10" ry="13" fill="#d0bfff" stroke="#5f3dc4"/><path d="M${x} 348V376" stroke="#9c36b5" stroke-width="4"/><path d="M${x - 18} 376H${x + 18}L${x + 12} 394H${x - 12}Z" fill="#f3d9fa" stroke="#9c36b5"/></g>`);
    };
    s += cone(130, '#91a7ff', '#364fc7', 'coneS', 'S') + cone(200, '#8ce99a', '#2b8a3e', 'coneM', 'M') + cone(270, '#ffa8a8', '#c92a2a', 'coneL', 'L');
    s += LT('coneS', 130, 414, 'S (blu)', 'middle', 'sm') + LT('coneM', 200, 414, 'M (verde)', 'middle', 'sm') + LT('coneL', 270, 414, 'L (rosso)', 'middle', 'sm');
    s += [['S', 130, '#4c6ef5'], ['M', 200, '#40c057'], ['L', 270, '#fa5252']].map(([k, x, c]) => `<rect x="${x - 30}" y="428" width="60" height="10" rx="3" fill="#f1f3f5" stroke="#ced4da"/><rect id="co-b${k}" x="${x - 30}" y="428" width="0" height="10" rx="3" fill="${c}"/>`).join('');
    s += T(200, 456, 'attivazione di ciascun cono', 'middle', 'sm');
    s += P('lam', `<rect x="112" y="150" width="8" height="8" fill="none"/>`);
    s += L('lam', 122, 156, 74, 132, 'Lamelle\n(pieghe)', 'end');
    s += P('isg', `<rect x="112" y="240" width="6" height="6" fill="none"/>`) + L('isg', 114, 252, 74, 252, 'Segmento\ninterno', 'end');
    s += P('ped', `<rect x="116" y="380" width="6" height="6" fill="none"/>`) + L('ped', 114, 386, 74, 386, 'Pedicello', 'end');
    s += L('coneS', 122, 318, 74, 318, 'Nucleo', 'end');
    s += P('cfr', `<rect x="20" y="472" width="296" height="78" rx="8" fill="#fffdf8" stroke="#ccc"/>${T(32, 492, 'Coni: luce del giorno, colori, fovea', 'start', 'sm')}${T(32, 510, 'risposta rapida (~50 ms), non saturano', 'start', 'sm')}${T(32, 528, 'Bastoncelli: luce fioca, 1 fotone basta,', 'start', 'sm')}${T(32, 544, 'lenti, saturano di giorno', 'start', 'sm')}`);
    /* grafico spettrale */
    s += T(360, 70, 'Sensibilità spettrale relativa', 'start', 'tt');
    s += `<path d="M360 120V370H860" stroke="#555" fill="none"/>${T(352, 124, '1', 'end', 'sm')}${T(352, 374, '0', 'end', 'sm')}`;
    for (let l = 400; l <= 700; l += 50) { const x = 360 + (l - 400) / 300 * 500; s += `<path d="M${x} 370V376" stroke="#555"/>${T(x, 390, l, 'middle', 'sm')}`; }
    s += T(860, 408, 'nm', 'end', 'sm');
    const curve = (pk, sd, c, extra = '') => { let d = ''; for (let l = 400; l <= 700; l += 3) { const x = 360 + (l - 400) / 300 * 500, y = 370 - 250 * Math.exp(-Math.pow((l - pk) / sd, 2) / 2); d += `${l === 400 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`; } return `<path d="${d}" stroke="${c}" stroke-width="2.2" fill="none" ${extra}/>`; };
    s += P('rodc', curve(498, 40, '#868e96', 'stroke-dasharray="6 4"'));
    s += P('curveS', curve(420, 32, '#4c6ef5') + T(393, 112, 'S 420 nm', 'middle', 'sm'));
    s += P('curveM', `<g id="co-gM">${curve(530, 42, '#2f9e44')}${T(577, 112, 'M 530 nm', 'middle', 'sm')}</g>`);
    s += P('curveL', curve(560, 46, '#e03131') + T(693, 112, 'L 560 nm', 'middle', 'sm'));
    s += `<g id="co-cur"><path d="M360 120V370" stroke="#1f1a15" stroke-width="1.2" stroke-dasharray="4 3"/></g><circle id="co-dS" cx="0" cy="0" r="5" fill="#4c6ef5" stroke="#fff" stroke-width="2"/><circle id="co-dM" cx="0" cy="0" r="5" fill="#2f9e44" stroke="#fff" stroke-width="2"/><circle id="co-dL" cx="0" cy="0" r="5" fill="#e03131" stroke="#fff" stroke-width="2"/>`;
    s += T(360, 408, 'tratteggio: bastoncelli (498 nm)', 'start', 'sm');
    s += P('opp', `<rect x="360" y="426" width="500" height="120" rx="10" fill="#fffdf8" stroke="#ccc"/><rect id="co-sw" x="376" y="440" width="34" height="34" rx="6" fill="${wl2rgb(580)}" stroke="#555"/><text id="co-lam" class="dn" x="422" y="462"></text><text id="co-per" class="tt" x="560" y="462"></text><text id="co-act" class="tt" x="376" y="500"></text><text id="co-opp" class="sm" x="376" y="526"></text>`);
    return s;
  },
  parts: {
    coneS: ['Cono S (onde corte, «blu»)', 'Opsina OPN1SW (cromosoma 7), massimo a circa 420 nm. Sono solo il 5–10% dei coni e mancano al centro della fovea.'],
    coneM: ['Cono M (onde medie, «verde»)', 'Opsina OPN1MW, massimo a circa 530 nm. Gene sul cromosoma X, in tandem con quello della L: le ricombinazioni tra i due causano il daltonismo rosso-verde (circa 8% dei maschi).'],
    coneL: ['Cono L (onde lunghe, «rosso»)', 'Opsina OPN1LW, massimo a circa 560 nm; differisce dalla M per pochi aminoacidi. Le opsine dei coni sono GPCR con 11-cis-retinale come la rodopsina.'],
    lam: ['Lamelle del segmento esterno', 'Nei coni sono pieghe continue della membrana plasmatica, aperte verso l\'esterno; nei bastoncelli sono dischi chiusi e separati.'],
    isg: ['Segmento interno', 'Pieno di mitocondri: fornisce l\'ATP per le pompe e la sintesi delle proteine del segmento esterno.'],
    ped: ['Pedicello', 'Terminale sinaptico del cono, più grande della sferula del bastoncello: sinapsi a nastro con bipolari ON e OFF e cellule orizzontali.'],
    cfr: ['Coni e bastoncelli a confronto', 'La cascata è la stessa ma con isoforme proprie: opsine dei coni, trasducina Gαt2 (GNAT2), PDE6C/H, canali CNGA3/CNGB3, GRK7, arrestina dei coni (ARR3). L\'amplificazione è minore e lo spegnimento molto più rapido: i coni non saturano alla luce del giorno.'],
    rodc: ['Bastoncelli', 'Massimo a 498 nm; un solo tipo di pigmento: di notte vediamo senza colori.'],
    curveS: ['Curva del cono S', 'Sensibilità relativa alle varie lunghezze d\'onda.'],
    curveM: ['Curva del cono M', 'Molto sovrapposta a quella della L: il confronto L−M distingue rosso e verde.'],
    curveL: ['Curva del cono L', 'La più larga: risponde un po\' anche al blu-verde.'],
    opp: ['Canali opponenti', 'Le cellule gangliari e il genicolato confrontano i coni: L−M (rosso contro verde, via parvocellulare) e S−(L+M) (blu contro giallo, via koniocellulare). Teoria tricromatica nella retina, teoria dei processi opponenti dopo.']
  },
  passi: [
    { testo: 'Tre tipi di coni con tre opsine diverse: S (blu), M (verde) e L (rosso). Sono concentrati nella fovea e funzionano con la luce del giorno.', parts: ['coneS', 'coneM', 'coneL'], val: 450 },
    { testo: 'Il segmento esterno del cono è una pila di pieghe della membrana plasmatica; il segmento interno è pieno di mitocondri; il pedicello fa sinapsi con bipolari e orizzontali.', parts: ['lam', 'isg', 'ped'] },
    { testo: 'La fototrasduzione è la stessa del bastoncello (opsina → trasducina → PDE6 → cGMP giù → canali CNG chiusi → iperpolarizzazione), ma con isoforme proprie dei coni: è meno amplificata, più rapida, e non satura.', parts: ['cfr', 'lam'] },
    { testo: 'Le tre curve di sensibilità si sovrappongono: una luce di 530 nm attiva molto M e L, poco S. Un singolo cono non distingue colore e intensità; il colore nasce dal rapporto tra le risposte (teoria tricromatica).', parts: ['curveS', 'curveM', 'curveL'], val: 530 },
    { testo: 'Le cellule gangliari e il genicolato confrontano le risposte: L−M per rosso/verde e S−(L+M) per blu/giallo. A 580 nm L supera M e S è quasi zero: vediamo giallo.', parts: ['opp', 'curveL', 'curveM'], val: 580 },
    { testo: 'Se manca il cono M (deuteranopia) il canale rosso-verde sparisce: da 500 nm in su tutto sembra giallo più o meno luminoso. I geni OPN1MW/OPN1LW sono sull\'X, per questo il daltonismo colpisce soprattutto i maschi. Mutazioni di CNGA3, CNGB3 o GNAT2 causano l\'acromatopsia (nessun cono funzionante).', parts: ['coneM', 'curveM'], val: 620 }
  ]
};

/* ---------- GUSTO 2: un meccanismo per ogni sapore ---------- */
F.gustomol = {
  titolo: 'I cinque gusti: un meccanismo per ciascuno', gruppo: 'Gusto', w: 900, h: 580, corso: 'nb',
  didascalia: 'Scegli un sapore. A sinistra la gemma gustativa con il tipo di cellula che lo riconosce; a destra la sua via molecolare, dalla saliva alla fibra afferente. Dolce, umami e amaro usano recettori accoppiati a proteine G e la stessa cascata nella cellula di tipo II; il salato gradevole passa per ENaC; l\'acido per il canale dei protoni OTOP1 nella cellula di tipo III, l\'unica con sinapsi classiche.',
  controls(ctl, svg) {
    const G = [['dolce', 'Dolce'], ['umami', 'Umami'], ['amaro', 'Amaro'], ['salato', 'Salato'], ['acido', 'Acido']];
    ctl.innerHTML = `<div class="row" role="group" aria-label="Sapore">${G.map(([k, t]) => `<button class="btn sm" type="button" data-g="${k}" aria-pressed="false">${t}</button>`).join('')}</div>`;
    const INFO = {
      dolce: ['Dolce · cellula di tipo II', 'T1R2+T1R3 → gustducina → PLCβ2 → IP₃ → Ca²⁺ → TRPM5 → CALHM1/3 → ATP'],
      umami: ['Umami · cellula di tipo II', 'T1R1+T1R3 → gustducina → PLCβ2 → IP₃ → Ca²⁺ → TRPM5 → CALHM1/3 → ATP'],
      amaro: ['Amaro · cellula di tipo II', 'T2R → gustducina → PLCβ2 → IP₃ → Ca²⁺ → TRPM5 → CALHM1/3 → ATP'],
      salato: ['Salato · cellule con ENaC', 'Na⁺ da ENaC → depolarizzazione → CALHM1/3 → ATP'],
      acido: ['Acido · cellula di tipo III', 'H⁺ da OTOP1 → Kir2.1 chiuso → potenziale d\'azione → CaV → serotonina']
    };
    const vis = { dolce: ['dolce', 'II', 'atp'], umami: ['umami', 'II', 'atp'], amaro: ['amaro', 'II', 'atp'], salato: ['salato', 'atp'], acido: ['acido'] };
    const cell = { dolce: 'c2', umami: 'c2', amaro: 'c2', salato: 'c1', acido: 'c3' };
    const set = v => {
      const k = INFO[v] ? v : 'dolce';
      ctl.querySelectorAll('[data-g]').forEach(b => { const on = b.dataset.g === k; b.setAttribute('aria-pressed', String(on)); b.classList.toggle('pri', on); });
      svg.querySelectorAll('[data-gx]').forEach(g => { g.style.display = vis[k].includes(g.dataset.gx) ? '' : 'none'; });
      ['c1', 'c2', 'c3'].forEach(c => svg.querySelectorAll(`#gb-${c}`).forEach(e => e.setAttribute('fill-opacity', c === cell[k] ? '1' : '.25')));
      svg.querySelector('#gx-t1').textContent = INFO[k][0]; svg.querySelector('#gx-t2').textContent = INFO[k][1];
    };
    ctl.onclick = e => { const b = e.target.closest('[data-g]'); if (b) set(b.dataset.g); };
    set('dolce'); return set;
  },
  svg() {
    let s = arrowDefs + T(20, 34, 'A', 'start', 'pan') + T(330, 34, 'B', 'start', 'pan');
    /* gemma gustativa */
    s += `<path d="M40 470C40 300 90 150 170 140C250 150 300 300 300 470Z" fill="#fff4e6" stroke="${C.out}" stroke-width="1.4"/>`;
    const cellP = (pts, fill, stroke, id) => `<path id="${id}" d="${pts}" fill="${fill}" stroke="${stroke}" stroke-width="1.1"/>`;
    s += P('c1', cellP('M120 460C110 360 130 230 160 160L170 160C150 240 140 360 150 460Z', '#dee2e6', '#868e96', 'gb-c1') + cellP('M230 460C230 360 210 240 182 160L190 160C230 240 260 360 262 460Z', '#dee2e6', '#868e96', 'gb-c1'));
    s += P('c2', cellP('M152 460C146 360 156 240 170 162L176 162C176 240 184 360 190 460Z', '#a5d8ff', '#1c7ed6', 'gb-c2') + cellP('M80 460C86 360 120 230 156 166L160 168C134 240 112 360 116 460Z', '#a5d8ff', '#1c7ed6', 'gb-c2'));
    s += P('c3', cellP('M192 460C188 360 184 240 178 162L184 162C200 240 220 360 226 460Z', '#ffc9c9', '#e03131', 'gb-c3'));
    s += P('cb', [[90, 462], [140, 466], [200, 466], [250, 462]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="18" ry="8" fill="#f1f3f5" stroke="#868e96"/>`).join(''));
    s += P('pore', `<path d="M158 140L170 120L182 140" fill="#e3f2fd" stroke="#1c7ed6"/>`);
    s += P('fibA', `<path d="M110 476C120 510 150 530 170 560M210 476C200 510 190 530 170 560" stroke="#f08c00" stroke-width="3" fill="none"/>`);
    s += L('pore', 170, 124, 120, 80, 'Poro gustativo', 'middle');
    s += L('c2', 98, 360, 30, 330, 'Tipo II\n(dolce, umami,\namaro)', 'start');
    s += L('c3', 214, 380, 270, 330, 'Tipo III\n(acido)', 'start');
    s += L('c1', 250, 420, 270, 280, 'Tipo I\n(sostegno,\nsalato?)', 'start');
    s += L('cb', 250, 466, 290, 506, 'Cellule basali', 'middle');
    s += L('fibA', 190, 530, 236, 552, 'Fibre VII, IX, X', 'start');
    /* cellula e via molecolare */
    s += `<g transform="translate(350 44)"><text id="gx-t1" class="dn" x="0" y="0"></text><text id="gx-t2" class="sm" x="0" y="18"></text></g>`;
    s += `<rect x="340" y="96" width="550" height="34" fill="#e3f2fd"/>${T(880, 117, 'Saliva', 'end', 'sm')}`;
    s += P('cell', `<path d="M340 130H890V440H340Z" fill="#fffdf8" stroke="#adb5bd" stroke-width="1.4"/>`);
    s += `<path d="M340 130H890M340 440H890" stroke="#cc5de8" stroke-width="5" opacity=".35"/>`;
    s += P('fib', `<path d="M560 500H890" stroke="#f08c00" stroke-width="16" stroke-linecap="round" opacity=".85"/>`) + L('fib', 600, 508, 600, 546, 'Fibra afferente', 'middle');
    const gp = (x, c, st, n = 7) => { let g = ''; for (let j = 0; j < n; j++) g += hx(x + j * 6, 112, 6, 38, c, st); return g; };
    /* dolce */
    s += `<g data-gx="dolce">${P('t1r23', gp(380, '#ffc9de', '#c2255c') + gp(426, '#e5dbff', '#7048e8'))}${P('sucr', `<path d="M404 72l8 -5l8 5v10l-8 5l-8 -5z" fill="#ffdeeb" stroke="#c2255c"/><path d="M420 72l8 -5l8 5v10l-8 5l-8 -5z" fill="#ffdeeb" stroke="#c2255c"/>`)}${L('t1r23', 420, 152, 420, 170, 'T1R2 + T1R3', 'middle')}${L('sucr', 436, 76, 476, 86, 'Saccarosio,\ndolcificanti', 'start')}</g>`;
    /* umami */
    s += `<g data-gx="umami">${P('t1r13', gp(380, '#ffe8cc', '#d9480f') + gp(426, '#e5dbff', '#7048e8'))}${P('glu', `<path d="M404 70l8 -6l8 6v12h-16z" fill="#ffd8a8" stroke="#d9480f"/><circle cx="432" cy="78" r="6" fill="#fff3bf" stroke="#a69400"/>`)}${L('t1r13', 420, 152, 420, 170, 'T1R1 + T1R3', 'middle')}${L('glu', 438, 76, 476, 86, 'L-glutammato\n+ IMP/GMP', 'start')}</g>`;
    /* amaro */
    s += `<g data-gx="amaro">${P('t2r', gp(392, '#d3f9d8', '#2b8a3e'))}${P('chin', `<path d="M402 66h18l-9 16z" fill="#b2f2bb" stroke="#2b8a3e"/>`)}${L('t2r', 410, 152, 410, 170, 'T2R (circa 30 tipi)', 'middle')}${L('chin', 418, 72, 476, 86, 'Chinino, caffeina,\ndenatonio', 'start')}${P('pde', `${ell(470, 256, 26, 11, '#d0ebff', '#1971c2', 'PDE')}${T(470, 284, 'cAMP ↓', 'middle', 'sm')}`)}<path d="M462 206L468 242" stroke="#2f9e44" stroke-width="1.4" marker-end="url(#tvA)"/></g>`;
    /* cascata comune del tipo II */
    s += `<g data-gx="II">${P('gust', ell(430, 196, 40, 14, '#e64980', '#a61e4d', 'Gustducina'))}${P('plc', ell(540, 196, 32, 14, '#ffe066', '#a69400', 'PLCβ2'))}${P('ip3', ell(560, 256, 20, 10, '#fff3bf', '#a69400', 'IP₃'))}${P('er', `<path d="M540 300C560 286 610 290 618 306C626 322 606 340 576 336C548 332 530 316 540 300Z" fill="#e5dbff" stroke="#7048e8"/>${T(580, 318, 'RE (IP₃R3)', 'middle', 'hn')}`)}${P('ca', [[650, 300], [670, 320], [690, 296], [660, 340]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#74c0fc" stroke="#1864ab"/>`).join('') + T(700, 336, 'Ca²⁺', 'start', 'sm'))}${P('trpm5', hx(740, 416, 16, 48, C.grn, C.grno))}${L('trpm5', 748, 424, 700, 372, 'TRPM5', 'end')}${arr(726, 480, 734, 446, '#1971c2', 2)}${T(722, 480, 'Na⁺', 'end', 'tt')}<path d="M422 152V180M470 196H504M550 210L558 244M566 266L574 288M620 304L642 304M690 330C710 360 726 390 734 410" stroke="#2f9e44" stroke-width="1.4" fill="none" marker-end="url(#tvA)"/></g>`;
    /* ATP comune (tipo II e salato) */
    s += `<g data-gx="atp">${P('calhm', hx(840, 416, 18, 48, '#99e9f2', '#0b7285'))}${L('calhm', 850, 420, 870, 380, 'CALHM1/3', 'end')}${P('atp', [[832, 470], [846, 478], [838, 488]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.2" fill="#e67700"/>`).join('') + T(812, 478, 'ATP', 'end', 'tt'))}${P('p2x', `<rect x="828" y="490" width="22" height="10" rx="3" fill="#ffd8a8" stroke="#e8590c"/>`)}${L('p2x', 850, 496, 878, 540, 'P2X2/P2X3', 'end')}<path d="M760 440C780 400 800 390 828 412" stroke="#555" stroke-width="1.2" stroke-dasharray="4 3" fill="none" marker-end="url(#tvA)"/>${T(790, 380, 'depolarizzazione', 'end', 'sm')}</g>`;
    /* salato */
    s += `<g data-gx="salato">${P('enac', hx(400, 112, 12, 38, '#a5d8ff', '#1864ab') + hx(414, 112, 12, 38, '#a5d8ff', '#1864ab') + hx(428, 112, 12, 38, '#a5d8ff', '#1864ab'))}${L('enac', 414, 152, 414, 170, 'ENaC (bloccato dall\'amiloride)', 'middle')}${arr(414, 66, 414, 104, '#1864ab', 2.2)}${T(424, 78, 'Na⁺ (NaCl poco concentrato)', 'start', 'tt')}${arr(414, 190, 414, 260, '#1864ab', 1.6, 'stroke-dasharray="5 3"')}${T(424, 236, 'il Na⁺ entra: la cellula si depolarizza', 'start', 'sm')}${T(360, 330, 'Sale molto concentrato: attiva anche le cellule', 'start', 'sm')}${T(360, 346, 'dell\'amaro e dell\'acido, quindi è sgradevole.', 'start', 'sm')}</g>`;
    /* acido */
    s += `<g data-gx="acido">${P('otop', hx(400, 112, 14, 38, '#ffa8a8', '#c92a2a') + hx(416, 112, 14, 38, '#ffa8a8', '#c92a2a'))}${L('otop', 408, 152, 408, 170, 'OTOP1 (canale H⁺)', 'middle')}${arr(408, 66, 408, 104, '#c92a2a', 2.2)}${T(418, 78, 'H⁺ (acidi; anche la CO₂ via anidrasi carbonica 4)', 'start', 'tt')}${P('hin', [[430, 214], [452, 232], [470, 210]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#ffc9c9" stroke="#c92a2a"/>`).join('') + T(488, 226, 'H⁺ interno: pH ↓', 'start', 'sm'))}${P('kir', hx(520, 416, 16, 48, '#ffc9c9', '#c92a2a'))}${L('kir', 512, 420, 470, 380, 'Kir2.1 (chiuso)', 'end')}<path d="M460 240C490 300 510 360 516 406" stroke="#e03131" stroke-width="1.4" fill="none" marker-end="url(#tvT)"/>${P('nav', hx(600, 416, 16, 48, '#d0bfff', '#5f3dc4'))}${L('nav', 608, 420, 620, 370, 'Nav: potenziale d\'azione', 'middle')}${P('cav', hx(680, 416, 16, 48, '#fff3bf', '#a69400'))}${L('cav', 688, 420, 710, 330, 'CaV', 'middle')}${arr(680, 484, 680, 446, '#1864ab', 2)}${T(670, 484, 'Ca²⁺', 'end', 'tt')}${P('ht', [[770, 400], [796, 412], [820, 398], [796, 386]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="#fff9db" stroke="#e67700"/><circle cx="${x}" cy="${y}" r="2" fill="#e67700"/>`).join(''))}${L('ht', 820, 390, 850, 350, 'Vescicole di\nserotonina', 'middle')}${P('ht3', `<rect x="782" y="490" width="30" height="10" rx="3" fill="#ffe8cc" stroke="#e8590c"/>`)}${L('ht3', 812, 496, 850, 540, 'Recettori 5-HT3', 'middle')}<path d="M796 424V482" stroke="#e67700" stroke-width="1.4" stroke-dasharray="3 3" marker-end="url(#tvA)"/></g>`;
    return s;
  },
  parts: {
    c1: ['Cellula di tipo I', 'La più numerosa: sostegno simile alla glia, ricicla K⁺ e neurotrasmettitori. Una parte delle cellule con ENaC potrebbe essere di questo tipo.'],
    c2: ['Cellula di tipo II', 'Recettore per dolce, umami o amaro: ogni cellula esprime un solo tipo di recettore. Non ha sinapsi classiche: libera ATP da un canale.'],
    c3: ['Cellula di tipo III', 'Rileva l\'acido; è l\'unica con sinapsi chimiche classiche (serotonina, GABA).'],
    cb: ['Cellule basali', 'Staminali: le cellule gustative hanno un\'emivita media di 8–12 giorni (le cellule di tipo III circa 22) e vengono rimpiazzate di continuo.'],
    pore: ['Poro gustativo', 'Apertura da cui i microvilli delle cellule toccano la saliva con le sostanze sciolte.'],
    fibA: ['Fibre gustative', 'Corda del timpano (VII) per i 2/3 anteriori della lingua, glossofaringeo (IX) per il terzo posteriore, vago (X) per l\'epiglottide: tutte al nucleo del tratto solitario.'],
    cell: ['Cellula gustativa', 'Apice verso la saliva (microvilli), base verso la fibra afferente.'],
    fib: ['Fibra afferente', 'Ogni gusto ha fibre dedicate (codice a linee dedicate): un topo senza T1R3 non sente il dolce, ma sente tutto il resto.'],
    t1r23: ['T1R2 + T1R3 (dolce)', 'GPCR di classe C a dimero, con un grande dominio extracellulare «a dionea» (Venus flytrap) che chiude lo zucchero. Lega zuccheri, aspartame, saccarina e proteine dolci.'],
    sucr: ['Saccarosio e dolcificanti', 'Gli zuccheri servono in concentrazioni alte (decine di mM), i dolcificanti in tracce.'],
    t1r13: ['T1R1 + T1R3 (umami)', 'Lega L-glutammato e altri aminoacidi; il sito di IMP e GMP stabilizza la forma chiusa: sinergia (brodo con funghi e carne).'],
    glu: ['L-glutammato e nucleotidi', 'Il glutammato monosodico dà il sapore «saporito» delle proteine; IMP e GMP ne moltiplicano l\'effetto.'],
    t2r: ['Recettori T2R (amaro)', 'Circa 25 geni TAS2R, ognuno largo nei ligandi: segnalano possibili tossine. Il polimorfismo di TAS2R38 decide chi sente amaro il PTC.'],
    chin: ['Sostanze amare', 'Alcaloidi (chinino, caffeina, stricnina) e il denatonio, la sostanza più amara conosciuta.'],
    pde: ['Fosfodiesterasi', 'La Gα-gustducina attiva anche una PDE: il cAMP scende. Ha un ruolo di modulazione.'],
    gust: ['Gustducina', 'Proteina G simile alla trasducina della retina (Gα-gustducina con Gβ3γ13). Il dimero βγ attiva la PLCβ2.'],
    plc: ['PLCβ2', 'Taglia il PIP₂ in IP₃ e DAG. Senza PLCβ2 spariscono dolce, umami e amaro.'],
    ip3: ['IP₃', 'Apre il recettore IP₃R3 del reticolo endoplasmatico.'],
    er: ['Reticolo endoplasmatico', 'Libera Ca²⁺ attraverso IP₃R3.'],
    ca: ['Ca²⁺ citoplasmatico', 'Sale e apre TRPM5 (e TRPM4).'],
    trpm5: ['TRPM5', 'Canale cationico attivato dal Ca²⁺: fa entrare Na⁺ e depolarizza la cellula fino ai potenziali d\'azione.'],
    calhm: ['CALHM1/3', 'Grande canale voltaggio-dipendente da cui esce ATP senza vescicole: una «sinapsi a canale».'],
    atp: ['ATP', 'Neurotrasmettitore delle cellule di tipo II e delle cellule del salato.'],
    p2x: ['P2X2/P2X3', 'Recettori ionotropici dell\'ATP sulla fibra. Senza P2X2 e P2X3 il gusto si perde quasi del tutto.'],
    enac: ['ENaC', 'Canale epiteliale del Na⁺ sensibile all\'amiloride: media il salato gradevole delle basse concentrazioni. Il Na⁺ entra e depolarizza direttamente, senza secondi messaggeri.'],
    otop: ['OTOP1 (otopetrina 1)', 'Canale selettivo per i protoni: gli H⁺ degli acidi entrano nella cellula di tipo III.'],
    hin: ['Acidificazione interna', 'Gli H⁺ abbassano il pH del citoplasma; anche gli acidi deboli che attraversano la membrana contribuiscono.'],
    kir: ['Kir2.1', 'Canale K⁺ che tiene la cellula a riposo: il pH basso lo chiude e la cellula si depolarizza ancora di più.'],
    nav: ['Canali Nav', 'La cellula di tipo III genera potenziali d\'azione.'],
    cav: ['Canali Ca²⁺ voltaggio-dipendenti', 'Fanno entrare il Ca²⁺ che innesca l\'esocitosi.'],
    ht: ['Vescicole di serotonina', 'Liberano 5-HT (e GABA) in una sinapsi chimica classica.'],
    ht3: ['Recettori 5-HT3', 'Recettori ionotropici della serotonina sulla fibra afferente.']
  },
  passi: [
    { testo: 'La gemma gustativa ha cellule di tipo I (sostegno), II (dolce, umami, amaro), III (acido) e cellule basali staminali. I microvilli si affacciano al poro.', parts: ['c1', 'c2', 'c3', 'cb', 'pore'], val: 'dolce' },
    { testo: 'Dolce: zuccheri e dolcificanti legano T1R2+T1R3. La gustducina attiva la PLCβ2, l\'IP₃ libera Ca²⁺, il Ca²⁺ apre TRPM5: entra Na⁺ e la cellula si depolarizza. CALHM1/3 fa uscire ATP, che eccita la fibra attraverso P2X2/P2X3.', parts: ['t1r23', 'sucr', 'gust', 'plc', 'ip3', 'er', 'ca', 'trpm5', 'calhm', 'atp', 'p2x'], val: 'dolce' },
    { testo: 'Umami: il L-glutammato lega T1R1+T1R3 (stessa subunità T1R3 del dolce). IMP e GMP potenziano la risposta. La cascata dopo il recettore è identica.', parts: ['t1r13', 'glu', 'gust', 'plc'], val: 'umami' },
    { testo: 'Amaro: circa 30 recettori T2R, ognuno per molte sostanze, tutti nella stessa cellula di tipo II. La gustducina attiva PLCβ2 e abbassa il cAMP. Segnala tossine: risposta di rifiuto innata.', parts: ['t2r', 'chin', 'gust', 'pde', 'trpm5'], val: 'amaro' },
    { testo: 'Salato: il Na⁺ entra direttamente da ENaC (l\'amiloride lo blocca) e depolarizza la cellula, che libera ATP da CALHM1/3. Il sale molto concentrato attiva invece le cellule dell\'amaro e dell\'acido.', parts: ['enac', 'calhm', 'atp', 'p2x'], val: 'salato' },
    { testo: 'Acido: gli H⁺ entrano da OTOP1 nella cellula di tipo III; il pH interno basso chiude Kir2.1, la cellula scarica potenziali d\'azione, i canali CaV fanno entrare Ca²⁺ e le vescicole liberano serotonina sui recettori 5-HT3 della fibra.', parts: ['otop', 'hin', 'kir', 'nav', 'cav', 'ht', 'ht3'], val: 'acido' },
    { testo: 'Ogni tipo di cellula parla con fibre dedicate (codice a linee dedicate) che arrivano al nucleo del tratto solitario, poi al talamo (VPM) e all\'insula.', parts: ['fib', 'fibA'], val: 'dolce' }
  ]
};

/* ---------- ECCITABILITÀ: potenziale d'azione con grafico ---------- */
F.pda = {
  titolo: 'Il potenziale d\'azione: grafico, conduttanze e canali', gruppo: 'Eccitabilità e canali', w: 900, h: 600, corso: 'nb',
  didascalia: 'Simulazione con il modello di Hodgkin e Huxley. In alto il potenziale di membrana, in basso le conduttanze del Na⁺ e del K⁺; a destra lo stato dei canali nell\'istante scelto con il cursore del tempo. Prova uno stimolo sotto soglia, un secondo stimolo durante la refrattarietà, oppure blocca i canali con TTX o TEA.',
  controls(ctl, svg) {
    ctl.innerHTML = `<label class="tavsl">Tempo <span class="mut small">0 ms</span><input type="range" min="0" max="14" step="0.05" value="0.5" aria-label="Tempo"><span class="mut small">14 ms</span></label>
      <div class="row"><select aria-label="Stimolo"><option value="sup">Uno stimolo sopra soglia</option><option value="sub">Uno stimolo sotto soglia</option><option value="ass">Secondo stimolo a 5 ms (refrattario assoluto)</option><option value="rel">Secondo stimolo più forte a 10 ms (refrattario relativo)</option></select>
      <label class="chk"><input type="checkbox" data-k="ttx"> TTX (blocca Nav)</label><label class="chk"><input type="checkbox" data-k="tea"> TEA (blocca Kv)</label></div>`;
    const inp = ctl.querySelector('input[type=range]'), sel = ctl.querySelector('select'), ttx = ctl.querySelector('[data-k=ttx]'), tea = ctl.querySelector('[data-k=tea]');
    const X = t => 80 + t / 14 * 520, YV = v => 300 - (v + 90) / 150 * 240, YG = g => 520 - g / 40 * 150;
    const PU = { sup: [[1, 0.5, 40]], sub: [[1, 0.5, 8]], ass: [[1, 0.5, 40], [5, 0.5, 80]], rel: [[1, 0.5, 40], [10, 0.5, 80]] };
    let data = [];
    const q = s => svg.querySelector(s);
    const run = () => {
      data = hhSim({ pulses: PU[sel.value], ttx: ttx.checked, tea: tea.checked });
      const pth = f => data.map((d, i) => `${i ? 'L' : 'M'}${X(d.t).toFixed(1)} ${f(d).toFixed(1)}`).join('');
      q('#pd-v').setAttribute('d', pth(d => YV(Math.max(-90, Math.min(60, d.V)))));
      q('#pd-na').setAttribute('d', pth(d => YG(Math.min(40, d.gNa)))); q('#pd-k').setAttribute('d', pth(d => YG(Math.min(40, d.gK))));
      q('#pd-st').innerHTML = PU[sel.value].map(([t0, du, a]) => `<rect x="${X(t0).toFixed(1)}" y="${a > 40 ? 548 : a > 10 ? 552 : 558}" width="${(du / 14 * 520).toFixed(1)}" height="${a > 40 ? 16 : a > 10 ? 12 : 6}" fill="#7048e8"/>`).join('');
    };
    const phase = (d, i) => {
      const prev = data[Math.max(0, i - 2)], peakDone = data.slice(0, i + 1).some(z => z.V > 0);
      if (d.I > 0) return 'Stimolo: la membrana si depolarizza';
      if (d.V > 0 && d.V >= prev.V) return 'Fase ascendente (overshoot)';
      if (d.V > -50 && d.V >= prev.V) return 'Fase ascendente: i Nav si aprono a valanga';
      if (d.V > -50) return 'Ripolarizzazione: Nav inattivati, Kv aperti';
      if (peakDone && d.V < -67) return 'Iperpolarizzazione postuma (Kv ancora aperti)';
      if (peakDone && d.h < 0.4) return 'Periodo refrattario: molti Nav ancora inattivati';
      if (d.V > -63) return 'Depolarizzazione sotto soglia: torna a riposo';
      return 'Riposo: Nav chiusi ma attivabili, Kv chiusi';
    };
    const show = t => {
      const i = Math.min(data.length - 1, Math.round(t / 0.05)), d = data[i];
      q('#pd-cur').setAttribute('transform', `translate(${(X(d.t) - 80).toFixed(1)} 0)`);
      q('#pd-vm').textContent = `Vm = ${d.V.toFixed(0).replace('-', '−')} mV`;
      q('#pd-ph').textContent = phase(d, i);
      q('#pd-g').textContent = `gNa ${d.gNa.toFixed(1)} · gK ${d.gK.toFixed(1)} mS/cm²`;
      q('#pd-mhn').textContent = `m ${d.m.toFixed(2)} · h ${d.h.toFixed(2)} · n ${d.n.toFixed(2)}`;
      const open = ttx.checked ? 0 : d.m * d.m * d.m * d.h, nk = d.n ** 4;
      q('#pd-mg').setAttribute('transform', `translate(0 ${(-16 * Math.min(1, d.m * 1.3)).toFixed(1)})`);
      q('#pd-hb').setAttribute('transform', `translate(0 ${(26 * (1 - d.h)).toFixed(1)})`);
      q('#pd-ng').setAttribute('transform', `translate(0 ${(-16 * Math.max(0, Math.min(1, (d.n - 0.3) * 2))).toFixed(1)})`);
      q('#pd-naf').setAttribute('opacity', Math.min(1, open * 3).toFixed(2)); q('#pd-kf').setAttribute('opacity', Math.min(1, nk * (tea.checked ? 0.3 : 3)).toFixed(2));
      q('#pd-ttx').style.display = ttx.checked ? '' : 'none'; q('#pd-tea').style.display = tea.checked ? '' : 'none';
      q('#pd-sn').textContent = ttx.checked ? 'Nav: bloccato da TTX' : d.h < 0.3 ? 'Nav: inattivato (porta h chiusa)' : d.m > 0.5 ? 'Nav: aperto' : 'Nav: chiuso, attivabile';
      q('#pd-sk').textContent = tea.checked ? 'Kv: bloccato da TEA' : nk > 0.1 ? 'Kv: aperto' : 'Kv: chiuso';
    };
    const set = v => {
      if (v && typeof v === 'object') { if (v.stim) sel.value = v.stim; ttx.checked = !!v.ttx; tea.checked = !!v.tea; run(); v = v.t; }
      inp.value = v; show(+v);
    };
    inp.oninput = () => show(+inp.value);
    [sel, ttx, tea].forEach(e => { e.onchange = () => { run(); show(+inp.value); }; });
    run(); show(0.5); return set;
  },
  svg() {
    let s = arrowDefs;
    const X = t => 80 + t / 14 * 520, YV = v => 300 - (v + 90) / 150 * 240, YG = g => 520 - g / 40 * 150;
    s += T(80, 44, 'Potenziale di membrana (mV)', 'start', 'tt');
    s += `<path d="M80 60V300H600" stroke="#555" fill="none"/>`;
    [-80, -40, 0, 40].forEach(v => { s += `<path d="M76 ${YV(v)}H600" stroke="#eee"/><path d="M76 ${YV(v)}H80" stroke="#555"/>${T(72, YV(v) + 4, String(v).replace('-', '−'), 'end', 'sm')}`; });
    s += P('ena', `<path d="M80 ${YV(50)}H600" stroke="#e8590c" stroke-dasharray="6 4"/>${T(596, YV(50) - 6, 'E Na⁺ +50 mV', 'end', 'sm')}`);
    s += P('ek', `<path d="M80 ${YV(-77)}H600" stroke="#1971c2" stroke-dasharray="6 4"/>${T(596, YV(-77) + 14, 'E K⁺ −77 mV', 'end', 'sm')}`);
    s += P('soglia', `<path d="M80 ${YV(-55)}H600" stroke="#868e96" stroke-dasharray="2 3"/>${T(596, YV(-55) - 5, 'soglia ≈ −55 mV', 'end', 'sm')}`);
    s += P('vcurve', `<path id="pd-v" d="" stroke="#1f1a15" stroke-width="2.2" fill="none"/>`);
    s += T(80, 336, 'Conduttanze (mS/cm²)', 'start', 'tt');
    s += `<path d="M80 370V520H600" stroke="#555" fill="none"/>`;
    [0, 20, 40].forEach(g => { s += `<path d="M76 ${YG(g)}H80" stroke="#555"/>${T(72, YG(g) + 4, g, 'end', 'sm')}`; });
    for (let t = 0; t <= 14; t += 2) s += `<path d="M${X(t)} 520V526" stroke="#555"/>${T(X(t), 540, t, 'middle', 'sm')}`;
    s += T(612, 540, 'ms', 'start', 'sm');
    s += P('gna', `<path id="pd-na" d="" stroke="#e8590c" stroke-width="2" fill="none"/>`) + P('gk', `<path id="pd-k" d="" stroke="#1971c2" stroke-width="2" fill="none"/>`);
    s += `<g transform="translate(470 366)"><rect width="126" height="44" rx="6" fill="#fff" stroke="#ccc"/><path d="M10 15H34" stroke="#e8590c" stroke-width="2"/>${T(40, 19, 'gNa', 'start', 'sm')}<path d="M10 33H34" stroke="#1971c2" stroke-width="2"/>${T(40, 37, 'gK', 'start', 'sm')}</g>`;
    s += P('stim', `<g id="pd-st"></g>`) + T(76, 562, 'stimolo', 'end', 'sm');
    s += `<g id="pd-cur"><path d="M80 56V566" stroke="#c2410c" stroke-width="1.4" stroke-dasharray="5 3"/></g>`;
    /* pannello canali */
    s += `<rect x="630" y="40" width="260" height="540" rx="10" fill="#fffdf8" stroke="#ccc"/>`;
    s += `<text id="pd-vm" class="dn" x="646" y="68"></text><text id="pd-ph" class="sm" x="646" y="90"></text>`;
    s += T(646, 130, 'Esterno', 'start', 'side') + T(768, 330, 'Interno', 'middle', 'side');
    s += `<rect x="640" y="190" width="240" height="70" fill="#f3d9fa" stroke="#cc5de8"/>`;
    s += P('nav', `<rect x="684" y="178" width="20" height="94" rx="6" fill="#d0bfff" stroke="#5f3dc4"/><rect x="726" y="178" width="20" height="94" rx="6" fill="#d0bfff" stroke="#5f3dc4"/><g id="pd-mg"><rect x="704" y="214" width="22" height="16" rx="3" fill="#9775fa" stroke="#5f3dc4"/></g><g id="pd-hb"><path d="M715 300V284" stroke="#5f3dc4" stroke-width="2"/><circle cx="715" cy="300" r="9" fill="#e599f7" stroke="#5f3dc4"/></g><g id="pd-ttx"><circle cx="715" cy="170" r="11" fill="#c92a2a"/>${T(715, 174, 'TTX', 'middle', 'tox')}</g>`);
    s += P('kv', `<rect x="790" y="178" width="20" height="94" rx="6" fill="#a5d8ff" stroke="#1864ab"/><rect x="832" y="178" width="20" height="94" rx="6" fill="#a5d8ff" stroke="#1864ab"/><g id="pd-ng"><rect x="810" y="236" width="22" height="16" rx="3" fill="#4dabf7" stroke="#1864ab"/></g><g id="pd-tea"><circle cx="821" cy="290" r="11" fill="#c92a2a"/>${T(821, 294, 'TEA', 'middle', 'tox')}</g>`);
    s += `<g id="pd-naf">${arr(715, 140, 715, 196, '#e8590c', 2.4)}${T(700, 150, 'Na⁺', 'end', 'tt')}</g><g id="pd-kf">${arr(821, 258, 821, 160, '#1971c2', 2.4)}${T(836, 150, 'K⁺', 'start', 'tt')}</g>`;
    s += L('nav', 704, 272, 690, 352, 'Canale Nav', 'middle') + L('kv', 842, 272, 846, 352, 'Canale Kv', 'middle');
    s += `<text id="pd-sn" class="sm" x="646" y="392"></text><text id="pd-sk" class="sm" x="646" y="412"></text><text id="pd-g" class="sm" x="646" y="440"></text><text id="pd-mhn" class="sm" x="646" y="460"></text>`;
    s += P('gates', `<rect x="642" y="476" width="236" height="94" rx="8" fill="#fff" stroke="#e9ecef"/>${T(652, 496, 'm: porta di attivazione (veloce)', 'start', 'sm')}${T(652, 514, 'h: porta di inattivazione (lenta)', 'start', 'sm')}${T(652, 532, 'n: attivazione del Kv (lenta)', 'start', 'sm')}${T(652, 554, 'gNa ∝ m³h · gK ∝ n⁴', 'start', 'sm')}`);
    return s;
  },
  parts: {
    vcurve: ['Potenziale d\'azione', 'Evento tutto-o-nulla di circa 1–2 ms: da −65 mV sale fino a circa +40 mV e torna giù oltre il riposo. Si propaga senza perdere ampiezza.'],
    ena: ['Potenziale di equilibrio del Na⁺', 'Circa +50 mV (equazione di Nernst): il picco del potenziale d\'azione ci si avvicina ma non lo raggiunge, perché intanto i Kv si aprono e i Nav si inattivano.'],
    ek: ['Potenziale di equilibrio del K⁺', 'Circa −77 mV: l\'iperpolarizzazione postuma ci si avvicina perché restano aperti molti Kv.'],
    soglia: ['Soglia', 'Il potenziale a cui la corrente di Na⁺ in entrata supera quella di K⁺ in uscita: da lì la depolarizzazione si autoalimenta (ciclo di Hodgkin).'],
    gna: ['Conduttanza del Na⁺', 'Sale in meno di 1 ms (porta m veloce) e poi crolla anche se la membrana è ancora depolarizzata (porta h: inattivazione).'],
    gk: ['Conduttanza del K⁺', 'Sale in ritardo (porta n lenta) e resta alta durante la ripolarizzazione e l\'iperpolarizzazione postuma.'],
    stim: ['Stimolo', 'Breve corrente depolarizzante iniettata nell\'assone. L\'altezza della barra indica l\'intensità.'],
    nav: ['Canale Nav', 'Quattro domini (S1–S6); S4 è il sensore di voltaggio. Porta di attivazione veloce (m) e inattivazione (h) data dalla particella IFM tra i domini III e IV. La tetrodotossina (TTX) chiude il poro dall\'esterno.'],
    kv: ['Canale Kv (rettificatore ritardato)', 'Tetramero; si apre più lentamente del Nav e non si inattiva in fretta. Il tetraetilammonio (TEA) lo blocca: il potenziale d\'azione si allunga moltissimo.'],
    gates: ['Le porte di Hodgkin e Huxley', 'Hodgkin e Huxley (1952, Nobel 1963) descrissero le correnti dell\'assone gigante di calamaro con il voltage clamp: gNa = ḡNa·m³h, gK = ḡK·n⁴. Le «particelle» corrispondono ai sensori S4 e alla particella di inattivazione.']
  },
  passi: [
    { testo: 'A riposo (−65 mV) i Nav sono chiusi ma pronti (h alta), i Kv chiusi. Il potenziale di riposo dipende soprattutto dai canali K⁺ di fuga.', parts: ['vcurve', 'nav', 'kv', 'ek'], val: { t: 0.5, stim: 'sup' } },
    { testo: 'Lo stimolo depolarizza la membrana. Alcuni Nav si aprono: entra Na⁺, la membrana si depolarizza ancora e si aprono altri Nav. Superata la soglia il processo diventa esplosivo (ciclo di Hodgkin).', parts: ['stim', 'soglia', 'nav'], val: 1.6 },
    { testo: 'Fase ascendente: la conduttanza del Na⁺ esplode e il potenziale corre verso E Na⁺, superando lo zero (overshoot, circa +40 mV).', parts: ['gna', 'vcurve', 'ena', 'nav'], val: 2.3 },
    { testo: 'Ripolarizzazione: le porte h si chiudono (i Nav si inattivano) e i Kv, più lenti, si aprono. Esce K⁺ e il potenziale scende.', parts: ['gna', 'gk', 'kv', 'nav'], val: 3.5 },
    { testo: 'Iperpolarizzazione postuma: i Kv restano aperti per qualche ms e il potenziale si avvicina a E K⁺ (−77 mV); poi tutto torna al riposo.', parts: ['gk', 'ek', 'kv'], val: 5.5 },
    { testo: 'Refrattarietà assoluta: con molti Nav inattivati, un secondo stimolo anche doppio a 5 ms non fa partire nulla. È ciò che rende la propagazione unidirezionale.', parts: ['stim', 'nav', 'vcurve'], val: { t: 5.8, stim: 'ass' } },
    { testo: 'Refrattarietà relativa: a 10 ms una parte dei Nav è recuperata e uno stimolo più forte genera un secondo potenziale d\'azione, un po\' più piccolo.', parts: ['stim', 'vcurve'], val: { t: 11.2, stim: 'rel' } },
    { testo: 'Farmaci e tossine: la TTX (pesce palla) blocca i Nav e non parte nessun potenziale d\'azione; il TEA blocca i Kv e la ripolarizzazione diventa lentissima. Gli anestetici locali (lidocaina) bloccano i Nav dall\'interno.', parts: ['nav', 'kv', 'gates'], val: { t: 4, stim: 'sup', tea: true } }
  ]
};

/* ---------- TRASPORTO ASSONALE 1: veloce e lento (dal libro, fig. 8-4 e 8-5) ---------- */
F.assone = {
  titolo: 'Il trasporto assonale: veloce e lento', gruppo: 'Trasporto assonale', w: 900, h: 640, corso: 'nb',
  didascalia: 'Ridisegnata dalle figure del libro di neurochimica (cap. 8). Il neurone sintetizza quasi tutto nel corpo cellulare e lo spedisce lungo l\'assone sui microtubuli. Trasporto veloce: vescicole e mitocondri camminano con la chinesina verso il terminale (anterogrado) e tornano con la dineina (retrogrado). Trasporto lento: le proteine del citoscheletro e gli enzimi solubili avanzano di pochi millimetri al giorno. Scegli la vista.',
  controls(ctl, svg) {
    ctl.innerHTML = `<div class="row" role="group" aria-label="Tipo di trasporto"><button class="btn sm" type="button" data-v="veloce">Trasporto veloce</button><button class="btn sm" type="button" data-v="lento">Trasporto lento</button></div>`;
    const set = v => {
      const k = v === 'lento' ? 'lento' : 'veloce';
      ctl.querySelectorAll('[data-v]').forEach(b => { const on = b.dataset.v === k; b.classList.toggle('pri', on); b.setAttribute('aria-pressed', String(on)); });
      svg.querySelectorAll('[data-ax]').forEach(g => { g.style.display = g.dataset.ax === k ? '' : 'none'; });
    };
    ctl.onclick = e => { const b = e.target.closest('[data-v]'); if (b) set(b.dataset.v); };
    set('veloce'); return set;
  },
  svg() {
    let s = arrowDefs;
    const mito = (x, y, w = 34, h = 16) => `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="${h / 2}" fill="#a5d8ff" stroke="#1864ab" stroke-width="1.2"/><path d="M${x - w / 2 + 6} ${y}q3 -6 6 0t6 0t6 0t6 0" stroke="#1864ab" fill="none" stroke-width=".9"/>`;
    const ves = (x, y, r = 7) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffe8cc" stroke="#d9480f" stroke-width="1"/>`;
    const legs = (x, y, dir) => `<path d="M${x - 5} ${y}l${dir * 3} 7M${x + 5} ${y}l${dir * 3} 7" stroke="#5c3a1e" stroke-width="1.3"/><circle cx="${x - 5 + dir * 3}" cy="${y + 7}" r="2" fill="#5c3a1e"/><circle cx="${x + 5 + dir * 3}" cy="${y + 7}" r="2" fill="#5c3a1e"/>`;
    /* neurone */
    s += P('soma', `<path d="M20 60C120 40 260 120 330 230C380 236 420 236 760 236C800 236 812 200 840 196C880 196 892 240 892 300C892 360 880 404 840 404C812 400 800 364 760 364C420 364 380 364 330 370C260 480 120 560 20 540Z" fill="#d6ecf7" stroke="#4dabf7" stroke-width="3"/>`);
    s += P('nuc', `<path d="M20 200C80 200 110 250 110 300C110 350 80 400 20 400Z" fill="#e5dbff" stroke="#9c36b5" stroke-width="1.4"/>`);
    s += P('rer', `<path d="M140 420C160 400 200 430 220 410M140 440C164 420 204 452 228 430M146 460C170 444 206 470 230 452" stroke="#748ffc" stroke-width="5" fill="none" stroke-linecap="round"/>${[[154, 412], [176, 420], [198, 426], [160, 438], [190, 446], [214, 440], [170, 460], [200, 466]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#a0522d"/>`).join('')}`);
    s += P('golgi', `<path d="M230 330C250 350 250 380 232 398M242 326C264 350 264 384 244 404M254 324C278 350 278 386 256 408" stroke="#f08c00" stroke-width="5" fill="none" stroke-linecap="round"/>${ves(276, 318, 5)}${ves(284, 336, 5)}`);
    s += P('poly', `<path d="M140 120C150 110 162 126 172 116C182 106 192 124 204 114" stroke="#8d6e63" stroke-width="1.6" fill="none"/>${[[146, 114], [168, 118], [190, 112]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#ffc078" stroke="#a0522d"/>`).join('')}${T(210, 116, 'AAAA', 'start', 'hn')}`);
    s += P('mimp', mito(190, 190));
    s += `<path d="M180 128L188 176" stroke="#555" stroke-width="1.2" fill="none" marker-end="url(#tvA)"/><path d="M210 196C250 210 280 240 316 268" stroke="#555" stroke-width="1.2" fill="none" marker-end="url(#tvA)"/><path d="M234 410C270 400 300 360 316 300" stroke="#555" stroke-width="1.2" fill="none" marker-end="url(#tvA)"/>`;
    s += LT('nuc', 60, 300, 'Nucleo');
    s += L('rer', 160, 470, 130, 520, 'RE rugoso', 'middle');
    s += L('golgi', 256, 404, 290, 428, 'Golgi', 'start');
    s += L('poly', 150, 120, 120, 82, 'Polisomi liberi', 'middle');
    s += L('mimp', 176, 194, 130, 236, 'Import nel\nmitocondrio', 'middle');
    /* microtubuli */
    s += P('mt', `<rect x="330" y="282" width="440" height="7" rx="3" fill="#99e9f2" stroke="#0b7285"/><rect x="330" y="312" width="440" height="7" rx="3" fill="#99e9f2" stroke="#0b7285"/>${T(338, 302, '−', 'middle', 'dn')}${T(782, 302, '+', 'middle', 'dn')}`);
    s += LT('mt', 560, 302, 'Microtubuli', 'middle', 'sm');
    /* vista veloce */
    let fv = '';
    fv += P('kin', [ves(410, 268), mito(480, 270), ves(560, 268), ves(640, 268), mito(710, 270)].join('') + [410, 480, 560, 640, 710].map(x => legs(x, 274, 1)).join(''));
    fv += P('dyn', `<g>${[[450, 332], [610, 334]].map(([x, y]) => mito(x, y)).join('')}<path d="M520 322h26v22h-26z" fill="#fff3bf" stroke="#a69400"/>${[[526, 330], [538, 336], [530, 340]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.5" fill="#a69400"/>`).join('')}<circle cx="690" cy="334" r="9" fill="#e5dbff" stroke="#7048e8"/><circle cx="690" cy="334" r="3" fill="#7048e8"/></g>` + [450, 533, 610, 690].map(x => `<path d="M${x - 5} 326l-3 -7M${x + 5} 326l-3 -7" stroke="#5c3a1e" stroke-width="1.3"/>`).join(''));
    fv += P('ant', `${arr(420, 220, 720, 220, '#1f1a15', 2.4)}${T(570, 210, 'Anterogrado: 200–400 mm/giorno', 'middle', 'tt')}`);
    fv += P('ret', `${arr(720, 384, 420, 384, '#1f1a15', 2.4)}${T(570, 402, 'Retrogrado: 200–300 mm/giorno', 'middle', 'tt')}`);
    fv += P('term', `${[[846, 250], [862, 270], [850, 290], [868, 310], [848, 330], [862, 352]].map(([x, y]) => ves(x, y, 7)).join('')}`);
    fv += `<path d="M640 254L640 170M700 264L760 170" stroke="#555" stroke-dasharray="4 3"/><rect x="560" y="60" width="300" height="110" rx="12" fill="#eef8fc" stroke="#555"/>`;
    fv += `<rect x="574" y="140" width="272" height="9" rx="4" fill="#99e9f2" stroke="#0b7285"/>${mito(640, 104, 70, 30)}${ves(760, 106, 15)}<path d="M622 120l6 18M646 120l6 18M752 122l6 16M768 122l6 16" stroke="#5c3a1e" stroke-width="2"/>${arr(686, 104, 736, 104, '#1f1a15', 1.6)}${T(710, 82, 'Chinesina → +', 'middle', 'sm')}`;
    fv += `<path d="M450 342L470 450M690 344L720 450" stroke="#555" stroke-dasharray="4 3"/><rect x="390" y="450" width="200" height="112" rx="12" fill="#eef8fc" stroke="#555"/><rect x="610" y="450" width="250" height="112" rx="12" fill="#eef8fc" stroke="#555"/>`;
    fv += `<rect x="400" y="460" width="180" height="8" rx="4" fill="#99e9f2" stroke="#0b7285"/>${mito(490, 500, 80, 30)}<path d="M466 470l-6 14M490 470l-6 14M514 470l-6 14" stroke="#5c3a1e" stroke-width="2"/>${T(490, 548, 'Mitocondrio verso −', 'middle', 'sm')}`;
    fv += `<rect x="620" y="460" width="230" height="8" rx="4" fill="#99e9f2" stroke="#0b7285"/><circle cx="690" cy="506" r="22" fill="#e5dbff" stroke="#7048e8"/><circle cx="690" cy="506" r="7" fill="#7048e8"/><path d="M700 486l-6 -16" stroke="#5c3a1e" stroke-width="2"/><path d="M760 484h40v34h-40z" fill="#fff3bf" stroke="#a69400"/><path d="M772 484l-6 -16M790 484l-6 -16" stroke="#5c3a1e" stroke-width="2"/>${T(735, 548, 'Endosoma NGF-TrkA, corpi multivescicolari', 'middle', 'sm')}`;
    fv += L('kin', 480, 262, 470, 160, 'Chinesina\n(vescicole, mitocondri)', 'middle');
    fv += L('dyn', 533, 344, 600, 436, 'Dineina', 'middle');
    fv += L('term', 848, 360, 860, 430, 'Terminale', 'middle');
    fv += `<path id="ax-a" d="M300 270H850" fill="none" stroke="none"/><path id="ax-r" d="M850 334H330C300 334 260 420 230 440" fill="none" stroke="none"/>`;
    s += `<g data-ax="veloce">${fv}</g>`;
    /* vista lenta */
    let sl = '';
    const nf = (x, y, w) => { let d = `M${x} ${y}`; for (let i = 0; i < w; i += 12) d += `q3 -5 6 0t6 0`; return `<path d="${d}" stroke="#e8590c" stroke-width="2" fill="none"/><path d="${d.replace(/q3 -5/g, 'q3 5')}" stroke="#ffa94d" stroke-width="2" fill="none"/>`; };
    sl += P('nfil', nf(400, 262, 70) + nf(560, 338, 90) + nf(700, 262, 50));
    sl += P('mtseg', `<rect x="480" y="258" width="80" height="7" rx="3" fill="#ffc078" stroke="#d9480f"/><rect x="620" y="334" width="60" height="7" rx="3" fill="#ffc078" stroke="#d9480f"/>`);
    sl += P('mf', `${Array.from({ length: 10 }, (_, i) => `<circle cx="${420 + i * 6}" cy="${338 + (i % 2) * 3}" r="3" fill="#ff8787" stroke="#c92a2a" stroke-width=".6"/>`).join('')}${Array.from({ length: 8 }, (_, i) => `<circle cx="${770 - i * 6}" cy="${262 + (i % 2) * 3}" r="3" fill="#ff8787" stroke="#c92a2a" stroke-width=".6"/>`).join('')}`);
    sl += P('slow', `${arr(420, 220, 720, 220, '#e8590c', 2.4)}${T(570, 210, 'Lento: SCa 0,2–1 · SCb 2–8 mm/giorno', 'middle', 'tt')}`);
    sl += `<rect x="390" y="440" width="150" height="110" rx="12" fill="#eef8fc" stroke="#555"/><rect x="555" y="440" width="150" height="110" rx="12" fill="#eef8fc" stroke="#555"/><rect x="720" y="440" width="150" height="110" rx="12" fill="#eef8fc" stroke="#555"/>`;
    sl += nf(410, 486, 110) + `<rect x="575" y="476" width="110" height="20" rx="10" fill="#ffc078" stroke="#d9480f"/>${Array.from({ length: 9 }, (_, i) => `<path d="M${585 + i * 11} 476V496" stroke="#d9480f" stroke-width=".8"/>`).join('')}${Array.from({ length: 18 }, (_, i) => `<circle cx="${740 + i * 6}" cy="${484 + (i % 2) * 4}" r="3.5" fill="#ff8787" stroke="#c92a2a" stroke-width=".6"/>`).join('')}`;
    sl += T(465, 530, 'Neurofilamenti (SCa)', 'middle', 'sm') + T(630, 530, 'Microtubuli (SCa)', 'middle', 'sm') + T(795, 530, 'Microfilamenti (SCb)', 'middle', 'sm');
    sl += L('nfil', 420, 262, 420, 170, 'Neurofilamenti', 'middle') + L('mtseg', 520, 258, 560, 160, 'Tubulina polimerizzata', 'middle') + L('mf', 440, 340, 340, 470, 'Actina,\nenzimi solubili', 'middle');
    s += `<g data-ax="lento">${sl}</g>`;
    s += T(450, 616, 'Libro, tab. 8-1 · Veloce anterogrado 200–400 mm/giorno · Mitocondri 50–100 · Retrogrado 200–300 · SCb 2–8 · SCa 0,2–1', 'middle', 'sm');
    return s;
  },
  parts: {
    soma: ['Corpo cellulare e assone', 'Il soma sintetizza quasi tutte le proteine; l\'assone può essere lungo fino a 1 m (motoneuroni). Il trasporto assonale fu dimostrato da Weiss e Hiscoe (1948) legando un nervo: l\'assoplasma si accumula a monte.'],
    nuc: ['Nucleo', 'Contiene i geni da cui partono gli mRNA.'],
    rer: ['Reticolo endoplasmatico rugoso', 'Sintesi delle proteine di membrana e di secrezione (vescicole sinaptiche, recettori, neuropeptidi): poi passano al Golgi.'],
    golgi: ['Apparato di Golgi', 'Glicosila e smista le proteine in vescicole destinate all\'assone. Nel libro gli inibitori (monensina) bloccano il trasporto veloce a questo livello.'],
    poly: ['Polisomi liberi', 'Sintetizzano le proteine citosoliche: citoscheletro, enzimi solubili e le proteine mitocondriali codificate nel nucleo.'],
    mimp: ['Import nel mitocondrio', 'Le proteine mitocondriali sintetizzate nel citoplasma entrano attraverso TOM/TIM; poi i mitocondri vengono spediti nell\'assone.'],
    mt: ['Microtubuli', 'Binari polarizzati: nell\'assone hanno tutti l\'estremità + verso il terminale. La chinesina va verso +, la dineina verso −. Stabilizzati da tau; i farmaci che li alterano (vincristina, paclitaxel) causano neuropatie periferiche.'],
    kin: ['Trasporto anterogrado (chinesina)', 'Vescicole di membrana, precursori delle vescicole sinaptiche, mitocondri, mRNA. È il trasporto più veloce (fino a circa 400 mm al giorno).'],
    dyn: ['Trasporto retrogrado (dineina)', 'Riporta al soma endosomi con fattori di crescita (NGF legato a TrkA), corpi multivescicolari da degradare e mitocondri danneggiati. È anche la via usata da virus (rabbia, herpes) e dalla tossina tetanica.'],
    ant: ['Anterogrado', 'Dal corpo cellulare al terminale, verso l\'estremità + dei microtubuli.'],
    ret: ['Retrogrado', 'Dal terminale al corpo cellulare: informa il soma su cosa succede alla periferia (segnali trofici, lesioni).'],
    term: ['Terminale sinaptico', 'Riceve vescicole e mitocondri; da qui partono le vescicole di riciclo verso il soma.'],
    nfil: ['Neurofilamenti', 'Filamenti intermedi (NF-L, NF-M, NF-H): danno calibro all\'assone. Viaggiano con la componente lenta SCa; il loro accumulo si vede nella SLA.'],
    mtseg: ['Tubulina e microtubuli', 'Viaggiano con la componente lenta SCa insieme ai neurofilamenti.'],
    mf: ['Actina ed enzimi solubili', 'Componente lenta SCb (2–8 mm al giorno): actina, enzimi della glicolisi, clatrina, calmodulina, sinapsine.'],
    slow: ['Trasporto lento', 'In realtà è un trasporto veloce interrotto da lunghe pause («stop and go»): la media è di pochi millimetri al giorno. Per rinnovare il citoscheletro di un assone lungo servono mesi.']
  },
  passi: [
    { testo: 'Quasi tutte le proteine si fanno nel corpo cellulare: polisomi liberi per citoscheletro, enzimi e proteine mitocondriali; RE rugoso e Golgi per le proteine di membrana e di secrezione.', parts: ['nuc', 'poly', 'rer', 'golgi', 'mimp'], val: 'veloce' },
    { testo: 'I microtubuli dell\'assone sono tutti orientati con l\'estremità + verso il terminale: fanno da binari.', parts: ['mt'], val: 'veloce' },
    { testo: 'Trasporto veloce anterogrado: la chinesina porta vescicole e mitocondri verso il terminale, fino a 400 mm al giorno, consumando ATP.', parts: ['kin', 'ant', 'mt'], pulse: ['ax-a'], val: 'veloce' },
    { testo: 'Trasporto retrogrado: la dineina riporta al soma endosomi con NGF-TrkA, corpi multivescicolari e mitocondri vecchi. È la strada di rabbia, herpes e tossina tetanica.', parts: ['dyn', 'ret', 'term'], pulse: ['ax-r'], val: 'veloce' },
    { testo: 'Trasporto lento: neurofilamenti e tubulina (SCa, 0,2–1 mm al giorno), actina ed enzimi solubili (SCb, 2–8 mm al giorno). Sono gli stessi motori, ma con lunghe pause.', parts: ['nfil', 'mtseg', 'mf', 'slow'], val: 'lento' },
    { testo: 'Quando il trasporto si inceppa il terminale resta senza rifornimenti: è un difetto precoce in SLA (KIF5A, dinactina), Alzheimer (tau), Huntington e nelle neuropatie da chemioterapici.', parts: ['mt', 'kin', 'dyn'], val: 'veloce' }
  ]
};

/* ---------- TRASPORTO ASSONALE 2: i motori molecolari ---------- */
F.motori = {
  titolo: 'Chinesina e dineina: i motori sui microtubuli', gruppo: 'Trasporto assonale', w: 900, h: 560, corso: 'nb',
  didascalia: 'In alto un microtubulo: 13 protofilamenti di dimeri α/β-tubulina con l\'estremità + verso il terminale. La chinesina-1 cammina «una mano dopo l\'altra» verso +, 8 nm per ogni ATP; la dineina citoplasmatica, con il complesso della dinactina, va verso −. Tau stabilizza il microtubulo. Usa il cursore per far fare un passo alla chinesina.',
  controls(ctl, svg) {
    ctl.innerHTML = `<label class="tavsl">Ciclo della chinesina <input type="range" min="0" max="3" step="1" value="0" aria-label="Fase del ciclo"><span class="mut small" data-f></span></label>`;
    const inp = ctl.querySelector('input'), lab = ctl.querySelector('[data-f]');
    const F4 = ['1. Testa A legata (ADP rilasciato), testa B indietro con ADP', '2. ATP si lega alla testa A: il linker del collo si aggancia', '3. La testa B è lanciata in avanti di 16 nm e si lega', '4. A idrolizza ATP e si stacca: il carico è avanzato di 8 nm'];
    const set = v => {
      const k = Math.max(0, Math.min(3, Math.round(+v))); inp.value = k; lab.textContent = F4[k];
      const q = s => svg.querySelector(s);
      const bx = [380, 380, 460, 460][k], ax = [420, 420, 420, 500][k], cx = [400, 404, 440, 480][k], by = k === 1 ? 214 : 226;
      q('#mo-hA').setAttribute('transform', `translate(${ax - 420} 0)`); q('#mo-hB').setAttribute('transform', `translate(${bx - 380} ${by - 226})`);
      q('#mo-st').setAttribute('transform', `translate(${cx - 400} 0)`);
      q('#mo-atp').style.display = k === 1 || k === 2 ? '' : 'none';
      q('#mo-adp').setAttribute('transform', `translate(${k >= 2 ? 80 : 0} 0)`);
    };
    inp.oninput = () => set(inp.value); set(0); return set;
  },
  svg() {
    let s = arrowDefs;
    /* microtubulo */
    let mt = '';
    for (let r = 0; r < 3; r++) for (let i = 0; i < 26; i++) { const x = 70 + i * 30 + (r % 2) * 6, y = 248 + r * 16; mt += `<ellipse cx="${x}" cy="${y}" rx="7.5" ry="7" fill="${i % 2 ? '#99e9f2' : '#c5f6fa'}" stroke="#0b7285" stroke-width=".8"/><ellipse cx="${x + 15}" cy="${y}" rx="7.5" ry="7" fill="${i % 2 ? '#66d9e8' : '#99e9f2'}" stroke="#0b7285" stroke-width=".8"/>`; }
    s += P('mt', `<rect x="58" y="238" width="800" height="52" rx="6" fill="#e3fafc"/>${mt}`);
    s += T(46, 270, '−', 'middle', 'pan') + T(872, 270, '+', 'middle', 'pan') + T(46, 300, 'soma', 'middle', 'sm') + T(872, 300, 'terminale', 'middle', 'sm');
    s += P('dimer', `<rect x="96" y="240" width="38" height="16" rx="7" fill="none" stroke="#c2410c" stroke-width="2"/>`);
    s += L('dimer', 115, 256, 115, 330, 'Dimero α/β-tubulina\n(8 nm)', 'middle');
    s += L('mt', 700, 290, 700, 326, 'Microtubulo (13 protofilamenti)', 'middle');
    /* tau */
    s += P('tau', `<path d="M620 252C640 236 660 268 680 252C700 236 720 268 740 252" stroke="#e64980" stroke-width="3" fill="none"/>${[630, 690].map(x => `<circle cx="${x}" cy="244" r="4" fill="#fff" stroke="#e64980"/>`).join('')}`);
    s += L('tau', 740, 254, 790, 216, 'Tau (MAP)', 'middle');
    /* chinesina */
    s += `<g id="mo-st">${P('cargo', `<circle cx="400" cy="90" r="34" fill="#ffe8cc" stroke="#d9480f" stroke-width="1.4"/>${T(400, 94, 'vescicola', 'middle', 'hn')}`)}${P('klc', `<ellipse cx="400" cy="134" rx="14" ry="8" fill="#d3f9d8" stroke="#2b8a3e"/>`)}${P('stalk', `<path d="M400 142C396 160 404 176 400 196" stroke="#5f3dc4" stroke-width="4" fill="none"/>`)}</g>`;
    s += `<g id="mo-hA">${P('head', `<path d="M400 196L420 222" stroke="#5f3dc4" stroke-width="2.5"/><ellipse cx="420" cy="230" rx="14" ry="10" fill="#b197fc" stroke="#5f3dc4"/>${T(420, 234, 'A', 'middle', 'hn')}`)}<g id="mo-atp"><circle cx="438" cy="216" r="8" fill="#ffd43b" stroke="#a69400"/>${T(438, 219, 'ATP', 'middle', 'ion')}</g></g>`;
    s += `<g id="mo-hB"><path d="M400 196L380 222" stroke="#5f3dc4" stroke-width="2.5"/><ellipse cx="380" cy="230" rx="14" ry="10" fill="#d0bfff" stroke="#5f3dc4"/>${T(380, 234, 'B', 'middle', 'hn')}<g id="mo-adp"><circle cx="362" cy="216" r="8" fill="#e9ecef" stroke="#868e96"/>${T(362, 219, 'ADP', 'middle', 'ion')}</g></g>`;
    s += L('cargo', 372, 70, 300, 52, 'Carico', 'end') + L('klc', 386, 134, 300, 122, 'Catene leggere\n(aggancio al carico)', 'end') + L('stalk', 398, 168, 300, 178, 'Coiled-coil', 'end') + L('head', 432, 236, 520, 176, 'Teste motrici\n(KIF5, ATPasi)', 'start');
    s += arr(470, 66, 560, 66, '#1f1a15', 2) + T(566, 70, 'verso + (anterogrado)', 'start', 'tt');
    /* dineina */
    s += `<g transform="translate(0 0)">${P('dynein', `<circle cx="250" cy="400" r="34" fill="#ffd8a8" stroke="#e8590c" stroke-width="1.4"/><circle cx="250" cy="400" r="12" fill="#fff" stroke="#e8590c"/>${Array.from({ length: 6 }, (_, i) => { const a = i * Math.PI / 3; return `<circle cx="${(250 + 23 * Math.cos(a)).toFixed(1)}" cy="${(400 + 23 * Math.sin(a)).toFixed(1)}" r="6" fill="#ffc078" stroke="#e8590c" stroke-width=".7"/>`; }).join('')}<path d="M232 372L214 296" stroke="#e8590c" stroke-width="2.5"/><circle cx="212" cy="292" r="5" fill="#e8590c"/><circle cx="320" cy="400" r="28" fill="#ffd8a8" stroke="#e8590c" stroke-width="1.4"/><path d="M308 376L296 296" stroke="#e8590c" stroke-width="2.5"/><circle cx="294" cy="292" r="5" fill="#e8590c"/>`)}${P('dctn', `<path d="M350 410H460" stroke="#7048e8" stroke-width="8" stroke-linecap="round"/><path d="M380 410L372 380" stroke="#7048e8" stroke-width="3"/>`)}${P('cargo2', `<rect x="470" y="384" width="80" height="52" rx="14" fill="#e5dbff" stroke="#7048e8"/>${T(510, 414, 'endosoma', 'middle', 'hn')}`)}</g>`;
    s += L('dynein', 250, 434, 250, 470, 'Dineina citoplasmatica\n(anello AAA+, stelo)', 'middle') + L('dctn', 430, 414, 430, 470, 'Dinactina + BICD2', 'middle') + L('cargo2', 540, 436, 548, 470, 'NGF-TrkA', 'middle');
    s += arr(160, 360, 70, 360, '#1f1a15', 2) + T(166, 364, 'verso −', 'start', 'tt');
    s += P('drug', `<rect x="620" y="340" width="260" height="190" rx="10" fill="#fffdf8" stroke="#ccc"/>${T(634, 364, 'Farmaci e malattie', 'start', 'dn')}${T(634, 388, 'Paclitaxel: stabilizza i microtubuli', 'start', 'sm')}${T(634, 406, 'Vincristina, colchicina: li smontano', 'start', 'sm')}${T(634, 424, '→ neuropatia periferica', 'start', 'sm')}${T(634, 448, 'KIF5A: paraplegia spastica, SLA', 'start', 'sm')}${T(634, 466, 'DCTN1 (p150Glued): sindrome di Perry', 'start', 'sm')}${T(634, 484, 'DYNC1H1: SMA a prevalenza distale', 'start', 'sm')}${T(634, 508, 'Tau iperfosforilata: si stacca', 'start', 'sm')}${T(634, 524, '(Alzheimer, tauopatie)', 'start', 'sm')}`);
    return s;
  },
  parts: {
    mt: ['Microtubulo', 'Tubo cavo di 25 nm formato da 13 protofilamenti di α/β-tubulina. L\'estremità + (β esposta) cresce più in fretta. Nell\'assone tutte le + guardano al terminale; nei dendriti l\'orientamento è misto.'],
    dimer: ['Dimero α/β-tubulina', 'Unità di 8 nm: è anche la lunghezza del passo della chinesina. La β-tubulina lega GTP che poi idrolizza (instabilità dinamica).'],
    tau: ['Tau', 'Proteina associata ai microtubuli (MAPT) tipica dell\'assone: li stabilizza e li distanzia. Se è iperfosforilata si stacca e forma grovigli neurofibrillari (Alzheimer, demenze frontotemporali).'],
    cargo: ['Carico', 'Vescicole, precursori delle vescicole sinaptiche (KIF1A), mitocondri (tramite Miro e Milton/TRAK), mRNA.'],
    klc: ['Catene leggere della chinesina', 'Agganciano il carico tramite adattatori (JIP, TRAK). La fosforilazione regola il distacco.'],
    stalk: ['Coiled-coil', 'Lo stelo che unisce le due catene pesanti; nella forma inattiva la coda si ripiega sulle teste e le blocca.'],
    head: ['Teste motrici della chinesina-1', 'Domini ATPasi che legano il microtubulo. Camminano a mano alterna: ogni ATP fa avanzare il carico di 8 nm, circa 100 passi al secondo (circa 1 µm/s). Mutazioni di KIF5A: paraplegia spastica (SPG10), SLA.'],
    dynein: ['Dineina citoplasmatica', 'Motore enorme (circa 1,4 MDa): anello di sei domini AAA+ con uno stelo che lega il microtubulo. Va verso −: porta il carico al soma. Mutazioni di DYNC1H1: neuropatie e atrofia muscolare spinale distale.'],
    dctn: ['Dinactina', 'Complesso che attiva la dineina e la collega al carico con adattatori come BICD2. La subunità p150Glued (DCTN1) è mutata nella sindrome di Perry e in alcune forme di SLA.'],
    cargo2: ['Endosoma di segnalazione', 'NGF legato a TrkA viaggia verso il soma e attiva programmi di sopravvivenza: è il classico segnale neurotrofico retrogrado.'],
    drug: ['Farmaci e malattie', 'Gli antitumorali che agiscono sui microtubuli danno neuropatia periferica perché le fibre più lunghe restano senza rifornimenti.']
  },
  passi: [
    { testo: 'Il microtubulo è fatto di dimeri α/β-tubulina in 13 protofilamenti; nell\'assone l\'estremità + guarda al terminale. Tau lo stabilizza.', parts: ['mt', 'dimer', 'tau'], val: 0 },
    { testo: 'La chinesina-1 ha due teste motrici, uno stelo a coiled-coil e catene leggere che agganciano il carico.', parts: ['head', 'stalk', 'klc', 'cargo'], val: 0 },
    { testo: 'L\'ATP si lega alla testa attaccata al microtubulo: il linker del collo si aggancia e spinge in avanti la testa posteriore.', parts: ['head'], val: 1 },
    { testo: 'La testa posteriore scavalca e si lega 16 nm più avanti; il carico avanza di 8 nm.', parts: ['head', 'cargo'], val: 2 },
    { testo: 'La vecchia testa anteriore idrolizza l\'ATP e si stacca: il ciclo ricomincia. Un ATP, un passo: circa 1 µm al secondo verso +.', parts: ['head', 'stalk'], val: 3 },
    { testo: 'La dineina citoplasmatica, attivata dalla dinactina e da BICD2, cammina verso −: porta al soma endosomi con NGF-TrkA e materiale da degradare.', parts: ['dynein', 'dctn', 'cargo2'], val: 0 },
    { testo: 'Farmaci che stabilizzano o smontano i microtubuli e mutazioni dei motori fermano il trasporto: neuropatie, SLA, sindrome di Perry, tauopatie.', parts: ['drug', 'tau'], val: 0 }
  ]
};

/* =====================================================================
   SINAPSI: base comune (terminale, fessura, spina, astrociti) come nelle figure 13-2 e 17-2 del libro
   ===================================================================== */
const SY = { pre: '#e7f1fb', preo: '#4a90c2', post: '#eef7ea', posto: '#5a9a52', astro: '#f3e8fb', astroo: '#9c6ac4' };
/* ---------- disegno realistico: gradienti, citoscheletro, organelli ---------- */
const synDefs = `<defs><radialGradient id="gPre" cx=".45" cy=".38" r=".75"><stop offset="0" stop-color="#f6faff"/><stop offset=".7" stop-color="#e1eef9"/><stop offset="1" stop-color="#bcd6ee"/></radialGradient><radialGradient id="gPost" cx=".5" cy=".3" r=".8"><stop offset="0" stop-color="#f6fbf3"/><stop offset=".7" stop-color="#e4f2de"/><stop offset="1" stop-color="#c3e0b9"/></radialGradient><radialGradient id="gAst" cx=".55" cy=".45" r=".7"><stop offset="0" stop-color="#fbf5fe"/><stop offset="1" stop-color="#e3cdf2"/></radialGradient><radialGradient id="gVes" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e6eaf0"/></radialGradient><linearGradient id="gMito" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe3c2"/><stop offset="1" stop-color="#f5b273"/></linearGradient></defs>`;
const synPre = () => synDefs + `<path d="M418 22C418 46 420 60 404 70C330 86 266 132 262 190C258 228 284 250 330 252H530C578 250 602 226 598 188C592 128 542 84 476 70C462 62 464 46 464 22Z" fill="url(#gPre)" stroke="${SY.preo}" stroke-width="2"/><path d="M428 24V84M441 24V92M454 24V84" stroke="#8fb3d6" stroke-width="1.4" stroke-dasharray="11 3"/><path d="M282 216l10 -6l8 4M276 196l9 2M580 206l-8 -8l-8 2M372 92l10 -6l10 2M500 86l10 4l6 8M560 112l6 10" stroke="#9fb6cc" stroke-width=".9" fill="none" stroke-linecap="round"/>${[425, 485].map(x => `<path d="M${x - 8} 252L${x} 238L${x + 8} 252Z" fill="#5c6b7a" opacity=".5"/>`).join('')}`;
const synPost = () => `<path d="M300 292H560C602 294 616 330 600 366C586 398 522 410 478 420C470 452 470 492 478 520H646V604H246V520H386C394 492 394 452 386 420C342 410 274 398 260 366C244 330 258 294 300 292Z" fill="url(#gPost)" stroke="${SY.posto}" stroke-width="2" stroke-linejoin="round"/><path d="M247 521V603M645 521V603" stroke="#fff" stroke-width="3"/>${[440, 454, 468].map(y => `<path d="M404 ${y}q26 -6 52 0" stroke="#8fbf86" stroke-width="3" fill="none" stroke-linecap="round"/>`).join('')}<path d="M330 388l14 -8l12 6M360 398l10 -10M528 386l-12 -8l-10 6M500 400l-8 -10" stroke="#9cbf95" stroke-width="1" fill="none" stroke-linecap="round"/><path d="M252 540H640M252 556H640M252 588H640" stroke="#a8cfa0" stroke-width="1.3" stroke-dasharray="16 3"/><ellipse cx="590" cy="572" rx="26" ry="9" fill="url(#gMito)" stroke="#d9480f"/>${[-2, -1, 0, 1, 2].map(i => `<path d="M${590 + i * 9} ${i % 2 ? 564 : 580}v${i % 2 ? 6 : -6}" stroke="#d9480f" stroke-width="1.3"/>`).join('')}`;
const astroShape = `<path d="M636 300C628 270 640 244 664 236C690 226 700 206 730 200C770 192 800 214 840 206C870 200 890 220 896 240V330C870 344 840 336 810 346C780 356 760 340 730 344C700 348 680 330 660 326C646 322 638 314 636 300Z" fill="url(#gAst)" stroke="${SY.astroo}" stroke-width="1.6"/><path d="M640 292C626 296 612 294 604 288C612 282 626 280 640 276Z" fill="url(#gAst)" stroke="${SY.astroo}" stroke-width="1.2"/><path d="M690 300c30 -14 60 6 96 -10M714 232c30 10 60 -6 110 4M840 330c10 -20 30 -30 50 -30" stroke="#caa6e3" stroke-width="1.1" fill="none"/>${[[700, 250], [718, 270], [760, 244], [846, 290], [868, 256], [820, 236], [742, 300]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.2" fill="#b98bd6"/>`).join('')}<ellipse cx="854" cy="314" rx="16" ry="6" fill="url(#gMito)" stroke="#d9480f" stroke-width=".8"/>`;
const synAstroR = () => astroShape;
const synAstroL = () => `<g transform="matrix(-1 0 0 1 860 0)">${astroShape}</g>`;
const synMito = (x = 330, y = 198) => `<ellipse cx="${x}" cy="${y}" rx="38" ry="15" fill="url(#gMito)" stroke="#d9480f" stroke-width="1.2"/><ellipse cx="${x}" cy="${y}" rx="34" ry="11.5" fill="none" stroke="#e8590c" stroke-width=".6"/>${[-3, -2, -1, 0, 1, 2, 3].map(i => `<path d="M${x + i * 9} ${i % 2 ? y - 12 : y + 12}v${i % 2 ? 10 : -10}" stroke="#d9480f" stroke-width="1.6" stroke-linecap="round"/>`).join('')}`;
const synVes = (x, y, r, col) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#gVes)" stroke="#868e96" stroke-width="1.2"/>${[[-3, -3], [3, 2], [-2, 4], [4, -4]].map(([a, b]) => `<circle cx="${x + a * r / 12}" cy="${y + b * r / 12}" r="${Math.max(1.6, r / 7)}" fill="${col}"/>`).join('')}`;
/* neuroni: soma a goccia con nucleo e nucleolo, dendriti che si assottigliano */
const taper = (x1, y1, x2, y2, w1, w2) => { const dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, f = n => n.toFixed(1); return `M${f(x1 + nx * w1 / 2)} ${f(y1 + ny * w1 / 2)}L${f(x2 + nx * w2 / 2)} ${f(y2 + ny * w2 / 2)}L${f(x2 - nx * w2 / 2)} ${f(y2 - ny * w2 / 2)}L${f(x1 - nx * w1 / 2)} ${f(y1 - ny * w1 / 2)}Z`; };
const dendr = (segs, col) => `<path d="${segs.map(a => taper(...a)).join('')}" fill="${col}" stroke="${col}" stroke-width=".6" stroke-linejoin="round"/>`;
const soma = (x, y, r, f, s) => `<path d="M${x} ${y - r * 1.25}C${x + r * .7} ${y - r * .6} ${x + r * 1.2} ${y + r * .3} ${x + r * .9} ${y + r * .8}C${x + r * .4} ${y + r * 1.1} ${x - r * .4} ${y + r * 1.1} ${x - r * .9} ${y + r * .8}C${x - r * 1.2} ${y + r * .3} ${x - r * .7} ${y - r * .6} ${x} ${y - r * 1.25}Z" fill="${f}" stroke="${s}" stroke-width="1.4"/><circle cx="${x}" cy="${y + r * .15}" r="${r * .42}" fill="#ece6f8" stroke="#7e6aa8" stroke-width=".8"/><circle cx="${x + r * .1}" cy="${y + r * .1}" r="${Math.max(1.4, r * .13)}" fill="#5f3dc4"/>`;
const gpcrAt = (x, y, col) => Array.from({ length: 7 }, (_, j) => `<rect x="${x - 15 + j * 4.4}" y="${y}" width="4" height="22" rx="2" fill="${col}" stroke="#333" stroke-width=".5"/>`).join('');
const synPsd = () => `<path d="M332 293H528" stroke="#2b5d27" stroke-width="7" stroke-linecap="round" opacity=".55"/>`;
const synCav = () => `<rect x="349" y="242" width="12" height="16" rx="3" fill="#69db7c" stroke="#2b8a3e"/><rect x="503" y="242" width="12" height="16" rx="3" fill="#69db7c" stroke="#2b8a3e"/>`;
const rcp = (x, kind, col) => kind === 'i' ? `<rect x="${x - 9}" y="276" width="7" height="34" rx="3" fill="${col}" stroke="#333" stroke-width=".8"/><rect x="${x + 2}" y="276" width="7" height="34" rx="3" fill="${col}" stroke="#333" stroke-width=".8"/>` : Array.from({ length: 4 }, (_, j) => `<rect x="${x - 10 + j * 5}" y="276" width="4.5" height="34" rx="2" fill="${col}" stroke="#333" stroke-width=".6"/>`).join('');

/* generatore delle tavole «sinapsi di un neurotrasmettitore» */
function ntSyn(c) {
  const slots = [372, 430, 488], ids = [];
  const f = {
    titolo: c.titolo, gruppo: 'Sinapsi', w: 900, h: 620, corso: 'nb', didascalia: c.didascalia,
    svg() {
      let s = arrowDefs;
      s += P('astro', synAstroL() + synAstroR());
      s += P('pre', synPre()) + P('post', synPost()) + P('psd', synPsd());
      s += P('cleft', `<rect x="336" y="252" width="188" height="36" fill="#fffbe6" opacity=".6"/>`);
      s += P('mito', synMito());
      s += P('ves', [[395, 236, 12], [455, 236, 12], [420, 205, 11], [468, 190, 11], [410, 170, 10]].map(([x, y, r]) => synVes(x, y, r, c.col)).join(''));
      s += P('vt', `<circle cx="530" cy="170" r="22" fill="#fff" stroke="#868e96" stroke-width="1.4"/>${[[524, 164], [536, 170], [526, 178], [538, 160]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="${c.col}"/>`).join('')}<rect x="504" y="160" width="9" height="20" rx="3" fill="#ffd43b" stroke="#a69400"/>`);
      if (c.vesEnz) s += P('venz', `<ellipse cx="530" cy="200" rx="18" ry="7" fill="#fff3bf" stroke="#a69400"/>`) + LT('venz', 530, 200, c.vesEnz[0], 'middle', 'sm');
      s += P('cav', synCav());
      s += P('ptr', `<circle cx="268" cy="143" r="8" fill="#63e6be" stroke="#087f5b" stroke-width="1.4"/>`);
      s += `${arr(206, 143, 256, 143, '#087f5b', 1.6)}${T(200, 147, c.prec[0], 'end', 'tt')}`;
      const ex = c.enz.length === 1 ? [390] : [345, 430];
      c.enz.forEach((e, i) => { s += P('e' + (i + 1), `<ellipse cx="${ex[i]}" cy="108" rx="34" ry="12" fill="#fff3bf" stroke="#a69400"/>`) + LT('e' + (i + 1), ex[i], 108, e[0], 'middle', 'sm'); });
      s += `<path d="M277 138L${ex[0] - 34} 114" stroke="#555" stroke-width="1.3" fill="none" marker-end="url(#tvA)"/>`;
      if (ex.length > 1) s += `<path d="M381 108H394" stroke="#555" stroke-width="1.3" marker-end="url(#tvA)"/>`;
      s += `<path d="M${ex[ex.length - 1] + 26} 118L506 158" stroke="#555" stroke-width="1.3" fill="none" marker-end="url(#tvA)"/>`;
      if (c.mitoIn) s += `<path d="M340 184L${ex[0] - 14} 122" stroke="#d9480f" stroke-width="1.3" stroke-dasharray="4 3" fill="none" marker-end="url(#tvA)"/>`;
      /* recettori */
      c.rec.forEach((r, i) => {
        const x = slots[i], col = r[3] || (r[2] === 'i' ? '#74c0fc' : '#b197fc');
        s += P('r' + i, rcp(x, r[2], col) + (r[2] === 'm' ? `<ellipse cx="${x}" cy="334" rx="17" ry="9" fill="#ffc9de" stroke="#a61e4d"/>${T(x, 337.5, r[4] || 'G', 'middle', 'hn')}` : ''));
      });
      if (c.rec[0]) s += L('r0', slots[0] - 4, 312, 252, 404, c.rec[0][0], 'end');
      if (c.rec[1]) s += L('r1', slots[1], c.rec[1][2] === 'm' ? 343 : 312, 430, 494, c.rec[1][0], 'middle');
      if (c.rec[2]) s += L('r2', slots[2] + 6, c.rec[2][2] === 'm' ? 340 : 312, 626, 404, c.rec[2][0], 'start');
      /* autorecettore */
      s += P('auto', `<rect x="551" y="234" width="16" height="24" rx="4" fill="#d0bfff" stroke="#5f3dc4"/>`) + L('auto', 566, 244, 644, 234, c.auto[0], 'start');
      /* ricaptazione presinaptica */
      if (c.rt) s += P('rt', `<rect x="584" y="214" width="16" height="22" rx="4" fill="#63e6be" stroke="#087f5b"/>`) + `<path d="M640 230C624 230 612 226 604 225" stroke="#087f5b" stroke-width="1.3" fill="none" marker-end="url(#tvA)"/>` + L('rt', 592, 216, 644, 200, c.rt[0], 'start');
      /* trasportatore e enzima astrocitario */
      if (c.art) s += P('art', `<rect x="634" y="262" width="16" height="22" rx="4" fill="#63e6be" stroke="#087f5b"/>`) + `<path d="M560 278C590 280 612 276 630 274" stroke="#087f5b" stroke-width="1.3" fill="none" marker-end="url(#tvA)"/>` + L('art', 650, 278, 700, 354, c.art[0], 'start');
      if (c.aenz) s += P('aenz', `<ellipse cx="790" cy="262" rx="50" ry="12" fill="#fff3bf" stroke="#a69400"/>`) + LT('aenz', 790, 262, c.aenz[0], 'middle', 'sm');
      /* degradazione */
      if (c.deg) {
        const d = c.deg;
        if (d.where === 'mito') s += P('deg', `<ellipse cx="330" cy="176" rx="26" ry="8" fill="#ffe066" stroke="#a69400"/>`) + LT('deg', 330, 176, d.short, 'middle', 'sm');
        else s += P('deg', `<ellipse cx="498" cy="272" rx="20" ry="8" fill="#ffe066" stroke="#a69400"/>`) + LT('deg', 498, 272, d.short, 'middle', 'sm');
      }
      /* NT nella fessura */
      s += P('nt', [[360, 262], [384, 274], [410, 262], [432, 278], [452, 264], [474, 278], [372, 282], [420, 284]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.4" fill="${c.col}" stroke="#333" stroke-width=".5"/>`).join(''));
      /* nomi generali */
      s += L('vt', 508, 164, 644, 140, c.vt[0], 'start');
      s += L('ves', 468, 190, 644, 170, 'Vescicole sinaptiche', 'start');
      s += L('ptr', 270, 135, 232, 100, c.prec[1], 'end');
      s += L('cav', 354, 254, 300, 274, 'CaV2.1/2.2', 'end');
      s += L('mito', 296, 206, 246, 216, 'Mitocondrio', 'end');
      s += L('pre', 474, 50, 524, 40, 'Terminale presinaptico', 'start');
      s += L('post', 470, 560, 520, 590, 'Spina postsinaptica', 'start');
      s += L('psd', 526, 294, 612, 378, 'Densità postsinaptica', 'start');
      s += L('nt', 360, 262, 300, 316, c.nt, 'end');
      s += LT('astro', 120, 282, 'Astrocita', 'middle', 'sm') + LT('astro', 790, 318, 'Astrocita', 'middle', 'sm');
      /* origine (macro) */
      s += P('orig', `<rect x="20" y="440" width="220" height="170" rx="10" fill="#fffdf8" stroke="#ccc"/><g transform="translate(14 462) scale(.22)">${brainSag()}<circle cx="${c.dot[0]}" cy="${c.dot[1]}" r="22" fill="${c.col}" stroke="#1f1a15" stroke-width="5"/></g>`);
      s += T(32, 460, 'Dove sono i neuroni', 'start', 'sm') + c.orig[0].map((t, i) => T(32, 562 + i * 17, t, 'start', 'sm')).join('');
      /* farmaci */
      s += P('drug', `<rect x="650" y="440" width="240" height="170" rx="10" fill="#fffdf8" stroke="#ccc"/>${T(664, 462, 'Farmaci e malattie', 'start', 'dn')}${c.drugs[0].map((t, i) => T(664, 486 + i * 18, t, 'start', 'sm')).join('')}`);
      s += `<path id="${c.id}-p" d="M206 143H268L${ex[0]} 108${ex.length > 1 ? `H${ex[1]}` : ''}L530 170L455 236L440 272L430 300" fill="none" stroke="none"/>`;
      return s;
    },
    parts: Object.assign({
      pre: ['Terminale presinaptico', 'Bottone dell\'assone pieno di vescicole e mitocondri; le zone attive sono i punti dove le vescicole si fondono.'],
      post: ['Spina dendritica postsinaptica', 'Piccolo compartimento del dendrite che isola i segnali chimici ed elettrici di una sinapsi.'],
      psd: ['Densità postsinaptica', 'Rete di proteine (PSD-95, gefirina nelle sinapsi inibitorie, Shank, Homer) che tiene i recettori di fronte alle zone attive.'],
      cleft: ['Fessura sinaptica', 'Spazio di circa 20–40 nm tra le due membrane, attraversato da molecole di adesione (neurexine e neuroligine).'],
      ves: ['Vescicole sinaptiche', 'Circa 40 nm, ognuna con qualche migliaio di molecole: un «quanto». Alcune sono attraccate alla zona attiva, le altre di riserva legate all\'actina dalle sinapsine.'],
      cav: ['Canali Ca²⁺ della zona attiva', 'CaV2.1 (P/Q) e CaV2.2 (N): si aprono con il potenziale d\'azione; il Ca²⁺ attiva la sinaptotagmina e fa fondere le vescicole.'],
      mito: ['Mitocondrio', 'Fornisce l\'ATP per pompe, trasportatori e riciclo delle vescicole; tampona il Ca²⁺.'],
      astro: ['Astrocita', 'Avvolge la sinapsi (sinapsi tripartita): ricapta i trasmettitori, ricicla il glutammato, tampona il K⁺ e libera gliotrasmettitori.'],
      orig: ['Dove sono i neuroni', c.orig[1]],
      drug: ['Farmaci e malattie', c.drugs[1]],
      nt: [c.nt, c.ntInfo],
      ptr: [c.prec[1], c.prec[2]],
      vt: [c.vt[1], c.vt[2]],
      auto: [c.auto[1], c.auto[2]]
    }, c.rt ? { rt: [c.rt[1], c.rt[2]] } : {}, c.art ? { art: [c.art[1], c.art[2]] } : {}, c.aenz ? { aenz: [c.aenz[1], c.aenz[2]] } : {}, c.deg ? { deg: [c.deg.name, c.deg.info] } : {}, c.vesEnz ? { venz: [c.vesEnz[1], c.vesEnz[2]] } : {},
      Object.fromEntries(c.enz.map((e, i) => ['e' + (i + 1), [e[1], e[2]]])), Object.fromEntries(c.rec.map((r, i) => ['r' + i, [r[0].replace(/\n/g, ' '), r[1]]]))),
    passi: [
      { testo: c.passi[0], parts: ['orig'] },
      { testo: c.passi[1], parts: ['ptr', ...c.enz.map((_, i) => 'e' + (i + 1))], pulse: [c.id + '-p'] },
      { testo: c.passi[2], parts: ['vt', 'ves', ...(c.vesEnz ? ['venz'] : [])] },
      { testo: c.passi[3], parts: ['cav', 'ves', 'nt'] },
      { testo: c.passi[4], parts: c.rec.map((_, i) => 'r' + i).concat(['psd']) },
      { testo: c.passi[5], parts: ['auto'] },
      { testo: c.passi[6], parts: [...(c.rt ? ['rt'] : []), ...(c.art ? ['art'] : []), ...(c.aenz ? ['aenz'] : []), ...(c.deg ? ['deg'] : []), 'astro'] },
      { testo: c.passi[7], parts: ['drug'] }
    ]
  };
  return f;
}

F.synglu = ntSyn({
  id: 'sg', titolo: 'La sinapsi glutammatergica', col: '#e8590c', nt: 'Glutammato',
  didascalia: 'Ridisegnata sul modello della figura 17-2 del libro: terminale presinaptico, spina dendritica e astrociti intorno. Il glutammato si forma dalla glutammina, entra nelle vescicole con VGLUT, agisce su AMPA, NMDA e mGluR e viene ripreso dagli astrociti (EAAT), che lo trasformano di nuovo in glutammina: è il ciclo glutammato-glutammina.',
  ntInfo: 'Il principale trasmettitore eccitatorio: circa l\'80–90% delle sinapsi del cervello. Nel tessuto è a 10–15 mM, nella fessura a riposo meno di 1 µM.',
  prec: ['Glutammina', 'SNAT (sistema A)', 'Trasportatore Na⁺-dipendente della glutammina: la porta nel terminale dall\'astrocita (che la libera con SN1, sistema N).'],
  enz: [['PAG', 'Glutaminasi attivata dal fosfato (PAG)', 'Mitocondriale: glutammina → glutammato + NH₄⁺. Il glutammato si forma anche dall\'α-chetoglutarato del ciclo di Krebs (transaminasi).']],
  vt: ['VGLUT1/2', 'VGLUT1/2 (trasportatori vescicolari del glutammato)', 'Scambiano H⁺ con glutammato sfruttando il gradiente creato dalla V-ATPasi. VGLUT1 nella corteccia, VGLUT2 nel talamo e nel tronco.'],
  rec: [['AMPA', 'Recettori AMPA (GluA1–4): canali per Na⁺/K⁺, risposta veloce (EPSP di pochi ms). Senza GluA2 editata (Q/R) passano anche il Ca²⁺.', 'i', '#74c0fc'], ['NMDA', 'Recettori NMDA (GluN1 + GluN2A/B): servono glutammato, glicina (o D-serina) e depolarizzazione per togliere il Mg²⁺. Fanno entrare Ca²⁺: base della LTP e dell\'eccitotossicità.', 'i', '#4dabf7'], ['mGluR1/5', 'Recettori metabotropici di gruppo I, alla periferia della PSD: Gq → PLC → IP₃ e DAG.', 'm', '#b197fc', 'Gq']],
  auto: ['mGluR2/3', 'mGluR2/3 (autorecettori)', 'Gruppo II, Gi/o: riducono cAMP e frenano i canali Ca²⁺, quindi il rilascio di glutammato quando ce n\'è troppo.'],
  art: ['EAAT1/2', 'EAAT1 (GLAST) ed EAAT2 (GLT-1)', 'Trasportatori astrocitari: ogni glutammato entra con 3 Na⁺ e 1 H⁺ mentre esce 1 K⁺. EAAT2 toglie la maggior parte del glutammato. Ridotto nella SLA.'],
  aenz: ['Gln sintetasi', 'Glutammina sintetasi', 'Solo negli astrociti: glutammato + NH₄⁺ + ATP → glutammina. La glutammina torna al neurone e il ciclo ricomincia.'],
  orig: [['Neuroni piramidali della corteccia,', 'ippocampo, talamo, cervelletto'], 'Quasi tutti i neuroni di proiezione eccitatori: piramidali di corteccia e ippocampo, neuroni talamici, cellule granulari del cervelletto.'],
  dot: [300, 120],
  drugs: [['Ketamina, memantina: bloccano NMDA', 'Perampanel: blocca AMPA (epilessia)', 'Riluzolo: riduce il rilascio (SLA)', 'Troppo glutammato = eccitotossicità', '(ictus, trauma, neurodegenerazione)'], 'La memantina blocca il canale NMDA in modo dipendente dall\'uso (Alzheimer); la ketamina è anestetica e antidepressiva rapida. L\'eccesso di glutammato con ingresso di Ca²⁺ dagli NMDA uccide i neuroni.'],
  passi: ['Il glutammato è il trasmettitore dei neuroni eccitatori di proiezione: piramidali della corteccia e dell\'ippocampo, talamo, granuli del cervelletto.', 'La glutammina arriva dall\'astrocita, entra con SNAT e la glutaminasi (PAG) la trasforma in glutammato.', 'VGLUT carica il glutammato nelle vescicole usando il gradiente di H⁺ della V-ATPasi.', 'Il potenziale d\'azione apre i canali Ca²⁺ della zona attiva: le vescicole si fondono e il glutammato riempie la fessura.', 'Sulla spina: AMPA per la risposta veloce, NMDA che fa entrare Ca²⁺ solo se la membrana è già depolarizzata, mGluR1/5 accoppiati a Gq.', 'Gli autorecettori mGluR2/3 frenano il rilascio.', 'EAAT1/2 degli astrociti ripuliscono la fessura in pochi ms; la glutammina sintetasi lo trasforma in glutammina, che torna al neurone.', 'Farmaci: ketamina e memantina sugli NMDA, perampanel sugli AMPA, riluzolo. L\'eccesso di glutammato causa eccitotossicità.']
});
F.syngaba = ntSyn({
  id: 'sb', titolo: 'La sinapsi GABAergica', col: '#1971c2', nt: 'GABA',
  didascalia: 'Il GABA si forma dal glutammato grazie alla GAD, entra nelle vescicole con VGAT, apre i canali Cl⁻ GABA-A e attiva i GABA-B. È ripreso da GAT1 (neuroni) e GAT3 (astrociti) e degradato dalla GABA transaminasi nello «shunt del GABA».',
  ntInfo: 'Acido γ-aminobutirrico, il principale trasmettitore inibitorio del cervello (la glicina lo affianca nel midollo e nel tronco).',
  prec: ['Glutammina', 'SNAT', 'Porta la glutammina che viene dagli astrociti; la PAG la trasforma in glutammato.'],
  enz: [['PAG', 'Glutaminasi (PAG)', 'Glutammina → glutammato.'], ['GAD65/67', 'Glutammato decarbossilasi GAD65/67', 'Vuole il piridossal-fosfato (vitamina B6). GAD65 vicino alle vescicole per il GABA sinaptico, GAD67 nel citoplasma. Anticorpi anti-GAD65: sindrome della persona rigida.']],
  vt: ['VGAT', 'VGAT (VIAAT)', 'Trasportatore vescicolare di GABA e glicina, alimentato dal gradiente della V-ATPasi.'],
  rec: [['GABA-A', 'Pentamero (2α, 2β, γ) permeabile al Cl⁻: IPSP veloce. Benzodiazepine (interfaccia α-γ), barbiturici, neurosteroidi, etanolo ne aumentano l\'effetto.', 'i', '#74c0fc'], ['GABA-B\n(post)', 'GABA-B postsinaptico: dimero GPCR Gi/o; il βγ apre i canali GIRK (K⁺): IPSP lento.', 'm', '#b197fc', 'Gi/o']],
  auto: ['GABA-B', 'GABA-B presinaptico', 'Gi/o: il βγ chiude i canali Ca²⁺ e riduce il rilascio. Il baclofen è agonista (spasticità).'],
  rt: ['GAT1', 'GAT1', 'Trasportatore neuronale (2 Na⁺, 1 Cl⁻). La tiagabina lo blocca e prolunga l\'effetto del GABA (epilessia).'],
  art: ['GAT3', 'GAT3', 'Trasportatore del GABA negli astrociti.'],
  deg: { where: 'mito', short: 'GABA-T', name: 'GABA transaminasi', info: 'Mitocondriale: GABA → semialdeide succinica, poi SSADH → succinato nel ciclo di Krebs (shunt del GABA). La vigabatrina la inibisce in modo irreversibile.' },
  orig: [['Interneuroni della corteccia, striato,', 'Purkinje del cervelletto, pallido'], 'Interneuroni locali (a canestro, a candelabro, di Martinotti) e neuroni di proiezione: spinosi medi dello striato, pallido, reticolare del talamo, Purkinje.'],
  dot: [265, 216],
  drugs: [['Benzodiazepine, barbiturici: GABA-A', 'Baclofen: agonista GABA-B', 'Tiagabina (GAT1), vigabatrina', '(GABA-T): antiepilettici', 'Poco GABA: epilessia, ansia'], 'Le benzodiazepine aumentano la frequenza di apertura del GABA-A, i barbiturici la durata. Molte epilessie dipendono da un difetto di inibizione.'],
  passi: ['Il GABA è il trasmettitore degli interneuroni inibitori e di alcuni neuroni di proiezione (striato, Purkinje, pallido).', 'Dalla glutammina la PAG fa il glutammato, e la GAD (con vitamina B6) lo decarbossila a GABA.', 'VGAT carica il GABA nelle vescicole.', 'Il Ca²⁺ che entra dalla zona attiva fa fondere le vescicole.', 'GABA-A apre il Cl⁻ e iperpolarizza o blocca la membrana (IPSP veloce); GABA-B postsinaptico apre i canali K⁺ GIRK (IPSP lento).', 'Il GABA-B presinaptico frena i canali Ca²⁺ e il rilascio.', 'GAT1 nel terminale e GAT3 negli astrociti lo ricaptano; la GABA transaminasi mitocondriale lo degrada a semialdeide succinica (shunt del GABA).', 'Farmaci: benzodiazepine, barbiturici, baclofen, tiagabina, vigabatrina.']
});
F.synach = ntSyn({
  id: 'sa', titolo: 'La sinapsi colinergica', col: '#2f9e44', nt: 'Acetilcolina',
  didascalia: 'Ridisegnata sul modello della figura 13-2 del libro. La colina entra con CHT1, la ChAT la unisce all\'acetil-CoA dei mitocondri, VAChT carica l\'acetilcolina nelle vescicole. In fessura l\'acetilcolinesterasi la scinde in colina e acetato in pochi ms e la colina torna nel terminale.',
  ntInfo: 'Primo neurotrasmettitore scoperto (Loewi, 1921). Unico tra i trasmettitori classici a essere eliminato da un enzima nella fessura invece che da un trasportatore.',
  prec: ['Colina', 'CHT1', 'Trasportatore ad alta affinità della colina (Na⁺/Cl⁻): passaggio limitante della sintesi. L\'emicolinio-3 lo blocca. Recupera anche la colina prodotta dall\'AChE.'],
  enz: [['ChAT', 'Colina acetiltransferasi (ChAT)', 'Acetil-CoA + colina → acetilcolina + CoA. L\'acetil-CoA viene dal piruvato nei mitocondri. È il marcatore dei neuroni colinergici.']], mitoIn: true,
  vt: ['VAChT', 'VAChT', 'Trasportatore vescicolare dell\'acetilcolina (scambio con 2 H⁺). Bloccato dal vesamicolo.'],
  rec: [['nAChR', 'Recettore nicotinico: pentamero cationico. Muscolare (α1)₂β1δε alla placca; neuronali α4β2 e α7 (quest\'ultimo permeabile al Ca²⁺).', 'i', '#8ce99a'], ['M1/M3', 'Recettori muscarinici M1, M3, M5: Gq → PLC. M1 nella corteccia e nell\'ippocampo (memoria).', 'm', '#b197fc', 'Gq']],
  auto: ['M2/M4', 'M2/M4 (autorecettori)', 'Gi/o: riducono il rilascio di acetilcolina. M2 rallenta anche il cuore.'],
  deg: { where: 'cleft', short: 'AChE', name: 'Acetilcolinesterasi (AChE)', info: 'Nella lamina basale e sulle membrane: ACh + H₂O → colina + acetato con kcat/Km circa 10⁸ M⁻¹s⁻¹, quasi un enzima perfetto. Triade catalitica Ser-His-Glu in fondo a una gola aromatica. Bersaglio di organofosfati, gas nervini, donepezil.' },
  orig: [['Prosencefalo basale (Meynert, setto),', 'tronco (PPN, LDT), motoneuroni'], 'Nucleo basale di Meynert e setto (Ch1–4) verso corteccia e ippocampo; PPN e LDT (Ch5–6) verso talamo; interneuroni dello striato; motoneuroni e gangli autonomi.'],
  dot: [250, 250],
  drugs: [['Donepezil, rivastigmina: anti-AChE', '(Alzheimer); neostigmina (miastenia)', 'Organofosfati, gas nervini: AChE', 'Atropina: muscarinici; curaro: nAChR', 'Botulino: blocca il rilascio'], 'Gli inibitori dell\'AChE aumentano l\'acetilcolina; gli organofosfati fosforilano in modo irreversibile la serina del sito attivo (crisi colinergica, antidoto atropina e pralidossima).'],
  passi: ['Neuroni colinergici: prosencefalo basale (Meynert, setto), tronco (PPN, LDT), interneuroni dello striato, motoneuroni.', 'La colina entra con CHT1 (passaggio limitante) e la ChAT la unisce all\'acetil-CoA che viene dai mitocondri.', 'VAChT carica l\'acetilcolina nelle vescicole.', 'Il Ca²⁺ fa fondere le vescicole: l\'acetilcolina riempie la fessura.', 'Nicotinici (canali cationici, risposta veloce) e muscarinici M1/M3 (Gq) sulla membrana postsinaptica.', 'Gli autorecettori M2/M4 (Gi) frenano il rilascio.', 'L\'acetilcolinesterasi la scinde in pochi ms in colina e acetato; la colina torna nel terminale con CHT1.', 'Farmaci: anti-colinesterasici, atropina, curaro, tossina botulinica; organofosfati e gas nervini sono veleni.']
});
F.synda = ntSyn({
  id: 'sd', titolo: 'La sinapsi dopaminergica', col: '#c2255c', nt: 'Dopamina',
  didascalia: 'La tirosina diventa L-DOPA grazie alla tirosina idrossilasi (passaggio limitante) e poi dopamina con la AADC; VMAT2 la carica nelle vescicole. Agisce su recettori D1 (Gs) e D2 (Gi), è ripresa da DAT e degradata da MAO (nei mitocondri) e COMT (negli astrociti e nella cellula postsinaptica).',
  ntInfo: 'Catecolamina: anello catecolico più un gruppo amminico. Ricompensa, motivazione, movimento, controllo della prolattina.',
  prec: ['Tirosina', 'LAT1', 'Trasportatore degli aminoacidi neutri grandi: porta la tirosina (e la L-DOPA farmaco) nel cervello e nel neurone.'],
  enz: [['TH', 'Tirosina idrossilasi (TH)', 'Tirosina → L-DOPA, con BH₄, O₂ e Fe²⁺: passaggio limitante, frenato dalla dopamina e attivato dalla fosforilazione (PKA). Inibita dalla α-metil-p-tirosina.'], ['AADC', 'Decarbossilasi degli L-aminoacidi aromatici (AADC)', 'L-DOPA → dopamina, con vitamina B6. La carbidopa la blocca fuori dal cervello.']],
  vt: ['VMAT2', 'VMAT2', 'Carica le monoamine nelle vescicole (2 H⁺ per molecola). La reserpina e la tetrabenazina la bloccano.'],
  rec: [['D1', 'D1/D5: Gs → cAMP → PKA → DARPP-32. Via diretta dello striato.', 'm', '#b197fc', 'Gs'], ['D2', 'D2/D3/D4: Gi/o → meno cAMP, apertura dei GIRK. Via indiretta; bersaglio degli antipsicotici.', 'm', '#9775fa', 'Gi']],
  auto: ['D2', 'D2 presinaptico (autorecettore)', 'Riduce sintesi (TH) e rilascio di dopamina.'],
  rt: ['DAT', 'DAT (trasportatore della dopamina)', 'Ricapta la dopamina con 2 Na⁺ e 1 Cl⁻: la principale via di rimozione. La cocaina lo blocca; anfetamina e metilfenidato lo invertono o bloccano.'],
  deg: { where: 'mito', short: 'MAO-B', name: 'Monoamino ossidasi B', info: 'Sulla membrana esterna dei mitocondri: dopamina → DOPAC. Selegilina e rasagilina la inibiscono (Parkinson).' },
  aenz: ['COMT', 'Catecol-O-metiltransferasi (COMT)', 'Soprattutto in glia e cellule postsinaptiche: metila la dopamina (3-metossitiramina); MAO + COMT → acido omovanillico (HVA). Entacapone la inibisce. Polimorfismo Val158Met.'],
  orig: [['Substantia nigra (A9), VTA (A10),', 'ipotalamo (A12)'], 'A9 → striato dorsale (via nigrostriatale, movimento); A10 → accumbens e corteccia prefrontale (ricompensa, motivazione); A12 → ipofisi (prolattina).'],
  dot: [480, 268],
  drugs: [['L-DOPA + carbidopa: Parkinson', 'Antipsicotici: bloccano D2', 'Cocaina blocca DAT, anfetamina', 'lo inverte; selegilina (MAO-B),', 'entacapone (COMT)'], 'Il Parkinson nasce dalla perdita dei neuroni A9; la schizofrenia è legata a un eccesso di dopamina mesolimbica (ipotesi dopaminergica).'],
  passi: ['Neuroni dopaminergici: substantia nigra (A9), area tegmentale ventrale (A10), ipotalamo (A12).', 'La tirosina entra e la tirosina idrossilasi la trasforma in L-DOPA (passaggio limitante); la AADC la decarbossila a dopamina.', 'VMAT2 carica la dopamina nelle vescicole.', 'Il Ca²⁺ fa fondere le vescicole e la dopamina esce nella fessura.', 'D1 (Gs, più cAMP) e D2 (Gi, meno cAMP) sulla cellula postsinaptica.', 'Il D2 presinaptico riduce sintesi e rilascio.', 'DAT la ricapta; MAO-B mitocondriale la ossida a DOPAC; la COMT negli astrociti la metila: il prodotto finale è l\'HVA.', 'Farmaci: L-DOPA, antipsicotici, cocaina e anfetamine, inibitori di MAO-B e COMT.']
});
F.synne = ntSyn({
  id: 'sn', titolo: 'La sinapsi noradrenergica', col: '#5f3dc4', nt: 'Noradrenalina',
  didascalia: 'Come per la dopamina, ma l\'ultimo passaggio avviene dentro la vescicola: la dopamina β-idrossilasi trasforma la dopamina in noradrenalina. Recettori α1 (Gq), β (Gs), autorecettore α2 (Gi); ricaptazione con NET, degradazione con MAO-A e COMT.',
  ntInfo: 'Catecolamina del locus coeruleus e del sistema simpatico: veglia, attenzione, risposta allo stress.',
  prec: ['Tirosina', 'LAT1', 'Trasporto della tirosina nel neurone.'],
  enz: [['TH', 'Tirosina idrossilasi', 'Passaggio limitante, attivata dallo stress (fosforilazione e induzione genica).'], ['AADC', 'AADC', 'L-DOPA → dopamina nel citoplasma.']],
  vesEnz: ['DBH', 'Dopamina β-idrossilasi (DBH)', 'Unica nel lume delle vescicole: dopamina → noradrenalina, con ascorbato e Cu²⁺. Nella midollare del surrene la PNMT trasforma poi la noradrenalina in adrenalina.'],
  vt: ['VMAT2', 'VMAT2', 'Porta la dopamina nella vescicola, dove la DBH la trasforma in noradrenalina.'],
  rec: [['α1', 'α1: Gq → PLC → IP₃, DAG. Vasocostrizione, eccitazione corticale.', 'm', '#b197fc', 'Gq'], ['β1', 'β1/β2: Gs → cAMP → PKA. Memoria emotiva (amigdala), cuore.', 'm', '#9775fa', 'Gs']],
  auto: ['α2A', 'α2A (autorecettore)', 'Gi/o: riduce il rilascio. La clonidina e la dexmedetomidina lo stimolano (sedazione, ipotensione).'],
  rt: ['NET', 'NET (trasportatore della noradrenalina)', 'Ricapta la noradrenalina (uptake-1). Bloccato dai triciclici, da reboxetina e atomoxetina, dalla cocaina.'],
  deg: { where: 'mito', short: 'MAO-A', name: 'Monoamino ossidasi A', info: 'Mitocondriale. Con la COMT produce MHPG (nel cervello) e acido vanilmandelico (VMA, in periferia).' },
  aenz: ['COMT', 'COMT', 'Metila la noradrenalina extraneuronale (normetanefrina).'],
  orig: [['Locus coeruleus (A6) nel ponte,', 'gruppi laterali tegmentali'], 'Il locus coeruleus, circa 17 000 neuroni per lato, innerva quasi tutto il cervello: veglia, attenzione, risposta allo stress. In periferia: neuroni simpatici postgangliari.'],
  dot: [560, 250],
  drugs: [['Clonidina: agonista α2', 'β-bloccanti, α1-bloccanti', 'SNRI e triciclici: bloccano NET', 'IMAO: antidepressivi', 'Atomoxetina (ADHD)'], 'Gli antidepressivi aumentano la noradrenalina in fessura bloccando NET o le MAO.'],
  passi: ['Neuroni noradrenergici: locus coeruleus nel ponte e gruppi tegmentali laterali; in periferia i neuroni simpatici.', 'Tirosina → L-DOPA (TH) → dopamina (AADC), nel citoplasma.', 'VMAT2 porta la dopamina nella vescicola e la dopamina β-idrossilasi la trasforma in noradrenalina.', 'Il Ca²⁺ fa fondere le vescicole.', 'Recettori α1 (Gq) e β (Gs) sulla cellula postsinaptica.', 'L\'autorecettore α2A (Gi) frena il rilascio.', 'NET la ricapta; MAO-A e COMT la degradano a MHPG e VMA.', 'Farmaci: clonidina, β-bloccanti, antidepressivi che bloccano NET o le MAO.']
});
F.syn5ht = ntSyn({
  id: 'ss', titolo: 'La sinapsi serotoninergica', col: '#e67700', nt: 'Serotonina',
  didascalia: 'Il triptofano diventa 5-idrossitriptofano con la triptofano idrossilasi 2 (passaggio limitante) e poi serotonina con la AADC. VMAT2 la carica nelle vescicole; agisce su 14 recettori (tutti GPCR tranne il canale 5-HT3), è ripresa da SERT e degradata dalla MAO-A a 5-HIAA.',
  ntInfo: '5-idrossitriptamina: umore, sonno, appetito, dolore, vomito. Il 95% del corpo è nell\'intestino.',
  prec: ['Triptofano', 'LAT1', 'Il triptofano compete con gli altri aminoacidi grandi per entrare nel cervello: la dieta cambia la sintesi di serotonina.'],
  enz: [['TPH2', 'Triptofano idrossilasi 2 (TPH2)', 'Triptofano → 5-HTP, con BH₄: passaggio limitante. TPH2 nel cervello, TPH1 nell\'intestino.'], ['AADC', 'AADC', '5-HTP → serotonina.']],
  vt: ['VMAT2', 'VMAT2', 'Carica la serotonina nelle vescicole.'],
  rec: [['5-HT3', 'Unico recettore canale della serotonina (cationi): vomito, dolore. Bloccato da ondansetron.', 'i', '#ffd8a8'], ['5-HT1A', '5-HT1A postsinaptico: Gi → GIRK, iperpolarizza (ippocampo, corteccia). Ansiolitico il buspirone.', 'm', '#9775fa', 'Gi'], ['5-HT2A', '5-HT2A: Gq. Bersaglio di LSD e psilocibina, e degli antipsicotici atipici.', 'm', '#b197fc', 'Gq']],
  auto: ['5-HT1B/1D', '5-HT1B/1D (autorecettori del terminale)', 'Gi: frenano il rilascio. I triptani li stimolano sui vasi meningei (emicrania). Il 5-HT1A è l\'autorecettore sui corpi cellulari del rafe.'],
  rt: ['SERT', 'SERT (trasportatore della serotonina)', 'Bersaglio degli SSRI (fluoxetina, sertralina) e dei triciclici; MDMA e fenfluramina lo invertono.'],
  deg: { where: 'mito', short: 'MAO-A', name: 'Monoamino ossidasi A', info: 'Serotonina → 5-idrossiindolacetaldeide → acido 5-idrossiindolacetico (5-HIAA). Nell\'epifisi la serotonina diventa melatonina.' },
  orig: [['Nuclei del rafe nel tronco', '(B1–B9): dorsale e mediano'], 'Rafe dorsale e mediano proiettano a tutto il prosencefalo; i nuclei caudali (magno, pallido, oscuro) scendono al midollo e controllano il dolore.'],
  dot: [520, 282],
  drugs: [['SSRI: bloccano SERT', 'Triptani (5-HT1B/1D): emicrania', 'Ondansetron (5-HT3): antiemetico', 'LSD, psilocibina: 5-HT2A', 'Sindrome serotoninergica'], 'Gli SSRI aumentano subito la serotonina ma l\'effetto antidepressivo arriva dopo settimane (desensibilizzazione degli autorecettori, plasticità).'],
  passi: ['Neuroni serotoninergici: i nuclei del rafe del tronco, che proiettano a tutto il cervello e al midollo.', 'Il triptofano entra con LAT1; TPH2 lo idrossila a 5-HTP (passaggio limitante) e la AADC lo decarbossila a serotonina.', 'VMAT2 la carica nelle vescicole.', 'Il Ca²⁺ fa fondere le vescicole.', 'Recettori postsinaptici: 5-HT3 (canale), 5-HT1A (Gi), 5-HT2A (Gq); in tutto sono 14 sottotipi.', 'Gli autorecettori 5-HT1B/1D sul terminale e 5-HT1A sul soma frenano il sistema.', 'SERT la ricapta; la MAO-A la degrada a 5-HIAA.', 'Farmaci: SSRI, triptani, ondansetron, psichedelici; troppa serotonina dà la sindrome serotoninergica.']
});

/* ---------- SINAPSI 1: dalla rete alla fessura ---------- */
F.sinapsi = {
  titolo: 'La sinapsi chimica: dal neurone alla fessura', gruppo: 'Sinapsi', w: 900, h: 600, corso: 'nb',
  didascalia: '(A) Un neurone presinaptico manda l\'assone sul dendrite di un neurone postsinaptico. (B) Ingrandimento della sinapsi tripartita: terminale con vescicole e zona attiva, fessura, spina con densità postsinaptica e astrociti. (C) Una sinapsi elettrica: canali a giunzione comunicante.',
  svg() {
    let s = arrowDefs + T(20, 34, 'A', 'start', 'pan') + T(258, 34, 'B', 'start', 'pan') + T(20, 444, 'C', 'start', 'pan');
    const X = x => (262 + 0.55 * x).toFixed(1), Y = y => (34 + 0.55 * y).toFixed(1);
    /* A: due neuroni */
    s += synDefs + P('npre', dendr([[80, 72, 84, 30, 6, 1.4], [83, 46, 104, 28, 2.5, 1], [66, 98, 40, 112, 5, 1.2], [64, 86, 38, 72, 4, 1], [96, 94, 124, 80, 4, 1]], '#3f7fb6') + soma(80, 90, 18, 'url(#gPre)', SY.preo) + `<path d="M90 106C130 140 150 200 160 262" stroke="${SY.preo}" stroke-width="2.4" fill="none"/><circle cx="160" cy="266" r="6" fill="${SY.pre}" stroke="${SY.preo}"/>`);
    s += P('npost', dendr([[96, 368, 150, 320, 6, 3.5], [150, 320, 188, 274, 3.5, 1.2], [150, 320, 210, 300, 3, 1], [150, 320, 130, 260, 3, 1], [78, 390, 50, 404, 4.5, 1], [84, 366, 66, 336, 4, 1]], '#4f8f48') + soma(90, 380, 16, 'url(#gPost)', SY.posto) + `<path d="M90 398V434" stroke="${SY.posto}" stroke-width="2.4"/>`);
    s += `<circle cx="164" cy="272" r="16" fill="none" stroke="#333" stroke-dasharray="4 3"/><path d="M180 266L276 50M180 280L276 370" stroke="#333" stroke-dasharray="4 3"/>`;
    s += L('npre', 70, 108, 64, 140, 'Neurone\npresinaptico', 'middle') + L('npost', 100, 386, 150, 420, 'Neurone\npostsinaptico', 'start');
    s += `<path id="sy-ap" d="M80 90L90 106C130 140 150 200 160 262" fill="none" stroke="none"/>`;
    /* B: sinapsi tripartita ridotta */
    let b = P('astro', synAstroL() + synAstroR()) + P('pre', synPre()) + P('post', synPost()) + P('psd', synPsd()) + P('mito', synMito(500, 120));
    b += P('ves', [[395, 236, 12], [455, 236, 12], [420, 200, 12], [470, 190, 12], [380, 170, 12], [440, 150, 12], [360, 200, 12]].map(([x, y, r]) => synVes(x, y, r, '#e8590c')).join(''));
    b += P('cav', synCav()) + P('rec', [372, 430, 488].map(x => rcp(x, 'i', '#74c0fc')).join(''));
    b += P('nt', [[372, 264], [402, 276], [430, 262], [460, 278], [488, 266]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#e8590c"/>`).join(''));
    b += P('tra', `<rect x="634" y="262" width="16" height="22" rx="4" fill="#63e6be" stroke="#087f5b"/>`);
    b += P('cam', `<path d="M300 290C320 300 540 300 560 290" stroke="#8d6e63" stroke-width="2" stroke-dasharray="2 4" fill="none"/>`);
    s += `<g transform="translate(262 34) scale(.55)">${b}</g>`;
    const lab = [['pre', 560, 120, 'Terminale presinaptico'], ['mito', 520, 126, 'Mitocondrio'], ['ves', 470, 190, 'Vescicole sinaptiche'], ['cav', 509, 250, 'Zona attiva\n(canali Ca²⁺)'], ['nt', 488, 266, 'Neurotrasmettitore'], ['tra', 642, 272, 'Trasportatore'], ['astro', 800, 280, 'Astrocita'], ['rec', 488, 300, 'Recettori'], ['psd', 520, 294, 'Densità postsinaptica'], ['cam', 545, 294, 'Adesione: neurexine\ne neuroligine'], ['post', 430, 500, 'Spina dendritica']];
    const ly = [56, 86, 116, 150, 184, 212, 240, 268, 296, 330, 372];
    lab.forEach(([k, x, y, t], i) => { s += L(k, X(x), Y(y), 752, ly[i], t, 'start'); });
    s += `<path id="sy-nt" d="M${X(455)} ${Y(236)}L${X(430)} ${Y(290)}" fill="none" stroke="none"/>`;
    /* C: sinapsi elettrica */
    s += P('gap', `<rect x="40" y="470" width="200" height="40" fill="${SY.pre}" stroke="${SY.preo}"/><rect x="40" y="530" width="200" height="40" fill="${SY.post}" stroke="${SY.posto}"/>${[90, 140, 190].map(x => `<rect x="${x - 9}" y="496" width="18" height="48" rx="4" fill="#ffd43b" stroke="#a69400"/><path d="M${x} 498V542" stroke="#fff" stroke-width="3"/>`).join('')}`);
    s += L('gap', 190, 520, 270, 520, 'Connessoni (connessine):\nsinapsi elettrica', 'start');
    return s;
  },
  parts: {
    npre: ['Neurone presinaptico', 'Il neurone che parla: il potenziale d\'azione corre lungo l\'assone fino ai bottoni terminali.'],
    npost: ['Neurone postsinaptico', 'Riceve migliaia di sinapsi su dendriti, spine e soma e ne somma gli effetti.'],
    pre: ['Terminale presinaptico', 'Bottone sinaptico con centinaia di vescicole; è il luogo dove il segnale elettrico diventa chimico.'],
    ves: ['Vescicole sinaptiche', 'Contengono il neurotrasmettitore. Pool pronto al rilascio (attraccate), pool di riciclo e pool di riserva.'],
    mito: ['Mitocondrio', 'Energia per il riciclo delle vescicole e il tampone del Ca²⁺.'],
    cav: ['Zona attiva', 'Regione specializzata della membrana presinaptica con canali Ca²⁺ CaV2.1/2.2 e le proteine RIM, Munc13, bassoon e piccolo che organizzano il rilascio.'],
    nt: ['Neurotrasmettitore', 'Attraversa i 20–40 nm della fessura in meno di 0,1 ms.'],
    rec: ['Recettori postsinaptici', 'Ionotropici (risposta in ms) o metabotropici (risposta lenta e duratura tramite proteine G).'],
    psd: ['Densità postsinaptica', 'Ispessimento di proteine sotto la membrana: le sinapsi eccitatorie sono «asimmetriche» (PSD spessa, tipo I di Gray), le inibitorie «simmetriche» (tipo II).'],
    cam: ['Molecole di adesione', 'Neurexine presinaptiche legano neuroligine postsinaptiche e tengono allineate zona attiva e recettori. Mutazioni sono associate all\'autismo.'],
    post: ['Spina dendritica', 'Piccola protrusione del dendrite: compartimento chimico che cambia forma con l\'apprendimento.'],
    astro: ['Astrocita', 'Terzo elemento della sinapsi tripartita: toglie il trasmettitore, tampona il K⁺, libera gliotrasmettitori.'],
    tra: ['Trasportatore di ricaptazione', 'Toglie il trasmettitore dalla fessura e chiude il segnale.'],
    gap: ['Sinapsi elettrica', 'Due emicanali (connessoni, 6 connessine ciascuno) uniscono i citoplasmi: corrente diretta, istantanea, spesso bidirezionale. Sincronizzano interneuroni e nuclei del tronco.']
  },
  passi: [
    { testo: 'Il potenziale d\'azione nasce nel neurone presinaptico e corre lungo l\'assone fino al bottone che tocca il dendrite del neurone postsinaptico.', parts: ['npre', 'npost'], pulse: ['sy-ap'] },
    { testo: 'Ingrandendo la sinapsi: terminale con vescicole e mitocondri, fessura di 20–40 nm, spina dendritica con la densità postsinaptica, astrociti tutto intorno.', parts: ['pre', 'post', 'psd', 'astro'] },
    { testo: 'La depolarizzazione apre i canali Ca²⁺ della zona attiva; il Ca²⁺ fa fondere le vescicole attraccate e il trasmettitore esce in fessura.', parts: ['cav', 'ves', 'nt'], pulse: ['sy-nt'] },
    { testo: 'Il trasmettitore lega i recettori della densità postsinaptica: canali (risposta in ms) o recettori accoppiati a proteine G (risposta lenta).', parts: ['rec', 'psd', 'nt'] },
    { testo: 'Neurexine e neuroligine tengono allineati il sito di rilascio e i recettori.', parts: ['cam'] },
    { testo: 'Il segnale si spegne: trasportatori neuronali e astrocitari ricaptano il trasmettitore (o un enzima lo degrada, come l\'AChE).', parts: ['tra', 'astro'] },
    { testo: 'Esiste anche la sinapsi elettrica: canali a giunzione comunicante fatti di connessine che passano la corrente direttamente da cellula a cellula.', parts: ['gap'] }
  ]
};

/* ---------- SINAPSI: esocitosi (ciclo delle SNARE) ---------- */
F.esocitosi = {
  titolo: 'L\'esocitosi: SNARE, sinaptotagmina e fusione', gruppo: 'Sinapsi', w: 900, h: 540, corso: 'nb',
  didascalia: 'Ingrandimento della zona attiva. La vescicola viene attraccata (docking), preparata (priming) con l\'avvolgimento parziale delle SNARE, e si fonde quando il Ca²⁺ lega la sinaptotagmina. Dopo la fusione NSF e α-SNAP separano le SNARE usando ATP. Usa il cursore per le cinque fasi.',
  controls(ctl, svg) {
    const ST = [['1. Attracco (docking)', 'RIM e Munc13 legano la vescicola; Munc18 tiene chiusa la sintassina.'], ['2. Preparazione (priming)', 'Munc13 apre la sintassina: le SNARE si avvolgono a metà; la complessina blocca.'], ['3. Arriva il Ca²⁺', 'Il Ca²⁺ dei CaV2 lega la sinaptotagmina, che si infila nella membrana.'], ['4. Fusione', 'Le SNARE si chiudono del tutto: si apre il poro di fusione e il trasmettitore esce.'], ['5. Disassemblaggio', 'NSF con α-SNAP usa ATP per separare il complesso cis-SNARE.']];
    ctl.innerHTML = `<label class="tavsl">Fase <input type="range" min="0" max="4" step="1" value="0" aria-label="Fase dell'esocitosi"><span class="mut small" data-f></span></label>`;
    const inp = ctl.querySelector('input'), lab = ctl.querySelector('[data-f]');
    const set = v => { const k = Math.max(0, Math.min(4, Math.round(+v))); inp.value = k; lab.textContent = ST[k][0];
      svg.querySelectorAll('[data-s]').forEach(g => { g.style.display = g.dataset.s.split(' ').includes(String(k)) ? '' : 'none'; });
      svg.querySelector('#ex-t1').textContent = ST[k][0]; const w = ST[k][1].split(' '); let a = ''; while (w.length && (a + ' ' + w[0]).length < 52) a += (a ? ' ' : '') + w.shift(); svg.querySelector('#ex-t2').textContent = a; svg.querySelector('#ex-t3').textContent = w.join(' '); };
    inp.oninput = () => set(inp.value); set(0); return set;
  },
  svg() {
    let s = arrowDefs;
    s += `<rect x="40" y="40" width="860" height="320" fill="${SY.pre}" opacity=".5"/>` + T(880, 150, 'Citoplasma del terminale', 'end', 'side');
    s += P('memb', memb(40, 860, 360, 40)) + LT('memb', 120, 381, 'Membrana presinaptica', 'middle', 'sm');
    s += P('cleft', `<rect x="40" y="400" width="820" height="66" fill="#fffbe6"/>`) + LT('cleft', 120, 434, 'Fessura', 'middle', 'sm');
    s += P('post', `<rect x="40" y="466" width="820" height="34" fill="${SY.post}" stroke="${SY.posto}"/>${[300, 460, 620].map(x => `<rect x="${x - 8}" y="458" width="16" height="44" rx="4" fill="#74c0fc" stroke="#1864ab"/>`).join('')}`) + LT('post', 120, 484, 'Membrana postsinaptica', 'middle', 'sm');
    s += P('cav', hx(250, 348, 16, 64, '#69db7c', '#2b8a3e')) + L('cav', 242, 352, 200, 312, 'CaV2.1', 'end');
    s += `<g transform="translate(540 30)"><rect width="350" height="92" rx="10" fill="#fffdf8" stroke="#ccc"/><text id="ex-t1" class="dn" x="14" y="26"></text><text id="ex-t2" class="sm" x="14" y="50"></text><text id="ex-t3" class="sm" x="14" y="70"></text></g>`;
    s += P('tox', `<rect x="40" y="40" width="300" height="128" rx="10" fill="#fffdf8" stroke="#ccc"/>${T(54, 62, 'Tossine che tagliano le SNARE', 'start', 'dn')}${T(54, 84, 'Botulino A, E, C → SNAP-25', 'start', 'sm')}${T(54, 102, 'Botulino B, D, F, G → sinaptobrevina', 'start', 'sm')}${T(54, 120, 'Tetanica → sinaptobrevina (inibitori)', 'start', 'sm')}${T(54, 138, 'Botulino C → anche sintassina', 'start', 'sm')}${T(54, 156, 'α-latrotossina: rilascio massivo', 'start', 'sm')}`);
    const vesicle = `<circle cx="470" cy="226" r="80" fill="#fff7e6" stroke="#e599f7" stroke-width="7"/>${[[440, 200], [480, 190], [500, 230], [450, 250], [470, 220], [430, 230], [500, 200]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#e8590c"/>`).join('')}`;
    const bundle = (x, y1, y2) => `<path d="M${x} ${y1}V${y2}" stroke="#e03131" stroke-width="4"/><path d="M${x + 7} ${y1}V${y2}" stroke="#2f9e44" stroke-width="4"/><path d="M${x + 14} ${y1}V${y2}" stroke="#2f9e44" stroke-width="4"/><path d="M${x + 21} ${y1}V${y2}" stroke="#1c7ed6" stroke-width="4"/>`;
    const syt = (dip) => `<ellipse cx="548" cy="290" rx="12" ry="8" fill="#ffc078" stroke="#d9480f"/><ellipse cx="${dip ? 566 : 562}" cy="${dip ? 340 : 308}" rx="12" ry="8" fill="#ffc078" stroke="#d9480f"/><path d="M540 296L548 284" stroke="#d9480f" stroke-width="2"/>`;
    /* fase 0 */
    s += `<g data-s="0">${P('ves', vesicle)}${P('syb', `<path d="M470 300V336" stroke="#1c7ed6" stroke-width="4"/>`)}${P('stx', `<path d="M420 404V360L404 330" stroke="#e03131" stroke-width="4" fill="none"/><ellipse cx="398" cy="318" rx="12" ry="9" fill="#ffa8a8" stroke="#e03131"/>`)}${P('m18', `<ellipse cx="380" cy="326" rx="30" ry="17" fill="#ffe066" fill-opacity=".8" stroke="#a69400"/>`)}${P('snap', `<path d="M500 352H580M500 345H580" stroke="#2f9e44" stroke-width="4"/>`)}${P('rim', ell(310, 340, 18, 9, '#d0bfff', '#5f3dc4', ''))}${P('m13', ell(700, 338, 34, 9, '#a5d8ff', '#1864ab', ''))}${P('syt', syt(false))}
      ${LT('m18', 380, 330, 'Munc18', 'middle', 'sm')}${LT('rim', 310, 340, 'RIM', 'middle', 'sm')}${LT('m13', 700, 338, 'Munc13', 'middle', 'sm')}${L('stx', 404, 334, 250, 262, 'Sintassina-1 (chiusa)', 'end')}${L('snap', 560, 345, 650, 300, 'SNAP-25', 'start')}${L('syb', 470, 326, 600, 196, 'Sinaptobrevina (VAMP2)', 'start')}${L('syt', 560, 290, 640, 250, 'Sinaptotagmina-1', 'start')}${L('ves', 410, 172, 376, 186, 'Vescicola', 'end')}</g>`;
    /* fasi 1 e 2 */
    const mid = (k) => `<g data-s="${k}">${P('ves', vesicle)}${P('snare', bundle(452, 304, 356) + `<path d="M452 356V404" stroke="#e03131" stroke-width="4"/>`)}${P('m18', `<ellipse cx="410" cy="322" rx="24" ry="15" fill="#ffe066" fill-opacity=".8" stroke="#a69400"/>`)}${P('cpx', `<path d="M484 314C492 324 490 338 486 350" stroke="#9c36b5" stroke-width="3" fill="none"/>`)}${P('rim', ell(330, 344, 18, 9, '#d0bfff', '#5f3dc4', ''))}${P('m13', ell(590, 338, 34, 9, '#a5d8ff', '#1864ab', ''))}${P('syt', syt(k === 2))}
      ${LT('m18', 410, 326, 'Munc18', 'middle', 'sm')}${LT('rim', 330, 344, 'RIM', 'middle', 'sm')}${LT('m13', 590, 338, 'Munc13', 'middle', 'sm')}${L('snare', 462, 330, 250, 262, 'Complesso trans-SNARE', 'end')}${L('cpx', 490, 336, 700, 300, 'Complessina', 'start')}${L('syt', 560, 290, 640, 250, 'Sinaptotagmina-1', 'start')}${L('ves', 410, 172, 376, 186, 'Vescicola', 'end')}
      ${k === 2 ? P('ca', [[262, 326], [280, 310], [300, 322], [560, 324], [578, 330], [552, 350]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#74c0fc" stroke="#1864ab"/>`).join('') + arr(250, 420, 250, 344, '#1864ab', 2)) + L('ca', 300, 322, 330, 288, 'Ca²⁺', 'start') : ''}</g>`;
    s += mid(1) + mid(2);
    /* fase 3: fusione */
    s += `<g data-s="3">${P('pore', `<rect x="412" y="356" width="116" height="48" fill="#fff7e6"/><path d="M412 362C400 300 420 250 470 250C520 250 540 300 528 362" stroke="#e599f7" stroke-width="7" fill="#fff7e6"/><path d="M412 362V404M528 362V404" stroke="#e599f7" stroke-width="7"/>`)}${P('nt3', [[440, 420], [470, 440], [500, 424], [460, 456], [520, 450], [420, 444], [470, 410], [490, 380]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#e8590c"/>`).join(''))}${P('cis', bundle(560, 330, 358) + `<path d="M560 358V404M581 358V404" stroke="#999" stroke-width="2"/>`)}${P('syt', `<ellipse cx="600" cy="352" rx="12" ry="8" fill="#ffc078" stroke="#d9480f"/>`)}
      ${L('pore', 470, 256, 600, 196, 'Poro di fusione', 'start')}${L('cis', 584, 334, 650, 300, 'cis-SNARE', 'start')}${L('nt3', 520, 450, 640, 436, 'Neurotrasmettitore', 'start')}${L('syt', 612, 352, 760, 340, 'Sinaptotagmina', 'start')}</g>`;
    /* fase 4: NSF */
    s += `<g data-s="4">${P('cis', bundle(452, 318, 358) + `<path d="M452 358V404M473 358V404" stroke="#999" stroke-width="2"/>`)}${P('nsf', Array.from({ length: 6 }, (_, i) => { const a = i * Math.PI / 3; return `<circle cx="${(462 + 26 * Math.cos(a)).toFixed(1)}" cy="${(270 + 12 * Math.sin(a)).toFixed(1)}" r="11" fill="#ffd8a8" stroke="#e8590c"/>`; }).join('') + `<ellipse cx="440" cy="304" rx="8" ry="5" fill="#fff3bf" stroke="#a69400"/><ellipse cx="486" cy="304" rx="8" ry="5" fill="#fff3bf" stroke="#a69400"/>`)}${P('atp', `<circle cx="520" cy="236" r="10" fill="#ffd43b" stroke="#a69400"/>${T(520, 239, 'ATP', 'middle', 'ion')}`)}
      ${L('nsf', 488, 270, 600, 196, 'NSF + α-SNAP', 'start')}${L('cis', 462, 340, 250, 262, 'cis-SNARE', 'end')}${L('atp', 530, 238, 650, 250, 'ATP → ADP + Pi', 'start')}${T(650, 330, 'La sinaptobrevina torna nella vescicola', 'start', 'sm')}${T(650, 346, 'con l\'endocitosi.', 'start', 'sm')}</g>`;
    return s;
  },
  parts: {
    memb: ['Membrana presinaptica', 'Nella zona attiva è ricca di PIP₂, che lega sinaptotagmina e Munc13.'],
    cleft: ['Fessura sinaptica', 'Qui esce il trasmettitore.'], post: ['Membrana postsinaptica', 'Con i recettori di fronte alla zona attiva.'],
    cav: ['CaV2.1 (P/Q)', 'Ancorato da RIM vicino alle vescicole: il Ca²⁺ arriva in alta concentrazione in un microdominio di poche decine di nm. Gli anticorpi contro di esso causano la sindrome di Lambert-Eaton.'],
    tox: ['Tossine clostridiche', 'Proteasi con zinco che tagliano le SNARE: il botulino blocca la placca neuromuscolare (paralisi flaccida); la tetanica viaggia in senso retrogrado fino agli interneuroni inibitori del midollo (paralisi spastica).'],
    ves: ['Vescicola sinaptica', 'Circa 40 nm; porta sinaptobrevina, sinaptotagmina, trasportatori vescicolari e V-ATPasi.'],
    syb: ['Sinaptobrevina (VAMP2)', 'v-SNARE della vescicola: un\'elica che si avvolge con quelle della membrana.'],
    stx: ['Sintassina-1', 't-SNARE della membrana. Nella forma chiusa il dominio Habc copre l\'elica SNARE ed è legata a Munc18.'],
    snap: ['SNAP-25', 't-SNARE ancorata alla membrana da palmitoili: dà due eliche al complesso.'],
    m18: ['Munc18-1', 'Proteina SM: tiene la sintassina chiusa e poi fa da stampo per il corretto assemblaggio delle SNARE. Senza Munc18 non c\'è rilascio.'],
    m13: ['Munc13', 'Apre la sintassina e prepara la vescicola (priming). Attivata da DAG e Ca²⁺: alla base di forme di plasticità presinaptica.'],
    rim: ['RIM', 'Impalcatura della zona attiva: lega Munc13, i canali CaV2 e Rab3 della vescicola.'],
    snare: ['Complesso trans-SNARE', 'Quattro eliche (1 sintassina, 2 SNAP-25, 1 sinaptobrevina) che si avvolgono come una cerniera e avvicinano le due membrane.'],
    cpx: ['Complessina', 'Si lega al complesso SNARE semi-avvolto: lo blocca fino al Ca²⁺ e lo rende pronto a scattare.'],
    syt: ['Sinaptotagmina-1', 'Sensore del Ca²⁺ per il rilascio rapido e sincrono: i domini C2A e C2B legano 5 Ca²⁺ e si infilano nella membrana. Il rilascio parte in meno di 1 ms.'],
    ca: ['Ca²⁺', 'Entra dai CaV2 e raggiunge 10–100 µM vicino al canale.'],
    pore: ['Poro di fusione', 'Le membrane si uniscono e il contenuto esce. La vescicola si appiattisce nella membrana (fusione completa) oppure il poro si richiude (kiss-and-run).'],
    nt3: ['Neurotrasmettitore liberato', 'Un quanto: il contenuto di una vescicola (Katz).'],
    cis: ['Complesso cis-SNARE', 'Dopo la fusione tutte le SNARE stanno nella stessa membrana.'],
    nsf: ['NSF e α-SNAP', 'NSF è un\'ATPasi AAA+ esamerica che, con α-SNAP, separa il complesso cis-SNARE e rende di nuovo disponibili le SNARE.'],
    atp: ['ATP', 'L\'energia per separare le SNARE viene dall\'idrolisi dell\'ATP da parte di NSF.']
  },
  passi: [
    { testo: 'Attracco: RIM e Munc13 legano la vescicola alla zona attiva vicino ai canali CaV2. La sintassina è chiusa e legata a Munc18.', parts: ['ves', 'rim', 'm13', 'stx', 'm18', 'cav'], val: 0 },
    { testo: 'Le tre SNARE: sinaptobrevina sulla vescicola, sintassina e SNAP-25 sulla membrana.', parts: ['syb', 'stx', 'snap'], val: 0 },
    { testo: 'Preparazione: Munc13 apre la sintassina, Munc18 fa da stampo e le quattro eliche si avvolgono a metà (trans-SNARE). La complessina le blocca: la vescicola è pronta.', parts: ['snare', 'm13', 'm18', 'cpx'], val: 1 },
    { testo: 'Il potenziale d\'azione apre i CaV2.1; il Ca²⁺ lega la sinaptotagmina, che si infila nella membrana e sblocca la complessina.', parts: ['cav', 'ca', 'syt'], val: 2 },
    { testo: 'Le SNARE si chiudono del tutto, le membrane si fondono e il trasmettitore esce dal poro di fusione in meno di 1 ms.', parts: ['pore', 'nt3', 'cis'], val: 3 },
    { testo: 'NSF con α-SNAP usa ATP per separare il complesso cis-SNARE; la sinaptobrevina tornerà nella vescicola con l\'endocitosi.', parts: ['nsf', 'cis', 'atp'], val: 4 },
    { testo: 'Le tossine botuliniche e tetanica tagliano le SNARE e bloccano il rilascio; l\'α-latrotossina della vedova nera lo scatena.', parts: ['tox'], val: 1 }
  ]
};

/* ---------- SINAPSI: endocitosi e riciclo ---------- */
F.endocitosi = {
  titolo: 'L\'endocitosi e il riciclo delle vescicole', gruppo: 'Sinapsi', w: 900, h: 540, corso: 'nb',
  didascalia: 'Dopo la fusione la membrana in più va recuperata. (A) Endocitosi mediata da clatrina: AP2 e clatrina formano una fossetta, endofilina e anfifisina piegano il collo, la dinamina lo strozza, Hsc70 e auxilina tolgono il rivestimento; poi la V-ATPasi e il trasportatore ricaricano la vescicola. (B) Kiss-and-run. (C) Endocitosi ultraveloce e di massa con l\'endosoma sinaptico. Il cursore mostra le fasi della via A.',
  controls(ctl, svg) {
    const ST = ['Fossetta rivestita: AP2 e clatrina', 'Collo stretto: endofilina e anfifisina', 'La dinamina strozza il collo (GTP)', 'Vescicola libera: via il rivestimento, ricarica'];
    ctl.innerHTML = `<label class="tavsl">Via A, fase <input type="range" min="0" max="3" step="1" value="0" aria-label="Fase della via clatrina"><span class="mut small" data-f></span></label>`;
    const inp = ctl.querySelector('input'), lab = ctl.querySelector('[data-f]');
    const set = v => { const k = Math.max(0, Math.min(3, Math.round(+v))); inp.value = k; lab.textContent = ST[k];
      svg.querySelectorAll('[data-s]').forEach(g => { g.style.display = g.dataset.s.split(' ').includes(String(k)) ? '' : 'none'; }); };
    inp.oninput = () => set(inp.value); set(0); return set;
  },
  svg() {
    let s = arrowDefs;
    s += `<rect x="40" y="30" width="860" height="330" fill="${SY.pre}" opacity=".5"/>`;
    s += P('memb', memb(40, 860, 360, 40)) + P('cleft', `<rect x="40" y="400" width="820" height="110" fill="#fffbe6"/>`);
    const clat = (cx, cy, r, n) => Array.from({ length: n }, (_, i) => { const a = Math.PI + i * Math.PI / (n - 1); return `<path d="M${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}l-6 -8m6 8l8 -4m-8 4l-2 10" stroke="#495057" stroke-width="2" fill="none"/>`; }).join('');
    /* via A */
    s += `<g data-s="0">${P('pit', `<rect x="150" y="356" width="100" height="10" fill="#fff"/><path d="M146 364C150 320 250 320 254 364" stroke="#e599f7" stroke-width="7" fill="none"/>`)}${P('clat', clat(200, 352, 46, 7))}${P('ap2', [170, 200, 230].map(x => `<circle cx="${x}" cy="${x === 200 ? 334 : 342}" r="5" fill="#ffa94d" stroke="#d9480f"/>`).join(''))}${L('clat', 160, 316, 120, 260, 'Clatrina', 'end')}${L('ap2', 230, 342, 300, 300, 'AP2', 'start')}</g>`;
    s += `<g data-s="1 2">${P('pit', `<rect x="170" y="356" width="60" height="10" fill="#fff"/><path d="M178 364C178 344 186 334 186 326C150 300 160 236 200 236C240 236 250 300 214 326C214 334 222 344 222 364" stroke="#e599f7" stroke-width="7" fill="none"/>`)}${P('clat', clat(200, 276, 44, 8))}${P('endo', `<path d="M178 334C184 326 186 318 184 310M222 334C216 326 214 318 216 310" stroke="#2f9e44" stroke-width="5" fill="none"/>`)}${L('clat', 160, 250, 120, 210, 'Clatrina', 'end')}${L('endo', 222, 330, 300, 300, 'Endofilina,\nanfifisina', 'start')}</g>`;
    s += `<g data-s="2">${P('dyn', [320, 328, 336].map(y => `<ellipse cx="200" cy="${y}" rx="18" ry="4" fill="none" stroke="#1c7ed6" stroke-width="3"/>`).join(''))}${L('dyn', 218, 328, 300, 346, 'Dinamina (GTP)', 'start')}</g>`;
    s += `<g data-s="3">${P('ves', `<circle cx="200" cy="250" r="30" fill="#fff7e6" stroke="#e599f7" stroke-width="6"/>`)}${P('hsc', clat(200, 250, 38, 5) + `<ellipse cx="246" cy="230" rx="16" ry="9" fill="#ffd43b" stroke="#a69400"/>`)}${P('sjn', `<ellipse cx="156" cy="230" rx="18" ry="8" fill="#d3f9d8" stroke="#2b8a3e"/>`)}
      ${P('refill', `<circle cx="310" cy="120" r="30" fill="#fff7e6" stroke="#e599f7" stroke-width="6"/><rect x="274" y="110" width="12" height="20" rx="3" fill="#ffd43b" stroke="#a69400"/><rect x="334" y="110" width="12" height="20" rx="3" fill="#63e6be" stroke="#087f5b"/>${[[300, 116], [316, 128], [306, 132]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.5" fill="#e8590c"/>`).join('')}`)}<path d="M226 230L282 140" stroke="#555" stroke-width="1.3" fill="none" marker-end="url(#tvA)"/>
      ${L('hsc', 260, 228, 300, 210, 'Hsc70 + auxilina', 'start')}${L('sjn', 140, 232, 100, 196, 'Sinaptojanina', 'middle')}${L('refill', 276, 112, 230, 70, 'V-ATPasi (H⁺)', 'end')}${L('refill', 346, 114, 380, 70, 'VGLUT / VMAT', 'start')}${L('ves', 200, 280, 120, 300, 'Vescicola nuda', 'end')}</g>`;
    /* via B: kiss-and-run */
    s += P('kr', `<rect x="458" y="356" width="24" height="10" fill="#fff"/><path d="M458 364C440 340 440 300 470 296C500 300 500 340 482 364" stroke="#e599f7" stroke-width="7" fill="#fff7e6"/>`) + L('kr', 470, 300, 470, 220, 'Kiss-and-run:\nporo che si richiude', 'middle');
    /* via C: ultraveloce e di massa */
    s += P('uf', `<rect x="650" y="356" width="40" height="10" fill="#fff"/><path d="M650 364C650 330 640 320 640 300M690 364C690 330 700 320 700 300" stroke="#e599f7" stroke-width="7" fill="none"/>`);
    s += P('endos', `<ellipse cx="740" cy="220" rx="70" ry="40" fill="#fff7e6" stroke="#e599f7" stroke-width="6"/>${[[690, 172], [790, 172]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="16" fill="#fff7e6" stroke="#e599f7" stroke-width="5"/>${clat(x, y, 22, 4)}`).join('')}`) + `<path d="M670 296L700 262" stroke="#555" stroke-width="1.3" fill="none" marker-end="url(#tvA)"/>`;
    s += L('uf', 642, 322, 610, 300, 'Ultraveloce\n(50–100 ms)', 'end') + L('endos', 810, 226, 830, 290, 'Endosoma\nsinaptico', 'middle');
    s += LT('cleft', 200, 440, 'A · Clatrina (10–20 s)', 'middle', 'sm') + T(470, 444, 'B · Kiss-and-run (< 1 s)', 'middle', 'sm') + T(720, 444, 'C · Ultraveloce e di massa', 'middle', 'sm');
    s += P('drug', `<rect x="380" y="40" width="200" height="110" rx="10" fill="#fffdf8" stroke="#ccc"/>${T(392, 62, 'Esperimenti chiave', 'start', 'dn')}${T(392, 84, 'shibire (Drosophila): dinamina', 'start', 'sm')}${T(392, 100, 'termosensibile, paralisi a 29 °C', 'start', 'sm')}${T(392, 118, 'Dynasore: blocca la dinamina', 'start', 'sm')}${T(392, 136, 'Heuser e Reese, 1973: riciclo', 'start', 'sm')}`);
    return s;
  },
  parts: {
    memb: ['Membrana presinaptica', 'Dopo la fusione si allarga: la stessa quantità di membrana va recuperata per non perdere le vescicole.'],
    cleft: ['Tre vie di recupero', 'Clatrina (lenta), kiss-and-run (velocissima), ultraveloce e di massa (dopo stimoli intensi).'],
    pit: ['Fossetta rivestita', 'La membrana si incurva verso l\'interno del terminale.'],
    clat: ['Clatrina', 'Trischeli che formano una gabbia di esagoni e pentagoni attorno alla fossetta.'],
    ap2: ['AP2', 'Adattatore che lega PIP₂, le proteine della vescicola da recuperare (sinaptotagmina, VGLUT) e la clatrina.'],
    endo: ['Endofilina e anfifisina', 'Proteine con dominio BAR che curvano la membrana del collo e chiamano la dinamina.'],
    dyn: ['Dinamina 1', 'GTPasi che forma un\'elica attorno al collo e lo strozza idrolizzando GTP. Il mutante shibire della Drosophila si paralizza al caldo perché le vescicole si esauriscono.'],
    ves: ['Vescicola nuda', 'Senza rivestimento può essere ricaricata e tornare al pool.'],
    hsc: ['Hsc70 e auxilina', 'Chaperone che, con ATP, smonta la gabbia di clatrina.'],
    sjn: ['Sinaptojanina', 'Fosfatasi che toglie il PIP₂ e libera AP2. Mutazioni: forme di Parkinson giovanile.'],
    refill: ['Ricarica della vescicola', 'La V-ATPasi pompa H⁺ dentro e crea il gradiente che i trasportatori vescicolari (VGLUT, VMAT, VAChT, VGAT) usano per accumulare il trasmettitore.'],
    kr: ['Kiss-and-run', 'Il poro di fusione si apre per un attimo e si richiude: la vescicola mantiene le sue proteine e si ricarica senza smontarsi.'],
    uf: ['Endocitosi ultraveloce', 'Scoperta con la microscopia «flash-and-freeze»: in 50–100 ms la membrana rientra ai bordi della zona attiva, grazie ad actina e dinamina.'],
    endos: ['Endosoma sinaptico', 'Grande compartimento formato con l\'endocitosi di massa o ultraveloce: da esso gemmano nuove vescicole rivestite di clatrina.'],
    drug: ['Esperimenti chiave', 'Heuser e Reese seguirono con il microscopio elettronico il riciclo delle vescicole alla placca neuromuscolare usando traccianti come la perossidasi.']
  },
  passi: [
    { testo: 'Dopo la fusione la membrana va recuperata. Tre strade: clatrina, kiss-and-run, endocitosi ultraveloce e di massa.', parts: ['memb', 'cleft'], val: 0 },
    { testo: 'Via A: AP2 lega il PIP₂ e le proteine della vescicola; la clatrina forma la gabbia e la membrana si incurva.', parts: ['ap2', 'clat', 'pit'], val: 0 },
    { testo: 'Endofilina e anfifisina curvano il collo della fossetta e chiamano la dinamina.', parts: ['endo', 'pit'], val: 1 },
    { testo: 'La dinamina si avvolge attorno al collo e, idrolizzando GTP, lo strozza.', parts: ['dyn'], val: 2 },
    { testo: 'Hsc70 e auxilina tolgono la clatrina, la sinaptojanina toglie il PIP₂; la V-ATPasi acidifica la vescicola e il trasportatore la ricarica.', parts: ['hsc', 'sjn', 'refill', 'ves'], val: 3 },
    { testo: 'Via B, kiss-and-run: il poro si richiude dopo meno di un secondo e la vescicola resta intera.', parts: ['kr'], val: 3 },
    { testo: 'Via C: con stimoli forti la membrana rientra in blocco (ultraveloce o di massa) formando un endosoma sinaptico, da cui gemmano nuove vescicole.', parts: ['uf', 'endos'], val: 3 }
  ]
};

/* ---------- SEGNALE ELETTRICO 1: neurone e conduzione ---------- */
F.conduz = {
  titolo: 'Il neurone e la conduzione del potenziale d\'azione', gruppo: 'Eccitabilità e canali', w: 900, h: 560, corso: 'nb',
  didascalia: 'In alto un neurone: dendriti, soma, segmento iniziale dell\'assone (dove nasce il potenziale d\'azione), assone mielinizzato con i nodi di Ranvier, terminali. In basso il confronto: nell\'assone amielinico il potenziale d\'azione avanza continuo e lento, in quello mielinizzato salta da un nodo all\'altro (conduzione saltatoria). Usa il cursore del tempo.',
  controls(ctl, svg) {
    ctl.innerHTML = `<label class="tavsl">Tempo <span class="mut small">0</span><input type="range" min="0" max="1" step="0.01" value="0" aria-label="Tempo"><span class="mut small">1 ms</span></label>`;
    const inp = ctl.querySelector('input'), nodes = Array.from({ length: 11 }, (_, i) => 120 + i * 70);
    const set = v => { const t = Math.max(0, Math.min(1, +v)); inp.value = t;
      svg.querySelector('#cd-u').setAttribute('transform', `translate(${(60 * t).toFixed(1)} 0)`);
      const xm = 120 + 700 * t, n = nodes.filter(x => x <= xm + 1).pop();
      svg.querySelector('#cd-m').setAttribute('transform', `translate(${n - 120} 0)`);
      svg.querySelector('#cd-tu').textContent = `percorsi ${(t * 1).toFixed(2).replace('.', ',')} mm`;
      svg.querySelector('#cd-tm').textContent = `percorsi ${(t * 50).toFixed(0)} mm`; };
    inp.oninput = () => set(inp.value); set(0); return set;
  },
  svg() {
    let s = arrowDefs + T(20, 34, 'A', 'start', 'pan') + T(20, 300, 'B', 'start', 'pan');
    s += synDefs + P('dend', dendr([[176, 132, 150, 80, 7, 1.5], [158, 96, 128, 84, 2.5, .8], [164, 144, 100, 112, 6, 1.2], [120, 122, 96, 98, 2, .8], [166, 166, 100, 180, 6, 1.2], [182, 172, 162, 212, 5, 1.2], [196, 134, 218, 94, 4, 1]], '#8a6748'));
    s += P('soma', soma(184, 152, 24, C.tis, C.out));
    s += P('ais', `<path d="M214 150L270 150" stroke="#e03131" stroke-width="7" stroke-linecap="round"/>`);
    let my = ''; for (let x = 282; x < 830; x += 70) my += `<rect x="${x}" y="140" width="56" height="20" rx="10" fill="#fff3bf" stroke="#a69400"/>`;
    s += `<path d="M270 150H840" stroke="${C.out}" stroke-width="3"/>`;
    s += P('myel', my) + P('node', Array.from({ length: 8 }, (_, i) => `<rect x="${340 + i * 70}" y="144" width="12" height="12" fill="#e03131" opacity=".8"/>`).join(''));
    s += P('term', vtuft([[840, 150, -30, 30], [840, 150, 30, 30]], C.out, 1) + [[876, 124], [884, 150], [872, 178]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="${C.tis}" stroke="${C.out}"/>`).join(''));
    s += L('dend', 104, 114, 70, 70, 'Dendriti', 'middle') + L('soma', 196, 132, 210, 80, 'Soma', 'middle') + L('ais', 250, 150, 270, 216, 'Segmento iniziale\n(cono d\'emergenza)', 'middle') + L('myel', 520, 140, 520, 90, 'Guaina mielinica', 'middle') + L('node', 626, 156, 640, 216, 'Nodo di Ranvier', 'middle') + L('term', 876, 124, 860, 80, 'Terminali', 'middle');
    /* B: confronto */
    s += T(60, 340, 'Assone amielinico (fibra C, 0,5–2 m/s)', 'start', 'tt') + `<text id="cd-tu" class="sm" x="840" y="340" text-anchor="end"></text>`;
    s += P('axu', `<rect x="60" y="370" width="780" height="20" rx="10" fill="${C.tis2}" stroke="${C.out}"/>${Array.from({ length: 40 }, (_, i) => `<path d="M${70 + i * 19.5} 368v-5M${70 + i * 19.5} 392v5" stroke="#e03131" stroke-width="1.6"/>`).join('')}`);
    s += `<g id="cd-u">${P('apu', `<ellipse cx="90" cy="380" rx="24" ry="16" fill="#ff6b6b" opacity=".55"/><path d="M114 372C130 360 146 360 150 372M66 372C50 360 36 360 30 372" stroke="#1971c2" stroke-width="1.4" fill="none" marker-end="url(#tvA)"/>`)}</g>`;
    s += T(60, 450, 'Assone mielinizzato (fibra Aα, fino a circa 100 m/s)', 'start', 'tt') + `<text id="cd-tm" class="sm" x="840" y="450" text-anchor="end"></text>`;
    let mm = ''; for (let i = 0; i < 11; i++) mm += i < 10 ? `<rect x="${126 + i * 70}" y="470" width="58" height="34" rx="12" fill="#fff3bf" stroke="#a69400"/>` : '';
    s += P('axm', `<rect x="60" y="480" width="780" height="14" rx="7" fill="${C.tis2}" stroke="${C.out}"/>${mm}${Array.from({ length: 11 }, (_, i) => `<path d="M${120 + i * 70} 476v-5M${120 + i * 70} 498v5" stroke="#e03131" stroke-width="2.4"/>`).join('')}`);
    s += `<g id="cd-m">${P('apm', `<ellipse cx="120" cy="487" rx="14" ry="18" fill="#ff6b6b" opacity=".6"/><path d="M134 470C160 440 170 440 190 466" stroke="#1971c2" stroke-width="1.4" fill="none" marker-end="url(#tvA)"/>`)}</g>`;
    s += L('apu', 90, 396, 90, 420, 'Potenziale d\'azione', 'middle') + L('apm', 120, 505, 120, 540, 'Salta da nodo a nodo', 'middle');
    return s;
  },
  parts: {
    dend: ['Dendriti', 'Ricevono le sinapsi; i segnali passivi (PSP) si attenuano con la distanza.'],
    soma: ['Soma', 'Somma i potenziali postsinaptici; contiene il nucleo e la maggior parte della sintesi proteica.'],
    ais: ['Segmento iniziale dell\'assone', 'Densità altissima di Nav1.6, tenuti in posizione da anchirina-G e βIV-spettrina: è il punto con la soglia più bassa, dove nasce il potenziale d\'azione.'],
    myel: ['Guaina mielinica', 'Avvolgimenti di membrana di oligodendrociti (SNC) o cellule di Schwann (SNP): aumenta la resistenza e riduce la capacità della membrana, così la corrente arriva lontano.'],
    node: ['Nodi di Ranvier', 'Tratti di 1 µm senza mielina, ricchi di Nav; ai lati (paranodi) le giunzioni con la glia e i canali Kv1 sotto la mielina.'],
    term: ['Terminali', 'Bottoni sinaptici: qui il segnale elettrico diventa chimico.'],
    axu: ['Assone amielinico', 'Canali Nav lungo tutta la membrana: ogni tratto va depolarizzato fino alla soglia. Velocità proporzionale alla radice del diametro.'],
    apu: ['Propagazione continua', 'Le correnti locali depolarizzano il tratto davanti; quello dietro è refrattario, quindi il segnale non torna indietro.'],
    axm: ['Assone mielinizzato', 'I canali Nav sono concentrati nei nodi. Velocità proporzionale al diametro: fino a circa 100 m/s nell\'uomo.'],
    apm: ['Conduzione saltatoria', 'La corrente passa sotto la mielina e il potenziale d\'azione si rigenera solo nei nodi: è più veloce e consuma meno energia. Nella sclerosi multipla e nella Guillain-Barré la demielinizzazione rallenta o blocca la conduzione.']
  },
  passi: [
    { testo: 'I dendriti ricevono le sinapsi, il soma somma i potenziali postsinaptici.', parts: ['dend', 'soma'], val: 0 },
    { testo: 'Il potenziale d\'azione nasce nel segmento iniziale dell\'assone, dove i canali Nav1.6 sono più densi e la soglia è più bassa.', parts: ['ais'], val: 0 },
    { testo: 'Lungo l\'assone la guaina mielinica isola la membrana; i nodi di Ranvier concentrano i canali Nav.', parts: ['myel', 'node'], val: 0 },
    { testo: 'Nell\'assone amielinico il potenziale d\'azione avanza tratto per tratto, lento (circa 1 m/s): in 1 ms percorre circa 1 mm.', parts: ['axu', 'apu'], val: 0.5 },
    { testo: 'Nell\'assone mielinizzato salta da nodo a nodo: nello stesso tempo percorre decine di millimetri.', parts: ['axm', 'apm'], val: 0.5 },
    { testo: 'Alla fine del ms la differenza è enorme. Demielinizzazione (sclerosi multipla, Guillain-Barré): la conduzione rallenta o si blocca.', parts: ['apm', 'apu', 'myel'], val: 1 }
  ]
};

/* ---------- MOVIMENTO 2: giunzione neuromuscolare ---------- */
F.giunzione = {
  titolo: 'La giunzione neuromuscolare', gruppo: 'Eccitabilità e canali', w: 900, h: 560, corso: 'nb',
  didascalia: '(A) Il motoneurone del corno ventrale manda l\'assone alle fibre del muscolo: unità motoria. (B) La placca motrice: il terminale rilascia acetilcolina sulle creste delle pieghe giunzionali, dove si concentrano i recettori nicotinici; nelle valli ci sono i canali Nav del muscolo; l\'acetilcolinesterasi della lamina basale chiude il segnale.',
  svg() {
    let s = arrowDefs + T(20, 34, 'A', 'start', 'pan') + T(300, 34, 'B', 'start', 'pan');
    s += P('cord', `<ellipse cx="110" cy="110" rx="80" ry="58" fill="${C.tis2}" stroke="${C.out}"/><path d="M80 70C96 90 100 110 70 150M140 70C124 90 120 110 150 150M80 110H140" stroke="#b08a66" stroke-width="16" fill="none" opacity=".55" stroke-linecap="round"/>`);
    s += P('mn', `${dendr([[62, 136, 48, 122, 3, .8], [60, 146, 46, 152, 3, .8], [74, 136, 86, 124, 3, .8]], '#a63e06')}${soma(68, 141, 7, '#ff8c42', '#a63e06')}<path d="M68 148C80 220 140 260 200 300" stroke="#e8590c" stroke-width="2.4" fill="none"/>`);
    s += P('fib', [300, 320, 340, 360].map((y, i) => `<rect x="120" y="${y + 40}" width="150" height="14" rx="7" fill="#ffc9c9" stroke="#c92a2a"/>`).join('') + `<path d="M200 300L200 338M200 300L230 356M200 300L170 376M200 300L240 396" stroke="#e8590c" stroke-width="1.6" fill="none"/>${[[200, 342], [230, 360], [170, 380], [240, 400]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="7" ry="4" fill="#e8590c"/>`).join('')}`);
    s += `<circle cx="230" cy="360" r="14" fill="none" stroke="#333" stroke-dasharray="4 3"/><path d="M244 356L300 60M244 366L300 540" stroke="#333" stroke-dasharray="4 3"/>`;
    s += L('cord', 110, 54, 110, 44, 'Midollo spinale', 'middle') + L('mn', 66, 140, 40, 210, 'Motoneurone α', 'start') + L('fib', 150, 440, 150, 470, 'Fibre muscolari\n(unità motoria)', 'middle');
    /* B */
    s += P('schw', `<path d="M360 80C420 40 760 40 820 80C800 70 740 60 600 64C460 60 380 70 360 80Z" fill="#fff3bf" stroke="#a69400"/>`);
    s += P('term', `<path d="M380 90C420 70 760 70 800 90C830 140 800 210 760 220H420C380 210 350 140 380 90Z" fill="${SY.pre}" stroke="${SY.preo}" stroke-width="2"/>`);
    s += P('ves', Array.from({ length: 18 }, (_, i) => synVes(430 + (i % 9) * 40, i < 9 ? 140 : 182, 11, '#2f9e44')).join(''));
    s += P('az', [440, 530, 620, 710].map(x => `<rect x="${x - 14}" y="214" width="28" height="6" fill="#343a40"/><rect x="${x - 22}" y="212" width="6" height="8" fill="#69db7c"/>`).join(''));
    s += P('bl', `<path d="M380 238H770" stroke="#adb5bd" stroke-width="2" stroke-dasharray="6 4"/>`);
    s += P('ache', [480, 575, 670].map(x => `<ellipse cx="${x}" cy="238" rx="12" ry="6" fill="#ffe066" stroke="#a69400"/>`).join(''));
    let folds = 'M340 256'; [485, 575, 665].forEach(x => { folds += `H${x - 12}V340H${x + 12}V256`; }); folds += 'H780V560H340Z';
    s += P('musc', `<path d="${folds}" fill="#ffe3e3" stroke="#c92a2a" stroke-width="1.6"/>${Array.from({ length: 10 }, (_, i) => `<path d="M${360 + i * 44} 400V540" stroke="#ffa8a8" stroke-width="${i % 2 ? 2 : 5}"/>`).join('')}`);
    s += P('achr', [440, 530, 620, 710].map(x => `<rect x="${x - 18}" y="250" width="36" height="10" rx="3" fill="#8ce99a" stroke="#2b8a3e"/>`).join(''));
    s += P('nav', [485, 575, 665].map(x => `<rect x="${x - 15}" y="320" width="6" height="14" fill="#d0bfff" stroke="#5f3dc4"/><rect x="${x + 9}" y="320" width="6" height="14" fill="#d0bfff" stroke="#5f3dc4"/>`).join(''));
    s += LT('schw', 600, 36, 'Cellula di Schwann perisinaptica', 'middle', 'sm');
    s += L('term', 806, 110, 830, 100, 'Terminale\nassonico', 'start') + L('ves', 750, 140, 830, 158, 'Vescicole\nACh', 'start');
    s += L('az', 716, 216, 800, 212, 'Zone attive\n(CaV2.1)', 'start') + L('ache', 480, 238, 392, 300, 'AChE', 'end') + L('bl', 766, 238, 790, 262, 'Lamina\nbasale', 'start');
    s += L('achr', 724, 256, 790, 306, 'Recettori ACh\nsulle creste', 'start') + L('nav', 680, 330, 790, 352, 'Nav1.4\nnelle valli', 'start') + LT('musc', 600, 380, 'Fibra muscolare (sarcomeri)', 'middle', 'sm');
    s += `<path id="nm-p" d="M68 148C80 220 140 260 200 300L230 360" fill="none" stroke="none"/><path id="nm-r" d="M530 182L530 250L575 330" fill="none" stroke="none"/>`;
    return s;
  },
  parts: {
    cord: ['Midollo spinale', 'I motoneuroni α stanno nel corno ventrale (lamina IX).'],
    mn: ['Motoneurone α', 'Un motoneurone e tutte le fibre che innerva formano un\'unità motoria (da poche fibre nei muscoli dell\'occhio a migliaia nei muscoli delle gambe).'],
    fib: ['Fibre muscolari', 'Ogni fibra ha di solito una sola placca motrice, a metà della sua lunghezza.'],
    schw: ['Cellula di Schwann perisinaptica', 'Copre il terminale e partecipa alla riparazione della placca.'],
    term: ['Terminale assonico', 'Un potenziale d\'azione libera circa 150 vescicole (quanti) in circa 1 ms: molto più del necessario, il «fattore di sicurezza».'],
    ves: ['Vescicole di acetilcolina', 'Circa 5000 molecole di ACh per quanto: un quanto spontaneo dà un potenziale di placca in miniatura (MEPP, Fatt e Katz).'],
    az: ['Zone attive', 'Bande allineate esattamente con le creste delle pieghe; canali CaV2.1 (bersaglio degli anticorpi nella sindrome di Lambert-Eaton).'],
    bl: ['Lamina basale', 'Matrice nella fessura (circa 50 nm): contiene acetilcolinesterasi, agrina e laminine che organizzano la placca.'],
    ache: ['Acetilcolinesterasi', 'Forma asimmetrica legata al collagene Q: idrolizza l\'ACh in meno di 1 ms. Neostigmina e piridostigmina la inibiscono (terapia della miastenia).'],
    achr: ['Recettori nicotinici muscolari', '(α1)₂β1δε nell\'adulto, circa 10 000 per µm² sulle creste, raggruppati dalla rapsina e dalla via agrina–LRP4–MuSK. Nella miastenia gravis gli anticorpi li distruggono.'],
    nav: ['Canali Nav1.4', 'Nelle valli delle pieghe: trasformano il potenziale di placca in potenziale d\'azione muscolare.'],
    musc: ['Fibra muscolare', 'Il potenziale d\'azione corre nei tubuli T, attiva i recettori diidropiridinici (CaV1.1) e i rianodinici (RyR1): il Ca²⁺ del reticolo fa contrarre i sarcomeri.']
  },
  passi: [
    { testo: 'Il motoneurone α del corno ventrale manda l\'assone alle fibre muscolari: un\'unità motoria.', parts: ['cord', 'mn', 'fib'], pulse: ['nm-p'] },
    { testo: 'Ingrandendo la placca: terminale coperto dalla cellula di Schwann, pieno di vescicole di acetilcolina; sotto, la fibra muscolare con le pieghe giunzionali.', parts: ['term', 'schw', 'ves', 'musc'] },
    { testo: 'Il potenziale d\'azione apre i CaV2.1 delle zone attive: centinaia di vescicole liberano acetilcolina.', parts: ['az', 'ves'], pulse: ['nm-r'] },
    { testo: 'L\'acetilcolina apre i recettori nicotinici sulle creste: entra Na⁺ e nasce il potenziale di placca, sempre sopra soglia.', parts: ['achr'] },
    { testo: 'I Nav1.4 nelle valli generano il potenziale d\'azione muscolare, che porta alla contrazione.', parts: ['nav', 'musc'] },
    { testo: 'L\'acetilcolinesterasi della lamina basale idrolizza l\'ACh in meno di 1 ms: un impulso, una contrazione.', parts: ['ache', 'bl'] },
    { testo: 'Malattie e farmaci: miastenia gravis (anticorpi anti-AChR o anti-MuSK), Lambert-Eaton (anti-CaV2.1), botulino (taglia le SNARE), curaro e succinilcolina (miorilassanti), neostigmina (anti-AChE).', parts: ['achr', 'az', 'ache'] }
  ]
};

/* ---------- MEMORIA 1: il circuito dell'ippocampo ---------- */
F.ippocampo = {
  titolo: 'L\'ippocampo e il circuito trisinaptico', gruppo: 'Memoria', w: 900, h: 560, corso: 'nb',
  didascalia: '(A) Posizione dell\'ippocampo nel lobo temporale mediale. (B) Sezione trasversale: corteccia entorinale → via perforante → giro dentato → fibre muschiose → CA3 → collaterali di Schaffer → CA1 → subicolo → corteccia entorinale. Gli elettrodi mostrano l\'esperimento classico di LTP. (C) Andamento tipico della risposta dopo una stimolazione ad alta frequenza (schema, non dati reali).',
  svg() {
    let s = arrowDefs + T(20, 34, 'A', 'start', 'pan') + T(300, 34, 'B', 'start', 'pan') + T(20, 330, 'C', 'start', 'pan');
    s += P('loc', `<g transform="translate(10 50) scale(.3)">${brainSag()}<path d="M412 162C452 150 502 170 508 206C496 200 472 182 422 180Z" fill="#e8590c" stroke="#1f1a15" stroke-width="3"/></g>`) + L('loc', 150, 106, 150, 160, 'Ippocampo', 'middle');
    const ca = 'M470 330C410 240 470 130 590 120C700 112 780 170 790 250';
    s += P('ca3', `<path d="M470 330C420 250 450 170 540 132" stroke="#4c6ef5" stroke-width="14" fill="none" stroke-linecap="round" opacity=".35"/>${[[470, 320], [452, 280], [450, 240], [466, 196], [500, 156]].map(([x, y]) => `<path d="M${x} ${y - 6}l6 10h-12z" fill="#364fc7"/>`).join('')}`);
    s += P('ca1', `<path d="M560 126C660 108 770 160 790 250" stroke="#2f9e44" stroke-width="14" fill="none" stroke-linecap="round" opacity=".35"/>${[[600, 118], [650, 116], [700, 128], [746, 156], [776, 200]].map(([x, y]) => `<path d="M${x} ${y - 6}l6 10h-12z" fill="#2b8a3e"/>`).join('')}`);
    s += P('dg', `<path d="M540 370C480 410 390 390 388 320C386 260 440 230 500 246" stroke="#e8590c" stroke-width="12" fill="none" stroke-linecap="round" opacity=".45"/>${[[530, 376], [470, 392], [414, 372], [392, 324], [410, 270], [460, 244]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#d9480f"/>`).join('')}`);
    s += P('sub', `<path d="M790 250C800 290 796 330 780 360" stroke="#9c36b5" stroke-width="12" fill="none" stroke-linecap="round" opacity=".4"/>`);
    s += P('ec', `<ellipse cx="700" cy="440" rx="90" ry="38" fill="#f3e8fb" stroke="#9c36b5"/>`);
    s += P('pp', `<path d="M640 420C560 400 480 360 430 320" stroke="#1c7ed6" stroke-width="2.4" stroke-dasharray="7 4" fill="none" marker-end="url(#tvA)"/>`);
    s += P('mf', `<path d="M460 360C490 320 486 270 470 220" stroke="#f08c00" stroke-width="2.6" fill="none" marker-end="url(#tvA)"/>`);
    s += P('sc', `<path d="M480 180C560 196 640 190 720 170" stroke="#2f9e44" stroke-width="2.6" fill="none" marker-end="url(#tvA)"/>`);
    s += P('out', `<path d="M800 260C820 320 800 380 760 410" stroke="#9c36b5" stroke-width="2.4" fill="none" marker-end="url(#tvA)"/>`);
    s += P('stim', `<path d="M600 70L620 186" stroke="#495057" stroke-width="3"/><path d="M590 64h20" stroke="#495057" stroke-width="6"/>`);
    s += P('rec', `<path d="M770 70L740 180" stroke="#c2410c" stroke-width="3"/><path d="M760 64h20" stroke="#c2410c" stroke-width="6"/>`);
    s += L('ca3', 452, 260, 370, 200, 'CA3', 'end') + L('ca1', 700, 122, 700, 60, 'CA1', 'middle') + L('dg', 400, 360, 340, 400, 'Giro dentato', 'end') + L('sub', 796, 300, 830, 330, 'Subicolo', 'start');
    s += LT('ec', 700, 444, 'Corteccia entorinale', 'middle', 'sm');
    s += L('pp', 560, 390, 560, 470, 'Via perforante', 'middle') + L('mf', 488, 300, 560, 300, 'Fibre muschiose', 'start') + L('sc', 640, 189, 640, 230, 'Collaterali di Schaffer', 'middle');
    s += L('stim', 606, 100, 540, 84, 'Stimolo', 'end') + L('rec', 762, 100, 830, 96, 'Registrazione', 'middle') + L('out', 790, 380, 840, 404, 'Uscita', 'start');
    s += `<path id="hp-p" d="M640 420C560 400 480 360 430 320L460 360C490 320 486 270 470 220L480 180C560 196 640 190 720 170L790 250C800 320 790 380 760 410" fill="none" stroke="none"/>`;
    /* C: grafico schematico */
    s += P('graph', `<path d="M60 360V520H280" stroke="#555" fill="none"/><path d="M60 470H140L146 380C170 400 200 410 280 412" stroke="#c2410c" stroke-width="2.2" fill="none"/><path d="M60 470H280" stroke="#adb5bd" stroke-dasharray="4 3"/><path d="M140 400V456" stroke="#1f1a15" stroke-width="1.6" marker-end="url(#tvA)"/>${T(134, 430, 'HFS', 'end', 'sm')}${T(54, 474, '100%', 'end', 'sm')}${T(54, 416, '150%', 'end', 'sm')}${T(170, 540, 'tempo (minuti → ore)', 'middle', 'sm')}${T(60, 352, 'Pendenza del fEPSP in CA1', 'start', 'sm')}`);
    return s;
  },
  parts: {
    loc: ['Posizione dell\'ippocampo', 'Nel lobo temporale mediale, sotto il corno temporale del ventricolo laterale. Il paziente H.M., operato ai due lati, perse la capacità di formare nuovi ricordi dichiarativi.'],
    ec: ['Corteccia entorinale', 'Porta d\'ingresso dalla neocorteccia; contiene le cellule griglia (Moser, Nobel 2014). Prima area colpita nell\'Alzheimer.'],
    pp: ['Via perforante', 'Dallo strato II dell\'entorinale al giro dentato (e allo strato III → CA1). Qui Bliss e Lømo descrissero la LTP nel 1973.'],
    dg: ['Giro dentato', 'Cellule granulari: separano schemi simili (pattern separation). Una delle poche sedi di neurogenesi adulta.'],
    mf: ['Fibre muschiose', 'Assoni delle cellule granulari verso CA3: grandi bottoni con LTP presinaptica, indipendente dagli NMDA.'],
    ca3: ['CA3', 'Neuroni piramidali con molte connessioni ricorrenti: completano un ricordo da un indizio parziale (pattern completion).'],
    sc: ['Collaterali di Schaffer', 'Assoni di CA3 su CA1: la sinapsi più studiata per la LTP NMDA-dipendente.'],
    ca1: ['CA1', 'Piramidali che contengono le cellule di posizione (place cells, O\'Keefe, Nobel 2014). Molto sensibili all\'ischemia.'],
    sub: ['Subicolo', 'Principale uscita dell\'ippocampo verso entorinale, corpi mammillari (fornice) e altre aree.'],
    out: ['Uscita del circuito', 'CA1 e subicolo tornano alla corteccia entorinale e da lì alla neocorteccia, dove i ricordi si consolidano.'],
    stim: ['Elettrodo di stimolazione', 'Stimola le collaterali di Schaffer: prima a bassa frequenza (base), poi con un treno ad alta frequenza (HFS, per esempio 100 Hz per 1 s).'],
    rec: ['Elettrodo di registrazione', 'Nello strato radiato di CA1 misura il potenziale postsinaptico di campo (fEPSP).'],
    graph: ['Andamento della LTP (schema)', 'Dopo l\'HFS la risposta sale (potenziamento post-tetanico) e resta più alta per ore (LTP precoce) o giorni (LTP tardiva, che richiede sintesi proteica). È uno schema qualitativo, non dati reali.']
  },
  passi: [
    { testo: 'L\'ippocampo sta nel lobo temporale mediale: serve per formare nuovi ricordi dichiarativi e spaziali.', parts: ['loc'] },
    { testo: 'L\'informazione entra dalla corteccia entorinale lungo la via perforante e arriva al giro dentato.', parts: ['ec', 'pp', 'dg'], pulse: ['hp-p'] },
    { testo: 'Le cellule granulari mandano le fibre muschiose a CA3, che ha molte connessioni ricorrenti.', parts: ['mf', 'ca3'], pulse: ['hp-p'] },
    { testo: 'CA3 proietta a CA1 con le collaterali di Schaffer; CA1 e subicolo tornano alla corteccia entorinale: il circuito trisinaptico.', parts: ['sc', 'ca1', 'sub', 'out'], pulse: ['hp-p'] },
    { testo: 'Esperimento della LTP: si stimolano le collaterali di Schaffer e si registra in CA1. Dopo un treno ad alta frequenza la risposta resta più grande per ore.', parts: ['stim', 'rec', 'graph'] },
    { testo: 'Il meccanismo molecolare (NMDA, Ca²⁺, CaMKII, inserzione di AMPA) è nello schema animato della LTP e nella tavola AMPA e NMDA.', parts: ['sc', 'ca1'] }
  ]
};

/* ---------- SINAPSI ELETTRICA ---------- */
F.elettrica = {
  titolo: 'La sinapsi elettrica: giunzioni comunicanti e connessine', gruppo: 'Sinapsi', w: 900, h: 600, corso: 'nb',
  didascalia: '(A) Due neuroni accoppiati da una sinapsi elettrica: la corrente passa direttamente, senza ritardo, ma arriva attenuata e filtrata (i segnali lenti passano meglio dei potenziali d\'azione). (B) La placca della giunzione comunicante: due emicanali (connessoni) si agganciano attraverso una fessura di 2–4 nm. (C) Il connessone è fatto di sei connessine con quattro eliche transmembrana. (D) Confronto con la sinapsi chimica e dove si trovano le connessine. Prova gli stimoli e chiudi i canali.',
  controls(ctl, svg) {
    ctl.innerHTML = `<label class="tavsl">Stimolo <select aria-label="Stimolo"><option value="spike">Potenziale d'azione nella cellula 1</option><option value="iper">Iperpolarizzazione lenta nella cellula 1</option><option value="cell2">Iperpolarizzazione nella cellula 2</option></select></label><label class="chk"><input type="checkbox"> Canali chiusi (acidosi, Ca²⁺ alto)</label>`;
    const sel = ctl.querySelector('select'), chk = ctl.querySelector('input'), st = { stim: 'spike', chiuso: false };
    const N = 220, dt = 1 / N, sm = (t, a, b) => 1 / (1 + Math.exp(-(t - a) / .012)) - 1 / (1 + Math.exp(-(t - b) / .012));
    const src = (k, t) => k === 'spike' ? 100 * Math.exp(-Math.pow((t - .3) / .022, 2)) : -20 * sm(t, .2, .7);
    const path = (arr, x0) => arr.map((v, i) => `${i ? 'L' : 'M'}${(x0 + i / N * 160).toFixed(1)} ${(250 - v * .6).toFixed(1)}`).join('');
    const set = v => {
      if (v && typeof v === 'object') Object.assign(st, v); else if (typeof v === 'string') st.stim = v;
      sel.value = st.stim; chk.checked = !!st.chiuso;
      const a = [], b = []; let c = 0; const g = st.chiuso ? 0 : .25, tau = .05;
      for (let i = 0; i <= N; i++) { const t = i / N, s = src(st.stim === 'cell2' ? 'iper' : st.stim, t); c += (g * s - c) * dt / tau; a.push(s); b.push(c); }
      const v1 = st.stim === 'cell2' ? b : a, v2 = st.stim === 'cell2' ? a : b;
      svg.querySelector('#el-v1').setAttribute('d', path(v1, 40)); svg.querySelector('#el-v2').setAttribute('d', path(v2, 250));
      const pk = arr => arr.reduce((m, x) => Math.abs(x) > Math.abs(m) ? x : m, 0), f = x => (x > 0 ? '+' : '') + x.toFixed(1).replace('.', ',') + ' mV';
      svg.querySelector('#el-a1').textContent = 'picco ' + f(pk(v1)); svg.querySelector('#el-a2').textContent = 'picco ' + f(pk(v2));
      svg.querySelectorAll('[data-pore]').forEach(e => e.setAttribute('fill', st.chiuso ? '#495057' : '#fffdf5'));
      svg.querySelector('#el-hc').setAttribute('r', st.chiuso ? 2 : 8);
      svg.querySelectorAll('[data-flow]').forEach(e => { e.style.opacity = st.chiuso ? .12 : 1; });
    };
    sel.onchange = () => set({ stim: sel.value }); chk.onchange = () => set({ chiuso: chk.checked }); set({}); return set;
  },
  svg() {
    let s = arrowDefs + synDefs + T(20, 34, 'A', 'start', 'pan') + T(450, 34, 'B', 'start', 'pan') + T(20, 334, 'C', 'start', 'pan') + T(450, 334, 'D', 'start', 'pan');
    /* A: due neuroni accoppiati */
    s += P('n1', dendr([[110, 92, 104, 52, 6, 1.4], [106, 66, 84, 48, 2.5, .8], [96, 116, 62, 136, 5, 1.2], [126, 112, 214, 110, 6, 3]], '#3f7fb6') + soma(110, 110, 16, 'url(#gPre)', SY.preo));
    s += P('n2', dendr([[330, 92, 336, 52, 6, 1.4], [334, 66, 356, 48, 2.5, .8], [344, 116, 378, 136, 5, 1.2], [314, 112, 226, 110, 6, 3]], '#4f8f48') + soma(330, 110, 16, 'url(#gPost)', SY.posto));
    s += P('gj', `<rect x="214" y="104" width="12" height="12" rx="2" fill="#ffd43b" stroke="#a69400"/><circle cx="220" cy="110" r="14" fill="none" stroke="#333" stroke-dasharray="3 3"/>`);
    s += `<path d="M234 104L470 72M234 118L470 196" stroke="#333" stroke-dasharray="4 3" opacity=".5"/>`;
    s += P('el1', `<path d="M110 92L96 40" stroke="#495057" stroke-width="2"/><path d="M92 36l8 -2" stroke="#495057" stroke-width="5"/><rect x="40" y="186" width="160" height="94" rx="6" fill="#fffdf8" stroke="#ccc"/><path d="M40 250H200" stroke="#ddd" stroke-dasharray="3 3"/><path id="el-v1" d="" stroke="#1971c2" stroke-width="2" fill="none"/>`);
    s += P('el2', `<path d="M330 92L344 40" stroke="#495057" stroke-width="2"/><path d="M340 34l8 2" stroke="#495057" stroke-width="5"/><rect x="250" y="186" width="160" height="94" rx="6" fill="#fffdf8" stroke="#ccc"/><path d="M250 250H410" stroke="#ddd" stroke-dasharray="3 3"/><path id="el-v2" d="" stroke="#2f9e44" stroke-width="2" fill="none"/>`);
    s += T(44, 180, 'Vm cellula 1', 'start', 'sm') + T(254, 180, 'Vm cellula 2', 'start', 'sm') + `<text id="el-a1" class="sm" x="196" y="274" text-anchor="end"></text><text id="el-a2" class="sm" x="406" y="274" text-anchor="end"></text>`;
    s += L('n1', 96, 118, 60, 158, 'Cellula 1', 'middle') + L('n2', 344, 118, 380, 158, 'Cellula 2', 'middle') + L('gj', 220, 124, 220, 152, 'Sinapsi\nelettrica', 'middle') + L('el1', 98, 46, 150, 40, 'Elettrodo', 'start');
    s += `<path id="el-p" d="M110 110L214 110L226 110L330 110" fill="none" stroke="none"/>`;
    /* B: placca */
    s += T(880, 40, 'Citoplasma della cellula 1', 'end', 'side') + T(880, 180, 'Citoplasma della cellula 2', 'end', 'side');
    s += P('memb1', memb(470, 880, 98, 26)) + P('memb2', memb(470, 880, 130, 26));
    s += P('gap', `<rect x="470" y="124" width="410" height="6" fill="#fffbe6"/>`);
    let cx = '';
    [520, 580, 640, 700, 760, 820].forEach(x => {
      cx += `<rect x="${x - 15}" y="92" width="11" height="34" rx="4" fill="#ffd43b" stroke="#a69400"/><rect x="${x + 4}" y="92" width="11" height="34" rx="4" fill="#ffd43b" stroke="#a69400"/><rect x="${x - 15}" y="128" width="11" height="34" rx="4" fill="#fab005" stroke="#a69400"/><rect x="${x + 4}" y="128" width="11" height="34" rx="4" fill="#fab005" stroke="#a69400"/><rect data-pore x="${x - 4}" y="94" width="8" height="66" fill="#fffdf5"/>`;
    });
    s += P('cx', cx);
    s += P('pore', `<g data-flow><path d="M640 76V176" stroke="#1971c2" stroke-width="1.6" marker-start="url(#tvA)" marker-end="url(#tvA)"/>${[[640, 104], [640, 120], [640, 140]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="2.6" fill="${['#e8590c', '#1971c2', '#2f9e44'][i]}"/>`).join('')}</g>`);
    s += L('cx', 520, 94, 520, 62, 'Connessone (6 connessine)', 'start') + L('gap', 702, 127, 760, 62, 'Fessura di 2–4 nm', 'start');
    s += L('pore', 640, 170, 640, 212, 'Poro di 1,2–1,5 nm: ioni, cAMP, IP₃, ATP (< 1 kDa)', 'middle');
    s += P('plaque', `<path d="M505 226V234H835V226M670 234V240" stroke="#555" fill="none"/>`) + LT('plaque', 670, 256, 'Placca: da decine a migliaia di canali', 'middle', 'sm');
    /* C: connessina */
    s += P('hexa', `${Array.from({ length: 6 }, (_, i) => { const a = i * Math.PI / 3; return `<circle cx="${(110 + 26 * Math.cos(a)).toFixed(1)}" cy="${(430 + 26 * Math.sin(a)).toFixed(1)}" r="15" fill="#ffd43b" stroke="#a69400"/>`; }).join('')}<circle id="el-hc" cx="110" cy="430" r="8" fill="#fffdf5" stroke="#a69400"/>`);
    s += T(110, 486, 'Connessone dall\'alto', 'middle', 'sm');
    s += P('mcx', memb(200, 420, 428, 44));
    s += P('tm', [240, 275, 330, 365].map((x, i) => hx(x, 420, 15, 60, '#ffd43b', '#a69400', 'M' + (i + 1))).join(''));
    s += P('ecl', `<path d="M240 420C240 384 275 384 275 420M330 420C330 384 365 384 365 420" stroke="#a69400" stroke-width="2.4" fill="none"/>${[[246, 398], [257, 391], [269, 398], [336, 398], [347, 391], [359, 398]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#fab005" stroke="#8a6d0b" stroke-width=".6"/>`).join('')}`);
    s += P('cl', `<path d="M275 480C280 516 325 516 330 480" stroke="#a69400" stroke-width="2.4" fill="none"/>`);
    s += P('nterm', `<path d="M240 480C232 496 220 502 212 496" stroke="#a69400" stroke-width="2.4" fill="none"/>`);
    s += P('ct', `<path d="M365 480C376 512 398 526 406 552" stroke="#a69400" stroke-width="2.4" fill="none"/>${[[382, 506], [398, 528]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#fff" stroke="#c2255c"/><text class="ion" x="${x}" y="${y + 3}" text-anchor="middle">P</text>`).join('')}`);
    s += T(420, 404, 'Esterno', 'end', 'side') + T(300, 544, 'Citoplasma', 'middle', 'side');
    s += L('ecl', 257, 391, 300, 352, 'Anse E1 ed E2 (3 Cys): aggancio', 'middle');
    s += L('nterm', 212, 496, 150, 524, 'N-terminale:\nsensore del voltaggio', 'end');
    s += L('ct', 404, 548, 330, 582, 'Coda C-terminale:\nfosforilazione, ZO-1', 'end');
    /* D: confronto */
    const rows = [['', 'Elettrica', 'Chimica'], ['Ritardo', 'quasi nullo', '0,5–5 ms'], ['Direzione', 'spesso bidirezionale', 'una sola'], ['Segnale', 'attenuato, passa-basso', 'può amplificare'], ['Segno', 'lo stesso', 'eccitatorio o inibitorio'], ['Plasticità', 'modulata', 'molto plastica']];
    s += P('tab', `<rect x="460" y="344" width="430" height="138" rx="8" fill="#fffdf8" stroke="#ccc"/>` + rows.map((r, i) => r.map((c, j) => T([474, 590, 740][j], 366 + i * 21, c, 'start', i === 0 || j === 0 ? 'tt' : 'sm')).join('')).join(''));
    s += P('dove', `<rect x="460" y="492" width="430" height="100" rx="8" fill="#fffdf8" stroke="#ccc"/>${T(474, 512, 'Dove si trovano', 'start', 'dn')}${['Neuroni: Cx36 (oliva inferiore, reticolare del talamo,', 'interneuroni, retina AII); sinapsi miste (Mauthner)', 'Glia: Cx43 e Cx30 astrociti, Cx32 Schwann (CMT-X),', 'Cx47 oligodendrociti; Cx26 coclea (sordità DFNB1)'].map((t, i) => T(474, 532 + i * 16, t, 'start', 'sm')).join('')}`);
    return s;
  },
  parts: {
    n1: ['Cellula 1', 'Neurone accoppiato elettricamente alla cellula 2 tramite giunzioni comunicanti sui dendriti.'],
    n2: ['Cellula 2', 'Riceve la corrente direttamente: nessun trasmettitore, nessun recettore.'],
    gj: ['Sinapsi elettrica', 'Contatto dendro-dendritico con una placca di giunzioni comunicanti. Spesso tra neuroni dello stesso tipo, per sincronizzarli.'],
    el1: ['Registrazione della cellula 1', 'Elettrodo intracellulare: si inietta corrente e si misura il voltaggio.'],
    el2: ['Registrazione della cellula 2', 'Il rapporto tra la variazione nella cellula 2 e quella nella cellula 1 è il coefficiente di accoppiamento (spesso 0,01–0,3).'],
    memb1: ['Membrana della cellula 1', 'Le due membrane sono vicinissime: 2–4 nm invece dei 20–40 nm della sinapsi chimica.'],
    memb2: ['Membrana della cellula 2', 'Ogni cellula fornisce metà del canale.'],
    gap: ['Fessura di 2–4 nm', 'Gli emicanali delle due cellule si agganciano nella fessura e chiudono il passaggio verso l\'esterno: il poro collega solo i due citoplasmi.'],
    cx: ['Connessoni (emicanali)', 'Ogni connessone è un esamero di connessine; due connessoni allineati formano un canale intercellulare completo.'],
    pore: ['Poro del canale', 'Circa 1,2–1,5 nm: passano ioni e piccole molecole sotto circa 1 kDa (cAMP, IP₃, Ca²⁺, ATP, glucosio). Per questo accoppia anche il metabolismo delle cellule.'],
    plaque: ['Placca della giunzione', 'I canali si raggruppano in placche visibili al microscopio elettronico; vengono rinnovati in poche ore.'],
    hexa: ['Connessone visto dall\'alto', 'Sei connessine attorno a un poro centrale. Quando il canale si chiude le subunità ruotano e il poro si stringe, come il diaframma di una macchina fotografica.'],
    mcx: ['Membrana', 'La connessina attraversa la membrana quattro volte.'],
    tm: ['Eliche M1–M4', 'Quattro segmenti transmembrana; M1 e M3 rivestono il poro.'],
    ecl: ['Anse extracellulari E1 ed E2', 'Ognuna con tre cisteine unite da ponti disolfuro: si incastrano con le anse del connessone di fronte e sigillano la fessura.'],
    cl: ['Ansa citoplasmatica', 'Tra M2 e M3: partecipa alla chiusura con l\'acidosi (gating da pH).'],
    nterm: ['N-terminale', 'Si infila nell\'imbocco del poro e fa da sensore del voltaggio transgiunzionale.'],
    ct: ['Coda C-terminale', 'Lunghezza diversa per ogni connessina (dà il nome: Cx36 = 36 kDa). Fosforilata da CaMKII, PKA, PKC; lega ZO-1. Così l\'accoppiamento può essere rinforzato o indebolito.'],
    tab: ['Elettrica o chimica?', 'La sinapsi elettrica è velocissima e sincronizza; la chimica è più lenta ma può invertire il segno, amplificare ed è molto plastica.'],
    dove: ['Dove si trovano', 'Cx36 è la principale connessina neuronale (sincronizza oliva inferiore e interneuroni). Mutazioni di Cx32: malattia di Charcot-Marie-Tooth legata all\'X; di Cx26: la causa più comune di sordità congenita non sindromica; di Cx47: malattia simile a Pelizaeus-Merzbacher. Le pannessine sono parenti che formano solo canali verso l\'esterno.']
  },
  passi: [
    { testo: 'Due neuroni sono uniti sui dendriti da una sinapsi elettrica. Si registra da entrambi.', parts: ['n1', 'n2', 'gj', 'el1', 'el2'], val: { stim: 'spike', chiuso: false } },
    { testo: 'Un potenziale d\'azione nella cellula 1 arriva nella cellula 2 senza ritardo, ma molto più piccolo e smussato.', parts: ['el1', 'el2'], pulse: ['el-p'], val: { stim: 'spike', chiuso: false } },
    { testo: 'Una iperpolarizzazione lenta passa molto meglio: la sinapsi elettrica è un filtro passa-basso (le membrane si comportano come condensatori).', parts: ['el1', 'el2'], val: { stim: 'iper', chiuso: false } },
    { testo: 'Di solito funziona nei due sensi: la corrente iniettata nella cellula 2 arriva anche nella cellula 1.', parts: ['el1', 'el2', 'gj'], val: { stim: 'cell2', chiuso: false } },
    { testo: 'Ingrandendo il contatto: le due membrane distano solo 2–4 nm e sono attraversate da una placca di canali.', parts: ['memb1', 'memb2', 'gap', 'plaque'], val: { stim: 'spike', chiuso: false } },
    { testo: 'Ogni canale è fatto da due connessoni agganciati. Il poro lascia passare ioni e piccole molecole come cAMP, IP₃ e ATP.', parts: ['cx', 'pore'] },
    { testo: 'Il connessone è un anello di sei connessine; ogni connessina ha quattro eliche e due anse extracellulari con tre cisteine che si agganciano a quelle di fronte.', parts: ['hexa', 'tm', 'ecl'] },
    { testo: 'Il canale si chiude con l\'acidosi, il Ca²⁺ alto e una forte differenza di voltaggio; la fosforilazione della coda C-terminale regola l\'accoppiamento.', parts: ['hexa', 'cx', 'nterm', 'ct', 'cl'], val: { stim: 'spike', chiuso: true } },
    { testo: 'Confronto con la sinapsi chimica: niente ritardo e niente amplificazione, ma sincronizzazione perfetta.', parts: ['tab'], val: { stim: 'spike', chiuso: false } },
    { testo: 'Dove si trovano: Cx36 nei neuroni (oliva inferiore, talamo, interneuroni, retina), altre connessine nella glia e nella coclea. Le loro mutazioni causano CMT-X e sordità.', parts: ['dove'] }
  ]
};

/* ---------- ENDOCANNABINOIDI 1: il sistema nel cervello ---------- */
const ECB1 = { cx: .7, hip: 1, str: .85, cb: .9, amy: .7, thal: .25, hyp: .45, ob: .5, sept: .4, scn: .2, bs: .1, cord: .25, snr: 1 };
F.ecbsis = {
  titolo: 'Il sistema endocannabinoide nel cervello', gruppo: 'Endocannabinoidi', w: 900, h: 600, corso: 'nb',
  didascalia: 'Densità dei recettori CB1 (schema qualitativo ricavato dagli studi di autoradiografia): moltissimi in ippocampo, gangli della base e substantia nigra, cervelletto, corteccia e amigdala; pochi nel tronco encefalico. Per questo la cannabis altera memoria, movimento e percezione ma non deprime il respiro. Scegli CB1 o CB2.',
  controls(ctl, svg) {
    ctl.innerHTML = `<label class="tavsl">Mostra <select aria-label="Recettore"><option value="cb1">Recettori CB1</option><option value="cb2">Recettori CB2</option></select></label>`;
    const sel = ctl.querySelector('select'), mix = t => { const a = [245, 234, 216], b = [112, 72, 232]; return `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * t)).join(',')})`; };
    const set = v => { const k = v === 'cb2' ? 'cb2' : 'cb1'; sel.value = k;
      Object.keys(ECB1).forEach(r => { const g = svg.querySelector(`.brain [data-p="${r}"]`) || svg.querySelector(`[data-p="${r}"]`); if (g && g.firstElementChild) g.firstElementChild.style.fill = mix(k === 'cb1' ? ECB1[r] : .04); });
      svg.querySelectorAll('[data-gx="cb2"]').forEach(g => { g.style.display = k === 'cb2' ? '' : 'none'; }); };
    sel.onchange = () => set(sel.value); set('cb1'); return set;
  },
  svg() {
    const X = x => (10 + .62 * x).toFixed(1), Y = y => (30 + .62 * y).toFixed(1);
    let s = arrowDefs + `<g transform="translate(10 30) scale(.62)">${brainSag()}${P('snr', '<ellipse cx="470" cy="258" rx="14" ry="9" fill="#f2c99a" stroke="#6b4f3a" stroke-width="1.2"/>')}<g data-gx="cb2">${[[300, 130], [420, 120], [250, 200], [500, 200], [620, 160], [380, 260], [180, 180], [560, 280]].map(([x, y]) => `<path d="M${x} ${y}l-10 -8M${x} ${y}l12 -6M${x} ${y}l-4 12M${x} ${y}l10 9" stroke="#c92a2a" stroke-width="2.4"/><circle cx="${x}" cy="${y}" r="6" fill="#ff8787" stroke="#c92a2a" stroke-width="2"/>`).join('')}</g></g>`;
    s += L('cx', X(300), Y(95), 190, 52, 'Corteccia: euforia', 'end');
    s += L('hip', X(470), Y(182), 300, 52, 'Ippocampo: memoria', 'start');
    s += L('cb', X(630), Y(170), 440, 52, 'Cervelletto: coordinazione', 'start');
    s += L('str', X(265), Y(216), 40, 262, 'Gangli della base: movimento', 'start');
    s += L('snr', X(470), Y(258), 340, 262, 'Substantia nigra (pars reticulata)', 'start');
    s += L('amy', X(292), Y(262), 196, 284, 'Amigdala: ansia, paura', 'start');
    s += L('hyp', X(350), Y(282), 260, 306, 'Ipotalamo: appetito, temperatura', 'start');
    s += L('bs', X(560), Y(300), 400, 284, 'Tronco: pochi CB1 (respiro risparmiato)', 'start');
    s += L('cord', X(800), Y(272), 480, 306, 'Midollo e PAG: analgesia', 'start');
    s += P('scale', `<defs><linearGradient id="ecbg"><stop offset="0" stop-color="rgb(245,234,216)"/><stop offset="1" stop-color="rgb(112,72,232)"/></linearGradient></defs><rect x="640" y="80" width="200" height="14" rx="4" fill="url(#ecbg)" stroke="#999"/>${T(640, 110, 'pochi', 'start', 'sm')}${T(840, 110, 'molti', 'end', 'sm')}${T(640, 70, 'Densità dei recettori', 'start', 'tt')}`);
    s += P('cb2', `<g transform="translate(650 150)"><path d="M0 0l-10 -8M0 0l12 -6M0 0l-4 12M0 0l10 9" stroke="#c92a2a" stroke-width="1.6"/><circle r="5" fill="#ff8787" stroke="#c92a2a" stroke-width="1.4"/></g>${T(668, 154, 'Microglia (CB2)', 'start', 'sm')}${T(640, 182, 'CB2 aumenta nella microglia attivata', 'start', 'sm')}${T(640, 198, '(infiammazione, neurodegenerazione).', 'start', 'sm')}`);
    s += P('comp', `<rect x="20" y="330" width="420" height="262" rx="10" fill="#fffdf8" stroke="#ccc"/>${T(34, 354, 'I componenti del sistema', 'start', 'dn')}${['Recettori: CB1 (GPCR Gi/o, il più abbondante del', 'cervello, sui terminali presinaptici) e CB2', '(microglia e cellule immunitarie).', 'Endocannabinoidi: anandamide (AEA) e 2-AG.', 'Sono lipidi prodotti «su richiesta» dalla', 'membrana, non conservati in vescicole.', 'Sintesi: NAPE-PLD (AEA), DAGL-α (2-AG).', 'Degradazione: FAAH (AEA), MAGL (2-AG).', 'Agiscono all\'indietro: dal neurone postsinaptico', 'al terminale presinaptico (segnale retrogrado).'].map((t, i) => T(34, 378 + i * 21, t, 'start', 'sm')).join('')}`);
    s += P('drug', `<rect x="460" y="330" width="430" height="262" rx="10" fill="#fffdf8" stroke="#ccc"/>${T(474, 354, 'Fitocannabinoidi e farmaci', 'start', 'dn')}${['THC (Δ⁹-tetraidrocannabinolo): agonista parziale', 'di CB1 e CB2, responsabile degli effetti psicoattivi.', 'Cannabidiolo (CBD): non psicoattivo, poca affinità', 'per CB1, molti bersagli; approvato in alcune', 'epilessie gravi (Dravet, Lennox-Gastaut).', 'Dronabinol e nabilone: nausea da chemioterapia,', 'appetito. Nabiximols: spasticità nella sclerosi', 'multipla. Rimonabant (agonista inverso CB1):', 'ritirato per depressione e rischio suicidario.'].map((t, i) => T(474, 378 + i * 21, t, 'start', 'sm')).join('')}`);
    return s;
  },
  parts: {
    cx: ['Corteccia cerebrale', 'CB1 abbondanti soprattutto sugli interneuroni GABAergici CCK-positivi: effetti su percezione, pensiero, senso del tempo.'],
    hip: ['Ippocampo', 'La densità più alta di CB1: la cannabis peggiora la memoria a breve termine e la formazione di nuovi ricordi.'],
    cb: ['Cervelletto', 'CB1 sulle fibre parallele e rampicanti: coordinazione e apprendimento motorio.'],
    str: ['Gangli della base', 'Striato e globo pallido ricchi di CB1: controllo del movimento; a dosi alte catalessia.'],
    snr: ['Substantia nigra pars reticulata', 'Una delle aree più ricche di CB1 (terminali striato-nigrali).'],
    amy: ['Amigdala', 'Gli endocannabinoidi aiutano a spegnere la paura condizionata; effetti ansiolitici o ansiogeni secondo la dose.'],
    hyp: ['Ipotalamo', 'Appetito («fame chimica»), temperatura, asse dello stress.'],
    bs: ['Tronco encefalico', 'Pochi CB1 nei centri del respiro: a differenza degli oppioidi i cannabinoidi non causano depressione respiratoria letale.'],
    cord: ['Midollo spinale e grigio periacqueduttale', 'CB1 nelle vie del dolore: effetto analgesico.'],
    ob: ['Bulbo olfattivo', 'CB1 presenti: modulano l\'olfatto e la ricerca del cibo.'],
    thal: ['Talamo', 'Densità bassa di CB1.'], sept: ['Setto', 'Densità media.'], scn: ['Nucleo soprachiasmatico', 'Pochi CB1.'],
    scale: ['Scala della densità', 'Schema qualitativo basato sugli studi di autoradiografia di Herkenham (1990) e successivi.'],
    cb2: ['Recettori CB2', 'Soprattutto su cellule immunitarie e microglia; nel cervello sano pochi, aumentano nell\'infiammazione. Bersaglio di farmaci antinfiammatori senza effetti psicoattivi.'],
    comp: ['Componenti del sistema', 'Recettori, ligandi endogeni ed enzimi di sintesi e degradazione: il «sistema endocannabinoide».'],
    drug: ['Fitocannabinoidi e farmaci', 'Le piante di cannabis contengono più di 100 cannabinoidi; THC e CBD sono i principali.']
  },
  passi: [
    { testo: 'Il recettore CB1 è il recettore accoppiato a proteine G più abbondante del cervello. La scala di colore mostra dove è più denso.', parts: ['scale'], val: 'cb1' },
    { testo: 'Moltissimi CB1 nell\'ippocampo (memoria) e nella corteccia (percezione, euforia).', parts: ['hip', 'cx'], val: 'cb1' },
    { testo: 'Gangli della base, substantia nigra e cervelletto: per questo la cannabis altera movimento e coordinazione.', parts: ['str', 'snr', 'cb'], val: 'cb1' },
    { testo: 'Amigdala e ipotalamo: ansia, paura, appetito.', parts: ['amy', 'hyp'], val: 'cb1' },
    { testo: 'Pochi CB1 nel tronco encefalico: niente depressione respiratoria letale. Midollo e grigio periacqueduttale: analgesia.', parts: ['bs', 'cord'], val: 'cb1' },
    { testo: 'I CB2 stanno soprattutto sulla microglia e sulle cellule immunitarie, e aumentano nell\'infiammazione.', parts: ['cb2'], val: 'cb2' },
    { testo: 'Il sistema: recettori CB1 e CB2, i due endocannabinoidi (anandamide e 2-AG) e gli enzimi che li fanno e li degradano.', parts: ['comp'], val: 'cb1' },
    { testo: 'THC, CBD e farmaci che agiscono sul sistema.', parts: ['drug'], val: 'cb1' }
  ]
};

/* ---------- ENDOCANNABINOIDI 2: la sinapsi e il segnale retrogrado ---------- */
F.ecbsyn = {
  titolo: 'Il segnale retrogrado degli endocannabinoidi', gruppo: 'Endocannabinoidi', w: 900, h: 620, corso: 'nb',
  didascalia: 'Il neurone postsinaptico, quando si depolarizza o riceve glutammato sugli mGluR5, produce 2-AG dalla membrana. Il 2-AG torna indietro attraverso la fessura, attiva i CB1 del terminale presinaptico e riduce il rilascio del trasmettitore (DSI e DSE). La MAGL del terminale lo degrada; l\'anandamide è fatta da NAPE-PLD e degradata dalla FAAH.',
  svg() {
    let s = arrowDefs;
    s += P('astro', synAstroL() + synAstroR());
    s += P('pre', synPre()) + P('post', synPost()) + P('psd', synPsd());
    s += P('mito', synMito());
    s += P('ves', [[455, 236, 12], [484, 214, 11], [440, 200, 11], [470, 180, 10], [420, 168, 10], [500, 160, 10]].map(([x, y, r]) => synVes(x, y, r, '#e8590c')).join(''));
    s += P('cav', synCav());
    s += P('nt', [[440, 266], [460, 278], [480, 266], [500, 280]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.2" fill="#e8590c"/>`).join(''));
    s += P('cb1', gpcrAt(392, 236, '#d0bfff'));
    s += P('gi', `<ellipse cx="392" cy="214" rx="17" ry="9" fill="#ffc9de" stroke="#a61e4d"/>${T(392, 218, 'Gi/o', 'middle', 'hn')}<path d="M376 220L360 240" stroke="#a61e4d" stroke-width="1.6" marker-end="url(#tvT)"/>`);
    s += P('magl', `<ellipse cx="540" cy="130" rx="26" ry="10" fill="#fff3bf" stroke="#a69400"/>`) + LT('magl', 540, 130, 'MAGL', 'middle', 'sm');
    s += P('nmda', rcp(470, 'i', '#4dabf7'));
    s += P('mglu', rcp(540, 'm', '#b197fc') + `<ellipse cx="540" cy="334" rx="17" ry="9" fill="#ffc9de" stroke="#a61e4d"/>${T(540, 337.5, 'Gq', 'middle', 'hn')}`);
    s += P('ca', [[470, 324], [480, 338], [462, 342]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#74c0fc" stroke="#1864ab"/>`).join(''));
    s += P('plc', `<ellipse cx="540" cy="370" rx="22" ry="9" fill="#fff3bf" stroke="#a69400"/>`) + LT('plc', 540, 370, 'PLCβ', 'middle', 'sm');
    s += P('dagl', `<ellipse cx="440" cy="372" rx="30" ry="10" fill="#fff3bf" stroke="#a69400"/>`) + LT('dagl', 440, 372, 'DAGL-α', 'middle', 'sm');
    s += `<path d="M518 370H474M466 346L452 360" stroke="#555" stroke-width="1.3" fill="none" marker-end="url(#tvA)"/>`;
    s += P('ag', `<path d="M430 360C420 330 404 300 396 266" stroke="#f08c00" stroke-width="2" stroke-dasharray="5 3" fill="none" marker-end="url(#tvA)"/>${[[426, 344], [414, 318], [404, 290], [398, 270]].map(([x, y]) => `<path d="M${x} ${y - 4}l4 4l-4 4l-4 -4z" fill="#ffd43b" stroke="#a66f00"/>`).join('')}`);
    s += P('nape', `<ellipse cx="320" cy="340" rx="34" ry="10" fill="#fff3bf" stroke="#a69400"/>`) + LT('nape', 320, 340, 'NAPE-PLD', 'middle', 'sm');
    s += P('faah', `<ellipse cx="340" cy="384" rx="24" ry="9" fill="#fff3bf" stroke="#a69400"/>`) + LT('faah', 340, 384, 'FAAH', 'middle', 'sm');
    s += P('aea', [[290, 360], [302, 368]].map(([x, y]) => `<path d="M${x} ${y - 4}l4 4l-4 4l-4 -4z" fill="#ffa8a8" stroke="#c92a2a"/>`).join(''));
    s += P('acb1', `<rect x="640" y="262" width="22" height="9" rx="3" fill="#d0bfff" stroke="#333" stroke-width=".6"/>`);
    s += L('cb1', 378, 246, 246, 232, 'CB1', 'end') + L('cav', 354, 254, 300, 280, 'CaV2.1/2.2', 'end') + L('mito', 296, 206, 246, 196, 'Mitocondrio', 'end');
    s += L('ag', 404, 290, 250, 310, '2-AG (retrogrado)', 'end') + L('aea', 290, 360, 240, 382, 'Anandamide', 'end');
    s += L('ves', 500, 160, 644, 150, 'Vescicole di glutammato', 'start') + L('pre', 474, 50, 524, 40, 'Terminale presinaptico', 'start');
    s += L('nmda', 476, 312, 504, 446, 'NMDA (Ca²⁺)', 'start') + L('mglu', 552, 316, 560, 470, 'mGluR5', 'start') + L('psd', 526, 294, 612, 378, 'Densità postsinaptica', 'start');
    s += L('acb1', 662, 266, 700, 262, 'CB1 astrocitario', 'start') + L('post', 470, 560, 520, 590, 'Spina e dendrite', 'start') + LT('astro', 120, 282, 'Astrocita', 'middle', 'sm');
    s += P('dsi', `<rect x="20" y="440" width="220" height="170" rx="10" fill="#fffdf8" stroke="#ccc"/>${T(32, 460, 'DSI / DSE (schema)', 'start', 'dn')}<path d="M40 476V586H228" stroke="#555" fill="none"/>${Array.from({ length: 20 }, (_, i) => { const t = i * 9, d = i < 6 ? 1 : 1 - .75 * Math.exp(-(i - 6) / 4); return `<circle cx="${48 + t}" cy="${(586 - 80 * d).toFixed(1)}" r="2.6" fill="#1971c2"/>`; }).join('')}<path d="M100 478V496" stroke="#c2255c" stroke-width="1.6" marker-end="url(#tvA)"/>${T(106, 484, 'depolarizzazione', 'start', 'sm')}${T(134, 602, 'tempo (decine di s)', 'middle', 'sm')}`);
    s += P('drug', `<rect x="650" y="440" width="240" height="170" rx="10" fill="#fffdf8" stroke="#ccc"/>${T(664, 462, 'Farmaci', 'start', 'dn')}${['THC: agonista parziale CB1', 'Rimonabant: agonista inverso', 'Inibitori di FAAH e MAGL', '(in studio: dolore, ansia)', 'Anandamide attiva anche TRPV1'].map((t, i) => T(664, 486 + i * 18, t, 'start', 'sm')).join('')}`);
    s += `<path id="eb-r" d="M440 372C420 330 404 300 396 262" fill="none" stroke="none"/><path id="eb-d" d="M396 262L450 200L540 130" fill="none" stroke="none"/>`;
    return s;
  },
  parts: {
    pre: ['Terminale presinaptico', 'In molte sinapsi (glutammatergiche e GABAergiche CCK) porta i recettori CB1 vicino alla zona attiva.'],
    post: ['Neurone postsinaptico', 'Produce gli endocannabinoidi quando è attivo: decide lui quanto trasmettitore ricevere.'],
    psd: ['Densità postsinaptica', 'Qui mGluR5, Homer e DAGL-α sono tenuti vicini: un complesso che produce 2-AG.'],
    astro: ['Astrocita', 'Anche gli astrociti hanno CB1: attivati liberano glutammato (gliotrasmissione).'],
    mito: ['Mitocondrio', 'Esistono anche CB1 sulla membrana mitocondriale, che riducono la respirazione (effetti sulla memoria).'],
    ves: ['Vescicole', 'Contengono glutammato (o GABA nelle sinapsi inibitorie).'],
    cav: ['Canali CaV2.1/2.2', 'Bersaglio delle subunità βγ della proteina Gi/o attivata da CB1: si aprono meno e il rilascio cala.'],
    nt: ['Glutammato', 'Attiva NMDA e mGluR5 sul neurone postsinaptico.'],
    cb1: ['Recettore CB1', 'GPCR accoppiato a Gi/o: riduce cAMP, chiude i canali Ca²⁺ presinaptici e apre canali K⁺. Risultato: meno trasmettitore rilasciato.'],
    gi: ['Proteina Gi/o', 'Le subunità βγ inibiscono i canali CaV2 (barra a T), l\'α inibisce l\'adenilato ciclasi.'],
    magl: ['MAGL (monoacilglicerolo lipasi)', 'Nel terminale presinaptico idrolizza il 2-AG in acido arachidonico e glicerolo: chiude il segnale. Una parte del 2-AG è degradata anche da ABHD6 e COX-2.'],
    nmda: ['Recettore NMDA', 'Il Ca²⁺ che entra (anche dai canali Ca²⁺ voltaggio-dipendenti) attiva la DAGL-α.'],
    mglu: ['mGluR5', 'Recettore metabotropico del glutammato (Gq): attiva la PLCβ che forma il DAG.'],
    ca: ['Ca²⁺', 'La depolarizzazione del neurone postsinaptico fa salire il Ca²⁺: basta questo per produrre endocannabinoidi (DSI/DSE).'],
    plc: ['PLCβ', 'Fosfolipasi C: PIP₂ → DAG + IP₃.'],
    dagl: ['DAGL-α', 'Diacilglicerolo lipasi α: trasforma il DAG in 2-arachidonoilglicerolo (2-AG). Senza DAGL-α spariscono DSI e DSE.'],
    ag: ['2-AG', '2-arachidonoilglicerolo: l\'endocannabinoide più abbondante, agonista pieno di CB1. È un lipide: attraversa la fessura all\'indietro, forse aiutato da proteine di trasporto.'],
    nape: ['NAPE-PLD', 'Produce l\'anandamide dai fosfolipidi N-acilati della membrana.'],
    faah: ['FAAH', 'Idrolasi delle ammidi degli acidi grassi: degrada l\'anandamide nel neurone postsinaptico. Bersaglio di inibitori in studio per ansia e dolore.'],
    aea: ['Anandamide (AEA)', 'Dal sanscrito «ananda», beatitudine. Agonista parziale di CB1, attiva anche TRPV1. Regola soprattutto il tono di fondo del sistema.'],
    acb1: ['CB1 degli astrociti', 'Aumentano il Ca²⁺ dell\'astrocita e fanno liberare glutammato: potenziamento a distanza.'],
    dsi: ['DSI e DSE', 'Soppressione dell\'inibizione (o dell\'eccitazione) indotta da depolarizzazione: dopo una breve depolarizzazione del neurone postsinaptico le correnti sinaptiche calano per decine di secondi (Wilson e Nicoll, 2001). Schema qualitativo, non dati reali.'],
    drug: ['Farmaci', 'Agire sugli enzimi (FAAH, MAGL) aumenta gli endocannabinoidi solo dove vengono prodotti, con meno effetti collaterali del THC.']
  },
  passi: [
    { testo: 'Il terminale presinaptico libera glutammato, che attiva NMDA e mGluR5 sul neurone postsinaptico.', parts: ['ves', 'nt', 'nmda', 'mglu'] },
    { testo: 'Entra Ca²⁺ e mGluR5, tramite Gq, attiva la PLCβ, che forma DAG dalla membrana.', parts: ['ca', 'mglu', 'plc'] },
    { testo: 'La DAGL-α trasforma il DAG in 2-AG: l\'endocannabinoide nasce «su richiesta», non sta nelle vescicole.', parts: ['dagl', 'ag'] },
    { testo: 'Il 2-AG va all\'indietro, dal neurone postsinaptico al terminale presinaptico: è un segnale retrogrado.', parts: ['ag'], pulse: ['eb-r'] },
    { testo: 'Il 2-AG attiva CB1; la proteina Gi/o chiude i canali Ca²⁺ e il terminale libera meno trasmettitore.', parts: ['cb1', 'gi', 'cav'] },
    { testo: 'Effetto misurabile: dopo una depolarizzazione le correnti sinaptiche calano per decine di secondi (DSI nelle sinapsi inibitorie, DSE nelle eccitatorie).', parts: ['dsi'] },
    { testo: 'Il segnale si spegne: la MAGL del terminale scinde il 2-AG in acido arachidonico e glicerolo.', parts: ['magl'], pulse: ['eb-d'] },
    { testo: 'L\'anandamide segue un\'altra via: è prodotta dalla NAPE-PLD e degradata dalla FAAH nel neurone postsinaptico; attiva anche TRPV1.', parts: ['nape', 'faah', 'aea'] },
    { testo: 'Anche gli astrociti hanno CB1: rispondono liberando glutammato.', parts: ['acb1', 'astro'] },
    { testo: 'Farmaci: THC e rimonabant sul recettore; inibitori di FAAH e MAGL per aumentare gli endocannabinoidi dove servono.', parts: ['drug'] }
  ]
};

/* =====================================================================
   CELLULE GLIALI
   ===================================================================== */
const GL = { ast: '#9c6ac4', astf: 'url(#gAst)', oli: '#d9822b', olif: '#ffe1b8', mic: '#c92a2a', micf: '#ffc9c9', opc: '#2b8a3e', opcf: '#d3f9d8', ves: '#ffe3e3', veso: '#c92a2a' };
const branchy = (x, y, ang, len, w, col) => { const a = ang * Math.PI / 180, ex = x + len * Math.cos(a), ey = y + len * Math.sin(a), mx = x + len * .55 * Math.cos(a), my = y + len * .55 * Math.sin(a), b1 = a + .6, b2 = a - .55;
  return dendr([[x, y, ex, ey, w, .8], [mx, my, mx + len * .45 * Math.cos(b1), my + len * .45 * Math.sin(b1), w * .45, .6], [mx, my, mx + len * .4 * Math.cos(b2), my + len * .4 * Math.sin(b2), w * .4, .6]], col); };
const rbc = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="11" ry="6" fill="#e03131" stroke="#a51111" stroke-width=".8"/><ellipse cx="${x}" cy="${y}" rx="5" ry="2.4" fill="#c92a2a" opacity=".6"/>`;
const capV = (x0, x1, y0, y1) => `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="${GL.ves}" stroke="${GL.veso}" stroke-width="2"/>${Array.from({ length: Math.floor((y1 - y0) / 70) }, (_, i) => rbc((x0 + x1) / 2 + (i % 2 ? 8 : -8), y0 + 34 + i * 70)).join('')}`;
const selCtl = (ctl, svg, G, aria, onSet) => {
  ctl.innerHTML = `<div class="row" role="group" aria-label="${aria}">${G.map(([k, t]) => `<button class="btn sm" type="button" data-g="${k}" aria-pressed="false">${t}</button>`).join('')}</div>`;
  const set = v => { const k = G.some(g => g[0] === v) ? v : G[0][0];
    ctl.querySelectorAll('[data-g]').forEach(b => { const on = b.dataset.g === k; b.setAttribute('aria-pressed', on); b.classList.toggle('pri', on); });
    svg.querySelectorAll('[data-gx]').forEach(g => { g.style.display = g.dataset.gx.split(' ').includes(k) ? '' : 'none'; }); if (onSet) onSet(k); };
  ctl.querySelectorAll('[data-g]').forEach(b => { b.onclick = () => set(b.dataset.g); }); set(G[0][0]); return set;
};

/* ---------- GLIA 1: panoramica ---------- */
F.glia = {
  titolo: 'Le cellule gliali: chi sono e dove stanno', gruppo: 'Glia', w: 900, h: 600, corso: 'nb',
  didascalia: 'Un pezzo di tessuto nervoso centrale. Gli astrociti avvolgono le sinapsi e appoggiano i piedi terminali sui capillari; gli oligodendrociti formano la mielina su più assoni; la microglia sorveglia con prolungamenti sottili; i precursori degli oligodendrociti (cellule NG2) restano anche nell\'adulto; le cellule ependimali rivestono i ventricoli. Nel riquadro la glia del sistema nervoso periferico.',
  svg() {
    let s = arrowDefs + synDefs;
    s += P('cap', capV(60, 120, 20, 600) + [150, 470].map(y => `<ellipse cx="63" cy="${y}" rx="4" ry="12" fill="#ffa8a8" stroke="#c92a2a" stroke-width=".8"/>`).join(''));
    s += P('neu', dendr([[456, 280, 420, 220, 7, 2], [420, 220, 376, 212, 2.5, 1], [446, 290, 392, 300, 6, 1.4], [470, 282, 500, 230, 5, 1.2], [450, 316, 424, 360, 5, 1.2]], '#3f7fb6') + soma(462, 300, 22, 'url(#gPre)', SY.preo) + `<path d="M480 318C520 336 560 340 600 340H880" stroke="${SY.preo}" stroke-width="3" fill="none"/><path d="M372 30V198" stroke="#3f7fb6" stroke-width="2"/><circle cx="372" cy="204" r="8" fill="url(#gPre)" stroke="${SY.preo}"/>`);
    s += P('myel', [540, 640, 740].map(x => `<rect x="${x}" y="332" width="84" height="16" rx="8" fill="#fff3bf" stroke="#a69400"/>`).join('') + `<path d="M520 120H880" stroke="${SY.preo}" stroke-width="3"/>` + [560, 680, 800].map(x => `<rect x="${x - 40}" y="112" width="80" height="16" rx="8" fill="#fff3bf" stroke="#a69400"/>`).join(''));
    s += P('oli', dendr([[680, 220, 582, 334, 4, 1.6], [680, 220, 682, 334, 4, 1.6], [684, 220, 780, 334, 4, 1.6], [676, 206, 560, 128, 4, 1.6], [680, 204, 680, 128, 4, 1.6], [686, 206, 800, 128, 4, 1.6]], GL.oli) + soma(680, 216, 13, GL.olif, GL.oli));
    s += P('ast', branchy(260, 260, -150, 80, 7, GL.ast) + branchy(260, 260, -22, 112, 7, GL.ast) + branchy(260, 260, 60, 80, 6, GL.ast) + branchy(260, 260, 120, 76, 6, GL.ast) + branchy(260, 260, -70, 80, 6, GL.ast) + dendr([[248, 262, 126, 312, 8, 6]], GL.ast) + soma(260, 260, 16, GL.astf, GL.ast));
    s += P('foot', `<path d="M120 270C136 270 142 290 134 320C142 350 136 370 120 372Z" fill="#e3cdf2" stroke="${GL.ast}" stroke-width="1.4"/>`);
    s += P('syn', `<path d="M352 196C356 182 388 180 392 196C396 214 386 224 372 224C356 224 348 212 352 196Z" fill="none" stroke="${GL.ast}" stroke-width="3" stroke-dasharray="14 6"/>`);
    s += P('mic', [[-160, 56], [-100, 60], [-30, 56], [30, 54], [80, 50], [150, 52], [210, 50]].map(([a, l]) => branchy(360, 450, a, l, 3, GL.mic)).join('') + `<ellipse cx="360" cy="450" rx="11" ry="7" fill="${GL.micf}" stroke="${GL.mic}" stroke-width="1.4"/><ellipse cx="360" cy="450" rx="6" ry="4" fill="#e599a3"/>`);
    s += P('opc', [[-120, 46], [-60, 44], [10, 46], [80, 40], [150, 44], [220, 42]].map(([a, l]) => branchy(580, 440, a, l, 3, GL.opc)).join('') + `<circle cx="580" cy="440" r="9" fill="${GL.opcf}" stroke="${GL.opc}" stroke-width="1.4"/>`);
    s += P('epen', Array.from({ length: 16 }, (_, i) => { const x = 140 + i * 46; return `<rect x="${x}" y="520" width="44" height="40" rx="4" fill="#e7f5ff" stroke="#1c7ed6"/><ellipse cx="${x + 22}" cy="538" rx="8" ry="6" fill="#a5d8ff"/>${[8, 18, 28, 38].map(d => `<path d="M${x + d} 560q3 10 -2 18" stroke="#1c7ed6" stroke-width="1" fill="none"/>`).join('')}`; }).join('') + `<rect x="130" y="580" width="770" height="20" fill="#e3fafc"/>`);
    s += T(880, 594, 'Ventricolo (liquor)', 'end', 'side');
    s += P('pns', `<rect x="744" y="390" width="150" height="122" rx="10" fill="#fffdf8" stroke="#ccc"/><path d="M752 430H886" stroke="${SY.preo}" stroke-width="3"/><path d="M770 430C770 414 866 414 866 430C866 446 770 446 770 430Z" fill="#fff3bf" stroke="#a69400"/><ellipse cx="818" cy="418" rx="12" ry="5" fill="#d0bfff" stroke="#5f3dc4"/>${T(754, 408, 'Glia periferica', 'start', 'tt')}${['Schwann: mielina', 'su un solo segmento.', 'Satelliti: avvolgono', 'i neuroni dei gangli.'].map((t, i) => T(754, 460 + i * 14, t, 'start', 'sm')).join('')}`);
    s += L('cap', 90, 60, 150, 50, 'Capillare', 'start') + L('foot', 130, 330, 140, 470, 'Piede terminale\n(barriera emato-encefalica)', 'start');
    s += L('ast', 250, 250, 200, 150, 'Astrocita', 'end') + L('syn', 392, 196, 420, 170, 'Sinapsi tripartita', 'start');
    s += L('neu', 476, 296, 520, 270, 'Neurone', 'start') + L('oli', 692, 210, 740, 190, 'Oligodendrocita', 'start');
    s += L('myel', 600, 348, 640, 376, 'Mielina (internodi)', 'start') + L('mic', 368, 452, 440, 494, 'Microglia', 'start');
    s += L('opc', 588, 444, 624, 486, 'Cellula NG2\n(precursore)', 'start') + LT('epen', 470, 510, 'Cellule ependimali (ciglia)', 'middle', 'sm');
    return s;
  },
  parts: {
    cap: ['Capillare', 'Endotelio unito da giunzioni strette: insieme ai periciti e ai piedi degli astrociti forma la barriera emato-encefalica.'],
    neu: ['Neurone', 'Le cellule non neuronali del cervello sono circa quante i neuroni (circa 85 miliardi ciascuno), non dieci volte tante come si diceva.'],
    ast: ['Astrocita', 'La glia più numerosa nella sostanza grigia: forma a stella, marcatori GFAP, S100β, ALDH1L1. Ogni astrocita ha un suo territorio che non si sovrappone a quello dei vicini.'],
    foot: ['Piede terminale', 'Gli astrociti coprono quasi tutta la superficie dei capillari: regolano la barriera, l\'acqua (AQP4) e il flusso del sangue.'],
    syn: ['Sinapsi tripartita', 'Presinapsi, postsinapsi e processo astrocitario: l\'astrocita ricapta i trasmettitori e ne libera di suoi.'],
    oli: ['Oligodendrocita', 'Nel sistema nervoso centrale: ogni cellula mielinizza segmenti di molti assoni (fino a circa 50). Marcatori Olig2, MBP, PLP.'],
    myel: ['Mielina', 'Strati di membrana compatti che isolano l\'assone e permettono la conduzione saltatoria.'],
    mic: ['Microglia', 'I macrofagi residenti del cervello (5–12% delle cellule gliali). Nascono dal sacco vitellino all\'inizio dello sviluppo e si rinnovano da sole; dipendono da CSF1R.'],
    opc: ['Precursori degli oligodendrociti (NG2)', 'Cellule NG2/PDGFRα sparse in tutto il cervello adulto: producono nuovi oligodendrociti (mielinizzazione adattativa, riparazione) e ricevono anche sinapsi dai neuroni.'],
    epen: ['Cellule ependimali', 'Epitelio cubico ciliato che riveste ventricoli e canale centrale: le ciglia muovono il liquor. Nei plessi corioidei cellule simili producono il liquor.'],
    pns: ['Glia del sistema nervoso periferico', 'Cellule di Schwann mielinizzanti (una per internodo) e non mielinizzanti (fasci di Remak delle fibre C); cellule satelliti attorno ai neuroni dei gangli; glia enterica.']
  },
  passi: [
    { testo: 'Nel tessuto nervoso, attorno a ogni neurone, ci sono diversi tipi di cellule gliali. Sono circa quante i neuroni.', parts: ['neu', 'ast', 'oli', 'mic', 'opc'] },
    { testo: 'Gli astrociti: forma a stella, prolungamenti che avvolgono migliaia di sinapsi (sinapsi tripartita).', parts: ['ast', 'syn'] },
    { testo: 'Gli stessi astrociti appoggiano i piedi terminali sui capillari: partecipano alla barriera emato-encefalica.', parts: ['foot', 'cap'] },
    { testo: 'Gli oligodendrociti avvolgono di mielina segmenti di più assoni.', parts: ['oli', 'myel'] },
    { testo: 'La microglia sorveglia il tessuto con prolungamenti sempre in movimento ed è il sistema immunitario del cervello.', parts: ['mic'] },
    { testo: 'I precursori degli oligodendrociti (NG2) restano nell\'adulto e possono formare nuova mielina.', parts: ['opc'] },
    { testo: 'Le cellule ependimali rivestono i ventricoli e muovono il liquor con le ciglia.', parts: ['epen'] },
    { testo: 'Nel sistema periferico: cellule di Schwann (mielina, un segmento ciascuna) e cellule satelliti dei gangli.', parts: ['pns'] }
  ]
};

/* ---------- GLIA 2: le funzioni dell'astrocita ---------- */
F.astrocita = {
  titolo: 'L\'astrocita: vasi, potassio, sinapsi ed energia', gruppo: 'Glia', w: 900, h: 620, corso: 'nb',
  didascalia: 'Un astrocita tra un capillare (a sinistra) e due sinapsi (a destra). I piedi terminali con acquaporina 4 e Kir4.1 stanno sul vaso; i processi perisinaptici ricaptano il glutammato e il K⁺ e liberano gliotrasmettitori; le giunzioni comunicanti uniscono gli astrociti in una rete; il glicogeno diventa lattato per i neuroni.',
  svg() {
    let s = arrowDefs + synDefs;
    s += P('vessel', capV(40, 110, 0, 620));
    s += P('tj', [70, 250, 330, 520].map(y => `<rect x="104" y="${y}" width="6" height="12" fill="#5c1a1a"/>`).join(''));
    s += P('peri', `<path d="M112 480C128 486 132 520 128 552C126 560 116 562 112 556Z" fill="#b2f2bb" stroke="#2b8a3e"/>`);
    s += `<path d="M114 0V620" stroke="#adb5bd" stroke-dasharray="5 4"/>`;
    s += P('ast', dendr([[400, 312, 150, 186, 12, 7], [400, 330, 150, 420, 12, 7], [420, 310, 640, 190, 9, 3], [420, 330, 640, 430, 9, 3], [410, 340, 420, 470, 7, 3], [396, 300, 380, 200, 6, 1], [380, 250, 340, 220, 2.5, .8], [520, 260, 540, 220, 3, .8], [520, 380, 560, 400, 3, .8], [270, 240, 260, 200, 3, .8], [270, 386, 250, 430, 3, .8]], '#b48ad4') + soma(400, 320, 26, GL.astf, GL.ast));
    s += P('foot', `<path d="M114 140C140 136 156 160 150 186C156 210 140 232 114 232Z" fill="#e3cdf2" stroke="${GL.ast}" stroke-width="1.4"/><path d="M114 378C140 374 156 396 150 420C156 446 140 466 114 466Z" fill="#e3cdf2" stroke="${GL.ast}" stroke-width="1.4"/>`);
    s += P('aqp', [150, 166, 182, 390, 406].map(y => `<rect x="115" y="${y}" width="6" height="6" fill="#4dabf7" stroke="#1864ab" stroke-width=".6"/>`).join(''));
    s += P('kir', [200, 216, 424, 440].map(y => `<rect x="115" y="${y}" width="6" height="8" fill="#69db7c" stroke="#2b8a3e" stroke-width=".6"/>`).join(''));
    /* dendrite e sinapsi */
    s += P('dend', `<path d="M786 40V600H816V40Z" fill="url(#gPost)" stroke="${SY.posto}" stroke-width="1.6"/><path d="M786 190H760M786 450H760" stroke="${SY.posto}" stroke-width="6"/><ellipse cx="748" cy="190" rx="16" ry="20" fill="url(#gPost)" stroke="${SY.posto}" stroke-width="1.6"/><ellipse cx="748" cy="450" rx="16" ry="20" fill="url(#gPost)" stroke="${SY.posto}" stroke-width="1.6"/>`);
    s += P('pre', `<path d="M600 40C640 80 680 110 690 124M712 290V388" stroke="${SY.preo}" stroke-width="2.4" fill="none"/>${[[700, 152], [700, 412]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="26" fill="url(#gPre)" stroke="${SY.preo}" stroke-width="1.6"/>${[[-8, -6], [6, -10], [-4, 8], [9, 5]].map(([a, b]) => `<circle cx="${x + a}" cy="${y + b}" r="5" fill="#fff" stroke="#868e96"/>`).join('')}`).join('')}`);
    s += P('wrap', `<path d="M640 190C650 140 668 118 690 112M640 190C650 230 690 236 724 222M640 430C650 380 668 378 690 372M640 430C650 470 690 496 724 482" stroke="#b48ad4" stroke-width="5" fill="none" stroke-linecap="round"/>`);
    s += P('eaat', [[652, 152], [664, 226], [652, 412], [664, 486]].map(([x, y]) => `<rect x="${x - 5}" y="${y - 5}" width="10" height="10" rx="2" fill="#63e6be" stroke="#087f5b"/>`).join(''));
    s += P('kion', [[714, 196], [724, 172], [700, 206]].map(([x, y]) => ion(x, y, 'K⁺', '#ffd43b')).join(''));
    s += P('dser', [[700, 470], [712, 458], [724, 470], [690, 458]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.4" fill="#f59f00" stroke="#a66f00"/>`).join(''));
    s += P('gj', `<rect x="412" y="466" width="18" height="12" rx="2" fill="#ffd43b" stroke="#a69400"/><path d="M420 478L430 560" stroke="#b48ad4" stroke-width="7"/><circle cx="432" cy="580" r="18" fill="url(#gAst)" stroke="${GL.ast}"/>`);
    s += P('glyc', [[372, 300], [380, 344], [424, 334], [432, 304], [366, 322], [412, 350]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#7048e8"/>`).join(''));
    s += P('lact', `<path d="M560 330H780" stroke="#f08c00" stroke-width="2" marker-end="url(#tvA)"/>`) + LT('lact', 620, 346, 'Lattato (MCT4 → MCT2)', 'middle', 'sm');
    s += P('ca', `<path d="M360 270A56 56 0 0 0 360 370M346 256A76 76 0 0 0 346 384" stroke="#1c7ed6" stroke-width="1.6" fill="none" stroke-dasharray="4 3"/>`);
    s += P('kpath', `<path d="M690 196C640 230 560 250 470 290C380 300 260 230 150 200L118 200" stroke="#f08c00" stroke-width="1.6" stroke-dasharray="6 4" fill="none" marker-end="url(#tvA)"/>`);
    s += P('nvc', `<path d="M140 450C128 470 120 476 114 478" stroke="#c2255c" stroke-width="1.8" fill="none" marker-end="url(#tvA)"/>`);
    s += `<path id="as-k" d="M700 200C640 230 560 250 470 290C380 300 260 230 150 200L100 200" fill="none" stroke="none"/><path id="as-l" d="M560 330H780" fill="none" stroke="none"/>`;
    s += L('vessel', 75, 30, 150, 30, 'Capillare', 'start') + L('tj', 108, 76, 160, 76, 'Giunzioni strette (endotelio)', 'start');
    s += L('aqp', 121, 168, 200, 128, 'Acquaporina 4', 'start') + L('kir', 121, 220, 196, 260, 'Kir4.1', 'start');
    s += L('foot', 146, 440, 176, 380, 'Piede terminale', 'start') + L('peri', 128, 520, 176, 520, 'Pericita', 'start') + L('nvc', 132, 462, 176, 586, 'PGE₂, EET:\nil vaso si dilata', 'start');
    s += L('ast', 376, 312, 330, 268, 'Astrocita', 'end') + L('glyc', 424, 334, 470, 384, 'Glicogeno', 'start') + L('ca', 346, 384, 330, 420, 'Onda di Ca²⁺ (IP₃)', 'end');
    s += L('gj', 430, 472, 470, 506, 'Giunzioni comunicanti\n(Cx43, Cx30)', 'start');
    s += L('eaat', 652, 148, 600, 108, 'EAAT1/2', 'end') + L('wrap', 650, 236, 624, 270, 'Processo perisinaptico', 'start') + L('kion', 724, 172, 740, 120, 'K⁺', 'middle');
    s += L('dser', 690, 458, 620, 540, 'D-serina, ATP, glutammato\n(gliotrasmettitori)', 'end') + L('pre', 600, 40, 560, 30, 'Terminale', 'end') + L('dend', 800, 560, 760, 590, 'Dendrite', 'end');
    return s;
  },
  parts: {
    vessel: ['Capillare', 'Il sangue porta glucosio e ossigeno; la barriera emato-encefalica controlla cosa entra.'],
    tj: ['Giunzioni strette', 'Claudina-5 e occludina sigillano le cellule endoteliali: sono il cuore della barriera. Gli astrociti ne favoriscono la formazione.'],
    peri: ['Pericita', 'Cellula contrattile sulla parete del capillare: regola il diametro e la barriera.'],
    foot: ['Piede terminale', 'Copre quasi tutta la superficie dei capillari; tenuto in posizione dal complesso della distroglicano.'],
    aqp: ['Acquaporina 4', 'Canale per l\'acqua concentrato nei piedi terminali in schiere ordinate. Gli anticorpi anti-AQP4 causano la neuromielite ottica. Partecipa al sistema glinfatico di pulizia durante il sonno.'],
    kir: ['Kir4.1', 'Canale K⁺ a rettificazione entrante: tiene la membrana dell\'astrocita vicina al potenziale del K⁺ e lascia uscire il K⁺ verso il vaso.'],
    ast: ['Astrocita', 'Un astrocita umano copre fino a circa 2 milioni di sinapsi, molte più che nel topo.'],
    glyc: ['Glicogeno', 'Nel cervello il glicogeno sta quasi solo negli astrociti: una riserva da usare quando l\'attività aumenta.'],
    ca: ['Onde di Ca²⁺', 'Gli astrociti non fanno potenziali d\'azione: rispondono ai trasmettitori (recettori Gq) con aumenti di Ca²⁺ dal reticolo (IP₃R2) che si propagano.'],
    gj: ['Giunzioni comunicanti', 'Cx43 e Cx30 uniscono gli astrociti in una rete (sincizio): K⁺, glucosio e lattato si spostano da una cellula all\'altra.'],
    eaat: ['EAAT1 ed EAAT2', 'Trasportatori del glutammato degli astrociti: tolgono quasi tutto il glutammato dalla fessura.'],
    wrap: ['Processo perisinaptico', 'Lamina sottile ricca di trasportatori e recettori che avvolge la sinapsi; si ritrae o si avvicina con l\'attività.'],
    kion: ['K⁺ extracellulare', 'Ogni potenziale d\'azione lascia K⁺ fuori dalla cellula; se si accumula i neuroni si depolarizzano troppo.'],
    kpath: ['Tamponamento spaziale del K⁺', 'Il K⁺ entra dove è in eccesso (vicino alle sinapsi), viaggia nella rete degli astrociti ed esce dai piedi terminali verso il sangue («siphoning»).'],
    dser: ['Gliotrasmettitori', 'D-serina (coagonista dei recettori NMDA), ATP (che diventa adenosina) e glutammato: l\'astrocita modula le sinapsi.'],
    lact: ['Navetta del lattato', 'Glucosio → glicolisi → lattato, che esce con MCT4 ed entra nel neurone con MCT2 (vedi lo schema animato della navetta del lattato).'],
    nvc: ['Accoppiamento neurovascolare', 'Il Ca²⁺ nei piedi terminali fa produrre prostaglandina E₂ ed EET che rilassano i vasi: più attività, più sangue. È la base del segnale BOLD della risonanza funzionale.'],
    pre: ['Terminale presinaptico', 'Libera glutammato e, con l\'attività, K⁺.'],
    dend: ['Dendrite', 'Riceve le sinapsi e, dagli astrociti, lattato e D-serina.']
  },
  passi: [
    { testo: 'Un astrocita sta tra i vasi e le sinapsi: un solo astrocita umano tocca fino a circa 2 milioni di sinapsi.', parts: ['ast', 'vessel', 'dend'] },
    { testo: 'I piedi terminali coprono il capillare; le giunzioni strette dell\'endotelio e i periciti completano la barriera emato-encefalica.', parts: ['foot', 'tj', 'peri'] },
    { testo: 'L\'acquaporina 4 dei piedi terminali regola l\'acqua del cervello; Kir4.1 lascia uscire il K⁺.', parts: ['aqp', 'kir'] },
    { testo: 'Tamponamento del K⁺: il K⁺ lasciato dai neuroni entra nell\'astrocita vicino alle sinapsi ed esce dai piedi terminali.', parts: ['kion', 'kpath', 'kir'], pulse: ['as-k'] },
    { testo: 'I processi perisinaptici ricaptano il glutammato con EAAT1 ed EAAT2.', parts: ['wrap', 'eaat'] },
    { testo: 'Gli astrociti rispondono con onde di Ca²⁺ e liberano gliotrasmettitori: D-serina, ATP, glutammato.', parts: ['ca', 'dser'] },
    { testo: 'Le giunzioni comunicanti (Cx43, Cx30) uniscono gli astrociti in una rete.', parts: ['gj'] },
    { testo: 'Energia: il glicogeno degli astrociti diventa lattato, che passa ai neuroni.', parts: ['glyc', 'lact'], pulse: ['as-l'] },
    { testo: 'Accoppiamento neurovascolare: l\'astrocita attivo fa dilatare il vaso e arriva più sangue.', parts: ['nvc', 'foot', 'peri'] }
  ]
};

/* ---------- GLIA 3: recupero dei neurotrasmettitori ---------- */
const RC = {
  glu: ['Glutammato · ciclo glutammato-glutammina', 'EAAT → Gln sintetasi → SN1 → SNAT → PAG → VGLUT'],
  gaba: ['GABA · shunt del GABA', 'GAT3 → GABA-T → Krebs → glutammina → GAD'],
  mono: ['Monoamine · uptake-1 e uptake-2', 'Uptake-1 nel neurone; uptake-2, MAO-B e COMT nella glia'],
  ado: ['ATP e adenosina', 'CD39 e CD73 in fessura; ENT1/2 e ADK nella glia'],
  ach: ['Acetilcolina', 'AChE nella fessura; la colina torna nel neurone con CHT1']
};
F.ricaptazione = {
  titolo: 'Il recupero dei neurotrasmettitori da parte della glia', gruppo: 'Glia', w: 900, h: 620, corso: 'nb',
  didascalia: 'A sinistra la sinapsi, a destra un astrocita che la avvolge. Scegli un trasmettitore: vedi chi lo toglie dalla fessura (neurone, astrocita o un enzima), come l\'astrocita lo trasforma e come i pezzi tornano al neurone.',
  controls(ctl, svg) {
    return selCtl(ctl, svg, [['glu', 'Glutammato'], ['gaba', 'GABA'], ['mono', 'Monoamine'], ['ado', 'ATP e adenosina'], ['ach', 'Acetilcolina']], 'Trasmettitore', k => { svg.querySelector('#rc-t1').textContent = RC[k][0]; svg.querySelector('#rc-t2').textContent = RC[k][1]; });
  },
  svg() {
    let s = arrowDefs + `<g transform="translate(-150 0)">${P('pre', synPre())}${P('post', synPost())}${P('psd', synPsd())}${P('mito', synMito())}${P('ves', [[395, 236], [455, 236], [420, 205], [468, 190], [380, 170]].map(([x, y]) => synVes(x, y, 11, '#adb5bd')).join(''))}</g>`;
    s += P('astro', `<path d="M560 116C700 86 860 106 884 200V520C846 584 650 584 588 524C566 474 566 336 546 304C520 304 490 298 466 288C458 280 458 264 466 258C490 250 522 250 544 244C562 216 544 150 560 116Z" fill="url(#gAst)" stroke="${GL.ast}" stroke-width="1.8"/>${[[620, 180], [840, 160], [860, 470], [620, 500], [760, 540]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.4" fill="#b98bd6"/>`).join('')}<path d="M650 140c40 10 90 -4 150 10M600 540c60 -20 120 0 200 -16" stroke="#caa6e3" stroke-width="1.1" fill="none"/>`);
    s += P('amito', `<ellipse cx="700" cy="330" rx="44" ry="17" fill="url(#gMito)" stroke="#d9480f" stroke-width="1.2"/>${[-3, -2, -1, 0, 1, 2, 3].map(i => `<path d="M${700 + i * 10} ${i % 2 ? 315 : 345}v${i % 2 ? 11 : -11}" stroke="#d9480f" stroke-width="1.4"/>`).join('')}`);
    s += `<g transform="translate(480 22)"><text id="rc-t1" class="tt" x="0" y="14"></text><text id="rc-t2" class="sm" x="0" y="34"></text></g>`;
    s += LT('astro', 800, 568, 'Astrocita', 'middle', 'sm') + L('pre', 324, 50, 374, 40, 'Terminale', 'start') + L('post', 320, 560, 340, 590, 'Spina e dendrite', 'start');
    const tr = (k, x, y, c = '#63e6be', o = '#087f5b') => P(k, `<rect x="${x - 6}" y="${y - 9}" width="12" height="18" rx="3" fill="${c}" stroke="${o}"/>`);
    const en = (k, x, y, rx, t) => P(k, `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="10" fill="#fff3bf" stroke="#a69400"/>`) + LT(k, x, y, t, 'middle', 'sm');
    const dots = (pts, c) => pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.4" fill="${c}" stroke="#333" stroke-width=".4"/>`).join('');
    const A = (d, c = '#555') => `<path d="${d}" stroke="${c}" stroke-width="1.4" fill="none" marker-end="url(#tvA)"/>`;
    const cleft = [[220, 264], [250, 278], [280, 266], [310, 280], [340, 266], [370, 278], [400, 268]];
    /* glutammato */
    let g = P('nt', dots(cleft, '#e8590c'));
    g += tr('eaat', 482, 272) + L('eaat', 486, 264, 520, 232, 'EAAT1/2', 'start');
    g += A('M420 272H472') + A('M496 274C560 270 700 250 750 222');
    g += T(600, 262, '3 Na⁺ e 1 H⁺ entrano, 1 K⁺ esce', 'start', 'sm');
    g += en('gs', 790, 206, 56, 'Glutammina sintetasi') + T(790, 230, 'glutammato + NH₄⁺ + ATP', 'middle', 'sm');
    g += A('M800 238V364') + T(760, 380, 'parte → α-chetoglutarato (GDH)', 'middle', 'sm');
    g += A('M734 204C680 190 620 180 562 174');
    g += tr('sn1', 554, 168, '#ffd8a8', '#d9480f') + L('sn1', 558, 160, 600, 130, 'SN1 (SNAT3): esce la glutammina', 'start');
    g += A('M546 170H452', '#d9480f') + T(500, 162, 'Gln', 'middle', 'sm');
    g += tr('snat', 444, 170, '#ffd8a8', '#d9480f') + L('snat', 440, 162, 420, 96, 'SNAT (sistema A)', 'end');
    g += en('pag', 370, 150, 30, 'PAG') + A('M438 166L402 156') + A('M350 160L310 196');
    g += T(620, 470, 'Il Na⁺ entrato attiva la Na⁺/K⁺-ATPasi:', 'start', 'sm') + T(620, 486, 'serve ATP → glicolisi → lattato al neurone', 'start', 'sm');
    s += `<g data-gx="glu">${g}</g>`;
    /* GABA */
    g = P('nt2', dots(cleft, '#1971c2'));
    g += tr('gat3', 482, 272) + L('gat3', 486, 264, 520, 232, 'GAT3', 'start');
    g += tr('gat1', 434, 222) + L('gat1', 438, 214, 470, 196, 'GAT1 (neurone)', 'start') + A('M420 262L432 236');
    g += A('M420 272H472') + A('M496 274C560 290 620 310 656 324');
    g += LT('amito', 700, 304, 'GABA-T', 'middle', 'sm');
    g += T(760, 372, 'semialdeide succinica → SSADH', 'middle', 'sm') + T(760, 388, '→ succinato → ciclo di Krebs', 'middle', 'sm') + T(760, 404, '→ α-chetoglutarato → glutammato', 'middle', 'sm');
    g += en('gs2', 780, 446, 56, 'Glutammina sintetasi') + A('M836 440C880 400 880 220 760 180C700 165 620 168 562 172');
    g += tr('sn1b', 554, 168, '#ffd8a8', '#d9480f') + tr('snat2', 444, 170, '#ffd8a8', '#d9480f') + A('M546 170H452', '#d9480f') + T(500, 162, 'Gln', 'middle', 'sm');
    g += en('gad', 370, 150, 46, 'PAG → GAD') + A('M438 166L416 156') + A('M350 160L310 196');
    g += T(620, 500, 'Il GABA ricaptato dall\'astrocita non torna come', 'start', 'sm') + T(620, 516, 'GABA: torna come glutammina.', 'start', 'sm');
    s += `<g data-gx="gaba">${g}</g>`;
    /* monoamine */
    g = P('nt3', dots(cleft, '#7048e8'));
    g += tr('dat', 434, 222) + L('dat', 438, 214, 470, 196, 'DAT, NET, SERT (uptake-1)', 'start') + A('M420 262L432 236');
    g += tr('oct', 482, 272, '#a5d8ff', '#1864ab') + L('oct', 486, 264, 520, 232, 'OCT3, PMAT (uptake-2)', 'start');
    g += A('M420 272H472') + A('M496 274C560 290 620 310 656 324') + LT('amito', 700, 304, 'MAO-B', 'middle', 'sm');
    g += en('comt', 790, 262, 30, 'COMT') + A('M740 322L774 274');
    g += T(760, 380, 'dopamina → DOPAC (MAO) → HVA (COMT)', 'middle', 'sm') + T(760, 396, 'noradrenalina → MHPG', 'middle', 'sm') + T(760, 412, 'serotonina → 5-HIAA', 'middle', 'sm');
    g += A('M800 424L850 500', '#868e96');
    g += T(620, 470, 'I metaboliti escono verso liquor e sangue.', 'start', 'sm') + T(620, 494, 'Uptake-2: bassa affinità, alta capacità;', 'start', 'sm') + T(620, 510, 'conta quando l\'uptake-1 è bloccato.', 'start', 'sm');
    s += `<g data-gx="mono">${g}</g>`;
    /* ATP e adenosina */
    g = P('nt4', dots([[200, 266], [214, 280]], '#f59f00') + dots([[372, 268], [392, 280], [412, 268]], '#40c057'));
    g += en('cd39', 252, 272, 24, 'CD39') + en('cd73', 322, 272, 24, 'CD73') + A('M276 272H296');
    g += P('a1', gpcrAt(210, 230, '#d0bfff')) + L('a1', 196, 240, 150, 226, 'A1 (Gi): meno rilascio', 'end');
    g += P('a2a', rcp(410, 'm', '#b197fc')) + L('a2a', 416, 312, 424, 350, 'A2A (Gs)', 'start');
    g += tr('ent', 482, 272, '#ffe066', '#a69400') + L('ent', 486, 264, 520, 232, 'ENT1/2', 'start') + A('M420 272H472');
    g += A('M496 274C560 270 680 260 730 252') + en('adk', 790, 240, 60, 'Adenosina chinasi') + T(790, 266, 'adenosina + ATP → AMP', 'middle', 'sm');
    g += T(620, 470, 'Adenosina chinasi alta = poca adenosina:', 'start', 'sm') + T(620, 486, 'favorisce le crisi epilettiche.', 'start', 'sm') + T(620, 510, 'La caffeina blocca A1 e A2A.', 'start', 'sm');
    s += `<g data-gx="ado">${g}</g>`;
    /* acetilcolina */
    g = P('nt5', dots([[214, 266], [234, 280], [400, 270]], '#2f9e44'));
    g += en('ache', 290, 272, 30, 'AChE') + en('ache', 364, 272, 30, 'AChE');
    g += tr('cht', 434, 222, '#63e6be', '#087f5b') + L('cht', 438, 214, 470, 196, 'CHT1: la colina torna', 'start') + A('M400 270L430 236');
    g += ['La glia qui ha un ruolo minore:', 'l\'acetilcolina è scissa nella fessura', 'e la colina è ricaptata dal neurone.', 'Gli astrociti hanno però recettori', 'nicotinici α7 e muscarinici.'].map((t, i) => T(620, 300 + i * 18, t, 'start', 'sm')).join('');
    s += `<g data-gx="ach">${g}</g>`;
    return s;
  },
  parts: {
    pre: ['Terminale presinaptico', 'Ricapta una parte del suo trasmettitore e riceve dall\'astrocita la glutammina per rifarlo.'],
    post: ['Neurone postsinaptico', 'Porta i recettori; non ricapta quasi nulla.'], psd: ['Densità postsinaptica', 'Recettori e impalcature.'], mito: ['Mitocondrio del terminale', 'Qui la glutaminasi (PAG) produce glutammato.'],
    ves: ['Vescicole', 'Vengono ricaricate dai trasportatori vescicolari.'],
    astro: ['Astrocita', 'Ha più trasportatori dei neuroni per glutammato e GABA, e gli enzimi che i neuroni non hanno (glutammina sintetasi, piruvato carbossilasi).'],
    amito: ['Mitocondrio dell\'astrocita', 'Ospita GABA-T e MAO-B e il ciclo di Krebs che ricava energia dai trasmettitori recuperati.'],
    nt: ['Glutammato in fessura', 'Va tolto in pochi millisecondi per non attivare troppo i recettori (eccitotossicità).'],
    eaat: ['EAAT1/2 (GLAST, GLT-1)', 'Ogni glutammato entra con 3 Na⁺ e 1 H⁺ mentre esce 1 K⁺: un trasporto contro un gradiente di migliaia di volte. EAAT2 toglie circa il 90% del glutammato.'],
    gs: ['Glutammina sintetasi', 'Solo negli astrociti: glutammato + NH₄⁺ + ATP → glutammina. Toglie anche l\'ammoniaca (nell\'encefalopatia epatica la glutammina in eccesso fa gonfiare gli astrociti).'],
    sn1: ['SN1 (SNAT3)', 'Trasportatore del sistema N: fa uscire la glutammina dall\'astrocita.'],
    snat: ['SNAT1/2 (sistema A)', 'Fa entrare la glutammina nel terminale con il Na⁺.'],
    pag: ['Glutaminasi (PAG)', 'Mitocondriale: glutammina → glutammato + NH₄⁺. L\'ammoniaca torna all\'astrocita.'],
    nt2: ['GABA in fessura', 'In parte ripreso dal neurone (GAT1), in parte dall\'astrocita (GAT3).'],
    gat3: ['GAT3', 'Trasportatore del GABA degli astrociti.'], gat1: ['GAT1', 'Trasportatore neuronale del GABA: il GABA è ricaricato subito nelle vescicole. Bloccato dalla tiagabina.'],
    gs2: ['Glutammina sintetasi', 'Il carbonio del GABA torna al neurone come glutammina.'], snat2: ['SNAT', 'Il terminale riprende la glutammina.'], sn1b: ['SN1', 'Esce la glutammina.'],
    gad: ['PAG e GAD', 'Nel terminale: glutammina → glutammato (PAG) → GABA (GAD65/67).'],
    nt3: ['Monoamine in fessura', 'Dopamina, noradrenalina, serotonina.'],
    dat: ['Uptake-1', 'Trasportatori neuronali ad alta affinità DAT, NET, SERT: la via principale. Bersaglio di cocaina, SSRI, triciclici.'],
    oct: ['Uptake-2', 'OCT3 e PMAT degli astrociti: bassa affinità ma alta capacità. Bloccati dai corticosteroidi (OCT3).'],
    comt: ['COMT', 'Catecol-O-metiltransferasi, abbondante negli astrociti.'],
    nt4: ['ATP e adenosina', 'L\'ATP è liberato con i trasmettitori e dagli astrociti; nella fessura diventa adenosina.'],
    cd39: ['CD39 (NTPDasi1)', 'Ectoenzima: ATP → ADP → AMP.'], cd73: ['CD73', 'Ecto-5\'-nucleotidasi: AMP → adenosina.'],
    a1: ['Recettore A1', 'Gi presinaptico: meno rilascio di glutammato. L\'adenosina che si accumula durante la veglia aumenta il bisogno di dormire.'],
    a2a: ['Recettore A2A', 'Gs, abbondante nello striato insieme ai D2. Bersaglio dell\'istradefillina nel Parkinson.'],
    ent: ['ENT1/2', 'Trasportatori equilibrativi dei nucleosidi: l\'adenosina entra o esce secondo gradiente.'],
    adk: ['Adenosina chinasi (ADK)', 'Soprattutto negli astrociti: trasforma l\'adenosina in AMP e così ne decide la concentrazione. Aumenta nell\'epilessia del lobo temporale (gliosi).'],
    nt5: ['Acetilcolina', 'Eliminata nella fessura dall\'acetilcolinesterasi.'],
    ache: ['Acetilcolinesterasi', 'ACh → colina + acetato in meno di 1 ms.'],
    cht: ['CHT1', 'Trasportatore ad alta affinità della colina nel terminale: recupera circa metà della colina per la nuova sintesi.']
  },
  passi: [
    { testo: 'Glutammato: EAAT1 ed EAAT2 degli astrociti lo tolgono dalla fessura, insieme a 3 Na⁺ e 1 H⁺.', parts: ['nt', 'eaat', 'astro'], val: 'glu' },
    { testo: 'Nell\'astrocita la glutammina sintetasi lo trasforma in glutammina; una parte va nel ciclo di Krebs.', parts: ['gs', 'amito'], val: 'glu' },
    { testo: 'La glutammina esce (SN1), entra nel terminale (SNAT) e la glutaminasi la ritrasforma in glutammato: ciclo glutammato-glutammina.', parts: ['sn1', 'snat', 'pag'], val: 'glu' },
    { testo: 'GABA: GAT1 lo riporta nel neurone, GAT3 nell\'astrocita, dove la GABA-T lo manda nel ciclo di Krebs (shunt del GABA).', parts: ['gat1', 'gat3', 'amito'], val: 'gaba' },
    { testo: 'Il carbonio del GABA torna al neurone come glutammina; nel terminale PAG e GAD rifanno il GABA.', parts: ['gs2', 'sn1b', 'gad'], val: 'gaba' },
    { testo: 'Monoamine: i trasportatori neuronali (uptake-1) fanno quasi tutto; gli astrociti (uptake-2) le prendono e le degradano con MAO-B e COMT.', parts: ['dat', 'oct', 'amito', 'comt'], val: 'mono' },
    { testo: 'ATP: nella fessura CD39 e CD73 lo trasformano in adenosina, che agisce su A1 e A2A.', parts: ['nt4', 'cd39', 'cd73', 'a1', 'a2a'], val: 'ado' },
    { testo: 'Gli astrociti controllano l\'adenosina: la prendono con ENT1/2 e l\'adenosina chinasi la trasforma in AMP.', parts: ['ent', 'adk'], val: 'ado' },
    { testo: 'Acetilcolina: la elimina l\'acetilcolinesterasi nella fessura; la colina torna nel neurone con CHT1.', parts: ['ache', 'cht'], val: 'ach' }
  ]
};

/* ---------- GLIA 4: mielina e nodo di Ranvier ---------- */
F.mielina = {
  titolo: 'La mielina: oligodendrociti, Schwann e nodo di Ranvier', gruppo: 'Glia', w: 900, h: 600, corso: 'nb',
  didascalia: '(A) Un oligodendrocita mielinizza segmenti di più assoni. (B) Una cellula di Schwann in sezione trasversale: la mielina è la sua membrana avvolta a spirale attorno a un solo assone. (C) Il nodo di Ranvier: canali Nav nel nodo, giunzioni settate nel paranodo, canali Kv1 nel iuxtaparanodo.',
  svg() {
    let s = arrowDefs + synDefs + T(20, 34, 'A', 'start', 'pan') + T(460, 34, 'B', 'start', 'pan') + T(20, 334, 'C', 'start', 'pan');
    s += P('ax', `<path d="M30 90H430M30 250H430" stroke="${SY.preo}" stroke-width="3"/>`);
    s += P('seg', [[60, 90], [260, 90], [60, 250], [260, 250]].map(([x, y]) => `<rect x="${x}" y="${y - 9}" width="90" height="18" rx="9" fill="#fff3bf" stroke="#a69400"/>`).join(''));
    s += P('oli', dendr([[208, 160, 105, 99, 4, 1.6], [222, 160, 305, 99, 4, 1.6], [208, 180, 105, 241, 4, 1.6], [222, 180, 305, 241, 4, 1.6]], GL.oli) + soma(215, 170, 15, GL.olif, GL.oli));
    s += L('oli', 228, 164, 300, 170, 'Oligodendrocita', 'start') + L('ax', 400, 90, 400, 60, 'Assone', 'middle') + L('seg', 105, 81, 80, 56, 'Internodo mielinico', 'middle');
    s += T(230, 292, 'Un oligodendrocita: fino a circa 50 internodi', 'middle', 'sm');
    let rings = ''; for (let r = 34; r <= 62; r += 4) rings += `<circle cx="580" cy="170" r="${r}" fill="none" stroke="#a69400" stroke-width="1.6"/>`;
    s += P('bl', `<circle cx="580" cy="170" r="78" fill="none" stroke="#adb5bd" stroke-dasharray="5 4"/>`);
    s += P('sch', `<path d="M580 98A72 72 0 0 1 652 170L642 170A62 62 0 0 0 580 108Z" fill="#fff9db" stroke="#a69400"/><path d="M518 170A62 62 0 0 1 580 108L580 98A72 72 0 0 0 508 170Z" fill="#fff9db" stroke="#a69400"/><ellipse cx="566" cy="103" rx="20" ry="5" fill="#d0bfff" stroke="#5f3dc4"/>`);
    s += P('lam', `<circle cx="580" cy="170" r="62" fill="#fff9db"/>${rings}`);
    s += P('ax2', `<circle cx="580" cy="170" r="30" fill="url(#gPre)" stroke="${SY.preo}" stroke-width="1.6"/><circle cx="572" cy="164" r="2" fill="#8fb3d6"/><circle cx="588" cy="176" r="2" fill="#8fb3d6"/><circle cx="584" cy="160" r="2" fill="#8fb3d6"/>`);
    s += L('sch', 566, 102, 680, 80, 'Nucleo della cellula\ndi Schwann', 'start') + L('lam', 640, 170, 680, 140, 'Mielina compatta:\nMBP, P0, PMP22', 'start') + L('bl', 635, 225, 680, 232, 'Lamina basale', 'start') + L('ax2', 590, 178, 680, 196, 'Assone', 'start');
    s += T(580, 280, 'Cellula di Schwann: un solo internodo', 'middle', 'sm');
    /* C: nodo */
    s += P('axc', `<rect x="30" y="446" width="840" height="30" fill="url(#gPre)" stroke="${SY.preo}" stroke-width="1.4"/>`);
    let my = '';
    [[1, 0], [-1, 900]].forEach(([dir, off]) => {
      for (let i = 0; i < 5; i++) {
        const yT = 404 + i * 9, yB = 518 - i * 9, end = 330 + (4 - i) * 14, X = x => dir === 1 ? x : off - x;
        my += `<path d="M${X(30)} ${yT}H${X(end)}V440M${X(30)} ${yB}H${X(end)}V482" stroke="#a69400" stroke-width="2" fill="none"/><ellipse cx="${X(end)}" cy="439" rx="5" ry="4" fill="#fff9db" stroke="#a69400"/><ellipse cx="${X(end)}" cy="483" rx="5" ry="4" fill="#fff9db" stroke="#a69400"/>`;
      }
    });
    s += P('myc', `<rect x="30" y="400" width="300" height="44" fill="#fff9db"/><rect x="30" y="478" width="300" height="44" fill="#fff9db"/><rect x="570" y="400" width="300" height="44" fill="#fff9db"/><rect x="570" y="478" width="300" height="44" fill="#fff9db"/>${my}`);
    s += P('nav', Array.from({ length: 9 }, (_, i) => `<rect x="${408 + i * 10}" y="440" width="6" height="8" fill="#ff8787" stroke="#c92a2a" stroke-width=".6"/><rect x="${408 + i * 10}" y="474" width="6" height="8" fill="#ff8787" stroke="#c92a2a" stroke-width=".6"/>`).join(''));
    s += P('para', [334, 348, 362, 376, 390, 510, 524, 538, 552, 566].map(x => `<path d="M${x - 4} 444h8M${x - 4} 478h8" stroke="#5f3dc4" stroke-width="2"/>`).join(''));
    s += P('kv', [270, 290, 310, 590, 610, 630].map(x => `<rect x="${x}" y="446" width="7" height="6" fill="#69db7c" stroke="#2b8a3e" stroke-width=".6"/><rect x="${x}" y="470" width="7" height="6" fill="#69db7c" stroke="#2b8a3e" stroke-width=".6"/>`).join(''));
    s += P('peri', `<path d="M450 340C446 370 440 392 436 420C440 432 460 432 464 420C460 392 454 370 450 340Z" fill="#e3cdf2" stroke="${GL.ast}"/>`);
    s += P('mct', `<path d="M150 440V452" stroke="#f08c00" stroke-width="2" marker-end="url(#tvA)"/>`);
    s += P('dom', `<path d="M30 548H268M272 548H328M332 548H398M402 548H498M502 548H568M572 548H628M632 548H870" stroke="#555" stroke-width="2"/>`);
    s += [[150, 572, 'Internodo'], [300, 572, 'Iuxtaparanodo'], [365, 590, 'Paranodo'], [450, 572, 'Nodo'], [535, 590, 'Paranodo'], [600, 572, 'Iuxtaparanodo'], [750, 572, 'Internodo']].map(([x, y, t]) => T(x, y, t, 'middle', 'sm')).join('');
    s += L('nav', 470, 441, 560, 350, 'Nav1.6, anchirina-G,\nβIV-spettrina, NF186', 'start') + L('para', 376, 444, 300, 350, 'Caspr e contactina ↔ NF155\n(giunzioni settate)', 'end');
    s += L('kv', 612, 446, 720, 386, 'Kv1.1/1.2, Caspr2', 'start') + L('peri', 444, 350, 400, 326, 'Processo perinodale', 'end') + L('mct', 150, 446, 94, 388, 'Lattato: MCT1 → MCT2', 'start');
    s += `<path id="my-s" d="M60 461H330L450 461L570 461H860" fill="none" stroke="none"/>`;
    return s;
  },
  parts: {
    ax: ['Assoni', 'Nel sistema nervoso centrale vengono mielinizzati soprattutto gli assoni con diametro maggiore di circa 0,2 µm.'],
    seg: ['Internodi', 'Tratti mielinizzati lunghi da circa 100 µm a più di 1 mm.'],
    oli: ['Oligodendrocita', 'Con i suoi processi forma molti internodi su assoni diversi. Il danno di un solo oligodendrocita lascia scoperti molti assoni (sclerosi multipla).'],
    sch: ['Cellula di Schwann', 'Avvolge un solo segmento di un solo assone ed è circondata dalla sua lamina basale: per questo i nervi periferici possono rigenerare.'],
    lam: ['Mielina compatta', 'Membrana avvolta fino a circa 100 volte, molto ricca di lipidi (circa 70%: colesterolo, galattocerebroside). MBP compatta i lati citoplasmatici (linea densa maggiore); P0 (SNP) e PLP (SNC) quelli esterni (linea intraperiodo). Mutazioni o duplicazione di PMP22: Charcot-Marie-Tooth 1A.'],
    bl: ['Lamina basale', 'Prodotta dalla cellula di Schwann: guida la ricrescita dell\'assone dopo una lesione.'],
    ax2: ['Assone', 'L\'assone segnala alla cellula di Schwann quanto spessa fare la mielina con la neuregulina-1 tipo III.'],
    axc: ['Assone (sezione longitudinale)', 'Il potenziale d\'azione salta da un nodo all\'altro.'],
    myc: ['Lamelle e anse paranodali', 'Ogni lamella finisce con un\'ansa di citoplasma appoggiata sull\'assone; le più interne finiscono più lontano dal nodo.'],
    nav: ['Nodo di Ranvier', 'Circa 1 µm senza mielina con moltissimi Nav1.6, tenuti da anchirina-G e βIV-spettrina e legati alla neurofascina-186. Qui il potenziale d\'azione si rigenera. Anticorpi contro i gangliosidi del nodo: forme assonali di Guillain-Barré.'],
    para: ['Paranodo', 'Giunzioni settate tra le anse della glia (neurofascina-155) e l\'assone (Caspr, contactina): sigillano e separano il nodo dal resto.'],
    kv: ['Iuxtaparanodo', 'Canali Kv1.1 e Kv1.2 sotto la mielina, raggruppati da Caspr2 e TAG-1: stabilizzano l\'assone. Diventano scoperti e rallentano la conduzione quando la mielina si danneggia.'],
    peri: ['Processo perinodale', 'Nel SNC un processo di astrocita o di cellula NG2 tocca il nodo; nel SNP lo fanno i microvilli della cellula di Schwann.'],
    mct: ['Supporto metabolico', 'Gli oligodendrociti passano lattato e piruvato all\'assone (MCT1 → MCT2): senza questo supporto gli assoni lunghi degenerano.'],
    dom: ['Domini dell\'assone mielinizzato', 'Internodo, iuxtaparanodo, paranodo e nodo hanno proteine diverse: un assone mielinizzato è organizzato a mosaico.']
  },
  passi: [
    { testo: 'Nel sistema nervoso centrale un oligodendrocita manda processi su più assoni e forma molti internodi.', parts: ['oli', 'ax', 'seg'] },
    { testo: 'Nel sistema periferico una cellula di Schwann avvolge un solo segmento; la mielina è la sua membrana avvolta a spirale.', parts: ['sch', 'lam', 'ax2'] },
    { testo: 'La mielina compatta è fatta per il 70% di lipidi; MBP, P0, PLP e PMP22 tengono insieme gli strati.', parts: ['lam'] },
    { testo: 'Lungo l\'assone si alternano internodo, iuxtaparanodo, paranodo e nodo.', parts: ['dom', 'axc', 'myc'] },
    { testo: 'Nel nodo i canali Nav1.6 sono densissimi: qui il potenziale d\'azione si rigenera e salta al nodo successivo.', parts: ['nav'], pulse: ['my-s'] },
    { testo: 'Nel paranodo le giunzioni settate (Caspr, contactina, NF155) sigillano; nel iuxtaparanodo ci sono i Kv1.', parts: ['para', 'kv'] },
    { testo: 'Un processo di glia tocca il nodo; la mielina nutre anche l\'assone passandogli lattato.', parts: ['peri', 'mct'] },
    { testo: 'Malattie: sclerosi multipla (SNC), Guillain-Barré e Charcot-Marie-Tooth (SNP), leucodistrofie come Pelizaeus-Merzbacher (PLP1).', parts: ['lam', 'oli', 'sch'] }
  ]
};

/* ---------- GLIA 5: microglia ---------- */
F.microglia = {
  titolo: 'La microglia: sorveglianza, attivazione e potatura delle sinapsi', gruppo: 'Glia', w: 900, h: 600, corso: 'nb',
  didascalia: '(A) La microglia «a riposo» tocca continuamente il tessuto; quando una cellula si danneggia libera ATP e i prolungamenti ci vanno incontro (P2Y12). (B) La microglia attivata diventa tondeggiante, mangia i resti e libera citochine. (C) Nello sviluppo la microglia elimina le sinapsi deboli marcate dal complemento (C1q, C3); CD47 protegge quelle attive.',
  svg() {
    let s = arrowDefs + synDefs + T(20, 34, 'A', 'start', 'pan') + T(460, 34, 'B', 'start', 'pan') + T(20, 334, 'C', 'start', 'pan');
    s += P('mg', [[-170, 80], [-120, 76], [-70, 70], [-20, 84], [70, 74], [120, 70], [170, 76]].map(([a, l]) => branchy(200, 170, a, l, 3, GL.mic)).join('') + dendr([[208, 174, 340, 236, 4, 1], [206, 180, 330, 258, 3.5, 1]], GL.mic) + `<ellipse cx="200" cy="170" rx="13" ry="8" fill="${GL.micf}" stroke="${GL.mic}" stroke-width="1.4"/><ellipse cx="200" cy="170" rx="7" ry="4" fill="#e599a3"/>`);
    s += P('p2y', [[340, 236], [330, 258]].map(([x, y]) => `<rect x="${x - 3}" y="${y - 3}" width="7" height="7" fill="#74c0fc" stroke="#1864ab"/>`).join(''));
    s += P('dmg', `<path d="M370 244l6 -14l4 14l14 -4l-10 10l10 10l-14 -4l-4 14l-6 -14l-14 4l10 -10l-10 -10z" fill="#ffa8a8" stroke="#c92a2a"/>${[[350, 226], [356, 270], [392, 270]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#f59f00"/>`).join('')}`);
    s += P('neu', dendr([[380, 96, 420, 60, 5, 1], [372, 104, 340, 80, 4, 1], [390, 108, 430, 120, 4, 1]], '#3f7fb6') + soma(380, 104, 13, 'url(#gPre)', SY.preo) + [[360, 128], [372, 136], [350, 140]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#40c057"/>`).join(''));
    s += L('mg', 196, 178, 60, 282, 'Microglia che sorveglia', 'start') + L('p2y', 330, 258, 290, 290, 'P2Y12', 'end') + L('dmg', 392, 252, 404, 206, 'Danno\n(ATP)', 'start') + L('neu', 366, 102, 300, 58, 'Neurone: fractalchina\n(CX3CL1 → CX3CR1)', 'end');
    /* B */
    s += P('act', [[-150, 58], [-80, 54], [100, 56], [150, 52], [210, 54]].map(([a, l]) => branchy(580, 170, a, l, 8, GL.mic)).join('') + `<ellipse cx="580" cy="170" rx="34" ry="28" fill="${GL.micf}" stroke="${GL.mic}" stroke-width="1.6"/><ellipse cx="566" cy="156" rx="10" ry="7" fill="#e599a3"/>`);
    s += P('phag', `<circle cx="590" cy="182" r="11" fill="#fff" stroke="#862e9c"/><path d="M584 178l6 4l-4 4M592 178l4 6" stroke="#5c3d2e" stroke-width="2"/>${[[606, 160], [560, 186], [600, 200]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#862e9c"/>`).join('')}`);
    s += P('deb', `<circle cx="710" cy="174" r="22" fill="#f1f3f5" stroke="#868e96" stroke-dasharray="4 2"/><circle cx="706" cy="170" r="7" fill="#868e96"/>${[[690, 160], [730, 170], [700, 194], [724, 190]].map(([x, y]) => `<path d="M${x} ${y}l3 -5l3 5z" fill="#f08c00"/>`).join('')}`);
    s += P('trem', `<rect x="545" y="184" width="8" height="8" fill="#b197fc" stroke="#5f3dc4"/>`);
    s += P('cyt', [[630, 210], [652, 224], [676, 214], [700, 236], [724, 228], [748, 248]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="3.2" fill="${i % 2 ? '#e03131' : '#1c7ed6'}"/>`).join(''));
    s += L('act', 560, 150, 520, 80, 'Microglia attivata', 'middle') + L('phag', 590, 192, 560, 260, 'Fagosoma e lisosomi', 'middle') + L('deb', 710, 152, 710, 90, 'Cellula apoptotica\n(fosfatidilserina)', 'middle');
    s += L('cyt', 748, 248, 800, 274, 'Citochine: IL-1β, TNF-α\no IL-10, TGF-β', 'middle') + L('trem', 545, 190, 516, 230, 'TREM2', 'end');
    /* C */
    s += P('dend', `<path d="M60 520H860V560H60Z" fill="url(#gPost)" stroke="${SY.posto}" stroke-width="1.6"/><path d="M290 520V470M610 520V470" stroke="${SY.posto}" stroke-width="7"/><ellipse cx="290" cy="456" rx="16" ry="18" fill="url(#gPost)" stroke="${SY.posto}" stroke-width="1.6"/><ellipse cx="610" cy="456" rx="16" ry="18" fill="url(#gPost)" stroke="${SY.posto}" stroke-width="1.6"/>`);
    s += P('weak', `<path d="M290 330V390" stroke="${SY.preo}" stroke-width="2" opacity=".5"/><circle cx="290" cy="410" r="20" fill="url(#gPre)" stroke="${SY.preo}" opacity=".6"/>`);
    s += P('strong', `<path d="M610 330V390" stroke="${SY.preo}" stroke-width="2.4"/><circle cx="610" cy="410" r="20" fill="url(#gPre)" stroke="${SY.preo}" stroke-width="1.6"/>${[[604, 404], [616, 412], [606, 418]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#fff" stroke="#868e96"/>`).join('')}`);
    s += P('c1q', [[276, 398], [304, 398], [290, 392]].map(([x, y]) => `<path d="M${x} ${y}v-6m0 0l-3 -4m3 4l3 -4" stroke="#e8590c" stroke-width="1.6" fill="none"/>`).join('') + [[272, 420], [308, 420]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#f59f00"/>`).join(''));
    s += P('mgc', dendr([[150, 470, 240, 420, 6, 4], [150, 470, 110, 420, 3, 1], [150, 470, 100, 500, 3, 1]], GL.mic) + `<path d="M232 400C246 384 262 380 268 392M232 436C246 448 262 446 268 432" stroke="${GL.mic}" stroke-width="5" fill="none" stroke-linecap="round"/><ellipse cx="150" cy="470" rx="13" ry="8" fill="${GL.micf}" stroke="${GL.mic}" stroke-width="1.4"/>`);
    s += P('cr3', [[262, 390], [262, 434]].map(([x, y]) => `<rect x="${x - 4}" y="${y - 4}" width="8" height="8" fill="#b197fc" stroke="#5f3dc4"/>`).join(''));
    s += P('cd47', [[630, 404], [630, 420]].map(([x, y]) => `<rect x="${x - 3}" y="${y - 3}" width="7" height="7" fill="#69db7c" stroke="#2b8a3e"/>`).join(''));
    s += L('weak', 290, 388, 290, 350, 'Sinapsi debole marcata', 'middle') + L('c1q', 304, 394, 390, 372, 'C1q → C3b', 'start') + L('cr3', 258, 390, 200, 370, 'CR3 della microglia', 'end');
    s += L('mgc', 150, 478, 120, 586, 'Microglia', 'middle') + L('strong', 610, 388, 610, 350, 'Sinapsi attiva protetta', 'middle') + L('cd47', 634, 404, 700, 372, 'CD47 ↔ SIRPα:\n«non mangiarmi»', 'start') + L('dend', 780, 560, 800, 586, 'Dendrite', 'middle');
    s += `<path id="mg-p" d="M200 170L340 236" fill="none" stroke="none"/>`;
    return s;
  },
  parts: {
    mg: ['Microglia in sorveglianza', 'Soma piccolo e molti prolungamenti sottili che si muovono di continuo: in poche ore la microglia esplora tutto il tessuto. Marcatori: Iba1, TMEM119, P2Y12.'],
    p2y: ['P2Y12', 'Recettore dell\'ADP/ATP sulle punte dei prolungamenti: li orienta verso il danno in pochi minuti (chemiotassi).'],
    dmg: ['Danno', 'Una cellula che muore libera ATP, segnale di pericolo.'],
    neu: ['Fractalchina', 'I neuroni esprimono CX3CL1 che, legando CX3CR1 della microglia, la tiene calma: un dialogo «va tutto bene».'],
    act: ['Microglia attivata', 'Corpo grande e tondeggiante, prolungamenti corti e spessi, molti lisosomi. La vecchia divisione M1 (infiammatoria) e M2 (riparativa) è una semplificazione: gli stati sono molti.'],
    phag: ['Fagocitosi', 'Mangia cellule morte, mielina danneggiata e aggregati come le placche di β-amiloide; li digerisce nei lisosomi.'],
    deb: ['Cellula apoptotica', 'Espone fosfatidilserina sul lato esterno della membrana: è il segnale «mangiami».'],
    trem: ['TREM2', 'Con DAP12 riconosce lipidi e β-amiloide e promuove la fagocitosi. La variante R47H aumenta di circa 2–4 volte il rischio di Alzheimer.'],
    cyt: ['Citochine', 'Infiammatorie (IL-1β, TNF-α, IL-6) o antinfiammatorie (IL-10, TGF-β). Possono rendere tossici anche gli astrociti (astrociti A1).'],
    dend: ['Dendrite', 'Riceve molte sinapsi: nello sviluppo se ne formano più del necessario.'],
    weak: ['Sinapsi debole', 'Poco attiva: viene marcata dal complemento.'],
    c1q: ['C1q e C3', 'Proteine del complemento depositate sulle sinapsi deboli: C1q avvia la cascata, C3b è il segnale per la microglia (Stevens e colleghi, 2007; Schafer e colleghi, 2012).'],
    cr3: ['CR3', 'Recettore del complemento della microglia: riconosce C3b e porta all\'inglobamento della sinapsi.'],
    mgc: ['Microglia che pota', 'Mangia le sinapsi in eccesso durante lo sviluppo, affinando i circuiti (per esempio nel nucleo genicolato laterale).'],
    strong: ['Sinapsi attiva', 'Resta: è protetta dall\'attività e da segnali «non mangiarmi».'],
    cd47: ['CD47 e SIRPα', 'CD47 sulle sinapsi attive lega SIRPα della microglia e blocca la fagocitosi.']
  },
  passi: [
    { testo: 'La microglia a riposo non sta ferma: i suoi prolungamenti esplorano il tessuto di continuo.', parts: ['mg'] },
    { testo: 'I neuroni sani la calmano con la fractalchina (CX3CL1 → CX3CR1).', parts: ['neu'] },
    { testo: 'Se una cellula si danneggia libera ATP: i prolungamenti con P2Y12 ci vanno incontro in pochi minuti.', parts: ['dmg', 'p2y'], pulse: ['mg-p'] },
    { testo: 'La microglia attivata diventa tondeggiante e mangia le cellule morte che espongono fosfatidilserina; TREM2 favorisce la fagocitosi.', parts: ['act', 'deb', 'phag', 'trem'] },
    { testo: 'Libera citochine infiammatorie o antinfiammatorie secondo il contesto.', parts: ['cyt'] },
    { testo: 'Nello sviluppo le sinapsi deboli vengono marcate dal complemento (C1q, C3b).', parts: ['weak', 'c1q', 'dend'] },
    { testo: 'La microglia le riconosce con CR3 e le inghiotte (potatura sinaptica).', parts: ['mgc', 'cr3'] },
    { testo: 'Le sinapsi attive sono protette da CD47 («non mangiarmi»). Troppa potatura è stata collegata a schizofrenia (gene C4) e Alzheimer.', parts: ['strong', 'cd47'] }
  ]
};

const BREVE = { glia: '① Tipi di glia nel tessuto', astrocita: '② Funzioni dell\'astrocita', ricaptazione: '③ Recupero dei trasmettitori', mielina: '④ Mielina e nodo di Ranvier', microglia: '⑤ Microglia', elettrica: '② Sinapsi elettrica', ecbsis: '① Il sistema nel cervello', ecbsyn: '② Segnale retrogrado alla sinapsi', sinapsi: '① Dal neurone alla fessura', esocitosi: '② Esocitosi (SNARE)', endocitosi: '③ Endocitosi e riciclo', synglu: 'Sinapsi glutammatergica', syngaba: 'Sinapsi GABAergica', synach: 'Sinapsi colinergica', synda: 'Sinapsi dopaminergica', synne: 'Sinapsi noradrenergica', syn5ht: 'Sinapsi serotoninergica', conduz: '① Neurone e conduzione', giunzione: '② Giunzione neuromuscolare', ippocampo: '① Ippocampo e circuito', orecchio: '② Orecchio e coclea', coni: '④ Coni e colori', pda: 'Potenziale d\'azione (grafico)', assone: '① Trasporto veloce e lento', motori: '② Chinesina e dineina',  recfam: '① Famiglie di recettori', nachr: '② Nicotinico (Cys-loop)', glur: '③ AMPA e NMDA', gaba: '④ GABA-A e GABA-B', gciclo: '⑤ Ciclo della proteina G', riflesso: 'Arco riflesso', canale: 'Canale Na⁺: parti e tossine', topologia: 'Topologia dei canali', stati: 'Stati del canale', serotonina: 'Sistema serotoninergico', dopamina: 'Sistema dopaminergico', noradrenalina: 'Sistema noradrenergico', acetilcolina: 'Sistema colinergico', istamina: 'Sistema istaminergico', istaR: 'Recettori dell\'istamina', corti: '③ Organo del Corti', ciliata: '④ Cellula ciliata', viauditiva: '① Via uditiva', viavisiva: '① Via visiva', occhio: '② Occhio e retina', fotorec: '③ Bastoncelli', olfatto: '① Epitelio, bulbo e vie', olfmol: '② Trasduzione olfattiva', gusto: '① Lingua e via gustativa', gustomol: '② I cinque gusti', labirinto: '① Labirinto e riflesso VOR', otoliti: '② Macula otolitica', viesomato: '① Vie somatosensoriali', cute: '② Cute e meccanocettori', mecmol: '③ Piezo2 e canali TRP' };
Object.keys(BREVE).forEach(k => { F[k].breve = BREVE[k]; });
const LIST = ['riflesso', 'giunzione', 'conduz', 'pda', 'canale', 'topologia', 'stati', 'recfam', 'nachr', 'glur', 'gaba', 'gciclo', 'dopamina', 'noradrenalina', 'serotonina', 'istamina', 'acetilcolina', 'istaR', 'viavisiva', 'occhio', 'fotorec', 'coni', 'viauditiva', 'orecchio', 'corti', 'ciliata', 'olfatto', 'olfmol', 'gusto', 'gustomol', 'labirinto', 'otoliti', 'viesomato', 'cute', 'mecmol', 'assone', 'motori', 'sinapsi', 'esocitosi', 'endocitosi', 'synglu', 'syngaba', 'synach', 'synda', 'synne', 'syn5ht', 'ippocampo', 'elettrica', 'ecbsis', 'ecbsyn', 'glia', 'astrocita', 'ricaptazione', 'mielina', 'microglia'];
return window.TAVOLE.crea(F, LIST);
})();
