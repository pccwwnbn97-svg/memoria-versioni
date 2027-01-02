/* Portare fuori i segni a mano (docs/STRUTTURA.md, «La penna»), con il pulsante Condividi di tutta l'app.
   - Un PDF con i segni sopra è sempre una copia, con un altro nome: pdf.js aggiunge i segni in fondo come annotazioni «a inchiostro», il contenuto resta
     com'era e gli altri programmi li possono spostare o togliere. Un PDF protetto non si copia: lo si dice.
   - Solo i segni, immagini, File di Memoria. Gli Appunti a mano escono nello stesso modo.
   La larghezza cambia con la pressione: ogni tratto si divide in pezzi di cinque larghezze, e i pezzi uguali stanno nella stessa annotazione. */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(require('./penna'), null); else { root.PENNAESCE = f(root.PENNA, root); } })(typeof self !== 'undefined' ? self : this, function (PE, W) {
  const PROT = 'Questo PDF è protetto: non si può fare una copia con i segni. Puoi scaricare solo i segni.';
  // protetto: la cifratura è scritta in chiaro nel file, in fondo (o in cima se è fatto per il web)
  function protetto(u8) { const n = u8.length, c = /\/Encrypt\b/, leggi = (a, b) => { let s = ''; for (let i = a; i < b; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, Math.min(b, i + 8192))); return s; }, K = 1 << 20; if (n <= 4 * K) return c.test(leggi(0, n)); return c.test(leggi(0, K)) || c.test(leggi(n - K, n)); }
  // i punti diventano curve: [x0, y0, c1x, c1y, c2x, c2y, x, y, …]
  function curva(P) { const b = [P[0][0], P[0][1]]; let [x, y] = P[0]; const q = (cx, cy, X, Y) => { b.push(x + (cx - x) * 2 / 3, y + (cy - y) * 2 / 3, X + (cx - X) * 2 / 3, Y + (cy - Y) * 2 / 3, X, Y); x = X; y = Y; }; for (let i = 1; i < P.length - 1; i++) q(P[i][0], P[i][1], (P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2); const u = P[P.length - 1]; q((x + u[0]) / 2, (y + u[1]) / 2, P.length > 1 ? u[0] : x + 0.01, u[1]); return b; }
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  // i pezzi di un tratto con la stessa larghezza, che si toccano fra loro
  function pezzi(s) { const P = PE.apri(s); if (!s.q) return [{ w: s.w, P }]; const l = q => Math.round(q * 4) / 4, o = []; let c = null; for (let i = 0; i < P.length; i++) { const k = l(P[i][2]); if (!c || c.k !== k) { const n = { k, w: PE.larga(s.w, k), P: c ? [c.P[c.P.length - 1]] : [] }; o.push(n); c = n; } c.P.push(P[i]); } return o; }
  // le annotazioni di una pagina; punto(x, y) porta dalle misure della pagina vista a quelle del PDF
  function annotazioni(pg, indice, punto) {
    const o = []; let u = null; const V = PE.vivi(pg).map(x => x[1]).filter(s => s.t === 'p' || s.t === 'e');
    for (const s of V) for (const z of pezzi(s)) {
      const w = Math.round(z.w * 100) / 100, k = [s.t, s.c, w].join(), P = z.P.map(q => punto(q[0], q[1])), a = s.t === 'e' ? null : o.find(x => x.k === k && x.paths.length < 500); u = a || { k, annotationType: 15, color: rgb(s.c), thickness: w, opacity: s.t === 'e' ? 0.38 : 1, pageIndex: indice, rotation: 0, rect: [1e9, 1e9, -1e9, -1e9], paths: [] }; if (!a) o.push(u);
      const b = curva(P), m = w / 2 + 1; u.paths.push({ bezier: b, points: P.flat() }); for (let i = 0; i < b.length; i += 2) { u.rect[0] = Math.min(u.rect[0], b[i] - m); u.rect[1] = Math.min(u.rect[1], b[i + 1] - m); u.rect[2] = Math.max(u.rect[2], b[i] + m); u.rect[3] = Math.max(u.rect[3], b[i + 1] + m); }
    }
    return o.map(({ k, ...x }) => x);
  }
  // doc = PDF aperto da pdf.js; pagine = { numero: pagina di segni } → i byte della copia
  async function copiaPdf(doc, pagine) {
    let n = 0; for (const [num, pg] of Object.entries(pagine)) { if (+num > doc.numPages) continue; const p = await doc.getPage(+num), v = p.getViewport({ scale: 1 }), kx = v.width / pg.w, ky = v.height / pg.h; for (const a of annotazioni(pg, +num - 1, (x, y) => v.convertToPdfPoint(x * kx, y * ky))) doc.annotationStorage.setValue('pdfjs_internal_editor_' + n++, a); }
    return n ? new Uint8Array(await doc.saveDocument()) : null;
  }
  // File di Memoria: solo i segni che si vedono, senza la storia
  const nuda = pg => { const o = { w: pg.w, h: pg.h, rot: pg.rot, anc: pg.anc, tr: {} }; if (pg.carta) o.carta = pg.carta; for (const [k, s] of PE.vivi(pg)) o.tr[k] = s; return o; };
  // da un file qualsiasi: forma sicura, al massimo 2000 pagine
  const IMG = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
  function leggi(d) { d = d && typeof d === 'object' ? d : {}; const o = { imp: /^[a-z0-9]{1,12}-[a-z0-9]{1,24}$/.test(d.imp || '') ? d.imp : '', carta: ['bianca', 'righe', 'quadretti', 'puntini'].includes(d.carta) ? d.carta : 'righe', mis: d.mis === 'lunga' ? 'lunga' : 'a4', pagine: {}, img: {} }; for (const [n, p] of Object.entries(d.pagine && typeof d.pagine === 'object' ? d.pagine : {}).slice(0, 2000)) if (/^\d{1,5}$/.test(n) && +n > 0) { const g = PE.pulisciPagina(p); for (const k of Object.keys(g.tr)) if (g.tr[k].via) delete g.tr[k]; o.pagine[+n] = g; } for (const [k, u] of Object.entries(d.img && typeof d.img === 'object' ? d.img : {}).slice(0, 500)) if (/^img-[a-z0-9]{4,40}$/.test(k) && IMG.test(u)) o.img[k] = u; o.segni = Object.values(o.pagine).reduce((a, g) => a + Object.keys(g.tr).length, 0); return o; }
  // le pagine da stampare: una per foglio; quella senza fine si divide in fogli A4
  function fogli(P, img) { const o = []; for (const pg of P) { const passo = pg.h > pg.w * 1.6 ? pg.w * 842 / 595 : pg.h; for (let y = 0; y < pg.h - 1; y += passo) { const h = Math.min(passo, pg.h - y); o.push(PE.svg(pg, { img }).replace(/viewBox="[^"]*" width="[^"]*" height="[^"]*"/, `viewBox="0 ${y} ${pg.w} ${h}"`)); } } return o; }
  const pagina = (titolo, S, lingua) => `<!DOCTYPE html><html lang="${lingua || 'it'}"><head><meta charset="utf-8"><title>${String(titolo).replace(/[&<>]/g, c => '&#' + c.charCodeAt(0) + ';')}</title><style>@page{size:A4;margin:0}html,body{margin:0;background:#fff}svg{display:block;width:100vw;height:100vh;page-break-after:always;break-after:page;-webkit-print-color-adjust:exact;print-color-adjust:exact}svg:last-child{page-break-after:auto;break-after:auto}</style></head><body>${S.join('')}</body></html>`;
  const puro = { protetto, curva, pezzi, annotazioni, copiaPdf, nuda, leggi, fogli, pagina, PROT }; if (!W) return puro;

  /* ---------- nella pagina ---------- */
  const T = t => (W.I18N && W.I18N.t ? W.I18N.t(t) : t), PD = () => W.PENNADATI, C = () => W.CONDIVIDERE, MU = () => W.MANOUI, ling = () => (W.I18N && W.I18N.lang) || 'it', no = t => Object.assign(new Error(t), { detto: t });
  const immagine = u => new Promise((ok, nope) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => nope(new Error('immagine')); i.src = u; });
  const img = k => (MU() ? MU().img(k) : ''), inLinea = pg => { const o = Object.assign({}, pg, { tr: {} }); for (const [k, s] of PE.vivi(pg)) o.tr[k] = s.t === 'f' && W.MATEFUORI ? Object.assign({}, s, { s: W.MATEFUORI.lineare(s.s) }) : s; return o; };
  const fileDi = async path => W.GUIDA.desk().fs.readFile(path), sotto = async path => { const u = await fileDi(path); return { u, doc: await W.GUIDA.apriPdf(u.slice()) }; };
  // una pagina come immagine: il PDF sotto (se c'è) e i segni sopra
  async function png(pg, doc, n) { const k = Math.min(3, Math.sqrt(1.6e7 / (pg.w * pg.h))), c = document.createElement('canvas'); c.width = Math.round(pg.w * k); c.height = Math.round(pg.h * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); if (doc && n <= doc.numPages) { const p = await doc.getPage(n), v = p.getViewport({ scale: 1 }); await p.render({ canvasContext: x, viewport: p.getViewport({ scale: c.width / v.width }) }).promise; } x.drawImage(await immagine('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(PE.svg(inLinea(pg), { img }))), 0, 0, c.width, c.height); return new Promise((ok, nope) => c.toBlob(b => (b ? ok(b) : nope(new Error('immagine'))), 'image/png')); }
  const byte = async b => new Uint8Array(await b.arrayBuffer());
  const vista = X => () => (!X.P ? '' : `<div class="pnvr">${X.N.slice(0, 6).map(n => `<figure><figcaption class="small">${T('Pagina')} ${n}</figcaption>${PE.svg(inLinea(X.P[n]), { sfondo: 1, img })}</figure>`).join('')}${X.N.length > 6 ? `<p class="small mut">+${X.N.length - 6}</p>` : ''}</div>`);
  const IMMZ = 'Immagini, una per pagina';
  // ciò che PDF e Appunti a mano hanno in comune. Le pagine si leggono solo quando servono: carica() → { P, N }
  function comuni(R, che, carica, doc, altro) {
    const X = {}, pronte = async () => { Object.assign(X, await carica()); return X; }, tutte = async () => { const d = doc ? await doc() : null; try { const L = []; for (const n of X.N) L.push({ nome: T('Pagina') + ' ' + String(n).padStart(3, '0') + '.png', dati: await png(X.P[n], d, n) }); return L; } finally { if (d) d.destroy(); } };
    R.vista = vista(X); R.formati = []; R.parti = [{ k: 'd', t: che === 'pn' ? 'I segni a mano' : 'Le pagine', altri: che === 'pn', titolo: false, blocchi: [] }];
    R.stampa = async () => { await pronte(); return pagina(R.nome, fogli(X.N.map(n => inLinea(X.P[n])), img), ling()); };
    R.extra.zipi = [IMMZ, 'zip', 'application/zip', async () => { await pronte(); const L = await tutte(); for (const x of L) x.dati = await byte(x.dati); return C().zip(L); }, 1];
    R.extra.memoria = ['File di Memoria', 'memoria', 'application/json', async () => { await pronte(); const g = {}; for (const pg of Object.values(X.P)) for (const [, s] of PE.vivi(pg)) if (s.t === 'i' && img(s.s)) g[s.s] = img(s.s); const t = JSON.stringify(C().memoria(che, altro.nome, '', Object.assign({}, altro.dati, { pagine: Object.fromEntries(Object.entries(X.P).map(([n, p]) => [n, nuda(p)])) }, Object.keys(g).length ? { img: g } : {}))); if (t.length > C().MAX) throw no('Il file di Memoria sarebbe troppo grande: scegli il PDF o le immagini.'); return t; }, 1];
    // prima di mostrare la finestra: le pagine pronte per l'anteprima; con una pagina sola l'immagine è una
    R.pronto = async () => { await pronte(); if (!X.N.length) return false; R.parti[0].n = X.N.length; R.parti[0].blocchi = [{ p: X.N.map(n => T('Pagina') + ' ' + n).join(', ') }]; if (X.N.length === 1 && R.extra.zipi) { const { zipi, memoria, ...e } = R.extra; R.extra = { ...e, png: ['Immagine', 'png', 'image/png', async () => (await tutte())[0].dati, 1], memoria }; } return true; };
    R.X = X; return R;
  }
  // i segni sopra un PDF: la copia si fa dal file com'è ora, che si legge e basta
  function partiPdf(id) {
    const v = PD().voce(id); if (!v) return null; const nome = v.nome.replace(/\.pdf$/i, '') + ' - ' + T('con i segni');
    const aprilo = () => sotto(v.path).catch(e => { throw no(/password/i.test(String(e && e.name) + (e && e.message)) ? PROT : 'Il PDF originale non si trova: aprilo nell\'app e riprova.'); });
    const copia = async () => { await R.pronto(); const { u, doc } = await aprilo(); try { if (protetto(u)) throw no(PROT); const r = await copiaPdf(doc, R.X.P); if (!r) throw no('In queste pagine ci sono solo testi o immagini: scegli «Solo i segni».'); return r; } finally { doc.destroy(); } };
    const R = { nome, extra: { copia: ['PDF con i segni, in una copia', 'pdf', 'application/pdf', copia, 1], segni: ['Solo i segni, in PDF', 'pdf', 'application/pdf', null, 1] } };
    comuni(R, 'pn', async () => { await PD().parti(); await PD().ferme(); const P = {}; for (const [n, g] of Object.entries(await PD().tutte(id))) if (PE.vivi(g).length) P[n] = g; return { P, N: Object.keys(P).map(Number).sort((a, b) => a - b) }; }, async () => (await aprilo()).doc, { nome: v.nome, dati: { imp: v.imp } });
    R.pagine = { segni: R.stampa }; return R;
  }
  function partiMano(id) {
    const x = MU().di(id), k = MU().doc(id); if (!x) return null; const R = { nome: x.n, insieme: ['pdf', 'zipi', 'memoria'], extra: { pdf: ['PDF', 'pdf', 'application/pdf', null, 1] } };
    comuni(R, 'am', async () => { await PD().parti(); await PD().ferme(); const P = {}; for (const [n, g] of Object.entries(await PD().tutte(k))) P[n] = Object.assign({}, g, { carta: x.carta === 'bianca' ? undefined : x.carta }); await MU().immagini(Object.values(P)); return { P, N: Object.keys(P).map(Number).sort((a, b) => a - b) }; }, null, { nome: x.n, dati: { carta: x.carta, mis: x.mis } });
    R.pagine = { pdf: R.stampa }; return R;
  }
  // prima si guarda, poi si aggiunge
  async function chiedi(che, nome, grezzo, avvisi) {
    const d = leggi(grezzo); await PD().parti(); const dove = che === 'pn' && d.imp ? PD().voci().find(([, v]) => v.imp === d.imp) : null, V = W.DATI.voci().map(v => [v.k, v.x.n, 1]).concat(W.PIANO.lavori.tutti().map(x => [x.id, x.n, 1]));
    const r = await W.CHIEDI({ titolo: 'Aggiungere questo file ai tuoi lavori?', testo: [...(avvisi || []).map(T), T('È di un\'altra persona? Controllalo. Finché non accetti, non cambia niente.'), ...(che === 'pn' ? [T(dove ? 'I segni si aggiungono ai tuoi, sopra lo stesso PDF.' : 'I segni compariranno quando apri lo stesso PDF.')] : [])].join(' '), percorsi: [[che === 'pn' ? 'Segni a mano' : 'Appunti a mano', nome], ['Anteprima', T('Pagine') + ': ' + Object.keys(d.pagine).length + ' · ' + T('Segni') + ': ' + d.segni]], campi: che === 'am' ? [{ k: 'ex', t: 'Per', tipo: 'scelta', voci: [['', 'Nessuno'], ...V] }] : [], si: 'Aggiungi' });
    if (!r) return; const c = await arriva(che, nome, d, r.ex || ''); if (che === 'am') MU().apri(c.slice(3)); else if (W.ALBERO) W.ALBERO.dice(T('Segni aggiunti.'));
  }
  // un File di Memoria che arriva: appunti nuovi, oppure segni da unire allo stesso PDF (lo si riconosce dall'impronta)
  async function arriva(che, nome, d, ex) {
    await PD().parti(); const t = Date.now(); const IM = {}; for (const [n, u] of Object.entries(d.img)) IM[n] = await PD().mettiImmagine(u); let id, k;
    if (che === 'am') { id = MU().nuovo({ n: nome, ex, carta: d.carta, mis: d.mis }); k = PD().nuovo({ id: MU().doc(id), path: '', nome, imp: '' }); } else { const g = d.imp && PD().voci().find(([, v]) => v.imp === d.imp); k = g ? g[0] : PD().nuovo({ path: '', nome, imp: d.imp }); }
    for (const [n, g] of Object.entries(d.pagine)) { let p = await PD().pagina(k, +n); if (!p) { p = PD().nuovaPagina(k, +n, g.w, g.h, g.rot); p.anc = g.anc; if (g.carta) p.carta = g.carta; } const S = []; for (const [c, s] of Object.entries(g.tr)) if (!p.tr[c]) { p.tr[c] = Object.assign({}, s, { n: t }, s.t === 'i' ? { s: IM[s.s] || s.s } : {}); S.push(c); } await PD().salva(k, +n, S); }
    await PD().ferme(); W.dispatchEvent(new Event('penna-cambiata')); if (W.PENNAUI.lettore()) W.PENNAUI.lettore().tutte(); return che === 'am' ? 'am:' + id : 'pn:' + k;
  }
    return Object.assign(puro, { partiPdf, partiMano, chiedi, arriva });
});
