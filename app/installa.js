/* Memoria aperta dal sito (https): si può aggiungere alla schermata Home e poi funziona anche senza rete (web/sw.js).
   Sul computer (indirizzo locale) e nell'app per Android non fa niente. Chiede anche al browser di non cancellare
   i dati salvati quando il telefono ha poco spazio. */
(function () {
  if (location.protocol !== 'https:' || window.Capacitor || (window.NS && window.NS.api)) return;
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { /* senza: funziona solo con la rete */ });
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* niente */ }
})();
