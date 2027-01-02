/* I mondi del gioco (docs/GIOCO.md): un mondo è un dato. La montagna (web/gioco/mondi/montagna.js) è di chi studia per la
   laurea, il deserto (web/gioco/mondi/deserto.js) di chi prepara un concorso. Uno alla volta, secondo la modalità: dove una
   modalità non ha un mondo suo (Dottorato, Curiosi) restano le parti comuni, prese dalla montagna.
   Personaggio, nome, zaino, oggetti, Dubbi amici, compagni, lettere e Rifugio sono unici: non stanno nei mondi.

   Per aggiungere un mondo basta un file nuovo in web/gioco/mondi/ che chiama GIOCO_MONDI.registra({…}), e il suo nome
   nell'elenco MONDI di web/gioco/avvio.js. Le sue parti (quelle che mancano sono quelle della montagna):
     id, modo       il nome del mondo e la modalità che lo accende (web/modalita.js)
     momento(d)     le luci: { ora, stagione } dall'orologio del dispositivo
     paesaggio      { dati(), disegna(dati, largo), … }: il disegno proprio, mostrato da web/gioco/mappa-mondo.js.
                    La montagna non ce l'ha: sta sopra la mappa del percorso (web/gioco/mappa-gioco.js)
     passaggio      { nome, mostra, nascondi, fine, disegna(P) }: quello che si vede sopra la carta mentre si ripassa.
                    Chi ha risposto e come lo decide web/gioco/ponte.js, uguale per tutti
     dubbi          { classe, battute: { specie: [frasi in più] } }: come si vedono qui i quattro Dubbi
     scene          { TESTI, TITOLI, ORDINE, RIPETONO, ASPETTANO, QUIETE, INIZIO, NOTTE, candidate(F, visti), fatti(), segna, pezzi(A) }
     inizio         { SCENE, biglietto, decidi() }: la prima volta
     lettere        { momenti(F, ctx), fatti() }: quando proporre una lettera, e quando una si può aprire
     campo, rifugio i disegni del campo e della porta del Rifugio
     fatti()        i fatti in più per gli oggetti (web/gioco/stato.js, traguardi)
   I testi sono in italiano e passano sempre dalla traduzione di chi li mostra. */
(function (root, f) { const m = f(root); if (typeof module === 'object' && module.exports) module.exports = m; else root.GIOCO_MONDI = m; })(typeof self !== 'undefined' ? self : this, function (root) {
  'use strict';
  const PRIMO = 'montagna', tutti = new Map();
  function registra(m) { if (!m || !/^[a-z]{2,20}$/.test(m.id || '')) throw new Error('mondo senza nome'); tutti.set(m.id, m); return m; }
  const di = id => tutti.get(id || PRIMO) || null;
  const delModo = modo => [...tutti.values()].find(m => m.modo === modo) || null;
  const modo = () => (root.LAB && root.LAB.mode) || 'studente';
  const attivo = () => delModo(modo()) || di(PRIMO);
  // una parte del mondo di adesso; se non ce l'ha, quella della montagna
  const parte = k => { const m = attivo(), p = di(PRIMO); return (m && m[k]) || (p && p[k]) || null; };
  return { PRIMO, registra, di, delModo, modo, attivo, parte, elenco: () => [...tutti.values()] };
});
