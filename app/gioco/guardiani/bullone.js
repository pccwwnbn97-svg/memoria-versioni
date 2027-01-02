/* Guardiano Bullone (ingegneria, matematica, fisica): travi e ingranaggi. Disegno originale: corpo a trave, un ingranaggio
   sul petto, la testa a dado esagonale. */
(function (R) {
  R.bullone = {
    volto: { x: 0, y: -31 }, corpo: { x: -22, y: -14, w: 44, h: 42 },
    disegna: () => `<path d="M-12 28 V50 M12 28 V50 M-18 50 H-6 M6 50 H18" class="gg-metallo gg-spesso"/>
      <rect x="-22" y="-14" width="44" height="42" class="gg-trave"/><path d="M-22 -8 H22 M-22 22 H22" class="gg-tratto"/>
      <path d="M-22 -10 L-36 10 L-34 24 M22 -10 L36 10 L34 24" class="gg-metallo gg-spesso"/>
      <g transform="translate(0 7)"><circle r="10" class="gg-ingranaggio"/><path d="M0 -13 V-9 M0 9 V13 M-13 0 H-9 M9 0 H13 M-9 -9 l3 3 M9 9 l-3 -3 M-9 9 l3 -3 M9 -9 l-3 3" class="gg-tratto gg-spesso"/><circle r="3.5" class="gg-scuro"/></g>
      <path d="M-15 -31 L-8 -45 H8 L15 -31 L8 -17 H-8 Z" class="gg-testa metallo"/>`
  };
})(window.GIOCO_GUARDIANI_FORME = window.GIOCO_GUARDIANI_FORME || {});
