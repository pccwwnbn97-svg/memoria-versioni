/* La Guida (docs/STRUTTURA.md, «I video della Guida»): il riquadro con i comandi, la pagina #guida, il «?» in alto e il primo video.
   - Il primo video parte da solo una volta, per chi comincia; poi niente parte da solo. st.guida = quando è partito: entra in copia e telefono.
   - Chi usa già Memoria trova una riga nella Home, che si chiude. Nessun conteggio di video visti.
   - «Riduci movimento» o «Ferma le animazioni»: figure ferme, si va avanti con i pulsanti. */
(() => {
  const V = window.GUIDAVIDEO, MO = window.GUIDAMOTORE, PI = window.PIANO, LAB = window.LAB; if (!V || !MO || !LAB) return;
  const $ = i => document.getElementById(i), H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
  const mod = () => LAB.mode || 'studente', se = () => ({ sincro: !!document.getElementById('sincroBox') });
  const mm = q => !!(window.matchMedia && window.matchMedia(q).matches);
  const calmo = () => mm('(prefers-reduced-motion: reduce)') || (() => { try { return localStorage.getItem('memoria.fermaAnimazioni') === '1'; } catch (e) { return false; } })();
  const voce = h => { const p = decodeURIComponent(String(h || location.hash).replace(/^#/, '')); return p || 'home'; };
  const accesa = v => V.per(v, mod()) && !(LAB.viewOff && LAB.viewOff(V.va(v, mod()).slice(1).split('/')[0]));   // una pagina spenta o di un'altra modalità: il video si guarda, ma non c'è un posto dove provare
  const miei = () => V.elenco(mod(), se()).miei.filter(accesa);
  let A = null;   // il riquadro aperto
  function apri(id, o) {
    o = o || {}; const v = V.di(id); if (!v) return; if (A) A.chiudi();
    const prima = document.activeElement, forma = mm('(max-width: 700px)') ? 'tel' : 'pc', fermo = calmo(), w = document.createElement('div'); w.className = 'chd gdv' + (forma === 'tel' ? ' gvt' : '');
    w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-labelledby', 'gdvT');
    const b = (k, t, c) => `<button type="button" class="btn sm${c || ''}" data-gd="${k}">${H(T(t))}</button>`;
    w.innerHTML = `<div class="chd-c"><header class="gdv-h"><h2 id="gdvT">${H(T(v.t))}</h2>${o.primo && window.I18N ? `<label class="small">🌐 ${window.I18N.select(`data-gdlingua="1" aria-label="${H(T('Lingua dell\'app'))}"`)}</label>` : ''}${b('chiudi', o.primo ? 'Salta' : 'Chiudi')}</header>
      <div data-gdposto></div><p class="gdv-t" aria-hidden="true"></p>
      <div class="gdv-b" role="group" aria-label="${H(T('Scene'))}"></div>
      <div class="row gdv-k">${b('ind', 'Scena prima')}${fermo ? '' : b('pausa', 'Pausa', ' pri')}${b('ava', 'Scena dopo', fermo ? ' pri' : '')}${fermo ? '' : `<button type="button" class="btn sm" data-gd="lento" aria-pressed="false">${H(T('Lento'))}</button>`}${b('capo', 'Ricomincia')}</div>
      <details><summary>${H(T('Leggi i passaggi'))}</summary><ol class="gdv-l"></ol></details>
      <div class="row chd-b gdv-g"><span class="small mut">${H(T(v.q))}</span>${o.primo || !accesa(v) ? '' : b('prova', 'Provalo adesso', ' pri')}</div></div>`;
    document.body.appendChild(w);
    const q = s => w.querySelector(s), barre = q('.gdv-b'), didas = q('.gdv-t'), P = q('[data-gd="pausa"]');
    const M = MO.crea(q('[data-gdposto]'), v, { t: T, forma, fermo, scena: (i, s) => { didas.textContent = s.t; },
      stato: s => {
        [...barre.children].forEach((x, i) => { x.setAttribute('aria-current', i === s.i ? 'step' : 'false'); const y = x.firstChild; y.style.transition = 'none'; y.style.width = i < s.i || (fermo && i === s.i) ? '100%' : i > s.i ? '0' : s.da / s.d * 100 + '%'; if (i === s.i && s.vivo) { void y.offsetWidth; y.style.transition = `width ${Math.max(0, (s.d - s.da) / s.vel)}ms linear`; y.style.width = '100%'; } });
        if (P) P.textContent = T(s.vivo ? 'Pausa' : s.finito ? 'Rivedi' : 'Riprendi'); const pr = q('[data-gd="prova"]'); if (pr) pr.classList.toggle('pri', s.finito || fermo); q('[data-gd="ind"]').disabled = s.i === 0; q('[data-gd="ava"]').disabled = s.i === s.n - 1;
      }, fine: () => { if (o.primo) { const x = q('[data-gd="chiudi"]'); x.textContent = T('Comincia'); x.classList.add('pri'); x.focus(); } } });
    barre.innerHTML = M.scene.map((s, i) => `<button type="button" data-gdn="${i}" aria-label="${H(T('Scena'))} ${i + 1}: ${H(s.l)}"><i></i></button>`).join(''); q('.gdv-l').innerHTML = M.scene.map(s => `<li>${H(s.l)}</li>`).join('');
    M.scena(0);
    const fa = k => {
      const s = M.stato();
      if (k === 'chiudi') chiudi(); else if (k === 'pausa') s.vivo ? M.ferma() : M.vai(); else if (k === 'ind') M.scena(s.i - 1); else if (k === 'ava') M.scena(s.i + 1); else if (k === 'capo') { M.scena(0); if (!fermo) M.vai(); }
      else if (k === 'lento') { const x = q('[data-gd="lento"]'), si = x.getAttribute('aria-pressed') !== 'true'; x.setAttribute('aria-pressed', si); M.lento(si); }
      else if (k === 'prova') { chiudi(true); const a = V.va(v, mod()); if (location.hash === a) { if (window.scrollTo) window.scrollTo(0, 0); } else location.hash = a; }
    };
    const tasto = e => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); return chiudi(); }
      if (e.key === 'Tab') { const L = [...w.querySelectorAll('button:not([disabled]),select,summary')], i = L.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === L.length - 1 || i < 0) { e.preventDefault(); L[e.shiftKey ? L.length - 1 : 0].focus(); } return; }
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target.closest && e.target.closest('select'))) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); fa(e.key === 'ArrowRight' ? 'ava' : 'ind'); }
      else if (e.key === ' ' && !(e.target.closest && e.target.closest('button,summary') && e.target !== P)) { e.preventDefault(); e.stopPropagation(); fa(fermo ? 'ava' : 'pausa'); }
    };
    const su = e => { if (e.key === ' ' && e.target === P) e.preventDefault(); };   // lo spazio sul pulsante: una volta sola
    function chiudi(via) { if (!A) return; A = null; document.removeEventListener('keydown', tasto, true); document.removeEventListener('visibilitychange', nascosta); M.chiudi(); w.remove(); if (!via && prima && prima.isConnected && prima.focus) prima.focus({ preventScroll: true }); if (o.dopo) o.dopo(); }
    const nascosta = () => { if (document.hidden) M.ferma(); };
    w.addEventListener('click', e => { if (e.target === w && !o.primo) return chiudi(); const x = e.target.closest('[data-gd],[data-gdn]'); if (!x) return; if (x.dataset.gd) fa(x.dataset.gd); else M.scena(+x.dataset.gdn); });
    w.addEventListener('keyup', su, true); w.addEventListener('change', e => { if (e.target.dataset.gdlingua && window.I18N) { riapri(); window.I18N.set(e.target.value); } });
    document.addEventListener('keydown', tasto, true); document.addEventListener('visibilitychange', nascosta);
    A = { chiudi, M, id }; (P || q('[data-gd="ava"]')).focus({ preventScroll: true });
    const mate = JSON.stringify(v.scene).includes('"formule"') || JSON.stringify(v.scene).includes('"fa"'), MA = window.MATEMATICA;   // le formule si disegnano con KaTeX, che si carica solo se serve
    Promise.all([M.pronto, mate && MA && MA.carica ? MA.carica() : 0]).then(() => { if (!A || A.M !== M) return; M.scena(0); if (!fermo) M.vai(); });
  }

  /* ---------- il «?» in alto ---------- */
  const nb = $('navB');
  if (nb) { nb.insertAdjacentHTML('beforeend', `<button type="button" id="navGuida" class="rv" title="${H(T('Guida: questa pagina'))}" aria-label="${H(T('Guida: questa pagina'))}"><span aria-hidden="true">?</span></button>`); $('navGuida').onclick = e => { e.stopPropagation(); const v = V.dellaPagina(voce(), mod(), se()); if (v) apri(v.id); else location.hash = '#guida'; }; }

  /* ---------- la pagina Guida ---------- */
  let cerca = '';
  const piano = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const scheda = v => `<button type="button" class="sknb" data-gdv="${v.id}"><b>${H(T(v.t))}</b><small>${H(T(v.q))}</small></button>`;
  function elenco() {
    const E = V.elenco(mod(), se()), q = piano(cerca.trim()), va = v => !q || piano([v.t, v.q, ...v.scene.map(s => s.l || s.t)].map(T).join(' ')).includes(q), mie = miei().filter(va), altre = E.altri.filter(va);
    return V.GRUPPI.map(([k, n]) => { const L = mie.filter(v => v.g === k); return L.length ? `<h2>${H(T(n))}</h2><div class="sknu">${L.map(scheda).join('')}</div>` : ''; }).join('')
      + (altre.length ? `<details${q ? ' open' : ''}><summary>${H(T('Per le altre modalità'))}</summary><div class="sknu">${altre.map(scheda).join('')}</div></details>` : '') + (mie.length || altre.length ? '' : `<p class="mut">${H(T('Nessun video con queste parole.'))}</p>`);
  }
  function pagina() {
    const b = $('gdBox'); if (!b) return;
    if (!b.firstChild) { b.innerHTML = `<p><input type="search" data-gdq autocomplete="off" placeholder="${H(T('Cerca nella Guida'))}" aria-label="${H(T('Cerca nella Guida'))}"></p><div data-gdl></div><p class="mut gdv-r">${H(T('Il Rifugio non ha un video. È una baita con la porta aperta, in Impostazioni: ci entri quando ti serve, e non conta niente.'))}</p>`;
      b.addEventListener('input', e => { if (e.target.matches('[data-gdq]')) { cerca = e.target.value; b.querySelector('[data-gdl]').innerHTML = elenco(); } }); b.addEventListener('click', e => { const x = e.target.closest('[data-gdv]'); if (x) apri(x.dataset.gdv); }); }
    b.querySelector('[data-gdl]').innerHTML = elenco();
  }
  LAB.show_guida = pagina; if (voce() === 'guida') pagina();

  /* ---------- la prima volta ---------- */
  const st = () => (PI && PI.st) || null, CH = 'memoria.guida.riapri';
  const segna = () => { const s = st(); if (s && !s.guida) { s.guida = Date.now(); PI.save(); } };
  const riapri = () => { try { sessionStorage.setItem(CH, '1'); } catch (e) { /* riparte da solo solo se si può */ } };   // cambio di lingua: la pagina si ricarica e il video ricomincia
  function primo(soloDiNuovo) { let di = false; try { di = sessionStorage.getItem(CH) === '1'; sessionStorage.removeItem(CH); } catch (e) { /* niente */ } const s = st(); if (!s || (!di && (s.guida || soloDiNuovo))) return false; segna(); apri(V.inizio(mod()).id, { primo: 1 }); return true; }
  function riga() {   // «C'è una guida nuova»: solo per chi aveva già dei dati
    const s = st(), c = $('hCompleta'), sez = c && c.closest('section'), info = (window.NS && window.NS.info) || {}; let r = $('hGuida'); const vedi = !!(s && !s.guida && sez && !info.isExample && window.MENUSTATO && window.MENUSTATO.haDati(s));
    if (!vedi) { if (r) r.remove(); return; } if (r) return;
    sez.insertAdjacentHTML('beforebegin', `<section class="band hcomp" id="hGuida"><div class="wrap"><div class="hcomp-h hcomp-r"><span><b>${H(T('C\'è una guida nuova'))}</b> <small class="mut">${H(T('Un video breve per ogni pagina.'))}</small></span><span class="hcomp-a"><a class="btn sm" href="#guida" data-gdsi="1">${H(T('Apri la Guida'))}</a><button type="button" class="lnk small" data-gdsi="0">${H(T('Nascondi'))}</button></span></div></div></section>`);
    $('hGuida').addEventListener('click', e => { if (e.target.closest('[data-gdsi]')) { segna(); riga(); } });
  }
  riga(); window.addEventListener('piano-update', riga); window.addEventListener('hashchange', () => { if (voce().startsWith('home')) riga(); });

  const CO = window.COMANDI;
  if (CO && CO.registra) { CO.registra({ id: 'guida', t: 'Apri la Guida', altri: 'aiuto|video|come si fa|istruzioni|tutorial|help', fai: () => { location.hash = '#guida'; } }); CO.registra({ id: 'guida:qui', t: 'Guida: questa pagina', altri: 'punto interrogativo|come funziona', quando: () => !!V.dellaPagina(voce(), mod(), se()), fai: () => apri(V.dellaPagina(voce(), mod(), se()).id) });
    CO.registra(() => miei().map(v => ({ id: 'guida:' + v.id, t: 'Guida', nome: T(v.t), altri: 'video', fai: () => apri(v.id) }))); }
  window.GUIDAUI = { apri, primo, aperto: () => A, pagina };
})();
