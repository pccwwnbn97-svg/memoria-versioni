/* Scheda «Norme» del concorso (PLAN-10, punto 10). Logica in web/concorsi/norme.js.
   - Solo fonti ufficiali (Normattiva, Gazzetta Ufficiale, EUR-Lex), che apri tu: l'app non legge le pagine da sola
     e non prende mai il testo di una norma dall'IA. Incolli il testo; l'app confronta, e cambia solo se confermi.
   - Collegamenti a un argomento, una flashcard o una nota del giorno; dopo 6 mesi «Da ricontrollare».
   - La data a cui valgono le norme del concorso: dal bando confermato o scritta e confermata da te. */
(() => {
const PI = window.PIANO, N = window.CONC_NORME, CU = window.CONCORSI_UI, BA = window.CONC_BANDO;
if (!PI || !N || !CU) return;
const { H, T, itD } = CU;
const vista = {};
const norme = cid => N.pulisci(CU.dati(cid).norme);
const ridisegna = () => { if (window.PAGINA_LAVORO) window.PAGINA_LAVORO.render(); };
const nuovoId = () => 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const rif = cid => { const b = BA ? BA.pulisci(CU.dati(cid).bando) : null; return N.riferimento(b ? BA.valore(b, 'norme') : null, CU.dati(cid)); };
const salva = (cid, n) => CU.cambia(cid, d => { d.norme = N.pulisci((d.norme || []).map(x => x.id === n.id ? n : x)); });
const fonteN = n => N.FONTI[n.fonte] ? N.FONTI[n.fonte].n : '';
const apri = n => n.url || (N.FONTI[n.fonte] || N.FONTI.normattiva).url;
// i collegamenti possibili: argomenti del concorso, sue flashcard, note del giorno
function scelte(cid) {
  const A = ((PI.lavori.di(cid) || {}).u || []).map(u => ({ t: 'arg', id: u[2], n: u[0] }));
  const C = Object.entries(PI.st.cards || {}).filter(([, c]) => c && c.ex === cid).slice(0, 200).map(([k, c]) => ({ t: 'card', id: k, n: String(c.q).slice(0, 80) }));
  const Nn = Object.keys(PI.st.notes || {}).filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort().reverse().slice(0, 60).map(d => ({ t: 'nota', id: d, n: itD(d) + ' · ' + String(PI.st.notes[d]).slice(0, 50) }));
  return A.concat(C, Nn);
}
const TIPOL = { arg: 'Argomento', card: 'Flashcard', nota: 'Nota del giorno' };
function nomeLink(cid, l) { const x = scelte(cid).find(s => s.t === l.t && s.id === l.id); return T(TIPOL[l.t]) + ': ' + (x ? x.n : T('non c\'è più')); }
const segno = s => s.s === '-' ? `<del>${H(s.t)}</del>` : s.s === '+' ? `<ins>${H(s.t)}</ins>` : H(s.t);
const STATO = { ok: 'Controllata', daricontrollare: 'Da ricontrollare', dacontrollare: 'Da controllare', abrogata: 'Abrogata secondo la fonte' };

function scheda(pan, cid) {
  const x = vista[cid] = vista[cid] || {}, oggi = PI.today(), R = rif(cid), L = norme(cid);
  let h = `<p class="small">${H(T('Il testo delle norme viene solo dalle fonti ufficiali che apri tu: l\'app non lo legge da sola e non lo prende mai dall\'IA.'))} `
    + Object.values(N.FONTI).map(f => `<a href="${H(f.url)}" target="_blank" rel="noopener noreferrer">${H(f.n)}</a>`).join(' · ') + '</p>';
  // la data delle norme del concorso
  h += `<div class="excard cnnal"><span class="lbl">${H(T('Norme valide alla data'))}</span>`;
  if (R && !x.cambiaData) h += `<b>${H(itD(R.d))}</b> <span class="small mut">${H(T(R.da === 'bando' ? 'dal bando, confermato' : 'confermata da te'))}</span>${R.da === 'mano' ? ` <button type="button" class="linkbtn" data-cnnalcambia="${H(cid)}">${H(T('Cambia'))}</button>` : ''}`;
  else h += `<p class="small">${H(T('Il bando non la dice o non è confermata. Se la conosci (per esempio da un avviso), scrivila e confermala.'))}</p>
      <form class="row" data-cnnal="${H(cid)}"><label class="small">${H(T('Data'))} <input type="date" name="d" required></label><button class="btn" type="submit">${H(T('Confermo questa data'))}</button></form>`;
  h += '</div>';
  // aggiungi
  h += `<details class="cnnadd"${L.length ? '' : ' open'}><summary>${H(T('Aggiungi una norma'))}</summary><form data-cnnadd="${H(cid)}">
    <label class="small">${H(T('Estremi'))} <input name="estremi" required maxlength="200" placeholder="${H(T('Es. d.lgs. 30 marzo 2001, n. 165, art. 35'))}"></label>
    <label class="small">${H(T('Link alla fonte ufficiale (facoltativo)'))} <input name="url" type="url" maxlength="600" placeholder="https://www.normattiva.it/…"></label>
    <label class="small">${H(T('Testo, incollato dalla fonte (facoltativo)'))} <textarea name="testo" rows="4" maxlength="20000"></textarea></label>
    <button class="btn" type="submit">${H(T('Aggiungi'))}</button> <span class="small msg" data-cnnaddmsg aria-live="polite"></span></form></details>`;
  if (!L.length) { pan.innerHTML = h; return; }
  h += '<ul class="cnnorme">' + L.map(n => {
    const s = N.stato(n, oggi), y = (x.n || {})[n.id] || {};
    let li = `<li class="excard cnnorma" data-s="${s}"><b>${H(n.estremi)}</b> <span class="chip small">${H(T(STATO[s]))}</span>`;
    li += `<p class="small mut">${n.controllo ? H(T('Ultimo controllo: #').replace('#', itD(n.controllo))) : H(T('Mai controllata sulla fonte.'))}${fonteN(n) ? ' · ' + H(fonteN(n)) : ''} · <a href="${H(apri(n))}" target="_blank" rel="noopener noreferrer">${H(T('Apri la fonte'))}</a></p>`;
    const ult = n.tentativi[n.tentativi.length - 1];
    if (ult && ult.esito === 'nonrisponde') li += `<p class="small">${H(T('Il # la fonte non rispondeva: il testo è rimasto quello di prima.').replace('#', itD(ult.d)))}</p>`;
    if (n.abrogata) li += `<p class="small">${H(T('Dalla fonte'))}: «${H(n.abrogata.frase)}»</p>`;
    if (R && n.controllo && n.controllo > R.d) li += `<p class="small">${H(T('Per questo concorso valgono le norme al #: se la norma è cambiata dopo, conta il testo di quella data (su Normattiva si sceglie la data di vigenza).').replace('#', itD(R.d)))}</p>`;
    if (n.testo) li += `<details><summary class="small">${H(T('Testo controllato'))}</summary><p class="small cnntesto">${H(n.testo)}</p></details>`;
    if (n.versioni.length) li += `<details><summary class="small">${H(T('Versioni precedenti (#)').replace('#', n.versioni.length))}</summary>${n.versioni.slice().reverse().map(v => `<p class="small mut">${H(T('Controllata il #, sostituita il #').replace('#', itD(v.d) || '—').replace('#', itD(v.fino) || '—'))}</p><p class="small cnntesto">${H(v.testo)}</p>`).join('')}</details>`;
    // collegamenti
    li += `<p class="small"><b>${H(T('Collegata a'))}:</b> ${n.link.length ? n.link.map((l, i) => `${H(nomeLink(cid, l))} <button type="button" class="linkbtn" data-cnnlinkvia="${H(cid)}" data-n="${H(n.id)}" data-i="${i}" aria-label="${H(T('Togli il collegamento'))}">×</button>`).join(' · ') : H(T('niente, per ora'))}</p>`;
    const S = scelte(cid).filter(c => !n.link.some(l => l.t === c.t && l.id === c.id));
    if (S.length) li += `<form class="row" data-cnnlink="${H(cid)}" data-n="${H(n.id)}"><label class="small">${H(T('Collega a'))} <select name="c">${S.map(c => `<option value="${H(c.t + '|' + c.id)}">${H(T(TIPOL[c.t]))}: ${H(c.n)}</option>`).join('')}</select></label><button class="btn" type="submit">${H(T('Collega'))}</button></form>`;
    // ricontrollo
    if (y.cfr) {
      const D = y.cfr;
      if (D.uguale) li += `<div class="cnncfr"><p class="small">${H(T('Uguale a quello che avevi.'))}</p><button class="btn pri" type="button" data-cnnusa="${H(cid)}" data-n="${H(n.id)}">${H(T('Segna come controllata oggi'))}</button></div>`;
      else {
        li += `<div class="cnncfr"><p class="small"><b>${H(T(n.testo ? 'Il testo è cambiato. Prima e adesso, affiancati:' : 'Testo nuovo:'))}</b></p>`;
        if (n.testo) li += `<div class="cnndue"><div><span class="lbl">${H(T('Prima'))}</span><p class="small">${D.A.map(segno).join(' ')}</p></div><div><span class="lbl">${H(T('Adesso'))}</span><p class="small">${D.B.map(segno).join(' ')}</p></div></div>`;
        if (n.testo && n.link.length) li += `<p class="small">${H(T('Da rivedere dopo il cambio:'))} ${n.link.map(l => H(nomeLink(cid, l))).join(' · ')}</p>`;
        li += `<div class="row"><button class="btn pri" type="button" data-cnnusa="${H(cid)}" data-n="${H(n.id)}">${H(T('Usa il testo nuovo'))}</button><button class="btn" type="button" data-cnnannulla="${H(cid)}" data-n="${H(n.id)}">${H(T('Lascia com\'era'))}</button></div>`
          + (n.testo ? `<p class="small mut">${H(T('Dopo il cambio, la versione di prima resta leggibile in «Versioni precedenti».'))}</p>` : '') + '</div>';
      }
    } else if (y.ric) {
      li += `<form class="cnnric" data-cnncfr="${H(cid)}" data-n="${H(n.id)}"><p class="small">${H(T('Apri la fonte, copia il testo vigente e incollalo qui.'))} <a href="${H(apri(n))}" target="_blank" rel="noopener noreferrer">${H(T('Apri la fonte'))}</a></p>
        <textarea name="t" rows="5" maxlength="20000" aria-label="${H(T('Testo incollato dalla fonte'))}"></textarea>
        <div class="row"><button class="btn pri" type="submit">${H(T('Confronta'))}</button><button class="btn" type="button" data-cnnnon="${H(cid)}" data-n="${H(n.id)}">${H(T('La fonte non risponde'))}</button></div></form>`;
    } else if (!n.abrogata) li += `<div class="row"><button class="btn" type="button" data-cnnric="${H(cid)}" data-n="${H(n.id)}">${H(T(n.testo ? 'Ricontrolla sulla fonte' : 'Controlla sulla fonte'))}</button></div>`;
    if (!n.abrogata) li += `<details><summary class="small">${H(T('La fonte dice che è abrogata'))}</summary><form data-cnnabr="${H(cid)}" data-n="${H(n.id)}"><label class="small">${H(T('Copia la frase della fonte che lo dice'))} <textarea name="f" rows="2" required maxlength="600"></textarea></label><button class="btn" type="submit">${H(T('Segna come abrogata'))}</button></form></details>`;
    li += `<div class="row"><button type="button" class="linkbtn" data-cnnvia="${H(cid)}" data-n="${H(n.id)}">${H(T('Togli'))}</button></div></li>`;
    return li;
  }).join('') + '</ul>';
  pan.innerHTML = h;
}
const stato1 = (cid, id) => { const x = vista[cid] = vista[cid] || {}; x.n = x.n || {}; return (x.n[id] = x.n[id] || {}); };
document.addEventListener('submit', e => {
  const q = s => e.target.closest && e.target.closest(s);
  let f;
  if ((f = q('[data-cnnal]'))) { e.preventDefault(); const cid = f.dataset.cnnal, d = f.elements.d.value; if (!d) return; CU.cambia(cid, x => { x.normeAl = { d, ok: true }; }); (vista[cid] = vista[cid] || {}).cambiaData = false; ridisegna(); return; }
  if ((f = q('[data-cnnadd]'))) {
    e.preventDefault(); const cid = f.dataset.cnnadd, es = f.elements.estremi.value.trim(), url = f.elements.url.value.trim(), t = f.elements.testo.value.trim();
    const m = f.querySelector('[data-cnnaddmsg]');
    if (!es) return;
    if (url && !N.fonteDi(url)) { if (m) m.textContent = T('Solo link https di Normattiva, Gazzetta Ufficiale o EUR-Lex.'); return; }
    let n = { id: nuovoId(), estremi: es, url, link: [], versioni: [], tentativi: [], mod: Date.now() };
    if (t) n = N.aggiorna(n, t, PI.today());
    CU.cambia(cid, d => { d.norme = N.pulisci((d.norme || []).concat([n])); }); ridisegna(); return;
  }
  if ((f = q('[data-cnnlink]'))) {
    e.preventDefault(); const cid = f.dataset.cnnlink, n = norme(cid).find(x => x.id === f.dataset.n); if (!n) return;
    const [t, ...r] = f.elements.c.value.split('|'); n.link = n.link.concat([{ t, id: r.join('|') }]); n.mod = Date.now(); salva(cid, n); ridisegna(); return;
  }
  if ((f = q('[data-cnncfr]'))) {
    e.preventDefault(); const cid = f.dataset.cnncfr, n = norme(cid).find(x => x.id === f.dataset.n), t = f.elements.t.value.trim(); if (!n || !t) return;
    const y = stato1(cid, n.id); y.nuovo = t; y.cfr = N.confronta(n.testo, t); ridisegna(); return;
  }
  if ((f = q('[data-cnnabr]'))) {
    e.preventDefault(); const cid = f.dataset.cnnabr, n = norme(cid).find(x => x.id === f.dataset.n); if (!n) return;
    const o = N.abroga(n, f.elements.f.value, PI.today()); if (!o) return; salva(cid, o); ridisegna();
  }
});
document.addEventListener('click', e => {
  const q = s => e.target.closest && e.target.closest(s);
  let el;
  if ((el = q('[data-cnnalcambia]'))) { (vista[el.dataset.cnnalcambia] = vista[el.dataset.cnnalcambia] || {}).cambiaData = true; ridisegna(); return; }
  if ((el = q('[data-cnnric]'))) { stato1(el.dataset.cnnric, el.dataset.n).ric = true; ridisegna(); const t = document.querySelector('[data-cnncfr] textarea'); if (t) t.focus(); return; }
  if ((el = q('[data-cnnannulla]'))) { const x = vista[el.dataset.cnnannulla]; if (x && x.n) delete x.n[el.dataset.n]; ridisegna(); return; }
  if ((el = q('[data-cnnusa]'))) {
    const cid = el.dataset.cnnusa, n = norme(cid).find(x => x.id === el.dataset.n), y = stato1(cid, el.dataset.n); if (!n || !y.nuovo) return;
    salva(cid, N.aggiorna(n, y.nuovo, PI.today())); delete vista[cid].n[n.id]; ridisegna(); return;
  }
  if ((el = q('[data-cnnnon]'))) {
    const cid = el.dataset.cnnnon, n = norme(cid).find(x => x.id === el.dataset.n); if (!n) return;
    salva(cid, N.nonRisponde(n, PI.today())); delete vista[cid].n[n.id]; ridisegna(); return;
  }
  if ((el = q('[data-cnnlinkvia]'))) {
    const cid = el.dataset.cnnlinkvia, n = norme(cid).find(x => x.id === el.dataset.n); if (!n) return;
    n.link.splice(+el.dataset.i, 1); n.mod = Date.now(); salva(cid, n); ridisegna(); return;
  }
  if ((el = q('[data-cnnvia]'))) {
    if (!confirm(T('Togliere questa norma dal concorso?'))) return;
    const cid = el.dataset.cnnvia, id = el.dataset.n; CU.cambia(cid, d => { d.norme = (d.norme || []).filter(x => x.id !== id); }); ridisegna();
  }
});
CU.registra('norme', scheda);
// per gli altri: le norme di un argomento che vanno ricontrollate (la scheda Argomenti lo segna)
function daRivedere(cid, uid) { const oggi = PI.today(); return norme(cid).filter(n => n.link.some(l => l.t === 'arg' && l.id === uid) && N.stato(n, oggi) !== 'ok'); }
window.CONCORSI_NORME_UI = { vista, daRivedere };
})();
