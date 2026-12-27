/* Planner: «Sessioni» e «Studia insieme».
   - Sessioni: tipo e durata per tutta l'app, per esame, per giorno della settimana; tempo di studio al giorno;
     pomodoro, libera e sessioni personalizzate con un nome. Il piano conta i minuti: si mostra cosa cambia.
   - Studia insieme: due o tre esami, nello stesso giorno, a giorni alterni, a blocchi o scelti giorno per giorno,
     con la divisione del tempo (proposta con il perché). Si suggerisce quando due appelli sono a meno di 10 giorni.
   Niente cambia senza conferma: ogni modifica si vede in anteprima, poi Applica o Annulla. */
(() => {
const PI = window.PIANO, SS = window.SESSIONI;
if (!PI || !SS) return;
const $ = i => document.getElementById(i);
const H = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const E = PI.E;
const GG = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
const MODI = {
  stesso: ['Nello stesso giorno', 'Ogni giorno una sessione per materia, con una pausa in mezzo.'],
  alterni: ['A giorni alterni', 'Un giorno una materia, il giorno dopo l\'altra.'],
  blocchi: ['A blocchi di giorni', 'Qualche giorno di fila per materia, poi si cambia.'],
  manuale: ['Scelgo io giorno per giorno', 'Nel dettaglio di ogni giorno del calendario scegli la materia; dove non scegli, a giorni alterni.'],
};
const DESCR = {
  breve: 'un richiamo e un solo blocco', media: 'inizio, un blocco e chiusura', lunga: 'due blocchi con una pausa',
  completa: 'cinque fasi: richiamo, due blocchi, pausa, chiusura', pomodoro: 'blocchi e pause a scelta', libera: 'solo il timer',
};
const tipi = () => [...SS.ORDINE, ...Object.keys(PI.st.sessioni.personali).map(n => 'mio:' + n)];
const tipoOpt = (cur, vuoto) => (vuoto ? `<option value="">${H(vuoto)}</option>` : '') + tipi().map(t => `<option value="${H(t)}"${t === cur ? ' selected' : ''}>${H(SS.nome(t, PI.st.sessioni))} · ${PI.minTxt(SS.durata(t, PI.st.sessioni))}</option>`).join('');
const nel = id => !!(PI.dateOf(id) && PI.exStatus(id) !== 'passed');

/* ---------- confronto prima / dopo ---------- */
function conteggi(P) {
  const o = {};
  for (const [d, L] of Object.entries(P.sess || {})) for (const x of L) {
    if (d < PI.today()) continue;
    const c = o[x.id] = o[x.id] || { n: 0, min: 0, giorni: new Set(), ultimo: '' };
    c.n++; c.min += x.dur; c.giorni.add(d); if (d > c.ultimo) c.ultimo = d;
  }
  return o;
}
function confronto(r) {
  const a = conteggi(r.prima), b = conteggi(r.dopo), ids = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(id => E[id]).sort((x, y) => (PI.dateOf(x) || '9') < (PI.dateOf(y) || '9') ? -1 : 1);
  const righe = ids.map(id => {
    const p = a[id] || { n: 0, min: 0, giorni: new Set() }, q = b[id] || { n: 0, min: 0, giorni: new Set() };
    const cambia = p.n !== q.n || p.giorni.size !== q.giorni.size || p.min !== q.min;
    return `<li${cambia ? ' class="cambia"' : ''}><b>${H(E[id].k)}</b>: ${p.giorni.size} giorni, ${p.n} sessioni (${PI.minTxt(p.min)}) → <b>${q.giorni.size} giorni, ${q.n} sessioni (${PI.minTxt(q.min)})</b>${q.ultimo && PI.dateOf(id) && q.ultimo >= PI.dateOf(id) ? ' · <span class="warn">non basta prima dell\'appello</span>' : ''}</li>`;
  });
  const primi = Object.keys(r.dopo.sess || {}).filter(d => d >= PI.today()).sort().slice(0, 8);
  return `<ul class="small anteprima">${righe.join('') || '<li>Nessuna sessione da oggi in poi.</li>'}</ul>` +
    (primi.length ? `<p class="small mut">Prossimi giorni: ${primi.map(d => `${PI.shortD(d)} ${H(PI.riassuntoSess(r.dopo.sess[d], 3))}`).join(' · ')}</p>` : '');
}
// riquadro di anteprima con Applica / Annulla (stesso peso); onApplica fa il cambio vero
function anteprima(box, titolo, cambia, onApplica) {
  let r;
  try { r = PI.anteprima(cambia); } catch (e) { box.innerHTML = `<p class="small warn">Non riesco a calcolare l'anteprima: ${H(e.message)}</p>`; return; }
  box.innerHTML = `<div class="ant"><p class="small"><b>${H(titolo)}</b> · prima → dopo, da oggi in poi (i giorni passati non cambiano):</p>${confronto(r)}
    <div class="row"><button type="button" class="btn" data-ap="si">Applica</button><button type="button" class="btn" data-ap="no">Annulla</button></div></div>`;
  box.onclick = e => {
    const b = e.target.closest('[data-ap]'); if (!b) return;
    box.onclick = null; box.innerHTML = '';
    if (b.dataset.ap === 'si') { PI.applica(cambia); if (onApplica) onApplica(); }
  };
}

/* ---------- Sessioni ---------- */
let bozza = null;   // impostazioni in modifica (si applicano solo con «Applica»)
function renderSes() {
  const box = $('sesCfg'); if (!box) return;
  const c = bozza || JSON.parse(JSON.stringify(PI.st.sessioni)), g = SS.alGiorno(c, c.tipo);
  const ids = PI.ORDER.flatMap(k => E[k].modSep ? Object.keys(E).filter(id => E[id].padre === k) : [k]).filter(id => E[id]);
  box.innerHTML = `<h3>Sessioni</h3>
    <p class="small mut">Scegli quanto dura una sessione. Il piano conta i minuti: con sessioni più corte ne servono di più.</p>
    <label class="small">Sessione di solito <select data-c="tipo">${tipoOpt(c.tipo)}</select></label>
    <p class="small mut">${H(DESCR[c.tipo] || 'la tua sessione')}</p>
    <label class="small">Tempo di studio al giorno <select data-c="minGiorno">${[0, 50, 60, 90, 100, 120, 150, 160, 180, 200, 240, 300, 360].map(m => `<option value="${m}"${(c.minGiorno || 0) === m ? ' selected' : ''}>${m ? PI.minTxt(m) : 'Una sessione'}</option>`).join('')}</select></label>
    <p class="small"><b>${g.n === 1 ? 'Una sessione' : g.n + ' sessioni'} al giorno</b> da ${PI.minTxt(g.dur)}: ${PI.minTxt(g.min)} di studio.</p>
    <details${c.tipo === 'pomodoro' ? ' open' : ''}><summary class="small">Pomodoro e sessione libera</summary>
      <div class="row small"><label>Blocco <input type="number" min="10" max="90" step="5" data-c="pomodoro.blocco" value="${c.pomodoro.blocco}"> min</label>
      <label>Pausa <input type="number" min="1" max="30" data-c="pomodoro.pausa" value="${c.pomodoro.pausa}"> min</label>
      <label>Blocchi <input type="number" min="1" max="8" data-c="pomodoro.n" value="${c.pomodoro.n}"></label>
      <label>Libera <input type="number" min="10" max="300" step="5" data-c="libera" value="${c.libera}"> min</label></div></details>
    <details><summary class="small">Per esame</summary>${ids.map(id => `<label class="small blk">${H(E[id].n)} <select data-pe="${H(id)}">${tipoOpt(c.perEsame[id] || '', 'Come tutta l\'app')}</select></label>`).join('')}</details>
    <details><summary class="small">Per giorno della settimana</summary>${[1, 2, 3, 4, 5, 6, 0].map(i => `<label class="small blk">${GG[i]} <select data-pg="${i}">${tipoOpt(c.perGiorno[i] || '', 'Come tutta l\'app')}</select></label>`).join('')}</details>
    <details><summary class="small">Sessione personalizzata</summary>
      <div class="small pers">
        <label>Nome <input data-n="nome" maxlength="40" placeholder="Es. Mattina corta"></label>
        <label>Durata <input type="number" data-n="dur" min="10" max="300" step="5" value="60"> min</label>
        <label>Blocchi <input type="number" data-n="blocchi" min="1" max="8" value="2"></label>
        <label>Pausa <input type="number" data-n="pausa" min="0" max="30" value="5"> min</label>
        <label><input type="checkbox" data-n="richiamo" checked> richiamo all'inizio</label>
        <label><input type="checkbox" data-n="chiusura" checked> chiusura alla fine</label>
        <button type="button" class="btn" data-salvap="1">Salva la sessione</button>
      </div>
      ${Object.keys(c.personali).length ? `<ul class="small">${Object.entries(c.personali).map(([n, p]) => `<li>${H(n)}: ${PI.minTxt(p.dur)}, ${p.blocchi} blocchi, pausa ${p.pausa} min <button type="button" class="lnk" data-delp="${H(n)}" aria-label="Togli ${H(n)}">✕</button></li>`).join('')}</ul>` : ''}
    </details>
    <div id="sesAnt"></div><p class="msg small" id="sesMsg" aria-live="polite"></p>`;
  if (bozza) mostraBozza();
}
function mostraBozza() {
  const b = JSON.parse(JSON.stringify(bozza));
  anteprima($('sesAnt'), 'Sessioni da ' + PI.minTxt(SS.durata(b.tipo, b)) + (b.minGiorno ? ', ' + PI.minTxt(b.minGiorno) + ' al giorno' : ''), st => { st.sessioni = b; }, () => { bozza = null; renderSes(); $('sesMsg').textContent = 'Fatto: il piano è rifatto da oggi in poi.'; });
  $('sesAnt').addEventListener('click', e => { if (e.target.closest('[data-ap="no"]')) { bozza = null; renderSes(); } }, { once: true });
}
function cambiaBozza(fn) { bozza = bozza || JSON.parse(JSON.stringify(PI.st.sessioni)); fn(bozza); bozza = SS.pulisci(bozza); renderSes(); }
document.addEventListener('change', e => {
  const t = e.target, box = $('sesCfg'); if (!box || !box.contains(t)) return;
  if (t.dataset.c) cambiaBozza(c => { const [a, b] = t.dataset.c.split('.'); const v = t.tagName === 'SELECT' && a === 'tipo' ? t.value : +t.value; if (b) c[a] = Object.assign({}, c[a], { [b]: v }); else c[a] = v; });
  else if (t.dataset.pe != null) cambiaBozza(c => { if (t.value) c.perEsame[t.dataset.pe] = t.value; else delete c.perEsame[t.dataset.pe]; });
  else if (t.dataset.pg != null) cambiaBozza(c => { if (t.value) c.perGiorno[t.dataset.pg] = t.value; else delete c.perGiorno[t.dataset.pg]; });
});
document.addEventListener('click', e => {
  const box = $('sesCfg'); if (!box || !box.contains(e.target)) return;
  if (e.target.closest('[data-salvap]')) {
    const v = k => box.querySelector(`[data-n="${k}"]`), n = v('nome').value.trim();
    if (!n) { $('sesMsg').textContent = 'Dai un nome alla sessione.'; return; }
    cambiaBozza(c => { c.personali[n] = { dur: +v('dur').value, blocchi: +v('blocchi').value, pausa: +v('pausa').value, richiamo: v('richiamo').checked, chiusura: v('chiusura').checked }; });
    $('sesMsg').textContent = 'Sessione «' + n + '» pronta: scegliela qui sopra e premi Applica.';
  }
  const d = e.target.closest('[data-delp]');
  if (d) cambiaBozza(c => { const n = d.dataset.delp; delete c.personali[n]; for (const k of ['perEsame', 'perGiorno', 'perData']) for (const [a, b] of Object.entries(c[k])) if (b === 'mio:' + n) delete c[k][a]; if (c.tipo === 'mio:' + n) c.tipo = 'completa'; });
});

/* ---------- Studia insieme ---------- */
let ins = null;   // gruppo in preparazione { ids, modo, quote, crescente, blocco, manuale, perche, i (posizione se si cambia un gruppo) }
function infoEsame(id) {
  const st = PI.P && PI.P.blocks ? null : null, d = PI.dateOf(id), u = E[id].u || [];
  return { id, n: E[id].k, giorni: d ? Math.max(1, PI.diff(PI.today(), d)) : 60, argomenti: u.length, cfu: +String(E[id].cfu || '').replace(',', '.') || 0 };
}
function proponi(ids) { return SS.proposta(ids.map(infoEsame)); }
function renderIns() {
  const box = $('insCfg'); if (!box) return;
  const G = PI.st.insieme, cand = PI.PORDER.filter(nel);
  let h = `<h3>Studia insieme</h3><p class="small mut">Prepara due o tre esami nello stesso periodo. Si attiva, si cambia e si toglie quando vuoi: i progressi restano.</p>`;
  if (G.length) h += `<ul class="small insl">${G.map((g, i) => `<li><b>${g.ids.map(id => E[id] ? H(E[id].k) : '').join(' + ')}</b> · <span>${H(MODI[g.modo][0])}</span> · ${g.ids.map(id => (g.quote[id] || 0) + '%').join(' / ')}${g.on ? '' : ' · <i>sospeso</i>'}
    <button type="button" class="lnk" data-ig="cambia" data-i="${i}">Cambia</button> <button type="button" class="lnk" data-ig="togli" data-i="${i}">Togli</button></li>`).join('')}</ul>`;
  if (!ins) {
    h += cand.length >= 2 ? `<button type="button" class="btn" data-ig="nuovo">Studia insieme due o tre esami</button>` : `<p class="small mut">Servono almeno due esami con l'appello nel piano.</p>`;
  } else {
    const q = ins.quote, tot = ins.ids.reduce((a, id) => a + (+q[id] || 0), 0);
    h += `<div class="insf">
      <p class="small"><b>Quali esami</b> (due o tre)</p>
      <div class="row small">${cand.map(id => `<label><input type="checkbox" data-ie="${H(id)}"${ins.ids.includes(id) ? ' checked' : ''}> ${H(E[id].k)} <span class="mut">${PI.shortD(PI.dateOf(id))}</span></label>`).join('')}</div>
      <p class="small"><b>Come dividerli</b></p>
      ${Object.entries(MODI).map(([k, [n, d]]) => `<label class="small blk"><input type="radio" name="insModo" value="${k}"${ins.modo === k ? ' checked' : ''}> ${n}: <span class="mut">${d}</span></label>`).join('')}
      ${ins.modo === 'blocchi' ? `<label class="small">Giorni di fila per materia <input type="number" min="2" max="7" data-ib="1" value="${ins.blocco}"></label>` : ''}
      ${ins.ids.length >= 2 ? `<p class="small"><b>Divisione del tempo</b></p>${ins.ids.map(id => `<label class="small blk">${H(E[id].k)} <input type="range" min="10" max="90" step="5" data-iq="${H(id)}" value="${+q[id] || 0}" aria-label="Parte di ${H(E[id].k)}"> <b>${+q[id] || 0}%</b></label>`).join('')}
        ${tot !== 100 ? `<p class="small warn">Le parti fanno ${tot}%: le riporto a 100 in proporzione quando applichi.</p>` : ''}
        ${ins.perche ? `<p class="small mut">Proposta: <span>${H(ins.perche)}</span></p>` : ''}
        <label class="small blk"><input type="checkbox" data-ic="1"${ins.crescente ? ' checked' : ''}> Avvicinandosi il primo esame aumenta la sua parte (negli ultimi 7 giorni almeno l'80%)</label>
        <p class="small mut">Dopo il primo esame tutto il tempo passa all'altro. Ogni materia tiene il suo ordine: argomenti, consolidamento, ripasso.</p>
        <div class="row"><button type="button" class="btn" data-ig="anteprima">Vedi l'anteprima</button><button type="button" class="btn" data-ig="proponi">Rifai la proposta</button><button type="button" class="btn" data-ig="chiudi">Lascia stare</button></div>` : ''}
      <div id="insAnt"></div></div>`;
  }
  h += `<p class="msg small" id="insMsg" aria-live="polite"></p>`;
  box.innerHTML = h;
}
const norm100 = (ids, q) => { const t = ids.reduce((a, id) => a + (+q[id] || 0), 0) || 1, o = {}; ids.forEach(id => { o[id] = Math.round((+q[id] || 0) / t * 100); }); return o; };
const gruppoDa = x => ({ ids: x.ids.slice(), modo: x.modo, quote: norm100(x.ids, x.quote), crescente: x.crescente, blocco: x.blocco, manuale: x.manuale || {}, on: true, perche: x.perche || '' });
function salvaGruppo(st) { const g = gruppoDa(ins); if (ins.i != null) st.insieme[ins.i] = g; else st.insieme.push(g); }
document.addEventListener('change', e => {
  const t = e.target, box = $('insCfg'); if (!box || !box.contains(t) || !ins) return;
  if (t.dataset.ie) {
    const id = t.dataset.ie;
    if (t.checked && ins.ids.length >= 3) { t.checked = false; $('insMsg').textContent = 'Al massimo tre esami insieme.'; return; }
    ins.ids = t.checked ? [...ins.ids, id] : ins.ids.filter(x => x !== id);
    if (ins.ids.length >= 2) { const p = proponi(ins.ids); ins.quote = p.quote; ins.perche = p.perche; }
  } else if (t.name === 'insModo') ins.modo = t.value;
  else if (t.dataset.ib) ins.blocco = +t.value;
  else if (t.dataset.ic) ins.crescente = t.checked;
  else if (t.dataset.iq) {
    ins.quote[t.dataset.iq] = +t.value;
    if (ins.ids.length === 2) { const o = ins.ids.find(x => x !== t.dataset.iq); ins.quote[o] = 100 - +t.value; }
    ins.perche = '';
  }
  renderIns();
});
document.addEventListener('input', e => { const t = e.target; if (t.dataset && t.dataset.iq && $('insCfg') && $('insCfg').contains(t)) { const b = t.parentNode.querySelector('b'); if (b) b.textContent = t.value + '%'; } });
document.addEventListener('click', e => {
  const b = e.target.closest('[data-ig]'), box = $('insCfg'); if (!b || !box || !box.contains(b)) return;
  const a = b.dataset.ig, i = +b.dataset.i;
  if (a === 'nuovo') { ins = { ids: [], modo: 'alterni', quote: {}, crescente: false, blocco: 3, manuale: {}, perche: '' }; renderIns(); }
  else if (a === 'chiudi') { ins = null; renderIns(); }
  else if (a === 'proponi') { const p = proponi(ins.ids); ins.quote = p.quote; ins.perche = p.perche; renderIns(); }
  else if (a === 'cambia') { const g = PI.st.insieme[i]; ins = Object.assign(JSON.parse(JSON.stringify(g)), { i }); renderIns(); }
  else if (a === 'togli') {
    const g = PI.st.insieme[i]; renderIns();
    anteprima($('insMsg'), 'Togli ' + g.ids.map(id => E[id] ? E[id].k : id).join(' + '), st => { st.insieme.splice(i, 1); }, () => { renderIns(); $('insMsg').textContent = 'Tolto: ogni esame torna nel suo periodo. I progressi restano.'; });
  } else if (a === 'anteprima') {
    if (ins.ids.length < 2) { $('insMsg').textContent = 'Scegli almeno due esami.'; return; }
    anteprima($('insAnt'), ins.ids.map(id => E[id].k).join(' + ') + ' · ' + MODI[ins.modo][0].toLowerCase(), salvaGruppo, () => { ins = null; renderIns(); $('insMsg').textContent = 'Fatto: le materie si studiano insieme da oggi.'; });
  }
});

/* ---------- suggerimento: due appelli a meno di 10 giorni ---------- */
function coppie() {
  const ids = PI.PORDER.filter(nel).filter(id => PI.dateOf(id) >= PI.today()).sort((a, b) => PI.dateOf(a) < PI.dateOf(b) ? -1 : 1), o = [];
  const giaInsieme = (a, b) => PI.st.insieme.some(g => g.ids.includes(a) && g.ids.includes(b));
  for (let i = 0; i + 1 < ids.length; i++) {
    const a = ids[i], b = ids[i + 1], n = PI.diff(PI.dateOf(a), PI.dateOf(b));
    if (n < 10 && !giaInsieme(a, b) && !(E[a].padre && E[a].padre === E[b].padre)) o.push({ a, b, n, k: 'ins:' + a + '@' + PI.dateOf(a) + '+' + b + '@' + PI.dateOf(b) });
  }
  return o.filter(c => !PI.st.rifiuti[c.k]);
}
function renderSug() {
  const box = $('insSug'); if (!box) return;
  const c = coppie()[0];
  // in Autonomo niente suggerimenti
  if (!c || PI.modoDi() === 'autonomo' || PI.modoDi(c.a) === 'autonomo') { box.innerHTML = ''; box.hidden = true; return; }
  const p = proponi([c.a, c.b]);
  // «Applica da solo» scelto nelle impostazioni: si applica e si dice cosa è stato fatto, con la possibilità di annullare
  if (PI.st.auto.insieme) {
    const g = { ids: [c.a, c.b], modo: 'alterni', quote: p.quote, crescente: false, blocco: 3, manuale: {}, on: true, perche: p.perche };
    PI.applica(st => { st.insieme.push(g); });
    box.hidden = false;
    box.innerHTML = `<div class="sug"><p class="small">Applicato da solo: <b>${H(E[c.a].k)} e ${H(E[c.b].k)}</b> <span>si studiano insieme a giorni alterni (${p.quote[c.a]}% e ${p.quote[c.b]}%).</span></p><div class="row"><button type="button" class="btn" data-sga="1">Annulla</button></div></div>`;
    box.onclick = e => { if (!e.target.closest('[data-sga]')) return; PI.applica(st => { st.insieme = st.insieme.filter(x => !(x.ids.includes(c.a) && x.ids.includes(c.b))); st.rifiuti[c.k] = PI.today(); }); box.innerHTML = ''; box.hidden = true; };
    return;
  }
  box.hidden = false;
  box.innerHTML = `<div class="sug"><p class="small"><b>${H(E[c.a].k)} e ${H(E[c.b].k)}</b> <span>${c.n === 1 ? 'hanno l\'appello a un giorno di distanza' : 'hanno l\'appello a ' + c.n + ' giorni di distanza'}: puoi studiarle insieme, a giorni alterni, ${p.quote[c.a]}% e ${p.quote[c.b]}%.</span></p>
    <p class="small mut">Perché: <span>${H(p.perche || 'due esami vicini si preparano meglio in parallelo che uno dopo l\'altro.')}</span></p>
    <div class="row"><button type="button" class="btn" data-sg="si">Accetta</button><button type="button" class="btn" data-sg="mod">Modifica</button><button type="button" class="btn" data-sg="no">Faccio io</button></div><div id="sugAnt"></div></div>`;
  box.onclick = e => {
    const b = e.target.closest('[data-sg]'); if (!b) return;
    if (b.dataset.sg === 'si') { ins = { ids: [c.a, c.b], modo: 'alterni', quote: p.quote, crescente: false, blocco: 3, manuale: {}, perche: p.perche }; anteprima($('sugAnt'), 'Studia insieme ' + E[c.a].k + ' e ' + E[c.b].k, salvaGruppo, () => { ins = null; renderIns(); }); }
    else if (b.dataset.sg === 'mod') { ins = { ids: [c.a, c.b], modo: 'alterni', quote: p.quote, crescente: false, blocco: 3, manuale: {}, perche: p.perche }; renderIns(); const t = $('organizza'); if (t && t.scrollIntoView) t.scrollIntoView({ behavior: 'smooth' }); }
    else { PI.applica(st => { st.rifiuti[c.k] = PI.today(); }); }
  };
}

/* ---------- «scelgo io giorno per giorno»: la materia nel dettaglio del giorno ---------- */
function sceltaGiorno(d) {
  const box = $('dayInfo'); if (!box || d < PI.today()) return;
  const G = PI.st.insieme.map((g, i) => [g, i]).filter(([g]) => g.on && g.modo === 'manuale' && g.ids.some(id => E[id] && PI.dateOf(id) > d));
  if (!G.length || !PI.sessDi(d).length) return;
  const [g, i] = G[0], cur = g.manuale[d] || '';
  const el = document.createElement('label'); el.className = 'small blk mansel';
  el.innerHTML = `Materia di questo giorno <select data-man="${i}">${['', ...g.ids.filter(id => E[id] && PI.dateOf(id) > d)].map(id => `<option value="${H(id)}"${id === cur ? ' selected' : ''}>${id ? H(E[id].k) : 'Automatico (a giorni alterni)'}</option>`).join('')}</select>`;
  el.querySelector('select').onchange = e => { const v = e.target.value; PI.applica(st => { const m = st.insieme[i].manuale; if (v) m[d] = v; else delete m[d]; }); };
  box.appendChild(el);
}

function render() { if (!bozza) renderSes(); renderIns(); renderSug(); }
window.addEventListener('piano-update', () => { const a = document.activeElement, o = $('organizza'); if (o && a && o.contains(a) && a.tagName !== 'BUTTON') { renderSug(); return; } render(); });
window.addEventListener('piano-giorno', e => sceltaGiorno(e.detail));
window.ORGANIZZA = { render, coppie, proponi, anteprima };
render();
})();
