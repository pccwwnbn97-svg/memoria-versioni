/* Pubblicazioni e Diario di un progetto: le stesse schede per il dottorato e per chi le accende nel suo progetto (web/progettiui.js).
   I dati stanno nel progetto. Nella modalità dottorato il Profilo ne mostra l'elenco (web/modi/dottorato.js). */
(() => {
const L = window.LAB, PI = window.PIANO, PHD = window.PHD, PL = window.PAGINA_LAVORO; if (!L || !PI || !PHD || !PL) return;
const H = L.H, T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t), pad = n => String(n).padStart(2, '0');
const today = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const itD = s => s ? new Date(s + 'T12:00').toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
const STATI = PHD.STATI, statoN = s => (STATI.find(x => x[0] === s) || [, s])[1];
const dati = id => Object.assign({ pubblicazioni: {}, diario: {} }, PI.lavori.dati(id));
const cambiaDati = (id, f) => { const d = dati(id); f(d); PI.lavori.salvaDati(id, d); PL.render(); if (window.DOTTORATO) window.DOTTORATO.renderProfilo(); };
function pubblicazioni(pan, id) {
  const P = dati(id).pubblicazioni, L2 = Object.entries(P).sort((a, b) => String(b[1].at || '').localeCompare(String(a[1].at || '')));
  pan.innerHTML = `<form class="row lvnuovo" data-pubnuova="${H(id)}"><input name="t" required maxlength="300" placeholder="${H(T('Titolo provvisorio dell\'articolo'))}" aria-label="${H(T('Titolo dell\'articolo'))}" style="flex:2;min-width:200px">
      <input name="r" maxlength="200" placeholder="${H(T('Rivista (facoltativa)'))}" aria-label="${H(T('Rivista'))}" style="flex:1;min-width:140px"><button class="btn pri" type="submit">${H(T('Aggiungi'))}</button></form>
    ${L2.length ? `<ul class="lvlist">${L2.map(([k, p]) => `<li data-pub="${H(k)}"><b>${H(p.t)}</b><span class="small mut">${p.rivista ? H(p.rivista) + ' · ' : ''}${p.at ? H(itD(p.at)) : ''}</span>
      <label class="small">${H(T('Stato'))} <select data-pubstato="${H(k)}">${STATI.map(([s, n]) => `<option value="${s}"${s === p.stato ? ' selected' : ''}>${H(T(n))}</option>`).join('')}</select></label>
      ${p.stato === 'respinto' ? `<button type="button" class="btn" data-pubriparti="${H(k)}">${H(T('Riparti con un\'altra rivista'))}</button>` : ''}
      ${window.PROGETTOUI ? window.PROGETTOUI.revisori(id, k, Object.assign({ revisori: {} }, p)) : ''}
      ${(p.storia || []).length ? `<details><summary class="small">${H(T('Storia'))}</summary><ul class="small">${p.storia.map(x => `<li>${H(x.d ? itD(x.d) : '')} · ${H(x.rivista || T('rivista non indicata'))}: ${H(T(statoN(x.stato)))}</li>`).join('')}</ul></details>` : ''}</li>`).join('')}</ul>`
      : `<p class="small mut">${H(T('Ancora nessuna pubblicazione.'))}</p>`}`;
}
function diario(pan, id) {
  const X = Object.entries(dati(id).diario).sort((a, b) => String(b[1].d || '').localeCompare(String(a[1].d || '')));
  pan.innerHTML = `<p class="small mut">${H(T('Due righe al giorno: che cosa hai fatto, che cosa è andato storto, che cosa provi domani. Servono per la relazione annuale.'))}</p>
    <form data-dianuova="${H(id)}"><textarea name="t" rows="3" required maxlength="4000" aria-label="${H(T('Nota di oggi'))}"></textarea><div class="row"><button class="btn pri" type="submit">${H(T('Salva nel diario'))}</button></div></form>
    <ul class="lvlist">${X.map(([k, x]) => `<li><small class="mut">${H(x.d ? itD(x.d) : T('senza data'))}</small><span>${H(x.testo)}</span><button type="button" class="lnk small" data-diadel="${H(k)}">${H(T('Elimina'))}</button></li>`).join('')}</ul>`;
}
PL.registra('progetto', 'pubblicazioni', pubblicazioni);
PL.registra('progetto', 'diario', diario);
document.addEventListener('submit', e => {
  const f = e.target.closest && e.target.closest('[data-pubnuova],[data-dianuova]'); if (!f) return;
  e.preventDefault(); const F = f.elements;
  if (f.dataset.pubnuova) cambiaDati(f.dataset.pubnuova, d => { d.pubblicazioni[L.uid()] = { t: F.t.value.trim().slice(0, 300), rivista: F.r.value.trim().slice(0, 200), stato: 'idea', at: today(), storia: [], revisori: {} }; });
  else if (f.dataset.dianuova) cambiaDati(f.dataset.dianuova, d => { d.diario[L.uid()] = { d: today(), testo: F.t.value.trim().slice(0, 4000) }; });
});
document.addEventListener('change', e => {
  const s = e.target.closest && e.target.closest('[data-pubstato]'); if (!s) return;
  const id = PL.corrente(); if (!id) return;
  cambiaDati(id, d => { const p = d.pubblicazioni[s.dataset.pubstato]; if (!p) return; (p.storia = p.storia || []).push({ d: today(), rivista: p.rivista, stato: p.stato }); p.stato = s.value; });
});
document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('[data-pubriparti],[data-diadel]'); if (!t) return;
  const id = PL.corrente();
  if (t.dataset.pubriparti && id) {
    const r = prompt(T('Nuova rivista'), ''); if (r == null) return;
    cambiaDati(id, d => { const p = d.pubblicazioni[t.dataset.pubriparti]; (p.storia = p.storia || []).push({ d: today(), rivista: p.rivista, stato: 'respinto' }); p.rivista = r.trim().slice(0, 200); p.stato = 'bozza'; });
  } else if (t.dataset.diadel && id) { if (confirm(T('Eliminare questa nota del diario?'))) cambiaDati(id, d => { delete d.diario[t.dataset.diadel]; }); }
});
})();
