/* L'aspetto a modo mio (docs/STRUTTURA.md, «L'aspetto»): caricato per primo, così la pagina nasce già con i suoi colori.
   Qui ci sono i valori, i controlli e l'applicazione; la scheda sta in web/aspettoui.js (Impostazioni › Aspetto).
   Un tema è solo un elenco di valori controllati uno per uno (pulisci): mai CSS, codice o indirizzi di rete, neanche da un file.
   Si salva su questo dispositivo (memoria.aspetto) e nel piano (st.aspetto), che va nella copia e sul telefono.
   { v, chiaro: { c, fondo }, scuro: { c, fondo }, forma, dalle, alle, img, salvati: { id: { n, m, t, ts } | { via, ts } }, ts }
   Quale dei due si usa: memoria.tema = '' (come il sistema), light, dark, ora. Cmd o Ctrl+Maiusc+0: torna all'originale. */
(function (root) {
'use strict';
const ORIG = { chiaro: { bg: '#ffffff', ink: '#1d1533', he: '#33246e', eo: '#d4336c', card: '#ffffff' }, scuro: { bg: '#13101a', ink: '#eee8f6', he: '#251c4d', eo: '#ff6f9c', card: '#201a2c' } };
// che cosa si può colorare; quello che non è scelto si ricava dagli altri
const COLORI = [['bg', 'Sfondo'], ['ink', 'Testo'], ['card', 'Riquadri'], ['he', 'Intestazioni'], ['eo', 'Pulsanti'], ['link', 'Collegamenti'], ['menu', 'Menu'], ['ico', 'Scritte e icone del menu'], ['hl', 'Evidenziatore']];
const CARATTERI = { app: ['Quello di Memoria', ''], sistema: ['Del computer o del telefono', 'system-ui,-apple-system,"Segoe UI",sans-serif'], inter: ['Inter', 'Inter,system-ui,sans-serif'], sora: ['Sora', 'Sora,Inter,system-ui,sans-serif'], grazie: ['Con le grazie', 'Georgia,"Times New Roman",serif'], macchina: ['Da macchina da scrivere', 'ui-monospace,Menlo,Consolas,monospace'], tondo: ['Tondo', 'ui-rounded,"Arial Rounded MT Bold","Segoe UI",system-ui,sans-serif'] };
const FORMA = { ft: { t: 'Carattere dei titoli', v: Object.keys(CARATTERI), d: 'app' }, fc: { t: 'Carattere del testo', v: Object.keys(CARATTERI), d: 'app' },
  gt: { t: 'Grandezza dei titoli', n: 1, v: ['0.8', '0.9', '1', '1.15', '1.3'], d: '1' }, gc: { t: 'Grandezza del testo', n: 1, v: ['0.9', '1', '1.1', '1.2', '1.35', '1.5'], d: '1' },
  ang: { t: 'Angoli', n: 1, v: ['0', '0.5', '1', '1.6'], nomi: ['Dritti', 'Poco tondi', 'Tondi', 'Molto tondi'], d: '1' }, bor: { t: 'Bordi', v: ['no', '1px', '2px'], nomi: ['Nascosti nei riquadri', 'Sottili', 'Spessi'], d: '1px' },
  omb: { t: 'Ombre', n: 1, v: ['0', '1', '2'], nomi: ['Nessuna', 'Leggere', 'Anche sotto i riquadri'], d: '1' }, sp: { t: 'Spazi', n: 1, v: ['0.6', '1', '1.4'], nomi: ['Compatti', 'Normali', 'Larghi'], d: '1' },
  ico: { t: 'Grandezza del menu', n: 1, v: ['0.9', '1', '1.15', '1.3'], d: '1' } };
const T = (n, m, bg, ink, card, he, eo, x) => ({ n, m, t: { c: Object.assign({ bg, ink, card, he, eo }, x) } });
const PRONTI = {
  originale: { n: 'Originale chiaro', m: 'chiaro', t: { c: {} } }, carta: T('Carta', 'chiaro', '#faf6ec', '#3a2f22', '#fffdf6', '#6b4a2e', '#a4441c', { menu: '#f3ebda' }), bosco: T('Bosco', 'chiaro', '#f5faf4', '#17301f', '#ffffff', '#1f5134', '#24713f', { menu: '#e9f3e8' }),
  mare: T('Mare', 'chiaro', '#f4f9fc', '#10283a', '#ffffff', '#0f4c75', '#0b6aa2', { menu: '#e6f1f8' }), pesca: T('Pesca', 'chiaro', '#fff7f2', '#40221b', '#ffffff', '#8a3b2a', '#c2410c', { menu: '#ffebe0' }), nitido: T('Bianco e nero', 'chiaro', '#ffffff', '#000000', '#ffffff', '#000000', '#0000c8', { link: '#0000c8' }),
  originales: { n: 'Originale scuro', m: 'scuro', t: { c: {} } }, notte: T('Notte blu', 'scuro', '#0d1420', '#e6edf7', '#162133', '#13294b', '#7ab8ff'), abete: T('Abete', 'scuro', '#0e1612', '#e4f0e8', '#17241d', '#1b4230', '#6fd39a'), ardesia: T('Ardesia', 'scuro', '#17191c', '#eceef1', '#22262b', '#30363d', '#f2b84b'), brace: T('Brace', 'scuro', '#17100e', '#f7eae4', '#251a17', '#4a2018', '#ff9b73'), nitidos: T('Nero e giallo', 'scuro', '#000000', '#ffffff', '#0d0d0d', '#1a1a1a', '#ffe14d', { link: '#ffe14d' }) };

/* ---------- conti sui colori ---------- */
const HEX = /^#[0-9a-f]{6}$/;
function hex(v) { let s = String(v || '').trim().toLowerCase(); if (/^#?[0-9a-f]{3}$/.test(s)) s = s.replace('#', '').replace(/./g, '$&$&'); if (/^[0-9a-f]{6}$/.test(s)) s = '#' + s; return HEX.test(s) ? s : ''; }
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const daRgb = a => '#' + a.map(x => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('');
const mescola = (a, b, q) => { const A = rgb(a), B = rgb(b); return daRgb(A.map((x, i) => x * (1 - q) + B[i] * q)); };
const luce = h => { const [r, g, b] = rgb(h).map(x => { x /= 255; return x <= .04045 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; };
const contrasto = (a, b) => { const x = luce(a), y = luce(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const sopra = f => (contrasto('#ffffff', f) >= contrasto('#14101c', f) ? '#ffffff' : '#14101c');
// il colore più vicino a c che si legge su tutti gli sfondi dati (almeno min a 1)
function vicino(c, fondi, min) {
  min = min || 4.5; const ok = x => fondi.every(f => contrasto(x, f) >= min); if (ok(c)) return c;
  for (let i = 1; i <= 100; i++) for (const v of ['#000000', '#ffffff']) { const x = mescola(c, v, i / 100); if (ok(x)) return x; }
  return ['#000000', '#ffffff'].sort((a, b) => Math.min(...fondi.map(f => contrasto(b, f))) - Math.min(...fondi.map(f => contrasto(a, f))))[0];
}

/* ---------- solo valori controllati ---------- */
const ogg = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
const num = (v, a, b, d) => (typeof v === 'number' && isFinite(v) ? Math.max(a, Math.min(b, Math.round(v))) : d);
const ora = (v, d) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(String(v)) ? String(v) : d);
const nome = v => String(v == null ? '' : v).replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069<>]/g, ' ').trim().slice(0, 40);
function pulisciTema(t) {
  const x = ogg(t), c = {}, f = ogg(x.fondo), o = { c };
  for (const [k] of COLORI) { const h = typeof ogg(x.c)[k] === 'string' ? hex(x.c[k]) : ''; if (h) c[k] = h; }
  if (f.tipo === 'sfumato' && hex(f.b)) o.fondo = { tipo: 'sfumato', b: hex(f.b), gradi: num(f.gradi, 0, 360, 160) };
  if (f.tipo === 'immagine') o.fondo = { tipo: 'immagine', velo: num(f.velo, 50, 95, 80) };
  const tr = num(x.tr, 40, 100, 100); if (tr < 100) o.tr = tr;
  return o;
}
function pulisciForma(f) { const x = ogg(f), o = {}; for (const [k, d] of Object.entries(FORMA)) if (d.v.includes(String(x[k])) && String(x[k]) !== d.d) o[k] = String(x[k]); return o; }
const IMG = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/, MAXIMG = 260000;
function pulisci(a) {
  const x = ogg(a), o = { v: 1, chiaro: pulisciTema(x.chiaro), scuro: pulisciTema(x.scuro), forma: pulisciForma(x.forma), dalle: ora(x.dalle, '20:00'), alle: ora(x.alle, '07:00'), img: typeof x.img === 'string' && x.img.length <= MAXIMG && IMG.test(x.img) ? x.img : '', salvati: {}, ts: +x.ts || 0 };
  for (const [k, v] of Object.entries(ogg(x.salvati)).slice(0, 200)) { if (!/^[a-z0-9]{4,20}$/.test(k)) continue; const s = ogg(v); o.salvati[k] = s.via ? { via: 1, ts: +s.ts || 0 } : { n: nome(s.n) || 'Tema', m: s.m === 'scuro' ? 'scuro' : 'chiaro', t: pulisciTema(s.t), forma: pulisciForma(s.forma), ts: +s.ts || 0 }; }
  return o;
}
// due dispositivi: l'aspetto più recente, e tutti i temi con un nome (un tema tolto resta tolto)
function unisci(a, b) {
  if (!a || !b) return pulisci(a || b); const A = pulisci(a), B = pulisci(b), o = B.ts > A.ts ? B : A, S = Object.assign({}, A.salvati);
  for (const [k, v] of Object.entries(B.salvati)) if (!S[k] || v.ts > S[k].ts) S[k] = v;
  return Object.assign({}, o, { salvati: S });
}
/* il file da mandare: i colori e la forma, mai l'immagine */
const TIPO = 'memoria-aspetto';
const esporta = s => JSON.stringify({ tipo: TIPO, v: 1, n: nome(s.n), m: s.m, t: pulisciTema(s.t), forma: pulisciForma(s.forma) }, null, 1);
function leggi(testo) {
  if (String(testo).length > 20000) throw new Error('Questo file è troppo grande per essere un tema.');
  let x; try { x = JSON.parse(testo); } catch (e) { x = null; }
  if (!x || x.tipo !== TIPO) throw new Error('Questo file non è un tema di Memoria.');
  const t = pulisciTema(x.t); if (t.fondo && t.fondo.tipo === 'immagine') delete t.fondo;
  const forma = pulisciForma(x.forma); if (!Object.keys(t.c).length && !t.fondo && !Object.keys(forma).length) throw new Error('In questo file non c\'è nessun colore da usare.');
  return { n: nome(x.n) || 'Tema ricevuto', m: x.m === 'scuro' ? 'scuro' : 'chiaro', t, forma };
}

/* ---------- da un tema ai valori delle variabili ---------- */
const pieni = (t, m) => Object.assign({}, ORIG[m], t.c);
// lo sfondo vero dietro il testo: con la sfumatura sono due colori, con l'immagine il caso peggiore è bianco o nero sotto il velo
function sfondi(t, m) { const c = pieni(t, m), f = t.fondo; if (!f) return [c.bg]; if (f.tipo === 'sfumato') return [c.bg, f.b]; return ['#ffffff', '#000000'].map(x => mescola(x, c.bg, f.velo / 100)); }
function riquadri(t, m) { const c = pieni(t, m), q = (t.tr || 100) / 100; return q === 1 ? [c.card] : sfondi(t, m).map(b => mescola(b, c.card, q)); }
function variabili(t, m) {
  const o = {}, d = t.c, c = pieni(t, m), O = ORIG[m]; if (!Object.keys(d).length) return o;
  const cambia = (...k) => k.some(x => d[x] && d[x] !== O[x]);
  for (const k of ['bg', 'ink', 'he', 'eo', 'card']) if (d[k]) o['--' + k] = d[k];
  if (cambia('bg', 'ink', 'card')) { o['--line'] = mescola(c.bg, c.ink, m === 'scuro' ? .18 : .14); o['--soft'] = mescola(c.bg, c.ink, .045); o['--mut'] = vicino(mescola(c.ink, c.bg, .32), [c.bg, c.card, o['--soft']]); }
  if (cambia('he')) o['--on-he'] = sopra(c.he); if (cambia('eo')) o['--on-eo'] = sopra(c.eo);
  if (d.link) o['--link'] = d.link; else if (cambia('bg', 'eo', 'card')) o['--link'] = vicino(c.eo, sfondi(t, m).concat(riquadri(t, m), o['--soft'] || []));
  if (cambia('bg', 'card')) { const st = m === 'scuro' ? { ok: '#5fcf8f', ko: '#ff8f86', warn: '#f0b35e' } : { ok: '#1b7a43', ko: '#b3261e', warn: '#955200' }; for (const [k, v] of Object.entries(st)) { o['--' + k] = vicino(v, [c.bg, c.card]); o['--' + k + '-bg'] = mescola(c.card, v, .18); } }
  if (d.hl) { o['--hl'] = d.hl; o['--on-hl'] = sopra(d.hl); }
  if (d.menu || d.ico) { const f = d.menu || c.card, i = d.ico || (contrasto(c.ink, f) >= 4.5 ? c.ink : sopra(f)); Object.assign(o, { '--menu': f, '--menu-ink': i, '--menu-mut': vicino(mescola(i, f, .3), [f]), '--menu-line': mescola(f, i, .18), '--menu-soft': mescola(f, i, .1) }); o['--menu-att'] = vicino(c.eo, [f, o['--menu-soft']]); }
  return o;
}
// i testi che non si leggono, con il colore più vicino che si legge
function avvisi(t, m) {
  const c = pieni(t, m), B = sfondi(t, m), Q = riquadri(t, m), L = [], V = variabili(t, m), menu = c.menu || c.card;
  const prova = (k, col, fondi, testo) => { const p = Math.min(...fondi.map(f => contrasto(col, f))); if (p < 4.5) { const v = vicino(col, fondi); L.push({ k, testo, ora: Math.floor(p * 10) / 10, proposto: v, basta: fondi.every(f => contrasto(v, f) >= 4.5) }); } };
  prova('ink', c.ink, B.concat(Q), 'Il testo si legge poco sullo sfondo o sui riquadri.');
  if (c.link) prova('link', V['--link'] || c.link, B.concat(Q), 'I collegamenti si leggono poco.');
  if (c.ico) prova('ico', c.ico, [menu], 'Le scritte del menu si leggono poco.');
  return L;
}
const pure = { ORIG, COLORI, CARATTERI, FORMA, PRONTI, hex, mescola, contrasto, sopra, vicino, pulisci, pulisciTema, pulisciForma, unisci, esporta, leggi, variabili, avvisi, sfondi, TIPO, MAXIMG };
if (typeof module === 'object' && module.exports) { module.exports = pure; return; }

/* ---------- su questa pagina ---------- */
const D = document.documentElement, K = 'memoria.aspetto', KT = 'memoria.tema', LS = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } } };
let S, passi = [], messe = [], orologio = 0;
try { S = pulisci(JSON.parse(LS.get(K) || '{}')); } catch (e) { S = pulisci({}); }
const mq = root.matchMedia ? root.matchMedia('(prefers-color-scheme: dark)') : null;
const scelta = () => { const v = LS.get(KT); return ['light', 'dark', 'ora'].includes(v) ? v : ''; };
const minuti = h => +h.slice(0, 2) * 60 + +h.slice(3);
function notte(d) { const n = d.getHours() * 60 + d.getMinutes(), a = minuti(S.dalle), b = minuti(S.alle); return a === b ? false : a < b ? n >= a && n < b : n >= a || n < b; }
function modo() { const v = scelta(); return v === 'light' ? 'chiaro' : v === 'dark' ? 'scuro' : v === 'ora' ? (notte(new Date()) ? 'scuro' : 'chiaro') : mq && mq.matches ? 'scuro' : 'chiaro'; }
function applica() {
  const m = modo(), t = S[m], f = S.forma, V = variabili(t, m), g = t.fondo;
  D.dataset.theme = m === 'scuro' ? 'dark' : 'light';
  for (const k of ['ang', 'omb', 'sp', 'gc', 'gt', 'ico']) if (f[k]) V['--' + k] = f[k];
  if (f.bor && f.bor !== 'no') V['--bor'] = f.bor;
  if (f.fc) V['--fc'] = CARATTERI[f.fc][1]; if (f.ft) V['--ft'] = CARATTERI[f.ft][1];
  if (t.tr) V['--tr'] = t.tr + '%';
  if (g) V['--fondo'] = g.tipo === 'sfumato' ? `linear-gradient(${g.gradi}deg,var(--bg),${g.b})` : S.img ? `linear-gradient(color-mix(in srgb,var(--bg) ${g.velo}%,transparent),color-mix(in srgb,var(--bg) ${g.velo}%,transparent)),url("${S.img}")` : 'none';
  for (const k of messe) if (!(k in V)) D.style.removeProperty(k); for (const [k, v] of Object.entries(V)) D.style.setProperty(k, v); messe = Object.keys(V);
  D.classList.toggle('asp-fondo', !!g); D.classList.toggle('asp-tr', !!t.tr); D.classList.toggle('asp-nobordi', f.bor === 'no'); D.classList.toggle('asp-ombre', f.omb === '2');
  clearTimeout(orologio); if (scelta() === 'ora') orologio = setTimeout(applica, 30000);
  try { root.dispatchEvent(new Event('memoria-aspetto')); } catch (e) { /* niente */ }
}
function tieni() { S.ts = Date.now(); const ok = LS.set(K, JSON.stringify(S)); applica(); if (API.salva) API.salva(S); return ok; }
// f riceve una copia da cambiare. unito: tanti piccoli passi dello stesso comando (un cursore) sono un passo solo per «Annulla»
let ultimo = '', quando = 0;
function cambia(f, unito) {
  const prima = { S: JSON.stringify(S), tema: scelta() }, n = JSON.parse(prima.S); f(n); const x = pulisci(n); x.ts = S.ts;
  if (JSON.stringify(x) === prima.S) return false;
  if (!(unito && unito === ultimo && Date.now() - quando < 1500)) { passi.push(prima); if (passi.length > 40) passi.shift(); } ultimo = unito || ''; quando = Date.now();
  S = x; return tieni();
}
function scegli(v) { if (v === scelta()) return; passi.push({ S: JSON.stringify(S), tema: scelta() }); LS.set(KT, v); tieni(); }
function annulla() { const p = passi.pop(); if (!p) return false; const tolti = S.salvati; S = pulisci(JSON.parse(p.S)); for (const [k, v] of Object.entries(tolti)) if (!S.salvati[k]) S.salvati[k] = { via: 1, ts: Date.now() }; else if (v.via && !S.salvati[k].via) S.salvati[k].ts = Date.now(); LS.set(KT, p.tema); ultimo = ''; tieni(); return true; }
// torna ai colori e alla forma di partenza; i temi con un nome restano, e si può annullare
const originale = () => cambia(x => { x.chiaro = {}; x.scuro = {}; x.forma = {}; });
// un tema (pronto, salvato o ricevuto) va al posto del chiaro o dello scuro, e si vede subito
function usa(o) { passi.push({ S: JSON.stringify(S), tema: scelta() }); const t = pulisciTema(o.t); if (t.fondo && t.fondo.tipo === 'immagine' && !S.img) delete t.fondo; S[o.m] = t; if (o.forma) S.forma = pulisciForma(o.forma); if (modo() !== o.m) LS.set(KT, o.m === 'scuro' ? 'dark' : 'light'); ultimo = ''; return tieni(); }
const API = Object.assign({}, pure, { modo, scelta, scegli, applica, cambia, annulla, originale, usa, passi: () => passi.length, scuro: () => modo() === 'scuro',
  // dal piano o da un altro dispositivo: vale il più recente
  ricevi: a => { const x = pulisci(a); if (!a || x.ts <= S.ts) return false; S = x; LS.set(K, JSON.stringify(S)); applica(); return true; }, salva: null });
// chi aveva acceso «Carattere più grande» in Lettura facile lo ritrova qui, nella grandezza del testo
try { const f = JSON.parse(LS.get('memoria.facile') || '{}'); if (f && f.grande) { delete f.grande; LS.set('memoria.facile', JSON.stringify(f)); if (!S.forma.gc) { S.forma.gc = '1.2'; S.ts = Date.now(); LS.set(K, JSON.stringify(S)); } } } catch (e) { /* niente */ }
Object.defineProperty(API, 'stato', { get: () => S });
applica();
if (mq && mq.addEventListener) mq.addEventListener('change', applica);
root.addEventListener('focus', () => { if (scelta() === 'ora') applica(); });
root.addEventListener('storage', e => { if (e.key === K || e.key === KT) { try { S = pulisci(JSON.parse(LS.get(K) || '{}')); } catch (er) { /* niente */ } applica(); } });
root.addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.shiftKey && !e.altKey && (e.code === 'Digit0' || e.key === '0')) { e.preventDefault(); originale(); } }, true);
root.ASPETTO = API;
})(typeof self !== 'undefined' ? self : this);
