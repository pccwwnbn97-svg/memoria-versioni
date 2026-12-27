/* Flashcard con immagini coperte e Anki, la parte visibile (logica in web/occlusione.js e web/anki.js).
   - «Flashcard con immagine» (pagina delle flashcard), «Ritaglia per una flashcard» (lettore dei PDF), «Flashcard da questa tavola».
   - Editor: trascina per coprire, oppure da tastiera (Aggiungi un riquadro, frecce, Maiuscole+frecce, Canc); ingrandimento;
     descrizione per lo screen reader; sul Mac «Proponi i riquadri dal testo» (si confermano a mano).
   - Ripasso: l'immagine con la parte coperta, «Ingrandisci», «Modifica l'immagine» (i ripassi restano).
   - Immagine intera in private/ (private/db/immagini/<codice>) sul computer, ridotta se pesante; nel piano la versione leggera,
     che va anche sul telefono con «Porta sul telefono».
   - Anki: importa (anteprima, esame, doppioni saltati) ed esporta il testo con tabulazioni. */
(() => {
const OCC = window.OCC, ANKI = window.ANKI, PI = window.PIANO;
if (!OCC || !ANKI || !PI) return;
const $ = i => document.getElementById(i);
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
const api = () => window.NS && window.NS.api;
const E = () => PI.E || {};
const PIENA = 1600, LEGGERA = 640;
const piene = {};   // immagini intere già lette da private/
const domani = () => { const d = new Date(PI.today() + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };

/* ---------- immagini: lettura, riduzione, salvataggio ---------- */
function carica(src) {
  return new Promise(ok => { const im = new Image(); let fatto = false; const fine = () => { if (fatto) return; fatto = true; ok(im); }; im.onload = fine; im.onerror = fine; setTimeout(fine, 1500); im.src = src; });
}
function riduci(im, lato, q) {
  const w0 = im.naturalWidth || im.width || 800, h0 = im.naturalHeight || im.height || 600, d = OCC.riduci(w0, h0, lato);
  const c = document.createElement('canvas'); c.width = d.w; c.height = d.h;
  const x = c.getContext('2d'); try { x.fillStyle = '#fff'; x.fillRect(0, 0, d.w, d.h); x.drawImage(im, 0, 0, d.w, d.h); } catch (e) { /* immagine non leggibile */ }
  let out = ''; try { out = c.toDataURL('image/jpeg', q); } catch (e) { out = ''; }
  return { src: out && out.length > 30 ? out : im.src, w: d.w, h: d.h };
}
async function piena(id) {
  if (piene[id]) return piene[id];
  if (!api()) return null;
  try { const r = await api()('db/get', { path: 'immagini/' + id }); if (r && r.exists && r.data && /^data:image\//.test(r.data.src || '')) return (piene[id] = r.data.src); } catch (e) { /* niente */ }
  return null;
}
const srcDi = im => piene[im.id] || im.l || '';

/* ---------- editor ---------- */
let ed = null;   // { img, src, ex, uid, sel, zoom, nuovo }
function apri(o) {
  const id = o.id || OCC.nuovoId();
  const im = OCC.pulisci(Object.assign({ id, alt: o.alt || '', w: o.w, h: o.h, fonte: o.fonte || 'file', nome: o.nome || '', modo: 'una', rett: [], creata: PI.today() }, o.img || {}));
  ed = { img: im, src: o.src, ex: o.ex || ($('fcEx') && $('fcEx').value) || Object.keys(E())[0] || '', uid: o.uid || '', sel: null, zoom: 1, prima: document.activeElement };
  disegnaEd();
  const t = $('occEd').querySelector('[data-oe="alt"]'); if (t) t.focus();
}
async function modifica(id) {
  const im = (PI.st.occImg || {})[id]; if (!im) return;
  const c = Object.values(PI.cardsAll()).find(x => x.occ && x.occ.img === id) || {};
  const src = (await piena(id)) || im.l;
  apri({ id, src, img: JSON.parse(JSON.stringify(im)), ex: c.ex, uid: c.uid || '' });
}
function chiudi() { const el = $('occEd'); if (el) el.remove(); const p = ed && ed.prima; ed = null; if (p && p.focus) p.focus(); }
const pos = q => { const v = q.y + q.h / 2 < 0.34 ? 'in alto' : q.y + q.h / 2 > 0.66 ? 'in basso' : 'al centro'; const o = q.x + q.w / 2 < 0.34 ? 'a sinistra' : q.x + q.w / 2 > 0.66 ? 'a destra' : ''; return T(v) + (o ? ' ' + T(o) : ''); };
function disegnaEd(focus) {
  let el = $('occEd');
  if (!el) { el = document.createElement('div'); el.id = 'occEd'; el.className = 'occed'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'occT'); document.body.append(el); }
  const im = ed.img, Ex = E();
  const esami = Object.keys(Ex);
  const arg = (Ex[ed.ex] && Ex[ed.ex].u) || [];
  const proposti = im.rett.filter(q => q.proposto).length;
  el.innerHTML = `<div class="occin">
    <div class="row"><h2 id="occT">${H(T('Flashcard con immagine'))}</h2><span class="sp"></span><button type="button" class="btn" data-oa="chiudi">${H(T('Annulla'))}</button></div>
    <div class="row"><label class="small">${H(T('Esame'))} <select data-oe="ex">${esami.map(k => `<option value="${H(k)}"${k === ed.ex ? ' selected' : ''}>${H(Ex[k].n || k)}</option>`).join('')}</select></label>
      <label class="small">${H(T('Argomento'))} <select data-oe="uid"><option value="">—</option>${arg.map(u => `<option value="${H(u[2] || '')}"${u[2] && u[2] === ed.uid ? ' selected' : ''}>${H(u[0])}</option>`).join('')}</select></label></div>
    <label class="small blk">${H(T('Descrizione dell\'immagine (la legge lo screen reader)'))}<textarea data-oe="alt" rows="2">${H(im.alt)}</textarea></label>
    <fieldset class="row occmodo"><legend class="small">${H(T('Come si ripassa'))}</legend>
      <label class="small"><input type="radio" name="occModo" value="una"${im.modo === 'una' ? ' checked' : ''}> ${H(T('Copri una sola parte'))}</label>
      <label class="small"><input type="radio" name="occModo" value="tutte"${im.modo === 'tutte' ? ' checked' : ''}> ${H(T('Coprile tutte e chiedine una'))}</label></fieldset>
    <p class="small mut">${H(T('Trascina sull\'immagine per coprire una parte. Da tastiera: «Aggiungi un riquadro», poi le frecce per spostarlo, Maiuscole e frecce per cambiarne la misura, Canc per toglierlo.'))}</p>
    <div class="row"><button type="button" class="btn" data-oa="meno" aria-label="${H(T('Rimpicciolisci'))}">−</button><span class="small">${Math.round(ed.zoom * 100)}%</span><button type="button" class="btn" data-oa="piu" aria-label="${H(T('Ingrandisci'))}">+</button>
      <button type="button" class="btn" data-oa="agg">${H(T('Aggiungi un riquadro'))}</button>
      ${api() ? `<button type="button" class="btn" data-oa="proponi">${H(T('Proponi i riquadri dal testo'))}</button>` : ''}
      ${proposti ? `<button type="button" class="btn pri" data-oa="conferma">${H(T('Conferma i proposti'))} (${proposti})</button><button type="button" class="btn" data-oa="scarta">${H(T('Scarta i proposti'))}</button>` : ''}</div>
    <div class="occwrap"><div class="occst${ed.zoom > 1 ? ' zoom' : ''}"${ed.zoom > 1 ? ` style="width:${Math.round(ed.zoom * 100)}%;max-width:none"` : ''}><img src="${H(ed.src)}" alt="${H(im.alt || im.nome)}" draggable="false">
      ${im.rett.map((q, i) => `<div class="occr${q.proposto ? ' prop' : ''}${q.id === ed.sel ? ' sel' : ''}" tabindex="0" role="button" data-or="${q.id}" style="left:${q.x * 100}%;top:${q.y * 100}%;width:${q.w * 100}%;height:${q.h * 100}%" aria-label="${H(T('Riquadro'))} ${i + 1}, ${H(pos(q))}${q.r ? ': ' + H(q.r) : ''}${q.proposto ? ' (' + H(T('proposto')) + ')' : ''}"><span>${i + 1}</span></div>`).join('')}
    </div></div>
    <ol class="occl">${im.rett.map((q, i) => `<li${q.proposto ? ' class="prop"' : ''}><label class="small">${H(T('Riquadro'))} ${i + 1}${q.proposto ? ' · ' + H(T('proposto')) : ''} <input data-orr="${q.id}" value="${H(q.r)}" placeholder="${H(T('Che cosa c\'è sotto'))}"></label> <button type="button" class="lnk" data-ordel="${q.id}">${H(T('Togli'))}</button></li>`).join('')}</ol>
    <p id="occMsg" class="small" role="status"></p>
    <div class="row"><span class="sp"></span><button type="button" class="btn" data-oa="chiudi">${H(T('Annulla'))}</button><button type="button" class="btn pri" data-oa="salva">${H(T('Salva le carte'))}</button></div></div>`;
  if (focus) { const f = el.querySelector(focus); if (f) f.focus(); }
}
const msgEd = t => { const m = $('occMsg'); if (m) m.textContent = t; };
function nuovoRett(x, y, w, h) { const q = OCC.pulisciRett({ x, y, w, h, r: '' }); ed.img.rett.push(q); ed.sel = q.id; return q; }
async function salvaEd() {
  const im = ed.img;
  im.rett = im.rett.filter(q => !q.proposto);
  if (!im.rett.some(q => q.r)) { msgEd(T('Scrivi la risposta di almeno un riquadro.')); return; }
  if (!ed.ex) { msgEd(T('Scegli l\'esame.')); return; }
  const foto = await carica(ed.src);
  const p = riduci(foto, PIENA, 0.85), l = riduci(foto, LEGGERA, 0.7);
  im.w = p.w; im.h = p.h; im.l = l.src; im.ts = Date.now();
  const x = OCC.pulisci(im); if (!x) { msgEd(T('Immagine non valida.')); return; }
  if (!x.l && l.src.length >= 400000) msgEd(T('Immagine troppo pesante per il telefono: sul telefono si vede solo il testo.'));
  piene[x.id] = p.src;
  if (api()) { try { await api()('db/set', { path: 'immagini/' + x.id, data: { src: p.src } }); } catch (e) { /* resta la versione leggera */ } }
  let conti = null;
  PI.applica(st => { st.occImg = Object.assign({}, st.occImg || {}, { [x.id]: x }); const r = OCC.sincronizza(st.cards, x, ed.ex, ed.uid, PI.today(), domani()); st.cards = r.cards; conti = r.conti; });
  chiudi();
  const m = $('fcMsg'); if (m && conti) m.textContent = T('Carte con immagine salvate: # nuove, # aggiornate, # tolte.').replace('#', conti.nuove).replace('#', conti.aggiornate).replace('#', conti.tolte);
}
async function proponi() {
  msgEd(T('Cerco il testo nell\'immagine…'));
  try {
    const foto = await carica(ed.src), d = riduci(foto, PIENA, 0.85);
    const r = await api()('setup/riquadri', { data: d.src });
    if (!r.mac) { msgEd(T('Il riconoscimento del testo c\'è solo sul Mac.')); return; }
    const L = OCC.proponi(r.scritte);
    if (!L.length) { msgEd(T('Nessun testo leggibile nell\'immagine: disegna tu i riquadri.')); return; }
    ed.img.rett = ed.img.rett.filter(q => !q.proposto).concat(L).slice(0, OCC.MAX_RETT);
    disegnaEd(); msgEd(T('# riquadri proposti: controllali e conferma.').replace('#', L.length));
  } catch (e) { msgEd(T('Non riesco a leggere il testo dell\'immagine: disegna tu i riquadri.')); }
}

// disegno con il mouse o il dito; trascinamento di un riquadro
let tr = null;
document.addEventListener('pointerdown', e => {
  if (!ed) return;
  const st = e.target.closest && e.target.closest('#occEd .occst'); if (!st) return;
  const R = st.getBoundingClientRect(), fx = (e.clientX - R.left) / (R.width || 1), fy = (e.clientY - R.top) / (R.height || 1);
  const r = e.target.closest('.occr');
  if (r) { const q = ed.img.rett.find(x => x.id === r.dataset.or); ed.sel = q.id; tr = { muovi: q, x0: fx, y0: fy, qx: q.x, qy: q.y, R }; }
  else tr = { x0: fx, y0: fy, R };
  e.preventDefault();
});
document.addEventListener('pointermove', e => {
  if (!tr || !ed) return;
  const fx = (e.clientX - tr.R.left) / (tr.R.width || 1), fy = (e.clientY - tr.R.top) / (tr.R.height || 1);
  const el = $('occEd').querySelector(tr.muovi ? `[data-or="${tr.muovi.id}"]` : '.occtmp') || (() => { const d = document.createElement('div'); d.className = 'occr occtmp'; $('occEd').querySelector('.occst').append(d); return d; })();
  if (tr.muovi) { const q = OCC.pulisciRett(Object.assign({}, tr.muovi, { x: tr.qx + fx - tr.x0, y: tr.qy + fy - tr.y0 })); Object.assign(tr.muovi, { x: q.x, y: q.y }); el.style.left = q.x * 100 + '%'; el.style.top = q.y * 100 + '%'; }
  else { el.style.left = Math.min(fx, tr.x0) * 100 + '%'; el.style.top = Math.min(fy, tr.y0) * 100 + '%'; el.style.width = Math.abs(fx - tr.x0) * 100 + '%'; el.style.height = Math.abs(fy - tr.y0) * 100 + '%'; }
});
document.addEventListener('pointerup', e => {
  if (!tr || !ed) return;
  const fx = (e.clientX - tr.R.left) / (tr.R.width || 1), fy = (e.clientY - tr.R.top) / (tr.R.height || 1), t = tr; tr = null;
  if (t.muovi) { disegnaEd(`[data-or="${t.muovi.id}"]`); return; }
  const w = Math.abs(fx - t.x0), h = Math.abs(fy - t.y0);
  if (w > 0.015 && h > 0.015) { const q = nuovoRett(Math.min(fx, t.x0), Math.min(fy, t.y0), w, h); disegnaEd(`[data-orr="${q.id}"]`); }
  else disegnaEd();
});
document.addEventListener('keydown', e => {
  if (!ed) return;
  if (e.key === 'Escape' && $('occEd')) { e.preventDefault(); chiudi(); return; }
  const r = e.target.closest && e.target.closest('#occEd .occr'); if (!r) return;
  const i = ed.img.rett.findIndex(x => x.id === r.dataset.or); if (i < 0) return;
  const P = 0.01, k = { ArrowLeft: [-P, 0], ArrowRight: [P, 0], ArrowUp: [0, -P], ArrowDown: [0, P] }[e.key];
  if (k) { e.preventDefault(); ed.img.rett[i] = e.shiftKey ? OCC.ridimensiona(ed.img.rett[i], k[0], k[1]) : OCC.muovi(ed.img.rett[i], k[0], k[1]); ed.sel = ed.img.rett[i].id; disegnaEd(`[data-or="${ed.sel}"]`); return; }
  if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); ed.img.rett.splice(i, 1); ed.sel = null; disegnaEd('[data-oa="agg"]'); return; }
  if (e.key === 'Enter') { e.preventDefault(); const f = $('occEd').querySelector(`[data-orr="${r.dataset.or}"]`); if (f) f.focus(); }
});
document.addEventListener('input', e => {
  if (!ed || !e.target.closest || !e.target.closest('#occEd')) return;
  const t = e.target;
  if (t.dataset.orr) { const q = ed.img.rett.find(x => x.id === t.dataset.orr); if (q) q.r = t.value.slice(0, 300); }
  else if (t.dataset.oe === 'alt') ed.img.alt = t.value.slice(0, 500);
});
document.addEventListener('change', e => {
  if (!ed || !e.target.closest || !e.target.closest('#occEd')) return;
  const t = e.target;
  if (t.dataset.oe === 'ex') { ed.ex = t.value; ed.uid = ''; disegnaEd('[data-oe="ex"]'); }
  else if (t.dataset.oe === 'uid') ed.uid = t.value;
  else if (t.name === 'occModo') ed.img.modo = t.value;
});

/* ---------- ripasso ---------- */
function disegna(box, c, shown, k) {
  const im = (PI.st.occImg || {})[c.occ.img];
  if (!im) { box.append(document.createTextNode(c.q)); return; }
  if (!piene[im.id] && api()) piena(im.id).then(s => { if (s && PI.st.occImg[im.id]) { const x = box.querySelector(`img[data-occimg="${im.id}"]`); if (x) x.src = s; } });
  const R = im.rett.filter(q => !q.proposto && q.r), n = R.findIndex(q => q.id === c.occ.r), t = R[n];
  const src = srcDi(im);
  const fig = document.createElement('div'); fig.className = 'occfig';
  if (!src) { box.append(document.createTextNode(c.q)); return; }
  fig.innerHTML = `<div class="occwrap"><div class="occst"><img data-occimg="${H(im.id)}" src="${H(src)}" alt="${H(im.alt || im.nome)}">
    ${R.map((q, i) => (im.modo === 'tutte' || q.id === c.occ.r) ? `<div class="occc${q.id === c.occ.r ? ' occt' : ''}${q.id === c.occ.r && shown ? ' occv' : ''}" style="left:${q.x * 100}%;top:${q.y * 100}%;width:${q.w * 100}%;height:${q.h * 100}%" aria-hidden="true">${q.id === c.occ.r ? (shown ? H(q.r) : '?') : i + 1}</div>` : '').join('')}</div></div>
    <p class="small">${H(T('Che cosa c\'è sotto il riquadro evidenziato?'))}</p>
    <p class="occsr">${H(T('Immagine'))}: ${H(im.alt || im.nome)}. ${t ? H(T('Il riquadro da indovinare è')) + ' ' + H(pos(t)) + '.' : ''}</p>
    <div class="row"><button type="button" class="btn sm" data-occz="1" aria-pressed="false">${H(T('Ingrandisci'))}</button><button type="button" class="btn sm" data-occmod="${H(im.id)}">${H(T('Modifica l\'immagine'))}</button></div>`;
  box.append(fig);
}
document.addEventListener('click', e => {
  const z = e.target.closest && e.target.closest('[data-occz]');
  if (z) { const f = z.closest('.occfig'); const on = !f.classList.contains('big'); f.classList.toggle('big', on); z.setAttribute('aria-pressed', String(on)); return; }
  const m = e.target.closest && e.target.closest('[data-occmod]'); if (m) { modifica(m.dataset.occmod); return; }
  const a = e.target.closest && e.target.closest('#occEd [data-oa]');
  if (a && ed) {
    const x = a.dataset.oa;
    if (x === 'chiudi') chiudi();
    else if (x === 'salva') salvaEd();
    else if (x === 'agg') { const q = nuovoRett(0.4, 0.4, 0.2, 0.1); disegnaEd(`[data-or="${q.id}"]`); msgEd(T('Riquadro aggiunto al centro: spostalo con le frecce e scrivi la risposta.')); }
    else if (x === 'piu' || x === 'meno') { ed.zoom = Math.max(1, Math.min(3, ed.zoom + (x === 'piu' ? 0.5 : -0.5))); disegnaEd(`[data-oa="${x}"]`); }
    else if (x === 'proponi') proponi();
    else if (x === 'conferma') { ed.img.rett.forEach(q => { delete q.proposto; }); disegnaEd(); }
    else if (x === 'scarta') { ed.img.rett = ed.img.rett.filter(q => !q.proposto); disegnaEd(); }
    return;
  }
  const d = e.target.closest && e.target.closest('#occEd [data-ordel]');
  if (d && ed) { ed.img.rett = ed.img.rett.filter(q => q.id !== d.dataset.ordel); disegnaEd(); return; }
  // tavola dell'app → immagine
  const tv = e.target.closest && e.target.closest('[data-occtav]');
  if (tv) { daTavola(tv); return; }
  // lettore: modo ritaglio
  const rt = e.target.closest && e.target.closest('[data-occrit]');
  if (rt) { const on = rt.getAttribute('aria-pressed') !== 'true'; rt.setAttribute('aria-pressed', String(on)); document.documentElement.classList.toggle('occ-rit', on); const m = $('lnMsg'); if (m) m.textContent = on ? T('Trascina su una pagina per ritagliare la parte da usare.') : ''; }
});

/* ---------- ritaglio da una pagina del PDF ---------- */
let rit = null;
document.addEventListener('mousedown', e => {
  if (!document.documentElement.classList.contains('occ-rit')) return;
  const pg = e.target.closest && e.target.closest('#viewer .pg'); if (!pg || e.target.closest('button')) return;
  e.stopImmediatePropagation(); e.preventDefault();
  rit = { pg, r: pg.getBoundingClientRect(), x0: e.clientX, y0: e.clientY };
}, true);
document.addEventListener('mouseup', e => {
  if (!rit) return;
  e.stopImmediatePropagation();
  const { pg, r, x0, y0 } = rit; rit = null;
  const W = r.width || pg.offsetWidth || 1, Hh = r.height || pg.offsetHeight || 1;
  const box = { x: (Math.min(x0, e.clientX) - r.left) / W, y: (Math.min(y0, e.clientY) - r.top) / Hh, w: Math.abs(e.clientX - x0) / W, h: Math.abs(e.clientY - y0) / Hh };
  if (box.w < 0.02 || box.h < 0.02) return;
  ritaglia(pg, box);
}, true);
function ritaglia(pg, box) {
  const cv = pg.querySelector('canvas'); if (!cv) { const m = $('lnMsg'); if (m) m.textContent = T('Questa pagina non è ancora disegnata: scorri fin qui e riprova.'); return; }
  const p = OCC.ritaglio(box, cv.width, cv.height);
  const c = document.createElement('canvas'); c.width = p.w; c.height = p.h;
  try { c.getContext('2d').drawImage(cv, p.x, p.y, p.w, p.h, 0, 0, p.w, p.h); } catch (e) { /* niente */ }
  let src = ''; try { src = c.toDataURL('image/png'); } catch (e) { src = ''; }
  const rt = document.querySelector('[data-occrit]'); if (rt) rt.setAttribute('aria-pressed', 'false');
  document.documentElement.classList.remove('occ-rit');
  const v = window.GUIDA && window.GUIDA.vw, nome = v && v.path ? String(v.path()).split(/[\\/]/).pop() : '';
  apri({ src, w: p.w, h: p.h, fonte: 'pdf', nome: (nome ? nome + ', ' : '') + T('pagina') + ' ' + (pg.dataset.n || '') });
}

/* ---------- tavola dell'app → immagine ---------- */
function daTavola(b) {
  const svg = document.querySelector('#mOut svg.tavsvg'); if (!svg) return;
  const cl = svg.cloneNode(true), orig = svg.querySelectorAll('*'), copia = cl.querySelectorAll('*');
  orig.forEach((el, i) => { const cs = getComputedStyle(el); for (const p of ['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-linejoin', 'stroke-linecap', 'paint-order', 'text-anchor', 'dominant-baseline', 'font-size', 'font-family', 'font-weight', 'font-style', 'opacity', 'fill-opacity', 'stroke-opacity']) { const v = cs.getPropertyValue(p); if (v) copia[i].style.setProperty(p, v); } });
  const vb = (svg.getAttribute('viewBox') || '0 0 800 600').split(/\s+/).map(Number);
  cl.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  // misura vera (doppia, per scritte nitide) e sfondo bianco
  const k = Math.min(2, PIENA / Math.max(vb[2] || 800, vb[3] || 600));
  cl.setAttribute('width', Math.round((vb[2] || 800) * k)); cl.setAttribute('height', Math.round((vb[3] || 600) * k));
  cl.querySelectorAll('.pulses').forEach(g => g.remove());
  // l'immagine ha lo sfondo bianco: le scritte chiare del tema scuro diventano scure
  const chiaro = c => { const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(c || ''); return m && (0.299 * m[1] + 0.587 * m[2] + 0.114 * m[3]) > 170; };
  cl.querySelectorAll('text, tspan').forEach(t => { if (chiaro(t.style.getPropertyValue('fill'))) t.style.setProperty('fill', '#1d1533'); });
  const src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(cl));
  carica(src).then(im => { const d = riduci(im, PIENA, 0.9); apri({ src: d.src, w: vb[2] || d.w, h: vb[3] || d.h, fonte: 'tavola', nome: b.dataset.occtav || '', alt: svg.getAttribute('aria-label') || '' }); });
}
// il pulsante sotto ogni tavola aperta
new MutationObserver(() => { const o = $('mOut'); if (!o) return; const s = o.querySelector('svg.tavsvg'); if (s && !o.querySelector('[data-occtav]')) s.closest('.tavwrap') && s.closest('.tavwrap').insertAdjacentHTML('afterend', `<button type="button" class="btn sm" data-occtav="${H(s.getAttribute('aria-label') || '')}">${H(T('Flashcard da questa tavola'))}</button>`); }).observe(document.body, { childList: true, subtree: true });

/* ---------- pagina delle flashcard: immagine, Anki ---------- */
// sull'iPhone e sull'iPad Safari rende grigi i file con estensioni che non conosce (.apkg): lì si accetta ogni file
const iOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
function barra() {
  const add = $('fcAdd'); if (!add || $('occBar')) return;
  add.closest('.card').insertAdjacentHTML('beforeend', `<div id="occBar" class="occbar">
    <div class="row"><label class="btn">${H(T('Flashcard con immagine'))} <input type="file" accept="image/*" data-occfile="1" hidden></label>
      <label class="btn">${H(T('Importa da Anki'))} <input type="file"${iOS() ? '' : ' accept=".apkg,.colpkg,.txt,.tsv,.csv,text/plain"'} data-ankifile="1" hidden></label>
      <button type="button" class="btn" data-ankiapkg="1">${H(T('Esporta il mazzo per Anki (.apkg)'))}</button>
      <button type="button" class="btn" data-ankiesp="1">${H(T('Esporta come testo'))}</button></div>
    <div id="ankiPrev"></div><p id="ankiMsg" class="small" role="status"></p></div>`);
}
let imp = null;
function anteprima() {
  const el = $('ankiPrev'); if (!el) return;
  if (!imp) { el.innerHTML = ''; return; }
  const Ex = E(), nuove = imp.carte.filter(c => !c.doppione), dop = imp.carte.length - nuove.length;
  el.innerHTML = `<div class="card ankiprev"><b>${H(T('Anteprima'))}</b>
    <p class="small">${H(T('# carte nuove'))
      .replace('#', nuove.length)}${dop ? ' · ' + H(T('# doppioni saltati')).replace('#', dop) : ''}${imp.scartate ? ' · ' + H(T('# righe senza fronte o retro')).replace('#', imp.scartate) : ''}</p>
    ${imp.apkg ? `<p class="small">${[imp.occ.length ? H(T('# immagini coperte')).replace('#', imp.occ.length) : '', imp.nImg ? H(T('# carte con immagine')).replace('#', imp.nImg) : '', imp.nRip ? H(T('# carte già ripassate: tengono le date di Anki')).replace('#', imp.nRip) : ''].filter(Boolean).join(' · ')}</p>
      ${imp.avvisi.includes('forme') ? `<p class="small mut">${H(T('Alcune immagini coperte di Anki usano forme che Memoria non legge: restano fuori.'))}</p>` : ''}` : ''}
    <label class="small">${H(T('Esame'))} <select data-ankiex="1">${Object.keys(Ex).map(k => `<option value="${H(k)}"${k === imp.ex ? ' selected' : ''}>${H(Ex[k].n || k)}</option>`).join('')}</select></label>
    <ol class="small ankil">${imp.carte.slice(0, 30).map(c => `<li${c.doppione ? ' class="mut"' : ''}><b>${H(c.q)}</b> → ${H(c.a)}${c.doppione ? ' · ' + H(T('doppione')) : ''}</li>`).join('')}</ol>
    ${imp.carte.length > 30 ? `<p class="small mut">${H(T('… e altre #.')).replace('#', imp.carte.length - 30)}</p>` : ''}
    <div class="row"><button type="button" class="btn" data-ankino="1">${H(T('Annulla'))}</button><button type="button" class="btn pri" data-ankisi="1"${nuove.length || (imp.occ && imp.occ.length) ? '' : ' disabled'}>${H(T('Importa # carte')).replace('#', nuove.length + (imp.occ ? imp.occ.reduce((a, o) => a + o.carte.length, 0) : 0))}</button></div></div>`;
}
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.dataset && t.dataset.occfile && t.files && t.files[0]) {
    const f = t.files[0]; t.value = '';
    const src = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => ok(''); r.readAsDataURL(f); });
    if (!/^data:image\//.test(src)) { const m = $('fcMsg'); if (m) m.textContent = T('Questo file non è un\'immagine.'); return; }
    const im = await carica(src), d = riduci(im, PIENA, 0.85);
    apri({ src: d.src, w: d.w, h: d.h, fonte: 'file', nome: f.name.slice(0, 200) });
  }
  if (t.dataset && t.dataset.ankifile && t.files && t.files[0]) {
    const f = t.files[0]; t.value = '';
    if (/\.(apkg|colpkg)$/i.test(f.name)) { leggiApkg(f); return; }
    if (f.size > 20e6) { $('ankiMsg').textContent = T('File troppo grande.'); return; }
    const txt = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(String(r.result || '')); r.onerror = () => ok(''); r.readAsText(f, 'utf-8'); });
    const r = ANKI.leggi(txt);
    imp = { carte: ANKI.doppioni(r.carte, Object.values(PI.cardsAll())), scartate: r.scartate, ex: ($('fcEx') && $('fcEx').value) || Object.keys(E())[0] || '' };
    $('ankiMsg').textContent = r.carte.length ? '' : T('Nel file non ci sono carte con fronte e retro.');
    anteprima();
  }
  if (t.dataset && t.dataset.ankiex && imp) imp.ex = t.value;
});
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-ankisi],[data-ankino],[data-ankiesp],[data-ankiapkg]'); if (!b) return;
  if (b.dataset.ankiapkg) { b.disabled = true; esportaApkg().catch(() => { $('ankiMsg').textContent = T('Esportazione non riuscita.'); }).finally(() => { b.disabled = false; }); return; }
  if (b.dataset.ankino) { imp = null; anteprima(); return; }
  if (b.dataset.ankisi && imp && imp.apkg) { b.disabled = true; importaApkg().catch(() => { $('ankiMsg').textContent = T('Importazione non riuscita: il pacchetto non è leggibile.'); }); return; }
  if (b.dataset.ankisi && imp) {
    const L = imp.carte.filter(c => !c.doppione).map(c => ({ q: c.q, a: c.a, ex: imp.ex, u: null, tag: c.tag }));
    const k = PI.addCards(L); imp = null; anteprima();
    $('ankiMsg').textContent = T('# carte importate: le rivedi da domani.').replace('#', k.length);
    return;
  }
  if (b.dataset.ankiesp) {
    const Ex = E(), C = Object.values(PI.cardsAll()).filter(c => !c.occ);
    const out = ANKI.esporta(C.map(c => ({ q: c.q, a: c.a, tag: [...(c.tag || []), 'Memoria', Ex[c.ex] ? (Ex[c.ex].k || Ex[c.ex].n) : ''] })));
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([out], { type: 'text/plain;charset=utf-8' })); a.download = 'memoria-flashcard-anki.txt'; document.body.append(a); a.click(); a.remove();
    const n = Object.values(PI.cardsAll()).filter(c => c.occ).length;
    $('ankiMsg').textContent = T('# carte esportate per Anki.').replace('#', C.length) + (n ? ' ' + T('Le carte con immagine restano nell\'app.') : '');
  }
});

/* ---------- pacchetti di Anki (.apkg): mazzo intero con immagini e ripassi (logica in web/apkg.js) ---------- */
const APKG = window.APKG;
async function leggiApkg(f) {
  const m = $('ankiMsg');
  if (!APKG) { m.textContent = T('Importazione non riuscita: il pacchetto non è leggibile.'); return; }
  if (f.size > 300e6) { m.textContent = T('File troppo grande.'); return; }
  m.textContent = T('Lettura del mazzo…');
  try {
    const buf = f.arrayBuffer ? await f.arrayBuffer() : await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsArrayBuffer(f); });
    const r = await APKG.leggi(new Uint8Array(buf));
    const conImg = r.carte.filter(c => c.imgQ), senza = ANKI.doppioni(r.carte.filter(c => !c.imgQ), Object.values(PI.cardsAll()));
    const carte = [...senza, ...conImg.map(c => Object.assign({}, c, { doppione: false }))];
    imp = { apkg: true, carte, occ: r.occlusioni.filter(o => o.img && r.immagini[o.img]), immagini: r.immagini, avvisi: r.avvisi, scartate: 0,
      nImg: carte.filter(c => !c.doppione && (c.imgQ || c.imgA)).length, nRip: carte.filter(c => !c.doppione && c.due).length + r.occlusioni.reduce((a, o) => a + o.carte.filter(x => x.due).length, 0),
      ex: ($('fcEx') && $('fcEx').value) || Object.keys(E())[0] || '' };
    m.textContent = carte.length || imp.occ.length ? '' : T('Nel mazzo non ci sono carte da importare.');
    anteprima();
  } catch (e) { imp = null; anteprima(); m.textContent = T('Importazione non riuscita: il pacchetto non è leggibile.'); }
}
// un'immagine del pacchetto diventa un'immagine di Memoria (intera sul computer, leggera nel piano)
async function immagineDa(nome, dati, extra) {
  const src = APKG.dataUrl(dati), foto = await carica(src);
  const p = riduci(foto, PIENA, 0.85), l = riduci(foto, LEGGERA, 0.7);
  const x = OCC.pulisci(Object.assign({ id: OCC.nuovoId(), alt: '', w: p.w, h: p.h, fonte: 'file', nome: String(nome).slice(0, 200), modo: 'una', rett: [], creata: PI.today(), ts: Date.now(), l: l.src }, extra ? extra(foto) : {}));
  if (!x) return null;
  piene[x.id] = p.src;
  if (api()) { try { await api()('db/set', { path: 'immagini/' + x.id, data: { src: p.src } }); } catch (e) { /* resta la versione leggera */ } }
  return x;
}
async function importaApkg() {
  const I = imp, oggi = PI.today(), m = $('ankiMsg');
  m.textContent = T('Importazione…');
  const nuove = I.carte.filter(c => !c.doppione), immagini = {}, occ = [];
  for (const n of new Set(nuove.flatMap(c => [c.imgQ, c.imgA]).filter(Boolean))) if (I.immagini[n]) immagini[n] = await immagineDa(n, I.immagini[n]);
  for (const o of I.occ) {
    let P = [];
    const x = await immagineDa(o.img, I.immagini[o.img], foto => {
      const rr = APKG.riquadri(o, foto.naturalWidth || foto.width, foto.naturalHeight || foto.height);
      P = rr.rett.map(q => ({ n: q.n, q: OCC.pulisciRett({ x: q.x, y: q.y, w: q.w, h: q.h, r: (o.titolo ? o.titolo + ' · ' : '') + T('parte') + ' ' + q.n }) })).filter(p => p.q).slice(0, OCC.MAX_RETT);
      return { alt: o.titolo || '', modo: rr.modo, rett: P.map(p => p.q) };
    });
    if (x && x.rett.length) occ.push({ x, n: P.map(p => p.n), o });
  }
  const L = nuove.map(c => ({ q: c.q, a: c.a, ex: I.ex, u: null, tag: c.tag }));
  const chiavi = PI.addCards(L);
  let tot = chiavi.length;
  PI.applica(st => {
    const log = [];
    chiavi.forEach((k, i) => {
      const c = nuove[i], d = st.cards[k]; if (!d) return;
      Object.assign(d, APKG.campi(c, oggi));
      const fq = c.imgQ && immagini[c.imgQ], fa = c.imgA && immagini[c.imgA];
      if (fq || fa) d.fig = Object.assign({}, fq ? { q: fq.id } : {}, fa ? { a: fa.id } : {});
      for (const x of c.log || []) log.push({ k, d: x.d, g: x.g, iv: x.iv });
    });
    const imgs = {}; for (const v of Object.values(immagini)) if (v) imgs[v.id] = v;
    for (const { x, n, o } of occ) {
      imgs[x.id] = x;
      const r = OCC.sincronizza(st.cards, x, I.ex, '', oggi, domani()); st.cards = r.cards; tot += r.conti.nuove;
      x.rett.forEach((q, i) => {
        const k = OCC.chiave(x.id, q.id), s = o.carte.find(c => c.n === n[i]); if (!st.cards[k] || !s) return;
        Object.assign(st.cards[k], APKG.campi(s, oggi), { at: oggi });
        for (const y of s.log || []) log.push({ k, d: y.d, g: y.g, iv: y.iv });
      });
    }
    st.occImg = Object.assign({}, st.occImg || {}, imgs);
    if (log.length && window.RIPASSO) st.ripLog = window.RIPASSO.unisciLog(st.ripLog, log);
  });
  imp = null; anteprima();
  m.textContent = T('# carte importate da Anki, con le date di ripasso.').replace('#', tot);
}
async function esportaApkg() {
  const m = $('ankiMsg'), Ex = E(), C = PI.cardsAll(), occImg = PI.st.occImg || {};
  m.textContent = T('Preparazione del mazzo…');
  const L = APKG.daMemoria(C, PI.st.ripLog, ex => Ex[ex] ? (Ex[ex].n || Ex[ex].k || ex) : ''), immagini = {};
  const file = async id => {
    const im = occImg[id]; if (!im) return '';
    const d = APKG.daDataUrl((await piena(id)) || im.l); if (!d) return '';
    const n = 'memoria-' + id + (/png/.test(d.mime) ? '.png' : /webp/.test(d.mime) ? '.webp' : '.jpg');
    immagini[n] = d.dati; return n;
  };
  for (const c of L) {
    const o = C[c.k];
    if (o.occ) {
      const im = occImg[o.occ.img], R = im ? im.rett.filter(q => !q.proposto && q.r) : [], i = R.findIndex(q => q.id === o.occ.r), n = i >= 0 && await file(o.occ.img);
      if (n) c.occ = { img: n, rett: R, i, modo: im.modo };
    }
    if (o.fig) { if (o.fig.q) c.imgQ = await file(o.fig.q); if (o.fig.a) c.imgA = await file(o.fig.a); }
  }
  const b = APKG.scrivi(L, immagini, PI.today(), { mazzo: 'Memoria' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([b], { type: 'application/octet-stream' })); a.download = 'memoria-flashcard.apkg'; document.body.append(a); a.click(); a.remove();
  m.textContent = T('# carte esportate per Anki, con immagini e date di ripasso.').replace('#', L.length);
}
// carta importata con un'immagine sul fronte o sul retro
function figura(box, c, shown) {
  const I = PI.st.occImg || {};
  const fig = (id, testo) => {
    const im = I[id]; if (!im) return;
    const src = srcDi(im); if (!src && !api()) return;
    const d = document.createElement('div'); d.className = 'occfig';
    d.innerHTML = `<div class="occwrap"><div class="occst"><img data-occimg="${H(im.id)}" src="${H(src)}" alt="${H(im.alt || im.nome || testo || T('Immagine'))}"></div></div>`;
    box.append(d);
    if (!piene[im.id] && api()) piena(im.id).then(s => { const x = s && d.querySelector('img'); if (x) x.src = s; });
  };
  if (c.fig.q) fig(c.fig.q, c.q);
  if (c.q && c.q !== '[immagine]') box.append(document.createTextNode(c.q));
  if (shown && c.fig.a) fig(c.fig.a, c.a);
}
barra();
window.OCCUI = { figura, disegna, apri, modifica, ritaglia, ed: () => ed, anteprima: () => imp };
})();
