/* Pacchetto «Psicologia»: riusa atlante, connettoma e tavole del pacchetto di neuroscienze
   (i file sono in ../neuro e li elenca pacchetto.json), ma li guarda con gli occhi della psicologia:
   l'atlante parte dal «Connettoma della mente», il catalogo dei meccanismi va dai circuiti delle emozioni
   ai neurotrasmettitori, e ci sono le pagine Meccanismi psicologici e Sviluppo (psicologia e biologia sulla stessa barra dell'età). */
window.PACCHETTO = {
  id: 'psicologia',
  nome: 'Psicologia',
  viste: { atlante: true, meccanismi: true, articoli: true, molecole: false, bio: false },
  etichette: { atlante: 'Atlante della mente', meccanismi: 'Cervello e comportamento' },
  pagine: [{ id: 'psimec', titolo: 'Meccanismi psicologici', gruppo: 'impara' }, { id: 'sviluppo', titolo: 'Sviluppo', gruppo: 'impara' }, { id: 'segnali', titolo: 'Segnali del cervello e del corpo', gruppo: 'impara' }],
  /* atlante: quali tavole e da quale partire */
  atlante: { prima: 'p3', tavole: ['p3', 'b3', 'pap', 'lat', 'sag', 'cor', 'c3', 'n3', 'ans', 'mri', 'conf'] },
  meccanismi: {
    titolo: 'Cervello e comportamento',
    sottotitolo: 'Le basi biologiche dei meccanismi psicologici: dai circuiti delle emozioni ai neurotrasmettitori e alle sinapsi.',
    cerca: 'Cerca: paura, dopamina, stress, memoria, serotonina…',
    intro: 'Ordinati dal comportamento alla molecola: prima i circuiti, poi i sistemi dei neurotrasmettitori, poi le sinapsi.',
    costruisci: true,
    molecole: false
  },
  catalogo: [
    ['psiche', 'Emozioni, motivazione e stress', 'Che cosa succede nel cervello quando abbiamo paura, desideriamo qualcosa o siamo sotto pressione.', [
      ['', ['t:paura', 't:ricompensa', 't:stress']],
      ['Dal cervello al corpo: come si misura', ['t:startle', 't:eda', 't:vago']]]],
    ['memoria', 'Imparare e ricordare', 'Dal circuito dell\'ippocampo alla sinapsi che si rafforza.', [
      ['', ['t:ippocampo', 'p:ltp']]]],
    ['modula', 'Umore, veglia e attenzione', 'I sistemi dei neurotrasmettitori su cui agiscono antidepressivi, ansiolitici, stimolanti e antipsicotici.', [
      ['Dopamina', ['t:dopamina', 't:synda']],
      ['Serotonina', ['t:serotonina', 't:syn5ht']],
      ['Noradrenalina', ['t:noradrenalina', 't:synne']],
      ['Acetilcolina', ['t:acetilcolina']],
      ['Istamina e sonno', ['t:istamina']]]],
    ['ecb', 'Il sistema endocannabinoide', 'Dove agisce la cannabis e come il cervello regola da sé ansia, appetito e dolore.', [
      ['', ['t:ecbsis', 't:ecbsyn']]]],
    ['sinapsi', 'Come comunicano i neuroni', 'Il segnale elettrico, la sinapsi e i due grandi trasmettitori: glutammato (eccita) e GABA (inibisce).', [
      ['', ['t:pda', 't:sinapsi', 't:synglu', 't:syngaba', 't:ricaptazione']]]],
    ['sensi', 'Percezione', 'Dal recettore alla corteccia: vedere, sentire, provare dolore.', [
      ['', ['t:viavisiva', 't:viauditiva', 't:viesomato']]]]
  ],
  videoTavole: ['paura', 'ricompensa', 'stress', 'startle', 'eda', 'vago', 'ippocampo', 'dopamina', 'serotonina', 'noradrenalina', 'acetilcolina', 'istamina', 'ecbsis', 'ecbsyn', 'sinapsi', 'synglu', 'syngaba', 'synda', 'syn5ht', 'pda', 'viavisiva', 'viauditiva', 'viesomato'],
  livelli: { paura: 'Circuito', ricompensa: 'Circuito e neurone', stress: 'Sistema', startle: 'Circuito e misura', eda: 'Sistema e misura', vago: 'Sistema e misura', ippocampo: 'Circuito', dopamina: 'Sistema', serotonina: 'Sistema', noradrenalina: 'Sistema', acetilcolina: 'Sistema', istamina: 'Sistema', ecbsis: 'Sistema', ecbsyn: 'Sinapsi', synda: 'Sinapsi', syn5ht: 'Sinapsi', synne: 'Sinapsi', pda: 'Cellula', sinapsi: 'Cellula e sinapsi', synglu: 'Sinapsi', syngaba: 'Sinapsi', ricaptazione: 'Sinapsi e molecole', viavisiva: 'Sistema', viauditiva: 'Sistema', viesomato: 'Sistema' },
  nomiBrevi: { ltp: 'LTP' }
};
