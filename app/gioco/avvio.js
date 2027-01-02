/* Avvio del gioco (PLAN-7, punto 4). Piccolo e sempre caricato: il resto del gioco si carica solo se è acceso,
   così con il gioco spento l'app parte come prima.
   - Stato in un archivio suo («gioco/stato», web/gioco/stato.js): copia dei dati e telefono (web/porta.js), mai nel piano.
   - A gioco spento, sotto la montagna (vista «Completa») c'è una riga per accenderlo; nella vista «Semplice» no.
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
  const PARTI = ['gioco/mondi.js', 'gioco/mondi/montagna.js', 'gioco/fatti.js', 'gioco/personaggi/neurone.js', 'gioco/personaggi/gufo.js', 'gioco/personaggi/volpe.js', 'gioco/personaggi/robot.js', 'gioco/personaggi/gatto.js', 'gioco/personaggi/cane.js', 'gioco/personaggi/panda.js', 'gioco/personaggi/rana.js', 'gioco/personaggi/polpo.js', 'gioco/personaggi/pinguino.js', 'gioco/personaggi.js', 'gioco/ponte.js', 'gioco/dubbi.js', 'gioco/dubbiario.js', 'gioco/nebbia.js', 'gioco/mappa-gioco.js', 'gioco/mappa-mondo.js', 'gioco/orizzonte.js', 'gioco/guardiani.js', 'gioco/guardiani/comma.js', 'gioco/guardiani/radicosta.js', 'gioco/guardiani/bullone.js', 'gioco/guardiani/millefogli.js', 'gioco/guardiani/bilancino.js', 'gioco/guardiani/ampollo.js', 'gioco/guardiani/parentesi.js', 'gioco/guardiani/portaperta.js', 'gioco/guardiani/eco.js', 'gioco/guardiani/polvere.js', 'gioco/guardiani/macigno.js', 'gioco/guardianiui.js', 'gioco/campo.js', 'gioco/campoui.js', 'gioco/missioni.js', 'gioco/missioniui.js', 'gioco/libro.js', 'gioco/oggetti.js', 'gioco/inizio.js', 'gioco/suoni.js', 'gioco/scene.js', 'gioco/fogli.js', 'gioco/vetta.js', 'gioco/ui.js'];
  // i mondi oltre alla montagna: i loro file arrivano solo nella loro modalità (o se ci sono già pagine di quel mondo nello zaino)
  const MONDI = [{ id: 'deserto', modo: 'concorsi', file: ['gioco/mondi/deserto-disegni.js', 'gioco/mondi/deserto.js'] }];
  window.GIOCO_AVVIO_MONDI = Object.fromEntries(MONDI.map(m => [m.modo, m.id]));   // quale mondo per ogni modalità (web/gioco/orizzonte.js)
  const suoi = () => MONDI.filter(m => m.modo === modo() || Object.values(stato().scene || {}).some(x => x.m === m.id)).flatMap(m => m.file);
  let caricato = null;
  function carica() {
    if (caricato) return caricato;
    const i = PARTI.indexOf('gioco/mondi/montagna.js') + 1;
    caricato = PARTI.slice(0, i).concat(suoi(), PARTI.slice(i)).reduce((p, src) => p.then(() => new Promise(ok => {
      if (document.querySelector(`script[data-gioco="${src}"]`)) return ok();
      const s = document.createElement('script'); s.src = src; s.dataset.gioco = src; s.onload = ok; s.onerror = () => { console.warn('gioco: manca ' + src); ok(); };
      document.head.appendChild(s);
    })), Promise.resolve()).then(() => { if (window.GIOCO_UI) window.GIOCO_UI.avvia(); altrove(); });
    return caricato;
  }
  // i luoghi segreti (PLAN-12, punto 5): il file arriva solo quando nello zaino c'è uno dei quattro oggetti che li aprono
  const SEGRETI = ['barca', 'corda', 'chiave', 'flauto'];
  function altrove() {
    if (!acceso() || document.querySelector('script[data-gioco="gioco/altrove.js"]')) return;
    const o = stato().oggetti || {}; if (!SEGRETI.some(k => o[k])) return;
    const s = document.createElement('script'); s.src = 'gioco/altrove.js'; s.dataset.gioco = 'gioco/altrove.js'; document.head.appendChild(s);
  }
  window.addEventListener('memoria-gioco', () => { if (caricato) caricato.then(altrove); });
  // conteggi che nei dati non c'erano (pause rispettate, risposte a voce, ripassi misti): partono ora, anche a gioco spento
  function conta(quale, n) { S.data = GS.conta(S.data, quale, n); S.save(); }
  // pausa rispettata: la sessione guidata passa dalla pausa (fase 2) al blocco dopo (fase 3); una volta per pausa
  let fase = -1;
  window.addEventListener('piano-phase', e => { const i = +e.detail; if (fase === 2 && i === 3) conta('pause'); fase = i; });
  window.addEventListener('memoria-voce', () => conta('voce'));
  function avvisa() { window.dispatchEvent(new CustomEvent('memoria-gioco', { detail: { on: acceso() } })); }

  // a gioco spento, una riga sotto la montagna per accenderlo (solo Studente, solo nella vista «Completa»)
  function invito() {
    document.querySelectorAll('.gi-invito').forEach(x => x.remove());
    if (acceso() || modo() !== 'studente' || !window.MAPPAUI || window.MAPPAUI.stile() !== 'montagna') return;
    for (const box of [$('pfMappa') && $('pfMappa').querySelector('.mp-carta'), $('hMappa') && !$('hMappa').hidden && $('hMappa')]) {
      if (!box) continue;
      const d = document.createElement('p'); d.className = 'gi-invito small';
      d.innerHTML = `${H(T('Ogni cosa che impari può accendere una luce.'))} <button type="button" class="lnk" data-gi-invito="on">${H(T('Accendi il gioco'))}</button>`;
      box.append(d);
    }
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-gi-invito]'); if (!b) return;
    e.preventDefault(); cambia(s => { s.on = true; s.invito = s.invito || oggi(); }); impostazioni(); carica();
  });
  // «Mappa semplice» del gioco (versioni fino alla 1.0.14) è diventata la vista «Semplice» della mappa
  function unisci() { if (!stato().semplice) return; try { if (!localStorage.getItem('memoria.mappaStile')) localStorage.setItem('memoria.mappaStile', 'linea'); } catch (e) { /* resta Completa */ } cambia(s => { s.semplice = false; }); if (window.MAPPAUI) { window.MAPPAUI.render(); window.MAPPAUI.renderHome(); } }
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
  const via = () => { if (!document.defaultView) return; unisci(); impostazioni(); invito(); };
  window.addEventListener('hashchange', () => setTimeout(via, 0));
  window.addEventListener('memoria-mappa', () => invito());
  window.addEventListener('memoria-gioco', () => invito());
  S.on(() => { via(); if (acceso()) carica(); });
  setTimeout(() => { via(); if (acceso()) carica(); }, 0);
})();
