/* Memoria: configurazione guidata.
   Si apre da sola al primo avvio (quando c'è ancora il profilo di esempio) e in qualsiasi momento
   dal menu, alla voce «Impostazioni». Tutto resta sul computer: profilo in private/, chiavi in .env. */
(() => {
'use strict';
// CFU letti col punto o con la virgola, a mezzi punti (web/cfu.js)
const nc = v => (window.CFU ? window.CFU.leggi(v) : +v) || 0;

if (!window.NS || !window.claude || !window.claude.local) return; // solo nella versione locale
const api = window.NS.api;
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
// colori degli esami: otto tinte ben distinte tra loro, anche per chi non distingue bene i colori (palette controllata)
const COLORS = ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef', '#eb6263', '#0b7285', '#b8731a'];
const STEPS_ALL = [['benvenuto', 'Benvenuto'], ['ia', 'IA'], ['corso', 'Corso'], ['cartelle', 'Cartelle'], ['esami', 'Esami'], ['materiale', 'Materiale'], ['fine', 'Fine']];
// passi della configurazione secondo la modalità: lo studente prepara esami e appelli, il dottorando il percorso, il curioso solo i temi
// le modalità vengono da web/modalita.js (un dato solo per app e server)
const MODI = window.MODALITA.elenco().map(m => [m.k, m.nome, m.descr]);
const STEPS_OF = Object.fromEntries(window.MODALITA.chiavi().map(k => [k, window.MODALITA.di(k).passi]));
const modo = () => (MODI.some(m => m[0] === P.modalita) ? P.modalita : 'studente');
// prima configurazione (B3): quattro passi, ognuno si salta e si riprende; obbligatorie solo modalità e disciplina.
// IA, cartelle, materiale, notifiche e telefono si chiedono quando servono (e nella Home, «Completa la configurazione»: web/completa.js).
const PRIMI = Object.fromEntries(window.MODALITA.chiavi().map(k => [k, window.MODALITA.di(k).primi]));
let prima = false;
const steps = () => prima ? PRIMI[modo()] : STEPS_OF[modo()] ? STEPS_ALL.filter(x => STEPS_OF[modo()].includes(x[0])) : STEPS_ALL;
// se si chiude a metà la prima configurazione, si riparte da dove si era (resta solo su questo computer)
const BOZZA = 'memoria.configBozza';
const leggiBozza = () => { try { const b = JSON.parse(localStorage.getItem(BOZZA) || 'null'); return b && b.P && typeof b.P === 'object' ? b : null; } catch (e) { return null; } };
const salvaBozza = () => { if (!prima || !P) return; try { localStorage.setItem(BOZZA, JSON.stringify({ P, step, at: Date.now() })); } catch (e) { /* niente bozza */ } };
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

let sez = { piano: true, prep: true, sup: true, att: true }, ultimo = null;   // sezioni aperte del passo «Esami»; ultimo passo disegnato
let leggePiano = false;   // il piano di studi caricato è ancora in lettura
let S = null, P = null, step = 0, root = null, firstRun = false, dirty = false, picker = null, busy = false, results = {}, scan = null, scanFatto = '', piano = null;
const ST = { provider: 'claude-cli', model: '', apiKey: '', allowExec: false };

const slug = (s, used) => { let b = String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '').slice(0, 6) || 'ex'; let k = b, i = 2; while (used.has(k)) k = b.slice(0, 5) + i++; used.add(k); return k; };
const usedKeys = () => new Set([...Object.keys(P.esami), ...P.superati.map(f => f.k)]);
const today = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };   // data locale, non UTC

function blankProfile() {
  return { versione: 1, titolo: 'Piano esami', corsoDiLaurea: '', disciplina: '', modalita: 'studente', dottorato: {}, interessi: [], ambito: '', inizio: today(), scadenza: '', festivi: [], sessioni: [], esami: {}, ordine: [], superati: [], docenti: {}, cartelle: { radice: '', bioinformatica: '' }, percorso: { inizio: '' } };
}

// open(at, { solo: true }): dalla pagina Impostazioni (web/impostazioni.js) si apre una parte sola (IA, cartelle, corso…), senza i passi
let solo = '';
async function open(at, opz) {
  const unaParte = !!(opz && opz.solo) && VIEW[at];
  if (root) { root.hidden = false; if (unaParte) { solo = at; step = steps().findIndex(s => s[0] === at); render(); } return; }
  solo = unaParte ? at : '';
  try { S = await api('setup/state'); } catch (e) { alert('Non riesco a leggere la configurazione: ' + (e.message || e.code)); return; }
  firstRun = S.isExample;
  P = S.profile ? JSON.parse(JSON.stringify(S.profile)) : blankProfile();
  // «Preferisco la configurazione completa»: la scelta resta finché la configurazione non è finita
  prima = firstRun && (() => { try { return localStorage.getItem('memoria.configCompleta') !== '1'; } catch (e) { return true; } })();
  const bz = prima ? leggiBozza() : null;
  if (bz) P = bz.P;
  // profili salvati prima che la disciplina fosse obbligatoria: restano su Neuroscienze
  if (S.profile && !Object.prototype.hasOwnProperty.call(S.profile, 'disciplina')) P.disciplina = 'neuro';
  P.percorso = P.percorso || { inizio: '' }; P.docenti = P.docenti || {}; P.attivita = window.TIROCINIO ? window.TIROCINIO.conId(P.attivita) : (P.attivita || []); P.esami = P.esami || {}; P.superati = P.superati || []; P.sessioni = P.sessioni || []; P.cartelle = P.cartelle || {};
  Object.assign(ST, { provider: S.settings.provider, model: S.settings.model || '', allowExec: S.settings.allowExec });
  { const i = steps().findIndex(s => s[0] === at); step = firstRun ? 0 : i >= 0 ? i : 1; }
  if (bz) step = Math.max(0, Math.min(+bz.step || 0, steps().length - 1));
  if (solo && !firstRun) { const i = steps().findIndex(s => s[0] === solo); if (i >= 0) step = i; else solo = ''; }
  root = document.createElement('div');
  root.className = 'nsob'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Configurazione di Memoria');
  document.body.appendChild(root);
  root.addEventListener('click', onClick); root.addEventListener('input', onInput); root.addEventListener('change', onInput);
  root.addEventListener('toggle', e => { const t = e.target; if (t.dataset && t.dataset.sez) sez[t.dataset.sez] = t.open; }, true);
  document.addEventListener('keydown', onKey);
  render();
}
function close() {
  if (dirty && !confirm('Hai modifiche non salvate. Chiudere lo stesso?')) return;
  root.remove(); root = null; document.removeEventListener('keydown', onKey);
  solo = '';
}
const onKey = e => { if (e.key === 'Escape' && !picker && !firstRun) close(); };

// ---------- render
// l'elemento attivo si ritrova dopo il ridisegno dai suoi attributi data-*
const chiave = el => [...el.attributes].filter(a => a.name.startsWith('data-')).map(a => `[${a.name}="${a.value.replace(/["\\]/g, '\\$&')}"]`).join('');
function render() {
  // stesso passo: la pagina resta dov'era (scorrimento e campo attivo), invece di tornare in cima a ogni scelta
  const stesso = ultimo === step && root.querySelector('.nsob-body');
  const pos = stesso ? { r: root.scrollTop, b: root.querySelector('.nsob-body').scrollTop, l: [...root.querySelectorAll('.nsob-scanl')].map(x => x.scrollTop) } : null;
  const att = stesso && document.activeElement && root.contains(document.activeElement) ? chiave(document.activeElement) : '';
  ultimo = step;
  const nav = step < 0 || solo ? '' : `<ol class="nsob-steps">${steps().map((s, i) => `<li><button type="button" data-go="${i}" ${i === step ? 'aria-current="step"' : ''}>${i + 1}. ${H(s[1])}</button></li>`).join('')}</ol>`;
  root.innerHTML = `<div class="nsob-card">
    <header><b>${firstRun ? 'Benvenuto in Memoria' : 'Impostazioni'}</b>${solo ? ` <span class="mut">› ${H((steps().find(s => s[0] === solo) || [, ''])[1])}</span>` : ''}<span class="sp"></span>${firstRun ? '' : '<button type="button" class="nsob-x" data-act="close" aria-label="Chiudi">✕</button>'}</header>
    ${nav}<div class="nsob-body">${step < 0 ? welcome() : VIEW[steps()[step][0]]()}</div>
    ${step < 0 ? '' : prima ? piedePrima() : solo ? piedeSolo() : `<footer><p class="nsob-msg" id="nsobMsg" role="status"></p><span class="sp"></span>
      ${step > 0 ? '<button type="button" class="btn" data-act="prev">Indietro</button>' : ''}
      ${steps()[step][0] === 'benvenuto' ? '<button type="button" class="btn pri" data-act="start">Inizia</button>' : steps()[step][0] === 'fine' ? '<button type="button" class="btn pri" data-act="finish">Salva e apri l\'app</button>' : `<button type="button" class="btn pri" data-act="next">${steps()[step][0] === 'esami' ? 'Salva e continua' : 'Avanti'}</button>`}
    </footer>`}
  </div>${picker ? pickerHtml() : ''}`;
  if (pos) {
    root.scrollTop = pos.r; const b = root.querySelector('.nsob-body'); if (b) b.scrollTop = pos.b;
    root.querySelectorAll('.nsob-scanl').forEach((x, i) => { if (pos.l[i] != null) x.scrollTop = pos.l[i]; });
    const a = att && !picker && root.querySelector(att); if (a) a.focus({ preventScroll: true });
  } else {
    const f = root.querySelector('.nsob-body input, .nsob-body select, .nsob-body button');
    if (f && !picker) f.focus({ preventScroll: true });
  }
  salvaBozza();
  if (step >= 0 && steps()[step][0] === 'esami' && P.cartelle.radice && scanFatto !== P.cartelle.radice && (!Object.keys(P.esami).length || (piano && !piano.fatto))) cerca();
}
const piedeSolo = () => `<footer><p class="nsob-msg" id="nsobMsg" role="status"></p><span class="sp"></span>
  <button type="button" class="btn" data-act="close">Chiudi</button><button type="button" class="btn pri" data-act="finish">Salva</button></footer>`;
const piedePrima = () => {
  const id = stepId();
  return `<footer><p class="nsob-msg" id="nsobMsg" role="status"></p><span class="sp"></span>
    ${step > 0 ? '<button type="button" class="btn" data-act="prev">Indietro</button>' : ''}
    ${id === 'esami' || id === 'studio' ? '<button type="button" class="btn" data-act="salta">Salta: lo faccio dopo</button>' : ''}
    ${id === 'pronto' ? '<button type="button" class="btn pri" data-act="finish">Salva e apri l\'app</button>' : '<button type="button" class="btn pri" data-act="next">Avanti</button>'}</footer>`;
};
const msg = (t, bad) => { const m = root && root.querySelector('#nsobMsg'); if (m) { m.textContent = t || ''; m.classList.toggle('bad', !!bad); } };

// passo 1: benvenuto e com'è usare Memoria, secondo la modalità scelta (la descrizione cambia con la scelta)
const ESPERIENZA = {
  studente: [['Ogni giorno sai cosa studiare.', 'Il planner divide gli argomenti nei giorni prima di ogni appello, con un ripasso il sabato e una simulazione d\'esame alla fine.'],
    ['Studi con una sessione guidata.', 'Tre tempi: pagina bianca all\'inizio, studio attivo a metà, richiamo e una domanda come all\'orale alla fine.'],
    ['Le flashcard tornano quando stai per dimenticarle.', 'Nell\'app e, se vuoi, anche in una notifica.'],
    ['L\'IA lavora sul tuo materiale.', 'Propone argomenti, domande e spiegazioni a partire dalle tue slide e dai tuoi appunti.'],
    ['Vedi i progressi.', 'Ore di studio, giorni con studio, media, CFU e quanto manca alla laurea.']],
  phd: [['Il dottorato anno per anno.', 'Le tappe di ogni anno, con congressi, pubblicazioni e formazione.'],
    ['Un diario di ricerca.', 'Per segnare cosa hai fatto, letto e deciso.'],
    ['La relazione annuale.', 'Si prepara a partire da quello che hai scritto durante l\'anno.']],
  concorsi: [['Il bando, un dato alla volta.', 'L\'app propone ente, scadenza, prove e punteggi con la pagina e la riga da cui vengono: li confermi tu. Vale sempre il bando ufficiale.'],
    ['Quiz e simulazioni con le regole vere.', 'Tempo, punti, penalità e soglia del tuo bando, anche con banche dati grandi.'],
    ['Un argomento in comune si studia una volta.', 'Vale per tutti i concorsi che lo chiedono, e per gli esami già dati.']],
  curioso: [['Una domanda al giorno.', 'Sui temi che scegli, senza esami né scadenze.'],
    ['Percorsi su qualsiasi argomento.', 'Preparati dalla tua IA.'],
    ['Tavole da esplorare.', 'Se la tua disciplina ne ha; altrimenti un diario delle scoperte.']]
};
function welcome() {
  return `<div class="nsob-hero">${window.I18N ? `<p class="nsob-lang"><label>🌐 Lingua dell'app ${window.I18N.select('data-lingua="1" aria-label="Lingua dell\'app"')}</label></p>` : ''}<h2>Ti diamo il benvenuto in Memoria</h2>
  <p>Memoria è il tuo spazio di studio: organizza il tempo, ti guida mentre studi e ti aiuta a ricordare quello che hai studiato.</p>
  <h3>Come vuoi usare Memoria?</h3>
  <div class="nsob-opts">${MODI.map(([k, t, d]) => `<label class="nsob-opt"><input type="radio" name="modo" data-b="modalita" data-rerender="1" value="${k}" ${modo() === k ? 'checked' : ''}><span><b>${H(t)}</b><small class="mut">${H(d)}</small></span></label>`).join('')}</div>
  ${modo() === 'studente' ? `<h3>Come vuoi lavorare?</h3>
  <div class="nsob-opts">${[['guidato', 'Guidato', 'L\'app prepara piano e sessioni passo per passo: tu segui e spunti.'], ['misto', 'Misto', 'L\'app propone, tu scegli: accetti, modifichi o fai da te.'], ['autonomo', 'Autonomo', 'Decidi tu piano e sessioni: l\'app tiene tempo, note e progressi, senza suggerimenti.']].map(([k, t, d]) => `<label class="nsob-opt"><input type="radio" name="modoLav" data-b="modo" value="${k}" ${(P.modo || 'misto') === k ? 'checked' : ''}><span><b>${H(t)}</b><small class="mut">${H(d)}</small></span></label>`).join('')}</div>
  <p class="small mut">Si cambia quando vuoi dal planner, anche per un solo esame o solo per oggi.</p>` : ''}
  <h3>Cosa ti aspetta</h3>
  <ul class="nsob-list nsob-esp">${ESPERIENZA[modo()].map(([t, d]) => `<li><b>${H(t)}</b> <span>${H(d)}</span></li>`).join('')}</ul>
  <p>Per cominciare servono pochi passi: colleghi la tua IA e inserisci il corso${modo() === 'studente' ? ', le cartelle con il materiale e gli esami' : modo() === 'phd' ? ' e le cartelle del dottorato' : modo() === 'concorsi' ? ' e che cosa prepari' : ' e i temi che ti interessano'}. Tutto si può cambiare quando vuoi dal menu, alla voce <b>Impostazioni</b>.</p>
  <p class="mut small">Tutto resta su questo computer: nella cartella <code>private/</code> del progetto, esclusa da git.</p>
  ${firstRun ? '<div class="row"><button type="button" class="btn" data-act="demo">Prima guardo l\'esempio</button></div>' : ''}</div>`;
}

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
// moduli con appello e voto propri (web/moduli.js): si compilano solo se i moduli si danno in date diverse
function modTabella(k, x) {
  const M = (x.moduli || []), MO = window.MODULI;
  if (M.length < 2) return '';
  // esame diviso in moduli: gli appelli scritti sull'esame intero passano ai moduli da fare che non ne hanno
  if (appelliDi(x).length && !M.some(m => appelliDi(m).length || m.exam)) { M.forEach(m => { if (!(MO && MO.fatto(m))) { m.appelli = appelliDi(x).slice(); m.exam = m.appelli.find(a => a >= today()) || m.appelli[m.appelli.length - 1]; } }); x.appelli = []; delete x.exam; }
  const r = MO ? MO.media(x) : null, c = MO ? MO.chiudi(x) : null;
  const stato = c ? `<p class="nsob-ok small">Tutti i moduli sono superati: al salvataggio l'esame passa tra i superati con ${H(c.voto)} (media ${MO.fmt2(c.media)}). Se il voto registrato è diverso, correggilo lì.</p>`
    : r && r.mancanoCfu ? `<p class="w small">Inserisci i CFU di ogni modulo: la media è ponderata sui CFU (il modulo con più CFU pesa di più).</p>`
    : r ? `<p class="small mut">${r.superati} di ${r.tutti} moduli superati, ${r.fatti} con voto · media ponderata provvisoria ${MO.fmt2(r.media)}</p>` : '';
  return `<details class="nsob-modd" open><summary>Moduli con appelli separati</summary>
    <p class="small mut">Compila solo se i moduli si danno in date diverse: il planner li prepara uno per uno, il voto dell'esame è la media dei moduli pesata sui CFU (30 e lode conta 30, si arrotonda al più vicino). Finché c'è un modulo da fare, l'esame non entra nella media.</p>
    ${M.map((m, i) => `<div class="nsob-3 nsob-modr"><b class="small">${H(m.n)}${m.cfu ? ' · ' + window.CFU.mostra(m.cfu) + ' CFU' : ''}</b>${modSup(m) ? `<p class="small ok">✓ Superato${m.voto ? ' · ' + H(m.voto === '30L' ? '30 e lode' : m.voto) : ''}</p>` + field('Valido fino al (facoltativo)', inp(`esami.${k}.moduli.${i}.scade`, m.scade, 'type="date"')) : `<p class="small mut">${appelliDi(m).length ? 'Appelli: ' + appelliDi(m).map(a => a.split('-').reverse().join('/')).join(', ') : 'Nessun appello: aggiungilo nella riga del modulo.'}</p>`}</div>`).join('')}
    ${stato}</details>`;
}
// PDF letto senza Poppler: avviso semplice (niente comandi: l'utente non deve vedere linguaggio informatico)
const POPPLER_COME = {
  darwin: 'Il PDF è stato letto con il lettore di base: controlla che gli esami qui sotto siano giusti, e correggi a mano quelli che non tornano.',
  win32: 'Il PDF è stato letto con il lettore di base: controlla che gli esami qui sotto siano giusti. Memoria scarica da sola un lettore più preciso al prossimo avvio (serve internet).',
  linux: 'Il PDF è stato letto con il lettore di base: controlla che gli esami qui sotto siano giusti, e correggi a mano quelli che non tornano.'
};
const ESE = () => (window.nsEsempi ? window.nsEsempi(P.disciplina) : { corso: '', dottorato: '', progetto: '' });
const nomeDisc = k => (DISC.find(d => d[0] === k) || [k, k || '—'])[1];
// appelli di un esame: date valide, in ordine; l'appello scelto (exam) deve essere uno di questi.
// Profili vecchi: la data d'esame diventa il primo appello.
const appelliDi = x => [...new Set((x.appelli || []).filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d || '')))].sort();
function sistemaAppelli(x, pulisci) {
  if (!Array.isArray(x.appelli)) x.appelli = x.exam ? [x.exam] : [];
  if (pulisci) x.appelli = appelliDi(x);
  const A = appelliDi(x);
  if (!A.includes(x.exam)) x.exam = A.find(a => a >= today()) || A[A.length - 1] || '';
}
// appelli di un esame o di un modulo (base: «esami.nb» o «esami.nb.moduli.0»): date a chip, ✕ per togliere, calendario per aggiungere
const perPath = b => String(b).split('.').reduce((o, x) => o && o[x], P);
function appEd(base, x) {
  const A = appelliDi(x), t = today();
  return `<div class="nsob-app">${A.map(a => `<span class="nsob-chip${a === x.exam ? ' on' : ''}${a < t ? ' old' : ''}">${H(a.split('-').reverse().join('/'))}<button type="button" data-appdel="${H(base)}" data-d="${a}" aria-label="Togli l'appello">✕</button></span>`).join('')}<input type="date" data-appadd="${H(base)}" aria-label="Aggiungi un appello" title="Aggiungi un appello">${A.length ? '' : '<small class="mut">Aggiungili quando escono: il planner si crea da quelli.</small>'}</div>`;
}
function appAggiungi(base, d) {
  const x = perPath(base); if (!x || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return;
  x.appelli = [...new Set([...appelliDi(x), d])].sort();
  if (!x.exam || !x.appelli.includes(x.exam)) x.exam = x.appelli.find(a => a >= today()) || x.appelli[x.appelli.length - 1];
  dirty = true; render();
}
function appTogli(base, d) {
  const x = perPath(base); if (!x) return;
  x.appelli = appelliDi(x).filter(a => a !== d);
  if (x.exam === d) x.exam = x.appelli.find(a => a >= today()) || x.appelli[x.appelli.length - 1] || '';
  if (!x.exam) delete x.exam;
  dirty = true; render();
}
const field = (label, html, hint) => `<label class="nsob-f"><span>${H(label)}</span>${html}${hint ? `<small class="mut">${hint}</small>` : ''}</label>`;
const inp = (bind, val, attrs) => `<input data-b="${H(bind)}" value="${H(val || '')}" ${attrs || ''}>`;
// voto e CFU dai menu a tendina (web/moduli.js): niente voti o CFU scritti male
const selVoto = (bind, val, attrs) => `<select data-b="${H(bind)}" ${attrs || ''}>${window.MODULI.opzioniVoto(val)}</select>`;
const selCfu = (bind, val, max, attrs) => `<select data-b="${H(bind)}" ${attrs || ''}>${window.MODULI.opzioniCfu(val, max)}</select>`;
// moduli di un esame: nome scritto (l'unica scelta libera) e CFU dal menu, uno per riga
// una riga per modulo: nome, CFU, stato (da fare / superato); se superato, voto (o nessuno: idoneità) e data
const modSup = m => m.sup === true || m.sup === '1' || !!window.MODULI.votoStd(m.voto);
// stesso schema ovunque compaiono i moduli: nome, CFU, stato (da preparare / superato), voto e data se superato, cartella
// k: chiave dell'esame da preparare («nb») oppure percorso di un esame già superato («superati.3»)
const modBase = k => String(k).includes('.') ? k : 'esami.' + k;
const modEsame = k => String(k).includes('.') ? String(k).split('.').reduce((o, x) => o && o[x], P) : P.esami[k];
// avviso se i CFU dei moduli non fanno il totale dell'esame (non blocca: magari un modulo non è ancora indicato)
const sommaModuli = x => { const a = window.STATOMOD.avvisoSomma(x); return a ? `<p class="small nsob-avv" role="status">${H(a)}</p>` : ''; };
const modRighe = (k, x) => { const b = modBase(k); return `<div class="nsob-mods">${window.STATOMOD.etichetta(x)}${sommaModuli(x)}${(x.moduli || []).map((m, i) => `<div class="nsob-modn${modSup(m) ? ' sup' : ''}">${inp(`${b}.moduli.${i}.n`, m.n, 'placeholder="Nome del modulo" aria-label="Nome del modulo"')}<label class="nsob-cfu"><span class="small mut">CFU</span>${selCfu(`${b}.moduli.${i}.cfu`, m.cfu, 30, 'data-rerender="1"')}</label><label class="nsob-cfu"><span class="small mut">Stato</span>${window.STATOMOD.menuStato(window.STATOMOD.statoModulo(m), `data-modsup="${H(k)}" data-i="${i}"`, 'Stato del modulo')}</label><button type="button" class="btn nsob-del" data-delmod="${H(k)}" data-i="${i}" aria-label="Togli il modulo">✕</button>${modSup(m) ? `<div class="nsob-modv">${window.STATOMOD.votoData(m, `data-b="${b}.moduli.${i}.voto" data-rerender="1"`, `data-b="${b}.moduli.${i}.d"`, m.n)}</div>` : m.no ? '' : `<div class="nsob-modc"><span class="small mut">Appelli del modulo</span>${appEd(`${b}.moduli.${i}`, m)}</div>`}<div class="nsob-modc"><span class="small mut">Cartella</span><div class="row nsob-path">${inp(`${b}.moduli.${i}.cartella`, m.cartella, 'placeholder="cartella del modulo (facoltativa)" aria-label="Cartella del modulo"')}<button type="button" class="btn" data-pick="${b}.moduli.${i}.cartella" data-rel="1">Scegli…</button></div></div></div>`).join('')}
  <button type="button" class="btn" data-addmod="${H(k)}">+ Aggiungi modulo</button></div>`; };

// Accesso all'IA da riga di comando: dall'app, senza Terminale. Il programma apre il browser; finito l'accesso, è pronta.
const stepId = () => (step >= 0 && steps()[step] ? steps()[step][0] : '');
const LOGIN = {};
// ridisegna solo il riquadro dell'accesso (non il passo intero: non cancella il risultato di «Salva e prova»)
function accessoAgg(pv) { if (!window.document || !document.querySelector) return; const el = document.querySelector('.nsob .nsob-acc'); if (el && ST.provider === pv && stepId() === 'ia') { const t = document.createElement('div'); t.innerHTML = accessoHtml(pv); el.replaceWith(...t.childNodes); } }   // per IA: { entrato, inCorso, url, errore, supportato, letto }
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

// carica il piano di studi: lo stesso campo nel passo «Corso» delle Impostazioni e nel passo «Esami» della prima configurazione
const campoDisciplina = () => field('Disciplina', `<select data-b="disciplina" data-rerender="1" required aria-required="true" aria-describedby="nsobDiscNota"><option value="" ${P.disciplina ? '' : 'selected'}>Scegli la disciplina…</option>${DISC.map(([k, t]) => `<option value="${k}" ${k === P.disciplina ? 'selected' : ''}>${H(t)}</option>`).join('')}</select>`, 'Sceglie le sezioni in più: atlante e tavole per Neuroscienze, atlante di tutti gli apparati per le Professioni sanitarie, simulazioni per Fisica.') + (SENZA_PACCHETTO.some(d => d[0] === P.disciplina) ? `<p class="nsob-nota" id="nsobDiscNota" role="status">Per ${H(nomeDisc(P.disciplina).replace(/: .*$/, ''))} non c'è ancora un pacchetto di contenuti: userai «Su misura», dove la tua IA prepara i concetti chiave del corso. La scelta resta salvata: quando il pacchetto sarà pronto si attiverà da solo.</p>` : '');
const campoPiano = () => field('Piano di studi o course catalogue (consigliato)', `<input type="file" data-piano="1" accept=".pdf,.docx,.doc,.odt,.rtf,.pptx,.odp,.xlsx,.ods,.csv,.tsv,.txt,.md,.html,.htm,image/*,.heic,.heif">`, piano ? `Letti <b>${piano.voci.length} insegnamenti</b>${piano.anni ? ` su ${piano.anni} anni` : ''}${piano.come === 'ia' ? ' (con l\'IA)' : ''}. Al passo «Esami» scegli quali hai già superato.${piano.senzaPoppler ? `<br>${POPPLER_COME[piano.senzaPoppler] || POPPLER_COME.linux}` : ''}` : 'PDF del sito del corso, Word, Excel, pagina web, oppure una foto o uno screenshot: l\'app ricava esami, moduli, anni, semestri e CFU e compila da sola.') + `
<div class="nsob-box nsob-avviso" role="note"><b>${leggePiano ? '⏳ Sto leggendo il piano di studi…' : 'ⓘ Dopo l\'upload del piano di studi'}</b><p class="small">Attendi il riempimento automatico dei dati: l'app compila da sola tipo di corso, anni, CFU ed esami. Può volerci fino a un minuto (di più per le foto). Vai avanti solo quando compare «Letti … insegnamenti».</p></div>`;
const LAVORO = [['guidato', 'Guidato', 'L\'app prepara piano e sessioni passo per passo: tu segui e spunti.'], ['misto', 'Misto', 'L\'app propone, tu scegli: accetti, modifichi o fai da te.'], ['autonomo', 'Autonomo', 'Decidi tu piano e sessioni: l\'app tiene tempo, note e progressi, senza suggerimenti.']];
const TEMPI = [0, 50, 60, 90, 120, 150, 180, 240, 300];
const minTxt = m => m < 60 ? m + ' minuti' : Math.floor(m / 60) + (m % 60 ? ' h ' + (m % 60) + ' min' : (m >= 120 ? ' ore' : ' ora'));
const VIEW = {
  benvenuto: () => welcome(),
  // B3, passo 1: modalità, corso, università, disciplina
  tu() {
    const lang = window.I18N ? `<p class="nsob-lang"><label>🌐 Lingua dell'app ${window.I18N.select('data-lingua="1" aria-label="Lingua dell\'app"')}</label></p>` : '';
    const modi = `<h3>Come vuoi usare Memoria?</h3><div class="nsob-opts">${MODI.map(([k, t, d]) => `<label class="nsob-opt"><input type="radio" name="modo" data-b="modalita" data-rerender="1" value="${k}" ${modo() === k ? 'checked' : ''}><span><b>${H(t)}</b><small class="mut">${H(d)}</small></span></label>`).join('')}</div>`;
    const corpo = modo() === 'studente'
      ? `<h3>Il tuo corso</h3>${field('Corso di laurea (facoltativo)', inp('corsoDiLaurea', P.corsoDiLaurea, 'placeholder="' + H(ESE().corso) + '"'))}${uniField()}${campoDisciplina()}`
      : VIEW.corso();
    return `<div class="nsob-hero">${lang}<h2>Ti diamo il benvenuto in Memoria</h2>
      <p>Quattro passi al massimo, e ognuno si può saltare e riprendere. Servono solo la modalità e la disciplina: il resto lo aggiungi quando vuoi.</p>
      ${modi}${corpo}
      <p class="mut small">Tutto resta su questo computer.</p>
      <div class="row"><button type="button" class="btn" data-act="demo">Prima guardo l'esempio</button><button type="button" class="btn" data-act="completa">Preferisco la configurazione completa</button></div></div>`;
  },
  // B3, passo 3: come lavori e quanto tempo hai al giorno
  studio() {
    const mg = +P._minGiorno || 0;
    return `<h2>Come studi</h2>
      <div class="nsob-opts">${LAVORO.map(([k, t, d]) => `<label class="nsob-opt"><input type="radio" name="modoLav" data-b="modo" value="${k}" ${(P.modo || 'misto') === k ? 'checked' : ''}><span><b>${H(t)}</b><small class="mut">${H(d)}</small></span></label>`).join('')}</div>
      ${field('Quanto tempo hai per studiare al giorno?', `<select data-b="_minGiorno">${TEMPI.map(m => `<option value="${m}" ${mg === m ? 'selected' : ''}>${m ? H(minTxt(m)) : 'Non lo so ancora: decide il piano'}</option>`).join('')}</select>`, 'Il planner mette le sessioni in questo tempo.')}
      <p class="small mut">Tutto si cambia quando vuoi dal Planner, anche per un solo esame o solo per oggi.</p>`;
  },
  // B3, passo 4: riepilogo e prima cosa da fare
  pronto() {
    const n = Object.keys(P.esami).length, ia = ST.provider === 'nessuna' || ((KIND(ST.provider) === 'cli' || KIND(ST.provider) === 'local') && !S.cli[BIN(ST.provider)]);
    const prima0 = modo() === 'phd' ? 'Apri il percorso del dottorato: trovi le tappe di quest\'anno.' : modo() === 'curioso' ? 'Rispondi alla domanda del giorno.' : modo() === 'concorsi' ? 'Crea il tuo primo concorso e carica il bando.' : n ? 'Apri la Home: trovi cosa studiare oggi e la settimana.' : 'Aggiungi gli esami: nella Home trovi «Completa la configurazione».';
    return `<h2>Tutto pronto</h2><ul class="nsob-list">
      <li><b>Modalità</b>: ${H(MODI.find(m => m[0] === modo())[1])}</li>
      <li><b>Disciplina</b>: ${H(nomeDisc(P.disciplina) || '—')}</li>
      ${modo() !== 'curioso' && modo() !== 'concorsi' ? `<li><b>Corso</b>: ${H(P.corsoDiLaurea || '—')}${P.universita && P.universita.nome ? ' · ' + H(P.universita.nome) : ''}</li>` : ''}
      ${modo() === 'studente' ? `<li><b>Esami da preparare</b>: ${n}${n ? ' (' + H(Object.values(P.esami).map(x => x.k || x.n).join(', ')) + ')' : ''}</li>
      <li><b>Come studi</b>: ${H((LAVORO.find(x => x[0] === (P.modo || 'misto')) || LAVORO[1])[1])}${+P._minGiorno ? ' · ' + H(minTxt(+P._minGiorno)) + ' al giorno' : ''}</li>` : ''}
      <li><b>IA</b>: ${ia ? 'da collegare quando serve' : H((S.providers.find(p => p.id === ST.provider) || {}).label || ST.provider)}</li></ul>
      <h3>La prima cosa da fare</h3><p>${H(prima0)}</p>
      <p class="small mut">IA, cartelle del materiale, notifiche e telefono te li chiedo quando servono, nel punto in cui servono. Li trovi anche nella Home, in «Completa la configurazione», e in Impostazioni.</p>`;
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
      ${campoPiano()}

      <div class="nsob-2">${field('Tipo di corso', `<select data-b="durata" data-rerender="1">${DURATE.map(([v, t]) => `<option value="${v}" ${+P.durata === v ? 'selected' : ''}>${H(t)}</option>`).join('')}</select>`)}
        ${field('Anno in corso', `<select data-b="anno">${anniDi().map(([v, t]) => `<option value="${v}" ${+P.anno === v ? 'selected' : ''}>${H(t)}</option>`).join('')}</select>`, 'Serve a capire quali cartelle sono di esami già dati e quali di esami da preparare.')}</div>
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
    return `<h2>Le cartelle del materiale</h2><p class="mut">Scegli la cartella principale: dentro, Memoria crea le cartelle degli esami quando glielo chiedi, al passo «Esami». Lì, accanto a ogni esame, scegli tu: usare una tua cartella così com'è, creare una cartella di Memoria vuota, oppure copiare il materiale di una tua cartella in una cartella di Memoria e lavorare da lì. L'app legge solo da queste cartelle e scrive solo nelle cartelle «APPUNTI SESSIONI» che crea lei.</p>
      ${field('Cartella principale', `<div class="row nsob-path">${inp('cartelle.radice', P.cartelle.radice, `placeholder="${H(radiceProposta())}"`)}<button type="button" class="btn" data-pick="cartelle.radice">Scegli…</button></div>`, P.cartelle.radice ? '' : `Se la lasci vuota uso ${H(radiceProposta())}.`)}
      ${field('Cartella dei progetti di bioinformatica (facoltativa)', `<div class="row nsob-path">${inp('cartelle.bioinformatica', P.cartelle.bioinformatica, 'placeholder="~/progetti"')}<button type="button" class="btn" data-pick="cartelle.bioinformatica">Scegli…</button></div>`)}
      <label class="nsob-opt"><input type="checkbox" data-st="allowExec" ${ST.allowExec ? 'checked' : ''}><span><b>Permetti di avviare le tue analisi</b><small class="mut">Serve alla sezione Bioinformatica per avviare le tue analisi in R o Python. Attivalo solo se ti serve: la pagina potrà avviare programmi sul computer.</small></span></label>`;
  },
  esami() {
    const ex = Object.entries(P.esami), cfu = l => l.reduce((n, x) => n + (nc(x.cfu) || 0), 0);
    const sup = P.superati.map((f, i) => [f, i]).filter(([f]) => !f.idoneita), fatte = P.superati.map((f, i) => [f, i]).filter(([f]) => f.idoneita);
    const sezione = (id, titolo, conta, corpo) => `<details class="nsob-sez" data-sez="${id}" ${sez[id] ? 'open' : ''}><summary><b>${titolo}</b><small class="mut">${conta}</small></summary>${corpo}</details>`;
    const stato = (id, v, op) => `<label class="nsob-stato"><span>Stato</span><select data-stato="${id}">${op.map(([k, t]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
    const OE = [['prep', 'Da fare'], ['sup', 'Superato']], OA = [['todo', 'Da fare'], ['sup', 'Fatto']];
    const tot = cfu(ex.map(e => e[1])) + cfu(P.superati) + cfu(P.attivita);
    return `<h2>Esami</h2>${prima ? `<p>Carica il piano di studi e l'app compila da sola gli esami. Oppure scrivili qui sotto, o salta e fallo dopo.</p>${campoPiano()}` : ''}<p class="mut">Divisi in sezioni: <b>da fare</b> (vanno nel planner e nella preparazione), <b>già superati</b> (media, CFU e ripasso) e <b>tirocini e altre attività</b>. Cambia lo stato di una voce e passa da una sezione all'altra.${nc(P.cfuTotali) ? ` CFU: ${cfu(P.superati)} fatti, ${tot} in tutto su ${P.cfuTotali}.` : ''}</p>
      <aside class="nsob-tips"><b>Per sfruttare al meglio Memoria</b><ol>
        <li><b>Aggiungi gli appelli quando escono</b>, dal planner (sezione «Esami») o dal profilo: il planner si crea da quelli e divide gli argomenti nei giorni prima dell'appello.</li>
        <li><b>Dai a ogni esame la sua cartella</b>: l'IA legge slide, PDF e sbobine per spiegare e fare domande su quello che hai fatto a lezione.</li>
        <li><b>Dividi in moduli</b> gli esami con più docenti o parti: argomenti e materiale restano separati.</li>
        <li><b>Metti le registrazioni nella cartella della lezione</b>: con «Trascrivi» diventano testo che l'IA usa come una sbobina.</li>
        <li><b>Segna i superati con il voto</b> e le ore di tirocinio man mano: media, CFU e quanto manca alla laurea si aggiornano da soli.</li>
      </ol></aside>
      <div class="row"><button type="button" class="btn" data-act="addex">+ Aggiungi esame</button><button type="button" class="btn" data-act="addsup">+ Esame già superato</button><button type="button" class="btn" data-act="addatt">+ Tirocinio o attività</button>${P.cartelle.radice ? '<button type="button" class="btn" data-act="scan">Trova le cartelle degli esami</button>' : ''}</div>
      ${piano && !piano.fatto ? sezione('piano', 'Dal piano di studi', `${piano.voci.length} voci`, pianoHtml()) : scanHtml()}
      ${sezione('prep', 'Da fare: esami da preparare', `${ex.length} esami · ${window.CFU.mostra(cfu(ex.map(e => e[1])))} CFU · nel planner`, `<p class="small mut">Per ogni esame e per ogni modulo: cartella del materiale e appelli. Gli appelli puoi aggiungerli anche dopo, dal planner o da qui, man mano che escono: il planner si crea da quelli.</p>` + (ex.length ? ex.map(([k, x], i) => `<fieldset class="nsob-ex" style="--c:${H(x.c)}"><legend>${i + 1}. ${H(x.n || 'Nuovo esame')}</legend>
        <div class="nsob-3">${field('Nome dell\'esame', inp(`esami.${k}.n`, x.n, 'required'))}${field('Nome breve', inp(`esami.${k}.k`, x.k, 'maxlength="20"'))}${field('CFU', selCfu(`esami.${k}.cfu`, x.cfu, 60))}</div>
        <div class="nsob-3">${field('Modalità', `<select data-b="esami.${k}.fmt">${['Orale', 'Scritto a risposta breve', 'Scritto a risposta multipla', 'Scritto e orale', 'Progetto o relazione'].concat(x.fmt && !['Orale', 'Scritto a risposta breve', 'Scritto a risposta multipla', 'Scritto e orale', 'Progetto o relazione'].includes(x.fmt) ? [x.fmt] : []).map(o => `<option ${o === x.fmt ? 'selected' : ''}>${H(o)}</option>`).join('')}</select>`)}
          ${field('Giorni di studio', inp(`esami.${k}.days`, x.days || '', 'type="number" min="1" max="120" placeholder="auto"'))}</div>
        ${field('Cartella del materiale', cartBox(`esami.${k}`, x))}
        ${(x.moduli || []).length >= 2 && window.MODULI ? `<div class="nsob-f">${window.MODULI.simBox(() => P.esami[k], k)}<small class="mut">L'esame è diviso in moduli e si dà in giorni diversi: gli appelli si scelgono in ogni modulo, qui sotto.</small></div>` : `<div class="nsob-f"><span>Appelli</span>${appEd(`esami.${k}`, x)}</div>`}
        <div class="nsob-f"><span>Moduli (facoltativi)</span>${modRighe(k, x)}<small class="mut">Se l'esame è diviso in moduli: un esame, un voto, i moduli dentro.</small></div>
        ${modTabella(k, x)}
        ${field('Materiale per il ripasso finale (facoltativo)', inp(`esami.${k}.rip`, x.rip, 'placeholder="Es. domande degli anni passati"'))}
        <div class="row">${stato('esame:' + k, 'prep', OE)}<span class="small mut">${(x.u || []).length ? (x.u.length + ' argomenti già pronti') : 'Argomenti: li crei al passo «Materiale»'}</span><span class="sp"></span>${i > 0 ? `<button type="button" class="btn" data-up="${k}">↑</button>` : ''}<button type="button" class="btn" data-delex="${k}">Rimuovi</button></div>
      </fieldset>`).join('') : '<p class="nsob-empty">Nessun esame da preparare.</p>'))}
      ${sezione('sup', 'Già superati', `${sup.length} esami · ${window.CFU.mostra(cfu(sup.map(e => e[0])))} CFU`, `<p class="small mut">Servono per la media, i CFU e il ripasso. Con la cartella potrai cercare anche nel loro materiale.${+P.anno === 1 && !sup.length ? ' Al primo anno di solito non ce ne sono ancora.' : ''}</p>` + (sup.length ? `<div class="nsob-tbl">${sup.map(([f, i]) => `<div class="nsob-sup">
        ${field('Esame', inp(`superati.${i}.n`, f.n))}${field('CFU', selCfu(`superati.${i}.cfu`, f.cfu, 60))}${field('Voto', selVoto(`superati.${i}.voto`, f.voto))}${field('Data', inp(`superati.${i}.d`, f.d, 'type="date"'))}
        ${stato('sup:' + i, 'sup', OE)}<button type="button" class="btn nsob-del" data-delsup="${i}" aria-label="Rimuovi">✕</button>
        <div class="nsob-wide">${field('Cartella (facoltativa)', cartBox(`superati.${i}`, f))}</div>
        <div class="nsob-wide"><details class="nsob-supmod" ${(f.moduli || []).length ? 'open' : ''}><summary class="small">Moduli${(f.moduli || []).length ? ' (' + f.moduli.length + ')' : ' (facoltativi)'}</summary>${modRighe('superati.' + i, f)}</details></div></div>`).join('')}</div>` : '<p class="nsob-empty">Nessuno inserito.</p>'))}
      ${sezione('att', 'Tirocini e altre attività', `${P.attivita.length} da fare · ${fatte.length} fatte · ${window.CFU.mostra(cfu(P.attivita) + cfu(fatte.map(e => e[0])))} CFU`, `<p class="small mut">Tirocini, seminari, idoneità, prova finale: contano nei CFU. Le ore di tirocinio si segnano poi nella sezione «Tirocini e altre attività» dell'app.</p>` +
        (P.attivita.length || fatte.length ? `<div class="nsob-tbl">${P.attivita.map((a, i) => `<div class="nsob-att">${field('Attività', inp(`attivita.${i}.n`, a.n))}${field('CFU', inp(`attivita.${i}.cfu`, a.cfu, 'inputmode=\"decimal\" data-cfu placeholder=\"Es. 6 o 7,5\"'))}${field('Anno', inp(`attivita.${i}.anno`, a.anno || '', 'type="number" min="0" max="6"'))}${stato('att:' + i, 'todo', OA)}<button type="button" class="btn nsob-del" data-delatt="${i}" aria-label="Rimuovi">✕</button></div>`).join('')}
          ${fatte.map(([f, i]) => `<div class="nsob-att">${field('Attività', inp(`superati.${i}.n`, f.n))}${field('CFU', inp(`superati.${i}.cfu`, f.cfu, 'inputmode=\"decimal\" data-cfu placeholder=\"Es. 6 o 7,5\"'))}${field('Data', inp(`superati.${i}.d`, f.d, 'type="date"'))}${stato('sup:' + i, 'sup', OA)}<button type="button" class="btn nsob-del" data-delsup="${i}" aria-label="Rimuovi">✕</button></div>`).join('')}</div>` : '<p class="nsob-empty">Nessuna attività.</p>'))}`;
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
  },
  fine() {
    const n = Object.keys(P.esami).length, nu = Object.values(P.esami).filter(x => (x.u || []).length).length;
    return `<h2>Tutto pronto</h2><ul class="nsob-list">
      <li><b>IA</b>: ${H((S.providers.find(p => p.id === ST.provider) || {}).label || ST.provider)}</li>
      <li><b>Disciplina</b>: ${H(nomeDisc(P.disciplina))}</li>
      ${modo() !== 'curioso' ? `<li><b>Università</b>: ${H((P.universita && P.universita.nome) || '—')}</li>` : ''}
      <li><b>Modalità</b>: ${H(MODI.find(m => m[0] === modo())[1])}</li>
      ${modo() === 'phd' ? `<li><b>Dottorato</b>: ${H(P.corsoDiLaurea || '—')} · dal ${H(P.dottorato && P.dottorato.inizio ? P.dottorato.inizio.split('-').reverse().join('/') : '—')} · ${H((P.dottorato && P.dottorato.anni) || 3)} anni</li>` : ''}
      ${modo() === 'curioso' ? `<li><b>Interessi</b>: ${H((P.interessi || []).join(', ') || '—')}</li>${P.ambito ? `<li><b>Studi o lavoro</b>: ${H(P.ambito)}</li>` : ''}` : ''}
      ${modo() !== 'studente' ? '' : `<li><b>Corso</b>: ${H(P.corsoDiLaurea || '—')} · fino al ${H(P.scadenza ? P.scadenza.split('-').reverse().join('/') : 'non indicato')}</li>
      <li><b>Esami da preparare</b>: ${n}${n ? ' (' + H(Object.values(P.esami).map(x => x.k || x.n).join(', ')) + ')' : ''} · con argomenti: ${nu}/${n}</li>
      <li><b>Planner</b>: si crea dagli appelli. Aggiungili nel planner (sezione «Esami») o nel profilo quando escono.</li>
      <li><b>Esami superati</b>: ${P.superati.length}</li>`}</ul>
      <p class="mut">Potrai cambiare date, esami e cartelle quando vuoi: menu a sinistra › <b>Impostazioni</b>. Le date d'esame si spostano anche direttamente dal planner.</p>`;
  }
};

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
const annoCorr = () => Math.min(+P.anno || 0, +P.durata || 7) || (+P.anno === 7 ? 7 : 0);
// proposta per una cartella: da preparare, già superato o da lasciare fuori
function proposta(x) {
  const usate = new Set(Object.values(P.esami).map(e => e.cartella).concat(P.superati.map(f => f.cartella)).filter(Boolean));
  if (usate.has(x.cartella) || x.stato === 'altro') return 'no';
  if (x.stato === 'fatto') return 'sup';
  if (x.stato === 'dafare') return 'prep';
  const a = +P.anno === 7 ? 99 : annoCorr();
  if (!x.anno || !a) return 'prep';
  return x.anno < a ? 'sup' : x.anno === a || a === 99 ? 'prep' : 'no';
}
async function cerca() {
  if (!P.cartelle.radice) { msg('Indica prima la cartella principale al passo «Cartelle».', true); return; }
  scanFatto = P.cartelle.radice;
  msg('Cerco le cartelle degli esami…');
  try {
    const r = await api('setup/scan', { path: P.cartelle.radice, docenti: docentiNoti() });
    scan = { anni: r.anni, voci: r.esami.map(x => Object.assign(x, { scelta: proposta(x) })) };
    if (piano) abbina();
    render(); msg(r.esami.length ? '' : 'Nessuna cartella con materiale di studio trovata.');
  } catch (e) { msg(e.message || 'Non riuscito', true); }
}
// cognomi dei docenti già noti (profilo e piano di studi): le loro sottocartelle sono moduli
function docentiNoti() {
  const s = new Set(Object.keys(P.docenti || {}));
  for (const x of Object.values(P.esami || {})) for (const d of String(x.docente || '').split(/[,;/]|\be\b/)) { const w = d.trim().split(/\s+/).pop(); if (w && w.length >= 3) s.add(w.toLowerCase()); }
  if (piano) for (const x of piano.esami || []) for (const d of String(x.docente || '').split(/[,;/]/)) { const w = d.trim().split(/\s+/).pop(); if (w && w.length >= 3) s.add(w.toLowerCase()); }
  return [...s].slice(0, 80);
}
// Lettura approfondita: l'IA guarda i nomi di cartelle e file (non il contenuto) e propone esami e moduli.
// La lettura delle sole cartelle resta: si torna a quella con un clic.
async function leggiConIA() {
  if (!scan) return;
  const noti = [...Object.values(P.esami || {}).map(x => [x.n, x.docente].filter(Boolean).join(' · ')), ...((piano && piano.esami) || []).map(x => [x.n || x.nome, x.cfu ? window.CFU.mostra(x.cfu) + ' CFU' : '', x.docente].filter(Boolean).join(' · '))];
  scan.leggo = true; render(); msg('L\'IA legge i nomi delle cartelle e dei file…');
  try {
    const r = await api('setup/struttura', { path: P.cartelle.radice, docenti: docentiNoti(), noti });
    if (!r.esami.length) { scan.leggo = false; render(); msg('L\'IA non ha riconosciuto esami: resta la lettura delle cartelle.', true); return; }
    scan.base = scan.base || scan.voci;
    scan.voci = r.esami.map(x => Object.assign(x, { scelta: proposta(x), usaMod: x.moduli.length >= 2 }));
    scan.ia = true; scan.leggo = false;
    if (piano) abbina();
    render(); msg(`Lettura approfondita: ${r.esami.length} esami.${r.tagliato ? ' La cartella è molto grande: l\'IA ha visto solo una parte dei file.' : ''}`);
  } catch (e) { scan.leggo = false; render(); msg(e.message || 'Non riuscito', true); }
}
// struttura di un esame trovato: «Come letto» (cartelle o IA) o «Personalizzato» (nome e moduli scritti dalla persona)
function persDi(x) {
  // si parte sempre dal risultato della lettura (nome e moduli proposti): si cambia solo quello che non va
  if (!x.pers) x.pers = { nome: x.nome, moduli: (modDi(x).length ? modDi(x) : x.moduli || []).map(m => ({ nome: m.nome, cfu: 0, cartella: m.cartella || '' })) };
  return x.pers;
}
function persHtml(x, i) {
  const p = persDi(x), dirs = [...new Map([...(x.moduli || []), ...(x.sotto || [])].map(m => [m.cartella, m])).values()];
  const optDir = v => `<option value="">— nessuna cartella —</option>` + dirs.map(m => `<option value="${H(m.cartella)}" ${m.cartella === v ? 'selected' : ''}>${H(m.cartella.split('/').pop())}</option>`).join('');
  return `<div class="nsob-pers"><label class="small">Nome dell'esame <input data-scnome="${i}" value="${H(p.nome)}" aria-label="Nome dell'esame"></label>
    ${p.moduli.map((m, j) => `<div class="nsob-persm"><input data-scmn="${i}" data-j="${j}" value="${H(m.nome)}" placeholder="Nome del modulo" aria-label="Nome del modulo">
      <label class="small">CFU <select data-scmc="${i}" data-j="${j}">${window.MODULI.opzioniCfu(m.cfu)}</select></label>
      <label class="small">Cartella <select data-scmd="${i}" data-j="${j}">${optDir(m.cartella)}</select></label>
      <button type="button" class="nsob-x" data-act="scmdel" data-i="${i}" data-j="${j}" aria-label="Togli il modulo">✕</button>
      <div class="nsob-persv"><label class="small">Stato ${window.STATOMOD.menuStato(window.STATOMOD.statoModulo(m), `data-scms="${i}" data-j="${j}"`, 'Stato del modulo')}</label>
        ${window.STATOMOD.votoData(m, `data-scmv="${i}" data-j="${j}"`, `data-scmdt="${i}" data-j="${j}"`, m.nome)}</div></div>`).join('')}
    <button type="button" class="btn" data-act="scmadd" data-i="${i}">+ Aggiungi modulo</button>
    ${p.moduli.length >= 2 ? `<label class="small nsob-sep"><input type="checkbox" data-scsep="${i}" ${p.separati ? 'checked' : ''}> Le parti sono <b>esami separati</b> (ognuno col suo appello e il suo voto), non moduli dello stesso esame</label>` : ''}
    <button type="button" class="btn nsob-link" data-act="scmreset" data-i="${i}">Riparti dal risultato letto</button>
    <small class="mut">Senza moduli è un esame unico. Con i moduli, gli argomenti si dividono tra loro: quelli nella cartella del modulo, poi per docente, poi in proporzione ai CFU.</small></div>`;
}
function strutturaHtml(x, i) {
  if (x.stato === 'altro' && x.scelta === 'no') return '';
  return `<label class="small nsob-str">Struttura <select data-scstr="${i}"><option value="letto">${scan.ia ? 'Come letto dall\'IA' : 'Come letto dalle cartelle'}</option><option value="pers" ${x.str === 'pers' ? 'selected' : ''}>Personalizzato (modificato da te)</option></select></label>`
    + (x.str === 'pers' ? persHtml(x, i) : (x.nota ? `<small class="mut nsob-nota">IA: ${H(x.nota)}</small>` : '') + modScan(x, i)
      + ` <button type="button" class="btn nsob-link" data-act="scmedit" data-i="${i}">Modifica il risultato</button>`);
}
// moduli dell'esame dalle sottocartelle: quelle dei docenti («Prof. …») già riconosciute, le altre da confermare
const modDi = x => x.usaMod ? ((x.moduli || []).length ? x.moduli : x.sotto || []) : [];
function modScan(x, i) {
  const auto = (x.moduli || []).length, cand = auto ? x.moduli : (x.sotto || []);
  if (x.stato === 'altro' || cand.length < 2 || (!auto && cand.length > 4)) return '';
  if (x.usaMod == null) x.usaMod = !!auto;
  return `<label class="nsob-mod small"><input type="checkbox" data-scmod="${i}" ${x.usaMod ? 'checked' : ''}> ${auto ? 'Moduli (docenti): ' : 'Le sottocartelle '}<b>${cand.map(m => H(m.nome)).join(', ')}</b>${auto ? '' : ' sono moduli o docenti diversi'}</label>`;
}
function scanHtml() {
  if (!scan) return '';
  if (!scan.voci.length) return '<div class="nsob-box">Nessuna cartella con materiale di studio nella cartella principale.</div>';
  const a = annoCorr(), anni = scan.anni;
  const st = scan.voci.some(x => x.stato === 'fatto' || x.stato === 'dafare');
  const nota = st ? 'Le tue cartelle dicono già quali esami hai superato e quali sono da fare: la proposta segue quelle.' + (anni.length ? ` Riconosciuti anche gli anni ${anni.map(x => x + '°').join(', ')}.` : '') : anni.length
    ? `Ho riconosciuto le cartelle degli anni ${anni.map(x => x + '°').join(', ')}.` + (a && a > 1 ? ` Sei ${+P.anno === 7 ? 'fuori corso' : 'al ' + a + '° anno'}: propongo come <b>già superati</b> gli esami degli anni prima e <b>da preparare</b> quelli di quest'anno.` : a === 1 ? ' Sei al primo anno: propongo da preparare solo quelli del primo anno.' : ' Scegli l\'anno in corso al passo «Corso» per una proposta migliore.')
    : (a > 1 ? `Le cartelle non sono divise per anno: sei al ${a}° anno, quindi segna come <b>già superati</b> gli esami che hai già dato.` : 'Controlla la proposta e cambia quello che non va.');
  const O = [['prep', 'Da preparare'], ['sup', 'Già superato'], ['no', 'Non aggiungere']];
  return `<div class="nsob-box nsob-scan"><b>Cartelle trovate: ${scan.voci.length}</b><p class="small">${nota}</p>
    <div class="nsob-scanbar">${scan.ia ? `<span class="small">Lettura approfondita dell'IA.</span><button type="button" class="btn" data-act="scanbase">Torna alla lettura delle cartelle</button>` : `<button type="button" class="btn" data-act="scania" ${scan.leggo ? 'disabled' : ''}>${scan.leggo ? 'L\'IA sta leggendo…' : 'Lettura approfondita con l\'IA'}</button><small class="mut">Come farebbe una persona: l'IA guarda i nomi di cartelle e file (non il contenuto) e riconosce esami, moduli e docenti. Ai nomi arriva solo l'IA che hai scelto.</small>`}</div>
    <div class="nsob-scanl">${scan.voci.map((x, i) => `<div class="nsob-scanr"><span><b>${H(x.str === 'pers' ? persDi(x).nome || x.nome : x.nome)}</b><small class="mut">${H(x.cartella)} · ${x.file} file${x.anno ? ' · ' + x.anno + '° anno' : ''}${x.stato === 'fatto' ? ' · in una cartella di esami superati' : x.stato === 'dafare' ? ' · in una cartella di esami da fare' : x.stato === 'altro' ? ' · non sembra un esame' : ''}</small>${strutturaHtml(x, i)}</span>
      <select data-scan="${i}" aria-label="${H(x.nome)}">${O.map(([v, t]) => `<option value="${v}" ${x.scelta === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div>`).join('')}</div>
    <div class="row"><button type="button" class="btn pri" data-act="scanok">Aggiungi quelli scelti</button><button type="button" class="btn" data-act="scanno">Chiudi</button></div></div>`;
}
// ---------- piano di studi caricato
// esami (anche a scelta): da preparare, già superato, non ancora. Tirocini, seminari, prova finale: già fatto o da fare.
function propostaPiano(x) {
  if (x.stato === 'sup') return 'sup';   // dal piano carriera o dal libretto: già sostenuto
  const a = +P.anno === 7 ? 99 : annoCorr();
  // nel piano carriera ci sono i voti di tutto quello che è stato sostenuto: il resto degli anni passati è ancora da fare
  if (piano && piano.carriera) return x.tipo === 'altro' ? 'todo' : (!x.anno || !a || x.anno <= a) ? 'prep' : 'no';
  if (x.tipo === 'altro') return a && x.anno && x.anno < a ? 'sup' : 'todo';
  if (!x.anno || !a) return 'prep';
  return x.anno < a ? 'sup' : x.anno === a || a === 99 ? 'prep' : 'no';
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
async function caricaPiano(file) {
  if (file.size > 25e6) { msg('File troppo grande (massimo 25 MB).', true); return; }
  const img = /^image\//.test(file.type) || /\.(hei[cf]|png|jpe?g|webp|tiff?|bmp|gif)$/i.test(file.name);
  leggePiano = true; render();
  msg((img ? 'Leggo il testo dell\'immagine…' : 'Leggo il piano di studi…') + ' Può volerci un minuto.');
  try {
    const data = await new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = () => ko(new Error('Non riesco a leggere il file.')); r.readAsDataURL(file); });
    const r = await api('setup/pianostudi', { name: file.name, data });
    if (!r.esami.length) { msg('Nel file non ho trovato insegnamenti con i crediti: aggiungi gli esami a mano al passo «Esami».', true); return; }
    piano = { anni: r.anni, come: r.come, senzaPoppler: r.senzaPoppler || '', carriera: r.esami.some(x => x.stato === 'sup'), voci: r.esami.map(x => Object.assign(x, { cartella: '' })) };
    const conta = {}; piano.voci.forEach(x => { conta[x.nome] = (conta[x.nome] || 0) + 1; });
    piano.voci.forEach(x => { if (conta[x.nome] > 1 && x.anno) x.nome += ` (${x.anno}° anno)`; });
    piano.compilati = compilaDaPiano(Object.assign({ durata: r.anni }, r.info || {}));
    piano.voci.forEach(x => { x.scelta = propostaPiano(x); });
    if (scan) abbina();
    applicaPiano();
    leggePiano = false; dirty = true; render();
    msg(`${r.letto === 'ocr' || r.letto === 'ia-immagine' ? 'Testo riconosciuto dall\'immagine: controlla bene i nomi. ' : ''}Letti ${r.esami.length} insegnamenti${r.anni ? ' su ' + r.anni + ' anni' : ''}.${piano.compilati.length ? ' Compilati: ' + piano.compilati.join(', ') + '.' : ''} Aggiunti: ${riepilogo()}.${+P.anno ? '' : ' Indica l\'anno in corso o la data di immatricolazione: la proposta si aggiorna da sola.'}`);
  } catch (e) { msg(e.message || 'Non riuscito', true); }
  finally { if (leggePiano) { leggePiano = false; const b = root && root.querySelector('.nsob-avviso b'); if (b) b.textContent = 'ⓘ Dopo l\'upload del piano di studi'; } }
}
const parole = s => new Set(String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9]+/).filter(w => w.length > 2 && !/^(del|della|dei|delle|degli|and|the|for|con|per|alla|allo|nel|nella|of|generale|general|introduzione|introduction|principi|principles|fondamenti|elementi|avanzat[ao]|advanced|applicat[ao]|corso|course|esame|esami|modulo|module|lab|laboratorio|ii|iii)$/.test(w)));
// abbina ogni insegnamento del piano alla cartella con il nome più simile
function abbina() {
  if (!scan || !piano) return;
  const usate = new Set(piano.voci.map(v => v.cartella).filter(Boolean));
  const libere = scan.voci.filter(x => x.stato !== 'altro');
  for (const v of piano.voci) {
    if (v.cartella) continue;
    const a = parole(v.nome); let best = null, bs = 0;
    for (const c of libere) {
      if (usate.has(c.cartella)) continue;
      const b = parole(c.nome + ' ' + c.cartella.split('/').pop());
      const com = [...a].filter(w => b.has(w) || [...b].some(z => z.length > 4 && w.length > 4 && (z.startsWith(w.slice(0, 5)) || w.startsWith(z.slice(0, 5))))).length;
      const s = com / Math.max(1, a.size, b.size);
      if (s > bs) { bs = s; best = c; }
    }
    if (best && bs >= 0.5) { v.cartella = best.cartella; usate.add(best.cartella); if (best.usaMod == null) best.usaMod = !!(best.moduli || []).length; cartellaVoce(v, modDi(best)); if (!v.manuale && ((best.stato === 'fatto' && v.tipo !== 'altro' && v.scelta !== 'sup') || (best.stato === 'dafare' && v.scelta !== 'prep'))) { v.scelta = best.stato === 'fatto' ? 'sup' : 'prep'; if (v.refs && v.refs.length) applicaVoce(v); } }
  }
}
function cartellaVoce(v, mod) {
  if (mod && mod.length) v.modCart = mod;   // restano anche se la voce viene riapplicata
  for (const [t, k] of v.refs || []) {
    const o = t === 'esame' ? P.esami[k] : t === 'sup' ? P.superati.find(x => x.k === k) : null;
    if (!o) continue;
    o.cartella = v.cartella;
    if (mod && mod.length) modCartelle(o, mod);
  }
}
// cartelle dei moduli: abbinate per nome ai moduli del piano; senza moduli nel piano, i moduli sono le cartelle
function modCartelle(o, mod) {
  if (!(o.moduli || []).length) { o.moduli = mod.map(m => ({ n: m.nome, cfu: 0, cartella: m.cartella })); return; }
  for (const m of o.moduli) {
    const a = parole(m.n); let best = null, bs = 0;
    for (const c of mod) { const b = parole(c.nome), s = [...a].filter(w => b.has(w)).length / Math.max(1, Math.min(a.size, b.size)); if (s > bs) { bs = s; best = c; } }
    if (best && bs >= 0.5) m.cartella = best.cartella;
  }
}
// moduli di una voce del piano: stesso pezzo di tutte le pagine (web/statomoduli.js), chiusi finché non si apre l'esame
const pianoMod = x => ({ n: x.nome, cfu: x.cfu, moduli: (x.moduli || []).map(m => Object.assign({}, m, { n: m.nome || ' ' })) });
function moduliHtml(x, i) {
  const SM = window.STATOMOD, mo = x.moduli || [];
  if (!mo.length) return `<button type="button" class="btn nsob-mini" data-pmadd="${i}">Dividi in moduli</button>`;
  const avv = SM.avvisoSomma(pianoMod(x)), st = SM.statoEsame(pianoMod(x));
  return `<details class="nsob-mod"${x.modAperti ? ' open' : ''} data-pmopen="${i}"><summary class="small">${mo.length} moduli${st.stato === 'parte' ? ' · ' + H(st.testo) : ''}${avv ? ` · <b>${H(avv)}</b>` : ''}</summary>
    ${mo.map((m, j) => `<div class="nsob-modr${SM.statoModulo(m) === 'sup' ? ' sup' : ''}"><input data-pmn="${i}.${j}" value="${H(m.nome)}" placeholder="Nome del modulo" aria-label="Modulo ${j + 1} di ${H(x.nome)}">${SM.menuCfu(m.cfu, `data-pmc="${i}.${j}"`, `CFU del modulo ${j + 1}`)}${SM.menuStato(SM.statoModulo(m), `data-pms="${i}.${j}"`, `Stato del modulo ${j + 1}`)}<button type="button" class="nsob-x" data-pmdel="${i}.${j}" aria-label="Togli il modulo">✕</button>${SM.votoData(m, `data-pmv="${i}.${j}"`, `data-pmd="${i}.${j}"`, m.nome)}</div>`).join('')}
    <div class="row"><button type="button" class="btn nsob-mini" data-pmadd="${i}">+ Modulo</button>
    <select data-psep="${i}" aria-label="Come si danno i moduli di ${H(x.nome)}"><option value="">Esame unico con moduli (un voto)</option><option value="1" ${x.separati ? 'selected' : ''}>Ogni modulo è un esame a sé</option></select></div></details>`;
}
function pianoHtml() {
  const a = annoCorr(), cart = scan ? scan.voci.filter(x => x.stato !== 'altro') : [];
  const nota = a ? `Sei ${+P.anno === 7 ? 'fuori corso' : 'al ' + a + '° anno'}: propongo <b>già superati</b> gli esami degli anni prima e <b>da preparare</b> quelli di quest'anno. Cambia quello che non va.` : 'Scegli l\'anno in corso al passo «Corso» per una proposta migliore.';
  const O = window.STATOMOD.STATI;
  const OA = [['todo', 'Da fare'], ['sup', 'Già fatto'], ['no', 'Non aggiungere']];
  const tot = piano.voci.reduce((n, x) => n + (nc(x.cfu) || 0), 0);
  const anni = [...new Set(piano.voci.map(x => x.anno))].sort((x, y) => (x || 9) - (y || 9));
  return `<div class="nsob-box nsob-scan"><b>Dal piano di studi, già aggiunti: ${piano.voci.length} voci${tot ? ' · ' + tot + ' CFU' + (nc(P.cfuTotali) && nc(P.cfuTotali) !== tot ? ' su ' + P.cfuTotali : '') : ''}</b><p class="small">${nota} Ci sono anche gli <b>esami a scelta</b> (scrivi quale hai scelto) e <b>tirocini, seminari e prova finale</b>: contano nei CFU.${cart.length ? ' Le cartelle sono abbinate per nome: controlla.' : P.cartelle.radice ? '' : ' Indica la cartella principale al passo «Cartelle» per abbinare il materiale.'}</p>
    <div class="nsob-scanl">${anni.map(an => `<p class="small"><b>${an ? an + '° anno' : 'Anno non indicato'}</b></p>` + piano.voci.map((x, i) => x.anno !== an ? '' : `<div class="nsob-scanr"><span>${x.tipo === 'scelta' ? `<input data-pn="${i}" value="${H(x.nome)}" aria-label="Nome dell'esame a scelta" title="Scrivi l'esame che hai scelto">` : `<b>${H(x.nome)}</b>`}<small class="mut">${[x.semestre ? x.semestre + '° semestre' : '', x.cfu ? window.CFU.mostra(x.cfu) + ' CFU' : '', x.tipo === 'scelta' ? 'a scelta' : x.tipo === 'altro' ? 'tirocinio, seminari o altra attività' : '', x.fmt ? x.fmt.toLowerCase() : '', x.docente || '', x.stato === 'sup' ? 'sostenuto' + (x.voto ? ' con ' + (x.voto === '30L' ? '30 e lode' : x.voto) : '') + (x.data ? ' il ' + x.data.split('-').reverse().join('/') : '') : ''].filter(Boolean).join(' · ')}</small>
      ${cart.length && x.tipo !== 'altro' ? `<select data-pc="${i}" aria-label="Cartella di ${H(x.nome)}"><option value="">Nessuna cartella</option>${cart.map(c => `<option value="${H(c.cartella)}" ${c.cartella === x.cartella ? 'selected' : ''}>${H(c.cartella)}</option>`).join('')}</select>` : ''}
      ${x.tipo === 'altro' ? '' : moduliHtml(x, i)}</span>
      <select data-pv="${i}" aria-label="${H(x.nome)}">${(x.tipo === 'altro' ? OA : O).map(([v, t]) => `<option value="${v}" ${x.scelta === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div>`).join('')).join('')}</div>
    <p class="small">${riepilogo()}. Ogni cambio qui si applica subito.</p><div class="row"><button type="button" class="btn" data-act="pianono">Chiudi la lista</button></div></div>`;
}
// ogni voce del piano finisce subito tra gli esami, i superati o le attività; cambiando la scelta si sposta
function togliVoce(v) {
  for (const [tipo, k] of v.refs || []) {
    if (tipo === 'esame') { delete P.esami[k]; for (const [c, e] of Object.entries(P.docenti)) if (e === k) delete P.docenti[c]; }
    if (tipo === 'sup') P.superati = P.superati.filter(f => f.k !== k);
    if (tipo === 'att') P.attivita = P.attivita.filter(a => a._k !== k);
  }
  v.refs = [];
}
const modOk = v => (v.moduli || []).filter(m => String(m.nome || '').trim());
// un esame con moduli: unico (un voto, moduli dentro) oppure un esame per modulo
function unitaDi(v) {
  const mo = modOk(v);
  if (v.separati && mo.length) return mo.map(m => ({ nome: String(m.nome).trim() + ' (' + v.nome.trim() + ')', cfu: nc(m.cfu) || 0, moduli: null }));
  const stato = m => Object.assign({}, m.sup ? { sup: true } : {}, m.no ? { no: true } : {}, m.voto ? { voto: m.voto } : {}, m.d ? { d: m.d } : {});
  return [{ nome: v.nome.trim(), cfu: v.cfu, moduli: mo.length ? mo.map(m => Object.assign({ n: String(m.nome).trim(), cfu: nc(m.cfu) || 0 }, stato(m))) : null }];
}
// Un insegnamento del piano è già tra gli esami da fare se ha lo stesso nome o un nome molto simile.
// Numeri diversi («Fisica I» e «Fisica II») sono esami diversi. Gli esami aggiunti da questo piano non contano.
const numeri = s => (String(s).toLowerCase().match(/\b(\d+|i{1,3}|iv|vi{0,3}|ix|x)\b/g) || []).sort().join(',');
function giaEsame(nome) {
  const nostri = new Set(piano ? piano.voci.flatMap(v => (v.refs || []).filter(r => r[0] === 'esame').map(r => r[1])) : []);
  const L = Object.entries(P.esami).filter(([k]) => !nostri.has(k));
  const low = nome.toLowerCase(), uguale = L.find(([, e]) => String(e.n).toLowerCase() === low);
  if (uguale) return uguale[0];
  const a = parole(nome); if (!a.size) return '';
  // simile vuol dire: il nome dell'esame sta tutto in quello del piano («Neuropathology» in «Neuropathology and laboratory»),
  // oppure quello del piano sta tutto nell'esame e in più c'è solo il cognome di un docente («Neurobiologia · Rossi»).
  // «Neurobiologia» e «Neurobiologia cellulare» restano due esami.
  const doc = new Set(Object.keys(P.docenti || {}).map(c => c.toLowerCase()));
  let best = '', bs = 0;
  for (const [k, e] of L) {
    if (numeri(e.n) !== numeri(nome)) continue;
    const b = parole(e.n); if (!b.size) continue;
    const dentro = [...b].every(w => a.has(w)), fuori = [...a].every(w => b.has(w)) && [...b].filter(w => !a.has(w)).every(w => doc.has(w));
    if (!dentro && !fuori) continue;
    const com = [...a].filter(w => b.has(w)).length;
    if (com > bs) { bs = com; best = k; }
  }
  return best;
}
function applicaVoce(v) {
  togliVoce(v);
  for (const u of unitaDi(v)) {
    const nome = u.nome, low = nome.toLowerCase();
    const gia = v.scelta === 'prep' ? giaEsame(nome) : '';
    if (gia) {   // insegnamento già tra gli esami: niente doppione; prende i CFU (e i moduli) se mancano
      const e = P.esami[gia];
      if (!nc(e.cfu) && u.cfu) e.cfu = u.cfu;
      if (!(e.moduli || []).length && u.moduli) e.moduli = u.moduli;
      v.refs.push(['esiste', gia]);
    }
    if (v.scelta === 'prep' && !gia) {
      const k = slug(nome, usedKeys());
      P.esami[k] = { n: nome, k: nome.slice(0, 18), c: COLORS[Object.keys(P.esami).length % COLORS.length], fmt: v.fmt || 'Orale', exam: '', cartella: v.cartella, rip: '', u: [] };
      if (u.cfu) P.esami[k].cfu = u.cfu;
      if (u.moduli) P.esami[k].moduli = u.moduli;
      if (v.modCart) modCartelle(P.esami[k], v.modCart);
      if (v.docente) for (const d of v.docente.split(/[,;/]| e /)) { const c = d.trim().split(/\s+/).pop().toLowerCase(); if (c && c.length > 2) P.docenti[c] = k; }
      v.refs.push(['esame', k]);
    }
    if (v.scelta === 'sup' && !P.superati.some(f => String(f.n).toLowerCase() === low)) {
      const f = { k: slug('sup' + (P.superati.length + 1), usedKeys()), n: nome, cfu: u.cfu || (v.tipo === 'altro' ? 0 : 6), voto: v.voto || '', d: v.data || '', cartella: v.cartella };
      if (v.tipo === 'altro') f.idoneita = true;
      if (u.moduli) f.moduli = u.moduli;
      if (v.modCart) modCartelle(f, v.modCart);
      P.superati.push(f); v.refs.push(['sup', f.k]);
    }
    if (v.scelta === 'todo' && !P.attivita.some(a => a.n.toLowerCase() === low && (a.anno || 0) === (v.anno || 0))) {
      const k = 'a' + Math.random().toString(36).slice(2, 8);
      P.attivita.push({ n: nome, cfu: u.cfu || 0, anno: v.anno || 0, _k: k }); v.refs.push(['att', k]);
    }
  }
  dirty = true;
}
// cambio di stato dalle sezioni: la voce passa tra «da fare», «già superati» e attività tenendo i suoi dati;
// se viene dal piano di studi, anche la lista del piano si aggiorna
function sposta(id, a) {
  const [tipo, ref] = id.split(':');
  let da, nuovo;
  if (tipo === 'esame') {
    const x = P.esami[ref]; if (!x || a !== 'sup') return;
    const f = { k: slug('sup' + (P.superati.length + 1), usedKeys()), n: x.n, cfu: nc(x.cfu) || 6, voto: '', d: '', cartella: x.cartella || '' };
    if (x.moduli) f.moduli = x.moduli;
    P.superati.push(f); delete P.esami[ref]; da = ['esame', ref]; nuovo = ['sup', f.k];
  } else if (tipo === 'sup') {
    const f = P.superati[+ref]; if (!f) return;
    if (f.idoneita && a === 'todo') { const k = 'a' + Math.random().toString(36).slice(2, 8); P.attivita.push({ n: f.n, cfu: nc(f.cfu) || 0, anno: 0, _k: k }); nuovo = ['att', k]; }
    else if (!f.idoneita && a === 'prep') {
      const k = slug(f.n || 'esame', usedKeys());
      P.esami[k] = { n: f.n, k: String(f.n).slice(0, 18), c: COLORS[Object.keys(P.esami).length % COLORS.length], fmt: 'Orale', exam: '', cartella: f.cartella || '', rip: '', u: [] };
      if (nc(f.cfu)) P.esami[k].cfu = nc(f.cfu); if (f.moduli) P.esami[k].moduli = f.moduli;
      nuovo = ['esame', k];
    } else return;
    P.superati.splice(+ref, 1); da = ['sup', f.k];
  } else if (tipo === 'att') {
    const t = P.attivita[+ref]; if (!t || a !== 'sup') return;
    const f = { k: slug('sup' + (P.superati.length + 1), usedKeys()), n: t.n, cfu: nc(t.cfu) || 0, voto: '', d: '', idoneita: true };
    P.superati.push(f); P.attivita.splice(+ref, 1); da = ['att', t._k]; nuovo = ['sup', f.k];
  }
  const v = piano && piano.voci.find(v => (v.refs || []).some(r => r[0] === da[0] && r[1] === da[1]));
  if (v) {
    v.refs = v.refs.map(r => r[0] === da[0] && r[1] === da[1] ? nuovo : r); v.manuale = true;
    if (v.refs.every(r => r[0] === nuovo[0])) v.scelta = nuovo[0] === 'esame' ? 'prep' : nuovo[0] === 'att' ? 'todo' : 'sup';
  }
  dirty = true;
}
// ---------- schema delle cartelle creato dall'app
const nomeCartella = n => String(n || '').replace(/[\/\\:*?"<>|\u0000-\u001f]+/g, ' ').replace(/^\.+/, '').replace(/\s+/g, ' ').trim().slice(0, 80).replace(/[. ]+$/, '');   // niente punti o spazi in fondo (Windows)
const radiceProposta = () => '~/Documents/' + (nomeCartella(P.corsoDiLaurea).replace(/^(corso di )?laurea( magistrale| triennale)?( a ciclo unico)? in /i, '') || 'Università');
// Cartella di un esame, scelta accanto all'esame: una tua così com'è, una di Memoria vuota,
// oppure una di Memoria con dentro la copia del materiale di una tua (l'originale resta com'è).
const ogg = b => b.split('.').reduce((o, x) => o && o[x], P);
const annoDi = b => { const [t, k] = b.split('.'), kk = t === 'esami' ? ['esame', k] : ['sup', (P.superati[+k] || {}).k];
  const v = piano && piano.voci.find(v => (v.refs || []).some(r => r[0] === kk[0] && r[1] === kk[1])); return (v && v.anno) || (t === 'esami' && +P.anno && +P.anno < 7 ? +P.anno : 0); };
function cartBox(b, x) {
  const c = x.cartella || '';
  return `<div class="row nsob-path">${inp(b + '.cartella', c, 'placeholder="sottocartella della cartella principale"')}<button type="button" class="btn" data-pick="${b}.cartella" data-rel="1">Scegli…</button></div>
    <div class="nsob-cart small">${!c && x.nomat ? `<span class="ok">✓ Nessun materiale per questo esame: gli argomenti li propone l'IA, da controllare sul programma.</span><button type="button" class="btn" data-nomat="${b}" data-nomatv="0">Ho del materiale</button>`
      : !c ? `<button type="button" class="btn" data-cartnew="${b}">Crea una cartella di Memoria</button><button type="button" class="btn" data-nomat="${b}" data-nomatv="1">Non ho materiale</button><span class="mut">oppure scegli una tua cartella e la uso così com'è</span>`
      : x.origine ? `<span class="ok">✓ Cartella di Memoria con la copia di <code>${H(x.origine)}</code></span><button type="button" class="btn" data-cartagg="${b}">Copia i file nuovi</button>`
      : x.memoria ? '<span class="ok">✓ Cartella di Memoria</span>'
      : `<span class="mut">Uso la tua cartella così com'è.</span><button type="button" class="btn" data-cartcopia="${b}">Copia in una cartella di Memoria</button>`}</div>`;
}
async function cartellaMemoria(b, come) {
  const x = ogg(b); if (!x) return;
  if (!String(x.n || '').trim()) { msg('Dai prima un nome all\'esame.', true); return; }
  if (!P.cartelle.radice) P.cartelle.radice = radiceProposta();
  if (come === 'copia' && !confirm(`Copio il materiale di «${x.cartella}» in una cartella di Memoria dentro ${P.cartelle.radice}: da lì in poi l'app lavora sulla copia. La tua cartella resta com'è. Continuo?`)) return;
  msg(come === 'nuova' ? 'Creo la cartella…' : 'Copio il materiale…');
  try {
    const r = await api('setup/cartellaesame', come === 'nuova' ? { radice: P.cartelle.radice, nome: x.n, anno: annoDi(b) }
      : come === 'copia' ? { radice: P.cartelle.radice, nome: x.n, anno: annoDi(b), da: x.cartella } : { radice: P.cartelle.radice, cartella: x.cartella, da: x.origine });
    if (come === 'copia') x.origine = x.cartella.startsWith('/') || x.cartella.startsWith('~') ? x.cartella : resolveRoot(x.cartella);
    x.cartella = r.cartella; x.memoria = true; delete x.nomat; dirty = true; render();
    const mb = r.byte > 1e9 ? (r.byte / 1e9).toFixed(1).replace('.', ',') + ' GB' : Math.max(1, Math.round(r.byte / 1e6)) + ' MB';
    msg(come === 'nuova' ? `Creata ${r.cartella}: mettici il materiale dell'esame.` : r.copiati ? `Copiati ${r.copiati} file (${mb}) in ${r.cartella}.` + (r.gia ? ` ${r.gia} c'erano già e non li ho toccati.` : '') : 'Nessun file nuovo da copiare.');
  } catch (e) { msg(e.message || 'Non riuscito', true); }
}
function applicaPiano() { for (const v of piano.voci) applicaVoce(v); }
// l'anno in corso è cambiato: le voci che non hai toccato seguono la nuova proposta
function ripropone() { if (!piano) return; for (const v of piano.voci) if (!v.manuale) { v.scelta = propostaPiano(v); applicaVoce(v); } }
function riepilogo() {
  const c = { prep: 0, sup: 0, todo: 0 }; for (const v of piano.voci) if (v.refs && v.refs.length) c[v.scelta] += v.refs.length;
  return `${c.prep} esami da preparare, ${c.sup} già superati o fatti, ${c.todo} attività da fare`;
}
function applicaScan() {
  let np = 0, ns = 0;
  for (const x0 of scan.voci) {
    let x = x0; const pers = x.str === 'pers' && x.pers, nome = (pers && pers.nome.trim()) || x.nome;
    const mo = (pers ? pers.moduli.filter(m => m.nome.trim()).map(m => Object.assign({ n: m.nome.trim(), cfu: nc(m.cfu) || 0 }, m.cartella ? { cartella: m.cartella } : {}, m.sup ? { sup: true, d: m.d || today() } : {}, m.sup && m.voto ? { voto: m.voto } : {}, m.no ? { no: true } : {}))
      : modDi(x).map(m => ({ n: m.nome, cfu: 0, cartella: m.cartella })));
    // parti che sono esami separati: un esame per parte, nella sua cartella
    const parti = pers && pers.separati && mo.length >= 2 ? mo.map(m => Object.assign({}, x, { nome: m.n, cartella: m.cartella || x.cartella, cfu: m.cfu, voto: m.voto || '' }, m.sup ? { scelta: x.scelta === 'no' ? 'no' : 'sup' } : {})) : null;
    for (const y of parti || []) {
      if (y.scelta === 'prep') { const k = slug(y.nome, usedKeys()); P.esami[k] = Object.assign({ n: y.nome, k: y.nome.slice(0, 18), c: COLORS[Object.keys(P.esami).length % COLORS.length], fmt: 'Orale', exam: '', cartella: y.cartella, rip: '', u: [] }, y.cfu ? { cfu: y.cfu } : {}); np++; }
      if (y.scelta === 'sup') { P.superati.push({ k: slug('sup' + (P.superati.length + 1), usedKeys()), n: y.nome, cfu: y.cfu || 6, voto: y.voto || '', d: '', cartella: y.cartella }); ns++; }
    }
    if (parti) continue;
    const conMo = o => (mo.length ? Object.assign(o, { moduli: mo }) : o);
    x = Object.assign({}, x, { nome });
    if (x.scelta === 'prep') { const k = slug(x.nome, usedKeys()); P.esami[k] = conMo({ n: x.nome, k: x.nome.slice(0, 18), c: COLORS[Object.keys(P.esami).length % COLORS.length], fmt: 'Orale', exam: '', cartella: x.cartella, rip: '', u: [] }); np++; }
    if (x.scelta === 'sup') { P.superati.push(conMo({ k: slug('sup' + (P.superati.length + 1), usedKeys()), n: x.nome, cfu: 6, voto: '', d: '', cartella: x.cartella })); ns++; }
  }
  scan = null; dirty = true; render();
  msg(`Aggiunti ${np} esami da preparare${ns ? ` e ${ns} già superati (voto e CFU nella sezione «Già superati» qui sotto)` : ''}.`);
}

// ---------- scelta delle cartelle
function pickerHtml() {
  const p = picker;
  return `<div class="nsob-pick" role="dialog" aria-label="Scegli una cartella"><div class="nsob-card sm"><header><b>Scegli una cartella</b><span class="sp"></span><button type="button" class="nsob-x" data-pk="cancel" aria-label="Chiudi">✕</button></header>
    <div class="nsob-body"><p class="nsob-cwd"><code>${H(p.path || '…')}</code>${p.files != null ? ` <span class="small mut">${p.files} file qui</span>` : ''}</p>
    <ul class="nsob-dirs">${p.parent != null ? `<li><button type="button" data-pk="up">↰ Cartella superiore</button></li>` : ''}${(p.dirs || []).map((d, i) => `<li><button type="button" data-pk="in" data-i="${i}">📁 ${H(d)}</button></li>`).join('') || '<li class="mut small">Nessuna sottocartella.</li>'}</ul></div>
    <footer><span class="sp"></span><button type="button" class="btn" data-pk="cancel">Annulla</button><button type="button" class="btn pri" data-pk="ok">Usa questa cartella</button></footer></div></div>`;
}
async function browse(path) {
  try { Object.assign(picker, await api('setup/browse', { path })); }
  catch (e) { msg(e.message || 'Cartella non leggibile', true); }
  render();
}
function relTo(abs) {
  const r = (P.cartelle.radice || '').replace(/\/+$/, '');
  if (r && (abs === r || abs.startsWith(r + '/'))) return abs.slice(r.length + 1);
  return abs;
}
function resolveRoot(rel) { const r = (P.cartelle.radice || '').replace(/\/+$/, ''); if (!rel) return r || '~'; if (rel.startsWith('/') || rel.startsWith('~')) return rel; return r ? r + '/' + rel : '~/' + rel; }

// ---------- dati
function setPath(b, v) {
  const parts = b.split('.');
  let o = P;
  for (let i = 0; i < parts.length - 1; i++) o = o[parts[i]];
  const last = parts[parts.length - 1];
  if (/\.days$|\.cfu$|^cfuTotali$/.test(b)) { o[last] = v === '' ? undefined : +v; return; }
  if (last === 'cartella' && o[last] !== v) { delete o.memoria; delete o.origine; if (v) delete o.nomat; }
  o[last] = v;
}
function onInput(e) {
  const t = e.target;
  if (t.name === 'prov' && e.type === 'change') { ST.provider = t.value; ST.apiKey = ''; dirty = true; render(); return; }
  if (t.dataset.st) { ST[t.dataset.st] = t.type === 'checkbox' ? t.checked : t.value; dirty = true; return; }
  if (t.dataset.intx && e.type === 'change') { const set = new Set(P.interessi || []); t.value.split(',').map(x => x.trim().slice(0, 60)).filter(Boolean).forEach(x => set.add(x)); P.interessi = [...set].slice(0, 24); t.value = ''; dirty = true; render(); return; }
  if (t.dataset.intx) return;
  if (t.dataset.int) { const set = new Set(P.interessi || []); if (t.checked) set.add(t.dataset.int); else set.delete(t.dataset.int); P.interessi = [...set]; dirty = true; return; }
  if (t.dataset.modsup != null) {
    if (e.type === 'change') {
      // stesso pezzo di tutte le pagine (web/statomoduli.js): togliere «Superato» con voto o data chiede conferma
      const x = modEsame(t.dataset.modsup), i = +t.dataset.i, m = ((x || {}).moduli || [])[i];
      if (m) { const n = window.STATOMOD.cambiaModulo(m, t.value, window.STATOMOD.conferma); if (n) { x.moduli[i] = n; dirty = true; } render(); }
    }
    return;
  }
  if (t.dataset.appadd != null) { if (e.type === 'change' && t.value) appAggiungi(t.dataset.appadd, t.value); return; }
  if (t.dataset.scmod != null) { scan.voci[+t.dataset.scmod].usaMod = t.checked; return; }
  if (t.dataset.scstr != null) { if (e.type === 'change') { const x = scan.voci[+t.dataset.scstr]; x.str = t.value; if (x.str === 'pers') persDi(x); render(); } return; }
  if (t.dataset.scsep != null) { persDi(scan.voci[+t.dataset.scsep]).separati = t.checked; return; }
  if (t.dataset.scnome != null) { persDi(scan.voci[+t.dataset.scnome]).nome = t.value.slice(0, 120); return; }
  if (t.dataset.scmn != null) { persDi(scan.voci[+t.dataset.scmn]).moduli[+t.dataset.j].nome = t.value.slice(0, 120); return; }
  if (t.dataset.scmc != null) { if (t.value !== '__altro') persDi(scan.voci[+t.dataset.scmc]).moduli[+t.dataset.j].cfu = nc(t.value); return; }
  if (t.dataset.scms != null) { if (e.type === 'change') { const L = persDi(scan.voci[+t.dataset.scms]).moduli, j = +t.dataset.j, n = window.STATOMOD.cambiaModulo(Object.assign({ n: L[j].nome }, L[j]), t.value, window.STATOMOD.conferma); if (n) { delete n.n; L[j] = n; } render(); } return; }
  if (t.dataset.scmdt != null) { const m = persDi(scan.voci[+t.dataset.scmdt]).moduli[+t.dataset.j]; if (/^\d{4}-\d{2}-\d{2}$/.test(t.value)) m.d = t.value; else delete m.d; return; }
  if (t.dataset.scmv != null) { const m = persDi(scan.voci[+t.dataset.scmv]).moduli[+t.dataset.j]; const v = window.MODULI.votoStd(t.value); if (v) m.voto = v; else delete m.voto; return; }
  if (t.dataset.scmd != null) { persDi(scan.voci[+t.dataset.scmd]).moduli[+t.dataset.j].cartella = t.value; return; }
  if (t.dataset.scan != null) { scan.voci[+t.dataset.scan].scelta = t.value; return; }
  if (t.dataset.pausa) { if (e.type === 'change') { P.pausa = P.pausa || {}; const s = new Set(P.pausa.togli || []); if (t.checked) s.delete(t.dataset.pausa); else s.add(t.dataset.pausa); P.pausa.togli = [...s].sort(); dirty = true; render(); } return; }
  if (t.dataset.studiochiusure) { if (e.type === 'change') { P.pausa = Object.assign({}, P.pausa, { studioChiusure: t.checked }); dirty = true; render(); } return; }
  if (t.dataset.miodata) return;
  if (t.dataset.uni) { if (e.type === 'change') { sceltaUni(t.value); dirty = true; render(); } return; }
  if (t.dataset.lingua) { if (e.type === 'change' && window.I18N) window.I18N.set(t.value); return; }
  if (t.dataset.piano && e.type === 'change') { if (t.files && t.files[0]) caricaPiano(t.files[0]); return; }
  if (t.dataset.parziale) { if (e.type === 'change') { P.percorso.parziale = t.checked; if (P.scadenza && /-07-31$/.test(P.scadenza)) P.scadenza = ''; compilaDaPiano({}); ripropone(); dirty = true; render(); } return; }
  if (t.dataset.org) { if (e.type === 'change' && t.checked) { P.cartelle.org = t.dataset.org; dirty = true; render(); } return; }
  if (t.dataset.stato != null) { if (e.type === 'change') { sposta(t.dataset.stato, t.value); render(); } return; }
  if (t.dataset.pv != null) {
    if (e.type !== 'change') return;
    const v = piano.voci[+t.dataset.pv], SM = window.STATOMOD;
    // stato dell'esame: «Già superato» segna i moduli; tornando indietro si chiede conferma per voti e date (web/statomoduli.js)
    if ((v.moduli || []).length && v.tipo !== 'altro') {
      if (t.value === 'sup' || v.scelta === 'sup') {
        const n = SM.cambiaEsame(pianoMod(v), t.value, SM.conferma);
        if (!n) { render(); return; }   // conferma rifiutata: niente cambia
        v.moduli = n.moduli;
      }
    }
    v.scelta = t.value; v.manuale = true; applicaVoce(v); render(); return;
  }
  if (t.dataset.pms != null) {
    if (e.type !== 'change') return;
    const [i, j] = t.dataset.pms.split('.').map(Number), v = piano.voci[i], SM = window.STATOMOD;
    const m = SM.cambiaModulo(v.moduli[j], t.value, SM.conferma);
    if (m) {
      v.moduli[j] = m; v.manuale = true; v.modAperti = true;
      // tutti i moduli superati → l'esame è superato; da superato a misto → torna «da preparare»
      const st = SM.statoEsame(pianoMod(v)).stato;
      if (st === 'sup') v.scelta = 'sup'; else if (v.scelta === 'sup') v.scelta = 'prep';
      applicaVoce(v);
    }
    render(); return;
  }
  if (t.dataset.pmv != null || t.dataset.pmd != null) {
    const [i, j] = (t.dataset.pmv || t.dataset.pmd).split('.').map(Number), m = piano.voci[i].moduli[j];
    if (t.dataset.pmv != null) { const x = window.MODULI.votoStd(t.value); if (x) m.voto = x; else delete m.voto; } else if (/^\d{4}-\d{2}-\d{2}$/.test(t.value)) m.d = t.value; else delete m.d;
    if (e.type === 'change') applicaVoce(piano.voci[i]);
    return;
  }
  if (t.dataset.pn != null) { if (e.type !== 'change') return; const v = piano.voci[+t.dataset.pn]; v.nome = t.value.trim() || v.nome; applicaVoce(v); render(); return; }
  if (t.dataset.pmn != null || t.dataset.pmc != null) {
    const [i, j] = (t.dataset.pmn || t.dataset.pmc).split('.').map(Number), v = piano.voci[i];
    if (t.dataset.pmn != null) v.moduli[j].nome = t.value; else { if (t.value === '__altro') return; v.moduli[j].cfu = t.value === '' ? '' : (window.CFU.leggi(t.value) || ''); v.modAperti = true; }
    if (e.type === 'change') { applicaVoce(v); if (t.dataset.pmc != null) render(); }
    return;
  }
  if (t.dataset.psep != null) { const v = piano.voci[+t.dataset.psep]; v.separati = !!t.value; v.manuale = true; applicaVoce(v); render(); return; }
  if (t.dataset.mod != null) { if (e.type !== 'change') return; const x = P.esami[t.dataset.mod]; const mo = t.value.split('\n').map(l => l.trim()).filter(Boolean).map(l => { const m = /^(.*?)[\s:–-]+(\d{1,2})\s*(cfu|ects)?$/i.exec(l); return m ? { n: m[1].trim(), cfu: +m[2] } : { n: l, cfu: 0 }; }); const prima = x.moduli || []; mo.forEach((m, i) => { const o = prima.find(p => p.n === m.n); if (o) mo[i] = Object.assign({}, o, m); }); if (mo.length) x.moduli = mo; else delete x.moduli; dirty = true; render(); return; }
  if (t.dataset.pc != null) { const v = piano.voci[+t.dataset.pc]; v.cartella = t.value; cartellaVoce(v); dirty = true; return; }
  if (t.dataset.b) { setPath(t.dataset.b, t.value); dirty = true; salvaBozza(); if (t.dataset.b === 'percorso.inizio' || t.dataset.b === 'durata') annoDaInizio(); if (/^(percorso\.inizio|durata|anno)$/.test(t.dataset.b) && e.type === 'change') ripropone(); if ((/\.n$|\.cartella$/.test(t.dataset.b) || t.dataset.rerender) && e.type === 'change') render(); return; }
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

function validate() {
  const id = steps()[step][0];
  if (prima) {
    if (leggePiano) return 'Attendi: sto ancora leggendo il piano di studi e compilando i dati.';
    if (id === 'tu' && !P.disciplina) return 'Scegli la disciplina.';
    if (id === 'esami' && Object.values(P.esami).some(x => !String(x.n || '').trim())) return 'Ogni esame ha bisogno di un nome.';
    return '';
  }
  if (leggePiano) return 'Attendi: sto ancora leggendo il piano di studi e compilando i dati.';
  if (id === 'corso' && modo() === 'curioso' && !(P.interessi || []).length) return 'Scegli almeno un tema.';
  if (id === 'corso' && modo() === 'phd' && !(P.dottorato && P.dottorato.inizio)) return 'Scrivi la data di inizio del dottorato.';
  if (id === 'corso' && modo() !== 'curioso' && modo() !== 'concorsi' && !String(P.corsoDiLaurea || '').trim()) return modo() === 'phd' ? 'Scrivi il nome del corso di dottorato.' : 'Scrivi il nome del corso di laurea.';
  if (id === 'corso' && !P.disciplina) return 'Scegli la disciplina.';
  if (id === 'corso' && P.scadenza && P.percorso.inizio && P.scadenza <= P.percorso.inizio) return 'La fine del percorso deve venire dopo l\'inizio.';
  if (id === 'corso' && P.scadenza && P.scadenza <= today()) return 'La fine del percorso deve essere nel futuro.';
  // chi ha già dato tutti gli esami (restano tesi, tirocinio o idoneità) va avanti lo stesso
  if (id === 'esami' && !Object.keys(P.esami).length && !P.superati.length && !(P.attivita || []).length) return 'Aggiungi almeno un esame (da preparare o già superato).';
  if (id === 'esami' && Object.values(P.esami).some(x => !String(x.n || '').trim())) return 'Ogni esame ha bisogno di un nome.';
  return '';
}

async function saveAll() {
  if (!P.disciplina) throw new Error('Scegli la disciplina nel passo del corso.');
  // esame diviso in moduli con tutti i voti: passa tra i superati (lo fa anche il server)
  if (window.MODULI) for (const [k, x] of Object.entries(P.esami)) { const c = window.MODULI.chiudi(x); if (!c) continue; P.superati = P.superati || []; if (!P.superati.some(f => f.k === k)) P.superati.push(Object.assign({ k, n: x.n, cfu: c.cfu, voto: c.voto, d: c.d, media: c.media, moduli: x.moduli }, x.cartella ? { cartella: x.cartella } : {})); delete P.esami[k]; }
  P.ordine = Object.keys(P.esami);
  for (const x of Object.values(P.esami)) { sistemaAppelli(x, true); if (!x.k) x.k = String(x.n).slice(0, 18); if (/scritt/i.test(x.fmt || '')) x.scritto = true; else delete x.scritto; }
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
    if (d.go != null) {
      // saltando avanti dal menu dei passi, la disciplina va scelta comunque
      const ic = steps().findIndex(s => s[0] === 'corso' || s[0] === 'tu');
      const v = +d.go > step ? (validate() || (ic >= 0 && +d.go > ic && !P.disciplina ? 'Scegli la disciplina nel passo «' + steps()[ic][1] + '».' : '')) : '';
      if (v) { msg(v, true); return; } step = +d.go; render(); return;
    }
    if (d.act === 'close') { close(); return; }
    if (d.pmadd != null) { const v = piano.voci[+d.pmadd]; v.moduli = v.moduli || []; if (!v.moduli.length) v.moduli.push({ nome: '', cfu: '' }); v.moduli.push({ nome: '', cfu: '' }); { const j = v.moduli.length - 1, r = window.STATOMOD.cfuMancanti(pianoMod(v), j); if (r) v.moduli[j].cfu = r; } v.manuale = true; v.modAperti = true; render(); const f = root.querySelectorAll(`[data-pmn^="${d.pmadd}."]`); const z = [...f].find(x => !x.value); if (z) z.focus(); return; }
    if (d.pmdel != null) { const [i, j] = d.pmdel.split('.').map(Number), v = piano.voci[i]; v.moduli.splice(j, 1); if (v.moduli.length < 2) { v.moduli = []; v.separati = false; } applicaVoce(v); render(); return; }
    if (d.act === 'start') { step = 1; render(); return; }
    if (d.act === 'demo') { root.remove(); root = null; try { sessionStorage.setItem('ns-onb-later', '1'); } catch (er) { /* ok */ } showBanner(); return; }
    if (d.act === 'prev') { step--; render(); return; }
    if (d.act === 'next') {
      const v = validate(); if (v) { msg(v, true); return; }
      if (steps()[step][0] === 'esami' && !prima) { msg('Salvo…'); await saveAll(); }
      step++; render(); return;
    }
    if (d.act === 'salta') { step++; render(); return; }
    if (d.act === 'completa') { try { localStorage.setItem('memoria.configCompleta', '1'); } catch (er) { /* ok */ } prima = false; step = 0; render(); return; }
    if (d.act === 'finish' && prima) {
      const v = validate(); if (v) { msg(v, true); return; }
      // IA non scelta qui: se il programma dell'abbonamento non c'è, si parte senza IA (la si collega quando serve)
      if ((KIND(ST.provider) === 'cli' || KIND(ST.provider) === 'local') && !S.cli[BIN(ST.provider)]) ST.provider = 'nessuna';
      const mg = +P._minGiorno || 0; delete P._minGiorno;
      msg('Salvo…'); await saveAll();
      if (window.PIANO && window.PIANO.applica) window.PIANO.applica(st => { if (P.modo) { st.modo = st.modo || {}; st.modo.tutti = P.modo; st.modo.scelto = true; } if (mg) st.sessioni = Object.assign({}, st.sessioni, { minGiorno: mg }); });
      togliBozza();
      location.hash = { phd: '#dottorato', curioso: '#scopri' }[modo()] || '#home'; location.reload(); return;
    }
    if (d.act === 'finish' && solo) {
      const v = validate(); if (v) { msg(v, true); return; }
      msg('Salvo…'); await saveAll(); dirty = false;
      const sez = { ia: 'ia', cartelle: 'cartelle', materiale: 'cartelle' }[solo] || 'studio';
      location.hash = '#impostazioni/' + sez; location.reload(); return;
    }
    if (d.act === 'finish') { msg('Salvo…'); await saveAll(); togliBozza(); try { localStorage.removeItem('memoria.configCompleta'); } catch (er) { /* ok */ } location.hash = { phd: '#dottorato', curioso: '#scopri' }[modo()] || '#piano'; location.reload(); return; }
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
    if (d.act === 'addex') {
      const k = slug('esame' + (Object.keys(P.esami).length + 1), usedKeys());
      P.esami[k] = { n: '', k: '', c: COLORS[Object.keys(P.esami).length % COLORS.length], fmt: 'Orale', exam: '', cartella: '', rip: '', u: [] };
      sez.prep = true; dirty = true; render();
      const f = root.querySelectorAll('[data-b^="esami."][data-b$=".n"]'); if (f.length) f[f.length - 1].focus();
      return;
    }
    if (d.act === 'scan') { await cerca(); return; }
    if (d.nomat) { const x = ogg(d.nomat); if (x) { if (d.nomatv === '1') x.nomat = true; else delete x.nomat; dirty = true; render(); } return; }
    if (d.cartnew || d.cartcopia || d.cartagg) { await cartellaMemoria(d.cartnew || d.cartcopia || d.cartagg, d.cartnew ? 'nuova' : d.cartcopia ? 'copia' : 'aggiorna'); return; }
    if (d.act === 'scanok') { applicaScan(); return; }
    if (d.act === 'scanno') { scan = null; render(); return; }
    if (d.act === 'scania') { leggiConIA(); return; }
    if (d.act === 'login') { accedi(ST.provider); return; }
    if (d.act === 'loginno') { clearInterval(loginTimer); api('setup/login', { provider: ST.provider, azione: 'annulla' }).catch(() => {}); Object.assign(LOGIN[ST.provider] || {}, { inCorso: false, url: '' }); accessoAgg(ST.provider); return; }
    if (d.act === 'logincod') { const c = (document.querySelector('[data-logincod]') || {}).value || ''; if (c.trim()) api('setup/login', { provider: ST.provider, azione: 'codice', codice: c.trim() }).then(() => msg('Codice inviato.')).catch(e => msg(e.message, true)); return; }
    if (d.act === 'scanbase') { if (scan.base) { scan.voci = scan.base; delete scan.base; } scan.ia = false; render(); return; }
    if (d.act === 'scmedit') { const x = scan.voci[+d.i]; x.str = 'pers'; persDi(x); render(); return; }
    if (d.act === 'scmreset') { const x = scan.voci[+d.i]; delete x.pers; persDi(x); render(); return; }
    if (d.act === 'scmadd') { persDi(scan.voci[+d.i]).moduli.push({ nome: '', cfu: 0, cartella: '' }); render(); return; }
    if (d.act === 'scmdel') { persDi(scan.voci[+d.i]).moduli.splice(+d.j, 1); render(); return; }
    if (d.act === 'pianono') { piano.fatto = true; render(); return; }
    if (d.delex) { if (!confirm('Rimuovere «' + (P.esami[d.delex].n || 'questo esame') + '»? I progressi già salvati per questo esame restano nei dati, ma non comparirà più nel piano.')) return; delete P.esami[d.delex]; dirty = true; render(); return; }
    if (d.up) { const ks = Object.keys(P.esami), i = ks.indexOf(d.up); [ks[i - 1], ks[i]] = [ks[i], ks[i - 1]]; const o = {}; for (const k of ks) o[k] = P.esami[k]; P.esami = o; dirty = true; render(); return; }
    if (d.act === 'addatt') { P.attivita.push({ n: '', cfu: 0, anno: +P.anno && +P.anno < 7 ? +P.anno : 0, _k: 'a' + Math.random().toString(36).slice(2, 8) }); sez.att = true; dirty = true; render(); const f = root.querySelectorAll('[data-b^="attivita."][data-b$=".n"]'); if (f.length) f[f.length - 1].focus(); return; }
    if (d.delatt != null) { P.attivita.splice(+d.delatt, 1); dirty = true; render(); return; }
    if (d.act === 'addsup') { sez.sup = true; P.superati.push({ k: slug('sup' + (P.superati.length + 1), usedKeys()), n: '', cfu: 6, voto: '', d: '' }); dirty = true; render(); return; }
    if (d.delsup != null) { P.superati.splice(+d.delsup, 1); dirty = true; render(); return; }
    if (d.appdel != null) { appTogli(d.appdel, d.d); return; }
    if (d.addmod != null) { const x = modEsame(d.addmod); if (x) { x.moduli = (x.moduli || []).concat([{ n: '', cfu: window.STATOMOD.cfuMancanti(Object.assign({}, x, { moduli: (x.moduli || []).concat([{}]) }), (x.moduli || []).length) || '' }]); dirty = true; render(); const n = root.querySelector(`[data-b="${modBase(d.addmod)}.moduli.${x.moduli.length - 1}.n"]`); if (n) n.focus({ preventScroll: true }); } return; }
    if (d.delmod != null) { const x = modEsame(d.delmod); if (x && x.moduli) { x.moduli.splice(+d.i, 1); if (!x.moduli.length) delete x.moduli; dirty = true; render(); } return; }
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
    if (d.pick) { const cur = d.pick.split('.').reduce((o, x) => o && o[x], P); picker = { target: d.pick, rel: !!d.rel }; await browse(d.rel ? resolveRoot(cur) : (cur || P.cartelle.radice || '~')); return; }
    if (d.pk === 'cancel') { picker = null; render(); return; }
    if (d.pk === 'up') { await browse(picker.parent); return; }
    if (d.pk === 'in') { await browse(picker.path.replace(/\/+$/, '') + '/' + picker.dirs[+d.i]); return; }
    if (d.pk === 'ok') { setPath(picker.target, picker.rel ? relTo(picker.path) : picker.path); picker = null; dirty = true; render(); return; }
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
if (location.hash === '#impostazioni') open('corso');
else if (window.NS.info.isExample) { let later = false; try { later = sessionStorage.getItem('ns-onb-later') === '1'; } catch (e) { /* ok */ } if (later) showBanner(); else open(); }
})();
