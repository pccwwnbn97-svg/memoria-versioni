/* Pacchetto «Servizio sociale»: niente atlante del corpo, molecole o articoli scientifici biomedici.
   Tre pagine: la rete dei servizi (mappa), il percorso dalla segnalazione al progetto (passi),
   genogramma ed ecomappa da disegnare (disegno.js), solo con casi inventati e dichiarati come tali. */
window.PACCHETTO = {
  id: 'servizio-sociale',
  nome: 'Servizio sociale',
  viste: { atlante: false, meccanismi: false, articoli: false, molecole: false, bio: false },
  pagine: [{ id: 'rete', titolo: 'Rete dei servizi', gruppo: 'impara' }, { id: 'presa-in-carico', titolo: 'Dalla segnalazione al progetto', gruppo: 'impara' }, { id: 'genogramma', titolo: 'Genogramma ed ecomappa', gruppo: 'impara' }],
  notizie: false,
  meccanismi: { costruisci: false, molecole: false },
  catalogo: [], livelli: {}, nomiBrevi: {}
};
