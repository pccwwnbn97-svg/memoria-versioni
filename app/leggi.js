/* Lettura attiva nel lettore dei file (web/guida.js), con la logica di web/lettura.js.
   Selezionando del testo compare una barra: Evidenzia (4 colori con nome), Nota, Flashcard, Spiegamelo, Non l'ho capito.
   Colonna delle note del file (filtri, ricerca, clic al punto, esporta). PDF senza testo: riquadri. Audio e video: nota al minuto
   e trascrizione accanto. «Fammi una domanda» sempre visibile; domande automatiche spente di partenza.
   Avanzamento (pagine viste) e tempo di lettura nelle ore di studio, mai contato due volte con una sessione in corso.
   Tutto sta nel piano (st.lettura, st.dubbi): copia su disco, «Porta sul telefono», pulizia dei dati. I file non si toccano. */
(() => {
const PI = window.PIANO, LT = window.LETTURA;
if (!PI || !LT) return;
const $ = i => document.getElementById(i);
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const T = s => window.I18N ? window.I18N.t(s) : s;
const VW = () => window.GUIDA && window.GUIDA.vw;
const E = PI.E;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const st = () => PI.st;
const LET = () => { const s = st(); if (!s.lettura || !s.lettura.note) s.lettura = LT.pulisci(s.lettura); if (!s.dubbi) s.dubbi = {}; return s.lettura; };
let salvaT = 0;
const salva = () => { clearTimeout(salvaT); salvaT = setTimeout(() => PI.save(), 400); };
const conIA = () => !(window.NS_INFO && window.NS_INFO.provider === 'nessuna') && window.LAB && window.LAB.askJson;
const COL = LT.COLORI;
const nomeCol = c => (COL.find(x => x[0] === c) || COL[0])[1];
const base = p => String(p || '').split(/[\\/]/).pop();
const mmss = s => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');

/* ---------- argomento proposto: sessione in corso, scheda della sessione, cartella dell'esame ---------- */
function proposta(path) {
  const x = PI.sesAttiva && PI.sesAttiva();
  if (x && E[x.id]) { const t = E[x.id].u[x.u]; return { ex: E[x.id].padre || x.id, uid: t ? t[2] : '' }; }
  const s = st().schede || {}, nome = base(path);
  for (const [u, c] of Object.entries(s)) if (c && c.file && base(c.file) === nome) for (const k of PI.ORDER) { const e = E[k]; if (e && e.u.some(t => t[2] === u)) return { ex: e.padre || k, uid: u }; }
  for (const k of PI.ORDER) { const e = E[k]; if (e && e.cartella && String(path).includes(String(e.cartella).split('/').pop())) return { ex: e.padre || k, uid: '' }; }
  return { ex: PI.ORDER[0] ? (E[PI.ORDER[0]].padre || PI.ORDER[0]) : '', uid: '' };
}
const argomenti = ex => { const out = []; for (const k of Object.keys(E)) { const e = E[k]; if (k === ex || e.padre === ex) for (const t of e.u) if (t[2] && !out.some(o => o[2] === t[2])) out.push(t); } return out; };
const esami = () => [...new Set(PI.ORDER.map(k => E[k].padre || k))].filter(k => E[k]);
function selArg(p) {
  return `<label class="small">${T('Esame')} <select data-lp="ex">${esami().map(k => `<option value="${H(k)}" ${k === p.ex ? 'selected' : ''}>${H(E[k].k)}</option>`).join('')}</select></label>
    <label class="small">${T('Argomento')} <select data-lp="uid"><option value="">${T('— nessuno —')}</option>${argomenti(p.ex).map(t => `<option value="${H(t[2])}" ${t[2] === p.uid ? 'selected' : ''}>${H(t[0].slice(0, 70))}</option>`).join('')}</select></label>`;
}

/* ---------- dove sta la selezione: pagina, testo della pagina, posizione ---------- */
function radice(node) {
  const el = node && (node.nodeType === 1 ? node : node.parentElement);
  if (!el) return null;
  const tl = el.closest('.tl'); if (tl) return { root: tl, pag: +tl.closest('.pg').dataset.n };
  const sl = el.closest('.vsl'); if (sl) return { root: sl, pag: [...sl.parentElement.children].indexOf(sl) + 1 };
  const h = el.closest('.vhost,.vtxt'); if (h) return { root: h, pag: 1 };
  return null;
}
const offset = (root, node, off) => { const r = document.createRange(); r.setStart(root, 0); r.setEnd(node, off); return r.toString().length; };
function selezione() {
  const s = window.getSelection(); if (!s || s.isCollapsed || !s.rangeCount) return null;
  const r = s.getRangeAt(0), a = radice(r.startContainer), b = radice(r.endContainer);
  if (!a || !b || a.root !== b.root) return null;
  const i = offset(a.root, r.startContainer, r.startOffset), j = offset(a.root, r.endContainer, r.endOffset);
  if (j - i < 2) return null;
  const testo = a.root.textContent;
  return { pag: a.pag, i, j, testo, rect: r.getBoundingClientRect ? r.getBoundingClientRect() : null };
}
// testo di ogni pagina del file aperto (per ritrovare le note se il file è cambiato)
function pagine() {
  const v = VW(), d = v && v.doc(), b = v && v.body(); if (!b) return [];
  if (d && Array.isArray(d.testi)) return d.testi;
  const sl = b.querySelectorAll('.vsl'); if (sl.length) return [...sl].map(x => x.textContent);
  const h = b.querySelector('.vhost,.vtxt'); return h ? [h.textContent] : [];
}

/* ---------- note ---------- */
const noteDi = path => Object.entries(LET().note).filter(([, n]) => n.path === path);
function nuovaNota(o) {
  const id = uid(), L = LET();
  L.note[id] = LT.pulisciNota(Object.assign({ at: PI.today(), ts: Date.now(), stato: 'ok' }, o));
  salva(); dipingi(); colonna();
  return id;
}
// segna nel testo [i, j) di root con <mark>: il testo resta lo stesso (le posizioni non cambiano)
function segna(root, i, j, cls, id, titolo) {
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), nodi = []; let n, pos = 0;
  while ((n = tw.nextNode())) { const a = pos, b = pos + n.nodeValue.length; pos = b; if (b > i && a < j) nodi.push([n, Math.max(0, i - a), Math.min(n.nodeValue.length, j - a)]); }
  for (const [nd, x, y] of nodi) {
    if (nd.parentElement && nd.parentElement.closest('mark.hl')) continue;
    let t = nd; if (x > 0) t = t.splitText(x); if (y - x < t.nodeValue.length) t.splitText(y - x);
    const m = document.createElement('mark'); m.className = 'hl ' + cls; m.dataset.nota = id; m.title = titolo; t.parentNode.insertBefore(m, t); m.appendChild(t);
  }
}
function pulisciSegni(root) { root.querySelectorAll('mark.hl').forEach(m => { const p = m.parentNode; while (m.firstChild) p.insertBefore(m.firstChild, m); p.removeChild(m); p.normalize(); }); root.querySelectorAll('.lbox').forEach(x => x.remove()); }
function dipingi() {
  const v = VW(); if (!v || !v.aperto()) return; const b = v.body(), path = v.path();
  pulisciSegni(b);
  for (const [id, n] of noteDi(path)) {
    const tit = (n.tipo === 'evid' ? T(nomeCol(n.colore)) : T('Nota')) + (n.testo ? ': ' + n.testo.slice(0, 80) : '');
    if (n.box && n.pag) {
      const pg = b.querySelector(`.pg[data-n="${n.pag}"]`); if (!pg) continue;
      const d = document.createElement('div'); d.className = 'lbox hl-' + n.colore; d.dataset.nota = id; d.title = tit;
      d.style.cssText = `left:${n.box.x * 100}%;top:${n.box.y * 100}%;width:${n.box.w * 100}%;height:${n.box.h * 100}%`; pg.appendChild(d); continue;
    }
    if (!n.a || n.stato === 'ricollegare') continue;
    let root = null;
    const pg = n.pag && b.querySelector(`.pg[data-n="${n.pag}"] .tl`);
    if (pg) root = pg; else { const sl = b.querySelectorAll('.vsl'); root = sl.length ? sl[(n.pag || 1) - 1] : b.querySelector('.vhost,.vtxt'); }
    if (!root) continue;
    const r = LT.ritrova(root.textContent, n.a); if (!r) continue;
    segna(root, r.i, r.j, 'hl-' + n.colore + (n.tipo === 'nota' ? ' hl-nota' : ''), id, tit);
  }
  // le parole già salvate in «Le mie parole»: un segno leggero, dopo le note (dentro un'evidenziazione non si segna)
  if (window.PAROLEUI) for (const root of b.querySelectorAll('.pg .tl, .vsl, .vhost, .vtxt')) window.PAROLEUI.segnaIn(root, segna);
}
// file riaperto, magari cambiato: le note si rimettono al loro posto o restano «da ricollegare»
function ricollega() {
  const v = VW(); if (!v) return; const P = pagine(); if (!P.length) return;
  const L = noteDi(v.path()).map(x => x[1]); if (!L.length) return;
  const prima = JSON.stringify(L), c = LT.ricollega(L, P);
  if (JSON.stringify(L) !== prima) salva();
  dipingi(); colonna();
  return c;
}

/* ---------- barra della selezione ---------- */
let bar = null, sel = null;
function barra() {
  if (bar) return bar;
  bar = document.createElement('div'); bar.id = 'lnBar'; bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', T('Azioni sul testo selezionato')); bar.hidden = true;
  bar.innerHTML = `<span class="lnev">${COL.map(([c, n]) => `<button type="button" class="hlb hl-${c}" data-ev="${c}" title="${T('Evidenzia')}: ${T(n)}" aria-label="${T('Evidenzia')}: ${T(n)}">${T(n)}</button>`).join('')}</span>
    <button type="button" data-la="nota">${T('Nota')}</button><button type="button" data-la="carta">${T('Flashcard')}</button><button type="button" data-la="spiega">${T('Spiegamelo')}</button><button type="button" data-la="parola">${T('Non la conosco')}</button><button type="button" data-la="schema">${T('Metti nello schema')}</button><button type="button" data-la="dubbio">${T('Non l\'ho capito')}</button>`;
  document.body.appendChild(bar);
  bar.addEventListener('mousedown', e => e.preventDefault());   // la selezione resta
  bar.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !sel) return; azione(b.dataset.ev ? 'evid' : b.dataset.la, b.dataset.ev); });
  bar.addEventListener('keydown', e => { if (e.key === 'Escape') { nascondiBarra(); const v = VW(); if (v) v.body().focus(); } });
  return bar;
}
function mostraBarra() {
  const v = VW(); if (!v || !v.aperto()) return;
  const s = selezione(); if (!s) { nascondiBarra(); return; }
  sel = s; const b = barra(); b.hidden = false;
  const r = s.rect || { top: 80, left: 80, bottom: 100 };
  b.style.top = Math.max(8, (r.top || 0) - 46) + 'px'; b.style.left = Math.max(8, Math.min(innerWidth - 420, r.left || 0)) + 'px';
}
function nascondiBarra() { if (bar) bar.hidden = true; }
function azione(a, colore) {
  const v = VW(); if (!v || !sel) return;
  const s = sel, p = proposta(v.path()), path = v.path(), an = LT.ancora(s.testo, s.i, s.j), frase = LT.piano(s.testo.slice(s.i, s.j));
  const baseNota = { path, nome: base(path), pag: s.pag, a: an, ex: p.ex, uid: p.uid };
  nascondiBarra(); try { window.getSelection().removeAllRanges(); } catch (e) {}
  if (a === 'evid') { nuovaNota(Object.assign(baseNota, { tipo: 'evid', colore })); msg(T('Evidenziato') + ': ' + T(nomeCol(colore)) + '.'); return; }
  if (a === 'nota') return pop('nota', { base: baseNota, frase, p });
  if (a === 'carta') return pop('carta', { base: baseNota, frase, p });
  if (a === 'dubbio') return pop('dubbio', { base: baseNota, frase, p });
  // «Le mie parole» (web/paroleui.js): la parola con la frase intera in cui compare, il file e la pagina
  if (a === 'parola' && window.PAROLEUI) { const T0 = s.testo, i0 = Math.max(T0.lastIndexOf('.', s.i - 1), T0.lastIndexOf('\n', s.i - 1)) + 1, j1 = T0.slice(s.j).search(/[.!?\n]/), j0 = j1 < 0 ? T0.length : s.j + j1 + 1;
    window.PAROLEUI.apri({ p: frase.slice(0, 80), frase: { t: LT.piano(T0.slice(i0, j0)).slice(0, 500), path, nome: base(path), pag: s.pag || 0 }, ex: p.ex, uid: p.uid }); return; }
  if (a === 'schema' && window.SCHEMILEGA) { window.SCHEMILEGA.dalLettore(frase.slice(0, 2000), { t: 'pdf', id: path, n: base(path), pag: s.pag || 1 }, p.ex); return; }
  if (a === 'spiega') {
    if (conIA()) v.chat(T('Spiegami questo passaggio') + ': «' + frase.slice(0, 600) + '»', frase.slice(0, 200));
    else msg(T('Senza IA: rileggi le righe prima e dopo, poi cerca la frase nelle slide o nelle sbobine. Puoi segnarla con «Non l\'ho capito».'));
  }
}

/* ---------- finestrella per nota, flashcard, dubbio, domanda ---------- */
let popEl = null, popCtx = null;
function pop(tipo, ctx) {
  popCtx = Object.assign({ tipo }, ctx);
  if (!popEl) { popEl = document.createElement('div'); popEl.id = 'lnPop'; popEl.setAttribute('role', 'dialog'); popEl.setAttribute('aria-modal', 'false'); document.body.appendChild(popEl); popEl.addEventListener('click', popClick); popEl.addEventListener('change', popChange); popEl.addEventListener('keydown', e => { if (e.key === 'Escape') chiudiPop(); }); }
  const f = ctx.frase ? `<blockquote class="small">«${H(ctx.frase.slice(0, 300))}»</blockquote>` : '';
  const arg = ctx.p ? `<div class="row">${selArg(ctx.p)}</div>` : '';
  let corpo = '';
  if (tipo === 'nota') corpo = `<h3>${T('Nota')}</h3>${f}<textarea data-lp="testo" rows="3" aria-label="${T('Testo della nota')}"></textarea>${arg}`;
  if (tipo === 'carta') corpo = `<h3>${T('Flashcard')}</h3><label class="small">${T('Fronte (la domanda)')}<textarea data-lp="q" rows="2" aria-label="${T('Fronte (la domanda)')}"></textarea></label><label class="small">${T('Retro (la risposta)')}<textarea data-lp="a" rows="3" aria-label="${T('Retro (la risposta)')}">${H(ctx.frase || '')}</textarea></label>${arg}<p class="small mut">${T('Dal retro della carta si torna a questa pagina.')}</p>`;
  if (tipo === 'dubbio') corpo = `<h3>${T('Non l\'ho capito')}</h3>${f}<label class="small">${T('Che cosa non ti torna? (facoltativo)')}<textarea data-lp="testo" rows="2"></textarea></label>${arg}<p class="small mut">${T('Diventa un dubbio aperto: torna nella prossima sessione di questo argomento finché non lo chiudi.')}</p>`;
  if (tipo === 'domanda') corpo = ctx.ia ? `<h3>${T('Una domanda')}</h3><p><span class="iatag">${T('Scritta dall\'IA')}</span> ${H(ctx.q)}</p><p class="small mut">${T('Dalla pagina')} <span>${H(ctx.pag)}</span></p><textarea data-lp="risp" rows="3" aria-label="${T('La tua risposta')}" placeholder="${T('La tua risposta')}"></textarea>`
    : `<h3>${T('Chiudi il file e scrivi tre cose che ricordi')}</h3><p class="small mut">${T('Il file resta nascosto mentre scrivi.')}</p>${[1, 2, 3].map(i => `<input data-lp="r${i}" aria-label="${T('Cosa ricordi')} ${i}">`).join('')}`;
  if (tipo === 'minuto') corpo = `<h3>${T('Nota a questo minuto')}</h3><p class="small mut">${H(mmss(ctx.sec))}</p><textarea data-lp="testo" rows="3" aria-label="${T('Testo della nota')}"></textarea>${arg}`;
  if (tipo === 'riquadro') corpo = `<h3>${T('Nota sul riquadro')}</h3>${f}<p class="small mut">${ctx.pezzo ? T('La nota resta legata al pezzo che hai cerchiato.') : T('Questa pagina non ha testo (forse è una scansione): la nota resta legata al riquadro.')}</p><textarea data-lp="testo" rows="3" aria-label="${T('Testo della nota')}"></textarea>${arg}`;
  popEl.innerHTML = corpo + `<div class="row"><button type="button" class="btn pri" data-lpok="1">${T('Salva')}</button><button type="button" class="btn" data-lpno="1">${T('Annulla')}</button></div>`;
  popEl.hidden = false;
  if (tipo === 'domanda' && !ctx.ia) { const v = VW(); if (v) v.body().classList.add('lnnasc'); }
  const t = popEl.querySelector('textarea,input'); if (t) t.focus();
}
function chiudiPop() { if (popEl) popEl.hidden = true; const v = VW(); if (v && v.body()) { v.body().classList.remove('lnnasc'); } popCtx = null; }
function popChange(e) {
  if (e.target.dataset.lp === 'ex' && popCtx && popCtx.p) { popCtx.p = { ex: e.target.value, uid: '' }; const box = e.target.closest('.row'); box.innerHTML = selArg(popCtx.p); }
}
const popVal = k => { const i = popEl.querySelector(`[data-lp="${k}"]`); return i ? i.value.trim() : ''; };
function popClick(e) {
  const b = e.target.closest('button'); if (!b || !popCtx) return;
  if (b.dataset.lpno) { chiudiPop(); return; }
  if (!b.dataset.lpok) return;
  const c = popCtx, ex = popVal('ex') || (c.p && c.p.ex) || '', u = popVal('uid');
  const nb = c.base ? Object.assign({}, c.base, { ex, uid: u }) : null;
  if (c.tipo === 'nota' || c.tipo === 'minuto' || c.tipo === 'riquadro') { nuovaNota(Object.assign(nb, { tipo: 'nota', colore: 'giallo', testo: popVal('testo') })); msg(T('Nota salvata.')); }
  if (c.tipo === 'carta') {
    const q = popVal('q'), a = popVal('a');
    if (!q || !a) { msg(T('Scrivi fronte e retro.')); return; }
    const i = E[ex] ? argomenti(ex).findIndex(t => t[2] === u) : -1, eu = E[ex] && i >= 0 ? E[ex].u.findIndex(t => t[2] === u) : -1;
    const k = PI.addCard(q, a, ex, eu >= 0 ? eu : null, { src: { path: nb.path, pag: nb.pag || 0 }, uid: u || null });
    nuovaNota(Object.assign(nb, { tipo: 'nota', colore: 'blu', testo: T('Flashcard') + ': ' + q, card: k || '' }));
    msg(T('Flashcard salvata: la rivedi domani.'));
  }
  if (c.tipo === 'dubbio') {
    const id = uid();
    PI.st.dubbi[id] = { t: (popVal('testo') ? popVal('testo') + ' — ' : '') + (c.frase ? '«' + c.frase.slice(0, 400) + '»' : T('Un pezzo di pagina') + ' (' + nb.nome + ', ' + nb.pag + ')'), ex, uid: u, path: nb.path, pag: nb.pag || 0, at: PI.today(), chiuso: '' };
    nuovaNota(Object.assign(nb, { tipo: nb.box ? 'nota' : 'evid', colore: 'rosa', testo: T('Non l\'ho capito'), dubbio: id }));
    msg(T('Dubbio aperto: torna nella prossima sessione di questo argomento.'));
  }
  if (c.tipo === 'domanda') {
    const v = VW(), path = v && v.path(), pag = c.pag || 1;
    const t = c.ia ? `${T('Domanda')}: ${c.q}${popVal('risp') ? '\n' + T('Risposta') + ': ' + popVal('risp') : ''}` : [1, 2, 3].map(i => popVal('r' + i)).filter(Boolean).map(x => '• ' + x).join('\n');
    if (t && path) nuovaNota({ path, nome: base(path), pag, tipo: 'nota', colore: 'verde', testo: t, ex: proposta(path).ex, uid: proposta(path).uid });
  }
  chiudiPop(); salva();
}
const msg = t => { const v = VW(); const i = v && v.el() && v.el().querySelector('#lnMsg'); if (i) i.textContent = t; };

/* ---------- colonna delle note ---------- */
let colAperta = (window.innerWidth || 1024) > 700, filtro = 'tutte', cerca = '';
function montaColonna() {
  const v = VW(); if (!v) return; const el = v.el();
  if (!el.querySelector('#lnCol')) {
    const head = el.querySelector('.vctl');
    head.insertAdjacentHTML('afterbegin', `<span id="lnTimer" class="small" hidden></span><button type="button" class="btn sm" data-ln="domanda">${T('Fammi una domanda')}</button><button type="button" class="btn sm" data-ln="col" aria-expanded="true" id="lnColBtn">${T('Le note')}</button>`);
    el.querySelector('#vwBody').insertAdjacentHTML('afterend', `<aside id="lnCol" aria-label="${T('Note ed evidenziazioni del file')}"><div class="lnh"><b>${T('Note del file')}</b>
      <select id="lnF" aria-label="${T('Filtro')}"><option value="tutte">${T('Tutte')}</option><option value="nota">${T('Solo le note')}</option>${COL.map(([c, n]) => `<option value="${c}">${T(n)}</option>`).join('')}<option value="ricollegare">${T('Da ricollegare')}</option></select>
      <input id="lnQ" type="search" placeholder="${T('Cerca nelle note')}" aria-label="${T('Cerca nelle note')}"></div>
      <p id="lnMsg" class="small" role="status"></p><p id="lnScan" class="small mut" hidden>${T('Questo PDF non ha testo (forse è una scansione): trascina sulla pagina per fare un riquadro, oppure usa «Nota su questa pagina».')}</p>
      <ol id="lnList"></ol>
      <div class="row"><button type="button" class="btn sm" data-condividi="mi:nt:?">${T('Condividi')}</button><button type="button" class="btn sm" data-salvain="nt:?">${T('Salva in…')}</button><button type="button" class="btn sm" data-versioni="nt:?">${T('Versioni')}</button><button type="button" class="btn sm" data-ln="voce">${T('Leggi a voce')}</button><button type="button" class="btn sm" data-occrit="1" aria-pressed="false">${T('Ritaglia per una flashcard')}</button></div>
      <label class="small">${T('Domande durante la lettura')} <select id="lnDom"><option value="spente">${T('Spente')}</option><option value="5">${T('Ogni 5 pagine')}</option><option value="capitolo">${T('A fine capitolo')}</option></select></label>
      <div id="lnAV"></div></aside>`);
    el.addEventListener('click', colClick);
    $('lnF').onchange = () => { filtro = $('lnF').value; colonna(); };
    $('lnQ').oninput = () => { cerca = $('lnQ').value.trim().toLowerCase(); colonna(); };
    $('lnDom').onchange = () => { LET().domande.ogni = $('lnDom').value; salva(); };
  }
  $('lnDom').value = LET().domande.ogni;
  const prima = el.classList.contains('lncol');
  el.classList.toggle('lncol', colAperta); $('lnColBtn').setAttribute('aria-expanded', String(colAperta)); $('lnCol').hidden = !colAperta;
  // la larghezza del file cambia con la colonna: le pagine si rimisurano (stesso ingrandimento)
  if (prima !== colAperta && v.zoom) requestAnimationFrame(() => v.zoom(v.zoom()));
}
function colonna() {
  const v = VW(); if (!v || !$('lnList')) return;
  const L = noteDi(v.path()).filter(([, n]) => filtro === 'tutte' || (filtro === 'nota' ? n.tipo === 'nota' : filtro === 'ricollegare' ? n.stato === 'ricollegare' : n.tipo === 'evid' && n.colore === filtro))
    .filter(([, n]) => !cerca || ((n.a && n.a.exact) + ' ' + n.testo).toLowerCase().includes(cerca))
    .sort((a, b) => (a[1].pag || 0) - (b[1].pag || 0) || (a[1].sec || 0) - (b[1].sec || 0) || ((a[1].a && a[1].a.pos) || 0) - ((b[1].a && b[1].a.pos) || 0));
  const ric = noteDi(v.path()).filter(([, n]) => n.stato === 'ricollegare').length;
  $('lnList').innerHTML = (ric ? `<li class="small warn">${T('Il file è cambiato: alcune note non ritrovano il loro testo. Restano qui, da ricollegare.')} (<span>${ric}</span>)</li>` : '') + (L.map(([id, n]) => `<li class="lni hl-${H(n.colore)}${n.stato === 'ricollegare' ? ' ric' : ''}"><button type="button" class="lnvai" data-vai="${H(id)}">
      <span class="small mut">${n.sec != null ? H(mmss(n.sec)) : n.pag ? 'p. ' + n.pag : ''} · ${n.tipo === 'evid' ? H(T(nomeCol(n.colore))) : H(T('Nota'))}${n.stato === 'ricollegare' ? ' · ' + H(T('da ricollegare')) : ''}</span>
      ${n.box ? `<span class="small">${H(T('Riquadro'))}</span>` : n.a && n.a.exact ? `<q>${H(LT.piano(n.a.exact).slice(0, 160))}</q>` : ''}${n.testo ? `<span>${H(n.testo.slice(0, 300))}</span>` : ''}</button>
      <button type="button" class="x" data-del="${H(id)}" aria-label="${T('Togli la nota')}">✕</button></li>`).join('') || `<li class="small mut">${T('Nessuna nota in questo file: seleziona del testo per evidenziare o scrivere.')}</li>`);
}
function vai(n) {
  const v = VW(); if (!v) return;
  if (n.sec != null) { const m = v.body().querySelector('audio,video'); if (m) { m.currentTime = n.sec; } return; }
  if (n.pag) v.vaiPagina(n.pag);
  setTimeout(() => { const m = v.body().querySelector(`[data-nota]`); const el = [...v.body().querySelectorAll('[data-nota]')].find(x => x.dataset.nota === n.__id) || m; if (el && el.scrollIntoView) { el.scrollIntoView({ block: 'center' }); el.classList.add('lampo'); setTimeout(() => el.classList.remove('lampo'), 1200); } }, 300);
}
function colClick(e) {
  const b = e.target.closest('button'); if (!b) return;
  const v = VW();
  if (b.dataset.ln === 'col') { colAperta = !colAperta; montaColonna(); return; }
  if (b.dataset.ln === 'domanda') { domanda(); return; }
  // lettura a voce della pagina in vista, con la parola letta evidenziata (web/facile.js)
  if (b.dataset.ln === 'voce' && window.FACILE) { const bd = v.body(), n = (v.doc() && v.doc().page) || 0, root = (n && bd.querySelector(`.pg[data-n="${n}"] .tl`)) || bd.querySelector('.pg .tl, .vsl, .vhost, .vtxt'); const r = window.FACILE.voce(root); if (r === 'manca') msg(T('La lettura a voce non è disponibile su questo dispositivo.')); b.textContent = r === 'parte' ? T('Ferma la lettura') : T('Leggi a voce'); return; }
  if (b.dataset.vai) { const n = LET().note[b.dataset.vai]; if (n) vai(Object.assign({ __id: b.dataset.vai }, n)); return; }
  if (b.dataset.del && b.closest('#lnCol')) { delete LET().note[b.dataset.del]; salva(); dipingi(); colonna(); return; }
  if (b.dataset.pgnota) { const n = +b.dataset.pgnota; pop('riquadro', { base: { path: v.path(), nome: base(v.path()), pag: n, box: { x: 0, y: 0, w: 1, h: 1 } }, p: proposta(v.path()) }); return; }
  if (b.dataset.minuto != null) { const m = v.body().querySelector('audio,video'); const sec = m ? Math.floor(m.currentTime || 0) : 0; pop('minuto', { sec, base: { path: v.path(), nome: base(v.path()), sec }, p: proposta(v.path()) }); return; }
  if (b.dataset.vaisec != null) { const m = v.body().querySelector('audio,video'); if (m) { m.currentTime = +b.dataset.vaisec; const p = m.play && m.play(); if (p && p.catch) p.catch(() => {}); } }
}
/* ---------- PDF senza testo: riquadri ---------- */
let trascina = null;
function pagineVuote() {
  const v = VW(); if (!v) return;
  const vuote = v.body().querySelectorAll('.pg[data-vuota="1"]');
  if ($('lnScan')) $('lnScan').hidden = !vuote.length;
  vuote.forEach(pg => { if (!pg.querySelector('[data-pgnota]')) pg.insertAdjacentHTML('beforeend', `<button type="button" class="btn sm pgnota" data-pgnota="${pg.dataset.n}">${T('Nota su questa pagina')}</button>`); });
}
document.addEventListener('mousedown', e => {
  const pg = e.target.closest && e.target.closest('#viewer .pg[data-vuota="1"]'); if (!pg || e.target.closest('button')) return;
  const r = pg.getBoundingClientRect(); trascina = { pg, r, x0: e.clientX, y0: e.clientY };
});
document.addEventListener('mouseup', e => {
  if (trascina) {
    const { pg, r, x0, y0 } = trascina; trascina = null;
    const W = r.width || pg.offsetWidth || 1, Hh = r.height || pg.offsetHeight || 1;
    const x = Math.min(x0, e.clientX) - r.left, y = Math.min(y0, e.clientY) - r.top, w = Math.abs(e.clientX - x0), h = Math.abs(e.clientY - y0);
    if (w > 8 && h > 8) { const v = VW(); pop('riquadro', { base: { path: v.path(), nome: base(v.path()), pag: +pg.dataset.n, box: { x: x / W, y: y / Hh, w: w / W, h: h / Hh } }, p: proposta(v.path()) }); }
    return;
  }
  if (e.target.closest && e.target.closest('#viewer #vwBody')) setTimeout(mostraBarra, 0);
});
document.addEventListener('keyup', e => { if (e.shiftKey || e.key === 'Shift') { const v = VW(); if (v && v.aperto() && document.activeElement && document.activeElement.closest && document.activeElement.closest('#vwBody')) mostraBarra(); } });
document.addEventListener('touchend', e => { if (e.target.closest && e.target.closest('#viewer #vwBody')) setTimeout(mostraBarra, 350); });
// da tastiera: con del testo selezionato, Alt+N porta alla barra
document.addEventListener('keydown', e => { if (e.altKey && (e.key === 'n' || e.key === 'N') && VW() && VW().aperto()) { mostraBarra(); const b = bar && !bar.hidden && bar.querySelector('button'); if (b) { e.preventDefault(); b.focus(); } } });

/* ---------- audio e video: nota al minuto, trascrizione accanto ---------- */
function leggiTrascrizione(t) {
  const out = [];
  for (const r of String(t).split(/\r?\n/)) {
    const m = r.match(/^\s*\[?(\d{1,2}):(\d{2})(?::(\d{2}))?\]?\s*(.*)$/) || r.match(/^(\d{2}):(\d{2}):(\d{2})[,.]\d+\s*-->/);
    if (m && m[4] != null && m[4].trim()) out.push([m[3] != null ? +m[1] * 3600 + +m[2] * 60 + +m[3] : +m[1] * 60 + +m[2], m[4].trim()]);
  }
  return out;
}
async function audioVideo(path) {
  const v = VW(), b = v.body(), m = b.querySelector('audio,video'); if (!m) return;
  m.insertAdjacentHTML('afterend', `<div class="row lnav"><button type="button" class="btn sm" data-minuto="1">${T('Nota a questo minuto')}</button></div>`);
  const desk = window.GUIDA && window.GUIDA.desk && window.GUIDA.desk();
  const dir = path.replace(/[\\/][^\\/]*$/, ''), nome = base(path).replace(/\.[^.]+$/, '');
  if (!desk || !desk.fs) return;
  for (const ext of ['.txt', '.md', '.srt', '.vtt']) {
    try {
      const t = await desk.fs.readFile(dir + '/' + nome + ext, 'utf8'), righe = leggiTrascrizione(typeof t === 'string' ? t : new TextDecoder().decode(t));
      if (!righe.length) continue;
      $('lnAV').innerHTML = `<h4>${T('Trascrizione')}</h4><ol class="lntr">${righe.map(([s, x]) => `<li><button type="button" class="lnvai" data-vaisec="${s}"><span class="small mut">${mmss(s)}</span> ${H(x)}</button></li>`).join('')}</ol>`;
      return;
    } catch (e) { /* la prossima */ }
  }
}

/* ---------- domande durante la lettura ---------- */
async function domanda() {
  const v = VW(); if (!v) return; const d = v.doc() || {}, pag = d.page || 1;
  if (!conIA()) { pop('domanda', { ia: false, pag }); return; }
  const testo = (d.parts && d.parts[pag - 1]) || (d.parts || []).join('\n').slice(0, 4000);
  if (!testo.trim()) { pop('domanda', { ia: false, pag }); return; }
  msg(T('Preparo una domanda…'));
  try {
    const r = await window.LAB.askJson(`Testo della pagina ${pag} di «${d.name}»:\n${testo.slice(0, 4000)}\n\nFai UNA domanda breve, in italiano, che controlli se lo studente ha capito questa pagina (non un dettaglio a memoria). Rispondi solo con JSON: {"domanda": "..."}`);
    if (!r || !r.domanda) throw new Error();
    msg(''); pop('domanda', { ia: true, q: String(r.domanda).slice(0, 400), pag });
  } catch (e) { msg(''); pop('domanda', { ia: false, pag }); }
}
let capitoli = null;
async function leggiCapitoli() {
  capitoli = null; const v = VW(), pdf = v && v.pdf(); if (!pdf || !pdf.getOutline) return;
  try {
    const o = await pdf.getOutline(); if (!o || !o.length) return;
    const pg = [];
    for (const x of o) { try { const dest = typeof x.dest === 'string' ? await pdf.getDestination(x.dest) : x.dest; if (dest && dest[0]) pg.push((await pdf.getPageIndex(dest[0])) + 1); } catch (e) {} }
    capitoli = [...new Set(pg)].sort((a, b) => a - b);
  } catch (e) { capitoli = null; }
}

/* ---------- avanzamento e tempo di lettura ---------- */
let orologio = null, ultimaPag = 0;
function fileStato(path) { const L = LET(); return L.file[path] || (L.file[path] = { pagine: [], tot: 0, ms: 0, pag: 0 }); }
function attivita() {
  const v = VW(); if (!v || !v.aperto() || !v.path()) return;
  const path = v.path(), f = fileStato(path), ora = Date.now(), inSessione = !!(PI.tm && PI.tm.run);
  orologio = LT.tempo(orologio || { ms: 0, ultimo: null }, ora, inSessione);
  if (orologio.aggiunto) {
    f.ms += orologio.aggiunto;
    // ore di studio: il tempo di lettura di oggi entra nello studio libero (una voce al giorno per file)
    const oggi = PI.today(), k = 'lt' + oggi.replace(/-/g, '') + Math.abs([...path].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)).toString(36);
    const fr = st().free, prima = fr[k] || { d: oggi, min: 0, ex: proposta(path).ex, t: T('Lettura') + ': ' + base(path), ms: 0 };
    prima.ms = (prima.ms || 0) + orologio.aggiunto; const min = Math.floor(prima.ms / 60000);
    if (min >= 1) { fr[k] = Object.assign(prima, { min }); } else fr[k] = prima;
    salva();
  }
}
function pagina() {
  const v = VW(); if (!v || !v.aperto()) return; const d = v.doc(); if (!d) return;
  const f = fileStato(v.path()), n = d.page || 1;
  f.tot = d.pages || f.tot || 1; f.pag = n;
  if (!f.pagine.includes(n)) {
    f.pagine.push(n);
    const ogni = LET().domande.ogni, viste = f.pagine.length;
    if (ogni === '5' && viste % 5 === 0) domanda();
    if (ogni === 'capitolo' && capitoli && capitoli.includes(n + 1) && n !== ultimaPag) domanda();
    if (ogni === 'capitolo' && !capitoli && n === f.tot) domanda();
  }
  ultimaPag = n; attivita(); salva();
}
function timer() {
  const el = $('lnTimer'); if (!el) return;
  const tm = PI.tm; el.hidden = !(tm && tm.run);
  if (tm && tm.run) { const s = Math.max(0, Math.round((tm.end - Date.now()) / 1000)); el.textContent = T('Sessione') + ' ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
}
setInterval(timer, 1000);

/* ---------- dubbi aperti nella sessione dell'argomento ---------- */
function dubbiSessione() {
  const host = $('tmSteps'); if (!host) return;
  let box = $('lnDubbi'); if (!box) { host.insertAdjacentHTML('afterend', '<div id="lnDubbi" class="lndub"></div>'); box = $('lnDubbi'); }
  const x = PI.sesAttiva && PI.sesAttiva(), t = x && E[x.id] && E[x.id].u[x.u], u = t && t[2];
  const L = u ? LT.dubbiAperti(st().dubbi, u) : [];
  box.innerHTML = L.length ? `<h4>${T('Dubbi aperti su questo argomento')}</h4><ul>${L.map(([id, d]) => `<li><span>${H(d.t)}</span>${d.path || d.aula ? ` <button type="button" class="btn sm" data-dapri="${H(id)}">${T('Apri il punto')}</button>` : ''} <button type="button" class="btn sm" data-dchiudi="${H(id)}">${T('Ora l\'ho capito')}</button></li>`).join('')}</ul>` : '';
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-dchiudi],[data-dapri],[data-fcsrc]'); if (!b) return;
  if (b.dataset.dchiudi) { const d = st().dubbi[b.dataset.dchiudi]; if (d) { d.chiuso = PI.today(); PI.save(); dubbiSessione(); window.dispatchEvent(new CustomEvent('lettura-dubbi')); } return; }
  if (b.dataset.dapri) { const d = st().dubbi[b.dataset.dapri]; if (d && d.aula) { if (window.AULAASCOLTA) window.AULAASCOLTA.vai(d.aula, d.s); } else if (d) apri(d.path, d.pag); return; }
  if (b.dataset.fcsrc) { try { const s = JSON.parse(b.dataset.fcsrc); apri(s.path, s.pag); } catch (er) {} }
});
// apre un file a una pagina (dal retro di una flashcard, da un dubbio, da un errore)
let vaiDopo = 0;
function apri(path, pag) {
  if (!path || !window.GUIDA || !window.GUIDA.viewFile) return false;
  vaiDopo = +pag || 0; window.GUIDA.viewFile(path); return true;
}

/* ---------- eventi del lettore ---------- */
window.addEventListener('vw-aperto', e => {
  orologio = null; ultimaPag = 0; montaColonna(); colonna();
  const t = e.detail && e.detail.tipo;
  if (t === 'audio' || t === 'video') { $('lnAV').innerHTML = ''; audioVideo(e.detail.path); }
  else if ($('lnAV')) $('lnAV').innerHTML = '';
  if (t === 'pdf') { leggiCapitoli(); if (vaiDopo) { const n = vaiDopo; setTimeout(() => VW().vaiPagina(n), 50); } }
  else { ricollega(); if (vaiDopo) VW().vaiPagina(vaiDopo); }
  vaiDopo = 0; attivita();
});
window.addEventListener('vw-testi', ricollega);
window.addEventListener('vw-pagina', () => { dipingi(); pagineVuote(); });
window.addEventListener('vw-doc', pagina);
window.addEventListener('vw-chiuso', () => { nascondiBarra(); chiudiPop(); orologio = null; PI.save(); });
document.addEventListener('scroll', e => { if (e.target && e.target.id === 'vwBody') attivita(); }, true);
document.addEventListener('keydown', e => { if (e.target && e.target.closest && e.target.closest('#viewer')) attivita(); });
window.addEventListener('piano-update', dubbiSessione);
window.addEventListener('piano-phase', dubbiSessione);
dubbiSessione();

// un pezzo di pagina cerchiato con la penna: le parole che ci stanno dentro, se la pagina ha il testo
function pezzo(tipo, pg, box) {
  const v = VW(), r = pg.getBoundingClientRect(), W = r.width || 1, Hh = r.height || 1, D = [...pg.querySelectorAll('.tl span')].filter(s => { if (s.querySelector('span')) return false; const q = s.getBoundingClientRect(), x = ((q.left + q.right) / 2 - r.left) / W, y = ((q.top + q.bottom) / 2 - r.top) / Hh; return y > box.y && y < box.y + box.h && (q.right - r.left) / W > box.x && (q.left - r.left) / W < box.x + box.w && (x > box.x - 0.2 && x < box.x + box.w + 0.2); }), frase = D.map(s => s.textContent.trim()).filter(Boolean).join(' ').replace(/\s+/g, ' ').slice(0, 400);
  pop(tipo === 'dubbio' ? 'dubbio' : 'riquadro', { pezzo: 1, frase, base: { path: v.path(), nome: base(v.path()), pag: +pg.dataset.n, box }, p: proposta(v.path()) });
}
window.LEGGI = { pezzo, apri, proposta, dipingi, ricollega, colonna, selezione, azione: (a, c) => { sel = selezione(); if (sel) azione(a, c); }, mostraBarra, domanda, leggiTrascrizione, attivita, pagina, dubbiSessione };
})();
