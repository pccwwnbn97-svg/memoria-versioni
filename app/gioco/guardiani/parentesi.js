/* Guardiano Parentesi (informatica): cavi e schermi. Disegno originale: la testa è uno schermo, il corpo sta fra due grandi
   parentesi tonde, le gambe sono cavi con la spina. */
(function (R) {
  R.parentesi = {
    volto: { x: 0, y: -32 }, corpo: { x: -18, y: -12, w: 36, h: 42 },
    disegna: () => `<path d="M-8 30 Q-14 40 -6 44 Q2 48 -8 50 M8 30 Q14 40 6 44 Q-2 48 10 50" class="gg-cavo"/>
      <rect x="-12" y="46" width="6" height="5" class="gg-scuro"/><rect x="7" y="46" width="6" height="5" class="gg-scuro"/>
      <rect x="-16" y="-12" width="32" height="42" rx="4" class="gg-metallo"/>
      <path d="M-24 -14 Q-38 8 -24 32 M24 -14 Q38 8 24 32" class="gg-parentesi"/>
      <path d="M-10 -2 H0 M-10 6 H8 M-6 14 H6 M-10 22 H2" class="gg-righe codice"/>
      <path d="M-30 4 Q-42 10 -40 22 M30 4 Q42 -2 44 -12" class="gg-cavo"/>
      <rect x="-20" y="-48" width="40" height="30" rx="3" class="gg-testa schermo"/><path d="M-4 -18 h8 v6 h-8 Z" class="gg-scuro"/>`
  };
})(window.GIOCO_GUARDIANI_FORME = window.GIOCO_GUARDIANI_FORME || {});
