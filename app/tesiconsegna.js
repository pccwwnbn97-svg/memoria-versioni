/* Schede «Relatore» e «Consegna e discussione» della tesi (PLAN-6, punto 15). Funzionano senza IA.
   - Relatore: gli incontri (lo stesso componente dei progetti, web/incontri.js), guide brevi e un messaggio
     preparato da copiare. L'app prepara i testi ma non manda niente.
   - Consegna: lista da spuntare fatta con le regole confermate del regolamento (web/regolamento.js) più le tue voci;
     conto alla rovescia solo per le date che hai scritto tu o che vengono da regole confermate.
   - Discussione: come si struttura, le domande probabili (web/difesa.js: le tue o, senza, quelle generali per tipo
     di tesi) e la prova a tempo. Dati: dati.consegna = { date: { consegna, discussione }, spunte: { k: true },
     voci: { k: testo }, minuti }. */
(function () {
const PI = window.PIANO, PL = window.PAGINA_LAVORO;
if (!PI || !PL) return;
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
const itD = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '') ? d.split('-').reverse().join('/') : '';
const D = /^\d{4}-\d{2}-\d{2}$/;
const giorni = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5);
function cons(id) {
  const c = (PI.lavori.dati(id) || {}).consegna || {}, dt = c.date || {};
  const voci = {}; for (const [k, v] of Object.entries(c.voci || {}).slice(0, 100)) if (/^[a-z0-9-]{1,40}$/i.test(k) && String(v || '').trim()) voci[k] = String(v).trim().slice(0, 300);
  const spunte = {}; for (const [k, v] of Object.entries(c.spunte || {})) if (v && /^[a-z0-9-]{1,40}$/i.test(k)) spunte[k] = true;
  return { date: { consegna: D.test(dt.consegna || '') ? dt.consegna : '', discussione: D.test(dt.discussione || '') ? dt.discussione : '' }, spunte, voci, minuti: Math.max(3, Math.min(60, +c.minuti || 10)) };
}
const salva = (id, f) => { const d = PI.lavori.dati(id), c = cons(id); f(c); d.consegna = c; PI.lavori.salvaDati(id, d); PL.render(); };
const regole = id => (window.REGOLE_TESI ? window.REGOLE_TESI.confermate(id) : []);

/* ---------- Relatore ---------- */
const GUIDE = [
  ['Prima di scrivere', ['Una mail sola per argomento, con un oggetto chiaro («Tesi – capitolo 2 da rivedere»).', 'Scrivi che cosa ti serve e per quando, in una o due righe.', 'Se mandi un capitolo, scrivi su che cosa vuoi un parere: non «guardi tutto».']],
  ['Prima di un incontro', ['Porta le domande scritte, in ordine di importanza.', 'Porta quello che hai fatto dall\'ultima volta, anche se è poco.', 'Alla fine riassumi a voce che cosa avete deciso e per quando.']],
  ['Dopo', ['Scrivi subito qui che cosa avete deciso e che cosa fare entro quando: va nel Piano.', 'Se una cosa non è chiara, chiedi conferma per scritto il giorno stesso.']]
];
function messaggio(id) {
  const I = Object.values((PI.lavori.dati(id) || {}).incontri || {}).filter(x => x && x.d).sort((a, b) => b.d.localeCompare(a.d))[0];
  const titolo = (PI.lavori.di(id) || {}).n || T('la mia tesi');
  const ch = I && I.chiedere ? I.chiedere.split('\n').map(x => x.trim()).filter(Boolean) : [];
  return [T('Gentile professore/professoressa,'), '', T('le scrivo per la tesi') + ' «' + titolo + '».',
    ...(ch.length ? [T('Vorrei chiederle:'), ...ch.map(x => '- ' + x)] : [T('Vorrei chiederle: [scrivi qui le domande]')]),
    '', T('Se le va bene, potremmo sentirci [proponi un giorno].'), '', T('Grazie,'), T('[il tuo nome]')].join('\n');
}
function relatore(pan, id) {
  pan.innerHTML = `${window.INCONTRI ? window.INCONTRI.html(id, 'relatore') : ''}
    <h3>${H(T('Guide brevi'))}</h3>${GUIDE.map(([t, L]) => `<details class="tsguida"><summary><b>${H(T(t))}</b></summary><ul>${L.map(x => `<li>${H(T(x))}</li>`).join('')}</ul></details>`).join('')}
    <h3>${H(T('Un messaggio pronto'))}</h3>
    <p class="small mut">${H(T('Preparato con le domande dell\'ultimo incontro. L\'app non manda niente: lo copi e lo mandi tu, come preferisci.'))}</p>
    <textarea class="tcmsg" rows="9" aria-label="${H(T('Un messaggio pronto'))}">${H(messaggio(id))}</textarea>
    <div class="row"><button class="btn" type="button" data-tgcopia="1">${H(T('Copia il testo'))}</button><span class="small mut" data-tgcopiato="1" aria-live="polite"></span></div>`;
}

/* ---------- Consegna e discussione ---------- */
const STRUTTURA = ['Il problema: perché vale la pena di studiarlo (1 minuto).', 'La domanda della tesi, in una frase.', 'Come hai lavorato: metodo o fonti, solo l\'essenziale.', 'Che cosa hai trovato: due o tre risultati, non tutti.', 'Che cosa vuol dire, e i limiti.', 'Una frase di chiusura che ripete la risposta alla domanda.'];
function conto(oggi, d) { const n = giorni(oggi, d); return n > 1 ? T('mancano') + ' ' + n + ' ' + T('giorni') : n === 1 ? T('domani') : n === 0 ? T('oggi') : T('passata'); }
function consegna(pan, id) {
  const c = cons(id), oggi = PI.today(), R = regole(id);
  const checkR = R.map(r => ({ k: 'r' + r.k, t: r.testo, riga: r.riga, data: r.data }));
  const tutte = checkR.concat(Object.entries(c.voci).map(([k, t]) => ({ k, t, mia: true })));
  const fatte = tutte.filter(x => c.spunte[x.k]).length;
  // date con conto alla rovescia: solo le tue e quelle delle regole confermate
  const date = [['consegna', T('Consegna'), c.date.consegna], ['discussione', T('Discussione'), c.date.discussione]].filter(x => x[2]).map(x => ({ t: x[1], d: x[2], da: T('scritta da te') }))
    .concat(R.filter(r => r.data).map(r => ({ t: r.testo, d: r.data, da: T('regola confermata') + (r.riga ? ', ' + T('riga') + ' ' + r.riga : '') })))
    .sort((a, b) => a.d.localeCompare(b.d));
  pan.innerHTML = `<p class="tsregola"><b>${H(T('Vale il regolamento del tuo corso.'))}</b> ${H(T('La lista si fa con le regole che hai confermato nella scheda Regolamento: le date non confermate qui non compaiono.'))}</p>
    <h3>${H(T('Le date'))}</h3>
    <form class="row small" data-tgdate="${H(id)}"><label>${H(T('Consegna'))} <input type="date" name="consegna" value="${H(c.date.consegna)}"></label><label>${H(T('Discussione'))} <input type="date" name="discussione" value="${H(c.date.discussione)}"></label><button class="btn sm" type="submit">${H(T('Salva le date'))}</button></form>
    ${date.length ? `<ul class="lvlist tcdate">${date.map(x => `<li><b>${H(itD(x.d))}</b> · ${H(x.t)} · <span class="chip">${H(conto(oggi, x.d))}</span> <span class="small mut">(${H(x.da)})</span></li>`).join('')}</ul>` : `<p class="small mut">${H(T('Nessuna data certa: scrivi le tue o conferma quelle del regolamento.'))}</p>`}
    <h3>${H(T('Lista per la consegna'))} <span class="small mut">${fatte}/${tutte.length}</span></h3>
    ${R.length ? '' : `<p class="small mut">${H(T('Ancora nessuna regola confermata: carica e conferma il regolamento, oppure aggiungi le tue voci.'))} <a href="${H(window.LAVORI.href(id, 'regolamento'))}">${H(T('Regolamento'))}</a></p>`}
    ${tutte.length ? `<ul class="lvlist tccheck">${tutte.map(x => `<li><label><input type="checkbox" data-tgspunta="${H(id)}:${H(x.k)}"${c.spunte[x.k] ? ' checked' : ''}> ${H(x.t)}</label> <span class="small mut">${x.mia ? H(T('voce tua')) : x.riga ? '(' + H(T('riga')) + ' ' + H(x.riga) + ')' : '(' + H(T('scritta da te')) + ')'}</span>${x.mia ? ` <button type="button" class="lnk small" data-tgvia="${H(id)}:${H(x.k)}">${H(T('Elimina'))}</button>` : ''}</li>`).join('')}</ul>` : ''}
    <form class="row" data-tgvoce="${H(id)}"><input name="t" required maxlength="300" placeholder="${H(T('Aggiungi una voce (es. firma del relatore)'))}" aria-label="${H(T('Aggiungi una voce (es. firma del relatore)'))}" style="flex:1;min-width:200px"><button class="btn" type="submit">${H(T('Aggiungi'))}</button></form>
    <h3>${H(T('La discussione'))}</h3>
    <p class="small mut">${H(T('Una traccia che va bene per quasi tutte le tesi; il tempo e le regole li decide il tuo corso.'))}</p>
    <ol class="small">${STRUTTURA.map(x => `<li>${H(T(x))}</li>`).join('')}</ol>
    ${window.DIFESA ? window.DIFESA.html(id) : ''}
    ${window.DIFESA ? `<details class="small"><summary>${H(T('Domande probabili'))}</summary><ul>${window.DIFESA.domande(id).map(x => `<li>${H(x.q)}</li>`).join('')}</ul></details>` : ''}
    <div class="card"><h3>${H(T('Prova a tempo'))}</h3><p class="small mut">${H(T('Ripeti la presentazione a voce con il tempo che ti danno. Senza IA: conta solo il tempo.'))}</p>
      <form class="row" data-tgprova="${H(id)}"><label class="small">${H(T('Minuti'))} <input type="number" name="m" min="3" max="60" value="${c.minuti}" style="width:70px"></label><button class="btn pri" type="submit">${H(T('Avvia'))}</button><b class="tctempo" aria-live="polite"></b></form></div>`;
}
PL.registra('tesi', 'relatore', relatore);
PL.registra('tesi', 'consegna', consegna);

let timer = 0;
document.addEventListener('submit', e => {
  const f = e.target.closest && e.target.closest('[data-tgdate],[data-tgvoce],[data-tgprova]'); if (!f) return;
  e.preventDefault();
  const ds = f.dataset, F = f.elements;
  if (ds.tgdate) return salva(ds.tgdate, c => { c.date = { consegna: F.consegna.value, discussione: F.discussione.value }; });
  if (ds.tgvoce) return salva(ds.tgvoce, c => { c.voci['v' + Date.now().toString(36)] = F.t.value.trim(); });
  if (ds.tgprova) {
    const out = f.querySelector('.tctempo'), m = Math.max(3, Math.min(60, +F.m.value || 10));
    if (timer) { clearInterval(timer); timer = 0; out.textContent = ''; f.querySelector('button').textContent = T('Avvia'); return; }
    const d = PI.lavori.dati(ds.tgprova); d.consegna = Object.assign(cons(ds.tgprova), { minuti: m }); PI.lavori.salvaDati(ds.tgprova, d);
    const fine = Date.now() + m * 6e4, pad = n => String(n).padStart(2, '0');
    const giro = () => { const s = Math.max(0, Math.round((fine - Date.now()) / 1000)); if (!out.isConnected) { clearInterval(timer); timer = 0; return; } out.textContent = Math.floor(s / 60) + ':' + pad(s % 60) + (s ? '' : ' · ' + T('Tempo finito')); if (!s) { clearInterval(timer); timer = 0; f.querySelector('button').textContent = T('Avvia'); } };
    f.querySelector('button').textContent = T('Ferma'); giro(); timer = setInterval(giro, 1000);
  }
});
document.addEventListener('change', e => {
  const c = e.target.closest && e.target.closest('[data-tgspunta]'); if (!c) return;
  const [id, k] = c.dataset.tgspunta.split(':'); salva(id, x => { if (c.checked) x.spunte[k] = true; else delete x.spunte[k]; });
});
document.addEventListener('click', e => {
  const t = e.target;
  if (t.closest && t.closest('[data-tgcopia]')) {
    const a = document.querySelector('.tcmsg'), m = document.querySelector('[data-tgcopiato]'); if (!a) return;
    const ok = () => { if (m) m.textContent = T('Copiato: ora incollalo nella tua mail.'); };
    try { navigator.clipboard.writeText(a.value).then(ok, () => { a.select(); if (m) m.textContent = T('Seleziona il testo e copialo.'); }); } catch (x) { a.select(); if (m) m.textContent = T('Seleziona il testo e copialo.'); }
    return;
  }
  const b = t.closest && t.closest('[data-tgvia]'); if (!b) return;
  const [id, k] = b.dataset.tgvia.split(':'); salva(id, x => { delete x.voci[k]; delete x.spunte[k]; });
});
window.TESICONSEGNA = { messaggio, cons, conto, STRUTTURA, GUIDE };
})();
