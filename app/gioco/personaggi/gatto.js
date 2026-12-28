/* Personaggio: il gatto. Disegno originale. */
(function (R) {
  const zampe = (g, y) => g === 'sedute' ? `<path d="M-6 ${y} h-4 M6 ${y} h4" class="gp-linea"/>` : g === 'passo' ? `<path d="M-4 ${y} l-3 5 M4 ${y} l2 5" class="gp-linea"/>` : `<path d="M-4 ${y} v5 M4 ${y} v5" class="gp-linea"/>`;
  R.gatto = {
    nome: 'Gatto', punti: { occhi: -8, testa: -19, collo: 2, piedi: 20, fianco: 10 }, colore: '#9e9e9e',
    disegna: p => `<path d="M9 10 Q20 8 17 -4" class="gp-coda" stroke="${p.c}"/>
      <path d="M-11 -10 L-10 -21 L-3 -15 Z M11 -10 L10 -21 L3 -15 Z" fill="${p.c}" class="gp-corpo"/>
      <ellipse cx="0" cy="-7" rx="12" ry="10" fill="${p.c}" class="gp-corpo"/>${p.occhiHtml(0, -8, 4.5)}
      <path d="M-1.5 -3.5 h3 l-1.5 1.8 Z" class="gp-naso"/><path d="M-6 -3 h-6 M-6 -1 h-6 M6 -3 h6 M6 -1 h6" class="gp-baffi"/>
      <ellipse cx="0" cy="9" rx="8" ry="7" fill="${p.c}" class="gp-corpo"/>${zampe(p.gambe, 15)}`
  };
})(window.GIOCO_SPECIE = window.GIOCO_SPECIE || {});
