/* La vetta (PLAN-8, punto 6; docs/GIOCO.md). Solo con la laurea vera (tutti gli esami e i CFU: web/gioco/fatti.js), solo Studente.
   - Il foglio «Ho finito il foglio. / Il resto lo sai.», poi le lettere, una alla volta: mentre si aprono la montagna si
     riaccende, una luce per lettera. L'ultima è la prima che hai scritto. Ognuna si può saltare (resta chiusa, si apre
     quando vuoi dallo zaino); si può uscire e riprendere dallo stesso punto.
   - Alla fine «Rispondi»: la risposta va nell'archivio privato («risposte») e diventa la prima lettera della montagna dopo
     (partenza «magistrale»), sigillata fino alla laurea.
   - Funziona con 0, 1 o 20 lettere, buste vuote, lettere già aperte. Un esame dopo la laurea, o una laurea segnata per
     sbaglio e poi tolta, non rompe niente: l'ordine è fissato quando si arriva, le lettere aperte restano aperte.
   Puro: ordine(lettere), passo(vetta, ids). */
(function (root, f) { const S = f(); if (typeof module === 'object' && module.exports) module.exports = S; else root.GIOCO_VETTA = S; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const D = /^\d{4}-\d{2}-\d{2}$/;
  // tutte le lettere, dalla più vecchia; la prima scritta va in fondo
  function ordine(L) {
    const A = (L || []).filter(x => x && x.id && D.test(x.scritta || '')).slice().sort((a, b) => a.scritta.localeCompare(b.scritta) || String(a.id).localeCompare(String(b.id)));
    if (A.length > 1) A.push(A.shift());
    return A.map(x => x.id);
  }
  // dove si riprende: la prima lettera dell'ordine fissato che c'è ancora (le cancellate si saltano da sole)
  function passo(v, esistono) {
    const ids = (v && v.ids) || [], ok = new Set(esistono || []);
    let i = Math.max(0, Math.min(ids.length, +(v && v.i) || 0));
    while (i < ids.length && !ok.has(ids[i])) i++;
    return i;
  }
  const api = { ordine, passo };
  if (typeof window === 'undefined' || !window.document) return api;

  /* ---------- nel browser ---------- */
  const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
  const G = window.GIOCO, PV = window.PRIVATO; if (!G || !PV) return api;
  const GL = () => window.GIOCO_LETTERE;
  const studente = () => !window.LAB || !window.LAB.mode || window.LAB.mode === 'studente';
  const oggi = () => G.oggi();
  // quelle del deserto si aprono davanti alla loro porta, non qui
  const lettere = () => (GL() && GL().tutte ? GL().tutte().filter(x => x.apre.t !== 'porta') : []);
  const q = d => { try { return new Date(d + 'T12:00:00').toLocaleDateString((window.I18N && window.I18N.lang) || 'it', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return d; } };
  PV.registra('risposte', x => { const t = String(x.testo == null ? '' : x.testo).slice(0, 20000); if (!D.test(x.scritta || '')) return null; return { testo: t, scritta: x.scritta, portata: !!x.portata }; });
  // la laurea vera di adesso (se era segnata per sbaglio e poi tolta, la vetta non c'è più; le lettere aperte restano aperte)
  const laurea = () => { try { return !!(window.GIOCO_FATTI && window.GIOCO_FATTI.fatti(oggi()).laurea); } catch (e) { return false; } };
  const pronta = () => G.acceso() && studente() && laurea();
  const v = () => G.stato().vetta || null;
  function cambiaV(fn) { G.cambia(s => { s.vetta = Object.assign({ d: oggi(), i: 0, ids: [], fatto: false }, s.vetta); fn(s.vetta); return s; }); }
  let dlg = null;
  function apri() {
    if (!pronta()) return;
    if (!v() || !v().ids || !v().ids.length && !v().visto) cambiaV(x => { x.ids = ordine(lettere()); x.i = 0; x.gia = lettere().filter(y => y.stato === 'aperta').map(y => y.id); });
    if (!dlg) { dlg = document.createElement('dialog'); dlg.className = 'gi-vetta-d'; document.body.append(dlg); }
    dlg.setAttribute('aria-label', T('La vetta'));
    if (!dlg.open) { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); }
    mostra();
  }
  // la montagna che si riaccende: una luce per lettera, accese quelle già passate
  function montagna(n, accese) {
    const N = Math.max(n, 1), pts = Array.from({ length: N }, (_, k) => { const t = N === 1 ? 0.5 : k / (N - 1), y = 118 - t * 88, mezza = (y - 12) / 113 * 95; return [100 + (k % 2 ? 0.45 : -0.45) * mezza, y]; });   // a zig-zag, dentro la montagna
    return `<svg viewBox="0 0 200 130" width="220" height="140" class="gv-monte" aria-hidden="true"><path d="M5 125 L100 12 L195 125 Z" class="gv-roccia"/><path d="M80 36 L100 12 L120 36 Q100 42 80 36 Z" class="gv-neve"/>${pts.map(([x, y], k) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${k < accese ? 4 : 2.5}" class="${k < accese ? 'gv-luce' : 'gv-spenta'}"/>`).join('')}</svg>`;
  }
  function mostra() {
    const s = v() || { ids: [], i: 0 }, L = lettere(), per = new Map(L.map(x => [x.id, x])), ids = s.ids || [];
    const i = passo(s, L.map(x => x.id)), fine = i >= ids.length;
    if (i !== (+s.i || 0)) cambiaV(x => { x.i = i; });
    const foglio = window.GIOCO_FOGLI && window.GIOCO_FOGLI.carta ? window.GIOCO_FOGLI.carta('e') : '';
    let corpo;
    if (!s.visto) corpo = `<p>${H(T('Sei in cima.'))}</p>${foglio}<div class="row"><button type="button" class="btn pri" data-gv="via">${H(T(ids.length ? 'Apri le lettere' : 'Avanti'))}</button><button type="button" class="btn" data-gv="esci">${H(T('Più tardi'))}</button></div>`;
    else if (!fine) {
      const x = per.get(ids[i]), ultima = i === ids.length - 1 && ids.length > 1;
      const vuota = !String(x.testo || '').trim() && !x.foto && !x.voce;
      corpo = `<p class="small mut">${H(T(ultima ? 'L\'ultima è la prima che hai scritto.' : 'Lettera # di #.').replace('#', i + 1).replace('#', ids.length))}</p>
        <p class="small">${H(T('Scritta il #.').replace('#', q(x.scritta)))}${x.domanda ? ' <i>' + H(T(x.domanda)) + '</i>' : ''}</p>
        <div class="gv-lettera">${vuota ? `<p class="mut">${H(T('Una busta vuota. Va bene anche così.'))}</p>` : `<p class="gv-testo">${H(x.testo || '').replace(/\n/g, '<br>')}</p>`}${x.foto ? `<img src="${H(x.foto)}" alt="${H(T('La foto della lettera'))}" class="gv-foto">` : ''}${x.voce ? `<audio controls src="${H(x.voce)}"></audio>` : ''}</div>
        ${x.stato === 'aperta' ? `<p class="small mut">${H(T('Questa l\'avevi già aperta.'))}</p>` : ''}
        <div class="row"><button type="button" class="btn pri" data-gv="avanti">${H(T('Avanti'))}</button><button type="button" class="btn" data-gv="salta">${H(T('Salta: resta chiusa'))}</button><button type="button" class="btn" data-gv="esci">${H(T('Mi fermo qui'))}</button></div>`;
      // aperta mentre la leggi (se era chiusa): la montagna si riaccende
      if (x.stato !== 'aperta' && GL() && GL().metti) GL().metti(Object.assign({}, x, { stato: 'aperta', aperta: oggi() }));
    } else {
      const risp = PV.pulisci(PV.dati()).risposte;
      corpo = `<p>${H(T(ids.length ? 'Le hai lette tutte.' : 'Non c\'erano lettere. La strada l\'hai fatta lo stesso.'))}</p>
        ${risp.length && s.fatto ? `<p class="small">${H(T('Hai risposto. La risposta ti aspetta all\'inizio della prossima montagna.'))}</p>` : `<label class="small">${H(T('Rispondi a chi eri quando hai iniziato.'))}<textarea data-gv-risp rows="6" autocomplete="off" spellcheck="true"></textarea></label>
        <div class="row"><button type="button" class="btn pri" data-gv="rispondi">${H(T('Rispondi'))}</button><button type="button" class="btn" data-gv="esci">${H(T('Più tardi'))}</button></div>`}
        ${Object.values(G.stato().scene || {}).some(x => x.n === 23 && x.s === 'vista') && window.GIOCO_ORIZZONTE ? window.GIOCO_ORIZZONTE.html() : ''}
        <div class="row"><button type="button" class="btn" data-gv="chiudi">${H(T('Chiudi'))}</button></div>`;
    }
    dlg.innerHTML = `<div class="gv-corpo">${montagna(ids.length, s.visto ? Math.min(i + (fine ? 0 : 1), ids.length) : 0)}<h2>${H(T('La vetta'))}</h2>${corpo}</div>`;
  }
  function chiudi() { if (dlg) { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); } if (window.GIOCO_MAPPA) window.GIOCO_MAPPA.strato(); }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-gv]'); if (!b) return;
    const a = b.dataset.gv;
    if (a === 'apri') { apri(); return; }
    if (!dlg || !dlg.contains(b)) return;
    if (a === 'via') { cambiaV(x => { x.visto = true; }); G.cambia(s => { if (s.fogli && s.fogli.e) s.fogli.e.letto = true; return s; }); mostra(); return; }   // il quinto foglio, letto in vetta
    if (a === 'avanti' || a === 'salta') {
      const s = v(), id = s.ids[passo(s, lettere().map(x => x.id))];
      // saltata: torna chiusa com'era (se era chiusa prima della vetta)
      if (a === 'salta') { const x = lettere().find(y => y.id === id); if (x && x.stato === 'aperta' && !(s.gia || []).includes(id) && GL()) GL().metti(Object.assign({}, x, { stato: 'sigillata', aperta: undefined })); }
      cambiaV(x => { x.i = passo(x, lettere().map(y => y.id)) + 1; }); mostra(); return;
    }
    if (a === 'esci' || a === 'chiudi') { chiudi(); return; }
    if (a === 'rispondi') {
      const t = dlg.querySelector('[data-gv-risp]'), testo = String(t ? t.value : '').trim(); if (!testo) { if (t) t.focus(); return; }
      const id = 'risp-' + Date.now().toString(36);
      PV.cambia(d => { d.risposte.push({ id, testo, scritta: oggi(), portata: false, mod: Date.now() }); }).then(() => { cambiaV(x => { x.fatto = true; }); mostra(); });
    }
  });
  // la risposta diventa la prima lettera della montagna dopo
  function porta() {
    if (!G.acceso() || G.stato().partenza !== 'magistrale' || laurea() || !GL() || !GL().metti) return;
    const R = PV.pulisci(PV.dati()).risposte.filter(r => !r.portata); if (!R.length) return;
    for (const r of R) GL().metti({ id: 'l' + r.id, testo: r.testo, scritta: r.scritta, stato: 'sigillata', apre: { t: 'laurea' }, da: T('Te, in vetta'), mod: Date.now() });
    PV.cambia(d => { for (const r of d.risposte) if (R.some(y => y.id === r.id)) { r.portata = true; r.mod = Date.now(); } });
  }
  // sulla mappa: la laurea si illumina e si tocca
  function sullaMappa(L) {
    if (!pronta()) return '';
    const u = L.P && L.P.find(p => p.t && p.t.tipo === 'universita'); if (!u) return '';
    return `<g class="gi-tocco gv-cima" data-gv="apri" role="button" tabindex="0" aria-label="${H(T('La vetta'))}" transform="translate(${u.x.toFixed(1)} ${(u.y - 30).toFixed(1)})"><title>${H(T('La vetta'))}</title><rect x="-18" y="-18" width="36" height="36" class="gi-area"/><circle r="9" class="gv-alone"/><path d="M0 -7 L2 -2 L7 -2 L3 1 L5 6 L0 3 L-5 6 L-3 1 L-7 -2 L-2 -2 Z" class="gv-stella"/></g>`;
  }
  document.addEventListener('keydown', e => { const g = e.target.closest && e.target.closest('g[data-gv]'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); apri(); } });
  const giro = () => { try { porta(); } catch (er) { /* niente */ } };
  window.addEventListener('memoria-gioco', giro); setTimeout(giro, 0);
  const zaino = () => pronta() ? `<p class="gv-zaino"><button type="button" class="btn sm" data-gv="apri">${H(T(v() && v().visto ? 'Torna in vetta' : 'La vetta'))}</button></p>` : '';
  return Object.assign(api, { apri, sullaMappa, porta, zaino, pronta });
});
