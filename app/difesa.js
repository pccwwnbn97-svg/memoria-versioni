/* Prova della difesa (PLAN-6, punti 7 e 15): le domande che ti aspetti, scritte da te nel progetto o nella tesi
   (dati.domandeDifesa: { k: { q, a } }, «a» è la tua traccia di risposta), si provano in Studia › Orale simulato
   senza IA: una domanda a caso, il timer dell'orale, poi la tua traccia per confrontare.
   Per la tesi, senza domande tue, ci sono domande generali per tipo di tesi (non dipendono dalla materia). */
(function () {
const PI = window.PIANO, LV = window.LAVORI;
if (!PI || !LV) return;
const $ = i => document.getElementById(i);
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
const uid = () => Date.now().toString(36).slice(-6) + Math.random().toString(36).slice(2, 6);
const GENERALI = {
  comune: ['Perché hai scelto questo argomento?', 'Qual è la domanda della tua tesi, in una frase?', 'Qual è il limite più grande del tuo lavoro?', 'Che cosa faresti dopo, con più tempo?', 'Quale fonte ti è stata più utile, e perché?'],
  sperimentale: ['Perché hai scelto questo metodo e non un altro?', 'Come hai controllato che i dati fossero affidabili?', 'Che cosa dicono i risultati che non ti aspettavi?', 'Come si confrontano i tuoi risultati con quelli di altri studi?'],
  compilativa: ['Come hai scelto le fonti, e quali hai lasciato fuori?', 'Su che cosa gli autori che hai letto non sono d\'accordo?', 'Che cosa aggiunge il tuo confronto a quello che c\'era già?'],
  progettuale: ['Quali requisiti hai fissato, e perché?', 'Quale alternativa hai scartato, e perché?', 'Come hai verificato che il progetto funziona?'],
  giuridica: ['Quali norme sono centrali per il tuo tema?', 'Dove dottrina e giurisprudenza non sono d\'accordo?', 'Quale soluzione proponi, e con quali argomenti?'],
  umanistica: ['In quale contesto vanno letti i testi che analizzi?', 'Quale passo è il più importante per la tua lettura, e perché?', 'Come si colloca la tua interpretazione rispetto a quelle già proposte?']
};
const generali = tipo => GENERALI.comune.concat(GENERALI[tipo] || []);
const mie = id => { const D = PI.lavori.dati(id).domandeDifesa || {}; return Object.entries(D).filter(([, x]) => x && x.q).map(([k, x]) => ({ k, q: String(x.q), a: String(x.a || '') })); };
// le domande di un lavoro: le tue; per la tesi, se non ne hai, quelle generali del suo tipo
const domande = id => { const M = mie(id); if (M.length || LV.tipoDi(id) !== 'tesi') return M; return generali((PI.lavori.dati(id) || {}).tipoTesi).map((q, i) => ({ k: 'g' + i, q: T(q), a: '', generale: true })); };

// il riquadro per scrivere le domande (nel progetto e nella tesi)
function html(id) {
  const M = mie(id);
  return `<div class="card difesa"><h3>${H(T('Domande per la discussione'))}</h3>
    <p class="small mut">${H(T('Scrivi le domande che ti aspetti e, se vuoi, la traccia della tua risposta. Le provi in Studia › Orale simulato, con il timer e senza IA.'))}</p>
    <form data-difnuova="${H(id)}"><input name="q" required maxlength="400" placeholder="${H(T('Una domanda che potrebbero farti'))}" aria-label="${H(T('Una domanda che potrebbero farti'))}">
      <textarea name="a" rows="2" maxlength="3000" placeholder="${H(T('La traccia della tua risposta (facoltativa)'))}" aria-label="${H(T('La traccia della tua risposta (facoltativa)'))}"></textarea>
      <div class="row"><button class="btn" type="submit">${H(T('Aggiungi la domanda'))}</button><a class="btn" href="#orale" data-difprova="${H(id)}">${H(T('Prova in Studia'))}</a></div></form>
    ${M.length ? `<ol class="small">${M.map(x => `<li>${H(x.q)}${x.a ? ' <span class="mut">· ' + H(T('con traccia')) + '</span>' : ''} <button type="button" class="lnk" data-difdel="${H(id)}:${H(x.k)}">${H(T('Elimina'))}</button></li>`).join('')}</ol>`
      : LV.tipoDi(id) === 'tesi' ? `<p class="small mut">${H(T('Finché non scrivi le tue, in Studia trovi domande generali per il tuo tipo di tesi.'))}</p>` : ''}</div>`;
}
const salva = (id, f) => { const d = PI.lavori.dati(id); d.domandeDifesa = Object.assign({}, d.domandeDifesa); f(d.domandeDifesa); PI.lavori.salvaDati(id, d); if (window.PAGINA_LAVORO) window.PAGINA_LAVORO.render(); };
document.addEventListener('submit', e => {
  const f = e.target.closest && e.target.closest('[data-difnuova]'); if (!f) return;
  e.preventDefault();
  const q = f.elements.q.value.trim(); if (!q) return;
  salva(f.dataset.difnuova, D => { D[uid()] = { q: q.slice(0, 400), a: f.elements.a.value.trim().slice(0, 3000) }; });
});

/* ---------- Studia › Orale simulato: le mie domande, senza IA ---------- */
let scelta = '', ultima = null;
function lavoriConDomande() { return ['progetto', 'tesi'].flatMap(t => PI.lavori.tutti(t)).filter(v => domande(v.id).length); }
function barra() {
  const or = $('orAsk'); if (!or) return;
  let box = $('orMie');
  if (!box) { box = document.createElement('div'); box.id = 'orMie'; box.className = 'row'; or.parentElement.after(box); }
  const L = lavoriConDomande();
  box.hidden = !L.length; if (!L.length) { box.innerHTML = ''; return; }
  if (!L.some(v => v.id === scelta)) scelta = L[0].id;
  box.innerHTML = `<label class="small">${H(T('Le mie domande'))} <select id="orMieL">${L.map(v => `<option value="${H(v.id)}"${v.id === scelta ? ' selected' : ''}>${H(v.n)}</option>`).join('')}</select></label>
    <button class="btn" type="button" id="orMieQ">${H(T('Una delle mie domande (senza IA)'))}</button><button class="btn" type="button" id="orMieA" hidden>${H(T('Mostra la mia traccia'))}</button>`;
}
function una() {
  const D = domande(scelta); if (!D.length) return;
  let x = D[Math.floor(Math.random() * D.length)];
  if (D.length > 1 && ultima && x.k === ultima.k) x = D[(D.indexOf(x) + 1) % D.length];
  ultima = x; window.NS_ORALE_ATTIVO = Date.now();
  $('orQ').textContent = x.q; $('orAns').value = '';
  const a = $('orMieA'); if (a) a.hidden = false;
  const fb = $('orFb'); if (fb) { fb.className = 'fb mut'; fb.textContent = T('Rispondi a voce o per scritto, con il timer se vuoi; poi guarda la tua traccia.'); }
  const af = $('orAfter'); if (af) af.hidden = true;
}
function traccia() {
  const fb = $('orFb'); if (!fb || !ultima) return;
  fb.className = 'fb';
  fb.innerHTML = ultima.a ? `<b>${H(T('La tua traccia'))}</b><p style="white-space:pre-line">${H(ultima.a)}</p>` : `<p class="mut">${H(ultima.generale ? T('È una domanda generale: confronta la risposta con le tue note e con la tesi.') : T('Per questa domanda non hai scritto una traccia: aggiungila nel progetto o nella tesi.'))}</p>`;
}
document.addEventListener('click', e => {
  const t = e.target;
  if (t.id === 'orMieQ') { una(); return; }
  if (t.id === 'orMieA') { traccia(); return; }
  const p = t.closest && t.closest('[data-difprova]'); if (p) { scelta = p.dataset.difprova; return; }
  const d = t.closest && t.closest('[data-difdel]'); if (d) { const [id, k] = d.dataset.difdel.split(':'); salva(id, D => { delete D[k]; }); }
});
document.addEventListener('change', e => { if (e.target.id === 'orMieL') scelta = e.target.value; });
window.addEventListener('hashchange', () => { if (/^#(orale|studio)/.test(location.hash)) barra(); });
window.addEventListener('piano-update', barra);
setTimeout(barra, 0);
window.DIFESA = { html, domande, generali, barra, una, traccia, GENERALI };
})();
