/* Da dove si comincia (PLAN-7, punto 11; docs/GIOCO.md, 3). Alla prima apertura del gioco, solo nella modalità Studente.
   Il caso si sceglie dai dati veri (GIOCO_STATO.partenza); a chi ha già esami superati si fa una domanda sola, saltabile:
   «Vieni da un'altra montagna?». Poi una scena di due righe al massimo e il biglietto con la domanda della prima lettera.
   Gli oggetti già guadagnati sono nello zaino, senza feste. Mai un «in ritardo». */
(function () {
  'use strict';
  const G = window.GIOCO, GS = window.GIOCO_STATO;
  if (!G || !GS) return;
  const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
  const studente = () => !window.LAB || !window.LAB.mode || window.LAB.mode === 'studente';
  const SCENE = {
    prato: ['Nel prato, al buio.'],
    meta: ['Ti svegli a metà strada. Non ricordi di aver dormito.', 'Sotto di te ci sono delle luci. Le conti. Sono tue.'],
    poco: ['La cima è vicina.', 'Da qui si vede quasi tutta la strada.'],
    ritorno: ['La montagna si riaccende piano.', 'Nello zaino c\'è una corda.'],
    altra: ['Vieni da un\'altra montagna.', 'Le luci che hai portato restano accese.'],
    magistrale: ['Una montagna nuova.', 'Quella di prima è accesa, laggiù.']
  };
  const INIZIATO = 'Perché hai iniziato?', CONTINUARE = 'Hai già fatto tutta questa strada. Che cosa ti fa continuare?';
  const biglietto = (p, sup) => p === 'prato' || p === 'magistrale' ? INIZIATO : p === 'poco' ? 'Che cosa ti mancherà?' : p === 'ritorno' && !sup ? INIZIATO : CONTINUARE;
  let passo = null;   // { fase: 'domanda'|'scena'|'biglietto', p }
  function host() {
    const pf = document.getElementById('pfMappa'), hm = document.getElementById('hMappa');
    const vis = x => !!x && !x.hidden && !x.closest('[hidden]');
    return vis(pf) && pf.querySelector('svg') ? pf : vis(hm) ? hm : null;
  }
  function mostra() {
    document.querySelectorAll('.gi-risveglio').forEach(x => x.remove());
    if (!passo || !G.acceso()) return;
    const box = host(); if (!box) return;
    const d = document.createElement('div'); d.className = 'gi gi-risveglio'; d.setAttribute('role', 'group'); d.setAttribute('aria-live', 'polite');
    const F = window.GIOCO_FATTI ? window.GIOCO_FATTI.fatti(G.oggi()) : { superati: [] };
    if (passo.fase === 'domanda') d.innerHTML = `<p>${H(T('Vieni da un\'altra montagna?'))}</p><div class="row"><button type="button" class="btn" data-gi-da="altra">${H(T('Ho cambiato corso'))}</button><button type="button" class="btn" data-gi-da="magistrale">${H(T('È la magistrale'))}</button><button type="button" class="btn" data-gi-da="">${H(T('No'))}</button><button type="button" class="lnk small" data-gi-da="">${H(T('Salta'))}</button></div>`;
    else if (passo.fase === 'scena') d.innerHTML = `<p>${SCENE[passo.p].map(r => H(T(r))).join('<br>')}</p><div class="row"><button type="button" class="btn pri" data-gi-avanti>${H(T('Avanti'))}</button></div>`;
    else { const q = biglietto(passo.p, (F.superati || []).length); d.innerHTML = `<p class="gi-biglietto">${H(T(q))}</p><div class="row"><button type="button" class="btn pri" data-gl="scrivi" data-gl-domanda="${H(q)}" data-gi-fine>${H(T('Scrivi una lettera'))}</button><button type="button" class="btn" data-gi-fine>${H(T('Più tardi'))}</button></div>`; }
    box.prepend(d);
  }
  function decidi(risposta) {
    const F = window.GIOCO_FATTI.fatti(G.oggi()), p = GS.partenza(F, risposta);
    G.cambia(s => { s.partenza = p; });
    passo = { fase: 'scena', p }; mostra();
  }
  // chiamato da web/gioco/ui.js alla prima apertura (gli oggetti già guadagnati sono nello zaino, senza feste)
  function risveglio() {
    if (!studente() || !window.GIOCO_FATTI) return;
    const s = G.stato();
    if (s.partenza) { if (!s.scena && !passo) { passo = { fase: 'scena', p: s.partenza }; mostra(); } return; }   // ricaricata a metà: riparte
    const F = window.GIOCO_FATTI.fatti(G.oggi());
    if (GS.partenza(F) === 'meta') { passo = { fase: 'domanda' }; mostra(); } else decidi('');
  }
  document.addEventListener('click', e => {
    const t = e.target.closest ? e.target : null; if (!t || !passo) return;
    const da = t.closest('[data-gi-da]'); if (da) { decidi(da.dataset.giDa); return; }
    if (t.closest('[data-gi-avanti]')) { passo.fase = 'biglietto'; mostra(); return; }
    if (t.closest('[data-gi-fine]')) { passo = null; G.cambia(s => { s.scena = true; }); setTimeout(mostra, 0); }
  });
  window.addEventListener('memoria-mappa', () => { if (passo) mostra(); });
  window.GIOCO_INIZIO = { risveglio, SCENE, biglietto, passo: () => passo };
})();
