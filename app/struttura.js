/* Il menu (docs/STRUTTURA.md, «Il menu»): sul computer una colonna a sinistra con l'albero di tutte le pagine (web/albero.js),
   che si allarga dal bordo e si riduce alle sole icone; sotto i 700 px una barra in basso.
   Home, Piano, Esami, Studia, Esplora, Cerca nell'elenco; Profilo e Impostazioni fissi in fondo, con la modalità e gli aggiornamenti. Mostra solo le pagine della modalità e della disciplina.
   Pagina Esplora (le pagine «oltre il programma») e pagina Cerca. */
(() => {
const LAB = window.LAB, PI = window.PIANO;
if (!LAB || !LAB.viewOff) return;
const $ = i => document.getElementById(i);
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
const off = v => LAB.viewOff(v);
const ESPLORA = [['atlante', 'Atlante', 'Anatomia 3D, cellule, circuiti, tavole'], ['meccanismi', 'Meccanismi', 'Meccanismi illustrati, passo per passo'], ['articoli', 'Articoli', 'Articoli scientifici e preprint'],
  ['molecole', 'Molecole e farmaci', 'Molecole, bersagli, studi clinici'], ['bio', 'Bioinformatica', 'Esercizi ed editor'], ['scopri', 'Scopri', 'Domanda del giorno, percorsi, sorprese'], ['dottorato', 'Dottorato', 'Percorso, scadenze, pubblicazioni, diario']];
// più le pagine che il pacchetto della disciplina aggiunge (Sviluppo, Meccanismi psicologici…), con il nome del menu di prima
const BASE = new Set(['home', 'piano', 'studio', 'reel', 'profilo', 'dafare', 'fatti', 'corso', 'esplora', 'cerca', 'esame', 'lavori', 'impostazioni', 'schemi', 'tabelle', 'mano', 'aula', 'conversazioni', 'guida', ...ESPLORA.map(x => x[0])]);
// i nomi vengono dall'elenco delle pagine (LAB.pagine, un dato: il menu ☰ di prima non c'è più)
const esploraOn = () => [...ESPLORA.map(([v, t, d]) => [v, (LAB.pagine ? (LAB.pagine().find(x => x.v === v) || {}).t : '') || t, d]), ...Object.keys(LAB.VIEWS).filter(v => !BASE.has(v)).map(v => [v, LAB.VIEWS[v], ''])]
  .filter(([v]) => !off(v) && document.getElementById('v-' + v));
// icone a linea sottile, come quelle del Profilo
const P = {
  home: '<path d="M3 11 12 4l9 7M5 10v10h5v-6h4v6h5V10"/>',
  piano: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  esami: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 3v2h6V3M9 11h6M9 15h4"/>',
  progetti: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M12 11v5M9.5 13.5h5"/>',
  percorsi: '<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h6a3 3 0 0 0 0-6h-4a3 3 0 0 1 0-6h6"/>',
  concorsi: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 11h6M9 15h3"/><circle cx="16" cy="17" r="2.2"/>',
  studia: '<path d="M4 5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2zM4 20a2 2 0 0 0 2 2h13v-4"/>',
  esplora: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  cerca: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  profilo: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  imp: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9 7 7M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1"/>',
  apri: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  cartella: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  'studia/flash': '<rect x="4" y="7" width="13" height="13" rx="2"/><path d="M8 4h10a2 2 0 0 1 2 2v10"/>',
  'studia/sessione': '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',
  tutto: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
  chat: '<path d="M4 5h16v11H11l-5 4v-4H4z"/>',
  file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/>',
  modo: '<path d="M7 4 3 8l4 4"/><path d="M3 8h13a4 4 0 0 1 0 8h-1"/><path d="m17 20 4-4-4-4"/><path d="M21 16H8"/>'
};
const ic = k => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[k]}</svg>`;
const TERZA = window.MODALITA.di(LAB.mode).terza;
// voce → pagine che le appartengono (per segnare dove sei)
const VOCI = [
  { k: 'home', t: 'Home', href: '#home', v: ['home'] },
  { k: 'piano', t: 'Piano', href: '#piano', v: ['piano'], off: () => off('piano') },
  // la terza voce dice a che cosa stai lavorando: viene dalla modalità (web/modalita.js)
  Object.assign({}, TERZA, { off: () => TERZA.v.every(v => off(v)) }),
  { k: 'studia', t: 'Studia', href: '#studio', v: ['studio', 'reel', 'corso', 'schemi', 'tabelle', 'mano', 'aula', 'conversazioni'], off: () => off('studio') },
  { k: 'esplora', t: 'Esplora', href: '#esplora', v: ['esplora', ...ESPLORA.map(x => x[0])], off: () => !esploraOn().length },
  { k: 'cerca', t: 'Cerca', href: '#cerca', v: ['cerca'], sec: 1 },
  { k: 'profilo', t: 'Profilo', href: '#profilo', v: ['profilo'], off: () => off('profilo'), sec: 1, giu: 1 },
  { k: 'imp', t: 'Impostazioni', href: '#impostazioni', v: ['impostazioni'], sec: 1, giu: 1 }
];
const get = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
/* due forme (docs/STRUTTURA.md, «Il menu»): aperto = l'albero (web/albero.js), ridotto = solo le icone. Sotto i 700 px la barra in basso.
   La misura e la forma restano su questo dispositivo; finché non scegli, sugli schermi stretti parte ridotto. */
const KEY = 'memoria.menuForma', KL = 'memoria.menuLargo', LARGO = 236, MIN = 200, MAX = 420;
const piccolo = () => !!(window.matchMedia && window.matchMedia('(max-width: 700px)').matches);
const aperto = () => !piccolo() && (get(KEY) ? get(KEY) === 'albero' : window.innerWidth >= 900);
const largo = v => Math.max(MIN, Math.min(MAX, Math.round(+v || LARGO)));
const misura = v => document.documentElement.style.setProperty('--alb', largo(v) + 'px');
const tutteL = () => { const L = VOCI.filter(x => !(x.off && x.off())), E1 = esploraOn(), esp = L.find(x => x.k === 'esplora'); if (esp) esp.href = E1.length === 1 ? '#' + E1[0][0] : '#esplora'; return L; };
/* chi comincia da zero vede il menu breve (web/modalita.js, «inizio»), più le pagine che ha aperto due volte; niente è bloccato:
   Cerca, Cmd+K e i collegamenti aprono tutto. «Mostra tutto» lo allarga per sempre (web/menustato.js). */
const MS = window.MENUSTATO, breve = () => !!(MS && PI && MS.eBreve(PI.st.menu) && window.MODALITA.di(LAB.mode).inizio);
function voceL() {
  const L = tutteL(); if (!breve()) return L;
  const V = window.MODALITA.di(LAB.mode).inizio, piu = MS.aggiunte(PI.st.menu).filter(k => !V.includes(k)), pag = k => { const n = window.ALBERO && window.ALBERO.pagina(k); return n && { k, t: k === 'studia/sessione' ? 'Sessione' : n.t, href: n.href, v: [], sola: 1 }; };
  const di = k => (k.includes('/') ? pag(k) : (x => x && (['studia', 'esplora'].includes(k) ? Object.assign({}, x, { sola: 1 }) : x))(L.find(x => x.k === k)));
  return V.concat(piu).map(di).filter(Boolean).concat(L.filter(x => x.sec));
}
// «Mostra tutto» (e il ritorno al menu breve, da Impostazioni › Aspetto)
function mostraTutto(si) { PI.st.menu = MS.scegli(PI.st.menu, !si); PI.save(); forma = null; disegna(); if (window.IMPOSTAZIONI) window.IMPOSTAZIONI.schede(); }
// la voce Profilo mostra l'icona personale scelta nel Profilo (web/lab.js, «Scegli la tua icona»)
const icona = k => { const av = k === 'profilo' && LAB.avatar ? LAB.avatar() : ''; return av ? `<span class="rav" aria-hidden="true">${H(av)}</span>` : ic(P[k] ? k : k.split('/')[0]); };

const nav = document.createElement('nav');
nav.id = 'rail'; nav.setAttribute('aria-label', 'Menu principale');
nav.innerHTML = '<div class="rcapo"><div class="rtg"></div></div><div id="albero"></div><div class="rgr rstr"></div><div id="albMsg" role="status" hidden></div><div class="rgr rsec rgiu"></div>';
if (window.NAVIGA) nav.querySelector('.rcapo').appendChild(window.NAVIGA.box);   // avanti, indietro, ricarica (web/naviga.js)
const top = document.createElement('nav');
top.id = 'railTop'; top.setAttribute('aria-label', 'Cerca, profilo e impostazioni');
const bordo = document.createElement('div');
bordo.id = 'railB'; bordo.tabIndex = 0; bordo.setAttribute('role', 'separator'); bordo.setAttribute('aria-orientation', 'vertical'); bordo.setAttribute('aria-label', 'Larghezza del menu');
bordo.setAttribute('aria-valuemin', MIN); bordo.setAttribute('aria-valuemax', MAX); bordo.title = 'Trascina per allargare; doppio clic per la misura di partenza';
let forma = null;
function disegna() {
  const L = voceL(), alb = aperto();
  const voce = x => `<a class="rv" href="${x.href}" data-rk="${x.k}" title="${x.t}">${icona(x.k)}<span class="rt">${x.t}</span></a>`;
  document.documentElement.classList.toggle('rail-open', alb);
  nav.querySelector('.rtg').innerHTML = `<button type="button" class="rv rtog" id="railT" aria-expanded="${alb}" aria-controls="rail" title="${alb ? 'Riduci alle icone' : 'Apri il menu'}">${ic('apri')}<span class="rt">${alb ? 'Riduci alle icone' : 'Apri il menu'}</span></button>`;
  nav.querySelector('.rstr').innerHTML = alb ? '' : (piccolo() && breve() ? L.filter(x => !x.sec).slice(0, 5) : L.filter(x => !x.giu)).map(voce).join('') + (breve() ? `<button type="button" class="rv" id="railTutto" title="${H(T('Mostra tutto'))}">${ic('tutto')}<span class="rt">${H(T(piccolo() ? 'Tutto' : 'Mostra tutto'))}</span></button>` : '');
  const ab = $('albero'); ab.hidden = !alb;
  if (alb && window.ALBERO) { if (forma !== 'albero') window.ALBERO.monta(ab); else window.ALBERO.disegna(); } else if (!alb) { if (forma === 'albero') window.ALBERO.smonta(); ab.textContent = ''; }
  forma = alb && window.ALBERO ? 'albero' : 'icone';
  nav.querySelector('.rgiu').innerHTML = L.filter(x => x.giu).map(voce).join('') + cambioModo();   // sempre in vista, anche con l'elenco che scorre
  // sul telefono Cerca, Profilo e Impostazioni stanno in alto (la barra in basso ha le pagine)
  top.innerHTML = L.filter(x => x.sec).map(voce).join('');
  // l'icona degli aggiornamenti (web/aggiorna.js), solo se c'è una versione nuova
  if (window.AGGIORNA_ICONA) window.AGGIORNA_ICONA.metti();
  if (window.CHATFAB) window.CHATFAB.metti();   // «Chiedi all'IA» (web/guida.js)
  segna();
}
function cambiaForma(a) { set(KEY, a ? 'albero' : 'icone'); forma = null; disegna(); window.dispatchEvent(new Event('menu-forma')); }
// il bordo: si trascina tra 200 e 420, doppio clic (o Invio) per la misura di partenza, frecce dalla tastiera
{
  const metti = (v, salva) => { misura(v); bordo.setAttribute('aria-valuenow', largo(v)); if (salva) set(KL, String(largo(v))); };
  metti(get(KL));
  bordo.addEventListener('pointerdown', e => {
    e.preventDefault(); try { bordo.setPointerCapture(e.pointerId); } catch (er) { /* senza cattura: si trascina lo stesso */ } document.documentElement.classList.add('rail-tira'); let v = 0;
    const mu = m => { v = m.clientX; metti(v); }, su = () => { document.documentElement.classList.remove('rail-tira'); bordo.removeEventListener('pointermove', mu); bordo.removeEventListener('pointerup', su); bordo.removeEventListener('pointercancel', su); if (v) metti(v, true); };
    bordo.addEventListener('pointermove', mu); bordo.addEventListener('pointerup', su); bordo.addEventListener('pointercancel', su);
  });
  bordo.addEventListener('dblclick', () => metti(LARGO, true));
  bordo.addEventListener('keydown', e => { const v = +bordo.getAttribute('aria-valuenow'), k = { ArrowLeft: v - 10, ArrowRight: v + 10, Home: MIN, End: MAX, Enter: LARGO }[e.key]; if (k) { e.preventDefault(); metti(k, true); } });
}
// la modalità sta sempre in fondo al menu: con una sola porta dove se ne aggiunge un'altra, con due o più la cambia (web/duemodi.js)
function cambioModo() {
  const D = window.DUEMODI; if (!D) return '';
  if (D.disponibili().length < 2) { const t = T('Modalità') + ': ' + D.nome(D.attiva()); return `<div class="rmodo una"><a class="rv" data-rk="modo" href="#impostazioni/studio" title="${H(t)}" aria-label="${H(t)}">${ic('modo')}<span class="rt">${H(t)}</span></a></div>`; }
  const altre = D.disponibili().filter(k => k !== D.attiva()), t = altre.length === 1 ? T('Passa a') + ' ' + D.nome(altre[0]) : T('Cambia modalità');
  return `<div class="rmodo"><button type="button" class="rv" data-rk="modo" data-modo="${altre.length === 1 ? altre[0] : ''}" title="${H(t)}" aria-label="${H(t)} (${H(T('ora'))}: ${H(D.nome(D.attiva()))})">${ic('modo')}<span class="rt">${H(t)}</span></button>
    ${altre.length > 1 ? `<div class="rmodi" hidden>${altre.map(k => `<button type="button" class="rv" data-modo="${k}"><span class="rt">${H(D.nome(k))}</span></button>`).join('')}</div>` : ''}</div>`;
}
window.DUEMODI_MENU = () => disegna();
function vistaCorrente() { const v = document.querySelector('.view:not([hidden])'); return v ? v.id.replace(/^v-/, '') : 'home'; }
// barra delle icone: dove sei (nell'albero ci pensa web/albero.js)
function segna() {
  const v = vistaCorrente(), esp = esploraOn().some(e => e[0] === v);
  const sola = window.ALBERO ? window.ALBERO.corrente().qui : '';
  [...nav.querySelectorAll('.rstr [data-rk], .rgiu a[data-rk]'), ...top.querySelectorAll('[data-rk]')].forEach(a => { const x = VOCI.find(y => y.k === a.dataset.rk); if (a.dataset.rk === sola || x && ((x.v && x.v.includes(v)) || (x.k === 'esplora' && esp && !VOCI.some(y => y.v && y.v.includes(v))))) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
}
/* ---------- sul telefono: «Esami» (o Progetti, Percorsi, Concorsi) apre lo stesso albero in un pannello a metà schermo ---------- */
let pann = null;
function chiudiPann(ridai) { if (!pann) return; const p = pann; pann = null; p.remove(); if (window.ALBERO) window.ALBERO.smonta(); const b = nav.querySelector(`.rstr [data-rk="${TERZA.k}"]`); if (b) { b.setAttribute('aria-expanded', 'false'); if (ridai) b.focus({ preventScroll: true }); } }
function apriPann() {
  const p = document.createElement('div'); p.id = 'pannAlb'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-modal', 'true'); p.setAttribute('aria-label', T('Pagine e materie'));
  p.innerHTML = `<div class="ptesta"><b>${H(T('Pagine e materie'))}</b><button type="button" class="btn sm" data-chiudi>${H(T('Chiudi'))}</button></div><div class="palb"></div>`;
  document.body.appendChild(p); pann = p; const b = p.querySelector('.palb'), v = nav.querySelector(`.rstr [data-rk="${TERZA.k}"]`); if (v) v.setAttribute('aria-expanded', 'true');
  window.ALBERO.monta(b); window.ALBERO.apri(TERZA.k);
  const r = b.querySelector(`[data-rk="${TERZA.k}"]`); if (r) { r.focus({ preventScroll: true }); b.scrollTop = Math.max(0, r.offsetTop - b.offsetTop); }
  p.addEventListener('click', e => { if (e.target.closest('[data-chiudi]')) chiudiPann(true); });
  p.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); chiudiPann(true); }
    else if (e.key === 'Tab') { const F = [p.querySelector('[data-chiudi]'), p.querySelector('.palb [tabindex="0"]')].filter(Boolean), i = F.indexOf(document.activeElement); e.preventDefault(); F[(i + 1) % F.length].focus(); }
  });
}
document.addEventListener('pointerdown', e => { if (pann && !pann.contains(e.target) && !nav.contains(e.target) && !(e.target.closest && e.target.closest('.apop, #albMsg'))) chiudiPann(); }, true);
nav.addEventListener('click', e => {
  const terza = e.target.closest(`.rstr [data-rk="${TERZA.k}"]`);
  if (terza && piccolo() && window.ALBERO && !e.metaKey && !e.ctrlKey && !e.shiftKey) { e.preventDefault(); if (pann) chiudiPann(true); else apriPann(); return; }
  if (pann) chiudiPann();
  // da ridotto, un'icona con sottovoci apre la sua pagina e l'albero, con quel ramo aperto
  const a = e.target.closest('.rstr [data-rk]');
  if (a && !piccolo() && window.ALBERO && !['home', 'cerca'].includes(a.dataset.rk) && !a.dataset.rk.includes('/') && !e.metaKey && !e.ctrlKey && !e.shiftKey) { const k = a.dataset.rk; setTimeout(() => { cambiaForma(true); window.ALBERO.apri(k); const r = nav.querySelector(`#albero [data-rk="${k}"]`); if (r) r.focus({ preventScroll: true }); }, 0); return; }
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.rk === 'modo' && !b.dataset.modo) { const m = nav.querySelector('.rmodi'); if (m) m.hidden = !m.hidden; return; }
  if (b.dataset.modo && window.DUEMODI) { window.DUEMODI.passa(b.dataset.modo); return; }
  if (b.id === 'railTutto') { mostraTutto(true); const r = nav.querySelector('.rstr a'); if (r) r.focus({ preventScroll: true }); return; }
  if (b.id === 'railT') { cambiaForma(!aperto()); $('railT').focus(); }
});
document.body.prepend(nav);
nav.after(bordo); bordo.after(top);
document.documentElement.classList.add('rail-on');
disegna();
{ let t = 0, p = piccolo() + '|' + aperto(); window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { if (!piccolo()) chiudiPann(); const q = piccolo() + '|' + aperto(); if (q !== p) { p = q; forma = null; disegna(); } }, 120); }); }
window.addEventListener('hashchange', () => setTimeout(segna, 0));
// il Piano dei Curiosi si accende dalle Impostazioni (st.funzioni): il menu si aggiorna con il piano
window.addEventListener('piano-update', () => { const L = voceL().map(x => x.k).join(); if (voci().join() !== L) disegna(); });

/* ---------- Esplora ---------- */
LAB.show_esplora = () => {
  const g = $('esploraG'); if (!g) return;
  g.innerHTML = esploraOn().map(([v, t, d]) => `<a class="escard" href="#${v}"><b>${H(t)}</b><span class="small mut">${H(d)}</span></a>`).join('') || '<p class="mut">Nessuna pagina da esplorare in questa modalità.</p>';
};

/* ---------- Cerca: che cosa si trova (il campo e i comandi rapidi sono in web/comandi.js) ---------- */
const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const PAGINE = [['#home', 'Home'], ['#piano', 'Planner'], ['#cal', 'Calendario'], ['#organizza', 'Sessioni e materie insieme'], ['#esami', 'Esami e avanzamento'], ['#impostazioni', 'Impostazioni'], ['#impostazioni/studio', 'Come lavori e sessioni'], ['#impostazioni/notifiche', 'Promemoria e notifiche'], ['#impostazioni/ia', 'IA'], ['#impostazioni/cartelle', 'Cartelle del materiale'], ['#impostazioni/telefono', 'Telefono'], ['#impostazioni/aspetto', 'Aspetto e lingua'], ['#impostazioni/dati', 'Copia, ripristino ed esporta'],
  ['#dafare', 'Esami da fare'], ['#pf-modifica', 'Modifica gli esami'], ['#fatti', 'Esami fatti'], ['#pf-storico', 'Storico degli esami'], ['#studio', 'Sessione di studio'], ['#sessione', 'Sessione guidata'], ['#flash', 'Flashcard'],
  ['#orale', 'Orale simulato'], ['#deboli', 'Archivio degli errori'], ['#argomenti', 'Argomenti'], ['#padronanza', 'Padronanza per argomento'], ['#prepara', 'Prepara le sessioni'], ['#libero', 'Studio libero'],
  ['#misto', 'Ripasso misto'], ['#cartelle', 'File e appunti'], ['#reel', 'Video'], ['#profilo', 'Profilo'], ['#galleria', 'Tutti i miei lavori'], ['#pf-attivita', 'Attività'], ['#pf-sessioni', 'Sessioni guidate'], ['#corso', 'Materiale del corso'], ['#esplora', 'Esplora'],
  ...ESPLORA.map(([v, t]) => ['#' + v, t])];
const VIS = { piano: ['#piano', '#cal', '#organizza', '#esami'], dafare: ['#dafare', '#pf-modifica'], fatti: ['#fatti'], profilo: ['#profilo', '#galleria', '#pf-attivita', '#pf-sessioni', '#pf-storico'], corso: ['#corso'] };
const pagOff = h => { const v = h.slice(1); if (LAB.VIEWS[v]) return off(v); for (const [k, L] of Object.entries(VIS)) if (L.includes(h)) return off(k); return false; };
function cerca(q) {
  const n = norm(q).trim(), out = []; if (n.length < 2) return out;
  const ha = t => norm(t).includes(n);
  for (const [h, t] of PAGINE) if (!pagOff(h) && ha(t)) out.push({ tipo: 'Pagina', t, href: h });
  if (PI) {
    const E = PI.E || {};
    for (const k of Object.keys(E)) {
      // esami, progetti, percorsi e tesi: stessa ricerca (web/lavori.js)
      if (ha(E[k].n) || ha(E[k].k)) out.push({ tipo: { progetto: 'Progetto', percorso: 'Percorso', tesi: 'Tesi', concorso: 'Concorso' }[E[k].lavoro] || 'Esame', t: E[k].n, href: window.ESAME ? window.ESAME.href(E[k].padre || k) : '#dafare' });
      for (const u of E[k].u || []) if (ha(u[0])) out.push({ tipo: 'Argomento', t: u[0] + ' · ' + E[k].k, href: '#argomenti' });
    }
    try { for (const c of Object.values(PI.cardsAll())) if (c && (ha(c.q) || ha(c.a))) out.push({ tipo: 'Flashcard', t: c.q, href: '#flash' }); } catch (e) {}
    const st = PI.st || {};
    for (const e of Object.values(st.weak || {})) if (e && (ha(e.domanda || e.t) || ha(e.giusta))) out.push({ tipo: 'Errore', t: e.domanda || e.t, href: '#deboli' });
    for (const [id, x] of Object.entries((st.lettura && st.lettura.note) || {})) if (x && (ha(x.testo) || ha(x.a && x.a.exact) || ha(x.nome))) out.push({ tipo: 'Nota', t: (x.testo || (x.a && x.a.exact) || '') + ' · ' + (x.nome || '') + (x.pag ? ' p. ' + x.pag : ''), nota: id });
  }
  // altre pagine aggiungono le loro cose (per esempio i risultati negativi dei progetti, web/progettoui.js)
  for (const f of window.CERCA_EXTRA || []) { try { out.push(...f(ha)); } catch (e) { /* una fonte rotta non ferma la ricerca */ } }
  const visti = new Set();
  return out.filter(r => { const k = r.tipo + r.t + (r.href || r.nota); if (visti.has(k)) return false; visti.add(k); return true; });
}
// aperta già su Esplora (indirizzo scritto o ricaricata): il contenuto si prepara subito
if (vistaCorrente() === 'esplora') LAB.show_esplora();
const voci = () => [...nav.querySelectorAll('[data-rk]')].map(a => a.dataset.rk).filter(k => k !== 'modo');
// il giorno aperto nel Piano, per tornare alla pagina com'era
if (window.NAVIGA && PI.giorno) window.NAVIGA.registra('giorno', { leggi: v => (v === 'v-piano' ? PI.giorno() : null), metti: x => PI.mettiGiorno(x) });
window.STRUTTURA = { cerca, disegna, voci, voceL, tutteL, breve, mostraTutto, icona, esplora: esploraOn, aperto, cambiaForma, scelta: () => chiudiPann() };
})();
