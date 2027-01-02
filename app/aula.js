/* «Sono a lezione» (docs/STRUTTURA.md): modulo puro, senza pagina e senza microfono.
   Una lezione è { righe: { id: { s, t, k, f, ts } | { via, ts } }, seg: [{ k, da, dur, n, mime, b, f }], buchi: [{ da, a, p }], tr: [[s, testo]], trs, t0, noaudio, ric }.
   - Il tempo «s» è quello della lezione, in secondi: le pause volute non contano, le interruzioni sì. Così un minuto resta lo stesso anche se l'audio manca.
   - seg: un tratto di audio senza interruzioni, che comincia a «da»; è fatto di n pezzi salvati uno alla volta. f = nome del file vero, sul computer.
   - Una riga tiene il minuto in cui è stata cominciata: correggerla non lo cambia. k: 'imp' importante, 'no' non ho capito. f = foto, h = titolo di una parte, d = dubbio aperto.
   - riv: che cosa si ricordava a ogni «Rivedi la lezione». */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.AULA = f(); })(typeof self !== 'undefined' ? self : this, function () {
  const ogg = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {}), S = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').slice(0, n), N = (v, m) => Math.max(0, Math.min(m == null ? 1e6 : m, Math.round((+v || 0) * 10) / 10));
  const ID = /^[a-z0-9]{4,24}$/, FOTO = /^f-[a-z0-9]{4,40}$/, MIME = /^audio\/[a-z0-9.+-]{2,20}$/, PERCHE = { chiusa: 'l\'app si è chiusa', micro: 'il microfono si è staccato', nascosta: 'la registrazione si è fermata in secondo piano', spazio: 'lo spazio era finito' };
  const KBPS = 32, PEZZO = 5, MBORA = Math.round(KBPS * 3600 / 8 / 1000), DIETRO = 5;
  let seq = 0; const nuovoId = () => 'r' + Date.now().toString(36) + (seq++ % 1296).toString(36) + Math.random().toString(36).slice(2, 6);
  const vuota = o => pulisci(Object.assign({ righe: {}, seg: [], buchi: [], tr: [] }, o));
  function pulisci(x) {
    x = ogg(x); const o = { righe: {}, seg: [], buchi: [], tr: [], trs: +x.trs || 0, t0: +x.t0 || 0 }; if (+x.noaudio) o.noaudio = +x.noaudio; if (x.ric) o.ric = 1; if (+x.fine) o.fine = N(x.fine);
    for (const [id, r] of Object.entries(ogg(x.righe)).slice(0, 20000)) if (ID.test(id) && r && typeof r === 'object') { if (+r.via) { o.righe[id] = { via: +r.via, ts: +r.ts || +r.via }; continue; } const q = { s: N(r.s), t: S(r.t, 8000), ts: +r.ts || 0 }; if (['imp', 'no'].includes(r.k)) q.k = r.k; if (FOTO.test(r.f || '')) q.f = r.f; if (r.dopo) q.dopo = 1; if (r.h) q.h = 1; if (ID.test(r.d || '')) q.d = r.d; o.righe[id] = q; }
    o.riv = Object.entries(ogg(x.riv)).filter(([k, v]) => ID.test(k) && v && S(v.t, 1)).slice(0, 200).reduce((m, [k, v]) => { m[k] = { t: S(v.t, 20000), at: S(v.at, 10), ts: +v.ts || 0 }; return m; }, {});
    for (const s of (Array.isArray(x.seg) ? x.seg : []).slice(0, 500)) { const q = ogg(s); if (!ID.test(q.k || '') || o.seg.some(y => y.k === q.k)) continue; const r = { k: q.k, da: N(q.da), dur: N(q.dur), n: Math.max(0, Math.min(1e5, +q.n | 0)), mime: MIME.test(q.mime || '') ? q.mime : 'audio/webm', b: Math.max(0, +q.b || 0) }; if (q.f) r.f = S(q.f, 2000); if (q.imp) r.imp = 1; o.seg.push(r); }
    o.seg.sort((a, b) => a.da - b.da); for (const b of (Array.isArray(x.buchi) ? x.buchi : []).slice(0, 500)) { const q = ogg(b), da = N(q.da), a = N(q.a); if (a > da && !o.buchi.some(z => z.da === da)) o.buchi.push({ da, a, p: PERCHE[q.p] ? q.p : 'chiusa' }); } o.buchi.sort((a, b) => a.da - b.da);
    o.tr = (Array.isArray(x.tr) ? x.tr : []).slice(0, 20000).filter(r => Array.isArray(r) && S(r[1], 1).length).map(r => [N(r[0]), S(r[1], 2000)]).sort((a, b) => a[0] - b[0]); return o;
  }
  // due dispositivi: di ogni riga vince la più recente, i tratti d'audio si sommano, la trascrizione è l'ultima corretta
  function unisci(a, b) {
    a = pulisci(a); b = pulisci(b); const o = Object.assign({}, a, { righe: Object.assign({}, a.righe) }); for (const [id, r] of Object.entries(b.righe)) if (!o.righe[id] || r.ts > o.righe[id].ts) o.righe[id] = r;
    // se qui l'audio è stato eliminato, da solo non ricompare
    for (const s of a.noaudio ? [] : b.seg) { const i = o.seg.findIndex(x => x.k === s.k); if (i < 0) o.seg = o.seg.concat([s]); else if (s.n > o.seg[i].n || s.f && !o.seg[i].f) o.seg = o.seg.map((x, j) => (j === i ? Object.assign({}, x, s, { f: s.f || x.f }) : x)); }
    o.buchi = a.buchi.concat(b.buchi); o.riv = Object.assign({}, a.riv); for (const [k, v] of Object.entries(b.riv)) if (!o.riv[k] || v.ts > o.riv[k].ts) o.riv[k] = v; if (b.trs > a.trs) { o.tr = b.tr; o.trs = b.trs; } o.t0 = a.t0 && b.t0 ? Math.min(a.t0, b.t0) : a.t0 || b.t0; if (!o.seg.length && (a.noaudio || b.noaudio)) o.noaudio = Math.max(a.noaudio || 0, b.noaudio || 0); if (b.fine > (a.fine || 0)) o.fine = b.fine; return pulisci(o);
  }
  const righe = d => Object.entries(d.righe).filter(([, r]) => !r.via).map(([id, r]) => Object.assign({ id }, r)).sort((a, b) => a.s - b.s || (a.id < b.id ? -1 : 1));
  const durata = d => Math.max(d.fine || 0, ...d.seg.map(s => s.da + s.dur), ...d.buchi.map(b => b.a), ...righe(d).map(r => r.s), 0), peso = d => d.seg.reduce((a, s) => a + s.b, 0);
  const mmss = s => { s = Math.max(0, Math.floor(s)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, q = String(s % 60).padStart(2, '0'); return h ? h + ':' + String(m).padStart(2, '0') + ':' + q : m + ':' + q; };
  const daMmss = t => { const p = String(t || '').trim().split(':').map(Number); return p.length > 3 || p.some(x => !isFinite(x) || x < 0) ? null : p.reduce((a, x) => a * 60 + x, 0); };
  // dove si ascolta il secondo s: { i, off }; dentro un buco si parte dal tratto dopo
  function posto(d, s) { const i = d.seg.findIndex(x => s >= x.da && s < x.da + x.dur); if (i >= 0) return { i, off: s - d.seg[i].da }; const j = d.seg.findIndex(x => x.da >= s); return j < 0 ? null : { i: j, off: 0 }; }
  const daDove = s => Math.max(0, s - DIETRO);
  // la riga che si stava scrivendo in quel momento
  const rigaA = (d, s) => { let r = null; for (const x of righe(d)) if (x.s <= s + 0.5) r = x; else break; return r; }, trA = (d, s) => { let k = -1; for (let i = 0; i < d.tr.length; i++) if (d.tr[i][0] <= s + 0.3) k = i; else break; return k; };
  // che cosa diceva la trascrizione attorno a quel minuto
  const attorno = (d, s, prima, dopo) => d.tr.filter(r => r[0] >= s - (prima == null ? 25 : prima) && r[0] <= s + (dopo == null ? 15 : dopo)).map(r => r[1]).join(' ').slice(0, 600);
  function leggiSrt(t, da) { const o = []; for (const b of String(t || '').replace(/\r/g, '').split(/\n\n+/)) { const m = b.match(/(\d+):(\d+):(\d+)[,.](\d+)\s*-->/); if (!m) continue; const x = b.slice(b.indexOf('\n', b.indexOf('-->')) + 1).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(); if (x) o.push([N((da || 0) + +m[1] * 3600 + +m[2] * 60 + +m[3] + +m[4] / 1000), x]); } return o; }
  // un file registrato altrove: cominciava alla fine meno la durata. Si propone, decide la persona. Negativo = prima degli appunti
  const allinea = (t0, fineFile, durFile) => { if (!t0 || !fineFile || !durFile) return 0; const k = Math.round((fineFile - durFile * 1000 - t0) / 1000); return Math.abs(k) > 6 * 3600 ? 0 : k; };
  // «1:20» oppure «-0:30» (prima degli appunti) → secondi, o null
  const daScarto = t => { t = String(t || '').trim().replace(/^[−–]/, '-'); const meno = t[0] === '-', n = t.replace(/^-/, '') === '' ? null : daMmss(t.replace(/^-/, '')); return n == null ? null : meno ? -n : n; }, scarto = k => (k < 0 ? '-' : '') + mmss(Math.abs(k));
  // in quel punto c'è già dell'audio?
  const occupato = (d, da, dur, tranne) => d.seg.some(s => s.k !== tranne && Math.min(da + dur, s.da + s.dur) - Math.max(da, s.da) > 1);
  // se l'audio comincia prima degli appunti, tutto il resto si sposta avanti: nessuna riga perde il suo momento
  function sposta(d, k) { const o = pulisci(d); for (const r of Object.values(o.righe)) if (!r.via) { r.s = N(r.s + k); r.ts = Date.now(); } for (const s of o.seg) s.da = N(s.da + k); for (const b of o.buchi) { b.da = N(b.da + k); b.a = N(b.a + k); } o.tr = o.tr.map(r => [N(r[0] + k), r[1]]); if (o.fine) o.fine = N(o.fine + k); if (o.t0) o.t0 -= k * 1000; return o; }
  // chiusa a metà: resta quello che è arrivato. pezzi = quanti ce ne sono davvero per ogni tratto
  function recupera(d, pezzi) { const o = pulisci(d); delete o.ric; for (const s of o.seg) if (!s.imp && pezzi && pezzi[s.k] != null && pezzi[s.k] !== s.n) { s.n = pezzi[s.k]; s.dur = N(Math.max(s.dur, 0) < s.n * PEZZO - PEZZO || s.dur > s.n * PEZZO + PEZZO ? s.n * PEZZO : s.dur); } o.seg = o.seg.filter(s => s.n || s.f); o.fine = durata(o); return o; }
  const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const cerca = (d, q) => { q = norm(q).trim(); return q.length < 2 ? [] : righe(d).filter(r => norm(r.t).includes(q)).map(r => ({ s: r.s, t: r.t, da: 'riga', id: r.id })).concat(d.tr.map(([s, t], i) => ({ s, t, da: 'tr', i })).filter(x => norm(x.t).includes(q))).sort((a, b) => a.s - b.s); };
  // la lezione del Piano in corso adesso: L = [{ titolo, ora }] di oggi, min = minuti dalla mezzanotte; da un quarto d'ora prima a due ore dopo
  // esami = [[codice, nome]]: si propone quello il cui nome sta nel titolo (il più lungo), altrimenti nessuno
  function adesso(L, min, esami) {
    const x = (L || []).filter(e => e.ora).map(e => ({ e, q: min - (+e.ora.slice(0, 2) * 60 + +e.ora.slice(3, 5)) })).filter(o => o.q >= -15 && o.q <= 120).sort((a, b) => Math.abs(a.q) - Math.abs(b.q))[0]; if (!x) return null;
    const parole = t => ' ' + norm(t).replace(/[^a-z0-9]+/g, ' ').trim() + ' ', t = parole(x.e.titolo), ex = (esami || []).filter(([, n]) => parole(n).trim().length > 2 && t.includes(parole(n))).sort((a, b) => b[1].length - a[1].length)[0]; return { n: x.e.titolo, ex: ex ? ex[0] : '', ora: x.e.ora };
  }
  const SEGNO = { imp: 'Importante', no: 'Non ho capito' };
  // per l'IA: solo testo, con i minuti; mai l'audio, mai le foto
  const perIA = d => ({ appunti: righe(d).filter(r => r.t || r.k).map(r => '[' + mmss(r.s) + '] ' + (r.k ? '(' + SEGNO[r.k] + ') ' : '') + r.t).join('\n').slice(0, 30000), trascrizione: d.tr.map(r => '[' + mmss(r[0]) + '] ' + r[1]).join('\n').slice(0, 60000) });
  return { vuota, pulisci, unisci, righe, durata, peso, mmss, daMmss, posto, daDove, rigaA, trA, attorno, leggiSrt, allinea, daScarto, scarto, occupato, sposta, recupera, adesso, cerca, perIA, nuovoId, SEGNO, PERCHE, KBPS, PEZZO, MBORA, DIETRO };
});
