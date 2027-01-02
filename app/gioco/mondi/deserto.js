/* Il deserto, il mondo di chi prepara un concorso, un esame di Stato o un test di ammissione (docs/GIOCO.md, «Il deserto»).
   - Si cammina di notte verso una città con una porta sola. Una pista per concorso; dove due concorsi hanno lo stesso
     argomento (stesso codice, web/concorsi/comuni.js) le piste si toccano in quell'oasi.
   - La città è tanto più vicina quanto è vicina la prossima prova. Solo date confermate (web/concorsi/bando.js, valore):
     un dato «Da controllare» qui non esiste. Senza data si vede solo un bagliore.
   - Un'oasi per argomento, secondo la padronanza: sabbia, pozzo, pozzo e palma, acqua palme e lanterna. Se non si ripassa il
     vento la copre un po': si abbassa e non sparisce (la luce più alta è nello stato del gioco, come le finestre in montagna).
   - Una norma da ricontrollare (web/concorsi/norme.js): la duna accanto si è spostata.
   - Mai punti, percentuali, quanti sono gli altri o a che posto si è.
   Puro (si prova con require): leggi, tappe, vicinanza, porta, pista, disegna. Nel browser: paesaggio.dati() dai dati veri. */
(function (root, f) { const m = f(root); if (typeof module === 'object' && module.exports) module.exports = m; else root.GIOCO_MONDI.registra(m); })(typeof self !== 'undefined' ? self : this, function (root) {
  'use strict';
  const nodo = typeof module === 'object' && module.exports;
  const S = nodo ? require('./deserto-disegni') : root.DESERTO_DISEGNI;
  const C = nodo ? require('../../concorsi/concorso') : root.CONCORSO, BA = nodo ? require('../../concorsi/bando') : root.CONC_BANDO;
  const ES = nodo ? require('../../concorsi/esiti') : root.CONC_ESITI, NO = nodo ? require('../../concorsi/norme') : root.CONC_NORME;
  const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const T = t => (root.I18N && root.I18N.t ? root.I18N.t(t) : t);
  const D = /^\d{4}-\d{2}-\d{2}$/, r1 = S.r1;
  const giorni = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5);
  const itD = d => D.test(d || '') ? d.split('-').reverse().join('/') : '';

  /* ---------- le luci: dal tramonto alla notte all'alba, mai il sole alto ---------- */
  function momento(d) { const h = (d || new Date()).getHours(); return { ora: h >= 5 && h < 9 ? 'alba' : h >= 9 && h < 20 ? 'tramonto' : 'notte', stagione: 'estate' }; }

  /* ---------- un concorso, letto per il gioco ---------- */
  /* leggi(v) → { id, n, tipo, u: [{ uid, n }], domanda: giorno, prove: [{ k, d }], esiti, porta: '' | aperta | socchiusa | chiusa,
     portaD, succ: la prova che viene dopo, norme, comuni: [uid], cambi: [giorni delle rettifiche], fermo (rinuncia) }
     v: il lavoro (web/lavori.js). Le date vengono solo dal bando confermato; le prove anche dal tipo di concorso, senza data. */
  function leggi(v) {
    const d = C.pulisciDati(v.dati), b = BA.pulisci(d.bando), val = k => BA.valore(b, k), g = x => x && D.test(x.d || '') ? x.d : '';
    const P = val('prove'), prove = (Array.isArray(P) && P.length ? P : C.di(d.tipo).prove).filter(k => C.PROVE[k]).map(k => ({ k, d: g(val('data_' + k)) }));
    // una data confermata di una prova che nell'elenco non c'è vale lo stesso
    for (const k of Object.keys(C.PROVE)) if (!prove.some(p => p.k === k) && g(val('data_' + k))) prove.push({ k, d: g(val('data_' + k)) });
    const esiti = ES.inOrdine(ES.pulisci(d, d.tipo).esiti), u = ES.ultimo(esiti), st = u ? u.stato : '';
    const o = { id: v.id, n: v.n || v.id, tipo: d.tipo, u: (v.u || []).filter(a => a && a[2]).map(a => ({ uid: a[2], n: a[0] })), domanda: g(val('scadenza')), prove, esiti,
      porta: ES.portaDi(st), portaD: u ? u.d : '',
      porte: [...new Set(esiti.map(e => ES.portaDi(e.stato)).filter(Boolean))], succ: ES.AVANTI.includes(st) ? ES.prossima(prove.map(p => p.k), esiti, d.tipo) : '', fermo: st === 'rinuncia',
      norme: NO.pulisci(d.norme), comuni: Object.keys(d.comuni || {}), cambi: b.rettifiche.filter(r => r.cambi.length).map(r => r.d).filter(x => D.test(x)) };
    return o;
  }
  // la prossima prova con la data confermata, da oggi in poi (se si è passati a una prova dopo, solo quelle da lì)
  function prossima(c, oggi) {
    const da = c.succ ? c.prove.findIndex(p => p.k === c.succ) : 0;
    return c.prove.filter((p, i) => i >= da && p.d && p.d >= oggi).sort((a, b) => a.d.localeCompare(b.d))[0] || null;
  }
  // quanto è vicina la città: da 0 (lontana) a 1 (davanti); null = solo un bagliore
  function vicinanza(c, oggi) {
    if (c.porta) return 1;
    const p = prossima(c, oggi);
    if (p) { const g = giorni(oggi, p.d), f = 1 / (1 + g / 45); return c.succ ? Math.min(.8, f) : f; }
    if (c.succ) return .4;                                       // passata una prova, la prossima è senza data: un po' più in là
    return c.prove.some(x => x.d && x.d < oggi) ? 1 : null;      // le prove sono passate: si aspetta davanti alla porta
  }
  // le tappe: la domanda, le prove, l'esito. stato: fatta | prossima | dopo
  function tappe(c, oggi) {
    const fattaK = new Set(c.esiti.filter(e => e.stato !== 'attesa' && e.stato !== 'rinuncia').map(e => e.prova));
    const L = [{ k: 'domanda', tipo: 'domanda', nome: C.parola(c.tipo, 'domanda'), d: c.domanda, fatta: !!c.domanda && c.domanda < oggi || fattaK.size > 0 }]
      .concat(c.prove.map(p => ({ k: p.k, tipo: 'prova', nome: C.PROVE[p.k], d: p.d, fatta: fattaK.has(p.k) || !!p.d && p.d < oggi })))
      .concat([{ k: 'esito', tipo: 'esito', nome: C.parola(c.tipo, 'esito'), d: c.porta ? c.portaD : '', fatta: !!c.porta }]);
    let vista = !!c.porta || c.fermo;   // arrivato l'esito non c'è più una prossima tappa
    return L.map(t => { const s = t.fatta ? 'fatta' : vista ? 'dopo' : 'prossima'; if (!t.fatta) vista = true; return { k: t.k, tipo: t.tipo, nome: t.nome, d: t.d, stato: s }; });
  }
  /* il vento: copre un'oasi se il livello è sceso sotto la luce più alta avuta (la luce è il livello più uno) o se non la si
     prova da un mese. Si abbassa e basta: l'oasi non sparisce mai, e con un ripasso torna com'era */
  const VENTO = 30;
  const vento = (liv, luce, g) => liv > 0 ? liv < (luce || 0) - 1 || (g != null && g > VENTO) : (luce || 0) > 1;
  // gli altri concorsi per cui vale già ogni argomento: { uid: [id] } (stesso codice)
  function comuni(L, id) {
    const o = {}, mio = new Set((L.find(c => c.id === id) || { u: [] }).u.map(x => x.uid));
    for (const c of L) if (c.id !== id) for (const x of c.u) if (mio.has(x.uid)) (o[x.uid] = o[x.uid] || []).push(c.id);
    return o;
  }

  /* ---------- il disegno ---------- */
  // due misure: larga (computer) e stretta (telefono). Sempre una finestra sola: gli argomenti in più stanno nel tratto dopo.
  const LARGO = { W: 760, H: 560, oriz: 200, righe: [{ y: 505, xs: [112, 242, 372, 502, 632], k: 1 }, { y: 412, xs: [650, 518, 386, 254, 122], k: .88 }], tappe: { y: 318, x0: 74, x1: 486 }, citta: { x: 604, k: 1, dy: 62 }, riposo: { x: 38, y: 455 }, lettere: 17 };
  const STRETTO = { W: 380, H: 660, oriz: 176, righe: [{ y: 612, xs: [84, 200, 318], k: .96 }, { y: 502, xs: [316, 190, 64], k: .9 }, { y: 392, xs: [64, 190, 316], k: .82 }], tappe: { y: 290, x0: 336, x1: 92 }, citta: { x: 236, k: .74, dy: 56 }, riposo: { x: 25, y: 552 }, lettere: 16 };
  // per la Home: una striscia bassa, una fila sola di oasi intorno a dove sono arrivato
  const HOME_L = { W: 760, H: 226, oriz: 92, righe: [{ y: 192, xs: [90, 210, 330, 450, 570], k: .9 }], citta: { x: 642, k: .62, dy: 30 }, piccolo: true };
  const HOME_S = { W: 380, H: 214, oriz: 84, righe: [{ y: 184, xs: [60, 160, 260], k: .9 }], citta: { x: 292, k: .6, dy: 30 }, piccolo: true };
  const perTratto = m => m.righe.reduce((n, r) => n + r.xs.length, 0);
  // il nome su due righe al massimo; intero sta nella scheda, nell'elenco e passandoci sopra
  function righe(s, max) {
    const R = []; let r = '';
    for (let p of String(s || '').split(/\s+/).filter(Boolean)) { if (p.length > max) p = p.slice(0, max - 1) + '…'; if (r && (r + ' ' + p).length > max) { R.push(r); r = p; } else r = r ? r + ' ' + p : p; }
    if (r) R.push(r);
    if (R.length > 2) { R.length = 2; R[1] = R[1].slice(0, max - 1).replace(/[\s,;:-]+$/, '') + '…'; }
    return R;
  }
  const scritta = (s, x, y, max, cl) => `<text x="${r1(x)}" y="${r1(y)}" text-anchor="middle" class="de-txt${cl ? ' ' + cl : ''}">${righe(s, max).map((r, i) => `<tspan x="${r1(x)}" dy="${i ? 13 : 0}">${H(r)}</tspan>`).join('')}</text>`;
  // la pista: dal bordo in basso, a tornanti fra le oasi, poi le tappe e la porta della città
  function pista(m, base) {
    const P = []; let ver = 1;
    m.righe.forEach((r, i) => {
      const X = r.xs, a = X[0], b = X[X.length - 1]; ver = a < b ? 1 : -1;
      if (!i) P.push([a - ver * 110, r.y + 14]);
      P.push([a - ver * 44, r.y + 3], ...X.map((x, j) => [x, r.y + (j % 2 ? 2 : -2)]), [b + ver * 44, r.y - 3]);
      const su = m.righe[i + 1] ? m.righe[i + 1].y : m.piccolo ? base + 20 : m.tappe.y, lim = ver > 0 ? m.W - 14 : 14;
      P.push([lim, (r.y + su) / 2]);
    });
    if (m.piccolo) { P.push([m.citta.x + 34, base + 22], [m.citta.x + 2, base + 14], [m.citta.x, base]); return S.curva(P, 14); }
    P.push([m.tappe.x0, m.tappe.y], [(m.tappe.x0 + m.tappe.x1) / 2, m.tappe.y - 2], [m.tappe.x1, m.tappe.y - 3]);
    const X = m.citta.x; P.push([(m.tappe.x1 + X) / 2 + (X - m.tappe.x1) * .28, m.tappe.y - 8], [X + 4, (m.tappe.y + base) / 2 + 4], [X, base]);
    return S.curva(P, 14);
  }
  const tappaA = (m, i, n) => ({ x: r1(m.tappe.x0 + (m.tappe.x1 - m.tappe.x0) * (n < 2 ? 0 : i / (n - 1))), y: m.tappe.y });
  /* disegna(Q, o): Q = { c, oasi: [{ uid, n, liv, coperta, altri: [id], norma }], altre: [{ id, n, vicina }], oggi, dubbi }
     o = { largo, tratto, ora, figura, scelta, fermo, quieta, piccolo } → testo SVG */
  function disegna(Q, o) {
    const m = o.piccolo ? (o.largo ? HOME_L : HOME_S) : o.largo ? LARGO : STRETTO, tp = m.tappe || { y: m.oriz + 40 }, { W, H: HH, oriz } = m, c = Q.c, n = perTratto(m), t0 = (o.tratto || 0) * n, qui = Q.oasi.slice(t0, t0 + n);
    const vic = c ? vicinanza(c, Q.oggi) : null, base = oriz + 5 + (vic || 0) * m.citta.dy, kc = m.citta.k * (.34 + .66 * (vic || 0));
    const rnd = S.caso(W + 31), id = 'de' + (o.largo ? 'l' : 's') + (o.piccolo ? 'p' : ''), L = pista(m, base);
    const posti = m.righe.flatMap(r => r.xs.map((x, j) => ({ x, y: r.y + (j % 2 ? 2 : -2), k: r.k })));
    const A = qui.map((a, i) => Object.assign({ p: posti[i] }, a)), sel = k => o.scelta === k ? ' sel' : '';
    const tocca = (k, nome, cl, x, y, rx, ry, rw, rh, dentro) => `<g class="de-tocco ${cl}${sel(k)}"${o.piccolo ? '' : ` data-mwsel="${H(k)}" tabindex="0" role="button" aria-label="${H(nome)}"`} transform="translate(${r1(x)} ${r1(y)})"><title>${H(nome)}</title><rect x="${rx}" y="${ry}" width="${rw}" height="${rh}" rx="8" class="de-area"/>${dentro}</g>`;
    let h = `<defs><linearGradient id="${id}c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="de-cielo-a"/><stop offset=".62" class="de-cielo-b"/><stop offset="1" class="de-cielo-c"/></linearGradient><radialGradient id="${id}g"><stop offset="0" stop-color="#ffd34d" stop-opacity=".95"/><stop offset=".45" stop-color="#ffc94a" stop-opacity=".42"/><stop offset="1" stop-color="#ffc94a" stop-opacity="0"/></radialGradient></defs>`;
    h += `<rect width="${W}" height="${oriz + 30}" fill="url(#${id}c)"/>${S.stelle(W, oriz - 8)}<circle cx="${r1(W * .86)}" cy="46" r="16" class="de-luna"/>`;
    // il chiarore della città, poi le dune lontane, la città, le dune vicine
    const X = m.citta.x, lume = !c ? .35 : !c.fermo ? (vic == null ? .5 : .55 + .35 * vic) : 0;
    if (lume) h += `<ellipse cx="${X}" cy="${oriz + 2}" rx="${r1((vic == null ? 88 : 110 + 110 * vic) * m.citta.k)}" ry="${r1((vic == null ? 34 : 46 + 40 * vic) * m.citta.k)}" fill="url(#${id}g)" opacity="${r1(lume)}" class="de-bagliore"/>`;
    for (const p of Q.altre || []) if (p.bagliore) h += `<ellipse cx="${p.x = r1(W * [.13, .34, .5, .95][p.j % 4])}" cy="${oriz + 2}" rx="34" ry="13" fill="url(#${id}g)" opacity=".42"/>`;
    h += S.dune(W, oriz + 6, HH, 0, rnd);
    for (const [x, y, k] of [[.07, 16, .5], [.27, 25, .62], [.43, 14, .44], [.93, 22, .58]]) h += `<g class="de-fuoco">${S.fuoco(W * x, oriz + y, k)}</g>`;
    h += S.dune(W, oriz + 34, HH, 1, rnd);
    const dietro = vic != null ? `<g class="de-citta${c.porta ? ' ' + c.porta : ''}" transform="translate(${X} ${r1(base)}) scale(${r1(kc * 100) / 100})"><ellipse cy="2" rx="118" ry="9" class="de-terra"/>${S.citta(c.porta)}</g>` : '';
    h += `<g aria-hidden="true">${dietro}</g>` + S.dune(W, tp.y + 34, HH, 2, rnd) + S.dune(W, m.righe[0].y - (m.piccolo ? 14 : 30), HH, 3, rnd);
    for (let i = 0; i < 16; i++) { const x = rnd() * W, y = tp.y + 40 + rnd() * (HH - tp.y - 50); h += `<path d="M${r1(x)} ${r1(y)} q12 -4 24 0 t24 0" class="de-riga l"/>`; }
    // le altre piste, leggere: toccano la mia solo nelle oasi in comune
    (Q.altre || []).forEach(p => { const V = A.filter(a => a.altri.includes(p.id)), lato = p.j % 2 ? W + 6 : -6, x0 = p.x != null ? p.x : W * [.13, .34, .5, .95][p.j % 4];
      const P = [[V.length ? V[0].p.x + (p.j % 2 ? 90 : -90) : lato, HH + 8], ...V.map(a => [a.p.x, a.p.y]), ...(V.length ? [] : [[p.j % 2 ? W - 8 - p.j * 3 : 8 + p.j * 3, (HH + oriz) / 2]]), [x0 + (p.j % 2 ? 26 : -26), (tp.y + oriz) / 2 + 12], [x0, oriz + 12]];
      h += `<path d="M${S.curva(P, 8).map(q => q.join(' ')).join(' L')}" class="de-altra" aria-hidden="true"/>`; });
    // la mia: una striscia chiara e le impronte, nette fin dove sono arrivato, coperte dove è passato il vento
    const iq = A.findIndex(a => a.qui), io = iq < 0 ? null : A[iq], fin = io ? L.findIndex(q => Math.hypot(q[0] - io.p.x, q[1] - io.p.y) < 9) : Q.oltre ? L.length : 0;
    const cop = A.filter(a => a.coperta), vicinoA = (x, y) => cop.some(a => Math.abs(a.p.x - x) < 56 && Math.abs(a.p.y - y) < 22);
    const ng = m.piccolo ? L.length - 30 : L.findIndex(q => q[1] < tp.y + 30 && Math.abs(q[1] - tp.y) < 3), corpo = L.slice(0, ng), coda = L.slice(ng);
    h += `<path d="M${L.map(q => q.join(' ')).join(' L')}" class="de-pista-b"/>`;
    let j = 0; const dove = pts => { let s = 0; const q = pts.map((p, i) => (s += i ? Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0)); return x => { while (j < q.length - 1 && q[j] < x) j++; return j; }; };
    { const d1 = dove(corpo); h += S.impronte(corpo, s => { const i = d1(s), q = corpo[i]; return vicinoA(q[0], q[1]) ? .14 : i <= fin ? .92 : .34; }, 1, 9); }
    { j = 0; const d2 = dove(coda); h += S.impronte(coda, s => { const i = d2(s), q = coda[i]; return q[1] < base + 6 ? 0 : Q.oltre ? .8 : .34; }, .78, 8); }
    // le tappe del bando
    if (c && !o.piccolo) { const TT = tappe(c, Q.oggi), passo = Math.abs(m.tappe.x1 - m.tappe.x0) / Math.max(1, TT.length - 1);
      TT.forEach((t, i) => { const q = tappaA(m, i, TT.length), nome = T(t.nome) + (t.d ? ' · ' + itD(t.d) : ''), parla = o.largo || t.stato === 'prossima';
        h += tocca('tappa:' + t.k, nome, 'de-tappa ' + t.stato, q.x, q.y, -22, -32, 44, 44, `<g transform="scale(${o.largo ? 1 : .95})">${S.TAPPE[t.tipo]}</g>${t.stato === 'fatta' ? '<path d="M6 -2 l4 4 l7 -9" class="de-spunta"/>' : ''}`)
          + (parla ? `<g aria-hidden="true">${scritta(T(t.nome), o.largo ? q.x : Math.max(70, Math.min(W - 70, q.x)), q.y + 18, o.largo ? Math.max(11, Math.floor(passo / 6.4)) : 22, t.stato === 'prossima' ? 'forte' : 'piano')}</g>` : ''); }); }
    // il riposo: la tenda del Rifugio, sempre aperta
    if (!o.piccolo) h += `<g class="de-tocco de-rifugio" data-rf-apri="" role="button" tabindex="0" aria-label="${H(T('Rifugio'))}" transform="translate(${m.riposo.x} ${m.riposo.y}) scale(.9)"><title>${H(T('Rifugio'))}</title><rect x="-27" y="-26" width="54" height="44" rx="8" class="de-area"/>${S.tenda}</g>`;
    // le oasi, dalle più lontane; le dune spostate accanto
    for (const a of A.slice().reverse()) { const { x, y, k } = a.p, destra = !A.some(b => b.qui && b.p.x > x && b.p.x - x < 150 && Math.abs(b.p.y - y) < 9), nome = a.n + ': ' + T(NOMI[a.liv]) + (a.altri.length ? ' · ' + T('in comune') : '');
      if (a.liv === 3) h += `<circle cx="${r1(x - 20 * k)}" cy="${r1(y - 18 * k)}" r="${r1(34 * k)}" fill="url(#${id}g)" class="de-alone"/>`;
      h += tocca('oasi:' + a.uid, nome, 'de-oasi l' + a.liv + (a.coperta ? ' coperta' : ''), x, y - 5, -36, -Math.max(40, S.altezza(a.liv) * k + 4), 72, Math.max(40, S.altezza(a.liv) * k + 4) + 12, `<g transform="scale(${k})">${S.oasi(a.liv, a.coperta)}</g>`);
      if (a.norma && !o.piccolo) h += tocca('norma:' + a.norma.id, T('Norma da ricontrollare') + ': ' + a.norma.estremi, 'de-norma', x + (destra ? 54 : -54) * k, y - 7, -24, -24, 48, 36, `<g transform="scale(${r1(k * 100) / 100})">${S.duna}</g>`); }
    if (!o.piccolo) h += `<g aria-hidden="true">${A.map(a => scritta(a.n, Math.max(50, Math.min(W - 50, a.p.x)), a.p.y + 19, m.lettere, a.qui ? 'forte' : '')).join('')}</g>`;
    // i Dubbi, come miraggi, fra un'oasi e l'altra; poi il campo e chi cammina
    (o.piccolo ? [] : Q.dubbi || []).forEach((d, i) => { const a = posti[(i * 2 + (o.largo ? 1 : 0)) % posti.length], b = posti[(i * 2 + (o.largo ? 2 : 1)) % posti.length], x = a.y === b.y || Math.abs(a.y - b.y) < 6 ? (a.x + b.x) / 2 : a.x + 62 * (a.x > W / 2 ? 1 : -1), y = a.y - 8;
      h += `<g class="de-tocco gd de-miraggio" data-mwsel="dubbio:${H(d.key)}" tabindex="0" role="button" aria-label="${H(T(d.nome))}" transform="translate(${r1(Math.max(18, Math.min(W - 18, x)))} ${r1(y)})"><title>${H(T(d.nome))}</title><rect x="-20" y="-20" width="40" height="40" class="de-area"/><g class="de-trema" style="animation-delay:${-i * .7}s">${d.svg}</g></g>`; });
    const pc = io ? { x: io.p.x - 42 * io.p.k, y: io.p.y - 16, k: io.p.k } : Q.oltre ? m.piccolo ? { x: X - 30, y: base + 4, k: .7 } : { x: tp.x1 + (X - tp.x1) * .5, y: tp.y - 24, k: .8 } : { x: posti[0].x - 42, y: posti[0].y - 16, k: 1 };
    if (!o.piccolo && o.campo) h += `<g class="de-tocco de-campo" data-gcampo="" role="button" tabindex="0" aria-label="${H(T('Il campo'))}" transform="translate(${r1(Math.max(20, pc.x - 27))} ${r1(pc.y + 18)})"><title>${H(T('Il campo'))}</title><rect x="-20" y="-24" width="36" height="34" class="de-area"/>${S.fuoco(0, 0, 1)}</g>`;
    h += `<g class="mp-chi de-chi" transform="translate(${r1(Math.max(20, pc.x))} ${r1(pc.y)}) scale(${r1(pc.k * .78 * 100) / 100})">${o.figura || ''}</g>`;
    const nome = c ? T('Il deserto') + ': ' + c.n : T('Il deserto');
    return `<svg class="de-svg de-${H(o.ora || 'notte')}${o.quieta ? ' de-quieta' : ''}" viewBox="0 0 ${W} ${HH}" role="${o.piccolo ? 'img' : 'group'}" aria-label="${H(nome)}">${h}</svg>`;
  }
  const NOMI = ['Da iniziare', 'Fragile', 'In costruzione', 'Solido'];

  /* ---------- nel browser: i dati veri e quello che si legge accanto al disegno ---------- */
  const KP = 'memoria.desertoPista', G = () => root.GIOCO, PI = () => root.PIANO;
  const LS = { get: k => { try { return root.localStorage.getItem(k) || ''; } catch (e) { return ''; } }, set: (k, v) => { try { root.localStorage.setItem(k, v); } catch (e) { /* resta la prima */ } } };
  const concorsi = () => (PI() && PI().lavori ? PI().lavori.tutti('concorso') : []).map(v => leggi(v));
  // una porta appena chiusa resta davanti per due settimane: il gioco non passa subito a un altro concorso
  const ordina = (L, oggi) => L.slice().sort((a, b) => { const k = c => { const p = prossima(c, oggi); return (c.fermo ? 'z' : c.porta === 'chiusa' && (!c.portaD || giorni(c.portaD, oggi) <= 14) ? ' ' : c.porta ? 'y' : 'a') + (p ? p.d : '9'); }; return k(a).localeCompare(k(b)) || a.n.localeCompare(b.n); });
  // da quanti giorni un argomento non si prova (null se non si sa)
  const ferma = uid => { try { return root.PADRONANZA.dati(PI().st, uid, G().oggi()).giorni; } catch (e) { return null; } };
  function dati() {
    const oggi = G().oggi(), L = ordina(concorsi(), oggi), scelto = LS.get(KP), c = L.find(x => x.id === scelto) || L[0] || null;
    if (!c) return { oggi, L, c: null, oasi: [], altre: [], dubbi: [] };
    const s0 = G().stato(), com = comuni(L, c.id), liv = root.GIOCO_MAPPA ? root.GIOCO_MAPPA.livelli(c.id, false).filter(a => !/^Argomenti da definire/.test(a.n || '')) : [];
    // la luce più alta si salva, come in montagna: sale e non scende
    const s1 = root.GIOCO_STATO.luci(s0, liv.map(a => ({ uid: a.uid, liv: ['inizio', 'fragile', 'costruzione', 'solido'][a.liv] })));
    if (JSON.stringify(s1.luce) !== JSON.stringify(s0.luce)) G().cambia(() => s1);
    const perNorma = {}; for (const n of c.norme) if (NO.stato(n, oggi) === 'daricontrollare') for (const l of n.link) if (l.t === 'arg' && !perNorma[l.id]) perNorma[l.id] = n;
    const oasi = liv.map(a => ({ uid: a.uid, n: a.n, liv: a.liv, coperta: vento(a.liv, s1.luce[a.uid], ferma(a.uid)), altri: com[a.uid] || [], norma: perNorma[a.uid] || null }));
    const q = oasi.find(a => a.liv < 3); if (q) q.qui = true;
    const DD = root.GIOCO_DUBBIARIO, DB = root.GIOCO_DUBBI;
    const inGiro = DD && DB ? DB.perMappa(DD.tutti().filter(d => d.ex === c.id && !DD.nonOra.has(d.key)), c.id).map(d => Object.assign({}, d, { nome: DB.NOMI[d.specie], svg: DB.SVG[d.specie] })) : [];
    return { oggi, L, c, oasi, oltre: oasi.length > 0 && !q, dubbi: inGiro, norme: c.norme.filter(n => NO.stato(n, oggi) === 'daricontrollare'),
      altre: L.filter(x => x.id !== c.id && !x.fermo).slice(0, 4).map((x, j) => ({ id: x.id, n: x.n, j, bagliore: vicinanza(x, oggi) != null || !x.porta })) };
  }
  const nomeDi = (Q, id) => (Q.L.find(x => x.id === id) || {}).n || id;
  const href = (id, s) => root.LAVORI.href(id, s);
  const oasiScheda = (Q, a) => `<h3>${H(a.n)}</h3><p>${H(T(NOMI[a.liv]))}</p><p class="small mut">${H(T('Vale per'))}: ${[Q.c.id, ...a.altri].map(id => H(nomeDi(Q, id))).join(', ')}</p><p><a class="btn sm pri" href="${H(href(Q.c.id, 'argomenti'))}">${H(T('Ripassa'))}</a></p>`;
  // la riga sotto una porta chiusa: per quali altri concorsi valgono già queste oasi, se ce ne sono. Nessun invito
  function valgono(Q) { const S1 = new Set(Q.oasi.flatMap(a => a.altri)); return S1.size ? `<p>${H(T('Queste oasi valgono già per #.').replace('#', [...S1].map(id => nomeDi(Q, id)).join(', ')))}</p>` : ''; }
  function scheda(Q, k) {
    const c = Q.c;
    if (!c) return `<p>${H(T('Qui nasce una pista per ogni concorso.'))}</p><p><a class="btn sm pri" href="#concorsi">${H(T('Nuovo concorso'))}</a></p>`;
    const [tipo, ...resto] = String(k || '').split(':'), id = resto.join(':');
    if (tipo === 'oasi') { const a = Q.oasi.find(x => x.uid === id); if (a) return oasiScheda(Q, a); }
    if (tipo === 'tappa') { const t = tappe(c, Q.oggi).find(x => x.k === id); if (t) return `<h3>${H(T(t.nome))}</h3><p>${t.d ? H(itD(t.d)) : H(T('Senza data'))}</p><p><a class="btn sm" href="${H(href(c.id, t.k === 'esito' ? 'esiti' : t.k === 'domanda' ? 'domanda' : 'bando'))}">${H(T('Apri'))}</a></p>`; }
    if (tipo === 'norma') { const n = c.norme.find(x => x.id === id); if (n) return `<h3>${H(n.estremi)}</h3><p>${H(T('Norma da ricontrollare'))}</p><p><a class="btn sm pri" href="${H(href(c.id, 'norme'))}">${H(T('Apri la norma'))}</a></p>`; }
    if (tipo === 'dubbio') { const d = Q.dubbi.find(x => x.key === id), DB = root.GIOCO_DUBBI; if (d) return `<h3>${H(T(d.nome))}</h3><p>${H(DB.virgolette(T(DB.battuta(d, Q.oggi, dubbi.battute))))}</p><div class="row"><a class="btn sm pri" href="${d.rif.err ? '#deboli' : '#flash'}">${H(T('Ripassa'))}</a><button type="button" class="btn sm" data-gdora="${H(d.key)}">${H(T('Non ora'))}</button></div>`; }
    if (c.porta === 'chiusa') return `<h3>${H(c.n)}</h3>${valgono(Q)}`;
    const p = prossima(c, Q.oggi);
    return `<h3>${H(c.n)}</h3>${p ? `<p>${H(T(C.PROVE[p.k]))}<br><span class="small mut">${H(itD(p.d))}</span></p>` : ''}${Q.oasi.length ? '' : `<p class="small">${H(T('Le oasi nascono dagli argomenti del concorso.'))}</p>`}<p><a class="btn sm" href="${H(href(c.id))}">${H(T('Apri il concorso'))}</a></p>`;
  }
  // le stesse cose in parole, per chi non vede il disegno e per chi preferisce leggere
  function elenco(Q) {
    const c = Q.c; if (!c) return '';
    const voce = (k, t, s) => `<li><button type="button" class="lnk" data-mwsel="${H(k)}">${H(t)}</button> <span class="small mut">${H(s)}</span></li>`;
    return `<h4>${H(T('Le tappe'))}</h4><ol>${tappe(c, Q.oggi).map(t => voce('tappa:' + t.k, T(t.nome), (t.d ? itD(t.d) : T('Senza data')) + (t.stato === 'fatta' ? ' · ' + T('passata') : ''))).join('')}</ol>`
      + (Q.oasi.length ? `<h4>${H(T('Le oasi'))}</h4><ul>${Q.oasi.map(a => voce('oasi:' + a.uid, a.n, T(NOMI[a.liv]) + (a.altri.length ? ' · ' + T('in comune con') + ' ' + a.altri.map(id => nomeDi(Q, id)).join(', ') : ''))).join('')}</ul>` : '')
      + (Q.norme.length ? `<h4>${H(T('Norme da ricontrollare'))}</h4><ul>${Q.norme.map(n => voce('norma:' + n.id, n.estremi, n.controllo ? itD(n.controllo) : '')).join('')}</ul>` : '');
  }
  // «Semplice»: una linea con le stesse tappe, e quante oasi per livello in parole
  function linea(Q, piccolo) {
    const c = Q.c; if (!c) return '';
    const TT = tappe(c, Q.oggi), per = [3, 2, 1, 0].map(l => [l, Q.oasi.filter(a => a.liv === l)]).filter(x => x[1].length);
    return `<ol class="de-linea">${TT.map(t => `<li class="${t.stato}"><button type="button" data-mwsel="tappa:${H(t.k)}"><i aria-hidden="true"></i><b>${H(T(t.nome))}</b><span class="small mut">${t.d ? H(itD(t.d)) : H(T('Senza data'))}</span></button></li>`).join('')}</ol>${piccolo ? '' : per.map(([l, A]) => `<p class="small"><b>${H(T(NOMI[l]))}:</b> ${A.map(a => H(a.n)).join(', ')}</p>`).join('')}`;
  }
  /* ---------- le scene: una volta per concorso, la partenza una volta sola. Le regole comuni stanno in web/gioco/scene.js ---------- */
  const TESTI = {
    inizio: [['Cammini di notte. Intorno non si vede nessuno.', 'Eppure la sabbia è piena di impronte.']],
    oasi: [['Acqua. Poca, fredda, vera.', 'Qualcuno ha lasciato il secchio pieno.']],
    comune: [['Due piste si toccano.', 'Bevi una volta, e basta per tutte e due.']],
    dune: [['Stanotte le dune si sono spostate.', 'Le stelle no.']],
    vigilia: [['Si vede la città. Ha una porta sola.', 'Nel buio, altri fuochi. Erano lì da sempre.']],
    aperta: [['La porta è più bassa di come la immaginavi.', 'Entri piegando appena la testa.']],
    socchiusa: [['La porta è socchiusa. C\'è luce, dentro.', 'Ti siedi lì accanto. La sabbia è ancora calda.']],
    chiusa: [['La porta resta chiusa. Ti volti.', 'Le oasi che hai trovato sono ancora lì, accese.']]
  };
  const TITOLI = { inizio: 'Le impronte', oasi: 'Il secchio', comune: 'Due piste', dune: 'Le dune', vigilia: 'I fuochi', aperta: 'La porta', socchiusa: 'La luce sotto la porta', chiusa: 'Ancora accese' };
  const ORDINE = ['chiusa', 'aperta', 'socchiusa', 'vigilia', 'dune', 'oasi', 'comune', 'inizio'];
  const ESITI = ['aperta', 'socchiusa', 'chiusa'], K = (n, id) => 'deserto:' + n + (id ? ':' + id : '');
  const piu = (d, n) => { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
  /* F: { oggi, L: [concorso letto + solida: c'è un'oasi solida, comune: c'è un argomento in comune] }
     → [{ n, chiave, d, fino }]. Gli esiti aspettano due settimane, le dune tre giorni, la vigilia vale solo quel giorno */
  function tutte(F) {
    const o = F.oggi, R = [{ n: 'inizio', chiave: K('inizio'), d: o, fino: o }], M = (n, c, d, g) => R.push({ n, chiave: K(n, c.id), d, fino: piu(d, g) });
    for (const c of F.L) {
      if (c.porta) M(c.porta, c, c.portaD || o, 13);
      if (c.solida) M('oasi', c, o, 0);
      if (c.comune) M('comune', c, o, 0);
      const mossa = c.cambi.concat(c.norme.flatMap(n => (n.tentativi || []).filter(t => t.esito === 'cambiata').map(t => t.d))).filter(d => d <= o).sort().pop();
      if (mossa) M('dune', c, mossa, 2);
      if (!c.porta && !c.fermo) { const p = prossima(c, o); if (p && giorni(o, p.d) === 1) M('vigilia', c, o, 0); }
    }
    return R;
  }
  // la prima volta nel deserto quello che è già successo non si racconta: solo la partenza, e ciò che accade proprio oggi
  const nuovo = V => !Object.keys(V || {}).some(k => k.startsWith('deserto:'));
  const fresca = (c, F) => c.n === 'inizio' || c.n === 'vigilia' || ESITI.includes(c.n) && c.d === F.oggi && F.L.some(x => x.portaD === c.d && c.chiave === K(c.n, x.id));
  const candidate = (F, V) => tutte(F).filter(c => !nuovo(V) || fresca(c, F));
  // un esito corretto o tolto porta via la sua pagina: era un errore (se il concorso è stato eliminato la pagina resta)
  const sbagliate = (V, F) => Object.keys(V || {}).filter(k => { const [m, n, id] = k.split(':'), c = m === 'deserto' && ESITI.includes(n) && F.L.find(x => x.id === id); return !!c && !c.porte.includes(n); });
  const scene = { TESTI, TITOLI, ORDINE, RIPETONO: new Set(), ASPETTANO: new Set(['inizio', ...ESITI]), QUIETE: new Set(['chiusa']), INIZIO: '', NOTTE: new Set(Object.keys(TESTI)), candidate,
    fatti: () => { const oggi = G().oggi(), L = concorsi(); return { oggi, L: L.map(c => Object.assign(c, { solida: root.GIOCO_MAPPA.livelli(c.id, false).some(a => a.liv === 3), comune: Object.keys(comuni(L, c.id)).length > 0 })) }; },
    segna: { serve: (s, F) => nuovo(s.scene) || sbagliate(s.scene, F).length > 0,
      fai(x, F, d) { if (nuovo(x.scene)) for (const c of tutte(F)) if (!fresca(c, F)) x.scene[c.chiave] = { n: c.n, d, v: 0, s: 'saltata', c: true, m: 'deserto' }; for (const k of sbagliate(x.scene, F)) delete x.scene[k]; } },
    pezzi };
  // le immagini: gli stessi disegni del paesaggio, in piccolo
  function pezzi(A) {
    const { chi } = A, g = (x, y, k, t) => `<g transform="translate(${x} ${y}) scale(${k})">${t}</g>`;
    const cielo = '<defs><radialGradient id="dsg"><stop offset="0" class="de-chiaro-a"/><stop offset="1" class="de-chiaro-b"/></radialGradient></defs>' + S.stelle(160, 52, 320), terra = (y, n) => S.dune(160, y - 9, 90, n || 1, S.caso(11 + y)) + S.dune(160, y, 90, 3, S.caso(5 + y));
    const orme = (P, v, k) => S.impronte(S.curva(P, 10), () => v || .85, k || .62, 6);
    const bagliore = (x, y, r) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .5}" fill="url(#dsg)"/>`;
    return {
      inizio: () => cielo + terra(60) + orme([[-4, 88], [50, 80], [78, 72], [70, 66], [96, 62]]) + orme([[20, 92], [70, 86], [120, 74], [150, 64]], .45) + orme([[164, 88], [110, 82], [88, 70]], .35) + chi(48, 58, .5),
      oasi: () => cielo + terra(56) + g(104, 74, 1.05, S.oasi(1)) + chi(64, 58, .55),
      comune: () => cielo + terra(54) + orme([[-4, 62], [40, 66], [88, 74], [130, 84], [166, 88]]) + orme([[166, 60], [130, 66], [88, 74], [40, 84], [-4, 88]], .6) + g(88, 72, .85, S.oasi(3)) + chi(40, 56, .46),
      dune: () => cielo + terra(62) + g(112, 70, 1.5, S.duna) + chi(54, 58, .5),
      vigilia: () => cielo + bagliore(112, 52, 60) + terra(58) + g(112, 62, .36, S.citta('')) + S.fuoco(20, 66, .5) + S.fuoco(42, 62, .34) + S.fuoco(150, 74, .5) + S.fuoco(74, 64, .3) + chi(56, 64, .44),
      aperta: () => cielo + bagliore(100, 52, 74) + terra(62) + g(100, 72, .62, S.citta('aperta')) + orme([[30, 92], [64, 84], [100, 74]]) + chi(74, 68, .4),
      socchiusa: () => cielo + bagliore(100, 52, 70) + terra(62) + g(100, 72, .62, S.citta('socchiusa')) + chi(78, 70, .4),
      chiusa: () => cielo + terra(54) + g(34, 64, .6, S.oasi(3)) + g(84, 70, .7, S.oasi(3)) + g(134, 64, .58, S.oasi(2)) + orme([[166, 78], [110, 84], [60, 82], [20, 90]], .6)
    };
  }

  /* ---------- la carovana, al posto del ponte (stesso componente, web/gioco/ponte.js): ogni risposta è un passo, sempre.
     Non saputa: un'impronta leggera; saputa un altro giorno: netta e ripassata ---------- */
  function carovana(P) {
    const { A, vis, tr, ora, figura } = P, W = 400, h = 92, n = vis.length, passo = Math.min(13, 300 / Math.max(1, n)), y = x => 70 - 9 * Math.sin((x - 20) / 360 * Math.PI) + 2 * Math.sin(x / 31);
    const orma = (a, i) => { const x = 26 + i * passo, q = y(x) + (i % 2 ? 3.6 : -3.6), rx = Math.min(5.4, Math.max(2.6, passo * .42)), ang = Math.round((y(x + 3) - y(x - 3)) / 6 * 57);
      return `<g transform="translate(${r1(x)} ${r1(q)}) rotate(${ang})" class="de-passo ${a.tipo}"><ellipse rx="${r1(rx)}" ry="${r1(rx * .5)}"/>${a.tipo === 'riparata' ? `<ellipse rx="${r1(rx + 2)}" ry="${r1(rx * .5 + 2)}" class="giro"/>` : ''}</g>`; };
    const fx = 26 + n * passo, loro = ['aaa', 'bb', 'c'];
    return `<svg viewBox="0 0 ${W} ${h}" width="100%" height="${h}" role="img" aria-label="${H(T('Passi di oggi: #').replace('#', A.length) + (tr ? ' · ' + T('impronte leggere, da rifare un altro giorno: #').replace('#', tr) : ''))}" class="gi-ponte-svg de-vesti de-${H(ora)}">
      <defs><linearGradient id="dcc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="de-cielo-a"/><stop offset=".7" class="de-cielo-b"/><stop offset="1" class="de-cielo-c"/></linearGradient><clipPath id="dcv"><rect width="${W}" height="${h}" rx="10"/></clipPath></defs><g clip-path="url(#dcv)"><rect width="${W}" height="62" fill="url(#dcc)"/>${S.stelle(W, 44, 700)}
      <g aria-hidden="true">${S.dune(W, 50, h, 0, S.caso(3))}${loro.map((_, i) => S.fuoco(286 + i * 42, 51 - i, .34)).join('')}${S.dune(W, 64, h, 2, S.caso(9))}</g>
      <path d="M0 ${r1(y(0))} ${Array.from({ length: 20 }, (_, i) => `L${(i + 1) * 20} ${r1(y((i + 1) * 20))}`).join(' ')}" class="de-pista-b"/>${vis.map(orma).join('')}
      <g transform="translate(${r1(Math.min(W - 26, fx + 14))} ${r1(y(fx) - 19)}) scale(.78)" class="gi-pers de-chi">${figura}</g></g></svg>`;
  }
  const passaggio = { nome: 'La carovana', mostra: 'Mostra la carovana', nascondi: 'Nascondi la carovana', fine: 'Per oggi basta, il campo ti aspetta', disegna: carovana };

  /* ---------- i miraggi: gli stessi quattro Dubbi, con le stesse regole e gli stessi amici; due battute in più per specie ---------- */
  const dubbi = { classe: 'de-trema', battute: {
    nebbiolo: ['Da lontano sembravo un lago.', 'Tremo io, non la strada.'],
    gemello: ['«Io sono l\'oasi.» «E io il miraggio.»', '«A destra della duna.» «Quale destra?»'],
    sbadato: ['Correvo sulla sabbia. Pessima idea.', 'Ho bevuto dalla parte del tappo.'],
    girotondo: ['Ho seguito le impronte. Erano le mie.', 'Questa duna l\'ho già vista. O no?']
  } };

  // per gli oggetti (web/gioco/stato.js): acqua, c'è stata un'oasi solida; soglia, il giorno della prima porta, aperta o chiusa
  const fatti = () => { const F = scene.fatti(), P = F.L.flatMap(c => c.porte.length ? [c.portaD || F.oggi] : []).filter(d => d <= F.oggi).sort(); return { acqua: F.L.some(c => c.solida), soglia: P[0] || '' }; };

  /* ---------- le lettere (web/gioco/lettere.js): un foglio all'inizio, uno nella settimana prima di ogni prova confermata, uno dopo una
     porta chiusa (dal giorno dopo, per due settimane). rif: concorso e, se serve, prova o giorno ---------- */
  function momentiL(L, oggi) {
    const R = [], viva = L.filter(c => !c.porta && !c.fermo), c0 = ordina(viva, oggi)[0];
    if (c0) R.push({ k: 'deserto:inizio', rif: c0.id, una: true });
    for (const c of viva) { const p = prossima(c, oggi), g = p ? giorni(oggi, p.d) : 99; if (g >= 1 && g <= 7) R.push({ k: 'deserto:prima', rif: c.id + ':' + p.k }); }
    for (const c of L) if (c.porta === 'chiusa' && c.portaD) { const g = giorni(c.portaD, oggi); if (g >= 1 && g <= 14) R.push({ k: 'deserto:chiusa', rif: c.id + ':' + c.portaD }); }
    return R;
  }
  const lettere = { momenti: ctx => momentiL(concorsi(), ctx.oggi), date: () => { const o = {}; for (const c of concorsi()) { const p = prossima(c, G().oggi()); if (p) o[c.id] = p.d; } return o; } };

  /* ---------- il campo (web/gioco/campoui.js) e la tenda del Rifugio (web/rifugio.js): cambiano solo i disegni ---------- */
  const campo = { classe: () => 'de-vesti de-' + momento().ora,
    sfondo: K => `<defs><linearGradient id="dcp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="de-cielo-a"/><stop offset=".65" class="de-cielo-b"/><stop offset="1" class="de-cielo-c"/></linearGradient><radialGradient id="dcf"><stop offset="0" class="de-chiaro-a"/><stop offset="1" class="de-chiaro-b"/></radialGradient></defs><rect width="${K.W}" height="120" fill="url(#dcp)"/>${S.stelle(K.W, 84, 900)}<circle cx="316" cy="28" r="11" class="de-luna"/><g aria-hidden="true">${S.dune(K.W, 94, K.HH, 0, S.caso(21))}${S.fuoco(300, 97, .36)}${S.fuoco(146, 95, .3)}${S.dune(K.W, 110, K.HH, 3, S.caso(8))}<ellipse cx="${K.FALO.x}" cy="${K.FALO.y + 4}" rx="104" ry="30" fill="url(#dcf)"/><g transform="translate(${K.TENDA.x} ${K.TENDA.y + 16}) scale(1.9)">${S.tenda}</g></g>` };
  const rifugio = { icona: `<svg viewBox="-28 -23 56 33" width="56" height="34" aria-hidden="true">${S.tenda}</svg>` };

  const misura = (largo, piccolo) => piccolo ? (largo ? HOME_L : HOME_S) : largo ? LARGO : STRETTO;
  const paesaggio = { dati, disegna, linea, scheda, elenco, tratti: (Q, largo, piccolo) => Math.max(1, Math.ceil(Q.oasi.length / perTratto(misura(largo, piccolo)))),
    dove: (Q, largo, piccolo) => { const n = perTratto(misura(largo, piccolo)), i = Q.oasi.findIndex(a => a.qui); return i < 0 ? Math.max(0, Math.ceil(Q.oasi.length / n) - 1) : Math.floor(i / n); },
    piste: Q => Q.L.map(x => ({ k: x.id, n: x.n, on: !!Q.c && x.id === Q.c.id })), scegli: k => LS.set(KP, k), nomeElenco: 'Le tappe e le oasi in elenco' };

  return { id: 'deserto', modo: 'concorsi', momento, paesaggio, scene, passaggio, dubbi, fatti, lettere, campo, rifugio, momentiL, tutte, leggi, prossima, vicinanza, tappe, comuni, vento, VENTO, disegna, LARGO, STRETTO, perTratto, NOMI };
});
