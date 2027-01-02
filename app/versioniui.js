/* Versioni dei lavori nella pagina (logica in web/versioni.js). Un pulsante data-versioni="<codice del lavoro>" ovunque.
   Si salva a ogni pausa di scrittura e prima di ogni modifica dell'IA: VERSIONIUI.conIA(codice, fai).
   Stanno sul dispositivo: sul computer nella cartella dei dati (db/versioni), altrove nella memoria dell'app. Entrano nella copia dei dati. */
(() => {
const PI = window.PIANO, VE = window.VERSIONI, LAB = window.LAB; if (!PI || !VE || !LAB) return;
const H = LAB.H, T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t), api = () => (window.NS && window.NS.api && !(window.NS_INFO && window.NS_INFO.isExample) ? window.NS.api : null);
/* ---------- dove stanno: un documento per lavoro, più l'indice con lo spazio ---------- */
const nomeDoc = id => { let h = 5381, g = 52711; for (const c of id) { h = (h * 33 ^ c.charCodeAt(0)) >>> 0; g = (g * 31 + c.charCodeAt(0)) >>> 0; } return id.slice(0, 2) + '-' + h.toString(36) + g.toString(36); };
let dbp = null; const mem = new Map();
const base = () => dbp || (dbp = new Promise(ok => { if (!window.indexedDB) return ok(null); const r = window.indexedDB.open('memoria-versioni', 1); r.onupgradeneeded = () => r.result.createObjectStore('d'); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); }));
async function prendi(k) { const a = api(); if (a) { const r = await a('db/get', { path: 'versioni/' + k }); return r.exists ? r.data : null; } const b = await base(); if (!b) return mem.get(k) || null; return new Promise(ok => { const q = b.transaction('d').objectStore('d').get(k); q.onsuccess = () => ok(q.result || null); q.onerror = () => ok(null); }); }
async function poni(k, v) { const a = api(); if (a) return a('db/set', { path: 'versioni/' + k, data: v }); const b = await base(); if (!b) return mem.set(k, v); return new Promise((ok, no) => { const q = b.transaction('d', 'readwrite'); q.objectStore('d').put(v, k); q.oncomplete = ok; q.onerror = () => no(q.error); }); }
let ind = null; const indice = async () => ind || (ind = Object.assign({ v: {} }, await prendi('indice').catch(() => null))), ha = id => !!(ind && ind.v[id]);
// una scrittura alla volta: nessuna versione si perde perché due arrivano insieme
let coda = Promise.resolve(); const fila = f => { const r = coda.then(f, f); coda = r.catch(() => {}); return r; };
const leggi = async id => { const d = await prendi(nomeDoc(id)); return { id, L: d && d.id === id && Array.isArray(d.L) ? d.L : [] }; };
async function metti(id, V) { const I = await indice(), { L } = await leggi(id); let N = L; for (const v of V) N = VE.aggiungi(N, v); if (N === L) return; await poni(nomeDoc(id), { id, L: N }); I.v[id] = { b: VE.peso(N), t: N[N.length - 1].t }; await poni('indice', I); }

/* ---------- quando si salva ---------- */
let noti = null, toccato = false, tm = null;
const fotografa = () => { const m = new Map(); for (const id of VE.tutti(PI.st)) m.set(id, VE.foto(PI.st, id)); return m; };
function partenza() { if (!noti) noti = fotografa(); }
let ultimoT = 0; const adesso = () => (ultimoT = Math.max(Date.now(), ultimoT + 1));
// la pausa: dei lavori cambiati si tiene com'erano (se non c'è già) e come sono
const pausa = da => fila(async () => { partenza(); toccato = false; const M = fotografa(); for (const [id, s] of M) { const p = noti.get(id); if (p === s) continue; const V = []; if (p) V.push({ t: adesso(), da: 'io', s: p }); V.push({ t: adesso(), da: da || 'io', s }); await metti(id, V); noti.set(id, s); } for (const id of [...noti.keys()]) if (!M.has(id)) noti.delete(id); }).catch(e => { console.warn('versioni', e); });
async function conIA(id, f) { await pausa(); partenza(); const p = noti.get(id); if (p) await fila(() => metti(id, [{ t: adesso(), da: 'io', s: p }])); const r = await f(); await pausa('ia'); return r; }
const tocca = () => { toccato = true; clearTimeout(tm); tm = setTimeout(() => { if (toccato) pausa(); }, 12000); };
for (const e of ['input', 'change', 'click', 'drop']) document.addEventListener(e, ev => { if (ev.isTrusted) tocca(); }, { capture: true, passive: true });
document.addEventListener('visibilitychange', () => { if (document.hidden && toccato) pausa(); });
setTimeout(partenza, 800); setTimeout(() => indice().then(impostazioni).catch(() => {}), 1200);

/* ---------- la finestra ---------- */
let W = null, qui = '', quale = -1, messo = false;
const nome = id => { const x = window.MIEIUI && window.MIEIUI.trova(id); if (x) return x.n; const l = /^lv:/.test(id) && PI.lavori.di(id.slice(3)); return l ? l.n : T('Lavoro'); };
const quando = t => { const d = new Date(t); return d.toLocaleDateString(document.documentElement.lang || 'it', { day: 'numeric', month: 'long', year: 'numeric' }) + ', ' + d.toLocaleTimeString(document.documentElement.lang || 'it', { hour: '2-digit', minute: '2-digit' }); };
const DA = { io: 'fatta da me', ia: 'con l\'IA', torna: 'tornata da una versione' };
function chiudi() { if (!W) return; const p = W._prima; W.remove(); W = null; document.removeEventListener('keydown', tasti, true); if (messo) rinfresca(qui); messo = false; if (p && p.isConnected && p.focus) p.focus({ preventScroll: true }); }
const tasti = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); chiudi(); } else if (e.key === 'Tab' && W) { const L = [...W.querySelectorAll('button,[tabindex="0"]')], i = L.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === L.length - 1 || i < 0) { e.preventDefault(); L[e.shiftKey ? L.length - 1 : 0].focus(); } } };
async function apri(id) {
  if (/^(pn|am):/.test(id) && window.PENNAUI) return window.PENNAUI.versioni(id.slice(3));
  if (id === 'nt:?') id = 'nt:' + (window.GUIDA ? window.GUIDA.vw.path() : ''); chiudi(); await pausa(); qui = id; quale = -1;
  W = document.createElement('div'); W.className = 'chd vrs'; W._prima = document.activeElement; W.setAttribute('role', 'dialog'); W.setAttribute('aria-modal', 'true'); W.setAttribute('aria-labelledby', 'vrT'); document.body.appendChild(W); document.addEventListener('keydown', tasti, true);
  W.addEventListener('click', async e => {
    if (e.target === W) return chiudi(); const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.vrx) return chiudi(); if (d.vrv) { quale = +d.vrv; return disegna(); } if (d.vrt || d.vra) { const { L } = await leggi(qui), v = d.vra ? L[L.length - 2] : L.find(x => x.t === quale); if (v) { await torna(qui, v.s); messo = true; quale = -1; await disegna(d.vra ? 'Annullato: il lavoro è com\'era prima.' : 'Fatto. Se cambi idea, «Annulla» rimette com\'era.', !d.vra); } }
  });
  await disegna(); const f = W.querySelector('button'); if (f) f.focus();
}
// tornare a una versione è una modifica come le altre: prima si salva com'è adesso, quindi si può annullare
async function torna(id, s) { await pausa(); partenza(); const p = noti.get(id); if (p) await fila(() => metti(id, [{ t: adesso(), da: 'io', s: p }])); const ok = VE.rimetti(PI.st, id, s, Date.now()); if (!ok) return false; PI.save(); await pausa('torna'); return true; }
async function disegna(msg, annulla) {
  const { L } = await leggi(qui); if (!W) return; const ora = VE.foto(PI.st, qui), R = [...L].reverse(), v = L.find(x => x.t === quale), fuoco = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.vrv;
  const C = v ? VE.confronta(VE.parole(ora), VE.parole(v.s)) : null;
  W.innerHTML = `<div class="chd-c"><h2 id="vrT">${H(T('Versioni'))} <span translate="no">«${H(nome(qui))}»</span></h2><p class="small" role="status">${H(T(msg || ''))}${annulla ? ` <button type="button" class="btn sm" data-vra="1">${H(T('Annulla'))}</button>` : ''}</p>
    ${R.length ? `<div class="vrg"><ul class="vrl">${R.map(x => `<li><button type="button" class="btn sm" data-vrv="${x.t}" aria-pressed="${x.t === quale}"><b>${H(quando(x.t))}</b><small>${H(T(DA[x.da] || DA.io))}${x.s === ora ? ' · ' + H(T('è quella di adesso')) : ''}</small></button></li>`).join('')}</ul>
    <div class="vrc" tabindex="0" aria-label="${H(T('Confronto'))}">${C ? (v.s === ora ? `<p class="mut">${H(T('È uguale a com\'è adesso.'))}</p>` : `<p class="small"><span class="meno">${H(T('com\'è adesso'))}</span> <span class="piu">${H(T('in questa versione'))}</span></p>${righe(C)}`) : `<p class="mut">${H(T('Scegli una versione per vedere che cosa cambia.'))}</p>`}</div></div>` : `<p>${H(T('Ancora nessuna: si salvano da sole quando modifichi il lavoro e fai una pausa.'))}</p>`}
    <p class="small mut">${H(T('Restano tutte le ultime, poi una al giorno, poi una a settimana. I tuoi file di studio non c\'entrano.'))}</p>
    <div class="row chd-b"><button type="button" class="btn" data-vrx="1">${H(T('Chiudi'))}</button>${v && v.s !== ora ? `<button type="button" class="btn pri" data-vrt="1">${H(T('Torna a questa'))}</button>` : ''}</div></div>`;
  if (fuoco) { const b = W.querySelector(`[data-vrv="${fuoco}"]`); if (b) b.focus(); }
}
// le righe uguali lontane dai cambi si accorciano
function righe(C) { const vic = C.map((_, i) => C.slice(Math.max(0, i - 2), i + 3).some(x => x[0] !== ' ')); let o = '', salto = false; C.forEach(([s, t], i) => { if (!vic[i]) { if (!salto) o += '<p class="mut">…</p>'; salto = true; return; } salto = false; o += `<p translate="no" class="${s === '-' ? 'meno' : s === '+' ? 'piu' : ''}"><i class="occsr">${s === '-' ? H(T('solo adesso')) + ': ' : s === '+' ? H(T('solo nella versione')) + ': ' : ''}</i>${H(t) || '&nbsp;'}</p>`; }); return o; }
// dopo un ritorno la pagina aperta mostra il lavoro com'è diventato
function rinfresca(id) {
  const t = id.slice(0, 2), k = id.slice(3); document.querySelectorAll('.mle').forEach(f => f.remove()); PI.applica(() => {}); if (window.MIEIUI) window.MIEIUI.ridisegna();
  if (t === 'lz' && window.LEZIONEUI && !document.getElementById('v-spiega')?.hidden) window.LEZIONEUI.modifica(k); else if (t === 'nt' && window.GUIDA && window.GUIDA.vw.aperto()) window.GUIDA.viewFile(k); else window.dispatchEvent(new HashChangeEvent('hashchange'));
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-versioni]'); if (b) { e.preventDefault(); const f = b.closest('.mle'); if (f) f.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); apri(b.dataset.versioni); } });

/* ---------- spazio ---------- */
const peso = async () => Object.values((await indice()).v).reduce((n, x) => n + (+x.b || 0), 0), mb = n => (n < 1e5 ? Math.ceil(n / 1e3) + ' KB' : (n / 1e6).toFixed(1).replace('.', ',') + ' MB');
const svuota = () => fila(async () => { const I = await indice(); for (const id of Object.keys(I.v)) await poni(nomeDoc(id), {}); ind = { v: {} }; await poni('indice', ind); noti = fotografa(); impostazioni(); });
async function impostazioni() { const b = document.getElementById('impVersioni'); if (!b) return; const n = Object.keys((await indice()).v).length; b.innerHTML = `<h3>${H(T('Versioni dei lavori'))}</h3><p class="small">${H(T('I lavori che scrivi qui ricordano com\'erano: a ogni pausa e prima di ogni modifica dell\'IA. I tuoi file di studio non c\'entrano.'))}</p><p><b>${mb(await peso())}</b> <span class="small mut">· ${n} ${H(T(n === 1 ? 'lavoro' : 'lavori'))}</span></p>${n ? `<div class="row"><button type="button" class="btn" data-vrsvuota="1">${H(T('Svuota le versioni'))}</button></div>` : ''}`; }
document.addEventListener('click', async e => { if (!e.target.closest || !e.target.closest('[data-vrsvuota]')) return; if (await window.CHIEDI({ titolo: 'Svuotare le versioni?', testo: 'I lavori restano come sono adesso. Non si potrà più tornare a com\'erano prima.', si: 'Svuota', pericolo: 1 })) svuota(); });
window.addEventListener('hashchange', () => { if (/^#impostazioni/.test(location.hash)) impostazioni(); });

/* ---------- copia dei dati: dentro la copia sì, nel file del telefono no (peserebbe troppo) ---------- */
let cop = null; const prepara = async () => { const I = await indice(), o = {}; let n = 0; for (const id of Object.keys(I.v)) { const d = await leggi(id); n += VE.peso(d.L); if (n > 2e7) break; o[id] = d.L; } cop = o; };
window.PORTA_EXTRA = (window.PORTA_EXTRA || []).concat([{ prima: async copia => { if (copia) await prepara(); }, esporta: (o, copia) => { if (copia && cop && Object.keys(cop).length) o.versioni = cop; return ''; }, importa: f => { const v = f && f.versioni; if (!v || typeof v !== 'object') return; fila(async () => { const I = await indice(); for (const [id, L] of Object.entries(v).slice(0, 5000)) { if (!/^[a-z]{2}:/.test(id) || id.length > 700 || !Array.isArray(L)) continue; const N = VE.unisci((await leggi(id)).L, L, Date.now()); if (N.length) { await poni(nomeDoc(id), { id, L: N }); I.v[id] = { b: VE.peso(N), t: N[N.length - 1].t }; } } await poni('indice', I); impostazioni(); }); } }]);
window.VERSIONIUI = { apri, pausa, conIA, torna, leggi, ha, peso, svuota, prepara };
})();
