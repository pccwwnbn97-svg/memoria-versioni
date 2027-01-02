/* Conversazioni nella pagina (dati in web/chatdati.js, logica in web/chat.js): l'elenco con la ricerca nel testo, la scheda dentro ogni esame,
   progetto, percorso o tesi, il ramo del menu, la proposta di dove mettere quelle di prima. Niente si sposta senza conferma. */
(() => {
const LAB = window.LAB, CV = window.CONVERSAZIONI, CT = window.CHAT, PI = window.PIANO, LV = window.LAVORI; if (!LAB || !CV || !CT || !PI) return;
const H = LAB.H, T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t), $ = id => document.getElementById(id), G = () => window.GUIDA;
/* ---------- le case: esami, attività, progetti, percorsi, tesi ---------- */
function case_() { const D = (window.DATI ? window.DATI.voci() : []).map(v => ({ k: v.k, n: v.x.n, u: uds(v.k).map(u => u.n) })); return [['Esami', D], ['Progetti, percorsi e tesi', LV ? PI.lavori.tutti().map(v => ({ k: v.id, n: v.n, u: (v.u || []).map(u => u[0]) })) : []]].filter(x => x[1].length); }
const nome = k => { if (!k) return ''; const v = window.DATI && window.DATI.voce(k); if (v) return v.x.n; const l = PI.lavori.di(k); return l ? l.n : ((PI.E || {})[k] || {}).n || ''; };
const uds = k => (window.ESAME ? window.ESAME.idsDi(k) : []).concat(PI.lavori.di(k) ? [k] : []).flatMap(id => (((PI.E || {})[id] || {}).u || []).filter(u => u && u[2]).map(u => ({ id: u[2], n: u[0], ex: id })));
const scelteCase = () => [['', 'Conversazioni (senza un posto)']].concat(case_().map(([t, L]) => ({ t: T(t), voci: L.map(x => [x.k, x.n]) })));
const giorno = at => { const d = new Date(at); return isNaN(d) ? '' : d.toLocaleDateString((window.I18N && window.I18N.lingua) || 'it', { day: 'numeric', month: 'short', year: 'numeric' }); };
const indirizzo = k => (!k ? '#conversazioni' : PI.lavori.di(k) ? LV.href(k, 'conversazioni') : window.ESAME.href(k, 'conversazioni'));

/* ---------- elenco ---------- */
const riga = (v, o, testo) => `<li data-cv="${H(v.id)}"><div class="cvr"><button type="button" class="cvt" data-cva="apri:${H(v.id)}"><b translate="no">${v.fis ? '<span aria-hidden="true">★ </span>' : ''}${H(v.t || T('Conversazione'))}</b><span class="small mut">${!o.ex ? `<span translate="no">${H(nome(v.ex))}</span>${nome(v.ex) ? ' · ' : ''}` : ''}${H(giorno(v.at))} · ${v.n} ${H(T(v.n === 1 ? 'messaggio' : 'messaggi'))}</span>${testo ? `<span class="small cvx" translate="no">${H(testo)}</span>` : ''}</button>
  <details class="cvm"><summary aria-label="${H(T('Altro su questa conversazione'))}">${H(T('Altro'))}</summary><div class="row"><button type="button" class="btn sm" data-cva="menu:${H(v.id)}">${H(T('Titolo e posto'))}</button><button type="button" class="btn sm" data-cva="fissa:${H(v.id)}">${H(T(v.fis ? 'Non tenere in cima' : 'Tieni in cima'))}</button><button type="button" class="btn sm" data-cva="archivia:${H(v.id)}">${H(T(v.arc ? 'Togli dall\'archivio' : 'Archivia'))}</button><button type="button" class="btn sm" data-condividi="ch:${H(v.id)}">${H(T('Condividi'))}</button><button type="button" class="btn sm" data-cva="elimina:${H(v.id)}">${H(T('Elimina'))}</button></div></details></div></li>`;
const stati = new WeakMap();
function disegna(b, o) {
  const s = stati.get(b) || { q: '', casa: '*', arc: false, quanti: 50 }; stati.set(b, Object.assign(s, { ex: o.ex || '' }));
  if (!b.querySelector('.cvl') || b.dataset.cvex !== (o.ex || '')) { b.dataset.cvex = o.ex || ''; b.innerHTML = `<div data-cvprop></div><div class="row cvtesta"><label class="small cvq">${H(T('Cerca nel testo'))}<input type="search" data-cvq maxlength="200"></label>${o.ex ? '' : `<label class="small">${H(T('Dove'))}<select data-cvdove></select></label>`}<label class="small cvar"><input type="checkbox" data-cvarc> ${H(T('Mostra anche l\'archivio'))}</label><button type="button" class="btn" data-cva="nuova:${H(o.ex || '')}">${H(T('Nuova conversazione'))}</button></div><ul class="cvl"></ul><div class="row" data-cvpiu></div><p class="msg small" data-cvdice aria-live="polite"></p>`; }
  const sel = b.querySelector('[data-cvdove]'); if (sel && document.activeElement !== sel) sel.innerHTML = `<option value="*">${H(T('Tutte'))}</option><option value="">${H(T('Senza un posto'))}</option>${case_().map(([t, L]) => { const P = L.filter(x => CV.voci().some(v => v.ex === x.k)); return P.length ? `<optgroup label="${H(T(t))}">${P.map(x => `<option value="${H(x.k)}" translate="no">${H(x.n)}</option>`).join('')}</optgroup>` : ''; }).join('')}`, sel.value = s.casa, sel.value !== s.casa && (sel.value = s.casa = '*');
  righe(b, s); if (!o.ex) proposta(b.querySelector('[data-cvprop]'));
}
let giro = 0;
async function righe(b, s) {
  const mio = s.giro = ++giro, ul = b.querySelector('.cvl'), piu = b.querySelector('[data-cvpiu]'); let V = CV.voci().filter(v => (s.arc || !v.arc) && (s.ex ? v.ex === s.ex : s.casa === '*' || (s.casa ? v.ex === s.casa : !nome(v.ex))));
  const aperti = new Set([...ul.querySelectorAll('details[open]')].map(d => d.closest('[data-cv]').dataset.cv)), att = document.activeElement, fu = ul.contains(att) ? att.dataset.cva || '' : '';
  const X = new Map(); if (s.q) { const P = []; for (const v of V) { const c = await CV.leggi(v.id).catch(() => null); if (s.giro !== mio) return; const r = CT.trova(v, c, s.q); if (r) { P.push(v); X.set(v.id, r.testo); } } V = P; }
  ul.innerHTML = V.slice(0, s.quanti).map(v => riga(v, s, X.get(v.id))).join('') || `<li class="mut">${H(T(!CV.pronto() ? 'Un momento…' : s.q ? 'Nessuna conversazione con queste parole.' : 'Ancora nessuna conversazione.'))}</li>`;
  for (const d of ul.querySelectorAll('[data-cv]')) if (aperti.has(d.dataset.cv)) d.querySelector('details').open = true; if (fu) { const f = [...ul.querySelectorAll('[data-cva]')].find(x => x.dataset.cva === fu); if (f) f.focus({ preventScroll: true }); }
  piu.innerHTML = V.length > s.quanti ? `<button type="button" class="btn" data-cva="altre:">${H(T('Mostra gli altri'))} (${V.length - s.quanti})</button>` : '';
}
const box = e => e.target.closest && e.target.closest('[data-cvex]');
let tq = 0; document.addEventListener('input', e => { if (!e.target.dataset || e.target.dataset.cvq == null) return; const b = box(e), s = stati.get(b); clearTimeout(tq); tq = setTimeout(() => { s.q = e.target.value.trim(); s.quanti = 50; righe(b, s); }, 250); });
document.addEventListener('change', e => { const d = e.target.dataset || {}; if (d.cvdove == null && d.cvarc == null) return; const b = box(e), s = stati.get(b); if (d.cvdove != null) s.casa = e.target.value; else s.arc = e.target.checked; righe(b, s); });

/* ---------- la proposta: dove mettere quelle senza un posto ---------- */
let P = null, annulla = null;
async function cercaPosti() { if (P) return; P = []; const L = case_().flatMap(x => x[1]); for (const v of CV.voci()) { if (v.ex || v.no || v.arc) continue; const k = CT.proponi(v, await CV.leggi(v.id).catch(() => null), L); if (k) P.push([v.id, k]); } }
async function proposta(b) {
  if (!CV.pronto()) return; await cercaPosti(); const L = P.filter(([id]) => { const v = CV.voce(id); return v && !v.ex && !v.no; });
  if (annulla) { b.innerHTML = `<div class="card cvp" role="status"><p>${H(T('Fatto: ogni conversazione è al suo posto.'))}</p><button type="button" class="btn" data-cva="annulla:">${H(T('Annulla'))}</button></div>`; return; }
  if (!L.length) { b.innerHTML = ''; return; } if (b.querySelector('form') && +b.querySelector('form').dataset.n === L.length) return;
  const C = scelteCase().slice(1).map(g => `<optgroup label="${H(g.t)}">${g.voci.map(([k, n]) => `<option value="${H(k)}">${H(n)}</option>`).join('')}</optgroup>`).join('');
  b.innerHTML = `<form class="card cvp" data-cvposti data-n="${L.length}"><h3>${H(T('Conversazioni da mettere al loro posto'))}</h3><p class="small">${H(T('Dalle parole che contengono sembrano di questi esami o progetti. Guarda, cambia se serve, e decidi tu: finché non confermi non si sposta niente.'))}</p><ul class="cvpl">${L.map(([id]) => `<li><label><input type="checkbox" name="s" value="${H(id)}" checked> <span translate="no">${H(CV.voce(id).t)}</span></label><select name="d" translate="no" aria-label="${H(T('Dove'))}">${C}</select></li>`).join('')}</ul><div class="row"><button type="submit" class="btn pri">${H(T('Metti al loro posto'))}</button><button type="button" class="btn" data-cva="lascia:">${H(T('Lasciale dove sono'))}</button></div></form>`;
  [...b.querySelectorAll('select')].forEach((x, i) => { x.value = L[i][1]; });
}
document.addEventListener('submit', async e => { const f = e.target.closest && e.target.closest('[data-cvposti]'); if (!f) return; e.preventDefault(); const M = [...f.querySelectorAll('li')].map(li => [li.querySelector('input'), li.querySelector('select').value]).filter(([c]) => c.checked).map(([c, k]) => [c.value, k]); annulla = M.map(([id]) => id); for (const [id, k] of M) CV.cambia(id, { ex: k }); if (!M.length) { annulla = null; for (const [id] of P) CV.cambia(id, { no: 1 }); } });

/* ---------- azioni ---------- */
async function menu(id) { const v = CV.voce(id); if (!v) return; const r = await window.CHIEDI({ titolo: 'Titolo e posto', campi: [{ k: 't', t: 'Titolo', v: v.t, max: 160 }, { k: 'ex', t: 'Dove sta', tipo: 'scelta', voci: scelteCase(), v: nome(v.ex) ? v.ex : '' }], si: 'Salva', controlla: x => (x.t ? '' : 'Scrivi un titolo.') }); if (r) CV.cambia(id, { t: r.t, mio: r.t !== v.t ? 1 : v.mio, ex: r.ex }); }
async function argomento(id, i) {
  const v = CV.voce(id), c = CV.corpo(id); if (!v || !c || !c.m[i]) return; const A = case_().flatMap(x => x[1]).filter(x => !nome(v.ex) || x.k === v.ex).map(x => ({ t: x.n, voci: uds(x.k).map(u => [u.ex + '|' + u.id, u.n]) })).filter(x => x.voci.length), m = c.m[i];
  if (!A.length) { await window.CHIEDI({ titolo: 'Nessun argomento', testo: 'Qui non ci sono ancora argomenti a cui collegarla. Sposta la conversazione in un esame che ne ha, oppure aggiungili.', si: 'Ho capito', no: 'Chiudi' }); return; }
  const r = await window.CHIEDI({ titolo: 'Collega a un argomento', testo: 'La ritrovi nella pagina dell\'esame, sotto gli argomenti.', campi: [{ k: 'a', t: 'Argomento', tipo: 'scelta', voci: [['', 'Nessuno']].concat(A), v: m.arg ? m.arg.ex + '|' + m.arg.id : A[0].voci[0][0] }], si: 'Salva' }); if (!r) return;
  const [ex, uid] = r.a.split('|'), u = r.a && A.flatMap(x => x.voci).find(x => x[0] === r.a); if (u) m.arg = { ex, id: uid, n: u[1] }; else delete m.arg; const o = {}; for (const x of c.m) if (x.arg) o[x.arg.id] = x.arg.n; await CV.cambia(id, { arg: o }); await CV.salva(id); if (G()) G().chatRender();
}
const collegate = k => { const U = uds(k), L = U.map(u => [u, CV.voci().filter(v => v.arg && v.arg[u.id])]).filter(x => x[1].length); return L.length ? `<h3 class="exh">${H(T('Conversazioni collegate'))}</h3><ul class="cvcol">${L.map(([u, V]) => `<li><span translate="no">${H(u.n)}</span>: ${V.map(v => `<button type="button" class="lnk" data-cva="apri:${H(v.id)}" translate="no">${H(v.t)}</button>`).join(', ')}</li>`).join('')}</ul>` : ''; };
function nuova(ex) { if (!G()) return; G().chatNuova(ex); G().chatToggle(true); }
document.addEventListener('click', async e => {
  const b = e.target.closest && e.target.closest('[data-cva]'); if (!b) return; const s = b.dataset.cva, i = s.indexOf(':'), a = s.slice(0, i), id = s.slice(i + 1), v = CV.voce(id);
  if (a === 'apri') { if (G()) G().apriChat(id); } else if (a === 'nuova') nuova(id); else if (a === 'menu') menu(id);
  else if (a === 'fissa' && v) CV.cambia(id, { fis: v.fis ? 0 : 1 }); else if (a === 'archivia' && v) CV.cambia(id, { arc: v.arc ? 0 : 1 });
  else if (a === 'altre') { const q = box(e), x = stati.get(q); x.quanti += 100; righe(q, x); } else if (a === 'lascia') { for (const [y] of P || []) if (CV.voce(y) && !CV.voce(y).ex) CV.cambia(y, { no: 1 }); }
  else if (a === 'annulla') { const L = annulla || []; annulla = null; for (const y of L) CV.cambia(y, { ex: '' }); }
  else if (a === 'elimina' && v && await window.CHIEDI({ titolo: 'Eliminare questa conversazione?', testo: v.t, percorsi: [], si: 'Elimina', pericolo: 1 })) { CV.elimina(id); }
});

/* ---------- pagina, schede, menu ---------- */
LAB.show_conversazioni = () => { const b = $('cvBox'); if (b) disegna(b, {}); };
window.addEventListener('hashchange', () => { if (!/^#conversazioni/.test(location.hash)) annulla = null; });
const PL = window.PAGINA_LAVORO, scheda = (pan, k) => { pan.innerHTML = '<div></div>'; disegna(pan.firstChild, { ex: k }); };
const haScheda = k => CV.di(k).length > 0 || CV.voci().some(v => v.ex === k) || (!CV.pronto() && /\/conversazioni$/.test(location.hash));
const nodi = k => CV.di(k).slice(0, 40).map(v => ({ id: 'cv:' + v.id, t: v.t || T('Conversazione'), mio: 1, ico: 'chat', fai: () => G() && G().apriChat(v.id) })).concat(CV.di(k).length > 40 ? [{ id: 'cv:altre:' + k, t: T('Mostra gli altri'), mio: 1, azione: 1, fai: () => { location.hash = indirizzo(k).slice(1); } }] : []);
let firma = null, tm = 0;
window.addEventListener('chat-elenco', () => { clearTimeout(tm); tm = setTimeout(() => {
  for (const b of document.querySelectorAll('[data-cvex]')) if (b.isConnected && !b.closest('[hidden]')) disegna(b, { ex: b.dataset.cvex });
  const f = CV.voci().map(v => v.id + v.t + v.ex + (v.fis || 0) + (v.arc || 0) + Object.keys(v.arg || {}).join()).join('|'); if (f === firma) return; firma = f;
  if (window.ESAME && window.ESAME.schedeNuove) window.ESAME.schedeNuove(); const a = $('exCol'); if (a) a.innerHTML = collegate(a.dataset.ex); if (window.ALBERO) window.ALBERO.disegna();
}, 60); });
window.CHATUI = { nome, disegna, scheda, haScheda, nodi, argomento, collegate, indirizzo, uds, case_, menu, riproponi: () => { P = null; } };
if (PL && PL.registra) for (const t of ['progetto', 'percorso', 'tesi', 'concorso', 'leggero']) PL.registra(t, 'conversazioni', scheda);
/* ---------- il file per il telefono: le conversazioni solo se lo scegli, ogni volta ---------- */
function casella() { for (const b of document.querySelectorAll('[data-porta="scarica"]')) { if (b.closest('[data-porta-box]')) continue; const r = b.closest('.row'); if (!r || r.parentNode.querySelector('.cv-porta')) continue; const p = document.createElement('p'); p.className = 'small cv-porta'; p.innerHTML = `<label><input type="checkbox" data-chat-tel> ${H(T('Porta anche le conversazioni con l\'IA'))}</label>`; r.after(p); } }
window.addEventListener('hashchange', () => setTimeout(() => { if (document.defaultView) casella(); }, 0)); setTimeout(() => { if (document.defaultView) casella(); }, 0);
if (/^#conversazioni/.test(location.hash)) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', LAB.show_conversazioni); else LAB.show_conversazioni(); }
})();
