/* Incontri con il supervisore o con il relatore (PLAN-6, punti 7 e 15): un solo componente per progetti e tesi.
   Per ogni incontro: data, con chi, che cosa chiedere, che cosa si è deciso, che cosa fare ed entro quando.
   Le cose «da fare entro» diventano scadenze del calendario comune (Piano), legate al lavoro; le fatte restano fatte.
   I dati stanno in dati.incontri del lavoro (web/progettodati.js). L'app prepara i testi, non manda niente. */
(function () {
const PI = window.PIANO, PR = window.PROGETTO;
if (!PI || !PR) return;
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
const itD = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '') ? d.split('-').reverse().join('/') : '';
const uid = () => Date.now().toString(36).slice(-6) + Math.random().toString(36).slice(2, 6);
const incontri = id => PR.pulisciIncontri(PI.lavori.dati(id).incontri);
// chi: «supervisore» (progetto) o «relatore» (tesi), solo per i testi
function html(id, chi) {
  const I = Object.entries(incontri(id)).sort((a, b) => b[1].d.localeCompare(a[1].d)), prossimo = I.find(([, x]) => x.d >= PI.today());
  const nome = chi === 'relatore' ? T('il relatore') : T('il supervisore');
  return `<h3>${H(T('Incontri con'))} ${H(nome)}</h3>
    <p class="small mut">${H(T('Prima dell\'incontro scrivi che cosa chiedere; dopo, che cosa avete deciso e che cosa fare entro quando: le cose da fare vanno nel Piano.'))}</p>
    <form class="card incnuovo" data-incnuovo="${H(id)}">
      <div class="row"><label class="small">${H(T('Data'))} <input type="date" name="d" required value="${H(PI.today())}"></label><label class="small" style="flex:1">${H(T('Con chi'))} <input name="chi" maxlength="120"></label></div>
      <label class="small">${H(T('Da chiedere'))}<textarea name="chiedere" rows="3" maxlength="3000"></textarea></label>
      <label class="small">${H(T('Deciso'))}<textarea name="deciso" rows="2" maxlength="3000"></textarea></label>
      <label class="small">${H(T('Da fare, una cosa per riga; la data dopo il trattino: «Rifare la figura 2 - 2027-01-20»'))}<textarea name="fare" rows="3" maxlength="3000"></textarea></label>
      <div class="row"><button class="btn pri" type="submit">${H(T('Salva l\'incontro'))}</button></div></form>
    ${I.length ? `<ul class="lvlist incl">${I.map(([k, x]) => `<li><b>${H(itD(x.d))}</b>${x.chi ? ' · ' + H(x.chi) : ''}${x === (prossimo && prossimo[1]) ? ` <span class="chip">${H(T('Prossimo'))}</span>` : ''}
      ${x.chiedere ? `<div class="small"><b>${H(T('Da chiedere'))}</b>: <span style="white-space:pre-line">${H(x.chiedere)}</span></div>` : ''}
      ${x.deciso ? `<div class="small"><b>${H(T('Deciso'))}</b>: <span style="white-space:pre-line">${H(x.deciso)}</span></div>` : ''}
      ${x.fare.length ? `<ul class="small">${x.fare.map(f => `<li>${H(f.t)}${f.entro ? ` · ${H(T('entro'))} ${H(itD(f.entro))} <span class="mut">(${H(T('nel Piano'))})</span>` : ''}</li>`).join('')}</ul>` : ''}
      <button type="button" class="lnk small" data-incdel="${H(id)}:${H(k)}">${H(T('Elimina'))}</button></li>`).join('')}</ul>` : `<p class="small mut">${H(T('Ancora nessun incontro.'))}</p>`}`;
}
// «Rifare la figura 2 - 2027-01-20» → { t, entro }
const riga = r => { const m = /^(.*?)\s*[-–—]\s*(\d{4}-\d{2}-\d{2})\s*$/.exec(r); return m ? { t: m[1].trim(), entro: m[2] } : { t: r.trim(), entro: '' }; };
function salva(id, k, inc) {
  const d = PI.lavori.dati(id), M = Object.assign({}, d.incontri);
  if (inc) M[k] = inc; else delete M[k];
  d.incontri = PR.pulisciIncontri(M);
  PI.lavori.salvaDati(id, d);
  PI.applica(st => { st.eventi = PR.aggiornaScadenze(st.eventi, k, d.incontri[k] || null, id); });
  if (window.PAGINA_LAVORO) window.PAGINA_LAVORO.render();
}
document.addEventListener('submit', e => {
  const f = e.target.closest && e.target.closest('[data-incnuovo]'); if (!f) return;
  e.preventDefault();
  const F = f.elements;
  salva(f.dataset.incnuovo, uid(), { d: F.d.value, chi: F.chi.value, chiedere: F.chiedere.value, deciso: F.deciso.value, fare: F.fare.value.split('\n').map(x => x.trim()).filter(Boolean).map(riga) });
});
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-incdel]'); if (!b) return;
  if (!window.confirm(T('Eliminare questo incontro? Le sue scadenze non ancora fatte escono dal Piano.'))) return;
  const [id, k] = b.dataset.incdel.split(':'); salva(id, k, null);
});
window.INCONTRI = { html, riga };
})();
