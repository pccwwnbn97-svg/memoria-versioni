/* «Come si scrive» (PLAN-6, punto 11): la scheda che insegna a scrivere la tesi. Contenuti in web/dati/tesiguida.js
   (esempi inventati e dichiarati), stili della bibliografia in web/tesi.js (fonti in docs/TESI-FONTI.md).
   Vale sempre il regolamento del corso: lo dice in cima e, quando il regolamento è confermato (punto 12), le sue regole
   prendono il posto dei consigli generali. */
(function () {
const LAB = window.LAB, PI = window.PIANO, TS = window.TESI, G = window.TESI_GUIDA, PL = window.PAGINA_LAVORO;
if (!LAB || !PI || !TS || !G || !PL) return;
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
const dati = id => TS.pulisci(PI.lavori.dati(id));
const oggi = () => PI.today();
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
// la guida di un capitolo: per titolo (nella lingua dell'app), prima nel tipo della tesi, poi negli altri tipi
function guidaDi(titolo, tipo) {
  const n = norm(titolo), ordine = [tipo].concat(Object.keys(G.tipi).filter(t => t !== tipo));
  for (const t of ordine) { const C = (G.tipi[t] || {}).capitoli || {}; for (const k of Object.keys(C)) if (norm(k) === n || norm(T(k)) === n) return { k, g: C[k], tipo: t }; }
  return null;
}
// il regolamento vince (punto 12): con regole confermate di quel tipo, al posto dei consigli generali ci sono quelle
const sezione = (R, cat, generali) => { const r = R.filter(x => cat.includes(x.cat)); return r.length
  ? `<p class="small"><span class="chip">${H(T('Dal tuo regolamento'))}</span> ${H(T('Al posto dei consigli generali.'))}</p><ul>${r.map(x => `<li>${H(x.testo)} <span class="small mut">(${x.riga ? H(T('riga')) + ' ' + H(x.riga) : H(T('scritta da te'))})</span></li>`).join('')}</ul>`
  : `<ul>${generali.map(x => `<li>${H(T(x))}</li>`).join('')}</ul>`; };
const bib = (f, s) => TS.bibliografia(f, s).map(p => p.i ? '<i>' + H(p.t) + '</i>' : H(p.t)).join('');
function guida(pan, id) {
  const d = dati(id), tipo = d.tipoTesi, gt = G.tipi[tipo], R = (window.REGOLE_TESI && window.REGOLE_TESI.confermate) ? window.REGOLE_TESI.confermate(id) : [];
  const capCome = (k, g) => `<details class="tsguida"><summary><b>${H(T(k))}</b>: ${H(T('come si fa'))}</summary><ul>${g.come.map(c => `<li>${H(T(c))}</li>`).join('')}</ul>
    <p class="small"><span class="chip">${H(T('Esempio inventato'))} · ${H(T(g.esempio.materia))}</span> ${H(T(g.esempio.testo))}</p></details>`;
  const mie = d.capitoli.map(c => ({ c, x: guidaDi(c.t, tipo) })).filter(o => o.x);
  const F = Object.values(d.fonti);
  pan.innerHTML = `<p class="tsregola"><b>${H(T('Vale il regolamento del tuo corso.'))}</b> ${H(T('Questi sono consigli generali: dove il regolamento dice altro, segui il regolamento.'))}</p>
    ${R.length ? `<div class="card"><h3>${H(T('Regole confermate del tuo corso'))}</h3><ul>${R.map(r => `<li>${H(r.testo)} <span class="small mut">(${H(T('riga'))} ${H(r.riga)})</span></li>`).join('')}</ul></div>` : ''}
    <h3>${H(T('Che tesi è?'))}</h3>
    <div class="tstipi">${Object.entries(G.tipi).map(([k, t]) => `<div class="card${k === tipo ? ' on' : ''}"><b>${H(T(TS.TIPI[k]))}</b><p class="small">${H(T(t.che))}</p><p class="small mut">${H(T(t.adatta))}</p>${t.completa ? '' : `<p class="small"><span class="chip">${H(T('Guida ancora corta'))}</span></p>`}</div>`).join('')}</div>
    ${gt && !gt.completa ? `<p class="small">${H(T('Per questo tipo di tesi la guida è ancora corta: trovi le basi, non tutti i capitoli. Chiedi al relatore come si fa nel tuo corso.'))}</p>` : ''}
    <h3>${H(T('La tua tesi in una riga'))}</h3>
    <p class="small mut">${H(T(G.riga))}</p>
    <form data-tsriga="${H(id)}"><textarea name="t" rows="2" maxlength="400" aria-label="${H(T('La tua tesi in una riga'))}">${H(d.riga.testo)}</textarea><div class="row"><button class="btn pri" type="submit">${H(T('Salva la riga'))}</button></div></form>
    ${d.riga.versioni.length ? `<details><summary class="small">${H(T('Versioni di prima'))} (${d.riga.versioni.length})</summary><ul class="small">${d.riga.versioni.slice().reverse().map(v => `<li>${H(v.data)} · ${H(v.testo)}</li>`).join('')}</ul></details>` : ''}
    <h3>${H(T('Come si fa, capitolo per capitolo'))}</h3>
    <p class="small mut">${H(T('Gli esempi sono inventati, da materie diverse: servono a vedere la forma, non sono dati veri.'))}</p>
    ${mie.length ? mie.map(o => capCome(o.c.t, o.x.g)).join('') : `<p class="small mut">${H(T('Scegli il tipo di tesi in Panoramica: qui compaiono i consigli per i tuoi capitoli.'))}</p>`}
    ${gt ? `<details><summary class="small">${H(T('Tutti i capitoli di questo tipo di tesi'))}</summary>${Object.entries(gt.capitoli).map(([k, g]) => capCome(k, g)).join('')}</details>` : ''}
    <h3>${H(T('Stile'))}</h3>${sezione(R, ['formato', 'lunghezza', 'lingua'], G.stile)}
    <h3>${H(T('Citazioni'))}</h3>${sezione(R, ['citazioni'], G.citazioni)}
    <h3>${H(T('Bibliografia'))}</h3>
    <form class="row small" data-tsstile="${H(id)}"><label>${H(T('Stile'))} <select name="s">${Object.entries(TS.STILI).map(([k, n]) => `<option value="${k}"${k === d.stile ? ' selected' : ''}>${H(n)}</option>`).join('')}</select></label><button class="btn" type="submit">${H(T('Usa questo stile'))}</button></form>
    <p class="small mut">${H(T('Dove manca un dato compare [manca]: completalo nelle Fonti.'))}</p>
    ${F.length ? `<ol class="tsbib">${F.sort((a, b) => String(a.autori).localeCompare(String(b.autori))).map(f => `<li>${bib(f, d.stile)}</li>`).join('')}</ol>` : `<p class="small mut">${H(T('Ancora nessuna fonte: aggiungile nella scheda Fonti.'))}</p>`}`;
}
PL.registra('tesi', 'guida', guida);
document.addEventListener('submit', e => {
  const f = e.target.closest && e.target.closest('[data-tsriga],[data-tsstile]'); if (!f) return;
  e.preventDefault();
  const id = f.dataset.tsriga || f.dataset.tsstile, d = dati(id);
  if (f.dataset.tsriga) TS.nuovaRiga(d, f.elements.t.value, oggi()); else d.stile = f.elements.s.value;
  PI.lavori.salvaDati(id, TS.pulisci(d)); PL.render();
});
window.TESIGUIDA = { guidaDi };
})();
