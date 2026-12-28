/* Personaggio: il cane. Disegno originale. */
(function (R) {
  const zampe = (g, y) => g === 'sedute' ? `<path d="M-6 ${y} h-4 M6 ${y} h4" class="gp-linea"/>` : g === 'passo' ? `<path d="M-4 ${y} l-3 5 M4 ${y} l2 5" class="gp-linea"/>` : `<path d="M-4 ${y} v5 M4 ${y} v5" class="gp-linea"/>`;
  R.cane = {
    nome: 'Cane', punti: { occhi: -8, testa: -18, collo: 3, piedi: 21, fianco: 10 }, colore: '#c49a6c',
    disegna: p => `<path d="M8 8 q8 -2 9 -9" class="gp-coda" stroke="${p.c}"/>
      <ellipse cx="0" cy="-7" rx="11" ry="11" fill="${p.c}" class="gp-corpo"/>
      <path d="M-10 -14 Q-17 -8 -13 2 Q-9 -2 -8 -10 Z M10 -14 Q17 -8 13 2 Q9 -2 8 -10 Z" class="gp-orecchio"/>
      ${p.occhiHtml(0, -9, 4)}<ellipse cx="0" cy="-2" rx="5" ry="3.5" class="gp-pancia"/><circle cx="0" cy="-3.5" r="1.8" class="gp-naso"/>
      <ellipse cx="0" cy="10" rx="8" ry="7" fill="${p.c}" class="gp-corpo"/>${zampe(p.gambe, 16)}`
  };
})(window.GIOCO_SPECIE = window.GIOCO_SPECIE || {});
