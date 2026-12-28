/* «Leggi anche» dei Curiosi (PLAN-7, punto 1). Senza IA e senza rete: sceglie poche pagine fra
   Wikipedia (nella lingua dell'app, dai collegamenti fra lingue già controllati) e i siti del tema (web/dati/fonti.js).
   - pagineDomanda(q, lingua): la voce della domanda, la seconda fonte, un sito del tema.
   - pagineTema(tema, lingua): la voce del tema e i suoi siti.
   - pagineInteresse(interesse, lingua): per un tema conosciuto come pagineTema; per un interesse scritto a mano
     la ricerca di Wikipedia e propostaSito (l'app propone di aggiungere un sito in Articoli › I miei siti).
   - provenienza(p): da dove viene, con la licenza per Wikipedia. Dei testi altrui: solo titolo e collegamento.
   Si salvano fra le scoperte (url) o come tappa «Link» di un percorso (web/modi/scopri.js). */
(function (root) {
  const F = typeof module === 'object' && module.exports ? require('./dati/fonti.js') : (root.FONTI || { FONTI_TEMI: {}, LICENZA_WIKI: 'Wikipedia · CC BY-SA 4.0' });
  const LINGUE = ['it', 'en', 'de', 'es', 'pt', 'fr'];
  const MAX = 4;
  const https = u => /^https:\/\/[^\s<>"']+$/i.test(String(u || ''));
  const dominio = u => String(u || '').replace(/^https:\/\/(www\.)?/i, '').split(/[/?#]/)[0];
  const wikiDi = u => /^https:\/\/[a-z]{2,3}\.wikipedia\.org\/wiki\//i.test(String(u || ''));
  // titolo leggibile di una voce di Wikipedia dal suo indirizzo
  const titoloWiki = u => { try { return decodeURIComponent(String(u).split('/wiki/')[1].split('#')[0]).replace(/_/g, ' '); } catch (e) { return dominio(u); } };
  const lingua = l => (LINGUE.includes(l) ? l : 'it');
  // la voce nella lingua dell'app; se non c'è, quella inglese
  function voce(wiki, en, l) {
    const w = wiki || {};
    const u = w[lingua(l)] || w.en || en;
    return https(u) ? u : '';
  }
  function pagina(url, t, da) {
    if (!https(url)) return null;
    return wikiDi(url) ? { t: titoloWiki(url), url, da: 'Wikipedia', wiki: true } : { t: t || dominio(url), url, da: da || dominio(url) };
  }
  function unici(L) {
    const visti = new Set(), out = [];
    for (const p of L) if (p && !visti.has(p.url)) { visti.add(p.url); out.push(p); }
    return out.slice(0, MAX);
  }
  function pagineTema(tema, l) {
    const x = F.FONTI_TEMI[tema]; if (!x) return [];
    return unici([pagina(voce(x.wiki, x.wiki && x.wiki.en, l))].concat((x.siti || []).map(s => pagina(s.url, s.n, s.n))));
  }
  function pagineDomanda(q, l) {
    if (!q) return [];
    const tema = F.FONTI_TEMI[q.a];
    return unici([
      pagina(voce(q.wiki, q.fonte, l)),
      ...(q.fonti2 || []).map(f => pagina(f.url, f.n, f.n)),
      ...(tema ? (tema.siti || []).slice(0, 1).map(s => pagina(s.url, s.n, s.n)) : [])
    ]);
  }
  function pagineInteresse(interesse, l) {
    const t = String(interesse || '').trim(); if (!t) return { pagine: [], propostaSito: false };
    if (F.FONTI_TEMI[t]) return { pagine: pagineTema(t, l), propostaSito: false };
    const lg = lingua(l);
    return { pagine: [{ t, url: `https://${lg}.wikipedia.org/w/index.php?search=${encodeURIComponent(t)}`, da: 'Wikipedia', wiki: true, ricerca: true }], propostaSito: true };
  }
  const provenienza = p => (p && p.wiki ? F.LICENZA_WIKI : (p ? dominio(p.url) : ''));
  const api = { pagineDomanda, pagineTema, pagineInteresse, provenienza, dominio, https, MAX };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.LEGGIANCHE = api;
})(typeof self !== 'undefined' ? self : this);
