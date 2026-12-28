/* Le scene (PLAN-8, punto 4; docs/GIOCO.md, 8).
   - Le 24 scene del documento, con i loro testi; la 8, la 10, la 11 e la 12 si ripetono con parole diverse (quattro varianti).
   - Partono solo da fatti veri (sessioni, errori, Dubbi, appelli, esiti, CFU, tirocinio, tesi, laurea).
   - Al massimo una al giorno, mai mentre si studia (né durante una sessione, né nelle pagine di studio), mai come notifica:
     una scheda nella Home, sopra la mappa, che si chiude con un tocco.
   - Se ne capitano due, vince la più importante; l'altra si salta, tranne esame superato, laurea ed esame andato male, che
     aspettano il primo giorno libero. Quelle passate non partono in ritardo: ognuna vale solo il suo giorno (gli esiti
     d'esame, che si segnano spesso dopo, per tre giorni; quelle che aspettano, per due settimane).
   - La 14 e la 16: niente animazioni né suoni, e niente altro quel giorno (nessun oggetto, nessun invito).
   - Si rileggono da «Le pagine», nello zaino. Ogni scena ha una piccola immagine fatta con gli elementi del gioco.
   - Dottorato e Curiosi: solo le scene dalla 2 alla 8.
   Puro: candidate(fatti) → scegli(candidate, visti, oggi). Nel browser: fatti dai dati veri, scheda, pagine. */
(function (root, f) { const S = f(); if (typeof module === 'object' && module.exports) module.exports = S; else root.GIOCO_SCENE = S; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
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
  const RANGO = Object.fromEntries(ORDINE.map((n, i) => [n, i]));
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
  /* oggi: quale scena (al massimo una), quali si saltano. visti: stato.scene.
     → { scena: {n, chiave, v} | null, salta: [chiavi], primo: bool (la 1 si segna da sola: è la scena di partenza) } */
  function scegli(C, visti, oggi) {
    const V = visti || {}, out = { scena: null, salta: [] };
    const oggiGia = Object.entries(V).find(([, x]) => x.d === oggi && x.s === 'vista');
    if (oggiGia) return Object.assign(out, { scena: { n: oggiGia[1].n, chiave: oggiGia[0], v: oggiGia[1].v, gia: true } });
    const buone = C.filter(c => !V[c.chiave] && c.n !== 1 && c.d <= oggi && oggi <= c.fino).sort((a, b) => RANGO[a.n] - RANGO[b.n]);
    if (!buone.length) return out;
    const s = buone[0], volte = Object.values(V).filter(x => x.n === s.n && x.s === 'vista').length;
    out.scena = { n: s.n, chiave: s.chiave, v: RIPETONO.has(s.n) ? volte % TESTI[s.n].length : 0 };
    // le altre di oggi: si saltano, tranne quelle che aspettano (e quelle che valgono anche domani per conto loro)
    for (const c of buone.slice(1)) if (!ASPETTANO.has(c.n)) out.salta.push(c.chiave);
    return out;
  }
  const testo = (n, v) => (TESTI[n] || [[]])[Math.min(v || 0, (TESTI[n] || [[]]).length - 1)];
  const quieta = n => QUIETE.has(n);

  const api = { TESTI, TITOLI, ORDINE, RIPETONO, ASPETTANO, QUIETE, PIENO, candidate, scegli, testo, quieta };
  if (typeof window === 'undefined' || !window.document) return api;

  /* ---------- nel browser ---------- */
  const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
  const G = window.GIOCO;
  if (!G) return api;
  const oggiD = () => G.oggi();
  const modo = () => (window.LAB && window.LAB.mode) || 'studente';
  const localeD = ts => { const t = new Date(+ts); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); };
  let inSessione = false;
  window.addEventListener('piano-phase', e => { const i = +e.detail; inSessione = i >= 0 && i < 5; if (!inSessione) setTimeout(mostra, 0); });

  function fatti() {
    const oggi = oggiD(), PI = window.PIANO, st = (PI && PI.st) || {}, s = G.stato();
    let F = {}; try { F = window.GIOCO_FATTI ? window.GIOCO_FATTI.fatti(oggi) : {}; } catch (e) { F = {}; }
    const notte = [];
    for (const R of Object.values(st.sedute || {})) for (const r of Object.values(R || {})) if (r && r.ts && (r.esito === 'ok' || r.esito === 'half')) { const h = new Date(+r.ts).getHours(); if (h < 5) notte.push(localeD(r.ts)); }
    const errori = Object.values(st.weak || {}).filter(Boolean).map(e => ({ at: D.test(e.at || '') ? e.at : (D.test(e.d || '') ? e.d : ''), chiuso: D.test(e.chiuso || '') ? e.chiuso : '' }));
    let liberoOggi = false, dueEsamiOggi = false;
    try {
      const S = (PI && PI.P && PI.P.sess) || {}, L = S[oggi] || [];
      dueEsamiOggi = new Set(L.map(x => x.id)).size >= 2;
      const prossimi = Object.keys(S).filter(d => d > oggi && giorni(oggi, d) <= 14 && (S[d] || []).length).length;
      liberoOggi = !L.length && prossimi > 0;
    } catch (e) { /* senza piano */ }
    const appelli = {};
    try { for (const k of F.esami || []) { const d = PI.dateOf ? PI.dateOf(k) : ''; if (D.test(d || '')) appelli[k] = d; } } catch (e) { /* niente */ }
    let tirocinio = '';
    try { const A = (window.LAB && window.LAB.tirStore && window.LAB.tirStore.data && window.LAB.tirStore.data.a) || {}; tirocinio = Object.values(A).flatMap(x => (x && x.ore) || []).map(o => o && o.d).filter(d => D.test(d || '')).sort()[0] || ''; } catch (e) { /* niente */ }
    let tesi = '';
    try { const L = PI && PI.lavori && PI.lavori.tutti ? PI.lavori.tutti('tesi') : []; const c = L.map(v => +v.creato).filter(Boolean).sort((a, b) => a - b)[0]; if (c) tesi = localeD(c); } catch (e) { /* niente */ }
    const P = window.NS_PROFILE || {}, anni = (+F.cfuTotali || 0) / 60;
    return {
      oggi, ora: new Date().getHours(), inizio: s.inizio, modo: modo(),
      sessioni: F.sessioni || [], notte, errori, amici: Object.values(s.amici || {}).map(a => a.d), liberoOggi, dueEsamiOggi, attivita: F.attivita || [],
      appelli, tentativi: F.tentativi || [], superati: F.superati || [], esami: F.esami || [], cfuTotali: F.cfuTotali || 0,
      tirocinio, tesi, laurea: !!F.laurea, laureaVista: s.laurea || (F.laurea ? oggi : ''), corso: { inizio: D.test(P.inizio || '') ? P.inizio : '', anni },
    };
  }
  // la scelta di oggi, segnata nello stato del gioco (una volta: chi riapre l'app vede la stessa)
  function oggi() {
    if (!G.acceso()) return null;
    const F = fatti(), s = G.stato(), d = F.oggi;
    const C = candidate(F, s.scene), r = scegli(C, s.scene, d);
    const serve = (F.laurea && !s.laurea) || (s.scena && s.inizio && !s.scene['1']) || r.salta.length || (r.scena && !r.scena.gia);
    if (serve) G.cambia(x => {
      x.scene = x.scene || {};
      if (F.laurea && !x.laurea) x.laurea = d;
      if (x.scena && x.inizio && !x.scene['1']) x.scene['1'] = { n: 1, d: x.inizio, v: 0, s: 'vista', c: true };   // la scena di partenza
      for (const k of r.salta) if (!x.scene[k]) x.scene[k] = { n: +k.split(':')[0], d, v: 0, s: 'saltata', c: true };
      if (r.scena && !r.scena.gia && !x.scene[r.scena.chiave]) x.scene[r.scena.chiave] = { n: r.scena.n, d, v: r.scena.v, s: 'vista', c: false };
      return x;
    });
    return r.scena;
  }
  // quieto: oggi c'è la 14 o la 16 (niente oggetti, niente inviti)
  const quieto = () => { try { const s = G.stato(), d = oggiD(); return Object.values(s.scene || {}).some(x => x.d === d && x.s === 'vista' && QUIETE.has(x.n)); } catch (e) { return false; } };

  /* ---------- le immagini: elementi del gioco (personaggio, oggetti, Dubbi, finestre, fiume, ponte) ---------- */
  function figura(stato) { const P = window.GIOCO_PERSONAGGI; return P && P.svg ? P.svg(G.stato().pers, stato || 'fermo') : ''; }
  const ogg = (id, x, y, l, liv) => { const O = window.GIOCO_OGGETTI; if (!O) return ''; return O.disegno(id, liv || 1).replace('<svg ', `<svg x="${x}" y="${y}" `).replace(/width="40" height="40"/, `width="${l}" height="${l}"`); };
  const dubbio = (x, y, s) => { const DB = window.GIOCO_DUBBI; return DB ? `<g transform="translate(${x} ${y}) scale(${s || 0.9})" class="gd gd-nebbiolo">${DB.SVG.nebbiolo || Object.values(DB.SVG)[0]}</g>` : ''; };
  const finestra = (x, y, l) => `<rect x="${x}" y="${y}" width="9" height="9" rx="1" class="gi-luce l${l}"/>`;
  const casa = (x, y, accese) => `<g transform="translate(${x} ${y})"><path d="M-14 0 V-14 L0 -24 L14 -14 V0 Z" class="gi-casa"/>${[0, 1].map(i => finestra(-10 + i * 11, -12, accese > i ? 3 : 0)).join('')}</g>`;
  const fuoco = (x, y) => `<g transform="translate(${x} ${y})"><path d="M-9 0 L9 -3 M-9 -3 L9 0" class="gi-legna"/><path d="M0 -4 Q-6 -10 0 -20 Q6 -10 0 -4 Z" class="gi-fiamma"/></g>`;
  const fiume = () => `<rect y="70" width="160" height="20" class="gi-fiume"/><path d="M0 78 q5 -2 10 0 t10 0 t10 0 t10 0 t10 0 t10 0 t10 0 t10 0 t10 0 t10 0 t10 0 t10 0 t10 0 t10 0 t10 0 t10 0" class="gi-onda"/>`;
  const terra = '<path d="M0 74 Q40 68 80 72 T160 70 V90 H0 Z" class="gi-sc-terra"/>';
  const chi = (x, y, s, st) => `<g transform="translate(${x} ${y}) scale(${s || 0.55})">${figura(st)}</g>`;
  const monte = (x, w, h, cl) => `<path d="M${x - w / 2} 74 L${x} ${74 - h} L${x + w / 2} 74 Z" class="${cl || 'gi-sc-monte'}"/>`;
  const PEZZI = {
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
  function immagine(n) {
    let corpo = ''; try { corpo = (PEZZI[n] || PEZZI[1])(); } catch (e) { corpo = terra; }
    return `<svg viewBox="0 0 160 90" width="160" height="90" class="gi-sc-img${NOTTE.has(n) ? ' gi-sc-notte' : ''}" aria-hidden="true"><rect width="160" height="90" class="gi-sc-cielo"/>${corpo}</svg>`;
  }

  /* ---------- la scheda nella Home (mai nelle pagine di studio, mai durante una sessione) ---------- */
  function host() {
    if (!/^#?(home)?$/.test(location.hash || '')) return null;
    const hm = document.getElementById('hMappa'); if (!hm) return null;
    let b = document.getElementById('giScena');
    if (!b) { b = document.createElement('div'); b.id = 'giScena'; hm.parentNode.insertBefore(b, hm); }
    return b;
  }
  function scheda(sc) {
    const righe = testo(sc.n, sc.v), q = QUIETE.has(sc.n);
    return `<section class="gi gi-scena${q ? ' gi-quieta' : ''}" role="group" aria-label="${H(T('Una pagina'))}">${immagine(sc.n)}<div><p class="gi-sc-t">${righe.map(r => H(T(r))).join('<br>')}</p>
      <div class="row">${sc.n === 23 && window.ZAINOUI ? `<button type="button" class="btn sm" data-znapri="">${H(T('Lascia qualcosa a chi arriva'))}</button>` : ''}<button type="button" class="btn sm" data-gi-scena-chiudi="${H(sc.chiave)}">${H(T('Chiudi'))}</button></div></div></section>`;
  }
  function mostra() {
    const b = document.getElementById('giScena');
    if (!G.acceso() || inSessione) { if (b) b.innerHTML = ''; return; }
    const box = host(); if (!box) { if (b) b.innerHTML = ''; return; }
    let sc = null; try { sc = oggi(); } catch (e) { sc = null; }
    const v = sc && G.stato().scene[sc.chiave];
    if (!sc || !v || v.c) { box.innerHTML = ''; return; }
    box.innerHTML = scheda(sc);
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-gi-scena-chiudi]'); if (!b) return;
    const k = b.dataset.giScenaChiudi;
    G.cambia(x => { if (x.scene && x.scene[k]) x.scene[k].c = true; return x; });
    const box = document.getElementById('giScena'); if (box) box.innerHTML = '';
  });

  /* ---------- «Le pagine», nello zaino: le scene viste, da rileggere ---------- */
  function pagine() {
    const L = Object.entries(G.stato().scene || {}).filter(([, x]) => x.s === 'vista').sort((a, b) => a[1].d.localeCompare(b[1].d) || a[1].n - b[1].n);
    const extra = (window.GIOCO_FOGLI && window.GIOCO_FOGLI.zaino ? window.GIOCO_FOGLI.zaino() : '') + (window.COMPAGNI && window.COMPAGNI.pagine ? window.COMPAGNI.pagine() : '');
    if (!L.length && !extra) return '';
    const q = d => { try { return new Date(d + 'T12:00:00').toLocaleDateString((window.I18N && window.I18N.lang) || 'it', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return d; } };
    return `<div class="gi-pagine"><h3>${H(T('Le pagine'))}</h3>${extra}${L.length ? `<ul class="gi-pag-l">${L.map(([k, x]) => `<li><details><summary>${H(T(TITOLI[x.n]))} <small class="mut">${H(q(x.d))}</small></summary>
      <div class="gi-pag">${immagine(x.n)}<p>${testo(x.n, x.v).map(r => H(T(r))).join('<br>')}</p>${x.n === 23 && window.ZAINOUI ? `<button type="button" class="btn sm" data-znapri="">${H(T('Lascia qualcosa a chi arriva'))}</button>` : ''}</div></details></li>`).join('')}</ul>` : ''}</div>`;
  }

  const giro = () => { if (document.defaultView) mostra(); };
  window.addEventListener('hashchange', () => setTimeout(giro, 0));
  window.addEventListener('memoria-gioco', () => setTimeout(giro, 0));
  window.addEventListener('memoria-mappa', () => setTimeout(giro, 0));
  setTimeout(giro, 0);
  return Object.assign(api, { oggi, quieto, mostra, pagine, immagine, fatti });
});
