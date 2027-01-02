/* Impostazioni › Telefono: «Sincronizza i tuoi dispositivi» (docs/STRUTTURA.md, docs/GOOGLE.md). Spenta di partenza, e finché manca l'identificativo
   di Google (web/googleid.js) qui non compare niente: nessun riquadro, nessun comando, nessuna richiesta.
   Quando parte da sola: all'apertura e dopo una sessione di studio, solo in un momento tranquillo. Mai mentre scrivi, rispondi o registri. */
(() => {
const PI = window.PIANO, S = window.SINCRO, D = window.SINCRODATI, O = window.ORME, CI = window.CODICE_CIFRA, ID = window.GOOGLE_ID || {}; if (!PI || !S || !D || !CI) return;
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t), TN = (t, n) => T(t).replace('{n}', n);
const api = D.api, INFO = window.NS_INFO || {}, LS = (() => { try { return window.localStorage; } catch (e) { return null; } })();
const sito = !api() && !!(window.MEMORIA_APP && window.MEMORIA_APP.web) && !!ID.sito, pc = !!api() && !!INFO.sincro; if (!sito && !pc) return;
const KA = 'memoria.sincro', KG = 'memoria.google';
let acceso = pc ? !!INFO.sincro.acceso : !!(LS && LS.getItem(KA)), passo = '', frase = '', due = [], detto = '', male = false, lavora = false, freno = null, problema = '', st = null, daFare = false, dopo = null;

/* ---------- i file su Google ---------- */
const permesso = () => { try { const g = JSON.parse(sessionStorage.getItem(KG)); return g && g.fine > Date.now() ? g.t : ''; } catch (e) { return ''; } };
const via = async (r, b) => { try { return await api()(r, b || {}); } catch (e) { throw Object.assign(new Error('sincro'), { tipo: /^sincro_/.test(e.code || '') ? e.code.slice(7) : e.status === 413 ? 'grande' : 'qui' }); } };
const posto = pc ? { elenca: () => via('sincro/elenca'), leggi: async nome => CI.deb64((await via('sincro/leggi', { nome })).b64), scrivi: (nome, b) => via('sincro/scrivi', { nome, b64: CI.b64(b) }), elimina: nome => via('sincro/elimina', { nome }) }
  : window.DRIVE.crea({ fetch: (...a) => window.fetch(...a), permesso: async rifai => { if (rifai) sessionStorage.removeItem(KG); const t = permesso(); if (!t) throw S.errore('accesso'); return t; } });
const collegato = async () => (pc ? via('sincro/stato') : { collegato: !!permesso(), esito: '' });
async function collega() {
  if (sito) { const s = CI.b64(CI.caso(18)).replace(/[+/=]/g, 'x'); LS.setItem('memoria.google.stato', s); location.href = 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: ID.sito, redirect_uri: new URL('google-ritorno.html', location.href.split('#')[0]).href, response_type: 'token', scope: window.DRIVE.AMBITO, state: s }); return; }
  const r = await via('sincro/entra'); window.open(r.url, '_blank', 'noopener'); passo = 'attesa'; dire('Continua nel browser: scegli il tuo account Google e dai il permesso. Poi torna qui.');
  for (let i = 0; i < 300 && passo === 'attesa'; i++) { await new Promise(x => setTimeout(x, 2000)); const s = await via('sincro/stato').catch(() => null); if (s && s.esito === 'ok') { await prepara(); return; } if (s && s.esito) { passo = ''; dire(ERR[s.esito] || ERR.risposta, true); return; } }
  if (passo === 'attesa') { passo = ''; dire('È passato troppo tempo: riprova.', true); }
}
// dopo il permesso: se su Google c'è già qualcosa serve la frase, altrimenti se ne fa una
async function prepara() { passo = 'attesa'; dire(''); if (acceso) { passo = ''; return gira(true); } const L = await posto.elenca(); if (L.some(f => S.CHIAVE.test(f.nome))) passo = 'entra'; else nuovaFrase('frase'); disegna(); }
function nuovaFrase(p) { frase = CI.frase(); const a = CI.caso(1)[0] % 12; let b = CI.caso(1)[0] % 11; if (b >= a) b++; due = [a, b].sort((x, y) => x - y); passo = p; }

/* ---------- parole ---------- */
const ERR = {
  rete: 'Senza rete non si sincronizza. I tuoi dati sono qui: si riprova alla prossima apertura.', accesso: 'L\'accesso a Google è scaduto. Collegalo di nuovo: qui non si è perso niente.', pieno: 'Il tuo Google Drive è pieno. Libera un po\' di spazio e riprova: qui c\'è tutto.',
  occupato: 'Google adesso non risponde. Riprova fra qualche minuto.', risposta: 'Google non ha risposto come doveva. Riprova fra qualche minuto.', negato: 'Non hai dato il permesso: non è cambiato niente.', permesso: 'Serve il permesso per la cartella di Memoria nel tuo Google Drive. Collega di nuovo Google e lascialo acceso.',
  versione: 'Un altro dispositivo ha una versione di Memoria più nuova. Aggiorna Memoria qui, poi riprova: non ho toccato niente.', frase: 'La frase non è quella giusta. Controlla le parole e riprova.', gia: 'Su Google c\'è già una sincronizzazione: entra con la sua frase.', niente: 'Su Google non c\'è ancora niente da aprire.',
  copia: 'Non riesco a fare la copia di sicurezza, quindi non ho unito niente. Controlla lo spazio libero.', grande: 'I dati sono troppi per essere mandati in una volta. Qui c\'è tutto: usa «Porta sul telefono».', resta: 'Qualche file è ancora su Google. Riprova.', qui: 'Qualcosa non ha funzionato su questo dispositivo. Riprova.'
};
const nome = () => { const u = navigator.userAgent; return /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) ? 'iPad' : /Mac/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Windows' : /Android/.test(u) ? 'Android' : 'Computer'; };
const quando = t => { try { return new Date(t).toLocaleString(document.documentElement.lang || 'it', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } }, pesa = b => (b < 1e6 ? Math.max(1, Math.round(b / 1024)) + ' kB' : (b / 1048576).toFixed(1).replace('.', ',') + ' MB');
function dire(t, m) { detto = t; male = !!m; disegna(); }

/* ---------- un giro ---------- */
const campo = e => !!e && (/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName) && !/^(checkbox|radio|button|submit)$/.test(e.type) || e.isContentEditable);
const TRANQUILLE = /^#?(|home(\/.*)?|impostazioni(\/.*)?|profilo(\/.*)?|piano|dafare|fatti|voti|miei(\/.*)?|progetti|miei-percorsi|concorsi)$/;
let mosso = Date.now(); for (const e of ['keydown', 'pointerdown', 'input']) document.addEventListener(e, () => { mosso = Date.now(); }, true);
const registra = () => { try { const v = JSON.parse(LS.getItem('memoria.aula.viva')); return !!v && Date.now() - v.t < 20000; } catch (e) { return false; } };
// niente di aperto che una pagina ridisegnata possa interrompere
const libero = () => !PI.tm && !campo(document.activeElement) && !document.querySelector('[aria-modal="true"]:not([hidden]),dialog[open]') && !(window.ORALEUI && window.ORALEUI.stato()) && !registra();
const tranquillo = () => libero() && TRANQUILLE.test(location.hash) && Date.now() - mosso > 4000 && document.visibilityState !== 'hidden';
const inFila = f => (navigator.locks && navigator.locks.request ? navigator.locks.request('memoria-sincro', { ifAvailable: true }, l => (l ? f() : null)) : f());
async function gira(aMano, opz) {
  if (lavora) return null; lavora = true; freno = null; if (aMano) dire('Sincronizzo…'); else segno();
  let r = null; try {
    const s = await D.segreto.leggi(); if (!s || !s.K) { acceso = false; throw S.errore('niente'); }
    const una = o => S.giro(Object.assign({ posto, casa: D.casa, K: CI.deb64(s.K), chiave: s.id, disp: s.disp, chi: s.chi, calmo: aMano ? null : tranquillo }, o));
    r = await inFila(async () => { let x; for (let i = 0; i < 4; i++) { x = await una(opz); if (!x.riprova) break; if (!aMano) break; } return x; });
    if (r && r.ok) { if (s.prima) { const qui = (await posto.elenca()).map(f => f.nome); for (const n of s.prima.slice().sort((a, b) => (b.startsWith('k-') ? 1 : 0) - (a.startsWith('k-') ? 1 : 0))) if (qui.includes(n)) await posto.elimina(n); const q = await D.casa.prendi('stato'); if (q && q.dispositivi) { for (const n of s.prima) delete q.dispositivi[n.slice(0, 16)]; await D.casa.poni('stato', q); } delete s.prima; await D.segreto.scrivi(s); } problema = ''; daFare = false; const c = r.conti; detto = !aMano ? detto : c.nuovi + c.aggiornati + c.tolti + c.doppie ? TN('Fatto. Novità dagli altri dispositivi: {n}.', c.nuovi + c.aggiornati + c.tolti + c.doppie) : T('Fatto: è tutto uguale.'); male = false; }
    else if (r && r.freno) { freno = Object.assign({ opz: opz || {} }, r); problema = 'freno'; detto = ''; }
    else if (!r || r.riprova) { daFare = !aMano; if (aMano) { detto = 'Intanto qualcosa è cambiato. Riprova fra un momento.'; male = true; } }
  } catch (e) { const t = e && ERR[e.tipo] ? e.tipo : e && /^(cambiata|vuoto)$/.test(e.tipo) ? e.tipo : 'qui'; if (t === 'rete' && !aMano) { detto = ''; } else if (t === 'accesso' && sito && !aMano) { detto = ''; } else { problema = t === 'rete' ? '' : t; detto = ERR[t] || ''; male = true; } if (t === 'cambiata') passo = 'entra'; }
  await stato(); await leggiAdesso().catch(() => {}); lavora = false; disegna();
  if (D.serveRicarica()) { if (aMano) dire('Sono arrivati il corso e gli esami: l\'app si riapre.'); setTimeout(() => location.reload(), 1200); }
  return r;
}
async function stato() { st = { s: await D.casa.prendi('stato').catch(() => null), copie: (await D.casa.prendi('copie').catch(() => null)) || [] }; }
async function salvaChiave(k, disp, prima) { await D.segreto.scrivi(Object.assign({ K: CI.b64(k.K), id: k.id, disp: disp || S.nuovoDisp(), chi: nome() }, prima ? { prima } : {})); acceso = true; if (sito) LS.setItem(KA, '1'); }
async function azzera(tutto) { const s = tutto ? {} : (await D.casa.prendi('stato')) || {}; await D.casa.poni('stato', Object.assign(s, { visti: {}, inviati: {}, revs: {}, dispositivi: {} })); }

/* ---------- la pagina ---------- */
const PASSA = ['piano, calendario, corso ed esami', 'flashcard, errori, dubbi e note dei file', 'appunti, lavori, tabelle, schemi e fonti', 'conversazioni, segni a mano, righe e foto delle lezioni', 'colori e menu'], RESTA = ['i file del corso e le cartelle', 'le chiavi dell\'IA', 'l\'audio delle lezioni', 'lettere, Rifugio, compagni e campo', 'il gioco e le ore del tirocinio', 'quiz e ricevute dei concorsi, meccanismi, versioni di prima'];
const elenco = L => `<ul>${L.map(x => `<li>${H(T(x))}</li>`).join('')}</ul>`, btn = (a, t, c) => `<button type="button" class="btn${c ? ' ' + c : ''}" data-sn="${a}"${lavora ? ' disabled' : ''}>${H(T(t))}</button>`;
const NOMI = { notes: 'Nota del giorno', lavori: 'Lavoro', miei: 'Appunto', chat: 'Conversazione', aula: 'Lezione', dubbi: 'Dubbio', weak: 'Errore', cards: 'Flashcard', lettura: 'Nota di un file' };
const brano = v => { const L = []; (function giu(x) { if (typeof x === 'string') { if (/\s/.test(x.trim())) L.push(x.trim()); } else if (x && typeof x === 'object') Object.values(x).forEach(giu); })(v); return (L.sort((a, b) => b.length - a.length)[0] || '').slice(0, 400); };
const doppie = () => Object.entries(PI.st.doppie || {}).filter(([, x]) => x && x.p && !x.via);
let adessoDi = {};
function vista() {
  const msg = `<p class="msg small" role="status"${male ? ' data-male' : ''}>${H(T(detto))}</p>`, passaQui = `<details><summary>${H(T('Che cosa passa e che cosa resta qui'))}</summary><p class="small"><b>${H(T('Passa'))}</b></p>${elenco(PASSA)}<p class="small"><b>${H(T('Resta qui'))}</b></p>${elenco(RESTA)}<p class="small mut">${H(T('Lettere e audio si portano a mano con «Scarica una copia» e «Condividi».'))}</p></details>`;
  if (passo === 'attesa') return `<p class="small">${H(T('Aspetto Google…'))}</p>${msg}<div class="row">${btn('basta', 'Annulla')}</div>`;
  if (passo === 'frase' || passo === 'perso') return `<h4>${H(T('La tua frase'))}</h4><p class="small">${H(T('Scrivila su carta, in ordine. Serve per aggiungere un dispositivo. Senza la frase nessuno può aprire i dati su Google: né Google, né chi fa Memoria.'))}</p><ol class="snc-fr" translate="no">${frase.split(' ').map(x => `<li>${H(x)}</li>`).join('')}</ol><div class="row">${btn('scritta', 'L\'ho scritta', 'pri')}${btn('basta', 'Annulla')}</div>`;
  if (passo === 'parole' || passo === 'parole2') return `<form data-snf="parole"><p class="small">${H(T('Riscrivi due parole, guardando il foglio.'))}</p><div class="row">${due.map(i => `<label>${H(TN('Parola {n}', i + 1))} <input type="text" name="p${i}" autocomplete="off" autocapitalize="none" spellcheck="false"></label>`).join('')}</div>${msg}<div class="row"><button type="submit" class="btn pri">${H(T('Accendi'))}</button>${btn('rivedi', 'Rivedi la frase')}${btn('basta', 'Annulla')}</div></form>`;
  if (passo === 'entra') return `<form data-snf="entra"><p class="small">${H(T(acceso ? 'La chiave è cambiata su un altro dispositivo. Scrivi la frase nuova.' : 'Su Google ci sono già i tuoi dati. Scrivi la frase che hai su carta.'))}</p><p><label>${H(T('Frase'))}<br><textarea name="frase" rows="3" autocomplete="off" autocapitalize="none" spellcheck="false"></textarea></label></p>${msg}<div class="row"><button type="submit" class="btn pri">${H(T('Entra'))}</button>${btn('basta', 'Annulla')}</div></form>`;
  if (!acceso) return `<p class="small">${H(T('Il tuo studio resta uguale su computer e telefono. Passa dal tuo Google Drive, chiuso con una chiave che hai solo tu. È spenta finché non l\'accendi.'))}</p>${passaQui}${msg}<div class="row">${btn('collega', 'Collega Google', 'pri')}</div>`;
  const s = st && st.s || {}, dis = Object.entries(s.dispositivi || {}), P = doppie(); let fr = '';
  if (freno) { const f = { spariti: ['Da qui sono sparite {n} cose dall\'ultima volta. Se le hai tolte tu, si tolgono anche dagli altri dispositivi.', [['fr-si', 'Le ho tolte io: continua'], ['fr-rip', 'Riprendile dagli altri']]], tolti: ['Su un altro dispositivo sono state tolte {n} cose che qui ci sono ancora. Le tolgo anche qui? Prima faccio una copia.', [['fr-si', 'Sì, toglile'], ['fr-no', 'No, tienile']]], rovinato: ['Un file su Google non si legge. Non ho toccato niente: posso saltarlo e unire il resto.', [['fr-salta', 'Salta quel file']]] }[freno.freno]; fr = `<div class="ant" role="alert"><p>${H(TN(f[0], freno.n || ''))}</p><div class="row">${f[1].map(([a, t]) => btn(a, t)).join('')}</div></div>`; }
  const rimedio = problema === 'accesso' || problema === 'permesso' ? btn('collega', 'Collega Google', 'pri') : problema === 'vuoto' ? btn('riparti', 'Ricomincia da qui', 'pri') : '';
  return `<p class="small">${H(s.ultima ? T('Ultima volta') + ': ' + quando(s.ultima) : T('Non ancora sincronizzato.'))}${s.peso ? ' · ' + H(T('Peso su Google')) + ': ' + pesa(s.peso) : ''}</p>${fr}${problema === 'vuoto' ? `<p>${H(T('Su Google i dati non ci sono più. Qui c\'è tutto: puoi ricominciare da questo dispositivo.'))}</p>` : ''}${msg}
    <div class="row">${rimedio}${btn('adesso', 'Sincronizza adesso', rimedio ? '' : 'pri')}${btn('ferma', 'Ferma qui')}</div>
    ${P.length ? `<h4>${H(T('Scritti in due posti'))}</h4><p class="small">${H(T('Ci sono tutte e due le versioni: scegli quale tenere.'))}</p>${P.slice(0, 20).map(([k, x]) => { const q = x.p.split(O.SEP), ora = adessoDi[x.p]; return `<div class="ant snc-d"><p><b>${H(T(NOMI[q[0]] || 'Testo'))}</b>${q[0] === 'notes' ? ' ' + H(q[1]) : ''}</p><p class="small"><b>${H(T('Adesso'))}</b></p><blockquote translate="no">${H(ora === undefined ? '' : brano(ora)) || '–'}</blockquote><p class="small"><b>${H(T('L\'altra versione'))}</b></p><blockquote translate="no">${H(brano(x.v))}</blockquote><div class="row"><button type="button" class="btn" data-sn="d-tieni" data-k="${H(k)}">${H(T('Tieni quella di adesso'))}</button><button type="button" class="btn" data-sn="d-usa" data-k="${H(k)}">${H(T('Usa l\'altra'))}</button>${typeof x.v === 'string' && typeof ora === 'string' ? `<button type="button" class="btn" data-sn="d-due" data-k="${H(k)}">${H(T('Tieni tutte e due'))}</button>` : ''}</div></div>`; }).join('')}` : ''}
    <h4>${H(T('Dispositivi'))}</h4><ul><li>${H(nome())} · ${H(T('questo'))}</li>${dis.map(([, d]) => `<li><span translate="no">${H(d.chi || 'Dispositivo')}</span> · ${H(quando(d.ora))}</li>`).join('')}</ul>
    ${passaQui}<details><summary>${H(T('Torna a prima di un\'unione'))}</summary>${st && st.copie.length ? `<p class="small">${H(T('Prima di ogni unione tengo una copia qui. Restano le ultime dieci.'))}</p><ul class="snc-c">${st.copie.map(c => `<li>${H(quando(c.ora))} · ${H(TN('{n} voci', c.n))} <button type="button" class="btn" data-sn="torna" data-k="${H(c.id)}">${H(T('Torna a prima di questa unione'))}</button></li>`).join('')}</ul>` : `<p class="small">${H(T('Ancora nessuna copia.'))}</p>`}</details>
    <details><summary>${H(T('Dispositivo perso, o non vuoi più usarla'))}</summary><p class="small">${H(T('Se hai perso un dispositivo si fa una chiave nuova: quello vecchio non potrà più leggere gli aggiornamenti. Gli altri chiederanno la frase nuova.'))}</p><div class="row">${btn('perso', 'Ho perso un dispositivo')}</div><p class="small">${H(T('«Togli tutto da Google» elimina i file di Memoria dal tuo Drive e toglie il permesso. Qui resta tutto.'))}</p><div class="row">${btn('togli', 'Togli tutto da Google')}</div></details>`;
}
let box = null, passoDi = '';
function disegna() {
  if (!box) { const w = document.querySelector('#imp-telefono .wrap'); if (!w) return; const r = document.createElement('div'); r.className = 'rem'; r.innerHTML = `<div class="rc snc" id="sincroBox"><h3>${H(T('Sincronizza i tuoi dispositivi'))}</h3><div id="sincroIn"></div></div>`; w.append(r); box = r.querySelector('#sincroIn'); box.addEventListener('click', clic); box.addEventListener('submit', invia); }
  const a = document.activeElement, f = a && box.contains(a) ? a.dataset.sn || (a.name ? '=' + a.name : '') : '', aperti = [...box.querySelectorAll('details')].map(d => d.open), scritti = {}; for (const i of box.querySelectorAll('input,textarea')) scritti[i.name] = i.value;
  box.innerHTML = vista(); box.setAttribute('aria-busy', lavora ? 'true' : 'false'); const N = [...box.querySelectorAll('details')]; if (N.length === aperti.length) N.forEach((d, i) => { d.open = aperti[i]; }); for (const i of box.querySelectorAll('input,textarea')) if (scritti[i.name]) i.value = scritti[i.name];
  if (f) { const e = f[0] === '=' ? box.querySelector(`[name="${f.slice(1)}"]`) : box.querySelector(`[data-sn="${f}"]:not([disabled])`); const p = passo === passoDi && e || box.querySelector('input,textarea') || box.querySelector('.btn.pri:not([disabled])') || box.querySelector('.btn:not([disabled])'); if (p) p.focus({ preventScroll: true }); }
  passoDi = passo; segno();
}
// il segno piccolo accanto a «Salvataggio»: a posto, oppure una frase con che cosa fare
function segno() {
  const d = acceso ? doppie().length : 0, serve = !!(problema || freno || d), t = T(problema || freno ? 'La sincronizzazione chiede qualcosa: apri' : lavora ? 'Sincronizzo…' : d ? 'Un testo è scritto in due posti: scegli' : st && st.s && st.s.ultima ? '✓ Dispositivi sincronizzati' : 'Da sincronizzare');
  // nel Planner sempre; sulla Home solo quando c'è da scegliere qualcosa
  for (const [id, dopo2, c] of [['sincroSegno', document.getElementById('sync'), acceso], ['sincroSegnoHome', document.querySelector('#hSett h2'), acceso && serve]]) { let e = document.getElementById(id); if (!c || !dopo2) { if (e) e.remove(); continue; } if (!e) { e = document.createElement('a'); e.id = id; e.href = '#impostazioni/telefono'; e.className = 'small snc-s'; dopo2.after(e); } if (e.textContent !== t) e.textContent = t; }
}
async function leggiAdesso() { adessoDi = {}; const P = doppie(); if (!P.length) return; const m = O.dividi(await D.casa.leggi()); for (const [, x] of P) adessoDi[x.p] = m[x.p]; }

const conferma = (titolo, testo, si, pericolo) => window.CHIEDI({ titolo, testo, campi: [], si, pericolo });
async function clic(ev) {
  const b = ev.target.closest('[data-sn]'); if (!b || lavora) return; const a = b.dataset.sn, k = b.dataset.k;
  try {
    if (a === 'collega') { if (!navigator.onLine && navigator.onLine !== undefined) return dire(ERR.rete, true); const c = await collegato(), rifai = /accesso|permesso/.test(problema); problema = ''; if (c.collegato && !rifai) return await prepara(); return await collega(); }
    if (a === 'basta') { passo = ''; frase = ''; return dire(''); }
    if (a === 'scritta') { passo = passo === 'perso' ? 'parole2' : 'parole'; dire(''); const i = box.querySelector('input'); if (i) i.focus(); return; }
    if (a === 'rivedi') { passo = passo === 'parole2' ? 'perso' : 'frase'; return dire(''); }
    if (a === 'adesso') { if (sito && !permesso()) return await collega(); await gira(true); await leggiAdesso(); return disegna(); }
    if (a === 'fr-si') return await gira(true, { ok: new Set([...(freno.opz.ok || []), freno.freno]), salta: freno.opz.salta });
    if (a === 'fr-salta') return await gira(true, { ok: freno.opz.ok, salta: new Set(freno.file) });
    if (a === 'fr-rip') { await rientra(); return await gira(true); }
    if (a === 'fr-no') { await tieni(); return await gira(true); }
    if (a === 'riparti') { nuovaFrase('frase'); problema = ''; return dire(''); }
    if (a === 'ferma') { if (!await conferma('Fermare la sincronizzazione qui?', 'I dati restano su questo dispositivo e su Google. Per riprendere servirà la tua frase.', 'Ferma qui')) return; await spegni(false); return dire('Ferma. Qui c\'è ancora tutto.'); }
    if (a === 'togli') { if (!await conferma('Togliere tutto da Google?', 'Si eliminano i file di Memoria dal tuo Google Drive e si toglie il permesso. Su ogni dispositivo resta quello che c\'è adesso, ma non si aggiornano più.', 'Togli tutto', true)) return; lavora = true; dire('Tolgo i file…'); try { await S.svuota(posto); await spegni(true); } finally { lavora = false; } return dire('Fatto: su Google non c\'è più niente. Qui c\'è ancora tutto.'); }
    if (a === 'perso') { if (!await conferma('Fare una chiave nuova?', 'Prima unisco quello che c\'è su Google. Poi ti do una frase nuova: quella di prima non servirà più.', 'Continua')) return; const r = await gira(true); if (!r || !r.ok) return; nuovaFrase('perso'); return dire(''); }
    if (a === 'torna') { if (!await conferma('Tornare a prima di questa unione?', 'Quello che c\'è adesso diventa a sua volta una copia. Alla prossima sincronizzazione anche gli altri dispositivi tornano indietro.', 'Torna indietro')) return; lavora = true; dire('Torno indietro…'); try { const s = await D.segreto.leggi(); await S.torna(D.casa, k, s.disp, Date.now()); await stato(); await leggiAdesso(); } finally { lavora = false; } dire('Fatto: è tornato com\'era prima di quell\'unione.'); if (D.serveRicarica()) setTimeout(() => location.reload(), 1200); return; }
    if (/^d-/.test(a)) { const x = (PI.st.doppie || {})[k]; if (!x) return; const C = []; if (a === 'd-usa') C.push([x.p, x.v]); if (a === 'd-due') C.push([x.p, adessoDi[x.p] + '\n—\n' + x.v]); C.push(['doppie' + O.SEP + k, { via: Date.now() }]); await D.casa.applica(C); await leggiAdesso(); return dire('Fatto.'); }
  } catch (e) { lavora = false; if (passo === 'attesa') passo = ''; const t = e && ERR[e.tipo] ? e.tipo : 'qui'; problema = acceso ? t : ''; dire(ERR[t], true); }
}
// «Riprendile»: si dimenticano le orme di qui, così quello che manca torna dagli altri e quello che c'è resta. Un codice nuovo fa rileggere anche il proprio file
async function rientra() { const s = await D.segreto.leggi(); s.prima = (s.prima || []).concat([0, 1, 2, 3, 4].map(i => s.disp + '-' + i)); s.disp = S.nuovoDisp(); await D.segreto.scrivi(s); await azzera(true); }
// «No, tienile»: quello che c'è qui vale come rimesso adesso
async function tieni() { const s = await D.segreto.leggi(), q = (await D.casa.prendi('stato')) || {}; await D.casa.poni('stato', Object.assign(q, { reg: await S.tieni({ posto, K: CI.deb64(s.K), disp: s.disp, casa: D.casa }) })); }
async function spegni(revoca) { passo = ''; freno = null; problema = ''; if (pc) { await via('sincro/stacca', { revoca: !!revoca }); } else { const t = permesso(); if (revoca && t) await window.fetch('https://oauth2.googleapis.com/revoke', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'token=' + encodeURIComponent(t) }).catch(() => {}); sessionStorage.removeItem(KG); LS.removeItem(KA); } await D.segreto.scrivi(null); acceso = false; segno(); }
async function invia(ev) {
  ev.preventDefault(); if (lavora) return; const f = ev.target, v = n => CI.pulisciFrase((f.elements[n] || {}).value);
  try {
    if (f.dataset.snf === 'parole') {
      const P = frase.split(' '); if (!due.every(i => v('p' + i) === P[i])) return dire('Le due parole non sono quelle. Guarda il foglio e riprova.', true);
      lavora = true; dire('Preparo la chiave…'); let k; try { if (passo === 'parole2') { const s = await D.segreto.leggi(); k = await S.rinnova(posto, frase); await salvaChiave(k, null, (s.prima || []).concat(k.prima)); await azzera(); } else { k = await S.accendi(posto, frase); await salvaChiave(k); await azzera(); } } finally { lavora = false; }
      const nuova = passo === 'parole2'; passo = ''; frase = ''; await gira(true, nuova ? { salta: new Set(k.prima) } : undefined); return;
    }
    if (f.dataset.snf === 'entra') { const t = f.elements.frase.value; if (!CI.fraseValida(t)) return dire('La frase ha dodici parole. Controlla di averle scritte tutte.', true); lavora = true; dire('Controllo la frase…'); let k; try { k = await S.entra(posto, t); const s = await D.segreto.leggi().catch(() => null); await salvaChiave(k, s && s.disp); await azzera(); } finally { lavora = false; } passo = ''; problema = ''; await gira(true); await leggiAdesso(); disegna(); }
  } catch (e) { const t = e && ERR[e.tipo] ? e.tipo : 'qui'; dire(ERR[t], true); if (t === 'gia') { passo = 'entra'; disegna(); } }
}

/* ---------- quando parte da sola ---------- */
function prova() { if (!acceso || !daFare || lavora || passo) return; if (navigator.onLine === false || sito && !permesso()) return; if (!PI.pronto && pc) return; if (!tranquillo()) return; daFare = false; gira(false).then(leggiAdesso).then(segno); }
let studiava = false; setInterval(() => { const s = !!PI.tm; if (studiava && !s) daFare = true; studiava = s; prova(); }, 3000);
window.addEventListener('online', () => { if (acceso && st && st.s && Date.now() - (st.s.ultima || 0) > 36e5) daFare = true; });
if (window.COMANDI && window.COMANDI.registra) window.COMANDI.registra(() => [{ id: 'sincro:apri', t: 'Sincronizza i tuoi dispositivi', altri: 'google drive|telefono e computer|sincronizzazione|sincronizza adesso', fai: () => { location.hash = 'impostazioni/telefono'; setTimeout(() => { const b = acceso && document.querySelector('[data-sn="adesso"]'); if (b) b.click(); else if (box) { box.scrollIntoView({ block: 'start' }); const x = box.querySelector('.btn'); if (x) x.focus(); } }, 150); } }]);
(async () => {
  if (acceso) { await stato(); daFare = true; }
  disegna(); if (sito) { const e = sessionStorage.getItem('memoria.google.esito'); if (e) { sessionStorage.removeItem('memoria.google.esito'); if (e === 'ok') await prepara().catch(x => dire(ERR[x && x.tipo] || ERR.qui, true)); else dire(ERR[e] || ERR.risposta, true); } } else if (acceso) leggiAdesso().then(disegna).catch(() => {});
})();
window.SINCROUI = { gira, posto, stato: () => ({ acceso, passo, freno, problema, lavora, detto, daFare }), frase: () => frase, prova, tranquillo };
})();
