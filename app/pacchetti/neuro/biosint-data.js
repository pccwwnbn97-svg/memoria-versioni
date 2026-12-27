/* Vie biosintetiche e metaboliche in stile poster.
   Nodo: 'id|col|riga|Nome|tipo|link'   tipo: aa nt met lip cof prot end via tox
   Passo: [da, a, enzima, gene, cofattori, nota, farmaci, flag]   flag: rev (reversibile), lega, spont */
(function () {
const C = {
  mappa: ['Mappa generale', 'Come si collegano tutte le vie: tocca un riquadro rosa per aprirne una.'],
  nt: ['Neurotrasmettitori', 'Sintesi e degradazione di monoamine, acetilcolina, aminoacidi e adenosina.'],
  en: ['Metabolismo energetico', 'Glucosio, glicogeno, ciclo di Krebs, catena respiratoria, chetoni e acidi grassi.'],
  lip: ['Lipidi e membrane', 'Colesterolo, steroidi, fosfolipidi, sfingolipidi, mielina, eicosanoidi, endocannabinoidi.'],
  msg: ['Messaggeri, gas e ormoni', 'Secondi messaggeri, NO/CO/H₂S, ormoni tiroidei, neuropeptidi.'],
  red: ['Redox, cofattori e invecchiamento', 'Glutatione, SAM e omocisteina, NAD⁺, BH4, perossidazione lipidica, glicazione.'],
  pat: ['Processamento e patologia', 'APP e amiloide, ciclo visivo dei retinoidi, purine, ciclo dell\'urea.']
};
const CORSI = { nb: 'Neurobiochimica', ag1: 'Invecchiamento (hallmarks)', ag2: 'Invecchiamento (terapie)', mol: 'Basi molecolari', fisio: 'Fisiologia' };
const V = [];
const v = (id, cat, titolo, corsi, sintesi, luogo, nodi, passi, mec) => V.push({ id, cat, titolo, corsi, sintesi, luogo, nodi, passi, mec });

/* ---------------- MAPPA ---------------- */
v('mappa', 'mappa', 'Mappa generale del metabolismo neurale', ['nb'],
  'Il glucosio è il combustibile principale del cervello. Dai suoi prodotti (piruvato, acetil-CoA, intermedi del ciclo di Krebs) partono le vie che costruiscono neurotrasmettitori, lipidi di membrana e mielina, e le difese antiossidanti.',
  'Neuroni e astrociti cooperano: l\'astrocita fa glicolisi, glicogeno e glutammina; il neurone ossida lattato e piruvato nei mitocondri.',
  ['glc|2|0|Glucosio|met|glicolisi', 'g6p|2|1|Glucosio-6-P|met', 'ppp|0.8|1|Pentoso fosfati → NADPH, ribosio|via|ppp', 'gly|3.2|1|Glicogeno (astrocita)|via|glicogeno',
   'pg3|0.8|2|3-Fosfoglicerato|met', 'ser|0|3|Serina, glicina, D-serina|via|serina', 'pyr|2|2|Piruvato|met', 'lac|3.2|2|Lattato (navetta)|via|glicolisi',
   'aco|2|3|Acetil-CoA|met', 'krebs|2|4|Ciclo di Krebs|via|krebs', 'ox|3.2|4|Catena respiratoria → ATP|via|oxphos', 'chol|0.8|4|Colesterolo, mielina|via|colesterolo', 'ach|3.4|3|Acetilcolina|via|ach', 'ket|1|3|Corpi chetonici|via|chetoni', 'fa|3.2|5.6|Acidi grassi|via|acidigrassi',
   'akg|2|5|α-Chetoglutarato|met', 'glu|2|6|Glutammato|via|glugaba', 'gaba|1|7|GABA|via|glugaba', 'gln|3|7|Glutammina (astrocita)|via|glugaba', 'gsh|2|7.4|Glutatione|via|gsh',
   'ster|0.8|5.6|Steroidi e neurosteroidi|via|steroidi', 'tyr|4.4|5|Tirosina → catecolamine|via|catecolamine', 'trp|4.4|6|Triptofano → serotonina, melatonina, NAD⁺|via|serotonina', 'his|4.4|7|Istidina → istamina|via|istamina'],
  [['glc', 'g6p', 'esochinasi', 'HK1'], ['g6p', 'ppp', 'G6PD', 'G6PD'], ['g6p', 'gly', 'glicogeno sintasi', 'GYS1', '', '', '', 'rev'], ['g6p', 'pyr', 'glicolisi', ''], ['g6p', 'pg3', '', ''], ['pg3', 'ser', 'PHGDH', 'PHGDH'],
   ['pyr', 'lac', 'LDH', 'LDHA', '', '', '', 'rev'], ['pyr', 'aco', 'PDH', 'PDHA1'], ['aco', 'krebs', '', ''], ['aco', 'chol', 'HMG-CoA reduttasi', 'HMGCR'], ['aco', 'ach', 'ChAT', 'CHAT'], ['aco', 'ket', '', '', '', '', '', 'rev'], ['aco', 'fa', 'ACC, FAS', 'ACACA', '', '', '', 'rev'],
   ['krebs', 'ox', 'NADH, FADH₂', ''], ['krebs', 'akg', '', ''], ['akg', 'glu', 'transaminasi, GDH', 'GLUD1', '', '', '', 'rev'], ['glu', 'gaba', 'GAD', 'GAD1'], ['glu', 'gln', 'glutammina sintetasi', 'GLUL', '', '', '', 'rev'], ['glu', 'gsh', 'GCL', 'GCLC'], ['chol', 'ster', 'CYP11A1', 'CYP11A1']]);

/* ---------------- NEUROTRASMETTITORI ---------------- */
v('catecolamine', 'nt', 'Catecolamine: dopamina, noradrenalina, adrenalina', ['nb', 'mol'],
  'Dalla tirosina in quattro tappe. La tirosina idrossilasi (TH) è la tappa limitante, regolata da fosforilazione (PKA, CaMKII sulla Ser40) e inibita a feedback dalle catecolamine. La DBH lavora dentro le vescicole, per questo la noradrenalina si forma solo nei terminali noradrenergici.',
  'Substantia nigra e VTA (dopamina), locus coeruleus (noradrenalina), midollare del surrene (adrenalina).',
  ['phe|1|0|Fenilalanina|aa', 'tyr|1|1|Tirosina|aa', 'dopa|1|2|L-DOPA|met', 'da|1|3|Dopamina|nt', 'ne|1|4|Noradrenalina|nt', 'epi|1|5|Adrenalina|nt',
   'dopac|2.4|3|DOPAC|end', 'hva|2.4|4|Acido omovanillico (HVA)|end', 'omd|-0.3|2.6|3-O-metildopa|end', 'mhpg|-0.3|5|MHPG|end', 'vma|-0.3|6|Acido vanilmandelico (VMA)|end'],
  [['phe', 'tyr', 'Fenilalanina idrossilasi', 'PAH', 'BH4, O₂', 'Nel fegato. Difetto → fenilchetonuria.'],
   ['tyr', 'dopa', 'Tirosina idrossilasi (TH)', 'TH', 'BH4, O₂, Fe²⁺', 'Tappa limitante. Attivata da PKA e CaMKII, inibita dalle catecolamine.', 'α-metil-p-tirosina'],
   ['dopa', 'da', 'AADC (DOPA decarbossilasi)', 'DDC', 'PLP (vitamina B6)', 'Enzima comune a dopamina e serotonina.', 'carbidopa, benserazide (solo periferia)'],
   ['da', 'ne', 'Dopamina β-idrossilasi', 'DBH', 'ascorbato, O₂, Cu²⁺', 'Dentro le vescicole sinaptiche.', 'disulfiram'],
   ['ne', 'epi', 'PNMT', 'PNMT', 'SAM → SAH', 'Nel surrene, indotta dal cortisolo.'],
   ['dopa', 'omd', 'COMT', 'COMT', 'SAM', '', 'entacapone, opicapone'],
   ['da', 'dopac', 'MAO-B / MAO-A + ALDH', 'MAOB', 'FAD; produce H₂O₂', 'Sulla membrana esterna del mitocondrio.', 'selegilina, rasagilina, safinamide'],
   ['dopac', 'hva', 'COMT', 'COMT', 'SAM', 'L\'HVA nel liquor misura il turnover della dopamina.'],
   ['ne', 'mhpg', 'MAO-A + COMT', 'MAOA', '', 'Principale metabolita cerebrale della noradrenalina.', 'moclobemide (MAO-A)'],
   ['mhpg', 'vma', 'alcol/aldeide deidrogenasi', 'ADH1B', '', 'Metabolita urinario (dosato nel feocromocitoma).']], 'cat');

v('serotonina', 'nt', 'Serotonina, melatonina e via della chinurenina', ['nb', 'ag2', 'mol'],
  'Il triptofano è un aminoacido essenziale: solo una piccola parte diventa serotonina, circa il 95% segue la via della chinurenina. La serotonina nella pineale diventa melatonina di notte. La via della chinurenina produce un antagonista NMDA (acido chinurenico, negli astrociti) e un agonista eccitotossico (acido chinolinico, nella microglia), e infine NAD⁺.',
  'Nuclei del rafe (serotonina), ghiandola pineale (melatonina), astrociti e microglia (chinurenine).',
  ['trp|2|0|Triptofano|aa', 'htp|2|1|5-Idrossitriptofano|met', 'sht|2|2|Serotonina (5-HT)|nt', 'nas|2|3|N-acetilserotonina|met', 'mel|2|4|Melatonina|nt', 'hiaa|3.3|3|5-HIAA|end',
   'kyn|0.7|1|Chinurenina|met', 'kyna|-0.4|2|Acido chinurenico|met', 'hk|0.7|2|3-Idrossichinurenina|tox', 'quin|0.7|3|Acido chinolinico|tox', 'nad|0.7|4|NAD⁺|via|nad'],
  [['trp', 'htp', 'Triptofano idrossilasi 2', 'TPH2', 'BH4, O₂, Fe²⁺', 'Tappa limitante, dipende dal triptofano disponibile. TPH1 in periferia e nella pineale.', 'p-clorofenilalanina'],
   ['htp', 'sht', 'AADC', 'DDC', 'PLP'],
   ['sht', 'nas', 'AANAT', 'AANAT', 'acetil-CoA', 'Tappa che decide il ritmo: di notte NE → β1 → cAMP → AANAT attiva; la luce la spegne.'],
   ['nas', 'mel', 'ASMT (HIOMT)', 'ASMT', 'SAM', 'Melatonina: antiossidante e regolatore circadiano; cala con l\'età.', 'agomelatina, ramelteon (agonisti MT1/MT2)'],
   ['sht', 'hiaa', 'MAO-A + ALDH', 'MAOA', '', '', 'moclobemide; SSRI bloccano SERT a monte'],
   ['trp', 'kyn', 'IDO1 / TDO2', 'IDO1', 'O₂', 'Via principale. IDO1 è indotta dall\'infiammazione (IFN-γ).'],
   ['kyn', 'kyna', 'KAT II', 'AADAT', 'PLP', 'Negli astrociti; antagonista NMDA e nicotinico α7.'],
   ['kyn', 'hk', 'KMO', 'KMO', 'NADPH, O₂', 'Nella microglia; produce radicali liberi.'],
   ['hk', 'quin', 'chinureninasi, 3-HAO', 'HAAO', '', 'Agonista NMDA eccitotossico (Huntington, AIDS-demenza).'],
   ['quin', 'nad', 'QPRT', 'QPRT', 'PRPP']], 'ht');

v('istamina', 'nt', 'Istamina', ['nb'],
  'Sintesi in una sola tappa (HDC), controllata dall\'enzima e dalla disponibilità di istidina. Nel cervello manca un trasportatore di ricaptazione: l\'istamina è inattivata soprattutto dalla metilazione (HNMT).',
  'Nucleo tuberomammillare dell\'ipotalamo (veglia), mastociti.',
  ['his|1|0|Istidina|aa', 'hist|1|1|Istamina|nt', 'tmh|1|2|tele-Metilistamina|met', 'tmiaa|1|3|Acido tele-metilimidazolacetico|end', 'iaa|2.3|2|Acido imidazolacetico|end'],
  [['his', 'hist', 'Istidina decarbossilasi (HDC)', 'HDC', 'PLP', '', 'α-fluorometilistidina'],
   ['hist', 'tmh', 'Istamina N-metiltransferasi', 'HNMT', 'SAM', 'Via principale nel cervello.'],
   ['tmh', 'tmiaa', 'MAO-B + ALDH', 'MAOB'],
   ['hist', 'iaa', 'Diammina ossidasi (DAO)', 'AOC1', '', 'Soprattutto in periferia (intestino).']]);

v('ach', 'nt', 'Acetilcolina', ['nb', 'mol'],
  'L\'acetilcolina nasce da acetil-CoA (dal piruvato, nel mitocondrio) e colina. La tappa limitante è la ricaptazione della colina (CHT1), non la ChAT. L\'AChE nella fessura la idrolizza in meno di un millisecondo (ogni molecola di enzima ne scinde circa 14.000 al secondo); circa metà della colina viene ricaptata.',
  'Nucleo basale di Meynert, setto, motoneuroni, gangli autonomi.',
  ['pyr|0|0|Piruvato|met', 'aco|0|1|Acetil-CoA|met', 'pc|2|0|Fosfatidilcolina (membrana)|lip', 'cho|2|1|Colina|met', 'ach|1|2|Acetilcolina|nt', 'acet|0|3|Acetato|end', 'cho2|2|3|Colina ricaptata (CHT1)|met'],
  [['pyr', 'aco', 'Piruvato deidrogenasi', 'PDHA1', 'TPP (B1), lipoato, CoA, FAD, NAD⁺', 'Carenza di tiamina → encefalopatia di Wernicke.'],
   ['pc', 'cho', 'Fosfolipasi D', 'PLD1', '', 'Riserva di colina nelle membrane (ipotesi «autocannibalismo» nell\'Alzheimer).'],
   ['aco', 'ach', 'Colina acetiltransferasi (ChAT)', 'CHAT'], ['cho', 'ach', 'ChAT', 'CHAT'],
   ['ach', 'acet', 'Acetilcolinesterasi (AChE)', 'ACHE', '', 'Una delle reazioni enzimatiche più veloci.', 'donepezil, rivastigmina, galantamina; organofosfati (irreversibili)'],
   ['ach', 'cho2', 'AChE', 'ACHE', '', 'La ricaptazione di colina è la tappa limitante.', 'emicolinio-3 (blocca CHT1)']], 'ach');

v('glugaba', 'nt', 'Glutammato, glutammina e GABA (shunt del GABA)', ['nb', 'mol'],
  'Il glutammato non attraversa la barriera: si forma nel cervello dall\'α-chetoglutarato e dalla glutammina. Il ciclo glutammato-glutammina passa per l\'astrocita (glutammina sintetasi). Il GABA nasce dal glutammato (GAD) e viene riconvertito in succinato, che rientra nel ciclo di Krebs (shunt del GABA).',
  'Neurone glutammatergico, astrocita, interneurone GABAergico.',
  ['akg|0|0|α-Chetoglutarato|met|krebs', 'glu|1|1|Glutammato|nt', 'gln|2.3|0|Glutammina (astrocita)|aa', 'gaba|1|2|GABA|nt', 'ssa|1|3|Semialdeide succinica|met', 'suc|0|4|Succinato → ciclo di Krebs|via|krebs', 'ghb|2.2|4|GHB|met'],
  [['akg', 'glu', 'Transaminasi (AST) o GDH', 'GLUD1', 'PLP; NAD(P)H', '', '', 'rev'],
   ['gln', 'glu', 'Glutaminasi (GLS)', 'GLS', '', 'Nel terminale neuronale.'],
   ['glu', 'gln', 'Glutammina sintetasi', 'GLUL', 'ATP, NH₄⁺', 'Solo nell\'astrocita: detossifica anche l\'ammoniaca.'],
   ['glu', 'gaba', 'GAD65 / GAD67', 'GAD1', 'PLP', 'GAD65 ai terminali, GAD67 citosolica. Anticorpi anti-GAD → sindrome della persona rigida.'],
   ['gaba', 'ssa', 'GABA transaminasi', 'ABAT', 'PLP; α-KG → glutammato', '', 'vigabatrin (irreversibile)'],
   ['ssa', 'suc', 'SSADH', 'ALDH5A1', 'NAD⁺', 'Difetto → aciduria 4-idrossibutirrica (accumulo di GHB).'],
   ['ssa', 'ghb', 'SSA reduttasi', 'AKR7A2', 'NADPH']], 'glugaba');

v('serina', 'nt', 'Serina, glicina e D-serina', ['nb'],
  'La serina si forma negli astrociti dal 3-fosfoglicerato della glicolisi. Dà la glicina (neurotrasmettitore inibitorio nel midollo, co-agonista NMDA) e la D-serina, co-agonista del sito glicina del recettore NMDA.',
  'Astrociti (sintesi), neuroni (serina racemasi).',
  ['pg3|0|0|3-Fosfoglicerato (glicolisi)|met|glicolisi', 'php|0|1|3-Fosfoidrossipiruvato|met', 'ps|0|2|Fosfoserina|met', 'ser|0|3|L-Serina|aa', 'gly|-0.6|4.2|Glicina|nt', 'dser|1.2|4.2|D-Serina|nt', 'pyr|2.3|4.2|Piruvato + NH₃|end'],
  [['pg3', 'php', 'PHGDH', 'PHGDH', 'NAD⁺', 'Difetto → microcefalia e convulsioni (trattabile con serina).'],
   ['php', 'ps', 'PSAT1', 'PSAT1', 'glutammato → α-KG; PLP'], ['ps', 'ser', 'PSPH', 'PSPH'],
   ['ser', 'gly', 'Serina idrossimetiltransferasi', 'SHMT1', 'THF → 5,10-metilene-THF; PLP', 'Collega la serina al ciclo dei folati.', '', 'rev'],
   ['ser', 'dser', 'Serina racemasi', 'SRR', 'PLP', 'La D-serina è il co-agonista NMDA principale nelle sinapsi adulte.'],
   ['dser', 'pyr', 'D-aminoacido ossidasi', 'DAO', 'FAD', 'Varianti di DAO studiate nella schizofrenia.']]);

v('adenosina', 'nt', 'Adenosina e degradazione delle purine', ['nb', 'ag2'],
  'L\'adenosina extracellulare nasce dall\'ATP rilasciato (ectonucleotidasi CD39 e CD73) e dall\'idrolisi della S-adenosilomocisteina. Agisce su A1 (inibitorio, sonno) e A2A (striato). È rimossa per ricaptazione (ENT) e per deaminazione a inosina; alla fine le purine diventano acido urico.',
  'Spazio extracellulare, astrociti (ATP e adenosina chinasi), neuroni.',
  ['atp|0|0|ATP rilasciato|met', 'adp|0|1|ADP|met', 'amp|0|2|AMP|met', 'ado|1|3|Adenosina|nt', 'sah|2|2|S-Adenosilomocisteina|met|sam', 'ino|1|4|Inosina|met', 'hx|1|5|Ipoxantina|met', 'xan|1|6|Xantina|met', 'ura|1|7|Acido urico|end', 'rec|2.3|3.6|Recettori A1 / A2A|prot'],
  [['atp', 'adp', 'CD39 (NTPDasi)', 'ENTPD1'], ['adp', 'amp', 'CD39', 'ENTPD1'], ['amp', 'ado', 'CD73 (5\'-nucleotidasi)', 'NT5E'],
   ['ado', 'amp', 'Adenosina chinasi (ADK)', 'ADK', 'ATP', 'Negli astrociti; regola il tono adenosinico (epilessia).'],
   ['sah', 'ado', 'SAH idrolasi', 'AHCY', '', 'Produce anche omocisteina.', '', 'rev'],
   ['ado', 'rec', '', '', '', 'A1: Gi, inibizione presinaptica, sonnolenza. A2A: Gs, striato.', 'caffeina, teofillina (antagonisti)', 'lega'],
   ['ado', 'ino', 'Adenosina deaminasi (ADA)', 'ADA', '', 'Deficit → immunodeficienza grave combinata.'],
   ['ino', 'hx', 'Purina nucleoside fosforilasi', 'PNP', 'Pi'], ['hx', 'xan', 'Xantina ossidasi', 'XDH', 'O₂ → H₂O₂', '', 'allopurinolo'], ['xan', 'ura', 'Xantina ossidasi', 'XDH', 'O₂ → H₂O₂', 'L\'urato è un antiossidante plasmatico.', 'allopurinolo, febuxostat']]);

/* ---------------- ENERGIA ---------------- */
v('glicolisi', 'en', 'Glicolisi e navetta del lattato', ['nb', 'ag2'],
  'Dieci tappe dal glucosio al piruvato: due ATP netti e due NADH. Le tre tappe irreversibili (esochinasi, PFK-1, piruvato chinasi) sono i punti di regolazione; la PFK-1 è la tappa limitante (attivata da AMP e fruttosio-2,6-bisfosfato, inibita da ATP e citrato). L\'astrocita trasforma il piruvato in lattato e lo passa al neurone (ANLS).',
  'Citosol; molto attiva negli astrociti.',
  ['glc|1|0|Glucosio (GLUT1/GLUT3)|met', 'g6p|1|1|Glucosio-6-fosfato|met', 'f6p|1|2|Fruttosio-6-fosfato|met', 'fbp|1|3|Fruttosio-1,6-bisfosfato|met', 'dhap|0|4|Diidrossiacetone-P|met', 'gap|1.6|4|Gliceraldeide-3-P|met',
   'bpg|1.6|5|1,3-Bisfosfoglicerato|met', 'pg3|1.6|6|3-Fosfoglicerato|met|serina', 'pg2|1.6|7|2-Fosfoglicerato|met', 'pep|1.6|8|Fosfoenolpiruvato|met', 'pyr|1.6|9|Piruvato|met', 'lac|0.3|10|Lattato (→ neurone, MCT)|met', 'aco|2.9|10|Acetil-CoA → ciclo di Krebs|via|krebs',
   'ppp|2.6|1|Via dei pentoso fosfati|via|ppp', 'glyc|-0.3|1|Glicogeno|via|glicogeno', 'mg|0|5.4|Metilgliossale → AGE|tox|age'],
  [['glc', 'g6p', 'Esochinasi (HK1)', 'HK1', 'ATP → ADP', 'Irreversibile; inibita dal suo prodotto G6P.'],
   ['g6p', 'f6p', 'Fosfoglucosio isomerasi', 'GPI', '', '', '', 'rev'],
   ['f6p', 'fbp', 'Fosfofruttochinasi-1', 'PFKM', 'ATP → ADP', 'Tappa limitante. + AMP, F-2,6-BP; − ATP, citrato.'],
   ['fbp', 'dhap', 'Aldolasi', 'ALDOA', '', '', '', 'rev'], ['fbp', 'gap', 'Aldolasi', 'ALDOA', '', '', '', 'rev'], ['dhap', 'gap', 'Triosofosfato isomerasi', 'TPI1', '', '', '', 'rev'],
   ['gap', 'bpg', 'GAPDH', 'GAPDH', 'NAD⁺ → NADH; Pi', 'Serve NAD⁺: per questo il lattato (LDH) lo rigenera.', '', 'rev'],
   ['bpg', 'pg3', 'Fosfoglicerato chinasi', 'PGK1', 'ADP → ATP', '', '', 'rev'], ['pg3', 'pg2', 'Fosfoglicerato mutasi', 'PGAM1', '', '', '', 'rev'],
   ['pg2', 'pep', 'Enolasi', 'ENO2', 'Mg²⁺', 'L\'enolasi neurone-specifica (NSE) è un marcatore di danno neuronale.', 'fluoruro', 'rev'],
   ['pep', 'pyr', 'Piruvato chinasi', 'PKM', 'ADP → ATP', 'Irreversibile.'],
   ['pyr', 'lac', 'Lattato deidrogenasi', 'LDHA', 'NADH → NAD⁺', 'LDH5 (LDHA) nell\'astrocita, LDH1 (LDHB) nel neurone.', '', 'rev'],
   ['pyr', 'aco', 'Piruvato deidrogenasi', 'PDHA1', 'TPP, lipoato, CoA, FAD, NAD⁺', 'Inibita dalla PDK (fosforilazione).'],
   ['g6p', 'ppp', 'G6PD', 'G6PD'], ['g6p', 'glyc', 'fosfoglucomutasi', 'PGM1', '', '', '', 'rev'], ['dhap', 'mg', 'spontanea', '', '', 'Sottoprodotto tossico; rimosso dalla gliossalasi (GSH).', '', 'spont']], 'anls');

v('gluconeogenesi', 'en', 'Gluconeogenesi', ['nb'],
  'Il fegato (e il rene) ricostruisce glucosio da lattato, alanina e glicerolo durante il digiuno, così il cervello resta rifornito. Usa le tappe reversibili della glicolisi e aggira le tre irreversibili con quattro enzimi propri. È regolata in modo opposto alla glicolisi (glucagone e cortisolo la attivano, insulina la inibisce).',
  'Fegato e corticale del rene; il cervello non la fa in modo rilevante.',
  ['lac|0|0|Lattato / alanina|met', 'pyr|0|1|Piruvato|met', 'oaa|0|2|Ossalacetato (mitocondrio)|met', 'pep|0|3|Fosfoenolpiruvato|met', 'fbp|0|4.4|Fruttosio-1,6-bisfosfato|met', 'f6p|0|5.4|Fruttosio-6-fosfato|met', 'g6p|0|6.4|Glucosio-6-fosfato|met', 'glc|0|7.4|Glucosio (al sangue → cervello)|met', 'glyc|1.5|4.4|Glicerolo (dai trigliceridi)|lip'],
  [['lac', 'pyr', 'LDH / ALT', 'LDHA', '', 'Ciclo di Cori e ciclo glucosio-alanina.'],
   ['pyr', 'oaa', 'Piruvato carbossilasi', 'PC', 'ATP, biotina, CO₂', 'Attivata da acetil-CoA.'],
   ['oaa', 'pep', 'PEP carbossichinasi', 'PCK1', 'GTP', 'Indotta da glucagone e cortisolo.'],
   ['pep', 'fbp', 'tappe reversibili della glicolisi', '', '2 ATP, 2 NADH'],
   ['glyc', 'fbp', 'glicerolo chinasi → DHAP', 'GK'],
   ['fbp', 'f6p', 'Fruttosio-1,6-bisfosfatasi', 'FBP1', '', 'Inibita da F-2,6-BP e AMP.', 'metformina (riduce la gluconeogenesi)'],
   ['f6p', 'g6p', 'Fosfoglucosio isomerasi', 'GPI'],
   ['g6p', 'glc', 'Glucosio-6-fosfatasi', 'G6PC', '', 'Solo fegato e rene; deficit → glicogenosi tipo I.']]);

v('glicogeno', 'en', 'Glicogeno (sintesi e demolizione)', ['nb'],
  'Nel cervello il glicogeno sta quasi tutto negli astrociti: una riserva rapida che viene trasformata in lattato per i neuroni durante l\'attività intensa e serve anche alla memoria. Sintesi (glicogeno sintasi) e demolizione (fosforilasi) sono regolate in modo reciproco da insulina, adrenalina e glucagone (PKA).',
  'Astrociti; fegato e muscolo nel resto del corpo.',
  ['glc|0|0|Glucosio|met', 'g6p|0|1|Glucosio-6-fosfato|met', 'g1p|0|2|Glucosio-1-fosfato|met', 'udpg|0|3|UDP-glucosio|met', 'gly|1.4|3|Glicogeno|met', 'lat|1.4|1|Glicolisi → lattato per il neurone|via|glicolisi', 'gn|1.4|4.2|Glicogenina (innesco)|prot'],
  [['glc', 'g6p', 'Esochinasi', 'HK1', 'ATP'], ['g6p', 'g1p', 'Fosfoglucomutasi', 'PGM1', '', '', '', 'rev'],
   ['g1p', 'udpg', 'UDP-glucosio pirofosforilasi', 'UGP2', 'UTP → PPi'],
   ['udpg', 'gly', 'Glicogeno sintasi + enzima ramificante', 'GYS1', '', 'Attivata da insulina (via GSK3 inibita); inibita da PKA. Ramificazioni: GBE1.'],
   ['gly', 'g1p', 'Glicogeno fosforilasi', 'PYGB', 'Pi; piridossal fosfato (PLP)', 'Attivata da noradrenalina e VIP (cAMP → PKA → fosforilasi chinasi). Deramificante: AGL.'],
   ['gn', 'gly', '', '', '', 'Malattia di Lafora (laforina/malina): poliglucosani nei neuroni, epilessia.', '', 'lega'],
   ['g6p', 'lat', '', '']]);

v('ppp', 'en', 'Via dei pentoso fosfati', ['nb', 'ag2'],
  'Fase ossidativa: produce NADPH, che serve a rigenerare il glutatione e alle biosintesi (lipidi, colesterolo). Fase non ossidativa: ribosio-5-fosfato per i nucleotidi, e scambio di zuccheri che rientrano nella glicolisi. I neuroni la usano molto per difendersi dallo stress ossidativo.',
  'Citosol; molto attiva nei neuroni e negli oligodendrociti (sintesi della mielina).',
  ['g6p|0|0|Glucosio-6-fosfato|met', 'pgl|0|1|6-Fosfogluconolattone|met', 'pg|0|2|6-Fosfogluconato|met', 'ru5p|0|3|Ribulosio-5-fosfato|met', 'r5p|-0.6|4.2|Ribosio-5-P → nucleotidi|met', 'xu5p|0.9|4.2|Xilulosio-5-fosfato|met', 'f6p|0.9|5.4|F6P + G3P → glicolisi|via|glicolisi', 'nadph|1.5|1.5|NADPH → glutatione, lipidi|via|gsh'],
  [['g6p', 'pgl', 'Glucosio-6-P deidrogenasi', 'G6PD', 'NADP⁺ → NADPH', 'Tappa limitante. Deficit di G6PD → emolisi (favismo).'],
   ['pgl', 'pg', 'Lattonasi', 'PGLS'], ['pg', 'ru5p', '6-Fosfogluconato deidrogenasi', 'PGD', 'NADP⁺ → NADPH; CO₂'],
   ['ru5p', 'r5p', 'Isomerasi', 'RPIA', '', '', '', 'rev'], ['ru5p', 'xu5p', 'Epimerasi', 'RPE', '', '', '', 'rev'],
   ['xu5p', 'f6p', 'Transchetolasi / transaldolasi', 'TKT', 'TPP (B1)', 'La transchetolasi dei globuli rossi misura la carenza di tiamina.', '', 'rev'],
   ['pgl', 'nadph', '', '', '', '', '', 'spont']]);

v('krebs', 'en', 'Ciclo di Krebs (acido citrico)', ['nb', 'ag1'],
  'L\'acetil-CoA si condensa con l\'ossalacetato e viene ossidato a 2 CO₂. Ogni giro produce 3 NADH e 1 FADH₂, che alimentano la catena respiratoria, e 1 GTP (o ATP, secondo l\'isoenzima della succinil-CoA sintetasi). Il ciclo fornisce anche precursori: α-chetoglutarato per il glutammato, succinil-CoA, citrato per i lipidi.',
  'Matrice mitocondriale.',
  ['aco|2.5|0|Acetil-CoA|met', 'oaa|1.73|1.35|Ossalacetato|met', 'cit|3.27|1.35|Citrato|met', 'icit|4.35|2.43|Isocitrato|met', 'akg|4.35|3.97|α-Chetoglutarato|met', 'sca|3.27|5.05|Succinil-CoA|met', 'suc|1.73|5.05|Succinato|met', 'fum|0.65|3.97|Fumarato|met', 'mal|0.65|2.43|Malato|met', 'glu|5.6|3.97|Glutammato|via|glugaba', 'cyt|4.6|0.4|Citrato → lipidi (citosol)|via|acidigrassi'],
  [['aco', 'cit', 'Citrato sintasi', 'CS', 'H₂O; CoA libero'], ['oaa', 'cit', 'Citrato sintasi', 'CS'],
   ['cit', 'icit', 'Aconitasi', 'ACO2', 'centro Fe-S', 'Sensibile al danno ossidativo.', '', 'rev'],
   ['icit', 'akg', 'Isocitrato deidrogenasi', 'IDH3A', 'NAD⁺ → NADH; CO₂', 'Tappa regolata (+ ADP, Ca²⁺). Mutazioni di IDH1/2 → 2-idrossiglutarato nei gliomi.'],
   ['akg', 'sca', 'α-KG deidrogenasi', 'OGDH', 'NAD⁺ → NADH; CO₂; TPP, lipoato', 'Ridotta nell\'Alzheimer; inibita dai ROS.'],
   ['sca', 'suc', 'Succinil-CoA sintetasi', 'SUCLA2', 'GDP → GTP', '', '', 'rev'],
   ['suc', 'fum', 'Succinato deidrogenasi (complesso II)', 'SDHA', 'FAD → FADH₂', 'È anche parte della catena respiratoria.', '', 'rev'],
   ['fum', 'mal', 'Fumarasi', 'FH', '', '', '', 'rev'], ['mal', 'oaa', 'Malato deidrogenasi', 'MDH2', 'NAD⁺ → NADH', '', '', 'rev'],
   ['akg', 'glu', 'GDH / transaminasi', 'GLUD1', '', '', '', 'rev'], ['cit', 'cyt', 'trasportatore del citrato', 'SLC25A1']]);

v('oxphos', 'en', 'Catena respiratoria, ATP e radicali liberi', ['nb', 'ag1', 'ag2'],
  'NADH e FADH₂ cedono elettroni ai complessi I-IV; il pompaggio di protoni crea il gradiente che l\'ATP sintasi usa per fare ATP. Una piccola parte degli elettroni sfugge ai complessi I e III e forma superossido: è la principale sorgente di ROS e cresce con l\'età (teoria mitocondriale dell\'invecchiamento).',
  'Membrana mitocondriale interna.',
  ['nadh|0|0|NADH|cof', 'c1|0|1|Complesso I|prot', 'fadh|1.4|0|FADH₂ (succinato)|cof', 'c2|1.4|1|Complesso II|prot', 'q|0.7|2|Coenzima Q|cof', 'c3|0.7|3|Complesso III|prot', 'cytc|0.7|4|Citocromo c|prot', 'c4|0.7|5|Complesso IV|prot', 'o2|0.7|6|O₂ → H₂O|met', 'h|2.2|3|Gradiente di H⁺|met', 'atp|2.2|4.2|ATP sintasi → ATP|prot',
   'sup|-0.8|2.6|Superossido (O₂•⁻)|tox', 'h2o2|-0.8|3.8|H₂O₂|tox', 'oh|-2|3.8|Radicale ossidrile (•OH)|tox', 'h2o|-0.8|5|H₂O|end'],
  [['nadh', 'c1', '', '', 'NADH → NAD⁺', 'Pompa 4 H⁺.', 'rotenone, MPP⁺ (Parkinson)'], ['fadh', 'c2', '', ''],
   ['c1', 'q', '', ''], ['c2', 'q', '', ''], ['q', 'c3', '', '', '', 'Ciclo Q: pompa 4 H⁺.', 'antimicina A'], ['c3', 'cytc', '', ''],
   ['cytc', 'c4', '', '', '', 'Pompa 2 H⁺. Se esce nel citosol avvia l\'apoptosi.', 'cianuro, CO'], ['c4', 'o2', '', ''],
   ['c3', 'h', 'pompaggio di protoni', ''], ['h', 'atp', 'ATP sintasi (complesso V)', 'ATP5F1A', 'ADP + Pi → ATP', 'Le proteine disaccoppianti (UCP) disperdono il gradiente e riducono i ROS.', 'oligomicina'],
   ['c1', 'sup', 'fuga di elettroni', '', '', 'Soprattutto ai complessi I e III.'],
   ['sup', 'h2o2', 'Superossido dismutasi', 'SOD2', 'Mn (SOD2), Cu/Zn (SOD1)', 'Mutazioni di SOD1 → SLA familiare.'],
   ['h2o2', 'oh', 'reazione di Fenton', '', 'Fe²⁺', 'Il ferro che si accumula con l\'età favorisce •OH.', '', 'spont'],
   ['h2o2', 'h2o', 'Catalasi / glutatione perossidasi', 'CAT', 'GSH → GSSG']]);

v('chetoni', 'en', 'Corpi chetonici', ['nb', 'ag1'],
  'Nel digiuno il fegato trasforma l\'acetil-CoA degli acidi grassi in acetoacetato e β-idrossibutirrato. Il cervello li usa al posto del glucosio (fino a circa due terzi del fabbisogno nel digiuno prolungato). Il fegato non li consuma perché non ha la SCOT. Il β-idrossibutirrato inibisce anche le HDAC: per questo è studiato nell\'invecchiamento.',
  'Sintesi nei mitocondri del fegato; uso nei mitocondri di neuroni e astrociti.',
  ['aco|0|0|Acetil-CoA (β-ossidazione)|met|acidigrassi', 'aacoa|0|1|Acetoacetil-CoA|met', 'hmg|0|2|HMG-CoA|met', 'aca|0|3|Acetoacetato|met', 'bhb|1.3|3|β-Idrossibutirrato|met', 'acet|0|4.2|Acetone (espirato)|end',
   'aca2|2.6|3|Acetoacetato (neurone)|met', 'aacoa2|2.6|2|Acetoacetil-CoA|met', 'aco2|2.6|1|Acetil-CoA → ciclo di Krebs|via|krebs'],
  [['aco', 'aacoa', 'Tiolasi', 'ACAT1', '', '', '', 'rev'],
   ['aacoa', 'hmg', 'HMG-CoA sintasi 2 (mitocondriale)', 'HMGCS2', 'acetil-CoA', 'Tappa limitante; indotta da glucagone, digiuno, dieta chetogenica (PPARα).'],
   ['hmg', 'aca', 'HMG-CoA liasi', 'HMGCL'],
   ['aca', 'bhb', 'β-Idrossibutirrato deidrogenasi', 'BDH1', 'NADH → NAD⁺', 'Il BHB inibisce le HDAC di classe I.', '', 'rev'],
   ['aca', 'acet', 'decarbossilazione spontanea', '', '', '', '', 'spont'],
   ['bhb', 'aca2', 'BDH1 + trasporto MCT1/2', 'BDH1', 'NAD⁺ → NADH', 'Dieta chetogenica: terapia dell\'epilessia farmacoresistente.'],
   ['aca2', 'aacoa2', 'SCOT (succinil-CoA transferasi)', 'OXCT1', 'succinil-CoA → succinato', 'Assente nel fegato.'],
   ['aacoa2', 'aco2', 'Tiolasi', 'ACAT1']]);

v('acidigrassi', 'en', 'Acidi grassi: sintesi e β-ossidazione', ['nb', 'ag1'],
  'Sintesi (citosol): acetil-CoA → malonil-CoA (ACC, tappa limitante) → palmitato (FAS, con NADPH). Demolizione (mitocondrio): il trasporto con la carnitina (CPT1) è la tappa limitante ed è inibito dal malonil-CoA, così le due vie non girano insieme. L\'AMPK spegne la sintesi e accende l\'ossidazione. Il cervello ossida pochi acidi grassi, ma li sintetizza per la mielina.',
  'Fegato e tessuto adiposo; nel cervello soprattutto oligodendrociti (mielina) e astrociti (β-ossidazione).',
  ['cit|1|0|Citrato (dal mitocondrio)|met|krebs', 'aco|1|1|Acetil-CoA (citosol)|met', 'mal|1|2|Malonil-CoA|met', 'pal|1|3|Palmitato (C16)|lip', 'lc|1|4|Acidi grassi a lunga catena, DHA|lip',
   'acyl|2.6|3|Acil-CoA|lip', 'acar|2.6|2|Acil-carnitina (mitocondrio)|lip', 'beta|2.6|1|β-Ossidazione|met', 'aco2|2.6|0|Acetil-CoA → Krebs, chetoni|via|chetoni'],
  [['cit', 'aco', 'ATP-citrato liasi', 'ACLY', 'ATP, CoA'],
   ['aco', 'mal', 'Acetil-CoA carbossilasi', 'ACACA', 'ATP, biotina, HCO₃⁻', 'Tappa limitante. + citrato, insulina; − AMPK (fosforilazione), acil-CoA.'],
   ['mal', 'pal', 'Acido grasso sintasi (FAS)', 'FASN', '7 malonil-CoA, 14 NADPH'],
   ['pal', 'lc', 'Elongasi e desaturasi', 'ELOVL4', 'NADPH, O₂', 'Essenziali sono il linoleico e l\'α-linolenico: i mammiferi non sanno inserire doppi legami oltre il C9. Dal linoleico si forma l\'arachidonico; il DHA si forma poco dall\'α-linolenico e arriva soprattutto con la dieta.'],
   ['pal', 'acyl', 'Acil-CoA sintetasi', 'ACSL1', 'ATP, CoA'],
   ['acyl', 'acar', 'CPT1 (carnitina palmitoiltransferasi)', 'CPT1A', 'carnitina', 'Tappa limitante; inibita dal malonil-CoA.'],
   ['acar', 'beta', 'CPT2 → acil-CoA deidrogenasi, idratasi, 3-OH-acil-CoA DH, tiolasi', 'ACADM', 'FAD, NAD⁺', 'Ogni giro: 1 FADH₂, 1 NADH, 1 acetil-CoA.'],
   ['beta', 'aco2', '', '']]);

/* ---------------- LIPIDI ---------------- */
v('colesterolo', 'lip', 'Colesterolo', ['nb'],
  'Il cervello contiene circa un quarto del colesterolo del corpo, quasi tutto nella mielina, e lo sintetizza da sé perché le lipoproteine non attraversano la barriera. La HMG-CoA reduttasi è la tappa limitante (statine), controllata da SREBP2. Il farnesil-PP serve anche a prenilare le proteine (farnesil transferasi su Ras). L\'eccesso esce come 24S-idrossicolesterolo.',
  'Reticolo endoplasmatico liscio; astrociti (forniscono colesterolo ai neuroni con ApoE) e oligodendrociti.',
  ['aco|0|0|Acetil-CoA|met', 'aacoa|0|1|Acetoacetil-CoA|met', 'hmg|0|2|HMG-CoA|met', 'mev|0|3|Mevalonato|met', 'ipp|0|4|Isopentenil-PP (C5)|lip', 'fpp|0|5|Farnesil-PP (C15)|lip', 'sq|0|6|Squalene (C30)|lip', 'lan|0|7|Lanosterolo|lip', 'chol|0|8|Colesterolo|lip',
   'pren|1.5|5|Prenilazione (Ras, Rab), CoQ, dolicolo|prot', 'oh24|1.5|8|24S-Idrossicolesterolo (esce dal cervello)|end', 'ster|-1.3|8|Steroidi e neurosteroidi|via|steroidi', 'apoe|-1.3|7|ApoE → neuroni|prot'],
  [['aco', 'aacoa', 'Tiolasi', 'ACAT2'], ['aacoa', 'hmg', 'HMG-CoA sintasi 1 (citosolica)', 'HMGCS1'],
   ['hmg', 'mev', 'HMG-CoA reduttasi', 'HMGCR', '2 NADPH', 'Tappa limitante; inibita dal colesterolo (SREBP2) e dalla fosforilazione (AMPK).', 'statine'],
   ['mev', 'ipp', 'chinasi + decarbossilasi', 'MVK', '3 ATP'], ['ipp', 'fpp', 'Farnesil-PP sintasi', 'FDPS', '', '', 'bisfosfonati'],
   ['fpp', 'sq', 'Squalene sintasi', 'FDFT1', 'NADPH'], ['sq', 'lan', 'Squalene epossidasi + ciclasi', 'SQLE', 'O₂, NADPH'],
   ['lan', 'chol', 'circa 20 tappe (DHCR24, DHCR7)', 'DHCR7', '', 'Deficit di DHCR7 → sindrome di Smith-Lemli-Opitz.'],
   ['fpp', 'pren', 'Farnesil / geranilgeranil transferasi', 'FNTA'],
   ['chol', 'oh24', 'Colesterolo 24-idrossilasi', 'CYP46A1', '', 'Solo nei neuroni; attraversa la barriera.'],
   ['chol', 'ster', '', ''], ['chol', 'apoe', '', '', '', 'ApoE4: rischio Alzheimer.', '', 'lega']]);

v('steroidi', 'lip', 'Steroidi e neurosteroidi', ['nb', 'ag1'],
  'Tutto parte dal colesterolo nel mitocondrio: il suo ingresso (StAR, TSPO) è la tappa limitante, poi CYP11A1 lo taglia in pregnenolone. Il cervello produce neurosteroidi propri, come l\'allopregnanolone (modulatore positivo dei recettori GABA-A). Il surrene produce cortisolo; l\'aromatasi cerebrale fa estradiolo neuroprotettivo.',
  'Mitocondri e reticolo; surrene, gonadi, neuroni e glia.',
  ['chol|1|0|Colesterolo|lip|colesterolo', 'preg|1|1|Pregnenolone|lip', 'prog|1|2|Progesterone|lip', 'dhp|-0.2|3|5α-Diidroprogesterone|lip', 'allo|-0.2|4|Allopregnanolone|nt',
   'ohp|1|3|17-OH-progesterone|lip', 'doc|1|4|11-Desossicortisolo|lip', 'cort|1|5|Cortisolo|lip', 'dhea|2.4|2|DHEA (e DHEA-S)|lip', 'tes|2.4|3|Testosterone|lip', 'e2|2.4|4|Estradiolo|lip'],
  [['chol', 'preg', 'CYP11A1 (P450scc)', 'CYP11A1', 'NADPH, O₂', 'Tappa limitante: trasporto nel mitocondrio da StAR e TSPO.'],
   ['preg', 'prog', '3β-HSD', 'HSD3B1', 'NAD⁺'], ['prog', 'dhp', '5α-Reduttasi', 'SRD5A1', 'NADPH', '', 'finasteride, dutasteride'],
   ['dhp', 'allo', '3α-HSD (AKR1C)', 'AKR1C1', 'NADPH', 'Modulatore positivo GABA-A; cala nello stress e nella depressione post-partum.', 'brexanolone, zuranolone (analoghi)'],
   ['prog', 'ohp', 'CYP17A1 (17α-idrossilasi)', 'CYP17A1'], ['ohp', 'doc', 'CYP21A2', 'CYP21A2', '', 'Deficit → iperplasia surrenale congenita.'],
   ['doc', 'cort', 'CYP11B1', 'CYP11B1', '', 'Asse HPA; agisce su GR e MR (ippocampo).', 'metirapone'],
   ['preg', 'dhea', 'CYP17A1 (17,20-liasi)', 'CYP17A1', '', 'In circolo si conserva come DHEA-S (solfato). Il DHEA cala molto con l\'età.'],
   ['dhea', 'tes', '3β-HSD (→ androstenedione), 17β-HSD', 'HSD17B3'], ['tes', 'e2', 'Aromatasi', 'CYP19A1', '', 'Attiva nel cervello: neuroprotezione e plasticità.', 'letrozolo']], 'nucl');

v('fosfolipidi', 'lip', 'Fosfolipidi di membrana (via di Kennedy) e inositolo', ['nb'],
  'La fosfatidilcolina e la fosfatidiletanolammina si costruiscono attivando la testa polare con CTP (via di Kennedy). La CCT è la tappa limitante. Il fosfatidilinositolo, fosforilato a PIP₂, è il substrato della fosfolipasi C e quindi la sorgente di IP₃ e DAG.',
  'Reticolo endoplasmatico; membrana plasmatica per le fosforilazioni dell\'inositolo.',
  ['cho|0|0|Colina|met', 'pcho|0|1|Fosfocolina|met', 'cdpc|0|2|CDP-colina (citicolina)|met', 'pc|0|3|Fosfatidilcolina|lip', 'dag|1.3|2|Diacilglicerolo|lip', 'pa|2.6|1|Acido fosfatidico|lip', 'cdpdag|2.6|2|CDP-DAG|lip', 'ino|3.9|2|mio-Inositolo|met', 'pi|2.6|3|Fosfatidilinositolo|lip', 'pip2|2.6|4|PIP₂|lip', 'ip3|2|5.2|IP₃ + DAG|via|messaggeri', 'ps|1.3|4|Fosfatidilserina|lip'],
  [['cho', 'pcho', 'Colina chinasi', 'CHKA', 'ATP'], ['pcho', 'cdpc', 'CTP:fosfocolina citidiltransferasi (CCT)', 'PCYT1A', 'CTP', 'Tappa limitante.', 'citicolina (integratore)'],
   ['cdpc', 'pc', 'Colina fosfotransferasi', 'CHPT1'], ['dag', 'pc', '', ''],
   ['pa', 'dag', 'Fosfatasi (lipina)', 'LPIN1'], ['pa', 'cdpdag', 'CDS', 'CDS1', 'CTP'], ['cdpdag', 'pi', 'PI sintasi', 'CDIPT'], ['ino', 'pi', '', '', '', 'Il litio riduce l\'inositolo libero (ipotesi della deplezione).'],
   ['pi', 'pip2', 'PI4K, PIP5K', 'PIP5K1A', '2 ATP'], ['pip2', 'ip3', 'Fosfolipasi Cβ', 'PLCB1', '', 'Attivata da recettori Gq.'], ['pc', 'ps', 'PS sintasi (scambio di testa)', 'PTDSS1', '', 'La PS esposta all\'esterno è un segnale «mangiami» per la microglia.']], 'gq');

v('sfingolipidi', 'lip', 'Sfingolipidi, gangliosidi e mielina', ['nb', 'mol'],
  'La ceramide è il nodo centrale: diventa sfingomielina, galattosilceramide e solfatide (i lipidi tipici della mielina) e glucosilceramide, base dei gangliosidi. I difetti di degradazione lisosomiale causano le sfingolipidosi (Tay-Sachs, Gaucher, Krabbe, leucodistrofia metacromatica).',
  'Reticolo (ceramide), Golgi (glicosilazioni), lisosomi (degradazione); oligodendrociti per la mielina.',
  ['ser|1|0|Serina + palmitoil-CoA|aa', 'ksph|1|1|3-Chetosfinganina|lip', 'sph|1|2|Sfinganina|lip', 'dhc|1|3|Diidroceramide|lip', 'cer|1|4|Ceramide|lip', 'sm|-0.3|5|Sfingomielina|lip', 'gal|1|5.4|Galattosilceramide|lip', 'sulf|1|6.6|Solfatide|lip',
   'glc|2.3|5|Glucosilceramide|lip', 'gm3|2.3|6|GM3 (via lattosilceramide)|lip', 'gm2|2.3|7|GM2|lip', 'gm1|2.3|8|GM1|lip', 's1p|3.5|4|Sfingosina-1-fosfato|nt'],
  [['ser', 'ksph', 'Serina palmitoiltransferasi', 'SPTLC1', 'PLP', 'Tappa limitante. Mutazioni → neuropatia sensitiva ereditaria (HSAN1).', 'miriocina'],
   ['ksph', 'sph', 'KDSR', 'KDSR', 'NADPH'], ['sph', 'dhc', 'Ceramide sintasi 1-6', 'CERS1', 'acil-CoA'], ['dhc', 'cer', 'Desaturasi DES1', 'DEGS1', '', 'La ceramide è anche un segnale pro-apoptotico.'],
   ['cer', 'sm', 'Sfingomielina sintasi', 'SGMS1', 'PC → DAG', 'Niemann-Pick A/B: deficit di sfingomielinasi.', '', 'rev'],
   ['cer', 'gal', 'Ceramide galattosiltransferasi', 'UGT8', 'UDP-galattosio', 'Krabbe: deficit di GALC (degradazione).'],
   ['gal', 'sulf', 'Cerebroside solfotransferasi', 'GAL3ST1', 'PAPS', 'Leucodistrofia metacromatica: deficit di ARSA.'],
   ['cer', 'glc', 'Glucosilceramide sintasi', 'UGCG', 'UDP-glucosio', 'Gaucher: deficit di GBA (fattore di rischio per Parkinson).', 'miglustat'],
   ['glc', 'gm3', 'LacCer sintasi + ST3GAL5', 'ST3GAL5', 'UDP-Gal, CMP-acido sialico'], ['gm3', 'gm2', 'B4GALNT1', 'B4GALNT1', 'UDP-GalNAc', 'Tay-Sachs: deficit di esosaminidasi A.'],
   ['gm2', 'gm1', 'B3GALT4', 'B3GALT4', 'UDP-Gal', 'GM1-gangliosidosi: deficit di β-galattosidasi.'],
   ['cer', 's1p', 'Ceramidasi + sfingosina chinasi', 'SPHK1', 'ATP', 'Agisce sui recettori S1P (linfociti, glia).', 'fingolimod (sclerosi multipla)']]);

v('naa', 'lip', 'N-acetilaspartato (NAA) e mielina', ['nb'],
  'Il neurone sintetizza NAA nei mitocondri e lo cede all\'oligodendrocita, che lo scinde in acetato usato per costruire i lipidi della mielina. Il picco di NAA in spettroscopia RM è un marcatore di integrità neuronale.',
  'Mitocondri neuronali (sintesi), oligodendrociti (idrolisi).',
  ['asp|0|0|Aspartato|aa', 'aco|1.3|0|Acetil-CoA|met', 'naa|0.6|1|N-Acetilaspartato|met', 'naag|1.9|2|NAAG (neuropeptide)|nt', 'ac|0|2.4|Acetato (oligodendrocita)|met', 'asp2|-1.2|2.4|Aspartato|aa', 'lip|0|3.6|Acidi grassi e colesterolo della mielina|via|acidigrassi'],
  [['asp', 'naa', 'Aspartato N-acetiltransferasi', 'NAT8L'], ['aco', 'naa', 'NAT8L', 'NAT8L'],
   ['naa', 'naag', 'NAAG sintetasi', 'RIMKLA', 'glutammato, ATP', 'Agonista mGluR3; idrolizzato da GCPII.'],
   ['naa', 'ac', 'Aspartoacilasi', 'ASPA', '', 'Deficit → malattia di Canavan (leucodistrofia spongiforme).'], ['naa', 'asp2', 'ASPA', 'ASPA'],
   ['ac', 'lip', 'acetil-CoA sintetasi', 'ACSS2']]);

v('eicosanoidi', 'lip', 'Eicosanoidi: prostaglandine e leucotrieni', ['nb', 'ag2'],
  'Non sono immagazzinati: si producono al momento dall\'acido arachidonico liberato dalle membrane. Le cicloossigenasi (COX) fanno prostaglandine e trombossani; le lipossigenasi (LOX) fanno leucotrieni. Nel cervello l\'acido arachidonico viene soprattutto dal 2-AG (MAGL).',
  'Membrane e reticolo; neuroni, microglia, endotelio.',
  ['pl|2|0|Fosfolipidi di membrana|lip', 'ag|3.3|0|2-AG (endocannabinoide)|via|endocannabinoidi', 'aa|2|1|Acido arachidonico|lip', 'pgh2|1|2|PGH₂|lip', 'pge2|0|3|PGE₂|lip', 'pgi2|1|3|Prostaciclina (PGI₂)|lip', 'txa2|2|3|Trombossano A₂|lip',
   'hpete|3.3|2|5-HPETE|lip', 'lta4|3.3|3|Leucotriene A₄|lip', 'ltb4|2.9|4|LTB₄|lip', 'ltc4|4.1|4|LTC₄ (cisteinil-LT)|lip'],
  [['pl', 'aa', 'Fosfolipasi A₂ citosolica', 'PLA2G4A', 'Ca²⁺', 'Attivata da Ca²⁺ e MAPK.', 'glucocorticoidi (indiretti)'],
   ['ag', 'aa', 'MAGL', 'MGLL', '', 'Principale fonte di arachidonato nel cervello.', 'JZL184'],
   ['aa', 'pgh2', 'COX-1 / COX-2', 'PTGS2', '2 O₂', 'COX-2 è inducibile (infiammazione) ma anche costitutiva nei neuroni.', 'FANS (aspirina irreversibile), coxib'],
   ['pgh2', 'pge2', 'mPGES-1', 'PTGES', '', 'Febbre (ipotalamo), dolore, sensibilizzazione dei nocicettori.'],
   ['pgh2', 'pgi2', 'Prostaciclina sintasi', 'PTGIS', '', 'Vasodilatazione, antiaggregante.'], ['pgh2', 'txa2', 'Trombossano sintasi', 'TBXAS1', '', 'Aggregazione piastrinica.'],
   ['aa', 'hpete', '5-LOX + FLAP', 'ALOX5', 'O₂', '', 'zileuton, MK-886'], ['hpete', 'lta4', '5-LOX', 'ALOX5'],
   ['lta4', 'ltb4', 'LTA₄ idrolasi', 'LTA4H', '', 'Chemiotattico per i neutrofili.'], ['lta4', 'ltc4', 'LTC₄ sintasi', 'LTC4S', 'GSH', '', 'montelukast (blocca il recettore)']], 'eico');

v('endocannabinoidi', 'lip', 'Endocannabinoidi: 2-AG e anandamide', ['nb'],
  'Prodotti «on demand» dalla membrana postsinaptica quando entra Ca²⁺ o si attivano recettori Gq; viaggiano all\'indietro fino al CB1 presinaptico e riducono il rilascio. Il 2-AG è il principale (DAGLα → MAGL); l\'anandamide è più scarsa (NAPE-PLD → FAAH). Argomento centrale in neurobiochimica.',
  'Spina postsinaptica (sintesi); terminale presinaptico (CB1, MAGL); FAAH postsinaptica.',
  ['pip2|0|0|PIP₂|lip', 'dag|0|1|DAG|lip', 'ag|0|2|2-AG|nt', 'aa|0|3.4|Acido arachidonico + glicerolo|via|eicosanoidi', 'pe|2.4|0|Fosfatidiletanolammina|lip', 'nape|2.4|1|NAPE|lip', 'aea|2.4|2|Anandamide (AEA)|nt', 'aa2|2.4|3.4|Arachidonato + etanolammina|end', 'cb1|1.2|3|CB1 / CB2 (e TRPV1)|prot'],
  [['pip2', 'dag', 'Fosfolipasi Cβ', 'PLCB1', '', 'Attivata da mGluR5 / M1 (Gq).'], ['dag', 'ag', 'DAG lipasi α', 'DAGLA', '', 'Nella spina postsinaptica.', 'tetraidrolipstatina'],
   ['ag', 'aa', 'Monoacilglicerolo lipasi (MAGL)', 'MGLL', '', 'Nel terminale presinaptico.', 'JZL184'],
   ['pe', 'nape', 'N-aciltransferasi', 'PLAAT1', 'Ca²⁺'], ['nape', 'aea', 'NAPE-PLD', 'NAPEPLD'],
   ['aea', 'aa2', 'FAAH', 'FAAH', '', 'Nella postsinapsi.', 'URB597'],
   ['ag', 'cb1', '', '', '', 'Agonista pieno di CB1.', 'THC (agonista parziale), rimonabant (antagonista)', 'lega'], ['aea', 'cb1', '', '', '', 'Agonista parziale CB1; attiva anche TRPV1.', '', 'lega']], 'ecb');

/* ---------------- MESSAGGERI ---------------- */
v('messaggeri', 'msg', 'Secondi messaggeri: cAMP, cGMP, IP₃, DAG, Ca²⁺', ['nb'],
  'I recettori di membrana accendono enzimi che producono piccole molecole diffusibili. Gs/Gi regolano l\'adenilato ciclasi (cAMP → PKA); Gq attiva la PLCβ (IP₃ → Ca²⁺ dal reticolo, DAG → PKC). Le fosfodiesterasi spengono il segnale.',
  'Membrana plasmatica e citosol; reticolo endoplasmatico per il Ca²⁺.',
  ['atp|0|0|ATP|met', 'camp|0|1|cAMP|nt', 'amp|0|2.2|AMP|end', 'pka|1.2|2.2|PKA, EPAC, canali HCN|prot',
   'pip2|2.6|0|PIP₂|lip', 'ip3|2.6|1|IP₃|nt', 'dag|3.9|1|DAG|nt', 'ca|2.6|2.2|Ca²⁺ dal reticolo (IP₃R)|met', 'pkc|3.9|2.2|PKC|prot', 'ino|1.6|3.4|Inositolo (riciclo)|met', 'ag|5.1|2.2|2-AG|via|endocannabinoidi'],
  [['atp', 'camp', 'Adenilato ciclasi', 'ADCY1', 'Gs ↑, Gi ↓; Ca²⁺/CaM (AC1, AC8)', '', 'forskolina (attivatore)'],
   ['camp', 'amp', 'Fosfodiesterasi (PDE4)', 'PDE4B', '', '', 'rolipram, caffeina, teofillina'], ['camp', 'pka', '', '', '', '', '', 'lega'],
   ['pip2', 'ip3', 'Fosfolipasi Cβ', 'PLCB1', 'Gq, Ca²⁺'], ['pip2', 'dag', 'PLCβ', 'PLCB1'], ['ip3', 'ca', '', '', '', '', '', 'lega'], ['dag', 'pkc', '', '', 'Ca²⁺, fosfatidilserina', '', 'esteri del forbolo (attivatori)', 'lega'],
   ['ip3', 'ino', 'Inositolo fosfatasi (IMPasi)', 'IMPA1', '', '', 'litio'], ['dag', 'ag', 'DAGLα', 'DAGLA']], 'gs');

v('gas', 'msg', 'Gasotrasmettitori: NO, CO, H₂S', ['nb', 'ag2'],
  'Gas che diffondono attraverso le membrane senza vescicole né recettori di membrana. L\'NO nasce dall\'arginina (nNOS, attivata dal Ca²⁺ entrato dai recettori NMDA) e attiva la guanilato ciclasi solubile; con il superossido forma perossinitrito, molto tossico. CO e H₂S hanno ruoli simili e minori.',
  'Postsinapsi (nNOS legata a PSD-95), endotelio (eNOS), microglia (iNOS).',
  ['arg|0|0|L-Arginina|aa', 'no|0|1|NO + citrullina|nt', 'sgc|0|2|Guanilato ciclasi solubile|prot', 'gtp|1.3|2|GTP|met', 'cgmp|1.3|3|cGMP|nt', 'pkg|0.3|4|PKG, canali CNG|prot', 'gmp|2.3|4|5\'-GMP|end', 'onoo|-1.3|2|Perossinitrito (ONOO⁻)|tox',
   'heme|3|0|Eme|met', 'co|3|1|CO + biliverdina + Fe²⁺|nt', 'bil|3|2|Bilirubina (antiossidante)|met', 'cys|4.3|0|Cisteina / omocisteina|aa|sam', 'h2s|4.3|1|H₂S|nt'],
  [['arg', 'no', 'NO sintasi neuronale (nNOS)', 'NOS1', 'O₂, NADPH, BH4, FAD/FMN, eme; Ca²⁺/calmodulina', 'Attivata dal Ca²⁺ entrato dagli NMDA.', 'L-NAME, 7-nitroindazolo'],
   ['no', 'sgc', '', '', 'lega l\'eme', '', '', 'lega'], ['gtp', 'cgmp', 'Guanilato ciclasi solubile', 'GUCY1A1'], ['cgmp', 'pkg', '', '', '', '', '', 'lega'],
   ['cgmp', 'gmp', 'PDE5 / PDE9', 'PDE5A', '', '', 'sildenafil'], ['no', 'onoo', 'con il superossido', '', 'O₂•⁻', 'Nitra le tirosine delle proteine: neurodegenerazione.', '', 'spont'],
   ['heme', 'co', 'Eme ossigenasi 2 / 1', 'HMOX1', 'O₂, NADPH', 'HO-1 è inducibile (Nrf2).'], ['co', 'bil', 'Biliverdina reduttasi', 'BLVRA', 'NADPH'],
   ['cys', 'h2s', 'CBS, CSE, 3-MST', 'CBS', 'PLP']]);

v('tiroide', 'msg', 'Ormoni tiroidei e attivazione cerebrale', ['nb'],
  'La tiroide produce soprattutto T4. Nel cervello l\'ormone attivo T3 si forma localmente: la deiodinasi di tipo 2 negli astrociti converte T4 in T3, che passa ai neuroni (MCT8) e agisce su recettori nucleari. Essenziale per lo sviluppo del cervello (ipotiroidismo congenito).',
  'Tiroide (sintesi); astrociti e tanyciti (DIO2); neuroni (DIO3, recettori TR).',
  ['i|0|0|Ioduro (NIS)|met', 'tg|1.3|0|Tirosine della tireoglobulina|prot', 'mitdit|0.6|1|MIT e DIT|met', 't4|0.6|2|Tiroxina (T4)|nt', 't3|0|3.2|T3 (attiva)|nt', 'rt3|1.4|3.2|T3 inversa (inattiva)|end', 'tr|0|4.4|Recettori nucleari TRα / TRβ|prot'],
  [['i', 'mitdit', 'Tireoperossidasi (TPO)', 'TPO', 'H₂O₂ (DUOX)', '', 'metimazolo, propiltiouracile'], ['tg', 'mitdit', 'TPO', 'TPO'],
   ['mitdit', 't4', 'Accoppiamento (TPO) e proteolisi', 'TPO', '', 'Stimolato dal TSH.'],
   ['t4', 't3', 'Deiodinasi tipo 2', 'DIO2', 'selenio', 'Negli astrociti: fonte del T3 cerebrale.'],
   ['t4', 'rt3', 'Deiodinasi tipo 3', 'DIO3', 'selenio', 'Nei neuroni; inattiva l\'ormone.'],
   ['t3', 'tr', '', '', '', 'Ingresso nel neurone con MCT8 (sindrome di Allan-Herndon-Dudley).', '', 'lega']]);

v('neuropeptidi', 'msg', 'Neuropeptidi: maturazione del POMC', ['nb'],
  'I neuropeptidi nascono da precursori lunghi (oltre 90 aminoacidi) sintetizzati nel reticolo, impacchettati nelle vescicole a nucleo denso e tagliati da proconvertasi (PC1/3, PC2) e carbossipeptidasi E; molti vengono poi amidati (PAM). Dallo stesso gene escono peptidi diversi in tessuti diversi. Lo stesso schema vale per la proinsulina (insulina + peptide C).',
  'Reticolo → Golgi → vescicole a nucleo denso (maturazione durante il trasporto).',
  ['pre|1|0|Pre-pro-opiomelanocortina|prot', 'pomc|1|1|POMC|prot', 'acth|0|2|ACTH|nt', 'blph|2|2|β-Lipotropina|prot', 'amsh|0|3|α-MSH|nt', 'clip|-1.2|3|CLIP|end', 'bend|2|3|β-Endorfina|nt', 'glph|3.2|3|γ-Lipotropina|end'],
  [['pre', 'pomc', 'Peptidasi del segnale', 'SEC11A', '', 'Nel reticolo.'],
   ['pomc', 'acth', 'Proconvertasi 1/3', 'PCSK1', '', 'Nell\'adenoipofisi la maturazione si ferma qui (ACTH → surrene).'],
   ['pomc', 'blph', 'PC1/3', 'PCSK1'],
   ['acth', 'amsh', 'PC2 + carbossipeptidasi E + PAM + N-acetilazione', 'PCSK2', 'Cu²⁺, ascorbato (PAM)', 'Nel nucleo arcuato: α-MSH → MC4R → sazietà.'],
   ['acth', 'clip', 'PC2', 'PCSK2'], ['blph', 'bend', 'PC2', 'PCSK2', '', 'Oppioide endogeno (recettore μ).'], ['blph', 'glph', 'PC2', 'PCSK2']]);

/* ---------------- REDOX E COFATTORI ---------------- */
v('gsh', 'red', 'Glutatione: sintesi e ciclo redox', ['ag2', 'nb'],
  'Il glutatione (γ-Glu-Cys-Gly) è il principale antiossidante del cervello. La GCL è la tappa limitante (subunità GCLC e GCLM, indotte da Nrf2) ed è inibita dal GSH stesso. La glutatione perossidasi usa GSH per ridurre H₂O₂ e perossidi lipidici; la glutatione reduttasi lo rigenera con NADPH. Con l\'età la sintesi de novo cala.',
  'Astrociti (ricchi di GSH) che forniscono Cys-Gly ai neuroni; neuroni (EAAC1 per la cisteina).',
  ['glu|0|0|Glutammato|aa', 'cys|1.3|0|Cisteina (fattore limitante)|aa|sam', 'ggc|0.6|1|γ-Glutamilcisteina|met', 'gly|1.9|1|Glicina|aa', 'gsh|1.2|2|Glutatione ridotto (GSH)|cof', 'gssg|0|3.4|Glutatione ossidato (GSSG)|cof', 'h2o2|2.4|3.4|H₂O₂ / perossidi lipidici|tox', 'h2o|2.4|4.6|H₂O / alcoli lipidici|end', 'nadph|-1.2|2.2|NADPH (pentoso fosfati)|via|ppp', 'mg|3.6|2|Metilgliossale → D-lattato|via|age'],
  [['glu', 'ggc', 'Glutammato-cisteina ligasi (GCL)', 'GCLC', 'ATP', 'Tappa limitante; GCLC catalitica + GCLM modulatrice; indotta da Nrf2; inibita da GSH.', 'buthionine sulfoximine (inibitore)'],
   ['cys', 'ggc', 'GCL', 'GCLC'], ['ggc', 'gsh', 'Glutatione sintetasi', 'GSS', 'ATP'], ['gly', 'gsh', 'GSS', 'GSS'],
   ['gsh', 'gssg', 'Glutatione perossidasi (GPx1, GPX4)', 'GPX4', 'selenio', 'GPX4 riduce i perossidi lipidici: se manca → ferroptosi.'],
   ['gssg', 'gsh', 'Glutatione reduttasi', 'GSR', 'NADPH → NADP⁺', 'N-acetilcisteina e GlyNAC aumentano il GSH.'],
   ['h2o2', 'h2o', '', '', '', '', '', 'spont'], ['nadph', 'gssg', '', '', '', '', '', 'lega'], ['gsh', 'mg', 'Gliossalasi I e II', 'GLO1', '', 'Elimina il metilgliossale che forma AGE.']]);

v('sam', 'red', 'Ciclo della metionina, SAM e omocisteina', ['nb', 'ag2', 'mol'],
  'La S-adenosilmetionina (SAM) è il donatore universale di metili: DNA e istoni (epigenetica), COMT, PNMT, HNMT, sintesi di melatonina e fosfatidilcolina. Il prodotto SAH dà omocisteina, che torna metionina (folati e B12) o diventa cisteina (B6). L\'omocisteina alta è un fattore di rischio per demenza e ictus.',
  'Tutte le cellule; nel cervello manca la via della betaina, quindi conta molto la metionina sintasi.',
  ['met|1|0|Metionina|aa', 'sam|2.3|1|S-Adenosilmetionina (SAM)|cof', 'sah|2.3|2.3|S-Adenosilomocisteina|met', 'hcy|1|3|Omocisteina|tox', 'cysta|1|4.2|Cistationina|met', 'cys|1|5.4|Cisteina|aa', 'gsh|2.3|5.4|Glutatione|via|gsh', 'tau|-0.3|5.4|Taurina|met', 'ado|3.4|3|Adenosina|via|adenosina', 'mthf|-0.4|1.5|5-Metil-THF (folato)|cof', 'meth|3.6|1.6|DNA, istoni, catecolamine metilati|end'],
  [['met', 'sam', 'Metionina adenosiltransferasi', 'MAT2A', 'ATP'], ['sam', 'sah', 'Metiltransferasi (DNMT, COMT, PNMT…)', 'DNMT1'], ['sam', 'meth', '', '', 'CH₃'],
   ['sah', 'hcy', 'SAH idrolasi', 'AHCY', '', 'Il SAH inibisce le metiltransferasi.', '', 'rev'], ['sah', 'ado', '', ''],
   ['hcy', 'met', 'Metionina sintasi', 'MTR', 'vitamina B12; 5-metil-THF', 'Carenza di B12 o folato → omocisteina alta, degenerazione subacuta del midollo.'],
   ['mthf', 'hcy', 'MTHFR (fornisce il metile)', 'MTHFR', 'FAD', 'Variante C677T: enzima meno stabile.', '', 'lega'],
   ['hcy', 'cysta', 'Cistationina β-sintasi', 'CBS', 'PLP (B6); serina', 'Deficit → omocistinuria.'], ['cysta', 'cys', 'Cistationina γ-liasi', 'CTH', 'PLP'],
   ['cys', 'gsh', 'GCL', 'GCLC'], ['cys', 'tau', 'CDO, CSAD', 'CDO1', '', 'Taurina: osmolita e modulatore GABA-A/glicina.']]);

v('nad', 'red', 'NAD⁺: sintesi, recupero e consumo', ['ag2', 'ag1'],
  'Il NAD⁺ serve alle reazioni redox (glicolisi, Krebs) e come substrato consumato da sirtuine, PARP, CD38 e SARM1. Si forma soprattutto per recupero dalla nicotinammide (NAMPT, tappa limitante). Con l\'età il NAD⁺ cala (CD38 aumenta, NAMPT diminuisce): i precursori NMN e NR sono studiati come terapie anti-invecchiamento.',
  'Citosol, nucleo (NMNAT1), Golgi/assone (NMNAT2), mitocondri (NMNAT3).',
  ['na|0|0|Acido nicotinico (niacina)|met', 'quin|1.2|0|Acido chinolinico (dal triptofano)|met|serotonina', 'namn|0.6|1|NaMN|met', 'naad|0.6|2|NaAD|met', 'nad|1.6|3|NAD⁺|cof', 'nam|2.8|1|Nicotinammide (NAM)|met', 'nmn|2.8|2|NMN|met', 'nr|4|1|Nicotinammide riboside (NR)|met', 'cons|4|3.2|Sirtuine, PARP, CD38, SARM1|prot', 'nadh|0.4|4.2|NADH (glicolisi, Krebs)|cof'],
  [['na', 'namn', 'NAPRT', 'NAPRT', 'PRPP'], ['quin', 'namn', 'QPRT', 'QPRT', 'PRPP'], ['namn', 'naad', 'NMNAT1-3', 'NMNAT1', 'ATP'], ['naad', 'nad', 'NAD sintetasi', 'NADSYN1', 'glutammina, ATP'],
   ['nam', 'nmn', 'NAMPT', 'NAMPT', 'PRPP', 'Tappa limitante; ritmo circadiano (CLOCK/BMAL1); cala con l\'età.', 'FK866 (inibitore)'],
   ['nr', 'nmn', 'NR chinasi', 'NMRK1', 'ATP'], ['nmn', 'nad', 'NMNAT1-3', 'NMNAT2', 'ATP', 'NMNAT2 nell\'assone: se cala si attiva SARM1 → degenerazione walleriana.'],
   ['nad', 'cons', '', '', '', 'Consumano NAD⁺ e liberano NAM. CD38 aumenta con l\'età.', '78c (inibitore di CD38)'], ['cons', 'nam', '', ''],
   ['nad', 'nadh', 'deidrogenasi', '', '', '', '', 'rev']]);

v('bh4', 'red', 'Tetraidrobiopterina (BH4)', ['nb'],
  'BH4 è il cofattore delle idrossilasi aromatiche (fenilalanina, tirosina, triptofano) e delle NO sintasi: senza BH4 non si formano dopamina, serotonina e NO. Si sintetizza dal GTP; dopo ogni reazione viene rigenerata.',
  'Neuroni monoaminergici, fegato, endotelio.',
  ['gtp|0|0|GTP|met', 'dnp|0|1|Diidroneopterina trifosfato|met', 'ptp|0|2|6-Piruvoil-tetraidropterina|met', 'bh4|0|3|BH4|cof', 'qbh2|1.6|3|q-Diidrobiopterina|met', 'enz|1.6|1.6|TH, TPH, PAH, NOS|prot'],
  [['gtp', 'dnp', 'GTP cicloidrolasi I', 'GCH1', '', 'Tappa limitante. Mutazioni → distonia DOPA-responsiva (Segawa).'],
   ['dnp', 'ptp', 'PTPS', 'PTS'], ['ptp', 'bh4', 'Sepiapterina reduttasi', 'SPR', 'NADPH'],
   ['bh4', 'qbh2', 'usata dalle idrossilasi', '', 'O₂'], ['qbh2', 'bh4', 'Diidropteridina reduttasi', 'QDPR', 'NADH', 'Deficit → iperfenilalaninemia «maligna».'], ['enz', 'qbh2', '', '', '', '', '', 'lega']]);

v('perossidazione', 'red', 'Perossidazione lipidica e ferroptosi', ['ag2', 'ag1'],
  'Le membrane del cervello sono ricche di acidi grassi polinsaturi (DHA, arachidonato), bersaglio ideale dei radicali liberi. La reazione a catena produce perossidi lipidici e aldeidi tossiche (4-HNE, malondialdeide). Vitamina E e GPX4 la fermano; il ferro la accelera. La morte cellulare che ne deriva si chiama ferroptosi.',
  'Membrane neuronali e mieliniche; il lipofuscina si accumula nei lisosomi con l\'età.',
  ['pufa|0|0|PUFA di membrana (DHA, AA)|lip', 'lr|0|1|Radicale lipidico (L•)|tox', 'loo|0|2|Radicale perossilico (LOO•)|tox', 'looh|0|3|Perossido lipidico (LOOH)|tox', 'hne|-1.2|4.2|4-HNE, malondialdeide|tox', 'loh|1.2|4.2|Alcol lipidico (innocuo)|end', 'lip|-1.2|5.4|Addotti proteici, lipofuscina|end', 'vite|1.4|2|Vitamina E (α-tocoferolo)|cof', 'fe|-1.4|2|Fe²⁺ (Fenton)|met'],
  [['pufa', 'lr', 'attacco di •OH', '', 'ROS', 'Avvio; anche le lipossigenasi (ALOX15).', '', 'spont'], ['lr', 'loo', '+ O₂', '', '', '', '', 'spont'],
   ['loo', 'looh', 'propagazione', '', 'strappa H a un altro PUFA', 'Reazione a catena.', '', 'spont'], ['vite', 'loo', '', '', '', 'Interrompe la catena (poi rigenerata dalla vitamina C).', '', 'lega'],
   ['looh', 'hne', 'decomposizione', '', 'Fe²⁺', '', '', 'spont'], ['fe', 'looh', '', '', '', 'Il ferro libero accelera la decomposizione.', '', 'lega'],
   ['looh', 'loh', 'GPX4', 'GPX4', 'GSH', 'Se GPX4 non basta → ferroptosi.', 'ferrostatina-1, liproxstatina (inibitori della ferroptosi)'], ['hne', 'lip', '', '', '', '', '', 'spont']]);

v('age', 'red', 'Glicazione: prodotti avanzati (AGE)', ['ag1', 'ag2'],
  'Gli zuccheri e i dicarbonili (metilgliossale) reagiscono senza enzimi con lisine e arginine delle proteine: base di Schiff, poi prodotto di Amadori, poi AGE irreversibili. Gli AGE si accumulano con l\'età e nel diabete, si legano al recettore RAGE e accendono infiammazione e stress ossidativo (NF-κB).',
  'Proteine a lunga vita (collagene, cristallino, mielina, placche amiloidi).',
  ['glc|0|0|Glucosio + lisina proteica|met', 'sb|0|1|Base di Schiff|met', 'ama|0|2|Prodotto di Amadori (es. HbA1c)|met', 'dic|1.4|2|Dicarbonili (metilgliossale)|tox', 'trio|1.4|0.8|Triosi fosfato (glicolisi)|via|glicolisi', 'age|0|3.2|AGE (CML, pentosidina)|tox', 'rage|0|4.4|RAGE → NF-κB, ROS, infiammazione|prot', 'glo|2.8|3.2|D-lattato (gliossalasi + GSH)|end'],
  [['glc', 'sb', 'condensazione', '', '', 'Reversibile, ore.', '', 'spont'], ['sb', 'ama', 'riarrangiamento', '', '', 'Giorni.', '', 'spont'],
   ['ama', 'age', 'ossidazione', '', 'ROS, metalli', 'Settimane, irreversibile.', '', 'spont'], ['ama', 'dic', '', '', '', '', '', 'spont'], ['trio', 'dic', 'spontanea', '', '', '', '', 'spont'],
   ['dic', 'age', '', '', '', '', 'aminoguanidina (sequestrante, sperimentale)', 'spont'], ['dic', 'glo', 'Gliossalasi I / II', 'GLO1', 'GSH'],
   ['age', 'rage', '', '', '', 'RAGE lega anche Aβ e S100.', '', 'lega']]);

/* ---------------- PROCESSAMENTO E PATOLOGIA ---------------- */
v('app', 'pat', 'Processamento di APP e amiloide-β', ['mol', 'ag1'],
  'La proteina APP viene tagliata in due modi. Via non amiloidogenica (prevalente): α-secretasi taglia dentro la sequenza di Aβ, che quindi non si forma. Via amiloidogenica: β-secretasi (BACE1) e poi γ-secretasi liberano Aβ40 e Aβ42. Aβ42 aggrega in oligomeri tossici e placche.',
  'Membrana plasmatica (α-secretasi) ed endosomi (BACE1, ambiente acido).',
  ['app|1.5|0|APP|prot', 'c83|0.4|1|sAPPα + C83|prot', 'p3|0.4|2|p3 + AICD|end', 'c99|2.6|1|sAPPβ + C99|prot', 'ab|2.6|2|Aβ40 / Aβ42 + AICD|tox', 'olig|2.6|3.2|Oligomeri → fibrille → placche|tox', 'clr|3.9|3.2|Degradazione e clearance|end'],
  [['app', 'c83', 'α-Secretasi (ADAM10)', 'ADAM10', '', 'sAPPα è neurotrofico. Via prevalente.'], ['c83', 'p3', 'γ-Secretasi', 'PSEN1'],
   ['app', 'c99', 'β-Secretasi (BACE1)', 'BACE1', '', 'Negli endosomi. La mutazione protettiva A673T di APP la riduce.', 'inibitori di BACE1 (falliti in clinica)'],
   ['c99', 'ab', 'γ-Secretasi (presenilina 1/2)', 'PSEN1', '', 'Mutazioni di PSEN1/2 e APP → Alzheimer familiare; aumentano il rapporto Aβ42/40.'],
   ['ab', 'olig', 'aggregazione', '', '', 'Aβ42 aggrega più facilmente.', 'lecanemab, donanemab (anticorpi anti-Aβ)', 'spont'],
   ['ab', 'clr', 'Neprilisina, IDE; microglia; sistema glinfatico', 'MME', '', 'ApoE4 riduce la clearance.']]);

v('retinoidi', 'pat', 'Ciclo visivo dei retinoidi', ['nb', 'fisio'],
  'La luce isomerizza l\'11-cis-retinale legato all\'opsina in tutto-trans: la rodopsina si attiva (fototrasduzione) e poi rilascia il cromoforo. L\'epitelio pigmentato (RPE) rigenera l\'11-cis-retinale e lo restituisce al fotorecettore. Difetti di RPE65 o ABCA4 causano distrofie retiniche.',
  'Segmento esterno del bastoncello ed epitelio pigmentato retinico.',
  ['rho|1|0|Rodopsina (11-cis-retinale + opsina)|prot', 'meta|1|1|Metarodopsina II|prot', 'atral|1|2|tutto-trans-Retinale|lip', 'atrol|1|3|tutto-trans-Retinolo|lip', 'est|0|3.8|Esteri del retinolo (RPE)|lip', 'cisol|-0.6|2.4|11-cis-Retinolo|lip', 'cisal|-0.6|1|11-cis-Retinale|lip', 'tr|2.3|1|Transducina → fototrasduzione|prot', 'vita|0|5|Vitamina A dal sangue|cof'],
  [['rho', 'meta', 'Luce (fotone)', '', '', 'Isomerizzazione in femtosecondi.'], ['meta', 'tr', '', '', '', '', '', 'lega'],
   ['meta', 'atral', 'idrolisi della base di Schiff', '', '', 'ABCA4 trasporta il retinale (Stargardt).'],
   ['atral', 'atrol', 'Retinolo deidrogenasi', 'RDH8', 'NADPH'], ['atrol', 'est', 'LRAT', 'LRAT', 'fosfatidilcolina'],
   ['est', 'cisol', 'Isomeroidrolasi RPE65', 'RPE65', '', 'Mutazioni → amaurosi congenita di Leber (terapia genica voretigene).'],
   ['cisol', 'cisal', 'RDH5', 'RDH5', 'NAD⁺'], ['cisal', 'rho', '+ opsina', '', '', 'Rigenerazione del pigmento.', '', 'lega'], ['vita', 'est', '', '', '', 'Carenza di vitamina A → cecità notturna.']], 'vista');

v('purine', 'pat', 'Sintesi delle purine (de novo e recupero)', ['nb', 'ag2'],
  'Le purine si costruiscono sul ribosio-5-fosfato attivato (PRPP) con glutammina, glicina, aspartato, CO₂ e due unità di folato, fino all\'IMP. Il cervello dipende molto dal recupero delle basi (HGPRT): il suo difetto causa la sindrome di Lesch-Nyhan, con autolesionismo e distonia.',
  'Citosol; fegato per la sintesi de novo, cervello per il recupero.',
  ['r5p|0|0|Ribosio-5-fosfato|met|ppp', 'prpp|0|1|PRPP|met', 'imp|0|2.3|IMP (10 tappe)|met', 'amp|-0.7|3.5|AMP → ATP|met', 'gmp|0.7|3.5|GMP → GTP|met', 'hx|1.6|1|Ipoxantina / guanina|met|adenosina', 'deg|1.6|4.7|Degradazione → acido urico|via|adenosina'],
  [['r5p', 'prpp', 'PRPP sintetasi', 'PRPS1', 'ATP'], ['prpp', 'imp', 'Amidofosforibosiltransferasi + 9 tappe', 'PPAT', 'glutammina, glicina, aspartato, CO₂, 10-formil-THF ×2', 'Tappa limitante: PPAT, inibita da AMP e GMP.', 'metotrexato (antifolato)'],
   ['imp', 'amp', 'adenilosuccinato sintasi / liasi', 'ADSL', 'aspartato, GTP', 'Deficit di ADSL → autismo ed epilessia.'], ['imp', 'gmp', 'IMP deidrogenasi + GMP sintasi', 'IMPDH1', 'NAD⁺, glutammina, ATP', '', 'acido micofenolico'],
   ['hx', 'imp', 'HGPRT (recupero)', 'HPRT1', 'PRPP', 'Deficit → sindrome di Lesch-Nyhan.'], ['gmp', 'deg', '', ''], ['amp', 'deg', '', '']]);

v('urea', 'pat', 'Ciclo dell\'urea e ammoniaca', ['nb'],
  'Il fegato trasforma l\'ammoniaca in urea. Quando il ciclo non funziona (difetti enzimatici o insufficienza epatica) l\'ammoniaca arriva al cervello: l\'astrocita la fissa come glutammina, si gonfia e si sviluppa l\'encefalopatia iperammoniemica.',
  'Mitocondri e citosol degli epatociti; nel cervello solo la glutammina sintetasi astrocitaria.',
  ['nh3|1.73|0|NH₃ + HCO₃⁻|met', 'cp|1.73|1|Carbamil fosfato|met', 'orn|0.65|2.2|Ornitina|aa', 'cit|2.8|2.2|Citrullina|aa', 'as|2.8|3.6|Argininosuccinato|met', 'arg|0.65|3.6|Arginina|aa', 'urea|0.65|4.8|Urea (al rene)|end', 'fum|4|3.6|Fumarato → Krebs|via|krebs', 'asp|4|2.2|Aspartato|aa', 'gln|-0.6|0|Glutammina astrocitaria (se NH₃ alta)|via|glugaba'],
  [['nh3', 'cp', 'Carbamil fosfato sintetasi I', 'CPS1', '2 ATP; attivata da N-acetilglutammato', 'Tappa limitante.'], ['cp', 'cit', 'Ornitina transcarbamilasi', 'OTC', '', 'Deficit di OTC: il più comune (legato all\'X).'], ['orn', 'cit', 'OTC', 'OTC'],
   ['cit', 'as', 'Argininosuccinato sintetasi', 'ASS1', 'ATP'], ['asp', 'as', 'ASS1', 'ASS1'], ['as', 'arg', 'Argininosuccinato liasi', 'ASL'], ['as', 'fum', 'ASL', 'ASL'],
   ['arg', 'urea', 'Arginasi', 'ARG1'], ['arg', 'orn', 'Arginasi', 'ARG1'], ['nh3', 'gln', 'glutammina sintetasi (astrocita)', 'GLUL', '', 'Edema astrocitario nell\'encefalopatia epatica.', 'lattulosio, rifaximina (riducono NH₃)']]);

window.BIOS = { C, CORSI, V, byId: Object.fromEntries(V.map(x => [x.id, x])) };
})();
