/* Schemi (docs/STRUTTURA.md, «Schemi»): il modello e il disegno, senza pagina. Modulo puro: si prova con require.
   Schema = { n, ex, tipo, auto, L: [elementi, dal più basso al più alto], at, ts }, in st.miei.schemi.
   Forma   = { id, k: 'f', f: tipo di forma, x, y, w, h, t: testo, c: stile, g: gruppo, bl: 1 bloccata, su: da chi dipende, o: ordine, al: a che cosa porta }
   Freccia = { id, k: 'l', da, a: codice di una forma oppure [x, y], li: 'd' dritta | 'c' curva | 'a' ad angolo, pu: 0|1|2 punte, t, c, g, bl }
   Stile   = { f fondo, b bordo, t testo: '' di serie | 'no' | 'p1'…'p8' tavolozza | '#rrggbb'; s spessore, tr tratto, fo carattere, gr grandezza, op opacità, an angoli, gra grassetto }
   Gli elementi non si cambiano mai: se ne mette uno nuovo al posto. Così Annulla tiene solo elenchi, e non ha limiti pratici.
   Le coordinate e i testi che arrivano da fuori passano da pulisci(). Il disegno (svgDi, svg) è lo stesso sullo schermo e nei file. */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(require('./matematicafuori')); else root.SCHEMI = f(root.MATEFUORI); })(typeof self !== 'undefined' ? self : this, function (MF) {
  const ogg = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {}), S = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').slice(0, n);
  const H = s => S(s, 1e6).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), r1 = n => Math.round(n * 10) / 10;
  const ID = /^[a-z0-9]{1,24}$/i, HEX = /^#[0-9a-f]{6}$/i, MAXEL = 3000, MAXT = 4000;
  const FORME = { rett: 'Rettangolo', tondo: 'Arrotondato', cerchio: 'Cerchio', rombo: 'Rombo', para: 'Parallelogramma', nuvola: 'Nuvola', nota: 'Nota', testo: 'Solo testo', img: 'Immagine', mano: 'Disegno a mano' };
  const MISURE = { rett: [160, 64], tondo: [160, 64], cerchio: [120, 120], rombo: [170, 110], para: [170, 70], nuvola: [180, 110], nota: [150, 110], testo: [160, 40], img: [240, 160], mano: [100, 100] };
  const TIPI = { libero: 'Foglio libero', conc: 'Mappa concettuale', ment: 'Mappa mentale', bloc: 'Schema a blocchi', tempo: 'Linea del tempo', albero: 'Albero', causa: 'Causa ed effetto', conf: 'Confronto', ciclo: 'Ciclo', tab: 'Tabella semplice' };
  // tavolozza: fondo e bordo per il chiaro, fondo e bordo per lo scuro
  const COLORI = { p1: ['viola', '#ece7fc', '#6a55c8', '#352b60', '#a897f2'], p2: ['rosa', '#fde4ee', '#c42f64', '#54223a', '#ff86ac'], p3: ['blu', '#e0eefc', '#2468b2', '#1f3a5c', '#7ab4f5'], p4: ['turchese', '#d9f3f0', '#12796f', '#17443f', '#5fd0c3'],
    p5: ['verde', '#e1f4e0', '#2f7d32', '#21472a', '#7fd08a'], p6: ['giallo', '#fff2c4', '#8f6400', '#4b3b0c', '#f0c65a'], p7: ['arancione', '#ffe7d3', '#b4500f', '#55301a', '#f7a66a'], p8: ['grigio', '#eeecf2', '#5f5675', '#35303f', '#b3abc4'] };
  const BASE = { chiaro: { fondo: '#ffffff', bordo: '#5f5675', testo: '#1d1533', linea: '#5f5675', carta: '#ffffff' }, scuro: { fondo: '#201a2c', bordo: '#aaa1be', testo: '#eee8f6', linea: '#aaa1be', carta: '#13101a' } };
  const FONT = { s: 'Inter,system-ui,sans-serif', t: 'Georgia,"Times New Roman",serif', m: 'ui-monospace,Menlo,Consolas,monospace' };
  const scuroCol = h => { const n = parseInt(h.slice(1), 16), [r, g, b] = [n >> 16, n >> 8 & 255, n & 255].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b < .3; };
  function colore(v, che, tema) {   // che: 'f' fondo, 'b' bordo, 't' testo, 'l' linea
    const B = BASE[tema] || BASE.chiaro, sc = tema === 'scuro'; if (v === 'no') return 'none'; if (HEX.test(v || '')) return v;
    const p = COLORI[v]; if (p) return che === 'f' ? p[sc ? 3 : 1] : p[sc ? 4 : 2]; return { f: B.fondo, b: B.bordo, t: B.testo, l: B.linea }[che];
  }
  const coloreTesto = (e, tema) => { const c = e.c || {}; if (c.t && c.t !== 'no') return colore(c.t, 't', tema); if (HEX.test(c.f || '')) return scuroCol(c.f) ? '#ffffff' : '#1d1533'; return BASE[tema] ? BASE[tema].testo : BASE.chiaro.testo; };

  /* ---------- pulizia ---------- */
  const num = (v, a, b, d) => { v = +v; return isFinite(v) ? Math.max(a, Math.min(b, v)) : d; };
  const colOk = v => (v === 'no' || COLORI[v] || HEX.test(v || '') ? v : '');
  function stile(c) {
    const a = ogg(c), o = {}; for (const k of ['f', 'b', 't']) if (colOk(a[k])) o[k] = a[k];
    if (a.s != null) o.s = num(a.s, 0, 20, 1.5); if (+a.tr) o.tr = num(a.tr, 0, 2, 0) | 0; if (FONT[a.fo] && a.fo !== 's') o.fo = a.fo; if (a.gr != null) o.gr = num(a.gr, 8, 96, 15); if (a.op != null && +a.op < 1) o.op = num(a.op, .1, 1, 1); if (a.an != null) o.an = num(a.an, 0, 100, 0); if (a.gra) o.gra = 1; return o;
  }
  const PORTA = new Set(['arg', 'sc', 'pa', 'pdf', 'sk', 'tb']);
  function pulisciL(L) {
    const o = [], visti = new Set(), xy = p => (Array.isArray(p) && p.length === 2 && isFinite(p[0]) && isFinite(p[1]) ? [r1(num(p[0], -1e5, 1e5, 0)), r1(num(p[1], -1e5, 1e5, 0))] : null);
    for (const x of Array.isArray(L) ? L.slice(0, MAXEL) : []) {
      if (!x || typeof x !== 'object' || !ID.test(x.id || '') || visti.has(x.id)) continue;
      const e = { id: x.id, k: x.k === 'l' ? 'l' : 'f' }; if (S(x.t, 1)) e.t = S(x.t, MAXT); const c = stile(x.c); if (Object.keys(c).length) e.c = c; if (ID.test(x.g || '')) e.g = x.g; if (x.bl) e.bl = 1; if (x.ausi) e.ausi = 1; if (S(x.sin, 1)) e.sin = S(x.sin, 300);
      if (e.k === 'l') { for (const k of ['da', 'a']) e[k] = typeof x[k] === 'string' && ID.test(x[k]) ? x[k] : xy(x[k]); if (!e.da || !e.a || e.da === e.a) continue; e.li = ['d', 'c', 'a'].includes(x.li) ? x.li : 'd'; e.pu = [0, 1, 2].includes(+x.pu) ? +x.pu : 1; if (x.au) e.au = 1; if (['v', 'o', 'r'].includes(x.vs)) e.vs = x.vs; }
      else {
        e.f = FORME[x.f] ? x.f : 'rett'; const m = MISURE[e.f]; e.x = r1(num(x.x, -1e5, 1e5, 0)); e.y = r1(num(x.y, -1e5, 1e5, 0)); e.w = r1(num(x.w, 4, 2e4, m[0])); e.h = r1(num(x.h, 4, 2e4, m[1]));
        if (e.f === 'img') { e.p = S(x.p, 1000); if (!e.p) continue; } if (e.f === 'mano') { e.pt = (Array.isArray(x.pt) ? x.pt : []).slice(0, 4000).filter(p => Array.isArray(p) && isFinite(p[0]) && isFinite(p[1])).map(p => [Math.round(num(p[0], 0, 1, 0) * 1e4) / 1e4, Math.round(num(p[1], 0, 1, 0) * 1e4) / 1e4]); if (e.pt.length < 2) continue; }
        if (ID.test(x.su || '')) e.su = x.su; if (x.o != null && isFinite(x.o)) e.o = +x.o; if (S(x.d, 1)) e.d = S(x.d, 60); if (x.la) e.la = 1; if (x.com) e.com = 1;
        const a = ogg(x.al); if (PORTA.has(a.t) && S(a.id, 1)) { e.al = { t: a.t, id: S(a.id, 1000), n: S(a.n, 200) }; if (+a.pag > 0) e.al.pag = Math.floor(num(a.pag, 1, 1e5, 1)); if (S(a.ex, 1)) e.al.ex = S(a.ex, 60); }
      }
      visti.add(e.id); o.push(e);
    }
    const F = new Map(o.filter(e => e.k === 'f').map(e => [e.id, e])), buoni = o.filter(e => e.k === 'f' || ['da', 'a'].every(k => Array.isArray(e[k]) || F.has(e[k])));
    for (const e of F.values()) if (e.su) { if (!F.has(e.su) || e.su === e.id) { delete e.su; continue; } const v = new Set([e.id]); let p = F.get(e.su); while (p) { if (v.has(p.id)) { delete e.su; break; } v.add(p.id); p = p.su && F.get(p.su); } }
    return buoni;
  }
  const pulisci = v => { const a = ogg(v), t = TIPI[a.tipo] ? a.tipo : 'libero', o = { n: S(a.n, 160).trim() || 'Schema', ex: S(a.ex, 60), tipo: t, auto: a.auto && t !== 'libero' ? 1 : 0, L: pulisciL(a.L), at: /^\d{4}-\d{2}-\d{2}$/.test(a.at || '') ? a.at : '', ts: +a.ts || 0 }; if (a.ia) o.ia = 1; if (a.arg && typeof a.arg === 'object') o.arg = { ex: S(a.arg.ex, 60), id: S(a.arg.id, 80), n: S(a.arg.n, 200) }; if (a.gri === 0) o.gri = 0; if (a.dir) o.dir = 1; if (a.cer) o.cer = 1; if (a.mod) o.mod = 1; return o; };

  /* ---------- il testo dentro le forme ---------- */
  const GR = 15, AL = 1.3, gr = e => (e.c && e.c.gr) || (e.k === 'l' ? 13 : GR), car = e => `${e.c && e.c.gra ? '600 ' : ''}${gr(e)}px ${FONT[(e.c && e.c.fo) || 's']}`;
  // senza pagina la larghezza si stima; nella pagina si misura davvero
  const stima = (t, f) => { const g = +(/([\d.]+)px/.exec(f) || [])[1] || GR; let n = 0; for (const c of t) n += /[ilj.,;:'|! ]/.test(c) ? .3 : /[mwMW@]/.test(c) ? .88 : /[A-Z0-9]/.test(c) ? .66 : c.charCodeAt(0) > 0x2e80 ? 1 : .55; return n * g; };
  function righe(t, w, f, mis) {
    mis = mis || stima; const o = []; if (MF) t = MF.inRiga(t);   // una formula dentro una forma sta su una riga, con i segni: così esce uguale in SVG, PNG e PDF
    for (const cap of String(t || '').split('\n')) { let r = ''; for (let p of cap.split(/\s+/).filter(Boolean)) { const q = r ? r + ' ' + p : p; if (mis(q, f) <= w) { r = q; continue; } if (r) o.push(r); r = '';
        while (mis(p, f) > w && p.length > 1) { let n = Math.max(1, Math.floor(p.length * w / mis(p, f))); while (n > 1 && mis(p.slice(0, n), f) > w) n--; o.push(p.slice(0, n)); p = p.slice(n); } r = p; } o.push(r); }
    return o;
  }
  // parte della forma dove sta il testo: quota di larghezza e di altezza, margine
  const SPAZIO = { rett: [1, 1, 12], tondo: [1, 1, 14], cerchio: [.74, .74, 4], rombo: [.6, .56, 2], para: [.8, 1, 8], nuvola: [.74, .66, 2], nota: [1, 1, 12], testo: [1, 1, 4], img: [1, 1, 6], mano: [1, 1, 6] };
  const larg = e => { const s = SPAZIO[e.f]; return Math.max(16, e.w * s[0] - s[2] * 2); };
  // una forma cresce finché il testo ci sta; non si restringe da sola
  function adatta(e, mis) { if (e.k !== 'f' || e.f === 'img' || e.f === 'mano' || !e.t) return e; const s = SPAZIO[e.f], R = righe(e.t, larg(e), car(e), mis), h = Math.ceil((R.length * gr(e) * AL + (e.d ? gr(e) * 1.3 : 0) + (e.f === 'testo' ? 8 : 18)) / s[1]); return h > e.h ? Object.assign({}, e, { h }) : e; }

  /* ---------- i contorni e le frecce ---------- */
  const poli = e => e.f === 'rombo' ? [[.5, 0], [1, .5], [.5, 1], [0, .5]] : e.f === 'para' ? [[.16, 0], [1, 0], [.84, 1], [0, 1]] : [[0, 0], [1, 0], [1, 1], [0, 1]];
  const tondi = new Set(['cerchio', 'nuvola']), cen = e => [e.x + e.w / 2, e.y + e.h / 2];
  // dove una linea dal centro verso (px, py) esce dalla forma
  function bordo(e, px, py) {
    const [cx, cy] = cen(e), dx = px - cx, dy = py - cy; if (!dx && !dy) return [cx, e.y];
    if (tondi.has(e.f)) { const k = 1 / Math.sqrt((dx / (e.w / 2)) ** 2 + (dy / (e.h / 2)) ** 2); return [cx + dx * k, cy + dy * k]; }
    const P = poli(e).map(([a, b]) => [e.x + a * e.w, e.y + b * e.h]); let m = Infinity;
    for (let i = 0; i < P.length; i++) { const [ax, ay] = P[i], [bx, by] = P[(i + 1) % P.length], ex = bx - ax, ey = by - ay, D = dx * ey - dy * ex; if (Math.abs(D) < 1e-9) continue; const t = ((ax - cx) * ey - (ay - cy) * ex) / D, u = ((ax - cx) * dy - (ay - cy) * dx) / D; if (t > 0 && u >= -1e-6 && u <= 1 + 1e-6) m = Math.min(m, t); }
    return m === Infinity ? [cx, cy] : [cx + dx * m, cy + dy * m];
  }
  const punto = (v, F) => (Array.isArray(v) ? { x: v[0], y: v[1], w: 0, h: 0, pt: 1 } : F.get(v));
  // il percorso di una freccia: { P: punti, d: percorso senza le punte, m: [x, y] dove sta la parola, v1, v2: direzioni d'arrivo }
  function freccia(l, F, piega) {
    const A = punto(l.da, F), B = punto(l.a, F); if (!A || !B) return null; const [ax, ay] = cen(A), [bx, by] = cen(B), dx = bx - ax, dy = by - ay; let p, q, d, m, v1, v2;
    const uni = (x, y) => { const n = Math.hypot(x, y) || 1; return [x / n, y / n]; }, esce = (E, tx, ty) => (E.pt ? [E.x, E.y] : bordo(E, tx, ty));
    if (l.li === 'd' && !piega) { p = esce(A, bx, by); q = esce(B, ax, ay); if ((q[0] - p[0]) * dx + (q[1] - p[1]) * dy < 0) { p = [ax, ay]; q = [bx, by]; } v1 = uni(p[0] - q[0], p[1] - q[1]); v2 = [-v1[0], -v1[1]]; m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; return { p, q, m, v1, v2, che: 'd' }; }
    if (l.li === 'd' || l.li === 'c' && piega) { const n = uni(dx, dy), cx = (ax + bx) / 2 - n[1] * piega, cy = (ay + by) / 2 + n[0] * piega; p = esce(A, cx, cy); q = esce(B, cx, cy); v1 = uni(p[0] - cx, p[1] - cy); v2 = uni(q[0] - cx, q[1] - cy); m = [(p[0] + 2 * cx + q[0]) / 4, (p[1] + 2 * cy + q[1]) / 4]; return { p, q, m, v1, v2, che: 'q', c: [cx, cy] }; }
    // curva e angolo partono dal centro di un lato: di fianco se c'è più spazio di fianco
    if (l.vs === 'r' && !A.pt && !B.pt) { const X = Math.max(A.x + A.w, B.x + B.w) + 46; p = [A.x + A.w, ay]; q = [B.x + B.w, by]; return { p, q, m: [(p[0] + 6 * X + q[0]) / 8, (p[1] + q[1]) / 2], v1: [-1, 0], v2: [1, 0], che: 'c', c: [X, p[1]], c2: [X, q[1]], lat: 1 }; }
    const gx = Math.abs(dx) - (A.w + B.w) / 2, gy = Math.abs(dy) - (A.h + B.h) / 2, oriz = l.vs === 'o' ? true : l.vs === 'v' ? false : gx > gy, s = oriz ? Math.sign(dx) || 1 : Math.sign(dy) || 1;
    const lato = (E, z, seg) => (E.pt ? [E.x, E.y] : z ? [E.x + (seg > 0 ? E.w : 0), E.y + E.h / 2] : [E.x + E.w / 2, E.y + (seg > 0 ? E.h : 0)]); const inc = (E, P, z, seg) => (E.pt || E.f !== 'para' || !z ? P : [P[0] - seg * E.w * .08, P[1]]);
    p = inc(A, lato(A, oriz, s), oriz, s); q = inc(B, lato(B, oriz, -s), oriz, -s); v1 = oriz ? [-s, 0] : [0, -s]; v2 = [-v1[0], -v1[1]];
    if (l.li === 'c') { const k = Math.max(24, Math.abs(oriz ? q[0] - p[0] : q[1] - p[1]) / 2), c1 = oriz ? [p[0] + s * k, p[1]] : [p[0], p[1] + s * k], c2 = oriz ? [q[0] - s * k, q[1]] : [q[0], q[1] - s * k]; m = [(p[0] + 3 * c1[0] + 3 * c2[0] + q[0]) / 8, (p[1] + 3 * c1[1] + 3 * c2[1] + q[1]) / 8]; return { p, q, m, v1, v2, che: 'c', c: c1, c2 }; }
    const sp = piega || 0, mm = oriz ? (p[0] + q[0]) / 2 + sp : (p[1] + q[1]) / 2 + sp, P = oriz ? [p, [mm, p[1]], [mm, q[1]], q] : [p, [p[0], mm], [q[0], mm], q];
    m = oriz ? [mm, (p[1] + q[1]) / 2] : [(p[0] + q[0]) / 2, mm]; return { p, q, m, v1, v2, che: 'a', P };
  }
  const linea = (g, p, q) => { const f = a => r1(a[0]) + ' ' + r1(a[1]); return g.che === 'q' ? `M${f(p)}Q${f(g.c)} ${f(q)}` : g.che === 'c' ? `M${f(p)}C${f(g.c)} ${f(g.c2)} ${f(q)}` : g.che === 'a' ? 'M' + [p, g.P[1], g.P[2], q].map(f).join('L') : `M${f(p)}L${f(q)}`; };
  // più frecce fra le stesse due forme si aprono a ventaglio
  function pieghe(L) { const C = new Map(), o = new Map(); for (const e of L) if (e.k === 'l' && typeof e.da === 'string' && typeof e.a === 'string') { const k = [e.da, e.a].sort().join('|'); if (!C.has(k)) C.set(k, []); C.get(k).push(e); } for (const V of C.values()) if (V.length > 1) V.forEach((e, i) => { const s = (i - (V.length - 1) / 2) * 44; o.set(e.id, e.da < e.a ? s : -s); }); return o; }

  /* ---------- il disegno: una forma alla volta ---------- */
  const TR = [null, [6, 5], [1.5, 4]];
  function contorno(e) {
    const { x, y, w, h } = e, n = r1;
    if (e.f === 'cerchio') return `<ellipse cx="${n(x + w / 2)}" cy="${n(y + h / 2)}" rx="${n(w / 2)}" ry="${n(h / 2)}"`;
    if (e.f === 'rombo' || e.f === 'para') return `<path d="M${poli(e).map(([a, b]) => n(x + a * w) + ' ' + n(y + b * h)).join('L')}Z" stroke-linejoin="round"`;
    if (e.f === 'nuvola') { const p = (a, b) => n(x + a * w) + ' ' + n(y + b * h); return `<path d="M${p(.25, .9)}C${p(.05, .95)} ${p(-.05, .62)} ${p(.12, .52)}C${p(.02, .25)} ${p(.25, .1)} ${p(.38, .2)}C${p(.48, -.05)} ${p(.75, -.02)} ${p(.78, .2)}C${p(.98, .18)} ${p(1.05, .5)} ${p(.9, .6)}C${p(1, .85)} ${p(.8, 1)} ${p(.68, .88)}C${p(.58, 1.04)} ${p(.35, 1.02)} ${p(.25, .9)}Z"`; }
    if (e.f === 'nota') { const k = Math.min(18, w / 4, h / 4); return `<path d="M${n(x)} ${n(y)}H${n(x + w - k)}L${n(x + w)} ${n(y + k)}V${n(y + h)}H${n(x)}ZM${n(x + w - k)} ${n(y)}V${n(y + k)}H${n(x + w)}" stroke-linejoin="round"`; }
    const an = Math.min(e.c && e.c.an != null ? e.c.an : e.f === 'tondo' ? 18 : 4, w / 2, h / 2); return `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${n(an)}"`;
  }
  const mano = e => { const P = e.pt.map(([a, b]) => [e.x + a * e.w, e.y + b * e.h]); let d = `M${r1(P[0][0])} ${r1(P[0][1])}`; for (let i = 1; i < P.length - 1; i++) d += `Q${r1(P[i][0])} ${r1(P[i][1])} ${r1((P[i][0] + P[i + 1][0]) / 2)} ${r1((P[i][1] + P[i + 1][1]) / 2)}`; const u = P[P.length - 1]; return d + `L${r1(u[0])} ${r1(u[1])}`; };
  function scritte(R, x, y, f, col, extra) { return `<text text-anchor="middle" fill="${col}" style="font:${H(f)}"${extra || ''}>${R.map((t, i) => `<tspan x="${r1(x)}" y="${r1(y[i])}">${H(t) || ' '}</tspan>`).join('')}</text>`; }
  // o: { tema, mis, F: mappa delle forme, pieghe, img(p) → indirizzo, muto: [id] forme senza testo }
  function svgDi(e, o) {
    const c = e.c || {}, tema = o.tema || 'chiaro', op = c.op && c.op < 1 ? ` opacity="${c.op}"` : '', sp = c.s != null ? c.s : e.k === 'l' ? 1.8 : 1.5, tr = TR[c.tr || 0] ? ` stroke-dasharray="${TR[c.tr].map(v => v * Math.max(1, sp / 1.5)).join(' ')}"${c.tr === 2 ? ' stroke-linecap="round"' : ''}` : '', muto = o.muto && o.muto.has(e.id);
    if (e.k === 'l') {
      const g = freccia(e, o.F, (o.pieghe && o.pieghe.get(e.id)) || 0); if (!g) return ''; const col = colore(c.b, 'l', tema), k = 7 + sp * 1.6, punta = (P, v) => { const b = [P[0] - v[0] * k, P[1] - v[1] * k], z = k * .48; return `<path d="M${r1(P[0])} ${r1(P[1])}L${r1(b[0] - v[1] * z)} ${r1(b[1] + v[0] * z)}L${r1(b[0] + v[1] * z)} ${r1(b[1] - v[0] * z)}Z" fill="${col}"/>`; };
      const q = e.pu > 0 ? [g.q[0] - dirA(g)[0] * k * .8, g.q[1] - dirA(g)[1] * k * .8] : g.q, p = e.pu > 1 ? [g.p[0] - dirDa(g)[0] * k * .8, g.p[1] - dirDa(g)[1] * k * .8] : g.p;
      let t = ''; if (e.t && !muto) { const f = car(e), R = righe(e.t, 170, f, o.mis), hh = gr(e) * AL, W = Math.max(...R.map(r => (o.mis || stima)(r, f))), y0 = g.m[1] - R.length * hh / 2; t = `<rect x="${r1(g.m[0] - W / 2 - 4)}" y="${r1(y0 - 1)}" width="${r1(W + 8)}" height="${r1(R.length * hh + 2)}" rx="4" fill="${BASE[tema].carta}" fill-opacity=".92"/>` + scritte(R, g.m[0], R.map((_, i) => y0 + hh * i + gr(e) * 1.02), f, coloreTesto(Object.assign({}, e, { c: Object.assign({}, c, { f: '' }) }), tema)); }
      return `<g${op}><path d="${linea(g, p, q)}" fill="none" stroke="${col}" stroke-width="${sp}"${tr} stroke-linejoin="round"/>${e.pu > 0 ? punta(g.q, dirA(g)) : ''}${e.pu > 1 ? punta(g.p, dirDa(g)) : ''}${t}</g>`;
    }
    if (e.f === 'mano') return `<path d="${mano(e)}" fill="none" stroke="${colore(c.b, 'b', tema)}" stroke-width="${c.s != null ? c.s : 2.5}"${tr} stroke-linecap="round" stroke-linejoin="round"${op}/>`;
    let corpo = '';
    if (e.f === 'img') { const u = o.img ? o.img(e.p) : ''; corpo = u ? `<image x="${e.x}" y="${e.y}" width="${e.w}" height="${e.h}" preserveAspectRatio="${/^tb:/.test(e.p) ? 'xMidYMid meet' : 'none'}" href="${H(u)}"/>${c.b && c.b !== 'no' ? contorno(e) + ` fill="none" stroke="${colore(c.b, 'b', tema)}" stroke-width="${sp}"/>` : ''}` : contorno(e) + ` fill="${colore('p8', 'f', tema)}" stroke="${colore('p8', 'b', tema)}" stroke-dasharray="6 5"/>`; if (u) return `<g${op}>${corpo}</g>`; }
    else if (e.f === 'testo') corpo = c.f && c.f !== 'no' || c.b && c.b !== 'no' ? contorno(e) + ` fill="${c.f ? colore(c.f, 'f', tema) : 'none'}" stroke="${c.b ? colore(c.b, 'b', tema) : 'none'}" stroke-width="${sp}"${tr}/>` : '';
    else corpo = contorno(e) + ` fill="${colore(c.f || (e.f === 'nota' ? 'p6' : ''), 'f', tema)}" stroke="${c.s === 0 ? 'none' : colore(c.b || (COLORI[c.f] ? c.f : e.f === 'nota' ? 'p6' : ''), 'b', tema)}" stroke-width="${sp}"${tr}${e.la ? ' fill-opacity=".55"' : ''}/>`;
    const f = car(e), tx = e.f === 'img' ? e.t || '▣' : e.t; if (!tx || muto) return `<g${op}>${corpo}</g>`; const R = righe(tx, larg(e), f, o.mis), hh = gr(e) * AL, n = R.length + (e.d ? 1 : 0), y0 = e.la ? e.y + e.h * .09 : e.y + e.h / 2 - n * hh / 2, x = e.x + e.w / 2, col = coloreTesto(e, tema);
    return `<g${op}>${corpo}${e.d ? scritte([e.d], x, [y0 + gr(e) * 1.02], `600 ${Math.max(10, gr(e) - 2)}px ${FONT[c.fo || 's']}`, colore(COLORI[c.f] ? c.f : '', c.f && COLORI[c.f] ? 'b' : 't', tema)) : ''}${scritte(R, x, R.map((_, i) => y0 + hh * (i + (e.d ? 1 : 0)) + gr(e) * 1.02), f, col)}</g>`;
  }
  // verso in cui la freccia entra nella forma d'arrivo (e, al contrario, in quella di partenza)
  const dirA = g => { const u = (x, y) => { const n = Math.hypot(x, y) || 1; return [x / n, y / n]; }; if (g.che === 'd') return u(g.q[0] - g.p[0], g.q[1] - g.p[1]); if (g.che === 'q') return u(g.q[0] - g.c[0], g.q[1] - g.c[1]); if (g.lat) return [-1, 0]; return [-g.v1[0], -g.v1[1]]; };
  const dirDa = g => { const u = (x, y) => { const n = Math.hypot(x, y) || 1; return [x / n, y / n]; }; if (g.che === 'd') return u(g.p[0] - g.q[0], g.p[1] - g.q[1]); if (g.che === 'q') return u(g.p[0] - g.c[0], g.p[1] - g.c[1]); return g.v1; };

  /* ---------- misure, scelte, disposizione ---------- */
  const mappa = L => new Map(L.filter(e => e.k === 'f').map(e => [e.id, e]));
  function riquadro(L, tutti) { const F = mappa(tutti || L); let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; const piu = (x, y) => { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }; for (const e of L) { if (e.k === 'f') { piu(e.x, e.y); piu(e.x + e.w, e.y + e.h); } else { const g = freccia(e, F, 0); if (g) { piu(...g.p); piu(...g.q); piu(...g.m); if (e.t) { const w = Math.min(170, stima(e.t, car(e))) / 2 + 6; piu(g.m[0] - w, g.m[1] - 12); piu(g.m[0] + w, g.m[1] + 12); } } } } return a === Infinity ? { x: 0, y: 0, w: 0, h: 0 } : { x: a, y: b, w: c - a, h: d - b }; }
  const cambia = (L, ids, f) => L.map(e => (ids.has(e.id) ? f(e) || e : e)), ferme = e => !!e.bl;
  const sposta = (L, ids, dx, dy) => cambia(L, ids, e => ferme(e) ? e : e.k === 'f' ? Object.assign({}, e, { x: r1(e.x + dx), y: r1(e.y + dy) }) : Array.isArray(e.da) || Array.isArray(e.a) ? Object.assign({}, e, ...['da', 'a'].filter(k => Array.isArray(e[k])).map(k => ({ [k]: [r1(e[k][0] + dx), r1(e[k][1] + dy)] }))) : e);
  // chi è in un gruppo si porta dietro il gruppo
  const conGruppi = (L, ids) => { const G = new Set(L.filter(e => ids.has(e.id) && e.g).map(e => e.g)); return G.size ? new Set(L.filter(e => ids.has(e.id) || (e.g && G.has(e.g))).map(e => e.id)) : ids; };
  function togli(L, ids) {
    const via = new Set(L.filter(e => ids.has(e.id) && !ferme(e)).map(e => e.id)), M = new Map(L.map(e => [e.id, e])), nonno = id => { let p = M.get(id), n = 0; while (p && via.has(p.id) && n++ < MAXEL) p = M.get(p.su); return p ? p.id : ''; };
    // chi dipendeva da una forma tolta passa a chi le stava sopra; le frecce se ne vanno con lei
    return L.filter(e => !via.has(e.id) && !(e.k === 'l' && (via.has(e.da) || via.has(e.a)))).map(e => { if (!e.su || !via.has(e.su)) return e; const { su, ...r } = e, p = nonno(su); return p ? Object.assign(r, { su: p }) : r; });
  }
  function copia(L, ids, nid, dx, dy) { const M = new Map(), G = new Map(), v = L.filter(e => ids.has(e.id)); for (const e of v) M.set(e.id, nid()); return v.filter(e => e.k === 'f' || ['da', 'a'].every(k => Array.isArray(e[k]) || M.has(e[k]))).map(e => { const o = Object.assign({}, e, { id: M.get(e.id) }); delete o.bl; if (e.g) { if (!G.has(e.g)) G.set(e.g, nid()); o.g = G.get(e.g); } if (e.su) { if (M.has(e.su)) o.su = M.get(e.su); else delete o.su; } if (e.k === 'f') { o.x = r1(e.x + dx); o.y = r1(e.y + dy); } else for (const k of ['da', 'a']) o[k] = Array.isArray(e[k]) ? [r1(e[k][0] + dx), r1(e[k][1] + dy)] : M.get(e[k]); return o; }); }
  function livello(L, ids, dove) { const a = L.filter(e => ids.has(e.id)), b = L.filter(e => !ids.has(e.id)); if (dove === 'su') return b.concat(a); if (dove === 'giu') return a.concat(b); const o = L.slice(); if (dove === 'piu') { for (let i = o.length - 2; i >= 0; i--) if (ids.has(o[i].id) && !ids.has(o[i + 1].id)) [o[i], o[i + 1]] = [o[i + 1], o[i]]; } else for (let i = 1; i < o.length; i++) if (ids.has(o[i].id) && !ids.has(o[i - 1].id)) [o[i], o[i - 1]] = [o[i - 1], o[i]]; return o; }
  // un gruppo si allinea tutto insieme, come una forma sola
  function blocchi(L, ids) { const B = new Map(); for (const e of L) if (ids.has(e.id) && e.k === 'f' && !ferme(e)) { const k = e.g || e.id; if (!B.has(k)) B.set(k, []); B.get(k).push(e); } return [...B.values()].map(V => ({ V, r: riquadro(V) })); }
  function allinea(L, ids, come) {
    const B = blocchi(L, ids); if (B.length < 2) return L; const R = riquadro(B.flatMap(b => b.V)), M = new Map();
    for (const b of B) { const dx = come === 'sx' ? R.x - b.r.x : come === 'dx' ? R.x + R.w - b.r.x - b.r.w : come === 'cx' ? R.x + R.w / 2 - b.r.x - b.r.w / 2 : 0, dy = come === 'su' ? R.y - b.r.y : come === 'giu' ? R.y + R.h - b.r.y - b.r.h : come === 'cy' ? R.y + R.h / 2 - b.r.y - b.r.h / 2 : 0; for (const e of b.V) M.set(e.id, [dx, dy]); }
    return L.map(e => (M.has(e.id) ? Object.assign({}, e, { x: r1(e.x + M.get(e.id)[0]), y: r1(e.y + M.get(e.id)[1]) }) : e));
  }
  function distribuisci(L, ids, oriz) {
    const B = blocchi(L, ids), a = oriz ? 'x' : 'y', d = oriz ? 'w' : 'h'; if (B.length < 3) return L; B.sort((p, q) => p.r[a] - q.r[a]); const u = B[B.length - 1].r, tot = u[a] + u[d] - B[0].r[a], sp = (tot - B.reduce((n, b) => n + b.r[d], 0)) / (B.length - 1); let p = B[0].r[a]; const M = new Map();
    for (const b of B) { for (const e of b.V) M.set(e.id, p - b.r[a]); p += b.r[d] + sp; } return L.map(e => (M.has(e.id) ? Object.assign({}, e, { [a]: r1(e[a] + M.get(e.id)) }) : e));
  }
  // un tratto a mano: meno punti possibile senza cambiare la forma
  function sfoltisci(P, tol) { if (P.length < 3) return P; const q = (tol || 1.2) ** 2, teni = new Uint8Array(P.length); teni[0] = teni[P.length - 1] = 1; const C = [[0, P.length - 1]]; while (C.length) { const [a, b] = C.pop(), [x1, y1] = P[a], dx = P[b][0] - x1, dy = P[b][1] - y1, n = dx * dx + dy * dy || 1e-9; let m = 0, im = -1; for (let i = a + 1; i < b; i++) { const t = Math.max(0, Math.min(1, ((P[i][0] - x1) * dx + (P[i][1] - y1) * dy) / n)), e = (P[i][0] - x1 - t * dx) ** 2 + (P[i][1] - y1 - t * dy) ** 2; if (e > m) { m = e; im = i; } } if (m > q) { teni[im] = 1; C.push([a, im], [im, b]); } } return P.filter((_, i) => teni[i]); }
  function daMano(id, P, c) { const Q = sfoltisci(P), xs = Q.map(p => p[0]), ys = Q.map(p => p[1]), x = Math.min(...xs), y = Math.min(...ys), w = Math.max(4, Math.max(...xs) - x), h = Math.max(4, Math.max(...ys) - y); return { id, k: 'f', f: 'mano', x: r1(x), y: r1(y), w: r1(w), h: r1(h), pt: Q.map(p => [(p[0] - x) / w, (p[1] - y) / h]), c }; }

  /* ---------- tutto il foglio ---------- */
  // o: { tema, mis, img, sfondo: true|false, margine, zona: { x, y, w, h } }
  function svg(s, o) {
    o = o || {}; const L = s.L || [], F = mappa(L), tema = o.tema || 'chiaro', m = o.margine == null ? 24 : o.margine, r = o.zona || (q => ({ x: q.x - m, y: q.y - m, w: Math.max(60, q.w) + 2 * m, h: Math.max(40, q.h) + 2 * m }))(riquadro(L)), x = { tema, mis: o.mis, img: o.img, F, pieghe: pieghe(L), muto: o.muto };
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${r1(r.x)} ${r1(r.y)} ${r1(r.w)} ${r1(r.h)}" width="${r1(r.w)}" height="${r1(r.h)}" role="img"><title>${H(s.n || '')}</title>${o.sfondo === false ? '' : `<rect x="${r1(r.x)}" y="${r1(r.y)}" width="${r1(r.w)}" height="${r1(r.h)}" fill="${BASE[tema].carta}"/>`}${L.map(e => svgDi(e, x)).join('')}</svg>`;
  }
  const nomeDi = e => S(e.t, 200).replace(/\s+/g, ' ').trim() || FORME[e.f] || 'Freccia';
  // l'elenco: chi è collegato a chi. [{ id, n, d, verso: [{ id, n, t, l }] }] nell'ordine in cui si legge
  function elenco(s) {
    const L = s.L || [], F = mappa(L), o = []; for (const e of F.values()) { if (e.ausi) continue; o.push({ id: e.id, n: nomeDi(e), d: e.d || '', f: e.f, verso: L.filter(l => l.k === 'l' && l.da === e.id && F.has(l.a)).map(l => ({ l: l.id, id: l.a, n: nomeDi(F.get(l.a)), t: l.t || '', pu: l.pu })), su: e.su || '', x: e.x, y: e.y }); }
    return o.sort((a, b) => a.y - b.y || a.x - b.x);
  }
  function testo(s) { const E = elenco(s), o = [s.n || '', '']; for (const e of E) { o.push('- ' + (e.d ? e.d + ': ' : '') + e.n); for (const v of e.verso) o.push('    ' + (v.pu ? '→ ' : '— ') + (v.t ? v.t.replace(/\s+/g, ' ') + ': ' : '') + v.n); } return o.join('\n').trim() + '\n'; }
  return { FORME, MISURE, TIPI, COLORI, FONT, MAXEL, MAXT, GR, colore, coloreTesto, stile, pulisci, pulisciL, righe, stima, car, larg, adatta, bordo, freccia, pieghe, svgDi, svg, mappa, riquadro, cambia, sposta, conGruppi, togli, copia, livello, allinea, distribuisci, sfoltisci, daMano, elenco, testo, nomeDi, cen };
});
