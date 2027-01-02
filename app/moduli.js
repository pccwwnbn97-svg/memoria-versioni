/* Esami divisi in moduli.
   Un esame può avere moduli con appelli e voti propri: ogni modulo si prepara per il suo appello,
   il voto dell'esame è la media dei voti dei moduli pesata sui CFU.
   Regole (scelte nel profilo, vedi README):
   - il 30 e lode di un modulo conta 30; la lode dell'esame intero la scrive la persona;
   - il voto si arrotonda all'intero più vicino (26,5 → 27), ma il voto registrato scritto a mano vale sopra il calcolo;
   - la media è sempre ponderata: il modulo con più CFU pesa di più. A un modulo senza CFU vanno i CFU dell'esame
     non ancora assegnati (divisi tra i moduli senza CFU); se non si possono ricavare, la media non si calcola e si chiedono i CFU;
   - finché l'esame non è completo, i voti dei moduli non entrano nella media di carriera;
   - il voto di un modulo può avere una scadenza («valido fino al»).
   Un esame i cui moduli non hanno né date né voti resta un esame unico, come prima.
   Usato dal server (server/setup.js) e dall'app (window.MODULI). */
(function () {
  // CFU col punto o con la virgola («7,5»), anche dove web/cfu.js non è caricato
  const nc = v => { if (typeof v === 'number') return isFinite(v) ? v : 0; const x = +String(v == null ? '' : v).trim().replace(',', '.'); return isFinite(x) ? x : 0; };
  const DATA = /^\d{4}-\d{2}-\d{2}$/;
  const votoNum = v => { const s = String(v == null ? '' : v).trim().toUpperCase(); if (s === '30L') return 30; return /^(1[89]|2\d|30)$/.test(s) ? +s : null; };
  const moduli = e => (e && Array.isArray(e.moduli) ? e.moduli : []).filter(m => m && m.n);
  // modulo superato: segnato «Superato» (anche senza voto, per esempio un'idoneità) oppure con un voto
  const fatto = m => !!(m && (m.sup === true || votoNum(m.voto) != null));
  // il modulo ha date o voto propri, o è già superato
  const proprio = m => !!(m && (fatto(m) || DATA.test(m.exam || '') || (Array.isArray(m.appelli) && m.appelli.some(d => DATA.test(d || '')))));
  // con due o più moduli l'esame si dà in giorni diversi: si prepara modulo per modulo, ognuno col suo appello
  // (l'esame intero non ha un appello suo)
  const separati = e => moduli(e).length >= 2;
  const arrotonda = x => Math.floor(x + 0.5 + 1e-9);
  // CFU di ogni modulo: i suoi, oppure la parte dei CFU dell'esame non ancora assegnata (divisa tra i moduli senza CFU)
  function cfuModuli(e) {
    const M = moduli(e), noti = M.reduce((a, m) => a + (nc(m.cfu) > 0 ? nc(m.cfu) : 0), 0), senza = M.filter(m => !(nc(m.cfu) > 0)).length;
    const resto = senza && nc(e.cfu) > noti ? (nc(e.cfu) - noti) / senza : 0;
    return M.map(m => (nc(m.cfu) > 0 ? nc(m.cfu) : resto));
  }
  // media ponderata sui CFU dei moduli che hanno un voto (il modulo con più CFU pesa di più).
  // Se a un modulo con voto mancano i CFU e non si ricavano dall'esame: media null e mancanoCfu.
  function media(e) {
    const M = moduli(e), C = cfuModuli(e), I = M.map((m, i) => i).filter(i => votoNum(M[i].voto) != null);
    if (!I.length) return null;
    const F = M.filter(fatto).length, base = { fatti: I.length, superati: F, tutti: M.length, completo: F === M.length };
    if (I.some(i => !(C[i] > 0))) return Object.assign({ media: null, voto: null, pesata: false, mancanoCfu: true }, base);
    const tot = I.reduce((a, i) => a + C[i], 0);
    const x = I.reduce((a, i) => a + votoNum(M[i].voto) * C[i], 0) / tot;
    return Object.assign({ media: x, voto: arrotonda(x), pesata: true }, base);
  }
  // esame completo: tutti i moduli hanno un voto. Restituisce il voto, la data (l'ultima tra quelle dei moduli) e i CFU
  function chiudi(e) {
    if (!separati(e)) return null;
    const r = media(e);
    if (!r || !r.completo || r.media == null) return null;
    const M = moduli(e), date = M.map(m => (DATA.test(m.d || '') ? m.d : DATA.test(m.exam || '') ? m.exam : '')).filter(Boolean).sort();
    const cfu = nc(e.cfu) > 0 ? nc(e.cfu) : M.reduce((a, m) => a + (nc(m.cfu) || 0), 0);
    return { voto: String(r.voto), media: Math.round(r.media * 100) / 100, pesata: r.pesata, d: date[date.length - 1] || '', cfu };
  }
  // voti dei moduli che scadono entro «giorni» (o già scaduti), finché l'esame non è chiuso
  function scadenze(e, oggi, giorni) {
    const lim = new Date(oggi + 'T12:00'); lim.setDate(lim.getDate() + (giorni == null ? 30 : giorni));
    const L = lim.getFullYear() + '-' + String(lim.getMonth() + 1).padStart(2, '0') + '-' + String(lim.getDate()).padStart(2, '0');
    return moduli(e).filter(m => votoNum(m.voto) != null && DATA.test(m.scade || '') && m.scade <= L).map(m => ({ n: m.n, voto: m.voto, scade: m.scade, scaduto: m.scade < oggi }));
  }
  const fmt2 = x => x.toFixed(2).replace('.', ',');
  // menu a tendina per voto e CFU: niente voti scritti male
  const VOTI = Array.from({ length: 13 }, (_, i) => String(18 + i)).concat('30L');
  const votoStd = v => { const s = String(v == null ? '' : v).trim().toUpperCase().replace(/\s*\/\s*30$/, '').replace(/\s*(E\s*LODE|CON\s*LODE|CUM\s*LAUDE|\+)$/, 'L'); return VOTI.includes(s) ? s : ''; };
  const opzioniVoto = cur => { const c = votoStd(cur); return '<option value="">—</option>' + VOTI.map(v => `<option value="${v}"${v === c ? ' selected' : ''}>${v === '30L' ? '30 e lode' : v}</option>`).join(''); };
  // menu dei CFU: a mezzi punti con web/cfu.js (0,5 - 1 - 1,5 …); senza, numeri interi
  const opzioniCfu = (cur, max) => { if (typeof window !== 'undefined' && window.CFU) return window.CFU.opzioni(cur, max); const c = +cur || 0; let h = '<option value="">—</option>'; for (let i = 1; i <= (max || 30); i++) h += `<option value="${i}"${i === c ? ' selected' : ''}>${i}</option>`; return h; };
  // Argomenti dell'esame divisi tra i moduli (indici in u, in ordine). Prima per docente o cartella nominati nella fonte
  // («Rossi 3_Microscopy» va al modulo «Tecnologie biomolecolari (Rossi)»), poi il resto in proporzione ai CFU:
  // a ogni modulo quanto gli manca per arrivare alla sua parte, nell'ordine del programma.
  const parole = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9]+/).filter(Boolean);
  const NO = new Set(['modulo', 'parte', 'corso', 'lezioni', 'lezione', 'lecture', 'training', 'esame', 'prof', 'professor', 'della', 'delle', 'degli', 'and', 'the', 'with']);
  function chiavi(m) {
    const n = String(m.n || m.nome || ''), dir = String(m.cartella || '').split(/[\\/]/).filter(Boolean).pop() || '';
    // nomi propri: tra parentesi, separati da «/», o la prima parola della cartella («Rossi - Biomolecular Technologies»)
    const tra = (n.match(/\(([^)]*)\)/g) || []).join(' ') + ' ' + (dir.split(/\s+-\s+|\s*·\s*/)[0] || '');
    const k = parole(tra).filter(w => w.length >= 4 && !NO.has(w));
    return [...new Set(k.length ? k : parole(n).filter(w => w.length >= 6 && !NO.has(w)))];
  }
  function dividi(u, M) {
    const n = (u || []).length, K = M.map(chiavi), out = M.map(() => []), libero = [];
    (u || []).forEach((t, i) => {
      const w = new Set(parole((t && t[1]) || ''));
      const hit = K.map((ks, j) => ks.some(k => w.has(k)) ? j : -1).filter(j => j >= 0);
      if (hit.length === 1) out[hit[0]].push(i); else libero.push(i);
    });
    const tot = M.reduce((a, m) => a + (nc(m.cfu) || 0), 0);
    const quota = M.map(m => Math.round(n * (tot ? (nc(m.cfu) || 0) / tot : 1 / M.length)));
    let resto = libero.slice();
    M.forEach((m, j) => { const vuole = Math.max(0, quota[j] - out[j].length); out[j].push(...resto.splice(0, vuole)); });
    if (resto.length) { const j = quota.indexOf(Math.max(...quota)); out[j].push(...resto); }   // arrotondamenti: al modulo più grande
    return out.map(l => l.sort((a, b) => a - b));
  }
  // Simulatore della media ponderata: con i voti dei moduli superati, quanto serve nei moduli da fare per avere il voto T.
  // Media pesata sui CFU, 30 e lode conta 30, arrotondata al più vicino (x,5 → su). I moduli superati senza voto non entrano.
  function simula(e, T) {
    const Mo = moduli(e), C = cfuModuli(e);
    if (Mo.length < 2) return null;
    if (Mo.some((m, i) => !fatto(m) && !(C[i] > 0)) || Mo.some((m, i) => votoNum(m.voto) != null && !(C[i] > 0))) return { mancanoCfu: true };
    const fatti = Mo.map((m, i) => i).filter(i => votoNum(Mo[i].voto) != null), resto = Mo.map((m, i) => i).filter(i => !fatto(Mo[i]));
    const sF = fatti.reduce((a, i) => a + votoNum(Mo[i].voto) * C[i], 0), cF = fatti.reduce((a, i) => a + C[i], 0), cR = resto.reduce((a, i) => a + C[i], 0);
    const r = { T, fatti, resto, cfu: C, mediaFatti: cF ? sF / cF : null, cfuFatti: cF };
    if (!resto.length) return Object.assign(r, { fine: true });
    const need = ((T - 0.5) * (cF + cR) - sF) / cR;
    r.need = need; r.minimo = Math.max(18, Math.ceil(need - 1e-9)); r.massimo = arrotonda((sF + 30 * cR) / (cF + cR));
    r.esempi = [];
    if (resto.length === 2 && need > 18 && need <= 30) {
      const [a, b] = resto.slice().sort((x, y) => C[x] - C[y]);
      r.coppia = [a, b];
      r.esempi = [30, 27, 24, 21].map(v => [v, Math.max(18, Math.ceil(((T - 0.5) * (cF + cR) - sF - v * C[a]) / C[b] - 1e-9))]).filter(x => x[1] <= 30);
    }
    return r;
  }
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const corto = n => esc(String(n).replace(/\s*\(.*$/, ''));
  const SIMK = 'memoria.simulatore';
  const simVoto = k => { try { return +(JSON.parse(localStorage.getItem(SIMK) || '{}')[k]) || 27; } catch (e) { return 27; } };
  const SIMF = {}; let simN = 0;
  // riquadro del simulatore; getE restituisce l'esame aggiornato (si ricalcola al cambio del voto voluto)
  function simBox(getE, k) {
    const id = 'sim' + (++simN); SIMF[id] = { getE, k };
    return `<div class="nsim" data-simid="${id}">${simCorpo(getE(), k)}</div>`;
  }
  // ipotesi di voto per i moduli da fare (scelte nella tabella), salvate per esame
  const simIpo = k => { try { return JSON.parse(localStorage.getItem(SIMK + '.ipotesi') || '{}')[k] || {}; } catch (e) { return {}; } };
  // tabella: modulo, CFU, voto (vero se superato, ipotesi se da fare), minimo che serve per il voto voluto; in fondo la media ponderata
  function simCorpo(e, k) {
    const Mo = moduli(e); if (Mo.length < 2) return '';
    const C = cfuModuli(e), T = simVoto(k), ipo = simIpo(k);
    const tit = '<span class="small mut">Simulatore della media ponderata</span>';
    if (Mo.some((m, i) => !(C[i] > 0) && !(fatto(m) && votoNum(m.voto) == null))) return tit + '<p class="small">Inserisci i CFU di ogni modulo.</p>';
    const voto = i => { const v = votoNum(Mo[i].voto); if (v != null) return v; if (fatto(Mo[i])) return null; const h = +ipo[i]; return h >= 18 && h <= 30 ? h : T; };
    const I = Mo.map((m, i) => i).filter(i => voto(i) != null), tot = I.reduce((a, i) => a + C[i], 0);
    const somma = I.reduce((a, i) => a + voto(i) * C[i], 0), media = tot ? somma / tot : null;
    const minimo = i => { const n = Math.ceil(((T - 0.5) * tot - (somma - voto(i) * C[i])) / C[i] - 1e-9); return n > 30 ? '—' : String(Math.max(18, n)); };
    const opz = (cur) => Array.from({ length: 13 }, (_, x) => 18 + x).map(v => `<option value="${v}"${v === cur ? ' selected' : ''}>${v}</option>`).join('');
    const righe = Mo.map((m, i) => {
      const v = votoNum(m.voto), da = !fatto(m);
      return `<tr><td>${esc(m.n)}</td><td>${C[i] > 0 ? fmtC(C[i]) : '—'}</td><td>${da ? `<select data-simi="${esc(k)}" data-i="${i}" aria-label="Voto da provare per ${esc(m.n)}">${opz(voto(i))}</select>` : v != null ? `<b>${esc(m.voto === '30L' ? '30L' : v)}</b> ✓` : 'idoneo ✓'}</td><td>${da ? minimo(i) : ''}</td></tr>`;
    }).join('');
    const arr = media == null ? '—' : arrotonda(media), ok = media != null && arr >= T;
    return `${tit}<label class="small">Voto che vuoi <select data-simv="${esc(k)}" aria-label="Voto che vuoi">${opz(T)}</select></label>
<table class="nsim-t"><thead><tr><th>Modulo</th><th>CFU</th><th>Voto</th><th>Minimo</th></tr></thead><tbody>${righe}</tbody>
<tfoot><tr><td>Media ponderata</td><td>${fmtC(tot)}</td><td colspan="2"><b>${media == null ? '—' : fmt2(media)}</b> → <b>${arr}</b> ${media == null ? '' : ok ? '✓' : '✗'}</td></tr></tfoot></table>`;
  }
  const fmtC = c => (Math.round(c * 10) / 10).toString().replace('.', ',');
  if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('change', ev => {
    const t = ev.target; if (!t || !t.dataset || (t.dataset.simv == null && t.dataset.simi == null)) return;
    ev.stopPropagation();
    try {
      if (t.dataset.simv != null) { const o = JSON.parse(localStorage.getItem(SIMK) || '{}'); o[t.dataset.simv] = +t.value; localStorage.setItem(SIMK, JSON.stringify(o)); }
      else { const o = JSON.parse(localStorage.getItem(SIMK + '.ipotesi') || '{}'); (o[t.dataset.simi] = o[t.dataset.simi] || {})[t.dataset.i] = +t.value; localStorage.setItem(SIMK + '.ipotesi', JSON.stringify(o)); }
    } catch (e) {}
    const box = t.closest('.nsim'), f = box && SIMF[box.dataset.simid];
    if (f) box.innerHTML = simCorpo(f.getE(), f.k);
  }, true);
  /* Riordinare, togliere e unire i moduli. Nel piano un modulo ha il codice «esame-numero»: quando i numeri cambiano, note,
     flashcard ed errori devono seguire il loro modulo. Ogni operazione restituisce { moduli, codici }, con i codici da cambiare
     (PIANO.rinominaCodici). Quello di un modulo tolto torna all'esame intero. */
  function ricomponi(k, prima, gruppi) {   // gruppi: per ogni modulo nuovo, gli indici di prima
    const n = prima.length, codici = {}, sep = gruppi.length >= 2;
    if (n >= 2) for (let i = 0; i < n; i++) { const j = gruppi.findIndex(g => g.includes(i)), a = k + '-' + i, b = sep && j >= 0 ? k + '-' + j : k; if (a !== b) codici[a] = b; }
    return codici;
  }
  function togliModulo(k, M, i) { return { moduli: M.filter((m, j) => j !== i), codici: ricomponi(k, M, M.map((m, j) => [j]).filter(g => g[0] !== i)) }; }
  function spostaModulo(k, M, i, verso) {
    const j = i + verso; if (j < 0 || j >= M.length) return { moduli: M.slice(), codici: {} };
    const o = M.map((m, x) => x); [o[i], o[j]] = [o[j], o[i]];
    return { moduli: o.map(x => M[x]), codici: ricomponi(k, M, o.map(x => [x])) };
  }
  // il modulo «i» entra in «j»: CFU sommati, appelli e argomenti insieme; nome, cartella e docente di «j» (se mancano, di «i»)
  function unisciModuli(k, M, i, j) {
    if (i === j || !M[i] || !M[j]) return { moduli: M.slice(), codici: {} };
    const a = M[i], b = M[j], u = Object.assign({}, a, b), cfu = nc(a.cfu) + nc(b.cfu);
    if (cfu) u.cfu = cfu;
    for (const c of ['cartella', 'docente', 'voto', 'd']) if (!u[c] && a[c]) u[c] = a[c];
    const ap = [...new Set([...(b.appelli || []), ...(a.appelli || [])])].sort(); if (ap.length) u.appelli = ap;
    if (a.argomenti && b.argomenti) u.argomenti = [...new Set([...b.argomenti, ...a.argomenti])]; else delete u.argomenti;
    if (fatto(a) !== fatto(b)) { delete u.sup; delete u.voto; delete u.d; }   // uno fatto e uno no: insieme è da fare (lo dice la conferma)
    const g = M.map((m, x) => x).filter(x => x !== i).map(x => (x === j ? [j, i] : [x]));
    return { moduli: g.map(x => (x.length > 1 ? u : M[x[0]])), codici: ricomponi(k, M, g) };
  }
  // la sottocartella che somiglia di più al modulo (nome o docente); '' se nessuna è abbastanza vicina
  function cartellaSimile(m, dirs) {
    const w = s => new Set(parole(s).filter(x => x.length >= 3 && !NO.has(x))), A = w((m.n || '') + ' ' + (m.docente || '')), D = w(m.docente || (String(m.n || '').match(/\(([^)]*)\)/) || [])[1] || '');
    let best = '', bs = 0;
    for (const d of dirs || []) {
      const B = w(d); if (!B.size || !A.size) continue;
      const com = [...B].filter(x => A.has(x) || [...A].some(y => y.length > 5 && x.length > 5 && y.slice(0, 6) === x.slice(0, 6))).length, doc = [...B].some(x => D.has(x));
      const s = doc ? 1 : com / B.size; if (s > bs) { bs = s; best = d; }
    }
    return bs >= 0.5 ? best : '';
  }
  const api = { togliModulo, spostaModulo, unisciModuli, cartellaSimile, simula, simBox, simCorpo, cfuModuli, dividi, chiavi, votoNum, moduli, fatto, proprio, separati, arrotonda, media, chiudi, scadenze, fmt2, VOTI, votoStd, opzioniVoto, opzioniCfu };
  if (typeof window !== 'undefined') window.MODULI = api;
  if (typeof module !== 'undefined') module.exports = api;
})();
