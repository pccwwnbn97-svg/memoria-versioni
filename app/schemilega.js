/* Schemi legati allo studio (docs/STRUTTURA.md, «Schemi»): una forma porta a un argomento, un appunto, una parola, una pagina di un file,
   un altro schema; dal lettore «Nello schema»; foglietti e note diventano forme, e le forme foglietti; lo schema della sessione guidata.
   Un collegamento dice solo dove andare: se la cosa non c'è più lo dice, e la forma resta. */
(() => {
const SC = window.SCHEMI, TP = window.SCHEMITIPI, UI = window.SCHEMIUI, PI = window.PIANO, LAB = window.LAB; if (!SC || !TP || !UI || !PI || !LAB) return;
const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t), H = LAB.H, E = PI.E, dice = t => window.ALBERO && window.ALBERO.dice(T(t)), nid = UI.API.nid, tutti = () => PI.st.miei.schemi || {}, vivi = () => Object.entries(tutti()).filter(([, v]) => v && !v.via).sort((a, b) => (b[1].ts || 0) - (a[1].ts || 0));
const moduli = k => (E[k] && E[k].modSep ? Object.keys(E).filter(i => E[i].padre === k) : E[k] ? [k] : []), esami = () => [...new Set((PI.ORDER || []).map(k => (E[k] && E[k].padre) || k))].filter(k => E[k]), base = p => String(p).split(/[\\/]/).pop();
const note = () => Object.values((PI.st.lettura || {}).note || {}).filter(n => n && !n.via && n.path), testoNota = n => String(n.testo || n.t || (n.a && n.a.exact) || '').trim(), parole = () => Object.entries(PI.st.parole || {}).filter(([, v]) => v && !v.via), appunti = () => (window.MIEIUI ? window.MIEIUI.tutti() : []).filter(x => x.tipo === 'sc'), tavoli = () => (window.FOGLIETTI ? window.FOGLIETTI.vivi(((PI.st.fogli || {}).t) || {}) : []);
const CHE = { arg: 'Argomento', sc: 'Appunto', pa: 'Parola', pdf: 'Pagina di un file', sk: 'Schema', tb: 'Tabella' };

/* ---------- andare dove porta una forma ---------- */
function apri(al) {
  if (!al) return; UI.salvaOra(); if (al.t === 'sk') { if (!tutti()[al.id] || tutti()[al.id].via) return dice('Questo schema non c\'è più.'); UI.apri(al.id); }
  else if (al.t === 'arg') { const k = E[al.ex] ? al.ex : Object.keys(E).find(i => E[i].u.some(u => u[2] === al.id)); if (!k) return dice('Questo argomento non c\'è più.'); location.hash = window.LAVORI.href((E[k] && E[k].padre) || k, 'argomenti').slice(1); }
  else if (al.t === 'sc') { const v = (PI.st.miei.scritti || {})[al.id]; if (!v || v.via) return dice('Questo appunto non c\'è più.'); window.MIEIUI.apri('sc:' + al.id); }
  else if (al.t === 'pa') { const v = (PI.st.parole || {})[al.id]; if (!v || v.via) return dice('Questa parola non c\'è più.'); parola(v); }
  else if (al.t === 'tb') { const v = (PI.st.miei.tabelle || {})[al.id]; if (!v || v.via) return dice('Questa tabella non c\'è più.'); location.hash = 'tabelle/' + al.id; }
  else if (al.t === 'pdf') { if (!window.GUIDA || !window.GUIDA.desk || !window.GUIDA.desk() || !window.LEGGI) return dice('I file si aprono dal computer.'); window.LEGGI.apri(al.id, al.pag || 1); }
}
function parola(v) { window.CHIEDI({ titolo: 'Dalle tue parole', percorsi: [['Parola', v.p], ['Spiegazione', v.mia || v.def || '–']], si: 'Apri Le mie parole' }).then(r => { if (r) location.hash = 'parole'; }); }
async function scegli(ex) {
  const q = await window.CHIEDI({ titolo: 'Dove porta questa forma?', campi: [{ k: 't', t: 'A', tipo: 'scelta', voci: Object.entries(CHE) }], si: 'Continua' }); if (!q) return null; const t = q.t, A = UI.stato(); let V = [];
  if (t === 'arg') V = (ex && E[ex] ? [ex] : esami()).flatMap(k => moduli(k).flatMap(i => E[i].u.filter(u => u[2]).map(u => [i + '|' + u[2], (ex ? '' : E[k].n + ' › ') + u[0], 1]))); else if (t === 'sc') V = appunti().map(x => [x.id.slice(3), x.n, 1]); else if (t === 'pa') V = parole().map(([k, v]) => [k, v.p, 1]); else if (t === 'tb') V = Object.entries(PI.st.miei.tabelle || {}).filter(([, v]) => v && !v.via).map(([k, v]) => [k, v.n, 1]); else if (t === 'sk') V = vivi().filter(([k]) => !A || k !== A.id).map(([k, v]) => [k, v.n, 1]);
  else { const F = [...new Map(note().concat(Object.keys((PI.st.lettura || {}).file || {}).map(p => ({ path: p }))).map(n => [n.path, base(n.path)])).entries()], da = !!(window.SCEGLICARTELLA && window.GUIDA && window.GUIDA.desk && window.GUIDA.desk()); V = F.map(x => [x[0], x[1], 1]).concat(da ? [['?', T('Un altro file…'), 1]] : []); }
  if (!V.length) { dice('Qui non c\'è ancora niente da collegare.'); return null; }
  const r = await window.CHIEDI({ titolo: CHE[t], campi: [{ k: 'x', t: 'Quale', tipo: 'scelta', voci: V }, ...(t === 'pdf' ? [{ k: 'pag', t: 'Pagina', tipo: 'number', v: '1' }] : [])], si: 'Collega' }); if (!r || !r.x) return null; let id = r.x, n = (V.find(v => v[0] === id) || [])[1]; const o = { t };
  if (t === 'pdf') { if (id === '?') { const f = await window.SCEGLICARTELLA('~', { file: 1 }); if (!f || !f.file) return null; id = f.abs; n = base(id); } o.pag = Math.max(1, Math.round(+r.pag || 1)); } if (t === 'arg') { [o.ex, id] = id.split('|'); } return Object.assign(o, { id, n: n || '' });
}

/* ---------- mettere dentro uno schema: voci = [{ t, al, rami: [voci] }] ---------- */
function aggiungi(id, voci) {
  const A = UI.stato(), qui = A && A.id === id, s = qui ? A.s : SC.pulisci(tutti()[id]), nuovi = []; let L = s.L;
  const metti = (v, su) => { let n; if (s.auto) { const N = L.filter(TP.nodo), fila = TP.FILA.has(s.tipo), da = su || (N.length ? (fila ? N[N.length - 1] : N.find(e => !e.su) || N[0]).id : ''); let r = null; if (da) r = TP.cresce(Object.assign({}, s, { L }), da, !fila, nid); if (r && r.L) { L = r.L.map(e => (e.id === r.id ? Object.assign({}, e, { t: v.t }, v.al ? { al: v.al } : {}) : e)); n = r.id; } else if (r && r.vai && !(L.find(e => e.id === r.vai) || {}).t) { n = r.vai; L = L.map(e => (e.id === n ? Object.assign({}, e, { t: v.t }, v.al ? { al: v.al } : {}) : e)); } }
    if (!n) { const b = L.length ? SC.riquadro(L) : { x: 0, y: -40, w: 0, h: 0 }, i = nuovi.length, e = SC.adatta(Object.assign({ id: n = nid(), k: 'f', f: 'nota', x: i ? nuovi[0].x + (i % 4) * 200 : b.x, y: i ? nuovi[0].y + Math.floor(i / 4) * 160 : b.y + b.h + 40, w: v.t.length > 200 ? 320 : 180, h: 60, t: v.t }, v.al ? { al: v.al } : {}), UI.mis); nuovi.push(e); L = L.concat([e]); } for (const r of v.rami || []) metti(r, s.auto && !TP.FILA.has(s.tipo) ? n : ''); return n; };
  const V = voci.map(v => Object.assign({}, v, { t: String(v.t || '').trim().slice(0, SC.MAXT) })).filter(v => v.t); if (!V.length) return 0; const primo = V.map(v => metti(v)); if (L.length > SC.MAXEL) { dice('Questo schema è arrivato al limite: dividilo in due.'); return 0; }
  if (qui) UI.API.fai(L, { sel: primo }); else { s.L = s.auto ? TP.disponi(Object.assign({}, s, { L }), UI.mis) : L; s.ts = Date.now(); tutti()[id] = s; PI.save(); } return V.length;
}
// dal lettore: la frase scelta, con il file e la pagina
async function dalLettore(frase, al, ex) {
  const V = vivi().slice(0, 100), A = UI.stato(), r = await window.CHIEDI({ titolo: 'Metti nello schema', testo: '«' + frase.slice(0, 160) + (frase.length > 160 ? '…' : '') + '»', campi: [{ k: 'x', t: 'Quale', tipo: 'scelta', v: (A && A.id) || ultimo || '', voci: [['', 'Uno schema nuovo'], ...V.map(([k, v]) => [k, v.n, 1])] }, { k: 't', t: 'Che cosa scrivo nella forma', v: frase.slice(0, 200) }], si: 'Metti' }); if (!r) return;
  const id = r.x || UI.nuovo({ n: base(al.id).replace(/\.\w+$/, ''), ex: (E[ex] && E[ex].padre) || ex || '' }); ultimo = id; if (aggiungi(id, [{ t: r.t || frase, al }])) dice('Messo nello schema.');
}
let ultimo = '';
// foglietti: i mucchi diventano rami
function daTavolo(tav) { const M = window.FOGLIETTI.mucchi(PI.st.fogli, tav), v = ([, f]) => Object.assign({ t: f.t }, {}); return M.mucchi.filter(m => m.voci.length).map(m => (m.nome ? { t: m.nome, rami: m.voci.map(v) } : null)).filter(Boolean).concat(M.mucchi.filter(m => !m.nome).flatMap(m => m.voci.map(v)), M.sparsi.map(v)); }
function schemaDaTavolo(tav) { const t = PI.st.fogli.t[tav], V = daTavolo(tav); if (!V.length) return dice('Su questo tavolo non c\'è ancora niente.'); const s = TP.parti('ment', nid); s.L = s.L.map(e => (TP.nodo(e) ? Object.assign({}, e, { t: t.nome }) : e)); const id = UI.nuovo(Object.assign(s, { n: t.nome, ex: E[t.lav] || PI.lavori.di(t.lav) ? t.lav : '' })); aggiungi(id, V); UI.apri(id); }
async function portaDentro(A) {
  const N = new Map(); for (const n of note()) if (testoNota(n)) N.set(n.path, (N.get(n.path) || 0) + 1); const V = tavoli().map(([k, v]) => ['f|' + k, T('Foglietti') + ': ' + v.nome, 1]).concat([...N].map(([p, n]) => ['n|' + p, T('Note') + ': ' + base(p) + ' (' + n + ')', 1])); if (!V.length) return dice('Non ci sono ancora foglietti né note di lettura.');
  const r = await window.CHIEDI({ titolo: 'Che cosa porto nello schema?', testo: 'Foglietti e note restano dove sono: qui arriva una copia.', campi: [{ k: 'x', t: 'Da', tipo: 'scelta', voci: V }], si: 'Porta qui' }); if (!r || !r.x) return; const k = r.x.slice(2), gia = new Set(A.s.L.map(e => e.t)), L = r.x[0] === 'f' ? daTavolo(k) : note().filter(n => n.path === k && testoNota(n)).sort((a, b) => (a.pag || 0) - (b.pag || 0)).map(n => ({ t: testoNota(n).slice(0, 600), al: { t: 'pdf', id: k, n: base(k), pag: n.pag || 1 } })).filter(v => !gia.has(v.t)); if (aggiungi(A.id, L)) UI.API.vediTutto(); else dice('Non c\'è niente di nuovo da portare.');
}
async function inFoglietti(S) {
  const V = S.filter(e => e.k === 'f' && e.t); if (!V.length) return; const r = await window.CHIEDI({ titolo: 'Su quale tavolo?', testo: 'Le forme restano nello schema: sul tavolo arriva una copia.', campi: [{ k: 'x', t: 'Tavolo', tipo: 'scelta', voci: [['', 'Un tavolo nuovo'], ...tavoli().map(([k, v]) => [k, v.nome, 1])] }], si: 'Fanne foglietti' }); if (!r) return; const f = PI.st.fogli, ora = Date.now(); let tav = r.x; if (!tav) { tav = 't' + nid(); f.t[tav] = { nome: UI.stato().s.n, lav: '', ts: ora }; }
  const gia = new Set(window.FOGLIETTI.vivi(f.f, tav).map(([, v]) => v.t)); let n = gia.size, fatti = 0; for (const e of V) if (!gia.has(e.t)) { f.f['f' + nid()] = Object.assign({ tav, t: e.t.slice(0, 2000), m: '', ord: n++, chi: '', ts: ora }, e.al && e.al.t === 'pdf' ? { src: { nome: e.al.n, pag: e.al.pag || 0 } } : {}); fatti++; } PI.save(); dice(fatti ? 'Fatto: li trovi in Foglietti.' : 'Su quel tavolo c\'erano già.');
}

/* ---------- la sessione guidata: disegnare al posto delle tre caselle ---------- */
function sessione(S, nome, ex, uid) { let id = S.t.sk; if (!id || !tutti()[id] || tutti()[id].via) { const s = TP.parti('conc', nid); s.L = s.L.map(e => (TP.nodo(e) ? Object.assign({}, e, { t: nome }) : e)); id = UI.nuovo(Object.assign(s, { n: nome, ex: (E[ex] && E[ex].padre) || ex })); if (uid) tutti()[id].arg = { ex, id: uid, n: nome }; S.t.sk = id; } if (window.GUIDA.vw && window.GUIDA.vw.aperto()) window.GUIDA.vw.chiudi(); torna = id; UI.apri(id); return id; }
let torna = '';
const mini = id => { const v = tutti()[id]; return v && !v.via ? window.SCHEMIESCE.mostra(v) : ''; }, testo = id => { const v = tutti()[id]; return v && !v.via ? SC.testo(v) : ''; };

/* ---------- nell'editor ---------- */
(window.SCHEMIPIU = window.SCHEMIPIU || []).push({
  barra: A => (torna === A.id ? `<a class="btn sm" href="#sessione">← ${H(T('Torna alla sessione'))}</a>` : ''),
  foglio: () => `<div class="row"><button type="button" class="btn sm" data-sklg="dentro">${H(T('Porta qui foglietti o note'))}</button></div>`,
  scelta: (A, S) => { const f = S.filter(e => e.k === 'f'), e = S.length === 1 && f[0]; return (e ? `<div class="skr"><span class="skl">${H(T('Porta a'))}</span>${e.al ? `<span class="sklg"><button type="button" class="lnk" data-sklg="apri" translate="no">${H(e.al.n || T(CHE[e.al.t]))}${e.al.pag ? ', p. ' + e.al.pag : ''}</button> <button type="button" class="lnk small" data-sklg="togli">${H(T('Togli'))}</button></span>` : `<button type="button" class="btn sm" data-sklg="collega">${H(T('Collega a…'))}</button>`}</div>` : '') + (f.some(x => x.t) ? `<div class="row"><button type="button" class="btn sm" data-sklg="fogli">${H(T('Fanne foglietti'))}</button></div>` : ''); } });
document.addEventListener('click', async e => {
  const t = e.target.closest && e.target.closest('[data-sklg],[data-fgschema]'); if (!t) return; if (t.dataset.fgschema) return schemaDaTavolo(t.dataset.fgschema); const A = UI.stato(); if (!A) return; const k = t.dataset.sklg, S = UI.API.scelti(), x = S[0];
  if (k === 'dentro') portaDentro(A); else if (k === 'fogli') inFoglietti(S); else if (k === 'apri') apri(x.al); else if (k === 'togli') cambia(x.id, null); else if (k === 'collega') { const al = await scegli(A.s.ex); if (al && UI.stato() === A) cambia(x.id, al); }
});
const cambia = (id, al) => UI.API.fai(SC.cambia(UI.stato().s.L, new Set([id]), e => { const { al: via, ...r } = e; return al ? Object.assign(r, { al }) : r; }), { libero: 1 });
window.addEventListener('hashchange', () => { if (torna && /^#sessione/.test(location.hash) && window.GUIDA.render) { torna = ''; window.GUIDA.render(); } });
window.SCHEMILEGA = { apri, aggiungi, dalLettore, schemaDaTavolo, sessione, mini, testo };
})();
