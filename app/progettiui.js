/* Progetti per tutti nella pagina (logica in web/progetti.js): la Panoramica e il Materiale di un progetto leggero, la scheda Progetti
   di un esame, le scadenze nel Piano. Le parti che si accendono sono quelle dei progetti di ricerca (web/progettoui.js). */
(() => {
const PI = window.PIANO, PJ = window.PROGETTI, PL = window.PAGINA_LAVORO, LV = window.LAVORI, LAB = window.LAB; if (!PI || !PJ || !PL || !LV) return;
const H = LAB.H, T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t), NSP = () => window.NS_PROFILE || {}, nid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const di = id => { const v = PI.lavori.di(id); return v && PJ.leggero(v) ? v : null; }, dati = id => PJ.pulisci(PI.lavori.dati(id)), itD = d => (d ? d.split('-').reverse().join('/') : '');
const esami = () => (window.DATI ? window.DATI.voci() : []).filter(v => v.forma !== 'att').map(v => [v.k, v.x.n]), nomeEx = k => (esami().find(x => x[0] === k) || ['', ''])[1];
const opz = (L, v) => L.map(([k, n]) => `<option value="${H(k)}"${k === v ? ' selected' : ''}>${H(n)}</option>`).join('');
function salva(id, f) { const d = dati(id); f(d); PI.lavori.cambia(id, { dati: PJ.pulisci(d) }); }
// Piano e progetti allineati: dopo ogni cambiamento, anche arrivato dal telefono
let giro = 0; function allinea() { if (giro || !PJ.allinea(PI.st)) return; giro = 1; try { PI.save(); PI.applica(() => {}); } finally { giro = 0; } }
window.addEventListener('piano-update', allinea); setTimeout(allinea, 300);

/* ---------- cose da fare: le stesse nella Panoramica del progetto e della tesi nata da un progetto ---------- */
function fare(id, d) {
  const L = Object.entries(d.fare).sort(([, a], [, b]) => a.fatto - b.fatto || (a.entro || '9').localeCompare(b.entro || '9') || a.ts - b.ts), chi = [...new Set(L.map(([, x]) => x.chi).filter(Boolean))];
  return `<section class="excard pjl"><h3>${H(T('Cose da fare'))}</h3>${L.length ? `<ul class="pjf">${L.map(([k, x]) => `<li${x.fatto ? ' class="fatto"' : ''}><label><input type="checkbox" data-pjf="${H(id)}:${k}"${x.fatto ? ' checked' : ''}> <span translate="no">${H(x.t)}</span></label>${x.chi ? ` <span class="chip" translate="no">${H(x.chi)}</span>` : ''}${x.entro ? ` <span class="small mut">${H(T('entro il'))} ${H(itD(x.entro))}</span>` : ''} <button type="button" class="lnk small" data-pjfd="${H(id)}:${k}" aria-label="${H(T('Togli') + ' ' + x.t)}">${H(T('Togli'))}</button></li>`).join('')}</ul>` : ''}
    <form class="row pjn" data-pjfn="${H(id)}"><label class="small pjg">${H(T('Che cosa'))}<input name="t" maxlength="200" required></label><label class="small">${H(T('Entro (se serve)'))}<input name="entro" type="date"></label><label class="small">${H(T('Chi (soprannome)'))}<input name="chi" maxlength="40" list="pjChi" autocomplete="off" size="12"></label><datalist id="pjChi">${chi.map(c => `<option value="${H(c)}">`).join('')}</datalist><button class="btn" type="submit">${H(T('Aggiungi'))}</button></form>
    <p class="small mut">${H(T('Quelle con una data entrano nel Piano: spuntarle qui o lì è la stessa cosa.'))}</p></section>`;
}
const note = (id, d) => `<section class="excard pjl"><h3>${H(T('Note'))}</h3><textarea data-pjnote="${H(id)}" rows="6" maxlength="20000" aria-label="${H(T('Note'))}" translate="no">${H(d.note)}</textarea></section>`;
function panoramica(pan, id) {
  const v = di(id), d = dati(id), con = v.stato === 'concluso', E = esami(); pan.innerHTML = `
    <p class="pjd">${d.ex && nomeEx(d.ex) ? `<a href="${H(window.ESAME.href(d.ex, 'progetti'))}" translate="no">${H(nomeEx(d.ex))}</a> · ` : ''}${H(T(PJ.CHE[d.che]))}${v.data ? ' · ' + H(T('scadenza')) + ' ' + H(PI.long(v.data)) : ''}</p>
    ${fare(id, d)}${note(id, d)}
    <details class="lvdati"${v.data || Object.keys(d.fare).length ? '' : ' open'}><summary>${H(T('Nome, scadenza ed esame'))}</summary><form class="exdati" data-pjbase="${H(id)}"><label class="small">${H(T('Nome'))} <input name="n" value="${H(v.n)}" maxlength="120" required></label><label class="small">${H(T('Che cos\'è'))} <select name="che">${opz(Object.entries(PJ.CHE).map(([k, n]) => [k, T(n)]), d.che)}</select></label><label class="small">${H(T('Scadenza'))} <input type="date" name="data" value="${H(v.data || '')}"></label>${E.length ? `<label class="small">${H(T('Sta nell\'esame'))} <select name="ex">${opz([['', T('Nessuno, sta da solo')]].concat(E), d.ex)}</select></label>` : ''}<label class="small">${H(T('Colore'))} <input type="color" name="c" value="${H(v.c)}"></label><div class="row"><button class="btn pri" type="submit">${H(T('Salva'))}</button></div><p class="small mut">${H(T('Un progetto non vale CFU. Se il tuo ne ha, trasformalo in un\'attività del percorso.'))}</p></form></details>
    <details class="lvdati"><summary>${H(T('Altre parti, se servono'))}</summary><fieldset class="pjp"><legend class="small mut">${H(T('Spegnerne una la nasconde soltanto: quello che hai scritto resta.'))}</legend>${PJ.PARTI.map(([k, n]) => `<label><input type="checkbox" data-pjparte="${H(id)}:${k}"${d.parti[k] ? ' checked' : ''}> ${H(T(n))}</label>`).join('')}</fieldset></details>
    <div class="row pjz"><button type="button" class="btn" data-pjfine="${H(id)}">${H(T(con ? 'Riapri il progetto' : 'Concludi il progetto'))}</button><button type="button" class="btn" data-pjtesi="${H(id)}">${H(T('Trasforma in tesi'))}</button>${window.DATI && NSP().esami && !LAB.viewOff('dafare') ? `<button type="button" class="btn" data-pjatt="${H(id)}">${H(T('Trasforma in attività con CFU'))}</button>` : ''}<button type="button" class="btn" data-lvdel="${H(id)}">${H(T('Elimina'))}</button></div>${con ? `<p class="small mut">${H(T('Concluso: file, note e lavori restano qui. Le scadenze non sono più nel Piano.'))}</p>` : ''}<p class="small" role="status" data-pjdice></p>`;
}
/* ---------- materiale: la cartella del progetto e le cose raccolte, come collegamenti ---------- */
const nomeLeg = x => (x.t === 'ex' ? nomeEx(x.id) : x.t === 'lv' ? (PI.lavori.di(x.id) || {}).n : x.t === 'mi' ? ((window.MIEIUI && window.MIEIUI.trova(x.id)) || {}).n : '') || '';
function materiale(pan, id) {
  const d = dati(id), CC = window.CARTELLE && window.CARTELLE.attive() ? window.CARTELLE : null, C = CC ? CC.cartelleDi(id) : [], mie = window.MIEIUI ? window.MIEIUI.tutti().filter(x => x.ex !== id) : [];
  const A = [['ex', esami().map(([k, n]) => ['ex|' + k, n])], ['lv', PI.lavori.tutti().filter(v => v.id !== id && !PJ.porta(PI.st.lavori, v.id, id)).map(v => ['lv|' + v.id, v.n])], ['mi', mie.map(x => ['mi|' + x.id, x.n])]].map(([t, L]) => [t, L.filter(([k]) => !d.legami.some(x => x.t + '|' + x.id === k))]).filter(([, L]) => L.length), TIT = { ex: 'Esami', lv: 'Progetti, percorsi e tesi', mi: 'I miei lavori' };
  pan.innerHTML = `${CC ? `<h3 class="exh">${H(T('La cartella del progetto'))}</h3>${C.length ? `<p><button type="button" class="lnk" data-pjva="ca|${H(C[0].dir)}" translate="no">${H(C[0].dir)}</button></p><p class="small mut">${H(T('I file sono nel menu a sinistra, sotto Materiale.'))}</p>` : `<div class="row"><button type="button" class="btn" data-pjcart="scegli">${H(T('Scegli una cartella'))}</button><button type="button" class="btn" data-pjcart="crea">${H(T('Creane una'))}</button></div>`}` : ''}
    <h3 class="exh">${H(T('Cose raccolte'))}</h3><p class="small mut">${H(T('Sono collegamenti: niente si sposta, e toglierne uno non elimina niente.'))}</p>
    ${d.legami.length ? `<ul class="pjf">${d.legami.map((x, i) => { const n = nomeLeg(x), persa = 'exlvmi'.includes(x.t) && !n; return `<li><span class="chip">${H(T(x.t === 'lv' ? { progetto: 'Progetto', percorso: 'Percorso', tesi: 'Tesi', concorso: 'Concorso' }[LV.tipoDi(x.id)] || 'Progetto' : PJ.TIPI_LEGAMI[x.t]))}</span> ${persa ? `<span class="mut"><span translate="no">${H(x.n)}</span> · ${H(T('non c\'è più'))}</span>` : `<button type="button" class="lnk" data-pjva="${H(x.t + '|' + x.id)}" translate="no">${H(n || x.n || x.id)}</button>`} <button type="button" class="lnk small" data-pjslega="${i}" aria-label="${H(T('Togli dalla raccolta') + ' ' + (n || x.n))}">${H(T('Togli dalla raccolta'))}</button></li>`; }).join('')}</ul>` : ''}
    <div class="row">${A.length ? `<form class="row" data-pjlega="${H(id)}"><label class="small">${H(T('Aggiungi'))} <select name="x">${A.map(([t, L]) => `<optgroup label="${H(T(TIT[t]))}">${L.slice(0, 400).map(([k, n]) => `<option value="${H(k)}">${H(n)}</option>`).join('')}</optgroup>`).join('')}</select></label><button class="btn" type="submit">${H(T('Aggiungi'))}</button></form>` : ''}${CC ? `<button type="button" class="btn" data-pjfile="${H(id)}">${H(T('Aggiungi un file o una cartella'))}</button>` : ''}${window.ARRIVO ? window.ARRIVO.pulsante('lv:' + id) : ''}</div><p class="small" role="status" data-pjdice></p>`;
  pan.dataset.pjid = id;
}
// la scheda Progetti di un esame
function diEsame(pan, k) {
  const L = PJ.diEsame(PI.st.lavori, k); pan.innerHTML = `<p class="small mut">${H(T('Relazioni di laboratorio, lavori di gruppo, presentazioni, tesine: ognuno con la sua scadenza, le cose da fare e il suo materiale.'))}</p>${L.length ? `<ul class="lvlist">${L.map(v => `<li style="--c:${H(v.c)}"><a href="${H(LV.href(v.id))}"><b translate="no">${H(v.n)}</b> <span class="chip">${H(T(v.stato === 'concluso' ? 'Concluso' : PJ.CHE[PJ.pulisci(v.dati).che]))}</span></a><span class="small mut">${[v.data && itD(v.data), conta(v)].filter(Boolean).map(H).join(' · ')}</span></li>`).join('')}</ul>` : ''}${modulo(k)}`;
}
const conta = v => { const F = Object.values(PJ.pulisci(v.dati).fare); return F.length ? F.filter(x => x.fatto).length + ' ' + T('di') + ' ' + F.length + ' ' + T('cose fatte') : ''; };
const modulo = k => `<form class="card pjnew" data-pjnuovo="${H(k || '')}"><h3>${H(T('Nuovo progetto'))}</h3><div class="row"><label class="small pjg">${H(T('Nome'))}<input name="n" maxlength="120" required></label><label class="small">${H(T('Che cos\'è'))}<select name="che">${opz(Object.entries(PJ.CHE).map(([c, n]) => [c, T(n)]), k ? 'relazione' : 'raccolta')}</select></label><label class="small">${H(T('Scadenza (se c\'è)'))}<input type="date" name="data"></label><button class="btn pri" type="submit">${H(T('Crea'))}</button></div></form>`;
const crea = (n, ex, che, data) => PI.lavori.crea('progetto', { n, stato: 'attivo', data: data || '', dati: Object.assign(PJ.nuovo(ex, che), { dataTs: data ? Date.now() : 0 }) });

/* ---------- azioni ---------- */
const dice = t => { const m = document.querySelector('[data-pjdice]'); if (m) m.textContent = T(t); }, sep = s => { const i = s.indexOf('|'); return [s.slice(0, i), s.slice(i + 1)]; }, pezzi = s => { const i = s.lastIndexOf(':'); return [s.slice(0, i), s.slice(i + 1)]; };
async function va(x) { const [t, id] = sep(x); if (t === 'ex') location.hash = window.ESAME.href(id).slice(1); else if (t === 'lv') location.hash = LV.href(id).slice(1); else if (t === 'mi') window.MIEIUI.apri(window.MIEIUI.trova(id)); else if (/^qui:/.test(id) && window.ARRIVO) window.ARRIVO.apri(id); else if (!window.GUIDA || !(window.CARTELLE && window.CARTELLE.attive())) dice('I file si aprono dal computer.'); else if (t === 'fl') window.GUIDA.viewFile(id); else { try { const D = await window.claude.use('desktop'); await D.shell.openPath(id); } catch (e) { dice('Non riesco ad aprirla: controlla che la cartella ci sia ancora.'); } } }
async function tesi(id) {
  const v = di(id); if (!v || !await window.CHIEDI({ titolo: 'Trasformare il progetto in tesi?', testo: 'Nome, scadenza, cose da fare, note, foglietti, materiale e lavori passano alla tesi. Il progetto non resta nell\'elenco.', si: 'Trasforma' })) return;
  const nuovo = LV.codice('tesi', PI.st.lavori); PJ.inTesi(PI.st, id, nuovo, Date.now()); PI.rinominaCodici({ [id]: nuovo }); for (const e of PI.st.eventi || []) if (e.lav === id) e.lav = nuovo; if (PI.st.registroIA && PI.st.registroIA[id]) { PI.st.registroIA[nuovo] = PI.st.registroIA[id]; delete PI.st.registroIA[id]; }
  const c = (NSP().cartelleLavori || {})[id]; if (c && window.NS && window.NS.api) { try { await window.NS.api('setup/cartellalavoro', { id: nuovo, cartella: c.cartella, n: v.n }); const r = await window.NS.api('setup/cartellalavoro', { id, cartella: '' }); PI.nuovoProfilo(r.profilo); } catch (e) { /* la cartella si riaggancia dal Materiale */ } }
  PI.applica(() => {}); location.hash = LV.href(nuovo).slice(1); return nuovo;
}
document.addEventListener('submit', e => {
  const f = e.target.closest && e.target.closest('[data-pjfn],[data-pjbase],[data-pjnuovo],[data-pjlega]'); if (!f) return; e.preventDefault(); const d = f.dataset, v = n => (f.elements[n] ? f.elements[n].value.trim() : ''), ora = Date.now();
  if (d.pjfn) { if (!v('t')) return; salva(d.pjfn, D => { D.fare[nid()] = { t: v('t'), entro: v('entro'), chi: v('chi'), fatto: false, ts: ora }; }); PL.render(); const n = document.querySelector('[data-pjfn] [name=t]'); if (n) n.focus(); }
  else if (d.pjbase) { const id = d.pjbase, D = dati(id), pr = di(id); if (pr.data !== v('data') || pr.n !== v('n')) D.dataTs = ora; Object.assign(D, { che: v('che'), ex: f.elements.ex ? v('ex') : D.ex }); PI.lavori.cambia(id, { n: v('n'), k: '', data: v('data'), c: v('c'), dati: PJ.pulisci(D) }); PL.render(); dice('Salvato.'); }
  else if (d.pjnuovo != null) { const id = crea(v('n'), d.pjnuovo, v('che'), v('data')); location.hash = LV.href(id).slice(1); }
  else { const [t, id] = sep(v('x')), n = f.elements.x.selectedOptions[0].textContent; lega(d.pjlega, { t, id, n }); }
});
function lega(id, x) { const ok = PJ.lega(PI.st.lavori, id, x); if (ok) { PI.lavori.cambia(id, {}); if (PL.corrente() === id) PL.render(); } return ok; }
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset || {}; if (d.pjf) { const [id, k] = pezzi(d.pjf); salva(id, D => { if (D.fare[k]) Object.assign(D.fare[k], { fatto: t.checked, ts: Date.now() }); }); PL.render(); const b = document.querySelector(`[data-pjf="${d.pjf}"]`); if (b) b.focus(); }
  else if (d.pjparte) { const [id, k] = pezzi(d.pjparte); salva(id, D => { if (t.checked) D.parti[k] = 1; else delete D.parti[k]; }); PL.render(); const b = document.querySelector(`[data-pjparte="${d.pjparte}"]`); if (b) { b.closest('details').open = true; b.focus(); } }
  else if (d.pjnote) { const D = dati(d.pjnote); if (D.note !== t.value) { D.note = t.value; PI.lavori.salvaDati(d.pjnote, PJ.pulisci(D)); } }
});
// le note si salvano anche mentre si scrive, senza ridisegnare la pagina
let tn = null; document.addEventListener('input', e => { const t = e.target; if (!t.dataset || !t.dataset.pjnote) return; clearTimeout(tn); tn = setTimeout(() => t.dispatchEvent(new Event('change', { bubbles: true })), 600); });
document.addEventListener('click', async e => {
  const b = e.target.closest && e.target.closest('[data-pjfd],[data-pjfine],[data-pjtesi],[data-pjatt],[data-pjva],[data-pjslega],[data-pjfile],[data-pjcart]'); if (!b) return; const d = b.dataset, qui = PL.corrente();
  if (d.pjfd) { const [id, k] = pezzi(d.pjfd); salva(id, D => { delete D.fare[k]; }); PL.render(); }
  else if (d.pjfine) { const v = di(d.pjfine); PI.lavori.cambia(d.pjfine, { stato: v.stato === 'concluso' ? 'attivo' : 'concluso' }); PL.render(); }
  else if (d.pjtesi) tesi(d.pjtesi);
  else if (d.pjatt) { try { await window.DATI.tipoLavoro(d.pjatt, 'attivita'); } catch (er) { dice(er.message || String(er)); } }
  else if (d.pjva) va(d.pjva);
  else if (d.pjslega) { const D = dati(qui); D.legami.splice(+d.pjslega, 1); PI.lavori.cambia(qui, { dati: D }); PL.render(); dice('Tolto dalla raccolta. Non ho eliminato niente.'); }
  else if (d.pjcart) { await window.CARTELLE[d.pjcart](qui); PL.render(); }
  else if (d.pjfile) { const r = await window.SCEGLICARTELLA('~', { file: 1 }); if (r) lega(d.pjfile, { t: r.file ? 'fl' : 'ca', id: r.abs, n: r.abs.split(/[\\/]/).pop() }); }
});
PL.registra('leggero', 'panoramica', panoramica); PL.registra('leggero', 'materiale', materiale); PL.registra('esame', 'progetti', diEsame);
window.PROGETTIUI = { crea, lega, modulo, fare, note, tesi, conta, allinea };
})();
