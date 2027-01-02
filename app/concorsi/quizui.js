/* Scheda «Quiz e simulazioni» del concorso, parte quiz (PLAN-10, punto 6). Logica in web/concorsi/quiz.js.
   - Importa: incolli il testo o (sul computer) indichi il file: PDF, Word, Excel, CSV, testo (rotta concorsi/leggi).
     Prima l'anteprima: collegamento delle colonne, quiz riconosciuti, «Senza risposta», righe non capite, doppioni.
     Fonte e data sono obbligatorie; l'app ricorda di importare solo materiale pubblico o tuo.
   - Le banche stanno in questo dispositivo (memoria.quiz.<banca>, forma compatta) e nel concorso c'è solo l'indice
     (dati.banche); vanno nella copia dei dati e in «Porta sul telefono» (web/concorsi/telefono.js), mai in lezioni
     o file da mandare ad altri.
   - Studio: per argomento, solo gli sbagliati, mai visti, a caso. Gli errori vanno nell'archivio degli errori
     (e quindi nel ripasso di sempre). */
(() => {
const PI = window.PIANO, Q = window.CONC_QUIZ, CU = window.CONCORSI_UI;
if (!PI || !Q || !CU) return;
const { H, T, itD } = CU;
const $ = i => document.getElementById(i);
const KB = id => 'memoria.quiz.' + id, KS = 'memoria.quiz.storia';
const sulComputer = () => !!(window.NS && window.NS.api) && !window.PRIVATO_SOLO_APP && !(window.NS_INFO && window.NS_INFO.isExample);
const cache = new Map();   // banca → quiz espansi (si rileggono solo se cambiano)
function leggiBanca(id) {
  if (cache.has(id)) return cache.get(id);
  let B = null; try { B = Q.espandi(JSON.parse(localStorage.getItem(KB(id)) || 'null')); } catch (e) { B = null; }
  if (B) cache.set(id, B);
  return B;
}
function scriviBanca(B) {
  try { localStorage.setItem(KB(B.id), JSON.stringify(Q.comprimi(B))); cache.set(B.id, B); return true; }
  catch (e) { return false; }
}
const storia = () => { try { return JSON.parse(localStorage.getItem(KS) || '{}') || {}; } catch (e) { return {}; } };
const scriviStoria = S => { try { localStorage.setItem(KS, JSON.stringify(S)); } catch (e) { /* spazio finito: la storia di oggi resta in questa finestra */ } };
const indice = cid => (CU.dati(cid).banche || []).filter(b => b && b.id && !(CU.dati(cid).bancheTolte || {})[b.id]);
const banche = cid => indice(cid).map(b => leggiBanca(b.id)).filter(Boolean);
const tutteLeChiavi = () => { const out = []; for (const v of CU.concorsi()) for (const B of banche(v.id)) for (const q of B.q) out.push(q.k); return out; };
const vista = {};   // per concorso: anteprima, studio in corso, pagina dei «Senza risposta»

/* ---------- la scheda ---------- */
const sezioni = [];   // altre parti della scheda (simulazioni, punto 7): (cid) => html
function scheda(pan, cid) {
  const x = vista[cid] = vista[cid] || {};
  if (x.studio) { pan.innerHTML = studioHtml(cid, x.studio); return; }
  if (x.sim && window.CONCORSI_SIM_UI) { pan.innerHTML = window.CONCORSI_SIM_UI.html(cid, x.sim); return; }
  const I = indice(cid);
  let h = sezioni.map(f => { try { return f(cid); } catch (e) { return ''; } }).join('');
  h += `<h3 class="exh">${H(T('Studia con i quiz'))}</h3>`;
  const B = banche(cid), M = Q.materie(B), S = storia();
  const tot = B.reduce((a, b) => a + b.n - b.senza, 0);
  if (tot) {
    const mai = B.reduce((a, b) => a + b.q.filter(q => q.g >= 0 && !S[q.k]).length, 0), sb = B.reduce((a, b) => a + b.q.filter(q => q.g >= 0 && S[q.k] && S[q.k].u === 0).length, 0);
    h += `<form class="row cnstudio" data-cnstudio="${H(cid)}">
      <label class="small">${H(T('Come'))} <select name="modo">${Object.entries(Q.MODI).map(([k, n]) => `<option value="${k}">${H(T(n))}${k === 'mai' ? ' (' + mai + ')' : k === 'sbagliati' ? ' (' + sb + ')' : ''}</option>`).join('')}</select></label>
      ${M.length ? `<label class="small">${H(T('Argomento'))} <select name="m"><option value="">${H(T('Tutti'))}</option>${M.map(m => `<option value="${H(m.m)}">${H(m.m)} (${m.n})</option>`).join('')}</select></label>` : ''}
      <label class="small">${H(T('Quanti'))} <select name="n">${[10, 20, 50].map(n => `<option>${n}</option>`).join('')}</select></label>
      <button class="btn pri" type="submit">${H(T('Inizia'))}</button></form><p class="small mut" role="status" data-cnstmsg></p>`;
  } else h += `<p class="small mut">${H(T('Importa una banca dati per studiare con i quiz.'))}</p>`;
  h += `<h3 class="exh">${H(T('Banche dati'))}</h3>`;
  if (I.length) h += `<ul class="cnbanche">${I.map(b => `<li><b>${H(b.nome)}</b> <span class="small mut">${H(T('Fonte'))}: ${H(b.fonte)} · ${H(itD(b.data))}</span><br><span class="small">${b.n} ${H(T('quiz'))}${b.senza ? ` · <button type="button" class="linkbtn" data-cnsenza="${H(cid)}" data-b="${H(b.id)}">${b.senza} ${H(T('senza risposta'))}</button>` : ''}${leggiBanca(b.id) ? '' : ' · ' + H(T('non è su questo dispositivo'))}</span>
      <button type="button" class="btn" data-cnbdel="${H(cid)}" data-b="${H(b.id)}">${H(T('Elimina la banca'))}</button></li>`).join('')}</ul>`;
  if (x.senza) h += senzaHtml(cid, x.senza);
  h += importaHtml(cid, x);
  pan.innerHTML = h;
}
function importaHtml(cid, x) {
  const a = x.ant;
  let h = `<details class="cnimp"${a ? ' open' : ''}><summary>${H(T('Importa una banca dati'))}</summary>
    <p class="small warn" role="note">${H(T('Importa solo materiale pubblico (per esempio pubblicato dall\'ente) o tuo. Le banche importate restano tue: non entrano in lezioni o file da mandare ad altri.'))}</p>
    <form data-cnimp="${H(cid)}">
      <div class="row"><label class="small">${H(T('Fonte (da dove viene)'))} <input name="fonte" required maxlength="300" value="${H(a ? a.fonte : '')}" placeholder="${H(T('Es. sito dell\'ente, banca dati ufficiale, quiz scritti da me'))}"></label>
      <label class="small">${H(T('Data della fonte'))} <input type="date" name="data" required value="${H(a ? a.data : '')}"></label>
      <label class="small">${H(T('Nome (facoltativo)'))} <input name="nome" maxlength="160" value="${H(a ? a.nome : '')}"></label></div>
      ${sulComputer() ? `<label class="small">${H(T('Percorso del file (PDF, Word, Excel, CSV, testo)'))} <input name="p" placeholder="/Users/…/quiz.xlsx"></label>` : ''}
      <label class="small">${H(T('oppure incolla i quiz'))}<textarea name="t" rows="4" placeholder="${H('1. Domanda?\nA) …\nB) …\nRisposta: B')}"></textarea></label>
      <div class="row"><button class="btn" type="submit">${H(T('Anteprima'))}</button></div>
      <p class="small mut" role="status" data-cnimpmsg>${H(x.impMsg || '')}</p></form>`;
  if (a) h += anteprimaHtml(cid, a);
  return h + '</details>';
}
const RUOLI = [['', 'Niente'], ['domanda', 'Domanda'], ['opzione', 'Risposta'], ['giusta', 'Risposta giusta'], ['materia', 'Argomento']];
function anteprimaHtml(cid, a) {
  const r = a.risultato;
  let h = `<div class="cnant" aria-live="polite"><h4>${H(T('Anteprima'))}</h4>`;
  if (a.righe) {
    const n = Math.max(...a.righe.slice(0, 6).map(x => x.length));
    h += `<div class="cntab" tabindex="0" role="region" aria-label="${H(T('Prime righe del file'))}"><table class="small"><thead><tr>${Array.from({ length: n }, (_, j) => `<th><label class="vh" for="cncol${j}">${H(T('Colonna'))} ${j + 1}</label><select id="cncol${j}" data-cncol="${H(cid)}" data-j="${j}">${RUOLI.map(([k, t]) => `<option value="${k}"${ruolo(a.col, j) === k ? ' selected' : ''}>${H(T(t))}</option>`).join('')}</select></th>`).join('')}</tr></thead>
      <tbody>${a.righe.slice(0, 5).map(x => `<tr>${Array.from({ length: n }, (_, j) => `<td>${H(String(x[j] == null ? '' : x[j]).slice(0, 80))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <label class="small"><input type="checkbox" data-cnintest="${H(cid)}"${a.col.intestazione ? ' checked' : ''}> ${H(T('La prima riga è l\'intestazione'))}</label>`;
  }
  const senza = r.quiz.filter(q => q.g < 0).length;
  h += `<ul class="small"><li>${H(T('Quiz riconosciuti'))}: <b>${r.quiz.length - r.doppioni}</b></li><li>${H(T('Senza risposta'))}: <b>${senza}</b> <span class="mut">${H(T('(si leggono, ma non entrano nelle simulazioni finché non inserisci la risposta giusta)'))}</span></li>
    <li>${H(T('Doppioni (non si aggiungono)'))}: <b>${r.doppioni}</b></li><li>${H(T('Righe non capite'))}: <b>${r.scartate.length}</b></li></ul>`;
  if (r.scartate.length) h += `<details><summary class="small">${H(T('Righe non capite'))}</summary><ul class="small">${r.scartate.slice(0, 100).map(s => `<li>${H(T('riga'))} ${s.riga}: ${H(s.testo)} <span class="mut">(${H(T(s.perche))})</span></li>`).join('')}</ul></details>`;
  if (r.quiz.length) h += `<p class="small"><b>${H(T('Esempio'))}:</b> ${H(r.quiz[0].d)} — ${r.quiz[0].o.map((o, i) => `${Q.LETTERE[i]}) ${H(o)}${i === r.quiz[0].g ? ' ✓' : ''}`).join(' · ')}</p>`;
  h += `<div class="row"><button type="button" class="btn pri" data-cnimpok="${H(cid)}"${r.quiz.length - r.doppioni > 0 ? '' : ' disabled'}>${H(T('Importa'))}</button><button type="button" class="btn" data-cnimpno="${H(cid)}">${H(T('Annulla'))}</button></div></div>`;
  return h;
}
const ruolo = (c, j) => c.domanda === j ? 'domanda' : c.giusta === j ? 'giusta' : c.materia === j ? 'materia' : c.opzioni.includes(j) ? 'opzione' : '';
function calcola(a) {
  const gia = tutteLeChiavi();
  const r = a.righe ? Q.daTabella(a.righe, a.col) : Q.daTesto(a.testo);
  const s = Q.senzaDoppioni(r.quiz, gia);
  a.risultato = { quiz: r.quiz, scartate: r.scartate, doppioni: s.doppioni, nuovi: s.quiz };
}
function senzaHtml(cid, bid) {
  const B = leggiBanca(bid); if (!B) return '';
  const L = B.q.filter(q => q.g < 0), pag = (vista[cid].pagSenza || 0), P = L.slice(pag * 20, pag * 20 + 20);
  return `<div class="cnsenza"><h4>${H(T('Quiz senza risposta'))} (${L.length})</h4><p class="small mut">${H(T('La risposta giusta la inserisci tu, dal documento della banca: l\'app e l\'IA non la inventano.'))}</p>
    <ol class="small" start="${pag * 20 + 1}">${P.map(q => `<li><p>${H(q.d)}</p><form class="row" data-cngiusta="${H(cid)}" data-b="${H(bid)}" data-k="${H(q.k)}"><label class="vh" for="g${H(q.k)}">${H(T('Risposta giusta'))}</label><select id="g${H(q.k)}" name="g">${q.o.map((o, i) => `<option value="${i}">${Q.LETTERE[i]}) ${H(o)}</option>`).join('')}</select><button class="btn" type="submit">${H(T('Inserisci'))}</button></form></li>`).join('')}</ol>
    <div class="row small">${pag > 0 ? `<button type="button" class="btn" data-cnspag="${H(cid)}" data-p="${pag - 1}">${H(T('Indietro'))}</button>` : ''}${(pag + 1) * 20 < L.length ? `<button type="button" class="btn" data-cnspag="${H(cid)}" data-p="${pag + 1}">${H(T('Avanti'))}</button>` : ''}<button type="button" class="btn" data-cnschiudi="${H(cid)}">${H(T('Chiudi'))}</button></div></div>`;
}

/* ---------- studio ---------- */
function studioHtml(cid, s) {
  const q = s.L[s.i];
  if (!q) {
    const giuste = s.esiti.filter(Boolean).length;
    return `<div class="cnquiz" data-ponte="fine"><h3>${H(T('Fatto'))}</h3><p>${giuste} ${H(T('giuste su'))} ${s.esiti.length}.</p>${s.esiti.length - giuste ? `<p class="small">${H(T('Le sbagliate sono nell\'archivio degli errori: tornano nel ripasso.'))}</p>` : ''}
      <div class="row"><button type="button" class="btn pri" data-cnstfine="${H(cid)}">${H(T('Torna ai quiz'))}</button></div></div>`;
  }
  const r = s.risposta;
  return `<div class="cnquiz" data-ponte="corso"><p class="small mut">${s.i + 1} / ${s.L.length}${q.m ? ' · ' + H(q.m) : ''}</p>
    <fieldset><legend class="cndom">${H(q.d)}</legend>
    ${q.o.map((o, i) => `<button type="button" class="btn cnopz${r != null ? (i === q.g ? ' cngiusta' : i === r ? ' cnsbagliata' : '') : ''}" data-cnrisp="${H(cid)}" data-i="${i}"${r != null ? ' disabled' : ''}><b>${Q.LETTERE[i]})</b> ${H(o)}${r != null && i === q.g ? ' <span class="vh">' + H(T('(giusta)')) + '</span>' : ''}</button>`).join('')}</fieldset>
    ${r != null ? `<p role="status" class="${r === q.g ? 'ok' : 'warn'}">${r === q.g ? H(T('Giusta.')) : H(T('Non è questa: la giusta è')) + ' ' + Q.LETTERE[q.g] + ') ' + H(q.o[q.g])}</p><div class="row"><button type="button" class="btn pri" data-cnavanti="${H(cid)}">${H(T('Avanti'))}</button></div>` : ''}
    <div class="row"><button type="button" class="btn" data-cnstfine="${H(cid)}">${H(T('Smetti'))}</button></div></div>`;
}

/* ---------- eventi ---------- */
const ridisegna = () => { if (window.PAGINA_LAVORO) window.PAGINA_LAVORO.render(); };
document.addEventListener('submit', async e => {
  const f = e.target.closest && e.target.closest('[data-cnimp],[data-cnstudio],[data-cngiusta]'); if (!f) return;
  e.preventDefault();
  if (f.dataset.cnstudio) {
    const cid = f.dataset.cnstudio, F = f.elements;
    const L = Q.scegli(banche(cid), storia(), F.modo.value, { n: +F.n.value, materia: F.m ? F.m.value : '' });
    if (!L.length) { const m = f.parentElement.querySelector('[data-cnstmsg]'); if (m) m.textContent = T('Nessun quiz con queste scelte.'); return; }
    vista[cid].studio = { L, i: 0, esiti: [], risposta: null }; ridisegna(); return;
  }
  if (f.dataset.cngiusta) {
    const B = leggiBanca(f.dataset.b); if (!B) return;
    if (Q.inserisciGiusta(B, f.dataset.k, +f.elements.g.value)) { scriviBanca(B); aggiornaIndice(f.dataset.cngiusta, B); }
    ridisegna(); return;
  }
  const cid = f.dataset.cnimp, F = f.elements, x = vista[cid];
  const msg = t => { x.impMsg = t; const m = f.querySelector('[data-cnimpmsg]'); if (m) m.textContent = t; };
  if (!F.fonte.value.trim() || !F.data.value) { msg(T('Scrivi la fonte e la data della banca.')); return; }
  let a = { fonte: F.fonte.value.trim(), data: F.data.value, nome: F.nome.value.trim() };
  try {
    const p = F.p && F.p.value.trim();
    if (p && window.NS && window.NS.api) {
      const r = await window.NS.api('concorsi/leggi', { percorso: p, per: 'quiz' });
      if (r.righe) a.righe = r.righe;
      else if (/\.(csv|tsv)$/i.test(r.file || '')) { const c = Q.csv(r.testo); if (c.errore && !(c.righe || []).length) { msg(T(c.errore)); return; } a.righe = c.righe; if (c.errore) msg(c.errore); }
      else a.testo = r.testo;
    } else if (F.t.value.trim()) {
      const t = F.t.value;
      // incollato da un foglio di calcolo (colonne separate da tabulazioni) o testo
      // una tabella incollata: tabulazioni (da Excel) o punto e virgola (i CSV italiani), con lo stesso numero di colonne nelle prime righe
      const prime = t.split('\n').filter(r => r.trim()).slice(0, 3), conta = c => prime.map(r => r.split(c).length - 1);
      const tab = c => prime.length && conta(c).every(n => n >= 2 && n === conta(c)[0]);
      if (/\t/.test(prime[0] || '') || tab(';')) a.righe = Q.csv(t).righe || []; else a.testo = t;
    } else { msg(T('Indica il file o incolla i quiz.')); return; }
  } catch (er) { msg(er.message || T('Non riesco a leggere il file.')); return; }
  if (a.righe) a.col = Q.indovina(a.righe[0] || []);
  calcola(a); x.ant = a; x.impMsg = ''; ridisegna();
});
function aggiornaIndice(cid, B) {
  CU.cambia(cid, d => { d.banche = (d.banche || []).filter(b => b.id !== B.id).concat([Q.indice(B)]); });
}
document.addEventListener('change', e => {
  const s = e.target.closest && e.target.closest('[data-cncol],[data-cnintest]'); if (!s) return;
  const cid = s.dataset.cncol || s.dataset.cnintest, a = (vista[cid] || {}).ant; if (!a || !a.col) return;
  if (s.dataset.cnintest) a.col.intestazione = s.checked;
  else {
    const j = +s.dataset.j, c = a.col;
    if (c.domanda === j) c.domanda = -1; if (c.giusta === j) c.giusta = -1; if (c.materia === j) c.materia = -1; c.opzioni = c.opzioni.filter(x => x !== j);
    if (s.value === 'domanda') c.domanda = j; else if (s.value === 'giusta') c.giusta = j; else if (s.value === 'materia') c.materia = j; else if (s.value === 'opzione') c.opzioni = c.opzioni.concat(j).sort((a, b) => a - b);
  }
  calcola(a); ridisegna();
});
document.addEventListener('click', e => {
  const q = s => e.target.closest && e.target.closest(s);
  let el;
  if ((el = q('[data-cnimpok]'))) {
    const cid = el.dataset.cnimpok, a = vista[cid].ant;
    let B; try { B = Q.banca({ fonte: a.fonte, data: a.data, nome: a.nome, importato: PI.today() }); } catch (er) { vista[cid].impMsg = er.message; ridisegna(); return; }
    const r = Q.importa(B, a.risultato.quiz, tutteLeChiavi());
    if (!scriviBanca(r.banca)) { vista[cid].impMsg = T('Non c\'è più spazio per salvare questa banca su questo dispositivo: niente è stato importato.'); ridisegna(); return; }
    aggiornaIndice(cid, r.banca);
    vista[cid].ant = null; vista[cid].impMsg = T('Importati: #.').replace('#', r.nuovi) + (r.doppioni ? ' ' + T('Doppioni saltati: #.').replace('#', r.doppioni) : '');
    ridisegna(); return;
  }
  if ((el = q('[data-cnimpno]'))) { vista[el.dataset.cnimpno].ant = null; ridisegna(); return; }
  if ((el = q('[data-cnsenza]'))) { Object.assign(vista[el.dataset.cnsenza], { senza: el.dataset.b, pagSenza: 0 }); ridisegna(); return; }
  if ((el = q('[data-cnspag]'))) { vista[el.dataset.cnspag].pagSenza = +el.dataset.p; ridisegna(); return; }
  if ((el = q('[data-cnschiudi]'))) { vista[el.dataset.cnschiudi].senza = null; ridisegna(); return; }
  if ((el = q('[data-cnbdel]'))) {
    if (!confirm(T('Eliminare questa banca dati? I quiz spariscono da questo dispositivo e, alla prossima unione, anche dagli altri. Gli errori già nell\'archivio restano.'))) return;
    const cid = el.dataset.cnbdel, bid = el.dataset.b;
    CU.cambia(cid, d => { d.banche = (d.banche || []).filter(b => b.id !== bid); d.bancheTolte = Object.assign({}, d.bancheTolte, { [bid]: PI.today() }); });
    try { localStorage.removeItem(KB(bid)); } catch (er) { /* niente da togliere */ }
    segnaTolte({ [bid]: PI.today() });
    cache.delete(bid); ridisegna(); return;
  }
  if ((el = q('[data-cnrisp]'))) {
    const cid = el.dataset.cnrisp, s = vista[cid].studio, x = s.L[s.i], i = +el.dataset.i;
    if (s.risposta != null) return;
    s.risposta = i; const ok = i === x.g; s.esiti.push(ok);
    const prima = storia()[x.k], rip = ok && !!prima && prima.u === 0 && prima.d !== PI.today();   // sbagliata un altro giorno, giusta oggi
    scriviStoria(Q.segna(storia(), x.k, ok, PI.today()));
    try { window.dispatchEvent(new CustomEvent('memoria-risposta', { detail: { k: 'q:' + x.k, ok, err: true, rip } })); } catch (er) { /* niente */ }
    if (!ok && PI.addWeak) PI.addWeak(x.d, cid, { da: 'quiz', mia: x.o[i], giusta: x.o[x.g] });
    ridisegna(); const st = document.querySelector('.cnquiz [role=status]'); if (st) st.focus && st.focus(); return;
  }
  if ((el = q('[data-cnavanti]'))) { const s = vista[el.dataset.cnavanti].studio; s.i++; s.risposta = null; ridisegna(); const b = document.querySelector('.cnquiz .cnopz'); if (b) b.focus(); return; }
  if ((el = q('[data-cnstfine]'))) { vista[el.dataset.cnstfine].studio = null; ridisegna(); }
});
CU.registra('quiz', scheda);
/* Copia e telefono (PLAN-10, punto 12): le banche e la storia viaggiano nel file, anche grandi; una banca eliminata
   (dati.bancheTolte, che arriva con il concorso) non torna, e se c'è ancora in questo dispositivo si toglie. */
// le banche eliminate: nel concorso (dati.bancheTolte) e in un elenco di questo dispositivo, che viaggia nel file:
// così una banca eliminata non torna nemmeno se l'altro dispositivo ha cambiato il concorso dopo
const KT = 'memoria.quiz.tolte';
const tolteQui = () => { try { return JSON.parse(localStorage.getItem(KT) || '{}') || {}; } catch (e) { return {}; } };
function segnaTolte(T) { const q = Object.assign(tolteQui(), T); try { localStorage.setItem(KT, JSON.stringify(q)); } catch (e) { /* niente */ } }
function tolteTutte() { const T = Object.assign({}, tolteQui()); for (const v of CU.concorsi()) Object.assign(T, (v.dati || {}).bancheTolte || {}); return T; }
function pulisciTolte() { const T = tolteTutte(); for (const id of Object.keys(T)) { try { if (localStorage.getItem(KB(id)) != null) localStorage.removeItem(KB(id)); } catch (e) { /* niente */ } cache.delete(id); } }
const porta = {
  esporta(o) {
    const B = []; const visti = new Set();
    for (const v of CU.concorsi()) for (const b of indice(v.id)) { if (visti.has(b.id)) continue; visti.add(b.id); const x = leggiBanca(b.id); if (x) B.push(Q.comprimi(x)); }
    if (B.length || Object.keys(storia()).length || Object.keys(tolteTutte()).length) o.quizConcorsi = { banche: B, storia: storia(), tolte: tolteTutte() };
    return '';
  },
  importa(f) {
    const x = f && f.quizConcorsi;
    if (x && x.tolte && typeof x.tolte === 'object') segnaTolte(Object.fromEntries(Object.entries(x.tolte).filter(([k]) => /^[\w-]{3,40}$/.test(k))));
    // una banca eliminata altrove esce anche dall'indice dei concorsi di qui
    const T = tolteTutte();
    for (const v of CU.concorsi()) { const d = v.dati || {}; if ((d.banche || []).some(b => T[b.id])) CU.cambia(v.id, dd => { dd.bancheTolte = Object.assign({}, dd.bancheTolte); for (const b of dd.banche || []) if (T[b.id]) dd.bancheTolte[b.id] = T[b.id]; dd.banche = (dd.banche || []).filter(b => !T[b.id]); }); }
    pulisciTolte();
    if (!x) return;
    for (const c of Array.isArray(x.banche) ? x.banche : []) {
      let b = null; try { b = Q.espandi(c); } catch (e) { b = null; }
      if (!b || T[b.id]) continue;
      const qui = leggiBanca(b.id), u = Q.unisciBanche(qui ? [qui] : [], [b], T)[0];
      if (u) scriviBanca(u);
    }
    if (x.storia && typeof x.storia === 'object') scriviStoria(Q.unisciStoria(storia(), x.storia));
  }
};
window.PORTA_EXTRA = (window.PORTA_EXTRA || []).concat([porta]);
window.addEventListener('piano-update', () => { try { pulisciTolte(); } catch (e) { /* niente */ } });
window.CONCORSI_QUIZ_UI = { porta, banche, leggiBanca, scriviBanca, storia, scriviStoria, indice, sezione: f => sezioni.push(f), vista, KB, KS, cache };
})();
