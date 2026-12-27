/* B3 · «Completa la configurazione» nella Home: quello che la prima configurazione (4 passi) non chiede più subito.
   - Esami (solo studenti senza esami), IA (se non è collegata), cartelle del materiale (se nessuna è scelta),
     notifiche e telefono (facoltativi).
   - Ogni voce: il pulsante porta nel punto giusto; «Non ora» la nasconde. «Nascondi» nasconde tutto il riquadro.
   - Le voci fatte spariscono da sole. Nel profilo d'esempio e sul telefono non compare. */
(() => {
const $ = i => document.getElementById(i);
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const NSP = window.NS_PROFILE || {}, INFO = (window.NS && window.NS.info) || {};
const K = 'memoria.completa';
const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
function stato() { try { return Object.assign({ via: false, no: [] }, JSON.parse(localStorage.getItem(K) || '{}')); } catch (e) { return { via: false, no: [] }; } }
function scrivi(s) { try { localStorage.setItem(K, JSON.stringify(s)); } catch (e) { /* niente */ } }
const studente = () => (NSP.modalita || 'studente') === 'studente';
function voci() {
  const ex = Object.values(NSP.esami || {}), out = [];
  if (studente() && !ex.length) out.push(['esami', 'Aggiungi gli esami', 'Con gli appelli il planner prepara i giorni di studio.', 'Aggiungi', 'setup:esami']);
  if (INFO.provider === 'nessuna') out.push(['ia', 'Collega l\'IA', 'Serve per quiz, orale simulato, spiegazioni e argomenti proposti. Ci sono strade gratuite.', 'Collega', 'setup:ia']);
  if ((NSP.modalita || 'studente') !== 'curioso' && !(NSP.cartelle && NSP.cartelle.radice) && !ex.some(x => x.cartella)) out.push(['cartelle', 'Scegli le cartelle del materiale', 'Slide, sbobine e appunti: l\'app li legge per argomenti, quiz e ricerca.', 'Scegli', 'setup:cartelle']);
  if (studente()) out.push(['notifiche', 'Promemoria e notifiche', 'Un avviso prima delle sessioni e degli appelli.', 'Imposta', '#impostazioni/notifiche']);
  if (studente()) out.push(['telefono', 'Porta il piano sul telefono', 'Un file da aprire nell\'app per Android o nel browser del telefono.', 'Apri', '#impostazioni/telefono']);
  return out;
}
function render() {
  const box = $('hCompleta'); if (!box) return;
  const s = stato(), L = voci().filter(v => !s.no.includes(v[0]));
  const vedi = !s.via && L.length && !INFO.isExample && !!(window.NS && window.NS.api);
  box.hidden = !vedi;
  if (!vedi) { box.innerHTML = ''; return; }
  box.innerHTML = `<div class="hcomp-h"><b>${H(T('Completa la configurazione'))}</b><button type="button" class="lnk small" data-comp-via="1">${H(T('Nascondi'))}</button></div>
    <ul>${L.map(([k, t, d, b]) => `<li><span><b>${H(T(t))}</b> <small class="mut">${H(T(d))}</small></span><span class="hcomp-a"><button type="button" class="btn sm" data-comp="${k}">${H(T(b))}</button><button type="button" class="lnk small" data-comp-no="${k}">${H(T('Non ora'))}</button></span></li>`).join('')}</ul>`;
}
document.addEventListener('click', e => {
  const a = e.target.closest('[data-comp],[data-comp-no],[data-comp-via]'); if (!a || !a.closest('#hCompleta')) return;
  const s = stato();
  if (a.dataset.compVia) { s.via = true; scrivi(s); render(); return; }
  if (a.dataset.compNo) { s.no = [...new Set([...s.no, a.dataset.compNo])]; scrivi(s); render(); return; }
  const v = voci().find(x => x[0] === a.dataset.comp); if (!v) return;
  if (v[4].startsWith('setup:')) { if (window.NS && window.NS.setup) window.NS.setup(v[4].slice(6)); return; }
  // notifiche e telefono: una volta aperti, la voce è fatta
  s.no = [...new Set([...s.no, v[0]])]; scrivi(s);
  location.hash = v[4].slice(1);
  render();
});
window.COMPLETA = { voci, render };
render();
})();
