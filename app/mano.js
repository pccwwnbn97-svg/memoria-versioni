/* Appunti a mano (docs/STRUTTURA.md, «La penna»): un lavoro di «I miei lavori», codice am:<id>. Si apre nel riquadro di destra, accanto a un PDF, a un
   video o a qualsiasi pagina; sul telefono riempie lo schermo. Nome, esame e tipo di carta stanno in st.miei.mano; i segni nell'archivio della penna
   (web/pennadati.js, codice «am» + id), le immagini a parte nello stesso archivio. Si scrive con lo stesso strato del lettore (web/pennaui.js). */
(() => {
const PE = window.PENNA, PD = window.PENNADATI, PU = window.PENNAUI, PI = window.PIANO, LAB = window.LAB, FO = window.FOGLIOUI; if (!PE || !PD || !PU || !PI || !LAB || !FO) return;
const H = LAB.H, T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t), NS = 'http://www.w3.org/2000/svg', A4 = [595, 842];
const CARTE = [['bianca', 'Bianca'], ['righe', 'A righe'], ['quadretti', 'A quadretti'], ['puntini', 'A puntini']], MIS = [['a4', 'Pagine A4'], ['lunga', 'Senza fine']];
const M = () => { const m = PI.st.miei; m.mano = m.mano || {}; return m.mano; }, di = id => { const x = M()[id]; return x && !x.via ? x : null; }, doc = id => 'am' + id;
let A = null;   // { id, el, I, Z, d, risp }
const nid = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
function nuovo(o) { o = o || {}; const id = nid(); M()[id] = { n: o.n || T('Appunti a mano'), ex: o.ex || '', uid: o.uid || '', carta: o.carta || 'righe', mis: o.mis || 'a4', at: PI.today(), ts: Date.now() }; PI.save(); return id; }
const tocca = id => { const x = di(id); if (!x) return; x.at = PI.today(); x.ts = Date.now(); clearTimeout(tocca.t); tocca.t = setTimeout(() => PI.save(), 600); };
async function chiedi(ex) {
  const L = Object.entries(M()).filter(([, v]) => v && !v.via).sort((a, b) => b[1].ts - a[1].ts).slice(0, 40);
  const r = await window.CHIEDI({ titolo: 'Appunti a mano', testo: 'Scrivi con la penna, con il dito o con il mouse. Restano in «I miei lavori».', campi: [{ k: 'c', t: 'Carta', tipo: 'scelta', v: 'righe', voci: CARTE.map(([k, t]) => [k, T(t)]).concat(L.length ? [{ t: T('Appunti che ci sono già'), voci: L.map(([k, v]) => ['am|' + k, v.n]) }] : []) }, { k: 'm', t: 'Misura', tipo: 'scelta', v: 'a4', voci: MIS.map(([k, t]) => [k, T(t)]) }, { k: 'n', t: 'Titolo', v: '', max: 160 }], si: 'Apri' }); if (!r) return '';
  const id = r.c.startsWith('am|') ? r.c.slice(3) : nuovo({ n: r.n, ex: ex == null ? FO.casa() : ex, carta: r.c, mis: r.m }); await apri(id); return id;
}

/* ---------- la pagina ---------- */
const larga = () => Math.max(200, A.el.querySelector('.ama-b').clientWidth - 24);
async function apri(id, risp) {
  const x = di(id); if (!x) return false; await PD.parti(); const k = doc(id); if (!PD.voce(k)) PD.nuovo({ id: k, path: '', nome: x.n, imp: '' });
  const el = FO.ospita(chiuso); if (!el) return false; const d = { id: k }; A = { id, el, d, risp: risp || null }; el.classList.toggle('ama-risp', !!risp);
  el.innerHTML = `<header><input class="fgn" data-mnn maxlength="160" value="${H(x.n)}" aria-label="${H(T('Titolo'))}"><button type="button" class="btn sm" data-versioni="am:${H(k)}">${H(T('Versioni'))}</button><button type="button" class="btn sm" data-condividi="mi:am:${H(id)}">${H(T('Condividi'))}</button><button type="button" class="btn sm" data-salvain="am:${H(id)}">${H(T('Salva in…'))}</button><button type="button" class="x" data-mn="chiudi" aria-label="${H(T('Chiudi il foglio'))}">×</button></header>
    ${risp ? '<div class="ama-q" data-mnq></div>' : ''}<div class="ama-t"><div class="pnb" id="mnBar" role="toolbar" aria-label="${H(T('Penna'))}"></div><details class="ama-r"${innerWidth > 700 && !risp ? ' open' : ''}><summary class="small">${H(T('Carta, pagine e altro'))}</summary><div class="row"><label class="small">${H(T('Carta'))} <select data-mnc>${CARTE.map(([c, t]) => `<option value="${c}"${c === x.carta ? ' selected' : ''}>${H(T(t))}</option>`).join('')}</select></label>
      <button type="button" class="btn sm" data-mn="pagina"${x.mis === 'lunga' ? ' hidden' : ''}>${H(T('Aggiungi una pagina'))}</button><button type="button" class="btn sm" data-mn="testo">${H(T('Testo'))}</button><button type="button" class="btn sm" data-mn="immagine">${H(T('Immagine'))}</button>${window.MATEMATICAUI ? `<button type="button" class="btn sm" data-mn="formula">${H(T('Formula'))}</button>` : ''}<input type="file" accept="image/png,image/jpeg,image/webp" hidden data-mnf><button type="button" class="btn sm" data-mn="elimina">${H(T('Elimina'))}</button></div></details></div>
    <div class="ama-b" tabindex="0" aria-label="${H(T('Appunti a mano'))}"><div class="vpdf"></div></div>`;
  if (risp) domanda(); const B = el.querySelector('.ama-b'); A.I = PU.attacca({ el: B, barra: () => el.isConnected && A && A.el === el ? el.querySelector('#mnBar') : null, doc: () => d, crea: () => k, oggetto, tocca: (i, n) => { tocca(id); cresce(n); }, giro: S => (S.ids.length === 1 && 'ixf'.includes(S.pg.tr[S.ids[0]].t) ? (S.pg.tr[S.ids[0]].t !== 'i' ? bot('modifica', 'Modifica') : '') + bot('piu', 'Più grande') + bot('meno', 'Più piccolo') : ''), fai, fuori: () => { const b = el.querySelector('[data-mn=chiudi]'); if (b) b.focus(); } });
  A.Z = window.ZOOM.su(B, { pezzi: '.pg', applica: z => B.style.setProperty('--pw', larga() * z), largo: () => 1, intera: () => (B.clientHeight - 24) / (larga() * A4[1] / A4[0]), doppio: false, fermo: () => A && A.I.on });
  await pagine(); A.I.accendi(true); B.style.setProperty('--pw', larga()); return true;
}
const bot = (k, t) => `<button type="button" class="btn sm" data-pngiro="${k}">${H(T(t))}</button>`;
function chiuso() { const a = A; A = null; if (a) { a.el.classList.remove('ama-risp'); if (a.I) a.I.accendi(false); if (a.risp && a.risp.chiuso) a.risp.chiuso(); const x = di(a.id); if (x) PI.save(); } }
async function pagine() {
  const a = A, x = di(a.id), N = PD.numeri(a.d.id), V = a.el.querySelector('.vpdf'); if (!N.length) { PD.nuovaPagina(a.d.id, 1, A4[0], A4[1], 0).carta = x.carta === 'bianca' ? undefined : x.carta; N.push(1); }
  const P = []; for (const n of N) P.push([n, await PD.pagina(a.d.id, n) || PD.nuovaPagina(a.d.id, n, A4[0], A4[1], 0)]); if (A !== a) return; await immagini(P.map(p => p[1])); if (A !== a) return;
  V.innerHTML = P.map(([n]) => `<div class="pg ama-p" data-n="${n}"><span class="ama-c" aria-hidden="true"></span><span class="pgn">${n}</span></div>`).join('');
  for (const [n, pg] of P) { const e = V.querySelector(`[data-n="${n}"]`); misura(e, pg); a.I.disegna(e, pg); }
}
function misura(e, pg) { const x = di(A.id); e._mis = [pg.w, pg.h, 0]; e.style.setProperty('--ar', pg.h / pg.w); e.querySelector('.ama-c').innerHTML = x.carta === 'bianca' ? '' : `<svg xmlns="${NS}" viewBox="0 0 ${pg.w} ${pg.h}">${PE.carta(x.carta, pg.w, pg.h)}</svg>`; pg.carta = x.carta === 'bianca' ? undefined : x.carta; }
// il foglio senza fine si allunga da solo quando si arriva in fondo
async function cresce(n) { const a = A, x = a && di(a.id); if (!x || x.mis !== 'lunga') return; const pg = await PD.pagina(a.d.id, n), V = PE.vivi(pg).map(z => z[1]); if (!V.length) return; const b = PE.scatolaDi(V)[3]; if (b < pg.h - 250 || pg.h > 150000) return; pg.h += A4[1]; PD.salva(a.d.id, n, []); const e = a.el.querySelector(`.pg[data-n="${n}"]`); if (A === a && e) { misura(e, pg); a.I.disegna(e, pg); } }

/* ---------- testi, formule e immagini dentro la pagina ---------- */
const IMM = new Map();
async function immagini(P) { for (const pg of P) for (const [, s] of PE.vivi(pg)) if (s.t === 'i' && !IMM.has(s.s)) { const u = await PD.immagine(s.s); if (u) IMM.set(s.s, u); } }
function oggetto(g, s) {
  const [x, y, w, h] = s.b; if (s.t === 'i') { const u = IMM.get(s.s), i = document.createElementNS(NS, u ? 'image' : 'rect'); for (const [k, v] of Object.entries({ x, y, width: w, height: h })) i.setAttribute(k, v); if (u) { i.setAttribute('href', u); i.setAttribute('preserveAspectRatio', 'none'); } else { i.setAttribute('fill', '#eee'); i.setAttribute('stroke', '#999'); } g.appendChild(i); return; }
  if (s.t === 'f' && window.MATEMATICA) { const o = document.createElementNS(NS, 'foreignObject'); for (const [k, v] of Object.entries({ x, y, width: w, height: h })) o.setAttribute(k, v); const d = document.createElement('div'); d.className = 'ama-f'; d.style.cssText = `font-size:${s.w}px;color:${s.c}`; const fai = () => { const r = window.MATEMATICA.disegna(s.s, true); if (r.html) d.innerHTML = r.html; else d.textContent = s.s; }; fai(); if (!window.katex) window.MATEMATICA.carica().then(fai); o.appendChild(d); g.appendChild(o); return; }
  PE.righe(s.s, w, s.w).forEach((r, i) => { const t = document.createElementNS(NS, 'text'); t.setAttribute('x', x); t.setAttribute('y', y + s.w * (1 + i * 1.3)); t.setAttribute('font-size', s.w); t.setAttribute('fill', s.c); t.textContent = r; g.appendChild(t); });
}
// dove mettere una cosa nuova: dove si sta guardando
function posto(w, h) { const p = A.I.paginaQui(), r = p.getBoundingClientRect(), b = A.el.querySelector('.ama-b').getBoundingClientRect(), k = (r.width || 1) / p._mis[0], y = Math.max(30, Math.min(p._mis[1] - h - 20, (b.top + b.height * 0.25 - r.top) / k)); return { p, b: [Math.max(20, (p._mis[0] - w) / 2), y, w, h].map(v => Math.round(v * 10) / 10) }; }
const scatolaTesto = (t, w, c) => [w, PE.righe(t, w, c).length * c * 1.3 + 4];
const scatolaFormula = f => { const n = (window.MATEFUORI ? window.MATEFUORI.lineare(f) : f).length; return [Math.max(90, Math.min(520, n * 12 + 40)), /\\(frac|int|sum|prod|lim|begin|binom)/.test(f) ? 74 : 44]; };
// sotto a quello che c'è già, così una cosa nuova non copre la precedente
function libero(pg, b, alto) { let y = b[1]; for (let i = 0; i < 60; i++) { const s = PE.vivi(pg).map(z => PE.scatola(z[1])).find(k => k[0] < b[0] + b[2] && k[2] > b[0] && k[1] < y + b[3] && k[3] > y); if (!s) return y; y = s[3] + 8; if (y + b[3] > alto - 10) break; } return b[1]; }
async function metti(s, w, h) { const a = A, q = posto(w, h), pg0 = await PD.pagina(a.d.id, +q.p.dataset.n); if (pg0) q.b[1] = Math.round(libero(pg0, q.b, q.p._mis[1]) * 10) / 10; const ids = await a.I.applica(q.p, [], [Object.assign({ c: PU.pref.cp, w: 15 }, s, { b: q.b })]); if (A !== a || !ids.length) return; a.I.prendi(q.p, await PD.pagina(a.d.id, +q.p.dataset.n), ids); }
const chiediTesto = v => window.CHIEDI({ titolo: 'Testo', campi: [{ k: 't', t: 'Testo', tipo: 'lungo', v: v || '', max: 4000 }], si: 'Metti' });
async function daFile(f) {
  if (!f || !/^image\/(png|jpeg|webp)$/.test(f.type) || f.size > 30e6) return A && A.I.msg('Serve un\'immagine PNG, JPG o WebP, fino a 30 MB.');
  const u = URL.createObjectURL(f), im = new Image(); try { await new Promise((ok, no) => { im.onload = ok; im.onerror = no; im.src = u; }); const k = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); const url = c.toDataURL(f.type === 'image/jpeg' ? 'image/jpeg' : 'image/png', 0.85); if (!A) return; await mettiImmagine(url, c.width, c.height); }
  catch (e) { if (A) A.I.msg('Questa immagine non si legge.'); } finally { URL.revokeObjectURL(u); }
}
async function mettiImmagine(url, W, Hh) { const k = await PD.mettiImmagine(url); IMM.set(k, url); const w = Math.min(420, W), h = w * Hh / W, z = Math.min(1, 560 / h); await metti({ t: 'i', s: k }, w * z, h * z); }
async function fai(k, S) {
  const s = S.pg.tr[S.ids[0]], a = A; if (!s) return; let n = null;
  if (k === 'piu' || k === 'meno') { const f = k === 'piu' ? 1.2 : 1 / 1.2; n = Object.assign(PE.nudo(s), { b: [s.b[0], s.b[1], Math.max(20, s.b[2] * f), Math.max(10, s.b[3] * f)], w: s.t === 'i' ? s.w : Math.max(6, Math.min(60, s.w * f)) }); }
  else if (s.t === 'x') { const r = await chiediTesto(s.s); if (!r) return; const [w, h] = scatolaTesto(r.t, s.b[2], s.w); n = Object.assign(PE.nudo(s), { s: r.t, b: [s.b[0], s.b[1], w, h] }); if (!r.t) n = 0; }
  else if (s.t === 'f') { const r = await window.MATEMATICAUI.chiedi({ f: s.s }); if (!r) return; const [w, h] = scatolaFormula(r.f), z = s.w / 20; n = Object.assign(PE.nudo(s), { s: r.f, b: [s.b[0], s.b[1], w * z, h * z] }); }
  if (A !== a) return; const ids = await a.I.applica(S.p, S.ids, n ? [n] : []); if (ids.length) a.I.prendi(S.p, S.pg, ids);
}
document.addEventListener('click', async e => {
  const q = e.target.closest && e.target.closest('[data-mano]'); if (q) { const v = q.dataset.mano; if (v) apri(v); else chiedi(); return; }
  const b = e.target.closest && e.target.closest('[data-mn]'); if (!b || !A || !A.el.contains(b)) return; const k = b.dataset.mn, a = A;
  if (k === 'chiudi' || k === 'fatto') return FO.congeda(); if (k === 'confronta') { a.risp.ora = true; domanda(); const q = a.el.querySelector('[data-mnvoto]'); if (q) q.focus(); return; } if (k === 'elimina') return elimina(a.id); if (k === 'immagine') return a.el.querySelector('[data-mnf]').click();
  if (k === 'pagina') { const N = PD.numeri(a.d.id), n = N[N.length - 1] + 1; PD.nuovaPagina(a.d.id, n, A4[0], A4[1], 0); a.I.lascia(); await pagine(); await PD.salva(a.d.id, n, []); tocca(a.id); const p = a.el.querySelector(`.pg[data-n="${n}"]`); if (p && p.scrollIntoView) p.scrollIntoView({ block: 'start' }); return; }
  if (k === 'testo') { const r = await chiediTesto(); if (r && r.t && A === a) metti({ t: 'x', s: r.t }, ...scatolaTesto(r.t, 340, 15)); return; }
  if (k === 'formula') { const r = await window.MATEMATICAUI.chiedi({}); if (r && r.f && A === a) metti({ t: 'f', s: r.f, w: 20 }, ...scatolaFormula(r.f)); }
});
document.addEventListener('change', e => { if (!A || !A.el.contains(e.target)) return; const x = di(A.id); if (e.target.matches('[data-mnf]')) { const f = e.target.files[0]; e.target.value = ''; return daFile(f); } if (e.target.matches('[data-mnc]') && x) { x.carta = e.target.value; tocca(A.id); const a = A; (async () => { for (const p of a.el.querySelectorAll('.ama-p')) { const pg = await PD.pagina(a.d.id, +p.dataset.n); if (pg && A === a) { misura(p, pg); PD.salva(a.d.id, +p.dataset.n, []); } } })(); } });
document.addEventListener('input', e => { if (A && e.target.matches && e.target.matches('[data-mnn]')) { const x = di(A.id); if (x) { x.n = e.target.value.trim() || T('Appunti a mano'); tocca(A.id); PD.cambia(A.d.id, { nome: x.n }); } } });
document.addEventListener('paste', e => { if (!A || /^(INPUT|TEXTAREA)$/.test(e.target.tagName) || !A.el.contains(document.activeElement)) return; const f = [...((e.clipboardData || {}).files || [])].find(x => /^image\//.test(x.type)); if (f) { e.preventDefault(); daFile(f); } });
window.addEventListener('resize', () => { if (A) { clearTimeout(apri.t); apri.t = setTimeout(() => { if (A) A.Z.vai(A.Z.z); }, 200); } });
window.addEventListener('penna-cambiata', () => { if (A) { A.I.azzera(); A.I.barra(); pagine(); } });
// tolto da un altro dispositivo o dall'elenco: il riquadro si chiude
window.addEventListener('piano-update', () => { if (A && !di(A.id)) FO.congeda(); });
async function elimina(id) { const x = di(id); if (!x || !await window.CHIEDI({ titolo: 'Eliminare questi appunti a mano?', testo: 'Non si potranno riprendere, se non da una copia dei dati.', percorsi: [['Appunti a mano', x.n]], si: 'Elimina', pericolo: 1 })) return false; if (A && A.id === id) FO.congeda(); M()[id] = { via: Date.now(), ts: Date.now() }; PI.save(); await PD.elimina(doc(id)); if (window.MIEIUI) window.MIEIUI.ridisegna(); return true; }

/* ---------- rispondere a mano: si scrive, si confronta a occhio con la fonte, ci si dà un voto. L'app non legge la grafia ---------- */
// o = { n, ex, uid, testo, fonte: () => html, voto: ok => …, prova: 1 se è una simulazione (niente fonte né voto: si correggono alla consegna), id, chiuso }
const VOTI = [[0, 'Poco'], [0.5, 'A metà'], [1, 'Quasi tutto']];
function domanda() {
  const r = A && A.risp, b = A && A.el.querySelector('[data-mnq]'); if (!b) return;
  b.innerHTML = `<p translate="no"><b>${H(r.testo)}</b></p>` + (r.prova ? `<div class="row"><button type="button" class="btn sm pri" data-mn="fatto">${H(T('Torna alla prova'))}</button></div>` : !r.ora ? `<p class="small">${H(T('Scrivi a memoria. Poi confronti tu con la fonte: l\'app non legge la tua scrittura.'))}</p><div class="row"><button type="button" class="btn sm pri" data-mn="confronta">${H(T('Ho finito: confronto'))}</button></div>`
    : `<div class="ama-s" tabindex="0" role="group" aria-label="${H(T('La fonte'))}">${r.fonte()}</div>${r.dato == null ? `<div class="row" role="group" aria-label="${H(T('Quanto c\'era?'))}"><span class="small">${H(T('Quanto c\'era?'))}</span>${VOTI.map(([v, t]) => `<button type="button" class="btn sm" data-mnvoto="${v}">${H(T(t))}</button>`).join('')}</div>` : `<div class="row"><span class="small" role="status">${H(T(r.conta ? 'Segnato fra le prove dell\'argomento.' : 'Segnato. Senza un argomento scelto non conta per la padronanza.'))}</span><button type="button" class="btn sm pri" data-mn="fatto">${H(T('Chiudi'))}</button></div>`}`);
}
async function rispondi(o) { let id = o.id && di(o.id) ? o.id : ''; if (!id) id = nuovo({ n: T('Risposta a mano') + ' - ' + String(o.n || o.testo).slice(0, 90), ex: o.ex, uid: o.uid }); return await apri(id, Object.assign({}, o, { ora: false, dato: null })) ? id : ''; }
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-mnvoto]'), r = A && A.risp; if (!b || !r || r.dato != null) return; r.dato = +b.dataset.mnvoto; r.conta = !!(r.voto && r.voto(r.dato)); domanda(); const q = A.el.querySelector('[data-mn=fatto]'); if (q) q.focus(); });
// le risposte a mano dentro un'altra pagina (la correzione di una prova): si guardano, si aprono
async function viste(dove) { await PD.parti(); for (const b of dove.querySelectorAll('[data-manovista]')) { const id = b.dataset.manovista; if (!di(id)) { b.textContent = T('Questa risposta a mano non c\'è più.'); continue; } const P = await PD.tutte(doc(id)); await immagini(Object.values(P)); b.innerHTML = Object.values(P).filter(g => PE.vivi(g).length).map(g => PE.svg(g, { sfondo: 1, img: k => IMM.get(k) || '' }).replace(/viewBox="[^"]*" width="[^"]*" height="[^"]*"/, () => { const s = PE.scatolaDi(PE.vivi(g).map(z => z[1])), y = Math.max(0, s[1] - 20), h = Math.min(g.h, s[3] + 20) - y; return `viewBox="0 ${y} ${g.w} ${h}"`; })).join('') || `<span class="mut">${H(T('Il foglio è vuoto.'))}</span>`; } }
if (window.COMANDI && window.COMANDI.registra) window.COMANDI.registra(() => [{ id: 'mano:apri', t: 'Appunti a mano', altri: 'penna|scrivi a mano|foglio bianco|quaderno|tablet', fai: () => chiedi() }]);

/* ---------- la pagina in Studia › Crea ---------- */
function elenco() { const b = document.getElementById('mnBox'); if (!b) return; const L = Object.entries(M()).filter(([, v]) => v && !v.via).sort((a, c) => c[1].ts - a[1].ts), g = d => (/^\d{4}-/.test(d || '') ? d.split('-').reverse().join('/') : ''), nome = k => { const e = k && window.DATI && window.DATI.voce(k), l = k && PI.lavori.di(k); return l ? l.n : e ? e.x.n : ''; };
  b.innerHTML = `<div class="row"><button type="button" class="btn pri" data-mano="">${H(T('Nuovi appunti a mano'))}</button></div>${L.length ? `<ul class="ama-l">${L.map(([id, v]) => `<li><button type="button" class="ama-v" data-mano="${H(id)}"><b translate="no">${H(v.n)}</b><span class="small mut">${[nome(v.ex) && `<span translate="no">${H(nome(v.ex))}</span>`, g(v.at)].filter(Boolean).join(' · ')}</span></button></li>`).join('')}</ul>` : `<p class="mut">${H(T('Ancora niente. Apri un foglio bianco e prova: si può scrivere con la penna, con il dito o con il mouse.'))}</p>`}`; }
LAB.show_mano = () => { elenco(); const id = location.hash.split('/')[1]; if (id && (!A || A.id !== id)) apri(id); };
window.addEventListener('piano-update', () => { if (/^#mano/.test(location.hash) && !(document.activeElement && document.activeElement.closest && document.activeElement.closest('#mnBox'))) elenco(); });
if (/^#mano(\/|$)/.test(location.hash)) LAB.show_mano();
window.MANOUI = { rispondi, viste, elenco, apri, chiedi, nuovo, elimina, di, doc, aperto: () => A, mettiImmagine, immagini, img: k => IMM.get(k) || '', daFile, metti: (s, w, h) => metti(s, w, h) };
})();
