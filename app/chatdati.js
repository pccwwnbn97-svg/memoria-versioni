/* Dove stanno le conversazioni (docs/STRUTTURA.md, «Conversazioni»): un documento per conversazione più l'indice, così non c'è un limite e non se
   ne butta via nessuna. Sul computer nella cartella dei dati (db/chat), altrove nella memoria dell'app. Quelle della 1.0.14 (lab/chat) si copiano
   qui e restano anche dov'erano: si può rifare quante volte si vuole, niente si perde e niente si raddoppia. */
(() => {
const LAB = window.LAB, CT = window.CHAT, PI = window.PIANO; if (!LAB || !CT || !PI || !LAB.chatStore) return;
const CH = LAB.chatStore, api = () => (window.NS && window.NS.api ? window.NS.api : null), mem = new Map(), corpi = new Map(); let L = {}, pronto = false;
let dbp = null; const base = () => dbp || (dbp = new Promise(ok => { if (!window.indexedDB) return ok(null); const r = window.indexedDB.open('memoria-chat', 1); r.onupgradeneeded = () => r.result.createObjectStore('d'); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); }));
async function prendi(k) { const a = api(); if (a) { const r = await a('db/get', { path: 'chat/' + k }); return r.exists ? r.data : null; } const b = await base(); if (!b) return mem.get(k) || null; return new Promise((ok, no) => { const q = b.transaction('d').objectStore('d').get(k); q.onsuccess = () => ok(q.result || null); q.onerror = () => no(q.error); }); }
async function poni(k, v) { const a = api(); if (a) return a('db/set', { path: 'chat/' + k, data: v }); const b = await base(); if (!b) return void mem.set(k, JSON.parse(JSON.stringify(v))); return new Promise((ok, no) => { const q = b.transaction('d', 'readwrite'); q.objectStore('d').put(v, k); q.oncomplete = () => ok(); q.onerror = () => no(q.error); }); }
let coda = Promise.resolve(); const fila = f => { const r = coda.then(f, f); coda = r.catch(e => console.warn('conversazioni', e && e.message)); return r; };
let avv = 0; const avvisa = () => { if (avv) return; avv = setTimeout(() => { avv = 0; window.dispatchEvent(new Event('chat-elenco')); }, 0); };
// l'indice si rilegge prima di scriverlo: due finestre aperte non si cancellano a vicenda
// (tante modifiche insieme fanno una scrittura sola)
let inCoda = null; const scriviIndice = () => inCoda || (inCoda = fila(async () => { inCoda = null; const d = await prendi('indice'); L = CT.unisci(CT.indice(d && d.L), L); await poni('indice', { v: 1, L }); }));
function cambia(id, o) { const v = L[id]; if (!v) return; L[id] = CT.voce(Object.assign({}, v, o, { ts: Date.now() }), id); avvisa(); return scriviIndice(); }
function nuova(testo, ex) { const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6); L[id] = CT.voce({ id, t: CT.titolo(testo), at: new Date().toISOString(), ex: ex || '', ts: Date.now() }); corpi.set(id, { id, m: [], ts: Date.now() }); return corpi.get(id); }
const corpo = id => corpi.get(id) || null;
// per la ricerca: si legge senza tenere tutto in memoria
async function leggi(id) { if (corpi.has(id)) return corpi.get(id); const d = await prendi(id); return d && !d.via ? CT.corpo(d, id) : null; }
async function carica(id) { if (corpi.has(id)) return corpi.get(id); const d = await prendi(id); if (!d || d.via) return null; if (corpi.has(id)) return corpi.get(id); const c = CT.corpo(d, id); corpi.set(id, c); return c; }
// si salva anche a metà risposta: quello che è arrivato resta
function salva(id) { const c = corpi.get(id), v = L[id]; if (!c || !v) return Promise.resolve(); c.ts = Date.now(); const copia = CT.corpo(c, id); copia.m = copia.m.filter(m => m.c || m.err || m.r === 'user'); L[id] = CT.voce(Object.assign({}, v, { n: copia.m.length, at: new Date().toISOString(), ts: Date.now() }), id); avvisa(); const r = fila(() => poni(id, copia)); scriviIndice(); return r; }
function elimina(id) { L[id] = { id, via: Date.now(), ts: Date.now() }; corpi.delete(id); const d = CH.data; if (d.c && d.c[id]) { delete d.c[id]; d.list = (d.list || []).filter(x => x.id !== id); CH.save(); } avvisa(); fila(() => poni(id, { via: Date.now() })); return scriviIndice(); }

// i titoli di prima si fermavano a 60 lettere, anche a metà parola: se viene dalla prima domanda si riprende da lì
const nomeV = (t, p) => { const q = p ? p.c.replace(/\s+/g, ' ').trim() : ''; return !t || (q && q.startsWith(t)) ? CT.titolo(q) : t; };
/* ---------- le conversazioni della 1.0.14: si copiano, si rileggono, e solo allora entrano nell'indice ---------- */
async function migra() {
  const d = CH.data, C = d && d.c && typeof d.c === 'object' ? d.c : {}; let n = 0;
  for (const [id, c0] of Object.entries(C)) { const gia = L[id]; if (gia && gia.via) continue; const c = CT.corpo(c0, id); if (!c.m.length && gia) continue; if (gia && gia.n >= c.m.length) continue; const x = (d.list || []).find(y => y && y.id === id) || {}, u = CT.unisciCorpi(CT.corpo(await prendi(id), id), c), p = c.m.find(m => m.r === 'user');
    await poni(id, u); const r = await prendi(id); if (!r || !Array.isArray(r.m) || r.m.length !== u.m.length) throw new Error('copia non riuscita'); corpi.delete(id); L[id] = CT.voce(Object.assign({ t: nomeV(x.t || c0.t, p), at: x.at || c0.at || '' }, gia || {}, { n: u.m.length, ts: Date.parse(x.at || c0.at || '') || Date.now() }), id); n++; }
  return n;
}
let avvio = null;
async function inizio() { try { const d = await prendi('indice'); L = CT.unisci(CT.indice(d && d.L), L); const n = await migra(); pronto = true; if (n) await poni('indice', { v: 1, L }); } catch (e) { console.warn('conversazioni', e && e.message); } pronto = true; avvisa(); }
const parti = () => (avvio = (avvio || Promise.resolve()).then(() => fila(inizio)));
CH.on(parti); setTimeout(parti, 300);

/* ---------- copia dei dati e telefono ---------- */
let cop = null; const tutti = async () => { const o = {}; for (const v of Object.values(L)) if (!v.via) { const c = await carica(v.id).catch(() => null); if (c) o[v.id] = CT.corpo(c, v.id); } return o; };
window.PORTA_EXTRA = (window.PORTA_EXTRA || []).concat([{
  prima: async copia => { const s = document.querySelector('[data-chat-tel]'); cop = null; if (copia || (s && s.checked)) { await parti(); cop = { L: Object.assign({}, L), c: await tutti() }; } if (!copia && s) s.checked = false; },
  esporta: o => { if (cop && Object.keys(cop.L).length) o.chat = cop; cop = null; return ''; },
  importa: f => { const x = f && f.chat; if (!x || typeof x !== 'object') return; fila(async () => { const d = await prendi('indice'); L = CT.unisci(CT.indice(d && d.L), L); const B = CT.indice(x.L); for (const [id, v] of Object.entries(B)) { if (v.via) { if (!L[id] || (v.ts || 0) >= (L[id].ts || 0)) { L[id] = v; corpi.delete(id); await poni(id, { via: v.via }); } continue; } if (L[id] && L[id].via && L[id].ts >= v.ts) continue; if (!x.c || !x.c[id]) continue; const q = await prendi(id), u = CT.unisciCorpi(q && !q.via ? CT.corpo(q, id) : null, CT.corpo(x.c[id], id)); await poni(id, u); corpi.delete(id); L[id] = Object.assign({}, CT.unisci({ [id]: L[id] || v }, { [id]: v })[id], { n: u.m.length }); } await poni('indice', { v: 1, L }); avvisa(); }); }
}]);
// per la sincronizzazione (web/sincrodati.js): indice e testi così come stanno, senza tenerli in memoria
const sinc = {
  async leggi() { await parti(); await coda; const o = { L: JSON.parse(JSON.stringify(L)), c: {} }; for (const v of Object.values(L)) if (!v.via) { const d = corpi.get(v.id) || await prendi(v.id); if (d && !d.via) o.c[v.id] = CT.corpo(d, v.id); } return o; },
  metti: D => fila(async () => { for (const [[q, id], v] of D) if (q === 'L') { const x = v === undefined ? { id, via: Date.now(), ts: Date.now() } : CT.voce(v, id); if (!x) continue; L[id] = x; if (x.via) { corpi.delete(id); await poni(id, { via: x.via }); } } for (const [[q, id], v] of D) if (q === 'c' && v && L[id] && !L[id].via) { await poni(id, CT.corpo(v, id)); corpi.delete(id); } await poni('indice', { v: 1, L }); avvisa(); })
};
window.CONVERSAZIONI = { sinc, voci: () => CT.vivi(L), voce: id => (L[id] && !L[id].via ? L[id] : null), di: k => CT.vivi(L).filter(v => v.ex === k && !v.arc), corpo, carica, leggi, nuova, salva, cambia, elimina, pronto: () => pronto, parti, ferme: () => coda };
})();
