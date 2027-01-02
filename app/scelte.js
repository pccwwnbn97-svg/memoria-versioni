/* L'app consiglia, l'utente decide.
   - Come lavori: Guidato, Misto (di partenza), Autonomo; per tutta l'app, per un esame o solo per oggi. Cambiarlo non cancella né sposta niente.
   - Data di inizio per esame (scelta tua, segnata ✎): il piano la rispetta; anteprima prima/dopo con Applica / Annulla.
   - Quando il tempo non basta: proposte con il perché, ognuna con Accetta / Modifica / Faccio io (stesso peso).
     Un suggerimento rifiutato non torna uguale. In Autonomo niente suggerimenti: il problema si avvisa una volta sola.
   - Giorno scelto a mano (piano autonomo): esame e argomento di un giorno, segnati ✎, non si ricalcolano.
   - Il mio metodo: i passi della tua sessione, al posto della guida nel timer.
   - Rifai il piano da oggi: toglie le scelte dei giorni futuri (i giorni passati non cambiano), con anteprima. */
(() => {
const PI = window.PIANO, SS = window.SESSIONI;
if (!PI || !SS) return;
const $ = i => document.getElementById(i);
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const E = PI.E;
const MODI = {
  guidato: ['Guidato', 'L\'app prepara piano e sessioni passo per passo: tu segui e spunti.'],
  misto: ['Misto', 'L\'app propone, tu scegli: accetti, modifichi o fai da te.'],
  autonomo: ['Autonomo', 'Decidi tu piano e sessioni: l\'app tiene tempo, note e progressi, senza suggerimenti.'],
};
const conferma = (box, titolo, cambia, dopo) => {
  let r; try { r = PI.anteprima(cambia); } catch (e) { box.innerHTML = `<p class="small warn">Non riesco a calcolare l'anteprima: ${H(e.message)}</p>`; return; }
  const n = P => { const o = {}; for (const [d, L] of Object.entries(P.sess || {})) if (d >= PI.today()) for (const x of L) { o[x.id] = o[x.id] || { g: new Set(), m: 0 }; o[x.id].g.add(d); o[x.id].m += x.dur; } return o; };
  const a = n(r.prima), b = n(r.dopo), ids = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(id => E[id]);
  const righe = ids.map(id => { const p = a[id] || { g: new Set(), m: 0 }, q = b[id] || { g: new Set(), m: 0 }; return p.g.size === q.g.size && p.m === q.m ? '' : `<li><b>${H(E[id].k)}</b>: ${p.g.size} → <b>${q.g.size}</b> giorni (${PI.minTxt(p.m)} → ${PI.minTxt(q.m)})</li>`; }).join('');
  box.innerHTML = `<div class="ant"><p class="small"><b>${H(titolo)}</b> · prima → dopo, da oggi in poi:</p><ul class="small anteprima">${righe || '<li>Il piano non cambia.</li>'}</ul>
    <div class="row"><button type="button" class="btn" data-ap="si">Applica</button><button type="button" class="btn" data-ap="no">Annulla</button></div></div>`;
  box.onclick = e => { const x = e.target.closest('[data-ap]'); if (!x) return; e.stopPropagation(); box.onclick = null; box.innerHTML = ''; if (x.dataset.ap === 'si') { PI.applica(cambia); if (dopo) dopo(); } };
};

/* ---------- Come lavori ---------- */
function renderModo() {
  const box = $('modoCfg'); if (!box) return;
  const st = PI.st, ids = PI.PORDER.filter(id => PI.dateOf(id) && PI.exStatus(id) !== 'passed');
  const oggi = st.modo.oggi && st.modo.oggi.d === PI.today() ? st.modo.oggi.modo : '';
  const radio = (nome, cur) => Object.entries(MODI).map(([k, [n, d]]) => `<label class="small blk"><input type="radio" name="${nome}" value="${k}"${cur === k ? ' checked' : ''}> <b>${n}</b>: <span class="mut">${d}</span></label>`).join('');
  box.innerHTML = `<h3>Come lavori</h3>
    <p class="small mut">Cambiarlo non cancella né sposta niente: cambia solo quanto l'app ti propone.</p>
    ${radio('modoTutti', st.modo.tutti)}
    <details${Object.keys(st.modo.esami).length || oggi ? ' open' : ''}><summary class="small">Per un esame o solo per oggi</summary>
      <label class="small blk">Solo per oggi <select data-mo="oggi"><option value="">Come tutta l'app</option>${Object.entries(MODI).map(([k, [n]]) => `<option value="${k}"${oggi === k ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
      ${ids.map(id => `<label class="small blk">${H(E[id].n)} <select data-mo="${H(id)}"><option value="">Come tutta l'app</option>${Object.entries(MODI).map(([k, [n]]) => `<option value="${k}"${st.modo.esami[id] === k ? ' selected' : ''}>${n}</option>`).join('')}</select>${st.modo.esami[id] ? ' ✎' : ''}</label>`).join('')}
    </details>
    <details${PI.modoDi() === 'autonomo' ? ' open' : ''}><summary class="small">Il mio metodo</summary>
      <p class="small mut">I passi della tua sessione, uno per riga: il timer li mostra al posto della guida quando lavori in autonomo.</p>
      <textarea id="metodoTxt" rows="4" placeholder="Es. Rileggo gli appunti&#10;Faccio uno schema&#10;Ripeto a voce">${H(st.metodo.join('\n'))}</textarea>
      <div class="row"><button type="button" class="btn" data-sm="1">Salva il mio metodo</button></div>
    </details>
    <details><summary class="small">Applica da solo</summary>
      <p class="small mut">Di base niente cambia senza la tua conferma. Qui puoi lasciare che una funzione applichi da sola le sue proposte (vedi sempre cosa ha fatto e puoi annullarlo).</p>
      <label class="small blk"><input type="checkbox" data-auto="insieme"${st.auto.insieme ? ' checked' : ''}> Studia insieme due esami vicini</label>
    </details>
    <div class="row"><button type="button" class="btn" data-rifai="1">Rifai il piano da oggi</button></div>
    <div id="modoAnt"></div><p class="msg small" id="modoMsg" aria-live="polite"></p>`;
}
document.addEventListener('change', e => {
  const t = e.target, box = $('modoCfg'); if (!box || !box.contains(t)) return;
  if (t.name === 'modoTutti') PI.applica(st => { st.modo.tutti = t.value; st.modo.scelto = true; });
  else if (t.dataset.mo === 'oggi') PI.applica(st => { st.modo.oggi = t.value ? { d: PI.today(), modo: t.value } : null; });
  else if (t.dataset.mo) PI.applica(st => { if (t.value) st.modo.esami[t.dataset.mo] = t.value; else delete st.modo.esami[t.dataset.mo]; });
  else if (t.dataset.auto) PI.applica(st => { st.auto[t.dataset.auto] = t.checked; });
  else return;
  const m = $('modoMsg'); if (m) m.textContent = 'Fatto. Piano, progressi e sessioni restano come sono.';
});
document.addEventListener('click', e => {
  const box = $('modoCfg'); if (!box || !box.contains(e.target)) return;
  if (e.target.closest('[data-sm]')) { const v = $('metodoTxt').value.split('\n').map(x => x.trim()).filter(Boolean); PI.applica(st => { st.metodo = v; }); $('modoMsg').textContent = v.length ? 'Il tuo metodo è salvato: ' + v.length + ' passi.' : 'Metodo tolto: il timer torna alla guida.'; }
  if (e.target.closest('[data-rifai]')) {
    const t = PI.today();
    conferma($('modoAnt'), 'Rifai il piano da oggi', st => {
      for (const d of Object.keys(st.giorni)) if (d >= t) delete st.giorni[d];
      for (const d of Object.keys(st.sessioni.perData)) if (d >= t) delete st.sessioni.perData[d];
      for (const g of st.insieme) for (const d of Object.keys(g.manuale || {})) if (d >= t) delete g.manuale[d];
    }, () => { $('modoMsg').textContent = 'Piano rifatto da oggi: tolte le scelte dei giorni futuri. I giorni passati e i progressi restano.'; });
  }
});

/* ---------- esami: data di inizio e proposte quando il tempo non basta ---------- */
function proposte(b) {
  const id = b.id, st = PI.st, o = [];
  // comincia prima: tanti giorni di studio prima della data scelta quanti ne mancano (gli altri esami tengono i loro)
  if (b.inizio) { let d = b.inizio, c = 0, k = 0; while (c < b.manca && k < 400) { d = PI.add(d, -1); if (PI.isStudy(d)) c++; k++; } if (d < b.inizio && d >= PI.today()) o.push({ k: 'inizio', t: `Comincia prima: dal ${PI.shortD(d)}`, perche: `ne mancano ${b.manca}`, f: s => { s.exams[id] = Object.assign({}, s.exams[id], { inizio: d }); } }); }
  const D = Math.max(1, b.n - b.manca), m = Math.ceil(PI.minEsame(id) * (D + b.manca) / D / 10) * 10;
  if (m <= 360) o.push({ k: 'tempo', t: `Più tempo al giorno: ${PI.minTxt(m)}`, perche: `con ${PI.minTxt(PI.minEsame(id))} al giorno i giorni non bastano`, f: s => { s.sessioni.minGiorno = m; } });
  const dopo = PI.appelliOf(id).find(a => a > PI.dateOf(id));
  if (dopo) o.push({ k: 'appello', t: `Prepara l'appello successivo: ${PI.shortD(dopo)}`, perche: 'più giorni prima dell\'esame', f: s => { s.exams[id] = Object.assign({}, s.exams[id], { date: dopo }); } });
  return o;
}
// «Inizio dello studio» di un esame: lo stesso pezzo nel Planner e nella pagina dell'esame (web/esame.js)
const inizioHtml = b => `<label class="small">Inizio dello studio <input type="date" data-inz="${H(b.id)}" value="${H(b.inizio || '')}" min="${PI.START}" max="${H(PI.dateOf(b.id))}" aria-label="Inizio dello studio di ${H(E[b.id].n)}"></label>${b.inizio ? ' <span title="Scelta tua: vale più del calcolo">✎</span> <button type="button" class="lnk" data-inzv="' + H(b.id) + '">Togli</button>' : ' <span class="small mut">(di solito lo calcola il piano)</span>'}<div class="inzant"></div>`;
const inizio = b => `<div class="inz">${inizioHtml(b)}</div>`;
function decora() {
  const box = $('exams'); if (!box || !PI.P) return;
  for (const b of PI.P.blocks) {
    const row = box.querySelector(`.exr[data-row="${b.id}"] .inf`); if (!row || row.querySelector('.inz') || PI.exStatus(b.id) === 'passed') continue;
    const el = document.createElement('div'); el.className = 'inz';
    el.innerHTML = inizioHtml(b);
    row.appendChild(el);
    if (b.manca > 0) {
      const key = 'tempo:' + b.id + ':' + PI.dateOf(b.id) + ':' + (b.inizio || '') + ':' + b.manca, P = proposte(b), aut = PI.modoDi(b.id) === 'autonomo';
      if (PI.st.rifiuti[key] || PI.st.avvisi[key]) continue;
      const s = document.createElement('div'); s.className = 'sug';
      if (aut || !P.length) s.innerHTML = `<p class="small warn">Per ${H(E[b.id].k)} mancano ${b.manca} giorni di studio prima dell'appello.</p><div class="row"><button type="button" class="btn" data-avv="${H(key)}">Ho capito</button></div>`;
      else s.innerHTML = `<p class="small"><b>Il tempo non basta</b>: <span>per ${H(E[b.id].k)} mancano ${b.manca} giorni di studio prima dell'appello.</span> <span>Puoi:</span></p>
        ${P.map((p, i) => `<label class="small blk"><input type="radio" name="pr-${H(b.id)}" value="${i}"${i === 0 ? ' checked' : ''}> <span>${H(p.t)}</span> <span class="mut">(<span>perché ${H(p.perche)}</span>)</span></label>`).join('')}
        <div class="row"><button type="button" class="btn" data-pr="si">Accetta</button><button type="button" class="btn" data-pr="mod">Modifica</button><button type="button" class="btn" data-pr="no">Faccio io</button></div><div class="prant"></div>`;
      s.onclick = e => {
        const x = e.target.closest('[data-pr],[data-avv]'); if (!x) return;
        if (x.dataset.avv) { PI.applica(st => { st.avvisi[x.dataset.avv] = PI.today(); }); return; }
        if (x.dataset.pr === 'no') { PI.applica(st => { st.rifiuti[key] = PI.today(); }); return; }
        if (x.dataset.pr === 'mod') { const i = el.querySelector('[data-inz]'); if (i) i.focus(); return; }
        const p = P[+(s.querySelector(`input[name="pr-${b.id}"]:checked`) || { value: 0 }).value];
        conferma(s.querySelector('.prant'), p.t, p.f);
      };
      row.appendChild(s);
    }
  }
}
document.addEventListener('change', e => {
  const t = e.target; if (!t.dataset || !t.dataset.inz) return;
  e.stopImmediatePropagation();
  const id = t.dataset.inz, v = /^\d{4}-\d{2}-\d{2}$/.test(t.value) ? t.value : '';
  conferma(t.closest('.inz').querySelector('.inzant'), v ? 'Inizio dello studio di ' + E[id].k + ': ' + PI.shortD(v) : 'Inizio calcolato dal piano', st => { st.exams[id] = Object.assign({}, st.exams[id]); if (v) st.exams[id].inizio = v; else delete st.exams[id].inizio; });
}, true);
document.addEventListener('click', e => {
  const x = e.target.closest('[data-inzv]'); if (!x) return;
  const id = x.dataset.inzv;
  conferma(x.closest('.inz').querySelector('.inzant'), 'Inizio calcolato dal piano', st => { st.exams[id] = Object.assign({}, st.exams[id]); delete st.exams[id].inizio; });
});

/* ---------- giorno scelto a mano ---------- */
function sceltaGiorno(d) {
  const box = $('dayInfo'); if (!box || d < PI.today() || !PI.isStudy(d)) return;
  const st = PI.st, g = st.giorni[d], ids = PI.PORDER.filter(id => PI.dateOf(id) > d && PI.exStatus(id) !== 'passed');
  if (!ids.length) return;
  const id = g && E[g.id] ? g.id : (PI.sessDi(d)[0] && PI.sessDi(d)[0].id) || ids[0];
  const el = document.createElement('details'); el.className = 'scg'; el.open = !!g || PI.modoDi(id) === 'autonomo';
  el.innerHTML = `<summary class="small">Scegli tu cosa studiare${g ? ' ✎' : ''}</summary>
    <label class="small blk">Esame <select data-gx>${ids.map(x => `<option value="${H(x)}"${x === id ? ' selected' : ''}>${H(E[x].k)}</option>`).join('')}</select></label>
    <label class="small blk">Argomento <select data-gu>${E[id].u.map(t => `<option value="${H(t[2])}"${g && g.uid === t[2] ? ' selected' : ''}>${H(t[0])}</option>`).join('')}<option value=""${g && !g.uid ? ' selected' : ''}>Ripasso</option></select></label>
    <div class="row"><button type="button" class="btn" data-gs="1">Salva la scelta</button>${g ? '<button type="button" class="btn" data-gt="1">Torna al calcolo</button>' : ''}</div>
    <p class="small mut">La tua scelta vale più del calcolo: il piano non la sposta.</p>`;
  el.querySelector('[data-gx]').onchange = e => { const u = el.querySelector('[data-gu]'); u.innerHTML = E[e.target.value].u.map(t => `<option value="${H(t[2])}">${H(t[0])}</option>`).join('') + '<option value="">Ripasso</option>'; };
  el.onclick = e => {
    if (e.target.closest('[data-gs]')) { const x = el.querySelector('[data-gx]').value, u = el.querySelector('[data-gu]').value; PI.applica(s => { s.giorni[d] = { id: x, uid: u }; }); }
    if (e.target.closest('[data-gt]')) PI.applica(s => { delete s.giorni[d]; });
  };
  box.appendChild(el);
}

/* ---------- Porta sul telefono (logica in web/porta.js) ---------- */
// Telefono e Impostazioni › Dati usano lo stesso file: messaggi e anteprima nel riquadro da cui si parte
let portaDa = null;
const portaEl = (ch, id) => (portaDa && portaDa.closest('[data-porta-box]') && portaDa.closest('[data-porta-box]').querySelector(`[data-porta-${ch}]`)) || $(id);
document.addEventListener('click', async e => {
  if (!e.target.closest('[data-porta="scarica"]') || !window.PORTA) return;
  portaDa = e.target;
  // chi tiene i dati in documenti a parte (versioni, conversazioni) li raccoglie adesso: la copia è sempre intera
  for (const x of window.PORTA_EXTRA || []) if (x.prima) { try { await x.prima(!!portaDa.closest('[data-porta-box]')); } catch (er) { portaEl('msg', 'portaMsg').textContent = 'Una parte non si è potuta leggere: riprova prima di fidarti di questa copia.'; return; } }
  const o = window.PORTA.esporta(PI.st, window.NS_PROFILE);
  // ore e testi del tirocinio (gli allegati restano sul computer)
  if (window.LAB && window.LAB.tirStore && window.TIROCINIO) o.tirocinio = window.TIROCINIO.perTelefono(window.LAB.tirStore.data);
  // il gioco (web/gioco/stato.js): oggetti, Dubbi amici, personaggio; le lettere solo dove lo dice web/gioco/lettere.js
  if (window.GIOCO && window.GIOCO_STATO) o.gioco = window.GIOCO.stato();
  // testi privati (web/privato.js): nella copia sempre, nel file del telefono solo se scelto ogni volta
  if (window.PRIVATO) window.PRIVATO.nelFile(o, !!portaDa.closest('[data-porta-box]'));
  // altre parti che viaggiano nel file (concorsi: banche dei quiz; ricevute e titoli solo nella copia): ognuna decide cosa mettere
  const extra = [];
  for (const x of window.PORTA_EXTRA || []) { try { const m = x.esporta(o, !!portaDa.closest('[data-porta-box]')); if (m) extra.push(m); } catch (er) { /* una parte che non risponde non ferma il file */ } }
  const blob = new Blob([JSON.stringify(o)], { type: 'application/json' }), a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'memoria-piano-' + PI.today() + '.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  portaEl('msg', 'portaMsg').textContent = (portaDa.closest('[data-porta-box]') ? 'Copia scaricata: tienila dove vuoi.' : 'File scaricato: aprilo nell\'app sul telefono.') + (extra.length ? ' ' + extra.join(' ') : '');
  // sulla copia: anche una copia controllata dei testi privati nella cartella dati (scritta, riaperta, confrontata)
  if (portaDa.closest('[data-porta-box]') && window.PRIVATO && o.privato) { const m = portaEl('msg', 'portaMsg'); window.PRIVATO.copiaControllata(PI.today()).then(r => { if (!r) return; const sp = document.createElement('span'); sp.textContent = r.ok ? 'Le lettere hanno anche una copia controllata nella cartella dei dati.' : 'La copia controllata delle lettere non è riuscita: riprova.'; m.append(' ', sp); }); }
});
document.addEventListener('change', e => {
  const t = e.target; if (!t.dataset || !t.dataset.portaFile || !t.files || !t.files[0] || !window.PORTA) return;
  portaDa = t;
  const r = new FileReader();
  r.onload = () => {
    let u; try { u = window.PORTA.unisci(PI.st, window.PORTA.leggi(String(r.result || ''))); } catch (er) { portaEl('msg', 'portaMsg').textContent = er.message; return; }
    // sul telefono non ci sono le Impostazioni: corso ed esami arrivano dal file del computer
    const prof = !(window.NS && window.NS.api) ? window.PORTA.leggiProfilo(String(r.result || '')) : null;
    // ore del tirocinio segnate sull'altro dispositivo: si sommano senza doppioni
    let tir = null; try { const f = JSON.parse(String(r.result || '')); if (f && f.tirocinio && window.LAB && window.LAB.tirStore && window.TIROCINIO) tir = window.TIROCINIO.unisci(window.LAB.tirStore.data, f.tirocinio); } catch (er) { tir = null; }
    if (tir) u.conti.nuovi += tir.conti.nuovi;
    // il gioco: oggetti uniti (data più vecchia), personaggio più recente; le scelte restano di questo dispositivo
    let gio = null, lett = null; try { const f = JSON.parse(String(r.result || '')); if (f && f.gioco && window.GIOCO && window.GIOCO_STATO) gio = window.GIOCO_STATO.unisci(window.GIOCO.stato(), f.gioco); if (f && (f.privato || f.lettere)) lett = f; } catch (er) { gio = null; }
    const c = u.conti, ant = portaEl('ant', 'portaAnt');
    ant.innerHTML = `<div class="ant"><p class="small"><span>Dal file: ${c.nuovi} cose nuove, ${c.aggiornati} più recenti, ${c.tenutiEntrambi} note tenute in due versioni.</span></p>
      <div class="row"><button type="button" class="btn" data-ap="si">Applica</button><button type="button" class="btn" data-ap="no">Annulla</button></div></div>`;
    ant.onclick = ev => { const b = ev.target.closest('[data-ap]'); if (!b) return; ant.onclick = null; ant.innerHTML = ''; if (b.dataset.ap === 'si') { PI.applica(st => { for (const k of Object.keys(u.piano)) st[k] = u.piano[k]; }); { let f0 = null; try { f0 = JSON.parse(String(r.result || '')); } catch (er) { f0 = null; } if (f0) for (const x of window.PORTA_EXTRA || []) { try { x.importa(f0); } catch (er) { /* una parte rovinata non ferma le altre */ } } } if (tir) { window.LAB.tirStore.data = Object.assign(window.LAB.tirStore.data, tir.reg); window.LAB.tirStore.save(); } if (gio) window.GIOCO.cambia(() => gio); if (lett && window.PRIVATO) window.PRIVATO.dalFile(lett); portaEl('msg', 'portaMsg').textContent = 'Piani uniti.';
      if (prof) { try { localStorage.setItem('memoria.profilo', JSON.stringify(prof)); portaEl('msg', 'portaMsg').textContent = 'Piani uniti, con il corso e gli esami del computer: l\'app si riapre.'; setTimeout(() => location.reload(), 1200); } catch (er) { portaEl('msg', 'portaMsg').textContent = 'Piani uniti, ma non riesco a salvare gli esami su questo telefono.'; } } } };
  };
  r.readAsText(t.files[0]);
});

/* ---------- promemoria: quali tipi ---------- */
function renderRem() {
  const box = $('remTipi'), R = window.PROMEMORIA; if (!box || !R) return;
  const T = Object.assign({}, R.ON, PI.st.remindTipi);
  box.innerHTML = '<legend>Di cosa avvisarti</legend>' + Object.entries(R.TIPI).map(([k, n]) => `<label class="blk"><input type="checkbox" data-rt="${k}"${T[k] ? ' checked' : ''}> ${H(n)}</label>`).join('');
}
document.addEventListener('change', e => { const t = e.target; if (!t.dataset || !t.dataset.rt) return; PI.applica(st => { st.remindTipi = Object.assign({}, st.remindTipi, { [t.dataset.rt]: t.checked }); }); });
window.addEventListener('piano-update', renderRem);
renderRem();

window.addEventListener('piano-update', () => { const a = document.activeElement, b = $('modoCfg'); if (!(b && a && b.contains(a) && a.tagName === 'TEXTAREA')) renderModo(); decora(); });
window.addEventListener('piano-esami', decora);
window.addEventListener('piano-giorno', e => sceltaGiorno(e.detail));
window.SCELTE = { renderModo, decora, proposte, MODI, inizio };
renderModo(); decora();
})();
