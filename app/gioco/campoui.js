/* Il campo nella pagina (PLAN-12, punto 7). Si carica solo con il gioco acceso (web/gioco/avvio.js).
   Si apre: dal falò sulla mappa (accanto al personaggio, dove finisce il ripasso di oggi), da «il campo ti aspetta» alla
   fine del ripasso, dallo zaino. Logica in web/gioco/campo.js. Niente studio, niente inviti a studiare. */
(function () {
  'use strict';
  const G = window.GIOCO, C = window.GIOCO_CAMPO;
  if (!G || !C) return;
  const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
  const studente = () => !window.LAB || !window.LAB.mode || window.LAB.mode === 'studente';
  const PV = () => window.PRIVATO;
  const ID = 'campo-posto';
  // che cosa c'è al campo, dai dati veri (solo lettura)
  function dati() {
    const s = G.stato(), NSP = window.NS_PROFILE || {}, E = (window.PIANO && window.PIANO.E) || {};
    const bandiere = studente() ? (NSP.superati || []).filter(x => x && x.k).map(x => ({ k: x.k, n: x.n || x.k, c: (E[x.k] && E[x.k].c) || '#d4a017' })) : [];
    const DD = window.GIOCO_DUBBIARIO, DB = window.GIOCO_DUBBI;
    let amici = []; try { amici = DD ? DD.tutti().filter(d => d.stato === 'amico').map(d => ({ key: d.key, specie: d.specie, nome: (s.amici[d.key] && s.amici[d.key].nome) || T(DB.NOMI[d.specie]) })) : []; } catch (e) { amici = []; }
    let compagni = []; try { const pv = PV(); compagni = pv && pv.dati && !pv.dati().cifrato ? (pv.dati().compagni || []).filter(c => !c.salutato).map(c => ({ id: c.id, nome: c.nome, pers: c.pers })) : []; } catch (e) { compagni = []; }
    return { oggetti: Object.keys(s.oggetti || {}), bandiere, amici, compagni };
  }
  const posto = () => { const pv = PV(); if (!pv || !pv.dati) return null; const d = pv.dati(); if (d.cifrato && !window.PRIVATO_APERTO) return { chiuso: true }; return (d.campo || []).find(x => x.id === ID) || null; };
  // un altro mondo può avere il suo cielo, la sua terra e la sua tenda (web/gioco/mondi.js, «campo»); arredo, amici e posto vuoto sono gli stessi
  const altrove = () => (window.GIOCO_MONDI && window.GIOCO_MONDI.parte('campo')) || null;
  // un pezzo dell'arredo
  function pezzo(p) {
    let fig = '', nome = '';
    if (p.tipo === 'oggetto' && window.GIOCO_OGGETTI) { fig = window.GIOCO_OGGETTI.disegno(p.ogg, (G.stato().oggetti[p.ogg] || {}).liv).replace(/<svg viewBox="-12 -12 24 24" width="40" height="40"/, '<svg x="-12" y="-12" viewBox="-12 -12 24 24" width="24" height="24"'); nome = window.GIOCO_OGGETTI.nome(p.ogg); }
    else if (p.tipo === 'bandiera') { fig = `<path d="M0 10 V-12" class="gcm-asta"/><path d="M0 -12 L13 -7 L0 -2 Z" fill="${H(/^#[0-9a-f]{6}$/i.test(p.c) ? p.c : '#d4a017')}" class="gcm-bandiera"/>`; nome = p.nome; }
    else if (p.tipo === 'amico' && window.GIOCO_DUBBI) { fig = `<g transform="scale(.7)">${window.GIOCO_DUBBI.SVG[p.specie] || window.GIOCO_DUBBI.SVG.nebbiolo}</g>`; nome = p.nome; }
    else if (p.tipo === 'compagno' && window.GIOCO_PERSONAGGI) { fig = `<g transform="scale(.5)">${window.GIOCO_PERSONAGGI.svg(p.pers || {}, 'seduto', {})}</g>`; nome = p.nome; }
    return `<g class="gcm-pezzo" tabindex="0" role="button" data-gcid="${H(p.id)}" transform="translate(${p.x} ${p.y})" aria-label="${H(nome)}"><title>${H(nome)}</title><rect x="-14" y="-14" width="28" height="28" class="gcm-area"/>${fig}</g>`;
  }
  function scena() {
    const s = G.stato(), P = window.GIOCO_PERSONAGGI, ps = posto(), M = altrove();
    const pz = C.pezzi(dati(), s.campo && s.campo.pos);
    const falo = `<g class="gcm-falo" transform="translate(${C.FALO.x} ${C.FALO.y})" aria-hidden="true"><path d="M-16 8 L16 2 M-16 2 L16 8" class="gcm-legna"/><path d="M0 -20 Q10 -8 6 2 Q0 6 -6 2 Q-10 -8 0 -20 Z" class="gcm-fiamma"/><path d="M0 -10 Q4 -4 2 1 Q0 3 -2 1 Q-4 -4 0 -10 Z" class="gcm-fiamma2"/></g>`;
    const tenda = `<g transform="translate(${C.TENDA.x} ${C.TENDA.y})" aria-hidden="true"><path d="M-34 30 L0 -22 L34 30 Z" class="gcm-tenda"/><path d="M0 -22 L-8 30 M0 -22 L8 30" class="gcm-asta"/><path d="M-8 30 L0 8 L8 30 Z" class="gcm-ingresso"/></g>`;
    const io = P ? `<g transform="translate(${C.SEDUTO.x} ${C.SEDUTO.y - 8}) scale(.8)" aria-hidden="true">${P.svg(s.pers, 'seduto')}</g>` : '';
    let vuoto;
    if (ps && ps.chiuso) vuoto = `<circle r="18" class="gcm-posto"/>`;
    else if (ps && ps.foto) vuoto = `<clipPath id="gcClip"><circle r="18"/></clipPath><image href="${H(ps.foto)}" x="-18" y="-18" width="36" height="36" clip-path="url(#gcClip)" preserveAspectRatio="xMidYMid slice"/><circle r="18" class="gcm-posto pieno"/>`;
    else if (ps && ps.t) vuoto = `<circle r="18" class="gcm-posto pieno"/><text y="34" text-anchor="middle" class="gcm-scritta">${H(ps.t.length > 20 ? ps.t.slice(0, 19) + '…' : ps.t)}</text>`;
    else vuoto = `<circle r="18" class="gcm-posto"/>`;
    const postoG = `<g class="gcm-vuoto" tabindex="0" role="button" data-gcposto="" transform="translate(${C.POSTO.x} ${C.POSTO.y})" aria-label="${H(T('Il posto vuoto'))}"><title>${H(T('Il posto vuoto'))}</title>${vuoto}</g>`;
    if (M) return `<svg class="gcm-scena ${M.classe()}" viewBox="0 0 ${C.W} ${C.HH}" role="group" aria-label="${H(T('Il campo'))}">${M.sfondo(C)}${falo}${io}${postoG}${pz.map(pezzo).join('')}</svg>`;
    return `<svg class="gcm-scena" viewBox="0 0 ${C.W} ${C.HH}" role="group" aria-label="${H(T('Il campo'))}"><rect width="${C.W}" height="${C.HH}" class="gcm-cielo"/><path d="M0 100 Q90 80 180 96 T360 90 V${C.HH} H0 Z" class="gcm-prato"/>${tenda}${falo}${io}${postoG}${pz.map(pezzo).join('')}</svg>`;
  }
  let dlg = null, aperto = false, modulo = false;
  function postoHtml() {
    if (!modulo) return '';
    const ps = posto();
    if (ps && ps.chiuso) return `<p class="small">${H(T('Chiuse con il codice.'))}</p>`;
    const tipo = (ps && ps.tipo) || 'riga';
    return `<form class="gcm-form" data-gcform><fieldset><legend>${H(T('Il posto vuoto'))}</legend>
      <div class="row">${[['riga', 'Una riga'], ['nome', 'Un nome'], ['foto', 'Una foto']].map(([v, l]) => `<label class="small"><input type="radio" name="gctipo" value="${v}"${tipo === v ? ' checked' : ''}> ${H(T(l))}</label>`).join('')}</div>
      <input name="gct" maxlength="200" value="${H((ps && ps.t) || '')}" aria-label="${H(T('Il posto vuoto'))}">
      <label class="btn sm">${H(T('Scegli una foto'))}<input type="file" accept="image/*" data-gcfoto hidden></label>
      <p class="small mut">${H(T('Resta su questo dispositivo, come le lettere.'))}</p>
      <div class="row"><button type="submit" class="btn sm pri">${H(T('Metti'))}</button>${ps ? `<button type="button" class="btn sm" data-gctogli>${H(T('Togli'))}</button>` : ''}</div></fieldset></form>`;
  }
  function disegna() {
    if (!dlg) return;
    const f = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.gcid : null;
    dlg.innerHTML = `<div class="row"><h2>${H(T('Il campo'))}</h2><span class="sp"></span><button type="button" class="btn sm" data-gcchiudi>${H(T('Chiudi'))}</button></div>`
      + scena() + `<p class="small mut">${H(T('Trascina le cose, oppure usa le frecce.'))}</p><div class="row"><button type="button" class="btn sm" data-gcordine>${H(T('Rimetti in ordine'))}</button></div>` + postoHtml();
    if (f) { const el = [...dlg.querySelectorAll('[data-gcid]')].find(x => x.dataset.gcid === f); if (el) el.focus(); }
  }
  function apri() {
    if (!G.acceso()) return;
    if (!dlg) { dlg = document.createElement('dialog'); dlg.className = 'gi gcm'; dlg.setAttribute('aria-label', T('Il campo')); document.body.append(dlg); dlg.addEventListener('close', () => { aperto = false; }); }
    modulo = false; disegna(); aperto = true;
    if (!dlg.open) { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); }
  }
  function chiudi() { if (dlg) { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); } aperto = false; }
  const salvaPos = (id, x, y) => G.cambia(s => { s.campo = { pos: C.muovi(s.campo && s.campo.pos, id, x, y), mod: Date.now() }; return s; });
  // spostare: mouse e dito (pointer), tastiera (frecce)
  let tira = null;
  const punto = (svg, e) => { const m = svg.getScreenCTM && svg.getScreenCTM(); if (!m || !svg.createSVGPoint) return null; const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(m.inverse()); };
  document.addEventListener('pointerdown', e => { const g = e.target.closest && e.target.closest('.gcm .gcm-pezzo'); if (!g) return; tira = { g, id: g.dataset.gcid }; if (g.setPointerCapture) try { g.setPointerCapture(e.pointerId); } catch (x) { /* niente */ } e.preventDefault(); });
  document.addEventListener('pointermove', e => { if (!tira) return; const q = punto(tira.g.ownerSVGElement, e); if (!q) return; const [x, y] = C.dentro(q.x, q.y); tira.g.setAttribute('transform', `translate(${x} ${y})`); tira.x = x; tira.y = y; });
  document.addEventListener('pointerup', () => { if (tira && tira.x != null) salvaPos(tira.id, tira.x, tira.y); tira = null; });
  document.addEventListener('keydown', e => {
    const g = e.target.closest && e.target.closest('.gcm .gcm-pezzo');
    if (g) {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return;
      e.preventDefault(); const p = C.pezzi(dati(), G.stato().campo.pos).find(x => x.id === g.dataset.gcid); if (!p) return;
      const passo = e.shiftKey ? 24 : 6; salvaPos(p.id, p.x + d[0] * passo, p.y + d[1] * passo); return;
    }
    const v = e.target.closest && e.target.closest('[data-gcposto],[data-gcampo]'); if (v && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); v.click(); }
  });
  document.addEventListener('click', e => {
    const t = e.target; if (!t.closest) return;
    if (t.closest('[data-gcampo]')) { e.preventDefault(); apri(); return; }
    if (!dlg || !dlg.contains(t)) return;
    if (t.closest('[data-gcchiudi]')) { chiudi(); return; }
    if (t.closest('[data-gcordine]')) { G.cambia(s => { s.campo = { pos: {}, mod: Date.now() }; return s; }); return; }
    if (t.closest('[data-gcposto]')) { modulo = !modulo; disegna(); return; }
    if (t.closest('[data-gctogli]')) { const pv = PV(); if (pv) pv.cambia(d => { d.campo = (d.campo || []).filter(x => x.id !== ID); d.via[ID] = 0; delete d.via[ID]; }); return; }
  });
  let foto = '';
  document.addEventListener('change', async e => {
    const t = e.target; if (!t.matches || !t.matches('[data-gcfoto]') || !t.files || !t.files[0]) return;
    try { foto = window.GIOCO_LETTERE && window.GIOCO_LETTERE.fotoPulita ? await window.GIOCO_LETTERE.fotoPulita(t.files[0]) : ''; } catch (er) { foto = ''; }
    const r = dlg && dlg.querySelector('input[name="gctipo"][value="foto"]'); if (r) r.checked = true;
  });
  document.addEventListener('submit', e => {
    const f = e.target; if (!f.matches || !f.matches('[data-gcform]')) return;
    e.preventDefault();
    const tipo = (f.querySelector('input[name="gctipo"]:checked') || {}).value || 'riga', testo = f.querySelector('input[name="gct"]').value.trim();
    const pv = PV(); if (!pv) return;
    const prima = posto() || {};
    const voce = C.pulisciPosto({ tipo, t: testo, foto: tipo === 'foto' ? (foto || prima.foto || '') : '' });
    if (!voce) return;
    pv.cambia(d => { d.campo = (d.campo || []).filter(x => x.id !== ID).concat([Object.assign({ id: ID, mod: Date.now() }, voce)]); });
    foto = ''; modulo = false;
  });
  // sulla mappa: il falò accanto al personaggio, dove finisce il ripasso di oggi
  function sullaMappa(L, qui) {
    const p = L.P[Math.max(0, qui)] || L.P[0]; if (!p) return '';
    const x = Math.max(20, Math.min(L.W - 20, p.x - 44)), y = p.y + 14;
    return `<g class="gi-tocco gcm-mappa" tabindex="0" role="button" data-gcampo="" aria-label="${H(T('Il campo'))}" transform="translate(${x} ${y})"><title>${H(T('Il campo'))}</title><rect x="-14" y="-16" width="28" height="28" class="gi-area"/><path d="M-8 6 L8 2 M-8 2 L8 6" class="gcm-legna"/><path d="M0 -10 Q5 -4 3 1 Q0 3 -3 1 Q-5 -4 0 -10 Z" class="gcm-fiamma"/></g>`;
  }
  const ridisegna = () => { if (aperto) disegna(); };
  window.addEventListener('memoria-gioco', ridisegna);
  window.addEventListener('memoria-privato', ridisegna);
  window.GIOCO_CAMPO_UI = { apri, chiudi, sullaMappa, scena, dati };
})();
