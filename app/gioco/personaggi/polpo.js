/* Personaggio: il polpo. Disegno originale. I tentacoli fanno da gambe. */
(function (R) {
  R.polpo = {
    nome: 'Polpo', punti: { occhi: -8, testa: -21, collo: 3, piedi: 18, fianco: 12 }, colore: '#d36b8a',
    disegna: p => `<path d="M-12 -2 Q-13 -22 0 -21 Q13 -22 12 -2 Z" fill="${p.c}" class="gp-corpo"/>${p.occhiHtml(0, -8, 4.5)}
      <path d="M-2.5 -2 Q0 ${p.occhi === 'stanchi' ? -2 : 0} 2.5 -2" class="gp-bocca"/>
      ${(p.gambe === 'sedute' ? [-10, -5, 0, 5, 10].map(x => `<path d="M${x} -2 q${x / 3} 8 ${x / 2 + 4} 6" stroke="${p.c}" class="gp-tentacolo"/>`)
        : p.gambe === 'passo' ? [-10, -5, 0, 5, 10].map((x, i) => `<path d="M${x} -2 q${i % 2 ? 4 : -4} 10 ${i % 2 ? -1 : 2} 18" stroke="${p.c}" class="gp-tentacolo"/>`)
        : [-10, -5, 0, 5, 10].map((x, i) => `<path d="M${x} -2 q${i % 2 ? 3 : -3} 10 ${x / 4} 18" stroke="${p.c}" class="gp-tentacolo"/>`)).join('')}`
  };
})(window.GIOCO_SPECIE = window.GIOCO_SPECIE || {});
