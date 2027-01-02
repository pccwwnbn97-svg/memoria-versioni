/* Le cose di questo dispositivo, per la sincronizzazione (docs/STRUTTURA.md): le raccoglie dai loro archivi e ci rimette quelle cambiate.
   SINCRODATI.casa → { leggi, applica, prendi, poni } per web/sincro.js; posto(tipo) → i file su Google; segreto → chiave e codice di qui.
   Non passano mai: file del corso, cartelle e percorsi, chiavi dell'IA, audio delle lezioni, lettere, compagni, campo, gioco, tirocinio. */
(() => {
const PI = window.PIANO, O = window.ORME; if (!PI || !O) return;
const api = () => (window.NS && window.NS.api ? window.NS.api : null), cp = x => JSON.parse(JSON.stringify(x)), eOgg = x => !!x && typeof x === 'object' && !Array.isArray(x);
const FUORI = ['conversazioni', 'penna', 'aula', 'libreria'];

/* ---------- il profilo: corso ed esami, senza le cartelle di questo computer ---------- */
const QUI = new Set(['cartella', 'cartelle', 'percorsoFile', 'path', 'dir', 'cartelleLavori', 'permessiMiei']), LISTE = { superati: x => x.k, attivita: x => x.id };
const senza = v => (Array.isArray(v) ? v.map(senza) : eOgg(v) ? Object.fromEntries(Object.entries(v).filter(([k]) => !QUI.has(k)).map(([k, x]) => [k, senza(x)])) : v);
const codice = x => (eOgg(x) ? x.k || x.id || x.cod || x.n : undefined);
// le cartelle di qui tornano al loro posto nella voce arrivata
function rimetti(n, qui) { if (Array.isArray(n)) return Array.isArray(qui) ? n.map(x => { const c = codice(x), q = c !== undefined && qui.find(y => codice(y) === c); return q ? rimetti(x, q) : x; }) : n; if (!eOgg(n) || !eOgg(qui)) return n; const o = {}; for (const [k, x] of Object.entries(n)) o[k] = rimetti(x, qui[k]); for (const k of Object.keys(qui)) if (QUI.has(k)) o[k] = qui[k]; return o; }
const aMappe = p => { const o = Object.assign({}, p); delete o.corsi; for (const [k, f] of Object.entries(LISTE)) { const m = {}; for (const x of Array.isArray(p[k]) ? p[k] : []) if (f(x)) m[f(x)] = x; o[k] = m; } return o; };
const suTelefono = () => { try { return JSON.parse(localStorage.getItem('memoria.profilo')); } catch (e) { return null; } };
const mio = () => (api() ? (window.NS_INFO && window.NS_INFO.isExample ? null : window.NS_PROFILE) : suTelefono());
let ricarica = false;
async function mettiProfilo(D) {
  const p = cp(mio() || {}), m = aMappe(p); for (const [L, v] of D) { if (L.length === 1) { if (v === undefined) delete m[L[0]]; else m[L[0]] = rimetti(v, m[L[0]]); continue; } const g = m[L[0]] = eOgg(m[L[0]]) ? m[L[0]] : {}; if (v === undefined) delete g[L[1]]; else g[L[1]] = rimetti(v, g[L[1]]); }
  for (const [k, f] of Object.entries(LISTE)) { const prima = (Array.isArray(p[k]) ? p[k] : []).map(f), X = m[k]; m[k] = prima.filter(c => X[c]).concat(Object.keys(X).filter(c => !prima.includes(c)).sort()).map(c => X[c]); }
  if (api()) { const nuovo = window.NS_INFO && window.NS_INFO.isExample, r = await api()('sincro/profilo', { profilo: m }); if (nuovo) { window.NS_INFO.isExample = false; for (const k of Object.keys(window.NS_PROFILE)) delete window.NS_PROFILE[k]; Object.assign(window.NS_PROFILE, r.profilo); ricarica = true; } else PI.nuovoProfilo(r.profilo); }
  else { localStorage.setItem('memoria.profilo', JSON.stringify(m)); ricarica = true; }
}

/* ---------- raccogliere e rimettere ---------- */
const archivi = () => ({ chat: window.CONVERSAZIONI && window.CONVERSAZIONI.sinc, penna: window.PENNADATI && window.PENNADATI.sinc, aula: window.AULADATI && window.AULADATI.sinc, libreria: window.LAB && window.LAB.libreria && window.LAB.libreria.sinc });
async function leggi() { const o = {}; for (const [k, a] of Object.entries(archivi())) if (a) o[k] = await a.leggi(); const p = mio(); if (p) o.profilo = cp(senza(aMappe(p))); return Object.assign({}, cp(PI.st), o); }
async function applica(cambi) {
  const G = {}, st = []; for (const [p, v] of cambi) { const L = p.split(O.SEP); if (L[0] === 'profilo' || L[0] in archivi()) (G[L[0]] = G[L[0]] || []).push([L.slice(1), v === undefined ? undefined : cp(v)]); else st.push([p, v]); }
  // prima il corso: il piano si ripulisce guardando gli esami che ci sono
  if (G.profilo) await mettiProfilo(G.profilo);
  if (st.length) { const y = window.scrollY; PI.applica(s => { for (const [p, v] of st) O.metti(s, p, v === undefined ? undefined : cp(v)); }); if (PI.salvaOra) await PI.salvaOra(); if (window.scrollY !== y) window.scrollTo(0, y); }
  for (const [k, a] of Object.entries(archivi())) if (G[k] && a) await a.metti(G[k]);
}

/* ---------- orme e copie: nella cartella dei dati sul computer, nella memoria dell'app altrove ---------- */
const mem = new Map(); let dbp = null; const base = () => dbp || (dbp = new Promise(ok => { if (!window.indexedDB) return ok(null); const r = window.indexedDB.open('memoria-sincro', 1); r.onupgradeneeded = () => r.result.createObjectStore('d'); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); }));
async function prendi(k) { const a = api(); if (a) { const r = await a('db/get', { path: 'sincro/' + k }); return r.exists && r.data && r.data.x !== undefined ? r.data.x : null; } const b = await base(); if (!b) return mem.has(k) ? cp(mem.get(k)) : null; return new Promise((ok, no) => { const q = b.transaction('d').objectStore('d').get(k); q.onsuccess = () => ok(q.result === undefined ? null : q.result); q.onerror = () => no(q.error); }); }
async function poni(k, v) { const a = api(); if (a) return v == null ? a('sincro/togli', { k }) : a('db/set', { path: 'sincro/' + k, data: { x: v } }); const b = await base(); if (!b) return void (v == null ? mem.delete(k) : mem.set(k, cp(v))); return new Promise((ok, no) => { const q = b.transaction('d', 'readwrite'), s = q.objectStore('d'); if (v == null) s.delete(k); else s.put(v, k); q.oncomplete = () => ok(); q.onerror = q.onabort = () => no(q.error); }); }
// la chiave di qui: sul computer la tiene il server, in un file che legge solo il suo utente (server/google.js)
const segreto = { leggi: async () => (api() ? api()('sincro/chiave', {}) : prendi('chiave')), scrivi: async v => (api() ? api()('sincro/chiave', { metti: v || null }) : poni('chiave', v || null)) };
const serveRicarica = () => { const r = ricarica; ricarica = false; return r; };
window.SINCRODATI = { casa: { leggi, applica, prendi, poni }, segreto, serveRicarica, api, FUORI };
})();
