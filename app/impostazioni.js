/* B4 · Impostazioni: quello che decidi (il Profilo mostra quello che hai fatto).
   Una pagina con le schede in alto (#impTabs) e la ricerca, che guarda in tutte: Studio, Notifiche, IA, Cartelle, Telefono, Aspetto e lingua, Dati.
   Ogni impostazione sta in un posto solo; dalle altre pagine si arriva con #impostazioni/<parte>.
   IA, cartelle e corso si cambiano in una finestra con quella parte sola (web/onboarding.js, NS.setup(parte)).
   Sul telefono (niente NS.api) IA, cartelle e corso non ci sono: si cambiano sul computer. */
(() => {
const $ = i => document.getElementById(i);
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
const NSP = window.NS_PROFILE || {}, INFO = (window.NS && window.NS.info) || {};
const desk = () => !!(window.NS && window.NS.api);
const MODI = Object.fromEntries(window.MODALITA.elenco().map(m => [m.k, m.breve || m.nome]));

// PLAN-6, punto 4: funzioni spente in questa modalità che si possono accendere (web/modalita.js, «accendibili»).
// La scelta sta nel piano (st.funzioni): copia dei dati e telefono.
const FUNZT = { piano: ['Piano', 'Calendario, sessioni e impegni, come per gli esami.'], padronanza: ['Padronanza', 'Quanto sai di ogni argomento, dalle prove delle sessioni.'], simulazioni: ['Prova a voce', 'Domande a voce con il timer, come un orale.'] };
function funzioniHtml() {
  const M = window.MODALITA, PI = window.PIANO, mode = (window.LAB && window.LAB.mode) || 'studente', acc = (M.di(mode).accendibili || []);
  if (!acc.length || !PI || !PI.st) return '';
  return `<fieldset class="impfz"><legend class="small"><b>${H(T('Funzioni da accendere'))}</b></legend>${acc.map(f => `<label class="small"><input type="checkbox" data-funz="${f}"${M.accesa(mode, f, PI.st.funzioni) ? ' checked' : ''}> <b>${H(T((FUNZT[f] || [f])[0]))}</b> · ${H(T((FUNZT[f] || ['', ''])[1]))}</label>`).join('<br>')}</fieldset>`;
}
document.addEventListener('change', e => { if (e.target.id === 'impBreve' && window.STRUTTURA) window.STRUTTURA.mostraTutto(!e.target.checked); });
document.addEventListener('change', e => { const m = e.target.dataset && e.target.dataset.menu; if (m && window.ALBERO) window.ALBERO.imposta({ [m]: e.target.checked }); });
document.addEventListener('change', e => {
  const c = e.target.closest && e.target.closest('[data-funz]'); if (!c || !window.PIANO || !window.PIANO.funzione) return;
  window.PIANO.funzione(c.dataset.funz, c.checked);
});
function schede() {
  const c = $('impCorso');
  if (c) {
    const uni = NSP.universita && NSP.universita.nome;
    c.innerHTML = `<h3>${H(T('Corso e modalità'))}</h3><p class="small">${H(T(MODI[NSP.modalita || 'studente'] || 'Studente'))}${NSP.corsoDiLaurea ? ' · ' + H(NSP.corsoDiLaurea) : ''}${uni ? ' · ' + H(uni) : ''}</p>
      <div class="row"><button type="button" class="btn" data-imp="corso">${H(T('Cambia'))}</button>${(NSP.modalita || 'studente') === 'studente' ? `<button type="button" class="btn" data-imp="piano">${H(T('Ricarica il piano di studi'))}</button>` : ''}</div>${funzioniHtml()}${window.DUEMODI ? window.DUEMODI.impostazioniHtml() : ''}`;
  }
  const ia = $('impIa');
  if (ia) {
    const no = !INFO.provider || INFO.provider === 'nessuna';
    ia.innerHTML = `<p>${no ? H(T('Nessuna IA collegata. Ci sono strade gratuite: Gemini con un account Google, oppure un modello sul tuo computer.')) : `${H(T('Collegata'))}: <b>${H(INFO.label || INFO.provider)}</b>${INFO.model ? ' · ' + H(INFO.model) : ''}`}</p>
      <div class="row"><button type="button" class="btn" data-imp="ia">${H(T(no ? 'Collega' : 'Cambia'))}</button></div>`;
  }
  const ca = $('impCartelle');
  if (ca) {
    const r = NSP.cartelle && NSP.cartelle.radice, n = Object.values(NSP.esami || {}).filter(x => x.cartella).length;
    ca.innerHTML = `<p>${r ? `${H(T('Cartella principale'))}: <code>${H(r)}</code>` : H(T('Nessuna cartella scelta.'))}${n ? ' · ' + H(T('# esami con la loro cartella').replace('#', n)) : ''}</p>
      <p class="small mut">${H(T('Slide, sbobine e appunti: l\'app li legge per argomenti, quiz e ricerca.'))}</p>
      <div class="row"><button type="button" class="btn" data-imp="cartelle">${H(T('Scegli'))}</button><button type="button" class="btn" data-imp="materiale">${H(T('Materiale per esame'))}</button></div>`;
  }
  if ($('impBreve') && window.STRUTTURA) $('impBreve').checked = window.STRUTTURA.breve();
  if (window.ALBERO) { const m = window.ALBERO.menu(); document.querySelectorAll('[data-menu]').forEach(c => { c.checked = m[c.dataset.menu]; }); }
  const lang = $('pfLang');
  if (lang && window.I18N && !lang.firstChild) {
    lang.innerHTML = window.I18N.select('id="pfLangSel" aria-label="Lingua dell\'app"');
    $('pfLangSel').addEventListener('change', e => window.I18N.set(e.target.value));
  }
  document.querySelectorAll('#v-impostazioni [data-desk]').forEach(el => { el.hidden = !desk(); });
}

/* ---------- Ricerca: mostra solo i riquadri che contengono le parole (nella lingua dell'app) ---------- */
const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
// la scheda aperta viene dall'indirizzo (LAB.impParte); senza, o se qui non c'è, la prima
function parte() { const L = [...document.querySelectorAll('#impTabs [data-impt]')].filter(a => !a.hidden).map(a => a.dataset.impt), p = window.LAB && window.LAB.impParte; return L.includes(p) ? p : L[0]; }
function cerca(q) {
  const n = norm(q).trim(), sez = [...document.querySelectorAll('#v-impostazioni .impsez')], qui = parte();
  for (const a of document.querySelectorAll('#impTabs [data-impt]')) { const on = !n && a.dataset.impt === qui; a.setAttribute('aria-selected', String(on)); a.tabIndex = a.dataset.impt === qui ? 0 : -1; }
  let tot = 0;
  for (const s of sez) {
    if (s.dataset.desk && !desk()) { s.hidden = true; continue; }
    const titolo = norm(s.querySelector('h2') && s.querySelector('h2').textContent);
    const pezzi = [...s.querySelectorAll('.impg > *, .rem > *')];
    let vis = 0;
    for (const p of pezzi) {
      const ok = !n || titolo.includes(n) || norm(p.textContent).includes(n);
      p.classList.toggle('impoff', !ok);
      if (ok && !(p.dataset.desk && !desk())) vis++;
    }
    const tutta = !n ? s.dataset.sez === qui : titolo.includes(n) || vis > 0 || (!pezzi.length && norm(s.textContent).includes(n));
    s.hidden = !tutta; if (tutta) tot++;
  }
  const out = $('impQn'); if (out) out.textContent = n ? (tot ? '' : T('Nessuna impostazione trovata.')) : '';
}

document.addEventListener('input', e => { if (e.target && e.target.id === 'impQ') cerca(e.target.value); });
document.addEventListener('click', e => {
  const b = e.target.closest('#v-impostazioni [data-imp]'); if (!b || !window.NS || !window.NS.setup) return;
  window.NS.setup(b.dataset.imp);
});

window.LAB = window.LAB || {};
const prima = window.LAB.show_impostazioni;
// da una scheda all'altra (o da un collegamento) la ricerca si svuota: si vede la scheda chiesta
window.LAB.show_impostazioni = cambio => { if (prima) prima(); schede(); const q = $('impQ'); if (q && (cambio || window.LAB.impParte)) q.value = ''; cerca(q ? q.value : ''); };
window.IMPOSTAZIONI = { cerca, schede };
schede(); cerca('');
})();
