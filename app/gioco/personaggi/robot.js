/* Personaggio: il robot. Disegno originale. */
(function (R) {
  R.robot = {
    nome: 'Robot', punti: { occhi: -11, testa: -20, collo: 0, piedi: 20, fianco: 12 }, colore: '#6c8ebf',
    disegna: p => `<path d="M0 -20 V-25" class="gp-linea"/><circle cx="0" cy="-26" r="2" class="gp-naso"/>
      <rect x="-12" y="-20" width="24" height="18" rx="5" fill="${p.c}" class="gp-corpo"/><rect x="-8" y="-15" width="16" height="9" rx="3" class="gp-schermo"/>${p.occhiHtml(0, -11, 4)}
      <rect x="-9" y="0" width="18" height="13" rx="3" fill="${p.c}" class="gp-corpo"/><circle cx="0" cy="6" r="2" class="gp-pancia"/>
      <path d="M-9 3 L-15 9 M9 3 L15 9" class="gp-linea"/>
      ${p.gambe === 'sedute' ? '<path d="M-5 13 h-5 M5 13 h5" class="gp-linea"/>' : p.gambe === 'passo' ? '<path d="M-4 13 l-3 7 M4 13 l2 7" class="gp-linea"/>' : '<path d="M-4 13 v7 M4 13 v7" class="gp-linea"/>'}`
  };
})(window.GIOCO_SPECIE = window.GIOCO_SPECIE || {});
