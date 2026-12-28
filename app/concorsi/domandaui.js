/* Scheda «Domanda e titoli» del concorso (PLAN-10, punto 3).
   - Cosa serve per la domanda: gli allegati del bando confermato e le voci scritte a mano; cosa manca, entro quando
     (la scadenza della domanda confermata). dati.documenti = { mano: [{ k, n }], fatti: { k: true } }.
   - Ricevute e numero di pratica: solo sul computer (web/concorsi/privati.js). Sul telefono la sezione dice dove sono.
   - Titoli: un archivio solo, riusabile in tutti i concorsi (studio, servizio, lingue, corsi), con data e documento.
     Il punteggio viene dalla tabella dei titoli del bando confermata: sempre «stimato», riga per riga, con i dubbi.
   - L'app non compila e non invia la domanda e non chiede credenziali. */
(() => {
const PI = window.PIANO, TI = window.CONC_TITOLI, PV = window.CONC_PRIVATI, BA = window.CONC_BANDO, C = window.CONCORSO, CU = window.CONCORSI_UI;
if (!PI || !TI || !PV || !BA || !CU) return;
const { H, T, itD } = CU;
const f2 = x => String(Math.round(x * 1000) / 1000).replace('.', ',');
function scheda(pan, cid) {
  const d = CU.dati(cid), b = BA.pulisci(d.bando), Dc = d.documenti || {};
  const scad = BA.valore(b, 'scadenza'), all = BA.valore(b, 'allegati');
  const doc = TI.documenti(Array.isArray(all) ? all : all ? [all] : [], Dc.mano, Dc.fatti);
  let h = `<p class="small cnuff" role="note">${H(T('L\'app non compila e non invia la domanda e non ti chiede password o credenziali: la domanda si fa nel modo indicato dal bando.'))}</p>`;
  // documenti
  h += `<h3 class="exh">${H(T('Cosa serve per la domanda'))}</h3>`;
  h += `<p class="small">${doc.L.length ? H(doc.mancano ? T('Mancano # su #.').replace('#', doc.mancano).replace('#', doc.L.length) : T('Hai tutto.')) : ''}${scad && scad.d ? ' ' + H(T('Entro il')) + ' ' + H(itD(scad.d)) + (scad.ora ? ' ' + H(T('ore')) + ' ' + H(scad.ora) : '') + '.' : ' <span class="mut">' + H(T('La scadenza della domanda non è ancora confermata nel bando.')) + '</span>'}</p>`;
  if (doc.L.length) h += `<ul class="cndoc">${doc.L.map(x => `<li><label><input type="checkbox" data-cndocok="${H(cid)}" data-k="${H(x.k)}"${x.fatto ? ' checked' : ''}> ${H(x.n)}</label> <span class="small mut">(${H(T(x.fonte === 'bando' ? 'dal bando' : 'scritto da te'))})</span>${x.fonte === 'tu' ? ` <button type="button" class="linkbtn" data-cndocvia="${H(cid)}" data-k="${H(x.k)}">${H(T('Togli'))}</button>` : ''}</li>`).join('')}</ul>`;
  else h += `<p class="small mut">${H(T('Gli allegati arrivano dal bando quando li confermi; puoi aggiungere anche altre voci.'))}</p>`;
  h += `<form class="row" data-cndocadd="${H(cid)}"><label class="small">${H(T('Altro da preparare'))} <input name="n" maxlength="200" required placeholder="${H(T('Es. copia del documento d\'identità'))}"></label><button class="btn" type="submit">${H(T('Aggiungi'))}</button></form>`;
  // ricevute e numero di pratica
  h += `<h3 class="exh">${H(T('Ricevute e numero di pratica'))}</h3>`;
  if (!PV.sulComputer()) h += `<p class="small">${H(T('Ricevute, numeri di pratica e titoli stanno solo sul computer: qui non arrivano.'))}</p>`;
  else {
    const R = PV.dati().ricevute.filter(x => x.lav === cid && x.tipo !== 'titolo');
    h += `<p class="small mut">${H(T('Restano solo su questo computer: non vanno sul telefono né all\'IA. Entrano nella copia dei dati.'))}</p>`;
    if (R.length) h += `<ul class="small cnric">${R.map(x => `<li><b>${H(T(PV.TIPI[x.tipo]))}</b>${x.testo ? ': <span translate="no">' + H(x.testo) + '</span>' : ''}${x.d ? ' · ' + H(itD(x.d)) : ''}${x.file ? ` · <span translate="no" class="mut">${H(x.file)}</span>` : ''} <button type="button" class="linkbtn" data-cnricvia="${H(x.id)}">${H(T('Togli'))}</button></li>`).join('')}</ul>`;
    h += `<form class="row" data-cnricadd="${H(cid)}"><label class="small">${H(T('Che cosa'))} <select name="tipo">${['invio', 'ricevuta', 'pratica', 'altro'].map(k => `<option value="${k}">${H(T(PV.TIPI[k]))}</option>`).join('')}</select></label>
      <label class="small">${H(T('Numero o testo'))} <input name="testo" maxlength="300" autocomplete="off"></label><label class="small">${H(T('File sul computer (facoltativo)'))} <input name="file" maxlength="1000" placeholder="/Users/…/ricevuta.pdf"></label><label class="small">${H(T('Data'))} <input type="date" name="d"></label>
      <button class="btn" type="submit">${H(T('Salva'))}</button></form>`;
  }
  // titoli
  h += `<h3 class="exh">${H(T('Titoli'))}</h3>`;
  if (!PV.sulComputer()) { pan.innerHTML = h + `<p class="small mut">${H(T('L\'archivio dei titoli e il punteggio stimato si vedono sul computer.'))}</p>`; return; }
  const tabTesto = BA.valore(b, 'titoli'), tab = tabTesto ? TI.tabella(tabTesto) : [], Ti = PV.dati().titoli;
  if (!tabTesto) h += `<p class="small mut">${H(BA.pulisci(d.bando).campi.titoli && BA.pulisci(d.bando).campi.titoli.stato === 'proposta' ? T('La tabella dei titoli c\'è nel bando ma è da controllare: confermala nella scheda Bando.') : T('Senza la tabella dei titoli confermata, l\'app non stima il punteggio.'))}</p>`;
  else if (Ti.length) {
    const s = TI.stima(tab, Ti, T);
    h += `<div class="excard cntit"><span class="lbl">${H(T('Punteggio dei titoli stimato'))}</span><b class="big">${H(f2(s.totale))}</b><span class="small mut">${H(T('È una stima dalla tabella del bando confermata: conta quello che decide la commissione.'))}</span>
      <ol class="small">${s.righe.map(r => `<li><b>${H(r.titolo)}</b>${r.voce ? ' → «' + H(r.voce) + '»' : ''}: ${r.conto ? H(r.conto) : '0'}${r.dubbi.map(x => `<br><span class="cnst-proposta">${H(T('Da verificare'))}</span> ${H(x)}`).join('')}</li>`).join('')}</ol>
      ${s.nonLette ? `<p class="small">${H(T('Righe della tabella che non si leggono bene: #. Correggile nella scheda Bando.').replace('#', s.nonLette))}</p>` : ''}</div>`;
  }
  h += `<p class="small mut">${H(T('I titoli valgono per tutti i tuoi concorsi: li scrivi una volta.'))}</p>`;
  if (Ti.length) h += `<ul class="small cntitoli">${Ti.map(x => {
    const docs = PV.dati().ricevute.filter(r => r.tipo === 'titolo' && r.ref === x.id);
    return `<li><b>${H(x.nome)}</b> <span class="mut">(${H(T(TI.CAT[x.cat]))}${x.d ? ' · ' + H(itD(x.d)) : ''}${x.da ? ' · ' + H(itD(x.da)) + '–' + H(itD(x.a)) : ''})</span>${docs.map(r => ` · <span translate="no" class="mut">${H(r.file || r.testo)}</span>`).join('')} <button type="button" class="linkbtn" data-cntitvia="${H(x.id)}">${H(T('Togli'))}</button></li>`;
  }).join('')}</ul>`;
  h += `<form data-cntitadd="1" class="cnesform"><div class="row"><label class="small">${H(T('Tipo'))} <select name="cat">${Object.entries(TI.CAT).map(([k, n]) => `<option value="${k}">${H(T(n))}</option>`).join('')}</select></label>
    <label class="small">${H(T('Titolo'))} <input name="nome" maxlength="200" required placeholder="${H(T('Es. laurea magistrale in…'))}"></label><label class="small">${H(T('Data'))} <input type="date" name="d"></label></div>
    <div class="row"><label class="small">${H(T('Servizio: dal'))} <input type="date" name="da"></label><label class="small">${H(T('al'))} <input type="date" name="a"></label><label class="small">${H(T('Documento sul computer (facoltativo)'))} <input name="file" maxlength="1000"></label></div>
    <div class="row"><button class="btn" type="submit">${H(T('Aggiungi il titolo'))}</button></div></form>`;
  pan.innerHTML = h;
}
const ridisegna = () => { if (window.PAGINA_LAVORO) window.PAGINA_LAVORO.render(); };
window.addEventListener('memoria-concorsi-privati', () => { if (/\/domanda$/.test(location.hash || '')) ridisegna(); });
const doc = (cid, f) => { const d = CU.dati(cid); d.documenti = Object.assign({ mano: [], fatti: {} }, d.documenti); f(d.documenti); PI.lavori.salvaDati(cid, d); ridisegna(); };
document.addEventListener('submit', e => {
  const f = e.target.closest && e.target.closest('[data-cndocadd],[data-cnricadd],[data-cntitadd]'); if (!f) return;
  e.preventDefault();
  const F = f.elements;
  if (f.dataset.cndocadd) { const n = F.n.value.trim(); if (n) doc(f.dataset.cndocadd, D => D.mano.push({ k: 'm:' + Date.now().toString(36), n })); return; }
  if (f.dataset.cnricadd) {
    const cid = f.dataset.cnricadd, x = { id: PV.nuovoId(), lav: cid, tipo: F.tipo.value, testo: F.testo.value, file: F.file.value, d: F.d.value, mod: Date.now() };
    if (!PV.pulisciRicevuta(x)) return;
    PV.cambia(D => D.ricevute.push(x)); return;
  }
  if (f.dataset.cntitadd) {
    const t = { id: PV.nuovoId(), cat: F.cat.value, nome: F.nome.value, d: F.d.value, da: F.da.value, a: F.a.value, mod: Date.now() };
    if (!TI.pulisciTitolo(t)) return;
    PV.cambia(D => { D.titoli.push(t); if (F.file.value.trim()) D.ricevute.push({ id: PV.nuovoId(), tipo: 'titolo', ref: t.id, file: F.file.value.trim(), mod: Date.now() }); });
  }
});
document.addEventListener('change', e => {
  const c = e.target.closest && e.target.closest('[data-cndocok]'); if (!c) return;
  doc(c.dataset.cndocok, D => { if (c.checked) D.fatti[c.dataset.k] = true; else delete D.fatti[c.dataset.k]; });
});
document.addEventListener('click', e => {
  const q = s => e.target.closest && e.target.closest(s);
  let el;
  if ((el = q('[data-cndocvia]'))) { const k = el.dataset.k; doc(el.dataset.cndocvia, D => { D.mano = D.mano.filter(x => x.k !== k); delete D.fatti[k]; }); return; }
  if ((el = q('[data-cnricvia]'))) { if (!confirm(T('Togliere questa voce? Il file sul computer resta dov\'è.'))) return; const id = el.dataset.cnricvia; PV.cambia(D => { D.via[id] = Date.now(); }); return; }
  if ((el = q('[data-cntitvia]'))) { if (!confirm(T('Togliere questo titolo da tutti i concorsi?'))) return; const id = el.dataset.cntitvia; PV.cambia(D => { D.via[id] = Date.now(); for (const r of D.ricevute) if (r.ref === id) D.via[r.id] = Date.now(); }); }
});
CU.registra('domanda', scheda);
// Profilo: i titoli (solo sul computer)
CU.profilo(() => PV.sulComputer() && PV.dati().titoli.length ? `<h3>${H(T('Titoli'))}</h3><ul class="small">${PV.dati().titoli.map(x => `<li>${H(x.nome)} <span class="mut">(${H(T(TI.CAT[x.cat]))})</span></li>`).join('')}</ul>` : '');
window.CONCORSI_DOMANDA_UI = { scheda };
})();
