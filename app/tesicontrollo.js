/* «Controllo del file» (PLAN-6, punto 13): la tesi in Word controllata senza IA. Il server legge il file (solo lettura,
   server/index.js tesi/controllo) e web/controllotesi.js elenca le cose da guardare, con il posto e il motivo.
   Niente voto. Un avviso ignorato non torna (codici in dati.ignorati, che vanno anche sul telefono). Il file resta sul computer. */
(function () {
const PI = window.PIANO, TS = window.TESI, C = window.CONTROLLO_TESI, PL = window.PAGINA_LAVORO;
if (!PI || !TS || !C || !PL) return;
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
const dati = id => TS.pulisci(PI.lavori.dati(id));
const salva = (id, f) => { const d = dati(id); f(d); PI.lavori.salvaDati(id, TS.pulisci(d)); };
const ULTIMO = {}; // l'ultimo controllo di ogni tesi, solo in questa finestra (si rifà con un clic)
const serve = () => !!(window.NS && window.NS.api) && !(window.NS_INFO && window.NS_INFO.isExample);
const STILE = { 'autore-anno': 'autore e anno, per esempio (Rossi, 2020)', numerico: 'numeri fra parentesi quadre, per esempio [1]' };
function controllo(pan, id) {
  const d = dati(id), R = ULTIMO[id], ign = d.ignorati;
  let h = `<p class="small">${H(T('Il controllo non usa l\'IA e non cambia il file: legge il testo e segnala cose da guardare. Non dà un voto.'))}</p>`;
  if (!serve()) { pan.innerHTML = h + `<p class="mut">${H(T('Il controllo del file Word si fa dall\'app sul computer: il file resta lì.'))}</p>`; return; }
  if (!d.file) { pan.innerHTML = h + `<p class="mut">${H(T('Indica prima il file Word della tesi in Panoramica.'))} <a href="${H(PL.href(id))}">${H(T('Panoramica'))}</a></p>`; return; }
  h += `<div class="row"><button type="button" class="btn pri" data-tcvia="${H(id)}">${H(R ? T('Controlla di nuovo') : T('Controlla adesso'))}</button><span class="small mut">${H(d.file.percorso.split(/[\\/]/).pop())}</span></div><p class="msg small" data-tcmsg="1" aria-live="polite"></p>`;
  if (R) {
    const L = C.daGuardare(R, ign);
    h += `<p class="small">${H(R.paragrafi)} ${H(T('paragrafi'))} · ${H(R.parole)} ${H(T('parole'))} · ${H(R.capitoli.length)} ${H(T('titoli'))} · ${H(T('controllato il'))} ${H(new Date(R.quando).toLocaleString())}</p>`;
    h += R.stile ? `<p class="small">${H(T('Stile delle citazioni'))}: ${H(T(STILE[R.stile]))}.</p>`
      : !R.stileRiconosciuto ? `<p class="small w">${H(T('Non riconosco lo stile delle citazioni: il confronto fra citazioni e bibliografia è saltato. Controllalo a mano.'))}</p>` : '';
    h += `<h3>${H(T('Da guardare'))} (${L.length})</h3>`;
    h += L.length ? `<ol class="tcl">${L.map(a => `<li><span class="chip">${H(T(C.TIPI[a.tipo] || a.tipo))}</span> <b>${H((a.cap ? a.cap + ' · ' : '') + T('paragrafo') + ' ' + a.n)}</b><br>${H(C.riempi(T(a.modello || a.perche), a.valori))}${a.estratto ? `<br><q class="small mut">${H(a.estratto)}</q>` : ''}<br><button type="button" class="lnk small" data-tcign="${H(a.id)}" data-tcid="${H(id)}">${H(T('Ignora'))}</button></li>`).join('')}</ol>`
      : `<p class="mut">${H(T('Niente da guardare.'))}</p>`;
    const Q = C.confrontaFonti(R, d.fonti, TS.impronteCita);
    if (Q) h += `<h3>${H(T('Le tue Fonti e il file'))}</h3>` + (Q.mancano.length || Q.mai.length ? (Q.mancano.length ? `<p class="small"><b>${H(T('Citati nel file, ma non fra le tue Fonti'))}</b> (${Q.mancano.length})<br><span translate="no">${H(Q.mancano.slice(0, 60).map(x => x[0] + ', ' + x[1]).join(' · '))}</span></p>` : '') + (Q.mai.length ? `<details><summary class="small">${H(T('Fra le tue Fonti, ma non citate nel file'))} (${Q.mai.length})</summary><ul class="small" translate="no">${Q.mai.slice(0, 200).map(f => `<li>${H(TS.testoBib(TS.bibliografia(f, d.stile)))}</li>`).join('')}</ul></details>` : '') : `<p class="small">${H(T('Le citazioni del file e le tue Fonti coincidono.'))}</p>`);
  }
  if (ign.length) h += `<p class="small mut">${H(ign.length)} ${H(T('avvisi ignorati'))} · <button type="button" class="lnk small" data-tcrimetti="${H(id)}">${H(T('Rimettili'))}</button></p>`;
  pan.innerHTML = h;
}
PL.registra('tesi', 'controllo', controllo);
document.addEventListener('click', async e => {
  const b = e.target.closest && e.target.closest('[data-tcvia],[data-tcign],[data-tcrimetti]'); if (!b) return;
  const ds = b.dataset;
  if (ds.tcign) { salva(ds.tcid, d => { d.ignorati = d.ignorati.concat([ds.tcign]); }); PL.render(); return; }
  if (ds.tcrimetti) { salva(ds.tcrimetti, d => { d.ignorati = []; }); PL.render(); return; }
  const id = ds.tcvia, d = dati(id), m = document.querySelector('[data-tcmsg]');
  b.disabled = true; if (m) m.textContent = T('Leggo il file…');
  try {
    const R = await window.NS.api('tesi/controllo', { percorso: d.file.percorso });
    ULTIMO[id] = Object.assign(R, { quando: Date.now() });
    PL.render();
  } catch (er) { b.disabled = false; if (m) m.textContent = T((er && er.message) || 'Non riesco a leggere il file.'); }
});
window.TESICONTROLLO = { controllo, ultimo: ULTIMO };
})();
