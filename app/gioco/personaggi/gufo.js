/* Personaggio: il gufo. Disegno originale. */
(function (R) {
  R.gufo = {
    nome: 'Gufo', punti: { occhi: -7, testa: -17, collo: 9, piedi: 19, fianco: 13 }, colore: '#8d6e63',
    disegna: p => `<path d="M-12 -16 L-9 -9 L-5 -14 Z M12 -16 L9 -9 L5 -14 Z" fill="${p.c}" class="gp-corpo"/>
      <ellipse cx="0" cy="-2" rx="13" ry="15" fill="${p.c}" class="gp-corpo"/><ellipse cx="0" cy="5" rx="8" ry="8" class="gp-pancia"/>
      <circle cx="-5" cy="-7" r="5" class="gp-disco"/><circle cx="5" cy="-7" r="5" class="gp-disco"/>${p.occhiHtml(0, -7, 5)}
      <path d="M-2 -3 L0 0 L2 -3 Z" class="gp-becco"/><path d="M-13 -2 Q-18 4 -12 9 M13 -2 Q18 4 12 9" class="gp-linea"/>
      ${p.gambe === 'sedute' ? '<path d="M-4 12 h-3 M4 12 h3" class="gp-zampe"/>' : p.gambe === 'passo' ? '<path d="M-4 12 l-3 7 M4 12 l2 6" class="gp-zampe"/>' : '<path d="M-4 12 v7 M4 12 v7" class="gp-zampe"/>'}`
  };
})(window.GIOCO_SPECIE = window.GIOCO_SPECIE || {});
