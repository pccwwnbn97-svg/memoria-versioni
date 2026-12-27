/* Modalità PhD: la pagina «Dottorato».
   Le tappe sicure di un dottorato (piano formativo, relazioni annuali, congressi, periodo all'estero,
   pubblicazioni, consegna della tesi ai valutatori, difesa) vengono create dalla data di inizio e dalla
   durata scritte nella configurazione; poi si spuntano, si spostano e si aggiungono scadenze proprie.
   Dati salvati come il resto dell'app, in lab/dottorato. */
(function () {
const L = window.LAB;
if (!L || L.mode !== 'phd') return;
const H = L.H, $ = id => document.getElementById(id);
const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const today = () => ymd(new Date());
const pd = s => new Date(s + 'T12:00');
const addM = (s, m) => { const d = pd(s); d.setMonth(d.getMonth() + m); return ymd(d); };
const days = (a, b) => Math.round((pd(b) - pd(a)) / 864e5);
const itD = s => s ? pd(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
/* dati del dottorato: dalla configurazione guidata (app locale) o scritti in questa pagina (artifact) */
const NSD = (window.NS_PROFILE || {}).dottorato || {};
let PR = {}, START = '', ANNI = 3, END = '';
function cfg() {
  const own = (D.data.prof && D.data.prof.inizio) ? D.data.prof : null;
  PR = Object.assign({}, NSD, own || {});
  START = /^\d{4}-\d{2}-\d{2}$/.test(PR.inizio || '') ? PR.inizio : (() => { const d = new Date(); const y = d.getMonth() >= 10 ? d.getFullYear() : d.getFullYear() - 1; return y + '-11-01'; })();
  ANNI = [3, 4].includes(+PR.anni) ? +PR.anni : 3;
  END = addM(START, ANNI * 12);
  return !!(PR.inizio);
}

/* tappe tipiche, in mesi dall'inizio (date indicative: ogni scuola ha il suo regolamento) */
function tappe0() {
  const T = [
    [0, 1, 'Inizio del dottorato e iscrizione', 'amm'],
    [2, 1, 'Piano formativo e progetto di ricerca concordati con il supervisore', 'amm'],
    [4, 1, 'Revisione della letteratura: lo stato dell\'arte del progetto', 'ric'],
    [11, 1, 'Relazione di fine anno e passaggio al 2° anno', 'amm'],
    [14, 2, 'Primo contributo a un congresso (abstract o poster)', 'cong'],
    [18, 2, 'Periodo all\'estero (almeno 3 mesi; per il Doctor Europaeus)', 'est'],
    [20, 2, 'Primo articolo inviato a una rivista', 'pub'],
    [23, 2, 'Relazione di fine anno e passaggio al 3° anno', 'amm']
  ];
  const last = ANNI * 12;
  if (ANNI === 4) T.push([26, 3, 'Secondo congresso: presentazione orale', 'cong'], [35, 3, 'Relazione di fine anno e passaggio al 4° anno', 'amm']);
  T.push(
    [last - 10, ANNI, 'Indice della tesi approvato dal supervisore', 'tesi'],
    [last - 6, ANNI, 'Stesura dei capitoli della tesi', 'tesi'],
    [last - 3, ANNI, 'Consegna della tesi ai valutatori esterni', 'tesi'],
    [last - 1, ANNI, 'Giudizio dei valutatori: ammissione alla difesa o revisione (fino a 6 mesi)', 'tesi'],
    [last + 2, ANNI, 'Esame finale: discussione della tesi', 'tesi']
  );
  const o = {};
  T.forEach(([m, anno, t, tipo], i) => { o['t' + pad(i)] = { t, data: addM(START, m), anno, tipo, fatto: false }; });
  return o;
}
const TIPI = { cong: ['Congresso o abstract', '#1c7ed6'], amm: ['Relazione o adempimento', '#7048e8'], corso: ['Corso o seminario', '#2f9e44'], pub: ['Pubblicazione', '#d9480f'], did: ['Didattica', '#e8590c'], est: ['Estero', '#0c8599'], ric: ['Ricerca', '#5c940d'], tesi: ['Tesi', '#c2255c'], altro: ['Altro', '#868e96'] };
const STATI = [['idea', 'Idea'], ['bozza', 'Bozza'], ['inviato', 'Inviato'], ['revisione', 'In revisione'], ['accettato', 'Accettato']];
const D = L.store('lab/dottorato', () => ({ init: false, prof: {}, tappe: {}, eventi: {}, pub: {}, form: { obiettivo: 60, items: {} }, diario: {} }));
const ensure = () => { const ok = cfg(); if (ok && !D.data.init) { D.data.tappe = tappe0(); D.data.init = true; D.save(); } return ok; };
/* nuove date: le tappe si ricalcolano, quelle già spuntate restano spuntate */
function rigenera() { const old = D.data.tappe || {}, nu = tappe0(); for (const k in nu) if (old[k] && old[k].t === nu[k].t) nu[k].fatto = !!old[k].fatto; D.data.tappe = nu; D.data.init = true; }
function setupHtml(first) {
  const ESE = window.nsEsempi ? window.nsEsempi((window.NS_PROFILE || {}).disciplina) : { dottorato: '', progetto: '' };
  return `<form class="card phd-setup" id="phSet"><h2>${first ? 'Imposta il tuo dottorato' : 'Dati del dottorato'}</h2>
    ${first ? '<p class="mut">Dalla data di inizio e dalla durata creo le tappe tipiche di ogni anno: piano formativo, relazioni annuali, congressi, estero, articoli, consegna della tesi e difesa.</p>' : ''}
    <label for="phSc">Corso di dottorato</label><input id="phSc" value="${H(PR.scuola || '')}" placeholder="${H(ESE.dottorato)}">
    <label for="phSp">Titolo del progetto (facoltativo)</label><input id="phSp" value="${H(PR.progetto || '')}" placeholder="${H(ESE.progetto)}">
    <div class="phd-2"><div><label for="phSi">Inizio</label><input id="phSi" type="date" required value="${H(PR.inizio || '')}"></div>
    <div><label for="phSa">Durata</label><select id="phSa">${[3, 4].map(n => `<option value="${n}" ${ANNI === n ? 'selected' : ''}>${n} anni</option>`).join('')}</select></div></div>
    <div class="row"><button class="btn pri" type="submit">${first ? 'Crea le tappe' : 'Salva e ricalcola le tappe'}</button></div></form>`;
}

function scadenze() {
  const t = today();
  const a = Object.entries(D.data.tappe).map(([k, x]) => ({ k, src: 'tappe', t: x.t, data: x.data, tipo: x.tipo, fatto: x.fatto }));
  const b = Object.entries(D.data.eventi).map(([k, x]) => ({ k, src: 'eventi', t: x.t, data: x.data, tipo: x.tipo, fatto: x.fatto }));
  return a.concat(b).filter(x => !x.fatto && x.data >= t).sort((x, y) => x.data.localeCompare(y.data));
}
const chip = tipo => { const [n, c] = TIPI[tipo] || TIPI.altro; return `<span class="phd-chip" style="--c:${c}">${H(n)}</span>`; };

function render() {
  const el = $('v-dottorato'); if (!el) return;
  if (!ensure()) {
    el.innerHTML = `<header class="band top"><div class="wrap"><p class="eyebrow">Modalità PhD</p><h1>Il tuo dottorato</h1><p class="sub">Tappe, scadenze, pubblicazioni, formazione e diario in un posto solo.</p></div></header><section class="band"><div class="wrap">${setupHtml(true)}</div></section>`;
    bindSet(el); return;
  }
  const t = today(), tot = days(START, END), done = Math.max(0, Math.min(tot, days(START, t)));
  const anno = Math.min(ANNI, Math.max(1, Math.floor(done / 365) + 1)), left = days(t, END);
  const pc = s => Math.max(0, Math.min(100, days(START, s) / tot * 100));
  const tp = Object.entries(D.data.tappe).sort((a, b) => a[1].data.localeCompare(b[1].data));
  const nx = scadenze();
  const ore = Object.values(D.data.form.items).reduce((n, x) => n + (+x.ore || 0), 0), ob = +D.data.form.obiettivo || 60;
  el.innerHTML = `
  <header class="band top"><div class="wrap">
    <p class="eyebrow">${H(PR.scuola || (window.NS_PROFILE || {}).corsoDiLaurea || 'Dottorato di ricerca')}</p>
    <h1>${H(PR.progetto || 'Il tuo dottorato')}</h1>
    <p class="sub">Anno ${anno} di ${ANNI} · ${left > 0 ? left + ' giorni alla fine del percorso (' + itD(END) + ')' : 'percorso concluso'}${nx[0] ? ' · prossima scadenza: ' + H(nx[0].t) + ', ' + itD(nx[0].data) : ''}</p>
    <div class="phd-line" aria-label="Linea del tempo del dottorato">
      ${Array.from({ length: ANNI }, (_, i) => `<span class="phd-yr" style="left:${100 * i / ANNI}%;width:${100 / ANNI}%">${i + 1}° anno</span>`).join('')}
      ${tp.map(([k, x]) => `<i class="phd-dot${x.fatto ? ' ok' : ''}" style="left:${pc(x.data)}%;--c:${(TIPI[x.tipo] || TIPI.altro)[1]}" title="${H(x.t)} · ${itD(x.data)}"></i>`).join('')}
      <b class="phd-now" style="left:${pc(t)}%" title="Oggi"></b>
    </div>
  </div></header>
  <section class="band"><div class="wrap two phd-two">
    <div class="card"><h2>Prossime scadenze</h2>
      <ul class="list" id="phNext">${nx.slice(0, 8).map(x => `<li><input type="checkbox" data-done="${x.src}:${x.k}" aria-label="Fatto: ${H(x.t)}"><span>${H(x.t)}<br><small class="mut">${itD(x.data)} · ${days(t, x.data) === 0 ? 'oggi' : 'tra ' + days(t, x.data) + ' giorni'}</small></span>${chip(x.tipo)}</li>`).join('') || '<li class="mut">Nessuna scadenza in arrivo.</li>'}</ul>
    </div>
    <form class="card" id="phAdd"><h2>Aggiungi una scadenza</h2>
      <label for="phT">Che cosa</label><input id="phT" required placeholder="Es. abstract per il congresso SfN, rinnovo borsa, lezione di laboratorio">
      <div class="phd-2"><div><label for="phD">Data</label><input id="phD" type="date" required></div>
      <div><label for="phK">Tipo</label><select id="phK">${Object.entries(TIPI).filter(([k]) => k !== 'tesi').map(([k, [n]]) => `<option value="${k}">${H(n)}</option>`).join('')}</select></div></div>
      <button class="btn pri" type="submit">Aggiungi</button><p class="msg" id="phMsg" aria-live="polite"></p>
    </form>
  </div></section>
  <section class="band soft"><div class="wrap">
    <h2>Le tappe del percorso</h2>
    <p class="mut lead">Create dalla data di inizio (${itD(START)}) e dalla durata (${ANNI} anni). Le date sono indicative: correggile secondo il regolamento del tuo dottorato.</p>
    <div class="phd-years">${Array.from({ length: ANNI }, (_, i) => `<div class="card"><h3>${i + 1}° anno</h3><ul class="list">${tp.filter(([, x]) => x.anno === i + 1).map(([k, x]) => `<li class="${x.fatto ? 'done' : ''}"><input type="checkbox" data-done="tappe:${k}" ${x.fatto ? 'checked' : ''} aria-label="Fatto: ${H(x.t)}"><span>${H(x.t)}</span><input type="date" class="phd-date" data-date="${k}" value="${H(x.data)}" aria-label="Data di: ${H(x.t)}"></li>`).join('')}</ul></div>`).join('')}</div>
  </div></section>
  <section class="band"><div class="wrap">
    <div class="hrow"><h2>Pubblicazioni</h2></div>
    <form class="phd-pubadd" id="phPubAdd"><input id="phPt" required placeholder="Titolo provvisorio dell'articolo" aria-label="Titolo dell'articolo"><input id="phPr" placeholder="Rivista (facoltativa)" aria-label="Rivista"><button class="btn" type="submit">Aggiungi</button></form>
    <div class="phd-kan">${STATI.map(([s, n], i) => `<div class="phd-col"><h3>${n} <span class="mut">${Object.values(D.data.pub).filter(p => p.stato === s).length}</span></h3>${Object.entries(D.data.pub).filter(([, p]) => p.stato === s).map(([k, p]) => `<div class="phd-paper"><b>${H(p.t)}</b>${p.rivista ? `<small class="mut">${H(p.rivista)}</small>` : ''}<div class="row">${i > 0 ? `<button class="btn sm" type="button" data-mv="${k}:-1" aria-label="Indietro">‹</button>` : ''}${i < STATI.length - 1 ? `<button class="btn sm" type="button" data-mv="${k}:1">${H(STATI[i + 1][1])} ›</button>` : ''}<button class="x" type="button" data-delp="${k}" aria-label="Elimina">✕</button></div></div>`).join('')}</div>`).join('')}</div>
  </div></section>
  <section class="band soft"><div class="wrap two phd-two">
    <div class="card"><h2>Formazione</h2>
      <p class="mut">Corsi, scuole estive e seminari. Obiettivo: <input id="phOb" type="number" min="1" max="999" value="${ob}" class="phd-num" aria-label="Ore di formazione da raggiungere"> ore.</p>
      <div class="phd-bar" role="img" aria-label="${ore} ore su ${ob}"><i style="width:${Math.min(100, ore / ob * 100)}%"></i></div><p class="small"><b>${ore}</b> ore su ${ob}</p>
      <form class="phd-pubadd" id="phFAdd"><input id="phFt" required placeholder="Es. Corso di statistica in R" aria-label="Corso o seminario"><input id="phFo" type="number" min="1" max="200" required placeholder="Ore" class="phd-num" aria-label="Ore"><button class="btn" type="submit">Aggiungi</button></form>
      <ul class="list">${Object.entries(D.data.form.items).sort((a, b) => String(b[1].data).localeCompare(String(a[1].data))).slice(0, 8).map(([k, x]) => `<li><span>${H(x.t)}<br><small class="mut">${itD(x.data)} · ${H(x.ore)} ore</small></span><button class="x" type="button" data-delf="${k}" aria-label="Elimina">✕</button></li>`).join('')}</ul>
    </div>
    <div class="card"><h2>Diario di ricerca</h2>
      <p class="mut">Due righe al giorno: cosa hai fatto, cosa è andato storto, cosa provi domani. Servono per la relazione annuale.</p>
      <form id="phDiary"><textarea id="phDt" rows="3" required placeholder="Oggi: western blot ripetuto, bande più nette con il nuovo anticorpo…" aria-label="Nota di oggi"></textarea><button class="btn" type="submit">Salva la nota</button></form>
      <ul class="list">${Object.entries(D.data.diario).sort((a, b) => b[1].data.localeCompare(a[1].data)).slice(0, 6).map(([k, x]) => `<li><span><small class="mut">${itD(x.data)}</small><br>${H(x.testo)}</span><button class="x" type="button" data-deld="${k}" aria-label="Elimina">✕</button></li>`).join('')}</ul>
    </div>
  </div></section>
  <section class="band soft"><div class="wrap"><details class="phd-more"><summary>Cambia i dati del dottorato</summary>${setupHtml(false)}</details></div></section>
  <section class="band"><div class="wrap">
    <h2>Bozza della relazione annuale</h2>
    <p class="mut lead">Parte dalle tappe fatte, dalle pubblicazioni, dalla formazione e dal diario dell'ultimo anno. È una bozza da correggere con il supervisore.</p>
    <div class="row"><button class="btn pri" type="button" id="phRel">Scrivila con l'IA</button></div>
    <p class="msg" id="phRelMsg" aria-live="polite"></p><div id="phRelOut"></div>
  </div></section>`;
  bind(el);
}

function bindSet(el) {
  const f = el.querySelector('#phSet'); if (!f) return;
  f.onsubmit = e => {
    e.preventDefault();
    const inizio = $('phSi').value; if (!inizio) return;
    D.data.prof = { inizio, anni: +$('phSa').value === 4 ? 4 : 3, progetto: $('phSp').value.trim().slice(0, 200), scuola: $('phSc').value.trim().slice(0, 120) };
    cfg(); rigenera(); D.save(); render();
  };
}
function bind(el) {
  bindSet(el);
  const save = () => { D.save(); render(); };
  el.onchange = e => {
    const c = e.target.closest('[data-done]'); if (c) { const [src, k] = c.dataset.done.split(':'); if (D.data[src][k]) { D.data[src][k].fatto = c.checked; save(); } return; }
    const d = e.target.closest('[data-date]'); if (d && d.value) { D.data.tappe[d.dataset.date].data = d.value; save(); return; }
    if (e.target.id === 'phOb') { D.data.form.obiettivo = Math.max(1, +e.target.value || 60); save(); }
  };
  el.onclick = e => {
    const m = e.target.closest('[data-mv]'); if (m) { const [k, dir] = m.dataset.mv.split(':'); const p = D.data.pub[k], i = STATI.findIndex(s => s[0] === p.stato); p.stato = STATI[Math.max(0, Math.min(STATI.length - 1, i + +dir))][0]; save(); return; }
    for (const [a, src] of [['delp', 'pub'], ['deld', 'diario']]) { const b = e.target.closest(`[data-${a}]`); if (b) { delete D.data[src][b.dataset[a]]; save(); return; } }
    const f = e.target.closest('[data-delf]'); if (f) { delete D.data.form.items[f.dataset.delf]; save(); return; }
    if (e.target.id === 'phRel') relazione();
  };
  $('phAdd').onsubmit = e => { e.preventDefault(); const t = $('phT').value.trim(), d = $('phD').value; if (!t || !d) return; D.data.eventi[L.uid()] = { t, data: d, tipo: $('phK').value, fatto: false }; save(); };
  $('phPubAdd').onsubmit = e => { e.preventDefault(); const t = $('phPt').value.trim(); if (!t) return; D.data.pub[L.uid()] = { t, rivista: $('phPr').value.trim(), stato: 'idea', at: today() }; save(); };
  $('phFAdd').onsubmit = e => { e.preventDefault(); const t = $('phFt').value.trim(), o = +$('phFo').value; if (!t || !o) return; D.data.form.items[L.uid()] = { t, ore: o, data: today() }; save(); };
  $('phDiary').onsubmit = e => { e.preventDefault(); const t = $('phDt').value.trim(); if (!t) return; D.data.diario[L.uid()] = { data: today(), testo: t.slice(0, 2000) }; save(); };
}

function relazione() {
  const out = $('phRelOut'), msg = $('phRelMsg'), t = today(), from = addM(t, -12);
  const fatte = Object.values(D.data.tappe).filter(x => x.fatto).map(x => x.t);
  const pub = Object.values(D.data.pub).map(p => `${p.t}${p.rivista ? ' (' + p.rivista + ')' : ''}: ${(STATI.find(s => s[0] === p.stato) || [, p.stato])[1]}`);
  const form = Object.values(D.data.form.items).filter(x => x.data >= from).map(x => `${x.t} (${x.ore} ore)`);
  const dia = Object.values(D.data.diario).filter(x => x.data >= from).sort((a, b) => a.data.localeCompare(b.data)).map(x => x.data + ': ' + x.testo).join('\n').slice(-6000);
  L.busy($('phRel'), msg, async () => {
    msg.textContent = 'Sto scrivendo la bozza…';
    const r = await L.askJson(`Sei un dottorando che scrive la relazione annuale per il collegio dei docenti, in italiano, tono sobrio e accademico. Progetto: «${PR.progetto || 'non indicato'}». Anno ${Math.min(ANNI, Math.floor(days(START, t) / 365) + 1)} di ${ANNI}.
Tappe concluse: ${fatte.join('; ') || 'nessuna indicata'}.
Pubblicazioni e stato: ${pub.join('; ') || 'nessuna'}.
Formazione dell'ultimo anno: ${form.join('; ') || 'nessuna indicata'}.
Diario di ricerca dell'ultimo anno:\n${dia || '(vuoto)'}\n
Non inventare risultati, numeri o titoli che non sono qui sopra: dove manca un'informazione scrivi [da completare].
Rispondi solo con JSON: {"sezioni":[{"titolo":"Attività di ricerca svolta","testo":"…"},{"titolo":"Formazione","testo":"…"},{"titolo":"Prodotti della ricerca","testo":"…"},{"titolo":"Piano per il prossimo anno","testo":"…"}]}`);
    if (!Array.isArray(r.sezioni)) throw { code: 'invalid_json' };
    out.innerHTML = `<div class="card phd-rel">${r.sezioni.map(s => `<h3>${H(s.titolo)}</h3><p>${H(s.testo)}</p>`).join('')}<div class="row"><button class="btn" type="button" id="phCopy">Copia il testo</button></div></div>`;
    msg.textContent = '';
    $('phCopy').onclick = () => { const txt = r.sezioni.map(s => s.titolo + '\n' + s.testo).join('\n\n'); navigator.clipboard.writeText(txt).then(() => { msg.textContent = 'Copiato.'; }, () => { msg.textContent = 'Non riesco a copiare: seleziona il testo a mano.'; }); };
  });
}

/* la Home parla di scadenze, non di esami */
function home() {
  if (!ensure()) { const ht = $('hToday'); if (ht) ht.textContent = 'Imposta il tuo dottorato: dalla data di inizio creo le tappe di ogni anno.'; const hn = $('hNext'); if (hn) hn.innerHTML = '<span class="lbl">Dottorato</span><span class="big">Da impostare</span><a class="btn" href="#dottorato">Imposta</a>'; return; }
  const nx = scadenze()[0], t = today();
  const ht = $('hToday'); if (ht) ht.textContent = nx ? `Prossima scadenza: ${nx.t}, ${days(t, nx.data) === 0 ? 'oggi' : 'tra ' + days(t, nx.data) + ' giorni'}.` : 'Nessuna scadenza in arrivo: buon momento per scrivere.';
  const hn = $('hNext'); if (hn) hn.innerHTML = `<span class="lbl">Prossima scadenza</span><span class="big">${nx ? H(nx.t) : '—'}</span>${nx ? `<span class="small">${itD(nx.data)}</span>` : ''}<a class="btn" href="#dottorato">Apri il dottorato</a>`;
  const a = document.querySelector('#v-home a.btn.pri[href="#piano"]'); if (a) { a.href = '#dottorato'; a.textContent = 'Apri il dottorato'; }
}
const sh = L.show_home;
L.show_home = () => { if (sh) sh(); home(); };
L.show_dottorato = render;
D.on(() => { if (location.hash === '#dottorato') render(); });
if (location.hash === '#dottorato') render();
if (!location.hash || location.hash === '#home') home();
})();
