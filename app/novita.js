/* «Ultime novità» della Home secondo la facoltà (docs/STRUTTURA.md).
   - Facoltà biomediche (Neuroscienze, Professioni sanitarie): PubMed + bioRxiv/medRxiv.
   - Le altre: OpenAlex (server/research.js), solo riviste principali, in inglese o italiano.
   - Le richieste contengono solo parole fisse della facoltà e la data: niente corso, esami, nomi o altri dati personali.
   - La data nella richiesta cambia ogni giorno: con la cache di 24 ore si fa una sola richiesta al giorno per riquadro.
   I codici delle materie OpenAlex (field/subfield) sono stati controllati su api.openalex.org il 26/12/2026.
   Modulo puro: si prova con require. */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.NOVITA = f(); })(typeof self !== 'undefined' ? self : this, function () {
  const GIORNO = 864e5;
  // OpenAlex: field = area intera, subfield = settore; search = parole nel titolo o nel riassunto
  const OA = {
    psicologia: { field: '32' },
    fisica: { field: '31' },
    giurisprudenza: { subfield: '3308' },                                       // Law
    'servizio-sociale': { subfield: '3312|3306', search: 'social work' },      // Sociology and Political Science, Health (social science)
    architettura: { subfield: '2216' },                                         // Architecture
    economia: { field: '20' },                                                  // Economics, Econometrics and Finance
    formazione: { subfield: '3304' },                                           // Education
    informatica: { field: '17' },                                               // Computer Science
    ingegneria: { field: '22' },                                                // Engineering
    lettere: { subfield: '1202|1208' },                                         // History, Literature and Literary Theory
    lingue: { subfield: '1203|3310' },                                          // Language and Linguistics, Linguistics and Language
    'scienze-politiche': { subfield: '3320' }                                   // Political Science and International Relations
  };
  const isoAgo = (oggi, n) => { const d = new Date(oggi + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10); };
  const pm = (oggi, n) => isoAgo(oggi, n).replace(/-/g, '/');
  const BIO = {
    neuro: oggi => [
      { id: 'pub', titolo: 'Articoli appena pubblicati', fonte: 'Da PubMed', server: 'PubMed', tool: 'search_articles',
        input: { query: `(neuroscience OR neuron OR neurons OR brain OR synapse OR glia) AND (Nature[ta] OR Science[ta] OR Cell[ta] OR Neuron[ta] OR "Nat Neurosci"[ta] OR "Nat Rev Neurosci"[ta] OR "Nat Med"[ta]) AND hasabstract AND ("${pm(oggi, 45)}"[dp] : "3000"[dp])`, max_results: 8, sort: 'pub_date' } },
      { id: 'pre', titolo: 'Preprint della settimana', fonte: 'Da bioRxiv, non ancora revisionati', server: 'bioRxiv', tool: 'search_preprints',
        input: { category: 'neuroscience', date_from: isoAgo(oggi, 3), date_to: oggi, limit: 40 } }
    ],
    sanitarie: oggi => [
      { id: 'pub', titolo: 'Articoli appena pubblicati', fonte: 'Da PubMed', server: 'PubMed', tool: 'search_articles',
        input: { query: `("Nursing"[Majr] OR "Nurses"[Majr] OR "Nursing Care"[Majr]) AND hasabstract AND ("${pm(oggi, 45)}"[dp] : "3000"[dp])`, max_results: 8, sort: 'pub_date' } },
      { id: 'pre', titolo: 'Preprint delle ultime settimane', fonte: 'Da medRxiv, non ancora revisionati', server: 'bioRxiv', tool: 'search_preprints',
        input: { server: 'medrxiv', category: 'nursing', date_from: isoAgo(oggi, 21), date_to: oggi, limit: 20 } }
    ]
  };
  function riquadri(disciplina, oggi) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(oggi || ''))) throw new Error('data non valida');
    if (BIO[disciplina]) return BIO[disciplina](oggi);
    const o = OA[disciplina];
    if (!o) return BIO.neuro(oggi);   // nessuna disciplina scelta: come prima
    const base = Object.assign({ date_from: isoAgo(oggi, 60), date_to: oggi, limit: 8 }, o);
    return [
      { id: 'pub', titolo: 'Articoli più citati degli ultimi due mesi', fonte: 'Da OpenAlex, riviste principali', server: 'OpenAlex', tool: 'recent_works', input: Object.assign({ sort: 'cited' }, base) },
      { id: 'pre', titolo: 'Appena pubblicati', fonte: 'Da OpenAlex, riviste principali', server: 'OpenAlex', tool: 'recent_works', input: Object.assign({ sort: 'recent' }, base) }
    ];
  }
  return { riquadri, OA, GIORNO, discipline: () => ['neuro', 'sanitarie', ...Object.keys(OA)] };
});
