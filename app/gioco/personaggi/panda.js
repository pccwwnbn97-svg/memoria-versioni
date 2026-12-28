/* Personaggio: il panda. Disegno originale. Il colore scelto va sulle macchie. */
(function (R) {
  const zampe = (g, y, c) => g === 'sedute' ? `<ellipse cx="-7" cy="${y + 1}" rx="4" ry="2.5" fill="${c}"/><ellipse cx="7" cy="${y + 1}" rx="4" ry="2.5" fill="${c}"/>` : g === 'passo' ? `<path d="M-4 ${y} l-3 5 M4 ${y} l2 5" class="gp-grosse" stroke="${c}"/>` : `<path d="M-4 ${y} v5 M4 ${y} v5" class="gp-grosse" stroke="${c}"/>`;
  R.panda = {
    nome: 'Panda', punti: { occhi: -8, testa: -19, collo: 3, piedi: 21, fianco: 11 }, colore: '#3d3a4a',
    disegna: p => `<circle cx="-9" cy="-15" r="4" fill="${p.c}" class="gp-corpo"/><circle cx="9" cy="-15" r="4" fill="${p.c}" class="gp-corpo"/>
      <circle cx="0" cy="-7" r="12" class="gp-bianco"/>
      <ellipse cx="-4.5" cy="-8" rx="3.5" ry="4" fill="${p.c}" transform="rotate(-20 -4.5 -8)"/><ellipse cx="4.5" cy="-8" rx="3.5" ry="4" fill="${p.c}" transform="rotate(20 4.5 -8)"/>
      <g class="gp-occhi-chiari">${p.occhiHtml(0, -8, 4.5)}</g><ellipse cx="0" cy="-2.5" rx="1.8" ry="1.2" class="gp-naso"/>
      <ellipse cx="0" cy="10" rx="9" ry="8" class="gp-bianco"/><path d="M-9 6 Q-12 10 -8 13 M9 6 Q12 10 8 13" class="gp-grosse" stroke="${p.c}"/>${zampe(p.gambe, 16, p.c)}`
  };
})(window.GIOCO_SPECIE = window.GIOCO_SPECIE || {});
