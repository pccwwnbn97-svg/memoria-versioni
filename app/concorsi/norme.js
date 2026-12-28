/* Norme dei concorsi (PLAN-10, punto 10): la parte senza pagina, provata in test/concorsi.test.js.
   - Fonti ufficiali soltanto: Normattiva, Gazzetta Ufficiale, EUR-Lex. L'app non legge le pagine da sola (vedi docs/CONCORSI.md):
     apre la fonte e la persona incolla il testo. Il testo di una norma non viene mai dall'IA.
   - Ogni norma: estremi, link ufficiale, testo controllato, data dell'ultimo controllo; dopo 6 mesi «Da ricontrollare».
   - Testo nuovo: confronto con il vecchio, affiancati; cambia solo se confermi, e la versione di prima resta leggibile.
   - «Abrogata» solo se lo dice la fonte: serve la frase della fonte. */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.CONC_NORME = f(); })(typeof self !== 'undefined' ? self : this, function () {
  const str = (s, n) => String(s == null ? '' : s).replace(/\r/g, '').slice(0, n || 400);
  const dataOk = d => /^\d{4}-\d{2}-\d{2}$/.test(String(d || '')) ? d : '';
  const FONTI = {
    normattiva: { n: 'Normattiva', url: 'https://www.normattiva.it/', host: /(^|\.)normattiva\.it$/ },
    gu: { n: 'Gazzetta Ufficiale', url: 'https://www.gazzettaufficiale.it/', host: /(^|\.)gazzettaufficiale\.it$/ },
    eurlex: { n: 'EUR-Lex', url: 'https://eur-lex.europa.eu/', host: /^eur-lex\.europa\.eu$/ }
  };
  const MESI = 6;
  // un link vale solo se è https e di una fonte ufficiale; dice quale
  function fonteDi(u) {
    let x; try { x = new URL(String(u || '').trim()); } catch (e) { return ''; }
    if (x.protocol !== 'https:') return '';
    return Object.keys(FONTI).find(k => FONTI[k].host.test(x.hostname)) || '';
  }
  const LINK = ['arg', 'card', 'nota'];
  function pulisciNorma(n) {
    if (!n || typeof n !== 'object' || !/^n[0-9a-z]{4,14}$/.test(String(n.id || ''))) return null;
    const url = fonteDi(n.url) ? str(n.url, 600).trim() : '';
    const o = { id: n.id, estremi: str(n.estremi, 200).trim(), url, fonte: fonteDi(url) || (FONTI[n.fonte] ? n.fonte : ''), testo: str(n.testo, 20000), controllo: dataOk(n.controllo),
      versioni: (Array.isArray(n.versioni) ? n.versioni : []).map(v => ({ testo: str(v && v.testo, 20000), d: dataOk(v && v.d), fino: dataOk(v && v.fino) })).filter(v => v.testo).slice(-10),
      link: (Array.isArray(n.link) ? n.link : []).filter(l => l && LINK.includes(l.t) && l.id).map(l => ({ t: l.t, id: str(l.id, 60) })).slice(0, 40),
      tentativi: (Array.isArray(n.tentativi) ? n.tentativi : []).map(t => ({ d: dataOk(t && t.d), esito: ['uguale', 'cambiata', 'nonrisponde'].includes(t && t.esito) ? t.esito : '' })).filter(t => t.d && t.esito).slice(-20),
      mod: +n.mod || 0 };
    if (!o.estremi) return null;
    if (n.abrogata && typeof n.abrogata === 'object' && str(n.abrogata.frase).trim()) o.abrogata = { d: dataOk(n.abrogata.d), frase: str(n.abrogata.frase, 600).trim() };
    return o;
  }
  const pulisci = L => (Array.isArray(L) ? L : []).map(pulisciNorma).filter(Boolean).slice(0, 300);
  function mesiTra(a, b) { const [y1, m1, d1] = a.split('-').map(Number), [y2, m2, d2] = b.split('-').map(Number); return (y2 - y1) * 12 + (m2 - m1) - (d2 < d1 ? 1 : 0); }
  // stato per la pagina: da ricontrollare dopo 6 mesi (o mai controllata)
  function stato(n, oggi) {
    if (n.abrogata) return 'abrogata';
    if (!n.controllo || !n.testo) return 'dacontrollare';
    return mesiTra(n.controllo, oggi) >= MESI ? 'daricontrollare' : 'ok';
  }
  const parole = t => String(t || '').replace(/\s+/g, ' ').trim();
  // confronto parola per parola (LCS sulle parole; oltre 4000 parole per lato si confrontano solo le righe)
  function confronta(a, b) {
    if (parole(a) === parole(b)) return { uguale: true, A: [{ t: parole(a), s: '=' }], B: [{ t: parole(b), s: '=' }] };
    let X = parole(a).split(' '), Y = parole(b).split(' ');
    if (X.length > 4000 || Y.length > 4000) { X = String(a).split(/\n+/).map(parole); Y = String(b).split(/\n+/).map(parole); }
    const n = X.length, m = Y.length, D = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) D[i][j] = X[i] === Y[j] ? D[i + 1][j + 1] + 1 : Math.max(D[i + 1][j], D[i][j + 1]);
    const A = [], B = [], push = (L, t, s) => { const u = L[L.length - 1]; if (u && u.s === s) u.t += ' ' + t; else L.push({ t, s }); };
    let i = 0, j = 0;
    while (i < n && j < m) { if (X[i] === Y[j]) { push(A, X[i], '='); push(B, Y[j], '='); i++; j++; } else if (D[i + 1][j] >= D[i][j + 1]) push(A, X[i++], '-'); else push(B, Y[j++], '+'); }
    while (i < n) push(A, X[i++], '-'); while (j < m) push(B, Y[j++], '+');
    return { uguale: false, A, B };
  }
  // il testo nuovo entra solo così: la versione di prima resta, con la data fino a cui valeva
  function aggiorna(n, testo, oggi, ora) {
    const o = JSON.parse(JSON.stringify(n));
    if (o.testo && parole(o.testo) !== parole(testo)) o.versioni = (o.versioni || []).concat([{ testo: o.testo, d: o.controllo, fino: oggi }]).slice(-10);
    const esito = !o.testo ? 'cambiata' : parole(o.testo) === parole(testo) ? 'uguale' : 'cambiata';
    if (esito === 'cambiata') o.testo = str(testo, 20000);   // uguale: resta il testo di prima, cambia solo la data del controllo
    o.controllo = oggi; o.tentativi = (o.tentativi || []).concat([{ d: oggi, esito }]).slice(-20); o.mod = ora || Date.now();
    return o;
  }
  // la fonte non risponde: niente cambia, resta da ricontrollare, si segna il tentativo
  function nonRisponde(n, oggi, ora) { const o = JSON.parse(JSON.stringify(n)); o.tentativi = (o.tentativi || []).concat([{ d: oggi, esito: 'nonrisponde' }]).slice(-20); o.mod = ora || Date.now(); return o; }
  // «abrogata» solo con la frase della fonte
  function abroga(n, frase, oggi, ora) { if (!str(frase).trim()) return null; return Object.assign(JSON.parse(JSON.stringify(n)), { abrogata: { d: oggi, frase: str(frase, 600).trim() }, mod: ora || Date.now() }); }
  // la data a cui valgono le norme del concorso: dal bando confermato o scritta e confermata dalla persona
  function riferimento(bandoVal, dati) {
    if (bandoVal && dataOk(bandoVal)) return { d: bandoVal, da: 'bando' };
    const x = dati && dati.normeAl; if (x && dataOk(x.d) && x.ok) return { d: x.d, da: 'mano' };
    return null;
  }
  return { FONTI, MESI, LINK, fonteDi, pulisciNorma, pulisci, mesiTra, stato, confronta, aggiorna, nonRisponde, abroga, riferimento };
});
