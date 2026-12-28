/* Personaggio: il neurone (di partenza). Disegno originale. Corpo centrato in 0,0; testa e corpo sono una cosa sola (il soma).
   p: { c: colore, occhi: 'aperti'|'felici'|'stanchi', gambe: 'ferme'|'passo'|'sedute' } */
(function (R) {
  R.neurone = {
    nome: 'Neurone', punti: { occhi: -7, testa: -17, collo: 8, piedi: 19, fianco: 13 }, colore: '#e07a5f',
    disegna: p => `<path d="M-9 -10 L-18 -19 M-18 -19 L-23 -17 M-18 -19 L-18 -25 M9 -11 L17 -21 M17 -21 L22 -22 M-1 -16 L-2 -26 M10 2 L19 5 M19 5 L22 9" class="gp-linea"/>
      <circle cx="0" cy="-4" r="13" fill="${p.c}" class="gp-corpo"/>${p.occhiHtml(0, -7, 4)}<path d="M-3 1 Q0 ${p.occhi === 'stanchi' ? 1 : 4} 3 1" class="gp-bocca"/>
      ${p.gambe === 'sedute' ? '<path d="M-6 8 Q-9 14 -3 15 M6 8 Q9 14 3 15" class="gp-linea"/>' : p.gambe === 'passo' ? '<path d="M-4 9 L-8 19 M4 9 L7 17" class="gp-linea"/>' : '<path d="M-4 9 L-5 19 M4 9 L5 19" class="gp-linea"/>'}`
  };
})(window.GIOCO_SPECIE = window.GIOCO_SPECIE || {});
