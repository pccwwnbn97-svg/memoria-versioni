/* Pagina del tirocinio (#tirocinio/<codice>): il tirocinio come voce del percorso, con le sue ore.
   - Conta come un esame (CFU, anno, stato, «80 di 150 ore», icona sua in Esami), ma senza appelli, argomenti,
     flashcard, ripassi, padronanza o media: finisce come «Completato» o come idoneità.
   - Dati: tipo di sede, tutor, inizio e fine, ore per CFU (25 di partenza), ore fatte e mancanti; la stima della fine
     compare solo con almeno 5 giorni segnati.
   - Calendario del mese: un giorno si apre con un clic (ore totali, oppure inizio, fine e pausa; cosa hai fatto; parte;
     allegati); con «Più giorni» si segnano insieme.
   - Parti (reparti o sedi) con lo stesso pezzo dei moduli (web/statomoduli.js); le ore di un giorno vanno a una parte sola.
   - Allegati in private/tirocinio/<codice>/ sul computer (server/setup.js), mai nella repo né sul telefono.
   - Planner: i giorni di tirocinio tolgono tempo allo studio come un impegno «Studio meno», con anteprima e senza doppioni.
   - Diario in PDF con la stampa del browser; gli allegati solo se li scegli.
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
const GG = ['L', 'M', 'M', 'G', 'V', 'S', 'D'];
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const ICONA = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="7" width="16" height="13" rx="2"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M12 11v5M9.5 13.5h5"/></svg>';

let ID = '', mese = '', scelti = [], piu = false, allegati = [], anteprima = null;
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
  return `<div class="kpis"><div class="kpi"><b>${nf(s.fatte)}</b><span>ore fatte</span></div><div class="kpi"><b>${s.req ? nf(s.mancano) : '—'}</b><span>ore mancanti</span></div>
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
// calendario del mese: le ore di ogni giorno; clic per aprire il giorno, «Più giorni» per sceglierne tanti
function calendario(d) {
  const [y, m] = mese.split('-').map(Number), primo = new Date(y, m - 1, 1), n = new Date(y, m, 0).getDate(), vuoti = (primo.getDay() + 6) % 7;
  const ore = {}; for (const o of d.ore || []) ore[o.d] = (ore[o.d] || 0) + (+o.h || 0);
  let h = '';
  for (let i = 0; i < vuoti; i++) h += '<span></span>';
  for (let g = 1; g <= n; g++) {
    const x = `${y}-${String(m).padStart(2, '0')}-${String(g).padStart(2, '0')}`, sel = scelti.includes(x);
    h += `<button type="button" class="cell${ore[x] ? ' s' : ''}" data-tg="${x}" aria-pressed="${sel}" style="min-height:52px;${sel ? 'outline:2px solid var(--acc,#3d6fe0);' : ''}${ore[x] ? '--c:var(--acc,#3d6fe0)' : ''}" aria-label="${g} ${MESI[m - 1]}${ore[x] ? ', ' + nf(ore[x]) + ' ore' : ''}"><span class="num">${g}</span>${ore[x] ? `<span class="lab">${nf(ore[x])} h</span>` : ''}</button>`;
  }
  return `<div class="tic"><div class="nav"><button type="button" class="btn" data-tm="-1" aria-label="Mese prima">‹</button><h2>${MESI[m - 1]} ${y}</h2><button type="button" class="btn" data-tm="1" aria-label="Mese dopo">›</button></div>
    <label class="small"><input type="checkbox" data-tpiu${piu ? ' checked' : ''}> Più giorni: scegli i giorni e segnali insieme</label>
    <div class="wk">${GG.map(x => `<span>${x}</span>`).join('')}</div><div class="grid">${h}</div>${scelti.length ? giorno(d) : ''}</div>`;
}
// un giorno (o più giorni scelti): ore totali oppure inizio, fine e pausa; cosa hai fatto; parte; allegati
function giorno(d) {
  const uno = scelti.length === 1, o = uno ? (d.ore || []).find(x => x.d === scelti[0]) || {} : {};
  const parti = d.parti || [];
  const alleg = uno && computer() ? allegati.filter(x => x.giorno === scelti[0]) : [];
  return `<div class="tic" id="tpGiorno"><div class="row"><b>${uno ? H(dIt(scelti[0])) : scelti.length + ' giorni scelti'}</b><span class="sp"></span><button type="button" class="btn" data-tchiudi aria-label="Chiudi">✕</button></div>
    <div class="row"><label class="small">Ore <input type="number" data-tgh min="0.5" max="24" step="0.5" value="${H(o.h || '')}" style="width:80px"></label>
      <span class="small mut">oppure</span>
      <label class="small">Inizio <input type="time" data-tgi value="${H(o.inizio || '')}"></label><label class="small">Fine <input type="time" data-tgf value="${H(o.fine || '')}"></label>
      <label class="small">Pausa (minuti) <input type="number" data-tgp min="0" max="300" step="5" value="${H(o.pausa || '')}" style="width:70px"></label></div>
    ${parti.length ? `<label class="small">Parte <select data-tgparte><option value="">—</option>${parti.map(p => `<option value="${H(p.id)}"${p.id === o.parte ? ' selected' : ''}>${H(p.n)}</option>`).join('')}</select></label>` : ''}
    <label class="small blk">Cosa hai fatto <textarea data-tgn rows="2" maxlength="600" placeholder="per esempio: osservazione in ambulatorio, preparazione dei campioni">${H(o.nota || '')}</textarea></label>
    <p class="small w" role="note">Non scrivere nomi o dati dei pazienti e non fotografarli.</p>
    ${uno && computer() ? `<div class="small">Allegati: ${alleg.map(x => `<span class="tag">${H(x.nome.replace(/^\d{4}-\d{2}-\d{2}_/, ''))} <button type="button" class="nsob-x" data-tatogli="${H(x.nome)}" aria-label="Togli ${H(x.nome)}">✕</button></span>`).join(' ') || '<span class="mut">nessuno</span>'}
      <label class="btn">Aggiungi un allegato <input type="file" data-tafile hidden accept="image/*,.pdf,.txt,.md,.doc,.docx,.odt,.rtf"></label> <span class="mut">Restano solo su questo computer.</span></div>` : ''}
    <div class="row"><button type="button" class="btn pri" data-tgsalva>${uno ? 'Salva il giorno' : 'Segna i giorni scelti'}</button>${uno && o.d ? '<button type="button" class="btn" data-tgtogli>Togli il giorno</button>' : ''}<span class="small" data-tgmsg role="status"></span></div></div>`;
}
// parti del tirocinio (reparti o sedi): nome, CFU e stato con lo stesso pezzo dei moduli
function partiHtml(d) {
  const P = d.parti || [], ore = id => (d.ore || []).filter(o => o.parte === id).reduce((s, o) => s + (+o.h || 0), 0);
  return `<details class="tic"${P.length ? ' open' : ''}><summary><b>Parti (reparti o sedi)</b> <span class="small mut">${P.length ? P.length + ' parti' : 'facoltative'}</span></summary>
    ${P.map((p, i) => `<div class="row nsob-modr" data-tpi="${i}"><input data-tpn value="${H(p.n)}" placeholder="Nome della parte" aria-label="Nome della parte">${SM ? SM.menuCfu(p.cfu, 'data-tpc', 'CFU della parte') + SM.menuStato(SM.statoModulo(p), 'data-tps', 'Stato della parte') : ''}<span class="small mut">${nf(ore(p.id))} ore</span><button type="button" class="nsob-x" data-tpdel aria-label="Togli la parte">✕</button></div>`).join('')}
    <button type="button" class="btn" data-tpadd>+ Aggiungi una parte</button>
    ${SM && SM.avvisoSomma({ cfu: (att() || {}).cfu, moduli: P }) ? `<p class="small nsob-avv" role="status">${H(SM.avvisoSomma({ cfu: (att() || {}).cfu, moduli: P }))}</p>` : ''}</details>`;
}
// nel Planner: giorni della settimana e ore al giorno → impegni «Studio meno», con anteprima
function pianoHtml(d) {
  const p = d.piano || { dal: d.dal || '', al: d.al || '', giorni: [1, 2, 3, 4, 5], ore: 6 }, attivo = PI && (PI.st.eventi || []).some(e => String(e.uid || '').startsWith('tir-' + ID + '-'));
  return `<details class="tic"><summary><b>Nel Planner</b> <span class="small mut">${attivo ? 'i giorni di tirocinio tolgono tempo allo studio' : 'non ancora'}</span></summary>
    <p class="small mut">I giorni di tirocinio tolgono tempo allo studio come un impegno «Studio meno». Prima di cambiare il piano vedi l'anteprima.</p>
    <div class="row"><label class="small">Dal <input type="date" data-tpp="dal" value="${H(p.dal)}"></label><label class="small">Al <input type="date" data-tpp="al" value="${H(p.al)}"></label>
      <label class="small">Ore al giorno <input type="number" data-tpp="ore" min="1" max="10" step="0.5" value="${H(p.ore)}" style="width:70px"></label></div>
    <div class="row small">${GG.map((g, i) => `<label><input type="checkbox" data-tpg="${i + 1}"${(p.giorni || []).includes(i + 1) ? ' checked' : ''}> ${g}</label>`).join('')}</div>
    <div class="row"><button type="button" class="btn" data-tpprova>${attivo ? 'Aggiorna nel Planner' : 'Metti nel Planner'}</button>${attivo ? '<button type="button" class="btn" data-tptogli>Togli dal Planner</button>' : ''}<span class="small" data-tppmsg role="status"></span></div>
    <div id="tpAnt"></div></details>`;
}
function stampaHtml() {
  return `<details class="tic"><summary><b>Diario in PDF</b></summary><p class="small mut">Si apre la stampa: scegli «Salva come PDF».</p>
    <div class="row">${computer() ? '<label class="small"><input type="checkbox" data-tpalleg> Con gli allegati (solo le immagini)</label>' : ''}<button type="button" class="btn" data-tpstampa>Esporta il diario</button></div></details>`;
}
function render() {
  const a = att(), pan = $('tpPan'); if (!pan) return;
  if (!a) { $('tpT').textContent = T('Tirocinio'); $('tpSub').textContent = ''; pan.innerHTML = '<p class="small mut">Tirocinio non trovato. <a href="#dafare">Torna agli esami</a></p>'; return; }
  const d = dati(); intestazione(a, d);
  pan.innerHTML = `<p class="small w" role="note"><b>Privacy:</b> non scrivere nomi o dati dei pazienti e non fotografarli.</p>
    ${riepilogo(a, d)}${datiHtml(d)}${calendario(d)}${partiHtml(d)}${PI && window.EVENTI ? pianoHtml(d) : ''}${stampaHtml()}`;
}
async function caricaAllegati() {
  allegati = [];
  if (!computer() || !ID) return;
  try { allegati = (await window.NS.api('tirocinio/allegati', { id: ID })).allegati || []; } catch (e) { allegati = []; }
}
async function mostra() {
  const h = decodeURIComponent(location.hash.slice(1)), id = h.split('/')[1] || '';
  if (id !== ID) { ID = id; scelti = []; piu = false; anteprima = null; }
  if (!mese) mese = oggi().slice(0, 7);
  render(); await caricaAllegati(); if (ID === id) render();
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
  if (t.dataset.tpiu != null) { piu = t.checked; if (!piu) scelti = scelti.slice(-1); render(); return; }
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
  try { const data = await leggiFile(f); await window.NS.api('tirocinio/allega', { id: ID, giorno: scelti[0], name: f.name, data }); await caricaAllegati(); render(); }
  catch (er) { if (msg) msg.textContent = (er && er.message) || String(er); }
}
document.addEventListener('click', async e => {
  const t = e.target; if (!box() || !box().contains(t)) return;
  const d = dati();
  const g = t.closest('[data-tg]');
  if (g) { const x = g.dataset.tg; scelti = piu ? (scelti.includes(x) ? scelti.filter(y => y !== x) : scelti.concat([x]).sort()) : (scelti[0] === x && scelti.length === 1 ? [] : [x]); render(); const p = $('tpGiorno'); if (p && p.scrollIntoView) p.scrollIntoView({ block: 'nearest' }); return; }
  const m = t.closest('[data-tm]');
  if (m) { const [y, mm] = mese.split('-').map(Number), x = new Date(y, mm - 1 + +m.dataset.tm, 1); mese = x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0'); render(); return; }
  if (t.closest('[data-tchiudi]')) { scelti = []; render(); return; }
  if (t.closest('[data-tgsalva]')) {
    const P = $('tpGiorno'), v = s => P.querySelector(s), msg = v('[data-tgmsg]');
    const ini = v('[data-tgi]').value, fin = v('[data-tgf]').value, pa = +v('[data-tgp]').value || 0;
    const h = ini || fin ? TIRO.oreDa(ini, fin, pa) : +v('[data-tgh]').value;
    if (!(h > 0 && h <= 24)) { msg.textContent = ini || fin ? 'Inizio, fine e pausa non tornano.' : 'Scrivi le ore (da 0,5 a 24) oppure inizio e fine.'; return; }
    const parte = v('[data-tgparte]') ? v('[data-tgparte]').value : '';
    const o = Object.assign({ h, nota: v('[data-tgn]').value.trim().slice(0, 600) }, ini && fin ? { inizio: ini, fine: fin, pausa: pa } : {}, parte ? { parte } : {});
    d.ore = (d.ore || []).filter(x => !scelti.includes(x.d)).concat(scelti.map(x => Object.assign({ d: x }, o))).sort((p, q) => String(p.d).localeCompare(String(q.d)));
    salva(); if (!piu) scelti = []; render(); return;
  }
  if (t.closest('[data-tgtogli]')) { if (!confirm(T('Togliere le ore di questo giorno?'))) return; d.ore = (d.ore || []).filter(x => !scelti.includes(x.d)); scelti = []; salva(); render(); return; }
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
  if (t.closest('[data-tpprova]')) { provaPiano(d); return; }
  if (t.closest('[data-tptogli]')) { cambiaPiano(null); return; }
  if (t.closest('[data-tpstampa]')) { stampa(d, !!(box().querySelector('[data-tpalleg]') || {}).checked); }
});
function leggiPiano() {
  const v = s => box().querySelector(s);
  return { dal: v('[data-tpp="dal"]').value, al: v('[data-tpp="al"]').value, ore: +v('[data-tpp="ore"]').value || 0, giorni: [...box().querySelectorAll('[data-tpg]:checked')].map(x => +x.dataset.tpg) };
}
function provaPiano(d) {
  const p = leggiPiano(), msg = box().querySelector('[data-tppmsg]');
  if (!TIRO.impegni(att(), p).length) { msg.textContent = 'Scegli le date (dal, al), almeno un giorno e le ore.'; return; }
  d.piano = p; salva(); cambiaPiano(p);
}
// come per gli impegni (web/impegni.js): se il piano cambia, prima l'anteprima
function cambiaPiano(p) {
  const a = att(), prova = st => { st.eventi = window.EVENTI.pulisci(TIRO.conImpegni(st.eventi || [], a, p)); };
  const fatto = () => { render(); const m = box().querySelector('[data-tppmsg]'); if (m) m.textContent = p ? 'Fatto: il Planner tiene conto dei giorni di tirocinio.' : 'Tolto dal Planner.'; };
  let r = null; try { r = PI.anteprima(prova); } catch (e) { r = null; }
  const tocca = r && JSON.stringify(r.prima.sess) !== JSON.stringify(r.dopo.sess);
  const OR = window.ORGANIZZA;
  if (tocca && OR && OR.anteprima) OR.anteprima($('tpAnt'), p ? 'Giorni di tirocinio nel Planner' : 'Tirocinio tolto dal Planner', prova, fatto);
  else { PI.applica(prova); fatto(); }
}
async function stampa(d, conAllegati) {
  const a = att(), s = TIRO.stato(a, d), P = Object.fromEntries((d.parti || []).map(p => [p.id, p.n]));
  let img = '';
  if (conAllegati && computer()) {
    for (const x of allegati.filter(x => /\.(jpe?g|png|webp)$/i.test(x.nome))) {
      try { const r = await window.NS.api('tirocinio/allegato', { id: ID, nome: x.nome }); img += `<figure><img src="data:${H(r.mime)};base64,${r.b64}" alt="" style="max-width:100%"><figcaption class="small">${H(x.nome)}</figcaption></figure>`; } catch (e) { /* allegato non letto: si salta */ }
    }
  }
  const el = document.createElement('div'); el.id = 'tpStampa'; el.className = 'tpstampa';
  el.innerHTML = `<h1>${H(a.n)}</h1><p>${a.cfu ? H(window.CFU.mostra(a.cfu)) + ' CFU · ' : ''}${H(s.testo)}${d.sede ? ' · ' + H(d.sede) : ''}${d.tutor ? ' · Tutor: ' + H(d.tutor) : ''}${d.dal ? ' · dal ' + H(dIt(d.dal)) : ''}${d.al ? ' al ' + H(dIt(d.al)) : ''}</p>
    <table><thead><tr><th>Giorno</th><th>Ore</th><th>Parte</th><th>Cosa ho fatto</th></tr></thead><tbody>${(d.ore || []).map(o => `<tr><td>${H(dIt(o.d))}</td><td>${nf(o.h)}${o.inizio ? ` (${H(o.inizio)}–${H(o.fine)})` : ''}</td><td>${H(P[o.parte] || '')}</td><td>${H(o.nota || '')}</td></tr>`).join('')}</tbody></table>${img}`;
  const st = document.createElement('style'); st.textContent = '@media print{body>*:not(#tpStampa){display:none!important}#tpStampa{display:block!important}#tpStampa table{width:100%;border-collapse:collapse}#tpStampa td,#tpStampa th{border:1px solid #999;padding:4px;text-align:left;vertical-align:top}}@media screen{#tpStampa{display:none}}';
  el.appendChild(st); document.body.appendChild(el);
  const via = () => { el.remove(); window.removeEventListener('afterprint', via); };
  window.addEventListener('afterprint', via);
  try { window.print(); } catch (e) { /* stampa non disponibile */ }
  setTimeout(via, 60000);
}

window.addEventListener('hashchange', () => { if (/^#?dafare/.test(location.hash.slice(1)) || location.hash === '#dafare') elenco(); });
TIR.on(() => { elenco(); if (!$('v-tirocinio').hidden) render(); });
elenco();
window.TIROPAG = { render, elenco, mostra };
})();
