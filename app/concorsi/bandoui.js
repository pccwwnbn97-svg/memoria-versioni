/* Scheda «Bando» del concorso (PLAN-10, punto 2). Funziona senza IA; la logica è in web/concorsi/bando.js.
   - Carichi il bando: incolli il testo, oppure sul computer indichi il file (PDF anche scansionato, Word, testo, immagine:
     rotta concorsi/leggi). Oppure compili tutto a mano.
   - Ogni dato proposto mostra pagina e riga, con un clic per vederle nel testo; Conferma, Correggi, Non c'è.
     Finché non è confermato si legge «Da controllare» e non entra nel Piano.
   - Requisiti: una lista da spuntare. L'app non dice mai se puoi partecipare.
   - Rettifica: carichi il documento nuovo e vedi che cosa cambia, prima e dopo; i dati cambiati tornano «Da controllare».
   - Il testo intero del bando (e delle rettifiche) resta su questo computer (memoria del browser dell'app):
     sul telefono arrivano solo i dati e le tue decisioni.
   - Con l'IA (solo se lo chiedi): prima l'app dice che cosa parte e verso quale servizio; le proposte valgono solo
     se il valore si ritrova nella riga citata. */
(() => {
const PI = window.PIANO, BA = window.CONC_BANDO, CU = window.CONCORSI_UI, C = window.CONCORSO, L = window.LAB;
if (!PI || !BA || !CU || !C) return;
const { H, T, itD } = CU;
const $ = i => document.getElementById(i);
const CHIAVE = (id, n) => 'memoria.bando.' + id + (n ? '.r' + n : '');
const leggiTesto = (id, n) => { try { return localStorage.getItem(CHIAVE(id, n)) || ''; } catch (e) { return ''; } };
const scriviTesto = (id, t, n) => { try { localStorage.setItem(CHIAVE(id, n), t); return true; } catch (e) { return false; } };
const sulComputer = () => !!(window.NS && window.NS.api) && !window.PRIVATO_SOLO_APP && !(window.NS_INFO && window.NS_INFO.isExample);
const INFO = () => window.NS_INFO || (window.NS && window.NS.info) || {};
const conIA = () => sulComputer() && INFO().provider && INFO().provider !== 'nessuna' && L && L.askJson;
const servizio = () => INFO().label || INFO().provider || T('il servizio di IA collegato');
const bando = id => BA.pulisci(CU.dati(id).bando);
const vista = {};   // per concorso: la riga aperta nel testo, il dato in correzione, l'ultimo confronto

// salva il bando e mette nel Piano solo le date confermate
function salva(id, b) {
  const v = PI.lavori.di ? PI.lavori.di(id) : null;
  CU.cambia(id, d => { d.bando = BA.pulisci(b); });
  PI.applica(st => { st.eventi = BA.aggiornaPiano(st.eventi, b, id, (v && v.n) || '', PI.today()); });
  window.dispatchEvent(new CustomEvent('concorsi-bando', { detail: { id } }));
}

/* ---------- come si mostra un valore ---------- */
const TIPOC = { scadenza: 'dataora', data_preselettiva: 'dataora', data_scritta: 'dataora', data_pratica: 'dataora', data_orale: 'dataora', data_test: 'dataora', norme: 'data',
  posti: 'intero', domande: 'intero', alternative: 'intero', durata: 'intero', giusta: 'numero', sbagliata: 'numero', bianca: 'numero', soglia: 'soglia',
  programma: 'lista', criteri: 'lista', requisiti: 'lista', titoli: 'lista', allegati: 'lista', prove: 'prove', ente: 'testo', dove: 'testo' };
const num = n => String(n).replace('.', ',');
function mostra(k, v) {
  if (v == null) return '';
  const t = TIPOC[k];
  if (t === 'dataora') return itD(v.d) + (v.ora ? ' ' + T('ore') + ' ' + v.ora : '');
  if (t === 'data') return itD(v);
  if (t === 'soglia') return v.su ? num(v.punti) + '/' + v.su : num(v.punti) + ' ' + T('punti');
  if (t === 'numero') return (v > 0 ? '+' : '') + num(v) + ' ' + T(Math.abs(v) === 1 ? 'punto' : 'punti');
  if (k === 'durata') return v + ' ' + T('minuti');
  if (t === 'prove') return (Array.isArray(v) ? v : []).map(p => T(C.PROVE[p] || p)).join(' · ');
  if (t === 'lista') return (Array.isArray(v) ? v : [v]).join(' · ');
  return String(v);
}
const chip = c => `<span class="chip cnst-${H(c.stato)}">${H(T(BA.STATI[c.stato] || c.stato))}</span>`;

/* ---------- la scheda ---------- */
function scheda(pan, id) {
  const b = bando(id), x = vista[id] = vista[id] || {}, testo = leggiTesto(id), tel = !sulComputer();
  const vale = `<p class="cnuff" role="note"><b>${H(T('Vale il bando ufficiale e le sue rettifiche.'))}</b> ${H(T('L\'app propone, tu confermi: un dato non confermato si legge «Da controllare» e non entra nel Piano.'))}</p>`;
  if (!Object.keys(b.campi).length) { pan.innerHTML = vale + caricaHtml(id, tel); return; }
  const dd = BA.daDecidere(b).length;
  let h = vale + `<p class="small">${b.nome ? H(b.nome) + ' · ' : ''}${b.caricato ? H(T('caricato il')) + ' ' + H(itD(b.caricato)) + ' · ' : ''}<b>${dd}</b> ${H(T(dd === 1 ? 'dato da controllare' : 'dati da controllare'))}</p>`;
  if (b.come === 'ocr') h += `<p class="small warn" role="note">${H(T('Letto da una scansione: il riconoscimento dei caratteri sbaglia lettere e numeri. Ricontrolla ogni dato sul documento con più attenzione.'))}</p>`;
  if (tel) h += `<p class="small mut">${H(T('Il testo del bando resta sul computer: qui vedi i dati e le tue decisioni.'))}</p>`;
  h += `<ul class="cncampi">${BA.CAMPI.map(([k, n]) => campoHtml(id, k, n, b.campi[k] || { v: null, stato: 'nontrovato' }, x, !!testo)).join('')}</ul>`;
  // requisiti da spuntare
  h += `<h3 class="exh">${H(T('Requisiti'))}</h3><p class="small mut">${H(T('Spunta quelli che hai. L\'app non dice mai se puoi partecipare: lo stabilisce l\'ente, secondo il bando.'))}</p>`;
  h += b.requisiti.length ? `<ul class="cnreq">${b.requisiti.map((r, i) => `<li><label><input type="checkbox" data-cnreq="${H(id)}" data-i="${i}"${r.fatto ? ' checked' : ''}> ${H(r.t)}</label>${r.riga ? ` <span class="small mut">${H(T('pag.'))} ${r.pag}, ${H(T('riga'))} ${r.riga}</span>` : ''}</li>`).join('')}</ul>`
    : `<p class="small mut">${H(T('Nessun requisito trovato: scrivili in «Requisiti» con Correggi.'))}</p>`;
  // il testo, con la riga aperta
  if (testo) h += testoHtml(id, testo, x.apri);
  // rettifiche
  h += `<h3 class="exh">${H(T('Rettifiche'))}</h3>`;
  if (b.rettifiche.length) h += `<ul class="small">${b.rettifiche.map(r => `<li><b>${H(r.nome)}</b>${r.d ? ' · ' + H(itD(r.d)) : ''}: ${r.cambi.length ? r.cambi.map(c => `${H(T(BA.NOMI[c.k] || c.k))} ${H(mostra(c.k, c.prima) || '—')} → ${H(mostra(c.k, c.dopo) || '—')}`).join('; ') : H(T('nessun dato cambiato'))}</li>`).join('')}</ul>`;
  if (x.confronto) h += `<details open><summary>${H(T('Che cosa cambia nel testo'))}</summary><div class="cndiff small">${x.confronto.tolte.slice(0, 60).map(t => `<p class="cnprima"><span class="vh">${H(T('Prima:'))}</span>− ${H(t)}</p>`).join('')}${x.confronto.aggiunte.slice(0, 60).map(t => `<p class="cndopo"><span class="vh">${H(T('Dopo:'))}</span>+ ${H(t)}</p>`).join('')}</div></details>`;
  if (!tel) h += `<form class="cnrett" data-cnrett="${H(id)}"><label class="small">${H(T('Testo della rettifica'))}<textarea name="t" rows="3" placeholder="${H(T('Incolla qui la rettifica o l\'avviso di modifica'))}"></textarea></label>
      <label class="small">${H(T('oppure il percorso del file'))} <input name="p" placeholder="/Users/…/rettifica.pdf"></label>
      <div class="row"><button class="btn" type="submit">${H(T('Carica la rettifica'))}</button></div><p class="small mut" role="status" data-cnmsg></p></form>`;
  if (conIA()) h += `<div class="row"><button type="button" class="btn" data-cnia="${H(id)}">${H(T('Proponi con l\'IA i dati non trovati'))}</button></div><p class="small mut" role="status" data-cniamsg></p>`;
  h += `<details class="small"><summary>${H(T('Ricomincia da un altro bando'))}</summary>${caricaHtml(id, tel)}</details>`;
  pan.innerHTML = h;
}
function caricaHtml(id, tel) {
  return `<form class="cncarica" data-cncarica="${H(id)}">
    ${tel ? '' : `<label class="small">${H(T('Percorso del file del bando (PDF, anche scansionato, Word, testo)'))} <input name="p" placeholder="/Users/…/bando.pdf"></label>`}
    <label class="small">${H(T('oppure incolla il testo'))}<textarea name="t" rows="5"></textarea></label>
    <div class="row"><button class="btn pri" type="submit">${H(T('Leggi il bando'))}</button><button class="btn" type="button" data-cnmano="${H(id)}">${H(T('Compila a mano'))}</button></div>
    <p class="small mut" role="status" data-cnmsg></p></form>`;
}
function campoHtml(id, k, n, c, x, testo) {
  const da = c.pag ? `<button type="button" class="linkbtn small" data-cnriga="${H(id)}" data-pag="${c.pag}" data-riga="${c.riga}"${testo ? '' : ' disabled'}>${H(T('pag.'))} ${c.pag}, ${H(T('riga'))} ${c.riga}</button>` : '';
  let h = `<li class="cncampo" data-k="${H(k)}"><div class="row"><b>${H(T(n))}</b> ${chip(c)}${c.ia ? ` <span class="chip">${H(T('proposto dall\'IA'))}</span>` : ''}</div>`;
  if (c.stato === 'nontrovato') h += `<p class="small mut">${H(T('Non trovato nel bando: se c\'è, scrivilo con Correggi.'))}</p>`;
  else if (c.stato === 'assente') h += `<p class="small mut">${H(T('Hai detto che nel bando non c\'è.'))}</p>`;
  else if (c.conflitto && c.alt) h += `<p class="small warn">${H(T('Il bando dice due cose diverse: scegli quella giusta.'))}</p><ul class="small">${c.alt.map((a, i) => `<li>${H(mostra(k, a.v))} · ${H(T('pag.'))} ${a.pag}, ${H(T('riga'))} ${a.riga} <q>${H(a.frase)}</q> <button type="button" class="btn" data-cnscegli="${H(id)}" data-k="${H(k)}" data-i="${i}">${H(T('È questa'))}</button></li>`).join('')}</ul>`;
  else h += `<p class="cnval">${H(mostra(k, c.v))}</p>${c.frase ? `<p class="small mut"><q>${H(c.frase)}</q> ${da}</p>` : ''}`;
  if (c.prima) h += `<p class="small">${H(T('Prima della rettifica:'))} ${H(mostra(k, c.prima.v) || '—')}</p>`;
  if (x.corr === k) h += correggiHtml(id, k, c);
  else h += `<div class="row">${c.stato === 'proposta' && !c.conflitto && c.v != null ? `<button type="button" class="btn pri" data-cnok="${H(id)}" data-k="${H(k)}">${H(T('Conferma'))}</button>` : ''}
    <button type="button" class="btn" data-cncorr="${H(id)}" data-k="${H(k)}">${H(T('Correggi'))}</button>
    ${c.stato !== 'assente' ? `<button type="button" class="btn" data-cnno="${H(id)}" data-k="${H(k)}">${H(T('Non c\'è'))}</button>` : ''}
    ${c.stato === 'confermata' || c.stato === 'corretta' || c.stato === 'assente' ? `<button type="button" class="btn" data-cnrimetti="${H(id)}" data-k="${H(k)}">${H(T('Rimetti da controllare'))}</button>` : ''}</div>`;
  return h + '</li>';
}
function correggiHtml(id, k, c) {
  const t = TIPOC[k], v = c.v;
  let f = '';
  if (t === 'dataora') f = `<input type="date" name="d" value="${H(v && v.d || '')}" required aria-label="${H(T('Data'))}"> <input type="time" name="ora" value="${H(v && v.ora || '')}" aria-label="${H(T('Ora'))}">`;
  else if (t === 'data') f = `<input type="date" name="d" value="${H(v || '')}" required aria-label="${H(T('Data'))}">`;
  else if (t === 'intero') f = `<input type="number" name="n" min="0" step="1" value="${H(v == null ? '' : v)}" required aria-label="${H(T(BA.NOMI[k]))}">`;
  else if (t === 'numero') f = `<input type="number" name="n" step="any" value="${H(v == null ? '' : v)}" required aria-label="${H(T(BA.NOMI[k]))}"> <span class="small mut">${H(T('Una penalità si scrive con il meno: -0,25'))}</span>`;
  else if (t === 'soglia') f = `<input type="number" name="p" step="any" value="${H(v ? v.punti : '')}" required aria-label="${H(T('Punti'))}"> / <input type="number" name="su" step="1" min="0" value="${H(v && v.su ? v.su : '')}" aria-label="${H(T('su (se il bando lo dice)'))}">`;
  else if (t === 'prove') f = Object.entries(C.PROVE).map(([p, n]) => `<label class="small"><input type="checkbox" name="pv" value="${p}"${Array.isArray(v) && v.includes(p) ? ' checked' : ''}> ${H(T(n))}</label>`).join(' ');
  else if (t === 'lista') f = `<textarea name="l" rows="4" aria-label="${H(T(BA.NOMI[k]))}" placeholder="${H(T('Una voce per riga'))}">${H((Array.isArray(v) ? v : []).join('\n'))}</textarea>`;
  else f = `<input name="s" value="${H(v || '')}" required maxlength="600" aria-label="${H(T(BA.NOMI[k]))}" style="min-width:240px">`;
  return `<form class="row cncorr" data-cncorrf="${H(id)}" data-k="${H(k)}">${f}<button class="btn pri" type="submit">${H(T('Salva'))}</button><button class="btn" type="button" data-cnannulla="${H(id)}">${H(T('Annulla'))}</button></form>`;
}
function testoHtml(id, testo, apri) {
  const R = BA.righe(testo);
  // solo la pagina aperta (un bando può avere centinaia di pagine)
  const pag = apri ? apri.pag : 1, P = R.filter(r => r.pag === pag);
  const max = R.length ? R[R.length - 1].pag : 1;
  return `<details class="cntesto"${apri ? ' open' : ''}><summary>${H(T('Il testo del bando'))} · ${H(T('pagina'))} ${pag} ${H(T('di'))} ${max}</summary>
    <div class="row small">${pag > 1 ? `<button type="button" class="btn" data-cnpag="${H(id)}" data-pag="${pag - 1}">${H(T('Pagina prima'))}</button>` : ''}${pag < max ? `<button type="button" class="btn" data-cnpag="${H(id)}" data-pag="${pag + 1}">${H(T('Pagina dopo'))}</button>` : ''}</div>
    <ol class="cnrighe" translate="no">${P.map(r => `<li value="${r.riga}"${apri && r.riga === apri.riga ? ' class="cnqui" id="cnQui" tabindex="-1"' : ''}>${H(r.t) || '&nbsp;'}</li>`).join('')}</ol></details>`;
}

/* ---------- caricare ---------- */
async function testoDa(f, per) {
  const p = f.elements.p && f.elements.p.value.trim(), t = f.elements.t && f.elements.t.value;
  if (p && window.NS && window.NS.api) { const r = await window.NS.api('concorsi/leggi', { percorso: p, per: per || 'bando' }); return { testo: r.testo || '', come: r.come, nome: r.file }; }
  return { testo: String(t || ''), come: 'testo', nome: '' };
}
const msg = (f, t) => { const m = f.querySelector('[data-cnmsg]'); if (m) m.textContent = t; };
document.addEventListener('submit', async e => {
  const f = e.target.closest && e.target.closest('[data-cncarica],[data-cnrett],[data-cncorrf]'); if (!f) return;
  e.preventDefault();
  if (f.dataset.cncorrf) return correggi(f);
  const id = f.dataset.cncarica || f.dataset.cnrett;
  let r; try { r = await testoDa(f); } catch (er) { msg(f, er.message || T('Non riesco a leggere il file.')); return; }
  if (!r.testo.trim()) { msg(f, T('Il testo è vuoto: incollalo o indica il file.')); return; }
  if (f.dataset.cncarica) {
    const b = BA.carica(r.testo, { nome: r.nome, oggi: PI.today(), ocr: r.come === 'ocr', come: r.come });
    scriviTesto(id, r.testo);
    salva(id, b);
  } else {
    const prima = leggiTesto(id), b0 = bando(id), n = b0.rettifiche.length + 1;
    const x = BA.rettifica(b0, r.testo, { nome: r.nome || T('Rettifica') + ' ' + n, oggi: PI.today(), ocr: r.come === 'ocr' });
    scriviTesto(id, r.testo, n);
    vista[id] = Object.assign(vista[id] || {}, { confronto: BA.confronta(prima, r.testo) });
    salva(id, x.bando);
    const m = [...document.querySelectorAll('[data-cnrett] [data-cnmsg]')].find(x => x.closest('[data-cnrett]').dataset.cnrett === id);
    if (m) m.textContent = x.cambi.length ? T('Dati cambiati: #. Tornano «Da controllare».').replace('#', x.cambi.length) : T('La rettifica non cambia nessuno dei dati letti: controlla comunque il testo.');
  }
});
function correggi(f) {
  const id = f.dataset.cncorrf, k = f.dataset.k, t = TIPOC[k], E = f.elements;
  let v;
  if (t === 'dataora') v = { d: E.d.value, ora: E.ora.value || '' };
  else if (t === 'data') v = E.d.value;
  else if (t === 'intero') v = Math.max(0, Math.round(+E.n.value));
  else if (t === 'numero') v = +String(E.n.value).replace(',', '.');
  else if (t === 'soglia') v = { punti: +String(E.p.value).replace(',', '.'), su: Math.max(0, Math.round(+E.su.value || 0)) };
  else if (t === 'prove') v = [...f.querySelectorAll('[name=pv]:checked')].map(x => x.value);
  else if (t === 'lista') v = E.l.value.split('\n').map(s => s.trim()).filter(Boolean);
  else v = E.s.value.trim();
  if ((t === 'numero' || t === 'intero') && !isFinite(v)) return;
  let b = BA.correggi(bando(id), k, v);
  // i requisiti scritti a mano diventano la lista da spuntare (le spunte di prima restano)
  if (k === 'requisiti') { const fatti = new Set(b.requisiti.filter(r => r.fatto).map(r => r.t)); b.requisiti = v.map(s => ({ t: s, fatto: fatti.has(s) })); }
  (vista[id] = vista[id] || {}).corr = '';
  salva(id, b);
}
document.addEventListener('click', async e => {
  const q = s => e.target.closest && e.target.closest(s);
  let el;
  if ((el = q('[data-cnmano]'))) { const id = el.dataset.cnmano; const b = BA.pulisci({ campi: Object.fromEntries(BA.CAMPI.map(([k]) => [k, { v: null, stato: 'nontrovato' }])), come: 'mano', caricato: PI.today() }); salva(id, b); return; }
  if ((el = q('[data-cnok]'))) { salva(el.dataset.cnok, BA.conferma(bando(el.dataset.cnok), el.dataset.k)); return; }
  if ((el = q('[data-cnscegli]'))) { salva(el.dataset.cnscegli, BA.conferma(bando(el.dataset.cnscegli), el.dataset.k, Date.now(), +el.dataset.i)); return; }
  if ((el = q('[data-cnno]'))) { salva(el.dataset.cnno, BA.nonCe(bando(el.dataset.cnno), el.dataset.k)); return; }
  if ((el = q('[data-cnrimetti]'))) { salva(el.dataset.cnrimetti, BA.daControllare(bando(el.dataset.cnrimetti), el.dataset.k)); return; }
  if ((el = q('[data-cncorr]'))) { (vista[el.dataset.cncorr] = vista[el.dataset.cncorr] || {}).corr = el.dataset.k; ridisegna(); const i = document.querySelector('.cncorr input, .cncorr textarea'); if (i) i.focus(); return; }
  if ((el = q('[data-cnannulla]'))) { (vista[el.dataset.cnannulla] = vista[el.dataset.cnannulla] || {}).corr = ''; ridisegna(); return; }
  if ((el = q('[data-cnriga]'))) { (vista[el.dataset.cnriga] = vista[el.dataset.cnriga] || {}).apri = { pag: +el.dataset.pag, riga: +el.dataset.riga }; ridisegna(); const r = $('cnQui'); if (r) { r.scrollIntoView({ block: 'center' }); r.focus(); } return; }
  if ((el = q('[data-cnpag]'))) { (vista[el.dataset.cnpag] = vista[el.dataset.cnpag] || {}).apri = { pag: +el.dataset.pag, riga: 0 }; ridisegna(); return; }
  if ((el = q('[data-cnia]'))) {
    const id = el.dataset.cnia, testo = leggiTesto(id), m = document.querySelector('[data-cniamsg]');
    if (!testo) { if (m) m.textContent = T('Serve il testo del bando su questo computer.'); return; }
    // prima di inviare: che cosa parte e verso dove
    if (!confirm(T('Parte il testo del bando verso #. Dati personali, ricevute e titoli non partono. Continuare?').replace('#', servizio()))) return;
    el.disabled = true; if (m) m.textContent = T('L\'IA sta leggendo il bando…');
    try {
      const r = await L.askJson(BA.promptIA(testo));
      const P = BA.daIA(r, testo), n = Object.keys(P).filter(k => (bando(id).campi[k] || {}).stato === 'nontrovato').length;
      salva(id, BA.unisciIA(bando(id), P));
      const m2 = document.querySelector('[data-cniamsg]'); if (m2) m2.textContent = T('Proposte nuove: #. Sono da controllare come le altre.').replace('#', n);
    } catch (er) { if (m) m.textContent = T('L\'IA non ha risposto: i dati restano come sono.'); el.disabled = false; }
  }
});
document.addEventListener('change', e => {
  const c = e.target.closest && e.target.closest('[data-cnreq]'); if (!c) return;
  const id = c.dataset.cnreq, b = bando(id), r = b.requisiti[+c.dataset.i]; if (!r) return;
  r.fatto = c.checked; CU.cambia(id, d => { d.bando = BA.pulisci(b); });
});
const ridisegna = () => { if (window.PAGINA_LAVORO) window.PAGINA_LAVORO.render(); };
CU.registra('bando', scheda);
window.CONCORSI_BANDO_UI = { bando, salva, leggiTesto, mostra };
})();
