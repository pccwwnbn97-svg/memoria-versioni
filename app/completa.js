/* B3 · «Completa la configurazione» nella Home: quello che la prima configurazione non chiede più subito.
   Una riga sola, con la cosa più importante che manca, in quest'ordine: modalità e disciplina (chi ha cominciato da un file), esami (solo studenti senza esami),
   date degli esami (nessun esame ha un appello), IA (se non è collegata), cartelle del materiale (se nessuna è scelta).
   Notifiche e telefono stanno solo nelle Impostazioni.
   - Il pulsante porta nel punto giusto; «Non ora» passa alla voce dopo. «Nascondi» nasconde tutto il riquadro.
   - Le voci fatte spariscono da sole. Nel profilo d'esempio e sul telefono non compare. */
(() => {
const $ = i => document.getElementById(i);
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const NSP = window.NS_PROFILE || {}, INFO = (window.NS && window.NS.info) || {};
const K = 'memoria.completa';
const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
function stato() { try { return Object.assign({ via: false, no: [] }, JSON.parse(localStorage.getItem(K) || '{}')); } catch (e) { return { via: false, no: [] }; } }
function scrivi(s) { try { localStorage.setItem(K, JSON.stringify(s)); } catch (e) { /* niente */ } }
// quali righe servono dipende dalla modalità (web/modalita.js): esami e appelli solo dove ci sono gli esami
// la modalità attiva (con due modalità accese, la riga è quella della modalità in cui sei: web/duemodi.js)
const MODO = () => (window.LAB && window.LAB.mode) || NSP.modalita;
const MD = () => window.MODALITA.di(MODO());
const studente = () => MD().terza.k === 'esami' && MD().funzioni.appelli;
function voci() {
  const ex = Object.values(NSP.esami || {}), out = [];
  // chi ha cominciato da un file sceglie qui modalità e disciplina (web/primofile.js)
  if (NSP.disciplina === '') out.push(['corso', 'Che cosa studi?', 'Scegli modalità e disciplina: l\'app mostra le pagine adatte.', 'Scegli', 'setup:corso']);
  if (studente() && !ex.length) out.push(['esami', 'Aggiungi gli esami', 'Con gli appelli il planner prepara i giorni di studio.', 'Aggiungi', 'setup:piano']);
  const conData = x => /^\d{4}-\d{2}-\d{2}$/.test(x.exam || '') || (x.appelli || []).length || (x.moduli || []).some(m => m && (/^\d{4}-\d{2}-\d{2}$/.test(m.exam || '') || (m.appelli || []).length));
  if (studente() && ex.length && !ex.some(conData)) out.push(['date', 'I tuoi esami non hanno ancora una data', '', 'Aggiungi gli appelli', '#esami']);
  // PhD: il primo progetto e la data d'inizio (servono alle tappe); Curiosi: i temi della domanda del giorno (PLAN-6, punto 16)
  const PI = window.PIANO, lav = t => (PI && PI.lavori && PI.lavori.tutti ? PI.lavori.tutti(t) : []);
  if (MODO() === 'phd' && !lav('progetto').length) out.push(['progetto', 'Crea il primo progetto', 'Domande, articoli, pubblicazioni e diario stanno nel progetto.', 'Crea', '#progetti']);
  if (MODO() === 'phd' && !(NSP.dottorato && NSP.dottorato.inizio)) out.push(['inizio', 'Scrivi quando è iniziato il dottorato', 'Con la data le tappe di ogni anno vanno nel Piano.', 'Scrivi', 'setup:corso']);
  if (MODO() === 'concorsi' && !lav('concorso').length) out.push(['concorso', 'Crea il primo concorso', 'Poi carichi il bando: date, prove e programma si confermano uno per uno.', 'Crea', '#concorsi']);
  if (MODO() === 'curioso' && !(NSP.interessi || []).length) out.push(['temi', 'Scegli i temi della domanda del giorno', 'Così le domande parlano di quello che ti incuriosisce.', 'Scegli', 'setup:corso']);
  if (INFO.provider === 'nessuna') out.push(['ia', 'Collega l\'IA', 'Serve per quiz, orale simulato, spiegazioni e argomenti proposti. Ci sono strade gratuite.', 'Collega', 'setup:ia']);
  if (!MD().spente.includes('corso') && !(NSP.cartelle && NSP.cartelle.radice) && !ex.some(x => x.cartella)) out.push(['cartelle', 'Scegli le cartelle del materiale', 'Slide, sbobine e appunti: l\'app li legge per argomenti, quiz e ricerca.', 'Scegli', 'setup:cartelle']);
  return out;
}
function render() {
  const box = $('hCompleta'); if (!box) return;
  const s = stato(), L = voci().filter(v => !s.no.includes(v[0]));
  const vedi = !s.via && L.length && !INFO.isExample && !!(window.NS && window.NS.api);
  box.hidden = !vedi;
  if (!vedi) { box.innerHTML = ''; return; }
  // una riga: la cosa più importante che manca
  const [k, t, d, b] = L[0];
  box.innerHTML = `<div class="hcomp-h hcomp-r"><span><b>${H(T('Completa la configurazione'))}:</b> ${H(T(t))}${d ? ` <small class="mut">${H(T(d))}</small>` : ''}</span><span class="hcomp-a"><button type="button" class="btn sm" data-comp="${k}">${H(T(b))}</button><button type="button" class="lnk small" data-comp-no="${k}">${H(T('Non ora'))}</button><button type="button" class="lnk small" data-comp-via="1">${H(T('Nascondi'))}</button></span></div>`;
}
document.addEventListener('click', e => {
  const a = e.target.closest('[data-comp],[data-comp-no],[data-comp-via]'); if (!a || !a.closest('#hCompleta')) return;
  const s = stato();
  if (a.dataset.compVia) { s.via = true; scrivi(s); render(); return; }
  if (a.dataset.compNo) { s.no = [...new Set([...s.no, a.dataset.compNo])]; scrivi(s); render(); return; }
  const v = voci().find(x => x[0] === a.dataset.comp); if (!v) return;
  if (v[4].startsWith('setup:')) { if (window.NS && window.NS.setup) window.NS.setup(v[4].slice(6)); return; }
  // le date: la voce sparisce da sola quando un esame ha un appello
  location.hash = v[4].slice(1);
  render();
});
window.COMPLETA = { voci, render };
render();
})();
