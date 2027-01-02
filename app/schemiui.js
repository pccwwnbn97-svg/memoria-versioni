/* Schemi nella pagina (logica in web/schemi.js, docs/STRUTTURA.md «Schemi»): l'elenco (#schemi) e l'editor (#schemi/<codice>).
   - Gli elementi non si cambiano mai, si sostituiscono: Annulla tiene gli elenchi di prima, e sullo schermo si ridisegna solo quello
     che è diverso. Così resta fluido con centinaia di forme.
   - Un posto solo per cambiare lo schema: fai(L, piu). Annulla, salvataggio, disposizione automatica, elenco partono da lì.
   - Mouse, dito, penna e tastiera passano dagli stessi comandi: COMANDI per i pulsanti, tasti() per la tastiera. */
(() => {
const PI = window.PIANO, LAB = window.LAB, SC = window.SCHEMI, MI = window.MIEI; if (!PI || !LAB || !SC || !MI) return;
const $ = i => document.getElementById(i), H = LAB.H, T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t), dice = t => window.ALBERO && window.ALBERO.dice(T(t));
const nid = () => 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), M = () => (PI.st.miei || (PI.st.miei = MI.vuoto())), tutti = () => M().schemi || (M().schemi = {});
const vivi = () => Object.entries(tutti()).filter(([, v]) => v && !v.via), TP = () => window.SCHEMITIPI;
const voci = () => (window.DATI ? window.DATI.voci() : []).map(v => [v.k, v.x.n]).concat(PI.lavori.tutti().map(v => [v.id, v.n])), nomeEx = k => (voci().find(v => v[0] === k) || [])[1] || '';
const scuro = () => { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : !!(window.matchMedia && window.matchMedia('(prefers-color-scheme:dark)').matches); }, tema = () => (scuro() ? 'scuro' : 'chiaro');
const mac = /Mac|iPhone|iPad/.test(navigator.platform || ''), CMD = mac ? '⌘' : 'Ctrl+';

/* ---------- misurare il testo: una volta sola per parola e carattere ---------- */
let cx = null; const mem = new Map();
const mis = (t, f) => { const k = f + '|' + t; let n = mem.get(k); if (n == null) { if (!cx) cx = document.createElement('canvas').getContext('2d'); cx.font = f; const m = cx.measureText(t); n = m && m.width > 0 ? m.width : SC.stima(t, f); if (mem.size > 2e4) mem.clear(); mem.set(k, n); } return n; };
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { mem.clear(); if (A) { A.nodi.clear(); disegna(); } });

/* ---------- le immagini: nella memoria dell'app, qui solo l'indirizzo per mostrarle ---------- */
const IMG = new Map(), img = p => { if (/^tb:/.test(p)) return window.TABELLESTUDIO ? window.TABELLESTUDIO.disegno(p.slice(3)) : ''; const v = IMG.get(p); if (v) return v.u || ''; IMG.set(p, {}); if (window.ARRIVO && window.ARRIVO.immagine) window.ARRIVO.immagine(p).then(u => { IMG.set(p, { u: u || '' }); if (u && A) { for (const e of A.s.L) if (e.p === p) A.nodi.delete(e.id); disegna(); } if (u) document.querySelectorAll('.skmini').forEach(x => x.dataset.skmini && miniatura(x)); }).catch(() => {}); return ''; };

/* ---------- lo stato dell'editor ---------- */
let A = null;   // { id, s, sel: Set, v: {x,y,z}, su: [annulla], giu: [ripeti], str: strumento, nodi: Map, ui }
let APP = [];   // copiato, anche da uno schema all'altro
const box = () => $('skBox'), cv = () => A && A.ui.cv, px = n => n / A.v.z;
const F = () => SC.mappa(A.s.L), di = id => A.s.L.find(e => e.id === id), scelti = () => A.s.L.filter(e => A.sel.has(e.id));
const foto = () => ({ L: A.s.L, tipo: A.s.tipo, auto: A.s.auto, dir: A.s.dir, cer: A.s.cer, gri: A.s.gri, sel: new Set(A.sel) });
// l'unico posto che cambia lo schema. o: { sel, unisci: 'nome' (più ritocchi uguali di fila = un passo solo), stato: {…}, libero: 1 = non risistemare }
function fai(L, o) {
  o = o || {}; const p = foto(); let N = L; if (o.stato) Object.assign(A.s, o.stato); if (A.s.auto && TP() && !o.libero) N = TP().disponi(Object.assign({}, A.s, { L }), mis);
  if (N.length > SC.MAXEL) { dice('Questo schema è arrivato al limite: dividilo in due.'); return false; }
  if (o.prima) p.L = o.prima; if (!(o.unisci && A.ult === o.unisci && Date.now() - A.ultT < 1500)) { A.su.push(p); if (A.su.length > 3000) A.su.shift(); } A.ult = o.unisci || ''; A.ultT = Date.now(); A.giu = [];
  A.s.L = N; if (o.sel) A.sel = new Set(o.sel); A.sel = new Set([...A.sel].filter(id => N.some(e => e.id === id))); dopo(); return true;
}
function torna(da, a) { if (!A[da].length) return; A[a].push(foto()); const p = A[da].pop(); A.s.L = p.L; for (const k of ['tipo', 'auto', 'dir', 'cer', 'gri']) { if (p[k] == null) delete A.s[k]; else A.s[k] = p[k]; } A.sel = new Set([...p.sel].filter(id => p.L.some(e => e.id === id))); A.ult = ''; dopo(); dice(da === 'su' ? 'Annullato.' : 'Ripetuto.'); }
let tS = 0;
function dopo() { disegna(); pannello(); barra(); clearTimeout(tS); tS = setTimeout(salva, 600); const s = A.ui.sal; if (s) s.textContent = ''; }
function salva() { clearTimeout(tS); tS = 0; if (!A) return; const v = tutti()[A.id]; if (!v || v.via) return; const s = A.s; tutti()[A.id] = Object.assign({}, v, s, { L: s.L, at: PI.today(), ts: Date.now() }); A.ts = tutti()[A.id].ts; for (const k of ['dir', 'cer', 'gri']) if (s[k] == null) delete tutti()[A.id][k]; PI.save(); if (A.ui.sal) A.ui.sal.textContent = T('Salvato.'); if (window.ALBERO) window.ALBERO.disegna(); window.dispatchEvent(new Event('schema')); }

/* ---------- disegnare solo il diverso ---------- */
const NS = 'http://www.w3.org/2000/svg';
function disegna() {
  if (!A) return; const L = A.s.L, x = { tema: tema(), mis, img, F: F(), pieghe: SC.pieghe(L), muto: A.scr ? new Set([A.scr.id]) : null }, g = A.ui.gl, N = A.nodi, visti = new Set(); let prec = null;
  if (A.tema !== x.tema) { A.tema = x.tema; N.clear(); g.textContent = ''; }
  for (const e of L) {
    visti.add(e.id); const a = e.k === 'l' ? x.F.get(e.da) : null, b = e.k === 'l' ? x.F.get(e.a) : null, pg = x.pieghe.get(e.id) || 0, mu = x.muto && x.muto.has(e.id); let n = N.get(e.id);
    if (!n || n.e !== e || n.a !== a || n.b !== b || n.pg !== pg || n.mu !== mu) { const el = n ? n.el : document.createElementNS(NS, 'g'); if (!n) el.setAttribute('data-i', e.id); el.innerHTML = (e.k === 'l' ? tocca(e, x, pg) : '') + SC.svgDi(e, x) + (e.al ? segno(e) : ''); n = { e, a, b, pg, mu, el }; N.set(e.id, n); }
    if (prec ? prec.nextSibling !== n.el : g.firstChild !== n.el) g.insertBefore(n.el, prec ? prec.nextSibling : g.firstChild); prec = n.el;
  }
  for (const [id, n] of N) if (!visti.has(id)) { n.el.remove(); N.delete(id); }
  griglia(); contorni(); A.ui.vuoto.hidden = L.length > 0;
}
// una riga larga e trasparente: prendere una freccia non chiede precisione
function tocca(e, x, pg) { const g = SC.freccia(e, x.F, pg); if (!g) return ''; const f = a => a[0].toFixed(1) + ' ' + a[1].toFixed(1); return `<path class="sktoc" d="${g.che === 'q' ? `M${f(g.p)}Q${f(g.c)} ${f(g.q)}` : g.che === 'c' ? `M${f(g.p)}C${f(g.c)} ${f(g.c2)} ${f(g.q)}` : 'M' + (g.P || [g.p, g.q]).map(f).join('L')}"/>`; }
const segno = e => `<g class="sklk" data-sklk="1"><circle cx="${e.x + e.w - 4}" cy="${e.y + 4}" r="9"/><path d="M${e.x + e.w - 7.5} ${e.y + 7.5}l7 -7m-5 0h5v5"/></g>`;
function griglia() { const z = A.v.z, on = A.s.gri !== 0, r = A.ui.gr; r.style.display = on ? '' : 'none'; if (on) { const p = z < .35 ? 100 : 20; A.ui.pat.setAttribute('width', p); A.ui.pat.setAttribute('height', p); A.ui.pat.innerHTML = `<circle cx="1" cy="1" r="${Math.min(2, .9 / z)}"/>`; } const b = vista(); for (const [k, v] of Object.entries({ x: b.x, y: b.y, width: b.w, height: b.h })) r.setAttribute(k, v); }
const misura = () => { const r = cv().getBoundingClientRect(); return { w: r.width || 800, h: r.height || 500, l: r.left, t: r.top }; }, vista = () => { const r = misura(); return { x: A.v.x, y: A.v.y, w: r.w / A.v.z, h: r.h / A.v.z }; };
function inquadra() { const b = vista(); cv().setAttribute('viewBox', [b.x, b.y, b.w, b.h].map(n => Math.round(n * 100) / 100).join(' ')); griglia(); contorni(); if (A.scr) posScrivi(); }
const sul = e => { const r = misura(); return [A.v.x + (e.clientX - r.l) / A.v.z, A.v.y + (e.clientY - r.t) / A.v.z]; };
// cornici e maniglie della scelta, sempre grandi uguali
const MAN = [[0, 0, 'nwse'], [.5, 0, 'ns'], [1, 0, 'nesw'], [1, .5, 'ew'], [1, 1, 'nwse'], [.5, 1, 'ns'], [0, 1, 'nesw'], [0, .5, 'ew']];
function contorni() {
  const S = scelti(), f = F(), g = A.ui.gs, p = px(1), o = []; if (A.zona) o.push(`<rect class="skz" x="${A.zona.x}" y="${A.zona.y}" width="${A.zona.w}" height="${A.zona.h}" stroke-width="${p}"/>`);
  if (A.filo) o.push(`<path class="skfilo" d="M${A.filo.p.join(' ')}L${A.filo.q.join(' ')}" stroke-width="${2 * p}"/>`); if (A.sopra && f.get(A.sopra)) { const e = f.get(A.sopra); o.push(`<rect class="sksu" x="${e.x - 4 * p}" y="${e.y - 4 * p}" width="${e.w + 8 * p}" height="${e.h + 8 * p}" rx="${6 * p}" stroke-width="${3 * p}"/>`); }
  for (const e of S) {
    if (e.k === 'f') o.push(`<rect class="sksel${e.bl ? ' skbl' : ''}" x="${e.x - 3 * p}" y="${e.y - 3 * p}" width="${e.w + 6 * p}" height="${e.h + 6 * p}" rx="${3 * p}" stroke-width="${1.6 * p}"/>`);
    else { const q = SC.freccia(e, f, SC.pieghe(A.s.L).get(e.id) || 0); if (q) { if (S.length === 1 && !e.bl) for (const [k, P] of [['da', q.p], ['a', q.q]]) o.push(`<circle class="skm" data-skcapo="${k}" cx="${P[0]}" cy="${P[1]}" r="${6 * p}" stroke-width="${1.6 * p}"/>`); else o.push(`<circle class="skm" cx="${q.m[0]}" cy="${q.m[1]}" r="${4 * p}" stroke-width="${p}"/>`); } }
  }
  if (S.length === 1 && S[0].k === 'f' && !S[0].bl && !A.scr && !A.tira) {
    const e = S[0]; if (!A.s.auto) for (const [a, b, c] of MAN) o.push(`<rect class="skm" data-skman="${a},${b}" style="cursor:${c}-resize" x="${e.x - 3 * p + a * (e.w + 6 * p) - 4.5 * p}" y="${e.y - 3 * p + b * (e.h + 6 * p) - 4.5 * p}" width="${9 * p}" height="${9 * p}" rx="${2 * p}" stroke-width="${1.6 * p}"/>`);
    for (const [a, b, dx, dy] of [[.5, 0, 0, -22], [1, .5, 22, 0], [.5, 1, 0, 22], [0, .5, -22, 0]]) o.push(`<g class="skpiu" data-skpiu="${a},${b}"><circle cx="${e.x + a * e.w + dx * p}" cy="${e.y + b * e.h + dy * p}" r="${9 * p}" stroke-width="${1.4 * p}"/><path d="M${e.x + a * e.w + (dx - 4) * p} ${e.y + b * e.h + dy * p}h${8 * p}m${-4 * p} ${-4 * p}v${8 * p}" stroke-width="${1.6 * p}"/></g>`);
  }
  g.innerHTML = o.join('');
}

/* ---------- scegliere ---------- */
function scegli(ids, piu) { const N = new Set(piu ? A.sel : []); for (const id of SC.conGruppi(A.s.L, new Set(ids))) { if (piu && A.sel.has(id)) N.delete(id); else N.add(id); } A.sel = N; A.ult = ''; contorni(); pannello(); barra(); detto(); }
function detto() { const S = scelti(); if (!S.length) return; let t; if (S.length > 1) t = S.length + ' ' + T('elementi scelti'); else { const e = S[0], f = F(); t = e.k === 'l' ? T('Freccia') + ': ' + [e.da, e.a].map(x => (typeof x === 'string' && f.get(x) ? SC.nomeDi(f.get(x)) : T('punto libero'))).join(' → ') + (e.t ? ', ' + e.t : '') : (e.t ? e.t + ', ' : '') + T(SC.FORME[e.f]) + ', ' + T('frecce') + ': ' + A.s.L.filter(l => l.k === 'l' && (l.da === e.id || l.a === e.id)).length; } A.ui.voce.textContent = t; }
const ordine = () => A.s.L.filter(e => e.k === 'f').sort((a, b) => a.y - b.y || a.x - b.x).concat(A.s.L.filter(e => e.k === 'l'));
function mostra(e) { const b = vista(), m = px(40); if (e.k !== 'f') return; if (e.x < b.x + m || e.y < b.y + m || e.x + e.w > b.x + b.w - m || e.y + e.h > b.y + b.h - m) { A.v.x = e.x + e.w / 2 - b.w / 2; A.v.y = e.y + e.h / 2 - b.h / 2; inquadra(); } }

/* ---------- creare ---------- */
const snap = n => (A.s.gri !== 0 ? Math.round(n / 10) * 10 : Math.round(n * 10) / 10);
// l'ultimo stile scelto vale anche per le forme nuove
const stileN = k => Object.assign({}, A.stile[k]);
function forma(f, x, y, piu) { const [w, h] = SC.MISURE[f] || SC.MISURE.rett; return Object.assign({ id: nid(), k: 'f', f, x: snap(x - w / 2), y: snap(y - h / 2), w, h }, f === 'testo' ? {} : { c: stileN('f') }, piu); }
const freccia = (da, a, piu) => Object.assign({ id: nid(), k: 'l', da, a, li: A.linea.li, pu: A.linea.pu }, Object.keys(A.stile.l).length ? { c: stileN('l') } : {}, piu);
const occupato = (x, y, w, h) => A.s.L.find(e => e.k === 'f' && e.x < x + w + 10 && e.x + e.w + 10 > x && e.y < y + h + 10 && e.y + e.h + 10 > y);
function accanto(da, sotto, scrivi) {   // Invio: accanto; Tab: collegata sotto
  const e = di(da); if (!e || e.k !== 'f') return null; const per = e.f === 'img' || e.f === 'mano' ? 'rett' : e.f, [w, h] = per === e.f ? [e.w, Math.min(e.h, SC.MISURE[per][1] * 1.5)] : SC.MISURE[per], n = { id: nid(), k: 'f', f: per, w, h }; if (e.c) n.c = e.c;
  if (A.s.auto && TP()) return TP().aggiungi(A, da, sotto, n, { fai, nid, scrivi: id => scrivi !== 0 && apriScrivi(id, 1) });
  let x = sotto ? e.x : e.x + e.w + 40, y = sotto ? e.y + e.h + 60 : e.y, q, giri = 0; while ((q = occupato(x, y, w, h)) && giri++ < 400) { if (sotto) x = q.x + q.w + 40; else x = q.x + q.w + 40; } n.x = snap(x); n.y = snap(y); const L = A.s.L.concat([n]);
  if (sotto) L.push(freccia(da, n.id)); else { const su = A.s.L.filter(l => l.k === 'l' && l.a === da && typeof l.da === 'string'); if (su.length === 1) L.push(freccia(su[0].da, n.id, { li: su[0].li, pu: su[0].pu })); }
  fai(L, { sel: [n.id] }); mostra(n); if (scrivi !== 0) apriScrivi(n.id, 1); return n.id;
}
function nuovaForma(f, x, y, scrivi) { if (A.s.auto && TP()) { const id = TP().nuova(A, f, x, y, { fai, nid }); if (id && scrivi !== 0) apriScrivi(id, 1); return id; } const n = forma(f, x, y); fai(A.s.L.concat([n]), { sel: [n.id] }); if (scrivi !== 0) apriScrivi(n.id, 1); return n.id; }
function centro() { const b = vista(); let x = b.x + b.w / 2, y = b.y + b.h / 2, n = 0; while (occupato(x - 80, y - 32, 160, 64) && n++ < 60) { x += 30; y += 30; } return [x, y]; }
async function immagini(FF, x, y) {
  for (const f of [...FF].slice(0, 20)) { if (!/^image\//.test(f.type) || !window.ARRIVO || !window.ARRIVO.conserva) { dice('Qui entrano solo immagini.'); continue; }
    try { const r = await piccola(/svg/.test(f.type) ? await disegnoPulito(f) : f), id0 = A && A.id, p = await window.ARRIVO.conserva(r.f); if (!A || A.id !== id0) return; IMG.set(p.p, { u: r.u }); const k = Math.min(1, 320 / r.w, 320 / r.h), c = x == null ? centro() : [x, y], w = Math.max(20, r.w * k), h = Math.max(20, r.h * k); const n = { id: nid(), k: 'f', f: 'img', p: p.p, t: p.n.replace(/\.\w+$/, ''), x: snap(c[0] - w / 2), y: snap(c[1] - h / 2), w, h }; fai(A.s.L.concat([n]), { sel: [n.id], libero: 1 }); if (x != null) { x += 30; y += 30; } } catch (e) { dice(e.message); } }
}
// un disegno SVG di fuori: si tiene solo il disegno, poi diventa un'immagine ferma
async function disegnoPulito(f) { const r = window.SCHEMIFILE.svgPulito(f.size > 8e6 ? 'x'.repeat(8e6 + 1) : await f.text(), DOMParser); if (r.errore) throw new Error(r.errore); if (r.tolte) dice('Nel disegno c\'erano codice o indirizzi: li ho tolti.'); return new File([r.svg], f.name, { type: 'image/svg+xml' }); }
// una foto enorme si rimpicciolisce prima di conservarla: uno schema resta leggero anche da mandare
function piccola(f) { return new Promise((ok, no) => { const u = URL.createObjectURL(f), im = new Image(); im.onerror = () => { URL.revokeObjectURL(u); no(new Error('Questa immagine non si apre.')); }; im.onload = () => { const w = im.naturalWidth || 300, h = im.naturalHeight || 200, k = Math.min(1, 1600 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); const png = /png|svg|gif|webp/.test(f.type) && c.width * c.height < 1.2e6, t = png ? 'image/png' : 'image/jpeg'; c.toBlob(b => { URL.revokeObjectURL(u); if (!b) return no(new Error('Questa immagine non si apre.')); const n = (f.name || 'immagine').replace(/\.\w+$/, '') + (png ? '.png' : '.jpg'), r = new FileReader(); r.onload = () => ok({ f: new File([b], n, { type: t }), u: r.result, w: c.width, h: c.height }); r.readAsDataURL(b); }, t, .88); }; im.src = u; }); }

/* ---------- scrivere dentro una forma ---------- */
function apriScrivi(id, nuova, iniziale) {
  const e = di(id); if (!e || e.bl && !nuova) return; chiudiScrivi(); A.scr = { id, nuova, prima: e.t || '' }; if (!A.sel.has(id) || A.sel.size > 1) { A.sel = new Set([id]); pannello(); barra(); } const t = document.createElement('textarea'); t.className = 'skscr'; t.value = iniziale != null ? iniziale : e.t || ''; t.maxLength = SC.MAXT; t.setAttribute('aria-label', T(e.k === 'l' ? 'Parola sulla freccia' : 'Testo della forma')); t.rows = 1; A.scr.el = t; A.ui.area.appendChild(t); disegna(); posScrivi(); t.focus({ preventScroll: true }); if (iniziale == null) t.select(); else t.setSelectionRange(t.value.length, t.value.length);
  t.addEventListener('input', posScrivi); t.addEventListener('blur', () => { if (A && A.scr && A.scr.el === t) chiudiScrivi(); });
  t.addEventListener('keydown', ev => { ev.stopPropagation(); if (ev.isComposing) return; if (ev.key === 'Escape') { ev.preventDefault(); chiudiScrivi(); cv().focus({ preventScroll: true }); } else if ((ev.key === 'Enter' && !ev.shiftKey) || (ev.key === 'Tab' && !ev.shiftKey)) { ev.preventDefault(); const sotto = ev.key === 'Tab', vuota = !t.value.trim(); chiudiScrivi(); cv().focus({ preventScroll: true }); if (!vuota && di(id) && di(id).k === 'f' && !ev.metaKey && !ev.ctrlKey) accanto(id, sotto); } });
}
function posScrivi() {
  if (!A || !A.scr) return; const e = di(A.scr.id), t = A.scr.el; if (!e) return; const z = A.v.z, c = e.c || {}, g = (c.gr || (e.k === 'l' ? 13 : SC.GR)) * z; t.style.font = SC.car(e).replace(/[\d.]+px/, g + 'px/1.3'); t.style.color = e.k === 'l' ? '' : SC.coloreTesto(e, tema());
  let w, mx, my; if (e.k === 'l') { const q = SC.freccia(e, F(), SC.pieghe(A.s.L).get(e.id) || 0); [mx, my] = q ? q.m : [0, 0]; w = 180 * z; t.classList.add('skscl'); } else { w = (e.f === 'img' ? e.w : SC.larg(e)) * z + 4; mx = e.x + e.w / 2; my = e.y + e.h / 2; } w = Math.max(60, w); t.style.width = w + 'px'; t.style.height = '0'; const h = Math.max(g * 1.3, t.scrollHeight || 0); t.style.height = h + 'px'; t.style.left = (mx - A.v.x) * z - w / 2 + 'px'; t.style.top = (my - A.v.y) * z - h / 2 + 'px';
  if (e.k === 'f' && e.f !== 'img' && !A.s.auto) { const n = SC.adatta(Object.assign({}, e, { t: t.value }), mis); if (n.h > e.h) { const d = di(e.id); A.s.L = A.s.L.map(x => (x === d ? Object.assign({}, d, { h: n.h }) : x)); A.scr.cresciuta = A.scr.cresciuta || e.h; disegna(); t.style.top = (n.y + n.h / 2 - A.v.y) * z - h / 2 + 'px'; } }
}
function chiudiScrivi() {
  if (!A || !A.scr) return; const s = A.scr, v = s.el.value.replace(/[ \t]+$/gm, '').replace(/\n+$/, ''), e = di(s.id); A.scr = null; s.el.remove(); if (!e) return disegna();
  // una forma appena nata e lasciata vuota con Esc non resta: era solo un tentativo
  if (s.nuova && !v && !s.prima && e.f !== 'img') { const L = SC.togli(A.s.L, new Set([s.id])); if (A.ult === '' && A.su.length) { const p = A.su.pop(); A.s.L = p.L; A.sel = new Set(p.sel); dopo(); } else fai(L); return; }
  if (v === s.prima && !s.cresciuta) return disegna(); const prima = A.s.L.map(x => (x.id === s.id && s.cresciuta ? Object.assign({}, x, { h: s.cresciuta }) : x)); fai(A.s.L.map(x => { if (x.id !== s.id) return x; const n = Object.assign({}, x, { t: v, h: s.cresciuta || x.h }); if (!v) delete n.t; return x.k === 'l' ? (({ h, ...r }) => r)(n) : SC.adatta(n, mis); }), { prima });
}

/* ---------- mouse, dito, penna ---------- */
function preso(t) { const g = t.closest && t.closest('[data-i]'); return g ? di(g.dataset.i) : null; }
// la forma sotto un punto, dalla più alta
const sotto = (p, tranne) => { for (let i = A.s.L.length; i--;) { const e = A.s.L[i]; if (e.k === 'f' && e.f !== 'mano' && !(tranne && tranne.has(e.id)) && p[0] >= e.x && p[0] <= e.x + e.w && p[1] >= e.y && p[1] <= e.y + e.h) return e; } return null; };
function giu(ev) {
  if (!A || ev.button > 0 || ev.target.closest('.skscr')) return; if (ev.pointerType === 'touch') { A.dita = (A.dita || 0) + 1; if (A.dita > 1) return annullaGesto(); } chiudiScrivi(); if (!ev.target.closest('[data-sklk]')) cv().focus({ preventScroll: true });
  const p = sul(ev), e = preso(ev.target), m = ev.target.closest('[data-skman]'), q = ev.target.closest('[data-skpiu]'), c = ev.target.closest('[data-skcapo]'), piu = ev.shiftKey || ev.metaKey || ev.ctrlKey || A.molti; let G = null; const L0 = A.s.L, x0 = ev.clientX, y0 = ev.clientY;
  if (A.spazio) G = pan(ev); else if (A.str === 'mano') { const P = [p]; G = { su: x => { P.push(x); A.ui.tratto.setAttribute('d', 'M' + P.map(a => a.map(n => n.toFixed(1)).join(' ')).join('L')); A.ui.tratto.style.strokeWidth = (A.stile.m.s || 2.5); A.ui.tratto.style.stroke = SC.colore(A.stile.m.b, 'b', tema()); }, fine: () => { A.ui.tratto.removeAttribute('d'); if (P.length > 1) fai(L0.concat([SC.daMano(nid(), P, Object.assign({ s: 2.5 }, A.stile.m))]), { sel: [], libero: 1 }); }, no: () => A.ui.tratto.removeAttribute('d') }; }
  else if (m) { const [a, b] = m.dataset.skman.split(',').map(Number), id = scelti()[0].id; G = { su: (x, v) => { const d = L0.find(z => z.id === id); let { x: X, y: Y, w, h } = d; if (a === 0) { const n = Math.min(snap(x[0]), X + w - 16); w += X - n; X = n; } else if (a === 1) w = Math.max(16, snap(x[0]) - X); if (b === 0) { const n = Math.min(snap(x[1]), Y + h - 16); h += Y - n; Y = n; } else if (b === 1) h = Math.max(16, snap(x[1]) - Y); if ((d.f === 'img' || d.f === 'mano' ? !v.shiftKey : v.shiftKey) && a !== .5 && b !== .5) { const k = Math.max(w / d.w, h / d.h); if (a === 0) X = d.x + d.w - d.w * k; if (b === 0) Y = d.y + d.h - d.h * k; w = d.w * k; h = d.h * k; } A.s.L = L0.map(z => (z.id === id ? Object.assign({}, d, { x: X, y: Y, w, h }) : z)); disegna(); }, fine: () => { const N = A.s.L.map(z => (z.id === id ? SC.adatta(z, mis) : z)); A.s.L = L0; fai(N); }, no: () => { A.s.L = L0; disegna(); } }; }
  else if (c) { const l = scelti()[0], k = c.dataset.skcapo, alt = k === 'da' ? 'a' : 'da'; G = { su: x => { const b = sotto(x), ok = b && b.id !== l[alt]; A.sopra = ok ? b.id : ''; A.s.L = L0.map(z => (z.id === l.id ? Object.assign({}, l, { [k]: ok ? b.id : [snap(x[0]), snap(x[1])] }) : z)); disegna(); }, fine: () => { const N = A.s.L; A.sopra = ''; A.s.L = L0; fai(N); }, no: () => { A.sopra = ''; A.s.L = L0; disegna(); } }; }
  else if (q || A.str === 'freccia' || A.str === 'linea') G = filo(p, q ? scelti()[0] : sotto(p), q);
  else if (A.str !== 'scegli') { const f = A.str; strumento('scegli'); const id = nuovaForma(f, p[0], p[1]); if (id) ev.preventDefault(); return; }
  else if (ev.target.closest('[data-sklk]') && e && e.al) { ev.preventDefault(); return apriLegame(e); }
  else if (e) { if (piu) { scegli([e.id], 1); return; } if (!A.sel.has(e.id)) scegli([e.id]); G = muovi(L0, p, ev.altKey); }
  else if (ev.pointerType === 'touch' && !A.molti) { G = pan(ev); G.tocco = () => scegli([]); }
  else { const s0 = piu ? new Set(A.sel) : new Set(); if (!piu) scegli([]); G = { su: x => { A.zona = { x: Math.min(p[0], x[0]), y: Math.min(p[1], x[1]), w: Math.abs(x[0] - p[0]), h: Math.abs(x[1] - p[1]) }; const z = A.zona, f = F(), D = A.s.L.filter(y => { if (y.k === 'f') return y.x < z.x + z.w && y.x + y.w > z.x && y.y < z.y + z.h && y.y + y.h > z.y; const g = SC.freccia(y, f, 0); return g && [g.p, g.q].every(a => a[0] >= z.x && a[0] <= z.x + z.w && a[1] >= z.y && a[1] <= z.y + z.h); }); A.sel = SC.conGruppi(A.s.L, new Set([...s0, ...D.map(y => y.id)])); contorni(); }, fine: () => { A.zona = null; contorni(); pannello(); barra(); detto(); }, no: () => { A.zona = null; contorni(); } }; }
  if (!G) return; A.gesto = G; try { cv().setPointerCapture(ev.pointerId); } catch (er) { /* senza */ } let mosso = false, raf = 0, ult = null; const soglia = ev.pointerType === 'mouse' ? 3 : 8;
  const mv = v => { if (v.pointerId !== ev.pointerId || A.gesto !== G) return; if (!mosso && Math.hypot(v.clientX - x0, v.clientY - y0) < soglia && A.str !== 'mano') return; mosso = true; A.tira = true; if (A.str === 'mano' && v.getCoalescedEvents) { for (const k of v.getCoalescedEvents()) G.su(sul(k), k); return; } ult = v; if (!raf) raf = requestAnimationFrame(() => { raf = 0; if (A && A.gesto === G) G.su(sul(ult), ult); }); };
  const via = v => { if (v.pointerId !== ev.pointerId) return; cancelAnimationFrame(raf); if (A && A.gesto === G) { if (mosso && ult && v.type === 'pointerup') G.su(sul(v), v); A.gesto = null; A.tira = false; if (v.type === 'pointerup') { if (mosso || A.str === 'mano') G.fine(v); else if (G.tocco) G.tocco(); else if (G.clic) G.clic(v); else G.no(); } else G.no(); contorni(); } const E = cv0; E.removeEventListener('pointermove', mv); E.removeEventListener('pointerup', via); E.removeEventListener('pointercancel', via); }; const cv0 = cv(); cv0.addEventListener('pointermove', mv); cv0.addEventListener('pointerup', via); cv0.addEventListener('pointercancel', via);
}
function annullaGesto() { if (A && A.gesto) { const g = A.gesto; A.gesto = null; A.tira = false; g.no(); } }
function pan(ev) { let x = ev.clientX, y = ev.clientY; return { su: (_, v) => { A.v.x -= (v.clientX - x) / A.v.z; A.v.y -= (v.clientY - y) / A.v.z; x = v.clientX; y = v.clientY; inquadra(); }, fine: () => {}, no: () => {} }; }
function muovi(L0, p, copia) {
  let base = L0, ids = new Set(A.sel); if (copia && !A.s.auto) { const C = SC.copia(L0, ids, nid, 0, 0); base = L0.concat(C); ids = new Set(C.map(e => e.id)); }
  const r = SC.riquadro(base.filter(e => ids.has(e.id) && e.k === 'f'), base); let d = [0, 0];
  return { su: x => { d = [snap(r.x + x[0] - p[0]) - r.x, snap(r.y + x[1] - p[1]) - r.y]; if (A.s.auto && TP()) { const b = sotto(x, ids); A.sopra = b ? b.id : ''; } A.s.L = SC.sposta(base, ids, d[0], d[1]); if (copia) A.sel = ids; disegna(); }, no: () => { A.sopra = ''; A.s.L = L0; disegna(); },
    fine: () => { const N = A.s.L, su = A.sopra; A.sopra = ''; A.s.L = L0; if (A.s.auto && TP()) { const R = TP().trascina(Object.assign({}, A.s, { L: N }), ids, su, L0); fai(R); } else fai(N, { sel: [...ids] }); } };
}
function filo(p, da, q) {
  let a = null, fine = p; const inizio = da ? SC.cen(da) : [snap(p[0]), snap(p[1])], pu = A.str === 'linea' ? { pu: 0 } : {}; const via = () => { A.filo = null; A.sopra = ''; contorni(); };
  return { su: x => { const b = sotto(x); a = b && (!da || b.id !== da.id) ? b : null; fine = x; A.sopra = a ? a.id : ''; A.filo = { p: da ? SC.bordo(da, x[0], x[1]) : inizio, q: x }; contorni(); }, no: via, clic: () => { via(); if (q && da) { const [s, t] = q.dataset.skpiu.split(',').map(Number); if (A.s.auto) return accanto(da.id, true); const [w, h] = SC.MISURE[da.f] && !['img', 'mano'].includes(da.f) ? [da.w, da.h] : SC.MISURE.rett, n = { id: nid(), k: 'f', f: ['img', 'mano'].includes(da.f) ? 'rett' : da.f, w, h, x: snap(da.x + (s === 1 ? da.w + 80 : s === 0 ? -w - 80 : da.w / 2 - w / 2)), y: snap(da.y + (t === 1 ? da.h + 70 : t === 0 ? -h - 70 : da.h / 2 - h / 2)) }; if (da.c) n.c = da.c; fai(A.s.L.concat([n, freccia(da.id, n.id)]), { sel: [n.id] }); mostra(n); apriScrivi(n.id, 1); } },
    fine: () => { via(); if (!a && !da && Math.hypot(fine[0] - p[0], fine[1] - p[1]) < 12) return; if (A.s.auto && TP()) { if (da && a) { const R = TP().lega(Object.assign({}, A.s), da.id, a.id, nid, A.str === 'linea' ? 0 : 1); if (R) fai(R.L, { sel: [R.id] }); else dice('In questo tipo di schema quelle due forme non si collegano così. Con «Sblocca» diventa un foglio libero.'); } else if (da) accanto(da.id, true); return; }
      if (!a && da && q) { const [w, h] = [da.w, da.h], n = { id: nid(), k: 'f', f: ['img', 'mano'].includes(da.f) ? 'rett' : da.f, w, h, x: snap(fine[0] - w / 2), y: snap(fine[1] - h / 2) }; if (da.c) n.c = da.c; fai(A.s.L.concat([n, freccia(da.id, n.id)]), { sel: [n.id] }); return apriScrivi(n.id, 1); }
      const l = freccia(da ? da.id : inizio, a ? a.id : [snap(fine[0]), snap(fine[1])], pu); fai(A.s.L.concat([l]), { sel: [l.id] }); } };
}

/* ---------- i comandi: pulsanti, tasti e pannello usano gli stessi ---------- */
const scr = () => new Set(A.sel);
const COMANDI = {
  annulla: () => torna('su', 'giu'), ripeti: () => torna('giu', 'su'), tutto: () => scegli(A.s.L.map(e => e.id)),
  elimina: () => { const S = scelti(); if (!S.length) return; if (S.every(e => e.bl)) return dice('È bloccato: prima sbloccalo.'); if (A.s.auto && S.every(e => e.au)) return dice('Questa linea la mette il tipo di schema. Con «Sblocca» la puoi togliere.'); fai(A.s.auto && TP() ? TP().togli(A.s, scr()) : SC.togli(A.s.L, scr()), { sel: [] }); dice('Eliminato. Con Annulla torna.'); },
  duplica: () => { if (!A.sel.size) return; const C = SC.copia(A.s.L, scr(), nid, 30, 30); if (C.length) fai(A.s.L.concat(C), { sel: C.map(e => e.id) }); },
  copia: () => { if (!A.sel.size) return; APP = scelti(); COMANDI._n = 0; dice('Copiato.'); }, taglia: () => { COMANDI.copia(); COMANDI.elimina(); },
  incolla: () => { if (!APP.length) return; const n = ++COMANDI._n * 30, r = SC.riquadro(APP.filter(e => e.k === 'f').length ? APP.filter(e => e.k === 'f') : APP, APP), b = vista(), qui = r.x + r.w > b.x && r.x < b.x + b.w && r.y + r.h > b.y && r.y < b.y + b.h, dx = qui ? n : b.x + b.w / 2 - r.x - r.w / 2, dy = qui ? n : b.y + b.h / 2 - r.y - r.h / 2; const C = SC.copia(APP, new Set(APP.map(e => e.id)), nid, Math.round(dx), Math.round(dy)); if (C.length) fai(A.s.L.concat(C), { sel: C.map(e => e.id) }); },
  gruppo: () => { if (scelti().length < 2) return; const g = nid(); fai(SC.cambia(A.s.L, scr(), e => Object.assign({}, e, { g }))); dice('Ora si muovono insieme.'); }, separa: () => fai(SC.cambia(A.s.L, scr(), ({ g, ...e }) => e)),
  blocca: () => { const on = !scelti().every(e => e.bl); fai(SC.cambia(A.s.L, scr(), e => { const { bl, ...r } = e; return on ? Object.assign(r, { bl: 1 }) : r; }), { libero: 1 }); dice(on ? 'Bloccato: non si sposta e non si elimina.' : 'Non è più bloccato.'); },
  sblocca: () => { fai(A.s.L, { stato: { auto: 0 }, libero: 1 }); dice('Ora è un foglio libero: muovi tutto come vuoi.'); },
  riordina: () => cambiaTipo(A.s.tipo), dir: () => fai(A.s.L, { stato: { dir: A.s.dir ? undefined : 1 } }), cer: () => fai(A.s.L, { stato: { cer: A.s.cer ? undefined : 1 } }), data: () => fai(TP().perData(A.s)),
  modello: () => { salva(); const v = SC.pulisci(A.s), ids = new Set(v.L.map(e => e.id)), id = nid(); v.L = SC.copia(v.L, ids, nid, 0, 0); tutti()[id] = Object.assign(v, { mod: 1, ex: '', at: PI.today(), ts: Date.now() }); PI.save(); dice('Salvato fra i modelli: lo trovi quando crei uno schema.'); },
  griglia: () => { fai(A.s.L, { stato: { gri: A.s.gri === 0 ? undefined : 0 }, libero: 1 }); }
};
for (const k of ['su', 'giu', 'piu', 'meno']) COMANDI['liv-' + k] = () => A.sel.size && fai(SC.livello(A.s.L, scr(), k), { libero: 1 });
for (const k of ['sx', 'cx', 'dx', 'su', 'cy', 'giu']) COMANDI['all-' + k] = () => fai(SC.allinea(A.s.L, scr(), k)); COMANDI['dis-x'] = () => fai(SC.distribuisci(A.s.L, scr(), true)); COMANDI['dis-y'] = () => fai(SC.distribuisci(A.s.L, scr(), false));
COMANDI._n = 0;
// tornare alla disposizione automatica, o passare a un altro tipo: prima dice che cosa cambierebbe
async function cambiaTipo(t) {
  if (!TP()) return; if (t === 'libero') return COMANDI.sblocca(); if (!A.s.L.some(TP().nodo)) return fai(TP().parti(t, nid).L, { stato: { tipo: t, auto: 1 } });
  if (A.s.auto && t === A.s.tipo) return fai(A.s.L); const r = TP().prepara(A.s, t, nid), q = [r.sole && [T('Forme senza collegamento, che vanno sotto la prima'), String(r.sole)], r.tolte && [T('Frecce che questo tipo non può tenere'), String(r.tolte)], r.ferme && [T('Immagini e disegni a mano, che restano dove sono'), String(r.ferme)]].filter(Boolean), id = A.id;
  if (q.length && !await window.CHIEDI({ titolo: 'Rimettere in ordine questo schema?', testo: 'Le forme cambiano posto. Con Annulla torna com\'era.', percorsi: q, si: 'Rimetti in ordine' })) return pannello(); if (A && A.id === id) { fai(r.s.L, { stato: { tipo: t, auto: 1 } }); vediTutto(); }
}
function strumento(k) { A.str = k; cv().dataset.str = k; barra(); }
function tasti(ev) {
  if (!A || A.scr || ev.altKey && ev.key !== 'Alt' && !/^Arrow/.test(ev.key)) return; const k = ev.key, cmd = mac ? ev.metaKey : ev.ctrlKey, S = scelti(), si = () => { ev.preventDefault(); ev.stopPropagation(); }, K = k.toLowerCase();
  if (k === ' ' && !cmd) { si(); A.spazio = true; cv().classList.add('skmano'); return; }
  if (cmd) { const c = K === 'z' ? (ev.shiftKey ? 'ripeti' : 'annulla') : K === 'y' ? 'ripeti' : K === 'a' ? 'tutto' : K === 'd' ? 'duplica' : K === 'g' ? (ev.shiftKey ? 'separa' : 'gruppo') : ''; if (c) { si(); COMANDI[c](); } return; }
  if (/^Arrow/.test(k)) { const d = ev.shiftKey ? 1 : 10, v = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, -d], ArrowDown: [0, d] }[k]; if (ev.altKey) return; si(); if (!S.length) { A.v.x += v[0] * 6 / A.v.z; A.v.y += v[1] * 6 / A.v.z; inquadra(); return; } if (A.s.auto && TP()) { const R = TP().ordina(A.s, S[0].id, k); if (R) fai(R); return; } fai(SC.sposta(A.s.L, scr(), v[0], v[1]), { unisci: 'frecce' + [...A.sel].join() }); mostra(scelti()[0]); return; }
  if (k === 'PageDown' || k === 'PageUp') { si(); const O = ordine(); if (!O.length) return; const i = S.length ? O.findIndex(e => e.id === S[0].id) : k === 'PageDown' ? -1 : O.length, n = O[(i + (k === 'PageDown' ? 1 : -1) + O.length) % O.length]; scegli([n.id]); mostra(n); return; }
  if (k === 'Delete' || k === 'Backspace') { si(); COMANDI.elimina(); return; }
  if (k === 'Escape') { if (A.str !== 'scegli') { si(); strumento('scegli'); } else if (S.length) { si(); scegli([]); } return; }
  if (S.length === 1) { const e = S[0]; if (k === 'F2') { si(); apriScrivi(e.id); } else if (k === 'Enter') { si(); if (e.k === 'l') apriScrivi(e.id); else accanto(e.id, false); } else if (k === 'Tab' && !ev.shiftKey && e.k === 'f') { si(); accanto(e.id, true); } else if (k.length === 1 && !ev.ctrlKey && !ev.metaKey && !e.bl && e.f !== 'mano') { si(); apriScrivi(e.id, 0, k); } }
  else if (!S.length && k === 'Enter') { si(); nuovaForma(A.s.L.length ? 'tondo' : 'rett', ...centro()); }
}

/* ---------- la pagina: barra degli strumenti e pannello ---------- */
const I = { scegli: 'M5 3l6 15 2.2-6L19 9.5z', rett: 'M3 6h18v12H3z', tondo: 'M7 6h10a4 4 0 014 4v4a4 4 0 01-4 4H7a4 4 0 01-4-4v-4a4 4 0 014-4z', cerchio: 'M12 4a8 8 0 100 16 8 8 0 000-16z', rombo: 'M12 3l9 9-9 9-9-9z', para: 'M7 6h14l-4 12H3z', nuvola: 'M7 18a4 4 0 01-.6-7.9 5.5 5.5 0 0110.7-1A4.5 4.5 0 0117 18z', nota: 'M4 4h11l5 5v11H4zM15 4v5h5', testo: 'M5 6h14M12 6v13M9 19h6', freccia: 'M4 19L19 5M10 5h9v9', linea: 'M4 19L20 5', mano: 'M4 17c3-9 5-9 5-4s2 5 4 0 4-4 3 0 1 4 4 2', img: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4', annulla: 'M9 7L4 12l5 5M4 12h10a5 5 0 010 10', ripeti: 'M15 7l5 5-5 5M20 12H10a5 5 0 000 10' };
const ico = k => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${I[k]}"/></svg>`;
const STRU = [['scegli', 'Scegli e sposta'], ['rett', 'Rettangolo'], ['tondo', 'Arrotondato'], ['cerchio', 'Cerchio'], ['rombo', 'Rombo'], ['para', 'Parallelogramma'], ['nuvola', 'Nuvola'], ['nota', 'Nota'], ['testo', 'Solo testo'], ['freccia', 'Freccia'], ['linea', 'Linea'], ['mano', 'Disegno a mano']];
const bt = (k, t, dis, piu) => `<button type="button" class="btn sm" data-skc="${k}"${dis ? ' disabled' : ''}${piu || ''}>${H(T(t))}</button>`;
function barra() { if (!A) return; const u = A.ui; for (const b of u.str.querySelectorAll('[data-skstr]')) b.setAttribute('aria-pressed', String(b.dataset.skstr === A.str)); u.testa.querySelector('[data-skc=annulla]').disabled = !A.su.length; u.testa.querySelector('[data-skc=ripeti]').disabled = !A.giu.length; u.str.querySelector('[data-skmolti]').setAttribute('aria-pressed', String(!!A.molti)); if (window.SCHEMIPIU) for (const x of window.SCHEMIPIU) if (x.barra) x.barra(A, API); }
const uguale = (S, f) => { const v = S.length ? f(S[0]) : undefined; return S.every(e => f(e) === v) ? v : undefined; };
function campione(k, S, che, serie) { const v = uguale(S, e => (e.c && e.c[k]) || ''), nome = { f: 'Fondo', b: S.every(e => e.k === 'l') ? 'Colore' : 'Bordo', t: 'Testo' }[k]; const b = (val, t, st, cl) => `<button type="button" class="sksw${cl || ''}" data-skcol="${k}|${val}" aria-pressed="${v === val}" title="${H(T(t))}" aria-label="${H(T(nome) + ': ' + T(t))}" style="${st}"></button>`; return `<div class="skr" role="group" aria-label="${H(T(nome))}"><span class="skl">${H(T(nome))}</span><span class="sksws">${b('', 'Di serie', '', ' sksd')}${serie ? b('no', 'Nessuno', '', ' sksn') : ''}${Object.entries(SC.COLORI).map(([c, x]) => b(c, x[0], `background:${SC.colore(c, k === 'f' ? 'f' : 'b', tema())}`)).join('')}<label class="sksw sksl" title="${H(T('Un colore a scelta'))}"><input type="color" data-skcoll="${k}" value="${/^#/.test(v || '') ? v : '#7048e8'}" aria-label="${H(T(nome) + ': ' + T('Un colore a scelta'))}"></label></span></div>`; }
const sel = (k, t, v, o) => `<label class="skr"><span class="skl">${H(T(t))}</span><select data-sks="${k}">${v === undefined ? '<option value="" selected></option>' : ''}${o.map(([a, b]) => `<option value="${a}"${String(a) === String(v) ? ' selected' : ''}>${H(T(b))}</option>`).join('')}</select></label>`;
const cur = (k, t, v, a, b, s) => `<label class="skr"><span class="skl">${H(T(t))}</span><input type="range" data-sks="${k}" min="${a}" max="${b}" step="${s}" value="${v}"></label>`;
function pannello() {
  if (!A) return; const p = A.ui.pan, S = scelti(), fo = document.activeElement && p.contains(document.activeElement) ? document.activeElement.dataset : null, chiave = fo && ['skcol', 'skcoll', 'sks', 'skc'].map(k => fo[k] != null && `[data-${k}="${CSS.escape(fo[k])}"]`).find(Boolean); if (A.corsa) return;
  const ff = S.filter(e => e.k === 'f'), ll = S.filter(e => e.k === 'l'), f1 = ff.filter(e => e.f !== 'img' && e.f !== 'mano'), o = [], au = A.s.auto; A.ui.testaPan.textContent = S.length ? (S.length === 1 ? T(S[0].k === 'l' ? 'Freccia' : SC.FORME[S[0].f]) : S.length + ' ' + T('elementi scelti')) : T('Foglio');
  if (!S.length) { if (TP()) o.push(tipoHtml()); o.push(`<label class="chk"><input type="checkbox" data-skc="griglia"${A.s.gri !== 0 ? ' checked' : ''}> ${H(T('Griglia'))}</label><div class="row">${bt('tutto', 'Scegli tutto', !A.s.L.length)}${bt('incolla', 'Incolla', !APP.length)}</div>`); if (window.SCHEMIPIU) for (const x of window.SCHEMIPIU) if (x.foglio) o.push(x.foglio(A, API)); o.push(aiuto()); }
  else {
    if (A.s.tipo === 'tempo' && S.length === 1 && ff.length) o.push(`<label class="skr"><span class="skl">${H(T('Data'))}</span><input type="text" data-skdata maxlength="60" value="${H(S[0].d || '')}" placeholder="${H(T('Anno, secolo, periodo'))}"></label>`);
    if (f1.length && f1.length === ff.length && !(au && ['tab', 'conf'].includes(A.s.tipo))) o.push(sel('forma', 'Forma', uguale(f1, e => e.f), Object.entries(SC.FORME).filter(([k]) => k !== 'img' && k !== 'mano')));
    if (f1.length) o.push(campione('f', f1, 'f', 1)); o.push(campione('b', S.filter(e => e.f !== 'testo').length ? S : S, 'b', ff.length > 0)); if (f1.length || ll.length) o.push(campione('t', f1.concat(ll), 't'));
    if (ll.length) o.push(sel('li', 'Linea', uguale(ll, e => e.li), [['d', 'Dritta'], ['c', 'Curva'], ['a', 'Ad angolo']]), sel('pu', 'Punte', uguale(ll, e => e.pu), [[0, 'Nessuna'], [1, 'Una punta'], [2, 'Due punte']]));
    o.push(cur('s', 'Spessore', uguale(S, e => (e.c && e.c.s != null ? e.c.s : 1.5)) || 1.5, 0, 10, .5), sel('tr', 'Tratto', uguale(S, e => (e.c && e.c.tr) || 0), [[0, 'Pieno'], [1, 'Tratteggiato'], [2, 'A puntini']]));
    if (f1.length || ll.length) o.push(sel('fo', 'Carattere', uguale(S, e => (e.c && e.c.fo) || 's'), [['s', 'Semplice'], ['t', 'Da libro'], ['m', 'Da codice']]), `<label class="skr"><span class="skl">${H(T('Grandezza'))}</span><input type="number" data-sks="gr" min="8" max="96" value="${uguale(S, e => (e.c && e.c.gr) || (e.k === 'l' ? 13 : SC.GR)) || ''}"></label><label class="chk"><input type="checkbox" data-sks="gra"${S.every(e => e.c && e.c.gra) ? ' checked' : ''}> ${H(T('Grassetto'))}</label>`);
    o.push(cur('op', 'Opacità', uguale(S, e => (e.c && e.c.op) || 1) || 1, .1, 1, .05)); if (f1.some(e => ['rett', 'tondo'].includes(e.f))) o.push(cur('an', 'Angoli', uguale(f1, e => (e.c && e.c.an != null ? e.c.an : e.f === 'tondo' ? 18 : 4)) || 4, 0, 50, 1));
    if (window.SCHEMIPIU) for (const x of window.SCHEMIPIU) if (x.scelta) o.push(x.scelta(A, S, API));
    o.push(`<div class="row skaz">${S.length === 1 && S[0].f !== 'mano' ? bt('scrivi', S[0].k === 'l' ? 'Scrivi la parola' : 'Scrivi', S[0].bl) : ''}${bt('duplica', 'Duplica')}${bt('copia', 'Copia')}${S.length > 1 ? bt('gruppo', 'Raggruppa') : ''}${S.some(e => e.g) ? bt('separa', 'Separa il gruppo') : ''}${bt('blocca', S.every(e => e.bl) ? 'Sblocca la posizione' : 'Blocca')}${bt('elimina', 'Elimina')}</div>`);
    o.push(`<details class="skd"${A.piega ? ' open' : ''} data-skpiega><summary>${H(T('Disponi'))}</summary><div class="row">${bt('liv-su', 'In primo piano')}${bt('liv-piu', 'Più avanti')}${bt('liv-meno', 'Più indietro')}${bt('liv-giu', 'Sullo sfondo')}</div>${ff.length > 1 && !au ? `<div class="row">${bt('all-sx', 'Allinea a sinistra')}${bt('all-cx', 'Allinea al centro')}${bt('all-dx', 'Allinea a destra')}${bt('all-su', 'Allinea in alto')}${bt('all-cy', 'Allinea a metà')}${bt('all-giu', 'Allinea in basso')}</div>` : ''}${ff.length > 2 && !au ? `<div class="row">${bt('dis-x', 'Distribuisci in orizzontale')}${bt('dis-y', 'Distribuisci in verticale')}</div>` : ''}</details>`);
  }
  if (window.SCHEMIPIU) for (const x of window.SCHEMIPIU) if (x.dopo) x.dopo(A, API);
  p.innerHTML = o.join(''); if (chiave) { const q = p.querySelector(chiave); if (q) q.focus({ preventScroll: true }); }
}
function tipoHtml() {
  const s = A.s, t = s.tipo, chk = (k, n, on) => `<label class="chk"><input type="checkbox" data-skc="${k}"${on ? ' checked' : ''}> ${H(T(n))}</label>`;
  return `<label class="skr"><span class="skl">${H(T('Tipo'))}</span><select data-sktipo>${Object.entries(SC.TIPI).map(([k, n]) => `<option value="${k}"${(s.auto ? t : 'libero') === k ? ' selected' : ''}>${H(T(n))}</option>`).join('')}</select></label><p class="small mut skq">${H(T(s.auto || t === 'libero' ? TP().QUANDO[t] : 'Sbloccato: muovi tutto come vuoi.'))}</p>${t !== 'libero' ? `<div class="row">${s.auto ? bt('sblocca', 'Sblocca') : bt('riordina', 'Rimetti in ordine')}${s.auto && t === 'tempo' ? bt('data', 'In ordine di data') : ''}</div>` : ''}${s.auto && TP().DIR.has(t) ? chk('dir', t === 'tempo' ? 'In verticale' : 'In orizzontale', s.dir) : ''}${s.auto && t === 'conf' ? chk('cer', 'Cerchi sovrapposti', s.cer) : ''}<div class="row">${bt('modello', 'Salva come modello', !s.L.length)}</div>`;
}
const aiuto = () => `<details class="skd"><summary>${H(T('Scorciatoie'))}</summary><dl class="skk">${[['Doppio clic', 'scrivi, o crea una forma'], ['Invio', 'una forma accanto'], ['Tab', 'una forma collegata sotto'], ['F2', 'cambia il testo'], ['Frecce', 'sposta (con Maiusc, di poco)'], ['Pag su, Pag giù', 'passa da una forma all\'altra'], ['Spazio e trascina', 'muovi il foglio'], [CMD + 'Z', 'annulla'], [mac ? '⇧⌘Z' : 'Ctrl+Y', 'ripeti'], [CMD + 'D', 'duplica'], [CMD + 'G', 'raggruppa'], ['Esc', 'lascia la scelta']].map(([a, b]) => `<dt>${H(T(a))}</dt><dd>${H(T(b))}</dd>`).join('')}</dl></details>`;
function cambiaStile(k, v) {
  const S = scr(), tocca = e => { if (e.bl) return e; if (k === 'forma') return e.k === 'f' ? SC.adatta(Object.assign({}, e, { f: v }), mis) : e; if (k === 'li' || k === 'pu') return e.k === 'l' ? Object.assign({}, e, { [k]: k === 'pu' ? +v : v }) : e; const c = Object.assign({}, e.c); if (v === '' || v === false) delete c[k]; else c[k] = k === 'gra' ? 1 : ['s', 'tr', 'gr', 'op', 'an'].includes(k) ? +v : v; const n = Object.assign({}, e, { c: SC.stile(c) }); return ['gr', 'fo', 'gra'].includes(k) ? SC.adatta(n, mis) : n; };
  if (k === 'li' || k === 'pu') A.linea[k] = k === 'pu' ? +v : v; else if (k !== 'forma') for (const e of scelti()) { const Q = A.stile[e.k === 'l' ? 'l' : e.f === 'mano' ? 'm' : 'f']; if (v === '' || v === false) delete Q[k]; else Q[k] = k === 'gra' ? 1 : ['s', 'tr', 'gr', 'op', 'an'].includes(k) ? +v : v; }
  fai(SC.cambia(A.s.L, S, tocca), { unisci: 'st' + k + [...S].join() });
}
function apriLegame(e) { if (window.SCHEMILEGA) window.SCHEMILEGA.apri(e.al); }

function monta(id) {
  const v = tutti()[id], b = box(); if (!v || v.via) { location.hash = 'schemi'; return; } smonta(); const s = SC.pulisci(v); $('v-schemi').classList.add('skape');
  b.innerHTML = `<div class="ske" data-zroot="1" data-sk="${H(id)}"><div class="skh"><a class="btn sm" href="#schemi" data-skind>← <span>${H(T('Schemi'))}</span></a><input class="skn" maxlength="160" value="${H(s.n)}" aria-label="${H(T('Titolo'))}"><button type="button" class="btn sm skalb" data-skaltro aria-expanded="false" aria-label="${H(T('Altro'))}">⋯</button><select class="skx" aria-label="${H(T('Per'))}"><option value="">${H(T('Nessuna materia'))}</option>${voci().map(([k, n]) => `<option value="${H(k)}" translate="no"${k === s.ex ? ' selected' : ''}>${H(n)}</option>`).join('')}</select>
    <button type="button" class="btn sm ski" data-skc="annulla" title="${H(T('Annulla') + ' (' + CMD + 'Z)')}" aria-label="${H(T('Annulla'))}">${ico('annulla')}</button><button type="button" class="btn sm ski" data-skc="ripeti" title="${H(T('Ripeti'))}" aria-label="${H(T('Ripeti'))}">${ico('ripeti')}</button>${window.ZOOM.barra({ pieno: false })}<button type="button" class="btn sm" data-zm="intera">${H(T('Vedi tutto'))}</button><span class="skpiuh" data-skpiuh></span><span class="skalt"><button type="button" class="btn sm" data-condividi="mi:sk:${H(id)}">${H(T('Condividi'))}</button><button type="button" class="btn sm" data-versioni="sk:${H(id)}">${H(T('Versioni'))}</button><button type="button" class="btn sm" data-salvain="sk:${H(id)}">${H(T('Salva in…'))}</button></span><span class="small mut" role="status" data-sksal></span></div>
    <div class="skb"><div class="sks" role="toolbar" aria-label="${H(T('Strumenti'))}">${STRU.map(([k, t]) => `<button type="button" class="skt" data-skstr="${k}" title="${H(T(t))}" aria-label="${H(T(t))}" aria-pressed="false">${ico(k)}</button>`).join('')}<label class="skt" title="${H(T('Immagine'))}"><input type="file" accept="image/*" multiple class="vh" data-skimg aria-label="${H(T('Immagine'))}">${ico('img')}</label><button type="button" class="skt skmo" data-skmolti aria-pressed="false" title="${H(T('Scegline più di uno'))}" aria-label="${H(T('Scegline più di uno'))}">1+</button></div>
    <div class="skc" data-arrsuo><svg class="skv" tabindex="0" role="application" aria-label="${H(T('Foglio dello schema'))}" aria-describedby="skDesc"><defs><pattern id="skGr" patternUnits="userSpaceOnUse" width="20" height="20"></pattern></defs><rect class="skgr" fill="url(#skGr)"></rect><g class="skg"></g><path class="sktr"></path><g class="skse"></g></svg><p class="skvu" hidden>${H(T('Doppio clic per la prima forma, oppure scegli uno strumento.'))}</p><p class="vh" id="skDesc">${H(T('Invio crea una forma. Pagina su e Pagina giù passano da una forma all\'altra. Esc lascia la scelta, poi Tab esce dal foglio.'))}</p><p class="vh" aria-live="polite" data-skvoce></p></div>
    <aside class="skp" aria-label="${H(T('Aspetto'))}"><button type="button" class="skpt" data-skpap aria-expanded="true"><b></b></button><div class="skpc"></div></aside></div></div>`;
  const q = x => b.querySelector(x); A = { id, s, ts: v.ts, sel: new Set(), v: { x: -60, y: -60, z: 1 }, su: [], giu: [], str: 'scegli', nodi: new Map(), stile: { f: {}, l: {}, m: {} }, linea: { li: 'd', pu: 1 }, ui: { cv: q('.skv'), area: q('.skc'), gl: q('.skg'), gs: q('.skse'), gr: q('.skgr'), pat: q('#skGr'), tratto: q('.sktr'), vuoto: q('.skvu'), voce: q('[data-skvoce]'), pan: q('.skpc'), testaPan: q('.skpt b'), testa: q('.skh'), str: q('.sks'), sal: q('[data-sksal]'), piuh: q('[data-skpiuh]') } };
  alto(); const stretto = b.getBoundingClientRect().width < 900 && window.innerWidth < 900; if (stretto) { q('.skp').classList.add('skch'); q('.skpt').setAttribute('aria-expanded', 'false'); }
  eventi(q('.ske')); A.zm = window.ZOOM.su(A.ui.area, { min: .1, max: 5, sempre: true, dito: false, fermo: () => true, doppio: false, scala: (z, fx, fy) => { const r = misura(), a = A.v.z; if (A.centra) { const R = A.centra; A.centra = null; A.v = { z, x: R.x + R.w / 2 - r.w / z / 2, y: R.y + R.h / 2 - r.h / z / 2 }; } else { A.v.x += r.w / a * fx - r.w / z * fx; A.v.y += r.h / a * fy - r.h / z * fy; A.v.z = z; } inquadra(); }, sposta: (dx, dy) => { annullaGesto(); A.v.x -= dx / A.v.z; A.v.y -= dy / A.v.z; inquadra(); }, intera: () => { const R = SC.riquadro(A.s.L), r = misura(); A.centra = R; return Math.min(1.5, (r.w - 60) / Math.max(60, R.w), (r.h - 60) / Math.max(60, R.h)); } });
  testaPiu(); disegna(); pannello(); strumento('scegli'); if (window.SCHEMIPIU) for (const x of window.SCHEMIPIU) if (x.apre) x.apre(A, API); vediTutto(); if (window.ResizeObserver) { A.ro = new ResizeObserver(() => A && inquadra()); A.ro.observe(A.ui.area); } inquadra();
}
function vediTutto() { if (A.s.L.length) A.zm.adatta('intera'); else { const r = misura(); A.v = { x: -r.w / 2, y: -r.h / 2, z: 1 }; A.zm.vai(1); } }
const testaPiu = () => { A.ui.piuh.innerHTML = (window.SCHEMIPIU || []).map(x => (x.barra ? x.barra(A, API) : '')).join(''); };
function smonta() { if (!A) return; chiudiScrivi(); if (tS) salva(); if (A.ro) A.ro.disconnect(); if (window.SCHEMIPIU) for (const x of window.SCHEMIPIU) if (x.chiude) x.chiude(A); A = null; const b = box(); if (b) b.textContent = ''; $('v-schemi').classList.remove('skape'); document.body.classList.remove('skpag'); }
// l'editor riempie la finestra, tolte le barre dell'app: la pagina non scorre
function alto() { const v = $('v-schemi'), R = $('rail'), r = R && R.getBoundingClientRect(); document.body.classList.add('skpag'); v.style.setProperty('--sktop', Math.max(0, Math.round(v.getBoundingClientRect().top + window.scrollY)) + (r && r.width > r.height ? Math.round(r.height) : 0) + 'px'); }
window.addEventListener('resize', () => { if (A) alto(); });
function eventi(r) {
  const c = A.ui.cv, area = A.ui.area;
  c.addEventListener('pointerdown', giu); const su = e => { if (e.pointerType === 'touch' && A) A.dita = Math.max(0, (A.dita || 0) - 1); }; c.addEventListener('pointerup', su); c.addEventListener('pointercancel', su);
  c.addEventListener('dblclick', e => { if (!A) return; const x = preso(e.target) || sotto(sul(e)); if (x) { if (x.f !== 'mano') apriScrivi(x.id); } else if (!e.target.closest('.skse *')) nuovaForma(A.s.L.length ? 'tondo' : 'rett', ...sul(e)); });
  c.addEventListener('keydown', tasti); c.addEventListener('keyup', e => { if (e.key === ' ' && A) { A.spazio = false; c.classList.remove('skmano'); } }); c.addEventListener('blur', () => { if (A) { A.spazio = false; c.classList.remove('skmano'); } });
  area.addEventListener('wheel', e => { if (e.ctrlKey || e.metaKey || !A) return; e.preventDefault(); const k = e.deltaMode ? 16 : 1, dx = e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX, dy = e.shiftKey && !e.deltaX ? 0 : e.deltaY; A.v.x += dx * k / A.v.z; A.v.y += dy * k / A.v.z; inquadra(); }, { passive: false });
  area.addEventListener('dragover', e => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } }); area.addEventListener('drop', e => { if (e.dataTransfer && e.dataTransfer.files.length) { e.preventDefault(); immagini(e.dataTransfer.files, ...sul(e)); } });
  r.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !A) return; const d = b.dataset;
    if (d.skstr) { if (e.detail === 0 && SC.FORME[d.skstr] && d.skstr !== 'mano') { nuovaForma(d.skstr, ...centro()); return; } strumento(A.str === d.skstr ? 'scegli' : d.skstr); }
    else if (d.skmolti != null) { A.molti = !A.molti; barra(); } else if (d.skc === 'scrivi') apriScrivi(scelti()[0].id); else if (d.skc && COMANDI[d.skc] && b.type === 'button') COMANDI[d.skc](); else if (d.skcol) { const [k, v] = d.skcol.split('|'); cambiaStile(k, v); } else if (d.skaltro != null) { const on = A.ui.testa.classList.toggle('skaper'); b.setAttribute('aria-expanded', String(on)); } else if (d.skpap != null) { const p = b.parentElement, on = p.classList.toggle('skch'); b.setAttribute('aria-expanded', String(!on)); } });
  r.addEventListener('input', e => { const d = e.target.dataset; if (!A) return; if (d.sks && e.target.type === 'range') { A.corsa = true; cambiaStile(d.sks, e.target.value); A.corsa = false; } else if (d.skcoll) { A.corsa = true; cambiaStile(d.skcoll, e.target.value); A.corsa = false; } else if (e.target.classList.contains('skn')) { A.s.n = e.target.value.trim() || T('Schema'); clearTimeout(tS); tS = setTimeout(salva, 700); } });
  r.addEventListener('change', e => { const t = e.target, d = t.dataset; if (!A) return; if (d.sks && t.type !== 'range') cambiaStile(d.sks, t.type === 'checkbox' ? t.checked : d.sks === 'gr' ? Math.max(8, Math.min(96, +t.value || SC.GR)) : t.value); else if (d.skdata != null) { const id = scelti()[0].id, v = t.value.trim(); fai(A.s.L.map(x => { if (x.id !== id) return x; const n = Object.assign({}, x, { d: v }); if (!v) delete n.d; return n; })); } else if (d.sktipo != null) cambiaTipo(t.value); else if (['griglia', 'dir', 'cer'].includes(d.skc)) COMANDI[d.skc](); else if (d.skimg != null) { immagini(t.files); t.value = ''; } else if (t.classList.contains('skx')) { A.s.ex = t.value; salva(); } else if (d.skcoll) pannello(); });
  r.addEventListener('toggle', e => { if (e.target.dataset && e.target.dataset.skpiega != null && A) A.piega = e.target.open; }, true);
}
// copiare e incollare con i tasti del computer: dentro l'app restano forme, fuori diventano testo
const sulFoglio = () => A && !A.scr && (document.activeElement === cv() || document.activeElement === document.body && !$('v-schemi').hidden);
document.addEventListener('copy', e => { if (!sulFoglio() || !A.sel.size) return; COMANDI.copia(); COMANDI._t = SC.testo({ L: APP }); e.clipboardData.setData('text/plain', COMANDI._t); e.preventDefault(); });
document.addEventListener('cut', e => { if (!sulFoglio() || !A.sel.size) return; APP = scelti(); COMANDI._n = 0; COMANDI._t = SC.testo({ L: APP }); e.clipboardData.setData('text/plain', COMANDI._t); e.preventDefault(); COMANDI.elimina(); });
document.addEventListener('paste', e => { if (!sulFoglio() || !e.clipboardData) return; const t = e.clipboardData.getData('text/plain'), f = [...(e.clipboardData.files || [])].filter(x => /^image\//.test(x.type)); e.preventDefault(); e.stopPropagation(); if (f.length && !t) return immagini(f); if (APP.length && (!t || t === COMANDI._t)) return COMANDI.incolla(); if (t && t.trim()) { const n = SC.adatta(forma('nota', ...centro(), { t: t.trim().slice(0, SC.MAXT), w: t.length > 200 ? 320 : 180 }), mis); fai(A.s.L.concat([n]), { sel: [n.id] }); } }, true);

/* ---------- l'elenco degli schemi ---------- */
function miniatura(x) { const v = tutti()[x.dataset.skmini]; if (v && !v.via) x.innerHTML = v.L.length ? SC.svg(v, { tema: tema(), mis, img, sfondo: false, margine: 16 }) : ''; }
function elenco() {
  smonta(); const b = box(), L = vivi().sort((a, c) => (c[1].ts || 0) - (a[1].ts || 0)), tp = Object.entries(SC.TIPI).map(([k, n]) => [k, n, TP().QUANDO[k]]).concat(L.filter(x => x[1].mod).map(([id, v]) => ['mio:' + id, v.n, 'Un tuo modello.']));
  b.innerHTML = `<div class="sknu">${tp.map(([k, n, d]) => `<button type="button" class="sknb" data-sknuovo="${H(k)}">${TP().icona(k, { tema: tema(), mis })}<b${/^mio:/.test(k) ? ' translate="no"' : ''}>${H(/^mio:/.test(k) ? n : T(n))}</b><small>${H(T(d))}</small></button>`).join('')}</div>${L.length ? `<h2>${H(T('I tuoi schemi'))}</h2><ul class="skel">${L.map(([id, v]) => `<li><a href="#schemi/${H(id)}"><span class="skmini" data-skmini="${H(id)}" aria-hidden="true"></span><b translate="no">${H(v.n)}</b><small>${H(T(SC.TIPI[v.tipo] || 'Foglio libero'))}${v.ex && nomeEx(v.ex) ? ` · <span translate="no">${H(nomeEx(v.ex))}</span>` : ''}${v.mod ? ' · ' + H(T('modello')) : ''}${v.ia ? ' · ' + H(T('con l\'IA')) : ''}</small></a><button type="button" class="btn sm" data-skvia="${H(id)}" aria-label="${H(T('Elimina') + ' ' + v.n)}">${H(T('Elimina'))}</button></li>`).join('')}</ul>` : ''}`;
  b.querySelectorAll('.skmini').forEach((x, i) => (i < 12 ? miniatura(x) : setTimeout(() => x.isConnected && miniatura(x), 30 * (i - 11))));
}
function nuovo(o) { o = o || {}; const id = nid(); tutti()[id] = SC.pulisci(Object.assign({ n: T(SC.TIPI[o.tipo] && o.tipo !== 'libero' ? SC.TIPI[o.tipo] : 'Schema'), tipo: 'libero', at: PI.today() }, o)); tutti()[id].ts = Date.now(); PI.save(); return id; }
function apri(id) { location.hash = 'schemi/' + id; }
async function elimina(id) { const v = tutti()[id]; if (!v || v.via || !await window.CHIEDI({ titolo: 'Eliminare questo schema?', testo: 'Se c\'è anche come file sul computer, quel file resta.', percorsi: [['Schema', v.n]], si: 'Elimina', pericolo: 1 })) return false; if (A && A.id === id) { clearTimeout(tS); tS = 0; } tutti()[id] = { via: Date.now(), ts: Date.now() }; PI.save(); if (window.ALBERO) window.ALBERO.disegna(); if (A && A.id === id) { A = null; location.hash = 'schemi'; } else elenco(); return true; }
document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-sknuovo],[data-skvia]'); if (!t) return; if (t.dataset.skvia) return elimina(t.dataset.skvia); const k = t.dataset.sknuovo, ex = t.dataset.skex || ''; apri(nuovo(Object.assign({ ex }, TP().parti(k, nid, tutti())))); setTimeout(() => { if (A && A.s.auto && !/^mio:/.test(k)) { const e = A.s.L.find(TP().nodo); if (e && !A.scr) { scegli([e.id]); apriScrivi(e.id); } } }, 60); });
LAB.show_schemi = () => { const [, id, poi] = location.hash.slice(1).split('/'); if (id && poi === 'ricostruisci' && window.SCHEMIRICO) { smonta(); window.SCHEMIRICO.apri(id); } else if (id) { if (!A || A.id !== id) monta(id); } else elenco(); };
window.addEventListener('hashchange', () => { if (!/^#schemi(\/|$)/.test(location.hash)) smonta(); });
// dall'altro dispositivo o da una versione di prima: si vede subito, se qui non c'è niente in sospeso
window.addEventListener('piano-update', () => { if (!A) { if (/^#schemi$/.test(location.hash) && box() && !box().querySelector(':focus')) elenco(); return; } const v = tutti()[A.id]; if (!v || v.via) { A = null; location.hash = 'schemi'; return; } if (v.ts !== A.ts && !tS && !A.gesto && !A.scr) { const p = foto(); A.s = SC.pulisci(v); A.ts = v.ts; A.su.push(p); A.sel = new Set(); dopo(); clearTimeout(tS); tS = 0; A.ui.testa.querySelector('.skn').value = A.s.n; } });
window.addEventListener('pagehide', () => { if (A) { chiudiScrivi(); if (tS) salva(); } });
new MutationObserver(() => { if (A) { disegna(); pannello(); } }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
if (window.matchMedia) { const m = window.matchMedia('(prefers-color-scheme:dark)'); if (m.addEventListener) m.addEventListener('change', () => { if (A) { disegna(); pannello(); } }); }
const API = { fai, cambiaTipo, scegli, scelti, di, nid, mis, img, disegna, pannello, accanto, apriScrivi, chiudiScrivi, nuovaForma, centro, inquadra, mostra, vediTutto: () => vediTutto(), dice, T, H, tema, salva, COMANDI };
// il testo di una forma, da leggere o da cambiare con un passo che si annulla (web/matematicaui.js)
function testo(id, v) { const e = A && di(id); if (!e) return ''; if (v == null) return A.scr && A.scr.id === id ? A.scr.el.value : e.t || ''; chiudiScrivi(); fai(A.s.L.map(x => { if (x.id !== id) return x; const n = Object.assign({}, x, { t: String(v).slice(0, SC.MAXT) }); return x.k === 'l' ? n : SC.adatta(n, mis); }), { sel: [id] }); return v; }
window.SCHEMIUI = Object.assign({ stato: () => A, testo, nuovo, apri, elimina, elenco, mis, img, immagini, tema, nomeEx, salvaOra: () => { if (A) { chiudiScrivi(); if (tS) salva(); } } }, { API });
// riaprendo l'app proprio su uno schema si aspettano gli altri pezzi (elenco, ricostruisci, condividi), che arrivano dopo questo file
const parti = () => { if (/^#schemi(\/|$)/.test(location.hash)) LAB.show_schemi(); }; if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', parti); else parti();
})();
