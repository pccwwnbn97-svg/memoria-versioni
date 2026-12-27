/* Momenti motivazionali e riflessivi.
   Uno ogni 2-3 giorni di studio fatti (2, 3, 2, 3… contati da st.days: «fatto» e «a metà»), a partire
   dal primo uso: chi ha già tanti giorni non riceve tutti i momenti arretrati.
   Alternati: frase motivazionale all'inizio della sessione guidata, domanda di riflessione alla fine
   («Cosa ti è chiaro?», «Cosa non è ancora chiaro?»; rispondere è facoltativo, le risposte restano nel profilo).
   Non occupano giorni del planner, si saltano e si spengono. Testi in web/dati/momenti.js. */
(() => {
const PI = window.PIANO, M = window.MOMENTI;
if (!PI || !M) return;
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const T = s => (window.I18N && window.I18N.t ? window.I18N.t(s) : s);

const fatti = () => Object.values(PI.st.days || {}).filter(v => v === 'ok' || v === 'half').length;
function stato() {
  const st = PI.st;
  if (!st.momenti || typeof st.momenti !== 'object') st.momenti = { n: 0, off: false, base: fatti(), risposte: [] };
  const m = st.momenti;
  if (!Array.isArray(m.risposte)) m.risposte = [];
  m.n = Math.max(0, m.n | 0); if (typeof m.base !== 'number') m.base = fatti();
  return m;
}
// soglia del momento n in giorni fatti: 2, 5, 7, 10, 12, …
const soglia = n => { let s = 0; for (let i = 0; i <= n; i++) s += i % 2 ? 3 : 2; return s; };
const tipo = n => n % 2 ? 'rif' : 'mot';
const pendente = () => { const m = stato(); return !m.off && fatti() - m.base >= soglia(m.n) ? tipo(m.n) : ''; };
// ordine fisso e mescolato: nessuna ripetizione finché non si sono visti tutti i testi del tipo
function ordine(len) { const a = [...Array(len).keys()]; let x = 7; for (let i = len - 1; i > 0; i--) { x = (x * 48271) % 2147483647; const j = x % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const testo = n => { const L = tipo(n) === 'mot' ? M.motivazionali : M.riflessivi; return L[ordine(L.length)[Math.floor(n / 2) % L.length]]; };

let box = null, prima = null;
function chiudi(salva) {
  const m = stato();
  if (salva && box) {
    const c = box.querySelector('#momChiaro'), nc = box.querySelector('#momNon');
    const a = c ? c.value.trim() : '', b = nc ? nc.value.trim() : '';
    if (a || b) m.risposte.unshift({ d: PI.today(), t: testo(m.n), chiaro: a.slice(0, 2000), non: b.slice(0, 2000) });
    m.risposte = m.risposte.slice(0, 300);
  }
  m.n++; PI.save();
  if (box) box.remove(); box = null;
  if (prima && prima.focus) prima.focus();
  window.dispatchEvent(new CustomEvent('piano-update'));
}
function mostra() {
  if (box) return;
  const m = stato(), n = m.n, rif = tipo(n) === 'rif';
  prima = document.activeElement;
  box = document.createElement('div');
  box.className = 'momento-sfondo';
  box.innerHTML = `<div class="momento card" role="dialog" aria-modal="true" aria-labelledby="momT" aria-describedby="momX">
    <h3 id="momT">${rif ? 'Prima di chiudere' : 'Prima di iniziare'}</h3>
    <p id="momX" class="momento-testo">${H(testo(n))}</p>
    ${rif ? `<label class="momento-f">Cosa ti è chiaro?<textarea id="momChiaro" rows="3"></textarea></label>
    <label class="momento-f">Cosa non è ancora chiaro?<textarea id="momNon" rows="3"></textarea></label>
    <p class="small mut">Rispondere è facoltativo: le risposte restano nel tuo profilo.</p>` : ''}
    <div class="row"><button type="button" class="btn pri" data-mom="ok">${rif ? 'Salva' : 'Iniziamo'}</button><button type="button" class="btn" data-mom="salta">Salta</button><span class="sp"></span><button type="button" class="btn" data-mom="off">Non mostrare più questi momenti</button></div>
  </div>`;
  box.addEventListener('click', e => {
    const b = e.target.closest('[data-mom]'); if (!b) return;
    if (b.dataset.mom === 'off') { stato().off = true; chiudi(false); return; }
    chiudi(b.dataset.mom === 'ok');
  });
  box.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); chiudi(false); return; }
    if (e.key !== 'Tab') return;
    const f = [...box.querySelectorAll('textarea,button')]; const i = f.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
  });
  document.body.appendChild(box);
  (box.querySelector('textarea') || box.querySelector('[data-mom="ok"]')).focus();
}
// inizio sessione guidata (fase 0) e fine (fase 5: il giorno viene segnato subito dopo l'evento)
window.addEventListener('piano-phase', e => {
  if (e.detail === 0 && pendente() === 'mot') mostra();
  if (e.detail === 5) setTimeout(() => { if (pendente() === 'rif') mostra(); }, 0);
});

// profilo: interruttore e riflessioni salvate
function profilo() {
  const el = document.getElementById('pfRifl'), sw = document.getElementById('pfMomenti'); if (!el || !sw) return;
  const m = stato(); sw.checked = !m.off;
  el.innerHTML = m.risposte.length ? m.risposte.map(r => `<article class="card rifl"><p class="small mut">${H(r.d.split('-').reverse().join('/'))} · ${H(T(r.t))}</p>
    ${r.chiaro ? `<p><b>${H(T('Chiaro'))}</b>: ${H(r.chiaro)}</p>` : ''}${r.non ? `<p><b>${H(T('Non ancora chiaro'))}</b>: ${H(r.non)}</p>` : ''}</article>`).join('') : `<p class="mut">${H(T('Nessuna riflessione salvata.'))}</p>`;
}
document.addEventListener('change', e => { if (e.target && e.target.id === 'pfMomenti') { stato().off = !e.target.checked; PI.save(); } });
window.addEventListener('piano-update', profilo);
window.addEventListener('hashchange', () => { if (location.hash === '#profilo') profilo(); });
profilo();

window.MOMENTI_UI = { fatti, soglia, tipo, pendente, testo, mostra, stato, profilo };
})();
