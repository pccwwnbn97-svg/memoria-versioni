/* Le pagine trovate (PLAN-8, punto 3; docs/GIOCO.md, 3, aggiunta).
   - Cinque fogli lungo il sentiero, allo 0, 20, 45, 70 e 100% dei CFU. I primi quattro firmati «Me…» con la firma
     strappata; il quinto «Me». Solo modalità Studente.
   - Trovati studiando: un foglio sul sentiero della mappa, nel punto in cui si è passata la soglia; toccato, si legge e va
     nello zaino. Chi arriva a metà trova i fogli già passati piegati nello zaino, senza annunci. L'ultimo solo in vetta.
   - L'app non spiega mai chi li ha scritti.
   - La firma non si traduce: è scritta a mano, «Me…» in tutte le lingue (in italiano e in inglese è «me»; ovunque sono le
     prime lettere di Memoria). Chi usa un lettore di schermo sente «Firma strappata: Me…», senza spiegazioni.
   - Il giorno della scena 14 o 16 nessun foglio nuovo sul sentiero: aspetta il giorno dopo.
   Puro: trovati(fatti, stato, oggi). */
(function (root, f) { const S = f(); if (typeof module === 'object' && module.exports) module.exports = S; else root.GIOCO_FOGLI = S; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const D = /^\d{4}-\d{2}-\d{2}$/;
  const FOGLI = [
    { id: 'a', soglia: 0, righe: ['Se leggi questo, sei già più avanti di ieri.', 'Il sasso tienilo. Non chiedermi perché.'] },
    { id: 'b', soglia: 20, righe: ['Di notte qui si sentono delle voci.', 'Non cacciarle. Chiedi come si chiamano.'] },
    { id: 'c', soglia: 45, righe: ['Il ponte balla. Ballava anche a me.', 'Guarda l\'asse dopo, non il fiume.'] },
    { id: 'd', soglia: 70, righe: ['Se trovi delle impronte, non correre per raggiungerle.', 'Vanno alla tua velocità.'] },
    { id: 'e', soglia: 100, righe: ['Ho finito il foglio.', 'Il resto lo sai.'] },
  ];
  const FIRMA = 'Me…', FIRMA_FINE = 'Me';
  /* F: { superati: [{k, d, cfu}], cfuTotali, laurea }; s: stato del gioco (inizio, fogli); opz: { quieto }
     → nuovi: [{ id, d, come: 'sentiero' | 'zaino' | 'vetta', k? (esame con cui si è passata la soglia) }] */
  function trovati(F, s, oggi, opz) {
    const out = [], gia = (s && s.fogli) || {}, inizio = D.test((s && s.inizio) || '') ? s.inizio : oggi;
    const tot = +F.cfuTotali || 0;
    const sup = (F.superati || []).filter(x => x && x.k).slice().sort((a, b) => String(a.d || '0').localeCompare(String(b.d || '0')));
    for (const f of FOGLI) {
      if (gia[f.id]) continue;
      if (f.id === 'e') { if (F.laurea) out.push({ id: 'e', d: oggi, come: 'vetta' }); continue; }
      let quando = '', k = '';
      if (f.soglia === 0) quando = sup.some(x => (x.d || '0') < inizio) ? '0' : inizio;   // chi è arrivato con esami superati: era già passato
      else if (tot > 0) { let c = 0; for (const x of sup) { c += +x.cfu || 0; if (c * 100 >= f.soglia * tot) { quando = x.d || '0'; k = x.k; break; } } }
      if (!quando) continue;
      const prima = quando < inizio;
      if (!prima && opz && opz.quieto) continue;
      out.push({ id: f.id, d: oggi, come: prima ? 'zaino' : 'sentiero', k });
    }
    return out;
  }
  const api = { FOGLI, FIRMA, FIRMA_FINE, trovati };
  if (typeof window === 'undefined' || !window.document) return api;

  /* ---------- nel browser ---------- */
  const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
  const G = window.GIOCO; if (!G) return api;
  const studente = () => !window.LAB || !window.LAB.mode || window.LAB.mode === 'studente';
  const foglio = id => FOGLI.find(f => f.id === id);
  function aggiorna() {
    if (!G.acceso() || !studente() || !window.GIOCO_FATTI) return;
    let F; try { F = window.GIOCO_FATTI.fatti(G.oggi()); } catch (e) { return; }
    const s = G.stato(); if (!s.inizio) return;
    const quieto = !!(window.GIOCO_SCENE && window.GIOCO_SCENE.quieto && window.GIOCO_SCENE.quieto());
    const N = trovati(F, s, G.oggi(), { quieto });
    if (N.length) G.cambia(x => { x.fogli = x.fogli || {}; for (const n of N) if (!x.fogli[n.id]) x.fogli[n.id] = { d: n.d, come: n.come, k: n.k || '', letto: false }; return x; });
  }
  // il foglio, scritto a mano; la firma non si traduce
  function carta(id) {
    const f = foglio(id), fine = id === 'e';
    return `<div class="gf-carta${fine ? ' gf-fine' : ''}"><p class="gf-t">${f.righe.map(r => H(T(r))).join('<br>')}</p>
      <p class="gf-firma" translate="no"><span aria-hidden="true">${fine ? FIRMA_FINE : FIRMA}</span>${fine ? '' : '<span class="gf-strappo" aria-hidden="true"></span>'}<span class="vh">${H(T(fine ? 'Firma' : 'Firma strappata'))}: ${fine ? FIRMA_FINE : FIRMA}</span></p></div>`;
  }
  let dlg = null;
  function leggi(id) {
    if (!dlg) { dlg = document.createElement('dialog'); dlg.className = 'gi gi-foglio-d'; document.body.append(dlg); }
    dlg.setAttribute('aria-label', T('Un foglio'));
    dlg.innerHTML = carta(id) + `<div class="row"><button type="button" class="btn" data-gf-chiudi="${H(id)}">${H(T('Chiudi'))}</button></div>`;
    if (!dlg.open) { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); }
    G.cambia(x => { if (x.fogli && x.fogli[id]) x.fogli[id].letto = true; return x; });
  }
  // sulla mappa: i fogli trovati sul sentiero e non ancora letti, dove si è passata la soglia
  function sullaMappa(L, TT) {
    if (!studente()) return '';
    const s = G.stato(), out = [];
    for (const [id, x] of Object.entries(s.fogli || {})) {
      if (x.come !== 'sentiero' || x.letto) continue;
      let pt = L.sent && L.sent[0];
      if (x.k) { const p = L.P.find(q => q.t && q.t.k === x.k); if (p && L.sent && p.s != null) pt = L.sent[Math.min(L.sent.length - 1, p.s + 3)] || [p.x, p.y]; }
      if (!pt) continue;
      const [px, py] = pt;
      out.push(`<g class="gi-foglio-t" data-gifoglio="${H(id)}" role="button" tabindex="0" aria-label="${H(T('Un foglio sul sentiero'))}" transform="translate(${px.toFixed(1)} ${(py - 12).toFixed(1)})"><rect x="-15" y="-15" width="30" height="30" class="gi-area"/><path d="M-7 -8 h11 l3 3 v13 h-14 Z" class="gf-icona"/><path d="M-4 -3 h7 M-4 0 h7 M-4 3 h5" class="gf-righe"/></g>`);
    }
    return out.join('');
  }
  // nello zaino, dentro «Le pagine»: i fogli letti si rileggono; quelli piegati si aprono qui
  function zaino() {
    if (!studente()) return '';
    const s = G.stato(), L = FOGLI.filter(f => s.fogli && s.fogli[f.id] && (f.id !== 'e' || s.fogli.e.letto));
    if (!L.length) return '';
    return `<ul class="gf-lista">${L.map(f => { const x = s.fogli[f.id];
      return x.letto ? `<li><details><summary>${H(T('Un foglio'))}</summary>${carta(f.id)}</details></li>`
        : `<li class="gf-piegato"><svg viewBox="0 0 40 30" width="40" height="30" aria-hidden="true"><path d="M4 6 h22 l8 6 v14 h-30 Z" class="gf-icona"/><path d="M26 6 v6 h8" class="gf-righe"/></svg><span>${H(T('Un foglio piegato'))}</span> <button type="button" class="btn sm" data-gf-apri="${H(f.id)}">${H(T('Aprilo'))}</button></li>`; }).join('')}</ul>`;
  }
  document.addEventListener('click', e => {
    const t = e.target.closest && e.target.closest('[data-gifoglio], [data-gf-apri], [data-gf-chiudi]'); if (!t) return;
    if (t.dataset.gifoglio) { leggi(t.dataset.gifoglio); return; }
    if (t.dataset.gfApri) { const id = t.dataset.gfApri; G.cambia(x => { if (x.fogli && x.fogli[id]) x.fogli[id].letto = true; return x; }); const li = t.closest('li'); if (li) li.outerHTML = `<li><details open><summary>${H(T('Un foglio'))}</summary>${carta(id)}</details></li>`; return; }
    if (t.dataset.gfChiudi) { if (dlg) { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); } if (window.GIOCO_MAPPA) window.GIOCO_MAPPA.strato(); }
  });
  document.addEventListener('keydown', e => { const g = e.target.closest && e.target.closest('[data-gifoglio]'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); leggi(g.dataset.gifoglio); } });
  const giro = () => { if (document.defaultView) { try { aggiorna(); } catch (er) { /* niente */ } } };
  window.addEventListener('memoria-mappa', giro);
  window.addEventListener('memoria-gioco', giro);
  setTimeout(giro, 0);
  return Object.assign(api, { aggiorna, sullaMappa, zaino, leggi, carta });
});
