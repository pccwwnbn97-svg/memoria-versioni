/* Il personaggio della mappa: un neurone con lo zaino (dendriti, assone, occhi). Disegno originale. */
(function (root) {
  root.MAPPA_PERSONAGGIO = `<g class="mp-neur" aria-hidden="true">
    <path d="M-9 -6 L-17 -14 M-17 -14 L-21 -12 M-17 -14 L-17 -19 M9 -7 L16 -16 M16 -16 L20 -17 M-2 -11 L-3 -20 M8 4 L16 7" class="mp-dend"/>
    <path d="M-6 9 C -10 16 -4 20 -9 26" class="mp-dend"/>
    <rect x="-17" y="-4" width="9" height="12" rx="3" class="mp-zaino"/><path d="M-9 -2 L-4 -5 M-9 6 L-4 4" class="mp-cinghia"/>
    <circle r="10" class="mp-soma"/><circle cx="3" cy="-2" r="1.6" class="mp-occhio"/><circle cx="7" cy="-2" r="1.6" class="mp-occhio"/>
    <path d="M2 3 Q5 6 8 3" class="mp-bocca"/></g>`;
})(typeof window !== 'undefined' ? window : globalThis);
