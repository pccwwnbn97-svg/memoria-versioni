/* Concorsi (PLAN-10, punto 1): la pagina del concorso, la Home e il Profilo nella modalità Concorsi.
   - Il concorso è un lavoro (web/lavori.js, codice cn-…) e si apre nella pagina a schede comune (web/esame.js):
     Panoramica, Bando, Argomenti, Quiz e simulazioni, Errori e dubbi, Domanda e titoli, Esiti.
     Argomenti ed Errori sono le schede dell'esame; le altre le registrano i moduli dei punti seguenti
     (finché una scheda non ha chi la disegna non si vede).
   - window.CONCORSI_UI.registra(scheda, fn) e .cambia(id, f) servono agli altri file dei concorsi. */
(() => {
const PI = window.PIANO, L = window.LAB, C = window.CONCORSO, PL = window.PAGINA_LAVORO;
if (!PI || !L || !C || !PI.lavori) return;
const $ = i => document.getElementById(i);
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
const itD = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '') ? d.split('-').reverse().join('/') : '';
const today = () => PI.today();
const modo = () => L.mode === 'concorsi';
const dati = id => C.pulisciDati(PI.lavori.dati(id));
// cambia i dati di un concorso e ridisegna la pagina aperta
function cambia(id, f) { const d = dati(id); f(d); PI.lavori.salvaDati(id, C.pulisciDati(d)); if (PL) PL.render(); return d; }
const concorsi = () => PI.lavori.tutti('concorso');
const quando = d => { const n = PI.diff(today(), d); return n === 0 ? T('oggi') : n === 1 ? T('domani') : T('tra # giorni').replace('#', n); };
const riga = e => e ? `<b>${H(e.titolo)}</b><span class="small">${H(itD(e.d))}${e.ora ? ' ' + H(e.ora) : ''} · ${H(quando(e.d))}</span>` : '';

/* ---------- Panoramica del concorso ---------- */
const extraPanoramica = [];   // gli altri file aggiungono qui le loro schede (il tuo tempo)
function panoramica(v) {
  return panoramica0(v) + extraPanoramica.map(f => { try { return f(v); } catch (e) { return ''; } }).join('');
}
function panoramica0(v) {
  const d = dati(v.id), tipo = d.tipo, D = C.date(PI.st.eventi, today(), v.id);
  const prova = D.find(e => e.cat === 'prova'), dom = D.find(e => e.cat === 'domanda');
  return `<div class="excard cnvale"><span class="lbl">${H(T('Tipo'))}</span>
      <label class="vh" for="cnTipo">${H(T('Tipo di concorso'))}</label>
      <select id="cnTipo" data-cntipo="${H(v.id)}">${Object.entries(C.TIPI).map(([k, x]) => `<option value="${k}"${k === tipo ? ' selected' : ''}>${H(T(x.nome))}</option>`).join('')}</select>
      <p class="small cnuff">${H(T('Vale il bando ufficiale e le sue rettifiche.'))}</p></div>
    <div class="excard"><span class="lbl">${H(T(C.parola(tipo, 'prova') === 'Test' ? 'Prossimo test' : 'Prossima prova'))}</span>${prova ? riga(prova) : `<span class="small mut">${H(T('Nessuna data confermata: le date arrivano dal bando quando le confermi.'))}</span>`}</div>
    <div class="excard"><span class="lbl">${H(T(C.parola(tipo, 'domanda')))}</span>${dom ? riga(dom) : `<span class="small mut">${H(T('Nessuna scadenza confermata.'))}</span>`}</div>`
    + glossario();
}
// la parola resta italiana (lang="it"), la spiegazione è nella lingua dell'app
// le parole dei concorsi con lo stesso pezzo di «Le mie parole» (web/paroleui.js): una parola si porta tra le tue con un clic
const glossario = () => `<details class="cnglos"><summary>${H(T('Le parole dei concorsi'))}</summary>${window.PAROLEUI
  ? `<ul class="list pwlista">${(C.GLOSSARIO || []).map(([p, s]) => window.PAROLEUI.scheda({ p, app: s }, { glossario: true })).join('')}</ul>`
  : `<dl>${(C.GLOSSARIO || []).map(([p, s]) => `<dt lang="it">${H(p)}</dt><dd>${H(T(s))}</dd>`).join('')}</dl>`}</details>`;
document.addEventListener('change', e => {
  const s = e.target.closest && e.target.closest('[data-cntipo]'); if (!s) return;
  cambia(s.dataset.cntipo, d => { d.tipo = C.tipoValido(s.value); });
});
if (PL) PL.registra('concorso', '__panoramica', panoramica);

/* ---------- Home: la prossima prova, la prossima scadenza della domanda, la sessione di oggi ---------- */
function home() {
  if (!modo()) return;
  const P = C.prossime(PI.st.eventi, today()), oggi = (PI.sessioniOggi && PI.sessioniOggi()) || [];
  const hn = $('hNext');
  if (hn) hn.innerHTML = `<span class="lbl">${H(T('Prossima prova'))}</span>${P.prova ? riga(P.prova) : '<b>—</b>'}<a class="exlink small" href="#concorsi">${H(T('I tuoi concorsi'))}</a>`;
  let box = $('hConcDom');
  const host = hn && hn.parentElement;
  if (!box && host) { box = document.createElement('div'); box.id = 'hConcDom'; box.className = 'box'; host.appendChild(box); }
  if (box) box.innerHTML = `<span class="lbl">${H(T('Scadenza della domanda'))}</span>${P.domanda ? riga(P.domanda) : '<b>—</b>'}`;
  const ht = $('hToday');
  if (ht && !oggi.length) ht.textContent = concorsi().length ? T('Nessuna sessione oggi: puoi fare un quiz o una simulazione dal concorso.') : T('Crea il tuo primo concorso e carica il bando: date, prove e programma si confermano uno per uno.');
  const a = $('hInizia'); if (a && !oggi.length) { a.href = concorsi().length ? '#concorsi' : '#concorsi'; a.textContent = T(concorsi().length ? 'I tuoi concorsi' : 'Nuovo concorso'); }
}
const sh = L.show_home;
L.show_home = () => { if (sh) sh(); home(); };
window.addEventListener('piano-update', () => { if (!location.hash || location.hash === '#home') home(); });
if (modo() && (!location.hash || location.hash === '#home')) setTimeout(home, 0);

/* ---------- Profilo: prove fatte, graduatorie, titoli ---------- */
const extraProfilo = [];   // gli altri file aggiungono qui le loro righe (esiti, titoli)
function renderProfilo() {
  const box = $('pf-concorsi'); if (!box) return;
  box.hidden = !modo() && !concorsi().length;
  if (box.hidden) return;
  const Lc = concorsi();
  box.querySelector('.wrap').innerHTML = `<h2>${H(T('Concorsi'))}</h2>
    ${Lc.length ? `<ul class="lvlist">${Lc.map(v => `<li style="--c:${H(v.c)}"><a href="${H(window.LAVORI.href(v.id))}"><b>${H(v.n)}</b> <span class="chip">${H(T(C.di(v.dati && v.dati.tipo).nome))}</span></a></li>`).join('')}</ul>` : `<p class="small mut">${H(T('Ancora nessun concorso.'))}</p>`}
    ${extraProfilo.map(f => { try { return f(Lc); } catch (e) { return ''; } }).join('')}`;
}
{
  const pm = $('pf-mappa');
  if (pm && !$('pf-concorsi')) { const s = document.createElement('section'); s.className = 'band'; s.id = 'pf-concorsi'; s.innerHTML = '<div class="wrap"></div>'; pm.after(s); }
}
const sp = L.show_profilo;
L.show_profilo = () => { if (sp) sp(); renderProfilo(); };
window.addEventListener('piano-update', () => { if ($('v-profilo') && !$('v-profilo').hidden) renderProfilo(); });

window.CONCORSI_UI = {
  registra: (s, fn) => PL && PL.registra('concorso', s, fn),
  cambia, dati, concorsi, home, renderProfilo, profilo: f => extraProfilo.push(f), panoramica: f => extraPanoramica.push(f), H, T, itD
};
})();
