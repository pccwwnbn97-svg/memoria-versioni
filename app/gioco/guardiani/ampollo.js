/* Guardiano Ampollo (chimica): ampolle e vapore. Disegno originale: il corpo è un'ampolla tonda col liquido, il collo
   sale fino alla testa, il vapore esce in riccioli. */
(function (R) {
  R.ampollo = {
    volto: { x: 0, y: -28 }, corpo: { x: -26, y: 0, w: 52, h: 42 },
    disegna: () => `<path d="M-14 40 L-18 50 M14 40 L18 50" class="gg-tratto gg-spesso"/>
      <path d="M-9 -12 V2 Q-30 10 -28 26 Q-24 46 0 46 Q24 46 28 26 Q30 10 9 2 V-12 Z" class="gg-vetro"/>
      <path d="M-27 24 Q-22 44 0 44 Q22 44 27 24 Q14 20 0 26 Q-14 30 -27 24 Z" class="gg-liquido"/>
      <circle cx="-8" cy="34" r="2.5" class="gg-bolla"/><circle cx="6" cy="30" r="1.8" class="gg-bolla"/><circle cx="12" cy="38" r="2.2" class="gg-bolla"/>
      <path d="M-24 14 L-38 4 M24 14 L38 22" class="gg-tratto gg-spesso"/>
      <rect x="-14" y="-42" width="28" height="28" rx="12" class="gg-testa vetro"/>
      <path d="M-4 -44 q-6 -6 0 -10 q6 -4 0 -10 M6 -46 q6 -5 0 -9" class="gg-vapore"/>`
  };
})(window.GIOCO_GUARDIANI_FORME = window.GIOCO_GUARDIANI_FORME || {});
