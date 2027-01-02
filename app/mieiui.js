/* «I miei lavori» nella pagina (logica in web/miei.js, file veri in server/mieifile.js). Un pezzo solo, in due posti:
   Profilo › Tutti i miei lavori (ex-Galleria) e la scheda «I miei lavori» di esami, progetti, percorsi, concorsi e tesi.
   - Cartelle con nome e colore: si trascina, oppure «Salva in…». Un lavoro può comparire in più cartelle, ed è sempre lo stesso.
   - Ogni lavoro è anche un file di testo, con accanto il file di Memoria. Dentro la cartella dell'esame solo se dici di sì.
   - Se il file cambia fuori dall'app, si chiede quale tenere. */
(() => {
const PI = window.PIANO, MI = window.MIEI, LAB = window.LAB; if (!PI || !MI || !LAB) return;
const $ = i => document.getElementById(i), H = LAB.H, T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
const NSP = window.NS_PROFILE || {}, api = (n, b) => window.NS.api(n, b), ce = () => !!(window.NS && window.NS.api);
const G = () => window.GUIDA, E = PI.E, M = () => (PI.st.miei || (PI.st.miei = MI.vuoto()));
const nid = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const dice = t => window.ALBERO && window.ALBERO.dice(t);
const padre = k => (E[k] && E[k].padre) || k, voce = k => { const l = PI.lavori.di(k); if (l) return { n: l.n, c: l.c }; const v = window.DATI && window.DATI.voce(k); return v ? { n: v.x.n, c: v.x.c || (E[k] && E[k].c) || '' } : E[k] ? { n: E[k].n, c: E[k].c } : null; };
const nome = k => (voce(k) || { n: '' }).n;
let trovati = [], cercati = false, stato = { cambiati: [], file: {}, tutti: undefined, esami: {}, letto: false };
const file = () => { const own = G() ? G().files() : [], ci = new Set(own.map(f => f.path).filter(Boolean)); return own.concat(trovati.filter(f => !ci.has(f.path))); };
const altro = () => ({ padre, nome, t: T, virgola: !window.I18N || window.I18N.lang !== 'en', it: !window.I18N || window.I18N.lang === 'it', meccanismi: LAB.mecStore ? LAB.mecStore.data.items : {}, file: file() });
const tutti = ex => { const L = MI.elenco(PI.st, altro()); return ex ? L.filter(x => x.ex === ex) : L; };
const trova = id => tutti().find(x => x.id === id);
const salva = f => { f(M()); PI.save(); ridisegna(); if (window.ALBERO) window.ALBERO.disegna(); };

/* ---------- gli appunti salvati nelle cartelle (APPUNTI SESSIONI) ---------- */
async function cerca() {
  const g = G(); if (!g || !g.fsOk()) return; const o = [];
  for (const v of window.DATI.voci()) if (v.x.cartella && E[v.k]) { const b = g.exDir(v.k) + '/APPUNTI SESSIONI';
    for (const [d, ty] of [[b, 'sessione'], [b + '/Chat', 'chat']]) { let L = []; try { L = await g.desk().fs.readdir(d); } catch (e) { continue; }
      for (const x of L) if (!x.isDirectory && /\.md$/i.test(x.name)) { const p = d + '/' + x.name; let at = (x.name.match(/^\d{4}-\d\d-\d\d/) || [''])[0]; if (!at) try { at = new Date((await g.desk().fs.stat(p)).mtimeMs).toISOString(); } catch (e) { /* senza data */ } o.push({ id: p, name: x.name, ex: v.k, at, path: p, ty }); } } }
  const cambia = JSON.stringify(o) !== JSON.stringify(trovati); trovati = o; if (cambia) { ridisegna(); if (window.ALBERO) window.ALBERO.disegna(); }
}

/* ---------- aprire ---------- */
let scritto = '';   // appunto aperto nell'editor
function apri(id) {
  const t = id.slice(0, 2), k = id.slice(3), g = G();
  if (t === 'sc' && window.FOGLIOUI && window.FOGLIOUI.stato() && window.FOGLIOUI.stato().id === k) { window.FOGLIOUI.apri(k); return; }
  if (t === 'sc') { scritto = k; const x = M().scritti[k], ex = x && x.ex; if (!viste.some(v => v.box.isConnected && !v.box.closest('[hidden]') && (!v.ex || v.ex === ex))) location.hash = ex && voce(ex) ? indirizzo(ex) : 'profilo/galleria'; ridisegna(); return; }
  if (t === 'sk') { location.hash = 'schemi/' + k; return; }
  if (t === 'tb') { location.hash = 'tabelle/' + k; return; }
  if (t === 'rl') { location.hash = 'aula/' + k; return; }
  if (t === 'am') { if (window.MANOUI) window.MANOUI.apri(k); return; }
  if (t === 'nt') { if (g) g.viewFile(k); return; }
  if (t === 'nf') { const f = file().find(x => (x.path || x.id) === k); if (!f || !g) return; if (f.path && g.fsOk()) g.viewFile(f.path); else if (f.text) g.viewNote(f.name, f.text); else dice(T('Questo file è nella cartella del computer: aprilo dall\'app installata.')); return; }
  if (t === 'lz') { location.hash = 'spiega'; setTimeout(() => window.LEZIONEUI && window.LEZIONEUI.modifica(k), 60); return; }
  if (t === 'fg') { if (PI.lavori.di(k)) location.hash = window.LAVORI.href(k, 'foglietti').slice(1); else { location.hash = 'foglietti'; setTimeout(() => window.FOGLIETTIUI && window.FOGLIETTIUI.monta($('fgHost'), k), 60); } return; }
  if (t === 'mz') { location.hash = 'flash'; setTimeout(() => { const s = $('fcEx'), o = s && [...s.options].find(z => z.value === k || padre(z.value) === k); if (o) { s.value = o.value; s.dispatchEvent(new Event('change', { bubbles: true })); } }, 60); return; }
  if (t === 'di') { location.hash = window.LAVORI.href(k, 'diario').slice(1); return; }
  if (t === 'sm') { location.hash = 'esame/' + encodeURIComponent(k) + '/prove'; return; }
  if (t === 'me') { location.hash = 'meccanismi'; setTimeout(() => { const b = document.querySelector(`[data-open="${CSS.escape(k)}"]`); if (b) b.click(); }, 60); }
}
const indirizzo = k => (window.LAVORI.valido(k) ? window.LAVORI.href(k, 'miei') : window.ESAME.href(k, 'miei')).slice(1);

/* ---------- «Salva in…» ---------- */
function vociCartelle(tranne) {
  const m = M(), giro = (su, ex) => MI.figlie(m, su, su ? null : ex).filter(c => c.id !== tranne).flatMap(c => [[c.id, MI.strada(m, c.id)], ...giro(c.id)]);
  const exs = [...new Set(Object.values(m.cart).filter(c => c && !c.via && !c.su).map(c => c.ex))];
  return exs.map(ex => ({ t: ex ? nome(ex) || ex : T('Fuori dagli esami'), voci: giro('', ex) })).filter(g => g.voci.length);
}
async function salvaIn(id) {
  const x = trova(id); if (!x) return dice(T('Prima salva il lavoro, poi scegli la cartella.'));
  const p = MI.postoDi(M(), id), r = await window.CHIEDI({ titolo: 'Salva in…', testo: '', percorsi: [['Lavoro', x.n]], campi: [
    { k: 'c', t: 'Cartella', tipo: 'scelta', v: p.c || (MI.viva(M(), M().ultima) ? M().ultima : ''), voci: [['', 'Senza cartella'], ...vociCartelle()] },
    { k: 'nuova', t: 'Oppure una cartella nuova', max: 80 }, ...(p.c ? [{ k: 'anche', t: 'Lascialo anche dov\'è adesso (è sempre lo stesso lavoro)', tipo: 'si' }] : [])], si: 'Salva' });
  if (!r) return; const ora = Date.now();
  salva(m => { const c = r.nuova ? MI.nuovaCartella(m, { n: r.nuova, su: '', ex: x.ex }, nid(), ora) : r.c; MI.metti(m, id, c, ora, r.anche && c); if (r.anche && c) m.ultima = c; });
  const c = r.nuova ? r.nuova : r.c ? MI.strada(M(), r.c) : T('Senza cartella'); dice(T('Salvato in') + ' «' + c + '».');
}
async function cartella(id, su, ex) {   // nuova (id vuoto) o da cambiare
  const c = id && MI.viva(M(), id), r = await window.CHIEDI({ titolo: c ? 'Cartella' : 'Nuova cartella', campi: [{ k: 'n', t: 'Nome', max: 80, v: c ? c.n : '' }, { k: 'c', t: 'Colore', tipo: 'color', v: (c && c.c) || (voce(ex) || {}).c || '#7048e8' }, ...(c ? [{ k: 'su', t: 'Dentro', tipo: 'scelta', v: c.su, voci: [['', 'In cima'], ...vociCartelle(id)] }] : [])], si: c ? 'Salva' : 'Crea', controlla: x => (x.n ? '' : 'Scrivi un nome.') });
  if (!r) return; salva(m => { if (c) { m.cart[id].n = r.n; m.cart[id].c = r.c; m.cart[id].ts = Date.now(); if (r.su !== c.su) MI.spostaCartella(m, id, r.su, Date.now()); } else MI.nuovaCartella(m, { n: r.n, c: r.c, su, ex }, nid(), Date.now()); });
}
async function togliCartella(id) {
  if (!await window.CHIEDI({ titolo: 'Eliminare questa cartella?', testo: 'I lavori non si eliminano: tornano in «Senza cartella».', percorsi: [['Cartella', MI.strada(M(), id)]], si: 'Elimina la cartella', pericolo: 1 })) return;
  salva(m => MI.togliCartella(m, id, Date.now()));
}

/* ---------- la pagina ---------- */
const viste = [], F = { ex: '', tipo: '', q: '' }, quanti = {};
const riga = (x, cart) => { const p = MI.postoDi(M(), x.id), v = voce(x.ex), f = stato.file[x.id] || (x.file && x.file.path), S = stato.cambiati.includes(x.id);
  return `<li class="mlr" draggable="true" data-ml="${H(x.id)}" style="--c:${H((v && v.c) || '#999')}"><button type="button" class="mln" data-mlapri="${H(x.id)}"><b translate="no">${H(x.n || T('Senza esame'))}</b><span class="small mut">${H(T(MI.TIPI[x.tipo]))}${v ? ` · <span translate="no">${H(v.n)}</span>` : ''}${x.at ? ' · ' + H(x.at.split('-').reverse().join('/')) : ''}${cart && p.c !== cart ? ' · ' + H(T('collegamento')) : ''}</span></button>
    <span class="mlb"><button type="button" class="btn sm" data-condividi="mi:${H(x.id)}">${H(T('Condividi'))}</button><button type="button" class="btn sm" data-salvain="${H(x.id)}">${H(T('Salva in…'))}</button>${window.VERSIONIUI && window.VERSIONIUI.ha(x.id) ? `<button type="button" class="btn sm" data-versioni="${H(x.id)}">${H(T('Versioni'))}</button>` : ''}${f ? `<button type="button" class="btn sm" data-mlfile="${H(f)}">${H(T('Mostra il file'))}</button>` : ''}${cart && p.c !== cart ? `<button type="button" class="btn sm" data-mlvia="${H(cart)}">${H(T('Togli da qui'))}</button>` : ''}</span>
    ${S ? `<div class="mlcam"><p class="small">${H(T('Il file sul computer è cambiato fuori dall\'app. Quale tengo?'))}</p><div class="row"><button type="button" class="btn sm" data-mltieni="file">${H(T('Quello sul computer'))}</button><button type="button" class="btn sm" data-mltieni="app">${H(T('Quello dell\'app'))}</button></div><p class="small mut">${H(T('L\'altro non si perde: resta accanto, con un altro nome.'))}</p></div>` : ''}</li>`; };
const lista = (L, cart, k) => { const q = quanti[k] || 60; return `<ul class="mll">${L.slice(0, q).map(x => riga(x, cart)).join('')}</ul>${L.length > q ? `<button type="button" class="btn sm" data-mlaltri="${H(k)}">${H(T('Mostra gli altri'))} (${L.length - q})</button>` : ''}`; };
function blocco(c, L) {
  const D = MI.dentro(M(), c.id, L), S = MI.figlie(M(), c.id);
  return `<details class="mlc" data-mlc="${H(c.id)}" style="--c:${H(c.c || '#999')}"${chiuse.has(c.id) ? '' : ' open'}><summary><i></i><b translate="no">${H(c.n)}</b> <small class="mut">${D.length}</small></summary><div class="row mlcb"><button type="button" class="btn sm" data-mlcmod="${H(c.id)}">${H(T('Nome e colore'))}</button><button type="button" class="btn sm" data-mlcnuova="${H(c.id)}">${H(T('Cartella dentro questa'))}</button><button type="button" class="btn sm" data-mlcvia="${H(c.id)}">${H(T('Elimina la cartella'))}</button></div>
    ${D.length ? lista(D, c.id, 'c:' + c.id) : `<p class="small mut">${H(T('Vuota: trascina qui un lavoro, oppure usa «Salva in…».'))}</p>`}${S.map(x => blocco(x, L)).join('')}</details>`;
}
const chiuse = new Set();
function permessoHtml(ex) {
  if (!ce() || !stato.letto || (window.NS_INFO && window.NS_INFO.isExample)) return '';
  const dato = ex ? (typeof stato.esami[ex] === 'boolean' ? stato.esami[ex] : stato.tutti) : stato.tutti, cart = !ex || (window.CARTELLE && window.CARTELLE.cartelleDi(ex).some(c => !c.modulo));
  if (typeof dato === 'boolean') return `<p class="small mut mlp">${H(T(!dato ? 'I file di questi lavori stanno nella cartella dei dati di Memoria.' : cart ? 'Questi lavori sono anche file, nella sottocartella «Memoria» della cartella scelta.' : 'Quando scegli una cartella nel Materiale, i file vanno lì.'))} <button type="button" class="btn sm" data-mlperm="${dato ? 'no' : 'si'}" data-mlpk="${H(ex || 'tutti')}">${H(T(dato ? 'Non scrivere più lì' : 'Mettili nella cartella'))}</button></p>`;
  if (!cart) return '';
  return `<div class="card mlp"><p>${H(T(ex ? 'Vuoi questi lavori anche come file nella cartella scelta?' : 'Vuoi i tuoi lavori anche come file nelle cartelle degli esami?'))}</p><p class="small mut">${H(T('Memoria crea la sottocartella «Memoria» e scrive solo lì. I tuoi file non si toccano. Puoi cambiare idea quando vuoi.'))}</p><div class="row">${ex ? `<button type="button" class="btn pri" data-mlperm="si" data-mlpk="${H(ex)}">${H(T('Sì, qui'))}</button>` : ''}<button type="button" class="btn${ex ? '' : ' pri'}" data-mlperm="si" data-mlpk="tutti">${H(T('Sì, per tutti'))}</button><button type="button" class="btn" data-mlperm="no" data-mlpk="${H(ex || 'tutti')}">${H(T('No, tienili nella cartella di Memoria'))}</button></div></div>`;
}
function editor(box) {
  const x = M().scritti[scritto]; if (!x || x.via) { scritto = ''; return false; }
  const L = window.DATI.voci().map(v => [v.k, v.x.n]).concat(PI.lavori.tutti().map(l => [l.id, l.n]));
  box.innerHTML = `<form class="mle" data-mle="${H(scritto)}"><div class="row"><button type="button" class="btn sm" data-mlind="1">← ${H(T('Tutti i lavori'))}</button>${window.FOGLIOUI ? `<button type="button" class="btn sm" data-foglio="sc:${H(scritto)}">${H(T('Apri accanto'))}</button>` : ''}<button type="button" class="btn sm" data-condividi="mi:sc:${H(scritto)}">${H(T('Condividi'))}</button><button type="button" class="btn sm" data-versioni="sc:${H(scritto)}">${H(T('Versioni'))}</button><button type="button" class="btn sm" data-salvain="sc:${H(scritto)}">${H(T('Salva in…'))}</button><button type="button" class="btn sm" data-mldetta="1">${H(T('Detta'))}</button><button type="button" class="btn sm" data-mlscvia="1">${H(T('Elimina'))}</button><span class="small mut" role="status" data-mlsal="1"></span></div>
    <label class="small">${H(T('Titolo'))}<input name="n" maxlength="160" value="${H(x.n)}"></label>
    <label class="small">${H(T('Per'))} <select name="ex"><option value="">${H(T('Nessuno'))}</option>${L.map(([k, n]) => `<option value="${H(k)}" translate="no"${k === x.ex ? ' selected' : ''}>${H(n)}</option>`).join('')}</select></label>
    <label class="small">${H(T('Testo'))}<textarea name="testo" rows="18" maxlength="${MI.MAXT}">${H(x.testo)}</textarea></label>${window.ARRIVO ? window.ARRIVO.allegati('sc:' + scritto, x.all) : ''}</form>${window.TABELLESTUDIO ? window.TABELLESTUDIO.sotto('sc:' + scritto) : ''}`;
  return true;
}
function disegna(box, o) {
  const ex = (o && o.ex) || ''; let v = viste.find(x => x.box === box); if (!v) { v = { box, ex }; viste.push(v); eventi(box); } v.ex = ex;
  if (!stato.letto && ce()) leggiStato(); if (!cercati) { cercati = true; cerca(); }
  const e = scritto && M().scritti[scritto]; if (e && (!ex || e.ex === ex)) { if (box.querySelector('[data-mle="' + scritto + '"]')) return; if (editor(box)) return; }
  const tut = tutti(ex), q = F.q.trim().toLowerCase(), L = ex ? tut : tut.filter(x => (!F.ex || x.ex === F.ex) && (!F.tipo || x.tipo === F.tipo) && (!q || (x.n + ' ' + nome(x.ex)).toLowerCase().includes(q)));
  const filtri = !ex && (F.ex || F.tipo || q), fuori = document.activeElement && box.contains(document.activeElement) && document.activeElement.dataset.mlf;
  const radici = ex ? MI.figlie(M(), '', ex) : MI.figlie(M(), '').filter(c => !F.ex || c.ex === F.ex), exs = [...new Set(tut.map(x => x.ex).filter(Boolean))], tipi = [...new Set(tut.map(x => x.tipo))];
  const sparsi = MI.sparsi(M(), L), altrove = ex ? L.filter(x => { const c = MI.postoDi(M(), x.id).c, y = c && MI.viva(M(), c); return y && y.ex !== ex; }) : [];
  box.innerHTML = `${ex ? '' : `<div class="row mlf"><input data-mlf="q" type="search" value="${H(F.q)}" placeholder="${H(T('Cerca nei titoli'))}" aria-label="${H(T('Cerca nei titoli'))}"><label class="small">${H(T('Per'))} <select data-mlf="ex"><option value="">${H(T('Tutto'))}</option>${exs.map(k => `<option value="${H(k)}" translate="no"${k === F.ex ? ' selected' : ''}>${H(nome(k) || k)}</option>`).join('')}</select></label><label class="small">${H(T('Tipo'))} <select data-mlf="tipo"><option value="">${H(T('Tutto'))}</option>${tipi.map(k => `<option value="${k}"${k === F.tipo ? ' selected' : ''}>${H(T(MI.TIPI[k]))}</option>`).join('')}</select></label></div>`}
    <div class="row mla"><button type="button" class="btn pri" data-mlnuovo="1">${H(T('Scrivi un appunto'))}</button>${window.AULAUI ? `<button type="button" class="btn" data-au="nuova" data-auex="${H(ex || '')}">${H(T('Sono a lezione'))}</button>` : ''}<button type="button" class="btn" data-mlcnuova="">${H(T('Nuova cartella'))}</button><label class="btn">${H(T('Apri un file di Memoria'))} <input type="file" accept=".memoria,.json,application/json" data-cndapri="1" hidden></label>${window.ARRIVO ? window.ARRIVO.pulsante('') : ''}</div>${permessoHtml(ex)}
    ${filtri ? (L.length ? lista(L, '', 'f') : `<p class="mut">${H(T('Niente con questi filtri.'))}</p>`) : `${radici.map(c => blocco(c, ex ? tutti() : L)).join('')}
    <section class="mlc mls" data-mlc=""><h3>${H(T('Senza cartella'))} <small class="mut">${sparsi.length}</small></h3>${sparsi.length ? lista(sparsi, '', 's:' + ex) : `<p class="small mut">${H(T(L.length ? 'Tutto è in una cartella.' : 'Qui compare quello che fai: appunti, lezioni, foglietti, flashcard, note di lettura.'))}</p>`}</section>${altrove.length ? `<section class="mls"><h3>${H(T('In cartelle fuori da qui'))}</h3>${lista(altrove, '', 'a:' + ex)}</section>` : ''}`}`;
  if (fuori) { const c = box.querySelector(`[data-mlf="${fuori}"]`); if (c) { c.focus(); if (c.setSelectionRange && fuori === 'q') c.setSelectionRange(c.value.length, c.value.length); } }
}
function ridisegna() { for (let i = viste.length; i--;) if (!viste[i].box.isConnected) viste.splice(i, 1); for (const v of viste) if (!v.box.closest('[hidden]')) disegna(v.box, v); }

// il segno di quello che ha scritto l'IA (web/foglio.js) segue il testo anche qui
const segnoIA = (x, testo) => { if (!x.ia || !window.FOGLIO) return; const ia = window.FOGLIO.sposta(x.ia, x.testo, testo); if (ia.length) x.ia = ia; else delete x.ia; };
// lo stesso appunto si scrive in un posto solo: se si apre come foglio, qui si chiude
function lascia(id) { if (scritto !== id) return; for (const v of viste) { const f = v.box.querySelector('.mle'); if (f) salvaScritto(f, true); } scritto = ''; ridisegna(); }
let tieni = null;
function salvaScritto(f, subito) {
  clearTimeout(tieni); const id = f.dataset.mle, fai = () => { const x = M().scritti[id]; if (!x || x.via) return; const n = f.elements.n.value.trim() || 'Appunto', testo = f.elements.testo.value, ex = f.elements.ex.value; if (x.n === n && x.testo === testo && x.ex === ex) return; segnoIA(x, testo); Object.assign(x, { n, testo, ex, ts: Date.now(), at: PI.today() }); PI.save(); const s = f.querySelector('[data-mlsal]'); if (s) s.textContent = T('Salvato.'); if (window.ALBERO) window.ALBERO.disegna(); };
  if (subito) fai(); else tieni = setTimeout(fai, 700);
}
function eventi(box) {
  const ex = () => (viste.find(v => v.box === box) || {}).ex || '';
  box.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b || !box.contains(b)) return; const d = b.dataset, li = b.closest('[data-ml]'), id = li && li.dataset.ml;
    if (d.mlapri) apri(d.mlapri);
    else if (d.mlfile) api('shell/open', { path: d.mlfile, reveal: true }).catch(er => dice(T(er.message)));
    else if (d.mlvia) salva(m => MI.togliDa(m, id, d.mlvia, Date.now()));
    else if (d.mlaltri) { quanti[d.mlaltri] = (quanti[d.mlaltri] || 60) + 200; ridisegna(); }
    else if (d.mlcmod) cartella(d.mlcmod);
    else if (d.mlcnuova != null) cartella('', d.mlcnuova, d.mlcnuova ? M().cart[d.mlcnuova].ex : ex() || F.ex);
    else if (d.mlcvia) togliCartella(d.mlcvia);
    else if (d.mlnuovo) { scritto = nuovo({ ex: ex() || F.ex }); ridisegna(); const t = box.querySelector('[name=n]'); if (t) { t.focus(); t.select(); } }
    else if (d.mlind) { salvaScritto(b.form || box.querySelector('.mle'), true); scritto = ''; ridisegna(); }
    else if (d.mldetta) { const t = box.querySelector('[name=testo]'); PI.dictate(t, on => { b.textContent = on ? T('Ferma dettatura') : T('Detta'); if (!on) salvaScritto(t.form, true); }).catch(() => dice(T('La dettatura non è disponibile qui: scrivi il testo.'))); }
    else if (d.mlscvia) { const k = scritto; if (!await window.CHIEDI({ titolo: 'Eliminare questo appunto?', testo: 'Se c\'è anche come file sul computer, quel file resta.', percorsi: [['Appunto', M().scritti[k].n]], si: 'Elimina', pericolo: 1 })) return; clearTimeout(tieni); scritto = ''; salva(m => { m.scritti[k] = { via: Date.now(), ts: Date.now() }; }); }
    else if (d.mltieni) risolvi(id, d.mltieni);
    else if (d.mlperm) { try { const r = await api('miei/permesso', { k: d.mlpk, ok: d.mlperm === 'si' }); PI.nuovoProfilo(r.profilo); inviati.clear(); await leggiStato(); await sincronizza(); } catch (er) { dice(T(er.message)); } }
  });
  box.addEventListener('input', e => { if (e.target.closest('.mle')) salvaScritto(e.target.form); else if (e.target.dataset.mlf) { F[e.target.dataset.mlf] = e.target.value; ridisegna(); } });
  box.addEventListener('submit', e => { if (e.target.matches('.mle')) { e.preventDefault(); salvaScritto(e.target, true); } });
  box.addEventListener('focusout', e => { const f = e.target.closest && e.target.closest('.mle'); if (f) salvaScritto(f, true); });
  box.addEventListener('toggle', e => { const k = e.target.dataset && e.target.dataset.mlc; if (k) { if (e.target.open) chiuse.delete(k); else chiuse.add(k); } }, true);
  // trascinare una riga in una cartella; dalla tastiera e dal telefono c'è «Salva in…»
  box.addEventListener('dragstart', e => { const r = e.target.closest && e.target.closest('[data-ml]'); if (r && e.dataTransfer) { e.dataTransfer.setData('text/x-memoria-lavoro', r.dataset.ml); e.dataTransfer.effectAllowed = 'move'; } });
  const su = e => { const z = e.target.closest && e.target.closest('[data-mlc]'); return z && e.dataTransfer && [...e.dataTransfer.types].includes('text/x-memoria-lavoro') ? z : null; };
  box.addEventListener('dragover', e => { const z = su(e); for (const x of box.querySelectorAll('.mlsu')) if (x !== z) x.classList.remove('mlsu'); if (z) { e.preventDefault(); z.classList.add('mlsu'); } });
  box.addEventListener('drop', e => { const z = su(e); if (!z) return; e.preventDefault(); const id = e.dataTransfer.getData('text/x-memoria-lavoro'); if (id) salva(m => MI.metti(m, id, z.dataset.mlc, Date.now())); });
  box.addEventListener('dragend', () => { for (const x of box.querySelectorAll('.mlsu')) x.classList.remove('mlsu'); });
}
function nuovo(o) { const id = nid(); M().scritti[id] = { n: o.n || T('Appunto senza titolo'), testo: String(o.testo || '').slice(0, MI.MAXT), ex: o.ex || '', uid: o.uid || '', at: PI.today(), ts: Date.now() }; PI.save(); return id; }

/* ---------- i file veri ---------- */
const inviati = new Map(); let gira = false, ancora = false, tm = null;
const h32 = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36) + ':' + s.length; };
// quello che serve per riaprirlo in Memoria e continuare
function dati(x) {
  const k = x.id.slice(3), st = PI.st; let d = null;
  if (x.tipo === 'sk') { const { ts, at, ...r } = (st.miei.schemi || {})[k] || {}; d = r; }
  if (x.tipo === 'tb') { const { ts, at, ...r } = (st.miei.tabelle || {})[k] || {}; d = r; }
  if (x.tipo === 'lz' && window.LEZIONEUI) { d = window.LEZIONEUI.lezioneDi(st.lezioniMie[k]); if (d) delete d.creato; }
  if (x.tipo === 'fg' && window.FOGLIETTI) { d = window.FOGLIETTI.esporta(st.fogli, k, ''); if (d) delete d.creato; }
  if (x.tipo === 'mz') d = Object.values(st.cards || {}).filter(c => c && !c.del && c.q && (c.ex ? padre(c.ex) : 'senza') === k).map(c => ({ q: c.q, a: c.a }));
  return { tipo: 'memoria-lavoro', v: 1, che: x.tipo, nome: x.n, testo: d ? '' : MI.testo(st, x, altro()), dati: d };
}
async function manda(x, piu) {
  const testo = MI.testo(PI.st, x, altro()); if (!testo.trim()) return null; const d = dati(x), h = h32(x.n + '|' + x.ex + '|' + testo + JSON.stringify(d)); if (!piu && inviati.get(x.id) === h) return null;
  const r = await api('miei/scrivi', Object.assign({ id: x.id, ex: x.ex, gruppo: MI.GRUPPI[x.tipo], nome: x.n || T('Senza esame'), testo, dati: d }, piu));
  if (r.cambiato) { if (!stato.cambiati.includes(x.id)) { stato.cambiati.push(x.id); dice(T('Un file è cambiato fuori dall\'app: scegli quale tenere in «I miei lavori».')); ridisegna(); } return r; }
  if (!r.manca) inviati.set(x.id, h); if (r.percorso && r.scritto) stato.file[x.id] = r.percorso; return r;
}
async function sincronizza() {
  if (!ce() || (window.NS_INFO && window.NS_INFO.isExample)) return; if (gira) { ancora = true; return; } gira = true; let n = 0;
  try { for (const x of tutti()) if (MI.GRUPPI[x.tipo] && !stato.cambiati.includes(x.id)) { const r = await manda(x); if (r && r.scritto) n++; } }
  catch (e) { const t = T(e.message || String(e)); if (t !== sincronizza.detto) { sincronizza.detto = t; dice(t); } }
  finally { gira = false; if (ancora) { ancora = false; piuTardi(); } }
  if (n) ridisegna();
}
const piuTardi = () => { clearTimeout(tm); tm = setTimeout(sincronizza, 4000); };
async function leggiStato() { stato.letto = true; if (!ce()) return; try { const r = await api('miei/stato', {}); stato.tutti = r.tutti; stato.esami = r.esami || {}; stato.file = r.file || {}; await controlla(true); ridisegna(); } catch (e) { stato.letto = false; } }
async function controlla(zitto) { if (!ce() || !stato.letto) return; try { const r = await api('miei/controlla', {}), L = r.cambiati.map(x => x.id).filter(trova), piu = L.some(x => !stato.cambiati.includes(x)); stato.cambiati = L; if (piu && !zitto) { dice(T('Un file è cambiato fuori dall\'app: scegli quale tenere in «I miei lavori».')); ridisegna(); } } catch (e) { /* si riprova tornando alla finestra */ } }
async function risolvi(id, quale) {
  const x = trova(id); if (!x) return;
  try {
    const sc = x.tipo === 'sc', r = await manda(x, { tieni: quale, importa: sc && quale === 'file' });
    if (sc && quale === 'file' && r && r.testo != null) { const s = M().scritti[id.slice(3)], v = nuovo({ n: s.n + ' - ' + T('versione dell\'app'), testo: s.testo, ex: s.ex }); M().scritti[v].ts = Date.now(); segnoIA(s, r.testo.slice(0, MI.MAXT)); s.testo = r.testo.slice(0, MI.MAXT); s.ts = Date.now(); PI.save(); }
    stato.cambiati = stato.cambiati.filter(z => z !== id); ridisegna(); piuTardi();
  } catch (e) { dice(T(e.message)); }
}
window.addEventListener('piano-update', () => { piuTardi(); if (!scritto) ridisegna(); });
window.addEventListener('focus', () => controlla());
window.addEventListener('hashchange', () => { if (/^#(profilo\/)?galleria/.test(location.hash)) setTimeout(ridisegna, 0); });
setTimeout(() => leggiStato().then(piuTardi), 1500);

/* ---------- nel menu ---------- */
function nodi(ex) {
  const m = M(), L = tutti(ex), T0 = tutti(), n = x => ({ id: 'w:' + ex + ':' + x.id, t: x.n || T(MI.TIPI[x.tipo]), mio: 1, ico: 'file', nota: '', fai: () => apri(x.id), lav: x.id });
  const c = y => ({ id: 'wc:' + y.id, t: y.n, mio: 1, ico: 'cartella', pigro: 1, colore: y.c, fai: () => { if (window.ALBERO) window.ALBERO.apri('wc:' + y.id, 1); }, figli: () => MI.figlie(m, y.id).map(c).concat(MI.dentro(m, y.id, T0).map(n)) });
  const S = MI.sparsi(m, L), o = MI.figlie(m, '', ex).map(c).concat(S.slice(0, 60).map(n));
  if (S.length > 60) o.push({ id: 'a:lav:' + ex, t: T('Mostra gli altri') + ' (' + (S.length - 60) + ')', mio: 1, azione: 1, fai: () => { location.hash = indirizzo(ex); } });
  return o.concat([{ id: 'a:appunto:' + ex, t: 'Scrivi un appunto', azione: 1, fai: () => { const id = nuovo({ ex }); apri('sc:' + id); } }]);
}
// «Salva in…» ovunque: un pulsante con data-salvain="<codice del lavoro>"
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-salvain]'); if (b) { e.preventDefault(); if (b.closest('.mle')) salvaScritto(b.closest('.mle'), true); let id = b.dataset.salvain; if (id === 'mz:?') id = 'mz:' + (padre($('fcEx').value) || 'senza'); if (id === 'nt:?') id = 'nt:' + ((G() && G().vw && G().vw.path()) || ''); salvaIn(id); } });
const PL = window.PAGINA_LAVORO; if (PL && PL.registra) for (const t of ['progetto', 'percorso', 'tesi', 'concorso']) PL.registra(t, 'miei', (pan, id) => { pan.innerHTML = '<div></div>'; disegna(pan.firstChild, { ex: id }); });
const profilo = LAB.show_profilo; LAB.show_profilo = (...a) => { if (profilo) profilo(...a); const b = $('mlTutti'); if (b) disegna(b, {}); };
window.MIEIUI = { permesso: async (k, ok) => { const r = await api('miei/permesso', { k, ok }); PI.nuovoProfilo(r.profilo); inviati.clear(); await leggiStato(); await sincronizza(); }, testo: x => MI.testo(PI.st, x, altro()), lascia, disegna, ridisegna, nodi, apri, salvaIn, nuovo, tutti, trova, sincronizza, controlla, dati, stato: () => stato, altro };
if (/^#(profilo|galleria)/.test(location.hash)) LAB.show_profilo();
})();
