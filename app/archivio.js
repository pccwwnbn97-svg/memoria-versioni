/* Pagina «Archivio degli errori» (sezione #deboli del planner), con la logica di web/errori.js.
   Filtri per esame, provenienza, tipo e stato; ricerca; tipo di errore facoltativo; chiudi/riapri a mano (resta nello storico);
   «Ripassa solo gli errori di questo esame»; limite al giorno. Gli errori aggiunti da soli (quiz, simulazioni) arrivano con un avviso
   e «Togli». Tutto senza IA. */
(() => {
const PI = window.PIANO, ER = window.ERRORI;
if (!PI || !ER) return;
const $ = i => document.getElementById(i);
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const E = PI.E;
const F = { ex: '', da: '', tipo: '*', stato: 'aperto', q: '' };
const nomeEx = k => E[k] ? E[k].k : '';
const esami = () => [...new Set(PI.ORDER.map(k => E[k].padre || k))].filter(k => E[k]);
const argomento = e => { if (!e.uid) return ''; for (const k of Object.keys(E)) { const t = E[k].u.find(x => x[2] === e.uid); if (t) return t[0]; } return ''; };
const tipoNome = t => (ER.TIPI.find(x => x[0] === t) || ER.TIPI[0])[1];

function monta() {
  const sez = $('deboli'); if (!sez || $('erPage')) return;
  const w = sez.querySelector('.wrap');
  w.querySelector('h2').textContent = 'Archivio degli errori';
  const p = w.querySelector('p.mut'); if (p) p.textContent = 'Domande sbagliate, risposte giuste e il perché, da quiz, simulazioni, orale, pagina bianca, lettura o scritte a mano. Tornano nel ripasso del giorno insieme alle flashcard, con lo stesso ritmo; un errore si chiude dopo 3 risposte giuste in giorni diversi, o a mano, e resta nello storico.';
  const opts = (L, v) => L.map(([k, n]) => `<option value="${H(k)}" ${k === v ? 'selected' : ''}>${H(n)}</option>`).join('');
  $('wkAdd').closest('.row').insertAdjacentHTML('afterend', `<details id="erPiu" class="small"><summary>Più dettagli: la tua risposta, quella giusta, il perché</summary>
      <div class="erform"><label>La tua risposta<textarea id="erMia" rows="2"></textarea></label><label>La risposta giusta<textarea id="erGiusta" rows="2"></textarea></label>
      <label>Perché<input id="erPerche"></label><label>Provenienza<select id="erDa">${opts(ER.DA.map(x => [x, x[0].toUpperCase() + x.slice(1)]), 'a mano')}</select></label>
      <label>Tipo di errore<select id="erTipo">${opts(ER.TIPI, '')}</select></label></div></details>
    <div id="erPage">
      <div class="row erfil" role="group" aria-label="Filtri dell'archivio">
        <select id="erFEx" aria-label="Esame"><option value="">Tutti gli esami</option>${esami().map(k => `<option value="${H(k)}">${H(nomeEx(k))}</option>`).join('')}</select>
        <select id="erFDa" aria-label="Provenienza"><option value="">Ogni provenienza</option>${opts(ER.DA.map(x => [x, x[0].toUpperCase() + x.slice(1)]))}</select>
        <select id="erFTipo" aria-label="Tipo di errore"><option value="*">Ogni tipo</option>${opts(ER.TIPI)}</select>
        <select id="erFStato" aria-label="Stato"><option value="aperto">Aperti</option><option value="chiuso">Chiusi (storico)</option><option value="">Tutti</option></select>
        <input id="erQ" type="search" placeholder="Cerca negli errori" aria-label="Cerca negli errori">
      </div>
      <div class="row"><button type="button" class="btn" id="erSolo" disabled>Ripassa solo gli errori di questo esame</button><button type="button" class="btn" data-condividi="er:?">Condividi</button>
        <label class="small">Errori al giorno nel ripasso <input id="erLim" type="number" min="1" max="100" style="width:5em"></label>
        <span id="erN" class="small mut" aria-live="polite"></span></div>
      <p id="erAvviso" class="small" role="status"></p>
    </div>`);
  $('erFEx').onchange = () => { F.ex = $('erFEx').value; $('erSolo').disabled = !F.ex; render(); };
  $('erFDa').onchange = () => { F.da = $('erFDa').value; render(); };
  $('erFTipo').onchange = () => { F.tipo = $('erFTipo').value; render(); };
  $('erFStato').onchange = () => { F.stato = $('erFStato').value; render(); };
  $('erQ').oninput = () => { F.q = $('erQ').value; render(); };
  $('erLim').onchange = () => { const n = Math.max(1, Math.min(100, Math.round(+$('erLim').value || ER.LIMITE))); PI.applica(s => { s.erroriLimite = n; }); };
  $('erSolo').onclick = () => { if (!F.ex) return; PI.soloErrori(F.ex); const f = $('flash'); if (f && f.scrollIntoView) f.scrollIntoView({ behavior: 'smooth' }); };
  $('erAvviso').addEventListener('click', e => { const b = e.target.closest('[data-togli]'); if (!b) return; PI.applica(s => { for (const k of b.dataset.togli.split(',')) delete s.weak[k]; }); $('erAvviso').textContent = 'Tolti dall\'archivio.'; });
}
// voce dell'elenco
function voce(k, e) {
  const ch = e.stato === 'chiuso';
  return `<li class="er${ch ? ' done' : ''}"><details><summary><span><b>${H(e.domanda)}</b><br><small class="mut">${H(nomeEx(e.ex))}${argomento(e) ? ' · ' + H(argomento(e)) : ''} · ${H(e.da)} · ${H(PI.shortD ? PI.shortD(e.at) : e.at)} · ${ch ? 'chiuso' : 'aperto, giuste ' + (e.giuste || []).length + ' su ' + ER.GIUSTE}${e.tipo ? ' · ' + H(tipoNome(e.tipo)) : ''}</small></span></summary>
    ${e.riform ? `<p class="small"><span class="iatag">Riformulata dall'IA</span> ${H(e.riform)}</p>` : ''}
    ${e.mia ? `<p class="small"><b>La mia risposta:</b> ${H(e.mia)}</p>` : ''}${e.giusta ? `<p class="small"><b>Giusta:</b> ${H(e.giusta)}</p>` : ''}${e.perche ? `<p class="small"><b>Perché:</b> ${H(e.perche)}</p>` : ''}
    <div class="row"><label class="small">Tipo <select data-ertipo="${H(k)}">${ER.TIPI.map(([v, n]) => `<option value="${v}" ${v === e.tipo ? 'selected' : ''}>${H(n)}</option>`).join('')}</select></label>
      ${window.DUEMODI && window.DUEMODI.sceltaHtml ? window.DUEMODI.sceltaHtml('data-ercol', k, e.ex, false) : ''}
      ${ch ? `<button type="button" class="btn sm" data-erapri="${H(k)}">Riapri</button>` : `<button type="button" class="btn sm" data-erchiudi="${H(k)}">Chiudi: ora la so</button>`}
      ${e.path ? `<button type="button" class="btn sm" data-dapri-err="${H(k)}">Apri la pagina${e.pag ? ' ' + e.pag : ''}</button>` : ''}
      <button type="button" class="btn sm" data-ertogli="${H(k)}">Togli</button></div></details></li>`;
}
function render() {
  monta(); if (!$('erPage')) return;
  const st = PI.st, L = ER.filtra(st.weak, F);
  $('erLim').value = st.erroriLimite || ER.LIMITE;
  const aperti = Object.values(st.weak).filter(e => e.stato !== 'chiuso').length, chiusi = Object.keys(st.weak).length - aperti;
  $('erN').textContent = aperti + ' aperti · ' + chiusi + ' chiusi';
  $('wkList').innerHTML = L.length ? L.slice(0, 300).map(([k, e]) => voce(k, e)).join('') : `<li><span class="mut">${F.stato === 'chiuso' ? 'Nessun errore chiuso con questi filtri.' : 'Nessun errore aperto con questi filtri.'}</span></li>`;
}
document.addEventListener('change', e => {
  // «Collega a…»: l'errore passa a un altro esame o lavoro (l'argomento era di quello di prima, quindi si toglie)
  const c = e.target.closest && e.target.closest('[data-ercol]');
  if (c) { if (!E[c.value]) return; PI.applica(s => { const x = s.weak[c.dataset.ercol]; if (x) { x.ex = c.value; delete x.uid; x.colMod = Date.now(); } }); return; }
  const t = e.target.closest && e.target.closest('[data-ertipo]'); if (!t) return;
  PI.applica(s => { if (s.weak[t.dataset.ertipo]) s.weak[t.dataset.ertipo].tipo = t.value; });
});
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-erchiudi],[data-erapri],[data-ertogli],[data-dapri-err]'); if (!b) return;
  const oggi = PI.today();
  if (b.dataset.erchiudi) PI.applica(s => { const x = s.weak[b.dataset.erchiudi]; if (x) s.weak[b.dataset.erchiudi] = ER.chiudi(x, oggi); });
  if (b.dataset.erapri) PI.applica(s => { const x = s.weak[b.dataset.erapri]; if (x) s.weak[b.dataset.erapri] = ER.riapri(x, oggi); });
  if (b.dataset.ertogli) PI.applica(s => { delete s.weak[b.dataset.ertogli]; });
  if (b.dataset.dapriErr) { const x = PI.st.weak[b.dataset.dapriErr]; if (x && window.LEGGI) window.LEGGI.apri(x.path, x.pag); }
});
// avviso dopo un'aggiunta automatica, con «Togli»
function avvisa(ids, dove) {
  if (!ids.length) return;
  const t = ids.length === 1 ? '1 risposta sbagliata è entrata nell\'archivio degli errori.' : ids.length + ' risposte sbagliate sono entrate nell\'archivio degli errori.';
  const html = `${t} <button type="button" class="btn sm" data-togli="${H(ids.join(','))}">Togli</button>`;
  for (const el of [$('erAvviso'), dove].filter(Boolean)) el.innerHTML = html;
  if (dove && !dove.dataset.erav) { dove.dataset.erav = '1'; dove.addEventListener('click', ev => { const b = ev.target.closest('[data-togli]'); if (!b) return; PI.applica(s => { for (const k of b.dataset.togli.split(',')) delete s.weak[k]; }); dove.textContent = 'Tolti dall\'archivio.'; }); }
}
window.addEventListener('piano-update', render);
window.ARCHIVIO = { render, avvisa, filtri: F };
render();
})();
