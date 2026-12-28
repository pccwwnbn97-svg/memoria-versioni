/* Menu nuovo (docs/STRUTTURA.md): una colonna di icone a sinistra, chiusa di partenza; sotto i 700 px una barra in basso.
   Home, Piano, Esami, Studia, Esplora; poi Cerca, Profilo, Impostazioni. Mostra solo le pagine della modalità e della disciplina.
   Gli indirizzi di prima funzionano tutti (il router di web/lab.js non cambia) e il menu ☰ di prima resta.
   Pagina Esplora (le pagine «oltre il programma») e pagina Cerca. La prima volta: un messaggio con «Ho capito». */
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
const BASE = new Set(['home', 'piano', 'studio', 'reel', 'profilo', 'dafare', 'fatti', 'corso', 'esplora', 'cerca', 'esame', 'lavori', 'impostazioni', ...ESPLORA.map(x => x[0])]);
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
  { k: 'studia', t: 'Studia', href: '#studio', v: ['studio', 'reel', 'corso'], off: () => off('studio') },
  { k: 'esplora', t: 'Esplora', href: '#esplora', v: ['esplora', ...ESPLORA.map(x => x[0])], off: () => !esploraOn().length },
  { k: 'cerca', t: 'Cerca', href: '#cerca', v: ['cerca'], sec: 1 },
  { k: 'profilo', t: 'Profilo', href: '#profilo', v: ['profilo'], off: () => off('profilo'), sec: 1 },
  { k: 'imp', t: 'Impostazioni', href: '#impostazioni', v: ['impostazioni'], sec: 1 }
];
const KEY = 'memoria.menu';
const get = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };

const nav = document.createElement('nav');
nav.id = 'rail'; nav.setAttribute('aria-label', 'Menu principale');
const top = document.createElement('nav');
top.id = 'railTop'; top.setAttribute('aria-label', 'Cerca, profilo e impostazioni');
function disegna() {
  const L = VOCI.filter(x => !(x.off && x.off()));
  // Esplora con una sola pagina: la voce apre direttamente quella
  const E1 = esploraOn(); const esp = L.find(x => x.k === 'esplora'); if (esp) esp.href = E1.length === 1 ? '#' + E1[0][0] : '#esplora';
  // la voce Profilo mostra l'icona personale scelta nel Profilo (web/lab.js, «Scegli la tua icona»)
  const av = LAB.avatar ? LAB.avatar() : '', icona = k => k === 'profilo' && av ? `<span class="rav" aria-hidden="true" style="font-size:20px;line-height:22px;width:22px;text-align:center">${H(av)}</span>` : ic(k);
  const voce = x => x.imp
    ? `<button type="button" class="rv" data-rk="${x.k}" title="${x.t}">${icona(x.k)}<span class="rt">${x.t}</span></button>`
    : `<a class="rv" href="${x.href}" data-rk="${x.k}" title="${x.t}">${icona(x.k)}<span class="rt">${x.t}</span></a>`;
  const aperta = get(KEY) === 'aperta';
  nav.innerHTML = `<button type="button" class="rv rtog" id="railT" aria-expanded="${aperta}" aria-controls="rail" title="${aperta ? 'Chiudi il menu' : 'Apri il menu'}">${ic('apri')}<span class="rt">${aperta ? 'Chiudi il menu' : 'Apri il menu'}</span></button>
    <div class="rgr">${L.filter(x => !x.sec).map(voce).join('')}</div><div class="rgr rsec">${L.filter(x => x.sec).map(voce).join('')}</div>${cambioModo()}`;
  document.documentElement.classList.toggle('rail-open', aperta);
  // sul telefono Cerca, Profilo e Impostazioni stanno in alto (la barra in basso ha le pagine)
  top.innerHTML = L.filter(x => x.sec).map(voce).join('');
  // l'icona degli aggiornamenti (web/aggiorna.js), solo se c'è una versione nuova
  if (window.AGGIORNA_ICONA) window.AGGIORNA_ICONA.metti();
  segna();
}
// due modalità insieme (PLAN-6, punto 5, web/duemodi.js): l'icona in fondo al menu, solo se ce n'è più di una
function cambioModo() {
  const D = window.DUEMODI; if (!D || D.disponibili().length < 2) return '';
  const altre = D.disponibili().filter(k => k !== D.attiva()), t = altre.length === 1 ? T('Passa a') + ' ' + D.nome(altre[0]) : T('Cambia modalità');
  return `<div class="rgr rmodo"><button type="button" class="rv" data-rk="modo" data-modo="${altre.length === 1 ? altre[0] : ''}" title="${H(t)}" aria-label="${H(t)} (${H(T('ora'))}: ${H(D.nome(D.attiva()))})">${ic('modo')}<span class="rt">${H(t)}</span></button>
    ${altre.length > 1 ? `<div class="rmodi" hidden>${altre.map(k => `<button type="button" class="rv" data-modo="${k}"><span class="rt">${H(D.nome(k))}</span></button>`).join('')}</div>` : ''}</div>`;
}
window.DUEMODI_MENU = () => disegna();
function vistaCorrente() { const v = document.querySelector('.view:not([hidden])'); return v ? v.id.replace(/^v-/, '') : 'home'; }
function segna() {
  const v = vistaCorrente();
  const esp = esploraOn().some(e => e[0] === v);
  // PLAN-11, punto 8: solo nel menu, non in tutta la pagina
  [...nav.querySelectorAll('[data-rk]'), ...top.querySelectorAll('[data-rk]')].forEach(a => { const x = VOCI.find(y => y.k === a.dataset.rk); if (x && ((x.v && x.v.includes(v)) || (x.k === 'esplora' && esp))) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
}
nav.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.rk === 'modo' && !b.dataset.modo) { const m = nav.querySelector('.rmodi'); if (m) m.hidden = !m.hidden; return; }
  if (b.dataset.modo && window.DUEMODI) { window.DUEMODI.passa(b.dataset.modo); return; }
  if (b.id === 'railT') { set(KEY, get(KEY) === 'aperta' ? '' : 'aperta'); disegna(); $('railT').focus(); return; }
});
document.body.prepend(nav);
nav.after(top);
document.documentElement.classList.add('rail-on');
disegna();
window.addEventListener('hashchange', () => setTimeout(segna, 0));
// il Piano dei Curiosi si accende dalle Impostazioni (st.funzioni): il menu si aggiorna con il piano
window.addEventListener('piano-update', () => { const prima = voci().join(); const L = VOCI.filter(x => !(x.off && x.off())).map(x => x.k).join(); if (prima !== L) disegna(); });

/* ---------- Esplora ---------- */
LAB.show_esplora = () => {
  const g = $('esploraG'); if (!g) return;
  g.innerHTML = esploraOn().map(([v, t, d]) => `<a class="escard" href="#${v}"><b>${H(t)}</b><span class="small mut">${H(d)}</span></a>`).join('') || '<p class="mut">Nessuna pagina da esplorare in questa modalità.</p>';
};

/* ---------- Cerca ---------- */
const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const PAGINE = [['#home', 'Home'], ['#piano', 'Planner'], ['#cal', 'Calendario'], ['#organizza', 'Sessioni e materie insieme'], ['#esami', 'Esami e avanzamento'], ['#impostazioni', 'Impostazioni'], ['#impostazioni/studio', 'Come lavori e sessioni'], ['#impostazioni/notifiche', 'Promemoria e notifiche'], ['#impostazioni/ia', 'IA'], ['#impostazioni/cartelle', 'Cartelle del materiale'], ['#impostazioni/telefono', 'Telefono'], ['#impostazioni/aspetto', 'Aspetto e lingua'], ['#impostazioni/dati', 'Copia, ripristino ed esporta'],
  ['#dafare', 'Esami da fare'], ['#pf-modifica', 'Modifica gli esami'], ['#fatti', 'Esami fatti'], ['#pf-storico', 'Storico degli esami'], ['#studio', 'Sessione di studio'], ['#sessione', 'Sessione guidata'], ['#flash', 'Flashcard'],
  ['#orale', 'Orale simulato'], ['#deboli', 'Archivio degli errori'], ['#argomenti', 'Argomenti'], ['#padronanza', 'Padronanza per argomento'], ['#prepara', 'Prepara le sessioni'], ['#libero', 'Studio libero'],
  ['#reel', 'Video'], ['#profilo', 'Profilo'], ['#galleria', 'Galleria'], ['#pf-attivita', 'Attività'], ['#pf-sessioni', 'Sessioni guidate'], ['#corso', 'Materiale del corso'], ['#esplora', 'Esplora'],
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
function mostra() {
  const q = $('cercaQ').value, R = cerca(q), N = R.slice(0, 60);
  $('cercaN').textContent = norm(q).trim().length < 2 ? '' : R.length ? (R.length === 1 ? '1 risultato' : R.length + ' risultati') : 'Nessun risultato.';
  $('cercaR').innerHTML = N.map(r => `<li>${r.nota ? `<button type="button" class="lnk" data-cnota="${H(r.nota)}">` : `<a href="${H(r.href)}">`}<small class="mut">${H(r.tipo)}</small> ${H(r.t.slice(0, 160))}${r.nota ? '</button>' : '</a>'}</li>`).join('');
}
if ($('cercaQ')) {
  $('cercaQ').addEventListener('input', mostra);
  $('cercaR').addEventListener('click', e => { const b = e.target.closest('[data-cnota]'); if (!b) return; const x = PI.st.lettura.note[b.dataset.cnota]; if (x && window.LEGGI) window.LEGGI.apri(x.path, x.pag); });
}
LAB.show_cerca = () => { const i = $('cercaQ'); if (i) { i.focus(); mostra(); } };
// Ctrl+K (⌘K sul Mac): Cerca da ogni pagina
document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); location.hash = 'cerca'; const i = $('cercaQ'); if (i) setTimeout(() => i.focus(), 0); } });

/* ---------- la prima volta: «Ho capito» ---------- */
// i concorsi sono nati con il menu nuovo: l'avviso sul menu di prima non serve (e nominerebbe «Esami»)
if (!get('memoria.menuNuovo') && TERZA.k !== 'concorsi') {
  const b = document.createElement('div'); b.id = 'menuNuovo'; b.className = 'nsob-ban'; b.setAttribute('role', 'status');
  b.innerHTML = '<span>Il menu ora è a sinistra (in basso sul telefono): <b>Home, Piano, Esami, Studia, Esplora</b>, più Cerca, Profilo e Impostazioni. Gli indirizzi di prima funzionano ancora.</span><button type="button" class="btn">Ho capito</button>';
  b.querySelector('button').onclick = () => { set('memoria.menuNuovo', '1'); b.remove(); };
  document.body.prepend(b);
}
// aperta già su Esplora o Cerca (indirizzo scritto o ricaricata): il contenuto si prepara subito
if (vistaCorrente() === 'esplora') LAB.show_esplora(); else if (vistaCorrente() === 'cerca') LAB.show_cerca();
function voci() { return [...nav.querySelectorAll('[data-rk]')].map(a => a.dataset.rk); }
window.STRUTTURA = { cerca, disegna, voci };
})();
