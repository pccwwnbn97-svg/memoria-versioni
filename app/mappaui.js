/* Mappa del percorso, disegno: in cima al Profilo (scheda Riepilogo) e, piccola, nella Home (PLAN-6, punto 1).
   Due viste, un solo interruttore, uguale nel Profilo e nella Home (interruttore()): «Semplice», una linea che sale con i CFU,
   e «Completa», la montagna, con il gioco se è acceso. Danno le stesse informazioni di studio: la scheda della tappa e l'elenco
   sono gli stessi. Cambiare vista è solo un modo di guardare: non accende, non spegne e non cambia nessun dato.
   Paesaggio, personaggio e simboli stanno in web/mappa/ (SVG fatto a mano); dati e posizioni in web/mappa.js.
   La mappa usa tutta la larghezza e si apre dove sei arrivato: se è più grande dello schermo se ne vede una finestra intorno
   alla tappa scelta (inquadra()), senza uno scorrimento suo; «Vedi tutta la mappa» la mostra intera.
   Clic su una tappa (o Invio dall'elenco): il personaggio ci va e si apre la scheda, accanto (sotto se non c'è spazio).
   «Mostra i tentativi non superati» è spento di partenza. «Salva come immagine» → PNG, con o senza voti.
   Con «Ferma le animazioni» (Impostazioni) o «riduci movimento» del sistema niente movimento. */
(function () {
  const M = window.MAPPA; if (!M) return;
  const $ = i => document.getElementById(i);
  const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
  const LS = (() => { try { return window.localStorage; } catch (e) { return null; } })();
  const KS = 'memoria.mappaStile', KF = 'memoria.mappaFesta', KT = 'memoria.mappaTentativi', KA = 'memoria.fermaAnimazioni';
  const fermo = () => (LS && LS.getItem(KA)) === '1' || !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const stile = () => (LS && LS.getItem(KS)) === 'linea' ? 'linea' : 'montagna';
  const interruttore = () => `<div class="mp-stili" role="group" aria-label="${H(T('Aspetto della mappa'))}">` + [['linea', 'Semplice'], ['montagna', 'Completa']].map(([k, t]) => `<button type="button" data-mps="${k}" aria-pressed="${stile() === k}">${H(T(t))}</button>`).join('') + '</div>';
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
    try { if (window.TESI && window.PIANO && window.PIANO.st) { const mie = new Set(window.PIANO.lavori.tutti('tesi').map(v => v.id)), conta = new Set((P.attivita || []).filter(a => a.cfu > 0 && a.lavoro).map(a => a.lavoro)); att = att.concat(window.TESI.perConti(window.PIANO.st.lavori, P.esami || {}).filter(x => x.cfu > 0 && mie.has(x.id) && !conta.has(x.id)).map(x => ({ id: x.id, n: x.n, cfu: x.cfu, completato: x.completato, tesi: true }))); } } catch (e) { /* senza piano: niente tesi */ }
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

  const etich = t => t.tipo === 'universita' ? T('Laurea') : t.n + (t.anno ? ' (' + t.anno + ')' : '');
  // il nome intero, su più righe (al massimo 12 lettere per riga): niente tagli, niente nomi attaccati (PLAN-12, punto 9)
  function righe(s, max) {
    const R = []; let r = '';
    // una parola più lunga della riga va a capo con il trattino
    const parole = []; for (const p of String(s || '').split(/\s+/).filter(Boolean)) { let q = p; while (q.length > max + 1) { parole.push(q.slice(0, max - 1) + '-'); q = q.slice(max - 1); } parole.push(q); }
    for (const p of parole) { if (r && (r + ' ' + p).length > max) { R.push(r); r = p; } else r = r ? r + ' ' + p : p; }
    if (r) R.push(r);
    // un nome lunghissimo si ferma alla quarta riga: intero sta nella scheda, nell'elenco e passando sopra
    if (R.length > 4) { R.length = 4; R[3] = R[3].slice(0, max - 1).replace(/[\s-]+$/, '') + '…'; }
    return R;
  }
  const nomeSvg = (u, y) => { const R = righe(etich(u), 12), su = u.tipo === 'universita'; return `<text y="${su ? y - (R.length - 1) * 12 : y}" class="mp-txt mp-etich" text-anchor="middle">${R.map((r, i) => `<tspan x="0" dy="${i ? 12 : 0}">${H(r)}</tspan>`).join('')}</text>`; };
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
    if (t.tipo === 'rifugio' || (t.tipo === 'tenda' && !t.tesi)) return { href: '#tirocinio', testo: T('Apri il tirocinio') };
    return null;
  }
  // gli argomenti dell'esame per livello di padronanza: le stesse parole nelle due viste, con il gioco o senza
  const LIVELLI = [['solido', 'Solido'], ['costruzione', 'In costruzione'], ['fragile', 'Fragile'], ['inizio', 'Da iniziare']];
  function argomenti(t) {
    const PI = window.PIANO, PD = window.PADRONANZA; if (!t.k || t.fatto || t.tipo === 'tentativo' || !PI || !PI.E || !PI.E[t.k] || !PD) return [];
    const per = {}; for (const u of PI.E[t.k].u || []) { if (!u || !u[2]) continue; let l = 'inizio'; try { l = PD.livello(PI.st, u[2], oggi()).liv; } catch (e) { /* senza prove */ } if (l === 'pochi') l = 'inizio'; (per[l] = per[l] || []).push(u[0]); }
    return LIVELLI.filter(([l]) => per[l]).map(([l, n]) => [n, per[l]]);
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
    for (const [n, L] of argomenti(t)) righe.push([T(n), L.length === 1 ? T('1 argomento') : L.length + ' ' + T('argomenti')]);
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
        + `<circle r="22" class="mp-colpo"/>${(SIMB[u.finale && SIMB.tenda ? 'tenda' : u.tipo] || SIMB.paletto)(u)}<title>${H(etich(u) + ' — ' + descr(u, senzaVoti))}</title>`
        + (st === 'montagna' ? nomeSvg(u, u.tipo === 'universita' ? -26 : 32) : '')
        + `</g>`;
    });
    const i = Math.max(0, T0.findIndex(t => t.id === idSel)), q = L.P[i] || L.P[0];
    if (q) h += `<g class="mp-chi" style="transform:translate(${q.x - 24}px,${q.y - 10}px)">${NEURONE}</g>`;
    h += '<g class="mp-festa" aria-hidden="true"></g></svg>';
    return { h, L };
  }
  // per l'immagine senza voti: la tappa senza voto e senza lode
  const t0 = t => t.tipo === 'bandiera' ? Object.assign({}, t, { voto: '', lode: false }) : t;

  let sel = null, TT = [], LL = null, tutta = false, occhio = null, zm = 1, vist = null, tappaVista = '';
  // la parte di mappa che si vede: tutta la larghezza, alta poco più di mezzo schermo, con la tappa scelta dentro
  function inquadra() {
    const box = $('pfMappa'), sc = box && box.querySelector('.mp-scroll'), s = sc && sc.querySelector('svg'), i = TT.findIndex(t => t.id === sel), p = LL && LL.P[i];
    const cw = sc ? sc.clientWidth : 0; if (!s || !p) return;
    s.querySelectorAll('.mp-tappa').forEach((g, j) => { if (j === i) g.setAttribute('aria-current', 'step'); else g.removeAttribute('aria-current'); });
    box.querySelectorAll('[data-mpva]').forEach(v => { v.disabled = !TT[i + +v.dataset.mpva]; });
    s.removeAttribute('width'); s.removeAttribute('height');   // le proporzioni sono quelle della finestra, non del disegno intero
    if (!cw) return;
    const vw = Math.min(LL.W, cw / (stile() === 'linea' ? .8 : .95)), alto = sc.closest('.zm-pieno') ? window.innerHeight - 90 : Math.max(340, Math.min(620, window.innerHeight * .62)), vh = Math.min(LL.H, alto * vw / cw);
    const intera = vw >= LL.W - 1 && vh >= LL.H - 1, x = Math.max(0, Math.min(LL.W - vw, p.x - vw / 2)), y = Math.max(0, Math.min(LL.H - vh, p.y - vh * .55));
    // 100% = la misura di sempre; cambiando tappa resta l'ingrandimento e si va sulla tappa
    const D = { x: 0, y: 0, w: LL.W, h: LL.H }, b0 = tutta || intera ? D : { x, y, w: vw, h: vh }, metti = () => s.setAttribute('viewBox', [vist.x, vist.y, vist.w, vist.h].map(v => Math.round(v * 10) / 10).join(' ')), ZO = window.ZOOM;
    if (!ZO) { vist = b0; metti(); } else {
      const fx = (p.x - b0.x) / b0.w, fy = (p.y - b0.y) / b0.h, chi = [sel, tutta, cw, LL.W].join(); if (chi !== tappaVista || !vist) { vist = ZO.finestra(b0, zm, fx, fy, D); tappaVista = chi; } metti();
      ZO.su(sc, { z: zm, min: 1, sempre: !intera && !tutta, scala: (z, x1, y1) => { zm = z; const w = b0.w / z; vist = ZO.finestra(vist, vist.w / w, x1, y1, D); metti(); }, sposta: (dx, dy) => { const k = vist.w / (sc.clientWidth || 1); vist = ZO.finestra(Object.assign({}, vist, { x: vist.x - dx * k, y: vist.y - dy * k }), 1, 0, 0, D); metti(); } });
    }
    const b = box.querySelector('[data-mptutta]'); if (b) { b.hidden = intera; b.setAttribute('aria-pressed', String(tutta)); b.textContent = T(tutta ? 'Torna a dove sei' : 'Vedi tutta la mappa'); }
  }
  function render() {
    const box = $('pfMappa'); if (!box) return;
    TT = tappeOra();
    if (!TT.length) {
      box.innerHTML = `<p class="mut">${H(T('La mappa del percorso si disegna quando aggiungi i tuoi esami.'))} <a href="#esami">${H(T('Aggiungi gli esami'))}</a></p>`;
      return;
    }
    if (!sel || !TT.some(t => t.id === sel)) { const i = M.qui(TT); sel = (TT[Math.max(0, i)] || TT[0]).id; }
    const st = stile(), S = svg(TT, st, sel), io = TT.find(t => t.id === sel); LL = S.L;
    box.innerHTML = `<div class="mp-bar row">${interruttore()}`
      + `<label class="small mp-tent-l"><input type="checkbox" data-mptent="1"${tentativi() ? ' checked' : ''}> ${H(T('Mostra i tentativi non superati'))}</label>`
      + `<span class="mp-salva"><button type="button" class="btn sm" data-condividi="ma">${H(T('Condividi'))}</button></span></div>`
      + `<div class="mp-corpo"><div class="mp-carta" data-zroot="1"><div class="mp-zb">${window.ZOOM ? window.ZOOM.barra() : ''}</div><div class="mp-scroll" data-stile="${st}">${S.h}</div></div>`
      + `<div class="mp-lato"><div class="row mp-passi"><button type="button" class="btn sm" data-mpva="-1">${H(T('Tappa prima'))}</button><button type="button" class="btn sm" data-mpva="1">${H(T('Tappa dopo'))}</button><button type="button" class="btn sm" data-mptutta="1" aria-pressed="${tutta}" hidden>${H(T('Vedi tutta la mappa'))}</button></div>`
      + `<p class="occsr mp-qui" aria-live="polite">${H(etich(io))} · ${H(descr(io))}</p><div class="mp-schedabox">${scheda(io)}</div></div></div>`
      + `<details class="mp-elenco"><summary class="small">${H(T('Le tappe in elenco'))}</summary><ol>`
      + TT.map((t, i) => { const A = argomenti(t); return `<li><button type="button" class="lnk" data-mpi="${i}" aria-current="${t.id === sel ? 'step' : 'false'}">${H(etich(t))}</button> <span class="small mut">${H(descr(t))}</span>${A.length ? `<div class="small mp-liv">${A.map(([n, L]) => `<b>${H(T(n))}:</b> ${L.map(H).join(', ')}`).join(' · ')}</div>` : ''}</li>`; }).join('')
      + `</ol></details>`;
    inquadra(); setTimeout(inquadra, 60);   // dopo che la pagina si è mostrata: prima non ha misure
    if (window.ResizeObserver) { if (occhio) occhio.disconnect(); occhio = new window.ResizeObserver(inquadra); occhio.observe(box.querySelector('.mp-carta')); }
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
    inquadra();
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
  // PNG: copia l'SVG con i colori di adesso scritti dentro e lo disegna su un canvas (esce da «Condividi»)
  function disegno(conVoti) {
    const box = $('pfMappa'); if (!box || !TT.length) throw new Error('nessuna mappa');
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
    c.dataset.w = VB.width; c.dataset.h = VB.height; return c;
  }
  const png = conVoti => new Promise((ok, no) => {
    const c = disegno(conVoti), VB = { width: +c.dataset.w, height: +c.dataset.h };
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(c)], { type: 'image/svg+xml' }));
    const img = new Image();
    img.onload = () => {
      const k = 2, cv = document.createElement('canvas'); cv.width = VB.width * k; cv.height = VB.height * k;
      const x = cv.getContext('2d'); x.scale(k, k); x.drawImage(img, 0, 0); URL.revokeObjectURL(url);
      cv.toBlob(b => { if (b) ok(b); else no(new Error('immagine')); });
    };
    img.onerror = () => { URL.revokeObjectURL(url); no(new Error('immagine')); };
    img.src = url;
  });
  // cambiare vista: solo questo dispositivo e solo il disegno
  function cambia(v) { if (LS) LS.setItem(KS, v === 'linea' ? 'linea' : 'montagna'); render(); renderHome(); }
  document.addEventListener('click', e => {
    const s = e.target.closest && e.target.closest('[data-mps]');
    if (s) { const dove = s.closest('#hMappa') ? '#hMappa' : '#pfMappa'; e.preventDefault(); cambia(s.dataset.mps); const b = document.querySelector(`${dove} [data-mps="${s.dataset.mps}"]`); if (b) b.focus({ preventScroll: true }); return; }
    const box = $('pfMappa'); if (!box || !box.contains(e.target)) return;
    const v = e.target.closest('[data-mpva]'); if (v) { vai(TT.findIndex(t => t.id === sel) + +v.dataset.mpva, true); return; }
    if (e.target.closest('[data-mptutta]')) { tutta = !tutta; inquadra(); return; }
    const g = e.target.closest('[data-mp]'); if (g) { vai(+g.dataset.mp, true); return; }
    const b = e.target.closest('[data-mpi]'); if (b) vai(+b.dataset.mpi, true);
  });

  document.addEventListener('change', e => {
    const t = e.target;
    if (t.matches && t.matches('[data-mptent]')) { if (LS) LS.setItem(KT, t.checked ? '1' : '0'); render(); renderHome(); return; }
    if (t.id === 'impFermo') { if (LS) LS.setItem(KA, t.checked ? '1' : '0'); applicaFermo(); }
  });
  // Impostazioni › Aspetto: «Ferma le animazioni» mostra lo stato di adesso
  function impostazioni() {
    const f = $('impFermo'); if (f) f.checked = (LS && LS.getItem(KA)) === '1';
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
      const px = p => (p.x / L.W * 100).toFixed(2), py = p => (p.y / L.H * 100).toFixed(2), via = A => 'M' + A.map(p => px(p) + ' ' + py(p)).join(' L');
      fig = `<span class="mp-lmini" aria-hidden="true"><svg viewBox="0 0 100 100" width="100%" height="100%" preserveAspectRatio="none"><path d="M0 96 H100" class="mp-asse"/><path d="${via(L.P.slice(0, i0 + 1))}" class="mp-lpiena"/><path d="${via(L.P.slice(i0))}" class="mp-lvuota"/></svg>`
        + L.P.map((p, i) => `<i style="left:${px(p)}%;top:${py(p)}%" class="mp-pt ${p.t.fatto ? (p.t.lode ? 'oro' : 'fatto') : p.t.tipo === 'moduli' ? 'parte' : ''}${i === i0 ? ' qui' : ''}"></i>`).join('') + '</span>';
    } else {
      const L = M.montagna(T0), i0 = q >= 0 ? q : 0, p0 = L.P[i0];
      // una finestra alta 300 intorno al personaggio (un po' sotto il centro: si vede dove sei e la salita dopo)
      const vh = Math.min(L.H, 300), vy = Math.round(Math.max(0, Math.min(L.H - vh, (p0 ? p0.y : L.H) - vh * 0.6)));
      const f = p0 ? (p0.y - vy) / vh : .5, alto = f > .6 ? 'YMax' : f < .35 ? 'YMin' : 'YMid';   // tagliando, il personaggio resta dentro
      fig = `<svg viewBox="0 ${vy} ${L.W} ${vh}" width="100%" preserveAspectRatio="xMid${alto} slice" aria-hidden="true" class="mp-mini">`
        + (PAES ? PAES.disegna(L.W, L.H, M.zone(dati().cfuTotali), true, L.confini, L) : '')
        + (L.sent && L.sent.length > 1 ? `<path d="M${L.sent.map(p => p[0] + ' ' + p[1]).join(' L')}" class="mp-sent-b"/><path d="M${L.sent.map(p => p[0] + ' ' + p[1]).join(' L')}" class="mp-sent"/>` : '')
        + L.P.map(p => `<g transform="translate(${p.x} ${p.y}) scale(.9)" class="mp-tappa mp-${p.t.tipo}${p.t.fatto ? ' fatto' : ''}">${(SIMB[p.t.tipo] || SIMB.paletto)(p.t)}</g>`).join('')
        + (p0 ? `<g transform="translate(${p0.x - 22} ${p0.y - 12})">${NEURONE}</g>` : '') + `</svg>`;
    }
    box.innerHTML = `<a class="mp-home" href="#profilo" aria-label="${H(lab)}">${fig}<span class="small mut">${fatti} ${H(T('di'))} ${es.length} ${H(T('esami superati'))}</span></a>${interruttore()}`;
    window.dispatchEvent(new Event('memoria-mappa'));
  }

  // il disegno della montagna come testo SVG, senza voti se non chiesti (per il libro del gioco, PLAN-12, punto 8)
  const immagine = (conVoti, conTentativi) => { const T0 = (TT.length ? TT : tappeOra()).filter(t => conTentativi || t.tipo !== 'tentativo'); return T0.length ? svg(T0, 'montagna', null, !conVoti).h : ''; };
  window.MAPPAUI = { stile, cambia, interruttore, render, renderHome, vai, festa, png, disegno, dati, scheda, tappe: () => TT, immagine };
  const via = () => { render(); renderHome(); impostazioni(); };
  window.addEventListener('hashchange', () => { if (!location.hash || /^#(profilo|home|impostazioni)/.test(location.hash)) via(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', via); else via();
})();
