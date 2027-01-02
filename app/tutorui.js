/* Tutor nella chat: la barra sopra il campo («Prima provo io» / «Dimmelo e basta»), i pulsanti «Dammi un indizio»,
   «Dimmi la risposta», «Cambia argomento», la proposta per l'archivio degli errori e la prova per la padronanza.
   Logica in web/tutor.js. Senza IA: «Spiegalo a parole tue» (tre domande fisse, confronto con il materiale, autovalutazione).
   Stato del tutor per conversazione in c.tu (resta con la chat); la scelta del modo in Misto in localStorage. */
(() => {
const TU = window.TUTOR, G = () => window.GUIDA, PI = window.PIANO;
if (!TU) return;
const $ = i => document.getElementById(i);
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
const KEY = 'memoria.tutorModo';
const salvato = () => { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } };
const lavoro = () => (PI && PI.modoDi ? PI.modoDi() : 'misto');
let azioneDaBottone = '', proposta = null, temaNuovo = null, senza = null;

function modo() { return TU.modoIniziale(lavoro(), salvato()); }
function stato(c) {
  if (!c) return null;
  if (!c.tu || temaNuovo != null) { c.tu = TU.nuovo(temaNuovo || (c.tu && c.tu.tema) || '', modo() || (maiProvato() ? 'prova' : 'diretto')); temaNuovo = null; }
  return c.tu;
}
// l'argomento di oggi non è mai stato provato: la chat propone prima una domanda, anche a chi di solito vuole la risposta subito
const lasciati = new Set();
function maiProvato() { const t = G() ? G().tema() : {}, st = PI && PI.st; return !!(t.uid && st && !(st.prove || []).some(p => p && p.uid === t.uid) && !(st.padronanza || {})[t.uid]); }
const propone = () => { const c = G() && G().chatConv(), t = G() ? G().tema() : {}; return modo() === 'diretto' && !(c && c.m.length) && !(c && c.tu) && temaNuovo == null && maiProvato() && !lasciati.has(t.uid) ? t : null; };
function sceglie(m) {
  try { localStorage.setItem(KEY, m); } catch (e) { /* niente */ }
  const c = G() && G().chatConv(); if (c) { c.tu = TU.nuovo(c.tu ? c.tu.tema : '', m); }
  render();
}

/* ---------- prima dell'invio e dopo la risposta (chiamate da web/guida.js) ---------- */
let ultimo = '';
let tocca = false;   // ha accettato la domanda: questa conversazione parte da «Prima provo io»
function prima(c, testo) {
  if (tocca) { tocca = false; c.tu = TU.nuovo(G().tema().t, 'prova'); }
  const s = stato(c); ultimo = testo;
  if (!s || s.modo !== 'prova') return;
  const az = azioneDaBottone; azioneDaBottone = '';
  if (az === 'indizio' || az === 'svela') { c.tu = TU.passo(s, az); return; }
  if (s.fase === 'chiedi') { if (!s.tema) s.tema = String(testo).slice(0, 200); return; }
  if (!TU.diretta(testo)) c.tu = TU.passo(s, 'risposta');
}
function regole() {
  const c = G() && G().chatConv(); const s = c && c.tu;
  return s ? TU.istruzioni(s, ultimo) : '';
}
function dopo(c, msg) {
  const s = c && c.tu; if (!s || s.modo !== 'prova') { render(); return; }
  const r = TU.leggiEsito(msg.c); msg.c = r.testo;
  if (TU.diretta(ultimo) && s.fase !== 'indizio' && s.fase !== 'spiega') { render(); return; }
  if (s.fase === 'chiedi') c.tu = TU.passo(s, 'chiesto');
  else if (s.fase === 'spiega') { registra(s, null); c.tu = TU.passo(s, 'spiegato'); }
  else if (r.esito) { registra(s, r.esito); c.tu = TU.passo(s, 'esito', r.esito); }
  render();
}
// prova per la padronanza (solo con il codice dell'argomento) e proposta per l'archivio degli errori
function registra(s, esito) {
  const t = G() ? G().tema() : {}, ok = TU.valore(esito, s.indizi, s.svelata);
  if (ok != null && t.uid && PI && PI.addProva && s.tentativi) PI.addProva({ uid: t.uid, ex: t.ex, da: 'tutor', ok });
  if (TU.daArchiviare(esito) || (s.svelata && s.tentativi)) proposta = { domanda: s.tema || t.t || ultimo, mia: ultimo, ex: t.ex, uid: t.uid };
}

/* ---------- barra ---------- */
function render() {
  const bar = $('tuBar'); if (!bar || !G()) return;
  const ia = G().ia(), c = G().chatConv(), s = c && c.tu, m = s ? s.modo : modo();
  if (!ia) { bar.innerHTML = senzaIA(); return; }
  const scelta = m ? '' : `<p class="small">${H(T('Come vuoi partire? Lo ricordo per le prossime volte.'))}</p>`;
  const prova = m === 'prova', pr = propone();
  bar.innerHTML = `${pr ? `<div class="tuprop" role="status"><span class="small">${H(T('Non hai ancora provato'))} «<span translate="no">${H(pr.t)}</span>»: ${H(T('vuoi prima una domanda?'))}</span> <button type="button" class="btn sm pri" data-tu="domanda">${H(T('Fammi una domanda'))}</button><button type="button" class="btn sm" data-tu="lascia">${H(T('Dimmelo e basta'))}</button></div>` : ''}${scelta}<div class="tumodi" role="group" aria-label="${H(T('Modo del tutor'))}">
      <button type="button" class="chip" data-tu="prova" aria-pressed="${prova}">${H(T('Prima provo io'))}</button>
      <button type="button" class="chip" data-tu="diretto" aria-pressed="${m === 'diretto'}">${H(T('Dimmelo e basta'))}</button></div>
    ${prova && c && c.m.length ? `<div class="tuact">
      <button type="button" class="chip" data-tu="indizio" ${s && TU.puoIndizio(s) ? '' : 'disabled'}>${H(T('Dammi un indizio'))}${s && s.indizi ? ` (${s.indizi}/${TU.MAX_INDIZI})` : ''}</button>
      <button type="button" class="chip" data-tu="svela">${H(T('Dimmi la risposta'))}</button>
      <button type="button" class="chip" data-tu="cambia">${H(T('Cambia argomento'))}</button></div>` : ''}
    ${proposta ? `<div class="tuprop" role="status"><span class="small">${H(T('Vuoi mettere questa risposta nell\'archivio degli errori?'))}</span>
      <button type="button" class="btn sm" data-tu="archivia">${H(T('Aggiungi'))}</button><button type="button" class="btn sm" data-tu="no">${H(T('No'))}</button></div>` : ''}`;
}

/* ---------- senza IA: «Spiegalo a parole tue» ---------- */
function senzaIA() {
  if (!senza) return `<div class="tuact"><button type="button" class="chip" data-tu="parole">${H(T('Spiegalo a parole tue'))}</button></div>`;
  const t = G().tema();
  if (senza.passo === 'scrivi') return `<div class="tusenza"><p class="small"><b>${H(T('Spiegalo a parole tue'))}</b>${t.t ? ': «' + H(t.t) + '»' : ''}</p>
    ${TU.SENZA_IA.map((q, i) => `<label class="small">${H(T(q))}<textarea data-tus="${i}" rows="2">${H(senza.r[i] || '')}</textarea></label>`).join('')}
    <div class="row"><button type="button" class="btn sm pri" data-tu="confronta">${H(T('Confronta con il materiale'))}</button><button type="button" class="btn sm" data-tu="chiudi">${H(T('Chiudi'))}</button></div></div>`;
  return `<div class="tusenza"><p class="small">${H(T('Apri la pagina del materiale e confrontala con quello che hai scritto. Com\'è andata?'))}</p>
    <div class="row">${TU.AUTO.map(([k, n]) => `<button type="button" class="btn sm" data-tuauto="${k}">${H(T(n))}</button>`).join('')}</div></div>`;
}

document.addEventListener('input', e => { const i = e.target.dataset && e.target.dataset.tus; if (i != null && senza) senza.r[+i] = e.target.value; });
document.addEventListener('click', e => {
  const b = e.target.closest('#tuBar [data-tu], #tuBar [data-tuauto]'); if (!b) return;
  const a = b.dataset.tu, g = G();
  if (b.dataset.tuauto) {
    const t = g.tema(), esito = b.dataset.tuauto, ok = TU.valore(esito, 0, false);
    if (t.uid && PI && PI.addProva) PI.addProva({ uid: t.uid, ex: t.ex, da: 'tutor', ok });
    if (TU.daArchiviare(esito)) proposta = { domanda: t.t || T('Spiegalo a parole tue'), mia: senza.r.filter(Boolean).join(' · '), ex: t.ex, uid: t.uid };
    senza = null; render(); if (proposta) renderProposta(); return;
  }
  if (a === 'domanda') { const t = g.tema(); tocca = true; g.chatSend(T('Fammi una domanda su') + ' «' + t.t + '»'); return; }
  if (a === 'lascia') { lasciati.add(g.tema().uid); render(); const q = $('chQ'); if (q) q.focus(); return; }
  if (a === 'prova' || a === 'diretto') return sceglie(a);
  if (a === 'indizio') { azioneDaBottone = 'indizio'; g.chatSend(T('Dammi un indizio')); return; }
  if (a === 'svela') { azioneDaBottone = 'svela'; g.chatSend(T('Dimmi la risposta')); return; }
  if (a === 'cambia') { cambia(''); const q = $('chQ'); if (q) { q.value = ''; q.focus(); } return; }
  if (a === 'archivia' && proposta) { if (PI && PI.addWeak) PI.addWeak(proposta.domanda, proposta.ex, { da: 'tutor', mia: proposta.mia, uid: proposta.uid }); proposta = null; render(); return; }
  if (a === 'no') { proposta = null; render(); return; }
  if (a === 'parole') { senza = { passo: 'scrivi', r: [] }; render(); return; }
  if (a === 'confronta') { senza.passo = 'valuta'; render(); return; }
  if (a === 'chiudi') { senza = null; render(); return; }
});
// senza IA la proposta compare nella barra stessa
function renderProposta() {
  const bar = $('tuBar'); if (!bar || !proposta) return;
  bar.insertAdjacentHTML('beforeend', `<div class="tuprop" role="status"><span class="small">${H(T('Vuoi mettere questa risposta nell\'archivio degli errori?'))}</span>
    <button type="button" class="btn sm" data-tu="archivia">${H(T('Aggiungi'))}</button><button type="button" class="btn sm" data-tu="no">${H(T('No'))}</button></div>`);
}
// nuovo argomento: «Cambia argomento» o «Spiegamelo» del lettore
function cambia(tema) {
  const c = G() && G().chatConv();
  if (c) c.tu = TU.nuovo(tema || '', (c.tu && c.tu.modo) || modo() || 'diretto'); else temaNuovo = tema || '';
  proposta = null; render();
}
window.addEventListener('piano-update', render);
document.addEventListener('click', e => { if (e.target.closest('#chNew, #chList [data-o]')) setTimeout(render, 0); });
window.TUTORUI = { modo, prima, regole, dopo, cambia, render, sceglie, stato: () => { const c = G() && G().chatConv(); return c && c.tu; } };
setTimeout(render, 0);
})();
