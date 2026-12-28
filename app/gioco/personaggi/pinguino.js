/* Personaggio: il pinguino. Disegno originale. */
(function (R) {
  R.pinguino = {
    nome: 'Pinguino', punti: { occhi: -10, testa: -21, collo: -2, piedi: 20, fianco: 11 }, colore: '#2f3e57',
    disegna: p => `<ellipse cx="0" cy="-1" rx="12" ry="18" fill="${p.c}" class="gp-corpo"/>
      <path d="M-8 -12 Q0 -20 8 -12 Q10 4 0 15 Q-10 4 -8 -12 Z" class="gp-bianco"/>${p.occhiHtml(0, -10, 4)}
      <path d="M-2.5 -6 L0 -2.5 L2.5 -6 Z" class="gp-becco-giallo"/>
      <path d="M-12 -4 Q-18 4 -13 9 M12 -4 Q18 4 13 9" class="gp-ali" stroke="${p.c}"/>
      ${p.gambe === 'sedute' ? '<path d="M-6 16 h-5 M6 16 h5" class="gp-zampe"/>' : p.gambe === 'passo' ? '<path d="M-4 17 l-4 3 h3 M4 17 l2 3 h4" class="gp-zampe"/>' : '<path d="M-4 17 v3 h-3 M4 17 v3 h3" class="gp-zampe"/>'}`
  };
})(window.GIOCO_SPECIE = window.GIOCO_SPECIE || {});
