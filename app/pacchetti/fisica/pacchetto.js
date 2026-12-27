/* Pacchetto «Fisica» (prova): al posto dell'atlante e dei meccanismi molecolari ci sono
   tavole-simulazione con cursori, ordinate per area e, in ogni area, dal fenomeno alla legge. */
window.PACCHETTO = {
  id: 'fisica',
  nome: 'Fisica',
  viste: { atlante: false, meccanismi: true, articoli: false, molecole: false, bio: false },
  etichette: { meccanismi: 'Fenomeni e simulazioni' },
  notizie: false,
  meccanismi: {
    titolo: 'Fenomeni e simulazioni',
    sottotitolo: 'Ogni tavola è un piccolo laboratorio: muovi i cursori, guarda il grafico cambiare, segui il racconto passo per passo e mettiti alla prova con il quiz.',
    cerca: 'Cerca: pendolo, condensatore, interferenza, fotoni…',
    intro: 'Ordinati per area. In ogni tavola si parte dal fenomeno e si arriva alla legge che lo descrive.',
    costruisci: false,
    molecole: false
  },
  catalogo: [
    ['meccanica', 'Meccanica', 'Forze, oscillazioni ed energia: dal moto che vedi all\'equazione che lo descrive.', [['', ['t:pendolo']]]],
    ['em', 'Elettromagnetismo', 'Cariche, correnti e circuiti: come si muove l\'energia elettrica nel tempo.', [['', ['t:rc']]]],
    ['onde', 'Onde e ottica', 'Sovrapposizione, interferenza e diffrazione: perché la luce si comporta da onda.', [['', ['t:interferenza']]]],
    ['moderna', 'Fisica moderna', 'Quando la fisica classica non basta: quanti di luce ed energia.', [['', ['t:fotoelettrico']]]]
  ],
  livelli: { pendolo: 'Simulazione', rc: 'Simulazione', interferenza: 'Simulazione', fotoelettrico: 'Simulazione' },
  nomiBrevi: {}
};
