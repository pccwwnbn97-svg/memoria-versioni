/* Zoom vero (docs/STRUTTURA.md, «Zoom»): un componente solo per il lettore, le immagini, l'Atlante, i Meccanismi, le flashcard con
   immagine e la mappa. Pizzico (trackpad e telefono), Cmd o Ctrl con la rotella, Cmd + − 0, trascinare per spostarsi.
   ZOOM.su(el, o) → { z, vai(z, x, y), adatta('largo'|'intera'|'cento'), mostra() }. Si ingrandisce sempre dove c'è il puntatore.
     o.applica(z)        mette la misura nuova (el scorre); o.pezzi = selettore dei pezzi da tenere fermi sotto il puntatore
     o.scala / o.sposta  al posto di applica, per i disegni che non scorrono (ZOOM.disegno: la finestra di un SVG)
     o.largo(), o.intera() misure adatte; o.min, o.max; o.fermo(target) = lì non si trascina; o.fine(z) a gesto finito;
     o.dito: false = un dito solo non sposta (l'editor degli schemi lo usa per le forme)
   Lo zoom del contenuto non tocca quello dell'app: i tasti si fermano qui solo se il puntatore o il fuoco sono sul contenuto. */
(() => {
const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t), H = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const MIN = 0.25, MAX = 5, su = new WeakMap(); let ultimo = null;
const dentro = (z, o) => Math.max(o.min || MIN, Math.min(o.max || MAX, z));
// un passo dei pulsanti: misure tonde, sempre le stesse
const PASSI = [0.25, 0.33, 0.5, 0.67, 0.8, 1, 1.25, 1.5, 2, 2.5, 3, 4, 5], passo = (z, v) => (v > 0 ? PASSI.find(p => p > z * 1.01) || MAX : [...PASSI].reverse().find(p => p < z * 0.99) || MIN);
const rootDi = el => el.closest('[data-zroot]') || el.parentElement;
// una finestra (x, y, w, h) su un disegno grande W×H: si ingrandisce tenendo fermo il punto fx, fy; non esce dal disegno
function finestra(v, k, fx, fy, D) { const w = Math.min(D.w, v.w / k), h = Math.min(D.h, v.h / k), r = { w, h, x: v.x + (v.w - w) * fx, y: v.y + (v.h - h) * fy }; r.x = D.x + Math.max(0, Math.min(D.w - w, r.x - D.x)); r.y = D.y + Math.max(0, Math.min(D.h - h, r.y - D.y)); return r; }

function zoom(el, o) {
  const gia = su.get(el); if (gia) { gia.o = o; gia.z = o.z || 1; mostra(gia); return gia; }
  const I = { el, o, z: o.z || 1, vai, adatta, mostra: () => mostra(I) }; su.set(el, I); el.dataset.zoom = '1';
  let tf = 0;
  const fine = () => { clearTimeout(tf); tf = setTimeout(() => { if (I.o.fine) I.o.fine(I.z); }, 180); };
  function vai(z, cx, cy) {
    z = dentro(+z || 1, I.o); const r = el.getBoundingClientRect(); if (cx == null) { cx = r.left + r.width / 2; cy = r.top + r.height / 2; }
    const k = z / I.z;
    if (I.o.scala) { I.z = z; I.o.scala(z, r.width ? (cx - r.left) / r.width : .5, r.height ? (cy - r.top) / r.height : .5, k); }
    else {
      const P = I.o.pezzi ? [...el.querySelectorAll(I.o.pezzi)] : []; let a = P.find(p => { const q = p.getBoundingClientRect(); return q.bottom >= cy; }) || P[P.length - 1] || el.firstElementChild; if (!a) { I.z = z; I.o.applica(z); return z; }
      const q = a.getBoundingClientRect(), fx = q.width ? (cx - q.left) / q.width : 0, fy = q.height ? (cy - q.top) / q.height : 0;
      I.z = z; I.o.applica(z); const n = a.getBoundingClientRect(); el.scrollLeft += n.left + fx * n.width - cx; el.scrollTop += n.top + fy * n.height - cy;
    }
    mostra(I); fine(); if (I.o.cambiato) I.o.cambiato(z); return z;
  }
  function adatta(c) { const f = { largo: I.o.largo, intera: I.o.intera || I.o.largo }[c]; vai((f && f()) || 1); if (c === 'intera' && !I.o.scala && I.o.pezzi == null) { el.scrollLeft = 0; el.scrollTop = 0; } }
  const sposta = (dx, dy) => { if (I.o.sposta) I.o.sposta(dx, dy); else { el.scrollLeft -= dx; el.scrollTop -= dy; } };
  // pizzico sul trackpad = rotella con Ctrl; Cmd con la rotella
  el.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); e.stopPropagation(); const d = Math.max(-40, Math.min(40, e.deltaY * (e.deltaMode ? 16 : 1))); vai(I.z * Math.exp(-d * 0.01), e.clientX, e.clientY); }, { passive: false });
  for (const g of ['gesturestart', 'gesturechange']) el.addEventListener(g, e => e.preventDefault(), { passive: false });
  // due dita: avvicinano e spostano insieme; un dito sposta solo nei disegni che non scorrono, da ingranditi
  let p2 = null, p1 = null; const due = t => ({ d: Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY), x: (t[0].clientX + t[1].clientX) / 2, y: (t[0].clientY + t[1].clientY) / 2 });
  el.addEventListener('touchstart', e => { if (e.touches.length === 2) { p2 = Object.assign(due(e.touches), { z: I.z }); p1 = null; e.preventDefault(); } else if (e.touches.length === 1 && I.o.sposta && I.o.dito !== false && I.z > 1.01) p1 = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }, { passive: false });
  el.addEventListener('touchmove', e => {
    if (p2 && e.touches.length === 2) { e.preventDefault(); const n = due(e.touches); sposta(n.x - p2.x, n.y - p2.y); p2.x = n.x; p2.y = n.y; vai(p2.z * n.d / Math.max(10, p2.d), n.x, n.y); }
    else if (p1 && e.touches.length === 1) { e.preventDefault(); const t = e.touches[0]; sposta(t.clientX - p1.x, t.clientY - p1.y); p1 = { x: t.clientX, y: t.clientY }; }
  }, { passive: false });
  const via = e => { if (e.touches.length < 2) p2 = null; if (!e.touches.length) p1 = null; }; el.addEventListener('touchend', via); el.addEventListener('touchcancel', via);
  // trascinare col mouse: si parte dopo pochi passi, così un clic resta un clic
  el.addEventListener('pointerdown', e => {
    ultimo = I; if (e.pointerType !== 'mouse' || (e.button !== 0 && e.button !== 1) || e.target.closest('button,a,input,select,textarea,summary,label,audio,video') || (e.button === 0 && I.o.fermo && I.o.fermo(e.target))) return;
    if (I.o.sposta ? I.z <= 1.01 && !I.o.sempre : el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1) return;
    let x = e.clientX, y = e.clientY, mosso = false; const x0 = x, y0 = y; if (e.button === 1) e.preventDefault();
    const mv = ev => { if (!mosso && Math.abs(ev.clientX - x0) + Math.abs(ev.clientY - y0) < 5) return; if (!mosso) { mosso = true; el.classList.add('zm-tira'); const s = window.getSelection && window.getSelection(); if (s && s.removeAllRanges) s.removeAllRanges(); } ev.preventDefault(); sposta(ev.clientX - x, ev.clientY - y); x = ev.clientX; y = ev.clientY; };
    const fin = () => { window.removeEventListener('pointermove', mv, true); window.removeEventListener('pointerup', fin, true); window.removeEventListener('pointercancel', fin, true); el.classList.remove('zm-tira'); if (mosso) { const no = ev => { ev.stopPropagation(); ev.preventDefault(); }; window.addEventListener('click', no, { capture: true, once: true }); setTimeout(() => window.removeEventListener('click', no, true), 60); if (I.o.fine) fine(); } };
    window.addEventListener('pointermove', mv, true); window.addEventListener('pointerup', fin, true); window.addEventListener('pointercancel', fin, true);
  });
  el.addEventListener('dblclick', e => { if (I.o.doppio === false || (I.o.fermo && I.o.fermo(e.target))) return; if (I.o.doppio) { I.o.doppio(e, I); return; } pieno(rootDi(el), I); });
  mostra(I); return I;
}
function mostra(I) { const r = rootDi(I.el); if (!r) return; const c = r.querySelector('[data-zm=cento]'); if (c) { const t = Math.round(I.z * 100) + '%'; if (c.textContent !== t) c.textContent = t; } const p = r.querySelector('[data-zm=pieno]'); if (p) p.setAttribute('aria-pressed', String(r.classList.contains('zm-pieno'))); }
// riempie lo schermo e poi torna com'era
function pieno(r, I) {
  if (!r) return; const on = !r.classList.contains('zm-pieno'); r.classList.toggle('zm-pieno', on); document.documentElement.classList.toggle('zm-chiuso', on);
  if (on) { r._prima = { z: I.z, l: I.el.scrollLeft, t: I.el.scrollTop }; if (I.o.misura) I.o.misura(); I.adatta('intera'); } else { if (I.o.misura) I.o.misura(); const p = r._prima || { z: 1 }; I.vai(p.z); I.el.scrollLeft = p.l || 0; I.el.scrollTop = p.t || 0; }
  mostra(I);
}
const barra = o => { o = o || {}; const b = (k, t, l) => `<button type="button" class="btn sm" data-zm="${k}" title="${H(T(t))}" aria-label="${H(T(t))}">${l}</button>`; return `<span class="zmb" role="group" aria-label="${H(T('Ingrandimento'))}">${b('meno', 'Rimpicciolisci', '−')}<button type="button" class="btn sm zmc" data-zm="cento" title="${H(T('Torna al 100%'))}" aria-live="polite">100%</button>${b('piu', 'Ingrandisci', '+')}${o.misure ? `<button type="button" class="btn sm" data-zm="largo">${H(T('Larghezza della pagina'))}</button><button type="button" class="btn sm" data-zm="intera">${H(T('Pagina intera'))}</button>` : ''}${o.pieno === false ? '' : b('pieno', 'Riempi lo schermo', '⤢')}</span>`; };
const diRoot = r => { const e = r && r.querySelector('[data-zoom]'); return e && su.get(e); };
function comando(I, k) { if (k === 'piu' || k === 'meno') I.vai(passo(I.z, k === 'piu' ? 1 : -1)); else if (k === 'cento') I.vai(1); else if (k === 'pieno') pieno(rootDi(I.el), I); else I.adatta(k); }
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-zm]'), I = b && diRoot(b.closest('[data-zroot]')); if (I) { e.preventDefault(); comando(I, b.dataset.zm); } });
document.addEventListener('pointerover', e => { const el = e.target.closest && e.target.closest('[data-zoom]'); ultimo = el ? su.get(el) || null : e.target.closest && e.target.closest('[data-zroot]') ? ultimo : null; }, { passive: true });
const visto = I => I && document.contains(I.el) && (!I.el.checkVisibility || I.el.checkVisibility()) && !I.el.closest('[hidden]');
// i tasti: il contenuto sotto il puntatore o col fuoco, poi il lettore aperto; altrimenti è lo zoom dell'app
document.addEventListener('keydown', e => {
  const P = document.querySelector('.zm-pieno'); if (e.key === 'Escape' && P) { const I = diRoot(P); e.preventDefault(); e.stopImmediatePropagation(); if (P.classList.contains('zfig')) P._chiudi(); else if (I) pieno(P, I); return; }
  if (!(e.metaKey || e.ctrlKey) || e.altKey || !['+', '=', '-', '_', '0'].includes(e.key)) return;
  const a = document.activeElement, r = a && a.closest && a.closest('[data-zroot]'), f = [P && diRoot(P), visto(ultimo) && ultimo, r && diRoot(r), ...[...document.querySelectorAll('[data-zsempre] [data-zoom]')].map(x => su.get(x))].find(visto); if (!f) return;
  e.preventDefault(); e.stopPropagation(); if (f.o.tasto) return f.o.tasto(e.key === '0' ? 0 : '-_'.includes(e.key) ? -1 : 1); if (e.key === '0') comando(f, 'cento'); else comando(f, '-_'.includes(e.key) ? 'meno' : 'piu');
}, true);

// un'immagine o un blocco largo quanto serve, dentro un riquadro che scorre: blocco = l'elemento a cui dare la misura
function immagine(el, blocco, o) {
  o = o || {}; const nat = () => o.nat ? o.nat() : (() => { const im = blocco.matches('img') ? blocco : blocco.querySelector('img'); return im && im.naturalWidth ? [im.naturalWidth, im.naturalHeight] : null; })();
  const spazio = () => { const c = getComputedStyle(el); return [el.clientWidth - (parseFloat(c.paddingLeft) || 0) - (parseFloat(c.paddingRight) || 0), (o.alto && !el.closest('.zm-pieno') ? o.alto() : el.clientHeight - (parseFloat(c.paddingTop) || 0) - (parseFloat(c.paddingBottom) || 0))]; };
  // 100% = com'è da sola: tutta dentro il riquadro, mai più grande del vero
  const base = () => { const n = nat(), [w, h] = spazio(); if (!n || !(w > 0)) return 0; if (o.base === 'ferma') return n[0]; return Math.min(w, n[0], o.alto || o.dentro ? h * n[0] / n[1] : Infinity); };
  let B = 0; const mis = z => { B = B || base(); if (!B) return; if (!o.alto && o.base === 'ferma') { if (!el.style.maxHeight) el._alto = el.clientHeight; el.style.maxHeight = z > 1.01 && el._alto && !el.closest('.zm-pieno') ? el._alto + 'px' : ''; el.style.overflow = 'auto'; } blocco.style.width = Math.round(B * z) + 'px'; blocco.style.maxWidth = 'none'; blocco.style.maxHeight = 'none'; blocco.style.minWidth = '0'; blocco.classList.add('zm-mis'); };
  return zoom(el, Object.assign({ applica: mis, misura: () => { B = 0; }, largo: () => { B = B || base(); return B ? spazio()[0] / B : 1; }, intera: () => { B = B || base(); const n = nat(), [w, h] = spazio(); return B && n ? Math.min(w, h * n[0] / n[1]) / B : 1; } }, o));
}
// un disegno (SVG) in una finestra ferma: si muove la parte che si vede, la pagina non cambia e non nasce un secondo scorrimento
function disegno(el, svg, o) {
  const t = (svg.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number); if (t.length !== 4) return null; const D = { x: t[0], y: t[1], w: t[2], h: t[3] }; let v = Object.assign({}, D);
  const metti = () => svg.setAttribute('viewBox', [v.x, v.y, v.w, v.h].map(n => Math.round(n * 100) / 100).join(' '));
  return zoom(el, Object.assign({ min: 1, scala: (z, fx, fy) => { v = finestra(v, v.w * z / D.w, fx, fy, D); metti(); }, sposta: (dx, dy) => { const r = svg.getBoundingClientRect(), k = r.width && r.height ? Math.max(v.w / r.width, v.h / r.height) : 1; v = finestra(Object.assign({}, v, { x: v.x - dx * k, y: v.y - dy * k }), 1, 0, 0, D); metti(); } }, o));
}
// una figura da sola, a tutto schermo: doppio clic, Esc o ✕ per tornare
function figura(src, alt) {
  const d = document.createElement('div'), da = document.activeElement; d.className = 'zfig zm-pieno'; d.dataset.zroot = '1'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', alt || T('Figura'));
  d.innerHTML = `<div class="zfb">${barra({ pieno: false })}<button type="button" class="btn sm" data-zx="1" aria-label="${H(T('Chiudi'))}">✕</button></div><div class="zfs" tabindex="0"><img alt="${H(alt || '')}" src="${H(src)}" draggable="false"></div>`;
  d._chiudi = () => { d.remove(); document.documentElement.classList.remove('zm-chiuso'); if (da && da.focus) da.focus({ preventScroll: true }); };
  document.body.appendChild(d); document.documentElement.classList.add('zm-chiuso'); const im = d.querySelector('img'), sc = d.querySelector('.zfs'), I = immagine(sc, im, { dentro: true, doppio: () => d._chiudi() }), via = () => { I.o.misura(); I.adatta('intera'); I.o.misura(); };
  if (im.complete && im.naturalWidth) via(); else im.onload = via; d.querySelector('[data-zx]').onclick = () => d._chiudi(); sc.focus({ preventScroll: true }); return d;
}
window.ZOOM = { su: zoom, immagine, disegno, figura, barra, passo, finestra, di: el => su.get(el), pieno: el => { const I = su.get(el); if (I) pieno(rootDi(el), I); }, MIN, MAX };
})();
