/* «IA e registro» (PLAN-6, punto 14): quanto aiuta l'IA nella tesi, e il registro di ogni aiuto.
   - Livelli per la tesi e, se vuoi, per un capitolo: Spenta, Mi aiuta (scalette e spiegazioni, di partenza), Scrive bozze.
   - La prima volta che scegli «Scrive bozze» l'app ricorda il regolamento (con la regola confermata, se c'è: punto 12).
   - Prima del clic dice cosa parte e verso quale servizio; avvisa per dati non pubblicati o di pazienti.
   - Le bozze usano solo le tue note e le tue Fonti: le citazioni che non sono nelle Fonti si tolgono nel codice
     (TESI.verificaCitazioni) e al loro posto resta [da completare].
   - Il registro (data, capitolo, tipo, servizio) sta nel piano di questo computer; si scarica in un file. Togliere una
     voce chiede conferma: la dichiarazione sull'uso dell'IA deve restare vera. Sul telefono il registro non si usa. */
(function () {
const PI = window.PIANO, TS = window.TESI, PL = window.PAGINA_LAVORO;
if (!PI || !TS || !PL) return;
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
const dati = id => TS.pulisci(PI.lavori.dati(id));
const salva = (id, f) => { const d = dati(id); f(d); PI.lavori.salvaDati(id, TS.pulisci(d)); };
const INFO = () => window.NS_INFO || (window.NS && window.NS.info) || {};
const conIA = () => { const i = INFO(); return !!(window.NS && window.NS.api) && i.provider && i.provider !== 'nessuna'; };
const servizio = () => { const i = INFO(); return i.label || i.provider || T('il servizio di IA collegato'); };
const sulComputer = () => !!(window.NS && window.NS.api) && !(window.NS_INFO && window.NS_INFO.isExample);
const ora = () => { const d = new Date(); return PI.today() + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
const RISULTATI = {}; // l'ultima risposta per capitolo, solo in questa finestra
// le regole confermate del corso che parlano di IA (punto 12), se ci sono
const regoleIA = id => ((window.REGOLE_TESI && window.REGOLE_TESI.confermate) ? window.REGOLE_TESI.confermate(id) : []).filter(r => /\b(IA|AI|intelligenza artificiale|artificial intelligence|chatgpt|strumenti generativi)\b/i.test(r.testo));
const livSel = (name, val, vuoto) => `<select name="${name}">${vuoto ? `<option value="">${H(T('Come la tesi'))}</option>` : ''}${TS.LIVELLI_IA.map(([k, n]) => `<option value="${k}"${k === val ? ' selected' : ''}>${H(T(n))}</option>`).join('')}</select>`;

function ia(pan, id) {
  const d = dati(id);
  if (!sulComputer()) { pan.innerHTML = `<p class="mut">${H(T('L\'IA della tesi e il suo registro si usano dall\'app sul computer: qui sul telefono restano fuori.'))}</p>`; return; }
  const V = PI.registroIA.voci(id), R = regoleIA(id);
  let h = `<form class="row" data-tilivt="${H(id)}"><label>${H(T('IA in questa tesi'))} ${livSel('l', d.ia)}</label><button class="btn" type="submit">${H(T('Salva'))}</button></form>
    <p class="small mut">${H(T('Spenta: nessun aiuto. Mi aiuta: scalette e spiegazioni, il testo lo scrivi tu. Scrive bozze: l\'IA propone un testo da riscrivere, solo con le tue note e le tue Fonti.'))}</p>`;
  if (R.length) h += `<p class="small tsregola"><b>${H(T('Regola confermata del tuo corso'))}</b>: ${R.map(r => H(r.testo) + ` <span class="mut">(${H(T('riga'))} ${H(r.riga)})</span>`).join('; ')}</p>`;
  if (!conIA()) h += `<p class="small w">${H(T('Nessuna IA collegata: la tesi funziona lo stesso (capitoli, fonti, bibliografia, controllo del file). La colleghi da Impostazioni › IA.'))}</p>`;
  else {
    h += `<div class="card small tiamanda"><p><b>${H(T('Cosa parte al clic'))}</b>: ${H(T('il titolo del capitolo, le note che scrivi qui sotto e l\'elenco delle tue Fonti (autori, anni, titoli), verso'))} <b>${H(servizio())}</b>. ${H(T('Il file Word non parte.'))}</p>
      <p class="w">${H(T('Non scrivere nelle note dati non ancora pubblicati che non puoi condividere, né dati di pazienti o di persone riconoscibili.'))}</p></div>`;
    h += d.capitoli.length ? `<ol class="lvlist tiacap">${d.capitoli.map(c => {
      const liv = TS.livelloIA(d, c.k), r = RISULTATI[id + ':' + c.k];
      return `<li><b>${H(c.t)}</b> <span class="small mut">${H(T(TS.LIVELLI_IA.find(l => l[0] === liv)[1]))}</span>
        <details${r ? ' open' : ''}><summary class="small">${H(T('Aiuto per questo capitolo'))}</summary>
        <form class="row small" data-tilivc="${H(id)}:${H(c.k)}"><label>${H(T('IA in questo capitolo'))} ${livSel('l', c.ia || '', true)}</label><button class="btn sm" type="submit">${H(T('Salva'))}</button></form>
        ${liv === 'spenta' ? `<p class="small mut">${H(T('IA spenta per questo capitolo.'))}</p>` : `
        <form data-tiachiedi="${H(id)}:${H(c.k)}"><label class="small">${H(T('Le tue note per questo capitolo'))}<textarea name="note" rows="4" maxlength="8000">${H(c.nota || '')}</textarea></label>
          <div class="row"><button class="btn" type="submit" name="tipo" value="scaletta">${H(T('Proponi una scaletta'))}</button>${liv === 'bozze' ? `<button class="btn" type="submit" name="tipo" value="bozza">${H(T('Scrivi una bozza'))}</button>` : ''}</div></form>
        <p class="msg small" data-tiamsg="${H(id)}:${H(c.k)}" aria-live="polite"></p>
        ${r ? `<label class="small">${H(T(TS.TIPI_IA[r.tipo]))} · ${H(T('da riscrivere con parole tue'))}<textarea readonly rows="10" class="tiaris">${H(r.testo)}</textarea></label>
          ${r.bloccate.length ? `<p class="small w">${H(r.bloccate.length)} ${H(T('citazioni non presenti nelle tue Fonti tolte: al loro posto c\'è [da completare].'))} <span class="mut">${H(r.bloccate.join(' · '))}</span></p>` : ''}` : ''}`}
        </details></li>`;
    }).join('')}</ol>` : `<p class="small mut">${H(T('Aggiungi prima i capitoli.'))}</p>`;
  }
  h += `<h3>${H(T('Registro dell\'uso dell\'IA'))}</h3>
    <p class="small mut">${H(T('Ogni aiuto chiesto all\'IA per questa tesi: ti serve per la dichiarazione che molti corsi chiedono. Resta su questo computer; lo scarichi in un file.'))}</p>`;
  h += V.length ? `<table class="tiareg small"><thead><tr><th>${H(T('Data'))}</th><th>${H(T('Capitolo'))}</th><th>${H(T('Tipo'))}</th><th>${H(T('Servizio'))}</th><th></th></tr></thead><tbody>${V.map(v => `<tr><td>${H(v.data)}</td><td>${H(v.capitolo)}</td><td>${H(T(TS.TIPI_IA[v.tipo]))}</td><td>${H(v.servizio)}</td><td><button type="button" class="lnk" data-tiatogli="${H(id)}:${H(v.k)}">${H(T('Togli'))}</button></td></tr>`).join('')}</tbody></table>
    <p><button type="button" class="btn sm" data-tiascarica="${H(id)}">${H(T('Scarica il registro'))}</button></p>` : `<p class="small mut">${H(T('Ancora nessun uso dell\'IA in questa tesi.'))}</p>`;
  pan.innerHTML = h;
}
PL.registra('tesi', 'ia', ia);

// la prima volta che si sceglie «Scrive bozze»: il regolamento prima di tutto
function okBozze(id) {
  const d = dati(id); if (d.iaAvviso) return true;
  const R = regoleIA(id);
  const msg = T('Prima di far scrivere bozze all\'IA, controlla che cosa dice il regolamento del tuo corso sull\'uso dell\'IA nella tesi. Molti corsi chiedono di dichiararlo, e alcuni non lo permettono.')
    + (R.length ? '\n\n' + T('Regola confermata del tuo corso') + ': ' + R.map(r => r.testo + ' (' + T('riga') + ' ' + r.riga + ')').join('; ') : '')
    + '\n\n' + T('Vuoi attivare «Scrive bozze»?');
  if (!window.confirm(msg)) return false;
  salva(id, x => { x.iaAvviso = PI.today(); });
  return true;
}
document.addEventListener('submit', async e => {
  const f = e.target.closest && e.target.closest('[data-tilivt],[data-tilivc],[data-tiachiedi]'); if (!f) return;
  e.preventDefault();
  const ds = f.dataset, l = f.elements.l ? f.elements.l.value : '';
  if (ds.tilivt) { if (l === 'bozze' && !okBozze(ds.tilivt)) { PL.render(); return; } salva(ds.tilivt, d => { d.ia = l; }); PL.render(); return; }
  if (ds.tilivc) { const [id, k] = ds.tilivc.split(':'); if (l === 'bozze' && !okBozze(id)) { PL.render(); return; } salva(id, d => { const c = d.capitoli.find(x => x.k === k); if (c) { if (l) c.ia = l; else delete c.ia; } }); PL.render(); return; }
  const [id, k] = ds.tiachiedi.split(':'), tipo = (e.submitter && e.submitter.value) || 'scaletta', note = f.elements.note.value;
  const d0 = dati(id), liv = TS.livelloIA(d0, k), m = document.querySelector(`[data-tiamsg="${id}:${k}"]`);
  // il livello si controlla anche qui: un capitolo spento o «Mi aiuta» non scrive bozze
  if (liv === 'spenta' || (tipo === 'bozza' && liv !== 'bozze')) { if (m) m.textContent = T('Per questo capitolo l\'IA non scrive bozze.'); return; }
  salva(id, d => { const c = d.capitoli.find(x => x.k === k); if (c) c.nota = note; });
  const sample = window.claude && window.claude.use ? await window.claude.use('sample') : null;
  if (!sample) { if (m) m.textContent = T('Nessuna IA collegata: la scaletta la puoi fare con i Foglietti (scheda Foglietti). Le strade gratuite per collegare un\'IA sono in Impostazioni › IA.'); return; }
  const Q = TS.richiestaIA(dati(id), k, tipo, note);
  if (m) m.textContent = T('Chiedo a') + ' ' + servizio() + '…';
  try {
    const r = await sample([{ role: 'user', content: Q.user }], { system: Q.system });
    const v = TS.verificaCitazioni(r.text || '', dati(id).fonti);
    RISULTATI[id + ':' + k] = { tipo, testo: v.testo, bloccate: v.bloccate };
    const c = dati(id).capitoli.find(x => x.k === k);
    PI.registroIA.aggiungi(id, { data: ora(), capitolo: c ? c.t : '', tipo, servizio: servizio() });
    PL.render();
  } catch (er) { if (m) m.textContent = T('L\'IA non ha risposto') + ': ' + ((er && er.message) || ''); }
});
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-tiatogli],[data-tiascarica]'); if (!b) return;
  if (b.dataset.tiatogli) {
    const [id, k] = b.dataset.tiatogli.split(':');
    if (!window.confirm(T('Il registro serve per la dichiarazione sull\'uso dell\'IA. Se togli questa voce, la dichiarazione deve restare vera. Toglierla?'))) return;
    PI.registroIA.togli(id, k); PL.render(); return;
  }
  const id = b.dataset.tiascarica, V = PI.registroIA.voci(id), lav = PI.lavori.di(id) || {};
  const csv = [[T('Data'), T('Capitolo'), T('Tipo'), T('Servizio')]].concat(V.map(v => [v.data, v.capitolo, T(TS.TIPI_IA[v.tipo]), v.servizio])).map(r => r.map(x => '"' + String(x).replace(/"/g, '""') + '"').join(',')).join('\n');
  const a = document.createElement('a'); a.download = 'registro-ia-' + String(lav.t || 'tesi').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) + '.csv';
  a.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent('\ufeff' + csv); document.body.appendChild(a); a.click(); a.remove();
  window.TESIIA.ultimoCsv = csv;
});
window.TESIIA = { ia, risultati: RISULTATI, ultimoCsv: '' };
})();
