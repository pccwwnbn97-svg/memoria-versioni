/* Dove stanno i segni a mano (docs/STRUTTURA.md, «La penna»): l'indice e un documento per pagina, così un tratto non riscrive tutto il file.
   Sul computer in db/penna, altrove nella memoria dell'app. Prima di scrivere una pagina la si rilegge e si unisce: due finestre non si cancellano.
   Ogni tratto passa subito da un registro piccolo (localStorage): se l'app si chiude a metà scrittura, alla riapertura si riprende da lì. */
(() => {
const PE = window.PENNA, PI = window.PIANO; if (!PE || !PI) return;
const api = () => (window.NS && window.NS.api && !(window.NS_INFO && window.NS_INFO.isExample) ? window.NS.api : null), mem = new Map(), ogg = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
let dbp = null; const base = () => dbp || (dbp = new Promise(ok => { if (!window.indexedDB) return ok(null); const r = window.indexedDB.open('memoria-penna', 1); r.onupgradeneeded = () => r.result.createObjectStore('d'); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); }));
async function prendi(k) { const a = api(); if (a) { const r = await a('db/get', { path: 'penna/' + k }); return r.exists ? r.data : null; } const b = await base(); if (!b) return mem.has(k) ? JSON.parse(mem.get(k)) : null; return new Promise((ok, no) => { const q = b.transaction('d').objectStore('d').get(k); q.onsuccess = () => ok(q.result || null); q.onerror = () => no(q.error); }); }
async function poni(k, v) { const a = api(); if (a) return a('db/set', { path: 'penna/' + k, data: v }); const b = await base(); if (!b) return void mem.set(k, JSON.stringify(v)); return new Promise((ok, no) => { const q = b.transaction('d', 'readwrite'); q.objectStore('d').put(v, k); q.oncomplete = () => ok(); q.onerror = () => no(q.error); }); }
let coda = Promise.resolve(); const fila = f => { const r = coda.then(f, f); coda = r.catch(e => { console.warn('penna', e && e.message); }); return r; };

/* ---------- indice: { codice: { path, nome, imp, np, pag: { n: [segni, peso] }, ts } | { via, ts } } ---------- */
let L = {}, pronto = null;
function voce(v) { v = ogg(v); if (+v.via) return { via: +v.via, ts: +v.ts || +v.via }; const o = { path: String(v.path || '').slice(0, 2000), nome: String(v.nome || '').slice(0, 300), imp: String(v.imp || '').slice(0, 80), np: +v.np || 0, pag: {}, ts: +v.ts || 0 }; for (const [n, x] of Object.entries(ogg(v.pag))) if (/^\d{1,5}$/.test(n) && Array.isArray(x)) o.pag[n] = [+x[0] || 0, +x[1] || 0]; return o; }
const indice = d => { const o = {}; for (const [id, v] of Object.entries(ogg(d && d.L))) if (/^[a-z0-9]{4,28}$/.test(id)) o[id] = voce(v); return o; };
function unisciIndice(A, B) { const o = Object.assign({}, A); for (const [id, v] of Object.entries(B)) { const p = o[id]; if (!p) o[id] = v; else if (p.via || v.via) { if (v.ts > p.ts) o[id] = v; } else o[id] = Object.assign({}, v.ts > p.ts ? v : p, { pag: Object.assign({}, v.ts > p.ts ? p.pag : v.pag, v.ts > p.ts ? v.pag : p.pag) }); } return o; }
let inCoda = null; const scriviIndice = () => inCoda || (inCoda = fila(async () => { inCoda = null; L = unisciIndice(indice(await prendi('indice')), L); await poni('indice', { v: 1, L }); }));

/* ---------- il registro dei tratti non ancora scritti ---------- */
const REG = 'memoria.penna.coda', leggiReg = () => { try { const r = JSON.parse(localStorage.getItem(REG)); return Array.isArray(r) ? r : []; } catch (e) { return []; } };
const scriviReg = R => { try { if (R.length) localStorage.setItem(REG, JSON.stringify(R)); else localStorage.removeItem(REG); } catch (e) { /* pieno: resta la scrittura normale, che parte subito */ } };
// pagina in sospeso = { id, n, testa: { w, h, … }, tr }
function annota(id, n, pg, segni) { const R = leggiReg(); let x = R.find(y => y.id === id && y.n === n); if (!x) R.push(x = { id, n, v: L[id], tr: {} }); x.testa = Object.assign({}, pg, { tr: {} }); for (const k of segni) x.tr[k] = pg.tr[k]; scriviReg(R); }
function spunta(id, n, tr) { const R = leggiReg(), x = R.find(y => y.id === id && y.n === n); if (!x) return; for (const [k, s] of Object.entries(x.tr)) if (tr[k] && !!tr[k].via === !!s.via) delete x.tr[k]; scriviReg(R.filter(y => Object.keys(y.tr).length)); }

/* ---------- pagine ---------- */
const aperte = new Map();   // «codice-pagina» → pagina in memoria
const chiave = (id, n) => id + '-' + n;
async function scriviPagina(id, n) {
  const k = chiave(id, n), pg = aperte.get(k); if (!pg) return; const disco = await prendi(k), u = PE.sfoltisci(PE.unisciPagine(disco, pg), Date.now());
  for (const c of ['carta', 'ord', 'cambiata', 'anc', 'w', 'h', 'rot']) if (pg[c] === undefined) delete u[c]; else u[c] = pg[c];
  for (const [c, s] of Object.entries(u.tr)) if (!pg.tr[c] || (s.via && !pg.tr[c].via)) pg.tr[c] = s;   // i segni arrivati da un'altra finestra
  await poni(k, u); spunta(id, n, u.tr); const v = L[id]; if (v && !v.via) { v.pag[n] = [PE.vivi(u).length, PE.peso(u)]; v.ts = Date.now(); }
}
const attesa = new Map();
// si scrive subito; i tratti che arrivano mentre si scrive fanno una scrittura sola
function salva(id, n, segni) { const k = chiave(id, n), pg = aperte.get(k); if (!pg) return Promise.resolve(); annota(id, n, pg, segni || []); if (!attesa.has(k)) attesa.set(k, fila(async () => { attesa.delete(k); await scriviPagina(id, n); }).then(scriviIndice).then(avvisa)); return attesa.get(k); }
async function pagina(id, n) { const k = chiave(id, n); if (aperte.has(k)) return aperte.get(k); const v = L[id]; if (!v || v.via || !v.pag[n]) return null; const d = await prendi(k); if (aperte.has(k)) return aperte.get(k); const pg = PE.pulisciPagina(d || {}); aperte.set(k, pg); return pg; }
function nuovaPagina(id, n, w, h, rot) { const pg = PE.vuota(w, h, rot); aperte.set(chiave(id, n), pg); L[id].pag[n] = L[id].pag[n] || [0, 0]; return pg; }
const numeri = id => (L[id] && !L[id].via ? Object.keys(L[id].pag).map(Number).sort((a, b) => a - b) : []);
async function tutte(id) { await coda; const o = {}; for (const n of numeri(id)) o[n] = await pagina(id, n); return o; }
const avvisa = () => window.dispatchEvent(new Event('penna-dati'));

/* ---------- le immagini messe negli appunti: una volta sola, con il nome fatto dal contenuto ---------- */
const IMG = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
async function mettiImmagine(u) { if (!IMG.test(u)) throw new Error('immagine non valida'); let a = 5381, b = 52711; for (let i = 0; i < u.length; i++) { const c = u.charCodeAt(i); a = (Math.imul(a, 33) ^ c) >>> 0; b = (Math.imul(b, 31) + c) >>> 0; } const k = 'img-' + a.toString(36) + b.toString(36) + u.length.toString(36); await fila(() => poni(k, { u })); return k; }
async function immagine(k) { if (!/^img-[a-z0-9]{4,40}$/.test(k)) return ''; const d = await prendi(k).catch(() => null); return d && IMG.test(d.u || '') ? d.u : ''; }

/* ---------- documenti ---------- */
// il file si ritrova dal percorso, o dall'impronta se è stato rinominato fuori dall'app; una copia accanto all'originale è un altro file
async function perFile(path, imp, esiste) { await parti(); const r = PE.ritrovaDoc(L, path, imp); if (!r) return null; if (r.come === 'rinominato') { if (esiste && await esiste(L[r.id].path).catch(() => true)) return null; L[r.id].path = path; L[r.id].nome = path.split(/[\\/]/).pop(); L[r.id].ts = Date.now(); scriviIndice(); } return r; }
function nuovo(o) { const t = 'f' + String(o.imp || '').replace(/[^a-z0-9]/g, '').slice(0, 24); let id = o.id || (t.length > 5 && !L[t] ? t : PE.nuovoId()); L[id] = voce(Object.assign({}, o, { ts: Date.now() })); scriviIndice(); return id; }
function cambia(id, o) { if (!L[id] || L[id].via) return; Object.assign(L[id], o, { ts: Date.now() }); return scriviIndice(); }
// il file è cambiato: le pagine con i segni vanno al loro posto nuovo
async function rimetti(id, dove) { const P = await tutte(id), M = Object.entries(dove).filter(([a, b]) => +a !== b).sort((x, y) => (x[1] > +x[0] ? 0 : 1) - (y[1] > +y[0] ? 0 : 1) || (x[1] > +x[0] ? y[0] - x[0] : x[0] - y[0])); if (!M.length) return; return fila(async () => { const v = L[id], prima = Object.assign({}, v.pag), nuove = {}; for (const [a, b] of M) { nuove[b] = P[a]; aperte.delete(chiave(id, a)); } for (const [a] of M) delete v.pag[a]; for (const [da, b] of M) { const pg = nuove[b]; aperte.set(chiave(id, b), pg); v.pag[b] = prima[da]; await poni(chiave(id, b), pg); }
    v.ts = Date.now(); for (const [a] of M) if (!nuove[a]) await poni(chiave(id, a), {}); await poni('indice', { v: 1, L }); }); }
async function elimina(id) { const N = numeri(id); L[id] = { via: Date.now(), ts: Date.now() }; for (const n of N) { aperte.delete(chiave(id, n)); await fila(() => poni(chiave(id, n), {})); } await scriviIndice(); avvisa(); }
function segui(n) { let c = 0; for (const v of Object.values(L)) if (v.path && n(v.path) !== v.path) { v.path = n(v.path); v.nome = v.path.split(/[\\/]/).pop(); v.ts = Date.now(); c++; } if (c) scriviIndice(); }
const spazio = () => { const o = Object.entries(L).filter(([, v]) => !v.via).map(([id, v]) => ({ id, nome: v.nome, path: v.path, segni: Object.values(v.pag).reduce((a, x) => a + x[0], 0), b: Object.values(v.pag).reduce((a, x) => a + x[1], 0) })); return { voci: o.sort((a, b) => b.b - a.b), b: o.reduce((a, x) => a + x.b, 0) }; };

/* ---------- partenza: l'indice, poi i tratti rimasti nel registro ---------- */
function parti() { return pronto || (pronto = fila(async () => { L = unisciIndice(indice(await prendi('indice')), L); const R = leggiReg(); for (const x of R) { if (!x || !x.id || !x.testa) continue; if (!L[x.id] && x.v) L[x.id] = voce(x.v); if (!L[x.id] || L[x.id].via) continue; const pg = PE.unisciPagine(await prendi(chiave(x.id, x.n)), Object.assign({}, x.testa, { tr: x.tr })); aperte.set(chiave(x.id, x.n), pg); await scriviPagina(x.id, x.n); } if (R.length) { await poni('indice', { v: 1, L }); scriviReg([]); } avvisa(); })); }
setTimeout(parti, 500);

/* ---------- copia dei dati e telefono: nella copia tutto, nel file del telefono senza i segni tolti ---------- */
let cop = null; const MAXCOP = 6e7;
async function raccogli(copia) { await parti(); await coda; const o = { L: JSON.parse(JSON.stringify(L)), p: {}, img: {} }; let n = 0, fuori = 0; for (const [id, v] of Object.entries(L)) if (!v.via) for (const k of numeri(id)) { const pg = PE.pulisciPagina(await pagina(id, k) || {}); if (!copia) for (const [c, s] of Object.entries(pg.tr)) if (s.via) pg.tr[c] = { t: s.t, n: s.n, via: s.via }; n += PE.peso(pg); if (!copia && n > MAXCOP) { fuori++; continue; } o.p[chiave(id, k)] = pg; for (const s of Object.values(pg.tr)) if (s.t === 'i' && s.s && !o.img[s.s]) { const u = await immagine(s.s); if (u) { o.img[s.s] = { u }; n += u.length; } } } o.fuori = fuori; return o; }
async function accogli(x) { const B = indice(x), P = ogg(x.p); await parti(); return fila(async () => {
  L = unisciIndice(indice(await prendi('indice')), L); const nome = {};
  for (const [id, v] of Object.entries(B)) { if (v.via) { if (!L[id] || (!L[id].via && v.ts >= L[id].ts)) { for (const n of numeri(id)) { aperte.delete(chiave(id, n)); await poni(chiave(id, n), {}); } L[id] = v; } continue; }
    if (L[id] && L[id].via && L[id].ts >= v.ts) continue; const q = !L[id] && v.imp && Object.entries(L).find(([, y]) => !y.via && y.imp === v.imp); nome[id] = q ? q[0] : id;   // lo stesso PDF con un altro codice: un documento solo
    if (!L[nome[id]] || L[nome[id]].via) L[nome[id]] = Object.assign({}, v, { pag: {} }); else if (v.ts > L[nome[id]].ts) L[nome[id]].ts = v.ts; }
  for (const [k, v] of Object.entries(ogg(x.img))) if (/^img-[a-z0-9]{4,40}$/.test(k) && v && IMG.test(v.u || '')) await poni(k, { u: v.u });
  for (const [k, g] of Object.entries(P)) { const m = /^([a-z0-9]{4,28})-(\d{1,5})$/.exec(k); if (!m || !nome[m[1]]) continue; const q = chiave(nome[m[1]], m[2]), u = PE.unisciPagine(PE.unisciPagine(await prendi(q), g), aperte.get(q) || {}); await poni(q, u); aperte.delete(q); L[nome[m[1]]].pag[m[2]] = [PE.vivi(u).length, PE.peso(u)]; }
  await poni('indice', { v: 1, L }); avvisa(); }); }
window.PORTA_EXTRA = (window.PORTA_EXTRA || []).concat([{ prima: async copia => { cop = await raccogli(copia); }, esporta: o => { const c = cop; cop = null; if (!c || !Object.keys(c.L).length) return ''; const f = c.fuori; delete c.fuori; o.penna = c; return f ? 'Una parte dei segni a mano pesa troppo per il telefono: c\'è tutta in «Scarica una copia».' : ''; }, importa: f => { if (f && f.penna && typeof f.penna === 'object') accogli(f.penna); } }]);
// per la sincronizzazione (web/sincrodati.js): l'elenco delle pagine non viaggia, si ricava dalle pagine che ci sono
const sinc = {
  async leggi() { await parti(); await coda; const o = { L: {}, p: {}, img: {} }; for (const [id, v] of Object.entries(L)) { const { pag, ...r } = v; o.L[id] = JSON.parse(JSON.stringify(r)); if (v.via) continue; for (const n of numeri(id)) { const k = chiave(id, n), d = aperte.get(k) || await prendi(k); if (!d || !d.tr) continue; const pg = PE.pulisciPagina(d); o.p[k] = pg; for (const s of Object.values(pg.tr)) if (s.t === 'i' && s.s && !o.img[s.s]) { const u = await immagine(s.s); if (u) o.img[s.s] = { u }; } } } return o; },
  metti: D => fila(async () => {
    for (const [[q, id], v0] of D) if (q === 'L' && /^[a-z0-9]{4,28}$/.test(id)) { const v = voce(v0 === undefined ? { via: Date.now() } : v0), p = L[id]; if (v.via) { for (const n of numeri(id)) { aperte.delete(chiave(id, n)); await poni(chiave(id, n), {}); } L[id] = v; continue; } L[id] = Object.assign(v, { pag: p && !p.via ? p.pag : {} }, p && /[\\/]/.test(p.path || '') ? { path: p.path } : {}); }
    for (const [[q, k], v] of D) if (q === 'img' && /^img-[a-z0-9]{4,40}$/.test(k) && v && IMG.test(v.u || '')) await poni(k, { u: v.u });
    for (const [[q, k], g] of D) { const m = q === 'p' && /^([a-z0-9]{4,28})-(\d{1,5})$/.exec(k); if (!m || !L[m[1]] || L[m[1]].via) continue; if (g === undefined) { aperte.delete(k); await poni(k, {}); delete L[m[1]].pag[m[2]]; continue; } const u = PE.unisciPagine(PE.unisciPagine(await prendi(k), g), aperte.get(k) || {}); await poni(k, u); aperte.delete(k); L[m[1]].pag[m[2]] = [PE.vivi(u).length, PE.peso(u)]; }
    await poni('indice', { v: 1, L }); avvisa(); })
};
window.PENNADATI = { sinc, mettiImmagine, immagine, raccogli, accogli, parti, perFile, nuovo, cambia, pagina, nuovaPagina, numeri, tutte, salva, rimetti, elimina, segui, spazio, voce: id => (L[id] && !L[id].via ? L[id] : null), voci: () => Object.entries(L).filter(([, v]) => !v.via), ferme: async () => { await coda; await coda; await coda; } };
})();
