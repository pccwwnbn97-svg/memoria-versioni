/* Padronanza per argomento: la vista per esame (sezione #padronanza), con il calcolo di web/padronanza.js.
   Elenco e mappa, leggibili anche senza colori (parola e segno). Toccando il livello: perché e cosa fare; si sceglie a mano (✎)
   e si torna al calcolo. «Proponi più tempo ai fragili»: anteprima del piano (prima → dopo), si applica solo se confermi.
   Dopo un tentativo non superato si parte dai fragili. Non è una previsione del voto. */
(() => {
const PI = window.PIANO, PD = window.PADRONANZA;
if (!PI || !PD) return;
const $ = i => document.getElementById(i);
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const E = PI.E;
let K = '', vista = 'elenco', aperto = '', prop = null;
const esami = () => [...new Set(PI.ORDER.map(k => E[k].padre || k))].filter(k => E[k] && E[k].u.length);
const nonSuperato = k => { const L = (PI.st.tentativi || []).filter(t => t.id === k && t.d).sort((a, b) => a.d < b.d ? -1 : 1); return L.length && L[L.length - 1].esito === 'non_superato'; };
function livelli(k) {
  const oggi = PI.today();
  return E[k].u.filter(t => t[2]).map(t => Object.assign({ titolo: t[0] }, PD.livello(PI.st, t[2], oggi)));
}
function chip(l) { return `<button type="button" class="pdchip lv-${l.liv}" data-pd="${H(l.uid)}" aria-expanded="${aperto === l.uid}"><span aria-hidden="true">${l.segno}</span> ${H(l.nome)}${l.mano ? ' <span title="Scelto da te">✎</span>' : ''}</button>`; }
function dettaglio(l) {
  return `<div class="pddet" id="pd-${H(l.uid)}"><p class="small"><b>Perché:</b> ${l.perche.map(x => `<span>${H(x)}</span>`).join(' · ')}</p><p class="small"><b>Cosa fare:</b> ${H(l.fare)}</p>
    <div class="row"><label class="small">Scegli tu il livello <select data-pdmano="${H(l.uid)}"><option value="">—</option>${PD.LIVELLI.map(([v, n]) => `<option value="${v}" ${l.mano && l.liv === v ? 'selected' : ''}>${H(n)}</option>`).join('')}</select></label>
    ${l.mano ? `<button type="button" class="btn sm" data-pdcalc="${H(l.uid)}">Torna al calcolo (${H(PD.nome(l.calcolato))})</button>` : ''}</div></div>`;
}
function conteggi(L) {
  const n = {}; for (const l of L) n[l.liv] = (n[l.liv] || 0) + 1;
  return PD.LIVELLI.filter(([v]) => n[v]).map(([v, nm, sg]) => `<span class="pdn lv-${v}"><span aria-hidden="true">${sg}</span> <span>${H(nm)}</span>: <b>${n[v]}</b></span>`).join(' ');
}
// giorni di studio per argomento nel piano (da oggi): per l'anteprima
function giorni(P, k) {
  const o = {}, t = PI.today(); if (!P) return o;
  for (const [d, x] of Object.entries(P.days || {})) if (d >= t && x && (x.id === k || (E[x.id] && E[x.id].padre === k)) && (x.ph === 'u' || x.ph === 'rec') && E[x.id].u[x.u]) { const u = E[x.id].u[x.u][2]; o[u] = (o[u] || 0) + 1; }
  return o;
}
function render() {
  const box = $('pdPag'); if (!box) return;
  // un concorso (o un altro lavoro) aperto nella sua pagina: la sua padronanza, anche se non è fra gli esami del piano
  const L0 = esami(); if (K && E[K] && E[K].lavoro && (E[K].u || []).length && !L0.includes(K)) L0.push(K);
  if (!L0.length) { box.innerHTML = '<p class="small mut">Aggiungi un esame per vedere la padronanza dei suoi argomenti.</p>'; return; }
  if (!L0.includes(K)) K = L0[0];
  const ns = nonSuperato(K);
  let L = livelli(K); if (ns) L = PD.ordinaDaiFragili(L);
  const pesati = Object.keys(PI.st.pesiArg || {}).filter(u => L.some(l => l.uid === u));
  box.innerHTML = `<div class="row"><label class="small">Esame <select id="pdEx">${L0.map(k => `<option value="${H(k)}" ${k === K ? 'selected' : ''}>${H(E[k].n)}</option>`).join('')}</select></label>
      <span role="group" aria-label="Vista"><button type="button" class="btn sm${vista === 'elenco' ? ' pri' : ''}" data-pdv="elenco" aria-pressed="${vista === 'elenco'}">Elenco</button><button type="button" class="btn sm${vista === 'mappa' ? ' pri' : ''}" data-pdv="mappa" aria-pressed="${vista === 'mappa'}">Mappa</button></span></div>
    <p class="small">${conteggi(L)}</p>
    ${ns ? '<p class="small"><b>Dopo il tentativo non superato si riparte dai fragili:</b> sono in cima all\'elenco.</p>' : ''}
    ${vista === 'elenco'
      ? `<ol class="pdlist">${L.map(l => `<li><span>${H(l.titolo)}</span>${chip(l)}${aperto === l.uid ? dettaglio(l) : ''}</li>`).join('')}</ol>`
      : `<div class="pdmap" role="list">${L.map(l => `<div role="listitem" class="pdtile lv-${l.liv}"><span class="pdsg" aria-hidden="true">${l.segno}</span><span class="small">${H(l.titolo.slice(0, 60))}</span>${chip(l)}</div>`).join('')}</div>${aperto ? (L.filter(l => l.uid === aperto).map(dettaglio).join('')) : ''}`}
    <div class="row"><button type="button" class="btn" data-condividi="pa:?">Condividi</button><button type="button" class="btn" data-tbda="pa:?">Apri come tabella</button><button type="button" class="btn" data-pdprop="1">Proponi più tempo ai fragili</button>${pesati.length ? `<button type="button" class="btn" data-pdtogli="1">Togli i pesi dal piano (${pesati.length})</button>` : ''}</div>
    <div id="pdAnt"></div>
    <p class="small mut">La padronanza non è una previsione del voto. Leggere ed evidenziare non la alzano: contano flashcard, quiz, orale, pagina bianca e simulazioni.</p>`;
  if (prop) anteprima();
}
function anteprima() {
  const el = $('pdAnt'); if (!el || !prop) return;
  const L = livelli(K), nomi = Object.fromEntries(L.map(l => [l.uid, l.titolo]));
  if (!Object.keys(prop).length) { el.innerHTML = '<p class="small">Nessun argomento fragile o solido: il piano resta com\'è.</p>'; return; }
  const a = PI.anteprima(s => { s.pesiArg = Object.assign({}, s.pesiArg, prop); }), g0 = giorni(a.prima, K), g1 = giorni(a.dopo, K);
  const righe = L.filter(l => (g0[l.uid] || 0) !== (g1[l.uid] || 0) || prop[l.uid]).map(l => `<li class="${(g0[l.uid] || 0) !== (g1[l.uid] || 0) ? 'cambia' : ''}">${H(nomi[l.uid])} · ${H(l.nome)}: <span>${g0[l.uid] || 0}</span> → <span>${g1[l.uid] || 0}</span> giorni</li>`).join('');
  el.innerHTML = `<div class="anteprima"><p class="small"><b>Anteprima del piano, da oggi in poi</b> (più tempo ai fragili, meno ai solidi):</p><ul class="small">${righe || '<li>Nessun giorno cambia: gli argomenti restano dove sono.</li>'}</ul>
    <div class="row"><button type="button" class="btn pri" data-pdok="1">Applica</button><button type="button" class="btn" data-pdno="1">Annulla</button></div></div>`;
}
document.addEventListener('change', e => {
  const t = e.target; if (!t.closest || !t.closest('#pdPag')) return;
  if (t.id === 'pdEx') { K = t.value; aperto = ''; prop = null; render(); return; }
  if (t.dataset.pdmano != null) { const u = t.dataset.pdmano, v = t.value; PI.applica(s => { s.padronanza = Object.assign({}, s.padronanza); if (v) s.padronanza[u] = { liv: v, at: PI.today() }; else delete s.padronanza[u]; }); }
});
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('#pdPag button'); if (!b) return;
  if (b.dataset.pdv) { vista = b.dataset.pdv; render(); return; }
  if (b.dataset.pd) { aperto = aperto === b.dataset.pd ? '' : b.dataset.pd; render(); const c = document.querySelector(`#pdPag [data-pd="${aperto}"]`); if (c) c.focus(); return; }
  if (b.dataset.pdcalc) { const u = b.dataset.pdcalc; PI.applica(s => { s.padronanza = Object.assign({}, s.padronanza); delete s.padronanza[u]; }); return; }
  if (b.dataset.pdprop) { prop = PD.proposta(livelli(K)); anteprima(); return; }
  if (b.dataset.pdok) { const p = prop; prop = null; PI.applica(s => { s.pesiArg = Object.assign({}, s.pesiArg, p); }); const m = $('pdAnt'); if (m) m.innerHTML = '<p class="small">Fatto: il piano dà più tempo ai fragili. Puoi togliere i pesi quando vuoi.</p>'; return; }
  if (b.dataset.pdno) { prop = null; $('pdAnt').innerHTML = ''; return; }
  if (b.dataset.pdtogli) { const L = livelli(K).map(l => l.uid); PI.applica(s => { const p = Object.assign({}, s.pesiArg); for (const u of L) delete p[u]; s.pesiArg = p; }); }
});
window.addEventListener('piano-update', render);
window.PADRONANZAUI = { render, livelli, scegli: k => { if (k !== K) { K = k; aperto = ''; prop = null; } render(); } };
render();
})();
