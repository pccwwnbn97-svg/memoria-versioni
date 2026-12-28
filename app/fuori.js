/* «Fuori dai libri» (PLAN-11, punto 7): da un argomento, dove si vede nella realtà. Logica pura.
   st.fuori = { id: { ex, uid, arg, tipo, t, url, nota, q: { chi, come, manca, altra }, ts } }; tolti: { via, ts }.
   tipo: notizia | luogo | persona | problema. Per una notizia, quattro domande: le risposte le scrive la persona;
   l'app non dice mai chi ha ragione. st.fuoriSett = { scelta: 'si' | 'no', ts }: una lettura a settimana, proposta una
   volta sola e mai ricordata. */
(function (root) {
'use strict';
const TIPI = ['notizia', 'luogo', 'persona', 'problema'];
const DOMANDE = [['chi', 'Chi lo dice?'], ['come', 'Come lo sa?'], ['manca', 'Che cosa manca?'], ['altra', 'Che cosa dice un\'altra fonte?']];
const LINGUE = ['it', 'en', 'de', 'es', 'pt', 'fr'];
const okId = k => typeof k === 'string' && /^[a-z0-9_-]{2,40}$/i.test(k);
const txt = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b-\u001f\u202a-\u202e\u2066-\u2069]/g, ' ').trim().slice(0, n);
const https = u => /^https?:\/\/[^\s<>"']+$/i.test(String(u || '')) ? String(u).slice(0, 1000) : '';
function voce(v) {
  const q = {}; for (const [k] of DOMANDE) q[k] = txt(v.q && v.q[k], 2000);
  return { ex: txt(v.ex, 80), uid: txt(v.uid, 80), arg: txt(v.arg, 200), tipo: TIPI.includes(v.tipo) ? v.tipo : 'notizia', t: txt(v.t, 300), url: https(v.url), nota: txt(v.nota, 2000), q, ts: +v.ts || 0 };
}
function pulisci(m) {
  const o = {}; if (!m || typeof m !== 'object' || Array.isArray(m)) return o;
  for (const [k, v] of Object.entries(m)) { if (!okId(k) || !v || typeof v !== 'object') continue; o[k] = v.via ? { via: 1, ts: +v.ts || 0 } : voce(v); }
  return o;
}
const vivi = (m, ex) => Object.entries(m || {}).filter(([, v]) => v && !v.via && (!ex || v.ex === ex)).sort((a, b) => b[1].ts - a[1].ts);
function salva(m, id, v, ora) { m[id] = voce(Object.assign({}, v, { ts: ora || Date.now() })); return m; }
function togli(m, id, ora) { if (m[id]) m[id] = { via: 1, ts: ora || Date.now() }; return m; }
function unisci(a, b) {
  const A = pulisci(a), B = pulisci(b), o = Object.assign({}, A); let nuovi = 0, aggiornati = 0;
  for (const [k, v] of Object.entries(B)) { if (!o[k]) { o[k] = v; nuovi++; } else if (v.ts > o[k].ts) { o[k] = v; aggiornati++; } }
  return { fuori: o, conti: { nuovi, aggiornati } };
}
function pulisciSett(s) { return s && (s.scelta === 'si' || s.scelta === 'no') ? { scelta: s.scelta, ts: +s.ts || 0 } : {}; }
function unisciSett(a, b) { const A = pulisciSett(a), B = pulisciSett(b); return (B.ts || 0) > (A.ts || 0) ? B : A; }
// dove cercare: indirizzi fissi, nessuna lettura in automatico
function wikipedia(arg, lingua) { const l = LINGUE.includes(lingua) ? lingua : 'it'; return `https://${l}.wikipedia.org/w/index.php?search=${encodeURIComponent(txt(arg, 200))}`; }
// lunedì della settimana di una data (aaaa-mm-gg), per «questa settimana»
function settimana(d) { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7)); return x.toISOString().slice(0, 10); }
function letturaSettimana(m, oggi) { const s = settimana(oggi); return vivi(m).some(([, v]) => v.tipo === 'notizia' && v.ts && settimana(new Date(v.ts).toISOString().slice(0, 10)) === s); }
const api = { TIPI, DOMANDE, pulisci, vivi, salva, togli, unisci, pulisciSett, unisciSett, wikipedia, settimana, letturaSettimana };
if (typeof module === 'object' && module.exports) module.exports = api; else root.FUORI = api;
})(typeof self !== 'undefined' ? self : this);
