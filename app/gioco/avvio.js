/* Avvio del gioco (PLAN-7, punto 4). Piccolo e sempre caricato: il resto del gioco si carica solo se è acceso,
   così con il gioco spento l'app parte come prima.
   - Stato in un archivio suo («gioco/stato», web/gioco/stato.js): copia dei dati e telefono (web/porta.js), mai nel piano.
   - Invito di due righe sulla mappa, una volta sola: «Accendi» / «Preferisco la versione semplice».
   - Impostazioni › Aspetto: il gioco, i suoni del gioco (spenti di partenza); le animazioni sono già lì.
   - Spento: mappa e linea come prima; quello che è stato trovato resta.
   - Nessuna voce «Gioco» nel menu.
   window.GIOCO: stato(), cambia(f), acceso(), conta(quale), carica(), avvisa() */
(function () {
  'use strict';
  const GS = window.GIOCO_STATO, LAB = window.LAB;
  if (!GS || !LAB || !LAB.store) return;
  const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
  const $ = id => document.getElementById(id);
  const S = LAB.store('gioco/stato', () => GS.vuoto());
  const oggi = () => (window.PIANO && window.PIANO.today ? window.PIANO.today() : new Date().toISOString().slice(0, 10));
  const stato = () => GS.pulisci(S.data);
  function cambia(f) { const s = stato(); const r = f(s) || s; S.data = GS.pulisci(r); S.save(); avvisa(); return S.data; }
  const acceso = () => stato().on === true;
  const modo = () => (LAB.mode || 'studente');
  // parti del gioco, caricate solo quando serve, una volta
  const PARTI = ['gioco/fatti.js', 'gioco/personaggi/neurone.js', 'gioco/personaggi/gufo.js', 'gioco/personaggi/volpe.js', 'gioco/personaggi/robot.js', 'gioco/personaggi/gatto.js', 'gioco/personaggi/cane.js', 'gioco/personaggi/panda.js', 'gioco/personaggi/rana.js', 'gioco/personaggi/polpo.js', 'gioco/personaggi/pinguino.js', 'gioco/personaggi.js', 'gioco/ponte.js', 'gioco/dubbi.js', 'gioco/dubbiario.js', 'gioco/mappa-gioco.js', 'gioco/oggetti.js', 'gioco/inizio.js', 'gioco/suoni.js', 'gioco/scene.js', 'gioco/fogli.js', 'gioco/vetta.js', 'gioco/ui.js'];
  let caricato = null;
  function carica() {
    if (caricato) return caricato;
    caricato = PARTI.reduce((p, src) => p.then(() => new Promise(ok => {
      if (document.querySelector(`script[data-gioco="${src}"]`)) return ok();
      const s = document.createElement('script'); s.src = src; s.dataset.gioco = src; s.onload = ok; s.onerror = () => { console.warn('gioco: manca ' + src); ok(); };
      document.head.appendChild(s);
    })), Promise.resolve()).then(() => { if (window.GIOCO_UI) window.GIOCO_UI.avvia(); });
    return caricato;
  }
  // conteggi che nei dati non c'erano (pause rispettate, risposte a voce, ripassi misti): partono ora, anche a gioco spento
  function conta(quale, n) { S.data = GS.conta(S.data, quale, n); S.save(); }
  // pausa rispettata: la sessione guidata passa dalla pausa (fase 2) al blocco dopo (fase 3); una volta per pausa
  let fase = -1;
  window.addEventListener('piano-phase', e => { const i = +e.detail; if (fase === 2 && i === 3) conta('pause'); fase = i; });
  window.addEventListener('memoria-voce', () => conta('voce'));
  function avvisa() { window.dispatchEvent(new CustomEvent('memoria-gioco', { detail: { on: acceso() } })); }

  // invito sulla mappa, una volta sola (solo Studente, solo con una mappa da guardare)
  function invito() {
    for (const id of ['pfMappa', 'hMappa']) { const v = $(id) && $(id).querySelector('.gi-invito'); if (v) v.remove(); }
    const s = stato();
    if (s.on !== null || s.invito || modo() !== 'studente') return;
    const box = $('pfMappa') && !$('pfMappa').hidden && $('pfMappa').querySelector('svg') ? $('pfMappa') : ($('hMappa') && !$('hMappa').hidden ? $('hMappa') : null);
    if (!box) return;
    const d = document.createElement('div'); d.className = 'gi-invito'; d.setAttribute('role', 'group'); d.setAttribute('aria-label', T('La montagna'));
    d.innerHTML = `<p>${H(T('La montagna è spenta.'))}<br>${H(T('Ogni cosa che impari riaccende una luce.'))}</p><div class="row"><button type="button" class="btn pri" data-gi-invito="on">${H(T('Accendi'))}</button><button type="button" class="btn" data-gi-invito="off">${H(T('Preferisco la versione semplice'))}</button></div>`;
    box.prepend(d);
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-gi-invito]'); if (!b) return;
    e.preventDefault();
    const on = b.dataset.giInvito === 'on';
    cambia(s => { s.on = on; s.invito = oggi(); });
    for (const id of ['pfMappa', 'hMappa']) { const v = $(id) && $(id).querySelector('.gi-invito'); if (v) v.remove(); }
    impostazioni();
    if (on) carica();
  });
  // Impostazioni › Aspetto
  function impostazioni() {
    const g = $('impGioco'), su = $('impSuoni'); const s = stato();
    if (g) g.checked = s.on === true;
    if (su) { su.checked = s.suoni; su.disabled = s.on !== true; }
  }
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.id === 'impGioco') { cambia(s => { s.on = t.checked; if (!s.invito) s.invito = oggi(); }); impostazioni(); if (t.checked) carica(); }
    if (t.id === 'impSuoni') cambia(s => { s.suoni = t.checked; });
  });
  window.GIOCO = { stato, cambia, acceso, conta, carica, avvisa, store: S, oggi };
  const via = () => { if (!document.defaultView) return; impostazioni(); invito(); };
  window.addEventListener('hashchange', () => setTimeout(via, 0));
  window.addEventListener('memoria-mappa', () => invito());
  S.on(() => { via(); if (acceso()) carica(); });
  setTimeout(() => { via(); if (acceso()) carica(); }, 0);
})();
