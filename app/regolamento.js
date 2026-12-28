/* Scheda «Regolamento» della tesi (PLAN-6, punto 12). Funziona senza IA.
   Carichi il regolamento (incolli il testo, o sul computer indichi il file), l'app propone le regole con la riga da cui
   vengono (web/regole.js), tu confermi, correggi o scarti. Le regole confermate:
   - sostituiscono i consigli generali in «Come si scrive» (web/tesiguida.js);
   - se hanno una data, vanno nel Piano come scadenze (fonte «regola»); una data non confermata non è mai certa.
   Il testo intero resta su questo computer (memoria del browser dell'app); le regole stanno nella tesi.
   window.REGOLE_TESI.confermate(id) → [{ testo, riga }] per le altre pagine (guida, IA, consegna). */
(function () {
const PI = window.PIANO, RG = window.REGOLE, PL = window.PAGINA_LAVORO;
if (!PI || !RG) return;
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
const itD = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '') ? d.split('-').reverse().join('/') : '';
const CHIAVE = id => 'memoria.regolamento.' + id;
const testo = id => { try { return localStorage.getItem(CHIAVE(id)) || ''; } catch (e) { return ''; } };
// come il controllo del file Word: senza l'app sul computer (telefono, esempio) si vedono e si decidono solo le regole
const telefono = () => !(window.NS && window.NS.api) || !!(window.NS_INFO && window.NS_INFO.isExample);
const regole = id => RG.pulisci((PI.lavori.dati(id) || {}).regole);
function salva(id, M) {
  const d = PI.lavori.dati(id); d.regole = RG.pulisci(M);
  PI.lavori.salvaDati(id, d);
  PI.applica(st => { st.eventi = RG.aggiornaPiano(st.eventi, d.regole, id); });
  if (PL) PL.render();
}
function carica(id, t, msg) {
  const tx = String(t || '').slice(0, 400000);
  try { localStorage.setItem(CHIAVE(id), tx); } catch (e) { /* troppo grande per la memoria: si propone lo stesso */ }
  const P = RG.proponi(tx);
  salva(id, RG.unisciProposte(regole(id), P));
  const m = document.querySelector('[data-rgmsg]'); if (m) m.textContent = msg || (P.length ? T('Trovate') + ' ' + P.length + ' ' + T('righe che sembrano regole: decidi tu quali valgono.') : T('Non ho trovato righe che sembrano regole: puoi scriverle tu qui sotto.'));
}
const contesto = (id, riga) => { const R = testo(id).split('\n'); return riga > 0 && R[riga - 1] != null ? R.slice(Math.max(0, riga - 2), riga + 1).join('\n') : ''; };

function scheda(pan, id) {
  const M = Object.entries(regole(id)), da = M.filter(([, r]) => r.stato === 'proposta'), ok = M.filter(([, r]) => RG.valida(r)), via = M.filter(([, r]) => r.stato === 'scartata');
  const caricato = testo(id);
  const voce = ([k, r]) => `<li class="rgv rg-${r.stato}"><span class="chip">${H(T(RG.CAT[r.cat]))}</span> ${H(r.testo)}
    <span class="small mut">· ${r.riga ? H(T('riga')) + ' ' + H(r.riga) : H(T('scritta da te'))}</span>
    ${r.data ? `<span class="small">· ${H(itD(r.data))} ${RG.valida(r) ? `<span class="mut">(${H(T('nel Piano'))})</span>` : `<b>(${H(T('data da confermare: non è certa'))})</b>`}</span>` : ''}
    ${r.stato === 'corretta' && r.originale ? `<div class="small mut">${H(T('Nel regolamento'))}: ${H(r.originale)}</div>` : ''}
    ${r.riga && caricato ? `<details class="small"><summary>${H(T('Vedi la riga'))}</summary><pre class="rgctx">${H(contesto(id, r.riga))}</pre></details>` : ''}
    <div class="row small">${r.stato !== 'confermata' ? `<button type="button" class="btn sm" data-rgok="${H(id)}:${H(k)}">${H(T('Conferma'))}</button>` : ''}
      <button type="button" class="btn sm" data-rgcorr="${H(id)}:${H(k)}">${H(T('Correggi'))}</button>
      ${r.stato !== 'scartata' ? `<button type="button" class="lnk" data-rgvia="${H(id)}:${H(k)}">${H(T('Non vale'))}</button>` : `<button type="button" class="lnk" data-rgok="${H(id)}:${H(k)}">${H(T('Rimettila'))}</button>`}</div>
    <form class="rgcorr" data-rgfcorr="${H(id)}:${H(k)}" hidden><textarea name="t" rows="2" maxlength="600" aria-label="${H(T('La regola giusta'))}">${H(r.testo)}</textarea>
      <div class="row small"><label>${H(T('Data'))} <input type="date" name="d" value="${H(r.data)}"></label><label>${H(T('Tipo'))} <select name="c">${Object.entries(RG.CAT).map(([c, n]) => `<option value="${c}"${c === r.cat ? ' selected' : ''}>${H(T(n))}</option>`).join('')}</select></label><button class="btn pri sm" type="submit">${H(T('Salva la correzione'))}</button></div></form></li>`;
  pan.innerHTML = `<p class="tsregola"><b>${H(T('Vale il regolamento del tuo corso.'))}</b> ${H(T('Caricalo qui: l\'app propone le regole con la riga da cui vengono, tu decidi quali valgono. Le regole confermate prendono il posto dei consigli generali e le loro date vanno nel Piano. Non serve l\'IA.'))}</p>
    ${telefono() ? `<p class="small">${H(T('Il regolamento si carica dall\'app sul computer e il testo intero resta lì. Qui vedi e decidi le regole.'))}</p>` : `<div class="card">
      <form data-rgtesto="${H(id)}"><label class="small">${H(T('Incolla il testo del regolamento'))}<textarea name="t" rows="5" maxlength="400000">${H(caricato.slice(0, 400000))}</textarea></label>
        <div class="row"><button class="btn pri" type="submit">${H(T('Trova le regole'))}</button></div></form>
      <form class="row" data-rgfile="${H(id)}"><input name="p" placeholder="${H(T('Oppure il percorso del file (PDF, Word, testo)'))}" aria-label="${H(T('Oppure il percorso del file (PDF, Word, testo)'))}" style="flex:1;min-width:220px"><button class="btn" type="submit">${H(T('Leggi il file'))}</button></form>
      <p class="small mut">${H(T('Il testo intero resta su questo computer: non va sul telefono e non parte verso nessun servizio.'))}</p></div>`}
    <p class="msg small" data-rgmsg="1" aria-live="polite"></p>
    ${da.length ? `<h3>${H(T('Da decidere'))} (${da.length})</h3><ul class="lvlist">${da.map(voce).join('')}</ul>` : ''}
    <h3>${H(T('Regole che valgono'))} (${ok.length})</h3>
    ${ok.length ? `<ul class="lvlist">${ok.map(voce).join('')}</ul>` : `<p class="small mut">${H(T('Ancora nessuna regola confermata: finché non confermi, valgono i consigli generali e nessuna data è certa.'))}</p>`}
    <form class="card" data-rgnuova="${H(id)}"><h3>${H(T('Aggiungi una regola tu'))}</h3><textarea name="t" rows="2" required maxlength="600" aria-label="${H(T('Aggiungi una regola tu'))}"></textarea>
      <div class="row small"><label>${H(T('Riga del regolamento (se c\'è)'))} <input type="number" name="r" min="0" style="width:90px"></label><label>${H(T('Data'))} <input type="date" name="d"></label><label>${H(T('Tipo'))} <select name="c">${Object.entries(RG.CAT).map(([c, n]) => `<option value="${c}">${H(T(n))}</option>`).join('')}</select></label><button class="btn pri sm" type="submit">${H(T('Aggiungi'))}</button></div></form>
    ${via.length ? `<details><summary class="small">${H(T('Scartate'))} (${via.length})</summary><ul class="lvlist">${via.map(voce).join('')}</ul></details>` : ''}`;
}
if (PL) PL.registra('tesi', 'regolamento', scheda);

document.addEventListener('submit', async e => {
  const f = e.target.closest && e.target.closest('[data-rgtesto],[data-rgfile],[data-rgfcorr],[data-rgnuova]'); if (!f) return;
  e.preventDefault();
  const ds = f.dataset, F = f.elements;
  if (ds.rgtesto) return carica(ds.rgtesto, F.t.value);
  if (ds.rgfile) {
    const m = document.querySelector('[data-rgmsg]');
    try { const r = await window.NS.api('tesi/regolamento', { percorso: F.p.value.trim() }); carica(ds.rgfile, r.testo); }
    catch (x) { if (m) m.textContent = T(x && x.message || 'Non riesco a leggere il file.'); }
    return;
  }
  if (ds.rgfcorr) {
    const [id, k] = ds.rgfcorr.split(':'), M = regole(id), r = M[k]; if (!r) return;
    const t = F.t.value.trim(); if (!t) return;
    M[k] = Object.assign({}, r, { testo: t, data: F.d.value, cat: F.c.value, stato: t === r.testo && F.d.value === r.data && F.c.value === r.cat ? 'confermata' : 'corretta', originale: r.originale || r.testo, mod: Date.now() });
    return salva(id, M);
  }
  if (ds.rgnuova) {
    const id = ds.rgnuova, M = regole(id), t = F.t.value.trim(); if (!t) return;
    M['m' + Date.now().toString(36)] = { cat: F.c.value, testo: t, riga: +F.r.value || 0, data: F.d.value, stato: 'confermata', mod: Date.now() };
    return salva(id, M);
  }
});
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-rgok],[data-rgvia],[data-rgcorr]'); if (!b) return;
  if (b.dataset.rgcorr) { const f = b.closest('li') && b.closest('li').querySelector('[data-rgfcorr]'); if (f) { f.hidden = !f.hidden; if (!f.hidden) f.elements.t.focus(); } return; }
  const [id, k] = (b.dataset.rgok || b.dataset.rgvia).split(':'), M = regole(id); if (!M[k]) return;
  M[k] = Object.assign({}, M[k], { stato: b.dataset.rgok ? 'confermata' : 'scartata', mod: Date.now() });
  salva(id, M);
});
window.REGOLE_TESI = {
  confermate: id => RG.confermate((PI.lavori.dati(id) || {}).regole).map(r => ({ testo: r.testo, riga: r.riga, cat: r.cat, data: r.data, k: r.k })),
  categorie: id => RG.categorie((PI.lavori.dati(id) || {}).regole),
  carica, testo
};
})();
