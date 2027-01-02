/* Ripasso misto, la parte visibile (logica in web/misto.js): sezione «Ripasso misto» della pagina Sessione di studio.
   Si sceglie durata (10, 20, 30 minuti), esami e proporzione; con due appelli vicini l'app propone con il perché.
   Domande da flashcard, errori aperti e prove d'esame salvate: niente IA. Le risposte contano per la padronanza. */
(() => {
const M = window.MISTO, PI = window.PIANO, PA = window.PADRONANZA;
if (!M || !PI || !PA) return;
const $ = i => document.getElementById(i);
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const T = t => (window.I18N && window.I18N.t ? window.I18N.t(t) : t);
const oggi = () => PI.today();
const domani = () => { const d = new Date(oggi() + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };
const E = () => PI.E || {};

let cfg = null;      // { minuti, pesi: {ex: 0-1}, nascondi, proposta }
let ses = null;      // { domande, i, fase, scelta, voti: [], argomenti }

const esamiAperti = () => Object.keys(E()).filter(id => PI.exStatus(id) !== 'passed' && (E()[id].u || []).length);
// un esame o un lavoro eliminato mentre la sessione mista lo ricordava si salta
const argomentiDi = esami => esami.filter(ex => E()[ex]).flatMap(ex => (E()[ex].u || []).filter(u => u && u[2]).map(u => ({ ex, uid: u[2], titolo: u[0], esame: E()[ex].n || ex })));
const studiato = uid => { try { return !!PI.argStato(uid) || PA.dati(PI.st, uid, oggi()).n > 0; } catch (e) { return false; } };
const livello = uid => { try { return PA.livello(PI.st, uid, oggi()).liv; } catch (e) { return 'inizio'; } };
const titolo = uid => { for (const ex of Object.keys(E())) { const u = (E()[ex].u || []).find(x => x && x[2] === uid); if (u) return u[0]; } return ''; };

function iniziale() {
  const ap = esamiAperti();
  const p = M.proponi(ap.map(ex => ({ ex, nome: E()[ex].n || ex, data: PI.dateOf(ex) })), oggi());
  let pesi = {};
  if (p) pesi = Object.assign({}, p.pesi);
  else { const con = ap.filter(ex => argomentiDi([ex]).some(a => studiato(a.uid))).slice(0, 3); for (const ex of con) pesi[ex] = Math.round(10 / con.length) / 10; }
  return { minuti: 20, pesi, nascondi: true, proposta: p };
}
function sessione() {
  const pesi = Object.fromEntries(Object.entries(cfg.pesi).filter(([, w]) => w > 0));
  const argomenti = argomentiDi(Object.keys(pesi));
  const cand = M.candidati(PI.st, { oggi: oggi(), pesi, studiato, livello, argomenti });
  return Object.assign(M.componi(cand, { pesi, minuti: cfg.minuti }), { elenco: argomenti });
}

// il perché della proposta, con frasi traducibili
function perche(p) {
  const q = x => (x.giorni === 0 ? T('«#» oggi') : x.giorni === 1 ? T('«#» domani') : T('«#» tra # giorni').replace(/#(?!.*#)/, x.giorni)).replace('#', x.nome);
  return T('Hai # e #: mescolarli ti allena a capire di quale materia è una domanda.').replace('#', q(p.dettaglio[0])).replace('#', q(p.dettaglio[1])) + ' ' +
    (p.piu ? T('Più spazio a «#», che arriva prima.').replace('#', p.dettaglio[0].nome) : T('Stesso spazio a tutti e due.'));
}

/* ---------- scelta della sessione ---------- */
function disegnaCfg() {
  const box = $('mxBox'); if (!box) return;
  if (!cfg) cfg = iniziale();
  const ap = esamiAperti();
  if (!ap.length) { box.innerHTML = `<p class="mut">${H(T('Nessun esame da preparare: il ripasso misto mescola le domande degli esami ancora da fare.'))}</p>`; return; }
  const s = sessione();
  const vuoto = s.avviso === 'vuoto';
  box.innerHTML = `
    ${cfg.proposta ? `<div class="mxprop" role="note"><b>${H(T('Proposta'))}</b> ${H(perche(cfg.proposta))}</div>` : ''}
    <fieldset class="mxf"><legend>${H(T('Quanto dura'))}</legend><div class="row">${M.DURATE.map(m => `<label class="mxr"><input type="radio" name="mxMin" value="${m}"${cfg.minuti === m ? ' checked' : ''}> ${m} ${H(T('minuti'))}</label>`).join('')}</div></fieldset>
    <fieldset class="mxf"><legend>${H(T('Materie e proporzione'))}</legend>
      <ul class="mxes">${ap.map(ex => { const w = Math.round((cfg.pesi[ex] || 0) * 100), d = PI.dateOf(ex); return `<li><label class="mxr"><input type="checkbox" data-mxex="${H(ex)}"${w > 0 ? ' checked' : ''}> <span>${H(E()[ex].n || ex)}${d ? ` <small class="mut">· ${H(PI.shortD ? PI.shortD(d) : d)}</small>` : ''}</span></label>
        <label class="mxw small">${H(T('Quota'))} <input type="range" min="10" max="100" step="10" value="${w || 10}" data-mxw="${H(ex)}"${w > 0 ? '' : ' disabled'} aria-valuetext="${w}%"> <output>${w > 0 ? w + '%' : '—'}</output></label></li>`; }).join('')}</ul></fieldset>
    <label class="mxr"><input type="checkbox" id="mxNasc"${cfg.nascondi ? ' checked' : ''}> ${H(T('Scopri la materia solo dopo la risposta'))}</label>
    <p class="small" id="mxStima" role="status">${vuoto ? H(T('Ancora niente da mescolare: il ripasso misto usa solo argomenti già studiati (spuntati o con una sessione svolta), con le loro flashcard, i loro errori e le prove d\'esame salvate.'))
      : H(T('# domande da # argomenti, circa # minuti.')).replace('#', s.domande.length).replace('#', s.argomenti).replace('#', s.minuti)
        + (s.avviso === 'uno' ? ' ' + H(T('C\'è un solo argomento studiato: il ripasso misto serve quando ce ne sono almeno due, ma puoi farlo lo stesso.')) : '')}</p>
    <div class="row"><button type="button" class="btn pri" data-mx="via"${vuoto ? ' disabled' : ''}>${H(T('Comincia il ripasso misto'))}</button></div>`;
}

/* ---------- la sessione ---------- */
function inizia() {
  const s = sessione(); if (!s.domande.length) return;
  ses = { domande: s.domande, argomenti: s.elenco, i: 0, fase: 'avviso', voti: [], prima: {} };
  for (const uid of new Set(s.domande.map(d => d.uid))) ses.prima[uid] = livello(uid);
  disegna('[data-mx="ok"]');
}
function faseIniziale(d) { return M.esercizio(d) && M.opzioni(d, ses.argomenti, d.k).length > 1 ? 'tipo' : 'domanda'; }
function disegna(focus) {
  const box = $('mxBox'); if (!box) return;
  if (!ses) { disegnaCfg(); return; }
  if (ses.fase === 'avviso') {
    box.innerHTML = `<div class="mxav" role="note"><p>${H(T(M.AVVISO))}</p><p class="small mut">${H(T('# domande, mescolate fra argomenti e materie.')).replace('#', ses.domande.length)}</p>
      <div class="row"><button type="button" class="btn pri" data-mx="ok">${H(T('Ho capito, comincia'))}</button><button type="button" class="btn" data-mx="esci">${H(T('Annulla'))}</button></div></div>`;
  } else if (ses.i >= ses.domande.length) fine(box);
  else domanda(box);
  if (focus) { const f = box.querySelector(focus); if (f) f.focus(); }
}
function domanda(box) {
  const d = ses.domande[ses.i], ex = E()[d.ex], risposto = ses.fase === 'fatto';
  const materia = !cfg.nascondi || risposto ? `${H(ex ? ex.n : d.ex)} · ${H(titolo(d.uid))}` : H(T('Materia: la scopri dopo la risposta'));
  let corpo = '';
  if (ses.fase === 'tipo') {
    const o = M.opzioni(d, ses.argomenti, d.k);
    corpo = `<fieldset class="mxf"><legend><b>${H(T('Di che tipo di problema si tratta?'))}</b></legend>${o.map(a => `<label class="mxr mxopt"><input type="radio" name="mxTipo" value="${H(a.uid)}"> ${H(a.titolo)}${cfg.nascondi ? '' : ` <small class="mut">· ${H(a.esame)}</small>`}</label>`).join('')}</fieldset>
      <div class="row"><button type="button" class="btn pri" data-mx="tipo">${H(T('Conferma'))}</button></div>`;
  } else {
    const tipo = ses.scelta ? `<p class="small ${ses.scelta === d.uid ? 'mxok' : 'mxno'}">${ses.scelta === d.uid ? H(T('Giusto: è «#».')).replace('#', H(titolo(d.uid))) : H(T('Era «#».')).replace('#', H(titolo(d.uid)))}</p>` : '';
    const mostrata = ses.fase === 'risposta' || ses.fase === 'fatto';
    let sol = '';
    if (mostrata) sol = d.a ? `<div class="a mxa">${H(d.a)}</div>${d.perche ? `<p class="small mut">${H(d.perche)}</p>` : ''}`
      : `<p class="small mut">${H(T('Nessuna soluzione salvata per questa domanda: confrontala con il materiale di «#».')).replace('#', H(titolo(d.uid)))}</p>`;
    const voto = ses.fase !== 'risposta' ? '' : d.tipo === 'carta' && window.RIPASSO
      ? `<div class="row mxv" role="group" aria-label="${H(T('Come è andata?'))}">${window.RIPASSO.RISPOSTE.map(([g, n]) => `<button type="button" class="btn${g === 3 ? ' pri' : ''}" data-mxg="${g}">${H(T(n))}</button>`).join('')}</div>`
      : `<div class="row mxv" role="group" aria-label="${H(T('Come è andata?'))}"><button type="button" class="btn" data-mxv="no">${H(T('No'))}</button><button type="button" class="btn" data-mxv="parte">${H(T('In parte'))}</button><button type="button" class="btn pri" data-mxv="si">${H(T('Sì, la sapevo'))}</button></div>`;
    corpo = `${tipo}${d.tipo === 'prova' && !mostrata ? `<label class="small blk">${H(T('Scrivi la tua soluzione (facoltativo)'))}<textarea id="mxSol" rows="3"></textarea></label>` : ''}
      ${!mostrata ? `<div class="row"><button type="button" class="btn pri" data-mx="mostra">${H(T(d.tipo === 'prova' ? 'Mostra cosa controllare' : 'Mostra la risposta'))}</button></div>` : sol}
      ${voto}${ses.fase === 'fatto' ? `<div class="row"><button type="button" class="btn pri" data-mx="avanti">${H(T(ses.i + 1 < ses.domande.length ? 'Avanti' : 'Vedi com\'è andata'))}</button></div>` : ''}`;
  }
  const fonte = { carta: T('Flashcard'), errore: T('Errore dall\'archivio'), prova: T('Domanda di una prova d\'esame') }[d.tipo];
  box.innerHTML = `<div class="mxq"><div class="row"><span class="small">${H(T('Domanda # di #')).replace('#', ses.i + 1).replace('#', ses.domande.length)} · ${H(fonte)}</span><span class="sp"></span><button type="button" class="btn sm" data-mx="esci">${H(T('Termina'))}</button></div>
    <p class="tg mxmat" aria-live="polite">${materia}</p><p class="mxtesto">${H(d.q)}</p>${corpo}</div>`;
}
function vota(v, g) {
  const d = ses.domande[ses.i];
  if (d.tipo === 'carta') {
    PI.gradeCard(d.k, g);
    // qui una carta ripassata non torna oggi
    PI.applica(st => { const c = st.cards[d.k]; if (c && (!c.due || c.due <= oggi())) c.due = domani(); });
    v = g >= 3 ? 'si' : g === 2 ? 'parte' : 'no';
  } else if (d.tipo === 'errore' && window.ERRORI) {
    const k = d.k.slice(4);
    PI.applica(st => { if (st.weak[k]) { st.weak[k] = window.ERRORI.ripassa(st.weak[k], v === 'si', oggi()); if (st.weak[k].due <= oggi()) st.weak[k].due = domani(); } });
  }
  // gioco: le carte avvisano già da sole (PI.gradeCard); errori e prove d'esame da qui
  if (d.tipo !== 'carta') { try { window.dispatchEvent(new CustomEvent('memoria-risposta', { detail: { k: d.k, g: v === 'si' ? 3 : v === 'parte' ? 2 : 1, ok: v !== 'no', err: d.tipo === 'errore', misto: true } })); } catch (e) { /* niente */ } }
  // le flashcard contano già come flashcard; errori e prove d'esame come «ripasso misto»
  if (d.tipo !== 'carta') { const p = M.prova(d, v, oggi()); if (p && PI.addProva) PI.addProva(p); }
  ses.voti.push({ uid: d.uid, ex: d.ex, v, tipo: ses.scelta ? ses.scelta === d.uid : null });
  ses.fase = 'fatto';
  disegna('[data-mx="avanti"]');
}
function fine(box) {
  if (!ses.contato) { ses.contato = true; if (window.GIOCO) window.GIOCO.conta('misti'); }   // conteggio che parte ora (web/gioco/stato.js)
  const n = ses.voti.length, si = ses.voti.filter(x => x.v === 'si').length, tipi = ses.voti.filter(x => x.tipo != null), tg = tipi.filter(x => x.tipo).length;
  const uids = [...new Set(ses.voti.map(x => x.uid))];
  box.innerHTML = `<div class="mxq"><h3>${H(T('Ripasso misto finito'))}</h3>
    <p>${H(T('# domande, # sapute bene.')).replace('#', n).replace('#', si)}${tipi.length ? ' ' + H(T('Tipo di problema riconosciuto: # su #.')).replace('#', tg).replace('#', tipi.length) : ''}</p>
    <p class="small mut">${H(T('Le risposte contano per la padronanza degli argomenti:'))}</p>
    <ul class="small mxfine">${uids.map(u => { const l = PA.livello(PI.st, u, oggi()); return `<li>${H(titolo(u))}: ${H(T(l.nome))}${ses.prima[u] && ses.prima[u] !== l.liv ? ` <span class="mut">(${H(T('prima'))}: ${H(T(PA.nome(ses.prima[u])))})</span>` : ''}</li>`; }).join('')}</ul>
    <div class="row"><button type="button" class="btn pri" data-mx="nuovo">${H(T('Un altro ripasso misto'))}</button></div></div>`;
}

document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('#mxBox [data-mx], #mxBox [data-mxv], #mxBox [data-mxg]'); if (!b) return;
  if (b.dataset.mxv) { vota(b.dataset.mxv); return; }
  if (b.dataset.mxg) { vota(null, +b.dataset.mxg); return; }
  const a = b.dataset.mx;
  if (a === 'via') inizia();
  else if (a === 'ok') { ses.fase = faseIniziale(ses.domande[0]); ses.scelta = null; disegna('#mxBox input, #mxBox [data-mx="mostra"]'); }
  else if (a === 'esci' || a === 'nuovo') { ses = null; cfg = null; disegna('[data-mx="via"]'); }
  else if (a === 'tipo') { const r = document.querySelector('#mxBox input[name="mxTipo"]:checked'); if (!r) { const p = document.querySelector('#mxBox input[name="mxTipo"]'); if (p) p.focus(); return; } ses.scelta = r.value; ses.fase = 'domanda'; disegna('[data-mx="mostra"]'); }
  else if (a === 'mostra') { ses.fase = 'risposta'; disegna('#mxBox .mxv button.pri'); }
  else if (a === 'avanti') { ses.i++; ses.scelta = null; ses.fase = ses.i < ses.domande.length ? faseIniziale(ses.domande[ses.i]) : 'fine'; disegna(ses.fase === 'fine' ? '[data-mx="nuovo"]' : '#mxBox input, #mxBox [data-mx="mostra"]'); }
});
document.addEventListener('change', e => {
  const t = e.target; if (!t.closest || !t.closest('#mxBox') || ses) return;
  if (t.name === 'mxMin') cfg.minuti = +t.value;
  else if (t.dataset.mxex) { cfg.pesi[t.dataset.mxex] = t.checked ? 0.5 : 0; cfg.proposta = null; }
  else if (t.dataset.mxw) { cfg.pesi[t.dataset.mxw] = +t.value / 100; cfg.proposta = null; }
  else if (t.id === 'mxNasc') { cfg.nascondi = t.checked; return; }
  else return;
  const f = t.dataset.mxex ? `[data-mxex="${t.dataset.mxex}"]` : t.dataset.mxw ? `[data-mxw="${t.dataset.mxw}"]` : `input[name="mxMin"][value="${t.value}"]`;
  disegnaCfg(); const x = document.querySelector('#mxBox ' + f); if (x) x.focus();
});
document.addEventListener('input', e => { const t = e.target; if (t.dataset && t.dataset.mxw) { const o = t.parentElement.querySelector('output'); if (o) o.textContent = t.value + '%'; t.setAttribute('aria-valuetext', t.value + '%'); } });
// il piano arriva dopo (o cambia): finché non hai scelto niente, la proposta si ricalcola
window.addEventListener('piano-update', () => { if (ses) return; if (cfg && !Object.values(cfg.pesi).some(w => w > 0)) cfg = null; disegnaCfg(); });
disegnaCfg();
(window.PROVE_APERTE = window.PROVE_APERTE || []).push(() => !!ses && ses.fase !== 'fatto');
window.MISTOUI = { cfg: () => cfg, ses: () => ses, ridisegna: () => disegna() };
})();
