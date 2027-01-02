/* Pagina del tirocinio (#tirocinio/<codice>): il tirocinio come voce del percorso, con le sue ore.
   - Conta come un esame (CFU, anno, stato, «80 di 150 ore», icona sua in Esami), ma senza appelli, argomenti,
     flashcard, ripassi, padronanza o media: finisce come «Completato» o come idoneità.
   - Dati: tipo di sede, tutor, inizio e fine, ore per CFU (25 di partenza), ore fatte e mancanti; la stima della fine
     compare solo con almeno 5 giorni segnati.
   - Calendario delle ore e dei turni: web/turniui.js, lo stesso per tutte le attività; senza codice (#tirocinio) tutte insieme.
   - Parti (reparti o sedi) con lo stesso pezzo dei moduli (web/statomoduli.js); le ore di un giorno vanno a una parte sola.
   - Allegati in private/tirocinio/<codice>/ sul computer (server/setup.js), mai nella repo né sul telefono.
   La logica è in web/tirocinio.js; il registro è lo stesso di «Esami fatti › Tirocini e altre attività» (web/lab.js). */
(() => {
const LAB = window.LAB, PI = window.PIANO, TIRO = window.TIROCINIO, SM = window.STATOMOD;
if (!LAB || !LAB.tirStore || !TIRO) return;
const $ = i => document.getElementById(i);
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
const TIR = LAB.tirStore;
const oggi = () => (PI && PI.today ? PI.today() : new Date().toISOString().slice(0, 10));
const nf = x => String(Math.round((+x || 0) * 10) / 10).replace('.', ',');
const dIt = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '') ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : '';
const computer = () => !!(window.NS && window.NS.api) && !(window.NS_INFO && window.NS_INFO.isExample);
const SEDI = ['', 'Reparto ospedaliero', 'Laboratorio di ricerca', 'Ambulatorio o clinica', 'Azienda', 'Scuola o centro', 'Altro'];
const ICONA = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="7" width="16" height="13" rx="2"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M12 11v5M9.5 13.5h5"/></svg>';

let ID = '', allegati = [];
const att = () => LAB.attivita().find(a => a.id === ID);
const dati = () => LAB.attDati(ID, att());
const salva = () => { TIR.save(); LAB.renderAtt(); };
const href = id => '#tirocinio/' + encodeURIComponent(id);

/* ---------- Esami: il tirocinio tra le voci del percorso, con la sua icona ---------- */
function elenco() {
  const box = $('tiEx'), L = LAB.attivita(); if (!box) return;
  box.hidden = !L.length; if (!L.length) return;
  $('tiExL').innerHTML = `<div class="ch">${L.map(a => {
    const s = TIRO.stato(a, LAB.attDati(a.id, a));
    return `<div class="pfr" data-tir="${H(a.id)}"><div class="exn"><span class="tiico" title="${H(T('Tirocinio o attività'))}">${ICONA}</span><b><a href="${href(a.id)}">${H(a.n)}</a></b><span class="small mut">${a.cfu ? window.CFU.mostra(a.cfu) + ' CFU' : T('CFU non indicati')}${a.anno ? ' · ' + a.anno + '° anno' : ''}</span></div>
      <div class="exbar" role="progressbar" aria-label="${H(T('Ore di') + ' ' + a.n)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(s.pc)}"><i style="width:${s.pc.toFixed(1)}%"></i></div>
      <div class="exnum"><b>${H(s.testo)}</b></div></div>`;
  }).join('')}</div>`;
}

/* ---------- la pagina ---------- */
function intestazione(a, d) {
  const s = TIRO.stato(a, d);
  $('tpT').textContent = a.n;
  $('tpSub').innerHTML = `${a.cfu ? H(window.CFU.mostra(a.cfu)) + ' CFU' : H(T('CFU non indicati'))}${a.anno ? ' · ' + a.anno + '° anno' : ''} · <b>${H(s.testo)}</b>`;
}
function riepilogo(a, d) {
  const s = TIRO.stato(a, d), st = TIRO.stimaFine(d, s.req, oggi());
  return `<div class="kpis"><div class="kpi"><b>${nf(s.fatte)}</b><span>ore fatte</span></div><div class="kpi"><b>${nf(window.TURNI.voci(d).reduce((n, v) => n + (v.st === 'p' ? window.TURNI.oreDi(v) : 0), 0))}</b><span>ore previste</span></div><div class="kpi"><b>${s.req ? nf(s.mancano) : '—'}</b><span>ore mancanti</span></div>
    <div class="kpi"><b>${st ? H(dIt(st.d)) : '—'}</b><span>${st ? 'fine stimata' : 'la stima della fine arriva dopo 5 giorni segnati'}</span></div></div>
    <div class="tibar" role="progressbar" aria-label="Ore" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(s.pc)}"><i style="width:${s.pc.toFixed(1)}%"></i></div>`;
}
function datiHtml(d) {
  return `<details class="tic" open><summary><b>Dati del tirocinio</b></summary><div class="row">
    <label class="small">Tipo di sede <select data-tp="sede">${SEDI.map(x => `<option value="${H(x)}"${x === (d.sede || '') ? ' selected' : ''}>${H(x || '—')}</option>`).join('')}</select></label>
    <label class="small">Tutor <input data-tp="tutor" value="${H(d.tutor || '')}" maxlength="80" placeholder="nome del tutor (facoltativo)"></label>
    <label class="small">Inizio <input type="date" data-tp="dal" value="${H(d.dal || '')}"></label>
    <label class="small">Fine <input type="date" data-tp="al" value="${H(d.al || '')}"></label>
    <label class="small">Ore per CFU <input type="number" data-tp="hpc" min="1" max="50" value="${H(d.hpc || 25)}" style="width:70px"></label>
    <label class="small">Si chiude come <select data-tp="esito"><option value="">Completato</option><option value="idoneita"${d.esito === 'idoneita' ? ' selected' : ''}>Idoneità</option></select></label>
    <label class="small"><input type="checkbox" data-tp="fatto"${d.fatto ? ' checked' : ''}> Finito</label></div></details>`;
}
// allegati del giorno scelto (solo sul computer), sotto il turno (web/turniui.js)
function allegatiHtml(giorni) {
  if (giorni.length !== 1 || !computer() || !ID) return '';
  return `<div class="small">${H(T('Allegati'))}: ${allegati.filter(x => x.giorno === giorni[0]).map(x => `<span class="tag">${H(x.nome.replace(/^\d{4}-\d{2}-\d{2}_/, ''))} <button type="button" class="nsob-x" data-tatogli="${H(x.nome)}" aria-label="Togli ${H(x.nome)}">✕</button></span>`).join(' ')}
      <label class="btn">Aggiungi un allegato <input type="file" data-tafile hidden accept="image/*,.pdf,.txt,.md,.doc,.docx,.odt,.rtf"></label> <span class="mut">Restano solo su questo computer.</span></div>`;
}
// parti del tirocinio (reparti o sedi): nome, CFU e stato con lo stesso pezzo dei moduli
function partiHtml(d) {
  const P = d.parti || [], ore = id => (d.ore || []).filter(o => o.parte === id).reduce((s, o) => s + (+o.h || 0), 0);
  return `<details class="tic"${P.length ? ' open' : ''}><summary><b>Parti (reparti o sedi)</b> <span class="small mut">${P.length ? P.length + ' parti' : 'facoltative'}</span></summary>
    ${P.map((p, i) => `<div class="row tpparte" data-tpi="${i}"><input data-tpn value="${H(p.n)}" placeholder="Nome della parte" aria-label="Nome della parte">${SM ? SM.menuCfu(p.cfu, 'data-tpc', 'CFU della parte') + SM.menuStato(SM.statoModulo(p), 'data-tps', 'Stato della parte') : ''}<span class="small mut">${nf(ore(p.id))} ore</span><button type="button" class="nsob-x" data-tpdel aria-label="Togli la parte">✕</button></div>`).join('')}
    <button type="button" class="btn" data-tpadd>+ Aggiungi una parte</button>
    ${SM && SM.avvisoSomma({ cfu: (att() || {}).cfu, moduli: P }) ? `<p class="small nsob-avv" role="status">${H(SM.avvisoSomma({ cfu: (att() || {}).cfu, moduli: P }))}</p>` : ''}</details>`;
}
const immagine = x => /\.(jpe?g|png|webp)$/i.test(x.nome);
// dopo un turno cambiato: solo i numeri in alto e le ore delle parti
function sopra() { const a = att(), d = a && dati(); if (!a || !$('tpRiep')) return; intestazione(a, d); $('tpRiep').innerHTML = riepilogo(a, d); $('tpPartiB').innerHTML = partiHtml(d); }
// #tirocinio senza codice: tutte le attività che si contano a ore, insieme
function tutte(pan) {
  const L = LAB.attivita(); $('tpT').textContent = T('Ore e turni'); $('tpSub').textContent = T('Tirocinio, attività, formazione, lavoro, servizio civile: tutto quello che si conta a ore.');
  pan.innerHTML = `${L.length ? '<div id="tpTurni"></div>' : ''}<div class="tic"><b>${H(T('Le attività'))}</b>${L.length ? `<ul class="tu-at">${L.map(a => `<li><a href="${href(a.id)}" translate="no">${H(a.n)}</a> <span class="small mut">${H(TIRO.stato(a, LAB.attDati(a.id, a)).testo)}</span></li>`).join('')}</ul>` : ''}
    <form class="row" data-tpnuova><label class="small">${H(T('Un\'altra cosa che si conta a ore'))} <input name="n" maxlength="120" required placeholder="${H(T('per esempio: lavoro del fine settimana'))}"></label><button type="submit" class="btn">${H(T('Aggiungi'))}</button><span class="small" role="status"></span></form></div>`;
  if (L.length) window.TURNIUI.monta($('tpTurni'), { id: '' });
}
document.addEventListener('submit', async e => {
  const f = e.target.closest && e.target.closest('[data-tpnuova]'); if (!f) return; e.preventDefault(); const n = f.elements.n.value.trim(); if (!n) return;
  if (window.DATI && !window.DATI.fermo()) { try { await window.DATI.nuovo({ n, tipo: 'attivita' }); } catch (er) { f.querySelector('[role=status]').textContent = T(er.message); return; } } else { TIR.data.extra = (TIR.data.extra || []).concat([{ id: TIRO.nuovoId(), n: n.slice(0, 120), cfu: 0, anno: 0 }]); TIR.save(); }
  render();
});
function render() {
  const pan = $('tpPan'); if (!pan) return; if (!ID) return tutte(pan);
  const a = att();
  if (!a) { $('tpT').textContent = T('Tirocinio'); $('tpSub').textContent = ''; pan.innerHTML = '<p class="small mut">Tirocinio non trovato. <a href="#dafare">Torna agli esami</a></p><div id="tpVoce"></div>'; if (ID && window.DATI && window.DATI.storia()) window.DATI.disegna($('tpVoce'), ID); return; }
  const d = dati(); intestazione(a, d);
  pan.innerHTML = `<div id="tpRiep">${riepilogo(a, d)}</div><p class="small w" role="note"><b>Privacy:</b> non scrivere nomi o dati dei pazienti e non fotografarli.</p><div id="tpTurni"></div>
    <div id="tpPartiB">${partiHtml(d)}</div>${datiHtml(d)}<details class="tic" id="tpVoceB"${voceAperta ? ' open' : ''}><summary><b>Nome, CFU, tipo e cartella</b></summary><div id="tpVoce"></div></details>${allegati.some(immagine) ? `<div class="row"><button type="button" class="btn" data-tpcond="1">${H(T('Condividi con le immagini allegate'))}</button></div>` : ''}`;
  window.TURNIUI.monta($('tpTurni'), { id: ID, sotto: allegatiHtml, cambiato: sopra });
  if (window.DATI) window.DATI.disegna($('tpVoce'), ID);
}
let voceAperta = false;
document.addEventListener('toggle', e => { if (e.target.id === 'tpVoceB') voceAperta = e.target.open; }, true);
window.addEventListener('profilo', () => setTimeout(() => { const v = $('v-tirocinio'); if (v && !v.hidden && ID) { const a = att(); if (a) intestazione(a, dati()); else render(); } if ($('v-dafare') && !$('v-dafare').hidden) elenco(); }, 0));
async function caricaAllegati() {
  allegati = [];
  if (!computer() || !ID) return;
  try { allegati = (await window.NS.api('tirocinio/allegati', { id: ID })).allegati || []; } catch (e) { allegati = []; }
}
async function mostra() {
  const h = decodeURIComponent(location.hash.slice(1)), id = h.split('/')[1] || '';
  if (id !== ID) { ID = id; allegati = []; }
  render(); await caricaAllegati(); if (ID === id && allegati.length) render();
}
LAB.show_tirocinio = mostra;

/* ---------- azioni ---------- */
const box = () => $('tpPan');
document.addEventListener('change', e => {
  const t = e.target; if (!box() || !box().contains(t)) return;
  const d = dati();
  if (t.dataset.tp) {
    const k = t.dataset.tp;
    if (k === 'fatto') d.fatto = t.checked;
    else if (k === 'hpc') { const v = Math.round(+t.value); if (v >= 1 && v <= 50) d.hpc = v; }
    else if (k === 'esito') { if (t.value) d.esito = t.value; else delete d.esito; }
    else if (k === 'dal' || k === 'al') { if (/^\d{4}-\d{2}-\d{2}$/.test(t.value)) d[k] = t.value; else delete d[k]; }
    else d[k] = t.value.trim().slice(0, 80);
    salva(); render(); return;
  }
  const r = t.closest('[data-tpi]');
  if (r) {
    const P = d.parti = d.parti || [], i = +r.dataset.tpi;
    if (t.matches('[data-tpn]')) P[i].n = t.value.trim().slice(0, 80);
    if (t.matches('[data-tpc]') && t.value !== '__altro') P[i].cfu = window.CFU.leggi(t.value) || 0;
    if (t.matches('[data-tps]')) { const n = SM.cambiaModulo(P[i], t.value, SM.conferma); if (n) P[i] = n; }
    salva(); render(); return;
  }
  if (t.matches('[data-tafile]') && t.files && t.files[0]) allega(t.files[0]);
});
function leggiFile(f) { return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = () => no(r.error); r.readAsDataURL(f); }); }
async function allega(f) {
  const msg = box().querySelector('[data-tgmsg]');
  try { const data = await leggiFile(f); await window.NS.api('tirocinio/allega', { id: ID, giorno: window.TURNIUI.stato.scelti[0], name: f.name, data }); await caricaAllegati(); render(); }
  catch (er) { if (msg) msg.textContent = (er && er.message) || String(er); }
}
document.addEventListener('click', async e => {
  const t = e.target; if (!box() || !box().contains(t)) return;
  const d = dati();
  const ta = t.closest('[data-tatogli]');
  if (ta) { if (!confirm(T('Togliere questo allegato dal computer?'))) return; try { await window.NS.api('tirocinio/togli', { id: ID, nome: ta.dataset.tatogli }); } catch (er) { /* resta nell'elenco */ } await caricaAllegati(); render(); return; }
  if (t.closest('[data-tpadd]')) {
    const P = d.parti = d.parti || [], c = SM ? SM.cfuMancanti({ cfu: (att() || {}).cfu, moduli: P.concat([{}]) }, P.length) : null;
    P.push({ id: 'p' + Math.random().toString(36).slice(2, 8), n: '', cfu: c || 0 }); salva(); render();
    const i = box().querySelectorAll('[data-tpn]'); if (i.length) i[i.length - 1].focus(); return;
  }
  const del = t.closest('[data-tpdel]');
  if (del) {
    const i = +del.closest('[data-tpi]').dataset.tpi, p = d.parti[i], n = (d.ore || []).filter(o => o.parte === p.id).length;
    if (n && !confirm(T('Togliere la parte? Le ore restano, senza parte.'))) return;
    for (const o of d.ore || []) if (o.parte === p.id) delete o.parte;
    d.parti.splice(i, 1); salva(); render(); return;
  }
  if (t.closest('[data-tpcond]')) {   // le immagini si leggono solo adesso, e nella finestra partono spente
    const im = []; for (const x of allegati.filter(immagine)) { try { const r = await window.NS.api('tirocinio/allegato', { id: ID, nome: x.nome }); im.push({ img: `data:${r.mime};base64,${r.b64}`, t: x.nome }); } catch (er) { /* un allegato che non si legge non ferma gli altri */ } }
    window.CONDIVIDI.apri('ti:' + ID, '', im);
  }
});
window.addEventListener('hashchange', () => { if (/^#?dafare/.test(location.hash.slice(1)) || location.hash === '#dafare') elenco(); });
TIR.on(() => { elenco(); if (!$('v-tirocinio').hidden) render(); });
elenco();
window.TIROPAG = { render, elenco, mostra };
})();
