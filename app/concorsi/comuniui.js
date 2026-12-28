/* Argomenti in comune (PLAN-10, punto 4), in cima alla scheda «Argomenti» del concorso. Logica in web/concorsi/comuni.js.
   - «Argomenti dal programma»: dal programma confermato del bando, con l'anteprima da spuntare; niente dal programma non confermato.
   - Proposte: argomenti simili di altri concorsi e degli esami, trovati confrontando le parole (senza IA). Con l'IA solo
     se la persona lo chiede: partono solo i titoli degli argomenti. Ogni proposta si conferma o si scarta.
   - Confermare = lo stesso argomento: quello del concorso prende il codice dell'altro (st.argFatti e le sessioni valgono
     per tutti e due), quindi si studia una volta. Le differenze di parole restano visibili. «Separa» lo rende di nuovo suo.
   - Flashcard, errori e note dell'altro esame o concorso su quell'argomento: si mostrano qui con un collegamento,
     solo se la persona lo sceglie; non si copiano.
   Nel concorso: dati.comuni[uid] = { lav, n, t (titolo dell'altro), mio (titolo qui), porta }, dati.comuniNo['mio|altro']. */
(() => {
const PI = window.PIANO, C = window.CONC_COMUNI, BA = window.CONC_BANDO, CU = window.CONCORSI_UI;
if (!PI || !C || !BA || !CU) return;
const { H, T } = CU;
const vista = {};
const lav = cid => (PI.lavori.di(cid) || {});
const mie = cid => (lav(cid).u || []).map(u => ({ uid: u[2], t: u[0] }));
// gli argomenti degli altri: concorsi (e progetti) e gli esami del piano, con il nome per riconoscerli
// un argomento già in comune fra più posti compare una volta sola: con il primo esame (o concorso) e tutti i nomi
function altre(cid) {
  const per = new Map(), E = PI.E || {}, mio = new Set(mie(cid).map(m => m.uid));
  const metti = (lav, n, u) => {
    if (!u || !u[2] || mio.has(u[2])) return;
    const x = per.get(u[2]);
    if (!x) per.set(u[2], { lav, n, uid: u[2], t: u[0], nomi: [n] });
    else if (!x.nomi.includes(n)) x.nomi.push(n);
  };
  for (const [k, e] of Object.entries(E)) if (!e.lavoro && k !== cid) for (const u of e.u || []) metti(k, e.n || k, u);
  for (const v of PI.lavori.tutti()) if (v.id !== cid) for (const u of v.u || []) metti(v.id, v.n, u);
  return [...per.values()].map(x => Object.assign(x, { n: x.nomi.join(', ') }));
}
// codici nel formato degli argomenti (web/argomenti.js): «a» e da 4 a 14 lettere o cifre
const nuovoUid = i => ('a' + Date.now().toString(36).slice(-7) + (i || 0).toString(36) + Math.random().toString(36).slice(2, 6)).slice(0, 15);
const hrefDi = k => (window.LAVORI && window.LAVORI.tipoDi(k) !== 'esame') ? window.LAVORI.href(k, 'argomenti') : '#esame/' + encodeURIComponent((PI.E[k] && PI.E[k].padre) || k) + '/argomenti';
const esiste = k => !!(PI.lavori.di(k) || (PI.E[k] && !PI.E[k].lavoro));
const quante = (lavId, uid) => {
  const w = Object.values(PI.st.weak || {}).filter(x => x && !x.del && x.ex === lavId && (x.uid === uid || x.arg === uid)).length;
  const f = Object.values(PI.st.cards || {}).filter(x => x && !x.del && x.ex === lavId && (x.uid === uid || x.arg === uid)).length;
  const n = Object.values(PI.st.notes || {}).filter(x => x && !x.del && (x.uid === uid || x.arg === uid)).length;
  return { errori: w, flashcard: f, note: n };
};

function render(box, cid) {
  const x = vista[cid] = vista[cid] || {}, D = CU.dati(cid), CM = D.comuni || {};
  const b = BA.pulisci(D.bando), prog = BA.valore(b, 'programma'), M = mie(cid);
  let h = `<section class="cncomuni" aria-labelledby="cncomh"><h3 class="exh" id="cncomh">${H(T('Argomenti dal programma'))}</h3>`;
  if (!prog) h += `<p class="small mut">${H(BA.pulisci(D.bando).campi.programma && BA.pulisci(D.bando).campi.programma.stato === 'proposta' ? T('Il programma c\'è nel bando ma è da controllare: confermalo nella scheda Bando.') : T('Quando il programma del bando è confermato, da qui diventa l\'elenco degli argomenti. Puoi anche scriverli a mano qui sotto.'))}</p>`;
  else {
    const nuovi = C.daProgramma(prog).filter(t => !M.some(m => C.norm(m.t) === C.norm(t)));
    if (!nuovi.length) h += `<p class="small mut">${H(T('Tutte le voci del programma confermato sono già fra gli argomenti.'))}</p>`;
    else h += `<form data-cnprog="${H(cid)}"><p class="small">${H(T('Voci del programma confermato non ancora fra gli argomenti:'))}</p><ul class="cnprog">${nuovi.map((t, i) => `<li><label><input type="checkbox" name="v" value="${i}" checked> ${H(t)}</label></li>`).join('')}</ul>
      <div class="row"><button class="btn pri" type="submit">${H(T('Aggiungi agli argomenti'))}</button></div></form>`;
  }
  // gli argomenti del concorso: si scrivono anche a mano; la spunta «fatto» è la stessa di tutta l'app
  h += `<h3 class="exh">${H(T('Argomenti'))}</h3>`;
  if (M.length) h += `<ol class="cnargs">${M.map(m => `<li><label><input type="checkbox" data-cnargok="${H(cid)}" data-u="${H(m.uid)}"${PI.argStato && PI.argStato(m.uid) ? ' checked' : ''}> ${H(m.t)}</label>${CM[m.uid] ? ' <span class="chip small">' + H(T('in comune')) + '</span>' : ''}${window.CONCORSI_NORME_UI && window.CONCORSI_NORME_UI.daRivedere(cid, m.uid).length ? ' <span class="chip small">' + H(T('Norma da ricontrollare')) + '</span>' : ''} <button type="button" class="linkbtn" data-cnargvia="${H(cid)}" data-u="${H(m.uid)}" aria-label="${H(T('Togli'))}: ${H(m.t)}">${H(T('Togli'))}</button></li>`).join('')}</ol>`;
  h += `<form class="row" data-cnargadd="${H(cid)}"><label class="small">${H(T('Nuovo argomento'))} <input name="t" maxlength="200" required></label><button class="btn" type="submit">${H(T('Aggiungi'))}</button></form>`;
  // in comune, confermati
  const conf = Object.entries(CM);
  h += `<h3 class="exh">${H(T('Argomenti in comune'))}</h3>`;
  if (conf.length) h += `<ul class="cncom">${conf.map(([uid, c]) => {
    const df = C.differenze(c.mio, c.t), q = c.porta && esiste(c.lav) ? quante(c.lav, uid) : null;
    return `<li><b>${H(c.mio)}</b> = <span>${H(c.t)}</span> <span class="small mut">(${H(c.n)})</span>
      ${df.soloA.length || df.soloB.length ? `<br><span class="small">${H(T('Differenze'))}: ${df.soloA.length ? H(T('qui in più')) + ' «' + H(df.soloA.join(' ')) + '»' : ''}${df.soloA.length && df.soloB.length ? '; ' : ''}${df.soloB.length ? H(T('nell\'altro in più')) + ' «' + H(df.soloB.join(' ')) + '»' : ''}</span>` : ''}
      ${esiste(c.lav) ? '' : `<br><span class="small mut">${H(T('L\'altro è stato eliminato: l\'argomento resta qui, con i suoi progressi.'))}</span>`}
      <br><span class="small">${H(T('Si studia una volta: quando è fatto, è fatto anche lì.'))}</span>
      ${esiste(c.lav) ? `<br><label class="small"><input type="checkbox" data-cnporta="${H(cid)}" data-u="${H(uid)}"${c.porta ? ' checked' : ''}> ${H(T('Mostra qui flashcard, errori e note che hai lì (collegati, non copiati)'))}</label>` : ''}
      ${q ? `<br><span class="small">${q.flashcard} ${H(T('flashcard'))} · ${q.errori} ${H(T('errori'))} · ${q.note} ${H(T('note'))} — <a href="${H(hrefDi(c.lav))}">${H(T('Apri in'))} ${H(c.n)}</a></span>` : ''}
      <br><button type="button" class="btn" data-cnsepara="${H(cid)}" data-u="${H(uid)}">${H(T('Separa'))}</button></li>`;
  }).join('')}</ul>`;
  else h += `<p class="small mut">${H(T('Nessuno, per ora.'))}</p>`;
  // proposte
  const P = C.proposte(M, altre(cid), D.comuniNo, CM).concat((x.ia || []).filter(p => !CM[p.con.uid] && !(D.comuniNo || {})[p.mio.uid + '|' + p.con.uid] && M.some(m => m.uid === p.mio.uid)).map(p => ({ mio: p.mio, con: [Object.assign({ ia: true }, p.con)] })));
  if (P.length) h += `<h4>${H(T('Forse in comune'))}</h4><p class="small mut">${H(T('Proposte trovate confrontando le parole dei titoli: decidi tu.'))}</p><ul class="cncomp">${P.map(p => p.con.map(a => `<li><b>${H(p.mio.t)}</b> ≈ ${H(a.t)} <span class="small mut">(${H(a.n)}${a.ia ? ' · ' + H(T('proposta dall\'IA')) : ''})</span>
    <button type="button" class="btn pri" data-cncomok="${H(cid)}" data-m="${H(p.mio.uid)}" data-a="${H(a.uid)}" data-l="${H(a.lav)}">${H(T('È lo stesso'))}</button>
    <button type="button" class="btn" data-cncomno="${H(cid)}" data-m="${H(p.mio.uid)}" data-a="${H(a.uid)}">${H(T('Non è lo stesso'))}</button></li>`).join('')).join('')}</ul>`;
  if (M.length && window.LAB && window.LAB.askJson && window.NS_INFO && window.NS_INFO.provider && window.NS_INFO.provider !== 'nessuna')
    h += `<div class="row"><button type="button" class="btn" data-cncomia="${H(cid)}">${H(T('Cerca altri collegamenti con l\'IA'))}</button><span class="small mut" role="status" data-cncomiamsg>${H(x.iaMsg || '')}</span></div>`;
  box.innerHTML = h + '</section>';
}
const ridisegna = () => { if (window.PAGINA_LAVORO) window.PAGINA_LAVORO.render(); };
function unisci(cid, mioUid, altroUid, altroLav) {
  const v = lav(cid), A = altre(cid).find(a => a.uid === altroUid && a.lav === altroLav); if (!A) return;
  const u = (v.u || []).map(t => t[2] === mioUid ? [t[0], t[1], altroUid] : t);
  const d = CU.dati(cid); d.comuni = Object.assign({}, d.comuni, { [altroUid]: { lav: A.lav, n: A.n, t: A.t, mio: (v.u.find(t => t[2] === mioUid) || [A.t])[0], porta: false } });
  // i progressi di quello del concorso valgono per quello comune
  PI.applica(st => { if (st.argFatti && st.argFatti[mioUid] === true && st.argFatti[altroUid] == null) st.argFatti[altroUid] = true; });
  PI.lavori.cambia(cid, { u, dati: d }); ridisegna();
}
document.addEventListener('submit', e => {
  const g = e.target.closest && e.target.closest('[data-cnargadd]');
  if (g) { e.preventDefault(); const cid = g.dataset.cnargadd, t = g.elements.t.value.trim(); if (!t) return; PI.lavori.cambia(cid, { u: (lav(cid).u || []).concat([[t.slice(0, 200), '', nuovoUid(0)]]) }); ridisegna(); const n = document.querySelector('[data-cnargadd] input'); if (n) n.focus(); return; }
  const f = e.target.closest && e.target.closest('[data-cnprog]'); if (!f) return;
  e.preventDefault();
  const cid = f.dataset.cnprog, D = CU.dati(cid), prog = BA.valore(BA.pulisci(D.bando), 'programma'); if (!prog) return;
  const M = mie(cid), nuovi = C.daProgramma(prog).filter(t => !M.some(m => C.norm(m.t) === C.norm(t)));
  const scelti = [...f.querySelectorAll('[name=v]:checked')].map(c => nuovi[+c.value]).filter(Boolean);
  if (!scelti.length) return;
  const u = (lav(cid).u || []).concat(scelti.map((t, i) => [t, T('Programma del bando'), nuovoUid(i)]));
  PI.lavori.cambia(cid, { u }); ridisegna();
});
document.addEventListener('change', e => {
  const k = e.target.closest && e.target.closest('[data-cnargok]');
  if (k) { const u = k.dataset.u, v = k.checked; PI.applica(st => { st.argFatti[u] = v; }); ridisegna(); return; }
  const c = e.target.closest && e.target.closest('[data-cnporta]'); if (!c) return;
  const cid = c.dataset.cnporta, d = CU.dati(cid);
  if (d.comuni && d.comuni[c.dataset.u]) { d.comuni[c.dataset.u].porta = c.checked; PI.lavori.salvaDati(cid, d); ridisegna(); }
});
document.addEventListener('click', async e => {
  const q = s => e.target.closest && e.target.closest(s);
  let el;
  if ((el = q('[data-cnargvia]'))) {
    const cid = el.dataset.cnargvia, u = el.dataset.u, m = mie(cid).find(x => x.uid === u); if (!m) return;
    if (!confirm(T('Togliere «#» dagli argomenti di questo concorso? I progressi restano nello storico.').replace('#', m.t))) return;
    const d = CU.dati(cid); if (d.comuni) delete d.comuni[u];
    PI.lavori.cambia(cid, { u: (lav(cid).u || []).filter(t => t[2] !== u), dati: d }); ridisegna(); return;
  }
  if ((el = q('[data-cncomok]'))) { unisci(el.dataset.cncomok, el.dataset.m, el.dataset.a, el.dataset.l); return; }
  if ((el = q('[data-cncomno]'))) { const cid = el.dataset.cncomno, d = CU.dati(cid); d.comuniNo = Object.assign({}, d.comuniNo, { [el.dataset.m + '|' + el.dataset.a]: true }); PI.lavori.salvaDati(cid, d); ridisegna(); return; }
  if ((el = q('[data-cnsepara]'))) {
    const cid = el.dataset.cnsepara, uid = el.dataset.u, d = CU.dati(cid), c = (d.comuni || {})[uid]; if (!c) return;
    const nu = nuovoUid(), u = (lav(cid).u || []).map(t => t[2] === uid ? [c.mio || t[0], t[1], nu] : t);
    delete d.comuni[uid]; d.comuniNo = Object.assign({}, d.comuniNo, { [nu + '|' + uid]: true });
    PI.lavori.cambia(cid, { u, dati: d }); ridisegna(); return;
  }
  if ((el = q('[data-cncomia]'))) {
    const cid = el.dataset.cncomia, x = vista[cid] = vista[cid] || {}, M = mie(cid), A = altre(cid).slice(0, 400);
    const servizio = (window.NS_INFO && (window.NS_INFO.label || window.NS_INFO.provider)) || T('il servizio di IA');
    if (!confirm(T('Partono verso # solo i titoli degli argomenti di questo concorso e degli altri (#). Nient\'altro. Continuare?').replace('#', servizio).replace('#', M.length + A.length))) return;
    x.iaMsg = T('Sto chiedendo…'); ridisegna();
    try { const r = await window.LAB.askJson(C.promptIA(M, A)); x.ia = C.daIA(r, M, A); x.iaMsg = x.ia.length ? T('Proposte dell\'IA: #. Controllale una per una.').replace('#', x.ia.length) : T('L\'IA non ha trovato altri collegamenti.'); }
    catch (er) { x.iaMsg = T('L\'IA non ha risposto: restano le proposte trovate confrontando le parole.'); }
    ridisegna();
  }
});
window.CONCORSI_COMUNI_UI = { render, altre, unisci };
})();
