// Atenei per la configurazione: nome, città della sede principale, patrono della città (giorno MM-GG).
// Fonti dei patroni (controllate il 24/12/2026):
//   U = https://www.uniquevisitor.it/magazine/giorni-di-festa-per-santo-patrono.php (tabella dei patroni per città)
//   T = https://www.tuttitalia.it/ (scheda del comune)
//   B = https://www.dm.uniba.it/it/risorse/bacheca-notizie/chiusure-uniba-2026 (chiusura per San Nicola l'8 maggio)
// Pegaso è telematica: nessuna sede fisica con chiusure cittadine, quindi nessun patrono.
// Se il patrono di un ateneo non è sicuro va lasciato null: non si inventa.
(typeof window !== "undefined" ? window : globalThis).ATENEI = [
  { id: 'bari', nome: 'Università degli Studi di Bari Aldo Moro', citta: 'Bari', patrono: { santo: 'San Nicola', giorno: '05-08', fonte: 'U, B' } },
  { id: 'bologna', nome: 'Alma Mater Studiorum - Università di Bologna', citta: 'Bologna', patrono: { santo: 'San Petronio', giorno: '10-04', fonte: 'U' } },
  { id: 'cagliari', nome: 'Università degli Studi di Cagliari', citta: 'Cagliari', patrono: { santo: 'San Saturnino', giorno: '10-30', fonte: 'U' } },
  { id: 'unical', nome: 'Università della Calabria', citta: 'Rende (CS)', patrono: { santo: 'Immacolata Concezione', giorno: '02-20', fonte: 'T' } },
  { id: 'catania', nome: 'Università degli Studi di Catania', citta: 'Catania', patrono: { santo: 'Sant\'Agata', giorno: '02-05', fonte: 'U' } },
  { id: 'cattolica', nome: 'Università Cattolica del Sacro Cuore', citta: 'Milano', patrono: { santo: 'Sant\'Ambrogio', giorno: '12-07', fonte: 'U' } },
  { id: 'chieti-pescara', nome: 'Università degli Studi «G. d\'Annunzio» Chieti-Pescara', citta: 'Chieti', patrono: { santo: 'San Giustino', giorno: '05-11', fonte: 'U' } },
  { id: 'ferrara', nome: 'Università degli Studi di Ferrara', citta: 'Ferrara', patrono: { santo: 'San Giorgio', giorno: '04-23', fonte: 'U' } },
  { id: 'firenze', nome: 'Università degli Studi di Firenze', citta: 'Firenze', patrono: { santo: 'San Giovanni Battista', giorno: '06-24', fonte: 'U' } },
  { id: 'genova', nome: 'Università degli Studi di Genova', citta: 'Genova', patrono: { santo: 'San Giovanni Battista', giorno: '06-24', fonte: 'U' } },
  { id: 'laquila', nome: 'Università degli Studi dell\'Aquila', citta: 'L\'Aquila', patrono: { santo: 'San Massimo d\'Aveia', giorno: '06-10', fonte: 'T' } },
  { id: 'messina', nome: 'Università degli Studi di Messina', citta: 'Messina', patrono: { santo: 'Madonna della Lettera', giorno: '06-03', fonte: 'U' } },
  { id: 'milano', nome: 'Università degli Studi di Milano (Statale)', citta: 'Milano', patrono: { santo: 'Sant\'Ambrogio', giorno: '12-07', fonte: 'U' } },
  { id: 'bicocca', nome: 'Università degli Studi di Milano-Bicocca', citta: 'Milano', patrono: { santo: 'Sant\'Ambrogio', giorno: '12-07', fonte: 'U' } },
  { id: 'unimore', nome: 'Università degli Studi di Modena e Reggio Emilia', citta: 'Modena', patrono: { santo: 'San Geminiano', giorno: '01-31', fonte: 'U' } },
  { id: 'federico2', nome: 'Università degli Studi di Napoli Federico II', citta: 'Napoli', patrono: { santo: 'San Gennaro', giorno: '09-19', fonte: 'U' } },
  { id: 'padova', nome: 'Università degli Studi di Padova', citta: 'Padova', patrono: { santo: 'Sant\'Antonio di Padova', giorno: '06-13', fonte: 'U' } },
  { id: 'palermo', nome: 'Università degli Studi di Palermo', citta: 'Palermo', patrono: { santo: 'Santa Rosalia', giorno: '07-15', fonte: 'U' } },
  { id: 'parma', nome: 'Università degli Studi di Parma', citta: 'Parma', patrono: { santo: 'Sant\'Ilario', giorno: '01-13', fonte: 'U' } },
  { id: 'pavia', nome: 'Università degli Studi di Pavia', citta: 'Pavia', patrono: { santo: 'San Siro', giorno: '12-09', fonte: 'U' } },
  { id: 'pegaso', nome: 'Università Telematica Pegaso', citta: 'telematica (sede a Napoli)', patrono: null },
  { id: 'perugia', nome: 'Università degli Studi di Perugia', citta: 'Perugia', patrono: { santo: 'San Costanzo', giorno: '01-29', fonte: 'U' } },
  { id: 'pisa', nome: 'Università di Pisa', citta: 'Pisa', patrono: { santo: 'San Ranieri', giorno: '06-17', fonte: 'U' } },
  { id: 'polimi', nome: 'Politecnico di Milano', citta: 'Milano', patrono: { santo: 'Sant\'Ambrogio', giorno: '12-07', fonte: 'U' } },
  { id: 'polito', nome: 'Politecnico di Torino', citta: 'Torino', patrono: { santo: 'San Giovanni Battista', giorno: '06-24', fonte: 'U' } },
  { id: 'sapienza', nome: 'Sapienza Università di Roma', citta: 'Roma', patrono: { santo: 'Santi Pietro e Paolo', giorno: '06-29', fonte: 'U' } },
  { id: 'torvergata', nome: 'Università degli Studi di Roma Tor Vergata', citta: 'Roma', patrono: { santo: 'Santi Pietro e Paolo', giorno: '06-29', fonte: 'U' } },
  { id: 'torino', nome: 'Università degli Studi di Torino', citta: 'Torino', patrono: { santo: 'San Giovanni Battista', giorno: '06-24', fonte: 'U' } },
  { id: 'trieste', nome: 'Università degli Studi di Trieste', citta: 'Trieste', patrono: { santo: 'San Giusto', giorno: '11-03', fonte: 'U' } },
  { id: 'verona', nome: 'Università degli Studi di Verona', citta: 'Verona', patrono: { santo: 'San Zeno', giorno: '05-21', fonte: 'U' } }
];
if (typeof module !== "undefined") module.exports = globalThis.ATENEI || window.ATENEI;
