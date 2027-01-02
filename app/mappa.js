/* Mappa del percorso: dati e posizioni, senza disegno (paesaggio, personaggio e simboli in web/mappa/, il resto in web/mappaui.js).
   Solo quello che c'è nel profilo e nel piano: esami superati (in ordine di data), esami in parte (moduli), esami da fare,
   tirocini e attività, la tesi, la laurea in cima. Niente punti, livelli o classifiche: è una mappa, non un gioco.
   Tappe (PLAN-6, punto 1):
     bandiera   esame superato (dorata con la lode)
     moduli     esame con una parte dei moduli superata
     prossimo   il prossimo esame
     cartello   esame con l'appello fissato: porta i giorni che mancano
     nuvola     esame con un periodo indicativo (nessuna data certa)
     paletto    esame senza data
     tenda      la tesi
     rifugio    tirocinio o attività con CFU
     tentativo  un tentativo non superato: solo se lo chiedi («Mostra i tentativi non superati», spento di partenza)
     universita la laurea, in cima
   Zone del paesaggio secondo i CFU del corso (120, 180, 300, 360): prato, bosco, canyon, neve. La zona di una tappa viene
   dai CFU messi insieme fino a lì (anche quelli da fare), non dalla sua posizione nell'elenco; montagna() dà anche i confini
   delle fasce (confini) perché il paesaggio cambi zona proprio fra le tappe giuste.
   Posizioni: un sentiero a tornanti; le tappe salgono secondo i CFU e non si sovrappongono nemmeno con 40 esami
   (la montagna diventa più alta); la linea che sale con i CFU usa una colonna per tappa e diventa più larga (si scorre). */
(function (root, factory) {
  const M = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = M;
  else root.MAPPA = M;
})(typeof window !== 'undefined' ? window : globalThis, function (root) {
  const num = v => { const n = parseFloat(String(v == null ? '' : v).replace(',', '.')); return isFinite(n) && n > 0 ? n : 0; };
  const lode = v => /^30\s*(l|e\s*l(ode)?|con\s*lode|cum\s*laude)$/i.test(String(v || '').trim().replace(/\s*\/\s*30\b/, ''));
  const SM = () => root.STATOMOD || (typeof require === 'function' ? (() => { try { return require('./statomoduli'); } catch (e) { return null; } })() : null);

  /* p: { superati:[{k,n,cfu,voto,d,idoneita}], esami:{k:{n,cfu,moduli,exam}}, ordine:[k], attivita:[{id,n,cfu,completato}], cfuTotali }
     → [{ id, tipo, n, cfu, voto?, d?, nota, fatto }] dal basso verso l'alto */
  const DATA = /^\d{4}-\d{2}-\d{2}$/;
  const giorniTra = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5);
  // zone del paesaggio secondo i CFU del corso: dal basso verso l'alto
  function zone(cfuTot) {
    const c = num(cfuTot) || 180;
    if (c <= 120) return ['prato', 'neve'];
    if (c <= 180) return ['prato', 'bosco', 'neve'];
    return ['prato', 'bosco', 'canyon', 'neve'];
  }
  // la zona di una tappa: dalla sua posizione nella salita (0 = in basso, 1 = in cima)
  const zonaDi = (f, Z) => Z[Math.min(Z.length - 1, Math.max(0, Math.floor(f * Z.length)))];
  /* opz: { oggi: 'AAAA-MM-GG', tentativi: true per mostrarli } */
  const FINALE = /prova\s+finale|elaborato\s+finale|final\s+(exam|thesis|dissertation)|abschlussarbeit|trabajo\s+fin|travail\s+de\s+fin|trabalho\s+final/i;
  function tappe(p, opz) {
    p = p || {}; opz = opz || {};
    const oggi = DATA.test(opz.oggi || '') ? opz.oggi : '';
    const out = [];
    const sup = (p.superati || []).filter(f => f && f.n).slice().sort((a, b) => String(a.d || '9').localeCompare(String(b.d || '9')));
    for (const f of sup) out.push({ id: 'e:' + f.k, k: f.k, tipo: 'bandiera', n: f.n, cfu: num(f.cfu), voto: f.idoneita ? 'Idoneità' : String(f.voto || ''), d: f.d || '', lode: lode(f.voto), fatto: true });
    // tentativi non superati: solo se chiesti, al loro posto nel tempo fra gli esami superati
    if (opz.tentativi) {
      const nomi = {}; for (const f of p.superati || []) if (f && f.k) nomi[f.k] = f.n; for (const [k, e] of Object.entries(p.esami || {})) if (e) nomi[k] = e.n;
      const X = (p.tentativi || []).filter(t => t && t.esito === 'non_superato' && nomi[t.id]).map(t => ({ id: 'x:' + t.id + ':' + (t.d || ''), k: t.id, tipo: 'tentativo', n: nomi[t.id], cfu: 0, d: t.d || '', fatto: false, passato: true, nota: 'Non superato' }));
      for (const x of X) { const i = out.findIndex(o => o.d && x.d && o.d > x.d); if (i < 0) out.push(x); else out.splice(i, 0, x); }
    }
    const att = (p.attivita || []).filter(a => a && a.n);
    // la tesi e la prova finale hanno la tenda, il tirocinio e le altre attività la casa (PLAN-12, punto 9)
    const tipoAtt = a => a.tesi || FINALE.test(a.n || '') ? 'tenda' : 'rifugio';
    for (const a of att.filter(a => a.completato)) out.push({ id: 't:' + (a.id || a.n), tipo: tipoAtt(a), n: a.n, cfu: num(a.cfu), fatto: true, nota: a.tesi ? 'Tesi pronta' : 'Completato', tesi: !!a.tesi, att: a.id, finale: FINALE.test(a.n || '') });
    const giaSup = new Set(sup.map(f => f.k));
    const ord = (p.ordine && p.ordine.length ? p.ordine : Object.keys(p.esami || {})).filter(k => p.esami && p.esami[k] && !giaSup.has(k));
    const S = SM();
    const parte = [], dafare = [];
    for (const k of ord) {
      const e = p.esami[k], st = S && e.moduli && e.moduli.length ? S.statoEsame(e) : null;
      if (st && st.stato === 'sup') { out.push({ id: 'e:' + k, k, tipo: 'bandiera', n: e.n, cfu: num(e.cfu), voto: '', d: '', lode: false, fatto: true }); continue; }
      if (st && st.stato === 'no') continue;
      // data: l'appello fissato (exam); altrimenti il periodo indicativo (AAAA-MM)
      const d = DATA.test(e.exam || '') ? e.exam : '', per = !d && /^\d{4}-\d{2}$/.test(e.periodo || '') ? e.periodo : '';
      const x = { id: 'e:' + k, k, n: e.n, cfu: num(e.cfu), d, periodo: per, fatto: false };
      if (d && oggi) x.giorni = giorniTra(oggi, d);
      if (st && st.stato === 'parte') parte.push(Object.assign(x, { tipo: 'moduli', nota: st.fatti + ' di ' + st.tutti + ' moduli', fatti: st.fatti, tutti: st.tutti }));
      else dafare.push(x);
    }
    out.push(...parte);
    // il prossimo esame: quello con la data più vicina (da oggi in poi), altrimenti il primo dell'ordine
    const conData = dafare.filter(x => x.d && (!oggi || x.d >= oggi)).sort((a, b) => a.d.localeCompare(b.d));
    const prossimo = conData[0] || dafare[0];
    for (const x of dafare) x.tipo = x === prossimo ? 'prossimo' : x.d ? 'cartello' : x.periodo ? 'nuvola' : 'paletto';
    if (prossimo) out.push(prossimo);
    out.push(...dafare.filter(x => x !== prossimo));
    for (const a of att.filter(a => !a.completato)) out.push({ id: 't:' + (a.id || a.n), tipo: tipoAtt(a), n: a.n, cfu: num(a.cfu), fatto: false, nota: a.tesi ? 'Tesi in corso' : 'In corso', tesi: !!a.tesi, att: a.id, finale: FINALE.test(a.n || '') });
    if (out.length) {
      const fatti = out.filter(t => t.fatto).reduce((s, t) => s + t.cfu, 0), tot = num(p.cfuTotali);
      const finito = out.every(t => t.fatto || t.tipo === 'tentativo') && (!tot || fatti >= tot);
      out.push({ id: 'laurea', tipo: 'universita', n: 'Laurea', cfu: 0, fatto: finito, nota: tot ? Math.min(fatti, tot) + ' di ' + tot + ' CFU' : '' });
    }
    // la prova finale fra gli esami: stessa tappa, con la tenda
    for (const t of out) if (t.k && FINALE.test(t.n || '')) t.finale = true;
    // due tappe con lo stesso nome: si distinguono con l'anno (della data, dell'appello o del periodo)
    const conta = {}; for (const t of out) if (t.n && t.tipo !== 'tentativo' && t.tipo !== 'universita') { const n = String(t.n).trim().toLowerCase(); conta[n] = (conta[n] || 0) + 1; }
    for (const t of out) { const n = String(t.n || '').trim().toLowerCase(), a = String(t.d || t.periodo || '').slice(0, 4); if (conta[n] > 1 && /^\d{4}$/.test(a)) t.anno = a; }
    // CFU messi insieme fino a ogni tappa (per la linea che sale)
    let s = 0; for (const t of out) { if (t.fatto) s += t.cfu; t.cum = s; }
    // zona: dai CFU messi insieme fino a metà della tappa, contando anche quelli da fare (PLAN-7, punto 3), sui CFU del corso
    // (o sul totale delle tappe, se è più grande). Così 10 esami da 3 CFU restano nel prato anche se sono la metà delle tappe.
    const Z = zone(p.cfuTotali), tutto = Math.max(num(p.cfuTotali), out.reduce((a, t) => a + (t.tipo === 'tentativo' ? 0 : t.cfu), 0), 1);
    let pass = 0;
    for (const t of out) {
      if (t.tipo === 'universita') { t.zona = Z[Z.length - 1]; continue; }
      const c = t.tipo === 'tentativo' ? 0 : t.cfu;
      t.zona = zonaDi(Math.min(0.999, (pass + c / 2) / tutto), Z); pass += c;
    }
    return out;
  }
  // dove sta il personaggio: sull'ultima tappa fatta (in cima se la laurea è raggiunta), altrimenti all'inizio
  function qui(T) { let i = -1; T.forEach((t, j) => { if (t.fatto) i = j; }); return i; }

  // montagna (PLAN-8, punto 1): un sentiero a tornanti che sale. Le tappe stanno sui tratti diritti, in altezza secondo i CFU
  // messi insieme (anche da fare), mai più vicine di DIST; la laurea da sola in cima, con il sentiero che arriva da sotto.
  // Restituisce anche il sentiero (sent: punti), i tratti (gambe, per terrazze e rocce) e i fianchi della montagna.
  const W = 720, PIANO = 120, SALE = 14, DIST = 78, MARG = 70, CIMA = 150, BASSO = 64;
  function percorso(K, H) {
    const yB = H - BASSO, gambe = [], pts = [];
    const mezza = f => (W / 2 - MARG) * (1 - 0.42 * f);
    for (let j = 0; j < K; j++) {
      const y0 = yB - j * PIANO, hw = mezza(j / Math.max(1, K)), dx = j % 2 ? -1 : 1;
      gambe.push({ x0: W / 2 - dx * hw, y0, x1: W / 2 + dx * hw, y1: y0 - SALE, dx });
    }
    const metti = (x, y, uso, g) => pts.push({ x, y, uso, g });
    const bez = (a, b, c, d, n, g) => { for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t; metti(u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1], false, g); } };
    gambe.forEach((g, j) => {
      const L = Math.abs(g.x1 - g.x0), n = Math.max(2, Math.round(L / 6));
      for (let i = j ? 1 : 0; i <= n; i++) { const t = i / n, x = g.x0 + (g.x1 - g.x0) * t; metti(x, g.y0 + (g.y1 - g.y0) * t, x >= Math.min(g.x0, g.x1) + 22 && x <= Math.max(g.x0, g.x1) - 22, j); }
      const nx = gambe[j + 1];
      if (nx) bez([g.x1, g.y1], [g.x1 + g.dx * 46, g.y1 - 4], [nx.x0 + g.dx * 46, nx.y0 + 4], [nx.x0, nx.y0], 14, j);
      else bez([g.x1, g.y1], [g.x1 + g.dx * 40, g.y1 - 30], [W / 2 + g.dx * 30, CIMA - 10], [W / 2, CIMA - 50], 16, j);
    });
    let s = 0, u = 0;
    pts.forEach((p, i) => { if (i) { const d = Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y); s += d; if (p.uso && pts[i - 1].uso) u += d; } p.s = s; p.u = u; });
    return { gambe, pts, U: u, mezza, yB };
  }
  // il punto del sentiero a una certa distanza «utile» (solo tratti diritti)
  function a(pp, u) {
    const P = pp.pts; let i = P.findIndex((p, k) => k && p.uso && P[k - 1].uso && p.u >= u);
    if (i < 0) i = P.length - 1;
    const p = P[i], q = P[Math.max(0, i - 1)], f = p.u > q.u ? (u - q.u) / (p.u - q.u) : 0;
    return { x: q.x + (p.x - q.x) * f, y: q.y + (p.y - q.y) * f, i };
  }
  function montagna(T) {
    const corpo = T.filter(t => t.tipo !== 'universita'), n = corpo.length;
    // quota di ogni tappa: CFU messi insieme fino a metà della tappa, sul totale
    const peso = t => t.tipo === 'tentativo' ? 0 : (t.cfu || 0);
    const tot = corpo.reduce((s, t) => s + peso(t), 0);
    let acc = 0; const f = corpo.map(t => { const v = tot ? (acc + peso(t) / 2) / tot : 0; acc += peso(t); return v; });
    let K = Math.max(2, Math.ceil(n * DIST / 520) + 1), pp, uu;
    for (let giro = 0; giro < 40; giro++, K++) {
      const H = CIMA + (K - 1) * PIANO + SALE + BASSO + 30;
      pp = percorso(K, H); pp.H = H;
      const U = pp.U, m = Math.min(30, U / 4);
      uu = f.map(v => m + v * (U - 2 * m));
      for (let i = 1; i < n; i++) uu[i] = Math.max(uu[i], uu[i - 1] + DIST);
      for (let i = n - 1; i >= 0; i--) uu[i] = Math.min(uu[i], (i === n - 1 ? U - m : uu[i + 1] - DIST));
      if (!n || uu[0] >= 0) break;
    }
    const P = corpo.map((t, i) => { const q = a(pp, uu[i]); return { x: Math.round(q.x), y: Math.round(q.y), t, s: q.i }; });
    const uni = T.find(t => t.tipo === 'universita');
    if (uni) P.push({ x: W / 2, y: CIMA - 72, t: uni });
    // confini delle fasce del paesaggio: a metà fra l'ultima tappa di una zona e la prima della zona dopo
    const ord = ['prato', 'bosco', 'canyon', 'neve'], zi = z => ord.indexOf(z);
    const confini = {};
    for (let i = 0; i < ord.length - 1; i++) {
      const A = P.filter(p => p.t.zona && zi(p.t.zona) <= i && p.t.tipo !== 'universita'), B = P.filter(p => p.t.zona && zi(p.t.zona) > i && p.t.tipo !== 'universita');
      if (A.length && B.length) { const ya = Math.min(...A.map(p => p.y)), yb = Math.max(...B.map(p => p.y)); confini[ord[i]] = Math.round(ya - yb < 30 ? ya - PIANO / 2 : (ya + yb) / 2); }
    }
    const sent = pp.pts.map(p => [Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10]);
    const fianchi = []; for (let k = 0; k <= 12; k++) { const y = pp.yB + 40 - k * (pp.yB + 40 - 40) / 12, fr = Math.min(1, Math.max(0, (pp.yB - y) / (pp.yB - CIMA + 40))); fianchi.push([Math.round(y), Math.round(pp.mezza(fr) + 64 - 30 * fr)]); }
    return { W, H: pp.H, P, confini, sent, gambe: pp.gambe, fianchi, cima: CIMA };
  }
  // linea che sale con i CFU: una colonna per tappa (almeno 34px), altezza dai CFU messi insieme
  function linea(T, cfuTot) {
    const passo = 34, W2 = Math.max(W, 80 + T.length * passo), H = 260, top = Math.max(num(cfuTot), ...T.map(t => t.cum + (t.fatto ? 0 : t.cfu)), 1);
    let prev = 0;
    const P = T.map((t, i) => {
      const val = t.fatto ? t.cum : prev + t.cfu; prev = t.fatto ? t.cum : val;
      return { x: 50 + i * (W2 - 90) / Math.max(1, T.length - 1), y: Math.round(H - 40 - (H - 80) * Math.min(1, val / top)), t };
    });
    if (P.length === 1) P[0].x = W2 / 2;
    return { W: W2, H, P, top };
  }
  // controllo: nessuna coppia di tappe più vicina di «min» (usato nelle prove)
  function sovrapposte(P, min) { for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) if (Math.hypot(P[i].x - P[j].x, P[i].y - P[j].y) < min) return [i, j]; return null; }

  return { FINALE, tappe, qui, montagna, linea, sovrapposte, lode, zone, zonaDi };
});
