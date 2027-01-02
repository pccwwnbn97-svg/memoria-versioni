{
/* =================================================================
   Sezioni dell'app oltre al planner: menu, home, esami fatti,
   materiali dei corsi, meccanismi, articoli, molecole.
   Valori da connettori e da Claude: sempre textContent o H().
   ================================================================= */
const PI = window.PIANO;
const $ = i => document.getElementById(i);
// CFU letti col punto o con la virgola, a mezzi punti (web/cfu.js)
const nc = v => window.CFU.leggi(v) || 0;
const use = n => (window.claude && window.claude.use) ? Promise.resolve(window.claude.use(n)).catch(() => null) : Promise.resolve(null);
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const https = u => typeof u === 'string' && /^https:\/\//i.test(u) ? u : '';
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const dIt = s => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || '')); return m ? `${+m[3]} ${MESI[+m[2] - 1]} ${m[1]}` : String(s || ''); };
const pubDate = d => d ? [d.day, d.month && (isNaN(+d.month) ? d.month : MESI[+d.month - 1]), d.year].filter(Boolean).join(' ') : '';
const isoAgo = n => { const d = new Date(); d.setDate(d.getDate() - n); return d.getFullYear() + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + String(d.getDate()).padStart(2, '0'); };
const lab = window.LAB = {};

let sample = null, mcp = null, db = null, dl = null;

/* ---------- corsi ---------- */
const NSP = window.NS_PROFILE || {};
/* pacchetto della disciplina (web/pacchetti/<id>/): sezioni visibili, nomi e catalogo delle tavole */
const PK = window.PACCHETTO || {};
const MK = Object.assign({ titolo: 'Meccanismi', cerca: 'Cerca nel catalogo…', intro: '', costruisci: true, molecole: true }, PK.meccanismi || {});
/* modalità scelta all'installazione: studente (planner ed esami), phd (percorso di dottorato), curioso (esplorazione libera) */
// l'elenco delle modalità e quello che ognuna mostra sta in web/modalita.js (un dato, letto anche dal server)
const MOD = window.MODALITA;
// la modalità attiva su questo computer: la principale o un'altra accesa in Impostazioni (web/duemodi.js)
const MODE = MOD.valida(window.DUEMODI ? window.DUEMODI.attiva() : NSP.modalita);
const MODE_OFF = MOD.di(MODE).spente.slice();
const VSET = Object.assign({ atlante: false, meccanismi: false, articoli: true, molecole: false, bio: false }, PK.viste || {});
MODE_OFF.forEach(v => { VSET[v] = false; });
// funzioni accese: quelle della modalità, più quelle accese a mano nelle Impostazioni (st.funzioni, nel piano)
const funzione = f => MOD.accesa(MODE, f, (window.PIANO && window.PIANO.st && window.PIANO.st.funzioni) || null);
const viewOff = v => { if (v === 'tirocinio' && MODE === 'phd') return false; if (v === 'esame' || v === 'tirocinio') v = 'dafare'; if (v === 'piano' && !funzione('piano')) return true; return v in VSET && !VSET[v]; };   // la pagina dell'esame c'è dove ci sono gli esami; il PhD ha il registro delle ore (formazione)
const CO = NSP.corsi && Object.keys(NSP.corsi).length ? NSP.corsi : Object.assign(
  Object.fromEntries(Object.entries(NSP.esami || {}).map(([k, x]) => [k, [x.n || k, 'cur']])),
  Object.fromEntries((NSP.superati || []).flatMap(f => (f.keys || [f.k]).map(k => [k, [f.n || k, 'done']]))));
const PROF = NSP.docenti || {};
const coName = k => (CO[k] && CO[k][0]) || (PI.E[k] && PI.E[k].n) || (k === 'mec' ? 'Meccanismi' : k === 'atl' ? 'Atlante' : k === 'bio' ? 'Bioinformatica' : (k && PK.id === k && PK.nome) || '');
const coOpts = (first) => (first || '') +
  `<optgroup label="Esami da dare">${Object.entries(CO).filter(([, v]) => v[1] === 'cur').map(([k, v]) => `<option value="${k}">${H(v[0])}</option>`).join('')}</optgroup>` +
  `<optgroup label="Esami superati">${Object.entries(CO).filter(([, v]) => v[1] === 'done').map(([k, v]) => `<option value="${k}">${H(v[0])}</option>`).join('')}</optgroup>`;
lab.coName = coName;

/* ---------- errori ---------- */
const SERR = { not_granted: 'Memoria non ha il permesso di usare l\'IA: controlla Impostazioni › IA.', sampling_disabled: 'L\'IA non è disponibile: controlla Impostazioni › IA.', rate_limited: 'Troppe richieste: aspetta un momento e riprova.', invalid_json: 'L\'IA ha risposto in un formato inatteso: riprova.', context_too_long: 'Troppo testo: restringi la ricerca.', cancelled: 'Interrotto.' };
const sErr = e => SERR[e && e.code] || (window.claude && window.claude.local && e && e.message && e.message !== e.code ? e.message : 'L\'IA non ha risposto: riprova.');
const NO_MCP = 'I collegamenti con PubMed, bioRxiv, ChEMBL e ClinicalTrials non sono disponibili qui.';
function mErr(e, s) {
  const c = e && e.code;
  const M = {
    no_mcp: NO_MCP,
    needs_reauth: `${s} non risponde: riprova più tardi.`,
    server_not_connected: `${s} non è raggiungibile: controlla la connessione e riprova.`,
    selection_required: `${s} non risponde: riprova più tardi.`,
    not_in_manifest: `${s} non è autorizzato per questa app: riattivalo dalle autorizzazioni dell'artifact.`,
    blocked_by_policy: `${s} non è disponibile qui.`,
    approval_required: `Serve il tuo consenso per usare ${s}: riprova e scegli «Consenti».`,
    server_unavailable: `${s} non risponde in questo momento: riprova tra poco.`,
    tool_error: `${s} ha risposto con un errore${e && e.message ? ': ' + String(e.message).slice(0, 160) : ''}.`,
    response_too_large: `La risposta di ${s} è troppo grande: restringi la ricerca.`,
    not_granted: NO_MCP, capability_disabled: NO_MCP, capability_removed: NO_MCP,
    held_export: (e && e.message) || NO_MCP,
    cancelled: 'Interrotto.',
    free_limit: `Per oggi è finito il limite gratuito di ${s}: si riparte domani. Le ricerche già fatte restano qui.`
  };
  return M[c] || `${s} non ha risposto: riprova.`;
}
const payloadOf = r => {
  if (!r) return null;
  if (r.payload && typeof r.payload === 'object') return r.payload;
  for (const b of r.content || []) if (b && b.type === 'text') { try { return JSON.parse(b.text); } catch (e) {} }
  return r.payload;
};
async function call(server, tool, input, ttl) {
  if (!mcp) throw { code: 'no_mcp' };
  const opt = ttl === false ? { cache: false } : { cache: { staleTime: ttl || 36e5, gcTime: Math.max(ttl || 36e5, 864e5) } };
  try { return payloadOf(await mcp.callTool(server, tool, input, opt)); }
  catch (e) {
    if (e && e.retryable) { await sleep(Math.min(e.retryAfterMs || 900, 8000) + Math.random() * 700); return payloadOf(await mcp.callTool(server, tool, input, opt)); }
    throw e;
  }
}
lab.call = call; lab.mErr = mErr;
async function askJson(prompt, opts) {
  if (!sample) throw { code: 'no_sample' };
  const r = await sample.json(prompt, opts || { cache: false });
  if (r == null || typeof r !== 'object') throw { code: 'invalid_json' };
  return r;
}
const NOS = window.NS_INFO && window.NS_INFO.provider === 'nessuna' ? 'Nessuna IA collegata: la colleghi da Impostazioni › IA. Ci sono strade gratuite: Gemini con un account Google, oppure Ollama sul tuo computer.' : window.NS_INFO ? 'L\'IA non è disponibile: controlla il collegamento da Impostazioni › IA.' : 'Per questa funzione serve un\'IA collegata: la colleghi da Impostazioni › IA.';
async function busy(btn, msg, fn) {
  if (btn) btn.disabled = true;
  if (msg) msg.textContent = '';
  try { await fn(); }
  catch (e) { console.warn(e); if (msg) msg.textContent = e && e.code === 'no_sample' ? NOS : e && e.code === 'no_mcp' ? NO_MCP : e && e.msg ? e.msg : sErr(e); }
  finally { if (btn) btn.disabled = false; }
}

/* ---------- dati salvati (db + copia locale) ---------- */
function store(path, def) {
  const o = { data: def, ready: false, doc: null, subs: [], chain: Promise.resolve() }, lk = 'lab-' + path;
  try { const c = JSON.parse(localStorage.getItem(lk) || 'null'); if (c && typeof c === 'object') o.data = Object.assign(def, c); } catch (e) {}
  o.size = () => new Blob([JSON.stringify(o.data)]).size;
  o.save = () => {
    try { localStorage.setItem(lk, JSON.stringify(o.data)); } catch (e) {}
    if (o.doc && o.ready) { const d = JSON.parse(JSON.stringify(o.data)); o.chain = o.chain.then(() => o.doc.set(d)).catch(e => console.warn(e)); }
  };
  o.on = f => o.subs.push(f);
  o.attach = d => {
    o.doc = d.doc(path);
    d.doc(path).onSnapshot(s => {
      if (s.metadata && s.metadata.hasPendingWrites) return;
      if (!s.exists) { if (s.metadata && s.metadata.fromCache) return; o.ready = true; if (Object.values(o.data).some(v => v && typeof v === 'object' ? Object.keys(v).length : v)) o.save(); return; }
      o.data = Object.assign(JSON.parse(JSON.stringify(def0(path))), JSON.parse(JSON.stringify(s.data())));
      o.ready = true;
      try { localStorage.setItem(lk, JSON.stringify(o.data)); } catch (e) {}
      o.subs.forEach(f => f());
    }, e => console.warn(e));
  };
  return o;
}
const DEF = { 'lab/libreria': () => ({ items: {} }), 'lab/meccanismi': () => ({ items: {} }), 'lab/fatti': () => ({ voti: {} }), 'lab/tirocinio': () => ({ a: {}, extra: [] }), 'lab/sessioni': () => ({ s: {} }), 'lab/chat': () => ({ list: [], c: {} }), 'lab/bio': () => ({ cfg: {}, runs: [], ex: {}, custom: [], cards: {}, notes: {}, quiz: {} }) };
const def0 = p => DEF[p]();
/* archivio per i moduli delle modalità (web/modi/*.js): stesso salvataggio del resto dell'app */
const EXTRA = [];
lab.store = (path, defFn) => { DEF[path] = defFn; const o = store(path, defFn()); EXTRA.push(o); if (db) o.attach(db); return o; };
lab.mode = MODE; lab.funzione = funzione; lab.viewOff = viewOff; lab.H = H; lab.uid = () => uid();
const LIB = store('lab/libreria', def0('lab/libreria'));
const MEC = store('lab/meccanismi', def0('lab/meccanismi'));
const FAT = store('lab/fatti', def0('lab/fatti'));
const TIR = store('lab/tirocinio', def0('lab/tirocinio'));
const SESS = store('lab/sessioni', def0('lab/sessioni'));
lab.sesStore = SESS; lab.mecStore = MEC;
const CHS = store('lab/chat', def0('lab/chat')); lab.chatStore = CHS;
const BIOS = store('lab/bio', def0('lab/bio')); lab.bioStore = BIOS;
Object.defineProperty(lab, 'sample', { get: () => sample });
const MAXDOC = 240000;

/* ---------- indice dei materiali ---------- */
const CORP = {};
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function loadC(k) {
  if (!CORP[k]) CORP[k] = fetch('corso/' + k + '.json').then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(a => a.map((x, i) => ({ k, i, s: String(x.s || ''), p: String(x.p || ''), t: String(x.t || ''), lw: norm(x.s + ' ' + x.t) })))
    .catch(e => { delete CORP[k]; throw e; });
  return CORP[k];
}
const STOP = new Set(('the a an of and or in on to for is are was were be been with by as at from that this it its which what how why where who into than then also can may not but more most ' +
  'dove ne parla parlano parlato di del della dei degli delle dello il lo la i gli le un una uno e ed o in su per con tra fra che cosa come quale quali quando perche sono si nel nella nei negli sul sulla sulle al alla ai agli da dal dalla mi ti ci vi cos spiegami spiega professore prof lezione').split(' '));
const terms = q => [...new Set(norm(q).split(/[^a-z0-9\-]+/).map(w => w.replace(/^-+|-+$/g, '')).filter(w => w.length > 1 && !STOP.has(w) && !PROF[w]))];
function count(hay, w) { let n = 0, i = hay.indexOf(w); while (i !== -1 && n < 6) { n++; i = hay.indexOf(w, i + w.length); } return n; }
function search(chunks, q, n) {
  const T = terms(q); if (!T.length) return [];
  const stem = T.map(w => w.length > 5 ? w.replace(/(es|s|i|e|a|o)$/, '') : w);
  const df = stem.map(() => 0), hits = [];
  for (const c of chunks) {
    const tf = stem.map(w => count(c.lw, w));
    if (!tf.some(Boolean)) continue;
    tf.forEach((v, j) => { if (v) df[j]++; });
    hits.push([c, tf]);
  }
  const N = chunks.length || 1, phrase = T.length > 1 ? norm(q).replace(/[^a-z0-9\- ]+/g, ' ').replace(/\s+/g, ' ').trim() : '';
  for (const h of hits) {
    const [c, tf] = h; let s = 0, m = 0;
    tf.forEach((v, j) => { if (v) { m++; s += Math.log(1 + N / (1 + df[j])) * (1 + Math.log(v)); } });
    s *= Math.pow(m / stem.length, 2);
    if (phrase && c.lw.includes(phrase)) s *= 1.6;
    if (stem.some(w => norm(c.s).includes(w))) s *= 1.25;
    s /= Math.pow(Math.max(400, c.t.length) / 900, 0.3);
    h.push(s);
  }
  return hits.sort((a, b) => b[2] - a[2]).slice(0, n || 20).map(h => h[0]);
}
async function searchIn(keys, q, n) {
  const all = (await Promise.all(keys.map(loadC))).flat();
  return search(all, q, n);
}
lab.searchIn = searchIn; lab.loadC = loadC;
/* contesto dal materiale del corso di chi usa l'app (indici creati con npm run import, cartella private/corso):
   cerca in tutti gli esami del profilo, salta quelli senza indice; senza materiale restituisce testo vuoto */
lab.corsoCtx = async (q, n) => {
  const all = (await Promise.all(Object.keys(CO).map(k => loadC(k).catch(() => [])))).flat();
  const hs = all.length ? search(all, q, n || 6) : [];
  return { hs, testo: hs.length ? passages(hs) : '', fonti: hs.map(h => ({ c: coName(h.k), s: h.s, p: h.p })) };
};
lab.corsoPrompt = c => c && c.testo ? `\n\nPassaggi dal materiale del corso di questa persona (slide, libri, dispense). Usali per seguire il programma, i termini e il taglio del suo corso; dove li usi indica il numero tra parentesi quadre, es. [2]. Non inventare citazioni:\n${c.testo.slice(0, 9000)}` : '';
function mark(text, q) {
  const T = terms(q).map(w => w.length > 5 ? w.replace(/(es|s|i|e|a|o)$/, '') : w).filter(w => w.length > 2);
  if (!T.length) return H(text);
  const re = new RegExp('(' + T.map(w => w.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&')).join('|') + ')', 'gi');
  let out = '', last = 0, m;
  const plain = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const same = plain.length === text.length;
  const src = same ? plain : text;
  while ((m = re.exec(src))) { out += H(text.slice(last, m.index)) + '<mark>' + H(text.slice(m.index, m.index + m[0].length)) + '</mark>'; last = m.index + m[0].length; if (m[0].length === 0) re.lastIndex++; }
  return out + H(text.slice(last));
}
function snippet(t, q, len) {
  len = len || 360; const T = terms(q), lw = norm(t);
  let pos = -1; for (const w of T) { const i = lw.indexOf(w.length > 5 ? w.slice(0, -1) : w); if (i !== -1 && (pos === -1 || i < pos)) pos = i; }
  if (t.length <= len) return t;
  const a = Math.max(0, Math.min(pos - 100, t.length - len));
  return (a > 0 ? '… ' : '') + t.slice(a, a + len) + (a + len < t.length ? ' …' : '');
}
function hitHtml(h, i, q, full) {
  return `<article class="hit"><div class="src"><span class="n">${i + 1}</span><b>${H(coName(h.k))}</b><span>${H(h.s)}${h.p ? ' · ' + H(h.p) : ''}</span></div>` +
    `<p>${mark(snippet(h.t, q), q)}</p>` + (full && h.t.length > 380 ? `<details><summary>Leggi tutto il passaggio</summary><p>${mark(h.t, q)}</p></details>` : '') + `</article>`;
}
lab.hasC = k => k in CO;
const passages = lab.passages = hs => hs.map((h, i) => `[${i + 1}] ${coName(h.k)} · ${h.s}${h.p ? ' · ' + h.p : ''}\n${h.t}`).join('\n\n');

/* =================================================================
   MENU E NAVIGAZIONE
   ================================================================= */
const VIEWS = { lavori: MOD.di(MODE).terza.t, tirocinio: 'Tirocinio', home: 'Home', impostazioni: 'Impostazioni', dottorato: 'Dottorato', scopri: 'Scopri', reel: 'Video', piano: 'Planner', studio: 'Sessione di studio', profilo: 'Profilo', dafare: 'Esami da fare', fatti: 'Esami fatti', corso: 'Materiale del corso', atlante: 'Atlante', meccanismi: 'Meccanismi', articoli: 'Articoli', molecole: 'Molecole e farmaci', bio: 'Bioinformatica', esplora: 'Esplora', cerca: 'Cerca', esame: 'Esame', schemi: 'Schemi', tabelle: 'Tabelle', mano: 'Appunti a mano', aula: 'Sono a lezione', conversazioni: 'Conversazioni', guida: 'Guida' };
// menu nuovo (web/struttura.js): quali pagine questa modalità e questa disciplina mostrano
lab.viewOff = v => viewOff(v); lab.VIEWS = VIEWS;
const PLAN = new Set(['cal', 'esami', 'organizza']), STUDIO = new Set(['padronanza', 'sessione', 'flash', 'misto', 'cartelle', 'orale', 'deboli', 'libero', 'argomenti', 'prepara', 'metodo', 'parole', 'spiega', 'foglietti']);
const inits = {}, done = {};
let curView = '';
/* Elenco delle pagine: un dato (prima era il menu ☰ in alto a destra, tolto). Lo usano il menu a sinistra
   e la pagina Esplora (web/struttura.js). Gruppi: studia (quello che fai ogni giorno), impara (contenuti),
   ricerca (strumenti per cercare), profilo (i tuoi dati). Le pagine in più dichiarate dal pacchetto
   (es. «Concetti chiave» del pacchetto su misura) hanno una vista vuota e il loro gruppo («gruppo», se manca impara). */
const GRUPPI = ['studia', 'impara', 'ricerca', 'profilo'];
const PAGINE = [['home', 'top'], ['dottorato', 'top'], ['scopri', 'top'], ['studio', 'studia'], ['atlante', 'impara'], ['meccanismi', 'impara'], ['articoli', 'ricerca'], ['molecole', 'ricerca'], ['bio', 'ricerca']].map(([v, gruppo]) => ({ v, gruppo }));
for (const x of (Array.isArray(PK.pagine) ? PK.pagine : [])) {
  if (!/^[a-z][a-z0-9-]{1,30}$/.test(x.id || '') || VIEWS[x.id]) continue;
  VIEWS[x.id] = String(x.titolo || x.id);
  if (!$('v-' + x.id)) { const v = document.createElement('div'); v.className = 'view'; v.id = 'v-' + x.id; v.hidden = true; const ref = $('v-meccanismi') || document.querySelector('.view:last-of-type'); ref.after(v); }
  PAGINE.push({ v: x.id, gruppo: GRUPPI.includes(x.gruppo) ? x.gruppo : 'impara' });
}
for (const [v, t] of Object.entries(PK.etichette || {})) if (VIEWS[v]) VIEWS[v] = t;
// pagine visibili per facoltà e modalità, con il loro nome (quello del pacchetto, se lo cambia)
lab.pagine = () => PAGINE.filter(x => VIEWS[x.v] && !viewOff(x.v)).map(x => ({ v: x.v, t: VIEWS[x.v], gruppo: x.gruppo }));
/* facoltà senza pacchetto: si usa «su misura» e lo si dice chiaramente in Home */
if (window.NS_PACCHETTO_SOSTITUTO) {
  const nome = (window.NS_DISC_NOMI || {})[window.NS_PACCHETTO_SOSTITUTO] || window.NS_PACCHETTO_SOSTITUTO;
  const hh = document.querySelector('#v-home header .wrap');
  if (hh && !$('hSostituto')) { const p = document.createElement('p'); p.id = 'hSostituto'; p.className = 'nsnota-pk small'; p.setAttribute('role', 'note');
    p.innerHTML = `<b>Per ${H(nome)} non c'è ancora un pacchetto di contenuti.</b> <span>Intanto usi «Su misura»: la tua IA prepara i concetti chiave del corso. La scelta è salvata e il pacchetto si attiverà da solo quando sarà pronto.</span> <a href="#concetti">Apri Concetti chiave</a>`;
    hh.after(p); }
}
if (PK.notizie === false) { const b = $('hPub'); if (b) b.closest('section').style.display = 'none'; }
{ const vm = $('v-meccanismi'); if (vm) {
  const h1 = vm.querySelector('h1'); if (h1) h1.textContent = MK.titolo;
  if (MK.sottotitolo) { const p = vm.querySelector('header .sub'); if (p) p.textContent = MK.sottotitolo; }
  if (!MK.costruisci) { vm.querySelectorAll('header .sbar, header .chk').forEach(e => { e.hidden = true; }); const sv = $('mSaved'); if (sv) { sv.hidden = true; sv.previousElementSibling.hidden = true; } }
} }
const GRP = { piano: 'profilo', dafare: 'profilo', esame: 'profilo', tirocinio: 'profilo', studio: 'studia', reel: 'studia', atlante: 'impara', meccanismi: 'impara', articoli: 'ricerca', molecole: 'ricerca', bio: 'ricerca', profilo: 'profilo', fatti: 'profilo', corso: 'studia' };
for (const x of (Array.isArray(PK.pagine) ? PK.pagine : [])) if (VIEWS[x.id] && !GRP[x.id]) GRP[x.id] = GRUPPI.includes(x.gruppo) ? x.gruppo : 'impara';
const IMPA = { promemoria: 'notifiche', portaBox: 'telefono' };
/* Profilo a quattro schede (la colonna a sinistra di prima è tolta): Riepilogo, Attività (con Riflessioni e Sessioni guidate),
   Storico, Galleria. Indirizzi: #profilo, #profilo/attivita, #profilo/storico, #profilo/galleria.
   Gli indirizzi di prima (#galleria, #pf-attivita, #pf-sessioni, #pf-riflessioni, #pf-storico) portano alla scheda giusta. */
const PFT = [['riepilogo', 'Riepilogo'], ['attivita', 'Attività'], ['storico', 'Storico'], ['galleria', 'Tutti i miei lavori']];
const PFSEZ = { galleria: 'galleria', 'pf-riflessioni': 'attivita', 'pf-attivita': 'attivita', 'pf-sessioni': 'storico', 'pf-storico': 'storico' };
const PROFA = new Set(Object.keys(PFSEZ));
let pfTab = 'riepilogo';
// le frecce in una riga di schede (Profilo e Impostazioni): si passa alla prossima, e si apre
document.addEventListener('keydown', e => {
  const tl = e.target.closest && e.target.closest('#pfTabs,#impTabs'); if (!tl || !['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
  const L = [...tl.querySelectorAll('[role=tab]')].filter(x => !x.hidden), i = L.indexOf(e.target); if (i < 0) return;
  const n = L[e.key === 'Home' ? 0 : e.key === 'End' ? L.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + L.length) % L.length]; e.preventDefault(); n.focus(); n.click();
});
{
  const hw = document.querySelector('#v-profilo > header .wrap');
  if (hw) {
    const tl = document.createElement('div'); tl.className = 'extabs'; tl.id = 'pfTabs'; tl.setAttribute('role', 'tablist'); tl.setAttribute('aria-label', 'Sezioni del profilo');
    tl.innerHTML = PFT.map(([k, t]) => `<a role="tab" href="#profilo${k === 'riepilogo' ? '' : '/' + k}" data-pft="${k}" aria-selected="false">${t}</a>`).join('');
    hw.appendChild(tl);
  }
}
function pfSchede() {
  const v = $('v-profilo'); if (!v) return;
  for (const sez of v.querySelectorAll(':scope > section, :scope > main > section')) { const t = PFSEZ[sez.id] || 'riepilogo'; sez.hidden = t !== pfTab; }
  for (const a of v.querySelectorAll('#pfTabs [data-pft]')) { const on = a.dataset.pft === pfTab; a.setAttribute('aria-selected', String(on)); a.tabIndex = on ? 0 : -1; }
}
// icona del profilo: si sceglie nella Panoramica, resta su questo dispositivo
const AVATAR = [['🧠', 'Cervello'], ['🦉', 'Gufo'], ['🐙', 'Polpo'], ['🦊', 'Volpe'], ['🐼', 'Panda'], ['🐸', 'Rana'], ['🦄', 'Unicorno'], ['🐢', 'Tartaruga'],
  ['🦥', 'Bradipo'], ['🐝', 'Ape'], ['🦖', 'Dinosauro'], ['🐳', 'Balena'], ['🦩', 'Fenicottero'], ['🐧', 'Pinguino'], ['🦔', 'Riccio'], ['🐨', 'Koala'],
  ['🧪', 'Provetta'], ['🔬', 'Microscopio'], ['🧬', 'DNA'], ['🍄', 'Fungo'], ['☕', 'Caffè'], ['🚀', 'Razzo'], ['👽', 'Alieno'], ['🤖', 'Robot'],
  ['🥑', 'Avocado'], ['🌵', 'Cactus'], ['🍕', 'Pizza'], ['🎧', 'Cuffie']];
const AV_KEY = 'memoria.avatar';
const avGet = () => { try { return localStorage.getItem(AV_KEY) || ''; } catch (e) { return ''; } };
lab.avatar = avGet;
function avAgg() {
  const a = avGet();
  if (window.STRUTTURA && window.STRUTTURA.disegna) window.STRUTTURA.disegna();   // la voce Profilo del menu mostra l'icona scelta
  document.querySelectorAll('#avScelta [data-av]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.av === a)));
}
{
  const hw = document.querySelector('#v-profilo > header .wrap');
  if (hw) {
    const box = document.createElement('details'); box.className = 'avbox';
    box.innerHTML = `<summary>Scegli la tua icona</summary><div id="avScelta" class="avgrid" role="group" aria-label="Icona del profilo">
      <button type="button" data-av="" title="Classica" aria-label="Classica">👤</button>${AVATAR.map(([e, t]) => `<button type="button" data-av="${e}" title="${t}" aria-label="${t}">${e}</button>`).join('')}</div>`;
    hw.appendChild(box);
    box.addEventListener('click', e => { const b = e.target.closest('[data-av]'); if (!b) return; try { if (b.dataset.av) localStorage.setItem(AV_KEY, b.dataset.av); else localStorage.removeItem(AV_KEY); } catch (er) {} avAgg(); });
  }
  avAgg();
}
function treeAgg(v) { if (v === 'profilo') pfSchede(); adattaModalita(); }
/* PLAN-6, punto 4: stesso menu per tutti, ma in ogni modalità si spengono le parti che non c'entrano
   (web/modalita.js, «funzioni»; alcune si accendono dalle Impostazioni) e i testi usano le parole della modalità. */
const PARTI = { cfu: ['#pf-mappa', '#hMappa'], padronanza: ['#padronanza', 'a[href="#padronanza"]'], simulazioni: ['#orale', 'a[href="#orale"]'], appelli: ['#esami', 'a[href="#esami"]'], tentativi: ['#pf-storico .pfnonsup'] };
const PAROLE = MOD.di(MODE).parole || {};
const ATTR = ['aria-label', 'placeholder', 'title'];
let modoffUsato = false;
const trova = q => /^#[\w-]+$/.test(q) ? [document.getElementById(q.slice(1))].filter(Boolean) : document.querySelectorAll(q);
function adattaModalita(root) {
  // PLAN-11, punto 8: con tutte le parti accese e niente spento prima non serve cercare nella pagina (era la cosa più lenta a ogni cambio di pagina)
  const spente = Object.keys(PARTI).filter(f => !funzione(f));
  if (spente.length || modoffUsato) for (const [f, sel] of Object.entries(PARTI)) { const on = !spente.includes(f); for (const q of sel) trova(q).forEach(el => { if (!on) { el.hidden = true; el.dataset.modoff = '1'; modoffUsato = true; } else if (el.dataset.modoff) { el.hidden = false; delete el.dataset.modoff; } }); }
  if (!Object.keys(PAROLE).length) return;
  const R = root || document.body, w = document.createTreeWalker(R, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) { const t = n.nodeValue.trim(); if (PAROLE[t]) n.nodeValue = n.nodeValue.replace(t, PAROLE[t]); }
  R.querySelectorAll('[aria-label],[placeholder],[title]').forEach(el => { for (const a of ATTR) { const v = el.getAttribute(a); if (v && PAROLE[v.trim()]) el.setAttribute(a, PAROLE[v.trim()]); } });
}
lab.adattaModalita = adattaModalita;
window.addEventListener('piano-update', () => setTimeout(() => adattaModalita(), 0));
// vecchi indirizzi delle pagine uniche di prima (PLAN-6): portano alla terza voce della loro modalità
// parti della Home che il menu apre direttamente (#home/<parte>)
const HOMESEZ = lab.HOMESEZ = { mappa: 'hMappa', oggi: 'hSett', memoria: 'hCards', novita: 'hTabF' };
const VECCHI = { dottorato: 'progetti', scopri: 'miei-percorsi' };
function route() {
  let h = decodeURIComponent(location.hash.slice(1));
  if (VECCHI[h] && MOD.di(MODE).terza.href === '#' + VECCHI[h]) { h = VECCHI[h]; try { history.replaceState(null, '', '#' + h); } catch (e) { /* resta l'indirizzo di prima, la pagina è giusta */ } }
  let v = h === 'analisi' ? 'bio' : h, anchor = null, lavoroPag = false;
  if (/^esame(\/|$)/.test(h)) v = 'esame';   // #esame/<esame>/<scheda>: web/esame.js
  else if (/^(progetto|percorso|tesi|concorso)(\/|$)/.test(h)) { v = 'esame'; lavoroPag = true; }
  else if (h === 'progetti' || h === 'miei-percorsi' || h === 'concorsi') { v = 'lavori'; lab.lavoriTipo = h === 'progetti' ? 'progetto' : h === 'concorsi' ? 'concorso' : 'percorso'; }   // elenco (web/lavoriui.js); #percorsi è del pacchetto di giurisprudenza   // stessa pagina a schede (web/lavori.js), anche dove gli esami non ci sono
  else if (h === 'pf-modifica' || h === 'pf-esami') { v = 'dafare'; anchor = h; }   // indirizzi di prima: gli esami si modificano nella loro parte Dati
  else if (h === 'articoli/siti') v = 'articoli';   // «I miei siti» (web/mieisitiui.js)
  else if (/^aula(\/|$)/.test(h)) v = 'aula';   // #aula/<codice>: web/aulaui.js
  else if (/^mano(\/|$)/.test(h)) v = 'mano';   // #mano/<codice>: web/mano.js
  else if (/^tabelle(\/|$)/.test(h)) v = 'tabelle';   // #tabelle/<codice>: web/tabelleui.js
  else if (/^schemi(\/|$)/.test(h)) v = 'schemi';   // #schemi/<codice>: web/schemiui.js
  else if (/^tirocinio(\/|$)/.test(h)) v = 'tirocinio';   // #tirocinio/<codice>: web/tiropag.js
  // #impostazioni/<parte> (web/impostazioni.js); gli indirizzi di prima portano alla parte giusta
  else if (/^impostazioni(\/|$)/.test(h) || IMPA[h]) { v = 'impostazioni'; lab.impParte = IMPA[h] || h.split('/')[1] || ''; }
  else if (/^home\//.test(h)) { v = 'home'; anchor = HOMESEZ[h.split('/')[1]] || null; }
  else if (PLAN.has(h)) { v = 'piano'; anchor = h; }
  else if (/^profilo\//.test(h)) { v = 'profilo'; pfTab = PFT.some(x => x[0] === h.split('/')[1]) ? h.split('/')[1] : 'riepilogo'; }
  else if (PROFA.has(h)) { v = 'profilo'; pfTab = PFSEZ[h]; anchor = h === 'pf-sessioni' ? h : null; try { history.replaceState(null, '', '#profilo/' + pfTab); } catch (e) { /* indirizzo non aggiornato: la scheda è giusta lo stesso */ } }
  else if (h === 'profilo') pfTab = 'riepilogo';
  else if (STUDIO.has(h)) { v = 'studio'; anchor = h; }
  if (!VIEWS[v] || (viewOff(v) && !lavoroPag)) v = 'home';
  const cambia = v !== curView;
  if (cambia) {
    for (const k of Object.keys(VIEWS)) { const el = $('v-' + k); if (el) el.hidden = k !== v; }
    curView = v;
    if (!done[v] && inits[v]) { done[v] = true; try { inits[v](); } catch (e) { console.warn(e); } }
    if (lab['show_' + v]) lab['show_' + v]();
  } else if (v === 'esame' && lab.show_esame) lab.show_esame();
  else if (v === 'lavori' && lab.show_lavori) lab.show_lavori();   // da Progetti a Percorsi
  else if (v === 'schemi' && lab.show_schemi) lab.show_schemi();
  else if (v === 'tabelle' && lab.show_tabelle) lab.show_tabelle();
  else if (v === 'mano' && lab.show_mano) lab.show_mano();
  else if (v === 'aula' && lab.show_aula) lab.show_aula();
  else if (v === 'impostazioni' && lab.show_impostazioni) { lab.show_impostazioni(1); window.scrollTo(0, 0); }   // da una scheda all'altra
  else if (v === 'tirocinio' && lab.show_tirocinio) lab.show_tirocinio();   // da un esame all'altro, da una scheda all'altra
  treeAgg(v);
  if (anchor) { const el = $(anchor); if (el) requestAnimationFrame(() => (v === 'home' ? el.closest('.hcol, .band') || el : el).scrollIntoView()); }
  else if (cambia) window.scrollTo(0, 0); // in cima solo cambiando pagina, non restando nella stessa
}
lab.go = (v, after) => { if (location.hash === '#' + v) { route(); } else location.hash = v; if (after) setTimeout(after, 0); };
window.addEventListener('hashchange', route);

/* esempi nei campi: dagli argomenti dei tuoi esami (il primo che c'è), altrimenti restano quelli neutri */
function esempiCampi() {
  let t = '';
  for (const e of Object.values(NSP.esami || {})) { const u = (e.u || [])[0]; t = String(Array.isArray(u) ? u[0] || '' : (u && (u.t || u.n)) || '').trim(); if (t) break; }
  if (!t || t.length > 60) return;
  for (const el of document.querySelectorAll('[data-esempio]')) { const x = el.dataset.esempio.replace('#', t.charAt(0).toLowerCase() + t.slice(1)); el.placeholder = window.I18N && window.I18N.t ? window.I18N.t(x) : x; }
}
esempiCampi();
/* =================================================================
   HOME
   ================================================================= */
function renderHome() {
  const t = PI.today();
  $('hDate').textContent = PI.long(t);
  const hr = new Date().getHours();
  $('hHello').textContent = hr < 5 ? 'Buonanotte' : hr < 13 ? 'Buongiorno' : hr < 18 ? 'Buon pomeriggio' : 'Buonasera';
  const P = PI.P, x = P && P.days && P.days[t];
  if (x && PI.E[x.id]) { const tp = PI.topic(x); $('hToday').textContent = `Oggi: ${PI.E[x.id].n} · ${tp.t}`; }
  else if (NSP.inizio && t < NSP.inizio) $('hToday').textContent = 'Il piano di studio parte il ' + NSP.inizio.split('-').reverse().join('/') + '. Intanto puoi ripassare le flashcard e gli esami già fatti.';
  else $('hToday').textContent = 'Oggi non c\'è un argomento in programma.';
  // una riga in alto: sessioni di oggi e prossimo esame
  const S = PI.sessioniOggi ? PI.sessioniOggi() : [];
  if (S.length) $('hToday').textContent = `Oggi: ${S.length === 1 ? 'una sessione' : S.length + ' sessioni'} · ${S.map(s => s.k + ' ' + s.min + ' min' + (s.prov ? ' (provvisoria)' : '')).join(', ')}`;
  const b = PI.nextExam && PI.nextExam();
  const nx = $('hNext');
  if (b && PI.E[b.id]) {
    const n = PI.diff(t, b.ex);
    nx.innerHTML = `<span class="lbl">Prossimo esame</span> <span class="big">${H(PI.E[b.id].n)}</span> <span>${H(PI.long(b.ex))} · ${n === 0 ? 'oggi' : n === 1 ? 'domani' : 'tra ' + n + ' giorni'}</span>`;
  } else nx.innerHTML = '<span class="lbl">Prossimo esame</span> <span class="big">Nessuno in programma</span>';
  homeSettimana();
  if (window.AULAUI) window.AULAUI.home();
  if (window.INIZIA && window.INIZIA.disegna) window.INIZIA.disegna();   // un solo «Inizia» (web/inizia.js)
}
// Home leggera: la settimana, con le stesse caselle del calendario del Piano
function homeSettimana() {
  const box = $('hSett'); if (!box) return;
  const senzaPiano = viewOff('piano') || !PI.cella || !PI.P;
  box.hidden = senzaPiano; if (senzaPiano) return;
  $('hWeek').innerHTML = PI.settimana().map(PI.cella).join('');
}
$('hWeek').addEventListener('click', e => { const c = e.target.closest('.cell'); if (!c) return; PI.vaiGiorno(c.dataset.d); location.hash = 'cal'; });
// «Lo sapevi?» e «Ultime novità»: una scheda alla volta; la scelta resta
function homeScheda(k) {
  for (const b of document.querySelectorAll('[data-htab]')) { const on = b.dataset.htab === k; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; }
  $('hPanF').hidden = k !== 'fatti'; $('hPanN').hidden = k !== 'novita';
  try { localStorage.setItem('memoria.homeScheda', k); } catch (e) {}
}
document.querySelector('.htabs').addEventListener('click', e => { const b = e.target.closest('[data-htab]'); if (b) homeScheda(b.dataset.htab); });
document.querySelector('.htabs').addEventListener('keydown', e => { if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return; const k = document.querySelector('[data-htab][aria-selected=true]').dataset.htab === 'fatti' ? 'novita' : 'fatti'; homeScheda(k); document.querySelector(`[data-htab=${k}]`).focus(); });
homeScheda((() => { try { return localStorage.getItem('memoria.homeScheda') === 'novita' ? 'novita' : 'fatti'; } catch (e) { return 'fatti'; } })());
let flipSet = [];
function pickCards() {
  const all = Object.values(PI.cardsAll()).filter(c => c && c.q && c.a);
  flipSet = [];
  for (let i = 0; i < 3 && all.length; i++) flipSet.push(all.splice(Math.floor(Math.random() * all.length), 1)[0]);
  const box = $('hCards'); box.textContent = '';
  if (!flipSet.length) { box.innerHTML = '<p class="mut">Le carte compaiono quando i mazzi sono caricati.</p>'; return; }
  for (const c of flipSet) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'flip'; b.setAttribute('aria-expanded', 'false');
    const tg = document.createElement('span'); tg.className = 'tg'; tg.textContent = coName(c.ex) || 'Le tue carte';
    const q = document.createElement('span'); q.textContent = c.q;
    const a = document.createElement('span'); a.className = 'a'; a.textContent = c.a; a.hidden = true;
    const hint = document.createElement('span'); hint.className = 'hint'; hint.textContent = 'Tocca per la risposta';
    b.append(tg, q, a, hint);
    b.onclick = () => { a.hidden = !a.hidden; hint.textContent = a.hidden ? 'Tocca per la risposta' : 'Tocca per nascondere'; b.setAttribute('aria-expanded', String(!a.hidden)); };
    box.append(b);
  }
}
$('hMore').onclick = pickCards;
const doneNames = () => FATTI.map(f => f.n).join(', ') || 'nessuno';
async function facts(fresh) {
  if (!sample) return;
  const t = PI.today(), P = PI.P, x = P && P.days && P.days[t];
  const now = x && PI.E[x.id] ? `${PI.E[x.id].n}: ${PI.topic(x).t}` : 'gli esami da preparare (' + (Object.values(NSP.esami || {}).map(x => x.n).join(', ') || 'non ancora configurati') + ')';
  $('hFactMsg').textContent = 'L\'IA sta scegliendo le curiosità…';
  try {
    const r = await sample.json(`Data: ${t}${fresh ? ' · variante ' + uid() : ''}.\nSei un tutor per uno studente di ${window.nsCorso()}. Scrivi 3 curiosità vere, verificabili e sorprendenti che riaccendano la memoria: la prima legata a ${now}; la seconda a uno degli esami già superati (${doneNames()}); la terza a una scoperta o a un fatto storico ${window.nsDisciplina() ? 'di ' + window.nsDisciplina() : 'della sua materia'} collegato a uno dei due. Ognuna deve agganciare un concetto da esame. In italiano, termini tecnici in inglese se si usano così.\nRispondi solo con JSON: [{"materia":"…","titolo":"max 8 parole","testo":"max 55 parole","aggancio":"il concetto d'esame da ricordare, max 15 parole"}]`, { cache: fresh ? false : { gcTime: 864e5 } });
    if (!Array.isArray(r)) throw { code: 'invalid_json' };
    const box = $('hFactBox'); box.textContent = '';
    for (const f of r.slice(0, 3)) {
      const d = document.createElement('div'); d.className = 'fact';
      const tg = document.createElement('span'); tg.className = 'tg'; tg.textContent = String(f.materia || '');
      const b = document.createElement('b'); b.textContent = String(f.titolo || '');
      const p = document.createElement('p'); p.textContent = String(f.testo || '');
      const s = document.createElement('p'); s.className = 'small mut'; s.textContent = f.aggancio ? 'Da ricordare: ' + f.aggancio : '';
      d.append(tg, b, p, s); box.append(d);
    }
    $('hFactMsg').textContent = '';
    $('hFacts').textContent = 'Altre curiosità'; $('hFacts').hidden = false;
  } catch (e) { console.warn(e); $('hFactMsg').textContent = sErr(e); $('hFacts').hidden = false; }
}
// l'IA non parte da sola: prima si legge che cosa esce e a chi, poi si preme
function proponi() {
  const i = window.NS_INFO || {}, T = window.I18N && window.I18N.t ? window.I18N.t : t => t;
  $('hFactBox').innerHTML = `<p class="mut">${H(T('Se premi, partono i nomi dei tuoi esami e l\'argomento di oggi, a'))} ${H(i.label || i.provider || T('il servizio di IA collegato'))}.</p>`;
  $('hFacts').textContent = 'Scrivi tre curiosità'; $('hFacts').hidden = false;
}
$('hFacts').onclick = () => busy($('hFacts'), null, () => facts(true));
function newsItem(title, href, meta, src) {
  const li = document.createElement('li');
  const a = document.createElement(href ? 'a' : 'span'); a.textContent = title; if (href) { a.href = href; a.target = '_blank'; a.rel = 'noopener'; }
  const s = document.createElement('small'); s.textContent = meta;
  li.append(a, s);
  if (src) { const z = document.createElement('small'); z.textContent = src; li.append(z); }
  return li;
}
let newsOn = false;
// «Ultime novità» secondo la facoltà (web/novita.js): PubMed e bioRxiv/medRxiv per le biomediche, OpenAlex per le altre.
// Una richiesta al giorno per riquadro: la data è nella richiesta e la cache dura 24 ore.
const NEWS_ERR = ['needs_reauth', 'server_not_connected', 'not_in_manifest', 'blocked_by_policy', 'approval_required'];
const oraCache = ev => { const c = ev.result && ev.result.cache; return c ? ' · aggiornato alle ' + new Date(c.storedAt).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }) : ''; };
const autori = (primo, n) => primo ? primo + (n > 1 ? ' et al.' : '') : '';
function news() {
  if (newsOn) return; newsOn = true;
  if (!mcp) { $('hPub').innerHTML = $('hBio').innerHTML = `<li class="mut">${H(NO_MCP)}</li>`; return; }
  const R = window.NOVITA ? window.NOVITA.riquadri(NSP.disciplina || '', PI.today()) : [];
  const posti = { pub: ['hPub', 'hPubH', 'hPubT'], pre: ['hBio', 'hBioH', 'hBioT'] };
  for (const r of R) {
    const [ul0, h0, t0] = posti[r.id];
    $(h0).innerHTML = `${H(r.titolo)} <span class="small mut">${H(r.fonte)}</span>`;
    const nome = r.server === 'bioRxiv' && r.input.server === 'medrxiv' ? 'medRxiv' : r.server;
    mcp.watchTool(r.server, r.tool, r.input, async ev => {
      const ul = $(ul0);
      if (ev.type === 'error') { if (!ul.querySelector('a') || NEWS_ERR.includes(ev.error && ev.error.code)) ul.innerHTML = `<li class="mut">${H(mErr(ev.error, nome))}</li>`; return; }
      const p = payloadOf(ev.result);
      if (r.tool === 'search_articles') {
        const ids = (p && p.pmids || []).slice(0, 8);
        if (!ids.length) { ul.innerHTML = '<li class="mut">Nessun articolo trovato.</li>'; return; }
        try {
          const m = await call('PubMed', 'get_article_metadata', { pmids: ids }, window.NOVITA.GIORNO);
          ul.textContent = '';
          for (const a of (m && m.articles) || []) {
            const pmid = a.identifiers && a.identifiers.pmid || a.pmid;
            const j = a.journal && (a.journal.iso_abbreviation || a.journal.title) || '';
            ul.append(newsItem(a.title || '', pmid ? 'https://pubmed.ncbi.nlm.nih.gov/' + encodeURIComponent(pmid) + '/' : '', [j, pubDate(a.publication_date)].filter(Boolean).join(' · '), a.doi ? 'DOI ' + a.doi : ''));
          }
        } catch (e) { ul.innerHTML = `<li class="mut">${H(mErr(e, 'PubMed'))}</li>`; return; }
      } else if (r.tool === 'search_preprints') {
        const rs = ((p && p.results) || []).slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
        ul.textContent = '';
        if (!rs.length) { ul.innerHTML = '<li class="mut">Nessun preprint negli ultimi giorni.</li>'; return; }
        for (const x of rs.slice(0, 8)) { const au = String(x.authors || '').split(';').filter(Boolean); ul.append(newsItem(x.title || '', x.doi ? 'https://doi.org/' + encodeURI(x.doi) : '', [dIt(x.date), autori(au[0] && au[0].trim(), au.length)].filter(Boolean).join(' · '))); }
      } else {
        const rs = (p && p.results) || [];
        ul.textContent = '';
        if (!rs.length) { ul.innerHTML = '<li class="mut">Nessun articolo trovato.</li>'; return; }
        for (const x of rs.slice(0, 8)) ul.append(newsItem(x.title || '', /^https:\/\//.test(x.url || '') ? x.url : '', [x.source, dIt(x.date), autori(x.first_author, x.authors_count)].filter(Boolean).join(' · '), r.input.sort === 'cited' && x.cited ? (x.cited === 1 ? '1 citazione' : x.cited + ' citazioni') : ''));
      }
      $(t0).textContent = 'Da ' + nome + oraCache(ev);
    }, { cache: { staleTime: window.NOVITA.GIORNO, gcTime: 2 * window.NOVITA.GIORNO } });
  }
}
inits.home = () => { pickCards(); };
lab.show_home = renderHome;
window.addEventListener('piano-update', () => { if (curView === 'home') renderHome(); if (curView === 'fatti') renderFatti(); if (!$('hCards').querySelector('.flip')) pickCards(); });

/* =================================================================
   ESAMI FATTI
   ================================================================= */
const FATTI = [];
const leggiFatti = () => { FATTI.length = 0; FATTI.push(...(NSP.superati || []).map(f => Object.assign({ cfu: 0, voto: '', d: '', keys: [f.k] }, f))); };
leggiFatti();
window.addEventListener('profilo', () => { leggiFatti(); for (const k of Object.keys(CO)) if (CO[k][1] !== 'extra') delete CO[k]; Object.assign(CO, NSP.corsi || {}); });
lab.fattiStats = () => { let sum = 0, cfu = 0, lodi = 0, n = 0; for (const f of FATTI) { const v = vnum(votoOf(f)); if (v == null) continue; sum += v * f.cfu; cfu += f.cfu; n++; if (/L/i.test(votoOf(f))) lodi++; } return { media: cfu ? sum / cfu : 0, cfu, lodi, n }; };
// voto in trentesimi in qualsiasi forma («28/30», «30 e lode», «30 cum laude») → «28», «30L»
const votoNorm = v => { const t = String(v == null ? '' : v).trim().toLowerCase().replace(/\s*\/\s*30\b/, '').replace(/\s+/g, ' '); return /^30\s*(l|e\s*l(ode)?|con\s*lode|cum\s*laude|\+)$/.test(t) ? '30L' : t.toUpperCase(); };
const votoOf = f => votoNorm(f.voto || (f.pend ? String(FAT.data.voti[f.k] || '') : ''));
const vnum = v => { const m = /^(\d{2})(L)?$/i.exec(String(v).trim()); return m && +m[1] >= 18 && +m[1] <= 30 ? +m[1] : null; };
let fCur = null, fQcur = null;
function renderFatti() {
  const t = PI.today();
  let sum = 0, cfu = 0, lodi = 0, nreg = 0;
  for (const f of FATTI) { const v = vnum(votoOf(f)); if (v == null) continue; sum += v * f.cfu; cfu += f.cfu; if (/L/i.test(votoOf(f))) lodi++; if (!f.pend || t >= f.d) nreg++; }
  const media = cfu ? sum / cfu : 0;
  const pend = FATTI.filter(f => f.pend && t < f.d);
  $('fKpi').innerHTML = `<div class="kpi"><b>${media ? media.toFixed(2).replace('.', ',') : '—'}</b><span>media ponderata</span></div>` +
    `<div class="kpi"><b>${media ? (media * 11 / 3).toFixed(1).replace('.', ',') : '—'}</b><span>base di laurea su 110</span></div>` +
    `<div class="kpi"><b>${FATTI.reduce((a, f) => a + f.cfu, 0)}</b><span>CFU degli esami superati</span></div>` +
    `<div class="kpi"><b>${lodi}</b><span>${lodi === 1 ? 'lode' : 'lodi'}</span></div>` +
    (nc(NSP.cfuTotali) ? `<div class="kpi"><b>${FATTI.reduce((a, f) => a + f.cfu, 0)}/${nc(NSP.cfuTotali)}</b><span>CFU del corso</span></div>` : '');
  renderAtt();
  const CA = Object.values(PI.cardsAll());
  $('fList').innerHTML = FATTI.map(f => {
    const v = votoOf(f), nc = CA.filter(c => f.keys.includes(c.ex) || c.ex === f.k).length;
    return `<div class="fx"><h3><a href="#esame/${encodeURIComponent(f.k)}">${H(f.n)}</a></h3>` +
      (f.pend ? `<div><span class="pend">${t < f.d ? 'Superato · da verbalizzare il ' + H(dIt(f.d)) : 'Superato · verbalizzazione del ' + H(dIt(f.d))}</span></div>` : `<div class="vt">${H(v === '30L' ? '30 e lode' : v || (f.idoneita ? 'Idoneità' : '—'))}</div>`) +
      `<div class="meta">${window.CFU.mostra(f.cfu)} CFU${f.pend ? '' : ' · ' + H(dIt(f.d))}${nc ? ' · ' + nc + ' flashcard' : ''}</div>` +
      (f.moduli && f.moduli.length ? `<div class="small mut">Moduli: ${f.moduli.map(m => H(m.n) + (m.cfu ? ' (' + window.CFU.mostra(m.cfu) + ' CFU' + (m.voto ? ', ' + H(m.voto) : '') + ')' : m.voto ? ' (' + H(m.voto) + ')' : '')).join(' · ')}</div>` : '') +
      (f.media ? `<div class="small mut">Media dei moduli: ${String(f.media.toFixed(2)).replace('.', ',')}</div>` : '') +
      `<div class="row"><button class="btn pri" type="button" data-rip="${f.k}">Ripassa</button><button class="btn" type="button" data-cerca="${f.k}">Cerca nei materiali</button><a class="btn" href="#esame/${encodeURIComponent(f.k)}/dati">Modifica</a></div></div>`;
  }).join('');
}
/* ---------- tirocini e attività: ore segnate man mano, separate per anno */
// ogni attività ha un codice fisso (web/tirocinio.js): quello del profilo, o quello di prima per chi non l'ha ancora
const TIRO = window.TIROCINIO;
const ATT = () => TIRO.conId((NSP.attivita || []).map(a => Object.assign({ cfu: 0, anno: 0 }, a)).concat(TIR.data.extra || []));
const attDati = (id, a) => { const d = (TIR.data.a[id] = TIR.data.a[id] || { ore: [], hpc: 25, fatto: false }); if (a && a.n && d.n !== a.n) d.n = a.n; return d; };
// le attività aggiunte a mano ricevono il codice una volta sola; prima si tiene una copia del registro
function migraTirocinio() {
  const ex = TIR.data.extra || []; if (!ex.some(a => !TIRO.idOk(a.id))) return;
  try { localStorage.setItem('lab-lab/tirocinio-prima-dei-codici', JSON.stringify(TIR.data)); } catch (e) { /* copia non riuscita: si procede lo stesso, i codici sono quelli di prima */ }
  TIR.data.extra = TIRO.conId(ex); TIR.save();
}
const nf = x => (Math.round(x * 10) / 10).toString().replace('.', ',');
function renderAtt() {
  migraTirocinio();
  if ($('tiC') && !$('tiC').options.length) $('tiC').innerHTML = window.CFU.opzioni(null, 60);
  const L = ATT(); $('fAttB').hidden = !L.length && !(MODE !== 'phd' && MODE !== 'curioso');
  if (!L.length) { $('fAtt').innerHTML = '<p class="small mut">Nessun tirocinio o attività: caricando il piano di studi nella configurazione vengono aggiunti da soli, oppure aggiungili qui sotto.</p>'; return; }
  const anni = [...new Set(L.map(a => a.anno || 0))].sort((x, y) => (x || 9) - (y || 9));
  let tf = 0, tr = 0, cm = 0, ct = 0;
  const html = anni.map(an => {
    const G = L.filter(a => (a.anno || 0) === an);
    const righe = G.map(a => {
      const d = attDati(a.id, a), fatte = d.ore.reduce((s, o) => s + (+o.h || 0), 0), req = (nc(a.cfu) || 0) * (+d.hpc || 25);
      const pc = req ? Math.min(100, fatte / req * 100) : (d.fatto ? 100 : 0), finito = d.fatto || (req && fatte >= req);
      const cfuM = a.cfu ? (finito ? a.cfu : Math.min(a.cfu, fatte / (+d.hpc || 25))) : 0;
      tf += fatte; tr += req; cm += cfuM; ct += nc(a.cfu) || 0;
      return `<div class="tic" data-att="${H(a.id)}"><div class="tih"><b><a href="#tirocinio/${encodeURIComponent(a.id)}">${H(a.n)}</a></b><span class="small mut">${a.cfu ? window.CFU.mostra(a.cfu) + ' CFU · ' + nf(req) + ' ore' : 'CFU non indicati'}</span><span class="sp"></span>${finito ? '<span class="ok">Completato</span>' : `<span class="small">${nf(fatte)} di ${req ? nf(req) : '?'} ore</span>`}</div>
        <div class="tibar" role="progressbar" aria-label="Ore di ${H(a.n)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pc)}"><i style="width:${pc.toFixed(1)}%"></i></div>
        <div class="small mut">${nf(fatte)} ore fatte${req ? ` · ${Math.round(pc)}% · ${nf(cfuM)} CFU maturati su ${window.CFU.mostra(a.cfu)}` : ''}${!finito && req > fatte ? ` · mancano ${nf(req - fatte)} ore` : ''}</div>
        <div class="tif"><input type="date" data-td value="${PI.today()}" aria-label="Data"><input type="number" data-th min="0.5" max="24" step="0.5" placeholder="Ore" aria-label="Ore svolte"><input type="text" data-tn placeholder="Cosa hai fatto (facoltativo)" aria-label="Nota"><button class="btn pri" type="button" data-tadd>Segna ore</button></div>
        ${d.ore.length ? `<details class="small"><summary>Registro (${d.ore.length} ${d.ore.length === 1 ? 'giorno' : 'giorni'})</summary><ul class="til">${d.ore.map((o, i) => ({ o, i })).sort((x, y) => String(y.o.d).localeCompare(String(x.o.d))).map(({ o, i }) => `<li>${H(dIt(o.d))} · <b>${nf(+o.h)} ore</b>${o.nota ? ' · ' + H(o.nota) : ''}<button type="button" data-tdel="${i}" aria-label="Cancella">✕</button></li>`).join('')}</ul></details>` : ''}
        <div class="tif small"><label>Ore per CFU <input type="number" data-thpc min="1" max="50" value="${H(d.hpc)}"></label><label><input type="checkbox" data-tfatto ${d.fatto ? 'checked' : ''}> Completato</label>${TIRO.conId(TIR.data.extra || []).some(x => x.id === a.id) ? '<button class="btn" type="button" data-trm>Togli</button>' : ''}</div></div>`;
    }).join('');
    const fa = G.reduce((s, a) => s + attDati(a.id).ore.reduce((x, o) => x + (+o.h || 0), 0), 0), rq = G.reduce((s, a) => s + (nc(a.cfu) || 0) * (+attDati(a.id).hpc || 25), 0);
    return `<p class="tiy">${an ? an + '° anno' : 'Anno non indicato'}${rq ? ` · ${nf(fa)} di ${nf(rq)} ore` : ''}</p>${righe}`;
  }).join('');
  $('fAtt').innerHTML = (tr ? `<p class="small"><b>In tutto:</b> ${nf(tf)} di ${nf(tr)} ore · ${nf(cm)} CFU maturati su ${window.CFU.mostra(ct)}</p>` : '') + html + orfaniHtml(L);
}
// ore rimaste sotto un nome che non c'è più (attività rinominata prima dei codici fissi, o tolta dal profilo)
function orfaniHtml(L) {
  const O = TIRO.orfani(TIR.data, L.map(a => a.id)); if (!O.length) return '';
  const opz = L.map(a => `<option value="${H(a.id)}">${H(a.n)}${a.anno ? ' · ' + a.anno + '° anno' : ''}</option>`).join('');
  return `<div class="tic tiorf"><p class="small"><b>Ore segnate sotto un nome che non c'è più.</b> Ricollegale all'attività giusta: le ore si sommano, non si perde niente.</p>
    ${O.map(o => `<div class="row small" data-orf="${H(o.id)}"><span>${H(o.nome)} · ${nf(o.ore)} ore in ${o.giorni} ${o.giorni === 1 ? 'giorno' : 'giorni'}</span><span class="sp"></span>
      <label>Ricollega a… <select data-orfa aria-label="Ricollega ${H(o.nome)} a">${opz}</select></label><button class="btn" type="button" data-orfok>Ricollega</button></div>`).join('')}</div>`;
}
// per la pagina del tirocinio (web/tiropag.js): stesso registro, stesse attività
lab.tirStore = TIR; lab.attivita = ATT; lab.attDati = attDati; lab.renderAtt = () => { if (curView === 'fatti') renderAtt(); };
$('fAtt').addEventListener('click', e => {
  const b = e.target.closest('[data-orfok]'); if (!b) return;
  const r = b.closest('[data-orf]'), a = r.querySelector('[data-orfa]').value; if (!a) return;
  TIR.data = Object.assign(TIR.data, TIRO.ricollega(TIR.data, r.dataset.orf, a)); TIR.save(); renderAtt();
});
$('fAtt').addEventListener('click', e => {
  const c = e.target.closest('[data-att]'); if (!c) return;
  const d = attDati(c.dataset.att);
  if (e.target.closest('[data-tadd]')) {
    const h = +c.querySelector('[data-th]').value, dt = c.querySelector('[data-td]').value || PI.today();
    if (!(h > 0 && h <= 24)) { const i = c.querySelector('[data-th]'); i.setCustomValidity('Scrivi le ore svolte (da 0,5 a 24)'); i.reportValidity(); setTimeout(() => i.setCustomValidity(''), 2500); return; }
    window.TURNI.metti(d, { d: dt, h, nota: c.querySelector('[data-tn]').value.trim().slice(0, 200), st: 'f' }); TIR.save(); renderAtt(); return;
  }
  const del = e.target.closest('[data-tdel]');
  if (del) { window.TURNI.sistema(d); window.TURNI.togli(d, d.ore[+del.dataset.tdel].id); TIR.save(); renderAtt(); return; }
  if (e.target.closest('[data-trm]')) { if (d.ore.length && !confirm('Togliere questa attività e le ore segnate?')) return; TIR.data.extra = TIRO.conId(TIR.data.extra || []).filter(x => x.id !== c.dataset.att); delete TIR.data.a[c.dataset.att]; TIR.save(); renderAtt(); }
});
$('fAtt').addEventListener('change', e => {
  const c = e.target.closest('[data-att]'); if (!c) return;
  const d = attDati(c.dataset.att);
  if (e.target.matches('[data-thpc]')) { const v = Math.round(+e.target.value); if (v >= 1 && v <= 50) { d.hpc = v; TIR.save(); renderAtt(); } return; }
  if (e.target.matches('[data-tfatto]')) { d.fatto = e.target.checked; TIR.save(); renderAtt(); }
});
$('tiAdd').onclick = () => {
  const n = $('tiN').value.trim(); if (!n) { $('tiN').focus(); return; }
  // CFU a mezzi punti (1,5 resta 1,5), dal menu di sempre (web/cfu.js)
  const a = { id: TIRO.nuovoId(), n: n.slice(0, 120), anno: Math.max(0, Math.min(6, Math.round(+$('tiA').value || 0))), cfu: window.CFU.pulisci(window.CFU.leggi($('tiC').value), 60) };
  if (ATT().some(x => x.n.toLowerCase() === a.n.toLowerCase() && (+x.anno || 0) === a.anno)) { $('tiN').setCustomValidity('C\'è già'); $('tiN').reportValidity(); setTimeout(() => $('tiN').setCustomValidity(''), 2000); return; }
  // sul computer entra nel profilo, come le altre voci; altrove (telefono, profilo d'esempio) resta nel registro
  if (window.DATI && !window.DATI.fermo()) { window.DATI.nuovo({ id: a.id, n: a.n, cfu: a.cfu, anno: a.anno, tipo: 'tirocinio' }).then(renderAtt).catch(e => { $('tiN').setCustomValidity(e.message || String(e)); $('tiN').reportValidity(); setTimeout(() => $('tiN').setCustomValidity(''), 3000); }); }
  else { TIR.data.extra = (TIR.data.extra || []).concat([a]); TIR.save(); }
  $('tiN').value = $('tiA').value = ''; $('tiC').innerHTML = window.CFU.opzioni(null, 60); renderAtt();
};
$('fList').addEventListener('click', e => {
  const r = e.target.closest('[data-rip]'), c = e.target.closest('[data-cerca]');
  if (r) openFatto(r.dataset.rip);
  if (c) { const f = FATTI.find(x => x.k === c.dataset.cerca); lab.go('corso', () => { $('cEx').value = f.keys[0]; $('cQ').focus(); }); }
});
lab.ripassaFatto = k => { if (FATTI.some(f => f.k === k)) lab.go('fatti', () => openFatto(k)); };
function openFatto(k) {
  fCur = FATTI.find(f => f.k === k); fQcur = null;
  $('fWork').hidden = false; $('fWT').textContent = 'Ripasso: ' + fCur.n;
  $('fQ').hidden = true; $('fAnsW').hidden = true; $('fOut').textContent = ''; $('fMsg').textContent = ''; $('fHits').textContent = ''; $('fCard').hidden = true;
  $('fWork').scrollIntoView({ behavior: 'smooth' });
  Promise.all(fCur.keys.map(loadC)).then(a => {
    const files = new Map(); for (const c of a.flat()) files.set(c.s, (files.get(c.s) || 0) + 1);
    $('fNf').textContent = files.size;
    $('fFiles').innerHTML = [...files.keys()].sort().map(s => `<li>${H(s)}</li>`).join('');
  }).catch(e => { console.warn(e); $('fNf').textContent = '0'; });
}
$('fClose').onclick = () => { $('fWork').hidden = true; fCur = null; };
async function fPassages(topic, n) {
  const all = (await Promise.all(fCur.keys.map(loadC))).flat();
  if (topic) { const h = search(all, topic, n || 8); if (h.length) return h; }
  const good = all.filter(c => c.t.length > 500);
  const start = Math.floor(Math.random() * Math.max(1, good.length - 4));
  return good.slice(start, start + Math.min(n || 6, 6));
}
const fCtx = () => `Esame già superato: ${fCur.n} (${window.nsCorso()}, Italia). Lo studente lo sta ripassando.`;
$('fAsk').onclick = () => busy($('fAsk'), $('fMsg'), async () => {
  if (!sample) throw { code: 'no_sample' };
  $('fMsg').textContent = 'L\'IA prepara la domanda…';
  const hs = await fPassages($('fTopic').value.trim(), 6);
  const r = await askJson(`${fCtx()}\nPassaggi dai materiali del corso:\n${passages(hs)}\n\nFai UNA domanda d'esame orale basata su questi passaggi, come la farebbe il professore, in italiano. Indica i punti chiave che una risposta completa deve toccare.\nRispondi solo con JSON: {"domanda":"…","punti":["…"],"fonti":[numeri dei passaggi]}`);
  if (typeof r.domanda !== 'string') throw { code: 'invalid_json' };
  fQcur = { q: r.domanda, punti: Array.isArray(r.punti) ? r.punti.map(String) : [], hs, src: (Array.isArray(r.fonti) ? r.fonti : []).map(n => hs[n - 1]).filter(Boolean) };
  $('fQ').hidden = false; $('fQ').textContent = r.domanda;
  $('fAnsW').hidden = false; $('fAns').value = ''; $('fCard').hidden = true;
  $('fOut').textContent = fQcur.src.length ? 'Fonte: ' + fQcur.src.map(h => h.s + (h.p ? ' · ' + h.p : '')).join('; ') : '';
  $('fMsg').textContent = '';
});
$('fEval').onclick = () => {
  if (!fQcur) { $('fMsg').textContent = 'Prima chiedi una domanda.'; return; }
  if (!$('fAns').value.trim()) { $('fMsg').textContent = 'Scrivi la tua risposta.'; return; }
  busy($('fEval'), $('fMsg'), async () => {
    $('fMsg').textContent = 'L\'IA valuta…';
    const r = await askJson(`${fCtx()}\nPassaggi dai materiali:\n${passages(fQcur.hs)}\n\nDomanda: ${fQcur.q}\nPunti attesi: ${fQcur.punti.join('; ')}\nRisposta dello studente:\n${$('fAns').value.trim().slice(0, 8000)}\n\nValuta come all'esame, in italiano, in modo onesto e costruttivo. Rispondi solo con JSON: {"voto": numero da 18 a 30, "giudizio":"2 frasi","mancava":["…"],"imprecisioni":["…"],"risposta_modello":"max 150 parole"}`);
    fQcur.model = String(r.risposta_modello || '');
    const out = $('fOut'); out.textContent = '';
    const add = (tag, txt) => { const e = document.createElement(tag); e.textContent = txt; out.append(e); return e; };
    add('div', (r.voto != null ? r.voto : '–') + '/30').className = 'vote';
    add('p', String(r.giudizio || ''));
    for (const [h, a] of [['Cosa mancava', r.mancava], ['Imprecisioni', r.imprecisioni]]) { add('h4', h); const ul = document.createElement('ul'); for (const x of (Array.isArray(a) && a.length ? a : ['Niente da segnalare.'])) { const li = document.createElement('li'); li.textContent = String(x); ul.append(li); } out.append(ul); }
    add('h4', 'Risposta modello'); add('p', fQcur.model);
    $('fCard').hidden = !fQcur.model; $('fMsg').textContent = '';
  });
};
$('fCard').onclick = () => { if (!fQcur || !fQcur.model) return; PI.addCard(fQcur.q, fQcur.model, fCur.k, null); $('fCard').hidden = true; $('fMsg').textContent = 'Salvata tra le flashcard: la rivedi domani nel planner.'; };
$('fGen').onclick = () => busy($('fGen'), $('fMsg'), async () => {
  if (!sample) throw { code: 'no_sample' };
  $('fMsg').textContent = 'L\'IA scrive le flashcard…';
  const tp = $('fTopic').value.trim(), hs = await fPassages(tp, 8);
  const r = await askJson(`${fCtx()}\nPassaggi dai materiali del corso:\n${passages(hs)}\n\nCrea 8 flashcard d'esame${tp ? ' su «' + tp + '»' : ''} basate solo su questi passaggi, in inglese come il corso: domande precise, risposte di massimo 40 parole. Rispondi solo con JSON: [{"q":"…","a":"…"}]`);
  if (!Array.isArray(r)) throw { code: 'invalid_json' };
  let n = 0; for (const c of r.slice(0, 10)) if (c && c.q && c.a) { PI.addCard(c.q, c.a, fCur.k, null); n++; }
  $('fMsg').textContent = n + ' flashcard aggiunte: le trovi da domani nel planner, sezione Flashcard.';
  renderFatti();
});
$('fSum').onclick = () => busy($('fSum'), $('fMsg'), async () => {
  if (!sample) throw { code: 'no_sample' };
  const tp = $('fTopic').value.trim(), hs = await fPassages(tp, 8), out = $('fOut');
  $('fQ').hidden = true; $('fAnsW').hidden = true; $('fMsg').textContent = 'L\'IA scrive…';
  const { text } = await sample(`${fCtx()}\nPassaggi dai materiali del corso:\n${passages(hs)}\n\nScrivi un riassunto di ripasso in italiano (circa 300 parole)${tp ? ' su «' + tp + '»' : ' dei concetti principali di questi passaggi'}: titoletti brevi, concetti chiave, collegamenti tra argomenti, cita i passaggi così [n]. Testo semplice, niente markdown.`, { cache: { gcTime: 864e5 }, onText: ({ text }) => { out.textContent = text; } });
  out.textContent = text + '\n\nFonti: ' + hs.map((h, i) => `[${i + 1}] ${h.s}${h.p ? ' · ' + h.p : ''}`).join('; ');
  $('fMsg').textContent = '';
});
async function fSearch() {
  const q = $('fSearch').value.trim(); if (!q || !fCur) return;
  const box = $('fHits'); box.innerHTML = '<p class="mut">Cerco…</p>';
  try { const hs = await searchIn(fCur.keys, q, 15); box.innerHTML = hs.length ? hs.map((h, i) => hitHtml(h, i, q, true)).join('') : '<p class="mut">Nessun passaggio trovato. Prova con un termine in inglese.</p>'; }
  catch (e) { box.innerHTML = '<p class="msg">Non riesco a caricare i materiali: ricarica la pagina.</p>'; }
}
$('fGo').onclick = fSearch;
$('fSearch').addEventListener('keydown', e => { if (e.key === 'Enter') fSearch(); });
lab.show_fatti = renderFatti;
FAT.on(() => { if (curView === 'fatti') renderFatti(); });
TIR.on(() => { if (curView === 'fatti') renderAtt(); });

/* =================================================================
   MATERIALI DEI CORSI
   ================================================================= */
let cLast = null;
inits.corso = () => { $('cEx').innerHTML = coOpts('<option value="all">Tutti i corsi</option>'); };
async function cSearch() {
  const raw = $('cQ').value.trim(); if (!raw) { $('cQ').focus(); return; }
  let ks = $('cEx').value === 'all' ? Object.keys(CO) : [$('cEx').value];
  if ($('cEx').value === 'all') { const p = norm(raw).split(/\W+/).map(w => PROF[w]).filter(Boolean); if (p.length) { ks = [...new Set(p)]; $('cEx').value = ks[0]; } }
  $('cInfo').textContent = ks.length > 1 ? 'Carico i materiali di tutti i corsi (la prima volta ci vuole qualche secondo)…' : 'Cerco…';
  $('cGo').disabled = true;
  try {
    const t0 = performance.now(), hs = await lab.searchIn(ks, raw, 20);
    cLast = { q: raw, hs: hs.slice(0, 10) };
    $('cHits').innerHTML = hs.length ? hs.map((h, i) => hitHtml(h, i, raw, true)).join('') : '<p class="mut">Nessun passaggio trovato. Prova un sinonimo o il termine in inglese (i materiali sono quasi tutti in inglese).</p>';
    $('cInfo').textContent = hs.length ? `${hs.length} passaggi più pertinenti${ks.length === 1 ? ' in ' + coName(ks[0]) : ''} · ${Math.round(performance.now() - t0)} ms` : '';
    $('cAsk').disabled = !hs.length; $('cAns').textContent = ''; $('cMsg').textContent = '';
    // «Chiedi all'IA» compare solo dopo una ricerca con risultati; senza risultati si chiude
    $('cAskApri').hidden = !hs.length; if (!hs.length) cAskApri(false);
  } catch (e) { console.warn(e); $('cInfo').textContent = 'Non riesco a caricare i materiali: ricarica la pagina.'; }
  finally { $('cGo').disabled = false; }
}
$('cGo').onclick = cSearch;
function cAskApri(o) { $('cAskBox').hidden = !o; $('cAskApri').setAttribute('aria-expanded', String(!!o)); }
$('cAskApri').onclick = () => { const o = $('cAskBox').hidden; cAskApri(o); if (o) $('cAsk').focus(); };
$('cAskX').onclick = () => { cAskApri(false); $('cAskApri').focus(); };
$('cQ').addEventListener('keydown', e => { if (e.key === 'Enter') cSearch(); });
$('cAsk').onclick = () => busy($('cAsk'), $('cMsg'), async () => {
  if (!sample) throw { code: 'no_sample' };
  if (!cLast) return;
  const out = $('cAns'); $('cMsg').textContent = 'L\'IA legge i passaggi…';
  const { text } = await sample(`Sei un tutor per uno studente di ${window.nsCorso()}. Rispondi in italiano alla domanda dello studente usando SOLO i passaggi numerati qui sotto, presi dai materiali dei suoi corsi (slide, sbobine, trascrizioni, articoli). Cita i passaggi tra parentesi quadre, es. [2]. Se la domanda chiede dove un professore parla di qualcosa, elenca file e pagina o slide. Se i passaggi non bastano, dillo e indica cosa cercare. Testo semplice, niente markdown.\n\nDomanda: ${cLast.q}\n\nPassaggi:\n${passages(cLast.hs)}`, { cache: { gcTime: 864e5 }, onText: ({ text }) => { out.textContent = text; $('cMsg').textContent = ''; } });
  out.textContent = text; $('cMsg').textContent = '';
});

/* =================================================================
   MECCANISMI
   ================================================================= */
let mCur = null;
inits.meccanismi = () => { $('mEx').innerHTML = coOpts('<option value="">Nessun corso in particolare</option>'); renderMSaved(); renderMPresets(); $('mPre').onclick = e => { const tv = e.target.closest('[data-tav]'); if (tv) { $('mPre').querySelectorAll('.pill.on').forEach(x => x.classList.remove('on')); tv.classList.add('on'); renderTav(tv.dataset.tav); $('mOut').scrollIntoView({ behavior: 'smooth' }); return; } const b = e.target.closest('[data-pre]'); if (b) { $('mPre').querySelectorAll('.pill.on').forEach(x => x.classList.remove('on')); b.classList.add('on'); const p = window.MECP.P[b.dataset.pre]; mCur = { q: p.titolo, r: p }; renderMec(p, p.titolo, true); $('mOut').scrollIntoView({ behavior: 'smooth' }); } }; renderMCat(); if (!mCur) mShow('cat'); };
function renderTav(id) {
  const T = window.MECT; if (!T || !T.F[id]) return;
  mCur = { tav: id }; const wh = mWhere('t:' + id); mShow('det', wh[0], wh[1], T.F[id].titolo);
  const box = $('mOut'); box.textContent = '';
  const h = document.createElement('h2'); h.textContent = T.F[id].titolo; box.append(h);
  const d = document.createElement('div'); box.append(d);
  T.render(d, id, {
    onMol: MK.molecole && !viewOff('molecole') ? n => lab.openMol(n, 'tgt') : null,
    onCorso: (q, k) => lab.go('corso', () => { const s = $('cEx'); if (s) s.value = [...s.options].some(o => o.value === k) ? k : 'all'; $('cQ').value = q; $('cGo').click(); })
  });
}
/* ---------- Catalogo dei meccanismi: per funzione, e in ogni funzione dal generale al molecolare ---------- */
const M_FUN = PK.catalogo || [];
const M_LV = PK.livelli || {};
function mFunList() {
  const T = window.MECT, P = window.MECP, ok = r => r[0] === 't' ? !!(T && T.F[r.slice(2)]) : !!(P && P.P[r.slice(2)]);
  const out = M_FUN.map(([k, t, d, subs]) => [k, t, d, subs.map(([g, rs]) => [g, rs.filter(ok)]).filter(([, rs]) => rs.length)]);
  const used = new Set(out.flatMap(f => f[3].flatMap(s => s[1])));
  const rest = [...(T ? T.LIST.map(id => 't:' + id) : []), ...(P ? P.LIST.flatMap(([, ids]) => ids.map(id => 'p:' + id)) : [])].filter(r => !used.has(r));
  if (rest.length) out.push(['altro', 'Altri meccanismi', '', [['', rest]]]);
  return out.filter(f => f[3].length);
}
const mWhere = ref => { for (const [, t, , subs] of mFunList()) for (const [g, rs] of subs) if (rs.includes(ref)) return [t, g]; return ['', '']; };
const mName = ref => { const id = ref.slice(2); if (ref[0] === 't') { const f = window.MECT.F[id]; return f.breve || f.titolo; } return MSHORT[id] || window.MECP.P[id].titolo.split(':')[0]; };
function mShow(mode, area, grp, title) {
  const cat = $('mCat'), det = $('mDet'); if (!cat || !det) return;
  cat.hidden = mode !== 'cat'; det.hidden = mode === 'cat';
  if (mode === 'det') $('mCrumb').innerHTML = `<button class="lnk" type="button" data-mcat="1">Meccanismi</button>${area ? `<span aria-hidden="true">›</span><span>${H(area)}</span>` : ''}${grp ? `<span aria-hidden="true">›</span><span>${H(grp)}</span>` : ''}<span aria-hidden="true">›</span><b>${H(title || '')}</b>`;
}
function mThumb(f) {
  const st = '<style>text{font:13px system-ui,sans-serif;fill:#3a3028}.tl path{stroke:#9a8f84;fill:none}.tl circle{fill:#9a8f84}.ray,.rotg,.adgrp,.drugg,.achg,.flowNa,.adgoff{display:none}</style>';
  let svg = ''; try { svg = f.svg(); } catch (e) { svg = ''; }
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f.w} ${f.h}"><rect width="100%" height="100%" fill="#fff"/>${st}${svg}</svg>`);
}
const mDesc = t => { const x = String(t || '').replace(/^\([A-Z]\)\s*/, ''); const m = x.match(/^.{40,170}?[.:;](\s|$)/); return (m ? m[0] : x.slice(0, 160) + '…').trim(); };
function mCard(ref, step) {
  const id = ref.slice(2), T = window.MECT, P = window.MECP;
  if (ref[0] === 't') {
    const f = T.F[id];
    return `<article class="mcard" data-q="${H((f.titolo + ' ' + f.gruppo + ' ' + f.didascalia).toLowerCase())}"><button type="button" class="mthumb" data-tav="${H(id)}" aria-label="Apri ${H(f.titolo)}"><img alt="" loading="lazy" src="${mThumb(f)}"></button><div class="mcb"><span class="mlv">${step ? step + ' · ' : ''}${H(M_LV[id] || 'Tavola')}</span><h4>${H(f.titolo)}</h4><p>${H(mDesc(f.didascalia))}</p><button class="btn sm pri" type="button" data-tav="${H(id)}">Esplora</button></div></article>`;
  }
  const p = P.P[id];
  return `<article class="mcard" data-q="${H((p.titolo + ' ' + id).toLowerCase())}"><button type="button" class="mthumb manim" data-pre="${H(id)}" aria-label="Apri ${H(p.titolo)}"><span aria-hidden="true">▶</span><b>Schema animato</b></button><div class="mcb"><span class="mlv">${step ? step + ' · ' : ''}Molecolare · animato</span><h4>${H(p.titolo)}</h4><p>Molecole nei compartimenti, racconto passo per passo, esperimento «blocca una molecola» e quiz.</p><button class="btn sm" type="button" data-pre="${H(id)}">Apri lo schema</button></div></article>`;
}
function renderMCat() {
  const box = $('mCat'); if (!box || !window.MECT) return;
  const FL = mFunList(), nT = window.MECT.LIST.length, nP = window.MECP ? window.MECP.LIST.reduce((n, [, ids]) => n + ids.length, 0) : 0;
  const sec = ([k, t, d, subs]) => `<section class="marea" id="ma-${k}"><div class="mah"><h3>${H(t)}</h3>${d ? `<p class="mut">${H(d)}</p>` : ''}</div>${subs.map(([g, rs]) => `${g ? `<h4 class="msub">${H(g)} <span class="mut">${rs.length}</span></h4>` : ''}<div class="mgrid">${rs.map((r, i) => mCard(r, rs.length > 1 ? `${i + 1}/${rs.length}` : '')).join('')}</div>`).join('')}</section>`;
  box.innerHTML = `<div class="wrap"><div class="mhero"><div><h2>Esplora: ${H(MK.titolo.toLowerCase())}</h2><p class="mut">${H(MK.intro)} Ogni tavola ha racconto, quiz e schede delle parti.</p></div><div class="mstats"><div><b>${nT}</b><span>tavole illustrate</span></div><div><b>${FL.length}</b><span>funzioni</span></div>${nP ? `<div><b>${nP}</b><span>schemi animati</span></div>` : ''}</div></div>
    <div class="mtools"><input id="mFind" type="search" placeholder="${H(MK.cerca)}" aria-label="Cerca nel catalogo"><nav class="mtabs" aria-label="Funzioni">${FL.map(([k, t]) => `<a class="pill" href="#ma-${k}" data-ma="${k}">${H(t)}</a>`).join('')}</nav></div>
    ${FL.map(sec).join('')}<p class="mut mnone" hidden>Nessun risultato. Prova un altro nome, oppure scrivilo in alto e l'IA costruisce il meccanismo.</p></div>`;
  $('mFind').oninput = e => { const q = e.target.value.trim().toLowerCase(); let n = 0;
    box.querySelectorAll('.mcard').forEach(c => { const ok = !q || c.dataset.q.includes(q); c.hidden = !ok; if (ok) n++; });
    box.querySelectorAll('.mgrid').forEach(g => { const vis = [...g.children].some(c => !c.hidden); g.hidden = !vis; const h = g.previousElementSibling; if (h && h.classList.contains('msub')) h.hidden = !vis; });
    box.querySelectorAll('.marea').forEach(a => { a.hidden = ![...a.querySelectorAll('.mcard')].some(c => !c.hidden); });
    box.querySelector('.mnone').hidden = n > 0; };
  box.onclick = e => {
    const t = e.target.closest('[data-ma]'); if (t) { e.preventDefault(); const a = $('ma-' + t.dataset.ma); if (a) a.scrollIntoView({ behavior: 'smooth' }); return; }
    const tv = e.target.closest('[data-tav]'); if (tv) { renderMPresets('tav:' + tv.dataset.tav); renderTav(tv.dataset.tav); window.scrollTo({ top: 0 }); return; }
    const p = e.target.closest('[data-pre]'); if (p && window.MECP) { const x = window.MECP.P[p.dataset.pre]; mCur = { q: x.titolo, r: x }; renderMPresets(p.dataset.pre); renderMec(x, x.titolo, true); window.scrollTo({ top: 0 }); }
  };
}
document.addEventListener('click', e => { if (e.target.closest('[data-mcat]')) { mShow('cat'); const s = $('v-meccanismi'); if (s) s.scrollIntoView(); } });
lab.openTav = id => lab.go('meccanismi', () => { renderMPresets('tav:' + id); renderTav(id); $('mOut').scrollIntoView({ behavior: 'smooth' }); });
const MTYPES = 'stimolo|ligando|ione|recettore|canale|trasportatore|proteinaG|enzima|chinasi|messaggero|fattore|gene|vescicola|proteina|struttura|esito|farmaco';
const MCOMPS = 'extra|sinapsi|membrana|citoplasma|disco|nucleo|mito|er|vescicola|endolinfa|muco';
const MEDGES = 'attiva|inibisce|produce|trasloca|lega|fosforila|rilascia|flusso';
function mecAsk(names, D) {
  return askJson(`Nel meccanismo «${D.titolo}» blocco: ${names.join(', ')} (come un knockout o un farmaco). Spiega in italiano, in 4-6 frasi, cosa succede davvero alla cellula e all'organismo, se esistono farmaci, tossine o mutazioni umane che lo fanno e quale malattia ne deriva.\nRispondi solo con JSON: {"testo":"…"}`).then(r => String(r.testo || ''));
}
function renderMec(r, q, preset) {
  const pid = preset && window.MECP ? Object.keys(window.MECP.P).find(k => window.MECP.P[k] === r) : null, wh = pid ? mWhere('p:' + pid) : ['Costruiti con l\'IA', ''];
  mShow('det', wh[0], wh[1], (r && r.titolo) || q);
  const box = $('mOut'); box.textContent = '';
  const h = document.createElement('h2'); h.textContent = String(r.titolo || q); box.append(h);
  if (Array.isArray(r.nodi) && r.nodi.length && window.MECD) {
    const d = document.createElement('div'); box.append(d);
    window.MECD.render(d, r, { onMol: (n, t) => lab.openMol(String(n).replace(/\s*\(.*?\)\s*/g, ' ').split(/[\/+,]/)[0].trim(), /farmaco|ligando|messaggero/.test(t) ? 'mol' : 'tgt'), ask: sample ? mecAsk : null });
  } else {
    if (r.sintesi) { const p = document.createElement('p'); p.className = 'lead'; p.textContent = String(r.sintesi); box.append(p); }
    const cs = document.createElement('div'); cs.className = 'casc';
    (Array.isArray(r.passi) ? r.passi : []).forEach((s, i, a) => {
      const d = document.createElement('div'); d.className = 'step';
      const k = document.createElement('span'); k.className = 'k'; k.textContent = i + 1;
      const c = document.createElement('div');
      const b = document.createElement('b'); b.textContent = String(s.attore || '');
      const e = document.createElement('span'); e.textContent = String(s.evento || s.testo || '');
      const f = document.createElement('small'); f.textContent = s.effetto ? '→ ' + s.effetto : '';
      c.append(b, e, f); d.append(k, c); cs.append(d);
      if (i < a.length - 1) { const ar = document.createElement('div'); ar.className = 'arr'; ar.setAttribute('aria-hidden', 'true'); cs.append(ar); }
    });
    box.append(cs);
    const up = document.createElement('button'); up.type = 'button'; up.className = 'btn pri'; up.style.marginTop = '12px'; up.textContent = 'Trasforma in schema animato';
    up.onclick = () => { $('mQ').value = q; $('mGo').click(); }; box.append(up);
  }
  const sec = (title, items, fn) => {
    if (!Array.isArray(items) || !items.length) return;
    const m = document.createElement('div'); m.className = 'mbox';
    const t = document.createElement('h3'); t.textContent = title; m.append(t);
    fn(m, items); box.append(m);
  };
  sec('Regolazione', r.regolazione, (m, it) => { const ul = document.createElement('ul'); for (const x of it) { const li = document.createElement('li'); li.textContent = String(x); ul.append(li); } m.append(ul); });
  sec('Molecole chiave', r.molecole, (m, it) => {
    const p = document.createElement('p'); p.className = 'small mut'; p.textContent = 'Tocca una molecola per aprirla in Molecole e farmaci (struttura, bersagli, farmaci).'; m.append(p);
    const w = document.createElement('div'); w.className = 'pills';
    for (const x of it) { const b = document.createElement('button'); b.type = 'button'; b.className = 'pill'; b.textContent = String(x.nome || x); b.title = String(x.ruolo || ''); b.onclick = () => lab.openMol(String(x.nome || x), x.tipo === 'molecola' || /ine$|ol$|toxin/i.test(String(x.nome || x)) ? 'mol' : 'tgt'); w.append(b); }
    m.append(w);
    const ul = document.createElement('ul'); ul.className = 'small'; for (const x of it) if (x.ruolo) { const li = document.createElement('li'); li.textContent = `${x.nome}: ${x.ruolo}`; ul.append(li); } m.append(ul);
  });
  sec('Malattie collegate', r.malattie, (m, it) => { const ul = document.createElement('ul'); for (const x of it) { const li = document.createElement('li'); li.textContent = typeof x === 'string' ? x : `${x.nome}: ${x.legame || ''}`; ul.append(li); } m.append(ul); });
  if (Array.isArray(r.src) && r.src.length) sec('Dai materiali del corso', r.src, (m, it) => { const ul = document.createElement('ul'); ul.className = 'small'; for (const x of it) { const li = document.createElement('li'); li.textContent = x; ul.append(li); } m.append(ul); });
  const row = document.createElement('div'); row.className = 'row'; row.style.marginTop = '18px';
  const mk = (txt, pri, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (pri ? ' pri' : ''); b.textContent = txt; b.onclick = fn; row.append(b); return b; };
  if (!preset) {
    const saved = Object.values(MEC.data.items).some(x => x.q === q && x.r && x.r.titolo === r.titolo);
    const bs = mk(saved ? 'Salvato' : 'Salva', true, () => {
      MEC.data.items[uid()] = { q, r, at: PI.today() };
      if (MEC.size() > MAXDOC) { const ks = Object.keys(MEC.data.items); delete MEC.data.items[ks[ks.length - 1]]; $('mMsg').textContent = 'Spazio pieno: elimina qualche meccanismo salvato.'; return; }
      MEC.save(); renderMSaved(); bs.textContent = 'Salvato'; bs.disabled = true;
    }); bs.disabled = saved;
  }
  mk('Articoli su PubMed', false, () => lab.openArticles(String(r.query_pubmed || r.titolo || q)));
  const fc = Array.isArray(r.flashcard) ? r.flashcard.filter(c => c && c.q && c.a) : [];
  const ex = () => $('mEx').value || (preset && (r.senso || r.corso) ? 'nb' : 'mec');
  if (fc.length) { const b = mk(`Crea ${fc.length} flashcard`, false, () => { for (const c of fc) PI.addCard(c.q, c.a, ex(), null); b.disabled = true; b.textContent = 'Flashcard create'; $('mMsg').textContent = fc.length + ' flashcard aggiunte: le rivedi da domani nel planner.'; }); }
  else if (Array.isArray(r.passi) && r.passi.length) {
    const b = mk('Crea flashcard dai passi', false, () => busy(b, $('mMsg'), async () => {
      if (!sample) throw { code: 'no_sample' };
      const out = await askJson(`From this mechanism, write 5 exam flashcards in English (precise questions, answers max 40 words) for a university student of ${window.nsCorso()}.\nTitle: ${r.titolo}\nSteps:\n${r.passi.map((p, i) => (i + 1) + '. ' + (p.testo || p.evento || '')).join('\n')}\nReply only with JSON: [{"q":"…","a":"…"}]`);
      const cs = (Array.isArray(out) ? out : out.cards || []).filter(c => c && c.q && c.a);
      for (const c of cs) PI.addCard(c.q, c.a, ex(), null);
      b.disabled = true; b.textContent = 'Flashcard create'; $('mMsg').textContent = cs.length + ' flashcard aggiunte.';
    }));
  }
  box.append(row);
}
$('mGo').onclick = () => busy($('mGo'), $('mMsg'), async () => {
  const q = $('mQ').value.trim(); if (!q) { $('mQ').focus(); return; }
  if (!sample) throw { code: 'no_sample' };
  $('mMsg').textContent = 'L\'IA disegna lo schema del meccanismo…';
  const ex = $('mEx').value;
  let hs = [];
  if (ex && $('mCorso').checked) { try { hs = await searchIn(ex === 'mnb' ? ['mnb', 'pharm'] : [ex], q, 6); } catch (e) { console.warn(e); } }
  const r = await askJson(`Costruisci lo SCHEMA ILLUSTRATO del meccanismo «${q}» per uno studente di ${window.nsCorso()}, in italiano (nomi di molecole e geni in inglese, come nei libri).${ex ? ' Corso di riferimento: ' + coName(ex) + '.' : ''}` +
    (hs.length ? `\nUsa e integra questi passaggi dei materiali del corso, rispettandone la versione del professore:\n${passages(hs)}\n` : '') +
    `\nLo schema verrà disegnato: compartimenti dall'alto (esterno) al basso (nucleo); 8-14 nodi con nomi brevi (max 24 caratteri); frecce causali; 5-9 passi in ordine, ognuno con i nodi coinvolti (inclusi entrambi gli estremi delle frecce che si accendono) e un'analogia quotidiana semplice.\n` +
    `Rispondi solo con JSON: {"titolo":"…","sintesi":"2-3 frasi",` +
    `"compartimenti":[{"id":"c1","nome":"…","tipo":"${MCOMPS}"}],` +
    `"nodi":[{"id":"n1","nome":"…","tipo":"${MTYPES}","comp":"id compartimento","info":"1 frase su cosa fa"}],` +
    `"archi":[{"da":"n1","a":"n2","tipo":"${MEDGES}","etichetta":"facoltativa, max 3 parole"}],` +
    `"passi":[{"testo":"cosa succede, 1-2 frasi","nodi":["n1","n2"],"analogia":"in parole semplici"}],` +
    `"regolazione":["freni, feedback e modulatori"],"molecole":[{"nome":"nome inglese del farmaco o della molecola, o simbolo del gene","tipo":"molecola|gene","ruolo":"…"}],"malattie":[{"nome":"…","legame":"…"}],"query_pubmed":"query PubMed in inglese","flashcard":[{"q":"domanda in inglese","a":"risposta in inglese, max 40 parole"}] (5 carte),"fonti":[numeri dei passaggi usati]}`);
  if (!Array.isArray(r.passi) || !Array.isArray(r.nodi)) throw { code: 'invalid_json' };
  r.src = (Array.isArray(r.fonti) ? r.fonti : []).map(n => hs[n - 1]).filter(Boolean).map(h => `${coName(h.k)} · ${h.s}${h.p ? ' · ' + h.p : ''}`);
  delete r.fonti;
  mCur = { q, r }; renderMec(r, q); $('mMsg').textContent = '';
});
const MSHORT = PK.nomiBrevi || {};
function renderMPresets(cur) {
  const box = $('mPre'); if (!box || !window.MECT) return;
  const isOn = r => (r[0] === 't' ? 'tav:' + r.slice(2) : r.slice(2)) === cur;
  box.innerHTML = mFunList().map(([k, t, , subs], i) => { const all = subs.flatMap(x => x[1]); const open = cur ? all.some(isOn) : i === 0;
    return `<details${open ? ' open' : ''}><summary>${H(t)} <span class="mut">${all.length}</span></summary>${subs.map(([g, rs]) => `${g ? `<p class="mprg">${H(g)}</p>` : ''}<div class="pills">${rs.map(r => `<button class="pill${isOn(r) ? ' on' : ''}" type="button" ${r[0] === 't' ? 'data-tav' : 'data-pre'}="${H(r.slice(2))}">${H(mName(r))}</button>`).join('')}</div>`).join('')}</details>`; }).join('');
}
lab.openMecPreset = id => { const p = window.MECP && window.MECP.P[id]; if (!p) return; lab.go('meccanismi', () => { mCur = { q: p.titolo, r: p }; renderMPresets(id); renderMec(p, p.titolo, true); $('mOut').scrollIntoView({ behavior: 'smooth' }); }); };
$('mQ').addEventListener('keydown', e => { if (e.key === 'Enter') $('mGo').click(); });
function renderMSaved() {
  const ul = $('mSaved'), it = Object.entries(MEC.data.items).sort((a, b) => String(b[1].at).localeCompare(String(a[1].at)));
  ul.innerHTML = it.length ? it.map(([k, x]) => `<li><span><button class="pill" type="button" data-open="${H(k)}">${H((x.r && x.r.titolo) || x.q)}</button><br><small class="mut">${H(dIt(x.at))}</small></span><button class="btn sm" type="button" data-salvain="me:${H(k)}">Salva in…</button><button class="x" type="button" data-delm="${H(k)}" aria-label="Elimina">✕</button></li>`).join('') : '<li class="mut">Nessuno per ora.</li>';
}
$('mSaved').onclick = e => {
  const o = e.target.closest('[data-open]'), d = e.target.closest('[data-delm]');
  if (o) { const x = MEC.data.items[o.dataset.open]; if (x) { mCur = x; $('mQ').value = x.q; renderMec(x.r, x.q); $('mOut').scrollIntoView({ behavior: 'smooth' }); } }
  if (d) { delete MEC.data.items[d.dataset.delm]; MEC.save(); renderMSaved(); }
};
MEC.on(() => { if (done.meccanismi) renderMSaved(); });

/* =================================================================
   ARTICOLI
   ================================================================= */
// scheda di partenza secondo la facoltà: PubMed per le biomediche, OpenAlex per le altre, i propri siti per i Curiosi
const BIOMED = ['', 'neuro', 'sanitarie'];
let rTab = MODE === 'curioso' ? 'siti' : BIOMED.includes(NSP.disciplina || '') ? 'pub' : 'oa';
lab.setTab = t => setTab(t);
const ARTS = {};
function setTab(t) {
  rTab = t;
  document.querySelectorAll('#rTabs .tab').forEach(b => { b.classList.toggle('on', b.dataset.t === t); b.setAttribute('aria-selected', String(b.dataset.t === t)); });
  $('rPub').hidden = t !== 'pub'; $('rBio').hidden = t !== 'bio'; $('rLib').hidden = t !== 'lib'; $('rOa').hidden = t !== 'oa'; $('rSiti').hidden = t !== 'siti';
  if (t === 'lib') renderLib();
  if (t === 'siti' && window.MIEISITI_UI) window.MIEISITI_UI.mostra($('rSiti'));
  if (t === 'bio' && !$('bList').children.length) bioLoad();
}
$('rTabs').onclick = e => { const b = e.target.closest('.tab'); if (b) setTab(b.dataset.t); };
const libN = () => { const n = Object.keys(LIB.data.items).length; $('rLibN').textContent = n ? '(' + n + ')' : ''; };
lab.artFromPub = a => artFromPub(a);
function artFromPub(a) {
  const pmid = String(a.identifiers && a.identifiers.pmid || a.pmid || '');
  const au = (a.authors || []).map(x => [x.last_name, x.initials].filter(Boolean).join(' ')).filter(Boolean);
  return { id: 'pm' + pmid, pmid, t: String(a.title || ''), j: String(a.journal && (a.journal.iso_abbreviation || a.journal.title) || ''), y: String(a.publication_date && a.publication_date.year || ''),
    au: au.length > 3 ? au.slice(0, 3).join(', ') + ' et al.' : au.join(', '), doi: String(a.doi || a.identifiers && a.identifiers.doi || ''), ab: String(a.abstract || ''), src: 'PubMed',
    ty: (a.article_types || []).map(String).filter(x => /review|meta|trial/i.test(x)).join(', ') };
}
function artFromBio(r) {
  const au = String(r.authors || '').split(';').map(s => s.trim()).filter(Boolean);
  return { id: 'bx' + r.doi, t: String(r.title || ''), j: 'bioRxiv (preprint)', y: String(r.date || '').slice(0, 4), d: String(r.date || ''), au: au.length > 3 ? au.slice(0, 3).join(', ') + ' et al.' : au.join(', '), doi: String(r.doi || ''), ab: String(r.abstract_preview || ''), src: 'bioRxiv' };
}
function artEl(a) {
  ARTS[a.id] = a;
  const saved = LIB.data.items[a.id], jc = (saved && saved.jc) || a.jc;
  const link = a.pmid ? 'https://pubmed.ncbi.nlm.nih.gov/' + encodeURIComponent(a.pmid) + '/' : a.doi ? 'https://doi.org/' + encodeURI(a.doi) : '';
  return `<article class="art" data-id="${H(a.id)}"><h3>${link ? `<a href="${H(link)}" target="_blank" rel="noopener">${H(a.t)}</a>` : H(a.t)}</h3>` +
    `<div class="meta">${H([a.j, a.d ? dIt(a.d) : a.y, a.ty].filter(Boolean).join(' · '))}</div><div class="meta">${H(a.au)}</div>` +
    `<div class="meta">${a.doi ? `DOI <a href="${H('https://doi.org/' + encodeURI(a.doi))}" target="_blank" rel="noopener">${H(a.doi)}</a> · ` : ''}Da ${H(a.src)}</div>` +
    (a.ab ? `<details><summary>Abstract</summary><p class="ab">${H(a.ab)}</p></details>` : '') +
    (jc ? jcHtml(jc) : '') +
    `<div class="row"><button class="btn${saved ? '' : ' pri'}" type="button" data-save>${saved ? 'Togli dalla libreria' : 'Salva in libreria'}</button>` + (saved && window.BIBLIOUI ? window.BIBLIOUI.pulsanti('lib', a.id) : '') +
    (a.ab ? `<button class="btn" type="button" data-jc>${jc ? 'Rifai la scheda' : 'Scheda journal club'}</button>` : '') + `</div><p class="msg" data-m></p></article>`;
}
function jcHtml(j) {
  const L = (h, a) => Array.isArray(a) && a.length ? `<h4>${h}</h4><ul>${a.map(x => `<li>${H(x)}</li>`).join('')}</ul>` : '';
  const P = (h, t) => t ? `<h4>${h}</h4><p>${H(t)}</p>` : '';
  return `<div class="jc">${P('Domanda', j.domanda)}${P('Ipotesi', j.ipotesi)}${P('Modello', j.modello)}${L('Metodi', j.metodi)}${L('Risultati chiave', j.risultati)}${P('Conclusione', j.conclusione)}${L('Limiti', j.limiti)}${L('Domande per la discussione', j.domande)}<p class="small mut">Scheda dell'IA basata solo sull'abstract: controllala sul testo completo.</p></div>`;
}
async function artAction(e) {
  const art = e.target.closest('.art'); if (!art) return;
  const a = ARTS[art.dataset.id] || LIB.data.items[art.dataset.id]; if (!a) return;
  const m = art.querySelector('[data-m]');
  if (e.target.closest('[data-save]')) {
    if (LIB.data.items[a.id]) lab.libreria.togli(a.id);
    else {
      LIB.data.items[a.id] = Object.assign({}, a, { ab: a.ab.slice(0, 1800), at: PI.today(), ts: Date.now() });
      if (LIB.size() > MAXDOC) { delete LIB.data.items[a.id]; m.textContent = 'Libreria piena: togli qualche articolo.'; return; }
    }
    LIB.save(); libN(); art.outerHTML = artEl(LIB.data.items[a.id] || a);
    if (rTab === 'lib') renderLib();
  }
  const jb = e.target.closest('[data-jc]');
  if (jb) busy(jb, m, async () => {
    if (!sample) throw { code: 'no_sample' };
    m.textContent = 'L\'IA prepara la scheda…';
    const j = await askJson(`Prepara una scheda da journal club in italiano per uno studente di ${window.nsCorso()}, basata solo su titolo e abstract (non inventare dati che non ci sono).\nTitolo: ${a.t}\nRivista: ${a.j} ${a.y}\nAbstract: ${a.ab.slice(0, 6000)}\n\nRispondi solo con JSON: {"domanda":"la domanda di ricerca","ipotesi":"…","modello":"organismo, cellule o pazienti","metodi":["…"],"risultati":["risultati chiave con numeri se presenti"],"conclusione":"…","limiti":["limiti probabili o da verificare"],"domande":["3 domande per la discussione"]}`, { cache: { gcTime: 6048e5 } });
    a.jc = j;
    if (LIB.data.items[a.id]) { LIB.data.items[a.id].jc = j; if (LIB.size() > MAXDOC) delete LIB.data.items[a.id].jc; LIB.save(); }
    art.outerHTML = artEl(LIB.data.items[a.id] || a);
  });
}
['rList', 'bList', 'lList'].forEach(id => $(id).addEventListener('click', artAction));
async function pubSearch() {
  const q0 = $('rQ').value.trim(); if (!q0) { $('rQ').focus(); return; }
  const f = $('rF').value, five = `("${isoAgo(5 * 365)}"[dp] : "3000"[dp])`;
  const q = q0 + (f === 'rev' || f === 'rev5' ? ' AND review[pt]' : '') + (f === '5y' || f === 'rev5' ? ' AND ' + five : '');
  $('rMsg').textContent = ''; $('rInfo').textContent = 'Cerco su PubMed…'; $('rList').textContent = ''; $('rGo').disabled = true;
  try {
    const s = await call('PubMed', 'search_articles', { query: q, max_results: 20, sort: $('rS').value });
    const ids = (s && s.pmids) || [];
    if (!ids.length) { $('rInfo').textContent = 'Nessun risultato. Prova termini in inglese o meno filtri.'; return; }
    const m = await call('PubMed', 'get_article_metadata', { pmids: ids });
    const arts = ((m && m.articles) || []).map(artFromPub);
    $('rList').innerHTML = arts.map(artEl).join('');
    $('rInfo').textContent = `${arts.length} di ${s.total_count != null ? Number(s.total_count).toLocaleString('it-IT') : arts.length} risultati · Da PubMed`;
  } catch (e) { console.warn(e); $('rInfo').textContent = ''; $('rMsg').textContent = mErr(e, 'PubMed'); }
  finally { $('rGo').disabled = false; }
}
$('rGo').onclick = pubSearch;
$('rQ').addEventListener('keydown', e => { if (e.key === 'Enter') pubSearch(); });
// OpenAlex: ricerca per parole in tutte le materie (server/research.js, search_works). Esce solo il testo cercato.
let oaPage = 1;
function artFromOa(w) {
  return { id: 'oa' + String(w.doi || w.url || w.title).replace(/[^\w.-]/g, '').slice(-60), t: String(w.title || ''), j: String(w.source || ''), y: String(w.date || '').slice(0, 4), d: String(w.date || ''),
    au: w.first_author ? w.first_author + (w.authors_count > 1 ? ' et al.' : '') : '', doi: String(w.doi || ''), ab: '', src: 'OpenAlex', ty: w.open ? 'accesso libero' : '' };
}
async function oaSearch(more) {
  const q = $('oQ').value.trim(); if (!q) { $('oQ').focus(); return; }
  oaPage = more ? oaPage + 1 : 1;
  $('rMsg').textContent = ''; $('oInfo').textContent = 'Cerco su OpenAlex…'; if (!more) $('oList').textContent = ''; $('oGo').disabled = true; $('oMore').hidden = true;
  try {
    const r = await call('OpenAlex', 'search_works', { query: q, years: $('oY').value || undefined, sort: $('oS').value || undefined, limit: 20, page: oaPage });
    const arts = ((r && r.results) || []).map(artFromOa);
    $('oList').insertAdjacentHTML('beforeend', arts.map(artEl).join(''));
    const n = $('oList').children.length;
    $('oInfo').textContent = n ? `${n} di ${Number(r.total || n).toLocaleString(I18N_LOC())} risultati · Da OpenAlex` : 'Nessun risultato. Prova altre parole o meno filtri.';
    $('oMore').hidden = !(r && r.total > n && oaPage < 20);
  } catch (e) { console.warn(e); $('oInfo').textContent = ''; $('rMsg').textContent = mErr(e, 'OpenAlex'); }
  finally { $('oGo').disabled = false; }
}
const I18N_LOC = () => ({ it: 'it-IT', en: 'en-GB', de: 'de-DE', es: 'es-ES', pt: 'pt-PT', fr: 'fr-FR' })[(window.I18N && window.I18N.lang) || 'it'] || 'it-IT';
$('oGo').onclick = () => oaSearch(false);
$('oMore').onclick = () => oaSearch(true);
$('oQ').addEventListener('keydown', e => { if (e.key === 'Enter') oaSearch(false); });
let bioAll = [];
async function bioLoad() {
  $('bInfo').textContent = 'Carico i preprint di neuroscienze…'; $('bGo').disabled = true; $('rMsg').textContent = '';
  try {
    const p = await call('bioRxiv', 'search_preprints', { category: 'neuroscience', recent_days: +$('bDays').value, limit: 100 }, 108e5);
    bioAll = ((p && p.results) || []).map(artFromBio).sort((a, b) => b.d.localeCompare(a.d));
    bioFilter();
  } catch (e) { console.warn(e); $('bInfo').textContent = ''; $('rMsg').textContent = mErr(e, 'bioRxiv'); }
  finally { $('bGo').disabled = false; }
}
function bioFilter() {
  const T = terms($('bQ').value);
  const l = T.length ? bioAll.filter(a => { const s = norm(a.t + ' ' + a.ab); return T.every(w => s.includes(w)); }) : bioAll;
  $('bList').innerHTML = l.map(artEl).join('');
  $('bInfo').textContent = `${l.length} preprint${T.length ? ' con queste parole' : ''} · Da bioRxiv (preprint non revisionati). bioRxiv non ha la ricerca per parola: il filtro guarda titolo e inizio dell'abstract.`;
}
$('bGo').onclick = bioLoad;
$('bQ').addEventListener('input', () => { if (bioAll.length) bioFilter(); });
$('bDays').onchange = bioLoad;
function renderLib() {
  const T = terms($('lQ').value);
  const it = Object.values(LIB.data.items).filter(a => !T.length || T.every(w => norm(a.t + ' ' + a.ab + ' ' + a.au + ' ' + a.j).includes(w))).sort((a, b) => String(b.at).localeCompare(String(a.at)));
  $('lList').innerHTML = it.length ? it.map(artEl).join('') : '<p class="mut">Nessun articolo salvato. Salvali dalle ricerche su PubMed o bioRxiv.</p>';
  libN(); const lb = $('lBib'), BU = window.BIBLIOUI; if (lb && BU) lb.innerHTML = BU.barra('lib');
}
$('lQ').addEventListener('input', renderLib);
// per la bibliografia (web/biblioui.js): gli articoli salvati sono uno dei posti delle fonti
lab.libreria = { get data() { return LIB.data; }, size: () => LIB.size(), max: MAXDOC, save: () => LIB.save(), togli: id => { delete LIB.data.items[id]; (LIB.data.via = LIB.data.via || {})[id] = Date.now(); },
  sinc: { leggi: async () => { const o = { items: Object.assign({}, LIB.data.items) }; for (const [k, t] of Object.entries(LIB.data.via || {})) if (!o.items[k]) o.items[k] = { via: +t || 1 }; return o; }, metti: async D => { for (const [[q, id], v] of D) { if (q !== 'items') continue; if (v === undefined || v.via) { delete LIB.data.items[id]; (LIB.data.via = LIB.data.via || {})[id] = (v && +v.via) || Date.now(); } else { LIB.data.items[id] = v; if (LIB.data.via) delete LIB.data.via[id]; } } LIB.save(); lab.libreria.ridisegna(); } },
  porta: () => ({ items: LIB.data.items, via: LIB.data.via || {} }), unisci: b => { const r = window.BIBLIO.unisciLibreria(LIB.data, b), prima = LIB.data; LIB.data = Object.assign({}, prima, r.L); if (LIB.size() > MAXDOC) { LIB.data = prima; return -1; } LIB.save(); lab.libreria.ridisegna(); return r.nuovi; }, ridisegna: () => { libN(); if (rTab === 'lib') renderLib(); } };
LIB.on(() => { libN(); if (rTab === 'lib' && curView === 'articoli') renderLib(); });
lab.openArticles = q => { lab.go('articoli', () => { setTab('pub'); $('rQ').value = q; pubSearch(); }); };
inits.articoli = () => { libN(); setTab(/^#articoli\/siti/.test(String(location.hash || '')) ? 'siti' : rTab); };
lab.show_articoli = () => { if (done.articoli && /^#articoli\/siti/.test(String(location.hash || ''))) setTab('siti'); };
inits.atlante = () => { if (window.ATLAS) window.ATLAS.init(); };

/* =================================================================
   MOLECOLE E FARMACI
   ================================================================= */
const PH = { 4: 'Approvato', 3: 'Fase III', 2: 'Fase II', 1: 'Fase I', 0.5: 'Fase I precoce', '-1': 'Fase sconosciuta' };
const phase = v => v == null ? 'Preclinico' : PH[v] || PH[String(v)] || ('Fase ' + v);
const num = (v, d) => v == null || v === '' || isNaN(+v) ? '–' : (+v).toLocaleString('it-IT', { maximumFractionDigits: d == null ? 2 : d });
const PHOLD = { mol: 'Es. donepezil, levodopa, memantine', tgt: 'Es. ACHE, SNCA, GRIN2B, DRD2', dis: 'Es. Parkinson disease, Alzheimer, epilepsy' };
$('xMode').onchange = () => { $('xQ').placeholder = PHOLD[$('xMode').value]; };
let xItems = [];
function xList(items, render) {
  xItems = items;
  $('xRes').innerHTML = items.length ? items.map((it, i) => `<li><button type="button" data-i="${i}">${render(it)}</button></li>`).join('') : '<li class="mut">Nessun risultato.</li>';
}
$('xRes').onclick = e => {
  const b = e.target.closest('[data-i]'); if (!b) return;
  $('xRes').querySelectorAll('li').forEach(li => li.classList.remove('on')); b.parentNode.classList.add('on');
  const it = xItems[+b.dataset.i];
  if (it._t === 'mol') molDetail(it); else if (it._t === 'tgt') tgtDetail(it); else if (it._t === 'drug') drugOpen(it);
  if (matchMedia('(max-width:980px)').matches) $('xDet').scrollIntoView({ behavior: 'smooth' });
};
async function xSearch() {
  const q = $('xQ').value.trim(); if (!q) { $('xQ').focus(); return; }
  const mode = $('xMode').value;
  $('xMsg').textContent = 'Cerco su ChEMBL…'; $('xRes').textContent = ''; $('xGo').disabled = true;
  try {
    if (mode === 'mol') {
      const p = await call('ChEMBL', 'compound_search', { name: q, limit: 12 }, 864e5);
      const cs = ((p && p.compounds) || []).map(c => Object.assign({ _t: 'mol' }, c));
      xList(cs, c => `<b>${H(c.pref_name || c.molecule_chembl_id)}</b><small>${H([c.molecule_chembl_id, phase(c.max_phase), c.molecule_type].filter(Boolean).join(' · '))}</small>`);
      $('xMsg').textContent = cs.length ? '' : 'Nessuna molecola con questo nome. Prova il nome inglese o il principio attivo.';
      if (cs.length) { $('xRes').querySelector('li').classList.add('on'); molDetail(cs[0]); }
    } else if (mode === 'tgt') {
      const p = await call('ChEMBL', 'target_search', { gene_symbol: q.toUpperCase(), organism: 'Homo sapiens', limit: 8 }, 864e5);
      const ts = ((p && p.targets) || []).map(t => Object.assign({ _t: 'tgt' }, t));
      xList(ts, t => `<b>${H(t.pref_name)}</b><small>${H([t.target_chembl_id, t.target_type, t.organism].filter(Boolean).join(' · '))}</small>`);
      $('xMsg').textContent = ts.length ? '' : 'Nessun bersaglio umano con questo simbolo di gene.';
      if (ts.length) { $('xRes').querySelector('li').classList.add('on'); tgtDetail(ts[0]); }
    } else {
      $('xMsg').textContent = 'Cerco i farmaci approvati (può richiedere fino a 30 secondi)…';
      const p = await call('ChEMBL', 'drug_search', { indication: q, only_approved: true, limit: 40 }, 864e5);
      const arr = p && (p.drugs || p.results || p.indications || Object.values(p).find(Array.isArray)) || [];
      const seen = new Set(), ds = [];
      for (const d of arr) { const id = d.molecule_chembl_id || d.parent_molecule_chembl_id; if (!id || seen.has(id)) continue; seen.add(id); ds.push(Object.assign({ _t: 'drug' }, d)); }
      xList(ds, d => `<b>${H(d.pref_name || d.molecule_pref_name || d.molecule_chembl_id)}</b><small>${H([d.mesh_heading || d.efo_term, d.molecule_chembl_id].filter(Boolean).join(' · '))}</small>`);
      $('xMsg').textContent = ds.length ? `${ds.length} farmaci approvati per questa indicazione` : 'Nessun farmaco approvato trovato: prova il nome della malattia in inglese.';
    }
  } catch (e) { console.warn(e); $('xMsg').textContent = mErr(e, e && e.server === 'Clinical Trials' ? 'Clinical Trials' : 'ChEMBL'); }
  finally { $('xGo').disabled = false; }
}
$('xGo').onclick = xSearch;
$('xQ').addEventListener('keydown', e => { if (e.key === 'Enter') xSearch(); });
const chemblUrl = (kind, id) => 'https://www.ebi.ac.uk/chembl/' + kind + '_report_card/' + encodeURIComponent(id) + '/';
function section(title, id) { return `<div class="card" style="margin-top:16px"><h3>${H(title)}</h3><div id="${id}"><p class="mut">Caricamento…</p></div></div>`; }
async function drugOpen(d) {
  $('xDet').innerHTML = '<p class="mut">Caricamento…</p>';
  try {
    const p = await call('ChEMBL', 'compound_search', { name: d.molecule_chembl_id, limit: 1 }, 864e5);
    const c = p && p.compounds && p.compounds[0];
    if (c) molDetail(c); else $('xDet').innerHTML = `<p>${H(d.pref_name || d.molecule_chembl_id)} · <a href="${H(chemblUrl('compound', d.molecule_chembl_id))}" target="_blank" rel="noopener">scheda ChEMBL</a></p>`;
  } catch (e) { $('xDet').innerHTML = `<p class="msg">${H(mErr(e, 'ChEMBL'))}</p>`; }
}
function molDetail(c) {
  const id = c.molecule_chembl_id, pr = c.molecule_properties || {};
  const syn = [...new Set((c.synonyms || []).map(s => typeof s === 'string' ? s : s && (s.molecule_synonym || s.synonyms)).filter(Boolean))].slice(0, 8);
  const atc = (c.atc_classifications || []).map(a => typeof a === 'string' ? a : a && (a.level5 || a.code)).filter(Boolean);
  const psa = +pr.psa, mw = +(pr.full_mwt || pr.mw_freebase);
  const bbb = !isNaN(psa) && !isNaN(mw) ? (psa < 90 && mw < 450 ? 'probabile (PSA < 90 Å², MW < 450)' : 'poco probabile (PSA o massa alti)') : '–';
  const flags = [c.oral && 'orale', c.black_box_warning ? 'black box warning' : '', c.natural_product ? 'prodotto naturale' : ''].filter(Boolean).join(' · ');
  $('xDet').innerHTML = `<div class="card"><div class="hrow"><h2>${H(c.pref_name || id)}</h2><a class="btn" href="${H(chemblUrl('compound', id))}" target="_blank" rel="noopener">Scheda ChEMBL</a></div>` +
    `<p class="meta mut">${H([id, c.molecule_type, phase(c.max_phase), c.first_approval ? 'approvato nel ' + c.first_approval : '', flags].filter(Boolean).join(' · '))}</p>` +
    (syn.length ? `<p class="small"><b>Altri nomi:</b> ${H(syn.join(', '))}</p>` : '') + (atc.length ? `<p class="small"><b>ATC:</b> ${H(atc.join(', '))}</p>` : '') +
    `<div class="props">${[['Formula', pr.molecular_formula, 1], ['Massa (Da)', num(mw, 1)], ['ALogP', num(pr.alogp)], ['PSA (Å²)', num(psa, 1)], ['Donatori H', num(pr.hbd, 0)], ['Accettori H', num(pr.hba, 0)], ['Legami ruotabili', num(pr.rtb, 0)], ['Violazioni Ro5', num(pr.num_ro5_violations, 0)], ['QED', num(pr.qed_weighted)]].map(([l, v]) => `<div class="prop"><span>${l}</span><b>${H(v == null ? '–' : v)}</b></div>`).join('')}</div>` +
    `<p class="small"><b>Passaggio della barriera emato-encefalica (stima dalle proprietà):</b> ${H(bbb)}</p>` +
    (c.smiles ? `<p class="smi">SMILES: ${H(c.smiles)}</p>` : '') + `<p class="small mut">Proprietà calcolate da ChEMBL.</p></div>` +
    section('Meccanismo d\'azione', 'xMech') + section('Bersagli più potenti (pChEMBL ≥ 6)', 'xBio') + section('Trial clinici', 'xTr');
  call('ChEMBL', 'get_mechanism', { molecule_chembl_id: id, limit: 10 }, 864e5).then(p => {
    const ms = (p && p.mechanisms) || [];
    $('xMech').innerHTML = ms.length ? `<ul>${ms.map(m => `<li><b>${H(m.mechanism_of_action)}</b>${m.action_type ? ' · ' + H(m.action_type.toLowerCase()) : ''}${m.target_chembl_id ? ` · <a href="${H(chemblUrl('target', m.target_chembl_id))}" target="_blank" rel="noopener">${H(m.target_chembl_id)}</a>` : ''}${m.mechanism_comment ? `<br><small class="mut">${H(m.mechanism_comment)}</small>` : ''}</li>`).join('')}</ul>` : '<p class="mut">ChEMBL non riporta un meccanismo per questa molecola.</p>';
  }).catch(e => { $('xMech').innerHTML = `<p class="msg">${H(mErr(e, 'ChEMBL'))}</p>`; });
  call('ChEMBL', 'get_bioactivity', { molecule_chembl_id: id, min_pchembl: 6, limit: 200 }, 864e5).then(p => {
    const best = new Map();
    for (const a of (p && p.activities) || []) {
      const k = a.target_chembl_id; if (!k || a.pchembl_value == null) continue;
      const o = best.get(k);
      if (!o || +a.pchembl_value > +o.pchembl_value) best.set(k, a);
    }
    const rows = [...best.values()].sort((a, b) => b.pchembl_value - a.pchembl_value).slice(0, 15);
    $('xBio').innerHTML = rows.length ? `<div class="tw"><table class="tbl"><thead><tr><th>Bersaglio</th><th>Organismo</th><th>Misura</th><th class="num">pChEMBL</th></tr></thead><tbody>${rows.map(a => `<tr><td><a href="${H(chemblUrl('target', a.target_chembl_id))}" target="_blank" rel="noopener">${H(a.target_pref_name || a.target_chembl_id)}</a></td><td>${H(a.target_organism)}</td><td>${H(a.standard_type)} ${H(a.standard_relation || '')} ${H(num(a.standard_value))} ${H(a.standard_units || '')}</td><td class="num">${H(num(a.pchembl_value))}</td></tr>`).join('')}</tbody></table></div><p class="small mut">pChEMBL = −log₁₀ della concentrazione molare: 9 = 1 nM, 6 = 1 µM. Il valore migliore per bersaglio tra ${H((p.activities || []).length)} misure lette.</p>` : '<p class="mut">Nessuna misura con potenza ≥ 1 µM in ChEMBL.</p>';
  }).catch(e => { $('xBio').innerHTML = `<p class="msg">${H(mErr(e, 'ChEMBL'))}</p>`; });
  const name = c.pref_name || syn[0];
  if (!name) { $('xTr').innerHTML = '<p class="mut">Serve un nome per cercare i trial.</p>'; return; }
  call('Clinical Trials', 'search_trials', { intervention: name, page_size: 10 }, 864e5).then(p => {
    const it = (p && p.items) || [];
    $('xTr').innerHTML = it.length ? `<div class="tw"><table class="tbl"><thead><tr><th>Studio</th><th>Condizione</th><th>Fase</th><th>Stato</th></tr></thead><tbody>${it.map(t => `<tr><td><a href="${H('https://clinicaltrials.gov/study/' + encodeURIComponent(t.nct_id))}" target="_blank" rel="noopener">${H(t.title)}</a><br><small class="mut">${H(t.nct_id)}${t.start_date ? ' · dal ' + H(t.start_date) : ''}</small></td><td>${H((t.conditions || []).slice(0, 3).join(', '))}</td><td>${H((t.phase || []).join(', ').replace(/PHASE/g, 'Fase ').replace(/EARLY_Fase 1/, 'Fase 1 precoce').replace(/NA/, '–'))}</td><td>${H(String(t.status || '').replace(/_/g, ' ').toLowerCase())}</td></tr>`).join('')}</tbody></table></div><p class="small mut">${H(Number(p.count || it.length).toLocaleString('it-IT'))} studi in totale · Da ClinicalTrials.gov</p>` : '<p class="mut">Nessun trial registrato con questo nome.</p>';
  }).catch(e => { $('xTr').innerHTML = `<p class="msg">${H(mErr(e, 'Clinical Trials'))}</p>`; });
}
function tgtDetail(t) {
  const comp = (t.components || [])[0] || {};
  const acc = comp.accession;
  $('xDet').innerHTML = `<div class="card"><div class="hrow"><h2>${H(t.pref_name)}</h2><div class="row"><a class="btn" href="${H(chemblUrl('target', t.target_chembl_id))}" target="_blank" rel="noopener">Scheda ChEMBL</a>${acc ? `<a class="btn" href="${H('https://www.uniprot.org/uniprotkb/' + encodeURIComponent(acc))}" target="_blank" rel="noopener">UniProt</a>` : ''}</div></div>` +
    `<p class="meta mut">${H([t.target_chembl_id, t.target_type, t.organism, comp.gene_symbol ? 'gene ' + comp.gene_symbol : '', acc].filter(Boolean).join(' · '))}</p>` +
    (comp.component_description ? `<p>${H(comp.component_description)}</p>` : '') + `</div>` + section('Molecole più potenti su questo bersaglio (pChEMBL ≥ 7)', 'xTb');
  call('ChEMBL', 'get_bioactivity', { target_chembl_id: t.target_chembl_id, min_pchembl: 7, limit: 300 }, 864e5).then(p => {
    const best = new Map();
    for (const a of (p && p.activities) || []) { const k = a.molecule_chembl_id; if (!k || a.pchembl_value == null) continue; const o = best.get(k); if (!o || +a.pchembl_value > +o.pchembl_value) best.set(k, a); }
    const rows = [...best.values()].sort((a, b) => (b.molecule_pref_name ? 1 : 0) - (a.molecule_pref_name ? 1 : 0) || b.pchembl_value - a.pchembl_value).slice(0, 20);
    $('xTb').innerHTML = rows.length ? `<div class="tw"><table class="tbl"><thead><tr><th>Molecola</th><th>Misura</th><th class="num">pChEMBL</th><th></th></tr></thead><tbody>${rows.map(a => `<tr><td>${H(a.molecule_pref_name || a.molecule_chembl_id)}<br><small class="mut">${H(a.molecule_chembl_id)}</small></td><td>${H(a.standard_type)} ${H(num(a.standard_value))} ${H(a.standard_units || '')}</td><td class="num">${H(num(a.pchembl_value))}</td><td><button class="pill" type="button" data-mol="${H(a.molecule_chembl_id)}">Apri</button></td></tr>`).join('')}</tbody></table></div><p class="small mut">Prima le molecole con un nome (farmaci e sonde note), poi le altre per potenza.</p>` : '<p class="mut">Nessuna molecola con potenza sotto 100 nM in ChEMBL.</p>';
  }).catch(e => { $('xTb').innerHTML = `<p class="msg">${H(mErr(e, 'ChEMBL'))}</p>`; });
}
$('xDet').addEventListener('click', e => { const b = e.target.closest('[data-mol]'); if (b) drugOpen({ molecule_chembl_id: b.dataset.mol }); });
lab.openMol = (q, mode) => { lab.go('molecole', () => { $('xMode').value = mode || 'mol'; $('xMode').onchange(); $('xQ').value = q; xSearch(); }); };

/* =================================================================
   AVVIO
   ================================================================= */
renderHome();
// nel profilo d'esempio l'IA non parte da sola: chi apre Memoria la prima volta non l'ha ancora scelta
use('sample').then(s => { sample = s; if (s) { if (!(window.NS_INFO && window.NS_INFO.isExample)) proponi(); } else $('hFactBox').innerHTML = `<p class="mut">${H(NOS)}</p>`; });
use('mcp').then(m => { mcp = m; news(); });
use('downloads').then(d => { dl = d; lab.dl = d; });
use('db').then(d => { db = d; if (d) { LIB.attach(d); MEC.attach(d); FAT.attach(d); TIR.attach(d); SESS.attach(d); CHS.attach(d); BIOS.attach(d); EXTRA.forEach(o => o.attach(d)); } });
lab.haIA = () => !!sample && !(window.NS_INFO && window.NS_INFO.provider === 'nessuna');   // chiede se c'è, senza mandarle niente (lab.sample è la chiamata vera)
lab.askJson = askJson; lab.busy = busy;
// lab.store (sopra) crea anche gli archivi dei moduli delle modalità
route();
}
