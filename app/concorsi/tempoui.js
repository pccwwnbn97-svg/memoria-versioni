/* «Il tuo tempo» (PLAN-10, punto 5), nella Panoramica di ogni concorso: è lo stesso per tutti i concorsi.
   - Minuti per giorno della settimana e, se una settimana è diversa, solo per quella settimana. Stanno in
     st.sessioni.concorsi (impostazioni delle sessioni): viaggiano con la copia dei dati e con il telefono.
   - L'ordine dei concorsi (priorità) lo decide la persona con «Su» e «Giù» (dati.priorita).
   - La proposta (web/concorsi/tempo.js): per ogni concorso l'inizio, con il perché; se il tempo non basta, lo dice
     con calma e propone da dove partire.
   - Sessioni da 15 o 25 minuti che finiscono davvero: alla fine non c'è «continua», c'è la fine. */
(() => {
const PI = window.PIANO, TE = window.CONC_TEMPO, CU = window.CONCORSI_UI, CO = window.CONC_COMUNI;
if (!PI || !TE || !CU) return;
const { H, T, itD } = CU;
const tempo = () => TE.pulisci((PI.st.sessioni || {}).concorsi);
const ORDINE = [1, 2, 3, 4, 5, 6, 0];
const NOMI = { 0: 'Domenica', 1: 'Lunedì', 2: 'Martedì', 3: 'Mercoledì', 4: 'Giovedì', 5: 'Venerdì', 6: 'Sabato' };
const ordinati = () => CU.concorsi().slice().sort((a, b) => ((a.dati || {}).priorita || 99) - ((b.dati || {}).priorita || 99) || String(a.n).localeCompare(String(b.n)));
function regoleMaterie(v) {
  const r = ((v.dati || {}).regole) || {};
  for (const x of Object.values(r)) if (x && Array.isArray(x.materie)) return x.materie;
  return [];
}
function dati() {
  const oggi = PI.today(), C = window.CONCORSO;
  return ordinati().map((v, i) => {
    const D = C ? C.date(PI.st.eventi, oggi, v.id) : [], prova = D.find(e => e.cat === 'prova');
    return { id: v.id, n: v.n, priorita: i + 1, prova: prova ? { d: prova.d, titolo: prova.titolo } : null, materie: regoleMaterie(v),
      argomenti: (v.u || []).map(u => ({ uid: u[2], t: u[0], fatto: PI.argStato ? PI.argStato(u[2]) : !!(PI.st.argFatti || {})[u[2]] })) };
  });
}
let sessione = null;   // { min, inizio, uid, t, cid, fine }
function card(v) {
  const Tm = tempo(), L = ordinati(), p = TE.proposta(dati(), Tm, PI.today(), T, CO && CO.simili);
  let h = `<div class="excard cntempo" id="cnTempo"><span class="lbl">${H(T('Il tuo tempo'))}</span>`;
  if (sessione) return h + sessioneHtml() + '</div>';
  h += `<div class="row"><button type="button" class="btn pri" data-cnses="15">${H(T('Sessione da 15 minuti'))}</button><button type="button" class="btn" data-cnses="25">${H(T('Sessione da 25 minuti'))}</button></div>`;
  if (p.messaggio) h += `<p class="small" role="status">${H(p.messaggio)}</p>`;
  if (p.daDove.length) h += `<ol class="small">${p.daDove.map(x => `<li>${H(x.t)} <span class="mut">(${H(x.perche)})</span></li>`).join('')}</ol>`;
  if (L.length > 1) h += `<h4>${H(T('Priorità'))}</h4><p class="small mut">${H(T('L\'ordine lo decidi tu: il primo prende il tempo per primo.'))}</p><ol class="cnprio">${L.map((x, i) => `<li${x.id === v.id ? ' aria-current="true"' : ''}><b>${H(x.n)}</b>
      <button type="button" class="btn" data-cnprio="${H(x.id)}" data-d="-1"${i ? '' : ' disabled'} aria-label="${H(T('Su'))}: ${H(x.n)}">↑</button><button type="button" class="btn" data-cnprio="${H(x.id)}" data-d="1"${i < L.length - 1 ? '' : ' disabled'} aria-label="${H(T('Giù'))}: ${H(x.n)}">↓</button></li>`).join('')}</ol>`;
  h += `<h4>${H(T('Da dove partire'))}</h4><ul class="small">${p.righe.map(r => `<li><b>${H(r.n)}</b>: ${r.perche.map(H).join(' ')}</li>`).join('')}</ul>`;
  h += `<details${Object.values(Tm.settimana).some(Boolean) ? '' : ' open'}><summary class="small">${H(T('Quanto tempo hai'))}</summary><form data-cntempo="1"><fieldset><legend class="small">${H(T('Minuti per giorno, di solito'))}</legend><div class="row">${ORDINE.map(g => `<label class="small">${H(T(NOMI[g]))} <input type="number" min="0" max="960" step="5" name="g${g}" value="${Tm.settimana[g]}" inputmode="numeric"></label>`).join('')}</div></fieldset>
    <label class="small">${H(T('Minuti per argomento (stima)'))} <input type="number" min="10" max="600" step="5" name="minArg" value="${Tm.minArg}"></label>
    <div class="row"><button class="btn" type="submit">${H(T('Salva'))}</button></div></form>
    <form data-cntempoecc="1"><fieldset><legend class="small">${H(T('Una settimana diversa (vale solo per quella)'))}</legend><label class="small">${H(T('Settimana del'))} <input type="date" name="sett" required></label><div class="row">${ORDINE.map(g => `<label class="small">${H(T(NOMI[g]))} <input type="number" min="0" max="960" step="5" name="g${g}" inputmode="numeric"></label>`).join('')}</div></fieldset>
    <div class="row"><button class="btn" type="submit">${H(T('Salva la settimana'))}</button></div></form>
    ${Object.keys(Tm.eccezioni).length ? `<ul class="small">${Object.entries(Tm.eccezioni).map(([k, e]) => `<li>${H(T('Settimana del'))} ${H(itD(k))}: ${ORDINE.map(g => e[g]).join(' · ')} min <button type="button" class="linkbtn" data-cnecctogli="${H(k)}">${H(T('Togli'))}</button></li>`).join('')}</ul>` : ''}</details>`;
  return h + '</div>';
}
function sessioneHtml() {
  const s = sessione, resta = Math.max(0, s.min * 6e4 - (Date.now() - s.inizio));
  if (s.fine || !resta) return `<p><b>${H(T('Fine della sessione.'))}</b> ${H(T('Per oggi può bastare così.'))}</p>${s.uid ? `<p class="small">${H(s.t)}</p><div class="row"><button type="button" class="btn" data-cnsesfatto="1">${H(T('L\'argomento è fatto'))}</button><button type="button" class="btn" data-cnseschiudi="1">${H(T('Ci torno un\'altra volta'))}</button></div>` : `<div class="row"><button type="button" class="btn" data-cnseschiudi="1">${H(T('Chiudi'))}</button></div>`}`;
  const m = Math.ceil(resta / 1000);
  return `<p class="small">${H(T('Sessione da # minuti').replace('#', s.min))}${s.uid ? ': <b>' + H(s.t) + '</b>' : ''}</p><p class="cnpunti" role="timer" aria-label="${H(T('Tempo che resta'))}"><span id="cnSesT">${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}</span></p>
    <div class="row"><button type="button" class="btn" data-cnsesstop="1">${H(T('Smetti adesso'))}</button></div>`;
}
const ridisegna = () => { const b = document.getElementById('cnTempo'); if (b && window.PAGINA_LAVORO) window.PAGINA_LAVORO.render(); };
setInterval(() => {
  if (!sessione || sessione.fine) return;
  const resta = sessione.min * 6e4 - (Date.now() - sessione.inizio);
  if (resta <= 0) { sessione.fine = true; ridisegna(); return; }
  const t = document.getElementById('cnSesT'); if (t) { const m = Math.ceil(resta / 1000); t.textContent = Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); }
}, 1000);
function salvaTempo(f) { PI.applica(st => { st.sessioni = Object.assign({}, st.sessioni, { concorsi: TE.pulisci(Object.assign({}, f(tempo()), { scelto: true })) }); }); ridisegna(); }
document.addEventListener('submit', e => {
  const f = e.target.closest && e.target.closest('[data-cntempo],[data-cntempoecc]'); if (!f) return;
  e.preventDefault();
  const sett = {}; for (const g of ORDINE) sett[g] = +f.elements['g' + g].value || 0;
  if (f.dataset.cntempo) salvaTempo(t => Object.assign(t, { settimana: sett, minArg: +f.elements.minArg.value }));
  else { const k = TE.lunedi(f.elements.sett.value); if (!/^\d{4}-\d{2}-\d{2}$/.test(f.elements.sett.value)) return; salvaTempo(t => { t.eccezioni[k] = sett; return t; }); }
});
document.addEventListener('click', e => {
  const q = s => e.target.closest && e.target.closest(s);
  let el;
  if ((el = q('[data-cnprio]'))) {
    const L = ordinati().map(v => v.id), i = L.indexOf(el.dataset.cnprio), j = i + +el.dataset.d;
    if (i < 0 || j < 0 || j >= L.length) return;
    [L[i], L[j]] = [L[j], L[i]];
    L.forEach((id, n) => { const d = CU.dati(id); if (d.priorita !== n + 1) { d.priorita = n + 1; PI.lavori.salvaDati(id, d); } });
    ridisegna(); const b = document.querySelector(`[data-cnprio="${el.dataset.cnprio}"][data-d="${el.dataset.d}"]`); if (b && !b.disabled) b.focus(); return;
  }
  if ((el = q('[data-cnecctogli]'))) { salvaTempo(t => { delete t.eccezioni[el.dataset.cnecctogli]; return t; }); return; }
  if ((el = q('[data-cnses]'))) {
    // l'argomento: il primo da cui partire, altrimenti il primo da fare del concorso aperto
    const p = TE.proposta(dati(), tempo(), PI.today(), T, CO && CO.simili), m = /^#concorso\/([^/]+)/.exec(location.hash || ''), cid = m ? decodeURIComponent(m[1]) : '';
    const v = PI.lavori.di(cid), primo = p.daDove[0] || (v && (v.u || []).map(u => ({ uid: u[2], t: u[0] })).find(u => !(PI.argStato ? PI.argStato(u.uid) : false)));
    sessione = { min: +el.dataset.cnses, inizio: Date.now(), uid: primo ? primo.uid : '', t: primo ? primo.t : '', cid };
    ridisegna(); return;
  }
  if ((el = q('[data-cnsesstop]'))) { if (sessione) sessione.fine = true; ridisegna(); return; }
  if ((el = q('[data-cnsesfatto]'))) { const u = sessione && sessione.uid; sessione = null; if (u) PI.applica(st => { st.argFatti[u] = true; }); ridisegna(); return; }
  if ((el = q('[data-cnseschiudi]'))) { sessione = null; ridisegna(); }
});
CU.panoramica(card);
window.CONCORSI_TEMPO_UI = { dati, tempo, sessione: () => sessione };
})();
