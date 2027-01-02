/* «Spiegalo a qualcuno» nell'app (PLAN-11, punto 3), con la logica di web/lezione.js. Sezione #spiega in Studia,
   e «Spiegalo a qualcuno» dalla scheda Argomenti di ogni esame.
   - Prepari una spiegazione per chi parte da zero: l'app propone di togliere le parole difficili, partire da un esempio,
     finire con una domanda, e segnala senza IA le tue parole difficili, le sigle mai spiegate e le frasi lunghe.
   - Scrivi o detti a voce. Scegli tu parole, domande e flashcard. Ne esce un file «lezione» che mandi tu, come vuoi,
     o una pagina da stampare. Un pezzo da una pagina del libro o delle slide è segnalato: può essere materiale di altri.
   - Chi lo riceve lo apre qui: anteprima, controllo, e niente cambia nei suoi dati finché non accetta. Può rispondere
     «Qui non ho capito»: un altro file, che a chi ha preparato la lezione torna come dubbio sull'argomento.
   - Conta per la padronanza solo «a memoria», con le regole dell'orale (docs/PADRONANZA.md). */
(() => {
const PI = window.PIANO, LZ = window.LEZIONE;
if (!PI || !LZ) return;
const $ = i => document.getElementById(i);
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const T = s => window.I18N ? window.I18N.t(s) : s;
const E = PI.E;
const nid = () => 'l' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const st = () => PI.st;
const MIE = () => { if (!st().lezioniMie || typeof st().lezioniMie !== 'object') st().lezioniMie = {}; return st().lezioniMie; };
const RIC = () => { if (!st().lezioni || typeof st().lezioni !== 'object') st().lezioni = {}; return st().lezioni; };
const esami = () => [...new Set((PI.ORDER || []).map(k => (E[k] && E[k].padre) || k))].filter(k => E[k]);
const nomeEx = k => (E[k] && (E[k].k || E[k].n)) || '';
const argomenti = ex => { const out = []; for (const k of Object.keys(E)) { const e = E[k]; if (k === ex || e.padre === ex) for (const t of e.u) if (t[2] && !out.some(o => o[2] === t[2])) out.push(t); } return out; };
const SOPR = 'memoria.lezione.soprannome';
const soprannome = () => { try { return localStorage.getItem(SOPR) || ''; } catch (e) { return ''; } };
const conIA = () => !(window.NS_INFO && window.NS_INFO.provider === 'nessuna') && window.LAB && window.LAB.askJson;
const msg = (t, dove) => { const m = $(dove || 'spMsg'); if (m) m.textContent = t; };

/* ---------- la bozza: solo cose scritte da te ---------- */
let B = null;   // bozza aperta: { id, titolo, ex, uid, testo, soprannome, parole: [codici], carte: [chiavi], domande: [{q,a}], memoria }
const mieParole = ex => Object.entries(st().parole || {}).filter(([, v]) => v && !v.via && v.mia && (!ex || v.ex === ex || !v.ex));
// flashcard scritte da te per questo esame: niente mazzi del pacchetto, niente immagini; quelle nate da un file sono segnalate
const mieCarte = (ex, uid) => Object.entries(st().cards || {}).filter(([, c]) => c && typeof c.q === 'string' && typeof c.a === 'string' && c.q && c.a && !c.occ && !c.img && c.ex === ex && (!uid || !c.uid || c.uid === uid));
function nuova(ex, uid) {
  const a = uid ? argomenti(ex).find(t => t[2] === uid) : null;
  B = { id: nid(), titolo: a ? a[0] : '', ex: ex || esami()[0] || '', uid: uid || '', testo: '', soprannome: soprannome(), parole: [], carte: [], domande: [], schemi: [], memoria: false };
  editor();
}
function editor() {
  const box = $('spEd'); if (!box || !B) return;
  const P = mieParole(B.ex), C = mieCarte(B.ex, B.uid), SK = Object.entries((st().miei || {}).schemi || {}).filter(([k, s]) => s && !s.via && s.L.length && (!s.ex || s.ex === B.ex || (E[B.ex] || {}).padre === s.ex || (B.schemi || []).includes(k))).slice(0, 60);
  box.hidden = false;
  box.innerHTML = `<h3>${T('Prepara una spiegazione per chi parte da zero')}</h3>
    <ul class="small sptips"><li>${T('Togli le parole difficili, o spiegale.')}</li><li>${T('Parti da un esempio.')}</li><li>${T('Finisci con una domanda.')}</li></ul>
    <div class="row"><label class="small">${T('Esame')} <select data-sp="ex">${esami().map(k => `<option value="${H(k)}" ${k === B.ex ? 'selected' : ''}>${H(nomeEx(k))}</option>`).join('')}</select></label>
      <label class="small">${T('Argomento')} <select data-sp="uid"><option value="">${T('— nessuno —')}</option>${argomenti(B.ex).map(t => `<option value="${H(t[2])}" ${t[2] === B.uid ? 'selected' : ''}>${H(t[0].slice(0, 70))}</option>`).join('')}</select></label></div>
    <label class="small">${T('Titolo')}<input data-sp="titolo" value="${H(B.titolo)}"></label>
    <label class="small chk"><input type="checkbox" data-sp="memoria" ${B.memoria ? 'checked' : ''}> ${T('La scrivo a memoria, con il materiale chiuso (così conta per la padronanza, come un orale)')}</label>
    <label class="small">${T('La tua spiegazione')}<textarea data-sp="testo" rows="9">${H(B.testo)}</textarea></label>
    <div class="row"><button type="button" class="btn" data-spdetta="1">${T('Detta')}</button><button type="button" class="btn" data-spcontrolla="1">${T('Controlla senza IA')}</button><button type="button" class="btn" data-sppagina="1">${T('Aggiungi un pezzo da un file')}</button></div>
    <div data-spcontr="1" role="status"></div>
    <fieldset class="spfs"><legend class="small">${T('Parole da spiegare (le tue)')}</legend>${P.length ? P.map(([id, v]) => `<label class="small chk"><input type="checkbox" data-spparola="${H(id)}" ${B.parole.includes(id) ? 'checked' : ''}> <b translate="no">${H(v.p)}</b> — ${H(v.mia.slice(0, 80))}</label>`).join('') : `<p class="small mut">${T('Nessuna parola spiegata da te per questo esame.')}</p>`}</fieldset>
    <label class="small">${T('Domande per chi studia (una per riga; se vuoi, la risposta dopo «|»)')}<textarea data-sp="domande" rows="3">${H(B.domande.map(d => d.q + (d.a ? ' | ' + d.a : '')).join('\n'))}</textarea></label>
    <fieldset class="spfs"><legend class="small">${T('Flashcard scritte da te')}</legend>${C.length ? C.slice(0, 80).map(([k, c]) => `<label class="small chk"><input type="checkbox" data-spcarta="${H(k)}" ${B.carte.includes(k) ? 'checked' : ''}> ${H(c.q.slice(0, 90))}${c.src ? ` <span class="chip small warn">${T('dal file: può essere materiale di altri')}</span>` : ''}</label>`).join('') : `<p class="small mut">${T('Nessuna flashcard tua per questo esame.')}</p>`}</fieldset>
    ${SK.length ? `<fieldset class="spfs"><legend class="small">${T('I tuoi schemi')}</legend>${SK.map(([k, s]) => `<label class="small chk"><input type="checkbox" data-spschema="${H(k)}" ${(B.schemi || []).includes(k) ? 'checked' : ''}> <span translate="no">${H(s.n)}</span>${s.L.some(e => e.f === 'img') ? ` <span class="chip small warn">${T('senza le immagini')}</span>` : ''}</label>`).join('')}</fieldset>` : ''}
    <label class="small">${T('Soprannome (facoltativo: lo vede chi riceve la lezione)')}<input data-sp="soprannome" value="${H(B.soprannome)}" maxlength="40"></label>
    <p class="small mut">${T('Nel file va solo quello che hai scritto tu: mai esami, voti, piano o note private.')}</p>
    <div class="row"><button type="button" class="btn pri" data-spsalva="1">${T('Salva')}</button><button type="button" class="btn" data-spcond="1">${T('Condividi')}</button><button type="button" class="btn" data-salvain="lz:${H(B.id)}">${T('Salva in…')}</button>${B.id ? `<button type="button" class="btn" data-versioni="lz:${H(B.id)}">${T('Versioni')}</button>` : ''}<button type="button" class="btn" data-spchiudi="1">${T('Chiudi')}</button></div>
    <div data-spvoto="1" hidden></div>`;
  const t = box.querySelector('[data-sp="testo"]'); if (t) t.focus();
}
const v = k => { const i = $('spEd').querySelector(`[data-sp="${k}"]`); return !i ? '' : i.type === 'checkbox' ? i.checked : i.value; };
function leggiForm() {
  const box = $('spEd'); if (!box || !B) return;
  B.titolo = v('titolo').trim(); B.testo = v('testo'); B.soprannome = v('soprannome').trim(); B.memoria = !!v('memoria');
  B.ex = v('ex') || B.ex; B.uid = v('uid');
  B.parole = [...box.querySelectorAll('[data-spparola]:checked')].map(x => x.dataset.spparola);
  B.carte = [...box.querySelectorAll('[data-spcarta]:checked')].map(x => x.dataset.spcarta);
  B.schemi = [...box.querySelectorAll('[data-spschema]:checked')].map(x => x.dataset.spschema);
  B.domande = v('domande').split('\n').map(r => r.trim()).filter(Boolean).slice(0, 40).map(r => { const i = r.indexOf('|'); return i < 0 ? { q: r, a: '' } : { q: r.slice(0, i).trim(), a: r.slice(i + 1).trim() }; });
}
// il file: solo testo, parole, domande e carte scelte; mai esami, voti, piano, note private, «Da dove parto»
function lezioneDi(b) {
  const P = st().parole || {}, C = st().cards || {};
  return LZ.crea({ id: b.id, soprannome: b.soprannome, titolo: b.titolo || T('Lezione'), materia: nomeEx(b.ex), testo: b.testo,
    parole: b.parole.map(id => P[id]).filter(x => x && !x.via && x.mia).map(x => ({ p: x.p, spieg: x.mia })),
    schemi: (b.schemi || []).map(k => ((st().miei || {}).schemi || {})[k]).filter(s => s && !s.via), domande: b.domande, carte: b.carte.map(k => C[k]).filter(c => c && c.q && c.a).map(c => ({ q: c.q, a: c.a })) });
}
function salvaBozza() {
  leggiForm(); if (!B) return;
  if (!B.testo.trim() && !B.domande.length && !B.carte.length) { msg(T('Scrivi la spiegazione, o almeno una domanda.')); return false; }
  try { localStorage.setItem(SOPR, B.soprannome); } catch (e) {}
  MIE()[B.id] = Object.assign({}, B, { at: PI.today(), ts: Date.now() }); PI.save(); elenco(); return true;
}
function controllo() {
  leggiForm(); const r = LZ.controlla(B.testo, st().parole || {}, window.CONTROLLO_TESI, window.PAROLE && window.PAROLE.inTesto);
  const L = [];
  if (r.parole.length) L.push(T('Parole che tu non conoscevi: chi parte da zero forse neanche') + ': ' + r.parole.map(H).join(', '));
  if (r.sigle.length) L.push(T('Sigle mai spiegate') + ': ' + r.sigle.map(H).join(', '));
  if (r.lunghe.length) L.push(T('Frasi lunghe, forse da dividere') + ': ' + r.lunghe.length);
  if (!r.esempio) L.push(T('Non parti da un esempio: vuoi aggiungerne uno all\'inizio?'));
  if (!r.domanda && !(B.domande || []).length) L.push(T('Non finisci con una domanda: vuoi aggiungerne una?'));
  const box = $('spEd').querySelector('[data-spcontr]');
  box.innerHTML = L.length ? `<ul class="small">${L.map(x => `<li>${x}</li>`).join('')}</ul>${r.lunghe.length ? `<details class="small"><summary>${T('Le frasi lunghe')}</summary><ul>${r.lunghe.map(f => `<li>${H(f)}</li>`).join('')}</ul></details>` : ''}` : `<p class="small">${T('Niente da segnalare: rileggila pensando a chi parte da zero.')}</p>`;
  return r;
}
// pezzo da un file: le evidenziazioni del lettore su questo esame; è materiale di altri, l'app lo dice prima
function daPagina() {
  leggiForm();
  const N = Object.values(((st().lettura || {}).note) || {}).filter(n => n && n.a && n.a.exact && (!B.ex || n.ex === B.ex));
  if (!N.length) { msg(T('Nessun pezzo evidenziato nel lettore per questo esame.')); return; }
  if (!confirm(T('Un pezzo del libro o delle slide può essere materiale di altri: mandalo solo se puoi farlo. Lo aggiungo come citazione, con il file e la pagina?'))) return;
  const n = N[N.length - 1];
  B.testo = (B.testo ? B.testo.replace(/\s+$/, '') + '\n\n' : '') + '«' + String(n.a.exact).slice(0, 600) + '» (' + (n.nome || '') + (n.pag ? ', p. ' + n.pag : '') + ')';
  editor();
}
function dopoMemoria() {
  // a memoria: dopo, ti confronti con le fonti e dai un voto, come all'orale; l'IA solo se la chiedi
  const box = $('spEd').querySelector('[data-spvoto]'); box.hidden = false;
  box.innerHTML = `<p class="small">${T('Ora confronta la tua spiegazione con le fonti: come è andata?')}</p>
    <div class="row"><select data-sp="voto" aria-label="${T('Voto su 30')}">${[30, 27, 24, 21, 18, 15, 12].map(x => `<option value="${x}">${x}/30</option>`).join('')}</select>
    <button type="button" class="btn pri" data-spvok="1">${T('Conta come prova')}</button><button type="button" class="btn" data-spvno="1">${T('Non contarla')}</button></div>`;
}

/* ---------- arrivo di un file: lezione o «Qui non ho capito» ---------- */
let ante = null;
async function arriva(file) {
  if (!file) return;
  const ZM = window.ZAINO ? window.ZAINO.MAX : 0;
  if (file.size > Math.max(LZ.MAX, ZM)) { anteprima({ ok: false, errore: T('Il file è troppo grande per essere una lezione (più di 1,5 MB).') }); return; }
  const testo = await file.text();
  // «Lo zaino per chi arriva» (web/zainoui.js): un file con più lezioni
  if (window.ZAINOUI && window.ZAINOUI.prova(testo)) return;
  if (file.size > LZ.MAX) { anteprima({ ok: false, errore: T('Il file è troppo grande per essere una lezione (più di 1,5 MB).') }); return; }
  let r = LZ.leggi(testo);
  if (!r.ok) { const q = LZ.leggiRisposta(testo); if (q.ok) r = q; else if (/risposta/.test(q.errore) && !/lezione/.test(r.errore)) r = q; }
  anteprima(r);
}
function anteprima(r) {
  ante = r && r.ok ? r : null;
  const box = $('spAnte'); if (!box) return; box.hidden = false;
  if (!r.ok) { box.innerHTML = `<p class="warn" role="alert">${H(T(r.errore))}</p><p class="small mut">${T('Niente è cambiato nei tuoi dati.')}</p>`; return; }
  const av = (r.avvisi || []).map(a => `<p class="small warn">${H(T(a))}</p>`).join('');
  if (r.risposta) {
    const q = r.risposta, mia = MIE()[q.lezione];
    box.innerHTML = `<h3>${T('Qui non ho capito')}</h3>${av}<p class="small">${T('Sulla tua lezione')} «${H(q.titolo)}»${q.da ? ` · ${T('Scritta da')} <b>${H(q.da)}</b>` : ''}</p>
      ${q.passo ? `<blockquote class="small">«${H(q.passo)}»</blockquote>` : ''}${q.testo ? `<p>${H(q.testo)}</p>` : ''}
      ${mia && !mia.via ? `<p class="small mut">${T('Accettando, diventa un dubbio aperto sull\'argomento della lezione.')}</p>` : `<p class="small warn">${T('Questa lezione non è fra le tue: il dubbio resterà senza argomento.')}</p>`}
      <div class="row"><button type="button" class="btn pri" data-spaccetta="1">${T('Accetta')}</button><button type="button" class="btn" data-sprifiuta="1">${T('Rifiuta')}</button></div>`;
    return;
  }
  const l = r.lezione;
  box.innerHTML = `<h3>${T('Anteprima della lezione')}</h3>${av}<p><b>${H(l.titolo)}</b>${l.materia ? ` · ${H(l.materia)}` : ''}</p>
    <p class="small">${l.da ? T('Preparata da') + ' <b>' + H(l.da) + '</b>' : T('Senza soprannome')} · <span>${l.parole.length}</span> ${T('parole')} · <span>${l.domande.length}</span> ${T('domande')} · <span>${l.carte.length}</span> ${T('flashcard')}${l.schemi ? ` · <span>${l.schemi.length}</span> ${T('schemi')}` : ''}</p>
    <blockquote class="small">${H(l.testo.slice(0, 400))}${l.testo.length > 400 ? '…' : ''}</blockquote>
    <p class="small mut">${T('È il lavoro di un\'altra persona: controllalo. Accettando la trovi fra le lezioni ricevute; i tuoi esami, il piano e le tue flashcard non cambiano.')}</p>
    <div class="row"><button type="button" class="btn pri" data-spaccetta="1">${T('Accetta')}</button><button type="button" class="btn" data-sprifiuta="1">${T('Rifiuta')}</button></div>`;
}
function accetta() {
  if (!ante) return;
  if (ante.risposta) {
    const q = ante.risposta, mia = MIE()[q.lezione], id = nid();
    st().dubbi = st().dubbi || {};
    st().dubbi[id] = { t: (q.da ? q.da + ': ' : '') + (q.testo ? q.testo + ' — ' : '') + (q.passo ? '«' + q.passo + '»' : ''), ex: (mia && mia.ex) || '', uid: (mia && mia.uid) || '', path: '', pag: 0, at: PI.today(), chiuso: '', lezione: q.lezione };
    PI.save(); msg(T('Dubbio aperto: torna nella prossima sessione di questo argomento.'));
  } else {
    const l = ante.lezione; RIC()[l.id] = { lez: l, at: PI.today(), ts: Date.now() }; PI.save(); msg(T('Lezione aggiunta alle lezioni ricevute.'));
  }
  ante = null; $('spAnte').hidden = true; elenco();
}

/* ---------- studiare una lezione ricevuta ---------- */
let aperta = null;
function vista(id) {
  const x = RIC()[id]; if (!x || x.via) return; aperta = id; const l = x.lez, box = $('spVista'); box.hidden = false;
  const par = l.testo.split(/\n{2,}/).filter(Boolean);
  box.innerHTML = `<h3>${H(l.titolo)}</h3><p class="small mut">${l.materia ? H(l.materia) + ' · ' : ''}${l.da ? T('Preparata da') + ' <b>' + H(l.da) + '</b>' : T('Senza soprannome')}</p>
    ${par.map((p, i) => `<p data-sppar="${i}">${H(p).replace(/\n/g, '<br>')}</p>`).join('')}
    ${(l.schemi || []).map(s => (window.SCHEMIESCE ? window.SCHEMIESCE.mostra(s) : '')).join('')}
    ${l.parole.length ? `<h4>${T('Parole')}</h4><ul class="list">${l.parole.map(w => `<li><b>${H(w.p)}</b> — ${H(w.spieg)}</li>`).join('')}</ul>` : ''}
    ${l.domande.length ? `<h4>${T('Domande')}</h4><ol>${l.domande.map((d, i) => `<li>${H(d.q)}<textarea rows="2" aria-label="${T('La tua risposta')}"></textarea>${d.a ? `<details class="small"><summary>${T('La risposta di chi ha preparato la lezione')}</summary>${H(d.a)}</details>` : ''}</li>`).join('')}</ol>` : ''}
    ${l.carte.length ? `<h4>${T('Flashcard')}</h4><ul class="list">${l.carte.map(c => `<li><details><summary>${H(c.q)}</summary>${H(c.a)}</details></li>`).join('')}</ul>
      <button type="button" class="btn" data-spcarteadd="1">${T('Aggiungi queste flashcard al mio ripasso')}</button>` : ''}
    <h4>${T('Qui non ho capito')}</h4>
    <div class="row"><label class="small">${T('Dove')} <select data-spnc="passo">${par.map((p, i) => `<option value="${i}">${H(p.slice(0, 60))}</option>`).join('')}</select></label></div>
    <label class="small">${T('Che cosa non ti torna?')}<textarea data-spnc="testo" rows="2"></textarea></label>
    <label class="small">${T('Soprannome (facoltativo)')}<input data-spnc="da" value="${H(soprannome())}" maxlength="40"></label>
    <div class="row"><button type="button" class="btn" data-spnc="1">${T('Scarica la risposta da mandare')}</button><button type="button" class="btn" data-spvistachiudi="1">${T('Chiudi')}</button></div>`;
}

/* ---------- elenchi e sezione ---------- */
function elenco() {
  const a = $('spMie'), b = $('spRic'); if (!a || !b) return;
  const M = Object.entries(MIE()).filter(([, x]) => x && !x.via), R = Object.entries(RIC()).filter(([, x]) => x && !x.via);
  a.innerHTML = M.length ? M.map(([id, x]) => `<li><b>${H(x.titolo || T('Lezione'))}</b> <span class="small mut">${H(nomeEx(x.ex))}</span> <button type="button" class="btn small" data-spmod="${H(id)}">${T('Modifica')}</button><button type="button" class="btn small" data-spmiavia="${H(id)}">${T('Togli')}</button></li>`).join('') : `<li class="small mut">${T('Nessuna lezione preparata.')}</li>`;
  b.innerHTML = R.length ? R.map(([id, x]) => `<li><b>${H(x.lez.titolo)}</b> <span class="small mut">${x.lez.da ? H(x.lez.da) : ''}</span> <button type="button" class="btn small" data-spapri="${H(id)}">${T('Studia')}</button><button type="button" class="btn small" data-spricvia="${H(id)}">${T('Togli')}</button></li>`).join('') : `<li class="small mut">${T('Nessuna lezione ricevuta.')}</li>`;
}
function sezione() {
  if ($('spiega')) return; const vs = $('v-studio'); if (!vs) return;
  const s = document.createElement('section'); s.className = 'band soft'; s.id = 'spiega'; s.setAttribute('aria-labelledby', 'spT');
  s.innerHTML = `<div class="wrap"><h2 id="spT">${T('Spiegalo a qualcuno')}</h2>
    <p class="sub">${T('Prepara una spiegazione per chi parte da zero e mandala tu, come vuoi. Chi la riceve può risponderti «Qui non ho capito».')}</p>
    <div class="row"><button type="button" class="btn pri" data-spnuova="1">${T('Prepara una lezione')}</button>
      <label class="btn">${T('Apri una lezione o una risposta')}<input type="file" accept=".json,.memoria,application/json" data-spfile="1" hidden></label></div>
    <p id="spMsg" class="small" role="status"></p>
    <div id="spAnte" class="card" hidden></div><div id="spEd" class="card" hidden></div><div id="spVista" class="card" hidden></div>
    <h3>${T('Le tue lezioni')}</h3><ul class="list" id="spMie"></ul><h3>${T('Lezioni ricevute')}</h3><ul class="list" id="spRic"></ul></div>`;
  ($('parole') || $('padronanza') || vs.lastElementChild).after(s);
  s.addEventListener('change', e => {
    if (e.target.dataset.spfile) { arriva(e.target.files && e.target.files[0]); e.target.value = ''; return; }
    if (e.target.dataset.sp === 'ex') { leggiForm(); B.ex = e.target.value; B.uid = ''; B.parole = []; B.carte = []; editor(); }
    if (e.target.dataset.sp === 'memoria' && e.target.checked && window.GUIDA && window.GUIDA.vw && window.GUIDA.vw.aperto()) window.GUIDA.vw.chiudi();
  });
  s.addEventListener('click', clic);
  elenco();
}
function clic(e) {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.spnuova) { nuova(); return; }
  if (d.spchiudi) { B = null; $('spEd').hidden = true; return; }
  if (d.spcontrolla) { controllo(); return; }
  if (d.sppagina) { daPagina(); return; }
  if (d.spdetta) { const t = $('spEd').querySelector('[data-sp="testo"]'); if (PI.dictate) PI.dictate(t, on => { b.textContent = on ? T('Ferma dettatura') : T('Detta'); }).catch(() => msg(T('La dettatura non è disponibile qui: scrivi il testo.'))); else msg(T('La dettatura non è disponibile qui: scrivi il testo.')); return; }
  if (d.spsalva) { if (salvaBozza()) { msg(T('Lezione salvata.')); if (B.memoria) dopoMemoria(); } return; }
  if (d.spvok) { const vt = +$('spEd').querySelector('[data-sp="voto"]').value, ok = window.PADRONANZA ? window.PADRONANZA.norm(vt) : null; if (B && B.uid && ok != null && PI.addProva) PI.addProva({ uid: B.uid, ex: B.ex, da: 'orale', ok }); $('spEd').querySelector('[data-spvoto]').hidden = true; msg(B && B.uid ? T('Conta come un orale su questo argomento.') : T('Scegli un argomento perché conti.')); return; }
  if (d.spvno) { $('spEd').querySelector('[data-spvoto]').hidden = true; return; }
  if (d.spcond) { if (salvaBozza()) window.CONDIVIDI.apri('mi:lz:' + B.id, 'memoria'); return; }
  if (d.spmod) { const x = MIE()[d.spmod]; if (x && !x.via) { B = JSON.parse(JSON.stringify(x)); B.id = d.spmod; editor(); } return; }
  if (d.spmiavia) { if (confirm(T('Togli questa lezione? Il file che hai già mandato resta a chi l\'ha ricevuto.'))) { const t = Date.now(); MIE()[d.spmiavia] = { via: t, ts: t }; PI.save(); elenco(); } return; }
  if (d.spricvia) { if (confirm(T('Togli questa lezione ricevuta?'))) { const t = Date.now(); RIC()[d.spricvia] = { via: t, ts: t }; PI.save(); elenco(); $('spVista').hidden = true; } return; }
  if (d.spapri) { vista(d.spapri); return; }
  if (d.spaccetta) { accetta(); return; }
  if (d.sprifiuta) { ante = null; $('spAnte').hidden = true; msg(T('Niente è cambiato nei tuoi dati.')); return; }
  if (d.spvistachiudi) { $('spVista').hidden = true; aperta = null; return; }
  if (d.spcarteadd) { const x = RIC()[aperta]; if (!x) return; for (const c of x.lez.carte) PI.addCard(c.q, c.a, '', null, {}); PI.save(); msg(T('Flashcard aggiunte al tuo ripasso.')); return; }
  if (d.spnc === '1') {
    const x = RIC()[aperta]; if (!x) return; const box = $('spVista'), par = x.lez.testo.split(/\n{2,}/).filter(Boolean);
    const i = +box.querySelector('[data-spnc="passo"]').value || 0, tt = box.querySelector('[data-spnc="testo"]').value, da = box.querySelector('[data-spnc="da"]').value;
    const r = LZ.risposta(x.lez, { passo: (par[i] || '').slice(0, 600), testo: tt, soprannome: da });
    window.CONDIVIDI.apri(window.CONDIVIDI.dono(T('Non ho capito') + ' - ' + x.lez.titolo, [r.passo, r.testo], r));
  }
}
window.LEZIONEUI = { modifica: id => { const x = MIE()[id]; if (x && !x.via) { B = JSON.parse(JSON.stringify(x)); B.id = id; editor(); $('spEd').scrollIntoView && $('spEd').scrollIntoView(); } }, nuova, sezione, elenco, anteprima, arriva, lezioneDi, vista, bozza: () => B };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', sezione); else sezione();
})();
