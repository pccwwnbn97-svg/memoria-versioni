/* Scheda «Esiti» del concorso (PLAN-10, punto 11). Logica in web/concorsi/esiti.js.
   - «Com'è andata»: prova, stato (secondo il tipo), data e fonte; punteggio e posizione facoltativi.
   - Prova successiva: la data viene dal bando confermato; l'anteprima dice cosa propone il piano del tuo tempo.
   - Graduatoria (non per gli esami di Stato): la aggiorna la persona; promemoria facoltativi per ricontrollarla.
   - Accesso agli atti e ricorsi: solo un promemoria, con la frase sui termini.
   - Se è andata male: gli argomenti che servono già ad altri concorsi o esami. Niente battute. */
(() => {
const PI = window.PIANO, ES = window.CONC_ESITI, C = window.CONCORSO, BA = window.CONC_BANDO, CU = window.CONCORSI_UI, TE = window.CONC_TEMPO;
if (!PI || !ES || !C || !CU) return;
const { H, T, itD } = CU;
const esitiDi = cid => { const d = CU.dati(cid); return ES.pulisci(d, d.tipo); };
const proveDi = cid => { const p = BA ? BA.valore(BA.pulisci(CU.dati(cid).bando), 'prove') : null; return Array.isArray(p) && p.length ? p : C.di(CU.dati(cid).tipo).prove; };
const nomeProva = k => T(C.PROVE[k] || k);
const evDi = (cid, cat) => (PI.st.eventi || []).filter(e => e && e.lav === cid && e.cat === cat && e.fonte === 'mano');
function scheda(pan, cid) {
  const d = CU.dati(cid), tipo = d.tipo, Tp = C.di(tipo), X = esitiDi(cid), P = proveDi(cid), ult = X.esiti[X.esiti.length - 1];
  let h = '';
  // prima quello che serve adesso: la prova successiva, o cosa resta utile
  const succ = ES.prossima(P, X.esiti, tipo);
  if (succ && ult && ES.AVANTI.includes(ult.stato)) {
    const v = BA ? BA.valore(BA.pulisci(d.bando), 'data_' + succ) : null;
    h += `<div class="excard cnsucc"><span class="lbl">${H(T('Prova successiva'))}</span><b>${H(nomeProva(succ))}</b>`;
    if (v && v.d) {
      h += `<span class="small">${H(itD(v.d))}${v.ora ? ' ' + H(v.ora) : ''} · ${H(T('dal bando, confermato'))}</span>`;
      if (TE && window.CONCORSI_TEMPO_UI) {
        const L = window.CONCORSI_TEMPO_UI.dati().map(x => x.id === cid ? Object.assign({}, x, { prova: { d: v.d } }) : x);
        const p = TE.proposta(L, window.CONCORSI_TEMPO_UI.tempo(), PI.today(), T, window.CONC_COMUNI && window.CONC_COMUNI.simili), r = p.righe.find(x => x.id === cid);
        if (r) h += `<p class="small"><b>${H(T('Anteprima del piano'))}:</b> ${r.perche.map(H).join(' ')}</p>`;
      }
    } else h += `<span class="small">${H(T('La data non è ancora confermata: confermala nella scheda Bando, poi il piano la usa.'))} <a href="${H(window.LAVORI.href(cid, 'bando'))}">${H(T('Vai al bando'))}</a></span>`;
    h += '</div>';
  }
  if (ult && ES.male(ult)) {
    const altri = PI.lavori.tutti().filter(v => v.id !== cid).map(v => ({ n: v.n, u: v.u || [] }))
      .concat(Object.entries(PI.E || {}).filter(([k, e]) => !e.lavoro && k !== cid).map(([k, e]) => ({ n: e.n || k, u: e.u || [] })));
    const U = ES.utili(PI.lavori.di(cid) || {}, altri, uid => PI.argStato ? PI.argStato(uid) : false);
    h += `<div class="excard cnutile"><span class="lbl">${H(T('Quello che hai studiato resta'))}</span>`
      + (U.inComune.length ? `<p class="small">${H(T('Questi argomenti servono anche altrove:'))}</p><ul class="small">${U.inComune.map(x => `<li>${H(x.t)} <span class="mut">(${H(x.altrove.join(', '))})</span>${x.fatto ? ' · ' + H(T('fatto')) : ''}</li>`).join('')}</ul>`
        : `<p class="small">${H(T('Argomenti fatti: # su #. Se prepari un altro concorso, collegali nella scheda Argomenti di quello: si studiano una volta.').replace('#', U.fatti).replace('#', U.tutti))}</p>`)
      + '</div>';
  }
  // com'è andata
  h += `<h3 class="exh">${H(T('Com\'è andata'))}</h3>`;
  if (X.esiti.length) h += `<ul class="cnesiti">${X.esiti.map((e, i) => `<li><b>${H(nomeProva(e.prova))}</b>: ${H(T(C.STATI[e.stato]))}${e.punti != null ? ' · ' + H(String(e.punti).replace('.', ',')) + (e.su != null ? '/' + H(String(e.su)) : '') : ''}${e.posizione != null ? ' · ' + H(T('posizione')) + ' ' + e.posizione + (e.totale != null ? ' ' + H(T('su')) + ' ' + e.totale : '') : ''}
      <br><span class="small mut">${e.d ? H(itD(e.d)) : ''}${e.fonte ? ' · ' + H(T('Fonte')) + ': ' + H(e.fonte) : ''}</span>${e.nota ? `<br><span class="small">${H(e.nota)}</span>` : ''}
      <button type="button" class="linkbtn" data-cnesdel="${H(cid)}" data-i="${i}">${H(T('Togli'))}</button></li>`).join('')}</ul>`;
  h += `<form data-cnesito="${H(cid)}" class="cnesform"><div class="row">
    <label class="small">${H(T(C.parola(tipo, 'prova')))} <select name="prova">${P.map(k => `<option value="${k}"${succ === k ? ' selected' : ''}>${H(nomeProva(k))}</option>`).join('')}</select></label>
    <label class="small">${H(T(C.parola(tipo, 'esito')))} <select name="stato">${Tp.stati.map(s => `<option value="${s}">${H(T(C.STATI[s]))}</option>`).join('')}</select></label>
    <label class="small">${H(T('Data dell\'esito'))} <input type="date" name="d" required></label>
    <label class="small">${H(T('Fonte (dove l\'hai letto)'))} <input name="fonte" required maxlength="300" placeholder="${H(T('Es. avviso sul sito dell\'ente'))}"></label></div>
    <details><summary class="small">${H(T('Punteggio e posizione (facoltativi)'))}</summary><div class="row">
    <label class="small">${H(T('Punteggio'))} <input name="punti" inputmode="decimal" size="6"></label><label class="small">${H(T('su'))} <input name="su" inputmode="decimal" size="6"></label>
    ${Tp.graduatoria ? `<label class="small">${H(T(C.parola(tipo, 'posizione')))} <input name="posizione" inputmode="numeric" size="6"></label><label class="small">${H(T('su'))} <input name="totale" inputmode="numeric" size="6"></label>` : ''}</div>
    <label class="small">${H(T('Nota'))} <input name="nota" maxlength="1000"></label></details>
    <div class="row"><button class="btn pri" type="submit">${H(T('Salva l\'esito'))}</button></div><p class="small" role="status" data-cnesmsg></p></form>`;
  // graduatoria
  if (Tp.graduatoria) {
    const V = X.graduatoria.voci, rp = evDi(cid, 'graduatoria')[0];
    h += `<h3 class="exh">${H(T(C.parola(tipo, 'graduatoria')))}</h3>`;
    h += V.length ? `<ul class="small">${V.map(v => `<li>${H(itD(v.d))}: ${H(T('posizione'))} ${v.posizione}${v.totale != null ? ' ' + H(T('su')) + ' ' + v.totale : ''}${v.fonte ? ' · ' + H(v.fonte) : ''}</li>`).join('')}</ul>` : `<p class="small mut">${H(T('Quando esce la graduatoria, scrivi qui la tua posizione: la aggiorni tu a ogni scorrimento.'))}</p>`;
    h += `<form class="row" data-cngrad="${H(cid)}"><label class="small">${H(T('Data'))} <input type="date" name="d" required></label><label class="small">${H(T('Posizione'))} <input name="posizione" inputmode="numeric" size="6" required></label><label class="small">${H(T('su'))} <input name="totale" inputmode="numeric" size="6"></label><label class="small">${H(T('Fonte'))} <input name="fonte" maxlength="300"></label><button class="btn" type="submit">${H(T('Aggiungi'))}</button></form>`;
    h += `<form class="row" data-cngradp="${H(cid)}"><label class="small">${H(T('Ricordami di ricontrollarla'))} <select name="rip"><option value="">${H(T('No'))}</option><option value="settimana"${rp && rp.rip === 'settimana' ? ' selected' : ''}>${H(T('ogni settimana'))}</option><option value="mese"${rp && rp.rip === 'mese' ? ' selected' : ''}>${H(T('ogni mese'))}</option></select></label><label class="small">${H(T('dal'))} <input type="date" name="d" value="${H(rp ? rp.d : '')}"></label><button class="btn" type="submit">${H(T('Salva'))}</button></form>`;
  }
  // accesso agli atti e ricorsi
  const R = evDi(cid, 'ricorso');
  h += `<h3 class="exh">${H(T('Accesso agli atti e ricorsi'))}</h3><p class="small cnuff" role="note">${H(T(ES.RICORSI))}</p>
    <p class="small mut">${H(T('Qui puoi solo segnarti un promemoria: l\'app non calcola termini e non dà consigli legali.'))}</p>
    ${R.length ? `<ul class="small">${R.map(e => `<li>${H(itD(e.d))}: ${H(e.titolo)} <button type="button" class="linkbtn" data-cnevtogli="${H(e.uid)}">${H(T('Togli'))}</button></li>`).join('')}</ul>` : ''}
    <form class="row" data-cnric="${H(cid)}"><label class="small">${H(T('Promemoria'))} <select name="cosa"><option value="Accesso agli atti">${H(T('Accesso agli atti'))}</option><option value="Ricorso">${H(T('Ricorso'))}</option></select></label><label class="small">${H(T('Data'))} <input type="date" name="d" required></label><button class="btn" type="submit">${H(T('Aggiungi il promemoria'))}</button></form>`;
  pan.innerHTML = h;
}
const ridisegna = () => { if (window.PAGINA_LAVORO) window.PAGINA_LAVORO.render(); };
const salva = (cid, f) => { const d = CU.dati(cid), x = ES.pulisci(d, d.tipo); f(x); d.esiti = x.esiti; d.graduatoria = x.graduatoria; PI.lavori.salvaDati(cid, d); ridisegna(); };
document.addEventListener('submit', e => {
  const f = e.target.closest && e.target.closest('[data-cnesito],[data-cngrad],[data-cngradp],[data-cnric]'); if (!f) return;
  e.preventDefault();
  const F = f.elements;
  if (f.dataset.cnesito) {
    const cid = f.dataset.cnesito, d = CU.dati(cid);
    if (!F.d.value || !F.fonte.value.trim()) { const m = f.querySelector('[data-cnesmsg]'); if (m) m.textContent = T('Scrivi la data e la fonte dell\'esito.'); return; }
    const e1 = ES.pulisciEsito({ prova: F.prova.value, stato: F.stato.value, d: F.d.value, fonte: F.fonte.value, punti: F.punti.value, su: F.su.value, posizione: F.posizione && F.posizione.value, totale: F.totale && F.totale.value, nota: F.nota.value }, d.tipo);
    salva(cid, x => { x.esiti.push(e1); if (e1.posizione != null) x.graduatoria.voci.push({ d: e1.d, posizione: e1.posizione, totale: e1.totale, fonte: e1.fonte }); });
    return;
  }
  if (f.dataset.cngrad) {
    const p = Number(F.posizione.value); if (!F.d.value || !(p >= 1)) return;
    salva(f.dataset.cngrad, x => x.graduatoria.voci.push({ d: F.d.value, posizione: Math.round(p), totale: F.totale.value ? Number(F.totale.value) : null, fonte: F.fonte.value.trim() }));
    return;
  }
  if (f.dataset.cngradp) {
    const cid = f.dataset.cngradp, v = PI.lavori.di(cid);
    PI.applica(st => {
      st.eventi = (st.eventi || []).filter(e => !(e && e.lav === cid && e.cat === 'graduatoria' && e.fonte === 'mano'));
      if (F.rip.value && /^\d{4}-\d{2}-\d{2}$/.test(F.d.value)) st.eventi.push(ES.promemoria(cid, 'graduatoria', T('Ricontrolla la graduatoria') + ': ' + (v ? v.n : ''), F.d.value, F.rip.value));
    });
    ridisegna(); return;
  }
  if (f.dataset.cnric) {
    const cid = f.dataset.cnric, v = PI.lavori.di(cid); if (!/^\d{4}-\d{2}-\d{2}$/.test(F.d.value)) return;
    PI.applica(st => { st.eventi = (st.eventi || []).concat([ES.promemoria(cid, 'ricorso', T(F.cosa.value) + ': ' + (v ? v.n : ''), F.d.value, 'no')]); });
    ridisegna();
  }
});
document.addEventListener('click', e => {
  const q = s => e.target.closest && e.target.closest(s);
  let el;
  if ((el = q('[data-cnesdel]'))) { if (!confirm(T('Togliere questo esito?'))) return; salva(el.dataset.cnesdel, x => x.esiti.splice(+el.dataset.i, 1)); return; }
  if ((el = q('[data-cnevtogli]'))) { const u = el.dataset.cnevtogli; PI.applica(st => { st.eventi = (st.eventi || []).filter(x => !x || x.uid !== u); }); ridisegna(); }
});
CU.registra('esiti', scheda);
// Profilo: prove fatte e graduatorie
CU.profilo(Lc => {
  const righe = [];
  for (const v of Lc) {
    const X = ES.pulisci(v.dati || {}, (v.dati || {}).tipo), u = X.esiti[X.esiti.length - 1], g = X.graduatoria.voci[X.graduatoria.voci.length - 1];
    if (u || g) righe.push(`<li><b>${H(v.n)}</b>: ${u ? H(nomeProva(u.prova)) + ' · ' + H(T(C.STATI[u.stato])) : ''}${g ? ` · ${H(T('posizione'))} ${g.posizione}${g.totale != null ? ' ' + H(T('su')) + ' ' + g.totale : ''} (${H(itD(g.d))})` : ''}</li>`);
  }
  return righe.length ? `<h3>${H(T('Prove fatte e graduatorie'))}</h3><ul class="small">${righe.join('')}</ul>` : '';
});
window.CONCORSI_ESITI_UI = { scheda };
})();
