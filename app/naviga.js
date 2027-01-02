/* Avanti, indietro e «Ricarica la pagina» (docs/STRUTTURA.md, «Avanti e indietro»). Si carica prima di web/lab.js.
   - Usa la cronologia vera del browser: ogni pagina ha un numero in history.state (nv), niente seconda lista.
   - Per ogni pagina si ricorda com'era (scorrimento, filtri, ricerche, riquadri aperti, giorno del Piano): sta in sessionStorage,
     quindi vale anche dopo una ricarica. Una pagina può aggiungere il suo stato con NAVIGA.registra(nome, { leggi, metti }).
   - Una finestra o un pannello aperto è un passo della cronologia (fin: 1): indietro lo chiude e resta la pagina.
   - Con testo non salvato, una sessione o una simulazione in corso chiede prima (DUEMODI.inCorso).
   - Ricarica: salva ciò che è in attesa, controlla che il programma risponda, poi rilegge tutto. Se non riesce non tocca niente. */
(() => {
const $ = i => document.getElementById(i), H0 = window.history, KEY = 'memoria.naviga';
const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
const mac = /Mac|iPhone|iPad/.test(navigator.platform || '');
let S = { pos: 0, max: 0, foto: {} };
try { const x = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (x && x.foto && +x.max >= 0) S = x; } catch (e) { /* si riparte */ }
const tieni = () => { try { sessionStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* memoria piena: vale finché la pagina è aperta */ } };
const st = () => H0.state || {};
// chi cambia solo l'indirizzo (web/dati.js, web/lab.js) non perde il numero della pagina
const RS = H0.replaceState.bind(H0);
H0.replaceState = (s, t, u) => RS(Object.assign({}, s, { nv: S.pos }, st().fin ? { fin: 1 } : {}), t, u);
if (typeof st().nv === 'number') S.pos = Math.min(st().nv, S.max); else S = { pos: 0, max: 0, foto: {} };
H0.replaceState(null, '');
try { H0.scrollRestoration = 'manual'; } catch (e) { /* ci pensa il browser */ }

/* ---------- com'era la pagina ---------- */
const extra = {};
let y = 0, casa = location.hash, fermo = 0;
const vista = () => document.querySelector('.view:not([hidden])');
const FILTRI = 'input[type=search], .erfil select, [data-sto], [data-filtro], #cEx';
const firma = (e, v) => (e.id ? '#' + e.id : 'n' + [...v.querySelectorAll(FILTRI)].indexOf(e));
const titolo = d => ((d.querySelector('summary') || {}).textContent || '').trim().slice(0, 60);
function scatta() {
  const v = vista(); if (!v) return;
  const o = { h: casa, y, campi: {}, det: [], extra: {} };
  v.querySelectorAll(FILTRI).forEach(e => { if (e.value) o.campi[firma(e, v)] = e.value; });
  v.querySelectorAll('details').forEach(d => { if (d.open) o.det.push(titolo(d)); });
  for (const [k, x] of Object.entries(extra)) try { const z = x.leggi(v.id); if (z != null) o.extra[k] = z; } catch (e) { /* quella parte non si ricorda */ }
  S.foto[S.pos] = o; for (const k of Object.keys(S.foto)) if (+k > S.max || +k < S.pos - 60) delete S.foto[k];
}
function rimetti(o, attesa) {
  if (!o || o.h !== location.hash) return;
  const v = vista(); if (!v) return;
  for (const [k, z] of Object.entries(o.extra || {})) if (extra[k]) try { extra[k].metti(z, v.id); } catch (e) { /* resta com'è */ }
  const F = () => { const L = [...v.querySelectorAll(FILTRI)]; for (const e of L) { const z = (o.campi || {})[firma(e, v)] || ''; if (e.value !== z && (z || e.type === 'search')) { e.value = z; if (e.value === z) for (const t of ['input', 'change']) e.dispatchEvent(new Event(t, { bubbles: true })); } } };
  const D = () => v.querySelectorAll('details').forEach(d => { if ((o.det || []).includes(titolo(d))) d.open = true; });
  F(); D();
  // il contenuto può arrivare un momento dopo: si riprova finché la pagina è abbastanza lunga, e ci si ferma appena scorri tu
  const fine = Date.now() + (attesa || 700), giro = ++fermo;
  const passo = () => { if (giro !== fermo || o.h !== location.hash) return; D(); window.scrollTo(0, o.y); if (Math.abs(window.scrollY - o.y) > 2 && Date.now() < fine) setTimeout(passo, 60); };
  requestAnimationFrame(() => requestAnimationFrame(passo));
}
for (const t of ['wheel', 'touchstart', 'keydown', 'mousedown']) window.addEventListener(t, () => { fermo++; }, { capture: true, passive: true });
window.addEventListener('scroll', () => { if (location.hash === casa) y = window.scrollY; }, { passive: true });

/* ---------- finestre e pannelli ---------- */
const visibile = e => !e.hidden && !e.closest('[hidden]') && (!e.checkVisibility || e.checkVisibility());
const finestre = () => [...document.querySelectorAll('[role=dialog], #viewer, #chatPanel, #pannAlb')].filter(e => visibile(e) && !e.closest('[data-fissa]') && !e.matches('.view *'));
function chiudi(e) {
  const f = e.contains(document.activeElement) ? document.activeElement : e.querySelector('button, input, a, [tabindex]') || e;
  f.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
  if (e.isConnected && visibile(e)) { const b = [...e.querySelectorAll('button')].find(b => /^(chiudi|annulla|più tardi|×|✕)/i.test((b.dataset.it || b.getAttribute('aria-label') || b.textContent).trim()) || b.dataset.vw === 'close' || b.hasAttribute('data-chiudi')); if (b) b.click(); }
}
let muto = 0, t0 = 0;
function guarda() {
  clearTimeout(t0); t0 = setTimeout(() => {
    const n = finestre().length;
    if (n && !st().fin) { scatta(); S.pos++; S.max = S.pos; H0.pushState({ nv: S.pos, fin: 1 }, ''); S.foto[S.pos] = S.foto[S.pos - 1]; tieni(); mostra(); }
    else if (!n && st().fin && !muto) { muto++; H0.back(); }
  }, 70);
}
for (const t of ['click', 'keyup', 'focusin']) document.addEventListener(t, guarda, true);

/* ---------- la cronologia ---------- */
const CHIEDI = () => { const p = window.DUEMODI && window.DUEMODI.inCorso ? window.DUEMODI.inCorso({ passaggio: 1 }) : ''; return !p || window.confirm(p + ' ' + T('Se cambi pagina ora potresti perderlo. Continuo?')); };
let salta = 0, torna = 0;
window.addEventListener('popstate', e => {
  const s = e.state || {}; if (typeof s.nv !== 'number') return;   // un indirizzo nuovo: ci pensa hashchange
  const da = S.pos, verso = s.nv - da, cambia = location.hash !== casa;
  if (salta) { salta--; S.pos = s.nv; mostra(); return; }
  if (muto) { muto = 0; S.pos = s.nv; S.max = s.nv; tieni(); mostra(); return; }
  const F = finestre();
  if (F.length && verso < 0) {   // indietro chiude la finestra più in alto
    chiudi(F[F.length - 1]); S.pos = s.nv;
    if (cambia) { torna = 1; salta = 1; H0.go(-verso); return; }
    S.max = s.nv; tieni(); mostra(); guarda(); return;
  }
  if (cambia && verso && !CHIEDI()) { torna = 1; salta = 1; H0.go(-verso); return; }
  if (!cambia && s.fin && verso) { S.pos = s.nv; mostra(); if (verso > 0 && s.nv >= S.max) { muto = 1; H0.back(); } else H0.go(verso > 0 ? 1 : -1); return; }   // un passo di una finestra già chiusa
  scattaSe(); S.pos = s.nv; tieni(); mostra();
}, true);
const scattaSe = () => { if (location.hash !== casa) scatta(); };
window.addEventListener('hashchange', e => {
  if (torna) { torna--; if (location.hash !== casa) torna++; e.stopImmediatePropagation(); return; }
  if (location.hash === casa) return;
  if (typeof st().nv === 'number' && st().nv === S.pos && S.foto[S.pos] && S.foto[S.pos].h === location.hash) {   // tornati a una pagina già vista
    casa = location.hash; const o = S.foto[S.pos]; y = o.y; setTimeout(() => rimetti(o), 0); return;
  }
  if (typeof st().nv === 'number') { casa = location.hash; y = 0; return; }   // solo l'indirizzo è cambiato
  scatta(); S.pos++; S.max = S.pos; delete S.foto[S.pos]; casa = location.hash; y = 0; H0.replaceState(null, ''); tieni(); mostra();
}, true);

/* ---------- i tre pulsanti ---------- */
const ic = d => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IND = '<path d="M19 12H5M11 6l-6 6 6 6"/>', AVA = '<path d="M5 12h14M13 6l6 6-6 6"/>', RIC = '<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 3v4.5h-4.5"/>';
const tasti = { ind: mac ? '⌘[' : 'Alt+←', ava: mac ? '⌘]' : 'Alt+→', ric: mac ? '⌘R' : 'Ctrl+R' };
const box = document.createElement('div'); box.id = 'navB'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', T('Avanti e indietro'));
box.innerHTML = [['navInd', 'Indietro', IND, 'ind'], ['navAva', 'Avanti', AVA, 'ava'], ['navRic', 'Ricarica la pagina', RIC, 'ric']].map(([id, t, d, k]) => `<button type="button" id="${id}" class="rv" title="${T(t)} (${tasti[k]})" aria-label="${T(t)}">${ic(d)}</button>`).join('');
function mostra() { const a = box.querySelector('#navInd'), b = box.querySelector('#navAva'); a.disabled = S.pos <= 0; b.disabled = S.pos >= S.max; }
let ultimo = 0;
const unaVolta = () => { const o = Date.now(); if (o - ultimo < 250) return false; ultimo = o; return true; };
const indietro = () => { if (S.pos > 0 && unaVolta()) H0.back(); };
const avanti = () => { if (S.pos < S.max && unaVolta()) H0.forward(); };
box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'navInd') indietro(); else if (b.id === 'navAva') avanti(); else ricarica(); });
function avviso(t) {
  let m = $('navMsg'); if (!m) { m = document.createElement('div'); m.id = 'navMsg'; m.setAttribute('role', 'alert'); document.body.appendChild(m); m.addEventListener('click', () => { m.hidden = true; }); }
  m.innerHTML = '<span></span><button type="button" class="btn sm"></button>'; m.firstChild.textContent = t; m.lastChild.textContent = T('Ho capito'); m.hidden = false;
}
let gira = false;
async function ricarica() {
  if (gira) return false;
  const p = window.DUEMODI && window.DUEMODI.inCorso ? window.DUEMODI.inCorso() : '';
  if (p && !window.confirm(p + ' ' + T('Se ricarichi ora, quello che non è salvato si perde. Ricaricare lo stesso?'))) return false;
  gira = true; box.querySelector('#navRic').setAttribute('aria-busy', 'true');
  try {
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();   // un campo che si salva quando esci si salva adesso
    if (window.DATI) await window.DATI.fatto;
    if (window.PIANO && window.PIANO.salvaOra) await window.PIANO.salvaOra();
    if (window.NS && window.NS.api) { const c = new AbortController(), t = setTimeout(() => c.abort(), 6000); const r = await fetch('/versione', { cache: 'no-store', signal: c.signal }); clearTimeout(t); if (!r.ok) throw new Error('non risponde'); }
    scatta(); tieni(); (window.nsRicarica || (() => location.reload()))(); return true;
  } catch (e) { avviso(T('Non riesco a ricaricare: Memoria non risponde. La pagina è rimasta com\'era.')); return false; }
  finally { gira = false; box.querySelector('#navRic').removeAttribute('aria-busy'); }
}

/* ---------- tasti, mouse e trackpad ---------- */
const scrive = () => { const a = document.activeElement; return !!(a && !a.closest('[hidden]') && (a.isContentEditable || (a.matches && a.matches('textarea, input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=range]):not([type=color]), select')))); };
const comando = { indietro, avanti, ricarica };
// dal menu dell'app per computer (desktop/main.js): come i tasti, mai mentre scrivi
const daMenu = k => { if (comando[k] && !scrive()) comando[k](); };
window.addEventListener('keydown', e => {
  const k = e.key, cmd = mac ? e.metaKey && !e.ctrlKey : e.ctrlKey && !e.metaKey;
  const c = cmd && !e.altKey && !e.shiftKey ? { '[': 'indietro', ']': 'avanti', r: 'ricarica', R: 'ricarica' }[mac || /r/i.test(k) ? k : ''] : !mac && e.altKey && !cmd ? { ArrowLeft: 'indietro', ArrowRight: 'avanti' }[k] : '';
  if (!c) return;
  e.preventDefault(); if (!scrive()) comando[c]();
}, true);
// i due tasti laterali del mouse
for (const t of ['mousedown', 'mouseup', 'auxclick']) window.addEventListener(t, e => { if (e.button !== 3 && e.button !== 4) return; e.preventDefault(); if (t === 'mouseup') comando[e.button === 3 ? 'indietro' : 'avanti'](); }, true);
// due dita sul trackpad: nel browser c'è già; nell'app per Mac si riconosce qui
if (window.memoriaApp && mac) {
  let dx = 0, tt = 0, fatto = false;
  window.addEventListener('wheel', e => {
    clearTimeout(tt); tt = setTimeout(() => { dx = 0; fatto = false; }, 160);
    if (fatto || e.ctrlKey || Math.abs(e.deltaX) < Math.abs(e.deltaY) * 2) return;
    for (let p = e.target; p && p.nodeType === 1 && p !== document.body; p = p.parentElement) if (p.scrollWidth > p.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(p).overflowX)) return;   // qui si scorre di lato
    dx += e.deltaX; if (Math.abs(dx) > 260) { fatto = true; comando[dx < 0 ? 'indietro' : 'avanti'](); dx = 0; }
  }, { passive: true });
}

/* ---------- si parte ---------- */
window.NAVIGA = { indietro, avanti, ricarica, daMenu, box, registra: (k, x) => { extra[k] = x; }, stato: () => ({ pos: S.pos, max: S.max }), scatta };
window.addEventListener('pagehide', () => { scatta(); tieni(); });
window.addEventListener('load', () => { mostra(); const o = S.foto[S.pos]; if (o) rimetti(o, 3500); });
mostra();
})();
