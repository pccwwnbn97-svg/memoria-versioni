/* «I foglietti» (PLAN-11, punto 4): un'idea per foglietto, senza ordine; poi i mucchi, con un nome, in ordine; via i doppioni,
   via quello che non serve. Per la tesi, i progetti e qualsiasi testo.
   st.fogli = { t: { tavolo: { nome, lav, ts } }, f: { codice: { tav, t, m, ord, chi, src, ts } }, m: { codice: { tav, nome, ord, ts } } }
     tav: il tavolo (un testo, una tesi, un progetto); m: il mucchio ('' = ancora sparso); chi: '' = tuo, altrimenti il nome
     di chi te l'ha mandato; src: { nome, pag } da una nota del lettore, { fonte } da una voce delle Fonti.
     Tolto: { via, ts } (dopo l'unione con il telefono non ricompare).
   - capitoli(F, tav, capitoliTesi) → proposta dei capitoli della tesi dai mucchi, da mostrare in anteprima (niente cambia da solo).
   - domande(t, parole, CT) → le domande sul testo: si può dire con meno parole? c'è una parola che chi legge non conosce?
     questa frase serve? Domande, mai correzioni automatiche.
   - esporta / leggi / importa: i foglietti di un tavolo in un file; quelli di più persone si uniscono in un mucchio solo,
     con il nome di chi li ha scritti. Il file che arriva si controlla e si ripulisce come una lezione.
   Modulo puro: si prova con require. */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.FOGLIETTI = f(); })(typeof self !== 'undefined' ? self : this, function () {
  const TIPO = 'memoria-foglietti', V = 1, MAX = 2000000;
  const ogg = x => (x && typeof x === 'object' && !Array.isArray(x)) ? x : {};
  const ID = /^[a-z0-9_-]{2,60}$/i;
  const pulitoTxt = (v, n) => String(v == null ? '' : v).replace(/<\s*(script|style|iframe|object|embed)[\s\S]*?<\s*\/\s*\1\s*>/gi, '').replace(/<[^>]{0,500}>/g, '')
    .replace(/\bjavascript\s*:/gi, '').replace(/\bon[a-z]+\s*=/gi, '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, n);
  const via = v => +ogg(v).via > 0 ? { via: +v.via, ts: Math.max(+v.ts || 0, +v.via) } : null;
  function pulisci(F) {
    const o = { t: {}, f: {}, m: {} }, A = ogg(F);
    for (const [id, v] of Object.entries(ogg(A.t)).slice(0, 300)) { if (!ID.test(id)) continue; o.t[id] = via(v) || { nome: pulitoTxt(v.nome, 120) || 'Foglietti', lav: pulitoTxt(v.lav, 60), ts: +v.ts || 0 }; }
    for (const [id, v] of Object.entries(ogg(A.m)).slice(0, 3000)) { if (!ID.test(id)) continue; o.m[id] = via(v) || { tav: pulitoTxt(v.tav, 60), nome: pulitoTxt(v.nome, 120), ord: +v.ord || 0, ts: +v.ts || 0 }; }
    for (const [id, v] of Object.entries(ogg(A.f)).slice(0, 20000)) {
      if (!ID.test(id)) continue; const x = via(v); if (x) { o.f[id] = x; continue; }
      const t = pulitoTxt(v.t, 2000); if (!t) continue;
      const r = { tav: pulitoTxt(v.tav, 60), t, m: pulitoTxt(v.m, 60), ord: +v.ord || 0, chi: pulitoTxt(v.chi, 40), ts: +v.ts || 0 };
      const s = ogg(v.src); if (s.nome || s.fonte) r.src = { nome: pulitoTxt(s.nome, 200), pag: Math.max(0, Math.round(+s.pag || 0)), fonte: pulitoTxt(s.fonte, 300) };
      o.f[id] = r;
    }
    return o;
  }
  const vivi = (M, tav) => Object.entries(ogg(M)).filter(([, v]) => v && !v.via && (!tav || v.tav === tav));
  const togli = (F, gruppo, id, ora) => { const t = ora || Date.now(); if (F[gruppo][id]) F[gruppo][id] = { via: t, ts: t }; return F; };
  // i mucchi di un tavolo in ordine, ognuno con i suoi foglietti in ordine; «sparsi» quelli ancora senza mucchio
  function mucchi(F, tav, nascosti) {
    const N = new Set(nascosti || []), M = vivi(F.m, tav).sort((a, b) => a[1].ord - b[1].ord || a[0].localeCompare(b[0]));
    const fg = vivi(F.f, tav).filter(([, v]) => !N.has(v.chi)).sort((a, b) => a[1].ord - b[1].ord || a[0].localeCompare(b[0]));
    const ids = new Set(M.map(x => x[0]));
    return { mucchi: M.map(([id, m]) => ({ id, nome: m.nome, voci: fg.filter(([, v]) => v.m === id) })), sparsi: fg.filter(([, v]) => !v.m || !ids.has(v.m)) };
  }
  // sposta un foglietto in un mucchio (o fra i sparsi, m = ''), in fondo o prima di un altro foglietto
  function sposta(F, id, m, prima, ora) {
    const v = F.f[id]; if (!v || v.via) return F; const ts = ora || Date.now();
    const L = vivi(F.f, v.tav).filter(([k, x]) => k !== id && (x.m || '') === (m || '')).sort((a, b) => a[1].ord - b[1].ord);
    let i = prima ? L.findIndex(([k]) => k === prima) : -1; if (i < 0) i = L.length;
    L.splice(i, 0, [id, v]); L.forEach(([k, x], j) => { if (x.ord !== j || k === id) { F.f[k] = Object.assign({}, x, { ord: j, ts }); } });
    F.f[id] = Object.assign({}, F.f[id], { m: m || '', ts }); return F;
  }
  function su(F, id, dir, ora) {   // tastiera: su (-1) o giù (+1) nello stesso mucchio
    const v = F.f[id]; if (!v) return F; const L = vivi(F.f, v.tav).filter(([, x]) => (x.m || '') === (v.m || '')).sort((a, b) => a[1].ord - b[1].ord), i = L.findIndex(([k]) => k === id), j = i + dir;
    if (j < 0 || j >= L.length) return F; const ts = ora || Date.now(); [L[i], L[j]] = [L[j], L[i]]; L.forEach(([k, x], n) => { F.f[k] = Object.assign({}, x, { ord: n, ts }); }); return F;
  }
  function suMucchio(F, id, dir, ora) {
    const m = F.m[id]; if (!m) return F; const L = vivi(F.m, m.tav).sort((a, b) => a[1].ord - b[1].ord), i = L.findIndex(([k]) => k === id), j = i + dir;
    if (j < 0 || j >= L.length) return F; const ts = ora || Date.now(); [L[i], L[j]] = [L[j], L[i]]; L.forEach(([k, x], n) => { F.m[k] = Object.assign({}, x, { ord: n, ts }); }); return F;
  }
  // doppioni: lo stesso testo (senza maiuscole, spazi e segni) o quasi (parole in comune ≥ 80%)
  const parole = t => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').match(/[a-z0-9]+/g) || [];
  function simili(a, b) { const A = new Set(parole(a)), B = new Set(parole(b)); if (!A.size || !B.size) return false; let c = 0; for (const x of A) if (B.has(x)) c++; return c / Math.max(A.size, B.size) >= 0.8; }
  function doppioni(F, tav) {
    const L = vivi(F.f, tav), G = [], usati = new Set();
    for (let i = 0; i < L.length; i++) { if (usati.has(L[i][0])) continue; const g = [L[i][0]]; for (let j = i + 1; j < L.length && L.length < 3000; j++) if (!usati.has(L[j][0]) && simili(L[i][1].t, L[j][1].t)) { g.push(L[j][0]); usati.add(L[j][0]); } if (g.length > 1) G.push(g); }
    return G;
  }
  // i mucchi come capitoli della tesi: proposta (i capitoli che ci sono restano, quelli nuovi si aggiungono in fondo, con i foglietti come nota)
  function capitoli(F, tav, cap, nuovoK) {
    const C = (Array.isArray(cap) ? cap : []).map(x => Object.assign({}, x)), nomi = new Map(C.map(c => [String(c.t).trim().toLowerCase(), c])), nuovi = [];
    for (const m of mucchi(F, tav).mucchi) {
      const nota = m.voci.map(([, v]) => '• ' + v.t).join('\n').slice(0, 2000), x = nomi.get(m.nome.trim().toLowerCase());
      if (x) { if (nota && !String(x.nota || '').includes(nota.slice(0, 40))) x.nota = ((x.nota ? x.nota + '\n' : '') + nota).slice(0, 2000); continue; }
      const c = { k: nuovoK ? nuovoK() : 'c' + Math.random().toString(36).slice(2, 9), t: m.nome || 'Capitolo', stato: 'da_iniziare' }; if (nota) c.nota = nota; C.push(c); nuovi.push(c.t);
    }
    return { capitoli: C, nuovi };
  }
  /* domande sul testo, non correzioni: frase lunga → meno parole?; parola che chi legge forse non conosce (le tue parole, sigle
     non spiegate) → la conosce?; sempre → questa frase serve? */
  function domande(t, parole0, CT, inTesto) {
    const s = String(t || ''), D = [];
    const n = (s.match(/[\p{L}\p{N}'’-]+/gu) || []).length;
    if (n > 25) D.push({ k: 'corta', q: 'Si può dire con meno parole?' });
    let difficili = [];
    if (inTesto && parole0) difficili = [...new Set(inTesto(s, parole0).map(x => ogg(parole0[x[2]]).p).filter(Boolean))];
    if (CT && CT.controlla) for (const a of CT.controlla([{ n: 1, testo: s }]).avvisi || []) if (a.tipo === 'sigla') { const m = /«([^»]+)»/.exec(a.perche || ''); if (m) difficili.push(m[1]); }
    if (difficili.length) D.push({ k: 'parola', q: 'C\'è una parola che chi legge non conosce?', parole: difficili });
    D.push({ k: 'serve', q: 'Questa frase serve?' });
    return D;
  }
  // file da mandare: solo i foglietti e i nomi dei mucchi di questo tavolo, con il nome (facoltativo) di chi li ha scritti
  function esporta(F, tav, chi, ora) {
    const t = F.t[tav] || {}, M = mucchi(F, tav);
    return { tipo: TIPO, v: V, creato: new Date(ora || Date.now()).toISOString(), chi: pulitoTxt(chi, 40), tavolo: pulitoTxt(t.nome, 120),
      mucchi: M.mucchi.map(m => ({ id: m.id, nome: m.nome })),
      foglietti: vivi(F.f, tav).filter(([, v]) => !v.chi).map(([id, v]) => ({ id, t: v.t, m: v.m || '', src: v.src || null })) };
  }
  function leggi(testo) {
    const s = typeof testo === 'string' ? testo : '';
    if (!s) return { ok: false, errore: 'Il file è vuoto.' };
    if (s.length > MAX) return { ok: false, errore: 'Il file è troppo grande (più di 2 MB).' };
    let o; try { o = JSON.parse(s); } catch (e) { return { ok: false, errore: 'Il file è rovinato o non è un file di foglietti.' }; }
    if (!o || typeof o !== 'object' || o.tipo !== TIPO) return { ok: false, errore: 'Il file non è un file di foglietti.' };
    if (+o.v > V) return { ok: false, errore: 'Il file è stato fatto con una versione più nuova di Memoria: aggiorna l\'app per aprirlo.' };
    const fg = (Array.isArray(o.foglietti) ? o.foglietti : []).slice(0, 5000).map(x => ({ id: ID.test(ogg(x).id || '') ? x.id : '', t: pulitoTxt(ogg(x).t, 2000), m: pulitoTxt(ogg(x).m, 60), src: ogg(x).src ? { nome: pulitoTxt(x.src.nome, 200), pag: Math.max(0, Math.round(+x.src.pag || 0)), fonte: pulitoTxt(x.src.fonte, 300) } : null })).filter(x => x.id && x.t);
    if (!fg.length) return { ok: false, errore: 'Nel file non ci sono foglietti.' };
    return { ok: true, file: { chi: pulitoTxt(o.chi, 40) || 'Senza nome', tavolo: pulitoTxt(o.tavolo, 120), mucchi: (Array.isArray(o.mucchi) ? o.mucchi : []).slice(0, 500).map(m => ({ id: pulitoTxt(ogg(m).id, 60), nome: pulitoTxt(ogg(m).nome, 120) })).filter(m => m.id && m.nome), foglietti: fg } };
  }
  // i foglietti di un'altra persona nel tuo tavolo: i mucchi con lo stesso nome si uniscono, gli altri si aggiungono
  function importa(F, tav, file, ora) {
    const ts = ora || Date.now(), pref = 'x' + String(file.chi).toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '').slice(0, 12) + '-';
    const perNome = new Map(vivi(F.m, tav).map(([id, m]) => [m.nome.trim().toLowerCase(), id])), mapM = {}; let n = 0, ordM = vivi(F.m, tav).length;
    for (const m of file.mucchi) { const k = m.nome.trim().toLowerCase(); if (perNome.has(k)) mapM[m.id] = perNome.get(k); else { const id = (pref + m.id).slice(0, 60); F.m[id] = { tav, nome: m.nome, ord: ordM++, ts }; perNome.set(k, id); mapM[m.id] = id; } }
    for (const x of file.foglietti) { const id = (pref + x.id).slice(0, 60); if (F.f[id] && F.f[id].via) continue; const r = { tav, t: x.t, m: mapM[x.m] || '', ord: 1000 + n, chi: file.chi, ts }; if (x.src) r.src = x.src; F.f[id] = r; n++; }
    return { F, n };
  }
  function persone(F, tav) { return [...new Set(vivi(F.f, tav).map(([, v]) => v.chi).filter(Boolean))].sort(); }
  // unione con il telefono e con la copia: voce per voce vince la più recente; tolto resta tolto
  function unisci(a, b) {
    const A = pulisci(a), B = pulisci(b), c = { nuovi: 0, aggiornati: 0 };
    for (const g of ['t', 'm', 'f']) for (const [id, v] of Object.entries(B[g])) { if (!A[g][id]) { A[g][id] = v; c.nuovi++; } else if ((+v.ts || 0) > (+A[g][id].ts || 0)) { A[g][id] = v; c.aggiornati++; } }
    return { fogli: A, conti: c };
  }
  return { TIPO, V, pulisci, vivi, togli, mucchi, sposta, su, suMucchio, doppioni, simili, capitoli, domande, esporta, leggi, importa, persone, unisci };
});
