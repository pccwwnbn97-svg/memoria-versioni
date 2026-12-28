/* Personaggio: la volpe. Disegno originale. */
(function (R) {
  R.volpe = {
    nome: 'Volpe', punti: { occhi: -8, testa: -18, collo: 6, piedi: 22, fianco: 9 }, colore: '#e8833a',
    disegna: p => `<path d="M10 6 Q24 2 22 -8 Q18 2 10 1 Z" fill="${p.c}" class="gp-corpo"/><path d="M22 -8 Q21 -3 17 -1" class="gp-punta"/>
      <path d="M-11 -12 L-9 -23 L-3 -15 Z M11 -12 L9 -23 L3 -15 Z" fill="${p.c}" class="gp-corpo"/>
      <path d="M-12 -10 Q0 -20 12 -10 Q13 0 0 6 Q-13 0 -12 -10 Z" fill="${p.c}" class="gp-corpo"/><path d="M-7 -2 Q0 4 7 -2 Q4 6 0 7 Q-4 6 -7 -2 Z" class="gp-pancia"/>
      ${p.occhiHtml(0, -8, 4.5)}<circle cx="0" cy="3" r="1.6" class="gp-naso"/>
      <ellipse cx="0" cy="12" rx="8" ry="7" fill="${p.c}" class="gp-corpo"/>
      ${p.gambe === 'sedute' ? '<path d="M-5 17 h-4 M5 17 h4" class="gp-zampe"/>' : p.gambe === 'passo' ? '<path d="M-4 18 l-3 4 M4 18 l2 4" class="gp-zampe"/>' : '<path d="M-4 18 v4 M4 18 v4" class="gp-zampe"/>'}`
  };
})(window.GIOCO_SPECIE = window.GIOCO_SPECIE || {});
