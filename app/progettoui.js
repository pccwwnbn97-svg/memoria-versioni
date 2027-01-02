/* Schede del progetto di ricerca (PLAN-6, punto 7), dentro la pagina comune (web/esame.js):
   Panoramica (stato e luogo), Domande e prove, Articoli e dati, Dubbi e risultati negativi, Persone e scadenze.
   Pubblicazioni e Diario stanno in web/modi/dottorato.js (qui i commenti dei revisori). Niente IA in queste schede.
   I dati stanno nel progetto (web/progettodati.js): copia dei dati e telefono. I file dei dati restano dove sono. */
(function () {
const PI = window.PIANO, PR = window.PROGETTO, PL = window.PAGINA_LAVORO, LV = window.LAVORI;
if (!PI || !PR || !PL || !LV) return;
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
const itD = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '') ? d.split('-').reverse().join('/') : '';
const uid = () => Date.now().toString(36).slice(-6) + Math.random().toString(36).slice(2, 6);
const dati = id => PR.pulisci(PI.lavori.dati(id));
const salva = (id, f) => { const d = dati(id); f(d); PI.lavori.salvaDati(id, PR.pulisci(d)); PL.render(); };
const sel = (name, M, v) => `<select name="${name}">${Object.entries(M).map(([k, n]) => `<option value="${k}"${k === v ? ' selected' : ''}>${H(T(n))}</option>`).join('')}</select>`;
let desk = null;
(async () => { try { desk = window.claude && window.claude.use ? await window.claude.use('desktop') : null; } catch (e) { desk = null; } })();

/* ---------- Panoramica: stato e luogo (e «Da sistemare» del passaggio dal Dottorato di prima) ---------- */
function panoramica(v) {
  const L = PI.lavori.di(v.id) || {}, d = dati(v.id), dopo = window.DOTTORATO && window.DOTTORATO.daSistemare ? window.DOTTORATO.daSistemare(v) : '';
  return `<div class="excard" style="grid-column:1/-1"><form class="row small" data-pjstato="${H(v.id)}"><label>${H(T('Stato'))} ${sel('s', PR.STATI, L.stato || 'attivo')}</label>
    <label>${H(T('Dove lavori'))} ${sel('l', Object.assign({ '': '—' }, PR.LUOGHI), d.luogo || '')}</label><button class="btn sm" type="submit">${H(T('Salva'))}</button></form></div>` + dopo + (window.DIFESA ? `<div style="grid-column:1/-1">${window.DIFESA.html(v.id)}</div>` : '');
}

/* ---------- Domande e prove ---------- */
function domande(pan, id) {
  const X = Object.entries(dati(id).domande).sort((a, b) => String(b[1].d).localeCompare(String(a[1].d)));
  pan.innerHTML = `<p class="small mut">${H(T('Una domanda alla volta: che cosa ti aspetti, che cosa hai fatto, che cosa hai trovato e che cosa cambia. Anche un risultato negativo è un risultato: resta e si ritrova.'))}</p>
    <form class="card" data-pjdom="${H(id)}"><label class="small">${H(T('Domanda'))}<input name="domanda" required maxlength="500"></label>
      <label class="small">${H(T('Che cosa ti aspetti'))}<textarea name="attesa" rows="2" maxlength="2000"></textarea></label>
      <label class="small">${H(T('Che cosa hai fatto'))}<textarea name="fatto" rows="2" maxlength="4000"></textarea></label>
      <label class="small">${H(T('Che cosa hai trovato'))}<textarea name="trovato" rows="2" maxlength="4000"></textarea></label>
      <label class="small">${H(T('Che cosa cambia'))}<textarea name="cambia" rows="2" maxlength="2000"></textarea></label>
      <div class="row"><label class="small">${H(T('Esito'))} ${sel('esito', PR.ESITI, 'in_corso')}</label><button class="btn pri" type="submit">${H(T('Salva la domanda'))}</button></div></form>
    ${X.length ? `<ul class="lvlist pjdom">${X.map(([k, x]) => `<li${x.esito === 'negativo' ? ' class="neg"' : ''}><b>${H(x.domanda)}</b> <span class="chip">${H(T(PR.ESITI[x.esito]))}</span> <span class="small mut">${H(itD(x.d))}</span>
      ${[['Atteso', x.attesa], ['Fatto', x.fatto], ['Trovato', x.trovato], ['Cosa cambia', x.cambia]].filter(r => r[1]).map(([n, t]) => `<div class="small"><b>${H(T(n))}</b>: <span style="white-space:pre-line">${H(t)}</span></div>`).join('')}
      <form class="row small" data-pjesito="${H(id)}:${H(k)}"><label>${H(T('Esito'))} ${sel('esito', PR.ESITI, x.esito)}</label><button class="btn sm" type="submit">${H(T('Cambia'))}</button><button type="button" class="lnk" data-pjdel="${H(id)}:domande:${H(k)}">${H(T('Elimina'))}</button></form></li>`).join('')}</ul>` : `<p class="small mut">${H(T('Ancora nessuna domanda.'))}</p>`}`;
}

/* ---------- Articoli e dati ---------- */
function articoli(pan, id) {
  const d = dati(id), A = Object.entries(d.letture).sort((a, b) => (a[1].stato === 'letto') - (b[1].stato === 'letto') || String(b[1].d).localeCompare(String(a[1].d))), Dd = Object.entries(d.datiRicerca);
  pan.innerHTML = `<h3>${H(T('Da leggere'))}</h3>
    <form class="row" data-pjlet="${H(id)}"><input name="titolo" required maxlength="400" placeholder="${H(T('Titolo dell\'articolo'))}" aria-label="${H(T('Titolo dell\'articolo'))}" style="flex:2;min-width:180px">
      <input name="autori" maxlength="300" placeholder="${H(T('Autori'))}" aria-label="${H(T('Autori'))}" style="flex:1;min-width:120px"><input name="link" maxlength="600" placeholder="${H(T('Indirizzo o DOI (facoltativo)'))}" aria-label="${H(T('Indirizzo o DOI (facoltativo)'))}" style="flex:1;min-width:140px"><button class="btn pri" type="submit">${H(T('Aggiungi'))}</button></form>
    ${A.length ? `<ul class="lvlist">${A.map(([k, x]) => `<li><label class="small"><input type="checkbox" data-pjletto="${H(id)}:${H(k)}"${x.stato === 'letto' ? ' checked' : ''}> ${H(T('Letto'))}</label> <b>${H(x.titolo)}</b>${x.autori ? ' · ' + H(x.autori) : ''}${x.link ? ` · <a href="${H(/^10\./.test(x.link) ? 'https://doi.org/' + x.link : x.link.replace(/^doi:/i, 'https://doi.org/'))}" target="_blank" rel="noopener">${H(T('apri'))}</a>` : ''}
      <button type="button" class="lnk small" data-pjdel="${H(id)}:letture:${H(k)}">${H(T('Elimina'))}</button></li>`).join('')}</ul>` : `<p class="small mut">${H(T('Nessun articolo in coda.'))}</p>`}
    ${window.BIBLIOUI ? `<details class="bidet"${A.some(([, x]) => x.fonte) ? ' open' : ''}><summary>${H(T('Bibliografia'))}</summary>${window.BIBLIOUI.pannello('pj:' + id)}</details>` : ''}
    <h3>${H(T('Dati'))}</h3>
    <p class="small mut">${H(T('Dove stanno i tuoi dati, quale versione e che cosa sapere. I file restano dove sono: qui c\'è solo il percorso.'))}</p>
    <form class="card" data-pjdati="${H(id)}"><div class="row"><input name="nome" required maxlength="200" placeholder="${H(T('Nome dei dati'))}" aria-label="${H(T('Nome dei dati'))}" style="flex:1;min-width:150px"><input name="versione" maxlength="60" placeholder="${H(T('Versione'))}" aria-label="${H(T('Versione'))}" style="width:110px"></div>
      <input name="dove" maxlength="1000" placeholder="${H(T('Dove stanno (cartella, server, indirizzo)'))}" aria-label="${H(T('Dove stanno (cartella, server, indirizzo)'))}"><textarea name="note" rows="2" maxlength="2000" placeholder="${H(T('Note'))}" aria-label="${H(T('Note'))}"></textarea>
      <div class="row"><button class="btn pri" type="submit">${H(T('Aggiungi'))}</button></div></form>
    ${Dd.length ? `<ul class="lvlist">${Dd.map(([k, x]) => `<li><b>${H(x.nome)}</b>${x.versione ? ' · v' + H(x.versione) : ''}${x.dove ? `<br><code class="small">${H(x.dove)}</code> ${/^\//.test(x.dove) || /^[A-Z]:\\/.test(x.dove) ? `<button type="button" class="lnk small" data-pjapri="${H(x.dove)}">${H(T('Apri la cartella'))}</button>` : ''}` : ''}${x.note ? `<div class="small" style="white-space:pre-line">${H(x.note)}</div>` : ''}
      <button type="button" class="lnk small" data-pjdel="${H(id)}:datiRicerca:${H(k)}">${H(T('Elimina'))}</button></li>`).join('')}</ul>` : ''}
    <p class="msg small" data-pjmsg="1" aria-live="polite"></p>`;
}

/* ---------- Dubbi e risultati negativi ---------- */
function dubbi(pan, id, q) {
  const d = dati(id), R = PR.cerca(d, q || '');
  pan.dataset.pjpan = id;
  pan.innerHTML = `<form class="row" data-pjdub="${H(id)}"><input name="testo" required maxlength="1000" placeholder="${H(T('Un dubbio da chiarire'))}" aria-label="${H(T('Un dubbio da chiarire'))}" style="flex:1;min-width:200px"><button class="btn pri" type="submit">${H(T('Aggiungi'))}</button></form>
    <label class="small">${H(T('Cerca nei risultati negativi, nelle domande e nei dubbi'))} <input type="search" data-pjcerca="${H(id)}" value="${H(q || '')}"></label>
    <p class="small mut">${q ? H(R.length) + ' ' + H(T('risultati')) : H(T('Senza ricerca: i risultati negativi e i dubbi ancora aperti.'))}</p>
    ${R.length ? `<ul class="lvlist">${R.map(r => `<li><span class="chip">${H(T(r.tipo === 'negativo' ? 'Risultato negativo' : r.tipo === 'dubbio' ? 'Dubbio' : 'Domanda'))}</span> <b>${H(r.testo)}</b> <span class="small mut">${H(itD(r.d))}</span>${r.dettaglio ? `<div class="small" style="white-space:pre-line">${H(r.dettaglio)}</div>` : ''}
      ${r.tipo === 'dubbio' ? `<form class="row small" data-pjris="${H(id)}:${H(r.k)}"><input name="risposta" maxlength="2000" placeholder="${H(T('Risposta'))}" aria-label="${H(T('Risposta'))}" style="flex:1"><button class="btn sm" type="submit">${H(T('Risolto'))}</button></form>` : ''}</li>`).join('')}</ul>` : ''}`;
}

/* ---------- Persone e scadenze ---------- */
function persone(pan, id) {
  const d = dati(id), P = Object.entries(d.persone), S = (PI.st.eventi || []).filter(e => e.tipo === 'scadenza' && e.lav === id && !e.fatto).sort((a, b) => a.d.localeCompare(b.d));
  pan.innerHTML = `<h3>${H(T('Scadenze'))}</h3>
    ${S.length ? `<ul class="lvlist">${S.slice(0, 20).map(e => `<li><b>${H(itD(e.d))}</b> ${H(e.titolo)}</li>`).join('')}</ul>` : `<p class="small mut">${H(T('Nessuna scadenza aperta per questo progetto.'))}</p>`}
    <p class="small"><a href="#cal">${H(T('Aggiungi una scadenza nel calendario'))}</a></p>
    <h3>${H(T('Persone'))}</h3>
    <form class="row" data-pjper="${H(id)}"><input name="nome" required maxlength="120" placeholder="${H(T('Nome'))}" aria-label="${H(T('Nome'))}" style="flex:1;min-width:140px"><input name="ruolo" maxlength="120" placeholder="${H(T('Ruolo (supervisore, collega…)'))}" aria-label="${H(T('Ruolo'))}" style="flex:1;min-width:140px"><input name="contatto" maxlength="200" placeholder="${H(T('Contatto'))}" aria-label="${H(T('Contatto'))}" style="flex:1;min-width:140px"><button class="btn pri" type="submit">${H(T('Aggiungi'))}</button></form>
    ${P.length ? `<ul class="lvlist">${P.map(([k, x]) => `<li><b>${H(x.nome)}</b>${x.ruolo ? ' · ' + H(x.ruolo) : ''}${x.contatto ? ' · <span class="small">' + H(x.contatto) + '</span>' : ''} <button type="button" class="lnk small" data-pjdel="${H(id)}:persone:${H(k)}">${H(T('Elimina'))}</button></li>`).join('')}</ul>` : ''}
    ${window.INCONTRI ? window.INCONTRI.html(id, 'supervisore') : ''}`;
}

/* ---------- commenti dei revisori (dentro Pubblicazioni) ---------- */
function revisori(id, k, p) {
  const R = Object.entries(p.revisori || {});
  const aperti = R.filter(([, r]) => r.stato === 'da_rispondere').length;
  return `<details${aperti ? ' open' : ''}><summary class="small">${H(T('Commenti dei revisori'))} (${R.length}${aperti ? ', ' + aperti + ' ' + H(T('da rispondere')) : ''})</summary>
    ${R.map(([rk, r]) => `<form class="card small" data-pjrev="${H(id)}:${H(k)}:${H(rk)}"><p><span class="chip">${H(T('Giro'))} ${r.giro}</span> <span style="white-space:pre-line">${H(r.testo)}</span></p>
      <label>${H(T('La tua risposta'))}<textarea name="risposta" rows="2" maxlength="3000">${H(r.risposta)}</textarea></label>
      <div class="row"><label>${H(T('Stato'))} ${sel('stato', PR.REVISORE, r.stato)}</label><button class="btn sm" type="submit">${H(T('Salva'))}</button></div></form>`).join('')}
    <form class="small" data-pjrevnuovo="${H(id)}:${H(k)}"><textarea name="testo" rows="2" required maxlength="3000" placeholder="${H(T('Incolla un commento dei revisori'))}" aria-label="${H(T('Commento dei revisori'))}"></textarea>
      <div class="row"><label>${H(T('Giro'))} <input type="number" name="giro" min="1" max="20" value="${Math.max(1, ...R.map(([, r]) => r.giro))}" style="width:70px"></label><button class="btn sm" type="submit">${H(T('Aggiungi il commento'))}</button></div></form></details>`;
}

PL.registra('progetto', '__panoramica', panoramica);
PL.registra('progetto', 'domande', domande);
PL.registra('progetto', 'articoli', articoli);
PL.registra('progetto', 'dubbi', dubbi);
PL.registra('progetto', 'persone', persone);

document.addEventListener('submit', e => {
  const f = e.target.closest && e.target.closest('[data-pjstato],[data-pjdom],[data-pjesito],[data-pjlet],[data-pjdati],[data-pjdub],[data-pjris],[data-pjper],[data-pjrev],[data-pjrevnuovo]'); if (!f) return;
  e.preventDefault();
  const ds = f.dataset, F = f.elements, v = n => (F[n] ? F[n].value : ''), oggi = PI.today();
  if (ds.pjstato) { PI.lavori.cambia(ds.pjstato, { stato: v('s') }); salva(ds.pjstato, d => { d.luogo = v('l'); }); return; }
  if (ds.pjdom) return salva(ds.pjdom, d => { d.domande[uid()] = { domanda: v('domanda'), attesa: v('attesa'), fatto: v('fatto'), trovato: v('trovato'), cambia: v('cambia'), esito: v('esito'), d: oggi }; });
  if (ds.pjesito) { const [id, k] = ds.pjesito.split(':'); return salva(id, d => { if (d.domande[k]) d.domande[k].esito = v('esito'); }); }
  if (ds.pjlet) return salva(ds.pjlet, d => { d.letture[uid()] = { titolo: v('titolo'), autori: v('autori'), link: v('link'), stato: 'da_leggere', d: oggi }; });
  if (ds.pjdati) return salva(ds.pjdati, d => { d.datiRicerca[uid()] = { nome: v('nome'), dove: v('dove'), versione: v('versione'), note: v('note'), d: oggi }; });
  if (ds.pjdub) return salva(ds.pjdub, d => { d.dubbi[uid()] = { testo: v('testo'), d: oggi }; });
  if (ds.pjris) { const [id, k] = ds.pjris.split(':'); return salva(id, d => { if (d.dubbi[k]) Object.assign(d.dubbi[k], { risposta: v('risposta'), risolto: true }); }); }
  if (ds.pjper) return salva(ds.pjper, d => { d.persone[uid()] = { nome: v('nome'), ruolo: v('ruolo'), contatto: v('contatto') }; });
  if (ds.pjrev) { const [id, k, rk] = ds.pjrev.split(':'); return salva(id, d => { const r = d.pubblicazioni && d.pubblicazioni[k] && d.pubblicazioni[k].revisori[rk]; if (r) Object.assign(r, { risposta: v('risposta'), stato: v('stato') }); }); }
  if (ds.pjrevnuovo) { const [id, k] = ds.pjrevnuovo.split(':'); return salva(id, d => { const p = d.pubblicazioni && d.pubblicazioni[k]; if (p) p.revisori[uid()] = { testo: v('testo'), stato: 'da_rispondere', giro: +v('giro') || 1 }; }); }
});
document.addEventListener('change', e => {
  const c = e.target.closest && e.target.closest('[data-pjletto]'); if (!c) return;
  const [id, k] = c.dataset.pjletto.split(':'); salva(id, d => { if (d.letture[k]) d.letture[k].stato = c.checked ? 'letto' : 'da_leggere'; });
});
document.addEventListener('input', e => {
  const q = e.target.closest && e.target.closest('[data-pjcerca]'); if (!q) return;
  const pan = q.closest('[data-pjpan]'), val = q.value, pos = q.selectionStart;
  dubbi(pan, q.dataset.pjcerca, val);
  const n = pan.querySelector('[data-pjcerca]'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (x) { /* ok */ } }
});
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-pjdel],[data-pjapri]'); if (!b) return;
  if (b.dataset.pjapri) {
    const m = document.querySelector('[data-pjmsg]');
    if (!desk || !desk.shell) { if (m) m.textContent = T('La cartella si apre dall\'app sul computer.'); return; }
    desk.shell.openPath(b.dataset.pjapri).then(() => {}, () => { if (m) m.textContent = T('Non riesco ad aprirla: controlla il percorso.'); });
    return;
  }
  const [id, campo, k] = b.dataset.pjdel.split(':');
  if (!window.confirm(T('Eliminare questa voce?'))) return;
  salva(id, d => { if (d[campo]) delete d[campo][k]; });
});
// Cerca (in alto): anche domande, risultati negativi e dubbi dei progetti
(window.CERCA_EXTRA = window.CERCA_EXTRA || []).push(ha => {
  const out = [];
  for (const v of PI.lavori.tutti('progetto')) {
    const d = dati(v.id);
    for (const x of Object.values(d.domande)) if (ha(x.domanda) || ha(x.trovato) || ha(x.fatto)) out.push({ tipo: x.esito === 'negativo' ? 'Risultato negativo' : 'Domanda', t: x.domanda + ' · ' + v.n, href: LV.href(v.id, x.esito === 'negativo' ? 'dubbi' : 'domande') });
    for (const x of Object.values(d.dubbi)) if (ha(x.testo) || ha(x.risposta)) out.push({ tipo: 'Dubbio', t: x.testo + ' · ' + v.n, href: LV.href(v.id, 'dubbi') });
  }
  return out;
});
window.PROGETTOUI = { panoramica, domande, articoli, dubbi, persone, revisori };
})();
