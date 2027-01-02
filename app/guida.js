/* Guida passo passo della sessione di studio.
   Ogni fase del timer ha i suoi passi interattivi; i testi si salvano nel doc lab/sessioni. */
(() => {
const PI = window.PIANO, L = window.LAB;
if (!PI || !L || !L.sesStore) return;   // senza esami da preparare non c'è una sessione da guidare, ma la chat, i file e il lettore sì
const $ = i => document.getElementById(i);
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const E = PI.E, ORDER = PI.ORDER, STORE = L.sesStore;
// nomi giusti per il sistema: il browser gira sullo stesso computer del server
const OS = /Mac/i.test(navigator.platform || navigator.userAgent) ? { app: 'l\'app del Mac', fm: 'Finder' } : /Win/i.test(navigator.platform || navigator.userAgent) ? { app: 'l\'app di Windows', fm: 'Esplora file' } : { app: 'l\'app del computer', fm: 'cartella' };
const PH = ['Inizio', 'Blocco 1', 'Pausa', 'Blocco 2', 'Fine'];
const MAXT = 6000;

/* ---------- contesto della sessione ---------- */
const tipoOf = ph => ph === 'set' || ph === 'rip2' ? 'set' : ph === 'rip' || ph === 'fin' ? 'rip' : 'u';
function planCtx() {
  // la sessione del timer (con più sessioni al giorno, quella scelta o la prima non ancora fatta)
  const P = PI.P, x = (PI.sesAttiva && PI.sesAttiva()) || (P && P.days[PI.today()]);
  if (x) {
    const u = x.ph === 'u' || x.ph === 'rec' ? x.u : x.ph === 'set' && x.wk && x.wk.length ? x.wk[x.wk.length - 1] : 0;
    return { ex: x.id, u, tipo: tipoOf(x.ph), wk: x.wk ? x.wk.slice() : null, plan: true, sid: x.sid || '' };
  }
  const nx = P && PI.nextExam && PI.nextExam();
  return { ex: nx ? nx.id : ORDER[0], u: 0, tipo: 'u', wk: null, plan: false };
}
function prevOf(ex, u) {
  const P = PI.P, t = PI.today();
  if (P) {
    const ds = Object.keys(P.days).filter(d => d < t).sort().reverse();
    for (const d of ds) { const x = P.days[d]; if ((x.ph === 'u' || x.ph === 'rec') && x.id === ex && x.u !== u) return { ex: x.id, u: x.u }; }
  }
  return u > 0 ? { ex, u: u - 1 } : null;
}
const sAll = () => STORE.data.s || (STORE.data.s = {});
/* prima sessione assoluta di una materia: nessun giorno di studio precedente nel piano e nessuna sessione salvata */
function firstOf(ex, d) {
  const P = PI.P, all = sAll();
  if (P && Object.keys(P.days).some(k => k < d && P.days[k].id === ex && (P.days[k].ph === 'u' || P.days[k].ph === 'rec'))) return false;
  return !Object.keys(all).some(k => k < d && all[k] && all[k].ex === ex && all[k].tipo === 'u' && Object.keys(all[k].done || {}).length);
}
function rec() {
  if (!E[ORDER[0]]) return { ex: '', u: 0, tipo: '', done: {}, t: {}, fb: {}, gaps: {}, n: {}, expl: [], props: [], quiz: [] };   // nessun esame: niente da ricordare
  // una sessione guidata per sessione del piano: la prima del giorno sta sotto la data (come prima), le altre sotto data#codice
  const c = planCtx(), L = PI.sessDi ? PI.sessDi(PI.today()) : [], d = PI.today() + (c.sid && L.length > 1 && L[0].sid !== c.sid ? '#' + c.sid : ''), all = sAll();
  if (!all[d]) {
    const p = prevOf(c.ex, c.u);
    all[d] = { sid: c.sid, ex: c.ex, u: c.u, tipo: c.tipo, wk: c.wk, pex: p ? p.ex : '', pu: p ? p.u : -1, done: {}, t: {}, fb: {}, expl: [], props: [], quiz: [], gaps: {}, n: { cards: 0, weak: 0, rev: 0 } };
  }
  const S = all[d];
  for (const k of ['done', 't', 'fb', 'gaps', 'n']) if (!S[k] || typeof S[k] !== 'object') S[k] = {};
  for (const k of ['expl', 'props', 'quiz']) if (!Array.isArray(S[k])) S[k] = [];
  if (!E[S.ex]) S.ex = ORDER[0];
  // l'argomento della sessione è legato al suo codice: se l'elenco cambia, la sessione resta sullo stesso argomento
  if (S.uid && window.ARGOMENTI) { const i = window.ARGOMENTI.trova(E[S.ex].u, S.uid); if (i >= 0) S.u = i; }
  if (!E[S.ex].u[S.u]) S.u = 0;
  if (!S.uid && E[S.ex].u[S.u]) S.uid = E[S.ex].u[S.u][2] || '';
  if (typeof S.first !== 'boolean') S.first = firstOf(S.ex, d);
  return S;
}
let svT = 0;
function persist() {
  clearTimeout(svT);
  svT = setTimeout(() => {
    const all = sAll(), ks = Object.keys(all).sort();
    // qui restano le ultime 21 sessioni complete; il riassunto di ognuna va nello storico del planner, che non si accorcia
    if (PI.logSessione) for (const k of ks) if (all[k]) PI.logSessione(k, all[k]);
    while (ks.length > 21) delete all[ks.shift()];
    STORE.save();
  }, 600);
}
const unitT = (ex, u) => (E[ex] && E[ex].u[u] ? E[ex].u[u][0] : '');
const weekUnits = S => S.wk && S.wk.length ? S.wk : Array.from({ length: Math.min(5, S.u + 1) }, (_, i) => S.u - i).reverse();

/* bersaglio di ogni pagina bianca */
function target(kind, S) {
  if (kind === 'blank1') {
    if (S.pex && S.pu >= 0 && E[S.pex] && E[S.pex].u[S.pu]) return { ex: S.pex, units: [S.pu], label: unitT(S.pex, S.pu), pre: false };
    return { ex: S.ex, units: [S.u], label: unitT(S.ex, S.u), pre: true };
  }
  if (kind === 'blankw') { const us = weekUnits(S); return { ex: S.ex, units: us, label: 'argomenti della settimana: ' + us.map(u => unitT(S.ex, u).split(':')[0]).join('; ') }; }
  if (kind === 'blankr') { const w = openWeak(S.ex).slice(0, 8).map(x => x[1].t); return { ex: S.ex, units: [], label: w.length ? 'i tuoi punti deboli di ' + E[S.ex].k : 'gli argomenti più a rischio di ' + E[S.ex].k, weak: w }; }
  return { ex: S.ex, units: [S.u], label: unitT(S.ex, S.u) };
}
const openWeak = ex => Object.entries(PI.weak() || {}).filter(([, w]) => !w.done && (!ex || w.ex === ex));

/* ---------- passi ---------- */
const PLANS = {
  intro: [['panorama', 'preview'], ['lesson', 'study'], ['pause'], ['map', 'ownq'], ['blank2', 'mkcards', 'close']],
  u: [['blank1', 'cards', 'preview'], ['study', 'explain'], ['pause'], ['map', 'ownq'], ['blank2', 'mkcards', 'oral', 'close']],
  set: [['cards', 'blankw'], ['quiz'], ['pause'], ['reread', 'weak'], ['oral', 'close']],
  rip: [['cards', 'blankr'], ['sim'], ['pause'], ['reread', 'weak'], ['oral', 'close']]
};
const ST = {
  panorama: { min: 15, t: () => 'Panorama della materia', why: 'È la prima volta su questo esame: prima di ricordare qualcosa serve capire di cosa parla la materia e come sono collegati gli argomenti.' },
  lesson: { min: 25, t: () => 'Spiegazione guidata dell\'argomento', why: 'Una spiegazione in ordine, dal semplice al complesso, ti dà la struttura su cui poi appoggi slide e dettagli.' },
  blank1: { min: 5, t: S => target('blank1', S).pre ? 'Pagina bianca: cosa sai già' : 'Pagina bianca sulla sessione precedente', why: 'Richiamare a memoria prima di rileggere consolida il ricordo più di qualsiasi rilettura.' },
  cards: { min: 5, t: () => 'Flashcard in scadenza', why: 'Ripassi solo le carte del giorno: le altre tornano quando stai per dimenticarle.' },
  preview: { min: 5, t: () => 'Anteprima e 3 domande', why: 'Sapere cosa cerchi rende la lettura attiva: leggi per rispondere.' },
  study: { min: 40, t: () => 'Studia slide e trascrizione', why: 'Le trascrizioni mostrano dove il professore insiste: lì escono le domande.' },
  explain: { min: 10, t: () => 'Chiudi e spiega', why: 'Spiegare senza guardare rivela subito cosa non hai capito davvero.' },
  pause: { min: 10, t: () => 'Pausa vera', why: 'Lontano dallo schermo: il cervello consolida anche mentre riposi.' },
  map: { min: 35, t: () => 'Schema: come e perché', why: 'Collegare meccanismi e cause crea ricordi più stabili di una lista di fatti.' },
  ownq: { min: 15, t: () => 'Rispondi alle tue 3 domande', why: 'Chiudi il cerchio con le domande che ti eri fatto all\'inizio.' },
  blank2: { min: 10, t: () => 'Richiamo libero di oggi', why: 'L\'ultimo richiamo della giornata: domani la pagina bianca riparte da qui.' },
  mkcards: { min: 10, t: () => 'Flashcard dai buchi', why: 'Le carte nascono da quello che non ricordavi: sono le più utili.' },
  oral: { min: 10, t: () => 'Domanda orale da 3 minuti', why: 'Allena a parlare come davanti al professore, con il tempo contato.' },
  close: { min: 2, t: () => 'Chiudi la sessione', why: 'Vedi cosa hai fatto e segni il giorno nel planner.' },
  blankw: { min: 10, t: () => 'Pagina bianca sulla settimana', why: 'Richiamo misto: mescolare gli argomenti allena a riconoscerli all\'esame.' },
  quiz: { min: 50, t: () => 'Domande miste a materiale chiuso', why: 'Il recupero misto è la forma di ripasso più efficace.' },
  reread: { min: 30, t: () => 'Rileggi solo i buchi', why: 'Rileggere tutto dà un falso senso di sicurezza: rileggi solo quello che mancava.' },
  weak: { min: 15, t: () => 'Aggiorna i punti deboli', why: 'Togli quello che ora sai, aggiungi quello che ancora sfugge.' },
  blankr: { min: 10, t: () => 'Pagina bianca sui punti deboli', why: 'Parti da quello che rischia di più all\'esame.' },
  sim: { min: 50, t: () => 'Simulazione d\'esame', why: 'Domande nel formato dell\'esame, a tempo, senza materiale.' }
};
const isIntro = S => S.tipo === 'u' && S.first;
const plan = S => isIntro(S) ? PLANS.intro : PLANS[S.tipo] || PLANS.u;
const allSteps = S => plan(S).flat();
const phaseOf = (S, id) => plan(S).findIndex(a => a.includes(id));

/* ---------- Claude e materiali ---------- */
const sample = () => L.haIA();
function ctxText(ex, units, extra) {
  const e = E[ex];
  return `Sei un tutor per uno studente di ${window.nsCorso()} (Italia).\nEsame: ${e.n}. Formato d'esame: ${e.fmt}\n` +
    (units.length ? `Argomento: ${units.map(u => e.u[u][0]).join('; ')}\nFonti del corso: ${units.map(u => e.u[u][1]).join('; ')}\n` : '') + (extra || '') +
    // PLAN-11, punto 5: «più passaggi ed esempi» scelto dalla persona; all'IA non arriva mai da dove parte
    (((PI.st.daDove || {})[e.padre || ex] || {}).passi ? 'Spiega con più passaggi intermedi ed esempi concreti; non togliere argomenti e non abbassare il livello richiesto.\n' : '');
}
const pasCache = {};
async function ground(ex, units, q2) {
  if (!L.hasC(ex)) return [];
  const q = units.map(u => E[ex].u[u][0] + ' ' + E[ex].u[u][1]).join(' ') + ' ' + (q2 || '');
  const key = ex + '|' + q;
  if (!pasCache[key]) pasCache[key] = L.searchIn([ex], q, 8).catch(e => { delete pasCache[key]; throw e; });
  return pasCache[key];
}
async function groundText(ex, units, q2) {
  try { const hs = await ground(ex, units, q2); return hs.length ? L.passages(hs).slice(0, 12000) : ''; } catch (e) { return ''; }
}
const refBlock = p => p ? `\nPassaggi dai materiali del corso (riferimento):\n${p}\n` : '\nNon ci sono passaggi del corso disponibili: usa le conoscenze standard sull\'argomento a livello magistrale.\n';
const ask = (p, o) => L.askJson(p, o || { cache: false });
const arr = a => Array.isArray(a) ? a.map(x => typeof x === 'string' ? x : x && typeof x === 'object' ? Object.values(x).join(' — ') : String(x)).filter(Boolean) : [];
const li = (a, empty) => a.length ? `<ul>${a.map(x => `<li>${H(x)}</li>`).join('')}</ul>` : `<p class="mut small">${H(empty || 'Niente da segnalare.')}</p>`;

/* ---------- interfaccia ---------- */
let tab = 0, tabManual = 0, rv = { k: null, shown: false }, mini = null, root = null;
function mount() {
  const ses = $('sessione'); if (!ses || $('guida')) return;
  const sec = document.createElement('section');
  sec.className = 'band'; sec.id = 'guida';
  sec.innerHTML = `<div class="wrap">
    <div class="gh"><div><h2>Guida della sessione</h2><p class="mut" id="gdSub"></p></div><div class="gprog" aria-hidden="true"><i id="gdBar"></i></div></div>
    <div class="gctx" id="gdCtx"></div>
    <div class="gtabs" id="gdTabs" role="tablist" aria-label="Fasi della sessione"></div>
    <div id="gdSteps" class="gsteps"></div>
  </div>`;
  ses.after(sec);
  root = sec;
  sec.addEventListener('click', onClick);
  sec.addEventListener('input', onInput);
  sec.addEventListener('change', onChange);
  $('tmSteps').addEventListener('click', e => { const b = e.target.closest('[data-goto]'); if (b) goto(b.dataset.goto); });
}
function render() {
  if (!root) return;
  const S = rec(), P = plan(S), ids = P.flat(), nd = ids.filter(i => S.done[i]).length;
  $('gdBar').style.width = Math.round(100 * nd / ids.length) + '%';
  const tipoL = isIntro(S) ? 'Prima sessione della materia: spiegazione e panoramica' : { u: 'Nuovo argomento', set: 'Ripasso settimanale', rip: 'Ripasso finale e simulazione' }[S.tipo];
  $('gdSub').textContent = `${tipoL} · ${nd} di ${ids.length} passi fatti. Il timer qui sopra scandisce le fasi; i passi puoi farli anche senza timer.`;
  renderCtx(S);
  $('gdTabs').innerHTML = P.map((a, k) => { const d = a.filter(i => S.done[i]).length; return `<button type="button" role="tab" class="gtab${k === tab ? ' on' : ''}${d === a.length ? ' ok' : ''}" aria-selected="${k === tab}" data-tab="${k}">${PH[k]} <small>${d}/${a.length}</small></button>`; }).join('');
  $('gdSteps').innerHTML = P[tab].map(id => stepHtml(id, S)).join('');
  touchTimer();
}
function renderCtx(S) {
  // negli esami divisi in moduli la sessione si fa sul modulo (PORDER: come nel planner)
  const exOpts = sel => (PI.PORDER || ORDER).concat(E[sel] && !(PI.PORDER || ORDER).includes(sel) ? [sel] : []).map(k => `<option value="${k}"${k === sel ? ' selected' : ''}>${H(E[k].k)}</option>`).join('');
  const uOpts = (ex, sel) => E[ex].u.map((x, i) => `<option value="${i}"${i === sel ? ' selected' : ''}>${i + 1}. ${H(x[0].length > 70 ? x[0].slice(0, 68) + '…' : x[0])}</option>`).join('');
  const pc = planCtx();
  $('gdCtx').innerHTML = `<div class="gc"><label>Tipo di sessione<select data-ctx="tipo"><option value="u"${S.tipo === 'u' ? ' selected' : ''}>Nuovo argomento</option><option value="set"${S.tipo === 'set' ? ' selected' : ''}>Ripasso settimanale</option><option value="rip"${S.tipo === 'rip' ? ' selected' : ''}>Ripasso finale e simulazione</option></select></label></div>
    <div class="gc"><label>Esame<select data-ctx="ex">${exOpts(S.ex)}</select></label></div>
    <div class="gc wide"><label>Argomento di oggi<select data-ctx="u">${uOpts(S.ex, S.u)}</select></label></div>
    ${S.tipo === 'u' ? `<div class="gc full"><label class="chk"><input type="checkbox" data-ctx="first"${S.first ? ' checked' : ''}> Prima sessione di questa materia: niente pagina bianca, si parte da panoramica e spiegazione</label></div>` : ''}
    ${S.tipo === 'u' && !S.first ? `<div class="gc wide"><label>Pagina bianca iniziale su<select data-ctx="prev"><option value="">Nessuno: scrivo cosa so già di oggi</option>${ORDER.map(k => `<optgroup label="${H(E[k].k)}">${E[k].u.map((x, i) => `<option value="${k}:${i}"${S.pex === k && S.pu === i ? ' selected' : ''}>${i + 1}. ${H(x[0].length > 60 ? x[0].slice(0, 58) + '…' : x[0])}</option>`).join('')}</optgroup>`).join('')}</select></label></div>` : ''}
    <p class="small mut gnote">${pc.plan ? 'Proposto dal planner per oggi. Puoi cambiarlo.' : 'Oggi non c\'è studio nel piano: scegli tu esame e argomento.'}</p>`;
}
const isOpen = (id, S) => !S.done[id] || (root && root.dataset['o' + id] === '1');
function stepHtml(id, S) {
  const d = ST[id], done = !!S.done[id], open = isOpen(id, S);
  return `<article class="gs${done ? ' done' : ''}" id="gs-${id}">
    <header><button type="button" class="gck" data-act="done" data-id="${id}" aria-pressed="${done}" aria-label="${done ? 'Segna come da fare' : 'Segna come fatto'}">${done ? '✓' : ''}</button>
    <div class="gt"><h3>${H(d.t(S))}</h3><p class="small mut">${H(d.why)}</p></div><span class="gmin">${d.min}'</span>
    ${done ? `<button type="button" class="btn sm" data-act="reopen" data-id="${id}">${open ? 'Chiudi' : 'Riapri'}</button>` : ''}</header>
    ${open ? `<div class="gb">${body(id, S)}</div>` : ''}
    <p class="msg" id="gm-${id}" aria-live="polite"></p></article>`;
}
const ta = (S, f, ph, h) => `<textarea data-f="${f}" placeholder="${H(ph || '')}" style="min-height:${h || 140}px" aria-label="${H(ph || 'Testo')}">${H(S.t[f] || '')}</textarea>`;
const mic = f => `<button type="button" class="btn" data-act="mic" data-f="${f}">Detta</button>`;
const tmrB = (sec, lbl) => `<button type="button" class="btn" data-act="tmr" data-sec="${sec}">${lbl || 'Avvia ' + Math.floor(sec / 60) + ':00'}</button>`;

function fbBlank(fb) {
  if (!fb) return '';
  const c = Math.max(0, Math.min(100, Number(fb.copertura) || 0));
  return `<div class="gfb"><div class="gcov"><b>${c}%</b><span>dei punti chiave ricordati</span><i style="--w:${c}%"></i></div>
    <div class="g3"><div><h4>Ricordato</h4>${li(arr(fb.ricordato))}</div><div><h4>Mancava</h4>${li(arr(fb.mancante))}</div><div><h4>Da correggere</h4>${li(arr(fb.errori))}</div></div>
    ${fb.consiglio ? `<p><b>Da ripassare per primo:</b> ${H(fb.consiglio)}</p>` : ''}
    <div class="row"><button type="button" class="btn" data-act="gap2weak" data-k="${H(fb._k)}">Aggiungi le mancanze all'archivio errori</button></div></div>`;
}
function blankBody(kind, S, f) {
  const T = target(kind, S);
  const lead = kind === 'blank1' && T.pre ? `Prima di studiare, scrivi tutto quello che sai già su <b>${H(T.label)}</b>. Anche poco va bene: serve a preparare la mente.`
    : kind === 'blankr' ? `Senza guardare nulla, scrivi tutto quello che sai su ${T.weak && T.weak.length ? 'questi punti deboli:' : '<b>' + H(T.label) + '</b>.'}${T.weak && T.weak.length ? li(T.weak) : ''}`
    : `Chiudi tutto. Per 5 minuti scrivi (o detta) tutto quello che ricordi di <b>${H(T.label)}</b>: concetti, meccanismi, esempi, nomi. Poi l'IA lo confronta con il materiale del corso.`;
  return `<p>${lead}</p>${ta(S, f, 'Scrivi qui, senza guardare…', 170)}
    <div class="row">${tmrB(kind === 'blank1' || kind === 'blankr' ? 300 : 600)}${mic(f)}<button type="button" class="btn pri" data-act="cmp" data-k="${kind}" data-f="${f}">Confronta con il materiale</button>${window.MANOUI ? `<button type="button" class="btn" data-bmano="${kind}">Rispondi a mano</button>` : ''}</div>${fbBlank(S.fb[f])}`;
}
function body(id, S) {
  const ex = S.ex, ut = unitT(ex, S.u);
  switch (id) {
    case 'panorama': return panoBody(S);
    case 'lesson': return lessonBody(S);
    case 'blank1': return blankBody('blank1', S, 'bp1');
    case 'blank2': return blankBody('blank2', S, 'bp2');
    case 'blankw': return blankBody('blankw', S, 'bpw');
    case 'blankr': return blankBody('blankr', S, 'bpr');
    case 'cards': return cardsBody(S);
    case 'preview': return `<p>Oggi: <b>${H(ut)}</b></p><p class="small mut">Fonti: ${H(E[ex].u[S.u][1])}</p>
      <div id="gdFiles" class="gfiles">${L.hasC(ex) ? '<button type="button" class="btn" data-act="files">Dove se ne parla nei materiali</button>' : ''}</div>
      <p>Scorri i titoli delle slide e scrivi 3 domande a cui vuoi rispondere entro fine sessione.</p>
      ${[0, 1, 2].map(i => `<input data-f="q${i}" value="${H(S.t['q' + i] || '')}" placeholder="Domanda ${i + 1}" aria-label="Domanda ${i + 1}">`).join('')}
      <div class="row"><button type="button" class="btn" data-act="sugq">Suggeriscimi le domande</button></div>`;
    case 'study': return `<ol class="gl"><li>Apri le slide di oggi insieme alla sbobina o alla trascrizione.</li><li>Ogni volta che il professore insiste, ripete o dice «questo è importante», annotalo qui sotto.</li><li>Alla fine di ogni sezione passa a <b>Chiudi e spiega</b>.</li></ol>
      ${L.hasC(ex) ? `<div class="row"><button type="button" class="btn" data-act="pas">Mostra i passaggi del corso su questo argomento</button><button type="button" class="btn" data-act="corso">Cerca nei Materiali</button></div><div id="gdPas"></div>` : ''}
      <div class="gfav">${favHtml(S)}</div>
      <label class="small mut">Dove il professore insiste</label>${ta(S, 'ins', 'Es. «chiede sempre di confrontare due concetti simili»', 100)}`;
    case 'explain': return `<p>Chiudi il materiale. Scegli la sezione appena studiata e spiegala con parole tue, come a un compagno. Puoi farlo per ogni sezione.</p>
      <input data-f="exS" value="${H(S.t.exS || '')}" placeholder="Sezione (es. il titolo della slide)" aria-label="Sezione">
      ${ta(S, 'exT', 'La tua spiegazione…', 140)}
      <div class="row">${mic('exT')}<button type="button" class="btn pri" data-act="expl">Controlla la spiegazione</button></div>
      ${S.expl.length ? `<div class="gex">${S.expl.slice().reverse().map(x => `<details${x === S.expl[S.expl.length - 1] ? ' open' : ''}><summary><b>${H(x.s)}</b> · ${H(x.v || '')}</summary>${x.fb ? `<div class="g3"><div><h4>Giusto</h4>${li(arr(x.fb.giusto))}</div><div><h4>Mancava</h4>${li(arr(x.fb.mancante))}</div><div><h4>Da correggere</h4>${li(arr(x.fb.errori))}</div></div>` : ''}</details>`).join('')}</div>` : ''}`;
    case 'pause': return `<div class="gpause"><b>Alzati.</b> Bevi un bicchiere d'acqua, cammina, guarda lontano. Niente telefono né social: la pausa serve a consolidare, non a riempire la testa di altro.</div><div class="row">${tmrB(600, 'Avvia 10:00')}</div>`;
    case 'map': { const SL = window.SCHEMILEGA, dis = SL ? SL.mini(S.t.sk) : '', scritte = ['mC', 'mP', 'mL'].some(k => (S.t[k] || '').trim()); return `<p>Senza guardare, costruisci lo schema dell'argomento. Poi confronta con le slide e completa con un altro colore.</p>
      ${SL ? `${dis}<div class="row"><button type="button" class="btn pri" data-act="disegna">${dis ? 'Continua a disegnare' : 'Disegna lo schema'}</button></div>` : ''}
      <details class="gcas"${scritte || !SL ? ' open' : ''}><summary>Preferisco scrivere nelle caselle</summary>
      <label class="small mut">Come: i passaggi del meccanismo, in ordine</label>${ta(S, 'mC', 'A → B → C…', 110)}
      <label class="small mut">Perché: cause, funzione, conseguenze</label>${ta(S, 'mP', 'Succede perché… serve a…', 100)}
      <label class="small mut">Collegamenti con altri argomenti ed esami</label>${ta(S, 'mL', 'Es. lega con un altro argomento o con un altro esame…', 80)}
      </details>
      <div class="row"><button type="button" class="btn" data-act="map">Cosa manca nello schema?</button></div>
      ${S.fb.map ? `<div class="gfb g3"><div><h4>Ben fatto</h4>${li(arr(S.fb.map.buono))}</div><div><h4>Manca</h4>${li(arr(S.fb.map.manca))}</div><div><h4>Da correggere</h4>${li(arr(S.fb.map.errori))}</div></div>${arr(S.fb.map.collegamenti).length ? `<h4>Collegamenti che potresti aggiungere</h4>${li(arr(S.fb.map.collegamenti))}` : ''}` : ''}`; }
    case 'ownq': {
      const qs = [0, 1, 2].map(i => (S.t['q' + i] || '').trim());
      if (!qs.some(Boolean)) return `<p class="mut">Non hai scritto domande nell'anteprima. Tornaci (Inizio → Anteprima) oppure fatti suggerire le domande.</p><div class="row"><button type="button" class="btn" data-act="sugq">Suggeriscimi le domande</button></div>`;
      const fb = S.fb.ownq && Array.isArray(S.fb.ownq.r) ? S.fb.ownq.r : [];
      return qs.map((q, i) => q ? `<div class="gq"><b>${H(q)}</b>${ta(S, 'a' + i, 'Rispondi a memoria…', 80)}${fb[i] ? `<div class="gfb small"><span class="gv ${fb[i].esito === 'giusta' ? 'ok' : fb[i].esito === 'parziale' ? 'mid' : 'no'}">${H(fb[i].esito || '')}</span> ${H(fb[i].commento || '')}${fb[i].risposta ? `<p class="mut">${H(fb[i].risposta)}</p>` : ''}</div>` : ''}</div>` : '').join('') +
        `<div class="row"><button type="button" class="btn pri" data-act="ownq">Controlla le risposte</button></div>`;
    }
    case 'mkcards': {
      const pr = S.props;
      return `<p>L'IA propone carte in inglese partendo da quello che <b>non</b> ricordavi oggi (pagina bianca, spiegazioni, domande). Modificale, togli quelle inutili e aggiungi le altre.</p>
        <div class="row"><button type="button" class="btn pri" data-act="props">Proponi le flashcard</button></div>
        ${pr.length ? `<ul class="gcards">${pr.map((c, i) => `<li class="${c.on ? '' : 'off'}"><input type="checkbox" data-pon="${i}" ${c.on ? 'checked' : ''} aria-label="Includi"><div><input data-pq="${i}" value="${H(c.q)}" aria-label="Domanda"><textarea data-pa="${i}" aria-label="Risposta">${H(c.a)}</textarea></div></li>`).join('')}</ul>
        <div class="row"><button type="button" class="btn pri" data-act="addprops">Aggiungi le carte selezionate</button></div>` : ''}
        <p class="small mut">Carte create oggi: ${S.n.cards || 0}. Le rivedi da domani nella sezione Flashcard.</p>`;
    }
    case 'oral': return `${S.oral && S.oral.q ? `<div class="fc">${H(S.oral.q)}</div>` : '<p>Una domanda come all\'esame. Rispondi per 3 minuti, a voce o scrivendo, senza guardare.</p>'}
      <div class="row"><button type="button" class="btn${S.oral && S.oral.q ? '' : ' pri'}" data-act="oq">${S.oral && S.oral.q ? 'Un\'altra domanda' : 'Fammi una domanda'}</button>${S.oral && S.oral.q ? tmrB(180) + mic('oa') : ''}</div>
      ${S.oral && S.oral.q ? ta(S, 'oa', 'La tua risposta…', 140) + '<div class="row"><button type="button" class="btn pri" data-act="oe">Valuta la risposta</button></div>' : ''}
      ${S.fb.oral ? `<div class="gfb"><div class="vote">${H(S.fb.oral.voto)}/30</div><p>${H(S.fb.oral.giudizio || '')}</p><div class="g3"><div><h4>Mancava</h4>${li(arr(S.fb.oral.mancava))}</div><div><h4>Imprecisioni</h4>${li(arr(S.fb.oral.imprecisioni))}</div><div><h4>Risposta modello</h4><p class="small">${H(S.fb.oral.risposta_modello || '')}</p></div></div>
        <div class="row"><button type="button" class="btn" data-act="gap2weak" data-k="oral">Aggiungi le mancanze all'archivio errori</button><button type="button" class="btn" data-act="oc">Salva come flashcard</button></div><p class="small mut">Voto indicativo.</p></div>` : ''}`;
    case 'quiz': case 'sim': {
      const n = id === 'sim' ? 6 : 6, qz = S.quiz, fb = S.fb.quiz && Array.isArray(S.fb.quiz.r) ? S.fb.quiz.r : [];
      return `<p>${id === 'sim' ? 'Simulazione nel formato dell\'esame. Avvia il timer, rispondi a tutto senza materiale, poi fai correggere.' : 'Domande miste su tutti gli argomenti della settimana. Materiale chiuso.'}</p>
        <div class="row"><button type="button" class="btn${qz.length ? '' : ' pri'}" data-act="qgen" data-n="${n}" data-m="${id}">${qz.length ? 'Nuove domande' : 'Genera ' + n + ' domande'}</button>${qz.length ? tmrB(id === 'sim' ? 1800 : 1500, id === 'sim' ? 'Avvia 30:00' : 'Avvia 25:00') : ''}</div>
        ${qz.map((q, i) => `<div class="gq"><b>${i + 1}. ${H(q.q)}</b>${ta(S, 'z' + i, 'Risposta…', 80)}${fb[i] ? `<div class="gfb small"><span class="gv ${Number(fb[i].punti) >= 7 ? 'ok' : Number(fb[i].punti) >= 4 ? 'mid' : 'no'}">${H(fb[i].punti)}/10</span> ${H(fb[i].commento || '')}${arr(fb[i].mancava).length ? `<p class="mut">Mancava: ${H(arr(fb[i].mancava).join('; '))}</p>` : ''}</div>` : ''}</div>`).join('')}
        ${qz.length ? `<div class="row"><button type="button" class="btn pri" data-act="qchk">Correggi tutto</button>${fb.length ? '<button type="button" class="btn" data-act="gap2weak" data-k="quiz">Aggiungi le mancanze all\'archivio errori</button>' : ''}</div>` : ''}
        ${S.fb.quiz && S.fb.quiz.sintesi ? `<p><b>In sintesi:</b> ${H(S.fb.quiz.sintesi)}</p>` : ''}`;
    }
    case 'reread': {
      const g = gapsOf(S);
      if (!g.length) return `<p class="mut">Qui compaiono i concetti che ti mancavano nelle pagine bianche, nelle domande e nelle spiegazioni di oggi. Per ora non ce ne sono: fai prima quei passi.</p>`;
      return `<p>Rileggi <b>solo</b> questi punti. Per ognuno puoi aprire i passaggi del corso che ne parlano.</p><ul class="ggaps">${g.map((x, i) => `<li class="${S.gaps[x] ? 'ok' : ''}"><input type="checkbox" data-gap="${i}" ${S.gaps[x] ? 'checked' : ''} aria-label="Ripassato"><div><span>${H(x)}</span>${L.hasC(S.ex) ? `<button type="button" class="lnk" data-act="gapsrc" data-i="${i}">dove ne parla il corso</button>` : ''}<div id="gg-${i}"></div></div></li>`).join('')}</ul>`;
    }
    case 'weak': {
      const w = Object.entries(PI.weak() || {}).filter(([, x]) => x.ex === S.ex).sort((a, b) => (a[1].done - b[1].done));
      return `<p>Spunta i punti che ora sai spiegare. Aggiungi quelli nuovi.</p>${w.length ? `<ul class="ggaps">${w.map(([k, x]) => `<li class="${x.done ? 'ok' : ''}"><input type="checkbox" data-wk="${H(k)}" ${x.done ? 'checked' : ''} aria-label="Risolto"><div><span>${H(x.t)}</span></div></li>`).join('')}</ul>` : '<p class="mut">Nessun punto debole per questo esame.</p>'}
        <div class="row"><input data-f="wnew" value="${H(S.t.wnew || '')}" placeholder="Nuovo punto debole" aria-label="Nuovo punto debole" style="flex:1"><button type="button" class="btn" data-act="wadd">Aggiungi</button></div>`;
    }
    case 'close': return closeBody(S);
  }
  return '';
}
function panoBody(S) {
  const e = E[S.ex], r = S.fb.pano;
  const units = `<ol class="gl small">${e.u.map((x, i) => `<li${i === S.u ? ' class="gok"' : ''}>${H(x[0])}${i === S.u ? ' <b>← oggi</b>' : ''}</li>`).join('')}</ol>`;
  return `<p>Oggi inizi <b>${H(e.n)}</b>. Non devi ricordare niente: guarda come è fatto il corso e fatti spiegare di cosa parla.</p>
    <p class="small mut">Formato d'esame: ${H(e.fmt || '')}</p>
    <details${r ? '' : ' open'}><summary><b>Gli argomenti del corso (${e.u.length})</b></summary>${units}</details>
    <div class="row"><button type="button" class="btn${r ? '' : ' pri'}" data-act="pano">${r ? 'Rifai la panoramica' : 'Spiegami la materia'}</button></div>
    ${r ? `<div class="gfb">${r.cos_e ? `<p>${H(r.cos_e)}</p>` : ''}${r.perche ? `<p><b>Perché conta:</b> ${H(r.perche)}</p>` : ''}
      ${Array.isArray(r.blocchi) && r.blocchi.length ? `<h4>Come si organizza</h4>${r.blocchi.map(b => `<details open><summary><b>${H(b && b.titolo)}</b></summary><p class="small">${H(b && b.idea)}</p></details>`).join('')}` : ''}
      ${Array.isArray(r.concetti) && r.concetti.length ? `<h4>Parole chiave da conoscere</h4><ul>${r.concetti.map(c => `<li><b>${H(c && c.termine)}</b>: ${H(c && c.def)}</li>`).join('')}</ul>` : ''}
      ${r.esame ? `<p><b>Come si prepara l'esame:</b> ${H(r.esame)}</p>` : ''}</div>` : ''}`;
}
function lessonBody(S) {
  const r = S.fb.lesson, ut = unitT(S.ex, S.u);
  return `<p>L'IA ti spiega <b>${H(ut)}</b> passo per passo, partendo dalle basi e usando i materiali del corso quando ci sono. Leggi con calma; dopo ogni parte rispondi alla domanda di controllo (puoi guardare la risposta).</p>
    <div class="row"><button type="button" class="btn${r ? '' : ' pri'}" data-act="lesson">${r ? 'Rispiega in un altro modo' : 'Spiegami l\'argomento'}</button></div>
    ${r ? `<div class="gfb">${r.intro ? `<p>${H(r.intro)}</p>` : ''}
      ${(Array.isArray(r.sezioni) ? r.sezioni : []).map((x, i) => `<section class="gless"><h4>${i + 1}. ${H(x && x.titolo)}</h4><p>${H(x && x.spiegazione)}</p>${x && x.esempio ? `<p class="small"><b>Esempio:</b> ${H(x.esempio)}</p>` : ''}${x && x.domanda ? `<details><summary class="small"><b>Controllo:</b> ${H(x.domanda)}</summary><p class="small mut">${H(x.risposta || '')}</p></details>` : ''}</section>`).join('')}
      ${Array.isArray(r.parole) && r.parole.length ? `<h4>Termini nuovi</h4><ul>${r.parole.map(c => `<li><b>${H(c && c.termine)}</b>: ${H(c && c.def)}</li>`).join('')}</ul>` : ''}
      ${r.dopo ? `<p><b>Nelle slide cerca soprattutto:</b> ${H(r.dopo)}</p>` : ''}</div>` : ''}
    <label class="small mut">Dubbi da chiarire (puoi chiederli nella chat di studio)</label>${ta(S, 'ldub', 'Cosa non ti è chiaro…', 70)}`;
}
function cardsBody(S) {
  const list = PI.due();
  if (!list.length) return `<p>Nessuna carta in scadenza oggi.${S.n.rev ? ' Ne hai ripassate ' + S.n.rev + '.' : ''}</p>`;
  if (!rv.k || !list.some(x => x[0] === rv.k)) { rv.k = list[0][0]; rv.shown = false; }
  const c = list.find(x => x[0] === rv.k)[1], tag = E[c.ex] ? E[c.ex].k : (L.coName ? L.coName(c.ex) : '');
  return `<p class="small mut">${list.length} ${list.length === 1 ? 'carta' : 'carte'} da ripassare${S.n.rev ? ' · già fatte oggi: ' + S.n.rev : ''}</p>
    <div class="fc" data-ponte><span class="tg">${H(tag)}</span>${H(c.q)}${rv.shown ? `<div class="a">${H(c.a)}</div>` : ''}</div>
    <div class="row">${rv.shown ? '<button type="button" class="btn" data-act="rvno">Non la sapevo</button><button type="button" class="btn pri" data-act="rvyes">La sapevo</button>' : '<button type="button" class="btn pri" data-act="rvshow">Mostra la risposta</button>'}</div>`;
}
function closeBody(S) {
  const ids = allSteps(S), nd = ids.filter(i => S.done[i]).length;
  const c1 = S.fb.bp1 && Number(S.fb.bp1.copertura), c2 = S.fb.bp2 && Number(S.fb.bp2.copertura);
  const ds = PI.dayStatus(), inPlan = !!(PI.P && PI.P.days[PI.today()]);
  return `<div class="gsum"><div><b>${nd}/${ids.length}</b><span>passi fatti</span></div>
    ${isFinite(c1) && S.fb.bp1 ? `<div><b>${c1}%</b><span>richiamo iniziale</span></div>` : ''}${isFinite(c2) && S.fb.bp2 ? `<div><b>${c2}%</b><span>richiamo finale</span></div>` : ''}
    <div><b>${S.n.rev || 0}</b><span>carte ripassate</span></div><div><b>${S.n.cards || 0}</b><span>carte nuove</span></div><div><b>${S.n.weak || 0}</b><span>punti deboli segnati</span></div></div>
    ${S.tipo === 'u' ? `<p>Domani la pagina bianca iniziale partirà da <b>${H(unitT(S.ex, S.u))}</b>.</p>` : ''}
    <div class="row">${inPlan ? `<button type="button" class="btn pri" data-act="mark"${ds === 'ok' ? ' disabled' : ''}>${ds === 'ok' ? 'Giorno già segnato come fatto ✓' : 'Segna il giorno come fatto'}</button>` : '<span class="small mut">Oggi non c\'è studio nel piano: niente da segnare nel calendario.</span>'}</div>`;
}
function gapsOf(S) {
  const g = [];
  for (const k of ['bp1', 'bp2', 'bpw', 'bpr']) if (S.fb[k]) g.push(...arr(S.fb[k].mancante), ...arr(S.fb[k].errori));
  for (const x of S.expl) if (x.fb) g.push(...arr(x.fb.mancante));
  if (S.fb.quiz && Array.isArray(S.fb.quiz.r)) for (const r of S.fb.quiz.r) g.push(...arr(r && r.mancava));
  if (S.fb.oral) g.push(...arr(S.fb.oral.mancava));
  return [...new Set(g.map(x => x.trim()).filter(Boolean))].slice(0, 30);
}

function favHtml(S) {
  if (typeof desk === 'undefined' || !desk || !desk.fs || !fsOk) return `<p class="small mut">Nell'app installata sul computer qui trovi i tuoi file preferiti dell'esame, da aprire con un clic (sezione «File e appunti sul computer» più sotto).</p>`;
  const pins = (cfg().pin[S.ex] || []).filter(Boolean);
  return `<h4>I tuoi file per ${H(E[S.ex].k)}</h4>${pins.length ? `<ul class="fsl">${pins.map(p => `<li><span class="fk">${H(kind(base(p)))}</span><button type="button" class="lnk fn" data-gop="${H(p)}">${H(base(p))}</button></li>`).join('')}</ul>` : '<p class="small mut">Nessun preferito: segnali con ☆ nella sezione dei file qui sotto.</p>'}
    <div class="row"><button type="button" class="btn sm" data-act="gofs">Apri la cartella dell'esame</button></div>`;
}

/* ---------- aggiornamenti mirati ---------- */
function reStep(id) { const el = $('gs-' + id), S = rec(); if (el) el.outerHTML = stepHtml(id, S); if (id !== 'close') { const c = $('gs-close'); if (c) c.outerHTML = stepHtml('close', S); } refreshHead(S); }
function refreshHead(S) {
  const P = plan(S), ids = P.flat(), nd = ids.filter(i => S.done[i]).length;
  $('gdBar').style.width = Math.round(100 * nd / ids.length) + '%';
  $('gdTabs').querySelectorAll('[data-tab]').forEach(b => { const a = P[+b.dataset.tab], d = a.filter(i => S.done[i]).length; b.classList.toggle('ok', d === a.length); b.querySelector('small').textContent = d + '/' + a.length; });
  const sub = $('gdSub').textContent.replace(/\d+ di \d+ passi fatti/, `${nd} di ${ids.length} passi fatti`); $('gdSub').textContent = sub;
  touchTimer();
}
function touchTimer() { const el = $('tmSteps'); if (!el || !root) return; const t = PI.tm, h = stepsHtml(t ? t.i : 0, !!t); if (el.dataset.h !== h) { el.innerHTML = h; el.dataset.h = h; } }
const autoDone = (S, id) => { S.done[id] = true; if (root) root.dataset['o' + id] = '1'; };
const msg = (id, t) => { const m = $('gm-' + id); if (m) m.textContent = t || ''; };
function setDone(id, v) { const S = rec(); S.done[id] = v; persist(); reStep(id); }
function goto(id) {
  const S = rec(), k = phaseOf(S, id); if (k < 0) return;
  if (k !== tab) { tab = k; tabManual = Date.now(); render(); }
  const el = $('gs-' + id); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function run(btn, id, fn) {
  if (!sample()) { msg(id, 'Nessuna IA collegata: la colleghi da Impostazioni › IA. Ci sono strade gratuite: Gemini con un account Google, oppure Ollama sul tuo computer.'); return; }
  btn.disabled = true; const old = btn.textContent; btn.textContent = 'L\'IA sta pensando…'; msg(id, '');
  Promise.resolve().then(fn).catch(e => { console.warn(e); msg(id, e && e.msg ? e.msg : e && e.code === 'invalid_json' ? 'Risposta non valida: riprova.' : 'Non è riuscito: riprova tra poco.'); })
    .finally(() => { btn.disabled = false; btn.textContent = old; });
}
const stepOfEl = el => { const a = el.closest('.gs'); return a ? a.id.slice(3) : ''; };

/* ---------- eventi ---------- */
function onInput(e) {
  const t = e.target, S = rec();
  if (t.dataset.f) { S.t[t.dataset.f] = t.value.slice(0, MAXT); persist(); return; }
  if (t.dataset.pq != null && S.props[+t.dataset.pq]) { S.props[+t.dataset.pq].q = t.value.slice(0, 1000); persist(); return; }
  if (t.dataset.pa != null && S.props[+t.dataset.pa]) { S.props[+t.dataset.pa].a = t.value.slice(0, 3000); persist(); }
}
function onChange(e) {
  const t = e.target, S = rec();
  if (t.dataset.ctx) {
    const v = t.value;
    if (t.dataset.ctx === 'first') { S.first = t.checked; tab = 0; persist(); render(); return; }
    if (t.dataset.ctx === 'tipo') { S.tipo = v; tab = 0; }
    if (t.dataset.ctx === 'ex') { S.ex = v; S.u = 0; S.first = firstOf(v, PI.today()); delete S.fb.pano; delete S.fb.lesson; const p = prevOf(v, 0); S.pex = p ? p.ex : ''; S.pu = p ? p.u : -1; S.quiz = []; delete S.fb.quiz; }
    if (t.dataset.ctx === 'u') { S.u = +v; delete S.fb.lesson; const p = prevOf(S.ex, S.u); S.pex = p ? p.ex : ''; S.pu = p ? p.u : -1; }
    if (t.dataset.ctx === 'prev') { if (!v) { S.pex = ''; S.pu = -1; } else { const [a, b] = v.split(':'); S.pex = a; S.pu = +b; } delete S.fb.bp1; }
    persist(); render(); return;
  }
  if (t.dataset.pon != null && S.props[+t.dataset.pon]) { S.props[+t.dataset.pon].on = t.checked; t.closest('li').classList.toggle('off', !t.checked); persist(); return; }
  if (t.dataset.gap != null) { const g = gapsOf(S)[+t.dataset.gap]; if (g) { if (t.checked) S.gaps[g] = 1; else delete S.gaps[g]; t.closest('li').classList.toggle('ok', t.checked); persist(); } return; }
  if (t.dataset.wk) { PI.toggleWeak(t.dataset.wk); t.closest('li').classList.toggle('ok', t.checked); }
}
function onClick(e) {
  const b = e.target.closest('button'); if (!b || !root.contains(b)) return;
  if (b.dataset.tab != null) { tab = +b.dataset.tab; tabManual = Date.now(); render(); return; }
  if (b.dataset.gop && desk && desk.fs) { viewFile(b.dataset.gop); return; }
  const act = b.dataset.act; if (!act) return;
  const S = rec(), id = b.dataset.id || stepOfEl(b);
  const A = ACT[act]; if (A) A(b, S, id);
}
const ACT = {
  done: (b, S, id) => setDone(id, !S.done[id]),
  reopen: (b, S, id) => { root.dataset['o' + id] = root.dataset['o' + id] === '1' ? '' : '1'; reStep(id); },
  mic: (b, S, id) => {
    const f = b.dataset.f, el = root.querySelector(`[data-f="${f}"]`); if (!el) return;
    if (!PI.dictAvail()) { msg(id, 'Dettatura non disponibile qui: scrivi il testo.'); return; }
    PI.dictate(el, on => { b.textContent = on ? 'Ferma dettatura' : 'Detta'; }).catch(er => msg(id, er && er.code === 'not_granted' ? 'Microfono non autorizzato: scrivi il testo.' : 'Dettatura non disponibile ora.'));
  },
  tmr: (b, S, id) => {
    if (mini && mini.b === b) { clearInterval(mini.t); b.textContent = mini.lbl; mini = null; return; }
    if (mini) { clearInterval(mini.t); mini.b.textContent = mini.lbl; }
    const sec = +b.dataset.sec, end = Date.now() + sec * 1000, lbl = b.textContent;
    const upd = () => { const l = Math.max(0, Math.round((end - Date.now()) / 1000)); b.textContent = 'Stop ' + Math.floor(l / 60) + ':' + String(l % 60).padStart(2, '0'); if (!l) { clearInterval(mini.t); b.textContent = lbl; mini = null; PI.beep(); msg(id, 'Tempo scaduto.'); } };
    mini = { b, lbl, t: setInterval(upd, 1000) }; upd();
  },
  cmp: (b, S, id) => {
    const f = b.dataset.f, kind = b.dataset.k, txt = (S.t[f] || '').trim();
    if (txt.length < 15) { msg(id, 'Scrivi almeno qualche riga prima di confrontare.'); return; }
    const T = target(kind, S);
    run(b, id, async () => {
      const ref = await groundText(T.ex, T.units, T.weak ? T.weak.join(' ') : '');
      const r = await ask(ctxText(T.ex, T.units, T.weak ? `Punti deboli su cui lo studente si mette alla prova: ${T.weak.join('; ')}\n` : '') + refBlock(ref) +
        `\nLo studente ha scritto a memoria, senza guardare il materiale (pagina bianca)${T.pre ? ', PRIMA di studiare l\'argomento: valuta cosa sa già e cosa dovrà imparare' : ''}:\n"""\n${txt}\n"""\n\nConfronta il richiamo con i punti chiave dell'argomento. Rispondi in italiano, sii specifico e nomina i concetti (i termini tecnici restano in inglese). Rispondi solo con JSON: {"copertura": numero da 0 a 100, "ricordato": ["…"], "mancante": ["concetti importanti assenti, massimo 8"], "errori": ["affermazione sbagliata → correzione"], "consiglio": "una frase su cosa ripassare per primo"}`);
      r._k = f; S.fb[f] = r; autoDone(S, id); persist(); reStep(id);
      // padronanza: la copertura del richiamo è una prova sull'argomento della sessione (non la pagina bianca prima di studiarlo)
      { const uT = S.tipo === 'u' && E[S.ex] && E[S.ex].u[S.u] ? E[S.ex].u[S.u][2] : '', c = window.PADRONANZA && window.PADRONANZA.norm(r.copertura, 100);
        if (uT && c != null && !T.pre && PI.addProva) PI.addProva({ uid: uT, ex: S.ex, da: 'pagina bianca', ok: c }); }
    });
  },
  gap2weak: (b, S, id) => {
    const k = b.dataset.k; let list = [];
    if (k === 'oral') list = arr(S.fb.oral && S.fb.oral.mancava);
    else if (k === 'quiz') { const r = S.fb.quiz && S.fb.quiz.r || []; r.forEach(x => list.push(...arr(x && x.mancava))); }
    else list = arr(S.fb[k] && S.fb[k].mancante).concat(arr(S.fb[k] && S.fb[k].errori));
    list = [...new Set(list)].slice(0, 8);
    if (!list.length) { msg(id, 'Non c\'è niente da aggiungere.'); return; }
    const ex = k === 'bp1' && S.pex ? S.pex : S.ex;
    const da = k === 'oral' ? 'orale' : k === 'quiz' ? 'quiz' : 'pagina bianca', uT = S.tipo === 'u' && E[ex] && E[ex].u[S.u] ? E[ex].u[S.u][2] : '';
    list.forEach(t => PI.addWeak(t, ex, { da, uid: uT })); S.n.weak = (S.n.weak || 0) + list.length; persist();
    msg(id, list.length + (list.length === 1 ? ' errore aggiunto' : ' errori aggiunti') + ' all\'archivio degli errori.');
  },
  rvshow: (b, S, id) => { rv.shown = true; reStep(id); },
  rvyes: (b, S, id) => grade(true, S, id), rvno: (b, S, id) => grade(false, S, id),
  files: (b, S, id) => {
    b.disabled = true; msg(id, 'Cerco nei materiali…');
    ground(S.ex, [S.u]).then(hs => {
      const m = {}; hs.forEach(h => { const k = h.s; (m[k] = m[k] || []).push(h.p); });
      const box = $('gdFiles');
      if (box) box.innerHTML = Object.keys(m).length ? `<h4>Ne parla in</h4><ul class="small">${Object.entries(m).map(([s, p]) => `<li><b>${H(s)}</b>${p.filter(Boolean).length ? ' · ' + H([...new Set(p.filter(Boolean))].slice(0, 4).join(', ')) : ''}</li>`).join('')}</ul>` : '<p class="small mut">Nessun passaggio trovato per questo titolo: cerca a mano nei Materiali.</p>';
      msg(id, '');
    }).catch(() => { msg(id, 'Non riesco a leggere i materiali ora.'); b.disabled = false; });
  },
  pano: (b, S, id) => run(b, id, async () => {
    const e = E[S.ex];
    const r = await ask(ctxText(S.ex, []) + `\nArgomenti del corso, in ordine:\n${e.u.map((x, i) => `${i + 1}. ${x[0]}`).join('\n')}\n\nLo studente inizia oggi questa materia e non l'ha ancora studiata. Presentagliela come farebbe un buon docente alla prima lezione: di cosa parla, perché conta nel suo corso di studi, come si raggruppano gli argomenti (3-6 blocchi, citando i numeri degli argomenti), 6-10 parole chiave con una definizione semplice, e come conviene prepararsi per questo formato d'esame. Italiano chiaro, termini tecnici anche in inglese tra parentesi. Non inventare dettagli del corso che non conosci. Rispondi solo con JSON: {"cos_e": "3-4 frasi", "perche": "2 frasi", "blocchi": [{"titolo": "…", "idea": "2-3 frasi"}], "concetti": [{"termine": "…", "def": "una frase"}], "esame": "2-3 frasi"}`);
    if (!r || (!r.cos_e && !Array.isArray(r.blocchi))) throw { code: 'invalid_json' };
    S.fb.pano = r; autoDone(S, id); persist(); reStep(id);
  }),
  lesson: (b, S, id) => run(b, id, async () => {
    const ref = await groundText(S.ex, [S.u]), again = !!S.fb.lesson;
    const r = await ask(ctxText(S.ex, [S.u]) + refBlock(ref) + `\nLo studente NON ha ancora studiato questo argomento: è la sua prima sessione sulla materia. Spiegaglielo come un buon tutor, dal semplice al complesso, in 4-6 parti brevi. Ogni parte: un titolo, una spiegazione chiara (4-7 frasi), un esempio concreto se aiuta, e una domanda di controllo con la risposta. Poi i termini nuovi con definizione e cosa cercare nelle slide.${again ? ' Lo studente ha chiesto una spiegazione diversa dalla precedente: usa un altro taglio e altri esempi.' : ''} Italiano, termini tecnici anche in inglese tra parentesi. Basati sui passaggi del corso quando ci sono; non inventare numeri o nomi. Rispondi solo con JSON: {"intro": "2 frasi", "sezioni": [{"titolo": "…", "spiegazione": "…", "esempio": "…", "domanda": "…", "risposta": "…"}], "parole": [{"termine": "…", "def": "…"}], "dopo": "1-2 frasi"}`);
    if (!r || !Array.isArray(r.sezioni) || !r.sezioni.length) throw { code: 'invalid_json' };
    S.fb.lesson = r; autoDone(S, id); persist(); reStep(id);
  }),
  sugq: (b, S, id) => run(b, id, async () => {
    const ref = await groundText(S.ex, [S.u]);
    const r = await ask(ctxText(S.ex, [S.u]) + refBlock(ref) + `\nProponi 3 domande guida (in italiano) a cui lo studente dovrebbe saper rispondere dopo aver studiato l'argomento: una sul meccanismo, una sul perché, una di collegamento. Rispondi solo con JSON: {"domande": ["…", "…", "…"]}`);
    const d = arr(r.domande).slice(0, 3);
    d.forEach((q, i) => { if (!(S.t['q' + i] || '').trim()) S.t['q' + i] = q; else if (!(S.t['q' + (i + 1)] || '').trim() && i < 2) S.t['q' + (i + 1)] = q; });
    persist(); render(); msg(id, 'Domande inserite: modificale come vuoi.');
  }),
  pas: (b, S, id) => {
    b.disabled = true;
    ground(S.ex, [S.u]).then(hs => {
      const box = $('gdPas'); if (!box) return;
      box.innerHTML = hs.length ? hs.slice(0, 6).map((h, i) => `<details class="gpas"><summary><b>${i + 1}. ${H(h.s)}</b>${h.p ? ' · ' + H(h.p) : ''}<span class="small mut"> — ${H(h.t.slice(0, 110))}…</span></summary><p>${H(h.t)}</p></details>`).join('') : '<p class="small mut">Nessun passaggio trovato: prova a cercare a mano nei Materiali.</p>';
    }).catch(() => { msg(id, 'Non riesco a leggere i materiali ora.'); b.disabled = false; });
  },
  corso: (b, S) => { const q = unitT(S.ex, S.u); L.go('corso', () => { const ce = $('cEx'); if (ce && [...ce.options].some(o => o.value === S.ex)) ce.value = S.ex; $('cQ').value = q; $('cGo').click(); }); },
  expl: (b, S, id) => {
    const s = (S.t.exS || '').trim() || 'Sezione ' + (S.expl.length + 1), txt = (S.t.exT || '').trim();
    if (txt.length < 15) { msg(id, 'Scrivi o detta la spiegazione prima.'); return; }
    run(b, id, async () => {
      const ref = await groundText(S.ex, [S.u], s);
      const r = await ask(ctxText(S.ex, [S.u]) + refBlock(ref) + `\nSezione spiegata: ${s}\nSpiegazione dello studente, a materiale chiuso:\n"""\n${txt}\n"""\n\nValuta se la spiegazione è corretta e completa per QUESTA sezione. Rispondi in italiano, breve e specifico. Rispondi solo con JSON: {"esito": "chiara" | "parziale" | "da rivedere", "giusto": ["…"], "mancante": ["…"], "errori": ["affermazione → correzione"]}`);
      S.expl.push({ s: s.slice(0, 200), t: txt.slice(0, MAXT), fb: r, v: String(r.esito || '') });
      if (S.expl.length > 12) S.expl.shift();
      S.t.exS = ''; S.t.exT = ''; persist(); reStep(id);
      msg(id, 'Fatto. Quando finisci un\'altra sezione, ripeti; quando hai spiegato tutto, spunta il passo.');
    });
  },
  map: (b, S, id) => {
    const c = (S.t.mC || '').trim(), p = (S.t.mP || '').trim(), l = (S.t.mL || '').trim(), dis = window.SCHEMILEGA ? window.SCHEMILEGA.testo(S.t.sk).slice(0, 8000) : '';
    if ((c + p + dis).length < 20) { msg(id, 'Disegna lo schema, o scrivi almeno il come o il perché.'); return; }
    run(b, id, async () => {
      const ref = await groundText(S.ex, [S.u]);
      const others = ORDER.filter(k => k !== S.ex).map(k => E[k].n).join(', ');
      const r = await ask(ctxText(S.ex, [S.u]) + refBlock(ref) + `\nSchema dello studente.${dis ? '\nDISEGNATO (forme e collegamenti):\n' + dis : ''}\nCOME (passaggi): ${c}\nPERCHÉ (cause, funzione): ${p}\nCOLLEGAMENTI: ${l}\n\nAltri esami del suo percorso: ${others}.\nValuta lo schema: cosa è giusto, cosa manca nella catena causale, cosa è sbagliato, e quali collegamenti utili con altri argomenti o esami potrebbe aggiungere. In italiano, specifico. Rispondi solo con JSON: {"buono": ["…"], "manca": ["…"], "errori": ["…"], "collegamenti": ["…"]}`);
      S.fb.map = r; autoDone(S, id); persist(); reStep(id);
    });
  },
  ownq: (b, S, id) => {
    const qs = [0, 1, 2].map(i => (S.t['q' + i] || '').trim()), as = [0, 1, 2].map(i => (S.t['a' + i] || '').trim());
    if (!qs.some((q, i) => q && as[i])) { msg(id, 'Rispondi ad almeno una domanda.'); return; }
    run(b, id, async () => {
      const ref = await groundText(S.ex, [S.u], qs.join(' '));
      const r = await ask(ctxText(S.ex, [S.u]) + refBlock(ref) + `\nDomande che lo studente si era posto, con le sue risposte a memoria:\n${qs.map((q, i) => q ? `${i + 1}. ${q}\nRisposta: ${as[i] || '(nessuna)'}` : '').filter(Boolean).join('\n')}\n\nPer ogni domanda (nello stesso ordine, ${qs.length} elementi; per quelle vuote metti esito "vuota") valuta la risposta. In italiano. Rispondi solo con JSON: {"r": [{"esito": "giusta" | "parziale" | "sbagliata" | "vuota", "commento": "una frase", "risposta": "risposta corretta in massimo 50 parole"}]}`);
      if (!Array.isArray(r.r)) throw { code: 'invalid_json' };
      S.fb.ownq = { r: qs.map((q, i) => q ? r.r[i] : null) };
      autoDone(S, id); persist(); reStep(id);
    });
  },
  props: (b, S, id) => run(b, id, async () => {
    const g = gapsOf(S).slice(0, 12);
    const ref = await groundText(S.ex, [S.u], g.join(' '));
    const r = await ask(ctxText(S.ex, [S.u]) + refBlock(ref) + `\n${g.length ? 'Concetti che oggi lo studente NON ricordava o sbagliava:\n- ' + g.join('\n- ') + '\n' : ''}\nCrea 6 flashcard d'esame IN INGLESE (come il corso), concentrate prima di tutto su questi buchi, poi sui punti chiave dell'argomento. Domande precise, risposte di massimo 40 parole. Rispondi solo con JSON: [{"q": "…", "a": "…"}]`);
    const list = Array.isArray(r) ? r : Array.isArray(r.cards) ? r.cards : [];
    S.props = list.filter(c => c && c.q && c.a).slice(0, 8).map(c => ({ q: String(c.q).slice(0, 1000), a: String(c.a).slice(0, 3000), on: true }));
    if (!S.props.length) throw { code: 'invalid_json' };
    persist(); reStep(id);
  }),
  addprops: (b, S, id) => {
    const sel = S.props.filter(c => c.on && c.q.trim() && c.a.trim());
    if (!sel.length) { msg(id, 'Nessuna carta selezionata.'); return; }
    sel.forEach(c => PI.addCard(c.q.trim(), c.a.trim(), S.ex, S.u));
    S.n.cards = (S.n.cards || 0) + sel.length; S.props = []; autoDone(S, id); persist(); reStep(id);
    msg(id, sel.length + (sel.length === 1 ? ' carta aggiunta' : ' carte aggiunte') + ': le rivedi da domani.');
  },
  oq: (b, S, id) => run(b, id, async () => {
    const units = S.tipo === 'u' ? [S.u] : S.tipo === 'set' ? weekUnits(S) : [];
    const ref = await groundText(S.ex, units.length ? units : [S.u]);
    const r = await ask(ctxText(S.ex, units) + refBlock(ref) + `\n${S.oral && S.oral.q ? 'Domanda già fatta oggi (non ripeterla): ' + S.oral.q + '\n' : ''}Fai UNA domanda d'esame come la farebbe il professore${NSP.esami && NSP.esami[S.ex] && NSP.esami[S.ex].scritto ? ' (domanda scritta a risposta breve)' : ' (domanda orale)'}, in italiano, e indica i punti chiave che una risposta completa deve toccare. Rispondi solo con JSON: {"domanda": "…", "punti": ["…"]}`);
    if (typeof r.domanda !== 'string') throw { code: 'invalid_json' };
    S.oral = { q: r.domanda, points: arr(r.punti) }; S.t.oa = ''; delete S.fb.oral; persist(); reStep(id);
  }),
  oe: (b, S, id) => {
    const a = (S.t.oa || '').trim();
    if (!S.oral || !S.oral.q) return; if (a.length < 15) { msg(id, 'Rispondi prima, a voce o scrivendo.'); return; }
    run(b, id, async () => {
      const units = S.tipo === 'u' ? [S.u] : [];
      const ref = await groundText(S.ex, units.length ? units : [S.u], S.oral.q);
      const r = await ask(ctxText(S.ex, units) + refBlock(ref) + `\nDomanda: ${S.oral.q}\nPunti chiave attesi: ${S.oral.points.join('; ')}\nRisposta dello studente:\n"""\n${a.slice(0, 8000)}\n"""\n\nValuta come all'esame, in italiano, in modo onesto e costruttivo. Rispondi solo con JSON: {"voto": numero da 18 a 30, "giudizio": "2 frasi", "mancava": ["…"], "imprecisioni": ["…"], "risposta_modello": "massimo 150 parole"}`);
      S.fb.oral = r; autoDone(S, id); persist(); reStep(id);
      { const uT = S.tipo === 'u' && E[S.ex] && E[S.ex].u[S.u] ? E[S.ex].u[S.u][2] : '', v = window.PADRONANZA && window.PADRONANZA.norm(r.voto);
        if (uT && v != null && PI.addProva) PI.addProva({ uid: uT, ex: S.ex, da: 'orale', ok: v }); }
    });
  },
  oc: (b, S, id) => { if (!S.oral || !S.fb.oral) return; PI.addCard(S.oral.q, String(S.fb.oral.risposta_modello || ''), S.ex, S.tipo === 'u' ? S.u : null); S.n.cards = (S.n.cards || 0) + 1; persist(); msg(id, 'Salvata tra le flashcard.'); },
  qgen: (b, S, id) => {
    const n = +b.dataset.n, sim = b.dataset.m === 'sim';
    run(b, id, async () => {
      const units = sim ? E[S.ex].u.map((_, i) => i) : weekUnits(S);
      const w = openWeak(S.ex).slice(0, 6).map(x => x[1].t);
      const ref = await groundText(S.ex, units.slice(0, 6), w.join(' '));
      const r = await ask(ctxText(S.ex, units, w.length ? `Punti deboli aperti dello studente: ${w.join('; ')}\n` : '') + refBlock(ref) + `\nScrivi ${n} domande ${sim ? 'd\'esame nel formato reale dell\'esame' : 'brevi e miste, una per argomento quando possibile'}, in italiano, mescolando gli argomenti${w.length ? ' e includendo almeno 2 domande sui punti deboli' : ''}. Per ognuna indica i punti chiave attesi e il numero dell'argomento a cui appartiene (da questo elenco: ${units.map((u, i) => `${i + 1}. ${E[S.ex].u[u][0]}`).join('; ')}). Rispondi solo con JSON: {"domande": [{"q": "…", "punti": ["…"], "arg": 1}]}`);
      const d = Array.isArray(r.domande) ? r.domande.filter(x => x && x.q).slice(0, n) : [];
      if (!d.length) throw { code: 'invalid_json' };
      // ogni domanda con il codice del suo argomento: anche il quiz misto conta per la padronanza
      const elenco = units.map(k => ({ uid: E[S.ex].u[k][2], titolo: E[S.ex].u[k][0] }));
      const uidDi = x => window.MISTO ? window.MISTO.uidDomanda(x, elenco) : '';
      S.quiz = d.map(x => ({ q: String(x.q), p: arr(x.punti), uid: uidDi(x) || '' })); delete S.fb.quiz;
      for (let i = 0; i < 10; i++) delete S.t['z' + i];
      persist(); reStep(id);
    });
  },
  qchk: (b, S, id) => {
    const as = S.quiz.map((_, i) => (S.t['z' + i] || '').trim());
    if (!as.some(Boolean)) { msg(id, 'Rispondi ad almeno una domanda.'); return; }
    run(b, id, async () => {
      const ref = await groundText(S.ex, weekUnits(S).slice(0, 6), S.quiz.map(q => q.q).join(' '));
      const r = await ask(ctxText(S.ex, []) + refBlock(ref) + `\nCorreggi le risposte, nello stesso ordine (${S.quiz.length} elementi). Risposte vuote: 0 punti.\n${S.quiz.map((q, i) => `${i + 1}. ${q.q}\nPunti attesi: ${q.p.join('; ')}\nRisposta: ${as[i] || '(vuota)'}`).join('\n\n')}\n\nIn italiano, onesto e costruttivo. Rispondi solo con JSON: {"r": [{"punti": numero da 0 a 10, "commento": "una frase", "mancava": ["…"]}], "sintesi": "2 frasi su cosa ripassare"}`);
      if (!Array.isArray(r.r)) throw { code: 'invalid_json' };
      S.fb.quiz = r; autoDone(S, id); persist(); reStep(id);
      // risposte sotto il 6 nell'archivio degli errori, da sole, con un avviso e «Togli»; prove per la padronanza (sessione su un argomento)
      const da = b.dataset.m === 'sim' || id === 'sim' ? 'simulazione' : 'quiz', uT = S.tipo === 'u' && E[S.ex] && E[S.ex].u[S.u] ? E[S.ex].u[S.u][2] : '';
      if (window.ERRORI && PI.addErrori) {
        const nuovi = PI.addErrori(window.ERRORI.daQuiz(S.quiz, as, r.r, { ex: S.ex, uid: uT, da }).map(v => v.uid ? v : Object.assign(v, { uid: (S.quiz.find(q => q.q === v.domanda) || {}).uid || '' })));
        if (nuovi.length && window.ARCHIVIO) { const m = $('gm-' + id) || document.querySelector('[data-msg="' + id + '"]'); window.ARCHIVIO.avvisa(nuovi, m); }
      }
      if (PI.addProva) r.r.forEach((x, i) => { const p = Number(x && x.punti), u = uT || (S.quiz[i] && S.quiz[i].uid); if (u && isFinite(p)) PI.addProva({ uid: u, ex: S.ex, da, ok: p / 10 }); });
    });
  },
  gapsrc: (b, S, id) => {
    const i = +b.dataset.i, g = gapsOf(S)[i], box = $('gg-' + i); if (!g || !box) return;
    b.disabled = true;
    L.searchIn([S.ex], g, 2).then(hs => { box.innerHTML = hs.length ? hs.map(h => `<details class="gpas" open><summary><b>${H(h.s)}</b>${h.p ? ' · ' + H(h.p) : ''}</summary><p>${H(h.t)}</p></details>`).join('') : '<p class="small mut">Non trovato nei materiali: cercalo nelle slide.</p>'; })
      .catch(() => { box.innerHTML = '<p class="small mut">Non riesco a leggere i materiali ora.</p>'; });
  },
  disegna: (b, S) => { window.SCHEMILEGA.sessione(S, unitT(S.ex, S.u), S.ex, ((E[S.ex] && E[S.ex].u[S.u]) || [])[2] || ''); persist(); },
  wadd: (b, S, id) => { const t = (S.t.wnew || '').trim(); if (!t) return; PI.addWeak(t, S.ex); S.t.wnew = ''; S.n.weak = (S.n.weak || 0) + 1; persist(); reStep(id); },
  gofs: (b, S) => { fsEx = S.ex; fsQ = ''; fsOpen(exDir(S.ex)).then(() => { fsRender(); const c = $('cartelle'); if (c) c.scrollIntoView({ behavior: 'smooth' }); }); },
  mark: (b, S, id) => { if (PI.markDone()) { S.done.close = true; persist(); reStep(id); msg(id, 'Giorno segnato come fatto nel planner.'); } }
};
function grade(ok, S, id) {
  if (!rv.k) return;
  PI.gradeCard(rv.k, ok); S.n.rev = (S.n.rev || 0) + 1; rv = { k: null, shown: false };
  if (!PI.due().length) autoDone(S, 'cards');
  persist(); reStep(id);
}

/* ---------- integrazione con il timer ---------- */
function stepsHtml(i, running) {
  if (!root || !ORDER.length) return '';
  const S = rec(), P = plan(S), k = Math.min(PI.tabDi ? PI.tabDi(i) : i, P.length - 1), a = P[k] || [];
  return a.map(id => `<li class="${S.done[id] ? 'gok' : ''}"><button type="button" class="lnk" data-goto="${id}">${S.done[id] ? '✓ ' : ''}${H(ST[id].t(S))}</button> <span class="small mut">${ST[id].min}'</span></li>`).join('') +
    (running ? '' : '<li class="small mut">Avvia la sessione: la guida qui sotto segue le fasi.</li>');
}
window.addEventListener('piano-phase', e => {
  const i = e.detail; if (!root) return;
  const S = rec();
  if (i >= 3) S.done.pause = S.done.pause || i > 2;
  if (i < 5 && Date.now() - tabManual > 60e3) { tab = Math.min(i, plan(S).length - 1); }
  persist(); render();
});
window.addEventListener('piano-update', () => { if (root && !root.closest('.view[hidden]')) { const a = document.activeElement; if (!a || !root.contains(a) || a.tagName === 'BUTTON') render(); } });
STORE.on(() => { const a = document.activeElement; if (root && (!a || !root.contains(a) || a.tagName === 'BUTTON')) render(); });

function init() {
  if (!ORDER.length) return;
  mount();
  const t = PI.tm; tab = t ? Math.min(PI.tabDi ? PI.tabDi(t.i) : t.i, 4) : 0;
  const S = rec();
  if (!t) { const P = plan(S); const k = P.findIndex(a => a.some(id => !S.done[id])); tab = k < 0 ? P.length - 1 : k; }
  render();
}

/* =================================================================
   FILE E APPUNTI SUL COMPUTER (solo nell'app installata, con accesso completo)
   ================================================================= */
const NSP = window.NS_PROFILE || {};
const ROOT0 = (NSP.cartelle && NSP.cartelle.radice) || '~';
const DIR0 = Object.fromEntries(Object.entries(NSP.esami || {}).map(([k, x]) => [k, x.cartella || '']));
let desk = null, fsOk = false, cwd = '', fsEx = '', fsList = [], fsQ = '', fsBusy = false, fsTipi = [];
// sottocartelle per tipo di file create dalla configurazione (PDF, Slide, Word, Video, Audio, Immagini, Altro)
const TIPI_CART = /^(pdf|slide|slides|word|video|audio|immagini|altro|appunti|sbobine|registrazioni|dispense)$/i;
const cfg = () => { const d = STORE.data; if (!d.dirs || typeof d.dirs !== 'object') d.dirs = {}; if (!d.pin || typeof d.pin !== 'object') d.pin = {}; return d; };
const rootDir = () => (cfg().dirs._root || ROOT0).replace(/\/+$/, '');
const exDir = ex => { const r = cfg().dirs[ex]; const rel = r != null ? r : DIR0[ex] || ''; return rel.startsWith('/') || rel.startsWith('~') ? rel : rootDir() + (rel ? '/' + rel : ''); };
const base = p => p.replace(/\/+$/, '').split('/').pop();
const parent = p => { const a = p.replace(/\/+$/, '').split('/'); a.pop(); return a.join('/') || '/'; };
const EXT = { pdf: 'PDF', ppt: 'Slide', pptx: 'Slide', key: 'Slide', doc: 'Word', docx: 'Word', pages: 'Pages', txt: 'Testo', md: 'Appunti', rtf: 'Testo', mov: 'Video', mp4: 'Video', m4a: 'Audio', mp3: 'Audio', wav: 'Audio', png: 'Immagine', jpg: 'Immagine', jpeg: 'Immagine', heic: 'Immagine', xlsx: 'Excel', csv: 'Dati' };
const ORG = (NSP.cartelle && NSP.cartelle.org) || 'lezione';
const pad2 = n => String(n).padStart(2, '0');
const nomeOk = s => String(s || '').replace(/[\/\\:*?"<>|]+/g, ' ').replace(/^\.+/, '').replace(/\s+/g, ' ').trim().slice(0, 60);
// nuova cartella di lezione («L04 · 2026-03-17 · titolo») o di argomento, dentro l'esame (o il modulo) aperto
async function fsNuova() {
  const ex = fsEx || rec().ex, root = exDir(ex), tit = nomeOk(($('fsNew') || {}).value);
  let dir = cwd && (cwd === root || cwd.startsWith(root + '/')) ? cwd : root;
  if (/^L\s*\d+\b/i.test(base(dir)) && dir !== root) dir = parent(dir);
  let name;
  if (ORG === 'argomento') { if (!tit) { fsMsg('Scrivi il nome dell\'argomento.'); return; } name = tit; }
  else {
    let ents = []; try { ents = await desk.fs.readdir(dir); } catch (e) {}
    const n = Math.max(0, ...ents.filter(x => x.isDirectory).map(x => +((x.name.match(/^L\s*(\d+)/i) || [])[1] || 0))) + 1;
    name = `L${pad2(n)} · ${PI.today()}` + (tit ? ' · ' + tit : '');
  }
  await desk.fs.mkdir(dir + '/' + name, { recursive: true });
  if ($('fsNew')) $('fsNew').value = '';
  await fsOpen(dir + '/' + name); fsRender(); fsMsg('Creata ' + name + ': mettici il materiale.');
}
// trascrizione delle registrazioni (solo con il server di Memoria: whisper.cpp sul computer)
const NSAPI = window.NS && window.NS.api;
const REG = /\.(m4a|mp3|wav|aac|ogg|oga|opus|flac|aiff?|caf|mp4|mov|m4v|mkv|webm|avi|mpe?g|3gp|ogv)$/i;
const trLav = {};   // percorso → { id, stato, p, errore }
async function fsTrascrivi(p) {
  try {
    const st = await NSAPI('trascrivi/stato');
    if (!st.pronto && st.preparazione) { fsMsg('Sto preparando la trascrizione: ' + st.preparazione.msg + (st.preparazione.p ? ' ' + Math.round(st.preparazione.p * 100) + '%' : '') + ' Riprova tra qualche minuto.'); return; }
    if (!st.pronto) { fsMsg('La trascrizione non è ancora pronta su questo computer. Memoria la prepara da sola all\'avvio (serve internet e qualche minuto): chiudi e riapri l\'app, poi riprova.'); return; }
    // nome dell'esame e titoli degli argomenti: aiutano a scrivere bene i termini tecnici
    const ex = E[fsEx || rec().ex], suggerimento = ex ? (ex.n + ': ' + (ex.u || []).map(u => u[0]).join(', ')).slice(0, 280) + '.' : '';
    const { id } = await NSAPI('trascrivi/avvia', { path: p, prompt: suggerimento });
    trLav[p] = { id, stato: 'in coda', p: 0 }; fsRender(); fsMsg('Trascrizione avviata: un\'ora di lezione richiede qualche minuto. Puoi continuare a studiare.');
    const giro = async () => {
      let j; try { j = await NSAPI('trascrivi/lavoro', { id }); } catch (e) { return; }
      trLav[p] = j;
      if (j.stato === 'fatto') { fsMsg('Trascrizione pronta in APPUNTI SESSIONI/Trascrizioni/' + base(j.dest) + (j.lingua ? ' (lingua: ' + j.lingua + ')' : '') + '.'); await fsOpen(cwd); fsRender(); return; }
      if (j.stato === 'errore') { fsMsg('Trascrizione non riuscita: ' + j.errore); fsRender(); return; }
      const b = document.querySelector(`[data-tr="${CSS.escape(p)}"]`); if (b) b.textContent = j.stato === 'in coda' ? 'In coda…' : Math.round((j.p || 0) * 100) + '%';
      setTimeout(giro, 2000);
    };
    setTimeout(giro, 1500);
  } catch (e) { fsMsg('Trascrizione non riuscita: ' + (e.message || e)); }
}
const kind = n => EXT[(n.split('.').pop() || '').toLowerCase()] || 'File';
function fsMount() {
  const g = $('guida'); if (!g || $('cartelle')) return;
  const sec = document.createElement('section');
  sec.className = 'band'; sec.id = 'cartelle';
  sec.innerHTML = `<div class="wrap"><h2>File e appunti sul computer</h2>
    <p class="mut" style="margin-top:8px;max-width:72ch">Apri slide, sbobine e appunti dell'esame dalle tue cartelle: si leggono qui dentro, affiancati alla guida (PDF, Word, PowerPoint .pptx, immagini, audio e video). Con ⧉ li apri invece con ${OS.app}. Segna i preferiti con ☆ e salva gli appunti della sessione in un file. Funziona nell'app installata sul computer, dopo che le hai dato l'accesso ai file.</p>
    <div id="fsBox" class="fsbox"></div><p class="msg" id="fsMsg" aria-live="polite"></p></div>`;
  ($('sessione') || g).before(sec);
  sec.addEventListener('click', fsClick);
  sec.addEventListener('change', fsChange);
  sec.addEventListener('input', e => { if (e.target.id === 'fsQ') { fsQ = e.target.value; clearTimeout(fsQT); fsQT = setTimeout(fsRender, 300); } });
}
let fsQT = 0;
const fsMsg = t => { const m = $('fsMsg'); if (m) m.textContent = t || ''; };
async function fsInit() {
  fsMount();
  try { desk = window.claude && window.claude.use ? await window.claude.use('desktop') : null; } catch (e) { desk = null; }
  if (desk && desk.fs) {
    let s = 'prompt'; try { s = await desk.permissions.state('full-access'); } catch (e) {}
    fsOk = s === 'granted';
    if (fsOk) { fsEx = rec().ex; await fsOpen(exDir(fsEx), true); }
  }
  fsRender();
}
async function fsOpen(dir, quiet) {
  if (!desk || !desk.fs) return;
  fsBusy = true;
  try {
    const ents = await desk.fs.readdir(dir);
    fsList = ents.filter(x => !x.name.startsWith('.')).sort((a, b) => (b.isDirectory - a.isDirectory) || a.name.localeCompare(b.name, 'it', { numeric: true }));
    cwd = dir; fsOk = true; fsMsg('');
    // nella cartella dell'esame: i file delle sottocartelle per tipo, già raggruppati
    fsTipi = [];
    for (const x of fsList.filter(x => x.isDirectory && TIPI_CART.test(x.name))) {
      let f = []; try { f = (await desk.fs.readdir(dir + '/' + x.name)).filter(y => !y.name.startsWith('.') && !y.isDirectory); } catch (e) {}
      fsTipi.push({ name: x.name, files: f.sort((a, b) => a.name.localeCompare(b.name, 'it', { numeric: true })).map(y => ({ name: y.name, isDirectory: false, path: dir + '/' + x.name + '/' + y.name })) });
    }
  } catch (e) {
    const m = String(e && e.message || '');
    if (m.startsWith('ENOENT')) { fsMsg(quiet ? '' : 'Cartella non trovata: controlla il percorso nelle impostazioni qui sotto.'); if (cwd !== rootDir()) { try { const ents = await desk.fs.readdir(rootDir()); fsList = ents.filter(x => !x.name.startsWith('.')); cwd = rootDir(); } catch (e2) { fsList = []; cwd = dir; } } }
    else if (m.startsWith('EPERM')) { fsOk = false; fsMsg('Accesso ai file non concesso. Puoi darlo con «Collega le cartelle».'); }
    else fsMsg('Non riesco ad aprire la cartella: ' + m);
  } finally { fsBusy = false; }
}
async function fsWalk(dir, q, out, depth) {
  if (depth > 4 || out.length >= 200) return;
  let ents = []; try { ents = await desk.fs.readdir(dir); } catch (e) { return; }
  for (const x of ents) {
    if (x.name.startsWith('.')) continue;
    const p = dir + '/' + x.name;
    if (x.name.toLowerCase().includes(q)) out.push({ name: x.name, isDirectory: x.isDirectory, path: p });
    if (x.isDirectory) await fsWalk(p, q, out, depth + 1);
    if (out.length >= 200) return;
  }
}
async function fsRender() {
  const box = $('fsBox'); if (!box) return;
  const foc = document.activeElement && document.activeElement.id === 'fsQ' ? document.activeElement.selectionStart : null;
  if (!desk || !desk.fs) {
    let st = 'unavailable'; try { st = desk && desk.install ? await desk.install.state() : 'unavailable'; } catch (e) {}
    box.innerHTML = st === 'available' ? `<p>Per aprire i file del computer serve Memoria installata sul computer: ha una finestra sua e può leggere le tue cartelle.</p><div class="row"><button type="button" class="btn pri" data-fs="install">Installa come app</button></div>`
      : st === 'installed' ? `<p>L'app è già installata su questo computer: aprila per collegare le cartelle.</p><div class="row"><button type="button" class="btn pri" data-fs="openapp">Apri l'app</button></div>`
      : `<p class="mut">Qui il browser non può aprire file del computer. Apri Memoria installata sul computer: lì questa sezione apre le tue cartelle.</p>`;
    return;
  }
  if (!fsOk) { box.innerHTML = `<p>L'app è installata. Per sfogliare le cartelle degli esami serve l'accesso ai file: Memoria ti chiede conferma una volta.</p><div class="row"><button type="button" class="btn pri" data-fs="grant">Collega le cartelle</button></div>`; return; }
  const S = rec(), ex = fsEx || S.ex, pins = (cfg().pin[ex] || []).filter(Boolean);
  const crumbs = []; const r = rootDir(); let rel = cwd.startsWith(r) ? cwd.slice(r.length) : cwd;
  crumbs.push(`<button type="button" class="lnk" data-cd="${H(cwd.startsWith(r) ? r : '/')}">${H(cwd.startsWith(r) ? base(r) : '/')}</button>`);
  let acc = cwd.startsWith(r) ? r : '';
  for (const part of rel.split('/').filter(Boolean)) { acc += '/' + part; crumbs.push(`<button type="button" class="lnk" data-cd="${H(acc)}">${H(part)}</button>`); }
  let items = fsList.map(x => ({ name: x.name, isDirectory: x.isDirectory, path: cwd + '/' + x.name }));
  const q = fsQ.trim().toLowerCase();
  if (q.length >= 2) { const out = []; await fsWalk(cwd, q, out, 0); items = out; }
  const isPin = p => pins.includes(p);
  const row = x => `<li><span class="fk ${x.isDirectory ? 'dir' : ''}">${x.isDirectory ? 'Cartella' : H(kind(x.name))}</span>
    <button type="button" class="lnk fn" data-${x.isDirectory ? 'cd' : 'op'}="${H(x.path)}">${H(x.name)}</button>
    ${q.length >= 2 ? `<span class="small mut fpath">${H(parent(x.path).replace(cwd, '…'))}</span>` : ''}
    ${x.isDirectory ? '' : `<button type="button" class="x" data-pin="${H(x.path)}" aria-pressed="${isPin(x.path)}" aria-label="${isPin(x.path) ? 'Togli dai preferiti' : 'Aggiungi ai preferiti'}" title="Preferito">${isPin(x.path) ? '★' : '☆'}</button>`}
    ${!x.isDirectory && NSAPI && REG.test(x.name) ? `<button type="button" class="btn sm" data-tr="${H(x.path)}" title="Trasforma la registrazione in testo, sul tuo computer">${trLav[x.path] && trLav[x.path].stato !== 'errore' ? (trLav[x.path].stato === 'fatto' ? '✓ Trascritta' : '…') : 'Trascrivi'}</button>` : ''}
    ${x.isDirectory ? '' : `<button type="button" class="x" data-ext="${H(x.path)}" aria-label="Apri con ${OS.app}" title="Apri con ${OS.app}">⧉</button>`}
    <button type="button" class="x" data-show="${H(x.path)}" aria-label="Mostra in ${OS.fm}" title="Mostra in ${OS.fm}">↗</button></li>`;
  box.innerHTML = `<div class="fsh"><label>Esame<select id="fsEx">${ORDER.map(k => `<option value="${k}"${k === ex ? ' selected' : ''}>${H(E[k].k)}</option>`).join('')}</select></label>
      <input id="fsQ" value="${H(fsQ)}" placeholder="Cerca un file per nome in questa cartella" aria-label="Cerca un file"></div>
    ${pins.length ? `<h4>Preferiti di ${H(E[ex].k)}</h4><ul class="fsl">${pins.map(p => row({ name: base(p), isDirectory: false, path: p })).join('')}</ul>` : ''}
    <div class="crumbs">${crumbs.join('<span>/</span>')}<span class="sp"></span><button type="button" class="btn sm" data-cd="${H(parent(cwd))}">Su</button><button type="button" class="btn sm" data-fs="here">Cartella dell'esame</button><button type="button" class="btn sm" data-show="${H(cwd)}">Apri in ${OS.fm}</button></div>
    ${(() => { const mo = ((NSP.esami || {})[ex] || {}).moduli || []; const c = mo.filter(m => m && m.cartella); return c.length ? `<div class="row fsmod"><span class="small mut">Moduli:</span>${c.map(m => { const p = m.cartella.startsWith('/') || m.cartella.startsWith('~') ? m.cartella : rootDir() + '/' + m.cartella; return `<button type="button" class="btn sm" data-cd="${H(p)}" aria-pressed="${cwd === p || cwd.startsWith(p + '/')}">${H(m.n)}</button>`; }).join('')}</div>` : ''; })()}
    ${ORG === 'tipo' ? '' : `<div class="row fsnew"><input id="fsNew" placeholder="${ORG === 'argomento' ? 'Nome dell\'argomento' : 'Titolo della lezione (facoltativo)'}" aria-label="${ORG === 'argomento' ? 'Nome del nuovo argomento' : 'Titolo della nuova lezione'}"><button type="button" class="btn sm" data-fs="new">${ORG === 'argomento' ? '+ Nuovo argomento' : '+ Nuova lezione'}</button></div>`}
    ${q.length < 2 && fsTipi.length ? `<div class="fstipi">${fsTipi.map(t => `<details ${t.files.length ? 'open' : ''}><summary><b>${H(t.name)}</b> <span class="small mut">${t.files.length ? t.files.length + ' file' : 'vuota: mettici i file di questo tipo'}</span></summary>${t.files.length ? `<ul class="fsl">${t.files.map(row).join('')}</ul>` : ''}</details>`).join('')}</div>` : ''}
    <ul class="fsl">${(q.length < 2 && fsTipi.length ? items.filter(x => !(x.isDirectory && TIPI_CART.test(x.name))) : items).map(row).join('') || (q.length < 2 && fsTipi.length ? '' : `<li><span class="mut">${q.length >= 2 ? 'Nessun file trovato.' : 'Cartella vuota.'}</span></li>`)}</ul>
    <div class="row"><button type="button" class="btn" data-fs="save">Salva gli appunti della sessione in un file</button></div>
    <details class="fscfg"><summary>Impostazioni cartelle</summary>
      <label>Cartella principale<input data-cfg="_root" value="${H(cfg().dirs._root || ROOT0)}"></label>
      ${ORDER.map(k => `<label>${H(E[k].k)}<input data-cfg="${k}" value="${H(cfg().dirs[k] != null ? cfg().dirs[k] : DIR0[k] || '')}" placeholder="percorso dentro la cartella principale"></label>`).join('')}
      <p class="small mut">Percorsi relativi alla cartella principale, oppure completi (che iniziano con ~ o /).</p></details>`;
  if (foc != null) { const i = $('fsQ'); i.focus(); i.setSelectionRange(foc, foc); }
}
async function fsClick(e) {
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset;
  try {
    if (d.fs === 'install') { const r = await desk.install.request(); if (r === 'installed') fsMsg('Installazione avviata: poi apri Memoria.'); fsRender(); return; }
    if (d.fs === 'openapp') { if (desk.install.open) await desk.install.open(); return; }
    if (d.fs === 'grant') {
      const r = await desk.permissions.request(['full-access']);
      if (r['full-access'] === 'granted') { fsOk = true; fsEx = rec().ex; await fsOpen(exDir(fsEx)); }
      else if (r['full-access'] === 'denied') { fsMsg('Accesso negato. Puoi cambiarlo dai permessi dell\'app.'); }
      else fsMsg('Accesso ai file non disponibile per questa app.');
      fsRender(); return;
    }
    if (d.fs === 'here') { fsQ = ''; await fsOpen(exDir(fsEx || rec().ex)); fsRender(); return; }
    if (d.fs === 'save') { await fsSaveNotes(); return; }
    if (d.fs === 'new') { await fsNuova(); return; }
    if (d.tr) { if (!trLav[d.tr] || trLav[d.tr].stato === 'errore') await fsTrascrivi(d.tr); return; }
    if (d.cd) { fsQ = ''; await fsOpen(d.cd); fsRender(); return; }
    if (d.op) { viewFile(d.op); return; }
    if (d.ext) { await desk.shell.openPath(d.ext); return; }
    if (d.show) { await desk.shell.showItemInFolder(d.show); return; }
    if (d.pin) {
      const ex = fsEx || rec().ex, P = cfg().pin, a = P[ex] = (P[ex] || []).filter(Boolean), i = a.indexOf(d.pin);
      if (i >= 0) a.splice(i, 1); else { a.push(d.pin); if (a.length > 30) a.shift(); }
      STORE.save(); fsRender(); reStepSafe('study'); return;
    }
  } catch (er) {
    const m = String(er && er.message || er);
    fsMsg(m.startsWith('EBUSY') ? 'Un attimo: riprova tra un secondo.' : m.startsWith('ENOENT') ? 'File non trovato: forse è stato spostato.' : m.startsWith('EPERM') ? 'Questo file non si può aprire da qui.' : 'Non è riuscito: ' + m);
  }
}
function fsChange(e) {
  const t = e.target;
  if (t.id === 'fsEx') { fsEx = t.value; fsQ = ''; fsOpen(exDir(fsEx)).then(fsRender); return; }
  if (t.dataset.cfg) { const v = t.value.trim(); if (t.dataset.cfg === '_root') { if (v) cfg().dirs._root = v; else delete cfg().dirs._root; } else cfg().dirs[t.dataset.cfg] = v; STORE.save(); fsMsg('Impostazione salvata.'); }
}
const reStepSafe = id => { if ($('gs-' + id)) reStep(id); };
async function fsSaveNotes() {
  const S = rec(), ex = S.ex, d = PI.today(), ut = unitT(ex, S.u);
  const sec = (h, t) => t && String(t).trim() ? `## ${h}\n\n${String(t).trim()}\n\n` : '';
  const lst = a => arr(a).map(x => '- ' + x).join('\n');
  let md = `# ${E[ex].n} · ${d}\n\nArgomento: ${ut}\n\n`;
  md += sec('Pagina bianca iniziale', S.t.bp1) + (S.fb.bp1 ? sec('Mancava (inizio)', lst(S.fb.bp1.mancante)) : '');
  md += sec('Le mie 3 domande', [0, 1, 2].map(i => S.t['q' + i] ? `${i + 1}. ${S.t['q' + i]}${S.t['a' + i] ? '\n   ' + S.t['a' + i] : ''}` : '').filter(Boolean).join('\n'));
  md += sec('Dove il professore insiste', S.t.ins);
  md += S.expl.map(x => sec('Spiegazione: ' + x.s, x.t + (x.fb ? '\n\nMancava:\n' + lst(x.fb.mancante) : ''))).join('');
  md += sec('Schema', window.SCHEMILEGA ? window.SCHEMILEGA.testo(S.t.sk) : '') + sec('Schema · come', S.t.mC) + sec('Schema · perché', S.t.mP) + sec('Collegamenti', S.t.mL) + (S.fb.map ? sec('Da aggiungere allo schema', lst(S.fb.map.manca)) : '');
  md += sec('Richiamo finale', S.t.bp2) + (S.fb.bp2 ? sec('Mancava (fine)', lst(S.fb.bp2.mancante)) : '');
  if (S.oral && S.oral.q) md += sec('Domanda orale', S.oral.q + (S.fb.oral ? `\n\nVoto ${S.fb.oral.voto}/30. Risposta modello: ${S.fb.oral.risposta_modello || ''}` : ''));
  const dir = exDir(ex) + '/APPUNTI SESSIONI', name = `${d} - ${ut.split(':')[0].replace(/[\/\\:*?"<>|]+/g, ' ').slice(0, 60).trim()}.md`;
  await desk.fs.mkdir(dir, { recursive: true });
  await desk.fs.writeFile(dir + '/' + name, md, 'utf8');
  fsMsg('Salvato in ' + base(exDir(ex)) + '/APPUNTI SESSIONI/' + name);
  { const fl = chd().files, p0 = dir + '/' + name; if (!fl.some(x => x.path === p0)) { fl.unshift({ id: cuid(), name, ex, at: new Date().toISOString(), path: p0, ty: 'sessione' }); chSave(); } }
  if (cwd === exDir(ex) || cwd === dir) { await fsOpen(cwd); fsRender(); }
}

/* =================================================================
   LETTORE DENTRO L'APP: PDF, Word, PowerPoint, immagini, testo, audio, video
   ================================================================= */
const LIB = { pdfw: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js', pdf: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
  mammoth: 'https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js', zip: 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js',
  purify: 'https://cdn.jsdelivr.net/npm/dompurify@3.5.0/dist/purify.min.js' };
const libP = {};
// prima la copia nella repo (web/vendor, funziona senza internet), poi cdnjs
const LOC = { pdfw: 'pdf.worker.min.js', pdf: 'pdf.min.js', mammoth: 'mammoth.browser.min.js', zip: 'jszip.min.js', purify: 'purify.min.js', marked: 'marked.min.js' };
const LIBSRC = {};
const prova = src => new Promise((ok, ko) => { const sc = document.createElement('script'); sc.src = src; sc.onload = ok; sc.onerror = () => { sc.remove(); ko(new Error('libreria non caricata')); }; document.head.appendChild(sc); });
const loadJs = k => libP[k] || (libP[k] = (async () => {
  const fonti = window.claude && window.claude.local && LOC[k] ? ['vendor/' + LOC[k], LIB[k]] : [LIB[k]];
  for (const f of fonti) { try { if (k === 'pdfw') await fetch(f, { method: 'HEAD' }).then(r => { if (!r.ok) throw new Error(); }); else await prova(f); LIBSRC[k] = f; return; } catch (e) { /* la prossima */ } }
  delete libP[k]; throw new Error('libreria non caricata');
})());
const VT = { pdf: 'pdf', docx: 'docx', pptx: 'pptx', png: 'img', jpg: 'img', jpeg: 'img', gif: 'img', webp: 'img', svg: 'txt', txt: 'txt', md: 'txt', csv: 'txt', rtf: 'txt', js: 'txt', css: 'txt', rhistory: 'txt', json: 'txt', py: 'txt', r: 'txt', rmd: 'txt', qmd: 'txt', sh: 'txt', bash: 'txt', zsh: 'txt', tsv: 'txt', yml: 'txt', yaml: 'txt', toml: 'txt', log: 'txt', ipynb: 'txt', nf: 'txt', smk: 'txt', m: 'txt', cfg: 'txt', ini: 'txt', html: 'txt', bed: 'txt', gtf: 'txt', gff: 'txt', vcf: 'txt', fa: 'txt', fasta: 'txt', sam: 'txt',
  m4a: 'audio', mp3: 'audio', wav: 'audio', aac: 'audio', mp4: 'video', mov: 'video', m4v: 'video', webm: 'video' };
const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', m4a: 'audio/mp4', mp3: 'audio/mpeg', wav: 'audio/wav', aac: 'audio/aac', mp4: 'video/mp4', mov: 'video/mp4', m4v: 'video/mp4', webm: 'video/webm', emf: '', wmf: '' };
const extOf = n => (n.split('.').pop() || '').toLowerCase();
let vw = null, vwPath = '', vwUrls = [], vwPdf = null, vwZ = null, vwIO = null, vwWide = false, vwTok = 0;
const pos = () => { const d = STORE.data; if (!d.pos || typeof d.pos !== 'object') d.pos = {}; return d.pos; };
function vwMount() {
  if (vw) return vw;
  vw = document.createElement('aside');
  vw.id = 'viewer'; vw.hidden = true; vw.dataset.zroot = '1'; vw.setAttribute('aria-label', 'Lettore file');
  new MutationObserver(() => { if (window.CHATFAB) window.CHATFAB.metti(); }).observe(vw, { attributes: true, attributeFilter: ['hidden', 'class'] });
  vw.innerHTML = `<header><div class="vt"><b id="vwName"></b><span id="vwInfo" class="small mut"></span></div>
    <div class="vctl">${window.ZOOM.barra({ misure: true, pieno: false })}
    <button type="button" class="btn sm" data-vw="wide" id="vwWide">Schermo intero</button><button type="button" class="btn sm" data-tbpercorso="" hidden>Apri come tabella</button><button type="button" class="btn sm" data-vw="ext">Apri con ${OS.app}</button><button type="button" class="btn sm" data-foglio="">Apri un foglio</button><button type="button" class="btn sm pri" data-vw="chat">Chiedi all'IA</button>
    <button type="button" class="x" data-vw="close" aria-label="Chiudi il lettore" title="Chiudi (Esc)">×</button></div></header>
    <div id="vwBody" class="vbody" tabindex="0"></div>`;
  document.body.appendChild(vw);
  vw.addEventListener('click', e => { const b = e.target.closest('[data-vw]'); if (!b) return; const a = b.dataset.vw;
    if (a === 'close') vwClose();
    else if (a === 'chat') chatToggle(true);
    else if (a === 'wide') { vwWide = !vwWide; vwLayout(); vwMisura(); }
    else if (a === 'ext') desk.shell.openPath(vwPath).catch(er => vwInfo('Non riesco ad aprirlo fuori: ' + (er && er.message || er))); });
  vwZoomMonta();
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && vw && !vw.hidden) vwClose(); });
  $('vwBody').addEventListener('scroll', () => { clearTimeout(vwBody.t); vwBody.t = setTimeout(() => { vwSavePos(); vwDettagli(); }, 250); vwPage(); });
  window.addEventListener('resize', () => { if (!vw.hidden) { clearTimeout(vwLayout.t); vwLayout.t = setTimeout(vwMisura, 250); } });
  return vw;
}
const vwBody = {};
/* testo del file aperto, per la chat: parts = una voce per pagina o slide */
let vwDoc = null;
function vwSetDoc(o) { vwDoc = o; vwPage(); }
function vwCurPage() {
  const b = $('vwBody'); if (!b || !vwDoc || !vwDoc.parts || vwDoc.parts.length < 2) return 1;
  const els = b.querySelectorAll('.pg,.vsl'), top = b.scrollTop + b.clientHeight * 0.3;
  let n = 1; els.forEach((el, i) => { if (el.offsetTop <= top) n = i + 1; });
  return n;
}
let vwPgT = 0;
function vwPage() { clearTimeout(vwPgT); vwPgT = setTimeout(() => { if (vwDoc) vwDoc.page = vwCurPage(); window.dispatchEvent(new CustomEvent('vw-doc')); }, 500); }
const vwInfo = t => { const i = $('vwInfo'); if (i) i.textContent = t || ''; };
function vwLayout() {
  const narrow = innerWidth < 900, full = vwWide || narrow;
  vw.classList.toggle('full', full);
  document.documentElement.classList.toggle('vw-side', !vw.hidden && !full);
  $('vwWide').textContent = vwWide ? 'Affianca' : 'Schermo intero';
  $('vwWide').hidden = narrow;
}
function vwCleanup() {
  vwTok++;
  if (vwIO) { vwIO.disconnect(); vwIO = null; }
  if (vwPdf) { try { vwPdf.destroy(); } catch (e) {} vwPdf = null; }
  vwUrls.forEach(u => URL.revokeObjectURL(u)); vwUrls = [];
}
function vwClose() {
  const p = vwPath; vwSavePos(); vwCleanup(); vw.hidden = true; $('vwBody').innerHTML = ''; vwPath = ''; vwLayout(); vwSetDoc(null);
  // si torna esattamente dove si era nella pagina sotto
  if (vwDietro) { const y = vwDietro.y, el = vwDietro.el; vwDietro = null; try { window.scrollTo(0, y); if (el && el.focus && document.contains(el)) el.focus({ preventScroll: true }); } catch (e) {} }
  window.dispatchEvent(new CustomEvent('vw-chiuso', { detail: { path: p } }));
}
let vwDietro = null;
function vwSavePos() {
  if (!vwPath) return; const b = $('vwBody'); if (!b) return;
  let v = b.scrollTop / Math.max(1, b.scrollHeight);
  if (vwPdf) { const pg = [...b.querySelectorAll('.pg')].find(x => x.offsetTop + x.offsetHeight > b.scrollTop + 40); v = pg ? 'p' + pg.dataset.n : v; }
  const P = pos(); P[vwPath] = v; const ks = Object.keys(P); if (ks.length > 60) delete P[ks[0]];
  // ingrandimento e punto esatto, per ogni file
  const V = viste(), pg = vwPdf && [...b.querySelectorAll('.pg')].find(x => x.offsetTop + x.offsetHeight > b.scrollTop); delete V[vwPath]; V[vwPath] = { z: +vwZ.z.toFixed(3), x: +(b.scrollLeft / Math.max(1, b.scrollWidth)).toFixed(4), y: +(pg ? (b.scrollTop - pg.offsetTop) / Math.max(1, pg.offsetHeight) : b.scrollTop / Math.max(1, b.scrollHeight)).toFixed(4) };
  if (pg) V[vwPath].n = +pg.dataset.n; const kv = Object.keys(V); if (kv.length > 60) delete V[kv[0]]; STORE.save();
}
const viste = () => { const d = STORE.data; if (!d.viste || typeof d.viste !== 'object') d.viste = {}; return d.viste; };
function vwRestore() {
  const v = pos()[vwPath], b = $('vwBody'); if (v == null) return;
  const V = viste()[vwPath]; if (V && V.z > 0 && (!!V.n === !!vwPdf)) {
    vwZ.vai(V.z); const el = V.n ? b.querySelector(`.pg[data-n="${+V.n}"]`) : null; b.scrollTop = el ? el.offsetTop + V.y * el.offsetHeight : V.y * b.scrollHeight; b.scrollLeft = V.x * b.scrollWidth;
    if (V.n > 1) vwInfo(($('vwInfo').textContent || '') + ' · riprendi da pagina ' + V.n); return;
  }
  if (typeof v === 'string' && v[0] === 'p') { const el = b.querySelector(`.pg[data-n="${+v.slice(1)}"]`); if (el && +v.slice(1) > 1) { b.scrollTop = el.offsetTop - 8; vwInfo(($('vwInfo').textContent || '') + ' · riprendi da pagina ' + v.slice(1)); } }
  else if (typeof v === 'number') b.scrollTop = v * b.scrollHeight;
}
/* lo zoom del lettore (web/zoom.js): 100% = la pagina larga quanto il lettore; per testi e slide cresce il carattere */
let vwImg = null, vwImp = '';   // un file immagine si misura da solo; vwImp: l'impronta del PDF aperto, per i segni a mano
function vwZoomMonta() {
  const b = $('vwBody'), suoi = '.tl span,.vhost,.vtxt,.vsl,.lbox,mark';
  vwZ = window.ZOOM.su(b, { pezzi: '.pg,.vsl,.vhost,.vtxt,.vimg img',
    applica: z => { if (vwPdf) b.style.setProperty('--pw', vwLargo() * z); else if (vwImg) vwImg(z); else b.style.setProperty('--z', z); },
    fine: () => { vwRidisegna(); vwSavePos(); }, largo: () => 1,
    intera: () => { if (vwPdf) { const H1 = vwPdf._ar.height / vwPdf._ar.width * vwLargo(); return (b.clientHeight - 24) / H1; } const im = b.querySelector('.vimg img'); return im && im.naturalWidth ? Math.min(1, (b.clientHeight - 32) / (im.naturalHeight * Math.min(1, (b.clientWidth - 32) / im.naturalWidth))) : 1; },
    fermo: t => document.documentElement.classList.contains('occ-rit') || !!t.closest(suoi) || !!t.closest('.pg[data-vuota="1"]'),
    doppio: e => { const im = e.target.closest('img'); if (im) window.ZOOM.figura(im.currentSrc || im.src, im.alt); else if (e.target.closest('.pg')) vwZ.vai(vwZ.z > 1.01 ? 1 : 2, e.clientX, e.clientY); } });
  vw.addEventListener('click', e => { if (e.target.closest('[data-zm=intera]') && vwPdf) { const n = vwCurPage(), p = b.querySelector(`.pg[data-n="${n}"]`); if (p) b.scrollTop = p.offsetTop - 8; } });
  b.addEventListener('dblclick', e => { const im = e.target.closest('.vhost img,.vsl img'); if (im) { e.stopImmediatePropagation(); window.ZOOM.figura(im.currentSrc || im.src, im.alt); } }, true);
}
const vwLargo = () => Math.max(200, $('vwBody').clientWidth - 32);
// il lettore ha cambiato larghezza: stesso ingrandimento, misure rifatte
function vwMisura() { if (!vwZ) return; vwZ.vai(vwZ.z); }
const blobUrl = (u8, type) => { const u = URL.createObjectURL(new Blob([u8], { type: type || '' })); vwUrls.push(u); return u; };
async function viewFile(path) {
  if (!desk || !desk.fs) return;
  vwMount(); vwCleanup();
  const tok = vwTok, name = base(path), ext = extOf(name), t = VT[ext], b = $('vwBody');
  vw.querySelector('[data-vw=ext]').hidden = false; { const q = vw.querySelector('[data-tbpercorso]'); q.hidden = !(window.TABELLEESCE && window.TABELLEESCE.adatto(name)); q.dataset.tbpercorso = path; }
  if (vw.hidden) vwDietro = { y: window.scrollY || 0, el: document.activeElement };
  vwPath = path; vwImg = null; vwWide = true; vw.hidden = false; vwLayout(); vwZ.z = 1; vwZ.mostra(); vwSetDoc({ name, kind: kind(name), parts: [], page: 1, pages: 0 });
  $('vwName').textContent = name; vwInfo(kind(name)); b.style.removeProperty('--z'); b.scrollTop = 0;
  if (!t) { vwSetDoc({ name, kind: kind(name), parts: [], page: 1, pages: 0, done: true, note: 'formato non leggibile nell\'app' }); b.innerHTML = `<div class="vmsg"><p>Questo formato (${H(ext.toUpperCase() || 'senza estensione')}) non si legge dentro l'app. ${ext === 'ppt' ? 'Le slide in formato PowerPoint vecchio (.ppt) si aprono solo con PowerPoint o Keynote; se le salvi come .pptx o PDF le leggi qui.' : ''}</p><button type="button" class="btn pri" data-vw="ext">Apri con ${OS.app}</button></div>`; return; }
  b.innerHTML = '<p class="vmsg mut">Apertura…</p>';
  try {
    const stt = await desk.fs.stat(path);
    const lim = t === 'video' || t === 'audio' ? 400e6 : 150e6;
    if (stt.size > lim) { b.innerHTML = `<div class="vmsg"><p>Il file è grande (${Math.round(stt.size / 1e6)} MB): conviene aprirlo con ${OS.app}.</p><button type="button" class="btn pri" data-vw="ext">Apri con ${OS.app}</button></div>`; return; }
    vwInfo(kind(name) + ' · ' + (stt.size > 1e6 ? (stt.size / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(stt.size / 1e3)) + ' KB'));
    const u8 = await desk.fs.readFile(path);
    if (tok !== vwTok) return;
    if (t === 'pdf') { vwImp = window.PENNA ? window.PENNA.impronta(u8) : ''; await vwPdfOpen(u8, tok); }
    else if (t === 'img') { b.innerHTML = `<div class="vimg"><img alt="${H(name)}" src="${blobUrl(u8, MIME[ext])}" draggable="false"></div>`; const im = b.querySelector('img'); vwImg = z => { if (im.naturalWidth) im.style.cssText = `width:${Math.round(Math.min(im.naturalWidth, vwLargo()) * z)}px;max-width:none`; }; await new Promise(ok => { im.onload = im.onerror = ok; setTimeout(ok, 1500); }); if (tok !== vwTok) return; vwImg(1); }
    else if (t === 'txt' && ext === 'md') { await vwMd(new TextDecoder().decode(u8), name); }
    else if (t === 'txt') { const pre = document.createElement('pre'); pre.className = 'vtxt'; pre.textContent = new TextDecoder().decode(u8); b.innerHTML = ''; b.appendChild(pre); vwSetDoc({ name, kind: kind(name), parts: [pre.textContent.slice(0, 60000)], page: 1, pages: 1 }); }
    else if (t === 'audio') { b.innerHTML = `<div class="vmsg"><audio controls preload="metadata" src="${blobUrl(u8, MIME[ext])}"></audio><p class="small mut">Mentre ascolti puoi scrivere nella guida qui accanto.</p></div>`; }
    else if (t === 'video') { b.innerHTML = `<div class="vimg"><video controls preload="metadata" src="${blobUrl(u8, MIME[ext])}"></video></div>`; const v = b.querySelector('video'); v.onerror = () => { b.innerHTML = `<div class="vmsg"><p>Questo video non si riproduce qui.</p><button type="button" class="btn pri" data-vw="ext">Apri con ${OS.app}</button></div>`; }; }
    else if (t === 'docx') await vwDocx(u8, tok);
    else if (t === 'pptx') await vwPptx(u8, tok);
    if (tok === vwTok) { vwRestore(); if (t !== 'pdf' && vwDoc) { vwDoc.done = true; vwPage(); } window.dispatchEvent(new CustomEvent('vw-aperto', { detail: { path, tipo: t, imp: t === 'pdf' ? vwImp : '' } })); }
  } catch (er) {
    if (tok !== vwTok) return;
    if (vwDoc) { vwDoc.done = true; vwDoc.note = 'file non leggibile nell\'app'; vwPage(); }
    const m = String(er && er.message || er);
    b.innerHTML = `<div class="vmsg"><p>${m.startsWith('ENOENT') ? 'File non trovato: forse è stato spostato o rinominato.' : m.startsWith('EFBIG') ? 'Il file è troppo grande per leggerlo qui.' : m.includes('libreria') ? 'Non riesco a caricare il lettore: controlla la connessione e riprova.' : 'Non riesco a leggerlo qui (' + H(m.slice(0, 120)) + ').'}</p><button type="button" class="btn pri" data-vw="ext">Apri con ${OS.app}</button></div>`;
  }
}
/* Markdown (appunti salvati dalla chat) */
async function vwMd(text, name) {
  try { await loadJs('purify'); await loadJs('marked'); } catch (e) {}
  const b = $('vwBody'); b.innerHTML = '<div class="vdoc"><div class="vhost"></div></div>';
  const host = b.querySelector('.vhost'); host.classList.add('vmd');
  // nel lettore il testo resta nella pagina (non in una zona isolata): si seleziona per note ed evidenziazioni
  const fmv = window.MATEFUORI.proteggi(text); if (fmv.L.length) await window.MATEMATICA.carica();   // le formule non passano da Markdown
  if (window.marked && window.DOMPurify) host.innerHTML = window.DOMPurify.sanitize(window.marked.parse(fmv.t, { gfm: true }), { FORBID_TAGS: ['style', 'form', 'input', 'button', 'textarea', 'select', 'img', 'iframe'], FORBID_ATTR: ['style', 'color', 'bgcolor'] });
  else { host.style.whiteSpace = 'pre-wrap'; host.textContent = text; }
  if (window.marked && window.DOMPurify) window.MATEFUORI.rimetti(host, fmv.L);
  vwSetDoc({ name, kind: 'Appunti', parts: [text.slice(0, 60000)], page: 1, pages: 1, done: true });
}
function viewNote(name, text) {
  vwMount(); vwCleanup();
  vwPath = ''; vwImg = null; vw.hidden = false; vwLayout(); vwZ.z = 1; vwZ.mostra(); $('vwBody').style.removeProperty('--z');
  $('vwName').textContent = name; vwInfo('Appunti salvati nel tuo account'); $('vwBody').scrollTop = 0;
  vw.querySelector('[data-vw=ext]').hidden = true; vw.querySelector('[data-tbpercorso]').hidden = true;
  vwMd(text, name);
}

async function apriPdf(u8) {
  await loadJs('pdfw'); await loadJs('pdf');
  const lib = window.pdfjsLib; lib.GlobalWorkerOptions.workerSrc = LIBSRC.pdfw || LIB.pdfw;
  return lib.getDocument({ data: u8, isEvalSupported: false }).promise;
}
/* PDF: pagine disegnate quando entrano in vista */
async function vwPdfOpen(u8, tok) {
  const doc = await apriPdf(u8);
  if (tok !== vwTok) { doc.destroy(); return; }
  vwPdf = doc;
  vwInfo(($('vwInfo').textContent || '') + ' · ' + doc.numPages + (doc.numPages === 1 ? ' pagina' : ' pagine'));
  const b = $('vwBody');
  b.innerHTML = `<div class="vpdf">${Array.from({ length: doc.numPages }, (_, i) => `<div class="pg" data-n="${i + 1}"><span class="pgn">${i + 1}</span></div>`).join('')}</div>`;
  const p1 = await doc.getPage(1); vwPdf._ar = p1.getViewport({ scale: 1 }); 
  vwPdfLayout();
  (async () => {
    const parts = []; let tot = 0;
    const testi = [];
    for (let i = 1; i <= doc.numPages; i++) {
      if (tok !== vwTok) return;
      try { const tc = await (await doc.getPage(i)).getTextContent(); testi.push(tlTesto(tc.items)); if (tot < 120000) { const t = tc.items.map(x => x.str + (x.hasEOL ? '\n' : ' ')).join('').replace(/[ \t]+/g, ' ').trim(); parts.push(t); tot += t.length; } } catch (e) { testi.push(''); if (tot < 120000) parts.push(''); }
    }
    if (tok === vwTok) { vwSetDoc({ name: base(vwPath), kind: 'PDF', parts, testi, page: vwCurPage(), pages: doc.numPages }); window.dispatchEvent(new CustomEvent('vw-testi', { detail: { path: vwPath } })); }
  })();
}
function vwPdfLayout() {
  const b = $('vwBody'), doc = vwPdf; if (!doc || !b) return;
  b.style.setProperty('--ar', vwPdf._ar.height / vwPdf._ar.width); b.style.setProperty('--pw', vwLargo() * vwZ.z);
  if (vwIO) vwIO.disconnect();
  const tok = vwTok;
  vwIO = new IntersectionObserver(es => es.forEach(en => { en.target._vista = en.isIntersecting; if (en.isIntersecting) vwPdfDraw(en.target, tok); }), { root: b, rootMargin: '600px 0px' });
  b.querySelectorAll('.pg').forEach(pg => vwIO.observe(pg));
}
const vwScala = v1 => vwLargo() * vwZ.z / v1.width, vwDpr = () => Math.min(2, window.devicePixelRatio || 1);
// a gesto finito: le pagine in vista si ridisegnano alla misura giusta (durante il gesto si stira il disegno che c'è)
function vwRidisegna() { const b = $('vwBody'); if (vwPdf && b) b.querySelectorAll('.pg').forEach(pg => { if (pg._vista) vwPdfDraw(pg, vwTok); }); }
// testo di una pagina come lo strato di testo: i pezzi uno dopo l'altro, separati da uno spazio
const tlTesto = items => (items || []).filter(x => x && x.str && x.str.trim()).map(x => x.str).join(' ');
async function vwTesto(pg, page, v1, tok) {
  const tc = await page.getTextContent(); if (tok !== vwTok || pg.querySelector('.tl')) return;
  // il testo sta alla misura vera della pagina e si ingrandisce con lei: note ed evidenziazioni non si rifanno mai
  const S = window.LETTURA ? window.LETTURA.strato(tc.items, v1.height, 1) : [];
  const tl = document.createElement('div'); tl.className = 'tl'; tl.style.cssText = `width:${v1.width}px;height:${v1.height}px;--w1:${v1.width}`; tl.setAttribute('aria-label', 'Testo della pagina ' + pg.dataset.n);
  S.forEach((x, i) => { if (i) tl.append(' '); const sp = document.createElement('span'); sp.textContent = x.t; sp.style.cssText = `left:${x.left}px;top:${x.top}px;font-size:${x.size}px;width:${x.width}px;height:${x.height}px`; tl.append(sp); });
  pg.dataset.vuota = S.length ? '' : '1';
  pg.appendChild(tl);
  window.dispatchEvent(new CustomEvent('vw-pagina', { detail: { path: vwPath, n: +pg.dataset.n, vuota: !S.length } }));
}
// file lunghi: si tengono disegnate solo le pagine vicine a quella che si legge
function vwPdfAlleggerisci(cur) {
  const b = $('vwBody'); if (!b || !vwPdf || !window.LETTURA) return;
  const tieni = new Set(window.LETTURA.vicine(cur, vwPdf.numPages, vwZ.z > 1.5 ? 2 : Math.max(4, Math.ceil((b.clientHeight + 1200) / Math.max(60, vwLargo() * vwZ.z)))));
  b.querySelectorAll('.pg[data-w]').forEach(pg => { if (pg.dataset.w && !tieni.has(+pg.dataset.n)) { pg.dataset.w = ''; pg._via = true; pg.querySelectorAll('canvas').forEach(x => { x.width = x.height = 0; x.remove(); }); pg.querySelectorAll('.tl,.pn').forEach(x => x.remove()); } });
}
// Il disegno di tutta la pagina non passa gli 8 milioni di punti: oltre, la parte che si vede ha un disegno suo, sempre nitido
const VWPUNTI = 8e6;
async function vwPdfDraw(pg, tok) {
  if (!vwPdf || pg._fa) { pg._rifai = true; return; } pg._fa = true; pg._rifai = pg._via = false; pg.dataset.w = pg.dataset.w || '0';
  vwPdfAlleggerisci(+pg.dataset.n);
  try {
    const page = await vwPdf.getPage(+pg.dataset.n); if (tok !== vwTok || pg._via) return;
    const v1 = page.getViewport({ scale: 1 }); pg.style.setProperty('--ar', v1.height / v1.width); pg._mis = [v1.width, v1.height, page.rotate || 0]; if (window.PENNAUI) window.PENNAUI.pagina(pg);
    if (!pg.querySelector('.tl')) { try { await vwTesto(pg, page, v1, tok); } catch (e) { /* senza testo: resta l'immagine */ } }
    if (pg._via) return;
    const vuole = vwScala(v1) * vwDpr(), s = Math.min(vuole, Math.sqrt(VWPUNTI / (v1.width * v1.height))), ha = +pg.dataset.w;
    if (!(ha >= s * 0.99 && ha <= s * 1.8)) {
      const vp = page.getViewport({ scale: s }), c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
      await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise; if (tok !== vwTok || pg._via) return;
      const old = pg.querySelector('canvas:not(.det)'); if (old) { old.width = old.height = 0; old.remove(); } pg.insertBefore(c, pg.firstChild); pg.dataset.w = s;
    }
    await vwDettaglio(pg, page, v1, vuole, s, tok);
  } catch (e) { pg.dataset.w = ''; } finally { pg._fa = false; if (pg._via) pg.querySelectorAll('canvas,.tl,.pn').forEach(x => x.remove()); if (pg._rifai && tok === vwTok) { pg._rifai = false; vwPdfDraw(pg, tok); } }
}
async function vwDettaglio(pg, page, v1, vuole, s, tok) {
  const old = pg.querySelector('canvas.det'), leva = () => { if (old) { old.width = old.height = 0; old.remove(); } }; if (vuole <= s * 1.02) return leva();
  const B = $('vwBody').getBoundingClientRect(), r = pg.getBoundingClientRect(), M = 120, k = vuole / (r.width / v1.width), x0 = Math.max(0, B.left - M - r.left), y0 = Math.max(0, B.top - M - r.top), x1 = Math.min(r.width, B.right + M - r.left), y1 = Math.min(r.height, B.bottom + M - r.top);
  if (!(x1 > x0 && y1 > y0)) return leva(); const qui = [x0, y0, x1, y1, r.width].map(Math.round).join(); if (old && old.dataset.q === qui) return;
  const c = document.createElement('canvas'), vp = page.getViewport({ scale: vuole }), ox = Math.round(x0 * k), oy = Math.round(y0 * k); c.className = 'det'; c.dataset.q = qui; c.width = Math.round((x1 - x0) * k); c.height = Math.round((y1 - y0) * k);
  c.style.cssText = `left:${x0 / r.width * 100}%;top:${y0 / r.height * 100}%;width:${(x1 - x0) / r.width * 100}%;height:${(y1 - y0) / r.height * 100}%`;
  await page.render({ canvasContext: c.getContext('2d'), viewport: vp, transform: [1, 0, 0, 1, -ox, -oy] }).promise; if (tok !== vwTok) return; leva(); pg.insertBefore(c, pg.querySelector('.tl') || null);
}
// scorrendo da ingranditi: la parte nuova che si vede diventa nitida
function vwDettagli() { if (vwPdf && vwZ && (vwZ.z > 1 || $('vwBody').querySelector('canvas.det'))) vwRidisegna(); }
/* Word: convertito in HTML, ripulito, mostrato in una zona isolata */
async function vwDocx(u8, tok) {
  await loadJs('mammoth'); await loadJs('purify');
  const r = await window.mammoth.convertToHtml({ arrayBuffer: u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength) });
  if (tok !== vwTok) return;
  const clean = window.DOMPurify.sanitize(r.value, { FORBID_TAGS: ['style', 'form', 'input', 'button', 'textarea', 'select', 'option'], FORBID_ATTR: ['style', 'color', 'bgcolor'] });
  const b = $('vwBody'); b.innerHTML = '<div class="vdoc"><div class="vhost"></div></div>';
  const sh = b.querySelector('.vhost'); sh.classList.add('vdocx');
  sh.innerHTML = `<style>.vdocx{display:block;font-size:calc(17px * var(--z,1));line-height:1.6;color:inherit}.vdocx img{max-width:100%;height:auto}.vdocx table{border-collapse:collapse}.vdocx td,.vdocx th{border:1px solid color-mix(in srgb,currentColor 25%,transparent);padding:4px 8px}.vdocx h1,.vdocx h2,.vdocx h3{line-height:1.2}</style>` + clean;
  if (!clean.trim()) b.innerHTML = '<p class="vmsg mut">Il documento sembra vuoto.</p>';
  const tx = new DOMParser().parseFromString(clean, 'text/html').body; tx.querySelectorAll('p,li,h1,h2,h3,h4,tr').forEach(e => e.append('\n'));
  if (tok === vwTok) vwSetDoc({ name: base(vwPath), kind: 'Word', parts: [tx.textContent.replace(/\n{3,}/g, '\n\n').slice(0, 60000)], page: 1, pages: 1 });
}
// il testo di un file, pagina per pagina, senza aprirlo nel lettore (web/chatlegge.js)
async function testoFile(nome, u8) {
  const t = VT[extOf(nome)];
  if (t === 'txt') return [new TextDecoder().decode(u8).slice(0, 400000)];
  if (t === 'pdf') { const doc = await apriPdf(u8.slice()), P = []; try { for (let i = 1; i <= Math.min(doc.numPages, 1500); i++) { const tc = await (await doc.getPage(i)).getTextContent(); P.push(tc.items.map(x => x.str + (x.hasEOL ? '\n' : ' ')).join('').replace(/[ \t]+/g, ' ').trim()); } } finally { doc.destroy(); } return P; }
  if (t === 'docx') { await loadJs('mammoth'); return [(await window.mammoth.extractRawText({ arrayBuffer: u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength) })).value]; }
  if (t === 'pptx') { await loadJs('zip'); const zip = await window.JSZip.loadAsync(u8), N = Object.keys(zip.files).filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a, b) => +a.match(/\d+/)[0] - +b.match(/\d+/)[0]), P = []; for (const n of N) { const xml = new DOMParser().parseFromString(await zip.file(n).async('string'), 'application/xml'); P.push([...xml.getElementsByTagNameNS('*', 'p')].map(p => [...p.getElementsByTagNameNS('*', 't')].map(x => x.textContent).join('')).filter(x => x.trim()).join('\n')); } return P; }
  throw new Error('senza testo');
}
/* PowerPoint (.pptx): testo, immagini e note del relatore di ogni slide */
async function vwPptx(u8, tok) {
  await loadJs('zip');
  const zip = await window.JSZip.loadAsync(u8);
  const names = Object.keys(zip.files).filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a, b) => +a.match(/\d+/)[0] - +b.match(/\d+/)[0]);
  const dp = new DOMParser(), out = [], txt = [];
  const paras = xml => [...xml.getElementsByTagNameNS('*', 'p')].map(p => [...p.getElementsByTagNameNS('*', 't')].map(t => t.textContent).join('')).filter(x => x.trim());
  for (let i = 0; i < names.length; i++) {
    if (tok !== vwTok) return;
    const n = names[i], xml = dp.parseFromString(await zip.file(n).async('string'), 'application/xml');
    const ps = paras(xml), imgs = []; let notes = [];
    const rf = zip.file(n.replace('slides/', 'slides/_rels/') + '.rels');
    if (rf) {
      const rels = dp.parseFromString(await rf.async('string'), 'application/xml');
      for (const r of rels.getElementsByTagNameNS('*', 'Relationship')) {
        const ty = r.getAttribute('Type') || '', tg = r.getAttribute('Target') || '', path = 'ppt/' + tg.replace(/^\.\.\//, '').replace(/^\/ppt\//, '');
        if (/\/image$/.test(ty)) { const e = extOf(tg); if (MIME[e] && zip.file(path)) imgs.push(blobUrl(await zip.file(path).async('uint8array'), MIME[e])); }
        else if (/\/notesSlide$/.test(ty) && zip.file(path)) { notes = paras(dp.parseFromString(await zip.file(path).async('string'), 'application/xml')).filter(x => !/^\d+$/.test(x.trim())); }
      }
    }
    txt.push(ps.join('\n') + (notes.length ? '\nNote del relatore: ' + notes.join(' ') : ''));
    out.push(`<article class="vsl"><h4>Slide ${i + 1}${ps[0] ? ' · ' + H(ps[0]) : ''}</h4>${ps.length > 1 ? `<ul>${ps.slice(1).map(x => `<li>${H(x)}</li>`).join('')}</ul>` : ''}
      ${imgs.length ? `<div class="vsimg">${imgs.map(u => `<img alt="" src="${u}">`).join('')}</div>` : ''}
      ${notes.length ? `<details><summary>Note del relatore</summary><p>${notes.map(H).join('<br>')}</p></details>` : ''}</article>`);
  }
  if (tok !== vwTok) return;
  vwInfo(($('vwInfo').textContent || '') + ' · ' + names.length + ' slide');
  vwSetDoc({ name: base(vwPath), kind: 'Slide', parts: txt, page: 1, pages: names.length });
  $('vwBody').innerHTML = names.length ? `<div class="vppt">${out.join('')}</div>` : '<p class="vmsg mut">Nessuna slide trovata.</p>';
}

/* =================================================================
   CHAT CON CLAUDE dentro l'app: vede il file aperto e la pagina
   ================================================================= */
function fileCtx() {
  if (!vwDoc || !vw || vw.hidden) return null;
  const P = vwDoc.parts || [], n = Math.max(1, Math.min(vwDoc.page || 1, P.length || 1)), cur = (P[n - 1] || '').slice(0, 6000);
  let ctxT = '', budget = 24000;
  const order = []; for (let d = 1; d < P.length; d++) { if (n - 1 - d >= 0) order.push(n - 1 - d); if (n - 1 + d < P.length) order.push(n - 1 + d); }
  const pick = new Set(); for (const i of order) { const l = Math.min(P[i].length, 1500); if (budget - l < 0) break; budget -= l; pick.add(i); }
  ctxT = P.map((t, i) => pick.has(i) ? `[${vwDoc.kind === 'Slide' ? 'slide' : 'pagina'} ${i + 1}] ${t.slice(0, 1500)}` : '').filter(Boolean).join('\n');
  return { name: vwDoc.name, kind: vwDoc.kind, page: n, pages: vwDoc.pages || P.length, unit: vwDoc.kind === 'Slide' ? 'slide' : P.length > 1 ? 'pagina' : '', cur, rest: ctxT, ready: P.length > 0 || !!vwDoc.done, note: vwDoc.note || '' };
}
const chatCtx = () => { if (!E[ORDER[0]]) return { ex: '', topic: '', file: fileCtx() }; const S = rec(); return { ex: E[S.ex] ? E[S.ex].n : '', topic: S.tipo === 'u' ? unitT(S.ex, S.u) : S.tipo === 'set' ? 'ripasso settimanale' : 'ripasso finale e simulazione d\'esame', file: fileCtx() }; };
const ctxKey = c => c.ex + '|' + c.topic + '|' + (c.file ? c.file.name + '#' + c.file.page + '#' + c.file.ready : '');
/* ---------- chat nativa dentro l'app ---------- */
LIB.marked = 'https://cdnjs.cloudflare.com/ajax/libs/marked/12.0.2/marked.min.js';
const CH = L.chatStore, CV = window.CONVERSAZIONI;   // CH: i file salvati dalla chat; CV: le conversazioni (web/chatdati.js)
const chd = () => { const d = CH.data; if (!Array.isArray(d.list)) d.list = []; if (!d.c || typeof d.c !== 'object') d.c = {}; if (!Array.isArray(d.files)) d.files = []; return d; };
const cuid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
let chatEl = null, chCur = null, chBusy = false, chCtl = null, chCtxOn = true, chPub = false, chImg = 'auto', chSugAI = null, chSugKey = '', chSugBusy = false, chSugCtl = null, chSugT = 0, chLim = null, webBroken = false;
// senza file e senza argomento della sessione: idee dagli esami dell'utente (titoli degli argomenti), altrimenti frasi neutre
const CHIPS_NEUTRE = ['Spiegami un concetto che non mi è chiaro', 'Interrogami su un argomento che ho studiato', 'Aiutami a organizzare il ripasso di oggi', 'Trova l\'errore nel mio ragionamento'];
function chips0() {
  const titoli = [];
  for (const id of ORDER) { if (PI.exStatus && PI.exStatus(id) === 'passed') continue; for (const u of (E[id] && E[id].u) || []) if (u && u[0] && titoli.length < 6) titoli.push(u[0]); }
  if (!titoli.length) return CHIPS_NEUTRE;
  const a = titoli[0], b = titoli[1];
  return [`Spiegami «${a}» come se fossi all'orale`, b ? `Qual è la differenza più importante tra «${a}» e «${b}»?` : `Fammi una domanda d'esame su «${a}»`, `Interrogami su «${titoli[titoli.length - 1]}»`, CHIPS_NEUTRE[2]];
}
const MDCSS = `:host{display:block;color:inherit;font:15.5px/1.6 Inter,system-ui,sans-serif}
p{margin:.5em 0}h1,h2,h3,h4{font-family:Sora,Inter,sans-serif;line-height:1.2;margin:.9em 0 .35em}h1{font-size:1.25em}h2{font-size:1.15em}h3{font-size:1.05em}
ul,ol{padding-left:1.3em;margin:.4em 0}li{margin:.15em 0}a{color:var(--eo)}code{font:.9em ui-monospace,Menlo,monospace;background:color-mix(in srgb,currentColor 10%,transparent);padding:.1em .3em;border-radius:5px}
pre{overflow:auto;background:color-mix(in srgb,currentColor 8%,transparent);padding:10px;border-radius:8px}pre code{background:none;padding:0}
table{border-collapse:collapse;display:block;overflow:auto}td,th{border:1px solid color-mix(in srgb,currentColor 22%,transparent);padding:4px 8px;text-align:left}
blockquote{margin:.5em 0;padding-left:10px;border-left:3px solid color-mix(in srgb,currentColor 30%,transparent)}
:first-child{margin-top:0}:last-child{margin-bottom:0}`;
function mdInto(host, text) {
  const sh = host.shadowRoot || host.attachShadow({ mode: 'open' }), MF = window.MATEFUORI, fm = MF.proteggi(text);
  if (fm.L.length && !window.katex) window.MATEMATICA.carica().then(ok => { if (ok && host.isConnected) mdInto(host, text); });
  if (window.marked && window.DOMPurify) {
    sh.innerHTML = `<style>${MDCSS}</style>` + window.DOMPurify.sanitize(window.marked.parse(fm.t, { gfm: true }), { FORBID_TAGS: ['style', 'form', 'input', 'button', 'textarea', 'select', 'img', 'iframe'], FORBID_ATTR: ['style', 'color', 'bgcolor'] });
    MF.rimetti(sh, fm.L);
    sh.querySelectorAll('a').forEach(a => { if (!/^https:\/\//i.test(a.getAttribute('href') || '')) a.removeAttribute('href'); else { a.target = '_blank'; a.rel = 'noopener'; } });
  } else { sh.innerHTML = `<style>${MDCSS}:host{white-space:pre-wrap}</style>`; sh.append(document.createTextNode(text)); }
}
const chConv = () => (chCur && CV.corpo(chCur)) || null, chVoce = () => chCur && CV.voce(chCur);
// dove sta la conversazione: il suo esame o lavoro; una nuova nasce dove sei
function chQui() { const h = location.hash, k = window.PAGINA_LAVORO && /^#(esame|progetto|percorso|tesi|concorso)\//.test(h) ? window.PAGINA_LAVORO.corrente() : ''; if (k) return k; if (/^#(sessione|studio)/.test(h) || (chCtxOn && fileCtx())) { const S = rec(); return (E[S.ex] && E[S.ex].padre) || S.ex; } return ''; }
let chCasaNuova = null;   // «Nuova conversazione» dalla scheda di un esame: nasce lì
const chCasa = () => { const v = chVoce(); return v ? v.ex : chCasaNuova != null ? chCasaNuova : chQui(); };
// l'esame a cui vanno carte ed errori: quello della conversazione, se c'è, altrimenti quello della sessione
function chEs() { const S = rec(), k = chCasa(), L0 = k && window.ESAME ? window.ESAME.idsDi(k) : []; return !k || L0.includes(S.ex) || !L0.length ? { ex: S.ex, u: S.tipo === 'u' ? S.u : null } : { ex: L0[0], u: null }; }
/* ---------- file salvati dalla chat ---------- */
const slug = t => String(t).replace(/[\/\\:*?"<>|#\n\r\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) || 'appunti';
async function chWrite(title, md) {
  const S = rec(), d = chd(), day = PI.today(), f = chCtxOn ? fileCtx() : null;
  const head = `# ${title}\n\n*${E[S.ex] ? E[S.ex].n + ' · ' : ''}${day.split('-').reverse().join('/')}${f ? ' · dal file «' + f.name + '»' + (f.pages > 1 ? ', ' + f.unit + ' ' + f.page : '') : ''}*\n\n`;
  const text = head + md + '\n';
  const rec0 = { id: cuid(), name: `${day} - ${slug(title)}.md`, ex: S.ex, at: new Date().toISOString() };
  if (desk && desk.fs && fsOk) {
    try {
      const dir = exDir(S.ex) + '/APPUNTI SESSIONI/Chat';
      await desk.fs.mkdir(dir, { recursive: true });
      let name = rec0.name, i = 2;
      while (await desk.fs.exists(dir + '/' + name)) name = rec0.name.replace(/\.md$/, ` (${i++}).md`);
      await desk.fs.writeFile(dir + '/' + name, text, 'utf8');
      rec0.name = name; rec0.path = dir + '/' + name;
    } catch (e) { chFlash('Non riesco a scrivere nella cartella: lo salvo nel tuo account.'); }
  }
  if (!rec0.path) {
    rec0.text = text.slice(0, 40000);
    let tot = d.files.reduce((n, x) => n + (x.text ? x.text.length : 0), 0) + rec0.text.length;
    while (tot > 120000) { const old = [...d.files].reverse().find(x => x.text); if (!old) break; tot -= old.text.length; d.files = d.files.filter(x => x !== old); }
  }
  d.files.unshift(rec0); d.files = d.files.slice(0, 100);
  chSave(); chRenderFiles();
  chFlash(rec0.path ? 'Salvato in ' + base(exDir(S.ex)) + '/APPUNTI SESSIONI/Chat. Lo trovi in «File».' : 'Salvato nel tuo account: lo trovi in «File».');
  if (fsOk && cwd && rec0.path && rec0.path.startsWith(cwd)) { fsOpen(cwd).then(fsRender); }
  return rec0;
}
function chSaveFile(q, answer) { chWrite(q.replace(/\s+/g, ' ').slice(0, 80) || 'Risposta dell\'IA', answer); }
function chSaveConv() {
  const c = chConv(); if (!c || !c.m.length) { chFlash('La conversazione è vuota.'); return; }
  chWrite('Chat · ' + ((chVoce() || {}).t || 'conversazione'), c.m.map(m => m.r === 'user' ? `## ❓ ${m.c.replace(/\n+/g, ' ')}` : m.c + (m.src && m.src.length ? '\n\nFonti: ' + m.src.map(x => `[${x.title || x.url}](${x.url})`).join(' · ') : '')).join('\n\n'));
}
function chRenderFiles() {
  const box = $('chFiles'); if (!box || box.hidden) return;
  const fs0 = chd().files, t = PI.today();
  const today = fs0.filter(x => String(x.at).slice(0, 10) === t), prev = fs0.filter(x => String(x.at).slice(0, 10) !== t);
  const row = x => `<div class="chf"><button type="button" class="o" data-f="open" data-id="${H(x.id)}" title="Apri nel lettore">📝 ${H(x.name.replace(/^\d{4}-\d\d-\d\d - /, ''))}</button><span class="small mut">${H(E[x.ex] ? E[x.ex].k : '')}</span>${x.path ? `<button type="button" class="x" data-f="show" data-id="${H(x.id)}" aria-label="Mostra in ${OS.fm}" title="Mostra in ${OS.fm}">↗</button>` : ''}<button type="button" class="x" data-f="del" data-id="${H(x.id)}" aria-label="Togli dall'elenco" title="Togli dall'elenco (il file resta nella cartella)">×</button></div>`;
  box.innerHTML = `<div class="row"><button type="button" class="btn sm pri" data-f="all" data-id="">Salva questa chat come file</button><button type="button" class="btn sm" data-condividi="ch:?">Condividi la conversazione</button></div>` +
    (today.length ? `<p class="small"><b>Di questa sessione</b></p>${today.map(row).join('')}` : '<p class="small mut">Oggi non hai ancora salvato file: usa «Salva file» sotto una risposta.</p>') +
    (prev.length ? `<p class="small"><b>Prima</b></p>${prev.slice(0, 30).map(row).join('')}` : '');
}
const chSave = () => { chd(); CH.save(); };   // solo i file salvati: le conversazioni si salvano una per una
function chatMount() {
  const fab = document.createElement('button');
  fab.type = 'button'; fab.id = 'chatFab'; fab.className = 'rv'; fab.title = 'Chiedi all\'IA'; fab.setAttribute('aria-label', 'Apri la chat con l\'IA'); fab.setAttribute('aria-expanded', 'false');
  fab.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path fill="currentColor" d="M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm3 6.5a1.5 1.5 0 1 0 0 .01zm5 0a1.5 1.5 0 1 0 0 .01zm5 0a1.5 1.5 0 1 0 0 .01z"/></svg>';
  fab.insertAdjacentHTML('beforeend', `<span class="rt">Chiedi all'IA</span>`);
  // sta nella barra fissa, mai sopra la pagina: in fondo al menu, in alto sul telefono, nella testata del lettore quando copre tutto;
  // durante le simulazioni d'esame è nascosto (html.in-prova, web/lab.css)
  const metti = () => {
    const v = $('viewer'), stretto = window.matchMedia && window.matchMedia('(max-width:700px)').matches;
    const su = v && !v.hidden && (stretto || v.classList.contains('full')) && v.querySelector('header'), b = su || (stretto ? $('railTop') : document.querySelector('#rail .rgiu')) || document.body;
    if (fab.parentNode === b && (su || b.firstElementChild === fab)) return;
    const f = document.activeElement === fab; if (su) b.appendChild(fab); else b.prepend(fab); if (f) fab.focus({ preventScroll: true });
  };
  window.CHATFAB = { metti }; document.body.appendChild(fab); metti(); window.addEventListener('resize', metti);
  chatEl = document.createElement('section');
  chatEl.id = 'chatPanel'; chatEl.hidden = true; chatEl.setAttribute('aria-label', 'Chat con l\'IA');
  chatEl.innerHTML = `<header><b>Chiedi all'IA</b><span class="chuse" id="chUse"></span><span class="sp"></span><button type="button" class="x" id="chatX" aria-label="Chiudi la chat">×</button></header>
    <div class="chstr"><button type="button" class="btn sm" id="chNew">Nuova</button><button type="button" class="btn sm" id="chHist" aria-expanded="false">Conversazioni</button><button type="button" class="btn sm" id="chFilesB" aria-expanded="false" title="File salvati dalla chat">File</button><button type="button" class="btn sm" data-foglio="">Apri un foglio</button></div>
    <div class="chtit" id="chTit" hidden></div>
    <ul class="chhist" id="chList" hidden></ul>
    <div class="chhist" id="chFiles" hidden></div>
    <div class="chmsgs" id="chMsgs"></div>
    <div class="chsug" id="chSug" hidden></div>
    <div class="tubar" id="tuBar"></div>
    <div class="chcomp" data-arrsuo="1"><div class="chleg" id="chLeg"><span class="small mut">All'IA arriva:</span>
    <div class="chctx" id="chCtx" hidden><span id="chCtxT"></span><button type="button" class="chip" id="chImg" aria-pressed="false" title="Manda all'IA l'immagine della pagina, utile per figure e schemi">📷 Pagina</button><button type="button" class="x" id="chCtxX" aria-label="Non usare il file" title="Usa o ignora il file aperto">×</button></div>
    <span id="chMat"></span></div><div id="chIstr"></div><div id="chMenz" hidden></div><textarea id="chQ" rows="1" placeholder="Chiedi qualsiasi cosa…" aria-label="Messaggio per l'IA"></textarea>
      <div class="chbar"><button type="button" class="chip" id="chPub" aria-pressed="false" title="L'IA cerca articoli su PubMed e li cita">🔬 Articoli</button><button type="button" class="chip" id="chIdea" aria-pressed="false">💡 Idee</button><span class="sp"></span>
      <button type="button" class="chsend" id="chSend" aria-label="Invia" disabled>↑</button></div>
      <p class="small mut" id="chFoot" aria-live="polite"></p></div>`;
  document.body.appendChild(chatEl);
  fab.onclick = () => chatToggle();
  $('chatX').onclick = () => chatToggle(false);
  $('chNew').onclick = () => { if (chCtl) chCtl.abort(); chCur = null; chCasaNuova = null; chRenderAll(); $('chQ').focus(); };
  $('chFilesB').onclick = () => { const l = $('chFiles'), o = l.hidden; l.hidden = !o; $('chFilesB').setAttribute('aria-expanded', String(o)); if (o) { $('chList').hidden = true; chRenderFiles(); } };
  $('chFiles').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.f === 'all') { chSaveConv(); return; } const f = chd().files.find(x => x.id === b.dataset.id); if (!f) return;
    if (b.dataset.f === 'open') { if (f.path && desk && desk.fs) viewFile(f.path); else if (f.text) viewNote(f.name, f.text); else chFlash('Questo file si apre nell\'app installata.'); }
    if (b.dataset.f === 'show' && f.path && desk && desk.shell) desk.shell.showItemInFolder(f.path).catch(() => chFlash('File non trovato: forse è stato spostato.'));
    if (b.dataset.f === 'del') { if (b.dataset.arm !== '1') { b.dataset.arm = '1'; b.textContent = 'Togli?'; return; } const d = chd(); d.files = d.files.filter(x => x !== f); chSave(); chRenderFiles(); } });
  $('chHist').onclick = () => { $('chFiles').hidden = true; const l = $('chList'), o = l.hidden; l.hidden = !o; $('chHist').setAttribute('aria-expanded', String(o)); if (o) chRenderList(); };
  $('chList').addEventListener('click', e => { const b = e.target.closest('[data-o]'); if (b) chApri(b.dataset.o); });
  $('chCtxX').onclick = () => { chCtxOn = !chCtxOn; chSugAI = null; chSugKey = ''; chRenderCtx(); chRenderSug(); chRenderMsgs(); };
  $('chImg').onclick = () => { chImg = $('chImg').getAttribute('aria-pressed') === 'true' ? 'off' : 'on'; chRenderCtx(); };
  $('chPub').onclick = () => { chPub = !chPub; $('chPub').setAttribute('aria-pressed', String(chPub)); };
  $('chIdea').onclick = () => { const b = $('chIdea'); b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); chRenderSug(); };
  const q = $('chQ');
  q.addEventListener('input', () => { q.style.height = 'auto'; q.style.height = Math.min(180, q.scrollHeight) + 'px'; chSync(); });
  q.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); chSubmit(); } });
  $('chSend').onclick = chSubmit;
  chatEl.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !chatEl.contains(b)) return;
    if (b.dataset.more) { chGenSug(true); return; }
    if (b.dataset.chriprova && chConv() && !chBusy) { const m = chConv().m; chSend(m[m.length - 1].c, true); return; }
    if (b.dataset.chip) { if (!chBusy) { $('chIdea').setAttribute('aria-pressed', 'false'); chSend(b.dataset.chip); } return; }
    const a = b.dataset.a, box = b.closest('.cha'), c = chConv(); if (!a || !box || !c) return;
    const i = +box.dataset.i, m = c.m[i], uq = (c.m.slice(0, i).reverse().find(x => x.r === 'user') || {}).c || '';
    const S = chEs();
    if (a === 'copy') navigator.clipboard.writeText(m.c).then(() => chFlash('Risposta copiata.'), () => chFlash('Non riesco a copiare.'));
    if (a === 'card') { PI.addCard(uq.slice(0, 600), m.c.replace(/[#*_`>]/g, '').slice(0, 1500), S.ex, S.u); chFlash('Salvata tra le flashcard di ' + E[S.ex].k + '.'); }
    if (a === 'weak') { PI.addWeak(uq.slice(0, 300), S.ex); chFlash('Aggiunto all\'archivio degli errori.'); }
    if (a === 'file') chSaveFile(uq, m.c + (m.src && m.src.length ? '\n\n## Fonti\n\n' + m.src.map(x => `- [${x.title || x.url}](${x.url})`).join('\n') : ''));
    if (a === 'foglio' && window.FOGLIOUI) window.FOGLIOUI.dallaChat(m.c);
    if (a === 'arg' && window.CHATUI) window.CHATUI.argomento(chCur, i);
    if (a === 'retry' && !chBusy) { c.m.splice(i, 1); chSend(uq, true); }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !chatEl.hidden && chatEl.contains(document.activeElement)) chatToggle(false); });
  window.addEventListener('chat-elenco', () => { if (!chatEl || chatEl.hidden) return; if (chCur && !CV.voce(chCur) && !chBusy) { chCur = null; chRenderMsgs(); } chRenderTit(); if (!$('chList').hidden) chRenderList(); });
}
let chFlT = 0;
function chFlash(t) { const f = $('chFoot'); f.textContent = t; clearTimeout(chFlT); chFlT = setTimeout(() => { f.textContent = chFootTxt(); }, 4000); }
const USEK = 'chat-uso-5h';
const useLog = () => { try { const a = JSON.parse(localStorage.getItem(USEK) || '[]'); return Array.isArray(a) ? a.filter(t => Date.now() - t < 5 * 36e5) : []; } catch (e) { return []; } };
const useAdd = () => { const a = useLog(); a.push(Date.now()); try { localStorage.setItem(USEK, JSON.stringify(a.slice(-500))); } catch (e) {} chUse(); };
function chUse() { const el = $('chUse'); if (!el) return; const n = useLog().length; el.textContent = n + (n === 1 ? ' domanda' : ' domande') + ' · 5 h'; el.title = n + ' domande fatte all\'IA da questa app nelle ultime 5 ore, su questo dispositivo.'; }
const chFootTxt = () => !L.sample ? 'Per la chat serve un\'IA collegata: la colleghi da Impostazioni › IA.' : 'L\'IA può sbagliare: verifica i punti importanti.';
async function chatToggle(on) {
  const open = on == null ? chatEl.hidden : on;
  chUse();
  chatEl.hidden = !open; $('chatFab').setAttribute('aria-expanded', String(open)); $('chatFab').classList.toggle('on', open);
  document.documentElement.classList.toggle('chat-open', open);
  if (vwPdf && vw && !vw.hidden) setTimeout(vwPdfLayout, 60);
  if (!open) return;
  chRenderAll(); $('chQ').focus();
  loadJs('purify').then(() => loadJs('marked')).then(() => chRenderMsgs()).catch(() => {});
  if (!chLim && L.sample && L.sample.limits) { try { chLim = await L.sample.limits(); } catch (e) { chLim = {}; } chRenderCtx(); $('chPub').hidden = !(chLim && chLim.tools); }
  chGenSugSoon();
}
const chCtx = () => { const c = chatCtx(), k = chCasa(), S = rec(); if (!chCtxOn) c.file = null; if (k && k !== ((E[S.ex] && E[S.ex].padre) || S.ex)) { c.ex = CHCASE(k) || c.ex; c.topic = ''; } return c; };
const CHCASE = k => (window.CHATUI ? window.CHATUI.nome(k) : E[k] ? E[k].n : '');
// il titolo e la casa della conversazione aperta
function chRenderTit() { const b = $('chTit'), v = chVoce(); if (!b) return; b.hidden = !v; if (v) b.innerHTML = `<span class="small"><span class="mut" translate="no">${H(CHCASE(v.ex) || (window.I18N ? window.I18N.t('Conversazioni') : 'Conversazioni'))} ›</span> <b translate="no">${H(v.t)}</b></span><button type="button" class="lnk small" data-cva="menu:${H(v.id)}">Cambia</button>`; }
async function chApri(id) { if (chBusy) { chFlash('Aspetta la fine della risposta, oppure fermala.'); return false; } const c = await CV.carica(id).catch(() => null); if (!c) { chFlash('Questa conversazione non si apre: riprova.'); return false; } chCur = id; $('chList').hidden = true; $('chHist').setAttribute('aria-expanded', 'false'); if (chatEl.hidden) await chatToggle(true); else chRenderAll(); if (window.TUTORUI) window.TUTORUI.render(); return true; }
function chRenderCtx() {
  const f = fileCtx(), box = $('chCtx');
  if (!f) { box.hidden = true; if (window.CHATLEGGE) window.CHATLEGGE.disegna(); return; }
  box.hidden = false; box.classList.toggle('off', !chCtxOn);
  $('chCtxT').textContent = '📄 ' + f.name + (f.unit && f.pages > 1 ? ' · ' + f.unit + ' ' + f.page + '/' + f.pages : '');
  if (window.CHATLEGGE) window.CHATLEGGE.disegna();
  const canImg = !!(chLim && chLim.images) && vwPdf;
  $('chImg').hidden = !canImg || !chCtxOn;
  $('chImg').setAttribute('aria-pressed', String(chImgOn(f)));
}
const chImgOn = f => chImg === 'on' || (chImg === 'auto' && f && f.ready && (f.cur || '').length < 250);
function chRenderList() {
  const V = CV.voci().filter(v => !v.arc).slice(0, 12);
  $('chList').innerHTML = (V.length ? V.map(x => `<li><button type="button" class="o" data-o="${H(x.id)}" translate="no">${x.fis ? '★ ' : ''}${H(x.t || 'Conversazione')}</button><span class="small mut" translate="no">${H(CHCASE(x.ex))}</span></li>`).join('') : '<li class="small mut">Ancora nessuna conversazione.</li>') + '<li><a class="btn sm" href="#conversazioni">Tutte le conversazioni</a></li>';
}
function chSuggestions() {
  const f = chCtxOn ? fileCtx() : null, S = rec();
  if (chSugAI && chSugAI.length) return chSugAI.slice(0, 5);
  if (f) { const w = f.unit === 'slide' ? 'questa slide' : f.pages > 1 ? 'questa pagina' : 'questo documento'; return [`Interrogami su ${w}`, `Fammi spiegare a te ${w}`, `Trova l'errore nel mio ragionamento su ${w}`, `Spiegami ${w} con parole semplici`, `Quali sono i concetti chiave di ${w} da sapere per l'esame?`, `Collega ${w} con il resto dell'argomento`, `Fammi 3 domande d'esame su ${w}`, `Scioglimi le sigle e i termini tecnici di ${w}`]; }
  const t = S.tipo === 'u' ? unitT(S.ex, S.u) : '';
  if (t) return [`Riassumimi in 5 punti i concetti chiave di «${t}»`, `Cosa potrebbe chiedermi il professore su «${t}»?`, `Dammi un trucco per ricordare «${t}»`, `Quali sono le scoperte più recenti su «${t}»?`, `Fammi una domanda d'esame su «${t}» e correggimi`];
  return chips0();
}
function chSugHead() { const f = chCtxOn ? fileCtx() : null, S = rec(); return f ? `Domande su ${f.unit && f.pages > 1 ? f.unit + ' ' + f.page + ' di ' : ''}«${f.name}»` : S.tipo === 'u' && unitT(S.ex, S.u) ? `Domande su «${unitT(S.ex, S.u)}»` : 'Qualche idea'; }
function chRenderMsgs() {
  const box = $('chMsgs'), c = chConv(); if (!box) return;
  if (!c || !c.m.length) {
    const f = chCtxOn ? fileCtx() : null;
    box.innerHTML = `<div class="chhello"><h3>${f ? 'Ti aiuto con questo file' : 'Cosa ti serve?'}</h3><p class="small mut">${f ? 'Vedo il testo del file e la pagina che stai guardando: chiedimi di spiegarla, di sciogliere un passaggio o di interrogarti.' : 'Chiedimi quello che non ricordi, un chiarimento o una curiosità. Apri un file e ti aiuto a capirlo pagina per pagina.'}</p>
      <p class="small"><b>${H(chSugHead())}</b>${chSugBusy ? ' · ne preparo di più precise…' : ''}</p>
      <div class="chchips">${chSuggestions().map(x => `<button type="button" data-chip="${H(x)}">${H(x)}</button>`).join('')}${L.sample ? `<button type="button" class="more" data-more="1">${chSugAI ? '↻ Altre domande' : '✨ Domande su misura per questa pagina'}</button>` : ''}</div></div>`;
    return;
  }
  const P = window.CHAT.turni(c.m, chRulesPeso()), taglio = P.fuori ? P.da : -1;
  box.innerHTML = c.m.map((m, i) => (i === taglio ? `<p class="chtaglio small" role="note">I messaggi sopra questa riga non vengono più inviati all'IA: la conversazione è lunga. Restano qui per te. Se servono, riscrivi il punto o aprine una nuova.</p>` : '') + (m.r === 'user' ? `<div class="chu">${H(m.c)}${m.usa && m.usa.length ? '<span class="small mut chusa" translate="no">📎 ' + H(m.usa.join(' · ')) + '</span>' : ''}${m.img ? '<span class="small mut"> · 📷 pagina ' + H(m.img) + '</span>' : ''}${P.corti.includes(i) ? '<span class="small mut"> · all\'IA arriva solo l\'inizio</span>' : ''}</div>` :
    `<div class="cha" data-i="${i}"><div class="chb"></div>${m.src && m.src.length ? `<div class="chsrc">${m.src.filter(s => /^https:\/\//i.test(s.url)).map(s => `<a href="${H(s.url)}" target="_blank" rel="noopener" title="${H(s.url)}">${H(s.title || s.url)}</a>`).join('')}</div>` : ''}${m.err ? `<p class="err small">${H(m.err)}</p>` : ''}
      <div class="chacts"><button type="button" data-a="copy">Copia</button><button type="button" data-a="foglio">Metti nel foglio</button><button type="button" data-a="card">Flashcard</button><button type="button" data-a="weak">Punto debole</button><button type="button" data-a="arg">${m.arg ? '✓ ' + H(m.arg.n) : 'Collega a un argomento'}</button><button type="button" data-a="file">Salva file</button>${i === c.m.length - 1 ? '<button type="button" data-a="retry">Rigenera</button>' : ''}</div></div>`)).join('') + (!chBusy && c.m[c.m.length - 1].r === 'user' ? '<p class="small">La risposta non è arrivata. <button type="button" class="btn sm" data-chriprova="1">Riprova</button></p>' : '');
  box.querySelectorAll('.cha').forEach(el => mdInto(el.querySelector('.chb'), c.m[+el.dataset.i].c || ''));
  box.scrollTop = box.scrollHeight;
}
function chRenderSug() {
  const c = chConv(), row = $('chSug'), on = $('chIdea').getAttribute('aria-pressed') === 'true';
  row.hidden = !c || !c.m.length || !on;
  if (!row.hidden) row.innerHTML = chSuggestions().map(x => `<button type="button" data-chip="${H(x)}">${H(x)}</button>`).join('') + (L.sample ? `<button type="button" data-more="1">${chSugBusy ? 'Preparo…' : '↻'}</button>` : '');
}
function chSync() {
  const b = $('chSend'); b.classList.toggle('stop', chBusy); b.textContent = chBusy ? '■' : '↑'; b.setAttribute('aria-label', chBusy ? 'Interrompi' : 'Invia');
  b.disabled = !chBusy && !$('chQ').value.trim();
}
let chPeso = 0; const chRulesPeso = () => chPeso;   // quanto occupano istruzioni e file nell'ultima richiesta
function chRenderAll() { if (!chatEl || chatEl.hidden) return; chRenderTit(); chRenderCtx(); chRenderMsgs(); chRenderSug(); chSync(); if (!$('chList').hidden) chRenderList(); $('chFoot').textContent = chFootTxt(); }
function chGenSugSoon() { /* le domande su misura partono solo su richiesta, per non consumare richieste */ }
async function chGenSug(refresh) {
  const sm = L.sample; if (!sm || chBusy) return;
  const f = chCtxOn ? fileCtx() : null, S = rec(), t = S.tipo === 'u' ? unitT(S.ex, S.u) : '';
  if (f && !f.cur) return;
  if (!f && !t) return;
  const key = f ? f.name + '|' + f.page : S.ex + '|' + t;
  if (!refresh && key === chSugKey) return;
  chSugKey = key; chSugBusy = true; chSugAI = null; chRenderMsgs(); chRenderSug();
  if (chSugCtl) chSugCtl.abort(); const ctl = chSugCtl = new AbortController();
  const ask = f ? `Uno studente di ${window.nsCorso()} sta studiando il file «${f.name}» per l'esame di ${E[S.ex].n}${f.pages > 1 ? ' ed è a ' + f.unit + ' ' + f.page : ''}. Testo di quello che sta guardando:\n${f.cur.slice(0, 4000)}\n\nProponi 5 domande brevi e specifiche che potrebbe fare per capire e ricordare PROPRIO questo contenuto: il passaggio più difficile, un termine o una sigla che compare, il meccanismo o il perché, un collegamento con il resto dell'argomento o con altri esami, una domanda d'esame orale.`
    : `Uno studente di ${window.nsCorso()} sta studiando, per l'esame di ${E[S.ex].n}, l'argomento «${t}». Proponi 5 domande brevi e specifiche che potrebbe fare a Claude: un concetto base che si dimentica, il meccanismo, un collegamento con un altro argomento o esame, una scoperta recente o una curiosità, una domanda d'esame orale.`;
  try {
    const r = await sm.json(ask + `${refresh ? ' Variante ' + Date.now() + ': domande diverse.' : ''}\nIn italiano, termini tecnici in inglese dove si usano così, massimo 18 parole ciascuna, scritte come le scriverebbe lo studente. Rispondi solo con JSON: ["…","…","…","…","…"]`, { signal: ctl.signal, cache: refresh ? false : { gcTime: 864e5 } });
    if (ctl !== chSugCtl) return;
    const a = Array.isArray(r) ? r.map(x => String(x).trim()).filter(x => x && x.length < 220).slice(0, 5) : [];
    if (a.length >= 3) chSugAI = a;
  } catch (e) {} finally { if (ctl === chSugCtl) { chSugBusy = false; chRenderMsgs(); chRenderSug(); } }
}
const chStudio = () => !window.CHATLEGGE || window.CHATLEGGE.studio(); let chMateriale = '';
function chRules() {
  const S = rec(), c = chCtx(), f = c.file;
  let r = `Sei Claude e stai parlando con uno studente di ${window.nsCorso()}${chStudio() && Object.keys(E).length ? ' che prepara gli esami (' + Object.values(E).map(x => x.n).join(', ') + ')' : ''}. Il tuo ruolo è aiutarlo a capire e a ricordare. Rispondi a qualsiasi domanda, anche fuori dai suoi materiali, con la tua conoscenza.
Scrivi in italiano salvo diversa richiesta, con i termini tecnici in inglese dove si usano così. Usa Markdown quando aiuta, senza allungare. Per un concetto dimenticato: prima la risposta in due righe, poi il meccanismo e un aggancio per ricordarlo. Se non sei sicuro, dillo. Data di oggi: ${PI.today()}.${chStudio() && c.ex ? `
Ora sta studiando ${c.ex}${c.topic && !window.ARGOMENTI.segnaposto(c.topic) ? ': «' + c.topic + '»' : ''}.` : ''}`;
  if (f) {
    r += `\n\nHa aperto accanto alla chat il file «${f.name}» (${f.kind}${f.pages > 1 ? ', ' + f.pages + ' ' + (f.unit === 'slide' ? 'slide' : 'pagine') : ''})${f.pages > 1 ? ' e sta guardando ' + (f.unit === 'slide' ? 'la slide ' : 'la pagina ') + f.page : ''}. Quando dice «questa slide», «questa pagina», «qui», «questo» o «non capisco», si riferisce a ciò che sta guardando. Spiega con parole semplici e poi con quelle d'esame, sciogli le sigle, completa il ragionamento che nelle slide è solo accennato distinguendo ciò che è scritto nel file da ciò che aggiungi tu, collega al resto dell'argomento e segnala cosa è probabile che chiedano all'esame.`;
    if (f.cur) r += `\n\n--- Testo della ${f.unit || 'pagina'} ${f.page} (quella che sta guardando) ---\n${f.cur}`;
    else if (f.note) r += `\n\n(Del file vedi solo il nome: ${f.note}.)`;
    else if (!f.ready) r += `\n\n(Il testo del file è ancora in lettura.)`;
    else r += `\n\n(Questa pagina non ha testo leggibile: è probabilmente una figura.)`;
    if (f.rest) r += `\n\n--- Altre parti del file (estratti) ---\n${f.rest}`;
  }
  r += chMateriale;
  if (window.TUTORUI) r += window.TUTORUI.regole();
  return r;
}
function chTurns(c) { const g = chRules(); chPeso = Math.max(0, g.length - 30000); return [{ role: 'user', content: g }, ...window.CHAT.turni(c.m, chPeso).L]; }
async function pageBlob(n) {
  const pg = document.querySelector(`#vwBody .pg[data-n="${n}"] canvas`);
  if (!pg) return null;
  return await new Promise(r => pg.toBlob(b => r(b), 'image/jpeg', 0.85));
}
const CHERR = { privato: window.GUARDIA ? window.GUARDIA.PERCHE : '', not_granted: 'Memoria non ha il permesso di usare l\'IA: controlla Impostazioni › IA.', sampling_disabled: 'L\'IA non è disponibile: controlla Impostazioni › IA.', rate_limited: 'Hai fatto molte richieste: riprova tra poco.', session_expired: 'Accedi di nuovo all\'IA da Impostazioni › IA e riprova.', refused: 'L\'IA non risponde a questa richiesta: prova a riformularla.', empty_completion: 'Nessuna risposta: prova a riformulare.', prompt_too_large: 'La conversazione è troppo lunga: inizia una nuova chat.', image_rejected: 'L\'immagine della pagina non è stata accettata: riprova senza 📷.', tools_unavailable: 'La ricerca articoli qui non è disponibile: spegni 🔬.' };
function chSubmit() {
  if (chBusy) { if (chCtl) chCtl.abort(); return; }
  const q = $('chQ'), t = q.value.trim(); if (!t) return;
  q.value = ''; q.style.height = 'auto'; chSend(t);
}
async function chSend(text, regen) {
  const sm = L.sample;
  if (chBusy) return;
  if (!sm) { chFlash(chFootTxt()); return; }
  // prima si prepara quello che parte: se manca un file, se è troppo o se è privato, non parte niente e la domanda torna nel campo
  let mt = { testo: '', nomi: [] };
  if (window.CHATLEGGE) { chBusy = true; try { mt = await window.CHATLEGGE.prepara(text); } catch (e) { const q = $('chQ'); if (!regen && !q.value) q.value = text; chBusy = false; chSync(); chFlash(e.message); return; } chBusy = false; }
  chMateriale = mt.testo + (mt.istr || '');
  let c = chConv();
  if (!c) { c = CV.nuova(text, chCasa()); if (window.CHATLEGGE) window.CHATLEGGE.nascita(c); chCasaNuova = null; chCur = c.id; chRenderTit(); }
  const id = c.id;
  const f = chCtxOn ? fileCtx() : null, useImg = !!(f && chLim && chLim.images && vwPdf && chImgOn(f));
  if (!regen && window.TUTORUI) window.TUTORUI.prima(c, text);
  if (!regen) c.m.push(Object.assign({ r: 'user', c: text, img: useImg ? f.page : 0 }, mt.nomi.length || f ? { usa: (f ? [f.name] : []).concat(mt.nomi) } : {}));
  CV.salva(id);   // la domanda è salva prima di partire: se il servizio cade, resta
  let chSalvato = Date.now();
  const msg = { r: 'assistant', c: '' }; c.m.push(msg);
  chRenderMsgs(); chRenderSug();
  const box = $('chMsgs'), el = box.lastElementChild, body = el.querySelector('.chb');
  el.querySelector('.chacts').hidden = true;
  body.innerHTML = `<p class="think"><i></i>${chPub ? 'Ci penso e cerco articoli…' : 'Ci penso…'}</p>`;
  box.scrollTop = box.scrollHeight;
  chBusy = true; chCtl = new AbortController(); chSync(); useAdd();
  const src = [];
  const opt = { cache: false, signal: chCtl.signal, onText: ({ text: t }) => { msg.c = t; if (Date.now() - chSalvato > 3000) { chSalvato = Date.now(); CV.salva(id); } mdInto(body, t); if (box.scrollHeight - box.scrollTop - box.clientHeight < 200) box.scrollTop = box.scrollHeight; } };
  if (useImg) { const b = await pageBlob(f.page); if (b) opt.images = [b]; }
  if (chPub && chLim && chLim.tools) opt.tools = [{
    name: 'cerca_pubmed', description: 'Cerca articoli scientifici su PubMed. Restituisce fino a 6 articoli con PMID, titolo, rivista, anno e inizio dell\'abstract. Usalo quando servono studi, review o dati recenti; scrivi la query in inglese.',
    inputSchema: { type: 'object', properties: { query: { type: 'string', description: 'termini di ricerca in inglese, es. "mitophagy aging review"' } }, required: ['query'] },
    async execute(inp) {
      const qq = String(inp && inp.query || '').slice(0, 200); if (!qq) throw new Error('query vuota');
      body.innerHTML = `<p class="think"><i></i>Cerco su PubMed: ${H(qq)}…</p>`;
      const s = await L.call('PubMed', 'search_articles', { query: qq, max_results: 6, sort: 'relevance' });
      const ids = (s && s.pmids) || []; if (!ids.length) return 'Nessun risultato.';
      const m = await L.call('PubMed', 'get_article_metadata', { pmids: ids });
      const arts = ((m && m.articles) || []).map(L.artFromPub);
      arts.forEach(a => { if (a.pmid && !src.some(s2 => s2.url.endsWith(a.pmid + '/'))) src.push({ url: 'https://pubmed.ncbi.nlm.nih.gov/' + encodeURIComponent(a.pmid) + '/', title: (a.t.slice(0, 90) + (a.y ? ' (' + a.y + ')' : '')) }); });
      return arts.map(a => ({ pmid: a.pmid, titolo: a.t, rivista: a.j, anno: a.y, abstract: a.ab.slice(0, 700) }));
    } }];
  else if (chLim && chLim.webSearch && !webBroken && !opt.images) opt.webSearch = true;
  try {
    let r;
    try { r = await sm(chTurns(c), opt); }
    catch (e) {
      if (!opt.webSearch || !e || ['cancelled', 'not_granted', 'rate_limited', 'session_expired', 'refused', 'sampling_disabled'].includes(e.code)) throw e;
      webBroken = true; delete opt.webSearch; r = await sm(chTurns(c), opt);
    }
    msg.c = r.text;
    for (const s of r.sources || []) if (s && /^https:\/\//i.test(s.url)) src.push({ url: String(s.url), title: String(s.title || '').slice(0, 100) });
    if (r.truncated) msg.err = 'Risposta interrotta perché troppo lunga: chiedi di continuare.';
  } catch (e) {
    msg.c = e && e.text && e.code !== 'refused' ? e.text : (e && e.code === 'refused' ? '' : msg.c);
    console.warn('chat', e && e.code, e && e.reason, e && e.message);
    if (!(e && e.code === 'cancelled')) msg.err = e && e.code === 'rate_limited' ? (e.reason === 'usage_limit' ? 'Hai raggiunto il limite di utilizzo del tuo account dell\'IA: la chat torna disponibile quando il limite si azzera.' : 'Troppe richieste ravvicinate: aspetta un minuto e premi Rigenera.') : (CHERR[e && e.code] || (window.claude && window.claude.local && e && e.message && e.message !== e.code ? e.message : 'Qualcosa non ha funzionato (' + String(e && e.code || 'errore') + '): riprova.'));
    else if (!msg.c) msg.err = 'Interrotta.';
  } finally {
    if (src.length) msg.src = src.slice(0, 10);
    if (window.TUTORUI && msg.c && !msg.err) window.TUTORUI.dopo(c, msg);
    chBusy = false; chCtl = null;
    CV.salva(id); if (chCur === id) chRenderMsgs(); chRenderSug(); chSync();
  }
}
chatMount();
window.addEventListener('vw-doc', () => { if (chatEl && !chatEl.hidden) { chRenderCtx(); const c = chConv(); if (!c || !c.m.length) { chSugAI = null; chRenderMsgs(); chGenSugSoon(); } } });
window.addEventListener('piano-update', () => { if (chatEl && !chatEl.hidden && !chBusy) { const c = chConv(); if (!c || !c.m.length) chRenderMsgs(); } });
window.addEventListener('piano-update', () => { if (fsOk && !fsEx) { fsEx = rec().ex; } });

// lettore: per la lettura attiva (web/leggi.js)
const VW = { path: () => vwPath, doc: () => vwDoc, body: () => $('vwBody'), el: () => vw, pdf: () => vwPdf, aperto: () => !!(vw && !vw.hidden),
  zoom: z => (!vwZ ? 1 : z == null ? vwZ.z : vwZ.vai(z)),
  vaiPagina: n => { const b = $('vwBody'), el = b && b.querySelector(`.pg[data-n="${+n}"],.vsl:nth-of-type(${+n})`); if (el) { b.scrollTop = el.offsetTop - 8; vwPage(); } return !!el; },
  chiudi: () => vwClose(), chat: (t, tema) => { if (window.TUTORUI) window.TUTORUI.cambia(tema || ''); chatToggle(true).then(() => { const i = document.querySelector('#chat textarea'); if (i && t) { i.value = t; i.focus(); } }); } };
// un file rinominato o spostato dall'app: preferiti ed elenco dei file seguono
function segui(n) { const P = cfg().pin; for (const k of Object.keys(P)) P[k] = (P[k] || []).map(n); for (const x of chd().files) if (x.path) x.path = n(x.path); STORE.save(); chSave(); if (vwPath) vwPath = n(vwPath); }
// la pagina bianca scritta a mano (web/mano.js): il confronto e il voto sono tuoi; prima di studiare non è una prova
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-bmano]'); if (!b || !window.MANOUI) return; const S = rec(), k = b.dataset.bmano, t = target(k, S), u = t.units.length === 1 && E[t.ex] ? E[t.ex].u[t.units[0]] : null, uid = u && u[2] || '', fonti = t.units.map(i => E[t.ex].u[i]).filter(Boolean);
  window.MANOUI.rispondi({ n: t.label, ex: t.ex, uid, testo: t.label, fonte: () => `<p class="small">${H(T('Apri il materiale e confronta: che cosa c\'era, che cosa mancava.'))}</p>${fonti.length ? `<ul class="small">${fonti.map(x => `<li translate="no"><b>${H(x[0])}</b>${x[1] ? ': ' + H(x[1]) : ''}</li>`).join('')}</ul>` : t.weak && t.weak.length ? li(t.weak) : ''}`, voto: ok => { if (!uid || t.pre || !PI.addProva) return false; PI.addProva({ uid, ex: t.ex, da: 'pagina bianca', ok }); return true; } }); });
window.GUIDA = { apriPdf, segui, stepsHtml, render, goto, vw: VW,
  viewFile: p => viewFile(p), viewNote: (n, t) => viewNote(n, t), files: () => chd().files, saveFiles: () => chSave(),
  chatSend: t => chSend(t), chatConv: () => chConv(), chatRender: () => { chRenderMsgs(); chRenderSug(); }, ia: () => !!L.sample,
  tema: () => { const S = rec(); const u = S.tipo === 'u' && E[S.ex] && E[S.ex].u[S.u]; return { ex: (E[S.ex] && E[S.ex].padre) || S.ex, uid: u ? u[2] || '' : '', t: u ? u[0] : '' }; },
  desk: () => desk, fsOk: () => !!(desk && desk.fs && fsOk), exDir: ex => exDir(ex), sessions: () => sAll(), chats: () => chd(), conversazione: id => { const c = id && id !== '?' ? CV.corpo(id) : chConv(), v = c && CV.voce(c.id); return c ? { t: v ? v.t : '', m: c.m } : null; }, apriChat: id => chApri(id), chatBox: () => chatEl, chatToggle: v => chatToggle(v), chatCorrente: () => chCur, chatCasa: () => chCasa(), chatDice: t => chFlash(t), testoFile, pdf: apriPdf, chatNuova: ex => { if (chBusy) return; chCur = null; chCasaNuova = ex == null ? null : ex; chRenderAll(); }, chatOccupata: () => chBusy, uses5h: () => useLog().length };
init();
fsInit();
})();
