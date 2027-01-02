/* Il Dubbiario (PLAN-7, punto 7): i Dubbi da sfogliare prima dell'esame. Nello zaino (tutti, con il filtro per esame)
   e nella pagina dell'esame (solo quelli dell'esame). Gli amici hanno un soprannome a scelta. Niente contatori:
   si vedono i Dubbi, non quanti ne mancano. Un Dubbio aperto ha «Ripassa» e «Non ora».
   Legge archivio degli errori, carte e registro dei ripassi; scrive solo nello stato del gioco (amici). */
(function () {
  'use strict';
  const DB = window.GIOCO_DUBBI, G = window.GIOCO;
  if (!DB || !G) return;
  const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
  const nonOra = new Set();   // «Non ora»: per oggi non si fa vedere (solo in memoria)
  function tutti() {
    const PI = window.PIANO, st = (PI && PI.st) || {}, ER = window.ERRORI;
    const s = G.stato();
    const L = DB.elenco({ weak: st.weak, ripLog: st.ripLog, cards: PI && PI.cardsAll ? PI.cardsAll() : st.cards, amici: s.amici, oggi: G.oggi(), coperto: ER && ER.coperto });
    const nuovi = DB.nuoviAmici(L, s.amici);
    if (nuovi.length) G.cambia(x => { for (const d of nuovi) if (!x.amici[d.key]) x.amici[d.key] = { nome: '', d: G.oggi() }; return x; });
    return L;
  }
  const nomeEsame = k => { const E = (window.PIANO && window.PIANO.E) || {}; return E[k] ? (E[k].k || E[k].n || k) : k; };
  // com'è qui un Dubbio ancora in giro: nel deserto trema come un miraggio; da amico torna nitido
  const mondo = () => (window.GIOCO_MONDI && window.GIOCO_MONDI.parte('dubbi')) || {};
  const forma = d => { const SC = window.GIOCO_SCENE, c = mondo().classe; return d.stato === 'aperto' && c && !(SC && SC.quieto && SC.quieto()) ? `<g class="${c}">${DB.SVG[d.specie]}</g>` : DB.SVG[d.specie]; };
  const figura = d => `<svg viewBox="-16 -16 32 32" width="40" height="40" aria-hidden="true" class="gd gd-${d.specie}">${forma(d)}${d.stato === 'aperto' ? '' : '<path d="M-10 14 H10" class="gd-tratto"/>'}</svg>`;
  const ripassa = d => d.rif.err ? '#deboli' : '#flash';
  function voce(d) {
    const s = G.stato(), amico = d.stato === 'amico', nome = amico && s.amici[d.key] ? s.amici[d.key].nome : '';
    return `<li class="gd-voce" data-gd="${H(d.key)}">${figura(d)}<div><b>${H(nome || T(DB.NOMI[d.specie]))}</b> <small class="mut">${H(nomeEsame(d.ex))}</small>
      <p class="small">${H(d.q)}</p>
      ${amico ? `<label class="small">${H(T('Soprannome'))} <input data-gdnome="${H(d.key)}" value="${H(nome)}" maxlength="40"></label>`
        : d.stato === 'pace' ? `<p class="small mut">${H(T('In pace, per la sua strada.'))}</p>`
        : `<p class="small gd-dice">${H(DB.virgolette(T(DB.battuta(d, G.oggi(), mondo().battute))))}</p><div class="row"><a class="btn sm" href="${ripassa(d)}">${H(T('Ripassa'))}</a><button type="button" class="btn sm" data-gdora="${H(d.key)}">${H(T('Non ora'))}</button></div>`}</div></li>`;
  }
  function lista(L) {
    const am = L.filter(d => d.stato === 'amico'), ap = L.filter(d => d.stato === 'aperto' && !nonOra.has(d.key));
    if (!am.length && !ap.length) return `<p class="small mut">${H(T('Qui vivono i Dubbi. Ancora nessuno.'))}</p>`;
    // prima gli amici; quelli ancora in giro in una tendina chiusa, in una lista compatta (PLAN-8, punto 1)
    const facce = ap.slice(0, 6).map(d => `<svg viewBox="-16 -16 32 32" width="22" height="22" aria-hidden="true" class="gd gd-${d.specie}">${forma(d)}</svg>`).join('');
    return (am.length ? `<h4>${H(T('Amici'))}</h4><ul class="gd-lista">${am.slice(0, 200).map(voce).join('')}</ul>` : '')
      + (ap.length ? `<details class="gd-giro"><summary><span>${H(T('Ancora in giro'))}</span> <span class="gd-facce">${facce}</span></summary><ul class="gd-lista gd-compatta">${ap.slice(0, 60).map(voce).join('')}</ul></details>` : '');
  }
  // pagina dell'esame: solo i Dubbi di quell'esame
  function html(ex) {
    const L = tutti().filter(d => d.ex === ex);
    if (!L.some(d => d.stato !== 'pace')) return '';
    return `<section class="gi gd-box" data-gd-ex="${H(ex)}"><h3>${H(T('Dubbiario'))}</h3>${lista(L)}</section>`;
  }
  // zaino: tutti, con il filtro per esame
  let filtro = '';
  function zaino() {
    const L = tutti(), es = [...new Set(L.map(d => d.ex).filter(Boolean))];
    return `<div class="gd-box"><div class="row"><h3>${H(T('Dubbiario'))}</h3><span class="sp"></span>${es.length > 1 ? `<label class="small">${H(T('Esame'))} <select data-gdfiltro><option value="">${H(T('Tutti'))}</option>${es.map(e => `<option value="${H(e)}"${e === filtro ? ' selected' : ''}>${H(nomeEsame(e))}</option>`).join('')}</select></label>` : ''}</div>
      <div data-gdlista>${lista(filtro ? L.filter(d => d.ex === filtro) : L)}</div></div>`;
  }
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset && t.dataset.gdnome != null) { const k = t.dataset.gdnome, v = t.value; G.cambia(s => { if (s.amici[k]) s.amici[k].nome = String(v).slice(0, 40); return s; }); }
    if (t.dataset && 'gdfiltro' in t.dataset) { filtro = t.value; const box = t.closest('.gd-box'); const l = box && box.querySelector('[data-gdlista]'); if (l) { const L = tutti(); l.innerHTML = lista(filtro ? L.filter(d => d.ex === filtro) : L); } }
  });
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-gdora]'); if (!b) return;
    nonOra.add(b.dataset.gdora); const li = b.closest('.gd-voce'); if (li) li.remove();
    window.dispatchEvent(new Event('memoria-dubbi'));
  });
  window.GIOCO_DUBBIARIO = { html, zaino, tutti, figura, nonOra };
})();
