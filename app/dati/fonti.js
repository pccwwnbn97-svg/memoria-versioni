/* Fonti dei Curiosi per tema (PLAN-7, punto 1). Ogni sito è stato aperto il 28/12/2026 (docs/DOMANDE.md).
   wiki: la voce del tema per lingua (collegamenti fra lingue di Wikipedia, non tradotti a mano). siti: fonti ufficiali
   o autorevoli del tema. Dei testi altrui l'app mostra solo titolo e collegamento. */
(function (root) {
const FONTI_TEMI = {
 "il cervello e la mente": {
  "wiki": {
   "en": "https://en.wikipedia.org/wiki/Neuroscience",
   "de": "https://de.wikipedia.org/wiki/Neurowissenschaften",
   "es": "https://es.wikipedia.org/wiki/Neurociencia",
   "fr": "https://fr.wikipedia.org/wiki/Neurosciences",
   "it": "https://it.wikipedia.org/wiki/Neuroscienze",
   "pt": "https://pt.wikipedia.org/wiki/Neuroci%C3%AAncia"
  },
  "siti": [
   {
    "n": "BrainFacts (Society for Neuroscience)",
    "url": "https://www.brainfacts.org/"
   },
   {
    "n": "NINDS (National Institutes of Health)",
    "url": "https://www.ninds.nih.gov/"
   }
  ]
 },
 "lo spazio e l'universo": {
  "wiki": {
   "en": "https://en.wikipedia.org/wiki/Astronomy",
   "de": "https://de.wikipedia.org/wiki/Astronomie",
   "es": "https://es.wikipedia.org/wiki/Astronom%C3%ADa",
   "fr": "https://fr.wikipedia.org/wiki/Astronomie",
   "it": "https://it.wikipedia.org/wiki/Astronomia",
   "pt": "https://pt.wikipedia.org/wiki/Astronomia"
  },
  "siti": [
   {
    "n": "NASA",
    "url": "https://www.nasa.gov/"
   },
   {
    "n": "ESA",
    "url": "https://www.esa.int/"
   },
   {
    "n": "Agenzia Spaziale Italiana",
    "url": "https://www.asi.it/"
   }
  ]
 },
 "la fisica di tutti i giorni": {
  "wiki": {
   "en": "https://en.wikipedia.org/wiki/Physics",
   "de": "https://de.wikipedia.org/wiki/Physik",
   "es": "https://es.wikipedia.org/wiki/F%C3%ADsica",
   "fr": "https://fr.wikipedia.org/wiki/Physique",
   "it": "https://it.wikipedia.org/wiki/Fisica",
   "pt": "https://pt.wikipedia.org/wiki/F%C3%ADsica"
  },
  "siti": [
   {
    "n": "CERN",
    "url": "https://home.cern/"
   },
   {
    "n": "INFN",
    "url": "https://www.infn.it/"
   }
  ]
 },
 "la chimica in cucina": {
  "wiki": {
   "en": "https://en.wikipedia.org/wiki/Food_chemistry",
   "de": "https://de.wikipedia.org/wiki/Lebensmittelchemie",
   "es": "https://es.wikipedia.org/wiki/Qu%C3%ADmica_de_los_alimentos",
   "fr": "https://fr.wikipedia.org/wiki/Chimie_alimentaire",
   "it": "https://it.wikipedia.org/wiki/Chimica_degli_alimenti",
   "pt": "https://pt.wikipedia.org/wiki/Qu%C3%ADmica_alimentar"
  },
  "siti": [
   {
    "n": "EFSA",
    "url": "https://www.efsa.europa.eu/it"
   },
   {
    "n": "CNR",
    "url": "https://www.cnr.it/"
   }
  ]
 },
 "il corpo umano e la medicina": {
  "wiki": {
   "en": "https://en.wikipedia.org/wiki/Medicine",
   "de": "https://de.wikipedia.org/wiki/Medizin",
   "es": "https://es.wikipedia.org/wiki/Medicina",
   "fr": "https://fr.wikipedia.org/wiki/M%C3%A9decine",
   "it": "https://it.wikipedia.org/wiki/Medicina",
   "pt": "https://pt.wikipedia.org/wiki/Medicina"
  },
  "siti": [
   {
    "n": "Istituto Superiore di Sanità",
    "url": "https://www.iss.it/"
   },
   {
    "n": "OMS / WHO",
    "url": "https://www.who.int/"
   }
  ]
 },
 "l'evoluzione e gli animali": {
  "wiki": {
   "en": "https://en.wikipedia.org/wiki/Evolution",
   "de": "https://de.wikipedia.org/wiki/Evolution",
   "es": "https://es.wikipedia.org/wiki/Evoluci%C3%B3n_biol%C3%B3gica",
   "fr": "https://fr.wikipedia.org/wiki/%C3%89volution_(biologie)",
   "it": "https://it.wikipedia.org/wiki/Evoluzione",
   "pt": "https://pt.wikipedia.org/wiki/Evolu%C3%A7%C3%A3o"
  },
  "siti": [
   {
    "n": "Natural History Museum (Londra)",
    "url": "https://www.nhm.ac.uk/"
   }
  ]
 },
 "le piante e la natura": {
  "wiki": {
   "en": "https://en.wikipedia.org/wiki/Botany",
   "de": "https://de.wikipedia.org/wiki/Botanik",
   "es": "https://es.wikipedia.org/wiki/Bot%C3%A1nica",
   "fr": "https://fr.wikipedia.org/wiki/Botanique",
   "it": "https://it.wikipedia.org/wiki/Botanica",
   "pt": "https://pt.wikipedia.org/wiki/Bot%C3%A2nica"
  },
  "siti": [
   {
    "n": "Royal Botanic Garden Edinburgh",
    "url": "https://www.rbge.org.uk/"
   },
   {
    "n": "ISPRA",
    "url": "https://www.isprambiente.gov.it/"
   }
  ]
 },
 "il clima e l'ambiente": {
  "wiki": {
   "en": "https://en.wikipedia.org/wiki/Climate_change",
   "de": "https://de.wikipedia.org/wiki/Klimawandel",
   "es": "https://es.wikipedia.org/wiki/Cambio_clim%C3%A1tico_global",
   "fr": "https://fr.wikipedia.org/wiki/Changement_climatique",
   "it": "https://it.wikipedia.org/wiki/Cambiamento_climatico",
   "pt": "https://pt.wikipedia.org/wiki/Mudan%C3%A7a_do_clima"
  },
  "siti": [
   {
    "n": "INGV",
    "url": "https://www.ingv.it/"
   },
   {
    "n": "ISPRA",
    "url": "https://www.isprambiente.gov.it/"
   },
   {
    "n": "Copernicus Climate Change Service",
    "url": "https://climate.copernicus.eu/"
   }
  ]
 },
 "la matematica e i giochi": {
  "wiki": {
   "en": "https://en.wikipedia.org/wiki/Recreational_mathematics",
   "de": "https://de.wikipedia.org/wiki/Unterhaltungsmathematik",
   "es": "https://es.wikipedia.org/wiki/Matem%C3%A1tica_recreativa",
   "fr": "https://fr.wikipedia.org/wiki/Math%C3%A9matiques_r%C3%A9cr%C3%A9atives",
   "it": "https://it.wikipedia.org/wiki/Matematica_ricreativa",
   "pt": "https://pt.wikipedia.org/wiki/Matem%C3%A1tica_recreativa"
  },
  "siti": [
   {
    "n": "MacTutor History of Mathematics",
    "url": "https://mathshistory.st-andrews.ac.uk/"
   },
   {
    "n": "Wolfram MathWorld",
    "url": "https://mathworld.wolfram.com/"
   }
  ]
 },
 "la tecnologia e l'informatica": {
  "wiki": {
   "en": "https://en.wikipedia.org/wiki/Computer_science",
   "de": "https://de.wikipedia.org/wiki/Informatik",
   "es": "https://es.wikipedia.org/wiki/Ciencias_de_la_computaci%C3%B3n",
   "fr": "https://fr.wikipedia.org/wiki/Informatique",
   "it": "https://it.wikipedia.org/wiki/Informatica",
   "pt": "https://pt.wikipedia.org/wiki/Ci%C3%AAncia_da_computa%C3%A7%C3%A3o"
  },
  "siti": [
   {
    "n": "Computer History Museum",
    "url": "https://www.computerhistory.org/"
   },
   {
    "n": "Museo della Scienza e della Tecnologia (Milano)",
    "url": "https://www.museoscienza.org/"
   }
  ]
 },
 "l'intelligenza artificiale": {
  "wiki": {
   "en": "https://en.wikipedia.org/wiki/Artificial_intelligence",
   "de": "https://de.wikipedia.org/wiki/K%C3%BCnstliche_Intelligenz",
   "es": "https://es.wikipedia.org/wiki/Inteligencia_artificial",
   "fr": "https://fr.wikipedia.org/wiki/Intelligence_artificielle",
   "it": "https://it.wikipedia.org/wiki/Intelligenza_artificiale",
   "pt": "https://pt.wikipedia.org/wiki/Intelig%C3%AAncia_artificial"
  },
  "siti": [
   {
    "n": "OECD.AI",
    "url": "https://oecd.ai/"
   },
   {
    "n": "Computer History Museum",
    "url": "https://www.computerhistory.org/"
   }
  ]
 },
 "la psicologia e le decisioni": {
  "wiki": {
   "en": "https://en.wikipedia.org/wiki/Decision-making",
   "de": "https://de.wikipedia.org/wiki/Entscheidungsverfahren",
   "es": "https://es.wikipedia.org/wiki/Toma_de_decisiones",
   "fr": "https://fr.wikipedia.org/wiki/Prise_de_d%C3%A9cision",
   "it": "https://it.wikipedia.org/wiki/Processo_decisionale",
   "pt": "https://pt.wikipedia.org/wiki/Tomada_de_decis%C3%A3o"
  },
  "siti": [
   {
    "n": "American Psychological Association",
    "url": "https://www.apa.org/"
   },
   {
    "n": "Treccani",
    "url": "https://www.treccani.it/"
   }
  ]
 },
 "la storia della scienza": {
  "wiki": {
   "en": "https://en.wikipedia.org/wiki/History_of_science",
   "de": "https://de.wikipedia.org/wiki/Wissenschaftsgeschichte",
   "es": "https://es.wikipedia.org/wiki/Historia_de_la_ciencia",
   "fr": "https://fr.wikipedia.org/wiki/Histoire_des_sciences",
   "it": "https://it.wikipedia.org/wiki/Storia_della_scienza",
   "pt": "https://pt.wikipedia.org/wiki/Hist%C3%B3ria_da_ci%C3%AAncia"
  },
  "siti": [
   {
    "n": "Museo Galileo",
    "url": "https://www.museogalileo.it/"
   },
   {
    "n": "Science Museum (Londra)",
    "url": "https://www.sciencemuseum.org.uk/"
   }
  ]
 },
 "la storia e le civiltà": {
  "wiki": {
   "en": "https://en.wikipedia.org/wiki/Civilization",
   "de": "https://de.wikipedia.org/wiki/Zivilisation",
   "es": "https://es.wikipedia.org/wiki/Civilizaci%C3%B3n",
   "fr": "https://fr.wikipedia.org/wiki/Civilisation",
   "it": "https://it.wikipedia.org/wiki/Civilt%C3%A0",
   "pt": "https://pt.wikipedia.org/wiki/Civiliza%C3%A7%C3%A3o"
  },
  "siti": [
   {
    "n": "Treccani",
    "url": "https://www.treccani.it/"
   }
  ]
 },
 "l'arte e la percezione": {
  "wiki": {
   "en": "https://en.wikipedia.org/wiki/Visual_perception",
   "de": "https://de.wikipedia.org/wiki/Visuelle_Wahrnehmung",
   "es": "https://es.wikipedia.org/wiki/Visi%C3%B3n",
   "fr": "https://fr.wikipedia.org/wiki/Vue",
   "it": "https://it.wikipedia.org/wiki/Vista",
   "pt": "https://pt.wikipedia.org/wiki/Percep%C3%A7%C3%A3o_visual"
  },
  "siti": [
   {
    "n": "Gallerie degli Uffizi",
    "url": "https://www.uffizi.it/"
   },
   {
    "n": "National Gallery (Londra)",
    "url": "https://www.nationalgallery.org.uk/"
   },
   {
    "n": "Pinacoteca di Brera",
    "url": "https://pinacotecabrera.org/"
   }
  ]
 },
 "la musica e il suono": {
  "wiki": {
   "en": "https://en.wikipedia.org/wiki/Music",
   "de": "https://de.wikipedia.org/wiki/Musik",
   "es": "https://es.wikipedia.org/wiki/M%C3%BAsica",
   "fr": "https://fr.wikipedia.org/wiki/Musique",
   "it": "https://it.wikipedia.org/wiki/Musica",
   "pt": "https://pt.wikipedia.org/wiki/M%C3%BAsica"
  },
  "siti": [
   {
    "n": "Accademia Nazionale di Santa Cecilia",
    "url": "https://www.santacecilia.it/"
   },
   {
    "n": "Treccani",
    "url": "https://www.treccani.it/"
   }
  ]
 },
 "le lingue e le parole": {
  "wiki": {
   "en": "https://en.wikipedia.org/wiki/Linguistics",
   "de": "https://de.wikipedia.org/wiki/Sprachwissenschaft",
   "es": "https://es.wikipedia.org/wiki/Ling%C3%BC%C3%ADstica",
   "fr": "https://fr.wikipedia.org/wiki/Linguistique",
   "it": "https://it.wikipedia.org/wiki/Linguistica",
   "pt": "https://pt.wikipedia.org/wiki/Lingu%C3%ADstica"
  },
  "siti": [
   {
    "n": "Accademia della Crusca",
    "url": "https://www.accademiadellacrusca.it/"
   },
   {
    "n": "Treccani",
    "url": "https://www.treccani.it/"
   }
  ]
 },
 "l'economia di tutti i giorni": {
  "wiki": {
   "en": "https://en.wikipedia.org/wiki/Economics",
   "de": "https://de.wikipedia.org/wiki/Wirtschaftswissenschaft",
   "es": "https://es.wikipedia.org/wiki/Ciencia_econ%C3%B3mica",
   "fr": "https://fr.wikipedia.org/wiki/%C3%89conomie_(discipline)",
   "it": "https://it.wikipedia.org/wiki/Scienze_economiche",
   "pt": "https://pt.wikipedia.org/wiki/Economia"
  },
  "siti": [
   {
    "n": "ISTAT",
    "url": "https://www.istat.it/"
   },
   {
    "n": "Banca d'Italia",
    "url": "https://www.bancaditalia.it/"
   },
   {
    "n": "Eurostat",
    "url": "https://ec.europa.eu/eurostat"
   },
   {
    "n": "Banca centrale europea",
    "url": "https://www.ecb.europa.eu/"
   }
  ]
 },
 "la filosofia e le grandi domande": {
  "wiki": {
   "en": "https://en.wikipedia.org/wiki/Philosophy",
   "de": "https://de.wikipedia.org/wiki/Philosophie",
   "es": "https://es.wikipedia.org/wiki/Filosof%C3%ADa",
   "fr": "https://fr.wikipedia.org/wiki/Philosophie",
   "it": "https://it.wikipedia.org/wiki/Filosofia",
   "pt": "https://pt.wikipedia.org/wiki/Filosofia"
  },
  "siti": [
   {
    "n": "Stanford Encyclopedia of Philosophy",
    "url": "https://plato.stanford.edu/"
   },
   {
    "n": "Treccani",
    "url": "https://www.treccani.it/"
   }
  ]
 },
 "lo sport e il movimento": {
  "wiki": {
   "en": "https://en.wikipedia.org/wiki/Sport",
   "de": "https://de.wikipedia.org/wiki/Sport",
   "es": "https://es.wikipedia.org/wiki/Deporte",
   "fr": "https://fr.wikipedia.org/wiki/Sport",
   "it": "https://it.wikipedia.org/wiki/Sport",
   "pt": "https://pt.wikipedia.org/wiki/Desporto"
  },
  "siti": [
   {
    "n": "OMS: attività fisica",
    "url": "https://www.who.int/news-room/fact-sheets/detail/physical-activity"
   },
   {
    "n": "Sport e Salute",
    "url": "https://www.sportesalute.eu/"
   }
  ]
 }
};
const CONTROLLATE = '2026-12-28';
const LICENZA_WIKI = 'Wikipedia · testo CC BY-SA 4.0';
const api = { FONTI_TEMI, CONTROLLATE, LICENZA_WIKI };
if (typeof module === 'object' && module.exports) module.exports = api; else root.FONTI = api;
})(typeof self !== 'undefined' ? self : this);
