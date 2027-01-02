/* Nascondi e ricostruisci (docs/STRUTTURA.md, «Schemi»): che cosa sparisce, e come si confronta quello che rimetti. Modulo puro, senza IA.
   Un piano è { parole: [id], frecce: [id], forme: [id] }: parole = la forma o la freccia resta, il testo no; frecce = il collegamento sparisce;
   forme = sparisce la forma con le sue frecce, e si dice quanti pezzi mancano.
   Il giudizio: 1 giusta (accenti, maiuscole, articoli e punteggiatura non contano; valgono i sinonimi scritti da te in «Vale anche»),
   0,5 quasi (una lettera, o manca un pezzo), 0 no. L'ultima parola è sempre di chi studia: «Vale lo stesso». */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(require('./schemi')); else root.SCHEMIPROVA = f(root.SCHEMI); })(typeof self !== 'undefined' ? self : this, function (SC) {
  const ART = /^(il|lo|la|i|gli|le|l|un|uno|una|the|a|an|der|die|das|ein|eine|el|los|las|os|as|o|les|des|du|de|di|del|della|dei|delle)$/;
  const norm = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}+%/<>=.-]+/gu, ' ').replace(/(^|\s)[.-]+|[.-]+(?=\s|$)/g, '$1').trim().replace(/\s+/g, ' '), nudo = t => { const p = norm(t).split(' '), r = p.filter(x => !ART.test(x)); return (r.length ? r : p).join(' '); };
  function distanza(a, b, max) { if (Math.abs(a.length - b.length) > max) return max + 1; let p = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } return p[b.length]; }
  const cifre = t => (t.match(/\d+/g) || []).sort().join();
  const sinonimi = e => String((e && e.sin) || '').split(/[;,\n]/).map(x => x.trim()).filter(Boolean);
  // numeri con la loro unità: 1,5 mg, 1.5mg e 1,50 mg sono la stessa cosa; 15 mg, -1,5 mg e 1,5 µg no. null: non è un numero
  const numero = t => { const m = /^\s*([-+−–]?)\s*(\d+(?:[.,' \u00a0\u202f]\d+)*)\s*(\D{0,24})$/.exec(String(t || '').normalize('NFKC')); if (!m) return null; let n = m[2].replace(/[' \u00a0\u202f]/g, ''); const S = n.match(/[.,]/g) || [], tutti = S.length > 1 && new Set(S).size === 1, u = Math.max(n.lastIndexOf('.'), n.lastIndexOf(',')), V = [tutti || u < 0 ? +n.replace(/[.,]/g, '') : +(n.slice(0, u).replace(/[.,]/g, '') + '.' + n.slice(u + 1))]; if (!tutti && u > 0 && S.length === 1 && n.length - u === 4) V.push(+n.replace(/[.,]/, '')); return { V: V.map(x => (/[-−–]/.test(m[1]) ? -x : x)), u: m[3].normalize('NFD').replace(/[\u0300-\u036f\s.]/g, '').toLowerCase().replace(/μ/g, 'µ') }; };
  function giudicaNumero(mia, g) { const a = numero(mia), b = numero(g); if (!b) return null; if (!a || !a.V.some(x => b.V.includes(x))) return 0; return a.u === b.u ? 1 : !a.u || !b.u ? .5 : 0; }
  function giudica(mia, giusta, sin) {
    const nu = giudicaNumero(mia, giusta); if (nu != null) return Math.max(nu, ...(sin || []).map(s => (norm(s) === norm(mia) && (numero(s) || { V: [0] }).V[0] === (numero(mia) || { V: [0] }).V[0] ? 1 : 0)));
    const m = nudo(mia); if (!m) return 0; let v = 0;
    for (const g of [giusta, ...(sin || [])]) { const k = nudo(g); if (!k) continue; if (m === k) return 1; if (cifre(m) !== cifre(k)) continue; const max = k.length < 4 ? 0 : Math.max(1, Math.floor(k.length / 8)); if (max && distanza(m, k, max) <= max) v = .5; else { const K = k.split(' '), M = new Set(m.split(' ')), c = K.filter(x => M.has(x)).length; if (K.length > 1 && c / K.length >= .5 && M.size <= K.length * 2) v = .5; } } return v;
  }
  const adatti = s => { const F = new Map(s.L.filter(e => e.k === 'f').map(e => [e.id, e])); return { parole: s.L.filter(e => !e.ausi && norm(e.t) && e.f !== 'img'), frecce: s.L.filter(e => e.k === 'l' && !e.ausi && F.has(e.da) && F.has(e.a)), forme: [...F.values()].filter(e => !e.ausi && norm(e.t) && !['img', 'mano'].includes(e.f)) }; };
  // o: { che: ['parole', 'frecce', 'forme'], quanto: 0-1, scelti: Set (scelgo io), caso: () → 0-1 }
  function piano(s, o) {
    const A = adatti(s), P = { parole: [], frecce: [], forme: [] }, che = new Set(o.che), caso = o.caso || Math.random, prendi = L0 => { const L = L0.filter(e => !e.tit), M = L.map(e => [caso(), e.id]).sort((a, b) => a[0] - b[0]).map(x => x[1]); return new Set(M.slice(0, Math.max(1, Math.round(M.length * o.quanto)))); };
    const via = new Set(), forme = A.forme; if (che.has('forme') && forme.length) { const F = o.scelti ? new Set(forme.filter(e => o.scelti.has(e.id)).map(e => e.id)) : prendi(che.has('parole') ? forme.filter((_, i) => i % 2) : forme); for (const e of forme) if (F.has(e.id)) { P.forme.push(e.id); via.add(e.id); } }
    const resta = e => !via.has(e.id) && !(e.k === 'l' && (via.has(e.da) || via.has(e.a)));
    if (che.has('frecce')) { const L = A.frecce.filter(resta), F = !L.length ? new Set() : o.scelti ? o.scelti : prendi(L); for (const e of L) if (F.has(e.id)) { P.frecce.push(e.id); via.add(e.id); } }
    if (che.has('parole')) { const L = A.parole.filter(resta), F = !L.length ? new Set() : o.scelti ? o.scelti : prendi(L); for (const e of L) if (F.has(e.id)) P.parole.push(e.id); } return P;
  }
  const quanti = P => P.parole.length + P.frecce.length + P.forme.length;
  // lo schema con i buchi: stesso posto per tutto il resto
  function bucato(s, P) { const p = new Set(P.parole), via = new Set([...P.frecce, ...P.forme]); return s.L.filter(e => !via.has(e.id) && !(e.k === 'l' && (via.has(e.da) || via.has(e.a)))).map(e => { if (!p.has(e.id)) return e; const { t, ...r } = e; return e.k === 'f' ? Object.assign(r, { c: Object.assign({}, e.c, { tr: 1 }) }) : r; }); }
  // R: { testi: { id: 'parola' }, legami: [[da, a]], forme: ['testo', …] }
  function valuta(s, P, R) {
    const M = new Map(s.L.map(e => [e.id, e])), V = [], n = id => (M.has(id) ? SC.nomeDi(M.get(id)) : ''); for (const id of P.parole) { const e = M.get(id), mia = String((R.testi || {})[id] || '').trim(); V.push({ id, che: 'parole', mia, giusta: e.t, ok: giudica(mia, e.t, sinonimi(e)) }); }
    const fatti = (R.legami || []).map(x => ({ x, u: 0 })), cerca = (e, verso) => fatti.find(f => !f.u && ((f.x[0] === e.da && f.x[1] === e.a) || (!verso && f.x[0] === e.a && f.x[1] === e.da)));
    const L = P.frecce.map(id => M.get(id)), esiti = new Map(); for (const e of L) { const f = cerca(e, e.pu === 1 && !e.au); if (f) { f.u = 1; esiti.set(e.id, [1, f.x]); } } for (const e of L) if (!esiti.has(e.id)) { const f = cerca(e); if (f) { f.u = 1; esiti.set(e.id, [.5, f.x]); } }
    for (const e of L) { const r = esiti.get(e.id); V.push({ id: e.id, che: 'frecce', mia: r ? n(r[1][0]) + ' → ' + n(r[1][1]) : '', giusta: n(e.da) + (e.pu ? ' → ' : ' — ') + n(e.a), ok: r ? r[0] : 0 }); }
    const T = (R.forme || []).map(t => String(t).trim()).filter(Boolean), cop = []; P.forme.forEach((id, i) => T.forEach((t, j) => { const g = giudica(t, M.get(id).t, sinonimi(M.get(id))); if (g) cop.push([g, i, j]); })); cop.sort((a, b) => b[0] - a[0]); const fi = new Map(), tj = new Set(); for (const [g, i, j] of cop) if (!fi.has(i) && !tj.has(j)) { fi.set(i, [g, T[j]]); tj.add(j); }
    P.forme.forEach((id, i) => { const r = fi.get(i); V.push({ id, che: 'forme', mia: r ? r[1] : '', giusta: M.get(id).t, ok: r ? r[0] : 0 }); });
    return { voci: V, piu: [...fatti.filter(f => !f.u).map(f => n(f.x[0]) + ' → ' + n(f.x[1])), ...T.filter((_, j) => !tj.has(j))] };
  }
  // fra 0 e 1, come le altre prove (docs/PADRONANZA.md); un collegamento inventato pesa quanto uno mancato, al massimo fino a zero
  const voto = r => (r.voci.length ? Math.max(0, Math.min(1, (r.voci.reduce((n, v) => n + v.ok, 0) - .25 * r.piu.length) / r.voci.length)) : 0);
  // per l'archivio degli errori: una domanda che si capisce anche senza il disegno
  function domanda(s, v, T) { const M = new Map(s.L.map(e => [e.id, e])), e = M.get(v.id), n = id => SC.nomeDi(M.get(id)), dove = T('Nello schema') + ' «' + s.n + '»'; if (v.che === 'frecce') return dove + ': ' + T('a che cosa è collegato') + ' «' + n(e.da) + '»?'; if (e.k === 'l') return typeof e.da === 'string' && typeof e.a === 'string' ? dove + ': ' + T('che cosa lega') + ' «' + n(e.da) + '» – «' + n(e.a) + '»?' : dove + ': ' + T('che parola sta sulla freccia?'); const vic = s.L.filter(l => l.k === 'l' && (l.da === e.id || l.a === e.id)).map(l => (l.da === e.id ? l.a : l.da)).filter(x => M.has(x) && M.get(x).t).slice(0, 4).map(n); if (e.su && M.has(e.su) && M.get(e.su).t && !vic.includes(n(e.su))) vic.unshift(n(e.su)); return dove + ': ' + (e.d ? T('che cosa succede nel') + ' ' + e.d + '?' : vic.length ? T('che cosa è collegato a') + ' ' + vic.map(x => '«' + x + '»').join(', ') + '?' : T('che cosa manca?')); }
  return { norm, numero, giudica, sinonimi, adatti, piano, quanti, bucato, valuta, voto, domanda };
});
