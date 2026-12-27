/* Esempi nei campi della configurazione e del dottorato, secondo la disciplina:
   chi studia altro non vede esempi di neuroscienze. Testi dell'interfaccia, non istruzioni per l'IA. */
window.nsEsempi = function (d) {
  var E = {
    neuro: ['Laurea magistrale in Neuroscienze', 'Dottorato in Neuroscienze, XL ciclo', 'Ruolo degli astrociti nella plasticità ippocampale'],
    psicologia: ['Laurea magistrale in Psicologia clinica', 'Dottorato in Psicologia, XL ciclo', 'Regolazione delle emozioni in adolescenza'],
    sanitarie: ['Laurea in Infermieristica', 'Dottorato in Scienze infermieristiche, XL ciclo', 'Prevenzione delle cadute nelle persone anziane ricoverate'],
    fisica: ['Laurea magistrale in Fisica', 'Dottorato in Fisica, XL ciclo', 'Trasporto di carica nei materiali bidimensionali'],
    giurisprudenza: ['Laurea magistrale in Giurisprudenza', 'Dottorato in Scienze giuridiche, XL ciclo', 'Il principio di proporzionalità nella giurisprudenza costituzionale'],
    'servizio-sociale': ['Laurea in Servizio sociale', 'Dottorato in Scienze sociali, XL ciclo', 'Affidamento familiare e rientro nella famiglia d\'origine']
  }[d];
  var n = (window.NS_DISC_NOMI || {})[d];
  if (!E) E = n ? ['Laurea in ' + n, 'Dottorato in ' + n + ', XL ciclo', 'Titolo provvisorio del progetto'] : ['Laurea triennale in Economia', 'Dottorato in Scienze sociali, XL ciclo', 'Titolo provvisorio del progetto'];
  return { corso: 'Es. ' + E[0], dottorato: 'Es. ' + E[1], progetto: 'Es. ' + E[2] };
};
