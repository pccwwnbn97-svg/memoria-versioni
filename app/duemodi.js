/* Due modalità insieme (PLAN-6, punto 5). Si carica dopo il piano e prima di web/lab.js.
   - La modalità principale è quella del profilo (configurazione). Le altre si accendono in Impostazioni e stanno
     nel piano (st.modi.altre): vanno nella copia dei dati e sul telefono.
   - Quella attiva su questo computer sta nella memoria dell'app (memoria.modoAttivo). Ogni modalità ricorda l'ultima
     pagina (memoria.paginaModo.<k>): passando, si torna lì.
   - Flashcard, note, errori e calendario sono gli stessi in tutte le modalità (un solo piano).
   - Spegnere una modalità non cancella niente: i suoi progetti o percorsi restano e tornano se la riaccendi.
   - Prima di passare, se c'è una sessione aperta o un testo non salvato, l'app chiede. */
(function () {
const M = window.MODALITA, NSP = window.NS_PROFILE || {};
if (!M) return;
const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
const get = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
const set = (k, v) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) { /* niente */ } };
const principale = () => M.valida(NSP.modalita);
const scegliibili = () => M.elenco().map(m => m.k);
function altre() {
  const st = window.PIANO && window.PIANO.st, A = (st && st.modi && Array.isArray(st.modi.altre)) ? st.modi.altre : [];
  return A.filter((k, i) => scegliibili().includes(k) && k !== principale() && A.indexOf(k) === i);
}
const disponibili = () => [principale()].concat(altre());
const attiva = () => { const a = get('memoria.modoAttivo'); return disponibili().includes(a) ? a : principale(); };
// testo scritto e non salvato: i campi cambiati che hanno ancora quel testo. Mandare il modulo o premere un pulsante che salva li toglie;
// i campi che si salvano da soli (Dati, note del giorno, nomi nel menu) e le ricerche non contano.
const DA_SOLI = '[type="search"], #cercaQ, #fcSearch, .dt *, #note, .ascr *, [data-autosalva], [data-autosalva] *', scritti = new Map();
document.addEventListener('input', e => { const t = e.target; if (t && t.matches && t.matches('textarea, input[type="text"], input:not([type])') && !t.matches(DA_SOLI)) scritti.set(t, t.value); }, true);
document.addEventListener('submit', e => { for (const t of [...scritti.keys()]) if (e.target.contains(t)) scritti.delete(t); }, true);
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button.pri, [data-salva]'); if (!b) return; const box = b.closest('form, fieldset, .card, .box, [role=dialog], details, section, .view') || document.body; for (const t of [...scritti.keys()]) if (box.contains(t)) scritti.delete(t); }, true);
const sporco = () => { for (const [t, v] of scritti) if (!t.isConnected || !t.value.trim() || t.value === t.defaultValue && t.value !== v) scritti.delete(t); return scritti.size > 0; };
// passaggio: 1 = si cambia solo pagina, il tempo della sessione continua: contano il testo e le prove aperte
function inCorso(o) {
  const PI = window.PIANO || {}, ora = Date.now(), pag = o && o.passaggio;
  if (!pag && PI.tm && PI.tm.run) return T('C\'è una sessione di studio in corso.');
  if (!pag && PI.fw && PI.fw.run) return T('C\'è uno studio libero in corso.');
  if (window.NS_ORALE_ATTIVO && ora - window.NS_ORALE_ATTIVO < 20 * 6e4) return T('C\'è un orale simulato in corso.');
  if ((window.PROVE_APERTE || []).some(f => f())) return T('C\'è una simulazione in corso.');
  if (sporco()) return T('Hai scritto qualcosa che non hai ancora salvato.');
  return '';
}
function passa(k, chiedi) {
  if (!disponibili().includes(k) || k === attiva()) return false;
  const perche = inCorso();
  if (perche && !(chiedi || window.confirm)(perche + ' ' + T('Se passi ora, quello che non è salvato si perde. Passare lo stesso?'))) return false;
  const prima = attiva(), via = window.GIOCO_ORIZZONTE ? window.GIOCO_ORIZZONTE.cammina(prima, k) : null;   // con il gioco acceso si va a piedi; si può saltare
  set('memoria.paginaModo.' + attiva(), location.hash || '#home');
  set('memoria.modoAttivo', k === principale() ? '' : k);
  scritti.clear();
  if (!via) location.hash = get('memoria.paginaModo.' + k) || '#home';
  // prima il piano va salvato davvero (si salva mezzo secondo dopo ogni modifica): poi si ricarica
  const ora = window.PIANO && window.PIANO.salvaOra ? window.PIANO.salvaOra() : null;
  if (!window.DUEMODI_NO_RELOAD) Promise.all([Promise.resolve(ora).catch(() => 0), via]).then(() => { location.hash = get('memoria.paginaModo.' + k) || '#home'; location.reload(); });
  else if (via) via.then(() => { location.hash = get('memoria.paginaModo.' + k) || '#home'; });
  return true;
}
// Impostazioni: accendere o spegnere le altre modalità. Spegnere tiene i dati, e l'app lo dice.
function imposta(k, on, avvisa) {
  if (!scegliibili().includes(k) || k === principale()) return '';
  const A = altre().filter(x => x !== k).concat(on ? [k] : []);
  window.PIANO.applica(st => { st.modi = { altre: A, mod: Date.now() }; });
  if (!on && attiva() === k) set('memoria.modoAttivo', '');
  const msg = on ? T('Accesa: la trovi con l\'icona in fondo al menu.') : T('Spenta. I suoi dati restano: se la riaccendi li ritrovi.');
  if (avvisa) avvisa(msg);
  return msg;
}
const nome = k => T(M.di(k).breve || M.di(k).nome);
function impostazioniHtml() {
  const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const A = altre(), p = principale();
  return `<fieldset class="impfz impmodi"><legend class="small"><b>${H(T('Altre modalità'))}</b></legend>
    <p class="small mut">${H(T('Principale'))}: <b>${H(nome(p))}</b>. ${H(T('Puoi usarne anche un\'altra: flashcard, note, errori e calendario restano gli stessi.'))}</p>
    ${scegliibili().filter(k => k !== p).map(k => `<label class="small"><input type="checkbox" data-altramodo="${k}"${A.includes(k) ? ' checked' : ''}> <b>${H(nome(k))}</b> · ${H(T(M.di(k).terza.t))}</label>`).join('')}
    <p class="small msg" data-modimsg="1" aria-live="polite"></p></fieldset>`;
}
document.addEventListener('change', e => {
  const c = e.target.closest && e.target.closest('[data-altramodo]'); if (!c || !window.PIANO) return;
  imposta(c.dataset.altramodo, c.checked, m => { const p = document.querySelector('[data-modimsg]'); if (p) p.textContent = m; });
  if (window.DUEMODI_MENU) window.DUEMODI_MENU();
});

/* ---------- «Collega a…» (flashcard, note, scoperte ed errori sono in comune fra le modalità) ----------
   mete(): esami e lavori (progetti, percorsi, tesi) a cui collegare qualcosa.
   sceltaHtml(attr, chiave, attuale, vuoto): il menu «Collega a»; con vuoto c'è anche «Nessuno».
   collegate(k): note dei percorsi e dei progetti e scoperte collegate a k; collegateHtml(k) le mostra nella Panoramica. */
const HX = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const TIPON = { esame: 'Esame', progetto: 'Progetto', percorso: 'Percorso', tesi: 'Tesi', concorso: 'Concorso' };
function mete() {
  const E = (window.PIANO && window.PIANO.E) || {};
  return Object.keys(E).filter(k => E[k] && !E[k].padre).map(k => ({ k, n: E[k].n || k, tipo: E[k].lavoro || 'esame' }));
}
function sceltaHtml(attr, chiave, attuale, vuoto) {
  const L = mete();
  return `<label class="small dmcol">${HX(T('Collega a'))} <select ${attr}="${HX(chiave)}">${vuoto ? `<option value="">${HX(T('Nessuno'))}</option>` : ''}${L.map(m => `<option value="${HX(m.k)}"${m.k === attuale ? ' selected' : ''}>${HX(m.n)} (${HX(T(TIPON[m.tipo] || 'Esame'))})</option>`).join('')}</select></label>`;
}
function collegate(k) {
  const P = window.PIANO, out = [];
  if (!P || !k) return out;
  const LV = P.lavori;
  if (LV) for (const v of LV.tutti()) {
    const d = LV.dati(v.id) || {};
    for (const [nk, x] of Object.entries(d.note || {})) if (x && x.col === k && v.id !== k) out.push({ t: x.t, data: x.data, da: v.n, href: window.LAVORI ? window.LAVORI.href(v.id, 'riprendere') : '' , nk, lav: v.id });
  }
  for (const [sk, x] of Object.entries(P.st.scoperte || {})) if (x && !x.del && x.col === k) out.push({ t: x.t, data: x.data, da: T('Scoperte'), sk });
  return out.sort((a, b) => String(b.data || '').localeCompare(String(a.data || '')));
}
function collegateHtml(k) {
  const L = collegate(k);
  if (!L.length) return '';
  return `<div class="excard dmnote"><span class="lbl">${HX(T('Note collegate'))}</span><ul class="small">${L.slice(0, 20).map(x => `<li>${HX(x.t)} <small class="mut">· ${HX(x.da)}${x.data ? ' · ' + HX(x.data) : ''}</small></li>`).join('')}</ul></div>`;
}
window.DUEMODI = { principale, altre, disponibili, attiva, passa, imposta, inCorso, nome, impostazioniHtml, sporco, mete, sceltaHtml, collegate, collegateHtml };
})();
