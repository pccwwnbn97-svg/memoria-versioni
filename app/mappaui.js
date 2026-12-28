/* Mappa del percorso, disegno: in cima al Profilo (scheda Riepilogo) e, piccola, nella Home (PLAN-6, punto 1).
   Due aspetti, la scelta resta (anche in Impostazioni › Aspetto): «Montagna» (paesaggio con le zone dei CFU, un neurone con
   lo zaino sale fra le tappe fino all'università) e «Linea» (una linea che sale con i CFU).
   Paesaggio, personaggio e simboli stanno in web/mappa/ (SVG fatto a mano); dati e posizioni in web/mappa.js.
   Clic su una tappa (o Invio dall'elenco): il personaggio ci va e si apre la scheda (voto, data, avanzamento, «Apri»).
   «Mostra i tentativi non superati» è spento di partenza. «Salva come immagine» → PNG, con o senza voti.
   Con «Ferma le animazioni» (Impostazioni) o «riduci movimento» del sistema niente movimento.
   Sul telefono la montagna si guarda dal basso verso l'alto: si apre in fondo e si scorre in su. */
(function () {
  const M = window.MAPPA; if (!M) return;
  const $ = i => document.getElementById(i);
  const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
  const LS = (() => { try { return window.localStorage; } catch (e) { return null; } })();
  const KS = 'memoria.mappaStile', KF = 'memoria.mappaFesta', KT = 'memoria.mappaTentativi', KA = 'memoria.fermaAnimazioni';
  const fermo = () => (LS && LS.getItem(KA)) === '1' || !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const stile = () => (LS && LS.getItem(KS)) === 'linea' ? 'linea' : 'montagna';
  const tentativi = () => (LS && LS.getItem(KT)) === '1';
  const dIt = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '') ? d.split('-').reverse().join('/') : '';
  const corto = (s, n) => { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
  const SIMB = window.MAPPA_SIMBOLI, NEURONE = window.MAPPA_PERSONAGGIO || '', PAES = window.MAPPA_PAESAGGIO;
  const oggi = () => { try { if (window.PIANO && window.PIANO.today) return window.PIANO.today(); } catch (e) { /* prima del piano */ } const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  // ferma le animazioni in tutta l'app (scelta in Impostazioni › Aspetto)
  const applicaFermo = () => { document.documentElement.toggleAttribute('data-fermo', (LS && LS.getItem(KA)) === '1'); };
  applicaFermo();

  function dati() {
    const P = window.NS_PROFILE || {}, L = window.LAB || {};
    let att = [];
    try {
      const A = L.attivita ? L.attivita() : [];
      att = A.filter(a => a.cfu > 0).map(a => { const s = window.TIROCINIO && L.tirStore ? window.TIROCINIO.stato(a, (L.tirStore.data.a || {})[a.id] || {}) : null; return { id: a.id, n: a.n, cfu: a.cfu, completato: !!(s && s.completato) }; });
    } catch (e) { att = []; }
    // la tesi con CFU propri (non collegata all'esame «Prova finale», che conta già): una volta sola
    try { if (window.TESI && window.PIANO && window.PIANO.st) att = att.concat(window.TESI.perConti(window.PIANO.st.lavori, P.esami || {}).filter(x => x.cfu > 0).map(x => ({ id: x.id, n: x.n, cfu: x.cfu, completato: x.completato, tesi: true }))); } catch (e) { /* senza piano: niente tesi */ }
    // appello fissato (dal piano, se c'è), periodo indicativo, tentativi: tutto dal piano; senza piano, quello del profilo
    const PI = window.PIANO, esami = {};
    for (const [k, e] of Object.entries(P.esami || {})) {
      let d = e.exam || '', per = '';
      try { if (PI && PI.E && PI.E[k]) { d = PI.dateOf(k) || ''; per = PI.periodoDi ? PI.periodoDi(k) : ''; } } catch (x) { /* piano non pronto */ }
      esami[k] = Object.assign({}, e, { exam: d, periodo: per });
    }
    let tent = []; try { tent = (PI && PI.st && PI.st.tentativi) || []; } catch (x) { tent = []; }
    return { superati: P.superati || [], esami, ordine: P.ordine || [], attivita: att, cfuTotali: P.cfuTotali, tentativi: tent };
  }
  const tappeOra = () => M.tappe(dati(), { oggi: oggi(), tentativi: tentativi() });

  const etich = t => t.tipo === 'universita' ? T('Laurea') : t.n;
  const gg = n => n === 0 ? T('oggi') : n === 1 ? T('domani') : T('fra') + ' ' + n + ' ' + T('giorni');
  function descr(t, senzaVoti) {
    const p = [];
    if (t.tipo === 'bandiera') p.push(T('Superato') + (!senzaVoti && t.voto ? ' · ' + (t.lode ? '30 e lode' : t.voto) : '') + (t.d ? ' · ' + dIt(t.d) : ''));
    else if (t.tipo === 'moduli') p.push(T('In parte') + ' · ' + t.fatti + ' ' + T('di') + ' ' + t.tutti + ' ' + T('moduli'));
    else if (t.tipo === 'prossimo') p.push(T('Prossimo esame') + (t.d ? ' · ' + dIt(t.d) + (t.giorni >= 0 ? ' · ' + gg(t.giorni) : '') : t.periodo ? ' · ' + T('periodo indicativo') : ''));
    else if (t.tipo === 'cartello') p.push(T('Appello fissato') + ' · ' + dIt(t.d) + (t.giorni >= 0 ? ' · ' + gg(t.giorni) : ''));
    else if (t.tipo === 'nuvola') p.push(T('Periodo indicativo, nessuna data certa'));
    else if (t.tipo === 'paletto') p.push(T('Senza data'));
    else if (t.tipo === 'tentativo') p.push(T('Non superato') + (t.d ? ' · ' + dIt(t.d) : ''));
    else if (t.tipo === 'rifugio' || t.tipo === 'tenda') p.push(T(t.nota));
    else if (t.tipo === 'universita') p.push(t.fatto ? T('Traguardo raggiunto') : T('Il traguardo') + (t.nota ? ' · ' + t.nota : ''));
    if (t.cfu) p.push(String(t.cfu).replace('.', ',') + ' CFU');
    return p.join(' · ');
  }
  // dove porta «Apri»: la pagina dell'esame, il tirocinio, la tesi
  function apri(t) {
    if (t.k && (t.tipo !== 'universita')) return { href: (window.PAGINA_LAVORO ? window.PAGINA_LAVORO.href(t.k) : '#esame/' + encodeURIComponent(t.k)), testo: T("Apri l'esame") };
    if (t.tesi && t.att) return { href: window.LAVORI ? window.LAVORI.href(t.att) : '#dafare', testo: T('Apri la tesi') };
    if (t.tipo === 'rifugio') return { href: '#tirocinio', testo: T('Apri il tirocinio') };
    return null;
  }
  function scheda(t) {
    if (!t) return '';
    const d = dati(), tot = parseFloat(d.cfuTotali) || 0, a = apri(t);
    const righe = [];
    if (t.tipo === 'bandiera' && t.voto) righe.push([T('Voto'), t.lode ? '30 e lode' : t.voto]);
    if (t.d) righe.push([T('Data'), dIt(t.d) + (!t.fatto && t.giorni >= 0 ? ' · ' + gg(t.giorni) : '')]);
    else if (t.periodo) righe.push([T('Periodo indicativo'), t.periodo.split('-').reverse().join('/')]);
    if (t.tipo === 'moduli') righe.push([T('Moduli superati'), t.fatti + ' ' + T('di') + ' ' + t.tutti]);
    if (t.cfu) righe.push(['CFU', String(t.cfu).replace('.', ',')]);
    righe.push([T('Avanzamento'), t.cum + (tot ? ' ' + T('di') + ' ' + tot : '') + ' CFU']);
    return `<div class="mp-scheda card" role="region" aria-label="${H(etich(t))}"><h3>${H(etich(t))}</h3><p class="small mut">${H(descr(t))}</p>`
      + `<dl class="mp-dl">${righe.map(([k, v]) => `<dt>${H(k)}</dt><dd>${H(v)}</dd>`).join('')}</dl>`
      + (a ? `<p><a class="btn sm" href="${H(a.href)}">${H(a.testo)}</a></p>` : '') + `</div>`;
  }

  /* ---------- disegno ---------- */
  function svg(T0, st, idSel, senzaVoti) {
    const d = dati(), L = st === 'linea' ? M.linea(T0, d.cfuTotali) : M.montagna(T0);
    let h = `<svg class="mp-svg mp-${st}" viewBox="0 0 ${L.W} ${L.H}" width="${L.W}" height="${L.H}" role="img" aria-labelledby="mpTit"><title id="mpTit">${H(T('Mappa del percorso'))}</title>`;
    if (st === 'montagna') {
      h += PAES ? PAES.disegna(L.W, L.H, M.zone(d.cfuTotali), false, L.confini, L) : '';
      // il sentiero: pieno fin dove sei arrivato, leggero dopo (si forma solo dove cammini)
      if (L.sent && L.sent.length > 1) {
        const i0 = M.qui(T0), fin = i0 >= 0 && L.P[i0] ? (L.P[i0].t.tipo === 'universita' ? L.sent.length - 1 : L.P[i0].s || 0) : 0;
        const d = A => 'M' + A.map(p => p[0] + ' ' + p[1]).join(' L');
        h += `<path d="${d(L.sent)}" class="mp-sent-b"/><path d="${d(L.sent)}" class="mp-sent mp-sent-dopo"/>`;
        if (fin > 0) h += `<path d="${d(L.sent.slice(0, fin + 1))}" class="mp-sent mp-sent-fatto"/>`;
      }
    } else {
      // asse dei CFU, una linea che sale: piena fin dove sei, tratteggiata dopo
      h += `<path d="M40 ${L.H - 40} H${L.W - 20}" class="mp-asse"/><text x="40" y="22" class="mp-txt">${H(T('CFU'))} · ${L.top}</text>`;
      const i0 = M.qui(T0);
      if (i0 >= 0) h += `<path d="M40 ${L.H - 40} L${L.P.slice(0, i0 + 1).map(p => p.x + ' ' + p.y).join(' L')}" class="mp-lpiena"/>`;
      if (i0 < L.P.length - 1) h += `<path d="M${L.P.slice(Math.max(0, i0)).map(p => p.x + ' ' + p.y).join(' L')}" class="mp-lvuota"/>`;
    }
    L.P.forEach((p, i) => {
      const t = senzaVoti && t0(p.t), sel = p.t.id === idSel, u = t || p.t;
      h += `<g class="mp-tappa mp-${u.tipo}${u.fatto ? ' fatto' : ''}${sel ? ' sel' : ''}" data-mp="${i}" transform="translate(${p.x} ${p.y})${st === 'linea' ? ' scale(.8)' : ''}" tabindex="-1">`
        + `<circle r="22" class="mp-colpo"/>${(SIMB[u.tipo] || SIMB.paletto)(u)}<title>${H(etich(u) + ' — ' + descr(u, senzaVoti))}</title>`
        + (st === 'montagna' ? `<text y="${u.tipo === 'universita' ? -26 : 32}" class="mp-txt mp-etich" text-anchor="middle">${H(corto(etich(u), 14))}</text>` : '')
        + `</g>`;
    });
    const i = Math.max(0, T0.findIndex(t => t.id === idSel)), q = L.P[i] || L.P[0];
    if (q) h += `<g class="mp-chi" style="transform:translate(${q.x - 24}px,${q.y - 10}px)">${NEURONE}</g>`;
    h += '<g class="mp-festa" aria-hidden="true"></g></svg>';
    return { h, L };
  }
  // per l'immagine senza voti: la tappa senza voto e senza lode
  const t0 = t => t.tipo === 'bandiera' ? Object.assign({}, t, { voto: '', lode: false }) : t;

  let sel = null, TT = [];
  function render() {
    const box = $('pfMappa'); if (!box) return;
    TT = tappeOra();
    if (!TT.length) {
      box.innerHTML = `<p class="mut">${H(T('La mappa del percorso si disegna quando aggiungi i tuoi esami.'))} <a href="#esami">${H(T('Aggiungi gli esami'))}</a></p>`;
      return;
    }
    if (!sel || !TT.some(t => t.id === sel)) { const i = M.qui(TT); sel = (TT[Math.max(0, i)] || TT[0]).id; }
    const st = stile(), S = svg(TT, st, sel);
    box.innerHTML = `<div class="mp-bar row"><div class="mp-stili" role="group" aria-label="${H(T('Aspetto della mappa'))}">`
      + `<button type="button" class="btn sm" data-mps="montagna" aria-pressed="${st === 'montagna'}">${H(T('Montagna'))}</button>`
      + `<button type="button" class="btn sm" data-mps="linea" aria-pressed="${st === 'linea'}">${H(T('Linea'))}</button></div>`
      + `<label class="small mp-tent-l"><input type="checkbox" data-mptent="1"${tentativi() ? ' checked' : ''}> ${H(T('Mostra i tentativi non superati'))}</label>`
      + `<span class="mp-salva"><label class="small"><input type="checkbox" data-mpvoti="1"> ${H(T('con i voti'))}</label> <button type="button" class="btn sm" data-mpsalva="1">${H(T('Salva come immagine'))}</button></span></div>`
      + `<div class="mp-scroll" data-stile="${st}">${S.h}</div>`
      + `<p class="small mut mp-qui" aria-live="polite">${H(etich(TT.find(t => t.id === sel)))} · ${H(descr(TT.find(t => t.id === sel)))}</p>`
      + `<div class="mp-schedabox">${scheda(TT.find(t => t.id === sel))}</div>`
      + `<details class="mp-elenco"><summary class="small">${H(T('Le tappe in elenco'))}</summary><ol>`
      + TT.map((t, i) => `<li><button type="button" class="lnk" data-mpi="${i}" aria-current="${t.id === sel ? 'step' : 'false'}">${H(etich(t))}</button> <span class="small mut">${H(descr(t))}</span></li>`).join('')
      + `</ol></details>`;
    // sul telefono la montagna si guarda dal basso: si parte in fondo
    // (dopo che la pagina si è mostrata: prima non ha misure)
    const i = TT.findIndex(t => t.id === sel), p = S.L.P[i];
    const centra = () => {
      const sc = box.querySelector('.mp-scroll'); if (!sc) return;
      if (st === 'montagna') sc.scrollTop = sc.scrollHeight;
      // se la mappa è più larga dello schermo, si apre centrata sul personaggio
      if (p && sc.scrollWidth > sc.clientWidth) sc.scrollLeft = Math.max(0, p.x / S.L.W * sc.scrollWidth - sc.clientWidth / 2);
    };
    centra(); setTimeout(centra, 60);
    window.dispatchEvent(new Event('memoria-mappa'));
  }
  function vai(i, daClic) {
    const t = TT[i]; if (!t) return;
    sel = t.id;
    const box = $('pfMappa'), g = box && box.querySelector(`.mp-tappa[data-mp="${i}"]`), chi = box && box.querySelector('.mp-chi');
    if (!g || !chi) { render(); return; }
    const m = /translate\(([-\d.]+) ([-\d.]+)\)/.exec(g.getAttribute('transform'));
    chi.style.transform = `translate(${(+m[1]) - 24}px,${(+m[2]) - 10}px)`;
    box.querySelectorAll('.mp-tappa.sel').forEach(x => x.classList.remove('sel')); g.classList.add('sel');
    box.querySelectorAll('[data-mpi]').forEach(b => b.setAttribute('aria-current', b.dataset.mpi === String(i) ? 'step' : 'false'));
    const q = box.querySelector('.mp-qui'); if (q) q.textContent = etich(t) + ' · ' + descr(t);
    const sb = box.querySelector('.mp-schedabox'); if (sb) sb.innerHTML = scheda(t);
    if (daClic && t.tipo === 'bandiera') festa(t, +m[1], +m[2]);
  }
  // coriandoli una volta sola per esame superato
  function festa(t, x, y) {
    let F = []; try { F = JSON.parse(LS && LS.getItem(KF) || '[]'); } catch (e) { F = []; }
    if (F.includes(t.id)) return false;
    F.push(t.id); if (LS) LS.setItem(KF, JSON.stringify(F));
    const g = $('pfMappa').querySelector('.mp-festa'); if (!g || fermo()) return true;
    const C = ['mp-c1', 'mp-c2', 'mp-c3', 'mp-c4'];
    g.innerHTML = Array.from({ length: 24 }, (_, i) => { const a = i / 24 * Math.PI * 2, r = 26 + (i % 5) * 9; return `<rect x="${x}" y="${y}" width="5" height="8" class="mp-cor ${C[i % 4]}" style="--dx:${Math.round(Math.cos(a) * r)}px;--dy:${Math.round(Math.sin(a) * r - 18)}px;--r:${i * 37}deg"/>`; }).join('');
    setTimeout(() => { g.innerHTML = ''; }, 1400);
    return true;
  }
  // PNG: copia l'SVG con i colori di adesso scritti dentro, lo disegna su un canvas e lo scarica
  function salva(conVoti) {
    const box = $('pfMappa'); if (!box || !TT.length) return;
    // l'immagine si disegna a parte: senza voti (scelta di partenza) o con i voti
    const tmp = document.createElement('div'); tmp.id = 'pfMappaImg'; tmp.style.cssText = 'position:absolute;left:-99999px;top:0';
    box.appendChild(tmp); tmp.innerHTML = svg(TT, stile(), sel, !conVoti).h;
    const s = tmp.querySelector('svg');
    const c = s.cloneNode(true), orig = s.querySelectorAll('*'), cop = c.querySelectorAll('*');
    orig.forEach((el, i) => { const cs = getComputedStyle(el); ['fill', 'stroke', 'stroke-width', 'opacity', 'font-size', 'font-family', 'font-weight', 'stroke-dasharray'].forEach(k => { const v = cs.getPropertyValue(k); if (v) cop[i].setAttribute(k, v); }); });
    const bg = getComputedStyle(document.body).backgroundColor || '#fff';
    c.insertAdjacentHTML('afterbegin', `<rect width="100%" height="100%" fill="${bg}"/>`);
    c.querySelectorAll('.mp-festa').forEach(x => x.remove());
    const vb = (s.getAttribute('viewBox') || '0 0 720 400').split(/\s+/).map(Number), VB = { width: vb[2], height: vb[3] }; tmp.remove();
    if (typeof URL.createObjectURL !== 'function') return c;
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(c)], { type: 'image/svg+xml' }));
    const img = new Image();
    img.onload = () => {
      const k = 2, cv = document.createElement('canvas'); cv.width = VB.width * k; cv.height = VB.height * k;
      const x = cv.getContext('2d'); x.scale(k, k); x.drawImage(img, 0, 0); URL.revokeObjectURL(url);
      cv.toBlob(b => { if (!b) return; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'percorso.png'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); });
    };
    img.src = url;
    return c;
  }
  document.addEventListener('click', e => {
    const box = $('pfMappa'); if (!box || !box.contains(e.target)) return;
    const s = e.target.closest('[data-mps]'); if (s) { if (LS) LS.setItem(KS, s.dataset.mps); render(); renderHome(); return; }
    if (e.target.closest('[data-mpsalva]')) { const v = box.querySelector('[data-mpvoti]'); salva(!!(v && v.checked)); return; }
    const g = e.target.closest('[data-mp]'); if (g) { vai(+g.dataset.mp, true); return; }
    const b = e.target.closest('[data-mpi]'); if (b) vai(+b.dataset.mpi, true);
  });

  document.addEventListener('change', e => {
    const t = e.target;
    if (t.matches && t.matches('[data-mptent]')) { if (LS) LS.setItem(KT, t.checked ? '1' : '0'); render(); renderHome(); return; }
    if (t.id === 'impMappa') { if (LS) LS.setItem(KS, t.value === 'linea' ? 'linea' : 'montagna'); render(); renderHome(); return; }
    if (t.id === 'impFermo') { if (LS) LS.setItem(KA, t.checked ? '1' : '0'); applicaFermo(); }
  });
  // Impostazioni › Aspetto: la scelta della mappa e «Ferma le animazioni» mostrano lo stato di adesso
  function impostazioni() {
    const m = $('impMappa'), f = $('impFermo');
    if (m) m.value = stile(); if (f) f.checked = (LS && LS.getItem(KA)) === '1';
  }
  // Home: la stessa mappa in piccolo (paesaggio semplice, tappe senza nomi), porta al Profilo
  function renderHome() {
    const box = $('hMappa'); if (!box) return;
    // la mappa degli esami in Home solo nella modalità Studente (PhD e Curiosi la vedono, se la usano, nel Profilo)
    const modo = (window.LAB && window.LAB.mode) || 'studente';
    if (modo !== 'studente') { box.hidden = true; box.innerHTML = ''; return; }
    const T0 = tappeOra();
    box.hidden = !T0.length; if (!T0.length) { box.innerHTML = ''; return; }
    const es = T0.filter(t => t.k && t.tipo !== 'tentativo'), fatti = es.filter(t => t.fatto).length, q = M.qui(T0);
    const lab = T('Mappa del percorso') + ': ' + fatti + ' ' + T('di') + ' ' + es.length + ' ' + T('esami superati');
    let fig;
    if (stile() === 'linea') {
      const L = M.linea(T0, dati().cfuTotali), i0 = Math.max(0, q);
      fig = `<svg viewBox="0 0 ${L.W} ${L.H}" width="100%" height="120" preserveAspectRatio="none" aria-hidden="true"><path d="M40 ${L.H - 40} H${L.W - 20}" class="mp-asse"/>`
        + `<path d="M${L.P.slice(0, i0 + 1).map(p => p.x + ' ' + p.y).join(' L')}" class="mp-lpiena"/>`
        + L.P.map(p => `<circle cx="${p.x}" cy="${p.y}" r="7" class="mp-pt ${p.t.fatto ? (p.t.lode ? 'oro' : 'fatto') : p.t.tipo === 'moduli' ? 'parte' : ''}"/>`).join('') + `</svg>`;
    } else {
      const L = M.montagna(T0), i0 = q >= 0 ? q : 0, p0 = L.P[i0];
      // una finestra alta 300 intorno al personaggio (un po' sotto il centro: si vede dove sei e la salita dopo)
      const vh = Math.min(L.H, 300), vy = Math.round(Math.max(0, Math.min(L.H - vh, (p0 ? p0.y : L.H) - vh * 0.6)));
      fig = `<svg viewBox="0 ${vy} ${L.W} ${vh}" width="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true" class="mp-mini">`
        + (PAES ? PAES.disegna(L.W, L.H, M.zone(dati().cfuTotali), true, L.confini, L) : '')
        + (L.sent && L.sent.length > 1 ? `<path d="M${L.sent.map(p => p[0] + ' ' + p[1]).join(' L')}" class="mp-sent-b"/><path d="M${L.sent.map(p => p[0] + ' ' + p[1]).join(' L')}" class="mp-sent"/>` : '')
        + L.P.map(p => `<g transform="translate(${p.x} ${p.y}) scale(.9)" class="mp-tappa mp-${p.t.tipo}${p.t.fatto ? ' fatto' : ''}">${(SIMB[p.t.tipo] || SIMB.paletto)(p.t)}</g>`).join('')
        + (p0 ? `<g transform="translate(${p0.x - 22} ${p0.y - 12})">${NEURONE}</g>` : '') + `</svg>`;
    }
    box.innerHTML = `<a class="mp-home" href="#profilo" aria-label="${H(lab)}">${fig}<span class="small mut">${fatti} ${H(T('di'))} ${es.length} ${H(T('esami superati'))}</span></a>`;
    window.dispatchEvent(new Event('memoria-mappa'));
  }

  window.MAPPAUI = { render, renderHome, vai, festa, salva, dati, scheda, tappe: () => TT };
  const via = () => { render(); renderHome(); impostazioni(); };
  window.addEventListener('hashchange', () => { if (!location.hash || /^#(profilo|home|impostazioni)/.test(location.hash)) via(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', via); else via();
})();
