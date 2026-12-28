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
// note e scoperte collegate con «Collega a…» (web/duemodi.js)
const COLL = k => (window.DUEMODI && window.DUEMODI.collegateHtml ? window.DUEMODI.collegateHtml(k) : '') + (window.GIOCO_DUBBIARIO && window.GIOCO && window.GIOCO.acceso() ? window.GIOCO_DUBBIARIO.html(k) : '');   // il Dubbiario dell'esame, solo con il gioco acceso
const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
/* PLAN-6, punto 3: la stessa pagina serve esami, progetti, percorsi e tesi (web/lavori.js). Le schede cambiano con il tipo;
   le schede proprie di progetti, percorsi e tesi le registrano le loro pagine (PAGINA_LAVORO.registra) e finché una scheda
   non ha chi la disegna non si vede. Panoramica e Dati sono comuni. */
const LV = window.LAVORI;
const PANNELLI = {};   // tipo → scheda → (pan, id) => void
// concorsi (PLAN-10): Argomenti ed Errori e dubbi sono le stesse schede dell'esame (padronanza, archivio degli errori)
// in cima agli Argomenti del concorso: quelli dal programma del bando e quelli in comune (web/concorsi/comuniui.js)
// l'elenco degli argomenti del concorso è suo (web/concorsi/comuniui.js): quello degli esami lavora sul profilo
PANNELLI.concorso = { argomenti: (pan, k) => {
  pan.innerHTML = '<div id="cnComuni"></div><h3 class="exh">' + H(T('Padronanza')) + '</h3><div id="exPad"></div>';
  if (window.CONCORSI_COMUNI_UI) window.CONCORSI_COMUNI_UI.render($('cnComuni'), k);
  if (window.PADRONANZAUI && window.PADRONANZAUI.scegli) window.PADRONANZAUI.scegli(k);
  ospita($('pdPag'), $('exPad'));
}, errori: (pan, k) => errori(pan, k) };
const lavoro = k => !!(LV && LV.tipoDi(k) !== 'esame');
const tipoDi = k => LV ? LV.tipoDi(k) : 'esame';
const SCHEDE_ESAME = LV ? LV.schede('esame') : [['panoramica', 'Panoramica'], ['argomenti', 'Argomenti'], ['materiale', 'Materiale'], ['errori', 'Errori e dubbi'], ['tentativi', 'Tentativi'], ['prove', 'Prove'], ['dati', 'Dati']];
const schedeDi = k => !lavoro(k) ? SCHEDE_ESAME : LV.schede(tipoDi(k)).filter(([s]) => s === 'panoramica' || s === 'dati' || (PANNELLI[tipoDi(k)] || {})[s]);
let SCHEDE = SCHEDE_ESAME;

// esami da fare, con la chiave del profilo; per un esame a moduli i codici del piano sono quelli dei moduli
const esami = () => (NSP.ordine || Object.keys(NSP.esami || {})).filter(k => NSP.esami && NSP.esami[k] && E[k]);
const idsDi = k => !E[k] ? [] : E[k].modSep ? Object.keys(E).filter(id => E[id].padre === k) : [k];
const chiaveDi = id => (E[id] && E[id].padre) || id;
const href = (k, s) => lavoro(k) ? LV.href(k, s) : '#esame/' + encodeURIComponent(k) + (s && s !== 'panoramica' ? '/' + s : '');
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
// «A chi serve» (PLAN-11, punto 6): una riga facoltativa, privata; si scrive qui e ricompare il giorno prima della prova
const ACS = window.ACHISERVE;
let aChiApre = '';
function aChiCard(k) {
  if (!ACS) return '';
  const t = ACS.di(PI.st.aChi, k);
  if (aChiApre === k) return `<form class="excard achi" data-achi="${H(k)}"><label class="lbl" for="achiT">${H(T('A chi serve'))}</label>
      <input id="achiT" name="t" maxlength="${ACS.MAX}" value="${H(t)}" placeholder="${H(T('Per chi lo studi? Una persona, un lavoro, un luogo.'))}">
      <span class="small mut">${H(T('Facoltativo. Resta tuo: non va all\'IA, nelle immagini o nelle lezioni. Lo rivedi qui e il giorno prima della prova.'))}</span>
      <div class="row"><button class="btn pri">${H(T('Salva'))}</button>${t ? `<button type="button" class="btn" data-achivia="${H(k)}">${H(T('Togli'))}</button>` : ''}<button type="button" class="btn" data-achino="1">${H(T('Annulla'))}</button></div></form>`;
  return `<div class="excard achi"><span class="lbl">${H(T('A chi serve'))}</span>${t ? `<span>${H(t)}</span>` : `<span class="small mut">${H(T('Facoltativo: una riga su per chi lo studi.'))}</span>`}
      <div class="row"><button type="button" class="btn" data-achiapri="${H(k)}">${H(t ? T('Cambia') : T('Scrivi una riga'))}</button></div></div>`;
}
function aChiRidisegna() { if (typeof render === 'function') render(); }
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-achiapri],[data-achivia],[data-achino]'); if (!b || !ACS) return;
  if (b.dataset.achiapri) { aChiApre = b.dataset.achiapri; aChiRidisegna(); const i = document.getElementById('achiT'); if (i) i.focus(); return; }
  if (b.dataset.achivia) { PI.st.aChi = PI.st.aChi || {}; ACS.scrivi(PI.st.aChi, b.dataset.achivia, ''); PI.save(); }
  aChiApre = ''; aChiRidisegna();
});
document.addEventListener('submit', e => {
  const f = e.target.closest && e.target.closest('[data-achi]'); if (!f || !ACS) return; e.preventDefault();
  PI.st.aChi = PI.st.aChi || {}; ACS.scrivi(PI.st.aChi, f.dataset.achi, f.querySelector('input').value); PI.save(); aChiApre = ''; aChiRidisegna();
});
function panoramica(k) {
  const s = stato(k), t = PI.today(), e = NSP.esami[k];
  const pct = s.U.length ? Math.round(s.fatti / s.U.length * 100) : 0;
  const giorni = s.prossimo ? PI.diff(t, s.prossimo.d) : null;
  const top = s.dopo ? PI.topic(s.dopo.x) : null;
  const studio = s.blocchi.filter(b => b.n).map(b => `${E[b.id].padre ? H(E[b.id].k) + ': ' : ''}${H(PI.shortD(b.start))} → ${H(PI.shortD(b.end))}${b.prov ? ' <span class="provt">Provvisoria</span>' : ''}`).join(' · ');
  const per = !s.prossimo && s.ids.map(id => PI.periodoDi && PI.periodoDi(id)).find(Boolean);
  return `<div class="exgrid">
    <div class="excard"><span class="lbl">${s.prossimo ? 'Appello' : per ? 'Periodo indicativo' : 'Appello da inserire'}</span>${!s.prossimo && per ? `<b class="big">${H(PI.meseTxt(per))}</b><span class="small"><span class="provt">Provvisoria</span> <span class="mut">data ancora da sapere</span></span>` : ''}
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
    ${aChiCard(k)}
    ${s.passato && window.ZAINOUI ? `<div class="excard"><span class="lbl">${H(T('Lo zaino per chi arriva'))}</span><span class="small mut">${H(T('Puoi lasciare le tue lezioni di questo esame a chi lo prepara dopo.'))}</span><div class="row"><button type="button" class="btn" data-znapri="${H(k)}">${H(T('Scegli le lezioni'))}</button></div></div>` : ''}
    <div class="excard"><span class="lbl">Ripasso</span>
      <span>${s.due} flashcard da ripassare oggi · ${s.cards} in tutto</span>
      <span>${s.weak === 1 ? '1 errore aperto' : s.weak + ' errori aperti'}</span>
      <div class="row"><button type="button" class="btn" data-exvai="errori">Errori e dubbi</button>${s.weak ? `<a class="btn" href="#flash" data-exsolo="${H(s.ids[0])}">Ripassa gli errori di questo esame</a>` : ''}</div></div>
  </div>`;
}
function argomenti(pan, k) {
  pan.innerHTML = '<div id="exArg"></div><h3 class="exh">Padronanza</h3><div id="exPad"></div><div id="exBasi"></div><h3 class="exh">Le mie parole</h3><div id="exParole" data-ex="' + H(k) + '"></div>' + (window.LEZIONEUI && E[k] ? '<p class="row"><button type="button" class="btn" data-exspiega="' + H(k) + '">Spiegalo a qualcuno</button></p>' : '') + (window.FUORIUI ? window.FUORIUI.blocco(k) : '');
  if (window.PAROLEUI) window.PAROLEUI.render();
  if (window.BASIUI && E[k]) { const b = $('exBasi'); if (b) b.innerHTML = window.BASIUI.blocco(k); }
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
  if (S0 && S0.filtri) { S0.filtri.esame = k; S0.filtri.tipo = 'esame'; S0.filtri.daEsame = true; S0.renderStorico(); }
  ospita($('pfStorico'), $('exTen'));
}
function dati(pan, k) {
  const ED = window.ESAMIEDIT, SC = window.SCELTE, P = PI.P;
  const blocchi = (P ? P.blocks : []).filter(b => idsDi(k).includes(b.id) && PI.exStatus(b.id) !== 'passed');
  pan.innerHTML = `${ED && ED.scheda ? ED.scheda(k, true) : ''}
    ${blocchi.length && SC && SC.inizio ? `<div class="exinz" style="margin-top:14px">${blocchi.map(b => `<div>${E[b.id].padre ? `<p class="small"><b>${H(E[b.id].k)}</b></p>` : ''}${SC.inizio(b)}</div>`).join('')}</div>` : ''}`;
}

/* ---------- pagina ---------- */
const TIPOT = { progetto: 'Progetto', percorso: 'Percorso', tesi: 'Tesi', concorso: 'Concorso' };
// progetto, percorso o tesi: intestazione, schede e pannelli comuni
function renderLavoro(pan) {
  const v = PI.lavori.di(K);
  SCHEDE = schedeDi(K);
  if (!v) { $('exT').textContent = T(TIPOT[tipoDi(K)] || 'Progetto'); $('exSub').textContent = ''; $('exTabs').innerHTML = ''; $('exSel').innerHTML = ''; pan.innerHTML = `<p class="small mut">${H(T('Non c\'è più: forse è stato eliminato.'))}</p>`; return; }
  if (!SCHEDE.some(x => x[0] === S)) S = 'panoramica';
  $('exT').textContent = v.n; $('exT').style.setProperty('--c', v.c);
  // il collegamento in alto torna alla terza voce della modalità (Progetti, Percorsi; la tesi di chi studia sta fra gli esami)
  { const b = $('exBack'), M = window.MODALITA && window.MODALITA.di(LAB.mode).terza; if (b && M) { const st = M.k === 'esami'; b.href = st ? '#dafare' : M.href; b.textContent = '← ' + T(st ? 'Esami da fare' : M.t); } }
  $('exSub').textContent = [T(TIPOT[v.tipo] || ''), v.stato ? T(STATOT[v.stato] || v.stato) : ''].filter(Boolean).join(' · ');
  const L = PI.lavori.tutti(v.tipo);
  if ($('exSelL')) $('exSelL').textContent = T(TIPOT[v.tipo] || 'Progetto');
  $('exSel').innerHTML = L.map(x => `<option value="${H(x.id)}"${x.id === K ? ' selected' : ''}>${H(x.n)}</option>`).join('');
  $('exTabs').innerHTML = SCHEDE.map(([s, n]) => `<button type="button" role="tab" id="exTab-${s}" aria-controls="exPan" aria-selected="${s === S}" tabindex="${s === S ? 0 : -1}" data-exs="${s}">${H(T(n))}</button>`).join('');
  pan.setAttribute('aria-labelledby', 'exTab-' + S);
  const f = (PANNELLI[v.tipo] || {})[S];
  if (f) { try { f(pan, K); } catch (e) { pan.innerHTML = `<p class="small warn">${H(e.message)}</p>`; } }
  else if (S === 'dati') datiLavoro(pan, v);
  else {
    pan.innerHTML = panoramicaLavoro(v) + COLL(v.id);
    // dove non c'è la scheda Dati (progetto, tesi), nome, colore e stato si cambiano in fondo alla Panoramica
    if (!LV.schede(v.tipo).some(x => x[0] === 'dati')) { const det = document.createElement('details'); det.className = 'lvdati'; det.innerHTML = `<summary>${H(T('Nome, colore e stato'))}</summary><div></div>`; pan.appendChild(det); datiLavoro(det.querySelector('div'), v); }
  }
}
const STATOT = { idea: 'Idea', attivo: 'Attivo', pausa: 'In pausa', concluso: 'Concluso' };
// panoramica comune: argomenti fatti, flashcard, errori aperti, prossima sessione
function panoramicaLavoro(v) {
  const U = v.u || [], fatti = U.filter(u => u[2] && PI.argStato && PI.argStato(u[2])).length;
  const cards = Object.values(PI.cardsAll ? PI.cardsAll() : {}).filter(c => c && c.ex === v.id).length;
  const weak = Object.values(PI.st.weak || {}).filter(w => w && w.ex === v.id && !w.done && w.stato !== 'chiuso').length;
  const extra = (PANNELLI[v.tipo] || {}).__panoramica;
  return `<div class="exgrid">
    ${extra ? extra(v) : ''}
    <div class="excard"><span class="lbl">${H(T('Argomenti'))}</span><b class="big">${fatti} / ${U.length}</b><span class="small mut">${H(T('argomenti fatti'))}</span></div>
    <div class="excard"><span class="lbl">${H(T('Ripasso'))}</span><span class="small">${cards} ${H(T('flashcard'))} · ${weak} ${H(T('errori aperti'))}</span>
      <div class="row"><a class="btn" href="#flash">${H(T('Flashcard'))}</a><a class="btn" href="#deboli">${H(T('Errori e dubbi'))}</a></div></div>
    ${v.data ? `<div class="excard"><span class="lbl">${H(T('Data'))}</span><b class="big">${H(PI.long(v.data))}</b></div>` : ''}
    ${aChiCard(v.id)}
  </div>${window.FUORIUI ? window.FUORIUI.blocco(v.id) : ''}`;
}
// dati comuni: nome, nome breve, colore, data, stato; eliminare chiede conferma e dice che flashcard ed errori restano
function datiLavoro(pan, v) {
  const stati = v.tipo === 'progetto' || v.tipo === 'tesi' ? Object.entries(STATOT) : [];
  pan.innerHTML = `<form class="exdati" data-lvdati="${H(v.id)}">
    <label class="small">${H(T('Nome'))} <input name="n" value="${H(v.n)}" maxlength="120" required></label>
    <label class="small">${H(T('Nome breve'))} <input name="k" value="${H(v.k)}" maxlength="24"></label>
    <label class="small">${H(T('Colore'))} <input type="color" name="c" value="${H(v.c)}"></label>
    <label class="small">${H(T('Data (se c\'è)'))} <input type="date" name="data" value="${H(v.data || '')}"></label>
    ${stati.length ? `<label class="small">${H(T('Stato'))} <select name="stato">${stati.map(([k, t]) => `<option value="${k}"${k === v.stato ? ' selected' : ''}>${H(T(t))}</option>`).join('')}</select></label>` : ''}
    <div class="row"><button class="btn pri" type="submit">${H(T('Salva'))}</button><button class="btn" type="button" data-lvdel="${H(v.id)}">${H(T('Elimina'))}</button></div>
    <p class="small mut" role="status" data-lvmsg></p></form>`;
}
document.addEventListener('submit', e => {
  const f = e.target.closest && e.target.closest('[data-lvdati]'); if (!f) return;
  e.preventDefault();
  const F = f.elements, o = { n: F.n.value.trim(), k: F.k.value.trim(), c: F.c.value, data: F.data.value };
  if (F.stato) o.stato = F.stato.value;
  PI.lavori.cambia(f.dataset.lvdati, o); render();
  const m = $('exPan').querySelector('[data-lvmsg]'); if (m) m.textContent = T('Salvato.');
});
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-lvdel]'); if (!b) return;
  if (!confirm(T('Eliminarlo? Flashcard, note ed errori collegati restano nell\'app.'))) return;
  const t = tipoDi(b.dataset.lvdel); PI.lavori.elimina(b.dataset.lvdel);
  location.hash = (window.MODALITA && LAB.mode ? window.MODALITA.di(LAB.mode).terza.href : '#home') || '#home';
  void t;
});
function render() {
  const pan = $('exPan'); if (!pan) return;
  restituisci();
  if (lavoro(K)) { renderLavoro(pan); return; }
  SCHEDE = SCHEDE_ESAME;
  const L = esami();
  if (!L.length) { $('exT').textContent = 'Esame'; $('exSub').textContent = ''; $('exTabs').innerHTML = ''; pan.innerHTML = '<p class="small mut">Aggiungi un esame dalle Impostazioni per vedere la sua pagina.</p>'; return; }
  if (!K || !L.includes(K)) K = L[0];
  const e = NSP.esami[K];
  $('exT').textContent = e.n;
  if ($('exSelL')) $('exSelL').textContent = T('Esame');
  { const b = $('exBack'); if (b) { b.href = '#dafare'; b.textContent = '← ' + T('Esami da fare'); } }
  $('exT').style.setProperty('--c', e.c || '#3d6fe0');
  $('exSub').textContent = [e.cfu ? (window.CFU ? window.CFU.mostra(e.cfu) : e.cfu) + ' CFU' : '', e.fmt || '', (e.moduli || []).length >= 2 ? (e.moduli.length + ' moduli') : ''].filter(Boolean).join(' · ');
  $('exSel').innerHTML = L.map(k => `<option value="${H(k)}"${k === K ? ' selected' : ''}>${H(NSP.esami[k].n)}</option>`).join('');
  $('exTabs').innerHTML = SCHEDE.map(([s, n]) => `<button type="button" role="tab" id="exTab-${s}" aria-controls="exPan" aria-selected="${s === S}" tabindex="${s === S ? 0 : -1}" data-exs="${s}">${H(T(n))}</button>`).join('');
  pan.setAttribute('aria-labelledby', 'exTab-' + S);
  if (S === 'panoramica') pan.innerHTML = panoramica(K) + COLL(K);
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
  if (!['esame', 'progetto', 'percorso', 'tesi', 'concorso'].includes(p[0])) return false;
  const k = p[1] || '', s = p[2] || 'panoramica';
  if (p[0] !== 'esame') { K = k || (PI.lavori.tutti(p[0])[0] || {}).id || ''; S = schedeDi(K).some(x => x[0] === s) || LV.schede(p[0]).some(x => x[0] === s) ? s : 'panoramica'; return true; }
  K = E[k] && NSP.esami && NSP.esami[k] ? k : (E[k] ? chiaveDi(k) : K);
  if (lavoro(K)) K = '';
  S = SCHEDE_ESAME.some(x => x[0] === s) ? s : 'panoramica';
  return true;
}
LAB.show_esame = () => { daIndirizzo(); render(); };
window.addEventListener('hashchange', () => { if (!daIndirizzo()) restituisci(); });
window.addEventListener('piano-update', () => { if (!$('v-esame') || $('v-esame').hidden) return; if (lavoro(K)) { if (S === 'panoramica') render(); return; } if (S === 'panoramica') $('exPan').innerHTML = panoramica(K) + COLL(K); });

document.addEventListener('click', e => {
  const tab = e.target.closest('[data-exs]');
  if (tab) { location.hash = href(K, tab.dataset.exs); return; }
  const spg = e.target.closest('[data-exspiega]');   // «Spiegalo a qualcuno» da questo esame (web/lezioneui.js)
  if (spg && window.LEZIONEUI) { location.hash = '#spiega'; setTimeout(() => window.LEZIONEUI.nuova(spg.dataset.exspiega), 60); return; }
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
  // «A chi serve»: solo il giorno prima della prova, dentro il riquadro che c'è già
  if (nx && b && E[b.id] && ACS && PI.diff(PI.today(), b.ex) === 1 && !nx.querySelector('.achiH')) { const t = ACS.di(PI.st.aChi, chiaveDi(b.id)) || ACS.di(PI.st.aChi, b.id); if (t) nx.insertAdjacentHTML('beforeend', `<span class="small achiH">${H(T('A chi serve'))}: ${H(t)}</span>`); }
}
window.addEventListener('piano-esami', () => setTimeout(collegamenti, 0));
window.addEventListener('piano-update', () => setTimeout(collegamenti, 0));
window.addEventListener('hashchange', () => setTimeout(collegamenti, 0));
setTimeout(collegamenti, 0);

window.ESAME = { render, href, idsDi, stato, chiaveDi };
// le pagine di progetti, percorsi e tesi registrano qui le loro schede (e, con «__panoramica», un riquadro in Panoramica)
// se la pagina di quel tipo è già aperta (indirizzo aperto direttamente, prima che le schede fossero registrate),
// si rilegge l'indirizzo una volta sola, così si apre la scheda giusta
let rileggi = 0;
const registra = (tipo, scheda, fn) => {
  (PANNELLI[tipo] = PANNELLI[tipo] || {})[scheda] = fn;
  const R = window.LAVORI && window.LAVORI.RADICI && window.LAVORI.RADICI[tipo];
  if (R && location.hash.startsWith('#' + R + '/')) { clearTimeout(rileggi); rileggi = setTimeout(() => window.dispatchEvent(new HashChangeEvent('hashchange')), 0); }
};
window.PAGINA_LAVORO = { registra, render, href, corrente: () => K };
if (daIndirizzo() && !$('v-esame').hidden) render();
})();
