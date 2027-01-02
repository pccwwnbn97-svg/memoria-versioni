/* Scrivere a mano sopra una pagina (logica in web/penna.js, archivio in web/pennadati.js). Un pezzo solo per il lettore dei PDF e per gli
   Appunti a mano: PENNAUI.attacca({ el, barra, doc }) mette la barra e ascolta; i segni sono SVG sopra la pagina, quindi nitidi a ogni ingrandimento.
   La penna scrive, il dito scorre e ingrandisce (web/zoom.js). Con «Scrivi con il dito» scrivono anche dito e mouse: due dita continuano a spostare.
   Il tratto in corso si disegna a parte, su un foglio trasparente fermo sullo schermo: quanti segni ha la pagina non conta. */
(() => {
const PE = window.PENNA, PD = window.PENNADATI; if (!PE || !PD) return;
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), T = s => (window.I18N && window.I18N.t ? window.I18N.t(s) : s);
const NS = 'http://www.w3.org/2000/svg', PREF = 'memoria.penna', ogg = x => (x && typeof x === 'object' ? x : {});
const pr = Object.assign({ str: 'penna', cp: PE.COLORI[0][0], ce: PE.EVID[0][0], wp: '1.6', we: '14', dito: null, vista: 0 }, (() => { try { return ogg(JSON.parse(localStorage.getItem(PREF))); } catch (e) { return {}; } })());
const ricorda = () => { try { localStorage.setItem(PREF, JSON.stringify(pr)); } catch (e) { /* niente */ } };
// senza una penna già vista e con un mouse, si parte pronti a scrivere col mouse
const ditoOn = () => (pr.dito == null ? !pr.vista && !!(window.matchMedia && window.matchMedia('(pointer:fine)').matches) : !!pr.dito);
let clip = null;   // segni copiati: valgono fra pagine e fra documenti

const STR = [['penna', 'Penna'], ['evid', 'Evidenziatore'], ['gomma', 'Gomma'], ['sel', 'Selezione']];
function barraHtml(o) {
  const C = pr.str === 'evid' ? PE.EVID : PE.COLORI, c = pr.str === 'evid' ? pr.ce : pr.cp, W = pr.str === 'evid' ? PE.SPEV : PE.SPESSORI, w = pr.str === 'evid' ? pr.we : pr.wp, scrive = pr.str === 'penna' || pr.str === 'evid';
  return `<span class="pnb-g" role="group" aria-label="${H(T('Strumento'))}">${STR.map(([k, n]) => `<button type="button" class="btn sm" data-pn="${k}" aria-pressed="${pr.str === k}">${H(T(n))}</button>`).join('')}</span>
    ${scrive ? `<span class="pnb-g" role="group" aria-label="${H(T('Colore'))}">${C.map(([x, n]) => `<button type="button" class="pnc" data-pnc="${x}" style="--c:${x}" aria-pressed="${c === x}" aria-label="${H(T(n))}" title="${H(T(n))}"></button>`).join('')}</span>
    <label class="small">${H(T('Spessore'))} <select data-pnw>${W.map(([v, n]) => `<option value="${v}"${v === w ? ' selected' : ''}>${H(T(n))}</option>`).join('')}</select></label>` : ''}
    <span class="pnb-g"><button type="button" class="btn sm" data-pn="annulla"${o.fatti.length ? '' : ' disabled'}>${H(T('Annulla'))}</button><button type="button" class="btn sm" data-pn="ripeti"${o.disfatti.length ? '' : ' disabled'}>${H(T('Ripeti'))}</button></span>
    ${pr.str === 'sel' ? `<button type="button" class="btn sm" data-pn="tutto">${H(T('Seleziona la pagina'))}</button>` : ''}${clip ? `<button type="button" class="btn sm" data-pn="incolla">${H(T('Incolla'))}</button>` : ''}
    <label class="small pnb-d"><input type="checkbox" data-pnd${ditoOn() ? ' checked' : ''}> ${H(T('Scrivi con il dito'))}</label>${o.extra ? o.extra() : ''}<span class="small mut" role="status" data-pnm></span>`;
}

// o = { el: ciò che scorre, barra: dove sta la barra, pag: selettore delle pagine, doc(): { id } oppure null, crea(): codice, fuori(): si esce, extra(): altri pulsanti, tocca(id, n) }
function attacca(o) {
  const I = { o, on: false, fatti: [], disfatti: [], sel: null, get fattiN() { return I.fatti.length; } }, el = o.el, pag = o.pag || '.pg';
  let tr = null, penna = 0, sosta = 0, vivo = null, tocchi = new Set();
  const ctx = { fatti: I.fatti, disfatti: I.disfatti, extra: o.extra };
  const msg = t => { const m = o.barra().querySelector('[data-pnm]'); if (m) m.textContent = t ? T(t) : ''; };
  function barra() { const b = o.barra(); if (!b) return; const a = document.activeElement, k = a && b.contains(a) && [...a.attributes].find(x => /^data-pn/.test(x.name)); b.hidden = !I.on; b.innerHTML = I.on ? barraHtml(ctx) : ''; if (k) { const f = b.querySelector(`[${k.name}="${k.value}"]`); if (f && !f.disabled) f.focus({ preventScroll: true }); } classi(); }
  const classi = () => { el.classList.toggle('pn-on', I.on); el.classList.toggle('pn-dito', I.on && ditoOn()); el.dataset.pnstr = I.on ? pr.str : ''; };
  function accendi(v) { if (v && !I.on && (pr.str === 'sel' || pr.str === 'gomma')) pr.str = 'penna';   /* si riparte sempre da uno strumento che scrive */ I.on = v == null ? !I.on : !!v; stacca(); if (!I.on) lascia(); if (I.on) { try { window.getSelection().removeAllRanges(); } catch (e) { /* niente */ } } barra(); if (I.on && !ditoOn() && !pr.vista) msg('Il dito scorre la pagina. Per scrivere senza penna accendi «Scrivi con il dito».'); return I.on; }

  /* ---------- disegnare i segni ---------- */
  const numero = p => +p.dataset.n;
  function nodo(id, s) { const g = document.createElementNS(NS, s.t === 'p' || s.t === 'e' ? 'path' : 'g'); g.dataset.s = id; if (s.t === 'p' || s.t === 'e') { const q = PE.percorso(s); g.setAttribute('d', q.d); if (q.pieno) g.setAttribute('fill', s.c); else { g.setAttribute('fill', 'none'); g.setAttribute('stroke', s.c); g.setAttribute('stroke-width', s.w); g.setAttribute('stroke-linecap', 'round'); g.setAttribute('stroke-linejoin', 'round'); } if (s.t === 'e') g.setAttribute('class', 'pne'); } else if (o.oggetto) o.oggetto(g, s); return g; }
  function foglio(p) { let g = p.querySelector(':scope > .pn'); const m = p._mis || [595, 842]; if (!g) { g = document.createElementNS(NS, 'svg'); g.setAttribute('class', 'pn'); g.setAttribute('aria-hidden', 'true'); p.appendChild(g); } g.setAttribute('viewBox', `0 0 ${m[0]} ${m[1]}`); return g; }
  async function pagina(p) { const d = o.doc(); if (!d || !d.id || !p._mis) return; const n = numero(p), pg = await PD.pagina(d.id, n); if (o.doc() !== d || !p.isConnected) return; disegna(p, pg); }
  function disegna(p, pg) { if (!pg) { const g = p.querySelector(':scope > .pn'); if (g) g.remove(); return; } const g = foglio(p), V = PE.vivi(pg), f = document.createDocumentFragment(); for (const [id, s] of V) f.appendChild(nodo(id, s)); g.replaceChildren(f); if (I.sel && I.sel.p === p) riquadro(); }
  const dallaPagina = (p, x, y, r) => { r = r || p.getBoundingClientRect(); const m = p._mis || [595, 842]; return [(x - r.left) / (r.width || m[0]) * m[0], (y - r.top) / (r.height || m[1]) * m[1]]; };

  /* ---------- cambiare: tutto passa da qui ---------- */
  async function docPagina(p) { let d = o.doc(); if (!d) return null; if (!d.id) d.id = await o.crea(); const n = numero(p), m = p._mis || [595, 842, 0]; let pg = await PD.pagina(d.id, n); if (!pg) { pg = PD.nuovaPagina(d.id, n, m[0], m[1], m[2]); if (o.ancora) pg.anc = o.ancora(n); } return { d, n, pg }; }
  let inFila = Promise.resolve(); const inCoda = f => (inFila = inFila.then(f, f).catch(e => { console.warn('penna', e && e.message); msg('Non riesco a salvare i segni. Lo spazio sul dispositivo potrebbe essere finito.'); }));
  // tolti: codici; messi: segni nuovi. Ritorna i codici nuovi
  const applica = (p, tolti, messi, storia) => inCoda(async () => {
    const q = await docPagina(p); if (!q) return []; const ora = Date.now(), ids = [], via = []; let k = 0;
    for (const id of tolti) if (q.pg.tr[id] && !q.pg.tr[id].via) { q.pg.tr[id].via = ora; via.push(id); }
    for (const s of messi) { const id = PE.nuovoId(); q.pg.tr[id] = Object.assign(PE.nudo(s), { n: ora + k++ / 1000 }); ids.push(id); }
    const vivoP = pagEl(q.n) || p, g = vivoP._mis ? foglio(vivoP) : null; if (g) { if (via.length) { const W = new Set(via); for (const x of [...g.children]) if (W.has(x.dataset.s)) x.remove(); } for (const id of ids) g.appendChild(nodo(id, q.pg.tr[id])); }
    const op = { n: q.n, id: q.d.id, tolti: via, messi: ids }; if (!storia) { I.fatti.push(op); if (I.fatti.length > 300) I.fatti.shift(); I.disfatti.length = 0; }
    PD.salva(q.d.id, q.n, via.concat(ids)); if (o.tocca) o.tocca(q.d.id, q.n); if (!storia) barra(); return storia ? op : ids;
  });
  const pagEl = n => el.querySelector(`${pag}[data-n="${n}"]`);
  // annullare è una modifica come le altre, con l'effetto contrario: ciò che era stato tolto torna con un codice nuovo
  async function indietro(da, a, verso) { await inFila; const op = da.pop(), d = o.doc(); if (!op || !d || d.id !== op.id) { barra(); return; } lascia(); const pg = await PD.pagina(op.id, op.n), p = pagEl(op.n); if (!pg || !p) { barra(); return; } const r = await applica(p, op.messi, op.tolti.map(id => pg.tr[id]).filter(s => s && (s.p || s.b)), true); if (r) a.push(r); barra(); msg(verso); }

  /* ---------- il tratto in corso ---------- */
  function tela() { if (vivo) return vivo; const c = document.createElement('canvas'), r = el.getBoundingClientRect(), k = Math.min(2, window.devicePixelRatio || 1); c.className = 'pnv'; c.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`; c.width = Math.max(1, Math.round(r.width * k)); c.height = Math.max(1, Math.round(r.height * k)); document.body.appendChild(c); const x = c.getContext && c.getContext('2d', { desynchronized: true }); if (x) { x.scale(k, k); x.translate(-r.left, -r.top); x.lineCap = x.lineJoin = 'round'; } return (vivo = { c, x }); }
  const stacca = () => { if (vivo) { vivo.c.remove(); vivo = null; } };
  const pressione = e => (e.pointerType === 'pen' && e.pressure > 0 && e.pressure !== 0.5 ? e.pressure : null);
  function segna(a, b) { const x = vivo && vivo.x; if (!x) return; x.strokeStyle = x.fillStyle = tr.c; x.lineWidth = Math.max(0.6, tr.w * tr.k * (b[4] == null ? 1 : 0.35 + 1.3 * b[4])); x.beginPath(); x.moveTo(a[2], a[3]); x.lineTo(b[2], b[3]); x.stroke(); }
  const punto = e => { const [x, y] = dallaPagina(tr.p, e.clientX, e.clientY, tr.r); return [x, y, e.clientX, e.clientY, pressione(e)]; };
  const gomma = e => e.pointerType === 'pen' && ((e.buttons & 32) || (e.buttons & 2) || e.button === 5 || e.button === 2);
  // chi può scrivere: la penna sempre; dito e mouse se si è detto di sì; mai il palmo
  const palmo = e => e.pointerType === 'touch' && (penna || Date.now() - sosta < 500 || e.width > 45 || e.height > 45);
  const puo = e => e.pointerType === 'pen' || (ditoOn() && (e.pointerType === 'touch' ? !palmo(e) : e.button === 0));
  const ferma = e => { e.preventDefault(); e.stopPropagation(); };

  function giu(e) {
    if (!I.on) return; const sopra = e.target.closest && e.target.closest('.pnsel'); if (e.pointerType === 'touch') tocchi.add(e.pointerId);
    if (e.pointerType === 'pen') { penna = e.pointerId; if (!pr.vista) { pr.vista = 1; ricorda(); } if (tr && tr.tipo === 'touch') smetti(); }   // il palmo era arrivato prima della penna
    if (e.pointerType === 'touch' && tocchi.size > 1) { if (tr && tr.tipo === 'touch') smetti(); return; }   // due dita: spostano e ingrandiscono
    if (sopra && !e.target.closest('button') && (e.pointerType !== 'mouse' || e.button === 0)) { ferma(e); trascina(e); return; } if (sopra) return;
    const p = e.target.closest && e.target.closest(pag); if (!p || !p._mis || tr || e.target.closest('button,input,textarea,[contenteditable]') || !puo(e)) return; ferma(e);
    const g = gomma(e) || pr.str === 'gomma', ev = pr.str === 'evid', r = p.getBoundingClientRect(); lascia();
    tr = { id: e.pointerId, tipo: e.pointerType, p, r, k: (r.width || 1) / p._mis[0], P: [], modo: g ? 'gomma' : pr.str === 'sel' ? 'sel' : 'scrivi', c: ev ? pr.ce : pr.cp, w: +(ev ? pr.we : pr.wp), t: ev ? 'e' : 'p', via: new Set(), pg: null };
    try { el.setPointerCapture(e.pointerId); } catch (er) { /* niente */ }
    if (tr.modo !== 'gomma') { const v = tela(); v.c.classList.toggle('pne', tr.t === 'e' && tr.modo === 'scrivi'); if (tr.modo === 'sel') { tr.c = '#7048e8'; tr.w = 1 / tr.k; } } else { const io = tr, d = o.doc(); if (d && d.id) io.carica = PD.pagina(d.id, numero(p)).then(pg => { io.pg = pg; cancella(io); }); }
    aggiungi(e);
  }
  function aggiungi(e) { const L = e.getCoalescedEvents ? e.getCoalescedEvents() : []; for (const x of L.length ? L : [e]) { const q = punto(x), u = tr.P[tr.P.length - 1]; if (u && u[2] === q[2] && u[3] === q[3]) continue; tr.P.push(q); if (tr.modo !== 'gomma') segna(u || q, q); } if (tr.modo === 'gomma') cancella(tr); }
  function cancella(t) { if (!t.pg) return; const g = t.p.querySelector(':scope > .pn'), r = 7 / t.k; t.visti = t.visti || 0; for (; t.visti < t.P.length; t.visti++) { const [x, y] = t.P[t.visti], u = t.P[t.visti - 1] || t.P[t.visti], n = Math.max(1, Math.ceil(Math.hypot(x - u[0], y - u[1]) / r)); for (let i = 1; i <= n; i++) { const X = u[0] + (x - u[0]) * i / n, Y = u[1] + (y - u[1]) * i / n; for (const [id, s] of PE.vivi(t.pg)) if (!t.via.has(id) && PE.tocca(s, X, Y, r)) { t.via.add(id); const z = g && g.querySelector(`[data-s="${id}"]`); if (z) z.remove(); } } } }
  function muovi(e) { if (!tr || e.pointerId !== tr.id) return; ferma(e); aggiungi(e); }
  function smetti() { if (tr && tr.via.size) pagina(tr.p); tr = null; stacca(); }
  function su(e) {
    tocchi.delete(e.pointerId); if (e.pointerId === penna) { penna = 0; sosta = Date.now(); } if (!tr || e.pointerId !== tr.id) return; ferma(e);
    const t = tr; if (e.type === 'pointercancel' && t.modo !== 'scrivi') { smetti(); return; } tr = null;
    if (t.modo === 'gomma') { Promise.resolve(t.carica).then(() => { cancella(t); if (t.via.size) applica(t.p, [...t.via], []); }); return; }   // anche un gesto più veloce della lettura della pagina
    if (t.modo === 'sel') { stacca(); scegli(t); return; }
    const pressa = t.P.some(q => q[4] != null), P = PE.alleggerisci(t.P.map(q => (pressa ? [q[0], q[1], q[4] == null ? 0.5 : q[4]] : [q[0], q[1]])), Math.min(0.15, 0.35 / t.k));
    const s = Object.assign({ t: t.t, c: t.c, w: t.w }, PE.chiudi(P, pressa && t.t === 'p')); applica(t.p, [], [s]).then(() => { if (!tr) stacca(); });
  }

  /* ---------- selezione ---------- */
  async function scegli(t) { const d = o.doc(), pg = d && d.id && await PD.pagina(d.id, numero(t.p)) || (o.area && t.p._mis ? PE.vuota(...t.p._mis) : null); if (!pg) return; const G = t.P.map(q => [q[0], q[1]]), lungo = G.reduce((a, q, i) => a + (i ? Math.hypot(q[0] - G[i - 1][0], q[1] - G[i - 1][1]) : 0), 0) * t.k, V = PE.vivi(pg); let ids = lungo < 12 ? V.filter(([, s]) => PE.tocca(s, G[0][0], G[0][1], 8 / t.k)).slice(-1).map(x => x[0]) : V.filter(([, s]) => PE.dentro(s, G)).map(x => x[0]); prendi(t.p, pg, ids, { G, lungo }); }
  function prendi(p, pg, ids, giro) { lascia(); I.sel = { p, pg, ids, giro }; if (!ids.length && !(o.area && giro && giro.lungo >= 12)) { I.sel = null; msg('Qui non c\'è nessun segno.'); return; } msg(''); riquadro(true); }
  function riquadro(fuoco) {
    const S = I.sel; if (!S) return; const v = S.p.querySelector('.pnsel'); if (v) v.remove(); S.ids = S.ids.filter(id => S.pg.tr[id] && !S.pg.tr[id].via); const m = S.p._mis, G = S.giro && S.giro.G, b = S.ids.length ? PE.scatolaDi(S.ids.map(id => S.pg.tr[id])) : [Math.min(...G.map(x => x[0])), Math.min(...G.map(x => x[1])), Math.max(...G.map(x => x[0])), Math.max(...G.map(x => x[1]))]; S.b = b;
    const d = document.createElement('div'); d.className = 'pnsel'; d.tabIndex = 0; d.setAttribute('role', 'group'); d.setAttribute('aria-label', T('Selezione') + ': ' + S.ids.length + '. ' + T('Sposta con le frecce'));
    d.style.cssText = `left:${b[0] / m[0] * 100}%;top:${b[1] / m[1] * 100}%;width:${Math.max(1, (b[2] - b[0]) / m[0] * 100)}%;height:${Math.max(0.5, (b[3] - b[1]) / m[1] * 100)}%`;
    d.innerHTML = `<span class="pnsb${b[1] / m[1] < 0.12 ? ' sotto' : ''}">${S.ids.length ? PE.COLORI.map(([x, n]) => `<button type="button" class="pnc" data-pnsc="${x}" style="--c:${x}" aria-label="${H(T('Colore'))}: ${H(T(n))}" title="${H(T(n))}"></button>`).join('') + `<button type="button" class="btn sm" data-pns="copia">${H(T('Copia'))}</button><button type="button" class="btn sm" data-pns="via">${H(T('Elimina'))}</button>` : ''}${o.giro ? o.giro(S) : ''}</span>`;
    S.p.appendChild(d); const z = d.querySelector('.pnsb'), R = el.getBoundingClientRect(); if (R.width) z.style.maxWidth = Math.min(520, R.width - 16) + 'px'; const q = z.getBoundingClientRect(); if (q.width) { const x = Math.max(R.left + 6 - q.left, Math.min(0, R.right - 6 - q.right)); if (x) z.style.transform = `translateX(${Math.round(x)}px)`; if (q.top < R.top + 4) z.classList.add('sotto'); } if (fuoco) d.focus({ preventScroll: true });
  }
  function lascia() { if (I.sel) { const v = I.sel.p.querySelector('.pnsel'); if (v) v.remove(); I.sel = null; } }
  const cambiaSel = async f => { const S = I.sel; if (!S || !S.ids.length) return; const N = S.ids.map(id => f(S.pg.tr[id])), ids = await applica(S.p, S.ids, N); if (I.sel === S && ids) { S.ids = ids; S.giro = null; riquadro(true); } };
  function trascina(e) { const S = I.sel, d = S.p.querySelector('.pnsel'), r = S.p.getBoundingClientRect(), k = (r.width || 1) / S.p._mis[0], x0 = e.clientX, y0 = e.clientY, id = e.pointerId, g = S.p.querySelector(':scope > .pn'), N = S.ids.map(x => g && g.querySelector(`[data-s="${x}"]`)).filter(Boolean); if (!S.ids.length) return; const mv = ev => { if (ev.pointerId !== id) return; ferma(ev); const X = ev.clientX - x0, Y = ev.clientY - y0; d.style.transform = `translate(${X}px,${Y}px)`; for (const q of N) q.setAttribute('transform', `translate(${X / k} ${Y / k})`); }, fin = ev => { if (ev.pointerId !== id) return; window.removeEventListener('pointermove', mv, true); window.removeEventListener('pointerup', fin, true); window.removeEventListener('pointercancel', fin, true); const X = (ev.clientX - x0) / k, Y = (ev.clientY - y0) / k; if (ev.type === 'pointerup' && Math.hypot(X, Y) * k > 2) cambiaSel(s => PE.sposta(s, X, Y)); else { d.style.transform = ''; for (const q of N) q.removeAttribute('transform'); } }; window.addEventListener('pointermove', mv, true); window.addEventListener('pointerup', fin, true); window.addEventListener('pointercancel', fin, true); }
  const paginaQui = () => { const r = el.getBoundingClientRect(), m = r.top + r.height * 0.35; return [...el.querySelectorAll(pag)].find(p => p._mis && p.getBoundingClientRect().bottom > m) || el.querySelector(pag); };

  /* ---------- ascolti ---------- */
  el.addEventListener('pointerdown', giu, true); el.addEventListener('pointermove', muovi, true); el.addEventListener('pointerup', su, true); el.addEventListener('pointercancel', su, true);
  // la penna non deve far scorrere la pagina: sui telefoni e sui tablet si ferma il tocco, sugli schermi con penna che si vede arrivare si spegne lo scorrimento
  el.addEventListener('touchstart', e => { if (!I.on) return; const pen = [...(e.changedTouches || [])].some(t => t.touchType === 'stylus'); if (pen || penna || tr) { if (e.cancelable) e.preventDefault(); } }, { passive: false });
  el.addEventListener('pointerover', e => { if (I.on) el.classList.toggle('pn-vicina', e.pointerType === 'pen'); }, { passive: true });
  for (const k of ['mousedown', 'mouseup', 'click', 'dblclick', 'contextmenu']) el.addEventListener(k, e => { if (I.on && !(e.target.closest && e.target.closest('.pnsel,button,input,textarea,a')) && (ditoOn() || tr || k === 'contextmenu')) ferma(e); }, true);
  el.addEventListener('click', e => { const b = I.on && e.target.closest && e.target.closest('[data-pns],[data-pnsc],[data-pngiro]'), S = I.sel; if (!b || !S) return; ferma(e); if (b.dataset.pnsc) return void cambiaSel(s => Object.assign(PE.nudo(s), { c: b.dataset.pnsc })); if (b.dataset.pngiro) { const G = S; lascia(); return o.fai(b.dataset.pngiro, G); } if (b.dataset.pns === 'copia') { clip = S.ids.map(id => PE.nudo(S.pg.tr[id])); barra(); msg('Copiato. Vai alla pagina che vuoi e premi «Incolla».'); } else { const X = S.ids, p = S.p; lascia(); applica(p, X, []); el.focus({ preventScroll: true }); } });
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-pn],[data-pnc]'), B = o.barra(); if (!b || !B || !B.contains(b)) return;
    if (b.dataset.pnc) { if (pr.str === 'evid') pr.ce = b.dataset.pnc; else pr.cp = b.dataset.pnc; ricorda(); barra(); return; }
    const k = b.dataset.pn; if (STR.some(x => x[0] === k)) { pr.str = k; ricorda(); lascia(); barra(); } else comando(k);
  });
  document.addEventListener('change', e => { const B = o.barra(); if (!B || !B.contains(e.target)) return; if (e.target.matches('[data-pnw]')) { if (pr.str === 'evid') pr.we = e.target.value; else pr.wp = e.target.value; ricorda(); } if (e.target.matches('[data-pnd]')) { pr.dito = e.target.checked ? 1 : 0; ricorda(); classi(); msg(pr.dito ? 'Ora scrivono anche il dito e il mouse. Con due dita sposti e ingrandisci.' : 'Il dito scorre, la penna scrive.'); } });
  async function comando(k) {
    if (k === 'annulla') return indietro(I.fatti, I.disfatti, 'Annullato.'); if (k === 'ripeti') return indietro(I.disfatti, I.fatti, 'Rifatto.');
    if (k === 'tutto') { const p = paginaQui(), d = o.doc(), pg = p && d && d.id && await PD.pagina(d.id, numero(p)); return pg ? prendi(p, pg, PE.vivi(pg).map(x => x[0])) : msg('Qui non c\'è nessun segno.'); }
    if (k === 'incolla' && clip) { const p = paginaQui(); if (!p) return; const ids = await applica(p, [], clip.map(s => PE.sposta(s, 14, 14))), d = o.doc(), pg = await PD.pagina(d.id, numero(p)); pr.str = 'sel'; ricorda(); barra(); if (ids) prendi(p, pg, ids); }
  }
  document.addEventListener('keydown', e => {
    if (!I.on || !el.isConnected || el.closest('[hidden]') || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target.tagName || '')) && e.target.type !== 'checkbox') return; const c = e.metaKey || e.ctrlKey;
    if (document.querySelector('.chd')) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (tr) smetti(); else if (I.sel) { lascia(); el.focus({ preventScroll: true }); } else if (o.fuori) o.fuori(); else accendi(false); return; }
    if (c && !e.altKey && (e.key === 'z' || e.key === 'Z' || e.key === 'y')) { e.preventDefault(); e.stopImmediatePropagation(); comando(e.shiftKey || e.key === 'y' ? 'ripeti' : 'annulla'); return; }
    if (I.sel && I.sel.ids.length && !e.target.closest('button')) { if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); const S = I.sel; lascia(); applica(S.p, S.ids, []); return; } const f = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (f) { e.preventDefault(); e.stopImmediatePropagation(); const m = e.shiftKey ? 20 : 4; cambiaSel(s => PE.sposta(s, f[0] * m, f[1] * m)); } }
  }, true);
  return Object.assign(I, { accendi, barra, pagina, disegna, applica, prendi, lascia, msg, paginaQui, ferme: () => inFila, azzera: () => { smetti(); lascia(); I.fatti.length = I.disfatti.length = 0; }, tutte: () => { for (const p of el.querySelectorAll(pag)) if (p._mis) pagina(p); } });
}

/* ---------- il lettore dei PDF ---------- */
let L = null, D = null, testi = null;   // D = { id, path, imp } del PDF aperto
const VW = () => window.GUIDA && window.GUIDA.vw;
function lettore() {
  if (L) return L; const v = VW(), w = v && v.el(); if (!w) return null; const h = w.querySelector('header'); if (!w.querySelector('#pnBar')) h.insertAdjacentHTML('beforeend', '<div id="pnBar" class="pnb" role="toolbar" hidden></div>'); w.querySelector('#pnBar').setAttribute('aria-label', T('Penna'));
  if (!w.querySelector('#pnBtn')) w.querySelector('.vctl').insertAdjacentHTML('afterbegin', `<button type="button" class="btn sm" id="pnBtn" aria-pressed="false" aria-controls="pnBar" hidden>${H(T('Penna'))}</button>`);
  // un pezzo di pagina cerchiato: flashcard con immagine, nota, «Non l'ho capito» (web/occlusioneui.js, web/leggi.js)
  const giro = () => [['carta', 'Flashcard con immagine'], ['nota', 'Nota'], ['dubbio', 'Non l\'ho capito']].map(([k, t]) => `<button type="button" class="btn sm" data-pngiro="${k}">${H(T(t))}</button>`).join('');
  const fai = (k, S) => { const m = S.p._mis, G = S.giro && S.giro.lungo >= 12 && S.giro.G, b = G ? [Math.min(...G.map(q => q[0])), Math.min(...G.map(q => q[1])), Math.max(...G.map(q => q[0])), Math.max(...G.map(q => q[1]))] : S.b, x = Math.max(0, b[0] / m[0]), y = Math.max(0, b[1] / m[1]), box = { x, y, w: Math.min(1, b[2] / m[0]) - x, h: Math.min(1, b[3] / m[1]) - y }; if (box.w < 0.02 || box.h < 0.005) return L.msg('È troppo piccolo: cerchia un pezzo più grande.'); if (k === 'carta') window.OCCUI.ritaglia(S.p, box); else window.LEGGI.pezzo(k, S.p, box); };
  L = attacca({ area: 1, giro, fai, el: v.body(), barra: () => w.querySelector('#pnBar'), doc: () => D, crea: () => PD.nuovo({ path: D.path, nome: D.path.split(/[\\/]/).pop(), imp: D.imp, np: v.body().querySelectorAll('.pg').length }), ancora: n => (testi && testi[n - 1] ? PE.ancora(testi[n - 1]) : ''), fuori: () => penna(false), extra: () => `<button type="button" class="btn sm" data-versioni="pn:?">${H(T('Versioni'))}</button><button type="button" class="btn sm" data-condividi="pn:?">${H(T('Condividi'))}</button>` });
  return L;
}
// scrivendo, sul telefono la barra dei comandi si accorcia e la pagina si rimisura
function modo(on) { const v = VW(), w = v && v.el(); if (!w || w.classList.contains('pn-modo') === on) return; w.classList.toggle('pn-modo', on); if (v.zoom && !w.hidden) requestAnimationFrame(() => { if (D) v.zoom(v.zoom()); }); }
function penna(v) { if (!lettore() || !D) return; const on = L.accendi(v), b = document.getElementById('pnBtn'); b.setAttribute('aria-pressed', String(on)); modo(on); if (!on) b.focus({ preventScroll: true }); return on; }
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('#pnBtn')) penna(); });
async function esiste(p) { const d = window.GUIDA && window.GUIDA.desk && window.GUIDA.desk(); if (!d || !d.fs || !d.fs.exists) return true; const r = await d.fs.exists(p); return !!(r && r.exists !== undefined ? r.exists : r); }
window.addEventListener('vw-aperto', async e => {
  const d = e.detail || {}; if (!lettore()) return; L.azzera(); if (L.on) penna(false); const b = document.getElementById('pnBtn'); b.hidden = d.tipo !== 'pdf'; testi = null; D = null; if (d.tipo !== 'pdf') return;
  const io = D = { id: null, path: d.path, imp: d.imp }; const r = await PD.perFile(d.path, d.imp, esiste).catch(() => null); if (D !== io) return; if (r) { io.id = r.id; io.come = r.come; } L.tutte(); if (testi) ritrova();
});
window.addEventListener('vw-testi', () => { const v = VW(), d = v && v.doc(); testi = d && d.testi; ritrova(); });
window.addEventListener('vw-chiuso', () => { if (L) { L.azzera(); if (L.on) L.accendi(false); modo(false); const b = document.getElementById('pnBtn'); if (b) b.setAttribute('aria-pressed', 'false'); } D = null; testi = null; });
// il file è cambiato: ogni pagina di segni segue il suo testo; se il testo non c'è più, i segni restano e lo si dice
async function ritrova() {
  const io = D; if (!io || !io.id || !testi) return; const P = await PD.tutte(io.id); if (D !== io) return;
  for (const [n, pg] of Object.entries(P)) if (!pg.anc && io.come !== 'cambiato' && testi[n - 1]) { pg.anc = PE.ancora(testi[n - 1]); PD.salva(io.id, +n, []); }
  if (io.come !== 'cambiato') return; const r = PE.ricollega(P, testi); await PD.rimetti(io.id, r.dove); if (D !== io) return;
  for (const n of r.cambiate) { const pg = await PD.pagina(io.id, n); if (pg) { pg.cambiata = 1; pg.anc = PE.ancora(testi[n - 1]); PD.salva(io.id, n, []); } }
  io.come = 'uguale'; PD.cambia(io.id, { imp: io.imp, np: testi.length }); L.tutte();
  const m = r.cambiate.length ? T('Il file è cambiato. Controlla i segni a mano a pagina') + ' ' + r.cambiate.join(', ') + '.' : r.senza.length ? T('Il file ora ha meno pagine: i segni a mano delle pagine che mancano restano salvati.') : '', q = document.getElementById('lnMsg'); if (m) { io.avviso = m; if (q) q.textContent = m; if (window.ALBERO) window.ALBERO.dice(m); }
}

/* ---------- versioni: i momenti di prima, ricostruiti dai segni (niente copie) ---------- */
async function versioni(id) {
  if (id === '?') id = D && D.id; if (!id) { const m = L && L.on && L.msg; if (m) m('Qui non c\'è nessun segno.'); return; }
  await PD.ferme(); const P = await PD.tutte(id); if (window.MANOUI) await window.MANOUI.immagini(Object.values(P)); const M = PE.momenti(Object.values(P)).reverse(), prima = document.activeElement, W = document.createElement('div'); let quale = M[0], detto = '', N = Object.keys(P).map(Number);
  W.className = 'chd vrs'; W.setAttribute('role', 'dialog'); W.setAttribute('aria-modal', 'true'); W.setAttribute('aria-labelledby', 'pnvT'); document.body.appendChild(W);
  const lin = document.documentElement.lang || 'it', quando = t => { const d = new Date(t); return d.toLocaleDateString(lin, { day: 'numeric', month: 'long' }) + ', ' + d.toLocaleTimeString(lin, { hour: '2-digit', minute: '2-digit' }); }, ora = JSON.stringify, com = t => N.map(n => [n, PE.comera(P[n], t)]).filter(x => x[1].length), firma = t => ora(com(t).map(([n, L]) => [n, L.map(x => ora([x[1].p, x[1].b, x[1].c, x[1].w])).sort()]));
  const chiudi = () => { W.remove(); document.removeEventListener('keydown', tasti, true); if (prima && prima.isConnected) prima.focus({ preventScroll: true }); };
  const tasti = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); chiudi(); } else if (e.key === 'Tab') { const B = [...W.querySelectorAll('button')], i = B.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === B.length - 1 || i < 0) { e.preventDefault(); B[e.shiftKey ? B.length - 1 : 0].focus(); } } };
  function mostra() { const f = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.pnq, C = quale ? com(quale) : [], uguale = quale && firma(quale) === firma(Date.now() + 1e6);
    W.innerHTML = `<div class="chd-c"><h2 id="pnvT">${H(T('Versioni'))} <span translate="no">«${H((PD.voce(id) || {}).nome || '')}»</span></h2><p class="small" role="status">${H(T(detto))}</p><div class="vrg"><ul class="vrl">${M.map(t => `<li><button type="button" class="btn sm" data-pnq="${t}" aria-pressed="${t === quale}"><b>${H(quando(t))}</b></button></li>`).join('') || `<li class="small mut">${H(T('Qui non c\'è nessun segno.'))}</li>`}</ul><div class="vrc pnvr">${C.slice(0, 6).map(([n, L]) => `<figure><figcaption class="small">${H(T('Pagina'))} ${n}</figcaption>${PE.svg(Object.assign({}, P[n], { tr: Object.fromEntries(L.map(([k, s]) => [k, PE.nudo(s)])) }), { sfondo: 1, img: imm })}</figure>`).join('')}${C.length > 6 ? `<p class="small mut">+${C.length - 6}</p>` : ''}</div></div>
      <p class="small mut">${H(T('I segni tolti si possono riprendere per un mese. Il file originale non cambia mai.'))}</p><div class="row chd-b"><button type="button" class="btn" data-pnx="1">${H(T('Chiudi'))}</button>${quale && !uguale ? `<button type="button" class="btn pri" data-pnt="1">${H(T('Torna a questa'))}</button>` : ''}</div></div>`;
    const b = f && W.querySelector(`[data-pnq="${f}"]`) || W.querySelector('button'); if (b) b.focus(); }
  W.addEventListener('click', e => { if (e.target === W) return chiudi(); const b = e.target.closest('button'); if (!b) return; if (b.dataset.pnx) return chiudi(); if (b.dataset.pnq) { quale = +b.dataset.pnq; detto = ''; return mostra(); }
    if (b.dataset.pnt) { const t = Date.now(); for (const n of N) { const r = PE.torna(P[n], quale, t); if (r.tolti.length || r.messi.length) PD.salva(id, n, r.tolti.concat(r.messi)); } M.unshift(t); quale = t; detto = 'Fatto. La versione di prima è ancora nell\'elenco.'; rinfresca(); mostra(); } });
  document.addEventListener('keydown', tasti, true); mostra();
}
const imm = k => (window.MANOUI ? window.MANOUI.img(k) : ''); const rinfresca = () => { if (L) { L.azzera(); L.barra(); L.tutte(); } window.dispatchEvent(new Event('penna-cambiata')); };

/* ---------- Impostazioni › Dati: quanto spazio occupano ---------- */
const mb = b => (b < 1e6 ? Math.max(b ? 1 : 0, Math.round(b / 1e3)) + ' KB' : (b / 1e6).toFixed(1).replace('.', document.documentElement.lang === 'en' ? '.' : ',') + ' MB');
function impostazioni() { const b = document.getElementById('impPenna'); if (!b) return; const s = PD.spazio(); b.innerHTML = `<h3>${H(T('Segni a mano'))}</h3><p class="small">${H(T('Quello che scrivi con la penna sta a parte: i tuoi PDF non cambiano.'))}</p><p><b>${mb(s.b)}</b></p>${s.voci.length ? `<ul class="pnsp">${s.voci.slice(0, 30).map(v => `<li><span translate="no">${H(v.nome)}</span> <span class="small mut">${v.segni} ${H(T('segni'))} · ${mb(v.b)}</span> <button type="button" class="btn sm" data-pnel="${v.id}" aria-label="${H(T('Togli i segni'))}: ${H(v.nome)}">${H(T('Togli i segni'))}</button></li>`).join('')}</ul>` : ''}`; }
window.addEventListener('penna-dati', impostazioni); window.addEventListener('hashchange', () => { if (/^#impostazioni/.test(location.hash)) impostazioni(); });
document.addEventListener('click', async e => { const b = e.target.closest && e.target.closest('[data-pnel]'); if (!b) return; const v = PD.voce(b.dataset.pnel); if (!v || !await window.CHIEDI({ titolo: 'Togliere i segni a mano?', testo: 'Il file resta com\'è. I segni non si potranno riprendere, se non da una copia dei dati.', percorsi: [['File', v.nome]], si: 'Togli i segni', pericolo: 1 })) return; if (D && D.id === b.dataset.pnel) { L.azzera(); D.id = null; for (const x of document.querySelectorAll('#vwBody .pn')) x.remove(); } await PD.elimina(b.dataset.pnel); impostazioni(); });
window.PENNAUI = { versioni, impostazioni, attacca, pagina: p => { if (L && D) L.pagina(p); }, penna, lettore: () => L, doc: () => D, pref: pr, ditoOn };
})();
