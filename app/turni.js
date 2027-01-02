/* Ore e turni (docs/STRUTTURA.md, «Ore e turni»): la logica, senza pagina. Vale per tutto ciò che si conta a ore: tirocinio,
   attività, formazione del dottorato, lavoro, servizio civile. Il registro è quello di sempre (lab/tirocinio):
   - a[id].ore   = solo le ore FATTE, come prima: { id, d, h, inizio?, fine?, pausa?, parte?, nota?, pr?, serie?, ts };
   - a[id].turni = quello che non conta: { codice: { d, h, …, st: 'p' previsto | 'a' assente | 'm' malattia | 'r' recupero, ts } };
   - a[id].tolte = { codice: quando } — tolto qui, non torna dall'altro dispositivo; a[id].c e a[id].sg = colore e segno;
   - pronti      = turni pronti: { codice: { n, c, inizio, fine, pausa, ts } | { via, ts } }.
   Una notte conta nel giorno in cui comincia. Le ore da inizio a fine sono quelle vere, anche quando cambia l'ora.
   Modulo puro: si prova con require. */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.TURNI = f(); })(typeof self !== 'undefined' ? self : this, function () {
  const D = /^\d{4}-\d{2}-\d{2}$/, O = /^([01]\d|2[0-3]):[0-5]\d$/, ID = /^[a-z0-9_-]{2,40}$/i;
  const STATI = { f: 'Fatto', p: 'Previsto', a: 'Assente', m: 'Malattia', r: 'Recupero' };
  const COLORI = ['#2f6fdb', '#c2410c', '#0f8a5f', '#8b3fc7', '#8a6508', '#c2255c', '#0c7f93', '#5f6b7a'], SEGNI = ['●', '▲', '■', '◆', '★', '✚', '▼', '⬟'];
  const PRONTI = { mattina: { n: 'Mattina', c: '#8a6508', inizio: '08:00', fine: '14:00', pausa: 0, ts: 1 }, pomeriggio: { n: 'Pomeriggio', c: '#c2410c', inizio: '14:00', fine: '20:00', pausa: 0, ts: 1 }, notte: { n: 'Notte', c: '#4c4fc4', inizio: '20:00', fine: '08:00', pausa: 0, ts: 1 } };
  const pad = n => String(n).padStart(2, '0'), pd = x => { const [y, m, g] = x.split('-').map(Number); return new Date(y, m - 1, g, 12); }, ds = x => x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate());
  const piu = (x, n) => { const t = pd(x); t.setDate(t.getDate() + n); return ds(t); }, tonda = x => Math.round(x * 100) / 100, str = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').trim().slice(0, n);
  const vera = d => D.test(d || '') && ds(pd(d)) === d, nid = () => 'u' + Date.now().toString(36).slice(-6) + Math.random().toString(36).slice(2, 7);
  // istanti veri (ora del luogo): la fine prima dell'inizio è il giorno dopo
  function tempi(v) { if (!O.test(v.inizio || '') || !O.test(v.fine || '') || v.inizio === v.fine) return null; const t = (d, o) => { const [y, m, g] = d.split('-').map(Number); return new Date(y, m - 1, g, +o.slice(0, 2), +o.slice(3, 5)).getTime(); }, d = vera(v.d) ? v.d : '2026-01-15'; return [t(d, v.inizio), t(v.fine < v.inizio ? piu(d, 1) : d, v.fine)]; }
  function ore(v) { const t = tempi(v); if (!t) return null; const h = tonda((t[1] - t[0]) / 36e5 - (+v.pausa || 0) / 60); return h > 0 && h <= 24 ? h : null; }
  const oreDi = v => +v.h || ore(v) || 0;
  const chiave = o => [o.d, +o.h, o.nota || '', o.parte || ''].join('|'), h32 = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
  // le ore segnate prima dei turni hanno un codice che dipende solo da quello che c'è scritto: due dispositivi danno lo stesso.
  // Guardare non cambia niente: il codice si scrive nel registro solo alla prima modifica (sistema)
  function codici(L) { const visti = new Set(L.map(o => o && o.id).filter(Boolean)); return L.map(o => { if (!o || ID.test(o.id || '')) return o && o.id; const b = 'o' + h32(chiave(o)); let id = b, k = 2; while (visti.has(id)) id = b + '-' + k++; visti.add(id); return id; }); }
  function sistema(d) {
    d.ore = Array.isArray(d.ore) ? d.ore : []; const C = codici(d.ore); d.ore.forEach((o, i) => { if (o) o.id = C[i]; });
    if (!d.turni || typeof d.turni !== 'object') d.turni = {}; if (!d.tolte || typeof d.tolte !== 'object') d.tolte = {}; return d;
  }
  const campi = v => { const o = { d: v.d, h: oreDi(v) }; if (O.test(v.inizio || '') && O.test(v.fine || '') && v.inizio !== v.fine) { o.inizio = v.inizio; o.fine = v.fine; o.pausa = Math.max(0, Math.min(600, Math.round(+v.pausa || 0))); } for (const [k, n] of [['parte', 40], ['pr', 40], ['serie', 40]]) if (str(v[k], n)) o[k] = str(v[k], n); if (v.st !== 'm' && str(v.nota, 600)) o.nota = str(v.nota, 600); return o; };
  const voci = d => { const L = (Array.isArray(d.ore) ? d.ore : []).filter(Boolean), C = codici(L); return L.map((o, i) => Object.assign({}, o, { id: C[i], st: 'f' })).concat(Object.entries(d.turni || {}).filter(([, v]) => v && !v.via).map(([id, v]) => Object.assign({}, v, { id }))).sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : String(a.inizio || '').localeCompare(String(b.inizio || '')) || String(a.id).localeCompare(String(b.id)))); };
  const trova = (d, id) => voci(d).find(v => v.id === id) || null;
  function metti(d, v, ora) {
    sistema(d); const o = campi(v), st = STATI[v.st] ? v.st : 'p', id = ID.test(v.id || '') ? v.id : nid(), ts = ora || Date.now();
    if (!vera(o.d)) throw new Error('Scegli il giorno.'); const gia = d.ore.find(x => x.id === id); if (!(o.h > 0 && o.h <= (gia && gia.h > 24 ? 200 : 24))) throw new Error(v.inizio || v.fine ? 'Inizio, fine e pausa non tornano.' : 'Scrivi le ore (da 0,5 a 24) oppure inizio e fine.');
    d.ore = d.ore.filter(x => x.id !== id); delete d.tolte[id];
    if (st === 'f') { if (d.turni[id]) d.turni[id] = { via: ts, ts }; d.ore.push(Object.assign({ id }, o, { ts })); d.ore.sort((p, q) => String(p.d).localeCompare(String(q.d)) || String(p.inizio || '').localeCompare(String(q.inizio || ''))); } else { d.turni[id] = Object.assign(o, { st, ts }); d.tolte[id] = ts; }
    return id;
  }
  function togli(d, id, ora) { sistema(d); const ts = ora || Date.now(); if (d.ore.some(o => o.id === id)) { d.ore = d.ore.filter(o => o.id !== id); d.tolte[id] = ts; } if (d.turni[id]) d.turni[id] = { via: ts, ts }; }
  const conferma = (d, id, ora) => { const v = trova(d, id); return v && v.st !== 'f' ? metti(d, Object.assign({}, v, { st: 'f' }), ora) : null; };
  // le voci ancora previste della stessa ripetizione, da un giorno in avanti
  const daQui = (d, v) => voci(d).filter(x => v.serie && x.serie === v.serie && x.st === 'p' && x.d >= v.d);
  // i giorni di una ripetizione: 1 = lunedì; salta = giorni da lasciare liberi
  function ripeti(dal, al, giorni, salta) { const o = []; if (!vera(dal) || !vera(al)) return o; for (let x = dal; x <= al && o.length < 400 && x <= piu(dal, 731); x = piu(x, 1)) if (giorni.includes((pd(x).getDay() + 6) % 7 + 1) && !(salta && salta.has(x))) o.push(x); return o; }
  // turni che si accavallano (anche di attività diverse, anche a cavallo di mezzanotte): codici
  function accavallati(L) { const T = L.filter(v => v.st === 'p' || v.st === 'f').map(v => ({ v, t: tempi(v) })).filter(x => x.t).sort((a, b) => a.t[0] - b.t[0]), o = []; for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length && T[j].t[0] < T[i].t[1]; j++) o.push([T[i].v, T[j].v]); return o; }
  const somme = (L, da, a) => { const s = { f: 0, p: 0 }; for (const v of L) if (v.d >= da && v.d <= a && s[v.st] != null) s[v.st] += oreDi(v); return { f: tonda(s.f), p: tonda(s.p) }; };
  const settimana = d => { const l = piu(d, -((pd(d).getDay() + 6) % 7)); return [l, piu(l, 6)]; }, mese = m => { const [y, k] = m.split('-').map(Number); return [m + '-01', m + '-' + pad(new Date(y, k, 0).getDate())]; };

  /* nel Piano: un impegno «Studio meno» per giorno e attività, coi minuti che cadono in quel giorno (la notte si divide);
     il codice comincia come quello dei giorni messi prima dei turni, così li sostituisce e non ci sono doppioni */
  const UID = id => 'tir-' + id + '-';
  function impegni(a, d, oggi) {
    const G = {}, piuG = (g, m, v) => { if (g >= oggi && m > 0) { const x = G[g] = G[g] || { m: 0, n: new Set() }; x.m += m; if (v.n) x.n.add(v.n); } };
    for (const v of voci(d)) { if (v.st !== 'p' && v.st !== 'f') continue; const t = tempi(v), tot = oreDi(v) * 60; if (!t || v.fine > v.inizio) { piuG(v.d, tot, v); continue; } const z = pd(piu(v.d, 1)); z.setHours(0, 0, 0, 0); const q = (z.getTime() - t[0]) / (t[1] - t[0]); piuG(v.d, tot * q, v); piuG(piu(v.d, 1), tot * (1 - q), v); }
    return Object.keys(G).sort().slice(0, 370).map(g => ({ uid: UID(a.id) + g, titolo: str(a.n, 110) || 'Ore', tipo: 'lavoro', d: g, rip: 'no', effetto: 'meno', meno: Math.max(10, Math.min(600, Math.round(G[g].m / 5) * 5)) }));
  }
  const delPiano = (E, id) => (E || []).filter(e => String(e.uid || '').startsWith(UID(id))), senza = (E, id) => (E || []).filter(e => !String(e.uid || '').startsWith(UID(id)));
  const conTurni = (E, a, d, oggi) => senza(E, a.id).concat(impegni(a, d, oggi));
  const firma = L => L.map(e => [e.uid, e.d, e.meno].join()).sort().join(';'), daAggiornare = (E, a, d, oggi) => firma(delPiano(E, a.id).filter(e => e.d >= oggi || e.rip !== 'no')) !== firma(impegni(a, d, oggi));

  /* unione con l'altro dispositivo: per ogni codice vince l'ultima modifica, e le cose tolte non tornano */
  function unisci(qui, la) {
    const y = sistema(qui), x = sistema(JSON.parse(JSON.stringify(la || {}))); let nuovi = 0; const q = new Map(y.ore.map(o => [o.id, o])), uguali = new Set(y.ore.map(chiave));
    const quando = (d, id) => Math.max(+d.tolte[id] || 0, +((d.turni[id] || {}).ts) || 0, +((d.ore.find(o => o.id === id) || {}).ts) || 0);
    for (const o of x.ore) {
      if (!vera(o.d) || !(+o.h > 0)) continue; const io = quando(y, o.id), lui = +o.ts || 0; const c = q.get(o.id); delete o.allegati;
      if (c) { if (lui > (+c.ts || 0)) { const i = y.ore.indexOf(c); y.ore[i] = o; q.set(o.id, o); } continue; }
      if (io && io >= lui) continue; if (!lui && uguali.has(chiave(o))) continue;
      y.ore.push(o); q.set(o.id, o); nuovi++; delete y.tolte[o.id]; if (y.turni[o.id]) y.turni[o.id] = { via: lui, ts: lui };
    }
    for (const [id, v] of Object.entries(x.turni)) { if (!v || !ID.test(id) || (!v.via && !vera(v.d))) continue; const io = quando(y, id); if ((+v.ts || 0) > io) { if (!v.via && !y.turni[id] && !q.has(id)) nuovi++; y.turni[id] = v; if (!v.via) { y.ore = y.ore.filter(o => o.id !== id); y.tolte[id] = +v.ts; } } }
    for (const [id, ts] of Object.entries(x.tolte)) { const c = y.ore.find(o => o.id === id); if (c && +ts > (+c.ts || 0)) { y.ore = y.ore.filter(o => o.id !== id); y.tolte[id] = +ts; } else if (!c && +ts > (+y.tolte[id] || 0)) y.tolte[id] = +ts; }
    y.ore.sort((a, b) => String(a.d).localeCompare(String(b.d))); return nuovi;
  }
  const unisciPronti = (a, b) => { const o = Object.assign({}, a || {}); for (const [id, v] of Object.entries(b || {})) if (ID.test(id) && v && (!o[id] || (+v.ts || 0) > (+o[id].ts || 0))) o[id] = v; return o; };
  function pronti(reg) { if (!reg.pronti || typeof reg.pronti !== 'object') reg.pronti = JSON.parse(JSON.stringify(PRONTI)); return Object.entries(reg.pronti).filter(([, v]) => v && !v.via && O.test(v.inizio || '') && O.test(v.fine || '')).map(([id, v]) => Object.assign({ id }, v)).sort((a, b) => a.inizio.localeCompare(b.inizio) || a.n.localeCompare(b.n)); }
  function mettiPronto(reg, v, ora) { pronti(reg); const o = { n: str(v.n, 40), c: /^#[0-9a-f]{6}$/i.test(v.c || '') ? v.c : COLORI[0], inizio: v.inizio, fine: v.fine, pausa: Math.max(0, Math.round(+v.pausa || 0)), ts: ora || Date.now() }; if (!o.n) throw new Error('Scrivi un nome.'); if (!ore(o)) throw new Error('Inizio, fine e pausa non tornano.'); const id = ID.test(v.id || '') ? v.id : nid(); reg.pronti[id] = o; return id; }
  const togliPronto = (reg, id, ora) => { pronti(reg); const ts = ora || Date.now(); reg.pronti[id] = { via: ts, ts }; };
  const veste = (d, i) => ({ c: /^#[0-9a-f]{6}$/i.test((d || {}).c || '') ? d.c : COLORI[i % COLORI.length], sg: SEGNI.includes((d || {}).sg) ? d.sg : SEGNI[i % SEGNI.length] });
  // minuti «sull'orologio» (per il calendario da esportare: l'ora resta quella scritta)
  const orologio = v => { if (!tempi(v)) return 0; const m = t => +t.slice(0, 2) * 60 + +t.slice(3, 5), x = m(v.fine) - m(v.inizio); return x > 0 ? x : x + 1440; };
  return { STATI, COLORI, SEGNI, PRONTI, tempi, ore, oreDi, sistema, voci, trova, metti, togli, conferma, daQui, ripeti, accavallati, somme, settimana, mese, impegni, delPiano, conTurni, daAggiornare, unisci, unisciPronti, pronti, mettiPronto, togliPronto, veste, orologio, piu, pd, ds, vera, nid };
});
