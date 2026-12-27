/* Pacchetto «Giurisprudenza»: niente atlante del corpo, molecole o articoli scientifici.
   Due pagine costruite con i motori comuni (web/motori.js): la mappa dell'ordinamento e i percorsi a passi.
   I contenuti sono in contenuti.js; ogni norma cita legge e articolo, con il link a Normattiva e la data del controllo. */
window.PACCHETTO = {
  id: 'giurisprudenza',
  nome: 'Giurisprudenza',
  viste: { atlante: false, meccanismi: false, articoli: false, molecole: false, bio: false },
  pagine: [{ id: 'ordinamento', titolo: 'Mappa dell\'ordinamento', gruppo: 'impara' }, { id: 'percorsi', titolo: 'Percorsi: processi e leggi', gruppo: 'impara' }],
  notizie: false,
  meccanismi: { costruisci: false, molecole: false },
  catalogo: [], livelli: {}, nomiBrevi: {}
};
