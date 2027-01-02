/* Simulazioni con le regole vere (PLAN-10, punto 7) e «Rispondere o lasciare in bianco» (punto 8), nella scheda
   «Quiz e simulazioni». Conti in web/concorsi/punti.js.
   - Regole: dal bando solo i dati confermati (o corretti); quello che manca lo scrive la persona, e resta segnato «scritto da te».
     Una regola che manca non si suppone: finché manca, la simulazione non parte e l'app dice quale serve.
   - I dati del bando (domande, durata, punti, soglia) valgono per la prima prova a quiz del bando (preselettiva, test
     o scritta, in quest'ordine); per le altre prove le regole le scrive la persona (dati.regole[prova]).
   - In simulazione: segna per rivedere, torna indietro, lascia in bianco, tempo che scorre e che finisce davvero.
     Facoltativo: «Sicuro / Indeciso / A caso» per ogni risposta. Niente consigli durante la prova.
   - Alla fine: punteggio con il conto spiegato, soglia, tempo per domanda, errori per materia; gli errori vanno
     nell'archivio. dati.simulazioni tiene solo il riassunto; dati.segni le risposte segnate (per il punto 8). */
(() => {
const PI = window.PIANO, PU = window.CONC_PUNTI, Q = window.CONC_QUIZ, BA = window.CONC_BANDO, CU = window.CONCORSI_UI, QU = window.CONCORSI_QUIZ_UI;
if (!PI || !PU || !Q || !BA || !CU || !QU) return;
const { H, T, itD } = CU;
const fmt = PU.fmt;
const QUIZPROVE = ['preselettiva', 'test', 'scritta'];
const NOMEPROVA = { preselettiva: 'Prova preselettiva', test: 'Test', scritta: 'Prova scritta' };
const bando = cid => BA.pulisci(CU.dati(cid).bando);
// la prova a quiz a cui vanno i dati del bando
function principale(cid) {
  const p = BA.valore(bando(cid), 'prove');
  return (Array.isArray(p) && QUIZPROVE.find(k => p.includes(k))) || 'scritta';
}
function proveQuiz(cid) {
  const p = BA.valore(bando(cid), 'prove'), L = Array.isArray(p) ? QUIZPROVE.filter(k => p.includes(k)) : [];
  return L.length ? L : [principale(cid)];
}
function regoleDi(cid, prova) {
  const b = bando(cid), pers = ((CU.dati(cid).regole || {})[prova]) || {};
  return PU.regole(prova === principale(cid) ? k => BA.valore(b, k) : null, pers);
}
// un campo del bando c'è ma non è confermato: lo si dice, perché la persona lo confermi nella scheda Bando
const daControllare = (cid, k) => { const c = bando(cid).campi[k]; return c && c.stato === 'proposta'; };
const vista = cid => (QU.vista[cid] = QU.vista[cid] || {});
const valoreLeggibile = (k, v) => k === 'durata' ? v + ' ' + T('minuti') : k === 'soglia' ? (v === 'nessuna' ? T('nessuna') : fmt(v.punti) + (v.su ? '/' + v.su : '')) : k === 'materie' ? (v === 'caso' ? T('a caso fra tutte le materie') : v.map(x => x.m + ': ' + x.n).join(' · ')) : k === 'scala' ? T(v === 'proporzione' ? 'in proporzione' : 'con i punti così come sono') : fmt(v, k === 'giusta' || k === 'sbagliata' || k === 'bianca');

/* ---------- la parte in cima alla scheda ---------- */
function sezione(cid) {
  const x = vista(cid), P = proveQuiz(cid), prova = P.includes(x.prova) ? x.prova : P[0];
  x.prova = prova;
  const { R, fonte } = regoleDi(cid, prova), manca = PU.mancanti(R);
  let h = `<section class="cnsim" aria-labelledby="cnsimh"><h3 class="exh" id="cnsimh">${H(T('Simulazione con le regole del bando'))}</h3>`;
  if (P.length > 1) h += `<label class="small">${H(T('Prova'))} <select data-cnprova="${H(cid)}">${P.map(k => `<option value="${k}"${k === prova ? ' selected' : ''}>${H(T(NOMEPROVA[k]))}</option>`).join('')}</select></label>`;
  h += `<dl class="cnregole small">`;
  for (const k of PU.NECESSARIE.concat(manca.includes('scala') || R.scala ? ['scala'] : [])) {
    const c = manca.includes(k);
    h += `<dt>${H(T(PU.NOMI[k]))}</dt><dd>${!c ? `${H(valoreLeggibile(k, R[k]))} <span class="mut">(${H(T(fonte[k] === 'bando' ? 'dal bando, confermato' : 'scritto da te'))})</span>` : `<span class="cnst-proposta">${H(T('Manca'))}</span>${daControllare(cid, k) ? ' <span class="mut">' + H(T('nel bando c\'è, ma è da controllare: confermalo nella scheda Bando')) + '</span>' : ''}`}</dd>`;
  }
  h += `</dl>`;
  h += regoleForm(cid, prova, R, fonte, manca);
  if (manca.length) h += `<p class="small" role="status">${H(T('Per una simulazione con i punti veri servono ancora:'))} ${manca.map(k => H(T(PU.NOMI[k]))).join(', ')}. ${H(T('L\'app non li suppone.'))}</p>`;
  else {
    const sc = PU.domande(QU.banche(cid), R, Q.rnd(1), Q.norm);
    if (sc.avvisi.length) h += `<p class="small warn" role="status">${sc.avvisi.map(a => a.m ? T('Per «#» servono # quiz con la risposta: ne hai #.').replace('#', a.m).replace('#', a.servono).replace('#', a.ci) : T('Servono # quiz con la risposta: ne hai #.').replace('#', a.servono).replace('#', a.ci)).map(H).join(' ')}</p>`;
    else h += `<form class="row" data-cnsimvia="${H(cid)}"><label class="small"><input type="checkbox" name="segni"${x.segni ? ' checked' : ''}> ${H(T('Per ogni risposta segna se eri sicuro, indeciso o a caso (facoltativo)'))}</label>
      <button class="btn pri" type="submit">${H(T('Inizia la simulazione'))} (${R.domande} ${H(T('domande'))}, ${R.durata} ${H(T('minuti'))})</button></form>`;
  }
  h += ultime(cid) + bianco(cid, R, manca) + '</section>';
  return h;
}
function regoleForm(cid, prova, R, fonte, manca) {
  // le regole scritte da te si possono sempre cambiare; quelle del bando confermato si cambiano nella scheda Bando
  const tue = PU.NECESSARIE.concat(['scala']).filter(k => manca.includes(k) || fonte[k] === 'tu');
  if (!tue.length) return '';
  const p = ((CU.dati(cid).regole || {})[prova]) || {}, num = (k, step) => `<label class="small">${H(T(PU.NOMI[k]))} <input name="${k}" inputmode="decimal" step="${step}" value="${p[k] != null && isFinite(p[k]) ? H(String(p[k]).replace('.', ',')) : ''}"></label>`;
  let f = `<details class="cnregf"${manca.length ? ' open' : ''}><summary class="small">${H(T('Scrivi le regole che mancano'))}</summary><form data-cnregole="${H(cid)}" data-prova="${H(prova)}"><p class="small mut">${H(T('Copiale dal bando ufficiale. Le penalità si scrivono con il meno, per esempio −0,25 o −1/3.'))}</p><div class="row">`;
  for (const k of tue) {
    if (k === 'domande' || k === 'alternative') f += num(k, 1);
    else if (k === 'durata') f += `<label class="small">${H(T(PU.NOMI.durata))} (${H(T('minuti'))}) <input name="durata" inputmode="numeric" value="${p.durata || ''}"></label>`;
    else if (k === 'giusta' || k === 'sbagliata' || k === 'bianca') f += num(k, 'any');
    else if (k === 'soglia') f += `<label class="small">${H(T(PU.NOMI.soglia))} <input name="soglia" placeholder="${H(T('es. 21/30, oppure «nessuna»'))}" value="${p.soglia ? H(p.soglia === 'nessuna' ? T('nessuna') : fmt(p.soglia.punti) + (p.soglia.su ? '/' + p.soglia.su : '')) : ''}"></label>`;
    else if (k === 'scala') f += `<fieldset class="small"><legend>${H(T('La soglia è su una base diversa dal punteggio massimo: come si confronta?'))}</legend><label><input type="radio" name="scala" value="proporzione"${p.scala === 'proporzione' ? ' checked' : ''}> ${H(T('in proporzione'))}</label> <label><input type="radio" name="scala" value="diretta"${p.scala === 'diretta' ? ' checked' : ''}> ${H(T('con i punti così come sono'))}</label></fieldset>`;
    else if (k === 'materie') f += `<fieldset class="small cnscelta"><legend>${H(T(PU.NOMI.materie))}</legend><label><input type="radio" name="mtipo" value="caso"${p.materie === 'caso' ? ' checked' : ''}> ${H(T('a caso fra tutte le materie'))}</label> <label><input type="radio" name="mtipo" value="lista"${Array.isArray(p.materie) ? ' checked' : ''}> ${H(T('quante per materia (una per riga: «Materia: numero»)'))}</label><textarea name="materie" rows="3" aria-label="${H(T('Domande per materia'))}">${Array.isArray(p.materie) ? H(p.materie.map(x => x.m + ': ' + x.n).join('\n')) : ''}</textarea></fieldset>`;
  }
  return f + `</div><div class="row"><button class="btn" type="submit">${H(T('Salva le regole'))}</button></div><p class="small" role="status" data-cnregmsg></p></form></details>`;
}
// numeri scritti all'italiana: «−0,25», «-1/3», «0.5»
function numero(s) {
  const t = String(s == null ? '' : s).trim().replace(/[−–]/g, '-').replace(/\s+/g, '');
  if (!t) return null;
  const fr = /^(-?)(\d+)\/(\d+)$/.exec(t);
  if (fr) return +fr[3] ? (fr[1] ? -1 : 1) * fr[2] / fr[3] : null;
  const n = Number(t.replace(',', '.'));
  return isFinite(n) ? n : null;
}
function ultime(cid) {
  const L = (CU.dati(cid).simulazioni || []).slice(-5).reverse();
  if (!L.length) return '';
  return `<details class="small"><summary>${H(T('Simulazioni fatte'))} (${(CU.dati(cid).simulazioni || []).length})</summary><ul>${L.map(s => `<li>${H(itD(s.d))} · ${H(T(NOMEPROVA[s.prova] || s.prova))}: ${H(fmt(s.punti))} ${H(T('su'))} ${H(fmt(s.max))}${s.soglia ? ' · ' + H(T(s.soglia.raggiunta ? 'soglia raggiunta' : 'soglia non ancora raggiunta')) : ''}</li>`).join('')}</ul></details>`;
}

/* ---------- punto 8: rispondere o lasciare in bianco ---------- */
function bianco(cid, R, manca) {
  let h = `<details class="cnbianco"><summary>${H(T('Rispondere o lasciare in bianco?'))}</summary>`;
  const serve = ['giusta', 'sbagliata', 'bianca', 'alternative'].filter(k => manca.includes(k));
  if (serve.length) return h + `<p class="small">${H(T('Per fare il conto servono i punteggi della prova:'))} ${serve.map(k => H(T(PU.NOMI[k]))).join(', ')}.</p></details>`;
  const c = PU.convenienza(R, T), k = PU.consiglio(CU.dati(cid).segni || [], R, T);
  h += `<ul class="small">${c.testo.map(t => `<li>${H(t)}</li>`).join('')}</ul>`;
  h += `<h4>${H(T('Il tuo caso'))}</h4>` + (k.pronto ? `<ul class="small">${k.testo.map(t => `<li>${H(t)}</li>`).join('')}</ul>` : `<p class="small">${H(k.testo)} <span class="mut">${H(T('Le segni in simulazione, se scegli di farlo.'))}</span></p>`);
  h += `<p class="small mut">${H(T('Il conto vale «in media»: su tante domande, non su una. Non tiene conto di quanto sei vicino alla soglia né del tempo che resta.'))}</p></details>`;
  return h;
}

/* ---------- la simulazione ---------- */
let orologio = null;
function avvia(cid, segni) {
  const x = vista(cid), { R } = regoleDi(cid, x.prova);
  if (PU.mancanti(R).length) return;
  const sc = PU.domande(QU.banche(cid), R, Q.rnd(Date.now() % 1e9), Q.norm);
  if (sc.avvisi.length || !sc.domande.length) return;
  x.sim = { R, prova: x.prova, D: sc.domande, i: 0, risposte: {}, segnate: {}, sicurezza: {}, tempi: {}, entrata: Date.now(), inizio: Date.now(), segni: !!segni };
  x.segni = !!segni;
  ridisegna();
}
const resta = s => Math.max(0, s.R.durata * 6e4 - (Date.now() - s.inizio));
const mmss = ms => { const t = Math.ceil(ms / 1000); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
function simHtml(cid, s) {
  if (s.esito) return esitoHtml(cid, s);
  const q = s.D[s.i], a = s.risposte[q.k];
  const dati = Object.keys(s.risposte).filter(k => s.risposte[k] != null).length;
  let h = `<div class="cnsimq aspfisso"><div class="row cnsimtop"><span class="small">${H(T('Domanda'))} ${s.i + 1} / ${s.D.length}${q.m ? ' · ' + H(q.m) : ''}</span>
    <span class="small" role="timer" aria-label="${H(T('Tempo che resta'))}"><span aria-hidden="true">⏱</span> <b id="cnTimer">${mmss(resta(s))}</b></span><span class="small mut">${dati} ${H(T('date'))}</span></div>
    <fieldset><legend class="cndom">${H(q.d)}</legend>${q.o.map((o, i) => `<label class="cnopzr"><input type="radio" name="cnr" data-cnsr="${H(cid)}" value="${i}"${a === i ? ' checked' : ''}> <b>${Q.LETTERE[i]})</b> ${H(o)}</label>`).join('')}</fieldset>`;
  if (s.segni) h += `<fieldset class="row small cnsicuro"><legend>${H(T('Quanto sei sicuro?'))} <span class="mut">${H(T('(facoltativo)'))}</span></legend>${[['sicuro', 'Sicuro'], ['indeciso', 'Indeciso'], ['caso', 'A caso']].map(([k, t]) => `<label><input type="radio" name="cns" data-cnss="${H(cid)}" value="${k}"${s.sicurezza[q.k] === k ? ' checked' : ''}> ${H(T(t))}</label>`).join(' ')}</fieldset>`;
  h += `<div class="row"><button type="button" class="btn" data-cnsnav="${H(cid)}" data-d="-1"${s.i ? '' : ' disabled'}>${H(T('Indietro'))}</button>
    <button type="button" class="btn" data-cnsbianco="${H(cid)}"${a == null ? ' disabled' : ''}>${H(T('Lascia in bianco'))}</button>
    <button type="button" class="btn" data-cnssegna="${H(cid)}" aria-pressed="${s.segnate[q.k] ? 'true' : 'false'}">${H(T(s.segnate[q.k] ? 'Segnata per rivederla' : 'Segna per rivederla'))}</button>
    <button type="button" class="btn pri" data-cnsnav="${H(cid)}" data-d="1"${s.i < s.D.length - 1 ? '' : ' disabled'}>${H(T('Avanti'))}</button></div>
    <nav class="cnsimgriglia" aria-label="${H(T('Vai alla domanda'))}">${s.D.map((d, i) => `<button type="button" class="btn${i === s.i ? ' cnora' : ''}${s.risposte[d.k] != null ? ' cndata' : ''}${s.segnate[d.k] ? ' cnsegnata' : ''}" data-cnsvai="${H(cid)}" data-i="${i}" aria-label="${H(T('Domanda'))} ${i + 1}${s.risposte[d.k] != null ? ', ' + H(T('data')) : ''}${s.segnate[d.k] ? ', ' + H(T('segnata')) : ''}"${i === s.i ? ' aria-current="true"' : ''}>${i + 1}</button>`).join('')}</nav>
    <div class="row"><button type="button" class="btn pri" data-cnsconsegna="${H(cid)}">${H(T('Consegna'))}</button><button type="button" class="btn" data-cnsesci="${H(cid)}">${H(T('Esci senza consegnare'))}</button></div></div>`;
  return h;
}
function lascia(s) { const q = s.D[s.i]; if (q) s.tempi[q.k] = (s.tempi[q.k] || 0) + (Date.now() - s.entrata); s.entrata = Date.now(); }
function consegna(cid, tempoFinito) {
  const x = vista(cid), s = x.sim; if (!s || s.esito) return;
  lascia(s);
  const c = PU.correggi(s.R, s.D, s.risposte, s.tempi, T);
  s.esito = c; s.tempoFinito = !!tempoFinito;
  let S = QU.storia();
  for (const q of s.D) {
    const a = s.risposte[q.k];
    if (a == null) continue;
    S = Q.segna(S, q.k, a === q.g, PI.today());
    if (a !== q.g && PI.addWeak) PI.addWeak(q.d, cid, { da: 'simulazione', mia: q.o[a], giusta: q.o[q.g] });
  }
  QU.scriviStoria(S);
  const segni = s.D.filter(q => s.risposte[q.k] != null && s.sicurezza[q.k]).map(q => ({ s: s.sicurezza[q.k], ok: s.risposte[q.k] === q.g }));
  CU.cambia(cid, d => {
    d.simulazioni = (d.simulazioni || []).concat([{ d: PI.today(), prova: s.prova, punti: c.punti, max: c.max, giuste: c.giuste, sbagliate: c.sbagliate, bianche: c.bianche, soglia: c.soglia ? { raggiunta: c.soglia.raggiunta, punti: c.soglia.punti, su: c.soglia.su } : null, minuti: Math.round(c.tempo.totale / 6e4) }]).slice(-200);
    if (segni.length) d.segni = (d.segni || []).concat(segni).slice(-1000);
  });
  ridisegna();
}
function esitoHtml(cid, s) {
  const c = s.esito, M = Object.entries(c.perMateria);
  const sb = s.D.filter(q => s.risposte[q.k] != null && s.risposte[q.k] !== q.g), bi = s.D.filter(q => s.risposte[q.k] == null);
  return `<div class="cnesito"><h3>${H(T('Simulazione consegnata'))}${s.tempoFinito ? ' <span class="small mut">(' + H(T('tempo finito')) + ')</span>' : ''}</h3>
    <p class="cnpunti"><b>${H(fmt(c.punti))}</b> ${H(T('su'))} ${H(fmt(c.max))}</p>
    <h4>${H(T('Il conto'))}</h4><ol class="small">${c.conto.map(t => `<li>${H(t)}</li>`).join('')}</ol>
    ${M.length > 1 || (M[0] && M[0][0] !== '—') ? `<h4>${H(T('Per materia'))}</h4><div class="cntab" tabindex="0" role="region" aria-label="${H(T('Per materia'))}"><table class="small"><thead><tr><th scope="col">${H(T('Materia'))}</th><th scope="col">${H(T('Giuste'))}</th><th scope="col">${H(T('Sbagliate'))}</th><th scope="col">${H(T('In bianco'))}</th><th scope="col">${H(T('Punti'))}</th></tr></thead><tbody>${M.map(([m, x]) => `<tr><th scope="row">${H(m)}</th><td>${x.giuste}</td><td>${x.sbagliate}</td><td>${x.bianche}</td><td>${H(fmt(x.punti))}</td></tr>`).join('')}</tbody></table></div>` : ''}
    <h4>${H(T('Tempo'))}</h4><p class="small">${H(T('In tutto'))} ${mmss(c.tempo.totale)} · ${H(T('in media per domanda'))} ${mmss(c.tempo.medio)}${c.tempo.lunghe.length ? ' · ' + H(T('le più lunghe')) + ': ' + c.tempo.lunghe.map(l => (s.D.findIndex(q => q.k === l.k) + 1) + ' (' + mmss(l.ms) + ')').join(', ') : ''}</p>
    ${sb.length || bi.length ? `<details><summary class="small">${H(T('Le domande da rivedere'))} (${sb.length + bi.length})</summary><ol class="small">${sb.concat(bi).map(q => `<li>${H(q.d)}<br>${s.risposte[q.k] != null ? H(T('Tua')) + ': ' + H(q.o[s.risposte[q.k]]) + ' · ' : H(T('In bianco')) + ' · '}${H(T('Giusta'))}: ${H(q.o[q.g])}</li>`).join('')}</ol></details>` : ''}
    ${sb.length ? `<p class="small">${H(T('Le sbagliate sono nell\'archivio degli errori: tornano nel ripasso.'))}</p>` : ''}
    <div class="row"><button type="button" class="btn pri" data-cnsesci="${H(cid)}">${H(T('Torna ai quiz'))}</button></div></div>`;
}

/* ---------- disegno ed eventi ---------- */
const ridisegna = () => { if (window.PAGINA_LAVORO) window.PAGINA_LAVORO.render(); };
// la simulazione in corso prende tutta la scheda
const pan = () => document.getElementById('exPan');
const cidAperto = () => { const m = /^#concorso\/([^/]+)\/quiz/.exec(location.hash || ''); return m ? decodeURIComponent(m[1]) : ''; };
function dopo() {
  const cid = cidAperto(), x = cid && QU.vista[cid];
  if (!x || !x.sim || x.sim.esito) return;
  const p = pan(); if (!p) return;
  p.innerHTML = simHtml(cid, x.sim);
}
if (!orologio) orologio = setInterval(() => {
  for (const [cid, x] of Object.entries(QU.vista)) {
    const s = x.sim; if (!s || s.esito) continue;
    if (resta(s) <= 0) { consegna(cid, true); continue; }
    const t = document.getElementById('cnTimer'); if (t && cidAperto() === cid) t.textContent = mmss(resta(s));
  }
}, 1000);
document.addEventListener('submit', e => {
  const f = e.target.closest && e.target.closest('[data-cnsimvia],[data-cnregole]'); if (!f) return;
  e.preventDefault();
  if (f.dataset.cnsimvia) { avvia(f.dataset.cnsimvia, f.elements.segni.checked); return; }
  const cid = f.dataset.cnregole, prova = f.dataset.prova, F = f.elements, p = {}, err = [];
  for (const k of ['domande', 'alternative', 'durata', 'giusta', 'sbagliata', 'bianca']) if (F[k] && F[k].value.trim()) { const n = numero(F[k].value); if (n == null || ((k === 'domande' || k === 'alternative' || k === 'durata') && !(n > 0 && Number.isInteger(n)))) err.push(T(PU.NOMI[k])); else p[k] = n; }
  if (F.soglia && F.soglia.value.trim()) {
    const v = F.soglia.value.trim();
    if (/^(nessuna|none|keine|ninguna|nenhuma|aucun)/i.test(v)) p.soglia = 'nessuna';
    else { const m = /^([−-]?\d+(?:[.,]\d+)?)(?:\s*\/\s*(\d+))?$/.exec(v); if (m) p.soglia = { punti: numero(m[1]), su: m[2] ? +m[2] : 0 }; else err.push(T(PU.NOMI.soglia)); }
  }
  if (F.scala) { const s = [...f.querySelectorAll('[name=scala]')].find(x => x.checked); if (s) p.scala = s.value; }
  if (F.materie) {
    const t = [...f.querySelectorAll('[name=mtipo]')].find(x => x.checked);
    if (t && t.value === 'caso') p.materie = 'caso';
    else if (t) { const L = F.materie.value.split('\n').map(r => /^(.+?)\s*[:=]\s*(\d+)\s*$/.exec(r.trim())).filter(Boolean).map(m => ({ m: m[1], n: +m[2] })); if (L.length) p.materie = L; else err.push(T(PU.NOMI.materie)); }
  }
  const msg = f.querySelector('[data-cnregmsg]');
  if (err.length) { if (msg) msg.textContent = T('Da ricontrollare:') + ' ' + err.join(', '); return; }
  CU.cambia(cid, d => { d.regole = Object.assign({}, d.regole); d.regole[prova] = Object.assign({}, d.regole[prova], p); });
  ridisegna();
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset && t.dataset.cnprova) { vista(t.dataset.cnprova).prova = t.value; ridisegna(); return; }
  if (t.dataset && t.dataset.cnsr) { const s = vista(t.dataset.cnsr).sim; s.risposte[s.D[s.i].k] = +t.value; const b = document.querySelector('[data-cnsbianco]'); if (b) b.disabled = false; return; }
  if (t.dataset && t.dataset.cnss) { const s = vista(t.dataset.cnss).sim; s.sicurezza[s.D[s.i].k] = t.value; }
});
function vai(cid, i) { const s = vista(cid).sim; lascia(s); s.i = Math.max(0, Math.min(s.D.length - 1, i)); dopo(); const r = document.querySelector('.cnsimq input[name=cnr]'); if (r) r.focus(); }
document.addEventListener('click', e => {
  const q = s => e.target.closest && e.target.closest(s);
  let el;
  if ((el = q('[data-cnsnav]'))) { const s = vista(el.dataset.cnsnav).sim; vai(el.dataset.cnsnav, s.i + +el.dataset.d); return; }
  if ((el = q('[data-cnsvai]'))) { vai(el.dataset.cnsvai, +el.dataset.i); return; }
  if ((el = q('[data-cnsbianco]'))) { const s = vista(el.dataset.cnsbianco).sim; delete s.risposte[s.D[s.i].k]; delete s.sicurezza[s.D[s.i].k]; dopo(); return; }
  if ((el = q('[data-cnssegna]'))) { const s = vista(el.dataset.cnssegna).sim, k = s.D[s.i].k; s.segnate[k] = !s.segnate[k]; dopo(); return; }
  if ((el = q('[data-cnsconsegna]'))) {
    const cid = el.dataset.cnsconsegna, s = vista(cid).sim, b = s.D.filter(d => s.risposte[d.k] == null).length, sg = s.D.filter(d => s.segnate[d.k]).length;
    if ((b || sg) && !confirm([b ? T('Domande in bianco: #.').replace('#', b) : '', sg ? T('Segnate per rivederle: #.').replace('#', sg) : '', T('Consegnare adesso?')].filter(Boolean).join(' '))) return;
    consegna(cid); return;
  }
  if ((el = q('[data-cnsesci]'))) {
    const cid = el.dataset.cnsesci, s = vista(cid).sim;
    if (s && !s.esito && !confirm(T('Uscire senza consegnare? Questa simulazione non viene salvata.'))) return;
    vista(cid).sim = null; ridisegna();
  }
});
QU.sezione(sezione);
(window.PROVE_APERTE = window.PROVE_APERTE || []).push(() => Object.values(QU.vista).some(x => x && x.sim && !x.sim.esito));
window.CONCORSI_SIM_UI = { html: simHtml, regoleDi, principale, proveQuiz, numero, consegna, avvia };
})();
