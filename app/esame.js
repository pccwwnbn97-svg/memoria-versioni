/* B2 · Pagina unica dell'esame (#esame/<esame>/<scheda>), a schede:
   Panoramica (appello, giorni, avanzamento, prossima cosa da fare) · Argomenti (spunta e padronanza) · Materiale ·
   Errori e dubbi · Tentativi · Dati (CFU, moduli, docenti, appelli, inizio dello studio).
   Niente moduli doppi: le schede Argomenti, Errori, Tentativi e Dati ospitano gli stessi pezzi delle altre pagine
   (#argPag, #pdPag, l'archivio degli errori, #pfStorico, i Dati di web/dati.js, l'inizio dello studio di scelte.js),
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
// un progetto leggero (web/progetti.js) ha le sue schede: le parti in più si accendono; una tesi nata da un progetto ha anche il Materiale
const PJ = window.PROGETTI, LEG = k => { const v = lavoro(k) && PI.lavori.di(k); return PJ && PJ.leggero(v) ? v : null; }, pannelliDi = k => { const v = LEG(k), P = PANNELLI[tipoDi(k)] || {}, X = PANNELLI.leggero || {}; return !v ? P : v.tipo === 'progetto' ? Object.assign({}, P, X) : Object.assign({ materiale: X.materiale }, P); };
const schedeLeggere = k => { const v = LEG(k), P = pannelliDi(k); if (v.tipo === 'progetto') return PJ.schede(v).filter(([s]) => P[s]); const L = LV.schede(v.tipo).filter(([s]) => s === 'panoramica' || P[s]), i = L.findIndex(x => x[0] === 'miei'); L.splice(i < 0 ? L.length : i, 0, ['materiale', 'Materiale']); return L; };
const conChat = (k, L) => L.filter(([s]) => s !== 'conversazioni' || (window.CHATUI && window.CHATUI.haScheda(k)));   // la scheda c'è quando c'è almeno una conversazione
const schedeDi = k => conChat(k, schedeTutte(k)), schedeTutte = k => LEG(k) ? schedeLeggere(k) : !lavoro(k) ? (fatto(k) ? schedeFatto(fatto(k)) : SCHEDE_ESAME) : LV.schede(tipoDi(k)).filter(([s]) => s === 'panoramica' || s === 'dati' || (PANNELLI[tipoDi(k)] || {})[s]);
let SCHEDE = SCHEDE_ESAME;

// esami da fare, con la chiave del profilo; per un esame a moduli i codici del piano sono quelli dei moduli
const esami = () => (NSP.ordine || Object.keys(NSP.esami || {})).filter(k => NSP.esami && NSP.esami[k] && E[k]);
const idsDi = k => !E[k] ? [] : E[k].modSep ? Object.keys(E).filter(id => E[id].padre === k) : [k];
const chiaveDi = id => (E[id] && E[id].padre) || id;
// un esame superato ha la sua pagina, con le parti che ha davvero: gli argomenti di quando lo preparavi, gli errori se ce ne sono
const fatto = k => (NSP.superati || []).find(f => f.k === k) || null;
const argFatto = f => (f.resto && f.resto.esame && f.resto.esame.u) || [];
const suoi = (k, ex) => ex === k || String(ex || '').startsWith(k + '-');
function schedeFatto(f) {
  const st = PI.st, W = Object.values(st.weak || {}).some(w => w && suoi(f.k, w.ex)), TT = (st.tentativi || []).some(t => suoi(f.k, t.id));
  return SCHEDE_ESAME.filter(([s]) => s === 'panoramica' || s === 'dati' || s === 'materiale' || s === 'miei' || s === 'conversazioni' || (s === 'argomenti' && argFatto(f).length) || (s === 'progetti' && PJ && PJ.diEsame(PI.st.lavori, f.k).length) || (s === 'errori' && W) || (s === 'tentativi' && TT));
}
const href = (k, s) => lavoro(k) ? LV.href(k, s) : '#esame/' + encodeURIComponent(k) + (s && s !== 'panoramica' ? '/' + s : '');
let K = '', S = 'panoramica', M = 0;   // M: il modulo dell'indirizzo (#esame/<codice>/<scheda>/<numero>), 0 = tutto l'esame
const idM = k => (M && idsDi(k)[M - 1] !== k && idsDi(k)[M - 1]) || '';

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
  const weak = Object.values(PI.st.weak || {}).filter(w => (ids.includes(w.ex) || w.ex === k) && w.stato !== 'chiuso' && !w.done).length;
  const cards = Object.values(PI.cardsAll ? PI.cardsAll() : PI.st.cards || {}).filter(c => ids.includes(c.ex) || c.ex === k).length;
  const due = (PI.due ? PI.due() : []).filter(([, c]) => c && (ids.includes(c.ex) || c.ex === k)).length;
  return { ids, U, fatti, blocchi, appelli, prossimo, dopo, weak, cards, due, passato: ids.length && ids.every(id => PI.exStatus(id) === 'passed') };
}

/* ---------- schede ---------- */
// la striscia delle schede scorre di lato: quella accesa si vede sempre (solo in orizzontale, la pagina non si muove)
const mostraScheda = () => requestAnimationFrame(() => { const t = $('exTabs'), b = t && t.querySelector('[aria-selected="true"]'); if (b && t.scrollWidth > t.clientWidth) t.scrollLeft = Math.max(0, b.offsetLeft - t.offsetLeft - (t.clientWidth - b.offsetWidth) / 2); });
// quello che manca davvero, una riga sola: appello, argomenti, cartella. «Non ora» la toglie per questo esame.
function manca(k, s) {
  if (s.passato || (PI.st.rifiuti || {})['manca:' + k]) return '';
  const e = NSP.esami[k], M = e.moduli || [], L = [];
  if (!s.prossimo && !s.ids.some(id => PI.periodoDi(id))) L.push(['dati', T('un appello')]);
  if (!(e.u || []).length) L.push(['argomenti', T('gli argomenti')]);
  if (!e.cartella && !e.nomat && !M.some(m => m.cartella)) L.push(['dati', T('la cartella del materiale')]);
  if (!L.length) return '';
  return `<p class="exmanca small"><span>${H(T('Manca ancora:'))} ${L.map(([p, t]) => `<a href="${H(href(k, p))}">${H(t)}</a>`).join(', ')}.</span> <button type="button" class="lnk" data-exnonora="${H(k)}">${H(T('Non ora'))}</button></p>`;
}
function panoramica(k) {
  const s = stato(k), t = PI.today(), e = NSP.esami[k];
  const pct = s.U.length ? Math.round(s.fatti / s.U.length * 100) : 0;
  const giorni = s.prossimo ? PI.diff(t, s.prossimo.d) : null;
  const top = s.dopo ? PI.topic(s.dopo.x) : null;
  const studio = s.blocchi.filter(b => b.n).map(b => `${E[b.id].padre ? H(E[b.id].k) + ': ' : ''}${H(PI.shortD(b.start))} → ${H(PI.shortD(b.end))}${b.prov ? ' <span class="provt">Provvisoria</span>' : ''}`).join(' · ');
  const per = !s.prossimo && s.ids.map(id => PI.periodoDi && PI.periodoDi(id)).find(Boolean);
  return `${manca(k, s)}<div class="exgrid">
    <div class="excard"><span class="lbl">${s.prossimo ? 'Appello' : per ? 'Periodo indicativo' : 'Appello da inserire'}</span>${!s.prossimo && per ? `<b class="big">${H(PI.meseTxt(per))}</b><span class="small"><span class="provt">Provvisoria</span> <span class="mut">data ancora da sapere</span></span>` : ''}
      ${s.prossimo ? `<b class="big">${H(PI.long(s.prossimo.d))}</b><span class="small mut">${giorni === 0 ? 'oggi' : giorni === 1 ? 'domani' : 'tra ' + giorni + ' giorni'}${E[s.prossimo.id].padre ? ' · ' + H(E[s.prossimo.id].k) : ''}</span>`
        : `<span class="small">${s.passato ? 'Esame superato.' : 'Quando lo conosci aggiungilo nella scheda Dati: il piano divide gli argomenti nei giorni prima.'}</span>`}
      ${s.appelli.length > 1 ? `<span class="small mut">${s.appelli.map(a => H(PI.shortD(a.d))).join(' · ')}</span>` : ''}</div>
    <div class="excard"><span class="lbl">Avanzamento</span><b class="big">${pct}%</b>
      <div class="exbar" role="img" aria-label="${s.fatti} di ${s.U.length} argomenti fatti"><i style="width:${pct}%;background:${H(e.c || '#3d6fe0')}"></i></div>
      <span class="small mut">${s.fatti} di ${s.U.length} argomenti fatti</span>${studio ? `<span class="small mut">Studio ${studio}</span>` : ''}</div>
    <div class="excard"><span class="lbl">Prossima cosa da fare</span>
      ${top ? `<b>${H(top.t)}</b><span class="small mut">${s.dopo.d === t ? 'oggi' : H(PI.long(s.dopo.d))} · ${H(top.lab)}</span>
        <div class="row"><button type="button" class="btn" data-exgiorno="${H(s.dopo.d)}">Apri il giorno nel Planner</button></div>`
        : `<span class="small">${s.U.length ? 'Nessuna sessione in programma per questo esame.' : 'Aggiungi gli argomenti nella scheda Argomenti.'}</span>`}</div>
    ${s.passato && window.ZAINOUI ? `<div class="excard"><span class="lbl">${H(T('Lo zaino per chi arriva'))}</span><span class="small mut">${H(T('Puoi lasciare le tue lezioni di questo esame a chi lo prepara dopo.'))}</span><div class="row"><button type="button" class="btn" data-znapri="${H(k)}">${H(T('Scegli le lezioni'))}</button></div></div>` : ''}
    <div class="excard"><span class="lbl">Ripasso</span>
      <span>${s.due} flashcard da ripassare oggi · ${s.cards} in tutto</span>
      <span>${s.weak === 1 ? '1 errore aperto' : s.weak + ' errori aperti'}</span>
      <div class="row"><button type="button" class="btn" data-exvai="errori">Errori e dubbi</button>${s.weak ? `<a class="btn" href="#flash" data-exsolo="${H(s.ids[0])}">Ripassa gli errori di questo esame</a>` : ''}</div></div>
  </div>`;
}
function argomenti(pan, k) {
  pan.innerHTML = '<div id="exArg"></div><div id="exCol" data-ex="' + H(k) + '">' + (window.CHATUI ? window.CHATUI.collegate(k) : '') + '</div><h3 class="exh">Padronanza</h3><div id="exPad"></div><div id="exBasi"></div><h3 class="exh">Le mie parole</h3><div id="exParole" data-ex="' + H(k) + '"></div>' + (window.LEZIONEUI && E[k] ? '<p class="row"><button type="button" class="btn" data-exspiega="' + H(k) + '">Spiegalo a qualcuno</button></p>' : '') + (window.FUORIUI ? window.FUORIUI.blocco(k) : '');
  if (window.PAROLEUI) window.PAROLEUI.render();
  if (window.BASIUI && E[k]) { const b = $('exBasi'); if (b) b.innerHTML = window.BASIUI.blocco(k); }
  if (window.ELENCO && window.ELENCO.scegli) window.ELENCO.scegli(k);
  if (window.PADRONANZAUI && window.PADRONANZAUI.scegli) window.PADRONANZAUI.scegli(idM(k) || k);
  ospita($('argPag'), $('exArg'));
  ospita($('pdPag'), $('exPad'));
}
// esame superato: voto, data e che cosa si può ancora fare con quello che hai studiato
function panoramicaFatto(f) {
  const cards = Object.values(PI.cardsAll ? PI.cardsAll() : {}).filter(c => c && (f.keys || [f.k]).concat(f.k).some(k => suoi(k, c.ex))).length, v = MOV(f.voto), M = f.moduli || [];
  return `<div class="exgrid">
    <div class="excard"><span class="lbl">${H(T('Voto'))}</span><b class="big">${H(v === '30L' ? T('30 e lode') : v || (f.idoneita || M.length || f.d ? T('Idoneità') : '—'))}</b><span class="small mut">${f.d ? H(f.d.split('-').reverse().join('/')) : H(T('data non indicata'))}${f.media ? ' · ' + H(T('media dei moduli')) + ' ' + String(f.media.toFixed(2)).replace('.', ',') : ''}</span>
      <div class="row"><a class="btn" href="${H(href(f.k, 'dati'))}">${H(T('Correggi nei Dati'))}</a></div></div>
    ${M.length ? `<div class="excard"><span class="lbl">${H(T('Moduli'))}</span>${M.map(m => `<span class="small"><span translate="no">${H(m.n)}</span>${m.cfu ? ' · ' + H(window.CFU.mostra(m.cfu)) + ' CFU' : ''}${MOV(m.voto) ? ' · ' + H(MOV(m.voto) === '30L' ? T('30 e lode') : m.voto) : ''}</span>`).join('')}</div>` : ''}
    <div class="excard"><span class="lbl">${H(T('Ripasso'))}</span><span class="small">${cards} ${H(T('flashcard'))}</span></div>
    ${window.ZAINOUI ? `<div class="excard"><span class="lbl">${H(T('Lo zaino per chi arriva'))}</span><span class="small mut">${H(T('Puoi lasciare le tue lezioni di questo esame a chi lo prepara dopo.'))}</span><div class="row"><button type="button" class="btn" data-znapri="${H(f.k)}">${H(T('Scegli le lezioni'))}</button></div></div>` : ''}
  </div>`;
}
const MOV = v => window.MODULI.votoStd(v);
const argomentiFatto = f => `<p class="small mut">${H(T('Gli argomenti di quando lo preparavi. Se lo rimetti tra gli esami da fare tornano tutti, con i loro progressi.'))}</p><ol class="list">${argFatto(f).map(u => `<li>${H(u[0])}${u[1] ? ` <span class="small mut">${H(u[1])}</span>` : ''}</li>`).join('')}</ol>`;
function materiale(k) {
  const ids = idsDi(k), e = NSP.esami[k] || fatto(k), U = NSP.esami[k] ? ids.flatMap(id => E[id].u) : argFatto(e);
  const fonti = [...new Set([U].flatMap(L => L.map(u => String(u[1] || '').trim())).filter(Boolean))];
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
  const qui = idM(k) || idsDi(k)[0]; if (A) { A.filtri.ex = qui || ''; A.render(); }
  ospita(w, $('exErr'));
  const sel = $('wkEx'); if (sel && [...sel.options].some(o => o.value === qui)) sel.value = qui;
}
function tentativi(pan, k) {
  pan.innerHTML = '<p class="small mut">Ogni appello a cui hai partecipato per questo esame, con il suo esito. Dopo la data di un appello il planner ti chiede com\'è andata.</p><div id="exTen"></div>';
  const S0 = window.STORICO;
  if (S0 && S0.filtri) { S0.filtri.esame = k; S0.filtri.tipo = 'esame'; S0.filtri.daEsame = true; S0.renderStorico(); }
  ospita($('pfStorico'), $('exTen'));
}
function dati(pan, k) {
  const SC = window.SCELTE, P = PI.P;
  const blocchi = (P ? P.blocks : []).filter(b => idsDi(k).includes(b.id) && PI.exStatus(b.id) !== 'passed');
  pan.innerHTML = `<div id="exDati"></div>${blocchi.length && SC && SC.inizio ? `<details class="exinz"${blocchi.length > 1 ? '' : ' open'} style="margin-top:14px"><summary>${H(T('Inizio dello studio'))}</summary>${blocchi.map(b => `<div>${E[b.id].padre ? `<p class="small"><b>${H(E[b.id].k)}</b></p>` : ''}${SC.inizio(b)}</div>`).join('')}</details>` : ''}${window.ISTRUZIONI ? window.ISTRUZIONI.riquadro(k) : ''}`;
  if (M) window.DATI.apriModulo(k, M - 1);
  window.DATI.disegna($('exDati'), k);
  if (M) { const m = $('exDati').querySelector(`[data-moi="${M - 1}"]`); if (m) requestAnimationFrame(() => m.scrollIntoView({ block: 'center' })); }
}

/* ---------- pagina ---------- */
const TIPOT = { progetto: 'Progetto', percorso: 'Percorso', tesi: 'Tesi', concorso: 'Concorso' };
// progetto, percorso o tesi: intestazione, schede e pannelli comuni
function renderLavoro(pan) {
  const v = PI.lavori.di(K);
  SCHEDE = schedeDi(K);
  if (!v) { azioni(''); $('exT').textContent = T(TIPOT[tipoDi(K)] || 'Progetto'); $('exSub').textContent = ''; $('exTabs').innerHTML = ''; $('exSel').innerHTML = ''; pan.innerHTML = `<p class="small mut">${H(T('Non c\'è più: forse è stato eliminato.'))}</p>`; return; }
  if (!SCHEDE.some(x => x[0] === S)) S = 'panoramica';
  $('exT').textContent = v.n; $('exT').style.setProperty('--c', v.c);
  azioni(condividi());
  $('exSub').textContent = [T(TIPOT[v.tipo] || ''), v.stato ? T(STATOT[v.stato] || v.stato) : ''].filter(Boolean).join(' · ');
  const L = PI.lavori.tutti(v.tipo);
  if ($('exSelL')) $('exSelL').textContent = T(TIPOT[v.tipo] || 'Progetto');
  $('exSel').innerHTML = L.map(x => `<option value="${H(x.id)}"${x.id === K ? ' selected' : ''}>${H(x.n)}</option>`).join('');
  linguette(); pan.setAttribute('aria-labelledby', 'exTab-' + S); mostraScheda();
  const f = pannelliDi(K)[S];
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
  </div>${window.PROGETTIUI && PJ.leggero(v) ? window.PROGETTIUI.fare(v.id, PJ.pulisci(v.dati)) + window.PROGETTIUI.note(v.id, PJ.pulisci(v.dati)) : ''}${window.FUORIUI ? window.FUORIUI.blocco(v.id) : ''}`;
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
    ${(v.tipo === 'tesi' || v.tipo === 'progetto') && window.DATI && !LAB.viewOff('dafare') ? `<label class="small">${H(T('Questo è un…'))} <select data-lvtipo="${H(v.id)}">${window.DATI.TIPI.map(([t, n]) => `<option value="${t}"${t === v.tipo ? ' selected' : ''}>${H(T(n))}</option>`).join('')}</select></label>` : ''}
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
const linguette = () => { $('exTabs').innerHTML = SCHEDE.map(([s, n]) => `<button type="button" role="tab" id="exTab-${s}" aria-controls="exPan" aria-selected="${s === S}" tabindex="${s === S ? 0 : -1}" data-exs="${s}">${H(T(n))}</button>`).join(''); };
// titolo, sottotitolo, scelta dell'esame e schede
function testa() {
  const L = esami(), F = (NSP.superati || []).map(x => x.k), f = !(NSP.esami || {})[K] && fatto(K), e = f || NSP.esami[K], pan = $('exPan'); if (!e) return;
  $('exT').textContent = e.n;
  if ($('exSelL')) $('exSelL').textContent = T('Esame');
  $('exT').style.setProperty('--c', e.c || '#3d6fe0');
  $('exSub').textContent = [e.cfu ? (window.CFU ? window.CFU.mostra(e.cfu) : e.cfu) + ' CFU' : '', e.fmt || '', (e.moduli || []).length >= 2 ? (e.moduli.length + ' moduli') : ''].filter(Boolean).join(' · ');
  { const op = k => `<option value="${H(k)}"${k === K ? ' selected' : ''}>${H((NSP.esami[k] || fatto(k)).n)}</option>`; $('exSel').innerHTML = F.length ? `<optgroup label="${H(T('Da fare'))}">${L.map(op).join('')}</optgroup><optgroup label="${H(T('Completati'))}">${F.map(op).join('')}</optgroup>` : L.map(op).join(''); }
  linguette(); pan.setAttribute('aria-labelledby', 'exTab-' + S); mostraScheda();
  azioni(principale(f) + condividi(f));
}
// l'azione principale, una sola, accanto al nome: resta in ogni parte dell'esame
function principale(f) {
  if (f) return `<button type="button" class="btn" data-exripassa="${H(f.k)}">${H(T('Ripassa'))}</button>`;
  const s = stato(K); if (s.passato) return '';
  if (!(NSP.esami[K].u || []).length) return S === 'argomenti' ? '' : `<a class="btn pri" href="${H(href(K, 'argomenti'))}">${H(T('Aggiungi gli argomenti'))}</a>`;
  return s.dopo && s.dopo.d === PI.today() ? `<a class="btn pri" href="#sessione">${H(T('Inizia la sessione'))}</a>` : '';
}
const condividi = f => `${window.AULAUI && !f && !(stato(K) || {}).passato ? `<button type="button" class="btn" data-au="nuova" data-auex="${H(K)}">${H(T('Sono a lezione'))}</button>` : ''}<button type="button" class="btn" data-condividi="ex:${H(K)}">${H(T('Condividi'))}</button>${window.PIANO.lavori.di(K) ? `<button type="button" class="btn" data-versioni="lv:${H(K)}">${H(T('Versioni'))}</button>` : ''}`;
function azioni(h) { const a = $('exAz'); if (a) { a.innerHTML = h; a.hidden = !h; } }
function render() {
  const pan = $('exPan'); if (!pan) return;
  restituisci();
  if (lavoro(K)) { renderLavoro(pan); return; }
  SCHEDE = SCHEDE_ESAME;
  const L = esami(), f = !(NSP.esami || {})[K] && fatto(K);
  if (!L.length && !f) { azioni(''); $('exT').textContent = 'Esame'; $('exSub').textContent = ''; $('exTabs').innerHTML = ''; pan.innerHTML = '<p class="small mut">Aggiungi un esame dalle Impostazioni per vedere la sua pagina.</p>'; return; }
  if (!f && (!K || !L.includes(K))) K = L[0];
  SCHEDE = schedeDi(K); if (!SCHEDE.some(x => x[0] === S)) S = 'panoramica';
  testa();
  if (S === 'panoramica') pan.innerHTML = (f ? panoramicaFatto(f) : panoramica(K)) + COLL(K);
  else if (S === 'argomenti' && f) pan.innerHTML = argomentiFatto(f);
  else if (S === 'argomenti') argomenti(pan, K);
  else if (S === 'materiale') pan.innerHTML = materiale(K);
  else if (S === 'miei') { pan.innerHTML = '<div></div>'; if (window.MIEIUI) window.MIEIUI.disegna(pan.firstChild, { ex: K }); }
  else if (S === 'conversazioni') { if (window.CHATUI) window.CHATUI.scheda(pan, K); }
  else if (S === 'errori') errori(pan, K);
  else if (S === 'progetti') { const g = (PANNELLI.esame || {}).progetti; if (g) g(pan, K); else pan.textContent = ''; }
  else if (S === 'tentativi') tentativi(pan, K);
  else if (S === 'prove') { if (window.PROVEUI) window.PROVEUI.render(pan, K); else pan.innerHTML = ''; }
  else dati(pan, K);
}
// dall'indirizzo: #esame/<chiave>/<scheda>
function daIndirizzo() {
  const p = decodeURIComponent(location.hash.slice(1)).split('/');
  if (!['esame', 'progetto', 'percorso', 'tesi', 'concorso'].includes(p[0])) return false;
  const k = p[1] || '', s = p[2] || 'panoramica'; M = p[0] === 'esame' ? Math.max(0, Math.min(20, +p[3] || 0)) : 0;
  if (p[0] !== 'esame') { K = k || (PI.lavori.tutti(p[0])[0] || {}).id || ''; S = schedeDi(K).some(x => x[0] === s) || LV.schede(p[0]).some(x => x[0] === s) ? s : 'panoramica'; return true; }
  K = fatto(k) || (E[k] && NSP.esami && NSP.esami[k]) ? k : (E[k] ? chiaveDi(k) : K);
  if (lavoro(K)) K = '';
  S = SCHEDE_ESAME.some(x => x[0] === s) ? s : 'panoramica';
  return true;
}
LAB.show_esame = () => { daIndirizzo(); render(); };
window.addEventListener('hashchange', () => { if (!daIndirizzo()) restituisci(); });
window.addEventListener('piano-update', () => { if (!$('v-esame') || $('v-esame').hidden) return; if (lavoro(K)) { if (S === 'panoramica') render(); return; } if (S === 'panoramica') { const f = fatto(K); $('exPan').innerHTML = (f ? panoramicaFatto(f) : panoramica(K)) + COLL(K); } });
// i dati sono cambiati (nome, moduli, stato…): intestazione, schede e parte aperta
window.addEventListener('profilo', () => setTimeout(() => { if (!$('v-esame') || $('v-esame').hidden || lavoro(K)) return; if (S === 'dati' && $('exDati') && (NSP.esami[K] || fatto(K))) testa(); else render(); }, 0));

document.addEventListener('click', e => {
  const tab = e.target.closest('[data-exs]');
  if (tab) { location.hash = href(K, tab.dataset.exs); return; }
  const spg = e.target.closest('[data-exspiega]');   // «Spiegalo a qualcuno» da questo esame (web/lezioneui.js)
  if (spg && window.LEZIONEUI) { location.hash = '#spiega'; setTimeout(() => window.LEZIONEUI.nuova(spg.dataset.exspiega), 60); return; }
  const vai = e.target.closest('[data-exvai]');
  if (vai) { location.hash = href(K, vai.dataset.exvai); return; }
  const g = e.target.closest('[data-exgiorno]');
  if (g) { PI.vaiGiorno(g.dataset.exgiorno); location.hash = 'cal'; return; }
  const no = e.target.closest('[data-exnonora]'); if (no) { PI.applica(st => { st.rifiuti['manca:' + no.dataset.exnonora] = PI.today(); }); return; }
  const rp = e.target.closest('[data-exripassa]'); if (rp && LAB.ripassaFatto) { LAB.ripassaFatto(rp.dataset.exripassa); return; }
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
document.addEventListener('change', async e => { const t = e.target; if (!t || !t.dataset || !t.dataset.lvtipo) return; const m = $('exPan').querySelector('[data-lvmsg]'); try { if (await window.DATI.tipoLavoro(t.dataset.lvtipo, t.value) == null) t.value = tipoDi(t.dataset.lvtipo); } catch (er) { t.value = tipoDi(t.dataset.lvtipo); if (m) m.textContent = er.message || String(er); } });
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

// una conversazione arrivata o tolta: cambiano le schede, non la pagina che stai usando
function schedeNuove() { if (!K || !$('v-esame') || $('v-esame').hidden) return; const L = schedeDi(K); if (L.length === SCHEDE.length) return; SCHEDE = L; if (!L.some(x => x[0] === S)) { S = 'panoramica'; render(); } else linguette(); }
window.ESAME = { schedeNuove, render, href, idsDi, stato, chiaveDi, schede: schedeDi, scheda: () => S, modulo: () => M };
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
