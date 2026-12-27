/* B2 · Pagina unica dell'esame (#esame/<esame>/<scheda>), a schede:
   Panoramica (appello, giorni, avanzamento, prossima cosa da fare) · Argomenti (spunta e padronanza) · Materiale ·
   Errori e dubbi · Tentativi · Dati (CFU, moduli, docenti, appelli, inizio dello studio).
   Niente moduli doppi: le schede Argomenti, Errori, Tentativi e Dati ospitano gli stessi pezzi delle altre pagine
   (#argPag, #pdPag, l'archivio degli errori, #pfStorico, la scheda di modifica di esamiedit.js, l'inizio dello studio di scelte.js),
   spostandoli qui mentre la pagina è aperta e rimettendoli al loro posto quando la si lascia.
   Così lo stesso dato si modifica con lo stesso modulo, ovunque lo si apra. */
(() => {
const PI = window.PIANO, LAB = window.LAB;
if (!PI || !LAB) return;
const $ = i => document.getElementById(i);
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const NSP = window.NS_PROFILE || {};
const E = PI.E;
const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
const SCHEDE = [['panoramica', 'Panoramica'], ['argomenti', 'Argomenti'], ['materiale', 'Materiale'], ['errori', 'Errori e dubbi'], ['tentativi', 'Tentativi'], ['prove', 'Prove'], ['dati', 'Dati']];

// esami da fare, con la chiave del profilo; per un esame a moduli i codici del piano sono quelli dei moduli
const esami = () => (NSP.ordine || Object.keys(NSP.esami || {})).filter(k => NSP.esami && NSP.esami[k] && E[k]);
const idsDi = k => !E[k] ? [] : E[k].modSep ? Object.keys(E).filter(id => E[id].padre === k) : [k];
const chiaveDi = id => (E[id] && E[id].padre) || id;
const href = (k, s) => '#esame/' + encodeURIComponent(k) + (s && s !== 'panoramica' ? '/' + s : '');
let K = '', S = 'panoramica';

/* ---------- pezzi ospitati: si spostano qui e tornano al loro posto ---------- */
const ospiti = new Map();   // nodo → { padre, dopo }
function ospita(nodo, dove) {
  if (!nodo || !dove) return;
  if (!ospiti.has(nodo)) ospiti.set(nodo, { padre: nodo.parentNode, dopo: nodo.nextSibling });
  dove.appendChild(nodo);
}
function restituisci() {
  for (const [nodo, o] of ospiti) { if (o.padre) o.padre.insertBefore(nodo, o.dopo && o.dopo.parentNode === o.padre ? o.dopo : null); }
  ospiti.clear();
}

/* ---------- conti ---------- */
function stato(k) {
  const ids = idsDi(k), t = PI.today(), P = PI.P;
  const U = ids.flatMap(id => E[id].u.map(u => [id, u]));
  const fatti = U.filter(([, u]) => u[2] && PI.argStato(u[2])).length;
  const blocchi = (P ? P.blocks : []).filter(b => ids.includes(b.id));
  const appelli = ids.map(id => ({ id, d: PI.dateOf(id), passato: PI.exStatus(id) === 'passed' })).filter(x => x.d);
  const prossimo = appelli.filter(x => !x.passato && x.d >= t).sort((a, b) => a.d < b.d ? -1 : 1)[0] || null;
  let dopo = null;   // la prossima sessione del piano per questo esame, non ancora segnata
  if (P) for (const d of Object.keys(P.sess).filter(d => d >= t).sort()) {
    const x = P.sess[d].find(x => ids.includes(x.id) && !(PI.sedDi(d) || {})[x.sid]);
    if (x) { dopo = { d, x }; break; }
  }
  const weak = Object.values(PI.st.weak || {}).filter(w => ids.includes(w.ex) && w.stato !== 'chiuso' && !w.done).length;
  const cards = Object.values(PI.cardsAll ? PI.cardsAll() : PI.st.cards || {}).filter(c => ids.includes(c.ex)).length;
  const due = (PI.due ? PI.due() : []).filter(([, c]) => c && ids.includes(c.ex)).length;
  return { ids, U, fatti, blocchi, appelli, prossimo, dopo, weak, cards, due, passato: ids.length && ids.every(id => PI.exStatus(id) === 'passed') };
}

/* ---------- schede ---------- */
function panoramica(k) {
  const s = stato(k), t = PI.today(), e = NSP.esami[k];
  const pct = s.U.length ? Math.round(s.fatti / s.U.length * 100) : 0;
  const giorni = s.prossimo ? PI.diff(t, s.prossimo.d) : null;
  const top = s.dopo ? PI.topic(s.dopo.x) : null;
  const studio = s.blocchi.filter(b => b.n).map(b => `${E[b.id].padre ? H(E[b.id].k) + ': ' : ''}${H(PI.shortD(b.start))} → ${H(PI.shortD(b.end))}`).join(' · ');
  return `<div class="exgrid">
    <div class="excard"><span class="lbl">${s.prossimo ? 'Appello' : 'Appello da inserire'}</span>
      ${s.prossimo ? `<b class="big">${H(PI.long(s.prossimo.d))}</b><span class="small mut">${giorni === 0 ? 'oggi' : giorni === 1 ? 'domani' : 'tra ' + giorni + ' giorni'}${E[s.prossimo.id].padre ? ' · ' + H(E[s.prossimo.id].k) : ''}</span>`
        : `<span class="small">${s.passato ? 'Esame superato.' : 'Quando lo conosci aggiungilo nella scheda Dati: il piano divide gli argomenti nei giorni prima.'}</span>`}
      ${s.appelli.length > 1 ? `<span class="small mut">${s.appelli.map(a => H(PI.shortD(a.d))).join(' · ')}</span>` : ''}</div>
    <div class="excard"><span class="lbl">Avanzamento</span><b class="big">${pct}%</b>
      <div class="exbar" role="img" aria-label="${s.fatti} di ${s.U.length} argomenti fatti"><i style="width:${pct}%;background:${H(e.c || '#3d6fe0')}"></i></div>
      <span class="small mut">${s.fatti} di ${s.U.length} argomenti fatti</span>${studio ? `<span class="small mut">Studio ${studio}</span>` : ''}</div>
    <div class="excard"><span class="lbl">Prossima cosa da fare</span>
      ${top ? `<b>${H(top.t)}</b><span class="small mut">${s.dopo.d === t ? 'oggi' : H(PI.long(s.dopo.d))} · ${H(top.lab)}</span>
        <div class="row">${s.dopo.d === t ? '<a class="btn pri" href="#sessione">Inizia la sessione</a>' : ''}<button type="button" class="btn" data-exgiorno="${H(s.dopo.d)}">Apri il giorno nel Planner</button></div>`
        : `<span class="small">${s.U.length ? 'Nessuna sessione in programma per questo esame.' : 'Aggiungi gli argomenti nella scheda Argomenti.'}</span>`}</div>
    <div class="excard"><span class="lbl">Ripasso</span>
      <span>${s.due} flashcard da ripassare oggi · ${s.cards} in tutto</span>
      <span>${s.weak === 1 ? '1 errore aperto' : s.weak + ' errori aperti'}</span>
      <div class="row"><button type="button" class="btn" data-exvai="errori">Errori e dubbi</button>${s.weak ? `<a class="btn" href="#flash" data-exsolo="${H(s.ids[0])}">Ripassa gli errori di questo esame</a>` : ''}</div></div>
  </div>`;
}
function argomenti(pan, k) {
  pan.innerHTML = '<div id="exArg"></div><h3 class="exh">Padronanza</h3><div id="exPad"></div>';
  if (window.ELENCO && window.ELENCO.scegli) window.ELENCO.scegli(k);
  if (window.PADRONANZAUI && window.PADRONANZAUI.scegli) window.PADRONANZAUI.scegli(k);
  ospita($('argPag'), $('exArg'));
  ospita($('pdPag'), $('exPad'));
}
function materiale(k) {
  const ids = idsDi(k), e = NSP.esami[k];
  const fonti = [...new Set(ids.flatMap(id => E[id].u.map(u => String(u[1] || '').trim())).filter(Boolean))];
  const cartelle = [e.cartella, ...((e.moduli || []).map(m => m.cartella))].filter(Boolean);
  return `<div class="exmat">
    <form class="row" data-excerca="1"><input name="q" placeholder="Es. dove si parla di questo concetto?" aria-label="Cerca nel materiale di questo esame" style="flex:1;min-width:200px"><button class="btn pri">Cerca nel materiale</button></form>
    <p class="small mut">Cerca in slide, sbobine, trascrizioni e articoli di questo esame; ogni risultato dice file e pagina.</p>
    <h3 class="exh">Cartelle</h3>
    ${cartelle.length ? `<ul class="list">${cartelle.map(c => `<li><span translate="no">${H(c)}</span></li>`).join('')}</ul>` : '<p class="small mut">Nessuna cartella: la scegli nella scheda Dati.</p>'}
    <h3 class="exh">Fonti degli argomenti</h3>
    ${fonti.length ? `<ul class="list">${fonti.slice(0, 80).map(f => `<li>${H(f)}</li>`).join('')}</ul>` : '<p class="small mut">Gli argomenti non indicano ancora una fonte.</p>'}
  </div>`;
}
function errori(pan, k) {
  pan.innerHTML = '<div id="exErr"></div>';
  const A = window.ARCHIVIO, sez = $('deboli'), w = sez && sez.querySelector('.wrap');
  if (A) { A.filtri.ex = idsDi(k)[0] || ''; A.render(); }
  ospita(w, $('exErr'));
  const sel = $('wkEx'); if (sel && [...sel.options].some(o => o.value === idsDi(k)[0])) sel.value = idsDi(k)[0];
}
function tentativi(pan, k) {
  pan.innerHTML = '<p class="small mut">Ogni appello a cui hai partecipato per questo esame, con il suo esito. Dopo la data di un appello il planner ti chiede com\'è andata.</p><div id="exTen"></div>';
  const S0 = window.STORICO;
  if (S0 && S0.filtri) { S0.filtri.esame = k; S0.renderStorico(); }
  ospita($('pfStorico'), $('exTen'));
}
function dati(pan, k) {
  const ED = window.ESAMIEDIT, SC = window.SCELTE, P = PI.P;
  const blocchi = (P ? P.blocks : []).filter(b => idsDi(k).includes(b.id) && PI.exStatus(b.id) !== 'passed');
  pan.innerHTML = `${ED && ED.scheda ? ED.scheda(k, true) : ''}
    ${blocchi.length && SC && SC.inizio ? `<div class="exinz" style="margin-top:14px">${blocchi.map(b => `<div>${E[b.id].padre ? `<p class="small"><b>${H(E[b.id].k)}</b></p>` : ''}${SC.inizio(b)}</div>`).join('')}</div>` : ''}`;
}

/* ---------- pagina ---------- */
function render() {
  const pan = $('exPan'); if (!pan) return;
  restituisci();
  const L = esami();
  if (!L.length) { $('exT').textContent = 'Esame'; $('exSub').textContent = ''; $('exTabs').innerHTML = ''; pan.innerHTML = '<p class="small mut">Aggiungi un esame dalle Impostazioni per vedere la sua pagina.</p>'; return; }
  if (!K || !L.includes(K)) K = L[0];
  const e = NSP.esami[K];
  $('exT').textContent = e.n;
  $('exT').style.setProperty('--c', e.c || '#3d6fe0');
  $('exSub').textContent = [e.cfu ? (window.CFU ? window.CFU.mostra(e.cfu) : e.cfu) + ' CFU' : '', e.fmt || '', (e.moduli || []).length >= 2 ? (e.moduli.length + ' moduli') : ''].filter(Boolean).join(' · ');
  $('exSel').innerHTML = L.map(k => `<option value="${H(k)}"${k === K ? ' selected' : ''}>${H(NSP.esami[k].n)}</option>`).join('');
  $('exTabs').innerHTML = SCHEDE.map(([s, n]) => `<button type="button" role="tab" id="exTab-${s}" aria-controls="exPan" aria-selected="${s === S}" tabindex="${s === S ? 0 : -1}" data-exs="${s}">${H(T(n))}</button>`).join('');
  pan.setAttribute('aria-labelledby', 'exTab-' + S);
  if (S === 'panoramica') pan.innerHTML = panoramica(K);
  else if (S === 'argomenti') argomenti(pan, K);
  else if (S === 'materiale') pan.innerHTML = materiale(K);
  else if (S === 'errori') errori(pan, K);
  else if (S === 'tentativi') tentativi(pan, K);
  else if (S === 'prove') { if (window.PROVEUI) window.PROVEUI.render(pan, K); else pan.innerHTML = ''; }
  else dati(pan, K);
}
// dall'indirizzo: #esame/<chiave>/<scheda>
function daIndirizzo() {
  const p = decodeURIComponent(location.hash.slice(1)).split('/');
  if (p[0] !== 'esame') return false;
  const k = p[1] || '', s = p[2] || 'panoramica';
  K = E[k] && NSP.esami && NSP.esami[k] ? k : (E[k] ? chiaveDi(k) : K);
  S = SCHEDE.some(x => x[0] === s) ? s : 'panoramica';
  return true;
}
LAB.show_esame = () => { daIndirizzo(); render(); };
window.addEventListener('hashchange', () => { if (!daIndirizzo()) restituisci(); });
window.addEventListener('piano-update', () => { if (!$('v-esame') || $('v-esame').hidden) return; if (S === 'panoramica') $('exPan').innerHTML = panoramica(K); });

document.addEventListener('click', e => {
  const tab = e.target.closest('[data-exs]');
  if (tab) { location.hash = href(K, tab.dataset.exs); return; }
  const vai = e.target.closest('[data-exvai]');
  if (vai) { location.hash = href(K, vai.dataset.exvai); return; }
  const g = e.target.closest('[data-exgiorno]');
  if (g) { PI.vaiGiorno(g.dataset.exgiorno); location.hash = 'cal'; return; }
  const so = e.target.closest('[data-exsolo]');
  if (so && PI.soloErrori) PI.soloErrori(so.dataset.exsolo);
});
document.addEventListener('keydown', e => {
  const tab = e.target.closest && e.target.closest('#exTabs [role=tab]'); if (!tab) return;
  const i = SCHEDE.findIndex(x => x[0] === tab.dataset.exs);
  const j = e.key === 'ArrowRight' ? (i + 1) % SCHEDE.length : e.key === 'ArrowLeft' ? (i - 1 + SCHEDE.length) % SCHEDE.length : e.key === 'Home' ? 0 : e.key === 'End' ? SCHEDE.length - 1 : -1;
  if (j < 0) return;
  e.preventDefault(); location.hash = href(K, SCHEDE[j][0]);
  requestAnimationFrame(() => { const b = $('exTab-' + SCHEDE[j][0]); if (b) b.focus(); });
});
document.addEventListener('change', e => { if (e.target && e.target.id === 'exSel') location.hash = href(e.target.value, S); });
document.addEventListener('submit', e => {
  const f = e.target.closest && e.target.closest('[data-excerca]'); if (!f) return;
  e.preventDefault();
  const q = f.q.value.trim(), k = K;
  LAB.go('corso', () => { const s = $('cEx'); if (s) s.value = [...s.options].some(o => o.value === k) ? k : 'all'; $('cQ').value = q; if (q) $('cGo').click(); });
});

/* ---------- le altre pagine rimandano qui ---------- */
function collegamenti() {
  // Planner, «Esami e avanzamento»: un link in ogni riga
  for (const row of document.querySelectorAll('#exams .exr[data-row]')) {
    const inf = row.querySelector('.inf'); if (!inf || inf.querySelector('.exlink')) continue;
    const k = chiaveDi(row.dataset.row); if (!NSP.esami || !NSP.esami[k]) continue;
    inf.insertAdjacentHTML('beforeend', `<a class="exlink small" href="${H(href(k))}">${H(T('Apri la pagina dell\'esame'))}</a>`);
  }
  // Esami da fare: ogni riga dell'avanzamento
  const pf = $('pfEx');
  if (pf) [...pf.querySelectorAll('.pfr[data-k]')].forEach(r => {
    const k = r.dataset.k; if (!k || r.querySelector('.exlink') || !NSP.esami || !NSP.esami[k]) return;
    const n = r.querySelector('.exn'); if (n) n.insertAdjacentHTML('beforeend', `<a class="exlink small" href="${H(href(k))}">${H(T('Apri la pagina dell\'esame'))}</a>`);
  });
  // Home: il prossimo esame
  const nx = $('hNext'), b = PI.nextExam && PI.nextExam();
  if (nx && b && E[b.id] && !nx.querySelector('.exlink') && NSP.esami && NSP.esami[chiaveDi(b.id)]) nx.insertAdjacentHTML('beforeend', `<a class="exlink small" href="${H(href(chiaveDi(b.id)))}">${H(T('Apri la pagina dell\'esame'))}</a>`);
}
window.addEventListener('piano-esami', () => setTimeout(collegamenti, 0));
window.addEventListener('piano-update', () => setTimeout(collegamenti, 0));
window.addEventListener('hashchange', () => setTimeout(collegamenti, 0));
setTimeout(collegamenti, 0);

window.ESAME = { render, href, idsDi, stato, chiaveDi };
if (daIndirizzo() && !$('v-esame').hidden) render();
})();
