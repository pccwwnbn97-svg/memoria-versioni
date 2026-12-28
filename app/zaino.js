/* «Lo zaino per chi arriva» (PLAN-11, punto 9): le lezioni lasciate a chi parte dopo, in un file solo. Logica pura.
   File: { tipo: 'memoria-zaino', v: 1, creato, da, voci: [{ argomento, lezione }] }; ogni lezione ha la forma di
   web/lezione.js e si ricontrolla da capo all'apertura (niente codice, niente campi sconosciuti).
   Chi lo apre: le lezioni vanno fra quelle ricevute con { luci: true, arg }. Nel prato sono luci accese da un'altra
   persona, accanto all'argomento che si chiama come il loro; non contano come cose che si sanno. */
(function (root) {
'use strict';
const TIPO = 'memoria-zaino', V = 1, MAX = 3000000, MAXVOCI = 60;
const LZ = () => (typeof module === 'object' && module.exports ? require('./lezione') : root.LEZIONE);
const txt = (v, n) => String(v == null ? '' : v).replace(/<[^>]*>/g, '').replace(/[\u0000-\u0008\u000b-\u001f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, n);
function crea(voci, da, ora) {
  return { tipo: TIPO, v: V, creato: new Date(ora || Date.now()).toISOString(), da: txt(da, 40),
    voci: (Array.isArray(voci) ? voci : []).slice(0, MAXVOCI).map(x => ({ argomento: txt(x.argomento, 160), lezione: x.lezione })) };
}
function leggi(testo) {
  const s = typeof testo === 'string' ? testo : '';
  if (!s) return { ok: false, errore: 'Il file è vuoto.' };
  if (s.length > MAX) return { ok: false, errore: 'Il file è troppo grande per essere uno zaino (più di 3 MB).' };
  let o; try { o = JSON.parse(s); } catch (e) { return { ok: false, errore: 'Il file è rovinato o non è uno zaino di Memoria.' }; }
  if (!o || typeof o !== 'object' || o.tipo !== TIPO) return { ok: false, errore: 'Il file non è uno zaino di Memoria.' };
  if (!(+o.v >= 1)) return { ok: false, errore: 'Il file è rovinato o non è uno zaino di Memoria.' };
  if (+o.v > V) return { ok: false, errore: 'Il file è stato fatto con una versione più nuova di Memoria: aggiorna l\'app per aprirlo.' };
  const voci = [], avvisi = [];
  for (const x of (Array.isArray(o.voci) ? o.voci : []).slice(0, MAXVOCI)) {
    const r = LZ().leggi(JSON.stringify(x && x.lezione || null)); if (!r.ok) continue;
    if (r.avvisi && r.avvisi.length && !avvisi.length) avvisi.push(...r.avvisi);
    voci.push({ argomento: txt(x.argomento, 160), lezione: r.lezione });
  }
  if (!voci.length) return { ok: false, errore: 'Nello zaino non ci sono lezioni.' };
  return { ok: true, zaino: { da: txt(o.da, 40), voci }, avvisi };
}
const norma = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
// dove mettere una luce: l'esame e l'argomento che si chiama come l'argomento della lezione (o il suo titolo); se no, il prato
function posto(E, arg, titolo) {
  const a = norma(arg), t = norma(titolo);
  for (const [k, e] of Object.entries(E || {})) for (const u of (e && e.u) || []) {
    const n = norma(u && u[0]); if (!n || n.length < 3) continue;
    if ((a && (n === a || (a.length > 3 && (n.includes(a) || a.includes(n))))) || (t && n === t)) return { ex: k, uid: u[2] || '', n: u[0] };
  }
  return null;
}
// le luci degli altri: lezioni ricevute da uno zaino, non tolte
const luci = R => Object.entries(R || {}).filter(([, v]) => v && !v.via && v.luci && v.lez).map(([id, v]) => ({ id, titolo: v.lez.titolo, materia: v.lez.materia, da: v.lez.da, arg: v.arg || '' }));
const api = { TIPO, V, MAX, crea, leggi, posto, luci, norma };
if (typeof module === 'object' && module.exports) module.exports = api; else root.ZAINO = api;
})(typeof self !== 'undefined' ? self : this);
