/* «I miei siti» (PLAN-7, punto 2): siti scritti a mano, per tutte le modalità, nella scheda di Articoli.
   Dati in st.siti (copia di sicurezza e «Porta sul telefono"): { k: { url, n, col, on, mod, del? } }; st.sitiHome = { on, mod }.
   - col: esame, progetto, percorso o «int:<interesse>», facoltativo.
   - Il computer dell'app legge il sito (server/siti.js): aggiornamenti (RSS/Atom), ricerca del sito oppure solo il sito.
     Quello che legge resta in una memoria locale (si rifà), mai più di una volta all'ora per sito.
   - Siti consigliati per facoltà (CONSIGLIATI): aperti uno per uno il 28/12/2026 con lo stesso lettore; spenti finché non li aggiungi.
   - Sul telefono (nessun computer che legge) i siti sono solo collegamenti.
   La parte pura (pulisci, unisci, cerca, urlRicerca, consigliati) si prova con require. */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.MIEISITI = f(); })(typeof self !== 'undefined' ? self : this, function () {
  const ogg = x => (x && typeof x === 'object' && !Array.isArray(x)) ? x : {};
  const str = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
  const https = u => { try { const x = new URL(String(u || '').trim()); return x.protocol === 'https:' && !x.username && !x.password ? x.href : ''; } catch (e) { return ''; } };
  const dominio = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
  const CONTROLLATI = '2026-12-28';
  // tipo: come ha risposto il sito al controllo (feed = aggiornamenti, ricerca = ricerca del sito, sito = solo il sito)
  const CONSIGLIATI = {
    neuro: [['The Transmitter', 'https://www.thetransmitter.org/feed/', 'feed'], ['Neuroscience News', 'https://neurosciencenews.com/feed/', 'feed'], ['Society for Neuroscience', 'https://www.sfn.org/', 'ricerca']],
    sanitarie: [['OMS, notizie', 'https://www.who.int/rss-feeds/news-english.xml', 'feed'], ['FNOPI', 'https://www.fnopi.it/', 'feed'], ['EpiCentro (ISS)', 'https://www.epicentro.iss.it/', 'ricerca']],
    psicologia: [['Association for Psychological Science', 'https://www.psychologicalscience.org/feed', 'feed'], ['Consiglio nazionale Ordine degli Psicologi', 'https://www.psy.it/', 'feed']],
    fisica: [['Physics World', 'https://physicsworld.com/feed/', 'feed'], ['INFN', 'https://home.infn.it/it/', 'feed'], ['CERN', 'https://home.cern/', 'ricerca']],
    giurisprudenza: [['Corte costituzionale', 'https://www.cortecostituzionale.it/', 'sito'], ['Gazzetta Ufficiale', 'https://www.gazzettaufficiale.it/', 'sito'], ['Normattiva', 'https://www.normattiva.it/', 'sito'], ['EUR-Lex', 'https://eur-lex.europa.eu/', 'sito']],
    'servizio-sociale': [['CNOAS', 'https://cnoas.org/', 'feed'], ['IFSW', 'https://www.ifsw.org/feed/', 'feed']],
    architettura: [['Domus', 'https://www.domusweb.it/', 'ricerca'], ['ArchDaily', 'https://www.archdaily.com/', 'sito'], ['CNAPPC', 'https://www.awn.it/', 'sito']],
    economia: [['lavoce.info', 'https://lavoce.info/feed/', 'feed'], ['ISTAT', 'https://www.istat.it/', 'feed'], ["Banca d'Italia", 'https://www.bancaditalia.it/', 'sito']],
    formazione: [['Eurydice Italia', 'https://eurydice.indire.it/', 'ricerca'], ["Ministero dell'istruzione e del merito", 'https://www.mim.gov.it/', 'sito']],
    informatica: [['IEEE Spectrum', 'https://spectrum.ieee.org/feeds/feed.rss', 'feed']],
    ingegneria: [['IEEE Spectrum', 'https://spectrum.ieee.org/feeds/feed.rss', 'feed'], ['Consiglio nazionale degli ingegneri', 'https://www.cni.it/', 'ricerca']],
    lettere: [['Accademia della Crusca', 'https://accademiadellacrusca.it/', 'ricerca'], ['Internet Culturale', 'https://www.internetculturale.it/', 'ricerca'], ['Treccani', 'https://www.treccani.it/', 'sito']],
    lingue: [['Accademia della Crusca', 'https://accademiadellacrusca.it/', 'ricerca'], ['Treccani', 'https://www.treccani.it/', 'sito']],
    'scienze-politiche': [['Camera dei deputati', 'https://www.camera.it/', 'ricerca'], ['Senato della Repubblica', 'https://www.senato.it/', 'sito'], ['Parlamento europeo', 'https://www.europarl.europa.eu/', 'sito']]
  };
  const consigliati = disc => (CONSIGLIATI[disc] || []).map(([n, url, tipo]) => ({ n, url, tipo }));

  function pulisci(siti) {
    const o = {};
    for (const [k, x] of Object.entries(ogg(siti))) {
      if (!/^[\w-]{1,40}$/.test(k) || !x || typeof x !== 'object') continue;
      if (x.del) { o[k] = { del: true, mod: +x.mod || 0 }; continue; }
      const url = https(x.url); if (!url) continue;
      o[k] = { url, n: str(x.n, 120) || dominio(url), col: str(x.col, 120), on: x.on !== false, mod: +x.mod || 0 };
    }
    return o;
  }
  // telefono: sito per sito vince la modifica più recente; un sito tolto resta tolto (salvo una modifica più nuova)
  function unisci(a, b) {
    const A = pulisci(a), B = pulisci(b), c = { nuovi: 0, aggiornati: 0 };
    for (const [k, x] of Object.entries(B)) {
      if (!A[k]) { A[k] = x; c.nuovi++; } else if ((+x.mod || 0) > (+A[k].mod || 0)) { A[k] = x; c.aggiornati++; }
    }
    return { siti: A, conti: c };
  }
  const vivi = siti => Object.entries(pulisci(siti)).filter(([, x]) => !x.del).map(([k, x]) => Object.assign({ k }, x));
  const nuovoK = () => 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  // cerca nelle voci ricevute (tutte le parole, senza accenti)
  function cerca(voci, q) {
    const P = norm(q).split(/\s+/).filter(Boolean);
    return (voci || []).filter(v => { const t = norm(v.t); return P.every(p => t.includes(p)); });
  }
  // indirizzo da aprire nel browser: la ricerca del sito con le parole, oppure il sito
  function urlRicerca(letto, sito, q) {
    if (letto && letto.tipo === 'ricerca' && /^https:\/\/[^\s]+\{q\}$/.test(letto.cerca || '') && str(q, 200)) return letto.cerca.replace('{q}', encodeURIComponent(str(q, 200)));
    return https(sito);
  }
  return { CONSIGLIATI, CONTROLLATI, consigliati, pulisci, unisci, vivi, nuovoK, cerca, urlRicerca, https, dominio };
});
