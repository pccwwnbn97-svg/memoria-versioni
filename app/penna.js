/* Scrivere a mano (docs/STRUTTURA.md, «La penna»): la parte senza schermo, provata a parte (test/penna15.test.js).
   Un segno è un vettore in punti della pagina (la pagina a ingrandimento 1, come la fa vedere pdf.js, rotazione compresa):
     { t: 'p' penna | 'e' evidenziatore | 'i' immagine | 'x' testo | 'f' formula, c colore, w spessore,
       p: [x, y, dx, dy, …] in decimi di punto (il primo è la posizione, poi le differenze), q: [pressione 0-99, …] se c'è,
       b: [x, y, l, a] e s per immagini, testi e formule, n: quando è nato, via: quando è stato tolto }
   I segni non cambiano mai: spostare o ricolorare toglie il vecchio e ne mette uno nuovo. Così annulla, versioni e unione di due
   dispositivi sono la stessa cosa, e nessuna ha bisogno di una copia intera.
   pagina = { w, h, rot, anc: testo per ritrovarla, tr: { codice: segno } } */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.PENNA = f(); })(typeof self !== 'undefined' ? self : this, function () {
  const COLORI = [['#1d1d1f', 'Nero'], ['#1f5fd6', 'Blu'], ['#c8102e', 'Rosso'], ['#1b7f3b', 'Verde']], EVID = [['#ffd400', 'Giallo'], ['#5ad469', 'Verde'], ['#58b7ff', 'Azzurro'], ['#ff7ab2', 'Rosa']];
  const SPESSORI = [['0.8', 'Sottile'], ['1.6', 'Medio'], ['3', 'Spesso']], SPEV = [['8', 'Sottile'], ['14', 'Medio'], ['22', 'Spesso']];
  const MAXPUNTI = 20000, MAXTR = 20000, TENUTI = 30 * 864e5, R = Math.round;
  const ogg = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {}), num = (v, a, b, d) => (Number.isFinite(+v) ? Math.max(a, Math.min(b, +v)) : d);
  const ID = /^[a-z0-9]{4,28}$/, COL = /^#[0-9a-f]{6}$/i; let conta = 0;
  const nuovoId = () => Date.now().toString(36) + (conta = (conta + 1) % 46656).toString(36).padStart(3, '0') + Math.random().toString(36).slice(2, 6);

  /* ---------- punti ---------- */
  // P = [[x, y, pressione?], …] in punti della pagina → forma salvata
  function chiudi(P, pressione) { const p = []; let a = 0, b = 0; P.forEach((z, i) => { const x = R(z[0] * 10), y = R(z[1] * 10); p.push(i ? x - a : x, i ? y - b : y); a = x; b = y; }); const o = { p }; if (pressione) o.q = P.map(z => num(R((z[2] == null ? 0.5 : z[2]) * 99), 0, 99, 50)); return o; }
  function apri(s) { const p = s.p || [], q = s.q, o = []; let x = 0, y = 0; for (let i = 0; i + 1 < p.length; i += 2) { x += p[i]; y += p[i + 1]; o.push(q ? [x / 10, y / 10, (q[i / 2] == null ? 50 : q[i / 2]) / 99] : [x / 10, y / 10]); } return o; }
  // toglie i punti che non cambiano la forma (scarto massimo: un decimo e mezzo di punto) né la pressione; senza richiami, così un tratto lungo non blocca
  function alleggerisci(P, scarto) {
    const n = P.length; if (n < 3) return P.slice(); const e = (scarto == null ? 0.15 : scarto), tieni = new Uint8Array(n), pila = [[0, n - 1]]; tieni[0] = tieni[n - 1] = 1;
    while (pila.length) {
      const [a, b] = pila.pop(); if (b - a < 2) continue; const A = P[a], B = P[b], dx = B[0] - A[0], dy = B[1] - A[1], L = dx * dx + dy * dy, pa = A[2] == null ? 0 : A[2], pb = B[2] == null ? 0 : B[2]; let m = 0, k = -1;
      for (let i = a + 1; i < b; i++) { const X = P[i][0] - A[0], Y = P[i][1] - A[1], t = L ? Math.max(0, Math.min(1, (X * dx + Y * dy) / L)) : 0, d = Math.hypot(X - t * dx, Y - t * dy), dp = P[i][2] == null ? 0 : Math.abs(P[i][2] - (pa + (pb - pa) * (i - a) / (b - a))) * e * 8, v = Math.max(d, dp); if (v > m) { m = v; k = i; } }
      if (m > e && k > 0) { tieni[k] = 1; pila.push([a, k], [k, b]); }
    }
    return P.filter((z, i) => tieni[i]);
  }
  const larga = (w, q) => w * (0.35 + 1.3 * (q == null ? 0.5 : q));   // da un terzo a una volta e mezza, secondo la pressione
  const f2 = v => String(R(v * 100) / 100);
  // il disegno del segno come percorso SVG: { d, pieno } (pieno = contorno da riempire, altrimenti linea larga w)
  function percorso(s) {
    const P = apri(s); if (!P.length) return { d: '', pieno: false };
    if (P.every(z => z[0] === P[0][0] && z[1] === P[0][1])) { const r = (s.q ? larga(s.w, P[0][2]) : s.w) / 2, [x, y] = P[0]; return { d: `M${f2(x - r)} ${f2(y)}a${f2(r)} ${f2(r)} 0 1 0 ${f2(2 * r)} 0a${f2(r)} ${f2(r)} 0 1 0 ${f2(-2 * r)} 0z`, pieno: true }; }
    if (!s.q) { let d = `M${f2(P[0][0])} ${f2(P[0][1])}`; for (let i = 1; i < P.length - 1; i++) d += `Q${f2(P[i][0])} ${f2(P[i][1])} ${f2((P[i][0] + P[i + 1][0]) / 2)} ${f2((P[i][1] + P[i + 1][1]) / 2)}`; const u = P[P.length - 1]; return { d: d + `L${f2(u[0])} ${f2(u[1])}`, pieno: false }; }
    const S = [], D = [];   // i due lati, a distanza di mezza larghezza dal centro
    for (let i = 0; i < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, r = larga(s.w, P[i][2]) / 2, nx = -(b[1] - a[1]) / l * r, ny = (b[0] - a[0]) / l * r; S.push([P[i][0] + nx, P[i][1] + ny]); D.push([P[i][0] - nx, P[i][1] - ny]); }
    const lato = L => { let d = ''; for (let i = 1; i < L.length - 1; i++) d += `Q${f2(L[i][0])} ${f2(L[i][1])} ${f2((L[i][0] + L[i + 1][0]) / 2)} ${f2((L[i][1] + L[i + 1][1]) / 2)}`; const u = L[L.length - 1]; return d + `L${f2(u[0])} ${f2(u[1])}`; };
    D.reverse(); const r0 = larga(s.w, P[0][2]) / 2, r1 = larga(s.w, P[P.length - 1][2]) / 2, a = (r, z) => `A${f2(r)} ${f2(r)} 0 0 0 ${f2(z[0])} ${f2(z[1])}`;
    return { d: `M${f2(S[0][0])} ${f2(S[0][1])}${lato(S)}${a(r1, D[0])}${lato(D)}${a(r0, S[0])}z`, pieno: true };
  }
  const SCAT = new WeakMap();
  function scatola(s) {
    let b = SCAT.get(s); if (b) return b; if (s.b) b = [s.b[0], s.b[1], s.b[0] + s.b[2], s.b[1] + s.b[3]];
    else { b = [1e9, 1e9, -1e9, -1e9]; for (const [x, y] of apri(s)) { if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; } const m = (s.q ? larga(s.w, 1) : s.w) / 2; b = [b[0] - m, b[1] - m, b[2] + m, b[3] + m]; }
    SCAT.set(s, b); return b;
  }
  const scatolaDi = L => L.map(scatola).reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])], [1e9, 1e9, -1e9, -1e9]);
  const dist2 = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L)) : 0; return Math.hypot(px - ax - t * dx, py - ay - t * dy); };
  // la gomma (o un tocco) in x, y con raggio r prende il segno?
  function tocca(s, x, y, r) {
    const b = scatola(s); if (x < b[0] - r || y < b[1] - r || x > b[2] + r || y > b[3] + r) return false; if (s.b) return true;
    const P = apri(s), m = r + s.w / 2; if (P.length === 1) return Math.hypot(P[0][0] - x, P[0][1] - y) <= m;
    for (let i = 1; i < P.length; i++) if (dist2(x, y, P[i - 1][0], P[i - 1][1], P[i][0], P[i][1]) <= m) return true; return false;
  }
  const inPoli = (x, y, G) => { let d = false; for (let i = 0, j = G.length - 1; i < G.length; j = i++) { const [a, b] = G[i], [c, e] = G[j]; if ((b > y) !== (e > y) && x < (c - a) * (y - b) / (e - b) + a) d = !d; } return d; };
  // dentro il giro della selezione: almeno metà del segno
  function dentro(s, G) { if (G.length < 3) return false; const P = s.b ? [[s.b[0] + s.b[2] / 2, s.b[1] + s.b[3] / 2]] : apri(s); let n = 0; for (const [x, y] of P) if (inPoli(x, y, G)) n++; return n * 2 >= P.length; }
  const nudo = s => { const o = Object.assign({}, s); delete o.via; return o; };
  function sposta(s, dx, dy) { const o = nudo(s); if (s.b) o.b = [s.b[0] + dx, s.b[1] + dy, s.b[2], s.b[3]].map(v => R(v * 10) / 10); else { o.p = s.p.slice(); o.p[0] += R(dx * 10); o.p[1] += R(dy * 10); } return o; }

  /* ---------- pagine: forma sicura, unione, versioni ---------- */
  function pulisciSegno(s) {
    s = ogg(s); const o = { t: 'peixf'.includes(s.t) && String(s.t).length === 1 ? s.t : 'p', n: +s.n || 0 }; if (+s.via) o.via = +s.via;
    if ('pe'.includes(o.t)) {
      const p = (Array.isArray(s.p) ? s.p : []).slice(0, MAXPUNTI * 2); if (p.length < 2) return o.via ? { t: o.t, n: o.n, via: o.via } : null; if (p.length % 2) p.pop(); if (!p.every(Number.isFinite)) return null;
      o.p = p.map(R); if (Array.isArray(s.q) && s.q.length) o.q = o.p.slice(0, o.p.length / 2).map((_, i) => num(R(s.q[i]), 0, 99, 50));
    } else { if (!Array.isArray(s.b) || s.b.length !== 4 || !s.b.every(Number.isFinite)) return o.via ? { t: o.t, n: o.n, via: o.via } : null; o.b = s.b.map(v => num(v, -1e5, 1e6, 0)); o.s = String(s.s == null ? '' : s.s).slice(0, 20000); }
    o.c = COL.test(s.c || '') ? s.c : '#1d1d1f'; o.w = num(s.w, 0.2, 80, 1.6); return o;
  }
  const vuota = (w, h, rot) => ({ w: num(w, 10, 20000, 595), h: num(h, 10, 2e5, 842), rot: num(rot, 0, 270, 0), anc: '', tr: {} });
  function pulisciPagina(x) { x = ogg(x); const o = vuota(x.w, x.h, x.rot); o.anc = String(x.anc || '').slice(0, 400); if (x.cambiata) o.cambiata = 1; if (['righe', 'quadretti', 'puntini'].includes(x.carta)) o.carta = x.carta; if (+x.ord) o.ord = +x.ord; for (const [id, s] of Object.entries(ogg(x.tr)).slice(0, MAXTR * 2)) if (ID.test(id)) { const y = pulisciSegno(s); if (y) o.tr[id] = y; } return o; }
  const vivi = pg => Object.entries(ogg(pg).tr || {}).filter(([, s]) => !s.via).sort((a, b) => a[1].n - b[1].n || (a[0] < b[0] ? -1 : 1));
  // due dispositivi sulla stessa pagina: restano i segni di tutti e due; uno tolto da una parte resta tolto
  function unisciPagine(a, b) { if (!a) return b ? pulisciPagina(b) : vuota(); const x = pulisciPagina(a), y = pulisciPagina(b || {}); for (const [id, s] of Object.entries(y.tr)) { const p = x.tr[id]; if (!p) x.tr[id] = s; else if (s.via && !p.via) x.tr[id] = Object.assign({}, p, { via: s.via }); else if (s.via && p.via) { if (!p.p && !p.b && (s.p || s.b)) x.tr[id] = s; x.tr[id].via = Math.min(p.via, s.via); } } x.h = Math.max(x.h, y.h); if (!x.anc) x.anc = y.anc; return x; }
  // i momenti a cui si può tornare: una pausa di più di un minuto fra un cambio e l'altro
  function momenti(pagine) { const T = []; for (const g of pagine) for (const s of Object.values(g.tr)) { if (s.p || s.b) T.push(s.n); if (s.via && (s.p || s.b)) T.push(s.via); } T.sort((a, b) => a - b); const o = []; for (let i = 0; i < T.length; i++) if (i === T.length - 1 || T[i + 1] - T[i] > 60000) o.push(T[i]); return o.slice(-60); }
  const comera = (pg, t) => Object.entries(pg.tr).filter(([, s]) => (s.p || s.b) && s.n <= t && (!s.via || s.via > t)).sort((a, b) => a[1].n - b[1].n);
  // tornare a un momento: i segni nati dopo vanno via, quelli tolti dopo tornano (con un codice nuovo, così l'unione non li ritoglie)
  function torna(pg, t, ora) { const V = new Set(comera(pg, t).map(x => x[0])), tolti = [], messi = []; for (const [id, s] of vivi(pg)) if (!V.has(id)) { s.via = ora; tolti.push(id); } for (const [id] of comera(pg, t)) if (pg.tr[id].via) { const k = nuovoId(); pg.tr[k] = Object.assign(nudo(pg.tr[id]), { n: ora }); messi.push(k); } return { tolti, messi }; }
  // dopo un mese un segno tolto lascia solo il suo codice: non ricompare e non pesa
  function sfoltisci(pg, ora) { for (const [id, s] of Object.entries(pg.tr)) if (s.via && (s.p || s.b) && ora - s.via > TENUTI) pg.tr[id] = { t: s.t, n: s.n, via: s.via }; return pg; }
  const peso = x => JSON.stringify(x).length;

  /* ---------- ritrovare il file e la pagina ---------- */
  // l'impronta del file: lunghezza e quattro pezzi, così un file da 150 MB non costa niente
  function impronta(u8) { const n = u8.length, K = 65536; let a = 2166136261, b = 5381; const giro = (i, j) => { for (let k = Math.max(0, i); k < Math.min(n, j); k++) { a = Math.imul(a ^ u8[k], 16777619); b = (Math.imul(b, 33) + u8[k]) | 0; } }; if (n <= K * 4) giro(0, n); else for (const q of [0, n / 3 | 0, n * 2 / 3 | 0, n - K]) giro(q, q + K); return n.toString(36) + '-' + (a >>> 0).toString(36) + (b >>> 0).toString(36); }
  const ancora = t => String(t || '').replace(/\s+/g, ' ').trim().slice(0, 400);
  // voci dell'indice: stesso percorso, oppure stessa impronta se il percorso di prima non c'è più
  function ritrovaDoc(V, path, imp) { const L = Object.entries(ogg(V)).filter(([, v]) => v && !v.via); const a = L.find(([, v]) => v.path === path); if (a) return { id: a[0], come: a[1].imp === imp ? 'uguale' : 'cambiato' }; const b = imp && L.find(([, v]) => v.imp === imp && v.path); return b ? { id: b[0], come: 'rinominato' } : null; }
  // pagine = { numero: pagina salvata }, testi = testo di ogni pagina del file com'è adesso → { dove: { vecchia: nuova }, cambiate: [n], senza: [n] }
  function ricollega(pagine, testi) {
    const A = testi.map(ancora), dove = {}, cambiate = [], senza = [], preso = new Set(), K = Object.keys(pagine).map(Number).sort((a, b) => a - b), dopo = [];
    for (const n of K) { const t = pagine[n].anc; if (t && A[n - 1] === t || !t && n <= A.length && !A[n - 1]) { dove[n] = n; preso.add(n); } else dopo.push(n); }
    for (const n of dopo) { const t = pagine[n].anc; let m = 0; if (t) { const C = A.map((x, i) => [x, i + 1]).filter(([x, i]) => x === t && !preso.has(i)).map(x => x[1]); m = C.sort((a, b) => Math.abs(a - n) - Math.abs(b - n))[0] || 0; } if (m) { dove[n] = m; preso.add(m); } else if (n <= A.length && !preso.has(n)) { dove[n] = n; preso.add(n); if (t || A[n - 1]) cambiate.push(n); } else senza.push(n); }
    return { dove, cambiate, senza };
  }

  /* ---------- il disegno intero, per il file e per la stampa ---------- */
  const E = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const carta = (tipo, w, h) => { let o = ''; const r = (x1, y1, x2, y2) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#b9c6d8" stroke-width=".5"/>`; if (tipo === 'righe') for (let y = 56; y < h - 20; y += 22.7) o += r(0, f2(y), w, f2(y)); if (tipo === 'quadretti') { for (let y = 14.2; y < h; y += 14.2) o += r(0, f2(y), w, f2(y)); for (let x = 14.2; x < w; x += 14.2) o += r(f2(x), 0, f2(x), h); } if (tipo === 'puntini') for (let y = 14.2; y < h; y += 14.2) o += `<path d="M14.2 ${f2(y)}H${w}" stroke="#8fa0b5" stroke-width="1.2" stroke-linecap="round" stroke-dasharray="0 14.2"/>`; return o; };
  function segnoSvg(s, img) {
    if (s.t === 'i') { const u = img && img(s.s); return u && /^data:image\/(png|jpeg|webp);base64,/.test(u) ? `<image href="${E(u)}" x="${s.b[0]}" y="${s.b[1]}" width="${s.b[2]}" height="${s.b[3]}" preserveAspectRatio="none"/>` : ''; }
    if (s.t === 'x' || s.t === 'f') return righe(s.s, s.b[2], s.w).map((r, i) => `<text x="${s.b[0]}" y="${f2(s.b[1] + s.w * (1 + i * 1.3))}" font-size="${s.w}" font-family="Helvetica,Arial,sans-serif" fill="${s.c}">${E(r)}</text>`).join('');
    const q = percorso(s), ev = s.t === 'e'; return q.pieno ? `<path d="${q.d}" fill="${s.c}"${ev ? ' opacity=".38"' : ''}/>` : `<path d="${q.d}" fill="none" stroke="${s.c}" stroke-width="${s.w}" stroke-linecap="round" stroke-linejoin="round"${ev ? ' opacity=".38"' : ''}/>`;
  }
  // a capo senza misurare i caratteri: larghezza media di mezza altezza
  function righe(t, largo, corpo) { const n = Math.max(4, Math.floor(largo / (corpo * 0.52))), o = []; for (const r of String(t || '').split('\n')) { let c = ''; for (let p of r.split(' ')) { while (p.length > n) { if (c) { o.push(c); c = ''; } o.push(p.slice(0, n)); p = p.slice(n); } if (c && (c + ' ' + p).length > n) { o.push(c); c = p; } else c = c ? c + ' ' + p : p; } o.push(c); } return o; }
  function svg(pg, o) { o = o || {}; const w = pg.w, h = pg.h; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${o.sfondo ? `<rect width="${w}" height="${h}" fill="#fff"/>` : ''}${o.carta !== false && pg.carta ? carta(pg.carta, w, h) : ''}${vivi(pg).map(([, s]) => segnoSvg(s, o.img)).join('')}</svg>`; }

  return { COLORI, EVID, SPESSORI, SPEV, TENUTI, nuovoId, chiudi, apri, alleggerisci, larga, percorso, scatola, scatolaDi, tocca, dentro, sposta, nudo, pulisciSegno, vuota, pulisciPagina, vivi, unisciPagine, momenti, comera, torna, sfoltisci, peso, impronta, ancora, ritrovaDoc, ricollega, carta, segnoSvg, righe, svg };
});
