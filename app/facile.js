/* Lettura facile (PLAN-11, punto 5), per tutti e senza chiedere il perché: in Impostazioni › Aspetto e lingua.
   Righe e lettere più distanziate, righe più corte (la grandezza del testo è nell'Aspetto, web/aspetto.js): classi su <html>, scelta di questo dispositivo
   (come i colori). Lettura a voce nel lettore dei file, con la parola letta evidenziata. Senza IA e senza rete. */
(() => {
const $ = i => document.getElementById(i);
const T = s => window.I18N ? window.I18N.t(s) : s;
const K = 'memoria.facile', OPZ = [['spazi', 'Righe e lettere più distanziate'], ['corte', 'Righe più corte']];
const leggi = () => { try { const o = JSON.parse(localStorage.getItem(K) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } };
function applica() { const o = leggi(); for (const [k] of OPZ) document.documentElement.classList.toggle('lf-' + k, !!o[k]); }
function scheda() {
  const sez = $('imp-aspetto'), g = sez && sez.querySelector('.impg'); if (!g || $('impFacile')) return;
  const o = leggi(), c = document.createElement('div'); c.className = 'card impc'; c.id = 'impFacile';
  c.innerHTML = `<h3>${T('Lettura facile')}</h3>${OPZ.map(([k, t]) => `<p><label><input type="checkbox" data-lf="${k}" ${o[k] ? 'checked' : ''}> ${T(t)}</label></p>`).join('')}
    <p class="small mut">${T('Per tutte le pagine. Nel lettore dei file c\'è anche «Leggi a voce», con la parola letta evidenziata.')}</p>`;
  g.appendChild(c);
  c.addEventListener('change', e => { const k = e.target.dataset.lf; if (!k) return; const x = leggi(); x[k] = e.target.checked; try { localStorage.setItem(K, JSON.stringify(x)); } catch (er) {} applica(); });
}
/* lettura a voce della pagina aperta nel lettore: la parola letta si evidenzia (mark.lfvoce), il testo non cambia */
let attiva = null;
function togliSegno(root) { (root || document).querySelectorAll('mark.lfvoce').forEach(m => { const p = m.parentNode; while (m.firstChild) p.insertBefore(m.firstChild, m); p.removeChild(m); p.normalize(); }); }
function evidenzia(root, i, j) {
  togliSegno(root);
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n, pos = 0;
  while ((n = tw.nextNode())) { const L = n.nodeValue.length; if (pos + L > i) { const a = i - pos, b = Math.min(L, j - pos); if (b <= a) return; const r = document.createRange(); r.setStart(n, a); r.setEnd(n, b); const m = document.createElement('mark'); m.className = 'lfvoce'; try { r.surroundContents(m); } catch (e) {} return; } pos += L; }
}
function voce(root, lingua) {
  const S = window.speechSynthesis, U = window.SpeechSynthesisUtterance;
  if (attiva) { try { S.cancel(); } catch (e) {} togliSegno(attiva); attiva = null; return 'ferma'; }
  if (!S || !U || !root) return 'manca';
  // con le formule si legge la formula in parole; il segno che segue la voce resta spento, perché le lettere non corrispondono più
  const fm = !!root.querySelector('.fm') && window.MATEFUORI; let testo = root.textContent; if (fm) { const c = root.cloneNode(true); c.querySelectorAll('.fm').forEach(x => x.replaceWith(document.createTextNode(x.dataset.fm || ''))); testo = window.MATEFUORI.daLeggere(c.textContent, lingua || (window.I18N && window.I18N.lang) || 'it'); } if (!testo.trim()) return 'vuoto';
  const u = new U(testo); u.lang = lingua || (window.I18N && window.I18N.lang) || 'it'; attiva = root;
  u.onboundary = e => { if (fm || (e.name && e.name !== 'word')) return; const i = e.charIndex || 0, m = /^[\p{L}\p{N}'’-]+/u.exec(testo.slice(i)); if (m) evidenzia(root, i, i + m[0].length); };
  u.onend = u.onerror = () => { togliSegno(root); attiva = null; };
  S.cancel(); S.speak(u); return 'parte';
}
applica();
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', scheda); else scheda();
window.FACILE = { applica, leggi, voce, evidenzia, OPZ };
})();
