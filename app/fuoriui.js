/* «Fuori dai libri» nella pagina dell'esame o del lavoro (PLAN-11, punto 7). Logica in web/fuori.js.
   Da un argomento: «Dove si vede nella realtà?». Si cerca nei miei siti, negli Articoli (OpenAlex, tutte le materie)
   o su Wikipedia, e si tiene un collegamento: notizia, luogo, persona o problema. Per una notizia quattro domande,
   con le risposte scritte dalla persona. Una lettura a settimana si propone una volta sola e non si ricorda mai. */
(() => {
const PI = window.PIANO, F = window.FUORI;
if (!PI || !F) return;
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const T = s => window.I18N ? window.I18N.t(s) : s;
const TIPOT = { notizia: 'Notizia', luogo: 'Luogo', persona: 'Persona', problema: 'Problema' };
const lingua = () => (window.I18N && window.I18N.lingua ? window.I18N.lingua() : 'it');
const M = () => { if (!PI.st.fuori) PI.st.fuori = {}; return PI.st.fuori; };
const argomentiDi = k => { const e = (PI.E || {})[k] || ((PI.lavori && PI.lavori.di && PI.lavori.di(k)) || {}); return (e.u || []).filter(u => u && u[0]).map(u => ({ uid: u[2] || '', t: u[0] })); };
const aperti = new Set(), scelto = {}; let mod = {};   // scelto: l'argomento scelto per esame, resta se la pagina si ridisegna   // per esame: la voce in modifica
function blocco(k) {
  const A = argomentiDi(k), L = F.vivi(M(), k), v = mod[k] ? (M()[mod[k]] || {}) : {}, arg0 = v.arg || scelto[k] || (A[0] && A[0].t) || '';
  const sett = PI.st.fuoriSett || {}, tutte = F.vivi(M()).length;
  return `<details class="card fuori" data-fuori="${H(k)}" ${aperti.has(k) ? 'open' : ''}><summary><b>${T('Dove si vede nella realtà?')}</b> <span class="small mut">${L.length ? L.length : ''}</span></summary>
    <p class="small mut">${T('Una notizia, un luogo, una persona o un problema in cui si vede quello che studi.')}</p>
    <div class="row"><label class="small">${T('Argomento')} ${A.length ? `<select data-fuarg="1">${A.map(a => `<option ${a.t === arg0 ? 'selected' : ''} data-uid="${H(a.uid)}">${H(a.t)}</option>`).join('')}</select>` : `<input data-fuarg="1" value="${H(arg0)}" maxlength="200">`}</label></div>
    <div class="row"><button type="button" class="btn sm" data-fusiti="1">${T('Cerca nei miei siti')}</button><button type="button" class="btn sm" data-fuart="1">${T('Cerca negli Articoli')}</button><a class="btn sm" data-fuwiki="1" target="_blank" rel="noopener noreferrer" href="${H(F.wikipedia(arg0, lingua()))}">${T('Cerca su Wikipedia')}</a></div>
    <form class="fuform" data-fuform="${H(k)}">
      <div class="row"><label class="small">${T('Che cos\'è')} <select name="tipo">${F.TIPI.map(t => `<option value="${t}" ${(v.tipo || 'notizia') === t ? 'selected' : ''}>${T(TIPOT[t])}</option>`).join('')}</select></label>
        <label class="small fucresce">${T('Titolo o nome')} <input name="t" maxlength="300" required value="${H(v.t || '')}"></label></div>
      <label class="small">${T('Collegamento (se c\'è)')} <input name="url" type="url" maxlength="1000" value="${H(v.url || '')}" placeholder="https://"></label>
      <label class="small">${T('Che cosa c\'entra con quello che studi')} <textarea name="nota" rows="2" maxlength="2000">${H(v.nota || '')}</textarea></label>
      <fieldset class="spfs fudom"><legend class="small">${T('Per leggere una notizia: quattro domande. Le risposte le scrivi tu.')}</legend>
        ${F.DOMANDE.map(([q, d]) => `<label class="small">${T(d)} <textarea name="q-${q}" rows="2" maxlength="2000">${H((v.q || {})[q] || '')}</textarea></label>`).join('')}</fieldset>
      <div class="row"><button class="btn pri">${T(mod[k] ? 'Salva le modifiche' : 'Tieni questo collegamento')}</button>${mod[k] ? `<button type="button" class="btn" data-fuannulla="1">${T('Annulla')}</button>` : ''}</div>
    </form>
    ${L.length ? `<ul class="fulista">${L.map(([id, x]) => `<li><span class="chip small">${T(TIPOT[x.tipo])}</span> ${x.url ? `<a href="${H(x.url)}" target="_blank" rel="noopener noreferrer">${H(x.t)}</a>` : `<b>${H(x.t)}</b>`} <span class="small mut">· ${H(x.arg)}</span>${x.nota ? `<br><span class="small">${H(x.nota)}</span>` : ''}
      <span class="row"><button type="button" class="btn sm" data-fuedit="${H(id)}">${T('Cambia')}</button><button type="button" class="btn sm" data-fuvia="${H(id)}">${T('Togli')}</button></span></li>`).join('')}</ul>` : ''}
    ${tutte && !sett.scelta ? `<div class="fusett"><p class="small">${T('Vuoi leggere una notizia a settimana su quello che studi? Te lo chiedo solo questa volta e non ci saranno promemoria.')}</p><div class="row"><button type="button" class="btn sm" data-fusett="si">${T('Sì, una a settimana')}</button><button type="button" class="btn sm" data-fusett="no">${T('No, grazie')}</button></div></div>` : ''}
    ${sett.scelta === 'si' ? `<p class="small mut">${F.letturaSettimana(M(), PI.today()) ? T('Lettura di questa settimana: fatta.') : T('Una lettura a settimana: questa settimana ancora nessuna.')} <button type="button" class="linkbtn small" data-fusett="no">${T('Non la voglio più')}</button></p>` : ''}
    <p class="small" role="status" data-fumsg="1"></p>
  </details>`;
}
function ridisegna(k, msg) {
  const trova = () => [...document.querySelectorAll('[data-fuori]')].find(x => x.dataset.fuori === k);
  const el = trova(); if (!el) return;
  aperti.add(k); el.outerHTML = blocco(k);
  const n = trova(); if (n && msg) n.querySelector('[data-fumsg]').textContent = msg;
}
const argScelto = box => { const s = box.querySelector('[data-fuarg]'); if (!s) return { arg: '', uid: '' }; if (s.tagName === 'SELECT') { const o = s.options[s.selectedIndex]; return { arg: o ? o.textContent : '', uid: o ? o.dataset.uid || '' : '' }; } return { arg: s.value.trim(), uid: '' }; };
function vaiA(tab, input, go, q) {
  location.hash = '#articoli';
  setTimeout(() => { if (window.LAB && window.LAB.setTab) window.LAB.setTab(tab);
    setTimeout(() => { const i = document.getElementById(input); if (i) { i.value = q; const b = document.getElementById(go); if (b) b.click(); } }, 30); }, 30);
}
document.addEventListener('toggle', e => { const d = e.target; if (d && d.dataset && d.dataset.fuori) { if (d.open) aperti.add(d.dataset.fuori); else aperti.delete(d.dataset.fuori); } }, true);
document.addEventListener('change', e => {
  const s = e.target.closest && e.target.closest('[data-fuarg]'); if (!s) return; const box = s.closest('[data-fuori]'), a = box.querySelector('[data-fuwiki]');
  scelto[box.dataset.fuori] = argScelto(box).arg;
  if (a) a.href = F.wikipedia(argScelto(box).arg, lingua());
});
document.addEventListener('input', e => { const s = e.target.closest && e.target.closest('input[data-fuarg]'); if (!s) return; scelto[s.closest('[data-fuori]').dataset.fuori] = s.value; const a = s.closest('[data-fuori]').querySelector('[data-fuwiki]'); if (a) a.href = F.wikipedia(s.value, lingua()); });
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-fusiti],[data-fuart],[data-fuedit],[data-fuvia],[data-fuannulla],[data-fusett]'); if (!b) return;
  const box = b.closest('[data-fuori]'); if (!box) return; const k = box.dataset.fuori, d = b.dataset;
  if (d.fusiti) { vaiA('siti', 'msQ', 'msGo', argScelto(box).arg); return; }
  if (d.fuart) { vaiA('oa', 'oQ', 'oGo', argScelto(box).arg); return; }
  if (d.fuedit) { mod[k] = d.fuedit; ridisegna(k); return; }
  if (d.fuannulla) { delete mod[k]; ridisegna(k); return; }
  if (d.fuvia) { F.togli(M(), d.fuvia); PI.save(); ridisegna(k, T('Collegamento tolto.')); return; }
  if (d.fusett) { PI.st.fuoriSett = { scelta: d.fusett, ts: Date.now() }; PI.save(); ridisegna(k, d.fusett === 'si' ? T('Va bene: lo vedi solo qui, senza promemoria.') : ''); }
});
document.addEventListener('submit', e => {
  const f = e.target.closest && e.target.closest('[data-fuform]'); if (!f) return; e.preventDefault();
  const k = f.dataset.fuform, box = f.closest('[data-fuori]'), a = argScelto(box), el = n => f.querySelector(`[name="${n}"]`);
  const q = {}; for (const [x] of F.DOMANDE) q[x] = el('q-' + x).value;
  const id = mod[k] || 'fu' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const prima = mod[k] && M()[id];
  F.salva(M(), id, { ex: k, uid: prima ? prima.uid : a.uid, arg: prima ? prima.arg : a.arg, tipo: el('tipo').value, t: el('t').value, url: el('url').value, nota: el('nota').value, q });
  delete mod[k]; PI.save(); ridisegna(k, T('Collegamento tenuto.'));
});
window.FUORIUI = { blocco, ridisegna };
})();
