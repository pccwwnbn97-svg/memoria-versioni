/* La tesi nelle pagine (PLAN-6, punto 10). Logica in web/tesi.js; pagina a schede comune (web/esame.js, #tesi/<codice>/<scheda>).
   - Studente: fra gli esami (#dafare), come il tirocinio, con CFU, stato e avanzamento. Se nel piano c'è un esame che sembra
     la prova finale, l'app propone di collegarlo: i CFU si contano una volta sola. Si decide a mano.
   - PhD: un progetto in più fra i Progetti, con capitoli, scadenze e valutatori.
   - Schede di questo file: Panoramica (riquadro della tesi), Capitoli, Fonti. Le altre (Come si scrive, Controllo del file,
     Relatore, Consegna e discussione) le registrano i loro file.
   - Niente editor: «Apri il file» apre solo il file scelto, con il programma del computer. */
(function () {
const LAB = window.LAB, PI = window.PIANO, TS = window.TESI, LV = window.LAVORI, PL = window.PAGINA_LAVORO;
if (!LAB || !PI || !TS || !LV || !PL || LAB.mode === 'curioso') return;
const $ = i => document.getElementById(i);
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
const P = () => window.NS_PROFILE || {};
const ESAMI = () => (P().esami || {});
const tesi = () => PI.lavori.tutti('tesi');
const dati = id => TS.pulisci(PI.lavori.dati(id));
const salva = (id, f) => { const d = dati(id); f(d); PI.lavori.salvaDati(id, TS.pulisci(d)); if (PL.corrente() === id) PL.render(); disegnaEsami(); };
const opz = (o, cur) => Object.entries(o).map(([k, v]) => `<option value="${k}"${k === cur ? ' selected' : ''}>${H(T(v))}</option>`).join('');
const nf = x => String(x).replace('.', ',');
// capitoli di partenza nella lingua dell'app (poi sono testo dell'utente)
const base = tipo => TS.capitoliBase(tipo).map(c => Object.assign(c, { t: T(c.t) }));
let desk = null;
(async () => { try { desk = window.claude && window.claude.use ? await window.claude.use('desktop') : null; } catch (e) { desk = null; } })();

function crea(campi) {
  const tipoTesi = campi.tipoTesi || '';
  const id = PI.lavori.crea('tesi', { n: campi.n || T(LAB.mode === 'phd' ? 'Tesi di dottorato' : 'Tesi'), stato: 'attivo' });
  PI.lavori.salvaDati(id, TS.pulisci({ tipoTesi, cfu: campi.cfu || 0, esame: campi.esame || '', capitoli: tipoTesi ? base(tipoTesi) : [] }));
  return id;
}

/* ---------- Studente: la tesi fra gli esami ---------- */
function disegnaEsami() {
  if (LAB.mode !== 'studente') return;
  const v = $('v-dafare'); if (!v) return;
  let sec = $('tsEx');
  if (!sec) { sec = document.createElement('section'); sec.className = 'band'; sec.id = 'tsEx'; sec.innerHTML = '<div class="wrap"></div>'; const ti = $('tiEx'); if (ti) ti.after(sec); else v.appendChild(sec); }
  const L = tesi(), C = TS.candidati(ESAMI());
  sec.querySelector('.wrap').innerHTML = `<h2>${H(T('Tesi'))}</h2>` + (L.length ? `<div class="pfex">${L.map(x => {
    const d = dati(x.id), c = TS.cfu(d, ESAMI()), pc = TS.avanzamento(d);
    return `<div class="pfr" data-tsr="${H(x.id)}"><div class="exn"><b><a href="${H(LV.href(x.id))}">${H(x.n)}</a></b><span class="small mut">${c.cfu ? nf(c.cfu) + ' CFU' : H(T('CFU non indicati'))}${c.daEsame ? ' · ' + H(T('dall\'esame')) + ' «' + H(ESAMI()[d.esame].n) + '»' : ''} · ${H(T(TS.stato(d)))}</span></div>
      <div class="exbar" role="progressbar" aria-label="${H(T('Avanzamento della tesi'))}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pc}"><i style="width:${pc}%"></i></div><div class="exnum"><b>${pc}%</b></div></div>`;
  }).join('')}</div>` : `<p class="small mut">${H(T('La tesi è un lavoro come un esame: capitoli, fonti, relatore e consegna in una pagina.'))}</p>
    <form class="row" data-tsnuova>${C.length ? `<label class="small">${H(T('Collega all\'esame'))} <select name="esame"><option value="">${H(T('Nessuno: CFU propri'))}</option>${C.map(e => `<option value="${H(e.k)}" selected>${H(e.n)} (${nf(e.cfu)} CFU)</option>`).join('')}</select></label>` : ''}
      <label class="small">${H(T('CFU (se non è collegata)'))} <input name="cfu" type="number" min="0" max="60" step="0.5" style="width:80px"></label>
      <button class="btn pri" type="submit">${H(T('Aggiungi la tesi'))}</button></form>
    ${C.length ? `<p class="small">${H(T('Nel tuo piano c\'è già un esame che sembra la prova finale: collegandolo, i CFU si contano una volta sola.'))}</p>` : ''}`);
}

/* ---------- Panoramica della tesi ---------- */
function panoramica(v) {
  const d = dati(v.id), c = TS.cfu(d, ESAMI()), pc = TS.avanzamento(d), C = TS.candidati(ESAMI());
  const tipo = d.tipoTesi ? '' : `<div class="excard" style="grid-column:1/-1"><span class="lbl">${H(T('Che tesi è?'))}</span>
    <form class="row" data-tstipo="${H(v.id)}"><select name="tipo" aria-label="${H(T('Tipo di tesi'))}">${opz(TS.TIPI, 'sperimentale')}</select><button class="btn pri" type="submit">${H(T('Scegli e prepara i capitoli'))}</button></form>
    <span class="small mut">${H(T('I capitoli di partenza si cambiano, si spostano e si tolgono.'))}</span></div>`;
  return `${tipo}
    <div class="excard"><span class="lbl">${H(T('Avanzamento'))}</span><b class="big">${pc}%</b><span class="small mut">${H(T(TS.stato(d)))}${d.tipoTesi ? ' · ' + H(T(TS.TIPI[d.tipoTesi])) : ''}</span></div>
    ${LAB.mode === 'studente' ? `<div class="excard"><span class="lbl">CFU</span><b class="big">${c.cfu ? nf(c.cfu) : '—'}</b>
      <form class="row small" data-tscfu="${H(v.id)}"><select name="esame" aria-label="${H(T('Collega all\'esame'))}"><option value="">${H(T('Nessuno: CFU propri'))}</option>${C.concat(d.esame && !C.some(x => x.k === d.esame) && ESAMI()[d.esame] ? [{ k: d.esame, n: ESAMI()[d.esame].n }] : []).map(e => `<option value="${H(e.k)}"${e.k === d.esame ? ' selected' : ''}>${H(e.n)}</option>`).join('')}</select>
        <input name="cfu" type="number" min="0" max="60" step="0.5" value="${d.cfu || ''}" aria-label="CFU" style="width:70px"${d.esame ? ' disabled' : ''}><button class="btn" type="submit">${H(T('Salva'))}</button></form>
      <span class="small mut">${H(T(c.daEsame ? 'Contano con l\'esame collegato, una volta sola.' : 'CFU propri della tesi.'))}</span></div>` : ''}
    <div class="excard"><span class="lbl">${H(T('Il file della tesi'))}</span>
      <form class="row small" data-tsfile="${H(v.id)}"><input name="p" value="${H(d.file ? d.file.percorso : '')}" placeholder="${H(T('Percorso completo del file Word'))}" aria-label="${H(T('Percorso completo del file Word'))}" style="flex:1;min-width:160px"><button class="btn" type="submit">${H(T('Salva'))}</button></form>
      ${d.file ? `<div class="row"><button class="btn" type="button" data-tsapri="${H(v.id)}">${H(T('Apri il file'))}</button></div>` : ''}
      <span class="small mut">${H(T('Il file resta tuo: l\'app lo apre nel tuo programma e non lo cambia mai. Le pagine le puoi preparare nei fogli, da Capitoli.'))}</span><span class="small" id="tsFileMsg" role="status"></span></div>
    ${LAB.mode === 'phd' ? `<div class="excard"><span class="lbl">${H(T('Valutatori'))}</span>${d.valutatori.length ? `<ul class="small">${d.valutatori.map(x => `<li>${H(x.nome)}${x.ente ? ' · ' + H(x.ente) : ''} <button type="button" class="lnk" data-tsvaldel="${H(v.id)}:${H(x.k)}">${H(T('Togli'))}</button></li>`).join('')}</ul>` : `<span class="small mut">${H(T('Ancora nessuno.'))}</span>`}
      <form class="row small" data-tsval="${H(v.id)}"><input name="nome" required maxlength="120" placeholder="${H(T('Nome'))}" aria-label="${H(T('Nome'))}"><input name="ente" maxlength="160" placeholder="${H(T('Università o ente'))}" aria-label="${H(T('Università o ente'))}"><button class="btn" type="submit">${H(T('Aggiungi'))}</button></form></div>` : ''}`;
}

/* ---------- Capitoli ---------- */
const scrittura = id => (PI.st.eventi || []).filter(e => e.tipo === 'scrittura' && e.lav === id && e.d >= PI.today()).sort((a, b) => a.d.localeCompare(b.d));
const schemi = (id, c) => { const SE = window.SCHEMIESCE, L = SE ? (c.sk || []).map(k => [k, SE.vivo(k)]).filter(x => x[1]) : []; return L.length ? `<div class="skfigs">${L.map(([k, v]) => `<div><a href="#schemi/${H(k)}">${SE.mostra(v)}</a><button type="button" class="lnk small" data-tsskvia="${H(id)}:${H(c.k)}:${H(k)}">${H(T('Togli da qui'))}</button></div>`).join('')}</div>` : ''; };
function capitoli(pan, id) {
  const d = dati(id), C = d.capitoli, S = scrittura(id);
  pan.innerHTML = `<form class="row lvnuovo" data-tscap="${H(id)}"><input name="t" required maxlength="200" placeholder="${H(T('Titolo del capitolo'))}" aria-label="${H(T('Titolo del capitolo'))}" style="flex:1;min-width:200px"><button class="btn pri" type="submit">${H(T('Aggiungi il capitolo'))}</button></form>
    ${C.length ? `<ol class="lvlist tscap">${C.map((c, i) => `<li data-tsc="${H(c.k)}"><b>${H(c.t)}</b>
      <label class="small">${H(T('Stato'))} <select data-tsstato="${H(id)}:${H(c.k)}">${TS.STATI.map(([k, n]) => `<option value="${k}"${k === c.stato ? ' selected' : ''}>${H(T(n))}</option>`).join('')}</select></label>
      <span class="row small">${window.FOGLIOUI ? `<button type="button" class="lnk" data-tsfoglio="${H(id)}:${H(c.k)}">${H(T('Scrivi nel foglio'))}</button>` : ''}<button type="button" class="lnk" data-tsren="${H(id)}:${H(c.k)}">${H(T('Rinomina'))}</button><button type="button" class="lnk" data-tssu="${H(id)}:${H(c.k)}"${i === 0 ? ' disabled' : ''} aria-label="${H(T('Sposta su'))}">↑</button><button type="button" class="lnk" data-tsgiu="${H(id)}:${H(c.k)}"${i === C.length - 1 ? ' disabled' : ''} aria-label="${H(T('Sposta giù'))}">↓</button><button type="button" class="lnk" data-tsdel="${H(id)}:${H(c.k)}">${H(T('Togli'))}</button></span>${schemi(id, c)}${window.TABELLESTUDIO ? window.TABELLESTUDIO.sotto('ts:' + id + ':' + c.k) : ''}</li>`).join('')}</ol>`
      : `<p class="small mut">${H(T('Ancora nessun capitolo. Scegli il tipo di tesi in Panoramica per partire da quelli tipici, o scrivili qui.'))}</p>`}
    <h3>${H(T('Sessioni di scrittura'))}</h3>
    <form class="row small" data-tsses="${H(id)}"><label>${H(T('Giorno'))} <input type="date" name="d" required value="${H(PI.today())}"></label><label>${H(T('Ora'))} <input type="time" name="ora"></label>
      <label>${H(T('Capitolo'))} <select name="c"><option value="">${H(T('Tutta la tesi'))}</option>${C.map(c => `<option value="${H(c.k)}">${H(c.t)}</option>`).join('')}</select></label><button class="btn" type="submit">${H(T('Metti nel Piano'))}</button></form>
    ${S.length ? `<ul class="small">${S.slice(0, 8).map(e => `<li>${H(PI.shortD(e.d))}${e.ora ? ' ' + H(e.ora) : ''} · ${H(e.titolo)}</li>`).join('')}</ul>` : `<p class="small mut">${H(T('Le sessioni di scrittura stanno nel calendario del Piano, con gli altri impegni.'))}</p>`}`;
}

/* ---------- Fonti ---------- */
function fonti(pan, id) {
  pan.innerHTML = `<p class="small mut">${H(T('Le fonti che usi davvero: libri, articoli, sentenze, archivi, dati. Servono per la bibliografia e, se lo scegli, per le bozze dell\'IA, che può citare solo queste.'))}</p>${window.TABELLEMODELLI ? `<div class="row"><button type="button" class="btn sm" data-tbmod="articoli|${H(id)}">${H(T('Apri come tabella'))}</button></div>` : ''}
    <form class="tsfonte" data-tsfonte="${H(id)}"><div class="row"><input name="autori" maxlength="400" placeholder="${H(T('Autori (Cognome, Nome; …)'))}" aria-label="${H(T('Autori'))}" style="flex:2;min-width:180px"><input name="anno" maxlength="4" placeholder="${H(T('Anno'))}" aria-label="${H(T('Anno'))}" style="width:80px"></div>
      <div class="row"><input name="titolo" required maxlength="400" placeholder="${H(T('Titolo'))}" aria-label="${H(T('Titolo'))}" style="flex:2;min-width:180px"><input name="dove" maxlength="300" placeholder="${H(T('Rivista, editore o archivio'))}" aria-label="${H(T('Rivista, editore o archivio'))}" style="flex:1;min-width:140px"></div>
      <div class="row small"><label>${H(T('Tipo'))} <select name="tipo">${['libro', ...Object.keys(window.BIBLIO.TIPI).filter(x => x !== 'libro')].map(x => `<option value="${x}">${H(T(window.BIBLIO.TIPI[x]))}</option>`).join('')}</select></label>
        <input name="volume" maxlength="20" placeholder="${H(T('Volume'))}" aria-label="${H(T('Volume'))}" style="width:80px"><input name="numero" maxlength="20" placeholder="${H(T('Numero'))}" aria-label="${H(T('Numero'))}" style="width:80px"><input name="pagine" maxlength="30" placeholder="${H(T('Pagine'))}" aria-label="${H(T('Pagine'))}" style="width:100px"><input name="luogo" maxlength="60" placeholder="${H(T('Luogo (libri)'))}" aria-label="${H(T('Luogo (libri)'))}" style="width:130px"></div>
      <div class="row"><input name="url" maxlength="600" placeholder="${H(T('Indirizzo o DOI (facoltativo)'))}" aria-label="${H(T('Indirizzo o DOI (facoltativo)'))}" style="flex:1;min-width:180px"><button class="btn pri" type="submit">${H(T('Aggiungi la fonte'))}</button></div></form>
    ${window.BIBLIOUI ? window.BIBLIOUI.pannello('ts:' + id) : ''}`;
}
PL.registra('tesi', '__panoramica', panoramica);
PL.registra('tesi', 'capitoli', capitoli);
PL.registra('tesi', 'fonti', fonti);

/* ---------- azioni ---------- */
const trova = (d, k) => d.capitoli.findIndex(c => c.k === k);
document.addEventListener('submit', e => {
  const f = e.target.closest && e.target.closest('[data-tsnuova],[data-tstipo],[data-tscfu],[data-tsfile],[data-tsval],[data-tscap],[data-tsses],[data-tsfonte],[data-tsnuovaphd]'); if (!f) return;
  e.preventDefault(); const F = f.elements, ds = f.dataset;
  if (ds.tsnuova != null) { const id = crea({ esame: F.esame ? F.esame.value : '', cfu: +F.cfu.value || 0 }); location.hash = LV.href(id).slice(1); }
  else if (ds.tsnuovaphd != null) { const id = crea({ n: F.n.value.trim() }); location.hash = LV.href(id).slice(1); }
  else if (ds.tstipo) salva(ds.tstipo, d => { d.tipoTesi = F.tipo.value; if (!d.capitoli.length) d.capitoli = base(F.tipo.value); });
  else if (ds.tscfu) salva(ds.tscfu, d => { d.esame = F.esame.value; if (!d.esame) d.cfu = +F.cfu.value || 0; });
  else if (ds.tsfile) salva(ds.tsfile, d => { const p = F.p.value.trim(); d.file = p ? { percorso: p } : null; });
  else if (ds.tsval) salva(ds.tsval, d => { d.valutatori.push({ k: TS.nuovoK(), nome: F.nome.value.trim(), ente: F.ente.value.trim() }); });
  else if (ds.tscap) salva(ds.tscap, d => { d.capitoli.push({ k: TS.nuovoK(), t: F.t.value.trim(), stato: 'da_iniziare' }); });
  else if (ds.tsfonte) {
    const u = F.url.value.trim(), doi = /^(doi:\s*)?10\.\d{4,9}\/\S+$/i.test(u) ? u.replace(/^doi:\s*/i, '') : '';
    salva(ds.tsfonte, d => { d.fonti[TS.nuovoK()] = { autori: F.autori.value, anno: F.anno.value.trim(), titolo: F.titolo.value, dove: F.dove.value, url: doi ? '' : u, doi, tipo: F.tipo.value, volume: F.volume.value, numero: F.numero.value, pagine: F.pagine.value, luogo: F.luogo.value }; });
  }
  else if (ds.tsses) {
    const id = ds.tsses, d = dati(id), c = d.capitoli.find(x => x.k === F.c.value), v = PI.lavori.di(id);
    PI.applica(st => { st.eventi = (st.eventi || []).concat([{ uid: 'ts-' + TS.nuovoK(), titolo: (T('Scrittura') + ': ' + (c ? c.t : (v ? v.n : T('tesi')))).slice(0, 120), tipo: 'scrittura', d: F.d.value, ora: F.ora.value || undefined, rip: 'no', effetto: 'niente', lav: id }]); });
    PL.render();
  }
});
document.addEventListener('change', e => {
  const s = e.target.closest && e.target.closest('[data-tsstato]'); if (!s) return;
  const [id, k] = s.dataset.tsstato.split(':'); salva(id, d => { const i = trova(d, k); if (i >= 0) d.capitoli[i].stato = s.value; });
});
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-tsren],[data-tssu],[data-tsgiu],[data-tsdel],[data-tsfdel],[data-tsvaldel],[data-tsapri]'); if (!b) return;
  const ds = b.dataset;
  if (ds.tsapri) {
    const d = dati(ds.tsapri), m = $('tsFileMsg'); if (!d.file) return;
    if (!desk || !desk.shell) { if (m) m.textContent = T('Il file si apre dall\'app sul computer.'); return; }
    desk.shell.openPath(d.file.percorso).then(() => { if (m) m.textContent = T('Aperto con il programma del computer.'); }, er => { if (m) m.textContent = T('Non riesco ad aprirlo: controlla il percorso.') + ' ' + (er && er.message || ''); });
    return;
  }
  const [id, k] = (ds.tsren || ds.tssu || ds.tsgiu || ds.tsdel || ds.tsfdel || ds.tsvaldel).split(':');
  if (ds.tsskvia) { const [a, b, s] = ds.tsskvia.split(':'); return salva(a, d => { const c = d.capitoli[trova(d, b)]; if (c) c.sk = (c.sk || []).filter(x => x !== s); }); }
  if (ds.tsren) { const d0 = dati(id), c = d0.capitoli[trova(d0, k)]; const n = c && prompt(T('Nuovo titolo'), c.t); if (n && n.trim()) salva(id, d => { d.capitoli[trova(d, k)].t = n.trim(); }); }
  else if (ds.tssu || ds.tsgiu) salva(id, d => { const i = trova(d, k), j = i + (ds.tssu ? -1 : 1); if (i < 0 || j < 0 || j >= d.capitoli.length) return; [d.capitoli[i], d.capitoli[j]] = [d.capitoli[j], d.capitoli[i]]; });
  else if (ds.tsdel) { if (confirm(T('Togliere questo capitolo? Il file della tesi non cambia.'))) salva(id, d => { d.capitoli.splice(trova(d, k), 1); }); }
  else if (ds.tsfdel) salva(id, d => { delete d.fonti[k]; });
  else if (ds.tsvaldel) salva(id, d => { d.valutatori = d.valutatori.filter(x => x.k !== k); });
});

/* ---------- PhD: la tesi fra i Progetti ---------- */
if (LAB.mode === 'phd' && window.LAVORIUI) {
  const r0 = LAB.show_lavori;
  LAB.show_lavori = () => {
    if (r0) r0();
    const box = $('lvBox'); if (!box || (LAB.lavoriTipo && LAB.lavoriTipo !== 'progetto')) return;
    const L = tesi(), s = document.createElement('div'); s.className = 'lvtesi';
    s.innerHTML = `<h2>${H(T('Tesi di dottorato'))}</h2>${L.length ? `<ul class="lvlist">${L.map(x => `<li style="--c:${H(x.c)}"><a href="${H(LV.href(x.id))}"><b>${H(x.n)}</b></a><span class="small mut">${TS.avanzamento(dati(x.id))}% · ${H(T(TS.stato(dati(x.id))))}</span></li>`).join('')}</ul>`
      : `<form class="row" data-tsnuovaphd><input name="n" maxlength="120" placeholder="${H(T('Titolo provvisorio della tesi'))}" aria-label="${H(T('Titolo provvisorio della tesi'))}" style="flex:1;min-width:200px"><button class="btn" type="submit">${H(T('Aggiungi la tesi'))}</button></form>`}`;
    box.appendChild(s);
  };
}
const sd = LAB.show_dafare;
LAB.show_dafare = () => { if (sd) sd(); disegnaEsami(); };
window.addEventListener('piano-update', () => { if ($('v-dafare') && !$('v-dafare').hidden) disegnaEsami(); });
if (location.hash === '#dafare') disegnaEsami();
window.TESIUI = { crea, disegnaEsami };
})();
