/* La mappa di un mondo che ha un paesaggio suo (web/gioco/mondi.js, «paesaggio»): nel Profilo intera, nella Home in piccolo.
   Vale per tutti: il deserto oggi, gli altri domani. La montagna non passa da qui: sta sopra la mappa del percorso.
   - Lo stesso interruttore «Semplice / Completa» della mappa (web/mappaui.js). Semplice: una linea con le stesse tappe.
   - Un tratto alla volta, mai uno scorrimento in più: «Tratto prima», «Tratto dopo». Si apre dove sei arrivato.
   - Due misure del disegno: sotto i 600 punti di larghezza quello stretto.
   - Un tocco (o Invio) apre la scheda accanto; l'elenco in fondo dice le stesse cose in parole.
   Solo con il gioco acceso; a gioco spento non c'è niente. Disegna soltanto: i dati li legge il mondo. */
(function () {
  'use strict';
  const G = window.GIOCO, MD = window.GIOCO_MONDI, MU = window.MAPPAUI;
  if (!G || !MD || !MU) return;
  const $ = id => document.getElementById(id);
  const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
  const SOGLIA = 600;
  let sel = '', tratto = null, pistaVista = '', occhio = null, largoOra = null;
  const mondo = () => { const w = G.acceso() && MD.delModo(MD.modo()); return w && w.paesaggio ? w : null; };
  const figura = () => { const P = window.GIOCO_PERSONAGGI; return P && P.svg ? P.svg(G.stato().pers, 'cammina') : ''; };
  const quieta = () => !!(window.GIOCO_SCENE && window.GIOCO_SCENE.quieto && window.GIOCO_SCENE.quieto());
  const vedi = el => !!el && !el.closest('[hidden]');

  function posto(id) {
    let box = $(id); if (box) return box;
    if (id === 'pfMondo') { const dopo = $('pf-mappa'); if (!dopo) return null; const s = document.createElement('section'); s.className = 'band'; s.id = 'pf-mondo'; s.innerHTML = `<div class="wrap"><h2>${H(T('Il tuo percorso'))}</h2><div id="pfMondo" class="gi mw"></div></div>`; dopo.after(s); }
    else { const h = $('hMappa'); if (!h) return null; const b = document.createElement('div'); b.id = id; b.className = 'gi mw'; h.after(b); }
    return $(id);
  }
  function togli() { const s = $('pf-mondo'), h = $('hMondo'); if (s) s.remove(); if (h) h.remove(); if (occhio) { occhio.disconnect(); occhio = null; } }

  function carta(P, Q, largo) {
    const n = P.tratti(Q, largo); tratto = Math.max(0, Math.min(n - 1, tratto == null ? P.dove(Q, largo) : tratto));
    const W = mondo();
    return P.disegna(Q, { largo, tratto, ora: W.momento().ora, figura: figura(), scelta: sel, quieta: quieta(), campo: !!window.GIOCO_CAMPO_UI });
  }
  function render() {
    const W = mondo(); if (!W) { togli(); return; }
    const box = posto('pfMondo'); if (!box || !vedi(box)) return;
    const P = W.paesaggio, Q = P.dati(), piste = P.piste(Q), on = (piste.find(p => p.on) || {}).k || '';
    if (on !== pistaVista) { pistaVista = on; tratto = null; sel = ''; }
    const largo = largoOra = (box.clientWidth || 800) >= SOGLIA, linea = MU.stile() === 'linea', n = P.tratti(Q, largo);
    const aperto = box.querySelector('.mw-elenco'), era = aperto && aperto.open;
    box.dataset.mondo = W.id;
    box.innerHTML = `<div class="mp-bar row">${MU.interruttore()}</div>`
      + (piste.length < 2 ? '' : !largo || piste.length > 3 ? `<label class="mw-scelta small">${H(T('Quale pista'))} <select data-mwpista>${piste.map(p => `<option value="${H(p.k)}"${p.on ? ' selected' : ''}>${H(p.n)}</option>`).join('')}</select></label>`
        : `<div class="mw-piste" role="group" aria-label="${H(T('Quale pista'))}">${piste.map(p => `<button type="button" data-mwpista="${H(p.k)}" aria-pressed="${p.on}">${H(p.n)}</button>`).join('')}</div>`)
      + `<div class="mp-corpo"><div class="mp-carta mw-carta">${linea ? P.linea(Q) : carta(P, Q, largo)}</div><div class="mp-lato">`
      + (!linea && n > 1 ? `<div class="row mp-passi"><button type="button" class="btn sm" data-mwtratto="-1"${tratto > 0 ? '' : ' disabled'}>${H(T('Tratto prima'))}</button><button type="button" class="btn sm" data-mwtratto="1"${tratto < n - 1 ? '' : ' disabled'}>${H(T('Tratto dopo'))}</button></div>` : '')
      + `<div class="mw-scheda card" role="region" aria-live="polite">${P.scheda(Q, sel)}</div></div></div>`
      + `<details class="mp-elenco mw-elenco"${era ? ' open' : ''}><summary class="small">${H(T(P.nomeElenco))}</summary>${P.elenco(Q)}</details>`;
    if (!occhio && window.ResizeObserver) { occhio = new window.ResizeObserver(() => { const b = $('pfMondo'); if (b && b.clientWidth && (b.clientWidth >= SOGLIA) !== largoOra) { tratto = null; render(); } }); occhio.observe(box); }
  }
  // Home: lo stesso disegno in piccolo, senza parole; porta al Profilo
  function home() {
    const W = mondo(); if (!W) { togli(); return; }
    const box = posto('hMondo'); if (!box) return;
    const P = W.paesaggio, Q = P.dati(), c = (P.piste(Q).find(p => p.on) || {}).n || '';
    box.dataset.mondo = W.id;
    const largo = (box.clientWidth || 800) >= SOGLIA, fig = MU.stile() === 'linea' ? P.linea(Q, true) : P.disegna(Q, { largo, piccolo: true, tratto: P.dove(Q, largo, true), ora: W.momento().ora, figura: figura(), quieta: quieta() });
    box.innerHTML = (MU.stile() === 'linea' ? fig : `<a class="mp-home mw-home" href="#profilo" aria-label="${H(T('Il tuo percorso') + (c ? ': ' + c : ''))}">${fig}<span class="small mut">${H(c)}</span></a>`) + MU.interruttore();
  }
  function tutto() {
    if (!document.defaultView) return;
    const h = location.hash || '#home';
    if (!mondo()) { togli(); return; }
    if (/^#home/.test(h)) home(); else if (/^#profilo/.test(h)) { posto('pfMondo'); render(); }
  }
  function scegli(k) {
    const box = $('pfMondo'), W = mondo(); if (!box || !W) { location.hash = '#profilo'; return; }
    sel = k; const Q = W.paesaggio.dati(), s = box.querySelector('.mw-scheda');
    box.querySelectorAll('.de-tocco.sel, .mw-sel').forEach(x => x.classList.remove('sel', 'mw-sel'));
    box.querySelectorAll('[data-mwsel]').forEach(x => { if (x.dataset.mwsel === k) x.classList.add(x.closest('svg') ? 'sel' : 'mw-sel'); });
    if (s) { s.innerHTML = W.paesaggio.scheda(Q, k); const r = s.getBoundingClientRect(); if (r.top > window.innerHeight - 60 && s.scrollIntoView) s.scrollIntoView({ block: 'nearest' }); }
  }
  document.addEventListener('click', e => {
    const t = e.target.closest ? e.target : null; if (!t) return;
    if (t.closest('[data-mps]') && mondo()) { const dove = t.closest('#hMondo') ? '#hMondo' : '#pfMondo', k = t.closest('[data-mps]').dataset.mps; setTimeout(() => { tutto(); const b = document.querySelector(`${dove} [data-mps="${k}"]`); if (b) b.focus({ preventScroll: true }); }, 0); return; }
    const s = t.closest('[data-mwsel]'); if (s) { scegli(s.dataset.mwsel); return; }
    const p = t.closest('button[data-mwpista]'); if (p) { const k = p.dataset.mwpista; mondo().paesaggio.scegli(k); render(); const b = [...document.querySelectorAll('[data-mwpista]')].find(x => x.dataset.mwpista === k); if (b) b.focus({ preventScroll: true }); return; }
    const v = t.closest('[data-mwtratto]'); if (v) { const d = v.dataset.mwtratto; tratto += +d; sel = ''; render(); const b = document.querySelector(`[data-mwtratto="${d}"]:not([disabled])`) || document.querySelector('[data-mwtratto]:not([disabled])'); if (b) b.focus({ preventScroll: true }); }
    if (t.closest('[data-gdora]') && /^dubbio:/.test(sel)) { sel = ''; setTimeout(render, 0); }
  });
  document.addEventListener('change', e => { const t = e.target; if (!t.matches || !t.matches('select[data-mwpista]') || !mondo()) return; mondo().paesaggio.scegli(t.value); render(); const b = document.querySelector('select[data-mwpista]'); if (b) b.focus({ preventScroll: true }); });
  document.addEventListener('keydown', e => { const g = e.target.closest && e.target.closest('.mw g[data-mwsel]'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); scegli(g.dataset.mwsel); } });
  let attesa = 0; const presto = () => { if (!attesa) attesa = setTimeout(() => { attesa = 0; tutto(); }, 30); };
  function avvia() { for (const ev of ['hashchange', 'memoria-gioco', 'piano-update', 'memoria-dubbi']) window.addEventListener(ev, presto); tutto(); }
  window.GIOCO_MAPPA_MONDO = { avvia, tutto, render, scegli, tratto: () => tratto };
})();
