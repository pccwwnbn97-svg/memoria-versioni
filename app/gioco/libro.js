/* Il libro (PLAN-12, punto 8; docs/GIOCO.md, 12). Alla laurea, o prima se lo chiedi (dallo zaino): un libro da stampare
   o da salvare in PDF con la stampa del browser. Si fa sul dispositivo, senza rete.
   - Si sceglie pagina per pagina: copertina, mappa, tappe, Guardiani, pagine trovate, scene, Dubbi amici, compagni, oggetti.
   - Spenti all'inizio: voti, tentativi, lettere, risposte, compagni. Le lettere sigillate non ci sono mai, solo le aperte.
     Il Rifugio non c'è mai. I compagni solo con il soprannome.
   - Con il codice attivo, prima dei testi privati si chiede il codice. Un PDF salvato non è protetto: lo si dice.
   - A4 o A5, margini, caratteri leggibili, nessuna pagina spezzata a metà (le liste lunghe vanno su più pagine),
     l'ultima pagina bianca.
   Puro: a pezzi (quante cose per pagina) si prova con require. */
(function (root, f) { const L = f(); if (typeof module === 'object' && module.exports) module.exports = L; else root.GIOCO_LIBRO = L; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const PER = { A4: { righe: 14, figure: 6 }, A5: { righe: 8, figure: 4 } };
  const a_pezzi = (L, n) => { const out = []; for (let i = 0; i < L.length; i += n) out.push(L.slice(i, i + n)); return out; };
  const PAGINE = ['copertina', 'mappa', 'tappe', 'guardiani', 'fogli', 'scene', 'amici', 'compagni', 'oggetti', 'lettere', 'risposte'];
  const SPENTE = new Set(['compagni', 'lettere', 'risposte']);   // private: spente all'inizio
  const api = { PER, PAGINE, SPENTE, pezzi: a_pezzi };
  if (typeof window === 'undefined' || !window.document || !window.GIOCO) return api;

  /* ---------- nella pagina ---------- */
  const G = window.GIOCO;
  const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
  const studente = () => !window.LAB || !window.LAB.mode || window.LAB.mode === 'studente';
  const giorno = d => { try { const [y, m, g] = d.split('-').map(Number); return new Date(y, m - 1, g).toLocaleDateString(document.documentElement.lang || 'it', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return d || ''; } };
  const NOMI = { copertina: 'Copertina', mappa: 'La mappa', tappe: 'Le tappe', guardiani: 'I Guardiani', fogli: 'Le pagine trovate', scene: 'Le scene', amici: 'I Dubbi amici', compagni: 'I compagni (solo il soprannome)', oggetti: 'Gli oggetti', lettere: 'Le lettere aperte', risposte: 'Le risposte' };
  let scelta = null, formato = 'A4', voti = false, tentativi = false, dlg = null, avviso = '';
  const PV = () => window.PRIVATO;
  const chiuso = () => { const pv = PV(); return !!(pv && pv.dati && pv.dati().cifrato && !window.PRIVATO_APERTO); };
  const privateScelte = () => ['compagni', 'lettere', 'risposte'].filter(p => scelta.has(p));
  function inizia() { scelta = new Set(PAGINE.filter(p => !SPENTE.has(p))); formato = 'A4'; voti = false; tentativi = false; avviso = ''; }
  const pagina = (cls, h) => `<section class="lb-pagina ${cls}">${h}</section>`;
  // le pagine, una per una (le liste lunghe su più pagine)
  function libro() {
    const s = G.stato(), P = window.GIOCO_PERSONAGGI, NSP = window.NS_PROFILE || {}, E = (window.PIANO && window.PIANO.E) || {}, per = PER[formato];
    const out = [];
    const nome = P && P.nome ? P.nome(s.pers) : '';
    if (scelta.has('copertina')) out.push(pagina('lb-copertina', `<div class="lb-cop-fig"><svg viewBox="-30 -32 60 58" width="180" height="174" aria-hidden="true">${P ? P.svg(s.pers, 'contento') : ''}</svg></div><h1>${H(T('La montagna'))}</h1><p class="lb-sotto">${H(nome)}</p>${s.inizio ? `<p class="lb-sotto small">${H(giorno(s.inizio))}</p>` : ''}`));
    if (scelta.has('mappa') && studente() && window.MAPPAUI && window.MAPPAUI.immagine) { const m = window.MAPPAUI.immagine(voti, tentativi); if (m) out.push(pagina('lb-mappa', `<h2>${H(T('La mappa'))}</h2><div class="lb-fig">${m}</div>`)); }
    const sup = studente() ? (NSP.superati || []).filter(x => x && x.k).slice().sort((a, b) => String(a.d || '').localeCompare(String(b.d || ''))) : [];
    if (scelta.has('tappe') && sup.length) {
      const tent = tentativi && window.MAPPAUI ? (window.MAPPAUI.tappe() || []).filter(t => t.tipo === 'tentativo') : [];
      const righe = sup.map(x => `<li><b>${H(x.n || x.k)}</b> <span class="lb-mut">${H(x.d ? giorno(x.d) : '')}${voti && x.voto ? ' · ' + H(x.voto) : ''}</span></li>`)
        .concat(tent.map(t => `<li>${H(t.n || '')} <span class="lb-mut">${H(T('tentativo'))}${t.d ? ' · ' + H(giorno(t.d)) : ''}</span></li>`));
      a_pezzi(righe, per.righe).forEach((p, i) => out.push(pagina('lb-tappe', `<h2>${H(T('Le tappe'))}${i ? ' ·' : ''}</h2><ul class="lb-lista">${p.join('')}</ul>`)));
    }
    const GU = window.GIOCO_GUARDIANI_UI, GD = window.GIOCO_GUARDIANI;
    if (scelta.has('guardiani') && GU && GD && sup.length) {
      const figure = sup.map(x => { const g = GD.di(s.guardiani, x.k, x.n, NSP.corsoDiLaurea); return `<figure class="lb-gua"><svg viewBox="-60 -70 120 140" width="110" height="128" aria-hidden="true">${GU.figura(g.f, { c: (E[x.k] && E[x.k].c) || '#8a8f99', M: [], C: [], luce: 2, seduto: true })}</svg><figcaption><b>${H(g.nome)}</b><br><span class="lb-mut">${H(x.n || x.k)}</span></figcaption></figure>`; });
      a_pezzi(figure, per.figure).forEach(p => out.push(pagina('lb-guardiani', `<h2>${H(T('I Guardiani'))}</h2><div class="lb-griglia">${p.join('')}</div>`)));
    }
    const FO = window.GIOCO_FOGLI;
    if (scelta.has('fogli') && FO && FO.FOGLI) { const L = FO.FOGLI.filter(f => s.fogli && s.fogli[f.id]); if (L.length) a_pezzi(L, 3).forEach(p => out.push(pagina('lb-fogli', `<h2>${H(T('Le pagine trovate'))}</h2>${p.map(f => `<blockquote class="lb-foglio">${f.righe.map(r => H(T(r))).join('<br>')}<br><span class="lb-mut">${H(f.id === 'e' ? FO.FIRMA_FINE : FO.FIRMA)}</span></blockquote>`).join('')}`))); }
    const SC = window.GIOCO_SCENE;
    if (scelta.has('scene') && SC && SC.TITOLI) {
      const L = Object.values(s.scene || {}).filter(x => x.s === 'vista' && SC.TITOLI[x.n]).sort((a, b) => a.d.localeCompare(b.d) || a.n - b.n);
      a_pezzi(L, Math.max(2, Math.floor(per.righe / 3))).forEach(p => out.push(pagina('lb-scene', `<h2>${H(T('Le scene'))}</h2>${p.map(x => `<div class="lb-scena"><b>${H(T(SC.TITOLI[x.n]))}</b> <span class="lb-mut">${H(giorno(x.d))}</span><p>${SC.testo(x.n, x.v).map(r => H(T(r))).join('<br>')}</p></div>`).join('')}`)));
    }
    const DD = window.GIOCO_DUBBIARIO, DB = window.GIOCO_DUBBI;
    if (scelta.has('amici') && DD && DB) {
      let A = []; try { A = DD.tutti().filter(d => d.stato === 'amico'); } catch (e) { A = []; }
      const fig = A.map(d => `<figure class="lb-amico"><svg viewBox="-20 -20 40 40" width="56" height="56" aria-hidden="true">${DB.SVG[d.specie] || ''}</svg><figcaption>${H((s.amici[d.key] && s.amici[d.key].nome) || T(DB.NOMI[d.specie]))}</figcaption></figure>`);
      a_pezzi(fig, per.figure * 2).forEach(p => out.push(pagina('lb-amici', `<h2>${H(T('I Dubbi amici'))}</h2><div class="lb-griglia">${p.join('')}</div>`)));
    }
    const priv = !chiuso() ? (PV() && PV().dati ? PV().dati() : null) : null;
    if (scelta.has('compagni') && priv) { const L = (priv.compagni || []).map(c => `<li>${H(c.nome)}</li>`); a_pezzi(L, per.righe).forEach(p => out.push(pagina('lb-compagni', `<h2>${H(T('I compagni'))}</h2><ul class="lb-lista">${p.join('')}</ul>`))); }
    const OG = window.GIOCO_OGGETTI;
    if (scelta.has('oggetti') && OG) { const L = Object.keys(s.oggetti || {}).map(o => `<figure class="lb-ogg">${OG.disegno(o, s.oggetti[o].liv)}<figcaption>${H(OG.nome(o))}</figcaption></figure>`); a_pezzi(L, per.figure * 2).forEach(p => out.push(pagina('lb-oggetti', `<h2>${H(T('Gli oggetti'))}</h2><div class="lb-griglia">${p.join('')}</div>`))); }
    // le lettere: solo le aperte, mai le sigillate
    if (scelta.has('lettere') && priv) { const L = (priv.lettere || []).filter(x => x.stato === 'aperta').sort((a, b) => String(a.scritta).localeCompare(String(b.scritta))); L.forEach(x => out.push(pagina('lb-lettera', `<h2>${H(T('Una lettera'))}</h2><p class="lb-mut">${H(giorno(x.scritta))}</p>${x.domanda ? `<p><i>${H(T(x.domanda))}</i></p>` : ''}<p class="lb-testo">${H(String(x.testo || '').slice(0, 2500))}</p>`))); }
    if (scelta.has('risposte') && priv) { const L = priv.risposte || []; L.forEach(x => out.push(pagina('lb-risposta', `<h2>${H(T('Una risposta'))}</h2><p class="lb-mut">${H(giorno(x.scritta))}</p><p class="lb-testo">${H(String(x.testo || '').slice(0, 2500))}</p>`))); }
    out.push(pagina('lb-bianca', ''));
    return out.join('');
  }
  function pannello() {
    const ps = privateScelte();
    return `<div class="row"><h2>${H(T('Il libro'))}</h2><span class="sp"></span><button type="button" class="btn sm" data-lbchiudi="">${H(T('Chiudi'))}</button></div>
      <fieldset class="lb-scelte"><legend>${H(T('Le pagine'))}</legend>${PAGINE.filter(p => studente() || !['mappa', 'tappe', 'guardiani'].includes(p)).map(p => `<label class="small"><input type="checkbox" data-lbpag="${p}"${scelta.has(p) ? ' checked' : ''}> ${H(T(NOMI[p]))}</label>`).join('')}</fieldset>
      ${studente() ? `<fieldset class="lb-scelte"><legend>${H(T('Dentro le pagine'))}</legend><label class="small"><input type="checkbox" data-lbvoti=""${voti ? ' checked' : ''}> ${H(T('I voti'))}</label><label class="small"><input type="checkbox" data-lbtent=""${tentativi ? ' checked' : ''}> ${H(T('I tentativi'))}</label></fieldset>` : ''}
      <fieldset class="lb-scelte"><legend>${H(T('Formato'))}</legend>${['A4', 'A5'].map(f => `<label class="small"><input type="radio" name="lbformato" value="${f}"${formato === f ? ' checked' : ''}> ${f}</label>`).join('')}</fieldset>
      ${ps.length ? `<p class="small lb-avviso">${H(T('Un PDF salvato non è protetto dal codice: tienilo dove tieni le cose tue.'))}</p>` : ''}
      ${avviso ? `<p class="small lb-avviso" role="status">${H(avviso)}</p>` : ''}
      <div class="row"><button type="button" class="btn pri" data-lbstampa="">${H(T('Stampa o salva in PDF'))}</button></div>
      <div class="lb-anteprima lb-${formato}" aria-label="${H(T('Anteprima'))}">${libro()}</div>`;
  }
  function disegna() { if (dlg) dlg.innerHTML = pannello(); }
  function apri() {
    if (!G.acceso()) return;
    if (!dlg) { dlg = document.createElement('dialog'); dlg.className = 'gi lb'; dlg.setAttribute('aria-label', T('Il libro')); document.body.append(dlg); }
    inizia(); disegna();
    if (!dlg.open) { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); }
  }
  function chiudi() { if (dlg) { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); } document.documentElement.classList.remove('lb-stampa'); }
  // stampa: solo il libro, con il formato scelto; il resto della pagina non si stampa
  function stampa() {
    if (privateScelte().length && chiuso()) { avviso = T('Per le pagine private serve il codice.'); window.dispatchEvent(new Event('memoria-privato-chiuso')); disegna(); return false; }
    let st = document.getElementById('lbPagina'); if (!st) { st = document.createElement('style'); st.id = 'lbPagina'; document.head.append(st); }
    st.textContent = `@page{size:${formato};margin:${formato === 'A5' ? 12 : 18}mm}`;
    document.documentElement.classList.add('lb-stampa');
    const via = () => { document.documentElement.classList.remove('lb-stampa'); window.removeEventListener('afterprint', via); };
    window.addEventListener('afterprint', via);
    try { window.print(); } catch (e) { /* senza stampa (prove) */ }
    return true;
  }
  document.addEventListener('click', e => {
    const t = e.target; if (!t.closest) return;
    if (t.closest('[data-lbapri]')) { apri(); return; }
    if (!dlg || !dlg.contains(t)) return;
    if (t.closest('[data-lbchiudi]')) chiudi();
    else if (t.closest('[data-lbstampa]')) stampa();
  });
  document.addEventListener('change', e => {
    const t = e.target; if (!dlg || !dlg.contains(t)) return;
    if (t.dataset.lbpag) { if (t.checked) scelta.add(t.dataset.lbpag); else scelta.delete(t.dataset.lbpag); }
    else if (t.hasAttribute('data-lbvoti')) voti = t.checked;
    else if (t.hasAttribute('data-lbtent')) tentativi = t.checked;
    else if (t.name === 'lbformato') formato = t.value === 'A5' ? 'A5' : 'A4';
    else return;
    avviso = ''; disegna();
  });
  window.addEventListener('memoria-privato', () => { if (dlg && dlg.open) disegna(); });
  return Object.assign(api, { apri, chiudi, stampa, libro: () => { if (!scelta) inizia(); return libro(); }, imposta: o => { inizia(); if (o.pagine) scelta = new Set(o.pagine); if (o.formato) formato = o.formato; voti = !!o.voti; tentativi = !!o.tentativi; } });
});
