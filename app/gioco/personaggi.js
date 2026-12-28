/* Personaggi del gioco (PLAN-7, punto 9). Ogni specie è in un file suo (web/gioco/personaggi/*.js, disegni originali)
   e dice dove stanno occhi, testa, collo, piedi e fianco: così gli oggetti indossati vanno bene su tutti.
   Stati: fermo, cammina, contento, stanco, seduto (occhi e gambe cambiano). Lo stesso personaggio sta sulla mappa,
   sul ponte e nella Home. Non parla mai. */
(function () {
  'use strict';
  const SP = window.GIOCO_SPECIE || {};
  const SCELTE = ['neurone', 'gufo', 'volpe', 'robot', 'gatto', 'cane', 'panda', 'rana', 'polpo', 'pinguino'].filter(k => SP[k]);
  const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const COLORI = ['#e07a5f', '#8d6e63', '#e8833a', '#6c8ebf', '#81b29a', '#9c89b8', '#f2cc8f', '#5fa8d3'];
  const STATI = {
    fermo: { occhi: 'aperti', gambe: 'ferme' }, cammina: { occhi: 'aperti', gambe: 'passo' },
    contento: { occhi: 'felici', gambe: 'ferme' }, stanco: { occhi: 'stanchi', gambe: 'ferme' }, seduto: { occhi: 'aperti', gambe: 'sedute' }
  };
  function occhiHtml(stato) {
    return (x, y, d) => stato === 'felici' ? `<path d="M${x - d - 2} ${y + 1} q2 -3 4 0 M${x + d - 2} ${y + 1} q2 -3 4 0" class="gp-tratto"/>`
      : stato === 'stanchi' ? `<path d="M${x - d - 2} ${y} h4 M${x + d - 2} ${y} h4" class="gp-tratto"/>`
      : `<circle cx="${x - d}" cy="${y}" r="1.8" class="gp-occhio"/><circle cx="${x + d}" cy="${y}" r="1.8" class="gp-occhio"/>`;
  }
  // oggetti che si vedono addosso (gli altri stanno nello zaino)
  const ADDOSSO = {
    mantello: q => `<path d="M${-q.fianco + 2} ${q.collo - 2} L${-q.fianco - 6} ${q.piedi - 2} L${q.fianco + 6} ${q.piedi - 2} L${q.fianco - 2} ${q.collo - 2} Z" class="go-mantello"/>`,
    zaino: q => `<rect x="${-q.fianco - 7}" y="${q.collo - 10}" width="8" height="11" rx="2.5" class="go-zaino"/><path d="M${-q.fianco} ${q.collo - 8} l5 -2" class="go-cinghia"/>`,
    sciarpa: q => `<path d="M-8 ${q.collo} Q0 ${q.collo + 4} 8 ${q.collo} M5 ${q.collo + 1} l2 7" class="go-sciarpa"/>`,
    occhiali: q => `<circle cx="-4" cy="${q.occhi}" r="3.6" class="go-occhiali"/><circle cx="4" cy="${q.occhi}" r="3.6" class="go-occhiali"/><path d="M-0.4 ${q.occhi} h0.8" class="go-occhiali"/>`,
    scarponi: (q, liv) => `<rect x="-9" y="${q.piedi - 2}" width="7" height="4" rx="1.5" class="go-scarponi${liv >= 50 ? ' consumati' : ''}"/><rect x="2" y="${q.piedi - 2}" width="7" height="4" rx="1.5" class="go-scarponi${liv >= 50 ? ' consumati' : ''}"/>`,
    lanterna: q => `<path d="M${q.fianco + 1} ${q.collo} v4" class="go-cinghia"/><rect x="${q.fianco - 2}" y="${q.collo + 4}" width="6" height="7" rx="1.5" class="go-lanterna"/>`,
    tocco: q => `<path d="M-9 ${q.testa - 1} L0 ${q.testa - 5} L9 ${q.testa - 1} L0 ${q.testa + 3} Z" class="go-tocco"/><path d="M7 ${q.testa - 1} v5" class="go-cinghia"/>`
  };
  const DRAGO = '<path d="M-7 4 Q-7 -8 0 -9 Q7 -8 7 4 Q7 9 0 9 Q-7 9 -7 4 Z" class="go-draghetto"/><circle cx="-2.5" cy="-2" r="1.2" class="go-occhio"/><circle cx="2.5" cy="-2" r="1.2" class="go-occhio"/><path d="M-7 -1 l-4 -3 l3 5 M7 -1 l4 -3 l-3 5" class="go-ala"/><path d="M6 6 q6 2 7 -3" class="go-coda-drago"/>';
  const ORDINE = ['mantello', 'zaino', null, 'sciarpa', 'occhiali', 'scarponi', 'lanterna', 'tocco'];   // null = il corpo
  const specie = t => SP[t] || SP.neurone;
  /* svg(pers, stato, oggetti) → <g> centrato in 0,0 (alto circa 50). pers dallo stato del gioco; oggetti { id: … } */
  function svg(pers, stato, oggetti) {
    pers = pers || {};
    const S = specie(pers.tipo), st = STATI[stato] || STATI.fermo, q = S.punti;
    if (oggetti === undefined && window.GIOCO) oggetti = window.GIOCO.stato().oggetti;
    oggetti = oggetti || {};
    const corpo = S.disegna({ c: /^#[0-9a-f]{6}$/i.test(pers.colore || '') ? pers.colore : S.colore, occhi: st.occhi, gambe: st.gambe, occhiHtml: occhiHtml(st.occhi) });
    const parti = ORDINE.map(k => k === null ? corpo : (oggetti[k] && ADDOSSO[k] ? ADDOSSO[k](q, +oggetti[k].liv || 0) : '')).join('');
    // il draghetto: c'è quando l'uovo si è schiuso, cammina accanto e cresce con ogni esame tutto Solido
    const u = oggetti.uovo && (+oggetti.uovo.liv || 0);
    const drago = u ? `<g class="gp-drago" transform="translate(${q.fianco + 10} ${q.piedi - 7}) scale(${(0.32 + 0.06 * Math.min(u, 6)).toFixed(2)})">${DRAGO}</g>` : '';
    return `<g class="gp gp-${H(stato || 'fermo')}" aria-hidden="true">${parti}${drago}</g>`;
  }
  const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
  const nome = pers => (pers && pers.nome) || T(specie(pers && pers.tipo).nome);
  window.GIOCO_PERSONAGGI = { SCELTE, COLORI, STATI, ADDOSSO, svg, nome, specie };
})();
