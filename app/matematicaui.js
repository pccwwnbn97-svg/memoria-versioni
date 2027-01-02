/* Scrivere una formula (docs/STRUTTURA.md, «Le formule nei testi»): il pulsante Formula sotto i campi dove si scrive, il riquadro con la tastierina
   e l'anteprima, e «Come si legge» quando in un campo c'è già una formula. Un componente solo per tutta l'app: i campi sono l'elenco CAMPI.
   La logica (trovare, disegnare, spiegare gli errori) sta in web/matematica.js. Il testo dell'utente cambia solo con «Inserisci». */
(() => {
const MA = window.MATEMATICA; if (!MA || !MA.html) return;
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t), $ = i => document.getElementById(i);
// flashcard, note, orale, lettura, foglio accanto, appunti, Spiegalo a qualcuno, prima flashcard, prove d'esame, le mie parole, foglietti
const CAMPI = '#fcQ,#fcA,#note,#orNotes,#orAns,#fAns,[data-pa],[data-pq],[data-lp="testo"],[data-lp="a"],[data-lp="risp"],.fgs textarea,.mle [name=testo],[data-sp="testo"],[data-sp="domande"],[data-pf="dom"],[data-pf="ris"],[data-pw="mia"],[data-pb="testo"],[data-pjnote],#mxSol,#erGiusta';
/* ---------- la tastierina: [nome, che cosa si vede, che cosa si scrive]; «|» è dove va il cursore ---------- */
const TASTI = [
  ['Di base', [['Frazione', '\\frac{a}{b}', '\\frac{|}{}'], ['Potenza', 'x^n', '^{|}'], ['Pedice', 'x_n', '_{|}'], ['Radice', '\\sqrt{x}', '\\sqrt{|}'], ['Radice con indice', '\\sqrt[n]{x}', '\\sqrt[|]{}'], ['Somma', '\\sum', '\\sum_{|}^{}'], ['Integrale', '\\int', '\\int_{|}^{}'], ['Limite', '\\lim', '\\lim_{| \\to }'], ['Matrice', '\\begin{pmatrix}a&b\\\\c&d\\end{pmatrix}', '\\begin{pmatrix} | & \\\\ & \\end{pmatrix}'], ['Parentesi che si adattano', '\\left(x\\right)', '\\left( | \\right)'], ['Vettore', '\\vec{v}', '\\vec{|}'], ['Media', '\\bar{x}', '\\bar{|}']]],
  ['Segni', [['Minore o uguale', '\\le'], ['Maggiore o uguale', '\\ge'], ['Diverso', '\\ne'], ['Circa', '\\approx'], ['Più o meno', '\\pm'], ['Per (punto)', '\\cdot'], ['Per (croce)', '\\times'], ['Infinito', '\\infty'], ['Derivata parziale', '\\partial'], ['Nabla', '\\nabla'], ['Appartiene', '\\in'], ['Unione', '\\cup'], ['Intersezione', '\\cap'], ['Per ogni', '\\forall'], ['Esiste', '\\exists']]],
  ['Lettere greche', 'alpha beta gamma delta varepsilon zeta eta theta lambda mu nu xi pi rho sigma tau varphi chi psi omega Gamma Delta Theta Lambda Sigma Phi Psi Omega'.split(' ').map(x => [x, '\\' + x])],
  ['Frecce', [['Freccia a destra', '\\to'], ['Freccia a sinistra', '\\leftarrow'], ['Implica', '\\Rightarrow'], ['Se e solo se', '\\Leftrightarrow'], ['Equilibrio', '\\rightleftharpoons'], ['Su', '\\uparrow'], ['Giù', '\\downarrow']]],
  ['Unità', [['metri al secondo quadrato', '\\mathrm{m/s^2}'], ['chilogrammi', '\\mathrm{kg}'], ['gradi Celsius', '{}^{\\circ}\\mathrm{C}'], ['ohm', '\\Omega'], ['moli al litro', '\\mathrm{mol/L}'], ['micrometri', '\\mathrm{\\mu m}'], ['newton', '\\mathrm{N}'], ['joule', '\\mathrm{J}'], ['spazio', '\\,', '\\,']]]];
// mette un pezzo nel testo al posto della scelta: dove c'è «|» va quello che era scelto, poi il cursore
function infila(v, a, z, pezzo) { const scelto = v.slice(a, z), i = pezzo.indexOf('|'), spazio = i < 0 && /\\[A-Za-z]+$/.test(pezzo) ? ' ' : ''; const s = i < 0 ? pezzo + spazio : pezzo.replace('|', () => scelto); return { v: v.slice(0, a) + s + v.slice(z), c: a + (i < 0 ? s.length : i + scelto.length) }; }
let W = null;
/* chiedi({ f, blocco }) → { f, blocco } oppure null */
function chiedi(x) {
  x = x || {}; const prima = document.activeElement; if (W) W.remove();
  return new Promise(ok => {
    const w = W = document.createElement('div'); w.className = 'chd fmd'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-labelledby', 'fmT'); w.dataset.nofm = '1';
    w.innerHTML = `<form class="chd-c"><h2 id="fmT">${H(T('Formula'))}</h2>
      <div class="fmk">${TASTI.map(([n, L], g) => `<details${g ? '' : ' open'}><summary>${H(T(n))}</summary><div class="fmks">${L.map((k, i) => `<button type="button" class="fmt" data-fmk="${g}|${i}" aria-label="${H(T(k[0]))}" title="${H(T(k[0]))}"></button>`).join('')}</div></details>`).join('')}
      <details><summary>${H(T('Chimica'))}</summary><label class="small">${H(T('Scrivila come viene: H2O, Ca2+, 2H2 + O2 -> 2H2O'))}<input data-fmchim autocomplete="off" spellcheck="false" translate="no"></label><p class="small mut">${H(T('Pedici, cariche e frecce. Le formule di struttura no: per quelle usa uno schema.'))}</p></details></div>
      <label class="small">${H(T('La formula, in LaTeX'))}<textarea data-fmf rows="3" maxlength="${MA.MAX}" spellcheck="false" autocapitalize="off" translate="no">${H(x.f || '')}</textarea></label>
      <div class="fmv" aria-live="polite" role="status"></div><label class="chd-ck small"><input type="checkbox" data-fmb${x.blocco ? ' checked' : ''}> ${H(T('Da sola su una riga'))}</label>
      <div class="row chd-b"><button type="button" class="btn" data-fmno>${H(T('Annulla'))}</button><button type="submit" class="btn pri">${H(T(x.copia ? 'Copia' : 'Inserisci'))}</button></div></form>`;
    document.body.appendChild(w); const f = w.querySelector('[data-fmf]'), v = w.querySelector('.fmv'), b = w.querySelector('[data-fmb]');
    const vedi = () => { if (!f.value.trim()) { v.className = 'fmv mut small'; v.textContent = T('Qui vedi come viene.'); return true; } const r = MA.disegna(f.value, b.checked); v.className = 'fmv' + (r.html ? '' : ' chd-m small'); if (r.html) v.innerHTML = r.html; else v.textContent = r.errore === 'attesa' ? '…' : T(r.errore) + (r.che ? ' ' + r.che : ''); return !!r.html; };
    const tasti = () => w.querySelectorAll('[data-fmk]').forEach(k => { const [g, i] = k.dataset.fmk.split('|'), t = TASTI[g][1][i], r = t[0] === 'spazio' ? {} : MA.disegna(t[1]); if (r.html) k.innerHTML = r.html; else k.textContent = T(t[0]); });
    const chiudi = r => { w.remove(); if (W === w) W = null; document.removeEventListener('keydown', tast, true); if (prima && prima.isConnected && prima.focus) prima.focus({ preventScroll: true }); ok(r); };
    const tast = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); chiudi(null); } else if (e.key === 'Tab') { const L = [...w.querySelectorAll('summary,button,input,textarea')].filter(z => z.offsetParent !== null || !z.getClientRects), i = L.indexOf(document.activeElement); if (L.length && (e.shiftKey ? i <= 0 : i === L.length - 1)) { e.preventDefault(); L[e.shiftKey ? L.length - 1 : 0].focus(); } } };
    document.addEventListener('keydown', tast, true); tasti(); vedi(); MA.carica().then(si => { if (!w.isConnected) return; if (!si) { v.className = 'fmv chd-m small'; v.textContent = T('Non riesco a caricare il disegno delle formule. Chiudi e riapri Memoria.'); return; } tasti(); vedi(); });
    w.addEventListener('input', e => { if (e.target.dataset.fmchim != null) f.value = MA.chimica(e.target.value); vedi(); }); w.addEventListener('change', vedi);
    w.addEventListener('mousedown', e => { if (e.target.closest('[data-fmk]')) e.preventDefault(); });   // il cursore resta nella formula
    w.addEventListener('click', e => { if (e.target === w || e.target.closest('[data-fmno]')) return chiudi(null); const k = e.target.closest('[data-fmk]'); if (!k) return; const [g, i] = k.dataset.fmk.split('|'), t = TASTI[g][1][i], r = infila(f.value, f.selectionStart, f.selectionEnd, t[2] || t[1]); f.value = r.v; f.focus(); f.setSelectionRange(r.c, r.c); vedi(); });
    w.addEventListener('submit', e => { e.preventDefault(); if (!f.value.trim()) { v.className = 'fmv chd-m small'; v.textContent = T('La formula è vuota.'); f.focus(); return; } if (!vedi()) { f.focus(); return; } chiudi({ f: f.value.trim().replace(/\n\s*\n/g, '\n'), blocco: b.checked }); });
    f.focus(); f.setSelectionRange(f.value.length, f.value.length);
  });
}
/* ---------- in un campo ---------- */
// la formula sotto il cursore, per correggerla; altrimenti se ne aggiunge una
function sotto(v, a) { return MA.spezza(v).find(x => x.f && x.da < a && a < x.a) || null; }
// una riga sola: gli a capo fra $…$ diventano spazi
const scritta = r => (r.blocco ? `$$${r.f}$$` : MA.ce(`$${r.f.replace(/\n/g, ' ')}$`) ? `$${r.f.replace(/\n/g, ' ')}$` : `$\\displaystyle ${r.f.replace(/\n/g, ' ')}$`);
async function inCampo(t) {
  const v = t.value, a = t.selectionStart || 0, z = t.selectionEnd || a, q = sotto(v, a), r = await chiedi(q ? { f: q.f, blocco: q.blocco } : { f: v.slice(a, z).includes('$') ? '' : v.slice(a, z) }); if (!r || !t.isConnected) return;
  const A = q ? q.da : a, Z = q ? q.a : z; let s = scritta(r); if (!r.blocco) { if (/[\p{L}\d]$/u.test(v.slice(0, A))) s = ' ' + s; if (/^[\p{L}\d]/u.test(v.slice(Z))) s += ' '; } else { if (A && v[A - 1] !== '\n') s = '\n' + s; if (v.slice(Z) && v[Z] !== '\n') s += '\n'; }
  if (t.maxLength > 0 && v.length - (Z - A) + s.length > t.maxLength) { if (window.ALBERO) window.ALBERO.dice(T('Non c\'è più spazio in questo campo.')); return; }
  const f = MA.formule(s)[0]; if (f) MA.conferma(f); t.focus(); t.setRangeText(s, A, Z, 'end'); t.dispatchEvent(new Event('input', { bubbles: true })); t.dispatchEvent(new Event('change', { bubbles: true }));
}
let ultimo = null; document.addEventListener('focusin', e => { if (e.target.matches && e.target.matches(CAMPI)) ultimo = e.target; });
function vesti(t) {
  if (t.dataset.fmui || t.readOnly) return; t.dataset.fmui = '1'; const r = document.createElement('div'); r.className = 'fmr'; r.innerHTML = `<button type="button" class="btn sm" data-fmapri>${H(T('Formula'))}</button><div class="fma" hidden><span class="small mut">${H(T('Come si legge'))}</span><div class="fmat" translate="no"></div></div>`;
  const l = t.closest('label') || t.closest('.fgs') || t; l.after(r); t._fm = r; r._t = t; leggi(t);
}
function leggi(t) { const r = t._fm; if (!r) return; const c = MA.ce(t.value), b = r.querySelector('.fma'); if (b.hidden && !c) return; b.hidden = !c; r.querySelector('.fmat').textContent = c ? t.value : ''; }
document.addEventListener('input', e => { if (e.target._fm) leggi(e.target); });
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-fmapri]'); if (!b) return; e.preventDefault(); const t = b.closest('.fmr')._t; if (t) inCampo(t); });
const cerca = r => { if (r.nodeType !== 1) return; if (r.matches(CAMPI)) vesti(r); r.querySelectorAll(CAMPI).forEach(vesti); };
new MutationObserver(L => { for (const m of L) for (const n of m.addedNodes) if (n.isConnected) cerca(n); }).observe(document.body, { childList: true, subtree: true }); cerca(document.body);
// da Cmd+K: nell'ultimo campo aperto, oppure si copia
async function scrivi() { if (ultimo && ultimo.isConnected && ultimo.offsetParent !== null) return inCampo(ultimo); const r = await chiedi({ copia: 1 }); if (!r) return; const s = scritta(r); try { await navigator.clipboard.writeText(s); window.ALBERO.dice(T('Formula copiata: incollala dove vuoi.')); } catch (e) { window.ALBERO.dice(s); } }
/* ---------- nelle forme e nelle celle degli schemi ---------- */
(window.SCHEMIPIU = window.SCHEMIPIU || []).push({ scelta: (A, S) => (S.length === 1 && !S[0].bl && S[0].f !== 'mano' ? `<div class="row"><button type="button" class="btn sm" data-fmsk="${H(S[0].id)}">${H(T('Formula'))}</button></div>` : '') });
document.addEventListener('click', async e => { const b = e.target.closest && e.target.closest('[data-fmsk]'); if (!b || !window.SCHEMIUI) return; const id = b.dataset.fmsk, x = window.SCHEMIUI.testo(id), q = MA.spezza(x).find(z => z.f), r = await chiedi(q ? { f: q.f, blocco: q.blocco } : {}); if (!r) return; const s = scritta(r), f = MA.formule(s)[0]; if (f) MA.conferma(f); window.SCHEMIUI.testo(id, q ? x.slice(0, q.da) + s + x.slice(q.a) : x + (x ? ' ' : '') + s); });
/* ---------- quelle scritte prima ---------- */
function prime() { const b = $('impFormule'); if (!b) return; const n = MA.ferme().length; b.hidden = !n; b.innerHTML = n ? `<h3>${H(T('Formule'))}</h3><p class="small">${H(T('Nei tuoi testi di prima ci sono pezzi fra due simboli del dollaro che sembrano formule. Sono rimasti come li avevi scritti.'))}</p><ul class="small" translate="no">${MA.ferme().slice(0, 5).map(f => `<li><code>$${H(f.slice(0, 80))}$</code></li>`).join('')}${n > 5 ? `<li>+ ${n - 5}</li>` : ''}</ul><button type="button" class="btn" data-fmsi>${H(T('Mostrale come formule'))}</button>` : ''; }
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-fmsi]')) { MA.conferma(); prime(); if (window.ALBERO) window.ALBERO.dice(T('Fatto: adesso si vedono come formule.')); } });
addEventListener('hashchange', () => { if (/^#impostazioni/.test(location.hash)) prime(); }); prime();
window.MATEMATICAUI = { chiedi, scrivi, inCampo, infila, TASTI, CAMPI };
})();
