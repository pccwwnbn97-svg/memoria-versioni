/* Il Rifugio (PLAN-8, punto 8; docs/GIOCO.md, 10 e 11). Sempre caricato: si apre anche a gioco spento, senza rete e con il
   codice acceso (non legge niente di cifrato).
   - Una baita con la porta aperta: sulla mappa (gioco acceso), nello zaino, in Impostazioni (sempre). L'app non indovina mai
     come stai: ci entri tu.
   - Sette scelte: Siediti e basta, Una cosa piccola, Alleggerisci oggi (anteprima e lo spostamento di sempre del piano),
     Guarda indietro, Apri la lettera, Brucia un foglio (mai salvato, neanche come bozza), Chiama un compagno (un messaggio
     da copiare: lo mandi tu).
   - Niente premi, conteggi, statistiche, notifiche o frasi motivazionali: il Rifugio non segna niente, nemmeno le visite.
   - Sempre visibile: «È più di una giornata storta» → i numeri di aiuto (web/dati/aiuto.js, da docs/AIUTO.md; il paese lo
     scegli tu) e il servizio di ascolto del tuo ateneo (lo scrivi tu: l'app non inventa indirizzi). */
(() => {
  'use strict';
  const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
  const LS = (() => { try { return window.localStorage; } catch (e) { return null; } })();
  const KP = 'memoria.aiuto.paese', KA = 'memoria.aiuto.ateneo';
  const PORTA = '🔒 Quello che scrivi qui resta su questo dispositivo. Nessuno lo legge: né noi, né un\'IA. Il foglio che bruci non viene salvato.';
  const SCELTE = [
    ['siedi', 'Siediti e basta'], ['piccola', 'Una cosa piccola'], ['alleggerisci', 'Alleggerisci oggi'], ['indietro', 'Guarda indietro'],
    ['lettera', 'Apri la lettera'], ['brucia', 'Brucia un foglio'], ['compagno', 'Chiama un compagno'],
  ];
  const PI = () => window.PIANO;
  const oggi = () => (PI() && PI().today ? PI().today() : new Date().toISOString().slice(0, 10));
  let dlg = null;
  const FUOCO = '<svg viewBox="-30 -40 60 50" width="120" height="100" aria-hidden="true" class="rf-fuoco"><path d="M-22 6 L22 -2 M-22 -2 L22 6" class="rf-legna"/><path d="M0 0 Q-14 -14 -2 -34 Q2 -20 8 -24 Q16 -10 0 0 Z" class="rf-fiamma"/><path d="M0 0 Q-6 -8 0 -18 Q6 -8 0 0 Z" class="rf-fiamma2"/></svg>';
  const BAITA = '<svg viewBox="-20 -22 40 30" width="46" height="34" aria-hidden="true"><path d="M-16 6 V-6 L0 -18 L16 -6 V6 Z" class="rf-muro"/><path d="M-19 -5 L0 -20 L19 -5" class="rf-tetto"/><rect x="-5" y="-4" width="10" height="10" class="rf-porta"/></svg>';

  // nel deserto è una tenda sempre aperta (web/gioco/mondi.js, «rifugio»): stesse regole, stesso testo sulla porta
  const icona = () => { const M = window.GIOCO_MONDI, r = window.GIOCO && window.GIOCO.acceso() && M ? M.parte('rifugio') : null; return (r && r.icona) || BAITA; };

  function apri(dove) {
    if (!dlg) { dlg = document.createElement('dialog'); dlg.className = 'rf aspfisso'; document.body.append(dlg); dlg.addEventListener('close', pulisci); }
    dlg.setAttribute('aria-label', T('Rifugio'));
    if (!dlg.open) { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); }
    vai(dove || '');
  }
  // niente resta: il foglio da bruciare e il messaggio si svuotano sempre
  function pulisci() { if (!dlg) return; for (const t of dlg.querySelectorAll('textarea')) t.value = ''; }
  function testa() {
    return `<div class="rf-testa">${icona()}<h2>${H(T('Rifugio'))}</h2><span class="sp"></span><button type="button" class="btn sm" data-rf="chiudi">${H(T('Chiudi'))}</button></div>
      <p class="rf-porta-t">${H(T(PORTA))}</p>`;
  }
  const piede = () => `<p class="rf-aiuto-l"><button type="button" class="lnk" data-rf="aiuto">${H(T('È più di una giornata storta'))}</button></p>`;
  const torna = () => `<p><button type="button" class="lnk small" data-rf="">← ${H(T('Torna alla porta'))}</button></p>`;
  function vai(dove) {
    pulisci();
    let corpo = '';
    if (!dove) corpo = `<p class="small mut">${H(T('La porta è aperta. Entra quando vuoi, scegli tu.'))}</p><div class="rf-scelte">${SCELTE.map(([k, t]) => `<button type="button" class="btn" data-rf="${k}">${H(T(t))}</button>`).join('')}</div>`;
    else if (dove === 'siedi') corpo = `<div class="rf-siedi">${FUOCO}<p>${H(T('Puoi restare quanto vuoi'))}</p></div>`;
    else if (dove === 'piccola') corpo = piccola();
    else if (dove === 'alleggerisci') corpo = alleggerisci();
    else if (dove === 'indietro') corpo = indietro();
    else if (dove === 'lettera') corpo = lettera();
    else if (dove === 'brucia') corpo = `<label class="small">${H(T('Scrivi quello che vuoi. Poi lo butti nel fuoco.'))}<textarea data-rf-foglio rows="7" autocomplete="off" spellcheck="false" translate="no" aria-label="${H(T('Il foglio da bruciare'))}"></textarea></label>
      <div class="row"><button type="button" class="btn pri" data-rf="brucia-ora">${H(T('Brucia'))}</button></div><div data-rf-cenere aria-live="polite"></div>`;
    else if (dove === 'compagno') corpo = compagno();
    else if (dove === 'aiuto') corpo = aiuto();
    dlg.innerHTML = testa() + (dove ? torna() : '') + `<div class="rf-corpo" data-rf-dove="${H(dove)}">${corpo}</div>` + (dove === 'aiuto' ? '' : piede());
  }
  // una carta sola, senza voto: non cambia niente nello studio
  function piccola() {
    let c = null;
    try { const P = PI(), D = (P && P.due ? P.due() : []) || [], x = D[0]; c = Array.isArray(x) ? x[1] : (x && (x.c || x[1])) || null;
      if (!c || !c.q) { const A = P && P.cardsAll ? P.cardsAll() : {}; c = Object.values(A).find(y => y && y.q && !y.del) || null; } } catch (e) { c = null; }
    if (!c || !c.q) return `<p>${H(T('Cinque minuti, una carta. Oggi non ce n\'è nessuna: va bene anche così.'))}</p>`;
    return `<p class="small mut">${H(T('Cinque minuti, una carta.'))}</p><div class="rf-carta"><p translate="no">${H(c.q)}</p><details><summary>${H(T('Mostra la risposta'))}</summary><p translate="no">${H(c.a || '')}</p></details></div>`;
  }
  const minuti = () => { try { return ((PI() && PI().sessioniOggi ? PI().sessioniOggi() : []) || []).reduce((s, x) => s + (+x.min || 0), 0); } catch (e) { return 0; } };
  // propone di spostare il resto, con l'anteprima di sempre del piano: niente cambia finché non applichi
  function alleggerisci() {
    const L = minuti();
    if (!L) return `<p>${H(T('Oggi il piano non ha sessioni: è già leggero.'))}</p>`;
    return `<p>${H(T('Il resto si sposta nei giorni dopo, come quando segni un impegno. Prima vedi come cambia il piano.'))}</p>
      <div class="row"><button type="button" class="btn" data-rf="leggero" data-rf-come="nostudio">${H(T('Oggi niente studio'))}</button><button type="button" class="btn" data-rf="leggero" data-rf-come="meta">${H(T('Oggi la metà'))}</button></div><div id="rfAnt" aria-live="polite"></div>`;
  }
  function applicaLeggero(come) {
    const P = PI(), EV = window.EVENTI, OR = window.ORGANIZZA, box = document.getElementById('rfAnt'); if (!P || !EV || !box) return;
    const min = minuti();
    const ev = { uid: EV.nuovoUid ? EV.nuovoUid() : 'rf' + Date.now(), titolo: T('Giornata leggera'), tipo: 'altro', d: oggi(), rip: 'no', effetto: come === 'meta' ? 'meno' : 'nostudio' };
    if (come === 'meta') ev.meno = Math.max(20, Math.round(min / 2));
    const cambia = st => { st.eventi = EV.pulisci([].concat(st.eventi || [], [ev])); };
    if (OR && OR.anteprima) OR.anteprima(box, T('Giornata leggera'), cambia, () => { box.innerHTML = `<p class="small">${H(T('Fatto. Il resto è nei giorni dopo.'))}</p>`; });
  }
  // le luci accese, non quelle che mancano: nomi, niente numeri
  function indietro() {
    const P = window.NS_PROFILE || {}, sup = (P.superati || []).filter(x => x && (x.n || x.k));
    const PD = window.PADRONANZA, st = (PI() && PI().st) || {}, E = (PI() && PI().E) || {}, sol = [];
    try { for (const e of Object.values(E)) for (const t of (e && e.u) || []) if (t && t[2] && PD && PD.livello(st, t[2], oggi()).liv === 'solido') sol.push(t[1] || t[0]); } catch (e) { /* niente */ }
    if (!sup.length && !sol.length) return `<p>${H(T('Hai acceso la prima luce entrando qui.'))}</p>`;
    return `<p class="small mut">${H(T('Le luci che hai acceso.'))}</p><ul class="rf-luci">${sup.map(x => `<li><span class="rf-l" aria-hidden="true"></span>${H(x.n || x.k)}</li>`).join('')}${sol.slice(0, 40).map(n => `<li><span class="rf-l" aria-hidden="true"></span>${H(n)}</li>`).join('')}</ul>`;
  }
  // la lettera scritta in un giorno buono (non quelle segnate «momento difficile»); quella «per quando avrò voglia di mollare» per prima
  function lettera() {
    const GL = window.GIOCO_LETTERE; if (!GL || !GL.tutte) return `<p>${H(T('Non ci sono lettere.'))}</p>`;
    const L = GL.tutte().filter(x => x.stato !== 'aperta' && !x.difficile).sort((a, b) => (a.apre && a.apre.t === 'mollare' ? 0 : 1) - (b.apre && b.apre.t === 'mollare' ? 0 : 1));
    if (!L.length) return `<p>${H(T('Non ci sono lettere chiuse scritte in un giorno buono.'))}</p>`;
    const q = d => { try { return new Date(d + 'T12:00:00').toLocaleDateString((window.I18N && window.I18N.lang) || 'it', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return d; } };
    return `<div class="gl-box" data-gl-dove="impostazioni"><ul class="gl-lista">${L.map(x => `<li data-gl-id="${H(x.id)}"><div><p class="small">${H(T('Sigillata il #.').replace('#', q(x.scritta)))}${x.apre && x.apre.t === 'mollare' ? ' ' + H(T('Per quando avresti avuto voglia di mollare.')) : ''}</p>
      <button type="button" class="btn sm" data-gl="apri?">${H(T('Apri per sempre'))}</button><div class="gl-conf" aria-live="polite"></div></div></li>`).join('')}</ul></div>`;
  }
  function compagno() {
    const C = window.COMPAGNI && window.COMPAGNI.tutti ? window.COMPAGNI.tutti().filter(c => !c.salutato) : [];
    const msg = T('Ciao, oggi è una giornata pesante. Ti va di sentirci un momento?');
    return `<p class="small mut">${H(T('Prepari un messaggio e lo mandi tu, come vuoi. Qui non resta.'))}</p>
      ${C.length ? `<p class="small">${H(T('Per'))} ${C.map(c => `<button type="button" class="btn sm" data-rf="per" data-rf-nome="${H(c.nome)}">${H(c.nome)}</button>`).join(' ')}</p>` : ''}
      <textarea data-rf-msg rows="4" autocomplete="off" aria-label="${H(T('Il messaggio'))}">${H(msg)}</textarea>
      <div class="row"><button type="button" class="btn pri" data-rf="copia">${H(T('Copia il messaggio'))}</button></div><p class="small" data-rf-copiato aria-live="polite"></p>`;
  }
  /* ---------- aiuto ---------- */
  function paese() {
    const A = window.AIUTO || { paesi: {} }, p = LS && LS.getItem(KP);
    if (p && A.paesi[p]) return p;
    const l = ((window.I18N && window.I18N.lang) || 'it').slice(0, 2);
    return (A.perLingua && A.perLingua[l]) || 'IT';
  }
  function aiuto() {
    const A = window.AIUTO || { paesi: {}, controllato: '' }, p = paese(), P = A.paesi[p] || { voci: [] };
    const ateneo = (LS && LS.getItem(KA)) || '', nomeAt = ((window.NS_PROFILE || {}).ateneo || {}).nome || (window.NS_PROFILE || {}).universita || '';
    const voce = v => `<li class="rf-voce"><b>${H(v.nome)}</b><p class="rf-tel"><a href="tel:${H(v.tel.split('·')[0].replace(/[^\d+]/g, ''))}">${H(v.tel)}</a></p>
      ${v.chat ? `<p class="small">${H(T(v.chat))}</p>` : ''}<p class="small">${v.chi ? H(T(v.chi)) + ' ' : ''}${v.orari ? H(T(v.orari)) + ' ' : ''}${v.costo ? H(T(v.costo)) : ''}</p>
      ${!v.orari || !v.costo ? `<p class="small mut">${H(T('Orari e costi: la pagina ufficiale non li indica.'))}</p>` : ''}
      <p class="small mut">${H(T('Fonte'))}: <span translate="no">${H(v.url)}</span></p></li>`;
    return `<h3>${H(T('È più di una giornata storta'))}</h3>
      <p>${H(T('Non devi affrontarlo da solo o da sola. Parlare con qualcuno adesso può aiutare.'))}</p>
      ${P.emergenza ? `<p class="rf-urgente"><b>${H(T('Se sei in pericolo adesso, chiama il #.').replace('#', P.emergenza))}</b></p>` : `<p class="rf-urgente"><b>${H(T('Se sei in pericolo adesso, chiama il numero di emergenza del posto in cui ti trovi.'))}</b></p>`}
      <label class="small">${H(T('Paese'))} <select data-rf-paese>${Object.entries(A.paesi).map(([k, x]) => `<option value="${k}"${k === p ? ' selected' : ''}>${H(T(x.nome))}</option>`).join('')}</select></label>
      <ul class="rf-voci">${P.voci.map(voce).join('')}</ul>
      <h4>${H(T('Il servizio di ascolto del tuo ateneo'))}</h4>
      <p class="small">${H(T('Quasi ogni università ha un servizio di ascolto o di consulenza psicologica, di solito gratuito per chi studia. Sul sito del tuo ateneo cerca «servizio di ascolto» o «counseling psicologico».'))}${nomeAt ? ' <span translate="no">(' + H(nomeAt) + ')</span>' : ''}</p>
      <label class="small">${H(T('Scrivi qui il numero o l\'indirizzo, così lo ritrovi:'))} <input data-rf-ateneo maxlength="200" value="${H(ateneo)}" autocomplete="off"></label>
      <p class="small mut">${H(T('Numeri controllati sulle pagine ufficiali il #.').replace('#', A.controllato || '—'))}</p>`;
  }
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('[data-rf-apri]');
    if (a) { e.preventDefault(); apri(a.dataset.rfApri || ''); return; }
    const b = e.target.closest && e.target.closest('[data-rf]'); if (!b || !dlg || !dlg.contains(b)) return;
    const k = b.dataset.rf;
    if (k === 'chiudi') { pulisci(); if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); return; }
    if (k === 'brucia-ora') {
      const t = dlg.querySelector('[data-rf-foglio]'); if (t) t.value = '';
      const c = dlg.querySelector('[data-rf-cenere]'); if (c) c.innerHTML = `${FUOCO.replace('rf-fuoco', 'rf-fuoco rf-brucia')}<p>${H(T('Bruciato. Non resta niente.'))}</p>`;
      return;
    }
    if (k === 'leggero') { applicaLeggero(b.dataset.rfCome); return; }
    if (k === 'per') { const t = dlg.querySelector('[data-rf-msg]'); if (t) t.value = T('Ciao #, oggi è una giornata pesante. Ti va di sentirci un momento?').replace('#', b.dataset.rfNome); return; }
    if (k === 'copia') {
      const t = dlg.querySelector('[data-rf-msg]'), m = dlg.querySelector('[data-rf-copiato]');
      const ok = () => { if (m) m.textContent = T('Copiato: incollalo dove vuoi.'); };
      try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t.value).then(ok, () => { t.select(); if (m) m.textContent = T('Selezionato: copialo tu.'); }); else { t.select(); if (m) m.textContent = T('Selezionato: copialo tu.'); } } catch (er) { /* niente */ }
      return;
    }
    if (['', 'siedi', 'piccola', 'alleggerisci', 'indietro', 'lettera', 'brucia', 'compagno', 'aiuto'].includes(k)) vai(k);
  });
  document.addEventListener('keydown', e => { const g = e.target.closest && e.target.closest('g[data-rf-apri]'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); apri(''); } });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.matches && t.matches('[data-rf-paese]')) { if (LS) LS.setItem(KP, t.value); vai('aiuto'); }
    if (t.matches && t.matches('[data-rf-ateneo]')) { if (LS) LS.setItem(KA, String(t.value).slice(0, 200)); }
  });
  window.RIFUGIO = { apri, PORTA, SCELTE, BAITA };
})();
