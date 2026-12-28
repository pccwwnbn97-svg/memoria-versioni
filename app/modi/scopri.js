/* Modalità Curiosi (PLAN-6, punto 8): niente più pagina unica «Scopri». Tutto sta nelle pagine di tutti:
   - Home: la domanda del giorno (anche senza IA, dalle domande pronte di web/dati/domande.js), un ricordo
     («Tre mesi fa…», si spegne con un clic) e la prossima tappa.
   - Percorsi (terza voce, #miei-percorsi): schede Tappe, Libri video e link, Da riprendere. Le tappe si scrivono
     a mano; con l'IA arrivano 5 tappe da correggere. Una domanda facoltativa per tappa.
   - Esplora: la tavola a sorpresa.
   - Profilo: interessi e diario delle scoperte; una scoperta diventa flashcard, nota o tappa.
   I dati di prima (archivio lab/scopri) passano al nuovo una volta, con una copia di sicurezza (web/curioso.js).
   I giorni di fila non si mostrano più, ma restano nell'archivio. #scopri porta ai Percorsi. */
(function () {
const L = window.LAB, PI = window.PIANO, C = window.CURIOSO, LV = window.LAVORI, PL = window.PAGINA_LAVORO;
if (!L || L.mode !== 'curioso' || !PI || !C || !LV) return;
const H = L.H, $ = id => document.getElementById(id);
const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
const PR = window.NS_PROFILE || {};
const PRONTE = window.DOMANDE || [];
/* temi proposti; se ne possono aggiungere di propri (un hobby, una professione, un'epoca storica…) */
const TEMI = ['il cervello e la mente', 'lo spazio e l\'universo', 'la fisica di tutti i giorni', 'la chimica in cucina', 'il corpo umano e la medicina', 'l\'evoluzione e gli animali', 'le piante e la natura', 'il clima e l\'ambiente', 'la matematica e i giochi', 'la tecnologia e l\'informatica', 'l\'intelligenza artificiale', 'la psicologia e le decisioni', 'la storia della scienza', 'la storia e le civiltà', 'l\'arte e la percezione', 'la musica e il suono', 'le lingue e le parole', 'l\'economia di tutti i giorni', 'la filosofia e le grandi domande', 'lo sport e il movimento'];
const pad = n => String(n).padStart(2, '0');
/* «Leggi anche» (web/leggianche.js): poche pagine da Wikipedia e dai siti del tema, con la provenienza.
   Si salvano fra le scoperte o come «Link» in un percorso. LA tiene le pagine mostrate, per i pulsanti. */
const LA = {};
const LING = () => (window.I18N && window.I18N.lang) || 'it';
function laHtml(chiave, pagine, propostaSito) {
  const LG = window.LEGGIANCHE; if (!LG || !pagine.length) return '';
  LA[chiave] = pagine; const P = percorsi();
  return `<div class="leggianche"><h3 class="small">${H(T('Leggi anche'))}</h3><ul class="lvlist">${pagine.map((p, i) => `<li><span><a href="${H(p.url)}" target="_blank" rel="noopener">${H(p.ricerca ? T('Cerca su Wikipedia') + ': ' + p.t : p.t)}</a><br><small class="mut">${H(LG.provenienza(p))}</small></span>
    <span class="row small"><button type="button" class="lnk" data-la="${H(chiave)}:${i}:sc">${H(T('Salva nelle scoperte'))}</button>${P.length ? `<select data-lapc="${H(chiave)}:${i}" aria-label="${H(T('Aggiungi a un percorso'))}"><option value="">${H(T('Aggiungi a un percorso'))}</option>${P.map(x => `<option value="${H(x.id)}">${H(x.n)}</option>`).join('')}</select>` : ''}</span></li>`).join('')}</ul>
    ${propostaSito ? `<p class="small mut">${H(T('Per questo interesse non c\'è ancora una fonte sua: puoi aggiungere un sito che conosci in Articoli › I miei siti.'))} <a href="#articoli/siti">${H(T('Aggiungi un sito'))}</a></p>` : ''}<p class="small mut" data-lamsg="${H(chiave)}" aria-live="polite"></p></div>`;
}
function laSalva(chiave, i, dove) {
  const p = (LA[chiave] || [])[+i]; if (!p) return;
  const msg = [...document.querySelectorAll("[data-lamsg]")].find(x => x.dataset.lamsg === chiave);
  if (dove === 'sc') { cambiaPiano(st => { st.scoperte = Object.assign({}, st.scoperte, { [C.nuovoK()]: { t: p.t.slice(0, 600), d: '', data: today(), url: p.url, mod: Date.now() } }); }); if (msg) msg.textContent = T('Salvata nelle scoperte'); }
  else { salvaP(dove, d => { d.tappe.push({ tipo: 'link', t: p.t.slice(0, 200), url: p.url }); }); if (msg) msg.textContent = T('Aggiunta al percorso.'); }
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-la]'); if (!b) return; const [c, i, d] = b.dataset.la.split(':'); laSalva(c, i, d); b.disabled = true; });
document.addEventListener('change', e => { const s = e.target.closest && e.target.closest('[data-lapc]'); if (!s || !s.value) return; const [c, i] = s.dataset.lapc.split(':'); laSalva(c, i, s.value); s.value = ''; });
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const today = () => ymd(new Date());
const itD = s => s ? new Date(s + 'T12:00').toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
const S = L.store('lab/scopri', () => ({ giorni: {}, oggi: null, percorsi: {}, diario: {}, interessi: [], ambito: '', scelti: false }));
const CU = () => PI.st.curioso || {};
const INT = () => (CU().interessi && CU().interessi.length ? CU().interessi : Array.isArray(S.data.interessi) && S.data.interessi.length ? S.data.interessi : Array.isArray(PR.interessi) ? PR.interessi : []);
const ambito = () => String(CU().ambito || S.data.ambito || PR.ambito || '').trim();
const chiDice = () => ambito() ? ` La persona studia o lavora in: «${ambito()}»: quando è naturale, collega la spiegazione a quello che conosce già, senza forzare.` : '';
const mark = () => { if (!S.data.giorni[today()]) { S.data.giorni[today()] = 1; S.save(); } };   // dato tenuto, non più mostrato
const percorsi = () => PI.lavori.tutti('percorso').sort((a, b) => (b.mod || 0) - (a.mod || 0));
const datiP = id => Object.assign({ tappe: [], note: {} }, PI.lavori.dati(id));
const salvaP = (id, f) => { const d = datiP(id); f(d); d.tappe = C.pulisciTappe(d.tappe); PI.lavori.salvaDati(id, d); if (PL && PL.corrente() === id) PL.render(); };
const cambiaPiano = f => PI.applica(f);

/* ---------- il passaggio da Scopri ---------- */
const pieno = d => !!(d && (Object.keys(d.percorsi || {}).length || Object.keys(d.diario || {}).length || (d.interessi || []).length));
let fatto = false, attese = 0;
function passa() {
  if (fatto) return;
  if (!PI.pronto || !(S.ready || !S.doc)) { if (attese++ < 120) setTimeout(passa, 250); return; }
  fatto = true;
  if (!pieno(S.data) || S.data.migrato) return;
  try { localStorage.setItem('memoria.copia-prima-dei-percorsi', JSON.stringify({ at: Date.now(), scopri: S.data, piano: PI.st })); } catch (e) { /* la copia non entra: l'archivio di prima resta comunque */ }
  cambiaPiano(st => { C.migra(S.data, st); });
  S.data.migrato = Date.now(); S.save();
}
S.on(passa);
window.addEventListener('piano-update', passa);
setTimeout(passa, 0);

/* ---------- la domanda del giorno ---------- */
const oggiQ = () => (S.data.oggi && S.data.oggi.data === today() ? S.data.oggi : null);
function qHtml() {
  const q = oggiQ();
  if (!q) return `<h2>${H(T('La domanda del giorno'))}</h2><p class="mut">${H(INT().length ? T('Una domanda sui tuoi interessi. Prima prova a indovinare.') : T('Una domanda che sorprende. Prima prova a indovinare.'))}</p>
    <div class="row"><button class="btn pri" type="button" data-cq="nuova">${H(T('Fammi la domanda'))}</button></div><p class="small mut">${H(T('Con l\'IA collegata la domanda è nuova ogni giorno; senza IA arriva dalle domande pronte.'))}</p>`;
  const ans = q.r != null;
  return `<h2>${H(T('La domanda del giorno'))}</h2><p class="sc-dom">${H(q.d)}</p>
    <div class="sc-opts">${q.o.map((o, i) => `<button class="btn${ans && i === q.g ? ' sc-ok' : ''}${ans && i === q.r && i !== q.g ? ' sc-no' : ''}" type="button" data-cqopt="${i}" ${ans ? 'disabled' : ''}>${H(o)}</button>`).join('')}</div>
    ${ans ? `<p class="sc-res">${q.r === q.g ? '✓ ' + H(T('Giusto!')) : '✗ ' + H(T('Non proprio.'))}</p><p>${H(q.s)}</p>${/^https:\/\//.test(q.fonte || '') ? `<p class="small mut">${H(T('Fonte'))}: <a href="${H(q.fonte)}" target="_blank" rel="noopener">${H(q.fonte.replace(/^https:\/\/(www\.)?/, '').split('/')[0])}</a>${/wikipedia\.org/.test(q.fonte) ? ' (' + H(T('testo CC BY-SA 4.0')) + ')' : ''}${(q.fonti2 || []).filter(f => /^https:\/\//.test(f.url)).map(f => ` · <a href="${H(f.url)}" target="_blank" rel="noopener">${H(f.n)}</a>`).join('')}${q.controllata ? ' · ' + H(T('controllata il')) + ' ' + H(q.controllata.split('-').reverse().join('/')) : ''}</p>` : ''}
      <div class="row"><button class="btn" type="button" data-cq="salva"${q.salvata ? ' disabled' : ''}>${H(T(q.salvata ? 'Salvata nelle scoperte' : 'Salva nelle scoperte'))}</button><button class="btn" type="button" data-cq="percorso">${H(T('Approfondisci con un percorso'))}</button></div>
      ${window.LEGGIANCHE ? laHtml('q', window.LEGGIANCHE.pagineDomanda(q, LING())) : ''}` : ''}`;
}
async function nuovaDomanda(msg) {
  const fall = () => { const used = new Set(C.vive(PI.st.scoperte).map(x => x.d)), mine = PRONTE.filter(x => INT().includes(x.a)); let pool = (mine.length ? mine : PRONTE).filter(x => !used.has(x.d)); if (!pool.length) pool = mine.length ? mine : PRONTE; return Object.assign({}, pool[new Date().getDate() % pool.length]); };
  let q = null;
  try {
    if (msg) msg.textContent = T('Cerco una domanda che ti sorprenda…');
    const r = await L.askJson(`Data: ${today()} · variante ${L.uid()}. Scrivi UNA domanda di curiosità, in italiano, su uno di questi temi (scegline uno a caso): ${(INT().length ? INT() : TEMI).join(', ')}.${chiDice()} Deve avere una risposta sorprendente ma vera e verificabile, con 3 opzioni di cui una sola giusta. Niente dati incerti o miti.
Rispondi solo con JSON: {"domanda":"…","opzioni":["…","…","…"],"giusta":0,"spiegazione":"3-4 frasi: perché è così, con il nome della scoperta o dell'esperimento se c'è"}`);
    if (r && typeof r.domanda === 'string' && Array.isArray(r.opzioni) && r.opzioni.length === 3 && [0, 1, 2].includes(+r.giusta)) q = { d: r.domanda, o: r.opzioni.map(String), g: +r.giusta, s: String(r.spiegazione || '') };
  } catch (e) { console.warn(e); }
  if (!q) q = fall();
  if (msg) msg.textContent = '';
  S.data.oggi = Object.assign(q, { data: today(), r: null }); S.save(); home();
}
function salvaScoperta(q) {
  const k = C.nuovoK();
  cambiaPiano(st => { st.scoperte = Object.assign({}, st.scoperte, { [k]: { t: q.d + ' → ' + q.o[q.g], d: q.d, data: today(), spieg: q.s || '', mod: Date.now() } }); });
  q.salvata = true; S.save();
}
function nuovoPercorso(titolo, tappe) {
  const id = PI.lavori.crea('percorso', { n: String(titolo).slice(0, 120), stato: 'attivo' });
  if (tappe) salvaP(id, d => { d.tappe = tappe; });
  location.hash = LV.href(id, 'tappe').slice(1);
  return id;
}

/* ---------- Home ---------- */
function prossimaTappa() {
  for (const p of percorsi()) { if (p.stato === 'concluso') continue; const t = (datiP(p.id).tappe || []).find(x => !x.fatto); if (t) return { p, t }; }
  return null;
}
function home() {
  const hv = $('v-home'); if (!hv) return;
  let sec = $('hDomanda');
  if (!sec) { sec = document.createElement('section'); sec.className = 'band hdomanda'; sec.id = 'hDomanda'; sec.innerHTML = '<div class="wrap two sc-two"><div class="card sc-q" id="scQ"></div><div class="card" id="scRic"></div></div>'; const top = hv.querySelector('header.band.top'); if (top) top.after(sec); else hv.prepend(sec); }
  $('scQ').innerHTML = qHtml() + '<p class="msg small" id="scMsg" aria-live="polite"></p>';
  const on = CU().ricordi !== false, r = on ? C.ricordo(PI.st.scoperte, today()) : null, ultime = C.vive(PI.st.scoperte).slice(0, 3);
  $('scRic').innerHTML = `<h2>${H(T('Le tue scoperte'))}</h2>
    ${r ? `<p class="sc-ricordo"><b>${H(T(r.quando))}</b> ${H(T('hai scoperto:'))} ${H(r.x.t)}</p>` : ''}
    ${ultime.length ? `<ul class="list">${ultime.map(x => `<li><span>${H(x.t)}<br><small class="mut">${H(itD(x.data))}</small></span></li>`).join('')}</ul>` : `<p class="mut small">${H(T('Ancora nessuna scoperta: salva una risposta che ti ha colpito.'))}</p>`}
    <div class="row"><a class="btn" href="#profilo">${H(T('Diario delle scoperte'))}</a>${on ? `<button class="lnk small" type="button" data-cq="ricordi-off">${H(T('Non mostrare i ricordi'))}</button>` : `<button class="lnk small" type="button" data-cq="ricordi-on">${H(T('Mostra i ricordi'))}</button>`}</div>`;
  const nx = prossimaTappa();
  const ht = $('hToday'); if (ht && !((PI.sessioniOggi && PI.sessioniOggi()) || []).length) ht.textContent = oggiQ() && oggiQ().r != null ? T('Domanda di oggi fatta. Ne arriva un\'altra domani.') : T('Oggi c\'è una domanda che ti aspetta: prova a indovinare.');
  const hn = $('hNext'); if (hn) hn.innerHTML = `<span class="lbl">${H(T('Prossima tappa'))}</span><b>${nx ? H(nx.t.t) : '—'}</b>${nx ? `<span class="small">${H(nx.p.n)}</span><a class="exlink small" href="${H(LV.href(nx.p.id, 'tappe'))}">${H(T('Apri il percorso'))}</a>` : `<a class="exlink small" href="#miei-percorsi">${H(T('Inizia un percorso'))}</a>`}`;
  const a = $('hInizia'); if (a && !((PI.sessioniOggi && PI.sessioniOggi()) || []).length) { a.href = '#miei-percorsi'; a.textContent = T('I tuoi percorsi'); }
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-cq],[data-cqopt]'); if (!b) return;
  const q = oggiQ(), msg = $('scMsg');
  if (b.dataset.cqopt != null && q) { q.r = +b.dataset.cqopt; mark(); S.save(); home(); return; }
  const k = b.dataset.cq;
  if (k === 'nuova') nuovaDomanda(msg);
  else if (k === 'salva' && q) { salvaScoperta(q); home(); }
  else if (k === 'percorso' && q) nuovoPercorso(q.d);
  else if (k === 'ricordi-off' || k === 'ricordi-on') { cambiaPiano(st => { st.curioso = Object.assign({}, st.curioso, { ricordi: k === 'ricordi-on' }); }); home(); }
});

/* ---------- schede del percorso ---------- */
const opz = (o, cur) => Object.entries(o).map(([k, v]) => `<option value="${k}"${k === cur ? ' selected' : ''}>${H(T(v))}</option>`).join('');
function domandaHtml(id, x) {
  const q = x.domanda; if (!q) return '';
  if (q.aperta) return `<p class="small"><b>${H(q.d)}</b></p><label class="small blk">${H(T('La tua risposta'))} <textarea rows="2" data-ctrisp="${H(id)}:${H(x.k)}">${H(q.risposta || '')}</textarea></label>`;
  return `<p class="small"><b>${H(q.d)}</b></p><div class="sc-opts">${q.o.map((o, j) => `<button class="btn${q.r != null && j === q.g ? ' sc-ok' : ''}${q.r === j && j !== q.g ? ' sc-no' : ''}" type="button" data-ctopt="${H(id)}:${H(x.k)}:${j}" ${q.r != null ? 'disabled' : ''}>${H(o)}</button>`).join('')}</div>`;
}
function voceHtml(id, x, i, n) {
  return `<li class="ctappa${x.fatto ? ' fatta' : ''}" data-ct="${H(x.k)}"><div class="hrow"><label><input type="checkbox" data-ctfatto="${H(id)}:${H(x.k)}"${x.fatto ? ' checked' : ''}> <b>${H(x.t)}</b></label>
    <span class="small mut">${H(T(C.TIPI[x.tipo]))}</span></div>
    ${x.url ? `<a class="small" href="${H(x.url)}" target="_blank" rel="noopener noreferrer">${H(x.url)}</a>` : ''}${x.percorso ? `<p class="small mut">${H(T('File'))}: ${H(x.percorso)}</p>` : ''}
    ${x.testo ? `<p class="small">${H(x.testo)}</p>` : ''}${x.curiosita ? `<p class="small mut">${H(T('Lo sapevi?'))} ${H(x.curiosita)}</p>` : ''}${x.nota ? `<p class="small mut">${H(x.nota)}</p>` : ''}
    ${domandaHtml(id, x)}
    <div class="row small"><button type="button" class="lnk" data-ctmod="${H(id)}:${H(x.k)}">${H(T('Rinomina'))}</button>${x.tipo === 'tappa' ? `<button type="button" class="lnk" data-ctdom="${H(id)}:${H(x.k)}">${H(T(x.domanda ? 'Cambia la domanda' : 'Aggiungi una domanda'))}</button>` : ''}
      <button type="button" class="lnk" data-ctsu="${H(id)}:${H(x.k)}"${i === 0 ? ' disabled' : ''} aria-label="${H(T('Sposta su'))}">↑</button><button type="button" class="lnk" data-ctgiu="${H(id)}:${H(x.k)}"${i === n - 1 ? ' disabled' : ''} aria-label="${H(T('Sposta giù'))}">↓</button>
      <button type="button" class="lnk" data-ctdel="${H(id)}:${H(x.k)}">${H(T('Togli'))}</button></div></li>`;
}
function tappe(pan, id) {
  const d = datiP(id), L2 = d.tappe.filter(x => x.tipo === 'tappa'), v = PI.lavori.di(id);
  pan.innerHTML = `<form class="row lvnuovo" data-ctnuova="${H(id)}" data-tipo="tappa"><input name="t" required maxlength="200" placeholder="${H(T('Nuova tappa: che cosa vuoi capire?'))}" aria-label="${H(T('Nuova tappa'))}" style="flex:1;min-width:200px"><button class="btn pri" type="submit">${H(T('Aggiungi la tappa'))}</button></form>
    <div class="row"><button class="btn" type="button" data-ctia="${H(id)}">${H(T('Prepara 5 tappe con l\'IA'))}</button><span class="small mut">${H(T('Usa l\'IA collegata: manda solo il titolo del percorso. Le tappe si correggono una per una.'))}</span></div>
    <p class="msg small" id="ctMsg" aria-live="polite"></p>
    ${L2.length ? `<ol class="lvlist ctlist">${L2.map((x, i) => voceHtml(id, x, i, L2.length)).join('')}</ol>` : `<p class="small mut">${H(T('Ancora nessuna tappa. Scrivi la prima, oppure falle preparare all\'IA.'))}</p>`}
    ${v && d.tema ? `<p class="small mut">${H(T('Tema'))}: ${H(d.tema)}</p>` : ''}`;
}
const TIPIR = { libro: 'Libro', video: 'Video', link: 'Link', file: 'File' };
function risorse(pan, id) {
  const L2 = datiP(id).tappe.filter(x => x.tipo !== 'tappa');
  pan.innerHTML = `<form class="row lvnuovo" data-ctnuova="${H(id)}"><select name="tipo" aria-label="${H(T('Tipo'))}">${opz(TIPIR, 'libro')}</select>
      <input name="t" required maxlength="200" placeholder="${H(T('Titolo'))}" aria-label="${H(T('Titolo'))}" style="flex:1;min-width:160px">
      <input name="url" maxlength="600" placeholder="${H(T('Indirizzo o cartella (facoltativo)'))}" aria-label="${H(T('Indirizzo o cartella (facoltativo)'))}" style="flex:1;min-width:160px"><button class="btn pri" type="submit">${H(T('Aggiungi'))}</button></form>
    <p class="small mut">${H(T('I file restano dove sono: qui si segna solo dove trovarli.'))}</p>
    ${L2.length ? `<ul class="lvlist ctlist">${L2.map((x, i) => voceHtml(id, x, i, L2.length)).join('')}</ul>` : `<p class="small mut">${H(T('Ancora niente: un libro, un video o un link da cui imparare.'))}</p>`}
    ${(() => { const v = PI.lavori.di(id), LG = window.LEGGIANCHE; if (!v || !LG) return ''; const r = LG.pagineInteresse(v.tema || v.n, LING()); return laHtml('pc', r.pagine, r.propostaSito); })()}`;
}
function riprendere(pan, id) {
  const d = datiP(id), N = Object.entries(d.note || {}).sort((a, b) => String(b[1].data).localeCompare(String(a[1].data)));
  const sbagliate = d.tappe.filter(x => x.domanda && x.domanda.r != null && x.domanda.r !== x.domanda.g);
  pan.innerHTML = `<form class="row lvnuovo" data-ctnota="${H(id)}"><input name="t" required maxlength="600" placeholder="${H(T('Una cosa da riprendere'))}" aria-label="${H(T('Una cosa da riprendere'))}" style="flex:1;min-width:200px"><button class="btn pri" type="submit">${H(T('Aggiungi'))}</button></form>
    ${sbagliate.length ? `<h3>${H(T('Domande da rifare'))}</h3><ul class="lvlist">${sbagliate.map(x => `<li><b>${H(x.t)}</b><span class="small">${H(x.domanda.d)}</span><button type="button" class="lnk small" data-ctrifai="${H(id)}:${H(x.k)}">${H(T('Rifai la domanda'))}</button></li>`).join('')}</ul>` : ''}
    ${N.length ? `<h3>${H(T('Note'))}</h3><ul class="lvlist">${N.map(([k, x]) => `<li><span>${H(x.t)}</span><small class="mut">${H(itD(x.data))}</small>${window.DUEMODI && window.DUEMODI.sceltaHtml ? window.DUEMODI.sceltaHtml('data-ctnotacol', id + ':' + k, x.col, true) : ''}<button type="button" class="lnk small" data-ctnotadel="${H(id)}:${H(k)}">${H(T('Fatto'))}</button></li>`).join('')}</ul>` : ''}
    ${!N.length && !sbagliate.length ? `<p class="small mut">${H(T('Niente da riprendere. Qui finiscono le note e le domande sbagliate.'))}</p>` : ''}`;
}
if (PL) { PL.registra('percorso', 'tappe', tappe); PL.registra('percorso', 'risorse', risorse); PL.registra('percorso', 'riprendere', riprendere); }
const trova = (d, k) => d.tappe.findIndex(x => x.k === k);
document.addEventListener('submit', e => {
  const f = e.target.closest && e.target.closest('[data-ctnuova],[data-ctnota],[data-cint]'); if (!f) return;
  e.preventDefault(); const F = f.elements;
  if (f.dataset.ctnuova) { const tipo = f.dataset.tipo || F.tipo.value, u = F.url ? F.url.value.trim() : ''; salvaP(f.dataset.ctnuova, d => { d.tappe.push({ tipo, t: F.t.value.trim(), url: C.urlOk(u) ? u : '', percorso: !C.urlOk(u) && tipo === 'file' ? u : '', nota: !C.urlOk(u) && tipo !== 'file' ? u : '' }); }); }
  else if (f.dataset.ctnota) salvaP(f.dataset.ctnota, d => { d.note = Object.assign({}, d.note, { [C.nuovoK()]: { t: F.t.value.trim().slice(0, 600), data: today() } }); });
  else if (f.dataset.cint != null) salvaInteressi(F);
});
document.addEventListener('change', e => {
  const c = e.target.closest && e.target.closest('[data-ctfatto],[data-ctrisp]'); if (!c) return;
  if (c.dataset.ctfatto) { const [id, k] = c.dataset.ctfatto.split(':'); salvaP(id, d => { const i = trova(d, k); if (i >= 0) d.tappe[i].fatto = c.checked; }); }
  else { const [id, k] = c.dataset.ctrisp.split(':'); salvaP(id, d => { const i = trova(d, k); if (i >= 0 && d.tappe[i].domanda) { d.tappe[i].domanda.risposta = c.value.slice(0, 600); d.tappe[i].fatto = true; } }); }
});
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-ctopt],[data-ctmod],[data-ctdom],[data-ctsu],[data-ctgiu],[data-ctdel],[data-ctia],[data-ctrifai],[data-ctnotadel],[data-scdel],[data-scfa],[data-cint-redo],[data-sctav]'); if (!b) return;
  const ds = b.dataset;
  if (ds.ctopt) { const [id, k, j] = ds.ctopt.split(':'); mark(); salvaP(id, d => { const i = trova(d, k); if (i >= 0) { d.tappe[i].domanda.r = +j; d.tappe[i].fatto = true; } }); }
  else if (ds.ctmod) { const [id, k] = ds.ctmod.split(':'), d0 = datiP(id), x = d0.tappe[trova(d0, k)]; if (!x) return; const n = prompt(T('Nuovo titolo'), x.t); if (n && n.trim()) salvaP(id, d => { d.tappe[trova(d, k)].t = n.trim(); }); }
  else if (ds.ctdom) {
    const [id, k] = ds.ctdom.split(':'), dq = prompt(T('La domanda (lascia vuoto per toglierla)'), ''); if (dq == null) return;
    if (!dq.trim()) { salvaP(id, d => { delete d.tappe[trova(d, k)].domanda; }); return; }
    const o = (prompt(T('Le risposte, separate da «;» (la prima è quella giusta). Vuoto: domanda aperta'), '') || '').split(';').map(x => x.trim()).filter(Boolean);
    // la prima scritta è la giusta; le risposte si mescolano, così la giusta non è sempre in cima
    const mix = o.slice(0, 4).map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
    salvaP(id, d => { d.tappe[trova(d, k)].domanda = mix.length >= 2 ? { d: dq.trim(), o: mix, g: mix.indexOf(o[0]), r: null } : { d: dq.trim(), aperta: true }; });
  }
  else if (ds.ctsu || ds.ctgiu) { const [id, k] = (ds.ctsu || ds.ctgiu).split(':'); salvaP(id, d => { const i = trova(d, k), tipo = d.tappe[i].tipo === 'tappa'; const pari = d.tappe.map((x, j) => j).filter(j => (d.tappe[j].tipo === 'tappa') === tipo), p = pari.indexOf(i), q = pari[p + (ds.ctsu ? -1 : 1)]; if (q == null) return; [d.tappe[i], d.tappe[q]] = [d.tappe[q], d.tappe[i]]; }); }
  else if (ds.ctdel) { const [id, k] = ds.ctdel.split(':'); if (confirm(T('Togliere questa voce dal percorso?'))) salvaP(id, d => { d.tappe.splice(trova(d, k), 1); }); }
  else if (ds.ctrifai) { const [id, k] = ds.ctrifai.split(':'); salvaP(id, d => { const i = trova(d, k); if (i >= 0) d.tappe[i].domanda.r = null; }); location.hash = LV.href(id, 'tappe').slice(1); }
  else if (ds.ctnotadel) { const [id, k] = ds.ctnotadel.split(':'); salvaP(id, d => { delete d.note[k]; }); }
  else if (ds.ctia) {
    const id = ds.ctia, v = PI.lavori.di(id), msg = $('ctMsg'); if (!v) return;
    L.busy(b, msg, async () => {
      msg.textContent = T('Preparo le 5 tappe…');
      const r = await L.askJson(`Prepara un percorso di scoperta in 5 tappe, in italiano, per una persona curiosa, sul tema: «${v.n}».${chiDice()} Si parte dall'esperienza di tutti i giorni e si arriva alla spiegazione. Solo fatti verificabili.
Rispondi solo con JSON: {"tappe":[{"titolo":"…","testo":"4-6 frasi chiare","curiosita":"1 frase sorprendente","domanda":"…","opzioni":["…","…","…"],"giusta":0}]}`);
      const nuove = C.daIA(r); if (!nuove.length) throw { code: 'invalid_json' };
      salvaP(id, d => { d.tappe = d.tappe.concat(nuove); });
      msg.textContent = T('Ecco 5 tappe: correggile, spostale o toglile come vuoi.');
    });
  }
  // diario delle scoperte (Profilo)
  else if (ds.scdel) { if (confirm(T('Eliminare questa scoperta?'))) cambiaPiano(st => { st.scoperte = Object.assign({}, st.scoperte, { [ds.scdel]: { del: Date.now(), mod: Date.now() } }); }); }
  else if (ds.scfa) {
    const [k, cosa] = ds.scfa.split(':'), x = (PI.st.scoperte || {})[k], id = ($('scDest') || {}).value, msg = $('scMsgP'); if (!x) return;
    if (!id) { msg.textContent = T('Scegli prima il percorso.'); return; }
    const [dom, risp] = x.t.split(' → ');
    if (cosa === 'flash') { PI.addCard(x.d || dom, (risp || x.t) + (x.spieg ? '\n\n' + x.spieg : ''), id, 0); msg.textContent = T('Flashcard creata: la trovi nel ripasso.'); }
    else if (cosa === 'tappa') { salvaP(id, d => { d.tappe.push({ tipo: 'tappa', t: (x.d || dom).slice(0, 200), testo: x.spieg || x.t }); }); msg.textContent = T('Aggiunta come tappa del percorso.'); }
    else if (cosa === 'nota') { salvaP(id, d => { d.note = Object.assign({}, d.note, { [C.nuovoK()]: { t: x.t, data: today() } }); }); msg.textContent = T('Aggiunta a «Da riprendere».'); }
  }
  else if (ds.cintRedo != null) { const p = $('pf-scoperte'); if (p) p.querySelector('.cint').open = true; }
  else if (ds.sctav != null) { const TV = window.MECT; if (TV && TV.LIST.length && L.openTav) { L.openTav(TV.LIST[Math.floor(Math.random() * TV.LIST.length)]); mark(); } }
});

// «Collega a…»: una nota o una scoperta si collega a un esame, un progetto o un percorso e compare nella sua Panoramica
document.addEventListener('change', e => {
  const n = e.target.closest && e.target.closest('[data-ctnotacol]');
  if (n) { const [id, k] = n.dataset.ctnotacol.split(':'); salvaP(id, d => { if (d.note && d.note[k]) { if (n.value) d.note[k].col = n.value; else delete d.note[k].col; } }); return; }
  const c = e.target.closest && e.target.closest('[data-sccol]');
  if (c) cambiaPiano(st => { const x = (st.scoperte || {})[c.dataset.sccol]; if (!x || x.del) return; const y = Object.assign({}, x, { mod: Date.now() }); if (c.value) y.col = c.value; else delete y.col; st.scoperte = Object.assign({}, st.scoperte, { [c.dataset.sccol]: y }); });
});
/* ---------- Profilo: interessi e diario delle scoperte ---------- */
function salvaInteressi(F) {
  const sel = [...document.querySelectorAll('#pf-scoperte [data-cint-t][aria-pressed="true"]')].map(b => b.dataset.cintT);
  F.altro.value.split(',').map(x => x.trim().slice(0, 60)).filter(Boolean).forEach(x => { if (!sel.includes(x)) sel.push(x); });
  cambiaPiano(st => { st.curioso = Object.assign({}, st.curioso, { interessi: sel.slice(0, 24), ambito: F.ambito.value.trim().slice(0, 120) }); });
  S.data.oggi = null; S.save();
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-cint-t]'); if (!b) return; b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); });
function renderProfilo() {
  const box = $('pf-scoperte'); if (!box) return;
  const V = C.vive(PI.st.scoperte), P = percorsi(), I = INT();
  box.querySelector('.wrap').innerHTML = `<h2>${H(T('Diario delle scoperte'))}</h2>
    <div class="row"><label class="small">${H(T('Percorso per flashcard, note e tappe'))} <select id="scDest">${P.length ? P.map(p => `<option value="${H(p.id)}">${H(p.n)}</option>`).join('') : `<option value="">${H(T('Crea prima un percorso'))}</option>`}</select></label></div>
    <p class="msg small" id="scMsgP" aria-live="polite"></p>
    ${V.length ? `<ul class="list">${V.map(x => `<li><span>${x.url && /^https:\/\//.test(x.url) ? `<a href="${H(x.url)}" target="_blank" rel="noopener">${H(x.t)}</a> <small class="mut">${H(window.LEGGIANCHE ? window.LEGGIANCHE.dominio(x.url) : '')}</small>` : H(x.t)}<br><small class="mut">${H(itD(x.data))}</small></span><span class="row small">${window.DUEMODI && window.DUEMODI.sceltaHtml ? window.DUEMODI.sceltaHtml('data-sccol', x.k, x.col, true) : ''}<button type="button" class="lnk" data-scfa="${H(x.k)}:flash">${H(T('Flashcard'))}</button><button type="button" class="lnk" data-scfa="${H(x.k)}:nota">${H(T('Nota'))}</button><button type="button" class="lnk" data-scfa="${H(x.k)}:tappa">${H(T('Tappa'))}</button><button class="x" type="button" data-scdel="${H(x.k)}" aria-label="${H(T('Elimina'))}">✕</button></span></li>`).join('')}</ul>` : `<p class="mut small">${H(T('Ancora vuoto: salva una risposta della domanda del giorno.'))}</p>`}
    <details class="cint"><summary>${H(T('I tuoi interessi'))}${ambito() ? ' · ' + H(ambito()) : ''}</summary>
      <form data-cint><p class="mut small">${H(T('La domanda del giorno parte da questi. Li cambi quando vuoi.'))}</p>
        <div class="pills">${TEMI.concat(I.filter(t => !TEMI.includes(t))).map(t => `<button class="pill" type="button" data-cint-t="${H(t)}" aria-pressed="${I.includes(t)}">${H(T(t))}</button>`).join('')}</div>
        <label class="small blk">${H(T('Altro che ti appassiona (separa con una virgola)'))} <input name="altro" placeholder="${H(T('Es. vulcani, fotografia, diritto romano, Formula 1'))}"></label>
        <label class="small blk">${H(T('Che cosa studi o che lavoro fai? (facoltativo)'))} <input name="ambito" maxlength="120" value="${H(ambito())}"></label>
        <div class="row"><button class="btn pri" type="submit">${H(T('Salva gli interessi'))}</button></div></form></details>
    ${window.LEGGIANCHE && I.length ? `<details class="cint"><summary>${H(T('Leggi anche, per i tuoi interessi'))}</summary>${I.slice(0, 8).map((t, k) => { const r = window.LEGGIANCHE.pagineInteresse(t, LING()); return `<h3 class="small">${H(T(t))}</h3>` + laHtml('int' + k, r.pagine, r.propostaSito); }).join('')}</details>` : ''}`;
}
{
  const pm = $('pf-mappa');
  if (pm && !$('pf-scoperte')) { const s = document.createElement('section'); s.className = 'band'; s.id = 'pf-scoperte'; s.innerHTML = '<div class="wrap"></div>'; pm.after(s); }
}
const sp = L.show_profilo;
L.show_profilo = () => { if (sp) sp(); renderProfilo(); };

/* ---------- Esplora: la tavola a sorpresa ---------- */
const se = L.show_esplora;
L.show_esplora = () => {
  if (se) se();
  const g = $('esploraG'); if (!g) return;
  const TV = window.MECT, n = TV ? TV.LIST.length : 0;
  const c = document.createElement('div'); c.className = 'escard sc-tav';
  c.innerHTML = `<b>${H(T('Tavola a sorpresa'))}</b><span class="small mut">${H(n ? T('Una delle tavole interattive, scelta a caso: tocca le parti, segui il racconto, fai il quiz.') : T('Le tavole arrivano con i pacchetti di disciplina (Neuroscienze, Fisica): scegline uno nelle Impostazioni.'))}</span>${n ? `<button class="btn" type="button" data-sctav>${H(T('Aprine una a caso'))}</button>` : ''}`;
  if (g.querySelector('p.mut') && !g.querySelector('a')) g.innerHTML = '';
  g.prepend(c);
};

window.addEventListener('piano-update', () => {
  if (!location.hash || location.hash === '#home') home();
  if ($('v-profilo') && !$('v-profilo').hidden) renderProfilo();
});
const sh = L.show_home;
L.show_home = () => { if (sh) sh(); home(); };
if (!location.hash || location.hash === '#home') home();
window.CURIOSI = { passa, home, renderProfilo, nuovaDomanda, nuovoPercorso };
})();
