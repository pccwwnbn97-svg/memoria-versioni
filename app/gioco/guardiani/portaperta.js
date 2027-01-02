/* Guardiano Portaperta (servizio sociale, psicologia, educazione): porte e sedie. Disegno originale: il corpo è una porta
   socchiusa con la maniglia, le gambe sono quelle di una sedia. */
(function (R) {
  R.portaperta = {
    volto: { x: 0, y: -32 }, corpo: { x: -18, y: -16, w: 36, h: 48 },
    disegna: () => `<path d="M-16 32 V50 M16 32 V50 M-16 42 H16" class="gg-legno-tratto"/>
      <rect x="-20" y="-18" width="40" height="52" rx="2" class="gg-cornice"/>
      <path d="M-16 -14 L12 -10 L12 30 L-16 32 Z" class="gg-legno"/><path d="M12 -10 L16 -14 V32 L12 30" class="gg-luce-porta"/>
      <circle cx="6" cy="10" r="2.2" class="gg-metallo"/><rect x="-11" y="-6" width="16" height="12" class="gg-tratto"/>
      <path d="M-20 -6 L-32 12 M20 -6 L32 12" class="gg-tratto gg-spesso"/>
      <circle cx="0" cy="-34" r="14" class="gg-testa"/>
      <path d="M-14 -40 Q0 -54 14 -40" class="gg-tratto gg-spesso"/>`
  };
})(window.GIOCO_GUARDIANI_FORME = window.GIOCO_GUARDIANI_FORME || {});
