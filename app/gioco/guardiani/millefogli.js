/* Guardiano Millefogli (lettere, filosofia): pagine e inchiostro. Disegno originale: fogli a ventaglio per corpo, una penna
   d'oca sulla testa, gocce d'inchiostro. */
(function (R) {
  R.millefogli = {
    volto: { x: 0, y: -30 }, corpo: { x: -22, y: -14, w: 44, h: 46 },
    disegna: () => `<path d="M-8 32 Q-10 42 -14 50 M8 32 Q10 42 14 50" class="gg-tratto gg-spesso"/>
      <path d="M-4 -14 L-30 0 L-22 34 L2 32 Z" class="gg-carta alt"/><path d="M4 -14 L30 0 L22 34 L-2 32 Z" class="gg-carta alt"/>
      <path d="M-20 -12 L20 -12 L18 34 L-18 34 Z" class="gg-carta"/>
      <path d="M-14 -4 H14 M-14 4 H10 M-14 12 H14 M-14 20 H8" class="gg-righe"/>
      <path d="M-26 6 L-38 16 M26 6 L36 -2" class="gg-tratto gg-spesso"/><path d="M36 -2 L44 -14" class="gg-scuro gg-spesso"/>
      <path d="M44 -14 q3 8 -2 12" class="gg-goccia"/>
      <path d="M-15 -42 H15 V-18 H-15 Z" class="gg-testa carta"/>
      <path d="M8 -42 Q16 -58 30 -60 Q22 -50 12 -42" class="gg-piuma"/>`
  };
})(window.GIOCO_GUARDIANI_FORME = window.GIOCO_GUARDIANI_FORME || {});
