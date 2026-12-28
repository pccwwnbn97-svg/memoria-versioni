/* Simboli delle tappe della mappa (SVG fatto a mano, centrati in 0,0). Usati da web/mappaui.js.
   Ognuno ha una forma diversa, così si riconosce anche senza colori. Il cartello scrive i giorni che mancano. */
(function (root) {
  const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  root.MAPPA_SIMBOLI = {
    bandiera: t => `<path d="M-2 14V-14" class="mp-asta"/><path d="M-2 -14 L14 -9 L-2 -3 Z" class="${t.lode ? 'mp-oro' : 'mp-band'}"/>`,
    // in parte: un cerchio diviso, pieno per i moduli superati
    moduli: t => { const n = Math.max(1, t.tutti || 2), f = Math.min(n, t.fatti || 0), a = f / n * Math.PI * 2;
      return `<circle r="12" class="mp-mod-vuoto"/>${f >= n ? '<circle r="12" class="mp-mod-pieno"/>' : f ? `<path d="M0 0 L0 -12 A12 12 0 ${a > Math.PI ? 1 : 0} 1 ${(12 * Math.sin(a)).toFixed(2)} ${(-12 * Math.cos(a)).toFixed(2)} Z" class="mp-mod-pieno"/>` : ''}<circle r="12" class="mp-mod-bordo"/>`; },
    // il prossimo esame: un bersaglio con la freccia
    prossimo: () => `<circle r="13" class="mp-pross1"/><circle r="8" class="mp-pross2"/><circle r="3.5" class="mp-pross1"/><path d="M16 -16 L2 -2 M16 -16 l-6 1 M16 -16 l-1 6" class="mp-freccia"/>`,
    // appello fissato: cartello con i giorni che mancano
    cartello: t => `<path d="M0 14V-4" class="mp-asta"/><path d="M-14 -17 H10 L15 -11 L10 -5 H-14 Z" class="mp-cart"/>${t.giorni != null && t.giorni >= 0 ? `<text x="-2" y="-8" text-anchor="middle" class="mp-gg">${t.giorni > 999 ? '999+' : H(t.giorni)}</text>` : ''}`,
    // periodo indicativo: una nuvoletta (non c'è una data certa)
    nuvola: () => `<path d="M-13 6 a7 7 0 0 1 3-13 a9 9 0 0 1 16 0 a6 6 0 0 1 7 7 a6 6 0 0 1-5 6 Z" class="mp-nuv"/>`,
    // senza data: un paletto con il punto di domanda
    paletto: () => `<rect x="-3" y="-10" width="6" height="24" rx="1.5" class="mp-palo"/><circle cy="-15" r="7" class="mp-palo-t"/><text y="-11.5" text-anchor="middle" class="mp-q">?</text>`,
    tenda: () => `<path d="M-15 12 L0 -13 L15 12 Z" class="mp-tenda"/><path d="M0 -13 L-4 12 M0 -13 L4 12" class="mp-asta"/><path d="M-3 12 L0 3 L3 12" class="mp-porta"/>`,
    rifugio: () => `<path d="M-14 -1 L0 -14 L14 -1" class="mp-tetto"/><rect x="-11" y="-2" width="22" height="15" rx="1" class="mp-casa"/><rect x="-3" y="5" width="6" height="8" class="mp-porta"/>`,
    // tentativo non superato: una piccola croce sul sentiero, discreta
    tentativo: () => `<circle r="7" class="mp-tent"/><path d="M-3.5 -3.5 L3.5 3.5 M3.5 -3.5 L-3.5 3.5" class="mp-tent-x"/>`,
    universita: () => `<path d="M-20 -6 L0 -18 L20 -6 Z" class="mp-tetto"/><rect x="-17" y="-6" width="34" height="3" class="mp-casa"/><path d="M-13 -3V11 M-5 -3V11 M5 -3V11 M13 -3V11" class="mp-col"/><rect x="-19" y="11" width="38" height="4" class="mp-casa"/>`
  };
})(typeof window !== 'undefined' ? window : globalThis);
