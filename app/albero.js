/* L'albero del menu laterale (docs/STRUTTURA.md, «Il menu»): tutte le pagine dell'app, aperte e chiuse come cartelle.
   - ALBERO.radici() dice che cosa c'è: { id, t, href?, ico?, nota?, figli?, tipo?, k? }. I nomi scritti da chi usa l'app hanno «mio».
     Una pagina nuova aggiunge qui la sua riga: da qui la prendono anche i comandi rapidi.
   - Si disegnano solo le righe aperte, in un elenco piatto con i ruoli ARIA dell'albero: veloce anche con tanti esami.
   - Rami aperti, misura e scorrimento restano su questo dispositivo; fissati e recenti nel piano (web/menustato.js).
   Il contenitore (bordo, icone, telefono) è di web/struttura.js. */
(() => {
const LAB = window.LAB, PI = window.PIANO, LV = window.LAVORI, MS = window.MENUSTATO;
if (!LAB || !PI || !LV || !MS) return;
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
const NSP = window.NS_PROFILE || {}, off = v => LAB.viewOff(v), TERZA = window.MODALITA.di(LAB.mode).terza;
const LS = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* senza memoria: vale per ora */ } } };
const KA = 'memoria.menuRami', KS = 'memoria.menuScorri';
const menu = () => (PI.st.menu = MS.pulisci(PI.st.menu));
const oggi = () => PI.today();

/* ---------- che cosa c'è ---------- */
const semplici = L => L.map(([id, t, href, o]) => Object.assign({ id, t, href }, o));
const corta = d => d.slice(8, 10) + '/' + d.slice(5, 7);
const parti = (k, L) => conChat(k, conProgetti(k, conLavori(k, conCartella(k, L.map(([s, t]) => ({ id: 'v:' + k + '/' + s, t, href: (LV.tipoDi(k) === 'esame' ? window.ESAME.href : LV.href)(k, s) }))))));
// le conversazioni con l'IA di questo esame o lavoro (web/chatui.js)
function conChat(k, L) { const x = L.find(z => z.id === 'v:' + k + '/conversazioni'); if (x && window.CHATUI) x.figli = () => window.CHATUI.nodi(k); return L; }
// «I miei lavori» (web/mieiui.js), accanto a Materiale
function conProgetti(k, L) { const x = L.find(z => z.id === 'v:' + k + '/progetti'), P = window.PROGETTI; if (x && P) x.figli = () => P.diEsame(PI.st.lavori, k).map(v => lavNodo(v)).concat({ id: 'nuovo:progetto:' + k, t: 'Aggiungi un progetto', nuovo: 'progetto', ex: k }); return L; }
function conLavori(k, L) { const x = L.find(z => z.id === 'v:' + k + '/miei'); if (x && window.MIEIUI) { Object.assign(x, { figli: () => window.MIEIUI.nodi(k), pigro: 1 }); const m = L.findIndex(z => z.id === 'v:' + k + '/materiale'); if (m >= 0) { L.splice(L.indexOf(x), 1); L.splice(m + 1, 0, x); } } return L; }
// il ramo Materiale con la cartella vera (web/cartelle.js); chi non ha una scheda Materiale riceve solo il ramo, prima dei Dati
const CC = () => (window.CARTELLE && window.CARTELLE.attive() ? window.CARTELLE : null);
function conCartella(k, L) {
  if (!CC()) return L; const f = { figli: () => CC().nodi(k), pigro: 1 }, i = L.findIndex(x => x.id === 'v:' + k + '/materiale');
  if (i >= 0) { Object.assign(L[i], f); return L; }
  const d = L.findIndex(x => x.id === 'v:' + k + '/dati'); L.splice(d < 0 ? L.length : d, 0, Object.assign({ id: 'v:' + k + '/materiale', t: 'Materiale' }, f)); return L;
}
// le parti di un modulo: solo quelle che hanno dentro qualcosa
function partiModulo(k, i) {
  const id = k + '-' + i, h = s => '#esame/' + encodeURIComponent(k) + '/' + s + '/' + (i + 1), m = ((NSP.esami[k] || {}).moduli || [])[i] || {}, L = [];
  const p = (s, t) => L.push({ id: `v:${k}/m${i}/${s}`, t, href: h(s) });
  if (((NSP.esami[k] || {}).u || []).length && PI.E[id] && PI.E[id].u.length) p('argomenti', 'Argomenti');
  if (m.cartella) { p('materiale', 'Materiale'); if (CC()) Object.assign(L[L.length - 1], { figli: () => CC().nodi(k, i), pigro: 1 }); }
  if (Object.values(PI.st.weak || {}).some(w => w && w.ex === id)) p('errori', 'Errori e dubbi');
  if ((PI.st.tentativi || []).some(t => t.id === id)) p('tentativi', 'Tentativi');
  p('dati', 'Dati'); return L;
}
const dataDi = k => (window.ESAME.idsDi(k).map(id => PI.dateOf(id)).filter(d => d && d >= oggi()).sort()[0]) || '';
function nomi(L) {   // stesso nome: si distinguono con l'anno
  const n = {}; for (const v of L) { const c = v.x.n.trim().toLowerCase(); n[c] = (n[c] || 0) + 1; }
  return v => v.x.n + (n[v.x.n.trim().toLowerCase()] > 1 && +v.x.anno ? ' (' + T(v.x.anno + '° anno') + ')' : '');
}
function esameNodo(v, nome) {
  const sup = v.forma === 'sup', M = v.x.moduli || [], voto = sup && window.MODULI.votoStd(v.x.voto), d = sup ? '' : dataDi(v.k);
  const n = { id: 'v:' + v.k, k: v.k, tipo: sup ? 'sup' : 'esame', mio: 1, t: nome(v), href: window.ESAME.href(v.k), colore: v.x.c || '',
    nota: sup ? (menu().voti ? (voto === '30L' ? '30L' : voto || '') : '') : d ? corta(d) : T('senza data'),
    notaL: sup ? (menu().voti && voto ? T('voto') + ' ' + (voto === '30L' ? T('30 e lode') : voto) : '') : d ? T('appello') + ' ' + d.split('-').reverse().join('/') : T('senza data') };
  n.figli = () => parti(v.k, window.ESAME.schede(v.k)).concat(sup || M.length < 2 ? [] : M.map((m, i) => ({ id: `v:${v.k}/m${i}`, t: m.n, mio: 1, href: '#esame/' + encodeURIComponent(v.k) + '/dati/' + (i + 1), figli: () => partiModulo(v.k, i) })));
  return n;
}
const attNodo = v => {
  const l = v.x.lavoro && PI.lavori.di(v.x.lavoro) && LV.tipoDi(v.x.lavoro) === v.tipo ? v.x.lavoro : '';
  return { id: 'v:' + v.k, k: v.k, tipo: 'att', mio: 1, t: v.x.n, href: window.DATI.indirizzo(v.k), nota: v.x.anno ? v.x.anno + '°' : '', notaL: v.x.anno ? T(v.x.anno + '° anno') : '', figli: l ? () => parti(l, window.ESAME.schede(l)) : CC() ? () => conCartella(v.k, []) : null };
};
// concluso: lo stato scritto, oppure un percorso con tutte le tappe fatte
const finito = v => v.stato === 'concluso' || (v.tipo === 'percorso' && v.stato !== 'attivo' && ((v.dati || {}).tappe || []).length > 0 && v.dati.tappe.every(t => t.fatto));
const lavNodo = v => ({ id: 'v:' + v.id, k: v.id, tipo: 'lavoro', mio: 1, t: v.n, href: LV.href(v.id), colore: v.c, nota: v.data && v.data >= oggi() && !finito(v) ? corta(v.data) : '', notaL: v.data ? v.data.split('-').reverse().join('/') : '', figli: () => parti(v.id, window.ESAME.schede(v.id)) });
const oreNodo = () => ({ id: 'ore', t: 'Ore e turni', href: '#tirocinio' });
const gruppo = (id, t, L, o) => Object.assign({ id, t, gruppo: 1, n: L.length, figli: () => L.concat((o && o.dopo) || []) }, o);
function esami() {
  const V = window.DATI ? window.DATI.voci() : [], fare = V.filter(v => v.forma === 'esame'), fatti = V.filter(v => v.forma === 'sup'), att = V.filter(v => v.forma === 'att');
  const nome = nomi(fare.concat(fatti)), d = new Map(fare.map(v => [v.k, dataDi(v.k) || '9999']));
  fare.sort((a, b) => (d.get(a.k) < d.get(b.k) ? -1 : d.get(a.k) > d.get(b.k) ? 1 : 0));
  fatti.sort((a, b) => String(b.x.d || '').localeCompare(String(a.x.d || '')));
  const legate = new Set(att.map(a => a.x.lavoro).filter(Boolean)), tesi = PI.lavori.tutti('tesi').filter(v => !legate.has(v.id)), prog = progSoli().filter(v => !legate.has(v.id));
  return [gruppo('esami/fare', 'Da fare', fare.map(v => esameNodo(v, nome)), { href: '#dafare', dopo: [{ id: 'nuovo:esame', t: 'Aggiungi un esame', nuovo: 'esame' }] }),
    gruppo('esami/fatti', 'Completati', fatti.map(v => esameNodo(v, nome)), { href: '#fatti' }),
    gruppo('esami/prog', 'Progetti', prog.map(lavNodo), { dopo: [{ id: 'nuovo:progetto', t: 'Aggiungi un progetto', nuovo: 'progetto' }] }),
    gruppo('esami/tir', 'Tirocinio e tesi', att.map(attNodo).concat(tesi.map(lavNodo)), { dopo: [oreNodo(), { id: 'nuovo:tirocinio', t: 'Aggiungi un tirocinio', nuovo: 'tirocinio' }] })];
}
// i progetti che non stanno dentro un esame (quelli con un esame che non c'è più tornano qui), i conclusi in fondo
const progSoli = () => { const ex = new Set((window.DATI ? window.DATI.voci() : []).filter(v => v.forma !== 'att').map(v => v.k)); return PI.lavori.tutti('progetto').filter(v => !(v.dati && v.dati.parti && ex.has(v.dati.ex))).sort((a, b) => finito(a) - finito(b) || (b.mod || 0) - (a.mod || 0)); };
const GRUPPI = { progetto: ['Attivi', 'Conclusi', 'Aggiungi un progetto'], percorso: ['In corso', 'Finiti', 'Aggiungi un percorso'], concorso: ['In preparazione', 'Conclusi', 'Aggiungi un concorso'] };
function lavori(tipo) {
  const L = PI.lavori.tutti(tipo).sort((a, b) => (b.mod || 0) - (a.mod || 0)), G = GRUPPI[tipo] || GRUPPI.progetto;
  const o = [gruppo('lav/ora', G[0], L.filter(v => !finito(v)).map(lavNodo), { href: TERZA.href, dopo: [{ id: 'nuovo:' + tipo, t: G[2], nuovo: tipo }] }), gruppo('lav/fini', G[1], L.filter(finito).map(lavNodo))];
  const altri = [...(LAB.mode === 'phd' || LAB.mode === 'concorsi' ? (LAB.attivita ? LAB.attivita() : []).map(a => attNodo({ k: a.id, x: a, tipo: 'tirocinio' })) : [])].filter(() => !off('tirocinio'));
  if (tipo !== 'progetto') o.push(gruppo('lav/prog', 'Progetti', progSoli().map(lavNodo), { dopo: [{ id: 'nuovo:progetto', t: 'Aggiungi un progetto', nuovo: 'progetto' }] }));
  if (altri.length) o.push(gruppo('lav/ore', 'Formazione e ore', altri, { dopo: [oreNodo()] }));
  return o;
}
const vista = id => { const v = document.getElementById(id); return !!v && !v.dataset.modoff; };
/* Studia in tre gruppi: un elenco solo, per l'albero e per la pagina (#stGruppi). Ogni riga tiene il codice e l'indirizzo di sempre:
   fissati, recenti e collegamenti di prima continuano ad aprirsi. */
const STUDIA = [
  ['ripassa', 'Ripassa', [['sessione', 'Sessione guidata'], ['flash', 'Flashcard'], ['orale', 'Orale simulato'], ['deboli', 'Errori e dubbi'], ['padronanza', 'Padronanza'], ['libero', 'Studio libero'], ['reel', 'Video']]],
  ['crea', 'Crea', [['schemi', 'Schemi'], ['tabelle', 'Tabelle'], ['mano', 'Appunti a mano'], ['aula', 'Sono a lezione'], ['parole', 'Le mie parole'], ['spiega', 'Spiegalo a qualcuno'], ['foglietti', 'Foglietti'], ['conversazioni', 'Conversazioni']]],
  ['organizza', 'Organizza', [['argomenti', 'Argomenti'], ['prepara', 'Prepara le sessioni'], ['corso', 'Materiale del corso'], ['metodo', 'Come si studia']]]
];
const studia = () => STUDIA.map(([k, t, L]) => ({ k, t, figli: semplici(L.filter(([h]) => (LAB.VIEWS[h] ? !off(h) : vista(h))).map(([h, n]) => ['studia/' + h, window.MODALITA.parola(LAB.mode, n), '#' + h])) })).filter(g => g.figli.length);
function pagStudia() {
  const n = document.getElementById('stGruppi'); if (!n) return;
  const h = studia().map(g => `<div><h2 class="stgt" id="stg-${g.k}">${H(T(g.t))}</h2><ul aria-labelledby="stg-${g.k}">${g.figli.map(f => `<li><a href="${f.href}">${H(T(f.t))}</a></li>`).join('')}</ul></div>`).join('');
  if (n.dataset.h !== h) { n.dataset.h = h; n.innerHTML = h; }
}
const FIGLI = {
  home: () => semplici([['home/mappa', 'Mappa del percorso', '#home/mappa'], ['home/oggi', 'Oggi e questa settimana', '#home/oggi'], ['home/memoria', 'Riaccendi la memoria', '#home/memoria'], ['home/novita', 'Curiosità e novità', '#home/novita']]).filter(x => { const e = LAB.HOMESEZ && document.getElementById(LAB.HOMESEZ[x.id.slice(5)]); return e && !e.hidden && !(e.closest('.band') || e).hidden; }),
  piano: () => semplici([['piano/cal', 'Calendario', '#cal'], ['piano/organizza', 'Sessioni e materie insieme', '#organizza'], ['piano/esami', 'Date e argomenti', '#esami'], ['piano/promemoria', 'Promemoria', '#impostazioni/notifiche']]).filter(x => x.id !== 'piano/esami' || vista('esami')),
  terza: () => (TERZA.k === 'esami' ? esami() : lavori(TERZA.tipo)),
  studia: () => studia().map(g => ({ id: 'studia/' + g.k, t: g.t, gruppo: 1, figli: () => g.figli })),
  esplora: () => (window.STRUTTURA ? window.STRUTTURA.esplora() : []).map(([v, t]) => ({ id: 'esplora/' + v, t, href: '#' + v })),
  profilo: () => semplici([['profilo/riepilogo', 'Riepilogo', '#profilo'], ['profilo/attivita', 'Attività', '#profilo/attivita'], ['profilo/storico', 'Storico', '#profilo/storico'], ['profilo/galleria', 'Tutti i miei lavori', '#profilo/galleria']]),
  imp: () => [{ id: 'imp/guida', t: 'Guida', href: '#guida' }].concat([...document.querySelectorAll('#v-impostazioni .impsez[data-sez]')].filter(s => !s.dataset.modoff).map(s => ({ id: 'imp/' + s.dataset.sez, t: (s.querySelector('h2') || s).textContent.trim(), href: '#impostazioni/' + s.dataset.sez })))
};
// «viste»: solo quello che il menu mostra (chi comincia ha il menu breve); senza, tutte le pagine: ricerca, comandi, «dove sono»
function radici(viste) {
  const S = window.STRUTTURA, V = S ? (viste ? S.voceL() : S.tutteL()) : [];
  return V.map(x => Object.assign({ id: x.k, t: x.t, href: x.href, ico: x.k, radice: 1, giu: x.giu, nota: x.k === 'cerca' && window.COMANDI && innerWidth > 700 ? window.COMANDI.tasto : '' }, { figli: x.sola ? null : FIGLI[x.k === TERZA.k ? 'terza' : x.k] || null })).concat(viste && S && S.breve() ? [{ id: 'tutto', t: 'Mostra tutto', azione: 1, fai: () => S.mostraTutto(true) }] : []);
}
const pagina = k => tutti().find(n => n.id === k) || null;
// una voce per codice, per fissati e recenti; null se non c'è più
function perCodice(id) {
  if (!id.startsWith('v:')) return tutti().find(x => x.id === id) || null;
  const k = id.slice(2), v = window.DATI && window.DATI.voce(k); if (v) return v.forma === 'att' ? attNodo(v) : esameNodo(v, z => z.x.n);
  const l = PI.lavori.di(k); return l ? lavNodo(l) : null;
}
// tutto l'albero in fila (per i comandi rapidi e per chi cerca una pagina)
function tutti(profondo) { const o = []; const giro = (L, su) => { for (const n of L) { o.push(Object.assign({ su }, n)); if (n.figli && !n.pigro && (profondo || !/^v:/.test(n.id))) giro(n.figli(), n); } }; giro(radici(), null); return o; }

/* ---------- dove sono ---------- */
function corrente() {
  let h = ''; try { h = decodeURIComponent(location.hash.slice(1)); } catch (e) { h = location.hash.slice(1); }
  const p = h.split('/'), v = (document.querySelector('.view:not([hidden])') || { id: 'v-home' }).id.slice(2);
  if (['esame', 'progetto', 'percorso', 'tesi', 'concorso'].includes(p[0]) && window.PAGINA_LAVORO && v === 'esame') {
    let k = window.PAGINA_LAVORO.corrente(); const s = window.ESAME.scheda(), a = (NSP.attivita || []).find(x => x.lavoro === k), i = window.ESAME.modulo();
    const l = !a && PI.lavori.di(k), ex = l && l.dati && l.dati.parti && l.dati.ex;   // un progetto dentro un esame: i rami da aprire per arrivarci
    return { voce: 'v:' + (a ? a.id : k), qui: a ? 'v:' + k + '/' + s : i ? `v:${k}/m${i - 1}/${s}` : 'v:' + k + '/' + s, su: ex ? ['v:' + ex, 'v:' + ex + '/progetti'] : [] };
  }
  if (p[0] === 'tirocinio' && !p[1]) return { qui: 'ore' };
  if (p[0] === 'tirocinio') return { voce: 'v:' + p[1], qui: 'v:' + p[1] };
  const diretto = { dafare: 'esami/fare', fatti: 'esami/fatti', cal: 'piano/cal', organizza: 'piano/organizza', esami: 'piano/esami' }[h]; if (diretto) return { qui: diretto };
  if (v === 'studio') return { qui: h === 'studio' ? 'studia' : 'studia/' + h };
  if (v === 'reel' || v === 'corso') return { qui: 'studia/' + v };
  if (v === 'profilo') return { qui: p[1] ? 'profilo/' + p[1] : 'profilo/riepilogo' };
  if (v === 'impostazioni') return { qui: p[1] ? 'imp/' + p[1] : 'imp' };
  if (v === 'lavori') return { qui: TERZA.k };
  if (v === 'home' && p[0] === 'home' && p[1]) return { qui: 'home/' + p[1] };
  if (['home', 'piano', 'cerca', 'esplora'].includes(v)) return { qui: v };
  if (v === 'schemi' || v === 'tabelle' || v === 'mano' || v === 'aula' || v === 'conversazioni') return { qui: 'studia/' + v };
  if (v === 'guida') return { qui: 'imp/guida' };
  return { qui: 'esplora/' + v };
}

/* le righe da sopra fino a dove sei: «Esami › Da fare › Anatomia › Materiale». Le mostra ogni pagina che ha un [data-dove]:
   è l'unico «dove sono» dell'app, uguale con l'albero aperto, ridotto e sul telefono. Il nome sotto è già il titolo: nella prima
   parte (Panoramica, Riepilogo) ci si ferma prima. */
function percorso() {
  const c = corrente(); let via = null;
  const giro = (L, su) => { for (const n of L) { if (via) return; const p = su.concat(n); if (n.id === c.qui || (n.id === c.voce && (c.qui === c.voce || !n.figli))) { via = p; return; } if (n.figli && (!/^v:/.test(n.id) || n.id === c.voce || (c.su || []).includes(n.id) || c.qui.startsWith(n.id + '/'))) { giro(n.figli(), p); if (!via && n.id === c.voce) via = p; } } };
  giro(radici(), []); return via || radici().filter(x => x.id === TERZA.k);
}
function dove() {
  for (const b of document.querySelectorAll('.view:not([hidden]) [data-dove]')) {
    let L = percorso(); const prima = L[L.length - 1] || {};
    if (/\/(panoramica|riepilogo)$/.test(prima.id)) L = L.slice(0, prima.id === 'profilo/riepilogo' ? 0 : -1);
    if (L.length && L[L.length - 1].id === corrente().voce) L = L.slice(0, -1);
    const h = L.map((n, i) => { const t = H(n.mio ? n.t : T(n.t)); return i === L.length - 1 && n.id === corrente().qui ? `<span aria-current="page">${t}</span>` : n.href ? `<a href="${H(n.href)}">${t}</a>` : `<span>${t}</span>`; }).join('<i aria-hidden="true">›</i>');
    b.setAttribute('aria-label', T('Dove sei')); b.hidden = !h; if (b.innerHTML !== h) b.innerHTML = h;
  }
}

/* ---------- disegno ---------- */
let aperti = new Set(), auto = new Set(), chiusi = new Set(), box = null, fuoco = '', righe = [], scrivi = null, ultimo = '';
try { aperti = new Set(JSON.parse(LS.get(KA) || '[]').filter(x => typeof x === 'string').slice(0, 400)); } catch (e) { /* si riparte */ }
const salvaRami = () => LS.set(KA, JSON.stringify([...aperti].slice(-400)));
const eAperto = n => !!n.figli && (n.fisso ? !chiusi.has(n.id) && !aperti.has('chiuso:' + n.id) : aperti.has(n.id) || (auto.has(n.id) && !chiusi.has(n.id)));
function capi() {
  const m = menu(), o = [], rif = L => L.map(perCodice).filter(Boolean).map(n => Object.assign({}, n, { figli: null, rif: 1 }));
  const F = m.conFissati ? rif(MS.fissati(m)) : [], R = m.conRecenti ? rif(m.recenti.map(r => r[0])) : [];
  if (F.length) o.push({ id: 'capo:fissati', t: 'Fissati', capo: 'conFissati', fisso: 1, figli: () => F.map(n => Object.assign(n, { id: 'f:' + n.id })) });
  if (R.length) o.push({ id: 'capo:recenti', t: 'Recenti', capo: 'conRecenti', fisso: 1, figli: () => R.map(n => Object.assign(n, { id: 'r:' + n.id })) });
  return o;
}
function elenca(R) {
  const o = [], giro = (L, liv, su) => L.forEach((n, i) => { const a = eAperto(n); o.push(Object.assign({ liv, su, pos: i + 1, tot: L.length, aperto: a }, n)); if (a) giro(n.figli(), liv + 1, n.id); });
  giro(R, 1, ''); return o;
}
const FRECCIA = '<svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 3 5 5-5 5"/></svg>';
function rigaHtml(n, qui) {
  const st = `style="--l:${n.liv - 1}${n.colore ? `;--cx:${H(n.colore)}` : ''}"`, aria = `role="treeitem" aria-level="${n.liv}" aria-posinset="${n.pos}" aria-setsize="${n.tot}"${n.figli ? ` aria-expanded="${n.aperto}"` : ''} data-id="${H(n.id)}"${n.lav || (n.fs && !n.dir) ? ' draggable="true"' : ''} tabindex="${n.id === fuoco ? 0 : -1}"`;
  if (scrivi && scrivi.id === n.id) return `<form class="ar ascr" ${st} data-ascr="${H(n.id)}"><input maxlength="120" value="${H(scrivi.t)}" aria-label="${H(T(n.nuovo ? n.t : 'Nome'))}" placeholder="${H(T(n.nuovo ? 'Scrivi il nome e premi Invio' : 'Nome'))}"></form>`;
  const t = n.mio ? n.t : T(n.t), nota = n.gruppo ? (n.n == null ? '' : String(n.n)) : n.nota || '', lab = t + (n.gruppo ? (n.n == null ? '' : ', ' + n.n) : n.notaL ? ', ' + n.notaL : '');
  const dentro = `<span class="af${n.figli ? '' : ' no'}${n.aperto ? ' su' : ''}" data-af="1" aria-hidden="true">${n.figli ? FRECCIA : ''}</span>${n.ico && window.STRUTTURA ? window.STRUTTURA.icona(n.ico) : ''}${n.colore ? '<i class="apu" aria-hidden="true"></i>' : ''}<span class="rt"${n.mio ? ' translate="no"' : ''}>${n.nuovo ? '+ ' : ''}${H(t)}</span>${nota ? `<small aria-hidden="true">${H(nota)}</small>` : ''}${n.k || n.capo || n.fs ? '<span class="amz" data-amz="1" aria-hidden="true">⋯</span>' : ''}`;
  const cls = `ar${n.radice ? ' rv' : ''}${n.gruppo ? ' agr' : ''}${n.capo ? ' acapo' : ''}${n.nuovo || n.azione ? ' anu' : ''}${n.fs ? ' afs' : ''}${n.muto ? ' amu' : ''}`, c = n.id === qui ? ' aria-current="page"' : '';
  return n.href ? `<a class="${cls}" href="${H(n.href)}" ${aria}${c} ${st}${n.radice ? ` data-rk="${H(n.id)}"` : ''} aria-label="${H(lab)}" title="${H(t)}">${dentro}</a>` : `<div class="${cls}" ${aria}${c} ${st} aria-label="${H(lab)}" title="${H(n.fs || t)}">${dentro}</div>`;
}
// il ramo di dove sei si apre da solo; se la riga non si vede (ramo chiuso a mano) si accende il più vicino sopra
function apriQui() {
  const c = corrente(), firma = c.qui + '|' + (c.voce || ''); auto = new Set(); const trova = (L, via) => { for (const n of L) { if (n.id === c.qui || (c.voce && n.id === c.voce && c.qui === c.voce)) { via.forEach(x => auto.add(x)); if (n.gruppo) auto.add(n.id); return true; } if (n.figli && (!/^v:/.test(n.id) || n.id === c.voce || (c.su || []).includes(n.id) || (c.qui.startsWith(n.id + '/')))) { if (trova(n.figli(), via.concat(n.id))) return true; } } return false; };
  trova(radici(), []); if (firma !== ultimo) { ultimo = firma; chiusi = new Set(); }
  if (c.voce) auto.add(c.voce); return c;
}
function disegna() {
  if (!box) return;
  const c = apriQui(), f = document.activeElement && box.contains(document.activeElement), sc = box.scrollTop;
  righe = elenca(capi().concat(radici(1).filter(n => !n.giu)));   // Profilo e Impostazioni stanno fissi in fondo (web/struttura.js)
  const vis = new Set(righe.map(r => r.id)); let qui = c.qui;
  if (!vis.has(qui)) qui = c.voce && vis.has(c.voce) ? c.voce : (() => { let p = qui; while (p.includes('/')) { p = p.slice(0, p.lastIndexOf('/')); if (vis.has(p)) return p; } return vis.has(p) ? p : (righe.find(r => r.radice && r.id === rad(c)) || {}).id; })();
  if (!vis.has(fuoco)) fuoco = qui || (righe[0] || {}).id;
  box.innerHTML = righe.map(r => rigaHtml(r, qui)).join('');
  // la voce principale resta segnata anche quando la riga accesa è una delle sue
  const R = rad(c); if (R && R !== qui) { const a = box.querySelector(`[data-rk="${R}"]`); if (a) a.classList.add('dentro'); }
  box.scrollTop = sc;
  if (scrivi) { const i = box.querySelector('.ascr input'); if (i) { i.focus(); if (!scrivi.preso) { i.select(); scrivi.preso = 1; } } } else if (f) { const e = el(fuoco); if (e) e.focus({ preventScroll: true }); }
}
const rad = c => { const q = c.qui; if (c.voce || /^(esami|lav)\//.test(q)) return TERZA.k; return q.split('/')[0]; };
const el = id => box && [...box.children].find(x => x.dataset.id === id);
function mostraQui() { const a = box && box.querySelector('[aria-current=page]'); if (a && a.scrollIntoView) { const r = a.getBoundingClientRect(), b = box.getBoundingClientRect(); if (r.top < b.top || r.bottom > b.bottom) a.scrollIntoView({ block: 'nearest' }); } }
function apri(id, si) { const n = righe.find(r => r.id === id); if (!n || !n.figli) return; if (n.fisso) { if (si) aperti.delete('chiuso:' + id); else aperti.add('chiuso:' + id); } else if (si) { aperti.add(id); chiusi.delete(id); } else { aperti.delete(id); chiusi.add(id); } salvaRami(); disegna(); }
function vaiA(id) { fuoco = id; for (const x of box.children) if (x.dataset.id) x.tabIndex = x.dataset.id === id ? 0 : -1; const e = el(id); if (e) { e.focus({ preventScroll: true }); if (e.scrollIntoView) e.scrollIntoView({ block: 'nearest' }); } }

/* ---------- azioni ---------- */
let msgT = 0;
function dice(t, annulla) {
  const m = document.getElementById('albMsg'); if (!m) return; clearTimeout(msgT);
  m.innerHTML = `<span class="small">${H(t)}</span>${annulla ? `<button type="button" class="btn sm" data-alba="1">${H(T('Annulla'))}</button>` : ''}`; m.hidden = false; msgT = setTimeout(() => { m.hidden = true; }, 12000);
}
function salvaMenu(m) { PI.st.menu = m; PI.save(); disegna(); if (window.IMPOSTAZIONI) window.IMPOSTAZIONI.schede(); }
const mio = id => id.replace(/^[fr]:/, '');
async function azione(a, n) {
  if (n.fs) { if (a === 'rinomina') { scrivi = { id: n.id, t: n.t, fs: n.fs }; disegna(); } else CC().azione(a, n); return; }
  const k = n.k, D = window.DATI, id = mio(n.id);
  if (a === 'apri') { location.hash = n.href.slice(1); return; }
  if (a === 'spegni') { const m = menu(); m[n.capo] = false; m.mod = Date.now(); salvaMenu(m); dice(T('Si riaccende da Impostazioni, Aspetto e lingua.')); return; }
  if (a === 'fissa') { salvaMenu(MS.fissa(menu(), id, !MS.fissato(menu(), id))); return; }
  if (a === 'rinomina') { scrivi = { id: n.id, t: n.tipo === 'lavoro' ? PI.lavori.di(k).n : D.voce(k).x.n, k, lavoro: n.tipo === 'lavoro' }; disegna(); return; }
  if (a === 'cartella') { try { const v = D.voce(k); const c = v.x.cartella || ((v.x.moduli || []).find(m => m.cartella) || {}).cartella; await window.NS.api('shell/open', { path: String((NSP.cartelle || {}).radice || '').replace(/[\\/]+$/, '') + '/' + c }); } catch (e) { dice(e.message || String(e)); } return; }
  if (a === 'concluso') { PI.lavori.cambia(k, { stato: finito(PI.lavori.di(k)) ? 'attivo' : 'concluso' }); return; }
  let r = null;
  if (a === 'sup' || a === 'prep') r = await D.cambiaStato(k, a);
  else if (a.startsWith('tipo:')) { r = n.tipo === 'lavoro' ? await D.tipoLavoro(k, a.slice(5)) : await D.cambiaTipo(k, a.slice(5)); if (r && r !== k) { PI.st.menu = MS.rinomina(menu(), 'v:' + k, 'v:' + r); PI.save(); disegna(); } }
  if (r) dice(window.DATI.ultimo(), true); else if (window.DATI.ultimo() && a !== 'apri') dice(window.DATI.ultimo());
}
function vociMenu(n) {
  if (n.fs) return CC().vociMenu(n);
  if (n.capo) return [['spegni', n.capo === 'conFissati' ? 'Non mostrare i fissati' : 'Non mostrare i recenti']];
  const D = window.DATI, L = [['apri', 'Apri'], ['rinomina', 'Rinomina']], v = n.tipo === 'lavoro' ? null : D.voce(n.k), id = mio(n.id);
  if (n.tipo === 'esame') L.push(['sup', 'Segna superato']); if (n.tipo === 'sup') L.push(['prep', 'Rimetti tra gli esami da fare']);
  if (n.tipo === 'lavoro') L.push(['concluso', finito(PI.lavori.di(n.k)) ? 'Riprendi' : 'Segna come concluso']);
  const tl = n.tipo === 'lavoro' ? LV.tipoDi(n.k) : v.tipo;
  if (!off('dafare') && (v || tl === 'tesi' || tl === 'progetto')) L.push(['tipo', 'Cambia tipo', D.TIPI.filter(t => t[0] !== tl).map(t => ['tipo:' + t[0], t[1]])]);
  L.push(['fissa', MS.fissato(menu(), id) ? 'Togli dai fissati' : 'Fissa in cima']);
  if (v && window.NS && window.NS.api && (v.x.cartella || (v.x.moduli || []).some(m => m.cartella))) L.push(['cartella', 'Apri la cartella']);
  return L;
}
let pop = null;
function chiudiPop(ridai) { if (!pop) return; const p = pop; pop = null; p.el.remove(); document.removeEventListener('pointerdown', p.fuori, true); if (ridai) vaiA(p.n.id); }
function apriPop(n, x, y) {
  chiudiPop(); const m = document.createElement('div'); m.className = 'apop'; m.setAttribute('role', 'menu'); m.setAttribute('aria-label', n.mio ? n.t : T(n.t));
  const disegnaPop = (L, su) => { m.innerHTML = (su ? `<button type="button" role="menuitem" data-pop="..">‹ ${H(T('Indietro'))}</button>` : '') + L.map(([a, t, sotto]) => `<button type="button" role="menuitem" data-pop="${H(a)}"${sotto ? ' aria-haspopup="true"' : ''}>${H(T(t))}${sotto ? ' ›' : ''}</button>`).join(''); const r = m.getBoundingClientRect(); m.style.left = Math.max(6, Math.min(x, innerWidth - r.width - 6)) + 'px'; m.style.top = Math.max(6, Math.min(y, innerHeight - r.height - 6)) + 'px'; const b = m.querySelector('button'); if (b) b.focus({ preventScroll: true }); };
  const V = vociMenu(n), fuori = e => { if (!m.contains(e.target)) chiudiPop(); }; document.body.appendChild(m); pop = { el: m, n, fuori }; disegnaPop(V);
  document.addEventListener('pointerdown', fuori, true);
  m.addEventListener('click', e => { const b = e.target.closest('[data-pop]'); if (!b) return; const a = b.dataset.pop; if (a === '..') { disegnaPop(V); return; } const s = V.find(z => z[0] === a && z[2]); if (s) { disegnaPop(s[2], 1); return; } chiudiPop(true); azione(a, n); });
  m.addEventListener('keydown', e => { const B = [...m.querySelectorAll('button')], i = B.indexOf(document.activeElement), k = e.key; if (k === 'Escape' || k === 'Tab') { e.preventDefault(); e.stopPropagation(); chiudiPop(true); } else if (k === 'ArrowDown' || k === 'ArrowUp') { e.preventDefault(); B[(i + (k === 'ArrowDown' ? 1 : -1) + B.length) % B.length].focus(); } });
}
async function finisciScrivi(t) {
  const s = scrivi; scrivi = null; t = t.trim(); if (!s) return;
  if (!t || (!s.nuovo && t === s.t)) { disegna(); vaiA(s.id); return; }
  if (s.fs) { disegna(); vaiA(s.id); await CC().rinomina(s.fs, t); return; }
  try {
    if (s.nuovo) {
      if (s.nuovo === 'esame' || s.nuovo === 'tirocinio') { const k = await window.DATI.nuovo({ n: t, tipo: s.nuovo }); fuoco = 'v:' + k; location.hash = window.DATI.indirizzo(k).slice(1); dice(T('Aggiunto.'), true); }
      // nel dottorato un progetto nasce completo, altrove leggero (web/progetti.js)
      else if (s.nuovo === 'progetto' && window.PROGETTIUI && (LAB.mode !== 'phd' || s.ex)) location.hash = LV.href(window.PROGETTIUI.crea(t, s.ex, s.ex ? 'relazione' : 'altro')).slice(1);
      else { const id = PI.lavori.crea(s.nuovo, s.nuovo === 'concorso' && window.CONCORSO ? { n: t, dati: { tipo: window.CONCORSO.tipoValido('') } } : { n: t, stato: 'attivo' }); location.hash = LV.href(id).slice(1); }
    } else if (s.lavoro) PI.lavori.cambia(s.k, { n: t });
    else { await window.DATI.campi(s.k, { n: t }); dice(window.DATI.ultimo(), true); }
  } catch (e) { dice(e.message || String(e)); }
  disegna();
}
const nodoDi = e => { const r = e.target.closest && e.target.closest('[data-id]'); return r && box.contains(r) ? righe.find(x => x.id === r.dataset.id) : null; };
function monta(b) {
  box = b; if (b.dataset.alb) { disegna(); mostraQui(); return; } b.dataset.alb = 1; b.setAttribute('role', 'tree'); b.setAttribute('aria-label', T('Pagine e materie'));
  b.addEventListener('click', e => {
    const n = nodoDi(e); if (!n) return; fuoco = n.id;
    if (e.target.closest('[data-amz]')) { e.preventDefault(); e.stopPropagation(); const r = e.target.getBoundingClientRect(); apriPop(n, r.left, r.bottom); return; }
    if (n.figli && (e.target.closest('[data-af]') || !n.href)) { e.preventDefault(); apri(n.id, !n.aperto); return; }
    if (n.muto) return; if (n.fai) { e.preventDefault(); n.fai(); if (n.fs && window.STRUTTURA) window.STRUTTURA.scelta(n); return; }
    if (n.nuovo) { e.preventDefault(); scrivi = { id: n.id, t: '', nuovo: n.nuovo, ex: n.ex || '' }; disegna(); return; }
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    if (n.figli) { aperti.add(n.id); chiusi.delete(n.id); salvaRami(); if (location.hash === n.href) { e.preventDefault(); disegna(); } }
    if (window.STRUTTURA) window.STRUTTURA.scelta(n);
  });
  b.addEventListener('contextmenu', e => { const n = nodoDi(e); if (!n || !(n.k || n.capo || n.fs)) return; e.preventDefault(); fuoco = n.id; apriPop(n, e.clientX, e.clientY); });
  b.addEventListener('submit', e => { e.preventDefault(); const i = e.target.querySelector('input'); if (i) finisciScrivi(i.value); });
  b.addEventListener('focusout', e => { if (e.target.matches && e.target.matches('.ascr input')) { const i = e.target; setTimeout(() => { if (scrivi && document.activeElement !== i && !(box.querySelector('.ascr input') === document.activeElement)) { if (scrivi.nuovo && !i.value.trim()) { scrivi = null; disegna(); } else finisciScrivi(i.value); } }, 0); } });
  let cerca = '', ct = 0;
  b.addEventListener('keydown', e => {
    if (e.target.matches('input')) { if (e.key === 'Escape') { e.stopPropagation(); const s = scrivi; scrivi = null; disegna(); vaiA(s.id); } return; }
    const n = nodoDi(e); if (!n) return; const i = righe.findIndex(r => r.id === n.id), k = e.key, va = j => { if (righe[j]) vaiA(righe[j].id); };
    if (k === 'ContextMenu' || (k === 'F10' && e.shiftKey)) { if (n.k || n.capo || n.fs) { e.preventDefault(); const r = el(n.id).getBoundingClientRect(); apriPop(n, r.left + 30, r.bottom); } return; }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (k === 'ArrowDown') va(i + 1); else if (k === 'ArrowUp') va(i - 1); else if (k === 'Home') va(0); else if (k === 'End') va(righe.length - 1);
    else if (k === 'ArrowRight') { if (n.figli && !n.aperto) { apri(n.id, true); vaiA(n.id); } else if (n.aperto) va(i + 1); }
    else if (k === 'ArrowLeft') { if (n.figli && n.aperto) { apri(n.id, false); vaiA(n.id); } else if (n.su) vaiA(n.su); }
    else if (k === 'Enter' || k === ' ') { el(n.id).click(); }
    else if (k === 'F2' && (n.k || n.fs)) azione('rinomina', n);
    else if (k.length === 1 && /\S/.test(k)) { clearTimeout(ct); cerca += k.toLowerCase(); ct = setTimeout(() => { cerca = ''; }, 700); const N = righe.length, da = cerca.length > 1 ? i : i + 1; for (let j = 0; j < N; j++) { const r = righe[(da + j) % N]; if ((r.mio ? r.t : T(r.t)).toLowerCase().startsWith(cerca)) { vaiA(r.id); break; } } }
    else return;
    e.preventDefault();
  });
  let st = 0; b.addEventListener('scroll', () => { clearTimeout(st); st = setTimeout(() => LS.set(KS, String(b.scrollTop)), 200); }, { passive: true });
  disegna(); const s = +LS.get(KS) || 0; b.scrollTop = s; mostraQui();
}
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-alba]')) { document.getElementById('albMsg').hidden = true; window.DATI.annulla(); } });

// le cartelle che un ramo Materiale aperto sta mostrando
const strade = r => { const m = /^v:(.+?)(?:\/m(\d+))?\/materiale$/.exec(r.id); if (!m || !CC()) return []; const C = CC().cartelleDi(m[1]); if (m[2] == null) return C.map(c => c.dir); const v = window.DATI.voce(m[1]), x = v && (v.x.moduli || [])[+m[2]]; return x && x.cartella ? [CC().intera(x.cartella)] : []; };
/* ---------- si aggiorna da solo ---------- */
let da = 0; const presto = () => { if (da) return; da = requestAnimationFrame(() => { da = 0; if (!scrivi) disegna(); dove(); pagStudia(); }); };
let segnaT = 0, contata = '';
// menu breve: una pagina che non c'è, aperta due volte, entra da sola e senza avvisi
function conta() {
  const S = window.STRUTTURA, k = corrente().qui; if (k === contata) return; contata = k;
  if (!S || !S.breve() || !/^(studia|esplora)(\/|$)/.test(k) || S.voceL().some(x => x.k === k)) return;
  PI.st.menu = MS.apre(menu(), k); PI.save(); if (MS.aggiunte(PI.st.menu).includes(k)) S.disegna();
}
window.addEventListener('hashchange', () => setTimeout(() => {
  conta(); if (!scrivi) disegna(); mostraQui(); dove(); pagStudia();
  // recenti: esami, tirocini, progetti… su cui ti fermi almeno un momento
  clearTimeout(segnaT); const c = corrente(); if (c.voce && perCodice(c.voce)) segnaT = setTimeout(() => { if (corrente().voce !== c.voce) return; if ((menu().recenti[0] || [])[0] === c.voce) return; PI.st.menu = MS.tocca(menu(), c.voce); PI.save(); presto(); }, 1500);
}, 0));
window.addEventListener('piano-update', presto); window.addEventListener('profilo', presto);
window.ALBERO = { pagina, dice, nodo: id => righe.find(r => r.id === id) || null, aperte: () => righe.filter(r => r.aperto || /^a:|^t:/.test(r.id)).flatMap(r => (r.fs ? [r.fs] : /\/materiale$/.test(r.id) ? strade(r) : [])), radici, tutti, corrente, percorso, dove, disegna, monta, smonta: () => { box = null; scrivi = null; chiudiPop(); }, apri: id => { aperti.add(id); chiusi.delete(id); salvaRami(); disegna(); }, menu, imposta: o => { salvaMenu(MS.pulisci(Object.assign(menu(), o, { mod: Date.now() }))); }, perCodice, finito, scriviNuovo: t => { const n = 'nuovo:' + t, g = TERZA.k === 'esami' ? (t === 'tirocinio' ? 'esami/tir' : 'esami/fare') : 'lav/ora'; aperti.add(TERZA.k); aperti.add(g); scrivi = { id: n, t: '', nuovo: t }; disegna(); }, righe: () => righe };
if (!menu().breve && !(window.NS_INFO && window.NS_INFO.isExample)) { PI.st.menu = Object.assign(menu(), { breve: { v: 0, mod: 2 } }); PI.save(); }   // chi usava già Memoria vede tutto come prima
if (window.STRUTTURA) window.STRUTTURA.disegna();
dove(); pagStudia(); window.addEventListener('load', presto);   // alcune sezioni di Studia nascono a pagina pronta
})();
