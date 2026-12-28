/* Compagni di spedizione (PLAN-8, punto 7; docs/GIOCO.md, 9). Sempre caricato (piccolo): si cancellano anche a gioco spento.
   - Compagni di corso veri, gestiti solo da chi gioca: soprannome, personaggio, materie in comune. Mai cognomi, contatti,
     voti o giudizi (l'app lo dice). Esistono solo su questo dispositivo, nell'archivio privato (web/privato.js, «compagni»).
   - A fine sessione, facoltativo: «Con chi?». Le sessioni insieme si contano solo per i guanti spaiati (10 sessioni).
   - Sulla mappa: accanto al tuo personaggio quando preparate lo stesso esame (il prossimo del piano).
   - «Saluta»: resta nelle pagine («Hai camminato con…»). «Cancella»: sparisce del tutto, dopo una conferma.
   Puro: pulisci(voce), accanto(lista, esame), guanti(lista). */
(function (root, f) { const S = f(); if (typeof module === 'object' && module.exports) module.exports = S; else root.COMPAGNI = S; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const D = /^\d{4}-\d{2}-\d{2}$/;
  const GUANTI = 10, MAX = 30;
  const str = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);
  function pulisci(x) {
    if (!x || typeof x !== 'object') return null;
    const nome = str(x.nome, 24); if (!nome) return null;
    const p = x.pers && typeof x.pers === 'object' ? x.pers : {};
    return {
      nome, pers: { tipo: str(p.tipo, 20) || 'neurone', colore: /^#[0-9a-f]{6}$/i.test(p.colore || '') ? p.colore : '' },
      materie: (Array.isArray(x.materie) ? x.materie : []).map(m => str(m, 60)).filter(Boolean).slice(0, 40),
      insieme: Math.max(0, Math.min(100000, Math.floor(+x.insieme || 0))), ultima: D.test(x.ultima || '') ? x.ultima : '',
      dal: D.test(x.dal || '') ? x.dal : '', salutato: D.test(x.salutato || '') ? x.salutato : '',
    };
  }
  const accanto = (L, esame) => esame ? (L || []).filter(c => !c.salutato && c.materie.includes(esame)).slice(0, 2) : [];
  const guanti = L => (L || []).reduce((s, c) => s + (+c.insieme || 0), 0) >= GUANTI;
  const api = { GUANTI, MAX, pulisci, accanto, guanti };
  if (typeof window === 'undefined' || !window.document) return api;

  /* ---------- nel browser ---------- */
  const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
  const PV = window.PRIVATO; if (!PV) return api;
  PV.registra('compagni', pulisci);
  const PI = () => window.PIANO;
  const oggi = () => (PI() && PI().today ? PI().today() : new Date().toISOString().slice(0, 10));
  const tutti = () => { try { return PV.pulisci(PV.dati()).compagni.slice().sort((a, b) => a.nome.localeCompare(b.nome)); } catch (e) { return []; } };
  const nuovoId = () => 'cmp-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const cambia = (id, fn) => PV.cambia(d => { const c = d.compagni.find(x => x.id === id); if (c) { fn(c); c.mod = Date.now(); } });
  const nomeEsame = k => { const E = (PI() && PI().E) || {}; return (E[k] && (E[k].n || E[k].k)) || k; };
  const esami = () => { const E = (PI() && PI().E) || {}, O = (PI() && PI().ORDER) || Object.keys(E); return O.filter(k => E[k]).map(k => [k, E[k].n || E[k].k || k]); };
  function figura(c, stato) {
    const P = window.GIOCO_PERSONAGGI; if (!P || !P.svg) return '<circle r="9" class="gc-tondo"/>';
    return P.svg(c.pers, stato || 'fermo', {});   // senza gli oggetti di chi gioca
  }
  // nello zaino e nelle Impostazioni
  function zaino() {
    if (PV.dati().cifrato && !window.PRIVATO_APERTO) return `<div class="gc-box"><h3>${H(T('Compagni di spedizione'))}</h3><p class="small">${H(T('Chiusi con il codice.'))}</p><button type="button" class="btn sm" data-cd="apri">${H(T('Apri con il codice'))}</button></div>`;
    const L = tutti(), vivi = L.filter(c => !c.salutato);
    return `<div class="gc-box"><h3>${H(T('Compagni di spedizione'))}</h3>
      <p class="small mut">${H(T('Solo un soprannome, un personaggio e le materie in comune: niente cognomi, contatti, voti o giudizi. Esistono solo su questo dispositivo e loro non vedono niente.'))}</p>
      ${vivi.length ? `<ul class="gc-lista">${vivi.map(c => `<li data-gc-id="${H(c.id)}"><svg viewBox="-16 -20 32 32" width="40" height="40" aria-hidden="true">${figura(c)}</svg><div><b translate="no">${H(c.nome)}</b>
        ${c.materie.length ? `<p class="small mut">${c.materie.map(m => H(nomeEsame(m))).join(' · ')}</p>` : ''}
        <button type="button" class="btn sm" data-gc="saluta">${H(T('Saluta'))}</button> <button type="button" class="btn sm" data-gc="cancella?">${H(T('Cancella'))}</button><div class="gc-conf" aria-live="polite"></div></div></li>`).join('')}</ul>` : ''}
      ${L.length < MAX ? `<details class="gc-nuovo"><summary class="small">${H(T('Aggiungi un compagno'))}</summary>${modulo()}</details>` : ''}
    </div>`;
  }
  function modulo() {
    const P = window.GIOCO_PERSONAGGI, S = (P && P.SCELTE) || ['neurone'];
    return `<label class="small">${H(T('Soprannome'))} <input data-gc-nome maxlength="24" autocomplete="off" spellcheck="false"></label>
      <label class="small">${H(T('Personaggio'))} <select data-gc-tipo>${S.map(k => `<option value="${H(k)}">${H(P && P.nome ? P.nome({ tipo: k }) : k)}</option>`).join('')}</select></label>
      <fieldset class="gc-materie"><legend class="small">${H(T('Materie in comune'))}</legend>${esami().map(([k, n]) => `<label class="small"><input type="checkbox" value="${H(k)}" data-gc-mat> ${H(n)}</label>`).join('')}</fieldset>
      <div class="row"><button type="button" class="btn sm pri" data-gc="aggiungi">${H(T('Aggiungi'))}</button></div><p class="small" data-gc-msg aria-live="polite"></p>`;
  }
  // nelle pagine: chi hai salutato
  function pagine() {
    const L = tutti().filter(c => c.salutato); if (!L.length) return '';
    return `<ul class="gc-pagine">${L.map(c => `<li class="small">${H(T('Hai camminato con «#» per un tratto.').replace('#', c.nome))}</li>`).join('')}</ul>`;
  }
  // sulla mappa, accanto al tuo personaggio: chi prepara il tuo prossimo esame
  function accantoHtml() {
    let ex = ''; try { const n = PI() && PI().nextExam && PI().nextExam(); ex = n ? n.id : ''; } catch (e) { ex = ''; }
    return accanto(tutti(), ex).map((c, i) => `<g class="gc-accanto" transform="translate(${20 + i * 14} 2) scale(.55)"><title>${H(c.nome)}</title>${figura(c, 'cammina')}</g>`).join('');
  }
  function ridisegna(el) {
    const box = el && el.closest && el.closest('.gc-box'); if (!box) return;
    const t = document.createElement('div'); t.innerHTML = zaino(); box.replaceWith(t.firstElementChild);
  }
  // i guanti spaiati: un oggetto del gioco, solo se il gioco è acceso
  function controllaGuanti() {
    const G = window.GIOCO; if (!G || !G.acceso() || !guanti(tutti())) return;
    if (!G.stato().oggetti.guanti) G.cambia(s => { if (!s.oggetti.guanti) s.oggetti.guanti = { d: oggi(), liv: 0 }; return s; });
  }
  // «Con chi?» a fine sessione: facoltativo, sparisce da solo
  let box = null, tempo = 0;
  function conChi() {
    const L = tutti().filter(c => !c.salutato); if (!L.length) return;
    if (!box) { box = document.createElement('div'); box.className = 'gc-conchi'; box.setAttribute('role', 'group'); document.body.append(box); }
    box.setAttribute('aria-label', T('Con chi?'));
    box.innerHTML = `<p class="small">${H(T('Con chi?'))}</p><div class="row">${L.slice(0, 8).map(c => `<button type="button" class="btn sm" data-gc-con="${H(c.id)}" translate="no">${H(c.nome)}</button>`).join('')}<button type="button" class="btn sm" data-gc-con="">${H(T('Da sola o da solo'))}</button></div>`;
    box.hidden = false; clearTimeout(tempo); tempo = setTimeout(() => { if (box) box.hidden = true; }, 60000);
  }
  window.addEventListener('piano-phase', e => { if (+e.detail === 5) setTimeout(conChi, 0); });
  document.addEventListener('click', e => {
    const c = e.target.closest && e.target.closest('[data-gc-con]');
    if (c) { const id = c.dataset.gcCon; if (box) box.hidden = true; if (id) cambia(id, x => { x.insieme = (+x.insieme || 0) + 1; x.ultima = oggi(); }).then(controllaGuanti); return; }
    const b = e.target.closest && e.target.closest('[data-gc]'); if (!b) return;
    const a = b.dataset.gc, li = b.closest('[data-gc-id]'), id = li && li.dataset.gcId;
    if (a === 'aggiungi') {
      const f = b.closest('.gc-nuovo'), nome = str(f.querySelector('[data-gc-nome]').value, 24), m = f.querySelector('[data-gc-msg]');
      if (!nome) { m.textContent = T('Scrivi un soprannome.'); return; }
      const x = { id: nuovoId(), nome, pers: { tipo: f.querySelector('[data-gc-tipo]').value }, materie: [...f.querySelectorAll('[data-gc-mat]:checked')].map(i => i.value), insieme: 0, dal: oggi(), salutato: '', mod: Date.now() };
      PV.cambia(d => { d.compagni.push(x); }).then(() => ridisegna(b)); return;
    }
    if (!id) return;
    const q = li.querySelector('.gc-conf');
    if (a === 'saluta') { cambia(id, x => { x.salutato = oggi(); }).then(() => ridisegna(li)); return; }
    if (a === 'cancella?') { q.innerHTML = `<p class="small">${H(T('Cancellarlo del tutto? Sparisce anche dalle pagine e non si può recuperare. Le copie già salvate a mano restano come sono.'))}</p><button type="button" class="btn sm" data-gc="cancella">${H(T('Sì, cancella'))}</button> <button type="button" class="btn sm" data-gc="no">${H(T('No'))}</button>`; return; }
    if (a === 'no') { q.innerHTML = ''; return; }
    // salvato due volte: anche la versione di prima, che il computer tiene per sicurezza, non lo contiene più
    if (a === 'cancella') { PV.cambia(d => { d.compagni = d.compagni.filter(x => x.id !== id); d.via[id] = 1; }).then(() => PV.salva && PV.salva()).then(() => ridisegna(li)); }
  });
  // Impostazioni: anche a gioco spento
  function impostazioni() {
    const el = document.getElementById('impCompagni'); if (!el || !/^#impostazioni/.test(location.hash || '')) return;
    if (el.querySelector('.gc-conf:not(:empty)') || (el.contains(document.activeElement) && document.activeElement.matches('input'))) return;
    el.innerHTML = zaino();
  }
  window.addEventListener('hashchange', impostazioni);
  setTimeout(impostazioni, 0);
  return Object.assign(api, { tutti, zaino, pagine, accantoHtml, conChi, controllaGuanti, impostazioni });
});
