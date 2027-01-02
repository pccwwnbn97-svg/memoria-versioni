/* La montagna, il mondo di chi studia per la laurea (docs/GIOCO.md). Un mondo è un dato: questo file dice che luci ha, com'è
   il passaggio (il ponte), quali scene e quando, come comincia, come sono le case e che cosa c'è in cima. Il resto del
   gioco (web/gioco/) legge da qui, e lo stesso fa con gli altri mondi: le parti che un mondo può avere sono spiegate in
   web/gioco/mondi.js. Il paesaggio sta in web/mappa/ perché si vede anche a gioco spento.
   Puro: candidate(fatti, visti) e i testi si provano con require. */
(function (root, f) { const m = f(root); if (typeof module === 'object' && module.exports) module.exports = m; else root.GIOCO_MONDI.registra(m); })(typeof self !== 'undefined' ? self : this, function (root) {
  'use strict';
  const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const T = t => (root.I18N && root.I18N.t ? root.I18N.t(t) : t);

  /* ---------- luci e case ---------- */
  // ora del giorno e stagione dall'orologio del dispositivo (emisfero nord; nessun dato esce)
  function momento(d) {
    d = d || new Date(); const h = d.getHours(), m = d.getMonth();
    const ora = h >= 7 && h < 18 ? 'giorno' : h >= 18 && h < 21 ? 'sera' : 'notte';
    const stagione = m <= 1 || m === 11 ? 'inverno' : m <= 4 ? 'primavera' : m <= 7 ? 'estate' : 'autunno';
    return { ora, stagione };
  }
  // una finestra: vetro scuro (0), metà accesa (1), accesa (2), accesa con la tenda aperta (3)
  const finestra = (liv, x, y) => `<rect x="${x}" y="${y}" width="8" height="8" rx="1" class="gi-luce l${liv}"/>`
    + (liv === 1 ? `<rect x="${x}" y="${y + 4}" width="8" height="4" class="gi-vetro"/>` : '')
    + (liv === 3 ? `<path d="M${x + 1} ${y + 1} l2 6 M${x + 7} ${y + 1} l-2 6" class="gi-tenda"/>` : `<path d="M${x + 4} ${y} v8" class="gi-telaio"/>`);
  // case accanto alla tappa: fino a 6 finestre per casa (9 se gli argomenti sono tanti), al massimo 3 case
  function case_(A, cx, base) {
    const per = A.length <= 18 ? 6 : 9, nc = Math.min(3, Math.ceil(A.length / per)), col = 3;
    const larg = col * 11 + 5, gap = 6, tot = nc * larg + (nc - 1) * gap, x0 = cx - tot / 2;
    let h = '', alone = '';
    for (let c = 0; c < nc; c++) {
      const F = A.slice(c * per, (c + 1) * per), righe = Math.ceil(F.length / col), alto = righe * 11 + 6, x = x0 + c * (larg + gap), y = base - alto;
      const forte = Math.max(0, ...F.map(a => a.liv));
      if (forte) alone += `<circle cx="${x + larg / 2}" cy="${y + alto / 2}" r="${16 + forte * 6}" class="gi-alone a${forte}"/>`;
      h += `<rect x="${x}" y="${y}" width="${larg}" height="${alto}" rx="1.5" class="gi-casa${c % 2 ? ' alt' : ''}"/><path d="M${x - 3} ${y} L${x + larg / 2} ${y - 11} L${x + larg + 3} ${y} Z" class="gi-tetto"/>`;
      F.forEach((a, i) => { h += finestra(a.liv, x + 3 + (i % col) * 11, y + 3 + Math.floor(i / col) * 11); });
    }
    const resto = A.length - nc * per;
    if (resto > 0) h += `<text x="${x0 + tot + 4}" y="${base - 4}" class="gi-n">+${resto}</text>`;
    return { h, alone, larg: tot };
  }
  const lampione = (x, y) => `<path d="M${x} ${y} V${y - 26}" class="gi-palo"/><path d="M${x - 4} ${y - 26} h8 l-2 -6 h-4 Z" class="gi-lanterna"/><circle cx="${x}" cy="${y - 28}" r="2.6" class="gi-luce l3"/>`;

  /* ---------- il passaggio: il ponte, sopra la carta (chi risponde e quante volte lo decide web/gioco/ponte.js) ---------- */
  // P: { A: tutte le assi di oggi, vis: quelle che si vedono, tr: quante traballano, ora, figura }
  function ponte(P) {
    const { A, vis, tr, figura } = P, n = vis.length, mo = { ora: P.ora };
    // una piccola scena (PLAN-8, punto 1): due sponde, corde, assi leggibili, acqua che scorre; giorno e notte dall'orologio
    const W = 400, h = 92, sx = 46, dx = W - 46, campata = dx - sx, passo = Math.min(24, (campata - 34) / Math.max(1, n));
    const piano = x => 56 + 7 * Math.sin(Math.PI * (x - sx) / campata);   // il ponte si piega un poco al centro
    const corda = x => 30 + 10 * Math.sin(Math.PI * (x - sx) / campata);
    const fine = sx + 6 + n * passo;
    const asse = (a, i) => { const x = sx + 6 + i * passo, y = piano(x + passo / 2) - 5, w = Math.max(4, passo - 3), c = x + w / 2;
      return `<g class="gi-asse-g">${a.tipo === 'traballa' ? `<g transform="rotate(${i % 2 ? 7 : -7} ${c.toFixed(1)} ${(y + 5).toFixed(1)})">` : '<g>'}<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="10" rx="2" class="gi-asse ${a.tipo}"/>`
        + (a.tipo !== 'traballa' && w > 9 ? `<path d="M${(x + 2).toFixed(1)} ${(y + 4).toFixed(1)} h${(w - 5).toFixed(1)}" class="gi-venatura"/>` : '') + `</g><path d="M${c.toFixed(1)} ${corda(c).toFixed(1)} V${y.toFixed(1)}" class="gi-pendino"/></g>`; };
    const onda = (y, k) => { let d = `M-40 ${y}`; for (let x = -40; x < W + 40; x += 20) d += ` q5 ${-k} 10 0 t10 0`; return d; };
    return `<svg viewBox="0 0 ${W} ${h}" width="100%" height="${h}" role="img" aria-label="${H(T('Assi posate oggi: #').replace('#', A.length) + (tr ? ' · ' + T('da riparare un altro giorno: #').replace('#', tr) : ''))}" class="gi-ponte-svg gi-${H(mo.ora)}">
      <rect width="${W}" height="${h}" class="gi-p-cielo"/>
      <rect y="66" width="${W}" height="${h - 66}" class="gi-fiume"/>
      <path d="${onda(74, 2.5)}" class="gi-onda"/><path d="${onda(84, 2)}" class="gi-onda o2"/>
      <path d="M0 ${h} V52 Q20 46 ${sx + 4} 54 L${sx + 10} ${h} Z" class="gi-riva"/><path d="M0 52 Q20 46 ${sx + 4} 54" class="gi-erba"/>
      <path d="M${W} ${h} V50 Q${W - 22} 44 ${dx - 4} 54 L${dx - 10} ${h} Z" class="gi-riva"/><path d="M${W} 50 Q${W - 22} 44 ${dx - 4} 54" class="gi-erba"/>
      <path d="M${sx} 26 V58 M${dx} 26 V58" class="gi-palo-p"/>
      <path d="M${sx} 30 Q${(sx + dx) / 2} ${corda((sx + dx) / 2) * 2 - 30} ${dx} 30" class="gi-corda"/>
      ${vis.map(asse).join('')}
      <g transform="translate(${Math.min(dx - 8, fine + 10).toFixed(1)} ${(piano(fine) - 20).toFixed(1)}) scale(.78)" class="gi-pers">${figura}</g></svg>`;
  }
  const passaggio = { nome: 'Il ponte', mostra: 'Mostra il ponte', nascondi: 'Nascondi il ponte', fine: 'Per oggi basta, il campo ti aspetta', disegna: ponte };

  /* ---------- le scene (docs/GIOCO.md, 8) ---------- */
  const D = /^\d{4}-\d{2}-\d{2}$/;
  const giorni = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5);
  const piu = (d, n) => { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
  // i testi: righe separate; le varianti delle scene che si ripetono vengono dopo quella del documento
  const TESTI = {
    1: [['È buio. Hai uno zaino e non ricordi chi te l\'ha dato.', 'Dentro c\'è un sasso e un biglietto: «Perché hai iniziato?»']],
    2: [['Una luce. Piccola, storta, tua.']],
    3: [['Ti segue da un po\'. Quando ti giri, si ferma.', 'Ha la faccia di una cosa che pensavi di sapere.']],
    4: [['Si è seduto accanto a te.', 'Da vicino era molto più piccolo.']],
    5: [['Il fuoco è quasi spento e leggi la stessa riga per la terza volta.', 'La montagna domani è ancora qui.']],
    6: [['La lanterna fa più luce di ieri.', 'Dentro bruciano dieci cose che avevi sbagliato.']],
    7: [['Oggi il sentiero cresce da solo. Lascialo fare.']],
    8: [['Le luci si sono abbassate. Nessuna si è spenta.', 'C\'è una corda, e il nodo sembra il tuo.'],
      ['Il sentiero ha aspettato. L\'erba è cresciuta un po\', le pietre no.', 'Il tuo posto è rimasto libero.'],
      ['Lo zaino è dove l\'avevi lasciato.', 'Dentro è tutto in ordine. Anche la strada.'],
      ['Le finestre sono più basse, ma accese.', 'Bussi. La porta era aperta.']],
    9: [['Due sentieri, un paio di scarpe.', 'Più avanti si toccano.']],
    10: [['Stanotte la strada davanti è più corta di quella dietro.', 'Girati un attimo. Quelle luci le hai accese tu.'],
      ['Il Guardiano non si vede ancora. Si sente il fiume.', 'Domani è un passo solo, e lo conosci.'],
      ['Lo zaino è pronto, anche se non sembra.', 'Spegni la lanterna. La strada la sai.'],
      ['Dietro di te, una fila di luci piccole.', 'Ognuna è una sera come questa.']],
    11: [['Il Guardiano è già lì. Anche lui ha dormito poco.'],
      ['Il ponte è lì. Le assi le hai posate tu, una alla volta.'],
      ['Fa freddo, e il sole non c\'è ancora.', 'Il Guardiano guarda le tue scarpe. Sono consumate al punto giusto.'],
      ['Il sentiero finisce davanti a una porta.', 'Bussa. Il difficile l\'hai già fatto.']],
    12: [['Il fiume porta via le risposte che hai dato.', 'Adesso tocca a lui.'],
      ['Le carte sono andate. Il fiume non ha fretta.', 'Neanche tu, se puoi.'],
      ['Hai lasciato le tue risposte sulla riva.', 'L\'acqua le porta via piano, una per una.'],
      ['Il Guardiano conta. Tu, intanto, respira.', 'Qualunque cosa dica, la strada fatta resta.']],
    13: [['Una riga di lana, ancora calda.', 'Non sai a che cosa servirà una sciarpa così corta.']],
    14: [['Il falò è acceso. Qualcuno ha lasciato una coperta.', 'Nessuna domanda.']],
    15: [['Il mantello è fatto di toppe.', 'Le più resistenti vengono da quella volta.']],
    16: [['Il ponte reggeva. Hai scelto di rifarlo.']],
    17: [['Fin qui era una mappa. Questo è il posto.']],
    18: [['Guardi su, guardi giù. È la stessa distanza.', 'Da qui in poi, più ti allontani e più ti avvicini.']],
    19: [['Le tue impronte dell\'anno scorso sono ancora lì.', 'Ci appoggi il piede. Calza stretto.']],
    20: [['Il Guardiano abbassa la maschera e si sposta di lato.', 'È sempre stato della tua altezza.']],
    21: [['Niente più cartelli. Il sentiero lo disegni camminando.']],
    22: [['C\'è un mucchio di pietre. Infili la mano nello zaino.', 'Sapevi già dove metterla.']],
    23: [['Da quassù si vedono altre montagne.', 'Una è spenta.']],
    24: [['Qualcuno è salito più in fretta.', 'Nessuno ha visto quello che hai visto tu.']],
  };
  const TITOLI = { 1: 'Il primo giorno', 2: 'La prima sessione finita', 3: 'Il primo Dubbio', 4: 'Il primo Dubbio addomesticato', 5: 'Studio dopo mezzanotte', 6: 'Il decimo errore chiuso', 7: 'Un giorno libero', 8: 'Il ritorno dopo tanto', 9: 'Due esami insieme', 10: 'La vigilia', 11: 'La mattina dell\'esame', 12: 'L\'attesa del voto', 13: 'Il primo esame superato', 14: 'Un esame andato male', 15: 'Lo stesso esame, superato la volta dopo', 16: 'Un voto rifiutato', 17: 'Il primo giorno di tirocinio', 18: 'L\'esatta metà', 19: 'Un anno dal primo giorno', 20: 'L\'ultimo esame', 21: 'La tesi', 22: 'La vetta', 23: 'La mattina dopo', 24: 'Per chi ha impiegato più tempo' };
  const RIPETONO = new Set([8, 10, 11, 12]);
  const ASPETTANO = new Set([13, 15, 20, 14, 22, 23, 24]);   // esame superato, esame andato male, laurea
  const QUIETE = new Set([14, 16]);
  // dalla più importante
  const ORDINE = [22, 23, 24, 20, 14, 16, 13, 15, 18, 21, 17, 11, 12, 10, 9, 19, 6, 4, 3, 2, 8, 5, 7, 1];
  const PIENO = new Set([2, 3, 4, 5, 6, 7, 8]);   // le sole scene di Dottorato e Curiosi
  const MALE = new Set(['non_superato', 'ritirato']);

  /* fatti: {
       oggi, ora, inizio (gioco), modo,
       sessioni: [giorni], notte: [giorni in cui una sessione è finita fra mezzanotte e le 5],
       errori: [{ at, chiuso }], amici: [giorni], liberoOggi, dueEsamiOggi, attivita: [giorni],
       appelli: { esame: giorno }, tentativi: [{ id, d, esito, ts }], superati: [{ k, d, cfu }], esami: [da dare], cfuTotali,
       tirocinio: primo giorno, tesi: giorno in cui è nata, laurea: bool, laureaVista: giorno, corso: { inizio, anni } }
     → candidate di oggi: [{ n, chiave, d (giorno del fatto), fino (ultimo giorno buono) }] */
  function candidate(F, visti) {
    const oggi = F.oggi, out = [], V = visti || {};
    const metti = (n, d, fino, rif) => { if (!D.test(d || '')) return; const chiave = String(n) + (RIPETONO.has(n) && rif ? ':' + rif : ''); out.push({ n, chiave, d, fino: fino || d }); };
    const min = L => (L || []).filter(x => D.test(x || '')).sort()[0] || '';
    const breve = d => piu(d, 3), lungo = d => piu(d, 14);
    if (D.test(F.inizio || '')) metti(1, F.inizio);
    metti(2, min(F.sessioni));
    metti(3, min((F.errori || []).map(e => e && e.at)));
    metti(4, min(F.amici));
    if ((F.notte || []).includes(oggi)) metti(5, oggi);
    const ch = (F.errori || []).map(e => e && e.chiuso).filter(x => D.test(x || '')).sort(); if (ch.length >= 10) metti(6, ch[9]);
    if (F.liberoOggi) metti(7, oggi);
    // ritorno: oggi si studia e il giorno di studio prima era almeno 14 giorni fa
    const at = (F.attivita || []).filter(x => D.test(x)).sort();
    if (at.includes(oggi)) { const prima = at.filter(x => x < oggi).pop(); if (prima && giorni(prima, oggi) >= 14) metti(8, oggi, oggi, oggi); }
    if (F.dueEsamiOggi) metti(9, oggi);
    for (const [k, d] of Object.entries(F.appelli || {})) {
      if (!D.test(d || '')) continue;
      if (giorni(oggi, d) === 1) metti(10, oggi, oggi, k + ':' + d);
      if (d === oggi && (F.ora == null || F.ora < 14)) metti(11, oggi, oggi, k + ':' + d);
    }
    const T = (F.tentativi || []).filter(t => t && D.test(t.d || ''));
    for (const t of T) if (t.esito === 'attesa') { const d = t.ts ? new Date(+t.ts).toISOString().slice(0, 10) : t.d; metti(12, d, piu(d, 1), t.id + ':' + t.d); }
    const sup = (F.superati || []).filter(s => s && D.test(s.d || '')).sort((a, b) => a.d.localeCompare(b.d));
    if (sup.length) metti(13, sup[0].d, lungo(sup[0].d));
    const male = T.filter(t => MALE.has(t.esito)).sort((a, b) => a.d.localeCompare(b.d))[0]; if (male) metti(14, male.d, lungo(male.d));
    const rip = sup.find(s => T.some(t => t.id === s.k && t.d < s.d && (MALE.has(t.esito) || t.esito === 'rifiutato'))); if (rip) metti(15, rip.d, lungo(rip.d));
    const rif = T.filter(t => t.esito === 'rifiutato').sort((a, b) => a.d.localeCompare(b.d))[0]; if (rif) metti(16, rif.d, breve(rif.d));
    if (F.tirocinio) metti(17, F.tirocinio, breve(F.tirocinio));
    const tot = +F.cfuTotali || 0;
    if (tot > 0) { let c = 0; for (const s of sup) { c += +s.cfu || 0; if (c * 2 >= tot) { metti(18, s.d, breve(s.d)); break; } } }
    if (D.test(F.inizio || '')) metti(19, piu(F.inizio, 365));
    if (sup.length && !(F.esami || []).length && !F.laurea) { const u = sup[sup.length - 1]; metti(20, u.d, lungo(u.d)); }
    if (F.tesi) metti(21, F.tesi, breve(F.tesi));
    if (F.laurea && D.test(F.laureaVista || '')) {
      metti(22, F.laureaVista, lungo(F.laureaVista));
      const v22 = V['22'];
      if (v22 && v22.s === 'vista') {
        metti(23, piu(v22.d, 1), lungo(v22.d));
        const v23 = V['23'], c = F.corso || {};
        if (v23 && v23.s === 'vista' && D.test(c.inizio || '') && +c.anni > 0 && giorni(c.inizio, F.laureaVista) > Math.round(+c.anni * 365.25) + 60) metti(24, piu(v23.d, 1), lungo(v23.d));
      }
    }
    return out.filter(c => (!F.modo || F.modo === 'studente' || PIENO.has(c.n)));
  }
  // quello che si segna prima di scegliere: il giorno della laurea e la scena di partenza, vista in web/gioco/inizio.js
  const segna = {
    serve: (s, F) => (F.laurea && !s.laurea) || (s.scena && s.inizio && !s.scene['1']),
    fai(x, F, d) {
      if (F.laurea && !x.laurea) x.laurea = d;
      if (x.scena && x.inizio && !x.scene['1']) x.scene['1'] = { n: 1, d: x.inizio, v: 0, s: 'vista', c: true };   // la scena di partenza
    }
  };
  /* le immagini: elementi del gioco (A: quelli comuni a tutti i mondi, da web/gioco/scene.js) */
  const terra = '<path d="M0 74 Q40 68 80 72 T160 70 V90 H0 Z" class="gi-sc-terra"/>';
  const monte = (x, w, h, cl) => `<path d="M${x - w / 2} 74 L${x} ${74 - h} L${x + w / 2} 74 Z" class="${cl || 'gi-sc-monte'}"/>`;
  function pezzi(A) {
    const { chi, ogg, dubbio, finestra, fuoco } = A;
    const casa = (x, y, accese) => `<g transform="translate(${x} ${y})"><path d="M-14 0 V-14 L0 -24 L14 -14 V0 Z" class="gi-casa"/>${[0, 1].map(i => finestra(-10 + i * 11, -12, accese > i ? 3 : 0)).join('')}</g>`;
    const fiume = () => `<rect y="70" width="160" height="20" class="gi-fiume"/><path d="M0 78 q5 -2 10 0 t10 0 t10 0 t10 0 t10 0 t10 0 t10 0 t10 0 t10 0 t10 0 t10 0 t10 0 t10 0 t10 0 t10 0 t10 0" class="gi-onda"/>`;
    return {
      1: () => terra + chi(70, 52) + ogg('zaino', 92, 50, 20) + ogg('sasso', 112, 58, 14),
      2: () => terra + casa(110, 72, 1) + chi(60, 52),
      3: () => terra + chi(50, 52) + dubbio(110, 58, 1),
      4: () => terra + chi(70, 52) + dubbio(96, 62, 0.7),
      5: () => terra + fuoco(104, 72) + chi(64, 52, 0.55, 'stanco'),
      6: () => terra + chi(62, 52) + ogg('lanterna', 92, 40, 28, 3),
      7: () => terra + '<path d="M10 86 Q60 70 90 74 T150 60" class="mp-sent"/>' + chi(40, 56, 0.5, 'fermo'),
      8: () => terra + casa(118, 72, 1) + chi(52, 52) + ogg('corda', 80, 52, 20),
      9: () => terra + '<path d="M10 86 Q50 74 80 72 M10 70 Q50 70 80 72 L150 64" class="mp-sent"/>' + ogg('scarponi', 64, 52, 22, 1),
      10: () => terra + casa(28, 72, 2) + casa(58, 72, 2) + chi(118, 52),
      11: () => terra + monte(120, 50, 30) + chi(64, 52) + ogg('bussola', 92, 52, 18),
      12: () => fiume() + chi(48, 48),
      13: () => terra + chi(70, 50) + ogg('sciarpa', 94, 48, 24, 1),
      14: () => terra + fuoco(102, 72) + ogg('mantello', 50, 50, 24),
      15: () => terra + chi(64, 50) + ogg('mantello', 94, 46, 26, 4),
      16: () => fiume() + '<path d="M20 64 H140" class="gi-corda"/>' + [0, 1, 2, 3, 4, 5, 6].map(i => `<rect x="${24 + i * 16}" y="62" width="12" height="6" rx="1" class="gi-asse"/>`).join(''),
      17: () => terra + casa(110, 72, 2) + chi(60, 52) + ogg('bussola', 82, 54, 16),
      18: () => terra + monte(80, 120, 60) + `<circle cx="80" cy="44" r="4" class="gi-sc-meta"/>` + chi(80, 40, 0.35),
      19: () => terra + ogg('scarponi', 50, 54, 20, 60) + ogg('scarponi', 86, 54, 20, 1),
      20: () => terra + chi(60, 52) + ogg('chiave', 90, 52, 20),
      21: () => terra + chi(60, 52) + ogg('taccuino', 90, 50, 22, 1),
      22: () => terra + monte(80, 150, 50) + '<path d="M74 24 h12 l-2 -5 h-8 Z M76 19 h8 l-2 -4 h-4 Z" class="gi-sc-pietre"/>' + chi(54, 22, 0.4),
      23: () => monte(30, 60, 30, 'gi-sc-lontano') + monte(80, 70, 40, 'gi-sc-lontano') + monte(130, 60, 26, 'gi-sc-spento') + terra,
      24: () => terra + chi(60, 52) + ogg('scarponi', 90, 54, 20, 100),
    };
    const NOTTE = new Set([1, 3, 5, 8, 10, 14, 23]);
  }
  const NOTTE = new Set([1, 3, 5, 8, 10, 14, 23]);
  const scene = { TESTI, TITOLI, ORDINE, RIPETONO, ASPETTANO, QUIETE, PIENO, INIZIO: 1, NOTTE, candidate, segna, pezzi };

  /* ---------- da dove si comincia (docs/GIOCO.md, 3) ---------- */
  const SCENE = {
    prato: ['Nel prato, al buio.'],
    meta: ['Ti svegli a metà strada. Non ricordi di aver dormito.', 'Sotto di te ci sono delle luci. Le conti. Sono tue.'],
    poco: ['La cima è vicina.', 'Da qui si vede quasi tutta la strada.'],
    ritorno: ['La montagna si riaccende piano.', 'Nello zaino c\'è una corda.'],
    altra: ['Vieni da un\'altra montagna.', 'Le luci che hai portato restano accese.'],
    magistrale: ['Una montagna nuova.', 'Quella di prima è accesa, laggiù.']
  };
  const INIZIATO = 'Perché hai iniziato?', CONTINUARE = 'Hai già fatto tutta questa strada. Che cosa ti fa continuare?';
  const biglietto = (p, sup) => p === 'prato' || p === 'magistrale' ? INIZIATO : p === 'poco' ? 'Che cosa ti mancherà?' : p === 'ritorno' && !sup ? INIZIATO : CONTINUARE;
  const inizio = { SCENE, biglietto };

  return { id: 'montagna', modo: 'studente', momento, finestra, case_, lampione, passaggio, scene, inizio };
});
