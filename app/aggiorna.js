/* Icona degli aggiornamenti: in fondo al menu a sinistra (sul telefono in alto), solo quando c'è una versione nuova.
   - Computer (app installata): chiede all'app «stato»; un clic → «aggiorna»: copia dei dati, scaricamento (impronta
     controllata), riavvio e ritorno alla pagina di prima. Con una sessione aperta chiede «Aggiorno ora o a fine sessione?».
     Se non riesce: «Non riuscito, riprova». Solo i comandi «stato» e «aggiorna» passano tra pagina e app (desktop/preload.js).
   - Android: la versione nuova la trova web/aggiorna-telefono.js; un clic scarica il file e spiega la conferma di Android.
   - iPhone e sito: la copia nuova si prepara da sola (sw.js); un clic la mette al posto della vecchia e ricarica.
   La voce «Controlla aggiornamenti…» del menu dell'app e l'installazione alla chiusura restano. */
(function () {
  const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
  const LS = (() => { try { return window.localStorage; } catch (e) { return null; } })();
  const KDOPO = 'memoria.dopoAggiornamento', KFINE = 'memoria.aggiornaFineSessione';
  const app = window.memoriaApp && typeof window.memoriaApp.stato === 'function' ? window.memoriaApp : null;
  let st = null;          // { tipo: 'app'|'android'|'sito', versione, url?, sw? }
  let stato = '';         // '' | 'lavoro' | 'errore'
  const ICO = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5"/><path d="M5 19h14"/></svg>';
  const piccolo = () => window.matchMedia && window.matchMedia('(max-width:700px)').matches;

  function testo() {
    if (stato === 'lavoro') return T('Aggiorno…');
    if (stato === 'errore') return T('Non riuscito, riprova');
    return T('Aggiorna Memoria') + (st && st.versione ? ' ' + st.versione : '');
  }
  // l'icona sta in un posto solo: in fondo al menu a sinistra, o in alto sul telefono
  function metti() {
    const vecchio = document.getElementById('aggBtn'); if (vecchio) vecchio.remove();
    if (!st) return;
    const dove = piccolo() ? document.getElementById('railTop') : document.querySelector('#rail .rsec');
    if (!dove) return;
    const b = document.createElement('button');
    b.type = 'button'; b.id = 'aggBtn'; b.className = 'rv ragg' + (stato ? ' ' + stato : '');
    b.title = testo(); b.setAttribute('aria-label', testo()); if (stato === 'lavoro') b.setAttribute('aria-busy', 'true');
    b.innerHTML = ICO + '<span class="rt"></span>'; b.querySelector('.rt').textContent = testo();
    b.onclick = clic;
    dove.appendChild(b);
  }
  const sessioneAperta = () => !!(window.PIANO && window.PIANO.tm);

  // una piccola finestra con due scelte (niente confirm: i pulsanti dicono cosa fanno)
  function scegli(domanda, a, b) {
    return new Promise(res => {
      const d = document.createElement('div');
      d.id = 'aggChiedi'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', 'aggChiediT');
      d.innerHTML = '<div class="aggc"><p id="aggChiediT"></p><div class="row"><button type="button" class="btn pri" data-a="1"></button><button type="button" class="btn" data-a="2"></button><button type="button" class="btn" data-a="0"></button></div></div>';
      d.querySelector('p').textContent = T(domanda);
      d.querySelector('[data-a="1"]').textContent = T(a); d.querySelector('[data-a="2"]').textContent = T(b); d.querySelector('[data-a="0"]').textContent = T('Annulla');
      const fine = v => { d.remove(); document.removeEventListener('keydown', esc, true); const i = document.getElementById('aggBtn'); if (i) i.focus(); res(v); };
      const esc = e => { if (e.key === 'Escape') { e.preventDefault(); fine(0); } };
      d.addEventListener('click', e => { const x = e.target.closest('[data-a]'); if (x) fine(+x.dataset.a); });
      document.addEventListener('keydown', esc, true);
      document.body.appendChild(d);
      d.querySelector('[data-a="1"]').focus();
    });
  }

  async function clic() {
    if (!st || stato === 'lavoro') return;
    if (st.tipo === 'android') {
      const c = await scegli('Si scarica il file della versione ' + st.versione + '. Android ti chiede di confermare l\'installazione: tocca «Installa». I tuoi dati restano.', 'Scarica', 'Più tardi');
      if (c === 1) window.location.href = st.url;
      return;
    }
    if (st.tipo === 'sito') { ricordaPagina(); if (st.sw) st.sw.postMessage('salta'); else window.location.reload(); return; }
    if (sessioneAperta()) {
      const c = await scegli('Aggiorno ora o a fine sessione?', 'Ora', 'A fine sessione');
      if (c === 0) return;
      if (c === 2) { if (LS) LS.setItem(KFINE, '1'); avvisa('Memoria si aggiorna quando finisci la sessione.'); return; }
    }
    return aggiorna();
  }
  function ricordaPagina() { if (LS) LS.setItem(KDOPO, JSON.stringify({ hash: window.location.hash, at: Date.now() })); }
  async function aggiorna() {
    if (!app) return;
    stato = 'lavoro'; metti();
    ricordaPagina();
    let r = null;
    try { r = await app.aggiorna(); } catch (e) { r = null; }
    if (r && r.ok) { stato = ''; if (r.pagina && LS) LS.removeItem(KDOPO); metti(); return r; }
    if (LS) LS.removeItem(KDOPO);
    stato = 'errore'; metti(); avvisa('Non riuscito, riprova');
    return r;
  }
  function avvisa(t) {
    let s = document.getElementById('aggStato');
    if (!s) { s = document.createElement('p'); s.id = 'aggStato'; s.className = 'vh'; s.setAttribute('role', 'status'); document.body.appendChild(s); }
    s.textContent = T(t);
  }

  async function controlla() {
    if (app) {
      try {
        const s = await app.stato();
        st = s && s.fase && s.fase !== 'nessuna' ? { tipo: 'app', versione: s.versione } : null;
        if (st && s.fase === 'nuova' && s.errore === 'non riuscito' && stato !== 'lavoro') stato = 'errore';
      } catch (e) { st = null; }
      metti();
    }
    return st;
  }
  // Android: web/aggiorna-telefono.js trova la versione nuova e la passa qui
  window.addEventListener('memoria-aggiornamento', e => { const x = e.detail || {}; if (x.url) { st = { tipo: 'android', versione: x.ver, url: x.url }; metti(); } });
  // iPhone e sito: una copia nuova pronta in attesa → icona; il clic la attiva e ricarica
  function sito() {
    const sw = navigator.serviceWorker; if (!sw || app) return;
    sw.getRegistration().then(reg => {
      if (!reg) return;
      const pronta = w => { if (w && sw.controller) { st = { tipo: 'sito', versione: '', sw: w }; metti(); } };
      pronta(reg.waiting);
      reg.addEventListener('updatefound', () => { const w = reg.installing; if (w) w.addEventListener('statechange', () => { if (w.state === 'installed') pronta(w); }); });
    }).catch(() => {});
    let una = false; sw.addEventListener('controllerchange', () => { if (st && st.tipo === 'sito' && !una) { una = true; window.location.reload(); } });
  }
  // dopo il riavvio: di nuovo sulla pagina di prima (entro 10 minuti)
  function torna() {
    let x = null; try { x = JSON.parse(LS && LS.getItem(KDOPO) || 'null'); } catch (e) { x = null; }
    if (!x) return;
    LS.removeItem(KDOPO);
    if (Date.now() - x.at < 10 * 60e3 && /^#[\w/%.-]*$/.test(x.hash || '') && x.hash !== window.location.hash) window.location.hash = x.hash;
  }
  // «a fine sessione»: appena la sessione si chiude
  function fineSessione() { if (LS && LS.getItem(KFINE) && !sessioneAperta() && st && st.tipo === 'app') { LS.removeItem(KFINE); aggiorna(); } }

  window.AGGIORNA_ICONA = { metti, controlla, clic, aggiorna, fineSessione, stato: () => ({ st, stato }) };
  const via = () => {
    torna(); sito();
    if (app) { setTimeout(controlla, 6000); setInterval(controlla, 30 * 60e3); setInterval(fineSessione, 30e3); }
    if (window.matchMedia) { const m = window.matchMedia('(max-width:700px)'); if (m.addEventListener) m.addEventListener('change', metti); }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', via); else via();
})();
