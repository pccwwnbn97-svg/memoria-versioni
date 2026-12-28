/* Personaggio: la rana. Disegno originale. */
(function (R) {
  R.rana = {
    nome: 'Rana', punti: { occhi: -13, testa: -17, collo: 2, piedi: 18, fianco: 12 }, colore: '#6aa84f',
    disegna: p => `<circle cx="-6" cy="-13" r="5" fill="${p.c}" class="gp-corpo"/><circle cx="6" cy="-13" r="5" fill="${p.c}" class="gp-corpo"/>
      <ellipse cx="0" cy="-3" rx="13" ry="9" fill="${p.c}" class="gp-corpo"/>
      <circle cx="-6" cy="-13" r="3" class="gp-bianco"/><circle cx="6" cy="-13" r="3" class="gp-bianco"/>${p.occhiHtml(0, -13, 6)}
      <path d="M-6 0 Q0 ${p.occhi === 'stanchi' ? 1 : 4} 6 0" class="gp-bocca"/>
      <ellipse cx="0" cy="9" rx="9" ry="6" fill="${p.c}" class="gp-corpo"/><ellipse cx="0" cy="10" rx="5" ry="3.5" class="gp-pancia"/>
      ${p.gambe === 'sedute' ? '<path d="M-9 12 q-5 3 -1 5 h4 M9 12 q5 3 1 5 h-4" class="gp-linea"/>' : p.gambe === 'passo' ? '<path d="M-5 14 l-5 5 h3 M5 14 l3 4 h3" class="gp-linea"/>' : '<path d="M-5 14 l-2 4 h-3 M5 14 l2 4 h3" class="gp-linea"/>'}`
  };
})(window.GIOCO_SPECIE = window.GIOCO_SPECIE || {});
