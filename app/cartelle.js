/* Le cartelle vere nel menu (docs/STRUTTURA.md, «Le cartelle vere»): il ramo Materiale di ogni esame, tirocinio, progetto, percorso,
   concorso e tesi mostra la cartella scelta, com'è sul computer.
   - Una cartella si legge quando si apre il suo ramo, e di nuovo quando si torna alla finestra. Niente viene copiato o indicizzato.
   - Rinomina, Sposta ed Elimina chiedono conferma con il percorso; il server ricontrolla (server/files.js). Elimina va nel Cestino.
   - Sul telefono le cartelle non ci sono: il ramo resta com'era. */
(() => {
const PI = window.PIANO, LV = window.LAVORI; if (!PI || !LV) return;
const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
const NSP = window.NS_PROFILE || (window.NS_PROFILE = {}), api = (n, b) => window.NS.api(n, b), ceProgramma = () => !!(window.NS && window.NS.api);
const pul = p => String(p || '').replace(/[\\/]+$/, ''), base = p => pul(p).split(/[\\/]/).pop(), su = p => pul(p).replace(/[\\/][^\\/]*$/, '') || '/';
const radice = () => pul((NSP.cartelle || {}).radice);
const intera = c => (!c ? '' : /^[/~]|^[A-Za-z]:/.test(c) ? pul(c) : radice() ? radice() + '/' + pul(c) : '');
const MAX = 200;
const letto = new Map(), quanti = new Map(), attesa = new Set();   // percorso → { ok, L } oppure { errore }
const dice = (t, a) => window.ALBERO && window.ALBERO.dice(t, a);
const ridisegna = () => { if (window.ALBERO) window.ALBERO.disegna(); window.dispatchEvent(new Event('cartelle')); };

/* ---------- quale cartella ---------- */
const eLavoro = k => LV.valido(k);
function voceDi(k) {
  if (!eLavoro(k)) { const v = window.DATI.voce(k); return v && { k, n: v.x.n, cartella: v.x.cartella || '', moduli: v.x.moduli || [], v }; }
  const a = (NSP.attivita || []).find(x => x.lavoro === k && x.cartella), l = PI.lavori.di(k);
  return l && { k, n: l.n, cartella: (((NSP.cartelleLavori || {})[k] || {}).cartella) || (a ? a.cartella : ''), moduli: [], lavoro: 1 };
}
// la cartella della voce e quelle dei moduli che stanno altrove (quelle dentro si vedono già come sottocartelle)
function cartelleDi(k) {
  const v = voceDi(k); if (!v) return []; const c = intera(v.cartella), o = c ? [{ dir: c, n: v.n }] : [];
  for (const m of v.moduli) { const d = intera(m.cartella); if (d && !(c && (d === c || d.startsWith(c + '/'))) && !o.some(x => x.dir === d)) o.push({ dir: d, n: m.n, modulo: 1 }); }
  return o;
}
async function scegli(k) {
  const v = voceDi(k); if (!v) return; const prima = intera(v.cartella), persa = prima && (letto.get(prima) || {}).errore === 'persa';
  if (!v.lavoro) await window.DATI.cartella(k, null, 'scegli'); else { const S = window.SCEGLICARTELLA, c = await S(persa ? radice() || '~' : prima || radice() || '~'); if (c) await collega(v, S.relativa(c, radice())); }
  // «Ritrova»: note, segni e preferiti seguono la cartella nel posto nuovo
  const ora = intera((voceDi(k) || {}).cartella); if (persa && ora && ora !== prima) segui(prima, ora);
  dopoScelta(k);
}
async function crea(k) {
  const v = voceDi(k); if (!v) return;
  if (!v.lavoro) { await window.DATI.cartella(k, null, 'crea'); dopoScelta(k); return; }
  try { const b = radice() || '~/Documents/Memoria', r = await api('setup/cartellaesame', { radice: b, nome: v.n, anno: 0 }); await collega(v, radice() ? r.cartella : b + '/' + r.cartella); dopoScelta(k); } catch (e) { dice(e.message || String(e)); }
}
async function collega(v, c) { try { const r = await api('setup/cartellalavoro', { id: v.k, cartella: c, n: v.n }); PI.nuovoProfilo(r.profilo); } catch (e) { dice(e.message || String(e)); } }
function dopoScelta(k) { letto.clear(); if (window.ALBERO) window.ALBERO.apri('v:' + k + '/materiale'); ridisegna(); const t = window.DATI.ultimo(); if (t && !eLavoro(k)) dice(t); }

/* ---------- che cosa c'è dentro ---------- */
const ordine = (a, b) => (b.dir - a.dir) || a.n.localeCompare(b.n, 'it', { numeric: true, sensitivity: 'base' });
async function leggi(dir) {
  if (attesa.has(dir)) return false; attesa.add(dir); let o;
  try { o = { L: (await api('fs/readdir', { path: dir })).filter(x => !x.name.startsWith('.')).map(x => ({ n: x.name, dir: !!x.isDirectory })).sort(ordine) }; }
  catch (e) { o = { errore: /ENOENT|ENOTDIR|non trovat/i.test((e.code || '') + ' ' + (e.message || '')) ? 'persa' : e.code === 'server_unavailable' ? 'spento' : 'chiusa' }; }
  attesa.delete(dir); const p = letto.get(dir), cambia = !p || JSON.stringify(p) !== JSON.stringify(o); letto.set(dir, o); return cambia;
}
const testo = (id, t) => ({ id, t, muto: 1 });
function figliDi(dir, k) {
  const o = letto.get(dir);
  if (!o) { leggi(dir).then(c => { if (c) ridisegna(); }); return [testo('t:' + dir, 'Leggo la cartella…')]; }
  if (o.errore === 'persa') return [testo('t:' + dir, 'Cartella non trovata: disco staccato o cartella spostata.'), { id: 'a:ritrova:' + dir, t: 'Ritrova', azione: 1, fai: () => scegli(k) }, { id: 'a:riprova:' + dir, t: 'Riprova', azione: 1, fai: () => { letto.delete(dir); ridisegna(); } }];
  if (o.errore) return [testo('t:' + dir, o.errore === 'spento' ? 'Memoria non risponde: chiudi e riapri l\'app.' : 'Questa cartella non si può leggere.'), { id: 'a:riprova:' + dir, t: 'Riprova', azione: 1, fai: () => { letto.delete(dir); ridisegna(); } }];
  if (!o.L.length) return [testo('t:' + dir, 'Cartella vuota')];
  const q = quanti.get(dir) || MAX, L = o.L.slice(0, q).map(x => nodo(dir + '/' + x.n, x.n, x.dir, k));
  if (o.L.length > q) L.push({ id: 'a:altri:' + dir, t: T('Mostra gli altri') + ' (' + (o.L.length - q) + ')', mio: 1, azione: 1, fai: () => { quanti.set(dir, q + MAX * 2); ridisegna(); } });
  return L;
}
const nodo = (p, n, dir, k) => Object.assign({ id: 'd:' + p, t: n, mio: 1, fs: p, dir: dir ? 1 : 0, di: k, pigro: 1, ico: dir ? 'cartella' : 'file' }, dir ? { figli: () => figliDi(p, k) } : { fai: () => apri(p) });
// i figli del ramo Materiale. Con un modulo: solo la sua cartella
function nodi(k, i) {
  const v = voceDi(k); if (!v) return [];
  if (i != null) { const m = v.moduli[i]; return m && m.cartella ? figliDi(intera(m.cartella), k) : []; }
  const C = cartelleDi(k), nuove = [{ id: 'a:scegli:' + k, t: 'Scegli una cartella', azione: 1, fai: () => scegli(k) }, { id: 'a:crea:' + k, t: 'Creane una', azione: 1, fai: () => crea(k) }];
  if (!C.length) return nuove;
  const prima = C[0].modulo ? [] : figliDi(C[0].dir, k), altre = C.filter(x => x.modulo).map(x => Object.assign(nodo(x.dir, x.n, true, k), { capo2: 1 }));
  return prima.concat(altre, C[0].modulo ? nuove : []);
}
function apri(p) { if (window.GUIDA) window.GUIDA.viewFile(p); }

/* ---------- le azioni ---------- */
// dopo uno spostamento note, dubbi, errori, flashcard e preferiti seguono il file
function segui(da, a) {
  const n = p => (typeof p !== 'string' ? p : p === da ? a : p.startsWith(da + '/') ? a + p.slice(da.length) : p);
  PI.applica(st => {
    for (const x of [...Object.values((st.lettura || {}).note || {}), ...Object.values(st.dubbi || {}), ...Object.values(st.weak || {}), ...Object.values(st.cards || {}).map(c => c && c.src)]) if (x && x.path) x.path = n(x.path);
    const F = (st.lettura || {}).file || {}; for (const p of Object.keys(F)) if (n(p) !== p) { F[n(p)] = F[p]; delete F[p]; }
  });
  if (window.GUIDA && window.GUIDA.segui) window.GUIDA.segui(n); if (window.PENNADATI) window.PENNADATI.segui(n);
}
async function rinomina(p, nome) {
  if (!nome || nome === base(p)) return;
  if (!await window.CHIEDI({ titolo: 'Cambiare nome sul computer?', percorsi: [['Adesso', p], ['Dopo', su(p) + '/' + nome]], si: 'Cambia nome' })) return;
  await prova(async () => { const r = await api('fs/rinomina', { path: p, nome, conferma: p }); segui(p, su(p) + '/' + r.nome); return T('Nome cambiato.'); }, [su(p)]);
}
async function doveIn(p) { const S = window.SCEGLICARTELLA, c = await S(su(p)); return c ? pul(c) : ''; }
async function sposta(p) {
  const d = await doveIn(p); if (!d) return;
  if (!await window.CHIEDI({ titolo: 'Spostare sul computer?', percorsi: [['Adesso', p], ['Dopo', d + '/' + base(p)]], si: 'Sposta' })) return;
  await prova(async () => { const r = await api('fs/sposta', { path: p, dove: d, conferma: p }); segui(p, d + '/' + r.nome); return T('Spostato.'); }, [su(p), d]);
}
async function copia(p) { const d = await doveIn(p); if (d) await prova(async () => { const r = await api('fs/copia', { path: p, dove: d }); return T('Copiato:') + ' ' + r.nome; }, [d]); }
async function elimina(p, dir) {
  if (!await window.CHIEDI({ titolo: dir ? 'Mettere nel Cestino questa cartella e tutto quello che c\'è dentro?' : 'Mettere nel Cestino questo file?', testo: 'È un file tuo, sul computer. Dal Cestino lo puoi riprendere finché non lo svuoti.', percorsi: [['Percorso', p]], si: 'Metti nel Cestino', pericolo: 1 })) return;
  await prova(async () => { await api('fs/cestina', { path: p, conferma: p }); return T('È nel Cestino.'); }, [su(p)]);
}
async function prova(f, dirs) { let t; try { t = await f(); } catch (e) { t = T(e.message || String(e)); } for (const d of dirs) await leggi(d); ridisegna(); dice(t); }
const argomenti = k => (eLavoro(k) || !(NSP.esami || {})[k] ? [] : window.ESAME.idsDi(k).filter(id => PI.E[id]).map(id => ({ t: PI.E[id].n, voci: PI.E[id].u.filter(u => u[2]).map(u => [u[2], u[0]]) })).filter(g => g.voci.length));
async function collegaArg(p, k) {
  const G = argomenti(k), c = cartelleDi(k)[0], nome = c && p.startsWith(c.dir + '/') ? p.slice(c.dir.length + 1) : base(p);
  const r = await window.CHIEDI({ titolo: 'Collega a un argomento', percorsi: [['File', p]], campi: [{ k: 'uid', t: 'Argomento', tipo: 'scelta', voci: G }], si: 'Collega' }); if (!r) return;
  const u = G.flatMap(g => g.voci).find(x => x[0] === r.uid); if (!u) return;
  PI.applica(st => { const s = st.schede[r.uid] = Object.assign({ file: '', pagine: '', esercizi: [], min: {}, nota: '' }, st.schede[r.uid]), L = s.file.split(' · ').filter(Boolean); if (!L.includes(nome)) L.push(nome); s.file = L.join(' · ').slice(0, 300); s.ts = Date.now(); });
  dice(T('Collegato a') + ' «' + u[1] + '».');
}
function vociMenu(n) {
  const L = n.dir ? [] : [['apri', 'Apri']];
  L.push(['mostra', /Mac/.test(navigator.platform || '') ? 'Mostra nel Finder' : 'Mostra nella cartella']);
  if (!n.dir && argomenti(n.di).length) L.push(['collega', 'Collega a un argomento']);
  L.push(['copia', 'Copia in…']); if (!n.capo2) L.push(['rinomina', 'Rinomina'], ['sposta', 'Sposta in…'], ['elimina', 'Elimina']);
  return L;
}
function azione(a, n) {
  if (a === 'apri') return apri(n.fs); if (a === 'collega') return collegaArg(n.fs, n.di); if (a === 'copia') return copia(n.fs); if (a === 'sposta') return sposta(n.fs); if (a === 'elimina') return elimina(n.fs, n.dir);
  if (a === 'mostra') return api('shell/open', { path: n.fs, reveal: true }).catch(e => dice(e.message || String(e)));
}

/* ---------- tornando alla finestra si riguarda ---------- */
let gira = false;
async function aggiorna() {
  if (gira || !ceProgramma() || !letto.size) return; gira = true; let c = false;
  try { const vis = new Set(window.ALBERO ? window.ALBERO.aperte() : []); for (const d of [...letto.keys()]) if (vis.has(d)) c = (await leggi(d)) || c; else letto.delete(d); } finally { gira = false; }
  if (c) ridisegna();
}
window.addEventListener('focus', () => aggiorna());
document.addEventListener('visibilitychange', () => { if (!document.hidden) aggiorna(); });
window.CARTELLE = { attive: ceProgramma, nodi, cartelleDi, intera, scegli, crea, leggi, letto: d => letto.get(d), aggiorna, vociMenu, azione, rinomina, segui, base, su };
})();
