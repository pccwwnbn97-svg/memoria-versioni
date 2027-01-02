/* Guardiano Comma (diritto): libri e bilance. Disegno originale: un libro aperto per corpo, una virgola sulla testa, la bilancia in mano. */
(function (R) {
  R.comma = {
    volto: { x: 0, y: -30 }, corpo: { x: -24, y: -12, w: 48, h: 44 },
    disegna: () => `<path d="M-8 32 L-12 50 M8 32 L12 50" class="gg-tratto gg-spesso"/>
      <path d="M0 -12 L-28 -16 L-26 32 L0 36 Z" class="gg-carta"/><path d="M0 -12 L28 -16 L26 32 L0 36 Z" class="gg-carta alt"/>
      <path d="M-22 -6 L-5 -4 M-22 2 L-5 4 M-22 10 L-5 12 M5 -4 L22 -6 M5 4 L22 2 M5 12 L22 10" class="gg-righe"/>
      <path d="M0 -12 V36" class="gg-tratto"/>
      <path d="M-28 -2 L-40 8 M28 -2 L38 4" class="gg-tratto gg-spesso"/>
      <path d="M38 4 V-10 M30 -10 H46 M30 -10 l-4 9 h8 Z M46 -10 l-4 9 h8 Z" class="gg-metallo"/>
      <circle cx="0" cy="-30" r="15" class="gg-testa"/>
      <path d="M3 -52 q8 2 5 10 q-2 5 -7 6 q4 -4 2 -8 q-5 0 -4 -5 q1 -4 4 -3 Z" class="gg-scuro"/>`
  };
})(window.GIOCO_GUARDIANI_FORME = window.GIOCO_GUARDIANI_FORME || {});
