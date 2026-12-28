/* Esito di ogni tentativo d'esame e pagina «Storico» nel profilo.
   - Esiti: superato, non superato, ritirato, voto rifiutato, non presentato, in attesa.
   - Dopo la data di un appello il planner chiede «Com'è andata?» (una volta per appello); dopo un esito che non chiude l'esame
     propone l'appello successivo con Accetta / Modifica / Faccio io. «Superato» passa per la conferma di sempre (voto e data).
   - Storico: filtri per esame ed esito, file per il foglio di calcolo, pagina da stampare, «Nascondi i tentativi non superati».
   - I vecchi esami «Da ripetere» diventano un tentativo «non superato» (stessa data) e tornano «Da dare».
   I tentativi stanno nel piano (st.tentativi): { id, d, esito, voto?, nota?, ts }. */
(() => {
const PI = window.PIANO;
if (!PI) return;
const $ = i => document.getElementById(i);
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const E = PI.E;
const ESITI = {
  superato: 'Superato', non_superato: 'Non superato', ritirato: 'Mi sono ritirato/a', rifiutato: 'Voto rifiutato',
  non_presentato: 'Non mi sono presentato/a', attesa: 'In attesa del risultato',
};
// esiti dopo cui l'esame resta da dare
const RESTA = new Set(['non_superato', 'ritirato', 'rifiutato', 'non_presentato']);
// una frase rispettosa per ogni esito che non chiude l'esame
const PAROLE = {
  non_superato: 'Capita a tante persone: conta quello che hai già studiato.',
  ritirato: 'Ritirarsi è una scelta legittima: il lavoro fatto resta.',
  rifiutato: 'Hai scelto di puntare a un voto migliore.',
  non_presentato: 'Va bene così: si riparte dal prossimo appello.',
};
const lista = () => PI.st.tentativi || [];
// un esame superato esce dagli esami da dare (E) e passa tra i superati del profilo: lo storico li conosce tutti e due
const SUPERATI = () => ((window.NS_PROFILE || {}).superati || []).filter(f => f && f.k);
const sup = id => SUPERATI().find(f => f.k === id || (Array.isArray(f.keys) && f.keys.includes(id)));
const noto = id => !!(E[id] || sup(id));
const nome = id => E[id] ? E[id].n : (sup(id) || {}).n || id;
const votoDi = t => t.voto || (t.esito === 'superato' ? ((E[t.id] && E[t.id].votoMod) || (sup(t.id) || {}).voto || '') : '');
const di = id => lista().filter(t => t.id === id).sort((a, b) => a.d < b.d ? -1 : 1);
const prossimo = id => PI.appelliOf(id).find(a => a > PI.today()) || '';

/* ---------- «Com'è andata?» ---------- */
const SOSPESO = 'memoria-esito-sospeso';
function chiudiSospeso() {
  let p = null; try { p = JSON.parse(localStorage.getItem(SOSPESO) || 'null'); } catch (e) { p = null; }
  if (!p || !p.id) return;
  try { localStorage.removeItem(SOSPESO); } catch (e) {}
  const f = sup(p.id);
  if (f || PI.exStatus(p.id) === 'passed') registra(p.id, p.d, 'superato', f && f.voto ? { voto: f.voto } : {});
}
// esami con un appello passato senza esito registrato (non quelli già superati)
function daChiedere() {
  const t = PI.today(), o = [];
  for (const id of PI.PORDER) {
    const d = PI.dateOf(id); if (!d || d >= t || PI.exStatus(id) === 'passed') continue;
    if (lista().some(x => x.id === id && x.d === d && x.esito !== 'attesa')) continue;
    if (PI.st.rifiuti['esito:' + id + ':' + d]) continue;
    o.push({ id, d, attesa: lista().some(x => x.id === id && x.d === d && x.esito === 'attesa') });
  }
  return o;
}
function registra(id, d, esito, extra) {
  PI.applica(st => {
    st.tentativi = (st.tentativi || []).filter(x => !(x.id === id && x.d === d));
    st.tentativi.push(Object.assign({ id, d, esito, ts: Date.now() }, extra || {}));
  });
}
function renderChiedi() {
  const box = $('esitoBox'); if (!box) return;
  const L = daChiedere();
  if (!L.length) { box.hidden = true; box.innerHTML = ''; return; }
  const { id, d, attesa } = L[0];
  box.hidden = false;
  box.innerHTML = `<div class="sug"><p class="small"><b>Com'è andata?</b> <span>${H(E[id].n)}, appello del ${H(PI.shortD(d))}.</span>${attesa ? ' <span class="mut">Eri in attesa del risultato.</span>' : ''}</p>
    <div class="row esiti">${Object.entries(ESITI).filter(([k]) => !(attesa && k === 'attesa')).map(([k, v]) => `<button type="button" class="btn" data-esito="${k}">${H(v)}</button>`).join('')}</div>
    <div class="row"><button type="button" class="lnk" data-esito-dopo="1">Te lo dico dopo</button></div><div class="esdopo"></div></div>`;
  box.onclick = e => {
    if (e.target.closest('[data-esito-dopo]')) { PI.applica(st => { st.rifiuti['esito:' + id + ':' + d] = PI.today(); }); return; }
    const b = e.target.closest('[data-esito]'); if (!b) return;
    const k = b.dataset.esito;
    if (k === 'superato') {
      // stessa conferma di sempre (voto e data) nella riga dell'esame; l'esito si registra solo dopo la conferma
      // (la pagina si ricarica: al caricamento, se l'esame risulta superato, si registra con il suo voto)
      try { localStorage.setItem(SOSPESO, JSON.stringify({ id, d })); } catch (er) {}
      const s = document.querySelector(`#exams select[data-f="status"][data-id="${id}"]`);
      if (s) { s.value = 'passed'; s.dispatchEvent(new Event('change', { bubbles: true })); s.scrollIntoView && s.scrollIntoView({ block: 'center' }); }
      return;
    }
    registra(id, d, k);
    if (RESTA.has(k)) seguito(id, k);
  };
}
// piano dopo un esito che lascia l'esame da dare: l'appello successivo, se c'è
function seguito(id, k) {
  const box = $('esitoBox'); if (!box) return;
  const n = prossimo(id);
  box.hidden = false;
  box.innerHTML = `<div class="sug"><p class="small"><b>${H(E[id].n)}</b>: <span>${H(PAROLE[k])}</span></p>
    ${n ? `<p class="small"><span>Ti propongo l'appello del ${H(PI.shortD(n))}.</span> <span class="mut">(perché è il primo dopo oggi: il piano riparte dagli argomenti non ancora fatti)</span></p>
    <div class="row"><button type="button" class="btn" data-seg="si">Accetta</button><button type="button" class="btn" data-seg="mod">Modifica</button><button type="button" class="btn" data-seg="no">Faccio io</button></div>`
    : `<p class="small">Non ho altri appelli per questo esame: aggiungine uno nella riga dell'esame quando esce il calendario.</p><div class="row"><button type="button" class="btn" data-seg="no">Ho capito</button></div>`}</div>`;
  box.onclick = e => {
    const b = e.target.closest('[data-seg]'); if (!b) return;
    if (b.dataset.seg === 'si') PI.applica(st => { st.exams[id] = Object.assign({}, st.exams[id], { date: n }); });
    if (b.dataset.seg === 'mod') { const s = document.querySelector(`#exams [data-f="date"][data-id="${id}"]`); if (s) s.focus(); }
    box.hidden = true; box.innerHTML = ''; renderChiedi();
  };
}

/* ---------- pagina «Storico» nel profilo ---------- */
/* Un elenco solo, per data: tentativi d'esame e sessioni guidate (punto 9 delle modifiche A).
   Filtri: materia, tipo (tentativo / sessione guidata), periodo, esito (solo tentativi); «Nascondi i tentativi non superati». */
const F = { esame: '', esito: '', nascondi: false, tipo: '', periodo: '' };
const PERIODI = { '30': 'Ultimi 30 giorni', '90': 'Ultimi 3 mesi', '365': 'Ultimo anno' };
// sessioni guidate con un risultato (richiamo iniziale e/o orale simulato), da web/guida.js
function sessioni() {
  const S = window.GUIDA && window.GUIDA.sessions ? window.GUIDA.sessions() : {};
  return Object.entries(S || {}).map(([d, x]) => {
    if (!x || !x.fb || !noto(x.ex)) return null;
    const c = x.fb.bp1 && +x.fb.bp1.copertura, o = x.fb.oral && +x.fb.oral.voto;
    const cop = c >= 0 && c <= 100 ? Math.round(c) : null, vo = o >= 18 && o <= 30 ? o : null;
    if (cop == null && vo == null) return null;
    return { tipo: 'sessione', id: x.ex, d: d.slice(0, 10), cop, vo };
  }).filter(Boolean);
}
function righe() {
  const da = F.periodo ? (() => { const x = new Date(PI.today() + 'T12:00:00'); x.setDate(x.getDate() - (+F.periodo)); return x.toISOString().slice(0, 10); })() : '';
  const T = lista().map(t => Object.assign({ tipo: 'esame' }, t));
  const X = F.esito ? [] : sessioni();
  return T.concat(X).filter(t => noto(t.id) && (!F.esame || t.id === F.esame) && (!F.tipo || t.tipo === F.tipo) && (!da || (t.d && t.d >= da))
      && (t.tipo !== 'esame' || ((!F.esito || t.esito === F.esito) && !(F.nascondi && RESTA.has(t.esito)))))
    .sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : 0);
}
const esitoDi = t => t.tipo === 'sessione' ? 'Sessione guidata' + (t.cop != null ? ' · richiamo ' + t.cop + '%' : '') : (ESITI[t.esito] || t.esito);
const votoRiga = t => t.tipo === 'sessione' ? (t.vo != null ? String(t.vo) : '') : votoDi(t);
function renderStorico() {
  const box = $('pfStorico'); if (!box) return;
  F.nascondi = !!PI.st.nascondiNonSup;
  const R = righe(), ids = [...new Set(lista().map(t => t.id).concat(sessioni().map(t => t.id)))].filter(noto);
  box.innerHTML = `<div class="row stobar">
      <label class="small">Materia <select data-sto="esame"><option value="">Tutti</option>${ids.map(id => `<option value="${H(id)}"${F.esame === id ? ' selected' : ''}>${H(nome(id))}</option>`).join('')}</select></label>
      <label class="small">Tipo <select data-sto="tipo"><option value="">Tutti</option><option value="esame"${F.tipo === 'esame' ? ' selected' : ''}>Tentativi d'esame</option><option value="sessione"${F.tipo === 'sessione' ? ' selected' : ''}>Sessioni guidate</option></select></label>
      <label class="small">Periodo <select data-sto="periodo"><option value="">Sempre</option>${Object.entries(PERIODI).map(([k, v]) => `<option value="${k}"${F.periodo === k ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
      <label class="small">Esito <select data-sto="esito"><option value="">Tutti</option>${Object.entries(ESITI).map(([k, v]) => `<option value="${k}"${F.esito === k ? ' selected' : ''}>${H(v)}</option>`).join('')}</select></label>
      <label class="small"><input type="checkbox" data-sto="nascondi"${F.nascondi ? ' checked' : ''}> Nascondi i tentativi non superati</label>
      <button type="button" class="btn" data-sto-csv="1">Scarica per il foglio di calcolo</button><button type="button" class="btn" data-sto-print="1">Pagina da stampare</button></div>
    ${R.length ? `<table class="stotab"><thead><tr><th>Data</th><th>Materia</th><th>Esito</th><th>Voto</th></tr></thead><tbody>${R.map(t => `<tr class="sto-${t.tipo}"><td>${t.d ? H(PI.shortD(t.d)) : '<span class="mut">data non indicata</span>'}</td><td>${H(nome(t.id))}</td><td>${H(esitoDi(t))}</td><td>${H(votoRiga(t))}</td></tr>`).join('')}</tbody></table>`
      : `<p class="small mut">${lista().length ? 'Nessun tentativo con questi filtri.' : 'Qui trovi ogni appello a cui hai partecipato, con il suo esito. Dopo la data di un appello il planner ti chiede com\'è andata.'}</p>`}`;
}
const csv = () => {
  const q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
  return ['data;esame;esito;voto', ...righe().map(t => [t.d, nome(t.id), esitoDi(t), votoRiga(t)].map(q).join(';'))].join('\n');
};
document.addEventListener('change', e => {
  const t = e.target; if (!t.dataset || !t.dataset.sto) return;
  if (t.dataset.sto === 'nascondi') PI.applica(st => { st.nascondiNonSup = t.checked; });
  else F[t.dataset.sto] = t.value;
  renderStorico();
});
document.addEventListener('click', e => {
  if (e.target.closest('[data-sto-csv]')) {
    const blob = new Blob(['\ufeff' + csv()], { type: 'text/csv' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'storico-esami.csv'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  if (e.target.closest('[data-sto-print]')) {
    document.body.classList.add('stampa-storico');
    const via = () => { document.body.classList.remove('stampa-storico'); window.removeEventListener('afterprint', via); };
    window.addEventListener('afterprint', via);
    try { window.print(); } catch (er) {} setTimeout(via, 60000);
  }
});

window.addEventListener('piano-update', () => { renderChiedi(); renderStorico(); });
// tornando al Profilo dopo la pagina di un esame: di nuovo tutto l'elenco
// e ogni volta che si apre la scheda Storico: le sessioni guidate nuove entrano nell'elenco
window.addEventListener('hashchange', () => {
  if (!/^#(profilo|pf-)/.test(location.hash)) return;
  if (F.daEsame) { F.esame = ''; F.tipo = ''; F.daEsame = false; }
  renderStorico();
});
chiudiSospeso();
window.STORICO = { ESITI, daChiedere, registra, csv, righe, di, renderStorico, renderChiedi, chiudiSospeso, filtri: F };
renderChiedi(); renderStorico();
})();
