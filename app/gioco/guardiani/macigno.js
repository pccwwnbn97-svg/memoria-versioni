/* Guardiano Macigno (tutto il resto): pietra, con i colori dell'esame. Disegno originale: pietre impilate (un ometto di
   sassi), la più grande per corpo, muschio in cima. */
(function (R) {
  R.macigno = {
    volto: { x: 0, y: -30 }, corpo: { x: -26, y: -10, w: 52, h: 46 },
    disegna: p => `<path d="M-24 50 Q-30 40 -20 36 H20 Q30 40 24 50 Z" fill="${p.c}" class="gg-masso scuro"/>
      <path d="M-30 14 Q-32 -8 -12 -12 H12 Q32 -8 30 14 Q30 38 0 40 Q-30 38 -30 14 Z" fill="${p.c}" class="gg-masso"/>
      <path d="M-18 2 q6 -4 12 0 M8 18 q6 -3 12 1 M-10 26 q4 -2 8 0" class="gg-righe"/>
      <path d="M-30 4 Q-42 14 -38 28 M30 4 Q42 14 38 28" fill="none" stroke="${p.c}" class="gg-braccio-masso"/>
      <path d="M-16 -30 Q-18 -46 0 -46 Q18 -46 16 -30 Q16 -16 0 -15 Q-16 -16 -16 -30 Z" fill="${p.c}" class="gg-testa masso"/>
      <path d="M-10 -45 q4 -5 9 -2 q4 -4 9 0" class="gg-muschio"/>`
  };
})(window.GIOCO_GUARDIANI_FORME = window.GIOCO_GUARDIANI_FORME || {});
