/* Memoria: la configurazione (docs/STRUTTURA.md, «La configurazione»). Al primo avvio due strade: comincia da un file (web/primofile.js),
   oppure i tre passi con il piano di studi. Chi comincia da un file sceglie modalità e disciplina dopo, dalla riga della Home.
   Studente: tu e il tuo corso · piano di studi (lo carico, lo incollo, scrivo i nomi, oppure dopo) · pronto.
   Le altre modalità: due passi. I passi di ogni modalità stanno in web/modalita.js.
   Al primo avvio (quando c'è ancora il profilo di esempio) si apre da sola. Dopo, dalle Impostazioni, NS.setup(parte)
   apre una parte sola: corso, piano, ia, cartelle, materiale. Moduli, appelli, voti e cartella di un esame stanno nei suoi
   Dati (web/dati.js); che cosa entra dal piano di studi lo decide web/pianoletto.js. Tutto resta sul computer. */
(() => {
'use strict';
// CFU letti col punto o con la virgola, a mezzi punti (web/cfu.js)
const nc = v => (window.CFU ? window.CFU.leggi(v) : +v) || 0;

if (!window.NS || !window.claude || !window.claude.local) return; // solo nella versione locale
const api = window.NS.api;
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
// le modalità vengono da web/modalita.js (un dato solo per app e server)
const MODI = window.MODALITA.elenco().map(m => [m.k, m.nome, m.descr]);
const modo = () => (MODI.some(m => m[0] === P.modalita) ? P.modalita : 'studente');
// le parti che si aprono da sole dalle Impostazioni e da «Completa la configurazione»
const PARTI = { corso: 'Corso e modalità', piano: 'Piano di studi', ia: 'IA', cartelle: 'Cartelle', materiale: 'Materiale per esame' };
let prima = false;   // prima configurazione: i passi in fila
const steps = () => window.MODALITA.di(modo()).passi;
// se si chiude a metà la prima configurazione, si riparte da dove si era (resta solo su questo computer)
const BOZZA = 'memoria.configBozza';
const leggiBozza = () => { try { const b = JSON.parse(localStorage.getItem(BOZZA) || 'null'); return b && b.P && typeof b.P === 'object' ? b : null; } catch (e) { return null; } };
const salvaBozza = () => { if (!prima || !P) return; try { localStorage.setItem(BOZZA, JSON.stringify({ P, step, piano, strada, F, at: Date.now() })); } catch (e) { /* niente bozza */ } };
const togliBozza = () => { try { localStorage.removeItem(BOZZA); } catch (e) { /* ok */ } };
const INTERESSI = ['il cervello e la mente', 'lo spazio e l\'universo', 'la fisica di tutti i giorni', 'la chimica in cucina', 'il corpo umano e la medicina', 'l\'evoluzione e gli animali', 'le piante e la natura', 'il clima e l\'ambiente', 'la matematica e i giochi', 'la tecnologia e l\'informatica', 'l\'intelligenza artificiale', 'la psicologia e le decisioni', 'la storia della scienza', 'la storia e le civiltà', 'l\'arte e la percezione', 'la musica e il suono', 'le lingue e le parole', 'l\'economia di tutti i giorni', 'la filosofia e le grandi domande', 'lo sport e il movimento'];
// programma che manca per il collegamento scelto: spiegazione semplice (niente comandi: chi usa l'app non deve vedere linguaggio informatico)
const INSTALL = {
  claude: 'Per usare l\'abbonamento Claude serve l\'app ufficiale di Claude per il computer, che qui non trovo. Se non sai come installarla fatti aiutare: basta farlo una volta.',
  gemini: 'Per usare l\'account Google serve il programma ufficiale di Gemini, che qui non trovo. Se non sai come installarlo fatti aiutare: basta farlo una volta.',
  codex: 'Per usare l\'abbonamento ChatGPT serve il programma ufficiale di OpenAI, che qui non trovo. Se non sai come installarlo fatti aiutare: basta farlo una volta.',
  ollama: 'Scarica e apri l\'app Ollama da ollama.com. Il modello di IA si scarica una volta sola (circa 3 GB) e poi resta sul tuo computer, gratis.'
};
/* tipo di collegamento: login da terminale, programma locale, chiave API, oppure nessuna IA */
const KIND = id => id.endsWith('-cli') ? 'cli' : id === 'ollama' ? 'local' : id === 'nessuna' ? 'none' : 'key';
const BIN = id => KIND(id) === 'local' ? 'ollama' : id.split('-')[0];
const KEYURL = { anthropic: 'https://platform.claude.com/settings/keys', gemini: 'https://aistudio.google.com/apikey', openai: 'https://platform.openai.com/api-keys' };

const sez = {};   // gruppi aperti nei giorni di pausa
let ultimo = null;   // ultimo passo disegnato
let S = null, P = null, step = 0, root = null, firstRun = false, dirty = false, busy = false, results = {}, scan = null;
// il piano di studi: via = come lo dà la persona (file, testo, nomi); voci = l'elenco da confermare (web/pianoletto.js)
const pianoVuoto = () => ({ via: '', testo: '', nomi: '', leggo: false, voci: null, senzaPoppler: '', nota: '' });
let piano = pianoVuoto();
// la strada del primo avvio: '' la scelta, 'piano' i tre passi, 'file' dal file alla prima flashcard (F: web/primofile.js; D: il file aperto adesso)
const PF = window.PRIMOFILE;
let strada = '', F = null, D = null, errF = '', tempoF = 0;
const chiudiFile = () => { if (D) { try { D.chiudi(); } catch (e) { /* già chiuso */ } } D = null; };
const ST = { provider: 'claude-cli', model: '', apiKey: '', allowExec: false };

const today = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };   // data locale, non UTC

function blankProfile() {
  return { versione: 1, titolo: 'Piano esami', corsoDiLaurea: '', disciplina: '', modalita: 'studente', dottorato: {}, interessi: [], ambito: '', inizio: today(), scadenza: '', festivi: [], sessioni: [], esami: {}, ordine: [], superati: [], docenti: {}, cartelle: { radice: '', bioinformatica: '' }, percorso: { inizio: '' } };
}

let solo = '';   // la parte aperta da sola; vuoto nella prima configurazione
async function open(at) {
  const parte = PARTI[at] ? at : 'corso';
  if (root) { root.hidden = false; if (solo) { solo = parte; render(); } return; }
  try { S = await api('setup/state'); } catch (e) { alert('Non riesco a leggere la configurazione: ' + (e.message || e.code)); return; }
  firstRun = S.isExample; prima = firstRun || at === 'file'; solo = prima ? '' : parte; strada = ''; F = null; errF = ''; chiudiFile();
  P = S.profile ? JSON.parse(JSON.stringify(S.profile)) : blankProfile();
  scan = null; letto = null; piano = pianoVuoto(); results = {}; dirty = false; ultimo = null; step = 0;
  const bz = prima ? leggiBozza() : null;
  if (bz) { F = PF.pulisci(bz.F); strada = bz.strada == null ? 'piano' : bz.strada === 'file' && !F ? '' : bz.strada; }
  if (bz) { P = Object.assign(blankProfile(), bz.P); if (bz.piano) piano = Object.assign(pianoVuoto(), bz.piano, { leggo: false }); step = Math.max(0, Math.min(+bz.step || 0, steps().length - 1)); }
  if (S.profile && !Object.prototype.hasOwnProperty.call(S.profile, 'disciplina')) P.disciplina = 'neuro';
  P.percorso = P.percorso || { inizio: '' }; P.docenti = P.docenti || {}; P.attivita = window.TIROCINIO ? window.TIROCINIO.conId(P.attivita) : (P.attivita || []); P.esami = P.esami || {}; P.superati = P.superati || []; P.sessioni = P.sessioni || []; P.cartelle = P.cartelle || {};
  Object.assign(ST, { provider: S.settings.provider, model: S.settings.model || '', allowExec: S.settings.allowExec });
  root = document.createElement('div');
  root.className = 'nsob'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Configurazione di Memoria');
  document.body.appendChild(root);
  root.addEventListener('click', onClick); root.addEventListener('input', onInput); root.addEventListener('change', onInput);
  root.addEventListener('toggle', e => { const t = e.target; if (t.dataset && t.dataset.sez) sez[t.dataset.sez] = t.open; }, true);
  document.addEventListener('keydown', onKey);
  // un file si può trascinare ovunque nella finestra
  root.dataset.arrsuo = '1';
  root.addEventListener('dragover', e => { if (!solo && strada !== 'piano') { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } });
  root.addEventListener('drop', e => { e.preventDefault(); const f = e.dataTransfer && e.dataTransfer.files[0]; if (f && !solo && strada !== 'piano') prendiFile(f); });
  render();
  if (firstRun && window.GUIDAUI) window.GUIDAUI.primo(!!bz);   // il video iniziale, una volta sola: sotto c'è già la prima schermata
}
function close() {
  if (F && F.k) { if ((F.ricordo + F.dom + F.ris).trim() && F.p !== 'fatto' && !confirm('Hai modifiche non salvate. Chiudere lo stesso?')) return; vaiHome(); return; }
  if (dirty && !confirm('Hai modifiche non salvate. Chiudere lo stesso?')) return;
  root.remove(); root = null; document.removeEventListener('keydown', onKey);
  solo = '';
}
const onKey = e => { if (e.key === 'Escape' && (!firstRun || F && F.k)) close(); };

// ---------- disegno
// l'elemento attivo si ritrova dopo il ridisegno dai suoi attributi data-*
const chiave = el => [...el.attributes].filter(a => a.name.startsWith('data-')).map(a => `[${a.name}="${a.value.replace(/["\\]/g, '\\$&')}"]`).join('');
function render() {
  // stesso passo: la pagina resta dov'era (scorrimento e campo attivo), invece di tornare in cima a ogni scelta
  const qui = solo || (strada === 'piano' ? step : 'f' + (strada && F.p)), stesso = ultimo === qui && root.querySelector('.nsob-body');
  const pos = stesso ? { r: root.scrollTop, b: root.querySelector('.nsob-body').scrollTop, l: [...root.querySelectorAll('.nsob-scanl')].map(x => x.scrollTop) } : null;
  const att = stesso && document.activeElement && root.contains(document.activeElement) ? chiave(document.activeElement) : '';
  ultimo = qui;
  const nav = solo || strada !== 'piano' ? '' : `<ol class="nsob-steps">${steps().map((s, i) => `<li><button type="button" data-go="${i}" ${i === step ? 'aria-current="step"' : ''}>${i + 1}. ${H(s[1])}</button></li>`).join('')}</ol>`;
  root.innerHTML = `<div class="nsob-card">
    <header><b>${solo ? 'Impostazioni' : 'Benvenuto in Memoria'}</b>${solo ? ` <span class="mut">› ${H(PARTI[solo])}</span>` : ''}<span class="sp"></span>${solo || F && F.k ? '<button type="button" class="nsob-x" data-act="close" aria-label="Chiudi">✕</button>' : ''}</header>
    ${nav}<div class="nsob-body">${solo || strada === 'piano' ? VIEW[solo || stepId()]() : strada ? PF.vista(F) : VIEW.strade()}</div>${piede()}
  </div>`;
  if (pos) {
    root.scrollTop = pos.r; const b = root.querySelector('.nsob-body'); if (b) b.scrollTop = pos.b;
    root.querySelectorAll('.nsob-scanl').forEach((x, i) => { if (pos.l[i] != null) x.scrollTop = pos.l[i]; });
    const a = att && root.querySelector(att); if (a) a.focus({ preventScroll: true });
  } else {
    const f = root.querySelector(strada === 'file' ? '.nsob-body [data-pf], [data-act="pfavanti"], .nsob-body button' : '.nsob-body input, .nsob-body select, .nsob-body button');
    if (f) f.focus({ preventScroll: true });
  }
  if (strada === 'file') PF.mostra(root, F, D);
  salvaBozza();
}
/* ---------- comincia da un file ---------- */
async function prendiFile(f) {
  msg('Apro il file…'); errF = '';
  try {
    const d = await PF.apri(f); chiudiFile(); D = d;
    if (F && F.file === f.name) { F.n = D.n; F.pag = Math.min(F.pag, D.n); F.testo = await D.testo(F.pag); }   // lo stesso file dopo una chiusura: si riprende da dov'era
    else { const x = await PF.parti(D); F = PF.nuovo(Object.assign(F && F.k ? { k: F.k, nome: F.nome, fatte: F.fatte, p: 'leggi' } : { nome: PF.nomeEsame(f.name) }, { file: f.name, n: D.n }, x)); F.testo = (await D.testo(F.pag)).slice(0, 20000); }
    strada = 'file';
  } catch (e) { errF = e.message; if (strada === 'file') { msg(errF, true); return; } }
  render();
}
async function voltaPagina(di) { const n = Math.max(1, Math.min(D.n, F.pag + di)); F.pag = n; F.testo = (await D.testo(n)).slice(0, 20000); PF.mostra(root, F, D); salvaBozza(); }
function vaiHome() { togliBozza(); location.hash = '#home'; location.reload(); }
// l'esame entra nel profilo una volta sola; poi la flashcard, scritta dalla persona
async function salvaPrimo(carta) {
  const PI = window.PIANO, MS = window.MENUSTATO;
  if (!F.k) {
    const nome = F.nome.trim() || (window.I18N ? window.I18N.t('Il mio primo esame') : 'Il mio primo esame');
    const P1 = window.PIANOLETTO.applica(blankProfile(), window.PIANOLETTO.prepara([{ nome, cfu: 0, anno: 0, tipo: 'obbligatorio' }], {}).map(v => Object.assign(v, { tieni: true, sup: false, tipo: 'esame' }))).P;
    const k = Object.keys(P1.esami)[0]; P1.ordine = [k];
    if ((KIND(ST.provider) === 'cli' || KIND(ST.provider) === 'local') && !S.cli[BIN(ST.provider)]) ST.provider = 'nessuna';
    await api('setup/save', { profile: P1, settings: { provider: ST.provider, model: ST.model, allowExec: ST.allowExec } });
    F.k = k; F.nome = nome; if (!MS.haDati(PI.st)) PI.st.menu = MS.comincia(PI.st.menu); PI.save();
  }
  if (carta) { PI.addCard(F.dom.trim(), F.ris.trim(), F.k, null); F.fatte++; }
  Object.assign(F, { p: 'fatto', ricordo: '', dom: '', ris: '' });
}
async function passoFile(a) {
  const i = PF.PASSI.indexOf(F.p);
  if (a === 'pfindietro') { if (!i) strada = ''; else F.p = PF.PASSI[i - 1]; }
  else if (a === 'pfancora') { Object.assign(F, { p: 'leggi' }); if (D && F.pag < D.n) { F.pag++; F.testo = (await D.testo(F.pag)).slice(0, 20000); } }
  else if (F.p === 'confronta') {
    if (a === 'pfavanti' && !(F.dom.trim() && F.ris.trim())) { msg('Scrivi la domanda e la risposta, oppure salta.', true); return; }
    msg('Salvo…'); await salvaPrimo(a === 'pfavanti');
  } else { if (F.p === 'nome' && a === 'pfavanti' && !F.nome.trim()) { msg('Scrivi il nome dell\'esame, oppure salta.', true); return; } F.p = PF.PASSI[i + 1]; }
  render();
}
function piede() {
  if (!solo && strada !== 'piano') return `<footer${strada ? '' : ' class="pf-vuoto"'}><p class="nsob-msg" id="nsobMsg" role="status"></p><span class="sp"></span>${strada ? PF.piede(F) : ''}</footer>`;
  const id = stepId(), dopo = !solo && id === 'piano' && !piano.voci;
  return `<footer><p class="nsob-msg" id="nsobMsg" role="status"></p><span class="sp"></span>
    ${solo ? '<button type="button" class="btn" data-act="close">Chiudi</button>' : '<button type="button" class="btn" data-act="prev">Indietro</button>'}
    ${solo ? `<button type="button" class="btn pri" data-act="finish"${solo === 'piano' && !piano.voci ? ' disabled' : ''}>Salva</button>`
      : id === 'pronto' ? '<button type="button" class="btn pri" data-act="finish">Salva e apri l\'app</button>'
      : `<button type="button" class="btn${dopo ? '' : ' pri'}" data-act="next">${dopo ? 'Lo faccio dopo' : 'Avanti'}</button>`}</footer>`;
}
const msg = (t, bad) => { const m = root && root.querySelector('#nsobMsg'); if (m) { m.textContent = t || ''; m.classList.toggle('bad', !!bad); } };

// discipline con un pacchetto in web/pacchetti/<id>/; «altro» tiene solo le sezioni comuni
// Discipline in ordine alfabetico; «Su misura» e «Altro» sempre in fondo. Nessuna scelta di partenza.
const SENZA_PACCHETTO = [['architettura', 'Architettura'], ['economia', 'Economia'], ['formazione', 'Scienze della formazione'], ['informatica', 'Informatica'], ['ingegneria', 'Ingegneria'], ['lettere', 'Lettere e storia'], ['lingue', 'Lingue'], ['scienze-politiche', 'Scienze politiche']];
const DISC = [['fisica', 'Fisica (pacchetto di prova)'], ['neuro', 'Neuroscienze'], ['sanitarie', 'Professioni sanitarie: atlante di tutti gli apparati, meccanismi per la clinica, concetti della professione'], ['psicologia', 'Psicologia: connettoma della mente, meccanismi psicologici, sviluppo'],
  ['giurisprudenza', 'Giurisprudenza: mappa dell\'ordinamento e percorsi dei processi'], ['servizio-sociale', 'Servizio sociale: rete dei servizi, presa in carico, genogramma ed ecomappa']]
  // facoltà senza pacchetto: la scelta si salva e intanto si usa «su misura» (docs/PACCHETTI.md)
  .concat(SENZA_PACCHETTO.map(([k, n]) => [k, n + ': per ora su misura']))
  .sort((a, b) => a[1].localeCompare(b[1], 'it'))
  .concat([['misura', 'Su misura: l\'IA prepara i concetti chiave del tuo corso o della tua professione'], ['altro', 'Altro: solo planner, studio e ricerca']]);
// Università: campo con ricerca (datalist) sull'elenco di web/dati/atenei.js, più «Altra / non in elenco»
// la voce «Altra» è il valore di un'opzione: si traduce qui, perché i valori non passano dal dizionario
const ALTRA0 = 'Altra / non in elenco';
const altraT = () => (window.I18N && window.I18N.t ? window.I18N.t(ALTRA0) : ALTRA0);
const atenei = () => window.ATENEI || [];
function uniField() {
  const u = P.universita || {}, altra = u.id === 'altra';
  const val = altra ? altraT() : (u.nome || '');
  return field('Università', `<input data-uni="1" list="nsobAtenei" value="${H(val)}" placeholder="Cerca l'ateneo…" autocomplete="off"><datalist id="nsobAtenei">${atenei().map(a => `<option value="${H(a.nome)}">${H(a.citta)}</option>`).join('')}<option value="${H(altraT())}"></option></datalist>`, 'Scrivi una parte del nome o della città e scegli dall\'elenco. Serve per festività e chiusure dell\'ateneo.')
    + (altra ? field('Nome dell\'ateneo', inp('universita.nome', u.nome || '', 'placeholder="Es. Università di Salerno"')) : '');
}
function sceltaUni(v) {
  v = String(v || '').trim();
  if (!v) { delete P.universita; return; }
  if (v === ALTRA0 || v === altraT()) { P.universita = { id: 'altra', nome: '' }; return; }
  const a = atenei().find(x => x.nome.toLowerCase() === v.toLowerCase());
  P.universita = a ? { id: a.id, nome: a.nome } : { id: 'altra', nome: v.slice(0, 120) };
}
// Giorni di pausa: festività per legge, patrono, chiusure degli atenei (web/festivita.js), più i giorni miei (P.festivi).
// Le date calcolate non si salvano: nel profilo restano solo le scelte (pausa.togli, pausa.studioChiusure).
const dataIt = s => s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4);
const GSETT = ['dom', 'lun', 'mar', 'mer', 'gio', 'ven', 'sab'];
function listaPause() {
  const F = window.FESTIVITA; if (!F) return [];
  const da = today(), y = new Date(da + 'T12:00'); y.setFullYear(y.getFullYear() + 1);
  const a = P.scadenza && P.scadenza > da ? P.scadenza : y.toISOString().slice(0, 10);
  return F.pause(P, da, a, { atenei: window.ATENEI, calendari: (window.CHIUSURE || {}).calendari });
}
function pauseBox() {
  if (!window.FESTIVITA) return '';
  const L = listaPause(), F = window.FESTIVITA, C = window.CHIUSURE || {}, cop = C.copertura || {}, ob = C.obiettivo || {};
  const pa = P.pausa || {}, uni = P.universita && P.universita.id !== 'altra' ? P.universita : null;
  const uff = L.some(g => g.fonte === 'ufficiale');
  const riga = g => `<li><label class="nsob-pausa"><input type="checkbox" ${g.tipo === 'mio' ? 'checked disabled' : `data-pausa="${g.data}"`} ${g.attivo ? 'checked' : ''} ${g.tipo === 'chiusura' && pa.studioChiusure ? 'disabled' : ''}><span>${GSETT[new Date(g.data + 'T12:00').getDay()]} ${dataIt(g.data)} · ${H(g.nome)}${g.fonte === 'media' ? ` <small class="mut">(${Math.round(g.quota * 100)}% degli atenei)</small>` : ''}</span></label>${g.tipo === 'mio' ? ` <button type="button" class="btn" data-delmio="${g.data}" aria-label="Togli ${dataIt(g.data)}">×</button>` : ''}</li>`;
  const gruppo = (tipo, nome) => { const g = L.filter(x => x.tipo === tipo); return `<details class="nsob-sez" data-sez="pausa-${tipo}" ${sez['pausa-' + tipo] ? 'open' : ''}><summary><b>${nome}</b> <span class="mut small">${g.length}</span></summary>${g.length ? `<ul class="nsob-pause">${g.map(riga).join('')}</ul>` : '<p class="small mut">Nessun giorno.</p>'}</details>`; };
  const nota = !uni ? 'Scegli l\'università per aggiungere il patrono della città e le chiusure del tuo ateneo.'
    : uff ? 'Per quest\'anno uso il calendario ufficiale di chiusura del tuo ateneo.'
    : `Chiusure stimate da ${cop.calendari || 0} calendari ufficiali di ${cop.atenei || 0} atenei (l'obiettivo era ${(ob.atenei || 20) * (ob.anni || 10)} calendari di ${ob.atenei || 20} atenei): copertura bassa, controlla il calendario del tuo ateneo.`;
  return `<fieldset class="nsob-f nsob-pausebox"><legend><b>Giorni di pausa</b></legend>
    <p class="small mut">Festività per legge (Pasqua e Pasquetta comprese), patrono della città dell'ateneo e chiusure frequenti degli atenei, fino alla fine del percorso. Togli la spunta ai giorni in cui studi. Le domeniche sono già libere.</p>
    <p class="small nsob-nota" role="note">${nota}</p>
    <label class="nsob-opt"><input type="checkbox" data-studiochiusure="1" ${pa.studioChiusure ? 'checked' : ''}><span><b>Studio anche nei giorni di chiusura</b><small class="mut">Le chiusure dell'ateneo restano giorni di studio; le festività no.</small></span></label>
    <p class="small"><b>Giorni di studio persi: ${F.persi(L)}</b></p>
    ${gruppo('festa', 'Festività')}${gruppo('chiusura', 'Chiusure dell\'ateneo')}${gruppo('mio', 'Giorni miei')}
    <div class="row"><input type="date" data-miodata="1" aria-label="Giorno mio da aggiungere"><button type="button" class="btn" data-act="addmio">+ Aggiungi un giorno mio</button></div>
  </fieldset>`;
}
// PDF letto senza Poppler: avviso semplice (niente comandi: l'utente non deve vedere linguaggio informatico)
const POPPLER_COME = {
  darwin: 'Il PDF è stato letto con il lettore di base: controlla che gli esami qui sotto siano giusti: quelli che non tornano si correggono dopo, nei loro Dati.',
  win32: 'Il PDF è stato letto con il lettore di base: controlla che gli esami qui sotto siano giusti. Memoria scarica da sola un lettore più preciso al prossimo avvio (serve internet).',
  linux: 'Il PDF è stato letto con il lettore di base: controlla che gli esami qui sotto siano giusti: quelli che non tornano si correggono dopo, nei loro Dati.'
};
const ESE = () => (window.nsEsempi ? window.nsEsempi(P.disciplina) : { corso: '', dottorato: '', progetto: '' });
const nomeDisc = k => (DISC.find(d => d[0] === k) || [k, k || '—'])[1];
const field = (label, html, hint) => `<label class="nsob-f"><span>${H(label)}</span>${html}${hint ? `<small class="mut">${hint}</small>` : ''}</label>`;
const inp = (bind, val, attrs) => `<input data-b="${H(bind)}" value="${H(val || '')}" ${attrs || ''}>`;

// Accesso all'IA da riga di comando: dall'app, senza Terminale. Il programma apre il browser; finito l'accesso, è pronta.
const stepId = () => (!solo && steps()[step] ? steps()[step][0] : '');
const LOGIN = {};
// ridisegna solo il riquadro dell'accesso (non il passo intero: non cancella il risultato di «Salva e prova»)
function accessoAgg(pv) { if (!window.document || !document.querySelector) return; const el = document.querySelector('.nsob .nsob-acc'); if (el && ST.provider === pv && solo === 'ia') { const t = document.createElement('div'); t.innerHTML = accessoHtml(pv); el.replaceWith(...t.childNodes); } }   // per IA: { entrato, inCorso, url, errore, supportato, letto }
function accessoHtml(pv) {
  const l = LOGIN[pv] || (LOGIN[pv] = {});
  if (!l.letto && !l.leggo) { l.leggo = true; api('setup/login', { provider: pv }).then(r => Object.assign(l, r, { letto: true, leggo: false })).catch(() => Object.assign(l, { letto: true, leggo: false, supportato: false })).then(() => accessoAgg(pv)); }
  if (!l.letto) return '<div class="nsob-box nsob-acc small mut">Controllo l\'accesso…</div>';
  if (l.supportato === false) return pv === 'gemini-cli' ? `<div class="nsob-box nsob-acc"><b>Accesso</b><p class="small">L'accesso con Google si fa una volta sola, dal programma di Gemini: aprilo e scegli «Login with Google». Se non sai come fare fatti aiutare; poi Memoria lo usa da sola.</p></div>` : '';
  if (l.entrato) return `<div class="nsob-box nsob-acc"><span class="ok">✓ Accesso fatto</span> <span class="small mut">L'IA è pronta.</span></div>`;
  return `<div class="nsob-box nsob-acc"><b>Accedi con il tuo account</b>
    <p class="small">${l.inCorso ? 'Si è aperto il browser: entra con il tuo account e conferma. Quando hai finito, qui compare «Accesso fatto».' : 'Premi «Accedi»: si apre il browser per entrare con il tuo account. Non serve altro.'}</p>
    ${l.inCorso && l.url ? `<p class="small">Il browser non si è aperto? <a href="${H(l.url)}" target="_blank" rel="noopener">Apri la pagina di accesso</a></p>
      <div class="row"><input data-logincod placeholder="Se il sito ti dà un codice, incollalo qui" aria-label="Codice di accesso" autocomplete="off"><button type="button" class="btn" data-act="logincod">Invia il codice</button></div>` : ''}
    ${l.errore ? `<p class="small no">Accesso non riuscito: ${H(l.errore)}</p>` : ''}
    <div class="row">${l.inCorso ? '<button type="button" class="btn" data-act="loginno">Annulla</button><span class="small mut">In attesa del browser…</span>' : '<button type="button" class="btn pri" data-act="login">Accedi</button>'}</div></div>`;
}
let loginTimer = null;
async function accedi(pv) {
  const l = LOGIN[pv] = Object.assign(LOGIN[pv] || {}, { errore: '' });
  try { Object.assign(l, await api('setup/login', { provider: pv, azione: 'avvia' })); } catch (e) { l.errore = e.message || 'non riuscito'; }
  accessoAgg(pv);
  clearInterval(loginTimer);
  let n = 0;
  loginTimer = setInterval(async () => {
    if (++n > 300) { clearInterval(loginTimer); return; }   // 10 minuti
    try { Object.assign(l, await api('setup/login', { provider: pv })); } catch (e) { return; }
    if (l.entrato || !l.inCorso) { clearInterval(loginTimer); if (l.entrato) l.errore = ''; accessoAgg(pv); if (l.entrato) msg('Accesso fatto: l\'IA è pronta.'); }
  }, 2000);
}

const linguaRiga = () => (window.I18N ? `<p class="nsob-lang"><label>🌐 Lingua dell'app ${window.I18N.select('data-lingua="1" aria-label="Lingua dell\'app"')}</label></p>` : '');
const campoDisciplina = () => field('Disciplina', `<select data-b="disciplina" data-rerender="1" required aria-required="true" aria-describedby="nsobDiscNota"><option value="" ${P.disciplina ? '' : 'selected'}>Scegli la disciplina…</option>${DISC.map(([k, t]) => `<option value="${k}" ${k === P.disciplina ? 'selected' : ''}>${H(t)}</option>`).join('')}</select>`, 'Sceglie le sezioni in più: atlante e tavole per Neuroscienze, atlante di tutti gli apparati per le Professioni sanitarie, simulazioni per Fisica.') + (SENZA_PACCHETTO.some(d => d[0] === P.disciplina) ? `<p class="nsob-nota" id="nsobDiscNota" role="status">Per ${H(nomeDisc(P.disciplina).replace(/: .*$/, ''))} non c'è ancora un pacchetto di contenuti: userai «Su misura», dove la tua IA prepara i concetti chiave del corso. La scelta resta salvata: quando il pacchetto sarà pronto si attiverà da solo.</p>` : '');
const VIEW = {
  // la prima schermata: lingua e due strade
  strade: () => `<div class="nsob-hero">${linguaRiga()}<h2>Ti diamo il benvenuto in Memoria</h2>${PF.strade(F, errF)}
    <p class="row pf-sotto"><button type="button" class="lnk small" data-act="demo">Prima guardo l'esempio</button><button type="button" class="lnk small" data-act="pfaltre">Altre modalità</button></p><p class="mut small">Tutto resta su questo computer.</p></div>`,
  // passo 1: lingua, modalità e corso
  tu() {
    const lang = linguaRiga();
    const corpo = modo() === 'studente'
      ? `<h3>Il tuo corso</h3>${field('Corso di laurea (facoltativo)', inp('corsoDiLaurea', P.corsoDiLaurea, 'placeholder="' + H(ESE().corso) + '"'))}${uniField()}${campoDisciplina()}
        ${field('Anno in corso (facoltativo)', annoSel(), 'Serve a proporre quali esami hai già dato.')}`
      : VIEW.corso();
    return `<div class="nsob-hero">${lang}<h2>Ti diamo il benvenuto in Memoria</h2>
      <p>${modo() === 'studente' ? 'Tre passi, e solo la disciplina è obbligatoria: il resto lo aggiungi quando vuoi.' : 'Due passi, e solo la disciplina è obbligatoria: il resto lo aggiungi quando vuoi.'}</p>
      <h3>Come vuoi usare Memoria?</h3><div class="nsob-opts">${MODI.map(([k, t, d]) => `<label class="nsob-opt"><input type="radio" name="modo" data-b="modalita" data-rerender="1" value="${k}" ${modo() === k ? 'checked' : ''}><span><b>${H(t)}</b><small class="mut">${H(d)}</small></span></label>`).join('')}</div>${corpo}
      <p class="mut small">Tutto resta su questo computer.</p>
      <div class="row"><button type="button" class="btn" data-act="demo">Prima guardo l'esempio</button></div></div>`;
  },
  // passo 2 dello studente, e «Ricarica il piano di studi» nelle Impostazioni: una strada alla volta, poi l'elenco da confermare
  piano() {
    const VIE = [['file', 'Lo carico'], ['testo', 'Lo incollo'], ['nomi', 'Scrivo i nomi']], v = piano.via, leggo = piano.leggo ? 'disabled' : '';
    const corpo = v === 'file' ? field('Il file del piano di studi', `<input type="file" data-piano="1" accept=".pdf,.docx,.doc,.odt,.rtf,.pptx,.odp,.xlsx,.ods,.csv,.tsv,.txt,.md,.html,.htm,image/*" ${leggo}>`, 'Va bene un PDF, un documento, un foglio di calcolo, una pagina salvata o una foto. Anche il libretto con i voti.')
      : v === 'testo' ? field('Incolla qui il piano di studi', `<textarea rows="8" data-ptesto="testo" placeholder="${H('1° anno\nIstologia 6 CFU\nAnatomia 12 CFU')}">${H(piano.testo)}</textarea>`, 'Copialo dal sito del corso o dal libretto: anche tutta la pagina.') + `<div class="row"><button type="button" class="btn pri" data-act="leggitesto" ${leggo}>Leggi il testo</button></div>`
      : v === 'nomi' ? field('Un esame per riga', `<textarea rows="8" data-ptesto="nomi" placeholder="${H('Istologia, 6\nAnatomia, 12\nTirocinio, 10')}">${H(piano.nomi)}</textarea>`, 'Dopo la virgola puoi mettere i CFU.') + `<div class="row"><button type="button" class="btn pri" data-act="legginomi">Fai l'elenco</button></div>` : '';
    return `<h2>${solo ? 'Ricarica il piano di studi' : 'Piano di studi'}</h2>
      <p class="mut">${solo ? 'Aggiunge solo quello che manca. Voti, date, appelli e cartelle che hai già restano come sono.' : 'Dal piano entrano solo nome, anno, CFU e tipo. Moduli, appelli, voti e cartelle li trovi dopo, nei Dati di ogni esame.'}</p>
      <div class="row nsob-vie" role="group" aria-label="Come vuoi dare il piano di studi">${VIE.map(([k, t]) => `<button type="button" class="btn${v === k ? ' on' : ''}" data-via="${k}" aria-pressed="${v === k}" ${leggo}>${t}</button>`).join('')}</div>
      ${piano.leggo ? '<p class="nsob-box" role="status">⏳ Sto leggendo il piano di studi… Può volerci un minuto.</p>' : ''}${piano.voci ? elencoPiano() : corpo + conIA()}`;
  },
  pronto() {
    const n = Object.keys(P.esami).length, V = piano.voci ? window.PIANOLETTO.applica(P, piano.voci) : null, ne = V ? Object.keys(V.P.esami).length : n;
    const ia = ST.provider === 'nessuna' || ((KIND(ST.provider) === 'cli' || KIND(ST.provider) === 'local') && !S.cli[BIN(ST.provider)]);
    const cosa = modo() === 'phd' ? 'Apri il percorso del dottorato: trovi le tappe di quest\'anno.' : modo() === 'curioso' ? 'Rispondi alla domanda del giorno.' : modo() === 'concorsi' ? 'Crea il tuo primo concorso e carica il bando.' : ne ? 'Apri un esame dal menu, alla voce «Dati»: aggiungi il prossimo appello e la cartella del materiale.' : 'Aggiungi il primo esame: nel menu, «Esami», poi «Da fare».';
    return `<h2>Pronto</h2><ul class="nsob-list">
      <li><b>Modalità</b>: ${H(MODI.find(m => m[0] === modo())[1])}</li>
      <li><b>Disciplina</b>: ${H(nomeDisc(P.disciplina) || '—')}</li>
      ${modo() !== 'curioso' && modo() !== 'concorsi' ? `<li><b>Corso</b>: ${H(P.corsoDiLaurea || '—')}${P.universita && P.universita.nome ? ' · ' + H(P.universita.nome) : ''}</li>` : ''}
      ${modo() === 'studente' ? `<li><b>Esami da preparare</b>: ${ne}</li>${V && V.superati ? `<li><b>Già superati</b>: ${V.superati}</li>` : ''}${V && V.attivita ? `<li><b>Tirocini e altre attività</b>: ${V.attivita}</li>` : ''}` : ''}
      <li><b>IA</b>: ${ia ? 'da collegare quando serve' : H((S.providers.find(p => p.id === ST.provider) || {}).label || ST.provider)}</li></ul>
      <h3>La prima cosa da fare</h3><p>${H(cosa)}</p>
      <p class="small mut">IA, cartelle, notifiche e telefono stanno nelle Impostazioni: li colleghi quando servono.</p>`;
  },
  ia() {
    const rows = S.providers.map(p => {
      const k = KIND(p.id), inst = k === 'cli' || k === 'local', ok = inst ? S.cli[BIN(p.id)] : S.keys[p.id];
      const st = (p.costo && p.costo.gratis ? '<span class="ok nsob-free">gratis</span> ' : '') + (k === 'none' ? '' : inst ? (ok ? '<span class="ok">✓ installato</span>' : '<span class="no">da installare</span>') : (ok ? '<span class="ok">✓ chiave presente</span>' : '<span class="no">serve una chiave</span>'));
      const feats = [p.limits.webSearch && 'ricerca web', p.limits.tools && 'PubMed in chat', p.limits.images && 'legge le pagine come immagini'].filter(Boolean).join(' · ');
      return `<label class="nsob-opt"><input type="radio" name="prov" value="${p.id}" ${ST.provider === p.id ? 'checked' : ''}><span><b>${H(p.label)}</b> ${st}<small class="mut">${H((p.costo && p.costo.nota) || (k === 'cli' ? 'Usa il tuo account, nessuna chiave.' : 'A consumo, con la tua chiave.'))}${feats ? ' Extra: ' + feats + '.' : ''}</small></span></label>`;
    }).join('');
    const cur = S.providers.find(p => p.id === ST.provider), kd = KIND(ST.provider), cli = kd !== 'key', b = BIN(ST.provider);
    const how = (kd === 'cli' || kd === 'local') && !S.cli[b] && INSTALL[b] ? `<div class="nsob-box"><b>Manca un programma su questo computer</b><p>${H(INSTALL[b])}</p><p class="small">Quando è pronto premi «Ricontrolla». Intanto puoi scegliere un altro modo qui sopra, per esempio con una chiave.</p><button type="button" class="btn" data-act="recheck">Ricontrolla</button></div>` : '';
    const acc = kd === 'cli' && S.cli[b] ? accessoHtml(ST.provider) : '';
    const key = !cli ? field('Chiave di accesso', `<input type="password" data-st="apiKey" value="${H(ST.apiKey)}" placeholder="${S.keys[ST.provider] ? 'già salvata: lascia vuoto per tenerla' : 'incolla qui la chiave'}" autocomplete="off">`, `Si crea su <a href="${KEYURL[ST.provider]}" target="_blank" rel="noopener">${H(KEYURL[ST.provider].replace('https://', ''))}</a>. Resta solo su questo computer.`) : '';
    return `<h2>Collega la tua IA</h2><p class="mut">La usano la chat, i quiz, l'orale simulato, le flashcard e il piano degli argomenti.</p>
      <p class="nsob-box small"><b>Non serve un abbonamento.</b> Le voci segnate «gratis» non costano nulla: Gemini con un account Google, oppure un modello che gira sul tuo computer senza account (Ollama). Puoi anche partire senza IA e collegarla dopo.</p>
      <div class="nsob-opts">${rows}</div>${how}${acc}${key}
      ${kd === 'none' ? '' : field('Modello (facoltativo)', `<input data-st="model" value="${H(ST.model)}" placeholder="${H(cur && cur.model || 'quello predefinito')}">`, 'Lascia vuoto per usare quello predefinito.')}
      <div class="row"><button type="button" class="btn" data-act="test">Salva e prova</button><span class="small" id="nsobTest"></span></div>`;
  },
  corso() {
    const disc = campoDisciplina();
    const mod = prima ? '' : field('Modalità', `<select data-b="modalita" data-rerender="1">${MODI.map(([k, t]) => `<option value="${k}" ${modo() === k ? 'selected' : ''}>${H(t)}</option>`).join('')}</select>`);
    P.dottorato = P.dottorato || {};
    if (modo() === 'phd') return `<h2>Il tuo dottorato</h2>${mod}
      ${field('Corso di dottorato', inp('corsoDiLaurea', P.corsoDiLaurea, 'placeholder="' + H(ESE().dottorato) + '" required'))}
      ${field('Titolo del progetto (facoltativo)', inp('dottorato.progetto', P.dottorato.progetto, 'placeholder="' + H(ESE().progetto) + '"'))}
      <div class="nsob-2">${field('Inizio del dottorato', inp('dottorato.inizio', P.dottorato.inizio, 'type="date" required'), 'Di solito il 1° novembre del ciclo.')}${field('Durata', `<select data-b="dottorato.anni">${[3, 4].map(n => `<option value="${n}" ${+P.dottorato.anni === n ? 'selected' : ''}>${n} anni</option>`).join('')}</select>`)}</div>
      ${uniField()}${disc}<p class="mut small">Le tappe tipiche (piano formativo, relazioni annuali, congressi, estero, consegna della tesi, difesa) vengono create da queste date: poi le correggi secondo il tuo regolamento.</p>`;
    if (modo() === 'concorsi') return `<h2>Che cosa prepari?</h2>${mod}
      ${field('Che cosa prepari (facoltativo)', inp('ambito', P.ambito, 'placeholder="Es. concorso scuola, esame di Stato da avvocato, test di Medicina"'), 'L\'IA spiega partendo da qui. I concorsi veri e propri li crei dopo, uno per bando.')}
      ${disc}`;
    if (modo() === 'curioso') return `<h2>Che cosa ti incuriosisce?</h2>${mod}
      <p class="mut">Scegli i temi della domanda del giorno. Puoi cambiarli quando vuoi.</p>
      <div class="pills nsob-int">${INTERESSI.concat((P.interessi || []).filter(t => !INTERESSI.includes(t))).map(t => `<label class="nsob-opt"><input type="checkbox" data-int="${H(t)}" ${(P.interessi || []).includes(t) ? 'checked' : ''}><span>${H(t)}</span></label>`).join('')}</div>
      ${field('Altro che ti appassiona (separa con una virgola)', `<input data-intx="1" placeholder="Es. vulcani, fotografia, diritto romano, Formula 1">`)}
      ${field('Che cosa studi o che lavoro fai? (facoltativo)', inp('ambito', P.ambito, 'placeholder="Es. Giurisprudenza, infermiere, liceo scientifico, in pensione"'), 'L\'IA spiega partendo da quello che sai già.')}
      ${disc}`;
    return `<h2>Il tuo corso di studi</h2>${mod}
      ${field('Corso di laurea', inp('corsoDiLaurea', P.corsoDiLaurea, 'placeholder="' + H(ESE().corso) + '" required'))}
      ${uniField()}
      <p class="small">Hai il piano di studi? <button type="button" class="lnk" data-parte="piano">Caricalo o ricaricalo</button>: aggiunge solo quello che manca.</p>
      <div class="nsob-2">${field('Tipo di corso', `<select data-b="durata" data-rerender="1">${DURATE.map(([v, t]) => `<option value="${v}" ${+P.durata === v ? 'selected' : ''}>${H(t)}</option>`).join('')}</select>`)}
        ${field('Anno in corso', annoSel(), 'Serve a proporre quali esami hai già dato.')}</div>
      ${disc}
      <div class="nsob-2">${field('CFU totali del corso', inp('cfuTotali', P.cfuTotali || '', 'type="number" min="60" max="400" placeholder="Es. 120 o 180"'), 'Per vedere quanti CFU mancano alla laurea.')}${field('Titolo del planner', inp('titolo', P.titolo, 'placeholder="Piano esami"'))}</div>
      <div class="nsob-2">${field('Inizio del percorso di studi', `<input type="date" data-b="percorso.inizio" data-rerender="1" value="${H(P.percorso.inizio)}">`, 'La data di immatricolazione: da qui calcolo l\'anno in corso.')}${field('Fine del percorso', inp('scadenza', P.scadenza, 'type="date"'), 'La laurea prevista: gli esami vanno finiti prima. Si può cambiare dopo.')}</div>
      <label class="nsob-opt"><input type="checkbox" data-parziale="1" ${P.percorso.parziale ? 'checked' : ''}><span><b>Iscrizione a tempo parziale</b><small class="mut">Ogni anno di corso dura due anni accademici: lo uso per calcolare l'anno in corso e la fine del percorso.</small></span></label>
      ${pauseBox()}`;
  },
  cartelle() {
    if (modo() !== 'studente') return `<h2>Le tue cartelle</h2><p class="mut">Scegli la cartella dove tieni articoli, dati e appunti. L'app legge solo da lì e scrive solo nelle cartelle «APPUNTI SESSIONI» che crea lei.</p>
      ${field('Cartella principale', `<div class="row nsob-path">${inp('cartelle.radice', P.cartelle.radice, 'placeholder="~/Documents/Dottorato"')}<button type="button" class="btn" data-pick="cartelle.radice">Scegli…</button></div>`)}
      ${field('Cartella dei progetti di bioinformatica (facoltativa)', `<div class="row nsob-path">${inp('cartelle.bioinformatica', P.cartelle.bioinformatica, 'placeholder="~/progetti"')}<button type="button" class="btn" data-pick="cartelle.bioinformatica">Scegli…</button></div>`)}
      <label class="nsob-opt"><input type="checkbox" data-st="allowExec" ${ST.allowExec ? 'checked' : ''}><span><b>Permetti di avviare le tue analisi</b><small class="mut">Serve alla sezione Bioinformatica per avviare le tue analisi in R o Python. Attivalo solo se ti serve.</small></span></label>`;
    return `<h2>Le cartelle del materiale</h2><p class="mut">Scegli la cartella principale: dentro, Memoria crea le cartelle degli esami quando glielo chiedi. La cartella di un esame si sceglie nei suoi Dati: una tua così com\'è, una nuova, o una copia della tua. L'app legge solo da queste cartelle e scrive solo nelle cartelle «APPUNTI SESSIONI» che crea lei.</p>
      ${field('Cartella principale', `<div class="row nsob-path">${inp('cartelle.radice', P.cartelle.radice, `placeholder="${H(radiceProposta())}"`)}<button type="button" class="btn" data-pick="cartelle.radice">Scegli…</button></div>`, P.cartelle.radice ? '' : `Se la lasci vuota uso ${H(radiceProposta())}.`)}
      ${field('Cartella dei progetti di bioinformatica (facoltativa)', `<div class="row nsob-path">${inp('cartelle.bioinformatica', P.cartelle.bioinformatica, 'placeholder="~/progetti"')}<button type="button" class="btn" data-pick="cartelle.bioinformatica">Scegli…</button></div>`)}
      <label class="nsob-opt"><input type="checkbox" data-st="allowExec" ${ST.allowExec ? 'checked' : ''}><span><b>Permetti di avviare le tue analisi</b><small class="mut">Serve alla sezione Bioinformatica per avviare le tue analisi in R o Python. Attivalo solo se ti serve: la pagina potrà avviare programmi sul computer.</small></span></label>
      <h3>Gli esami nelle tue cartelle</h3><p class="small mut">Memoria guarda i nomi delle cartelle, riconosce gli esami e te li propone: collega quelli che ci sono già e aggiunge solo quelli che scegli.</p>
      ${scan ? scanHtml() : '<div class="row"><button type="button" class="btn" data-act="scan">Cerca gli esami nelle cartelle</button></div>'}`;
  },
  materiale() {
    const ex = Object.entries(P.esami);
    return `<h2>Materiale e argomenti</h2><p class="mut">L'app legge i file delle cartelle (PDF, PowerPoint con le note, Word, testo, sottotitoli) per cercarci dentro e dare contesto all'IA. Poi, per ogni esame, l'IA propone gli argomenti da studiare giorno per giorno: puoi correggerli qui sotto, uno per riga, nella forma «argomento — fonte».</p>
      <div class="row"><button type="button" class="btn pri" data-act="import" ${busy ? 'disabled' : ''}>Leggi il materiale</button><span class="small" id="nsobImp">${S.indexed && Object.keys(S.indexed).length ? 'Già letto per: ' + H(Object.keys(S.indexed).map(k => (P.esami[k] && P.esami[k].k) || k).join(', ')) : ''}</span></div>
      ${ex.map(([k, x]) => { const r = results[k]; return `<fieldset class="nsob-ex" style="--c:${H(x.c)}"><legend>${H(x.n)}</legend>
        <p class="small">${r ? (r.errore ? '<span class="no">' + H(r.errore) + '</span>' : `<span class="ok">✓ ${r.file} file letti su ${r.totale}, ${r.blocchi} blocchi di testo</span>`) : S.indexed[k] ? '<span class="ok">✓ materiale già letto</span>' : x.nomat && !x.cartella ? '<span class="mut">nessun materiale: gli argomenti li propone l\'IA dal nome dell\'esame</span>' : '<span class="mut">materiale non ancora letto</span>'}${x.nomat && !x.cartella ? '' : ' · cartella: ' + H(x.cartella || 'nessuna')}</p>
        <div class="row"><button type="button" class="btn" data-plan="${k}" ${busy ? 'disabled' : ''}>${(x.u || []).length ? 'Rifai gli argomenti con l\'IA' : 'Crea gli argomenti con l\'IA'}</button><span class="small" id="nsobPl-${k}"></span></div>
        ${field(`Argomenti (${(x.u || []).length})`, `<textarea rows="${Math.min(12, Math.max(3, (x.u || []).length + 1))}" data-topics="${k}" placeholder="Un argomento per riga: titolo — fonte">${H((x.u || []).map(t => t[0] + (t[1] ? ' — ' + t[1] : '')).join('\n'))}</textarea>`)}
      </fieldset>`; }).join('') || '<p class="nsob-empty">Aggiungi prima gli esami.</p>'}`;
  }
};

// ---------- l'elenco letto dal piano di studi
const iaPronta = () => { const k = KIND(ST.provider); return k === 'none' ? false : k === 'key' ? !!S.keys[ST.provider] : !!S.cli[BIN(ST.provider)]; };
const conIA = () => !letto || piano.leggo || !iaPronta() ? '' : `<p class="small mut"><button type="button" class="btn sm" data-act="rileggiia">Rileggi con l'IA</button> ${H('Se qualcosa non torna: manda il piano di studi a ' + ((S.providers.find(p => p.id === ST.provider) || {}).label || ST.provider) + '.')}</p>`;
const TIPO1 = { tirocinio: 'Tirocinio', attivita: 'Attività', tesi: 'Tesi' };
function elencoPiano() {
  const L = piano.voci, nuove = L.filter(x => !x.gia), gia = L.filter(x => x.gia), tenute = nuove.filter(x => x.tieni);
  const anni = [...new Set(nuove.map(x => x.anno))].sort((a, b) => (a || 9) - (b || 9)), mod = tenute.filter(x => (x.moduli || []).length).length, voti = tenute.filter(x => x.voto).length;
  const riga = x => { const i = L.indexOf(x), d = [x.cfu ? window.CFU.mostra(x.cfu) + ' CFU' : '', x.dubbio ? '' : TIPO1[x.tipo] || '', x.scelta ? 'a scelta' : ''].filter(Boolean).join(' · ');
    return `<li class="nsob-voce${x.tieni ? '' : ' via'}"><label class="nsob-tieni"><input type="checkbox" data-ptieni="${i}" ${x.tieni ? 'checked' : ''}><span><span class="nsob-vn">${H(x.nome)}</span>${d ? ` <small class="mut">${H(d)}</small>` : ''}</span></label>
      ${x.dubbio ? `<label class="small nsob-dub">Esame o tirocinio? <select data-ptipo="${i}">${window.PIANOLETTO.TIPI.map(([k, t]) => `<option value="${k}" ${x.tipo === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>` : ''}
      <label class="small nsob-psup"><input type="checkbox" data-psup="${i}" ${x.sup ? 'checked' : ''} ${x.tieni ? '' : 'disabled'}> Già superato</label></li>`; };
  return `${piano.senzaPoppler ? `<p class="nsob-box small" role="note">${POPPLER_COME[piano.senzaPoppler] || POPPLER_COME.linux}</p>` : ''}${piano.nota ? `<p class="small">${H(piano.nota)}</p>` : ''}
    <p><b>${nuove.length ? `${tenute.length} da aggiungere su ${nuove.length}` : 'Niente di nuovo da aggiungere'}</b>${nuove.length ? ' · <span class="small mut">togli la spunta a quello che non ti serve</span>' : ''}</p>
    ${anni.map(a => { const G = nuove.filter(x => x.anno === a); return `<section class="nsob-anno"><div class="row"><h3>${a ? a + '° anno' : 'Anno non indicato'}</h3>${G.length > 1 ? `<button type="button" class="lnk small" data-pannosup="${a}">${G.every(x => x.sup) ? 'Nessuno superato' : 'Tutti già superati'}</button>` : ''}</div><ul class="nsob-voci">${G.map(riga).join('')}</ul></section>`; }).join('')}
    ${gia.length ? `<details class="nsob-sez"><summary><b>Ci sono già</b> <span class="mut small">${gia.length}</span></summary><p class="small mut">Non diventano doppioni e i voti non cambiano. Prendono dal piano solo CFU, anno e moduli, se mancano.</p><ul class="nsob-list small">${gia.map(x => `<li>${H(x.gia.n)}${x.gia.n !== x.nome ? ` <span class="mut">(nel piano: ${H(x.nome)})</span>` : ''}</li>`).join('')}</ul></details>` : ''}
    ${mod || voti ? `<p class="small mut">${mod ? 'I moduli trovati nel piano si tengono: li vedi dopo, nei Dati di ogni esame.' : ''} ${voti ? 'Anche i voti del libretto si tengono: li vedi dopo, tra gli esami superati.' : ''}</p>` : ''}
    <div class="row"><button type="button" class="btn" data-act="rileggi">Ricomincia da un altro piano</button></div>${conIA()}`;
}
function elenco(esami, nota, senzaPoppler) {
  piano.voci = window.PIANOLETTO.prepara(esami, P); piano.nota = nota || ''; piano.senzaPoppler = senzaPoppler || ''; dirty = true;
}
// compila i campi del passo «Corso» che sono ancora vuoti con i dati letti nel file
function compilaDaPiano(info) {
  const fatti = [];
  if (info.corso && !String(P.corsoDiLaurea || '').trim()) { P.corsoDiLaurea = info.corso; fatti.push('nome del corso'); }
  if ([1, 2, 3, 4, 5, 6].includes(+info.durata) && +P.durata !== +info.durata) { P.durata = +info.durata; fatti.push('tipo di corso'); }
  if (nc(info.cfuTotali) && !nc(P.cfuTotali)) { P.cfuTotali = nc(info.cfuTotali); fatti.push('CFU totali'); }
  if (+info.coorte && !P.percorso.inizio) { P.percorso.inizio = info.coorte + '-10-01'; fatti.push('inizio del percorso'); }
  const y = +(P.percorso.inizio || '').slice(0, 4);
  if (y && +P.durata && !P.scadenza) { const f = (y + +P.durata * (P.percorso.parziale ? 2 : 1)) + '-07-31'; if (f > today()) { P.scadenza = f; fatti.push('fine del percorso'); } }
  annoDaInizio();
  if (+P.anno && +P.anno !== 7 && +P.durata && +P.anno > +P.durata) P.anno = 0;
  return fatti;
}
// file o testo incollato: legge il computer, poi si conferma l'elenco. L'IA rilegge solo se glielo si chiede
let letto = null;   // l'ultimo piano dato, per rileggerlo; non si salva
async function leggi(nome, data, ia) {
  letto = { nome, data }; piano.leggo = true; render();
  try {
    const r = await api('setup/pianostudi', { name: nome, data, ia: !!ia });
    let esami = r.esami;
    if (!esami.length && piano.via === 'testo') esami = window.PIANOLETTO.daNomi(piano.testo);
    piano.leggo = false;
    if (!esami.length) { render(); msg('Qui non ho trovato insegnamenti: prova un altro file, oppure scrivi i nomi.', true); return; }
    const fatti = compilaDaPiano(Object.assign({ durata: r.anni }, r.info || {}));
    elenco(esami, (r.letto === 'ocr' || r.letto === 'ia-immagine' ? 'Testo riconosciuto dall\'immagine: controlla bene i nomi. ' : '') + (fatti.length ? 'Compilati anche: ' + fatti.join(', ') + '.' : ''), r.senzaPoppler);
    render();
  } catch (e) {
    piano.leggo = false;
    // testo senza crediti: ogni riga è un nome
    const L = piano.via === 'testo' ? window.PIANOLETTO.daNomi(piano.testo) : [];
    if (L.length) { elenco(L, 'Non ho trovato i crediti: ho preso ogni riga come un nome.'); render(); return; }
    render(); msg(e.message || 'Non riuscito', true);
  }
}
async function caricaPiano(file) {
  if (file.size > 25e6) { msg('File troppo grande (massimo 25 MB).', true); return; }
  try {
    const data = await new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = () => ko(new Error('Non riesco a leggere il file.')); r.readAsDataURL(file); });
    await leggi(file.name, data);
  } catch (e) { msg(e.message || 'Non riuscito', true); }
}
const base64 = s => { const b = new TextEncoder().encode(s); let o = ''; for (const x of b) o += String.fromCharCode(x); return btoa(o); };

// ---------- anno di corso e cartelle degli esami trovate da sole
const DURATE = [[0, 'Scegli…'], [3, 'Laurea triennale (3 anni)'], [2, 'Laurea magistrale (2 anni)'], [5, 'Magistrale a ciclo unico (5 anni)'], [6, 'Magistrale a ciclo unico (6 anni)'], [4, 'Corso di 4 anni (es. bachelor estero)'], [1, 'Master o corso di 1 anno']];
const ORD = ['', 'Primo', 'Secondo', 'Terzo', 'Quarto', 'Quinto', 'Sesto'];
function anniDi() {
  const n = +P.durata || 6;
  return [[0, 'Scegli…']].concat(Array.from({ length: n }, (_, i) => [i + 1, ORD[i + 1] + ' anno']), [[7, 'Fuori corso']]);
}
// anno in corso dalla data di immatricolazione: l'anno accademico comincia a settembre
function annoDaInizio() {
  const m = /^(\d{4})-(\d{2})/.exec(P.percorso.inizio || ''); if (!m) return;
  const aa = d => d.getFullYear() - (d.getMonth() < 8 ? 1 : 0);
  let n = aa(new Date()) - aa(new Date(+m[1], +m[2] - 1, 1)) + 1;
  if (n < 1) return;
  if (P.percorso.parziale) n = Math.ceil(n / 2);   // tempo parziale: ogni anno di corso dura due anni accademici
  P.anno = +P.durata && n > +P.durata ? 7 : Math.min(n, 7);
}
const annoSel = () => `<select data-b="anno">${anniDi().map(([v, t]) => `<option value="${v}" ${+P.anno === v ? 'selected' : ''}>${H(t)}</option>`).join('')}</select>`;
const annoCorr = () => Math.min(+P.anno || 0, +P.durata || 7) || (+P.anno === 7 ? 7 : 0);
// proposta per una cartella: collegarla a un esame che c'è già, aggiungerla (da preparare o superata) o lasciarla fuori
function proposta(x, presi) {
  const usate = new Set(Object.values(P.esami).map(e => e.cartella).concat(P.superati.map(f => f.cartella)).filter(Boolean));
  if (usate.has(x.cartella) || x.stato === 'altro') return 'no';
  const g = window.PIANOLETTO.giaIn(P, x.nome, 'esame', 0, presi);
  if (g) { presi.add(g.k); x.gia = { k: g.k, forma: g.forma, n: g.x.n }; return g.x.cartella ? 'no' : 'collega'; }
  if (x.stato === 'fatto') return 'sup';
  if (x.stato === 'dafare') return 'prep';
  const a = +P.anno === 7 ? 99 : annoCorr();
  if (!x.anno || !a) return 'prep';
  return x.anno < a ? 'sup' : x.anno === a || a === 99 ? 'prep' : 'no';
}
const proponi = L => { const presi = new Set(); return L.map(x => { x.scelta = proposta(x, presi); x.parti = (x.moduli || []).length >= 2 ? 'moduli' : 'no'; return x; }); };
async function cerca() {
  if (!P.cartelle.radice) { msg('Indica prima la cartella principale qui sopra.', true); return; }
  msg('Cerco le cartelle degli esami…');
  try {
    const r = await api('setup/scan', { path: P.cartelle.radice, docenti: docentiNoti() });
    scan = { anni: r.anni, voci: proponi(r.esami) };
    render(); msg(r.esami.length ? '' : 'Nessuna cartella con materiale di studio trovata.');
  } catch (e) { msg(e.message || 'Non riuscito', true); }
}
// cognomi dei docenti già noti (profilo e piano di studi): le loro sottocartelle sono moduli
function docentiNoti() {
  const s = new Set(Object.keys(P.docenti || {}));
  for (const x of Object.values(P.esami || {})) for (const d of String(x.docente || '').split(/[,;/]|\be\b/)) { const w = d.trim().split(/\s+/).pop(); if (w && w.length >= 3) s.add(w.toLowerCase()); }
  return [...s].slice(0, 80);
}
// Lettura approfondita: l'IA guarda i nomi di cartelle e file (non il contenuto) e propone esami e moduli.
// La lettura delle sole cartelle resta: si torna a quella con un clic.
async function leggiConIA() {
  if (!scan) return;
  const noti = [...Object.values(P.esami || {}).map(x => [x.n, x.docente].filter(Boolean).join(' · ')), ...P.superati.map(x => x.n)];
  scan.leggo = true; render(); msg('L\'IA legge i nomi delle cartelle e dei file…');
  try {
    const r = await api('setup/struttura', { path: P.cartelle.radice, docenti: docentiNoti(), noti });
    if (!r.esami.length) { scan.leggo = false; render(); msg('L\'IA non ha riconosciuto esami: resta la lettura delle cartelle.', true); return; }
    scan.base = scan.base || scan.voci;
    scan.voci = proponi(r.esami);
    scan.ia = true; scan.leggo = false;
    render(); msg(`Lettura approfondita: ${r.esami.length} esami.${r.tagliato ? ' La cartella è molto grande: l\'IA ha visto solo una parte dei file.' : ''}`);
  } catch (e) { scan.leggo = false; render(); msg(e.message || 'Non riuscito', true); }
}
// sottocartelle di un esame: moduli dentro l'esame, esami separati, oppure niente. I dettagli si sistemano dopo, nei Dati
const partiDi = x => (x.moduli || []).length ? x.moduli : x.sotto || [];
function partiHtml(x, i) {
  const c = partiDi(x);
  if (x.stato === 'altro' || c.length < 2 || (!(x.moduli || []).length && c.length > 4)) return '';
  return `<label class="small nsob-str">Dentro: ${H(c.map(m => m.nome).join(', '))} <select data-scparti="${i}" aria-label="${H('Le parti di ' + x.nome)}">${[['moduli', 'Sono moduli'], ['separati', 'Sono esami separati'], ['no', 'Non sono parti dell\'esame']].map(([k, t]) => `<option value="${k}" ${x.parti === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
}
function scanHtml() {
  if (!scan) return '';
  if (!scan.voci.length) return '<div class="nsob-box">Nessuna cartella con materiale di studio nella cartella principale.</div>';
  const a = annoCorr(), anni = scan.anni;
  const st = scan.voci.some(x => x.stato === 'fatto' || x.stato === 'dafare');
  const nota = st ? 'Le tue cartelle dicono già quali esami hai superato e quali sono da fare: la proposta segue quelle.' + (anni.length ? ` Riconosciuti anche gli anni ${anni.map(x => x + '°').join(', ')}.` : '') : anni.length
    ? `Ho riconosciuto le cartelle degli anni ${anni.map(x => x + '°').join(', ')}.` + (a && a > 1 ? ` Sei ${+P.anno === 7 ? 'fuori corso' : 'al ' + a + '° anno'}: propongo come <b>già superati</b> gli esami degli anni prima e <b>da preparare</b> quelli di quest'anno.` : a === 1 ? ' Sei al primo anno: propongo da preparare solo quelli del primo anno.' : ' Scegli l\'anno in corso in «Corso e modalità» per una proposta migliore.')
    : (a > 1 ? `Le cartelle non sono divise per anno: sei al ${a}° anno, quindi segna come <b>già superati</b> gli esami che hai già dato.` : 'Controlla la proposta e cambia quello che non va.');
  const O = x => (x.gia ? [['collega', 'È la cartella di «' + x.gia.n + '»']] : []).concat([['prep', 'Aggiungi: da fare'], ['sup', 'Aggiungi: superato'], ['no', 'Lascia stare']]);
  return `<div class="nsob-box nsob-scan"><b>Cartelle trovate: ${scan.voci.length}</b><p class="small">${nota}</p>
    <div class="nsob-scanbar">${scan.ia ? `<span class="small">Lettura approfondita dell'IA.</span><button type="button" class="btn" data-act="scanbase">Torna alla lettura delle cartelle</button>` : `<button type="button" class="btn" data-act="scania" ${scan.leggo ? 'disabled' : ''}>${scan.leggo ? 'L\'IA sta leggendo…' : 'Lettura approfondita con l\'IA'}</button><small class="mut">Come farebbe una persona: l'IA guarda i nomi di cartelle e file (non il contenuto) e riconosce esami, moduli e docenti. Ai nomi arriva solo l'IA che hai scelto.</small>`}</div>
    <div class="nsob-scanl">${scan.voci.map((x, i) => `<div class="nsob-scanr"><span><b>${H(x.nome)}</b><small class="mut">${H(x.cartella)} · ${x.file} file${x.anno ? ' · ' + x.anno + '° anno' : ''}${x.stato === 'fatto' ? ' · in una cartella di esami superati' : x.stato === 'dafare' ? ' · in una cartella di esami da fare' : x.stato === 'altro' ? ' · non sembra un esame' : ''}</small>${x.nota ? `<small class="mut nsob-nota">IA: ${H(x.nota)}</small>` : ''}${partiHtml(x, i)}</span>
      <select data-scan="${i}" aria-label="${H(x.nome)}">${O(x).map(([v, t]) => `<option value="${v}" ${x.scelta === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div>`).join('')}</div>
    <div class="row"><button type="button" class="btn pri" data-act="scanok">Usa queste scelte</button><button type="button" class="btn" data-act="scanno">Chiudi</button></div></div>`;
}
// cartelle dei moduli: abbinate per nome ai moduli del piano; senza moduli nel piano, i moduli sono le cartelle
function modCartelle(o, mod) {
  if (!(o.moduli || []).length) { o.moduli = mod.map(m => ({ n: m.nome, cfu: 0, cartella: m.cartella })); return; }
  for (const m of o.moduli) {
    const a = window.PIANOLETTO.parole(m.n); let best = null, bs = 0;
    for (const c of mod) { const b = window.PIANOLETTO.parole(c.nome), s = [...a].filter(w => b.has(w)).length / Math.max(1, Math.min(a.size, b.size)); if (s > bs) { bs = s; best = c; } }
    if (best && bs >= 0.5) m.cartella = best.cartella;
  }
}
function applicaScan() {
  let n = 0, c = 0;
  const L = P.superati, usati = new Set([...Object.keys(P.esami), ...L.map(f => f.k)]), PL = window.PIANOLETTO;
  const metti = (nome, x, scelta, mod) => {
    if (scelta === 'prep') { const k = PL.slug(nome, usati); P.esami[k] = Object.assign({ n: nome, k: nome.slice(0, 18), c: PL.COLORI[Object.keys(P.esami).length % PL.COLORI.length], fmt: '', exam: '', cartella: x.cartella, rip: '', u: [] }, x.anno ? { anno: x.anno } : {}, mod.length ? { moduli: mod } : {}); }
    else L.push(Object.assign({ k: PL.slug('sup' + (L.length + 1), usati), n: nome, cfu: 0, voto: '', d: '', cartella: x.cartella }, x.anno ? { anno: x.anno } : {}, mod.length ? { moduli: mod } : {}));
    n++;
  };
  for (const x of scan.voci) {
    if (x.scelta === 'no') continue;
    const parti = x.parti === 'no' ? [] : partiDi(x), mod = x.parti === 'moduli' ? parti.map(m => ({ n: m.nome, cfu: 0, cartella: m.cartella })) : [];
    if (x.scelta === 'collega') { const o = x.gia.forma === 'esame' ? P.esami[x.gia.k] : L.find(f => f.k === x.gia.k); if (o) { o.cartella = x.cartella; delete o.nomat; if (mod.length) modCartelle(o, parti); c++; } continue; }
    if (x.parti === 'separati' && parti.length >= 2) for (const m of parti) metti(m.nome, { cartella: m.cartella || x.cartella, anno: x.anno }, x.scelta, []);
    else metti(x.nome, x, x.scelta, mod);
  }
  scan = null; dirty = true; render();
  msg(`${c ? c + ' cartelle collegate. ' : ''}${n ? n + ' esami aggiunti. ' : ''}Premi «Salva» per tenerli.`);
}
const nomeCartella = n => String(n || '').replace(/[\/\\:*?"<>|\u0000-\u001f]+/g, ' ').replace(/^\.+/, '').replace(/\s+/g, ' ').trim().slice(0, 80).replace(/[. ]+$/, '');   // niente punti o spazi in fondo (Windows)
const radiceProposta = () => '~/Documents/' + (nomeCartella(P.corsoDiLaurea).replace(/^(corso di )?laurea( magistrale| triennale)?( a ciclo unico)? in /i, '') || 'Università');

// ---------- campi e pulsanti
function setPath(b, v) {
  const parts = b.split('.');
  let o = P;
  for (let i = 0; i < parts.length - 1; i++) o = o[parts[i]] = o[parts[i]] || {};
  o[parts[parts.length - 1]] = b === 'cfuTotali' ? (v === '' ? undefined : +v) : v;
}
function onInput(e) {
  if (e.target.dataset && e.target.dataset.pf) { F[e.target.dataset.pf] = e.target.value; clearTimeout(tempoF); tempoF = setTimeout(salvaBozza, 200); return; }
  if (e.target.dataset && e.target.dataset.pffile) { const f = e.type === 'change' && e.target.files[0]; if (f) { e.target.value = ''; prendiFile(f); } return; }
  const t = e.target, cambio = e.type === 'change';
  if (t.name === 'prov' && e.type === 'change') { ST.provider = t.value; ST.apiKey = ''; dirty = true; render(); return; }
  if (t.dataset.st) { ST[t.dataset.st] = t.type === 'checkbox' ? t.checked : t.value; dirty = true; return; }
  if (t.dataset.intx && e.type === 'change') { const set = new Set(P.interessi || []); t.value.split(',').map(x => x.trim().slice(0, 60)).filter(Boolean).forEach(x => set.add(x)); P.interessi = [...set].slice(0, 24); t.value = ''; dirty = true; render(); return; }
  if (t.dataset.intx) return;
  if (t.dataset.int) { const set = new Set(P.interessi || []); if (t.checked) set.add(t.dataset.int); else set.delete(t.dataset.int); P.interessi = [...set]; dirty = true; return; }
  if (t.dataset.scparti != null) { scan.voci[+t.dataset.scparti].parti = t.value; return; }
  if (t.dataset.scan != null) { scan.voci[+t.dataset.scan].scelta = t.value; return; }
  if (t.dataset.ptesto) { piano[t.dataset.ptesto] = t.value; if (cambio) salvaBozza(); return; }
  if (t.dataset.ptieni != null || t.dataset.psup != null || t.dataset.ptipo != null) {
    if (!cambio) return;
    if (t.dataset.ptieni != null) piano.voci[+t.dataset.ptieni].tieni = t.checked; else if (t.dataset.psup != null) Object.assign(piano.voci[+t.dataset.psup], { sup: t.checked, mia: true }); else piano.voci[+t.dataset.ptipo].tipo = t.value;
    dirty = true; render(); return;
  }
  if (t.dataset.pausa) { if (e.type === 'change') { P.pausa = P.pausa || {}; const s = new Set(P.pausa.togli || []); if (t.checked) s.delete(t.dataset.pausa); else s.add(t.dataset.pausa); P.pausa.togli = [...s].sort(); dirty = true; render(); } return; }
  if (t.dataset.studiochiusure) { if (e.type === 'change') { P.pausa = Object.assign({}, P.pausa, { studioChiusure: t.checked }); dirty = true; render(); } return; }
  if (t.dataset.miodata) return;
  if (t.dataset.uni) { if (e.type === 'change') { sceltaUni(t.value); dirty = true; render(); } return; }
  if (t.dataset.lingua) { if (e.type === 'change' && window.I18N) window.I18N.set(t.value); return; }
  if (t.dataset.piano && e.type === 'change') { if (t.files && t.files[0]) caricaPiano(t.files[0]); return; }
  if (t.dataset.parziale) { if (e.type === 'change') { P.percorso.parziale = t.checked; if (P.scadenza && /-07-31$/.test(P.scadenza)) P.scadenza = ''; compilaDaPiano({}); dirty = true; render(); } return; }
  if (t.dataset.org) { if (e.type === 'change' && t.checked) { P.cartelle.org = t.dataset.org; dirty = true; render(); } return; }
  if (t.dataset.b) { setPath(t.dataset.b, t.value); dirty = true; salvaBozza(); if (t.dataset.b === 'percorso.inizio' || t.dataset.b === 'durata') annoDaInizio(); if (t.dataset.b === 'anno' && cambio && piano.voci) riproponi(); if (t.dataset.rerender && cambio) render(); return; }
  if (t.dataset.topics) {
    // gli argomenti che restano (stesso titolo) tengono il loro codice: progressi e flashcard non si perdono
    const prima = (P.esami[t.dataset.topics].u || []).filter(Array.isArray), usati = new Set();
    P.esami[t.dataset.topics].u = t.value.split('\n').map(l => l.trim()).filter(Boolean).map(l => {
      const m = l.split(/\s+[—–-]\s+/), v = prima.find(x => x[0] === m[0] && x[2] && !usati.has(x[2]));
      if (v) usati.add(v[2]);
      return v ? [m[0], m.slice(1).join(' — '), v[2]] : [m[0], m.slice(1).join(' — ')];
    });
    dirty = true;
  }
}
// cambia l'anno in corso: la proposta dei superati si rifà per le voci che la persona non ha toccato
function riproponi() { const a = window.PIANOLETTO.annoCorr(P); if (piano.voci.some(v => v.voto || v.data)) return; for (const v of piano.voci) if (!v.mia) v.sup = !!a && !!v.anno && v.anno < a; }

function validate() {
  const id = solo || stepId();
  if (piano.leggo) return 'Attendi: sto ancora leggendo il piano di studi.';
  if (prima) return id === 'tu' && !P.disciplina ? 'Scegli la disciplina.' : id === 'piano' && piano.voci && window.PIANOLETTO.troppe(P, piano.voci) ? 'Sono troppe voci: tieni al massimo 60 esami da fare e 60 attività.' : '';
  if (id === 'piano') return !piano.voci ? 'Prima carica, incolla o scrivi il piano di studi.' : window.PIANOLETTO.troppe(P, piano.voci) ? 'Sono troppe voci: tieni al massimo 60 esami da fare e 60 attività.' : '';
  if (id !== 'corso') return '';
  if (modo() === 'curioso' && !(P.interessi || []).length) return 'Scegli almeno un tema.';
  if (modo() === 'phd' && !(P.dottorato && P.dottorato.inizio)) return 'Scrivi la data di inizio del dottorato.';
  if (modo() !== 'curioso' && modo() !== 'concorsi' && !String(P.corsoDiLaurea || '').trim()) return modo() === 'phd' ? 'Scrivi il nome del corso di dottorato.' : 'Scrivi il nome del corso di laurea.';
  if (!P.disciplina) return 'Scegli la disciplina.';
  if (P.scadenza && P.percorso.inizio && P.scadenza <= P.percorso.inizio) return 'La fine del percorso deve venire dopo l\'inizio.';
  if (P.scadenza && P.scadenza <= today()) return 'La fine del percorso deve essere nel futuro.';
  return '';
}

async function saveAll() {
  if (!P.disciplina) throw new Error('Scegli la disciplina nel passo del corso.');
  if (piano.voci && modo() === 'studente') P = window.PIANOLETTO.applica(P, piano.voci).P;
  piano = pianoVuoto();
  P.ordine = [...new Set((P.ordine || []).concat(Object.keys(P.esami)))].filter(k => P.esami[k]);
  const body = { profile: P, settings: { provider: ST.provider, model: ST.model, allowExec: ST.allowExec } };
  if (ST.apiKey && !ST.provider.endsWith('-cli')) body.apiKey = { provider: ST.provider, value: ST.apiKey };
  await api('setup/save', body);
  ST.apiKey = ''; dirty = false;
  S = await api('setup/state');
}

async function onClick(e) {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  const d = b.dataset;
  try {
    if (d.go != null) { const v = +d.go > step ? validate() : ''; if (v) { msg(v, true); return; } step = +d.go; render(); return; }
    if (d.act === 'close') { close(); return; }
    if (d.pfpag) { await voltaPagina(+d.pfpag); const q = root.querySelector(`[data-pfpag="${d.pfpag}"]:not(:disabled)`) || root.querySelector('#pfPag'); if (q) q.focus({ preventScroll: true }); return; }
    if (d.act === 'pfhome') { vaiHome(); return; }
    if (d.act === 'pfriprendi') { strada = 'file'; render(); return; }
    if (d.act === 'pfcarta') { chiudiFile(); errF = ''; F = PF.nuovo({ carta: true }); strada = 'file'; render(); return; }
    if (d.act === 'pfpiano' || d.act === 'pfaltre') { strada = 'piano'; step = 0; errF = ''; render(); if (d.act === 'pfaltre') { const r = root.querySelector('input[name="modo"]:not(:checked)'); if (r) { r.focus(); if (r.scrollIntoView) r.scrollIntoView({ block: 'center' }); } } return; }
    if (d.act && d.act.startsWith('pf')) { b.disabled = true; try { await passoFile(d.act); } finally { b.disabled = false; } return; }
    if (d.parte) { solo = d.parte; render(); return; }
    if (d.via) { piano.via = d.via; piano.voci = null; letto = null; render(); const c = root.querySelector('[data-ptesto], [data-piano]'); if (c) c.focus({ preventScroll: true }); return; }
    if (d.act === 'leggitesto') { if (!piano.testo.trim()) { msg('Incolla prima il testo.', true); return; } await leggi('piano.txt', base64(piano.testo)); return; }
    if (d.act === 'legginomi') { const L = window.PIANOLETTO.daNomi(piano.nomi); if (!L.length) { msg('Scrivi almeno un nome.', true); return; } elenco(L); render(); return; }
    if (d.act === 'rileggiia') { if (letto) await leggi(letto.nome, letto.data, true); return; }
    if (d.act === 'rileggi') { piano.voci = null; render(); return; }
    if (d.pannosup != null) { const G = piano.voci.filter(x => !x.gia && x.anno === +d.pannosup), su = !G.every(x => x.sup); for (const x of G) if (x.tieni) Object.assign(x, { sup: su, mia: true }); dirty = true; render(); return; }
    if (d.act === 'demo') { root.remove(); root = null; document.removeEventListener('keydown', onKey); try { sessionStorage.setItem('ns-onb-later', '1'); } catch (er) { /* ok */ } showBanner(); return; }
    if (d.act === 'prev') { if (step) step--; else strada = ''; render(); return; }
    if (d.act === 'next') { const v = validate(); if (v) { msg(v, true); return; } step++; render(); return; }
    if (d.act === 'finish') {
      const v = validate(); if (v) { msg(v, true); return; }
      // IA non scelta qui: se il programma dell'abbonamento non c'è, si parte senza IA (la si collega quando serve)
      if (prima && (KIND(ST.provider) === 'cli' || KIND(ST.provider) === 'local') && !S.cli[BIN(ST.provider)]) ST.provider = 'nessuna';
      msg('Salvo…'); const da = solo; await saveAll();
      if (prima) { togliBozza(); const PI = window.PIANO, MS = window.MENUSTATO; if (PI && MS && !MS.haDati(PI.st)) { PI.st.menu = MS.comincia(PI.st.menu); PI.save(); } }   // chi comincia da zero ha il menu breve
      location.hash = da ? '#impostazioni/' + ({ ia: 'ia', cartelle: 'cartelle', materiale: 'cartelle' }[da] || 'studio') : { phd: '#dottorato', curioso: '#scopri' }[modo()] || '#home';
      location.reload(); return;
    }
    if (d.act === 'recheck') { S = await api('setup/state'); render(); return; }
    if (d.act === 'test') {
      const out = root.querySelector('#nsobTest'); out.textContent = 'Salvo e provo… (può volerci qualche secondo)';
      await api('setup/save', { settings: { provider: ST.provider, model: ST.model, allowExec: ST.allowExec }, apiKey: ST.apiKey && !ST.provider.endsWith('-cli') ? { provider: ST.provider, value: ST.apiKey } : undefined });
      ST.apiKey = ''; S = await api('setup/state'); window.NS.info.provider = ST.provider;
      try { const r = await api('setup/test'); out.innerHTML = `<span class="ok">✓ Funziona: «${H(r.text)}»</span>`; }
      catch (er) { out.innerHTML = `<span class="no">✗ ${H(er.message || er.code)}</span>`; }
      return;
    }
    if (d.act === 'addmio') {
      const i = root.querySelector('[data-miodata]'), v = i && i.value;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(v || '')) { msg('Scegli prima la data.', true); return; }
      const s = new Set(P.festivi || []); s.add(v); P.festivi = [...s].sort().slice(-60); dirty = true; sez['pausa-mio'] = true; render(); return;
    }
    if (d.delmio) { P.festivi = (P.festivi || []).filter(x => x !== d.delmio); dirty = true; render(); return; }
    if (d.act === 'scan') { await cerca(); return; }
    if (d.act === 'scanok') { applicaScan(); return; }
    if (d.act === 'scanno') { scan = null; render(); return; }
    if (d.act === 'scania') { leggiConIA(); return; }
    if (d.act === 'login') { accedi(ST.provider); return; }
    if (d.act === 'loginno') { clearInterval(loginTimer); api('setup/login', { provider: ST.provider, azione: 'annulla' }).catch(() => {}); Object.assign(LOGIN[ST.provider] || {}, { inCorso: false, url: '' }); accessoAgg(ST.provider); return; }
    if (d.act === 'logincod') { const c = (document.querySelector('[data-logincod]') || {}).value || ''; if (c.trim()) api('setup/login', { provider: ST.provider, azione: 'codice', codice: c.trim() }).then(() => msg('Codice inviato.')).catch(e => msg(e.message, true)); return; }
    if (d.act === 'scanbase') { if (scan.base) { scan.voci = scan.base; delete scan.base; } scan.ia = false; render(); return; }
    if (d.act === 'import') {
      if (dirty) await saveAll();
      busy = true; render(); root.querySelector('#nsobImp').textContent = 'Leggo i file… può richiedere qualche minuto con molti PDF.';
      try { const r = await api('setup/import', {}); results = Object.fromEntries(r.map(x => [x.k, x])); S = await api('setup/state'); }
      finally { busy = false; render(); }
      return;
    }
    if (d.plan) {
      const k = d.plan;
      if (dirty) await saveAll();
      busy = true; render(); root.querySelector('#nsobPl-' + k).textContent = 'L\'IA sta leggendo l\'indice del materiale…';
      try { const r = await api('setup/plan', { key: k }); P.esami[k].u = r.u; if (!P.esami[k].days) P.esami[k].days = r.u.length; S = await api('setup/state'); busy = false; render(); root.querySelector('#nsobPl-' + k).innerHTML = `<span class="ok">✓ ${r.u.length} argomenti: controllali qui sotto</span>`; }
      catch (er) { busy = false; render(); root.querySelector('#nsobPl-' + k).innerHTML = `<span class="no">✗ ${H(er.message || er.code)}</span>`; }
      return;
    }
    if (d.pick) {   // la finestra delle cartelle è una sola in tutta l'app (web/sceglicartella.js)
      const c = await window.SCEGLICARTELLA(d.pick.split('.').reduce((o, x) => o && o[x], P) || P.cartelle.radice || '~');
      if (c) { setPath(d.pick, c); dirty = true; render(); } return;
    }
  } catch (er) { busy = false; msg(er.message || er.code || 'Non riuscito', true); }
}

// ---------- ingresso: primo avvio, menu, banner
function showBanner() {
  if (document.getElementById('nsobBan')) return;
  const b = document.createElement('div');
  b.id = 'nsobBan'; b.className = 'nsob-ban';
  b.innerHTML = '<span>Stai guardando un <b>profilo di esempio</b>.</span><button type="button" class="btn pri">Configura il mio corso</button>';
  b.querySelector('button').onclick = () => { b.remove(); open(); };
  document.body.prepend(b);
}
window.NS.setup = open;
// icona appena creata all'avvio: lo dico una volta, con dove trovarla
{ const L = window.NS.info.launcher; if (L && L.nuovo) {
  const b = document.createElement('div'); b.className = 'nsob-ban'; b.id = 'nsLauncher';
  const dove = L.piattaforma === 'darwin' ? 'in Applicazioni della tua cartella Inizio (cercala con ⌘ + Spazio, «Memoria»): trascinala nel Dock' : L.piattaforma === 'win32' ? 'sulla Scrivania e nel menu Start' : 'nel menu delle applicazioni';
  b.innerHTML = `<span>Ho creato l'icona <b>Memoria</b> ${dove}. D'ora in poi apri Memoria da lì, con il doppio clic.</span><button type="button" class="btn">Ok</button>`;
  b.querySelector('button').onclick = () => b.remove();
  document.body.prepend(b);
} }
if (window.NS.info.isExample) { let later = false; try { later = sessionStorage.getItem('ns-onb-later') === '1'; } catch (e) { /* ok */ } if (later) showBanner(); else open(); }
// chiuso mentre leggeva un'altra pagina dopo la prima flashcard: si riprende da lì
else { const b = leggiBozza(), f = b && b.strada === 'file' && PF.pulisci(b.F); if (f && f.k && f.p !== 'fatto' && (window.NS_PROFILE.esami || {})[f.k]) open('file'); else if (f) togliBozza(); }
})();
