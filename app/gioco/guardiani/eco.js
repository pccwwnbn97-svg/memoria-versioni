/* Guardiano Eco (lingue): cartelli e voci. Disegno originale: un palo con cartelli a freccia per braccia, la testa è un
   fumetto, onde di voce ai lati. */
(function (R) {
  R.eco = {
    volto: { x: 0, y: -32 }, corpo: { x: -10, y: -14, w: 20, h: 46 },
    disegna: () => `<path d="M-10 50 H10 M0 50 V-14" class="gg-legno-tratto"/>
      <path d="M-10 -14 H10 V40 H-10 Z" class="gg-legno"/>
      <path d="M-4 -8 H-38 L-44 -2 L-38 4 H-4 Z" class="gg-cartello"/><path d="M4 8 H38 L44 14 L38 20 H4 Z" class="gg-cartello alt"/>
      <path d="M-34 -2 H-10 M10 14 H34" class="gg-righe"/>
      <path d="M-18 -46 H18 Q24 -46 24 -40 V-24 Q24 -18 18 -18 H6 L0 -12 L-4 -18 H-18 Q-24 -18 -24 -24 V-40 Q-24 -46 -18 -46 Z" class="gg-testa fumetto"/>
      <path d="M-30 -40 q-5 8 0 16 M-35 -44 q-8 12 0 24 M30 -40 q5 8 0 16 M35 -44 q8 12 0 24" class="gg-onde"/>`
  };
})(window.GIOCO_GUARDIANI_FORME = window.GIOCO_GUARDIANI_FORME || {});
