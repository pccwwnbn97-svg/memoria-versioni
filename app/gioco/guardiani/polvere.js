/* Guardiano Polvere (storia): statue e orologi. Disegno originale: una statua su un piedistallo, una colonna scanalata per
   corpo con un orologio sul petto, granelli di polvere intorno. */
(function (R) {
  R.polvere = {
    volto: { x: 0, y: -32 }, corpo: { x: -18, y: -16, w: 36, h: 52 },
    disegna: () => `<path d="M-26 50 H26 V42 H-26 Z" class="gg-pietra"/><path d="M-22 42 H22 V36 H-22 Z" class="gg-pietra alt"/>
      <path d="M-18 -16 H18 L16 36 H-16 Z" class="gg-pietra"/><path d="M-9 -14 V34 M0 -14 V34 M9 -14 V34" class="gg-righe"/>
      <path d="M-22 -18 H22 V-14 H-22 Z" class="gg-pietra alt"/>
      <g transform="translate(0 8)"><circle r="9" class="gg-quadrante"/><path d="M0 0 V-6 M0 0 L4 3" class="gg-tratto"/></g>
      <path d="M-18 -10 Q-32 2 -28 18 M18 -10 Q32 2 28 18" class="gg-pietra-tratto"/>
      <ellipse cx="0" cy="-32" rx="13" ry="15" class="gg-testa pietra"/><path d="M-13 -36 Q0 -54 13 -36" class="gg-pietra-tratto"/>
      <circle cx="-34" cy="-20" r="1.3" class="gg-granello"/><circle cx="30" cy="-30" r="1.1" class="gg-granello"/><circle cx="36" cy="30" r="1.4" class="gg-granello"/><circle cx="-38" cy="26" r="1" class="gg-granello"/>`
  };
})(window.GIOCO_GUARDIANI_FORME = window.GIOCO_GUARDIANI_FORME || {});
