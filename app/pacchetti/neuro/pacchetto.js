/* Pacchetto «Neuroscienze»: dice all'app quali sezioni mostrare e come ordinare il catalogo dei meccanismi.
   Catalogo: [chiave, titolo, descrizione, [[sottogruppo, ['t:tavola' | 'p:schema animato', …]], …]].
   In ogni gruppo si va dal generale (via nervosa, organo) al molecolare. */
window.PACCHETTO = {
  id: 'neuro',
  nome: 'Neuroscienze',
  viste: { atlante: true, meccanismi: true, articoli: true, molecole: true, bio: true },
  etichette: { meccanismi: 'Meccanismi biochimici' },
  /* pagine in più (modi/mente.js), in fondo al gruppo Impara nell'ordine scritto qui */
  pagine: [{ id: 'psimec', titolo: 'Meccanismi psicologici', gruppo: 'impara' }, { id: 'sviluppo', titolo: 'Sviluppo', gruppo: 'impara' }, { id: 'segnali', titolo: 'Segnali del cervello e del corpo', gruppo: 'impara' }],
  meccanismi: {
    titolo: 'Meccanismi biochimici',
    cerca: 'Cerca: NMDA, coclea, dopamina, TRPV1…',
    intro: 'Ordinati per funzione. In ogni gruppo si parte dalla figura generale e si scende fino alle molecole.',
    costruisci: true,
    molecole: true
  },
  catalogo: [
  ['sensi', 'Organi di senso', 'Per ogni senso si scende di scala: la via nervosa, l\'organo, la cellula recettrice e infine le molecole della trasduzione.', [
    ['Vista', ['t:viavisiva', 't:occhio', 't:fotorec', 't:coni', 'p:vista']],
    ['Udito', ['t:viauditiva', 't:orecchio', 't:corti', 't:ciliata', 'p:udito']],
    ['Olfatto', ['t:olfatto', 't:olfmol', 'p:olfatto']],
    ['Gusto', ['t:gusto', 't:gustomol', 'p:gusto', 'p:acido']],
    ['Equilibrio', ['t:labirinto', 't:otoliti']],
    ['Tatto, temperatura e dolore', ['t:viesomato', 't:cute', 't:mecmol', 'p:tatto', 'p:dolore']]]],
  ['segnale', 'Il segnale elettrico', 'Dal neurone intero al canale: dove nasce e come corre il potenziale d\'azione, il grafico del voltaggio, poi pompe e canali.', [
    ['', ['t:conduz', 't:pda', 'p:ap', 'p:nak', 't:canale', 't:topologia', 't:stati']]]],
  ['sinapsi', 'Comunicare tra neuroni: la sinapsi', 'Dal neurone presinaptico alla fessura, poi il rilascio molecolare, i recettori e ogni neurotrasmettitore con la sua sinapsi.', [
    ['Sinapsi chimica ed elettrica', ['t:sinapsi', 't:elettrica']],
    ['Rilascio e riciclo delle vescicole', ['t:esocitosi', 'p:rilascio', 't:endocitosi']],
    ['Recettori', ['t:recfam', 't:nachr', 't:glur', 't:gaba', 't:gciclo']],
    ['Trasmettitori nella fessura', ['t:synglu', 't:syngaba', 'p:glugaba', 't:synach', 'p:ach', 't:synda', 't:synne', 'p:cat', 't:syn5ht', 'p:ht', 't:ricaptazione']]]],
  ['glia', 'Le cellule gliali', 'Dal tessuto alle molecole: i tipi di glia, l\'astrocita tra vasi e sinapsi, il recupero dei trasmettitori, la mielina e la microglia.', [
    ['Panoramica', ['t:glia']],
    ['Astrociti', ['t:astrocita', 't:ricaptazione', 'p:glugaba', 'p:anls']],
    ['Oligodendrociti e cellule di Schwann', ['t:mielina']],
    ['Microglia', ['t:microglia']]]],
  ['dentro', 'Segnali dentro la cellula', 'Dal recettore al nucleo: proteine G, secondi messaggeri, chinasi e geni.', [
    ['', ['t:gciclo', 'p:gs', 'p:gq', 'p:d1', 't:istaR', 'p:rtk', 'p:nucl', 'p:eico']]]],
  ['modula', 'Umore, veglia e ricompensa', 'Per ogni sistema diffuso: i nuclei e le proiezioni nel cervello, poi la sinapsi, poi le molecole.', [
    ['Dopamina', ['t:dopamina', 't:synda', 'p:cat']],
    ['Noradrenalina', ['t:noradrenalina', 't:synne']],
    ['Serotonina', ['t:serotonina', 't:syn5ht', 'p:ht']],
    ['Istamina', ['t:istamina', 't:istaR']],
    ['Acetilcolina', ['t:acetilcolina', 't:synach', 'p:ach']]]],
  ['ecb', 'Il sistema endocannabinoide', 'Dal cervello alla sinapsi alle molecole: dove sono i recettori CB1, il segnale retrogrado e gli enzimi che fanno e disfano gli endocannabinoidi.', [
    ['', ['t:ecbsis', 't:ecbsyn', 'p:ecb']]]],
  ['moto', 'Muoversi: riflessi e giunzione', 'Dal circuito del riflesso alla placca motrice, fino al recettore che fa contrarre il muscolo.', [
    ['', ['t:riflesso', 't:giunzione', 't:nachr']]]],
  ['psiche', 'Meccanismi psicologici', 'Dal circuito nel cervello al comportamento: paura e condizionamento, ricompensa e dopamina, stress e cortisolo.', [
    ['', ['t:paura', 't:ricompensa', 't:stress']],
    ['Dal cervello al corpo: come si misura', ['t:startle', 't:eda', 't:vago']]]],
  ['memoria', 'Imparare e ricordare', 'Dal circuito dell\'ippocampo alla sinapsi che si rafforza e ai recettori che lo permettono.', [
    ['', ['t:ippocampo', 'p:ltp', 't:glur']]]],
  ['vita', 'La vita del neurone', 'Come il neurone rifornisce l\'assone, ricava energia e muore.', [
    ['Trasporto assonale', ['t:assone', 't:motori', 'p:axt']],
    ['Energia', ['p:anls']],
    ['Morte cellulare', ['p:apop']]]]
],
  livelli: { paura: 'Circuito', ricompensa: 'Circuito e neurone', stress: 'Sistema', startle: 'Circuito e misura', eda: 'Sistema e misura', vago: 'Sistema e misura', glia: 'Tessuto', astrocita: 'Cellula', ricaptazione: 'Sinapsi e molecole', mielina: 'Cellula e molecole', microglia: 'Cellula e molecole', elettrica: 'Cellula e molecole', ecbsis: 'Sistema', ecbsyn: 'Sinapsi', sinapsi: 'Cellula e sinapsi', esocitosi: 'Molecolare', endocitosi: 'Molecolare', synglu: 'Sinapsi', syngaba: 'Sinapsi', synach: 'Sinapsi', synda: 'Sinapsi', synne: 'Sinapsi', syn5ht: 'Sinapsi', conduz: 'Cellula', giunzione: 'Organo e sinapsi', ippocampo: 'Circuito', riflesso: 'Circuito', pda: 'Cellula', canale: 'Molecolare', topologia: 'Molecolare', stati: 'Molecolare', recfam: 'Panoramica', nachr: 'Molecolare', glur: 'Molecolare', gaba: 'Molecolare', gciclo: 'Molecolare', dopamina: 'Sistema', noradrenalina: 'Sistema', serotonina: 'Sistema', istamina: 'Sistema', acetilcolina: 'Sistema', istaR: 'Molecolare', viavisiva: 'Sistema', occhio: 'Organo', fotorec: 'Cellula e molecole', coni: 'Cellula e molecole', viauditiva: 'Sistema', orecchio: 'Organo', corti: 'Tessuto', ciliata: 'Molecolare', olfatto: 'Sistema e organo', olfmol: 'Molecolare', gusto: 'Sistema e organo', gustomol: 'Molecolare', labirinto: 'Sistema e organo', otoliti: 'Organo e cellula', viesomato: 'Sistema', cute: 'Organo', mecmol: 'Molecolare', assone: 'Cellula', motori: 'Molecolare' },
  nomiBrevi: { udito: 'Udito (coclea)', vista: 'Vista (bastoncelli)', olfatto: 'Olfatto', gusto: 'Gusto dolce/amaro/umami', acido: 'Gusto acido/salato', tatto: 'Tatto', dolore: 'Caldo, freddo, dolore', rilascio: 'Rilascio quantale (animazione)', ach: 'Ciclo dell\'acetilcolina (animazione)', cat: 'Catecolamine (animazione)', ht: 'Serotonina (animazione)', nak: 'Na⁺/K⁺-ATPasi', ltp: 'LTP', anls: 'Navetta del lattato', glugaba: 'Ciclo Glu-Gln e GABA (animazione)', ecb: 'Endocannabinoidi (animazione)', apop: 'Apoptosi', nucl: 'Recettore nucleare' }
};
