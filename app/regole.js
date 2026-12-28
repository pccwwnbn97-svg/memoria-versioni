/* Il regolamento vince (PLAN-6, punto 12). Modulo puro, senza IA: si prova con require.
   - proponi(testo): dal testo del regolamento, le righe che sembrano regole, con la loro riga e una categoria
     (scadenza, lunghezza, formato, citazioni, IA, antiplagio, consegna, discussione, lingua). Sono proposte: le decidi tu.
   - Una regola salvata: { cat, testo, riga, data, stato: proposta|confermata|corretta|scartata, mod }.
     «corretta» = l'hai riscritta tu (vince il tuo testo); «scartata» non vale. La data di una regola non confermata
     non è mai certa: non va nel Piano e non ha conto alla rovescia.
   - Le regole stanno nella tesi (dati.regole): vanno nella copia dei dati e sul telefono. Il testo intero del
     regolamento resta sul computer (web/regolamento.js). */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.REGOLE = f(); })(typeof self !== 'undefined' ? self : this, function () {
  const str = (s, n) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
  const CAT = { scadenza: 'Scadenza', lunghezza: 'Lunghezza', formato: 'Formato e impaginazione', citazioni: 'Citazioni e bibliografia', ia: 'Uso dell\'IA', antiplagio: 'Antiplagio', consegna: 'Consegna e deposito', discussione: 'Discussione', lingua: 'Lingua e riassunto', altro: 'Altro' };
  const STATI = { proposta: 'Da decidere', confermata: 'Confermata', corretta: 'Corretta da te', scartata: 'Scartata' };
  // parole che fanno pensare a una regola, per categoria (italiano e inglese: molti regolamenti sono in inglese)
  const SEGNI = [
    ['ia', /\b(intelligenza artificiale|IA generativa|\bIA\b|artificial intelligence|\bAI\b|ChatGPT|LLM)/i],
    ['antiplagio', /\b(plagi|antiplagio|anti-plagio|similarit|Turnitin|Compilatio|plagiarism)/i],
    ['scadenza', /\b(entro il|entro e non oltre|scadenz|termine ultimo|deadline|by the|no later than)\b/i],
    ['lunghezza', /\b(\d+\s*(pagine|cartelle|parole|battute|caratteri)|pages|words|characters)\b/i],
    ['formato', /\b(margin|interlinea|carattere|font|corpo \d+|Times|Arial|frontespizio|rilegat|formato A4|spacing|title page)/i],
    ['citazioni', /\b(citazion|bibliografi|APA|Vancouver|Harvard|note a piè|referenc|citation)/i],
    ['consegna', /\b(deposit|consegn|caricare|upload|segreteria|domanda di laurea|firma del relatore|PDF\/A|submit)/i],
    ['discussione', /\b(discussion|seduta di laurea|commissione|presentazione|minuti|slide|defen[cs]e)/i],
    ['lingua', /\b(lingua inglese|in inglese|abstract|riassunto|sintesi|language)\b/i]
  ];
  const deve = /\b(deve|devono|dovrà|dovranno|obbligatori|è necessario|non è consentit|non sono ammess|vietat|massimo|minimo|non oltre|almeno|non super[ai]|non può superare|non possono superare|fino a un massimo|must|not exceed|at most|shall|required|not allowed|maximum|minimum)\b/i;
  const MESI = { gennaio: 1, febbraio: 2, marzo: 3, aprile: 4, maggio: 5, giugno: 6, luglio: 7, agosto: 8, settembre: 9, ottobre: 10, novembre: 11, dicembre: 12, january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12 };
  const p2 = n => String(n).padStart(2, '0');
  // la prima data completa di una riga (gg/mm/aaaa, gg-mm-aaaa, «12 marzo 2027», aaaa-mm-gg); senza anno niente data
  function dataDi(t) {
    let m = /\b(\d{4})-(\d{2})-(\d{2})\b/.exec(t); if (m) return ok(+m[1], +m[2], +m[3]);
    m = /\b(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})\b/.exec(t); if (m) return ok(+m[3], +m[2], +m[1]);
    m = new RegExp('\\b(\\d{1,2})\\s+(' + Object.keys(MESI).join('|') + ')\\s+(\\d{4})\\b', 'i').exec(t); if (m) return ok(+m[3], MESI[m[2].toLowerCase()], +m[1]);
    return '';
  }
  function ok(a, me, g) { const d = new Date(Date.UTC(a, me - 1, g)); return a >= 2000 && a <= 2100 && d.getUTCMonth() === me - 1 && d.getUTCDate() === g ? a + '-' + p2(me) + '-' + p2(g) : ''; }
  // righe: anche le righe lunghe divise in frasi (non dopo abbreviazioni come «Art.»), ma il numero di riga resta quello del testo caricato
  function proponi(testo) {
    const out = [], R = String(testo || '').replace(/\r/g, '').split('\n');
    R.forEach((r, i) => {
      for (const f of r.split(/(?<=[a-zà-ü0-9)]{3}[.;])\s+(?=[A-ZÀ-Ü])/)) {
        const t = str(f, 600); if (t.length < 12) continue;
        const d = dataDi(t), c = SEGNI.find(([, re]) => re.test(t));
        if (!c && !d) continue;
        if (!d && !deve.test(t) && !(c && ['ia', 'antiplagio', 'citazioni', 'formato'].includes(c[0]))) continue;
        out.push({ cat: d && (!c || c[0] === 'consegna' || c[0] === 'discussione') ? 'scadenza' : c ? c[0] : 'altro', testo: t, riga: i + 1, data: d });
      }
    });
    // la stessa frase una volta sola
    const visti = new Set();
    return out.filter(x => !visti.has(x.testo) && visti.add(x.testo)).slice(0, 200);
  }
  const kDi = (x) => 'r' + x.riga + '-' + (x.testo.length * 31 + x.testo.charCodeAt(0)).toString(36);
  // le proposte nuove si aggiungono come «da decidere»; quelle già decise restano come le hai decise tu
  function unisciProposte(regole, P, ora) {
    const o = Object.assign({}, pulisci(regole));
    for (const x of P) { const k = kDi(x); if (!o[k]) o[k] = { cat: x.cat, testo: x.testo, riga: x.riga, data: x.data || '', stato: 'proposta', mod: ora || Date.now() }; }
    return o;
  }
  function pulisci(M) {
    const o = {};
    for (const [k, v] of Object.entries(M && typeof M === 'object' ? M : {}).slice(0, 400)) {
      if (!/^[a-z0-9-]{1,40}$/i.test(k) || !v || typeof v !== 'object') continue;
      const t = str(v.testo, 600); if (!t) continue;
      o[k] = { cat: CAT[v.cat] ? v.cat : 'altro', testo: t, riga: Math.max(0, Math.min(100000, +v.riga || 0)), data: /^\d{4}-\d{2}-\d{2}$/.test(v.data || '') ? v.data : '', stato: STATI[v.stato] ? v.stato : 'proposta', mod: +v.mod || 0 };
      if (v.originale && o[k].stato === 'corretta') o[k].originale = str(v.originale, 600);
    }
    return o;
  }
  const valida = r => r.stato === 'confermata' || r.stato === 'corretta';
  const confermate = M => Object.entries(pulisci(M)).filter(([, r]) => valida(r)).sort((a, b) => a[1].riga - b[1].riga).map(([k, r]) => ({ k, testo: r.testo, riga: r.riga, cat: r.cat, data: r.data }));
  // categorie per cui il regolamento sostituisce i consigli generali della guida
  const categorie = M => new Set(confermate(M).map(r => r.cat));
  // scadenze del Piano: solo regole confermate (o corrette) con una data
  function scadenze(M, lav, ora) {
    return confermate(M).filter(r => r.data).map(r => ({ uid: 'reg-' + lav.slice(3) + '-' + r.k, titolo: str(r.testo, 120), tipo: 'scadenza', d: r.data, rip: 'no', effetto: 'niente', fatto: false, cat: 'tesi', lav, fonte: 'regola', mod: ora || Date.now() }));
  }
  function aggiornaPiano(eventi, M, lav, ora) {
    const E = Array.isArray(eventi) ? eventi : [], pre = 'reg-' + lav.slice(3) + '-';
    const prima = new Map(E.filter(e => String(e.uid).startsWith(pre)).map(e => [e.uid, e]));
    const nuove = scadenze(M, lav, ora).map(e => { const p = prima.get(e.uid); return p && p.d === e.d ? Object.assign({}, e, { fatto: !!p.fatto }) : e; });
    return E.filter(e => !String(e.uid).startsWith(pre)).concat(nuove);
  }
  return { CAT, STATI, proponi, dataDi, unisciProposte, pulisci, confermate, categorie, scadenze, aggiornaPiano, valida };
});
