/* Materiale del corso: oltre alla ricerca, si sfogliano le cartelle del computer e il materiale di ogni esame.
   Non è un secondo esploratore: è lo stesso «File e appunti sul computer» della sessione di studio (web/guida.js, #cartelle),
   che si sposta qui mentre la pagina è aperta e torna al suo posto quando la lasci (preferiti, trascrizioni e lettore restano gli stessi). */
(() => {
const $ = i => document.getElementById(i);
let casa = null;   // dove stava: per rimetterlo al suo posto
function ospita() {
  const sec = $('cartelle'), dove = $('cFile'); if (!sec || !dove) return false;
  if (!casa && sec.parentNode !== dove) casa = { padre: sec.parentNode, dopo: sec.nextSibling };
  if (sec.parentNode !== dove) dove.appendChild(sec);
  sec.classList.add('ospite');
  return true;
}
function restituisci() {
  const sec = $('cartelle'); if (!sec || !casa) return;
  if (casa.dopo && casa.dopo.parentNode === casa.padre) casa.padre.insertBefore(sec, casa.dopo); else casa.padre.appendChild(sec);
  sec.classList.remove('ospite'); casa = null;
}
const inCorso = () => { const v = $('v-corso'); return !!(v && !v.hidden); };
window.LAB = window.LAB || {};
const prima = window.LAB.show_corso;
window.LAB.show_corso = () => { if (prima) prima(); if (!ospita()) setTimeout(ospita, 300); };
window.addEventListener('hashchange', () => setTimeout(() => { if (!inCorso()) restituisci(); else ospita(); }, 0));
document.addEventListener('click', e => { const b = e.target.closest('[data-cvai]'); if (!b) return; const el = $(b.dataset.cvai); if (el) { el.scrollIntoView({ block: 'start' }); const f = el.querySelector('input,button,select'); if (f) f.focus({ preventScroll: true }); } });
window.CORSOFILE = { ospita, restituisci };
})();
