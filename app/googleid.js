/* L'identificativo di Memoria presso Google (docs/GOOGLE.md). Vuoto: la sincronizzazione non si vede nell'app.
   computer: l'identificativo «App desktop», con il suo codice (per le app desktop Google non lo considera un segreto);
   sito: l'identificativo «Applicazione web» per l'iPhone. Qui non vanno mai chiavi di persone, permessi o password. */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.GOOGLE_ID = f(); })(typeof self !== 'undefined' ? self : this, () => ({
  computer: '', codice: '',
  sito: ''
}));
