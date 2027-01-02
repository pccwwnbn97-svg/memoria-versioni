/* Guardiano Radicosta (anatomia, biologia, medicina, neuroscienze): ossa e radici. Disegno originale: costole per corpo,
   radici per piedi, rami sulla testa. */
(function (R) {
  R.radicosta = {
    volto: { x: 0, y: -28 }, corpo: { x: -20, y: -10, w: 40, h: 40 },
    disegna: () => `<path d="M-6 30 Q-10 40 -22 50 M-6 30 Q-6 42 -10 50 M6 30 Q8 42 12 50 M6 30 Q12 40 24 50 M-2 34 Q0 44 0 50" class="gg-radice"/>
      <path d="M0 -14 V32" class="gg-osso gg-spesso"/>
      <path d="M-2 -8 Q-22 -6 -20 4 M2 -8 Q22 -6 20 4 M-2 2 Q-21 4 -18 14 M2 2 Q21 4 18 14 M-2 12 Q-18 14 -15 22 M2 12 Q18 14 15 22" class="gg-osso"/>
      <path d="M-6 -12 Q-20 -12 -30 4 Q-34 14 -30 22 M6 -12 Q20 -12 30 4 Q34 14 30 22" class="gg-osso"/>
      <ellipse cx="0" cy="-28" rx="13" ry="14" class="gg-testa osso"/>
      <path d="M-8 -40 Q-14 -50 -22 -52 M-14 -48 Q-12 -54 -14 -58 M8 -40 Q14 -50 22 -52 M14 -48 Q12 -54 14 -58" class="gg-radice"/>`
  };
})(window.GIOCO_GUARDIANI_FORME = window.GIOCO_GUARDIANI_FORME || {});
