/* «A chi serve» (PLAN-11, punto 6): una riga facoltativa per esame, progetto o percorso, scritta dalla persona.
   Ricompare solo nella pagina dell'esame e il giorno prima della prova (riquadro «Prossimo esame» della Home).
   Privata: non va mai all'IA, nelle immagini o nelle lezioni (nessuna di quelle funzioni legge st.aChi).
   st.aChi = { chiave: { t, ts } }; togliere la riga lascia { t: '', ts } così una copia non la riporta. */
(function (root) {
'use strict';
const MAX = 200;
const okK = k => typeof k === 'string' && /^[\w:.-]{1,80}$/.test(k);
function pulisci(m) {
  const o = {}; if (!m || typeof m !== 'object' || Array.isArray(m)) return o;
  for (const [k, v] of Object.entries(m)) if (okK(k) && v && typeof v === 'object') o[k] = { t: String(v.t || '').replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, ' ').trim().slice(0, MAX), ts: +v.ts || 0 };
  return o;
}
const di = (m, k) => (m && m[k] && m[k].t) || '';
function scrivi(m, k, t, ora) { if (!okK(k)) return m; m[k] = { t: String(t || '').replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, MAX), ts: ora || Date.now() }; return m; }
function unisci(a, b) {
  const A = pulisci(a), B = pulisci(b), o = Object.assign({}, A); let nuovi = 0, aggiornati = 0;
  for (const [k, v] of Object.entries(B)) { if (!o[k]) { o[k] = v; nuovi++; } else if (v.ts > o[k].ts) { o[k] = v; aggiornati++; } }
  return { aChi: o, conti: { nuovi, aggiornati } };
}
const api = { MAX, pulisci, di, scrivi, unisci };
if (typeof module === 'object' && module.exports) module.exports = api; else root.ACHISERVE = api;
})(typeof self !== 'undefined' ? self : this);
