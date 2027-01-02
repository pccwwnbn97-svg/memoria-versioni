/* Padronanza per argomento: quanto sai davvero un argomento, separata dalla spunta «fatto».
   Livelli: Da iniziare, Dati insufficienti (meno di 5 prove), Fragile, In costruzione, Solido. Parola + colore, mai percentuali.
   Calcolo senza IA da: flashcard (ultima risposta di ogni carta), quiz, orale, pagina bianca, simulazioni (st.prove),
   errori aperti, dubbi aperti, tempo passato dall'ultima prova. Leggere ed evidenziare non alzano il livello.
   Pesi e soglie spiegati in docs/PADRONANZA.md. Ogni funzione si prova a parte (test/padronanza.test.js). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PADRONANZA = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const LIVELLI = [
    ['inizio', 'Da iniziare', '○'], ['pochi', 'Dati insufficienti', '◌'], ['fragile', 'Fragile', '◔'], ['costruzione', 'In costruzione', '◑'], ['solido', 'Solido', '●']
  ];
  const PESI = { flashcard: 1, quiz: 1.5, simulazione: 2, orale: 2, 'pagina bianca': 2, tutor: 1, misto: 1.5, schema: 2, tabella: 2 };   // tutor: «Prima provo io» (già scontato se ho usato gli indizi); misto: ripasso misto (web/misto.js)
  const MIN_PROVE = 5;
  const SOGLIE = { fragile: 0.5, solido: 0.75 };          // sotto 0,5 fragile; da 0,75 solido
  const PENA = { errore: 0.05, erroriMax: 0.2, dubbio: 0.05, dubbiMax: 0.15, giorni1: 21, calo1: 0.1, giorni2: 45, calo2: 0.2 };
  const giorni = (a, b) => Math.round((Date.parse(b + 'T12:00:00') - Date.parse(a + 'T12:00:00')) / 864e5);
  const nome = k => (LIVELLI.find(x => x[0] === k) || LIVELLI[0])[1];
  const segno = k => (LIVELLI.find(x => x[0] === k) || LIVELLI[0])[2];

  // una prova salvata: {d, uid, ex, da, ok} con ok fra 0 e 1
  function pulisciProve(L) {
    return (Array.isArray(L) ? L : []).filter(p => p && /^\d{4}-\d{2}-\d{2}$/.test(p.d) && /^a[0-9a-z]{4,14}$/.test(String(p.uid || '')) && PESI[p.da] && isFinite(+p.ok))
      .map(p => ({ d: p.d, uid: p.uid, ex: String(p.ex || '').slice(0, 60), da: p.da, ok: Math.max(0, Math.min(1, +p.ok)) })).slice(-3000);
  }
  // voto dell'orale (su 30 o su 10) o copertura della pagina bianca (su 100) → fra 0 e 1
  function norm(v, su) { v = Number(v); if (!isFinite(v)) return null; if (su) return Math.max(0, Math.min(1, v / su)); return Math.max(0, Math.min(1, v > 10 ? v / 30 : v / 10)); }

  // le carte: conta l'ultima risposta di ogni carta ripassata (step > 0 dopo «Sì», 0 dopo «No»)
  function carte(cards, uid) {
    let giuste = 0, tot = 0, ultima = '';
    for (const c of Object.values(cards || {})) {
      if (!c || c.uid !== uid || !c.last) continue;
      tot++; if ((c.step || 0) > 0) giuste++; if (c.last > ultima) ultima = c.last;
    }
    return { giuste, tot, ultima };
  }
  function prove(L, uid) {
    const per = {}; let ultima = '';
    for (const p of L || []) { if (p.uid !== uid) continue; (per[p.da] = per[p.da] || []).push(p.ok); if (p.d > ultima) ultima = p.d; }
    return { per, ultima };
  }
  const aperti = (O, uid, chiuso) => Object.values(O || {}).filter(x => x && x.uid === uid && !chiuso(x)).length;

  // il punteggio interno (mai mostrato): media pesata delle prove meno errori e dubbi aperti e il tempo passato
  function punteggio(d) {
    let somma = 0, peso = 0;
    if (d.carte.tot) { somma += PESI.flashcard * d.carte.giuste; peso += PESI.flashcard * d.carte.tot; }
    for (const [da, L] of Object.entries(d.prove.per)) for (const ok of L) { somma += PESI[da] * ok; peso += PESI[da]; }
    if (!peso) return null;
    let s = somma / peso;
    s -= Math.min(PENA.erroriMax, PENA.errore * d.errori) + Math.min(PENA.dubbiMax, PENA.dubbio * d.dubbi);
    if (d.giorni != null) s -= d.giorni > PENA.giorni2 ? PENA.calo2 : d.giorni > PENA.giorni1 ? PENA.calo1 : 0;
    return Math.max(0, Math.min(1, s));
  }
  function dati(st, uid, oggi) {
    const c = carte(st.cards, uid), p = prove(st.prove, uid);
    const ultima = c.ultima > p.ultima ? c.ultima : p.ultima;
    const n = c.tot + Object.values(p.per).reduce((a, L) => a + L.length, 0);
    return { carte: c, prove: p, n, ultima, giorni: ultima ? giorni(ultima, oggi) : null,
      errori: aperti(st.weak, uid, x => x.stato === 'chiuso' || x.done), dubbi: aperti(st.dubbi, uid, x => !!x.chiuso) };
  }
  function livelloDa(d) {
    if (!d.n) return 'inizio';
    if (d.n < MIN_PROVE) return 'pochi';
    const s = punteggio(d);
    return s < SOGLIE.fragile ? 'fragile' : s < SOGLIE.solido ? 'costruzione' : 'solido';
  }
  // perché, in parole
  function perche(d) {
    const r = [];
    if (d.carte.tot) r.push(`${d.carte.giuste} ${d.carte.giuste === 1 ? 'carta' : 'carte'} su ${d.carte.tot} giuste all'ultimo ripasso`);
    const N = { quiz: ['quiz', 'quiz'], simulazione: ['simulazione', 'simulazioni'], orale: ['orale', 'orali'], 'pagina bianca': ['pagina bianca', 'pagine bianche'], tutor: ['prova con il tutor', 'prove con il tutor'], misto: ['domanda del ripasso misto', 'domande del ripasso misto'], schema: ['schema ricostruito', 'schemi ricostruiti'], tabella: ['tabella riempita', 'tabelle riempite'] };
    for (const [da, L] of Object.entries(d.prove.per)) {
      const buone = L.filter(x => x >= 0.6).length;
      r.push(`${L.length} ${L.length === 1 ? N[da][0] : N[da][1]}, ${buone} ${buone === 1 ? 'andata bene' : 'andate bene'}`);
    }
    if (d.errori) r.push(`${d.errori} ${d.errori === 1 ? 'errore aperto' : 'errori aperti'}`);
    if (d.dubbi) r.push(`${d.dubbi} ${d.dubbi === 1 ? 'dubbio aperto' : 'dubbi aperti'}`);
    if (d.giorni != null) r.push(d.giorni === 0 ? 'ultima prova oggi' : d.giorni === 1 ? 'ultima prova ieri' : `ultima prova ${d.giorni} giorni fa`);
    if (!r.length) r.push('nessuna prova ancora: leggere ed evidenziare non bastano a dirlo');
    return r;
  }
  function consiglio(liv, d) {
    if (liv === 'inizio') return 'Comincia dalla spiegazione o dalla scheda, poi mettiti alla prova con qualche flashcard.';
    if (liv === 'pochi') return `Servono almeno ${MIN_PROVE} prove per dire qualcosa (ne hai ${d.n}): un quiz, una pagina bianca o qualche flashcard.`;
    if (liv === 'fragile') return d.errori ? 'Ripassa gli errori aperti, poi rifai la pagina bianca su questo argomento.' : 'Rileggi la scheda e rifai la pagina bianca; poi un quiz breve.';
    if (liv === 'costruzione') return d.dubbi ? 'Chiudi i dubbi aperti, poi un orale breve per consolidare.' : 'Un orale breve o una pagina bianca per consolidare.';
    return d.giorni != null && d.giorni > PENA.giorni1 ? 'Un ripasso veloce: è passato un po\' di tempo.' : 'Basta il ripasso delle carte quando scadono.';
  }
  // livello di un argomento: calcolato, oppure scelto a mano (✎) finché non lo togli
  function livello(st, uid, oggi) {
    const d = dati(st, uid, oggi), calc = livelloDa(d), m = st.padronanza && st.padronanza[uid];
    const mano = m && LIVELLI.some(x => x[0] === m.liv) ? m.liv : '';
    const liv = mano || calc;
    return { uid, liv, nome: nome(liv), segno: segno(liv), mano: !!mano, calcolato: calc, perche: perche(d), fare: consiglio(liv, d), n: d.n };
  }
  function pulisciMano(o) {
    const out = {};
    for (const [u, m] of Object.entries(o && typeof o === 'object' ? o : {})) if (/^a[0-9a-z]{4,14}$/.test(u) && m && LIVELLI.some(x => x[0] === m.liv)) out[u] = { liv: m.liv, at: String(m.at || '').slice(0, 10) };
    return out;
  }
  // proposta per il piano: più tempo ai fragili, meno ai solidi (fattori sul tempo dell'argomento); mai applicata da sola
  const FATTORE = { fragile: 1.5, costruzione: 1, solido: 0.6, pochi: 1, inizio: 1 };
  function proposta(livelli) { const o = {}; for (const l of livelli) if (FATTORE[l.liv] !== 1) o[l.uid] = FATTORE[l.liv]; return o; }
  // dopo un tentativo non superato: si parte dai fragili, poi in costruzione, poi gli altri (l'ordine del corso resta a parità)
  const ORDINE = { fragile: 0, costruzione: 1, pochi: 2, inizio: 3, solido: 4 };
  function ordinaDaiFragili(livelli) { return livelli.map((l, i) => [l, i]).sort((a, b) => (ORDINE[a[0].liv] - ORDINE[b[0].liv]) || (a[1] - b[1])).map(x => x[0]); }
  return { LIVELLI, PESI, MIN_PROVE, SOGLIE, PENA, FATTORE, nome, segno, norm, pulisciProve, pulisciMano, carte, prove, dati, punteggio, livelloDa, perche, consiglio, livello, proposta, ordinaDaiFragili };
});
