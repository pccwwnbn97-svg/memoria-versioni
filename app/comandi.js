/* Comandi rapidi (docs/STRUTTURA.md, «I comandi rapidi»): Cmd+K o Ctrl+K da ogni pagina, e la stessa cosa nella pagina Cerca.
   Un campo solo: prima i comandi e le pagine, poi i risultati della ricerca (STRUTTURA.cerca). Tutto sul dispositivo, senza IA.
   Una funzione nuova registra i suoi comandi e l'elenco si allunga da solo:
     COMANDI.registra({ id, t, altri, tasti, quando, fai, chiede, cancella })
       t: il testo in italiano (si traduce con il dizionario); altri: altre parole con cui trovarlo, separate da |
       tasti: la scorciatoia da mostrare accanto; quando(): se c'è adesso; chiede: una domanda, la risposta arriva a fai(risposta)
       cancella: chiede conferma prima di fai(); cauto: la conferma la chiede già fai(). Tutti e due stanno sotto gli altri comandi
     COMANDI.registra(() => [ … ]) per comandi che dipendono dai tuoi esami. nome: un nome scritto da te, dopo i due punti.
   Le pagine arrivano dall'albero del menu (web/albero.js). Niente di privato (lettere, Rifugio, diario) si registra qui. */
(function (root) {
'use strict';
const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
// articoli e preposizioni delle sei lingue: non contano
const VUOTE = new Set('il lo la i gli le un uno una di a da in con su per del della dei al alla l d the an of to in on for my der die das den dem ein eine zu zum zur im mein el los las de o os as um uma do da du des les une au aux et y e ed and und mio mia mi me vai go'.split(' '));
// una lettera scambiata, in più, in meno o al posto di un'altra (due nelle parole lunghe)
function dist(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let p2 = [], p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const r = [i]; let m = i;
    for (let j = 1; j <= b.length; j++) {
      r[j] = Math.min(p[j] + 1, r[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) r[j] = Math.min(r[j], p2[j - 2] + 1);
      m = Math.min(m, r[j]);
    }
    if (m > max) return max + 1; p2 = p; p = r;
  }
  return p[b.length];
}
// una parola cercata contro quelle di un comando: intera 6, inizio 5, dentro 3, con un errore di battitura 2; 0 se non c'è
function parola(q, W) {
  let v = 0;
  for (const w of W) {
    if (w === q) return 6;
    if (w.startsWith(q)) v = Math.max(v, 5);
    else if (q.length >= 3 && w.includes(q)) v = Math.max(v, 3);
    else if (v < 2 && q.length >= 4) { const max = q.length >= 8 ? 2 : 1; if (dist(q, w, max) <= max || (w.length > q.length && dist(q, w.slice(0, q.length), max) <= max)) v = 2; }
  }
  return v;
}
// tutte le parole cercate devono esserci; vince chi ha meno parole in più e chi comincia uguale
function punti(q, testi) {
  const n = norm(q); if (!n) return 0;
  let Q = n.split(' '); const piene = Q.filter(x => !VUOTE.has(x)); if (piene.length) Q = piene;
  let meglio = 0;
  for (const t of testi) {
    const nt = norm(t); if (!nt) continue; const W = nt.split(' '); let s = 0, ok = true;
    for (const x of Q) { const v = parola(x, W); if (!v) { ok = false; break; } s += v; }
    if (ok) meglio = Math.max(meglio, s / Q.length + (nt.startsWith(n) ? 2 : 0) + Q.length / W.length);
  }
  return meglio;
}
const pure = { norm, dist, punti };
if (typeof module === 'object' && module.exports) { module.exports = pure; return; }

const PI = root.PIANO, LAB = root.LAB, ST = root.STRUTTURA; if (!PI || !LAB || !ST) return;
const $ = i => document.getElementById(i);
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const T = t => (root.I18N && root.I18N.t ? root.I18N.t(t) : t);
const mac = /Mac|iPhone|iPad/.test(navigator.platform || ''), K = mac ? '⌘' : 'Ctrl+', TASTO = K + 'K';
const FONTI = [];
const registra = x => { FONTI.push(typeof x === 'function' ? x : () => [x]); };
function tutti() { const o = []; for (const f of FONTI) { try { for (const c of f() || []) if (c && c.t && (!c.quando || c.quando())) o.push(c); } catch (e) { /* un gruppo rotto non ferma gli altri */ } } return o; }
const testo = c => T(c.t) + (c.nome ? ': ' + c.nome : '');
const parole = c => { const A = String(c.altri || '').split('|').filter(Boolean), n = c.nome ? ' ' + c.nome : ''; return [T(c.t) + n, c.t + n].concat(A.map(a => a + n), A.map(a => T(a) + n)); };

function pagine(q) {
  const o = [], A = root.ALBERO; if (!A) return o;
  const vai = (t, h, p, mio) => o.push({ t, href: h, p, mio });
  for (const n of A.tutti()) {
    if (!n.href || n.nuovo || n.capo || n.gruppo) continue;
    const t = n.mio ? n.t : T(n.t), su = n.su && !n.su.radice && !n.mio ? ' ' + T(n.su.t) : '', p = punti(q, [t, T('Apri') + ' ' + t, 'Apri ' + t, n.t + su]);
    if (p) vai(t, n.href, p, n.mio);
    // le parti di un esame o di un progetto: «neuropatologia argomenti»
    if (n.mio && n.figli && norm(q).includes(' ') && norm(q).split(' ').some(x => !VUOTE.has(x) && parola(x, norm(t).split(' ')))) for (const f of n.figli()) if (f.href) { const pf = punti(q, [t + ' ' + (f.mio ? f.t : T(f.t)), t + ' ' + f.t]); if (pf) vai(t + ' › ' + (f.mio ? f.t : T(f.t)), f.href, pf - .5, 1); }
  }
  for (const r of ST.cerca(q)) if (r.tipo === 'Pagina') vai(T(r.t), r.href, 3);
  const visti = new Set(); return o.sort((a, b) => b.p - a.p).filter(x => !visti.has(x.href) && visti.add(x.href));
}
// { comandi, pagine, risultati } per quello che c'è scritto
function trova(q) {
  const n = norm(q); if (!n) return { comandi: tutti().filter(c => c.primo).slice(0, 9).map(c => ({ c })), pagine: [], risultati: [] };
  if (n.length < 2) return { comandi: [], pagine: [], risultati: [] };
  const C = tutti().map(c => ({ c, p: punti(q, parole(c)) })).filter(x => x.p).map(x => (x.c.cauto || x.c.cancella ? { c: x.c, p: Math.max(.1, x.p - 4) } : x)).sort((a, b) => b.p - a.p);
  // «nuovo esame Fisica»: il nome è già scritto
  for (const c of tutti()) if (c.chiede) for (const i of [T(c.t), c.t].concat(String(c.altri || '').split('|')).filter(Boolean).map(norm)) if (n.startsWith(i + ' ')) { const parti = q.trim().split(/\s+/), nome = parti.slice(i.split(' ').length).join(' '); if (nome) { C.unshift({ c: Object.assign({}, c, { nome, risposta: nome, chiede: '' }), p: 99 }); break; } }
  const fam = {}, comandi = C.filter(x => { const f = x.c.id.split(':')[0]; fam[f] = (fam[f] || 0) + 1; return fam[f] <= 4 && !(x.p < 99 && x.c.chiede && C[0].p === 99 && C[0].c.id === x.c.id); }).slice(0, 7);
  return { comandi, pagine: pagine(q).slice(0, 7), risultati: ST.cerca(q).filter(r => r.tipo !== 'Pagina') };
}

/* ---------- il campo e il suo elenco: gli stessi nella finestra e nella pagina Cerca ---------- */
let nid = 0;
function monta(input, lista, conta, chiudi) {
  const id = lista.id || 'cmdL' + (++nid); lista.id = id; let V = [], att = -1, chiede = null, sicuro = null;
  lista.setAttribute('role', 'listbox'); lista.setAttribute('aria-label', T('Comandi, pagine e risultati'));
  for (const [k, v] of Object.entries({ role: 'combobox', 'aria-expanded': 'true', 'aria-controls': id, 'aria-autocomplete': 'list', autocomplete: 'off' })) input.setAttribute(k, v);
  const segno = i => { att = V.length && i > -2 ? (i + V.length) % V.length : -1; for (const [j, e] of [...lista.querySelectorAll('[role=option]')].entries()) { e.setAttribute('aria-selected', String(j === att)); if (j === att && e.scrollIntoView) e.scrollIntoView({ block: 'nearest' }); } if (att >= 0) input.setAttribute('aria-activedescendant', id + '-' + att); else input.removeAttribute('aria-activedescendant'); };
  const op = (x, dentro) => { const i = V.push(x) - 1; return `<li role="option" id="${id}-${i}" data-ci="${i}" aria-selected="false">${dentro}</li>`; };
  function disegna() {
    const q = input.value; V = []; let h = '';
    if (sicuro) h = `<li class="cmdt" role="presentation">${H(testo(sicuro))}</li>` + op({ si: 1 }, `<button type="button" tabindex="-1">${H(T('Sì, confermo'))}</button>`) + op({ no: 1 }, `<button type="button" tabindex="-1">${H(T('Annulla'))}</button>`);
    else if (chiede) h = `<li class="cmdt" role="presentation">${H(testo(chiede))}</li>`;
    else {
      const R = trova(q), N = R.risultati.slice(0, 60), capo = t => `<li class="cmdt" role="presentation">${H(T(t))}</li>`;
      if (R.comandi.length) h += capo('Comandi') + R.comandi.map(({ c }) => op({ c }, `<button type="button" tabindex="-1"><span>${H(T(c.t))}${c.nome ? `: <span translate="no">${H(c.nome)}</span>` : ''}</span>${c.tasti ? `<kbd>${H(c.tasti)}</kbd>` : ''}</button>`)).join('');
      if (R.pagine.length) h += capo('Pagine') + R.pagine.map(p => op({ h: p.href }, `<a href="${H(p.href)}" tabindex="-1"${p.mio ? ' translate="no"' : ''}>${H(p.t)}</a>`)).join('');
      if (N.length) h += capo('Risultati') + N.map(r => op(r.nota ? { nota: r.nota } : { h: r.href }, (r.nota ? '<button type="button" tabindex="-1">' : `<a href="${H(r.href)}" tabindex="-1">`) + `<span><small class="mut">${H(r.tipo)}</small> ${H(r.t.slice(0, 160))}</span>` + (r.nota ? '</button>' : '</a>'))).join('');
      if (conta) conta.textContent = norm(q).length < 2 ? '' : V.length ? (V.length === 1 ? '1 risultato' : V.length + ' risultati') : 'Nessun risultato.';
    }
    lista.innerHTML = h; segno(V.length && (norm(q) || sicuro) ? 0 : -2);
  }
  const riparti = () => { chiede = sicuro = null; input.value = ''; input.placeholder = input.dataset.ph || ''; disegna(); };
  function esegui(c, r) { riparti(); if (chiudi) chiudi(true); setTimeout(() => { try { const x = c.fai(r); if (x && x.catch) x.catch(e => alert(e.message || String(e))); } catch (e) { alert(e.message || String(e)); } }, chiudi ? 90 : 0); }
  function scegli(i) {
    const x = V[i]; if (!x) { if (chiede && input.value.trim()) esegui(chiede, input.value.trim()); return; }
    if (x.si) { const c = sicuro; esegui(c, c.risposta); return; }
    if (x.no) { riparti(); input.focus(); return; }
    if (x.h) { if (chiudi) chiudi(true); location.hash = x.h.slice(1); return; }
    if (x.nota) { const n = PI.st.lettura.note[x.nota]; if (chiudi) chiudi(true); if (n && root.LEGGI) root.LEGGI.apri(n.path, n.pag); return; }
    const c = x.c;
    if (c.cancella) { sicuro = c; disegna(); input.focus(); return; }
    if (c.chiede) { chiede = c; if (!input.dataset.ph) input.dataset.ph = input.placeholder; input.value = ''; input.placeholder = T(c.chiede); disegna(); input.focus(); return; }
    esegui(c, c.risposta);
  }
  input.addEventListener('input', disegna);
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); segno(att < 0 && e.key === 'ArrowUp' ? -1 : att + (e.key === 'ArrowDown' ? 1 : -1)); }
    else if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); scegli(att); }
    else if (e.key === 'Escape' && (chiede || sicuro)) { e.preventDefault(); e.stopPropagation(); riparti(); }
  });
  lista.addEventListener('click', e => { const l = e.target.closest('[data-ci]'); if (!l || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); scegli(+l.dataset.ci); });
  return { disegna, riparti };
}

/* ---------- la finestra, da ogni pagina ---------- */
let fin = null, prima = null;
function chiudi() { if (!fin) return; fin.remove(); fin = null; const p = prima; prima = null; if (p && p.isConnected && p.focus) p.focus({ preventScroll: true }); }
function apri() {
  if (fin) { chiudi(); return; }
  prima = document.activeElement; fin = document.createElement('div'); fin.id = 'cmdV'; fin.className = 'cmdv';
  fin.innerHTML = `<div class="cmdb" role="dialog" aria-modal="true" aria-label="${H(T('Comandi rapidi'))}"><div class="cmdq"><input type="search" id="cmdQ" maxlength="160" placeholder="${H(T('Scrivi un comando, una pagina o una parola da cercare'))}" aria-label="${H(T('Comandi rapidi'))}"><button type="button" class="btn sm" data-chiudi>${H(T('Chiudi'))}</button></div><ul id="cmdR" class="cmdl"></ul></div>`;
  document.body.appendChild(fin); const q = fin.querySelector('input');
  monta(q, fin.querySelector('ul'), null, chiudi).disegna(); q.focus();
  fin.addEventListener('mousedown', e => { if (e.target === fin) { e.preventDefault(); chiudi(); } });
  fin.addEventListener('click', e => { if (e.target.closest('[data-chiudi]')) chiudi(); });
  fin.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); chiudi(); }
    else if (e.key === 'Tab') { e.preventDefault(); const b = fin.querySelector('[data-chiudi]'); (document.activeElement === b ? q : b).focus(); }
  });
}
window.addEventListener('hashchange', chiudi);
document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); apri(); } });
if ($('cercaT')) $('cercaT').textContent = TASTO;
if ($('cercaQ')) {
  const P = monta($('cercaQ'), $('cercaR'), $('cercaN')); LAB.show_cerca = () => { $('cercaQ').focus(); P.disegna(); };
  if (!$('v-cerca').hidden) LAB.show_cerca();
}

/* ---------- i comandi di partenza ---------- */
const N = () => root.NAVIGA, off = v => LAB.viewOff(v), sel = (id, v) => { const s = $(id); if (!s) return; if (s.type === 'checkbox') s.checked = v; else s.value = v; s.dispatchEvent(new Event('change', { bubbles: true })); };
registra({ id: 'indietro', t: 'Torna indietro', altri: 'pagina prima', tasti: mac ? '⌘[' : 'Alt+←', primo: 1, fai: () => N().indietro() });
registra({ id: 'avanti', t: 'Vai avanti', altri: 'pagina dopo', tasti: mac ? '⌘]' : 'Alt+→', fai: () => N().avanti() });
registra({ id: 'ricarica', t: 'Ricarica la pagina', altri: 'aggiorna la pagina', tasti: K + 'R', fai: () => N().ricarica() });
for (const [k, t, a, v] of [['light', 'Tema chiaro', 'aspetto chiaro|colori chiari|giorno'], ['dark', 'Tema scuro', 'aspetto scuro|colori scuri|notte', 1], ['', 'Tema come il sistema', 'aspetto automatico']]) registra({ id: 'tema:' + (k || 'sistema'), t, altri: a, primo: v, fai: () => root.ASPETTO.scegli(k) });
registra({ id: 'menu', t: 'Riduci o apri il menu', altri: 'menu laterale|barra laterale|solo icone', quando: () => !(root.matchMedia && root.matchMedia('(max-width: 700px)').matches), fai: () => ST.cambiaForma(!ST.aperto()) });
registra(() => (root.MAPPAUI && LAB.mode === 'studente' ? [['linea', 'Mappa del percorso: Semplice'], ['montagna', 'Mappa del percorso: Completa']].map(([k, t]) => ({ id: 'mappa:' + k, t, fai: () => { root.MAPPAUI.cambia(k); location.hash = 'profilo'; } })) : []));
registra({ id: 'tutto', t: 'Mostra tutto nel menu', altri: 'menu completo|tutte le voci', quando: () => ST.breve(), fai: () => ST.mostraTutto(true) });
registra({ id: 'breve', t: 'Menu breve', altri: 'menu corto|meno voci', quando: () => !ST.breve(), fai: () => ST.mostraTutto(false) });
registra({ id: 'formula', t: 'Scrivi una formula', altri: 'matematica|chimica|latex|equazione|frazione', quando: () => !!root.MATEMATICAUI, fai: () => root.MATEMATICAUI.scrivi() });
registra({ id: 'penna', t: 'Scrivi a mano sul PDF', altri: 'penna|disegna|tablet|scrittura a mano|evidenziatore', quando: () => !!(root.PENNAUI && root.PENNAUI.doc()), fai: () => root.PENNAUI.penna(true) });
registra({ id: 'bibimporta', t: 'Importa una bibliografia', altri: 'zotero|mendeley|endnote|bibtex|ris|fonti|articoli', quando: () => !!root.BIBLIOUI, fai: () => { const m = /\b(ts|pj)-[a-z0-9]+/.exec(root.location.hash); root.BIBLIOUI.importa(m ? m[1] + ':' + m[0] : 'lib'); } });
registra({ id: 'bibcita', t: 'Cita una fonte', altri: 'citazione|bibliografia|apa|vancouver|harvard', quando: () => !!root.BIBLIOUI, fai: () => root.BIBLIOUI.cita(root.document.querySelector('.fgs textarea')) });
registra({ id: 'gioco', t: 'Accendi o spegni il gioco', altri: 'montagna', quando: () => !!root.GIOCO && LAB.mode === 'studente', fai: () => { const g = $('impGioco'); if (g) sel('impGioco', !root.GIOCO.acceso()); } });
registra({ id: 'rifugio', t: 'Apri il Rifugio', altri: 'giornata storta|aiuto', quando: () => !!root.RIFUGIO, fai: () => root.RIFUGIO.apri('') });
registra({ id: 'chat', t: 'Chiedi all\'IA', altri: 'chat|domanda', quando: () => !!$('chatFab'), fai: () => { if ($('chatFab').getAttribute('aria-expanded') !== 'true') $('chatFab').click(); } });
registra({ id: 'copia', t: 'Scarica una copia dei dati', altri: 'backup|salva tutto|esporta', fai: () => { location.hash = 'impostazioni/dati'; setTimeout(() => { const b = document.querySelector('#v-impostazioni .impsez:not([hidden]) [data-porta="scarica"]'); if (b) b.focus(); }, 200); } });
registra(() => { const D = root.DUEMODI; return D && D.disponibili ? D.disponibili().filter(k => k !== D.attiva()).map(k => ({ id: 'modo:' + k, t: 'Passa a', nome: D.nome(k), altri: 'cambia modalità', fai: () => D.passa(k) })) : []; });
// nuovo esame, tirocinio, progetto, percorso, concorso, tesi: basta il nome
registra(() => {
  const o = [], D = root.DATI, L = root.LAVORI, terza = root.MODALITA.di(LAB.mode).terza, crea = tipo => n => { location.hash = L.href(PI.lavori.crea(tipo, tipo === 'concorso' && root.CONCORSO ? { n, dati: { tipo: root.CONCORSO.tipoValido('') } } : { n, stato: 'attivo' })).slice(1); };
  const voce = (tipo, t, altri, fai, primo) => o.push({ id: 'nuovo:' + tipo, t, altri, primo, chiede: 'Come si chiama?', fai });
  if (D && !off('dafare')) { const nuovo = tipo => async n => { const k = await D.nuovo({ n, tipo }); if (k) location.hash = D.indirizzo(k).slice(1); }; voce('esame', 'Nuovo esame', 'aggiungi esame|crea esame', nuovo('esame'), 1); voce('tirocinio', 'Nuovo tirocinio', 'aggiungi tirocinio|crea tirocinio', nuovo('tirocinio')); }
  if (terza.tipo) { const t = { progetto: ['Nuovo progetto', 'aggiungi progetto|crea progetto'], percorso: ['Nuovo percorso', 'aggiungi percorso|crea percorso'], concorso: ['Nuovo concorso', 'aggiungi concorso|crea concorso'] }[terza.tipo]; if (t) voce(terza.tipo, t[0], t[1], crea(terza.tipo), 1); }
  return o;
});
// i tuoi esami, tirocini e lavori: sessione, turno, stato, togliere
registra(() => {
  const D = root.DATI, o = []; if (!D || off('dafare')) return o;
  for (const v of D.voci()) {
    const n = v.x.n;
    if (v.forma === 'esame') {
      if (!off('studio')) o.push({ id: 'sessione:' + v.k, t: 'Inizia una sessione', nome: n, altri: 'inizia sessione|studia|sessione guidata', fai: () => root.INIZIA.sessione(v.k) });
      o.push({ id: 'superato:' + v.k, t: 'Segna superato', nome: n, cancella: 1, altri: 'esame superato|passato', fai: async () => { await D.cambiaStato(v.k, 'sup'); location.hash = D.indirizzo(v.k).slice(1); } });
    }
    if (v.forma === 'att' && /^#tirocinio\//.test(D.indirizzo(v.k))) o.push({ id: 'turno:' + v.k, t: 'Segna un turno', nome: n, altri: 'segna turno|ore di tirocinio|presenza', fai: () => LAB.go(D.indirizzo(v.k).slice(1), () => setTimeout(() => { const g = document.querySelector(`#v-tirocinio [data-tg="${PI.today()}"]`); if (g && g.getAttribute('aria-pressed') !== 'true') g.click(); const i = document.querySelector('#v-tirocinio [data-tgh]'); if (i) i.focus(); }, 80)) });
    o.push({ id: 'togli:' + v.k, t: 'Togli dal percorso', nome: n, cauto: 1, altri: 'elimina|cancella|rimuovi', fai: async () => { if (await D.togli(v.k)) location.hash = 'dafare'; } });   // la conferma la chiede D.togli, con quello che resta
  }
  return o;
});
registra(() => { return ['progetto', 'percorso', 'concorso'].flatMap(t => PI.lavori.tutti(t)).map(v => ({ id: 'elimina:' + v.id, t: 'Elimina', nome: v.n, altri: 'cancella|togli|rimuovi', cancella: 1, fai: () => { PI.lavori.elimina(v.id); location.hash = root.MODALITA.di(LAB.mode).terza.href.slice(1); } })); });

root.COMANDI = Object.assign({ registra, trova, apri, chiudi, tasto: TASTO, aperti: () => !!fin }, pure);
if (root.ALBERO) root.ALBERO.disegna();
})(typeof self !== 'undefined' ? self : this);
