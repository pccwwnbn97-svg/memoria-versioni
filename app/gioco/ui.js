/* Il gioco nella pagina (PLAN-7, punti 6-14): si carica solo con il gioco acceso (web/gioco/avvio.js).
   - Il personaggio nella Home (accanto al saluto) e sulla mappa al posto del neurone: lo stesso del ponte.
   - Lo zaino si apre toccando il personaggio: personaggio (specie, nome, colore), oggetti trovati, Dubbiario, lettera.
   - Gli oggetti arrivano dopo una sessione (mai durante), al massimo uno al giorno (GIOCO_STATO.aggiorna);
     sul personaggio compare un segno, niente notifiche. Mappa, luci e oggetti degli esami: solo nella modalità Studente.
   Legge i dati dello studio e non li cambia mai: scrive solo nello stato del gioco. */
(function () {
  'use strict';
  const G = window.GIOCO, GS = window.GIOCO_STATO;
  if (!G || !GS) return;
  const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
  const $ = id => document.getElementById(id);
  const P = () => window.GIOCO_PERSONAGGI, O = () => window.GIOCO_OGGETTI;
  const studente = () => !window.LAB || !window.LAB.mode || window.LAB.mode === 'studente';
  // un mondo con fatti suoi (web/gioco/mondi.js, «fatti»: il deserto) fa arrivare gli oggetti come in montagna
  const daMondo = () => { const w = window.GIOCO_MONDI && window.GIOCO_MONDI.attivo(); return !studente() && w && w.modo === window.LAB.mode && w.fatti || null; };
  const KV = 'memoria.zainoVisto';
  const LS = (() => { try { return window.localStorage; } catch (e) { return null; } })();
  let inSessione = false;

  // consegna: dopo una sessione, al massimo uno al giorno (solo Studente: gli oggetti vengono dagli esami e dallo studio)
  function consegna() {
    if (!G.acceso() || !(studente() || daMondo()) || !window.GIOCO_FATTI) return null;
    // prima la scena di oggi: il giorno della 14 o della 16 non arriva niente altro
    const SC = window.GIOCO_SCENE; let quieto = false;
    if (!inSessione && SC) { try { SC.oggi(); quieto = SC.quieto(); } catch (e) { quieto = false; } }
    let r; try { r = GS.aggiorna(G.stato(), Object.assign(window.GIOCO_FATTI.fatti(G.oggi()), !studente() && daMondo() ? daMondo()() : {}), G.oggi(), { inSessione, quieto }); } catch (e) { return null; }
    if (JSON.stringify(r.stato) !== JSON.stringify(G.stato())) G.cambia(() => r.stato);
    if (window.GIOCO_INIZIO && !G.stato().scena) window.GIOCO_INIZIO.risveglio();
    return r;
  }
  window.addEventListener('piano-phase', e => { const i = +e.detail; inSessione = i >= 0 && i < 5; if (i === 5) setTimeout(() => { consegna(); casa(); }, 0); });

  // gli oggetti già visti nello zaino (su questo dispositivo): il segno c'è finché non si apre
  const visti = () => { const v = LS ? LS.getItem(KV) : null; return v == null ? null : v.split(',').filter(Boolean); };
  const nuovo = () => { const v = visti(); const GL = window.GIOCO_LETTERE; return (!!v && Object.keys(G.stato().oggetti).some(k => !v.includes(k))) || !!(GL && GL.novita && (studente() || daMondo()) && GL.novita()); };
  const visto = () => { if (LS) LS.setItem(KV, Object.keys(G.stato().oggetti).join(',')); };
  function figura(stato) { const p = P(); return p && p.svg ? p.svg(G.stato().pers, stato) : ''; }

  // Home: il personaggio accanto al saluto; si tocca e si apre lo zaino
  function casa() {
    const h = $('hHello'); if (!h) return;
    let b = document.querySelector('.gi-chi-casa');
    if (!G.acceso()) { if (b) b.remove(); return; }
    if (visti() === null) visto();   // la prima volta niente segno: tutto è arrivato insieme, senza feste
    if (!b) { b = document.createElement('button'); b.type = 'button'; b.className = 'gi gi-chi-casa'; b.dataset.giZaino = '1'; h.parentNode.insertBefore(b, h); }
    const n = nuovo(), nome = P() ? P().nome(G.stato().pers) : '';
    b.setAttribute('aria-label', T('Apri lo zaino') + ' · ' + nome + (n ? ' · ' + T('c\'è qualcosa di nuovo') : ''));
    b.innerHTML = `<svg viewBox="-30 -32 60 58" width="56" height="54" aria-hidden="true">${figura(n ? 'contento' : 'fermo')}${n ? '<circle cx="20" cy="-22" r="4" class="gi-nuovo"/>' : ''}</svg>`;
  }
  // mappa: il personaggio scelto al posto del neurone (anche nella mappa piccola della Home)
  function mappa() {
    if (!G.acceso() || !studente()) return;
    for (const g of document.querySelectorAll('#pfMappa .mp-chi, #hMappa .mp-chi')) {
      const vicini = window.COMPAGNI && window.COMPAGNI.accantoHtml ? window.COMPAGNI.accantoHtml() : '';   // compagni che preparano lo stesso esame
      const chiave = JSON.stringify(G.stato().pers) + vicini;
      if (g.dataset.gi === chiave) continue;
      g.innerHTML = `<g transform="translate(0 -6) scale(.75)" class="gi-chi-mappa" tabindex="0" role="button" data-gi-zaino="1" aria-label="${H(T('Apri lo zaino'))}">${figura('fermo')}${vicini}</g>`;
      g.dataset.gi = chiave;
    }
  }

  // lo zaino
  let dlg = null;
  function bussola() {
    const PI = window.PIANO, PD = window.PADRONANZA; if (!PI || !PD) return null;
    const sup = new Set(((window.MAPPAUI && window.MAPPAUI.dati().superati) || []).map(x => x.k));
    for (const [k, e] of Object.entries(PI.E || {})) {
      if (sup.has(k)) continue;
      for (const t of (e && e.u) || []) { if (!t || !t[2]) continue; let l; try { l = PD.livello(PI.st, t[2], G.oggi()).liv; } catch (er) { continue; } if (l === 'fragile') return { k, n: t[0] }; }
    }
    return null;
  }
  function oggettiHtml() {
    if (!studente() && !daMondo()) return '';
    const s = G.stato(), O1 = O(); if (!O1) return '';
    const L = GS.OGGETTI.filter(k => s.oggetti[k]);
    if (!L.length) return '';
    return `<h3>${H(T('Nello zaino'))}</h3><ul class="gz-ogg">` + L.map(k => {
      const o = s.oggetti[k];
      let extra = '';
      if (k === 'sasso') extra = `<button type="button" class="btn sm" data-gz-sasso>${H(T('Buttalo'))}</button><span class="small gz-sasso" aria-live="polite"></span>`;
      if (k === 'bussola') { const b = bussola(); const href = b && window.ESAME && window.ESAME.href ? window.ESAME.href(b.k) : b ? '#esame/' + encodeURIComponent(b.k) : '';
        extra = b ? `<p class="small">${H(b.n)}</p><a class="btn sm pri" href="${H(href)}" data-gz-chiudi>${H(T('Ripassa'))}</a>` : ''; }
      return `<li>${O1.disegno(k, o.liv)}<div><b>${H(O1.nome(k))}</b><p class="small">${H(O1.righe(k, o.liv))}</p>${extra}</div></li>`;
    }).join('') + '</ul>';
  }
  function personaggioHtml() {
    const p = P(); if (!p) return '';
    const s = G.stato();
    return `<details class="gz-pers"><summary>${H(T('Il tuo personaggio'))}</summary>
      <div class="gz-scelte" role="radiogroup" aria-label="${H(T('Personaggio'))}">${p.SCELTE.map(k => `<button type="button" role="radio" aria-checked="${s.pers.tipo === k}" data-gz-tipo="${k}" aria-label="${H(T(p.specie(k).nome))}"><svg viewBox="-30 -32 60 58" width="48" height="46" aria-hidden="true">${p.svg({ tipo: k, colore: s.pers.tipo === k ? s.pers.colore : '' }, 'fermo', {})}</svg><span class="small">${H(T(p.specie(k).nome))}</span></button>`).join('')}</div>
      <label>${H(T('Nome'))} <input data-gz-nome maxlength="40" value="${H(s.pers.nome)}" placeholder="${H(T(p.specie(s.pers.tipo).nome))}"></label>
      <div class="gz-colori" role="radiogroup" aria-label="${H(T('Colore'))}">${p.COLORI.map((c, i) => `<button type="button" role="radio" aria-checked="${s.pers.colore === c}" data-gz-colore="${c}" aria-label="${H(T('Colore #').replace('#', i + 1))}" style="background:${c}"></button>`).join('')}</div></details>`;
  }
  function zainoHtml() {
    const s = G.stato();
    return `<div class="gz-testa"><svg viewBox="-30 -32 60 58" width="84" height="80" aria-hidden="true">${figura('contento')}</svg><h2>${H(P() ? P().nome(s.pers) : '')}</h2><span class="sp"></span><button type="button" class="btn sm" data-gz-chiudi>${H(T('Chiudi'))}</button></div>`
      + (window.GIOCO_VETTA && window.GIOCO_VETTA.zaino ? window.GIOCO_VETTA.zaino() : '')
      + `<p class="gz-rifugio"><button type="button" class="btn sm" data-rf-apri="">${H(T('Rifugio'))}</button>${window.GIOCO_CAMPO_UI ? ` <button type="button" class="btn sm" data-gcampo="">${H(T('Il campo'))}</button>` : ''}${window.GIOCO_LIBRO && window.GIOCO_LIBRO.apri ? ` <button type="button" class="btn sm" data-lbapri="">${H(T('Il libro'))}</button>` : ''}</p>`
      + oggettiHtml()
      + (window.GIOCO_MISSIONI_UI ? window.GIOCO_MISSIONI_UI.zaino() : '')
      + (window.GIOCO_LETTERE && window.GIOCO_LETTERE.zainoHtml ? window.GIOCO_LETTERE.zainoHtml() : '')
      + (window.GIOCO_SCENE && window.GIOCO_SCENE.pagine ? window.GIOCO_SCENE.pagine() : '')
      + (window.COMPAGNI && window.COMPAGNI.zaino ? window.COMPAGNI.zaino() : '')
      + (window.GIOCO_DUBBIARIO ? window.GIOCO_DUBBIARIO.zaino() : '')
      + personaggioHtml();
  }
  function apri() {
    if (!dlg) { dlg = document.createElement('dialog'); dlg.className = 'gi gi-zaino'; dlg.setAttribute('aria-label', T('Zaino')); document.body.append(dlg); }
    dlg.innerHTML = zainoHtml();
    if (!dlg.open) { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); }
    visto(); casa();
  }
  function chiudi() { if (dlg) { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); } }
  const ridisegna = () => { if (dlg && dlg.open) { const ap = dlg.querySelector('.gz-pers') && dlg.querySelector('.gz-pers').open; dlg.innerHTML = zainoHtml(); if (ap) dlg.querySelector('.gz-pers').open = true; } };
  document.addEventListener('click', e => {
    const t = e.target.closest ? e.target : null; if (!t) return;
    if (t.closest('[data-gi-zaino]')) { e.preventDefault(); apri(); return; }
    if (t.closest('[data-gz-chiudi]')) { chiudi(); return; }
    if (t.closest('[data-gz-sasso]')) { const s = dlg.querySelector('.gz-sasso'); if (s) s.textContent = T('Pesa poco. Tienilo'); return; }
    const tipo = t.closest('[data-gz-tipo]'); if (tipo) { G.cambia(s => { s.pers.tipo = tipo.dataset.gzTipo; s.pers.mod = Date.now(); }); ridisegna(); casa(); mappa(); return; }
    const col = t.closest('[data-gz-colore]'); if (col) { G.cambia(s => { s.pers.colore = col.dataset.gzColore; s.pers.mod = Date.now(); }); ridisegna(); casa(); mappa(); }
  });
  document.addEventListener('keydown', e => { const g = e.target.closest && e.target.closest('g[data-gi-zaino]'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); apri(); } });
  document.addEventListener('change', e => { if (e.target.matches && e.target.matches('[data-gz-nome]')) { const v = e.target.value; G.cambia(s => { s.pers.nome = v; s.pers.mod = Date.now(); }); casa(); } });

  function tutto() { if (!document.defaultView) return; casa(); mappa(); }
  function avvia() {
    if (window.GIOCO_PONTE) window.GIOCO_PONTE.avvia();
    if (window.GIOCO_MAPPA) window.GIOCO_MAPPA.avvia();
    if (window.GIOCO_MAPPA_MONDO) window.GIOCO_MAPPA_MONDO.avvia();
    window.addEventListener('memoria-mappa', () => mappa());
    window.addEventListener('memoria-gioco', () => { tutto(); if (!G.acceso()) chiudi(); });
    window.addEventListener('hashchange', () => setTimeout(tutto, 0));
    consegna(); tutto();
  }
  window.GIOCO_UI = { avvia, apri, chiudi, consegna, bussola };
})();
