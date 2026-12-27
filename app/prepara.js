/* «Prepara le sessioni» (in Studia): una scheda per argomento, pronta prima di sedersi a studiare.
   - Dove studiare: file e pagine (presi dalla fonte dell'argomento, modificabili).
   - Esercizi adatti alla facoltà (scelti da un elenco, più quelli che scrivi tu).
   - Durate: lettura, esercizi, ripasso (minuti, modificabili).
   - Le schede si salvano nel piano (st.schede, per codice dell'argomento) e si cambiano quando vuoi.
   - Funziona senza IA; i file originali non vengono mai aperti in scrittura né modificati: la scheda tiene solo il riferimento.
   - La scheda dell'argomento compare nel giorno del calendario, sotto la sessione. */
(() => {
const PI = window.PIANO, SS = window.SESSIONI;
if (!PI || !SS) return;
const $ = i => document.getElementById(i);
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const NSP = window.NS_PROFILE || {};

// famiglia di esercizi per facoltà: dalla disciplina del profilo, altrimenti dal nome del corso
const ESERCIZI = {
  scienze: ['Schema o disegno a memoria', 'Spiegalo a voce in 2 minuti', 'Tre domande d\'esame', 'Flashcard dei termini nuovi'],
  clinica: ['Procedura passo per passo', 'Caso clinico: cosa osservi e cosa fai', 'Tre domande d\'esame', 'Flashcard dei termini nuovi'],
  diritto: ['Leggi gli articoli citati', 'Caso pratico: chi ha ragione e perché', 'Schema dell\'istituto', 'Domanda d\'orale a voce'],
  calcolo: ['Rifai gli esempi svolti senza guardare', 'Tre esercizi dal libro o dalle esercitazioni', 'Ripeti definizioni e dimostrazioni', 'Aggiorna il formulario'],
  sociale: ['Mappa dei servizi coinvolti', 'Caso: come lo prendi in carico', 'Tre domande d\'esame', 'Parole chiave con la loro definizione'],
  generale: ['Schema dell\'argomento', 'Spiegalo a voce in 2 minuti', 'Tre domande d\'esame', 'Flashcard dei termini nuovi'],
};
function famiglia() {
  const d = NSP.disciplina || '', c = String(NSP.corsoDiLaurea || '').toLowerCase();
  if (d === 'giurisprudenza' || /giurispr|diritto|legge/.test(c)) return 'diritto';
  if (d === 'sanitarie' || /infermier|medicin|ostetr|fisioterap|odontoi|sanitar/.test(c)) return 'clinica';
  if (d === 'fisica' || /ingegn|matemat|fisic|informat|econom|statist|chimic/.test(c)) return 'calcolo';
  if (d === 'servizio-sociale' || /servizio sociale|sociolog/.test(c)) return 'sociale';
  if (d === 'neuro' || d === 'psicologia' || /neuro|psicolog|biolog|biotec/.test(c)) return 'scienze';
  return 'generale';
}
// «lezione 3 pagina 12», «slide2.md pp. 4-7», «cap 5»: file e pagine
function leggiFonte(f) {
  const s = String(f || '').trim(), m = /^(.*?)[\s,;]*\b(?:pagine|pagina|pag\.?|pp?\.)\s*([\d][\d\s,–\-]*)$/i.exec(s);
  return m ? { file: m[1].trim(), pagine: m[2].replace(/\s+/g, '') } : { file: s, pagine: '' };
}
// durate di partenza: la sessione dell'esame divisa 40% lettura, 40% esercizi, 20% ripasso (multipli di 5)
function durate(id) {
  const tot = SS.durata(SS.tipoDi(PI.st.sessioni, id), PI.st.sessioni) || 50, r = x => Math.max(5, Math.round(tot * x / 5) * 5);
  return { lettura: r(0.4), esercizi: r(0.4), ripasso: r(0.2) };
}
function nuova(id, t) {
  const f = leggiFonte(t[1]);
  return { file: f.file.slice(0, 300), pagine: f.pagine.slice(0, 60), esercizi: ESERCIZI[famiglia()].slice(0, 2), min: durate(id), nota: '' };
}
const scheda = uid => PI.st.schede[uid] || null;

let EX = '';
function render() {
  const box = $('prepPag'); if (!box) return;
  const ids = PI.PORDER.filter(id => PI.exStatus(id) !== 'passed' && PI.E[id] && PI.E[id].u.length);
  if (!ids.length) { box.innerHTML = '<p class="small mut">Aggiungi un esame per preparare le sue sessioni.</p>'; return; }
  if (!ids.includes(EX)) EX = ids[0];
  const U = PI.E[EX].u, pronte = U.filter(t => scheda(t[2])).length, fam = famiglia();
  box.innerHTML = `<div class="row argbar"><label class="small">Esame <select data-pe="1">${ids.map(id => `<option value="${H(id)}"${id === EX ? ' selected' : ''}>${H(PI.E[id].n)}</option>`).join('')}</select></label>
      <span class="small mut">${pronte} di ${U.length} schede pronte</span>
      <button type="button" class="btn" data-pt="1"${pronte === U.length ? ' disabled' : ''}>Prepara le schede mancanti</button></div>
    <div class="schede">${U.map(t => card(t, fam)).join('')}</div><p class="msg small" id="prepMsg" aria-live="polite"></p>`;
}
function card(t, fam) {
  const s = scheda(t[2]);
  if (!s) return `<div class="card scheda" data-su="${H(t[2])}"><h3>${H(t[0])}</h3><p class="small mut">${t[1] ? H(t[1]) : 'Nessuna fonte indicata'}</p><button type="button" class="btn" data-pn="1">Prepara la scheda</button></div>`;
  const tutti = [...new Set([...ESERCIZI[fam], ...s.esercizi])];
  return `<div class="card scheda" data-su="${H(t[2])}"><h3>${H(t[0])}</h3>
    <div class="row"><label class="small">File <input data-sf="file" value="${H(s.file)}" placeholder="Es. lezione 3.pdf" aria-label="File di ${H(t[0])}"></label><label class="small">Pagine <input data-sf="pagine" value="${H(s.pagine)}" placeholder="Es. 12-18" style="max-width:110px" aria-label="Pagine di ${H(t[0])}"></label></div>
    <fieldset class="small"><legend>Esercizi</legend>${tutti.map(e => `<label class="blk"><input type="checkbox" data-se="${H(e)}"${s.esercizi.includes(e) ? ' checked' : ''}> ${H(e)}</label>`).join('')}
      <div class="row"><input data-sx="1" placeholder="Un esercizio tuo" aria-label="Un esercizio tuo per ${H(t[0])}"><button type="button" class="lnk" data-sxa="1">Aggiungi</button></div></fieldset>
    <div class="row small">${[['lettura', 'Lettura'], ['esercizi', 'Esercizi'], ['ripasso', 'Ripasso']].map(([k, n]) => `<label>${n} <input type="number" min="0" max="300" step="5" data-sm="${k}" value="${s.min[k]}" style="width:70px"> min</label>`).join('')}<span class="mut">Totale ${PI.minTxt(s.min.lettura + s.min.esercizi + s.min.ripasso)}</span></div>
    <label class="small blk">Nota <input data-sf="nota" value="${H(s.nota)}" aria-label="Nota per ${H(t[0])}"></label>
    <div class="row"><button type="button" class="lnk" data-pd="1">Togli la scheda</button></div></div>`;
}
const salva = (uid, f) => PI.applica(st => { st.schede[uid] = Object.assign({}, st.schede[uid]); f(st.schede[uid]); st.schede[uid].ts = Date.now(); });

document.addEventListener('click', e => {
  const box = $('prepPag'); if (!box || !box.contains(e.target)) return;
  const c = e.target.closest('[data-su]'), uid = c && c.dataset.su, t = uid && PI.E[EX].u.find(x => x[2] === uid);
  if (e.target.closest('[data-pt]')) {
    const L = PI.E[EX].u.filter(x => !scheda(x[2]));
    PI.applica(st => { for (const x of L) st.schede[x[2]] = Object.assign(nuova(EX, x), { ts: Date.now() }); });
    $('prepMsg').textContent = 'Pronte ' + L.length + ' schede: cambiale quando vuoi.';
  }
  else if (e.target.closest('[data-pn]') && t) PI.applica(st => { st.schede[uid] = Object.assign(nuova(EX, t), { ts: Date.now() }); });
  else if (e.target.closest('[data-pd]') && t) { if (confirm('Tolgo la scheda di «' + t[0] + '»?')) PI.applica(st => { delete st.schede[uid]; }); }
  else if (e.target.closest('[data-sxa]') && t) { const i = c.querySelector('[data-sx]'), v = (i.value || '').trim().slice(0, 200); if (v) salva(uid, s => { s.esercizi = [...new Set([...(s.esercizi || []), v])].slice(0, 20); }); }
});
document.addEventListener('change', e => {
  const box = $('prepPag'), x = e.target; if (!box || !box.contains(x)) return;
  if (x.dataset.pe) { EX = x.value; render(); return; }
  const c = x.closest('[data-su]'); if (!c) return;
  const uid = c.dataset.su;
  if (x.dataset.sf) salva(uid, s => { s[x.dataset.sf] = String(x.value || '').trim().slice(0, 300); });
  else if (x.dataset.se) salva(uid, s => { const L = new Set(s.esercizi || []); if (x.checked) L.add(x.dataset.se); else L.delete(x.dataset.se); s.esercizi = [...L]; });
  else if (x.dataset.sm) salva(uid, s => { s.min = Object.assign({}, s.min, { [x.dataset.sm]: Math.max(0, Math.min(300, Math.round((+x.value || 0) / 5) * 5)) }); });
});

// nel giorno del calendario: la scheda sotto la sessione del suo argomento
window.addEventListener('piano-giorno', e => {
  const d = e.detail, box = $('dayInfo'); if (!box) return;
  for (const s of PI.sessDi(d)) {
    const u = s.u >= 0 && PI.E[s.id] ? PI.E[s.id].u[s.u] : null, sc = u && scheda(u[2]); if (!sc) continue;
    const p = document.createElement('div'); p.className = 'small schedag';
    p.innerHTML = `<b>Scheda: ${H(u[0])}</b> · <span>${sc.file ? H(sc.file) : 'file non indicato'}</span>${sc.pagine ? `, <span>pagine ${H(sc.pagine)}</span>` : ''}${sc.esercizi.length ? `<ul>${sc.esercizi.map(x => `<li>${H(x)}</li>`).join('')}</ul>` : ''}<span class="mut">Lettura ${sc.min.lettura}' · esercizi ${sc.min.esercizi}' · ripasso ${sc.min.ripasso}'</span>`;
    box.appendChild(p);
  }
});

window.addEventListener('piano-update', () => { const a = document.activeElement, b = $('prepPag'); if (!(b && a && b.contains(a) && a.tagName === 'INPUT' && a.type !== 'checkbox')) render(); });
window.PREPARA = { render, famiglia, leggiFonte, durate, ESERCIZI };
render();
})();
