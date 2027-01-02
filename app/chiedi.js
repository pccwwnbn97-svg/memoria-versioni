/* La finestra delle domande, una sola per tutta l'app: titolo, testo, percorsi ben visibili, qualche campo e due pulsanti che dicono
   che cosa fanno. CHIEDI({ titolo, testo, percorsi, campi, si, no, pericolo }) → false, oppure { nome del campo: valore }.
   Esc e «Annulla» non fanno niente; il primo pulsante acceso è quello che non cambia nulla se l'azione è pericolosa. */
(() => {
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
let aperta = null;
function campo(c) {
  const id = 'chd-' + c.k;
  if (c.tipo === 'scelta') return `<label for="${id}">${H(T(c.t))}</label><select id="${id}" name="${H(c.k)}">${c.voci.map(v => (v.voci ? `<optgroup label="${H(v.t)}">${v.voci.map(([x, t]) => `<option value="${H(x)}" translate="no"${x === c.v ? ' selected' : ''}>${H(t)}</option>`).join('')}</optgroup>` : `<option value="${H(v[0])}"${v[0] === c.v ? ' selected' : ''}${v[2] ? ' translate="no"' : ''}>${H(v[2] ? v[1] : T(v[1]))}</option>`)).join('')}</select>`;
  if (c.tipo === 'si') return `<label class="chd-ck"><input type="checkbox" name="${H(c.k)}"${c.v ? ' checked' : ''}> ${H(T(c.t))}</label>`;
  if (c.tipo === 'lungo') return `<label for="${id}">${H(T(c.t))}</label><textarea id="${id}" name="${H(c.k)}" rows="5" maxlength="${c.max || 2000}">${H(c.v || '')}</textarea>`;
  return `<label for="${id}">${H(T(c.t))}</label><input id="${id}" name="${H(c.k)}" type="${c.tipo || 'text'}" maxlength="${c.max || 200}" value="${H(c.v || '')}" autocomplete="off">`;
}
window.CHIEDI = o => new Promise(ok => {
  if (aperta) aperta(false);
  const prima = document.activeElement, w = document.createElement('div');
  w.className = 'chd'; w.setAttribute('role', o.pericolo ? 'alertdialog' : 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-labelledby', 'chdT'); w.setAttribute('aria-describedby', 'chdX');
  w.innerHTML = `<form class="chd-c"><h2 id="chdT">${H(T(o.titolo))}</h2><div id="chdX">${o.testo ? `<p>${H(T(o.testo))}</p>` : ''}${(o.percorsi || []).map(([t, p]) => `<p class="chd-p"><span class="small mut">${H(T(t))}</span><br><code translate="no">${H(p)}</code></p>`).join('')}</div>
    ${(o.campi || []).map(campo).join('')}<p class="small chd-m" role="alert" hidden></p>
    <div class="row chd-b"><button type="button" class="btn" data-chd="no">${H(T(o.no || 'Annulla'))}</button><button type="submit" class="btn ${o.pericolo ? 'chd-r' : 'pri'}">${H(T(o.si || 'Continua'))}</button></div></form>`;
  const fine = v => { document.removeEventListener('keydown', tasto, true); w.remove(); aperta = null; if (prima && prima.isConnected && prima.focus) prima.focus({ preventScroll: true }); ok(v); };
  const tasto = e => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fine(false); return; }
    if (e.key !== 'Tab') return;
    const L = [...w.querySelectorAll('input,select,textarea,button')], i = L.indexOf(document.activeElement);
    if (e.shiftKey ? i <= 0 : i === L.length - 1 || i < 0) { e.preventDefault(); L[e.shiftKey ? L.length - 1 : 0].focus(); }
  };
  w.addEventListener('click', e => { if (e.target === w || e.target.closest('[data-chd=no]')) fine(false); });
  w.addEventListener('submit', e => {
    e.preventDefault(); const r = {}; for (const c of o.campi || []) { const x = w.querySelector(`[name="${c.k}"]`); r[c.k] = c.tipo === 'si' ? x.checked : x.value.trim(); }
    const no = o.controlla && o.controlla(r); if (no) { const m = w.querySelector('.chd-m'); m.textContent = T(no); m.hidden = false; return; }
    fine(r);
  });
  document.addEventListener('keydown', tasto, true); document.body.appendChild(w); aperta = fine;
  const f = w.querySelector(o.pericolo ? '[data-chd=no]' : '.chd-c input,.chd-c select') || w.querySelector('[type=submit]'); f.focus(); if (f.select && f.type === 'text') f.select();
});
})();
