/* Le righe di «A chi serve», una funzione tolta il 28/12/2026: chi le aveva scritte le ritrova nei suoi dati (st.aChi), nella copia
   e nell'unione con il telefono, ma l'app non le mostra e non ne chiede altre. Restano private: nessuna funzione le legge.
   st.aChi = { chiave: { t, ts } } */
(function (root) {
'use strict';
const MAX = 200;
function pulisci(m) {
  const o = {}; if (!m || typeof m !== 'object' || Array.isArray(m)) return o;
  for (const [k, v] of Object.entries(m)) if (/^[\w:.-]{1,80}$/.test(k) && v && typeof v === 'object') o[k] = { t: String(v.t || '').replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, ' ').trim().slice(0, MAX), ts: +v.ts || 0 };
  return o;
}
function unisci(a, b) {
  const A = pulisci(a), B = pulisci(b), o = Object.assign({}, A); let nuovi = 0, aggiornati = 0;
  for (const [k, v] of Object.entries(B)) { if (!o[k]) { o[k] = v; nuovi++; } else if (v.ts > o[k].ts) { o[k] = v; aggiornati++; } }
  return { aChi: o, conti: { nuovi, aggiornati } };
}
const api = { MAX, pulisci, unisci };
if (typeof module === 'object' && module.exports) module.exports = api; else root.ACHISERVE = api;
})(typeof self !== 'undefined' ? self : this);
