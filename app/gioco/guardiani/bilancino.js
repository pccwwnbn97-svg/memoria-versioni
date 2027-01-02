/* Guardiano Bilancino (economia): pesi e grafici. Disegno originale: il corpo è una bilancia a due piatti con un grafico
   a barre sulla pancia; i piedi sono pesi. */
(function (R) {
  R.bilancino = {
    volto: { x: 0, y: -32 }, corpo: { x: -16, y: -16, w: 32, h: 44 },
    disegna: () => `<path d="M-14 42 h12 l-2 -8 h-8 Z M2 42 h12 l-2 -8 h-8 Z" class="gg-metallo"/><path d="M-8 34 V26 M8 34 V26" class="gg-tratto gg-spesso"/>
      <path d="M-16 -16 H16 L12 28 H-12 Z" class="gg-legno"/>
      <path d="M-8 20 V10 M-2 20 V2 M4 20 V6 M10 20 V-4" class="gg-barre"/><path d="M-12 21 H13" class="gg-tratto"/>
      <path d="M0 -18 V-24 M-40 -14 H40" class="gg-metallo gg-spesso"/>
      <path d="M-40 -14 L-46 2 M-40 -14 L-34 2 M40 -14 L46 6 M40 -14 L34 6" class="gg-tratto"/>
      <path d="M-48 2 Q-40 10 -32 2 Z M32 6 Q40 14 48 6 Z" class="gg-metallo"/>
      <rect x="-13" y="-46" width="26" height="24" rx="5" class="gg-testa"/>`
  };
})(window.GIOCO_GUARDIANI_FORME = window.GIOCO_GUARDIANI_FORME || {});
